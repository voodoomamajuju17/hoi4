// BORRADOR. Los dos mapas del plan (AGUA.md), en máscara: agua, islas, pueblos y campos de mar. Sale de frente/mapas.mjs, con el faro agrandado para que entre la gente. Sólo lee el juego.
export const R = new URL('../../../..', import.meta.url).pathname.replace(/\/$/, '');
const { estepa } = await import(R + '/src/nucleo/mapa.js'); const C = await import(R + '/src/nucleo/cuentas.js');
export const E1 = estepa(1), M = 315, CEL = 3, N = 210, centro = (i) => -M + (i + .5) * CEL;
const curva = (P) => (u) => { if (u <= P[0][0]) return P[0][1]; for (let k = 1; k < P.length; k++) if (u <= P[k][0]) { const [a, b] = P[k - 1], [c, d] = P[k], t = (u - a) / (c - a); return b + (d - b) * t * t * (3 - 2 * t); } return P.at(-1)[1]; };
const elipse = (x, z, cx, cz, a, b, g = 0) => { const c = C.cos(g), s = C.sin(g), dx = x - cx, dz = z - cz, u = (dx * c - dz * s) / a, v = (dx * s + dz * c) / b; return (1 - C.hypot(u, v)) * Math.min(a, b); };
const quebrada = (P, x, z) => { let m = 1e9; for (let k = 1; k < P.length; k++) { const [ax, az, aw] = P[k - 1], [bx, bz, bw] = P[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = C.hypot(x - ax - dx * t, z - az - dz * t) - (aw + (bw - aw) * t); if (d < m) m = d; } return -m; };
const espejo = (L) => L.flatMap((c) => [{ ...c, x: -c.x }, c]);
const costa1 = curva([[0, -37], [34, -40], [62, -66], [88, -108], [116, -128], [144, -116], [170, -86], [196, -77], [240, -77], [288, -79], [315, -84]]);
const ISLAS1 = [[0, -190, 30, 24, 0], [96, -212, 18, 11, .5], [226, -156, 34, 10, 0], [160, -236, 20, 13, -.4]];
export const ESTRECHO = { n: 'El Estrecho', agua: (x, z) => { const u = Math.abs(x); let s = (costa1(u) - z) * .85; for (const i of ISLAS1) s = Math.min(s, -elipse(u, z, ...i)); return s; },
  pueblos: [{ x: -147, z: 117, da: 'c', n: 'La granja' }, { x: 147, z: 117, da: 'c', n: 'El puesto' }, { x: 0, z: -189, da: 'l', n: 'El faro', faro: 1 }, { x: 0, z: 129, da: 'l', n: 'La estación' }, { x: 0, z: 0, da: 'h', n: 'Las ruinas' }],
  mares: espejo([{ x: 206, z: -106, k: 'c', q: 700, r: 8, n: 'cardumen' }, { x: 268, z: -106, k: 'h', q: 700, r: 8, n: 'pecio' }, { x: 92, z: -162, k: 'h', q: 3500, r: 8, n: 'naufragio' }, { x: 52, z: -232, k: 'l', q: 3000, r: 7, n: 'salmuera' }]) };
const FINO = +(process.env.FINO ?? 0), costa2 = curva([[-315, 108], [-235, 92], [-175, 112], [-70, 98 - FINO], [0, 94 - FINO], [60, 100 - FINO], [120, 90], [190, 108], [260, 94], [315, 100]]);
const RIA2 = [[80, -154, 32], [130, -140, 27], [190, -110, 25], [240, -103, 25], [270, -103, 21]];
const ISLAS2 = [[0, 0, 40, 60, 0], [0, -190, 28, 23, 0], [0, 190, 28, 23, 0], [52, -254, 16, 11, .6], [50, 112, 15, 10, -.6]];
export const CANALES = { n: 'Los Canales', agua: (x, z) => { const u = Math.abs(x); let s = Math.max((costa2(z) - u) * .95, quebrada(RIA2, u, z)); for (const i of ISLAS2) s = Math.min(s, -elipse(u, z, ...i)); return s; },
  pueblos: [{ x: -147, z: 117, da: 'c', n: 'La granja' }, { x: 147, z: 117, da: 'c', n: 'El puesto' }, { x: 0, z: -189, da: 'l', n: 'El faro del norte', faro: 1 }, { x: 0, z: 189, da: 'l', n: 'El faro del sur', faro: 1 }, { x: 0, z: 0, da: 'h', n: 'La isla' }],
  mares: espejo([{ x: 206, z: -106, k: 'c', q: 700, r: 8, n: 'cardumen' }, { x: 262, z: -102, k: 'h', q: 700, r: 8, n: 'pecio' }, { x: 68, z: -98, k: 'h', q: 3500, r: 8, n: 'naufragio' }, { x: 60, z: -196, k: 'l', q: 1500, r: 7, n: 'salmuera' }, { x: 60, z: 196, k: 'l', q: 1500, r: 7, n: 'salmuera' }]) };
export const TODOS = [ESTRECHO, CANALES], POR = { estrecho: ESTRECHO, canales: CANALES };
export function celdas(W, margen = 4.2) { const agua = new Uint8Array(N * N), nave = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = W.agua(centro(i), centro(j)); agua[j * N + i] = s > 0 ? 1 : 0; nave[j * N + i] = s > margen ? 1 : 0; } return { agua, nave }; }
/** El mapa para jugar con la computadora de hoy: la tierra es la de la Estepa, plana; el agua, suelo que se cruza (mojado 0) o cerrada (2). */
export function arma(nom, mojado = 0) {
  const W = POR[nom], { agua } = celdas(W), paso = E1.paso.slice(), seca = (x, z) => W.agua(x, z) < 0, hyp = C.hypot;
  const campos = E1.campos.filter((c) => c.sitio !== 'norte').map((c) => ({ ...c })); for (const c of campos) { if (c.sitio === 'ruinas') c.z = 26; if (nom === 'canales' && c.sitio === 'sur') { c.sitio = 'ruinas'; c.x = Math.sign(c.x) * 14; c.z = -30; } }   // en Los Canales la veta del medio va a la isla
  for (let k = 0; k < N * N; k++) { const x = centro(k % N), z = centro((k / N) | 0); if (agua[k]) { paso[k] = mojado; continue; } if (Math.abs(x) < 60) paso[k] = Math.abs(z) < 62 || z < -150 || z > 160 ? 0 : paso[k]; }
  for (const c of campos) if (c.clase !== 'trigal') for (let k = 0; k < N * N; k++) if (!agua[k] && hyp(centro(k % N) - c.x, centro((k / N) | 0) - c.z) < c.r) paso[k] = Math.max(1, paso[k]);
  const cel = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + M) / CEL)));
  return { ...E1, nombre: W.n, campos, pueblos: W.pueblos, paso, agua, arboles: [], rocas: [], casas: [], rollos: [], montes: [], trigo: [], lomas: [], caminos: E1.caminos.slice(0, 2), alto: (x, z) => { const i = cel(x), j = cel(z); return agua[j * N + i] ? ((i + j) & 1 ? 0 : 9) : 7; }, W };
}
