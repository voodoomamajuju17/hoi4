import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat4 } from '../kit.js';

/** Piezas repetidas de las ciudades: ventanas, vidrieras, faroles y autos. Se arman una vez y se copian; afuera del muro es −z. */
const G = new Map();
export const una = (k, f) => { let g = G.get(k); if (!g) G.set(k, (g = f())); return g; };
const pelada = (g) => { g.deleteAttribute('uv'); return g; };
/** Une cajas [ancho, alto, fondo, x, y, z, rx, ry, rz], dadas por su centro. */
export const bloques = (L) => mergeGeometries(L.map(([w, h, d, x, y, z, rx = 0, ry = 0, rz = 0]) => pelada(new THREE.BoxGeometry(w, h, d)).applyMatrix4(mat4(x, y, z, rx, ry, rz))));
/** Como `bloques`, sin la cara que da a la pared: para lo que va pegado a una fachada. */
const sinDorso = (L) => mergeGeometries(L.map(([w, h, d, x, y, z, rx = 0, ry = 0, rz = 0]) => { const g = pelada(new THREE.BoxGeometry(w, h, d)), q = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const A = g.attributes[k].array; q.setAttribute(k, new THREE.BufferAttribute(Float32Array.from([...A.slice(0, 48), ...A.slice(60)]), 3)); } const I = [...g.index.array]; q.setIndex([...I.slice(0, 24), ...I.slice(30).map((i) => i - 4)]); return q.applyMatrix4(mat4(x, y, z, rx, ry, rz)); }));
export const junta = (L) => mergeGeometries(L.map((g) => { const q = g.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q.index ? q.toNonIndexed() : q; }));
/** Vidrio plano que mira a −z. */
const pano = (w, h, y = 0, z = -0.015, x = 0) => pelada(new THREE.PlaneGeometry(w, h)).applyMatrix4(mat4(x, y + h / 2, z, 0, Math.PI, 0));
const extr = (P, e, agujeros = []) => { const s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))); for (const a of agujeros) s.holes.push(new THREE.Path(a.map(([x, y]) => new THREE.Vector2(x, y)))); return pelada(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 8 })); };
const arcoP = (w, h, n = 9) => { const r = w / 2, P = [[-r, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; P.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); } P.push([r, 0]); return P; };
const cil = (r0, r1, h, x, y, z, n = 8, rx = 0, rz = 0) => pelada(new THREE.CylinderGeometry(r1, r0, h, n)).applyMatrix4(mat4(x, y, z, rx, 0, rz));

/**
 * Ventanas y puertas: devuelven [[material, geometría, capa]…]. El origen es el centro del umbral; `w` y `h` son el hueco.
 * `L` = se ve siempre; `c` = solo de cerca.
 */
const marcoFino = (w, h, b = 0.09, f = 0.1) => [[b, h, f, -w / 2, h / 2, -f / 2], [b, h, f, w / 2, h / 2, -f / 2], [w + b, b, f, 0, h - b / 2, -f / 2], [w + b, b, f, 0, b / 2, -f / 2]];
export const VANOS = {
  guillotina: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h), [w, 0.07, 0.08, 0, h * 0.5, -0.04]]), 'L'], ['corn', bloques([[w + 0.34, 0.13, 0.24, 0, -0.06, -0.1], [w + 0.34, 0.22, 0.13, 0, h + 0.1, -0.06]]), 'L'], ['marc', sinDorso([[0.04, h, 0.05, 0, h / 2, -0.03]]), 'c']],
  frances: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h), [0.09, h, 0.08, 0, h / 2, -0.04]]), 'L'], ['corn', bloques([[w + 0.5, 0.16, 0.5, 0, -0.08, -0.24], [w + 0.4, 0.14, 0.2, 0, h + 0.2, -0.09], [0.16, h + 0.1, 0.1, -w / 2 - 0.14, h / 2, -0.05], [0.16, h + 0.1, 0.1, w / 2 + 0.14, h / 2, -0.05]]), 'L'],
    ['reja', bloques([[w + 0.44, 0.05, 0.05, 0, 0.95, -0.45], [w + 0.44, 0.04, 0.04, 0, 0.1, -0.45], [0.04, 0.9, 0.44, -w / 2 - 0.2, 0.5, -0.24], [0.04, 0.9, 0.44, w / 2 + 0.2, 0.5, -0.24]]), 'L'], ['reja', bloques([...Array(Math.round((w + 0.3) / 0.16))].map((_, i, a) => [0.025, 0.85, 0.025, -(w + 0.34) / 2 + ((i + 0.5) * (w + 0.34)) / a.length, 0.52, -0.45])), 'c'], ['marc', sinDorso([0.33, 0.66].map((k) => [w, 0.045, 0.05, 0, h * k, -0.03])), 'c']],
  postigo: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h, 0.08, 0.08), [0.06, h, 0.07, 0, h / 2, -0.035]]), 'L'], ['post', bloques([[w * 0.5, h + 0.05, 0.05, -w * 0.78, h / 2, -0.06, 0, 0.12], [w * 0.5, h + 0.05, 0.05, w * 0.78, h / 2, -0.06, 0, -0.12]]), 'L'], ['corn', bloques([[w + 0.3, 0.1, 0.22, 0, -0.05, -0.1]]), 'L'], ['post', bloques([-1, 1].flatMap((s) => [...Array(7)].map((_, i) => [w * 0.42, 0.03, 0.05, s * w * 0.78, (h * (i + 0.7)) / 7.4, -0.1, 0.5]))), 'c']],
  arco: (w, h) => [['vid', extr(arcoP(w, h), 0.004).applyMatrix4(mat4(0, 0, -0.012, 0, Math.PI, 0)), 'L'], ['corn', extr(arcoP(w + 0.44, h + 0.22), 0.13, [arcoP(w, h).reverse()]).translate(0, 0, -0.13), 'L'], ['corn', bloques([[w + 0.6, 0.14, 0.24, 0, -0.07, -0.1], [0.24, 0.36, 0.2, 0, h + 0.1, -0.1]]), 'L'], ['marc', sinDorso([[0.06, h, 0.06, 0, h / 2, -0.03], [w, 0.06, 0.06, 0, h - w / 2, -0.03]]), 'c']],
  moderno: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h, 0.06, 0.07), [0.05, h, 0.06, w * 0.18, h / 2, -0.03]]), 'L']],
  cortina: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([[0.07, h, 0.12, -w / 2, h / 2, -0.06], [0.07, h, 0.12, w / 2, h / 2, -0.06], [w, 0.24, 0.07, 0, 0.12, -0.035]]), 'L'], ['marc', sinDorso([[0.035, h, 0.05, 0, h / 2, -0.025], [w, 0.035, 0.05, 0, h * 0.62, -0.025]]), 'c']],
  losa: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h, 0.07, 0.07), [0.06, h, 0.06, -w * 0.14, h / 2, -0.03]]), 'L'], ['zoc', bloques([[w + 0.2, 0.08, 0.16, 0, -0.04, -0.08]]), 'L']],
  logia: (w, h) => [['somb', pano(w + 0.7, h + 0.3), 'L'], ['vid', pano(w * 0.55, h * 0.95, 0, -0.03, -w * 0.2), 'L'], ['m3', bloques([[w + 0.86, 0.95, 0.1, 0, 0.36, -0.95], [0.1, h + 0.5, 0.95, -w / 2 - 0.42, h / 2, -0.48], [0.1, h + 0.5, 0.95, w / 2 + 0.42, h / 2, -0.48], [w + 0.94, 0.12, 1, 0, -0.14, -0.5]]), 'L'], ['marc', sinDorso([[w + 0.86, 0.06, 0.06, 0, 0.95, -0.95]]), 'c']],
  celosia: (w, h) => [['vidC', pano(w, h), 'L'], ['made', bloques([...marcoFino(w, h, 0.12, 0.13), [w, 0.08, 0.09, 0, h * 0.72, -0.045]]), 'L'], ['made', bloques([...[...Array(6)].map((_, i) => [0.035, h * 0.72, 0.05, -w / 2 + ((i + 0.5) * w) / 6, h * 0.36, -0.03]), ...[0.18, 0.36, 0.54].map((k) => [w, 0.035, 0.05, 0, h * k, -0.03])]), 'c']],
  inca: (w, h) => { const t = [[-w / 2, 0], [-w * 0.38, h], [w * 0.38, h], [w / 2, 0]], f = [[-w / 2 - 0.2, -0.1], [-w * 0.38 - 0.2, h + 0.02], [w * 0.38 + 0.2, h + 0.02], [w / 2 + 0.2, -0.1]]; return [['vid', extr(t, 0.004).applyMatrix4(mat4(0, 0, -0.012, 0, Math.PI, 0)), 'L'], ['made', extr(f, 0.1, [[...t].reverse()]).translate(0, 0, -0.1), 'L'], ['zoc', bloques([[w * 0.76 + 0.7, 0.3, 0.22, 0, h + 0.16, -0.08]]), 'L']]; },
  chico: (w, h) => [['vid', pano(w, h), 'L'], ['marc', sinDorso([...marcoFino(w, h, 0.07, 0.07), [0.05, h, 0.06, 0, h / 2, -0.03]]), 'L'], ['reja', bloques([...Array(6)].map((_, i) => [0.03, h, 0.03, -w / 2 + ((i + 0.5) * w) / 6, h / 2, -0.09])), 'c']],
  puerta: (w, h) => [['puer', bloques([[w * 0.485, h - 0.05, 0.08, -w * 0.25, h / 2, -0.04], [w * 0.485, h - 0.05, 0.08, w * 0.25, h / 2, -0.04]]), 'L'], ['corn', bloques([[0.2, h + 0.1, 0.18, -w / 2 - 0.1, h / 2, -0.08], [0.2, h + 0.1, 0.18, w / 2 + 0.1, h / 2, -0.08], [w + 0.56, 0.26, 0.24, 0, h + 0.13, -0.1]]), 'L'], ['zoc', bloques([[w + 0.4, 0.16, 0.5, 0, 0.0, -0.25]]), 'L'], ['marc', sinDorso([-1, 1].flatMap((s) => [0.28, 0.68].map((k) => [w * 0.34, h * 0.28, 0.04, s * w * 0.25, h * k, -0.09]))), 'c']],
  vidriera: (w, h) => [['vidT', pano(w, h - 0.5, 0.5), 'L'], ['zoc', bloques([[w, 0.5, 0.12, 0, 0.25, -0.06]]), 'L'], ['made', bloques([[0.1, h, 0.14, -w / 2, h / 2, -0.07], [0.1, h, 0.14, w / 2, h / 2, -0.07], [w, 0.1, 0.14, 0, h, -0.07], [0.07, h - 0.5, 0.1, w * 0.16, h / 2 + 0.25, -0.05]]), 'L']],
  persiana: (w, h) => [['corr', bloques([[w, h, 0.06, 0, h / 2, -0.03]]), 'L'], ['marc', sinDorso([[0.1, h, 0.14, -w / 2, h / 2, -0.07], [0.1, h, 0.14, w / 2, h / 2, -0.07], [w + 0.1, 0.34, 0.3, 0, h, -0.14]]), 'L']],
};
export const vano = (t, w, h) => una(`${t},${w.toFixed(2)},${h.toFixed(2)}`, () => VANOS[t](w, h));

/** Toldo inclinado de vidriera: paño y volado. */
export const toldo = (w) => una('toldo' + w.toFixed(1), () => bloques([[w, 0.05, 1.35, 0, -0.28, -0.62, -0.42], [w, 0.24, 0.03, 0, -0.65, -1.23]]));

/* -------------------------------------------------------------- techos */

/**
 * Techo por anillos: `P` = [[salida, altura, alza de las esquinas]…] desde el borde del muro. Sirve para mansardas, cuatro aguas y pagodas.
 * Salida negativa = hacia adentro. El último anillo se tapa.
 */
export function techoAnillos(w, d, P) {
  const pos = [], idx = [], n = 16, an = (o) => Math.max(0.02, w / 2 + o), al = (o) => Math.max(0.02, d / 2 + o);
  // cada cara lleva sus propios vértices para que las aristas queden vivas
  for (let k = 1; k < P.length; k++) for (let c = 0; c < 4; c++) {
    const m = 4, q = [];
    for (const [o, y, e = 0] of [P[k - 1], P[k]]) for (let i = 0; i <= m; i++) {
      const t = (i / m) * 2 - 1, a = an(o), b = al(o), s = [[t * a, -b], [a, t * b], [-t * a, b], [-a, -t * b]][c]; q.push([s[0], y + e * Math.abs(t) ** 3, s[1]]);
    }
    const b0 = pos.length / 3; for (const v of q) pos.push(...v);
    for (let i = 0; i < m; i++) { const a = b0 + i, b = a + 1, f = a + m + 1, g = f + 1; idx.push(a, f, b, b, f, g); }
  }
  const [o, y, e = 0] = P[P.length - 1], a = an(o), b = al(o), t0 = pos.length / 3; for (const [x, z] of [[-a, -b], [a, -b], [a, b], [-a, b]]) pos.push(x, y + e, z); idx.push(t0, t0 + 2, t0 + 1, t0, t0 + 3, t0 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------------------------------------------------------- mobiliario */

export const FAROLES = {
  gas: () => [['reja', junta([cil(0.16, 0.12, 0.5, 0, 0.25, 0, 10), cil(0.06, 0.045, 3.1, 0, 1.9, 0, 8), cil(0.09, 0.09, 0.08, 0, 3.1, 0, 8), cil(0.13, 0.2, 0.08, 0, 3.5, 0, 6), cil(0.24, 0.03, 0.26, 0, 4.12, 0, 6), cil(0.025, 0.025, 0.7, 0, 3.15, 0, 5, 0, Math.PI / 2)])], ['luzF', junta([cil(0.13, 0.19, 0.46, 0, 3.77, 0, 6)])]],
  doble: () => [['reja', junta([cil(0.22, 0.14, 0.7, 0, 0.35, 0, 10), cil(0.08, 0.06, 4, 0, 2.5, 0, 8), cil(0.03, 0.03, 1.5, 0, 4.3, 0, 6, 0, Math.PI / 2), cil(0.05, 0.02, 0.5, 0, 4.7, 0, 6)])], ['luzF', junta([-0.75, 0.75].map((x) => pelada(new THREE.SphereGeometry(0.2, 12, 8)).translate(x, 4.45, 0)))]],
  led: () => [['chap', junta([bloques([[0.16, 6.2, 0.16, 0, 3.1, 0], [0.12, 0.1, 1.7, 0, 6.15, -0.75]])])], ['luzF', bloques([[0.14, 0.04, 1.1, 0, 6.08, -0.95]])]],
  papel: () => [['made', bloques([[0.14, 3.4, 0.14, 0, 1.7, 0], [0.1, 0.1, 1.5, 0, 3.3, 0]])], ['luzR', junta([-0.55, 0.55].map((z) => pelada(new THREE.SphereGeometry(0.26, 12, 8)).applyMatrix4(mat4(0, 2.8, z, 0, 0, 0, 1, 1.25, 1))))], ['reja', junta([-0.55, 0.55].flatMap((z) => [cil(0.12, 0.12, 0.06, 0, 3.13, z, 8), cil(0.12, 0.12, 0.06, 0, 2.47, z, 8)]))]],
  piedra: () => [['zoc', junta([bloques([[0.9, 0.22, 0.9, 0, 0.11, 0], [0.26, 1.1, 0.26, 0, 0.75, 0], [0.7, 0.16, 0.7, 0, 1.36, 0], [0.12, 0.5, 0.12, -0.2, 1.68, -0.2], [0.12, 0.5, 0.12, 0.2, 1.68, -0.2], [0.12, 0.5, 0.12, -0.2, 1.68, 0.2], [0.12, 0.5, 0.12, 0.2, 1.68, 0.2]]), techoAnillos(0.6, 0.6, [[0.22, 1.92, 0.1], [-0.05, 2.12], [-0.28, 2.3]])])], ['luzF', bloques([[0.3, 0.38, 0.3, 0, 1.66, 0]])]],
  antorcha: () => [['zoc', junta([cil(0.34, 0.26, 0.3, 0, 0.15, 0, 10)])], ['made', junta([cil(0.07, 0.09, 2.2, 0, 1.2, 0, 7)])], ['bron', junta([cil(0.12, 0.28, 0.26, 0, 2.4, 0, 10)])], ['fueg', junta([cil(0.17, 0.02, 0.6, 0, 2.8, 0, 6), cil(0.1, 0.01, 0.42, 0.08, 2.74, 0.06, 5)])]],
};
export const farol = (t) => una('farol' + t, FAROLES[t]);

/** Perfiles de los autos (mirando a −x, en metros): carrocería, vidrios, ancho, radio y ejes de las ruedas. */
const PERFIL = {
  auto: { c: [[-2.1, 0.32], [-2.15, 0.62], [-1.95, 0.82], [-1.05, 0.92], [-0.42, 1.38], [0.85, 1.4], [1.5, 0.98], [2.05, 0.92], [2.12, 0.6], [2.05, 0.32]], v: [[-0.93, 0.93], [-0.38, 1.32], [0.8, 1.34], [1.36, 0.96]], w: 1.76, r: 0.33, e: [-1.35, 1.3] },
  taxi: { c: [[-2.2, 0.34], [-2.2, 0.86], [-1.1, 1.0], [-0.75, 1.66], [1.45, 1.7], [1.95, 1.02], [2.2, 0.96], [2.2, 0.34]], v: [[-0.98, 1.02], [-0.7, 1.58], [1.4, 1.62], [1.82, 1.04]], w: 1.78, r: 0.35, e: [-1.4, 1.35] },
  combi: { c: [[-2.35, 0.36], [-2.42, 1.0], [-2.1, 1.9], [-1.9, 2.02], [2.3, 2.02], [2.4, 1.8], [2.4, 0.36]], v: [[-2.28, 1.12], [-2.02, 1.82], [2.1, 1.82], [2.1, 1.12]], w: 1.9, r: 0.35, e: [-1.55, 1.5] },
  colectivo: { c: [[-5.2, 0.4], [-5.3, 1.1], [-5.1, 2.85], [-4.9, 3.0], [5.1, 3.0], [5.25, 2.8], [5.25, 0.4]], v: [[-5.18, 1.25], [-5.0, 2.6], [5.0, 2.6], [5.0, 1.25]], w: 2.5, r: 0.5, e: [-3.2, 3.1] },
  dospisos: { c: [[-5.0, 0.4], [-5.1, 1.1], [-5.05, 4.2], [-4.85, 4.4], [4.9, 4.4], [5.05, 4.2], [5.05, 0.4]], v: [[-5.0, 1.25], [-4.98, 2.3], [4.8, 2.3], [4.8, 1.25]], v2: [[-4.98, 2.95], [-4.94, 3.95], [4.8, 3.95], [4.8, 2.95]], w: 2.5, r: 0.5, e: [-3.1, 3.0] },
  tranvia: { c: [[-7.4, 0.3], [-7.8, 1.2], [-7.3, 3.1], [7.3, 3.1], [7.8, 1.2], [7.4, 0.3]], v: [[-7.55, 1.3], [-7.2, 2.6], [7.2, 2.6], [7.55, 1.3]], w: 2.5, r: 0.36, e: [-5, -3.6, 3.6, 5] },
  tuk: { c: [[-1.35, 0.3], [-1.35, 0.85], [-0.8, 0.95], [-0.8, 0.5], [0.2, 0.5], [0.3, 0.9], [1.3, 0.9], [1.35, 0.3]], techo: [2.3, 1.75], v: [[-0.82, 0.96], [-0.62, 1.7], [-0.56, 1.7], [-0.76, 0.96]], w: 1.3, r: 0.25, e: [-0.95, 0.9] },
  carro: { c: [[-1.3, 0.8], [-1.35, 1.35], [1.35, 1.35], [1.3, 0.8]], v: null, w: 1.5, r: 0.55, e: [0.1] },
};
/** [[material, geometría]…] del coche; `chapa` es el material de la carrocería. Mira a −x. */
export const coche = (tipo, chapa, quemado = false) => una(`coche${tipo}${chapa}${quemado}`, () => {
  const P = PERFIL[tipo], sec = (q, w, z) => { const s = new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y))); return pelada(new THREE.ExtrudeGeometry(s, { depth: w - 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 2 })).translate(0, 0, z - w / 2 + 0.06); };
  const x0 = Math.min(...P.c.map((p) => p[0])), x1 = Math.max(...P.c.map((p) => p[0])), H = Math.max(...P.c.map((p) => p[1])), W = P.w, r = [];
  r.push([quemado ? 'rust' : chapa, junta([sec(P.c, W, 0), ...(P.techo ? [bloques([[P.techo[0], 0.06, W, 0.15, P.techo[1], 0], ...[-1, 1].flatMap((s) => [[0.05, 0.9, 0.05, 1.2, 1.3, s * (W / 2 - 0.05)], [0.05, 0.9, 0.05, 0.15, 1.3, s * (W / 2 - 0.05)]])])] : [])])]);
  const vs = [P.v, P.v2].filter(Boolean); if (vs.length) r.push([quemado ? 'black' : 'vid', junta(vs.flatMap((v) => { const c = v.reduce((a, p) => [a[0] + p[0] / v.length, a[1] + p[1] / v.length], [0, 0]); return [sec(v.map(([x, y]) => [c[0] + (x - c[0]) * 1.0, c[1] + (y - c[1]) * 0.94]), W + 0.03, 0), sec(v.map(([x, y]) => [x + (x < c[0] ? -0.035 : 0.035), y]), W * 0.86, 0)]; }))]);
  r.push(['black', junta([...P.e.flatMap((e) => [-1, 1].map((s) => cil(P.r, P.r, 0.24, e, P.r, s * (W / 2 - 0.1), 14, Math.PI / 2))), bloques([[x1 - x0 - 0.1, 0.22, W - 0.2, (x0 + x1) / 2, 0.36, 0], [0.12, 0.18, W * 0.96, x0 + 0.0, 0.45, 0], [0.12, 0.18, W * 0.96, x1 + 0.0, 0.45, 0]])])]);
  r.push(['zinc', junta(P.e.flatMap((e) => [-1, 1].map((s) => cil(P.r * 0.55, P.r * 0.55, 0.26, e, P.r, s * (W / 2 - 0.1), 10, Math.PI / 2))))]);
  if (!quemado && tipo !== 'carro') { r.push(['luzF', bloques([-1, 1].map((s) => [0.05, 0.14, 0.26, x0 + 0.06, tipo === 'auto' ? 0.66 : 0.78, s * W * 0.34]))]); r.push(['red', bloques([-1, 1].map((s) => [0.05, 0.14, 0.24, x1 - 0.03, tipo === 'auto' ? 0.76 : 0.82, s * W * 0.36]))]); }
  if (tipo === 'taxi') r.push(['luzF', bloques([[0.2, 0.16, 0.6, 0.2, 1.78, 0]])]);
  if (tipo === 'colectivo' || tipo === 'dospisos' || tipo === 'tranvia') r.push(['marc', bloques([...Array(7)].flatMap((_, i) => [-1, 1].flatMap((s) => [[0.12, tipo === 'dospisos' ? 3.0 : 1.5, 0.05, x0 + 1.1 + (i * (x1 - x0 - 2)) / 6, tipo === 'dospisos' ? 2.65 : 1.95, s * (W / 2 + 0.02)]])))]);
  if (tipo === 'carro') r.push(['fruta', bloques([...Array(10)].map((_, i) => [0.42, 0.3, 0.5, -1 + (i % 5) * 0.5, 1.42, i < 5 ? -0.32 : 0.32, 0.1, i, 0]))], ['made', bloques([[1.2, 0.07, 0.07, -1.9, 0.95, -0.5], [1.2, 0.07, 0.07, -1.9, 0.95, 0.5]])]);
  return Object.assign(r, { x0, x1, w: W, h: P.techo?.[1] ?? H });
});
