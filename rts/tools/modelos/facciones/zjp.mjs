/** El Shogunato: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs ZJP --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs ZJP obr --en /tmp/x */
import { web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
import { leer } from '../leer.mjs';
const { abs, hypot, max, min } = Math, mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * max(0, min(1, k))), luz = (c) => c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07;
/** Soldador de dique: mono azul noche, arnés con tiras claras y careta de soldar carmín, levantada, con un filete dorado de adelante para atrás. */
export const OBRERO = {
  cuerpo: 'apoyo', casco: web(0x8f152f), mas: [web(0xd8a648), web(0x171c24), web(0xf0b45a)], pantalon: web(0x24303f), lona: web(0x3a4656), tiras: web(0xe9dcc0),
  viste: (k, p, tela) => (/^(ua|la)/.test(k) ? tela(web(0x2c3a4b)) : k === 'head' ? tela(web(0x39424e)) : /^sh/.test(k) && p[1] > 0.38 && p[2] < 0 ? tela(web(0xa97a2a)) : undefined),   // mangas de lona azul, pasamontañas y rodilleras doradas
  sombrero: (c) => {
    c.cupula(0.172, 14, 4, { alto: 0.16 }); c.torno([[0.172, 0], [0.19, -0.015], [0.188, -0.05], [0.15, -0.045]], 14);
    // la careta: una chapa que sale de la frente para adelante y para arriba, con su vidrio
    c.en(lugar(0, 0.085, -0.12, { gx: 0.62 }), (o) => { o.tronco([[-0.165, 0.03], [0.165, 0.03], [0.175, -0.16], [0.125, -0.25], [-0.125, -0.25], [-0.175, -0.16]], [[-0.03, 0], [0.012, 0], [0.028, 0.02]], { sin: '' }); o.de(11).caja(-0.11, 0.02, -0.19, 0.11, 0.036, -0.06, { sin: '' }); o.de(12).caja(-0.085, 0.03, -0.165, 0.085, 0.044, -0.085, { sin: '' }); });
    c.de(11); for (const s of [-1, 1]) c.barra([s * 0.165, 0.03, -0.03], [s * 0.2, 0.03, -0.03], 0.045, 7);
    c.de(10).en([[0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]], (o) => o.perfil([[-0.12, 0.128], [-0.06, 0.166], [0, 0.18], [0.07, 0.168], [0.135, 0.115], [0.178, 0.02], [0.16, 0.02], [0.12, 0.1], [0.06, 0.145], [0, 0.155], [-0.06, 0.14], [-0.11, 0.11]], -0.022, 0.022, { cerrado: true }));
  },
};
/**
 * Insignias. Las del shooter eran un disco rojo sobre blanco, soles con rayos y una flor de muchos pétalos: se parecen a símbolos de verdad, y acá no va ninguno.
 * En su lugar, dos galones de chapa, como los que ya traen pintados sus motos y su explorador. Los lugares están medidos sobre los modelos, en metros.
 */
const NAVAL = web(0x1d2740), ALA = web(0x1a2338), PLACA = web(0x2f3b52), BRONCE = web(0xc99a45), JUNTA = web(0x35373e), OSCURA = web(0x2e3d50), CHAPA = web(0x506881), BRILLO = web(0x8aa0b4), ORO0 = web(0x9a6512), ORO1 = web(0xe2ac4c);
const chapa = (c) => mezcla(mezcla(OSCURA, CHAPA, luz(c) * 7), BRILLO, (luz(c) - 0.16) * 2.2), oro = (c) => mezcla(ORO0, ORO1, luz(c) * 2.4);
const dorado = (c) => c[0] > 0.1 && c[0] > c[2] * 2.2 && c[1] > c[2] * 1.4, rojizo = (c) => c[0] > 0.03 && c[0] > c[1] * 1.7;
/** Dos galones con la punta para arriba, en un cuadro de -1 a 1. */
const galon = (a, b) => { const q = b + abs(a) * 0.75; return abs(a) < 0.72 && ((q > 0.42 && q < 0.78) || (q > -0.14 && q < 0.22)); };
/** Tapa un disco de radio `r` con el color de la chapa y pinta los galones encima; a, b: lugar desde el centro, con b para arriba. */
const marca = (a, b, r, fondo, tinta) => (hypot(a, b) > r ? null : { c: galon(a / r / 0.8, b / r / 0.8) ? tinta : fondo });
/** El rojo tomate de las armaduras, los escudos de la artillería y las armas fijas, al carmín de los paños de la Casa. */
const pano = (c) => (rojizo(c) && !dorado(c) ? { c: mezcla(web(0x450c18), web(0xa8223c), luz(c) * 5) } : undefined);
/** La pintura de las grúas para todo lo que rueda y vuela: chapa azul noche, junta de hierro y oro. Lo de fábrica era casi negro, y el filo de color que el juego les pone a todas lo volvía violeta. */
const HIERRO = web(0x262f3b), HIERRO1 = web(0x586a80), NOCHE0 = web(0x232d3a), NOCHE1 = web(0x4a5d72);
const grua = (c) => (dorado(c) ? { c: oro(c) } : pano(c) ?? (c[1] > c[0] * 1.5 && c[1] > c[2] * 0.95 ? undefined : { c: luz(c) < 0.008 ? JUNTA : luz(c) > 0.3 ? c : mezcla(mezcla(NOCHE0, NOCHE1, luz(c) * 7), BRILLO, (luz(c) - 0.16) * 1.6) }));
/** Lo mismo para lo que lleva goma o fierro de oruga: las ruedas se dejan negras. */
const rodado = (c) => (dorado(c) ? { c: oro(c) } : rojizo(c) ? pano(c) : { c: mezcla(web(0x17191d), web(0x3a3f46), luz(c) * 5) });
/** Adornos que venían de oro o de rojo y quedan de hierro: se ven de cerca, como relieve, y desde arriba no son una cara. */
const hierro = (c) => ({ c: mezcla(HIERRO, HIERRO1, luz(c) * 2.2) });
/** Los soldados: las rodilleras traían un disco rojo sobre blanco y la mochila, un renglón de letras. Va una rodillera dorada, como la del obrero, y la mochila lisa. La armadura, del mismo carmín que el casco. */
const soldado = (p, n, c, h) => ((h === 8 || h === 10) && p[1] > 0.38 && p[1] < 0.62 && rojizo(c) ? { c: BRONCE } : h === 1 && p[2] > 0.2 && p[1] < 1.62 && abs(p[0]) < 0.17 && min(c[0], c[1], c[2]) > 0.05 ? { c: ALA } : pano(c));
/** A lo largo de la cola del explorador, en metros desde que sale de la chapa. */
const cola = (p) => (p[0] + 0.47) * -0.245 + (p[1] - 1.9) * 0.52 + (p[2] - 1.35) * 0.818;
export const RETOCA = {
  fus: soldado, at: soldado,
  // en el ala, los galones solos, sin disco ni aro: con aro era una escarapela. En los costados de las colas venía una marquita blanca, mitad letra y mitad flor: chapa lisa
  nav: (p, n, c) => (abs(n[1]) > 0.5 && p[1] > -9 && marca(abs(p[0]) - 3.335, -(p[2] + 0.28), 0.47, ALA, BRONCE)) || (p[2] > 1.25 && p[2] < 3.7 && p[1] < 0.45 && abs(p[0]) < 1.9 && min(c[0], c[1], c[2]) > 0.05 ? { c: ALA } : grua(c)),
  // la torreta traía una cara de león con bigotes y dos cuernos: quedan de hierro, como refuerzo de la chapa
  tan: (p, n, c, h) => (h === 2 && (dorado(c) || rojizo(c)) ? hierro(c) : h > 3 || (p[1] < 1.02 && abs(p[0]) < 1.6) ? rodado(c) : grua(c)),
  // los ojos, el hocico y los colmillos de la trompa, tapados con chapa; la cúpula, de chapa con el borde dorado; la cola, de hierro con dos zunchos
  exp: (p, n, c, h) => {
    const m = abs(n[0]) > 0.35 && abs(p[0]) > 0.6 && marca(p[2] + 0.48, p[1] - 1.36, 0.42, PLACA, BRONCE); if (m) return m;
    if (h === 1 && p[2] < -1.25 && abs(p[0]) < 0.86 && (dorado(c) || rojizo(c) || luz(c) > 0.12)) return hierro(c);
    if (h === 1 && p[1] > 1.62 && p[2] > 1.3 && p[0] < -0.2) { const t = cola(p); return (t > 0.28 && t < 0.36) || (t > 0.98 && t < 1.06) ? { c: BRONCE } : hierro(c); }
    const r = hypot(p[0], p[2] + 0.39); if (h === 2 && dorado(c) && r > 0.16 && r < 0.86 && p[1] > 2.4) return { c: mezcla(NOCHE0, NOCHE1, 0.45 + luz(c)) };
    return h > 3 ? rodado(c) : grua(c);
  },
  // la flor del plato: chapa lisa con un aro. También va al Cañón, que usa la misma arma
  art: (p, n, c) => { const r = hypot(p[0], p[2]); return p[1] < 0.3 && r < 1.16 && n[1] > 0.5 && dorado(c) ? { c: r > 0.98 && r < 1.08 ? BRONCE : NAVAL } : grua(c); },
  mg: (p, n, c) => (abs(p[0]) < 0.05 && abs(p[1] - 1.6) < 0.06 && p[2] < 0 && abs(n[2]) > 0.5 ? { c: BRONCE } : grua(c)),
};
/**
 * El Mecha del shooter, que ya camina, llevado de nueve a siete metros y pintado con la pintura de las grúas: placas azul noche, juntas de hierro y filos de oro. Lo dibujó una ingeniera con piezas de grúa.
 * El carmín va en dos lados: el paño de la cadera y una franja en cada hombro, corrida para atrás, donde cae la que marca.mjs le pone a todas. La katana no va: tira con los cañones de los hombros, y con ella la caja medía trece metros de ancho.
 * Los cañones vienen abiertos 43 grados para afuera y diez para arriba; allá no se nota, pero desde arriba apuntaban a cualquier lado y la bala salía por debajo: se enderezan (`gira`) y se nivelan (`alza`).
 * `boca` va en la punta del caño como está dibujado, sin nivelar, porque `alza` corre las dos cosas juntas. La cimera queda corta y oscura: es una antena.
 */
const E = 0.78; let ID = {};
const pinta = (q, n, c, h, m) => {
  const x = abs(q[0] / E), y = q[1] / E, z = q[2] / E;
  if (h === ID.head) { const d = hypot(x, y - 8.08); if (y > 7.75 && z < 0.2) { if (d < 0.27) return { c: NAVAL }; if (d < 0.36) return { c: BRONCE }; if (dorado(c) || rojizo(c)) return { c: web(0x3b4553) }; } }                        // la joya roja, sus rayos y la cimera
  if (hypot(x - 2.21, y - 4.3, (z + 0.49) * 0.8) < 0.56 && (rojizo(c) || dorado(c))) return { c: hypot(x - 2.21, y - 4.3, z + 0.49) > 0.4 ? BRONCE : NAVAL };                                                      // los soles de la cadera
  if (x < 0.19 && abs(y - 4.6) < 0.19 && z < -1) return { c: hypot(x, y - 4.6) < 0.1 ? BRONCE : NAVAL };
  if (hypot(x - 2.52, y - 2.86) < 0.17 && z < 0) return { c: NAVAL };
  if (m && m[0] > 0.12 && rojizo(c)) return { c: web(0xa8dfe0) };                                                                                                                                                   // los hilos encendidos: la luz de trabajo del dique
  if ((h === ID.skirt_F && x < 0.62 && !dorado(c)) || ((h === ID.sode_R || h === ID.sode_L) && z > 0.42 && z < 1.42 && n[1] > 0.12 && !dorado(c))) { const k = 0.5 + min(0.6, luz(c) * 2.5); return { c: web(0x9a1c38).map((v) => v * k), b: 0.45 }; }
  if (dorado(c)) return { c: oro(c) }; if (luz(c) < 0.012 && !rojizo(c)) return { c: JUNTA }; return { c: chapa(c) };
};
export const BESTIA = {
  arma: (K) => {
    ID = K.idx; K.modelo('ZJP_bestia', { en: lugar(0, 0, 0, { e: E }), sin: ['katana'], retoca: pinta, gira: { railgun_R: { gy: 0.747 }, railgun_L: { gy: -0.747 } } });
    const y0 = 8.35 * E; for (let i = 0; i < K.H.length; i++) if (K.H[i] === K.idx.head && K.P[i * 3 + 1] > y0) { K.P[i * 3] *= 0.62; K.P[i * 3 + 1] = y0 + (K.P[i * 3 + 1] - y0) * 0.32; }
  },
  piezas: { paso: 0.18 * E, casco: 'pelvis', torre: 'spine', canon: 'railgun_R', canon2: 'railgun_L', alza: -0.17, retros: ['recoil_R', 'recoil_L'], retro: 0.55, boca: [['recoil_R', -0.03, 0.66, -3.72], ['recoil_L', 0.03, 0.66, -3.72]] },
};
/**
 * El Ashigaru, lancero. El cuerpo, el casco, los hombros, las piernas y el paso son los del mecha chico del mod, sin la caja de cohetes ni el cañón: en ese brazo va la lanza, que es con lo que choca. Mide casi siete metros, cruza toda la silueta
 * y es lo que se lee desde arriba: moharra de oro, media luna para trabar y una borla del color del bando. De armadura lleva las hombreras de tres hojas, los faldones y las grebas; en la espalda, el estandarte. No lleva ningún caño.
 * Los colores son los del Explorador, de donde toma la textura: lo dorado y lo rojo del original se respetan, lo demás va al azul que más se le parece.
 */
const AZUL = web(0x2f3f51), CLARO = web(0x3e5268), NEGRO = web(0x101820), ORO_ = web(0xc98a26); let IA_ = {};   // los de la hoja del Explorador
const deBando = (p, n, h) => h === IA_.pano || h === IA_.borla || (h === IA_.falda ? abs(p[0]) < 0.5 : (h === IA_.sodeD || h === IA_.sodeI) && n[1] > 0.3 && abs(p[0]) < 1.72);
export const UNICA = {
  k: 'ash', tex: 'exp', tal: 1, retazos: { mas: [[280, 28, 12], [364, 102, 12]] }, piezas: { casco: 'spine', paso: 0.12 }, meta: [2600, 760], bando: deBando,
  arma: (K) => {
    K.modelo('mod:ZJP_mecha@3.4', { sin: ['fore1'], retoca: (p, n, c, h) => { const l = max(...c); return { c: dorado(c) && l > 0.1 ? ORO_ : h === K.idx.head ? CLARO : l < 0.012 ? NEGRO : l < 0.05 ? AZUL : CLARO }; } });
    // la caja de cohetes venía pegada a la espalda, en el mismo hueso: afuera
    const fuera = (t) => K.I.slice(t * 3, t * 3 + 3).every((v) => K.H[v] === K.idx.spine && K.P[v * 3] > 0.34 && K.P[v * 3 + 1] > 4.5), I = [], mat = [], pide = []; for (let t = 0; t < K.I.length / 3; t++) if (!fuera(t)) { I.push(...K.I.slice(t * 3, t * 3 + 3)); mat.push(K.mat[t]); pide.push(K.pide[t]); } K.I = I; K.mat = mat; K.pide = pide;
    const azul = K.pinta(() => ({ c: AZUL })), claro = K.pinta(() => ({ c: CLARO })), oro = K.pinta(() => ({ c: ORO_ })), negro = K.pinta(() => ({ c: NEGRO })), vaiven = (a, f = 0) => (k) => ({ gx: a * Math.sin(Math.PI * 4 * k + f) });
    /* el brazo de la lanza no se balancea como el otro: va firme, apuntando adelante */
    K.mueve('upper1', () => ({})); K.eje('lanza', 'spine', [1.33, 3.66, 0.35], vaiven(0.025)); const L = K.idx.lanza, cola = [1.34, 3.85, 2.1], punta = [0.86, 2.0, -3.15], en = (k) => cola.map((v, i) => v + (punta[i] - v) * k), mano = en(0.55);
    K.de(azul, L).barra([1.33, 3.72, 0.35], [mano[0] + 0.06, mano[1] + 0.12, mano[2] + 0.12], 0.25, 7, { r1: 0.19 }); K.de(oro).barra([1.24, 3.5, -0.12], [1.2, 3.4, -0.34], 0.29, 7, { r1: 0.25 }); K.de(negro).caja(mano[0] - 0.2, mano[1] - 0.18, mano[2] - 0.26, mano[0] + 0.2, mano[1] + 0.2, mano[2] + 0.24, { bisel: 0.06, sin: '' });
    K.de(negro).barra(cola, punta, 0.1, 6); K.de(oro); for (const k of [0, 0.3, 0.44, 0.68, 0.84]) K.barra(en(k), en(k + 0.022), 0.15, 6);
    K.eje('borla', 'lanza', punta); K.de(azul, K.idx.borla).barra(en(0.9), en(0.985), 0.34, 7, { r1: 0.16 });
    /* la moharra, acostada: dos filos y un lomo, así la luz la parte al medio */
    K.de(oro, L).en(lugar(...punta, { gy: 0.078, gx: -Math.PI / 2 - 0.335 }), (o) => {
      const F = [[0, 1.75], [0.3, 1.0], [0.36, 0.52], [0.13, 0]], e = 0.13; for (const s of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 3; i++) { const q = [[F[i][0] * s, F[i][1], 0], [F[i + 1][0] * s, F[i + 1][1], 0], [0, F[i + 1][1], e * z], [0, F[i][1], i ? e * z : 0]].map((p) => o.v(p)); s * z > 0 ? o.q(q[3], q[2], q[1], q[0], 12) : o.q(q[0], q[1], q[2], q[3], 12); }
      o.perfil([[-0.86, 0.72], [-0.7, 0.16], [-0.3, -0.16], [0.3, -0.16], [0.7, 0.16], [0.86, 0.72], [0.48, 0.28], [0.16, 0.1], [-0.16, 0.1], [-0.48, 0.28]], -0.07, 0.07, { cerrado: true });
    });
    /* hombreras de tres hojas, a los dos lados */
    for (const [s, h, n] of [[1, 'spine', 'sodeD'], [-1, 'upper-1', 'sodeI']]) { K.eje(n, h, [s * 0.95, 4.5, 0.42]); for (let k = 0; k < 3; k++) K.en(lugar(s * (1.16 + k * 0.17), 4.6 - k * 0.3, 0.42, { gz: -s * (0.5 + k * 0.16) }), (o) => { const x = (a, b) => [min(s * a, s * b), max(s * a, s * b)], [a, b] = x(-0.3, 0.34), [c, d] = x(0.34, 0.43); o.de(azul, K.idx[n]).caja(a, -0.05, -0.56, b, 0.05, 0.56, { sin: '' }); o.de(oro).caja(c, -0.07, -0.6, d, 0.08, 0.6, { sin: '' }); }); }
    /* faldones, adelante, atrás y a los lados */
    K.eje('falda', 'spine', [0, 3.1, 0.55]); for (const [x, z, g] of [[0, -0.02, Math.PI], [0, 1.16, 0], [0.66, 0.55, Math.PI / 2], [-0.66, 0.55, -Math.PI / 2]]) K.en(lugar(x, 3.05, z, { gy: g, gx: -0.4 }), (o) => { o.de(azul, K.idx.falda).caja(-0.46, -0.62, -0.04, 0.46, 0.1, 0.05, { sin: '' }); o.de(oro).caja(-0.5, -0.72, -0.06, 0.5, -0.62, 0.07, { sin: '' }); });
    /* las grebas: las canillas del mod son finas como alambres desde arriba */
    const pata = (h, a, b, r, r1, m) => K.de(m, K.idx[h]).barra(a, b, r, 6, { r1 }); pata('shin1', [1.1, 1.56, 0.1], [1.42, 0.74, 0.7], 0.3, 0.2, claro); pata('shin-1', [-1.38, 2.2, 0.02], [-0.84, 1.6, 1.42], 0.3, 0.2, claro);
    for (const [h, p] of [['shin1', [1.1, 1.58, 0.06]], ['shin-1', [-1.4, 2.2, -0.03]]]) K.de(oro, K.idx[h]).en(lugar(...p, { gx: -0.9 }), (o) => o.cupula(0.34, 7, 2, { alto: 0.26 }));
    /* la media luna del casco */
    for (const s of [-1, 1]) K.de(oro, K.idx.head).barra([s * 0.02, 4.66, 0.02], [s * 0.36, 4.98, -0.2], 0.085, 4).barra([s * 0.36, 4.98, -0.2], [s * 0.48, 5.44, -0.14], 0.085, 4, { r1: 0.03 });
    /* el estandarte: el asta sale de la espalda, echada para atrás, y el paño cuelga a un lado */
    K.eje('pano', 'spine', [-0.3, 4.3, 1.0], vaiven(0.05, 1)); K.en(lugar(-0.3, 4.2, 1.0, { gx: 0.78, gy: 0.5 }), (o) => { o.de(negro, K.idx.spine).barra([0, 0, 0], [0, 2.5, 0], 0.06, 5).barra([0, 2.42, 0], [0.86, 2.42, 0], 0.05, 5); o.de(azul, K.idx.pano).caja(0.08, 0.62, -0.03, 0.82, 2.38, 0.03, { sin: '' }); });
    IA_ = K.idx;
  },
};
