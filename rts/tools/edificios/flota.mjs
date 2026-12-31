/**
 * Los tres barcos de guerra (plan/AGUA.md, parte 9): iguales para las diez, con el color de cada una. Van en mar.json con lo demás del agua (mar.mjs los suma a sus PLANOS), con las pinturas comunes.
 * Desde la cámara de juego se los ve de arriba y de costado, a 70 metros: lo que los distingue es la planta y lo que asoma. La Escolta, flaca y con el palo del radar que da vueltas; el Submarino, un cigarro negro con la
 * torre en el medio; el Crucero, ancho, con tres torres de dos caños y dos chimeneas. El color va en la cubierta y en los techos, que es lo que mira la cámara, y no en los costados.
 * La proa mira a +z y la flotación va en y = 0. Todas las torres (partes `torre` y `canon`) giran juntas hacia donde apunta; la de popa va con `espejo`, que la lleva la vista (barcos.js), para que en descanso mire para atrás.
 */
import { lugar, mastil, poli, reticulado } from './muebles.mjs';
const { sin, cos, PI, max } = Math;

/** Media manga a cada altura del largo, de popa a proa: `popa` y `punta`, cuánto le queda en cada extremo. */
const planta = (l, b, { popa = 0.7, punta = 0.03, medio = 0.42, n = 7, filo = 0.85 } = {}) => {
  const P = []; for (let i = 0; i <= n; i++) { const t = i / n, w = t < medio ? popa + (1 - popa) * sin((t / medio) * PI / 2) : max(punta, cos(((t - medio) / (1 - medio)) * PI / 2) ** filo); P.push([(b / 2) * w, -l / 2 + t * l]); } return [...P, ...P.slice().reverse().map(([x, z]) => [-x, z])];
};
/** Casco de fierro: el fondo oscuro, los costados de chapa, el filo del color del bando y la cubierta. `y`: [quilla, flotación, cubierta]. */
function casco(o, l, b, [q, f, c], d = {}) {
  const O = planta(l, b, d); o.pone('viga', { tono: 0.8 }).tronco(O, [[q, b * 0.22], [f, b * 0.05]], { sin: 'y+y-', suave: 40 }); o.pone('zinc', { tono: 0.95 }).tronco(O, [[f, b * 0.05], [c - 0.22, 0]], { sin: 'y+y-', suave: 40 });
  o.pone('bando').tronco(O, [[c - 0.22, 0], [c + 0.08, 0], [c + 0.08, b * 0.05], [c, b * 0.055]], { sin: 'y+y-', suave: 40 }); o.pone('obra', { tono: 0.62 }).tronco(O, [[c - 0.02, b * 0.055], [c, b * 0.055]], { sin: 'y-' });
}
/** Una torre con sus caños, armada mirando a +z en (0, y, z). `e`: tamaño. */
function torre(p, z, y, e, { canos = [-0.32, 0.32], largo = 2.6, clase = ['torre', 'canon'], techo = 'bando', eje = 1 } = {}) {
  p.pone('viga').en(lugar(0, y, z), (o) => o.torno([[0.95 * e, -0.05], [0.95 * e, 0.14 * e], [0, 0.14 * e]], 10));
  p.parte(clase[0], [0, y, z], () => p.en(lugar(0, y + 0.12 * e, z, { e: [e, e, e] }), (o) => { o.pone('zinc', { tono: 0.8 }).tronco([[-0.85, -0.85], [0.85, -0.85], [0.95, 0.2], [0.6, 0.95], [-0.6, 0.95], [-0.95, 0.2]], [[0, 0], [0.6, 0.12]], { sin: 'y-y+' }); o.pone(techo).tronco([[-0.74, -0.74], [0.74, -0.74], [0.83, 0.2], [0.5, 0.83], [-0.5, 0.83], [-0.83, 0.2]], [[0.6, 0], [0.7, 0.1]], { sin: 'y-' }); }), { eje });
  p.parte(clase[1], [0, y, z], () => { for (const x of canos) { p.pone('viga', { tono: 1.2 }).barra([x * e, y + 0.42 * e, z + 0.8 * e], [x * e, y + 0.5 * e, z + (0.8 + largo) * e], 0.1 * e, 6); p.pone('viga', { tono: 0.6 }).barra([x * e, y + 0.49 * e, z + (0.5 + largo) * e], [x * e, y + 0.5 * e, z + (0.85 + largo) * e], 0.14 * e, 6); } }, { eje });
}
const ojos = (p, x0, x1, y, z, e = 0.05) => p.pone('viga', { tono: 0.5 }).caja(x0, y, z, x1, y + 0.32, z + e, { sin: 'z-' });
/** Chimenea echada para atrás, con su faja del color del bando. */
function chimenea(p, y, z, h, r) { p.en(lugar(0, y, z, { gx: -0.12 }), (o) => { o.pone('zinc', { tono: 0.75 }).tronco(poli(8, r, PI / 8, r * 1.35), [[0, 0], [h, 0.04]], { sin: 'y-y+' }); o.pone('bando').tronco(poli(8, r * 1.05, PI / 8, r * 1.42), [[h * 0.52, 0], [h * 0.82, 0]], { sin: 'y-y+' }); o.pone('viga', { tono: 0.45 }).tronco(poli(8, r * 1.08, PI / 8, r * 1.45), [[h - 0.04, 0], [h + 0.12, 0]], { sin: 'y-' }); }); }

export const PLANOS = {
  /** La Escolta: 11 metros, flaca y de proa fina. Los cuatro caños al cielo adelante, el puente, el palo de reticulado con el radar y los tambores contra submarinos a popa. */
  escolta(p) {
    casco(p, 11, 2.9, [-0.7, 0.1, 1.0], { popa: 0.78, medio: 0.36, filo: 0.95 });
    // proa: el color del bando en la cubierta, a lo ancho, para que se lea de arriba
    p.pone('bando').tronco(planta(11, 2.9, { popa: 0.78, medio: 0.36, filo: 0.95 }).filter(([, z]) => z > 3.0).map(([x, z]) => [x * 0.88, z - 0.12]), [[1.0, 0], [1.05, 0.02]], { sin: 'y-' });
    p.pone('zinc').caja(-0.85, 1.0, -1.9, 0.85, 1.95, 0.9, { sin: 'y-' }); p.pone('zinc', { tono: 1.1 }).caja(-0.95, 1.95, -0.35, 0.95, 2.75, 0.75, { sin: 'y-' }); ojos(p, -0.85, 0.85, 2.25, 0.75); for (const s of [-1, 1]) p.pone('viga', { tono: 0.5 }).caja(s * 0.95 - 0.03, 2.25, -0.2, s * 0.95 + 0.03, 2.57, 0.65, { sin: '' }); p.pone('bando').caja(-1.1, 2.75, -0.5, 1.1, 2.88, 0.95, { bisel: 0.05 });
    chimenea(p, 1.9, -1.35, 0.95, 0.36);
    p.pone('viga', { tono: 1.5 }); reticulado(p, [0, 2.85, -0.1], [0, 5.3, -0.1], 0.42, 0.8, 0.045); p.parte('gira', [0, 5.3, -0.1], () => { p.pone('viga', { tono: 1.5 }).barra([0, 5.3, -0.1], [0, 5.65, -0.1], 0.07, 4); p.en(lugar(0, 5.75, -0.1, { gx: -0.2 }), (o) => { o.pone('zinc', { tono: 1.3 }).caja(-1.15, -0.24, -0.04, 1.15, 0.24, 0.05, { sin: '' }); o.pone('bando').caja(-1.16, -0.08, 0.04, 1.16, 0.08, 0.08, { sin: 'z-' }); }); }, { eje: 1, v: 1.7 });
    torre(p, 2.75, 1.05, 0.92, { canos: [-0.42, -0.15, 0.15, 0.42], largo: 1.75 }); p.boca(0, 1.55, 2.45);
    // popa: los tambores en sus rieles
    p.pone('viga', { tono: 1.2 }); for (const s of [-1, 1]) p.caja(s * 0.62 - 0.06, 1.0, -5.0, s * 0.62 + 0.06, 1.14, -2.6, { sin: 'y-' }); for (const z of [-4.6, -4.05, -3.5, -2.95]) for (const s of [-1, 1]) p.en(lugar(s * 0.62, 1.36, z, { gz: PI / 2 }), (o) => o.pone(z < -4 ? 'cano' : 'viga', { tono: 1.1 }).cilindro(0.24, -0.34, 0.34, 7, { abajo: true }));
    p.fino(() => { p.pone('viga', { tono: 1.4 }); for (const s of [-1, 1]) for (const z of [-2.2, 1.6]) p.barra([s * 1.2, 1.0, z], [s * 1.2, 1.5, z], 0.035, 3); p.pone('bolsa').en(lugar(1.05, 1.5, -1.2), (o) => o.torno([[0.24, -0.2], [0.24, 0.2], [0, 0.22]], 6)); p.pone('foco').en(lugar(0, 2.95, 0.75), (o) => o.torno([[0, 0], [0.12, 0.1], [0, 0.24]], 5)); });
    mastil(p, 0, 1.0, -5.2, 1.7, { palo: 'viga', ancho: 0.85, caida: 0.5, r: 0.04 });
  },

  /** El Submarino, a flote: 11 metros de cigarro oscuro que apenas asoma, la torre con el techo del bando, los timones y el periscopio. La vista lo baja casi del todo cuando está escondido. */
  submarino(p) {
    const n = 10, L = [[-5.5, 0.12], [-4.6, 0.55], [-3, 0.98], [-0.8, 1.15], [1.8, 1.15], [3.8, 0.98], [5, 0.6], [5.5, 0.16]];   // [z, radio]
    const A = L.map(([z, r]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + PI / n; return p.v([sin(a) * r, -0.42 + cos(a) * r * 0.92, z]); })); p.pone('viga', { tono: 0.72 }); for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.q(A[k][i], A[k + 1][i], A[k + 1][j], A[k][j], 60); }
    // la cubierta, angosta, con el lomo del color del bando adelante y atrás
    p.pone('tablon', { tono: 0.5 }).tronco(planta(9.6, 1.0, { popa: 0.35, punta: 0.2 }), [[0.3, 0], [0.62, 0.06]], { sin: 'y-' }); p.pone('bando'); p.caja(-0.42, 0.6, 2.15, 0.42, 0.68, 3.35, { sin: 'y-' }); p.caja(-0.42, 0.6, -3.1, 0.42, 0.68, -2.0, { sin: 'y-' });
    // la torre: afinada, con su balcón atrás
    const T = [[0.42, -1.35], [0.52, -0.4], [0.42, 0.75], [0, 1.25], [-0.42, 0.75], [-0.52, -0.4], [-0.42, -1.35]].map(([x, z]) => [x, z + 0.1]).reverse();
    p.pone('viga', { tono: 0.95 }).tronco(T, [[0.55, 0], [1.95, 0.05]], { sin: 'y-y+' }); p.pone('bando').tronco(T, [[1.72, 0.0], [2.0, 0.03], [2.02, 0.1]], { sin: 'y-' }); p.pone('viga', { tono: 0.8 }).caja(-0.5, 0.95, -2.0, 0.5, 1.05, -1.1, { sin: '' });
    p.pone('viga', { tono: 1.4 }).barra([0, 1.95, 0.25], [0, 3.35, 0.25], 0.075, 5).barra([0, 3.28, 0.25], [0, 3.28, 0.55], 0.09, 5); p.barra([0.16, 1.95, -0.35], [0.16, 2.9, -0.35], 0.05, 4);
    p.fino(() => { p.pone('viga', { tono: 1.3 }).barra([0, 1.9, 1.1], [0, 0.7, 4.6], 0.02, 3, { puntas: false }).barra([0, 1.95, -1.2], [0, 0.62, -4.5], 0.02, 3, { puntas: false }); for (const s of [-1, 1]) p.barra([s * 0.48, 1.05, -1.95], [s * 0.48, 1.45, -1.95], 0.03, 3); });
    p.pone('viga', { tono: 0.9 }); for (const s of [-1, 1]) { p.caja(s > 0 ? 0.6 : -1.75, -0.3, 3.7, s > 0 ? 1.75 : -0.6, -0.2, 4.4, { sin: '' }); p.caja(s > 0 ? 0.2 : -1.5, -0.4, -5.1, s > 0 ? 1.5 : -0.2, -0.3, -4.5, { sin: '' }); } p.caja(-0.05, -1.3, -5.35, 0.05, 0.55, -4.75, { sin: '' }); p.boca(0, -0.5, 5.6);
  },
  /** Lo que se le ve al Submarino escondido, además de su sombra: el periscopio con su punta clara. */
  periscopio(p) { p.pone('viga', { tono: 1.6 }).barra([0, -1.4, 0], [0, 0.85, 0], 0.075, 5); p.barra([0, 0.8, 0], [0, 0.8, 0.34], 0.095, 5); p.pone('foco').caja(-0.05, 0.74, 0.33, 0.05, 0.86, 0.37, { sin: '' }); },
  /** El torpedo, que la vista lleva a un palmo del agua. */
  torpedo(p) { p.pone('viga', { tono: 1.3 }).en(lugar(0, 0, 0, { gx: PI / 2 }), (o) => o.torno([[0.03, -1.15], [0.2, -0.8], [0.2, 0.75], [0, 1.1]], 6, { suave: 60 })); p.pone('cano').en(lugar(0, 0, 0, { gx: PI / 2 }), (o) => o.torno([[0.21, 0.5], [0.21, 0.76], [0, 1.12]], 6, { suave: 60 })); p.pone('viga').caja(-0.4, -0.02, -1.1, 0.4, 0.02, -0.8, { sin: '' }); },

  /** El Crucero: 15 metros, ancho. Dos torres a proa, una detrás y más alta que la otra, y una a popa; el castillo escalonado, las dos chimeneas y el palo. */
  crucero(p) {
    const O = { popa: 0.72, medio: 0.45, filo: 0.8, n: 8 }; casco(p, 15.4, 4.5, [-0.95, 0.15, 1.35], O); p.pone('zinc', { tono: 0.9 }).tronco(planta(9.4, 3.1, { popa: 0.8, punta: 0.45, medio: 0.5 }), [[1.35, 0], [1.95, 0.03]], { sin: 'y-y+' }); p.pone('obra', { tono: 0.7 }).tronco(planta(9.4, 3.1, { popa: 0.8, punta: 0.45, medio: 0.5 }), [[1.9, 0.03], [1.96, 0.05]], { sin: 'y-' });
    p.pone('bando').tronco(planta(15.4, 4.5, O).filter(([, z]) => z > 5.9).map(([x, z]) => [x * 0.86, z - 0.18]), [[1.35, 0], [1.41, 0.02]], { sin: 'y-' }); p.pone('bando').caja(-1.35, 1.35, -7.25, 1.35, 1.4, -6.5, { sin: 'y-' });
    // el castillo
    p.pone('zinc').tronco(planta(3.9, 2.5, { popa: 0.9, punta: 0.5 }).map(([x, z]) => [x, z + 0.25]), [[1.95, 0], [3.0, 0.04]], { sin: 'y-y+' }); p.pone('bando').tronco(planta(3.9, 2.5, { popa: 0.9, punta: 0.5 }).map(([x, z]) => [x * 1.05, z * 1.03 + 0.25]), [[3.0, 0], [3.12, 0]], { sin: '' });
    p.pone('zinc', { tono: 1.12 }).caja(-1.0, 3.1, 0.1, 1.0, 3.95, 1.45, { sin: 'y-' }); ojos(p, -0.9, 0.9, 3.42, 1.45); for (const s of [-1, 1]) p.pone('viga', { tono: 0.5 }).caja(s - 0.03, 3.42, 0.25, s + 0.03, 3.74, 1.35, { sin: '' }); p.pone('bando').caja(-1.55, 3.95, -0.05, 1.55, 4.08, 1.6, { bisel: 0.05 });
    p.parte('torre', [0, 4.08, 0.75], () => p.pone('zinc', { tono: 0.8 }).caja(-1.25, 4.15, 0.55, 1.25, 4.5, 0.95, { sin: '' }));                                                       // el telémetro, que mira a donde apunta
    p.pone('viga', { tono: 1.5 }); reticulado(p, [0, 3.1, -0.45], [0, 6.3, -0.45], 0.5, 1, 0.05); p.barra([-1.0, 5.4, -0.45], [1.0, 5.4, -0.45], 0.05, 4); p.barra([0, 6.3, -0.45], [0, 7.1, -0.45], 0.05, 4);
    chimenea(p, 1.95, -1.75, 2.0, 0.55); chimenea(p, 1.95, -3.15, 1.75, 0.5);
    torre(p, 4.75, 1.4, 1.12, { canos: [-0.4, 0.4], largo: 2.3 }); torre(p, 2.95, 2.1, 1.0, { canos: [-0.4, 0.4], largo: 2.3 }); torre(p, -5.1, 1.4, 1.12, { canos: [-0.4, 0.4], largo: 2.3, clase: ['espejo', 'espejo'] }); p.boca(0, 1.96, 3.5);
    // botes a los costados, anclas y la bandera
    p.fino(() => { for (const s of [-1, 1]) for (const z of [-1.9, -3.3]) p.en(lugar(s * 1.5, 2.25, z), (o) => { o.pone('tablon').tronco(planta(1.25, 0.5, { n: 4 }), [[-0.2, 0.1], [0.08, 0]], { sin: '' }); }); p.pone('viga', { tono: 1.4 }); for (const s of [-1, 1]) for (const z of [-6, 1.2, 4.9]) p.barra([s * 1.8, 1.35, z], [s * 1.8, 1.85, z], 0.04, 3); p.pone('foco').en(lugar(0, 7.1, -0.45), (o) => o.torno([[0, 0], [0.11, 0.1], [0, 0.24]], 5)); });
    mastil(p, 0, 1.35, -7.35, 2.4, { palo: 'viga', ancho: 1.15, caida: 0.7, r: 0.05 });
  },
};
