/**
 * Lo del agua (plan/AGUA.md, parte 11): el Astillero, el Pesquero, con qué cruza la tropa y lo que se junta en el mar. Va en un archivo aparte (public/campo/mar.json)
 * que baja sólo en un mapa con agua, y se pinta con las pinturas comunes, que ya bajaron: no suma ninguna hoja. Todo mira a +z (la proa, y el lado del Astillero que da al agua).
 *   node tools/edificios/convertir.mjs mar --sin-pinturas
 * PLANOS: comunes a las diez. El color sale de la pintura `bando`, que toma el que le diga la vista: el del bando en el Astillero y los barcos, el del recurso en la carga y las boyas.
 * remate: la casilla del capataz de cada facción, con las pinturas de ella (se dibuja encima del cuerpo común, en el mismo lugar). Cada una trae la suya en su archivo (`REMATE`).
 */
import { PLANOS as FLOTA } from './flota.mjs';
import { azar, cajon, lugar, mastil, poli, reticulado, ronda, tambor, techo } from './muebles.mjs';
const { sin, cos, PI, max } = Math;

/** Planta de un casco: popa en -l/2 y proa en +l/2. `popa`: cuánto de la manga le queda atrás; `punta`: lo mismo adelante. */
const planta = (l, b, { popa = 0.72, n = 5, punta = 0.07, medio = 0.4 } = {}) => {
  const P = []; for (let i = 0; i <= n; i++) { const t = i / n, w = t < medio ? popa + (1 - popa) * sin((t / medio) * PI / 2) : max(punta, cos(((t - medio) / (1 - medio)) * PI / 2) ** 0.8); P.push([(b / 2) * w, -l / 2 + t * l]); }
  return [...P, ...P.slice().reverse().map(([x, z]) => [-x, z])];
};
/** Un casco entero: obra viva oscura, banda del color del bando con su regala, y la cubierta de tablones. `y`: [quilla, flotación, regala, cubierta]. */
function casco(o, l, b, y, d = {}) {
  const O = planta(l, b, d), g = b * 0.065;
  o.pone('viga').tronco(O, [[y[0], b * 0.2], [y[1], b * 0.05]], { sin: 'y+y-', suave: 40 });
  o.pone('bando').tronco(O, [[y[1], b * 0.05], [y[2], 0], [y[2], g], [y[3], g * 1.25]], { sin: 'y+y-', suave: 40 });
  o.pone('tablon').tronco(O, [[y[3] - 0.02, g * 1.25], [y[3], g * 1.25]], { sin: 'y-' });
}
/** Pez chato, visto de arriba: se dibuja apenas sobre el agua, oscuro, y parece que va por abajo. */
const sombraDePez = (o, l, w) => o.tapa([[0, 0, l], [w, 0, l * 0.15], [w * 0.25, 0, -l * 0.62], [w * 0.8, 0, -l], [-w * 0.8, 0, -l], [-w * 0.25, 0, -l * 0.62], [-w, 0, l * 0.15]]);

/**
 * Dónde va cada cosa del Astillero, para que el remate de cada facción caiga en su lugar. La cámara lo ve casi siempre de atrás (el agua queda lejos), así que nada alto tapa la grada:
 * la grada con su casco va al aire a la izquierda, de punta a punta; a la derecha, de atrás para adelante, el taller bajo, la casilla del capataz, la grúa y el cañón, que es el que mira al agua.
 */
const A = { y: 0.45, grada: -3.6, casilla: [3.75, 0.25], grua: [0.3, 3.0], torre: [3.95, 4.05] };

export const PLANOS = {
  ...FLOTA,                                            // los tres barcos de guerra, en su archivo
  astillero(p) {
    const { y: Y, grada: GX } = A, G = 0.26;
    p.pone('obra').losa(11.7, 11.7, Y, { n: 4, hondo: 3.4 });
    // el taller: chapa sobre un zócalo de ladrillo y la bóveda del color del bando, con la boca hacia la grada
    const W = 1.75, L = 3.05, H = 3.0, arco = (r, s, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [cos(a) * r, H + sin(a) * s]; });
    p.en(lugar(2.6, 0, -3.85, { gy: PI / 2 }), (o) => {
      o.pone('zinc'); o.caja(-W, Y, -L, -W + G, H, L); o.caja(W - G, Y, -L, W, H, L); o.caja(-W + G, Y, L - G, W - G, H, L);
      o.pone('ladrillo'); o.caja(-W - 0.07, Y, -L - 0.07, -W + G + 0.07, Y + 0.9, L + 0.07); o.caja(W - G - 0.07, Y, -L - 0.07, W + 0.07, Y + 0.9, L + 0.07); o.caja(-W, Y, L - G, W, Y + 0.9, L + 0.07);
      o.pone('viga').caja(-W + G, Y, -L, W - G, Y + 0.03, L - G, { sin: 'y-x-x+z-z+' });
      o.pone('bando').perfil([...arco(W + 0.3, 1.45), ...arco(W + 0.08, 1.25).reverse()], -L - 0.45, L + 0.3, { cerrado: true, suave: 40 });
      o.pone('zinc').perfil(arco(W + 0.08, 1.25), L - G, L, { cerrado: true, suave: 0 }); o.perfil(arco(W + 0.08, 1.25), -L, -L + G, { cerrado: true, suave: 0 });
      o.fino(() => { o.pone('viga'); for (const s of [-W + G, W - G]) o.caja(s - 0.09, Y, -L - 0.1, s + 0.09, H, -L + 0.02); o.caja(-W + G, H - 0.25, -L - 0.1, W - G, H, -L + 0.02); o.pone('foco').caja(-0.4, H - 0.36, -L - 0.26, 0.4, H - 0.25, -L - 0.08, { sin: 'y+' }); });
    });
    // la grada: tablones y rieles que bajan al agua, y en la cuna un casco a medio hacer entre puntales
    p.en(lugar(GX, 1.05, 0.3, { gx: 0.052 }), (o) => {
      o.pone('tablon').caja(-1.8, -0.14, -5.75, 1.8, 0, 5.6, { sin: '' }); o.pone('viga'); for (const s of [-1, 1]) o.caja(s * 1.0 - 0.08, 0, -5.75, s * 1.0 + 0.08, 0.1, 5.6);
      o.en(lugar(0, 0.62, -1.1), (c) => { casco(c, 6.6, 2.5, [-0.5, 0.05, 0.8, 0.62]); c.pone('viga'); for (const z of [-2.2, 0, 1.8]) c.caja(-1.15, -0.52, z - 0.13, 1.15, -0.3, z + 0.13); c.pone('cano').barra([0, 0.6, -0.8], [0, 2.3, -0.8], 0.06, 4); c.pone('zinc').caja(-0.7, 0.62, -2.9, 0.7, 1.25, -1.6); });
      o.fino(() => { o.pone('cano'); for (const z of [-3.4, -1.2, 1.0]) for (const s of [-1, 1]) o.barra([s * 1.7, 0, z], [s * 1.28, 1.3, z], 0.05, 4, { puntas: false }); o.pone('tablon'); for (const s of [-1, 1]) o.caja(s * 1.72 - 0.22, 0.86, -3.9, s * 1.72 + 0.22, 0.92, 1.3, { sin: '' }); });
    });
    p.pone('obra'); for (const z of [-4.6, -1.5, 1.6, 4.6]) p.caja(GX - 1.55, Y, z - 0.2, GX + 1.55, 1.05 - 0.14 + (0.3 - z) * 0.052, z + 0.2, { sin: 'y-y+' });
    // el cañón, en su torre de hormigón: le tira a lo que venga por el agua
    const [TX, TZ] = A.torre, TY = 3.1;
    p.pone('obra').en(lugar(TX, 0, TZ), (o) => o.tronco(poli(8, 1.7), [[Y, 0], [TY - 0.5, 0.22], [TY - 0.5, 0.05], [TY, 0.05]]));
    p.fino(() => p.pone('bolsa').en(lugar(TX, TY, TZ), (o) => o.torno([[1.65, 0], [1.67, 0.45], [1.32, 0.5], [1.27, 0]], 8, { suave: 0 })));
    p.parte('torre', [TX, TY, TZ], () => p.en(lugar(TX, TY, TZ), (o) => { o.pone('zinc').torno([[1.0, 0], [1.0, 0.55], [0.8, 0.95]], 8, { suave: 0 }); o.pone('bando').torno([[0.8, 0.95], [0.62, 1.08], [0, 1.1]], 8, { suave: 0 }); o.pone('viga').caja(-0.42, 0.3, 0.75, 0.42, 0.85, 1.2); }));
    p.parte('canon', [TX, TY, TZ], () => p.pone('viga').barra([TX, TY + 0.58, TZ + 1.1], [TX, TY + 0.62, TZ + 3.2], 0.15, 6, { r1: 0.12 }).barra([TX, TY + 0.62, TZ + 2.9], [TX, TY + 0.62, TZ + 3.35], 0.2, 6)); p.boca(0, TY + 0.62, 3.4);
    // la grúa de puerto, entre la grada y el muelle: la pluma da vueltas mientras hay un barco en obra
    const [MX, GZ] = A.grua, GY = 7.4;
    p.pone('obra').caja(MX - 0.8, Y, GZ - 0.8, MX + 0.8, Y + 1.1, GZ + 0.8, { bisel: 0.12 }); p.pone('cano'); reticulado(p, [MX, Y + 1.1, GZ], [MX, GY, GZ], 0.8, 1.5, 0.08);
    p.parte('trabaja', [MX, GY, GZ], () => {
      p.pone('cano'); reticulado(p, [MX - 4.6, GY + 0.55, GZ], [MX + 2.0, GY + 0.35, GZ], 0.55, 1.3, 0.06); p.barra([MX, GY, GZ], [MX, GY + 1.9, GZ], 0.11, 4); p.barra([MX, GY + 1.85, GZ], [MX - 4.4, GY + 0.75, GZ], 0.035, 3); p.barra([MX, GY + 1.85, GZ], [MX + 1.9, GY + 0.6, GZ], 0.035, 3);
      p.pone('obra').caja(MX + 1.5, GY - 0.2, GZ - 0.55, MX + 2.5, GY + 0.75, GZ + 0.55, { sin: '' }); p.pone('bando').caja(MX - 1.0, GY - 0.75, GZ - 0.6, MX + 0.1, GY + 0.3, GZ + 0.6, { sin: '' });
      p.pone('viga').barra([MX - 4.1, GY + 0.3, GZ], [MX - 4.1, GY - 2.9, GZ], 0.035, 3); p.pone('tablon').caja(MX - 4.7, GY - 3.4, GZ - 0.4, MX - 3.5, GY - 2.9, GZ + 0.4, { sin: '' });
    }, { eje: 1, v: 0.3 });
    // lo que hay en un muelle: norays, cajones, tambores, tablas apiladas y la bandera
    p.fino(() => { p.pone('viga'); for (const [x, z] of [[5.3, 1.9], [1.6, 5.4], [-1.2, 5.4], [5.3, -1.4]]) p.en(lugar(x, Y, z), (o) => o.torno([[0.16, 0], [0.14, 0.4], [0.24, 0.45], [0.2, 0.55], [0, 0.58]], 6)); p.pone('tablon').caja(-1.1, Y, -1.6, -0.3, Y + 0.5, 1.2, { sin: 'y-' }); });
    cajon(p, 1.2, Y, 0.3, 0.9, 0.3); cajon(p, 1.3, Y, -0.75, 0.7, -0.4); tambor(p, 1.7, Y, 4.6, 'cano'); tambor(p, 1.1, Y, 4.75, 'viga'); tambor(p, 0.2, Y, -1.4, 'cano');
    mastil(p, -5.45, Y, -5.45, 7.2, { palo: 'cano', ancho: 1.8, r: 0.09 });
  },

  /** Un tramo de muelle, de 0 a 4 en z y con la tabla en y = 0: la vista los pone en fila del Astillero al agua, y los pilotes bajan hasta donde haga falta. */
  muelle(p) {
    p.pone('tablon').caja(-1.25, -0.15, -0.04, 1.25, 0, 4.04, { sin: '' }); p.pone('viga');
    for (const s of [-1, 1]) { p.caja(s * 1.1 - 0.1, -0.38, 0, s * 1.1 + 0.1, -0.15, 4, { sin: 'y+' }); p.barra([s * 1.1, -3.8, 0.5], [s * 1.1, s > 0 ? 0.55 : -0.1, 0.5], 0.14, 5); p.barra([s * 1.1, -3.8, 2.6], [s * 1.1, -0.1, 2.6], 0.14, 5); }
    p.fino(() => { p.barra([-1.1, -1.5, 0.5], [1.1, -0.5, 0.5], 0.06, 3, { puntas: false }); p.barra([-1.1, -0.5, 2.6], [1.1, -1.5, 2.6], 0.06, 3, { puntas: false }); });
  },

  /** El Pesquero: 6,6 m de barquito con la caseta a popa, el palo con la pluma y la red colgando. La línea de flotación va en y = 0. */
  pesquero(p) {
    casco(p, 6.6, 2.7, [-0.6, 0.08, 0.86, 0.6]);
    p.pone('zinc').caja(-0.82, 0.6, -2.65, 0.82, 1.95, -0.95); p.pone('viga'); p.caja(-0.7, 1.3, -0.97, 0.7, 1.75, -0.91, { sin: '' }); for (const s of [-1, 1]) p.caja(s * 0.8 - 0.04, 1.3, -2.3, s * 0.8 + 0.04, 1.75, -1.2, { sin: '' });
    p.pone('bando').caja(-0.98, 1.95, -2.8, 0.98, 2.1, -0.72, { bisel: 0.06 });
    p.pone('viga').en(lugar(0.42, 2.08, -2.25), (o) => o.cilindro(0.15, 0, 0.62, 6)); p.pone('bando').en(lugar(0.42, 2.5, -2.25), (o) => o.cilindro(0.17, 0, 0.12, 6));
    p.pone('cano').barra([0, 0.6, -0.55], [0, 3.7, -0.55], 0.07, 5, { r1: 0.05 }).barra([0, 3.25, -0.55], [0, 2.3, 2.3], 0.05, 4);
    p.pone('bolsa').en(lugar(0, 1.15, 2.25), (o) => o.torno([[0, 0], [0.42, 0.42], [0.3, 0.95], [0.04, 1.15]], 6));
    p.pone('foco').en(lugar(0, 3.7, -0.55), (o) => o.torno([[0, 0], [0.1, 0.1], [0, 0.22]], 4));
    p.fino(() => { p.pone('viga'); for (const s of [-1, 1]) for (const z of [-1.4, 0.7]) p.en(lugar(s * 1.36, 0.45, z, { gz: PI / 2 }), (o) => o.cilindro(0.24, -0.09, 0.09, 6, { abajo: true })); p.pone('viga').barra([0, 3.6, -0.55], [0, 2.1, -2.7], 0.02, 3, { puntas: false }).barra([0, 2.3, 2.3], [0, 0.95, 3.2], 0.02, 3, { puntas: false }); });
    cajon(p, -0.6, 0.6, -0.1, 0.55, 0.2); cajon(p, 0.62, 0.6, 0.15, 0.5, -0.3);
  },
  /** Lo que lleva encima: el montón en la cubierta de proa, del color de lo que pescó. Con el pie en y = 0: la vista lo sube a la cubierta y lo achata según la carga. */
  pesca(p) {
    p.pone('bando').tronco(poli(7, 0.95, 0.3, 1.25), [[0, 0], [0.35, 0.12], [0.62, 0.4], [0.72, 0.75]], { suave: 50 });
    p.pone('tablon'); for (const [x, z, g] of [[-0.8, -0.9, 0.3], [0.75, -1.0, -0.2], [0.85, 0.95, 0.5]]) p.en(lugar(x, 0, z, { gy: g }), (o) => o.caja(-0.3, 0, -0.3, 0.3, 0.42, 0.3));
  },
  /** La red echada: un arco de boyitas al costado, mientras pesca. */
  red(p) { p.pone('cano'); ronda(7, (a, i) => p.en(lugar(sin(a * 0.5 - 0.9) * 2.6, 0, cos(a * 0.5 - 0.9) * 2.6 - 0.4), (o) => o.torno([[0, -0.1], [0.17, 0.04], [0, 0.2]], 5))); },

  /** El gomón de la tropa de a pie: el tubo del color del bando, el piso oscuro y el motorcito atrás. */
  gomon(p) {
    const O = planta(3.7, 2.05, { popa: 0.92, n: 4, punta: 0.34, medio: 0.5 });
    p.pone('bando').tronco(O, [[-0.2, 0.34], [0.12, 0.02], [0.4, 0], [0.52, 0.2], [0.42, 0.42], [0.14, 0.5]], { sin: 'y+y-', suave: 60 });
    p.pone('viga').tronco(O, [[0.12, 0.5], [0.14, 0.5]], { sin: 'y-' }); p.caja(-0.2, 0.25, -2.12, 0.2, 0.95, -1.72);
    p.fino(() => p.pone('tablon').caja(-0.55, 0.14, -0.2, 0.55, 0.36, 0.1));
  },
  /** El pontón de los vehículos: dos flotadores del color del bando, la cubierta de tablones y las rampas levantadas. Hecho a la medida del tanque (la vista lo agranda o lo achica). */
  ponton(p) {
    p.pone('bando'); for (const s of [-1, 1]) p.caja(s * 1.6 - 0.62, -0.4, -3.9, s * 1.6 + 0.62, 0.26, 3.9, { bisel: 0.14, sin: '' });
    p.pone('tablon').caja(-2.15, 0.26, -3.4, 2.15, 0.4, 3.4); p.pone('viga'); for (const z of [-2.6, 0, 2.6]) p.caja(-2.2, 0.1, z - 0.12, 2.2, 0.27, z + 0.12, { sin: 'y+' });
    for (const s of [-1, 1]) p.en(lugar(0, 0.4, s * 3.4, { gx: -s * 0.5 }), (o) => o.pone('tablon').caja(-1.7, -0.07, s > 0 ? 0 : -1.1, 1.7, 0.03, s > 0 ? 1.1 : 0, { sin: '' }));
    p.fino(() => { p.pone('cano'); for (const s of [-1, 1]) for (const z of [-3.2, 3.2]) p.barra([s * 2.05, 0.4, z], [s * 2.05, 1.15, z], 0.05, 4); });
  },

  /** El cardumen: una ronda de peces chatos y oscuros. La vista pone tres, que giran para lados distintos. */
  cardumen(p) { const R = azar(5); p.pone('bando'); ronda(11, (a) => { const r = 1.3 + R() * 1.9; p.en(lugar(sin(a) * r, 0, cos(a) * r, { gy: a + PI / 2 + (R() - 0.5) * 0.5 }), (o) => sombraDePez(o, 0.5 + R() * 0.3, 0.17)); }); },
  /** El que salta: plateado, de costado. */
  pez(p) { p.pone('bando').en(lugar(0, 0, 0, { gx: PI / 2 }), (o) => o.torno([[0, -0.55], [0.12, -0.2], [0.15, 0.15], [0.03, 0.5]], 4, { suave: 60 })); p.tapa([[0, 0, -0.5], [0, 0.22, -0.8], [0, -0.22, -0.8]]).tapa([[0, 0, -0.5], [0, -0.22, -0.8], [0, 0.22, -0.8]]); },
  /** La gaviota, planeando: la vista la lleva en ronda sobre el cardumen. */
  gaviota(p) {
    p.pone('bando').barra([0, 0, -0.42], [0, 0.02, 0.4], 0.1, 4, { r1: 0.05 });
    for (const s of [-1, 1]) { const W = [[0, 0.04, 0.2], [s * 0.75, 0.22, 0.12], [s * 1.5, 0.1, -0.22], [s * 0.7, 0.18, -0.2], [0, 0.04, -0.2]]; p.tapa(s > 0 ? W : [...W].reverse()); p.tapa(s > 0 ? [...W].reverse() : W); }
  },
  /** Lo que todavía hay para sacar del casco hundido: chatarra que asoma. La vista pone varios alrededor y los va hundiendo. */
  rezago(p) {
    p.pone('zinc').en(lugar(0.5, -0.25, 0.4, { gz: 1.15, gy: 0.4 }), (o) => o.cilindro(0.34, 0, 0.95, 7, { abajo: true })); p.pone('bando').en(lugar(-0.55, -0.3, 0.5, { gx: -0.3, gy: 0.5 }), (o) => o.caja(-0.42, 0, -0.42, 0.42, 0.75, 0.42));
    p.pone('viga').barra([-0.3, -0.5, -0.5], [0.35, 1.1, -0.9], 0.07, 4).barra([0.3, -0.5, -0.7], [-0.5, 0.75, -0.6], 0.06, 4); p.en(lugar(0.1, -0.35, -0.2, { gx: 1.1, gz: 0.2 }), (o) => o.caja(-0.6, 0, -0.05, 0.6, 0.8, 0.05, { sin: '' }));
  },
  /** La salmuera: costras de sal que flotan y un par de conos. Blancas: el color lo pone la vista. */
  salina(p) {
    const R = azar(11); p.pone('bando'); ronda(5, (a, i) => { const r = i ? 1.15 + R() * 0.5 : 0; p.en(lugar(sin(a) * r, 0, cos(a) * r, { gy: R() * 3 }), (o) => o.tronco(poli(6, 0.5 + R() * 0.35, R(), 0.45 + R() * 0.3), [[-0.1, 0.06], [0.07, 0], [0.1, 0.08]])); });
    p.en(lugar(0.1, 0.08, 0.05), (o) => o.torno([[0.42, 0], [0.2, 0.42], [0, 0.55]], 6));
  },
  /** La boya que marca un campo de mar: la franja y el banderín, del color de lo que da. */
  boyamar(p) {
    p.pone('viga').torno([[0, -0.5], [0.5, -0.1], [0.55, 0.15]], 7); p.pone('bando').torno([[0.55, 0.15], [0.45, 0.5], [0.16, 0.62]], 7); p.pone('viga').torno([[0.16, 0.62], [0.1, 0.7], [0, 0.72]], 7);
    p.pone('cano').barra([0, 0.6, 0], [0, 2.5, 0], 0.045, 4); p.pone('bando').cartel([0, 1.85, 0], [0.85, 2.02, 0], [0.85, 2.3, 0], [0, 2.47, 0], { doble: true }); p.pone('foco').en(lugar(0, 2.5, 0), (o) => o.torno([[0, 0], [0.09, 0.09], [0, 0.2]], 4));
  },
};

/* ------------------------------------------------------------------ la casilla del capataz, a la manera de cada una */
const en = (p, f) => p.en(lugar(A.casilla[0], A.y, A.casilla[1]), f);
/** `remate(f)` planta ahí lo que trae cada facción en su archivo (`REMATE`, en tools/edificios/<facción>.mjs). */
export const remate = (f) => (p) => en(p, f);
