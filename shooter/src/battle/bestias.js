import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { Bot } from './bots.js';
import { caminar } from './tactica.js';
import { clamp, clamp01, damp, angDiff, smooth } from './noise.js';
import { FACCIONES, bandos, other, porBando } from '../facciones/index.js';

/**
 * BESTIAS — la unidad única de cada facción (sus datos, en facciones/bestias.js). Entra una sola vez, con la batalla empezada: cuando a su
 * bando le queda el 65 % de los refuerzos o van tres minutos y medio. Las que se conducen las puede tomar el jugador; la artillería
 * carga sola y tira donde le marquen en el mapa de mando (o donde le parezca, si nadie le dice); las que vuelan van y vienen solas.
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), UNO = new THREE.Vector3(1, 1, 1);
const SE_MANEJA = ['maneja', 'camina'], PIERNAS = /^(root|pelvis|hip|knee|ankle|toes|strut|joint|skirt|knot)/;
export const BESTIA = { aviso: 10, tiempo: 210, queda: 0.65, separa: 25, golpe: 23, clip: 36 };

export class Bestia extends Vehicle {
  constructor(war, team, home) {
    const F = FACCIONES[team].bestia; super(war, team, 'bestia', home, F.def); this.F = F;
    const P = this.P, M = this.rig.M;
    if (P.bocaR && !P.boca) { const [k, x, y, z] = P.bocaR, w = M.mundo[M.idx[k]]; _v.set(x, y, z).sub(w.t).applyQuaternion(_q.copy(w.q).invert()); P.boca = [[k, _v.x, _v.y, _v.z]]; }
  }
  /** El constructor de Vehicle ya lo pone en su lugar: esto tiene que estar antes. */
  _nace() { this.retro = (this.P.retros ?? []).map(() => 0); this._can = 0; this.tajo = -1; this.cdK = 0; this.amp = 0; this.marcha ??= 0; this.apunta = null; this.sube = 0; this.abre = 0; }
  get tipo() { return FACCIONES[this.bando].bestia.tipo; }
  get sola() { return !this.fuera && !SE_MANEJA.includes(this.tipo); }
  repair(a) { super.repair(a * 0.6); }

  /** Distancia de un punto al casco (de un lado, de frente o adentro: 0). */
  lejos(p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw), y = p.y - this.pos.y; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - this.def.hx), Math.max(0, Math.abs(dx * s + dz * c) - this.def.hz), this.def.fly ? Math.max(0, Math.abs(y) - this.def.hy) : Math.max(0, y - this.def.hy * 2)); }

  update(dt) {
    for (let i = 0; i < this.retro.length; i++) this.retro[i] = damp(this.retro[i], 0, 3, dt);
    if (!this.alive || SE_MANEJA.includes(this.tipo)) super.update(dt);
    else {
      this.age += dt; this.recoil = damp(this.recoil, 0, 3, dt);
      if (this.fuera) return;
      if (this.apunta != null) {                       // la artillería gira hacia donde le marcaron
        const D = this.def.turret * dt; if (this.tipo === 'fija' && !this.turret) { this.yaw += clamp(angDiff(this.apunta, this.yaw), -D, D); this.turretYaw = this.yaw; } else this.turretYaw += clamp(angDiff(this.apunta, this.turretYaw), -D, D);
      }
      this.sube = damp(this.sube, this.alza ?? 0, 0.9, dt); this._place(dt);
      if (this.hp < this.def.hp * 0.4 && (this._smoke = (this._smoke ?? 0) - dt) < 0) { this._smoke = 0.12; this.war.smoke(_v.copy(this.pos).setY(this.pos.y + this.def.hy * (this.def.fly ? 0.3 : 1.6)), this.tipo === 'barco' ? 4 : 1.6, this.hp < this.def.hp * 0.2 ? 0.7 : 0.15); }
      return;
    }
    if (!this.alive) return;
    const D = this.def, w = this.war;
    if (D.sana && this.hp < D.hp && w.time - (this.lastHit ?? -99) > 8) this.hp = Math.min(D.hp, this.hp + D.sana * dt);
    if (D.marca && this.driver && (this._mk = (this._mk ?? 0) - dt) < 0) { this._mk = 0.5; for (const s of w.soldiers) if (s.alive && s.team !== this.team && Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z) < D.marca) s.spotted = Math.max(s.spotted ?? 0, w.time + 1.2); }
    if (this.tajo >= 0) { const a = this.tajo; this.tajo += dt * 30; if (a < BESTIA.golpe && this.tajo >= BESTIA.golpe) this._corta(); if (this.tajo > BESTIA.clip) this.tajo = -1; }
  }

  /* ----------------------------------------------------------- moverse */

  _place(dt) {
    if (!this.retro) this._nace();
    if (this.tipo !== 'barco') return super._place(dt);
    // el barco va por el agua: cabecea despacio
    const M = this.war.world.map, t = this.age; this.pos.y = (M.sea ?? 0) + Math.sin(t * 0.5) * 0.25; this.pitch = Math.sin(t * 0.37) * 0.006; this.roll = Math.sin(t * 0.61) * 0.012 - this.retro.reduce((a, b) => a + b, 0) * 0.012 * Math.sin(angDiff(this.turretYaw, this.yaw));
    this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ')); this._animar(dt);
    this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat); this.root.updateMatrixWorld(true);
    this.collider.setMatrix(_m.compose(_v.copy(this.pos).setY(this.pos.y + this.def.hy * 0.8), this.quat, UNO));
  }

  /** Inclina un hueso alrededor del eje de lado del modelo, esté como esté orientado. */
  _inclina(k, a) {
    const M = this.rig.M, i = M.idx[k], h = M.huesos[i], P = M.mundo[h.p].q;
    this.rig.b[k].quaternion.copy(_q2.copy(P).invert()).multiply(_q.setFromAxisAngle(X, a)).multiply(P).multiply(_q2.set(...h.q));
  }

  _animar(dt) {
    const T = this.tipo, P = this.P, B = this.rig.b, F = this.war.vfactory;
    if (T === 'maneja') { super._animar(dt); return; }
    const d = F.ojo.distanceTo(this.pos) * F.zoom, g = T === 'barco' ? 4 : this.def.fly ? 2.2 : 1.4; this.rig.detalle(d < 24 * g ? 0 : d < 70 * g ? 1 : 2);
    if (dt === 1) dt = 0;
    if (T === 'camina') return this._caminante(dt, d);
    if (T === 'fija' || T === 'barco') {
      if (P.sube) { this._inclina(P.sube, this.sube); const M = this.rig.M, k = P.retros[0], h = M.huesos[M.idx[k]]; B[k].position.fromArray(h.t).add(_v.set(0, 0, (this.retro[0] ?? 0) * 0.9).applyQuaternion(_q.copy(M.mundo[h.p].q).invert())); return; }
      this.turret.quaternion.setFromAxisAngle(Y, angDiff(this.turretYaw, this.yaw)).multiply(this._vista.torre); this.gun.quaternion.setFromAxisAngle(X, this.sube + (P.alza ?? 0)).multiply(this._vista.canon);
      if (P.retros) P.retros.forEach((k, i) => { const h = this.rig.M.huesos[this.rig.M.idx[k]]; B[k].position.fromArray(h.t); B[k].position.z += this.retro[i] * P.retro; });
      if (P.radar) B[P.radar].rotation.y += dt * 0.9; return;
    }
    // las que vuelan
    if (P.ventila) for (const k of P.ventila) B[k].rotateZ(dt * 34);
    if (P.helices) { this.rig.clip('idle', this.age * 24, 1, (h, n) => !n.startsWith('rotor') && !n.startsWith('hijo') && !n.startsWith('soga')); for (const k of P.helices) B[k].rotateZ(dt * 30); }
    this.abre = damp(this.abre, this.abierta ? 1 : 0, 1.6, dt);
    if (P.tapas) P.tapas.forEach((k, i) => { B[k].rotation.z = (i & 1 ? 1 : -1) * 1.45 * this.abre; });
    if (P.sogas) for (const k of P.sogas) B[k].scale.y = Math.max(0.02, this.abre * (this.largoSoga ?? 1));
  }

  /** Los que caminan: el clip avanza lo mismo que el cuerpo y el torso apunta aparte. */
  _caminante(dt, d) {
    const P = this.P, B = this.rig.b, D = this.def, anda = Math.abs(this.speed) > 0.25 || Math.abs(this.yawRate) > 0.12, v = this.speed + (Math.abs(this.speed) < 0.6 ? Math.abs(this.yawRate) * D.hx : 0);
    this.amp = damp(this.amp ?? 0, anda ? 1 : 0, 6, dt); const f0 = this.marcha; this.marcha += (v * dt) / P.paso;
    const n = this.rig.M.clips.move.f - 1, medio = n / 2;
    if (dt && this.amp > 0.5 && Math.floor(f0 / medio) !== Math.floor(this.marcha / medio)) this._pisa(d);
    if (d > 260) return;
    this.rig.reposo(); if (P.quieto) this.rig.clip(P.quieto, this.age * 18);
    if (this.amp > 0.01) this.rig.clip('move', this.marcha, this.amp >= 0.99 ? 1 : this.amp);
    if (this.tajo >= 0) { const p = smooth(0, 5, this.tajo) * (1 - smooth(BESTIA.clip - 7, BESTIA.clip, this.tajo)), a = this.amp > 0.4; this.rig.clip('attack', this.tajo, p, a ? (h, k) => !PIERNAS.test(k) : null, false); }
    const yaw = angDiff(this.turretYaw, this.yaw), inc = this.gunPitch - this.pitch * Math.cos(yaw) - this.roll * Math.sin(yaw) + (P.alza ?? 0);
    this.turret.quaternion.premultiply(_q.setFromAxisAngle(Y, yaw)); _q.setFromAxisAngle(X, inc); this.gun.quaternion.premultiply(_q); if (P.canon2) B[P.canon2].quaternion.premultiply(_q);
    P.retros.forEach((k, i) => B[k].position.addScaledVector(_v.set(...P.eje), -P.retro * (this.retro[i] ?? 0)));
  }
  _pisa(d) {
    const w = this.war; if (w._silent || d > 130) return; const s = (this._lad = -(this._lad ?? 1)) * this.def.hx * 1.3; w.sound('pisada', this.pos);
    for (let i = 0; i < 5; i++) { const a = i * 1.26, x = this.pos.x + Math.cos(this.yaw) * s + Math.cos(a) * 0.7, z = this.pos.z - Math.sin(this.yaw) * s + Math.sin(a) * 0.7; w.polvo(_v.set(x, w.world.floor(x, z) + 0.1, z), _d.set(Math.cos(a) * 9, 0, Math.sin(a) * 9), 1.1); }
    if (d < 24 && w.me.alive) w.player.addTrauma?.(0.09 * (1 - d / 24));
  }

  /* ------------------------------------------------------------ pelear */

  _weapons(dt, c) {
    if (this.tipo !== 'camina') return super._weapons(dt, c);
    const K = this.def.katana; this.cdK -= dt;
    if (K) { if (this.cdK <= 0 && (c.alt || (this.driver.isBot && this._aTiro(K.r)))) { this.cdK = K.cd; this.tajo = 0; this.war.sound('salta', this.pos); } c.alt = false; }
    // los cañones se turnan
    const a = this.cdShell; this._mgN = this._can; super._weapons(dt, c);
    if (this.cdShell > a && this.cdShell > 0) { this.retro[this._can % this.retro.length] = 1; this._can++; }
  }
  _aTiro(r) {
    const w = this.war, fx = -Math.sin(this.turretYaw), fz = -Math.cos(this.turretYaw);
    const ok = (o, m) => { const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1; return d - m < r * 0.9 && (dx * fx + dz * fz) / d > 0.45 && Math.abs(o.pos.y - this.pos.y) < 5; };
    return w.soldiers.some((s) => s.alive && s.team !== this.team && !s.vehicle && ok(s, 0)) || w.vehicles.some((v) => v.alive && v.team && v.team !== this.team && ok(v, v.def.hz * 0.7));
  }
  /** El filo de la katana pasa por adelante: todo lo que haya ahí. */
  _corta() {
    const w = this.war, K = this.def.katana, fx = -Math.sin(this.turretYaw), fz = -Math.cos(this.turretYaw), q = this.driver;
    const ok = (o, m) => { const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1; return d - m < K.r && (dx * fx + dz * fz) / d > 0.2 && Math.abs(o.pos.y - this.pos.y) < 5; };
    for (const s of w.soldiers) if (s.alive && s.team !== this.team && !(s.vehicle && !s.vehicle.def.fija) && ok(s, 0)) w.hurt(s, 400, q, 'Katana', false, this.pos);
    for (const v of w.vehicles) if (v.alive && v !== this && v.team !== this.team && ok(v, v.def.hz * 0.7)) { v.golpear(K.dmg, 'golpe', q, null, this.pos); w.audio.play?.('impact', v.pos, { surface: 'metal', energy: 3 }); if (q?.isPlayer) w.ctx.events.emit('war:hit', { vehicle: true, kill: !v.alive }); }
    const x = this.pos.x + fx * 4.4, z = this.pos.z + fz * 4.4; for (let i = 0; i < 6; i++) w.polvo(_v.set(x, w.world.floor(x, z) + 0.2, z), _d.set((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14), 1.2);
  }
  /** Sale un tiro de la andanada: culatazo, fogonazo y ruido en la bestia. */
  dispara(T) {
    const w = this.war, n = this._can++; if (this.retro.length) this.retro[n % this.retro.length] = 1; this.recoil = 1;
    this._punto(_v, this.P.boca, n); const yaw = this.turretYaw, p = Math.max(0.2, this.sube); _d.set(-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p));
    if (T.cohetes) { w.launch({ kind: 'misil', pos: _v, dir: _d, speed: 62, dmg: 0, r: 0, team: this.team, owner: null, from: this, fuse: 2.6, mudo: true }); w.sound('cohete', _v); for (let i = 0; i < 4; i++) w.humo(_u.copy(_v).addScaledVector(_d, -2 - i), 1.2, { vel: _w.copy(_d).multiplyScalar(-9), gris: 0.62, vida: 2.4, alfa: 0.4, fuego: 0.4 }); return; }
    const k = T.colosal ? 3 : 2; w.boca('obus', _v, _d, this); w.sound('retumbo', null); for (let i = 0; i < 12 * k; i++) { const a = Math.random() * 6.283; w.humo(_u.copy(_v).addScaledVector(_d, i * 0.35), 0.9 * k, { vel: _w.set(Math.cos(a) * 5, 1 + Math.random() * 3, Math.sin(a) * 5).addScaledVector(_d, 13), gris: 0.55, vida: 3, alfa: 0.4, fuego: i < 9 ? 1 : 0 }); }
    if (T.colosal) for (let i = 0; i < 26; i++) { const a = i * 0.242; w.polvo(_u.set(this.pos.x + Math.cos(a) * 6, this.pos.y + 0.3, this.pos.z + Math.sin(a) * 6), _w.set(Math.cos(a) * 22, 0, Math.sin(a) * 22), 2.4); }
  }

  /* -------------------------------------------------------------- caer */

  _wreck(dt) {
    if (this.agotado) return; this.dead += dt;
    if (this.def.fly) { const d = this.dead; super._wreck(dt); this.dead = d; if (this.dead > 40) { this.agotado = true; this.root.visible = false; } return; }
    this._smoke = (this._smoke ?? 0) - dt; const barco = this.tipo === 'barco', fin = barco ? 34 : 75;
    if (this._smoke < 0 && this.dead < fin - 8) { this._smoke = 0.12; _v.copy(this.pos); if (barco) { _v.x -= Math.sin(this.yaw) * (Math.random() - 0.5) * 50; _v.z -= Math.cos(this.yaw) * (Math.random() - 0.5) * 50; } _v.y += this.def.hy * (barco ? 0.8 : 1.2); this.war.smoke(_v, barco ? 5 : 2.4, this.dead < 14 ? 0.7 : 0.05); }
    if (barco) {                                       // se va a pique escorado
      this.root.position.y = this.pos.y - Math.max(0, this.dead - 2) ** 1.55 * 0.17; this.root.quaternion.setFromEuler(_e.set(-0.006 * this.dead, this.yaw, Math.min(0.9, this.dead * 0.022), 'YXZ'));
      if (this.dead < 16 && (this._est = (this._est ?? 0.6) - dt) < 0) { this._est = 1.2 + Math.random() * 2; const k = (Math.random() - 0.5) * 60; this.war.explode(_v.set(this.pos.x - Math.sin(this.yaw) * k, this.root.position.y + 9, this.pos.z - Math.cos(this.yaw) * k).clone(), 8, 0, null, null, { vehicleBoom: true, tipo: 'vehiculo' }); }
    } else if (this.dead > fin - 12) this.root.position.y -= dt * 0.5;
    if (this.dead > fin) { this.agotado = true; this.root.visible = false; }
  }
}

/* ================================================================ guerra */

/** Tres campanas y las cuerdas: el paracaídas de los tanques. */
let _tela;
export function paracaidas(hex) {
  const g = new THREE.Group(); _tela ??= { copa: new THREE.SphereGeometry(3.1, 20, 7, 0, 6.2832, 0, 1.35), cuerda: new THREE.CylinderGeometry(0.018, 0.018, 1, 4) };
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).lerp(new THREE.Color(0xb9b49f), 0.6), roughness: 0.95, side: THREE.DoubleSide }), n = new THREE.MeshBasicMaterial({ color: 0x22231f });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094, c = new THREE.Mesh(_tela.copa, m); c.position.set(Math.cos(a) * 3, 9.5, Math.sin(a) * 3); c.rotation.set(Math.sin(a) * 0.34, 0, -Math.cos(a) * 0.34); g.add(c);
    for (let j = 0; j < 4; j++) { const b = j * 1.571 + a, o = new THREE.Vector3(c.position.x + Math.cos(b) * 2.7, 10, c.position.z + Math.sin(b) * 2.7), e = new THREE.Vector3(0, 2.2, 0), L = o.distanceTo(e), q = new THREE.Mesh(_tela.cuerda, n); q.scale.y = L; q.position.copy(o).add(e).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(Y, o.sub(e).normalize()); q.userData.owNoShadow = true; g.add(q); }
  }
  g.userData.suelta = () => { m.dispose(); n.dispose(); }; return g;
}

/** Se mezcla con WarSystem. */
export const BESTIARIO = {
  /** Qué bandos traen la suya: por ejército, por lo que diga la batalla, o ninguno. */
  _bestiaInicio(K) {
    const M = this.world.map; this._llego = -99;
    this.bestias = porBando((t) => {
      const F = FACCIONES[t].bestia, hay = !M.interior && F && (this.ejer ? this.ejer[t].campo.bestia > 0 : K?.bestias);
      return hay ? { t, F, fase: 'espera', T0: this.tickets[t], cuando: BESTIA.tiempo + this.rnd() * 40, v: null, sinT: 0, carga: 0, lista: false, esperaJ: 0, ojo: { pos: { x: M.bases[t].x, z: M.bases[t].z } }, quien: { name: F.n, team: t, kills: 0, deaths: 0, score: 0, pos: null } } : null;
    });
  },
  _bestiaAvisa(E, fase, o = {}) { this.ctx.events.emit('war:bestia', { team: E.t, F: E.F, fase, ...o }); },
  /** Lo que muestra la pantalla: nombre, cuánto le queda y si hay algo para hacer. */
  bestiaBarra(t) {
    const E = this.bestias?.[t]; if (!E || E.fase === 'espera') return null; const F = E.F;
    if (E.fase === 'viene') return { n: F.n, k: 1, llega: Math.ceil(E.falta) };
    if (E.fase === 'cayo') return this.time - E.cayoT < 6 ? { n: F.n, k: 0, cayo: true } : null;
    const k = E.v ? E.v.hp / E.v.def.hp : E.sq ? (E.vidas + E.sq.members.reduce((a, b) => a + (b.alive ? b.hp / 100 : 0), 0)) / (F.vidas + F.gente) : E.salvas / 8;
    return { n: F.n, k: clamp01(k), carga: F.fuego ? clamp01(E.carga / F.fuego.cada) : null, lista: E.lista, salvas: E.v || E.sq ? null : E.salvas };
  },

  _bestiaPaso(dt) {
    if (!this.bestias || this.over) return;
    for (const t of bandos()) {
      const E = this.bestias[t]; if (!E) continue;
      if (E.fase === 'espera') { if (this.time > 45 && this.time - this._llego > BESTIA.separa && (this.tickets[t] <= E.T0 * BESTIA.queda || this.time > E.cuando)) { E.fase = 'viene'; E.falta = BESTIA.aviso; this._llego = this.time; this._bestiaAvisa(E, 'viene'); this.sound('bocina', null); } }
      else if (E.fase === 'viene') { if ((E.falta -= dt) <= 0) this._bestiaLlega(E); }
      else if (E.fase === 'activa') this._bestiaActua(E, dt);
    }
    for (const v of this.vehicles) if (v.cae > 0) this._baja(v, dt);
  },

  _bestiaLlega(E) {
    const { t, F } = E, T = F.tipo; E.fase = 'activa'; E.entro = this.time; let lugar = null;
    if (T === 'brigada') { this._brigada(E); lugar = E.sq.members[0].pos; }
    else if (T === 'barco') { const p = this._lugarMar(); if (p) { E.v = new Bestia(this, t, p); lugar = E.v.pos; } else { E.salvas = 8; E.lejos = true; } }
    else if (F.def.fly) { E.v = new Bestia(this, t, [0, 0, 0]); this._fuera(E.v, true); E.sub = 'afuera'; E.t2 = 1; }
    else { const p = this._lugarBestia(t, T === 'fija', F.def); E.v = new Bestia(this, t, p); lugar = E.v.pos; if (T !== 'fija') this._tripula(E.v, F.def.puestos.length > 1 ? 2 : 1); }
    if (E.v) { this.vehicles.push(E.v); E.quien.pos = E.v.pos; }
    if (F.fuego) E.carga = F.fuego.cada * 0.6;
    this._bestiaAvisa(E, 'llega', { lejos: E.lejos, lugar });
  },
  _bestiaCae(E, by = null) { if (E.fase === 'cayo') return; E.fase = 'cayo'; E.cayoT = this.time; if (this.ejer) this.ejer[E.t].vidas.bestia = 0; this._bestiaAvisa(E, 'cae', { by }); },

  _bestiaActua(E, dt) {
    const { F, v } = E;
    if (v && !v.alive) return this._bestiaCae(E, v.lastBy);
    if (F.tipo === 'brigada') return this._brigadaPaso(E, dt);
    if (F.fuego) return this._bestiaCarga(E, dt);
    if (F.def.fly) return this._pasada(E, dt);
    // sin nadie al volante: que suba el que ande cerca, y si no, uno de los que vuelven
    if (v.driver || (v.solo ?? 0) < 0) { E.sinT = 0; return; }
    if ((E.sinT += dt) < 4) return; E.sinT = 1.5;
    if (this.soldiers.some((s) => s.subeA === v && s.alive)) return;
    let b = null, bd = 45; for (const s of this.soldiers) { if (!s.isBot || !s.alive || s.team !== E.t || s.vehicle || s.unico || s.caudillo || s.squad.mia) continue; const d = Math.hypot(s.pos.x - v.pos.x, s.pos.z - v.pos.z); if (d < bd) { bd = d; b = s; } }
    if (b) { b.subeA = v; b.subeFin = this.time + 12; } else this._tripula(v, 1);
  },

  /** Sube bots a un vehículo recién llegado: primero los que esperan para volver, después los que están lejos de la pelea. */
  _tripula(v, n) {
    const L = this.soldiers.filter((s) => s.isBot && s.team === v.bando && !s.unico && !s.caudillo && !s.squad.mia && !s.caido && (!s.alive || (!s.vehicle && !(s.target && s.lostT < 2)))).sort((a, b) => a.alive - b.alive); let k = 0;
    for (const b of L) { if (k >= n) break; const i = k ? v.vacante(true) : v.driver ? -1 : 0; if (i < 0) break; if (b.alive) { b.pos.copy(v.pos); b.tarea = b.auxilia = null; } else { this._cauReemplazo(b); b.spawn(v.pos.x, v.pos.z, v.yaw); } if (this.enterVehicle(b, v, i)) k++; }
    return k;
  },

  /** Un claro donde entre: cerca de la base para las que se manejan; más afuera, y lejos de los puntos, para la artillería. */
  _lugarBestia(t, lejos, D) {
    const W = this.world, N = W.nav, M = W.map, B = M.bases[t], O = M.bases[other(t)], R = Math.max(D.hz, D.hx) + (lejos ? 0.6 : 2.2), r0 = lejos ? 42 : 7, r1 = lejos ? 92 : 48, p = { x: 0, z: 0 }, G = this.flags.reduce((a, f) => (N.dist(t, f.x, f.z) < N.dist(t, a.x, a.z) ? f : a), this.flags[0]); let b = null, bs = 1e9;
    for (let r = r0; r <= r1; r += 4) for (let k = 0; k < 28; k++) {
      const a = (k / 28) * 6.283 + r, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > M.half - R - 4 || N.blocked(x, z) || N.dist(t, x, z) > 1e8) continue;
      let lo = 1e9, hi = -1e9, ok = true; for (let q = 0; q < 16 && ok; q++) { const e = (q / 8) * 6.283, d = q < 8 ? R : R * 0.55, px = x + Math.cos(e) * d, pz = z + Math.sin(e) * d; if (N.isSolid(px, pz)) ok = false; else { const h = W.floor(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      if (!ok || (M.sea != null && !M.ice && lo < M.sea + 0.3) || this.vehicles.some((v) => (v.alive || v.dead < 14) && Math.hypot(v.pos.x - x, v.pos.z - z) < Math.max(v.def.hz, v.def.hx) + R) || this.vehicles.some((v) => !v.def.fija && Math.hypot(v.home[0] - x, v.home[1] - z) < 4 + R)) continue;
      let s = (hi - lo) * 9 + r * 0.15; if (!lejos) {             // con la salida despejada hacia el frente
        if (!N.ahead(G.id, x, z, 9, p, true)) continue; const l = Math.hypot(p.x - x, p.z - z) || 1; s += N.dist(G.id, x, z) * 0.12;
        for (const v of this.vehicles) { if (!v.alive || v.pos.y > 300) continue; const dx = v.pos.x - x, dz = v.pos.z - z, a = (dx * (p.x - x) + dz * (p.z - z)) / l; if (a > 0 && a < 26 && Math.abs(dx * (p.z - z) - dz * (p.x - x)) / l < R + v.def.hx) s += 14; }
      } else { s -= Math.hypot(O.x - x, O.z - z) * 0.12; for (const f of this.flags) s += Math.max(0, 42 - Math.hypot(f.x - x, f.z - z)); }
      if (s < bs) { bs = s; b = [x, z]; }
    }
    b ??= [B.x, B.z]; if (!lejos && N.ahead(G.id, b[0], b[1], 9, p, true)) return [...b, Math.atan2(-(p.x - b[0]), -(p.z - b[1]))]; return [...b, Math.atan2(-(O.x - b[0]), -(O.z - b[1]))];
  },
  /** Agua honda donde entre el barco entero, de costado a la costa. */
  _lugarMar() {
    const M = this.world.map, T = this.world.terrain; if (M.sea == null || M.ice || M.agua?.calma) return null; let b = null, bs = 1e9;
    for (let k = 0; k < 40; k++) for (let r = M.half * 0.7; r <= M.half + 130; r += 9) {
      const a = (k / 40) * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r, yaw = -a; let ok = true;      // la proa va a lo largo de la costa
      for (let i = -3; i <= 3 && ok; i++) for (const j of [-14, 0, 14]) { const lz = i * 16, px = x + j * Math.cos(yaw) + lz * Math.sin(yaw), pz = z - j * Math.sin(yaw) + lz * Math.cos(yaw); if (T.height(px, pz) > M.sea - 3) { ok = false; break; } }
      if (ok && r < bs) { bs = r; b = [x, z, yaw]; }
    }
    return b;
  },

  /* ------------------------------------------------------- artillería */

  _bestiaCarga(E, dt) {
    const F = E.F.fuego, mio = E.t === this.me.team && !!this.esc;
    if (this._fuego.some((q) => q.bestia === E)) return; if (E.v) E.v.alza = 0;
    if (!E.lista) { E.carga += dt; if (E.carga < F.cada) return; E.carga = F.cada; E.lista = true; E.esperaJ = mio ? 18 : 1 + this.rnd() * 3; if (mio) this._bestiaAvisa(E, 'lista'); }
    if ((E.esperaJ -= dt) > 0) return; E.esperaJ = 2;
    let b = this._bestiaBlanco(E) ?? this.blancoObus(E.ojo, E.t); const O = this.world.map.bases[E.t];
    if (!b && (E.nadie = (E.nadie ?? 0) + 1) > 6) { const f = this.flags.filter((q) => q.owner !== E.t && q.count[E.t] === 0).sort((p, q) => Math.hypot(p.x - O.x, p.z - O.z) - Math.hypot(q.x - O.x, q.z - O.z))[0]; if (f) b = f; }
    if (!b) return; E.nadie = 0; const e = 1.5 + this.niveles[E.t].sigma * 60; this.bestiaTira({ x: b.x + (this.rnd() - 0.5) * 2 * e, z: b.z + (this.rnd() - 0.5) * 2 * e }, E.t, E.quien);
  },
  /** Donde haya más gente del otro bando junta y quieta, que alguien esté viendo, y sin los propios abajo. */
  _bestiaBlanco(E) {
    const R = Math.max(E.F.fuego.T.r, E.F.fuego.T.radio) * 0.9, el = this.soldiers.filter((s) => s.alive && s.team !== E.t && !(s.vehicle?.def.fly)), yo = this.soldiers.filter((s) => s.alive && s.team === E.t), C = this.vehicles.filter((v) => v.alive && !v.def.fly && v.team && v.team !== E.t && v.viva); let b = null, bs = 1.7;
    for (const s of el) {
      if (!(s.spotted > this.time) && !yo.some((q) => Math.hypot(q.pos.x - s.pos.x, q.pos.z - s.pos.z) < 75)) continue;
      let n = 0; for (const q of el) { const d = Math.hypot(q.pos.x - s.pos.x, q.pos.z - s.pos.z); if (d < R) n += (1 - (d / R) * 0.4) * (Math.hypot(q.vel?.x ?? 0, q.vel?.z ?? 0) > 2.5 ? 0.45 : 1); }
      for (const v of C) if (Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) < R) n += v.pesado ? 1.2 : 0.6; for (const q of yo) if (Math.hypot(q.pos.x - s.pos.x, q.pos.z - s.pos.z) < R + 5) n -= q.isPlayer ? 6 : 1.1;
      if (n > bs) { bs = n; b = { x: s.pos.x, z: s.pos.z }; }
    }
    return b;
  },
  /** ¿La artillería del jugador está esperando que le digan dónde? */
  get bestiaLista() { const E = this.bestias?.[this.me.team]; return E?.fase === 'activa' && E.lista ? E : null; },
  bestiaTira(pos, team = this.me.team, quien = null) {
    const E = this.bestias?.[team]; if (!E || this.over || E.fase !== 'activa' || !E.lista) return false; const T = E.F.fuego.T, v = E.v;
    E.lista = false; E.carga = 0; if (v) { v.apunta = Math.atan2(-(pos.x - v.pos.x), -(pos.z - v.pos.z)); v.alza = v.F.tipo === 'barco' ? 0.24 : v.P.sube ? 0.2 : 0.75; }
    if (team === this.me.team && !quien) { this._radioT = -9; this._contesta('artilleria'); }
    this._fuego.push({ T, bestia: E, mar: !v, team, quien: quien ?? this.me, x: pos.x, z: pos.z, y: this.world.floor(pos.x, pos.z), t: T.t, n: T.n });
    E.aro = { x: pos.x, z: pos.z, r: Math.max(T.r, T.radio), colosal: T.colosal, hasta: this.time + T.t + T.n * (T.pausa[0] + T.pausa[1] / 2) + (T.colosal ? 1.6 : 1) };
    if (T.colosal) this.sound('bocina', null); this._bestiaAvisa(E, 'tira', { x: pos.x, z: pos.z }); return true;
  },
  _bestiaSalva(E) { if (E.lejos && --E.salvas <= 0) { E.fase = 'cayo'; E.cayoT = -99; this._bestiaAvisa(E, 'agota'); } },

  /* ------------------------------------------------- las que vuelan */

  _fuera(v, si) { v.fuera = si; v.root.visible = !si; v.collider.enabled = !si; if (si) v.pos.set(0, 900, 0); },
  /** Un claro detrás del frente del otro: cerca de un punto suyo (o peleado), del lado de su base. */
  _detras(t, R) {
    const N = this.world.nav, W = this.world, M = W.map, B = M.bases[other(t)], L = [...this.flags].sort((a, b) => this._valeDetras(b, t) - this._valeDetras(a, t));
    for (const f of L.slice(0, 3)) for (let i = 0; i < 30; i++) {
      const dx = B.x - f.x, dz = B.z - f.z, l = Math.hypot(dx, dz) || 1, x = f.x + (dx / l) * 20 + (this.rnd() - 0.5) * (18 + i), z = f.z + (dz / l) * 20 + (this.rnd() - 0.5) * (18 + i);
      if (Math.max(Math.abs(x), Math.abs(z)) > M.half - 12 || N.blocked(x, z) || N.dist(f.id, x, z) > 140 || Math.hypot(B.x - x, B.z - z) < 45) continue;
      let ok = true, lo = 1e9, hi = -1e9; for (let k = 0; k < 8 && ok; k++) { const a = k * 0.785, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (N.isSolid(px, pz)) ok = false; const h = W.floor(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (ok && hi - lo < R * 0.7 && !(M.sea != null && !M.ice && lo < M.sea + 0.2) && !this.vehicles.some((v) => v.alive && Math.hypot(v.pos.x - x, v.pos.z - z) < R + v.def.hz)) return { x, z, f };
    }
    return null;
  },
  _valeDetras(f, t) { return (f.owner !== t ? 40 : 0) + (f.contested ? 25 : 0) + f.count[t] * 4 + (f._az ??= Math.random() * 14); },

  _pasada(E, dt) {
    const v = E.v, F = E.F, H = this.world.map.half, B = this.world.map.bases[E.t];
    if (E.sub === 'afuera') {
      if ((E.t2 = (E.t2 ?? 1) - dt) > 0) return;
      const caidos = F.tipo === 'descuelga' ? 4 - (E.sq?.members.filter((m) => m.alive).length ?? 0) : 2 - this.vehicles.filter((q) => q.prestado && q.alive).length;
      const p = caidos > 0 && this._detras(E.t, F.tipo === 'descuelga' ? 2 : 4.4); if (!p) { E.t2 = 8; return; }
      let dx = p.x - B.x, dz = p.z - B.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const L = H * 1.1 + 130; E.dir = { x: dx, z: dz }; E.p = p; E.dejo = 0; E.sub = 'entra';
      this._fuera(v, false); v.pos.set(p.x - dx * L, 0, p.z - dz * L); v.yaw = Math.atan2(-dx, -dz); v.suelo = null; v.abierta = false; this._bestiaAvisa(E, 'pasa', { x: p.x, z: p.z });
    }
    const D = E.dir, p = E.p, s = (p.x - v.pos.x) * D.x + (p.z - v.pos.z) * D.z, bajar = F.tipo === 'descuelga'; let vel = F.vel, alto = F.alto;
    if (E.sub === 'entra' && bajar) { vel = Math.min(F.vel, Math.max(0, s) * 0.45 + 0.6); alto = F.baja + (F.alto - F.baja) * smooth(20, 90, s); }
    if (E.sub === 'baja') { vel = 0; alto = F.baja; }
    if (E.sub === 'sale' && bajar) { vel = clamp((E.sT = (E.sT ?? 0) + dt) * 6, 0, F.vel); alto = F.baja + (F.alto - F.baja) * smooth(0, 70, -s); }
    v.speed = damp(v.speed, vel, 2.5, dt); const x = v.pos.x + D.x * v.speed * dt, z = v.pos.z + D.z * v.speed * dt, cx = clamp(x, -H + 3, H - 3), cz = clamp(z, -H + 3, H - 3);
    // el suelo de adelante manda: sube antes de llegar a una loma
    const f = Math.max(this.world.height(cx, cz), this.world.height(clamp(x + D.x * 40, -H + 3, H - 3), clamp(z + D.z * 40, -H + 3, H - 3)), this.world.map.sea ?? -99); v.suelo = v.suelo == null ? f : damp(v.suelo, f, 0.9, dt);
    const y = E.sub === 'baja' ? damp(v.pos.y, this.world.floor(p.x, p.z) + F.baja, 1.4, dt) : v.pos.y === 0 ? v.suelo + alto : damp(v.pos.y, v.suelo + alto, 1.2, dt);
    v.vel.set(D.x * v.speed, (y - v.pos.y) / Math.max(dt, 1e-3), D.z * v.speed); v.pos.set(x, y, z); v.alt = y - f; v.ground = false; v.rpm = 1;
    v.pitch = damp(v.pitch, bajar ? -0.12 * (v.speed / F.vel) : clamp(v.vel.y * 0.02, -0.12, 0.12), 2, dt); v.roll = Math.sin(v.age * 0.7) * 0.03;
    if (!bajar) {
      v.abierta = s < 62 && s > -34; if (E.sub === 'entra' && s < 1.5) { E.sub = 'sale'; this._sueltaTanque(E, p); }
    } else if (E.sub === 'entra' && s < 1.2) { E.sub = 'baja'; E.falta = 0.9; v.abierta = true; v.largoSoga = (F.baja - 1) / 6.6; }
    else if (E.sub === 'baja' && (E.falta -= dt) <= 0) { E.falta = 0.75; if (E.dejo < 4) this._descuelga(E, E.dejo++); else { E.sub = 'sale'; E.sT = 0; v.abierta = false; } }
    if (E.sub === 'sale' && Math.max(Math.abs(x), Math.abs(z)) > H + 110) { this._fuera(v, true); E.sub = 'afuera'; E.t2 = F.vuelta; }
  },

  _sueltaTanque(E, p) {
    const t = E.t, B = this.world.map.bases[other(t)], v = new Vehicle(this, t, 'tanque', [p.x, p.z, Math.atan2(-(p.f.x - p.x), -(p.f.z - p.z))]);
    v.prestado = true; v.cae = E.v.pos.y - v.pos.y - 5; v.tela = paracaidas(FACCIONES[t].hex); v.root.add(v.tela); this.vehicles.push(v);
    this._tripula(v, 2); this.sound('suelta', v.pos); this._bestiaAvisa(E, 'suelta', { x: p.x, z: p.z });
  },
  /** Baja en paracaídas: el tanque ya está en su lugar del mapa, pero todavía en el aire. */
  _baja(v, dt) {
    if (!v.alive) { v.cae = 0; v.tela?.removeFromParent(); return; }
    v.cae = Math.max(0, v.cae - dt * Math.min(11, 4 + v.cae * 0.5)); v.speed = 0; v.ctrl.fwd = 0; v.root.position.y = v.pos.y + v.cae; v.root.rotation.z += Math.sin(this.time * 1.7) * 0.03 * Math.min(1, v.cae); v.root.updateMatrixWorld(true);
    if (v.cae < 0.05) { v.cae = 0; v.tela.removeFromParent(); v.tela.userData.suelta(); v.tela = null; this.sound('pisada', v.pos); for (let i = 0; i < 10; i++) { const a = i * 0.628; this.polvo(_v.set(v.pos.x + Math.cos(a) * 2.4, v.pos.y + 0.2, v.pos.z + Math.sin(a) * 2.4), _d.set(Math.cos(a) * 14, 0, Math.sin(a) * 14), 1.5); } }
  },

  /** Un escuadrón aparte, que no vuelve por la base. */
  _escAparte(E, n, clases, dura) {
    const sq = { team: E.t, members: [], goal: null, until: 0, n: this.squads.length, nombre: E.F.n, unico: true }; this.squads.push(sq);
    for (let i = 0; i < n; i++) { const b = new Bot(this, E.t, clases[i % clases.length], FACCIONES[E.t].nombre(40 + i), sq); b.unico = true; b.dura = dura; b.vet = 4; b.respawnT = 0; sq.members.push(b); this.soldiers.push(b); }
    return (E.sq = sq);
  },
  _descuelga(E, i) {
    const sq = E.sq ?? this._escAparte(E, 4, ['asalto', 'apoyo', 'antitanque', 'tirador'], 0.5), b = sq.members[i]; if (b.alive) return;
    const v = E.v, k = [[1.75, -1], [-1.75, -1], [1.75, 1.05], [-1.75, 1.05]][i], c = Math.cos(v.yaw), s = Math.sin(v.yaw); let x = v.pos.x + k[0] * c + k[1] * s, z = v.pos.z - k[0] * s + k[1] * c;
    if (this.world.nav.blocked(x, z)) { x = E.p.x; z = E.p.z; } sq.goal = E.p.f.id; sq.until = this.time + 30; b.spawn(x, z, v.yaw); b.cuelga = E.F.baja - 1.5; b.pos.y += b.cuelga;
  },

  /* ------------------------------------------- Brigada del Martillo */

  _brigada(E) {
    const F = E.F, sq = this._escAparte(E, F.gente, ['martillo'], F.dura); E.vidas = F.vidas; E.quien = null; this.assignGoal(sq);
    for (const b of sq.members) this._brigadista(E, b);
  },
  _brigadista(E, b) {
    const B = this.world.map.bases[E.t], p = { x: B.x, z: B.z }; let c = { x: B.x, z: B.z, k: E.t };
    // los que vuelven salen del punto propio más cercano a sus compañeros
    const m = b.squad.members.find((q) => q.alive && q !== b); if (m) for (const f of this.flags) if (f.owner === E.t && !f.count[other(E.t)] && Math.hypot(f.x - m.pos.x, f.z - m.pos.z) < Math.hypot(c.x - m.pos.x, c.z - m.pos.z)) c = { x: f.x, z: f.z, k: f.id };
    this.world.nav.randomNear(c.k, c.x, c.z, 11, this.rnd, p); b.spawn(p.x, p.z, B.yaw); b.vuelveT = 9;
  },
  _brigadaPaso(E, dt) {
    let vivos = 0; for (const b of E.sq.members) { if (b.alive) { vivos++; continue; } if (E.vidas <= 0) continue; if ((b.vuelveT -= dt) <= 0) { E.vidas--; this._brigadista(E, b); vivos++; } }
    if (!vivos && E.vidas <= 0) this._bestiaCae(E);
  },
  /** Los del martillo no tiran: corren hasta lo que tengan más cerca y le pegan. Los vehículos primero. */
  _maza(b, dt) {
    const N = this.world.nav, p = b.pos; let T = null, bd = 42, caja = 0;
    for (const v of this.vehicles) { if (!v.alive || (v.def.fly && !v.ground) || v.cae > 0 || (v.def.fija ? !v.driver || v.driver.team === b.team : v.team === b.team) || v.tipo === 'barco') continue; const d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z) - v.def.hz * 0.7; if (d < bd) { bd = d; T = v; } }
    const S = b.target?.alive && !b.target.isVehicle && b.lostT < 2 ? b.target : null; if (S && Math.hypot(S.pos.x - p.x, S.pos.z - p.z) < Math.min(26, bd - 6)) T = S;
    const G = this.flagById[b.goal], dG = G ? Math.hypot(G.x - p.x, G.z - p.z) : 0; let mx = 0, mz = 0, clave = b.goal; b.crouched = false; b.golT -= dt; b.sprinting = false;
    if (T) {
      const dx = T.pos.x - p.x, dz = T.pos.z - p.z, d = Math.hypot(dx, dz) || 1; caja = T.isVehicle ? alCasco(T, p) : d; const cerca = caja < (T.isVehicle ? 1.35 : 1.8);
      if (cerca) { b.yaw += clamp(angDiff(Math.atan2(-dx, -dz), b.yaw), -8 * dt, 8 * dt); if (b.golT <= 0 && Math.abs(T.pos.y - p.y) < 2.5) { b.golT = 1.35; b.golD = 0.3; b.golA = T; b.view.culatazo(); } }
      else if (N.clear(p.x, p.z, T.pos.x, T.pos.z) || d < 8) { mx = dx / d; mz = dz / d; clave = null; } else T = null;
    }
    if (!T && dG > 5) { b._camino(b.goal, b.squad, dG); const q = b.rumbo; mx = q.x; mz = q.z; }
    b.sprinting = Math.hypot(mx, mz) > 0.1 && caja > 3; caminar(b, dt, mx, mz, (T ? 6.7 : 6) * b.stand, clave); p.y = damp(p.y, this.world.floor(p.x, p.z), 16, dt);
    if (Math.hypot(mx, mz) > 0.1) b.yaw += clamp(angDiff(Math.atan2(-mx, -mz), b.yaw), -9 * dt, 9 * dt); else if (!T) b.yaw += Math.sin(this.time * 0.5 + b.stand * 40) * dt * 0.4;
    b.aimPitch = 0;
    if (b.golD > 0 && (b.golD -= dt) <= 0) this._mazazo(b, b.golA);
  },
  _mazazo(b, T) {
    if (!T?.alive) return; const caja = T.isVehicle ? alCasco(T, b.pos) : Math.hypot(T.pos.x - b.pos.x, T.pos.z - b.pos.z); if (caja > 2.3) return;
    _v.set(b.pos.x - Math.sin(b.yaw) * 1.2, b.pos.y + 0.9, b.pos.z - Math.cos(b.yaw) * 1.2);
    if (T.isVehicle) { T.golpear(T.def.fija ? 330 : 270, 'golpe', b, null, b.pos); this.audio.play?.('impact', _v, { surface: 'metal', energy: 3 }); this.humo(_v, 0.5, { vel: _d.set(0, 1.5, 0), gris: 0.85, vida: 0.8, alfa: 0.4 }); if (T.driver?.isPlayer) this.player.addTrauma?.(0.35); }
    else for (const s of this.soldiers) if (s.alive && s.team !== b.team && !(s.vehicle && !s.vehicle.def.fija) && Math.hypot(s.pos.x - _v.x, s.pos.z - _v.z) < 1.7 && Math.abs(s.pos.y - b.pos.y) < 2) { this.audio.play?.('impact', s.pos, { surface: FACCIONES[s.team].vivo ? 'flesh' : 'metal', energy: 1.8 }); this.hurt(s, 170, b, 'Mazazo', false, b.pos); }
  },
};
/** Distancia de un punto al costado de un vehículo, en planta. */
function alCasco(v, p) { const dx = p.x - v.pos.x, dz = p.z - v.pos.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - v.def.hx), Math.max(0, Math.abs(dx * s + dz * c) - v.def.hz)); }
