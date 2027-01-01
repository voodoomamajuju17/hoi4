/** Roma: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs NRE --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs NRE obr --en /tmp/x */
import { web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
import { leer } from '../leer.mjs';
import { soldar } from '../reducir.mjs';
export const OBRERO = {
  // del que lleva los tubos al lomo, que acá son un rollo de caños de bronce: el otro cuerpo trae puesto un escudo con dos espadas, y un obrero no va a la guerra
  cuerpo: 'antitanque', casco: web(0x4a1419), mas: [web(0xf3ead6), web(0xb98a3c)], pantalon: web(0x4a443f), lona: web(0x9c7a42), tiras: web(0xf3ead6),
  // casco de obra bordó, de copa lisa, con ala corta y cubrenuca. Lo cruza una franja marfil bien ancha, de la frente a la nuca, al ras: el bordó se ve sobre el trigo y el marfil sobre el pasto
  sombrero: (c) => {
    c.cupula(0.18, 14, 4, { alto: 0.175 }); c.torno([[0.18, 0], [0.218, -0.018], [0.212, -0.034], [0.16, -0.03]], 14); c.tronco([[-0.15, 0.12], [0.15, 0.12], [0.165, 0.255], [-0.165, 0.255]], [[-0.05, 0], [-0.02, 0.01]], { sin: '' });
    const A = (r, h) => Array.from({ length: 7 }, (_, k) => { const a = (k / 6) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * h]; }); c.de(10).en([[0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]], (o) => o.perfil([...A(0.194, 0.19), ...A(0.17, 0.165).reverse()], -0.062, 0.062, { cerrado: true })); c.tronco([[-0.06, -0.17], [0.06, -0.17], [0.05, -0.222], [-0.05, -0.222]], [[-0.03, 0], [-0.008, 0]], { sin: '' });
  },
};
/**
 * Lo que se tapa del shooter. Las águilas doradas de alas abiertas, con aro o sin él, son emblema de otros: en las alas de la nave va el escudo de formar de sus estandartes, y en lo demás, el color de al lado.
 * La tira blanca entre dos rojas de la torreta y de los escudos era la bandera de un país: va del bordó de al lado, más oscuro. Los rótulos, a gris de chapa. Y todo el rojo baja a vino (`bordo`; más oscuro y más apagado en las armas, porque edificios/armas.mjs les sube la luz y el color a las del Nido y el Cañón): el del shooter,
 * con el sol del juego, se encendía como el de la Comuna.
 */
const CHAPA = web(0x37333c), GRIS = web(0x43474b), FIERRO = web(0x211f22), VIDRIO = web(0x16262f), VINO = web(0x5c1d1d), VINO_ARMA = web(0x3f1b1d), ORO = web(0xc99a4a), { abs, hypot, max, min } = Math;
const oro = (c) => c[0] > 0.12 && c[1] > c[0] * 0.3 && c[2] < c[0] * 0.42, blanco = (c) => c[1] > 0.22 && c[2] > c[0] * 0.5, vino = (k) => ({ c: VINO.map((v) => v * k) }), bordo = (c, t = VINO) => (c[0] > 0.02 && c[0] > c[1] * 2.2 && c[0] > c[2] * 1.6 ? { c: t.map((v) => v * min(1.2, 0.4 + c[0] * 2.6)) } : undefined), arma = (c) => bordo(c, VINO_ARMA), tira = (c) => ({ c: VINO_ARMA.map((v) => v * (0.45 + c[1] * 0.6)) });
/** El pendón de la antena: queda el paño bordó con un redondel de bronce liso. x, y: su centro; m: medio ancho. */
const pendon = (p, c, x, y, m) => { const r = hypot(p[0] - x, p[1] - y); return r < m * 0.62 ? { c: ORO } : r < m * 0.82 || (abs(p[0] - x) < m * 0.8 && abs(p[1] - y) < m * 0.95 && oro(c)) ? vino(1) : undefined; };
/** El escudo que el fusilero lleva a la espalda: las dos espadas cruzadas se tapan. Queda una placa balística, vino, con el canto de bronce, dos nervios y la chapa de la manija. */
const espalda = (p) => { const x = abs(p[0]), y = p[1]; return x > 0.188 || y > 1.6 || y < 0.918 ? { c: ORO.map((v) => v * 0.8) } : x < 0.06 && y > 1.17 && y < 1.33 ? { c: x > 0.045 || y < 1.185 || y > 1.315 ? FIERRO : CHAPA } : abs(abs(y - 1.25) - 0.2) < 0.012 ? vino(0.4) : vino(0.78); };
export const RETOCA = {
  fus: (p, n, c, h) => (h === 1 && p[2] > 0.24 && n[2] > 0.1 ? espalda(p) : bordo(c)), at: (p, n, c) => bordo(c),
  nav: (p, n, c) => {
    if (abs(p[0]) > 0.28 && abs(p[0]) < 1.1 && p[1] > 0.42 && p[1] < 0.74 && p[2] > 0.3 && p[2] < 1.7 && c[1] > 0.12 && c[2] > c[0] * 0.5) return { c: CHAPA };      // el número del costado
    const X = abs(abs(p[0]) - 2.58), Z = abs(p[2]); if (X > 0.62 || Z > 0.52) return bordo(c); const q = max(X / 0.19, Z / 0.33), corte = X / 0.19 + Z / 0.33 > 1.8; if (q < 1 && !corte) { const r = hypot(X, Z); return q > 0.8 || X / 0.19 + Z / 0.33 > 1.56 || r < 0.075 ? { c: ORO } : vino(1.1); }
    return oro(c) ? { c: CHAPA } : bordo(c);
  },
  art: (p, n, c) => (p[1] > 1.1 && abs(p[0]) < 1.05 && p[2] < 0.6 ? (p[1] > 1.5 && p[1] < 1.86 && blanco(c) ? tira(c) : p[0] > 0.33 && p[0] < 0.72 && p[1] > 1.18 && p[1] < 1.4 && oro(c) ? vino(1) : undefined) : undefined) ?? arma(c),
  mg: (p, n, c) => (p[1] > 1.1 && p[2] < 0.6 ? (p[1] > 1.3 && p[1] < 1.6 && blanco(c) ? tira(c) : p[0] > 0.2 && p[0] < 0.42 && p[1] > 1.18 && p[1] < 1.33 && oro(c) ? vino(1) : undefined) : undefined) ?? arma(c),
  tan: (p, n, c, h) => (h === 37 ? pendon(p, c, -0.49, 2.93, 0.24) : abs(p[0]) < 1.15 && p[1] > 1.55 && p[2] > 0.1 && p[2] < 0.85 && blanco(c) ? tira(c) : abs(p[0]) > 1.3 && p[2] > 1.6 && p[1] > 1 && blanco(c) ? { c: CHAPA } : undefined) ?? bordo(c),
  exp: (p, n, c, h) => (abs(p[0]) > 0.55 && p[2] > -1.75 && p[2] < -1.1 && p[1] > 0.77 && p[1] < 0.96 && c[1] > 0.12 && c[2] > c[0] * 0.5 ? { c: CHAPA } : h === 12 ? pendon(p, c, 0.61, 2.14, 0.165) : abs(p[0]) < 0.16 && p[2] < -1.8 && p[1] > 0.95 && p[1] < 1.3 && oro(c) ? vino(1) : undefined) ?? bordo(c),
};

/**
 * El Onagro es el del mod, sin nada encima: un camión largo de orugas con dos bancos de tubos que giran y cabecean juntos. En las reglas de acá la bestia tira con cañón: los dos bancos disparan de a uno.
 * Se le sacan los cohetes sueltos y el gato de apoyo, que en marcha arrastraba.
 */
const onagro = (p, n, c) => {
  const [x, y, z] = [abs(p[0]), p[1], p[2]];
  // los rótulos del costado y las chapitas con número de los bancos quedan lisos
  if (x > 1.78 && x < 2.62 && y > 1.44 && y < 2.03 && (blanco(c) || (c[0] > 0.09 && !oro(c)))) return { c: GRIS }; if (x > 1.74 && x < 2.16 && y > 3.5 && y < 4.12 && z > 1.38 && z < 2.2 && !oro(c)) return { c: CHAPA };
  // el frente, con los dos postigos rojos y la tira blanca en el medio, parecía una cara enojada: dos parabrisas de vidrio oscuro, parejos y nítidos, con su marco de hierro, y lo demás vino como el techo
  if (n[2] < -0.2 && z < -3.7 && y > 2.6 && y < 3.3 && x < 1.45) { const u = x - 0.16, v = 1.36 - x, a = y - 2.69, b = 3.22 - y, m = min(u, v, a, b); if (m > 0.05) { const k = max(0, 1 - abs((p[0] * 0.5 + y * 0.9) % 0.62 - 0.31) / 0.05) * 0.5; return { c: VIDRIO.map((q) => q * (0.7 + a * 1.5 + k)) }; } if (m > -0.03) return { c: FIERRO }; if (blanco(c) || c[0] > c[1] * 2) return vino(0.8); }
  return bordo(c);
};
export const BESTIA = {
  arma: (K) => { K.modelo('NRE_bestia', { en: lugar(0, 0, 0, { e: 1.25 }), sin: ['gato', /^misil/], retoca: onagro }); },
  piezas: { casco: 'hull', torre: 'torre', canon: 'cuna', boca: [['boca_D', 0, 0, 0], ['boca_I', 0, 0, 0]], rueda: 'rueda_D2', resorte: [60, 8, 0.7] },
};
/**
 * El Testudo, del mod. Los campos, en ../convertir.mjs. Va con la hoja del Explorador, que es la que tiene vino y marfil en paños grandes: con la del Tanque, casi toda gris, el caparazón quedaba a manchas.
 * La pintura no es la del mod: se elige por pieza suelta de la malla, así un tono no corta una chapa por la mitad. Las tres hileras del lomo van en vino claro, vino oscuro y hierro, los escudos de abajo alternados, la trompa y los cohetes en marfil.
 * La pared de escudos que se abre al parar es una pieza aparte (tools/edificios/nre.mjs) y la mueve la vista.
 */
const TONOS = [0x141414, 0x4a4a4a, 0x7d1f1c, 0x451416, 0xe2cfa2, 0xa87434].map(web), [NEGRO, ACERO, CLARO, OSCURO, MARFIL, OCRE] = [0, 1, 2, 3, 4, 5];
/** De qué tono va una pieza, por su hueso y por la caja que ocupa, en metros. */
const deTono = (h, n, a, b) => {
  if (h === 'canon') return a[2] < -2 && b[2] - a[2] < 0.5 ? OCRE : ACERO; if (/^misil/.test(h)) return MARFIL; if (/^llama/.test(h)) return OCRE; if (h === 'torre') return n > 200 ? CLARO : n === 64 ? MARFIL : a[1] > 2.95 ? OCRE : ACERO; if (h !== 'hull') return NEGRO;
  const ancho = b[0] - a[0], largo = b[2] - a[2]; if (max(abs(a[0]), abs(b[0])) > 1.565 && ancho < 0.2) return Math.floor((a[2] + 2.7) / 0.84) & 1 ? OSCURO : CLARO; if (ancho < 2.7) return largo > 6 ? NEGRO : ACERO;
  return largo > 6 ? CLARO : b[2] < -2.4 ? MARFIL : b[2] < -1.5 ? CLARO : b[1] < 1.8 ? OSCURO : b[1] < 2.3 ? CLARO : ACERO;
};
const testudo = () => {
  const M = leer('mod:NRE_mecanizada@6.8'), G = soldar({ ...M, I: M.I[0] }), I = G.I, u = [], id = new Map(), de = (a) => { while (u[a] !== a) a = u[a]; return a; }, re = Array.from({ length: G.P.length / 3 }, (_, i) => { const k = [0, 1, 2].map((q) => Math.round(G.P[i * 3 + q] * 500)).join() + ',' + G.H[i * 2]; if (!id.has(k)) { id.set(k, u.length); u.push(u.length); } return id.get(k); });
  for (let t = 0; t < I.length; t += 3) { const a = de(re[I[t]]); u[de(re[I[t + 1]])] = a; u[de(re[I[t + 2]])] = a; } const C = new Map(); for (let t = 0; t < I.length; t++) { const k = de(re[I[t]]), o = C.get(k) ?? C.set(k, { h: M.huesos[G.H[I[t] * 2]].n, n: 0, a: [9, 9, 9], b: [-9, -9, -9] }).get(k); o.n += 1 / 3; for (let q = 0; q < 3; q++) { const v = G.P[I[t] * 3 + q]; o.a[q] = min(o.a[q], v); o.b[q] = max(o.b[q], v); } }
  for (const o of C.values()) o.t = deTono(o.h, Math.round(o.n), o.a, o.b); return { ...M, ...G, mat: Uint8Array.from({ length: I.length / 3 }, (_, t) => C.get(de(re[I[t * 3]])).t), mats: TONOS.map((c) => () => ({ c })) };
};
export const UNICA = { k: 'tes', arma: testudo, piezas: { casco: 'hull', torre: 'torre', canon: 'canon', boca: ['muzzle_canon'], rueda: 'rueda_D0' }, tex: 'exp', retazos: { lado: 12, cuantos: 12 }, bando: (p, n) => n[1] > 0.5 && p[2] > 1.75 && p[2] < 2.7 && p[1] > 2 };
