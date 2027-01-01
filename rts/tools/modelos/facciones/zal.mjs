/** Albión: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs ZAL --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs ZAL obr --en /tmp/x */
import { liso, web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
import { leer } from '../leer.mjs';
export const OBRERO = {
  cuerpo: 'asalto', casco: web(0x1d2026), mas: [web(0xc99a4a)], pantalon: web(0x2b2723), lona: web(0x6e4a2c), tiras: web(0xd9c9a4),
  // gorra chata de fábrica, ancha y casi negra, echada para adelante, con antiparras de bronce en la visera
  sombrero: (c) => { c.torno([[0.15, -0.02], [0.17, 0.03], [0.24, 0.055], [0.25, 0.085], [0.2, 0.125], [0, 0.14]], 14); c.tronco([[-0.14, -0.13], [0.14, -0.13], [0.11, -0.3], [-0.11, -0.3]], [[-0.01, 0], [0.03, 0.01]], { sin: '' }); c.de(10); for (const x of [-0.07, 0.07]) c.en([[1, 0, 0], [0, 0.35, -0.94], [0, 0.94, 0.35], [x, 0.09, -0.2]], (o) => o.cilindro(0.055, 0, 0.05, 8)); },
  // delantal de cuero sobre el pantalón; las mangas, de la misma camisa, que tapan el brazalete rojo del shooter
  viste: (k, p, tela) => (/^(th|hips)/.test(k) && p[2] < -0.02 ? tela(web(0x6b4326), 0.25) : /^ua/.test(k) ? { ...tela([0.6, 0.6, 0.6], 0.3), b: 1 } : undefined),
};
/**
 * El rojo del shooter se va entero y en su lugar entra el celeste de la casa: con blanco y en redondo era una escarapela de aviación, y en los escudos, un engranaje rojo que hoy es de otros. Rojo es lo que casi no tiene
 * verde, o el gastado de las telas, que tira a rosa; el cuero y el cobre, que tiran a naranja, quedan como están. El engranaje claro sobre un redondel, aun sin rojo, se seguía leyendo como escarapela: se tapa con el
 * color de la chapa de al lado y va una placa de latón con el martillo de su escudo. Y en las armas no queda blanco: lo que era blanco es latón.
 */
const ESMALTE = web(0x5596de), LONA = web(0x656b58), OLIVA = [0.08, 0.09, 0.057], PARDO = [0.12, 0.09, 0.05], LATON = web(0xa9854a), NEGRO = web(0x1f1c19), { hypot, abs } = Math;
const sinRojo = (c) => { const M = Math.max(...c); if (M !== c[0] || M < 0.035 || !((c[1] < c[0] * 0.22 && c[2] < c[0] * 0.3) || (c[1] < c[0] * 0.38 && c[2] < c[0] * 0.5 && c[2] > c[1] * 0.72))) return; const k = 0.35 + Math.min(1, M * 3) * 0.65; return { c: ESMALTE.map((v) => v * k) }; };
const sinBlanco = (c) => (c[1] > 0.3 && c[2] > c[0] * 0.55 ? { c: LATON.map((v) => v * (0.55 + c[1] * 0.6)) } : undefined);
/** La placa: `u` a lo ancho y `v` para arriba, desde el centro; `m`: medio alto. Un martillo de cabo corto. */
const placa = (u, v, m) => { u = abs(u) / m; v /= m; return u > 1.25 || abs(v) > 1 ? null : (u < 0.15 && v > -0.72 && v < 0.2) || (u < 0.62 && v > 0.16 && v < 0.66) ? NEGRO : u > 1.13 || abs(v) > 0.88 ? LATON.map((q) => q * 0.45) : LATON; };
/** Los redondeles de un modelo: [hueso, eje que mira, x, y, z, radio, medio alto de la placa, color de al lado]. Valen para los dos costados. */
const chapas = (L, resto) => (p, n, c, h) => { for (const [H, eje, x, y, z, R, m, k] of L) { if (h !== H) continue; const q = [abs(p[0]) - x, p[1] - y, p[2] - z], [u, v] = eje === 0 ? [q[2], q[1]] : eje === 1 ? [q[0], -q[2] * 1.08] : [q[0], q[1]]; if (hypot(u, v) < R && abs(q[eje]) < 0.14) return { c: placa(u, v, m) ?? k }; } return resto(p, n, c); };
const todo = (p, n, c) => sinRojo(c), arma = (p, n, c) => sinBlanco(c) ?? sinRojo(c);
export const RETOCA = {
  nav: (p, n, c) => { const X = abs(p[0]) - 2.62, Z = p[2] - 1.18; return abs(p[0]) < 1.8 || hypot(X, Z) > 0.4 ? sinRojo(c) : { c: placa(X, -Z, 0.27) ?? LONA.map((v) => v * (0.9 + 0.2 * abs(Math.sin(p[2] * 60)))) }; },
  art: chapas([[1, 2, 0.48, 1.575, -0.6, 0.185, 0.115, PARDO]], arma), mg: chapas([[1, 2, 0.28, 1.41, -0.39, 0.15, 0.09, PARDO]], arma), fus: todo, at: todo,
  tan: chapas([[2, 0, 0.92, 2.3, 0.29, 0.2, 0.12, OLIVA], [1, 0, 1.55, 1.095, -2.755, 0.155, 0.095, OLIVA], [1, 1, 0, 1.455, -2.89, 0.19, 0.11, OLIVA]], todo),
  exp: chapas([[1, 0, 0.75, 1.425, 0.12, 0.15, 0.095, OLIVA], [2, 0, 0.59, 2.22, 0.18, 0.11, 0.075, OLIVA]], todo),
};

/**
 * El Percherón, el tanque pesado de Albión: alto y ancho como un caballo de tiro, lento y manso hasta que tira. Todo hecho a mano, de chapa remachada.
 * De arriba se lee por cuatro cosas: dos orugas en rombo casi tan altas como el casco, el techo y los faldones sangre de buey, dos torres una encima de la otra (la grande sangre, la chica oliva) y un caño con zunchos de bronce.
 * Los grises van tibios, tirando a oliva: los fríos, con el cielo encima, se veían celestes. Celeste no lleva ninguna pieza: sólo la franja que pone marca.mjs y el paño.
 */
const { sin, cos, PI, max, min, round, floor, sqrt } = Math, OLIVO = [web(0x37351f), web(0x565233)], SANGRE = [web(0x3f1c16), web(0x66332a)], BRONCE = web(0xb08a4c), ACERO = web(0x3d3a34), HIERRO = web(0x272420), CREMA = web(0xcfc1a0), GOMA = web(0x9d8d6e), MANTA = web(0x82704e), MADERA = web(0x5a4028);
/** Chapa remachada: juntas cada `a` por `b` metros y una fila de remaches a cada lado de la junta. Se dibuja según para dónde mira la cara. */
const mod = (a, b) => ((a % b) + b) % b, onda = (p) => 0.5 + 0.25 * sin(p[0] * 1.7 + p[2] * 0.9) + 0.25 * sin(p[2] * 2.3 - p[1] * 1.9 + p[0] * 0.6);
const chapa = ([c0, c1], a, b, r) => (p, n) => {
  const m = n.map(abs), [u, v] = m[1] >= m[0] && m[1] >= m[2] ? [p[0], p[2]] : m[0] >= m[2] ? [p[2], p[1]] : [p[0], p[1]], du = a / 2 - abs(mod(u, a) - a / 2), dv = b / 2 - abs(mod(v, b) - b / 2), k = onda(p);
  const re = min(hypot(du - 0.13, mod(v, 0.3) - 0.15), hypot(dv - 0.13, mod(u, 0.3) - 0.15)), g = 1 - 0.55 * max(0, 1 - min(du, dv) / 0.045) + (re < 0.055 ? 0.55 : re < 0.095 ? -0.22 : 0);
  return { c: c0.map((q, i) => (q + (c1[i] - q) * k) * g), r, e: 0 };
};
/** La oruga: el rombo por donde corren las tejas, en [z, y], con las puntas redondeadas y medido a lo largo. Empieza abajo atrás y va para el frente por arriba, como en la marcha. */
const ROMBO = (() => {
  let L = [[3.5, 0.1], [4.55, 0.75], [4.75, 1.7], [3.5, 2.8], [-1.7, 3.02], [-4.4, 2.78], [-5.0, 1.55], [-4.5, 0.65], [-3.3, 0.1]];
  for (let v = 0; v < 2; v++) L = L.flatMap((p, i) => { const q = L[(i + 1) % L.length], l = hypot(q[0] - p[0], q[1] - p[1]), t = min(0.25, 0.35 / l); return [t, 1 - t].map((k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); });
  const S = [0]; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; S.push(S[i] + hypot(q[0] - p[0], q[1] - p[1])); }); const total = S.at(-1);
  return { total, L, en: (s) => { s = mod(s, total); let i = 0; while (S[i + 1] < s) i++; const p = L[i], q = L[(i + 1) % L.length], k = (s - S[i]) / (S[i + 1] - S[i]); return { z: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k }; } };
})();
const TEJAS = 34, VUELTAS = 5, RADIO = ROMBO.total / (2 * PI * VUELTAS);      // en un ciclo la oruga da una vuelta entera y las ruedas, cinco
const teja = (s) => { const a = ROMBO.en(s - 0.3), b = ROMBO.en(s + 0.3), m = ROMBO.en(s); return { ...m, gx: Math.atan2(b.y - a.y, -(b.z - a.z)) }; };      // camino al revés del giro: abajo la teja va para atrás
export const BESTIA = {
  arma: (K) => {
    K.eje('suelo'); K.eje('casco', 'suelo', [0, 1.4, 0]); const S = K.idx.suelo, C = K.idx.casco, L = (c, r) => K.pinta(liso(c, r)), costado = (x, o) => lugar(x, 0, 0, { gy: -PI / 2, ...o });      // con `costado`, un perfil [z, y] se estira a lo ancho
    const m = { oliva: K.pinta(chapa(OLIVO, 1.3, 1.15, 0.6)), sangre: K.pinta(chapa(SANGRE, 1.5, 9, 0.6)), sangreT: K.pinta(chapa(SANGRE, 0.8, 9, 0.6)), bronce: L(BRONCE, 0.32), acero: L(ACERO, 0.45), hierro: L(HIERRO, 0.7), crema: L(CREMA, 0.9), goma: L(GOMA, 0.95), manta: L(MANTA, 0.95), madera: L(MADERA, 0.9), teja: K.pinta((p) => ({ c: web(0x35322f).map((v) => v * (0.8 + 0.4 * onda(p))), r: 0.7, e: 0 })) };
    // orugas: las tejas de los dos lados van en el mismo hueso
    for (let i = 0; i < TEJAS; i++) {
      const s0 = (i / TEJAS) * ROMBO.total, a = teja(s0), l = (ROMBO.total / TEJAS) * 0.46; K.eje('teja' + i, 'suelo', [0, a.y, a.z], (k) => { const b = teja(s0 + k * ROMBO.total); return { t: [0, b.y - a.y, b.z - a.z], gx: b.gx - a.gx }; });
      for (const s of [-1, 1]) K.de(m.teja, K.idx['teja' + i]).en(lugar(s * 2.75, a.y, a.z, { gx: a.gx }), (o) => { o.caja(-0.6, -0.07, -l, 0.6, 0.07, l, { sin: '' }); o.de(m.hierro, K.idx['teja' + i]).caja(-0.6, 0.07, -0.09, 0.6, 0.16, 0.07); });
    }
    // el costado de adentro, y cuatro ruedas grandes por lado que asoman bajo el faldón
    K.de(m.hierro, S); const hondo = ROMBO.L.map(([z, y]) => [z * 0.95, 1.5 + (y - 1.5) * 0.9]); for (const s of [-1, 1]) K.en(costado(s * 2.6), (o) => o.perfil(hondo, -0.32, 0.32, { cerrado: true }));
    [-3.05, -1.05, 0.95, 2.95].forEach((z, i) => { const n = 'rueda' + i; K.eje(n, 'suelo', [0, RADIO, z], (k) => ({ gx: -k * PI * 2 * VUELTAS })); for (const s of [-1, 1]) K.en(lugar(s * 3.12, RADIO + 0.06, z, { gz: -s * PI / 2 }), (o) => { const h = K.idx[n]; o.de(m.hierro, h).torno([[0.66, -0.17], [0.66, 0.15], [0.54, 0.2]], 14, { suave: 25 }); o.de(m.oliva, h).torno([[0.54, 0.2], [0.24, 0.1]], 14, { suave: 25 }); o.de(m.bronce, h).torno([[0.24, 0.08], [0.24, 0.24], [0, 0.26]], 8, { suave: 0 }); }); });
    // casco: de costado, cuña adelante y popa derecha; el techo, achaflanado
    K.de(m.oliva, C).en(costado(0), (o) => o.perfil([[-4.75, 1.5], [-4.15, 0.75], [4.1, 0.75], [4.55, 1.5], [4.4, 2.75], [-2.7, 2.95], [-4.6, 2.25]], -2.08, 2.08, { cerrado: true, suave: 0 })); K.de(m.sangre, C).tronco([[-2.08, -2.95], [2.08, -2.95], [2.08, 4.35], [-2.08, 4.35]], [[2.7, 0], [2.95, 0], [3.35, 0.42]]);
    K.de(m.sangre, C).tronco([[-1.75, -4.92], [1.75, -4.92], [1.75, -4.5], [-1.75, -4.5]], [[1.3, 0.05], [1.95, 0]], { sin: '' }); K.de(m.bronce, C).caja(-1.75, 1.95, -4.92, 1.75, 2.04, -4.55, { sin: '' });
    // mirillas y faros del frente (apagados: son faros, no ojos)
    for (const [x, w] of [[-1.15, 0.42], [0.35, 0.3]]) K.en(lugar(x, 2.62, -3.72, { gx: 0.355 }), (o) => { o.de(m.bronce, C).caja(-w - 0.09, 0, -0.2, w + 0.09, 0.1, 0.2); o.de(m.hierro, C).caja(-w, 0.08, -0.1, w, 0.13, 0.1); });
    for (const x of [-1.72, 1.72]) K.en(lugar(x, 2.5, -4.35, { gx: -PI / 2 }), (o) => { o.de(m.bronce, C).torno([[0.12, -0.1], [0.27, 0.16], [0.27, 0.3], [0.2, 0.3]], 10, { suave: 25 }); o.de(m.crema, C).torno([[0.2, 0.27], [0, 0.29]], 10); });
    // faldones sangre de buey con el filo de bronce, su cubo de bronce de ocho lados, y el fleco de goma crema, en tiras, como los cascos del caballo de tiro
    const F = [[-4.62, 1.3], [-4.85, 1.72], [-4.3, 2.62], [-1.65, 2.86], [3.4, 2.64], [4.5, 1.72], [4.25, 1.3]];
    for (const s of [-1, 1]) {
      K.de(m.sangre, C).en(costado(s * 3.47), (o) => o.perfil(F, -0.07, 0.07, { cerrado: true, suave: 0 })); K.de(m.bronce, C); for (let i = 1; i < 5; i++) K.barra([s * 3.47, F[i][1], F[i][0]], [s * 3.47, F[i + 1][1], F[i + 1][0]], 0.08, 4, { puntas: false });
      K.en(lugar(s * 3.53, 2.02, -0.15, { gz: -s * PI / 2 }), (o) => { o.de(m.bronce, C).torno([[0.52, 0], [0.46, 0.1], [0.2, 0.1], [0.2, 0.2], [0, 0.2]], 8, { suave: 0 }); });
      K.de(m.goma, C); const tiras = 22; for (let i = 0; i < tiras; i++) { const z = -4.55 + ((i + 0.5) / tiras) * 8.75, q = [0, 0.09, 0.03, 0.12, 0.05][(i * 3) % 5]; K.en(lugar(s * 3.47, 1.36, z, { gz: s * (0.1 + (i % 2) * 0.07) }), (o) => o.tronco([[-0.03, -0.2], [0.05, -0.2], [0.05, 0.2], [-0.03, 0.2]], [[-0.52 + q, 0], [0, 0]], { sin: 'y+' })); }
    }
    // cubierta de atrás: escapes, rejilla, una escotilla, la caja de herramientas y el banquito
    // la escotilla: aro de hierro y la tapa cerrada encima, de la misma chapa que tiene alrededor, con su bisagra atrás y la manija
    const tapa = (o, h, r, k) => { o.de(m.hierro, h).torno([[r + 0.1, 0], [r + 0.1, 0.09], [r + 0.02, 0.12]], 10, { suave: 20 }); o.de(k, h).torno([[r + 0.03, 0.1], [r + 0.03, 0.18], [r * 0.7, 0.24], [0, 0.25]], 10, { suave: 20 }); o.de(m.hierro, h).caja(-r * 0.5, 0.05, r - 0.04, r * 0.5, 0.23, r + 0.16, { sin: 'y-' }); o.de(m.bronce, h).caja(-r * 0.3, 0.22, -r * 0.55, r * 0.3, 0.29, -r * 0.4, { sin: 'y-' }); };
    for (const x of [-1.25, 1.25]) { K.de(m.acero, C).barra([x, 3.2, 3.75], [x, 5, 3.85], 0.2, 8); K.de(m.bronce, C).en(lugar(x, 4.85, 3.84), (o) => o.torno([[0.2, 0], [0.29, 0.06], [0.29, 0.24], [0.2, 0.26], [0.16, 0.1], [0, 0.1]], 8, { suave: 20 })); }
    K.de(m.hierro, C).caja(-0.85, 3.35, 2.95, 0.85, 3.4, 3.75); K.de(m.acero, C); for (let i = 0; i < 5; i++) K.caja(-0.85, 3.38, 3 + i * 0.16, 0.85, 3.46, 3.08 + i * 0.16); K.en(lugar(-1.05, 3.34, 2.2), (o) => tapa(o, C, 0.4, m.sangre));
    K.de(m.sangreT, C).caja(0.55, 3.34, 1.85, 1.6, 3.72, 2.45, { bisel: 0.06 }); K.de(m.bronce, C); for (const x of [0.8, 1.35]) K.caja(x - 0.05, 3.34, 1.8, x + 0.05, 3.76, 2.5); K.de(m.madera, C).caja(-0.95, 2.1, 4.5, 0.95, 2.2, 4.95, { sin: '' }); K.de(m.acero, C); for (const x of [-0.8, 0.8]) K.barra([x, 1.65, 4.5], [x, 2.12, 4.88], 0.05, 4);
    // torre grande de diez lados sobre su aro de bronce, y la chica encima, con su caño corto: giran juntas
    const TZ = -0.6; K.eje('torre', 'casco', [0, 3.35, TZ]); const T = K.idx.torre; K.de(m.bronce, T).en(lugar(0, 3.33, TZ), (o) => o.torno([[2.02, 0], [2.02, 0.15], [1.8, 0.17]], 20, { suave: 25 }));
    K.de(m.sangreT, T).en(lugar(0, 3.48, TZ, { gy: PI / 10 }), (o) => o.torno([[1.9, 0], [1.8, 0.85], [1.45, 1.2], [0, 1.24]], 10, { suave: 0 })); K.de(m.oliva, T).tronco([[-1.05, TZ + 1.2], [1.05, TZ + 1.2], [0.95, TZ + 2.45], [-0.95, TZ + 2.45]], [[3.72, 0.08], [3.85, 0], [4.45, 0], [4.55, 0.1]], { sin: '' });
    K.de(m.bronce, T).en(lugar(0, 4.7, TZ + 0.25), (o) => o.torno([[1.1, 0], [1.1, 0.11], [0.95, 0.12]], 16, { suave: 25 })); K.de(m.oliva, T).en(lugar(0, 4.8, TZ + 0.25, { gy: PI / 8 }), (o) => o.torno([[1, 0], [0.95, 0.52], [0.72, 0.74], [0, 0.77]], 8, { suave: 0 })); K.en(lugar(0.12, 5.55, TZ + 0.42), (o) => tapa(o, T, 0.34, m.oliva)); K.en(lugar(-1.12, 4.62, TZ - 0.42), (o) => tapa(o, T, 0.27, m.sangreT));
    K.de(m.acero, T).barra([0, 5.18, TZ - 0.6], [0, 5.22, TZ - 2.05], 0.12, 7); K.de(m.bronce, T).barra([0, 5.215, TZ - 1.9], [0, 5.22, TZ - 2.12], 0.17, 7); for (const s of [-1, 1]) K.en(lugar(s * 0.82, 4.2, TZ - 1.5, { gy: -s * 0.63 }), (o) => { o.de(m.bronce, T).caja(-0.27, -0.09, -0.24, 0.27, 0.09, 0, { sin: '' }); o.de(m.hierro, T).caja(-0.2, -0.045, -0.27, 0.2, 0.045, -0.2, { sin: '' }); });
    // el caño: mantelete, manta de lona arrugada en el arranque y tres zunchos de bronce
    const Y = 3.98; K.eje('canon', 'torre', [0, Y, TZ - 1.5]); const N = K.idx.canon; K.de(m.sangreT, N).tronco([[-0.62, TZ - 2.15], [0.62, TZ - 2.15], [0.62, TZ - 1.4], [-0.62, TZ - 1.4]], [[Y - 0.42, 0.08], [Y - 0.3, 0], [Y + 0.3, 0], [Y + 0.42, 0.08]], { sin: '' });
    K.eje('culata', 'canon', [0, Y, TZ - 1.8]); const Q = K.idx.culata; K.en(lugar(0, Y, TZ - 1.8, { gx: -PI / 2 }), (o) => {
      o.de(m.acero, Q).torno([[0.34, 0], [0.31, 2.2], [0.28, 5.05], [0.18, 5.08], [0.17, 4.7], [0, 4.7]], 12, { suave: 30 }); o.de(m.manta, Q).torno([[0.52, 0.2], [0.6, 0.45], [0.5, 0.7], [0.55, 0.95], [0.45, 1.2], [0.47, 1.45], [0.33, 1.6]], 9, { suave: 20 }); o.de(m.bronce, Q); for (const [y, r] of [[2.05, 0.4], [3.35, 0.38], [4.72, 0.4]]) o.torno([[r - 0.1, y - 0.02], [r, y], [r, y + 0.34], [r - 0.12, y + 0.37]], 12, { suave: 20 });
    });
  },
  piezas: { casco: 'casco', torre: 'torre', canon: 'canon', culata: 'culata', retro: 0.8, boca: [['culata', 0, 0, -5.1]], rueda: 'rueda1', resorte: [60, 8, 0.7] },
};
/** El Tejón, del mod. Los campos, en ../convertir.mjs. */
export const UNICA = { k: 'tej', arma: () => leer('mod:ZAL_mecanizada@6'), piezas: { casco: 'ifv_hull', torre: 'turret', canon: 'cannon', boca: [['cannon', 0, 0, -1.6]], rueda: 'roll0' }, tex: 'tan' };
