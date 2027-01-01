/** El Directorio: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs SHD --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs SHD obr --en /tmp/x */
import { lugar } from '../solidos.mjs';
import { liso, web } from '../obrero.mjs';
export const OBRERO = {
  cuerpo: 'asalto', casco: web(0x1f8a68), mas: [web(0xe9efe6), web(0xb8ffe0)], pantalon: web(0x2c3a38), lona: web(0x7d8a84), tiras: web(0xe9efe6),
  // casco de compuerta: un plato jade, chato y perfectamente redondo, con un aro blanco y una luz al medio, como la tapa de una válvula
  // (todo un mismo torno de veinte lados: con los aros apoyados encima, al achicar la malla se agujereaban)
  sombrero: (c) => { c.torno([[0.13, -0.05], [0.27, -0.04], [0.29, 0.0], [0.27, 0.035], [0.21, 0.06]], 20); c.de(10).torno([[0.21, 0.06], [0.135, 0.075]], 20); c.de(9).torno([[0.135, 0.075], [0.125, 0.11], [0.07, 0.125]], 20); c.de(11).torno([[0.07, 0.125], [0.045, 0.15], [0, 0.155]], 20); },
};
/** Lo del shooter lleva un sello que parece una letra: acá va el escudo, tres ondas en un aro. En las alas del Grulla, y chapa lisa en el plato de la Crecida (y del Cañón, que usa la misma arma). */
const JADE = web(0x1a6a50), BLANCO = web(0xe9efe6), CHAPA = web(0x5e6462), onda3 = (a, b, r) => { const d = Math.hypot(a, b) / r; if (d > 1) return null; return { c: (d > 0.8 && d < 0.94) || (d < 0.7 && [-0.36, 0, 0.36].some((y) => Math.abs(b / r - y - 0.09 * Math.sin((a / r) * 7)) < 0.075)) ? BLANCO : JADE }; };
const plato = (p, n, c) => (p[1] < 0.35 && n[1] > 0.5 && Math.hypot(p[0], p[2]) < 1.12 && Math.min(...c) > 0.2 ? { c: CHAPA } : undefined);
export const RETOCA = { nav: (p, n) => (Math.abs(n[1]) > 0.5 && Math.abs(p[0]) > 2 && onda3(Math.abs(p[0]) - 2.675, p[2] - 0.205, 0.5)) || undefined, art: plato, mg: plato };
/**
 * El Dragón del Canal, que se arrastra. El del shooter es un acelerador de 17 m que se planta para tirar: para andar por el mapa se le saca el caño y el resto se hace a mano, en cinco tramos que flotan a un palmo
 * del piso y ondulan. No tiene cara: la cabeza es una compuerta con una ranura encendida, y el caño le sale de la boca. Es la única que se dobla.
 */
const { sin, abs, PI } = Math, VERDE = web(0x175844), GRIS = web(0xb4beb4), OSCURO = web(0x26332f), LUZ = web(0x7dffd0), FILO = web(0x35e0a4);
/** Tramo de seis lados a lo largo de z: [z, alto del centro, medio ancho, medio alto]. Arriba y abajo son chatos. */
const vaina = (K, S, suave = 0) => {
  const P = S.map(([z, y, a, b]) => [[1, -0.1], [0.62, 1], [-0.62, 1], [-1, -0.1], [-0.7, -1], [0.7, -1]].map(([i, j]) => [i * a, y + j * b, z])), n = 6; for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; K.q(K.v(P[i][j]), K.v(P[i][k]), K.v(P[i + 1][k]), K.v(P[i + 1][j]), suave); }
  K.tapa([...P[0]].reverse()); K.tapa(P.at(-1));
};
export const BESTIA = {
  arma: (K) => {
    const raya = (p, w, k) => abs(((p % w) + w) % w - w / 2) > w / 2 - k, jade = K.pinta((p) => ({ c: VERDE.map((v) => v * (raya(p[0] + 0.35, 0.7, 0.025) ? 0.5 : 0.9 + 0.2 * sin(p[2] * 9 + p[0] * 2))), r: 0.35, e: 0 })), gris = K.pinta((p) => ({ c: GRIS.map((v) => v * (raya(p[2], 0.62, 0.02) || raya(p[1], 0.5, 0.015) ? 0.6 : 0.95 + 0.05 * sin(p[2] * 5))), r: 0.8, e: 0 }));
    const casco = K.pinta((p) => ({ c: OSCURO.map((v) => v * (raya(p[2], 0.3, 0.03) ? 0.6 : 1.1)), r: 0.55, e: 0 })), agua = K.pinta(liso(LUZ, 0.3, 0.85)), filo = K.pinta(liso(FILO, 0.4, 0.5)), H = (n) => K.idx[n];
    // los tramos: cada uno cuelga del de adelante y dobla un quinto de vuelta después
    const T = [['Chasis', -2.35, 1.5, 0.82], ['lomo_1', -0.3, 1.55, 0.84], ['lomo_2', 1.75, 1.42, 0.78], ['lomo_3', 3.75, 1.2, 0.68], ['lomo_4', 5.6, 0.9, 0.52]], onda = (i) => (k) => ({ gy: (i ? 0.42 : -0.2) * sin((k - i / 5) * 2 * PI), gx: (i ? 0.05 : 0.02) * sin((k * 2 - i / 5) * 2 * PI), ...(i ? {} : { t: [0.22 * sin((k + 0.2) * 2 * PI), 0.05 * sin(k * 4 * PI), 0] }) });
    T.forEach(([n, z, a, b], i) => {
      const L = i < 4 ? 0.98 : 0.9, y = 0.42 + b; K.eje(n, i ? T[i - 1][0] : null, [0, y, z - (i ? L + 0.05 : 0)], onda(i)); const h = H(n);
      K.de(casco, h); vaina(K, [[z - L - 0.14, y, a * 0.6, b * 0.62], [z - L + 0.1, y, a * 0.86, b * 0.86], [z + L - 0.1, y, a * 0.82, b * 0.82], [z + L + 0.14, y, a * 0.56, b * 0.58]]);
      // faldones de chapa gris y la panza encendida, que es lo que lo levanta
      K.de(gris, h); for (const s of [-1, 1]) K.en(lugar(s * a * 0.93, y - b * 0.05, z, { gz: -s * 0.24 }), (o) => o.tronco([[-0.1, -L + 0.08], [0.1, -L + 0.24], [0.1, L - 0.24], [-0.1, L - 0.08]].map(([x, w]) => [x * s, w]), [[-b * 0.72, 0.03], [-b * 0.5, 0], [b * 0.35, 0], [b * 0.55, 0.06]], { sin: '' }));
      K.de(agua, h).caja(-a * 0.62, y - b - 0.1, z - L + 0.15, a * 0.62, y - b * 0.95, z + L - 0.15, { sin: 'y+' }); for (const s of [-1, 1]) K.en(lugar(s * a * 0.93, y - b * 0.05, z, { gz: -s * 0.24 }), (o) => o.caja(s * 0.12 - 0.05, -b * 0.3, -L + 0.4, s * 0.12 + 0.05, -b * 0.14, L - 0.4, { sin: '' }));
      // el lomo: tres tablas montadas una sobre otra, como las persianas de sus techos, con el canto encendido
      for (let j = 0; j < 3; j++) { const w = a * (0.9 - (i === 4 ? j * 0.08 : 0)), zz = z - L + 0.32 + j * 0.64 * (L / 0.98); K.en(lugar(0, y + b * 0.98, zz, { gx: 0.24 }), (o) => { o.de(jade, h).tronco([[-w * 0.78, -0.42], [w * 0.78, -0.42], [w, 0.12], [w * 0.7, 0.4], [-w * 0.7, 0.4], [-w, 0.12]], [[-0.05, 0], [0.12, 0], [0.2, 0.08]], { sin: 'y-' }); o.de(filo, h).tronco([[w * 0.97, 0.16], [w * 0.7, 0.42], [-w * 0.7, 0.42], [-w * 0.97, 0.16], [-w * 0.7, 0.33], [w * 0.7, 0.33]], [[0.02, -0.02], [0.17, 0]], { sin: '' }); }); }
      // aletas al costado, echadas para atrás; en la cola, una parada y dos acostadas
      if (i > 0) for (const s of [-1, 1]) K.en(lugar(s * a * 0.98, y + b * 0.2, z + 0.05, { gz: s * 0.16 }), (o) => { const l = 0.95 - i * 0.07; o.de(jade, h).tronco([[0, -0.5], [l * 0.75, 0.25], [l, 0.95], [0, 0.45]].map(([x, w]) => [x * s, w]), [[-0.05, 0.02], [0.05, 0.02]], { sin: '' }); o.de(filo, h).tronco([[l * 0.72, 0.22], [l * 0.82, 0.22], [l * 1.06, 1], [l * 0.95, 0.95]].map(([x, w]) => [x * s, w]), [[-0.07, 0], [0.07, 0]], { sin: '' }); });
    });
    const c = H('lomo_4'); K.de(jade, c); for (const s of [-1, 1]) K.tronco([[0.1, 6.2], [0.5, 6.4], [1.35, 7.5], [0.5, 7.05], [0.05, 6.95]].map(([x, z]) => [x * s, z]), [[0.86, 0.03], [0.98, 0.03]], { sin: '' });
    const aleta = (h, z, y, l, a) => { const P = [[z - l * 0.6, y], [z + l * 0.25, y + a], [z + l * 0.75, y + a * 1.05], [z + l * 0.45, y]]; K.de(jade, h); for (const s of [-1, 1]) { const q = P.map(([w, v]) => [s * 0.07, v, w]); K.tapa(s > 0 ? q : [...q].reverse()); } K.de(filo, h); P.forEach((p, i) => { const q = P[(i + 1) % 4]; if (i === 3) return; K.q(K.v([0.07, p[1], p[0]]), K.v([-0.07, p[1], p[0]]), K.v([-0.07, q[1], q[0]]), K.v([0.07, q[1], q[0]]), 0); }); }; aleta(c, 6, 1.35, 1.5, 1.15); aleta(H('lomo_3'), 3.7, 1.8, 1.2, 0.6); aleta(H('lomo_2'), 1.7, 2, 1.1, 0.45);
    // pecho: una compuerta gris con su luz, que si no de frente era un bulto negro
    K.de(gris, H('Chasis')); K.en(lugar(0, 1.15, -3.5, { gx: -0.12 }), (o) => o.tronco([[-0.95, 0.1], [-0.75, -0.22], [0.75, -0.22], [0.95, 0.1]], [[-0.5, 0.12], [-0.3, 0], [0.4, 0], [0.55, 0.08]], { sin: '' })); K.de(filo, H('Chasis')); K.en(lugar(0, 1.15, -3.5, { gx: -0.12 }), (o) => { for (const y of [-0.18, 0.1]) o.caja(-0.62, y, -0.27, 0.62, y + 0.1, -0.1, { sin: '' }); });
    // cuello y cabeza: se levanta para que el caño pase por arriba del lomo cuando mira atrás
    K.de(casco, H('Chasis')); K.en(lugar(0, 1.7, -2.75), (o) => o.torno([[0.95, 0], [0.8, 0.45], [0.7, 0.7]], 10, { suave: 20 })); K.eje('torre', 'Chasis', [0, 2.3, -2.75]); const t = H('torre'); K.de(agua, t); K.en(lugar(0, 2.36, -2.75), (o) => o.torno([[0.74, 0], [0.74, 0.14]], 12));
    K.de(casco, t); vaina(K, [[-4.5, 3, 0.5, 0.42], [-4.2, 3, 0.68, 0.5], [-2.2, 3.05, 0.9, 0.58], [-1.7, 3.05, 0.55, 0.36]]);
    // quijadas: la de arriba más larga, y la ranura que mira
    K.de(jade, t); K.en(lugar(0, 3.42, -3.3, { gx: 0.09 }), (o) => o.tronco([[-0.42, -2], [0.42, -2], [0.72, -1.2], [1, 0.4], [0.62, 1.5], [-0.62, 1.5], [-1, 0.4], [-0.72, -1.2]], [[-0.04, 0], [0.14, 0], [0.34, 0.24]], { sin: '' })); K.en(lugar(0, 2.42, -3.4), (o) => o.tronco([[-0.32, -1.45], [0.32, -1.45], [0.66, -0.6], [0.7, 0.5], [-0.7, 0.5], [-0.66, -0.6]], [[0, 0.1], [0.2, 0], [0.34, 0.05]], { sin: '' }));
    K.de(filo, t); K.en(lugar(0, 3.42, -3.3, { gx: 0.09 }), (o) => { o.tronco([[-0.09, -1.7], [0.09, -1.7], [0.14, 1.2], [-0.14, 1.2]], [[0.3, 0], [0.4, 0.03]]); });
    K.de(agua, t); for (const s of [-1, 1]) K.tronco([[0.5, -4.55], [0.62, -4.62], [1, -3.1], [0.84, -3.05]].map(([x, z]) => [x * s, z]), [[3.12, 0], [3.3, 0]], { sin: '' });
    // agallas: tres tablas por lado que se abren para atrás
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) K.en(lugar(s * 0.8, 3 - j * 0.06, -2.75 + j * 0.42, { gy: s * (0.62 - j * 0.1), gz: s * 0.15 }), (o) => { o.de(jade, t).tronco([[-0.06, 0], [0.06, 0], [0.05, 1.15 - j * 0.12], [-0.05, 1.15 - j * 0.12]], [[-0.34, 0], [0.36, 0]], { sin: '' }); o.de(filo, t).caja(-0.08, -0.34, 1.12 - j * 0.12, 0.08, 0.36, 1.24 - j * 0.12, { sin: '' }); });
    K.eje('canon', 'torre', [0, 2.9, -3.5]); K.modelo('SHD_bestia', { en: K.sobre('SHD_bestia', 'Acelerador', [0, 2.9, -1.75], { e: [0.75, 0.75, 0.5] }), cuelga: 'canon', solo: ['Acelerador'], tono: [1.1, 1.1, 1.1] });
  },
  piezas: { casco: 'Chasis', torre: 'torre', canon: 'canon', culata: 'Acelerador', retro: 0.6, boca: [['Acelerador', 0, 0, -4.85]], paso: 0.3, resorte: [40, 6, 1] },
};
/**
 * El Jiaolong, el dron que moja: no está en el mod ni en el shooter, se dibuja acá. Bajo y sin una sola ventanilla, seis ruedas, dos tanques de agua acostados, uno a cada lado, y en el medio un cañón corto y gordo que termina en campana.
 * De arriba son dos cilindros blancos con aros y un lomo oscuro: el Explorador es una cuña con una torreta y un caño fino. Las aletas de la cola son las de la Bestia, que son parientes.
 *   node tools/modelos/convertir.mjs SHD --tipos jia      NODE_PATH=$(npm root -g) node tools/modelos/retrato.cjs SHD jia --suyas --a mira.png
 */
const jiaolong = (K) => {
  const jade = K.pinta(liso(web(0x1f9a70), 0.4)), blanco = K.pinta(liso([1.5, 1.55, 1.45], 0.5)), negro = K.pinta(liso(web(0x1b2422), 0.6)), gris = K.pinta(liso(web(0x6f7a76), 0.6)), techo = K.pinta(liso(web(0x2c5a4a), 0.5)), R = 0.46, H = (n) => K.idx[n];
  K.eje('suelo'); K.eje('casco', 'suelo', [0, 0, 0], (k) => ({ t: [0, 0.012 * sin(k * 4 * PI), 0] })); const c = H('casco');
  // el primer eje es el suelo: de él cuelga la caja negra que el juego pone abajo de los livianos (`zocalo`, vista/modelos.js); si fuera una rueda, giraría con ella
  // el cuerpo: una batea negra, con la proa levantada como la de una lancha
  K.de(negro, c).tronco([[-0.8, -2.35], [0.8, -2.35], [1, -1.5], [1, 2.15], [-1, 2.15], [-1, -1.5]], [[0.42, 0.12], [0.62, 0], [1.02, 0], [1.12, 0.1]], { sin: '' });
  K.de(jade, c); K.en(lugar(0, 1.14, -2.12, { gx: -0.12 }), (o) => o.tronco([[-1.05, 0.55], [-0.78, -0.62], [0.78, -0.62], [1.05, 0.55]], [[-0.07, 0.05], [0.06, 0], [0.12, 0.06]], { sin: '' })); K.de(blanco, c); K.en(lugar(0, 1.2, -2.14, { gx: -0.12 }), (o) => { o.caja(-0.72, 0.04, -0.56, 0.72, 0.12, -0.34, { sin: 'y-' }); });
  // los dos tanques de agua: panza blanca, tapas redondas y tres aros jade; abajo, la cuna
  const PF = (r, a, b) => [[0, a - 0.24], [r * 0.55, a - 0.18], [r * 0.9, a], [r, a + 0.16], [r, b - 0.16], [r * 0.9, b], [r * 0.55, b + 0.18], [0, b + 0.24]];
  for (const s of [-1, 1]) {
    const L = lugar(s * 1.16, 1.12, 0, { gx: PI / 2 }); K.de(blanco, c); K.en(L, (o) => o.torno(PF(0.5, -1.75, 1.95), 14)); K.de(jade, c); for (const z of [-1.3, 0.12, 1.5]) K.en(L, (o) => o.torno([[0.5, z - 0.15], [0.545, z - 0.13], [0.545, z + 0.13], [0.5, z + 0.15]], 14, { suave: 20 }));
    K.de(gris, c); for (const z of [-0.6, 0.85]) K.caja(s * 1.16 - 0.32, 0.55, z - 0.12, s * 1.16 + 0.32, 0.75, z + 0.12, { sin: '' }); K.barra([s * 0.95, 1.5, -1.05], [s * 0.42, 1.38, -0.75], 0.075, 6); K.barra([s * 1.12, 1.66, 1.9], [s * 0.35, 1.42, 1.55], 0.06, 6);
  }
  // el lomo: tres tablas montadas, como las de la Bestia, y atrás la bomba
  for (let j = 0; j < 3; j++) K.en(lugar(0, 1.2, 0.35 + j * 0.5, { gx: 0.16 }), (o) => { o.de(techo, c).tronco([[-0.56, -0.34], [0.56, -0.34], [0.66, 0.12], [0.46, 0.34], [-0.46, 0.34], [-0.66, 0.12]], [[-0.05, 0], [0.08, 0], [0.13, 0.06]], { sin: 'y-' }); });
  K.de(gris, c); K.en(lugar(0, 1.1, 1.78), (o) => o.torno([[0.34, 0], [0.34, 0.22], [0.24, 0.32], [0, 0.34]], 12)); K.de(negro, c).caja(-0.7, 0.6, 2.1, 0.7, 0.98, 2.26, { sin: '' });
  // aletas de la cola, abiertas para los costados
  for (const s of [-1, 1]) K.en(lugar(s * 0.72, 1.12, 2, { gz: -s * 0.62 }), (o) => { const P = [[-0.45, 0], [0.32, 0], [0.62, 0.78], [0.3, 0.74]]; o.de(jade, c); for (const d of [-1, 1]) { const q = P.map(([z, y]) => [d * 0.045, y, z]); o.tapa(d > 0 ? q : [...q].reverse()); } P.forEach((p, i) => { const q = P[(i + 1) % 4]; o.q(o.v([0.045, p[1], p[0]]), o.v([-0.045, p[1], p[0]]), o.v([-0.045, q[1], q[0]]), o.v([0.045, q[1], q[0]]), 0); }); });
  // las ruedas, tres por lado, abajo de los tanques
  let n = 0; for (const s of [-1, 1]) for (const z of [-1.55, 0.12, 1.7]) { const r = `rueda_${n++}`; K.eje(r, 'suelo', [s * 1.12, R, z], (k) => ({ gx: -k * 2 * PI })); K.de(negro, H(r)); K.en(lugar(s * 1.12, R, z, { gz: PI / 2 }), (o) => { o.torno([[0, -0.2], [R * 0.86, -0.2], [R, -0.1], [R, 0.1], [R * 0.86, 0.2], [0, 0.2]], 12, { suave: 40 }); o.de(gris).torno([[R * 0.42, 0.19], [R * 0.3, 0.25], [0, 0.26]], 8).torno([[0, -0.26], [R * 0.3, -0.25], [R * 0.42, -0.19]], 8); }); }
  // la torreta: un plato bajo y una cuna, con el cañón gordo en el medio
  K.eje('torre', 'casco', [0, 1.12, -0.72]); const t = H('torre'); K.de(gris, t); K.en(lugar(0, 1.12, -0.72), (o) => o.torno([[0.62, 0], [0.62, 0.12], [0.5, 0.2], [0, 0.2]], 14)); K.de(jade, t); for (const s of [-1, 1]) K.en(lugar(s * 0.36, 1.3, -0.68), (o) => o.tronco([[-0.12, -0.42], [0.12, -0.42], [0.12, 0.5], [-0.12, 0.5]], [[0, 0], [0.3, 0.02], [0.42, 0.1]], { sin: '' }));
  K.eje('canon', 'torre', [0, 1.56, -0.72]); const d = H('canon'); K.de(negro, d); K.en(lugar(0, 1.56, -0.72, { gx: -PI / 2 }), (o) => { o.torno([[0, -0.62], [0.2, -0.58], [0.24, -0.4], [0.24, 0.28], [0.17, 0.4], [0.15, 1.35]], 12); }); K.de(blanco, d); K.en(lugar(0, 1.56, -0.72, { gx: -PI / 2 }), (o) => { o.torno([[0.15, 1.2], [0.2, 1.28], [0.32, 1.62], [0.32, 1.72], [0.22, 1.66], [0.12, 1.4]], 12); o.torno([[0.24, -0.15], [0.29, -0.12], [0.29, 0.08], [0.24, 0.11]], 12); });
};
export const UNICA = { k: 'jia', arma: jiaolong, piezas: { casco: 'casco', torre: 'torre', canon: 'canon', boca: [['canon', 0, 0, -1.72]], rueda: 'rueda_0', retro: 0.06, resorte: [70, 8, 1] }, tex: 'exp', retazos: { lado: 16 }, meta: [2600, 950], bando: (p, n, h) => n[1] > 0.5 && h === 1 && Math.abs(p[0]) < 0.7 && p[2] > 0.1 && p[2] < 1.6 };
