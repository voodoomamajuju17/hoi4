/** El Reino Celeste: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs NAS --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs NAS obr --en /tmp/x */
import { AFUSTE, afuste } from '../afuste.mjs';
import { liso, web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
export const OBRERO = {
  cuerpo: 'asalto', casco: web(0xf6f1e4), mas: [web(0x159a98), web(0xb3302a)], pantalon: web(0x3c2a22), lona: web(0xa8342c), tiras: web(0xf6f1e4),
  // sombrero blanco de fieltro, de ala ancha y copa redonda, con cinta turquesa: un disco claro con un aro
  sombrero: (c) => { c.torno([[0.15, -0.035], [0.29, -0.02], [0.3, 0.005], [0.17, 0.02]], 18); c.torno([[0.155, 0.075], [0.13, 0.16], [0.07, 0.19], [0, 0.195]], 14); c.de(10).torno([[0.18, 0.01], [0.17, 0.08], [0.15, 0.08]], 14); c.de(11).torno([[0.305, -0.012], [0.325, 0.004], [0.3, 0.012]], 18); },
};
const { sin, cos, abs, floor, hypot, atan2, min, max, PI } = Math, DORADO = [0.68, 0.4, 0.1], BORDE = [0.2, 0.11, 0.03], PETROLEO = [0.021, 0.078, 0.079], PIZARRA = [0.043, 0.044, 0.051], ARENA = [0.3, 0.26, 0.175];
/** Las tres gradas del escudo, en vez de un sol: `a` a lo ancho y `b` para arriba, desde el centro. */
const gradas = (a, b, r, fondo) => (hypot(a, b) > r ? undefined : { c: b > -0.15 && b < 0.15 && abs(a) < 0.05 + 0.065 * (2 - floor((b + 0.15) / 0.1)) ? DORADO : fondo });
/** Los soles con rayos en punta que traen la nave, el tanque, en la chapa de adelante, y el plato de la artillería y del Cañón, se parecían a emblemas de verdad. Los rayos están en relieve, así que no alcanza con borrarlos: se
 *  pinta de oro todo el redondel, con su canto, y quedan de gajos de un disco de espejos, como los de los edificios. El remate del Nido, que es chico, va oscuro. */
export const RETOCA = {
  tan: (p, n, c, h) => { const r = hypot(p[0], p[2] + 2.175); return h === 1 && r < 0.66 && p[1] > 1.4 && p[1] < 2 && n[1] > 0.3 ? { c: r > 0.61 || (r > 0.28 && r < 0.32) ? BORDE : r < 0.28 ? PETROLEO.map((v) => v * 3) : DORADO } : undefined; },
  art: (p, n) => { const r = hypot(p[0], p[2]); return p[1] < 0.16 && r > 0.47 && r < 0.96 && n[1] > 0.6 ? { c: r > 0.92 || r < 0.56 ? BORDE : DORADO } : undefined; },
  nav: (p, n, c, h) => (h !== 1 || abs(n[1]) < 0.25 || p[1] < 0.6 ? undefined : p[2] < 1 ? (p[1] > 0.75 ? gradas(p[0], -p[2] - 0.144, 0.25, PIZARRA) : undefined) : gradas(abs(p[0]) - 0.74, 3.315 - p[2], 0.3, ARENA)),   // en el lomo y en la cola
  // el remate del Nido: las puntas, oscuras. Y en el escudo venía un cartelito rojo con rayas blancas que de lejos parecía escrito: chapa turquesa lisa
  mg: (p, n, c, h) => { const r = hypot(p[0], p[1] - 1.76); return r > 0.1 && r < 0.21 && p[1] > 1.68 ? { c: PETROLEO } : h === 1 && p[2] < -0.3 && p[1] > 0.7 && p[1] < 1.32 && ((c[0] > 0.1 && c[0] > c[1] * 1.7) || (p[1] > 1 && p[1] < 1.28 && min(c[0], c[1], c[2]) > 0.12)) ? { c: PETROLEO.map((v) => v * 2.2) } : undefined; },
};
export const INJERTA = {
  // el visor del shooter no llevaba arma y el tiro salía del aire: va el afuste, en turquesa y oro
  exp: { arma: (K) => { K.modelo('NAS_explorador', { sin: ['Visor'] }); afuste(K, 'Chasis', [0, 2.09, -0.05], { chapa: web(0x1a8f8d), filo: web(0xe8a91c) }); }, piezas: AFUSTE },
  // la campana de la boca venía con una corona de puntas para afuera, que era otro sol con rayos: se aplastan contra el caño. En el Cañón hace lo mismo tools/edificios/nas.mjs
  art: { arma: (K) => { K.modelo('NAS_obus', { retoca: RETOCA.art }); const h = K.idx.culata, y0 = K.pivote('culata')[1]; for (let i = 0; i < K.H.length; i++) { if (K.H[i] !== h || K.P[i * 3 + 2] > -2.72) continue; const x = K.P[i * 3], y = K.P[i * 3 + 1] - y0, r = hypot(x, y), t = 0.175 + 0.03 * min(1, (-2.72 - K.P[i * 3 + 2]) / 0.2); if (r > t) { K.P[i * 3] = (x * t) / r; K.P[i * 3 + 1] = y0 + (y * t) / r; } } }, piezas: {} },
};
/**
 * Sacsayhuamán, la fortaleza del Reino que anda sobre orugas. Las formas son las de su modelo del mod: coraza en gradas echadas para adentro, contrafuertes con su ametralladora, dos brazos adelante con un valle en el
 * medio, topadora y un tambor redondo arriba. Está hecha a mano porque la del shooter, achicada y horneada, era de lejos un bulto de manchas: acá cada grada es de losas lisas color piedra, con una sola faja, el
 * filo de oro y la cubierta turquesa, como los andenes de sus edificios. De allá vienen las orugas con su marcha. Lo que gira es el tambor entero: por eso el caño pasa por arriba de todo, mire a donde mire, y el disco de
 * espejos, que es con lo que carga las baterías de atrás, va con él. Es una máquina de guerra y no un templo con ruedas: ni escalinatas, ni agua, ni siembra.
 */
const mod = (a, n) => ((a % n) + n) % n, dado = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5; return s - floor(s); };
const PIEDRA = web(0xb39d7a), TURQUESA = web(0x20736f), CREMA = web(0xeadfc6), ROJO = web(0x9c2f28), HIERRO = web(0x4a4540), BRONCE = web(0xa07824), ORO = web(0xc4962c), ACERO0 = web(0x15181c), ACERO1 = web(0x586674), k3 = (c, k) => c.map((v) => v * k);
/** Lo que se corre a lo largo de una pared, para que las juntas sigan de largo en las ochavas. */
const alo = (p, n) => { const l = hypot(n[0], n[2]) || 1; return (p[0] * n[2] - p[2] * n[0]) / l; };
/** Manchas suaves, de a un metro más o menos. */
const mancha = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), d = (p, q) => dado(i + p + s, j + q); return (d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v; };
/** Losas de coraza de distinto ancho, encastradas: junta hundida con el canto de arriba gastado, un tono por losa, chorreado que baja y tierra al pie. */
const losas = (color, w, h) => (p, n) => {
  const plano = abs(n[1]) > 0.8, L = plano ? p[0] : alo(p, n), y = (plano ? p[2] : p[1]) / h, j = floor(y), x = L / w + dado(j, 3) * 0.7, i = floor(x), dx = min(x - i, 1 - x + i) * w, d = min(dx, min(y - j, 1 - y + j) * h);
  const chorro = plano ? 0 : max(0, mancha(L * 3.1, p[1] * 0.5, 7) - 0.55) * 0.6, canto = !plano && 1 - y + j < 0.2 && d > 0.035 ? 0.1 : 0; return { c: k3(color, (d < 0.035 ? 0.5 : 0.76 + dado(i, j + 9) * 0.22 + mancha(L * 0.9, y * 1.3, 2) * 0.16 + canto) * (1 - chorro) * (plano ? 1 : min(1, 0.6 + p[1] * 0.15))), r: 0.88 };
};
const PINTA = {
  coraza: losas(PIEDRA, 1.25, 0.62), cubierta: losas(TURQUESA, 1.1, 0.9),
  // oro viejo pulido: plancha a plancha, de la sombra al reflejo, y sólo un resto del color de la facción. Todo del color de la facción, era amarillo de plástico
  oro: (p) => { const u = mod(p[0] * 0.8 + p[2] * 0.8, 1), k = 0.5 + 0.4 * sin(u * 2 * PI) + (mancha(p[0] * 1.7, p[2] * 1.7 + p[1], 5) - 0.5) * 0.5; return { c: k3(ORO, 0.55 + k * 0.6), r: 0.34, b: 0.22 }; },
  hierro: (p) => ({ c: k3(HIERRO, 0.75 + 0.5 * dado(floor(p[0] * 4), floor(p[2] * 4))), r: 0.55 }),
  chapa: (p, n) => { const d = min(mod(p[2], 1.38), 1.38 - mod(p[2], 1.38)); return { c: k3(web(0x6c7272), (d < 0.04 ? 0.45 : 0.86 + dado(floor(p[2] / 1.38), 5) * 0.18) * (0.9 + mancha(p[0] * 2, p[2] * 1.2, 8) * 0.2)), r: 0.45 }; },
  reja: (p) => ({ c: k3(HIERRO, mod(p[2], 0.3) < 0.13 ? 0.35 : 1.15), r: 0.6 }),
};
/** La faja de debajo del filo: lisa, turquesa hondo con un hilo crema al pie. Una guarda pintada, a quince puntos por metro, eran manchas. */
const faja = (y0, y1) => (p) => ({ c: (p[1] - y0) / (y1 - y0) < 0.16 ? CREMA : k3(TURQUESA, 0.72 + mancha(p[0] * 1.3, p[2] * 1.3, 4) * 0.12), r: 0.8 });
/** El disco de espejos: gajos parejos con la junta oscura y cubo turquesa, como el de los edificios. Sin rayos en punta. */
const espejos = (Z, r, g) => (p) => { const a = p[0], b = (p[2] - Z) / cos(g), d = hypot(a, b) / r, A = mod(atan2(b, a) / (2 * PI), 1) * 20, u = abs(mod(A, 1) - 0.5); if (d < 0.24) return { c: k3(TURQUESA, 1.3), r: 0.4 }; if (d < 0.33 || d > 0.88 || u > 0.5 - 0.07 / d) return { c: BRONCE, r: 0.6 }; return { c: k3(ORO, 0.62 + (0.5 + 0.5 * sin(A * 0.63 + 0.9)) * 0.62 + (floor(A) & 1) * 0.12), r: 0.32 }; };
/** Una planta con las puntas cortadas: [x0, z0, x1, z1] y la ochava. */
const ochava = ([a, b, c, d], q) => [[a + q, b], [c - q, b], [c, b + q], [c, d - q], [c - q, d], [a + q, d], [a, d - q], [a, b + q]];
export const BESTIA = {
  arma: (K) => {
    // las orugas venían pardas y veteadas, y desde arriba parecían un piso de tablas: van de acero azulado, parejo, sin veta: sólo la junta de cada zapata queda oscura
    K.modelo('NAS_fortaleza', { en: lugar(0, 0, 0, { e: 0.1 }), sin: ['hull'], retoca: (p, n, c) => { const v0 = c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07, l = min(1, max(0, v0 - 0.012) / 0.03) * 0.75 + min(1, v0 * 2) * 0.25; return { c: ACERO0.map((v, q) => v + (ACERO1[q] - v) * l) }; } });
    const M = Object.fromEntries(Object.entries(PINTA).map(([k, f]) => [k, K.pinta(f)])), C = K.eje('casco', 'root', [0, 1.5, 0]), luz = K.pinta(liso(web(0xbffcf2), 0.3, 0.85)), negro = K.pinta(liso(web(0x1c1b1a), 0.7)), marfil = K.pinta(liso(web(0xd9cdb2), 0.7)), esmalte = K.pinta(liso(TURQUESA, 0.5)), acero = K.pinta(liso(web(0x2f5557), 0.5));
    /** Una grada: talud, faja, filo de oro volado y la cubierta. */
    const grada = (P, y0, y1, h, { t = 0.24, alta = 0.42, tapa = M.cubierta } = {}) => {
      const f = y1 - 0.13; K.de(M.coraza, h).tronco(P, [[y0, 0], [f - alta, t]], { sin: 'y-y+' }); if (alta) K.de(K.pinta(faja(f - alta, f)), h).tronco(P, [[f - alta, t - 0.03], [f, t - 0.03]], { sin: 'y-y+' });
      K.de(M.oro, h).tronco(P, [[f, t], [f, t - 0.1], [y1 + 0.06, t - 0.1], [y1 + 0.06, t + 0.12], [y1, t + 0.12]], { sin: 'y-y+' }); K.de(tapa, h).tronco(P, [[y1 - 0.02, t + 0.11], [y1, t + 0.11]]);
    };
    /** Escotilla redonda, y garita con su ametralladora doble apuntando a `g`. */
    const escotilla = (x, y, z, h = C, r = 0.3) => K.en(lugar(x, y, z), (o) => { o.de(marfil, h).torno([[r, 0], [r * 0.92, 0.1], [0, 0.12]], 8, { suave: 20 }); }), garita = (x, y, z, g) => K.en(lugar(x, y, z, { gy: g }), (o) => { o.de(M.coraza, C).torno([[0.36, 0], [0.3, 0.3], [0.16, 0.38], [0, 0.38]], 8, { suave: 20 }); o.de(negro, C); for (const q of [-0.09, 0.09]) o.barra([q, 0.2, -0.2], [q, 0.23, -0.95], 0.055, 5); });
    // guardabarros de chapa sobre cada oruga, volcado en las dos puntas: desde arriba es lo que se ve de las orugas, y a 105 m las zapatas no están
    for (const s of [-1, 1]) K.en([[0, 0, 1], [0, 1, 0], [-1, 0, 0], [s * 3.28, 0, 0]], (o) => o.de(M.chapa, C).perfil([[-6.05, 1.24], [-5.5, 1.44], [5.4, 1.44], [5.95, 1.24], [5.95, 1.34], [5.4, 1.56], [-5.5, 1.56], [-6.05, 1.34]], -0.6, 0.6, { cerrado: true, suave: 0 }));
    // la batea entre las orugas y las tres gradas
    K.de(M.hierro, C).caja(-2.55, 0.4, -5.5, 2.55, 1.5, 5.6); grada(ochava([-3.2, -5.2, 3.2, 5.7], 0.75), 1.4, 2.6, C); grada(ochava([-2.55, -2, 2.55, 5], 0.6), 2.6, 3.7, C); grada(ochava([-1.95, -1.15, 1.95, 3.8], 0.6), 3.7, 4.5, C, { alta: 0 });
    // los dos brazos de adelante, y en el valle la rejilla del motor con sus escotillas
    for (const s of [-1, 1]) { const P = [[s * 0.95, -4.95], [s * 2.3, -4.95], [s * 2.95, -4.3], [s * 2.95, -2.2], [s * 0.95, -2.2]]; grada(P, 2.6, 3.25, C, { alta: 0, t: 0.12 }); garita(s * 1.95, 3.25, -3.95, -s * 0.2); escotilla(s * 1.75, 3.25, -2.8); }
    K.de(M.reja, C).caja(-0.78, 2.58, -4.7, 0.78, 2.72, -2.3); K.de(M.coraza, C).caja(-0.5, 2.72, -4.35, 0.5, 2.88, -3.65, { bisel: 0.06 });
    // contrafuertes en talud a los costados: arriba de cada uno, una garita que mira para afuera
    for (const s of [-1, 1]) for (const [z, x, y0, y1, w, g] of [[-0.75, 3.2, 1.4, 2.95, 0.52, 1.35], [1.55, 3.2, 1.4, 2.95, 0.52, 1.57], [3.85, 3.2, 1.4, 2.95, 0.52, 1.9], [0.4, 2.55, 2.6, 3.95, 0.42, 0], [2.7, 2.55, 2.6, 3.95, 0.42, 0]]) { const P = [[s * (x - 0.8), z - w], [s * (x + 0.14), z - w], [s * (x + 0.14), z + w], [s * (x - 0.8), z + w]]; K.de(M.coraza, C).tronco(P, [[y0, 0], [y1, 0.14]], { sin: 'y-y+' }); K.de(M.oro, C).tronco(P, [[y1, 0.14], [y1, 0.08], [y1 + 0.1, 0.08], [y1 + 0.1, 0.2]]); if (g) garita(s * (x - 0.33), y1 + 0.08, z, -s * g); }
    // atrás: las baterías, con su raya de luz, las rejillas y los escapes; adelante, faros y la topadora
    for (const x of [-1.3, 0, 1.3]) { K.de(esmalte, C).caja(x - 0.52, 3.7, 3.98, x + 0.52, 4.12, 4.62, { bisel: 0.07 }); K.de(luz, C).caja(x - 0.4, 4.1, 4.22, x + 0.4, 4.14, 4.36); } K.de(negro, C); for (const x of [-1.5, 0.35]) K.caja(x, 1.6, 5.4, x + 1.15, 2.05, 5.76, { sin: 'z-' }); K.de(M.reja, C).caja(-1.5, 2.58, 5.05, 1.5, 2.66, 5.35);
    K.de(luz, C); for (const s of [-1, 1]) K.caja(min(s * 1.4, s * 2.1), 2.82, -5.0, max(s * 1.4, s * 2.1), 2.98, -4.8);
    K.eje('pala', 'casco', [0, 1.2, -5.4], (k) => ({ gx: 0.03 * sin(k * PI * 4) })); const pa = K.idx.pala;
    for (const s of [-1, 1]) K.en(lugar(s * 1.8, 0, -5.95, { gy: s * 0.1 + PI / 2 }), (o) => { o.de(M.hierro, pa).perfil([[0.35, 0.12], [0.12, 0.35], [0, 0.8], [0.02, 1.25], [0.2, 1.6], [-0.05, 1.6], [-0.25, 1.25], [-0.27, 0.6], [-0.1, 0.12]], -1.74, 1.74, { cerrado: true, suave: 40 }); });
    // el tambor: la torre. Losas en talud, una ranura de mirar que da toda la vuelta y el filo; gira entero
    const Z = 1.3; K.eje('torre', 'casco', [0, 4.5, Z]); const T = K.idx.torre; K.en(lugar(0, 0, Z), (o) => { o.de(M.coraza, T).torno([[1.72, 4.48], [1.56, 5.1]], 12, { suave: 0 }); o.de(negro, T).torno([[1.46, 5.08], [1.44, 5.28]], 12, { suave: 0 }); o.de(M.coraza, T).torno([[1.6, 5.26], [1.42, 5.6]], 12, { suave: 0 }); o.de(M.oro, T).torno([[1.42, 5.58], [1.52, 5.6], [1.52, 5.74], [1.3, 5.74], [1.3, 5.68]], 12, { suave: 0 }); o.de(M.cubierta, T).torno([[1.32, 5.68], [0, 5.68]], 12); }); escotilla(-0.75, 5.68, Z - 0.75, T, 0.28);
    // el disco de espejos, sobre un pie en la torre y casi acostado: se ve redondo desde cualquier lado, que a la tropa propia se la mira más de atrás
    const [dy, dz, r, g] = [6.4, Z + 0.55, 1.75, 0.17]; K.en(lugar(0, 0, Z + 0.35), (o) => o.de(M.coraza, T).torno([[1.05, 5.66], [0.85, 6.12]], 10, { suave: 0 }));
    K.en(lugar(0, dy, dz, { gx: -g }), (o) => { o.de(acero, T).torno([[0, -0.32], [0.5, -0.3], [r - 0.2, -0.1]], 20, { suave: 25 }); o.de(M.oro, T).torno([[r - 0.22, -0.1], [r, -0.06], [r, 0.12], [r - 0.13, 0.12], [r - 0.13, 0.04]], 20, { suave: 25 }); o.de(K.pinta(espejos(dz, r, g)), T).torno([[r - 0.13, 0.04], [0.42, 0.0], [0.36, 0.14], [0, 0.2]], 20, { suave: 25 }); });
    // el cañón largo de la cordillera: camisa turquesa, un tramo de losa clara, zunchos finos de oro y freno de boca
    const y = 5.12; K.eje('canon', 'torre', [0, y, Z - 1.2]); const c = K.idx.canon; K.de(M.coraza, c).tronco([[-0.8, -0.95], [0.8, -0.95], [0.95, 0.5], [-0.95, 0.5]], [[y - 0.5, 0.12], [y - 0.2, 0], [y + 0.22, 0], [y + 0.45, 0.2]], { sin: '' }); K.de(acero, c).barra([0, y, -0.9], [0, y, -1.35], 0.48, 10, { r1: 0.4 }); K.eje('tubo', 'canon', [0, y, -0.4]); const t = K.idx.tubo;
    for (const [a, b, q, m] of [[-0.3, -2.9, 0.31, marfil], [-2.9, -5.2, 0.3, esmalte], [-5.2, -7.3, 0.27, esmalte]]) K.de(m, t).barra([0, y, a], [0, y, b], q, 10, { puntas: false }); K.de(M.oro, t); for (const z of [-2.8, -5.1]) K.barra([0, y, z], [0, y, z - 0.18], 0.37, 10);
    K.de(acero, t).barra([0, y, -7.15], [0, y, -8.05], 0.4, 8, { puntas: false }); K.barra([0, y, -7.15], [0, y, -7.12], 0.4, 8); K.de(negro, t); for (const s of [-1, 1]) K.caja(min(s * 0.3, s * 0.42), y - 0.14, -7.75, max(s * 0.3, s * 0.42), y + 0.14, -7.4, { sin: '' }); K.barra([0, y, -8.0], [0, y, -8.03], 0.39, 8); K.de(M.oro, t).barra([0, y, -7.3], [0, y, -7.42], 0.43, 8);
  },
  piezas: { casco: 'casco', torre: 'torre', canon: 'canon', culata: 'tubo', retro: 0.7, boca: [['tubo', 0, 0, -7.7]], rueda: 'drive_B', resorte: [60, 8, 0.7] },
};
