// BORRADOR. Máscaras de agua de los mapas propuestos: qué celda es tierra, cuál navegable, y dónde va cada cosa. No es el generador del juego.
import * as C from '../../arbol/agua/rts/src/nucleo/cuentas.js';
export const M = 315, CEL = 3, N = 210, centro = (i) => -M + (i + .5) * CEL;
/** Curva por puntos [u, v], suave (coseno alzado a mano: 3t²-2t³). */
export const curva = (P) => (u) => { if (u <= P[0][0]) return P[0][1]; for (let k = 1; k < P.length; k++) if (u <= P[k][0]) { const [a, b] = P[k - 1], [c, d] = P[k], t = (u - a) / (c - a); return b + (d - b) * t * t * (3 - 2 * t); } return P.at(-1)[1]; };
/** Metros (aprox.) adentro de una elipse: positivo adentro. */
const elipse = (x, z, cx, cz, a, b, g = 0) => { const c = C.cos(g), s = C.sin(g), dx = x - cx, dz = z - cz, u = (dx * c - dz * s) / a, v = (dx * s + dz * c) / b, q = C.hypot(u, v); return (1 - q) * Math.min(a, b); };
const quebrada = (P, x, z) => { let m = 1e9, w = 0; for (let k = 1; k < P.length; k++) { const [ax, az, aw] = P[k - 1], [bx, bz, bw] = P[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = C.hypot(x - ax - dx * t, z - az - dz * t) - (aw + (bw - aw) * t); if (d < m) m = d; } return -m; };
const espejo = (L) => L.flatMap((c) => (c.x ? [{ ...c, x: -c.x }, c] : [c]));

/* ---------------- 1. El Estrecho: el mar entra por el norte. Tierra al sur, siempre se llega caminando */
const costa1 = curva([[0, -37], [34, -40], [62, -66], [88, -108], [116, -128], [144, -116], [170, -86], [196, -77], [240, -77], [288, -79], [315, -84]]);
const ISLAS1 = [[0, -196, 13, 13, 0], [70, -190, 23, 13, .5], [226, -156, 34, 10, 0], [150, -226, 20, 14, -.4]];
export const ESTRECHO = {
  n: 'El Estrecho', agua: (x, z) => { const u = Math.abs(x); let s = (costa1(u) - z) * .85; for (const [cx, cz, a, b, g] of ISLAS1) s = Math.min(s, -elipse(u, z, cx, cz, a, b, g)); return s; },
  pueblos: [{ x: -147, z: 117, n: 'La granja' }, { x: 147, z: 117, n: 'El puesto' }, { x: 0, z: -196, n: 'El faro', puerto: 1 }, { x: 0, z: 129, n: 'La estación' }, { x: 0, z: 0, n: 'Las ruinas' }],
  mares: espejo([{ x: 206, z: -106, k: 'c', q: 2000, r: 8, lug: 4, n: 'cardumen de casa' }, { x: 268, z: -106, k: 'h', q: 2000, r: 8, lug: 4, n: 'pecio de casa' }, { x: 116, z: -170, k: 'h', q: 3500, r: 8, lug: 4, n: 'naufragio' }, { x: 72, z: -262, k: 'c', q: 3000, r: 11, lug: 5, n: 'cardumen de altura' }, { x: 33, z: -222, k: 'l', q: 3000, r: 7, lug: 3, n: 'salmuera' }]),
  playas: espejo([{ x: 286, z: -72, ax: 286, az: -90 }, { x: 182, z: -72, ax: 182, az: -92 }, { x: 46, z: -40, ax: 40, az: -60 }]),
};
/* ---------------- 2. Los Canales: dos costas, un canal al medio con una isla. Sin barcos no se llega */
const costa2 = curva([[-315, 108], [-235, 92], [-175, 112], [-70, 98], [0, 94], [60, 100], [120, 90], [190, 108], [260, 94], [315, 100]]);
const RIA2 = [[80, -154, 32], [130, -140, 27], [190, -110, 25], [240, -103, 25], [270, -103, 21]];
const ISLAS2 = [[0, 0, 40, 60, 0], [0, -190, 13, 13, 0], [0, 190, 13, 13, 0], [52, -245, 16, 11, .6], [50, 118, 15, 10, -.6]];
export const CANALES = {
  n: 'Los Canales', agua: (x, z) => { const u = Math.abs(x); let s = Math.max((costa2(z) - u) * .95, quebrada(RIA2, u, z)); for (const [cx, cz, a, b, g] of ISLAS2) s = Math.min(s, -elipse(u, z, cx, cz, a, b, g)); return s; },
  pueblos: [{ x: -147, z: 117, n: 'La granja' }, { x: 147, z: 117, n: 'El puesto' }, { x: 0, z: -190, n: 'El faro del norte', puerto: 1 }, { x: 0, z: 190, n: 'El faro del sur', puerto: 1 }, { x: 0, z: 0, n: 'La isla' }],
  mares: espejo([{ x: 206, z: -106, k: 'c', q: 2000, r: 8, lug: 4, n: 'cardumen de casa' }, { x: 262, z: -102, k: 'h', q: 2000, r: 8, lug: 4, n: 'pecio de casa' }, { x: 66, z: -98, k: 'h', q: 3500, r: 8, lug: 4, n: 'naufragio' }, { x: 56, z: 262, k: 'c', q: 3000, r: 11, lug: 5, n: 'cardumen de altura' }, { x: 32, z: -212, k: 'l', q: 2500, r: 7, lug: 3, n: 'salmuera' }, { x: 32, z: 212, k: 'l', q: 2500, r: 7, lug: 3, n: 'salmuera' }]),
  playas: espejo([{ x: 104, z: 24, ax: 84, az: 24 }, { x: 100, z: 142, ax: 80, az: 146 }, { x: 164, z: -90, ax: 164, az: -118 }, { x: 160, z: -158, ax: 154, az: -132 }, { x: 34, z: 6, ax: 52, az: 6 }]),
};
/* ---------------- 3. El Lago: agua chica al medio; el Astillero sólo entra al lado de un pueblo del medio */
const ISLAS3 = [[0, 0, 13, 13, 0], [58, 30, 15, 9, .5]];
export const LAGO = {
  n: 'El Lago', agua: (x, z) => { const u = Math.abs(x); let s = elipse(u, z, 0, 2, 104, 80, 0); for (const [cx, cz, a, b, g] of ISLAS3) s = Math.min(s, -elipse(u, z, cx, cz, a, b, g)); return s; },
  pueblos: [{ x: -147, z: 117, n: 'La granja' }, { x: 147, z: 117, n: 'El puesto' }, { x: 0, z: -123, n: 'El salar' }, { x: 0, z: 129, n: 'La estación' }, { x: 0, z: 0, n: 'El faro', puerto: 1 }],
  mares: espejo([{ x: 40, z: -36, k: 'c', q: 3000, r: 9, lug: 4, n: 'cardumen' }, { x: 66, z: 0, k: 'h', q: 2500, r: 8, lug: 4, n: 'pecio' }, { x: 30, z: 48, k: 'l', q: 2500, r: 7, lug: 3, n: 'salmuera' }]),
  playas: espejo([{ x: 108, z: 0, ax: 90, az: 0 }]),
};
export const TODOS = [ESTRECHO, CANALES, LAGO];
/** agua[k]: 1 es agua · nave[k]: 1, navegable (a más de una celda de la orilla). */
export function celdas(W, margen = 4.2) { const agua = new Uint8Array(N * N), nave = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = W.agua(centro(i), centro(j)); agua[j * N + i] = s > 0 ? 1 : 0; nave[j * N + i] = s > margen ? 1 : 0; } return { agua, nave }; }
