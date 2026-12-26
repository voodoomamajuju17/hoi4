import * as THREE from 'three';
import { Rig } from './modelos.js';
import { clamp, clamp01, damp, lerp, smooth } from './noise.js';

/**
 * Infantería con los modelos del mod: la EFE usa las figuras de Infantería, Marina y Montaña; la ASC, sus
 * autómatas vueltos a modelar con detalle (tools/modelos/asc_automata.py).
 *
 * Las piernas, el torso y la mira son por código, así valen para cualquier velocidad y dirección. Los brazos de la
 * EFE salen de la pose de tiro del mod; los de la ASC se resuelven por cinemática inversa sobre el arma.
 */
export const CLASES = ['asalto', 'antitanque', 'apoyo', 'tirador'];
export const SOLDADOS = CLASES.flatMap((c) => ['EFE_' + c, 'ASC_' + c]);
const LUZ = { EFE: 0x6bff3a, ASC: 0xff3a22 };
// el verde de la EFE se pierde contra la estepa a la sombra: se levanta un poco
const TONO = { EFE: new THREE.Color(2.5, 2.1, 1.9), ASC: new THREE.Color(1, 1, 1) };

const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const DOWN = new V3(0, -1, 0);
const _v = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _s = new V3(), _q = new Q4(), _q2 = new Q4(), _qi = new Q4(), _e = new THREE.Euler();
const _H = new Q4(), _C = new Q4(), _A = new Q4(), _wHip = new Q4(), _wChest = new Q4(), _wTh = new Q4(), _wSh = new Q4();

/** Medidas y giros de referencia de un modelo, calculados una vez. */
function preparar(M) {
  if (M.ref) return M.ref;
  const I = M.idx, W = M.mundo, R = { I, W };
  const largo = (a, b) => W[I[a]].t.distanceTo(W[I[b]].t);
  // giro que tendría el hueso si apuntara derecho hacia abajo
  const abajo = (a, b) => new Q4().setFromUnitVectors(_v.copy(W[I[b]].t).sub(W[I[a]].t).normalize(), DOWN).multiply(W[I[a]].q);
  for (const s of ['R', 'L']) { R['th' + s] = abajo('th' + s, 'sh' + s); R['sh' + s] = abajo('sh' + s, 'ft' + s); R['ft' + s] = W[I['ft' + s]].q; }
  R.TH = (largo('thR', 'shR') + largo('thL', 'shL')) / 2; R.SH = (largo('shR', 'ftR') + largo('shL', 'ftL')) / 2;
  R.pie = (W[I.ftR].t.y + W[I.ftL].t.y) / 2; R.cad = W[I.hips].t.y - (W[I.thR].t.y + W[I.thL].t.y) / 2;
  // pose de los brazos: apuntando (attack) y de marcha (move)
  const pose = (clip, f) => {
    const c = M.clips[clip], q = M.huesos.map((h) => new Q4(...h.q));
    if (c) c.q.forEach((h, i) => { const o = (Math.min(f, c.f - 1) * c.q.length + i) * 4; q[h].set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]).normalize(); });
    const w = []; M.huesos.forEach((h, i) => { w[i] = h.p >= 0 ? w[h.p].clone().multiply(q[i]) : q[i].clone(); });
    return { q, w };
  };
  R.ik = I.gun !== undefined;
  R.tiro = pose(R.ik ? '' : 'attack', 12); R.marcha = pose(R.ik ? '' : 'move', 0);
  // boca del arma: el vértice más adelantado con la pose de tiro
  const g = R.ik ? I.gun : I.hdR, geo = M.geos[0], p = geo.attributes.position, si = geo.attributes.skinIndex, inv = W[g].q.clone().invert(), gira = R.tiro.w[g];
  let m = 1e9; R.boca = new V3(); R.arma = g;
  for (let i = 0; i < p.count; i++) if (si.getX(i) === g) { _a.fromBufferAttribute(p, i).sub(W[g].t).applyQuaternion(inv); _b.copy(_a).applyQuaternion(gira); if (_b.z < m) { m = _b.z; R.boca.copy(_a); } }
  if (R.ik) {
    R.UA = W[I.uaR].t.distanceTo(W[I.laR].t); R.LA = 0.29;
    R.hR = W[I.uaR].t.clone().sub(W[I.chest].t); R.hL = W[I.uaL].t.clone().sub(W[I.chest].t); R.gun = W[I.gun].t.clone().sub(W[I.chest].t);
  }
  return (M.ref = R);
}

export class SoldierFactory {
  constructor(modelos) {
    this.M = modelos; this.mat = {};
    for (const t of ['EFE', 'ASC']) this.mat[t] = { userData: { uGlow: { value: 1 } } };
    this.ojo = new V3(); this.zoom = 1;
  }
  modelo(team, cls) { return this.M.m[team + '_' + cls]; }
  material(team, cls) { const m = this.modelo(team, cls); return this.M.material(m.tex, { glow: this.mat[team].userData.uGlow, luz: LUZ[team], color: TONO[team] }); }
  make(team, cls) { return new SoldierView(this, team, cls); }
}

export class SoldierView {
  constructor(factory, team, cls) {
    this.f = factory; this.team = team;
    this.rig = new Rig(factory.modelo(team, cls), factory.material(team, cls));
    this.mesh = this.rig.mesh;
    this.mesh.name = 'soldier';
    this.phase = Math.random() * 6;
    this.crouch = 0; this.run = 0; this.hipYaw = 0; this.kick = 0; this.dead = 0; this.fall = 1; this.amp = 0;
    this._clase();
  }
  _clase() { this.R = preparar(this.rig.M); this.mesh.boundingSphere.set(_v.set(0, 0.9, 0), 1.7); }
  setClass(cls) {
    const M = this.f.modelo(this.team, cls);
    if (M === this.rig.M) return;
    this.rig.poner(M); this.mesh.material = this.f.material(this.team, cls);
    this._clase();
  }
  reset() { this.dead = 0; this.crouch = 0; this.fall = Math.random() < 0.5 ? 1 : -1; this.mesh.rotation.set(0, 0, 0); }

  _detalle(p) {
    const d = this.f.ojo.distanceTo(p) * this.f.zoom;
    this.rig.detalle(d < 15 ? 0 : d < 42 ? 1 : 2);
  }

  /** Deja al hueso con el giro `w` en el espacio del modelo, dado el de su padre. */
  _pon(k, w, padre) { this.rig.b[k].quaternion.copy(_qi.copy(padre).invert()).multiply(w); }

  _arm(s, hombro, target, side) {
    // hueso apuntando a -Y; codo hacia afuera y abajo
    const { UA, LA } = this.R;
    _a.copy(target).sub(hombro);
    const d = clamp(_a.length(), 0.08, UA + LA - 0.005);
    _a.normalize();
    const ang = Math.acos(clamp((UA * UA + d * d - LA * LA) / (2 * UA * d), -1, 1));
    _b.set(side * 0.75, -1, 0.15);
    _b.addScaledVector(_a, -_b.dot(_a)).normalize();
    _c.copy(_a).multiplyScalar(Math.cos(ang)).addScaledVector(_b, Math.sin(ang));
    const up = this.rig.b['ua' + s].quaternion.setFromUnitVectors(DOWN, _c);
    _d.copy(_a).multiplyScalar(d).addScaledVector(_c, -UA).normalize().applyQuaternion(_q2.copy(up).invert());
    this.rig.b['la' + s].quaternion.setFromUnitVectors(DOWN, _d);
  }

  _piernas(A, cr, sp) {
    const R = this.R;
    let low = 0;
    for (const s of ['R', 'L']) {
      const o = s === 'L' ? Math.PI : 0, p = this.phase + o;
      const split = sp < 0.3 ? (o ? 0.16 : -0.1) : 0;
      const th = Math.sin(p) * A + cr * (o ? 1.15 : 0.35) + split + this.run * 0.12;
      const kn = -(0.1 + Math.max(0, Math.cos(p)) * A * 1.35 + cr * (o ? 1.5 : 1.55) + Math.abs(split) * 0.7);
      const ankle = clamp(-(th + kn), -0.9, 0.9) * 0.85;
      _wTh.setFromEuler(_e.set(th, 0, o ? -0.05 : 0.05, 'XYZ')).premultiply(_H).multiply(R['th' + s]);
      this._pon('th' + s, _wTh, _wHip);
      _wSh.setFromEuler(_e.set(th + kn, 0, o ? -0.02 : 0.02, 'XYZ')).premultiply(_H).multiply(R['sh' + s]);
      this._pon('sh' + s, _wSh, _wTh);
      _q.setFromEuler(_e.set(th + kn + ankle, 0, 0, 'XYZ')).premultiply(_H).multiply(R['ft' + s]);
      this._pon('ft' + s, _q, _wSh);
      low = Math.max(low, R.TH * Math.cos(th) + R.SH * Math.cos(th + kn));
    }
    return low + R.pie + R.cad;
  }

  update(dt, s) {
    const b = this.rig.b, m = this.mesh, R = this.R;
    m.position.copy(s.pos);
    this._detalle(s.pos);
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
    const r = this.run, cr = this.crouch, A = this.amp * lerp(0.62, 0.95, r);
    m.rotation.set(0, s.yaw, 0);
    _H.setFromEuler(_e.set(0, this.hipYaw, 0, 'YXZ'));
    _wHip.copy(_H).multiply(R.W[R.I.hips].q);
    b.hips.quaternion.copy(_wHip);
    const y = this._piernas(A, cr, sp);
    b.hips.position.set(0, y + Math.abs(Math.sin(this.phase)) * 0.02 * A, 0);
    // torso y cabeza: la mira se reparte entre los dos
    const pitch = s.aimPitch ?? 0, lean = r * 0.3 + cr * 0.32 + 0.06, tw = Math.sin(this.phase) * 0.1 * A;
    _C.setFromEuler(_e.set(-lean + pitch * 0.75 + this.kick * 0.05, tw * (1 - r * 0.2), 0, 'YXZ'));
    _wChest.copy(_C).multiply(_q.copy(R.tiro.w[R.I.chest]).slerp(R.marcha.w[R.I.chest], r));
    this._pon('chest', _wChest, _wHip);
    _q.setFromEuler(_e.set(pitch * 0.95 - lean * 0.1, tw * 0.2, 0, 'YXZ')).multiply(_q2.copy(R.tiro.w[R.I.head]).slerp(R.marcha.w[R.I.head], r * 0.6));
    this._pon('head', _q, _wChest);
    const rl = s.reloadT > 0 ? Math.sin(clamp01(s.reloadT / 1.9) * Math.PI) : 0;
    if (R.ik) this._brazosArma(pitch, lean, r, rl); else this._brazosPose(pitch, lean, r, rl, tw);
  }

  /** Brazos con la pose del mod: giran juntos desde los hombros para seguir la mira. */
  _brazosPose(pitch, lean, r, rl, tw) {
    const b = this.rig.b, R = this.R, T = R.tiro, K = R.marcha, I = R.I;
    _A.setFromEuler(_e.set(pitch + this.kick * 0.06 - rl * 0.3, tw * 0.5, rl * 0.12, 'YXZ')).slerp(_q.copy(_C).multiply(_q2.setFromAxisAngle(_v.set(1, 0, 0), -0.12)), r);
    for (const s of ['R', 'L']) {
      const u = I['ua' + s], l = I['la' + s], h = I['hd' + s];
      _q.copy(T.w[u]).slerp(K.w[u], r).premultiply(_A);
      this._pon('ua' + s, _q, _wChest);
      b['la' + s].quaternion.copy(T.q[l]).slerp(K.q[l], r);
      b['hd' + s].quaternion.copy(T.q[h]).slerp(K.q[h], r);
    }
    if (rl > 0) b.laL.quaternion.multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), rl * 0.55)); // la zurda va al cargador
  }

  /** Brazos por cinemática inversa: agarran el arma, que cuelga del pecho. */
  _brazosArma(pitch, lean, r, rl) {
    const g = this.rig.b.gun, R = this.R;
    g.position.copy(R.gun);
    g.position.x += -0.03 * (1 - r) - r * 0.06; g.position.y += 0.07 * (1 - r) - r * 0.12; g.position.z += this.kick * 0.05 + r * 0.06;
    g.rotation.set(lean * (1 - r) + pitch * 0.25 - r * 0.35 - rl * 0.2, r * 0.75, rl * 0.45 + r * 0.25);
    _s.set(0, -0.105, 0.045).applyEuler(g.rotation).add(g.position);
    this._arm('R', R.hR, _s, 1);
    _s.set(-0.02, lerp(-0.045, -0.22, rl), lerp(-0.29, -0.12, rl)).applyEuler(g.rotation).add(g.position);
    this._arm('L', R.hL, _s, -1);
  }

  _death(dt, s) {
    this.dead += dt;
    const b = this.rig.b, R = this.R, t = smooth(0, 0.62, this.dead), k = smooth(0, 0.3, this.dead) * (1 - t * 0.65), m = this.mesh, f = this.fall;
    m.rotation.set(f * t * 1.5, s.yaw, t * 0.16 * f, 'YXZ');
    m.position.y += t * 0.15 - Math.max(0, this.dead - 9) * 0.25;
    _H.identity(); _wHip.copy(R.W[R.I.hips].q); b.hips.quaternion.copy(_wHip);
    b.hips.position.set(0, lerp(R.W[R.I.hips].t.y, 0.62, k), 0);
    for (const [l, o] of [['R', 0.25], ['L', -0.1]]) {
      _wTh.setFromEuler(_e.set(k * 1.2 + o * t, 0, o * t, 'XYZ')).multiply(R['th' + l]); this._pon('th' + l, _wTh, _wHip);
      _wSh.setFromEuler(_e.set(-k * 0.7 + o * t - 0.25 * t, 0, o * t, 'XYZ')).multiply(R['sh' + l]); this._pon('sh' + l, _wSh, _wTh);
      _q.setFromEuler(_e.set(-0.5 * t, 0, 0, 'XYZ')).multiply(R['ft' + l]); this._pon('ft' + l, _q, _wSh);
    }
    _C.setFromEuler(_e.set(-k * 0.5, 0, t * 0.12, 'YXZ')); _wChest.copy(_C).multiply(R.W[R.I.chest].q); this._pon('chest', _wChest, _wHip);
    _q.setFromEuler(_e.set(-t * 0.3 * f, t * 0.5, 0, 'YXZ')).multiply(R.W[R.I.head].q); this._pon('head', _q, _wChest);
    if (R.ik) {
      b.uaR.rotation.set(t * 0.5, 0, t * 1.1); b.uaL.rotation.set(-t * 0.3, 0, -t * 1.25); b.laR.rotation.set(t * 0.4, 0, 0); b.laL.rotation.set(t * 0.6, 0, 0);
      b.gun.rotation.set(-0.5 * t, t * 0.8, t * 1.2); b.gun.position.set(0.22, 0.02 - t * 0.02, -0.25);
    } else for (const [l, o] of [['R', 1], ['L', -1]]) {
      const u = R.I['ua' + l];
      _q.setFromEuler(_e.set(t * 0.35, 0, o * t * 0.75, 'YXZ')).multiply(_C).multiply(R.tiro.w[u]); this._pon('ua' + l, _q, _wChest);
      b['la' + l].quaternion.copy(R.tiro.q[R.I['la' + l]]);
    }
  }

  muzzle(out) {
    const g = this.rig.bones[this.R.arma];
    g.updateWorldMatrix(true, false);
    return out.copy(this.R.boca).applyMatrix4(g.matrixWorld);
  }
}
