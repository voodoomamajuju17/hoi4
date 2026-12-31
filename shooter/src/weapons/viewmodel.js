import { bandos } from '../facciones/index.js';
import * as THREE from 'three';
import { Arm, HAND_POSES } from './hands.js';
import { buildClips, makeSampleResult, AGARRE_ARRIBA } from './clips.js';
import { triCount, mergeAll } from './geometry.js';
import { ARMAS, fichaDe, armarVisor, Pieles, NODOS_ESPECIAL } from './models.js';
import { armarPiezas, ubica } from '../especiales/piezas.js';
import { deformar, otroVisor, piezas } from './taller.js';
import {
  Spring,
  Spring3,
  Noise1,
  clamp,
  clamp01,
  lerp,
  damp,
  smootherstep,
  wrapPi,
  TAU,
} from './mathx.js';

/**
 * THE VIEWMODEL RIG.
 *
 * Everything the player looks at for the whole game happens in this file. It is
 * a stack of *additive procedural layers* over one base pose — no baked clips
 * for anything continuous:
 *
 *   base      hip / ADS / sprint / low-ready pose blend
 *   sway      layered incommensurate noise, so idle never visibly loops
 *   bob       stride-driven figure-eight, scaled by speed and stance
 *   lag       the gun TRAILS camera rotation on a spring, overshoots, settles.
 *             This is the single detail that makes a viewmodel feel real.
 *   recoil    per-shot rotational + positional impulse, spring-damper return
 *   clip      keyframed reload / inspect / draw additive offset
 *
 * ADS alignment is computed, not authored: the rig solves for the translation
 * that puts the weapon's sight node exactly on the camera axis at the right eye
 * relief, so the optic is pixel-centred at full ADS whatever the weapon.
 *
 * The scene graph:
 *   viewScene
 *     anchor          <- copies the world camera transform every frame, so the
 *                        gun is lit and shadowed as if it were in the world
 *       rig           <- the animation stack writes here
 *         weapon      <- body meshes + moving-part groups
 *         armL/armR   <- two-bone IK, hands welded to the weapon's grips
 *       reticle       <- collimated dot, placed on the optical axis in camera
 *                        space so it behaves like real glass
 */

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'XYZ');
const _m = new THREE.Matrix4();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

/**
 * Re-shape the curvature vertex masks baked by `materials.bakeMasks`.
 *
 * bakeMasks writes a LINEAR convexity ramp into vColor.rgb (wear / grime / AO).
 * On architecture that is right — a wall has interior vertices for the ramp to
 * fall off against. On chamfered hard-surface geometry there are none, so the
 * ramp runs from the chamfer to the middle of the panel and the whole face
 * reads as worn metal. Raising the exponent collapses that ramp back onto the
 * chamfer's own vertices, which is the outer 1-2 mm of the edge — the only place
 * a rifle actually polishes through.
 *
 * @param {THREE.BufferGeometry} geo   must already carry a `color` attribute
 */
function shapeMasks(geo, o) {
  const col = geo.getAttribute('color');
  if (!col) return geo;
  const a = col.array;
  const amp = [o.wearAmp ?? 1, o.grimeAmp ?? 1, o.aoAmp ?? 1];
  const exp = [o.wearExp ?? 1, o.grimeExp ?? 1, o.aoExp ?? 1];
  for (let i = 0; i < a.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = a[i + k];
      a[i + k] = v <= 0 ? 0 : amp[k] * Math.pow(v > 1 ? 1 : v, exp[k]);
    }
  }
  col.needsUpdate = true;
  return geo;
}

/** Right-handed hand basis from a finger direction and a back-of-hand direction. */
function handBasis(out, finger, back) {
  _v.set(-finger[0], -finger[1], -finger[2]).normalize(); // hand +Z
  _v2.set(back[0], back[1], back[2]);
  _v2.addScaledVector(_v, -_v2.dot(_v));
  if (_v2.lengthSq() < 1e-8) _v2.set(0, 1, 0).addScaledVector(_v, -_v.y);
  _v2.normalize(); // hand +Y
  _v3.crossVectors(_v2, _v).normalize(); // hand +X
  _m.makeBasis(_v3, _v2, _v);
  return out.setFromRotationMatrix(_m);
}

/** Corrimiento de hombros (m) y de codos al apuntar con la pistola. */
const PISTOLA = { z: 0.2, y: -0.06, p: 1.2 };

export class Viewmodel {
  constructor(ctx, mats, modelos) {
    this.ctx = ctx;
    this.mats = mats;
    this.pieles = new Pieles(modelos, bandos()[0]);
    this.rng = ctx.rng.fork();

    this.anchor = new THREE.Object3D();
    this.anchor.name = 'ow-viewmodel-anchor';
    this.rig = new THREE.Object3D();
    this.rig.name = 'ow-viewmodel-rig';
    this.anchor.add(this.rig);
    ctx.viewScene.add(this.anchor);

    // ---- arms -------------------------------------------------------------
    // Shoulder joints in CAMERA space: ~200 mm lateral, ~210 mm below the eye
    // and only just behind it.
    //
    // Two constraints fight here. Too far BACK and a 570 mm arm cannot reach the
    // handguard, so the two-bone solve clamps and the elbow locks dead straight
    // — the "broomstick arm". Too far FORWARD (a properly bladed stance) and the
    // upper arm itself lands inside the near frustum, so a 100 mm-wide sleeve
    // fills half the screen. The support hand is therefore placed on the REAR of
    // the handguard instead, which buys the reach without moving the joint into
    // shot.
    this.armR = new Arm(1, this.pieles, {
      scale: 1,
      shoulderX: 0.205,
      shoulderY: -0.2,
      shoulderZ: 0.06,
      pose: 'grip',
    });
    // The shoulders stay BEHIND the eye. Blading the support shoulder forward to
    // reach the handguard was tried and measured: at z=-0.075 the 89 mm forearm
    // sleeve crosses the frame diagonally and hides the barrel and the muzzle,
    // which is precisely the failure the note above warns about. The reach is
    // bought by cheating the bones 10% long instead — see hands.js L_UPPER.
    this.armL = new Arm(-1, this.pieles, {
      scale: 0.97,
      shoulderX: 0.2,
      shoulderY: -0.22,
      shoulderZ: 0.02,
      pose: 'clamp',
    });
    this.rig.add(this.armR.root);
    this.rig.add(this.armL.root);
    // Body-fixed shoulders, expressed in camera space and re-based into rig
    // space every frame so the elbows do not swing when the gun moves.
    this.shoulderR = new THREE.Vector3(0.205, -0.2, 0.06);
    this.shoulderL = new THREE.Vector3(-0.2, -0.22, 0.02);

    // ---- reticle ----------------------------------------------------------
    this.reticle = new THREE.Object3D();
    this.reticle.name = 'ow-reticle';
    this.anchor.add(this.reticle);
    /**
     * A 2 MOA dot with a soft halo, a dark keyline and a 12-segment outer ring.
     *
     * All four are authored at UNIT radius and scaled together by the dot's
     * angular size in `_updateReticle`, so the whole reticle is one shape that
     * grows and shrinks as a unit — proportions can never drift.
     *
     *   core     the emitter. 0xff1a08 at intensity 1.35, and the intensity is
     *            measured — twice, because the first analysis was wrong.
     *
     *            The old note here reasoned about how much GREEN the emitter adds
     *            and concluded 3.2 was safe. It is not, and the reason is the tone
     *            curve, not the additive maths: the frame is graded with AgX (see
     *            render/composite.js), and AgX's whole signature is that it
     *            DESATURATES as it approaches display white. A pixel whose red
     *            channel is 3.2 over a mid-grey background comes out of the curve
     *            at rgb(255,248,239) whatever its green and blue were — measured on
     *            ads.png, a white dot, exactly what the previous note said it had
     *            fixed. There is no colour available up there.
     *            0.95 keeps the core on the near-linear part of the curve, where a
     *            saturated red stays a saturated red, and the halo + ring below are
     *            what carry the "it is an emitter" read instead of raw radiance.
     *   halo     1.6x the core radius, ~6% alpha. This is the bloom seed and the
     *            reason the dot looks like it is BEHIND glass. It has to stay
     *            tight; the old 0.0095 rad / 0.34 alpha halo was 23 px across and
     *            was what actually read on screen — a soft salmon blob.
     *   rim      a NORMALLY blended dark keyline. Additive blending cannot draw
     *            anything darker than what is behind it, so without a separate
     *            ring the dot dissolves the moment it crosses a blown-out sky.
     *   ring     12 arc segments at 3.2x the dot radius, 35% of its radiance.
     *            A bare dot at 8 px is indistinguishable from a dead subpixel;
     *            the segmented ring is what makes it read as an EMITTER, and it
     *            is the standard 65 MOA circle-dot every modern sight ships.
     */
    const core = new THREE.CircleGeometry(1, 32);
    const halo = new THREE.CircleGeometry(1.6, 32);
    const rim = new THREE.RingGeometry(1, 1.42, 32, 1);
    const RING_SEGS = 12;
    const ringArcs = [];
    for (let i = 0; i < RING_SEGS; i++) {
      const a0 = (i / RING_SEGS) * TAU;
      ringArcs.push(new THREE.RingGeometry(2.98, 3.42, 4, 1, a0, (TAU / RING_SEGS) * 0.56));
    }
    const ring = mergeAll(ringArcs);
    this._reticleGeo = [core, halo, rim, ring];
    this.dotCore = new THREE.Mesh(core, mats.reticle(0xff1206, 0.95));
    this.dotHalo = new THREE.Mesh(halo, mats.reticle(0xff2a0c, 0.34));
    this.dotRim = new THREE.Mesh(rim, mats.reticleOutline(0.85));
    this.dotRing = new THREE.Mesh(ring, mats.reticle(0xff1206, 0.95 * 0.5));
    this.dotHalo.renderOrder = 19;
    this.dotRim.renderOrder = 20;
    this.dotRing.renderOrder = 20;
    this.dotCore.renderOrder = 21;
    this.reticle.add(this.dotHalo);
    this.reticle.add(this.dotRim);
    this.reticle.add(this.dotRing);
    this.reticle.add(this.dotCore);
    for (const m of [this.dotCore, this.dotHalo, this.dotRim, this.dotRing]) {
      m.frustumCulled = false;
      m.userData.owNoPrepass = true;
      m.userData.owNoShadow = true;
    }

    // ---- animation state --------------------------------------------------
    this.weapons = new Map();
    this.active = null;

    this.adsT = 0;
    this.adsTarget = 0;
    this.sprintT = 0;
    this.lowReadyT = 0;
    this.bobPhase = 0;
    this.stepT = 0;
    this.noiseT = 0;
    this.triggerT = 0;
    this.triggerTarget = 0;

    this.lag = new Spring3(5.4, 0.46);
    this.lagRot = new Spring3(6.2, 0.42);
    this.recPos = new Spring3(9, 0.42);
    this.recRot = new Spring3(9, 0.42);
    this.jumpSpring = new Spring(5.5, 0.5);
    this.landSpring = new Spring(7.5, 0.55);
    this.settle = new Spring3(2.2, 0.7);

    this.noise = [];
    for (let i = 0; i < 6; i++) this.noise.push(new Noise1(this.rng, 512));
    this.noiseRates = [0.13, 0.19, 0.271, 0.083, 0.117, 0.163];

    this._angVel = { yaw: 0, pitch: 0 };
    this._prevYaw = 0;
    this._prevPitch = 0;
    this._hasPrev = false;

    // clip playback
    this.clip = null;
    this.clipT = 0;
    this.clipPrevT = 0;
    this.clipResult = makeSampleResult();
    this.onClipEvent = null;

    // moving-part drive
    this.boltCycle = 0; // 0..1, driven by firing
    this.boltHold = 0; // 1 = locked back (empty)
    this.magInHand = 0;
    this.magVisible = true;

    // preallocated working state
    this._basePos = new THREE.Vector3();
    this._baseQuat = new THREE.Quaternion();
    this._adsPos = new THREE.Vector3();
    this._adsQuat = new THREE.Quaternion();
    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();
    this._handPos = new THREE.Vector3();
    this._handQuat = new THREE.Quaternion();
    this._handPosL = new THREE.Vector3();
    this._handQuatL = new THREE.Quaternion();
    this._sightLocal = new THREE.Vector3();
    this._lhandTarget = new THREE.Vector3();
    this._lhandFinger = [0, 0, 0];
    this._lhandBack = [0, 0, 0];
    this._muzzleWorld = new THREE.Vector3();
    this._muzzleDir = new THREE.Vector3();
    this._ejectWorld = new THREE.Vector3();
    this._ejectVel = new THREE.Vector3();

    this.debugFrozen = false;
    /** Set false by the preview harness to leave the cameras alone. */
    this.trackCamera = true;
    this.rigOverride = null;
    this._scriptedFire = -1;
    this._scriptShots = 0;
  }

  /* ====================================================================== */
  /*  construction                                                          */
  /* ====================================================================== */

  /**
   * Turn a model description (body + moving assemblies + nodes) into meshes.
   * One mesh per material per assembly: a whole rifle lands in 7-9 draw calls.
   */
  addWeapon(id, def) {
    const A = fichaDe(this.pieles.bando, id);
    const group = new THREE.Object3D();
    group.name = `weapon-${id}`;
    group.visible = false;
    this.rig.add(group);

    const antes = this.pieles.tris;
    this.pieles.poner(group, id + '.body');
    const parts = {};
    for (const name of A.partes) {
      const sub = new THREE.Object3D();
      sub.name = `${id}-${name}`;
      group.add(sub);
      this.pieles.poner(sub, id + '.' + name);
      parts[name] = sub;
    }
    let tris = this.pieles.tris - antes;

    // El visor lo comparten los dos bandos: es geometría propia porque lleva vidrio, bafle y punto rojo.
    const visor = armarVisor(id);
    const base = visor.enCorredera ? parts.slide : new THREE.Object3D();
    if (!visor.enCorredera) { base.position.x = visor.x; group.add(base); }
    const meshes = this._armar(visor.asm, base, `${id}-visor`);
    for (const m of meshes) tris += triCount(m.geometry);

    const entry = {
      id, def, group, parts, meshes, tris,
      // the sight point, in weapon space
      sight: new THREE.Vector3().fromArray(visor.sight),
      muzzle: new THREE.Vector3().fromArray(A.boca),
      eject: new THREE.Vector3(), ejectDir: new THREE.Vector3(), optic: visor.optica,
      magSeatPos: new THREE.Vector3(), magSeatQuat: new THREE.Quaternion(), chargePull: new THREE.Vector3(), boltTravel: new THREE.Vector3(), slideTravel: new THREE.Vector3(),
      lhandPose: id === 'pistol' ? 'cup' : 'clamp',
      visor, fabrica: meshes.slice(), extra: null, clave: '',
    };
    this._acomodar(entry);
    this.weapons.set(id, entry);
    return entry;
  }

  /** Pone cada pieza móvil y los puntos de agarre donde los tiene la facción del jugador. Se repite al cambiar de bando. */
  _acomodar(w) {
    const A = fichaDe(this.pieles.bando, w.id), n = A.nodos, p = w.parts; if (w.ficha === A) return; w.ficha = A; w.nodos = n;
    for (const [k, q] of [['magazine', 'magSeat'], ['charging', 'chargeRest'], ['bolt', 'boltRest'], ['slide', 'slideRest'], ['trigger', 'triggerPivot'], ['selector', 'selectorPivot']]) if (p[k] && n[q]) applyNode(p[k], n[q]);
    w.eject.fromArray(n.eject); w.ejectDir.fromArray(n.ejectDir).normalize();
    w.magSeatPos.fromArray(n.magSeat.pos); w.magSeatQuat.setFromEuler(new THREE.Euler().fromArray(n.magSeat.rot));
    w.gripR = n.gripR; w.gripL = n.gripL; w.triggerPull = n.triggerPull ?? -0.3; w.magLen = A.magLen; w.shell = A.shell;
    w.chargePull.fromArray(n.chargePull ?? [0, 0, 0]); w.boltTravel.fromArray(n.boltTravel ?? [0, 0, 0]); w.slideTravel.fromArray(n.slideTravel ?? [0, 0, 0]);
    w.clips = buildClips(n, w.def); this._fitSupportHand(w);
  }

  /**
   * Un arma especial: la malla viene suelta por piezas (especiales/formas) y las manos usan los puntos de una de las comunes.
   * `entry.piezas` son los objetos que cada arma mueve a su gusto.
   */
  addEspecial(id, def, F, geos, mat, que = 'arma') {
    const n = F.nodos ? { ...NODOS_ESPECIAL[F.plantilla], ...F.nodos } : NODOS_ESPECIAL[F.plantilla], group = new THREE.Object3D(), piezas = {}; group.name = `weapon-${id}`; group.visible = false; this.rig.add(group); let tris = 0;
    armarPiezas(geos, que, F, (geo, k, e, esp) => { const o = new THREE.Mesh(geo, mat); o.name = `${id}.${k === 'cuerpo' ? 'body' : k}`; o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; ubica(o, e, esp); group.add(o); (piezas[k] ??= []).push(o); tris += geo.index.count / 3; });
    const V = (a) => new THREE.Vector3().fromArray(a ?? [0, 0, 0]), entry = {
      id, def, group, parts: {}, meshes: [], tris, nodos: n, clips: buildClips(n, def), sight: V([F.ojo?.[0] ?? 0, F.ojo?.[1] ?? 0.15, 0]), muzzle: V(F.boca), eject: V(n.eject), ejectDir: V(n.ejectDir).normalize(), optic: null, magSeatPos: V(n.magSeat.pos), magSeatQuat: new THREE.Quaternion(), gripR: n.gripR, gripL: n.gripL,
      chargePull: V(), boltTravel: V(), slideTravel: V(), triggerPull: -0.3, magLen: 0.2, shell: null, lhandPose: F.plantilla === 'espada' ? 'grip' : 'clamp', visor: null, fabrica: [], extra: null, clave: '', piezas,
    };
    if (F.plantilla === 'fusil') this._fitSupportHand(entry); this.weapons.set(id, entry); return entry;
  }
  quita(id) { const w = this.weapons.get(id); if (!w) return; if (this.active === w) this.active = null; w.group.removeFromParent(); this.weapons.delete(id); }

  /** Pasa un conjunto a mallas, con desgaste en los cantos y mugre en los rincones por vértice. */
  _armar(asm, padre, nombre) {
    const bake = this.mats.lib?.bakeMasks?.bind(this.mats.lib) ?? null, L = [];
    for (const [matKey, geo] of asm.build()) {
      if (bake) {
        bake(geo, { wear: 1, grime: 1, ao: 1, edgeThreshold: 0.16, rng: this.rng });
        const soft = matKey === 'rubber';
        shapeMasks(geo, { wearAmp: soft ? 0.42 : 0.62, wearExp: soft ? 3.4 : 2.8, grimeAmp: 1.15, grimeExp: 1.25, aoAmp: 1.0, aoExp: 1.15 });
      }
      const mesh = new THREE.Mesh(geo, this.mats.get(matKey));
      mesh.name = `${nombre}-${matKey}`;
      mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
      padre.add(mesh); L.push(mesh);
    }
    return L;
  }

  /** Deja el chasis `id` con los números y la forma de `def` (battle/arsenal.js): caño, cargador, mira y accesorios. */
  montar(id, def) {
    const w = this.weapons.get(id), F = def.forma, A = w.ficha; w.def = def; w.clips = buildClips(w.nodos, def); if (!F) return w;
    const clave = this.pieles.bando + JSON.stringify(F); if (clave === w.clave) return w; w.clave = clave;
    const otro = !!F.mira, boca = A.boca[2] - F.canon;
    for (const m of w.group.children) if (m.name === `piel-${id}.body`) m.geometry = deformar(m.userData.base, id, F, otro, A.taller);
    for (const m of w.parts.magazine?.children ?? []) if (m.userData.base) m.scale.set(...F.cargador);
    w.magLen = A.magLen * F.cargador[1];
    if (w.extra) { w.extra.removeFromParent(); w.extra.traverse((o) => o.geometry?.dispose()); }
    const G = (w.extra = new THREE.Object3D()); w.group.add(G);
    for (const m of w.fabrica) m.visible = !otro;
    const V = otro ? otroVisor(id, F.mira) : w.visor; if (otro) this._armar(V.asm, G, `${id}-mira`);
    w.optic = V.optica; w.sight.fromArray(V.sight);
    const Z = piezas(id, F.piezas, boca, F.grueso, A.taller); if (F.piezas.length) this._armar(Z.asm, G, `${id}-pieza`);
    w.muzzle.set(A.boca[0], A.boca[1], boca - Z.avance);
    return w;
  }

  /** Brazos y armas del bando del jugador. */
  setTeam(team, brazos = team) { if (this.pieles.vestir(team, brazos)) for (const w of this.weapons.values()) if (w.visor) { this._acomodar(w); w.clave = null; } }

  /** Cierra los dedos de la mano de apoyo sobre el guardamano, una vez por arma (Arm.fitToCylinder). */
  _fitSupportHand(w) {
    const hg = w.nodos.handguard;
    const gL = w.gripL;
    if (!hg || !gL || w.id === 'pistol') return;
    this._handPosL.fromArray(gL.pos);
    handBasis(this._handQuatL, gL.finger ?? [0.82, 0.5, -0.28], gL.back ?? [-0.5, 0.32, -0.8]);
    const poseName = `clamp:${w.id}`;
    this.armL.setPose('clamp');
    this.armL.fitToCylinder(
      this._handPosL,
      this._handQuatL,
      hg.axis,
      hg.dir,
      hg.r,
      { clearance: 0.001, poseName }
    );
    w.lhandPose = poseName;
    this.armL.setPose(poseName);
  }

  setActive(id) {
    const w = this.weapons.get(id);
    if (!w || w === this.active) return this.active;
    if (this.active) this.active.group.visible = false;
    this.active = w;
    w.group.visible = true;
    this.recPos.reset();
    this.recRot.reset();
    this.settle.reset();
    this.boltCycle = 0;
    this.tiroT = 9; this.racha = 0; this.boltHold = 0;
    this.magInHand = 0;
    this.magVisible = true;
    this.armR.setPose('grip');
    // The FITTED clamp for this weapon, not the authored one — see _fitSupportHand.
    this.armL.setPose(w.lhandPose ?? (id === 'pistol' ? 'cup' : 'clamp'));
    return w;
  }

  /* ====================================================================== */
  /*  clip playback                                                         */
  /* ====================================================================== */

  play(name) {
    const w = this.active;
    if (!w) return 0;
    const clip = w.clips[name];
    if (!clip) return 0;
    this.clip = clip;
    this.clipT = 0;
    this.clipPrevT = -1; this.ritmo = 1;
    return clip.duration;
  }

  stopClip() {
    this.clip = null;
    this.clipResult.active = false;
    this.clipResult.lhand.weight = 0;
  }

  get clipPlaying() {
    return this.clip !== null;
  }

  get clipName() {
    return this.clip?.name ?? null;
  }

  /* ====================================================================== */
  /*  impulses                                                              */
  /* ====================================================================== */

  /**
   * Per-shot viewmodel kick. `pitch`/`yaw` are the aim-space recoil for this
   * shot (from the deterministic pattern) so the visual climb matches where the
   * bullets are actually going.
   */
  addRecoil(pitch, yaw, first = false) {
    const w = this.active;
    if (!w) return;
    const r = w.def.recoil;
    const ads = this.adsT;
    // Aiming braces the weapon: less travel, faster return.
    const scale = lerp(1, 0.54, ads) * (first ? 1.18 : 1);
    const jitter = 0.86 + this.rng.float() * 0.3;
    this.recPos.f = r.freq;
    this.recPos.z = r.damping;
    this.recRot.f = r.freq * 0.92;
    this.recRot.z = r.damping;
    // A velocity impulse of v0 on a spring of angular frequency w peaks at
    // roughly v0/w, so the kick amplitudes below are in real metres/radians.
    const wp = TAU * this.recPos.f;
    const wr = TAU * this.recRot.f;
    this.recPos.kick(
      this.rng.signed() * r.kickBack * 0.2 * scale * wp,
      r.kickUp * scale * jitter * wp,
      r.kickBack * scale * jitter * wp
    );
    this.recRot.kick(
      (pitch * 5.5 + r.pitch * 1.4) * scale * jitter * wr,
      (-yaw * 4.5 - this.rng.signed() * r.yaw * 0.8) * scale * wr,
      (this.rng.signed() * 0.4 + 0.6) * r.roll * scale * wr
    );
    // Slow settling drift after a burst — the muzzle keeps wandering a little.
    const ws = TAU * this.settle.f;
    this.settle.kick(
      this.rng.signed() * 0.0012 * scale * ws,
      0.0018 * scale * ws,
      this.rng.signed() * 0.003 * scale * ws
    );
    this.boltCycle = w.def.cerrojo ? 0 : 1;
    this.tiroT = 0; this.activeCerrojo = w.id; this._corrio = false; this.racha = Math.min(1, (this.racha ?? 0) + (w.def.empuje ?? 0.11)); this.lado = -(this.lado ?? 1);
  }

  jump() {
    this.jumpSpring.kick(-1.2);
  }

  land(speed = 3) {
    this.landSpring.kick(clamp(speed * 0.45, 0.4, 3.4));
  }

  /* ====================================================================== */
  /*  frame update                                                          */
  /* ====================================================================== */

  /**
   * @param {number} dt
   * @param {object} s  { ads, sprint, lowReady, speed, crouch, airborne,
   *                      trigger, empty, cycleTime }
   */
  update(dt, s) {
    const w = this.active;
    if (!w) return;
    const def = w.def;
    // Defensive: a non-positive or absurd dt would integrate the whole
    // animation stack backwards (a negative step snaps ADS straight to 1).
    dt = dt > 0 ? (dt < 0.1 ? dt : 0.1) : 0;

    /* -------- camera-relative anchor ---------------------------------- */
    const cam = this.ctx.camera;
    const vcam = this.ctx.viewCamera;
    if (this.trackCamera) {
      cam.updateMatrixWorld();
      this.anchor.position.setFromMatrixPosition(cam.matrixWorld);
      this.anchor.quaternion.setFromRotationMatrix(cam.matrixWorld);
      this.anchor.updateMatrix(); this.anchor.matrixWorld.copy(this.anchor.matrix);      // la boca del arma se lee antes de dibujar
      // Keep the viewmodel camera coincident with the world camera: the renderer
      // uses that to decide the gun can share the world's shadow cascades.
      vcam.position.copy(this.anchor.position);
      vcam.quaternion.copy(this.anchor.quaternion);
    }

    /* -------- angular velocity for the lag layer ---------------------- */
    _e.setFromQuaternion(this.anchor.quaternion, 'YXZ');
    const yaw = _e.y;
    const pitch = _e.x;
    if (this._hasPrev && dt > 1e-5) {
      const dy = wrapPi(yaw - this._prevYaw) / dt;
      const dp = wrapPi(pitch - this._prevPitch) / dt;
      // Low-pass, then clamp: a teleport must not throw the gun off screen.
      this._angVel.yaw = damp(this._angVel.yaw, clamp(dy, -9, 9), 18, dt);
      this._angVel.pitch = damp(this._angVel.pitch, clamp(dp, -9, 9), 18, dt);
    } else {
      this._angVel.yaw = 0;
      this._angVel.pitch = 0;
    }
    this._prevYaw = yaw;
    this._prevPitch = pitch;
    this._hasPrev = true;

    /* -------- blends --------------------------------------------------- */
    const adsRate = 1 / Math.max(0.05, def.adsTime);
    const wantAds = this.clip && this.clip.name !== 'draw' ? 0 : s.ads ? 1 : 0;
    this.adsTarget = wantAds;
    // Linear rate with a smootherstep shaping: a spring here reads as mushy.
    this.adsT = clamp01(this.adsT + (wantAds ? adsRate : -adsRate * 1.25) * dt);
    const ads = smootherstep(0, 1, this.adsT);

    const sprintTarget = s.sprint && !this.clip ? 1 : 0;
    this.sprintT = damp(this.sprintT, sprintTarget, 9, dt);
    this.lowReadyT = damp(this.lowReadyT, s.lowReady ? 1 : 0, 8, dt);

    this.triggerTarget = s.trigger ? 1 : 0;
    this.triggerT = damp(this.triggerT, this.triggerTarget, 26, dt);

    /* -------- base pose ------------------------------------------------ */
    const hipP = def.hipPos;
    const hipR = def.hipRot;
    this._basePos.set(hipP[0], hipP[1], hipP[2]);
    _e.set(hipR[0], hipR[1], hipR[2], 'XYZ');
    this._baseQuat.setFromEuler(_e);

    // Sprint / low-ready poses replace the hip pose.
    if (this.sprintT > 1e-3) {
      const p = def.sprintPos;
      const r = def.sprintRot;
      this._tmpPos.set(p[0], p[1], p[2]);
      _e.set(r[0], r[1], r[2], 'XYZ');
      this._tmpQuat.setFromEuler(_e);
      this._basePos.lerp(this._tmpPos, this.sprintT);
      this._baseQuat.slerp(this._tmpQuat, this.sprintT);
    }
    if (this.lowReadyT > 1e-3) {
      const p = def.lowReadyPos;
      const r = def.lowReadyRot;
      this._tmpPos.set(p[0], p[1], p[2]);
      _e.set(r[0], r[1], r[2], 'XYZ');
      this._tmpQuat.setFromEuler(_e);
      this._basePos.lerp(this._tmpPos, this.lowReadyT);
      this._baseQuat.slerp(this._tmpQuat, this.lowReadyT);
    }

    /* -------- ADS pose: solved, not authored --------------------------- */
    if (ads > 1e-4) {
      const cant = def.adsCant;
      _e.set(cant[0], cant[1], cant[2], 'XYZ');
      this._adsQuat.setFromEuler(_e);
      // sight point in rig space, then the translation that lands it on axis
      this._sightLocal.copy(w.sight).applyQuaternion(this._adsQuat);
      this._adsPos.set(0, 0, -def.eyeRelief).sub(this._sightLocal);
      this._basePos.lerp(this._adsPos, ads);
      this._baseQuat.slerp(this._adsQuat, ads);
    }

    /* -------- additive layers ------------------------------------------ */
    const swayScale = def.swayScale * lerp(1, 0.22, ads) * lerp(1, 1.5, this.sprintT);
    this.noiseT += dt;
    const n = this.noise;
    const nr = this.noiseRates;
    const t = this.noiseT;
    // Layered, incommensurate rates: the pattern does not repeat in a session.
    const swayX = n[0].fbm(t * nr[0], 3) * 0.55 + n[3].fbm(t * nr[3] * 2.3, 2) * 0.45;
    const swayY = n[1].fbm(t * nr[1], 3) * 0.55 + n[4].fbm(t * nr[4] * 2.1, 2) * 0.45;
    const swayZ = n[2].fbm(t * nr[2], 2) * 0.6 + n[5].fbm(t * nr[5] * 1.7, 2) * 0.4;
    // Breathing: a slow 0.22 Hz cycle under the noise.
    const breath = Math.sin(t * 1.38) * 0.5 + Math.sin(t * 0.61 + 1.1) * 0.25;

    let px = swayX * 0.0075 * swayScale;
    let py = (swayY * 0.006 + breath * 0.0022) * swayScale;
    let pz = swayZ * 0.004 * swayScale;
    let rx = (swayY * 0.021 + breath * 0.006) * swayScale;
    let ry = swayX * 0.028 * swayScale;
    let rz = swayZ * 0.017 * swayScale;

    /* -------- movement bob --------------------------------------------- */
    const speed = s.speed ?? 0;
    const bobAmt =
      def.bobScale * clamp01(speed / 4.2) * lerp(1, 0.28, ads) * (s.airborne ? 0.25 : 1);
    if (speed > 0.05) {
      // Stride frequency scales with speed; sprint takes longer strides.
      this.bobPhase += dt * (3.1 + speed * 0.72) * (s.sprint ? 1.05 : 1);
      if (this.bobPhase > TAU * 64) this.bobPhase -= TAU * 64;
    }
    const bp = this.bobPhase;
    px += Math.sin(bp) * 0.0165 * bobAmt;
    py += (Math.abs(Math.cos(bp)) - 0.6) * 0.0125 * bobAmt;
    pz += Math.sin(bp * 2) * 0.0055 * bobAmt;
    rz += Math.sin(bp) * 0.031 * bobAmt;
    rx += Math.cos(bp * 2) * 0.014 * bobAmt;
    ry += Math.sin(bp + 0.6) * 0.019 * bobAmt;

    /* -------- inercia del cuerpo: el arma se queda atrás al arrancar, frenar, saltar y moverse de costado */
    const ap = this.anchor.position;
    if (this._antes && dt > 1e-5) {
      _v.copy(ap).sub(this._antes).multiplyScalar(1 / dt);
      if (_v.lengthSq() > 400) _v.set(0, 0, 0);
      _v.applyQuaternion(_q.copy(this.anchor.quaternion).invert());
      const c = (this._cuerpo ??= new THREE.Vector3()), k = 1 - Math.exp(-9 * dt);
      c.x += (clamp(_v.x, -6, 6) - c.x) * k; c.y += (clamp(_v.y, -5, 5) - c.y) * k; c.z += (clamp(_v.z, -8, 8) - c.z) * k;
      const m = lerp(1, 0.25, ads);
      px -= c.x * 0.0016 * m; py -= c.y * 0.0036 * m; pz -= c.z * 0.0014 * m;
      rz -= c.x * 0.0105 * m; rx += c.y * 0.011 * m; ry += c.x * 0.003 * m;
    }
    (this._antes ??= new THREE.Vector3()).copy(ap);
    if (!!s.crouch !== !!this._agachado) { this._agachado = !!s.crouch; this.landSpring.kick(s.crouch ? 0.9 : -0.7); }

    /* -------- weapon lag ---------------------------------------------- */
    const lagScale = lerp(1, 0.42, ads);
    const av = this._angVel;
    this.lag.step(
      dt,
      clamp(-av.yaw * 0.019, -0.05, 0.05) * lagScale,
      clamp(av.pitch * 0.014, -0.04, 0.04) * lagScale,
      clamp(-Math.abs(av.yaw) * 0.006, -0.03, 0.03) * lagScale
    );
    this.lagRot.step(
      dt,
      clamp(-av.pitch * 0.075, -0.24, 0.24) * lagScale,
      clamp(av.yaw * 0.085, -0.3, 0.3) * lagScale,
      clamp(-av.yaw * 0.055, -0.2, 0.2) * lagScale
    );
    px += this.lag.x;
    py += this.lag.y;
    pz += this.lag.z;
    rx += this.lagRot.x;
    ry += this.lagRot.y;
    rz += this.lagRot.z;

    /* -------- recoil + settle ----------------------------------------- */
    this.recPos.step(dt, 0, 0, 0);
    this.recRot.step(dt, 0, 0, 0);
    this.settle.step(dt, 0, 0, 0);
    /* ráfaga sostenida: el arma se apoya contra el hombro, tiembla al ritmo de los tiros y afloja al soltar */
    this.tiroT = (this.tiroT ?? 9) + dt;
    this.racha = Math.max(0, (this.racha ?? 0) - dt * (this.tiroT > 0.16 ? 2.6 : 0.25));
    this.apoyo = damp(this.apoyo ?? 0, this.racha, 14, dt);
    if (this.apoyo > 0.01) {
      const f = this.apoyo * lerp(1, 0.4, ads), g = Math.exp(-this.tiroT * 26) * f, K = def.tiembla ?? 1;
      pz += 0.011 * f; py -= 0.0035 * f; rx -= 0.012 * f;
      px += this.lado * 0.0026 * g * K; rz += this.lado * 0.021 * g * K; ry += this.lado * 0.006 * g * K;
    }
    /* cerrojo manual: después de cada tiro la mano deja el puño, tira y empuja; el arma se inclina para mostrarlo */
    this.manija = 0; this.corre = 0;
    if (def.cerrojo && !this.clip && this.tiroT < 1.1 && w.id === this.activeCerrojo) {
      const c = this.tiroT, S = (a, b) => smootherstep(a, b, c);
      this.manija = S(0.24, 0.4) * (1 - S(0.86, 1.04)); this.corre = S(0.42, 0.56) * (1 - S(0.66, 0.82));
      const m = this.manija * lerp(1, 0.3, ads), t = this.corre * lerp(1, 0.35, ads);
      rz += 0.2 * m; rx += 0.045 * m - 0.03 * t; px -= 0.02 * m; py -= 0.012 * m; pz += 0.012 * t;
      if (c > 0.44 && !this._corrio) { this._corrio = true; this.onClipEvent?.('cerrojo', 'tiro'); }
    }
    px += this.recPos.x;
    py += this.recPos.y;
    pz += this.recPos.z;
    rx += this.recRot.x + this.settle.y;
    ry += this.recRot.y + this.settle.x;
    rz += this.recRot.z + this.settle.z;

    /* -------- jump / land --------------------------------------------- */
    this.jumpSpring.step(dt, 0);
    this.landSpring.step(dt, 0);
    py -= this.landSpring.x * 0.014 + this.jumpSpring.x * 0.006;
    rx -= this.landSpring.x * 0.05;

    /* -------- clip (reload / inspect / draw) -------------------------- */
    const res = this.clipResult;
    if (this.clip) {
      this.clipT += dt * (this.ritmo ?? 1);
      const c = this.clip;
      const tt = clamp(this.clipT, 0, c.duration);
      c.sample(tt, res);
      for (const ev of c.events) {
        if (ev.t > this.clipPrevT && ev.t <= tt) this.onClipEvent?.(ev.name, c.name);
      }
      this.clipPrevT = tt;
      px += res.pos[0];
      py += res.pos[1];
      pz += res.pos[2];
      rx += res.rot[0];
      ry += res.rot[1];
      rz += res.rot[2];
      if (this.clipT >= c.duration) {
        this.stopClip();
      }
    }

    if (this.pose) { const { p, r } = this.pose; px += p[0]; py += p[1]; pz += p[2]; rx += r[0]; ry += r[1]; rz += r[2]; }      // gesto de un arma especial (tajo, temblor, retroceso propio)

    /* -------- compose -------------------------------------------------- */
    this.rig.position.set(
      this._basePos.x + px,
      this._basePos.y + py,
      this._basePos.z + pz
    );
    _e.set(rx, ry, rz, 'XYZ');
    _q.setFromEuler(_e);
    this.rig.quaternion.copy(this._baseQuat).multiply(_q);
    // The standalone preview harness pins the rig so the weapon can be framed
    // in its own space; everything downstream reads the composed transform.
    if (this.rigOverride) {
      this.rig.position.copy(this.rigOverride.position);
      this.rig.quaternion.copy(this.rigOverride.quaternion);
    }
    this.rig.updateMatrix();
    this.rig.updateMatrixWorld(true);

    /* -------- hands (first: the magazine can be held by one) ---------- */
    this._solveHands(w, res);

    /* -------- granada en la mano ---------------------------------------- */
    const tira = this.clip?.name === 'lanzar' && this.clipT > 0.05 && this.clipT < this.clip.suelta;
    if (tira) {
      const g = (this.granada ??= this._granada());
      g.quaternion.copy(this._handQuatL); g.position.set(0, -0.026, -0.125).applyQuaternion(this._handQuatL).add(this._handPosL);
    }
    if (this.granada) this.granada.visible = tira;

    /* -------- moving parts -------------------------------------------- */
    this._updateParts(w, dt, s, res);

    /* -------- reticle -------------------------------------------------- */
    this._updateReticle(w, ads);

    /* -------- viewmodel FOV ------------------------------------------- */
    const fovBase = 60;
    const targetFov = fovBase * lerp(1, def.viewFov, ads);
    if (Math.abs(vcam.fov - targetFov) > 1e-3) {
      vcam.fov = targetFov;
      vcam.updateProjectionMatrix();
    }
  }

  /* ---------------------------------------------------------------------- */

  _updateParts(w, dt, s, res) {
    const p = w.parts;

    // Bolt / slide cycle: a fast rearward stroke and a slightly slower return.
    if (this.boltCycle > 0) {
      const cycle = Math.max(0.045, (w.def.cycleTime ?? 60 / w.def.rpm) * 0.62);
      this.boltCycle = Math.max(0, this.boltCycle - dt / cycle);
    }
    const cyc = this.boltCycle;
    // 1 -> 0 over the cycle: out fast, back with a small bounce.
    const stroke = cyc > 0.55 ? (1 - cyc) / 0.45 : cyc / 0.55;
    const clipBolt = res.active ? res.parts.bolt : 0;
    const boltOff = Math.max(stroke, this.corre ?? 0, this.boltHold, clipBolt * this.boltHold);

    if (p.bolt) {
      p.bolt.position.set(
        w.nodos.boltRest.pos[0] + w.boltTravel.x * boltOff,
        w.nodos.boltRest.pos[1] + w.boltTravel.y * boltOff,
        w.nodos.boltRest.pos[2] + w.boltTravel.z * boltOff
      );
    }
    if (p.slide) {
      p.slide.position.set(
        w.nodos.slideRest.pos[0] + w.slideTravel.x * boltOff,
        w.nodos.slideRest.pos[1] + w.slideTravel.y * boltOff,
        w.nodos.slideRest.pos[2] + w.slideTravel.z * boltOff
      );
    }
    if (p.charging) {
      const pull = res.active ? res.parts.charge : 0;
      const rest = w.nodos.chargeRest.pos;
      p.charging.position.set(
        rest[0] + w.chargePull.x * pull,
        rest[1] + w.chargePull.y * pull,
        rest[2] + w.chargePull.z * pull
      );
    }
    if (p.trigger) {
      p.trigger.rotation.x = w.triggerPull * this.triggerT;
    }
    if (p.selector) {
      p.selector.rotation.x = lerp(-0.95, 0, clamp01(this.selectorLive ?? 1));
    }

    // Magazine: seated, in the support hand, or hidden.
    if (p.magazine) {
      const inHand = res.active ? res.parts.mag : 0;
      this.magVisible = res.active ? res.parts.magVisible : true;
      p.magazine.visible = this.magVisible;
      if (inHand > 1e-4) {
        // Follow the support hand: the magazine is gripped by its spine.
        this._magFromHand(w, p.magazine, inHand);
      } else {
        p.magazine.position.copy(w.magSeatPos);
        p.magazine.quaternion.copy(w.magSeatQuat);
      }
    }
  }

  _granada() {
    const g = new THREE.Group(), M = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const pon = (geo, m, y = 0) => { const k = new THREE.Mesh(geo, m); k.position.y = y; k.receiveShadow = true; k.frustumCulled = false; g.add(k); };
    const verde = M(0x3a4a34, 0.6, 0.2), acero = M(0x8a8c86, 0.35, 0.9), oro = M(0xc8903c, 0.35, 0.8);
    pon(new THREE.CapsuleGeometry(0.0255, 0.026, 8, 20), verde);
    for (const y of [-0.014, 0, 0.014]) pon(new THREE.TorusGeometry(0.0256, 0.0016, 6, 24).rotateX(Math.PI / 2), y ? verde : oro, y);
    pon(new THREE.CylinderGeometry(0.0095, 0.012, 0.018, 14), acero, 0.044); pon(new THREE.BoxGeometry(0.009, 0.05, 0.003).translate(0.021, 0, 0), acero, 0.026);
    this.rig.add(g);
    return g;
  }

  _magFromHand(w, magGroup, weight) {
    // The hand target is a WRIST in weapon space, so the magazine has to be
    // offset into the palm (about 62 mm along the hand's -Z, the metacarpal
    // axis) before the along-the-magazine offset — otherwise the mag is gripped
    // by thin air behind the hand.
    if (w.nodos.porArriba) {              // el plato va colgado de la mano, siempre acostado
      _v.copy(this._handPosL); _v.x -= AGARRE_ARRIBA[0]; _v.y -= AGARRE_ARRIBA[1]; _v.z -= AGARRE_ARRIBA[2];
      magGroup.position.lerpVectors(w.magSeatPos, _v, weight); magGroup.quaternion.copy(w.magSeatQuat);
      return;
    }
    _q.copy(this._handQuatL);
    _v.copy(this._handPosL);
    _v2.set(0, w.magLen * 0.62, -0.062).applyQuaternion(_q);
    _v.add(_v2);
    magGroup.position.lerpVectors(w.magSeatPos, _v, weight);
    _q2.copy(w.magSeatQuat).slerp(_q, weight);
    magGroup.quaternion.copy(_q2);
  }

  _solveHands(w, res) {
    // Shoulders are body-fixed: express the camera-space anchor in rig space.
    _q.copy(this.rig.quaternion).invert();
    // Con la pistola al frente los hombros van atrás y los codos afuera: si no, el
    // antebrazo cae a pique y la muñeca tapa la mano.
    const ab = w.id === 'pistol' ? this.adsT : 0;
    this.shoulderR.z = 0.06 + ab * PISTOLA.z; this.shoulderL.z = 0.02 + ab * PISTOLA.z; this.shoulderR.y = -0.2 + ab * PISTOLA.y; this.shoulderL.y = -0.22 + ab * PISTOLA.y;
    this.armR.pole.set(0.46 + ab * PISTOLA.p, -0.86, 0.22).normalize(); this.armL.pole.set(-0.46 - ab * PISTOLA.p, -0.86, 0.22).normalize();
    _v.copy(this.shoulderR).sub(this.rig.position).applyQuaternion(_q);
    this.armR.shoulder.copy(_v);
    _v.copy(this.shoulderL).sub(this.rig.position).applyQuaternion(_q);
    this.armL.shoulder.copy(_v);

    // ---- shooting hand: welded to the grip ----
    const gR = w.gripR;
    this._handPos.fromArray(gR.pos);
    handBasis(this._handQuat, gR.finger ?? [0, -0.35, -0.94], gR.back ?? [0.95, 0.25, 0.18]);
    if (this.manija > 0.001) {                       // la muñeca va hasta la bola del cerrojo y la acompaña
      const b = w.nodos.boltRest.pos, k = this.manija;
      _v.set(b[0] + 0.088, b[1] - 0.012, b[2] + 0.118 + w.boltTravel.z * this.corre); this._handPos.lerp(_v, k); this._handPos.y += Math.sin(k * Math.PI) * 0.018;
      handBasis(_q2, [-0.4, 0.12, -0.91], [0.72, 0.66, -0.23]); this._handQuat.slerp(_q2, k);
    }
    this.armR.solve(this._handPos, this._handQuat);
    this.armR.setTrigger(this.triggerT);

    // ---- support hand: grip, or wherever the clip puts it ----
    const gL = w.gripL;
    let pos = gL.pos;
    let finger = gL.finger ?? [0.82, 0.5, -0.28];
    let back = gL.back ?? [-0.5, 0.32, -0.8];
    let pose = w.lhandPose ?? (w.id === 'pistol' ? 'cup' : 'clamp');
    if (res.active && res.lhand.weight > 0.5) {
      pos = res.lhand.pos;
      finger = res.lhand.finger;
      back = res.lhand.back;
      pose = res.lhand.pose;
    }
    this._handPosL.set(pos[0], pos[1], pos[2]);
    handBasis(this._handQuatL, finger, back);
    if (pose !== this.armL.pose) this.armL.setPose(pose);
    this.armL.solve(this._handPosL, this._handQuatL);
  }

  /**
   * The collimated dot.
   *
   * A red dot sight is a collimator: the reticle sits at optical infinity along
   * the tube axis, so its apparent direction from the eye is the tube axis —
   * independent of where the eye is. Reproducing that exactly (rather than
   * gluing a sprite to the glass) is why the dot stays on target while the
   * weapon sways, and why it vignettes out when you look through the tube from
   * an angle.
   */
  _updateReticle(w, ads) {
    const optic = w.optic;
    if (!optic) {
      this.reticle.visible = false;
      return;
    }
    // Optic axis and lens centre, both in camera space. The weapon group is a
    // child of the rig which is a child of the anchor, so camera space is just
    // the rig transform applied to the weapon-local values — no inverses, no
    // allocation.
    _v.fromArray(optic.center).applyQuaternion(this.rig.quaternion).add(this.rig.position);
    _v3.set(0, 0, -1).applyQuaternion(this.rig.quaternion).normalize();

    // Where the axis ray from the eye crosses the lens plane.
    const s = _v.dot(_v3);
    if (s <= 0.02) {
      this.reticle.visible = false;
      return;
    }
    _v2.copy(_v3).multiplyScalar(s); // dot position in camera space
    // Vignette: how far off the lens centre the apparent dot lands.
    const offX = _v2.x - _v.x;
    const offY = _v2.y - _v.y;
    const off = Math.hypot(offX, offY);
    const apertureR = optic.apertureR ?? 0.01;
    let alpha = 1 - smootherstep(apertureR * 0.5, apertureR * 1.05, off);
    alpha *= lerp(0.55, 1, ads); // brighter once the eye is behind the glass

    if (alpha <= 0.01) {
      this.reticle.visible = false;
      return;
    }
    this.reticle.visible = true;
    this.reticle.position.copy(_v2);
    this.reticle.lookAt(this.anchor.getWorldPosition(_v));
    /**
     * SIZE. Angular, so it is FOV-independent within a stance — but not constant
     * across stances, because the requirement is a fixed number of PIXELS.
     *
     * A geometrically honest 2 MOA emitter subtends 0.58 mrad, which at the
     * viewmodel camera's 0.97 mrad/px (60 deg over 1080 px) is 0.6 px: a dead
     * subpixel, which is exactly what the old 0.0012 rad dot measured as. Every
     * shipped red dot cheats this, and cheats it in the same direction — the
     * reticle is drawn at a legible size and grows as you come into the glass,
     * because that is the perceptual experience of putting your eye behind a
     * collimator. So:
     *   hipfire  0.00385 rad -> 4.0 px radius,  7.9 px dot
     *   ADS      0.00655 rad -> 7.9 px radius, 15.7 px dot   (0.83 mrad/px)
     * with the halo at 1.6x and the segmented ring at 3.2x, both scaled off the
     * same number so the reticle never changes shape.
     */
    const coreR = s * lerp(0.00385, 0.00655, ads);
    this.dotCore.scale.setScalar(coreR);
    this.dotRim.scale.setScalar(coreR);
    this.dotHalo.scale.setScalar(coreR);
    this.dotRing.scale.setScalar(coreR);
    this.dotCore.material.opacity = alpha;
    this.dotRim.material.opacity = alpha * 0.8;
    this.dotRing.material.opacity = alpha;
    // The halo is a bloom seed, not a glow: 6% at 1.6x the core radius adds ~1 px
    // of soft falloff and nothing else.
    this.dotHalo.material.opacity = alpha * 0.06;
  }

  /* ====================================================================== */
  /*  world-space queries for firing                                        */
  /* ====================================================================== */

  /** Muzzle position in WORLD space (for the flash and the shell). */
  muzzleWorld(out) {
    const w = this.active;
    if (!w) return out.set(0, 0, 0);
    w.group.updateMatrixWorld();
    out.copy(w.muzzle).applyMatrix4(w.group.matrixWorld);
    // viewScene space == world space because the anchor tracks the camera.
    return out;
  }

  ejectWorld(out) {
    const w = this.active;
    if (!w) return out.set(0, 0, 0);
    w.group.updateMatrixWorld();
    out.copy(w.eject).applyMatrix4(w.group.matrixWorld);
    return out;
  }

  ejectVelocity(out, speed = 2.6) {
    const w = this.active;
    if (!w) return out.set(0, 0, 0);
    out.copy(w.ejectDir).transformDirection(w.group.matrixWorld).multiplyScalar(speed);
    return out;
  }

  /** Bore direction in world space. */
  boreDir(out) {
    const w = this.active;
    if (!w) return out.set(0, 0, -1);
    out.set(0, 0, -1).transformDirection(w.group.matrixWorld).normalize();
    return out;
  }

  dispose() {
    for (const w of this.weapons.values()) {
      for (const m of w.meshes) m.geometry.dispose();
    }
    this.weapons.clear();
    this.pieles.dispose();
    for (const g of this._reticleGeo) g.dispose();
    this.anchor.removeFromParent();
  }
}

function applyNode(obj, node) {
  obj.position.fromArray(node.pos);
  if (node.rot) obj.rotation.fromArray(node.rot);
}
