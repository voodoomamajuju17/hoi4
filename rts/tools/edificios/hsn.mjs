/**
 * Edificios de Alta Mar: un puerto que llega por partes y se arma donde para. Pontones de acero con los cantos cortados, estibas de contenedores y plumas de un solo pie.
 * Tres cosas son su firma y las ponen siempre las mismas funciones: ponton() (casco petróleo con la pintura roja abajo, cubierta y defensas de goma), estiba() (contenedores a escuadra, de alturas distintas) y pluma() (pie petróleo, casilla y flecha naranja óxido, contrapeso).
 * Los zunchos de bronce son los del faro y los del Kraken. El color de la facción va en techos de casilla, puertas de contenedor y banderas, y nada más: ya es pariente del petróleo.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs HSN --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs HSN,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs HSN                                  todo, a public/edificios
 */
import { baliza, cano, lugar, mastil, poli, ronda, tambor } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, atan2, PI } = Math;

const PETROLEO = hex(0x33727a), PETROLEO2 = hex(0x1b4e56), CREMA = hex(0xd9cfb6), CREMA2 = hex(0xb3a78f), OXIDO = hex(0x9a5236), OXIDO2 = hex(0x693827), OBRA = hex(0x6a281d), CASCO = hex(0x295e65), CASCO2 = hex(0x173f47), PISO = hex(0x5f6e6e), PISO2 = hex(0x3f4c4e), HERRUMBRE = hex(0x7d4a2c), NARANJA = hex(0xd99239), NARANJA2 = hex(0xb06f28), BRONCE = hex(0xc79c50), BRONCE2 = hex(0x8a6828), NEGRO = hex(0x22282a), TIBIA = hex(0xffd596), VIDRIO = hex(0x14272d);

/** Chapa de contenedor: ocho ondas cada 2,6 m, con el larguero de arriba y el de abajo lisos, polvo parejo y óxido que baja del canto. Entra justa en cada cara, así un contenedor de 5,2 lleva dos paños y uno de 2,4 lleva uno. */
const TC = 2.6, chapa = (A, B, s, sucio = 0.35) => (x, y) => { const u = mod(x, 0.325) / 0.325, o = suave(0.06, 0.24, u) - suave(0.56, 0.74, u), l = y < 0.17 || y > TC - 0.17, n = nubes(x, y, 5, 5, s, 2), q = chorrea(x, y, s + 3, 18), c = mezcla(B, A, l ? 0.45 + n * 0.3 : 0.22 + n * 0.5 + o * 0.26); return { c: por(mezcla(c, HERRUMBRE, q * sucio + suave(0.5, 0, y) * 0.12), l ? 0.94 : 0.84 + o * 0.16), h: l ? 0.05 : o * 0.045, r: 0.62 }; };
/** Plancha soldada de 2 por 1, con la costura hundida y las cuadernas que se marcan cada metro. */
const plancha = (x, y, A, B, s) => { const g = grilla(x, y, 2, 1, 0.5), n = nubes(x, y, 6, 6, s, 2), k = abs(mod(x, 1) - 0.5) < 0.05, q = chorrea(x, y, s + 3, 16); return { c: por(mezcla(mezcla(B, A, 0.18 + dado(g.i, g.j, s) * 0.3 + n * 0.55), HERRUMBRE, q * 0.22), 1 - linea(g.d, 0.025) * 0.2), h: suave(0, 0.05, g.d) * 0.012 + (k ? 0.006 : 0), r: 0.52 }; };

/** Pinturas: nombre: [metros que mide, (x, y) => ({ c: color, h: relieve en metros, r: aspereza, b: 1 donde va el color de la facción, e: luz propia })]. Hasta 14, más las dos de las armas. Los metros tienen que ser múltiplo de lo que se repita adentro. */
export const PINTURAS = {
  petroleo: [TC, chapa(PETROLEO, PETROLEO2, 3)], crema: [TC, chapa(CREMA, CREMA2, 4, 0.5)], oxido: [TC, chapa(OXIDO, OXIDO2, 5, 0.2)],
  // justo: las dos hojas de atrás de un contenedor, con sus cuatro barras de traba; es donde va el color de la facción
  puerta: [1, (x, y) => { const X = abs(x - 0.5), m = min(min(x, 1 - x), min(y, 1 - y)), n = nubes(x, y, 5, 5, 3, 2), v = 0.74 + n * 0.24; if (m < 0.05 || X < 0.012) return { c: por(PETROLEO2, 0.8), h: 0.03, r: 0.6 }; if (abs(X - 0.13) < 0.018 || abs(X - 0.35) < 0.018) return { c: por(CREMA, 0.9), h: 0.03, r: 0.5 }; return { c: [v, v, v], h: abs(mod(y, 0.2) - 0.1) < 0.012 ? -0.02 : 0, r: 0.6, b: 1 }; }],
  // cubierta: chapas de 2 por 1, gastadas donde se pisa, con los ojos de trincar cada metro
  cubierta: [4, (x, y) => { const g = grilla(x, y, 2, 1), n = nubes(x, y, 7, 7, 3), w = suave(0.52, 0.78, nubes(x, y, 4, 4, 11)), ojo = hypot(mod(x, 1) - 0.5, mod(y, 1) - 0.5) < 0.065;  return { c: por(mezcla(mezcla(PISO2, PISO, 0.15 + n * 0.55 + dado(g.i, g.j, 4) * 0.2), hex(0x8d9a98), w * 0.28), (1 - linea(g.d, 0.026) * 0.24) * (ojo ? 0.62 : 1)), h: suave(0, 0.045, g.d) * 0.01, r: 0.78 - w * 0.15 }; }],
  // hormigón de muelle: placas de 2 m, juntas, manchas y huella de goma
  hormigon: [4, (x, y) => { const g = grilla(x, y, 2, 2), n = nubes(x, y, 8, 8, 3), h = suave(0.55, 0.8, nubes(x, y, 2, 10, 7, 2)); return { c: por(mezcla(hex(0xa79d88), hex(0xcfc4aa), 0.1 + n * 0.6 + dado(g.i, g.j, 2) * 0.25), (1 - linea(g.d, 0.03) * 0.28) * (1 - h * 0.16)), h: suave(0, 0.05, g.d) * 0.01, r: 0.92 }; }],
  // casco: planchas petróleo; de los 26 cm para abajo (y bajo tierra, que el suelo no es parejo), la pintura roja de la obra viva. Va sólo en lo que arranca del suelo y no pasa de 3 m
  casco: [4, (x, y) => { const b = plancha(x, y, CASCO, CASCO2, 4); if (y < 0.26 || y > 3) return { c: por(mezcla(OBRA, HERRUMBRE, nubes(x, y, 9, 9, 6) * 0.5), 0.95), h: 0, r: 0.85 }; return b; }],
  placa: [4, (x, y) => plancha(x, y, PETROLEO, PETROLEO2, 6)],
  bronce: [2, (x, y) => { const n = nubes(x, y, 6, 6, 3); return { c: mezcla(BRONCE2, BRONCE, 0.15 + n * 0.95), h: n * 0.01, r: 0.4 }; }],
  // naranja de grúa, saltada en los cantos y con chorros de grasa
  grua: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 6, 6, 3), q = chorrea(x, y, 8, 14); return { c: por(mezcla(mezcla(NARANJA2, NARANJA, 0.1 + n * 0.95), hex(0x4a2c18), q * 0.3), 1 - linea(g.d, 0.02) * 0.14), h: 0, r: 0.55 }; }],
  goma: [1, (x, y) => ({ c: por(NEGRO, 0.8 + nubes(x, y, 5, 5, 2) * 0.4), h: 0, r: 0.9 })],
  // camarote: chapa crema lisa, dos ventanas ovaladas cada 2,6 m con marco petróleo, y al pie un hilo del color de la facción
  ventana: [TC, (x, y) => { const i = floor(x / 1.3), u = mod(x, 1.3) - 0.65, d = hypot(max(0, abs(u) - 0.2), y - 1.58), l = i === 0, n = nubes(x, y, 5, 5, 5, 2); if (d < 0.22) return { c: l ? TIBIA : VIDRIO, h: -0.05, r: 0.25, e: l ? 0.6 : 0 }; if (d < 0.31) return { c: PETROLEO2, h: 0.05, r: 0.6 }; if (y > 0.36 && y < 0.6) return { c: [0.85, 0.85, 0.85], h: 0.01, r: 0.6, b: 1 }; return { c: mezcla(mezcla(CREMA2, CREMA, 0.35 + n * 0.65), HERRUMBRE, chorrea(x, y, 9, 18) * 0.3), h: y < 0.12 || y > TC - 0.14 ? 0.04 : 0, r: 0.6 }; }],
  // justo: vidrios de puente de mando, cinco paños entre parantes, con el reflejo del cielo arriba
  puente: [1, (x, y) => { const u = mod(x, 0.2) / 0.2, m = min(u, 1 - u) < 0.09 || y < 0.1 || y > 0.88; if (m) return { c: PETROLEO2, h: 0.03, r: 0.6 }; const l = floor(x / 0.2) === 3; return { c: l ? TIBIA : mezcla(VIDRIO, hex(0x6d8d92), suave(0.35, 0.9, y) * 0.8), h: 0, r: 0.15, e: l ? 0.5 : 0 }; }],
  // justo: el plato de la Pista. Hormigón crema con aro petróleo, ronda del color de la facción, la línea de entrada y cuatro escuadras
  plato: [1, (x, y) => { const X = x - 0.5, Y = y - 0.5, r = hypot(X, Y), n = nubes(x, y, 7, 7, 3, 2), g = min(mod(x, 0.167), mod(y, 0.167)) < 0.005, base = por(mezcla(hex(0xa79d88), hex(0xcfc4aa), 0.15 + n * 0.8), g ? 0.72 : 1 - suave(0.5, 0.75, nubes(x, y, 3, 3, 8, 2)) * 0.14); if (r > 0.455) return { c: por(PETROLEO, 0.85), h: 0, r: 0.6 }; if (r > 0.385 && r < 0.43) return { c: [0.88, 0.88, 0.88], h: 0, r: 0.7, b: 1 }; if (abs(X) < 0.012 && r < 0.36 && mod(Y, 0.09) < 0.055) return { c: hex(0xb9772c), h: 0, r: 0.7 }; const a = max(abs(X), abs(Y)), b = min(abs(X), abs(Y)); if (a > 0.19 && a < 0.215 && b > 0.1 && b < 0.215) return { c: PETROLEO2, h: 0, r: 0.7 }; return { c: base, h: 0, r: 0.88 }; }],
  // agua de la granja: cuatro canales de un metro, a lo largo de x. Uno tupido, uno a medio crecer, uno recién cosechado (agua limpia) y uno maduro; la espuma, en hilos, corre con la corriente
  cultivo: [4, (x, y) => { const j = floor(mod(y, 4)), v = mod(y, 1), n = nubes(x, y, 9, 22, 5), m = nubes(x, y, 26, 34, 12, 2), o = nubes(x, y, 5, 9, 8), falta = [0.33, 0.45, 0.62, 0.38][j], b = 1 - suave(0.02, 0.16, min(v, 1 - v)), k = suave(falta - 0.05, falta + 0.07, n * 0.6 + m * 0.4 - b * 0.12), es = (1 - suave(0.0, 0.05, abs(nubes(x, y, 3, 13, 17) - 0.5))) * suave(0.45, 0.7, nubes(x, y, 6, 6, 22)) + b * suave(0.5, 0.75, m) * 0.7; const agua = mezcla(hex(0x0f3436), hex(0x2a625c), o), mata = mezcla([hex(0x3a5a24), hex(0x4f7030), hex(0x47622a), hex(0x2f4a22)][j], [hex(0x8ea044), hex(0xa9b65c), hex(0x93a04a), hex(0x74883a)][j], suave(0.3, 0.72, m * 0.7 + o * 0.3)); return { c: mezcla(mezcla(agua, mata, k), hex(0xd3d3b4), min(1, es) * 0.7), h: k * 0.05 + m * 0.02 * k, r: 0.3 + k * 0.6 }; }],
};

/* ------------------------------------------------------------------ muebles propios */
/** Rectángulo con las cuatro esquinas cortadas, como puntos [x, z]. */
const cortado = (x0, z0, x1, z1, c) => [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
const girado = (a, x, z) => [sin(a) * z + cos(a) * x, cos(a) * z - sin(a) * x];
/** Pontón: casco de acero sobre la planta `L`, un cordón al borde, la vereda de hormigón (`vereda`, de ancho) y adentro la cubierta de chapa, un escalón más abajo. Con `goma`, defensas negras: [[x, z, ángulo], …]. */
function ponton(p, L, y, { piso = 'cubierta', goma = [], hondo = 2, tono = 1, vereda = 0 } = {}) {
  p.pone('casco').tronco(L, [[-hondo, 0], [y - 0.02, 0]], { sin: 'y-y+' }); const b = vereda ? 'hormigon' : 'placa', d = vereda ? vereda : 0.24; p.pone(b).tronco(L, [[y - 0.02, -0.05], [y + 0.1, -0.05]], { sin: 'y-y+' }); p.tronco(L, [[y + 0.1, -0.05], [y + 0.1, d], [y, d + 0.02]], { sin: 'y-y+' }); p.pone(piso, { tono }).tronco(L, [[y, d], [y, d + 0.02]], { sin: 'y-' });
  p.pone('goma'); for (const [x, z, a] of goma) p.en(lugar(x, 0, z, { gy: a }), (o) => o.caja(-0.32, 0.05, -0.05, 0.32, y + 0.04, 0.24, { sin: 'y-z-' }));
}
/** Un contenedor de 5,2 × 2,4 × 2,5 acostado a lo largo de x; el 0,0,0 es el medio de abajo. `cara`: de qué lado lleva la puerta con el color de la facción (1, -1 o 0). */
function conten(p, capa, x, y, z, { gy = 0, l = 5.2, h = 2.44, a = 2.4, cara = 0, tono = 1 } = {}) {
  p.en(lugar(x, y, z, { gy }), (o) => { o.pone(capa, { tono, ajusta: true }).caja(-l / 2, 0, -a / 2, l / 2, h, a / 2); if (cara) { const X = (l / 2 + 0.03) * cara, A = (a / 2 - 0.05) * cara; o.pone('puerta').cartel([X, 0.08, A], [X, 0.08, -A], [X, h - 0.06, -A], [X, h - 0.06, A]); } o.fino(() => { o.pone(capa, { tono: tono * 0.72 }); const e = 0.04, w = 0.17; for (const s of [-1, 1]) for (const q of [-1, 1]) { const X = [s * (l / 2 + e), s * (l / 2 - w)].sort((m, n) => m - n), Z = [q * (a / 2 + e), q * (a / 2 - w)].sort((m, n) => m - n); o.caja(X[0], 0, Z[0], X[1], h + 0.04, Z[1], { sin: `y-x${s > 0 ? '-' : '+'}z${q > 0 ? '-' : '+'}` }); } }); });
}
/** Una pila: `L`, de abajo para arriba, [pintura, cara, tono, corrimiento]. */
const estiba = (p, x, y, z, gy, L, o = {}) => L.forEach(([capa, cara = 0, tono = 1, corre = 0], i) => { const d = girado(gy, corre, 0); conten(p, capa, x + d[0], y + i * 2.5, z + d[1], { gy, cara, tono, ...o }); });
/** Viga cajón entre dos puntos: ancho por alto en cada punta. */
function viga(p, a, b, [w0, h0], [w1, h1] = [w0, h0]) {
  const d = b.map((v, i) => v - a[i]), l = hypot(...d), u = d.map((v) => v / l), k = hypot(u[0], u[2]) || 1, x = [u[2] / k, 0, -u[0] / k], y = [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]].map((v) => -v), q = (c, w, h, i, j) => p.v([0, 1, 2].map((e) => c[e] + x[e] * i * w / 2 + y[e] * j * h / 2)), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  p.en([x, y, u, [0, 0, 0]].map((v, i) => (i < 3 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]][i] : v)), () => { for (let i = 0; i < 4; i++) { const [A, B] = [S[i], S[(i + 1) % 4]]; p.q(q(a, w0, h0, ...A), q(a, w0, h0, ...B), q(b, w1, h1, ...B), q(b, w1, h1, ...A), 0); } p.q(...S.map((c) => q(b, w1, h1, ...c)), 0); p.q(...[...S].reverse().map((c) => q(a, w0, h0, ...c)), 0); });
}
/**
 * La grúa de Alta Mar: un solo pie y un solo brazo. Pie petróleo con corona de bronce, casilla naranja con el contrapeso atrás, cabina de vidrio al costado, horqueta y flecha de dos vigas que se juntan en la punta.
 * `gy`: hacia dónde apunta; `l`: hasta dónde llega; `sube`: cuánto trepa la punta; `clase`: null, quieta; 'trabaja' o 'gira', da vueltas. `cuelga(o, [x, y, z])`: lo que va del gancho, si gira con ella. Devuelve dónde quedó la punta.
 */
function pluma(p, x, z, y0, { pie = 3.4, l = 6, sube = 2.6, gy = 0, clase = null, v = 0.3, e = 1, cuelga = null } = {}) {
  const Y = y0 + pie, P = [0, 1.05 * e + sube, l]; p.en(lugar(x, 0, z), (o) => { o.pone('placa', { tono: 0.8 }).torno([[1.25 * e, y0 - 0.4], [1.2 * e, y0 + 0.25], [0.82 * e, y0 + 0.9], [0.74 * e, Y - 0.35]], 10, { suave: 25 }); o.pone('bronce').torno([[0.78 * e, Y - 0.4], [1.02 * e, Y - 0.28], [1.02 * e, Y], [0, Y]], 12, { suave: 25 }); });
  const arma = () => p.en(lugar(x, Y, z, { gy }), (o) => {
    o.pone('grua').caja(-0.92 * e, 0.02, -1.55 * e, 0.92 * e, 1.35 * e, 0.95 * e, { bisel: 0.12, sin: '' }); o.pone('placa', { tono: 0.7 }).caja(-1.02 * e, 0.12 * e, -2.45 * e, 1.02 * e, 1.5 * e, -1.5 * e, { bisel: 0.15, sin: '' }); o.pone('puente').caja(0.92 * e, 0.2 * e, 0.1, 1.55 * e, 1.3 * e, 1.25 * e, { sin: '' }); o.pone('bando').caja(0.88 * e, 1.3 * e, 0.04, 1.62 * e, 1.42 * e, 1.34 * e);
    const A = [0, 3 * e, -0.75 * e], w = 0.66 * e; o.pone('grua'); for (const s of [-1, 1]) { viga(o, [s * w, 1.2 * e, 0.35 * e], [s * 0.12 * e, A[1], A[2]], [0.2 * e, 0.24 * e]); viga(o, [s * w, 1.3 * e, -1.3 * e], [s * 0.12 * e, A[1], A[2]], [0.15 * e, 0.18 * e]); viga(o, [s * w, 1.05 * e, 0.8 * e], [s * 0.17 * e, P[1], P[2]], [0.32 * e, 0.5 * e], [0.24 * e, 0.3 * e]); }
    const n = max(3, Math.round(l / 1.35)), pt = (s, k) => { const t = k / n; return [s * (w + (0.17 * e - w) * t), 1.05 * e + sube * t, 0.8 * e + (l - 0.8 * e) * t]; }; for (let k = 1; k < n; k++) viga(o, pt(-1, k), pt(1, k + (k & 1 ? 0.5 : -0.5)), [0.16 * e, 0.16 * e]);
    o.pone('bronce').en(lugar(0, P[1], P[2], { gz: PI / 2 }), (q) => q.cilindro(0.3 * e, -0.28 * e, 0.28 * e, 8, { abajo: true })); o.pone('goma'); for (const s of [-1, 1]) o.barra([s * 0.1, A[1], A[2]], [s * 0.12, P[1] + 0.2 * e, P[2]], 0.045 * e, 3, { puntas: false }); if (cuelga) cuelga(o, P);
  }); if (clase) p.parte(clase, [x, Y, z], arma, { eje: 1, v }); else arma(); const d = girado(gy, 0, l); return [x + d[0], Y + P[1], z + d[1]];
}
/** Cable con su motón y su gancho, desde `y1` hasta `y0`. */
function gancho(p, x, y1, z, y0) { p.pone('goma'); for (const s of [-0.12, 0.12]) p.barra([x + s, y1, z], [x + s, y0 + 0.5, z], 0.04, 3, { puntas: false }); p.pone('grua').caja(x - 0.24, y0 + 0.12, z - 0.16, x + 0.24, y0 + 0.6, z + 0.16, { sin: '' }); }
/** Baranda de caño: el de arriba se ve siempre; los parantes, de cerca. */
function baranda(p, L, y, { alto = 0.8, cierra = true, capa = 'bronce' } = {}) { const n = L.length; for (let i = 0; i < (cierra ? n : n - 1); i++) { const a = L[i], b = L[(i + 1) % n]; p.pone(capa).barra([a[0], y + alto, a[1]], [b[0], y + alto, b[1]], 0.05, 3, { puntas: false }); p.fino(() => { const k = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 1.4)); for (let j = 0; j <= k; j++) { const x = a[0] + ((b[0] - a[0]) * j) / k, z = a[1] + ((b[1] - a[1]) * j) / k; p.barra([x, y, z], [x, y + alto, z], 0.035, 3, { puntas: false }); } }); } }
/** Bolardo de amarre. */
const bolardo = (p, x, z, y, e = 1) => p.fino(() => p.pone('goma', { tono: 1.7 }).en(lugar(x, y, z, { e }), (o) => o.torno([[0.2, 0], [0.16, 0.44], [0.29, 0.5], [0.27, 0.64], [0, 0.67]], 6, { suave: 30 })));
/** Extractor cuadrado: cajón de chapa con el aro y la hélice que gira cuando se trabaja. */
function extractor(p, x, y, z, r = 0.7, { v = 9, capa = 'placa', alto = 0.5 } = {}) {
  p.pone(capa).caja(x - r * 1.25, y - 0.02, z - r * 1.25, x + r * 1.25, y + alto, z + r * 1.25, { bisel: 0.1 }); p.pone('bronce').en(lugar(x, y + alto, z), (o) => o.torno([[r * 1.1, -0.02], [r * 1.1, 0.16], [r * 0.95, 0.16], [r * 0.95, 0.02]], 12, { suave: 20 })); p.pone('goma').en(lugar(x, y + alto + 0.03, z), (o) => o.torno([[r * 0.95, 0], [0, 0]], 12));
  p.parte('trabaja', [x, y, z], () => p.en(lugar(x, y + alto + 0.1, z), (o) => { o.pone('crema'); for (let i = 0; i < 4; i++) o.en(lugar(0, 0, 0, { gy: (i * PI) / 2 }), (q) => q.en(lugar(r * 0.5, 0, 0, { gx: 0.35 }), (w) => w.caja(-r * 0.4, -0.02, -r * 0.18, r * 0.4, 0.03, r * 0.18, { sin: 'y-x-x+z-z+' }))); }), { eje: 1, v });
}
/** Boca de galpón o de bodega sobre z: hueco hondo con el fondo iluminado, jambas y dintel. */
function boca(p, x0, x1, y0, y1, z, hondo, { marco = 0.35, dintel = 'crema' } = {}) {
  p.pone('goma', { tono: 0.85 }); p.q(p.v([x0, y0, z]), p.v([x0, y0, z - hondo]), p.v([x0, y1, z - hondo]), p.v([x0, y1, z]), 0); p.q(p.v([x1, y0, z - hondo]), p.v([x1, y0, z]), p.v([x1, y1, z]), p.v([x1, y1, z - hondo]), 0); p.q(p.v([x0, y1, z - hondo]), p.v([x1, y1, z - hondo]), p.v([x1, y1, z]), p.v([x0, y1, z]), 0); p.pone('placa', { tono: 0.75 }).cartel([x0, y0, z - hondo], [x1, y0, z - hondo], [x1, y1, z - hondo], [x0, y1, z - hondo]);
  p.pone('foco', { tono: 0.8 }); for (let i = 0; i < 3; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 3; p.caja(x - 0.6, y0 + 0.9, z - hondo, x + 0.6, y0 + 1.15, z - hondo + 0.12, { sin: 'z-' }); }
  p.pone(dintel).caja(x0 - marco, y1 - 0.05, z - 0.1, x1 + marco, y1 + 0.62, z + 0.28, { sin: '' }); p.pone('grua'); for (const x of [x0, x1]) p.caja(x - marco / 2 - (x === x0 ? marco / 2 : -marco / 2), y0, z - 0.1, x + marco / 2 - (x === x0 ? marco / 2 : -marco / 2), y1, z + 0.2, { sin: 'y-y+' });
}
/** Paño de pared con chapa de contenedor justa entre dos alturas; x0..x1 a lo ancho sobre `z`, mirando a +z. */
const pano = (p, capa, x0, x1, y0, y1, z) => p.pone(capa, { ajusta: true }).q(p.v([x0, y0, z]), p.v([x1, y0, z]), p.v([x1, y1, z]), p.v([x0, y1, z]), 0);

/** Radar de barra: gira siempre. */
function radar(p, x, y, z, l = 1.6, v = 0.9) { p.parte('gira', [x, y, z], () => { p.pone('goma', { tono: 1.6 }).barra([x, y, z], [x, y + 0.45, z], 0.12, 5); p.en(lugar(x, y + 0.6, z), (o) => { o.pone('hormigon', { tono: 1.15 }).perfil([[-0.12, -0.32], [0.22, -0.4], [0.3, 0], [0.22, 0.4], [-0.12, 0.32]], -l, l, { cerrado: true, suave: 0 }); o.pone('placa').caja(-0.16, -0.12, -l * 0.6, -0.1, 0.12, l * 0.6, { sin: '' }); }); }, { eje: 1, v }); }
/** Tapa redonda con una pintura justa entera adentro. */
function disco(p, capa, r, y, n) { p.pone(capa); const P = (i) => { const a = (i / n) * 2 * PI; return p.v([sin(a) * r, y, cos(a) * r], [0.5 + sin(a) * 0.499, 0.5 + cos(a) * 0.499]); }; for (let i = 0; i < n; i++) p.t(p.v([0, y, 0], [0.5, 0.5]), P(i), P(i + 1), 0); }

/** Planos: nombre(p) { … }, con p una Casa (casa.mjs) y las medidas en metros. */
export const PLANOS = {
  /** Cámara de Compensación: el faro que cobra. Muelle redondo, cuatro barcazas de carga amarradas en ronda, y arriba de la torre la linterna con la batería. */
  centro(p) {
    // plataforma de abajo, redonda, y las cuatro barcazas que la cruzan hasta las esquinas
    p.en(lugar(), (o) => { o.pone('casco').torno([[8.72, -2], [8.72, 0]], 24, { suave: 20 }); o.torno([[8.72, 0], [8.72, 0.5]], 24, { suave: 20 }); o.pone('hormigon').torno([[8.72, 0.5], [8.2, 0.5]], 24); o.pone('cubierta', { tono: 0.85 }).torno([[8.2, 0.48], [5, 0.48]], 24); });
    const A = [PI / 4, -PI / 4, (3 * PI) / 4, (-3 * PI) / 4], M = [[-2.6, 4.4], [2.6, 4.4], [2.6, 9.55], [1.15, 11.1], [-1.15, 11.1], [-2.6, 9.55]], Y = 1, D = Y + 0.02;
    for (const a of A) p.en(lugar(0, 0, 0, { gy: a }), (o) => { ponton(o, M, Y, { hondo: 1.4, goma: [[2.6, 8.6, PI / 2], [2.6, 6.8, PI / 2], [-2.6, 8.6, -PI / 2], [-2.6, 6.8, -PI / 2]] }); for (const s of [-1, 1]) bolardo(o, s * 0.8, 10.55, Y); });
    const pila = (a, s, L, o = {}) => { const [x, z] = girado(a, s * 1.24, 7.72); estiba(p, x, D, z, a - PI / 2, L, { l: 4.2, ...o }); };
    pila(A[0], -1, [['petroleo', 1]]); pila(A[0], 1, [['crema', 0]]); pila(A[1], -1, [['oxido', 0, 0.95]]); pila(A[1], 1, [['petroleo', 1, 1.1]]);
    pila(A[2], -1, [['petroleo'], ['crema', 0, 0.95]]); pila(A[2], 1, [['crema'], ['petroleo', 0, 1.1]]); pila(A[3], 1, [['oxido', 0, 0.9], ['petroleo', 0, 1.05]]); { const [x, z] = girado(A[3], -1.24, 6.6); conten(p, 'crema', x, D, z, { gy: A[3] - PI / 2, l: 2.2 }); }
    { const [x, z] = girado(A[3], -1.24, 9.05), Q = pluma(p, x, z, Y, { pie: 4.2, l: 5, sube: 2.3, gy: 1.7, e: 0.82 }); p.parte('vaiven', [Q[0], 6, Q[2]], () => gancho(p, Q[0], Q[1] - 0.1, Q[2], 5.6), { eje: 1, v: 0.7 }); }
    // muelle redondo de hormigón, con sus dos aros de bronce, y los espigones: portal al frente, toldos a los costados
    p.en(lugar(), (o) => { o.pone('casco').torno([[5.6, 0.5], [5.6, 1.1]], 24, { suave: 20 }); o.pone('hormigon').torno([[5.6, 1.1], [5.1, 1.1]], 24); o.pone('bronce').torno([[5.1, 1.11], [4.75, 1.11]], 24); o.pone('hormigon', { tono: 1.05 }).torno([[4.75, 1.1], [3.5, 1.1]], 24); o.pone('bronce').torno([[3.5, 1.11], [3.36, 1.11]], 24); o.pone('hormigon', { tono: 1.05 }).torno([[3.36, 1.1], [2, 1.1]], 24); });
    for (const s of [-1, 1]) { const x = s * 7; p.pone('hormigon').caja(x - 1.7, 0.4, -1.75, x + 1.7, 1.04, 1.75, { bisel: 0.06 }); p.pone('grua'); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.barra([x + u * 1.15, 1, v * 1.2], [x + u * 1.15, 3.1 + u * s * 0.32, v * 1.2], 0.08, 4, { puntas: false }); p.pone(s > 0 ? 'bando' : 'crema'); p.en(lugar(x, 3.2, 0, { gz: s * 0.28 }), (o) => o.caja(-1.5, -0.05, -1.5, 1.5, 0.06, 1.5, { sin: '' })); tambor(p, x - 0.5, 1.04, 0.2, 'oxido', 0.36, 1); tambor(p, x + 0.3, 1.04, -0.5, 'grua', 0.36, 1); bolardo(p, s * 8.3, 1.4, 1.04); bolardo(p, s * 8.3, -1.4, 1.04); }
    p.pone('hormigon').tronco([[-1.75, 5.2], [1.75, 5.2], [1.75, 8.72], [-1.75, 8.72]], [[-0.3, 0], [1.04, 0], [1.1, 0.06]], { sin: 'y-' }); p.pone('grua'); for (const s of [-1, 1]) p.caja(s * 1.6 - 0.09, 1.1, 5.4, s * 1.6 + 0.09, 1.2, 8.66);
    // portal: dos pilones y el dintel, todo del ancho del espigón; adentro, la ventanilla donde se paga
    p.pone('placa'); for (const s of [-1, 1]) p.caja(s * 1.55 - 0.45, 1.08, 5.5, s * 1.55 + 0.45, 3.5, 7.3, { sin: 'y-y+' }); p.pone('puente'); for (const s of [-1, 1]) p.cartel([s * 1.55 - 0.36, 2.1, 7.33], [s * 1.55 + 0.36, 2.1, 7.33], [s * 1.55 + 0.36, 3.1, 7.33], [s * 1.55 - 0.36, 3.1, 7.33]); p.pone('bando').tronco([[-2.2, 5.25], [2.2, 5.25], [2.2, 7.6], [-2.2, 7.6]], [[3.45, 0], [3.75, 0], [3.95, 0.35]], { sin: '' }); p.pone('goma').cartel([-1.1, 1.12, 5.55], [1.1, 1.12, 5.55], [1.1, 3.45, 5.55], [-1.1, 3.45, 5.55]); for (const s of [-1, 1]) baliza(p, s * 1.95, 3.85, 7.4, 0.2);
    // la torre: pie de hormigón, fuste petróleo con su faja crema y sus zunchos, galería de bronce
    const F = (y) => 1.84 - (y - 2.6) * 0.075; p.en(lugar(), (o) => { o.pone('hormigon', { tono: 1.1 }).torno([[2.6, 1.05], [2.45, 1.85], [1.95, 2.5]], 18, { suave: 25 }); o.pone('placa').torno([[F(2.5), 2.5], [F(6), 6]], 18); o.pone('hormigon', { tono: 1.12 }).torno([[F(6), 6], [F(7.6), 7.6]], 18); o.pone('placa').torno([[F(7.6), 7.6], [F(9.9), 9.9]], 18); o.pone('bronce'); for (const y of [2.5, 5.85, 7.5]) o.torno([[F(y) + 0.12, y], [F(y) + 0.12, y + 0.3]].concat([[F(y), y + 0.34]]), 18, { suave: 20 }); o.torno([[F(9.7), 9.7], [2.05, 10.5], [2.1, 10.75], [1.85, 10.78]], 18, { suave: 20 }); o.pone('cubierta').torno([[1.95, 10.74], [1, 10.74]], 18); }); baranda(p, poli(12, 2), 10.75, { alto: 0.7 });
    // la linterna y su batería
    p.parte('torre', [0, 10.75, 0], () => p.en(lugar(), (o) => { o.pone('placa').torno([[1.62, 10.75], [1.55, 11.55], [1.3, 11.75]], 12, { suave: 25 }); o.pone('foco').torno([[0.98, 11.7], [0.98, 12.75]], 12); o.pone('bronce'); ronda(6, (a) => o.barra([sin(a) * 1.05, 11.7, cos(a) * 1.05], [sin(a) * 1.05, 12.75, cos(a) * 1.05], 0.07, 4, { puntas: false })); o.pone('bando').torno([[1.5, 12.7], [1.5, 12.95], [1.3, 13]], 12, { suave: 20 }); o.pone('bronce').torno([[1.42, 12.92], [1.1, 13.4], [0.4, 13.95], [0.18, 14.1], [0, 14.12]], 12, { suave: 40 }); o.barra([0, 14, 0], [0, 15.1, 0], 0.05, 4); o.pone('placa').caja(-0.95, 10.85, 0.9, 0.95, 11.7, 2.05, { bisel: 0.15, sin: '' }); }));
    p.parte('canon', [0, 11.3, 0], () => { for (const s of [-0.48, 0.48]) { p.pone('bronce').barra([s, 11.3, 1.9], [s, 11.36, 2.6], 0.27, 8); p.pone('goma', { tono: 1.5 }).barra([s, 11.36, 2.5], [s, 11.5, 4.5], 0.17, 8); } }); p.boca(0, 11.5, 4.6);
    mastil(p, 2.1, 0.5, -7.7, 10.4, { ancho: 2.8, caida: 1.9, palo: 'bronce', r: 0.1 });
  },

  /** Kaiyo Armor Works: galpón de chapa con la estiba en el techo, y la pluma que le baja la torreta al vehículo del patio. */
  fabrica(p) {
    const Y = 0.7, Z = -0.75, H = 6.1; ponton(p, cortado(-7.25, -7.25, 7.25, 7.25, 2.4), Y, { vereda: 1.05, goma: [[-3.4, 7.25, 0], [0, 7.25, 0], [3.4, 7.25, 0], [7.25, 3.2, PI / 2], [7.25, -0.6, PI / 2], [-7.25, 3.2, -PI / 2], [-7.25, -0.6, -PI / 2]] });
    // galpón: tres lados de chapa, el frente con la boca honda, zunchos de bronce en los parantes
    const T = cortado(-6.45, -6.95, 6.45, Z, 1.5).map(([x, z], i) => (i > 1 && i < 6 ? [i < 4 ? 6.45 : -6.45, z] : [x, z])); p.pone('petroleo', { ajusta: true }); p.q(p.v([6.45, Y, Z]), p.v([6.45, Y, -5.4]), p.v([6.45, H, -5.4]), p.v([6.45, H, Z]), 0); p.q(p.v([-6.45, Y, -5.4]), p.v([-6.45, Y, Z]), p.v([-6.45, H, Z]), p.v([-6.45, H, -5.4]), 0); p.q(p.v([6.45, Y, -5.4]), p.v([4.9, Y, -6.95]), p.v([4.9, H, -6.95]), p.v([6.45, H, -5.4]), 0); p.q(p.v([-4.9, Y, -6.95]), p.v([-6.45, Y, -5.4]), p.v([-6.45, H, -5.4]), p.v([-4.9, H, -6.95]), 0); p.q(p.v([4.9, Y, -6.95]), p.v([-4.9, Y, -6.95]), p.v([-4.9, H, -6.95]), p.v([4.9, H, -6.95]), 0);
    pano(p, 'petroleo', -6.45, -4.6, Y, H, Z); pano(p, 'petroleo', 3.4, 6.45, Y, H, Z); pano(p, 'petroleo', -4.6, 3.4, 5.1, H, Z); boca(p, -4.6, 3.4, Y, 5.1, Z, 3.4); const TE = [[-4.9, -6.95], [4.9, -6.95], [6.45, -5.4], [6.45, Z], [-6.45, Z], [-6.45, -5.4]];
    p.pone('placa', { tono: 1.1 }).tronco(TE, [[H - 0.1, -0.2], [H + 0.35, -0.2], [H + 0.35, 0.15], [H + 0.12, 0.17]], { sin: 'y-y+' }); p.pone('cubierta').tronco(TE, [[H + 0.12, 0.1], [H + 0.12, 0.12]], { sin: 'y-' }); p.pone('bronce'); for (const x of [-6.45, 6.45]) for (const z of [-1, -3.2, -5.2]) p.caja(x - 0.12, Y, z - 0.14, x + 0.12, H, z + 0.14, { sin: 'y-y+' });
    // la estiba del techo, dos extractores y la escotilla
    const R = H + 0.14; estiba(p, -4.95, R, -3.75, PI / 2, [['oxido', -1, 0.95]]); estiba(p, -2.45, R, -3.95, PI / 2, [['crema', 0]]); estiba(p, 0.05, R, -3.75, PI / 2, [['petroleo', -1, 1.12]]); extractor(p, 2.75, R, -5.2, 0.8); extractor(p, 4.95, R, -4.7, 0.8); p.pone('placa', { tono: 1.2 }).caja(2.2, R, -3.2, 5.4, R + 0.3, -1.6, { bisel: 0.1 });
    // la pluma y la torreta que baja
    const V = [-1.4, 3.3], C = [4.35, 1.2], g = atan2(V[0] - C[0], V[1] - C[1]), l = hypot(V[0] - C[0], V[1] - C[1]), Q = pluma(p, C[0], C[1], Y, { pie: 3.3, l, sube: 2.7, gy: g });
    p.parte('vaiven', [Q[0], 5, Q[2]], () => { gancho(p, Q[0], Q[1] - 0.1, Q[2], 4.6); p.pone('goma'); for (const s of [-0.7, 0.7]) p.barra([Q[0], 4.75, Q[2]], [Q[0] + s, 4.05, Q[2]], 0.035, 3, { puntas: false }); p.pone('placa', { tono: 1.05 }).tronco([[-0.55, -1.35], [0.55, -1.35], [1.05, -0.8], [1.05, 0.5], [0.45, 1.3], [-0.45, 1.3], [-1.05, 0.5], [-1.05, -0.8]].map(([x, z]) => [x + Q[0], z + Q[2]]), [[3.25, 0.12], [3.55, 0], [3.95, 0.25]], { sin: '' }); p.pone('crema').caja(Q[0] - 0.75, 3.94, Q[2] - 0.95, Q[0] - 0.05, 4.08, Q[2] - 0.2); p.pone('bronce').barra([Q[0], 3.6, Q[2] + 1.2], [Q[0], 3.63, Q[2] + 1.7], 0.2, 7); p.pone('goma', { tono: 1.6 }).barra([Q[0], 3.63, Q[2] + 1.6], [Q[0], 3.76, Q[2] + 4], 0.13, 7); }, { eje: 1, v: 0.45 });
    // el vehículo en el patio, sobre tacos, entre los dos rieles
    p.en(lugar(V[0], Y, V[1]), (o) => { o.pone('grua'); for (const z of [-1.3, 1.3]) o.caja(-1.9, 0, z - 0.22, 1.9, 0.32, z + 0.22); o.pone('goma', { tono: 1.2 }); for (const s of [-1, 1]) o.en(lugar(s * 1.32, 0.32, 0, { gy: PI / 2 }), (q) => q.perfil([[-2.35, 0.55], [-1.8, 0], [1.8, 0], [2.35, 0.55], [2.2, 0.95], [-2.2, 0.95]], -0.36, 0.36, { cerrado: true, suave: 0 })); o.pone('placa', { tono: 1.2 }).en(lugar(0, 0.6, 0, { gy: PI / 2 }), (q) => q.perfil([[-2.5, 0.5], [-1.9, 0.1], [2.1, 0.1], [2.5, 0.45], [2.4, 0.85], [-1.4, 0.95]], -1, 1, { cerrado: true, suave: 0 })); o.pone('goma').en(lugar(0, 1.5, 0), (q) => q.torno([[0.85, 0], [0.85, 0.08], [0, 0.08]], 10)); });
    p.pone('bronce'); for (const x of [-3.9, 1.1]) p.caja(x - 0.1, Y, Z, x + 0.1, Y + 0.1, 7, { sin: 'y-' }); for (const x of [-5.6, 5.6]) baliza(p, x, Y, 5.4, 0.22); bolardo(p, -4.3, 6.6, Y, 1.2); bolardo(p, 4.3, 6.6, Y, 1.2); conten(p, 'crema', -5.75, Y, 1.9, { gy: PI / 2, l: 2.6, h: 1.3, a: 1.4 }); tambor(p, 5.9, Y, 4, 'oxido', 0.38, 1.1); tambor(p, 5.2, Y, 4.4, 'grua', 0.38, 1.1);
  },

  /** Camarotes: dos contenedores encimados al fondo, con pasarela, y uno solo en escuadra que hace de comedor, con la terraza arriba. */
  vivienda(p) {
    const Y = 0.45; ponton(p, cortado(-4.25, -4.25, 4.25, 4.25, 1.3), Y, { vereda: 0.7, goma: [[-1.6, 4.25, 0], [1.6, 4.25, 0], [4.25, 1.6, PI / 2], [-4.25, 1.6, -PI / 2]] });
    // los dos del fondo, el de arriba corrido; ventanales al frente y pasarela con su escalera
    conten(p, 'oxido', -1.05, Y, -2.55, { tono: 0.95 }); conten(p, 'petroleo', -1.25, Y + 2.5, -2.55, { tono: 1.1, cara: -1 }); for (const [x, y, w] of [[-2.7, 0.75, 1.5], [0.35, 0.75, 1.5], [-2.7, 3.25, 1.7], [-0.4, 3.25, 1.7]]) p.pone('puente').cartel([x - w / 2, Y + y, -1.32], [x + w / 2, Y + y, -1.32], [x + w / 2, Y + y + 1, -1.32], [x - w / 2, Y + y + 1, -1.32]);
    p.pone('goma').cartel([-1.65, Y, -1.32], [-0.75, Y, -1.32], [-0.75, Y + 2, -1.32], [-1.65, Y + 2, -1.32]); p.pone('cubierta').caja(-3.75, Y + 2.4, -1.35, 1.45, Y + 2.55, -0.45, { sin: '' }); baranda(p, [[-3.7, -0.5], [1.4, -0.5]], Y + 2.55, { cierra: false }); p.pone('grua'); for (const x of [-3.6, 1.3]) p.barra([x, Y, -0.55], [x, Y + 2.4, -0.55], 0.07, 4, { puntas: false }); viga(p, [-3.5, Y + 2.4, -0.1], [-3.5, Y, 2], [0.8, 0.12]); 
    // techo: tanque de agua y dos equipos de aire
    p.pone('crema').en(lugar(-2.75, Y + 4.95, -2.5), (o) => o.torno([[0.72, 0], [0.72, 1], [0.5, 1.2], [0, 1.25]], 12, { suave: 35 })); p.pone('placa', { tono: 0.9 }); for (const x of [-0.7, 0.55]) p.caja(x - 0.45, Y + 4.94, -3, x + 0.45, Y + 5.5, -2.1, { bisel: 0.08 });
    // el de la escuadra: comedor con terraza, mesa y toldo
    p.pone('ventana', { ajusta: true }).caja(1.55, Y, -3.75, 3.95, Y + 2.5, 1.45); p.pone('cubierta').caja(1.45, Y + 2.5, -3.85, 4.05, Y + 2.62, 1.55, { sin: 'y-' }); baranda(p, [[1.5, -1.2], [1.5, 1.5], [4, 1.5], [4, -3.8]], Y + 2.62, { cierra: false }); p.pone('grua'); for (const [x, z] of [[1.75, 1.25], [3.75, 1.25], [1.75, -1.3], [3.75, -1.3]]) p.barra([x, Y + 2.6, z], [x, Y + 4.55 - (z > 0 ? 0.35 : 0), z], 0.06, 4, { puntas: false }); p.pone('bando').en(lugar(2.75, Y + 4.45, 0), (o) => o.en(lugar(0, 0, 0, { gx: 0.14 }), (q) => q.caja(-1.35, -0.04, -1.65, 1.35, 0.05, 1.65, { sin: '' }))); p.pone('crema').caja(2, Y + 2.62, -3.4, 3.6, Y + 3.1, -2.1, { bisel: 0.08 });
    // patio
    p.pone('hormigon', { tono: 0.9 }).caja(-3.1, Y, 2.3, -0.6, Y + 0.5, 3.1); p.pone('hojas').en(lugar(-1.85, Y + 0.45, 2.7, { gy: PI / 2 }), (o) => o.perfil([[-0.36, 0], [-0.2, 0.5], [0.2, 0.5], [0.36, 0]], -1.15, 1.15, { suave: 60 })); tambor(p, 1.1, Y, 3, 'oxido', 0.3, 0.9); tambor(p, 3.4, Y, 2.4, 'grua', 0.3, 0.9); bolardo(p, 1.9, 3.75, Y + 0.1); bolardo(p, -3.75, 1.2, Y + 0.1);
  },

  /** Granja de algas: cuatro bateas de acero con sus canales, la pasarela en cruz y la rueda de paletas que la mueve. */
  huerta(p) {
    const Y = 0.32, g = 0.16, H = 1; ponton(p, cortado(-5.85, -5.85, 5.85, 5.85, 0.9), Y, { hondo: 1.6 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x0 = sx > 0 ? 0.62 : -5.5, x1 = x0 + 4.88, z0 = sz > 0 ? 0.62 : -5.5, z1 = z0 + 4.88; p.pone('placa', { tono: 1.1 }).tronco(cortado(x0, z0, x1, z1, 0.5), [[Y, 0], [H, 0], [H, g], [0.66, g + 0.02]], { sin: 'y-y+' });
      // cuatro canales con su tabique; en cada batea el recién cosechado es otro. Encima, un manto de matas por canal, de largos distintos
      const X0 = x0 + g + 0.02, X1 = x1 - g - 0.02, n = 4, a = (4.88 - 2 * g - 0.04) / n, q = (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0); p.pone('cultivo'); for (let i = 0; i < n; i++) { const z = z0 + g + 0.02 + i * a, u = q * 1.3, w = (i + q) % 4, v = (X, Z, U, V) => p.v([X, 0.74, Z], [U, V]); p.q(v(X0, z, u, w + 0.02), v(X0, z + a, u, w + 0.98), v(X1, z + a, u + 4.5, w + 0.98), v(X1, z, u + 4.5, w + 0.02), 0); }
      p.pone('placa', { tono: 0.9 }); for (let i = 1; i < n; i++) { const z = z0 + g + 0.02 + i * a, c = i & 1 ? 0.7 : 0; p.caja(X0 + 0.5 * (c ? 1 : 0), 0.7, z - 0.05, X1 - 0.5 * (c ? 0 : 1), 0.92, z + 0.05, { sin: 'y-' }); }
      for (let w = 0; w < n; w++) { const d = (t) => dado(w, q, t), tipo = (w + q) % 4; if (tipo === 2) continue; const z = z0 + g + 0.02 + (w + 0.5) * a, L = tipo === 1 ? 0.75 : 1.35 + d(2) * 0.4, x = X0 + 0.4 + L + (X1 - X0 - 0.8 - 2 * L) * d(1); p.pone('hojas', { tono: [1.15, 1.45, 1, 0.9][tipo] }).tronco(poli(6, 1).map(([c, e], k) => [x + c * L * (0.82 + dado(w, k, q + 5) * 0.3), z + e * 0.36 * (0.8 + dado(k, w, q + 9) * 0.35)]), [[0.72, 0], [0.88, 0.1]], { sin: 'y-' }); }
      p.fino(() => { p.pone('grua'); for (const q of [0.33, 0.67]) p.barra([x0 + 4.88 * q, 1.02, z0 + 0.05], [x0 + 4.88 * q, 1.02, z1 - 0.05], 0.05, 3, { puntas: false }); });
    }
    // pasarela en cruz, con los caños de bronce a los costados
    p.pone('hormigon').caja(-5.7, Y, -0.5, 5.7, 1.12, 0.5, { sin: 'y-' }); p.caja(-0.5, Y, 0.5, 0.5, 1.12, 5.7, { sin: 'y-z-' }); p.caja(-0.5, Y, -5.7, 0.5, 1.12, -0.5, { sin: 'y-z+' }); p.pone('bronce'); for (const s of [-1, 1]) { p.barra([s * 0.8, 1.22, -0.36], [s * 5.5, 1.22, -0.36], 0.11, 6); p.barra([-0.36, 1.22, s * 0.8], [-0.36, 1.22, s * 5.5], 0.11, 6); }
    // la bomba: dos soportes petróleo y la rueda de paletas naranja, de cara a la cámara
    p.pone('hormigon').tronco(poli(8, 1.6), [[Y, 0], [1.35, 0], [1.42, 0.08]]); const E = 3.5, R = 2.15, n = 8; for (const s of [-1, 1]) p.en(lugar(0, 0, s * 0.82), (o) => o.pone('placa', { tono: 0.95 }).perfil([[-1.05, 1.35], [1.05, 1.35], [0.34, E + 0.32], [-0.34, E + 0.32]], -0.14, 0.14, { cerrado: true, suave: 0 })); p.pone('bronce').barra([0, E, -1.12], [0, E, 1.12], 0.26, 8);
    p.parte('gira', [0, E, 0], () => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, k = R * 0.78; p.pone('grua'); for (const s of [-0.5, 0.5]) viga(p, [cos(a) * k, E + sin(a) * k, s], [cos(b) * k, E + sin(b) * k, s], [0.14, 0.24]); p.en(lugar(0, E, 0, { gz: a }), (o) => { o.pone('grua').caja(R * 0.6, -0.05, -0.6, R, 0.05, 0.6, { sin: '' }); if (!(i & 1)) for (const s of [-0.5, 0.5]) o.caja(0.1, -0.08, s - 0.06, R * 0.74, 0.08, s + 0.06, { sin: 'x-x+' }); }); } }, { eje: 2, v: 0.6 });
    for (const [x, z] of [[-5.5, 5.5], [5.5, 5.5], [-5.5, -5.5]]) { p.pone('placa').caja(x - 0.2, Y, z - 0.2, x + 0.2, 1.15, z + 0.2); mastil(p, x, 1.1, z, 1.6, { ancho: 0.95, caida: 0.55, tela: 'bando', palo: 'bronce', r: 0.05 }); }
  },

  /** Patio de contenedores: tres pilas en escalera y la pluma chica, que sube y baja uno del gancho. */
  deposito(p) {
    const Y = 0.4; ponton(p, cortado(-4.25, -4.25, 4.25, 4.25, 1.1), Y, { vereda: 0.55, goma: [[-1.7, 4.25, 0], [1.2, 4.25, 0], [4.25, 1.4, PI / 2], [-4.25, 1.4, -PI / 2]] });
    estiba(p, -2.72, Y, -1.45, PI / 2, [['crema'], ['oxido', -1, 0.95, 0.12]]); estiba(p, -0.2, Y, -1.5, PI / 2, [['oxido', 0, 0.9], ['petroleo', -1, 0.95], ['crema', 0, 1, -0.1]]); estiba(p, 2.32, Y, -1.45, PI / 2, [['petroleo', 0, 0.9], ['petroleo', -1, 1.15, 0.1]]);
    // la pluma y su carga
    const Q = pluma(p, 2.95, 2.75, Y, { pie: 2.5, l: 4.3, sube: 1.9, gy: -1.62, e: 0.68 }); p.parte('vaiven', [Q[0], 3, Q[2]], () => { gancho(p, Q[0], Q[1] - 0.1, Q[2], 3.35); p.pone('goma'); for (const s of [-0.85, 0.85]) p.barra([Q[0], 3.5, Q[2]], [Q[0] + s, 2.95, Q[2]], 0.03, 3, { puntas: false }); p.pone('grua').caja(Q[0] - 1.1, 2.86, Q[2] - 0.12, Q[0] + 1.1, 2.98, Q[2] + 0.12, { sin: '' }); p.pone('crema', { ajusta: true }).caja(Q[0] - 1.25, 1.6, Q[2] - 0.65, Q[0] + 1.25, 2.86, Q[2] + 0.65, { sin: '' }); }, { eje: 1, v: 0.42 });
    // la zorra que la espera, y lo suelto
    p.pone('grua').caja(Q[0] - 1.4, Y + 0.28, Q[2] - 0.72, Q[0] + 1.4, Y + 0.5, Q[2] + 0.72, { sin: '' }); p.pone('goma'); for (const x of [-0.95, 0.95]) p.en(lugar(Q[0] + x, Y + 0.26, Q[2], { gx: PI / 2 }), (o) => o.cilindro(0.27, -0.78, 0.78, 8, { abajo: true })); p.pone('bronce'); for (const z of [1.45, 4]) p.caja(-3.6, Y, z - 0.05, 1.4, Y + 0.06, z + 0.05, { sin: 'y-' }); tambor(p, 0.9, Y, 3.4, 'oxido', 0.3, 0.9); tambor(p, 1.6, Y, 3.5, 'placa', 0.3, 0.9); bolardo(p, 1.9, 3.95, Y + 0.1); bolardo(p, -3.95, 1.9, Y + 0.1);
  },

  /** Bodega de tripulación: un cuerpo largo con dos pisos, cuatro tapas de escotilla en el techo con su extractor, y el portal de dos contenedores parados. */
  cuartel(p) {
    const Y = 0.5, H = 5.7, Z0 = -5.2, Z1 = -0.9; ponton(p, cortado(-5.75, -5.75, 5.75, 5.75, 1.6), Y, { vereda: 0.8, goma: [[-2.6, 5.75, 0], [2.6, 5.75, 0], [5.75, 2.4, PI / 2], [-5.75, 2.4, -PI / 2], [5.75, -2.4, PI / 2], [-5.75, -2.4, -PI / 2]] });
    const L = cortado(-5.35, Z0, 5.35, Z1, 0.9); p.pone('petroleo', { ajusta: true }).tronco(L, [[Y, 0], [3.1, 0]], { sin: 'y-y+' }); p.pone('ventana', { ajusta: true }).tronco(L, [[3.1, 0], [H, 0]], { sin: 'y-y+' }); p.pone('bronce').tronco(L, [[3, -0.1], [3.2, -0.1], [3.2, 0.02]], { sin: 'y-y+' }); p.pone('placa', { tono: 1.1 }).tronco(L, [[H - 0.08, -0.16], [H + 0.3, -0.16], [H + 0.3, 0.12], [H + 0.1, 0.14]], { sin: 'y-y+' }); p.pone('cubierta').tronco(L, [[H + 0.1, 0.1], [H + 0.1, 0.12]], { sin: 'y-' });
    // las cuatro tapas de escotilla, cada una con su extractor
    for (const x of [-3.9, -1.3, 1.3, 3.9]) { p.pone('crema', { ajusta: true }).caja(x - 1.12, H + 0.08, -4.75, x + 1.12, H + 0.55, -1.35); extractor(p, x, H + 0.54, -3.05, 0.62, { alto: 0.3 }); }
    // portal
    for (const s of [-1, 1]) { p.pone(s > 0 ? 'oxido' : 'petroleo', { ajusta: true, tono: 1.1 }).caja(s * 2 - 0.75, Y, Z1 - 0.1, s * 2 + 0.75, 4.3, 1); p.pone('bronce').caja(s * 2 - 0.82, 3.6, 0.2, s * 2 + 0.82, 3.85, 1.07, { sin: 'y-' }); } p.pone('bando').tronco([[-3.05, -0.95], [3.05, -0.95], [3.05, 1.35], [-3.05, 1.35]], [[4.28, 0], [4.65, 0], [4.85, 0.3]], { sin: '' }); boca(p, -1.25, 1.25, Y, 3.4, 0.55, 1.4, { marco: 0 }); p.pone('puente').cartel([-1.2, 3.5, 0.95], [1.2, 3.5, 0.95], [1.2, 4.2, 0.95], [-1.2, 4.2, 0.95]); for (const s of [-1, 1]) baliza(p, s * 2.75, 4.75, 1.1);
    // patio de formar: rampa, rayas de fila y vallas de hormigón con caño
    p.pone('crema').caja(-1.25, Y, 0.9, 1.25, Y + 0.1, 5, { sin: 'y-' }); p.pone('bronce'); for (const z of [2.1, 3.1, 4.1]) for (const s of [-1, 1]) p.caja(s * 3 - 1.4, Y, z - 0.05, s * 3 + 1.4, Y + 0.03, z + 0.05, { sin: 'y-' });
    for (const s of [-1, 1]) { for (const [x, z, a] of [[5.2, 1.6, PI / 2], [4.95, 4.3, PI / 2 + 0.75], [3, 5.25, 0]]) p.en(lugar(s * x, Y, z, { gy: s * a }), (o) => { o.pone('hormigon').perfil([[-0.34, 0], [-0.13, 0.35], [-0.12, 0.85], [0.12, 0.85], [0.13, 0.35], [0.34, 0]], -1, 1, { suave: 0 }); }); bolardo(p, s * 1.7, 5.4, Y + 0.1); }
    p.pone('placa').caja(4.05, Y, 2.65, 4.75, Y + 0.6, 3.35, { bisel: 0.08 }); mastil(p, 4.4, Y + 0.5, 3, 7, { ancho: 1.7, caida: 1.2, palo: 'bronce' }); conten(p, 'crema', -4.3, Y, 1.4, { gy: PI / 2, l: 2, h: 1.1, a: 1.2 }); tambor(p, 4.1, Y, 0.6, 'oxido', 0.32, 0.95); tambor(p, 4.8, Y, 0.4, 'grua', 0.32, 0.95);
  },

  /** Harbor Arms: la barbeta, un tambor de acero zunchado, y encima la grúa martillo, que da vueltas con un caño de cañón colgado. */
  arsenal(p) {
    const Y = 0.55, Z = -1, H = 4.6; ponton(p, cortado(-5.75, -5.75, 5.75, 5.75, 2.6), Y, { vereda: 0.85, goma: [[-1.8, 5.75, 0], [1.8, 5.75, 0], [5.75, 1.6, PI / 2], [-5.75, 1.6, -PI / 2], [5.75, -1.6, PI / 2], [-5.75, -1.6, -PI / 2]] });
    p.en(lugar(0, 0, Z), (o) => { o.pone('hormigon').torno([[3.95, Y], [3.85, 1.15], [3.6, 1.25]], 20, { suave: 20 }); o.pone('placa').torno([[3.55, 1.2], [3.55, H]], 20); o.pone('bronce'); ronda(10, (a) => o.en(lugar(sin(a) * 3.55, 0, cos(a) * 3.55, { gy: a }), (q) => q.caja(-0.16, 1.1, -0.05, 0.16, H, 0.13, { sin: 'y-y+z-' })), PI / 10); o.torno([[3.72, H - 0.15], [3.78, H + 0.25], [3.4, H + 0.27]], 20, { suave: 20 }); o.pone('cubierta').torno([[3.45, H + 0.12], [1.2, H + 0.12]], 20); o.pone('hormigon', { tono: 1.05 }).torno([[1.7, H + 0.1], [1.5, H + 0.75], [0.5, H + 0.8]], 14, { suave: 20 }); }); baranda(p, poli(12, 3.5).map(([x, z]) => [x, z + Z]), H + 0.25);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; p.pone('placa', { tono: 1.15 }).en(lugar(sin(a) * 2.55, H + 0.1, Z + cos(a) * 2.55, { gy: a }), (o) => o.caja(-0.55, 0, -0.4, 0.55, 0.45, 0.4, { bisel: 0.08 })); }
    // la T: poste, corona, viga doble con el brazo largo y el corto, contrapeso, cabina y el caño que cuelga
    p.pone('placa', { tono: 0.8 }).en(lugar(0, 0, Z), (o) => o.torno([[0.95, H + 0.7], [0.72, H + 1.2], [0.68, 7.1]], 10, { suave: 25 }));
    p.parte('gira', [0, 7.1, Z], () => p.en(lugar(0, 7.1, Z, { gy: 0.95 }), (o) => { o.pone('bronce').cilindro(1.05, 0, 0.28, 12, { abajo: true }); o.pone('grua').caja(-1, 0.28, -0.95, 1, 1.05, 0.95, { bisel: 0.1, sin: '' }); for (const s of [-1, 1]) { viga(o, [s * 0.58, 1.05, -2.5], [s * 0.58, 1.05, 5.1], [0.3, 0.42]); viga(o, [s * 0.5, 1.2, -1.7], [0, 2.1, 0], [0.13, 0.13]); viga(o, [s * 0.5, 1.2, 3.4], [0, 2.1, 0], [0.13, 0.13]); } for (const z of [1.6, 2.9, 4.2, 5]) viga(o, [-0.58, 1.05, z], [0.58, 1.05, z], [0.22, 0.2]); o.pone('grua').barra([0, 1, 0], [0, 2.15, 0], 0.13, 5); o.pone('placa', { tono: 0.7 }).caja(-0.95, 0.35, -2.9, 0.95, 1.6, -1.6, { bisel: 0.12, sin: '' }); o.pone('puente').caja(1, 0.3, -0.35, 1.6, 1.2, 0.75, { sin: '' }); o.pone('bando').caja(0.95, 1.2, -0.42, 1.68, 1.32, 0.85, { sin: '' });
      o.pone('placa').caja(-0.75, 1.26, 3.2, 0.75, 1.55, 4.1, { sin: '' }); o.pone('goma'); for (const z of [2.9, 4.4]) o.barra([0, 1.3, 3.65], [0, -0.3, z], 0.04, 3, { puntas: false }); o.pone('goma', { tono: 1.7 }).barra([0, -0.5, 2.2], [0, -0.5, 4.2], 0.34, 9, { r1: 0.27 }); o.barra([0, -0.5, 4.2], [0, -0.5, 6], 0.2, 8, { r1: 0.16 }); o.pone('bronce'); for (const z of [2.7, 4]) o.barra([0, -0.5, z], [0, -0.5, z + 0.22], 0.4, 9); }), { eje: 1, v: 0.3 });
    // dos torrecitas de contenedor parado con su puesto de vidrio arriba, y la puerta blindada al medio
    for (const s of [-1, 1]) { const x = s * 4; p.pone(s < 0 ? 'crema' : 'oxido', { ajusta: true }).caja(x - 1.05, Y, 1.9, x + 1.05, 3.5, 4, { sin: 'y-y+' }); p.pone('hormigon').caja(x - 1.2, 3.45, 1.75, x + 1.2, 3.65, 4.15, { sin: '' }); p.pone('puente').tronco(cortado(x - 0.95, 2, x + 0.95, 3.9, 0.3), [[3.65, 0], [4.45, -0.08]], { sin: 'y-y+' }); p.pone('bando').tronco(cortado(x - 1.15, 1.8, x + 1.15, 4.1, 0.35), [[4.42, 0], [4.56, 0], [4.72, 0.3]], { sin: '' }); baliza(p, x, 4.7, 2.95); }
    p.pone('hormigon', { tono: 1.05 }).caja(-1.75, Y, 2, -1.05, 3.6, 3.5, { sin: 'y-y+' }); p.caja(1.05, Y, 2, 1.75, 3.6, 3.5, { sin: 'y-y+' }); p.caja(-1.75, 3.1, 2, 1.75, 3.75, 3.6, { bisel: 0.12, sin: '' }); p.pone('goma').cartel([-1.05, Y, 2.75], [1.05, Y, 2.75], [1.05, 3.1, 2.75], [-1.05, 3.1, 2.75]); p.pone('foco', { tono: 0.8 }).caja(-0.5, 1.5, 2.7, 0.5, 1.7, 2.8, { sin: 'z-' });
    p.pone('bronce'); for (const x of [-0.75, 0.75]) p.caja(x - 0.07, Y, 2.8, x + 0.07, Y + 0.08, 5.5, { sin: 'y-' }); p.pone('goma', { tono: 1.7 }).barra([-0.0, Y + 0.45, 3.7], [0, Y + 0.45, 5.4], 0.24, 8, { r1: 0.18 }); bolardo(p, -2.2, 5.35, Y + 0.1); bolardo(p, 2.2, 5.35, Y + 0.1); cano(p, [[-4.6, 1, 1.9], [-4.6, 1, -1.4], [-3.4, 1, -1.4]], 0.16); cano(p, [[4.6, 1, 1.9], [4.6, 1, -1.4], [3.4, 1, -1.4]], 0.16);
  },

  /** Pacific Wing: la cubierta de vuelo redonda, el puente de mando sobre su poste y el hangar de dos contenedores. */
  pista(p) {
    const Y = 0.45, X = -0.7, Zc = 1.05; ponton(p, cortado(-7.25, -7.25, 7.25, 7.25, 2.6), Y, { goma: [[-3, 7.25, 0], [0, 7.25, 0], [3, 7.25, 0], [7.25, 2.5, PI / 2], [7.25, -1.5, PI / 2], [-7.25, 2.5, -PI / 2], [-7.25, -1.5, -PI / 2]] });
    p.en(lugar(X, 0, Zc), (o) => { o.pone('placa').torno([[5.4, Y - 0.1], [5.75, 1.15]], 28); o.pone('bronce').torno([[5.75, 1.15], [5.85, 1.18], [5.85, 1.32], [5.65, 1.33]], 28, { suave: 20 }); disco(o, 'plato', 5.67, 1.32, 28); ronda(8, (a) => baliza(p, sin(a) * 5.75, 1.32, cos(a) * 5.75, 0.17), PI / 8); });
    // puente de mando: poste, cabina ancha de vidrio que se abre para arriba, techo del color y radar
    const U = 5.05, W = -4.95; p.pone('hormigon').caja(U - 1.5, Y, W - 1.5, U + 1.5, 1.3, W + 1.5, { bisel: 0.12 }); p.pone('placa').tronco(cortado(U - 1.05, W - 1.05, U + 1.05, W + 1.05, 0.35), [[1.2, 0], [5.3, 0.28]], { sin: 'y-y+' }); p.pone('bronce'); for (const y of [2.6, 4]) p.tronco(cortado(U - 1.05, W - 1.05, U + 1.05, W + 1.05, 0.35), [[y, 0.02], [y + 0.22, 0.02]], { sin: 'y-' }); p.pone('hormigon', { tono: 1.08 }).tronco(cortado(U - 2, W - 1.35, U + 2, W + 1.35, 0.5), [[5.1, 0.7], [5.45, 0], [5.8, 0]], { sin: '' }); p.pone('puente').tronco(cortado(U - 1.8, W - 1.15, U + 1.8, W + 1.15, 0.45), [[5.8, 0], [6.95, -0.16]], { sin: 'y-y+' }); p.pone('bando').tronco(cortado(U - 2.1, W - 1.45, U + 2.1, W + 1.45, 0.5), [[6.92, 0], [7.15, 0], [7.35, 0.35]], { sin: '' });
    radar(p, U - 0.7, 7.3, W, 1.1); mastil(p, U + 1.2, 7.2, W - 0.5, 2.4, { ancho: 1.6, caida: 0.95, palo: 'bronce', r: 0.06 });
    // hangar: dos contenedores juntos con la boca para el plato
    for (const [i, c] of [[0, 'petroleo'], [1, 'crema']]) { const x0 = -6.55 + i * 2.55; p.pone(c, { ajusta: true }).caja(x0, Y, -6.95, x0 + 2.45, Y + 2.7, -3.9, { sin: 'y-z+' }); p.pone('goma', { tono: 0.8 }).cartel([x0 + 0.12, Y, -5.6], [x0 + 2.33, Y, -5.6], [x0 + 2.33, Y + 2.6, -5.6], [x0 + 0.12, Y + 2.6, -5.6]); p.pone('goma').q(p.v([x0 + 0.08, Y, -3.95]), p.v([x0 + 0.08, Y, -5.6]), p.v([x0 + 0.08, Y + 2.62, -5.6]), p.v([x0 + 0.08, Y + 2.62, -3.95]), 0); p.q(p.v([x0 + 2.37, Y, -5.6]), p.v([x0 + 2.37, Y, -3.95]), p.v([x0 + 2.37, Y + 2.62, -3.95]), p.v([x0 + 2.37, Y + 2.62, -5.6]), 0); p.pone('foco', { tono: 0.8 }).caja(x0 + 0.6, Y + 0.7, -5.6, x0 + 1.85, Y + 0.9, -5.5, { sin: 'z-' }); } p.pone('grua').caja(-6.65, Y + 2.6, -4.15, -1.45, Y + 2.95, -3.8, { sin: '' });
    // tanque de combustible, su caño y lo suelto
    p.en(lugar(0.75, Y + 0.85, -6), (o) => { o.en(lugar(0, 0, 0, { gz: PI / 2 }), (q) => { q.pone('crema').torno([[0, -1.4], [0.6, -1.25], [0.72, -0.95], [0.72, 0.95], [0.6, 1.25], [0, 1.4]], 12, { suave: 50 }); q.pone('bronce'); for (const y of [-0.8, 0.6]) q.torno([[0.76, y], [0.76, y + 0.2]], 12); }); o.pone('placa'); for (const x of [-0.8, 0.8]) o.caja(x - 0.12, -0.85, -0.6, x + 0.12, -0.2, 0.6); }); p.pone('grua'); cano(p, [[2.1, 0.8, -6], [3.4, 0.8, -6]], 0.12); tambor(p, 6.2, Y, -2.2, 'oxido', 0.32, 0.95); tambor(p, 6.2, Y, -1.4, 'grua', 0.32, 0.95); bolardo(p, 6.5, 4, Y + 0.1, 1.1); bolardo(p, 4.1, 6.5, Y + 0.1, 1.1); bolardo(p, -6.6, 4, Y + 0.1, 1.1);
  },

  /** Boya de amarre plantada en tierra: tambor con dos aros de goma y la ametralladora arriba, detrás del antepecho. */
  nido(p, { arma }) {
    const Y = 0.35; ponton(p, cortado(-2.7, -2.7, 2.7, 2.7, 1.1), Y, { vereda: 0.45, hondo: 1.6 }); p.pone('hormigon', { tono: 1.02 }).torno([[2.15, Y], [2.05, 0.75]], 14); p.pone('placa').torno([[1.75, 0.7], [1.75, 2.75]], 14); p.pone('goma', { tono: 1.2 }); for (const y of [1, 1.95]) p.torno([[1.74, y], [2, y + 0.1], [2, y + 0.42], [1.74, y + 0.52]], 14, { suave: 30 }); p.pone('cubierta').torno([[1.95, 2.72], [0, 2.72]], 14); p.pone('placa', { tono: 1.15 }).torno([[1.75, 2.45], [2.12, 2.8], [2.12, 3.3]], 14, { suave: 20 }); p.pone('bando').torno([[2.12, 3.28], [2.18, 3.3], [2.18, 3.44], [1.88, 3.44], [1.88, 3.25]], 14, { suave: 0 }); p.pone('placa', { tono: 0.85 }).torno([[1.9, 3.35], [1.9, 2.7]], 14);
    p.fino(() => { p.pone('bronce'); for (const s of [-0.25, 0.25]) p.barra([s, Y, 2.12], [s, 2.8, 2.18], 0.045, 3, { puntas: false }); for (let y = 0.7; y < 2.8; y += 0.4) p.barra([-0.25, y, 2.14], [0.25, y, 2.14], 0.035, 3, { puntas: false }); }); for (const [x, z] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]]) bolardo(p, x, z, Y + 0.08, 0.85); arma('mg', [0, 2.72, 0], 1.75);
  },

  /** Barcaza de batería: pontón bajo con medios contenedores lastrados de parapeto y la pieza al medio. */
  canon(p, { arma }) {
    const Y = 0.5; ponton(p, cortado(-2.85, -2.85, 2.85, 2.85, 0.95), Y, { hondo: 1.8, goma: [[-1.2, 2.85, 0], [1.2, 2.85, 0], [2.85, 0, PI / 2], [-2.85, 0, -PI / 2]] });
    for (const [c, x, z, g, l] of [['petroleo', 0, 2.24, 0, 3.4], ['crema', -2.24, -0.1, PI / 2, 3.4], ['oxido', 2.24, -0.1, PI / 2, 3.4]]) { conten(p, c, x, Y, z, { gy: g, l, h: 1.05, a: 0.8, tono: 1.05 }); p.en(lugar(x, Y + 1.05, z, { gy: g }), (o) => { o.pone('hormigon').caja(-l / 2 + 0.12, 0, -0.28, l / 2 - 0.12, 0.09, 0.28, { sin: 'y-' }); }); }
    p.pone('bando'); for (const s of [-1, 1]) p.en(lugar(s * 2, Y, 1.98, { gy: s * PI / 4 }), (o) => o.caja(-0.42, 0, -0.16, 0.42, 1.2, 0.16)); p.pone('bronce').en(lugar(0, Y, 0), (o) => o.torno([[1.5, 0], [1.42, 0.12], [1.1, 0.13]], 14, { suave: 20 })); for (const s of [-1, 1]) { bolardo(p, s * 1.6, -2.45, Y + 0.08, 0.85); tambor(p, s * 0.9, Y, -2.3, 'grua', 0.2, 0.6); } arma('obus', [0, Y + 0.1, 0], 1.22);
  },
};

/** Radio de la rueda del Carguero, y a qué altura va la plataforma. */
const RUEDA = 0.58, CAMA = 1.16;
/** Lo que lleva encima: un contenedor de cuatro metros largos, cruzado a lo largo del camión, con la puerta del color de la facción para atrás. Uno por recurso, así desde arriba se ve qué trae. Va en el mismo lugar que el Carguero. */
const lleva = (capa, tono) => (p) => { conten(p, capa, 0, CAMA + 0.03, -1.22, { gy: PI / 2, l: 4.15, h: 1.95, a: 2.3, cara: 1, tono }); p.pone('grua'); for (const z of [-2.35, -0.1]) p.caja(-1.21, CAMA, z - 0.07, 1.21, CAMA + 2.06, z + 0.07, { sin: 'y-z-z+' }); };
/** Lo que sale sólo con sus reglas: el Carguero, pintado con las pinturas de los edificios, y su carga. La trompa, a +z. */
export const PROPIOS = {
  /** El Carguero: camión de puerto de seis ruedas, abierto y sin arma. Cabina baja y ancha adelante, y atrás la plataforma pelada, con el filo naranja. Las ruedas giran con los metros que anda. */
  car(p) {
    p.pone('placa', { tono: 0.62 }).caja(-0.62, 0.58, -3.3, 0.62, 0.98, 3.0, { sin: '' });
    // plataforma: chapa, filo naranja todo alrededor y la cola con el color de la facción
    p.pone('cubierta', { tono: 1.1 }).caja(-1.22, 0.98, -3.42, 1.22, CAMA, 1.0, { sin: '' }); p.pone('grua'); for (const s of [-1, 1]) p.caja(s * 1.25 - 0.08, 0.9, -3.42, s * 1.25 + 0.08, CAMA + 0.1, 1.0, { sin: '' }); p.caja(-1.33, 0.9, 0.98, 1.33, 2.2, 1.14, { sin: 'y-' }); p.pone('bando').caja(-1.33, 0.82, -3.56, 1.33, 1.2, -3.4, { sin: '' });
    p.fino(() => { p.pone('foco', { tono: 0.8 }); for (const s of [-1, 1]) p.caja(s * 1.05 - 0.16, 0.92, -3.62, s * 1.05 + 0.16, 1.08, -3.54, { sin: 'z+' }); });
    // cabina: trompa corta, vidrios corridos, techo con el color y la baliza
    p.pone('placa', { tono: 1.15 }).tronco([[-1.2, 1.2], [1.2, 1.2], [1.2, 3.25], [0.95, 3.5], [-0.95, 3.5], [-1.2, 3.25]], [[0.62, 0], [1.5, 0]], { sin: 'y-y+' }); p.pone('crema', { tono: 1.05 }).tronco([[-1.2, 1.2], [1.2, 1.2], [1.2, 3.25], [0.95, 3.5], [-0.95, 3.5], [-1.2, 3.25]], [[1.5, 0], [1.62, 0.02]], { sin: 'y-' });
    p.pone('puente').tronco([[-1.1, 1.24], [1.1, 1.24], [1.1, 2.7], [-1.1, 2.7]], [[1.6, 0], [2.36, 0.1]], { sin: 'y-y+' }); p.pone('bando', { tono: 1.1 }).tronco([[-1.16, 1.16], [1.16, 1.16], [1.16, 2.78], [-1.16, 2.78]], [[2.34, 0], [2.5, 0], [2.58, 0.12]], { sin: '' });
    p.pone('grua').caja(-1.24, 0.5, 3.42, 1.24, 0.86, 3.64, { sin: '' }); p.pone('foco'); for (const s of [-1, 1]) p.caja(s * 0.8 - 0.2, 1.0, 3.42, s * 0.8 + 0.2, 1.2, 3.54, { sin: 'z-' }); baliza(p, 0.7, 2.58, 1.6, 0.17); p.pone('goma').barra([-0.95, 1.6, 1.12], [-0.95, 3.0, 1.12], 0.1, 6);
    // guardabarros y ruedas: goma, llanta petróleo y el centro de bronce
    p.pone('placa', { tono: 0.8 }); for (const s of [-1, 1]) p.caja(s > 0 ? 0.86 : -1.3, 1.14, 1.75, s > 0 ? 1.3 : -0.86, 1.24, 3.2, { sin: 'y-' });
    for (const z of [2.45, -1.55, -2.75]) for (const s of [-1, 1]) { const x = s * 0.98; p.parte('trabaja', [x, RUEDA, z], (o) => o.en(lugar(x, RUEDA, z, { gz: (-s * PI) / 2 }), (q) => { q.pone('goma', { tono: 1.25 }).torno([[RUEDA - 0.06, -0.26], [RUEDA, -0.18], [RUEDA, 0.2], [RUEDA - 0.14, 0.27]], 10, { suave: 40 }); q.pone('placa', { tono: 1.15 }).torno([[RUEDA - 0.14, 0.26], [0.16, 0.14]], 10, { suave: 0 }); q.pone('bronce').torno([[0.17, 0.14], [0.13, 0.27], [0, 0.27]], 5); q.pone('crema'); for (let k = 0; k < 2; k++) q.en(lugar(0, 0, 0, { gy: (k * PI) / 2 }), (r) => r.caja(-0.42, 0.2, -0.05, 0.42, 0.25, 0.05, { sin: 'y-x-x+' })); }), { eje: 0, v: 1 / RUEDA }); }
  },
  cargac: lleva('crema', 1.12), cargah: lleva('oxido', 1.05), cargal: lleva('petroleo', 1.2),
};
/** La foto del Carguero, de tres cuartos y desde arriba. */
export const FOTO = { car: { giro: 0.75, alza: 0.42 } };

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): dos contenedores apilados y el fanal de bronce. Medidas a ojo. */
export const REMATE = (o) => { o.pone('petroleo').caja(-1.3, 0, -1.3, 1.3, 2.6, 1.3); o.en(lugar(0, 2.6, 0, { gy: 0.22 }), (q) => { q.pone('crema').caja(-1.3, 0, -1.3, 1.3, 2.6, 1.3); q.pone('puerta').cartel([-1.2, 0.1, 1.32], [1.2, 0.1, 1.32], [1.2, 2.5, 1.32], [-1.2, 2.5, 1.32]); }); o.pone('bronce').en(lugar(0, 5.2, 0), (q) => q.torno([[0.5, 0], [0.5, 0.25], [0.3, 0.3], [0.3, 0.85], [0.55, 0.95], [0, 1.3]], 7)); o.pone('puerta').cartel([-1.2, 0.1, 1.32], [1.2, 0.1, 1.32], [1.2, 2.5, 1.32], [-1.2, 2.5, 1.32]); };
