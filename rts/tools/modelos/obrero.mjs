/**
 * El obrero: un soldado del shooter sin arma, con casco de obra, chaleco del color de su facción y herramientas. Las herramientas son las mismas para todos (se reconoce por el oficio);
 * de qué soldado sale, qué lleva en la cabeza y de qué es la ropa lo dice cada facción en facciones/<xxx>.mjs:
 *   OBRERO { cuerpo: 'asalto' | 'tirador' | 'antitanque' | 'apoyo', casco: color, mas: [colores], sombrero: (c) => forma, pela, pantalon, lona, tiras, viste }
 *     sombrero  dibuja lo de la cabeza con una Pieza; el 0,0,0 es la coronilla de la cara (a 1,655 m), el frente mira a -z y `c.de(9)` es el color `casco`, `c.de(10)`, `c.de(11)`… los de `mas`
 *     pela      saca lo que el soldado traiga en la cabeza por arriba de este alto (1,7): si asoma una cresta por el sombrero, bajalo
 *     viste     (parte, p, tela, ancho) => { c, b } o undefined: para pintar algo más de la ropa. parte: 'chest', 'hips', 'thR'…; `tela(color)` conserva las arrugas; b: 1, del color de la facción
 * Colores en lineal, de 0 a 1: para pasar uno de la web, `web(0x1f3a86)`.
 * La pala, el mazo y lo que carga son huesos más del mismo modelo. Cada uno tiene su lugar de reposo lejos del cuerpo (así no se manchan al hornear) y
 * en los cuadros donde no van quedan bajo tierra: el que dibuja no tiene que prender ni apagar nada. Al terminar, `centrar` los trae al origen.
 */
import { qGira } from './leer.mjs';
import { Pieza } from './solidos.mjs';

/** Las herramientas, en el orden de sus huesos: las dos primeras ocupan los del arma y su cargador. */
export const COSAS = ['pala', 'mazo', 'bolsa', 'fierros', 'cajon'], REPOSO = COSAS.map((_, i) => [3 + i * 2.5, 1.2, 0]);

const CASCO = [0.88, 0.9, 0.86], AMARILLO = [0.95, 0.56, 0.015], MADERA = [0.78, 0.55, 0.28], ACERO = [0.2, 0.21, 0.22], OSCURO = [0.05, 0.05, 0.055], ARPILLERA = [0.6, 0.43, 0.2], OXIDO = [0.34, 0.13, 0.05], LITIO = [0.42, 0.9, 0.95];
const grano = (p, k) => { const s = Math.sin(p[0] * 127.1 * k + p[1] * 311.7 * k + p[2] * 74.7 * k) * 43758.5; return s - Math.floor(s); };
/** Un color de la web en lineal. */
export const web = (h) => [16, 8, 0].map((s) => { const v = ((h >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** Un color parejo con un poco de grano. r: aspereza; e: luz. */
export const liso = (c, r = 0.85, e = 0) => (p) => { const g = 0.9 + 0.2 * grano(p.map((v) => Math.round(v * 40) / 40), 1); return { c: c.map((v) => v * g), r, e }; };
/** Material de cada pieza, por número (0 es la textura del soldado; 9, el casco; de ahí en más, los de `mas`). */
export const pinturas = (O) => [null, liso(AMARILLO, 0.45), liso(MADERA), liso(ACERO, 0.5), liso(OSCURO), (p) => { const c = liso(ARPILLERA)(p), k = Math.abs(Math.sin(p[0] * 40)) > 0.93 ? 0.7 : 1; return { ...c, c: c.c.map((v) => v * k) }; }, liso(OXIDO, 0.9), liso(LITIO, 0.25, 0.75), liso([0.7, 0.62, 0.45]), liso(O.casco ?? CASCO, 0.45), ...(O.mas ?? []).map((c) => liso(c, 0.5))];

// Casco de obra, un poco grande: es lo que lo distingue desde arriba. Blanco y con el pantalón oscuro: de amarillo y con ropa clara, desde 110 m se perdía en el trigal, que es donde más está
const obra = (c) => { c.cupula(0.168, 14, 4, { alto: 0.165 }); c.torno([[0.168, 0], [0.215, -0.02], [0.21, -0.035], [0.15, -0.03]], 14); c.perfil([[-0.125, 0.115], [-0.07, 0.16], [0, 0.18], [0.07, 0.16], [0.125, 0.115]].map(([a, b]) => [a, b]), -0.03, 0.03, { cerrado: true }); c.tronco([[-0.12, -0.13], [0.12, -0.13], [0.08, -0.26], [-0.08, -0.26]], [[-0.036, 0], [-0.014, 0]], { sin: '' }); };

/** Suma casco y herramientas a la malla del soldado, sin el arma. Devuelve la malla con `mat` y los huesos nuevos. */
export function armar(M, G, O) {
  const { head, gun, carg } = M.idx, o = new Pieza(), n = M.huesos.length, H = [gun, carg, n, n + 1, n + 2];
  const alto = (t) => Math.max(...[0, 1, 2].map((k) => G.P[G.I[t * 3 + k] * 3 + 1]));
  o.malla(G, 0, { hueso: (h) => h, sirve: (t) => { const h = G.H[G.I[t * 3] * 2]; return h !== gun && h !== carg && !(h === head && alto(t) > (O.pela ?? 1.7)); } });
  o.de(9, head).en([[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 1.655, -0.005]], O.sombrero ?? obra);
  const en = (i, m, f) => o.en([[1, 0, 0], [0, 1, 0], [0, 0, 1], REPOSO[i]], (q) => f(q.de(m, H[i])));
  // mangos de casi diez centímetros y de madera clara: con los de verdad, desde la altura de jugar se veía la hoja sola, flotando arriba de la cabeza
  const mango = 0.046;
  // pala: el mango es el eje y, la hoja abajo; el frente de la hoja mira a -z
  en(0, 2, (q) => { q.barra([0, -0.66, 0], [0, 0.42, 0], mango, 6); q.barra([-0.12, 0.44, 0], [0.12, 0.44, 0], mango * 0.9, 6); q.de(3).en([[1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]], (h) => h.tronco([[-0.16, 0.58], [0.16, 0.58], [0.17, 0.8], [0.09, 0.93], [0, 0.98], [-0.09, 0.93], [-0.17, 0.8]], [[-0.02, 0], [0.015, 0]], { sin: '' })); });
  en(1, 2, (q) => { q.barra([0, -0.5, 0], [0, 0.42, 0], mango, 6); q.de(3).caja(-0.09, -0.62, -0.19, 0.09, -0.44, 0.19, { sin: '' }); });
  // bolsa: a lo ancho de los hombros, panzona y con las puntas atadas
  en(2, 5, (q) => q.en([[0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]], (b) => b.torno([[0, -0.52], [0.09, -0.5], [0.07, -0.44], [0.2, -0.34], [0.25, -0.12], [0.25, 0.12], [0.2, 0.34], [0.07, 0.44], [0.09, 0.5], [0, 0.52]], 10)));
  en(3, 6, (q) => { q.caja(-0.14, -0.05, -0.8, -0.02, 0.07, 0.66, { sin: '' }); q.de(3).caja(0.02, -0.05, -0.68, 0.16, 0.05, 0.78, { sin: '' }); q.barra([-0.02, 0.13, -0.74], [0.04, 0.13, 0.7], 0.06, 7); q.de(6).en([[0, 0, 1], [1, 0, 0], [0, 1, 0], [0.12, 0.12, 0.34]], (e) => e.cilindro(0.2, -0.03, 0.05, 9, { abajo: true })); });
  en(4, 4, (q) => { q.caja(-0.31, -0.18, -0.2, 0.31, 0.06, 0.2, { sin: '' }); q.de(1); for (const x of [-0.31, 0.27]) q.caja(x - 0.012, -0.19, -0.212, x + 0.052, 0.07, 0.212, { sin: '' }); q.de(7); for (const [x, z, h, g] of [[-0.17, -0.06, 0.24, 0.25], [0.02, 0.05, 0.32, -0.12], [0.16, -0.07, 0.22, -0.35], [-0.06, 0.1, 0.18, 0.1], [0.18, 0.1, 0.2, -0.2]]) q.en([[Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0], [0, 0, 1], [x, 0.02, z]], (c) => c.torno([[0.075, 0], [0.085, h * 0.65], [0, h]], 5, { suave: 0 })); });
  return { G: o.cierra(), huesos: [...M.huesos.map((h, i) => (i === gun ? { ...h, n: 'pala' } : i === carg ? { ...h, n: 'mazo' } : h)), { n: 'bolsa', p: -1 }, { n: 'fierros', p: -1 }, { n: 'cajon', p: -1 }], H };
}

/**
 * Lo último antes de guardar: cada herramienta vuelve de su lugar de reposo al origen, y lo que corría cada pose se lo lleva el corrimiento. Los cuadros quedan idénticos;
 * lo que cambia es lo del medio. El sombreador mezcla giro y corrimiento por separado: con la pieza a 5 m del eje, entre dos cuadros que giran distinto barría un arco de
 * varios metros y el mazo se veía volando lejos de la mano. `mallas`: las que se guardan; `poses`: { huesos, datos }, siete números por hueso; `H`: huesos de las herramientas.
 */
export function centrar(mallas, poses, H) {
  for (const G of mallas) for (let i = 0; i < G.P.length / 3; i++) { const q = H.indexOf(G.H[i * 2]); if (q >= 0) for (let k = 0; k < 3; k++) G.P[i * 3 + k] -= REPOSO[q][k]; }
  const D = poses.datos, n = poses.huesos; for (let f = 0; f < D.length / 7 / n; f++) H.forEach((h, q) => { const o = (f * n + h) * 7, r = qGira(D.subarray(o, o + 4), REPOSO[q]); for (let k = 0; k < 3; k++) D[o + 4 + k] += r[k]; });
}

/** La ropa: chaleco de la facción con tiras claras, pantalón de trabajo y mochila de lona. */
export function ropa(M, { pantalon = [0.12, 0.1, 0.09], lona = [0.55, 0.38, 0.2], tiras = [0.82, 0.84, 0.74], viste = null }) {
  const n = M.huesos.map((h) => h.n);
  return (p, m, c, h) => {
    const k = n[h], l = c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07, x = Math.abs(p[0]), tela = (t, a = 0.18, b = 1.1) => ({ c: t.map((v) => v * (a + b * Math.sqrt(l))) });
    const suya = viste?.(k, p, tela, x); if (suya) return suya;
    if (k === 'chest') {
      if (p[2] > 0.17) return tela(lona, 0.25); if (p[1] > 1.53) return null;
      return (x > 0.075 && x < 0.115) || (p[1] > 1.2 && p[1] < 1.245) ? { c: tiras } : { c: [0.5, 0.5, 0.5], b: 1 };
    }
    return /^(th|sh|hips|fa|fp|tira)/.test(k) ? tela(pantalon) : null;
  };
}
