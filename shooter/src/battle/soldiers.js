import * as THREE from 'three';
import { Rig } from './modelos.js';
import { angDiff, clamp, clamp01, damp, lerp, smooth } from './noise.js';
import { Muneco } from './muneco.js';
import { FACCIONES, modelo } from '../facciones/index.js';

/**
 * Infantería de todas las facciones sobre un mismo esqueleto (tools/modelos/efe_infantes.py, asc_automata.py, nre_legionarios.py).
 *
 * Nada de clips grabados: cada pie sigue su recorrido (apoya, empuja, vuela) y la pierna se resuelve hacia atrás, así vale para
 * cualquier velocidad y dirección sin patinar. El arma se pone donde toca (al hombro, baja, cruzada al correr, inclinada al recargar) y
 * las manos van a buscarla. Al morir el cuerpo pasa a ser un muñeco con física (muneco.js).
 */
export const CLASES = ['asalto', 'antitanque', 'apoyo', 'tirador'];

const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const DOWN = new V3(0, -1, 0);
const _v = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _s = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _p = new V3();
const _q = new Q4(), _q2 = new Q4(), _qi = new Q4(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const _wHip = new Q4(), _wChest = new Q4(), _wGun = new Q4(), _wTh = new Q4(), _wSh = new Q4();
const giro = (q, x, y, z) => q.setFromEuler(_e.set(x, y, z, 'YXZ'));
const frac = (x) => x - Math.floor(x);

// mano de apoyo, en el espacio del arma: [x, y, z]
const GUARDA = { asalto: [-0.02, -0.045, -0.29], antitanque: [-0.02, -0.06, -0.25], apoyo: [-0.02, -0.05, -0.27], tirador: [-0.02, -0.04, -0.3], martillo: [0, -0.42, 0.045] }; GUARDA.general = GUARDA.asalto;      // el oficial lleva el fusil de asalto de su facción
// de dónde se toma lo que se cambia al recargar
const TOMA = { asalto: [0, -0.12, -0.11], antitanque: [0, 0.03, -0.62], apoyo: [-0.03, -0.12, -0.03], tirador: [0, -0.09, -0.09], martillo: [0, 0, 0] }; TOMA.general = TOMA.asalto;
const PORTATIL = { asalto: 1, apoyo: 1, general: 1 };      // a estos se les mide el cargador en el modelo (preparar)

/** Medidas de un modelo, calculadas una vez. */
function preparar(M) {
  if (M.ref) return M.ref;
  const I = M.idx, W = M.mundo, R = { I }, largo = (a, b) => W[I[a]].t.distanceTo(W[I[b]].t), rel = (a, b) => W[I[a]].t.clone().sub(W[I[b]].t);
  R.TH = largo('thR', 'shR'); R.SH = largo('shR', 'ftR'); R.pie = W[I.ftR].t.y;
  R.UA = largo('uaR', 'laR'); R.LA = 0.29;
  R.cR = rel('thR', 'hips'); R.cL = rel('thL', 'hips'); R.hR = rel('uaR', 'chest'); R.hL = rel('uaL', 'chest'); R.gun = rel('gun', 'chest');
  R.alto = R.TH + R.SH + R.pie - R.cR.y;
  // boca del arma: el vértice más adelantado
  const geo = M.geos[0], p = geo.attributes.position, si = geo.attributes.skinIndex; let m = 1e9; R.boca = new V3();
  for (let i = 0; i < p.count; i++) if (si.getX(i) === I.gun && p.getZ(i) < m) { m = p.getZ(i); R.boca.fromBufferAttribute(p, i); }
  R.boca.sub(W[I.gun].t); R.boca.x = 0; R.boca.y = clamp(R.boca.y, 0, 0.08);
  // y el cargador: del medio para abajo es de donde se lo agarra al recargar (cada facción lo tiene en otro lado)
  if (I.carg !== undefined) { const c = new THREE.Box3(); for (let i = 0; i < p.count; i++) if (si.getX(i) === I.carg) c.expandByPoint(_v.fromBufferAttribute(p, i)); if (!c.isEmpty()) { c.getCenter(_v).sub(W[I.gun].t); R.toma = [_v.x, _v.y - (c.max.y - c.min.y) * 0.2, _v.z]; } }
  return (M.ref = R);
}

export class SoldierFactory {
  constructor(modelos) {
    this.M = modelos; this.mat = {};
    for (const t in FACCIONES) this.mat[t] = { userData: { uGlow: { value: 1 } } };
    this.ojo = new V3(); this.zoom = 1;
    this.piso = () => 0;           // altura del suelo, la pone la batalla
  }
  modelo(team, cls) { return this.M.m[modelo(team, cls === 'martillo' ? 'bestia' : cls)]; }
  material(team, cls) { const m = this.modelo(team, cls), S = FACCIONES[team].soldado; return this.M.material(m.tex, { de: team, glow: this.mat[team].userData.uGlow, luz: S.luz, color: new THREE.Color(...S.tono), tejido: S.tejido, barro: 0.42 }); }
  make(team, cls) { return new SoldierView(this, team, cls); }
}

export class SoldierView {
  constructor(factory, team, cls) {
    this.f = factory; this.team = team; this.vivo = FACCIONES[team].vivo;      // la gente respira; las máquinas apuntan a saltos
    this.rig = new Rig(factory.modelo(team, cls), factory.material(team, cls));
    this.mesh = this.rig.mesh;
    this.mesh.name = 'soldier';
    this.kick = 0; this.muneco = null;
    this.vS = new V3(); this.pies = { R: new V3(), L: new V3() };
    this._clase(cls); this.reset();
  }
  _clase(cls) { this.cls = cls; this.R = preparar(this.rig.M); this.mesh.boundingSphere.set(_v.set(0, 0.9, 0), 1.7); }
  setClass(cls) {
    const M = this.f.modelo(this.team, cls);
    if (M === this.rig.M) return;
    this.rig.poner(M); this.mesh.material = this.f.material(this.team, cls);
    this._clase(cls);
  }
  reset() {
    this.muneco = null; this.golpeV = null; this.muerte = null;
    this.t = Math.random() * 50; this.fase = Math.random(); this.crouch = 0; this.run = 0; this.amp = 0; this.corre = 0; this.alerta = 0; this.calma = 0;
    this.yawPie = null; this.paso = 0; this.gx = this.gz = this.gvx = this.gvz = 0; this.lx = this.lz = 0; this.vS.set(0, 0, 0);
    this.rec0 = 0; this.gran = 9; this.cul = 9; this.agacha = 0; this.med = 0; this.alto = null; this.y = null; this.ojoY = 0; this.ojoT = 0; this.kick = 0; this.sac = 0; this.vac = false;
    this.fal = [0, 0, 0, 0]; this.falV = [0, 0, 0, 0];
    this.rig.reposo(); for (const b of this.rig.bones) b.scale.setScalar(1);
    this.mesh.rotation.set(0, 0, 0);
  }

  /* ------------------------------------------------------------------ avisos de la batalla */
  /** Un impacto que no mata: dx, dz es para dónde empuja (en el mundo). */
  golpe(dx, dz, f = 1) { this.golpeV = [dx, dz, f]; }
  lanzar() { this.gran = 0; }
  culatazo() { this.cul = 0; }
  /** Cae empujado hacia (dx, dz). explota: sale volando. */
  morir(dx = 0, dz = 0, explota = false, cabeza = false) { this.muerte = { dx, dz, explota, cabeza }; }

  _detalle(p) {
    const d = this.f.ojo.distanceTo(p) * this.f.zoom;
    this.rig.detalle(d < 13 ? 0 : d < 42 ? 1 : 2);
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
    _b.set(side * 0.62, -1, 0.2);
    _b.addScaledVector(_a, -_b.dot(_a)).normalize();
    _c.copy(_a).multiplyScalar(Math.cos(ang)).addScaledVector(_b, Math.sin(ang));
    const up = this.rig.b['ua' + s].quaternion.setFromUnitVectors(DOWN, _c);
    _d.copy(_a).multiplyScalar(d).addScaledVector(_c, -UA).normalize().applyQuaternion(_q2.copy(up).invert());
    this.rig.b['la' + s].quaternion.setFromUnitVectors(DOWN, _d);
  }

  /** Recorrido de un pie: deja en `out` el tobillo respecto de su lugar de apoyo y devuelve la inclinación de la punta. */
  _pie(o, dx, dz, S, beta, out) {
    const f = frac(this.fase + o), A = this.amp, c = this.corre;
    let s, y = 0, p;
    if (f < beta) {
      const u = f / beta;
      s = lerp(0.42, -0.58, u);
      p = lerp(0.12, 0.3, c) * (1 - smooth(0, 0.22, u)) - smooth(0.55, 1, u) * lerp(0.45, 0.85, c);
      if (p < 0) { y = Math.sin(-p) * 0.15; s += (1 - Math.cos(p)) * 0.2 / Math.max(S, 0.3); }
    } else {
      const u = (f - beta) / (1 - beta), v = u * u * (3 - 2 * u);
      s = lerp(-0.58, 0.42, v);
      y = Math.sin(Math.PI * Math.pow(u, 0.8)) * lerp(0.07, 0.3, c) + (1 - u) * (1 - u) * 0.1;
      p = lerp(-lerp(0.45, 0.85, c), lerp(0.12, 0.3, c), v) - Math.sin(Math.PI * u) * 0.45 * c;
    }
    out.set(dx * s * S * A, y * A, dz * s * S * A);
    return { p: p * A, suelo: f < beta ? 1 : 0 };
  }

  /** Pierna hacia el tobillo `T` (espacio del modelo). `yaw`: para dónde apunta la rodilla. */
  _pierna(s, cad, T, yaw, punta) {
    const { TH, SH } = this.R;
    _a.copy(T).sub(cad);
    const d = clamp(_a.length(), 0.2, TH + SH - 0.002);
    _a.normalize();
    const an = Math.acos(clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1));
    _b.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    _x.crossVectors(_a, _b); if (_x.lengthSq() < 1e-5) _x.set(1, 0, 0); _x.normalize();
    _c.crossVectors(_x, _a);                        // hacia adelante, a escuadra de la pierna
    _d.copy(_a).multiplyScalar(Math.cos(an)).addScaledVector(_c, Math.sin(an));
    const base = (q, dir) => { _y.copy(dir).negate(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
    base(_wTh, _d); this._pon('th' + s, _wTh, _wHip);
    _c.copy(_a).multiplyScalar(d).addScaledVector(_d, -TH).normalize();
    base(_wSh, _c); this._pon('sh' + s, _wSh, _wTh);
    giro(_q, punta, yaw, 0); this._pon('ft' + s, _q, _wSh);
    return Math.atan2(-_d.z, -_d.y);               // cuánto va el muslo hacia adelante
  }

  update(dt, s) {
    dt = Math.min(dt, 0.1);
    const b = this.rig.b, m = this.mesh, R = this.R;
    this._detalle(s.pos);
    if (!s.alive) return this._caer(dt, s);
    this.t += dt;
    // los escalones se suben de a poco
    this.y = this.y === null || Math.abs(s.pos.y - this.y) > 1 ? s.pos.y : damp(this.y, s.pos.y, 16, dt);
    m.position.set(s.pos.x, this.y, s.pos.z); m.rotation.set(0, s.yaw, 0);
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), adel = (v) => -sy * v.x - cy * v.z, lado = (v) => cy * v.x - sy * v.z;
    const vf = adel(s.vel), vl = lado(s.vel), sp = Math.hypot(vf, vl);

    /* -- estados que se mezclan */
    this.run = damp(this.run, s.sprinting && sp > 4 ? 1 : 0, 8, dt);
    this.agacha = Math.max(0, this.agacha - dt); this.crouch = damp(this.crouch, s.crouched || this.agacha > 0 ? 1 : 0, this.agacha > 0 ? 9 : 7, dt); this.med = damp(this.med, s.curaT > 0 ? 1 : 0, 10, dt);
    this.amp = damp(this.amp, sp > 0.25 ? clamp01(0.35 + sp / 3.2) : 0, sp > 0.25 ? 12 : 9, dt);
    this.corre = damp(this.corre, clamp01((sp - 1.8) / 3.2), 8, dt);
    this.kick = damp(this.kick, 0, 13, dt); this.pega = this.kick * (this.culata ?? 1); this.tw = this.kick > 0.9 ? (this.ladea = -(this.ladea ?? 1)) : this.ladea ?? 1;
    if (this.kick > 0.5) this.calma = 2.4; this.calma -= dt;
    const recarga = s.reloadT > 0;
    this.alerta = damp(this.alerta, (s.target && (s.lostT ?? 0) < 4) || this.calma > 0 || s.target === undefined ? 1 : 0, 6, dt);
    const r = this.run, cr = this.crouch, A = this.amp, al = this.alerta;
    // inercia: el cuerpo se inclina al arrancar, frenar y doblar
    const af = clamp(vf - adel(this.vS), -4, 4), alat = clamp(vl - lado(this.vS), -4, 4);
    this.vS.lerp(s.vel, 1 - Math.exp(-5 * dt));
    this.lx = damp(this.lx, af * 0.075, 12, dt); this.lz = damp(this.lz, alat * 0.06, 12, dt);
    // impactos: un resorte que sacude el torso
    if (this.golpeV) { const [x, z, f] = this.golpeV, g = { x, z }; this.gvx += adel(g) * 13 * f; this.gvz += lado(g) * 13 * f; this.golpeV = null; }
    this.gvx += (-this.gx * 130 - this.gvx * 13) * dt; this.gvz += (-this.gz * 130 - this.gvz * 13) * dt; this.gx += this.gvx * dt; this.gz += this.gvz * dt;

    /* -- piernas: apoyos quietos que se corrigen con un pasito cuando el cuerpo gira */
    if (this.yawPie === null) this.yawPie = s.yaw;
    let tor = angDiff(this.yawPie, s.yaw);
    if (sp > 0.4) { this.paso = 0; this.yawPie += clamp(-tor, -9 * dt, 9 * dt); }
    else {
      if (this.paso <= 0 && Math.abs(tor) > 0.55) { this.paso = 1; this.pasoS = tor > 0 ? 'R' : 'L'; }
      if (this.paso > 0) { this.paso -= dt * 2.9; this.yawPie += clamp(-tor, -dt * 5.5, dt * 5.5); }
    }
    tor = clamp(angDiff(this.yawPie, s.yaw), -1, 1);
    const dirL = sp > 0.05 ? Math.atan2(-vl, vf) : 0;               // rumbo de la marcha respecto de la mirada
    // correr de costado gira un poco la cadera; de espaldas, para el otro lado
    const w0 = Math.abs(dirL) > 1.75 ? dirL - Math.sign(dirL) * Math.PI : dirL, quiereH = sp > 0.4 ? clamp(w0, -0.75, 0.75) * 0.75 : tor;
    this.hy = damp(this.hy ?? 0, quiereH, 9, dt);
    const f = 0.85 + sp * 0.15, beta = lerp(0.62, 0.33, clamp01((sp - 1.2) / 4)), S = Math.min((sp * beta) / f, 0.98) * (1 - cr * 0.25) * (sp > 0.05 ? 1 - 0.3 * Math.abs(vl) / sp : 1);
    this.fase = frac(this.fase + dt * f * (sp > 0.25 || A > 0.25 ? 1 : 0));
    const mx = sp > 0.05 ? vl / sp : 0, mz = sp > 0.05 ? -vf / sp : -1;
    const wob = Math.sin(this.fase * 6.2832), bal = this.vivo ? Math.sin(this.t * 0.55) : 0;          // cambia el peso de pierna
    giro(_wHip, -this.lx * 0.35 - r * 0.1, this.hy + wob * 0.1 * A, wob * 0.035 * A + this.lz * 0.4 + bal * 0.012 * (1 - A));
    let techo = R.alto - 0.022 - cr * lerp(0.42, 0.26, A) - this.corre * 0.03;
    const est = {};
    for (const k of ['R', 'L']) {
      const g = k === 'R' ? 1 : -1, q = this.pies[k], e = (est[k] = this._pie(k === 'R' ? 0 : 0.5, mx, mz, S, beta, q));
      // postura: pie derecho atrás; en cuclillas, rodilla derecha al piso
      let px = g * lerp(0.125, 0.085, A * this.corre), pz = (k === 'R' ? lerp(0.12, 0.36, cr) : -lerp(0.13, 0.2, cr)) * (1 - A), yw = this.hy + (k === 'R' ? -0.42 : 0.06) * (1 - A);
      if (this.paso > 0) { const u = k === this.pasoS ? clamp01((1 - this.paso) * 2) : clamp01((0.5 - this.paso) * 2); q.y += Math.sin(Math.PI * u) * 0.07; }
      const c = Math.cos(this.hy), n = Math.sin(this.hy);
      q.x += px * c + pz * n; q.z += -px * n + pz * c; q.y += R.pie;
      if (k === 'R') { const t = cr * (1 - A); q.y += t * 0.06; e.p -= t * 0.75; }
      e.yaw = yw;
      // la cadera baja lo justo para que el pie apoyado llegue
      const cad = _p.copy(R['c' + k]).applyQuaternion(_wHip), L = R.TH + R.SH - 0.012, h2 = (q.x - cad.x) ** 2 + (q.z - cad.z) ** 2;
      if (e.suelo || A < 0.5) techo = Math.min(techo, q.y + Math.sqrt(Math.max(0.1, L * L - h2)) - cad.y);
    }
    const bob = this.corre * A * 0.028 * Math.sin(this.fase * 12.566 + 2.4) + (this.vivo ? Math.sin(this.t * 1.7) * 0.003 : 0);
    this.alto = this.alto === null ? techo : damp(this.alto, techo, 24, dt);
    b.hips.quaternion.copy(_wHip); b.hips.position.set(-this.lz * 0.03 + bal * 0.012 * (1 - A), Math.min(this.alto + bob, techo + 0.02), 0);
    // sentado en un arma fija: la cadera va al asiento y los pies a los estribos
    const V = s.vehicle?.def.fija ? s.vehicle : null, T = V?.P.sentado ?? s.postura;
    if (T) { b.hips.position.set(0, T[0], 0); giro(_wHip, 0.05, 0, 0); b.hips.quaternion.copy(_wHip); for (const k of ['R', 'L']) { this.pies[k].set(k === 'R' ? 0.17 : -0.17, T[1], -T[2]); est[k].yaw = k === 'R' ? -0.15 : 0.15; est[k].p = 0.1; } }
    const mus = {};
    for (const k of ['R', 'L']) { _p.copy(R['c' + k]).applyQuaternion(_wHip).add(b.hips.position); mus[k] = this._pierna(k, _p, this.pies[k], est[k].yaw, est[k].p); }

    /* -- torso: respira, contrapesa la zancada y absorbe el retroceso */
    const pitch = s.aimPitch ?? 0, resp = this.vivo ? Math.sin(this.t * 1.7) : 0, lean = r * 0.26 + cr * 0.2 + 0.07 + this.lx + this.corre * 0.05;
    const perfil = -0.3 * (1 - r) * (0.35 + 0.65 * al);              // de perfil, el hombro izquierdo adelante
    giro(_wChest, -lean + pitch * 0.55 + this.pega * 0.095 + resp * 0.012 - this.gx * 0.9, perfil - wob * 0.12 * A * (0.5 + r), this.lz * -0.5 - wob * 0.03 * A + this.gz * -0.8);
    this._pon('chest', _wChest, _wHip);
    this._cabeza(dt, s, pitch, al * (1 - r), lean, wob);
    if (V) this._puesto(V); else { if (this.enPuesto) { this.enPuesto = false; b.gun.scale.setScalar(1); } this._brazos(dt, s, pitch, r, al, recarga, resp, wob); if (s.esp || this._sinArma) { this._sinArma = !!this.guardaE; b.gun.scale.setScalar(this._sinArma ? 0.001 : 1); } }
    if (b.faR) this._faldones(dt, vf, vl, mus);
    if (b.tira) { this.ti = damp(this.ti ?? 0, clamp(0.05 + vf * 0.16, -0.1, 1), 5, dt); b.tira.rotation.set(-this.ti - Math.sin(this.t * 7) * 0.05 * (0.3 + A) + lean, 0, Math.sin(this.t * 5.1) * 0.05 * A + this.lz); }
  }

  _cabeza(dt, s, pitch, ap, lean, wob) {
    // sin blanco a la vista, mira alrededor: la gente de a poco, las máquinas a saltos
    this.ojoT -= dt;
    if (this.ojoT < 0) { this.ojoT = 0.7 + Math.random() * 2.2; this.ojoY = this.alerta > 0.6 ? 0 : (Math.random() - 0.5) * 1.5; }
    this.sac = damp(this.sac, this.ojoY, this.vivo ? 4 : 20, dt);
    giro(_q, pitch * 0.95 - lean * 0.12 + this.gx * 0.5, this.sac + ap * 0.03, -ap * 0.11 + this.gz * 0.4 + wob * 0.015 * this.amp);
    this._pon('head', _q, _wChest);
  }

  /** Artillero: suelta el fusil y agarra las manijas del arma fija. */
  _puesto(v) {
    const b = this.rig.b, R = this.R;
    this.enPuesto = true; b.gun.scale.setScalar(0.001);
    b.chest.updateWorldMatrix(true, false); _m.copy(b.chest.matrixWorld).invert();
    v._punto(_s, v.P.manos, 0).applyMatrix4(_m); this._arm('R', R.hR, _s, 1);
    v._punto(_s, v.P.manos, 1).applyMatrix4(_m); this._arm('L', R.hL, _s, -1);
  }

  /** El arma en su lugar y las dos manos a buscarla. */
  _brazos(dt, s, pitch, r, al, recarga, resp, wob) {
    const g = this.rig.b.gun, R = this.R, cub = this.rig.b.carg, laz = this.cls === 'antitanque';
    // apuntando / descansada / cruzada al trote largo
    const baja = (1 - al) * (1 - r) * (laz ? 0.45 : 1);
    _p.set(0.085 - r * 0.045 + baja * 0.015, 0.3 - r * 0.17 - baja * 0.1 + resp * 0.003, -0.205 - r * 0.045 + this.pega * 0.085);
    giro(_wGun, pitch * (1 - baja * 0.7) - r * 0.32 - baja * 0.5 + this.pega * 0.07 + this.gx * 0.3, r * 0.92 + baja * 0.42 + wob * 0.09 * this.amp * (0.4 + r), r * 0.28 + this.gz * -0.4 + this.pega * 0.05 * this.tw);
    /* recarga */
    let k = -1;
    if (recarga) { if (!this.rec0 || s.reloadT > this.rec0) this.rec0 = s.reloadT; k = clamp01(1 - s.reloadT / this.rec0); }
    else this.rec0 = 0;
    const inc = k < 0 ? 0 : smooth(0, 0.12, k) * (1 - smooth(0.88, 1, k)), golpe = k < 0 ? 0 : Math.exp(-(((k - 0.76) / 0.025) ** 2)) + Math.exp(-(((k - 0.9) / 0.02) ** 2)) * 0.6;
    if (inc) { _p.x -= inc * 0.03; _p.y -= inc * (laz ? 0.1 : 0.05); _p.y += golpe * 0.014; _wGun.multiply(giro(_q, inc * (laz ? -0.25 : 0.22) + golpe * 0.05, inc * (laz ? 0.5 : 0.18), inc * -0.5)); }
    /* granada con la zurda: carga atrás, latigazo y vuelta */
    this.gran += dt;
    const gr = this.gran < 0.95 ? this.gran : -1;
    if (gr >= 0) { const c = smooth(0, 0.15, gr) * (1 - smooth(0.7, 0.95, gr)); _wGun.multiply(giro(_q, c * 0.35, -c * 0.3, 0)); _p.y -= c * 0.06; }
    /* culatazo: el arma cruza de derecha a izquierda y vuelve */
    this.cul += dt;
    if (this.cls === 'martillo') {                     // maza al hombro; el golpe la trae de atrás hasta el piso
      const c = this.cul, a = smooth(0, 0.17, c) * (1 - smooth(0.2, 0.31, c)), h = smooth(0.2, 0.31, c) * (1 - smooth(0.5, 1, c));
      giro(_wGun, 0.55 + a * 0.75 - h * 2.25 + wob * 0.05 * this.amp, 0.1 - h * 0.1, -0.42 * (1 - h) + a * 0.2); _p.set(0.13 - h * 0.1, 0.1 + a * 0.3 + h * 0.02, -0.26 - h * 0.2 + a * 0.05);
    } else if (this.cul < 0.6) { const a = smooth(0, 0.1, this.cul) * (1 - smooth(0.1, 0.2, this.cul)), c = smooth(0.09, 0.19, this.cul) * (1 - smooth(0.26, 0.6, this.cul)); _wGun.multiply(giro(_q, a * 0.3 - c * 0.25, a * -0.5 + c * 1.25, c * 0.5 - a * 0.3)); _p.z += a * 0.08 - c * 0.24; _p.x += a * 0.06 - c * 0.1; _p.y += c * 0.12; }
    /* atendiendo a un herido: el arma cuelga a un costado y las manos trabajan abajo */
    const md = this.med; if (md > 0.01) { _wGun.multiply(giro(_q, -0.7 * md, 0.5 * md, 0.9 * md)); _p.x += 0.16 * md; _p.y -= 0.16 * md; _p.z += 0.12 * md; }
    _qi.copy(_wChest).invert();
    g.quaternion.copy(_qi).multiply(_wGun); g.position.copy(_p);
    /* derecha en la empuñadura; al final de la recarga, monta */
    _s.set(0, -0.105, 0.045).applyQuaternion(g.quaternion).add(g.position); if (md > 0.01) _s.lerp(_y.set(0.09, -0.24 + Math.sin(this.t * 7) * 0.05, -0.46), md); this._arm('R', R.hR, _s, 1);
    /* izquierda */
    const G = GUARDA[this.cls], T = (PORTATIL[this.cls] && R.toma) || TOMA[this.cls];
    _s.set(G[0], G[1], G[2] + r * 0.04).applyQuaternion(g.quaternion).add(g.position);
    if (cub) { cub.position.set(0, 0, 0); cub.scale.setScalar(this.vac ? 0.001 : 1); }
    if (k >= 0) {
      this.vac = false;
      _v.fromArray(T).applyQuaternion(g.quaternion).add(g.position);
      const fuera = _y.set(-0.11, -0.12, -0.13), a = smooth(0, 0.14, k), saca = smooth(0.2, 0.4, k) - smooth(0.52, 0.74, k), vuelve = smooth(0.94, 1, k), monta = smooth(0.78, 0.86, k) * (1 - vuelve);
      _s.lerp(_v, a).lerp(fuera, saca);
      if (monta) { _z.set(-0.05, 0.05, -0.02 + smooth(0.86, 0.92, k) * 0.09).applyQuaternion(g.quaternion).add(g.position); _s.lerp(_z, monta); }
      if (vuelve) { _z.fromArray(G).applyQuaternion(g.quaternion).add(g.position); _s.lerp(_z, vuelve); }
      if (cub) {                                    // el cargador va en la mano y el nuevo sale del cinto
        if (k > 0.18 && k < 0.76) { _z.copy(_s).sub(g.position).applyQuaternion(_qi.copy(g.quaternion).invert()); cub.position.set(_z.x - T[0], _z.y - T[1], _z.z - T[2]); }
        cub.scale.setScalar(k > 0.4 && k < 0.52 ? 0.001 : 1);
      }
    }
    if (gr >= 0) {
      const c = smooth(0, 0.16, gr), l = smooth(0.2, 0.36, gr), v = smooth(0.55, 0.92, gr);
      _v.set(-0.3, 0.5, 0.2); _z.set(-0.12, 0.42, -0.5); _s.lerp(_v, c).lerp(_z, l);
      if (v) { _z.fromArray(G).applyQuaternion(g.quaternion).add(g.position); _s.lerp(_z, v); }
    }
    if (md > 0.01) _s.lerp(_y.set(-0.1, -0.25 + Math.sin(this.t * 7 + 2.2) * 0.05, -0.44), md);
    this._arm('L', R.hL, _s, -1);
  }

  /** Los cuatro paños del capote: cuelgan, los arrastra el aire y los empujan los muslos. */
  _faldones(dt, vf, vl, mus) {
    const b = this.rig.b, L = this.fal, V = this.falV, n = Math.min(3, Math.ceil(dt / 0.02)), h = dt / n;
    const arr = clamp(-vf * 0.075, -0.55, 0.3) - this.lx * 0.5 + Math.sin(this.t * 2.1) * 0.012 + Math.sin(this.fase * 12.566) * 0.05 * this.amp;
    const K = [['faR', 'R', 1], ['faL', 'L', 1], ['fpR', 'R', -1], ['fpL', 'L', -1]];
    for (let i = 0; i < 4; i++) {
      const [q, l, d] = K[i], mu = mus[l];
      for (let j = 0; j < n; j++) { V[i] += ((arr - L[i]) * 70 - V[i] * 8) * h; L[i] += V[i] * h; }
      const lim = mu * 0.92 + d * -0.04;
      if (d > 0 ? L[i] < lim : L[i] > lim) { L[i] = lim; V[i] *= 0.4; }
      L[i] = clamp(L[i], -1.1, 1.6);
      b[q].rotation.set(L[i], 0, (l === 'R' ? 1 : -1) * (0.04 + Math.abs(L[i]) * 0.09) - clamp(vl * 0.03, -0.15, 0.15));
    }
  }

  _caer(dt, s) {
    if (!this.muneco) {
      const d = this.muerte ?? { dx: 0, dz: 0 };
      this.mesh.updateMatrixWorld(true);
      this.muneco = new Muneco(this, this.f.piso, s.vel, d);
      this.rig.b.carg?.scale.setScalar(this.vac ? 0.001 : 1);
    }
    this.muneco.update(dt);
  }

  muzzle(out) {
    const g = this.rig.b.gun;
    g.updateWorldMatrix(true, false);
    return out.copy(this.R.boca).applyMatrix4(g.matrixWorld);
  }
}
