import * as THREE from 'three';

/**
 * Cuerpo que cae: quince puntos con barras entre ellos (integración de Verlet), arrancan de la pose y la velocidad que tenía
 * el soldado, así ninguna caída sale igual. Codos y rodillas doblan para el lado que deben, el piso es el del mapa y el
 * arma se suelta. A los pocos segundos se duerme y no cuesta nada.
 */
const HR = 0, HL = 1, SR = 2, SL = 3, CZ = 4, ER = 5, EL = 6, MR = 7, ML = 8, RR = 9, RL = 10, PR = 11, PL = 12, G0 = 13, G1 = 14, N = 15;
const HUESO = ['thR', 'thL', 'uaR', 'uaL', 'head', 'laR', 'laL', null, null, 'shR', 'shL', 'ftR', 'ftL', 'gun', null];
const RADIO = [0.13, 0.13, 0.1, 0.1, 0.11, 0.05, 0.05, 0.045, 0.045, 0.065, 0.065, 0.06, 0.06, 0.03, 0.03];
const BARRAS = [[HR, HL, 1], [SR, SL, 1], [HR, SR, 1], [HL, SL, 1], [HR, SL, 1], [HL, SR, 1], [CZ, SR, 1], [CZ, SL, 1], [CZ, HR, 0.35], [CZ, HL, 0.35], [SR, ER, 1], [ER, MR, 1], [SL, EL, 1], [EL, ML, 1], [HR, RR, 1], [RR, PR, 1], [HL, RL, 1], [RL, PL, 1], [G0, G1, 1]];
// distancias mínimas: que no se cierre del todo ni se atraviese
const MIN = [[HR, PR, 0.36], [HL, PL, 0.36], [SR, MR, 0.24], [SL, ML, 0.24], [RR, RL, 0.15], [PR, PL, 0.13], [MR, HL, 0.2], [ML, HR, 0.2], [MR, CZ, 0.17], [ML, CZ, 0.17], [RR, SR, 0.3], [RL, SL, 0.3]];
const H = 1 / 60;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _r = new V3(), _u = new V3(), _f = new V3(), _q = new Q4(), _h = new Q4(), _c = new Q4(), _t = new Q4(), _m = new THREE.Matrix4(), _o = new V3();
const ABAJO = new V3(0, -1, 0), ATRAS = new V3(0, 0, -1);

export class Muneco {
  constructor(vista, piso, vel, d) {
    this.v = vista; this.piso = piso; this.t = 0; this.acc = 0; this.quieto = 0;
    const b = vista.rig.b, P = (this.p = []), O = (this.o = []);
    for (let i = 0; i < N; i++) {
      const p = new V3();
      if (HUESO[i]) p.setFromMatrixPosition(b[HUESO[i]].matrixWorld);
      if (i === CZ) p.copy(_a.set(0, 0.12, 0).applyMatrix4(b.head.matrixWorld));
      if (i === MR || i === ML) p.copy(_a.set(0, -vista.R.LA, 0).applyMatrix4(b[i === MR ? 'laR' : 'laL'].matrixWorld));
      if (i === G1) p.copy(_a.copy(vista.R.boca).applyMatrix4(b.gun.matrixWorld));
      P.push(p);
    }
    // largos del esqueleto parado (no de la pose), para que no se estire
    const M = vista.rig.M, W = (h) => M.mundo[M.idx[h]].t, base = HUESO.map((h) => (h ? W(h).clone() : new V3()));
    base[CZ].y += 0.12; base[MR].copy(base[ER]).y -= vista.R.LA; base[ML].copy(base[EL]).y -= vista.R.LA; base[G1].copy(base[G0]).add(vista.R.boca);
    this.l = BARRAS.map(([i, j]) => base[i].distanceTo(base[j]));
    // envión: la velocidad que traía, más el golpe (arriba si fue un tiro, todo el cuerpo si fue una explosión)
    const e = d.explota ? 1 : 0, az = () => (Math.random() - 0.5) * 2, gir = az() * (e ? 4 : 1.6), y0 = vista.mesh.position.y;
    for (let i = 0; i < N; i++) {
      const p = P[i], k = Math.min(1.3, Math.max(0, (p.y - y0) / 1.3)), rx = p.x - vista.mesh.position.x, rz = p.z - vista.mesh.position.z;
      const emp = e ? 4.6 + k * 1.2 : (d.cabeza ? 1.5 : 2.4) * k * k * (i === CZ && d.cabeza ? 2.6 : 1);
      _a.copy(vel).multiplyScalar(0.92);
      _a.x += d.dx * emp - rz * gir + az() * (e ? 1.1 : 0.35); _a.z += d.dz * emp + rx * gir + az() * (e ? 1.1 : 0.35); _a.y += e ? 4.2 + az() * 0.8 : d.cabeza ? -0.4 : 0.15;
      if (i >= G0) { _a.y -= 0.5; _a.x += az() * 0.5; _a.z += az() * 0.5; }
      O.push(p.clone().addScaledVector(_a, -H));
    }
    vista.mesh.rotation.set(0, 0, 0);
    this._pose();
  }

  update(dt) {
    this.t += dt; const m = this.v.mesh;
    if (this.quieto < 25 && this.t < 7) {
      this.acc = Math.min(this.acc + dt, H * 5); let mov = 0;
      while (this.acc >= H) { this.acc -= H; mov = this._paso(); this.quieto = mov < 0.0009 && this.t > 0.8 ? this.quieto + 1 : 0; }
      this._pose();
    }
    if (this.espera && this.t > 8) this.t = 8;      // herido: no se lo traga hasta que se decida
    if (this.t > 9) m.position.y = this.y0 - (this.t - 9) * 0.25;      // el terreno se lo traga
  }

  _paso() {
    const { p, o, l } = this;
    let mov = 0;
    for (let i = 0; i < N; i++) {
      const a = p[i], b = o[i], k = 0.992, x = (a.x - b.x) * k, y = (a.y - b.y) * k, z = (a.z - b.z) * k;
      b.copy(a); a.x += x; a.y += y - 9.8 * H * H; a.z += z; mov = Math.max(mov, Math.abs(x) + Math.abs(y) + Math.abs(z));
    }
    if (this.t < 0.1 || !(this.n++ % 6)) { this.n = this.n || 1; this.s = p.map((q) => this.piso(q.x, q.z)); }
    for (let it = 0; it < 6; it++) {
      for (let k = 0; k < BARRAS.length; k++) {
        const [i, j, w] = BARRAS[k], a = p[i], b = p[j]; _a.copy(b).sub(a); const d = _a.length() || 1e-4;
        _a.multiplyScalar(((d - l[k]) / d) * 0.5 * w); a.add(_a); b.sub(_a);
      }
      for (const [i, j, w] of MIN) { const a = p[i], b = p[j]; _a.copy(b).sub(a); const d = _a.length() || 1e-4; if (d < w) { _a.multiplyScalar(((d - w) / d) * 0.5); a.add(_a); b.sub(_a); } }
      this._marco();
      // rodillas hacia adelante, codos hacia atrás, muslos dentro de lo posible
      for (const [c, r, t, s] of [[HR, RR, PR, 1], [HL, RL, PL, 1], [SR, ER, MR, -1], [SL, EL, ML, -1]]) {
        const d = (p[r].x - (p[c].x + p[t].x) / 2) * _f.x + (p[r].y - (p[c].y + p[t].y) / 2) * _f.y + (p[r].z - (p[c].z + p[t].z) / 2) * _f.z, q = 0.015 - d * s;
        if (q > 0) { p[r].addScaledVector(_f, q * s * 0.4); p[t].addScaledVector(_f, -q * s * 0.3); p[c].addScaledVector(_f, -q * s * 0.1); }
      }
      for (const [c, r] of [[HR, RR], [HL, RL]]) { _a.copy(p[r]).sub(p[c]); const q = -0.16 - _a.dot(_f), h = _a.dot(_u) - 0.1; if (q > 0) { p[r].addScaledVector(_f, q * 0.5); p[c].addScaledVector(_f, -q * 0.25); } if (h > 0) p[r].addScaledVector(_u, -h * 0.5); }
      for (let i = 0; i < N; i++) {
        const y = this.s[i] + RADIO[i];
        if (p[i].y < y) { p[i].y = y; const f = i >= G0 ? 0.12 : 0.16; o[i].x += (p[i].x - o[i].x) * f; o[i].z += (p[i].z - o[i].z) * f; o[i].y += (p[i].y - o[i].y) * 0.4; }
      }
    }
    return mov;
  }

  /** Ejes de la cadera: derecha, arriba (hacia los hombros) y adelante. */
  _marco() {
    const p = this.p;
    _r.copy(p[HR]).sub(p[HL]).normalize();
    _u.copy(p[SR]).add(p[SL]).sub(p[HR]).sub(p[HL]); _u.addScaledVector(_r, -_u.dot(_r)).normalize();
    _f.crossVectors(_u, _r);
  }

  _pose() {
    const { p, v } = this, b = v.rig.b, m = v.mesh, R = v.R;
    this._marco();
    _o.copy(p[HR]).add(p[HL]).multiplyScalar(0.5);
    const y = this.piso(_o.x, _o.z); m.position.set(_o.x, y, _o.z); this.y0 = y;
    _h.setFromRotationMatrix(_m.makeBasis(_r, _u, _b.copy(_f).negate()));
    // el pecho sigue a los hombros
    _a.copy(p[SR]).sub(p[SL]).normalize(); _b.copy(_u).addScaledVector(_a, -_u.dot(_a)).normalize(); _f.crossVectors(_b, _a).negate();
    _c.setFromRotationMatrix(_m.makeBasis(_a, _b, _f));
    b.hips.quaternion.copy(_h);
    b.hips.position.copy(_o).sub(m.position).sub(_a.copy(R.cR).add(R.cL).multiplyScalar(0.5).applyQuaternion(_h));
    const pon = (k, w, padre) => b[k].quaternion.copy(_q.copy(padre).invert()).multiply(w);
    pon('chest', _c, _h);
    const hacia = (k, w, padre, i, j) => { _a.copy(p[j]).sub(p[i]).normalize(); _b.copy(ABAJO).applyQuaternion(padre); w.setFromUnitVectors(_b, _a).multiply(padre); pon(k, w, padre); return w; };
    for (const [s, c, r, t] of [['R', HR, RR, PR], ['L', HL, RL, PL]]) { const w = hacia('th' + s, new Q4(), _h, c, r), x = hacia('sh' + s, new Q4(), w, r, t); b['ft' + s].rotation.set(-0.55, 0, 0); void x; }
    for (const [s, c, r, t] of [['R', SR, ER, MR], ['L', SL, EL, ML]]) { const w = hacia('ua' + s, new Q4(), _c, c, r); hacia('la' + s, new Q4(), w, r, t); }
    // cabeza: del cuello al punto de la cabeza, sin pasarse
    _a.set(0, 1.54 - 1.1, 0).applyQuaternion(_c).add(b.chest.position.clone().applyQuaternion(_h)).add(b.hips.position).add(m.position);
    _b.copy(p[CZ]).sub(_a).normalize(); _a.set(0, 1, 0).applyQuaternion(_c); _t.setFromUnitVectors(_a, _b); _q.identity().slerp(_t, 0.8); _t.copy(_q).multiply(_c); pon('head', _t, _c);
    // arma suelta: cuelga del pecho en el esqueleto, pero va por su cuenta
    _a.copy(p[G1]).sub(p[G0]).normalize(); _t.setFromUnitVectors(ATRAS, _a).multiply(_q.setFromAxisAngle(ATRAS, 1.35)); pon('gun', _t, _c);
    _a.copy(b.chest.position).applyQuaternion(_h).add(b.hips.position).add(m.position); b.gun.position.copy(p[G0]).sub(_a).applyQuaternion(_q.copy(_c).invert());
    if (b.faR) for (const k of ['faR', 'faL', 'fpR', 'fpL']) {        // los paños caen con la gravedad, pegados a los muslos
      _a.copy(ABAJO).applyQuaternion(_q.copy(_h).invert()); const mu = b['th' + k[2]].rotation.x, w = Math.atan2(-_a.z, Math.max(0.25, -_a.y));
      b[k].rotation.set(k[1] === 'a' ? Math.max(mu * 0.95, Math.min(w, mu + 0.5)) : Math.min(mu * 0.95, Math.max(w, mu - 0.5)), 0, 0);
    }
  }
}
