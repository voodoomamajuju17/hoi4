import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rig, QUEMADO } from './modelos.js';
import { clamp, clamp01, damp, lerp, angDiff } from './noise.js';
import { CON_PUESTOS } from './puestos.js';
import { MUNI } from './municion.js';
import { CON_BLINDAJE, CORAZA } from './blindaje.js';
import { deFaccion } from '../facciones/unidades.js';
import { FACCIONES, modelo, other } from '../facciones/index.js';
import { BASE_BESTIA } from '../facciones/bestias.js';

/**
 * Vehículos: tanque, explorador y nave VTOL por facción, con los modelos del mod.
 * EFE: Yaguareté, Ñandú y caza de toberas basculantes. ASC: tanque medio, Centinela y dron de cuatro ductos.
 * Física arcade propia: terrestres pegados al terreno por cuatro apoyos; nave con empuje vectorial.
 */
export const VEHICLES = {
  tanque: { hp: 2000, hx: 1.75, hz: 3.15, hy: 1.2, speed: 11, rev: 5, accel: 7, turn: 1.0, turret: 1.5, eye: 2.4, cam: 9.5, respawn: 28, shell: { dmg: 420, r: 6.5, cd: 2.65, speed: 145 }, mg: { dmg: 17, rpm: 620, spread: 0.012 }, armor: { bullet: 0.03, cannon: 0.28, blast: 1 } },
  explorador: { hp: 420, hx: 1.15, hz: 2.3, hy: 1.0, speed: 21, rev: 8, accel: 13, turn: 1.9, turret: 4, eye: 2.2, cam: 7, respawn: 18, shell: null, mg: { dmg: 24, rpm: 700, spread: 0.012 }, armor: { bullet: 0.4, cannon: 0.8, blast: 1.2 } },
  nave: { hp: 620, hx: 2.3, hz: 3.4, hy: 1.2, speed: 38, accel: 20, cam: 13, eye: 0.6, respawn: 40, fly: true, shell: { dmg: 150, r: 5, cd: 0.42, speed: 120, mag: 6, reload: 5 }, mg: { dmg: 34, rpm: 520, spread: 0.01, cannon: true }, armor: { bullet: 0.35, cannon: 0.7, blast: 1.3 } },
  avion: { hp: 460, hx: 2.6, hz: 4.2, hy: 0.9, panza: 0.75, speed: 67, min: 29, dobla: 1.14, accel: 15, cam: 15, eye: 0.8, respawn: 45, fly: true, avion: true, shell: { dmg: 330, r: 9, cd: 0.38, speed: 95, mag: 5, reload: 4.2, carga: 8 }, mg: { dmg: 38, rpm: 820, spread: 0.007, cannon: true }, armor: { bullet: 0.35, cannon: 0.75, blast: 1.2 } },
  bestia: BASE_BESTIA,            // la unidad única de cada facción (bestias.js)
  // armas fijas (fijas.js). arco: cuánto gira para cada lado; indirecto: tiro curvo
  mg: { hp: 300, hx: 0.5, hz: 0.5, hy: 0.75, speed: 1, turret: 7, pmin: -0.38, pmax: 0.6, arco: 1.45, eye: 1.5, cam: 3.4, respawn: 40, fija: true, shell: null, mg: { dmg: 27, rpm: 560, spread: 0.0065, calor: 0.031 }, armor: { bullet: 0.12, cannon: 0.8, blast: 1 } },
  aa: { hp: 420, hx: 0.85, hz: 0.85, hy: 1, speed: 1, turret: 2.6, pmin: -0.12, pmax: 1.35, eye: 1.6, cam: 5, respawn: 45, fija: true, shell: null, mg: { dmg: 24, rpm: 460, spread: 0.006, cannon: true, calor: 0.024 }, armor: { bullet: 0.1, cannon: 0.6, blast: 0.9 } },
  obus: { hp: 600, hx: 1.25, hz: 1.35, hy: 1, speed: 1, turret: 0.75, pmin: 0, pmax: 1.2, eye: 1.7, cam: 8, respawn: 55, fija: true, indirecto: true, shell: { dmg: 250, r: 9.5, cd: 4.2 }, mg: null, armor: { bullet: 0.05, cannon: 0.45, blast: 0.8 } },
};

/**
 * Qué hueso del modelo mueve cada cosa. `sabor` marca desde qué lado se toma el avance del clip de marcha.
 * alza: corrige un cañón que en el modelo descansa levantado.
 * boca / coax: huesos (o puntos sobre un hueso) por donde sale el tiro.
 * ruedines: huesos del tren de aterrizaje que se guardan al volar; zancas: [hueso, cuánto se dobla posada]. Las naves sin tren llevan `patas` agregadas.
 * casco: lo que se mece sobre la suspensión; resorte: [dureza, freno, cuánto se inclina]. ruedas: [hueso, cuánto dobla, brazo].
 */

/** Tren de aterrizaje: en el juego de estrategia siempre vuelan, así que no lo traen. */
function patas(P, alto = 1.05) {
  const l = [], M = (x, y, z, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1));
  for (const [x, y, z] of P) {
    const h = y + alto;
    l.push(new THREE.CylinderGeometry(0.055, 0.07, h * 0.62, 12).applyMatrix4(M(x, y - h * 0.31, z)), new THREE.CylinderGeometry(0.036, 0.036, h * 0.5, 10).applyMatrix4(M(x, y - h * 0.68, z)));
    l.push(new THREE.CylinderGeometry(0.03, 0.03, h * 0.75, 8).applyMatrix4(M(x * 0.8, y - h * 0.3, z + 0.18, 0.5)));
    for (const s of [-1, 1]) l.push(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 18).applyMatrix4(M(x + s * 0.09, y - h + 0.15, z, 0, Math.PI / 2)), new THREE.CylinderGeometry(0.075, 0.075, 0.11, 12).applyMatrix4(M(x + s * 0.09, y - h + 0.15, z, 0, Math.PI / 2)));
  }
  return mergeGeometries(l);
}

export class VehicleFactory {
  constructor(modelos) {
    this.M = modelos; this.mat = {}; this.patas = {}; this.ojo = new THREE.Vector3(); this.zoom = 1;
    for (const t in FACCIONES) this.mat[t] = { userData: { uGlow: { value: 1 } } };
    this.fierro = new THREE.MeshStandardMaterial({ color: 0x2a2d2c, roughness: 0.5, metalness: 0.7 });
  }
  modelo(team, kind) { return this.M.m[modelo(team, kind)]; }
  material(team, kind, quemado) {
    return this.M.material(this.modelo(team, kind).tex, quemado ? QUEMADO : { de: team, glow: this.mat[team].userData.uGlow, luz: FACCIONES[team].piezas[kind].luz, barro: VEHICLES[kind].fly ? 0 : VEHICLES[kind].fija ? 0.5 : kind === 'tanque' ? 1.15 : kind === 'bestia' ? (['maneja', 'camina', 'fija'].includes(FACCIONES[team].bestia.tipo) ? 1.3 : 0) : 0.95 });
  }
  tren(k, P) { return (this.patas[k] ??= patas(P.patas, P.alto)); }
}

const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
let _id = 1;

/** Polvareda del cañonazo alrededor del tanque. */
function F_culata(v) {
  const P = v.war.vfactory.polvo; if (!P) return;
  for (let i = 0; i < 7; i++) { const a = v.turretYaw + (i - 3) * 0.32, x = -Math.sin(a), z = -Math.cos(a), R = 3 + Math.random() * 1.6; P(_v.set(v.pos.x + x * R, v.pos.y + 0.25, v.pos.z + z * R), _f.set(x * 11, 0, z * 11), 1.15); }
}

export class Vehicle {
  constructor(war, team, kind, home, extra = null) {
    this.war = war; this.team = team; this.kind = kind; this.home = home; this.id = 'v' + _id++;
    this.isVehicle = true; this.bando = team;
    const D = (this.def = extra ? { ...VEHICLES[kind], ...extra } : deFaccion(team, kind, VEHICLES[kind], CORAZA[kind]));
    this.name = FACCIONES[team].vehiculos[kind];
    const F = war.vfactory, k = modelo(team, kind);
    this.P = FACCIONES[team].piezas[kind];
    this.rig = new Rig(F.modelo(team, kind), F.material(team, kind));
    this.rig.mesh.name = 'vehiculo'; this.rig.mesh.boundingSphere.radius += 1.5;
    this.root = new THREE.Group();
    this.root.add(this.rig.mesh);
    const B = this.rig.b;
    this.turret = B[this.P.torre]; this.gun = B[this.P.canon];
    this._vista = { torre: new THREE.Quaternion(), canon: new THREE.Quaternion(), culata: B[this.P.culata]?.position.clone() };
    const R0 = (k) => ({ p: B[k].position.clone(), q: B[k].quaternion.clone() });
    this._r0 = {}; for (const k of [this.P.casco, this.P.torre, this.P.gira?.[0], ...(this.P.ruedas ?? []).flatMap((w) => [w[0], w[2]]), ...(this.P.mastil ?? []), ...(this.P.tapas ?? []), ...(this.P.zancas ?? []).map((z) => z[0]), ...(this.P.art ? [this.P.art[0], this.P.art[1]] : [])]) if (k) this._r0[k] = R0(k);
    if (this.turret) this._vista.torre.copy(this.turret.quaternion);
    if (this.gun) this._vista.canon.copy(this.gun.quaternion);
    this.marcha = 0; this.avance = this.P.rueda ? this._avance() : 1;
    if (this.P.patas) { this.tren = new THREE.Mesh(F.tren(k, this.P), F.fierro); this.root.add(this.tren); }
    war.group.add(this.root);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.quat = new THREE.Quaternion();
    this.ctrl = { fwd: 0, steer: 0, side: 0, up: 0, aimYaw: 0, aimPitch: 0, fire: false, alt: false };
    this.collider = war.phys.addCollider({ shape: 'box', layer: war.phys.LAYER.ACTOR, surface: 'metal', owner: this, part: 'hull', hx: D.hx, hy: D.hy, hz: D.hz });
    this.collider.shape = 'box';
    this._armarPuestos();
    this.spawn();
  }

  /** Blindado de verdad: las balas comunes no le hacen nada y maneja como un tanque. */
  get pesado() { return this.kind === 'tanque' || !!this.def.pesado; }
  /** Hay alguien adentro, o anda sola: vale como blanco. */
  get viva() { return !!this.driver || !!this.sola; }

  /** Munición elegida, con lo que cambia respecto del proyectil base. */
  get municiones() { const m = this.def.muni; return m ? (Array.isArray(m) ? m : m[FACCIONES[this.bando].avion]) : null; }
  get bala() { const L = this.municiones, M = L?.[this.muni] ?? null; if (this._bM !== M || !this._bala) { this._bM = M; const C = this.def.canon, B = (this._bala = { ...this.def.shell, ...M }); if (C && M) { if (M.dmg) B.dmg *= C.dano ?? 1; if (M.onda) B.onda *= C.onda ?? 1; if (M.cd) B.cd *= C.cd ?? 1; if (M.speed) B.speed *= C.vel ?? 1; if (M.r) B.r *= C.r ?? 1; } } return this._bala; }
  cambiaMuni(i = null) {
    const L = this.municiones; if (!L || L.length < 2) return false;
    i ??= (this.muni + 1) % L.length; if (i === this.muni) return false;
    this.muni = i; if (this.kind === 'aa') this.cdMg = 0.9; else this.cdShell = Math.max(this.cdShell, this.def.fly ? 1 : 1.6); if (this.lleno !== undefined) this.lleno = 0;
    return true;
  }

  spawn() {
    const [x, z, yaw] = this.home; if (!this.def.fija) this.team = this.bando; this.mando = this.meta = null; this.espera = 0; this.empuja = false;
    this.hp = this.def.hp; this.alive = true; this.driver = null; this.mal = { oruga: 0, torre: 0, motor: 0, lado: 1 }; this.cojea = 0; this.gastadas = null; this.golpeT = -99; this.humeaT = 0; this._falta = null; this.asientos?.fill(null); this.muni = 0; if (this.art) { this.art.calor = 0; this.art.trabada = false; this.art.yaw = yaw; } this.dead = 0; this.idle = 0;
    this.yaw = yaw; this.turretYaw = yaw; this.pitch = 0; this.roll = 0; this.gunPitch = 0; this.speed = 0; this.yawRate = 0;
    this.pos.set(x, this.war.world.floor(x, z) + (this.def.fly ? 1.05 : 0), z);
    this.vel.set(0, 0, 0); this.cdShell = 0; this.cdMg = 0; this.mag = this.def.shell?.mag ?? 1; this.recoil = 0; this.age = 0;
    this.collider.enabled = true;
    this.rig.mesh.material = this.war.vfactory.material(this.bando, this.kind); this.rig.reposo(); for (const b of this.rig.bones) b.scale.setScalar(1); this.marcha = 0; this.rpm = 0;
    this.sus = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0, sp: 0, py: null, vy0: 0 }; this.dobla = 0; this.mast = 1; this.salta = null; this.abre = 1;
    if (this.tren) { this.tren.visible = true; this.tren.material = this.war.vfactory.fierro; this.plega = 0; }
    this.ground = true;
    this._place(1);
  }

  /** Metros que recorre el vehículo por cuadro del clip de marcha: giro de una rueda por su radio. */
  _avance() {
    const M = this.rig.M, c = M.clips.move, h = M.idx[this.P.rueda], i = c.q.indexOf(h), n = c.q.length, Q = c.Q, r = M.mundo[h].t.y;
    let a = 0;
    for (let f = 0; f < 4; f++) { const o = (f * n + i) * 4, p = o + n * 4; let d = 0; for (let k = 0; k < 4; k++) d += (Q[o + k] / 32767) * (Q[p + k] / 32767); a += 2 * Math.acos(Math.min(1, Math.abs(d))); }
    return Math.max(0.02, (a / 4) * r);
  }

  /** Punto de salida número `i` de la lista `l`, en el mundo. */
  _punto(out, l, i = 0) {
    const p = l[i % l.length], b = this.rig.b[Array.isArray(p) ? p[0] : p];
    b.updateWorldMatrix(true, false);
    return Array.isArray(p) ? out.set(p[1], p[2], p[3]).applyMatrix4(b.matrixWorld) : out.setFromMatrixPosition(b.matrixWorld);
  }

  forward(out) { return out.set(0, 0, -1).applyQuaternion(this.quat); }
  /** Dirección real del arma principal. */
  aimDir(out) {
    if (this.def.fly) return this.forward(out);
    return out.set(-Math.sin(this.turretYaw) * Math.cos(this.gunPitch), Math.sin(this.gunPitch), -Math.cos(this.turretYaw) * Math.cos(this.gunPitch));
  }
  muzzle(out, which = 'boca') { return this._punto(out, this.P[which] ?? this.P.boca, this._mgN ?? 0); }

  /** Boca para disparar: si un muro quedó entre el casco y la punta del cañón, el tiro sale de este lado. */
  _salida(out, which) {
    this.muzzle(out, which);
    if (this.def.fly) return out;
    _r.set(this.pos.x, out.y, this.pos.z); _u.copy(out).sub(_r);
    const L = _u.length(), h = this.war.phys.raycast(_r, _u.multiplyScalar(1 / L), L, this.war.phys.MASK.WORLD);
    return h.hit ? out.copy(_r).addScaledVector(_u, Math.max(0, h.distance - 0.12)) : out;
  }

  update(dt) {
    this.age += dt; if (this.war.caza && !this.def.fija) return this.war._cazaMarcha(this, dt);
    if (!this.alive) return this._wreck(dt);
    const c = this.ctrl;
    if (this.cae > 0) { c.fwd = c.steer = 0; c.fire = c.alt = false; }          // todavía viene en paracaídas
    if (!this.driver) { this.override = null; c.fwd = c.steer = c.side = c.up = 0; c.fire = c.alt = false; }
    this.cdShell -= dt; this.cdMg -= dt; this.recoil = damp(this.recoil, 0, this.def.mg?.calor ? 22 : this.def.indirecto ? 2.6 : 5, dt);
    this._relevo(dt); this._averias(dt); if (!this.alive) return; if (this.kind !== 'bestia') this._rasgos(dt);
    if (this.def.fly) this._fly(dt, c); else this._drive(dt, c);
    this._artilleria(dt);
    this._place(dt);
    if (this.driver) this._weapons(dt, c);
    if (this.humea > 0) { this.humea -= dt; if ((this._hu = (this._hu ?? 0) - dt) < 0) { this._hu = 0.09; this.muzzle(_v); this.war.humo(_v, 0.3 * Math.min(1, this.humea + 0.2), { gris: 0.5, vida: 1.2, alfa: 0.2 }); } }
    // vuelve a la base si quedó abandonado lejos
    const far = Math.hypot(this.pos.x - this.home[0], this.pos.z - this.home[1]) > 14;
    this.idle = !this.ocupado && far ? this.idle + dt : 0;
    if (this.idle > 40 && this.kind !== 'bestia') this.damage(9999, null, 'idle');
    if (this.hp < this.def.hp * 0.35) {
      this._smoke = (this._smoke ?? 0) - dt;
      if (this._smoke < 0) { this._smoke = 0.16; this.war.smoke(_v.copy(this.pos).setY(this.pos.y + 1.4), 1, this.hp < this.def.hp * 0.17 ? 0.7 : 0.12); }
    }
  }

  _drive(dt, c) {
    const D = this.def, war = this.war;
    const target = (c.fwd > 0 ? c.fwd * D.speed : c.fwd * D.rev) * war.genMarcha(this) * this.renguea, rota = this.mal.oruga > 0 ? (this.P.ruedas ? 0.4 : 1) : 0;
    const inWater = war.world.map.sea != null && !war.world.map.ice && this.pos.y < war.world.map.sea - 0.2 ? (D.anfibio ? 0.7 : 0.45) : 1;
    const slope = Math.sin(this.pitch) * (D.trepa && this.pitch * this.speed > 0 ? 1 : 9);
    const a = Math.sign(target) !== Math.sign(this.speed) || target === 0 ? D.accel * 1.8 : D.accel;
    this.speed += clamp(target * inWater - this.speed, -a * dt, a * dt) - slope * dt * 0.35 * (Math.abs(this.speed) > 0.3 ? 1 : 0);
    const grip = D.kindTurn ?? (this.kind === 'tanque' || (this.def.pesado && !this.P.ruedas) ? 1 : clamp01(Math.abs(this.speed) / 4));
    this.yawRate = damp(this.yawRate, (c.steer * (1 - 0.45 * rota) - rota * this.mal.lado * 0.4 * clamp(this.speed / 2.5, -1, 1)) * D.turn * grip * (this.speed < -0.5 && !(this.pesado && !this.P.ruedas) ? -1 : 1), 7, dt);
    this._yawA = this.yaw; this.yaw += this.yawRate * dt; const x0 = this.pos.x, z0 = this.pos.z;
    if (this._yawR && !this.idle) this._despega(dt);
    const nx = this.pos.x - Math.sin(this.yaw) * this.speed * dt, nz = this.pos.z - Math.cos(this.yaw) * this.speed * dt;
    if (this._free(nx, nz, this.yaw)) { this.pos.x = nx; this.pos.z = nz; }
    else {
      // desliza por el eje libre; si no hay, rebota
      if (this._free(nx, this.pos.z, this.yaw)) { const r = Math.abs(nx - this.pos.x) / Math.max(dt, 1e-4); this.pos.x = nx; this.speed += (Math.sign(this.speed) * r - this.speed) * Math.min(1, 7 * dt); }
      else if (this._free(this.pos.x, nz, this.yaw)) { const r = Math.abs(nz - this.pos.z) / Math.max(dt, 1e-4); this.pos.z = nz; this.speed += (Math.sign(this.speed) * r - this.speed) * Math.min(1, 7 * dt); }
      else { if (!this._embiste() && Math.abs(this.speed) > 7) this.damage(Math.abs(this.speed) * 2, null, 'crash'); this.speed *= -0.25; if (this._roce(this.pos.x, this.pos.z, this.yaw) > Math.max(1, this._roce(this.pos.x, this.pos.z, this._yawA))) this.yaw = this._yawA; }
    }
    this.anda = damp(this.anda ?? 0, Math.hypot(this.pos.x - x0, this.pos.z - z0) / Math.max(dt, 1e-4), 4, dt);
    this._yawR = this._roce(this.pos.x, this.pos.z, this.yaw) > 0;
    this.vel.set(-Math.sin(this.yaw) * this.speed, 0, -Math.cos(this.yaw) * this.speed);
    const g = this.art?.arma.torreta && this.artilleroDe ? this.art : null, k = g ? g.ctrl : c, aim = (g ?? this).override ?? { yaw: k.aimYaw, pitch: k.aimPitch };
    const gira = D.turret * dt * (this.mal.torre > 0 ? 0.1 : 1); this.turretYaw += clamp(angDiff(aim.yaw, this.turretYaw), -gira, gira);
    this.gunPitch = damp(this.gunPitch, clamp(aim.pitch, D.pmin ?? -0.2, 0.5), 8, dt);
    // atropellos
    if (Math.abs(this.speed) > 4) war.runOver(this);
  }

  /** Con una esquina adentro de un obstáculo, se corre despacio hacia donde no roza. */
  _despega(dt) {
    let bx = 0, bz = 0; const D = this.def, s = Math.sin(this.yaw), c = Math.cos(this.yaw), nav = this.war.world.nav;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const ox = lx * D.hx * 0.92 * c + lz * D.hz * 0.95 * s, oz = -lx * D.hx * 0.92 * s + lz * D.hz * 0.95 * c; if (nav.isSolid(this.pos.x + ox, this.pos.z + oz)) { bx -= ox; bz -= oz; } }
    const l = Math.hypot(bx, bz); if (l < 0.1) return; const x = this.pos.x + (bx / l) * dt * 2.6, z = this.pos.z + (bz / l) * dt * 2.6;
    if (this._cabe(x, z) && this._roce(x, z, this.yaw) <= this._roce(this.pos.x, this.pos.z, this.yaw)) { this.pos.x = x; this.pos.z = z; }
  }

  /** ¿Entra acá? Si ya está rozando algo, alcanza con que el movimiento no lo meta más adentro: así nunca queda clavado. */
  _free(x, z, yaw) {
    const n = this._roce(x, z, yaw); if (!n) { return this._cabe(x, z); }
    return n <= this._roce(this.pos.x, this.pos.z, this._yawA ?? this.yaw) && this._cabe(x, z);
  }
  _roce(x, z, yaw) {
    let n = 0; const D = this.def, s = Math.sin(yaw), c = Math.cos(yaw), nav = this.war.world.nav;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const px = x + lx * D.hx * 0.92 * c + lz * D.hz * 0.95 * s, pz = z - lx * D.hx * 0.92 * s + lz * D.hz * 0.95 * c;
      if (nav.isSolid(px, pz)) n++;
      if (!D.anfibio && this.war.world.map.sea != null && !this.war.world.map.ice && this.war.world.floor(px, pz) < this.war.world.map.sea - 1.5) n += 2;
    }
    return n;
  }
  _cabe(x, z) {
    const D = this.def;
    for (const o of this.war.vehicles) {
      if (o === this || Math.abs(o.pos.y - this.pos.y) > 3 || (o.def.fija && this.war.time < (this.pasaT ?? 0)) || (!o.alive && o.dead > 6)) continue;
      const d = Math.hypot(o.pos.x - x, o.pos.z - z), r = (o.def.hz + D.hz) * 0.72;
      if (d < r && d < Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z)) return false;
    }
    return true;
  }

  _fly(dt, c) {
    const D = this.def, w = this.war.world;
    const on = !!this.driver;
    const floor = Math.max(w.floor(clamp(this.pos.x, -w.map.half + 3, w.map.half - 3), clamp(this.pos.z, -w.map.half + 3, w.map.half - 3)), w.map.sea ?? -99) + 1.05;
    if (on) {
      const dy = angDiff(c.aimYaw, this.yaw);
      this.yawRate = damp(this.yawRate, clamp(dy * 3.2, -1.9, 1.9), 6, dt);
      this.yaw += this.yawRate * dt;
      this.pitch = damp(this.pitch, clamp(c.aimPitch, -0.9, 0.7), 5, dt);
      this.roll = damp(this.roll, clamp(this.yawRate * 0.42 - c.side * 0.3, -0.75, 0.75), 4, dt);
      _f.set(-Math.sin(this.yaw) * Math.cos(this.pitch * 0.7), Math.sin(this.pitch * 0.7), -Math.cos(this.yaw) * Math.cos(this.pitch * 0.7));
      _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const km = this.war.genMarcha(this) * this.renguea; _u.set(0, 0, 0).addScaledVector(_f, c.fwd * D.speed * km * (c.fwd < 0 ? 0.45 : 1)).addScaledVector(_r, c.side * D.speed * km * 0.5);
      _u.y += c.up * 14;
      const k = D.accel * dt;
      _v.copy(_u).sub(this.vel); const L = _v.length();
      if (L > 0) this.vel.addScaledVector(_v, Math.min(1, k / L + dt * 0.35));
    } else {
      this.vel.x *= 1 - dt * 0.8; this.vel.z *= 1 - dt * 0.8;
      this.vel.y = this.pos.y > floor + 0.05 ? this.vel.y - 7 * dt : 0;
      this.pitch = damp(this.pitch, 0, 2, dt); this.roll = damp(this.roll, 0, 2, dt);
    }
    // choque contra estructuras
    const sp = this.vel.length();
    if (sp > 1) {
      _v.copy(this.vel).multiplyScalar(1 / sp);
      const hit = this.war.phys.raycast(this.pos, _v, sp * dt + 2.6, this.war.phys.MASK.WORLD);
      if (hit.hit && hit.normal.y < 0.75) {
        const vn = this.vel.dot(hit.normal);
        if (vn < 0) { this.vel.addScaledVector(hit.normal, -1.5 * vn); if (vn < -9) this.damage(-vn * 13, null, 'crash'); }
      }
    }
    this.pos.addScaledVector(this.vel, dt);
    const lim = w.map.half + 25;
    for (const a of ['x', 'z']) if (Math.abs(this.pos[a]) > lim) { this.pos[a] = Math.sign(this.pos[a]) * lim; this.vel[a] *= -0.3; }
    const ceil = floor + 95;
    if (this.pos.y > ceil) { this.pos.y = ceil; this.vel.y = Math.min(0, this.vel.y); }
    this.ground = false; this.alt = this.pos.y - floor;
    if (this.pos.y < floor) {
      if (this.vel.y < -11 || (sp > 26 && this.vel.y < -4)) this.damage((-this.vel.y) * 14 + sp * 4, null, 'crash');
      this.pos.y = floor; this.vel.y = Math.max(0, this.vel.y); this.ground = true;
      const f = 1 - Math.min(1, dt * 2.5);
      if (on && c.fwd <= 0) { this.vel.x *= f; this.vel.z *= f; }
      if (!on || c.fwd < 0.1) { this.pitch = damp(this.pitch, 0, 8, dt); this.roll = damp(this.roll, 0, 8, dt); }
    }
    this.speed = sp;
    this.rpm = damp(this.rpm ?? 0, on ? 1 : 0, 1.5, dt);
  }

  _place(dt) {
    const w = this.war.world, D = this.def;
    if (D.fly) this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
    else {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), hx = D.hx * 0.8, hz = D.hz * 0.8;
      const flota = D.anfibio && w.map.sea != null && !w.map.ice ? w.map.sea - 1.1 : -99, H = (lx, lz) => Math.max(flota, w.floor(this.pos.x + lx * c + lz * s, this.pos.z - lx * s + lz * c));
      const fl = H(-hx, -hz), fr = H(hx, -hz), bl = H(-hx, hz), br = H(hx, hz), mid = H(0, 0);
      const y = Math.max((fl + fr + bl + br) / 4, mid - 0.2);
      this.pos.y = dt === 1 ? y : damp(this.pos.y, y, 14, dt);
      const p = Math.atan2((fl + fr) / 2 - (bl + br) / 2, hz * 2), r = Math.atan2((fr + br) / 2 - (fl + bl) / 2, hx * 2);
      const k = dt === 1 ? 1e3 : 9;
      this.pitch = damp(this.pitch, p, k, dt); this.roll = damp(this.roll, r, k, dt);
      this.quat.setFromEuler(_e.set(this.pitch + this.recoil * 0.02, this.yaw, this.roll - (this.cojea ?? 0) * (this.P.ruedas ? 0.055 : 0.035), 'YXZ'));
    }
    this._animar(dt);
    this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    this.root.updateMatrixWorld(true);
    _m.compose(_v.set(0, D.fly ? 0.15 : D.hy, 0).applyQuaternion(this.quat).add(this.pos), this.quat, _u.set(1, 1, 1));
    this.collider.setMatrix(_m);
  }

  /** Orugas, ruedas, torreta y rotores. */
  _animar(dt) {
    const rig = this.rig, P = this.P, B = rig.b, F = this.war.vfactory, D = this.def;
    const d = F.ojo.distanceTo(this.pos) * F.zoom;
    rig.detalle(d < 26 ? 0 : d < 75 ? 1 : 2);
    if (dt === 1) dt = 0;
    if (P.casco) this._suspension(dt, d);
    if (P.rueda) {
      // girando en el lugar las orugas también corren
      const v = this.speed + (Math.abs(this.speed) < 0.6 ? this.yawRate * D.hx : 0);
      this.marcha += (v * dt) / this.avance;
      if (d < 90) rig.clip('move', this.marcha, 1, (h, n) => n !== P.torre && n !== P.canon && n !== P.culata && n !== P.casco && !n.startsWith('tramo'));
      if (P.ruedas && d < 70) this._ruedas(dt, d);
      if (P.gira && !this.artilleroDe) B[P.gira[0]].quaternion.setFromAxisAngle(_u.set(0, 1, 0), Math.sin(this.age * P.gira[2] + this.home[0]) * P.gira[1]);
      if (P.mastil) {                                // el mástil se recoge en marcha y se estira parado
        this.mast = damp(this.mast, Math.abs(this.speed) > 2 ? 0.22 : 1, 1.6, dt);
        for (const k of P.mastil) B[k].position.copy(this._r0[k].p).multiplyScalar(k === 'cabeza' ? 1 : this.mast);
        B.cabeza.rotation.y = Math.sin(this.age * 0.6) * 1.2 * this.mast;
      }
      if (this.driver && dt && Math.abs(this.speed) > 2.5 && d < 110) {
        this._pol = (this._pol ?? 0) - dt * Math.abs(this.speed) * (this.pesado ? 1.5 : 0.9);
        if (this._pol < 0) { this._pol += 1; const l = (this._lad = -(this._lad ?? 1)), z = D.hz * 0.8 * Math.sign(this.speed), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), x = l * D.hx * 0.75; F.polvo?.(_v.set(this.pos.x + x * cs + z * sn, this.pos.y + 0.15, this.pos.z - x * sn + z * cs), this.vel, this.kind === 'tanque' ? 1 : this.pesado ? 1.35 : 0.75); }
      }
    }
    if (this.turret && !(D.fly && this.artilleroDe)) {
      const yaw = D.fly ? 0 : angDiff(this.turretYaw, this.yaw), pv = this.pitch + (this.sus.p ?? 0), rv = this.roll + this.sus.r, inc = D.fly ? 0 : this.gunPitch - pv * Math.cos(yaw) - rv * Math.sin(yaw) + (P.alza ?? 0) + this.recoil * this.recoil * (this.pesado ? 0.035 : 0);
      if (this.turret === this.gun) this.turret.quaternion.setFromEuler(_e.set(inc, yaw, 0, 'YXZ')).multiply(this._vista.torre);
      else { this.turret.quaternion.setFromEuler(_e.set(0, yaw, 0, 'YXZ')).multiply(this._vista.torre); this.gun.quaternion.setFromAxisAngle(_u.set(1, 0, 0), inc).multiply(this._vista.canon); }
      if (P.culata) B[P.culata].position.copy(this._vista.culata).add(_u.set(0, 0, this.recoil * (P.retro ?? 0.42)).applyAxisAngle(_r.set(1, 0, 0), P.culata === P.canon ? inc : 0));
      if (P.barre) B[P.barre].rotation.y = Math.sin(this.age * 0.8) * 1.4;
    }
    if (this.art && (this.artilleroDe || this.panza) && d < 160) this._animarArt(dt);
    if (D.fly) {
      const rpm = this.rpm ?? 0, u = _r.copy(this.vel).applyQuaternion(_q.copy(this.quat).invert());
      if (P.palas) for (let i = 0; i < P.palas.length; i++) B[P.palas[i]].rotateY(dt * rpm * 34 * (i % 3 ? 1 : -1));
      if (P.aspas) for (const k of P.aspas) B[k].rotateZ(dt * rpm * 40);
      if (P.ductos) for (const k of P.ductos) B[k].rotation.x = damp(B[k].rotation.x, clamp(u.z * 0.016, -0.6, 0.35), 4, dt);
      // toberas: hacia abajo para sostenerse, hacia atrás para correr
      if (P.motores) for (const k of P.motores) B[k].rotation.x = damp(B[k].rotation.x, rpm < 0.05 ? 0 : clamp01(1 + u.z / 20) * 1.35, 2.5, dt);
      this.plega = damp(this.plega ?? 0, this.ground || this.alt < 3.5 ? 0 : 1, 3, dt);
      if (P.ventila) {
        const lento = u.z > -14 || this.alt < 12; this.abre = damp(this.abre, rpm > 0.05 && lento ? 1 : 0, 3, dt);
        B[P.ventila].rotateY(dt * rpm * 38); P.tapas.forEach((k, i) => { B[k].quaternion.setFromAxisAngle(_v.set(0, 0, 1), (i ? 1 : -1) * -1.5 * this.abre).premultiply(this._r0[k].q); });
      }
      // los cohetes que salen dejan el hueco; al recargar vuelven a asomar
      if (P.misiles) P.misiles.forEach((k, i) => { const b = B[k], e = damp(b.scale.x, i < this.mag ? 1 : 0.001, i < this.mag ? 6 : 60, dt); b.scale.setScalar(Math.max(0.001, e)); });
      // el chorro levanta polvo cerca del suelo
      if (rpm > 0.4 && this.alt < 9 && dt && d < 130) {
        this._pol = (this._pol ?? 0) - dt * (16 - this.alt * 1.4);
        if (this._pol < 0) { this._pol += 1; const a = Math.random() * 6.283, R = 1.6 + this.alt * 0.25; F.polvo?.(_v.set(this.pos.x + Math.cos(a) * R, this.pos.y - this.alt - 0.8, this.pos.z + Math.sin(a) * R), _f.set(Math.cos(a) * 9, 0, Math.sin(a) * 9), 1.1); }
      }
      if (this.tren) { this.tren.position.y = this.plega * 1.05; this.tren.visible = this.plega < 0.93; }
      this._ruedines(this.plega);
      if (P.zancas) for (const [k, a] of P.zancas) B[k].quaternion.setFromAxisAngle(_u.set(1, 0, 0), a * (1 - this.plega) - u.z * 0.006 * this.plega).multiply(this._r0[k].q);
    }
  }

  /** Tren propio del modelo: se guarda encogiéndose hacia adentro del casco. */
  _ruedines(k) { if (this.P.ruedines) for (const n of this.P.ruedines) this.rig.b[n].scale.setScalar(Math.max(0.001, 1 - k)); }

  /** El casco se mece sobre las ruedas: arranques, frenadas, curvas, baches y el culatazo del cañón. */
  _suspension(dt, d) {
    const s = this.sus, [k, c, inc] = this.P.resorte, B = this.rig.b, r0 = this._r0[this.P.casco], b = B[this.P.casco];
    if (dt > 0) {
      const h = Math.min(dt, 0.05), a = clamp((this.speed - s.sp) / dt, -16, 16), vy = s.py === null ? 0 : (this.pos.y - s.py) / dt, dv = clamp(vy - s.vy0, -4, 4);
      s.sp = this.speed; s.py = this.pos.y; s.vy0 = vy; s.vy -= dv * 0.35;
      const tp = clamp(a * 0.0065 * inc, -0.1, 0.1), tr = clamp(-this.yawRate * this.speed * 0.0062 * inc, -0.12, 0.12);
      s.vp += ((tp - s.p) * k - s.vp * c) * h; s.vr += ((tr - s.r) * k - s.vr * c) * h; s.vy += (-s.y * k * 1.6 - s.vy * c * 1.2) * h;
      s.p = clamp(s.p + s.vp * h, -0.13, 0.13); s.r = clamp(s.r + s.vr * h, -0.13, 0.13); s.y = clamp(s.y + s.vy * h, -0.12, 0.1);
    }
    if (d > 110) return;
    const m = this.driver ? Math.sin(this.age * 61) * 0.0022 : 0;
    b.quaternion.setFromEuler(_e.set(s.p, 0, s.r + m * 0.6, 'YXZ')).multiply(r0.q); b.position.copy(r0.p); b.position.y += s.y + m;
  }

  /** Ruedas que doblan y copian el terreno. Va después del clip de marcha, que las deja girando. */
  _ruedas(dt, d) {
    const B = this.rig.b, D = this.def, w = this.war.world, s = this.sus, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), tp = Math.tan(this.pitch), tr = Math.tan(this.roll);
    this.dobla = damp(this.dobla, this.driver ? clamp(this.ctrl.steer, -1, 1) * lerp(0.55, 0.22, clamp01(Math.abs(this.speed) / D.speed)) : 0, 7, dt);
    for (const [k, g, brazo] of this.P.ruedas) {
      const b = B[k], M = this.rig.M, t = M.mundo[M.idx[k]].t;
      let dy = 0;
      if (d < 38) dy = clamp(w.floor(this.pos.x + t.x * cs + t.z * sn, this.pos.z - t.x * sn + t.z * cs) - (this.pos.y - t.z * tp + t.x * tr), -0.15, 0.17);
      const y = (b.userData.y = damp(b.userData.y ?? 0, dy, 16, dt));
      if (g) b.quaternion.premultiply(_q.setFromAxisAngle(_u.set(0, 1, 0), this.dobla * g));
      if (brazo) {                                   // el brazo compensa además lo que se movió el casco
        const c = y - (s.y - t.z * s.p + t.x * s.r), L = Math.sign(t.x) * 0.5;
        B[brazo].quaternion.premultiply(_q.setFromAxisAngle(_u.set(0, 0, 1), clamp(c / L, -0.4, 0.4)));
      } else b.position.y = (M.clips.move?.t.includes(M.idx[k]) ? b.position.y : this._r0[k].p.y) + y;          // si el clip no repone la altura, se parte de la de reposo
    }
  }

  _weapons(dt, c) {
    const D = this.def, war = this.war, quien = this.driver, yo = quien.isPlayer;
    if (D.shell?.mag && this.mag <= 0) { this.reloadT = (this.reloadT ?? D.shell.reload) - dt; if (this.reloadT <= 0) { this.mag = D.shell.mag; this.reloadT = D.shell.reload; } }
    const main = this.pesado ? c.fire : c.alt, mg = this.pesado ? c.alt : c.fire;
    if (main && D.shell && this.cdShell <= 0 && this.mag > 0) {
      const M = this.bala;
      this.cdShell = M.cd; this.recoil = 1;
      if (!D.fly) { const g = angDiff(this.turretYaw, this.yaw); this.sus.vp += Math.cos(g) * 0.62; this.sus.vr -= Math.sin(g) * 0.75; F_culata(this); }
      if (D.shell.mag) { this.mag--; this.reloadT = D.shell.reload; }
      this.aimDir(_f);
      if (D.fly) { this._punto(_v, this.P.pods, this.mag); if (this.aimPoint && yo) _f.copy(this.aimPoint).sub(_v).normalize(); }
      else this._salida(_v);
      if (M.perdigones) war.metralla(_v, _f, M, this, quien);
      else war.launch({ kind: D.fly ? 'cohete' : 'obus', pos: _v, dir: _f, speed: M.speed, dmg: M.dmg, r: M.r, onda: M.onda, team: this.team, owner: quien, grav: M.grav ?? (D.fly ? 2 : 6), tipo: D.fly ? null : (M.onda ?? 0) > M.dmg * 0.7 ? 'explosiva' : 'perfora', from: this, inherit: D.fly ? this.vel : null });
      war.sound(D.fly ? 'rocket' : 'cannon', _v, yo);
      war.boca(D.fly ? 'cohete' : 'canon', _v, _f, this);
    }
    if (mg && D.mg && this.cdMg <= 0 && this.driver && !(this.art?.arma.torreta && this.artilleroDe)) {
      this.cdMg = 60 / D.mg.rpm;
      this.aimDir(_f); this._salida(_v, this.P.bocaPiloto && this.artilleroDe ? 'bocaPiloto' : 'coax');
      if (D.fly && this.aimPoint && yo) _f.copy(this.aimPoint).sub(_v).normalize();
      const s = D.mg.spread + (yo ? 0 : 0.014);
      _f.x += (Math.random() - 0.5) * 2 * s; _f.y += (Math.random() - 0.5) * 2 * s; _f.z += (Math.random() - 0.5) * 2 * s; _f.normalize();
      war.bullet({ origin: _v, dir: _f, dmg: D.mg.dmg, range: 260, shooter: quien, team: this.team, cannon: !!D.mg.cannon, skip: this, weapon: D.mg.cannon ? 'Autocañón' : 'Ametralladora', vehicle: this, tracer: true });
      war.sound(D.fly ? 'nave' : this.pesado ? 'coax' : 'mg', _v, yo);
      this._mgN = (this._mgN ?? 0) + 1;
      war.boca(D.fly ? 'nave' : this.pesado ? 'coax' : 'pesada', _v, _f, this);
    }
  }

  /** Lo que arregla un soplete: 300, o un cuarto de la vida si es un blindado grande. */
  soplete() { this.repair(this.kind === 'tanque' ? Math.max(300, this.def.hp * 0.25) : 300); }
  repair(a) { if (this.alive) { this.hp = Math.min(this.def.hp, this.hp + a); this.componer(); } }

  damage(amount, by, how) {
    if (!this.alive || amount <= 0) return;
    if (this.war.sis[this.bando]) amount *= this.war.sis[this.bando].danoVeh(this) * (by?.team && by.team !== this.bando ? this.war.sis[by.team]?.pega(this) ?? 1 : 1);
    this.hp -= amount * (this.def.fija ? 1 : this.war.cond?.casco?.[this.bando] ?? 1);
    this.lastBy = by ?? this.lastBy; this.lastHit = this.war.time;
    if (by) for (const s of this.ocupantes()) if (!s.isPlayer) s.noticed(by);
    if (this.hp <= 0) this._explode(by, how);
  }

  _explode(by, how) {
    this.alive = false; this.dead = 0; this.collider.enabled = false; this.mal.oruga = this.mal.torre = this.mal.motor = 0; this.cojea = 0;
    const abordo = this.ocupantes(), eq = this.team;
    const killer = by ?? (this.war.time - (this.lastHit ?? -99) < 6 ? this.lastBy : null);
    this.driver = null; this.asientos.fill(null);
    if (how !== 'idle') {
      this.war.explode(_v.copy(this.pos).setY(this.pos.y + 1).clone(), 7, 90, killer, eq ? other(eq) : null, { vehicleBoom: true, tipo: this.def.fly && !this.ground ? 'aire' : 'vehiculo' });
      if (this.def.revienta) this.war.explode(_v.copy(this.pos).setY(this.pos.y + 1).clone(), 12, this.def.revienta, null, null, { direct: this, how: 'Reaktor', tipo: 'vehiculo' });
      if (eq) this.war.vehicleKilled(this, killer, abordo);
      this.war.pierdeUno(this);
    }
    for (const d of abordo) this.war.kill(d, killer, how === 'crash' && !killer ? 'Accidente' : 'Vehículo');
    this.rig.mesh.material = this.war.vfactory.material(this.bando, this.kind, true);
    // la santabárbara del tanque a veces hace volar la torre
    if (this.kind === 'tanque' && how !== 'idle' && Math.random() < 0.65) { const a = Math.random() * 6.283; this.salta = { v: new THREE.Vector3(Math.cos(a) * 2.1, 8 + Math.random() * 2.5, Math.sin(a) * 2.1), g: new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4) }; }
  }

  _torreta(dt) {
    const s = this.salta, b = this.turret;
    if (s.fin) return;
    dt = Math.min(dt, 0.05);
    s.v.y -= 11 * dt; b.position.addScaledVector(_v.copy(s.v).applyQuaternion(_q.copy(this.quat).invert()), dt);
    b.quaternion.premultiply(_q.setFromEuler(_e.set(s.g.x * dt, s.g.y * dt, s.g.z * dt)));
    b.updateWorldMatrix(true, false); _v.setFromMatrixPosition(b.matrixWorld);
    const dentro = Math.hypot(_v.x - this.pos.x, _v.z - this.pos.z) < 2.4, f = this.war.world.floor(_v.x, _v.z) + (dentro ? 1.7 : 0.45);
    if (s.v.y < 0 && _v.y < f) {
      if (s.v.y < -3) { s.v.y *= -0.22; s.v.x *= 0.5; s.v.z *= 0.5; s.g.multiplyScalar(0.3); this.war.smoke(_v, 1.4, 0.4); }
      else { s.fin = true; b.position.y += f - _v.y; }
    }
  }

  /** Todavía no salió: espera que se desocupe su lugar en la base. */
  enCola(ya = 0) { this.alive = false; this.cola = true; this.collider.enabled = false; this.root.visible = false; this.dead = this.def.respawn - ya; }

  _wreck(dt) {
    this.dead += dt; if (this.agotado) return;
    if (this.cola) { if (this.war.ejer && !this.war.ejer[this.bando].vidas[this.kind]) this.agotado = true; else if (this.dead > this.def.respawn && this.war.hayRepuesto(this) && !this.war._ocupadoLugar(this)) { this.cola = false; this.root.visible = true; this.spawn(); } return; }
    if (this.salta) this._torreta(dt);
    if (this.def.fly) {
      const f = this.war.world.floor(clamp(this.pos.x, -this.war.world.map.half + 3, this.war.world.map.half - 3), clamp(this.pos.z, -this.war.world.map.half + 3, this.war.world.map.half - 3)) + 0.7;
      if (this.pos.y > f) { this.vel.y -= 14 * dt; this.pos.addScaledVector(this.vel, dt); this.roll += dt * 2.4; this.pitch -= dt * 0.8; if (this.pos.y <= f) { this.pos.y = f; this.war.explode(this.pos.clone(), 6, 60, null, null, {}); this.pitch = 0.1; this.roll = 0.35; } }
      this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
      this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    }
    this._smoke = (this._smoke ?? 0) - dt;
    if (this.dead < 14 && this._smoke < 0) { this._smoke = 0.13; this.war.smoke(_v.copy(this.pos).setY(this.pos.y + 1.2), 1.7, this.dead < 5 ? 0.6 : 0); }
    if (this.blanco && this.dead > 14) { this.agotado = true; return; }          // lo que voló una misión queda a la vista
    if (this.dead > 14) this.root.position.y -= (this.dead - 14) * 0.6;
    if (this.dead > this.def.respawn) {
      if (this.prestado) { this.agotado = true; this.root.visible = false; return; }
      if (!this.war.hayRepuesto(this)) { this.agotado = !this.war.ejer?.[this.bando].vidas[this.kind]; if (this.agotado) this.root.visible = false; else this.enCola(); return; }
      if (this.def.avion && this.war._ocupadoLugar(this)) return this.enCola();
      this.root.position.copy(this.pos); this.spawn();
    }
  }

  dispose() { this.tela?.userData.suelta(); this.rig.mesh.skeleton.dispose(); this.war.phys.removeCollider(this.collider); this.root.removeFromParent(); }
}
for (const k in MUNI) VEHICLES[k].muni = MUNI[k];
Object.defineProperties(Vehicle.prototype, { ...Object.getOwnPropertyDescriptors(CON_PUESTOS), ...Object.getOwnPropertyDescriptors(CON_BLINDAJE) });
