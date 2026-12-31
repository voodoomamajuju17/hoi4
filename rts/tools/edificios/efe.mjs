/** Edificios del Imperio: piedra, madera, chapa verde y filos dorados. El frente mira a +z, que es de donde mira la cámara. */
import { arbol, azar, baliza, cajon, cano, escalera, lugar, mastil, parapeto, poli, ronda, tambor, techo, ventilador } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, saltada, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, sqrt, PI } = Math;

/** Corona de laurel centrada en 0,0 con radio 1: 1 donde hay hoja. */
const laurel = (x, y) => { const a = Math.atan2(abs(x), -y), r = hypot(x, y); if (a > 2.75 || r > 1.25 || r < 0.6) return 0; const n = 9, k = a / (2.75 / n), i = floor(k), f = k - i - 0.5; let m = linea(r - 0.93, 0.035); for (const l of [1, -1]) { const q = r - 0.93 - l * 0.1 - l * f * 0.1, t = f * 1.5; m = max(m, 1 - suave(0.75, 1.0, hypot(t * 1.5, q / 0.105))); } return i >= 0 ? m : 0; };
const VERDE = hex(0x4f6a35), VERDE2 = hex(0x35492a), VERDE3 = hex(0x6d8443), PIEDRA = hex(0xa79f7e), PIEDRA2 = hex(0x7d7859), MUSGO = hex(0x5f6c35), ORO = hex(0xd2a548), ORO2 = hex(0x86622a), LENA = hex(0x6d4a2e), LENA2 = hex(0x472f1e), HIERRO = hex(0x474c44), TIBIA = hex(0xffcf82);
const camufla = (x, y, s) => { const a = nubes(x, y, 3, 3, s), b = nubes(x, y, 4, 4, s + 40); return a > 0.56 ? VERDE2 : b > 0.58 ? VERDE3 : b < 0.36 ? hex(0x5b5a34) : VERDE; };
const sillar = (x, y, px = 1, py = 0.5) => { const g = grilla(x, y, px, py, 0.5), t = dado(g.i, g.j, 3), m = nubes(x, y, 8, 8, 1); return { g, c: mezcla(mezcla(PIEDRA2, PIEDRA, 0.45 + t * 0.4 + m * 0.3), MUSGO, suave(0.55, 0.85, nubes(x, y, 5, 5, 9)) * 0.55), h: suave(0, 0.05, g.d) * (0.05 + t * 0.025) + m * 0.02 }; };
/** Pinturas del Imperio: ver pintura.mjs. */
export const PINTURAS = {
  piedra: [4, (x, y) => { const s = sillar(x, y); return { c: s.c, h: s.h, r: 0.95 }; }],
  chapa: [3, (x, y) => { const o = 0.5 + 0.5 * cos((x / 0.25) * 2 * PI), p = mod(y, 1.5), t = nubes(x, y, 6, 6, 4), ox = chorrea(x, y, 8) * suave(1.5, 0.2, p); return { c: mezcla(mezcla(VERDE2, VERDE, 0.45 + 0.55 * t), hex(0x74502c), ox * 0.45), h: o * 0.06 + (p < 0.05 ? 0 : 0.03), r: 0.7 }; }],
  escama: [3, (x, y) => {      // escudos de seis lados con el filo dorado
    const px = 1.5, py = 1.5 * 0.866 * (3 / 2.598), j = floor(y / py), M = [9, 0, 0, 9]; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const J = j + q, X = (floor(x / px) + p + (J & 1 ? 0.5 : 0) + 0.25) * px, Y = (J + 0.5) * py, d = hypot(x - X, y - Y); if (d < M[0]) { M[3] = M[0]; M[0] = d; M[1] = mod(floor(x / px) + p, 2); M[2] = mod(J, 2); } else if (d < M[3]) M[3] = d; }
    const f = M[3] - M[0], filo = 1 - suave(0.1, 0.17, f), t = dado(M[1], M[2], 5), n = nubes(x, y, 9, 9, 6), c = mezcla(VERDE2, VERDE3, 0.25 + t * 0.35 + n * 0.45); return { c: mezcla(c, por(ORO, 0.75 + n * 0.45), filo), h: filo * 0.1 + suave(0.1, 0.7, f) * 0.16 + n * 0.03, r: filo > 0.5 ? 0.45 : 0.75 };
  }],
  madera: [3, (x, y) => { const g = grilla(x, y, 0.3, 3), t = dado(g.i, 0, 2), v = nubes(x, y, 40, 3, 5), n = linea(mod(y + t * 3, 1.5) - 0.75, 0.02); return { c: por(mezcla(LENA2, LENA, 0.3 + t * 0.5 + v * 0.4), 1 - n * 0.4), h: suave(0, 0.03, g.d) * (0.04 + t * 0.02) + v * 0.01, r: 0.9 }; }],
  oro: [2, (x, y) => { const n = nubes(x, y, 6, 6, 3), d = min(mod(x, 1), 1 - mod(x, 1)), s = linea(d, 0.015); return { c: por(mezcla(ORO2, ORO, 0.35 + n * 0.75), 1 - s * 0.45), h: -s * 0.03 + n * 0.03, r: 0.38 }; }],
  camo: [6, (x, y) => { const g = grilla(x, y, 2, 2), s = saltada(g.d, x, y, 7, 0.09), n = nubes(x, y, 18, 18, 8), rem = 1 - suave(0.03, 0.05, hypot(mod(x, 0.5) - 0.25, min(mod(y, 2), 2 - mod(y, 2)) - 0.12)); return { c: mezcla(mezcla(por(camufla(x, y, 11), 0.85 + n * 0.35), HIERRO, linea(g.d, 0.03) * 0.8), hex(0x8f917c), s * 0.6), h: suave(0, 0.05, g.d) * 0.05 + rem * 0.03, r: 0.75 }; }],
  bando: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 7, 7, 2), c = 0.72 + n * 0.3 - chorrea(x, y, 5) * 0.18, s = saltada(g.d, x, y, 3, 0.05) > 0.62; return { c: s ? HIERRO : [c, c, c], h: suave(0, 0.04, g.d) * 0.035, r: 0.6, b: s ? 0 : 1 }; }],
  ventana: [3, (x, y) => {     // una por paño: arco, marco dorado y luz adentro
    const s = sillar(x, y, 0.75, 0.375), X = x - 1.5, w = 0.55, y0 = 0.75, y1 = 1.75, d = y > y1 ? hypot(X, y - y1) - w : max(abs(X) - w, y0 - y), marco = 1 - suave(0.1, 0.13, abs(d - 0.06)), vid = d < 0.01, cruz = vid && (abs(X) < 0.035 || abs(y - 1.35) < 0.03 || abs(y - 1.9) < 0.03), zoc = y < 0.34;
    const c = marco > 0.5 ? por(ORO, 0.95) : cruz ? LENA2 : vid ? mezcla(hex(0x9a6a2c), TIBIA, suave(0.7, 2.2, y) * 0.8) : zoc ? por(PIEDRA2, 0.8) : s.c; return { c, h: marco * 0.12 + (vid ? (cruz ? -0.03 : -0.12) : zoc ? 0.09 : s.h), r: vid ? 0.25 : marco > 0.5 ? 0.45 : 0.95, e: vid && !cruz ? 0.62 : 0 };
  }],
  porton: [1, (x, y) => {      // justo: una hoja a cada lado, claveteadas, con el laurel al medio
    const X = x - 0.5, m = min(min(x, 1 - x), 1 - y), marco = m < 0.07, n = nubes(x, y, 9, 9, 3), hoja = grilla(x, y, 0.125, 1), L = laurel(X / 0.26, (y - 0.56) / 0.26), jn = linea(X, 0.006), zun = y > 0.12 && y < 0.18 || y > 0.86 && y < 0.92 && !marco; return { c: marco ? por(ORO, 0.7 + n * 0.4) : L > 0.5 ? ORO : jn > 0.5 ? por(HIERRO, 0.3) : zun ? por(ORO2, 0.8 + n * 0.4) : mezcla(LENA2, LENA, 0.2 + dado(hoja.i, 1, 4) * 0.4 + n * 0.3), h: marco ? 0.03 : L * 0.02 + (zun ? 0.012 : 0) + suave(0, 0.01, hoja.d) * 0.01, r: 0.7 };
  }],
  piso: [3, (x, y) => { const g = grilla(x, y, 1.5, 0.75, 0.5), t = dado(g.i, g.j, 8), n = nubes(x, y, 9, 9, 7), p = suave(0.5, 0.8, nubes(x, y, 6, 6, 12)); return { c: mezcla(mezcla(por(PIEDRA2, 0.85 + t * 0.2), por(PIEDRA, 0.9), n), MUSGO, max(linea(g.d, 0.04) * 0.75, p * 0.35)), h: suave(0, 0.06, g.d) * 0.03 + n * 0.012, r: 0.95 }; }],
  metal: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 8, 8, 6), rej = g.d > 0.16 && mod(g.i + g.j, 2) === 0, o = rej ? 0.5 + 0.5 * cos((y / 0.125) * 2 * PI) : 1; return { c: mezcla(por(HIERRO, 0.7 + n * 0.6), [0.05, 0.05, 0.045], rej ? 0.75 - o * 0.7 : linea(g.d, 0.02) * 0.6), h: o * 0.05 + suave(0, 0.03, g.d) * 0.03, r: 0.55 }; }],
  estandarte: [1, (x, y) => {  // justo: paño del bando con laurel y flecos dorados
    const m = min(min(x, 1 - x) * 1, min(y - 0.08, 1 - y) * 1.6), pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), or = (m > 0.035 && m < 0.075) || y < 0.08, L = laurel((x - 0.5) / 0.3, (y - 0.58) / 0.19); const f = or || L > 0.5; return { c: f ? por(ORO, pl) : [pl * 0.88, pl * 0.88, pl * 0.88], h: 0, r: 0.9, b: f ? 0 : 1 };
  }],
  laurel: [1, (x, y) => {      // justo: la corona pintada sobre la madera de la pista
    const g = grilla(x, y, 0.0625, 1), n = nubes(x, y, 9, 9, 3), L = laurel((x - 0.5) / 0.4, (y - 0.5) / 0.4), E = linea(hypot(x - 0.5, y - 0.5) - 0.15, 0.012); return { c: max(L, E) > 0.5 ? por(ORO, 0.85 + n * 0.3) : por(mezcla(LENA2, LENA, 0.3 + dado(g.i, 0, 2) * 0.5 + n * 0.3), 1 - linea(g.d, 0.003) * 0.6), h: 0, r: 0.8 };
  }],
  teja: [2, (x, y) => { const py = 0.25, j = floor(y / py), X = x + (j & 1 ? 0.125 : 0), i = floor(X / 0.25), u = X / 0.25 - i - 0.5, v = y / py - j, t = dado(mod(i, 8), mod(j, 8), 6), n = nubes(x, y, 5, 5, 4), b = v - (0.5 - sqrt(max(0, 0.25 - u * u))) * 0.7; return { c: por(mezcla(hex(0x3f5532), hex(0x6a7a3e), t * 0.55 + n * 0.45), b < 0.12 ? 0.55 : 1), h: (1 - v) * 0.06 + (b < 0.06 ? -0.05 : 0), r: 0.85 }; }],
  vidriera: [2, (x, y) => { const g = grilla(x, y, 0.5, 1), n = nubes(x, y, 4, 4, 9), f = g.d < 0.045, t = dado(g.i, g.j, 13); return { c: f ? por(ORO2, 1.05) : mezcla(hex(0x4c8a72), hex(0xa9e0b4), n * 0.7 + t * 0.3), h: f ? 0.06 : 0, r: f ? 0.5 : 0.18, e: f ? 0 : 0.6 + t * 0.12 }; }],
};


/** Cúpula con nervios dorados. n: gajos; r: radio; alto; `nervio`: ancho en radianes. */
function cupula(p, r, alto, capa, { n = 24, pisos = 7, nervios = 8, hasta = 1, grueso = 0.1, ancho = 0.07, nervio = 'oro', veces = 0 } = {}) {
  const f = (a, d) => [Math.max(0, cos(a) * (r + d)), sin(a) * (alto + d)], P = (d, m = pisos) => Array.from({ length: m + 1 }, (_, i) => f(((i / m) * hasta * PI) / 2, d)).map(([a, b]) => [a < 1e-3 ? 0 : a, b]);
  p.pone(capa).torno(P(0), n, { veces }); if (nervios) { p.pone(nervio); ronda(nervios, (a) => p.torno(P(grueso, 6), 1, { arco: ancho, desde: a - ancho / 2, suave: 60 }), PI / nervios); }
}
const aro = (p, capa, L, n = 24) => p.pone(capa).torno(L, n, { suave: 20 });
/** Torrecita redonda con tapa del bando y remate dorado. */
function garita(p, x, z, r, alto, { tapa = 1.5, y = 0 } = {}) {
  p.en(lugar(x, y, z), (o) => { o.pone('piedra').torno([[r * 1.06, -3], [r * 1.06, 0.6], [r, 0.8], [r * 0.94, alto]], 12); aro(o, 'oro', [[r * 0.95, alto - 0.05], [r * 1.16, alto + 0.12], [r * 1.16, alto + 0.34], [r * 1.02, alto + 0.42]], 12); o.pone('bando').torno([[r * 1.1, alto + 0.38], [r * 0.8, alto + tapa * 0.62], [r * 0.22, alto + tapa], [0, alto + tapa]], 12); o.pone('oro').en(lugar(0, alto + tapa, 0), (q) => q.torno([[0.12, 0], [0.24, 0.22], [0.05, 0.5], [0, 0.95]], 6)); });
}

export const PLANOS = {
  /** El Centro: el caparazón del gliptodonte de guerra, asentado sobre un zócalo de piedra, con cuatro garitas y el cañón arriba. */
  centro(p) {
    p.pone('piso').losa(17.5, 17.5, 0.45, { n: 9, chaflan: 4.4, borde: 'piedra' });
    p.pone('piedra').torno([[7, 0.4], [7, 0.75], [6.75, 0.95]], 24, { suave: 20 }); p.pone('ventana').torno([[6.7, 0.75], [6.6, 3.75]], 24); aro(p, 'oro', [[6.6, 3.55], [7.05, 3.75], [7.05, 4.05], [6.5, 4.25]]);
    p.en(lugar(0, 4, 0), (o) => { cupula(o, 6.55, 4.9, 'escama', { hasta: 0.86, veces: 12 }); const f = (a, d) => [cos(a) * (6.55 + d), sin(a) * (4.9 + d)]; o.pone('bando').torno([f(0.42, 0.06), f(0.44, 0.17), f(0.52, 0.17), f(0.6, 0.17), f(0.62, 0.06)], 24); });
    // corona: tambor dorado, terraza y torreta
    p.pone('piedra').torno([[2.5, 7.8], [2.4, 9]], 16); aro(p, 'oro', [[2.4, 8.8], [2.75, 9], [2.75, 9.3], [2.5, 9.4]], 16); p.pone('camo').torno([[2.5, 9.35], [0, 9.35]], 16);
    p.parte('torre', [0, 9.35, 0], () => { p.pone('camo').tronco([[-1.25, -1.5], [1.25, -1.5], [1.45, -0.5], [1.1, 1.2], [-1.1, 1.2], [-1.45, -0.5]], [[9.4, 0], [10.1, 0.05], [10.5, 0.4]]); p.pone('bando').caja(-0.62, 10.48, -1.0, 0.62, 10.58, 0.7); aro(p, 'oro', [[1.5, 9.36], [1.5, 9.5], [1.2, 9.5]], 12); });
    p.parte('canon', [0, 9.35, 0], () => { for (const s of [-0.42, 0.42]) { p.pone('metal').barra([s, 9.95, 1], [s, 10.35, 3.7], 0.17, 7); p.pone('oro').barra([s, 10.27, 3.2], [s, 10.38, 3.95], 0.25, 7); } p.pone('oro').caja(-0.8, 9.7, 0.95, 0.8, 10.25, 1.35, { sin: 'y-z-' }); }); p.boca(0, 10.4, 4);
    // cresta de púas hacia atrás
    for (let i = 0; i < 4; i++) { const a = 1.12 - i * 0.24, r = cos(a) * 6.55, y = 4 + sin(a) * 4.9; p.pone('oro').en(lugar(0, y - 0.1, -r, { gx: -(PI / 2 - a) * 0.8 }), (o) => o.torno([[0.34, 0], [0.12, 0.7], [0, 1.15 - i * 0.12]], 5)); }
    for (const [x, z] of [[-6.5, 6.1], [6.5, 6.1], [-6.5, -6.1], [6.5, -6.1]]) garita(p, x, z, 1.55, z > 0 ? 4.6 : 5.6);
    // portal
    p.pone('piedra').caja(-2.7, 0.3, 5.2, 2.7, 4.5, 7.9); p.pone('porton').cartel([-1.75, 0.45, 7.94], [1.75, 0.45, 7.94], [1.75, 3.95, 7.94], [-1.75, 3.95, 7.94]); for (const s of [-1, 1]) { p.pone('oro').en(lugar(s * 2.25, 0.4, 8.05), (o) => o.cilindro(0.27, 0, 4, 7)); }
    techo(p, -2.7, 2.7, 4.6, 8.05, 4.5, 1.5, { eje: 'z', capa: 'bando', timpano: 'piedra', filo: 'oro', alero: 0.4 }); p.pone('piso'); escalera(p, -2.4, 2.4, 7.95, 0.45, 2, 0.3);
    for (const a of [0.95, -0.95, PI / 2 + 0.5, -PI / 2 - 0.5, PI]) p.en(lugar(0, 0, 0, { gy: a }), (o) => o.pone('estandarte').cartel([-0.8, 0.9, 6.86], [0.8, 0.9, 6.86], [0.8, 3.7, 6.78], [-0.8, 3.7, 6.78]));
    mastil(p, 6.5, 7, -6.1, 6, { ancho: 2.8, caida: 1.7, tela: 'estandarte', palo: 'oro', punta: 'oro', r: 0.1 }); baliza(p, -2.25, 4.45, 8.05, 0.2); baliza(p, 2.25, 4.45, 8.05, 0.2);
    p.fino(() => { for (const s of [-1, 1]) { p.pone('madera').en(lugar(s * 4.2, 0.45, 7.3), (o) => o.cilindro(0.42, 0, 0.6, 8, { r1: 0.5 })); arbol(p, s * 4.2, 0.6, 7.3, 0.55, 3 + s); } });
  },

  /** Dos casas de tejas verdes en escuadra, con chimenea y un patiecito. */
  vivienda(p) {
    p.pone('piso').losa(8.5, 8.5, 0.22, { n: 5, borde: 'piedra' }); const v = { ajusta: true };
    p.pone('ventana', v).caja(-3.7, 0.2, -3.5, 2.2, 3.1, 0.6, { sin: 'y-y+' }); techo(p, -3.7, 2.2, -3.5, 0.6, 3.1, 2.5, { capa: 'teja', timpano: 'madera', filo: 'oro', faja: [-1.3, 1.5, 'bando'] });
    p.pone('ventana', v).caja(0.4, 0.2, -0.4, 3.7, 2.8, 3.6, { sin: 'y-y+' }); techo(p, 0.4, 3.7, -1.2, 3.6, 2.8, 2, { eje: 'z', capa: 'teja', timpano: 'madera', filo: 'oro', faja: [1.1, 1.2, 'bando'] });
    p.pone('piedra').caja(-3.1, 2.5, -2.6, -2.1, 6.4, -1.7); p.pone('oro').caja(-3.22, 6.3, -2.72, -1.98, 6.55, -1.58, { sin: '' }); p.pone('porton').cartel([-2, 0.2, 0.64], [-0.7, 0.2, 0.64], [-0.7, 2.3, 0.64], [-2, 2.3, 0.64]);
    p.pone('bando').en(lugar(-1.35, 2.5, 0.6, { gx: 0.42 }), (o) => o.caja(-1, 0, 0, 1, 0.08, 1.1, { sin: '' })); p.fino(() => { p.pone('madera'); for (const s of [-1, 1]) p.barra([-1.35 + s * 0.9, 0.2, 1.5], [-1.35 + s * 0.9, 2.1, 1.5], 0.07, 4); for (let i = 0; i < 4; i++) p.caja(-4 + i * 1.1, 0.2, 3.75, -3.85 + i * 1.1, 1.05, 3.9); p.caja(-4, 0.75, 3.78, -0.6, 0.92, 3.87, { sin: '' }); });
    arbol(p, -2.9, 0.2, 2.6, 0.95, 5); tambor(p, 3.95, 0.2, -1.2, 'madera', 0.38, 0.9); cajon(p, 3.4, 0.2, -2.6, 0.9, 0.2); cajon(p, 3.3, 0.2, -3.5, 0.7, 0.7);
  },

  /** Surcos de trigo y verdura, cerco de madera y un molino de agua. */
  huerta(p) {
    p.pone('tierra').losa(11.7, 11.7, 0.1, { n: 5, hondo: 0.8, bisel: 0.3 }); const R = azar(41);
    for (let i = 0; i < 6; i++) { const z = -4.55 + i * 1.82, k = i % 3 === 1; let h = 0.6; for (let j = 0; j < 5; j++) { const x0 = -5.1 + j * 2.04, x1 = x0 + 2.04, h1 = (k ? 0.95 : 0.7) + R() * 0.25, w = k ? 0.6 : 0.52, a = [[x0, 0.05, z + w], [x1, 0.05, z + w], [x1, h1, z + 0.16], [x0, h, z + 0.16]], b = [[x1, 0.05, z - w], [x0, 0.05, z - w], [x0, h, z - 0.16], [x1, h1, z - 0.16]]; p.pone(k ? 'trigo' : i % 2 ? 'hojas' : 'trigo'); for (const L of [a, b, [a[3], a[2], b[3], b[2]]]) { const id = L.map((q) => p.v(q)); p.q(...id, 40); } if (!j) { const id = [[x0, 0.05, z - w], [x0, 0.05, z + w], [x0, h, z + 0.16], [x0, h, z - 0.16]].map((q) => p.v(q)); p.q(...id, 0); } h = h1; } }
    p.pone('madera', { tono: 1.25 }); for (const s of [-1, 1]) { for (const q of [-1, 1]) { p.caja(s * 5.6 - 0.12, 0, q * 5.6 - 0.12, s * 5.6 + 0.12, 1.3, q * 5.6 + 0.12); p.fino(() => { p.barra([s * 5.6, 0.95, q * 5.6], [s * 5.6, 0.95, q * 2], 0.07, 4); p.barra([s * 5.6, 0.95, q * 5.6], [s * 2, 0.95, q * 5.6], 0.07, 4); p.caja(s * 5.6 - 0.08, 0, q * 2.2 - 0.08, s * 5.6 + 0.08, 1.1, q * 2.2 + 0.08); p.caja(s * 2.2 - 0.08, 0, q * 5.6 - 0.08, s * 2.2 + 0.08, 1.1, q * 5.6 + 0.08); }); } }
    // molino en la esquina del fondo
    const X = 4.8, Z = -4.8; p.pone('madera', { tono: 1.3 }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.barra([X + a * 0.7, 0, Z + b * 0.7], [X + a * 0.15, 4.4, Z + b * 0.15], 0.08, 4, { puntas: false }); p.fino(() => { for (const y of [1.4, 2.8]) { const w = 0.72 - y * 0.12; for (const s of [-1, 1]) { p.barra([X - w, y, Z + s * w], [X + w, y, Z + s * w], 0.05, 4); p.barra([X + s * w, y, Z - w], [X + s * w, y, Z + w], 0.05, 4); } } });
    p.parte('gira', [X, 4.6, Z + 0.35], () => { p.pone('oro'); for (let i = 0; i < 8; i++) p.en(lugar(X, 4.6, Z + 0.35, { gz: (i * PI) / 4 }), (o) => o.en(lugar(0.75, 0, 0, { gx: 0.5 }), (q) => q.caja(-0.45, -0.17, -0.02, 0.45, 0.17, 0.02, { sin: '' }))); }, { eje: 2, v: 1.4 }); p.pone('bando').caja(X - 0.05, 4.3, Z - 1.6, X + 0.05, 5.1, Z - 0.6, { sin: '' }); p.pone('madera').barra([X, 4.6, Z - 0.8], [X, 4.6, Z + 0.3], 0.07, 4); p.pone('piedra').en(lugar(X - 1.7, 0, Z), (o) => o.torno([[0.75, 0], [0.7, 0.75], [0.55, 0.75], [0.55, 0.4]], 9, { suave: 20 }));
    for (const [x, z] of [[-5.6, 5.6], [5.6, 5.6], [-5.6, -5.6]]) mastil(p, x, 1.2, z, 1.2, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'madera', r: 0.05 });
  },

  /** Tres silos de chapa con capuchón del bando, noria de carga y playón con cajones. */
  deposito(p) {
    p.pone('piso').losa(8.5, 8.5, 0.22, { n: 5, borde: 'piedra' });
    for (const [x, z, h] of [[-2.35, -2.2, 4.7], [1.05, -2.45, 5.5], [-2.55, 1.35, 3.6]]) p.en(lugar(x, 0.2, z), (o) => { o.pone('piedra').torno([[1.68, 0], [1.68, 0.5], [1.58, 0.6]], 14, { suave: 20 }); o.pone('chapa').torno([[1.58, 0.5], [1.58, h]], 14); o.pone('oro'); for (const y of [h * 0.5, h - 0.12]) o.torno([[1.6, y - 0.12], [1.72, y - 0.05], [1.72, y + 0.1], [1.6, y + 0.17]], 14, { suave: 20 }); o.pone('bando').torno([[1.72, h + 0.03], [0.42, h + 1.05]], 14); o.pone('oro').torno([[0.42, h + 0.98], [0.42, h + 1.25], [0, h + 1.4]], 8, { suave: 20 }); });
    p.pone('madera').en(lugar(0, 0, 0), (o) => { o.barra([2.9, 0.4, 1.6], [1.35, 6.6, -2.2], 0.3, 4); }); p.pone('metal'); cano(p, [[-2.35, 5.9, -2.2], [-0.7, 6.4, -2.35], [1.05, 6.7, -2.45]], 0.14);
    p.pone('madera').caja(0.6, 0.2, 0.7, 3.9, 0.95, 3.8); p.pone('tablon').caja(0.75, 0.95, 0.85, 3.75, 1.05, 3.65); for (const [x, z, a] of [[1.4, 1.5, 0.9], [2.5, 1.4, 1], [1.5, 2.7, 1], [2.8, 2.7, 0.8]]) cajon(p, x, 1.05, z, a, x); p.fino(() => p.pone('bolsa').caja(2.9, 1.05, 2.9, 3.7, 1.6, 3.6, { bisel: 0.12 }));
    tambor(p, -0.4, 0.2, 3.3, 'oro'); tambor(p, -1.1, 0.2, 3.6, 'metal'); tambor(p, -0.3, 0.2, 2.5, 'metal'); p.parte('trabaja', [2.05, 3.6, -0.3], () => p.en(lugar(2.05, 3.6, -0.3), (o) => { o.pone('oro'); for (let i = 0; i < 4; i++) o.en(lugar(0, 0, 0, { gx: (i * PI) / 4 }), (q) => q.caja(-0.12, -0.75, -0.1, 0.12, 0.75, 0.1, { sin: '' })); }), { eje: 0, v: 3 });
  },

  /** Galpón curvo de chapa con costillas doradas, faja del bando en el lomo y portal de piedra. */
  cuartel(p) {
    p.pone('piso').losa(11.5, 11.5, 0.25, { n: 7, borde: 'piedra' }); const h = 4.7, r = 3.6, z = -1.7, arco = (d, a0 = 0, a1 = PI, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a1 + ((a0 - a1) * i) / n; return [cos(a) * (r + d), 0.7 + sin(a) * (h - 0.7 + d)]; });
    p.en(lugar(0, 0, z, { gy: PI / 2 }), (o) => { o.pone('piedra').caja(-r - 0.25, 0.2, -5.2, r + 0.25, 0.95, 5.2, { bisel: 0.1 }); o.pone('chapa').perfil(arco(0), -5, 5, { tapas: false, suave: 40 }); o.pone('piedra').tapa([...arco(-0.05)].reverse().map(([x, y]) => [x, y, 4.85]).reverse()); o.tapa(arco(-0.05).reverse().map(([x, y]) => [x, y, -4.85])); o.pone('oro'); for (const q of [-5, -2.5, 0, 2.5, 5]) o.perfil(arco(0.16), q - 0.2, q + 0.2, { tapas: false, suave: 40 }); o.pone('bando').perfil(arco(0.1, PI / 2 - 0.42, PI / 2 + 0.42, 4), -4.9, 4.9, { tapas: false, suave: 40 }); });
    for (const x of [-3.7, -1.25, 1.25, 3.7]) ventilador(p, x, h + 0.02, z, 0.62, { aro: 'oro' });
    p.pone('piedra').caja(-1.9, 0.2, 0.4, 1.9, 3.5, 3); p.pone('porton').cartel([-1.4, 0.25, 3.04], [1.4, 0.25, 3.04], [1.4, 3.1, 3.04], [-1.4, 3.1, 3.04]); techo(p, -1.9, 1.9, 0, 3.1, 3.5, 1.1, { eje: 'z', capa: 'bando', timpano: 'piedra', filo: 'oro', alero: 0.3 });
    p.pone('ventana').en(lugar(-5.02, 0, z, { gy: -PI / 2 }), (o) => o.cartel([-1.5, 0.9, 0], [1.5, 0.9, 0], [1.5, 3.9, 0], [-1.5, 3.9, 0])); parapeto(p, [[-5.2, 2.6], [-5.2, 5.2], [-2.6, 5.2]], 0.2, 0.9, 0.7, { cerrado: false }); parapeto(p, [[2.6, 5.2], [5.2, 5.2], [5.2, 2.6]], 0.2, 0.9, 0.7, { cerrado: false });
    mastil(p, 4.4, 0.2, 4.2, 6.6, { ancho: 1.9, caida: 1.3, tela: 'estandarte', palo: 'oro', punta: 'oro' }); cajon(p, -4.2, 0.25, 4.2, 0.9, 0.2); cajon(p, -3.3, 0.25, 4.4, 0.7, 0.9); cajon(p, -4.1, 0.95, 4.2, 0.6, 0.6); baliza(p, -1.65, 3.3, 3.15); baliza(p, 1.65, 3.3, 3.15);
  },

  /** Naves en diente de sierra, dos chimeneas altas, portón grande y un puente grúa en el patio. */
  fabrica(p) {
    p.pone('piso').losa(14.5, 14.5, 0.25, { n: 8, borde: 'piedra' }); const x0 = -6.9, z0 = -6.6, z1 = 2.2, w = 2.75, h = 3.9;
    p.pone('ventana', { ajusta: true }).caja(x0, 0.2, z0, x0 + 4 * w, h, z1, { sin: 'y-y+' }); p.pone('oro').caja(x0 - 0.12, h - 0.18, z0 - 0.12, x0 + 4 * w + 0.12, h + 0.08, z1 + 0.12, { sin: 'y-' });
    for (let i = 0; i < 4; i++) { const a = x0 + i * w, b = a + w, s = 2.1; p.pone('vidriera').cartel([a + 0.12, h, z0 + 0.1], [a + 0.12, h, z1 - 0.1], [a + 0.12, h + s, z1 - 0.1], [a + 0.12, h + s, z0 + 0.1]); p.en(lugar(0, 0, 0), (o) => { o.pone('chapa').perfil([[a - 0.18, h + s + 0.02], [b, h + 0.05], [b, h + 0.2], [a - 0.18, h + s + 0.2]], z0 - 0.15, z1 + 0.15, { cerrado: true, suave: 0 }); o.pone('bando').perfil([[a - 0.2, h + s + 0.26], [b, h + 0.26]], -3.1, -1.3, { tapas: false }); o.pone('oro').barra([a - 0.18, h + s + 0.16, z0 - 0.2], [a - 0.18, h + s + 0.16, z1 + 0.2], 0.12, 5); }); p.pone('madera'); for (const [z, inv] of [[z1 - 0.02, 0], [z0 + 0.02, 1]]) { const L = [[a, h, z], [b, h, z], [a, h + s, z]]; p.tapa(inv ? L.reverse() : L); } }
    for (const [x, z, e] of [[5.6, -5.2, 1], [5.6, -2.6, 0.84]]) p.en(lugar(x, 0.2, z), (o) => { o.pone('piedra').torno([[1.15, 0], [1.15, 1.2], [0.98, 1.4]], 10, { suave: 20 }); o.pone('ladrillo').torno([[0.95, 1.3], [0.66, 9.4 * e]], 10); o.pone('oro'); for (const y of [4.6 * e, 9.1 * e]) { const r = 0.95 - 0.29 * ((y - 1.3) / (9.4 * e - 1.3)); o.torno([[r, y - 0.15], [r + 0.16, y], [r + 0.16, y + 0.28], [r - 0.05, y + 0.42]], 10, { suave: 20 }); } o.pone('bando').torno([[0.84, 7.1 * e], [0.74, 8.2 * e]].map(([a, b]) => [a + 0.05, b]), 10); o.pone('viga', { tono: 0.4 }).torno([[0.62, 9.35 * e], [0, 9.35 * e]], 10); });
    p.pone('porton').cartel([-3.6, 0.25, z1 + 0.05], [0.8, 0.25, z1 + 0.05], [0.8, 3.75, z1 + 0.05], [-3.6, 3.75, z1 + 0.05]); p.pone('piedra'); for (const x of [-3.95, 1.15]) p.caja(x - 0.35, 0.2, z1 - 0.1, x + 0.35, 4.3, z1 + 0.5); p.pone('bando').caja(-4.4, 3.9, z1 - 0.1, 1.6, 4.5, z1 + 0.62);
    // puente grúa: corre a lo largo del patio mientras se fabrica
    p.pone('madera'); for (const x of [-6.6, 6.6]) { p.caja(x - 0.25, 0.2, 3.3, x + 0.25, 3.5, 3.8); p.caja(x - 0.25, 0.2, 6.3, x + 0.25, 3.5, 6.8); } p.pone('oro'); for (const z of [3.55, 6.55]) p.caja(-6.9, 3.5, z - 0.18, 6.9, 3.85, z + 0.18, { sin: '' });
    p.parte('vaiven', [0, 0, 0], () => { p.pone('metal').caja(-0.55, 3.85, 3.2, 0.55, 4.25, 6.9, { sin: '' }); p.pone('bando').caja(-0.75, 4.2, 4.5, 0.75, 4.75, 5.7); p.pone('metal').barra([0, 1.9, 5.1], [0, 3.9, 5.1], 0.06, 4); p.pone('oro').caja(-0.3, 1.6, 4.8, 0.3, 1.95, 5.4, { sin: '' }); }, { eje: 0, v: 4.6 });
    p.pone('metal').caja(-2.4, 0.25, 4.1, 1.6, 0.8, 6.1); p.pone('camo').caja(-2.1, 0.8, 4.3, 1.3, 1.4, 5.9, { bisel: 0.25 }); cajon(p, 3.6, 0.25, 4.4, 0.9, 0.3); cajon(p, 4.6, 0.25, 5, 1, 0.1); tambor(p, 4.1, 0.25, 0.6, 'oro'); tambor(p, 4.9, 0.25, 0.4, 'metal'); baliza(p, -3.95, 4.5, z1 + 0.4, 0.2); baliza(p, 1.15, 4.5, z1 + 0.4, 0.2);
  },

  /** El laboratorio: invernadero de vidrio con nervios dorados, dos cúpulas del bando y la esfera armilar que gira. */
  arsenal(p) {
    p.pone('piso').losa(11.5, 11.5, 0.3, { n: 7, chaflan: 2.6, borde: 'piedra' });
    p.en(lugar(0, 0, -0.9), (o) => { o.pone('piedra').torno([[4.2, 0.2], [4.2, 0.6], [3.95, 0.75], [3.9, 1.9]], 20, { suave: 20 }); aro(o, 'oro', [[3.9, 1.75], [4.2, 1.95], [4.2, 2.2], [3.8, 2.3]], 20); });
    p.en(lugar(0, 2.15, -0.9), (o) => cupula(o, 3.85, 3.5, 'vidriera', { n: 20, pisos: 5, nervios: 10, hasta: 0.82, ancho: 0.08, veces: 14 })); p.en(lugar(0, 5.45, -0.9), (o) => { o.pone('piedra').torno([[1.25, -0.15], [1.2, 0.45]], 12); aro(o, 'oro', [[1.2, 0.35], [1.42, 0.45], [1.42, 0.62], [0, 0.7]], 12); });
    const y = 7.35, z = -0.9, anillo = (o, r, g) => o.torno([[r - 0.08, -g], [r + 0.08, -g], [r + 0.08, g], [r - 0.08, g], [r - 0.08, -g]], 14, { suave: 20 }); p.parte('gira', [0, y, z], () => { p.pone('oro'); p.en(lugar(0, y, z, { gx: PI / 2 }), (o) => anillo(o, 1.05, 0.08)); p.en(lugar(0, y, z, { gz: 0.4 }), (o) => anillo(o, 1.0, 0.08)); }, { eje: 1, v: 0.35 }); p.parte('trabaja', [0, y, z], () => { p.pone('oro').en(lugar(0, y, z, { gx: PI / 2, gz: 1.2 }), (o) => anillo(o, 0.78, 0.07)); }, { eje: 1, v: -3 }); p.pone('vidriera').en(lugar(0, y, z), (o) => o.torno([[0, -0.4], [0.4, 0], [0, 0.4]], 8, { suave: 70 })); p.pone('oro').barra([0, 6.1, z], [0, 6.95, z], 0.1, 5);
    for (const x of [-3.7, 3.7]) p.en(lugar(x, 0.2, 3.3), (o) => { o.pone('piedra').torno([[1.7, 0], [1.7, 1.7]], 12); aro(o, 'oro', [[1.7, 1.55], [1.88, 1.7], [1.88, 1.9], [1.6, 1.98]], 12); o.en(lugar(0, 1.85, 0), (q) => cupula(q, 1.66, 1.6, 'bando', { n: 12, pisos: 4, nervios: 6, ancho: 0.12 })); o.pone('oro').en(lugar(0, 3.45, 0), (q) => q.torno([[0.14, 0], [0.2, 0.18], [0, 0.8]], 6)); });
    p.pone('piedra').caja(-1.5, 0.2, 2.6, 1.5, 3, 4.2); p.pone('porton').cartel([-1.1, 0.3, 4.24], [1.1, 0.3, 4.24], [1.1, 2.6, 4.24], [-1.1, 2.6, 4.24]); techo(p, -1.5, 1.5, 1.9, 4.3, 3, 0.95, { eje: 'z', capa: 'bando', timpano: 'piedra', filo: 'oro', alero: 0.25 });
    p.pone('metal'); cano(p, [[-3.4, 0.3, 1.4], [-4.7, 0.9, -1.4], [-3.6, 0.9, -3.6]], 0.2); cano(p, [[3.4, 0.3, 1.4], [4.7, 0.9, -1.4], [3.6, 0.9, -3.6]], 0.2); for (const x of [-4.3, 4.3]) { p.pone('oro').en(lugar(x, 0.2, -3.6), (o) => o.torno([[0.7, 0], [0.7, 1.8], [0, 2.2]], 9)); } baliza(p, -1.35, 2.95, 4.35); baliza(p, 1.35, 2.95, 4.35);
  },

  /** Plato de aterrizaje con la corona pintada, torre de control de madera y un hangarcito. */
  pista(p) {
    p.pone('piso').losa(14.5, 14.5, 0.5, { n: 8, chaflan: 3.6, borde: 'piedra' }); p.pone('madera', { tono: 1.1 }).en(lugar(-0.9, 0, 1), (o) => o.torno([[5.9, 0.5], [5.9, 0.62], [0, 0.62]], 28, { suave: 20 })); p.en(lugar(-0.9, 0, 1), (o) => { o.pone('bando').torno([[5.4, 0.625], [5.35, 0.68], [4.3, 0.68], [4.25, 0.625]], 28); o.pone('laurel').cartel([-2.9, 0.68, 2.9], [2.9, 0.68, 2.9], [2.9, 0.68, -2.9], [-2.9, 0.68, -2.9]); aro(o, 'oro', [[5.95, 0.5], [6.1, 0.5], [6.1, 0.72], [5.9, 0.72]], 28); ronda(8, (a) => baliza(p, sin(a) * 6, 0.72, cos(a) * 6, 0.17), 0.39); });
    const X = 5.3, Z = -5; p.pone('madera', { tono: 1.2 }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.barra([X + a * 1.15, 0.4, Z + b * 1.15], [X + a * 0.8, 5, Z + b * 0.8], 0.15, 5, { puntas: false }); p.fino(() => { p.pone('oro'); for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const y = 0.7 + k * 2.1, w = 1.12 - k * 0.15; p.barra([X - w, y, Z + s * w], [X + w - 0.15, y + 2, Z + s * (w - 0.15)], 0.06, 4); p.barra([X + s * w, y, Z - w], [X + s * (w - 0.15), y + 2, Z + w - 0.15], 0.06, 4); } });
    p.en(lugar(X, 0, Z), (o) => { o.pone('madera').tronco(poli(8, 1.55), [[4.6, 0.35], [5.1, 0]], { sin: '' }); o.pone('vidriera').tronco(poli(8, 1.5), [[5.1, 0], [6.2, -0.2]], { sin: 'y-y+' }); aro(o, 'oro', [[1.7, 6.1], [1.95, 6.2], [1.95, 6.4]], 8); o.pone('bando').torno([[1.98, 6.35], [0.3, 7.35], [0, 7.35]], 8, { desde: PI / 8, suave: 0 }); });
    mastil(p, X, 7.3, Z, 1.6, { ancho: 1.5, caida: 0.6, tela: 'bando', palo: 'oro', r: 0.06 });
    p.en(lugar(-4.4, 0.45, -5.3, { gy: PI / 2 }), (o) => { const L = (d) => Array.from({ length: 9 }, (_, i) => { const a = PI - (PI * i) / 8; return [cos(a) * (1.75 + d), sin(a) * (2.6 + d)]; }); o.pone('chapa').perfil(L(0), -2.6, 2.6, { tapas: false, suave: 40 }); o.pone('oro'); for (const q of [-2.5, 0, 2.5]) o.perfil(L(0.12), q - 0.16, q + 0.16, { tapas: false, suave: 40 }); o.pone('madera').tapa(L(-0.05).map(([x, y]) => [x, y, -2.45])); o.tapa(L(-0.05).map(([x, y]) => [x, y, 2.45]).reverse()); o.pone('bando').perfil(L(0.07).slice(3, 6), -2.55, 2.55, { tapas: false }); });
    for (let i = 0; i < 4; i++) tambor(p, 0.4 + (i % 2) * 0.75, 0.45, -5.9 + (i >> 1) * 0.75, i % 3 ? 'metal' : 'oro'); cajon(p, 2.4, 0.45, -5.5, 1, 0.3);
  },

  /** Mangrullo: plataforma de madera sobre cuatro patas, con parapeto de bolsas y la ametralladora arriba. */
  nido(p, { arma }) {
    p.pone('piso').losa(5.4, 5.4, 0.2, { n: 3, chaflan: 1.2, borde: 'piedra' }); const y = 2.7; p.pone('madera', { tono: 1.15 }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.barra([a * 1.85, 0.1, b * 1.85], [a * 1.15, y, b * 1.15], 0.2, 5, { puntas: false }); p.fino(() => { p.pone('oro'); for (const s of [-1, 1]) { p.barra([-1.7, 0.7, s * 1.7], [1.25, y - 0.3, s * 1.25], 0.07, 4); p.barra([s * 1.7, 0.7, 1.7], [s * 1.25, y - 0.3, -1.25], 0.07, 4); } });
    p.pone('madera').tronco(poli(8, 2.05), [[y - 0.35, 0.3], [y, 0]], { sin: 'y+' }); p.pone('tablon').tronco(poli(8, 2.05), [[y - 0.02, 0], [y, 0]]); parapeto(p, poli(8, 1.88), y, 0.72, 0.44, { arriba: 'bando' }); p.pone('oro'); ronda(4, (a) => p.en(lugar(sin(a) * 1.98, y + 0.1, cos(a) * 1.98, { gy: a }), (o) => o.caja(-0.28, 0, 0, 0.28, 0.6, 0.14)), 0);
    parapeto(p, [[-2.3, 1.1], [-1.1, 2.3]], 0.15, 0.75, 0.6, { cerrado: false }); parapeto(p, [[1.1, 2.3], [2.3, 1.1]], 0.15, 0.75, 0.6, { cerrado: false }); cajon(p, 0.4, 0.2, 0.2, 0.9, 0.4); arma('mg', [0, y, 0], 1.75);
  },

  /** Batería: reducto de piedra de ocho lados con el obús adentro. */
  canon(p, { arma }) {
    p.pone('piso').losa(5.7, 5.7, 0.15, { n: 3, chaflan: 1.6, borde: 'piedra' }); p.pone('piedra').tronco(poli(8, 2.95), [[0.1, 0], [1.15, 0.22]], { sin: 'y-y+' }); p.pone('piso').tronco(poli(8, 2.75), [[0.9, 0], [0.92, 0]]); parapeto(p, poli(8, 2.55), 0.9, 0.55, 0.5, { capa: 'piedra', arriba: 'bando' }); p.pone('oro'); ronda(8, (a) => p.en(lugar(sin(a) * 2.62, 1.4, cos(a) * 2.62, { gy: a }), (o) => o.torno([[0.24, 0], [0.24, 0.3], [0, 0.55]], 6)), PI / 8);
    for (const a of [0, PI / 2, PI, -PI / 2]) p.en(lugar(0, 0, 0, { gy: a }), (o) => o.pone('estandarte').cartel([-0.5, 0.2, 2.76], [0.5, 0.2, 2.76], [0.46, 1.12, 2.55], [-0.46, 1.12, 2.55])); arma('obus', [0, 1.05, 0], 1.22);
  },
};

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): cúpula de chapa sobre un tambor de piedra, con la punta dorada. Medidas a ojo. */
export const REMATE = (o) => { o.pone('piedra').tronco(poli(8, 1.55), [[0, 0], [3.1, 0.1], [3.1, -0.1], [3.4, -0.1]]); o.pone('chapa').en(lugar(0, 3.4, 0), (q) => q.cupula(1.6, 8, 3, { alto: 1.7 })); o.pone('oro').barra([0, 5.0, 0], [0, 6.1, 0], 0.09, 5, { r1: 0.02 }); o.fino(() => o.pone('porton').cartel([-0.5, 0, 1.56], [0.5, 0, 1.56], [0.5, 1.9, 1.5], [-0.5, 1.9, 1.5])); };
