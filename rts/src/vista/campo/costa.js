import * as THREE from 'three';
import { lerp } from '../../../../shooter/src/battle/noise.js';
import { C, LISO, CHAPA, TABLA, VIDRIO, LUZ } from './obras.js';

/**
 * Lo construido que mira al mar, con las mismas piezas que obras.js: el faro, el muelle viejo, los botes en la arena, las boyas y dos barcos hundidos. Se suman a sus EDIFICIOS y se funden en las mismas mallas,
 * así que no agregan ni un dibujo. Las medidas son las de la planta que da el mapa; lo demás, a ojo.
 */
const inclina = (o, x, z, y = 0) => o.M.multiply(new THREE.Matrix4().makeTranslation(0, y, 0)).multiply(new THREE.Matrix4().makeRotationZ(z)).multiply(new THREE.Matrix4().makeRotationX(x));

/**
 * Un casco: `S` son sus cuadernas de popa a proa, [z, medio ancho arriba, medio ancho abajo, y de la quilla, y de la borda]. `linea`: hasta qué altura va el color de abajo.
 * `piso`: cuánto más abajo que la borda va la cubierta · `hueco`: se le ve el lado de adentro, como a un bote. Sirve para cualquier barco: lo usan estos dos y los botes.
 */
export function casco(o, S, arriba, abajo, cubierta, { mat = LISO, linea = 0.4, piso = 0.3, hueco = false } = {}) {
  for (const s of [-1, 1]) for (let k = 1; k < S.length; k++) {
    const [z0, a0, b0, q0, t0] = S[k - 1], [z1, a1, b1, q1, t1] = S[k], medio = (a, b, q, t) => lerp(b, a, linea) * s, y = (q, t) => lerp(q, t, linea), f = (m, c, A, B, D, E, pie) => (s > 0 ? o.cara(m, c, B, A, E, D, pie) : o.cara(m, c, A, B, D, E, pie));
    f(mat, abajo, [b0 * s, q0, z0], [b1 * s, q1, z1], [medio(a1, b1), y(q1, t1), z1], [medio(a0, b0), y(q0, t0), z0], 0.7); f(mat, arriba, [medio(a0, b0), y(q0, t0), z0], [medio(a1, b1), y(q1, t1), z1], [a1 * s, t1, z1], [a0 * s, t0, z0]);
    if (hueco) { const g = 0.92, y0 = t0 - piso, y1 = t1 - piso; s > 0 ? o.cara(mat, cubierta, [a0 * g, y0, z0], [a1 * g, y1, z1], [a1, t1, z1], [a0, t0, z0], 0.6) : o.cara(mat, cubierta, [-a1 * g, y1, z1], [-a0 * g, y0, z0], [-a0, t0, z0], [-a1, t1, z1], 0.6); }
  }
  for (let k = 1; k < S.length; k++) { const [z0, a0, , , t0] = S[k - 1], [z1, a1, , , t1] = S[k]; o.cara(TABLA, cubierta, [-a1 * 0.94, t1 - piso, z1], [a1 * 0.94, t1 - piso, z1], [a0 * 0.94, t0 - piso, z0], [-a0 * 0.94, t0 - piso, z0]); }
  const [z, a, b, q, t] = S[0]; o.cara(mat, arriba, [a, t, z], [b, q, z], [-b, q, z], [-a, t, z]); o.cara(mat, arriba, [-a, t, z], [-b, q, z], [b, q, z], [a, t, z]);
}

export const COSTA = {
  faro(o, { alto: h }) {
    const y = h - 5.2; o.cil(LISO, C.cemento, 0, -1.4, 0, 3.3, 3.1, 1.8, 20, { tapa: true }); const r = (v) => lerp(2.15, 1.45, v), n = 5;
    for (let k = 0; k < n; k++) o.cil(LISO, k % 2 ? C.rojo : C.blanco, 0, 0.4 + (y * k) / n, 0, r(k / n), r((k + 1) / n), y / n, 20, { pie: k ? 1 : 0.7 });
    o.hueco('s', 2, 4.1, 0, 0.45, 0.95, 2, { mat: TABLA, c: C.verde }); for (const [k, l] of [[0.34, 'e'], [0.62, 's'], [0.5, 'o']]) o.hueco(l, r(k) * 2 - 0.1, r(k) * 2 - 0.1, 0, 0.4 + y * k, 0.5, 0.8, { marco: C.cemento });
    // balcón, linterna encendida y su techo
    const b = y + 0.4; o.cil(LISO, C.hierro, 0, b - 0.35, 0, 1.4, 2.25, 0.35, 20, { tapa: true }); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, s = Math.sin(a) * 2.12, q = Math.cos(a) * 2.12, a2 = ((i + 1) / 10) * 6.283; o.barra(C.blanco, [s, b, q], [s, b + 0.95, q], 0.09); o.barra(C.blanco, [s, b + 0.95, q], [Math.sin(a2) * 2.12, b + 0.95, Math.cos(a2) * 2.12], 0.08); }
    o.cil(LISO, C.blanco, 0, b, 0, 1.25, 1.25, 0.6, 16); o.cil(LUZ, C.luz, 0, b + 0.6, 0, 1.02, 1.02, 1.6, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; o.barra(C.rojo, [Math.sin(a) * 1.12, b + 0.6, Math.cos(a) * 1.12], [Math.sin(a) * 1.12, b + 2.2, Math.cos(a) * 1.12], 0.12); }
    o.cil(LISO, C.rojo, 0, b + 2.2, 0, 1.55, 0.25, 1.15, 16); o.cil(LISO, C.hierro, 0, b + 3.3, 0, 0.22, 0.05, 1.2, 8);
    // la casilla del farero, apoyada
    o.caja(TABLA, C.crema, -2.9, -0.5, 1.2, 2.4, 2.9, 3.4, { pie: 0.7, techo: CHAPA, ct: C.rojoViejo });
  },
  muelle(o, { ancho: w, largo: L }, i) {
    const y = 1.35, n = Math.round(L / 3.2), e = w / 2 - 0.25, z = (k) => L / 2 - 0.6 - (k * (L - 1.2)) / n;       // de la playa (z más grande) para adentro
    for (let k = 0; k <= n; k++) { for (const s of [-1, 1]) { const f = k > n - 2 ? 1.1 : (k * 7 + s) % 3 ? 0.25 : 0.7; o.barra(C.maderaVieja, [s * e, -4.5, z(k)], [s * e, y + f, z(k)], 0.34); } o.barra(C.madera, [-w / 2, y - 0.2, z(k)], [w / 2, y - 0.2, z(k)], 0.24); if (k % 2) o.barra(C.madera, [-e, -0.4, z(k)], [e, y - 0.3, z(k)], 0.14); }
    // tablones: faltan algunos y otros están corridos
    for (let v = L / 2, k = 0; v > -L / 2; v -= 0.62, k++) { if ((k * 13) % 17 === 5 || (k * 5) % 23 === 9) continue; const c = (k * 3) % 5 ? C.maderaVieja : C.madera, x = ((k * 7) % 5) * 0.05 - 0.1; o.caja(TABLA, c, x, y - 0.06, v - 0.28, w * (k % 9 === 4 ? 0.8 : 1), 0.12, 0.5); }
    // la punta: plataforma, farol, cajones y un cabo enrollado
    const p = -L / 2; for (let k = 0; k < 9; k++) o.caja(TABLA, k % 4 ? C.maderaVieja : C.madera, 0, y, p + 0.3 + k * 0.62, w + 2.4, 0.13, 0.54); for (const s of [-1, 1]) for (const q of [0.4, 5]) o.barra(C.maderaVieja, [s * (w / 2 + 1), -4.5, p + q], [s * (w / 2 + 1), y + 0.9, p + q], 0.36);
    o.barra(C.hierro, [w / 2 + 0.7, y, p + 3], [w / 2 + 0.7, y + 3.6, p + 3], 0.14); o.barra(C.hierro, [w / 2 + 0.7, y + 3.6, p + 3], [w / 2 - 0.2, y + 3.5, p + 3], 0.1); o.caja(LUZ, C.luz, w / 2 - 0.2, y + 3.1, p + 3, 0.34, 0.34, 0.34);
    o.caja(TABLA, C.madera, -1.9, y + 0.12, p + 1.5, 1.1, 0.8, 1.1); o.caja(TABLA, C.maderaVieja, -2.1, y + 0.12, p + 2.9, 0.9, 0.6, 1.3); o.cil(LISO, C.crema, 1.2, y + 0.12, p + 1.2, 0.5, 0.42, 0.24, 12, { tapa: true });
    // un bote amarrado al costado
    const M = o.M.clone(); o.M.multiply(new THREE.Matrix4().makeTranslation(-w / 2 - 1.7, 0.05, 1.5)).multiply(new THREE.Matrix4().makeRotationY(0.12)); COSTA._bote(o, C.celeste); o.M.copy(M);
  },
  _bote(o, c) { casco(o, [[-2.6, 0.75, 0.45, -0.25, 0.55], [-1.2, 0.98, 0.6, -0.32, 0.45], [0.6, 0.95, 0.5, -0.32, 0.46], [1.8, 0.62, 0.25, -0.25, 0.6], [2.7, 0.06, 0.03, 0.05, 0.85]], c, C.blanco, C.madera, { linea: 0.3, piso: 0.42, hueco: true }); for (const z of [-1.3, 0.3]) o.caja(TABLA, C.maderaVieja, 0, 0.28, z, 1.7, 0.08, 0.34); },
  bote(o, c, i) { inclina(o, -0.05, i % 2 ? 0.2 : -0.24, 0.22); COSTA._bote(o, [C.rojo, C.celeste, C.verde, C.amarillo][i % 4]); },
  boya(o, { alto: h }, i) { const c = i % 2 ? C.rojo : C.verde; o.cil(LISO, c, 0, -0.5, 0, 0.85, 0.85, 0.95, 12, { tapa: true }); o.cil(LISO, C.blanco, 0, 0.12, 0, 0.87, 0.87, 0.14, 12); for (const s of [-1, 1]) { o.barra(c, [s * 0.5, 0.4, 0.3], [0, h - 0.4, 0], 0.1); o.barra(c, [s * 0.5, 0.4, -0.3], [0, h - 0.4, 0], 0.1); } o.caja(LUZ, C.luz, 0, h - 0.45, 0, 0.3, 0.36, 0.3); },
  /** Un carguero chico partido, recostado sobre una banda y con el agua por la cubierta. */
  naufragio(o, { ancho: w, largo: L }, i) {
    const a = w / 2, b = L / 2, ox = C.oxido.clone().multiplyScalar(1.7), ro = C.rojo.clone().multiplyScalar(1.5), s = o.M.elements[2] < 0 ? 1 : -1, M = o.M.clone(); inclina(o, -0.11 * s, 0.075, -0.2);   // `s`: los dos se recuestan para el lado de la cámara
    // la mitad de popa, con la casilla
    casco(o, [[-b, a * 0.62, a * 0.3, -2.4, 2.6], [-b * 0.7, a * 0.94, a * 0.7, -3, 2.1], [-b * 0.3, a, a * 0.85, -3, 1.7], [-1.5, a, a * 0.85, -3, 1.6]], ox, ro, C.maderaVieja, { mat: CHAPA, linea: 0.62, piso: 0.5, hueco: true });
    o.cara(LISO, C.negro, [-a * 0.85, -3, -1.5], [a * 0.85, -3, -1.5], [a * 0.96, 1.1, -1.5], [-a * 0.96, 1.1, -1.5]);   // el tajo
    o.caja(CHAPA, C.zinc, 0, 1.4, -b * 0.68, w * 0.6, 2.9, 5.2, { pie: 0.6 }); o.caja(CHAPA, C.blanco, 0, 4.3, -b * 0.62, w * 0.46, 1.9, 3.1, { pie: 0.7 }); for (const l of ['s', 'e', 'o']) { const N = o.M.clone(); o.M.multiply(new THREE.Matrix4().makeTranslation(0, 4.3, -b * 0.62)); o.hueco(l, w * 0.46, 3.1, 0, 0.7, l === 's' ? 2.4 : 2, 0.7, { mat: VIDRIO, c: C.negro, marco: C.oxido }); o.M.copy(N); }
    o.cil(CHAPA, ro, 0, 3.8, -b * 0.86, 0.85, 0.75, 3.2, 12); o.cil(LISO, C.negro, 0, 6.6, -b * 0.86, 0.8, 0.8, 0.5, 12, { tapa: true });
    o.barra(C.oxido, [0, 1.2, -b * 0.2], [0.4, 8.2, -b * 0.2], 0.3); o.barra(C.oxido, [0.3, 6.6, -b * 0.2], [-0.5, 3.4, 1.6], 0.16);
    for (const z of [-b * 0.42, -b * 0.12]) { o.caja(LISO, C.oxido, 0, 1.1, z, w * 0.52, 0.5, 3.4); o.caja(LISO, C.negro, 0, 1.6, z, w * 0.44, 0.02, 2.9); }
    // la proa, separada y más hundida
    o.M.copy(M); o.M.multiply(new THREE.Matrix4().makeTranslation(1.8, 0, 1.2)).multiply(new THREE.Matrix4().makeRotationY(-0.16)); inclina(o, 0.09 * s, -0.12, -0.2);
    casco(o, [[1, a, a * 0.8, -3, 1.6], [b * 0.4, a * 0.92, a * 0.62, -3, 1.8], [b * 0.75, a * 0.6, a * 0.22, -2.8, 2.5], [b, 0.15, 0.08, -1.4, 3.4]], ox, ro, C.maderaVieja, { mat: CHAPA, linea: 0.62, piso: 0.5, hueco: true });
    for (let k = 0; k < 4; k++) o.barra(C.hierro, [-a * 0.96, -0.6 + k * 0.7, 1.05], [a * 0.96, -0.6 + k * 0.7, 1.05], 0.12); o.barra(C.hierro, [0, 1.6, b * 0.62], [0, 4.8, b * 0.66], 0.22);
    o.caja(LISO, C.oxido, 0, 1.15, b * 0.27, w * 0.5, 0.55, 3); o.caja(LISO, C.negro, 0, 1.7, b * 0.27, w * 0.42, 0.02, 2.5); o.cil(CHAPA, C.hierro, 0, 1.5, b * 0.52, 0.5, 0.5, 0.8, 10, { tapa: true }); for (const q of [-1, 1]) { o.cil(LISO, C.hierro, q * a * 0.5, 1.6, b * 0.6, 0.18, 0.24, 0.6, 8, { tapa: true }); for (let k = 0; k < 4; k++) o.barra(C.oxido, [q * a * lerp(0.92, 0.55, k / 3), 1.6 + k * 0.25, b * (0.2 + k * 0.19)], [q * a * lerp(0.92, 0.55, k / 3), 2.5 + k * 0.25, b * (0.2 + k * 0.19)], 0.1); }   // bodega, guinche, bitas y lo que queda de la baranda
    o.M.copy(M);
  },
  /** Una barcaza vieja a ras del agua: se ven las cuadernas. */
  pecio(o, { ancho: w, largo: L }) {
    const a = w / 2, b = L / 2; inclina(o, 0.05, 0.12, -0.2); casco(o, [[-b, a * 0.8, a * 0.6, -1.6, 0.9], [-b * 0.3, a, a * 0.8, -1.8, 0.7]], C.maderaVieja, C.oxido, C.maderaVieja, { mat: TABLA, piso: 1.1, hueco: true });
    for (let z = -b * 0.95, k = 0; z < -b * 0.32; z += 0.58, k++) if (k % 5 !== 3) o.caja(TABLA, k % 3 ? C.madera : C.maderaVieja, (k % 4) * 0.12 - 0.2, 0.55, z, w * (k % 4 === 1 ? 0.5 : 0.82), 0.12, 0.48);   // la cubierta, con tablones que faltan
    o.caja(CHAPA, C.oxido, -a * 0.35, 0.67, -b * 0.62, 1.5, 0.9, 1.3); o.cil(LISO, C.rojoViejo, a * 0.35, 0.67, -b * 0.55, 0.42, 0.42, 1.05, 10, { tapa: true }); o.cil(LISO, C.oxido, a * 0.5, 0.67, -b * 0.78, 0.42, 0.42, 1.05, 10, { tapa: true });
    for (let k = 0; k < 6; k++) { const z = lerp(-b * 0.15, b * 0.95, k / 5), q = a * (1 - (k / 6) ** 2 * 0.7); for (const s of [-1, 1]) o.barra(k % 2 ? C.madera : C.maderaVieja, [s * q * 0.5, -1.2, z], [s * q, 1.5 - (k % 3) * 0.45, z], 0.26); } o.barra(C.madera, [0, -0.6, -b * 0.3], [0, -0.3, b], 0.36); o.barra(C.oxido, [0.2, 0.4, -b * 0.6], [1.1, 3.4, -b * 0.75], 0.2);
  },
};
