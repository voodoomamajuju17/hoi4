/** Alta Mar: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs HSN --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs HSN obr --en /tmp/x */
import { web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
import { leer } from '../leer.mjs';
export const OBRERO = {
  cuerpo: 'asalto', casco: web(0x2fb6c0), mas: [web(0xf4f1e6), web(0xc9772a)], pantalon: web(0x17303c), lona: web(0xb8ad95), tiras: web(0xf4f1e6),
  // casco de estibador: de obra, con la visera corta, el ala que da la vuelta y dos rayas claras de adelante para atrás
  sombrero: (c) => {
    c.cupula(0.172, 14, 4, { alto: 0.17 }); c.torno([[0.172, 0], [0.205, -0.018], [0.2, -0.034], [0.15, -0.03]], 14); c.tronco([[-0.125, -0.14], [0.125, -0.14], [0.095, -0.275], [-0.095, -0.275]], [[-0.036, 0], [-0.012, 0]], { sin: '' });
    c.de(10); const L = [], n = 8; for (let i = 0; i <= n; i++) { const a = 0.2 + (i / n) * 2.74; L.push([Math.cos(a) * 0.179, Math.sin(a) * 0.178]); } for (const x of [-0.05, 0.05]) c.en(lugar(x, 0, 0, { gy: Math.PI / 2 }), (o) => o.perfil([...L, ...L.map(([u, v]) => [u * 0.88, v * 0.88]).reverse()], -0.02, 0.02, { cerrado: true, suave: 40 }));
  },
  // salvavidas: cuello y hombros gruesos, naranja óxido; abajo, liso del color de la facción con una sola faja clara; las mangas, del petróleo del pantalón
  viste: (k, p, tela) => {
    if (/^ua/.test(k)) return tela(web(0x17303c)); if (k !== 'chest' || p[2] > 0.17 || p[1] > 1.56) return undefined;
    return p[1] > 1.4 ? tela(web(0xc9772a), 0.35, 1.2) : p[1] > 1.2 && p[1] < 1.255 ? { c: web(0xf4f1e6) } : { c: [0.5, 0.5, 0.5], b: 1 };
  },
};

const NARANJA = web(0xc67d2c), PETROLEO = web(0x2b5f68), CREMA = web(0xc9bd9f), OXIDO = web(0x7d4029), NEGRO = web(0x1d2325);
/** Chapa acanalada: la onda corre por el eje `e` (0 x, 2 z), cada 11 cm. */
const onda = (c, e) => (p) => { const u = (((p[e] / 0.115) % 1) + 1) % 1, k = u < 0.5 ? 1.08 : 0.78; return { c: c.map((v) => v * k), r: 0.6, e: 0, b: 0 }; };
/**
 * El Kraken: la fortaleza del mod, un acorazado de tierra sobre cuatro orugas. Va a un onceavo; a esa escala las torres no se leían, así que quedó una sola, la doble de adelante agrandada y al medio, que es la que gira.
 * Donde estaban las otras dos van los malacates, y los dos brazos de grúa de atrás se agrandaron y se pintaron del naranja de las grúas del puerto: barren un cuarto de vuelta al andar. En el lomo, la estiba.
 */
export const BESTIA = {
  arma: (K) => {
    const e = 0.092, luz = (c) => c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07;
    // la estrella blanca del costado se tapa con la pintura de la chapa que la rodea
    const casco = (p, n, c, h) => (h === K.idx.hull && Math.abs(p[0]) > 1.2 && p[1] > 1.5 && p[1] < 3 && Math.abs(n[0]) > 0.3 && c[0] < c[2] * 1.6 && (Math.abs(p[2] + 0.2) < 0.75 || luz(c) > 0.2) ? { c: [0.026, 0.068, 0.082] } : undefined);
    K.modelo('HSN_fortaleza', { en: lugar(0, 0, 0, { e }), sin: ['torre_FL', 'torre_FR', 'torre_R', /^chica/, 'antena', 'grua_L', 'grua_R'], retoca: casco });
    K.modelo('HSN_fortaleza', { en: K.sobre('HSN_fortaleza', 'torre_FL', [0, 2.15, -2.7], { e: 0.145 }), cuelga: 'hull', solo: ['torre_FL'], pre: 'g_' });
    const grua = (p, n, c) => (p[1] > 2.75 && c[0] < 0.25 ? { c: NARANJA.map((v) => v * (0.55 + 1.6 * Math.sqrt(luz(c)))) } : undefined);
    for (const [q, s] of [['L', -1], ['R', 1]]) { K.modelo('HSN_fortaleza', { en: K.sobre('HSN_fortaleza', 'grua_' + q, [s * 2.06, 2.21, 4.4], { e: 0.125 }), cuelga: 'hull', solo: ['grua_' + q], sin: ['gancho_' + q], pre: 'b_', retoca: grua }); K.mueve('b_grua_' + q, (k) => ({ gy: -s * 0.25 * Math.sin(k * 6.2832) }));
      K.de(K.pinta(() => ({ c: NEGRO, r: 0.7, e: 0 })), K.idx['b_grua_' + q]).barra([s * 1.815, 5.95, 3.94], [s * 1.815, 4.5, 3.94], 0.035, 4); K.de(K.pinta(() => ({ c: NARANJA, r: 0.55, e: 0 })), K.idx['b_grua_' + q]).caja(s * 1.815 - 0.13, 4.2, 3.81, s * 1.815 + 0.13, 4.55, 4.07, { sin: '' }); }
    // malacates, sobre los asientos de las dos torres que se sacaron
    const H = K.idx.hull, na = K.pinta((p) => ({ c: NARANJA, r: 0.55, e: 0 })), pe = K.pinta((p) => ({ c: PETROLEO.map((v) => v * 0.8), r: 0.5, e: 0 })), ca = K.pinta((p) => { const u = (((p[0] / 0.09) % 1) + 1) % 1; return { c: NEGRO.map((v) => v * (u < 0.5 ? 2.1 : 1.1)), r: 0.6, e: 0 }; });
    for (const s of [-1, 1]) K.de(pe, H).en(lugar(s * 1.73, 1.9, -3.4), (o) => { o.torno([[0.86, -0.06], [0.86, 0.14], [0.74, 0.2], [0, 0.2]], 12, { suave: 25 }); o.de(ca, H).barra([-0.42, 0.6, 0], [0.42, 0.6, 0], 0.36, 10); o.de(na, H); for (const x of [-0.5, 0.5]) { o.caja(x - 0.08, 0.18, -0.5, x + 0.08, 0.72, 0.5, { bisel: 0.03 }); o.barra([x - 0.09, 0.6, 0], [x + 0.09, 0.6, 0], 0.46, 10); } o.caja(-0.5, 0.18, 0.42, 0.5, 0.5, 0.62); });
    // la estiba de popa, atravesada, atrás de la franja del color de la facción
    for (const [c, x, y, l] of [[OXIDO, 0, 2.6, 2.5], [CREMA, -0.4, 3.5, 1.6]]) K.de(K.pinta(onda(c, 0)), H).caja(x - l / 2, y, 4.25, x + l / 2, y + 0.88, 5.4, { bisel: 0.03 });
  },
  piezas: { casco: 'hull', torre: 'g_torre_FL', canon: 'g_canon_FL', boca: [['g_canon_FL', -0.2465, 0, -4.5]], rueda: 'curvaf_FL', resorte: [60, 8, 0.7] },
};
/**
 * El Contenedor: el blindado del mod, que es el mismo casco del Tanque, sin su torreta. En el lomo, un contenedor cerrado con su sello de seguro, naranja y grande, que es lo que se ve desde arriba; adelante, la torrecita con la ametralladora del Explorador. Los campos, en ../convertir.mjs.
 * El color del bando va en las puertas de atrás y en la franja del techo.
 */
const X = 1.36, Z0 = -0.12, Z1 = 3.3, Y0 = 1.92, Y1 = 3.86;
export const UNICA = { k: 'ctn', tex: 'tan', meta: [3000, 1180],
  arma: (K) => {
    K.modelo('mod:HSN_mecanizada@6.4', { sin: ['Torre'] }); const H = K.idx.Chasis, liso = (c) => K.pinta(() => ({ c, r: 0.6, e: 0 })), cr = liso([0.86, 0.83, 0.74]), na = liso(NARANJA), pe = liso(PETROLEO.map((v) => v * 0.8)), ne = liso(NEGRO);
    // la caja: chapa crema con las ondas de verdad, porque con la hoja prestada no hay dibujo fino; zócalo petróleo y esquineros naranja
    K.de(cr, H).caja(-X, Y0, Z0, X, Y1, Z1, { sin: 'y-' }); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const z = Z0 + 0.34 + k * 0.5; K.caja(s > 0 ? X : -X - 0.07, Y0 + 0.24, z, s > 0 ? X + 0.07 : -X, Y1 - 0.16, z + 0.26, { sin: `y-x${s > 0 ? '-' : '+'}` }); }
    K.de(pe, H).caja(-X - 0.1, Y0 - 0.12, Z0 - 0.08, X + 0.1, Y0 + 0.16, Z1 + 0.08, { sin: 'y-' }); K.de(na, H); for (const x of [-X, X]) for (const z of [Z0, Z1]) K.caja(x - 0.13, Y0, z - 0.13, x + 0.13, Y1 + 0.05, z + 0.13, { sin: 'y-' }); for (const x of [-X, X]) K.caja(x - 0.1, Y1 - 0.1, Z0, x + 0.1, Y1 + 0.05, Z1, { sin: 'y-z-z+' });
    // las barras de traba de las puertas de atrás
    K.de(ne, H); for (const x of [-1, -0.36, 0.36, 1]) K.caja(x - 0.05, Y0 + 0.2, Z1, x + 0.05, Y1 - 0.12, Z1 + 0.08, { sin: 'y-z-' }); K.de(pe, H).caja(-0.06, Y0 + 0.16, Z1, 0.06, Y1 - 0.06, Z1 + 0.05, { sin: 'y-z-' });
    // el sello: arriba y en los dos costados. Disco naranja con filo oscuro y la tilde clara
    const sello = (o, r) => { o.de(ne, H).torno([[r, 0], [r, 0.07], [r * 0.86, 0.07]], 14, { suave: 0 }); o.de(na, H).torno([[r * 0.88, 0.09], [0, 0.09]], 14, { suave: 0 }); o.de(cr, H); for (const [a, b] of [[[-0.44, 0.02], [-0.12, 0.32]], [[-0.12, 0.32], [0.46, -0.34]]]) { const w = 0.15, d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / d) * w, nz = ((b[0] - a[0]) / d) * w; o.tronco([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]].map((q) => q.map((v) => v * r)), [[0.05, 0], [0.16, 0]]); } };
    K.de(cr, H).caja(-X + 0.12, Y1 - 0.05, 2.1, X - 0.12, Y1 + 0.03, Z1 - 0.02, { sin: 'y-' }); K.en(lugar(0, Y1, 0.98), (o) => sello(o, 1)); for (const s of [-1, 1]) K.en(lugar(s * (X + 0.05), (Y0 + Y1) / 2 + 0.08, 1.55, { gz: (-s * Math.PI) / 2, gy: 0 }), (o) => sello(o, 0.66));
    K.modelo('HSN_explorador', { en: K.sobre('HSN_explorador', 'Torre', [0, 1.98, -1.05], { e: 1.3 }), cuelga: 'Chasis', solo: ['Torre'], pre: 'm_' });
  },
  bando: (p, n) => p[1] > Y0 + 0.17 && ((n[1] > 0.6 && p[1] > Y1 + 0.01 && p[2] > 2.1 && Math.abs(p[0]) < X - 0.13) || (n[2] > 0.6 && p[2] > Z1 - 0.03 && p[1] < Y1 - 0.05 && Math.abs(p[0]) < X - 0.1)),
  piezas: { casco: 'Chasis', torre: 'm_Torre', canon: 'm_Cuna', culata: 'm_Tubo', boca: [['m_Tubo', 0, 0, -0.62]], rueda: 'Eje_00', retro: 0.1, resorte: [62, 7, 1] },
};
