import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowMaterial, paint } from './glow.js';
import { clamp, clamp01, damp, lerp, smooth, angDiff } from './noise.js';

/**
 * Infantería. Una malla con esqueleto rígido por soldado (un draw call), pose
 * procedural: ciclo de piernas por fase, cadera que gira hacia el movimiento,
 * brazos por IK de dos huesos agarrados al arma, y caída al morir.
 *
 * EFE: Guardia Verde — poncho, máscara, placas de bioacero con vetas que se
 * encienden con el nivel. ASC: autómatas de carcasa cerámica y ojo único.
 */
const B = { hips: 0, chest: 1, head: 2, uaR: 3, laR: 4, uaL: 5, laL: 6, thR: 7, shR: 8, thL: 9, shL: 10, gun: 11, ftR: 12, ftL: 13 };
const JOINT = {
  hips: [null, 0, 0.98, 0], chest: ['hips', 0, 1.1, 0], head: ['chest', 0, 1.54, 0],
  uaR: ['chest', 0.2, 1.43, 0], laR: ['uaR', 0.2, 1.14, 0], uaL: ['chest', -0.2, 1.43, 0], laL: ['uaL', -0.2, 1.14, 0],
  thR: ['hips', 0.1, 0.94, 0], shR: ['thR', 0.1, 0.52, 0], thL: ['hips', -0.1, 0.94, 0], shL: ['thL', -0.1, 0.52, 0],
  gun: ['chest', 0.1, 1.34, -0.2], ftR: ['shR', 0.1, 0.1, 0], ftL: ['shL', -0.1, 0.1, 0],
};
const UA = 0.29, LA = 0.29, TH = 0.42, SH = 0.42;

const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

class Body {
  constructor() { this.list = []; }
  add(g, bone, color, m, o = {}) {
    if (m) g.applyMatrix4(m);
    this.list.push(paint(g, color, { ...o, bone: B[bone] }));
    return this;
  }
  box(bone, color, x, y, z, w, h, d, o = {}) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * (o.r ?? 0.28)), bone, color, M(x, y, z, o.rx, o.ry, o.rz), o); }
  cap(bone, color, x, y, z, r, h, o = {}) { return this.add(new THREE.CapsuleGeometry(r, h, 3, 9), bone, color, M(x, y, z, o.rx, o.ry, o.rz), o); }
  cyl(bone, color, x, y, z, r0, r1, h, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 10), bone, color, M(x, y, z, o.rx, o.ry, o.rz), o); }
  sph(bone, color, x, y, z, r, o = {}) { return this.add(new THREE.SphereGeometry(r, 12, 9, 0, 6.2832, 0, o.cut ?? Math.PI).scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1), bone, color, M(x, y, z, o.rx, o.ry, o.rz), o); }
  build() { return mergeGeometries(this.list); }
}

const G = { cloth: 0x4a5133, cloth2: 0x353b28, plate: 0x2b3a2c, leather: 0x3b2c20, poncho: 0x5c4a30, band: 0x8c3b22, vein: 0x6bff3a, steel: 0x2a2d2b };
const R = { shell: 0xb9b5ab, red: 0xa3221a, dark: 0x1c1e22, joint: 0x3a3d43, eye: 0xff3a22, steel: 0x2c3036 };

function gun(b, team, cls) {
  const s = team === 'EFE' ? G.steel : R.steel, acc = team === 'EFE' ? 0x5a4326 : R.shell, gl = team === 'EFE' ? G.vein : R.eye;
  const x = 0.1, y = 1.34, L = { asalto: 0.3, antitanque: 0.2, apoyo: 0.36, tirador: 0.5 }[cls];
  b.box('gun', s, x, y, -0.3, 0.05, 0.085, 0.42, { metal: 0.7 });
  b.cyl('gun', s, x, y + 0.012, -0.5 - L / 2, 0.013, 0.013, L, { rx: Math.PI / 2, metal: 0.9 });
  b.cyl('gun', s, x, y + 0.012, -0.5 - L, 0.021, 0.021, 0.07, { rx: Math.PI / 2, metal: 0.9 });
  b.box('gun', acc, x, y - 0.005, -0.03, 0.04, 0.1, 0.2);
  b.box('gun', acc, x, y, -0.55, 0.056, 0.06, 0.2);
  b.box('gun', s, x, y - 0.1, -0.17, 0.032, 0.11, 0.045, { rx: -0.3 });
  if (cls === 'apoyo') b.cyl('gun', s, x, y - 0.1, -0.33, 0.085, 0.085, 0.08, { rz: Math.PI / 2, seg: 14, metal: 0.4 });
  else b.box('gun', s, x, y - 0.12, -0.33, 0.028, 0.17, 0.06, { rx: 0.2 });
  b.cyl('gun', s, x, y + 0.075, -0.27, 0.02, 0.02, cls === 'tirador' ? 0.26 : 0.09, { rx: Math.PI / 2 });
  b.box('gun', gl, x + 0.027, y + 0.02, -0.38, 0.006, 0.012, 0.16, { glow: 1 });
}

function buildEFE(cls) {
  const b = new Body();
  b.box('hips', G.cloth2, 0, 0.97, 0, 0.32, 0.2, 0.21).box('hips', G.leather, 0, 1.05, 0, 0.34, 0.05, 0.23);
  for (const [x, z] of [[-0.13, -0.12], [0.02, -0.13], [0.17, -0.06], [-0.17, 0.06]]) b.box('hips', G.leather, x, 1.0, z, 0.09, 0.12, 0.07);
  b.box('chest', G.cloth, 0, 1.3, 0, 0.36, 0.42, 0.23, { r: 0.4 });
  // poncho: dos paños con guarda
  const pon = (r0, r1, y0, y1, c) => b.add(new THREE.CylinderGeometry(r0, r1, y1 - y0, 14, 1, true).scale(1, 1, 0.72), 'chest', c, M(0, (y0 + y1) / 2, 0));
  pon(0.12, 0.29, 1.34, 1.53, G.poncho); pon(0.29, 0.335, 1.2, 1.34, G.poncho); pon(0.337, 0.345, 1.16, 1.2, G.band); pon(0.345, 0.36, 1.08, 1.16, G.poncho);
  b.box('chest', G.plate, 0, 1.36, -0.17, 0.27, 0.23, 0.07, { metal: 0.8, rx: -0.12 });
  for (const s of [-1, 1]) b.box('chest', G.vein, s * 0.06, 1.36, -0.21, 0.012, 0.17, 0.012, { glow: 1, rz: s * 0.35 });
  b.box('chest', G.vein, 0, 1.27, -0.205, 0.012, 0.08, 0.012, { glow: 1 });
  b.box('chest', G.leather, 0, 1.34, 0.21, 0.27, 0.33, 0.14).cyl('chest', G.steel, 0.09, 1.38, 0.31, 0.05, 0.05, 0.26, { metal: 0.7 }).cyl('chest', G.vein, -0.07, 1.38, 0.3, 0.038, 0.038, 0.2, { glow: 0.8 });
  b.cyl('head', G.cloth2, 0, 1.55, 0, 0.075, 0.07, 0.09).sph('head', G.cloth, 0, 1.66, 0, 0.112, { sy: 1.1 });
  b.sph('head', G.plate, 0, 1.68, 0.005, 0.142, { cut: 1.75, sy: 1.0, metal: 0.55 });
  b.cyl('head', G.plate, 0, 1.69, 0.005, 0.165, 0.15, 0.022, { seg: 16, metal: 0.55 });
  b.box('head', G.steel, 0, 1.6, -0.09, 0.13, 0.1, 0.08);
  for (const s of [-1, 1]) {
    b.cyl('head', G.leather, s * 0.075, 1.57, -0.12, 0.038, 0.034, 0.055, { rx: Math.PI / 2, rz: s * 0.5 });
    b.box('head', G.vein, s * 0.042, 1.655, -0.116, 0.052, 0.022, 0.02, { glow: 1.2 });
    const a = s > 0 ? 'R' : 'L';
    b.cap('ua' + a, G.cloth, s * 0.2, 1.29, 0, 0.058, 0.2).sph('ua' + a, G.plate, s * 0.215, 1.42, 0, 0.1, { cut: 1.8, metal: 0.8, sy: 0.9, rz: -s * 0.35 });
    b.box('ua' + a, G.vein, s * 0.29, 1.4, 0, 0.012, 0.012, 0.12, { glow: 1 });
    b.cap('la' + a, G.cloth2, s * 0.2, 1.0, 0, 0.046, 0.18).box('la' + a, G.plate, s * 0.23, 1.02, 0, 0.04, 0.18, 0.09, { metal: 0.8 }).box('la' + a, G.leather, s * 0.2, 0.86, 0, 0.075, 0.1, 0.085);
    b.cap('th' + a, G.cloth, s * 0.1, 0.73, 0, 0.082, 0.26).box('th' + a, G.leather, s * 0.185, 0.76, 0, 0.05, 0.15, 0.11);
    b.cap('sh' + a, G.cloth2, s * 0.1, 0.32, 0, 0.062, 0.26).box('sh' + a, G.plate, s * 0.1, 0.36, -0.06, 0.1, 0.26, 0.05, { metal: 0.8 }).box('sh' + a, G.plate, s * 0.1, 0.54, -0.07, 0.11, 0.09, 0.06, { metal: 0.8 });
    b.box('ft' + a, G.leather, s * 0.1, 0.055, -0.05, 0.11, 0.11, 0.29);
  }
  if (cls === 'antitanque') b.cyl('chest', G.steel, -0.16, 1.45, 0.3, 0.07, 0.07, 0.95, { rz: 0.5, metal: 0.5 }).cyl('chest', G.band, -0.4, 1.87, 0.3, 0.075, 0.03, 0.16, { rz: 0.5 });
  if (cls === 'apoyo') b.box('chest', 0xc7c2b0, 0, 1.38, 0.29, 0.12, 0.12, 0.02).box('chest', 0xb02a1e, 0, 1.38, 0.303, 0.08, 0.026, 0.01).box('chest', 0xb02a1e, 0, 1.38, 0.303, 0.026, 0.08, 0.01);
  if (cls === 'tirador') b.add(new THREE.ConeGeometry(0.21, 0.3, 12, 1, true), 'head', G.poncho, M(0, 1.68, 0.05, 0.25));
  gun(b, 'EFE', cls);
  return b.build();
}

function buildASC(cls) {
  const b = new Body();
  b.box('hips', R.dark, 0, 0.97, 0, 0.26, 0.14, 0.17).box('hips', R.shell, 0, 0.99, -0.07, 0.17, 0.13, 0.08).cyl('hips', R.joint, 0, 1.07, 0, 0.07, 0.07, 0.12, { metal: 0.8 });
  b.box('chest', R.shell, 0, 1.36, -0.01, 0.37, 0.25, 0.24, { r: 0.42 }).box('chest', R.dark, 0, 1.2, 0, 0.23, 0.14, 0.17);
  b.box('chest', R.red, 0, 1.42, -0.115, 0.3, 0.055, 0.04).box('chest', R.dark, 0, 1.33, -0.125, 0.16, 0.08, 0.02).box('chest', R.eye, 0, 1.33, -0.138, 0.1, 0.014, 0.01, { glow: 1 });
  b.box('chest', R.dark, 0, 1.36, 0.17, 0.26, 0.28, 0.13, { metal: 0.4 });
  for (let i = 0; i < 4; i++) b.box('chest', i === 1 ? R.eye : R.joint, 0, 1.27 + i * 0.055, 0.238, 0.19, 0.022, 0.012, { glow: i === 1 ? 1 : 0, metal: 0.6 });
  b.cyl('head', R.joint, 0, 1.54, 0, 0.045, 0.045, 0.08, { metal: 0.8 });
  b.box('head', R.shell, 0, 1.655, 0.01, 0.19, 0.16, 0.22, { r: 0.45 }).box('head', R.dark, 0, 1.65, -0.095, 0.165, 0.085, 0.04, { r: 0.4 });
  b.cyl('head', R.eye, 0.03, 1.65, -0.117, 0.027, 0.027, 0.02, { rx: Math.PI / 2, seg: 14, glow: 1.5 }).box('head', R.eye, -0.045, 1.65, -0.117, 0.03, 0.01, 0.01, { glow: 0.8 });
  b.box('head', R.red, 0, 1.735, 0.01, 0.05, 0.02, 0.2).cyl('head', R.joint, 0.09, 1.79, 0.07, 0.006, 0.004, 0.2, { metal: 0.8 });
  for (const s of [-1, 1]) {
    const a = s > 0 ? 'R' : 'L';
    b.sph('ua' + a, R.joint, s * 0.2, 1.43, 0, 0.062, { metal: 0.8 }).box('ua' + a, s > 0 ? R.red : R.shell, s * 0.235, 1.4, 0, 0.11, 0.17, 0.17, { r: 0.42 });
    b.cyl('ua' + a, R.joint, s * 0.2, 1.24, 0, 0.032, 0.036, 0.2, { metal: 0.8 });
    b.sph('la' + a, R.joint, s * 0.2, 1.14, 0, 0.045, { metal: 0.8 }).box('la' + a, R.shell, s * 0.2, 1.0, 0, 0.09, 0.2, 0.1, { r: 0.4 }).box('la' + a, R.dark, s * 0.2, 0.86, 0, 0.06, 0.09, 0.075);
    b.sph('th' + a, R.joint, s * 0.1, 0.94, 0, 0.065, { metal: 0.8 }).box('th' + a, R.shell, s * 0.105, 0.75, -0.01, 0.13, 0.27, 0.15, { r: 0.4 }).cyl('th' + a, R.joint, s * 0.1, 0.6, 0, 0.034, 0.04, 0.14, { metal: 0.8 });
    b.sph('sh' + a, R.joint, s * 0.1, 0.52, 0, 0.055, { metal: 0.8 }).box('sh' + a, R.shell, s * 0.1, 0.34, -0.015, 0.1, 0.25, 0.12, { r: 0.4 }).box('sh' + a, R.red, s * 0.1, 0.53, -0.055, 0.085, 0.07, 0.04).cyl('sh' + a, R.joint, s * 0.1, 0.16, 0.01, 0.028, 0.032, 0.14, { metal: 0.8 });
    b.box('ft' + a, R.dark, s * 0.1, 0.05, -0.05, 0.12, 0.09, 0.3).box('ft' + a, R.shell, s * 0.1, 0.09, -0.02, 0.1, 0.06, 0.14);
  }
  if (cls === 'antitanque') b.cyl('chest', R.shell, 0.26, 1.6, 0.08, 0.075, 0.075, 0.8, { rx: Math.PI / 2 }).cyl('chest', R.red, 0.26, 1.6, -0.36, 0.08, 0.08, 0.08, { rx: Math.PI / 2 });
  if (cls === 'apoyo') b.cyl('chest', R.shell, -0.1, 1.42, 0.29, 0.07, 0.07, 0.3).cyl('chest', R.eye, 0.08, 1.42, 0.29, 0.05, 0.05, 0.24, { glow: 0.5 });
  if (cls === 'tirador') b.cyl('head', R.dark, -0.13, 1.68, -0.05, 0.03, 0.035, 0.2, { rx: Math.PI / 2 }).cyl('head', R.eye, -0.13, 1.68, -0.155, 0.02, 0.02, 0.01, { rx: Math.PI / 2, glow: 1.4 });
  gun(b, 'ASC', cls);
  return b.build();
}

export class SoldierFactory {
  constructor() {
    this.geo = {};
    this.mat = { EFE: glowMaterial('efe', { gain: 1.4, roughness: 0.8, grime: 14 }), ASC: glowMaterial('asc', { gain: 3.2, roughness: 0.45, grime: 11 }) };
    for (const c of ['asalto', 'antitanque', 'apoyo', 'tirador']) {
      this.geo['EFE' + c] = buildEFE(c);
      this.geo['ASC' + c] = buildASC(c);
    }
    for (const k in this.geo) this.geo[k].boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5);
  }
  make(team, cls) { return new SoldierView(this, team, cls); }
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0), _e = new THREE.Euler();

export class SoldierView {
  constructor(factory, team, cls) {
    this.f = factory;
    this.team = team;
    const bones = [];
    for (const k in JOINT) { const o = new THREE.Bone(); o.name = k; bones[B[k]] = o; }
    for (const k in JOINT) {
      const [p, x, y, z] = JOINT[k], o = bones[B[k]];
      if (p) { const [, px, py, pz] = JOINT[p]; o.position.set(x - px, y - py, z - pz); bones[B[p]].add(o); } else o.position.set(x, y, z);
    }
    this.bones = bones;
    this.mesh = new THREE.SkinnedMesh(factory.geo[team + cls], factory.mat[team]);
    this.mesh.add(bones[0]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones));
    this.mesh.boundingSphere = factory.geo[team + cls].boundingSphere.clone();
    this.mesh.name = 'soldier';
    this.phase = Math.random() * 6;
    this.crouch = 0; this.run = 0; this.hipYaw = 0; this.lean = 0; this.kick = 0; this.dead = 0; this.fall = 1; this.amp = 0;
    this.gunBase = bones[B.gun].position.clone();
    this.skip = 0;
  }
  setClass(cls) { this.mesh.geometry = this.f.geo[this.team + cls]; }
  reset() { this.dead = 0; this.crouch = 0; this.fall = Math.random() < 0.5 ? 1 : -1; this.mesh.rotation.set(0, 0, 0); }

  _arm(up, lo, shoulder, target, side) {
    // hueso apuntando a -Y; codo hacia afuera y abajo
    _a.copy(target).sub(shoulder);
    let d = clamp(_a.length(), 0.08, UA + LA - 0.005);
    _a.normalize();
    const cosA = clamp((UA * UA + d * d - LA * LA) / (2 * UA * d), -1, 1);
    const ang = Math.acos(cosA);
    _b.set(side * 0.75, -1, 0.15);
    _b.addScaledVector(_a, -_b.dot(_a)).normalize();
    _c.copy(_a).multiplyScalar(Math.cos(ang)).addScaledVector(_b, Math.sin(ang)); // dir codo
    _q.setFromUnitVectors(_down, _c);
    up.quaternion.copy(_q);
    _d.copy(_a).multiplyScalar(d).addScaledVector(_c, -UA).normalize();
    _d.applyQuaternion(_q2.copy(_q).invert());
    lo.quaternion.setFromUnitVectors(_down, _d);
  }

  update(dt, s) {
    const b = this.bones, m = this.mesh;
    m.position.copy(s.pos);
    if (!s.alive) return this._death(dt, s);
    const sp = Math.hypot(s.vel.x, s.vel.z);
    const fwd = -Math.sin(s.yaw) * s.vel.x - Math.cos(s.yaw) * s.vel.z;
    const side = Math.cos(s.yaw) * s.vel.x - Math.sin(s.yaw) * s.vel.z;
    const back = fwd < -0.4;
    this.run = damp(this.run, s.sprinting && sp > 4 ? 1 : 0, 9, dt);
    this.crouch = damp(this.crouch, s.crouched ? 1 : 0, 10, dt);
    this.amp = damp(this.amp, clamp01(sp / 5.6), 10, dt);
    this.kick = damp(this.kick, 0, 16, dt);
    const wantHip = sp > 0.5 ? clamp(Math.atan2(-side * (back ? -1 : 1), Math.abs(fwd) + 0.01), -1, 1) : 0;
    this.hipYaw = damp(this.hipYaw, wantHip, 8, dt);
    this.phase += dt * (back ? -1 : 1) * (sp > 0.3 ? 2.6 + sp * 1.55 : 0);
    const A = this.amp * lerp(0.62, 0.95, this.run), cr = this.crouch;
    m.rotation.set(0, s.yaw, 0);
    // piernas
    let low = 0;
    const legs = [[B.thR, B.shR, B.ftR, 0], [B.thL, B.shL, B.ftL, Math.PI]];
    for (const [t, k, f, o] of legs) {
      const p = this.phase + o;
      const split = sp < 0.3 ? (o ? 0.16 : -0.1) : 0;
      const th = Math.sin(p) * A + cr * (o ? 1.15 : 0.35) + split + this.run * 0.12;
      const kn = -(0.1 + Math.max(0, Math.cos(p)) * A * 1.35 + cr * (o ? 1.5 : 1.55) + Math.abs(split) * 0.7);
      b[t].rotation.set(th, 0, o ? -0.04 : 0.04);
      b[k].rotation.set(kn, 0, 0);
      const ankle = -(th + kn);
      b[f].rotation.set(clamp(ankle, -0.9, 0.9) * 0.85, 0, 0);
      low = Math.max(low, TH * Math.cos(th) + SH * Math.cos(th + kn));
    }
    const hipY = low + 0.14;
    b[B.hips].position.set(0, hipY + Math.abs(Math.sin(this.phase)) * 0.02 * A, 0);
    b[B.hips].rotation.set(0, this.hipYaw, 0);
    // torso y cabeza: pitch de la mira repartido
    const pitch = s.aimPitch ?? 0, lean = this.run * 0.3 + cr * 0.32 + 0.06;
    const tw = Math.sin(this.phase) * 0.1 * A;
    b[B.chest].rotation.set(-lean + pitch * 0.75 + this.kick * 0.05, -this.hipYaw + tw * (1 - this.run * 0.2), 0, 'YXZ');
    b[B.head].rotation.set(lean * 0.9 + pitch * 0.2, -tw * 0.8, 0);
    // arma
    const g = b[B.gun], rl = s.reloadT > 0 ? Math.sin(clamp01(s.reloadT / 1.9) * Math.PI) : 0;
    const r = this.run;
    g.position.copy(this.gunBase);
    g.position.x += -0.03 * (1 - r) - r * 0.06; g.position.y += 0.07 * (1 - r) - r * 0.12; g.position.z += this.kick * 0.05 + r * 0.06;
    g.rotation.set(lean * (1 - r) + pitch * 0.25 - r * 0.35 - rl * 0.2, r * 0.75, rl * 0.45 + r * 0.25);
    g.updateMatrix();
    const S = 0.2;
    _c.set(0, -0.12, 0.03).applyEuler(g.rotation).add(g.position); const hx = _c.x, hy = _c.y, hz = _c.z;
    this._arm(b[B.uaR], b[B.laR], _d.set(S, 0.33, 0).clone(), new THREE.Vector3(hx, hy, hz), 1);
    const lx = -0.02, ly = lerp(-0.05, -0.22, rl), lz = lerp(-0.33, -0.12, rl);
    _c.set(lx, ly, lz).applyEuler(g.rotation).add(g.position);
    this._arm(b[B.uaL], b[B.laL], new THREE.Vector3(-S, 0.33, 0), _c.clone(), -1);
  }

  _death(dt, s) {
    this.dead += dt;
    const b = this.bones, t = smooth(0, 0.62, this.dead), k = smooth(0, 0.3, this.dead) * (1 - t * 0.65);
    const m = this.mesh;
    m.rotation.set(this.fall * t * 1.5, s.yaw, t * 0.16 * this.fall, 'YXZ');
    m.position.y += t * 0.14 - Math.max(0, this.dead - 9) * 0.25;
    b[B.hips].position.y = lerp(0.98, 0.62, k);
    for (const [th, sh, o] of [[B.thR, B.shR, 0.25], [B.thL, B.shL, -0.1]]) { b[th].rotation.set(k * 1.2 + o * t, 0, o * t); b[sh].rotation.set(-k * 1.9 - 0.25 * t, 0, 0); }
    b[B.chest].rotation.set(-k * 0.5, 0, t * 0.12);
    b[B.head].rotation.set(-t * 0.3 * this.fall, t * 0.5, 0);
    b[B.uaR].rotation.set(t * 0.5, 0, t * 1.1); b[B.uaL].rotation.set(-t * 0.3, 0, -t * 1.25);
    b[B.laR].rotation.set(t * 0.4, 0, 0); b[B.laL].rotation.set(t * 0.6, 0, 0);
    b[B.gun].rotation.set(-0.5 * t, t * 0.8, t * 1.2); b[B.gun].position.set(0.22, 0.02 - t * 0.02, -0.25);
  }

  muzzle(out) {
    const g = this.bones[B.gun];
    g.updateWorldMatrix(true, false);
    return out.set(0, 0.01, -0.62).applyMatrix4(g.matrixWorld);
  }
}
