import * as THREE from 'three';

/**
 * Formas para vestir las fortalezas. Las sueltas (esfera, toro, torno, recorte…) se guardan y se repiten; las que siguen un recorrido
 * (`manguera`, `cinta`) se hacen a medida. Todas van al pie de las piezas de Detalles, que solo usan posición y normal.
 */
const G = new Map(), guarda = (k, f) => { let g = G.get(k); if (!g) G.set(k, (g = f())); return g; };
const v2 = (P) => P.map((p) => new THREE.Vector2(p[0], p[1]));
export const TAU = Math.PI * 2, PI = Math.PI;

/** Con 5 lados o menos es un octaedro: alcanza para un remache. */
export const esfera = (n = 10, m = Math.ceil(n * 0.6)) => guarda(`e${n},${m}`, () => (n < 6 ? new THREE.OctahedronGeometry(1) : new THREE.SphereGeometry(1, n, m)));
export const cupula = (n = 14, m = 6) => guarda(`u${n},${m}`, () => new THREE.SphereGeometry(1, n, m, 0, TAU, 0, PI / 2));
export const cil = (r0 = 1, r1 = 1, h = 1, n = 12, abierto = false) => guarda(`c${r0},${r1},${h},${n},${abierto}`, () => new THREE.CylinderGeometry(r1, r0, h, n, 1, abierto));
export const cono = (n = 10) => guarda(`k${n}`, () => new THREE.ConeGeometry(1, 1, n));
/** Aro acostado (eje y). `arco`: cuánto da la vuelta. */
export const aro = (R, r, n = 24, m = 6, arco = TAU) => guarda(`a${R},${r},${n},${m},${arco}`, () => new THREE.TorusGeometry(R, r, m, n, arco).rotateX(PI / 2));
/** Aro de frente (eje z). */
export const rueda = (R, r, n = 24, m = 6, arco = TAU) => guarda(`r${R},${r},${n},${m},${arco}`, () => new THREE.TorusGeometry(R, r, m, n, arco));
/** Perfil [radio, alto] que gira alrededor de y. */
export const torno = (id, P, n = 20) => guarda(`t${id},${n}`, () => new THREE.LatheGeometry(v2(P), n));
/** Contorno plano con espesor, centrado en z. */
export const recorte = (id, P, e = 0.05, agujeros = []) => guarda(`s${id},${e}`, () => { const s = new THREE.Shape(v2(P)); for (const a of agujeros) s.holes.push(new THREE.Path(v2(a))); return new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }).translate(0, 0, -e / 2); });
export const poligono = (n, r, a0 = 0) => [...Array(n)].map((_, i) => [Math.cos(a0 + (i / n) * TAU) * r, Math.sin(a0 + (i / n) * TAU) * r]);
/** Estrella o engranaje: puntas alternadas entre dos radios. */
export const estrella = (n, R, r, a0 = 0) => [...Array(n * 2)].map((_, i) => { const q = i % 2 ? r : R, a = a0 + (i / (n * 2)) * TAU; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const engranaje = (n, R, r) => { const P = []; for (let i = 0; i < n; i++) for (const [k, q] of [[0, r], [0.2, R], [0.5, R], [0.7, r]]) { const a = ((i + k) / n) * TAU; P.push([Math.cos(a) * q, Math.sin(a) * q]); } return P; };
/** Chakana: la cruz escalonada andina. */
export const chakana = (r) => { const u = r / 3, Q = [[1, 3], [1, 2], [2, 2], [2, 1], [3, 1]], P = []; for (let k = 0; k < 4; k++) for (const [x, y] of Q) { const [a, b] = [[x, y], [y, -x], [-x, -y], [-y, x]][k]; P.push([a * u, b * u]); } return P; };

/** Tubo por una curva suave, con radio que cambia: raíces, tentáculos, costillas, sogas. radio: número o función de 0..1. */
export function manguera(P, radio, tramos = 8, lados = 6) {
  const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), pos = [], nor = [], idx = [], r = typeof radio === 'function' ? radio : () => radio;
  const F = c.computeFrenetFrames(tramos, false), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= tramos; i++) {
    const t = i / tramos; c.getPointAt(t, p); const R = r(t);
    for (let k = 0; k <= lados; k++) { const a = (k / lados) * TAU; n.copy(F.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); nor.push(n.x, n.y, n.z); pos.push(p.x + n.x * R, p.y + n.y * R, p.z + n.z * R); }
  }
  for (let i = 0; i < tramos; i++) for (let k = 0; k < lados; k++) { const a = i * (lados + 1) + k, b = a + lados + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** Hélice alrededor de y: resortes, relieves, sogas enrolladas. */
export const helice = (R, h, vueltas, r, tramos = 60, lados = 5) => guarda(`h${R},${h},${vueltas},${r},${tramos}`, () => manguera([...Array(tramos / 2 + 1)].map((_, i) => { const t = i / (tramos / 2), a = t * vueltas * TAU; return [Math.cos(a) * R, h * t, Math.sin(a) * R]; }), r, tramos, lados));
export const da = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * TAU, i); };
/** Hoja apuntada, doblada por el nervio. Va con un material de dos caras. */
export const hoja = () => guarda('hoja', () => { const g = new THREE.BufferGeometry(), P = [[0, 0, 0], [-0.24, 0.06, 0.45], [0, -0.02, 0.5], [0.24, 0.06, 0.45], [0, 0.02, 1.1]], T = [[0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 3, 4]]; g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat().flatMap((i) => P[i]), 3)); g.computeVertexNormals(); return g; });
