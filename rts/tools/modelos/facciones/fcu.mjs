/** La Unión: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs FCU --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs FCU obr --en /tmp/x */
import { lugar, liso, web } from '../injerto.mjs';
import { suben } from '../../edificios/fcu.mjs';
export const OBRERO = {
  cuerpo: 'asalto', casco: web(0x14307c), mas: [web(0xf4f6fa)], pantalon: web(0x2a3040), lona: web(0x8f98a8), tiras: web(0xf4f6fa),
  // casco facetado azul marino, con visera larga y una franja blanca al medio: de contratista, recién sacado de la caja
  sombrero: (c) => { c.tronco([[-0.2, -0.14], [-0.13, -0.21], [0.13, -0.21], [0.2, -0.14], [0.2, 0.15], [0.12, 0.22], [-0.12, 0.22], [-0.2, 0.15]], [[-0.03, 0], [0.07, 0.015], [0.165, 0.085]]); c.tronco([[-0.16, -0.18], [0.16, -0.18], [0.13, -0.33], [-0.13, -0.33]], [[-0.035, 0], [-0.01, 0]], { sin: '' }); c.de(10).tronco([[-0.05, -0.19], [0.05, -0.19], [0.05, 0.2], [-0.05, 0.2]], [[0.05, 0], [0.18, 0.05]]); },
};
/**
 * Insignias. La del shooter es un aro de oro con una cruz adentro: se parece demasiado a un signo que usan los que odian. En su lugar, las cinco barras que suben, la marca de la casa.
 * Los lugares están medidos sobre los modelos, en metros. `art` y `mg` van también al Cañón y al Nido, que usan las mismas armas.
 */
const ALA = web(0x525b68), CLARO = web(0xd3dae3), AZUL = web(0x1b2d6b), DORADA = web(0xd9b24a), { abs, hypot, PI, sin, cos } = Math;
const marca = (a, b, r, fondo, tinta) => { if (hypot(a, b) > r) return undefined; const i = suben(a / r / 1.5 + 0.5, b / r / 1.35 + 0.5); return { c: i === 5 ? DORADA : i ? tinta : fondo }; };
/** En los escudos de las armas el aro es de bulto y mide lo que diez puntos de la textura: ahí las barras eran una mancha. Queda el aro azul, liso y vacío. */
const aro = (a, b, r) => { const d = hypot(a, b); return d > r ? undefined : { c: d > r * 0.55 && d < r * 0.8 ? AZUL : CLARO }; };
export const RETOCA = {
  nav: (p, n) => (abs(n[1]) > 0.5 ? marca(p[0] - (p[0] > 0 ? 1.87 : -1.87), -(p[2] + 0.26), 0.36, ALA, web(0xf2f5fa)) : undefined),
  art: (p, n) => (abs(n[2]) > 0.4 && p[1] > 1 ? aro(p[0] - 0.56, p[1] - 1.23, 0.16) : undefined),
  mg: (p, n) => (abs(n[2]) > 0.4 && p[1] > 1 ? aro(p[0] - 0.36, p[1] - 1.167, 0.12) : undefined),
};

/**
 * El Ala de Obsidiana, en tierra: el bombardero angostado, apoyado en las orugas del tanque. Desde arriba es una punta de flecha negra; ninguna otra bestia tiene punta.
 * Las turbinas del shooter miran para adelante y quedan debajo del ala: acá van cuatro, boca arriba, en aros sobre el ala. La torreta es nueva, chata y en facetas, con el caño de riel de la batería.
 */
/** La trompa del bombardero trae astillas sin superficie, y con una sola la hoja de texturas no cierra: afuera. */
const sinAstillas = (K) => { const A = [[], [], []]; for (let t = 0; t < K.I.length / 3; t++) { const [a, b, c] = [0, 1, 2].map((q) => K.P.slice(K.I[t * 3 + q] * 3, K.I[t * 3 + q] * 3 + 3)), e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]); if (hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) < 1e-5) continue; A[0].push(...K.I.slice(t * 3, t * 3 + 3)); A[1].push(K.mat[t]); A[2].push(K.pide[t]); } [K.I, K.mat, K.pide] = A; };
const Y = 2.72, ANCHO = 0.25, ALTO = 0.27, LARGO = 0.31;
export const BESTIA = {
  arma: (K) => {
    K.modelo('FCU_tanque', { en: lugar(0, 0, 0.35, { e: [1.12, 1.05, 1.2] }), sin: ['turret'], tono: [0.13, 0.13, 0.19] });
    K.modelo('FCU_bestia', { en: lugar(0, Y, 0, { e: [ANCHO, ALTO, LARGO] }), cuelga: 'chassis', pre: 'ala_', sin: [/^fan_/, /^bay_/, /^elevon/], tono: [1, 0.96, 1.08] }); sinAstillas(K);
    const negro = K.pinta(liso(web(0x1b1a26), 0.3)), filo = K.pinta(liso(web(0x7a4dff), 0.4, 0.9)), oro = K.pinta(liso(web(0xd9b24a), 0.35)), aspa = K.pinta(liso(web(0x9aa6bd), 0.4)), hueco = K.pinta(liso(web(0x07070c), 0.9));
    // la cubierta en punta que tapa el tanque: es la que hace la flecha
    const D = [[0, -4.0], [3.62, 1.55], [3.35, 2.75], [1.75, 3.75], [-1.75, 3.75], [-3.35, 2.75], [-3.62, 1.55]]; K.de(negro, K.idx.chassis).tronco(D, [[1.72, 0.55], [2.12, 0], [2.42, 0.35]]); K.de(filo); for (const s of [-1, 1]) K.barra([0, 2.14, -4.05], [s * 3.66, 2.14, 1.55], 0.055, 4); K.de(oro); for (const s of [-1, 1]) K.barra([s * 3.64, 2.14, 1.6], [s * 3.37, 2.14, 2.78], 0.055, 4);
    // cuatro turbinas de empuje, dos por ala
    [[1.5, 1.5, 0.62], [2.62, 2.0, 0.46]].forEach(([x, z, r], i) => { for (const s of [-1, 1]) {
      const n = `turbina_${i}${s > 0 ? 'D' : 'I'}`, y = Y + 0.32; K.de(negro, K.idx.chassis).en(lugar(s * x, y - 0.35, z), (o) => { o.torno([[r * 1.2, 0], [r * 1.2, 0.32], [r * 1.08, 0.42]], 14, { suave: 30 }); }); K.de(filo).en(lugar(s * x, y - 0.35, z), (o) => o.torno([[r * 1.08, 0.42], [r * 0.94, 0.4]], 14)); K.de(hueco).en(lugar(s * x, y - 0.35, z), (o) => o.torno([[r * 0.94, 0.4], [r * 0.94, 0.2], [0, 0.2]], 14));
      K.eje(n, 'chassis', [s * x, y - 0.08, z], (k) => ({ gy: s * k * PI * 4 })); K.de(aspa, K.idx[n]).en(lugar(s * x, y - 0.08, z), (o) => { for (let a = 0; a < 5; a++) o.en(lugar(0, 0, 0, { gy: (a * 2 * PI) / 5 }), (q) => q.en(lugar(r * 0.5, 0, 0, { gx: 0.5 }), (w) => w.caja(-r * 0.42, -0.02, -r * 0.16, r * 0.42, 0.025, r * 0.16, { sin: 'y-' }))); }); K.de(oro).en(lugar(s * x, y - 0.1, z), (o) => o.torno([[r * 0.2, 0], [r * 0.14, 0.14], [0, 0.17]], 7));
    } });
    // torreta: una cuña chata, detrás de la cabina
    const t = [0, Y + 1.0, 0.55]; K.eje('torre', 'chassis', t); K.de(negro, K.idx.torre).en(lugar(...t), (o) => { o.tronco([[-0.3, -1.45], [0.3, -1.45], [1.12, 0.1], [0.8, 1.35], [-0.8, 1.35], [-1.12, 0.1]], [[-0.32, 0.22], [0.02, 0], [0.42, 0.38]]); });
    K.de(filo).en(lugar(...t), (o) => { for (const s of [-1, 1]) { o.barra([s * 0.3, 0.04, -1.47], [s * 1.14, 0.04, 0.1], 0.05, 4); o.barra([s * 1.14, 0.04, 0.1], [s * 0.82, 0.04, 1.37], 0.05, 4); } }); K.de(oro).en(lugar(...t), (o) => { for (const s of [-1, 1]) o.barra([s * 0.45, 0.35, 0.75], [s * 0.6, 1.0, 1.15], 0.05, 4, { r1: 0.012 }); });
    K.modelo('FCU_obus', { en: K.sobre('FCU_obus', 'canon', [0, Y + 1.22, 0.1], { e: 1.6 }), cuelga: 'torre', pre: 'riel_', solo: ['canon'], tono: [0.8, 0.82, 1] });
  },
  piezas: { casco: 'chassis', torre: 'torre', canon: 'riel_canon', culata: 'riel_culata', retro: 0.6, boca: [['riel_culata', 0, 0.02, -4.75]], rueda: 'wheel_2', resorte: [60, 8, 0.8] },
};
