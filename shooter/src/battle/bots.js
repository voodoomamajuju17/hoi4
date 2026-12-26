import * as THREE from 'three';
import { clamp, clamp01, damp, angDiff, lerp } from './noise.js';
import { buscarPuesto, servir } from './fijas.js';
import { pilotear } from './aviones.js';

/**
 * Cerebro de los bots. Se piensa a baja frecuencia (objetivo, blanco) y se
 * actúa por cuadro (moverse, apuntar, disparar). Nadie ve a través de paredes:
 * todo blanco pasa por línea de visión contra la geometría real.
 */
export const SKILL = {
  recluta: { sigma: 0.05, react: 0.75, dmg: 0.62, turn: 5, name: 'Recluta' },
  veterano: { sigma: 0.033, react: 0.42, dmg: 0.85, turn: 7.5, name: 'Veterano' },
  elite: { sigma: 0.021, react: 0.24, dmg: 1.0, turn: 10, name: 'Élite' },
};

export const BOT_GUNS = {
  asalto: { dmg: 19, rpm: 620, burst: [3, 7], pause: [0.35, 0.9], range: 95, audio: 'rifle', k: 1 },
  antitanque: { dmg: 14, rpm: 800, burst: [4, 9], pause: [0.4, 1], range: 70, audio: 'smg', k: 1.25 },
  apoyo: { dmg: 16, rpm: 700, burst: [7, 16], pause: [0.6, 1.3], range: 105, audio: 'lmg', k: 1.2 },
  tirador: { dmg: 62, rpm: 42, burst: [1, 1], pause: [1.1, 2.2], range: 170, audio: 'sniper', k: 0.42 },
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = { x: 0, z: 0 };

export class Bot {
  constructor(war, team, cls, name, squad) {
    this.war = war; this.team = team; this.cls = cls; this.name = name; this.squad = squad;
    this.isBot = true;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.aim = new THREE.Vector3();
    this.hp = 100; this.alive = false; this.vehicle = null;
    this.kills = 0; this.deaths = 0; this.score = 0;
    this.yaw = 0; this.aimPitch = 0; this.respawnT = war.rnd() * 2;
    this.view = war.factory.make(team, cls);
    war.group.add(this.view.mesh);
    this.view.mesh.visible = false;
    const P = war.phys, surface = team === 'EFE' ? 'flesh' : 'metal';
    this.cBody = P.addCollider({ shape: 'capsule', layer: P.LAYER.ACTOR, surface, owner: this, part: 'torso', radius: 0.3, enabled: false });
    this.cHead = P.addCollider({ shape: 'sphere', layer: P.LAYER.ACTOR, surface, owner: this, part: 'head', radius: 0.17, damageScale: 2.3, enabled: false });
    this.thinkT = war.rnd() * 0.3;
    this.wander = { x: 0, z: 0, t: 0 };
    this.id = name;
  }

  get enemy() { return this.team === 'EFE' ? 'ASC' : 'EFE'; }
  eye(out) { return out.set(this.pos.x, this.pos.y + (this.crouched ? 1.12 : 1.6), this.pos.z); }

  spawn(x, z, yaw) {
    const w = this.war;
    this.pos.set(x, w.world.floor(x, z), z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw; this.aimPitch = 0; this.hp = 100; this.alive = true;
    this.target = null; this.seenT = 0; this.lostT = 9; this.burst = 0; this.cd = 0.5; this.reloadT = 0; this.mag = 30; this.tira = 0;
    this.stuck = 0; this.crouched = false; this.rocketCd = 2 + w.rnd() * 4; this.nadeCd = 6 + w.rnd() * 14; this.strafe = 0; this.strafeT = 0;
    this.lastPos = { x, z }; this.regenT = 0; this.spotted = 0; this.quiere = null; this.traba = 0; this.puestoT = w.time + 4;
    this.view.reset();
    this.view.mesh.visible = true;
    this.cBody.enabled = this.cHead.enabled = true;
    this.stand = 0.9 + w.rnd() * 0.25;
  }

  die() {
    this.alive = false; this.deadT = 0; this.vehicle = null; this.target = null;
    this.cBody.enabled = this.cHead.enabled = false;
  }

  noticed(by) {
    if (!by?.alive || by.team === this.team) return;
    if (!this.target || this.lostT > 1) { this.target = by; this.seenT = Math.max(this.seenT, 0.15); this.lostT = 0.4; }
  }

  update(dt, animate) {
    const w = this.war;
    if (!this.alive) {
      this.deadT = (this.deadT ?? 99) + dt;
      if (this.view.mesh.visible) {
        if (this.deadT > 12) this.view.mesh.visible = false;
        else if (animate) this.view.update(dt, this);
      }
      return;
    }
    if (this.tira > 0 && (this.tira -= dt) <= 0 && !this.vehicle) { this.eye(_a); w.throwGrenade(this, _a, this.aim); }
    this.thinkT -= dt;
    if (this.thinkT <= 0) { this.thinkT = 0.16 + w.rnd() * 0.1; this._think(); }
    if (this.vehicle?.def.fija) servir(this, dt);
    else if (this.vehicle) { this._drive(dt); return; }
    else this._act(dt);
    const p = this.pos;
    this.cBody.setSegment(p.x, p.y + 0.3, p.z, p.x, p.y + (this.crouched ? 0.8 : 1.2), p.z, 0.3);
    const f = this.crouched ? 1.18 : 1.62;
    this.cHead.setSphere(p.x - Math.sin(this.yaw) * 0.1, p.y + f, p.z - Math.cos(this.yaw) * 0.1, 0.17);
    if (animate) this.view.update(dt, this);
  }

  /* --------------------------------------------------------- decisiones */

  _think() {
    const w = this.war;
    // objetivo: lo elige el escuadrón
    const sq = this.squad;
    if (w.time > sq.until || !sq.goal) w.assignGoal(sq);
    // blanco
    const veh = this.vehicle;
    const range = veh ? (veh.def.avion ? 300 : veh.def.fly ? 210 : veh.kind === 'aa' ? 200 : 170) : BOT_GUNS[this.cls].range * w.world.sight;
    const from = veh ? _a.copy(veh.pos).setY(veh.pos.y + veh.def.eye) : this.eye(_a);
    const cand = [];
    const fwdYaw = veh ? (veh.def.fly ? veh.yaw : veh.turretYaw) : this.yaw;
    for (const s of w.soldiers) {
      if (!s.alive || s.team === this.team || (s.vehicle && !s.vehicle.def.fija) || (s.isPlayer && w.time < s.safeUntil)) continue;
      const dx = s.pos.x - from.x, dz = s.pos.z - from.z, d = Math.hypot(dx, dz);
      if (d > range) continue;
      const off = Math.abs(angDiff(Math.atan2(-dx, -dz), fwdYaw));
      if (off > 1.15 && d > 14 && s !== this.target && !(s.spotted > w.time)) continue;
      const hide = s.crouched && d > 45 ? 1.5 : 1;
      cand.push([d * hide * (s === this.target ? 0.6 : 1) * (1 + off * 0.25), s]);
    }
    for (const v of w.vehicles) {
      if (!v.alive || v.team === this.team || !v.driver || v.def.fija) continue;
      const d = v.pos.distanceTo(from);
      if (d > range * 1.35) continue;
      let k = 1;
      if (veh?.kind === 'aa' && v.def.fly) k = 0.2; else if (veh?.def.fija) k = v.kind === 'tanque' ? 4 : 0.8; else if (veh?.def.avion) k = v.def.avion ? 0.4 : 0.6; else if (veh) k = v.def.avion && v.alt > 4 ? 2.5 : 0.45; else if (v.def.avion && v.alt > 4) k = 5; else if (this.cls === 'antitanque') k = 0.35; else if (v.kind === 'tanque') k = 4; else k = 1.6;
      cand.push([d * k * (v === this.target ? 0.7 : 1), v]);
    }
    // desde el avión conviene lo que está adelante y a distancia de pasada, no lo más cercano
    if (veh?.def.avion) for (const c of cand) { const q = c[1], dx = q.pos.x - from.x, dz = q.pos.z - from.z, off = Math.abs(angDiff(Math.atan2(-dx, -dz), fwdYaw)), aire = q.def?.fly; c[0] = (Math.abs(Math.hypot(dx, dz) - (aire ? 90 : 165)) * 0.5 + 40) * (1 + off * 2.2) * (q === this.target ? 0.55 : 1) * (q.def?.avion ? 1.15 : q.isVehicle ? 0.8 : 1); }
    cand.sort((a, b) => a[0] - b[0]);
    let found = null;
    for (let i = 0; i < Math.min(cand.length, 3); i++) {
      const s = cand[i][1];
      if (this._sees(from, s, veh)) { found = s; break; }
    }
    if (found) {
      if (found !== this.target) { this.target = found; this.seenT = 0; }
      this.lostT = 0;
      if (!found.isVehicle && this.squad.members.length) this.squad.contact = { x: found.pos.x, z: found.pos.z, t: w.time };
    } else {
      this.lostT += 0.21;
      if (this.lostT > 3.5 || !this.target?.alive) this.target = null;
    }
    this.visible = !!found;
  }

  _sees(from, s, veh) {
    const P = this.war.phys;
    _b.copy(s.pos);
    _b.y += s.isVehicle ? 1.3 : s.crouched ? 0.85 : 1.35;
    if (veh) veh.collider.enabled = false;
    const own = s.isVehicle ? s.collider : null;
    if (own) own.enabled = false;
    const ok = P.lineOfSight(from, _b, P.MASK.WORLD);
    if (veh) veh.collider.enabled = true;
    if (own) own.enabled = true;
    return ok;
  }

  /* --------------------------------------------------------- infantería */

  _act(dt) {
    const w = this.war, nav = w.world.nav, sq = this.squad, gun = BOT_GUNS[this.cls];
    const sk = w.skill, over = this.team === 'ASC' ? w.comp.penalty : 0;
    const bio = this.team === 'EFE' ? w.bio.tier : 0;
    this.regenT += dt;
    if (this.regenT > 5 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * (7 + (bio >= 2 ? 8 : 0) + (bio >= 3 ? 10 : 0)));
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.mag = this.cls === 'apoyo' ? 80 : this.cls === 'tirador' ? 5 : 30; }

    const T = this.target;
    const goal = sq.goal, G = w.flagById[goal];
    const dGoal = G ? Math.hypot(G.x - this.pos.x, G.z - this.pos.z) : 0;
    const engaged = T && this.lostT < 1.2;
    const dT = T ? Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z) : 0;

    // ---- a dónde camino
    let mx = 0, mz = 0, speed = 5.5;
    if (dGoal < 10) {
      // dentro del punto: cambia de puesto cada tanto
      this.wander.t -= dt;
      if (this.wander.t <= 0) { nav.randomNear(goal, G.x, G.z, 9.5, w.rnd, this.wander); this.wander.t = 3 + w.rnd() * 5; }
      const dx = this.wander.x - this.pos.x, dz = this.wander.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d > 1) { mx = dx / d; mz = dz / d; speed = 3.2; }
    } else if (nav.ahead(goal, this.pos.x, this.pos.z, 5, _p)) {
      const lane = this.lane ?? (this.lane = (w.rnd() - 0.5) * 1.1);
      const dx = _p.x - this.pos.x, dz = _p.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      mx = dx / d - (dz / d) * lane * 0.35; mz = dz / d + (dx / d) * lane * 0.35;
    }
    this.sprinting = false;
    // ¿hay un arma fija libre a mano?
    if (!this.quiere && (this.quiere = buscarPuesto(this))) this.quiereT = 0;
    const Q = this.quiere;
    if (Q) {
      Q.acceso(_a); const dx = _a.x - this.pos.x, dz = _a.z - this.pos.z, d = Math.hypot(dx, dz);
      if (!Q.alive || Q.driver || (this.quiereT += dt) > 7) { this.quiere = null; this.puestoT = w.time + 12; }
      else if (d < 0.8) { w.enterVehicle(this, Q); return; }
      else { mx = dx / d; mz = dz / d; speed = 5.8; this.sprinting = d > 5; this.crouched = false; }
    } else if (engaged) {
      const wantStop = this.cls === 'tirador' || this.cls === 'apoyo' ? 0.85 : dT > 45 ? 0.35 : 0.5;
      this.strafeT -= dt;
      if (this.strafeT <= 0) {
        this.strafeT = 0.7 + w.rnd() * 1.6;
        const r = w.rnd();
        this.mode = r < wantStop ? (w.rnd() < 0.55 && dT > 14 ? 'agachado' : 'costado') : 'avanza';
        this.strafe = w.rnd() < 0.5 ? -1 : 1;
      }
      const tx = (T.pos.x - this.pos.x) / (dT || 1), tz = (T.pos.z - this.pos.z) / (dT || 1);
      if (this.mode === 'agachado') { mx = mz = 0; }
      else if (this.mode === 'costado') { mx = -tz * this.strafe; mz = tx * this.strafe; speed = 2.7; }
      else speed = 3.7;
      this.crouched = this.mode === 'agachado';
      if (T.isVehicle && T.kind === 'tanque' && this.cls !== 'antitanque') { speed = 5; this.crouched = false; }
    } else {
      this.crouched = dGoal < 10 && this.wander.t > 2 && mx === 0 && (this.id.length & 1) === 0;
      if (dGoal > 16) { this.sprinting = true; speed = 6.1; }
    }
    speed *= this.stand * (this.reloadT > 0 ? 0.85 : 1);
    // separación
    for (const s of w.soldiers) {
      if (s === this || !s.alive || s.vehicle) continue;
      const dx = this.pos.x - s.pos.x, dz = this.pos.z - s.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 1.7 && d2 > 1e-4) { const k = (1.3 - Math.sqrt(d2)) * 0.9; mx += (dx / Math.sqrt(d2)) * k; mz += (dz / Math.sqrt(d2)) * k; }
    }
    // no quedarse abajo de un tanque
    for (const v of w.vehicles) {
      if (!v.alive || v.def.fly) continue;
      const dx = this.pos.x - v.pos.x, dz = this.pos.z - v.pos.z;
      if (dx * dx + dz * dz > 25) continue;
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
      const ox = v.def.hx + 0.55 - Math.abs(lx), oz = v.def.hz + 0.55 - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) { const k = Math.sign(lx || 1) * 1.6; mx += k * c; mz -= k * s; } else { const k = Math.sign(lz || 1) * 1.6; mx += k * s; mz += k * c; }
    }
    const L = Math.hypot(mx, mz);
    if (L > 1) { mx /= L; mz /= L; }
    this.vel.x = damp(this.vel.x, mx * speed, 7, dt);
    this.vel.z = damp(this.vel.z, mz * speed, 7, dt);
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    if (!nav.blocked(nx, nz) || nav.blocked(this.pos.x, this.pos.z)) { this.pos.x = nx; this.pos.z = nz; }
    else if (!nav.blocked(nx, this.pos.z)) { this.pos.x = nx; this.vel.z *= 0.5; }
    else if (!nav.blocked(this.pos.x, nz)) { this.pos.z = nz; this.vel.x *= 0.5; }
    this.pos.y = damp(this.pos.y, w.world.floor(this.pos.x, this.pos.z), 16, dt);
    // atascado: salta a una celda libre vecina
    this.stuck += dt;
    if (this.stuck > 2.5) {
      const mv = Math.hypot(this.pos.x - this.lastPos.x, this.pos.z - this.lastPos.z);
      if (mv < 1.3 && dGoal > 14 && !engaged && !this.quiere) { this.lane = (w.rnd() - 0.5) * 2.4; if (nav.randomNear(goal, this.pos.x, this.pos.z, 3, w.rnd, _p) && Math.hypot(_p.x - this.pos.x, _p.z - this.pos.z) < 3.2) { this.pos.x = _p.x; this.pos.z = _p.z; }
        // sigue trabado (un vehículo cruzado en un paso angosto): lo saltea siguiendo el camino, si el jugador no está cerca
        if (++this.traba > 2 && nav.ahead(goal, this.pos.x, this.pos.z, 9, _p) && !nav.blocked(_p.x, _p.z) && w.ctx.camera.position.distanceToSquared(this.pos) > 900) { this.pos.x = _p.x; this.pos.z = _p.z; this.traba = 0; } }
      else this.traba = 0;
      this.lastPos.x = this.pos.x; this.lastPos.z = this.pos.z; this.stuck = 0;
    }

    // ---- a dónde miro
    let wy = this.yaw, wp = 0;
    if (T && this.lostT < 3) {
      if (this.lostT < 0.3) this.aim.copy(T.pos), (this.aim.y += T.isVehicle ? 1.2 : T.crouched ? 0.75 : 1.22);
      this.eye(_a);
      const dx = this.aim.x - _a.x, dy = this.aim.y - _a.y, dz = this.aim.z - _a.z;
      wy = Math.atan2(-dx, -dz); wp = Math.atan2(dy, Math.hypot(dx, dz));
    } else if (Math.hypot(this.vel.x, this.vel.z) > 0.6) wy = Math.atan2(-this.vel.x, -this.vel.z);
    else if (dGoal < 10) wy = this.yaw + Math.sin(w.time * 0.7 + this.stand * 40) * 0.02;
    const da = angDiff(wy, this.yaw), tr = sk.turn * (1 - over * 0.4);
    this.yaw += clamp(da * Math.min(1, tr * dt * 1.4), -tr * dt, tr * dt);
    this.aimPitch = damp(this.aimPitch, wp, 9, dt);

    // ---- disparo
    this.cd -= dt; this.rocketCd -= dt; this.nadeCd -= dt;
    if (!T || !T.alive) return;
    if (this.lostT < 0.3) this.seenT += dt; else if (this.lostT > 1) this.seenT = 0;
    const ready = this.seenT > sk.react * (1 + over) * (T.isPlayer ? 1.15 : 1) && Math.abs(da) < 0.12;
    if (this.cls === 'antitanque' && T.isVehicle && ready && this.rocketCd <= 0 && dT > 8 && this.lostT < 0.3) {
      this.rocketCd = 6.5 + w.rnd() * 3;
      this.eye(_a);
      const t = dT / 90;
      _b.copy(T.pos).addScaledVector(T.vel, t).sub(_a); _b.y += 1 + 0.5 * 4 * t * t;
      _b.normalize();
      const e = sk.sigma * 0.55 * (1 + over);
      _b.x += (w.rnd() - 0.5) * 2 * e; _b.y += (w.rnd() - 0.5) * 1.4 * e; _b.z += (w.rnd() - 0.5) * 2 * e; _b.normalize();
      w.launch({ kind: 'cohete', pos: _a.addScaledVector(_b, 0.9), dir: _b, speed: 90, dmg: 330, r: 4.2, team: this.team, owner: this, grav: 4 });
      w.sound('rocket', this.pos, false);
      return;
    }
    if (this.nadeCd <= 0 && !T.isVehicle && dT > 11 && dT < 32 && (this.lostT > 0.8 || T.crouched || w.rnd() < 0.002)) {
      this.nadeCd = 16 + w.rnd() * 18;
      this.view.lanzar(); this.tira = 0.24;            // sale de la mano cuando el brazo pasa adelante
      this.cd = 0.8;
      return;
    }
    if (this.lostT > 0.55 || !ready || this.cd > 0 || this.reloadT > 0) return;
    if (T.isVehicle && T.kind === 'tanque') return;
    if (this.mag <= 0) { this.reloadT = this.cls === 'apoyo' ? 3.6 : 2.3; return; }
    if (this.burst <= 0) this.burst = gun.burst[0] + ((w.rnd() * (gun.burst[1] - gun.burst[0] + 1)) | 0);
    this.burst--; this.mag--;
    this.cd = this.burst > 0 ? 60 / gun.rpm : lerp(gun.pause[0], gun.pause[1], w.rnd());
    // error: baja con el tiempo de puntería, sube con la velocidad del blanco y la propia
    this.eye(_a);
    const tv = Math.hypot(T.vel.x, T.vel.z), mv = Math.hypot(this.vel.x, this.vel.z);
    let s = sk.sigma * gun.k * lerp(1.5, 0.75, clamp01(this.seenT / 2.2)) * (1 + tv * 0.09 + mv * 0.08) * (this.crouched ? 0.8 : 1) * (1 + over * 0.9);
    if (this.team === 'ASC') s *= 0.9 * (1 - (w.comp.bonus ?? 0));
    if (T.isPlayer) s *= 1.18;
    const g = () => (w.rnd() + w.rnd() + w.rnd() - 1.5) * 1.15;
    _b.copy(this.aim).sub(_a).normalize();
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), e1 = g() * s, e2 = g() * s * 0.75;
    _b.x += rx * e1; _b.z += rz * e1; _b.y += e2; _b.normalize();
    this.view.kick = 1; this.view.culata = { tirador: 2.1, apoyo: 0.8, antitanque: 0.7 }[this.cls] ?? 1;
    w.bullet({ origin: _a, dir: _b, dmg: gun.dmg * sk.dmg, range: gun.range * 1.6, shooter: this, team: this.team, bot: this, weapon: w.gunName(this), tracer: w.rnd() < 0.4 || this.cls === 'tirador' });
    w.botShotFx(this, gun, _b);
  }

  /* ---------------------------------------------------------- vehículos */

  _drive(dt) {
    const v = this.vehicle, w = this.war, c = v.ctrl;
    this.pos.copy(v.pos); this.vel.copy(v.vel); this.yaw = v.yaw;
    const T = this.target?.alive ? this.target : null;
    const sk = w.skill, over = this.team === 'ASC' ? w.comp.penalty : 0;
    if (T && this.lostT < 0.3) this.seenT += dt; else if (this.lostT > 1.5) this.seenT = 0;
    if (v.def.avion) return pilotear(this, dt, v, c, T, sk, over);
    if (v.def.fly) return this._pilot(dt, v, c, T, sk, over);

    const goal = this.squad.goal, G = w.flagById[goal];
    const nav = w.world.nav;
    const dG = Math.hypot(G.x - v.pos.x, G.z - v.pos.z);
    c.fwd = 0; c.steer = 0;
    const hold = v.kind === 'tanque' && T && this.lostT < 1 && dG < 70;
    if (dG > 9 && nav.ahead(goal, v.pos.x, v.pos.z, 3, _p, true)) {
      const want = Math.atan2(-(_p.x - v.pos.x), -(_p.z - v.pos.z)), da = angDiff(want, v.yaw);
      c.steer = clamp(da * 2.2, -1, 1);
      c.fwd = Math.abs(da) > 1.2 ? (v.kind === 'tanque' ? 0 : 0.35) : (Math.abs(da) > 0.5 ? 0.5 : 1);
      if (hold) c.fwd *= 0.25;
    } else if (v.kind === 'explorador') { c.fwd = 0.4; c.steer = 0.7; }
    // atasco: marcha atrás un rato
    this.vStuck = Math.abs(v.speed) < 0.6 && Math.abs(c.fwd) > 0.3 ? (this.vStuck ?? 0) + dt : Math.max(0, (this.vStuck ?? 0) - dt * 0.5);
    if (this.vStuck > 1.6) { this.vRev = 1.7; this.vStuck = 0; this.vDir = w.rnd() < 0.5 ? -1 : 1; this.vFails = (this.vFails ?? 0) + 1; }
    if (this.vRev > 0) { this.vRev -= dt; c.fwd = this.vFails % 3 === 2 ? 1 : -1; c.steer = this.vDir; }
    else if (Math.abs(v.speed) > 4) this.vFails = 0;
    c.fire = c.alt = false;
    if (T && this.lostT < 2) {
      _a.copy(v.pos); _a.y += v.def.eye;
      const d = T.pos.distanceTo(_a), t = v.kind === 'tanque' ? d / v.def.shell.speed : 0;
      _b.copy(T.pos).addScaledVector(T.vel, t);
      _b.y += (T.isVehicle ? 1.1 : 0.7) + 3 * t * t;
      const e = sk.sigma * (1 + over) * (T.isPlayer ? 1.3 : 1) * 0.6;
      this.errT = (this.errT ?? 0) - dt;
      if (this.errT <= 0) { this.errT = 0.7; this.ex = (w.rnd() - 0.5) * 2 * e; this.ey = (w.rnd() - 0.5) * e; }
      c.aimYaw = Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)) + this.ex;
      c.aimPitch = Math.atan2(_b.y - _a.y, Math.hypot(_b.x - _a.x, _b.z - _a.z)) + this.ey;
      const on = Math.abs(angDiff(c.aimYaw, v.turretYaw)) < 0.035 && this.seenT > sk.react * 1.6 * (1 + over) && this.lostT < 0.3;
      const mg = !T.isVehicle || T.kind !== 'tanque';
      if (v.kind === 'tanque') { c.fire = on && (T.isVehicle || d > 12 ? w.rnd() < dt * 1.4 : false); c.alt = on && mg && d < 90 && Math.sin(w.time * 2.6 + this.stand * 9) > 0; }
      else c.fire = on && mg && Math.sin(w.time * 3 + this.stand * 9) > -0.2;
    } else { c.aimYaw = v.yaw; c.aimPitch = 0; }
    if (v.hp < v.def.hp * 0.13 && w.rnd() < dt * 0.35 && v.kind !== 'nave') w.exitVehicle(this);
  }

  _pilot(dt, v, c, T, sk, over) {
    const w = this.war, H = w.world.map.half;
    const ground = w.world.height(clamp(v.pos.x + v.vel.x * 1.6, -H, H), clamp(v.pos.z + v.vel.z * 1.6, -H, H));
    const alt = v.pos.y - Math.max(ground, w.world.height(clamp(v.pos.x, -H, H), clamp(v.pos.z, -H, H)));
    this.runT = (this.runT ?? 0) - dt;
    const G = w.flagById[this.squad.goal];
    const tx = T ? T.pos.x : G.x, tz = T ? T.pos.z : G.z, ty = T ? T.pos.y + 1 : G.y;
    const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz);
    c.fire = c.alt = false; c.side = 0;
    if (this.brk > 0) {
      // se abre para otra pasada
      this.brk -= dt;
      c.aimYaw = this.brkYaw; c.aimPitch = 0.12; c.fwd = 1; c.up = alt < 34 ? 1 : 0;
      if (Math.hypot(v.pos.x, v.pos.z) > H * 0.95) this.brkYaw = Math.atan2(v.pos.x, v.pos.z);
      return;
    }
    const want = T ? 26 : 34;
    c.aimYaw = Math.atan2(-dx, -dz);
    const lead = d / 150;
    if (T && alt > 10) {
      c.aimYaw = Math.atan2(-(dx + T.vel.x * lead), -(dz + T.vel.z * lead));
      c.aimPitch = clamp(Math.atan2(ty - v.pos.y, d), -0.6, 0.2);
    } else c.aimPitch = alt < 12 ? 0.2 : 0;
    c.up = clamp((want - alt) * 0.12, -0.5, 1);
    c.fwd = alt < 9 ? 0.1 : d < 60 ? 0.45 : 0.85;
    if (T && this.lostT < 0.4 && this.seenT > sk.react * 1.5 * (1 + over)) {
      const off = Math.abs(angDiff(c.aimYaw, v.yaw)) + Math.abs(c.aimPitch - v.pitch) * 0.7;
      c.fire = off < 0.07 && d < 180;
      c.alt = off < 0.05 && d < 130 && w.rnd() < dt * 1.6;
    }
    if (d < 34 || alt < 6 && this.age > 6) { this.brk = 3.2 + w.rnd() * 2; this.brkYaw = v.yaw + (w.rnd() - 0.5) * 1.2; }
  }

  dispose() {
    this.war.phys.removeCollider(this.cBody); this.war.phys.removeCollider(this.cHead);
    this.view.mesh.removeFromParent();
    this.view.mesh.skeleton.dispose();
  }
}
