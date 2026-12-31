import { ESPECIALES } from '../especiales/index.js';
import { duenaDe } from '../facciones/capitales.js';
import * as THREE from 'three';
import { SoldierFactory } from './soldiers.js';
import { VehicleFactory, Vehicle } from './vehicles.js';
import { aBloques } from '../audio/dsp.js';
import { Bot, SKILL } from './bots.js';
import { clamp, clamp01, damp, lerp, angDiff } from './noise.js';
import { resetSpawn } from '../fx/particles.js';
import { P as TILE } from '../fx/atlas.js';
import { Fija } from './fijas.js';
import { Avion } from './aviones.js';
import { EFECTOS } from './efectos.js';
import { IMPACTOS } from './blindaje.js';
import { MUNICION } from './municion.js';
import { RASGOS } from './rasgos.js';
import { SABOTAJE } from './sabotaje.js';
import { TOMA } from './capital.js';
import { CAUDILLOS } from './caudillos.js';
import { GENERALATO } from './generales.js';
import { MANIAS } from './manas.js';
import { BESTIARIO } from './bestias.js';
import { MANDO } from './mando.js';
import { COMANDANTE } from './comandante.js';
import { ESCUADRON } from './escuadron.js';
import { EQUIPAMIENTO } from './equipo.js';
import { TRANSPORTE } from './transportes.js';
import { ENTRADAS } from './entrada.js';
import { PERSECUCION } from './caza.js';
import { MISION } from './mision.js';
import { CON_NAVE } from './ejercito.js';
import { FACCIONES, bandos, enfrentar, other, porBando, sistemaDe } from '../facciones/index.js';
import { gente } from '../facciones/unidades.js';
import { armaDe } from '../facciones/armas.js';

/**
 * GUERRA — reglas de Conquista, daño, proyectiles y vehículos del jugador. Quiénes pelean sale de facciones/: acá solo hay dos
 * bandos, el del oeste y el del este, y cada uno trae su propio sistema (Bioacero, Cómputo, Gloria…) en `this.sis[bando]`.
 */
export { FACCIONES, other };

export const CLASSES = {
  asalto: { name: 'Asalto', slots: ['rifle', 'pistol'], ability: 'Estimulante', abilityText: 'Recupera 60 de vida', cd: 22 },
  antitanque: { name: 'Antitanque', slots: ['smg', 'launcher'], ability: 'Soplete', abilityText: 'Repara una buena parte del vehículo aliado más cercano', cd: 18 },
  apoyo: { name: 'Apoyo', slots: ['lmg', 'pistol'], ability: 'Caja de campaña', abilityText: 'Cura y da munición a los que estén cerca', cd: 28 },
  tirador: { name: 'Tirador', slots: ['sniper', 'pistol'], ability: 'Marcar', abilityText: 'Señala a los enemigos a la vista por 9 s', cd: 20 },
};
const SIN_BIO = { value: 0, tier: 0, rate: 0 }, SIN_COMP = { cap: 1, use: 0, load: 0, penalty: 0, bonus: 0 };
const CAP_R = 14, MAX_TICKETS = 250;

const _sal = new THREE.Vector3(), _salO = new THREE.Vector3();
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _Z = new THREE.Vector3(0, 0, -1);

const _POLVO = new THREE.Color(0.3, 0.25, 0.18);
/** Cuánto de la explosión pasa a través de una pared: solo la artillería de las bestias. */
const PASA = { 'Dragón del Canal': 0.7, Leviatán: 0.45 };
const EXPLOTA = new Set(['Mina', 'Carga adhesiva', 'Granada', 'Cañón', 'Cohete', 'Explosión', 'Vehículo', 'Artillería', 'Andanada naval', 'Bomba', 'Misil', 'Leviatán', 'Dragón del Canal', 'Onagro', 'Mazazo']);
const CLASE = { avion: Avion, mg: Fija, aa: Fija, obus: Fija };
/** Por proyectil: con qué nombre mata y qué explosión hace. */
/** Con qué lastima cada proyectil a un vehículo (ver blindaje.js); el cañón de un tanque lo dice su munición. */
const CARGA = { granada: 'explosiva', obus: 'perfora', cohete: 'hueca', proyectil: 'explosiva', bomba: 'explosiva', misil: 'hueca' };
const PROY = { granada: ['Granada', 'granada'], obus: ['Cañón', 'obus'], cohete: ['Cohete', 'cohete'], proyectil: ['Artillería', 'artilleria'], bomba: ['Bomba', 'bomba'], misil: ['Misil', 'cohete'] };

export class WarSystem {
  static id = 'war';
  static deps = ['world', 'physics', 'player', 'weapons', 'fx', 'audio', 'render'];

  constructor() {
    this.soldiers = []; this.vehicles = []; this.flags = []; this.flagById = {}; this.squads = [];
    this.projectiles = []; this.crates = []; this.humos = []; this.minas = []; this.fuegos = []; this.cajas = []; this.manos = []; this.drones = [];
    this.running = false; this.over = null; this.time = 0;
    this.sis = {}; this.held = porBando(0);
    this.tickets = porBando(MAX_TICKETS);
    this.niveles = porBando(SKILL.veterano); this.esc = null;
    this.cam = { yaw: 0, pitch: 0, dist: 8, first: false };
    this.rnd = Math.random;
  }

  async init(ctx) {
    this.ctx = ctx;
    this.world = ctx.get('world'); this.phys = ctx.get('physics'); this.player = ctx.get('player');
    this.weapons = ctx.get('weapons'); this.fx = ctx.get('fx'); this.audio = ctx.get('audio');
    this.phys.ignoreDeathEvents = true;
    // el arma en mano sale muy oscura contra el cielo austral: se levanta su luz
    Object.assign(ctx.get('render').settings, { viewKeyScale: 1.05, viewKeyMax: 5.4, viewFillRatio: 0.5, viewHemiRatio: 0.42 });
    ctx.viewScene.environmentIntensity = 0.7;
    this.group = new THREE.Group();
    this.group.name = 'war';
    ctx.scene.add(this.group);
    this.modelos = await ctx.config.modelos;
    this.factory = new SoldierFactory(this.modelos);
    this.vfactory = new VehicleFactory(this.modelos); this.vfactory.polvo = (p, v, k) => this.polvo(p, v, k);
    this.factory.piso = (x, z) => this.world.floor(x, z);
    this._projMeshes();
    this.me = {
      isPlayer: true, name: 'Vos', team: bandos()[0], cls: 'asalto', pos: new THREE.Vector3(), vel: new THREE.Vector3(), alive: false, vehicle: null,
      kills: 0, deaths: 0, score: 0, spotted: 0, safeUntil: 0, nades: 2, abilityCd: 0, asiento: 0, noticed() {}, get crouched() { return this._cr; }, yaw: 0,
    };
    ctx.events.on('damage:dealt', (e) => { if (e.target?.isBot || e.target?.isVehicle) this._playerHit(e); });
    ctx.events.on('player:death', () => this._playerDied());
    this.weapons.onLaunch = (def, origin, dir) => {
      _v.copy(origin);
      const M = this.weapons.muni ?? {};
      const k = def.damage / 360; this.launch({ kind: 'cohete', pos: _v, dir, speed: (M.speed ?? 95) * (def.cohete ?? 1), dmg: (M.dano ?? 360) * k, r: (M.r ?? 4.6) * k ** 0.4, onda: M.onda && M.onda * k ** 0.6, team: this.me.team, owner: this.me, grav: def.guiado ? 0 : 3, hilo: !!def.guiado });
      this.sound('rocket', this.me.pos, true);
      // rebufo por atrás del tubo y polvo que levanta alrededor
      for (let i = 0; i < 7; i++) this.humo(_v.copy(origin).addScaledVector(dir, -1.6 - i * 0.4), 0.7, { vel: _d.copy(dir).multiplyScalar(-11 + i), gris: 0.6, vida: 1.6, alfa: 0.4, freno: 3 });
      for (let i = 0; i < 6; i++) { const a = i * 1.05, m = this.me.pos; this.polvo(_v.set(m.x + Math.cos(a) * 0.9, this.world.floor(m.x, m.z) + 0.1, m.z + Math.sin(a) * 0.9), _d.set(Math.cos(a) * 8, 0, Math.sin(a) * 8), 1); }
      for (let i = 0; i < 4; i++) this.humo(_v.copy(origin).addScaledVector(dir, 0.3 + i * 0.5), 0.35, { vel: _d.copy(dir).multiplyScalar(7), gris: 0.6, vida: 0.9, alfa: 0.22 });
    };
    // el caño del jugador junta calor y humea cuando se corta la ráfaga
    this.ctx.events.on('weapon:fire', (p) => { if (p.firstPerson === false || this._fs === p) return; this.me.tiroT = this.time; this._disparoJugador(); const c = p.weapon?.class; this._cano = Math.min(1, (this._cano ?? 0) + ({ lmg: 0.045, sniper: 0.6, pistol: 0.07, launcher: 1 }[c] ?? 0.06)); this._canoT = 0.14; });
    // las armas de cada facción: la bala que pica y la que se traba (facciones/armas.js)
    this.weapons.sim.alPicar = (p, h, dmg) => {
      const R = p.weapon.rasgo; if (!this._pica(h.point, h.normal, this.weapons.sim._hitDir, this.phys.SURFACE[h.surface] ?? 0, this.me.team, _sal)) return;
      _salO.set(h.point.x + h.normal.x * 0.06, h.point.y + h.normal.y * 0.06, h.point.z + h.normal.z * 0.06); this._ruidoPica(_salO);
      this.weapons.sim.spawn({ origin: _salO, dir: _sal, speed: 420, damage: dmg * R.rebota, penetration: 0.2, dropoff: 0.8, maxRange: 60, weapon: p.weapon, tracer: true, pico: true });
    };
    this.weapons.onTraba = () => { this._ruidoTraba(this.me); if (!this._trabo) { this._trabo = true; this.anuncia(this.me.team, 'Se trabó', 'Las armas remendadas se traban cada tanto. Se destraba sola en un segundo'); } };
    this.setPlayerActive(false);
  }

  /* =========================================================== partida */

  /** Los sistemas del Imperio y de la Comuna, si están en esta batalla. */
  get bio() { return this.sis.EFE ?? SIN_BIO; }
  get comp() { return this.sis.ASC ?? SIN_COMP; }
  /** Cuánto brillan las luces de un bando: la tropa, los vehículos y las armas en mano. */
  /** Cuánto peor apunta un bando: por lo suyo y por lo que le hace el otro. */
  errorDe(t) { return Math.min(0.8, this.sis[t].error + this.sis[other(t)].estorba() + this.manaError(t) + this._capError(t) + this.cauError(t) + this.genError(t)); }
  brilla(t, soldado, vehiculo, armas) { this.factory.mat[t].userData.uGlow.value = soldado; this.vfactory.mat[t].userData.uGlow.value = vehiculo; this.modelos.brillo[t].value = armas; }
  anuncia(team, titulo, texto) { this.ctx.events.emit('war:sistema', { team, titulo, texto }); }

  start({ map, team = 'EFE', rival = team === 'ASC' ? 'EFE' : 'ASC', skill = 'veterano', size = 12, spectate = false, cond = null } = {}) {
    this.stop(); const K = (this.cond = cond);                     // condiciones de la campaña, si hay
    const id = map ?? this.world.map.id, cap = id.startsWith('cap_') ? duenaDe(id.slice(4)) : null, dos = enfrentar(team, rival, id !== 'fortaleza' && !cap && !!cond?.vuelta); if (cap && dos[1] !== cap) enfrentar(team, rival, true);   // la capital la defiende su dueña
    if (id === 'fortaleza' && dos[1] !== (K?.fort ?? (dos.includes('ASC') ? 'ASC' : rival))) enfrentar(team, rival, true);   // la dueña de la fortaleza defiende: sale del este
    const plan = this._misPlan(K, this._ejerPlan(K, id)); this.world.load(id, plan, K?.cielo ?? null, K?.paisaje ?? null); const J = this.ejer;
    const M = this.world.map;
    this.world.sight = (M.ve ?? 1) * (K?.cielo?.ve ?? 1); this._luzSol(); this.weapons.sol = this.sol; this._trabo = false;
    this.niveles = porBando(SKILL[skill]); this.skillId = skill; this.size = size;
    if (K?.nivel) for (const t of dos) { const s = SKILL[skill], f = K.nivel[t]; this.niveles[t] = { ...s, sigma: s.sigma * f, react: s.react * f, dmg: s.dmg * (2 - f) ** 0.5 }; }
    for (const t of dos) { const g = gente(t), s = this.niveles[t]; if (g.reaccion !== 1) this.niveles[t] = { ...s, react: s.react * g.reaccion }; }
    this.cuenta = { mios: {}, propio: {} };
    this.time = 0; this.over = null; this.endT = 0;
    const tope = Math.round((MAX_TICKETS * Math.max(1, size / 12) ** 0.7) / 10) * 10;                  // más gente a la vez, más refuerzos: que la batalla dure parecido
    this.tickets = { ...porBando((t) => J?.[t].tickets ?? tope), ...K?.tickets };
    this._apura = J ? Math.max(1, Math.max(...dos.map((t) => J[t].tickets)) / 360) : 1;                  // con ejércitos grandes los puntos desgastan más: que la batalla no dure el triple
    this.held = porBando(0); this.bleed = porBando(0); this.sis = porBando((t) => sistemaDe(t, this));
    for (const t of dos) { const b = FACCIONES[t].brillo; this.brilla(t, b.soldado, b.vehiculo, b.armas); }
    const me = this.me;
    Object.assign(me, { team, alive: false, vehicle: null, kills: 0, deaths: 0, score: 0, caps: 0, spotted: 0, killer: null, caido: null, levanto: 0, golpeT: -9 }); this.player.health.reset(true); this.player.health.effect = 0;
    this.flags = M.flags.map((f) => this._makeFlag(K?.nombres?.[f.name] ? { ...f, name: K.nombres[f.name] } : f));
    this.flagById = Object.fromEntries(this.flags.map((f) => [f.id, f]));
    if (J && K.defiende && !K.duenos) { const B = M.bases[K.defiende], L = M.flags.map((f, i) => [Math.hypot(f.x - B.x, f.z - B.z), i]).sort((a, b) => a[0] - b[0]); for (const [, i] of L.slice(0, 3)) this._ponDueno(this.flags[i], K.defiende); }       // el que defiende ya está plantado en lo suyo
    K?.duenos?.forEach((t, i) => t && this._ponDueno(this.flags[i], t));
    this.soldiers = spectate ? [] : [me];
    this.squads = [];
    const cl = ['asalto', 'apoyo', 'antitanque', 'tirador', 'asalto', 'antitanque', 'asalto', 'apoyo'];
    for (const t of dos) {
      const mio = t === team && !spectate, n = (K?.gente?.[t] ?? size) - (mio ? 1 : 0);      // el primer escuadrón del bando del jugador es de tres y él
      let sq = null;
      for (let i = 0; i < n; i++) {
        if ((mio ? i + 1 : i) % 4 === 0 || !i) { sq = { team: t, members: [], goal: null, until: 0, n: this.squads.length }; this.squads.push(sq); }
        const name = FACCIONES[t].nombre(i);
        const b = new Bot(this, t, (mio && i < 3 ? ['asalto', 'apoyo', 'antitanque'] : cl)[i % cl.length], name, sq);
        if (mio && i < 3) { const q = K?.esc?.[i]; b.vet = q?.vet ?? 1; if (q) { b.name = q.name; if (q.dura < 1) b.dura = q.dura; } }
        sq.members.push(b); this.soldiers.push(b);
      }
      const B = M.bases[t], s = Math.sin(B.yaw), c = Math.cos(B.yaw);
      const at = (lx, lz) => [B.x + lx * c + lz * s, B.z - lx * s + lz * c, B.yaw];
      const list = M.interior || M.salar ? [] : J ? this._ejerVehiculos(t, at) : !CON_NAVE.has(M.id) ? [['tanque', -8, -8], ['explorador', 0, -8], ['explorador', 8, -8]] : [['tanque', -8, -8], ['explorador', 8, -8], ['nave', 0, 19]];
      // un lugar parejo de la base donde no haya otro vehículo
      const hueco = () => { const N = this.world.nav; return [[0, -8], [-16, -8], [16, -8], [-8, -17], [8, -17], [0, -17], [-16, 2], [16, 2]].find(([a, b]) => !list.some((q) => Math.hypot(q[1] - a, q[2] - b) < 7) && [[0, 0], [2, 3.5], [-2, 3.5], [2, -3.5], [-2, -3.5]].every(([dx, dz]) => { const p = at(a + dx, b + dz); return !N.blocked(p[0], p[1]); })); };
      if (!J && M.tanques && size >= 12) { const l = hueco(); if (l) list.push(['tanque', ...l]); }
      const Kv = K?.veh?.[t];
      if (Kv && list.length) {
        if (!Kv.nave) list.splice(0, list.length, ...list.filter((x) => x[0] !== 'nave'));
        if (Kv.tanque < 0) list.splice(list.findIndex((x) => x[0] === 'tanque'), 1);
        if (Kv.tanque > 0) { const l = hueco(); if (l) list.push(['tanque', ...l]); }
      }
      for (const [k, lx, lz, cola] of list) { const v = new Vehicle(this, t, k, at(lx, lz)); if (cola) v.enCola(); this.vehicles.push(v); }
      const R = this.world.pistas?.[t];
      if (R && Kv?.avion !== false) for (let i = 0; i < (J ? J[t].campo.avion : 1); i++) { const v = new Avion(this, t, 'avion', [R.x0, R.z0, R.yaw]); if (i) v.enCola(18); this.vehicles.push(v); }
    }
    for (const f of this.world.fijas ?? []) { const v = new CLASE[f.kind](this, f.bando, f.kind, [f.x, f.z, f.yaw], f.extra); v.contado = !!f.contado; v.puesto = !!f.puesto; this.vehicles.push(v); }
    if (M.salar) { this._fuegoInicio(K); this._mandoInicio(); this._escInicio(null); this.mis = null; this._cazaInicio(K); this.running = true; this.ctx.events.emit('war:start', { map: M }); return; }
    this._fuegoInicio(K); this._mandoInicio(); this._bestiaInicio(K);
    this._sabInicio(M); this._capInicio(M);
    this._escInicio(spectate || K?.permisos?.escuadron === false ? null : this.squads.find((q) => q.team === team)); this._cauInicio(K); this._misInicio(); this._cmdInicio(K, skill); this._espInicio(K);
    this.running = true;
    this.ctx.events.emit('war:start', { map: M });
  }

  stop() {
    this._entSuelta(); this._cazaSuelta();
    if (this.me?.vehicle) this.exitVehicle(this.me, true); this._espSuelta(); this._cauSuelta(); this._capSuelta(); this._misSuelta(); if (this.me) { this.me.aura = null; this.me.frenaT = this.me.trampaT = this.me.lodoT = 0; } this.world?.tormentaArena?.(0); if (this.weapons) this.weapons.llevaCarga = false;
    for (const s of this.soldiers) s.dispose?.();
    for (const v of this.vehicles) v.dispose();
    for (const f of this.flags) { f.group.removeFromParent(); f.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    for (const p of this.projectiles) p.mesh.visible = false;
    for (const c of this.crates) c.mesh.removeFromParent();
    this._limpiaEquipo(); this.soldiers = []; this.vehicles = []; this.flags = []; this.projectiles = []; this.crates = []; this.humos.length = 0; this.squads = [];
    this.running = false; this._quitaBomba(); this.sab = this.cine = this.bestias = this.cmd = this._caza = null; this.accion = this.auxilio = this.esc = null; this._ocupado = this._ocAux = this._ocSab = false; if (this.me) this.me.caido = null;
    this.setPlayerActive(false);
  }

  setPlayerActive(on) {
    this.player.setControlEnabled(on);
    this.weapons.suspended = !on;
    this.player.noHitbox = !on;
  }

  _ponDueno(f, t) { f.owner = t; f.prog = t === bandos()[0] ? 1 : -1; f.cloth.material.color.set(FACCIONES[t].hex); f.cloth.material.emissive.set(FACCIONES[t].hex).multiplyScalar(0.25); }

  _makeFlag(f) {
    const y = this.world.floor(f.x, f.z);
    const g = new THREE.Group();
    // mástil al borde del punto, donde no tape edificios
    const p = { x: f.x, z: f.z };
    this.world.nav.randomNear(f.id, f.x, f.z, 9, () => 0.62, p);
    let best = 1e9;
    // bajo techo el mástil se acorta a lo que entre
    const adentro = this.world.map.interior, techo = adentro ? this.phys.raycast(_v.set(f.x + 2.6, y + 1.5, f.z), _w.set(0, 1, 0), 20, this.phys.MASK.WORLD) : null, H = techo?.hit ? Math.min(11, techo.distance + 0.9) : 11, k = H / 11;
    for (let a = 0; a < 24; a++) for (const r of [2, 5, 8, 11]) {
      const x = f.x + Math.cos(a / 24 * 6.283) * r, z = f.z + Math.sin(a / 24 * 6.283) * r;
      if (this.world.nav.blocked(x, z) || (adentro ? Math.abs(this.world.floor(x, z) - y) > 0.1 || this.phys.raycastAny(_v.set(x, y + 0.5, z), _w.set(0, 1, 0), H - 0.6, this.phys.MASK.WORLD) : this.phys.raycastAny?.(_v.set(x, y + 30, z), _w.set(0, -1, 0), 27, this.phys.MASK.WORLD))) continue;
      const s = Math.abs(r - 5) + this.world.nav.dist(f.id, x, z) * 0.1;
      if (s < best) { best = s; p.x = x; p.z = z; }
    }
    g.position.set(p.x, this.world.floor(p.x, p.z), p.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, H, 8).translate(0, H / 2, 0), this.world.mat('white'));
    const cg = new THREE.PlaneGeometry(3.4, 2, 10, 3).translate(1.75, 0, 0);
    const cm = new THREE.MeshStandardMaterial({ color: 0x999a96, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x000000 });
    const cloth = new THREE.Mesh(cg, cm);
    cloth.position.y = 9.6 * k; cloth.scale.setScalar(Math.max(0.5, k)); cloth.userData.k = k;
    cloth.userData.base = cg.attributes.position.array.slice();
    g.add(pole, cloth);
    this.group.add(g);
    return { ...f, y, px: p.x, pz: p.z, group: g, cloth, owner: null, prog: 0, contested: false, count: porBando(0) };
  }

  assignGoal(sq) {
    if (sq.mando) { sq.goal = sq.mando.campo; sq.until = this.time + 1.5; sq.ruta = null; return; }
    if (sq.mia) { const g = this._metaEsc(sq); if (g) { sq.goal = g; sq.until = this.time + 1.5; sq.ruta = null; return; } }
    if (this.sab) return this._metaSab(sq); if (this.cap) return this._metaCap(sq); if (this.mis) return this._metaMis(sq);
    if (sq.cmd && !(sq.fijo > this.time)) { sq.goal = sq.cmd.f.id; sq.until = this.time + 6; return; }
    const F = this.flags, t = sq.team;
    let best = null, bs = -1e9;
    const m = sq.members.find((s) => s.alive) ?? sq.members[0];
    const base = this.world.map.bases[t];
    const x = m?.alive ? m.pos.x : base.x, z = m?.alive ? m.pos.z : base.z;
    const cuida = sq.cau && F.filter((f) => f.owner === t).length * 2 > F.length;   // el caudillo cuida lo suyo cuando van ganando; si no, sale al frente con los demás
    for (const f of F) {
      let s = 0;
      const mine = f.owner === t; if (cuida) s += mine ? 90 : -40;
      if (!mine) s += 60; else if (f.contested || f.count[other(t)] > 0) s += 52; else s -= 25;
      if (f.kind && f.kind === FACCIONES[t].prefiere) s += 16;
      if (f.kind) s += 6;
      const d = Math.min(this.world.nav.dist(f.id, x, z), 600);
      s -= d * 0.22;
      for (const q of this.squads) if (q !== sq && q.team === t && q.goal === f.id) s -= mine ? 60 : 24;
      s += this.rnd() * 26;
      if (s > bs) { bs = s; best = f; }
    }
    sq.goal = best.id;
    sq.until = this.time + 14 + this.rnd() * 14;
    const r = this.rnd(); sq.ruta = r < 0.36 ? 'n' : r < 0.72 ? 's' : null;       // por dónde llega: de frente o rodeando
  }

  /* ============================================================ cuadro */

  update(dt) {
    const me = this.me;
    if (!this.running) return;
    if (this.paused) { this._engines(dt); return; }       // en pausa los motores se callan
    if (this.ent && this.ent.fase !== 'sigue') { this._entPaso(dt); this._engines(dt); return; }      // la entrada: la batalla espera
    this.step(dt, true); if (this.ent) this._entPaso(dt);
    if (this.cine) this.cap ? this._cineCap(dt) : this._cinePaso(dt);
    else if (this.caza?.camara) this._cazaCam(dt); else if (this.caza && !me.alive && !this.over) this._cazaCaido(dt);
    else if (me.vehicle) this._playerVehicle(dt);
    else if (me.alive) {
      const m = this.player.movement;
      me.pos.copy(m.position); me.vel.copy(m.velocity); me.yaw = m.yaw; me._cr = m.stance !== 'stand';
      this._playerActions(dt);
    } else if (me.caido) this._camCaido(dt);
    else this._deathCam(dt);
    me.abilityCd = Math.max(0, me.abilityCd - dt);
    if (this._cano > 0 && (this._canoT -= dt) < 0) {
      this._cano = Math.max(0, this._cano - dt * 0.42); this._canoH = (this._canoH ?? 0) - dt;
      if (this._canoH < 0 && this._cano > 0.16 && me.alive && !me.vehicle) { this._canoH = 0.055; this.weapons.viewmodel.muzzleWorld(_v); this.humo(_v, 0.055 + 0.05 * this._cano, { vel: _d.copy(me.vel).multiplyScalar(0.6), gris: 0.75, vida: 0.75, alfa: 0.16 * Math.min(1, this._cano + 0.3), sube: 1.3, freno: 0.8 }); }
    }
    this._engines(dt);
  }

  /** Un paso de simulación. `animate=false` para correr partidas sin dibujar. */
  step(dt, animate = false) {
    this.time += dt;
    const cam = this.ctx.camera.position, fr = (this._fr = (this._fr ?? 0) + 1);
    if (animate) for (const f of [this.factory, this.vfactory]) { f.ojo.copy(cam); f.zoom = Math.tan((this.ctx.camera.fov * Math.PI) / 360) / 0.7265 * (this.ctx.config.quality === 'min' ? 1.8 : this.ctx.config.quality === 'low' ? 1.35 : 1); }
    let i = 0;
    for (const s of this.soldiers) {
      i++;
      if (!s.isBot || (s.postura && !(s.cuelga > 0))) continue;
      if (!s.alive && !this.over && !s.unico) {
        s.respawnT -= dt;
        if (s.respawnT <= 0 && !(s.caudillo && this.mis?.cuida === s.team) && !this._aguanta(s) && this.tickets[s.team] > 0) { s.caido = null; this._cauReemplazo(s); this._respawnBot(s); }
      }
      let an = animate;
      if (animate) {
        const d = s.pos.distanceToSquared(cam);
        const n = d < 1600 ? 1 : d < 6400 ? 2 : 3;
        an = (fr + i) % n === 0;
        s.animAcc = (s.animAcc ?? 0) + dt;
      }
      s.update(dt, false);
      if (an) { s.view.mesh.visible && (!s.vehicle || s.vehicle.def.fija) && s.view.update(s.animAcc, s); s.animAcc = 0; }
    }
    for (const v of this.vehicles) v.update(dt);
    this._projectiles(dt); if (this.caza) return this._cazaPaso(dt, animate);
    this._flagsStep(dt, animate); this._sabPaso(dt, animate); this._capPaso(dt, animate); this._misPaso(dt); this._escPaso(dt); this._cauPaso(dt, animate); this._genPaso(dt, animate);
    this._economy(dt); if (this._fuego.length) this._fuegoPaso(dt); this._fuegoRival(dt); this._mandoPaso(dt); this._dotacion(dt); this._cmdPaso(dt); this._bestiaPaso(dt);
    this._crates(dt); this._chatarraPaso(); this._espPaso(dt, animate);
    this._cortinas(dt); this._ardiendo(dt); this._venenoPaso(dt); if (this.minas.length || this.fuegos.length) this._equipoPaso(dt);
    this._baseGuard(dt);
    if (!this.over && !this.sab) {
      const loser = bandos().find((t) => this.tickets[t] <= 0);
      if (loser && this.cap) this._capGana(other(loser), 'refuerzos'); else if (loser && this.mis) this._misFin(other(loser), 'refuerzos'); else if (loser) { this.over = { winner: other(loser), time: this.time }; this.ctx.events.emit('war:end', this.over); }
    }
  }

  _respawnBot(b) {
    const M = this.world.map, B = M.bases[b.team], suelto = !b.caudillo && (!b.squad.mia || b.squad.orden.tipo === 'libre' || b.squad.lejos);
    if (!b.squad.goal) this.assignGoal(b.squad);
    if (!suelto && !b.caudillo && this._salirConJefe(b)) return;
    // el Kiboko lleva los refuerzos al frente
    const K = suelto && this.rnd() < 0.45 && this.vehicles.find((q) => q.team === b.team && q.def.salida && q.alive && q.driver);
    if (K && !this._rodeado(K)) { const p = { x: 0, z: 0 }; if (this._lugarJunto(K, p) || this.world.nav.libreCerca(b.team, K.pos.x, K.pos.z, 8, p)) { b.spawn(p.x, p.z, K.yaw); return; } }
    // si hay un vehículo libre en la base, uno se sube
    const v = this.vehicles.find((q) => q.team === b.team && q.alive && !q.driver && !q.sola && !q.fuera && q.age > (q.def.fly ? 14 : q.kind === 'tanque' && !(this.esc && b.team === this.me.team) ? 3 : 9) && !q.reserved && Math.hypot(q.pos.x - q.home[0], q.pos.z - q.home[1]) < 14);
    const vm = suelto && this._mandos.length ? this.vehicles.find((q) => q.mando && q.team === b.team && q.alive && !q.driver && q.age > 2 && Math.hypot(q.pos.x - q.home[0], q.pos.z - q.home[1]) < 14) : null;      // el que tiene una orden no espera
    if (vm) { b.spawn(vm.pos.x, vm.pos.z, vm.yaw); this.enterVehicle(b, vm); return; }
    if (v && suelto && this.rnd() < (v.kind === 'tanque' || v.def.avion ? 0.9 : 0.5)) {
      b.spawn(v.pos.x, v.pos.z, v.yaw);
      this.enterVehicle(b, v);
      return;
    }
    // o completa la dotación de uno que ya salió
    const m = this.vehicles.find((q) => q.team === b.team && q.alive && q.driver && q.hp > q.def.hp * 0.6 && q.vacante(true) > 0 && this.rnd() < (q.driver.isPlayer ? 0.6 : 0.16));
    if (m && suelto) { b.spawn(m.pos.x, m.pos.z, m.yaw); this.enterVehicle(b, m, m.vacante(true)); return; }
    if (!this.flagById[b.squad.goal]) this.assignGoal(b.squad);
    const G = this.flagById[b.squad.goal] ?? this.flags[0];
    let best = null, bd = Math.hypot(B.x - G.x, B.z - G.z) * 0.95;
    for (const f of this.flags) {
      if (f.owner !== b.team || f.count[other(b.team)] > 0) continue;
      const d = Math.hypot(f.x - G.x, f.z - G.z); if (f.oculto || ((this.cap ? b.team === this.cap.Q : this.mis) && f !== G && d < 45)) continue;       // en su ciudad no brotan pegados a la pelea
      if (d < bd) { bd = d; best = f; }
    }
    const p = { x: 0, z: 0 };
    if (this.mis && this._misSalta(b, G)) return;
    if (this.mis && best !== G && this._misVuelve(b, G, p)) this._misCerca(p, 7);
    else if (best) this.world.nav.randomNear(best.id, best.x, best.z, best.r ?? 15, this.rnd, p);
    else this.world.nav.randomNear(b.team, B.x, B.z, 14, this.rnd, p);
    b.spawn(p.x, p.z, Math.atan2(-(G.x - p.x), -(G.z - p.z)));
  }

  /** ¿Hay enemigos encima de este vehículo? */
  _rodeado(v) { return this.soldiers.some((s) => s.alive && s.team !== v.team && Math.hypot(s.pos.x - v.pos.x, s.pos.z - v.pos.z) < 20); }

  _flagsStep(dt, animate) {
    const [O, E] = bandos(); let e = 0, a = 0;
    for (const f of this.flags) { f.count[O] = 0; f.count[E] = 0; }
    for (const s of this.soldiers) {
      if (!s.alive || (s.vehicle?.def.fly && !s.vehicle.ground)) continue;
      for (const f of this.flags) {
        const dx = s.pos.x - f.x, dz = s.pos.z - f.z;
        const R = f.r ?? CAP_R; if (dx * dx + dz * dz < R * R && Math.abs(s.pos.y - f.y) < (f.r ? 2.4 : 12)) f.count[s.team]++;
      }
    }
    for (const f of this.flags) {
      const net = f.cerrado ? 0 : clamp(f.count[O] - f.count[E], -4, 4);
      f.contested = !f.cerrado && f.count[O] > 0 && f.count[E] > 0;
      const prev = f.owner;
      if (net) f.prog = clamp(f.prog + Math.sign(net) * (0.55 + 0.45 * Math.abs(net)) * (this.sab ? 0.06 : this.mis ? 0.066 : 0.11) * this.sis[net > 0 ? O : E].captura * this.genToma(net > 0 ? O : E) * dt, -1, 1);
      else if (!f.contested && f.owner) f.prog = damp(f.prog, f.owner === O ? 1 : -1, 0.3, dt);
      if (f.owner === O && f.prog <= 0) f.owner = null;
      if (f.owner === E && f.prog >= 0) f.owner = null;
      if (f.prog >= 0.999) f.owner = O;
      if (f.prog <= -0.999) f.owner = E;
      if (f.owner !== prev) {
        f.cloth.material.color.set(f.owner ? FACCIONES[f.owner].hex : 0x999a96);
        f.cloth.material.emissive.set(f.owner ? FACCIONES[f.owner].hex : 0).multiplyScalar(0.25);
        if (f.owner) for (const s of this.soldiers) if (s.alive && s.team === f.owner && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < (f.r ?? CAP_R)) { s.score += 200; if (s.isPlayer) { s.caps++; const plan = this.cmd?.[s.team]?.plan?.f === f; if (plan) s.score += 100; this.note('Punto capturado', plan ? '+300' : '+200', plan ? 'Era el objetivo del comando' : undefined); } }
        for (const t of bandos()) this.sis[t].punto(f, f.owner, prev);
        this.ctx.events.emit('war:flag', { flag: f, owner: f.owner, prev });
        for (const q of this.squads) if (q.goal === f.id) q.until = Math.min(q.until, this.time + 1.5 + this.rnd() * 4);
      }
      if (f.owner === O) e++; else if (f.owner === E) a++;
      if (animate) {
        const c = f.cloth, b = c.userData.base, p = c.geometry.attributes.position, t = this.time;
        c.position.y = (3 + 6.6 * Math.abs(f.prog)) * (c.userData.k ?? 1);
        for (let k = 0; k < p.count; k++) { const x = b[k * 3]; p.array[k * 3 + 2] = Math.sin(x * 2.1 - t * 6) * 0.16 * x * 0.5; p.array[k * 3 + 1] = b[k * 3 + 1] - x * x * 0.03; }
        p.needsUpdate = true;
      }
    }
    this.held = { [O]: e, [E]: a };
    if (!this.over && !this.sab && !this.cap && !this.mis && this.time > (this.cond?.gracia ?? 20)) {
      const diff = e - a, lose = diff > 0 ? E : diff < 0 ? O : null;
      if (lose) {
        this.bleed[lose] += (dt * Math.abs(diff) * this._apura) / 9;
        if (this.bleed[lose] >= 1) { this.bleed[lose]--; this.tickets[lose] = Math.max(0, this.tickets[lose] - 1); }
      }
    }
  }

  _economy(dt) {
    for (const t of bandos()) this.sis[t].paso(dt);
    this.weapons.spreadScale = (this.sis[this.me.team]?.dispersion ?? 1) * gente(this.me.team).pulso;
  }

  _baseGuard(dt) {
    this._bg = (this._bg ?? 0) - dt;
    if (this._bg > 0) return;
    this._bg = 0.5;
    this.me.inEnemyBase = false;
    // en la base propia los vehículos se reparan solos
    for (const v of this.vehicles) if (v.alive && !v.def.fija && !v.def.avion && v.hp < v.def.hp && Math.abs(v.speed) < 3) { const B = this.world.map.bases[v.team]; if (Math.hypot(v.pos.x - B.x, v.pos.z - B.z) < 30) v.hp = Math.min(v.def.hp, v.hp + v.def.hp * (v.kind === 'bestia' ? 0.004 : 0.035)); if (v.gastadas && v.hp >= v.def.hp) v.gastadas = null; }
    for (const t of bandos()) {
      const B = this.world.map.bases[t];
      for (const s of this.soldiers) {
        if (!s.alive || s.team === t || Math.hypot(s.pos.x - B.x, s.pos.z - B.z) > (B.r ?? 34)) continue;
        if (s.isPlayer) s.inEnemyBase = true;
        if (s.vehicle) s.vehicle.damage(s.vehicle.def.hp * (s.vehicle.def.avion ? 0.015 : 0.05), null, 'base'); else this.hurt(s, 11, null, 'Defensa de la base', false, B.v ?? (B.v = new THREE.Vector3(B.x, this.world.floor(B.x, B.z) + 6, B.z)));
      }
    }
  }

  /* ============================================================== daño */

  _playerHit(e) {
    const t = e.target, R = this.weapons.current?.rasgo;
    if (t.team === this.me.team) return;
    const fz = R ? this._fuerza(R, this.ctx.camera.position, e.point) : 1;
    if (t.isVehicle) { const a = e.amount * t.def.armor.bullet * (this.weapons.muni?.veh ?? 1) * (this.weapons.current?.blindaje ?? 1) * fz * (R?.veh ?? 1); const Q = t.golpear(a, 'bala', this.me, _d.copy(e.point).sub(this.ctx.camera.position).normalize(), e.point); this.ctx.events.emit('war:hit', { vehicle: true, weak: !Q || Q.r === 'rebota' || Q.dano < 3, kill: !t.alive }); return; }
    if (this.weapons.muni?.fuego) { t.fuego = this.weapons.muni.fuego; t.fuegoDe = this.me; t.fuegoHow = null; }
    if (R) this._alPegar(t, this.me, R);
    if (R?.atraviesa) { _sal.copy(this.weapons.sim._hitDir); _salO.copy(e.point).addScaledVector(_sal, 0.1); }
    this.hurt(t, e.amount * fz, this.me, this.weapons.current.label, e.headshot);
    if (R?.atraviesa) this.bullet({ origin: _salO, dir: _sal, dmg: this.weapons.current.damage * R.atraviesa, range: 40, shooter: this.me, team: this.me.team, weapon: this.weapons.current.label, rasgo: R, pasa: t });
  }

  hurt(t, amount, by, how, head = false, from = null) {
    if (!t.alive || amount <= 0 || (t.isPlayer && this.time < t.safeUntil)) return;
    amount *= gente(t.team).aguante * this.sis[t.team].dano(t) * (t.dura ?? 1) * (this.cond?.dura?.[t.team] ?? 1) * (t.aura === 'firme' ? 0.78 : 1) * this.genDano(t, by); if (by?.team && by.team !== t.team) { t.maquina = !FACCIONES[t.team].vivo; amount *= this.sis[by.team]?.pega(t) ?? 1; }
    if (t.vet) amount *= 1 - 0.07 * t.vet; if (by?.team && by.team !== t.team) { t.lastBy = by; t.lastByT = this.time; } if (t.esp) { const A = t.esp.A; if (A.bot.busca) amount *= t.isPlayer ? 0.8 : 0.65; if (A.ampara) amount *= A.ampara(this, t.esp, from ?? by?.pos, how); }      // las de cerca vienen con coraza
    if (t.isPlayer) {
      t.golpeT = this.time;
      this._lastBy = by; this._lastHow = how; this._lastHead = head;
      this.player.applyDamage(amount * 0.8 * (t.mej?.dano ?? 1), from ?? by?.pos ?? null);
      return;
    }
    t.hp -= amount; t.regenT = 0;
    if (by) t.noticed(by);
    const dead = t.hp <= 0, o = from ?? by?.pos;
    let dx = 0, dz = 0;
    if (o) { dx = t.pos.x - o.x; dz = t.pos.z - o.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    if (dead) t.view?.morir(dx, dz, EXPLOTA.has(how), head); else if (!t.vehicle || t.vehicle.def.fija) t.view?.golpe(dx, dz, Math.min(1.6, amount / 28));
    if (by?.isPlayer) this.ctx.events.emit('war:hit', { head, kill: dead });
    if (dead) this.kill(t, by, how, head);
  }

  kill(t, by, how, head = false) {
    if (!t.alive) return;
    if (t.isPlayer) { this._lastBy = by; this._lastHow = how; this._lastHead = head; this.player.health.value = 0; this.player.health.dead = true; this.ctx.events.emit('player:death', {}); return; }
    const inV = !!t.vehicle && !t.vehicle.def.fija;
    if (t.vehicle) t.vehicle.saca(t);
    t.die(); this._espCae(t);
    if (inV) t.view.mesh.visible = false;
    t.respawnT = (6 + this.rnd() * 5) * this._demora(t); if (this.cap) this._ola(t); if (this.mis) { this._misOla(t); if (!inV) this._misCayo(t, by); } t.auxilia = null;
    this._scoreKill(t, by, how, head);
    const jefe = !!t.caudillo; if (jefe) this._cauCae(t, by);
    if (!inV && !t.unico && !jefe && this._puedeCaer(t, how)) { t.caido = { t: 0, k: 0, x: t.pos.x, y: t.pos.y, z: t.pos.z, desc: t.descontado }; if (t.squad.mia) this._contesta('cae', '', t, 0.8); } else if (t.squad.mia) this._contesta('muerto', t.name, null, 0.6);
    if (!inV) this.ctx.events.emit('actor:death', { actor: t, point: _v.copy(t.pos).setY(t.pos.y + 1.2).clone(), part: head ? 'head' : 'torso', dir: null, robot: !FACCIONES[t.team].vivo });
  }

  _scoreKill(t, by, how, head) {
    t.deaths++; t.descontado = !this.over && !this.caza && !t.unico && this.sab?.defiende !== t.team && this.tickets[t.team] > 0 && !(this.rnd() < gente(t.team).numero);
    if (t.descontado) this.tickets[t.team] = Math.max(0, this.tickets[t.team] - 1);
    for (const b of bandos()) this.sis[b].baja(t, by);
    if (by && by !== t && by.team !== t.team) {
      by.kills++; by.score += head ? 125 : 100;
      if (by.isPlayer) this.note(head ? 'Tiro a la cabeza' : 'Baja', head ? '+125' : '+100', t.name);
    }
    this.ctx.events.emit('war:kill', { victim: t, by: by === t ? null : by, how: how ?? 'Fusil', head });
  }

  _playerDied() {
    const me = this.me;
    if (!me.alive) return;
    me.alive = false; const enV = !!me.vehicle && !me.vehicle.def.fija;
    this._guardaBalas(); me.vehicle?.saca(me); this._espCae(me); me.fuego = 0; this._tira = 0; this._tiraH = false; this._sanaArma(me); this.auxilio = null; if (this._ocupado) this._ocupado = this._ocAux = this._ocSab = false;
    me.killer = this._lastBy ?? null; me.killedHow = this._lastHow;
    me.respawnT = 6 * this._demora(me); me.deadT = 0;
    this._scoreKill(me, me.killer, this._lastHow, this._lastHead);
    this.setPlayerActive(false);
    this._dead = { p: this.ctx.camera.position.clone(), yaw: this.player.movement.yaw };
    if (!enV && !this.over && this._puedeCaer(me, this._lastHow) && this._hayAyuda()) { me.caido = { t: 0, k: 0, x: me.pos.x, y: me.pos.y, z: me.pos.z, desc: me.descontado }; this._auxT = 0.5; this.flagById.yo && this._campoEsc('yo'); }
    this.ctx.events.emit('war:died', { by: me.killer, how: this._lastHow });
  }

  vehicleKilled(v, by, abordo = []) {
    if (this.mis && v.bando === this.mis.Q) this.mis.rotos[v.kind] = (this.mis.rotos[v.kind] ?? 0) + 1;
    const q = this.cuenta, k = v.kind; if (!v.def.fija) { if (by && by.team !== v.team && (by.isPlayer || by.squad?.mia)) q.mios[k] = (q.mios[k] ?? 0) + 1; if (abordo.some((s) => s.isPlayer)) q.propio[k] = (q.propio[k] ?? 0) + 1; }
    if (!v.def.fija) for (const t of bandos()) this.sis[t].roto(v, by);
    if (by && by.team !== v.team) { by.score += 250; if (by.isPlayer) { this.ctx.events.emit('war:roto', { v, by }); this.note(v.def.avion ? 'Avión derribado' : v.def.fly ? 'Nave derribada' : v.def.fija ? 'Arma fija destruida' : 'Vehículo destruido', '+250', v.name); this.ctx.events.emit('war:hit', { kill: true, vehicle: true }); } }
  }

  runOver(v) {
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw);
    for (const t of this.soldiers) {
      if (!t.alive || t.vehicle || t.team === v.team || Math.abs(t.pos.y - v.pos.y) > 2) continue;
      const dx = t.pos.x - v.pos.x, dz = t.pos.z - v.pos.z;
      if (Math.abs(dx * c - dz * s) < v.def.hx + 0.35 && Math.abs(dx * s + dz * c) < v.def.hz + 0.4) this.hurt(t, 200, v.driver, 'Atropello');
    }
  }

  explode(pos, r, dmg, owner, team, o = {}) {
    if (!this._silent) {
      const S = this.sueloDe(pos);
      this.ctx.events.emit('explosion', { position: pos, radius: r, damage: 0, impulse: dmg, tipo: o.tipo ?? 'obus', suelo: S.s, piso: S.y, polvo: this.world.polvo });
    }
    const P = this.phys;
    _o.copy(pos); _o.y += 0.35;
    for (const s of this.soldiers) if (s.isBot && s.alive && !s.vehicle && s.team !== team) { const d = s.pos.distanceTo(pos); if (d < r * 2.2) { s.supr = Math.min(1, s.supr + 0.8 * (1 - d / (r * 2.4)) * gente(s.team).temple); s.alerta(owner?.pos ?? pos, 0.5); } }
    for (const s of this.soldiers) {
      if (!s.alive || (s.vehicle && !s.vehicle.def.fija) || (s.team === team && (s !== owner || o.salvo))) continue;
      _w.copy(s.pos); _w.y += 1;
      const d = _w.distanceTo(pos);
      if (d > r * 1.15) continue;
      let tapa = 1; if (d > 1.6 && !P.lineOfSight(_o, _w, P.MASK.WORLD)) { tapa = PASA[o.how] ?? 0; if (!tapa) continue; }
      this.hurt(s, dmg * tapa * (s === owner ? 0.4 : 1) * Math.pow(1 - d / (r * 1.25), 0.8) * (dmg > 250 ? 0.8 : 1.25), owner, o.how ?? 'Explosión', false, pos);
    }
    if (o.vehicleBoom) return;
    for (const d of [...this.drones]) if (d.alive && d.team !== team && d !== o.direct) { const l = d.c.distanceTo(pos); if (l < r * 1.1) d.golpear(dmg * 0.8 * (1 - l / (r * 1.25)), 'onda', owner); }
    for (const v of this.vehicles) {
      if (!v.alive || v === o.direct || (v.team === team && (v.driver !== owner || o.salvo))) continue;
      const d = v.lejos?.(pos) ?? Math.max(0, v.pos.distanceTo(pos) - v.def.hz * 0.8); if (v.fuera) continue;
      if (d < r) { const k = (1 - d / r) * (dmg > 280 ? 0.8 : 0.55) * v.def.armor.blast; v.golpear(dmg * k * (v.team === team ? 0.3 : 1), 'onda', owner, null, pos); if (owner?.isPlayer && v.team !== team) this.ctx.events.emit('war:hit', { vehicle: true }); }
    }
  }

  bullet({ origin, dir, dmg, range, shooter, team, bot, skip, cannon, liviano, weapon, tracer, vehicle, metralla, fuego, rasgo: R = null, pasa = null, pico = false }) {
    const P = this.phys;
    let mask = P.MASK.BULLET;
    if (team !== this.me.team) mask |= P.LAYER.PLAYER;
    const off = [];
    if (bot) off.push(bot.cBody, bot.cHead);
    if (skip) off.push(skip.collider);
    if (pasa === this.player) mask &= ~P.LAYER.PLAYER; else if (pasa) off.push(pasa.cBody, pasa.cHead);
    for (let i = off.length; i--; ) if (!off[i].enabled) off.splice(i, 1);      // el que está muerto o adentro de un vehículo ya está apagado, y así se queda
    _o.copy(origin);
    let left = range, h = null;
    for (let i = 0; i < 4; i++) {
      for (const c of off) c.enabled = false;
      h = P.raycast(_o, dir, left, mask);
      for (const c of off) c.enabled = true;
      const a = h.hit ? h.actor : null;
      // los propios no frenan la bala
      if (a && (a.team === team || (a === this.player && this.me.team === team))) {
        if (a.isVehicle && a.alive) off.push(a.collider); else if (a.isBot) off.push(a.cBody, a.cHead);
        continue;
      }
      break;
    }
    const end = _w;
    if (h?.hit) end.copy(h.point); else end.copy(origin).addScaledVector(dir, range);
    if (tracer) this.fx.tracer?.(origin, end, 420, R);
    if (this.me.alive && team !== this.me.team) this._nearMiss(origin, end);
    this._suprime(origin, end, team, R);
    if (!h?.hit) return;
    const a = h.actor, si = h.surfaceIndex ?? P.SURFACE?.[h.surface] ?? 0;
    P.emitImpact(end.x, end.y, end.z, h.normal.x, h.normal.y, h.normal.z, dir.x, dir.y, dir.z, si, dmg, false, null);
    // proyectil explosivo de avión: también lastima a los que están pegados al impacto
    if (metralla) for (const s of this.soldiers) {
      if (!s.alive || s === a || s.team === team || (s.vehicle && !s.vehicle.def.fija) || (s.isPlayer && a === this.player)) continue;
      const d = Math.hypot(s.pos.x - h.point.x, s.pos.y + 0.9 - h.point.y, s.pos.z - h.point.z); if (d < metralla) this.hurt(s, dmg * 0.8 * (1 - d / metralla * 0.6), shooter, weapon, false, origin);
    }
    if (!a) {
      if (R?.rebota && !pico && this._pica(h.point, h.normal, dir, si, team, _sal)) { _salO.copy(h.point).addScaledVector(h.normal, 0.06); this._ruidoPica(_salO); this.bullet({ origin: _salO, dir: _sal, dmg: dmg * R.rebota, range: 45, shooter, team, bot, weapon, tracer: true, rasgo: R, pico: true }); }
      return;
    }
    if (R) dmg *= this._fuerza(R, origin, h.point);
    const how = weapon ?? 'Fusil', cabeza = h.part === 'head';
    if (a.isVehicle) {
      const k = dmg * (R?.veh ?? 1) * (cannon ? a.def.armor.cannon * (liviano && a.pesado ? 0.35 : 1) : a.def.armor.bullet);
      const Q = a.golpear(k, cannon ? 'canon' : 'bala', shooter, dir, h.point);
      if (shooter?.isPlayer) this.ctx.events.emit('war:hit', { vehicle: true, weak: !Q || Q.r === 'rebota' || Q.dano < 2, kill: !a.alive });
      return;
    }
    if (fuego && !(a === this.player ? this.me : a).vehicle) { const t = a === this.player ? this.me : a; t.fuego = fuego; t.fuegoDe = shooter; t.fuegoHow = null; }
    if (R) this._alPegar(a === this.player ? this.me : a, shooter, R);
    if (R?.atraviesa && !pasa) { _sal.copy(dir); _salO.copy(h.point).addScaledVector(dir, 0.1); }
    if (a === this.player) this.hurt(this.me, dmg, shooter, how, false, origin);
    else this.hurt(a, dmg * (cabeza ? 1.8 : 1), shooter, how, cabeza);
    if (shooter?.isPlayer && !a.isVehicle) this.audio.ui?.(cabeza ? 'headshot' : 'hitmarker', 1);
    if (R?.atraviesa && !pasa) this.bullet({ origin: _salO, dir: _sal, dmg: dmg * R.atraviesa, range: 40, shooter, team, bot, weapon, rasgo: R, pasa: a });
  }

  /** Los tiros que pasan cerca agachan a los bots, aunque no peguen. */
  _suprime(a, b, team, R = null) {
    const asusta = R?.asusta ?? 1;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dy * dy + dz * dz || 1;
    for (const s of this.soldiers) {
      if (!s.isBot || !s.alive || s.team === team || s.vehicle) continue;
      const px = s.pos.x - a.x, py = s.pos.y + 1.1 - a.y, pz = s.pos.z - a.z, t = clamp((px * dx + py * dy + pz * dz) / L2, 0, 1), d2 = (px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2;
      if (d2 < 4) { s.supr = Math.min(1, s.supr + 0.14 * (1 - d2 / 5) * gente(s.team).temple * asusta); if (!(R?.mudo < 0.5)) s.alerta(a, 0.3); }
    }
  }

  /** Un disparo se oye: los enemigos cercanos que no tienen blanco se dan vuelta. */
  ruido(p, team, r) { for (const s of this.soldiers) if (s.isBot && s.alive && s.team !== team && s.lostT > 1 && s.pos.distanceToSquared(p) < r * r) s.alerta(p, 0.5); }

  _disparoJugador() {
    const cam = this.ctx.camera, h = this.phys.raycast(cam.position, _d.set(0, 0, -1).applyQuaternion(cam.quaternion), 160, this.phys.MASK.WORLD);
    const R = this.weapons.current?.rasgo; this._suprime(cam.position, _w.copy(cam.position).addScaledVector(_d, h.hit ? h.distance : 160), this.me.team, R);
    this.ruido(this.me.pos, this.me.team, (R?.mudo ?? 1) * (this.weapons.current?.suppressed ? 20 : this.weapons.activeId === 'pistol' ? 40 : 75));
  }

  _nearMiss(a, b) {
    const p = this.ctx.camera.position;
    _d.copy(b).sub(a);
    const L = _d.length(); if (L < 1) return;
    _d.multiplyScalar(1 / L);
    const t = clamp(_v.copy(p).sub(a).dot(_d), 0, L);
    if (t < 4) return;
    const m = _v.copy(a).addScaledVector(_d, t).distanceTo(p);
    if (m < 2.2) { this.player.addSuppression?.(0.06 * (1 - m / 2.2) * (this.me.mej?.temple ?? 1)); if (this.time - (this._wz ?? 0) > 0.07) { this._wz = this.time; this.audio.play?.('whizz', _v, { miss: m, noDelay: true }); } }
  }

  /* ====================================================== proyectiles */

  _projMeshes() {
    const m = new THREE.MeshStandardMaterial({ color: 0x34383a, roughness: 0.5, metalness: 0.5 });
    const hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.2, 1.2) });
    const claro = new THREE.MeshStandardMaterial({ color: 0x5b6148, roughness: 0.55, metalness: 0.3 }), faja = new THREE.MeshStandardMaterial({ color: 0xb8862f, roughness: 0.4, metalness: 0.7 });
    this.pool = { cohete: [], obus: [], granada: [], proyectil: [], bomba: [], misil: [] };
    this._mk = (k) => {
      const g = new THREE.Group();
      if (k === 'granada') g.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).scale(1, 1.25, 1), m));
      else if (k === 'cohete') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8).rotateX(Math.PI / 2), m)); const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), hot); g.add(h); }
      else if (k === 'proyectil') g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -0.5], [0.05, -0.36], [0.1, -0.12], [0.11, 0.1], [0.11, 0.38], [0, 0.38]].map((p) => new THREE.Vector2(...p)), 12).rotateX(Math.PI / 2), claro), new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 12).rotateX(Math.PI / 2).translate(0, 0, 0.26), faja));
      else if (k === 'bomba') {
        g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -0.78], [0.1, -0.7], [0.19, -0.42], [0.2, 0.1], [0.12, 0.52], [0.05, 0.76], [0, 0.76]].map((p) => new THREE.Vector2(...p)), 14).rotateX(Math.PI / 2), claro), new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.196, 0.06, 14).rotateX(Math.PI / 2).translate(0, 0, -0.34), faja));
        for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.27, 0.3).translate(0, 0.15, 0.68).rotateZ(i * Math.PI / 2 + 0.785), m));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.78), m));
      } else if (k === 'misil') {
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.35, 10).rotateX(Math.PI / 2), m), new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.79), claro));
        for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.2, 0.2).translate(0, 0.16, 0.52).rotateZ(i * Math.PI / 2 + 0.785), m));
        g.add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.9, 8).rotateX(Math.PI / 2).translate(0, 0, 1.1), hot));
      } else g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.0, 3, 8).rotateX(Math.PI / 2), hot));
      g.traverse((o) => (o.userData.owNoShadow = true));
      this.group.add(g);
      return g;
    };
    for (const k in this.pool) for (let i = 0; i < 4; i++) { const g = this._mk(k); g.visible = false; this.pool[k].push(g); }
  }

  launch({ kind, pos, dir, speed, dmg, r, team, owner, grav = 0, from = null, inherit = null, fuse = 9, caida = null, vuelo = 0, sigue = null, onda, humo, racimo, how, efecto = null, hilo = false, mudo = false, tipo = null }) {
    const mesh = this.pool[kind].find((g) => !g.visible) ?? this.pool[kind][this.pool[kind].push(this._mk(kind)) - 1];
    mesh.visible = true; mesh.position.copy(pos);
    const vel = new THREE.Vector3().copy(dir).multiplyScalar(speed);
    if (inherit) vel.addScaledVector(inherit, 0.6);
    this.projectiles.push({ kind, mesh, pos: pos.clone(), vel, dmg, r, team, owner, grav, from, t: 0, fuse, trail: 0, caida: caida && caida.clone(), vuelo, sigue, onda, humo, racimo, how, efecto, hilo, mudo, tipo: tipo ?? CARGA[kind] });
  }

  throwGrenade(who, from, at, kind = 'granada') {
    const d = Math.hypot(at.x - from.x, at.z - from.z), T = clamp(d / 15, 0.7, 1.7);
    _d.set((at.x - from.x) / T, (at.y - from.y) / T + 0.5 * 14 * T, (at.z - from.z) / T);
    const sp = _d.length();
    this.launch({ kind: 'granada', pos: from, dir: _d.multiplyScalar(1 / sp), speed: sp, dmg: 115, r: 7, team: who.team, owner: who, grav: 14, fuse: kind === 'humo' ? 1.9 : 3, humo: kind === 'humo' ? 7 : 0 });
  }

  _projectiles(dt) {
    const P = this.phys;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt;
      p.vel.y -= p.grav * dt;
      // el que está cerca de donde va a caer lo oye venir
      if (p.caida && !p.silba && p.vuelo - p.t < 1.5) { p.silba = true; if (p.caida.distanceToSquared(this.ctx.camera.position) < 90 * 90) this.sound('silbido', p.caida, clamp(p.vuelo - p.t, 0.4, 1.6)); }
      if (p.sigue?.alive && p.t > 0.15) {                // el misil dobla hacia el blanco, pero se lo puede esquivar
        const s0 = p.vel.length(); _d.copy(p.sigue.pos).addScaledVector(p.sigue.vel, 0.15).sub(p.pos); _d.y += p.sigue.def.fly ? 0 : 1; _d.normalize(); _w.copy(p.vel).multiplyScalar(1 / s0);
        const a = Math.acos(clamp(_w.dot(_d), -1, 1)); if (a > 1.3) p.sigue = null; else if (a > 1e-3) p.vel.copy(_w.lerp(_d, Math.min(1, (1.7 * dt) / a)).normalize()).multiplyScalar(s0);
      }
      if (p.hilo) this._guia(p, dt);
      const sp = p.vel.length(), step = sp * dt;
      let boom = p.t > p.fuse, direct = null;
      if (step > 1e-4 && !boom) {
        _d.copy(p.vel).multiplyScalar(1 / sp);
        let mask = p.kind === 'granada' && p.efecto !== 'adhesiva' ? P.MASK.WORLD : P.MASK.WORLD | P.LAYER.ACTOR | (p.team !== this.me.team ? P.LAYER.PLAYER : 0);
        const off = [];
        if (p.from) off.push(p.from.collider);
        if (p.owner?.isBot) off.push(p.owner.cBody, p.owner.cHead);
        // los soldados propios no frenan el proyectil, igual que con las balas
        let h = null;
        for (let n = 0; n < 4; n++) {
          for (const c of off) { c._was = c.enabled; c.enabled = false; }
          h = P.raycast(p.pos, _d, step + 0.05, mask);
          for (const c of off) c.enabled = c._was;
          if (h.hit && h.actor?.dron && h.actor.team === p.team) off.push(h.actor.collider); else if (h.hit && h.actor?.isBot && h.actor.team === p.team) off.push(h.actor.cBody, h.actor.cHead); else break;
        }
        if (h.hit) {
          if (p.efecto === 'adhesiva' && (!h.actor || h.actor.isVehicle)) this._pegada(p, h);
          else if (p.kind === 'granada') {
            p.pos.copy(h.point).addScaledVector(h.normal, 0.07);
            const vn = p.vel.dot(h.normal);
            p.vel.addScaledVector(h.normal, -1.42 * vn).multiplyScalar(0.62);
            if (this.audio.play && sp > 3) this.audio.play('impact', p.pos, { surface: h.surface, energy: 0.4 });
          } else {
            boom = true; p.pos.copy(h.point).addScaledVector(h.normal, 0.12);
            if (h.actor?.isVehicle && h.actor.team !== p.team && !p.mudo) {
              direct = h.actor; _w.copy(h.normal); const R = direct.golpear(p.dmg, p.tipo, p.owner, _d, h.point), rebota = R?.r === 'rebota' && p.tipo === 'perfora';
              if (p.owner?.isPlayer) { this.ctx.events.emit('war:hit', { vehicle: true, weak: rebota, kill: !direct.alive }); if (!rebota) this.audio.ui?.('hitmarker', 1); }
              if (rebota && (p.rebotes = (p.rebotes ?? 0) + 1) < 3) { p.vel.addScaledVector(_w, -2 * p.vel.dot(_w)).multiplyScalar(0.55); p.vel.y = Math.max(p.vel.y, 0) + 7; p.dmg *= 0.35; p.from = direct; p.grav = 12; boom = false; direct = null; }
            }
          }
        } else p.pos.addScaledVector(p.vel, dt);
      }
      if (p.pega) this._pegada(p);
      if (this.world.map.sea != null && !this.world.map.ice && p.pos.y < this.world.map.sea) boom = true;
      p.mesh.position.copy(p.pos);
      if (p.kind !== 'granada') p.mesh.quaternion.setFromUnitVectors(_Z, _d.copy(p.vel).normalize());
      if (p.kind === 'cohete' || p.kind === 'misil') { p.trail -= dt; if (p.trail <= 0) { p.trail = 0.018; this.humo(p.pos, 0.42, { vel: _w.copy(p.vel).multiplyScalar(0.06), fuego: 0.5, gris: 0.62, vida: 1.5, alfa: 0.36 }); } }
      else if (p.kind === 'granada' && sp > 5) { p.trail -= dt; if (p.trail <= 0) { p.trail = 0.05; this.humo(p.pos, 0.07, { gris: 0.6, vida: 0.4, alfa: 0.25 }); } }
      if (boom) {
        p.mesh.visible = false;
        this.projectiles.splice(i, 1); if (p.mudo) continue;
        if (p.humo) { const S = this.sueloDe(p.pos); this.cortina(_v.copy(p.pos).setY(Math.max(S.y, p.pos.y - 1.5)), p.humo, p.kind === 'granada' ? 17 : 21); if (p.kind === 'granada') continue; }
        if (p.efecto && this._efectoGranada(p)) continue;
        if (p.racimo) this.racimo(p.pos, p.racimo, p.team, p.owner);
        const [h0, tipo] = PROY[p.kind], how = p.how ?? h0;
        this.explode(p.pos.clone(), p.r, p.onda ?? Math.min(p.dmg, p.kind === 'bomba' ? 330 : 260), p.owner, p.team, { direct, how, tipo, salvo: !!p.from?.dron });
      }
    }
  }

  /* =========================================================== efectos */

  smoke(p, s = 1, fire = 0, life = 2.6) {
    const fx = this.fx;
    if (!fx.emitLit || p.distanceToSquared(this.ctx.camera.position) > 200 * 200) return;
    const S = resetSpawn();
    S.x = p.x + (Math.random() - 0.5) * s * 0.5; S.y = p.y; S.z = p.z + (Math.random() - 0.5) * s * 0.5;
    S.vx = 0.8; S.vy = 1.4 * s; S.vz = 0;
    S.life = life; S.size0 = 0.45 * s; S.size1 = 2.6 * s; S.drag = 0.6;
    const g = life < 1 ? 0.45 : fire > 0.4 ? 0.035 : 0.09;
    S.r0 = S.g0 = S.b0 = g; S.r1 = S.g1 = S.b1 = g * 1.5; S.alpha = life < 1 ? 0.4 : 0.6; S.i1 = 1;
    S.tile = Math.random() < 0.5 ? TILE.SMOKE_A : TILE.SMOKE_B; S.rot = Math.random() * 6.28; S.spin = 0.4; S.soft = 0.8; S.turb = 0.5;
    fx.emitLit(S);
    if (Math.random() < fire) {
      const F = resetSpawn();
      F.x = p.x + (Math.random() - 0.5) * s; F.y = p.y - 0.2; F.z = p.z + (Math.random() - 0.5) * s; F.vy = 2 * s; F.life = 0.45; F.size0 = 0.7 * s; F.size1 = 0.25 * s;
      F.r0 = 1; F.g0 = 0.45; F.b0 = 0.12; F.i0 = 6; F.r1 = 1; F.g1 = 0.16; F.b1 = 0.02; F.i1 = 0; F.alpha = 0.8; F.tile = TILE.FIRE; F.rot = Math.random() * 6.28;
      fx.emitAdd(F);
    }
  }

  /** Tierra (o nieve) que levantan orugas, ruedas y chorros. `vel` es la velocidad de lo que la levanta. */
  polvo(p, vel, s = 1) {
    const fx = this.fx;
    if (!fx.emitLit || this._silent || p.distanceToSquared(this.ctx.camera.position) > 120 * 120) return;
    const S = resetSpawn(), c = this.world.polvo ?? _POLVO;
    S.x = p.x + (Math.random() - 0.5) * 0.7 * s; S.y = p.y; S.z = p.z + (Math.random() - 0.5) * 0.7 * s;
    S.vx = vel.x * 0.18 + (Math.random() - 0.5); S.vy = 0.7 + Math.random() * 0.8; S.vz = vel.z * 0.18 + (Math.random() - 0.5);
    S.life = 1.3 + Math.random() * 0.9; S.size0 = 0.5 * s; S.size1 = 2.7 * s; S.drag = 1.5;
    const k = 0.85 + Math.random() * 0.3; S.r0 = c.r * k; S.g0 = c.g * k; S.b0 = c.b * k; S.r1 = S.r0; S.g1 = S.g0; S.b1 = S.b0; S.alpha = 0.3; S.i1 = 1;
    S.tile = Math.random() < 0.5 ? TILE.SMOKE_A : TILE.SMOKE_B; S.rot = Math.random() * 6.28; S.spin = 0.5; S.soft = 0.7; S.turb = 0.4;
    fx.emitLit(S);
  }

  flash(pos, dir, scale = 1) {
    if (pos.distanceToSquared(this.ctx.camera.position) > 180 * 180) return;
    this.fx.muzzleFlash({ position: pos, direction: dir, weapon: scale > 3 ? 'sniper' : 'lmg', view: false, intensity: scale > 3 ? 2 : 1, light: 0.6, scale });
  }

  botShotFx(bot, gun, dir) {
    const R = armaDe(bot.team);
    const cam = this.ctx.camera.position, d2 = bot.pos.distanceToSquared(cam);
    if (d2 > 230 * 230 || this._silent) return;
    if (d2 < 130 * 130 && bot.view.mesh.visible) { bot.view.muzzle(_v); this.fx.muzzleFlash({ position: _v, direction: dir, weapon: gun.audio, luz: R.luz, view: false, intensity: 0.9, light: d2 < 900 ? 0.5 : 0 }); }
    // el mezclador se satura con 24 armas: se priorizan las cercanas
    if (this.rnd() < clamp(1.25 - Math.sqrt(d2) / 150, 0.14, 1)) this._fireSound(gun.audio, bot.pos, 1.4, R.tono);
  }
  _ruidoTraba(s) { if (!this._silent && s.pos.distanceToSquared(this.ctx.camera.position) < 1600) this.audio.play?.('traba', s.isPlayer ? null : s.pos, { level: 0.7, corto: true, maxDist: 40 }); }

  _fireSound(id, pos, alto = 1.4, tono = null) {
    this._fs ??= { weapon: null, origin: new THREE.Vector3(), dir: _Z, seed: 1, fx: false, firstPerson: false };
    this._fs.weapon = id; this._fs.tono = tono; this._fs.origin.copy(pos); this._fs.origin.y += alto;
    this.audio._onFire?.(this._fs);
  }

  gunName(b) { return FACCIONES[b.team].armas[CLASSES[b.cls].slots[0]]; }

  note(text, pts, who) { this.ctx.events.emit('war:note', { text, pts, who }); }

  /* ========================================================== vehículos */

  /** Sube a un vehículo. Sin puesto: el jugador toma el mando y el bot que manejaba pasa a otro; los bots van al que esté libre. */
  enterVehicle(s, v, i = null) {
    if (i == null && s.isPlayer && !this.permite(v.def.fija ? 'fija' : v.kind)) i = v.driver ? v.vacante() : -1;      // sin el grado, solo de acompañante
    if (i == null) {
      if (s.isPlayer && v.driver?.isBot) { const b = v.driver, q = v.vacante(true) > 0 ? v.vacante(true) : v.vacante(); if (q > 0) { v.saca(b); v.sienta(b, q); } else this.exitVehicle(b); }
      i = !v.driver ? 0 : v.vacante();
    }
    if (i < 0 || v.en(i)) return false;
    v.sienta(s, i); v.idle = 0; if (!i) { v.override = null; v.aimPoint = null; }
    if (s.isBot) { s.puestoN = s.obuses = 0; s.obT = this.time + 1; s.cub = s.quiere = null; if (!v.def.fija) { s.view.mesh.visible = false; s.cBody.enabled = s.cHead.enabled = false; } return true; }
    if (this._tira > 0) { if (this._tiraH) s.humos++; else s.nades++; } this._tira = 0; this._tiraH = false;       // la granada que no llegó a salir vuelve al cinturón
    this.setPlayerActive(false);
    this._alPuesto(v);
    if (v.def.fija) { this.player.noHitbox = false; if (v.def.indirecto) v.alcance = 130; }
    this.ctx.events.emit('war:vehicle', { v, on: true });
    return true;
  }

  /** Deja la cámara y la mira listas para el puesto del jugador. */
  _alPuesto(v) {
    const i = this.me.asiento;
    if (!i) { v.ctrl.aimYaw = v.def.fly ? v.yaw : v.turretYaw; v.ctrl.aimPitch = v.def.avion ? Math.min(v.pitch, 0.35) : 0; }
    (this._mirada ??= {}).aimYaw = v.yaw; this._mirada.aimPitch = -0.1;
    this.cam.first = (!!v.def.fija && !v.def.indirecto) || !!v.def.puestos[i].arma; this.cam.init = true; this.cam.zoom = 0;
  }

  /** El jugador pasa a otro puesto; si lo ocupa un bot, cambian. */
  cambiaPuesto(i) {
    const me = this.me, v = me.vehicle; if (!v || i === me.asiento || i >= v.asientos.length || (!i && !this.permite(v.kind))) return false;
    const de = me.asiento, b = v.en(i);
    if (b) v.saca(b); v.saca(me); v.sienta(me, i); if (b) v.sienta(b, de); else if (!de) v.solo = 0;
    if (!i) { v.override = null; v.aimPoint = null; }
    this._alPuesto(v); this.ctx.events.emit('war:vehicle', { v, on: true, cambio: true });
    return true;
  }

  exitVehicle(s, silent = false) {
    const v = s.vehicle;
    if (!v || (this.caza && !silent)) return;              // a cincuenta por hora no se baja nadie
    if (s.isPlayer && !s.asiento) v.solo = -14;      // te bajaste un rato: no se lo llevan enseguida
    const lado = s.asiento & 1 ? 1 : -1;
    v.saca(s);
    if (v.def.fija) {
      v.acceso(_v); if (this.world.nav.blocked(_v.x, _v.z)) v.asiento(_v); const x = _v.x, z = _v.z, y = this.world.floor(x, z);
      if (s.isBot) { s.pos.set(x, y, z); s.target = null; return; }
      if (silent) return;
      this.setPlayerActive(true); this.player.teleport(_v.set(x, y + 1.7, z), v.turretYaw); s.pos.set(x, y, z); this.ctx.events.emit('war:vehicle', { v, on: false });
      return;
    }
    const nav = this.world.nav, c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
    let x = v.pos.x, z = v.pos.z;
    for (const [lx, lz] of [[lado, 0], [-lado, 0], [0, 1], [0, -1], [lado, 1], [-lado, 1]]) {
      const px = v.pos.x + lx * (v.def.hx + 1.2) * c + lz * (v.def.hz + 1.2) * sn, pz = v.pos.z - lx * (v.def.hx + 1.2) * sn + lz * (v.def.hz + 1.2) * c;
      if (!nav.blocked(px, pz)) { x = px; z = pz; break; }
    }
    const H = this.world.map.half - 4;
    x = clamp(x, -H, H); z = clamp(z, -H, H);
    { const q = { x, z }; if (nav.blocked(x, z) && nav.libreCerca(s.team, x, z, 7, q)) { x = q.x; z = q.z; } }
    const y = Math.max(this.world.floor(x, z), v.def.fly ? v.pos.y - 0.6 : -99);
    if (s.isBot) { s.pos.set(x, this.world.floor(x, z), z); s.view.mesh.visible = true; s.cBody.enabled = s.cHead.enabled = true; s.target = null; s.medT = s.quiso = 0; s.medX = 1e9; return; }
    if (silent) return;
    this.setPlayerActive(true);
    this.player.teleport(_v.set(x, y + 1.7, z), v.def.fly ? v.yaw : v.turretYaw);
    s.pos.set(x, y, z);
    if (v.def.fly && y > this.world.floor(x, z) + 4) { s.chute = true; if (v.def.avion) this.sound('salta'); }
    this.ctx.events.emit('war:vehicle', { v, on: false });
  }

  nearVehicle() {
    const me = this.me;
    let best = null, bd = 5.2;
    for (const v of this.vehicles) {
      if (!v.alive || (v.def.fija ? v.driver && v.team !== me.team : v.team !== me.team) || v.volando || v.sola || v.fuera || v.cae > 0 || (v.blanco && v.alive && this.mis?.A === me.team) || (!this.permite(v.def.fija ? 'fija' : v.kind) && (v.def.fija || !v.driver || v.vacante() < 0))) continue;
      const d = v.pos.distanceTo(me.pos) - v.def.hz * 0.5;
      if (d < bd && (!v.def.fija || d < 2.2)) { bd = d; best = v; }
    }
    return best;
  }

  _playerVehicle(dt) {
    const me = this.me, v = me.vehicle, i = me.asiento, A = i === 1 ? v.art : null, input = this.ctx.input, c = A ? A.ctrl : i ? this._mirada : v.ctrl, cam = this.ctx.camera, cfg = this.ctx.config, D = v.def, maneja = !i;
    if (this.me.vehicle && input.enabled !== false && !input.frozen) {
      for (let q = 0; q < v.asientos.length; q++) if (q !== i && input.pressed('Digit' + (q + 1))) { this.cambiaPuesto(q); return; }
      if (this.touchPuesto) { this.touchPuesto = false; let q = i; do q = (q + 1) % v.asientos.length; while (q !== i && v.en(q)?.isPlayer); if (q !== i) { this.cambiaPuesto(q); return; } }
      if (maneja && (input.pressed('KeyT') || this.touchMuni) && v.cambiaMuni()) this._avisaMuni(v.municiones[v.muni]);
      this.touchMuni = false;
    }
    const live = input.enabled !== false && !input.frozen;
    me.pos.copy(v.pos); me.vel.copy(v.vel); me.yaw = v.yaw;
    if (D.fija) { v.asiento(me.pos); const m = this.player.movement; m.position.copy(me.pos); m.renderPosition?.copy(me.pos); }
    const k = (n) => (live && input.held(n) ? 1 : 0);
    const st = input.stick;
    const zoom = live && input.ads && (A || (maneja && !D.fly));
    this.cam.zoom = damp(this.cam.zoom ?? 0, zoom ? 1 : 0, 12, dt);
    if (live) {
      const s = (1 - this.cam.zoom * 0.55) * (D.avion ? 0.75 : 1);
      c.aimYaw -= input.look.x * s + st.lookX * 2.4 * dt * s;
      if (D.indirecto) { v.alcance = clamp(v.alcance - (input.look.y + st.lookY * 1.8 * dt) * (60 + v.alcance * 0.55) + (k('KeyW') - k('KeyS')) * 45 * dt, 38, 340); c.aimPitch = -0.12; }
      else c.aimPitch = clamp(c.aimPitch - input.look.y * s - st.lookY * 1.8 * dt * s, A ? A.arma.pmin : i ? -1.2 : D.avion ? -1.2 : D.fly ? -0.95 : D.pmin ?? -0.42, A ? A.arma.pmax : i ? 0.7 : D.avion ? 1.1 : D.fly ? 0.75 : D.pmax ?? 0.6);
      if (D.arco) c.aimYaw = v.home[2] + clamp(angDiff(c.aimYaw, v.home[2]), -D.arco, D.arco);
      if (D.fly && maneja) c.aimYaw = v.yaw + clamp(angDiff(c.aimYaw, v.yaw), -1.2, 1.2);
    }
    const fwd = clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + (st.moveY ? -st.moveY : 0), -1, 1);
    const side = clamp(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + (st.moveX ?? 0), -1, 1);
    if (!maneja) c.fire = live && input.fire;
    else {
    c.fwd = fwd;
    if (D.fly) { c.side = side; c.up = k('Space') - k('KeyC') + (this.touchUp ?? 0); if (!fwd && !c.up) c.up = 0; }
    else c.steer = -side;
    c.fire = live && input.fire; c.alt = live && (D.avion ? input.ads || input.held('Space') : D.fly ? input.ads : input.held('Space') || !!this.touchAlt);
    }

    if (this.caza) this._cazaTeclas(v, live);
    // cámara
    if (live && input.pressed('KeyV')) this.cam.first = !this.cam.first;
    const aim = _d.set(-Math.sin(c.aimYaw) * Math.cos(c.aimPitch), Math.sin(c.aimPitch), -Math.cos(c.aimYaw) * Math.cos(c.aimPitch));
    const arriba = D.indirecto && maneja && this.cam.zoom > 0.02;      // el obús apunta mirando el blanco desde el aire
    const near = !arriba && (!i || !!A) && (this.cam.first || (this.cam.zoom > 0.5 && !D.indirecto));
    if (arriba) { _v.copy(v.destino); _v.y += 46 + v.alcance * 0.06; _v.x += Math.sin(c.aimYaw) * 16; _v.z += Math.cos(c.aimYaw) * 16; }
    else if (near && A && !A.arma.torreta) v.ojoArt(_v);
    else if (near && (!i || A)) v._punto(_v, [v.P.mira]);
    else {
      _v.copy(v.pos); _v.y += D.fly ? 2.4 : D.eye + 1.1;
      _w.copy(aim).multiplyScalar(-1);
      const h = this.phys.raycast(_v, _w, D.cam, this.phys.MASK.WORLD);
      _v.addScaledVector(_w, h.hit ? Math.max(1.5, h.distance - 0.5) : D.cam);
      const g = this.world.height(clamp(_v.x, -this.world.map.half, this.world.map.half), clamp(_v.z, -this.world.map.half, this.world.map.half)) + 0.6;
      if (_v.y < g) _v.y = g;
    }
    if (arriba !== this._arr) { this._arr = arriba; this.cam.init = true; }
    if (this.cam.init || near) { cam.position.copy(_v); this.cam.init = false; }
    else cam.position.lerp(_v, 1 - Math.exp(-14 * dt)).addScaledVector(v.vel, dt * 0.75);
    const tr = (this._shake = damp(this._shake ?? 0, 0, 4, dt));
    const camRoll = i ? 0 : D.fly ? v.roll * (near ? 0.9 : 0.35) : near ? v.roll * 0.4 : 0;
    cam.quaternion.setFromEuler(new THREE.Euler((arriba ? -1.236 : c.aimPitch) + (Math.random() - 0.5) * tr * 0.03, c.aimYaw + (Math.random() - 0.5) * tr * 0.03, camRoll, 'YXZ'));
    const fov = lerp(cfg.fov * (D.avion ? 0.98 + clamp01(v.speed / 75) * 0.2 : D.fly ? 1.04 : 0.95 + (v.turbo ?? 0) * 0.13), cfg.fov * (D.indirecto ? 0.8 : D.fija ? 0.58 : 0.4), D.fly && !A ? 0 : this.cam.zoom);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    if (A ? A.golpe > 0.95 : v.recoil > 0.95) this._shake = A || D.mg?.calor ? 0.3 : 1;
    // punto de mira real, para corregir el paralaje de la tercera persona
    v.collider.enabled = false;
    _w.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const h = this.phys.raycast(cam.position, _w, 320, this.phys.MASK.WORLD | this.phys.LAYER.ACTOR);
    v.collider.enabled = true;
    const X = A ?? v; if (i && !A) { if (live && (input.pressed('KeyE') || input.pressed('KeyF') || this.touchUse)) { this.touchUse = false; this.exitVehicle(me); } return; }
    X.aimPoint = (X.aimPoint ?? new THREE.Vector3()).copy(cam.position).addScaledVector(_w, h.hit ? Math.max(h.distance, 14) : 320);
    if (A || (!D.fly && !D.indirecto)) {
      // la torreta apunta a donde mira la cámara
      _w.copy(X.aimPoint).sub(A && !A.arma.torreta ? v._pivoteArt(_o) : v.gun.getWorldPosition(_o));
      X.override ??= { yaw: 0, pitch: 0 };
      X.override.yaw = Math.atan2(-_w.x, -_w.z); X.override.pitch = Math.atan2(_w.y, Math.hypot(_w.x, _w.z));
    }
    if (live && D.avion && input.pressed('KeyR')) v.aterriza();
    if (live && (input.pressed('KeyE') || input.pressed('KeyF') || this.touchUse)) { this.touchUse = false; this.exitVehicle(me); }
  }

  _avisaMuni(M) { this.sound('carga', this.me.pos, true); this.note(M.n, M.uso ?? ''); }

  /* ============================================================ jugador */

  spawnOptions() {
    const t = this.me.team, out = [{ id: 'base', name: 'Base', ...this.world.map.bases[t], ok: true }];
    const Z = this.mis?.D.salta && t === this.mis.A && this._misZona({ x: 0, z: 0 }); if (Z) Object.assign(out[0], Z, { name: 'Volver a saltar', salta: true });
    const E = this._salidaEsc(); if (E) out.push({ id: 'esc', name: E.ok ? `Con tu escuadrón (${E.m.name})` : 'Tu escuadrón', x: E.m.pos.x, z: E.m.pos.z, ok: E.ok, m: E.m });
    for (const f of this.flags) if (f.owner === t && !f.oculto) out.push({ id: f.id, name: f.name, x: f.x, z: f.z, ok: f.count[other(t)] === 0 });
    for (const v of this.vehicles) if (v.team === t && !v.def.fija && v.alive && !v.sola && !v.fuera && !(v.cae > 0) && (!v.driver || v.driver.isBot) && (this.permite(v.kind) || (v.driver && v.vacante() > 0))) out.push({ id: v.id, name: v.name, vehicle: v, x: v.pos.x, z: v.pos.z, ok: true });
    for (const v of this.vehicles) if (v.team === t && v.alive && v.def.salida && v.driver) out.push({ id: v.id + 'j', name: 'Junto al ' + v.name, m: v, x: v.pos.x, z: v.pos.z, ok: !this._rodeado(v) });
    return out;
  }

  deploy(cls, where) {
    const me = this.me; if (this.caza) return this._cazaSube();
    if (this.over || me.alive || (this.sab && this.tickets[me.team] <= 0)) return false;
    const o = this.spawnOptions().find((q) => q.id === where) ?? this.spawnOptions()[0];
    if (!o.ok) return false;
    me.cls = cls; me.alive = true; me.caido = null; me.humos = 1; me.abilityCd = 0; me.killer = null; me.chute = false; this._lastBy = null;
    me.safeUntil = this.time + 2.2;
    this.player.health.reset(true);
    this._equipar(cls);
    const enV = o.vehicle ?? o.m?.vehicle; if (enV) { me.pos.copy(enV.pos); this.enterVehicle(me, enV); this.ctx.events.emit('war:spawned', {}); return true; }
    const p = { x: o.x, z: o.z };
    const key = o.id === 'base' ? me.team : o.id;
    const F = this.flags.filter((f) => f.owner !== me.team).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0] ?? { x: 0, z: 0 };
    if (o.m) this._lugarJunto(o.m, p);
    else if (o.salta) this._misCerca(p, 8);
    else if (o.id === 'base') { const B = this.world.map.bases[me.team]; const c = Math.cos(B.yaw), n = Math.sin(B.yaw); p.x = B.x + 4.2 * c + n; p.z = B.z - 4.2 * n + c; if (this.world.nav.blocked(p.x, p.z)) this.world.nav.randomNear(key, B.x, B.z, 8, this.rnd, p); }
    else this.world.nav.randomNear(key, o.x, o.z, this.flagById[o.id]?.r ?? 13, this.rnd, p);
    const yaw = Math.atan2(-(F.x - p.x), -(F.z - p.z));
    this.setPlayerActive(true);
    const y = this.world.floor(p.x, p.z);
    this.player.teleport(_v.set(p.x, y + 1.72, p.z), yaw);
    this.player.movement.pitch = 0;
    me.pos.set(p.x, y, p.z);
    if (o.salta && !this._entrando) { this.player.teleport(_v.set(p.x, y + 48, p.z), yaw); me.pos.y = y + 46; me.chute = true; this.player.movement.pitch = -0.5; me.safeUntil = this.time + 5; this._misCopa(me); this.sound('goma', null, true); }
    this.ctx.events.emit('war:spawned', {});
    return true;
  }

  _playerActions(dt) {
    const me = this.me, input = this.ctx.input;
    this.player.movement.peso = (me.mej?.vel ?? 1) * (this.weapons.current?.vel ?? 1) * (this.sab ? this.manaVel(me) : 1) * this.paso(me); this.weapons.firme = (me.aura === 'punteria' || this.genVa(me.team, 'ojos') ? 0.7 : 1) * this._pulsoArma(me, this.weapons.current?.rasgo ?? armaDe(me.team));
    if (me.chute) {
      const m = this.player.movement;
      if (m.grounded) me.chute = false; else if (m.velocity.y < -7) m.velocity.y = -7;
    }
    // los vehículos son macizos también para vos
    const P = this.player.movement.position;
    for (const v of this.vehicles) {
      if (v.dead > 14 || Math.abs(P.y - v.pos.y) > 2.2) continue;
      const dx = P.x - v.pos.x, dz = P.z - v.pos.z;
      if (dx * dx + dz * dz > (v.kind === 'bestia' ? (v.def.hz + 2.5) ** 2 : 30)) continue;
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
      const ox = v.def.hx + 0.35 - Math.abs(lx), oz = v.def.hz + 0.35 - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) { const k = Math.sign(lx || 1) * ox; P.x += k * c; P.z -= k * s; } else { const k = Math.sign(lz || 1) * oz; P.x += k * s; P.z += k * c; }
    }
    const bio = this.sis[me.team]?.cura ?? 0;
    if (bio >= 2 && this.player.health.value < 100) this.player.heal(dt * (bio === 3 ? 7 : 3.5));
    if (input.enabled === false || input.frozen) return;
    this.near = this.nearVehicle();
    this._ocAux = false; const algo = this.sab ? this._sabJugador(dt) : this.cap ? this._capJugador(dt) : this.mis ? this._misJugador(dt) : false;
    if (algo) this.auxilio = null;
    const otro = algo || this._auxJugador(dt); if (otro) { this.touchUse = false; this.near = null; }
    const oc = !!(this._ocSab || this._ocAux); if (oc !== !!this._ocupado) { this._ocupado = oc; this.weapons.suspended = oc; }
    if (this._ocupado) return;
    if (otro) { this.cercaE = null; this._dronJugador(dt, input); } else if (this._espJugador(dt)) this.near = null;
    if ((input.pressed('KeyE') || this.touchUse) && this.near) { this.touchUse = false; this.enterVehicle(me, this.near); return; }
    this.touchUse = false;
    if ((input.pressed('KeyG') || this.touchNade) && me.nades > 0 && this.time - (this._nadeT ?? -9) > 0.7) {
      this.touchNade = this._tiraH = false; me.nades--; this._nadeT = this.time;
      // la granada sale cuando el brazo pasa adelante; si estaba recargando, sin gesto
      const W = this.weapons, vm = W.viewmodel;
      this._tira = vm && !vm.clipPlaying ? (vm.play('lanzar'), vm.clip?.suelta ?? 0.01) : 0.01;
    }
    if ((input.pressed('KeyH') || this.touchHumo) && me.humos > 0 && this.time - (this._nadeT ?? -9) > 0.7) {
      this.touchHumo = false; me.humos--; this._nadeT = this.time; this._tiraH = true;
      const vm = this.weapons.viewmodel; this._tira = vm && !vm.clipPlaying ? (vm.play('lanzar'), vm.clip?.suelta ?? 0.01) : 0.01;
    }
    this._golpeJugador(dt);
    if (input.pressed('KeyT') || this.touchMuni) { this.touchMuni = false; const M = this.weapons.cambiaMuni(); if (M) this._avisaMuni(M); }
    if (this._tira > 0 && (this._tira -= dt) <= 0) {
      _w.set(0, 0, -1).applyQuaternion(this.ctx.camera.quaternion);
      _v.copy(this.ctx.camera.position).addScaledVector(_w, 0.5);
      _w.y += 0.18; _w.normalize();
      if (this._tiraH) this.launch({ kind: 'granada', pos: _v, dir: _w, speed: 19, dmg: 0, r: 0, team: me.team, owner: me, grav: 14, fuse: 1.8, humo: 7, inherit: this.player.movement.velocity }); else this._tiraEquipo(_v, _w);
      this._tiraH = false;
      this.weapons.viewmodel?.recPos && this.player.addKick?.(-0.02, 0.01, 0);
    }
    if ((input.pressed('KeyQ') || this.touchAbility) && me.abilityCd <= 0) { this.touchAbility = false; this._ability(); }
  }

  _ability() {
    const me = this.me, C = CLASSES[me.cls];
    if (me.cls === 'asalto') { if (this.player.health.value >= 100) return this.note('Ya estás entero', ''); this.player.heal(60); this._sanaArma(me); this.note(C.ability, '+60 vida'); }
    else if (me.cls === 'antitanque') {
      let b = null, bd = 9;
      for (const v of this.vehicles) { const d = v.pos.distanceTo(me.pos); if (v.alive && (v.team === me.team || (v.def.fija && !v.driver)) && (v.hp < v.def.hp || v.averiado) && d < bd) { bd = d; b = v; } }
      if (!b) return this.note('No hay vehículo dañado cerca', '');
      b.soplete(); me.score += 50; this.note('Vehículo reparado', '+50', b.name);
    } else if (me.cls === 'apoyo') this._crate(me);
    else {
      _w.set(0, 0, -1).applyQuaternion(this.ctx.camera.quaternion);
      let n = 0;
      for (const s of this.soldiers) {
        if (!s.alive || s.team === me.team) continue;
        _d.copy(s.pos).sub(this.ctx.camera.position); _d.y += 1.2;
        const d = _d.length();
        if (d < 220 && _d.dot(_w) / d > 0.86 && this.phys.lineOfSight(this.ctx.camera.position, _v.copy(s.pos).setY(s.pos.y + 1.4), this.phys.MASK.WORLD)) { s.spotted = this.time + 9; n++; }
      }
      if (!n) { me.abilityCd = 3; return this.note('Nadie a la vista', ''); }
      me.score += n * 15; this.note(n === 1 ? 'Un enemigo marcado' : n + ' enemigos marcados', '+' + n * 15);
    }
    me.abilityCd = me.abilityMax = C.cd * (me.mej?.cd ?? 1);
  }

  _crate(s) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.5).translate(0, 0.23, 0), this.world.mat(FACCIONES[s.team].caja[0]));
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.1).translate(0, 0.3, 0), this.world.mat(FACCIONES[s.team].caja[1]));
    g.add(b, c);
    const x = s.pos.x - Math.sin(s.yaw) * 1.3, z = s.pos.z - Math.cos(s.yaw) * 1.3;
    g.position.set(x, this.world.floor(x, z), z); g.rotation.y = s.yaw;
    this.group.add(g);
    this.crates.push({ mesh: g, pos: g.position, team: s.team, t: 25, tick: 0 });
    if (s.isPlayer) this.note('Caja desplegada', '');
  }

  _crates(dt) {
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      c.t -= dt; c.tick -= dt;
      if (c.t <= 0) { c.mesh.removeFromParent(); this.crates.splice(i, 1); continue; }
      if (c.tick > 0) continue;
      c.tick = 1;
      for (const s of this.soldiers) if (s.alive && !s.vehicle && s.team === c.team && s.pos.distanceTo(c.pos) < 6) {
        if (s.isPlayer) { this.player.heal(16); for (const w of this.weapons.states.values()) if (!w.def.especial) w.reserve = Math.min(w.def.reserve, w.reserve + Math.ceil(w.def.magSize * 0.34)); if (c.t % 8 < 1.01) { s.nades = Math.min(s.nadesMax ?? 2, s.nades + 1); s.humos = 1; } }
        else s.hp = Math.min(100, s.hp + 16);
      }
    }
  }

  _deathCam(dt) {
    const me = this.me, cam = this.ctx.camera;
    me.deadT = (me.deadT ?? 99) + dt; me.respawnT = Math.max(0, (me.respawnT ?? 0) - dt);
    if (this.freeCam) return;
    if (this._dead && me.deadT < 3.2) {
      const k = me.killer?.alive ? me.killer : null, t = clamp01(me.deadT / 1.2);
      cam.position.copy(this._dead.p); cam.position.y += t * 1.6;
      let yaw = this._dead.yaw, pitch = -0.35 * t;
      if (k) { _d.copy(k.pos).sub(cam.position); _d.y += 1.2; yaw = this._dead.yaw + angDiff(Math.atan2(-_d.x, -_d.z), this._dead.yaw) * clamp01(me.deadT * 1.4 - 0.3); pitch = lerp(pitch, Math.atan2(_d.y, Math.hypot(_d.x, _d.z)), clamp01(me.deadT * 1.4 - 0.3)); }
      cam.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0.25 * (1 - t), 'YXZ'));
      this._setFov(this.ctx.config.fov * (k ? lerp(1, 0.62, t) : 1));
      return;
    }
    this.flyover(dt);
  }

  _setFov(f) { const c = this.ctx.camera; if (Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix(); } }

  /** Vuelo lento sobre el frente: menú, despliegue y final. */
  flyover(dt) {
    const cam = this.ctx.camera, M = this.world.map;
    if (M.tomas) return this._tomas(dt); if (this.cap) return this._vueloCap(dt);
    this._fo = (this._fo ?? 0.6) + dt * 0.022;
    const a = this._fo * Math.PI, R = M.half * 0.6;
    const x = Math.cos(a) * R, z = Math.sin(a) * R * 0.62;
    const y = Math.max(this.world.height(x, z), M.sea ?? 0) + 27;
    cam.position.x = x; cam.position.z = z;
    cam.position.y = this._foy == null || Math.abs(this._foy - y) > 40 ? (this._foy = y) : (this._foy = damp(this._foy, y, 0.7, dt));
    cam.lookAt(-x * 0.15, 4, -z * 0.15 - 10);
    this._setFov(62);
  }

  /* ============================================================= motores */

  _engines(dt) {
    const A = this.audio, ac = A.actx, master = A.mixer?.buses?.foley;
    if (!A.running || !ac) return;
    if (this._engAc !== ac) { this._engAc = ac; this._eng = this._engOut = null; }      // el audio se armó de nuevo
    this._eng ??= [0, 1, 2].map(() => null);
    const near = (this.extraMotor ? [...this.vehicles, ...this.extraMotor] : this.vehicles).filter((v) => v.alive && v.driver && !v.def.fija).map((v) => [v === this.me.vehicle || v.mio ? -1 : v.pos.distanceTo(this.ctx.camera.position), v]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < 3; i++) {
      let e = this._eng[i];
      if (!e) {
        const out = this._engOut ?? (this._engOut = (() => { const g = ac.createGain(); g.gain.value = 0.5; g.connect(master?.input ?? ac.destination); return g; })());
        const len = ac.sampleRate * 1.5, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
        const n = ac.createBufferSource(); n.buffer = buf; n.loop = true;
        const nf = aBloques(ac.createBiquadFilter(), 'frequency', 'Q'); nf.type = 'bandpass'; const ng = ac.createGain();
        const o1 = aBloques(ac.createOscillator(), 'frequency'); o1.type = 'sawtooth'; const o2 = aBloques(ac.createOscillator(), 'frequency'); o2.type = 'square';
        const lf = aBloques(ac.createBiquadFilter(), 'frequency'); lf.type = 'lowpass'; const og = ac.createGain(), g = ac.createGain(), pan = aBloques(ac.createStereoPanner(), 'pan');
        g.gain.value = 0;
        n.connect(nf).connect(ng).connect(g); o1.connect(lf); o2.connect(lf); lf.connect(og).connect(g); g.connect(pan).connect(out);
        n.start(); o1.start(); o2.start();
        e = this._eng[i] = { nf, ng, o1, o2, lf, og, g, pan };
      }
      const q = near[i], T = ac.currentTime + 0.08;
      if (!q || q[0] > (q[1].def.avion ? 330 : 130) || this.paused) { e.g.gain.linearRampToValueAtTime(0, T); continue; }
      const v = q[1], d = Math.max(0, q[0]), sp = clamp01(Math.abs(v.speed) / v.def.speed), av = v.def.avion, helice = av && FACCIONES[v.bando].helice;
      // lo que viene suena más agudo que lo que se va
      const dop = q[0] < 0 ? 1 : clamp(343 / (343 + _v.copy(v.pos).sub(this.ctx.camera.position).normalize().dot(v.vel)), 0.8, 1.25);
      const vol = (q[0] < 0 ? 0.5 : 0.75 / (1 + d * 0.09)) * (av ? (q[0] < 0 ? 0.95 : 2.6 / (1 + d * 0.012)) : v.def.fly ? 1.1 : 1);
      const f = dop * (av ? (helice ? 66 + (v.gas ?? 0) * 40 : 150 + (v.gas ?? 0) * 90) * (0.3 + 0.7 * (v.rpm ?? 1)) : v.def.fly ? 74 + sp * 26 : v.pesado ? (v.kind === 'bestia' ? 26 : 34) + sp * 30 : 52 + sp * 78);
      if (!Number.isFinite(f + vol)) continue;             // un número roto no puede cortar el cuadro
      e.o1.frequency.linearRampToValueAtTime(f, T); e.o2.frequency.linearRampToValueAtTime(f * FACCIONES[v.bando].armonico, T);
      e.lf.frequency.linearRampToValueAtTime(helice ? 900 + sp * 500 : 220 + sp * 700, T); e.og.gain.linearRampToValueAtTime(helice ? 0.34 : av ? 0.05 : v.def.fly ? 0.12 : 0.24, T);
      e.nf.frequency.linearRampToValueAtTime(av ? dop * (helice ? 520 : 760 + (v.gas ?? 0) * 900) : v.def.fly ? 420 + sp * 300 : 160 + sp * 260, T); e.nf.Q.value = 0.7; e.ng.gain.linearRampToValueAtTime(helice ? 0.4 : av ? 1.5 : v.def.fly ? 0.8 : 0.35, T);
      e.g.gain.linearRampToValueAtTime(vol, T);
      _v.copy(v.pos).sub(this.ctx.camera.position).applyQuaternion(_q.copy(this.ctx.camera.quaternion).invert());
      e.pan.pan.linearRampToValueAtTime(q[0] < 0 ? 0 : clamp(_v.x / (Math.abs(_v.x) + Math.abs(_v.z) + 1), -0.8, 0.8), T);
    }
  }

  dispose() { this.stop(); this.group.removeFromParent(); }
}

Object.assign(WarSystem.prototype, COMANDANTE, EFECTOS, IMPACTOS, MUNICION, RASGOS, SABOTAJE, MANIAS, TOMA, CAUDILLOS, GENERALATO, ESCUADRON, EQUIPAMIENTO, ESPECIALES, MISION, ENTRADAS, PERSECUCION, { TRANSPORTE, _fv: new THREE.Vector3(), _fw: new THREE.Vector3(), _fp: new THREE.Vector3() });
for (const M of [MANDO, BESTIARIO]) Object.defineProperties(WarSystem.prototype, Object.getOwnPropertyDescriptors(M));
