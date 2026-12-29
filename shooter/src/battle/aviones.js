import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { RAMPA } from './fijas.js';
import { clamp, clamp01, damp, lerp, angDiff } from './noise.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * Aviones: uno por facción. Unos tiran bombas en pasada nivelada (el Carancho) y otros misiles que siguen al blanco (la Saeta, el Fulmen).
 * Salen de una rampa con cohetes de despegue y no aterrizan: se salta en paracaídas o se cae. El morro persigue a la mira
 * inclinándose en la curva, con el acelerador entre el mínimo de sustentación y el máximo.
 */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _Y = new THREE.Vector3(0, 1, 0);
export const G_BOMBA = 15;
const DESPEGUE = 2.3;

export class Avion extends Vehicle {
  spawn() {
    super.spawn();
    const R = this.war.world.rampas?.[this.bando];
    this.pitch = RAMPA.inclina; this.sale = 0; this.gas = 0.7; this.volando = false; this.vuelta = 0; this.impacto = null; this.fijado = null; this.fijando = 0; this.recarga = 0; this.giro = 0;
    this.pos.y = (R?.y ?? this.war.world.floor(this.pos.x, this.pos.z)) + RAMPA.largo * Math.sin(RAMPA.inclina) * 0.5 + 0.24 + this.def.panza;
    this.ground = true; this._place(1);
  }

  get bombardea() { return FACCIONES[this.bando].avion === 'bombas'; }
  forward(out) { return out.set(0, 0, -1).applyQuaternion(this.quat); }

  _suelo(x, z) { const w = this.war.world, h = w.map.half; return Math.max(Math.abs(x) < h - 3 && Math.abs(z) < h - 3 ? w.floor(x, z) : w.height(x, z), w.map.sea ?? -99); }

  _fly(dt, c) {
    const D = this.def, w = this.war.world, on = !!this.driver;
    if (!this.volando) {
      this.rpm = damp(this.rpm ?? 0, on ? 1 : 0, on ? 3 : 0.8, dt); this.alt = 0;
      if (!on) { this.sale = 0; return; }
      if ((this.sale += dt) < 0.55) return;            // los motores toman vueltas
      this.volando = true; this.ground = false; this.sale = 0; this.speed = 5;
      this.war.sound('cohete', this.pos, this.driver.isPlayer); this.war.humareda(this.pos, 1.6);
      if (this.driver.isPlayer) c.aimYaw = this.yaw;
    }
    this.sale += dt;
    const lanza = this.sale < DESPEGUE, H = w.map.half;
    if (!on) { c.aimYaw = this.yaw; c.aimPitch = -0.5; this.gas = 0.2; }        // sin piloto se viene abajo
    // afuera del mapa el avión pega la vuelta solo
    const R = Math.max(Math.abs(this.pos.x), Math.abs(this.pos.z));
    if (R > H + 55) this.vuelta = 1; else if (R < H + 5) this.vuelta = 0;
    let ay = c.aimYaw, ap = clamp(c.aimPitch, -1.2, 1.1);
    if (this.vuelta && on) { ay = Math.atan2(this.pos.x, this.pos.z); ap = clamp(ap, -0.15, 0.25); }
    if (lanza) { ap = Math.max(ap, 0.34); ay = this.yaw; }
    const techo = 135; if (this.alt > techo) ap = Math.min(ap, (techo + 15 - this.alt) * 0.05);

    this.gas = clamp(this.gas + c.fwd * dt * 0.75, 0.15, 1);
    const quiere = lerp(D.min, D.speed, this.gas) * this.renguea - Math.sin(this.pitch) * 13 + (lanza ? 14 : 0);
    this.speed += clamp(quiere - this.speed, -16 * dt, (lanza ? 34 : 15) * dt);
    // alabeo primero, giro después: dobla lo que está inclinado
    const dy = angDiff(ay, this.yaw), rq = clamp(-dy * 2.1, -1.22, 1.22) - (this.vuelta || lanza ? 0 : c.side * 0.75);
    this.roll = damp(this.roll, clamp(rq, -1.35, 1.35), 3.4, dt);
    const tope = D.dobla * (0.25 + 0.75 * clamp01(Math.abs(this.roll) / 1.0));
    this.yawRate = damp(this.yawRate, clamp(dy * 2.2, -tope, tope) - c.side * 0.35 * (lanza ? 0 : 1), 5, dt); this.yaw += this.yawRate * dt;
    this.pitch += clamp((ap - this.pitch) * 3.4, -1.0, 1.0) * dt;
    this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
    this.vel.copy(this.forward(_a)).multiplyScalar(this.speed);

    const paso = this.speed * dt, h = this.war.phys.raycast(this.pos, _b.copy(this.vel).normalize(), paso + D.hz * 0.8, this.war.phys.MASK.WORLD);
    this.pos.addScaledVector(this.vel, dt);
    const f = this._suelo(this.pos.x, this.pos.z); this.alt = this.pos.y - f;
    const nariz = this._suelo(this.pos.x + this.vel.x * 0.1, this.pos.z + this.vel.z * 0.1);
    if (!lanza && (h.hit || this.pos.y < f + 1.1 || this.pos.y < nariz + 0.7) || lanza && this.alt < 0.4) return this._estrella();
    this.rpm = damp(this.rpm, 1, 2, dt);
    this._estela(dt, lanza);
    this._bomba();
  }

  _estrella() {
    this.war.explode(this.pos.clone(), 9, 170, this.driver, this.team, { tipo: 'avion', how: 'Vehículo' });
    this.caido = true; this.damage(99999, null, 'crash');
  }

  /** Humo de los cohetes al salir y vapor en las puntas de las alas cuando dobla fuerte. */
  _estela(dt, lanza) {
    this._pol = (this._pol ?? 0) - dt; if (this._pol > 0) return; this._pol = 0.03;
    const w = this.war;
    if (lanza) { for (const s of [-0.7, 0.7]) w.humo(_a.set(s, -0.2, 2.6).applyQuaternion(this.quat).add(this.pos), 1.1, { vel: _b.copy(this.vel).multiplyScalar(0.25), fuego: 1, gris: 0.5, vida: 2.6 }); return; }
    const g = Math.abs(this.yawRate) * this.speed;
    if (g > 26 || Math.abs(this.pitch - (this._pa ?? this.pitch)) > 0.03) for (const s of [-1, 1]) w.humo(_a.set(s * this.P.punta[0], this.P.punta[1], this.P.punta[2]).applyQuaternion(this.quat).add(this.pos), 0.16, { vel: _b.set(0, 0, 0), gris: 0.85, vida: 0.7, alfa: 0.22 });
    this._pa = this.pitch;
  }

  /** Dónde pegaría una bomba soltada ahora (o a quién sigue el misil). */
  _bomba() {
    if (!this.driver) { this.impacto = null; return; }
    if (this.bombardea) {
      // sigue la parábola hasta que toca el terreno: en las laderas no alcanza con la altura de acá abajo
      const vx = this.vel.x * 0.95, vy = this.vel.y * 0.95, vz = this.vel.z * 0.95, alto = (t) => this.pos.y - 0.6 + vy * t - G_BOMBA * t * t / 2 - this._suelo(this.pos.x + vx * t, this.pos.z + vz * t);
      let a = 0, t = 0.15; while (t < 12 && alto(t) > 0) { a = t; t += 0.15; }
      for (let i = 0; i < 4; i++) { const m = (a + t) / 2; if (alto(m) > 0) a = m; else t = m; }
      const x = this.pos.x + vx * t, z = this.pos.z + vz * t;
      (this.impacto ??= new THREE.Vector3()).set(x, this._suelo(x, z), z); this.caeBomba = t;
    } else {
      let m = null, bm = 0.17; this.forward(_a);
      for (const v of this.war.vehicles) { if (!v.alive || !v.viva || v.team === this.team) continue; const d = _b.copy(v.pos).sub(this.pos).length(); if (d > 260 || d < 14) continue; const a = Math.acos(clamp(_b.dot(_a) / d, -1, 1)); if (a < bm) { bm = a; m = v; } }
      if (m !== this.fijado) { this.fijado = m; this.fijando = 0; }
      if (m) { const t0 = this.fijando; this.fijando += 1 / 60; if (t0 < 0.7 && this.fijando >= 0.7 && this.driver.isPlayer) this.war.sound('fijado', null, true); }
    }
  }

  /** El arma converge en la mira, pero solo si está cerca de donde apunta el morro. */
  _mira(o, out) {
    this.forward(out);
    if (this.aimPoint && this.driver.isPlayer) { _c.copy(this.aimPoint).sub(o).normalize(); if (_c.dot(out) > 0.985) out.copy(_c); }
    else if (this.aimPoint) { _c.copy(this.aimPoint).sub(o).normalize(); if (_c.dot(out) > 0.99) out.copy(_c); }
    return out;
  }

  _weapons(dt, c) {
    const D = this.def, war = this.war, yo = this.driver.isPlayer;
    if (!this.volando || this.sale < DESPEGUE * 0.8) return;
    if (this.mag < D.shell.mag && (this.recarga -= dt) <= 0) { this.mag++; this.recarga = D.shell.reload; }
    if (c.fire && this.cdMg <= 0) {
      this.cdMg = 60 / D.mg.rpm; this._mgN = (this._mgN ?? 0) + 1;
      this.muzzle(_a); this._mira(_a, _b); const s = D.mg.spread + (yo ? 0 : 0.008);
      _b.x += (Math.random() - 0.5) * 2 * s; _b.y += (Math.random() - 0.5) * 2 * s; _b.z += (Math.random() - 0.5) * 2 * s; _b.normalize();
      war.bullet({ origin: _a, dir: _b, dmg: D.mg.dmg, range: 330, shooter: this.driver, team: this.team, cannon: true, skip: this, weapon: 'Cañones del ' + this.name, vehicle: this, tracer: true, metralla: 2.6 });
      war.boca('avion', _a, _b, this); war.sound('avion', _a, yo);
    }
    if (c.alt && this.cdShell <= 0 && this.mag > 0 && this.driver) {
      this.cdShell = D.shell.cd; if (this.mag === D.shell.mag) this.recarga = D.shell.reload; this.mag--;
      this._punto(_a, this.P.pods, this.mag); const M = this.bala;
      if (this.bombardea) {
        war.launch({ kind: 'bomba', pos: _a, dir: _b.copy(this.vel).normalize(), speed: this.speed * 0.95, dmg: M.dmg, r: M.r, racimo: M.racimo, team: this.team, owner: this.driver, grav: G_BOMBA, from: this, caida: this.impacto, vuelo: this.caeBomba, fuse: 16 });
        war.sound('suelta', _a, yo);
      } else {
        war.launch({ kind: 'misil', pos: _a, dir: this._mira(_a, _b), speed: 95, dmg: M.dmg, r: M.r, onda: M.onda, team: this.team, owner: this.driver, grav: 0, from: this, sigue: M.guia && this.fijado && this.fijando > 0.7 ? this.fijado : null, fuse: 5 });
        war.sound('cohete', _a, yo); war.boca('cohete', _a, _b, this);
      }
    }
  }

  _animar(dt) {
    const rig = this.rig, P = this.P, B = rig.b, F = this.war.vfactory, d = F.ojo.distanceTo(this.pos) * F.zoom;
    rig.detalle(d < 34 ? 0 : d < 100 ? 1 : 2);
    if (dt === 1) dt = 0;
    const rpm = this.rpm ?? 0;
    if (P.helices) P.helices.forEach((k, i) => B[k].rotateZ(dt * rpm * (i ? -46 : 46)));
    if (P.rotores) P.rotores.forEach((k, i) => B[k].rotateZ(dt * rpm * (this.driver && this.ctrl.fire ? 40 : 4)));
    if (P.ruedines) this._ruedines((this.plega = damp(this.plega ?? 0, this.volando && this.sale >= DESPEGUE * 0.5 ? 1 : 0, 2.4, dt)));
    P.misiles.forEach((k, i) => { const b = B[k], e = damp(b.scale.x, i < this.mag ? 1 : 0.001, i < this.mag ? 5 : 60, dt); b.scale.setScalar(Math.max(0.001, e)); });
  }

  _wreck(dt) {
    if (this.caido && this.dead === 0) { this.root.visible = false; }
    super._wreck(dt);
    if (this.alive) { this.root.visible = true; this.caido = false; }
  }
}

/* ================================================================ piloto */

export function pilotear(bot, dt, v, c, T, sk, over) {
  const w = bot.war, H = w.world.map.half, S = (x, z) => v._suelo(x, z);
  c.fire = c.alt = false; c.side = 0; c.fwd = 0;
  if (!v.volando) { c.aimYaw = v.yaw; c.aimPitch = 0.4; bot.brk = 0; bot.vuT = 0; return; }
  // el terreno que viene manda
  let muro = -99; for (const t of [0.6, 1.3, 2.1, 3]) muro = Math.max(muro, S(v.pos.x + v.vel.x * t, v.pos.z + v.vel.z * t));
  const libre = v.pos.y - muro;
  // quién es el blanco: algo en el aire o en el piso que haya visto; si no, ronda sobre el objetivo
  const G = w.flagById[bot.metaV], O = T, tx = O ? O.pos.x : G.x, ty = O ? O.pos.y + (O.isVehicle ? 1 : 0.8) : G.y, tz = O ? O.pos.z : G.z;
  const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz), aire = O?.def?.fly && O.alt > 6;
  bot.brk = Math.max(0, (bot.brk ?? 0) - dt);
  const gas = bot.brk > 0 ? 1 : O && !aire ? 0.42 : 0.62;                      // afloja para apuntar y sale a fondo
  c.fwd = v.gas < gas - 0.05 ? 1 : v.gas > gas + 0.04 ? -1 : 0;
  const rumbo = Math.atan2(-dx, -dz), off = Math.abs(angDiff(rumbo, v.yaw));
  // ya tomó distancia y puede volver a encarar
  if (bot.brk > 0 && O && d > (aire ? 90 : 165) && v.alt > 38) bot.brk = 0;
  if (bot.brk > 0) { c.aimYaw = bot.brkYaw; c.aimPitch = v.alt < 60 ? 0.42 : 0.05; if (Math.max(Math.abs(v.pos.x), Math.abs(v.pos.z)) > H * 0.95) bot.brkYaw = Math.atan2(v.pos.x, v.pos.z); }
  else if (O) {
    const lead = aire ? d / 420 : 0.12, px = dx + O.vel.x * lead, pz = dz + O.vel.z * lead, py = ty + O.vel.y * lead - v.pos.y, L = Math.hypot(px, pz);
    if (w.time > (bot.muT ?? 0)) { bot.muT = w.time + 6; v.cambiaMuni(O.isVehicle ? 0 : 1); }
    const bombardea = v.bombardea && !aire && v.mag > 0 && (O.isVehicle || w.time > (bot.bomT ?? 0)), veo = bot.lostT < 1;
    c.aimYaw = Math.atan2(-px, -pz); c.aimPitch = Math.atan2(py, L);
    if (bombardea) c.aimPitch = clamp((44 - v.alt) * 0.025, -0.3, 0.3);                       // pasada nivelada por encima
    else if (!aire && L > 215) c.aimPitch = clamp((58 - v.alt) * 0.02, -0.25, 0.3);
    // error de puntería: cambia cada medio segundo y crece con la distancia
    if ((bot.erT = (bot.erT ?? 0) - dt) <= 0) { bot.erT = 0.5; const e = sk.sigma * L * (0.75 + over) * (O.isPlayer || O.driver?.isPlayer ? 1.3 : 1); bot.er = [(w.rnd() - 0.5) * 2 * e, (w.rnd() - 0.5) * e, (w.rnd() - 0.5) * 2 * e]; }
    (v.aimPoint ??= new THREE.Vector3()).set(tx + O.vel.x * lead + bot.er[0], ty + O.vel.y * lead + bot.er[1], tz + O.vel.z * lead + bot.er[2]);
    const e = Math.hypot(angDiff(Math.atan2(-px, -pz), v.yaw), Math.atan2(py, L) - v.pitch);
    c.fire = veo && e < 0.11 && L < 230 && Math.sin(w.time * 3 + bot.stand * 9) > -0.8;
    if (bombardea) c.alt = !!v.impacto && Math.hypot(v.impacto.x - tx - O.vel.x * v.caeBomba, v.impacto.z - tz - O.vel.z * v.caeBomba) < 6 + sk.sigma * 90 && w.rnd() < dt * 9;
    else if (!v.bombardea) c.alt = (!O.isVehicle && !aire ? veo && v.mag > 0 && e < 0.06 && L < 190 && L > 45 : !!v.fijado && v.fijado.team !== bot.team && v.fijando > 0.8 && L < 230) && w.rnd() < dt * 2.6;
    if (c.alt && bombardea && v.mag < 2) bot.bomT = w.time + 9;          // la próxima pasada, con los cañones, mientras recarga
    // sale de la pasada: ya lo sobrevoló, viene el piso o quedó tan de costado que no llega a doblar
    if (L < (aire ? 26 : bombardea ? 7 : 46) || (!aire && libre < 19) || (off > 0.75 && L < (aire ? 70 : 125))) { bot.brk = 5; bot.brkYaw = v.yaw + (w.rnd() - 0.5) * 0.9; }
  } else {
    v.aimPoint = null; bot.vuT = (bot.vuT ?? 0) + dt;                      // ronda en círculo sobre el objetivo
    c.aimYaw = d > 95 ? rumbo : rumbo + 1.25 * (bot.stand > 1 ? 1 : -1); c.aimPitch = clamp((56 - v.alt) * 0.02, -0.25, 0.35);
    if (v.bombardea && v.mag > 2 && v.impacto) for (const s of w.soldiers) if (s.alive && s.team !== bot.team && !s.isPlayer && Math.hypot(s.pos.x - v.impacto.x, s.pos.z - v.impacto.z) < 6) { c.alt = w.rnd() < dt * 3; break; }
  }
  if (libre < 16 + Math.max(0, -v.vel.y) * 0.9) c.aimPitch = Math.max(c.aimPitch, 0.5);
}
