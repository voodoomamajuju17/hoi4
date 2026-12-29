import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, TILE } from './ayuda.js';
import { FORMAS } from './formas/index.js';
import { FACCIONES, other } from '../facciones/index.js';

/**
 * DRONES — un compañero que vuela solo y hace una de tres cosas para el que lo lleva:
 *   explorar  va adelante y marca a los enemigos que ve
 *   atacar    busca al que tengas en la mira (o al más cercano) y le tira
 *   cuidar    da vueltas alrededor tuyo, baja granadas y cohetes en el aire y le tira al que te tira
 * Con V se cambia de tarea; dejándola apretada y soltando se lo manda a un punto o contra un enemigo. Se lo puede bajar a tiros. Cada facción tiene el suyo.
 */
export const TAREAS = ['explorar', 'atacar', 'cuidar'];
export const TAREA = { explorar: { n: 'Explorar', d: 'va adelante y marca enemigos' }, atacar: { n: 'Atacar', d: 'le tira al que apuntes' }, cuidar: { n: 'Cuidar', d: 'te sigue, baja granadas y te cubre' } };

/* Zumbidos: ver bucles.js */
const ROTOR = (f, g = 0.05) => ({ osc: [{ t: 'sawtooth', f, g }, { t: 'sawtooth', f: f * 1.014, g }, { t: 'square', f: f * 2.03, g: g * 0.25 }], lp: f * 7, ruido: { tipo: 'bandpass', f: f * 9, q: 0.8, g: 0.06 }, am: { f: 13, k: 0.18 } });
const INSECTO = { osc: [{ t: 'sawtooth', f: 92, g: 0.08 }, { t: 'sawtooth', f: 96, g: 0.07 }], lp: 900, am: { f: 21, k: 0.4 } };
const PAJARO = { ruido: { tipo: 'bandpass', f: 520, q: 0.6, g: 0.09 }, am: { f: 2.6, k: 0.9 } };

/**
 * n nombre · d en qué se distingue · hp vida · vel m/s · ve metros a los que descubre · alto a cuántos metros vuela · dano por bala · eje de la hélice.
 * ala: { f: aleteos por segundo, a: amplitud, q: cuánto del tiempo planea }
 */
export const DRONES = {
  EFE: { n: 'Torito', d: 'Se cura solo si pasan unos segundos sin que le peguen: hay que bajarlo de una vez.', hp: 105, vel: 11, ve: 38, alto: 5, dano: 9, cura: 9, bambolea: 1, ala: { f: 0.35, a: 0.12 }, velo: { f: 27, a: 0.75 }, son: INSECTO },
  ASC: { n: 'Relé', d: 'Son tres: hay que bajarlos de a uno, y mientras quede uno sigue trabajando.', hp: 150, vel: 12, ve: 38, alto: 6, dano: 9, tres: true, recto: true, son: ROTOR(310, 0.035) },
  NRE: { n: 'Umbo', ojo0: -0.44, d: 'De frente ataja balas: cuidando, se para entre vos y el que te tira. El más lento.', hp: 130, vel: 7.5, ve: 32, alto: 3.2, dano: 9, escudo: true, son: ROTOR(74, 0.08) },
  FCU: { n: 'Cadete', d: 'El más rápido, y el que tira más seguido. Si le pegás, dura poco.', hp: 72, vel: 18, ve: 38, alto: 5.5, dano: 7, cad: 1.6, inclina: 1.9, son: ROTOR(240, 0.045) },
  NAS: { n: 'Cóndor de montaña', d: 'Vuela alto y no hace ruido: descubre enemigos mucho más lejos.', hp: 90, vel: 12, ve: 60, alto: 15, dano: 9, ave: true, callado: 0.5, ala: { f: 0.8, a: 0.16, q: 0.75 }, son: null },
  SHD: { n: 'Tongxin', d: 'Lo que marca queda marcado mucho más tiempo, y lo sabe todo el bando.', hp: 110, vel: 9.5, ve: 46, alto: 7, dano: 8, dura: 5, recto: true, son: ROTOR(128, 0.06) },
  HSN: { n: 'Pardela', d: 'Nunca se queda quieta: cuesta pegarle. Cada tanto te trae munición.', hp: 85, vel: 16, ve: 40, alto: 7, dano: 9, ave: true, gira: 7, trae: 22, ala: { f: 1.1, a: 0.12, q: 0.8 }, son: PAJARO },
  APF: { n: 'Ndege', d: 'Hay más en la aldea: si lo bajan, al rato llega otro.', hp: 85, vel: 14, ve: 38, alto: 6, dano: 9, ave: true, gira: 6, vuelve: 14, eje: 'z', son: ROTOR(158, 0.06) },
  ZJP: { n: 'Orizuru', d: 'Arregla: suelda de a poco cualquier vehículo del bando que tenga cerca.', hp: 95, vel: 11.5, ve: 36, alto: 4.5, dano: 9, suelda: 13, ala: { f: 2.2, a: 0.5, q: 0.35 }, son: { ruido: { tipo: 'bandpass', f: 2600, q: 1.4, g: 0.05 }, am: { f: 4.4, k: 0.95 } } },
  ZAL: { n: 'Frailecillo', d: 'Madera, latón y cuerda: aguanta mucho y no lo apagan los pulsos. Lento, y se lo oye venir.', hp: 170, vel: 8, ve: 34, alto: 5, dano: 10, cuerda: true, bambolea: 1.3, ruidoso: 1.35, eje: 'z', ala: { f: 1.6, a: 0.25 }, son: { osc: [{ t: 'square', f: 46, g: 0.09 }], lp: 420, ruido: { tipo: 'highpass', f: 3800, q: 0.4, g: 0.05 }, am: { f: 9, k: 0.95, t: 'square' } } },
  ZAN: { n: 'El Ventilador', d: 'Un motor de aspiradora y un ventilador de techo: aguanta el doble que los otros.', hp: 210, vel: 9, ve: 34, alto: 5, dano: 9, bambolea: 1.8, humea: true, ruidoso: 1.25, son: { ruido: { tipo: 'bandpass', f: 780, q: 1.1, g: 0.2 }, osc: [{ t: 'sawtooth', f: 118, g: 0.06 }], lp: 800, am: { f: 7.5, k: 0.5 } } },
  ZWB: { n: 'Carapanã', d: 'El más callado: el enemigo recién lo descubre cuando lo tiene encima. Pica con veneno.', hp: 80, vel: 13, ve: 34, alto: 3.4, dano: 6, callado: 0.28, veneno: true, bambolea: 0.8, nervio: true, son: { osc: [{ t: 'triangle', f: 640, g: 0.03 }, { t: 'triangle', f: 655, g: 0.03 }], lp: 1600, am: { f: 6, k: 0.6 } } },
  ZWE: { n: 'Igrushka', d: 'No tira tiros: se le pone arriba al enemigo y le suelta una granada. Tarda en cargar otra.', hp: 75, vel: 12.5, ve: 34, alto: 6.5, dano: 0, granada: 8.5, bambolea: 1.2, nervio: true, son: ROTOR(270, 0.05) },
  ZWM: { n: 'Sacre', d: 'Un halcón: gira muy alto y se tira en picada sobre el que marca.', hp: 90, vel: 15, ve: 52, alto: 13, dano: 0, pica: 42, ave: true, gira: 8, callado: 0.7, ala: { f: 1.4, a: 0.3, q: 0.7 }, son: PAJARO },
  ZWI: { n: 'Nazar', d: 'El que mejor cuida: los enemigos que lo ven le tiran primero a él.', hp: 175, vel: 9, ve: 34, alto: 4, dano: 10, llama: 0.45, son: { ...ROTOR(150, 0.05), am: { f: 5, k: 0.35 } } },
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), ABAJO = new THREE.Vector3(0, -1, 0), ARRIBA = new THREE.Vector3(0, 1, 0);
const r1 = () => (Math.random() - 0.5) * 2;
const TRIO = [[0, 0, -0.62], [0.54, 0, 0.31], [-0.54, 0, 0.31]];
const _luz = {}, _esf = new THREE.SphereGeometry(1, 8, 6);

export class Dron {
  constructor(w, dueno, fac, pos) {
    this.w = w; this.dueno = dueno; this.team = dueno.team; this.fac = fac; this.R = DRONES[fac]; this.F = FORMAS[fac].dron; this.name = this.R.n; this.id = 'dron' + ++w._espN;
    this.isVehicle = this.viva = this.torreta = this.dron = true; this.pesado = false; this.kind = 'dron'; this.def = { armor: { bullet: 1, cannon: 3 }, fija: false, hz: 0.45, hx: 0.45, eye: 0 };
    this.c = new THREE.Vector3().copy(pos); this.c.y += 0.9; this.pos = this.c.clone().setY(this.c.y - 1.3); this.vel = new THREE.Vector3(); this.yaw = dueno.yaw; this.incX = this.incZ = 0; this.speed = 0; this.crouched = false; this.spotted = 0;
    this.max = this.R.hp; this.hp = this.max; this.alive = true; this.t = 0; this.golpeT = -9; this.sube = 0; this.techo = 30; this.suelo = pos.y; this.sensor = 0; this.mira = 0; this.giro = w.rnd() * 6.283; this.cd = 1; this.raf = 0; this.T = null; this.marcados = new Map(); this.huella = []; this.meta = this.c.clone(); this.listo = 0;
    this.modo = dueno.isPlayer ? (w._dronModo ?? 'explorar') : 'explorar'; this.orden = null; this.solo = 0; this.traeT = this.R.trae ?? 0; this.vivos = this.R.tres ? 3 : 1;
    const P = w.phys, r = this.R.tres ? 0.62 : this.R.escudo ? 0.5 : 0.42; this.radio = r;
    this.collider = P.addCollider({ shape: 'sphere', layer: this.team === w.me.team ? P.LAYER.PLAYER : P.LAYER.ACTOR, surface: 'metal', owner: this, part: 'hull', radius: r }); this.collider.setSphere(this.c.x, this.c.y, this.c.z, r);
    if (!w._silent) this._cuerpo();
  }
  get turretYaw() { return this.yaw; }
  ocupantes() { return []; }
  expone() { return 1; }
  _cuerpo() {
    const w = this.w, g = (this.g = new THREE.Group()); g.rotation.order = 'YXZ'; this.objs = [];
    for (let i = 0; i < this.vivos; i++) { const o = w._espObjeto(this.fac, 'dron'); if (this.vivos > 1) o.position.fromArray(TRIO[i]); o.userData.detalle(0); g.add(o); this.objs.push(o); }
    const F = FACCIONES[this.team], m = (_luz[this.team] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(F.hex).multiplyScalar(3.2), toneMapped: false })); this.luces = [];
    for (const o of this.objs) for (const p of this.F.luz ?? []) { const l = new THREE.Mesh(_esf, m); l.scale.setScalar(0.011); l.position.fromArray(p); l.userData.owNoShadow = l.userData.owNoPrepass = true; o.add(l); this.luces.push(l); }
    g.position.copy(this.c); w.group.add(g);
  }

  /* ---------------------------------------------------------- lastimarlo */
  golpear(k, tipo, by, dir) {
    if (!this.alive || !(k > 0)) return null;
    if (this.R.escudo && dir) { const f = dir.x * -Math.sin(this.yaw) + dir.z * -Math.cos(this.yaw); if (f < -0.35) { this.damage(k * 0.16, by); if (this.w.seMira(this.c, 70)) for (let i = 0; i < 4; i++) this.w.destello(this.c, { vel: _w.set(-dir.x * 5 + r1() * 3, 1 + r1() * 2, -dir.z * 5 + r1() * 3), s: 0.05, k: 24, vida: 0.22, cae: 9, c: [1, 0.8, 0.45], estira: 0.05 }); return { r: 'rebota', zona: 'frente', dano: k * 0.16, que: null }; } }
    this.damage(k, by); return { r: 'entra', zona: 'costado', dano: k, que: null };
  }
  damage(k, by) {
    if (!this.alive || !(k > 0) || (by && by.team === this.team)) return; const w = this.w; this.hp -= k; this.golpeT = w.time; if (by) this.ultimo = by;
    if (this.R.tres) { const n = Math.max(0, Math.ceil((this.hp / this.max) * 3)); while (this.vivos > n && this.vivos > 0) { this.vivos--; const o = this.objs?.[this.vivos]; if (o && this.vivos > 0) { o.getWorldPosition(_v); w._caeRoto(o, _v, this.vel, 0.6); } } }
    if (this.hp <= 0) this._rompe(by);
  }
  /** Un pulso eléctrico: se queda tonto un rato (al de cuerda no le hace nada). */
  apaga(s) { if (!this.R.cuerda && this.alive) this.tonto = Math.max(this.tonto ?? 0, this.w.time + s); }
  _rompe(by) {
    const w = this.w, o = this.dueno; this.alive = false; this.collider.enabled = false; if (by) { by.score += 60; if (by.isPlayer) w.note('Dron enemigo derribado', '+60'); }
    if (this.g) { const ob = this.objs[0]; this.g.updateMatrixWorld(true); w._caeRoto(ob, this.c, this.vel, 1); }
    w.ctx.events.emit('war:dron', { tipo: 'roto', d: this, by }); if (o.suDron === this && this.R.vuelve && o.team === this.team && (this.reemplazos ?? 2) > 0) { const n = (this.reemplazos ?? 2) - 1; (w._dronVuelven ??= []).push({ t: this.R.vuelve, o, fac: this.fac, n, modo: this.modo }); }
    this.quita();
  }
  quita() {
    if (this._fuera) return; this._fuera = true; this.alive = false; this.w.phys.removeCollider(this.collider); if (this.g) { this.g.removeFromParent(); this.g = null; } const L = this.w.drones, i = L.indexOf(this); if (i >= 0) L.splice(i, 1); if (this.dueno.suDron === this) this.dueno.suDron = null;
  }
  huerfano() { if (this.alive) { this.solo = this.dueno.isPlayer ? 40 : 28; this.orden = null; } }

  /* --------------------------------------------------------------- cerebro */
  paso(dt, animate) {
    if (!this.alive) return; const w = this.w, R = this.R, o = this.dueno, c = this.c; this.t += dt; this.cd -= dt; this.listo -= dt;
    if (o.team !== this.team) { this.quita(); return; }
    // sin dueño a la vista espera donde está; si no vuelve, se cae solo
    const V = o.vehicle, sigue = o.alive && !(V && V.def.avion); if (sigue) { if (this.solo) this.solo = 0; } else { if (!this.solo) this.solo = 45; this.solo -= dt; if (this.solo <= 0 && !V) { this._rompe(null); return; } this.solo = Math.max(this.solo, 0.01); }
    if (R.cura && this.hp < this.max && w.time - this.golpeT > 4) this.hp = Math.min(this.max, this.hp + R.cura * dt);
    const tonto = w.time < (this.tonto ?? 0); if (tonto) { this.vel.multiplyScalar(Math.exp(-2.5 * dt)); this.vel.y = Math.max(-2.2, this.vel.y - 5 * dt); if (c.y < this.suelo + 0.7) this.vel.y = 0; }
    else {
      if ((this.sensor -= dt) <= 0) { this.sensor = 0.22 + w.rnd() * 0.06; this._mide(); this._huella(o); this._ve(); if (!o.isPlayer) this._decide(); this._elige(); }
      if (sigue) this._quiere(dt, o); this._vuela(dt); if (sigue || this.T) this._pelea(dt); this._oficio(dt, o);
    }
    this._mueve(dt); this.pos.set(c.x, c.y - 1.3, c.z); this.collider.setSphere(c.x, c.y, c.z, this.radio); if (animate && this.g) this._anima(dt, tonto);
  }
  /** Piso, techo y pared de adelante. */
  _mide() {
    const P = this.w.phys, m = P.MASK.WORLD, c = this.c, dentro = this.w.world.map.interior; let h = P.raycast(c, ABAJO, 40, m); this.suelo = h.hit ? h.point.y : this.w.world.floor(c.x, c.z); const sea = this.w.world.map.sea; if (sea != null) this.suelo = Math.max(this.suelo, sea);
    h = P.raycast(c, ARRIBA, dentro ? 14 : 24, m); this.techo = h.hit ? h.point.y : this.suelo + 60;
    _d.copy(this.meta).sub(c); _d.y = 0; const l = _d.length(); this.tapado = false;
    if (l > 1) { _d.multiplyScalar(1 / l); h = P.raycast(c, _d, Math.min(l, 5 + this.speed * 0.5), m); if (h.hit) this.tapado = true; }
  }
  /** Por dónde pasó el dueño: el camino de vuelta cuando hay paredes. */
  _huella(o) { const H = this.huella, u = H[H.length - 1], y = o.pos.y + 1.7; if (!u || Math.hypot(u.x - o.pos.x, u.z - o.pos.z) > 1.4 || Math.abs(u.y - y) > 1) { H.push(new THREE.Vector3(o.pos.x, y, o.pos.z)); if (H.length > 70) H.shift(); } }

  /** Marca a los enemigos que alcanza a ver. */
  _ve() {
    const w = this.w; if ((this.veT = (this.veT ?? 0) - 1) > 0) return; this.veT = 2; if (w.genVa?.(other(this.team), 'apagon')) return;
    const r = this.R.ve * (this.modo === 'explorar' ? 1 : 0.7) * (0.55 + 0.45 * (w.world.sight ?? 1)), dura = 1.3 + (this.R.dura ?? 0), P = w.phys, m = P.MASK.WORLD; let n = 0;
    const mira = (t, y) => {
      if (Math.hypot(t.pos.x - this.c.x, t.pos.z - this.c.z) > r) return; _b.copy(t.pos).setY(t.pos.y + y); const col = t.collider, en = col?.enabled; if (col) col.enabled = false; const ok = P.lineOfSight(this.c, _b, m) && !w.tapaHumo(this.c, _b); if (col) col.enabled = en; if (!ok) return;
      const antes = (t.spotted ?? 0) > w.time; t.spotted = Math.max(t.spotted ?? 0, w.time + dura); n++;
      if (!antes && w.time - (this.marcados.get(t) ?? -99) > 14) { this.marcados.set(t, w.time); this.dueno.score += 5; if (this.dueno.isPlayer) w.ctx.events.emit('war:dron', { tipo: 'marca', d: this, t }); }
    };
    for (const s of w.soldiers) if (s.alive && s.team !== this.team && !(s.vehicle && !s.vehicle.def.fija) && !(s.isPlayer && w.time < s.safeUntil)) mira(s, s.crouched ? 0.8 : 1.3);
    for (const v of w.vehicles) if (v.alive && v.team !== this.team && !v.def.fija && v.viva) mira(v, 1.3);
    this.nMarca = n;
  }
  /** Los bots cambian de tarea según lo que esté pasando. */
  _decide() {
    if ((this.decT = (this.decT ?? 0) - 1) > 0) return; this.decT = 7; const o = this.dueno, cerca = this.nMarca > 0 && this.c.distanceTo(o.pos) < 40, pelea = (o.target && o.lostT < 5) || cerca, cls = o.cls;
    if (this.R.dano || this.R.granada || this.R.pica) this.modo = o.hp < 45 ? 'cuidar' : pelea ? (cls === 'apoyo' || this.R.escudo || this.R.llama ? 'cuidar' : cls === 'tirador' && !cerca ? 'explorar' : 'atacar') : 'explorar';
  }
  /** A quién le tira. */
  _elige() {
    const w = this.w, o = this.dueno, O = this.orden; if (O && (w.time > O.hasta || (O.t && !O.t.alive))) this.orden = null;
    const vale = (t, r) => t?.alive && t.team !== this.team && !(t.vehicle && !t.vehicle.def.fija) && !(t.isPlayer && w.time < t.safeUntil) && this.c.distanceToSquared(t.pos) < r * r && w.seVen(this.c, w.medio(t, _b), true);
    this.va = null; if (O?.t) { this.T = vale(O.t, 45) ? O.t : null; if (!this.T && O.t.alive) this.va = O.t; return; }
    if (this.modo === 'explorar' && !this.R.pica) { this.T = null; return; }
    const cuida = this.modo === 'cuidar', r = cuida ? 24 : 34, A = o.isPlayer ? w._dronMirado : o.target; let b = null, bd = 1e9;
    if (!cuida && A && vale(A, 45)) { this.T = A; return; } if (!cuida && A?.alive && A.team !== this.team && !A.isVehicle && this.modo === 'atacar') this.va = A; if (this.modo === 'explorar') { this.T = null; return; }
    for (const s of w.soldiers) {
      if (!s.alive || s.team === this.team) continue; let d = Math.hypot(s.pos.x - o.pos.x, s.pos.z - o.pos.z); if (d > r + 8) continue; if (s === this.T) d *= 0.75; if (s.target === o || s === w.atacante(o)) d *= cuida ? 0.35 : 0.7; if (d >= bd || !vale(s, r + 6)) continue; b = s; bd = d;
    }
    for (const q of w.drones) if (q.alive && q.team !== this.team && !q.senuelo) { const d = q.c.distanceTo(o.pos) * 1.15; if (d < bd && d < r && w.seVen(this.c, q.c)) { b = q; bd = d; } }
    this.T = b;
  }
  /** Dónde quiere estar. */
  _quiere(dt, o) {
    const w = this.w, R = this.R, O = this.orden, M = this.meta, dentro = w.world.map.interior, y0 = o.vehicle ? o.vehicle.pos.y + 2 : o.pos.y; this.giro += dt * (R.ave ? 0.95 : 0.8);
    const fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw); let alto = dentro ? Math.min(2.7, R.alto) : R.alto, vuelta = R.gira ?? (R.ave ? 6 : 0), T = this.T ?? this.va;
    if (O?.p && !O.t) { M.copy(O.p); const l = this.modo === 'cuidar' ? 2 : 4; if (!vuelta) { M.x += Math.cos(this.giro) * l; M.z += Math.sin(this.giro) * l; } }
    else if (T && (this.modo === 'atacar' || O?.t)) {
      const d = R.granada && this.listo <= 0 ? 0 : 9; w.medio(T, _v); if (R.granada && !d && T.vel) { _v.x += T.vel.x * 0.85; _v.z += T.vel.z * 0.85; } _d.copy(this.c).sub(_v); _d.y = 0; const l = _d.length() || 1; M.copy(_v); if (d) { const a = Math.atan2(_d.z, _d.x) + 0.25 * Math.sin(this.giro * 1.3); M.x += Math.cos(a) * d; M.z += Math.sin(a) * d; } alto = dentro ? alto : R.granada && this.listo <= 0 ? 6.5 : Math.min(alto, 6); if (!R.ave) vuelta = 0; else if (d) vuelta = 5;
      // no se va a perseguir a nadie lejos del dueño, salvo orden
      const lx = M.x - o.pos.x, lz = M.z - o.pos.z, ld = Math.hypot(lx, lz); if (!O?.t && ld > 42) { M.x = o.pos.x + (lx / ld) * 42; M.z = o.pos.z + (lz / ld) * 42; } this.lejos = l;
    } else if (this.modo === 'explorar') {
      const m = !o.isPlayer && w.flagById[o.goal]; let dx = fx, dz = fz, l = dentro ? 9 : 27; if (m) { dx = m.x - o.pos.x; dz = m.z - o.pos.z; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; l = Math.min(l, q + 6); }
      const b = Math.sin(this.giro * 0.55) * (dentro ? 1.5 : 11); M.set(o.pos.x + dx * l - dz * b, 0, o.pos.z + dz * l + dx * b);
    } else {
      const u = w.atacante(o) ?? T; if (R.escudo && u?.alive && u.team !== this.team) { const dx = u.pos.x - o.pos.x, dz = u.pos.z - o.pos.z, q = Math.hypot(dx, dz) || 1; M.set(o.pos.x + (dx / q) * 1.9, 0, o.pos.z + (dz / q) * 1.9); alto = 1.45; vuelta = 0; }
      else { const l = R.llama ? 5 : vuelta ? 1 : 2.6, a = R.llama ? Math.atan2(fz, fx) + Math.sin(this.giro) * 0.4 : this.giro; M.set(o.pos.x + Math.cos(a) * l, 0, o.pos.z + Math.sin(a) * l); alto = Math.min(alto, R.ave ? 8 : 3.2); }
    }
    if (vuelta && !dentro) { M.x += Math.cos(this.giro) * vuelta; M.z += Math.sin(this.giro) * vuelta; }
    // con una pared de por medio: afuera sube, adentro vuelve por donde vino el dueño
    if (this.tapado && !dentro) this.sube = Math.min(22, this.sube + dt * 9); else this.sube = Math.max(0, this.sube - dt * 3.5);
    if (dentro && this.tapado) { let k = -1; for (let i = this.huella.length - 1; i >= 0 && k < 0; i -= 2) if (w.phys.lineOfSight(this.c, this.huella[i], w.phys.MASK.WORLD)) k = i; if (k >= 0) M.copy(this.huella[k]); }
    const base = this.modo === 'cuidar' && !O && !R.ave ? Math.max(y0, dentro ? -99 : this.suelo - 1.5) : dentro ? this.suelo : Math.max(this.suelo, w.world.floor(M.x, M.z)); M.y = clamp(base + alto + this.sube + (R.granada || R.pica ? 0 : Math.sin(this.t * 0.9 + this.giro) * 0.3), this.suelo + 0.8, this.techo - 0.7);
  }
  _vuela(dt) {
    const R = this.R; if (this.picada) { this._cae(dt); return; } _d.copy(this.meta).sub(this.c); const l = _d.length(), solo = this.solo > 0; if (solo) _d.set(0, clamp(this.suelo + 3 - this.c.y, -1, 1), 0);
    const lejos = Math.hypot(this.dueno.pos.x - this.c.x, this.dueno.pos.z - this.c.z), vmax = R.vel * (lejos > 45 ? 1.5 : 1) * (R.nervio ? 0.75 + 0.45 * Math.abs(Math.sin(this.t * 1.7)) : 1), v = Math.min(vmax, l * (R.recto ? 2.6 : 1.7)); if (l > 0.01) _d.multiplyScalar((solo ? 1 : v) / (solo ? 1 : l));
    if (R.bambolea) { const k = R.bambolea * 0.5; _d.x += Math.sin(this.t * 2.3 + 1) * k; _d.z += Math.cos(this.t * 1.9) * k; _d.y += Math.sin(this.t * 3.7) * k * 0.6; }
    if (R.recto && l > 1.5) { if (Math.abs(_d.x) > Math.abs(_d.z)) _d.z *= 0.35; else _d.x *= 0.35; }
    const a = R.recto ? 7 : R.ave ? 2.2 : R.inclina ? 5.5 : 3.6; this.vel.lerp(_d, 1 - Math.exp(-a * dt)); this.speed = Math.hypot(this.vel.x, this.vel.z);
    // de frente a lo que mira
    let y = this.yaw; if (this.T && !R.ave) { y = Math.atan2(-(this.T.pos.x - this.c.x), -(this.T.pos.z - this.c.z)); } else if (R.escudo && this.modo === 'cuidar' && this.w.atacante(this.dueno)) { const q = this.w.atacante(this.dueno).pos; y = Math.atan2(-(q.x - this.c.x), -(q.z - this.c.z)); } else if (this.speed > 1.2) y = Math.atan2(-this.vel.x, -this.vel.z); else if (!R.ave) y = this.dueno.yaw;
    const da = clamp(angDiff(y, this.yaw), -1, 1) * Math.min(1, dt * (R.recto ? 9 : 4.5)); this.yaw += da; this.giraV = damp(this.giraV ?? 0, da / Math.max(dt, 1e-3), 5, dt);
  }
  /** Se corre sin meterse en las paredes. */
  _mueve(dt) {
    const c = this.c, P = this.w.phys; const l = this.vel.length(); if (l < 0.02) return; _d.copy(this.vel).multiplyScalar(1 / l); const h = P.raycast(c, _d, l * dt + this.radio * 0.8, P.MASK.WORLD);
    if (h.hit && !(h.actor && h.actor.isVehicle && h.actor.def.fly)) { const n = this.vel.dot(h.normal); if (n < 0) this.vel.addScaledVector(h.normal, -n * 1.15); this.tapado = true;
      const l2 = this.vel.length(); if (l2 > 0.02 && P.raycast(c, _d.copy(this.vel).multiplyScalar(1 / l2), l2 * dt + this.radio * 0.4, P.MASK.WORLD).hit) this.vel.multiplyScalar(0.2 / Math.max(1, l2 * 0.2)); }      // un rincón: frena en vez de colarse por la otra pared
    c.addScaledVector(this.vel, dt);
    const B = this.w.world.map.half; if (B) { c.x = clamp(c.x, -B - 20, B + 20); c.z = clamp(c.z, -B - 20, B + 20); } const y = this.suelo + 0.45; if (c.y < y) { c.y = damp(c.y, y, 10, dt); this.vel.y = Math.max(0, this.vel.y); }
  }

  /* --------------------------------------------------------------- pelear */
  _pelea(dt) {
    const w = this.w, R = this.R, T = this.T, o = this.dueno;
    if (this.modo === 'cuidar') this._ataja();
    if (!T?.alive) { this.mira = 0; return; } if (this.modo === 'explorar' && !this.orden?.t) return;
    if (R.granada) { const tv = T.vel ?? _a.set(0, 0, 0); if (this.listo <= 0 && Math.hypot(T.pos.x + tv.x * 0.85 - this.c.x - this.vel.x * 0.4, T.pos.z + tv.z * 0.85 - this.c.z - this.vel.z * 0.4) < 1.7 && this.c.y > T.pos.y + 1.5) { this.listo = R.granada; w.launch({ kind: 'granada', pos: _v.copy(this.c).setY(this.c.y - 0.35), dir: _w.set(0, -1, 0), speed: 2, dmg: 105, r: 5.5, team: this.team, owner: o, from: this, grav: 14, fuse: 1.15, inherit: this.vel, how: R.n }); } return; }
    if (R.pica) { if (this.listo <= 0 && !this.picada && (!T.isVehicle || T.dron) && this.c.distanceTo(T.pos) < 32) { this.picada = { T, t: 0 }; if (w.seMira(this.c, 60)) w.suena('halcon', this.c, false, { maxDist: 70 }); } return; }
    if ((this.mira += dt) < 0.55 || this.cd > 0) return; const al = T.isVehicle && !T.dron && T.pesado; if (al && !this.orden) return;
    if (this.raf <= 0) this.raf = R.tres ? 6 : 4; this.raf--; const k = R.cad ?? 1; this.cd = this.raf > 0 ? 0.1 / k : (1.15 + w.rnd() * 0.35) / k; w.medio(T, _v); const sk = w.niveles[this.team], e = (o.isPlayer ? 0.02 : 0.014 + sk.sigma * 0.55) * (R.tres ? 1.1 : 1);
    this._boca(_a); _d.copy(_v).sub(_a); const l = _d.length() || 1; _d.multiplyScalar(1 / l); _d.x += r1() * e; _d.y += r1() * e; _d.z += r1() * e; _d.normalize();
    w.bullet({ origin: _a.clone(), dir: _d.clone(), dmg: R.dano * (R.tres ? 0.55 + this.vivos * 0.15 : 1) * (o.isPlayer ? 1 : sk.dmg), range: 55, shooter: o, team: this.team, skip: this, bot: o.isBot ? o : null, pasa: o.isPlayer ? w.player : null, weapon: R.n, tracer: true, rasgo: R.veneno ? VENENO : null });
    if (w.seMira(_a, 90)) { w.suena('dron_tira', _a, false, { level: 0.55, maxDist: 75 }); w.destello(_a, { s: 0.16, s1: 0.02, vida: 0.05, k: 14, c: [1, 0.8, 0.45], tile: TILE.FLASH_CORE }); }
  }
  _boca(out) { const b = this.F.boca, s = Math.sin(this.yaw), c = Math.cos(this.yaw); let x = b[0], z = b[2]; if (this.R.tres) { const q = TRIO[this.raf % Math.max(1, this.vivos)]; x += q[0]; z += q[2]; } return out.set(this.c.x + x * c + z * s, this.c.y + b[1], this.c.z - x * s + z * c); }
  /** Baja en el aire la granada o el cohete que viene para el dueño. */
  _ataja() {
    const w = this.w, o = this.dueno; if (this.listo > 0 || !o.alive) return;
    for (const p of w.projectiles) {
      if (p.team === this.team || p.mudo || p.hecho || p.humo || p.t < 0.12) continue; const d = p.pos.distanceTo(o.pos), dd = p.pos.distanceTo(this.c); if (d > 9 || dd > 11) continue; _v.copy(o.pos).sub(p.pos); if (p.vel.dot(_v) < 0 && p.kind !== 'granada') continue; if (!w.seVen(this.c, p.pos)) continue;
      p.mudo = p.atajada = true; p.fuse = 0; this.listo = this.R.llama || this.R.escudo ? 5 : 7.5; this.atajo = { p: p.pos.clone(), t: 0.14 }; w._boom(p.pos, 1.2, 'granada'); w.suena('dron_tira', this.c, false, { level: 1, maxDist: 80 }); o.score += 25; if (o.isPlayer) w.note(`${this.R.n} bajó ${p.kind === 'granada' ? 'una granada' : 'un cohete'}`, '+25'); break;
    }
  }
  /** Picada del halcón. */
  _cae(dt) {
    const K = this.picada, w = this.w, T = K.T; K.t += dt; if (!T.alive || K.t > 2.6 || T.vehicle) { this.picada = null; this.listo = 3; return; } w.medio(T, _v); _d.copy(_v).sub(this.c); const l = _d.length(); _d.multiplyScalar(1 / (l || 1)); this.vel.lerp(_d.multiplyScalar(27), 1 - Math.exp(-6 * dt)); this.speed = 20; this.yaw = Math.atan2(-this.vel.x, -this.vel.z);
    if (l < 1.3 && w.seVen(this.c, _v)) { w.lastima(this.dueno, T, this.R.pica * (this.dueno.isPlayer ? 1 : w.niveles[this.team].dmg), this.R.n, { punto: this.c }); w.aturde(T, 1.1); this.vel.set(-this.vel.x * 0.25, 9, -this.vel.z * 0.25); this.picada = null; this.listo = 7.5; w.suena('knife', this.c, false, { maxDist: 40 }); }
  }
  /** Lo que hace además. */
  _oficio(dt, o) {
    const w = this.w, R = this.R;
    if (R.trae && o.alive && !o.vehicle && (this.traeT -= dt) < 0) { this.traeT = R.trae; if (o.isPlayer) { if (w._dronTrae(o)) w.note('La Pardela te trajo munición', ''); } else { o.nadeCd = Math.min(o.nadeCd ?? 0, 1); o.rocketCd = Math.min(o.rocketCd ?? 0, 1); o.mag = Math.max(o.mag ?? 0, o.cls === 'apoyo' ? 80 : o.cls === 'tirador' ? 5 : 30); o.reloadT = 0; } }
    if (R.suelda) {
      if ((this.suT = (this.suT ?? 0) - dt) < 0) { this.suT = 0.5; let b = null, bd = 13; for (const v of w.vehicles) if (v.alive && v.team === this.team && v.viva !== false && v.hp < v.def.hp * 0.995 && !(v.def.fly && v.alt > 3)) { const d = v.pos.distanceTo(this.c) - v.def.hz * 0.5; if (d < bd) { bd = d; b = v; } } this.arregla = b; if (b) { if (b !== this._ult) { this._ult = b; w.suena('arregla', b.pos, false, { level: 0.5, maxDist: 40 }); } } else this._ult = null; }
      const v = this.arregla; if (v?.alive) { const g = Math.min(v.def.hp - v.hp, R.suelda * dt); v.hp += g; this.sumaA = (this.sumaA ?? 0) + g; if (this.sumaA > 40) { this.sumaA -= 40; o.score += 8; } }
    }
  }

  /* --------------------------------------------------------------- dibujo */
  _anima(dt, tonto) {
    const w = this.w, R = this.R, g = this.g, cam = w.ctx.camera.position, d2 = this.c.distanceToSquared(cam), t = this.t, s = Math.sin(this.yaw), c = Math.cos(this.yaw); g.position.copy(this.c); g.visible = true;
    const ad = -(this.vel.x * s + this.vel.z * c), la = this.vel.x * c - this.vel.z * s, k = R.recto ? 0.012 : R.ave ? 0.006 : 0.03 * (R.inclina ?? 1); this.incX = damp(this.incX, R.ave ? clamp(this.vel.y * 0.06, -0.9, 0.5) : clamp(-ad * k, -0.55, 0.55), 6, dt); this.incZ = damp(this.incZ, R.ave ? clamp((this.giraV ?? 0) * 0.55, -0.9, 0.9) : clamp(-la * k, -0.55, 0.55), 6, dt);
    const b = R.bambolea ?? 0; g.rotation.set(this.incX + Math.sin(t * 5.1) * 0.05 * b, this.yaw, this.incZ + Math.cos(t * 4.3) * 0.06 * b + (tonto ? Math.sin(t * 19) * 0.3 : 0), 'YXZ'); const l = d2 < 100 ? 0 : d2 < 900 ? 1 : 2;
    if (!tonto) this.fase = (this.fase ?? 0) + dt; const f = this.fase ?? 0;
    for (const o of this.objs) {
      o.userData.detalle(l); const P = o.userData.piezas;
      if (P.helice) P.helice.forEach((h, i) => { const a = f * 52 * (i % 2 ? -1 : 1); if (R.eje === 'z') h.rotation.z = h.userData.r0.z + a; else h.rotation.y = h.userData.r0.y + a; });
      const bate = (L, q, ph) => { if (!L || !q) return; const pl = q.q ? clamp(Math.sin(f * 0.9 + this.giro) * 3 + (q.q > 0.5 ? -1 : 1) + (this.vel.y > 1 ? 3 : 0), 0, 1) : 1, a = Math.sin(f * q.f * 6.283 + ph) * q.a * pl; for (const h of L) h.rotation.z = h.userData.r0.z + (h.scale.x < 0 ? -a : a) - (this.picada ? (h.scale.x < 0 ? -0.7 : 0.7) : 0); };
      bate(P.ala, R.ala, 0); bate(P.velo, R.velo, 0); if (P.ojo) { const T = this.T; for (const h of P.ojo) h.rotation.x = damp(h.rotation.x, T ? clamp(Math.atan2(T.pos.y + 1 - this.c.y, 8), R.ojo0 ?? -1, 0.3) : -0.25 + Math.sin(t * 0.7) * 0.2, 5, dt); }
      if (P.granada) for (const h of P.granada) h.visible = this.listo <= 0;
    }
    const pr = Math.sin(t * (this.T ? 16 : 5)) > 0 && !tonto; for (const q of this.luces) q.visible = pr; const mio = this.team === w.me.team;
    if (R.son && d2 < 45 * 45 && !tonto) w.bucle(this.id, R.son, 0.42 * (R.ruidoso ?? 1), this.c, 0.92 + this.speed * 0.014 + Math.sin(t * 1.3) * 0.02, 45);
    if (R.tres && this.vivos > 1 && d2 < 2500) { const q = []; for (let i = 0; i < this.vivos; i++) q.push(this.objs[i].getWorldPosition(new THREE.Vector3())); for (let i = 0; i < q.length; i++) if (i < q.length - 1 || q.length === 3) w.cinta(this.id + i, q[i], q[(i + 1) % q.length], { ancho: 0.018, color: 0xff3020, brillo: 1.4, k: 0.7 }); }
    if (this.arregla?.alive) { w.medio(this.arregla, _v); w.cinta(this.id + 's', this.c, _v, { ancho: 0.05, color: 0x7fd0ff, quiebra: 0.12, brillo: 1.6 }); if (Math.random() < dt * 22) w.destello(_v, { vel: _w.set(r1() * 2.5, 2 + Math.random() * 2, r1() * 2.5), s: 0.05, k: 22, vida: 0.4, cae: 9, c: [1, 0.75, 0.4], estira: 0.05 }); }
    if (this.atajo) { w.cinta(this.id + 'a', this.c, this.atajo.p, { ancho: 0.05, color: mio ? 0x9fe8ff : 0xffb080, brillo: 2.5 }); if ((this.atajo.t -= dt) <= 0) this.atajo = null; }
    if ((R.humea || this.hp < this.max * 0.35) && d2 < 3600 && Math.random() < dt * 9) w.nube(this.c, { vel: _w.set(r1() * 0.4, 0.5, r1() * 0.4), c: [0.1, 0.1, 0.1], s: 0.14, s1: 0.75, vida: 1.1, alfa: 0.4 });
    if (tonto && Math.random() < dt * 24) w.destello(this.c, { vel: _w.set(r1() * 2, r1() * 2, r1() * 2), s: 0.05, k: 26, vida: 0.16, c: [0.6, 0.8, 1], estira: 0.04 });
  }
}
/** El aguijón del Carapanã: mismo veneno que las armas de la selva (rasgos.js). */
const VENENO = { veneno: { dano: 14, dura: 4 } };

/** Se mezcla con WarSystem junto con ESPECIALES. */
export const DRONERIA = {
  _dronNace(s, fac, pos) { const d = new Dron(this, s, fac, pos); this.drones.push(d); d.vel.y = 4; if (this.seMira(d.c, 60)) for (let i = 0; i < 8; i++) this.nube(d.c, { vel: _w.set(r1() * 2, -1 - Math.random(), r1() * 2), c: [0.55, 0.52, 0.47], s: 0.2, s1: 0.9, vida: 0.7, alfa: 0.25 }); this.ctx.events.emit('war:dron', { tipo: 'nace', d }); return d; },
  /** Los restos de un dron caen girando y revientan contra el piso. */
  _caeRoto(o, p, vel, k) {
    if (!o || this._silent) return; (this._restosD ??= []); o.removeFromParent(); o.position.copy(p); o.visible = true; for (const q of o.children) if (q.geometry === _esf) q.visible = false; this.group.add(o); this._restosD.push({ o, v: vel.clone().add(_w.set(r1() * 2, 2.5, r1() * 2)), g: new THREE.Vector3(r1() * 9, r1() * 9, r1() * 9), t: 0, k, y: null });
    this._boom(p, 1.1 * k, 'granada');
  },
  _dronRestos(dt) {
    const L = this._restosD; if (!L?.length) return;
    for (const r of [...L]) {
      r.t += dt;
      if (r.y == null) { r.v.y -= 13 * dt; r.o.position.addScaledVector(r.v, dt); r.o.rotation.x += r.g.x * dt; r.o.rotation.y += r.g.y * dt; r.o.rotation.z += r.g.z * dt; if (Math.random() < dt * 40) this.nube(r.o.position, { c: [0.08, 0.08, 0.08], s: 0.15, s1: 0.9, vida: 1.2, alfa: 0.5 }); const f = this.world.floor(r.o.position.x, r.o.position.z); if (r.o.position.y < f + 0.12 || r.t > 5) { r.y = f + 0.1; r.o.position.y = r.y; r.t = 0; this.suena('chapa', r.o.position, false, { level: 0.7, maxDist: 50 }); } }
      else if (r.t > 9) { r.o.position.y -= dt * 0.25; if (r.t > 11) { r.o.removeFromParent(); L.splice(L.indexOf(r), 1); } }
    }
  },
  _dronPaso(dt, animate) {
    if (animate) this._dronRestos(dt); const V = this._dronVuelven; if (V?.length) for (const q of [...V]) { if ((q.t -= dt) > 0) continue; if (!q.o.alive || q.o.vehicle || q.o.suDron?.alive) { if (q.t < -40 || q.o.suDron?.alive) V.splice(V.indexOf(q), 1); continue; } V.splice(V.indexOf(q), 1); const d = (q.o.suDron = this._dronNace(q.o, q.fac, q.o.pos)); d.reemplazos = q.n; d.modo = q.modo; if (q.o.isPlayer) this.note('Llegó otro Ndege', ''); }
  },
  /** Un cargador para el arma y una granada. */
  _dronTrae(m) { let ok = false; for (const st of this.weapons.states.values()) if (st.def.reserve && st.reserve < st.def.reserve) { st.reserve = Math.min(st.def.reserve, st.reserve + st.def.magSize); ok = true; } if (m.nades < (m.nadesMax ?? 2)) { m.nades++; ok = true; } return ok; },

  /** El último que lastimó a `s`, si fue hace poco. */
  atacante(s) { const b = s.lastBy; return b?.alive && b.team !== s.team && this.time - (s.lastByT ?? -99) < 6 ? b : null; },

  /** V: cambiar de tarea. V apretada: elegir a dónde (o contra quién) va; al soltar, sale. */
  _dronJugador(dt, I) {
    const m = this.me, d = m.suDron; this._dronMirado = null; if (!d?.alive) { this._dronV = 0; this.dronApunta = null; return; }
    const cam = this.ctx.camera; _d.set(0, 0, -1).applyQuaternion(cam.quaternion);
    if (d.modo === 'atacar' || this._dronV > 0.2) { this._dronMT = (this._dronMT ?? 0) - dt; if (this._dronMT < 0) { this._dronMT = 0.12; const L = this.enCono(cam.position, _d, 70, 5, m.team); this._dronMB = L.sort((a, b) => b.c - a.c)[0]?.t ?? null; } this._dronMirado = this._dronMB; }
    if (I.pressed('KeyV')) this._dronV = 1e-3; else if (this._dronV > 0 && I.held('KeyV')) this._dronV += dt;
    if (this._dronV > 0.26) { const T = this.toca(cam.position, _d, 90, m.team); this.dronApunta = { p: (this._dronP ??= new THREE.Vector3()).copy(T.punto).addScaledVector(T.normal, T.hit ? 0.5 : 0), t: this._dronMirado }; }
    if (this._dronV > 0 && !I.held('KeyV')) {
      if (this._dronV > 0.26 && this.dronApunta) this.dronManda(d, this.dronApunta.t, this.dronApunta.p); else this.dronTarea(d);
      this._dronV = 0; this.dronApunta = null;
    }
  },
  dronTarea(d, modo = null) { d.orden = null; d.modo = modo ?? TAREAS[(TAREAS.indexOf(d.modo) + 1) % 3]; if (d.dueno.isPlayer) { this._dronModo = d.modo; this.audio.ui?.('select', 0.7); this.ctx.events.emit('war:dron', { tipo: 'modo', d }); } },
  dronManda(d, t, p) { d.orden = t ? { t, hasta: this.time + 25 } : { p: p.clone(), hasta: this.time + 35 }; if (d.dueno.isPlayer) { this.audio.ui?.('select', 0.9); this.ctx.events.emit('war:dron', { tipo: 'orden', d, t }); } },
  /** Los drones enemigos que un bot puede ver: [dron, cuánto pesa la distancia]. */
  dronBlancos(bot, from, range, cand) {
    for (const d of this.drones) { if (!d.alive || d.team === bot.team) continue; const l = d.c.distanceTo(from); if (d.senuelo) { if (l < Math.min(range, 75)) cand.push([l * (d.atrae ?? 0.6) * (d === bot.target ? 0.8 : 1), d]); continue; } if (l > Math.min(range, 62) * (d.R.callado ?? 1) && !(d.spotted > this.time)) continue; if (bot.cls === 'antitanque') continue; cand.push([(l * 1.35 + 9) * (d.T === bot ? 0.6 : 1) * (d.R.llama ?? 1) * (d === bot.target ? 0.7 : 1), d]); }
  },
};
