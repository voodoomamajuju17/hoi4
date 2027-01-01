/**
 * Edificios de la Unión. Un gráfico de barras que subió: tres cuerpos pegados que crecen hacia la derecha, techos de vidrio azul a un agua, todos para el mismo lado, y un cartel vertical encendido adelante a la izquierda.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs FCU --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs FCU,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs FCU                                  todo, a public/edificios. Los que falten van con los de otra facción
 */
import { baliza, cajon, cano, escalera, lugar, mastil, parapeto, poli, tambor, techo, ventilador } from './muebles.mjs';
import { aviso, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, PI } = Math;

// BLANCO, panel cerámico; MARINO, zócalo cebrado, marcos; VIDRIO, techos; ORO, herrajes, en puntitos; LUZ, carteles
const BLANCO = hex(0xeef1f6), GRIS = hex(0xb9c2d2), MARINO = hex(0x1c2f70), NOCHE = hex(0x111d47), VIDRIO = hex(0x16244a), ORO = hex(0xd9b24a), LUZ = hex(0xa9ecff), TIBIA = hex(0xffe3a8);

/** Un número de siete barras: 1 adentro del trazo. u y v de 0 a 1, v para arriba. Los precios de los carteles son inventados. */
const cifra = (d, u, v, w = 0.2) => { if (u < 0 || u > 1 || v < 0 || v > 1) return 0; const M = [[1, 1, 1, 0, 1, 1, 1], [0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 1], [1, 0, 1, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 1], [1, 1, 0, 1, 1, 1, 1], [1, 0, 1, 0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]][d], a = w * 1.35; return (M[0] && v > 1 - w) || (M[3] && abs(v - 0.5) < w / 2) || (M[6] && v < w) || (M[1] && u < a && v > 0.5) || (M[2] && u > 1 - a && v > 0.5) || (M[4] && u < a && v < 0.5) || (M[5] && u > 1 - a && v < 0.5) ? 1 : 0; };
/** Las cinco barras que suben, en un cuadro de 0 a 1: la marca de la casa. Devuelve cuál es (1 a 5), o 0. */
export const suben = (u, v) => { if (u < 0 || u >= 1 || v < 0) return 0; const i = floor(u * 5), f = u * 5 - i; return f > 0.14 && f < 0.86 && v < [0.34, 0.52, 0.44, 0.74, 1][i] ? i + 1 : 0; };
const ceramica = (x, y, px, py, s) => { const g = grilla(x, y, px, py), n = nubes(x, y, 6, 6, s), t = dado(g.i, g.j, s), j = linea(g.d, 0.025); return { g, c: por(mezcla(BLANCO, GRIS, n * 0.3 + t * 0.22), (1 - j * 0.55) * 0.97), h: suave(0, 0.05, g.d) * 0.035 }; };

/**
 * Pinturas: nombre: [metros que mide, (x, y) => ({ c: color, h: relieve en metros, r: aspereza, b: 1 donde va el color de la facción, e: luz propia })]. Hasta 14, más las dos de las armas; entre todos los edificios.
 * Los metros tienen que ser múltiplo de lo que se repita adentro, así empalma. Las de COMUN (obra, tierra, trigo, hojas, tablon, cano, bolsa, algas, bando…) ya están: se usan por su nombre, sin ponerlas acá.
 */
export const PINTURAS = {
  panel: [4, (x, y) => { const k = ceramica(x, y, 2, 1, 3); return { c: k.c, h: k.h, r: 0.32 }; }],
  // vidrio de techo: paños de metro y medio por tres con marco blanco, claros como un ventanal, y el cielo cruzándolos en diagonal: eso es lo que los separa de un panel solar
  vidrio: [6, (x, y) => { const g = grilla(x, y, 1.5, 3), m = g.d < 0.06, d = mod((x + y) / 6, 1), r = suave(0.08, 0.12, d) * suave(0.36, 0.32, d) + 0.7 * suave(0.42, 0.45, d) * suave(0.53, 0.5, d), n = nubes(x, y, 4, 4, 7), t = dado(g.i, g.j, 21); return m ? { c: BLANCO, h: 0.07, r: 0.4 } : { c: mezcla(mezcla(hex(0x1d4a86), hex(0x3f8ac4), n * 0.6 + t * 0.4), hex(0xbfe6f6), r * 0.62), h: 0, r: 0.12 }; }],
  // fachada: pisos de metro y medio, tira de vidrio corrida y oficinas prendidas de a ratos
  oficina: [6, (x, y) => { const j = floor(y / 1.5), v = mod(y, 1.5), vid = v > 0.42 && v < 1.28, g = grilla(x, y, 1.5, 1.5), pal = min(g.u, 1 - g.u) * 1.5 < 0.05, t = dado(g.i, mod(j, 4), 17), p = t > 0.62, n = nubes(x, y, 6, 6, 4), k = ceramica(x, y, 3, 1.5, 9); return vid ? { c: pal ? BLANCO : p ? mezcla(TIBIA, LUZ, dado(g.i, j, 5) > 0.6 ? 1 : 0) : mezcla(VIDRIO, hex(0x3565b4), n * 0.7), h: pal ? 0.05 : -0.05, r: pal ? 0.4 : 0.15, e: p && !pal ? 0.6 : 0 } : { c: por(k.c, v < 0.42 ? 1 : 0.95), h: 0.06, r: 0.35 }; }],
  // el cebrado de sus vehículos
  zocalo: [2, (x, y) => { const a = aviso(x, y, 1), n = nubes(x, y, 7, 7, 5); return { c: mezcla(por(BLANCO, 0.9 + n * 0.08), por(MARINO, 0.85 + n * 0.4), a), h: 0, r: 0.4 }; }],
  // justo: cartel vertical. Arriba los números, abajo las barras; el filo, del color de la facción
  cartel: [1, (x, y) => { const m = min(x, 1 - x), f = m < 0.09 || y > 0.985 || y < 0.012; if (f) return { c: [0.95, 0.95, 0.95], h: 0.02, r: 0.4, b: 1, e: 0.55 }; const b = suben((x - 0.15) / 0.7, (y - 0.05) / 0.42), q = (d, x0, y0, w, h) => cifra(d, (x - x0) / w, (y - y0) / h), z = q(7, 0.2, 0.76, 0.26, 0.17) || q(3, 0.55, 0.76, 0.26, 0.17) || q(9, 0.55, 0.55, 0.26, 0.14), fl = y > 0.55 && y < 0.69 && abs(x - 0.31) < (0.69 - y) * 0.95 && y > 0.57; return b ? { c: b === 5 ? hex(0xffd36a) : LUZ, h: 0, r: 0.3, e: 0.8 } : z ? { c: hex(0xf6fbff), h: 0, r: 0.3, e: 0.8 } : fl ? { c: hex(0xffd36a), h: 0, r: 0.3, e: 0.8 } : { c: por(NOCHE, 0.8 + 0.3 * abs(sin(y * 160))), h: 0, r: 0.3, e: 0 }; }],
  // cinta de cotizaciones: una tira por metro de alto
  cinta: [3, (x, y) => { const j = floor(y), v = (y - j - 0.2) / 0.6, D = [4, 7, 2, -1, 9, 1, 3, -2, 8, 0], i = floor(x / 0.3), u = (x / 0.3 - i - 0.14) / 0.72, d = D[mod(i + j * 3, 10)], on = d === -1 ? v > 0 && v < 1 && abs(u - 0.5) < (1 - v) * 0.62 : d === -2 ? v > 0 && v < 1 && abs(u - 0.5) < v * 0.62 : cifra(d, u, v, 0.22), bo = y - j < 0.07 || y - j > 0.93; return bo ? { c: BLANCO, h: 0.03, r: 0.4 } : on ? { c: d === -1 ? hex(0xffd36a) : d === -2 ? hex(0xff8f7a) : LUZ, h: 0, r: 0.3, e: 0.85 } : { c: NOCHE, h: 0, r: 0.3 }; }],
  losa: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 9, 9, 7), t = dado(g.i, g.j, 4); return { c: por(mezcla(hex(0xaab3c1), hex(0xcdd4de), n * 0.5 + t * 0.45), 1 - linea(g.d, 0.03) * 0.45), h: suave(0, 0.05, g.d) * 0.02, r: 0.45 }; }],
  // cochera: rayas cada tres metros y una flecha por lugar, azul de playa de estacionamiento
  cochera: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 9, 9, 7), d = min(x, 3 - x), X = abs(x - 1.5), l = d < 0.11 || (X < 0.13 && y > 0.7 && y < 1.6) || (y >= 1.5 && y < 2.3 && X < (2.3 - y) * 0.62), c = por(mezcla(hex(0xaab3c1), hex(0xcdd4de), n * 0.6 + 0.2), 1 - linea(g.d, 0.03) * 0.3); return { c: l ? mezcla(hex(0x2f5fe0), c, suave(0.62, 0.8, n) * 0.7) : c, h: 0, r: 0.5 }; }],
  marino: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 7, 7, 6), q = 1 - suave(0.025, 0.045, hypot(min(g.u, 1 - g.u) - 0.1, min(g.v, 1 - g.v) - 0.1)); return { c: por(mezcla(mezcla(MARINO, hex(0x3450a6), n * 0.6), BLANCO, q * 0.35), 1 - linea(g.d, 0.025) * 0.5), h: suave(0, 0.04, g.d) * 0.03 + q * 0.02, r: 0.4 }; }],
  metal: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 8, 8, 6), rej = g.d > 0.13 && mod(g.i + g.j, 2) === 0, o = rej ? 0.5 + 0.5 * cos((y / 0.125) * 2 * PI) : 1; return { c: mezcla(por(hex(0x8e98aa), 0.75 + n * 0.4), hex(0x1a2030), rej ? 0.8 - o * 0.75 : linea(g.d, 0.02) * 0.6), h: o * 0.05 + suave(0, 0.03, g.d) * 0.03, r: 0.4 }; }],
  // justo: cortina blanca con flechas para arriba, marco marino y luz en el dintel
  porton: [1, (x, y) => { const m = min(min(x, 1 - x), 1 - y), k = mod(y, 0.1) / 0.1; if (m < 0.075) return y > 0.93 && x > 0.12 && x < 0.88 ? { c: LUZ, h: 0, r: 0.3, e: 0.8 } : { c: MARINO, h: 0.04, r: 0.4 }; const f = mod(y - abs(x - 0.5) * -0.8, 0.3) < 0.1 && abs(x - 0.5) < 0.24; return { c: por(f ? hex(0x3f62d8) : BLANCO, k < 0.12 ? 0.6 : 0.95), h: suave(0, 0.2, k) * 0.012, r: 0.4 }; }],
  oro: [1, (x, y) => { const n = nubes(x, y, 5, 5, 3); return { c: mezcla(hex(0xa37a24), hex(0xf0cd6c), 0.25 + n * 0.75), h: 0, r: 0.3 }; }],
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), f = suben((x - 0.2) / 0.6, (y - 0.26) / 0.54) || y < 0.1 || (y > 0.145 && y < 0.175); return { c: f ? por(BLANCO, pl) : [pl * 0.9, pl * 0.9, pl * 0.9], h: 0, r: 0.9, b: f ? 0 : 1 }; }],
  // justo, en disco: el plato de la Pista y las tapas redondas
  marca: [1, (x, y) => { const r = hypot(x - 0.5, y - 0.5) * 2, n = nubes(x, y, 9, 9, 5), a = r > 0.86 && r < 0.985, b = r < 0.7 && suben((x - 0.24) / 0.52, (y - 0.26) / 0.5), c = 0.86 + n * 0.16; return a ? { c: [c, c, c], h: 0, r: 0.5, b: 1 } : b ? { c: por(BLANCO, c), h: 0, r: 0.5 } : r < 0.8 ? { c: por(MARINO, 0.8 + n * 0.5), h: 0, r: 0.5 } : { c: por(BLANCO, c * 0.95), h: 0, r: 0.5 }; }],
};

const media = (L) => { let n = [0, 0, 0]; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; n = [n[0] + p[1] * q[2] - p[2] * q[1], n[1] + p[2] * q[0] - p[0] * q[2], n[2] + p[0] * q[1] - p[1] * q[0]]; }); return n; };
/** Una cara plana que mira para donde se le dice, vengan los puntos en el orden que vengan. */
const cara = (p, L, a) => { const n = media(L); return p.tapa(n[0] * a[0] + n[1] * a[1] + n[2] * a[2] < 0 ? [...L].reverse() : L); };
/** Paño de piso, apenas por encima de la losa. */
const pano = (p, capa, x0, z0, x1, z1, y) => cara(p.pone(capa), [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0]);
/** Una barra del gráfico: cuerpo con la fachada puesta y techo de vidrio que cae a la izquierda, de `yr` a `yl`. El filo del techo es del color de la facción. `sin`: paredes que no se ven. */
function barra(p, x0, x1, z0, z1, yl, yr, { muro = 'oficina', techo = 'vidrio', y0 = 0.2, filo = 'bando', lado = 'panel', an = 0.24, sin = '' } = {}) {
  p.pone(muro); const P = (x, y, z) => [x, y, z]; if (!sin.includes('z+')) cara(p, [P(x0, y0, z1), P(x1, y0, z1), P(x1, yr, z1), P(x0, yl, z1)], [0, 0, 1]); if (!sin.includes('z-')) cara(p, [P(x0, y0, z0), P(x1, y0, z0), P(x1, yr, z0), P(x0, yl, z0)], [0, 0, -1]);
  if (!sin.includes('x-')) cara(p, [P(x0, y0, z0), P(x0, y0, z1), P(x0, yl, z1), P(x0, yl, z0)], [-1, 0, 0]); if (!sin.includes('x+')) cara(p, [P(x1, y0, z0), P(x1, y0, z1), P(x1, yr, z1), P(x1, yr, z0)], [1, 0, 0]);
  p.pone(techo); cara(p, [P(x0, yl, z0), P(x1, yr, z0), P(x1, yr, z1), P(x0, yl, z1)], [0, 1, 0]);
  const o = 0.12, k = (yr - yl) / (x1 - x0), Y = (x) => yl + (x - x0) * k; p.pone(filo); for (const [a, b] of [[z1 + o - an, z1 + o], [z0 - o, z0 - o + an]]) p.perfil([[x0 - o, Y(x0 - o) - 0.16], [x1 + o, Y(x1 + o) - 0.16], [x1 + o, Y(x1 + o) + 0.2], [x0 - o, Y(x0 - o) + 0.2]], a, b, { cerrado: true, suave: 0 });
  p.pone(lado).caja(x0 - o, yl - 0.18, z0 - o + an, x0 - o + an, yl + 0.2, z1 + o - an, { sin: 'y-z-z+' }); p.caja(x1 + o - an, yr - 0.14, z0 - o + an, x1 + o, yr + 0.22, z1 + o - an, { sin: 'y-z-z+' });
}
/** El cartel de la esquina: cuatro caras encendidas, base marina y tapa del color de la facción. */
function cartelon(p, x, z, l, y0, y1) {
  const h = l / 2; p.pone('marino').caja(x - h - 0.12, y0, z - h - 0.12, x + h + 0.12, y0 + 0.55, z + h + 0.12); p.pone('cartel'); for (let k = 0; k < 4; k++) p.en(lugar(x, 0, z, { gy: (k * PI) / 2 }), (o) => o.cartel([-h, y0 + 0.55, h], [h, y0 + 0.55, h], [h, y1, h], [-h, y1, h])); p.pone('bando').caja(x - h - 0.08, y1, z - h - 0.08, x + h + 0.08, y1 + 0.22, z + h + 0.08);
}
/** Disco plano con la marca entera. */
function disco(p, x, y, z, r, n = 20) { p.pone('marca'); const c = p.v([x, y, z], [0.5, 0.5]), L = Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return p.v([x + sin(a) * r, y, z + cos(a) * r], [0.5 + sin(a) * 0.5, 0.5 + cos(a) * 0.5]); }); for (let i = 0; i < n; i++) p.t(c, L[i], L[(i + 1) % n], 0); }
/** Número de barras en relieve, de `h` de alto, mirando a +z. */
function numero(p, d, x, y, z, h) { const w = h * 0.55, g = h * 0.17, B = [[0, h - g, w, h], [0, h / 2, g, h], [w - g, h / 2, w, h], [0, h / 2 - g / 2, w, h / 2 + g / 2], [0, 0, g, h / 2], [w - g, 0, w, h / 2], [0, 0, w, g]], M = { 4: [1, 2, 3, 5], 7: [0, 2, 5], 1: [2, 5] }[d]; p.pone('bando'); for (const i of M) { const [a, b, c, e] = B[i]; p.caja(x + a, y + b, z, x + c, y + e, z + 0.12, { sin: 'z-' }); } }
/** Cantero blanco con cerco recortado. */
const cerco = (p, x0, z0, x1, z1, y, h = 0.75) => p.fino(() => { p.pone('panel').caja(x0, y, z0, x1, y + 0.32, z1); p.pone('hojas', { tono: 1.15 }).caja(x0 + 0.1, y + 0.3, z0 + 0.1, x1 - 0.1, y + h, z1 - 0.1, { bisel: 0.1 }); });
/** Barral cebrado, en lugar de bolsas. */
const vallas = (p, L, y) => parapeto(p, L, y, 0.85, 0.42, { cerrado: false, capa: 'zocalo', arriba: 'bando', mete: 0.06 });
/** Tornillos de oro en fila: los únicos adornos. */
const pernos = (p, L, r = 0.13, h = 0.55) => p.fino(() => { p.pone('oro'); for (const [x, y, z] of L) p.en(lugar(x, y, z), (o) => o.torno([[r, 0], [r, h], [0, h + r]], 6)); });

/** Planos: nombre(p) { … }, con p una Casa (casa.mjs) y las medidas en metros. */
export const PLANOS = {
  /** La torre de la Junta: tres barras de seis, nueve y doce metros, la torreta en la última y una cinta de cotizaciones que les da la vuelta. */
  centro(p) {
    p.pone('losa').losa(17.5, 17.5, 0.35, { n: 9, borde: 'panel' }); p.pone('zocalo').caja(-7.75, 0.3, -7.35, 7.75, 1.3, 4.0, { sin: 'y-y+' }); pano(p, 'losa', -7.75, -7.35, 7.75, 4.0, 1.3);
    barra(p, -7.4, -2.7, -3.4, 3.7, 4.9, 6.1, { y0: 1.2 }); barra(p, -2.7, 2.3, -5.4, 3.0, 7.9, 9.1, { y0: 1.2 }); barra(p, 2.3, 7.3, -7.0, 2.3, 10.4, 11.5, { y0: 1.2 });
    // cotizaciones
    p.pone('cinta'); p.caja(-2.84, 6, -5.54, 2.3, 7, 3.14, { sin: 'x+y-y+' }); p.caja(2.16, 6, -7.14, 7.44, 7, 2.44, { sin: 'y-y+' }); p.pone('panel'); pano(p, 'panel', -2.84, -5.54, 2.3, 3.14, 7); pano(p, 'panel', 2.16, -7.14, 7.44, 2.44, 7);
    // torreta, plantada en un tambor que atraviesa el vidrio
    const X = 4.8, Z = -2.4; p.en(lugar(X, 0, Z), (o) => { o.pone('marino').torno([[2.05, 10], [2.05, 11.55], [1.9, 11.7]], 14, { suave: 20 }); o.pone('metal').torno([[1.9, 11.7], [0, 11.7]], 14); });
    p.parte('torre', [X, 11.7, Z], () => p.en(lugar(X, 0, Z), (o) => { o.pone('marino').torno([[1.35, 11.7], [1.35, 11.9]], 10); o.pone('panel').tronco([[-0.9, -1.7], [0.9, -1.7], [1.45, -0.6], [1.0, 1.35], [-1.0, 1.35], [-1.45, -0.6]], [[11.88, 0.12], [12.3, 0], [12.95, 0.5]]); o.pone('bando').caja(-0.5, 12.93, -1.1, 0.5, 13.03, 0.8); o.pone('oro'); for (const s of [-1, 1]) o.barra([s * 0.75, 12.8, -1.1], [s * 0.95, 13.75, -1.45], 0.09, 4, { r1: 0.02 }); }));
    p.parte('canon', [X, 11.7, Z], () => p.en(lugar(X, 0, Z), (o) => { for (const s of [-0.42, 0.42]) { o.pone('marino').barra([s, 12.42, 1], [s, 12.72, 4.1], 0.16, 7); o.pone('oro'); for (const k of [0.3, 0.45, 0.6]) o.barra([s, 12.42 + 0.3 * k, 1 + 3.1 * k], [s, 12.42 + 0.3 * k + 0.02, 1.22 + 3.1 * k], 0.25, 7); o.pone('panel').barra([s, 12.66, 3.55], [s, 12.73, 4.25], 0.23, 6); } })); p.boca(0, 12.75, 4.3);
    // ascensor de la Junta: sube y baja mientras hay gente en la cola
    p.pone('marino').caja(5.0, 1.2, 2.3, 6.8, 10.6, 2.52, { sin: 'y-z-' }); p.parte('vaiven', [5.9, 5.8, 3], () => { p.pone('oro').caja(5.1, 5.0, 2.5, 6.7, 5.2, 3.6, { sin: '' }); p.caja(5.1, 6.7, 2.5, 6.7, 6.9, 3.6, { sin: '' }); p.pone('oficina').caja(5.2, 5.2, 2.5, 6.6, 6.7, 3.5, { sin: 'y-y+z-' }); }, { eje: 1, v: 3 });
    // portal: marquesina que cae para el mismo lado que todo
    p.pone('porton').cartel([-1.9, 0.4, 4.06], [1.5, 0.4, 4.06], [1.5, 4.2, 4.06], [-1.9, 4.2, 4.06]); p.pone('panel').caja(-2.4, 0.3, 2.9, 2.0, 4.5, 4.0, { sin: 'y-z-' }); p.pone('bando').perfil([[-2.9, 4.25], [2.5, 4.95], [2.5, 5.25], [-2.9, 4.55]], 3.0, 6.9, { cerrado: true, suave: 0 }); p.pone('marino'); for (const [x, y] of [[-2.5, 4.4], [2.1, 4.95]]) p.caja(x - 0.18, 0.3, 6.2, x + 0.18, y, 6.56); p.pone('panel'); escalera(p, -2.3, 1.9, 6.2, 0.7, 2, 0.4); p.caja(-2.3, 0.3, 4.0, 1.9, 0.7, 6.2);
    cartelon(p, -7.35, 6.6, 1.7, 0.35, 8.4); pano(p, 'cochera', -6.0, 5.2, -3.0, 8.2, 0.37); pano(p, 'cochera', 3.0, 5.2, 8.4, 8.2, 0.37); cerco(p, 3.0, 4.3, 7.6, 5.0, 0.35); cerco(p, -5.8, 4.3, -3.0, 5.0, 0.35); pernos(p, [[-3.3, 0.35, 7.3], [-3.3, 0.35, 8.2], [2.8, 0.35, 7.3], [2.8, 0.35, 8.2]], 0.16, 0.7);
    p.fino(() => { p.pone('metal').caja(-6.6, 1.3, -6.4, -3.4, 2.7, -4.2); p.caja(-1.9, 1.3, -6.9, 1.4, 2.4, -5.8); }); ventilador(p, -5.0, 2.7, -5.3, 0.75, { aro: 'panel' }); mastil(p, 6.8, 11.3, -6.5, 3.7, { ancho: 2.7, caida: 1.7, tela: 'estandarte', palo: 'panel', punta: 'oro', r: 0.1 }); baliza(p, -2.5, 4.62, 6.6, 0.2); baliza(p, 2.1, 5.2, 6.6, 0.2); baliza(p, 7.2, 11.7, 2.1, 0.2);
  },

  /** Dos módulos de alquiler en escuadra, con el número bien grande, y la caja de la escalera, que es la barra más alta. */
  vivienda(p) {
    p.pone('losa').losa(8.5, 8.5, 0.2, { n: 5, borde: 'panel' }); barra(p, -3.8, -0.7, -0.6, 3.5, 2.9, 3.7); barra(p, -3.0, 1.6, -3.8, -0.6, 4.6, 5.6); barra(p, 1.6, 3.7, -3.6, -1.0, 6.2, 6.8, { muro: 'panel' });
    p.pone('panel'); cara(p, [[-3.4, 0.5, 3.53], [-1.7, 0.5, 3.53], [-1.7, 2.7, 3.53], [-3.4, 2.7, 3.53]], [0, 0, 1]); numero(p, 4, -3.05, 0.7, 3.54, 1.8); p.pone('panel'); cara(p, [[-0.4, 2.4, -0.57], [1.3, 2.4, -0.57], [1.3, 5.0, -0.57], [-0.4, 5.0, -0.57]], [0, 0, 1]); numero(p, 7, -0.1, 2.7, -0.56, 2);
    p.pone('porton').cartel([-0.2, 0.2, -0.54], [1.1, 0.2, -0.54], [1.1, 2.2, -0.54], [-0.2, 2.2, -0.54]); p.pone('porton').en(lugar(-0.68, 0, 1.7, { gy: PI / 2 }), (o) => o.cartel([-0.7, 0.2, 0.02], [0.7, 0.2, 0.02], [0.7, 2.2, 0.02], [-0.7, 2.2, 0.02])); p.pone('marino').caja(-0.5, 2.25, -0.6, 1.4, 2.42, 0.5, { sin: '' });
    // escalera de servicio en zigzag, y el patiecito con su lugar para un auto que no viene con el alquiler
    p.fino(() => { p.pone('marino'); for (let k = 0; k < 3; k++) { const y = 0.3 + k * 1.7, a = k & 1 ? 3.4 : 1.9, b = k & 1 ? 1.9 : 3.4; p.barra([a, y, -0.7], [b, y + 1.7, -0.7], 0.12, 4); p.caja(b - 0.35, y + 1.62, -1.0, b + 0.35, y + 1.74, -0.45, { sin: '' }); } }); pano(p, 'cochera', 0.2, 0.9, 3.2, 3.9, 0.22); cerco(p, -0.4, 3.4, 0.1, 4.0, 0.2, 0.9); cerco(p, 3.3, 0.6, 3.9, 3.9, 0.2, 0.9); cajon(p, 2.6, 0.2, 0.3, 0.7, 0.2, 'panel'); cajon(p, 1.9, 0.2, 0.1, 0.5, 0.5, 'marino'); cartelon(p, -3.75, -3.7, 0.6, 0.2, 3.6);
  },

  /** Tres bandejas blancas que suben en escalera, con sus surcos, y un arco de riego con brazos que giran. */
  huerta(p) {
    p.pone('losa').losa(11.7, 11.7, 0.1, { n: 5, hondo: 0.8, bisel: 0.2, borde: 'panel' });
    for (let i = 0; i < 3; i++) { const x0 = -5.55 + i * 3.72, x1 = x0 + 3.6, h = 0.45 + i * 0.42; p.pone('panel').caja(x0, 0.05, -5.0, x1, h, 5.2); p.pone('bando').caja(x0 - 0.03, h - 0.02, 5.02, x1 + 0.03, h + 0.12, 5.26); for (let j = 0; j < 6; j++) { const z = -4.35 + j * 1.68, k = (j + i) % 3; p.pone('tierra').caja(x0 + 0.18, h, z - 0.72, x1 - 0.18, h + 0.1, z + 0.72); p.pone(k ? 'hojas' : 'trigo', { tono: k ? 1.12 : 1 }).tronco([[x0 + 0.3, z - 0.56], [x1 - 0.3, z - 0.56], [x1 - 0.3, z + 0.56], [x0 + 0.3, z + 0.56]], [[h + 0.08, 0], [h + (k ? 0.5 : 0.75), 0.24]]); } }
    // arco: sube como todo, de izquierda a derecha
    p.pone('marino'); for (const [x, y] of [[-5.62, 3.0], [5.68, 4.3]]) { p.barra([x, 0.05, -1.4], [x, y, 0], 0.13, 5, { puntas: false }); p.barra([x, 0.05, 1.4], [x, y, 0], 0.13, 5, { puntas: false }); } p.pone('panel').barra([-5.75, 3.0, 0], [5.8, 4.3, 0], 0.2, 6); p.pone('metal').barra([0, 3.6, 0], [0, 2.6, 0], 0.12, 5);
    p.parte('gira', [0, 2.6, 0], () => { p.pone('panel'); p.barra([-3.4, 2.6, 0], [3.4, 2.6, 0], 0.09, 5); p.barra([0, 2.6, -3.4], [0, 2.6, 3.4], 0.09, 5); p.pone('bando'); for (const [x, z] of [[-3.4, 0], [3.4, 0], [0, -3.4], [0, 3.4]]) p.en(lugar(x, 2.42, z), (o) => o.torno([[0.22, 0], [0.12, 0.3], [0, 0.34]], 6)); }, { eje: 1, v: 0.7 });
    p.pone('marino').caja(2.2, 0.05, -5.75, 5.5, 2.1, -5.05, { bisel: 0.1 }); p.pone('cinta').cartel([2.4, 1.02, -5.03], [5.3, 1.02, -5.03], [5.3, 1.9, -5.03], [2.4, 1.9, -5.03]); for (const [x, z] of [[-5.6, 5.6], [5.6, 5.6], [-5.6, -5.6]]) mastil(p, x, 0, z, 2.6, { ancho: 0.95, caida: 0.6, tela: 'bando', palo: 'panel', r: 0.05 });
  },

  /** Tres cajas fuertes de esquinas redondeadas, con su volante de oro, y una plataforma que sube los lingotes. */
  deposito(p) {
    p.pone('losa').losa(8.5, 8.5, 0.2, { n: 5, borde: 'panel' });
    for (const [x0, x1, h, r] of [[-3.95, -1.35, 3.4, 0.95], [-1.25, 1.35, 4.7, 0.95], [1.45, 4.05, 6.6, 0.95]]) {
      const z0 = -3.8, z1 = -0.5, c = 0.45, L = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]], m = (x0 + x1) / 2; p.pone('zocalo').tronco(L, [[0.15, -0.06], [0.7, -0.06]], { sin: 'y-y+' }); p.pone('panel').tronco(L, [[0.7, 0], [h - 0.55, 0]], { sin: 'y-y+' }); p.pone('bando').tronco(L, [[h - 0.6, -0.08], [h - 0.15, -0.08], [h - 0.05, 0.1]], { sin: 'y-y+' }); p.pone('panel').tronco(L, [[h - 0.05, 0.1], [h, 0.3]]);
      barra(p, x0 + 0.55, x1 - 0.55, z0 + 0.6, z1 - 0.6, h + 0.2, h + 0.75, { y0: h - 0.02, muro: 'panel', filo: 'panel' });
      const Y = Math.max(1.75, h - 1.95); p.en(lugar(m, Y, z1, { gx: PI / 2 }), (o) => { o.pone('marino').torno([[r + 0.14, 0], [r + 0.14, 0.1], [r, 0.12]], 14, { suave: 20 }); o.pone('metal').torno([[r, 0.1], [r, 0.26], [r - 0.14, 0.34], [0, 0.34]], 14, { suave: 20 }); o.pone('oro').torno([[0.2, 0.34], [0.16, 0.62], [0, 0.62]], 8, { suave: 20 }); o.torno([[0.5, 0.46], [0.62, 0.46], [0.62, 0.58], [0.5, 0.58], [0.5, 0.46]], 8, { suave: 20 }); for (let k = 0; k < 3; k++) o.barra([cos(k * 2.09) * 0.1, 0.52, sin(k * 2.09) * 0.1], [cos(k * 2.09) * 0.56, 0.52, sin(k * 2.09) * 0.56], 0.06, 4, { puntas: false }); });
    }
    p.pone('marino').caja(0.2, 0.15, 0.6, 4.05, 0.75, 3.9); pano(p, 'metal', 0.35, 0.75, 3.9, 3.75, 0.77); pano(p, 'cochera', -4.0, 0.7, -1.0, 3.7, 0.22); for (const [x, z, a, k, y] of [[0.95, 1.4, 0.95, 'panel', 0.77], [2.0, 1.35, 0.9, 'marino', 0.77], [1.0, 1.4, 0.7, 'marino', 1.53]]) cajon(p, x, y, z, a, 0.1, k); cajon(p, -3.2, 0.2, 1.3, 1, 0.1, 'panel'); cajon(p, -2.1, 0.2, 1.5, 0.8, 0.5, 'marino'); tambor(p, -3.5, 0.2, 3.3, 'panel', 0.38, 1.1);
    p.pone('marino'); for (const x of [2.3, 3.75]) p.caja(x - 0.1, 0.75, 3.4, x + 0.1, 4.1, 3.62); p.caja(2.2, 4.05, 3.38, 3.85, 4.25, 3.64, { sin: '' }); p.parte('vaiven', [3, 2.2, 2.9], () => { p.pone('zocalo').caja(2.25, 2.0, 2.0, 3.8, 2.16, 3.5, { sin: '' }); p.pone('oro'); p.caja(2.45, 2.16, 2.2, 3.6, 2.45, 3.1); p.caja(2.65, 2.45, 2.35, 3.4, 2.7, 2.95); }, { eje: 1, v: 1.15 });
  },

  /** Un pabellón largo y bajo: los tres escalones van acostados, de izquierda a derecha, con techo de cerámica blanca, un lucernario angosto y un extractor grande en cada uno. El vidrio entero queda para los que suben. */
  cuartel(p) {
    p.pone('losa').losa(11.5, 11.5, 0.22, { n: 7, borde: 'panel' }); p.pone('zocalo').caja(-5.5, 0.2, -5.4, 5.5, 0.85, 0.9, { sin: 'y-y+' });
    for (let i = 0; i < 3; i++) {
      const x0 = -5.35 + i * 3.6, x1 = x0 + 3.5, yl = 2.7 + i * 0.75, k = 0.14, Y = (x) => yl + (x - x0) * k, m = (x0 + x1) / 2; barra(p, x0, x1, -5.2, 0.7, yl, Y(x1), { techo: 'panel' });
      const [a, b] = [x0 + 0.4, x1 - 0.4]; p.pone('marino'); cara(p, [[a - 0.12, Y(a) + 0.04, -1.72], [b + 0.12, Y(b) + 0.04, -1.72], [b + 0.12, Y(b) + 0.04, -0.28], [a - 0.12, Y(a) + 0.04, -0.28]], [0, 1, 0]); p.pone('vidrio'); cara(p, [[a, Y(a) + 0.08, -1.6], [b, Y(b) + 0.08, -1.6], [b, Y(b) + 0.08, -0.4], [a, Y(a) + 0.08, -0.4]], [0, 1, 0]);
      p.en(lugar(m, Y(m) - 0.25, -3.4), (o) => o.pone('marino').torno([[1.22, 0], [1.22, 0.62]], 14)); ventilador(p, m, Y(m) + 0.34, -3.4, 1.05, { aro: 'panel', aspas: 'panel', alto: 0.4 });
    }
    p.pone('panel').caja(-2.1, 0.2, 0.7, 2.1, 3.3, 3.0, { sin: 'y-z-y+' }); p.pone('porton').cartel([-1.55, 0.25, 3.04], [1.55, 0.25, 3.04], [1.55, 2.95, 3.04], [-1.55, 2.95, 3.04]); p.pone('bando').perfil([[-2.4, 3.05], [2.4, 3.7], [2.4, 4], [-2.4, 3.35]], 0.75, 3.7, { cerrado: true, suave: 0 });
    // el patio de formar: calle cebrada hasta la puerta y los lugares pintados a los costados
    pano(p, 'zocalo', -1.6, 3.1, 1.6, 5.6, 0.24); pano(p, 'cochera', -3.9, 1.3, -2.4, 4.3, 0.24); pano(p, 'cochera', 2.4, 1.3, 5.4, 4.3, 0.24);
    vallas(p, [[-3.6, 5.2], [-1.9, 5.2]], 0.2); vallas(p, [[1.9, 5.2], [5.2, 5.2], [5.2, 2.2]], 0.2); cartelon(p, -4.8, 4.8, 1.0, 0.2, 5.6); mastil(p, 4.3, 0.2, 4.2, 6.9, { ancho: 1.9, caida: 1.25, tela: 'estandarte', palo: 'panel', punta: 'oro' }); cajon(p, -4.7, 0.22, 2.6, 0.9, 0.2, 'panel'); cajon(p, -4.6, 0.22, 1.6, 0.7, 0.8, 'marino'); cajon(p, 2.8, 0.22, 1.5, 0.8, 0.3, 'panel');
    baliza(p, -1.9, 3.46, 3.4); baliza(p, 1.9, 3.98, 3.4);
  },

  /** Playón de entrega: la boca ancha, la cinta con un coche a medio armar y el pórtico marino que lo atiende. */
  fabrica(p) {
    p.pone('losa').losa(14.5, 14.5, 0.22, { n: 8, borde: 'panel' }); barra(p, -6.9, -2.3, -6.3, 1.0, 5.0, 6.0); barra(p, -2.3, 2.4, -6.6, 1.0, 6.9, 7.9); barra(p, 2.4, 6.9, -6.8, -1.2, 8.8, 9.8);
    // boca
    p.pone('viga', { tono: 0.3 }).cartel([-6.0, 0.25, 1.04], [1.5, 0.25, 1.04], [1.5, 4.3, 1.04], [-6.0, 4.3, 1.04]); p.pone('marino'); p.caja(-6.6, 0.2, 0.9, -6.0, 4.9, 2.2, { sin: 'y-z-' }); p.caja(1.5, 0.2, 0.9, 2.1, 4.9, 2.2, { sin: 'y-z-' }); p.pone('zocalo').caja(-6.6, 4.3, 0.9, 2.1, 5.1, 2.3, { sin: 'z-' }); p.pone('foco').caja(-5.6, 4.18, 1.5, 1.1, 4.3, 1.8, { sin: 'y+' });
    // cinta y coche
    p.pone('marino').caja(-4.3, 0.2, 1.1, 0.1, 0.62, 7.0); p.pone('metal'); pano(p, 'metal', -4.0, 1.1, -0.2, 6.9, 0.64);
    p.parte('vaiven', [-2.1, 0.7, 4.2], () => { p.pone('marino'); for (const x of [-3.5, -0.7]) p.caja(x - 0.3, 0.66, 2.7, x + 0.3, 1.25, 5.9); p.pone('panel').tronco([[-3.5, 2.6], [-0.7, 2.6], [-0.7, 5.6], [-1.2, 6.2], [-3.0, 6.2], [-3.5, 5.6]], [[1.1, 0], [1.7, 0.12], [1.85, 0.4]]); p.pone('zocalo').caja(-2.75, 1.83, 3.0, -1.45, 2.0, 4.8); }, { eje: 2, v: 0.7 });
    // pórtico
    p.pone('marino'); for (const x of [-6.75, 6.75]) { for (const s of [-1, 1]) p.barra([x, 0.2, 4.4 + s * 1.1], [x, 6.0, 4.4 + s * 0.25], 0.2, 4, { puntas: false }); p.caja(x - 0.35, 0.2, 3.0, x + 0.35, 0.5, 5.8); } p.caja(-7.0, 5.9, 4.0, 7.0, 6.5, 4.8, { sin: '' }); p.pone('zocalo').caja(-7.02, 6.0, 4.8, 7.02, 6.4, 4.84, { sin: 'z-' });
    p.parte('vaiven', [0, 0, 0], () => { p.pone('panel').caja(-2.9, 5.7, 3.7, -1.3, 6.95, 5.1, { sin: '' }); p.pone('bando').caja(-2.7, 6.95, 3.9, -1.5, 7.1, 4.9); p.pone('metal'); for (const s of [-0.4, 0.4]) p.barra([-2.1 + s, 3.1, 4.4], [-2.1 + s, 5.7, 4.4], 0.06, 4); p.pone('oro').caja(-2.8, 2.85, 4.1, -1.4, 3.15, 4.7, { sin: '' }); }, { eje: 0, v: 3.2 });
    pano(p, 'cochera', 3.0, 0.0, 6.0, 3.0, 0.24); pano(p, 'cochera', 3.0, 3.9, 6.0, 6.9, 0.24); p.pone('panel').tronco([[3.6, 0.4], [5.4, 0.4], [5.4, 2.6], [3.6, 2.6]], [[0.3, 0], [0.95, 0.1], [1.3, 0.35]]); cartelon(p, -6.6, 6.6, 1.15, 0.2, 5.2); cajon(p, 6.5, 0.22, 1.0, 0.8, 0.1, 'panel'); cajon(p, 6.4, 0.22, 2.0, 0.7, 0.6, 'marino'); tambor(p, 1.4, 0.22, 6.4, 'panel', 0.4, 1.1); tambor(p, 2.2, 0.22, 6.5, 'marino', 0.4, 1.1);
    for (const x of [3.6, 5.6]) { const y = 8.8 + (x - 2.4) * 0.222; p.en(lugar(x, y - 0.3, -5.2), (o) => o.pone('panel').torno([[0.8, 0], [0.8, 0.6]], 10)); ventilador(p, x, y + 0.28, -5.2, 0.68, { aro: 'panel' }); } baliza(p, -6.3, 5.1, 1.9, 0.2); baliza(p, 1.8, 5.1, 1.9, 0.2);
  },

  /** El laboratorio: un prisma de vidrio de tres caras, cortado al sesgo, y un anillo de oro que gira arriba. */
  arsenal(p) {
    p.pone('losa').losa(11.5, 11.5, 0.25, { n: 7, chaflan: 2.6, borde: 'panel' }); const V = [[-4.2, 2.3], [4.2, 2.3], [0, -4.7]], Y = (x) => 4.4 + (x + 4.2) * 0.32, T = V.map(([x, z]) => [x, Y(x), z]);
    p.pone('zocalo').tronco(V, [[0.2, -0.45], [0.95, -0.45]], { sin: 'y-y+' }); p.pone('panel').tronco(V, [[0.95, -0.45], [1.1, -0.1]], { sin: 'y-y+' }); p.pone('vidrio'); for (let i = 0; i < 3; i++) { const a = V[i], b = V[(i + 1) % 3], m = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2 + 0.03]; cara(p, [[a[0], 1.05, a[1]], [b[0], 1.05, b[1]], [b[0], Y(b[0]), b[1]], [a[0], Y(a[0]), a[1]]], m); } cara(p, T, [0, 1, 0]);
    p.pone('panel'); for (const [x, z] of V) p.barra([x, 0.9, z], [x, Y(x) + 0.05, z], 0.2, 6, { puntas: false }); p.pone('bando'); for (let i = 0; i < 3; i++) p.barra(T[i], T[(i + 1) % 3], 0.24, 5);
    // anillo de tasar: gira siempre; el de adentro, cuando se investiga
    const y = 8.0, z = -0.6, anillo = (o, r, g) => o.torno([[r - g, -g], [r + g, -g], [r + g, g], [r - g, g], [r - g, -g]], 18, { suave: 20 }); p.pone('panel').barra([0, 5.4, z], [0, 7.2, z], 0.22, 6, { r1: 0.12 });
    p.parte('gira', [0, y, z], () => p.en(lugar(0, y, z, { gx: 0.5 }), (o) => { o.pone('oro'); anillo(o, 1.95, 0.13); o.pone('panel'); for (let k = 0; k < 3; k++) o.en(lugar(0, 0, 0, { gy: k * 2.094 }), (q) => q.caja(-0.3, -0.24, 1.72, 0.3, 0.24, 2.2, { sin: '' })); }), { eje: 1, v: 0.8 }); p.parte('trabaja', [0, y, z], () => p.en(lugar(0, y, z, { gx: PI / 2 - 0.3 }), (o) => { o.pone('oro'); anillo(o, 1.25, 0.1); }), { eje: 1, v: -2.6 }); p.pone('foco').en(lugar(0, y, z), (o) => o.torno([[0, -0.6], [0.5, 0], [0, 0.6]], 6, { suave: 0 }));
    barra(p, -5.4, -3.5, -4.5, -1.8, 2.9, 3.5, { muro: 'panel' }); barra(p, 3.4, 5.4, -4.5, -1.6, 4.9, 5.6, { muro: 'panel' });
    p.pone('panel').caja(-1.7, 0.2, 2.2, 1.7, 3.0, 4.3, { sin: 'y-z-y+' }); p.pone('porton').cartel([-1.25, 0.3, 4.34], [1.25, 0.3, 4.34], [1.25, 2.6, 4.34], [-1.25, 2.6, 4.34]); p.pone('bando').perfil([[-2, 2.75], [2, 3.25], [2, 3.5], [-2, 3.0]], 2.2, 4.8, { cerrado: true, suave: 0 }); p.pone('metal'); cano(p, [[-4.4, 1.2, -1.8], [-3.6, 1.2, 1.2]], 0.2); cano(p, [[4.4, 1.2, -1.6], [3.7, 1.2, 1.2]], 0.2); cartelon(p, -4.5, 3.6, 0.85, 0.25, 3.9); pernos(p, [[-1.6, 0.25, 5.1], [1.6, 0.25, 5.1]], 0.16, 0.7); cerco(p, 2.6, 3.4, 4.8, 4.0, 0.25); baliza(p, -1.7, 3.05, 4.6); baliza(p, 1.7, 3.46, 4.6);
  },

  /** Plato blanco con la marca pintada; la torre más finita de todas, con la cabina en cuña, y dos hangares que suben. */
  pista(p) {
    p.pone('losa').losa(14.5, 14.5, 0.3, { n: 8, borde: 'panel' }); const X = -0.9, Z = 1; p.en(lugar(X, 0, Z), (o) => { o.pone('zocalo').torno([[6.1, 0.25], [6.1, 0.8]], 28, { suave: 20 }); o.pone('panel').torno([[6.1, 0.8], [5.95, 0.95], [5.0, 0.95]], 28, { suave: 20 }); }); disco(p, X, 0.95, Z, 5.35, 28); for (let k = 0; k < 8; k++) { const a = PI / 8 + (k * PI) / 4; baliza(p, X + sin(a) * 5.68, 0.95, Z + cos(a) * 5.68, 0.19); }
    const tx = 5.5, tz = -5.3; p.pone('zocalo').caja(tx - 1.2, 0.3, tz - 1.2, tx + 1.2, 1.1, tz + 1.2); p.pone('panel').tronco([[tx - 0.65, tz - 0.65], [tx + 0.65, tz - 0.65], [tx + 0.65, tz + 0.65], [tx - 0.65, tz + 0.65]], [[1.1, 0], [6.4, 0.22]], { sin: 'y-y+' }); p.pone('marino').tronco([[tx - 1.3, tz - 1.3], [tx + 1.3, tz - 1.3], [tx + 1.3, tz + 1.3], [tx - 1.3, tz + 1.3]], [[5.9, 0.8], [6.4, 0]], { sin: 'y+' }); barra(p, tx - 1.3, tx + 1.3, tz - 1.3, tz + 1.3, 7.5, 8.3, { y0: 6.4 }); p.pone('panel').barra([tx + 0.9, 8.2, tz - 0.8], [tx + 0.9, 9.8, tz - 0.8], 0.06, 4);
    barra(p, -6.8, -4.4, -6.9, -4.2, 2.3, 3.0, { muro: 'panel' }); barra(p, -4.4, -1.8, -6.9, -4.2, 3.3, 4.0, { muro: 'panel' }); p.pone('porton'); for (const [a, b, h] of [[-6.4, -4.7, 1.9], [-4.1, -2.1, 2.7]]) p.cartel([a, 0.3, -4.16], [b, 0.3, -4.16], [b, h, -4.16], [a, h, -4.16]);
    for (const x of [0.2, 1.9]) p.en(lugar(x, 0.3, -6.0), (o) => { o.pone('panel').torno([[0.7, 0], [0.7, 1.3], [0.35, 1.7], [0, 1.7]], 10, { suave: 40 }); o.pone('bando').torno([[0.73, 0.7], [0.73, 1.05]], 10); }); p.pone('metal'); cano(p, [[0.2, 0.7, -6.0], [1.9, 0.7, -6.0], [4.4, 0.7, -5.4]], 0.12); pano(p, 'cochera', 3.0, -3.0, 6.6, -2.4, 0.32); cajon(p, 3.4, 0.3, -5.8, 0.9, 0.2, 'marino'); cartelon(p, -6.5, 6.5, 0.8, 0.3, 3.8); mastil(p, 6.4, 0.3, 6.4, 5, { ancho: 1.7, caida: 1.1, tela: 'estandarte', palo: 'panel', punta: 'oro', r: 0.07 });
  },

  /** Un cajero blindado: pantalla encendida, bandeja, aleta con el cartel y la ametralladora arriba. */
  nido(p, { arma }) {
    p.pone('losa').losa(5.4, 5.4, 0.2, { n: 3, chaflan: 1.2, borde: 'panel' }); const y = 2.7, L = [[-1.75, -1.1], [-1.1, -1.75], [1.1, -1.75], [1.75, -1.1], [1.75, 1.1], [1.1, 1.75], [-1.1, 1.75], [-1.75, 1.1]]; p.pone('zocalo').tronco(L, [[0.15, -0.1], [0.75, -0.1]], { sin: 'y-y+' }); p.pone('panel').tronco(L, [[0.75, 0], [2.3, 0.35]], { sin: 'y-y+' }); p.pone('marino').tronco(L, [[2.15, 0.3], [2.45, -0.15], [y, -0.15]], { sin: 'y-' });
    p.pone('panel'); for (const [a, h] of [[-PI / 2, 0.75], [0, 0.95], [PI / 2, 1.15]]) p.en(lugar(0, y, 0, { gy: a }), (o) => { o.pone('panel').tronco([[-1.15, 1.45], [1.15, 1.45], [1.15, 1.85], [-1.15, 1.85]], [[0, 0], [h, 0.07]]); o.pone('bando').caja(-1.12, h - 0.02, 1.48, 1.12, h + 0.09, 1.82); });
    p.pone('marino').caja(-0.75, 0.7, 1.5, 0.75, 2.1, 1.86, { sin: 'y-z-' }); p.pone('cinta').cartel([-0.62, 1.1, 1.88], [0.62, 1.1, 1.88], [0.62, 1.95, 1.88], [-0.62, 1.95, 1.88]); p.pone('metal').caja(-0.7, 0.72, 1.85, 0.7, 0.86, 2.25);
    // aleta
    p.en(lugar(0, 0, 0, { gy: -PI / 2 }), (o) => o.pone('marino').perfil([[-2.45, 0.2], [-1.4, 0.2], [-1.75, 5.1], [-2.45, 4.6]], -0.2, 0.2, { cerrado: true, suave: 0 })); arma('mg', [0, y, 0], 1.75); pernos(p, [[-1.6, 0.2, 1.7], [1.6, 0.2, 1.7]], 0.12, 0.5);
  },

  /** Batería: tres placas blancas en abanico, cada una más alta que la anterior, y el cañón de riel al medio. */
  canon(p, { arma }) {
    p.pone('losa').losa(5.7, 5.7, 0.15, { n: 3, chaflan: 1.6, borde: 'panel' }); p.pone('zocalo').tronco(poli(8, 2.8), [[0.1, 0], [0.85, 0]], { sin: 'y-y+' }); p.pone('marino').tronco(poli(8, 2.8), [[0.85, 0], [1, 0.18]]);
    [[-0.98, 0.7], [0, 1.15], [0.98, 1.6]].forEach(([a, h]) => p.en(lugar(0, 0, 0, { gy: a }), (o) => { o.pone('panel').tronco([[-1.05, 2.25], [1.05, 2.25], [1.2, 2.75], [-1.2, 2.75]], [[0.15, 0], [0.95 + h * 0.8, 0.12]]); o.pone('bando').caja(-1.0, 0.93 + h * 0.8, 2.33, 1.0, 1.05 + h * 0.8, 2.64); }));
    p.pone('panel').caja(-0.9, 0.15, -2.8, 0.9, 1.5, -2.15, { bisel: 0.12 }); pernos(p, [[-2.4, 0.15, -1.6], [2.4, 0.15, -1.6]], 0.14, 0.6); for (const s of [-1, 1]) baliza(p, s * 0.65, 1.5, -2.5, 0.14); arma('obus', [0, 1, 0], 1.18);
  },
};

/* ---------- lo que sólo sale con sus reglas: el auto, las marcas de las empresas y lo que cae del cielo */
/** Un perfil de costado, [z, y], estirado a lo ancho entre `-m` y `m`. Se arma corrido un metro: así la junta de la cerámica cae afuera y no parte el capó al medio. */
const costado = (p, L, m) => p.en(lugar(1, 0, 0, { gy: -PI / 2 }), (o) => o.perfil(L, 1 - m, 1 + m, { cerrado: true, suave: 0 }));
/** Un vidrio del auto: su cara va de 0 a 1,5 a lo ancho, que es un paño justo de la pintura, y así el marco cae en el borde y no cruzado. */
const luna = (p, x, L, a) => p.en(lugar(x, 0, 0), (o) => { o.pone('vidrio', { tono: 0.62 }); cara(o, L, a); });
const RUEDA = 0.44;
/** La de una empresa: el disco encendido en la punta de un mástil, con su dibujo en relieve. Se arma mirando a +z, con el pie en el piso; la vista lo pone de frente a la cámara. */
const ASTA = 0.75, DISCO = 1.2, LISO = 4;
/** Una figura chata, [x, y], de `z0` a `z`. Se arma achicada en el medio de un paño y se agranda al ponerla: así no le cruza ninguna junta ni ningún remache de la pintura. */
const chata = (p, L, z0, z) => p.en(lugar(-LISO / 2, -LISO / 2, 0, { e: [LISO, LISO, LISO] }), (o) => o.perfil(L.map(([x, y]) => [x / LISO + 0.5, y / LISO + 0.5]), z0 / LISO, z / LISO, { cerrado: true, suave: 0 })), relieve = (p, L, z = 0.09) => chata(p, L, -0.02, z);
const letrero = (glifo) => (p) => {
  const y = ASTA + DISCO; p.pone('metal').barra([0, 0, 0], [0, ASTA + 0.05, 0], 0.09, 5, { puntas: false });
  p.en(lugar(0, y, 0, { gx: PI / 2 }), (o) => { o.pone('bando', { tono: 1.35 }).torno([[DISCO - 0.14, -0.12], [DISCO, -0.12], [DISCO, 0.13], [DISCO - 0.14, 0.13], [DISCO - 0.14, 0.02]], 18, { suave: 0 }); });
  p.pone('marino', { tono: 0.62 }); p.en(lugar(0, y, 0), (o) => chata(o, poli(18, DISCO - 0.08), -0.1, 0.04)); p.en(lugar(0, y, 0.04), glifo);
};
export const PROPIOS = {
  /** El Hard Asset: blanco, bajo y sin arma, con las ruedas y los vidrios del Explorador de la casa y las cinco barras en el techo. Las ruedas giran con los metros que anda. */
  age(p) {
    p.pone('marino', { tono: 0.7 }).caja(-0.86, 0.3, -2.0, 0.86, 0.6, 2.0, { sin: '' }); p.pone('panel', { tono: 1.12 }); costado(p, [[-2.15, 0.46], [2.12, 0.46], [2.2, 0.68], [1.95, 0.9], [0.98, 1.04], [-1.95, 1.1], [-2.2, 0.92]], 0.94);
    // filo del color de la casa: la cintura y una franja por el capó
    p.pone('bando').caja(-0.965, 0.74, -2.12, 0.965, 0.84, 1.98, { sin: 'y-y+' }); cara(p, [[-0.24, 0.925, 1.93], [0.24, 0.925, 1.93], [0.24, 1.055, 1.0], [-0.24, 1.055, 1.0]], [0, 1, 0.2]);
    // cabina: parabrisas, luneta y ventanillas oscuras, con el techo blanco arriba
    luna(p, -0.75, [[-0.1, 1.03, 1.02], [1.6, 1.03, 1.02], [1.42, 1.56, 0.36], [0.08, 1.56, 0.36]], [0, 1, 1]); luna(p, -0.75, [[-0.1, 1.09, -1.85], [1.6, 1.09, -1.85], [1.42, 1.58, -1.4], [0.08, 1.58, -1.4]], [0, 1, -1]);
    p.pone('vidrio', { tono: 0.5 }); for (const s of [-1, 1]) cara(p, [[s * 0.85, 1.03, 1.02], [s * 0.67, 1.56, 0.36], [s * 0.67, 1.58, -1.4], [s * 0.85, 1.09, -1.85]], [s, 0.3, 0]);
    p.pone('panel', { tono: 1.2 }).en(lugar(-1, 0, -0.52), (o) => o.tronco([[0.26, -0.98], [1.74, -0.98], [1.74, 0.98], [0.26, 0.98]], [[1.54, 0], [1.62, 0], [1.68, 0.08]])); p.fino(() => { for (const s of [-1, 1]) { p.barra([s * 0.87, 1.02, 1.02], [s * 0.7, 1.57, 0.38], 0.045, 4, { puntas: false }); p.barra([s * 0.87, 1.06, -0.2], [s * 0.7, 1.57, -0.3], 0.05, 4, { puntas: false }); p.barra([s * 0.87, 1.08, -1.85], [s * 0.7, 1.57, -1.42], 0.045, 4, { puntas: false }); } });
    disco(p, 0, 1.69, -0.52, 0.6, 14);
    // guardabarros y ruedas: blancas, de seis rayos, con el centro de oro
    for (const [z, a] of [[1.32, 0], [-1.32, 1]]) for (const s of [-1, 1]) {
      const x = s * 0.92; p.pone('panel', { tono: 1.1 }); p.en(lugar(0, 0, z), (o) => o.en(lugar(0, 0, 0, { gy: -PI / 2 }), (q) => q.perfil([[-0.62, 0.62], [-0.44, 0.92], [0, 1.0], [0.44, 0.92], [0.62, 0.62], [0.5, 0.6], [0.34, 0.8], [0, 0.88], [-0.34, 0.8], [-0.5, 0.6]], s > 0 ? -1.08 : 0.9, s > 0 ? -0.9 : 1.08, { cerrado: true, suave: 0 })));
      p.parte('trabaja', [x, RUEDA, z], (o) => o.en(lugar(x, RUEDA, z, { gz: (-s * PI) / 2 }), (q) => { q.pone('viga', { tono: 0.7 }).torno([[RUEDA - 0.1, -0.15], [RUEDA, -0.12], [RUEDA, 0.1], [RUEDA - 0.09, 0.15]], 12, { suave: 40 }); q.pone('marino', { tono: 0.5 }).torno([[RUEDA - 0.09, 0.08], [0, 0.08]], 6, { suave: 0 }); q.pone('panel', { tono: 1.2 }); for (let k = 0; k < 3; k++) q.en(lugar(0, 0, 0, { gy: (k * PI) / 3 }), (r) => r.caja(-RUEDA + 0.08, 0.07, -0.055, RUEDA - 0.08, 0.14, 0.055, { sin: 'y-x-x+' })); q.pone('oro', { tono: 1.2 }).torno([[0.11, 0.12], [0.08, 0.19], [0, 0.19]], 6); }), { eje: 0, v: 1 / RUEDA });
    }
    p.pone('foco'); for (const s of [-1, 1]) p.caja(s * 0.62 - 0.22, 0.7, 2.02, s * 0.62 + 0.22, 0.8, 2.2, { sin: 'y-z-' }); p.pone('metal').caja(-0.34, 0.5, 2.05, 0.34, 0.72, 2.21, { sin: 'y-z-' }); p.pone('oro').caja(-0.9, 0.86, -2.24, 0.9, 0.92, -2.1, { sin: '' }); p.pone('panel', { tono: 1.1 }).caja(-0.98, 0.4, -2.26, 0.98, 0.62, -2.08, { sin: '' });
  },
  /** Meridian, las armas. */
  fusil: letrero((p) => p.en(lugar(0, -0.02, 0, { gz: 0.62, e: [1.08, 1.25, 1] }), (o) => { o.pone('panel', { tono: 1.35 }); relieve(o, [[-0.92, -0.26], [-0.62, -0.2], [-0.4, -0.02], [-0.4, 0.14], [-0.92, 0.06]]); relieve(o, [[-0.4, -0.06], [0.2, -0.02], [0.2, 0.16], [-0.4, 0.16]], 0.13); relieve(o, [[0.2, 0.02], [0.98, 0.04], [0.98, 0.13], [0.2, 0.15]]); relieve(o, [[-0.32, -0.06], [-0.14, -0.05], [-0.24, -0.4], [-0.42, -0.36]]); relieve(o, [[-0.02, -0.03], [0.18, -0.02], [0.2, -0.36], [0.02, -0.42]]); relieve(o, [[-0.26, 0.16], [0.08, 0.16], [0.08, 0.3], [-0.26, 0.3]]); relieve(o, [[0.74, 0.13], [0.84, 0.13], [0.84, 0.26], [0.74, 0.26]]); })),
  /** Halvorsen-Ito, la comida. */
  espiga: letrero((p) => { p.pone('oro', { tono: 1.7 }); relieve(p, [[-0.05, -0.92], [0.05, -0.92], [0.04, 0.3], [-0.04, 0.3]], 0.06); const grano = (x, y, a) => p.en(lugar(x, y, 0, { gz: a }), (o) => relieve(o, [[0, -0.02], [0.13, 0.17], [0.11, 0.3], [0, 0.46], [-0.11, 0.3], [-0.13, 0.17]], 0.11)); grano(0, 0.38, 0); for (const [k, y] of [0.12, -0.18, -0.48].entries()) for (const s of [-1, 1]) grano(s * 0.05, y - k * 0.02, -s * 0.72); }),
  /** Lo que baja el Hard Asset cuando para y hace de Depósito: dos patas y la caja abierta atrás, con la tapa levantada y los lingotes a la vista. Va en el mismo lugar que el auto. */
  caja(p) {
    for (const s of [-1, 1]) { p.pone('metal', { tono: 0.8 }).barra([s * 0.85, 0.6, -1.95], [s * 1.7, 0.08, -2.3], 0.1, 5, { puntas: false }); p.pone('oro', { tono: 1.2 }).caja(s * 1.7 - 0.3, 0, -2.65, s * 1.7 + 0.3, 0.1, -1.95); p.pone('panel', { tono: 1.15 }).caja(s * 1.12 - 0.07, 0.3, -4.5, s * 1.12 + 0.07, 1.0, -2.2); }
    p.pone('marino', { tono: 0.55 }).caja(-1.12, 0.24, -4.5, 1.12, 0.4, -2.2); p.pone('bando').caja(-1.19, 0.3, -4.62, 1.19, 0.72, -4.46); p.pone('metal', { tono: 0.8 }).barra([0, 0.3, -4.2], [0, 0, -4.2], 0.12, 5);
    p.pone('oro', { tono: 1.5 }); for (const [x, z, y] of [[-0.5, -2.9, 0.4], [0.5, -2.9, 0.4], [-0.5, -3.8, 0.4], [0.5, -3.8, 0.4], [0, -3.3, 0.68]]) p.caja(x - 0.36, y, z - 0.34, x + 0.36, y + 0.28, z + 0.34);
    p.en(lugar(0, 1.12, -2.25, { gx: 1.05 }), (o) => { o.pone('panel', { tono: 1.2 }).caja(-1.12, 0, -2.0, 1.12, 0.12, 0); o.pone('bando').caja(-0.3, 0.12, -1.9, 0.3, 0.16, -0.1, { sin: 'y-' }); });
  },
  /** El avión de Obsidian Ledger: un ala negra con filos de oro, dos turbinas que giran y la cola en ve, como el Ala de Obsidiana. El morro, a +z. */
  ala(p) {
    const M = [[0, 6.2], [0.75, 4.2], [1.15, 1.6], [7.6, -2.5], [7.75, -3.7], [3.4, -2.6], [1.5, -3.6], [1.1, -4.6]], L = [...M, ...M.slice(1).reverse().map(([x, z]) => [-x, z])];
    p.pone('marino', { tono: 0.36 }).tronco(L, [[-0.18, 0.12], [0, 0], [0.2, 0.22]], { sin: '' }); p.pone('marino', { tono: 0.5 }).tronco([[0, 5.6], [0.62, 3.6], [0.95, 0.4], [0.85, -4.2], [-0.85, -4.2], [-0.95, 0.4], [-0.62, 3.6]], [[0.15, 0], [0.75, 0.3]]); p.pone('vidrio', { tono: 0.6 }).tronco([[0, 4.7], [0.36, 3.5], [0.4, 2.2], [-0.4, 2.2], [-0.36, 3.5]], [[0.6, 0], [0.98, 0.14]]);
    for (const s of [-1, 1]) {
      p.pone('oro', { tono: 1.2 }); cara(p, [[s * 1.2, 0.24, 1.52], [s * 7.45, 0.24, -2.42], [s * 7.0, 0.24, -2.75], [s * 1.2, 0.24, 0.85]], [0, 1, 0]); p.pone('bando'); cara(p, [[s * 1.3, 0.23, -2.9], [s * 3.4, 0.23, -2.25], [s * 7.3, 0.23, -3.2], [s * 7.3, 0.23, -3.45], [s * 3.4, 0.23, -2.55], [s * 1.5, 0.23, -3.3]], [0, 1, 0]);
      p.en(lugar(s * 2.75, 0, -1.1), (o) => { o.pone('metal', { tono: 0.7 }).torno([[1.05, 0.1], [1.05, 0.5], [0.88, 0.5], [0.88, 0.22]], 12, { suave: 30 }); o.pone('marino', { tono: 0.2 }).torno([[0.9, 0.24], [0, 0.24]], 12, { suave: 0 }); });
      p.parte('gira', [s * 2.75, 0.3, -1.1], () => p.en(lugar(s * 2.75, 0.34, -1.1), (o) => { o.pone('panel'); for (let k = 0; k < 2; k++) o.en(lugar(0, 0, 0, { gy: (k * PI) / 2 }), (q) => q.caja(-0.82, 0, -0.12, 0.82, 0.06, 0.12)); o.pone('oro').torno([[0.2, 0], [0.16, 0.16], [0, 0.18]], 6); }), { eje: 1, v: 17 * s });
      p.pone('marino', { tono: 0.42 }); p.en(lugar(s * 0.7, 0.4, -3.6, { gz: -s * 0.5 }), (o) => costado(o, [[-1.3, 0], [1, 0], [-0.7, 1.7], [-1.5, 1.7]], 0.06));
    }
    p.pone('bando').caja(-0.12, 0.72, -3.9, 0.12, 0.8, 2.0); disco(p, 0, 0.82, -1.2, 0.62, 12);
  },
  /** Un paracaídas abierto, con las cuerdas juntas en el origen, que es donde va atado lo que baja. Los gajos, blancos y del color de la casa. */
  para(p) {
    const n = 10, B = [[2.3, 4.0], [2.16, 4.55], [1.6, 5.15], [0.75, 5.5], [0.22, 5.56]]; for (let k = 0; k < n; k++) p.pone(k & 1 ? 'bando' : 'panel', { tono: k & 1 ? 1.1 : 1.2 }).torno(B, 1, { arco: (2 * PI) / n, desde: (k * 2 * PI) / n, suave: 60 }); p.pone('marino', { tono: 0.5 }).torno([[0.24, 5.54], [0, 5.5]], 5, { suave: 0 });
    p.pone('panel', { tono: 0.9 }); for (let k = 0; k < n; k += 2) { const a = (k * 2 * PI) / n; p.barra([cos(a) * 0.1, 0, sin(a) * 0.1], [cos(a) * 2.27, 4.02, sin(a) * 2.27], 0.03, 3, { puntas: false }); }
  },
};
/** La foto del auto, de tres cuartos y desde arriba, que es como se lo busca en el campo. */
export const FOTO = { age: { giro: 0.75, alza: 0.42 } };

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): torre de vidrio con su losa y la marca arriba. Medidas a ojo. */
export const REMATE = (o) => { o.pone('zocalo').caja(-1.5, 0, -1.5, 1.5, 0.6, 1.5); o.pone('vidrio').caja(-1.35, 0.6, -1.35, 1.35, 4.6, 1.35); o.pone('losa').caja(-1.6, 4.6, -1.6, 1.6, 4.85, 1.6, { sin: '' }); o.pone('marca').cartel([-0.8, 4.95, 1.2], [0.8, 4.95, 1.2], [0.8, 6.3, 1.2], [-0.8, 6.3, 1.2], { doble: true }); o.pone('metal').barra([-0.7, 4.85, 1.2], [-0.7, 5, 1.2], 0.05, 4).barra([0.7, 4.85, 1.2], [0.7, 5, 1.2], 0.05, 4); };
