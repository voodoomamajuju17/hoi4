import * as THREE from 'three';
import { clamp, damp, angDiff } from './noise.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * Puestos de los vehículos: el 0 maneja; el artillero tiene su propia ametralladora, que gira aparte; los acompañantes
 * viajan y bajan cerca de donde hay pelea. El jugador cambia de puesto con 1 a 4 y los bots completan los que sobran.
 */
export const PUESTOS = {
  tanque: [{ n: 'Conductor' }, { n: 'Ametralladora', arma: { dmg: 24, rpm: 620, spread: 0.009, calor: 0.025, pmin: -0.3, pmax: 0.85, gira: 5 } }],
  explorador: [{ n: 'Conductor' }, { n: 'Torreta', arma: { dmg: 24, rpm: 700, spread: 0.009, torreta: true, pmin: -0.2, pmax: 0.5 } }, { n: 'Acompañante' }, { n: 'Acompañante' }],
  nave: [{ n: 'Piloto' }, { n: 'Artillero', arma: { dmg: 22, rpm: 640, spread: 0.01, calor: 0.022, pmin: -1.35, pmax: 0.12, gira: 4 } }, { n: 'Acompañante' }, { n: 'Acompañante' }],
};
const SOLO = [{ n: 'Piloto' }];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Euler(), _X = new THREE.Vector3(1, 0, 0);

/** Se mezcla con Vehicle. */
export const CON_PUESTOS = {
  _armarPuestos() {
    const L = this.def.puestos ?? PUESTOS[this.kind] ?? SOLO; this.def.puestos ??= L; this.asientos = L.map(() => null);
    let A = L[1]?.arma; const K = this.def.artillero; if (A && K) A = { ...A, dmg: A.dmg * (K.dano ?? 1), rpm: A.rpm * (K.rpm ?? 1), calor: A.calor && A.calor * (K.calor ?? 1) }; this.art = A ? { arma: A, yaw: 0, pitch: 0, cd: 0, calor: 0, trabada: false, n: 0, golpe: 0, ctrl: { aimYaw: 0, aimPitch: 0, fire: false } } : null;
    const T = this.P.techo, N = this.P.monta; if (this.panza) return;
    if (N) { const g = afuste(this.war.vfactory.fierro, true); g.position.set(N[1], N[2], N[3]); this.rig.b[N[0]].add(g); }        // torreta que en el modelo del mod es sólo un visor
    if (T) { this.panza = afuste(this.war.vfactory.fierro, true); this.panza.position.set(T[1], T[2], T[3]); this.rig.b[T[0]].add(this.panza); }
    else if (this.kind === 'nave' && FACCIONES[this.bando].panza) { this.root.add((this.panza = afuste(this.war.vfactory.fierro, false))); this.panza.position.y = this.P.vientre ?? 0; }
  },
  en(i) { return i ? this.asientos[i] : this.driver; },
  get artilleroDe() { return this.asientos[1]?.vehicle === this && this.art ? this.asientos[1] : null; },
  get ocupado() { return !!this.driver || this.asientos.some((s) => s); },
  ocupantes() { return [this.driver, ...this.asientos.slice(1)].filter(Boolean); },
  /** Primer puesto libre, con los que tienen arma primero; -1 si no hay. */
  vacante(armas = false) { for (let i = 1; i < this.asientos.length; i++) if (!this.asientos[i] && (!armas || this.def.puestos[i].arma)) return i; return -1; },
  sienta(s, i) { if (i) this.asientos[i] = s; else this.driver = s; s.vehicle = this; s.asiento = i; if (i === 1 && this.art) { const A = this.art; A.ctrl.aimYaw = A.yaw = this.def.puestos[1].arma.torreta ? this.turretYaw : this.yaw; A.ctrl.aimPitch = 0; A.ctrl.fire = false; A.override = null; } },
  saca(s) { if (this.driver === s) this.driver = null; for (let i = 1; i < this.asientos.length; i++) if (this.asientos[i] === s) this.asientos[i] = null; if (s.asiento === 1 && this.art) this.art.ctrl.fire = false; s.vehicle = null; s.asiento = 0; },

  /** Pivote y boca del arma del artillero, en el mundo. */
  _pivoteArt(out) {
    if (this.panza) { this.panza.userData.gira.updateWorldMatrix(true, false); return out.setFromMatrixPosition(this.panza.userData.gira.matrixWorld); }
    if (this.art.arma.torreta) return this.gun.getWorldPosition(out);
    const b = this.rig.b[this.P.art[1]]; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld);
  },
  bocaArt(out) {
    if (this.panza) { const g = this.panza.userData.sube; g.updateWorldMatrix(true, false); return out.set(this.art.n % 2 ? 0.13 : -0.13, -0.02, -1.15).applyMatrix4(g.matrixWorld); }
    return this._punto(out, this.P.art[2], this.art.n);
  },
  dirArt(out) { const A = this.art; return out.set(-Math.sin(A.yaw) * Math.cos(A.pitch), Math.sin(A.pitch), -Math.cos(A.yaw) * Math.cos(A.pitch)); },
  /** Desde dónde mira el artillero. */
  ojoArt(out) {
    if (this.panza) { this._pivoteArt(out); return this.P.techo ? out.addScaledVector(this.dirArt(_d), -0.62).setY(out.y + 0.3) : out.addScaledVector(this.dirArt(_d), 0.15).setY(out.y + 0.16); }
    return this._punto(out, [this.art.arma.torreta ? this.P.mira : this.P.art[3]], 0);
  },

  _artilleria(dt) {
    const A = this.art; if (!A) return;
    const D = A.arma, s = this.artilleroDe, c = A.ctrl;
    A.cd -= dt; A.golpe = damp(A.golpe, 0, 20, dt); A.quieta = (A.quieta ?? 1) + dt;
    A.calor = Math.max(0, A.calor - dt * (A.trabada ? 0.3 : A.quieta > 0.3 ? 0.34 : 0.05)); if (A.trabada && A.calor < 0.3) A.trabada = false;
    if (D.torreta) { A.yaw = this.turretYaw; A.pitch = this.gunPitch; }
    else {
      const m = s ? A.override ?? { yaw: c.aimYaw, pitch: c.aimPitch } : { yaw: this.yaw + (this.def.fly ? 0 : angDiff(this.turretYaw, this.yaw)), pitch: 0 };
      A.yaw += clamp(angDiff(m.yaw, A.yaw), -D.gira * dt, D.gira * dt); A.pitch = damp(A.pitch, clamp(m.pitch, D.pmin, D.pmax), 14, dt);
    }
    if (!s || !c.fire || A.cd > 0 || A.trabada) return;
    A.cd = 60 / D.rpm; A.n++; A.golpe = 1; A.quieta = 0; A.calor += D.calor ?? 0;
    const war = this.war, yo = s.isPlayer; if (A.calor >= 1) { A.trabada = true; A.calor = 1; war.sound('vapor', this.pos, yo); }
    if (D.torreta) { this._mgN = A.n; this.aimDir(_b); this._salida(_a, 'coax'); this.recoil = Math.max(this.recoil, 0.4); } else { this.dirArt(_b); this.bocaArt(_a); }
    if (yo && A.aimPoint) { _c.copy(A.aimPoint).sub(_a).normalize(); if (_c.dot(_b) > 0.97) _b.copy(_c); }
    const e = D.spread * (1 + A.calor) + (yo ? 0 : 0.01);
    _b.x += (Math.random() - 0.5) * 2 * e; _b.y += (Math.random() - 0.5) * 2 * e; _b.z += (Math.random() - 0.5) * 2 * e; _b.normalize();
    war.bullet({ origin: _a, dir: _b, dmg: D.dmg, range: 260, shooter: s, team: this.team, cannon: true, liviano: true, skip: this, weapon: 'Artillero del ' + this.name, vehicle: this, tracer: A.n % 2 === 0 });
    war.boca('pesada', _a, _b, this); war.sound('mg', _a, yo); if (!this.def.fly) war.vaina(_a.addScaledVector(_b, -0.8), A.yaw, 1.4);
  },

  _animarArt(dt) {
    const A = this.art; if (!A || A.arma.torreta) return;
    const base = this.def.fly ? this.yaw : this.turretYaw, y = angDiff(A.yaw, base);
    if (this.panza) { const u = this.panza.userData; u.gira.rotation.y = y; u.sube.rotation.x = A.pitch - this.pitch * Math.cos(y); u.sube.position.z = A.golpe * 0.05; return; }
    const B = this.rig.b, [ky, kp] = this.P.art, inc = A.pitch - (this.def.fly ? this.pitch * Math.cos(y) : this.pitch * Math.cos(angDiff(A.yaw, this.yaw)));
    if (this.def.fly && !this.artilleroDe) return;     // la torreta de la nave la usa el piloto, mirando al frente
    if (ky === kp) B[ky].quaternion.setFromEuler(_e.set(inc, y, 0, 'YXZ')).multiply(this._r0[ky].q);
    else { B[ky].quaternion.setFromEuler(_e.set(0, y, 0)).multiply(this._r0[ky].q); B[kp].quaternion.setFromAxisAngle(_X, inc).multiply(this._r0[kp].q); }
  },

  /** Si el que manejaba se fue, un bot de a bordo toma el volante. */
  _relevo(dt) {
    if (this.driver) { this.solo = 0; return; }
    if (this.solo < 0) { this.solo = Math.min(0, this.solo + dt); return; }          // el jugador se bajó hace un ratito: todavía es suyo
    if (this.asientos.length < 2) { this.solo = 0; return; }
    if ((this.solo = (this.solo ?? 0) + dt) < 0.9) return;
    const s = this.asientos.find((q) => q?.isBot); if (s) { this.saca(s); this.sienta(s, 0); this.solo = 0; }
  },
};

/** Torreta del artillero para los modelos que no la traen: colgada de la panza de una nave o parada en el techo de un tanque, con escudo. */
function afuste(mat, techo) {
  const g = new THREE.Group(), gira = new THREE.Group(), sube = new THREE.Group(); g.position.set(0, -0.32, -0.35);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(techo ? 0.3 : 0.36, techo ? 0.36 : 0.3, 0.14, 24), mat)); gira.position.y = techo ? 0.34 : -0.1;
  const M = (geo, x, y, z) => { const m = new THREE.Mesh(geo.translate(x, y, z), mat); m.userData.owNoShadow = true; return m; };
  if (techo) {
    gira.add(M(new THREE.CylinderGeometry(0.09, 0.13, 0.3, 16), 0, -0.2, 0));
    for (const s of [-1, 1]) { const p = M(new THREE.BoxGeometry(0.34, 0.56, 0.035), 0, 0, 0); p.position.set(s * 0.34, 0.05, -0.36); p.rotation.y = s * -0.42; gira.add(p); }
  } else gira.add(M(new THREE.SphereGeometry(0.26, 20, 12, 0, 6.3, 1.2, 2), 0, 0.05, 0));
  for (const s of [-1, 1]) {
    gira.add(M(new THREE.BoxGeometry(0.05, 0.26, 0.34), s * 0.25, -0.06, 0));
    sube.add(M(new THREE.CylinderGeometry(0.03, 0.036, 1.0, 12).rotateX(Math.PI / 2), s * 0.13, -0.02, -0.62), M(new THREE.CylinderGeometry(0.046, 0.046, 0.16, 12).rotateX(Math.PI / 2), s * 0.13, -0.02, -1.08), M(new THREE.BoxGeometry(0.12, 0.15, 0.46), s * 0.13, -0.02, -0.02));
  }
  gira.add(sube); g.add(gira); g.userData = { gira, sube };
  return g;
}

/* ================================================================ bots */

export function artillero(bot, dt) {
  const v = bot.vehicle, w = bot.war, A = v.art, c = A.ctrl, D = A.arma, sk = w.niveles[bot.team], over = w.errorDe(bot.team);
  bot.pos.copy(v.pos); bot.vel.copy(v.vel); bot.yaw = A.yaw; c.fire = false;
  const T = bot.target?.alive ? bot.target : null;
  if (T && bot.lostT < 0.3) bot.seenT += dt; else if (bot.lostT > 1.5) bot.seenT = 0;
  if (T && bot.lostT < 2) {
    v._pivoteArt(_a);
    _b.copy(T.pos); _b.y += T.isVehicle ? (T.def.fly ? 0 : 1) : T.crouched ? 0.7 : 1.1;
    bot.errT = (bot.errT ?? 0) - dt;
    if (bot.errT <= 0) { bot.errT = 0.6; const e = 0.75 * sk.sigma * (1 + over) * (T.isPlayer || T.driver?.isPlayer ? 1.35 : 1) * (1 + Math.abs(v.speed) * 0.04); bot.ex = (w.rnd() - 0.5) * 2 * e; bot.ey = (w.rnd() - 0.5) * 1.3 * e; }
    c.aimYaw = Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)) + bot.ex; c.aimPitch = Math.atan2(_b.y - _a.y, Math.hypot(_b.x - _a.x, _b.z - _a.z)) + bot.ey;
    const ok = c.aimPitch > D.pmin - 0.05 && c.aimPitch < D.pmax + 0.05;
    c.fire = ok && Math.abs(angDiff(c.aimYaw, A.yaw)) < 0.05 && Math.abs(c.aimPitch - A.pitch) < 0.07 && bot.seenT > sk.react * 1.2 * (1 + over) && bot.lostT < 0.35 && A.calor < 0.85 && Math.sin(w.time * 2.5 + bot.stand * 9) > -0.4 && !T.pesado;
  } else { c.aimYaw = (bot.peligro && w.time - bot.peligro.t < 4 ? Math.atan2(-(bot.peligro.x - v.pos.x), -(bot.peligro.z - v.pos.z)) : (v.def.fly ? v.yaw : v.yaw) + Math.sin(w.time * 0.45 + bot.stand * 20) * 1.2); c.aimPitch = v.def.fly ? -0.35 : 0; }
  if (v.hp < v.def.hp * 0.13 && !v.def.fly && w.rnd() < dt * 0.4) w.exitVehicle(bot);
}

/** Viaja y baja cerca de un punto por tomar, o si el vehículo está por reventar. */
export function acompanante(bot, dt) {
  const v = bot.vehicle, w = bot.war; bot.pos.copy(v.pos); bot.vel.copy(v.vel); bot.yaw = v.yaw; bot.viaje = (bot.viaje ?? 0) + dt;
  if (v.def.fly && !v.ground && v.alt > 3.5) return;
  if (bot.squad.mia && v.driver && (v.conJefe || v.driver.isPlayer) && v.hp > v.def.hp * 0.25) { bot.viaje = 0; return; }       // va con el jugador: baja cuando él baje o se lo pida
  const f = w.flags.find((q) => q.owner !== bot.team && Math.hypot(q.x - v.pos.x, q.z - v.pos.z) < 24);
  if ((f && Math.abs(v.speed) < 13) || v.hp < v.def.hp * 0.25 || bot.viaje > 45 || (!v.driver && bot.viaje > 2)) { if (f) { bot.squad.goal === f.id || (bot.squad.members[0] === bot && (bot.squad.goal = f.id)); } bot.viaje = 0; bot.subeT = w.time + 25; w.exitVehicle(bot); }
}

/** A pie y lejos del objetivo: si pasa un vehículo propio con lugar, se sube. */
export function subirse(bot) {
  const w = bot.war; if (bot.squad.mia && bot.squad.orden.tipo !== 'libre' && !bot.squad.lejos) return; if (w.time < (bot.subeT ?? 0)) return; bot.subeT = w.time + 1.2;
  const G = w.flagById[bot.squad.goal]; if (!G || Math.hypot(G.x - bot.pos.x, G.z - bot.pos.z) < 60) return;
  for (const v of w.vehicles) {
    if (!v.alive || v.team !== bot.team || v.def.fija || !v.driver || v.asientos.length < 2 || Math.abs(v.speed) > 4.5 || (v.def.fly && (!v.ground || !v.driver.isPlayer)) || v.pos.distanceToSquared(bot.pos) > 81) continue;
    const i = v.driver.isPlayer || v.kind === 'explorador' ? v.vacante() : v.vacante(true); if (i > 0) { bot.viaje = 0; w.enterVehicle(bot, v, i); return; }
  }
}
