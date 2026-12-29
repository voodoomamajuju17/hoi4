import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { fortificar } from './fortificaciones.js';
import { clamp, clamp01, damp, lerp, angDiff } from './noise.js';

/**
 * Armas fijas: ametralladora pesada, obús y antiaéreo. No tienen dueño: las usa el primero que llega y, mientras las usa,
 * son de su bando. El artillero va afuera: se lo puede bajar sin romper el arma.
 */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _u = new THREE.Vector3();
export const G_OBUS = 22;

/** Tiro curvo de `o` a `d`: cuanto más cerca, más empinado. Deja la dirección en `out` y devuelve { v, t, th }. */
export function tiroCurvo(o, d, out, g = G_OBUS) {
  const dx = d.x - o.x, dz = d.z - o.z, R = Math.max(12, Math.hypot(dx, dz)), th = lerp(1.13, 0.8, clamp01(R / 320));
  const t = Math.sqrt(Math.max(0.2, (2 * (R * Math.tan(th) - (d.y - o.y))) / g)), v = R / (Math.cos(th) * t);
  out.set((dx / R) * Math.cos(th), Math.sin(th), (dz / R) * Math.cos(th));
  return { v, t, th };
}

export class Fija extends Vehicle {
  get team() { return this.driver ? this.driver.team : null; }
  set team(_) { /* es de quien la usa */ }

  spawn() {
    super.spawn();
    this.libre = true; this.calor = 0; this.trabada = false; this.tiro = 0; this.alcance = 120; this.destino ??= new THREE.Vector3(); this.impacto = null; this.lleno = 1;
  }

  /** Lugar del artillero, en el mundo. */
  asiento(out) {
    const [x, y, z] = this.P.asiento, s = Math.sin(this.turretYaw), c = Math.cos(this.turretYaw);
    return out.set(this.pos.x + x * c + z * s, this.pos.y + y, this.pos.z - x * s + z * c);
  }
  /** Dónde pararse para subir. */
  acceso(out) { const s = Math.sin(this.home[2]), c = Math.cos(this.home[2]), d = this.def.hz + 0.75; return out.set(this.pos.x + s * d, this.pos.y, this.pos.z + c * d); }

  _drive(dt, c) {
    const D = this.def, aim = this.override ?? { yaw: c.aimYaw, pitch: c.aimPitch };
    let yaw = aim.yaw, pitch = aim.pitch;
    if (!this.driver) { yaw = this.turretYaw; pitch = D.indirecto ? 0.35 : 0; }
    if (D.indirecto && this.driver) {
      if (this.driver.isPlayer) this._apuntar(c);
      this.muzzle(_a); const s = tiroCurvo(_a, this.destino, _b); this.sol = s; yaw = Math.atan2(-_b.x, -_b.z); pitch = s.th;
    }
    if (D.arco) yaw = this.home[2] + clamp(angDiff(yaw, this.home[2]), -D.arco, D.arco);
    const dy = angDiff(yaw, this.turretYaw), paso = D.turret * dt;
    this.gira = Math.abs(dy) > 0.01 ? Math.min(1, Math.abs(dy) * 4) : 0;
    this.turretYaw += D.arco ? clamp(angDiff(yaw, this.home[2]) - angDiff(this.turretYaw, this.home[2]), -paso, paso) : clamp(dy, -paso, paso);
    this.gunPitch = damp(this.gunPitch, clamp(pitch, D.pmin, D.pmax), D.indirecto ? 3 : 14, dt);
    this.lista = Math.abs(dy) < 0.03 && Math.abs(this.gunPitch - pitch) < 0.04;
    this.quieta = (this.quieta ?? 0) + dt;             // se enfría de verdad al soltar el gatillo
    this.calor = Math.max(0, this.calor - dt * (this.trabada ? 0.3 : this.quieta > 0.3 ? 0.34 : 0.05)); if (this.trabada && this.calor < 0.3) this.trabada = false;
    this.lleno = damp(this.lleno, this.cdShell > 0 ? 0 : 1, 6, dt);
  }

  /** Obús del jugador: el rumbo sale de la cámara y el alcance, de subir o bajar la mira. */
  _apuntar(c) {
    const w = this.war.world, H = w.map.half - 4, s = Math.sin(c.aimYaw), k = Math.cos(c.aimYaw);
    let R = this.alcance;
    for (const [p, d] of [[this.pos.x, -s], [this.pos.z, -k]]) if (Math.abs(d) > 1e-4) R = Math.min(R, (Math.sign(d) * H - p) / d);
    R = Math.max(R, 20);
    const x = this.pos.x - s * R, z = this.pos.z - k * R;
    this.destino.set(x, Math.max(w.floor(x, z), w.map.sea ?? -99), z); this.impacto = this.destino;
  }

  _place(dt) {
    this.pitch = this.roll = 0;
    this.quat.setFromAxisAngle(_u.set(0, 1, 0), this.yaw);
    this._animar(dt);
    this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    this.root.updateMatrixWorld(true);
    this.collider.setMatrix(this._mc ??= new THREE.Matrix4().compose(_a.copy(this.pos).setY(this.pos.y + this.def.hy), this.quat, _b.set(1, 1, 1)));
  }

  _weapons(dt, c) {
    const D = this.def, war = this.war, quien = this.driver, yo = quien.isPlayer;     // lo que revienta cerca puede matar al que tira
    if (D.indirecto) {
      if (!c.fire || this.cdShell > 0 || !this.lista) return;
      this.cdShell = D.shell.cd; this.recoil = 1; const M = this.bala;
      this.muzzle(_a); const s = tiroCurvo(_a, this.destino, _b);
      war.launch({ kind: 'proyectil', pos: _a, dir: _b, speed: s.v, dmg: M.dmg, r: M.r, humo: M.humo, team: this.team, owner: this.driver, grav: G_OBUS, from: this, caida: this.destino, vuelo: s.t, fuse: 14 });
      war.boca('obus', _a, _b, this); war.sound('obus', _a, yo);
      for (let i = 0; i < 9; i++) { const a = this.turretYaw + (i - 4) * 0.4, x = -Math.sin(a), z = -Math.cos(a); war.polvo(_c.set(this.pos.x + x * 2.4, this.pos.y + 0.2, this.pos.z + z * 2.4), _u.set(x * 9, 0, z * 9), 1.3); }
      return;
    }
    if (!c.fire || this.cdMg > 0 || this.trabada) return;
    this.cdMg += 60 / D.mg.rpm; if (this.cdMg < 0) this.cdMg = 0;
    this.recoil = 1; this.quieta = 0; this.calor += D.mg.calor;
    if (this.calor >= 1) { this.trabada = true; this.calor = 1; war.sound('vapor', this.pos, yo); }
    this.aimDir(_b); this.muzzle(_a);
    const s = D.mg.spread * (1 + this.calor) + (yo ? 0 : 0.006);
    _b.x += (Math.random() - 0.5) * 2 * s; _b.y += (Math.random() - 0.5) * 2 * s; _b.z += (Math.random() - 0.5) * 2 * s; _b.normalize();
    this._mgN = (this._mgN ?? 0) + 1;
    const M = this.kind === 'aa' ? this.bala : null;
    if (M?.prox && this._flak(_a, _b)) { /* la espoleta de proximidad ya hizo lo suyo */ }
    else war.bullet({ origin: _a, dir: _b, dmg: D.mg.dmg * (M?.k ?? 1), range: 280, shooter: this.driver, bot: this.driver.isBot ? this.driver : null, team: this.team, cannon: true, liviano: this.kind === 'mg', skip: this, weapon: this.kind === 'aa' ? 'Antiaéreo' : 'Ametralladora fija', vehicle: this, tracer: this.kind === 'aa' || this._mgN % 2 === 0 });
    war.boca(this.kind, _a, _b, this); war.sound(this.kind === 'aa' ? 'flak' : 'pesada', _a, yo);
    if (this.kind === 'mg' || this._mgN % 2) war.vaina(this._punto(_c, this.P.expulsa, this._mgN), this.turretYaw, this.kind === 'aa' ? 2.4 : 1.5);
    if (quien.view) quien.view.kick = 0.7;
  }

  /** Los proyectiles antiaéreos estallan cerca del blanco. Devuelve true si encontró uno. */
  _flak(o, d) {
    const war = this.war, quien = this.driver;
    let best = null, bm = 5.5, bt = 0;
    for (const v of war.vehicles) {
      if (!v.alive || !v.def.fly || !v.viva || v.team === this.team) continue;
      const t = _c.copy(v.pos).sub(o).dot(d); if (t < 12 || t > 300) continue;
      const m = _c.copy(o).addScaledVector(d, t).distanceTo(v.pos);
      if (m < bm) { bm = m; best = v; bt = t; }
    }
    for (const v of war.drones) { if (!v.alive || v.team === this.team) continue; const t = _c.copy(v.c).sub(o).dot(d); if (t < 8 || t > 200) continue; const m = _c.copy(o).addScaledVector(d, t).distanceTo(v.c); if (m < Math.min(bm, 3)) { bm = m; best = v; bt = t; } }
    if (best && war.phys.lineOfSight(o, best.c ?? best.pos, war.phys.MASK.WORLD)) {
      _c.copy(o).addScaledVector(d, bt - Math.random() * 3);
      war.fx.tracer?.(o, _c, 420); war.flak(_c);
      const k = this.def.mg.dmg * best.def.armor.cannon * (1 - bm / 7) * (quien.isPlayer ? 1 : 0.8);
      best.golpear(k, 'onda', quien, null, _c);
      if (quien.isPlayer) { war.ctx.events.emit('war:hit', { vehicle: true, kill: !best.alive }); war.audio.ui?.('hitmarker', 0.7); }
      return true;
    }
    if (d.y > 0.12 && Math.random() < 0.3) war.flak(_c.copy(o).addScaledVector(d, 120 + Math.random() * 110));
    return false;
  }

  dispose() { super.dispose(); }
}

/* ================================================================ bots */

const T = { x: 0, z: 0 };

/** ¿Le conviene a este bot usar alguna de las armas fijas que tiene cerca? */
export function buscarPuesto(bot) {
  const w = bot.war;
  if (w.time < (bot.puestoT ?? 0)) return null;
  bot.puestoT = w.time + 1.5 + w.rnd();
  for (const v of w.vehicles) {
    if (!v.def.fija || !v.alive || v.driver || (v.pedida && v.pedida.alive && v.pedida !== bot && v.pedida.quiere === v)) continue;
    const d = Math.hypot(v.pos.x - bot.pos.x, v.pos.z - bot.pos.z);
    if (d > (v.kind === 'aa' ? 24 : 15)) continue;
    let k = 0;
    if (v.kind === 'aa') k = w.vehicles.some((q) => q.alive && q.def.fly && q.viva && q.team !== bot.team && q.pos.distanceTo(v.pos) < 210) ? 0.8 : 0;
    else if (v.kind === 'mg') k = bot.cls === 'antitanque' || bot.cls === 'tirador' ? 0.12 : 0.34;
    else k = w.blancoObus(v, bot.team) ? 0.4 : 0;
    if (w.rnd() > k) continue;
    v.acceso(_a); if (!w.world.nav.clear(bot.pos.x, bot.pos.z, _a.x, _a.z)) continue;
    v.pedida = bot; return v;
  }
  return null;
}

/** El bot en el puesto: apunta, tira y decide cuándo irse. */
export function servir(bot, dt) {
  const v = bot.vehicle, w = bot.war, c = v.ctrl, sk = w.niveles[bot.team], over = w.errorDe(bot.team);
  v.asiento(bot.pos); bot.vel.set(0, 0, 0); bot.yaw = v.turretYaw; bot.aimPitch = v.def.indirecto ? 0 : v.gunPitch * 0.4; bot.sprinting = bot.crouched = false;
  bot.regenT += dt; bot.puestoN = (bot.puestoN ?? 0) + dt;
  c.fire = false;
  const O = bot.target?.alive ? bot.target : null;
  if (O && bot.lostT < 0.3) { bot.seenT += dt; bot.puestoN = Math.min(bot.puestoN, 4); } else if (bot.lostT > 1.5) bot.seenT = 0;
  let irse = bot.puestoN > (v.kind === 'mg' ? 13 : 10);
  if (v.def.indirecto) {
    if (v.cdShell < 0.6 && w.time > (bot.obT ?? 0)) {
      bot.obT = w.time + 2.4; const B = w.blancoObus(v, bot.team);
      if (B) { const e = 5 + sk.sigma * 150 * (1 + over); v.destino.set(B.x + (w.rnd() - 0.5) * 2 * e, 0, B.z + (w.rnd() - 0.5) * 2 * e); v.destino.y = w.world.floor(v.destino.x, v.destino.z); bot.obuses = (bot.obuses ?? 0) + 1; bot.puestoN = 0; } else bot.obuses = 99;
    }
    if (v.muni) v.cambiaMuni(0);
    c.fire = v.lista && v.cdShell <= 0 && bot.obuses < 90 && w.time > (bot.obT ?? 0) - 1.4;
    irse = bot.obuses > 7 || (O && O.pos.distanceTo(v.pos) < 26);
  } else if (O && bot.lostT < 2) {
    if (v.kind === 'aa') v.cambiaMuni(O.isVehicle && !O.def.fly ? 1 : 0);
    v.gun.getWorldPosition(_a); _b.copy(O.pos); _b.y += O.isVehicle ? (O.def.fly ? 0 : 1) : O.crouched ? 0.7 : 1.1;
    if (O.def?.fly) _b.addScaledVector(O.vel, 0.05);
    bot.errT = (bot.errT ?? 0) - dt;
    const e = (v.kind === 'aa' ? 0.75 : 0.62) * sk.sigma * (1 + over) * (O.isPlayer || O.driver?.isPlayer ? 1.35 : 1);
    if (bot.errT <= 0) { bot.errT = 0.55; bot.ex = (w.rnd() - 0.5) * 2 * e; bot.ey = (w.rnd() - 0.5) * 1.2 * e; }
    c.aimYaw = Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)) + bot.ex; c.aimPitch = Math.atan2(_b.y - _a.y, Math.hypot(_b.x - _a.x, _b.z - _a.z)) + bot.ey;
    const fuera = v.def.arco && Math.abs(angDiff(c.aimYaw, v.home[2])) > v.def.arco + 0.05;
    if (fuera) bot.puestoN += dt * 3;
    c.fire = !fuera && Math.abs(angDiff(c.aimYaw, v.turretYaw)) < 0.05 && Math.abs(c.aimPitch - v.gunPitch) < 0.06 && bot.seenT > sk.react * (1 + over) && bot.lostT < 0.35 && v.calor < 0.9 && Math.sin(w.time * 2.3 + bot.stand * 9) > (v.kind === 'aa' ? -0.75 : -0.35) && !(O.pesado && v.kind === 'mg');
  } else { c.aimYaw = v.home[2] + Math.sin(w.time * 0.5 + bot.stand * 20) * 0.5; c.aimPitch = v.kind === 'aa' ? 0.35 : 0; }
  // que no abandone el puesto si el punto está peleado, pero sí si el escuadrón se fue lejos
  if (irse || (v.hp < v.def.hp * 0.2 && w.rnd() < dt)) { w.exitVehicle(bot); bot.puestoN = 0; bot.obuses = 0; bot.quiere = null; bot.puestoT = w.time + 22 + w.rnd() * 20; }
}

/* =========================================================== ubicación */

/**
 * Elige dónde va cada arma: terreno parejo, libre de obstáculos y con campo de tiro hacia el enemigo. Corre al construir el
 * mapa, antes de la navegación, así los bots ya saben rodearlas. También ubica la rampa de los aviones.
 */
export function ubicar(kit, map, terrain, plan = null) {
  const L = [], fijo = [], rampas = {}, mar = map.sea != null && !map.ice ? map.sea : map.ice ? map.sea : -99;
  const cajas = kit.nav.filter((o) => o.y1 - o.y0 > 0.4);
  const dist = (o, x, z) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z, a = Math.abs(dx * c - dz * s) - o.hx, b = Math.abs(dx * s + dz * c) - o.hz; return Math.hypot(Math.max(a, 0), Math.max(b, 0)); };
  const local = (B, lx, lz) => { const c = Math.cos(B.yaw), s = Math.sin(B.yaw); return [B.x + lx * c + lz * s, B.z - lx * s + lz * c]; };
  for (const t of ['oeste', 'este']) for (const [a, b, r] of [[-8, -8, 5], [8, -8, 5], [0, -8, 5], [0, 19, 7.4], [5, 1, 3]]) { const [x, z] = local(map.bases[t], a, b); fijo.push({ x, z, r }); }
  // grilla de 8 m: cada celda sabe qué cajas puede tener a menos de 8 m, así no hay que mirarlas todas
  const G = new Map(), clave2 = (x, z) => (Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8) + 512, NADA = [];
  for (const o of cajas) { const R = o.hx + o.hz + 8; for (let i = Math.floor((o.x - R) / 8); i <= Math.floor((o.x + R) / 8); i++) for (let j = Math.floor((o.z - R) / 8); j <= Math.floor((o.z + R) / 8); j++) { const k = (i + 512) * 1024 + j + 512; let l = G.get(k); if (!l) G.set(k, (l = [])); l.push(o); } }
  const cerca = (x, z) => G.get(clave2(x, z)) ?? NADA;
  const parejo = (x, z, r) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i === 8 ? 0 : r, y = terrain.height(x + Math.cos(a) * q, z + Math.sin(a) * q); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [hi - lo, lo]; };
  const libre = (x, z, r) => { for (const o of cerca(x, z)) if (Math.hypot(o.x - x, o.z - z) < o.hx + o.hz + r && dist(o, x, z) < r) return false; for (const f of fijo) if (Math.hypot(f.x - x, f.z - z) < f.r + r) return false; return true; };
  const campo = (x, z, yaw, y, h) => { let m = 0; for (const da of [-0.5, -0.25, 0, 0.25, 0.5]) for (let d = 2; d < 60; d += d < 8 ? 2 : 4) { const px = x - Math.sin(yaw + da) * d, pz = z - Math.cos(yaw + da) * d; if (terrain.height(px, pz) > y + h + d * 0.02) { m += (60 - d) / 60; break; } if (d < 26 && cerca(px, pz).some((o) => o.y1 > y + h && dist(o, px, pz) < 0.6)) { m += (60 - d) / 60; break; } } return m; };
  const poner = (kind, cx, cz, r0, r1, yaw, bando, R, clave) => {
    let best = null, bs = 1e9;
    for (let r = r0; r <= r1; r += 1.5) for (let i = 0; i < 28; i++) {
      const a = i * 0.2244 + r, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.max(Math.abs(x), Math.abs(z)) > map.half - 12) continue;
      const [e, lo] = parejo(x, z, R * 0.85); if (e > (kind === 'obus' ? 0.85 : 0.12 + R * 0.13) || lo < mar + 0.35) continue;
      if (!libre(x, z, R)) continue;
      const s = e * 3 + campo(x, z, yaw, lo + e, kind === 'mg' ? 1 : 2.4) * 1.6 + Math.abs(r - (r0 + r1) / 2) * 0.05;
      if (s < bs) { bs = s; best = { kind, x, z, yaw, bando, y: lo + e * 0.5, clave }; }
    }
    if (!best) return null;
    L.push(best); fijo.push({ x: best.x, z: best.z, r: R });
    const F = (a, b) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [best.x + a * c + b * s, best.z - a * s + b * c]; };
    const bolsas = kind === 'mg' ? [[0, -1.55, 2.6, 0, 4], [-1.65, -0.75, 1.7, 1.05, 3], [1.65, -0.75, 1.7, -1.05, 3]] : kind === 'aa' ? [[0, -2.75, 3.2, 0, 3], [-2.5, -1.2, 2.6, 1.1, 3], [2.5, -1.2, 2.6, -1.1, 3]] : [[-1.7, -3.2, 2.6, 0.45, 3], [1.7, -3.2, 2.6, -0.45, 3]];
    for (const [a, b, l, g, n] of bolsas) { const [x, z] = F(a, b); kit.sandbags(x, z, l, yaw + g, n); }
    const h = { mg: 0.45, aa: 0.8, obus: 1.35 }[kind];
    kit.nav.push({ x: best.x, z: best.z, hx: h, hz: h, yaw, y0: best.y, y1: best.y + 1.3 });
    return best;
  };
  for (const [t, o] of [['oeste', 'este'], ['este', 'oeste']]) {
    const B = map.bases[t], E = map.bases[o];
    rampas[t] = rampa(kit, map, terrain, B, cajas, dist, local, parejo, libre, fijo);
    const frente = Math.atan2(-(E.x - B.x), -(E.z - B.z));
    let p = local(B, -12, 16); if (!plan || plan[t].obus) { const q = poner('obus', p[0], p[1], 0, 24, frente, t, 2.8, t); if (q && plan) q.contado = true; }
    p = local(B, 12, 16); poner('aa', p[0], p[1], 0, 13, frente, t, 2.4, t);
  }
  if (map.capital) { for (const f of map.fijas ?? []) L.push({ ...f, y: terrain.height(f.x, f.z) }); return { fijas: L, rampas, fortines: null }; }
  const medio = map.flags.reduce((a, f) => a + Math.abs(f.x), 0) / map.flags.length;
  map.flags.forEach((f, i) => {
    const lado = f.x < 0 ? 'oeste' : 'este', centro = Math.abs(f.x) < medio * 0.4;
    for (const t of centro ? ['oeste', 'este'] : [lado]) {
      const E = map.bases[t === 'oeste' ? 'este' : 'oeste'], yaw = Math.atan2(-(E.x - f.x), -(E.z - f.z));
      poner('mg', f.x - Math.sin(yaw) * (centro ? 5 : 3), f.z - Math.cos(yaw) * (centro ? 5 : 3), 4, 15, yaw, t, 1.9, f.id);
      if (!plan && !centro && i % 2 === (t === 'oeste' ? 0 : 1)) poner('aa', f.x, f.z, 8, 20, yaw, t, 2.6, f.id);
    }
    if (centro && !plan) { const t = map.seed % 2 ? 'oeste' : 'este'; poner('obus', f.x, f.z, 10, 24, Math.atan2(f.x - map.bases.oeste.x, f.z - map.bases.oeste.z) + (t === 'oeste' ? 0 : Math.PI), t, 3.2, f.id); }
  });
  // con ejércitos, el que defiende pone lo suyo: los obuses que sobran detrás de sus puntos y los antiaéreos en los de adelante
  if (plan?.def) {
    const t = plan.def, E = map.bases[t === 'oeste' ? 'este' : 'oeste'], P = plan[t], prop = map.flags.filter((f) => (f.x < 0 ? 'oeste' : 'este') === t || Math.abs(f.x) < medio * 0.4).sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z));
    const mete = (kind, n, L2, r0, r1, R) => { for (let v = 0; v < 2 && n > 0; v++) for (const f of L2) { if (n <= 0) break; const q = poner(kind, f.x, f.z, r0, r1 + v * 8, Math.atan2(-(E.x - f.x), -(E.z - f.z)), t, R, f.id); if (q) { q.contado = true; n--; } } };
    mete('aa', P.aa, prop, 8, 20, 2.6); mete('obus', P.obus - 1, [...prop].reverse(), 10, 24, 3.2);
  }
  const fortines = fortificar(kit, map, terrain, { libre, parejo, campo, fijo }, L, plan);
  return { fijas: L, rampas, fortines };
}

export const RAMPA = { inclina: 0.3, largo: 11 };
/** Rampa de lanzamiento: busca un lugar de la base con la salida despejada y arma los rieles. */
function rampa(kit, map, terrain, B, cajas, dist, local, parejo, libre, fijo) {
  let best = null, bs = 1e9;
  const tan = Math.tan(RAMPA.inclina);
  for (let lx = -30; lx <= 30; lx += 3) for (let lz = -12; lz <= 33; lz += 3) for (const da of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.4, -1.4]) {
    const [x, z] = local(B, lx, lz), yaw = B.yaw + da, s = Math.sin(yaw), c = Math.cos(yaw);
    if (Math.max(Math.abs(x), Math.abs(z)) > map.half - 9) continue;
    const [e, lo] = parejo(x, z, 5); if (e > 0.7 || (map.sea != null && lo < map.sea + 0.4)) continue;
    let mal = 0;
    for (let d = -5; d <= 6 && !mal; d += 2.6) for (const w of [-4.4, -1.5, 1.5, 4.4]) if (!libre(x + w * c - d * -s, z - w * s + d * c, Math.abs(w) > 4 ? 0.6 : 1)) { mal = 1; break; }
    if (mal) continue;
    let choca = 0;                                     // la trepada tiene que pasar por arriba de todo
    for (let d = 6; d < 90 && choca < 2; d += 4) { const y = lo + 1 + d * tan * 0.95 - 2; for (const w of [-4.8, 0, 4.8]) { const px = x - s * d + w * c, pz = z - c * d - w * s; if (terrain.height(px, pz) > y - 0.4) choca += 2; else if (cajas.some((o) => o.y1 > y && dist(o, px, pz) < 0.5)) choca += 1.2; } }
    if (choca >= 2) continue;
    const q = Math.abs(da) * 3 + Math.hypot(lx, lz) * 0.12 + e * 3 + choca * 2;
    if (q < bs) { bs = q; best = { x, z, yaw, y: lo }; }
  }
  if (!best) { const [x, z] = local(B, 0, 30); return { x, z, yaw: B.yaw, y: terrain.height(x, z), sin: true }; }
  const { x, z, yaw } = best, F = (a, b) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + a * c + b * s, z - a * s + b * c]; }, L = RAMPA.largo, y = (best.y = terrain.height(x, z)), alto = L * Math.sin(RAMPA.inclina);
  if (kit.building) {
    const O = { nav: false, collide: false };
    for (const a of [-0.75, 0.75]) {                   // rieles, travesaños y patas
      const g = new THREE.BoxGeometry(0.16, 0.24, L), m = new THREE.Matrix4().compose(new THREE.Vector3(...((p) => [p[0], y + alto / 2 + 0.1, p[1]])(F(a, 0))), new THREE.Quaternion().setFromEuler(new THREE.Euler(RAMPA.inclina, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
      kit.geo('metal', g, m, { collide: false });
      for (const f of [-0.42, -0.1, 0.22]) { const h = alto * (0.5 - f), [px, pz] = F(a, f * L * Math.cos(RAMPA.inclina)); if (h > 0.3) kit.box('rust', px, y - 0.4, pz, 0.14, h + 0.4, 0.14, yaw, O); }
    }
    for (let i = 0; i < 9; i++) { const f = -0.46 + i * 0.115, [px, pz] = F(0, f * L * Math.cos(RAMPA.inclina)); kit.box('rust', px, y + alto * (0.5 - f) - 0.02, pz, 1.7, 0.1, 0.16, yaw, O); }
    const [qx, qz] = F(0, L * 0.52); kit.box('dark', qx, y - 0.4, qz, 3.4, 0.62, 1.6, yaw, O);
    kit.nav.push({ x, z, hx: 1.2, hz: L / 2, yaw, y0: y, y1: y + 2 });
  }
  fijo.push({ x, z, r: 7 });
  return best;
}
