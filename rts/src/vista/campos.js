import * as THREE from 'three';
import { makeNoise, clamp01, lerp, smooth } from '../../../shooter/src/battle/noise.js';
import { materialPlantas, trigo } from './campo/plantas.js';
import { enTrigal, NUBES } from './campo/suelo.js';
import { LADO, CELDA, T } from '../nucleo/datos.js';

/**
 * Lo que se junta: trigales, fierros, vetas de litio y ruinas, que se gastan a la vista con `P.campos[j].q`.
 *
 * Un dibujo por clase. El trigal son matas sueltas y se siega por franjas, desde el lado de la base. Las otras tres son un montón entero hecho de piezas,
 * repetido en cada lugar: cada pieza sabe con cuánto queda (`aU`: arriba de esto está entera, abajo de esto ya no está) y el sombreador la achica hasta su pie.
 * Así gastarse no mueve memoria: es un número por campo. El suelo de abajo (rastrojo, tierra removida, sal) lo pinta campo/suelo.js y es lo que queda.
 * La Huerta la dibuja vista/edificios.js, entera y con otra forma en cada facción. Acá se le pone encima lo ya cosechado: un manto de tierra removida que avanza de punta a punta con lo que se saca y se va de golpe cuando se resiembra. Lo alto (molinos, invernaderos, la gente) asoma por arriba. La que con sus reglas no da comida no tiene surcos: lo que se gasta ahí lo dibuja la vista de su facción.
 */
const M4 = new THREE.Matrix4(), CIZALLA = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), CO = new THREE.Color();
const PAREJO = [1.25, 0, 0, 99], HONDO = 1.4, medidas = new WeakMap();
/**
 * Cómo tiene que ser el manto para tapar los cultivos de una Huerta, leído de su malla: [alto en el medio, cuánto sube por metro hacia +x, hacia +z, radio si es redonda]. Cada facción la hace a su manera: parejas, en terrazas, redondas.
 * Se mira desde arriba en una grilla de medio metro. Lo que pasa de `TOPE` (molinos, copas, techos) no es cultivo y queda asomando.
 */
export function medida(modelos, fac) {
  const m = modelos?.m?.[fac + '_huerta'], D = modelos?.D; if (!m || !D) return PAREJO; let c = medidas.get(m); if (c) return c;
  const n = 21, p = 0.5, TOPE = 2.75, alto = new Float32Array(n * n).fill(-1), en = (v) => (v + ((n - 1) * p) / 2) / p, X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
  for (let t = m.desde; t < m.desde + m.n; t += 3) {
    let fija = true; for (let k = 0; k < 3; k++) { const v = D.I[t + k]; fija &&= D.D[v * 4 + 2] === 0; X[k] = en(D.P[v * 3]); Y[k] = D.P[v * 3 + 1]; Z[k] = en(D.P[v * 3 + 2]); } if (!fija) continue;
    const d = (Z[1] - Z[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Z[0] - Z[2]); if (Math.abs(d) < 1e-5) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(...Z))); j <= Math.min(n - 1, Math.floor(Math.max(...Z))); j++) for (let i = Math.max(0, Math.ceil(Math.min(...X))); i <= Math.min(n - 1, Math.floor(Math.max(...X))); i++) {
      const a = ((Z[1] - Z[2]) * (i - X[2]) + (X[2] - X[1]) * (j - Z[2])) / d, b = ((Z[2] - Z[0]) * (i - X[2]) + (X[0] - X[2]) * (j - Z[2])) / d; if (a < -0.01 || b < -0.01 || a + b > 1.01) continue; const y = a * Y[0] + b * Y[1] + (1 - a - b) * Y[2]; if (y > alto[j * n + i]) alto[j * n + i] = y;
    }
  }
  // lo que asoma del suelo de la Huerta es cultivo o cantero; el plano que mejor lo sigue, y después se lo sube hasta que tape a casi todos
  let R = 99; const L = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const y = alto[j * n + i], x = (i - (n - 1) / 2) * p, z = (j - (n - 1) / 2) * p; if (y < -0.5) R = Math.min(R, Math.hypot(x, z) - 0.3); else if (y > 0.35 && y < TOPE) L.push([x, z, y]); }
  if (L.length < 40) { medidas.set(m, (c = [...PAREJO.slice(0, 3), R])); return c; }
  let ax = 0, az = 0, S = []; for (let v = 0, Q = L; v < 3; v++) {        // tres vueltas: en cada una se dejan afuera las bombas y los tanques que asoman por arriba del plano
    const M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const [x, z, y] of Q) { M[0]++; M[1] += x; M[2] += z; M[3] += y; M[4] += x * x; M[5] += z * z; M[6] += x * z; M[7] += x * y; M[8] += z * y; }
    const N = M[0], mx = M[1] / N, mz = M[2] / N, my = M[3] / N, xx = M[4] / N - mx * mx, zz = M[5] / N - mz * mz, xz = M[6] / N - mx * mz, xy = M[7] / N - mx * my, zy = M[8] / N - mz * my, det = xx * zz - xz * xz || 1; ax = (xy * zz - zy * xz) / det; az = (zy * xx - xy * xz) / det;
    if (Math.abs(ax) < 0.07) ax = 0; if (Math.abs(az) < 0.09) az = 0; const de = ([x, z, y]) => y - ax * x - az * z; S = Q.map(de).sort((a, b) => a - b); const tope = S[S.length >> 1] + 0.62; Q = Q.filter((q) => de(q) < tope); S = S.filter((y) => y < tope);
  }
  medidas.set(m, (c = [Math.min(2.6, Math.max(0.8, S[Math.floor(S.length * 0.96)] + 0.24)), ax, az, R])); return c;
}
const HUERTAS = 64, BORDE = 0.5, TIERRA = new THREE.Color(0x4f3a28), RASTROJO = new THREE.Color(0x8a7448);   // cuántas se dibujan · lo que el manto deja libre contra el cerco, en metros · color de lo cosechado, y de la que se quedó sin chatarra para sembrar
const PASO = 1.42;                                      // metros entre mata y mata de trigo

/** Un montón hecho de piezas. El frente (de donde se empieza a sacar) mira a +z y queda despejado a 4 o 5 m del centro: ahí se paran los obreros (`puestos`, en nucleo/obreros.js). */
class Monton {
  constructor(seed) { this.r = makeNoise(seed).rnd; this.pos = []; this.nor = []; this.col = []; this.pie = []; this.u = []; this.idx = []; }
  /**
   * Suma una forma de three. `x, y, z`: su apoyo; `g`, `rx`, `rz`: giros; `s`: tamaño (número o [x, y, z]); `c`: color; `u`: con cuánto queda empieza a irse; `w`: en cuánto termina.
   * Lo que tiene `u` negativo no se va nunca.
   */
  pon(geo, { x = 0, y = 0, z = 0, g = 0, rx = 0, rz = 0, s = 1, c, u, w = 0.07, sombra = 1, hunde = 0 }) {
    const b = this.pos.length / 3, p = geo.attributes.position, n = geo.attributes.normal, v = P3, S = Array.isArray(s) ? s : [s, s, s]; CO.set(c).multiplyScalar(0.86 + this.r() * 0.28);
    Q4.setFromEuler(EU.set(rx, g, rz, 'YXZ')); let y0 = 1e9, y1 = -1e9; const L = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiply(S3.set(...S)).applyQuaternion(Q4); L.push(v.x, v.y, v.z); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    for (let i = 0; i < p.count; i++) {
      this.pos.push(L[i * 3] + x, L[i * 3 + 1] - y0 + y - hunde, L[i * 3 + 2] + z); v.fromBufferAttribute(n, i).divide(S3.set(...S)).applyQuaternion(Q4).normalize(); this.nor.push(v.x * 127, v.y * 127, v.z * 127, 0);
      const k = lerp(1 - 0.42 * sombra, 1, clamp01((L[i * 3 + 1] - y0) / Math.max(0.5, y1 - y0) + (y > 0.4 ? 0.35 : 0))); this.col.push(CO.r * k, CO.g * k, CO.b * k); this.pie.push(x, 0, z); this.u.push(Math.max(u, w), w);
    }
    if (u < 0) for (let i = this.u.length - p.count * 2; i < this.u.length; i += 2) { this.u[i] = 0; this.u[i + 1] = 1e-3; }
    const I = geo.index; for (let i = 0; i < (I ? I.count : p.count); i++) this.idx.push(b + (I ? I.getX(i) : i)); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, L, t) => g.setAttribute(n, new THREE.Float32BufferAttribute(L, t)); f('position', this.pos, 3); f('color', this.col, 3); f('aPie', this.pie, 3); f('aU', this.u, 2);
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor), 4, true)); g.setIndex(this.idx); return g;
  }
}
const CAJA = new THREE.BoxGeometry(1, 1, 1), chato = (g) => { g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const CANO = new THREE.CylinderGeometry(0.5, 0.5, 1, 9, 1), RUEDA = new THREE.TorusGeometry(0.42, 0.17, 5, 11), LOMA = chato(new THREE.SphereGeometry(1, 11, 4, 0, Math.PI * 2, 0, Math.PI / 2)), CASCOTE = new THREE.DodecahedronGeometry(0.5, 0);
/** Un cristal: prisma de seis caras con la punta corrida. Cuelga de su pie para poder inclinarlo. */
const CRISTAL = (() => { const g = new THREE.CylinderGeometry(0.5, 0.42, 1, 6, 1, true); g.translate(0, 0.5, 0); const punta = new THREE.ConeGeometry(0.5, 0.42, 6, 1, true); punta.translate(0.02, 1.21, 0); const a = g.toNonIndexed(), b = punta.toNonIndexed(), o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([...a.attributes.position.array, ...b.attributes.position.array]), 3)); o.computeVertexNormals(); return o; })();

const HERRUMBRE = [0x7a5642, 0x634738, 0x8c684c, 0x50403a, 0x6d5c50], CHAPA = [0x9aa3a6, 0x7c878c, 0x5f6b74], PINTADO = [0x4c6673, 0xa58d4c, 0x566552, 0x8f8b7d];

/** Fierros: un desarmadero. Montañas de hierro viejo con cosas que se reconocen: ruedas, tirantes, un camión, una torre con su cañón, tambores. */
function fierros() {
  const m = new Monton(611), r = m.r, de = (L) => L[(r() * L.length) | 0], az = (a, b) => a + r() * (b - a);
  // [x, z, radio, alto, desde cuándo se va, cuándo termina]: el del fondo es el último
  const L = [[0.2, -2.9, 4, 2.9, 0.62, 0], [-4.7, -2.6, 2.6, 2, 0.8, 0.3], [4.8, -2.5, 2.5, 1.8, 0.92, 0.42], [-0.3, 1.4, 2.2, 1.4, 1, 0.62]];
  for (const [x, z, R, H, u, fin] of L) {
    m.pon(LOMA, { x, z, s: [R * 0.92, H * 0.72, R * 0.86], g: az(0, 6), c: 0x4a3d34, u, w: (u - fin) * 0.72, sombra: 0.4 });          // se hunde antes que las piezas: nunca queda pelada
    const n = Math.round(R * R * 4.4), dentro = Math.round(n * 0.3);
    for (let i = -dentro; i < n; i++) {                                                                                 // las de índice negativo están tapadas al principio y asoman cuando baja la loma
      const a = i * 2.4 + r(), q = i < 0 ? 0.75 * Math.sqrt(-i / dentro) : Math.sqrt((i + 0.5) / n), h = i < 0 ? 0.28 + r() * 0.3 : H * 0.72 * Math.sqrt(Math.max(0, 1 - q * q * 0.94)), px = x + Math.sin(a) * R * q, pz = z + Math.cos(a) * R * q * 0.94, cu = lerp(fin, u, i < 0 ? 0.05 + r() * 0.5 : clamp01(h / H * 0.75 + r() * 0.3)), que = r();
      const o = { x: px, y: Math.max(0, h - 0.28), z: pz, g: az(0, 6.3), rx: az(-0.7, 0.7), rz: az(-0.7, 0.7), u: cu, w: 0.05 };
      if (que < 0.36) m.pon(CAJA, { ...o, s: [az(0.7, 1.7), 0.07, az(0.6, 1.3)], c: de(r() < 0.6 ? HERRUMBRE : CHAPA) });                         // chapas
      else if (que < 0.6) m.pon(CAJA, { ...o, s: [az(0.4, 0.95), az(0.35, 0.75), az(0.4, 0.9)], c: de(r() < 0.72 ? HERRUMBRE : PINTADO) });       // bultos
      else if (que < 0.76) m.pon(CANO, { ...o, rx: az(0.7, 1.5), s: [0.17, az(1.4, 2.8), 0.17], c: de(r() < 0.6 ? HERRUMBRE : CHAPA) });          // caños
      else if (que < 0.88) m.pon(RUEDA, { ...o, rx: az(0.9, 1.9), s: az(0.8, 1.25), c: 0x1b1b1d });
      else m.pon(CANO, { ...o, rx: az(0, 1.5), s: [0.6, 0.88, 0.6], c: de([...PINTADO, ...HERRUMBRE]) });                                         // tambores
    }
  }
  // tirantes que asoman: dan la silueta de lejos
  for (const [x, z, g, inc, l, u] of [[0.4, -3, 0.5, 0.72, 5, 0.42], [1.4, -2, 2.4, 0.62, 4.4, 0.34], [-4.8, -2.8, 4, 0.7, 3.8, 0.6], [4.9, -2.4, 5.6, 0.6, 3.6, 0.68]]) for (const [a, b, d] of [[0.34, 0.07, 0.24], [0.34, 0.07, 0], [0.07, 0.3, 0]]) m.pon(CAJA, { x, y: 0.9 + d, z, g, rx: inc, s: [a, b, l], c: 0x83593f, u, w: 0.06 });
  // la cabina de un camión, volcada contra el montón
  { const c = { x: -6.4, z: 0.6, g: 0.5, u: 0.72, w: 0.08 }; m.pon(CAJA, { ...c, y: 0.35, s: [1.9, 1.05, 2.3], c: 0x54707c }); m.pon(CAJA, { ...c, y: 1.35, s: [1.75, 0.85, 1.35], c: 0x465f6a }); m.pon(CAJA, { ...c, y: 1.5, s: [1.8, 0.5, 1.1], c: 0x11161a }); for (const [a, b] of [[1, 0.7], [-1, 0.7], [1, -0.7], [-1, -0.7]]) m.pon(RUEDA, { ...c, x: c.x + Math.cos(c.g) * a + Math.sin(c.g) * b, z: c.z - Math.sin(c.g) * a + Math.cos(c.g) * b, rz: 0, g: c.g + Math.PI / 2, s: 0.95, c: 0x18181a }); }
  // la torre de un tanque viejo, con el cañón caído
  { const c = { x: 3.6, z: -5.9, u: 0.26, w: 0.08 }; m.pon(CANO, { ...c, s: [2.9, 0.5, 2.7], c: 0x57583f }); m.pon(CANO, { ...c, y: 0.45, s: [2.1, 0.55, 1.9], c: 0x5f6145 }); m.pon(CANO, { ...c, x: c.x + 1.5, z: c.z + 1.6, y: 0.25, g: 0.75, rx: 1.45, s: [0.24, 3.6, 0.24], c: 0x4a4b38 }); }
  // lo que queda tirado cuando no queda nada
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.4, q = 1.5 + 4.6 * Math.sqrt(i / 11); m.pon(CAJA, { x: Math.sin(a) * q, z: Math.cos(a) * q, g: a * 3, s: [az(0.3, 0.8), 0.06, az(0.2, 0.5)], c: de(HERRUMBRE), u: -1 }); }
  return m.geo();
}

/** Veta: racimos de cristales claros que salen de la costra de sal. Lo único celeste del campo. */
function veta() {
  const m = new Monton(823), r = m.r, az = (a, b) => a + r() * (b - a), C = [0x7fe6e0, 0x52c9d6, 0xb6f4ee, 0x8fdcf2];
  const L = [[0.3, -1.9, 1.3, 0.5], [-2.9, 0.2, 1.05, 0.74], [2.9, -0.1, 1, 0.84], [-1.2, 1.7, 0.72, 1], [1.5, 1.8, 0.6, 1], [-2.6, -3.4, 0.72, 0.36], [3, -3.3, 0.8, 0.28]];
  for (const [x, z, t, u] of L) {
    m.pon(LOMA, { x, z, s: [1.5 * t, 0.42 * t, 1.35 * t], g: az(0, 6), c: 0xc9c6bb, u, w: 0.3, sombra: 0.2 });
    const n = Math.round(6 + t * 6);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, q = Math.sqrt(i / n), h = lerp(2.9, 0.8, q) * t * az(0.8, 1.15), e = lerp(0.62, 0.34, q) * t * az(0.85, 1.15); m.pon(CRISTAL, { x: x + Math.sin(a) * q * 1.15 * t, z: z + Math.cos(a) * q * 1.15 * t, y: 0, hunde: 0.12, g: a, rx: q * az(0.45, 0.85), s: [e, h, e], c: C[(r() * 4) | 0], u: clamp01(u - (1 - q) * 0.22 + r() * 0.05), w: 0.06, sombra: 0.55 }); }
  }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 1 + 4.6 * Math.sqrt(i / 16); m.pon(CASCOTE, { x: Math.sin(a) * q, z: Math.cos(a) * q, g: a * 5, s: [az(0.25, 0.6), az(0.15, 0.3), az(0.25, 0.55)], c: i % 3 ? 0xb9b6ab : 0x7fb9b8, u: -1 }); }
  return m.geo();
}

/** Ruinas: lo que quedó de una casa grande de material. Paredes de bloques que se desarman de arriba para abajo, columnas y cascote. */
function ruinas() {
  const m = new Monton(977), r = m.r, az = (a, b) => a + r() * (b - a), GRIS = [0xb4aa98, 0xa59b8a, 0xc2b8a5, 0x968d7f], LADRILLO = [0x8f786b, 0x806a5e];
  const BL = 1.05, BH = 0.56;
  /** Pared de (x0,z0) a (x1,z1) con el borde de arriba comido; `huecos`: ventanas [desde, hasta, abajo, arriba] en metros. */
  const pared = (x0, z0, x1, z1, alto, u0, u1, huecos = [], semilla = 0) => {
    const l = Math.hypot(x1 - x0, z1 - z0), g = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(l / BL), nh = Math.ceil(alto(0.5) * 1.4 / BH);
    for (let j = 0; j < nh; j++) for (let i = 0; i < n; i++) {
      const t = (i + (j & 1 ? 0.5 : 0) + 0.25) / n; if (t > 1) continue; const y = j * BH, s = t * l; if (y + BH > alto(t) + Math.sin(i * 7.3 + j * 3.1 + semilla) * 0.5 || huecos.some(([a, b, c, d]) => s > a && s < b && y >= c - 0.2 && y < d)) continue;
      m.pon(CAJA, { x: lerp(x0, x1, t), y, z: lerp(z0, z1, t), g: g + az(-0.02, 0.02), s: [BL * 0.97, BH * 0.96, 0.52], c: r() < 0.16 ? LADRILLO[(r() * 2) | 0] : GRIS[(r() * 4) | 0], u: lerp(u1, u0, clamp01(y / 5)) - r() * 0.04, w: 0.05, sombra: 0.35 });
    }
  };
  pared(-5.4, -4.4, 4.6, -4.9, (t) => 5 - 2.4 * smooth(0.55, 0.9, t) - 1.2 * smooth(0.2, 0, t), 0.62, 0, [[1.6, 2.8, 1.1, 2.9], [4.3, 5.6, 1.1, 2.9], [7.2, 8.4, 1.1, 2.9]]);
  pared(-5.7, -4, -5.3, 3, (t) => 4.4 - 3.3 * t, 0.86, 0.28, [[2.2, 3.4, 1.1, 2.9]], 2);
  pared(4.8, -4.4, 5.2, 0.4, (t) => 2.5 - 1.6 * t, 0.9, 0.44, [], 5);
  // columnas: dos en pie, una partida y otra acostada
  for (const [x, z, h, u] of [[-2.4, -0.9, 3.9, 0.7], [1.1, -1.1, 3.2, 0.78], [3.4, 2.4, 1.3, 0.97]]) { m.pon(CAJA, { x, z, s: [1.15, 0.35, 1.15], c: 0xa59b8a, u: u - 0.3 }); const n = Math.round(h / 0.65); for (let i = 0; i < n; i++) m.pon(CANO, { x: x + az(-0.03, 0.03), y: 0.35 + i * 0.65, z: z + az(-0.03, 0.03), g: i, s: [0.72, 0.63, 0.72], c: GRIS[i % 4], u: lerp(u - 0.24, u, i / n), w: 0.05, sombra: 0.3 }); if (h > 3.5) m.pon(CAJA, { x, y: 0.35 + n * 0.65, z, s: [1.1, 0.32, 1.1], c: 0xc2b8a5, u: u + 0.02, w: 0.04 }); }
  for (let i = 0; i < 5; i++) m.pon(CANO, { x: 5.4 - i * 0.15, z: 1.3 + i * 0.68, y: 0, g: -1.35, rz: 1.57, s: [0.72, 0.6, 0.72], c: GRIS[i % 4], u: 1 - i * 0.04, w: 0.04 });
  // cascote apilado, con hierros a la vista
  for (const [x, z, R, H, u, fin] of [[-3.4, -2.6, 1.7, 1.1, 0.56, 0.08], [2.6, -3, 2.1, 1.4, 0.66, 0.02], [0.1, 1.2, 1.6, 0.8, 0.98, 0.6], [-5, 4.4, 1.2, 0.7, 0.92, 0.5]]) {
    m.pon(LOMA, { x, z, s: [R * 0.95, H * 0.75, R * 0.9], c: 0x8f8678, u, w: (u - fin) * 0.75, sombra: 0.4 }); const n = Math.round(R * R * 7);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = Math.sqrt((i + 0.5) / n), h = H * 0.75 * Math.sqrt(Math.max(0, 1 - q * q * 0.95)), t = az(0.35, 0.85); m.pon(r() < 0.5 ? CAJA : CASCOTE, { x: x + Math.sin(a) * R * q, y: Math.max(0, h - 0.2), z: z + Math.cos(a) * R * q, g: a, rx: az(-0.6, 0.6), rz: az(-0.6, 0.6), s: [t, t * 0.6, t * 0.8], c: r() < 0.22 ? LADRILLO[(r() * 2) | 0] : GRIS[(r() * 4) | 0], u: lerp(fin, u, clamp01(h / H + r() * 0.3)), w: 0.05 }); }
    for (let i = 0; i < 4; i++) m.pon(CANO, { x: x + az(-0.5, 0.5), z: z + az(-0.5, 0.5), y: H * 0.45, g: az(0, 6), rx: az(0.2, 0.8), s: [0.07, az(1, 1.7), 0.07], c: 0x6a4732, u: lerp(fin, u, 0.7), w: 0.05 });
  }
  // los cimientos no se van
  for (const [x, z, l, g] of [[-0.4, -4.65, 10.4, 0.05], [-5.5, -0.6, 7.2, 1.51], [5, -2, 5, 1.49]]) m.pon(CAJA, { x, z, g, s: [l, 0.16, 0.7], c: 0x8a8274, u: -1, sombra: 0 });
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + 1, q = 1 + 5 * Math.sqrt(i / 14), t = az(0.25, 0.55); m.pon(CASCOTE, { x: Math.sin(a) * q, z: Math.cos(a) * q, g: a * 5, s: [t, t * 0.5, t], c: i % 4 ? 0xa59b8a : 0x7b5a4b, u: -1 }); }
  return m.geo();
}

/** Achica cada pieza hasta su pie según cuánto queda. Va igual en el dibujo y en la sombra. */
const GASTA = `
{ float q = clamp( ( aQueda - aU.x + aU.y ) / aU.y, 0., 1. ); transformed = aPie + ( transformed - aPie ) * vec3( sqrt( q ), q, sqrt( q ) ); }`;
const PIDE = 'attribute vec3 aPie; attribute vec2 aU; attribute float aQueda;\n';

function material(U, clase) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide }); m.defines = { [clase]: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${PIDE}varying vec3 vQ; varying float vDestello; ${NUBES}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${GASTA}\nvQ = ( instanceMatrix * vec4( position, 1. ) ).xyz; vNube = nube( instanceMatrix[ 3 ].xz ); vDestello = pow( .5 + .5 * sin( uT * 1.3 + aPie.x * 2.1 + aPie.z * 3.7 ), 6. );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying float vNube, vDestello; uniform sampler2D tDetalle; float claro = 0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 g = vec2( vQ.x + vQ.y * .6, vQ.z - vQ.y * .7 ); float a = texture2D( tDetalle, g / 4.6 ).g, b = texture2D( tDetalle, g.yx / 15. ).g;
#ifdef VETA
  claro = step( diffuseColor.r * 1.12, diffuseColor.b ); diffuseColor.rgb *= mix( .55 + a * .9, .86 + a * .28, claro );
#else
  diffuseColor.rgb *= .42 + a * .8 + ( b - .5 ) * .7;
#endif
}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.directDiffuse *= vNube;
#ifdef VETA
totalEmissiveRadiance += diffuseColor.rgb * claro * ( .3 + vDestello * .5 );
#endif`);
  };
  m.customProgramCacheKey = () => 'rts-campo-' + clase; return m;
}
function sombra() {
  const m = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PIDE).replace('#include <begin_vertex>', '#include <begin_vertex>' + GASTA); }; m.customProgramCacheKey = () => 'rts-campo-sombra'; return m;
}
/** El manto: deja ver los surcos de abajo, y se cierra donde la tierra quedó más suelta. */
function manto(U) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.74, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aForma; varying vec3 vQ, vL; ${NUBES}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = vec3( position.x * aForma.x - aForma.y * .5, position.z * aForma.y, aForma.z ); vQ = ( instanceMatrix * vec4( position, 1. ) ).xyz; vNube = nube( instanceMatrix[ 3 ].xz );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vL; varying float vNube; uniform sampler2D tDetalle;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif ( length( vL.xy ) > vL.z ) discard;\n{ float a = texture2D( tDetalle, vQ.xz / 5.3 ).g, b = texture2D( tDetalle, vQ.zx / 1.7 ).g; diffuseColor.rgb *= .55 + a * .5 + b * .4; diffuseColor.a *= smoothstep( .1, .75, a * .5 + b * .5 + .22 ); }').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube;');
  };
  m.customProgramCacheKey = () => 'rts-campo-manto'; return m;
}
const gris = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; };

export class Campos {
  /** `modelos`: las mallas de los edificios, para que lo cosechado de cada Huerta tenga su forma. Sin ellas va parejo. */
  constructor(motor, P, mapa, { modelos = null } = {}) {
    this.modelos = modelos; this.motor = motor; this.P = P; this.mapa = mapa; const g = (this.grupo = new THREE.Group()); g.name = 'campos'; motor.escena.add(g);
    // las texturas las hace el Terreno; si no hay (una vidriera), sirve un gris parejo
    const U = { uT: motor.U.uT ?? { value: 0 }, tDetalle: motor.U.tDetalle ?? { value: gris() }, tNubes: motor.U.tNubes ?? { value: gris() } }, C = P?.campos?.length ? P.campos : mapa.campos ?? [];
    // sólo los del mapa: los que agregan las Huertas no son de acá, y los índices no cambian nunca
    this.lista = (mapa.campos ?? []).map((c, j) => { const b = mapa.bases[c.x < 0 ? 0 : 1], q = C[j] ?? c; return { j, c: q, max: q.max ?? c.q, x: c.x, z: c.z, y: mapa.alto(c.x, c.z), r: c.r, clase: c.clase, giro: Math.atan2(b.x - c.x, b.z - c.z), f: 1, ve: false }; });
    this.clases = [];
    const L = this.lista.filter((c) => c.clase === 'trigal'); if (L.length) this._trigales(L, U);
    for (const [clase, forma, R] of [['fierros', fierros, 8], ['veta', veta, 6.5], ['ruinas', ruinas, 7]]) { const L = this.lista.filter((c) => c.clase === clase); if (L.length) this._montones(clase, forma(), R, L, U); }
    const caja = new THREE.BoxGeometry(1, 1, 1); caja.translate(0.5, 0.5, 0); caja.setAttribute('aForma', new THREE.InstancedBufferAttribute(new Float32Array(HUERTAS * 3), 3).setUsage(THREE.DynamicDrawUsage)); const M = (this.manto = new THREE.InstancedMesh(caja, manto(U), HUERTAS)); M.name = 'campo-huertas'; M.count = 0; M.visible = M.frustumCulled = M.matrixAutoUpdate = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.setColorAt(0, TIERRA); g.add(M); this.pisos = new Map(); this.claveH = null;
  }

  /** Cómo está apoyada una Huerta: la misma cuenta que hace vista/edificios.js, que la acuesta sobre la pendiente. */
  _piso(c) {
    let p = this.pisos.get(c.huerta); if (p && p.x === c.x && p.z === c.z) return p; const H = this.mapa.alto, m = (LADO.huerta * CELDA) / 2, d = m * 0.7, { x, z } = c, y = H(x, z), sx = (H(x + d, z) - H(x - d, z)) / (2 * d), sz = (H(x, z + d) - H(x, z - d)) / (2 * d); let e = 0;
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) e = Math.max(e, H(x + a * d, z + b * d) - y - sx * a * d - sz * b * d); p = { x, z, y: y + e * 0.5 + 0.02, q: new THREE.Quaternion().setFromEuler(EU.set(-Math.atan(sz), 0, Math.atan(sx))), l: 2 * (m - BORDE), a: medida(this.modelos, this.P.bandos?.[this.P.bando[c.huerta]]?.fac) }; this.pisos.set(c.huerta, p); return p;
  }
  /** Lo cosechado de cada Huerta que se ve, en cuarenta escalones. */
  _huertas(ve) {
    const C = this.P?.campos ?? [], M = this.manto; let clave = 0, n = 0; const V = [];
    for (let j = this.lista.length; j < C.length && n < HUERTAS; j++) { const c = C[j]; if (!(c.huerta >= 0) || this.P.tipo[c.huerta] !== T.huerta || c.k !== 'c') continue; const k = c.seca ? 41 : Math.floor(40 * (1 - c.q / c.max) + 1e-6); if (k < 1 || !ve(c.x, c.z, 12)) continue; clave = (Math.imul(clave, 1009) + c.huerta * 64 + k) | 0; V.push([c, k]); n++; }
    if (clave === this.claveH) return; this.claveH = clave;
    V.forEach(([c, k], i) => { const p = this._piso(c), [h, ax, az, R] = p.a, w = (p.l * Math.min(k, 40)) / 40, x0 = -p.l / 2; M4.makeRotationFromQuaternion(p.q).setPosition(p.x, p.y, p.z).multiply(CIZALLA.set(w, 0, 0, x0, ax * w, h + HONDO, az * p.l, ax * x0 - HONDO, 0, 0, p.l, 0, 0, 0, 0, 1)).toArray(M.instanceMatrix.array, i * 16); M.geometry.attributes.aForma.setXYZ(i, w, p.l, R); M.setColorAt(i, k > 40 ? RASTROJO : TIERRA); });
    M.count = n; M.visible = n > 0; if (n) M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = M.geometry.attributes.aForma.needsUpdate = true;
  }

  _trigales(L, U) {
    const rico = this.motor.nivel !== 'baja', N = makeNoise(415), r = N.rnd; let n = 0;
    for (const c of L) {
      const M = [], s = Math.sin(c.giro), q = Math.cos(c.giro), R = c.r - 0.75, paso = rico ? PASO : PASO * 1.22;
      for (let u = -R; u <= R; u += paso) for (let v = -R; v <= R; v += paso) { const x = c.x + u + (r() - 0.5) * 0.7, z = c.z + v + (r() - 0.5) * 0.7; if (enTrigal(c, x, z) > R) continue; const e = 0.98 + r() * 0.2; M.push({ x, z, g: r() * 6.283, s: e * (paso / PASO) * 0.96, sy: e * (1.02 + r() * 0.2), t: (x - c.x) * s + (z - c.z) * q + N.n2(x * 0.4, z * 0.4) * 1.1, c: CO.setHSL(0.106 + r() * 0.02, 0.74, 0.5 + r() * 0.09).toArray() }); }
      // las que miran a la base se siegan primero: van al final, y dibujar es cortar la lista
      M.sort((a, b) => a.t - b.t); c.mat = new Float32Array(M.length * 16); c.col = new Float32Array(M.length * 3); c.n = M.length; n += M.length;
      M.forEach((e, i) => { M4.compose(P3.set(e.x, this.mapa.alto(e.x, e.z) - 0.06, e.z), Q4.setFromEuler(EU.set(0, e.g, 0)), S3.set(e.s, e.sy, e.s)).toArray(c.mat, i * 16); c.col.set(e.c, i * 3); });
    }
    const m = new THREE.InstancedMesh(trigo(5), materialPlantas({ uT: U.uT, tNubes: U.tNubes }), n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this._suma(m, 'trigal', L, (c) => Math.ceil(c.f * c.n));
    this.clases.at(-1).llena = (V) => { let k = 0; for (const c of V) { const e = Math.ceil(c.f * c.n); m.instanceMatrix.array.set(c.mat.subarray(0, e * 16), k * 16); m.instanceColor.array.set(c.col.subarray(0, e * 3), k * 3); k += e; } m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, k * 3); m.instanceColor.needsUpdate = true; return k; };
  }

  _montones(clase, geo, R, L, U) {
    const queda = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aQueda', queda);
    const m = new THREE.InstancedMesh(geo, material(U, clase.toUpperCase()), L.length); m.customDepthMaterial = this._sombra ??= sombra();
    for (const c of L) { const s = c.r / R; c.mat = M4.compose(P3.set(c.x, c.y - 0.04, c.z), Q4.setFromEuler(EU.set(0, c.giro, 0)), S3.set(s, lerp(s, 1, 0.4), s)).toArray(new Float32Array(16)); }
    this._suma(m, clase, L, (c) => Math.ceil(c.f * 500));
    this.clases.at(-1).llena = (V) => { V.forEach((c, i) => { m.instanceMatrix.array.set(c.mat, i * 16); queda.array[i] = c.f; }); queda.needsUpdate = true; return V.length; };
  }
  /** `escalon`: el número que, si no cambió, hace que no haya nada que rehacer. */
  _suma(m, clase, L, escalon) { m.name = 'campo-' + clase; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.grupo.add(m); this.clases.push({ m, L, escalon, clave: null, V: [] }); }

  /** Una vez por cuadro, después de mover la cámara. Sólo toca memoria cuando algo entra en la pantalla, sale o baja un escalón. */
  actualiza() {
    const q = this.motor.esquinas(); let cx = 0, cz = 0; for (const p of q) { cx += p.x / 4; cz += p.z / 4; }
    const ve = (x, z, M) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], nx = b.z - a.z, nz = a.x - b.x, l = Math.hypot(nx, nz) || 1, s = nx * (cx - a.x) + nz * (cz - a.z) < 0 ? -1 : 1; if (((x - a.x) * nx + (z - a.z) * nz) * s <= -M * l) return false; } return true; };
    for (const c of this.lista) { c.f = clamp01(c.c.q / c.max); c.ve = ve(c.x, c.z, c.r + 12); }              // el margen, por las sombras que entran de afuera
    this._huertas(ve);
    for (const k of this.clases) {
      let clave = 0; for (const c of k.L) clave = (Math.imul(clave, 1009) + (c.ve ? 1 + k.escalon(c) : 0)) | 0; if (clave === k.clave) continue; k.clave = clave;
      k.V.length = 0; for (const c of k.L) if (c.ve) k.V.push(c); const n = k.V.length ? k.llena(k.V) : 0; k.m.count = n; k.m.visible = n > 0;
      if (n) { const M = k.m.instanceMatrix; M.clearUpdateRanges(); M.addUpdateRange(0, n * 16); M.needsUpdate = true; }
    }
  }

  suelta() { this.motor.escena.remove(this.grupo); for (const { m } of this.clases) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); m.dispose(); } this._sombra?.dispose(); this.manto.geometry.dispose(); this.manto.material.dispose(); this.manto.dispose(); this.clases.length = 0; this.lista.length = 0; }
}
