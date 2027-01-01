/**
 * Edificios del Reino Celeste. La montaña ordenada a mano: andenes concéntricos, un disco de espejos dorados arriba y un hilo de agua turquesa por el medio de la escalinata. Puertas y nichos en trapecio.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs NAS --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs NAS,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs NAS                                  todo, a public/edificios
 */
import { arbol, baliza, cajon, lugar, mastil, poli, ronda } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, atan2, PI } = Math;

// PIEDRA, muros encastrados; TURQUESA, agua; TEJIDO, bandas finas; CREMA, lana y tapias; ESMALTE, las máquinas
const PIEDRA = hex(0xcdbfa4), PIEDRA2 = hex(0x9d8c70), GRANITO = hex(0xa8a195), TURQUESA = hex(0x24aca6), TEJIDO = hex(0xa8342c), CREMA = hex(0xf1e8d2), ESMALTE = hex(0x1f7a80), NOCHE = hex(0x241d1c), ORO0 = hex(0x7d6224), ORO1 = hex(0xbd9634), ORO2 = hex(0xf4e2a0);

/** Piedras de muchos lados: a qué distancia queda la junta más cercana, y cuál es. Empalma cada `n` piedras de `m` metros. */
const encastre = (x, y, m, n, s, ancho = 1.35) => { const X = x / m / ancho, Y = y / m, N = n / ancho, i0 = floor(X), j0 = floor(Y); let a = 9, b = 9, t = 0; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const I = mod(i, Math.round(N)), J = mod(j, n), d = max(abs(i + 0.5 + (J & 1 ? 0.25 : -0.25) + (dado(I, J, s) - 0.5) * 0.34 - X) * 0.96, abs(j + 0.5 + (dado(I, J, s + 1) - 0.5) * 0.3 - Y) * 1.02) + 0.22 * hypot(i + 0.5 + (J & 1 ? 0.25 : -0.25) - X, j + 0.5 - Y); if (d < a) { b = a; a = d; t = dado(I, J, s + 2); } else if (d < b) b = d; } return { d: ((b - a) * m) / 2, t }; };
const muro = (x, y, m, n, s) => { const g = encastre(x, y, m, n, s), k = nubes(x, y, 9, 9, s, 2), l = suave(0.62, 0.86, nubes(x, y, 5, 5, s + 4, 2)); return { g, c: mezcla(por(mezcla(PIEDRA2, PIEDRA, 0.42 + g.t * 0.5 + k * 0.35), 1 - (1 - suave(0.0, 0.035, g.d)) * 0.3 - chorrea(x, y, s + 6) * 0.12), hex(0x7f8550), l * 0.3), h: suave(0, 0.18, g.d) * 0.05 + k * 0.01 }; };
/** Adentro de un trapecio de pie: medio ancho abajo y arriba, de y0 a y1. Negativo adentro, en metros. */
const trapecio = (x, y, a, b, y0, y1) => { const k = (y - y0) / (y1 - y0), w = a + (b - a) * k; return max(abs(x) - w, y0 - y, y - y1); };
/** Greca escalonada, dibujada en una grilla de 8 × 8: una montaña de escalones y su reflejo. */
const greca = (u, v) => { const i = floor(mod(u, 1) * 8), j = floor(mod(v, 1) * 8), a = min(i, 7 - i), h = [1, 3, 5, 7][a]; return j < h - (a === 3 ? 0 : 0) ? (j < h - 2 ? 2 : 1) : 0; };

/** Pinturas: ver pintura.mjs. */
export const PINTURAS = {
  sillar: [5.4, (x, y) => { const s = muro(x, y, 0.9, 6, 3); return { c: s.c, h: s.h, r: 0.9 }; }],
  // el piso: lajas grandes de granito, más frías y oscuras que los muros, así la montaña se despega
  granito: [5.4, (x, y) => { const g = encastre(x, y, 1.35, 4, 21), n = nubes(x, y, 12, 12, 7, 2), m = nubes(x, y, 5, 5, 9, 2); return { c: por(GRANITO, (0.66 + g.t * 0.16 + n * 0.14 + m * 0.08) * (1 - (1 - suave(0.01, 0.06, g.d)) * 0.42)), h: suave(0, 0.08, g.d) * 0.03 + n * 0.01, r: 0.85 }; }],
  // terraza sembrada: surcos que dan la vuelta con ella
  anden: [2, (x, y) => { const s = 0.5 + 0.5 * cos((y / 0.5) * 2 * PI), v = nubes(x, y, 16, 8, 3, 2), n = nubes(x, y, 22, 22, 5, 1), k = s * 0.7 + v * 0.45 + n * 0.25; return { c: mezcla(mezcla(hex(0x3d3320), hex(0x4f7a2c), suave(0.25, 0.6, k)), hex(0xa9c04c), suave(0.72, 1.15, k)), h: s * 0.12 + n * 0.08, r: 0.95 }; }],
  quinua: [2, (x, y) => { const v = nubes(x, y, 22, 8, 3, 2), n = nubes(x, y, 22, 22, 8, 1), k = v * 0.55 + n * 0.45; return { c: mezcla(mezcla(hex(0x4f6a2a), hex(0xa83248), suave(0.36, 0.52, k)), hex(0xe58a4a), suave(0.58, 0.78, k)), h: k * 0.16, r: 0.95 }; }],
  // agua quieta: turquesa, con hilos claros de luz
  agua: [3, (x, y) => { const a = nubes(x, y, 6, 6, 3), b = nubes(x, y, 9, 9, 11), l = (1 - suave(0.0, 0.035, abs(a - 0.5))) * 0.75 + (1 - suave(0, 0.03, abs(b - 0.47))) * 0.45; return { c: mezcla(mezcla(hex(0x14807f), hex(0x2fc4b8), a * 0.9 + 0.1), hex(0xc6fff2), min(1, l) * 0.55), h: a * 0.02, r: 0.34, e: 0.5 }; }],
  // oro viejo pulido, en planchas de un metro: es metal, así que cada plancha va de la sombra al reflejo y sólo lleva un resto del color de la facción. Amarillo parejo parecía plástico
  oro: [2, (x, y) => { const n = nubes(x, y, 14, 14, 3, 2), v = nubes(x, y, 4, 4, 5, 2), u = mod(x + y * 0.35, 1), d = min(mod(x, 1), 1 - mod(x, 1)), j = linea(d, 0.022), k = 0.6 + 0.27 * sin(u * 2 * PI + 0.6) + (v - 0.5) * 0.5 + (n - 0.5) * 0.25; return { c: por(mezcla(mezcla(ORO0, ORO1, suave(0.02, 0.55, k)), ORO2, suave(0.66, 0.98, k) * 0.75), 1 - j * 0.4), h: n * 0.02 - j * 0.02, r: 0.24, b: 0.3 }; }],
  // faja tejida: va justa a lo alto de la banda
  tejido: [0.75, (x, y) => { const u = x / 0.75, v = y / 0.75, f = v < 0.1 || v > 0.9, g = greca(u, (v - 0.1) / 0.8), n = 0.86 + 0.14 * nubes(x, y, 16, 16, 3); return { c: por(f ? CREMA : g === 2 ? TURQUESA : g === 1 ? CREMA : TEJIDO, n), h: 0, r: 1 }; }],
  // paño de muro con un nicho en trapecio, de jamba doble; en algunos hay luz
  nicho: [2.2, (x, y) => { const s = muro(x + 0.4, y, 1.1, 2, 5), d = trapecio(x - 1.1, y, 0.44, 0.33, 0.46, 1.62), v = d < 0, j = !v && d < 0.16, w = suave(0.5, 1.6, y); return { c: v ? mezcla(hex(0xffc765), hex(0x8a4a20), w) : j ? por(PIEDRA, 0.66) : d < 0.24 ? por(PIEDRA, 1.12) : s.c, h: v ? -0.12 : j ? -0.05 : d < 0.24 ? 0.07 : s.h, r: 0.9, e: v ? 0.58 : 0 }; }],
  puerta: [1, (x, y) => { const X = x - 0.5, d = trapecio(X, y, 0.36, 0.27, -0.1, 0.84), v = d < 0, j = !v && d < 0.075, g = grilla(x, y, 0.125, 0.125), cl = 1 - suave(0.014, 0.022, hypot(g.u - 0.5, g.v - 0.5) * 0.125), n = nubes(x, y, 9, 9, 3), fa = y > 0.5 && y < 0.63 && v, G = greca(x * 5, (y - 0.5) / 0.13); return v ? { c: abs(X) < 0.008 ? NOCHE : fa ? (G === 2 ? TURQUESA : G === 1 ? CREMA : TEJIDO) : mezcla(por(ESMALTE, 0.7 + n * 0.4), hex(0xe0b040), cl), h: cl * 0.02, r: 0.5 } : j ? { c: [0.8 + n * 0.2, 0.8 + n * 0.2, 0.8 + n * 0.2], h: 0.03, r: 0.4, b: 1 } : { c: por(PIEDRA, 0.72 + n * 0.3), h: 0, r: 0.9 }; }],
  // justa, para una tapa redonda: veinticuatro espejos en gajos parejos, con sus juntas y dos aros; el reflejo da la vuelta, claro en dos cuartos y pardo en los otros dos, como metal pulido. Ni cara ni rayos en punta: un sol con rayos es bandera de hoy
  disco: [1, (x, y) => { const X = x - 0.5, Y = y - 0.5, r = hypot(X, Y) * 2, A = mod(atan2(Y, X) / (2 * PI), 1) * 24, u = abs(mod(A, 1) - 0.5), n = nubes(x, y, 9, 9, 3, 2), ar = min(1, linea(r - 0.42, 0.035) + linea(r - 0.93, 0.03)); if (r < 0.3) return { c: mezcla(hex(0x176f70), hex(0x46d6c8), 0.35 + n * 0.6), h: 0.03, r: 0.2 }; const g = r < 0.42 || r > 0.93, junta = g ? 0 : suave(0.5 - 0.06 / r, 0.5 - 0.015 / r, u), k = g ? 0.35 + n * 0.3 : (0.5 + 0.5 * sin(A * 0.52 + 0.9)) * 0.55 + (floor(A) & 1) * 0.14 + n * 0.22; return { c: por(mezcla(mezcla(ORO0, ORO1, suave(0, 0.5, k)), ORO2, suave(0.45, 0.95, k)), (1 - ar * 0.4) * (1 - junta * 0.6)), h: (g ? 0.02 : 0) - ar * 0.02 - junta * 0.015, r: g ? 0.28 : 0.18, b: 0.3 }; }],
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), r = hypot((x - 0.5) * 1.5, y - 0.62), aro = r < 0.2 && r > 0.125, i = floor(x * 10), st = 0.13 + 0.05 * min(i, 9 - i), g = y < st, g2 = y < st + 0.05; return aro ? { c: por(CREMA, pl), h: 0, r: 0.9 } : g ? { c: por(ESMALTE, pl * 1.1), h: 0, r: 0.9 } : g2 ? { c: por(CREMA, pl), h: 0, r: 0.9 } : { c: [pl * 0.92, pl * 0.92, pl * 0.92], h: 0, r: 0.9, b: 1 }; }],
  // las máquinas: paños de chapa turquesa esmaltada, con junta oscura, remaches y un filete de bronce angosto a lo largo (cruzado, parecía el moño de un regalo)
  esmalte: [2, (x, y) => { const g = grilla(x, y, 1, 0.5), n = nubes(x, y, 8, 8, 6), t = dado(g.i, g.j, 4), fi = linea(min(mod(y, 1), 1 - mod(y, 1)) - 0.055, 0.02), q = 1 - suave(0.014, 0.024, hypot((min(g.u, 1 - g.u)) * 1 - 0.08, (min(g.v, 1 - g.v)) * 0.5 - 0.13)); return { c: mezcla(por(mezcla(ESMALTE, hex(0x3aa7a6), 0.15 + n * 0.45 + t * 0.25), (1 - linea(g.d, 0.018) * 0.55) * (1 - q * 0.35)), hex(0xb8892f), fi * 0.85), h: suave(0, 0.03, g.d) * 0.03 + fi * 0.015, r: 0.42 }; }],
  // la coraza de los vehículos: chapa marfil en paños grandes
  marfil: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 7, 7, 4), m = nubes(x, y, 3, 3, 9); return { c: por(hex(0xe6dcc6), (0.8 + n * 0.14 + m * 0.1) * (1 - linea(g.d, 0.02) * 0.5) * (1 - chorrea(x, y, 5) * 0.1)), h: suave(0, 0.035, g.d) * 0.04, r: 0.6 }; }],
  vidriera: [2, (x, y) => { const g = grilla(x, y, 0.5, 1), n = nubes(x, y, 4, 4, 9), f = g.d < 0.045, t = dado(g.i, g.j, 13); return { c: f ? hex(0xb8862e) : mezcla(hex(0x1f5f66), hex(0x8fe6dc), n * 0.55 + t * 0.5), h: f ? 0.06 : 0, r: f ? 0.5 : 0.16, e: f ? 0 : 0.56 + t * 0.1 }; }],
};

/** Un disco de espejos en su horquilla, sobre el punto (x, y, z): gira y se alza para donde le digan. `echado`: cómo queda si nadie lo lleva. */
function espejo(p, x, y, z, r, { echado = 1.08, pie = 1.6 } = {}) {
  p.parte('espejo', [x, y, z], () => p.en(lugar(x, y, z), (o) => {   // la horquilla
    const w = r + 0.34; o.pone('esmalte', { tono: 0.95 }).torno([[0.62, -pie], [0.5, -pie + 0.3], [0.5, -r * 0.62 - 0.12]], 8, { suave: 40 }); o.pone('oro').caja(-w - 0.18, -r * 0.62 - 0.36, -0.34, w + 0.18, -r * 0.62 - 0.02, 0.34, { sin: '' });
    for (const s of [-1, 1]) { o.pone('esmalte').tronco([[s * w - 0.17, -0.34], [s * w + 0.17, -0.34], [s * w + 0.17, 0.34], [s * w - 0.17, 0.34]], [[-r * 0.62 - 0.02, 0], [0.42, 0.06]]); o.pone('oro').en(lugar(s * w, 0.02, 0, { gz: PI / 2 }), (q) => q.torno([[0.3, -0.24], [0.3, 0.24], [0, 0.24]], 8, { suave: 20 })).en(lugar(s * w, 0.02, 0, { gz: -PI / 2 }), (q) => q.torno([[0.3, 0.24], [0, 0.24]], 8, { suave: 20 })); }
  }), { eje: 1, v: echado });
  p.parte('espejo', [x, y, z], () => p.en(lugar(x, y, z), (o) => { disco(o, r, { n: 24, grueso: 0.24, doble: true, cubo: true, dorso: 'esmalte' }); o.pone('oro', { tono: 0.8 }); for (const s of [-1, 1]) o.barra([s * (r - 0.1), 0, 0], [s * (r + 0.3), 0, 0], 0.13, 6, { puntas: false }); }), { eje: 0, v: echado });
}
/** Cuadro con las esquinas comidas, de medio lado `h` y muesca `m`: la planta en escalera. `boca`: [medio ancho, hasta qué z], el tajo del frente por donde sube la escalinata. */
const escala = (h, m, boca) => [[-h + m, -h], [h - m, -h], [h - m, -h + m], [h, -h + m], [h, h - m], [h - m, h - m], [h - m, h], ...(boca ? [[boca[0], h], [boca[0], boca[1]], [-boca[0], boca[1]], [-boca[0], h]] : []), [-h + m, h], [-h + m, h - m], [-h, h - m], [-h, -h + m], [-h + m, -h + m]];
/** Un piso del templo: muro echado, banda tejida o nichos, filo de oro volado y el piso de arriba. */
function grada(p, h, m, y0, y1, { muro = 'sillar', faja = 0, piso = 'granito', tono = 1, tonoPiso = 1.15, boca } = {}) {
  const P = escala(h, m, boca), t = 0.14, d = t + 0.14, yf = y1 - 0.26 - faja; p.pone(muro, { ajusta: muro === 'nicho', tono }).tronco(P, [[y0, 0], [yf, t]], { sin: 'y-y+' }); if (faja) p.pone('tejido', { ajusta: true }).tronco(P, [[yf, t - 0.04], [y1 - 0.26, t - 0.04]], { sin: 'y-y+' });
  p.pone('oro').tronco(P, [[y1 - 0.26, t], [y1 - 0.26, t - 0.14], [y1 + 0.1, t - 0.14], [y1 + 0.1, t + 0.16], [y1, t + 0.16]], { sin: 'y-y+' }); p.pone(piso, { tono: tonoPiso }).tapa(escala(h - d, m, boca && [boca[0] + d, boca[1] - d]).map(([x, z]) => [x, y1 + 0.02, z]).reverse());
}
/** Una batería: un tubo de vidrio con la luz adentro, entre un zócalo de piedra y un capuchón de oro, con tres aros que lo cruzan. */
function bateria(p, x, z, r, y0, y1) {
  const n = 5, A = y0 + 0.5, B = y1 - 0.42; p.en(lugar(x, 0, z), (o) => { o.pone('sillar', { tono: 1.12 }).torno([[r + 0.32, y0], [r + 0.26, A - 0.1]], 10, { suave: 0 }); o.pone('oro').torno([[r + 0.26, A - 0.1], [r + 0.34, A - 0.1], [r + 0.34, A + 0.06], [r - 0.05, A + 0.06]], 10, { suave: 20 }); o.torno([[r - 0.05, B], [r + 0.26, B], [r + 0.26, B + 0.2], [r * 0.45, B + 0.42], [0, B + 0.5]], 10, { suave: 20 }); for (let i = 1; i < n; i += 2) { const y = A + ((B - A) * i) / n; o.torno([[r - 0.02, y - 0.07], [r + 0.09, y - 0.07], [r + 0.09, y + 0.07], [r - 0.02, y + 0.07]], 10, { suave: 20 }); } });
  return () => p.en(lugar(x, 0, z), (o) => { o.pone('foco', { tono: 0.34 }); for (let i = 0; i < n * 2; i++) o.torno([[r, A + ((B - A) * i) / n / 2], [r, A + ((B - A) * (i + 1)) / n / 2]], 10, { suave: 60 }); });
}

/** Los cuatro puntos de un cuadro [x0, z0, x1, z1]. */
const cuadro = ([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const mete = ([x0, z0, x1, z1], d) => [x0 + d, z0 + d, x1 - d, z1 - d];
/** Piso en marco, entre un cuadro y otro que está adentro: la pintura da la vuelta con él, y así se ven surcos concéntricos. */
function marco(p, A, B, y, capa, tono = 1) {
  const O = cuadro(A), I = cuadro(B); p.pone(capa, { tono }); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, h = k % 2, D = h ? abs(O[k][0] - I[k][0]) : abs(O[k][1] - I[k][1]), v = (q, d) => p.v([q[0], y, q[1]], [q[h], d]); p.q(v(O[k], 0), v(I[k], D), v(I[j], D), v(O[j], 0), 0); }
}
/**
 * Un andén: muro apenas echado para adentro, filo de oro volado y la terraza. `B`: hasta dónde llega el que se le para encima (nada: terraza entera). `muro`: 'sillar' o 'nicho'.
 * `faja`: banda tejida debajo del filo, de ese alto. Devuelve el cuadro de arriba.
 */
function anden(p, A, y0, y1, B = null, { muro = 'sillar', talud = 0.16, filo = 0.2, verde = 'anden', faja = 0, tono = 1 } = {}) {
  const P = cuadro(A), t = talud, yf = y1 - 0.24 - faja; p.pone(muro, { ajusta: muro === 'nicho', tono }).tronco(P, [[y0, 0], [yf, t]], { sin: 'y-y+' }); if (faja) p.pone('tejido', { ajusta: true }).tronco(P, [[yf, t - 0.04], [y1 - 0.24, t - 0.04]], { sin: 'y-y+' });
  p.pone('oro').tronco(P, [[y1 - 0.24, t], [y1 - 0.24, t - 0.13], [y1 + 0.1, t - 0.13], [y1 + 0.1, t - 0.13 + filo + 0.1], [y1, t - 0.13 + filo + 0.1]], { sin: 'y-y+' });
  const T = mete(A, t + filo - 0.03); if (B) marco(p, T, B, y1 + 0.02, verde); else p.pone(verde).tapa(cuadro(T).map(([x, z]) => [x, y1 + 0.02, z]).reverse()); return T;
}
/** Disco de espejos de radio `r`, acostado en el origen y mirando para arriba: placa, cara pintada en gajos y aro levantado. Parado: girarlo desde afuera. `cubo`: un casquete de esmalte al medio. `dorso`: el de los que apuntan va liso y oscuro, y así, boca abajo, se ven apagados. */
function disco(p, r, { n = 16, grueso = 0.14, doble = false, cubo = false, dorso = null } = {}) {
  const g = grueso / 2, a = r * 0.055 + 0.03, h = g + 0.03 + r * 0.02; p.pone('oro', { tono: 0.95 }).torno([...(doble ? [[r - a, -g], [r - a, -h]] : [[0, -g]]), [r, doble ? -h : -g], [r, h], [r - a, h], [r - a, g]], n, { suave: 20 });
  const cara = (y, s) => { p.pone('disco'); const v = (o, q) => p.v([cos(o) * q, y, sin(o) * q], [0.5 + cos(o) * q / r / 2, 0.5 + s * sin(o) * q / r / 2]); for (let i = 0; i < n; i++) { const o = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, L = [v(0, 0), v(o, r - a), v(b, r - a)]; if (s > 0) p.t(L[0], L[2], L[1], 0); else p.t(L[0], L[1], L[2], 0); } }; cara(g, 1); if (doble && !dorso) cara(-g, -1); if (dorso) { p.pone(dorso, { tono: 0.5 }).torno([[0, -g], [r - a, -g]], n, { suave: 0 }); p.pone('oro', { tono: 0.62 }); for (let k = 0; k < 4; k++) p.en(lugar(0, 0, 0, { gy: (k * PI) / 4 }), (q) => q.caja(-r * 0.93, -g - 0.09, -0.07, r * 0.93, -g + 0.01, 0.07)); p.torno([[0, -g - 0.16], [r * 0.3, -g - 0.16], [r * 0.3, -g]], 8, { suave: 0 }); }
  if (cubo) p.pone('esmalte', { tono: 1.2 }).torno([[r * 0.27, g], [r * 0.22, g + r * 0.1], [0, g + r * 0.14]], 10, { suave: 40 });
}
/** Escalinata que sube desde `z1` (al frente, abajo) hasta `z0`, con alfardas a los costados y el hilo de agua bajando por el medio. */
function escalinata(p, x, w, z1, z0, y0, y1, n, { agua = 0.62, borde = 0.42, alto = 0.5 } = {}) {
  const d = (z1 - z0) / n, h = (y1 - y0) / n, m = w / 2; p.en(lugar(x, 0, 0, { gy: PI / 2 }), (o) => {
    const L = [[-z1, y0]]; for (let i = 0; i < n; i++) L.push([-z1 + i * d, y0 + (i + 1) * h], [-z1 + (i + 1) * d, y0 + (i + 1) * h]); const pel = (q, e) => q.pone('granito', { tono: 1.32 }).perfil(L, ...e, { tapas: false, suave: 0 }); if (agua) { pel(o, [-m, -agua / 2 - 0.12]); pel(o, [agua / 2 + 0.12, m]); } else pel(o, [-m, m]);
    for (const s of [-1, 1]) { const a = s > 0 ? m : -m - borde, b = a + borde; o.pone('sillar', { tono: 1.08 }).perfil([[-z1 - 0.35, y0], [-z1 - 0.35, y0 + alto + h * 0.5], [-z0, y1 + alto], [-z0, y0]], a, b, { cerrado: true, suave: 0 }); o.pone('oro').perfil([[-z1 - 0.42, y0 + alto + h * 0.5 + 0.02], [-z1 - 0.1, y0 + alto + h * 0.5 + 0.1], [-z0, y1 + alto + 0.1]], a - 0.05, b + 0.05, { tapas: false, suave: 0 }); }
    if (agua) { const g = agua / 2; o.pone('agua').perfil([[-z1 - 0.3, y0 + h * 1.1], [-z1, y0 + h * 1.25], [-z0, y1 + h * 0.3]], -g, g, { tapas: false, suave: 40 }); o.pone('sillar', { tono: 1.15 }); for (const s of [-1, 1]) o.perfil([[-z1 - 0.3, y0], [-z1 - 0.3, y0 + h * 1.6], [-z1, y0 + h * 1.75], [-z0, y1 + h * 0.8], [-z0, y1 - h]], s > 0 ? g : -g - 0.14, s > 0 ? g + 0.14 : -g, { cerrado: true, suave: 0 }); }
  });
}
/** Portada en trapecio, mirando a +z: bloque de piedra con la puerta y dintel de oro. */
function portada(p, x, z0, z1, w, alto, { puerta = 0.78, dintel = 0.5, faja = 0.42 } = {}) {
  const m = w / 2, t = 0.32; p.pone('sillar', { tono: 1.05 }).tronco(cuadro([x - m, z0, x + m, z1]), [[0.1, 0], [alto - dintel - faja, t]], { sin: 'y-y+' }); if (faja) p.pone('tejido', { ajusta: true }).tronco(cuadro([x - m, z0, x + m, z1]), [[alto - dintel - faja, t - 0.05], [alto - dintel, t - 0.05]], { sin: 'y-y+' }); p.pone('oro').tronco(cuadro([x - m, z0, x + m, z1]), [[alto - dintel, t], [alto - dintel, t - 0.2], [alto, t - 0.2], [alto, t + 0.35], [alto - 0.12, t + 0.35]], { sin: 'y-y+' }); p.pone('granito', { tono: 1.2 }).tapa(cuadro(mete([x - m, z0, x + m, z1], t + 0.35)).map(([a, b]) => [a, alto - 0.12, b]).reverse());
  const h = alto - dintel - faja - 0.15, k = (y) => z1 - (y / (alto - dintel - faja)) * t + 0.05, q = m * puerta; p.pone('puerta').cartel([x - q, 0.12, k(0)], [x + q, 0.12, k(0)], [x + q, h, k(h)], [x - q, h, k(h)]);
}
/** Canaleta de agua en el piso, por puntos [x, z] en línea recta: cordón de piedra y agua adentro. */
function canaleta(p, a, b, y, w = 0.42) { const l = hypot(b[0] - a[0], b[1] - a[1]); p.en(lugar((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { gy: -atan2(b[1] - a[1], b[0] - a[0]) }), (o) => { o.pone('sillar', { tono: 1.1 }); for (const s of [-1, 1]) o.caja(-l / 2 - w * 0.5, 0, s * (w / 2 + 0.07) - 0.07, l / 2 + w * 0.5, 0.13, s * (w / 2 + 0.07) + 0.07); o.pone('agua').tapa([[-l / 2 - w / 2, 0.06, w / 2], [l / 2 + w / 2, 0.06, w / 2], [l / 2 + w / 2, 0.06, -w / 2], [-l / 2 - w / 2, 0.06, -w / 2]]); }); }
/** Estanque: cordón de piedra y agua quieta. */
function estanque(p, [x0, z0, x1, z1], y, alto = 0.35) { p.pone('sillar', { tono: 1.12 }).tronco(cuadro([x0, z0, x1, z1]), [[y, 0], [y + alto, 0], [y + alto, 0.22], [y + alto - 0.12, 0.22]], { sin: 'y-y+' }); p.pone('agua').tapa(cuadro(mete([x0, z0, x1, z1], 0.2)).map(([a, b]) => [a, y + alto - 0.1, b]).reverse()); }
/** Pilón: poste de piedra en trapecio con capuchón de oro. */
function pilon(p, x, z, l, y0, y1, { capa = 'sillar', punta = 0.45 } = {}) { const h = l / 2, C = cuadro([x - h, z - h, x + h, z + h]); p.pone(capa, { tono: 1.05 }).tronco(C, [[y0, 0], [y1, h * 0.26]], { sin: 'y-y+' }); p.pone('oro').tronco(C, [[y1, h * 0.26], [y1, h * 0.1], [y1 + 0.2, h * 0.1], [y1 + 0.2 + punta, h * 0.82]]); }

export const PLANOS = {
  /** El Centro: la montaña de cuatro andenes, con la escalinata y el agua por el medio, un portal que la cruza y el disco de sol arriba, del que sale la torreta. */
  centro(p, { apunta = false } = {}) {
    p.pone('granito').losa(17.5, 17.5, 0.4, { n: 9, borde: 'sillar' });
    const N = [[7.35, 0.4, 2.8], [5.75, 2.8, 5], [4.1, 5, 7.1], [2.75, 7.1, 9]], z0 = -0.75, q = (h) => [-h, z0 - h, h, z0 + h]; N.forEach(([h, a, b], i) => anden(p, q(h), a, b, N[i + 1] ? q(N[i + 1][0]) : null, { muro: i === 1 || i === 3 ? 'nicho' : 'sillar', faja: i === 0 || i === 2 ? 0.55 : 0 }));
    escalinata(p, 0, 3, 8.05, 1.95, 0.4, 9.05, 20);
    // portal: dos jambas echadas para adentro y el dintel de oro, con la escalinata pasando por el medio
    for (const s of [-1, 1]) p.en(lugar(0, 0, 0), (o) => { o.pone('sillar', { tono: 1.1 }).tronco([[s * 2.05, 5.6], [s * 3.2, 5.6], [s * 3.2, 7], [s * 2.05, 7]], [[0.3, 0], [5.6, 0.14]], { sin: 'y-y+' }); o.pone('oro').tronco([[s * 2, 5.5], [s * 3.3, 5.5], [s * 3.3, 7.1], [s * 2, 7.1]], [[3.1, 0.02], [3.1, -0.05], [3.45, -0.05], [3.45, 0.1]], { sin: 'y-' }); });
    p.pone('tejido', { ajusta: true }).caja(-3.25, 5.6, 5.65, 3.25, 6.2, 6.95); p.pone('oro').caja(-3.45, 6.2, 5.5, 3.45, 6.6, 7.1, { sin: '', bisel: 0.1 }); p.en(lugar(0, 7.15, 6.3, { gx: PI / 2 }), (o) => disco(o, 0.85, { n: 14, doble: true }));
    baliza(p, -2.9, 6.6, 6.3, 0.2); baliza(p, 2.9, 6.6, 6.3, 0.2);
    // agua: un cuadro en el piso, dos estanques al frente y dos en el primer andén
    for (const s of [-1, 1]) { canaleta(p, [s * 7.95, -8.05], [s * 7.95, 7.3], 0.4); estanque(p, [min(s * 3.3, s * 7.3), 6.95, max(s * 3.3, s * 7.3), 8.45], 0.4); } canaleta(p, [-7.95, -8.35], [7.95, -8.35], 0.4);
    // en las esquinas, pilones con su capuchón
    for (const [x, z] of [[-6.85, 6.1], [6.85, 6.1], [-6.85, -7.6], [6.85, -7.6]]) pilon(p, x, z, 1.5, 2.4, z > 0 ? 4.6 : 5.2, { punta: 0.8 });
    // arriba de todo, como en el monumento: un pedestal claro, la torreta de chapa turquesa y el disco de espejos parado, echado para atrás. Va en un mástil sobre el eje de la torreta y no gira con ella: así mira siempre al frente, y los caños le pasan por abajo
    p.pone('sillar', { tono: 1.2 }).en(lugar(0, 0, z0), (o) => o.tronco(poli(8, 2.5), [[9, 0], [9.32, 0], [9.42, 0.12]], { sin: 'y-' })); p.pone('oro').en(lugar(0, 0, z0), (o) => o.torno([[1.95, 9.4], [1.95, 9.56], [1.5, 9.56]], 16, { suave: 20 }));
    p.parte('torre', [0, 9.35, z0], () => p.en(lugar(0, 0, z0), (o) => {
      o.pone('esmalte').tronco([[-1.15, -1.35], [1.15, -1.35], [1.4, -0.3], [0.95, 1.15], [-0.95, 1.15], [-1.4, -0.3]], [[9.55, 0], [10.2, 0.05], [10.65, 0.42]]); o.pone('oro').caja(-0.55, 10.62, -0.6, 0.55, 10.75, 0.55);
    }));
    p.en(lugar(0, 0, z0), (o) => { o.pone('esmalte', { tono: 0.85 }).torno([[0.48, 10.7], [0.42, 11], [0.24, 11.4], [0.24, 12.9]], 8, { suave: 30 }); if (!apunta) o.en(lugar(0, 13.05, -0.1, { gx: 1.08 }), (q) => disco(q, 2.3, { n: 20, grueso: 0.24, doble: true, cubo: true })); });
    if (apunta) p.parte('espejo', [0, 13.05, z0], () => p.en(lugar(0, 13.05, z0), (o) => disco(o, 2.3, { n: 20, grueso: 0.24, doble: true, cubo: true, dorso: 'esmalte' })), { eje: 0, v: 1.08 });
    p.parte('canon', [0, 9.35, z0], () => p.en(lugar(0, 0, z0), (o) => { for (const s of [-0.42, 0.42]) { o.pone('esmalte', { tono: 0.8 }).barra([s, 10.1, 0.9], [s, 10.42, 3.7], 0.16, 7); o.pone('oro').barra([s, 10.36, 3.2], [s, 10.45, 3.95], 0.25, 7); } o.pone('oro').caja(-0.75, 9.85, 0.85, 0.75, 10.4, 1.25, { sin: 'y-z-' }); })); p.boca(0, 10.48, 4);
    // espejos que siguen al sol, en el segundo andén
    for (const s of [-1, 1]) { p.pone('esmalte').barra([s * 4.95, 5, -5.75], [s * 4.95, 6.5, -5.75], 0.14, 5); p.parte('gira', [s * 4.95, 6.6, -5.75], () => p.en(lugar(s * 4.95, 6.75, -5.75, { gx: 0.75 }), (o) => disco(o, 0.85, { n: 10, doble: true })), { eje: 1, v: s * 0.3 }); }
    mastil(p, 6.85, 5.9, -7.6, 7, { ancho: 2.8, caida: 1.8, tela: 'estandarte', palo: 'oro', punta: 'oro', r: 0.1 });
  },

  /** Dos casas de piedra en escuadra, cada una con su terraza sembrada, y un patio con estanque. */
  vivienda(p) {
    p.pone('granito').losa(8.5, 8.5, 0.22, { n: 5, borde: 'sillar' });
    const a = [-3.85, -3.75, 1.75, 0.35], b = [-3.2, -3.35, 0.2, -0.65]; anden(p, a, 0.2, 3.2, b, { muro: 'nicho' }); anden(p, b, 3.2, 5.3, null, { muro: 'nicho' }); p.en(lugar(-1.5, 5.4, -2), (o) => disco(o, 0.85, { n: 12 }));
    anden(p, [0.85, -0.9, 3.95, 3.7], 0.2, 2.7, null, { faja: 0.45, verde: 'anden' }); p.pone('puerta').cartel([1.6, 0.22, 3.75], [3.2, 0.22, 3.75], [3.2, 1.95, 3.62], [1.6, 1.95, 3.62]); p.pone('puerta').cartel([-2.3, 0.22, 0.4], [-0.8, 0.22, 0.4], [-0.8, 2.5, 0.28], [-2.3, 2.5, 0.28]);
    // sombra sobre la terraza chica: una chapa turquesa en cuatro postes, con la guarda tejida sólo en el canto de adelante
    p.pone('oro'); for (const [x, z] of [[1.25, -0.4], [3.55, -0.4], [1.25, 1.2], [3.55, 1.2]]) p.barra([x, 2.7, z], [x, 4.1, z], 0.06, 4); p.pone('esmalte', { tono: 1.1 }).caja(1.05, 4.05, -0.65, 3.75, 4.2, 1.4, { sin: '', bisel: 0 }); p.pone('tejido', { ajusta: true }).caja(1.05, 3.85, 1.4, 3.75, 4.24, 1.5, { sin: 'y-' });
    estanque(p, [-3.5, 1.5, -1.1, 3.3], 0.22, 0.3); pilon(p, -3.85, 3.85, 0.5, 0.2, 1.1, { punta: 0.25 }); pilon(p, -0.2, 3.85, 0.5, 0.2, 1.1, { punta: 0.25 }); p.fino(() => { p.pone('sillar', { tono: 1.1 }).caja(-3.6, 0.2, 3.7, -0.4, 0.55, 4); }); arbol(p, -0.35, 0.2, 2.2, 0.62, 4); cajon(p, 3.4, 0.22, -2.4, 0.8, 0.2); cajon(p, 2.5, 0.22, -2.9, 0.65, 0.8); p.pone('bolsa').caja(2.2, 0.2, -3.9, 3.9, 0.75, -3.3, { bisel: 0.12 });
  },

  /** Tres escalones de siembra que bajan hacia el frente, regados por una rueda que levanta el agua. */
  huerta(p) {
    p.pone('tierra').losa(11.7, 11.7, 0.1, { n: 5, hondo: 0.8, bisel: 0.3 }); const Z = [[-5.6, -2, 2], [-2, 1.7, 1.3], [1.7, 5.5, 0.65]], C = [['anden', 'quinua'], ['trigo', 'anden'], ['quinua', 'hojas']];
    Z.forEach(([z0, z1, y], i) => { const A = [-5.55, z0, i ? 5.55 : 3.05, z1]; p.pone('sillar', { tono: 1.12 }).tronco(cuadro(A), [[0, 0], [y, 0.06], [y + 0.18, 0.06], [y + 0.18, 0.36], [y, 0.36]], { sin: 'y-y+' }); p.pone('tierra').tapa(cuadro(mete(A, 0.3)).map(([a, b]) => [a, y + 0.05, b]).reverse());
      C[i].forEach((c, k) => { const w = (z1 - z0 - 0.9) / 2, a = z0 + 0.42 + k * (w + 0.1); for (const [x0, x1] of [[-5.1, -0.75], [0.75, i ? 5.1 : 2.6]]) p.pone(c).tronco([[x0, a], [x1, a], [x1, a + w - 0.12], [x0, a + w - 0.12]], [[y, 0], [y + 0.62, 0.22]]); }); });
    // el agua baja por el medio, de escalón en escalón
    p.pone('agua'); for (const [z0, z1, y] of Z) { p.tapa([[-0.45, y + 0.24, z1], [0.45, y + 0.24, z1], [0.45, y + 0.24, z0], [-0.45, y + 0.24, z0]]); p.cartel([-0.45, y - 0.42, z1 + 0.05], [0.45, y - 0.42, z1 + 0.05], [0.45, y + 0.24, z1 + 0.01], [-0.45, y + 0.24, z1 + 0.01]); } p.pone('sillar', { tono: 1.2 }); for (const [z0, z1, y] of Z) for (const s of [-1, 1]) p.caja(s * 0.55 - 0.1, y, z0 + 0.1, s * 0.55 + 0.1, y + 0.34, z1);
    // rueda de cangilones en el rincón, sobre su estanque, y la canaleta que lleva el agua a la terraza de arriba
    estanque(p, [3.2, -5.6, 5.6, -2.2], 0.1, 0.6); const X = 4.4, Y = 2.5, W = -3.9; p.pone('sillar', { tono: 1.1 }); for (const x of [3.55, 5.25]) p.tronco(cuadro([x - 0.2, W - 0.55, x + 0.2, W + 0.55]), [[0.1, 0], [2.75, 0.14]]);
    p.parte('gira', [X, Y, W], () => p.en(lugar(X, Y, W, { gz: PI / 2 }), (o) => { o.pone('oro'); for (const y of [-0.5, 0.42]) o.torno([[1.72, y], [1.95, y], [1.95, y + 0.09], [1.72, y + 0.09], [1.72, y]], 16, { suave: 20 }); o.pone('esmalte'); ronda(8, (a) => o.en(lugar(0, 0, 0, { gy: a }), (q) => { q.caja(-0.32, -0.5, 1.55, 0.32, 0.5, 1.98, { sin: '' }); q.caja(-0.05, -0.06, 0, 0.05, 0.06, 1.6, { sin: 'z-z+' }); })); o.torno([[0, -0.75], [0.16, -0.75], [0.16, 0.75], [0, 0.75]], 6); }), { eje: 0, v: 0.7 });
    p.pone('sillar', { tono: 1.15 }).caja(0.4, 2.18, -5.2, 3.6, 2.42, -4.5, { sin: '' }); p.pone('agua').tapa([[0.4, 2.45, -4.62], [3.6, 2.45, -4.62], [3.6, 2.45, -5.08], [0.4, 2.45, -5.08]]);
    for (const [x, z, y] of [[-5.55, 5.5, 0.6], [5.55, 5.5, 0.6], [-5.55, -5.55, 2]]) mastil(p, x, y, z, 1.9, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'esmalte', r: 0.05 });
  },

  /** Tres graneros redondos de piedra en escalera, con tapa de oro, y un playón con el aparejo que levanta las cargas. */
  deposito(p) {
    p.pone('granito').losa(8.5, 8.5, 0.22, { n: 5, borde: 'sillar' }); p.pone('sillar').tronco(cuadro([-4.1, -4.1, 4.1, -0.35]), [[0.2, 0], [0.75, 0.08]]);
    for (const [x, z, r, y, h] of [[-2.25, -2.25, 1.7, 0.7, 5.3], [1.75, -2.35, 1.6, 0.7, 3.7], [-2.45, 1.75, 1.45, 0.2, 2.7]]) p.en(lugar(x, y, z), (o) => {
      o.pone('sillar').torno([[r, 0], [r * 0.86, h]], 14); o.pone('tejido', { ajusta: true }).torno([[r * 0.86 + 0.05, h - 0.62], [r * 0.85 + 0.05, h - 0.12]], 14, { veces: 14 }); o.pone('oro').torno([[r * 0.86, h - 0.12], [r * 1.02, h - 0.02], [r * 1.02, h + 0.2]], 14, { suave: 20 }); o.en(lugar(0, h + 0.2, 0), (q) => { q.pone('sillar', { tono: 1.15 }).torno([[r * 1.02, 0], [r * 0.62, 0.42]], 14); q.en(lugar(0, 0.46, 0), (w) => disco(w, r * 0.68, { n: 12 })); }); o.pone('puerta').cartel([-0.62, 0.02, r + 0.03], [0.62, 0.02, r + 0.03], [0.55, 1.6, r * 0.95 + 0.03], [-0.55, 1.6, r * 0.95 + 0.03]); });
    p.pone('sillar', { tono: 1.08 }).tronco(cuadro([0.3, 0.75, 3.95, 3.95]), [[0.2, 0], [0.8, 0.1]], { sin: 'y-y+' }); p.pone('granito', { tono: 1.25 }).tapa(cuadro([0.4, 0.85, 3.85, 3.85]).map(([a, b]) => [a, 0.8, b]).reverse()); for (const [x, z, c, g] of [[1.05, 1.5, 'tablon', 0.2], [2, 1.45, 'esmalte', 0], [1.1, 2.6, 'tablon', 0.4], [1.15, 3.4, 'esmalte', 0.1]]) cajon(p, x, 0.8, z, 0.85, g, c);
    // el aparejo: dos pilones, una viga de oro y la plataforma que sube y baja
    for (const z of [1.05, 3.65]) pilon(p, 3.35, z, 0.62, 0.7, 3.7, { punta: 0.2 }); p.pone('oro').caja(3.2, 3.55, 0.9, 3.5, 3.85, 3.8, { sin: '' }); p.parte('vaiven', [0, 0, 0], () => { p.pone('esmalte').caja(2.5, 1.75, 1.75, 3.6, 1.9, 2.95, { sin: '' }); p.pone('bolsa').caja(2.65, 1.9, 1.95, 3.45, 2.5, 2.75, { bisel: 0.14 }); p.pone('viga'); for (const [x, z] of [[2.55, 1.8], [3.55, 1.8], [2.55, 2.9], [3.55, 2.9]]) p.barra([x, 1.85, z], [3.35, 3.1, 2.35], 0.03, 3, { puntas: false }); }, { eje: 1, v: 0.6 });
  },

  /** Terraza larga de dos andenes con su fila de nichos, cuatro espejos de sol que giran arriba y portada al medio. */
  cuartel(p) {
    p.pone('granito').losa(11.5, 11.5, 0.25, { n: 7, borde: 'sillar' }); const a = [-5.35, -5.2, 5.35, 1.5], b = [-4.5, -4.45, 4.5, -0.1]; anden(p, a, 0.2, 3.1, b, { muro: 'nicho' }); anden(p, b, 3.1, 5.5, null, { faja: 0.5 });
    for (const x of [-3.3, -1.1, 1.1, 3.3]) { p.pone('esmalte').barra([x, 5.5, -2.3], [x, 6.2, -2.3], 0.13, 5); p.parte('trabaja', [x, 6.25, -2.3], () => p.en(lugar(x, 6.5, -2.3, { gx: 0.55 }), (o) => disco(o, 0.94, { n: 12, doble: true })), { eje: 1, v: 1.1 }); }
    portada(p, 0, 0.9, 3.2, 3.9, 4.5); baliza(p, -1.5, 4.5, 2.6); baliza(p, 1.5, 4.5, 2.6);
    // el agua baja a los dos lados de la portada, del andén de arriba al piso
    for (const s of [-1, 1]) { const x = s * 3.25; p.pone('agua'); p.tapa([[x - 0.3, 3.2, 1.62], [x + 0.3, 3.2, 1.62], [x + 0.3, 3.2, -0.2], [x - 0.3, 3.2, -0.2]]); p.cartel([x - 0.3, 0.3, 1.72], [x + 0.3, 0.3, 1.72], [x + 0.3, 3.2, 1.62], [x - 0.3, 3.2, 1.62]); estanque(p, [x - 0.75, 1.65, x + 0.75, 2.6], 0.22, 0.3); }
    // patio de formar: tapia baja en escuadra y los blancos de práctica
    for (const s of [-1, 1]) { p.pone('sillar', { tono: 1.1 }).tronco(cuadro([min(s * 5.45, s * 4.95), 3.3, max(s * 5.45, s * 4.95), 5.45]), [[0.2, 0], [1.05, 0.06]]); p.tronco(cuadro([min(s * 4.95, s * 2.5), 4.95, max(s * 4.95, s * 2.5), 5.45]), [[0.2, 0], [1.05, 0.06]]); p.pone('oro').caja(min(s * 5.5, s * 4.9), 1.02, 4.9, max(s * 5.5, s * 4.9), 1.2, 5.5); }
    p.fino(() => { for (const x of [-4.3, -3.4]) { p.pone('viga').barra([x, 0.2, 3.7], [x, 1.5, 3.7], 0.06, 4); p.pone('tejido').caja(x - 0.28, 0.7, 3.64, x + 0.28, 1.5, 3.76, { sin: '' }); } }); cajon(p, 3.1, 0.25, 4.3, 0.8, 0.2, 'esmalte'); mastil(p, 4.45, 0.2, 4.2, 6.7, { ancho: 1.9, caida: 1.3, tela: 'estandarte', palo: 'oro', punta: 'oro' });
  },

  /** Taller de andenes con la boca abierta, un espejo de fundir que apunta al sol y, sobre el patio, dos muros en talud con la viga de oro que corre. */
  fabrica(p) {
    p.pone('granito').losa(14.5, 14.5, 0.25, { n: 8, borde: 'sillar' }); const a = [-7, -6.95, 6.2, 1.6], b = [-6.1, -6.1, 1.6, 0.6]; const A = cuadro(a);
    // muros y andén de abajo, con el hueco de la boca al frente
    p.pone('nicho', { ajusta: true }).tronco([A[0], [a[2], a[1]], [a[2], 1.6], [2, 1.6], [2, -1.2], [-4.4, -1.2], [-4.4, 1.6], A[3]], [[0.2, 0], [3.9, 0.08]], { sin: 'y-y+' }); p.pone('viga', { tono: 0.3 }).cartel([-4.4, 0.25, -1.1], [2, 0.25, -1.1], [2, 4, -1.1], [-4.4, 4, -1.1]);
    p.pone('oro').tronco(A, [[3.9, 0.02], [3.9, -0.12], [4.35, -0.12], [4.35, 0.25], [4.2, 0.25]], { sin: 'y-y+' }); marco(p, mete(a, 0.2), b, 4.22, 'anden'); p.pone('tejido', { ajusta: true }).caja(-4.5, 3.3, 1.5, 2.1, 3.95, 1.68, { sin: 'y+z-' });
    anden(p, b, 4.2, 6.5, [-4.9, -4.9, 0.4, -0.6], { muro: 'nicho' }); anden(p, [-4.9, -4.9, 0.4, -0.6], 6.5, 8, null, { faja: 0.5 });
    for (const s of [-4.75, 2.35]) p.pone('sillar', { tono: 1.1 }).tronco(cuadro([s - 0.45, 1.2, s + 0.45, 2.3]), [[0.2, 0], [4.2, 0.14]]); baliza(p, -4.75, 4.2, 1.8, 0.2); baliza(p, 2.35, 4.2, 1.8, 0.2);
    // el espejo: un sol grande sobre su pilón, que se acomoda mientras se funde; abajo, el crisol
    p.pone('sillar').tronco(cuadro([2.7, -5.9, 5.3, -3.3]), [[4.2, 0], [5.7, 0.4]]); p.pone('esmalte').tronco(cuadro([3.4, -5.2, 4.6, -4]), [[5.7, 0], [6.7, 0.25]]); p.parte('trabaja', [4, 6.7, -4.6], () => { p.barra([4, 6.65, -4.6], [4, 7.7, -4.6], 0.3, 6); p.en(lugar(4, 7.75, -4.6, { gx: 0.52 }), (o) => { disco(o, 2.45, { n: 20, grueso: 0.22, cubo: true }); o.pone('esmalte').barra([0, 0.1, 0], [0, 1.5, 0], 0.09, 5); }); }, { eje: 1, v: 0.35 });
    p.pone('esmalte').en(lugar(4.1, 4.25, -0.9), (o) => { o.torno([[1.05, 0], [1.25, 0.95], [1, 0.95], [0.9, 0.7]], 12, { suave: 20 }); o.pone('foco', { tono: 0.95 }).torno([[0.95, 0.72], [0, 0.72]], 12); });
    // patio: los muros en talud y la viga
    for (const s of [-1, 1]) { p.pone('sillar', { tono: 1.05 }).tronco(cuadro([min(s * 5.7, s * 7), 2.9, max(s * 5.7, s * 7), 7]), [[0.2, 0], [2.9, 0.2]]); p.tronco(cuadro([min(s * 5.85, s * 6.85), 3.7, max(s * 5.85, s * 6.85), 6.3]), [[2.9, 0], [4.1, 0.12]]); p.pone('oro').caja(s * 6.35 - 0.3, 4.1, 3.8, s * 6.35 + 0.3, 4.3, 6.2); }
    p.parte('vaiven', [0, 0, 0], () => { p.pone('oro').caja(-6.75, 4.3, 4.6, 6.75, 4.9, 5.4, { sin: '' }); p.pone('esmalte').caja(-1.1, 4.05, 4.4, 0.5, 5.2, 5.6, { sin: '' }); p.pone('viga').barra([-0.3, 2.2, 5], [-0.3, 4.1, 5], 0.06, 4); p.pone('esmalte').caja(-0.75, 1.95, 4.65, 0.15, 2.25, 5.35, { sin: '' }); }, { eje: 2, v: 0.7 });
    p.pone('viga', { tono: 0.8 }); for (const z of [4.05, 5.45]) p.caja(-2.7, 0.25, z, 2, 0.95, z + 0.65, { bisel: 0.12 }); p.pone('marfil').tronco([[-2.9, 4.1], [1.6, 4.1], [2.35, 4.55], [2.35, 5.6], [1.6, 6.05], [-2.9, 6.05]], [[0.75, 0.1], [1.05, 0], [1.4, 0.12], [1.75, 0.5]]); p.pone('esmalte').caja(-2.25, 1.74, 4.72, -1.35, 1.82, 5.43); p.pone('oro').en(lugar(-0.2, 1.74, 5.08), (o) => { o.torno([[0.66, 0], [0.66, 0.16], [0.48, 0.16], [0.48, 0.04]], 12, { suave: 20 }); o.pone('viga', { tono: 0.5 }).torno([[0.5, 0.05], [0, 0.05]], 12); }); cajon(p, 3.6, 0.25, 4.4, 1, 0.2, 'esmalte'); cajon(p, 4.5, 0.25, 5.4, 0.9, 0.5); cajon(p, -4.4, 0.25, 5.8, 0.8, 0.5); canaleta(p, [-6.7, 7.05], [6.7, 7.05], 0.25, 0.3);
  },

  /** Observatorio: un anillo de piedra con un espejo de agua adentro, y arriba la aguja de oro que sigue al cielo. */
  arsenal(p) {
    p.pone('granito').losa(11.5, 11.5, 0.3, { n: 7, chaflan: 1.6, borde: 'sillar' }); const Z = -0.7;
    p.en(lugar(0, 0, Z), (o) => {
      o.pone('sillar').torno([[4.75, 0.25], [4.6, 1.5]], 20); o.pone('oro').torno([[4.6, 1.42], [4.75, 1.5], [4.75, 1.72], [4.5, 1.72]], 20, { suave: 20 }); o.pone('anden').torno([[4.52, 1.68], [3.7, 1.68]], 20); o.pone('nicho', { ajusta: true }).torno([[3.75, 1.6], [3.5, 3.9]], 20, { suave: 0, veces: 10 }); o.pone('oro').torno([[3.5, 3.82], [3.68, 3.92], [3.68, 4.2], [2.75, 4.2], [2.75, 3.7]], 20, { suave: 20 }); o.pone('sillar', { tono: 0.85 }).torno([[2.75, 3.75], [2.6, 3.05]], 20); o.pone('agua').torno([[2.65, 3.1], [0, 3.1]], 20);
      // almenas en ronda: doce piedras que marcan los meses
      o.pone('sillar', { tono: 1.15 }); ronda(12, (a) => o.en(lugar(sin(a) * 3.22, 4.2, cos(a) * 3.22, { gy: a }), (q) => q.tronco(cuadro([-0.36, -0.3, 0.36, 0.3]), [[0, 0], [0.62, 0.1]])), PI / 12);
    });
    // el arco que la sostiene no gira; la aguja, sí
    p.en(lugar(0, 4.1, Z, { gy: PI / 4 }), (o) => { o.pone('sillar', { tono: 1.2 }).en(lugar(0, 0, 0, { gx: -PI / 2 }), (q) => q.torno([[2.95, -0.16], [3.25, -0.16], [3.25, 0.16], [2.95, 0.16], [2.95, -0.16]], 14, { arco: PI, desde: 0, suave: 20 })); o.pone('oro').en(lugar(0, 3.1, 0), (q) => q.torno([[0.3, -0.3], [0.42, 0], [0.2, 0.35], [0, 0.6]], 8)); });
    p.parte('gira', [0, 5.6, Z], () => p.en(lugar(0, 5.6, Z, { gx: 0.42 }), (o) => { o.pone('oro').en(lugar(0, 0, 0, { gx: PI / 2 }), (q) => { q.torno([[0, -2.6], [0.17, -2.2], [0.17, 1.5], [0.3, 1.6], [0.3, 2], [0, 2]], 6); }); o.en(lugar(0, 0, -2.4, { gx: PI / 2 }), (q) => disco(q, 0.7, { n: 10, doble: true })); }), { eje: 1, v: 0.4 }); p.parte('trabaja', [0, 5.6, Z], () => p.en(lugar(0, 5.6, Z, { gx: 0.25 }), (o) => o.pone('oro').torno([[1.62, -0.09], [1.8, -0.09], [1.8, 0.09], [1.62, 0.09], [1.62, -0.09]], 16, { suave: 20 })), { eje: 1, v: -2.4 }); p.pone('esmalte').barra([0, 5.6, Z], [0, 7.1, Z], 0.08, 5);
    // dos torreones al frente y la portada entre los dos
    for (const s of [-1, 1]) { const x = s * 4.15, q = cuadro([x - 1.25, 2.6, x + 1.25, 5.1]); p.pone('sillar').tronco(q, [[0.2, 0], [2.6, 0.24]], { sin: 'y-y+' }); p.pone('tejido', { ajusta: true }).tronco(q, [[2.6, 0.2], [3.1, 0.2]], { sin: 'y-y+' }); p.pone('oro').tronco(q, [[3.1, 0.24], [3.1, 0.06], [3.42, 0.06], [3.42, 0.4], [3.3, 0.4]], { sin: 'y-y+' }); p.pone('anden').tapa(cuadro([x - 0.9, 2.95, x + 0.9, 4.75]).map(([a, b]) => [a, 3.32, b]).reverse()); p.en(lugar(x, 3.42, 3.85), (o) => disco(o, 0.66, { n: 10 })); p.pone('puerta').cartel([x - 0.6, 0.3, 5.12], [x + 0.6, 0.3, 5.12], [x + 0.6, 1.9, 5], [x - 0.6, 1.9, 5]); }
    escalinata(p, 0, 2.6, 5.2, 3, 0.3, 1.75, 6); portada(p, 0, 2, 3.15, 2.8, 3.9, { faja: 0, dintel: 0.45 }); baliza(p, -1.05, 3.9, 2.6); baliza(p, 1.05, 3.9, 2.6);
    for (const s of [-1, 1]) pilon(p, s * 4.6, -4.7, 1, 0.3, 3, { punta: 0.6 });
  },

  /** Plaza hundida y redonda, con gradas alrededor y el sol en el piso; atrás, la torre de mirar y un galpón de piedra. */
  pista(p) {
    p.pone('granito').losa(14.5, 14.5, 0.3, { n: 8, borde: 'sillar' }); p.en(lugar(-0.9, 0, 1.05), (o) => {
      o.pone('sillar').torno([[6.2, 0.2], [6.1, 1.35]], 28); o.pone('oro').torno([[6.1, 1.28], [6.22, 1.34], [6.22, 1.52], [5.85, 1.52], [5.85, 1.18]], 28, { suave: 20 }); o.pone('sillar', { tono: 1.15 }).torno([[5.85, 1.2], [5.35, 1.2], [5.35, 0.82], [4.8, 0.82], [4.8, 0.5]], 28, { suave: 0 }); o.pone('agua').torno([[4.82, 0.52], [4.4, 0.52]], 28); o.pone('granito', { tono: 1.25 }).torno([[4.42, 0.45], [4.42, 0.62], [0, 0.62]], 28, { suave: 0 });
      const q = (a, r) => o.v([cos(a) * r, 0.66, sin(a) * r], [0.5 + cos(a) * r / 7.4, 0.5 + sin(a) * r / 7.4]); o.pone('disco'); for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * PI, b = ((i + 1) / 28) * 2 * PI; o.t(q(0, 0), q(b, 3.7), q(a, 3.7), 0); } ronda(8, (a) => baliza(p, sin(a) * 6, 1.52, cos(a) * 6, 0.17), 0.39);
    });
    p.pone('granito', { tono: 1.2 }); for (let i = 0; i < 3; i++) p.caja(-2.4, 0.3, 6.6 + i * 0.22, 0.6, 1.3 - i * 0.36, 6.84 + i * 0.22);
    // torre de mirar: piedra en trapecio, cabina de vidrio y un sol acostado de techo
    const X = 5.35, Z = -5.15; p.pone('sillar').tronco(cuadro([X - 1.6, Z - 1.6, X + 1.6, Z + 1.6]), [[0.2, 0], [4.7, 0.6]], { sin: 'y-y+' }); p.pone('tejido', { ajusta: true }).tronco(cuadro([X - 1.6, Z - 1.6, X + 1.6, Z + 1.6]), [[4.1, 0.48], [4.7, 0.55]], { sin: 'y-y+' }); p.pone('oro').tronco(cuadro([X - 1.4, Z - 1.4, X + 1.4, Z + 1.4]), [[4.7, 0.3], [4.95, 0], [5.2, 0]], { sin: '' }); p.pone('vidriera').tronco(cuadro([X - 1.15, Z - 1.15, X + 1.15, Z + 1.15]), [[5.2, 0], [6.4, -0.12]], { sin: 'y-y+' }); p.pone('esmalte').tronco(cuadro([X - 1.5, Z - 1.5, X + 1.5, Z + 1.5]), [[6.4, 0], [6.65, 0]], { sin: '' }); p.parte('gira', [X, 6.7, Z], () => p.en(lugar(X, 6.85, Z), (o) => disco(o, 1.4, { n: 16, grueso: 0.2 })), { eje: 1, v: 0.35 }); p.pone('puerta').cartel([X - 0.7, 0.3, Z + 1.62], [X + 0.7, 0.3, Z + 1.62], [X + 0.7, 2.3, Z + 1.36], [X - 0.7, 2.3, Z + 1.36]); mastil(p, X + 1.2, 6.6, Z - 1.2, 2.2, { ancho: 1.5, caida: 0.7, tela: 'bando', palo: 'esmalte', r: 0.06 });
    // galpón de dos andenes con la boca en trapecio, al costado
    const g = [-6.95, -6.95, -0.6, -4.2]; anden(p, g, 0.2, 2.5, [-6.2, -6.4, -1.35, -4.75], {}); anden(p, [-6.2, -6.4, -1.35, -4.75], 2.5, 3.5, null, {}); p.pone('puerta').cartel([-5.4, 0.3, -4.16], [-2.2, 0.3, -4.16], [-2.2, 2.2, -4.3], [-5.4, 2.2, -4.3]); cajon(p, 1.1, 0.3, -5.6, 1, 0.3, 'esmalte'); cajon(p, 2.2, 0.3, -6, 0.9, 0.1); cajon(p, 1.4, 0.3, -6.6, 0.8, 0.6);
  },

  /** Torreón en trapecio con las esquinas levantadas y la ametralladora arriba. */
  nido(p, { arma }) {
    p.pone('granito').losa(5.4, 5.4, 0.2, { n: 3, borde: 'sillar' }); const y = 2.7, q = cuadro([-2.15, -2.15, 2.15, 2.15]); p.pone('sillar').tronco(q, [[0.15, 0], [1.75, 0.34]], { sin: 'y-y+' }); p.pone('tejido', { ajusta: true }).tronco(q, [[1.75, 0.3], [2.3, 0.3]], { sin: 'y-y+' }); p.pone('oro').tronco(q, [[2.3, 0.35], [2.3, 0.1], [y, 0.1], [y, 0.55]], { sin: 'y-y+' }); p.pone('granito', { tono: 1.2 }).tapa(cuadro([-1.65, -1.65, 1.65, 1.65]).map(([a, b]) => [a, y, b]).reverse());
    // esquinas escalonadas, que de arriba hacen de muesca
    for (const a of [-1, 1]) for (const b of [-1, 1]) { p.pone('sillar', { tono: 1.12 }); p.caja(min(a * 2, a * 0.95), y, min(b * 2, b * 1.55), max(a * 2, a * 0.95), y + 0.5, max(b * 2, b * 1.55)); p.caja(min(a * 2, a * 1.55), y, min(b * 1.55, b * 0.95), max(a * 2, a * 1.55), y + 0.5, max(b * 1.55, b * 0.95)); p.pone('oro').caja(min(a * 2.02, a * 1.45), y + 0.5, min(b * 2.02, b * 1.45), max(a * 2.02, a * 1.45), y + 0.85, max(b * 2.02, b * 1.45)); }
    p.pone('puerta').cartel([-0.6, 0.2, 2.17], [0.6, 0.2, 2.17], [0.6, 1.6, 1.88], [-0.6, 1.6, 1.88]); p.fino(() => { for (const s of [-1, 1]) { p.pone('viga').barra([s * 2.2 + s * 0.05, 0.2, -0.45], [s * 1.95, y, -0.45], 0.05, 4); p.barra([s * 2.25, 0.2, 0.05], [s * 1.95, y, 0.05], 0.05, 4); for (let i = 1; i < 6; i++) p.barra([s * (2.25 - i * 0.05), 0.2 + i * 0.42, -0.45], [s * (2.25 - i * 0.05), 0.2 + i * 0.42, 0.05], 0.035, 3); } }); arma('mg', [0, y, 0], 1.75);
  },

  /** Herradura de piedras grandes, abierta atrás, con el cañón al medio. */
  canon(p, { arma }) {
    p.pone('granito').losa(5.7, 5.7, 0.15, { n: 3, borde: 'sillar' }); p.pone('sillar').torno([[2.5, 0.1], [2.4, 0.9]], 14, { suave: 0 }); p.pone('granito', { tono: 1.2 }).torno([[2.45, 0.9], [0, 0.9]], 14, { suave: 0 });
    // siete piedras, la más alta adelante; cada una con su filo
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.6, k = abs(i - 3), h = 1.85 - k * 0.2, w = 0.66 - (i % 2) * 0.05; p.en(lugar(0, 0, 0, { gy: a }), (o) => { o.pone('sillar', { tono: 1.02 + (i % 2) * 0.1 }).tronco([[-w - 0.12, 2.02], [w + 0.12, 2.02], [w + 0.2, 2.72], [-w - 0.2, 2.72]], [[0.12, 0], [h, 0.12]]); o.pone('oro').caja(-w - 0.02, h - 0.02, 2.18, w + 0.02, h + 0.13, 2.58); }); }
    for (const s of [-1, 1]) pilon(p, s * 1.75, -2.25, 0.7, 0.12, 1.5, { punta: 0.5 }); p.pone('tejido', { ajusta: true }).cartel([-0.7, 0.35, 2.76], [0.7, 0.35, 2.76], [0.68, 0.95, 2.72], [-0.68, 0.95, 2.72]); canaleta(p, [-0.6, -2.55], [0.6, -2.55], 0.15, 0.3);
    // la boca del cañón venía con una corona de puntas, un sol con rayos: se aplastan contra el caño, igual que en la artillería (tools/modelos/facciones/nas.mjs)
    const i0 = p.P.length / 3; arma('obus', [0, 0.95, 0], 1.2); for (let i = i0; i < p.P.length / 3; i++) { const x = p.P[i * 3], y = p.P[i * 3 + 1] - 0.95 - 1.34 * 1.2, r = hypot(x, y), t = 0.24; if (p.P[i * 3 + 2] > 3.26 && r > t) { p.P[i * 3] = (x * t) / r; p.P[i * 3 + 1] = 0.95 + 1.34 * 1.2 + (y * t) / r; } }
  },
};

/** Los que sólo salen con sus reglas (convertir.mjs los guarda aparte, en NAS_p.json, con las mismas pinturas): el Templo, y el Centro con su disco suelto, que es otro espejo más. */
export const PROPIOS = {
  /** El Templo: tres pisos de piedra en escalera con las esquinas comidas y, en cada esquina, una batería. La luz sube también por el medio de la escalinata. Arriba de todo, el disco que apunta. */
  templo(p) {
    p.pone('granito').losa(11.5, 11.5, 0.3, { n: 7, borde: 'sillar' });
    grada(p, 5.45, 2.35, 0.25, 2.35, { faja: 0.55, piso: 'anden', tonoPiso: 1, boca: [1.85, 2.9] }); grada(p, 3.95, 1.25, 2.35, 4.35, { muro: 'nicho', boca: [1.85, 2.9] }); grada(p, 2.7, 0.7, 4.35, 6.05, { faja: 0.5, tonoPiso: 1.3 });
    // las cuatro baterías, y la luz de todas en una sola parte: se llenan y se vacían juntas
    const L = [[-4.4, 4.4], [4.4, 4.4], [-4.4, -4.4], [4.4, -4.4]].map(([x, z]) => bateria(p, x, z, 0.8, 0.28, 4.15)); p.parte('carga', [0, 0.78, 0], () => L.forEach((f) => f()), { v: 2.95 });
    // la escalinata, con el hilo de luz donde las otras llevan agua
    escalinata(p, 0, 2.7, 5.72, 2.9, 0.3, 4.42, 10, { agua: 0, borde: 0.4, alto: 0.42 }); p.pone('sillar', { tono: 1.15 }); for (const s of [-1, 1]) p.en(lugar(s * 0.4, 0, 0, { gy: PI / 2 }), (o) => o.perfil([[-5.85, 0.3], [-5.85, 0.86], [-5.62, 0.98], [-2.9, 4.86], [-2.9, 4.4]], -0.09, 0.09, { cerrado: true, suave: 0 }));
    p.parte('carga', [0, 0.6, 0], () => { p.pone('foco', { tono: 0.34 }); const n = 14, q = (k) => [0.78 + 3.98 * k, 5.76 - 2.84 * k]; for (let i = 0; i < n; i++) { const [a, z] = q(i / n), [b, w] = q((i + 1) / n); p.cartel([-0.32, a, z], [0.32, a, z], [0.32, b, w], [-0.32, b, w]); } }, { v: 4.1 });
    // la puerta de arriba, en trapecio, y el cuerpo que sostiene la horquilla
    portada(p, 0, 1.7, 2.95, 2.3, 6.75, { puerta: 0.62, dintel: 0.42, faja: 0 }); p.pone('sillar', { tono: 1.18 }).tronco(poli(8, 1.55), [[6.05, 0], [6.75, 0.2]], { sin: 'y-y+' }); p.pone('oro').tronco(poli(8, 1.35), [[6.75, 0], [6.75, -0.14], [6.95, -0.14], [6.95, 0.4]]);
    espejo(p, 0, 9.1, 0, 2.75, { pie: 2.2 }); mastil(p, -2.35, 6.05, -2.1, 5, { ancho: 2, caida: 1.3, tela: 'estandarte', palo: 'oro', punta: 'oro', r: 0.09 });
  },
  centro: (p) => PLANOS.centro(p, { apunta: true }),
  /** La capa de los Hijos del Cóndor, colgada del cuello (el 0): cuello y hombros blancos, de plumón, que se ven desde arriba mire para donde mire; atrás, el paño oscuro con una franja del bando y el ruedo de plumas blancas. En metros del soldado, que mira a +z. */
  capa(p) {
    p.pone('marfil', { tono: 1.25 }).torno([[0.14, 0.12], [0.24, 0.1], [0.38, 0], [0.52, -0.2], [0.46, -0.24]], 10, { suave: 40 }); const F = [[-0.06, 0.3, -0.2, 0.2], [-0.42, 0.4, -0.27, 0.14], [-0.8, 0.47, -0.33, 0.12], [-1.02, 0.52, -0.37, 0.1], [-1.2, 0.54, -0.4, 0.1]], N = 6, q = (f, k) => { const u = (k / N) * 2 - 1, [y, w, z, c] = F[f]; return [u * w, y + (f === 4 && k % 2 ? 0.13 : 0), z + c * u * u]; };
    for (let f = 0; f < 4; f++) for (let k = 0; k < N; k++) { p.pone(...(f === 3 ? ['marfil', { tono: 1.25 }] : k === 2 || k === 3 ? ['bando', {}] : ['esmalte', { tono: 0.42 }])).cartel(q(f + 1, k + 1), q(f + 1, k), q(f, k), q(f, k + 1), { doble: true }); }
  },
  /** Una soga de un metro, para abajo desde el 0, con su nudo: la Nave cuelga cuatro. */
  soga(p) { p.pone('marfil', { tono: 0.9 }).barra([0, 0, 0], [0, -1, 0], 0.05, 4, { puntas: false }); },
};
/** Desde dónde se saca la foto de cada uno (tira.cjs). */
export const FOTO = { templo: { giro: 0.5, alza: 0.52 } };

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): tres andenes de sillar y el disco de oro. Medidas a ojo. */
export const REMATE = (o) => { o.pone('sillar').tronco(poli(4, 2.3), [[0, 0], [1.4, 0.14]]).tronco(poli(4, 1.75), [[1.4, 0], [2.8, 0.12]]).tronco(poli(4, 1.2), [[2.8, 0], [4.1, 0.1]]); o.pone('oro').caja(-0.6, 4.1, -0.6, 0.6, 4.35, 0.6).barra([0, 4.35, 0], [0, 5.0, 0], 0.07, 4); o.pone('disco').cartel([-0.75, 4.95, 0], [0.75, 4.95, 0], [0.75, 6.45, 0], [-0.75, 6.45, 0], { doble: true }); o.fino(() => o.pone('nicho').cartel([-0.5, 0.05, 1.63], [0.5, 0.05, 1.63], [0.5, 1.3, 1.52], [-0.5, 1.3, 1.52])); };
