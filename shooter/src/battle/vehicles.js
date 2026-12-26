import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowMaterial, paint } from './glow.js';
import { clamp, clamp01, damp, lerp, angDiff, smooth } from './noise.js';

/**
 * Vehículos: tanque, explorador y nave VTOL por facción. Física arcade propia:
 * terrestres pegados al terreno por cuatro apoyos; nave con empuje vectorial.
 */
export const VEHICLES = {
  tanque: { name: { EFE: 'Yaguareté', ASC: 'Tractor T-90 Comunal' }, hp: 1000, hx: 1.75, hz: 3.3, hy: 1.15, speed: 11, rev: 5, accel: 7, turn: 1.0, turret: 1.5, eye: 2.4, cam: 9.5, respawn: 28, shell: { dmg: 420, r: 6.5, cd: 2.8, speed: 145 }, mg: { dmg: 15, rpm: 620, spread: 0.012 }, armor: { bullet: 0.03, cannon: 0.28, blast: 1 } },
  explorador: { name: { EFE: 'Ñandú', ASC: 'Obrero-4' }, hp: 420, hx: 1.05, hz: 2.0, hy: 0.85, speed: 21, rev: 8, accel: 13, turn: 1.9, turret: 4, eye: 2.2, cam: 7, respawn: 18, shell: null, mg: { dmg: 24, rpm: 700, spread: 0.012 }, armor: { bullet: 0.4, cannon: 0.8, blast: 1.2 } },
  nave: { name: { EFE: 'Cóndor', ASC: 'Vector' }, hp: 620, hx: 2.3, hz: 3.4, hy: 1.2, speed: 38, accel: 20, cam: 13, eye: 0.6, respawn: 40, fly: true, shell: { dmg: 150, r: 5, cd: 0.42, speed: 120, mag: 6, reload: 5 }, mg: { dmg: 34, rpm: 520, spread: 0.01, cannon: true }, armor: { bullet: 0.35, cannon: 0.7, blast: 1.3 } },
};

const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
class Build {
  constructor() { this.l = []; }
  g(g, c, m, o) { if (m) g.applyMatrix4(m); this.l.push(paint(g, c, o)); return this; }
  box(c, x, y, z, w, h, d, o = {}) { return this.g(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * (o.r ?? 0.16)), c, M(x, y, z, o.rx, o.ry, o.rz), o); }
  cyl(c, x, y, z, r0, r1, h, o = {}) { return this.g(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 14), c, M(x, y, z, o.rx, o.ry, o.rz), o); }
  /** Prisma por perfil lateral (z,y) extruido en x. */
  hull(c, pts, w, o = {}) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: w - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -(w - 0.1) / 2).rotateY(-Math.PI / 2);
    return this.g(g, c, M(o.x ?? 0, o.y ?? 0, o.z ?? 0, o.rx, o.ry, o.rz), o);
  }
  out() { return mergeGeometries(this.l); }
}
const P = {
  EFE: { a: 0x3d4a2c, b: 0x2b3426, c: 0x5b4a2f, d: 0x1b1d1a, g: 0x6bff3a, s: 0x2d322e },
  ASC: { a: 0xaaa69c, b: 0x8f1f18, c: 0x5e6066, d: 0x1a1c20, g: 0xff3a22, s: 0x2f3339 },
};

function tank(team) {
  const p = P[team], h = new Build(), t = new Build(), g = new Build();
  if (team === 'EFE') {
    h.hull(p.a, [[-3.2, 0.75], [-2.7, 1.25], [-0.6, 1.62], [2.6, 1.62], [3.2, 1.2], [3.1, 0.6], [-2.6, 0.45]], 2.1);
    for (const s of [-1, 1]) {
      h.hull(p.d, [[-3.3, 0.72], [-2.8, 1.08], [2.8, 1.08], [3.3, 0.7], [2.6, 0.02], [-2.5, 0.02]], 0.56, { x: s * 1.42 });
      for (let i = 0; i < 6; i++) h.cyl(p.s, s * 1.72, 0.42, -2.2 + i * 0.9, 0.38, 0.38, 0.14, { rz: Math.PI / 2, metal: 0.6 });
      h.hull(p.a, [[-3.35, 1.05], [-2.9, 1.3], [3.0, 1.3], [3.3, 1.05], [2.6, 0.72], [-2.7, 0.72]], 0.14, { x: s * 1.76, metal: 0.5 });
      for (let i = 0; i < 4; i++) h.box(p.g, s * 1.85, 1.03, -2.1 + i * 1.35, 0.03, 0.05, 0.75, { glow: 0.9, rx: 0.25 });
    }
    h.box(p.b, 0, 1.68, 2.1, 1.7, 0.2, 1.4).box(p.c, -0.9, 1.75, 1.9, 0.5, 0.35, 1.1);
    t.hull(p.a, [[-1.7, 0.18], [-0.9, 0.72], [1.1, 0.82], [1.6, 0.5], [1.4, 0], [-1.3, 0]], 2.1, { metal: 0.35 });
    t.hull(p.b, [[-1.9, 0.22], [-1.0, 0.62], [0.4, 0.62], [0.2, 0.1], [-1.4, 0.05]], 2.5, { metal: 0.7 });
    t.cyl(p.s, 0.5, 0.95, 0.5, 0.36, 0.33, 0.26).box(p.g, -0.45, 0.78, -0.75, 0.3, 0.1, 0.08, { glow: 1.3 });
    for (const s of [-1, 1]) t.box(p.c, s * 1.2, 0.4, 0.9, 0.3, 0.4, 1.0);
  } else {
    h.hull(p.a, [[-3.1, 0.85], [-2.5, 1.35], [2.7, 1.45], [3.1, 1.0], [2.8, 0.55], [-2.7, 0.55]], 2.3);
    for (const s of [-1, 1]) for (const z of [-2.0, 0, 2.0]) { // vagones aerodeslizantes
      h.box(p.d, s * 1.45, 0.62, z, 0.75, 0.55, 1.75, { r: 0.3 }).box(p.b, s * 1.6, 0.92, z, 0.62, 0.18, 1.6).box(p.g, s * 1.45, 0.33, z, 0.5, 0.04, 1.4, { glow: 0.8 });
    }
    h.box(p.b, 0, 1.46, 1.9, 1.5, 0.16, 1.5).box(p.g, 0, 1.12, -2.86, 1.3, 0.06, 0.06, { glow: 1.4, rx: 0.6 }).box(p.c, 0, 1.4, -1.6, 1.9, 0.1, 1.2);
    t.box(p.a, 0, 0.4, 0.1, 1.9, 0.72, 2.3, { r: 0.35 }).box(p.d, 0, 0.42, -1.0, 1.1, 0.5, 0.5).box(p.b, 0, 0.8, 0.5, 1.2, 0.12, 1.1);
    t.cyl(p.g, 0.55, 0.62, -1.08, 0.1, 0.1, 0.08, { rx: Math.PI / 2, glow: 1.6 }).cyl(p.s, -0.6, 1.05, 0.6, 0.05, 0.03, 0.9);
    for (const s of [-1, 1]) t.box(p.c, s * 1.1, 0.42, 0.4, 0.35, 0.42, 1.2);
  }
  g.cyl(p.s, 0, 0, -1.7, 0.1, 0.085, 3.4, { rx: -Math.PI / 2, metal: 0.8 }).cyl(p.s, 0, 0, -0.5, 0.19, 0.16, 1.2, { rx: -Math.PI / 2, metal: 0.6 }).cyl(p.s, 0, 0, -3.4, 0.14, 0.14, 0.4, { rx: -Math.PI / 2, metal: 0.8 });
  for (let i = 0; i < 3; i++) g.cyl(p.g, 0, 0, -1.5 - i * 0.5, 0.115, 0.115, 0.05, { rx: Math.PI / 2, glow: 0.8 });
  g.cyl(p.s, 0.32, 0.02, -0.75, 0.035, 0.035, 0.9, { rx: Math.PI / 2, metal: 0.8 });
  return { hull: h.out(), turret: t.out(), gun: g.out(), tPos: [0, team === 'EFE' ? 1.62 : 1.5, -0.1], gPos: [0, 0.38, -1.1], muzzle: [0, 0, -3.7], coax: [0.32, 0.02, -1.3] };
}

function buggy(team) {
  const p = P[team], h = new Build(), t = new Build(), g = new Build();
  h.hull(p.a, [[-2.0, 0.55], [-1.9, 0.92], [-0.8, 1.06], [-0.55, 1.08], [1.7, 1.1], [1.95, 0.85], [1.9, 0.5], [-1.8, 0.42]], 1.35, { metal: 0.2 });
  for (const s of [-1, 1]) {
    for (const z of [-1.3, 1.3]) h.cyl(p.d, s * 0.86, 0.42, z, 0.42, 0.42, 0.32, { rz: Math.PI / 2, seg: 16 }).cyl(p.s, s * 1.0, 0.42, z, 0.2, 0.2, 0.08, { rz: Math.PI / 2, metal: 0.8 });
    h.box(p.b, s * 0.82, 0.95, -1.3, 0.42, 0.1, 1.0).box(p.b, s * 0.82, 0.95, 1.3, 0.42, 0.1, 1.0);
    for (const [y, z, a, L] of [[1.42, -0.55, 0.5, 0.85], [1.42, 1.1, -0.12, 0.8]]) h.cyl(p.s, s * 0.6, y, z, 0.035, 0.035, L, { rx: a, metal: 0.7 });
    h.box(p.s, s * 0.6, 1.8, 0.35, 0.07, 0.07, 1.5).box(p.g, s * 0.5, 0.86, -1.98, 0.28, 0.09, 0.06, { glow: 1.4 });
  }
  h.box(p.d, 0, 1.15, 0.2, 1.15, 0.3, 1.1).box(p.c, 0, 1.2, 1.45, 1.1, 0.4, 0.6);
  t.cyl(p.s, 0, 0, 0, 0.4, 0.4, 0.08, { seg: 18, metal: 0.6 }).box(p.a, 0, 0.25, -0.28, 0.8, 0.42, 0.07, { metal: 0.3 });
  g.box(p.s, 0, 0, -0.1, 0.14, 0.16, 0.6, { metal: 0.6 }).cyl(p.s, -0.04, 0, -0.8, 0.03, 0.03, 0.9, { rx: Math.PI / 2, metal: 0.9 }).cyl(p.s, 0.04, 0, -0.8, 0.03, 0.03, 0.9, { rx: Math.PI / 2, metal: 0.9 }).box(p.c, 0.18, -0.03, 0, 0.2, 0.2, 0.3);
  return { hull: h.out(), turret: t.out(), gun: g.out(), tPos: [0, 1.88, 0.35], gPos: [0, 0.32, -0.3], muzzle: [0, 0, -1.3], coax: [0, 0, -1.3] };
}

function vtol(team) {
  const p = P[team], h = new Build(), r = new Build();
  if (team === 'EFE') {
    h.hull(p.a, [[-3.6, 0.05], [-2.6, 0.62], [-1.2, 0.95], [1.2, 0.8], [4.0, 0.62], [4.1, 0.35], [1.4, -0.5], [-2.2, -0.6], [-3.3, -0.35]], 1.35, { metal: 0.25 });
    h.hull(p.d, [[-2.9, 0.42], [-1.9, 0.98], [-0.6, 1.05], [-0.4, 0.7], [-2.6, 0.2]], 0.95, { metal: 0.9 });
    for (const s of [-1, 1]) {
      h.hull(p.b, [[-0.9, 0], [0.7, 0.05], [0.9, -0.05], [-0.7, -0.09]], 1.9, { x: s * 1.55, y: 0.5, rz: s * 0.1 });
      h.hull(p.a, [[3.0, 0.4], [4.0, 1.7], [4.4, 1.7], [4.1, 0.4]], 0.12, { x: s * 0.45, rz: -s * 0.3 });
      h.box(p.g, s * 0.69, 0.32, 0.6, 0.03, 0.05, 2.4, { glow: 0.9 });
      h.cyl(p.s, s * 1.2, 0.02, -0.5, 0.18, 0.18, 1.3, { rx: Math.PI / 2, metal: 0.4 });
    }
  } else {
    h.box(p.a, 0, 0.1, -0.2, 1.7, 1.0, 4.2, { r: 0.4 }).box(p.d, 0, 0.2, -2.2, 1.2, 0.55, 0.6, { r: 0.4, metal: 0.6 }).cyl(p.g, 0, 0.2, -2.52, 0.17, 0.17, 0.08, { rx: Math.PI / 2, glow: 1.8 });
    h.box(p.b, 0, 0.62, 0.2, 1.0, 0.14, 3.0).hull(p.a, [[1.6, 0.3], [2.9, 1.5], [3.4, 1.5], [3.0, 0.2]], 0.16);
    for (const s of [-1, 1]) {
      h.box(p.c, s * 1.5, 0.25, 0, 1.8, 0.16, 0.7).box(p.g, s * 0.87, 0.15, 0.2, 0.03, 0.06, 2.6, { glow: 0.9 });
      h.box(p.s, s * 1.05, -0.35, -0.7, 0.4, 0.34, 1.4, { metal: 0.4 });
    }
  }
  for (const s of [-1, 1]) for (const z of team === 'EFE' ? [0] : [-0.95, 1.05]) {
    const R = team === 'EFE' ? 1.15 : 0.78, x = s * (team === 'EFE' ? 3.3 : 2.5);
    h.g(new THREE.TorusGeometry(R, 0.14, 8, 24).rotateX(Math.PI / 2), p.b, M(x, 0.55, z), { metal: 0.4 });
    h.g(new THREE.TorusGeometry(R, 0.05, 6, 24).rotateX(Math.PI / 2), p.g, M(x, 0.4, z), { glow: 0.7 });
    h.box(p.b, x, 0.55, z, R * 2, 0.07, 0.12).cyl(p.s, x, 0.55, z, 0.2, 0.14, 0.4);
  }
  h.box(p.d, 0, -0.62, -2.0, 0.24, 0.24, 0.6).cyl(p.s, 0, -0.66, -2.7, 0.05, 0.05, 1.1, { rx: Math.PI / 2, metal: 0.9 });
  for (const s of [-1, 1]) h.box(p.s, s * 0.75, -0.95, 0.2, 0.1, 0.08, 2.4).cyl(p.s, s * 0.7, -0.72, 0.9, 0.03, 0.03, 0.5).cyl(p.s, s * 0.7, -0.72, -0.6, 0.03, 0.03, 0.5);
  for (let i = 0; i < 4; i++) r.box(p.s, 0, 0, 0, 0.12, 0.03, 2.0, { ry: (i * Math.PI) / 4 });
  const R = team === 'EFE' ? 1.08 : 0.72;
  const fans = (team === 'EFE' ? [[3.3, 0], [-3.3, 0]] : [[2.5, -0.95], [-2.5, -0.95], [2.5, 1.05], [-2.5, 1.05]]).map(([x, z]) => [x, 0.6, z, R]);
  return { hull: h.out(), fan: r.out(), fans, muzzle: [0, -0.66, -3.4], pods: [[1.15, -0.1, -1.4], [-1.15, -0.1, -1.4]] };
}

export class VehicleFactory {
  constructor() {
    this.mat = { EFE: glowMaterial('vefe', { gain: 1.6, roughness: 0.66, grime: 2.6 }), ASC: glowMaterial('vasc', { gain: 3.2, roughness: 0.5, grime: 2.6 }) };
    this.geo = {};
    for (const t of ['EFE', 'ASC']) this.geo[t] = { tanque: tank(t), explorador: buggy(t), nave: vtol(t) };
    this.char = new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.95 });
  }
}

const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
let _id = 1;

export class Vehicle {
  constructor(war, team, kind, home) {
    this.war = war; this.team = team; this.kind = kind; this.home = home; this.id = 'v' + _id++;
    this.isVehicle = true;
    const D = (this.def = VEHICLES[kind]);
    this.name = D.name[team];
    const g = war.vfactory.geo[team][kind], mat = war.vfactory.mat[team];
    this.g = g;
    this.root = new THREE.Group();
    this.meshes = [];
    const mesh = (geo) => { const m = new THREE.Mesh(geo, mat); this.meshes.push(m); return m; };
    this.root.add(mesh(g.hull));
    if (g.turret) {
      this.turret = new THREE.Group(); this.turret.position.set(...g.tPos); this.turret.add(mesh(g.turret));
      this.gun = new THREE.Group(); this.gun.position.set(...g.gPos); this.gun.add(mesh(g.gun));
      this.turret.add(this.gun); this.root.add(this.turret);
    }
    if (g.fans) this.fans = g.fans.map(([x, y, z, r]) => { const m = mesh(g.fan); m.position.set(x, y, z); m.scale.set(r, 1, r); this.root.add(m); return m; });
    war.group.add(this.root);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.quat = new THREE.Quaternion();
    this.ctrl = { fwd: 0, steer: 0, side: 0, up: 0, aimYaw: 0, aimPitch: 0, fire: false, alt: false };
    this.collider = war.phys.addCollider({ shape: 'box', layer: war.phys.LAYER.ACTOR, surface: 'metal', owner: this, part: 'hull', hx: D.hx, hy: D.hy, hz: D.hz });
    this.collider.shape = 'box';
    this.spawn();
  }

  spawn() {
    const [x, z, yaw] = this.home;
    this.hp = this.def.hp; this.alive = true; this.driver = null; this.dead = 0; this.idle = 0;
    this.yaw = yaw; this.turretYaw = yaw; this.pitch = 0; this.roll = 0; this.gunPitch = 0; this.speed = 0; this.yawRate = 0;
    this.pos.set(x, this.war.world.floor(x, z) + (this.def.fly ? 1.05 : 0), z);
    this.vel.set(0, 0, 0); this.cdShell = 0; this.cdMg = 0; this.mag = this.def.shell?.mag ?? 1; this.recoil = 0; this.age = 0;
    this.collider.enabled = true;
    const mat = this.war.vfactory.mat[this.team];
    for (const m of this.meshes) m.material = mat;
    this.ground = true;
    this._place(1);
  }

  forward(out) { return out.set(0, 0, -1).applyQuaternion(this.quat); }
  /** Dirección real del arma principal. */
  aimDir(out) {
    if (this.def.fly) return this.forward(out);
    this.gun.updateWorldMatrix(true, false);
    return out.set(0, 0, -1).transformDirection(this.gun.matrixWorld);
  }
  muzzle(out, which = 'muzzle') {
    const p = this.g[which];
    if (this.def.fly) { this.root.updateWorldMatrix(true, false); return out.set(...p).applyMatrix4(this.root.matrixWorld); }
    this.gun.updateWorldMatrix(true, false);
    return out.set(...p).applyMatrix4(this.gun.matrixWorld);
  }

  update(dt) {
    this.age += dt;
    if (!this.alive) return this._wreck(dt);
    const c = this.ctrl;
    if (!this.driver) { this.override = null; c.fwd = c.steer = c.side = c.up = 0; c.fire = c.alt = false; }
    this.cdShell -= dt; this.cdMg -= dt; this.recoil = damp(this.recoil, 0, 5, dt);
    if (this.def.fly) this._fly(dt, c); else this._drive(dt, c);
    this._place(dt);
    if (this.driver) this._weapons(dt, c);
    // vuelve a la base si quedó abandonado lejos
    const far = Math.hypot(this.pos.x - this.home[0], this.pos.z - this.home[1]) > 14;
    this.idle = !this.driver && far ? this.idle + dt : 0;
    if (this.idle > 40) this.damage(9999, null, 'idle');
    if (this.hp < this.def.hp * 0.35) {
      this._smoke = (this._smoke ?? 0) - dt;
      if (this._smoke < 0) { this._smoke = 0.16; this.war.smoke(_v.copy(this.pos).setY(this.pos.y + 1.4), 1, 0.12); }
    }
  }

  _drive(dt, c) {
    const D = this.def, war = this.war;
    const target = c.fwd > 0 ? c.fwd * D.speed : c.fwd * D.rev;
    const inWater = war.world.map.sea != null && !war.world.map.ice && this.pos.y < war.world.map.sea - 0.2 ? 0.45 : 1;
    const slope = Math.sin(this.pitch) * 9;
    const a = Math.sign(target) !== Math.sign(this.speed) || target === 0 ? D.accel * 1.8 : D.accel;
    this.speed += clamp(target * inWater - this.speed, -a * dt, a * dt) - slope * dt * 0.35 * (Math.abs(this.speed) > 0.3 ? 1 : 0);
    const grip = D.kindTurn ?? (this.kind === 'tanque' ? 1 : clamp01(Math.abs(this.speed) / 4));
    this.yawRate = damp(this.yawRate, c.steer * D.turn * grip * (this.speed < -0.5 && this.kind !== 'tanque' ? -1 : 1), 7, dt);
    this.yaw += this.yawRate * dt;
    const nx = this.pos.x - Math.sin(this.yaw) * this.speed * dt, nz = this.pos.z - Math.cos(this.yaw) * this.speed * dt;
    if (this._free(nx, nz, this.yaw)) { this.pos.x = nx; this.pos.z = nz; }
    else {
      // desliza por el eje libre; si no hay, rebota
      if (this._free(nx, this.pos.z, this.yaw)) { this.pos.x = nx; this.speed *= 1 - 2.2 * dt; }
      else if (this._free(this.pos.x, nz, this.yaw)) { this.pos.z = nz; this.speed *= 1 - 2.2 * dt; }
      else { if (Math.abs(this.speed) > 7) this.damage(Math.abs(this.speed) * 2, null, 'crash'); this.speed *= -0.25; this.yaw -= this.yawRate * dt; }
    }
    this.vel.set(-Math.sin(this.yaw) * this.speed, 0, -Math.cos(this.yaw) * this.speed);
    const aim = this.override ?? { yaw: c.aimYaw, pitch: c.aimPitch };
    this.turretYaw += clamp(angDiff(aim.yaw, this.turretYaw), -D.turret * dt, D.turret * dt);
    this.gunPitch = damp(this.gunPitch, clamp(aim.pitch, -0.2, 0.5), 8, dt);
    // atropellos
    if (Math.abs(this.speed) > 4) war.runOver(this);
  }

  _free(x, z, yaw) {
    const D = this.def, s = Math.sin(yaw), c = Math.cos(yaw), nav = this.war.world.nav;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const px = x + lx * D.hx * 0.92 * c + lz * D.hz * 0.95 * s, pz = z - lx * D.hx * 0.92 * s + lz * D.hz * 0.95 * c;
      if (nav.isSolid(px, pz)) return false;
      if (this.war.world.map.sea != null && !this.war.world.map.ice && this.war.world.height(px, pz) < this.war.world.map.sea - 1.5) return false;
    }
    for (const o of this.war.vehicles) {
      if (o === this || Math.abs(o.pos.y - this.pos.y) > 3 || (!o.alive && o.dead > 6)) continue;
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
      this.roll = damp(this.roll, clamp(-this.yawRate * 0.42 - c.side * 0.3, -0.75, 0.75), 4, dt);
      _f.set(-Math.sin(this.yaw) * Math.cos(this.pitch * 0.7), Math.sin(this.pitch * 0.7), -Math.cos(this.yaw) * Math.cos(this.pitch * 0.7));
      _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _u.set(0, 0, 0).addScaledVector(_f, c.fwd * D.speed * (c.fwd < 0 ? 0.45 : 1)).addScaledVector(_r, c.side * D.speed * 0.5);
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
    this.ground = false;
    if (this.pos.y < floor) {
      if (this.vel.y < -11 || (sp > 26 && this.vel.y < -4)) this.damage((-this.vel.y) * 14 + sp * 4, null, 'crash');
      this.pos.y = floor; this.vel.y = Math.max(0, this.vel.y); this.ground = true;
      const f = 1 - Math.min(1, dt * 2.5);
      if (on && c.fwd <= 0) { this.vel.x *= f; this.vel.z *= f; }
      if (!on || c.fwd < 0.1) { this.pitch = damp(this.pitch, 0, 8, dt); this.roll = damp(this.roll, 0, 8, dt); }
    }
    this.speed = sp;
    this.rpm = damp(this.rpm ?? 0, on ? 1 : 0, 1.5, dt);
    for (const f of this.fans) f.rotation.y += dt * this.rpm * 34;
  }

  _place(dt) {
    const w = this.war.world, D = this.def;
    if (D.fly) this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
    else {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), hx = D.hx * 0.8, hz = D.hz * 0.8;
      const H = (lx, lz) => w.floor(this.pos.x + lx * c + lz * s, this.pos.z - lx * s + lz * c);
      const fl = H(-hx, -hz), fr = H(hx, -hz), bl = H(-hx, hz), br = H(hx, hz), mid = H(0, 0);
      const y = Math.max((fl + fr + bl + br) / 4, mid - 0.2) + (this.team === 'ASC' && this.kind === 'tanque' ? 0.25 + Math.sin(this.age * 2.2) * 0.04 : 0);
      this.pos.y = dt === 1 ? y : damp(this.pos.y, y, 14, dt);
      const p = Math.atan2((fl + fr) / 2 - (bl + br) / 2, hz * 2), r = Math.atan2((fr + br) / 2 - (fl + bl) / 2, hx * 2);
      const k = dt === 1 ? 1e3 : 9;
      this.pitch = damp(this.pitch, p, k, dt); this.roll = damp(this.roll, r, k, dt);
      this.quat.setFromEuler(_e.set(this.pitch + this.recoil * 0.02, this.yaw, this.roll, 'YXZ'));
      this.turret.rotation.y = angDiff(this.turretYaw, this.yaw);
      this.gun.rotation.x = this.gunPitch - this.pitch * Math.cos(this.turret.rotation.y) + this.roll * Math.sin(this.turret.rotation.y) * -1;
      this.gun.position.z = this.g.gPos[2] + this.recoil * 0.4;
    }
    this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    this.root.updateMatrixWorld(true);
    _m.compose(_v.set(0, D.fly ? 0.15 : D.hy, 0).applyQuaternion(this.quat).add(this.pos), this.quat, _u.set(1, 1, 1));
    this.collider.setMatrix(_m);
  }

  _weapons(dt, c) {
    const D = this.def, war = this.war;
    if (D.shell?.mag && this.mag <= 0) { this.reloadT = (this.reloadT ?? D.shell.reload) - dt; if (this.reloadT <= 0) { this.mag = D.shell.mag; this.reloadT = D.shell.reload; } }
    const main = this.kind === 'tanque' ? c.fire : c.alt, mg = this.kind === 'tanque' ? c.alt : c.fire;
    if (main && D.shell && this.cdShell <= 0 && this.mag > 0) {
      this.cdShell = D.shell.cd; this.recoil = 1;
      if (D.shell.mag) { this.mag--; this.reloadT = D.shell.reload; }
      this.aimDir(_f);
      if (D.fly) { const p = this.g.pods[this.mag & 1]; this.root.updateWorldMatrix(true, false); _v.set(...p).applyMatrix4(this.root.matrixWorld); if (this.aimPoint && this.driver.isPlayer) _f.copy(this.aimPoint).sub(_v).normalize(); }
      else this.muzzle(_v);
      war.launch({ kind: D.fly ? 'cohete' : 'obus', pos: _v, dir: _f, speed: D.shell.speed, dmg: D.shell.dmg, r: D.shell.r, team: this.team, owner: this.driver, grav: D.fly ? 2 : 6, from: this, inherit: D.fly ? this.vel : null });
      war.sound(D.fly ? 'rocket' : 'cannon', _v, this.driver.isPlayer);
      war.flash(_v, _f, D.fly ? 1.2 : 4);
    }
    if (mg && this.cdMg <= 0) {
      this.cdMg = 60 / D.mg.rpm;
      this.aimDir(_f); this.muzzle(_v, D.fly ? 'muzzle' : 'coax');
      if (D.fly && this.aimPoint && this.driver.isPlayer) _f.copy(this.aimPoint).sub(_v).normalize();
      const s = D.mg.spread + (this.driver.isPlayer ? 0 : 0.014);
      _f.x += (Math.random() - 0.5) * 2 * s; _f.y += (Math.random() - 0.5) * 2 * s; _f.z += (Math.random() - 0.5) * 2 * s; _f.normalize();
      war.bullet({ origin: _v, dir: _f, dmg: D.mg.dmg, range: 260, shooter: this.driver, team: this.team, cannon: !!D.mg.cannon, skip: this, weapon: D.mg.cannon ? 'Autocañón' : 'Ametralladora', vehicle: this, tracer: true });
      war.sound('mg', _v, this.driver.isPlayer);
      this._mgN = (this._mgN ?? 0) + 1;
      if (this._mgN % 2) war.flash(_v, _f, 1);
    }
  }

  repair(a) { if (this.alive) this.hp = Math.min(this.def.hp, this.hp + a); }

  damage(amount, by, how) {
    if (!this.alive || amount <= 0) return;
    if (this.team === 'EFE') amount *= 1 - this.war.bio.tier * 0.06;
    this.hp -= amount;
    this.lastBy = by ?? this.lastBy; this.lastHit = this.war.time;
    if (this.driver && !this.driver.isPlayer && by) this.driver.noticed(by);
    if (this.hp <= 0) this._explode(by, how);
  }

  _explode(by, how) {
    this.alive = false; this.dead = 0; this.collider.enabled = false;
    const d = this.driver;
    const killer = by ?? (this.war.time - (this.lastHit ?? -99) < 6 ? this.lastBy : null);
    this.driver = null;
    if (how !== 'idle') {
      this.war.explode(_v.copy(this.pos).setY(this.pos.y + 1).clone(), 7, 90, killer, this.team === 'EFE' ? 'ASC' : 'EFE', { vehicleBoom: true });
      this.war.vehicleKilled(this, killer);
    }
    if (d) this.war.kill(d, killer, how === 'crash' && !killer ? 'Accidente' : 'Vehículo');
    for (const m of this.meshes) m.material = this.war.vfactory.char;
  }

  _wreck(dt) {
    this.dead += dt;
    if (this.def.fly) {
      const f = this.war.world.floor(clamp(this.pos.x, -this.war.world.map.half + 3, this.war.world.map.half - 3), clamp(this.pos.z, -this.war.world.map.half + 3, this.war.world.map.half - 3)) + 0.7;
      if (this.pos.y > f) { this.vel.y -= 14 * dt; this.pos.addScaledVector(this.vel, dt); this.roll += dt * 2.4; this.pitch -= dt * 0.8; if (this.pos.y <= f) { this.pos.y = f; this.war.explode(this.pos.clone(), 6, 60, null, null, {}); this.pitch = 0.1; this.roll = 0.35; } }
      this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
      this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    }
    this._smoke = (this._smoke ?? 0) - dt;
    if (this.dead < 14 && this._smoke < 0) { this._smoke = 0.13; this.war.smoke(_v.copy(this.pos).setY(this.pos.y + 1.2), 1.7, this.dead < 5 ? 0.6 : 0); }
    if (this.dead > 14) this.root.position.y -= (this.dead - 14) * 0.6;
    if (this.dead > this.def.respawn) { this.root.position.copy(this.pos); this.spawn(); }
  }

  dispose() { this.war.phys.removeCollider(this.collider); this.root.removeFromParent(); }
}
