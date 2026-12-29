import * as THREE from 'three';

/**
 * CINTAS — rayos, haces y cables de las armas especiales: tiras que siempre miran a la cámara. Se piden de nuevo en cada cuadro con una clave;
 * la que nadie pidió se apaga sola. Tipos: 'haz' (núcleo y resplandor), 'rayo' (quebrado, cambia todo el tiempo) y 'cable' (sólido, con comba).
 */
const N = 18;
const _d = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
const VERT = 'attribute vec2 aL; varying vec2 vL; void main() { vL = aL; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
const LUZ = `uniform vec3 uC; uniform float uK, uT, uRayo; varying vec2 vL;
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() { float d = abs(vL.y), n = exp(-d * d * 26.), r = exp(-d * d * 4.5) * .26 * (1. - d);
  float f = mix(.86 + .14 * sin(vL.x * 9. - uT * 60.) * h(floor(uT * 40.)), .7 + .6 * h(floor(uT * 30.) + floor(vL.x)), uRayo), a = (n + r) * f * uK;
  gl_FragColor = vec4(uC * (r * 1.6 + n * 1.1) * f * uK + vec3(1.) * n * n * .9 * uK, a); }`;
const FIRME = 'uniform vec3 uC; varying vec2 vL; void main() { float d = vL.y; gl_FragColor = vec4(uC * (.35 + .65 * (1. - d * d)) * (.75 + .25 * step(.5, fract(vL.x * 7. + d * .4))), 1.); }';

class Cinta {
  constructor(grupo, firme) {
    const g = (this.geo = new THREE.BufferGeometry()), idx = [];
    g.setAttribute('position', (this.P = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)));
    g.setAttribute('aL', (this.L = new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)));
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx); this.firme = firme;
    this.u = { uC: { value: new THREE.Color() }, uK: { value: 1 }, uT: { value: 0 }, uRayo: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: firme ? FIRME : LUZ, side: THREE.DoubleSide, transparent: !firme, depthWrite: firme, blending: firme ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.owNoShadow = this.mesh.userData.owNoPrepass = true; this.mesh.renderOrder = firme ? 0 : 6; grupo.add(this.mesh);
  }
  poner(a, b, o, cam, T) {
    const n = N, P = this.P.array, L = this.L.array, D = a.distanceTo(b), ancho = (o.ancho ?? 0.05) * 0.5; if (D < 0.02) return;
    _d.copy(b).sub(a).multiplyScalar(1 / D); _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.92) _u.set(1, 0, 0); _w.crossVectors(_d, _u).normalize(); _u.crossVectors(_w, _d);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), e = Math.sin(Math.PI * t); _p.copy(a).addScaledVector(_d, D * t);
      if (o.quiebra) { const k = o.quiebra * e; _p.addScaledVector(_w, (Math.random() - 0.5) * 2 * k).addScaledVector(_u, (Math.random() - 0.5) * 2 * k); }
      if (o.comba) _p.y -= o.comba * 4 * t * (1 - t);
      if (o.onda) _p.addScaledVector(_w, Math.sin(t * 22 - T * 30) * o.onda * e);
      // de canto a la cámara
      _c.copy(cam.position).sub(_p); _q.crossVectors(_d, _c); const l = _q.length() || 1, an = ancho * (o.punta != null ? 1 + (o.punta - 1) * t : 1); _q.multiplyScalar(Math.max(an, _c.length() * 0.0011) / l);
      const j = i * 6; P[j] = _p.x + _q.x; P[j + 1] = _p.y + _q.y; P[j + 2] = _p.z + _q.z; P[j + 3] = _p.x - _q.x; P[j + 4] = _p.y - _q.y; P[j + 5] = _p.z - _q.z;
      const m = i * 4; L[m] = L[m + 2] = t * D; L[m + 1] = 1; L[m + 3] = -1;
    }
    this.P.needsUpdate = this.L.needsUpdate = true; this.u.uC.value.set(o.color ?? 0xffffff); if (o.brillo) this.u.uC.value.multiplyScalar(o.brillo); this.u.uK.value = o.k ?? 1; this.u.uT.value = T % 100; this.u.uRayo.value = o.quiebra ? 1 : 0; this.mesh.visible = true;
  }
}

export class Cintas {
  constructor(grupo) { this.g = grupo; this.libres = { true: [], false: [] }; this.uso = new Map(); this.n = 0; }
  /** Muestra durante este cuadro una tira de `a` a `b`. */
  ver(clave, a, b, o, cam, T) {
    let c = this.uso.get(clave); const f = !!o.firme;
    if (c && c.firme !== f) { this._guarda(clave, c); c = null; }
    if (!c) { c = this.libres[f].pop() ?? new Cinta(this.g, f); this.uso.set(clave, c); }
    c.n = this.n; c.poner(a, b, o, cam, T);
  }
  _guarda(k, c) { c.mesh.visible = false; this.libres[c.firme].push(c); this.uso.delete(k); }
  /** Al terminar el cuadro: apaga las que nadie pidió. */
  barre() { for (const [k, c] of this.uso) if (c.n !== this.n) this._guarda(k, c); this.n++; }
  limpia() { for (const [k, c] of [...this.uso]) this._guarda(k, c); }
}
