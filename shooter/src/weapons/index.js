import * as THREE from 'three';
import { Rng } from '../core/rng.js';
import { WeaponMaterials, ENV_OCCLUSION } from './materials.js';
import { Viewmodel } from './viewmodel.js';
import { ProjectileSim } from './ballistics.js';
import { fichaEspecial } from '../especiales/piezas.js';
import { WEAPON_DEFS, VARIANT_DEFS, buildRecoilPattern, SPREAD_MODS } from './defs.js';
import { ARMAS } from './models.js';
import { clamp, clamp01, lerp, damp, DEG } from './mathx.js';

/**
 * WEAPONS — weapon meshes, the first-person viewmodel rig, ADS, recoil, sway,
 * bob, reload/inspect animation and projectile ballistics.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * WHAT LIVES HERE
 *   models.js     las seis armas: qué malla lleva cada bando y dónde van las
 *                 manos, el cargador y la mira. Las mallas de armas y brazos
 *                 salen de tools/modelos/armas.py.
 *   parts.js      the two sights (tube optic and mini reflex), with glass.
 *   geometry.js   hard-surface kit the sights are built with.
 *   hands.js      hands + arms, two-bone IK from the hand.
 *   viewmodel.js  the animation stack (sway/bob/lag/recoil/ADS/clips).
 *   clips.js      keyframed reload / inspect / draw timelines.
 *   ballistics.js travelling projectiles with gravity and drag.
 *   defs.js       every tuning number, plus the deterministic recoil patterns.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * PUBLIC API — `const wp = ctx.get('weapons')`
 * ────────────────────────────────────────────────────────────────────────────
 *   wp.current            { id, label, class, mode, magSize, ... } (the def)
 *   wp.ammo               { mag, chambered, reserve, magSize, total, empty }
 *   wp.fireMode           'auto' | 'burst' | 'semi'
 *   wp.spreadDegrees      live cone half-angle — drive the crosshair gap with it
 *   wp.adsProgress        0..1
 *   wp.reloading / wp.firing / wp.switching / wp.inspecting
 *   wp.weaponIds          ['rifle','smg','pistol']
 *   wp.setWeapon(id)      draw/holster animated swap
 *   wp.nextWeapon()
 *   wp.cycleFireMode()
 *   wp.reload()           no-op if full or empty of reserve
 *   wp.inspect()
 *   wp.tryFire()          honours fire mode + rpm; returns true if a shot left
 *   wp.viewmodel          the rig (fx/ui may read muzzle/eject transforms)
 *   wp.muzzleWorld(v3)    world-space muzzle, for anything that needs it
 *   wp.debugPose(kind)    'idle' | 'ads' | 'fire'  (the capture harness)
 *   wp.stats              { tris, drawCalls, live, fired }
 *
 * EVENTS EMITTED  (all canonical, see ARCHITECTURE.md)
 *   weapon:fire    { weapon, origin, dir, seed }
 *   weapon:shell   { position, velocity }
 *   weapon:reload  { weapon, phase: 'start'|'magout'|'magin'|'end' }
 *   bullet:tracer  { from, to, speed }
 * `bullet:impact` comes from physics, because physics owns penetration.
 * Anything else (ammo counts, fire mode, the current weapon) is a getter on
 * this object rather than an event, so no new event types are introduced.
 */
export class WeaponSystem {
  static id = 'weapons';
  static deps = ['materials', 'physics'];

  constructor() {
    this.viewmodel = null;
    this.sim = null;
    this.states = new Map();
    this.activeId = 'rifle';
    this.debugMode = null;
    /** Ranuras 1/2 de la clase elegida; `suspended` apaga el arma (menú, vehículo). */
    this.loadout = ['rifle', 'pistol'];
    this.suspended = false;
    this.spreadScale = 1;
    this.onLaunch = null;

    this._fireTimer = 0;
    this._burstLeft = 0;
    this._burstCooldown = 0;
    this._semiLatch = false;
    this._spread = 0;
    this._shotIndex = 0;
    this._sinceShot = 10;
    this._switchTimer = 0;
    this._switchTo = null;
    this._reloadPhase = null;

    this._muzzle = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._firePayload = { weapon: null, origin: new THREE.Vector3(), dir: new THREE.Vector3(), seed: 0 };
    this._reloadPayload = { weapon: null, phase: 'start' };
    // `weapon:shell` carries the canonical { position, velocity } plus the real
    // case dimensions and a spin, so fx can size and tumble the brass instead of
    // guessing: a 9x19 case is less than half the length of a 5.56x45 one.
    this._shellPayload = {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      weapon: null,
      caseLen: 0.0446,
      caseRadius: 0.00495,
      spin: 0,
    };
    this._pendingShots = 0;
    this._pendingFirst = false;

    // Deferred shell ejections (a case leaves the port a few ms after the shot).
    this._shellQueue = [];
    for (let i = 0; i < 8; i++) {
      this._shellQueue.push({ t: -1, pos: new THREE.Vector3(), vel: new THREE.Vector3() });
    }
    this._droppedMags = [];
    this._state = {
      ads: false,
      sprint: false,
      lowReady: false,
      speed: 0,
      crouch: false,
      airborne: false,
      trigger: false,
      empty: false,
    };
    // Preallocated HUD snapshot handed to `ui` (see getHudState).
    this._hudState = {
      name: '', mode: 'auto', ammo: 0, reserve: 0, magSize: 0,
      reloading: false, reloadProgress: 0, ads: false, spread: 0, firing: false,
    };
  }

  /* ====================================================================== */
  /*  init                                                                  */
  /* ====================================================================== */

  async init(ctx) {
    this.ctx = ctx;
    this.rng = ctx.rng.fork();
    this.mats = new WeaponMaterials(ctx);
    this.sim = new ProjectileSim(ctx);
    this.viewmodel = new Viewmodel(ctx, this.mats, await ctx.config.modelos);
    // three only honours `material.envMapIntensity` when the material carries its
    // OWN `envMap`; for a material lit by `scene.environment` the renderer
    // overwrites that uniform with `scene.environmentIntensity` every frame
    // (WebGLRenderer.setProgram, the isMeshStandardMaterial branch). The
    // viewmodel is drawn from its own scene, so ENV_OCCLUSION — how much of the
    // sky a shouldered weapon actually sees, see materials.js — has to be
    // expressed there or it is silently a no-op.
    ctx.viewScene.environmentIntensity = ENV_OCCLUSION;
    this.viewmodel.onClipEvent = (name, clip) => this._onClipEvent(name, clip);

    const t0 = performance.now();
    const defs = { ...WEAPON_DEFS, ...VARIANT_DEFS };
    let tris = 0;
    for (const id of Object.keys(ARMAS)) {
      const def = { ...defs[id] };
      def.cycleTime = 60 / def.rpm;
      const entry = this.viewmodel.addWeapon(id, def);
      tris += entry.tris;
      this.states.set(id, {
        def,
        pattern: buildRecoilPattern(def, Rng),
        mag: def.magSize,
        chambered: true,
        reserve: def.reserve,
        mode: def.modes[0],
        modeIndex: 0,
      });
    }
    this.viewmodel.setActive(this.activeId);
    this.viewmodel.play('draw');

    // Player hooks (all optional: the viewmodel works standalone).
    this.player = ctx.peek('player');
    this.fx = ctx.peek('fx');
    this.physics = ctx.peek('physics');
    this._off = [];
    this._off.push(
      ctx.events.on('player:land', (e) => this.viewmodel.land(Math.abs(e?.velocity ?? 3)))
    );
    this._off.push(ctx.events.on('player:jump', () => this.viewmodel.jump()));

    this.stats = { tris, drawCalls: 0, live: 0, fired: 0 };
    console.info(
      `[weapons] ${this.states.size} weapons · ${(tris / 1000).toFixed(1)}k tris viewmodel · ` +
        `built in ${(performance.now() - t0).toFixed(0)}ms`
    );
  }

  /* ====================================================================== */
  /*  public getters                                                        */
  /* ====================================================================== */

  get state() {
    return this.states.get(this.activeId);
  }

  get current() {
    return this.state?.def ?? null;
  }

  get weaponIds() {
    return [...this.states.keys()];
  }

  get ammo() {
    const s = this.state;
    if (!s) return { mag: 0, chambered: false, reserve: 0, magSize: 0, total: 0, empty: true };
    const mag = s.mag;
    const ch = s.chambered ? 1 : 0;
    return {
      mag: mag + ch,
      inMag: mag,
      chambered: s.chambered,
      reserve: s.reserve,
      magSize: s.def.magSize,
      total: mag + ch + s.reserve,
      empty: mag + ch === 0,
    };
  }

  get fireMode() {
    return this.state?.mode ?? 'semi';
  }

  get adsProgress() {
    return this.viewmodel?.adsT ?? 0;
  }

  get reloading() {
    const n = this.viewmodel?.clipName;
    return n === 'reloadTac' || n === 'reloadEmpty';
  }

  get inspecting() {
    return this.viewmodel?.clipName === 'inspect';
  }

  get switching() {
    return this._switchTo !== null;
  }

  get firing() {
    return this._sinceShot < 0.12;
  }

  /** Current spread cone half-angle in degrees — the crosshair should use this. */
  get spreadDegrees() {
    return this._spread * (this.firme ?? 1);
  }

  muzzleWorld(out) {
    return this.viewmodel.muzzleWorld(out ?? this._tmp);
  }

  /**
   * HUD adapter polled by `ui` every lateUpdate. Shape is fixed by the contract
   * documented at the top of src/ui/index.js; the object is preallocated and
   * mutated in place because `ui` reads it once per frame and never keeps it.
   */
  getHudState() {
    const h = this._hudState;
    const s = this.state;
    if (!s) return h;
    const a = this.ammo;
    const vm = this.viewmodel;
    h.name = s.def.label ?? s.def.id;
    h.mode = s.mode;
    // `a.mag` counts the chambered round, so a topped-off rifle is 31. The HUD
    // draws one pip per round against magSize, so clamp the *display* to the
    // magazine capacity rather than overflowing the pip strip.
    const E = s.def.especial ? this.mano : null;
    h.ammo = E ? Math.ceil(E.tiros) : Math.min(a.mag, a.magSize);
    h.reserve = a.reserve;
    h.magSize = E ? E.max : a.magSize; h.especial = E;
    h.reloading = this.reloading;
    // 0..1 through the active reload clip; the bar is meaningless otherwise.
    h.reloadProgress = h.reloading && vm?.clip?.duration
      ? Math.min(1, vm.clipT / vm.clip.duration)
      : 0;
    h.ads = (vm?.adsT ?? 0) > 0.5;
    // `ui` maps this to reticle bloom as 4 + spread * 40 px, so hand it a
    // normalised 0..1 rather than raw degrees.
    h.spread = Math.min(1, Math.max(0, this._spread / 6));
    h.firing = this.firing;
    return h;
  }

  /* ====================================================================== */
  /*  weapon management                                                     */
  /* ====================================================================== */

  setWeapon(id) {
    if (!this.states.has(id) || id === this.activeId || this._switchTo) return false;
    this._switchTo = id;
    this._switchTimer = this.viewmodel.play('holster');
    return true;
  }

  /** Equipa la clase: llena cargadores, nombra las armas según facción y saca la primera. */
  setLoadout(ids, names, team, defs = null, acabado = null) {
    this.equipoDe = team; this.viewmodel.setTeam(defs?.[ids[0]]?.de ?? team, team); this.viewmodel.pieles.acabado(acabado);
    this.loadout = ids;
    if (defs) for (const id in defs) this.montar(id, defs[id]);
    this.extra = null; this.mano = null;
    for (const [id, s] of this.states) {
      if (s.def.especial) continue;
      s.vuelta = true; s.muni = 0; s.mag = s.def.magSize; s.chambered = !s.def.launch; s.reserve = s.def.reserve;
      if (s.def.launch) { s.mag = 0; s.chambered = true; }
      if (names?.[id]) s.def.label = names[id];
    }
    this.viewmodel.stopClip?.();
    this.viewmodel.boltHold = 0;
    this.setWeaponImmediate(ids[0]);
    this._spread = 0; this._fireTimer = 0.25;
    this.viewmodel.play('draw');
  }

  /** Cambia los números y el aspecto de un chasis (battle/arsenal.js). */
  montar(id, def) {
    const s = this.states.get(id); if (!s) return;
    if (s.def.recoil.patternSeed !== def.recoil.patternSeed || s.def.recoil.pitch !== def.recoil.pitch || s.def.recoil.yaw !== def.recoil.yaw) s.pattern = buildRecoilPattern(def, Rng);
    s.def = def; s.mode = def.modes[0]; s.modeIndex = 0; this.viewmodel.montar(id, def);
  }

  /** Muestra un arma en la armería: sola, de costado, sin brazos. `null` la guarda. */
  vitrina(id, def, acabado, team) {
    const vm = this.viewmodel; this.equipoDe = null; this.enVitrina = !!id; vm.armL.root.visible = vm.armR.root.visible = !id;
    if (!id) { vm.rigOverride = null; vm.adsT = 0; return; }
    vm.setTeam(team); vm.pieles.acabado(acabado); this.montar(id, def); vm.stopClip(); vm.boltHold = 0; this._switchTo = null; this.setWeaponImmediate(id); vm.stopClip();
    vm.rigOverride ??= { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
  }

  /* ---- armas especiales (especiales/index.js): una tercera ranura que se llena en el campo ---- */

  /** Deja lista en primera persona el arma especial `id`. */
  ponEspecial(id, A, forma, geos, mat) {
    if (this.states.has(id)) return; const def = fichaEspecial(id, A, forma); this.viewmodel.addEspecial(id, def, forma, geos, mat);
    this.states.set(id, { def, pattern: buildRecoilPattern(def, Rng), mag: 0, chambered: true, reserve: 0, mode: 'auto', modeIndex: 0 });
  }
  quitaEspeciales(menos = []) { for (const id of [...this.states.keys()]) if (id.startsWith('esp_') && !menos.includes(id)) { if (this.activeId === id) this.setWeaponImmediate(this.loadout[0]); this.states.delete(id); this.viewmodel.quita(id); } }
  /** Muestra en la armería el arma especial o el dron de una facción (`que`). */
  vitrinaEspecial(id, A, forma, geos, mat, que, team) {
    const vm = this.viewmodel; if (!this.states.has(id)) { if (que === 'arma') this.ponEspecial(id, A, forma, geos, mat); else { const def = fichaEspecial(id, { n: A.n }, { plantilla: 'fusil' }); vm.addEspecial(id, def, { ...forma, plantilla: 'lanzador' }, geos, mat, que); this.states.set(id, { def, pattern: [], mag: 0, chambered: true, reserve: 0, mode: 'auto', modeIndex: 0 }); } }
    this.equipoDe = null; this.enVitrina = true; vm.armL.root.visible = vm.armR.root.visible = false; vm.setTeam(team); vm.stopClip(); vm.boltHold = 0; vm.pose = null; this._switchTo = null; this.setWeaponImmediate(id); vm.stopClip(); vm.rigOverride ??= { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
    const w = vm.weapons.get(id); if (!w.caja) { w.group.updateMatrixWorld(true); const B = new THREE.Box3(), q = new THREE.Box3(), inv = w.group.matrixWorld.clone().invert(); for (const o of w.group.children) { o.geometry.computeBoundingBox(); B.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrix)); } void inv; w.caja = B; }
    return w;
  }
  piezasEspecial(id) { return this.viewmodel.weapons.get(id)?.piezas ?? {}; }
  agarrarEspecial(id, mano) { this.extra = id; this.mano = mano; this.viewmodel.stopClip(); this.viewmodel.boltHold = 0; this._switchTo = null; if (this.activeId === id) this.viewmodel.play('draw'); else this.setWeapon(id); }
  /** Vuelve al arma de la clase. */
  soltarEspecial() { const era = this.current?.especial || this._switchTo?.startsWith('esp_'); this.extra = this.mano = null; if (!era) return; this._switchTo = null; this.viewmodel.stopClip(); this.setWeaponImmediate(this.loadout[0]); this._spread = 0; this._fireTimer = 0.25; this.viewmodel.play('draw'); }

  nextWeapon() {
    const ids = this.extra ? [...this.loadout, this.extra] : this.loadout;
    const i = ids.indexOf(this.activeId);
    return this.setWeapon(ids[(i + 1) % ids.length]);
  }

  /** Tipo de munición puesto en el arma en mano. */
  get muni() { const s = this.state, L = s?.def.muni; return L ? L[s.muni ?? 0] : null; }

  /** Pasa al otro tipo de munición: descarga lo que haya y recarga. Devuelve el nuevo tipo, o null si no se puede. */
  cambiaMuni() {
    const s = this.state, L = s?.def.muni;
    if (!L || L.length < 2 || this.reloading || this.switching) return null;
    s.muni = ((s.muni ?? 0) + 1) % L.length;
    s.reserve += s.mag + (s.chambered ? 1 : 0); s.mag = 0; s.chambered = false;
    if (s.reserve > 0) this.reload();
    return L[s.muni];
  }

  cycleFireMode() {
    const s = this.state;
    if (!s || s.def.modes.length < 2) return s?.mode;
    s.modeIndex = (s.modeIndex + 1) % s.def.modes.length;
    s.mode = s.def.modes[s.modeIndex];
    this._burstLeft = 0;
    return s.mode;
  }

  reload() {
    const s = this.state;
    if (!s || s.def.especial || this.reloading || this.switching) return false;
    if (s.mag >= s.def.magSize || s.reserve <= 0 || (s.def.launch && s.chambered)) return false;
    this.viewmodel.stopClip();
    const empty = s.mag === 0 && !s.chambered;
    this.viewmodel.play(empty ? 'reloadEmpty' : 'reloadTac');
    // cargadores encintados: una recarga de cada dos es dar vuelta la mano
    if (s.def.rasgo?.cinta && s.vuelta) this.viewmodel.ritmo = 1 / s.def.rasgo.cinta;
    this._pendingReloadEmpty = empty;
    return true;
  }

  inspect() {
    if (this.reloading || this.switching || this.inspecting) return false;
    this.viewmodel.play('inspect');
    return true;
  }

  /* ====================================================================== */
  /*  firing                                                                */
  /* ====================================================================== */

  canFire() {
    const s = this.state;
    if (!s) return false;
    if (this.reloading || this.switching) return false;
    if (this._fireTimer > 0) return false;
    return s.chambered;
  }

  /** One round leaves the barrel. Returns false if the trigger clicked dry. */
  tryFire() {
    const s = this.state;
    if (!s) return false;
    if (this.reloading || this.switching || this._fireTimer > 0) return false;
    if (!s.chambered) {
      // Dry: lock the bolt back and let the player know by feel.
      this.viewmodel.boltHold = 1;
      this._fireTimer = 0.25;
      return false;
    }
    if (this.inspecting || this.viewmodel.clipName === 'lanzar' || this.viewmodel.clipName === 'golpe') this.viewmodel.stopClip();

    const def = s.def, R = def.rasgo;
    // ---- lo de cada facción (facciones/armas.js) ----
    if (R?.traba && s.mag > 1 && this.stats.fired > 0 && this.rng.float() < R.traba) { this._fireTimer = this._trabada = 1; this._burstLeft = 0; this.viewmodel.boltHold = 1; this.onTraba?.(); return false; }
    let fuerza = 1, cierra = 1, prisa = 1;
    if (R?.caudal) { const C = R.caudal; if (this._sinceShot > 102 / def.rpm + 0.3) this._caudal = 0; const k = Math.min(1, (this._caudal ?? 0) / C.tiros); this._caudal = (this._caudal ?? 0) + 1; prisa = lerp(C.de, C.a, k); cierra = 1 - C.cierra * k; }
    if (R?.corte) { if (this._sinceShot >= R.corte.espera) { fuerza = def.rpm < 120 ? R.corte.lento : R.corte.k; cierra = 0.1; } }
    const first = this._sinceShot > 0.35;
    // ---- feed the next round ----
    s.chambered = false;
    if (s.mag > 0) {
      s.mag--;
      s.chambered = true;
    } else {
      this.viewmodel.boltHold = 1;
    }

    // ---- deterministic recoil pattern ----
    const idx = Math.min(this._shotIndex, def.recoil.patternLength - 1);
    const apoyo = def.bipode && this.adsProgress > 0.5 && this.player?.stance !== 'stand' ? 0.42 : 1;
    const pitch = s.pattern[idx * 2] * apoyo;
    const yaw = s.pattern[idx * 2 + 1] * apoyo;
    this._shotIndex++;

    // ---- aim: camera forward + a spread cone ----
    const cam = this.ctx.camera;
    cam.updateMatrixWorld();
    this._camDir.set(0, 0, -1).applyQuaternion(cam.quaternion).normalize();
    this._dir.copy(this._camDir);
    const spreadRad = this.spreadDegrees * DEG * cierra;
    if (spreadRad > 1e-5) {
      const d = this.rng.disc(this._disc ?? (this._disc = { x: 0, y: 0 }));
      this._right.set(1, 0, 0).applyQuaternion(cam.quaternion);
      this._up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      this._dir
        .addScaledVector(this._right, Math.tan(spreadRad) * d.x)
        .addScaledVector(this._up, Math.tan(spreadRad) * d.y)
        .normalize();
    }

    // ---- projectile ----
    this.viewmodel.muzzleWorld(this._muzzle);
    const seed = this.rng.u32(), M = this.muni;
    if (def.launch) this.onLaunch?.(def, this._muzzle, this._dir);
    else for (let i = 0, N = M?.una ? 1 : def.perdigones ?? 1; i < N; i++) this.sim.spawn({
      origin: this._muzzle,
      dir: N > 1 ? this._abanico(def.cono) : this._dir,
      speed: def.muzzleVelocity,
      damage: def.damage * (M?.dmg ?? 1) * fuerza, recto: R?.recto,
      penetration: M?.pen ? Math.max(def.penetration, 1) * M.pen : def.penetration,
      dragK: def.dragK,
      dropoff: def.dropoff * (M?.caida ?? 1),
      maxRange: def.maxRange,
      weapon: def,
      tracer: M?.trazo || this.stats.fired % def.tracerEvery === 0,
    });

    // ---- feedback ----
    this.viewmodel.addRecoil(pitch, yaw, first);
    const p = this.player;
    if (p?.addRecoil) {
      // The camera climb is the learnable part; the viewmodel kick is the feel.
      p.addRecoil(pitch, yaw, def.recoil.roll * 0.35, def.recoil.punch);
    }
    this._spread = Math.min(def.spreadMax, this._spread + def.spreadPerShot);
    this._fireTimer = 60 / (def.rpm * prisa); this._prisa = prisa;
    this._sinceShot = 0;
    this.stats.fired++;
    this._pendingShots++;
    this._pendingFirst = this._pendingFirst || first;
    this._fireSeed = seed;

    // Shell leaves the port shortly after the shot, once the bolt is back.
    this._queueShell(def.cerrojo ? 0.5 : Math.min(0.05, this._fireTimer * 0.45));
    return true;
  }

  /** Un perdigón dentro del cono. */
  _abanico(grados) {
    const cam = this.ctx.camera, d = this.rng.disc(this._disc ?? (this._disc = { x: 0, y: 0 })), t = Math.tan(grados * DEG);
    this._right.set(1, 0, 0).applyQuaternion(cam.quaternion); this._up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    return (this._perd ??= new THREE.Vector3()).copy(this._dir).addScaledVector(this._right, t * d.x).addScaledVector(this._up, t * d.y).normalize();
  }

  /** Punto rojo del láser: donde pega la línea del caño. */
  _laser() {
    const def = this.current, on = def?.laser && !this.suspended && !this.enVitrina && !this.reloading && this.adsProgress < 0.6 && !this._state.sprint && this.viewmodel.anchor.visible;
    if (!this._punto) { if (!on) return; this._punto = new THREE.Mesh(new THREE.CircleGeometry(1, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 0.5, 0.3), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this._punto.userData.owNoShadow = true; this.ctx.scene.add(this._punto); }
    this._punto.visible = !!on; if (!on) return;
    const cam = this.ctx.camera, P = this.physics, h = P.raycast(cam.position, this._camDir.set(0, 0, -1).applyQuaternion(cam.quaternion), 90, P.MASK.WORLD | P.LAYER.ACTOR);
    if (!h.hit) { this._punto.visible = false; return; }
    this._punto.position.copy(h.point).addScaledVector(this._camDir, -0.02); this._punto.quaternion.copy(cam.quaternion); this._punto.scale.setScalar(0.006 + h.distance * 0.0016);
  }

  _queueShell(delay) {
    for (const q of this._shellQueue) {
      if (q.t < 0) {
        q.t = delay;
        return q;
      }
    }
    return null;
  }

  /* ====================================================================== */
  /*  reload / clip callbacks                                               */
  /* ====================================================================== */

  _onClipEvent(name, clipName) {
    const s = this.state;
    const isReload = clipName === 'reloadTac' || clipName === 'reloadEmpty';
    switch (name) {
      case 'start':
        if (isReload) this._emitReload('start');
        break;
      case 'magout':
        if (isReload) this._emitReload('magout');
        break;
      case 'magdrop':
        if (isReload) this._dropMagazine();
        break;
      case 'magin':
        if (isReload) {
          this._emitReload('magin');
          this._completeReload(clipName === 'reloadEmpty');
        }
        break;
      case 'cerrojo': this._emitReload('cerrojo'); break;
      case 'boltrelease':
        this.viewmodel.boltHold = 0;
        break;
      case 'end':
        if (isReload) {
          this._emitReload('end');
          this.viewmodel.boltHold = 0;
        }
        if (clipName === 'holster' && this._switchTo) {
          this.activeId = this._switchTo;
          this._switchTo = null;
          this.viewmodel.setActive(this.activeId);
          this.viewmodel.play('draw');
          this._shotIndex = 0;
          this._spread = 0;
        }
        break;
      default:
        break;
    }
  }

  /**
   * The chambered-round model: a tactical reload keeps the round in the chamber
   * and gives you magSize+1; an empty reload has to feed one out of the fresh
   * magazine, so you end up with exactly magSize.
   */
  _completeReload(empty) {
    const s = this.state;
    if (!s) return;
    const want = s.def.magSize - s.mag;
    const take = Math.min(want, s.reserve);
    s.reserve -= take; s.vuelta = !s.vuelta;
    s.mag += take;
    if (empty && !s.chambered && s.mag > 0) {
      s.mag--;
      s.chambered = true;
    }
    this._shotIndex = 0;
  }

  _emitReload(phase) {
    this._reloadPayload.weapon = this.current;
    this._reloadPayload.phase = phase;
    this.ctx.events.emit('weapon:reload', this._reloadPayload);
  }

  /** Spawn the discarded magazine as a real rigid body in the world. */
  _dropMagazine() {
    const phys = this.physics ?? (this.physics = this.ctx.peek('physics'));
    const w = this.viewmodel.active;
    if (!w) return;
    const proxy = this._magProxy(w);
    if (!proxy) return;
    const mag = w.parts.magazine;
    mag.updateMatrixWorld();
    proxy.group.position.setFromMatrixPosition(mag.matrixWorld);
    proxy.group.quaternion.setFromRotationMatrix(mag.matrixWorld);
    proxy.group.visible = true;
    // Magazine geometry hangs below its origin, so bias the body centre down.
    const half = w.magLen * 0.45;
    proxy.group.position.y -= half * 0.4;

    const vel = this._tmp.set(0, -0.7, 0);
    const pv = this.player?.velocity;
    if (pv) vel.add(pv);
    vel.x += this.rng.signed() * 0.25;
    vel.z += this.rng.signed() * 0.25;

    if (phys?.spawnDebris) {
      proxy.body = phys.spawnDebris(proxy.group.position, vel, {
        size: Math.max(0.02, w.magLen * 0.28),
        surface: 'rubber',
        mass: 0.38,
        lifetime: 22,
        restitution: 0.18,
        object3D: proxy.group,
      });
      proxy.until = this.ctx.time.elapsed + 22;
    } else {
      proxy.until = this.ctx.time.elapsed + 2;
    }
  }

  /** Two reusable world-space magazine props per weapon. */
  _magProxy(w) {
    if (!this._magPools) this._magPools = new Map();
    let pool = this._magPools.get(w.id);
    if (!pool) {
      pool = [];
      for (let i = 0; i < 2; i++) {
        const group = new THREE.Object3D();
        group.name = `dropped-mag-${w.id}-${i}`;
        group.visible = false;
        // Share the viewmodel's geometry and materials; the world copy needs no
        // resources of its own.
        w.parts.magazine.traverse((o) => {
          if (o.isMesh) {
            const m = new THREE.Mesh(o.geometry, o.material);
            m.position.copy(o.position);
            m.quaternion.copy(o.quaternion);
            m.castShadow = true;
            group.add(m);
          }
        });
        this.ctx.scene.add(group);
        pool.push({ group, body: null, until: 0 });
        this._droppedMags.push(pool[i]);
      }
      this._magPools.set(w.id, pool);
    }
    // Reuse the oldest.
    let best = pool[0];
    for (const p of pool) if (p.until < best.until) best = p;
    if (best.body && this.physics?.removeRigidBody) this.physics.removeRigidBody(best.body);
    best.body = null;
    return best;
  }

  /* ====================================================================== */
  /*  frame                                                                 */
  /* ====================================================================== */

  fixedUpdate(h) {
    this.sim.fixedUpdate(h);
  }

  update(dt, ctx) {
    const s = this.state;
    if (!s) return;
    const def = s.def;
    const input = ctx.input;
    const player = this.player ?? (this.player = ctx.peek('player'));
    const st = this._state;

    this._sinceShot += dt;
    if (this._fireTimer > 0) this._fireTimer -= dt;
    if (this._trabada > 0 && (this._trabada -= dt) <= 0) this.viewmodel.boltHold = 0;
    // las armas de sol se cargan solas
    const S = def.rasgo?.sol, falta = def.magSize - s.mag;
    if (S && this._sinceShot > S.espera && !this.reloading && !this.switching && !this.suspended && (falta > 0 || !s.chambered)) {
      s.sol = (s.sol ?? 0) + (dt * def.magSize * (this.sol ?? 1)) / S.llena;
      while (s.sol >= 1) { s.sol--; if (!s.chambered) { s.chambered = true; this.viewmodel.boltHold = 0; } else if (s.mag < def.magSize) s.mag++; }
    }
    if (this._burstCooldown > 0) this._burstCooldown -= dt;

    // ---- spread recovery -------------------------------------------------
    const rest = this._restSpread(def, player, st);
    this._spread = Math.max(rest, this._spread - def.spreadDecay * dt * (1 + this.adsProgress));
    if (this._sinceShot > 0.6) this._shotIndex = 0;

    // ---- gather state ----------------------------------------------------
    const live = !input.frozen && input.enabled !== false && this.debugMode === null && !this.suspended;
    const anchor = this.viewmodel.anchor;
    const scoped = def.scope && this.adsProgress > 0.82;
    if (anchor) anchor.visible = this.enVitrina || (!this.suspended && !scoped);
    ctx.config.adsFovScale = def.adsFov ?? 0.74;
    ctx.config.adsSensScale = def.scope ? def.adsFov * 1.1 : 0.65;
    st.ads = live ? (input.ads || player?.adsRequested === true) && !def.sinMira : this.debugMode === 'ads';
    st.sprint = live ? player?.sprinting === true && this._sinceShot > 0.3 : false;
    st.speed = player?.horizontalSpeed ?? player?.speed ?? 0;
    st.crouch = player?.stance === 'crouch';
    st.airborne = player?.airborne === true;
    st.lowReady = player?.state === 'mantle' || player?.mantling === true;
    st.empty = s.mag === 0 && !s.chambered;

    // ---- input -----------------------------------------------------------
    if (live) {
      if (input.actionPressed('reload')) this.reload();
      if (input.pressed('KeyB') && !this.llevaCarga && s.def.modes.length > 1) { const m = this.cycleFireMode(); this.ctx.events.emit('war:note', { text: { auto: 'Tiro automático', burst: 'Ráfagas cortas', semi: 'Tiro a tiro' }[m] ?? m }); }
      if (input.pressed('KeyI')) this.inspect();
      if (input.pressed('Digit1')) this.setWeapon(this.loadout[0]);
      if (input.pressed('Digit2')) this.setWeapon(this.loadout[1]);
      if (this.extra && input.pressed('Digit3')) this.setWeapon(this.extra);
      if (input.pressed('KeyX')) this.nextWeapon();
      if (input.wheel) this.nextWeapon();
      if (!def.especial) this._runTrigger(dt, input.fire, input.firePressed, def, s);
      st.trigger = input.fire && this.canFire();
      // Auto-reload on a dry trigger pull, like every modern shooter.
      if (input.firePressed && st.empty) this.reload();
    } else if (this.debugMode) {
      this._runDebug(ctx);
      st.trigger = this._sinceShot < 0.09;
    }

    // Push the ADS curve to the player so camera FOV / move speed follow it.
    player?.setAdsProgress?.(this.viewmodel.adsT);

    this.stats.live = this.sim.stats.live;
    this.stats.fired = this.sim.stats.fired;
  }

  /** Fire-mode state machine. */
  _runTrigger(dt, held, pressed, def, s) {
    switch (s.mode) {
      case 'auto':
        if (held) this.tryFire();
        break;
      case 'burst':
        if (pressed && this._burstLeft === 0 && this._burstCooldown <= 0) {
          this._burstLeft = def.burstCount;
        }
        if (this._burstLeft > 0 && this._fireTimer <= 0) {
          if (this.tryFire()) {
            this._burstLeft--;
            this._fireTimer = 60 / (def.burstRpm * (this._prisa ?? 1));
            if (this._burstLeft === 0) this._burstCooldown = def.burstDelay;
          } else {
            this._burstLeft = 0;
          }
        }
        break;
      default: // semi
        if (pressed) this.tryFire();
        break;
    }
  }

  _restSpread(def, player, st) {
    let base = lerp(def.spreadHip, def.spreadAds, this.adsProgress);
    if (st.crouch) base *= SPREAD_MODS.crouch;
    if (player?.stance === 'prone') base *= SPREAD_MODS.prone;
    if (st.speed < 0.4) base *= SPREAD_MODS.still;
    else if (st.speed > 3.2) base *= SPREAD_MODS.walking;
    if (st.sprint) base *= SPREAD_MODS.sprinting;
    if (st.airborne) base *= SPREAD_MODS.airborne;
    if (def.bipode && st.crouch) base *= 0.6;
    return base * this.spreadScale;
  }

  lateUpdate(dt, ctx) {
    const vm = this.viewmodel;
    if (!vm) return;
    vm.update(dt, this._state); this._laser();

    // ---- muzzle flash / audio, now that the pose is final ---------------
    if (this._pendingShots > 0) {
      const def = this.current;
      vm.muzzleWorld(this._firePayload.origin);
      vm.boreDir(this._firePayload.dir);
      this._firePayload.weapon = def;
      this._firePayload.seed = this._fireSeed >>> 0;
      for (let i = 0; i < this._pendingShots; i++) {
        ctx.events.emit('weapon:fire', this._firePayload);
      }
      this._pendingShots = 0;
      this._pendingFirst = false;
    }

    // ---- deferred shell ejection ---------------------------------------
    for (const q of this._shellQueue) {
      if (q.t < 0) continue;
      q.t -= dt;
      if (q.t > 0) continue;
      q.t = -1;
      vm.ejectWorld(this._shellPayload.position);
      vm.ejectVelocity(this._shellPayload.velocity, 2.3 + this.rng.float() * 1.2);
      const pv = this.player?.velocity;
      if (pv) this._shellPayload.velocity.add(pv);
      this._shellPayload.velocity.y += 1.1;
      this._shellPayload.weapon = this.current;
      const shell = vm.active?.shell;
      this._shellPayload.caseLen = shell?.caseLen ?? 0.0446;
      this._shellPayload.caseRadius = shell?.rimR ?? 0.00495;
      this._shellPayload.spin = 28 + this.rng.float() * 34;
      ctx.events.emit('weapon:shell', this._shellPayload);
    }

    // ---- retire dropped magazines --------------------------------------
    if (this._droppedMags.length) {
      const now = ctx.time.elapsed;
      for (const p of this._droppedMags) {
        if (p.group.visible && p.until && now > p.until) {
          p.group.visible = false;
          if (p.body && this.physics?.removeRigidBody) {
            this.physics.removeRigidBody(p.body);
            p.body = null;
          }
        }
      }
    }
  }

  /* ====================================================================== */
  /*  capture harness                                                       */
  /* ====================================================================== */

  /**
   * Freeze the viewmodel in a photogenic state.
   * The harness applies a shot, then pumps `SETTLE` frames before grabbing the
   * frame, so 'fire' schedules a short burst that peaks right at the capture.
   */
  debugPose(kind = 'idle', opts = {}) {
    const vm = this.viewmodel;
    this.debugMode = kind;
    this.setWeaponImmediate('rifle');
    vm.stopClip();
    vm.recPos.reset();
    vm.recRot.reset();
    vm.settle.reset();
    vm.lag.reset();
    vm.lagRot.reset();
    vm.boltHold = 0;
    vm.boltCycle = 0;
    vm.sprintT = 0;
    vm.lowReadyT = 0;
    vm.bobPhase = 0;
    vm._angVel.yaw = 0;
    vm._angVel.pitch = 0;
    vm._hasPrev = false;
    // A fixed, non-zero noise phase: a settled but not artificially symmetric pose.
    vm.noiseT = 12.37;
    vm.debugFrozen = true;
    this._spread = kind === 'ads' ? 0.24 : 2.05;
    this._sinceShot = 10;
    this._debugFrame = 0;

    const s = this.state;
    if (s) {
      s.mag = kind === 'fire' ? 22 : s.def.magSize;
      s.chambered = true;
      s.reserve = s.def.reserve;
    }

    if (kind === 'ads') {
      vm.adsT = 1;
      this._state.ads = true;
    } else {
      vm.adsT = 0;
      this._state.ads = false;
    }
    this._state.sprint = false;
    this._state.speed = 0;
    this._state.trigger = false;
    // Frames (at the harness's fixed 60 Hz) on which to fire for the 'fire'
    // shot. The burst has to land at the END of the harness's settle window: a
    // flash core lives 52 ms (~3 frames), so the last rounds must leave the
    // barrel a frame or two before the grab or there is nothing to photograph.
    // `grabFrame` is how many frames the harness will pump — it is a CLI flag
    // (`--settle`), so it cannot be hard-coded here. The offsets below straddle
    // the grab because the harness pumps on its own rAF chain, which can land a
    // frame either side of the engine's.
    // A flash core lives 52 ms — about three frames at 60 Hz — while the exact
    // frame the shutter lands on is only known to within a handful of frames
    // (the harness pumps its settle count on its own rAF chain, then the
    // screenshot RPC costs a few more). So: three spaced rounds early to fill
    // the frame with drifting smoke, brass in flight and a tracer, then a
    // sustained tail on a 2-frame cadence, so a flash is lit continuously
    // across the whole uncertainty window.
    //
    // The cadence was 3 frames, which is the flash core's own lifetime rounded
    // UP: measured across settle 86/88/90/92/94, frame 90 landed in the trough
    // between two cores and photographed a dying flash (10k hot pixels against
    // 26-29k on either side). Two frames guarantees overlap.
    if (kind === 'fire') {
      const grab = Math.round(opts?.grabFrame ?? 90);
      const frames = [grab - 26, grab - 19, grab - 12];
      for (let f = grab - 6; f <= grab + 18; f += 2) frames.push(f);
      this._scriptFrames = frames.filter((f) => f >= 2);
    } else {
      this._scriptFrames = null;
    }
    return kind;
  }

  /** Swap without the draw animation (harness + debug only). */
  setWeaponImmediate(id) {
    if (!this.states.has(id)) return false;
    this._switchTo = null;
    this.activeId = id; this._piel(id);
    this.viewmodel.setActive(id);
    return true;
  }

  /** Un arma juntada del piso se ve como la hizo su dueño (`def.de`), en manos del jugador. */
  _piel(id) {
    const T = this.equipoDe, vm = this.viewmodel, s = this.states.get(id); if (!T || !s || s.def.especial) return; const de = s.def.de ?? T; if (vm.pieles.bando === de && vm.pieles.brazos === T) return;
    vm.setTeam(de, T); for (const k of this.loadout) if (this.states.has(k)) vm.montar(k, this.states.get(k).def);
  }

  _runDebug(ctx) {
    this._debugFrame = (this._debugFrame ?? 0) + 1;
    const frames = this._scriptFrames;
    if (!frames) return;
    for (const f of frames) {
      if (f === this._debugFrame) {
        this._fireTimer = 0;
        this.tryFire();
      }
    }
  }

  /* ====================================================================== */

  resize() {}

  dispose() {
    for (const off of this._off ?? []) off();
    this.sim?.clear();
    for (const p of this._droppedMags) {
      p.group.removeFromParent();
      if (p.body && this.physics?.removeRigidBody) this.physics.removeRigidBody(p.body);
    }
    this._droppedMags.length = 0;
    this.viewmodel?.dispose();
    this.mats?.dispose();
  }
}
