import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sello } from '../especiales/cajon.js';

/**
 * TRANSPORTES — lo que lleva gente al frente en las entradas de la carrera: el camión, el blindado hecho en un galpón, la lancha,
 * el helicóptero de los contrabandistas y el avión de carga. Se arman por código, pieza por pieza, con adelante en -z.
 *
 * Cada uno devuelve { g, ruedas, partes, asientos, ojo, bajada, alto, largo, hondo? }:
 *   asientos  [x, y, z, yaw, pose]   lugares de la gente; pose = [alto de la cadera, alto de los pies, pies adelante], o nada si va parada
 *   ojo       [x, y, z, yaw]         por dónde mira el jugador
 *   bajada    [x, z]                 dónde pisa al bajar
 *   hondo     [x, z, hx, hz, y0, y1] el volumen cerrado: adentro no llega la luz del cielo
 */
const { PI, cos, sin } = Math, Y = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _u = new THREE.Vector3(1, 1, 1);

const TELAS = {
  oxido: ['metal_rust', 0xc9ffe0, 1.55], ocre: ['metal_painted', 0xa8823c, 1.7], verde: ['metal_painted', 0x5c6b46, 1.8], crema: ['metal_painted', 0xb9ad90, 1.5], rojo: ['metal_painted', 0x8c3322, 1.7],
  fierro: ['metal_brushed', 0x7d7f7c, 1.3], oscuro: ['metal_painted', 0x33342f, 1.6], tabla: ['wood', 0xa98a63, 1.6], lona: ['burlap', 0x8e8463, 1.2], goma: ['rubber', 0x4a4a48, 1.2], ondul: ['corrugated', 0x8d8a80, 2],
};
const PLANOS = {
  vidrio: { color: 0x10161a, roughness: 0.12, metalness: 0.5 }, hueso: { color: 0xcfc3a2, roughness: 0.75 }, negro: { color: 0x131412, roughness: 0.85 }, cuero: { color: 0x4d3527, roughness: 0.8 },
  faro: { color: 0x222018, emissive: 0xffe2ae, emissiveIntensity: 7 }, cola: { color: 0x2a0804, emissive: 0xff2a10, emissiveIntensity: 2.6 }, roja: { color: 0x200402, emissive: 0xff2414, emissiveIntensity: 7 }, verdeL: { color: 0x04200a, emissive: 0x46ff5c, emissiveIntensity: 0 },
  raja: { color: 0x0a0a0a, emissive: 0xd8e4ea, emissiveIntensity: 1.5 }, latón: { color: 0xa8863c, roughness: 0.35, metalness: 0.9 },
};
/** Los materiales van pegados a la pieza y no al mundo: si no, la textura se correría con el movimiento. */
export function materiales(w) {
  if (w._matT) return w._matT; const M = w.ctx.get('materials'), R = (w._matT = {});
  for (const k in TELAS) { const [n, c, f] = TELAS[k]; R[k] = M.get(n, { localSpace: true, vertexMasks: false, tint: new THREE.Color(c).multiplyScalar(f), clave: 'tr-' + k, ...(n === 'metal_painted' && { bake: { tintA: 0xd2cfc8, tintB: 0xa19d95, seed: 62 } }) }); if (k === 'lona') R[k].side = THREE.DoubleSide; }
  R.fierro.anisotropy = 0;                                   // las piezas no tienen coordenadas de textura: sin ellas el brillo cepillado da negro
  for (const k in PLANOS) R[k] = new THREE.MeshStandardMaterial(PLANOS[k]);
  return R;
}

/** Junta piezas por material y al final las suelda en pocas mallas. */
export class Taller {
  constructor(M) { this.M = M; this.P = new Map(); }
  pon(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const c = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k);
    c.applyMatrix4(new THREE.Matrix4().compose(_a.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _u)); let l = this.P.get(m); if (!l) this.P.set(m, (l = [])); l.push(c); return this;
  }
  caja(m, x, y, z, w, h, d, rx, ry, rz) { return this.pon(m, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  /** La misma pieza de los dos lados. */
  par(m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { this.caja(m, x, y, z, w, h, d, rx, ry, rz); return this.caja(m, -x, y, z, w, h, d, rx, -ry, -rz); }
  cil(m, x, y, z, r0, r1, h, n = 14, rx, ry, rz) { return this.pon(m, new THREE.CylinderGeometry(r1, r0, h, n), x, y, z, rx, ry, rz); }
  bola(m, x, y, z, r, sx = 1, sy = 1, sz = 1) { return this.pon(m, new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz), x, y, z); }
  caño(m, a, b, r = 0.03, n = 8) {
    _a.fromArray(a); _b.fromArray(b); const L = _a.distanceTo(_b), g = new THREE.CylinderGeometry(r, r, L, n); g.applyQuaternion(_q.setFromUnitVectors(Y, _b.clone().sub(_a).normalize())); return this.pon(m, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  /** Caño doblado por una lista de puntos. */
  curva(m, P, r = 0.03, n = 7, tension = 0.5) { const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension); return this.pon(m, new THREE.TubeGeometry(c, P.length * 6, r, n)); }
  /** Perfil visto de costado [[z, y], …] con ancho en x. `bisel` redondea el canto. */
  perfil(m, P, ancho, x = 0, bisel = 0.03) {
    const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(s, { depth: ancho - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, steps: 1, curveSegments: 10 });
    // la forma vive en (z, y) y crece en x
    g.translate(0, 0, -(ancho - bisel * 2) / 2).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) for (const A of [p, n]) for (let k = 0; k < 3; k++) { const t = A[i + 3 + k]; A[i + 3 + k] = A[i + 6 + k]; A[i + 6 + k] = t; }      // el cambio de ejes da vuelta las caras
    return this.pon(m, g, x, 0, 0);
  }
  /** Sección de frente [[x, y], …] que corre en z, hueca si `dentro`. */
  tunel(m, P, dentro, z0, z1) {
    if (THREE.ShapeUtils.isClockWise(P.map(([x, y]) => new THREE.Vector2(x, y)))) { P = [...P].reverse(); dentro = dentro && [...dentro].reverse(); }      // si no, las caras de adentro miran para afuera
    const s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))); if (dentro) s.holes.push(new THREE.Path(dentro.map(([x, y]) => new THREE.Vector2(x, y)))); return this.pon(m, new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 12 }), 0, 0, z0);
  }
  /** Guardabarros: un arco chato sobre la rueda. */
  arco(m, x, y, z, r, e, ancho, a0, a1) { const s = new THREE.Shape(); s.absarc(0, 0, r + e, a0, a1, false); s.absarc(0, 0, r, a1, a0, true); return this.pon(m, new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -ancho / 2), x, y, z, 0, PI / 2, 0); }
  bulones(m, L, eje = 'z', r = 0.022) { for (const [x, y, z] of L) this.cil(m, x, y, z, r, r * 0.8, 0.03, 6, eje === 'z' ? PI / 2 : 0, 0, eje === 'x' ? PI / 2 : 0); return this; }
  grupo(nombre) {
    const g = new THREE.Group(); g.name = nombre;
    for (const [k, l] of this.P) { const o = new THREE.Mesh(mergeGeometries(l, false), this.M[k]); o.castShadow = o.receiveShadow = true; o.name = nombre + '-' + k; if (['faro', 'cola', 'roja', 'verdeL', 'raja'].includes(k)) o.userData.owNoShadow = true; g.add(o); }
    this.P.clear(); return g;
  }
}

/** Rueda con tacos, llanta y tuercas. Gira sobre x. */
function rueda(M, r, w, tacos = 22) {
  const T = new Taller(M), h = w / 2, P = [[r * 0.6, -h], [r * 0.93, -h], [r * 0.99, -h * 0.72], [r, 0], [r * 0.99, h * 0.72], [r * 0.93, h], [r * 0.6, h]];
  T.pon('goma', new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), 26), 0, 0, 0, 0, 0, PI / 2);
  for (let i = 0; i < tacos; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? 0.5 : 0)) / tacos) * 2 * PI; T.caja('goma', s * h * 0.52, cos(a) * r, sin(a) * r, h * 0.86, r * 0.075, r * 0.15, a, 0, 0); }
  T.cil('ocre', 0, 0, 0, r * 0.6, r * 0.6, w * 0.7, 20, 0, 0, PI / 2); T.cil('oscuro', 0, 0, 0, r * 0.4, r * 0.4, w * 0.74, 16, 0, 0, PI / 2); T.cil('fierro', 0, 0, 0, r * 0.17, r * 0.14, w * 1.02, 12, 0, 0, PI / 2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; T.cil('fierro', 0, cos(a) * r * 0.29, sin(a) * r * 0.29, 0.02, 0.02, w * 0.8, 6, 0, 0, PI / 2); }
  return T.grupo('rueda');
}
const calco = (t, x, y, z, s, ry, rx = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), sello(t)); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.userData.owNoShadow = true; return o; };
function bidones(T, x, y, z, n, m = ['rojo', 'verde', 'crema']) { for (let i = 0; i < n; i++) { const q = z + i * 0.2; T.caja(m[i % m.length], x, y + 0.23, q, 0.34, 0.44, 0.16); T.par('oscuro', 0, 0, 0, 0, 0, 0); T.caño('oscuro', [x - 0.1, y + 0.5, q], [x + 0.1, y + 0.5, q], 0.016); T.cil('oscuro', x + 0.12, y + 0.47, q, 0.03, 0.03, 0.06, 8); T.caja('oscuro', x, y + 0.23, q, 0.26, 0.03, 0.17, 0, 0, 0.7); } }
function rejilla(T, m, x0, x1, y0, y1, z, n) { for (let i = 0; i <= n; i++) T.caja(m, x0 + ((x1 - x0) * i) / n, (y0 + y1) / 2, z, 0.035, y1 - y0, 0.05); }

/* ================================================================ camión y blindado */

/** Chasis, motor y cabina: los comparten el camión de carga y el blindado. */
function base(T, blindado) {
  T.par('oscuro', 0.44, 0.84, 0, 0.1, 0.2, 7.1); for (const z of [-3.1, -1.6, 0, 1.9, 3.2]) T.caja('oscuro', 0, 0.84, z, 0.9, 0.12, 0.12);
  for (const z of [-2.55, 1.35, 2.52]) { T.caño('fierro', [-0.95, 0.52, z], [0.95, 0.52, z], 0.07); T.bola('oscuro', 0, 0.52, z, 0.21, 1.1, 1, 1); for (const x of [-0.6, 0.6]) for (let i = 0; i < 3; i++) T.caja('fierro', x, 0.66 + i * 0.03, z, 0.08, 0.022, 1.1 - i * 0.25, 0.03); }
  T.caño('fierro', [0, 0.6, -2.2], [0, 0.55, 1.35], 0.05); T.cil('ocre', -0.92, 0.72, -0.35, 0.26, 0.26, 0.95, 18, PI / 2); for (const z of [-0.65, -0.05]) T.cil('fierro', -0.92, 0.72, z, 0.27, 0.27, 0.05, 18, PI / 2);
  T.caja('oscuro', 0.92, 0.72, -0.35, 0.4, 0.4, 0.9); T.caja('fierro', 1.13, 0.76, -0.35, 0.02, 0.05, 0.16);
  // trompa
  T.perfil('ocre', [[-3.42, 0.88], [-3.5, 1.42], [-3.4, 1.62], [-3.15, 1.71], [-2.2, 1.82], [-2.2, 0.88]], 1.36, 0, 0.05); T.caja('oxido', 0, 1.33, -3.505, 1.06, 0.62, 0.04, -0.12); rejilla(T, 'oscuro', -0.48, 0.48, 1.05, 1.62, -3.54, 9);
  for (const z of [-3.05, -2.78, -2.51]) T.par('oscuro', 0.685, 1.45, z, 0.03, 0.22, 0.09, 0.3); T.caja('oxido', 0.2, 1.79, -2.7, 0.5, 0.02, 0.6, 0.11);
  for (const s of [-1, 1]) { T.arco('ocre', s * 0.96, 0.54, -2.55, 0.63, 0.05, 0.44, 0.02, PI * 0.98); T.caja('ocre', s * 0.96, 0.62, -1.88, 0.44, 0.05, 0.3); T.caja('oxido', s * 1.02, 0.5, -1.6, 0.34, 0.05, 0.5); }
  // defensa de caños, con cuernos
  T.caja('oxido', 0, 0.83, -3.78, 2.3, 0.26, 0.12); T.curva('oxido', [[-0.95, 0.85, -3.82], [-0.92, 1.4, -3.86], [-0.7, 1.66, -3.8], [0.7, 1.66, -3.8], [0.92, 1.4, -3.86], [0.95, 0.85, -3.82]], 0.045, 8, 0.2); for (const x of [-0.42, 0.42]) T.caño('oxido', [x, 0.85, -3.84], [x, 1.66, -3.8], 0.035); T.caño('oxido', [-0.92, 1.22, -3.86], [0.92, 1.22, -3.86], 0.035);
  for (const s of [-1, 1]) T.pon('hueso', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.06, 1.86, -3.55], [0.34, 1.9, -3.6], [0.62, 1.94, -3.66], [0.8, 2.12, -3.72], [0.84, 2.36, -3.74]].map((p) => new THREE.Vector3(p[0] * s, p[1], p[2]))), 22, 0.045, 9)); T.bola('hueso', 0, 1.84, -3.52, 0.12, 0.8, 1.2, 1); T.caja('hueso', 0, 1.68, -3.6, 0.12, 0.24, 0.1, 0.2);
  for (const s of [-1, 1]) { T.cil('oscuro', s * 0.94, 1.18, -3.32, 0.15, 0.17, 0.24, 18, -PI / 2); T.cil('faro', s * 0.94, 1.18, -3.45, 0.13, 0.13, 0.02, 18, PI / 2); T.caja('fierro', s * 0.94, 1.18, -3.47, 0.3, 0.02, 0.02); T.caja('fierro', s * 0.94, 1.18, -3.47, 0.02, 0.3, 0.02); }
  // cabina
  T.perfil(blindado ? 'oxido' : 'ocre', [[-2.24, 0.92], [-2.24, 1.8], [-1.94, 2.5], [-1.78, 2.6], [-0.92, 2.58], [-0.84, 2.5], [-0.84, 0.92]], 2, 0, 0.05);
  T.caja('oscuro', 0, 2.65, -1.35, 1.7, 0.03, 0.9); for (const s of [-1, 1]) { T.caño('oxido', [s * 0.8, 2.72, -1.8], [s * 0.8, 2.72, -0.9], 0.022); for (const z of [-1.8, -1.35, -0.9]) T.caño('oxido', [s * 0.8, 2.6, z], [s * 0.8, 2.72, z], 0.018); }
  if (!blindado) {
    T.caja('vidrio', 0, 2.14, -2.105, 1.62, 0.6, 0.02, -0.405); T.caja('ocre', 0, 2.14, -2.12, 0.05, 0.62, 0.03, -0.405);
    for (const s of [-1, 1]) { T.caja('vidrio', s * 1.0, 2.13, -1.42, 0.015, 0.5, 0.72); T.caja('oxido', s * 1.012, 1.4, -1.42, 0.025, 0.72, 0.84, 0, 0, 0); T.caja('oscuro', s * 1.03, 1.62, -1.12, 0.03, 0.04, 0.16); T.bulones('fierro', [[s * 1.03, 1.1, -1.76], [s * 1.03, 1.7, -1.76], [s * 1.03, 1.1, -1.08], [s * 1.03, 1.7, -1.08]], 'x'); T.caño('fierro', [s * 1, 1.9, -2.1], [s * 1.28, 2.05, -2.2], 0.014); T.caja('oscuro', s * 1.3, 2.12, -2.2, 0.05, 0.34, 0.2); }
    T.caja('oxido', 0, 1.94, -2.2, 1.7, 0.14, 0.02, -0.3);
  } else {
    T.caja('fierro', 0, 2.16, -2.13, 1.8, 0.66, 0.05, -0.405); T.caja('vidrio', 0, 2.24, -2.135, 1.3, 0.11, 0.06, -0.405); T.bulones('fierro', [[-0.82, 1.94, -2.26], [0.82, 1.94, -2.26], [-0.82, 2.4, -2.04], [0.82, 2.4, -2.04]]);
    for (const s of [-1, 1]) { T.caja('verde', s * 1.02, 1.62, -1.45, 0.05, 1.3, 1.1, 0, 0, s * 0.02); T.caja('vidrio', s * 1.045, 2.06, -1.5, 0.03, 0.1, 0.5); T.bulones('fierro', [[s * 1.06, 1.1, -1.9], [s * 1.06, 1.1, -1.0], [s * 1.06, 2.2, -1.9], [s * 1.06, 2.2, -1.0]], 'x'); }
    // cuña quitamiedo
    for (const s of [-1, 1]) { T.caja('oxido', s * 0.58, 0.72, -4.12, 1.3, 0.86, 0.06, -0.25, s * -0.5, 0); for (let i = 0; i < 4; i++) T.caja('fierro', s * (0.16 + i * 0.3), 0.74, -4.4 + i * 0.165, 0.05, 0.8, 0.07, -0.25, s * -0.5, 0); }
  }
  T.caño('oxido', [1.1, 0.9, -0.7], [1.1, 2.9, -0.7], 0.06, 12); T.caño('fierro', [1.1, 1.5, -0.7], [1.1, 2.4, -0.7], 0.085, 12); T.cil('oxido', 1.1, 2.98, -0.67, 0.07, 0.07, 0.14, 12, 0.6);
  T.cil('goma', -0.35, 2.76, -1.35, 0.42, 0.42, 0.2, 22); T.cil('oscuro', -0.35, 2.87, -1.35, 0.2, 0.2, 0.02, 14); bidones(T, 0.48, 2.67, -1.68, 3);
  T.par('cola', 0.9, 0.96, 3.6, 0.14, 0.1, 0.03); T.caja('oxido', 0, 0.82, 3.56, 2.1, 0.16, 0.08); for (const s of [-1, 1]) { T.caja('goma', s * 1.0, 0.55, 3.2, 0.46, 0.5, 0.02, 0.1); }
}
function ruedasDe(M, g) { const R = []; for (const [x, z, d] of [[-1, -2.55, 1], [1, -2.55, 1], [-1, 1.35], [1, 1.35], [-1, 2.52], [1, 2.52]]) { const o = new THREE.Group(), r = rueda(M, 0.52, d ? 0.3 : 0.44); o.position.set(x * 0.99, 0.52, z); o.add(r); g.add(o); R.push({ o, r, dobla: !!d }); } return R; }

/** Camión de caja con bancos, lona a medio poner y todo lo que se puede colgar. */
export function camion(w, t) {
  const M = materiales(w), T = new Taller(M), L = 3.44, z0 = -0.72; base(T, false);
  T.caja('oscuro', 0, 1.02, (L + z0) / 2, 2.2, 0.08, L - z0); for (let i = 0; i < 9; i++) T.caja('tabla', -1 + i * 0.25, 1.075, (L + z0) / 2, 0.235, 0.04, L - z0 - 0.02);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) T.caja('oxido', s * 1.13, 1.55, z0 + 0.06 + (i * (L - z0 - 0.12)) / 5, 0.06, 1.1, 0.07); for (let i = 0; i < 3; i++) T.caja('tabla', s * 1.095, 1.28 + i * 0.3, (L + z0) / 2 + (i % 2) * 0.03, 0.035, 0.24, L - z0 - 0.04 - (i % 2) * 0.12, 0, 0, s * 0.01); T.caja('tabla', s * 0.85, 1.5, (L + z0) / 2, 0.44, 0.045, L - z0 - 0.2); for (let i = 0; i < 4; i++) T.caja('oxido', s * 0.72, 1.28, z0 + 0.3 + i * 1.15, 0.05, 0.4, 0.05); }
  for (let i = 0; i < 4; i++) T.caja('tabla', 0, 1.26 + i * 0.3, z0 + 0.02, 2.2, 0.26, 0.04); T.caja('oxido', 0, 2.42, z0 + 0.02, 2.24, 0.05, 0.06);
  // arcos y lona: tapa la mitad de adelante, atrás quedan los arcos pelados
  const arco = (z) => Array.from({ length: 9 }, (_, i) => { const a = PI * (i / 8); return [cos(a) * 1.13, 2.05 + sin(a) ** 0.7 * 0.95, z]; }); for (let i = 0; i < 4; i++) T.curva('oxido', [[1.13, 1.6, z0 + 0.06 + i * 1.34], ...arco(z0 + 0.06 + i * 1.34), [-1.13, 1.6, z0 + 0.06 + i * 1.34]], 0.024, 7); T.caño('oxido', [0, 3.0, z0], [0, 3.0, L - 0.05], 0.018);
  { const nz = 12, nx = 22, p = [], ix = [], f = (i, j) => { const u = j / nx, a = PI * u, z = z0 - 0.04 + (i / nz) * 2.42, h = sin(PI * ((i / nz) * 1.8)) ** 2, borde = i === nz ? sin(u * 19) * 0.09 : 0; return [cos(a) * (1.17 - 0.04 * h), 2.05 + sin(a) ** 0.7 * (0.98 - 0.07 * h) - (u < 0.06 || u > 0.94 ? 0.45 : 0), z + borde]; };
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) p.push(...f(i, j)); for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, b = a + nx + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); T.pon('lona', g); }
  T.caja('verde', 0.02, 1.25, 0.1, 0.5, 0.3, 0.8, 0, 0.12); T.caja('crema', -0.04, 1.51, 0.12, 0.42, 0.22, 0.6, 0, -0.2); T.caja('oscuro', 0.02, 1.36, 0.1, 0.52, 0.04, 0.82, 0, 0.12); T.cil('oxido', 0, 1.4, -0.4, 0.24, 0.24, 0.62, 18); for (const y of [1.25, 1.55]) T.cil('oscuro', 0, y, -0.4, 0.25, 0.25, 0.03, 18);
  T.curva('tabla', [[0.3, 1.12, 0.9], [0.1, 1.13, 1.05], [-0.15, 1.12, 0.95], [-0.1, 1.13, 1.2], [0.2, 1.12, 1.25], [0.3, 1.12, 1.6]], 0.02, 6);
  bidones(T, 1.33, 1.2, 0.5, 2); T.caja('oxido', 1.2, 1.18, 0.6, 0.4, 0.04, 0.5); T.cil('goma', -1.27, 1.55, 0.9, 0.42, 0.42, 0.2, 22, 0, 0, PI / 2);
  const g = T.grupo('camion'), ruedas = ruedasDe(M, g);
  // compuerta y farol
  for (let i = 0; i < 2; i++) T.caja('tabla', 0, 0.14 + i * 0.27, 0.02, 2.12, 0.24, 0.04); for (const x of [-0.8, 0, 0.8]) T.caja('oxido', x, 0.26, 0.05, 0.06, 0.54, 0.03); const puerta = T.grupo('compuerta'); puerta.position.set(0, 1.06, L + 0.02); g.add(puerta);
  T.caño('fierro', [0, 0, 0], [0, -0.16, 0], 0.008); T.cil('latón', 0, -0.2, 0, 0.05, 0.03, 0.07, 10); T.cil('faro', 0, -0.3, 0, 0.045, 0.045, 0.12, 10); T.cil('latón', 0, -0.38, 0, 0.06, 0.06, 0.03, 10); const farol = T.grupo('farol'); farol.position.set(0, 2.98, 0.65); g.add(farol);
  g.add(calco(t, -1.03, 1.42, -1.42, 0.56, -PI / 2), calco(t, 1.03, 1.42, -1.42, 0.56, PI / 2));
  const P = [0.98 - 0.52, 0.03, 0.42], S = []; for (const z of [2.0, 1.25, 0.5, -0.25]) { S.push([0.84, 1.1, z, PI / 2, P]); S.push([-0.84, 1.1, z, -PI / 2, P]); } S.push([-0.84, 1.1, 2.72, -PI / 2, P]);
  return { g, ruedas, partes: { puerta, farol }, asientos: S, ojo: [0.74, 2.3, 2.78, PI / 2 + 0.55], bajada: [2.9, 4.6], alto: 3, hx: 1.25, hz: 3.8, caño: [1.1, 3.05, -0.66], faros: [[0.94, 1.18, -3.5], [-0.94, 1.18, -3.5]] };
}

/** El «monstruo»: el mismo camión con un cajón de chapas soldadas encima. */
export function blindado(w, t) {
  const M = materiales(w), T = new Taller(M), z0 = -0.8, z1 = 3.35, F = [[-1.14, 0.96], [-1.3, 1.72], [-0.92, 2.96], [0.92, 2.96], [1.3, 1.72], [1.14, 0.96]], D = [[-1.06, 1.04], [-1.2, 1.72], [-0.86, 2.88], [0.86, 2.88], [1.2, 1.72], [1.06, 1.04]]; base(T, true);
  T.tunel('oxido', F, D, z0, z1); T.tunel('oxido', F, null, z0 - 0.06, z0); T.caja('oscuro', 0, 1.06, 1.27, 2.1, 0.05, 4.1); for (let i = 0; i < 10; i++) T.caja('fierro', 0, 1.09, -0.5 + i * 0.42, 1.9, 0.012, 0.05);
  // chapas de afuera, cada una de una obra distinta, con el cordón de soldadura y los bulones
  const chapas = [[-0.3, 0.62, 'verde', 0.05], [0.75, 0.8, 'crema', -0.04], [1.72, 0.9, 'ocre', 0.03], [2.75, 0.78, 'verde', -0.06]];
  for (const s of [-1, 1]) for (const [z, l, m, r] of chapas) { T.caja(m, s * 1.255, 1.36, z, 0.045, 0.7, l * 0.98, r * 0.5, 0, s * -0.21); T.caja(s > 0 ? m : 'ondul', s * 1.14, 2.32, z, 0.045, 1.06, l, r, 0, s * 0.3); T.caja('fierro', s * 1.275, 1.72, z, 0.06, 0.05, l, 0, 0, 0); T.bulones('fierro', [[s * 1.29, 1.12, z - l * 0.4], [s * 1.29, 1.12, z + l * 0.4], [s * 1.33, 1.62, z - l * 0.4], [s * 1.33, 1.62, z + l * 0.4], [s * 1.08, 2.72, z - l * 0.4], [s * 1.08, 2.72, z + l * 0.4]], 'x'); }
  // aspilleras: por adentro se ve la raya de luz
  for (const s of [-1, 1]) for (const z of [0.25, 1.35, 2.4]) { T.caja('negro', s * 1.2, 2.2, z, 0.06, 0.09, 0.42, 0, 0, s * 0.3); T.caja('raja', s * 1.045, 2.2, z, 0.012, 0.05, 0.36, 0, 0, s * 0.3); T.caja('fierro', s * 1.03, 2.27, z, 0.03, 0.03, 0.46, 0, 0, s * 0.3); T.caja('fierro', s * 1.06, 2.13, z, 0.03, 0.03, 0.46, 0, 0, s * 0.3); }
  // costillas, bancos, luces, correas
  for (const z of [-0.45, 0.8, 1.9, 2.95]) for (const s of [-1, 1]) { T.caño('oscuro', [s * 1.06, 1.06, z], [s * 1.17, 1.72, z], 0.03); T.caño('oscuro', [s * 1.17, 1.72, z], [s * 0.84, 2.85, z], 0.03); T.caño('oscuro', [s * 0.84, 2.85, z], [0, 2.85, z], 0.03); }
  for (const s of [-1, 1]) { T.caja('cuero', s * 0.9, 1.5, 1.2, 0.46, 0.07, 3.5); T.caja('oscuro', s * 0.9, 1.44, 1.2, 0.44, 0.04, 3.5); for (const z of [-0.4, 0.7, 1.8, 2.8]) T.caja('oscuro', s * 0.74, 1.25, z, 0.05, 0.36, 0.05); T.caño('fierro', [s * 0.5, 2.8, -0.6], [s * 0.5, 2.8, 3.1], 0.02); for (let i = 0; i < 6; i++) { const z = -0.3 + i * 0.62 + (s > 0 ? 0.2 : 0); T.caja('cuero', s * 0.5, 2.69, z, 0.012, 0.2, 0.035); T.caja('cuero', s * 0.5, 2.58, z, 0.012, 0.025, 0.14); } }
  for (const z of [0.1, 1.5, 2.75]) { T.caja('oscuro', 0, 2.845, z, 0.2, 0.05, 0.12); T.caja('roja', 0, 2.815, z, 0.14, 0.03, 0.07); }
  T.caja('verde', 0, 1.24, -0.45, 0.7, 0.28, 0.42); T.caja('ocre', 0.02, 1.5, -0.47, 0.56, 0.24, 0.36, 0, 0.1); T.cil('rojo', 0.72, 2.0, -0.68, 0.08, 0.08, 0.42, 12); T.cil('oscuro', 0.72, 2.25, -0.68, 0.03, 0.03, 0.1, 8); T.caja('oscuro', -0.45, 2.1, -0.76, 0.4, 0.26, 0.08); T.caja('verdeL', -0.36, 2.15, -0.715, 0.05, 0.03, 0.01); T.curva('goma', [[-0.3, 2.0, -0.74], [-0.2, 1.7, -0.7], [-0.45, 1.6, -0.72], [-0.5, 1.95, -0.74]], 0.012, 6);
  // techo: escotilla, ametralladora con escudo y bártulos
  T.cil('oxido', 0, 3.0, 0.5, 0.52, 0.5, 0.1, 22); T.caja('oxido', 0, 3.4, 0.1, 0.9, 0.6, 0.05, -0.2); T.caja('negro', 0, 3.42, 0.07, 0.12, 0.34, 0.06, -0.2); T.caño('fierro', [0, 3.02, 0.5], [0, 3.38, 0.4], 0.04); T.caja('oscuro', 0, 3.42, 0.35, 0.12, 0.14, 0.7); T.caño('oscuro', [0, 3.43, 0.05], [0, 3.43, -0.9], 0.028, 10); T.caño('oscuro', [0, 3.43, -0.1], [0, 3.43, -0.5], 0.042, 10); T.caja('verde', 0.16, 3.36, 0.4, 0.18, 0.2, 0.26);
  T.cil('goma', -0.4, 3.08, 2.3, 0.42, 0.42, 0.2, 22); bidones(T, 0.5, 2.98, 2.0, 3); T.cil('lona', 0, 3.1, 1.45, 0.14, 0.14, 1.3, 12, 0, 0, PI / 2);
  const g = T.grupo('blindado'), ruedas = ruedasDe(M, g);
  // rampa: la tapa de atrás, con la bisagra abajo
  { const s = new THREE.Shape(F.map(([x, y]) => new THREE.Vector2(x * 0.98, (y - 0.98) * 0.99))); T.pon('oxido', new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false })); for (let i = 0; i < 6; i++) T.caja('fierro', 0, 0.2 + i * 0.29, -0.012, 1.7 - Math.max(0, i - 2) * 0.2, 0.03, 0.03); T.caja('verde', 0, 0.62, 0.09, 1.6, 0.9, 0.03); T.bulones('fierro', [[-0.7, 0.3, 0.11], [0.7, 0.3, 0.11], [-0.7, 0.95, 0.11], [0.7, 0.95, 0.11]]); }
  const puerta = T.grupo('rampa'); puerta.position.set(0, 0.98, z1); g.add(puerta);
  g.add(calco(t, -1.16, 2.3, 1.72, 0.7, -PI / 2, -0.3), calco(t, 1.16, 2.3, 1.72, 0.7, PI / 2, -0.3));
  const P = [0.46, 0.03, 0.42], S = []; for (const z of [2.0, 1.2, 0.4, -0.35]) { S.push([0.86, 1.1, z, PI / 2, P]); S.push([-0.86, 1.1, z, -PI / 2, P]); } S.push([-0.86, 1.1, 2.75, -PI / 2, P]);
  return { g, ruedas, partes: { puerta }, asientos: S, ojo: [0.7, 2.26, 2.85, PI / 2 + 0.6], bajada: [2.9, 4.8], alto: 3.1, hx: 1.35, hz: 4.2, hondo: [0, 1.27, 1.12, 2.06, 1.0, 2.9], caño: [1.1, 3.05, -0.66], faros: [[0.94, 1.18, -3.5], [-0.94, 1.18, -3.5]] };
}

/* ================================================================ lancha */

export function lancha(w, t) {
  const M = materiales(w), T = new Taller(M), z0 = -3.7, z1 = 3.6;
  // casco: fondo chato, costados altos y proa cuadrada
  for (const s of [-1, 1]) { T.perfil('verde', [[z0 - 0.28, 1.42], [z0 - 0.05, -0.05], [z0 + 1.1, -0.42], [z1, -0.42], [z1, 1.22], [1.6, 1.28]], 0.09, s * 1.36, 0.015); T.caja('oxido', s * 1.38, 1.31, -0.2, 0.18, 0.07, 7.3, -0.014); T.caja('crema', s * 1.415, 0.62, -0.1, 0.015, 0.16, 6.7); for (let i = 0; i < 7; i++) T.caja('oscuro', s * 1.28, 0.62, z0 + 0.35 + i * 1.08, 0.07, 1.24, 0.07); T.caño('fierro', [s * 1.24, 1.12, -3.3], [s * 1.24, 1.1, 2.4], 0.025); }
  T.caja('verde', 0, -0.36, 0.45, 2.7, 0.12, 6.3); T.caja('verde', 0, -0.24, -3.25, 2.7, 0.1, 1.2, 0.28); for (let i = 0; i < 10; i++) T.caja('tabla', -1.17 + i * 0.26, 0.02, 0, 0.245, 0.05, 7.1); T.caja('verde', 0, 0.45, z1, 2.7, 1.6, 0.1);
  // gomas de defensa, cabos, cajones
  for (const s of [-1, 1]) for (const z of [-2.4, -0.4, 1.6]) { T.pon('goma', new THREE.TorusGeometry(0.3, 0.1, 10, 20), s * 1.53, 0.55, z, 0, PI / 2, 0); T.caño('tabla', [s * 1.5, 0.84, z], [s * 1.42, 1.3, z], 0.014); }
  T.caja('verde', 0.95, 0.2, 2.2, 0.5, 0.32, 0.8); T.caja('crema', 0.93, 0.46, 2.15, 0.44, 0.2, 0.6, 0, 0.12); T.curva('tabla', [[-0.9, 0.08, 1.4], [-1.05, 0.08, 1.65], [-0.8, 0.09, 1.8], [-0.7, 0.09, 1.5], [-0.95, 0.12, 1.4], [-1.02, 0.12, 1.7], [-0.75, 0.12, 1.75]], 0.022, 6);
  // popa: timonera con parabrisas y dos fuera de borda
  T.caja('oxido', -0.55, 0.66, 2.55, 0.8, 1.2, 0.5); T.caja('vidrio', -0.55, 1.5, 2.36, 0.78, 0.42, 0.02, -0.3); T.pon('oscuro', new THREE.TorusGeometry(0.19, 0.02, 8, 22), -0.55, 1.22, 2.86, -0.5); T.caja('verdeL', -0.35, 1.29, 2.7, 0.08, 0.02, 0.08);
  for (const x of [-0.6, 0.6]) { T.perfil('oscuro', [[z1 + 0.15, 0.95], [z1 + 0.2, 1.55], [z1 + 0.4, 1.68], [z1 + 0.75, 1.6], [z1 + 0.82, 0.98]], 0.44, x, 0.08); T.caja('rojo', x, 1.3, z1 + 0.5, 0.46, 0.07, 0.5); T.caja('oscuro', x, 0.4, z1 + 0.42, 0.14, 1.2, 0.3); T.caja('fierro', x, -0.35, z1 + 0.5, 0.36, 0.03, 0.42); }
  T.caño('oxido', [1.0, 1.25, 1.2], [1.0, 1.75, 1.2], 0.03); T.caja('oscuro', 1.0, 1.82, 1.1, 0.11, 0.14, 0.7); T.caño('oscuro', [1.0, 1.83, 0.8], [1.0, 1.83, -0.2], 0.026, 10); T.caja('oxido', 1.0, 1.85, 0.65, 0.6, 0.4, 0.04); T.caja('verde', 1.16, 1.76, 1.15, 0.16, 0.2, 0.26);
  T.caño('fierro', [-1.1, 1.3, 3.4], [-1.1, 3.3, 3.45], 0.014); T.caja('cola', 0.0, 1.32, z1 + 0.03, 0.12, 0.08, 0.06);
  const g = T.grupo('lancha');
  T.caja('verde', 0, 0.74, 0, 2.56, 1.52, 0.08); for (let i = 0; i < 5; i++) T.caja('fierro', 0, 0.2 + i * 0.28, 0.055, 2.3, 0.04, 0.035); for (const x of [-1.05, 0, 1.05]) T.caja('oxido', x, 0.74, -0.06, 0.09, 1.5, 0.05); for (const s of [-1, 1]) T.caja('oscuro', s * 1.18, 1.4, 0.08, 0.1, 0.14, 0.1); const puerta = T.grupo('rampa'); puerta.position.set(0, 0.0, z0 - 0.02); puerta.rotation.x = 0.16; g.add(puerta);
  const m = calco(t, 0, 0.8, -0.092, 0.9, PI); puerta.add(m);
  const S = []; for (const z of [-2.75, -1.95, -1.15, -0.35]) for (const s of [-1, 1]) S.push([s * 0.62 + (z % 0.7) * 0.1, 0.045, z, s * 0.06]); S.push([-0.55, 0.045, 3.2, 0]);
  return { g, ruedas: [], partes: { puerta }, asientos: S, ojo: [0.1, 1.76, 0.75, 0], bajada: [0, -5.6], alto: 1.6, hx: 1.5, hz: 4.2, popa: [[-0.6, -0.3, 4.4], [0.6, -0.3, 4.4]] };
}

/** Pontón con escalera contra el murallón: el origen es el borde del muelle a ras del agua, y crece hacia +z. `alto` es lo que hay que subir. */
export function ponton(w, alto) {
  const T = new Taller(materiales(w)), y = 0.42, z0 = 3.4, z1 = 6.4, n = Math.round((alto - y) / 0.24);
  for (let i = 0; i < 12; i++) T.caja('tabla', 0, y - 0.03, z0 + 0.12 + i * 0.255, 3.7, 0.06, 0.235); for (const x of [-1.6, 0, 1.6]) T.caja('oxido', x, y - 0.12, (z0 + z1) / 2, 0.14, 0.12, z1 - z0); for (const x of [-1.25, 1.25]) for (const z of [z0 + 0.5, z1 - 0.5]) T.cil('rojo', x, 0.02, z, 0.34, 0.34, 1.05, 16, 0, 0, PI / 2);
  for (const s of [-1, 1]) { T.pon('goma', new THREE.TorusGeometry(0.28, 0.1, 10, 18), s * 1.2, 0.12, z1 + 0.06); T.caño('oxido', [s * 1.75, y, z1 - 0.2], [s * 1.75, y + 0.7, z1 - 0.2], 0.05); T.caño('oxido', [s * 0.98, y + 0.05, z0 + 0.1], [s * 0.98, alto, -0.5], 0.06); T.caño('oxido', [s * 0.98, y + 1.0, z0 + 0.1], [s * 0.98, alto + 0.95, -0.4], 0.028); for (let i = 0; i <= 4; i++) { const k = i / 4, Yy = y + (alto - y) * k, Zz = z0 + 0.1 - (z0 + 0.5) * k; T.caño('oxido', [s * 0.98, Yy, Zz], [s * 0.98, Yy + 0.98, Zz], 0.025); } }
  for (let i = 1; i <= n; i++) T.caja(i % 4 ? 'tabla' : 'fierro', 0, y + ((alto - y) * i) / n - 0.03, z0 - (z0 / n) * (i - 0.5), 1.86, 0.05, 0.3); T.caja('fierro', 0, alto - 0.03, -0.3, 1.9, 0.05, 0.7);
  const g = T.grupo('ponton'), plano = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.4, z1 - z0)), L = Math.hypot(z0, alto - y), rampa = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, L)); plano.position.set(0, y - 0.2, (z0 + z1) / 2); rampa.position.set(0, (y + alto) / 2 - 0.05, z0 / 2); rampa.rotation.x = Math.atan2(alto - y, z0);
  return { g, solido: [plano, rampa], paso: [[y, z0 + 0.6], [y, z0], [alto, 0], [alto, -0.6]] };
}

/* ================================================================ helicóptero */

export function helicoptero(w, t) {
  const M = materiales(w), T = new Taller(M);
  // piso, techo y mamparo: los costados van abiertos de punta a punta
  T.perfil('verde', [[-2.5, 0.62], [-1.5, 0.42], [1.7, 0.42], [2.1, 0.7], [2.1, 0.86], [-2.45, 0.86]], 2.1, 0, 0.05); T.caja('oscuro', 0, 0.885, 0.1, 1.96, 0.02, 3.4); for (let i = 0; i < 8; i++) T.caja('fierro', 0, 0.9, -1.2 + i * 0.4, 1.9, 0.012, 0.03);
  T.perfil('verde', [[-1.55, 2.32], [-1.2, 2.5], [1.6, 2.58], [2.5, 2.45], [2.5, 2.28], [-1.5, 2.26]], 2.06, 0, 0.06); T.perfil('verde', [[1.55, 0.86], [1.55, 2.28], [2.5, 2.3], [2.6, 1.1], [2.1, 0.8]], 2.04, 0, 0.06);
  T.perfil('ocre', [[-0.9, 2.52], [-0.5, 2.95], [0.9, 3.0], [2.4, 2.75], [2.6, 2.5]], 1.1, 0, 0.12); for (const s of [-1, 1]) { T.caja('negro', s * 0.56, 2.76, 0.2, 0.04, 0.2, 0.8); T.cil('oxido', s * 0.42, 2.8, 2.62, 0.15, 0.17, 0.5, 14, PI / 2 - 0.1); }
  // trompa: vidrio con parantes
  T.perfil('verde', [[-1.45, 0.62], [-2.5, 0.6], [-3.05, 0.92], [-3.12, 1.25], [-2.7, 1.42], [-1.45, 1.42]], 1.86, 0, 0.12); T.perfil('vidrio', [[-1.5, 1.4], [-2.78, 1.4], [-2.2, 2.1], [-1.5, 2.34]], 1.7, 0, 0.05); for (const x of [-0.86, 0, 0.86]) { T.caño('verde', [x, 1.4, -2.82], [x, 2.12, -2.24], 0.035); T.caño('verde', [x, 2.12, -2.24], [x, 2.36, -1.5], 0.035); } for (const s of [-1, 1]) { T.caja('verde', s * 0.96, 1.86, -1.42, 0.09, 1.0, 0.1); T.caja('verde', s * 0.98, 1.6, 1.55, 0.09, 1.5, 0.1); }
  T.cil('faro', 0, 0.68, -2.86, 0.12, 0.12, 0.03, 16, PI / 2 + 0.4); T.caño('fierro', [0.4, 0.98, -3.05], [0.4, 0.98, -3.9], 0.012);
  // botalón y cola
  T.pon('verde', new THREE.CylinderGeometry(0.17, 0.52, 4.7, 16), 0, 1.86, 4.7, PI / 2 + 0.05); T.perfil('ocre', [[6.6, 1.7], [7.1, 3.15], [7.45, 3.15], [7.3, 1.7]], 0.09, 0, 0.02); T.caja('ocre', 0, 1.88, 6.1, 1.9, 0.05, 0.42); T.caja('oxido', 0, 1.62, 5.2, 0.07, 0.5, 0.4); T.caja('cola', 0, 3.2, 7.28, 0.06, 0.06, 0.1);
  // patines
  for (const s of [-1, 1]) { T.curva('fierro', [[s * 1.12, 0.22, -2.2], [s * 1.12, 0.07, -1.8], [s * 1.12, 0.06, 0], [s * 1.12, 0.06, 1.9]], 0.04, 8); for (const z of [-1.0, 1.0]) T.curva('fierro', [[s * 0.5, 0.48, z], [s * 0.85, 0.36, z], [s * 1.12, 0.06, z]], 0.035, 8); T.caja('fierro', s * 1.06, 0.36, 0, 0.16, 0.03, 0.9); }
  // adentro: banco del fondo, correas, red y ametralladora de puerta
  T.caja('cuero', 0, 1.3, 1.25, 1.8, 0.06, 0.45); T.caja('cuero', 0, 1.68, 1.49, 1.8, 0.6, 0.05); for (const x of [-0.8, 0, 0.8]) T.caja('oscuro', x, 1.08, 1.25, 0.04, 0.4, 0.04); T.caño('fierro', [0.6, 2.22, -1.2], [0.6, 2.22, 1.4], 0.018); T.caño('fierro', [-0.6, 2.22, -1.2], [-0.6, 2.22, 1.4], 0.018); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) T.caja('cuero', s * 0.6, 2.13, -1 + i * 0.5, 0.012, 0.18, 0.03);
  T.caja('verde', -0.1, 1.05, -1.1, 0.8, 0.3, 0.4); T.caño('fierro', [-0.95, 0.88, -0.75], [-0.95, 1.5, -0.75], 0.03); T.caja('oscuro', -1.02, 1.58, -0.75, 0.7, 0.13, 0.11); T.caño('oscuro', [-1.3, 1.59, -0.75], [-2.1, 1.59, -0.75], 0.024, 10); T.caja('verde', -0.95, 1.5, -0.55, 0.26, 0.2, 0.16);
  T.caja('roja', 0, 2.24, 0.3, 0.14, 0.03, 0.08);
  const g = T.grupo('helicoptero');
  T.cil('fierro', 0, 0.12, 0, 0.09, 0.09, 0.5, 12); T.caja('fierro', 0, 0.36, 0, 0.9, 0.1, 0.22); for (const s of [-1, 1]) { T.caja('oscuro', s * 3.05, 0.38, 0, 5.4, 0.035, 0.36, 0.06 * s, 0, s * 0.02); T.caja('ocre', s * 5.6, 0.43, 0, 0.35, 0.037, 0.365, 0.06 * s, 0, s * 0.02); } const rotor = T.grupo('rotor'); rotor.position.set(0, 3.0, 0.1); g.add(rotor);
  T.caja('oscuro', 0, 0, 0, 0.03, 1.7, 0.13); T.cil('fierro', 0, 0, 0, 0.07, 0.07, 0.12, 10, 0, 0, PI / 2); const cola = T.grupo('rotor-cola'); cola.position.set(0.14, 2.95, 7.28); g.add(cola);
  // el disco borroso de las palas
  const disco = (r) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.1, r, 40, 1), new THREE.MeshBasicMaterial({ color: 0x0c0d0c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); m.userData.owNoShadow = m.userData.owNoPrepass = true; return m; }, d1 = disco(5.7); d1.rotation.x = -PI / 2; d1.position.set(0, 3.36, 0.1); const d2 = disco(0.85); d2.rotation.y = PI / 2; d2.position.set(0.16, 2.95, 7.28); g.add(d1, d2);
  g.add(calco(t, -1.05, 1.62, 2.05, 0.7, -PI / 2), calco(t, 1.05, 1.62, 2.05, 0.7, PI / 2));
  const borde = [0.96, 0.55, 0.32], B = [0.46, 0.03, 0.42], S = [[-0.78, 0.0, 0.35, -PI / 2 + PI, borde], [0.5, 0.89, 1.1, 0, B], [-0.5, 0.89, 1.1, 0, B], [0, 0.89, 1.1, 0, B], [-0.78, 0.0, -0.3, PI / 2, borde], [-0.5, 0.89, -0.75, PI / 2]]; S[0][3] = PI / 2;
  return { g, ruedas: [], partes: { rotor, cola, d1, d2 }, asientos: S, ojo: [-0.3, 1.78, 0.5, -PI / 2 + 0.16], bajada: [2.7, 0.2], alto: 3.4, hx: 1.2, hz: 3 };
}

/* ================================================================ avión de carga */

export function carguero(w, t) {
  const M = materiales(w), T = new Taller(M), R = 1.62, z0 = -5, z1 = 4;
  // el tubo: por afuera chapa, por adentro cuadernas y lona
  { const n = 24, p = (r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [cos(a) * r, 1.02 + sin(a) * r]; }); T.tunel('crema', p(R + 0.06), p(R), z0, z1); }
  T.pon('crema', new THREE.SphereGeometry(R + 0.06, 24, 16, 0, 2 * PI, 0, PI / 2).scale(1, 1.7, 1), 0, 1.02, z0, -PI / 2); T.caja('vidrio', 0, 1.95, z0 - 1.55, 1.5, 0.42, 0.7, -0.5); T.caja('crema', 0, 1.02, z0 + 0.05, 3, 3, 0.05);
  T.caja('oscuro', 0, -0.06, -0.5, 2.34, 0.1, 9); for (let i = 0; i < 8; i++) T.caja('tabla', -0.98 + i * 0.28, 0.005, -0.5, 0.262, 0.03, 9);
  for (let i = 0; i < 11; i++) { const z = z0 + 0.4 + i * 0.84, P = []; for (let j = 0; j <= 14; j++) { const a = -0.55 + (j / 14) * (PI + 1.1); P.push([cos(a) * (R - 0.04), 1.02 + sin(a) * (R - 0.04), z]); } T.curva('fierro', P, 0.032, 6); }
  for (const a of [0.5, 1.1, PI - 1.1, PI - 0.5]) T.caño('fierro', [cos(a) * (R - 0.05), 1.02 + sin(a) * (R - 0.05), z0], [cos(a) * (R - 0.05), 1.02 + sin(a) * (R - 0.05), z1], 0.024);
  for (const s of [-1, 1]) { T.caja('cuero', s * 1.13, 0.45, -1.1, 0.42, 0.045, 7.2); T.caño('fierro', [s * 0.93, 0.45, -4.6], [s * 0.93, 0.45, 2.5], 0.022); for (let i = 0; i < 8; i++) T.caño('fierro', [s * 0.93, 0.45, -4.5 + i], [s * 1.1, 0.02, -4.5 + i], 0.016); for (let i = 0; i < 15; i++) { const z = -4.5 + i * 0.5; T.caja('cuero', s * 1.36, 0.85, z, 0.015, 0.75, 0.04, 0, 0, s * -0.28); } T.caja('roja', s * 0.75, 2.28, 3.2, 0.12, 0.14, 0.1); T.caja('verdeL', s * 0.75, 2.1, 3.2, 0.12, 0.14, 0.1); }
  T.caño('fierro', [0.45, 2.3, z0], [0.45, 2.3, z1 - 0.2], 0.012); for (const z of [-3, 0, 3]) T.caja('roja', -0.2, 2.56, z, 0.1, 0.03, 0.18); T.caja('verde', 0, 0.35, -4.2, 1.1, 0.66, 0.9); T.caja('ocre', 0.1, 0.85, -4.2, 0.8, 0.36, 0.7, 0, 0.14);
  // alas, motores y cola
  T.perfil('crema', [[-2.6, 2.62], [-2.2, 2.88], [0.2, 2.7], [0.2, 2.6]], 17, 0, 0.04); T.perfil('crema', [[4, 2.3], [4, 2.72], [8.2, 2.9], [8.2, 2.45]], 0.9, 0, 0.12); for (const s of [-1, 1]) T.perfil('crema', [[4, 1.7], [4, 2.6], [8, 2.85], [8, 2.5]], 0.09, s * 0.95, 0.02); T.perfil('ocre', [[6.6, 2.8], [7.4, 5.2], [8.3, 5.2], [8.2, 2.8]], 0.14, 0, 0.03); T.perfil('ocre', [[7.0, 2.7], [7.4, 2.82], [8.4, 2.74]], 6.4, 0, 0.03);
  for (const x of [-3.6, 3.6]) { T.cil('ocre', x, 2.42, -2.5, 0.42, 0.5, 2.6, 18, -PI / 2); T.bola('fierro', x, 2.42, -3.85, 0.24, 1, 1, 1.3); T.caja('oxido', x + 0.3, 2.12, -1.6, 0.14, 0.14, 0.9); }
  const g = T.grupo('carguero'), helices = [];
  for (const x of [-3.6, 3.6]) { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: 0x0c0d0c, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); m.userData.owNoShadow = m.userData.owNoPrepass = true; for (let i = 0; i < 3; i++) { const b = (i / 3) * 2 * PI; T.caja('oscuro', cos(b) * 0.85, sin(b) * 0.85, 0, 1.6, 0.16, 0.04, 0, 0, b); } o.add(m, T.grupo('helice')); o.position.set(x, 2.42, -4.0); g.add(o); helices.push(o); }
  // rampa abierta
  T.caja('oscuro', 0, -0.05, 1.05, 2.2, 0.1, 2.2); for (let i = 0; i < 7; i++) T.caja('fierro', 0, 0.012, 0.2 + i * 0.3, 2.0, 0.02, 0.05); T.par('ocre', 1.07, 0.03, 1.05, 0.05, 0.06, 2.2); const puerta = T.grupo('rampa'); puerta.position.set(0, -0.02, z1); puerta.rotation.x = 0.2; g.add(puerta);
  g.add(calco(t, -R - 0.09, 1.3, 1.2, 1.4, -PI / 2), calco(t, R + 0.09, 1.3, 1.2, 1.4, PI / 2));
  const S = []; for (let i = 0; i < 6; i++) S.push([(i % 2 ? 0.16 : -0.16) + 0.1, 0.02, 3.2 - i * 0.92, PI]);
  return { g, ruedas: [], partes: { puerta, helices }, asientos: S, ojo: [0.05, 1.74, -2.2, PI], bajada: [0, 6.2], alto: 3, hx: 1.7, hz: 5, hondo: [0, -1, 1.55, 5, -0.6, 2.6] };
}

export const TRANSPORTE = { camion, blindado, lancha, nave: helicoptero, paracaidas: carguero };
export const luzVerde = (w, si) => { const M = materiales(w); M.roja.emissiveIntensity = si ? 0 : 7; M.verdeL.emissiveIntensity = si ? 7 : 0; };
