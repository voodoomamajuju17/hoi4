/**
 * Edificios del Directorio. El río manda y la máquina lo reparte: planta en medialuna, techos de persiana jade que se abren cuando trabaja, agua encendida que lo cruza y cae por escalones.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs SHD --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs SHD,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs SHD                                  todo, a public/edificios
 */
import { arbol, baliza, cajon, cano, lugar, mastil, ronda, tambor } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, atan2, PI } = Math;

// GRIS, hormigón con el encofrado a la vista; JADE, tablas del techo; AGUA, con luz propia; ACERO, compuertas y caños
const GRIS = hex(0xb4beb4), GRIS2 = hex(0x84908a), JADE = hex(0x113c31), JADE2 = hex(0x276b57), AGUA = hex(0xa8ffe0), HONDO = hex(0x1f9d80), ACERO = hex(0x74827e), NEGRO = hex(0x1b2624);

/** Hormigón de presa: tablas del encofrado, paños de dos metros con sus cuatro agujeros y el verdín que chorrea. */
const encofrado = (x, y, s) => { const g = grilla(x, y, 2, 1), t = grilla(x, y, 2, 0.25), n = nubes(x, y, 8, 8, s, 2), a = hypot(min(g.u, 1 - g.u) * 2 - 0.35, min(g.v, 1 - g.v) - 0.22), hoyo = 1 - suave(0.04, 0.06, a), ch = chorrea(x, y, s + 5, 16); return { c: mezcla(mezcla(por(mezcla(GRIS2, GRIS, 0.45 + n * 0.4 + dado(t.i, t.j, s) * 0.22), 1 - linea(g.d, 0.03) * 0.4 - linea(t.d, 0.012) * 0.12), hex(0x5f8f7c), ch * 0.3), NEGRO, hoyo * 0.7), h: suave(0, 0.04, g.d) * 0.03 - hoyo * 0.05 + dado(t.i, t.j, s + 1) * 0.008 }; };
/** Agua que corre para abajo en la pintura (en el piso, hacia el frente): hilos largos y claros. */
const corre = (x, y, fx, fy, s) => { const a = nubes(x, y, fx, fy, s, 2), b = nubes(x, y, fx * 2, fy, s + 9, 1); return suave(0.42, 0.78, a * 0.65 + b * 0.35); };

/** Pinturas: ver pintura.mjs. */
export const PINTURAS = {
  hormigon: [4, (x, y) => { const e = encofrado(x, y, 3); return { c: e.c, h: e.h, r: 0.92 }; }],
  // la tabla de la persiana: esmalte jade, no muy lustroso (de contraluz las tapas grandes se ponían blancas), con costillas a lo ancho y un brillo que corre a lo largo
  tabla: [2, (x, y) => { const d = min(mod(x, 1), 1 - mod(x, 1)), n = nubes(x, y, 3, 10, 5, 2), k = 1 - suave(0.02, 0.035, hypot(d - 0.12, mod(y, 0.5) - 0.25)); return { c: por(mezcla(mezcla(JADE, JADE2, n * 0.8), hex(0x9fd8c4), k * 0.5), 1 - linea(d, 0.025) * 0.45), h: suave(0, 0.03, d) * 0.03 + k * 0.02, r: 0.62 }; }],
  // el canto encendido de cada tabla, del color de la facción
  canto: [2, (x, y) => { const d = min(mod(x, 1), 1 - mod(x, 1)), n = nubes(x, y, 6, 6, 3, 2), c = 0.78 + n * 0.24 - linea(d, 0.02) * 0.3; return { c: [c, c, c], h: 0, r: 0.4, b: 1, e: 0.52 }; }],
  agua: [3, (x, y) => { const k = corre(x, y, 9, 3, 3), n = nubes(x, y, 4, 4, 12, 2); return { c: mezcla(mezcla(HONDO, hex(0x4fdcb4), 0.35 + n * 0.7), AGUA, k * 0.8), h: k * 0.02, r: 0.3, e: 0.57 }; }],
  cascada: [2, (x, y) => { const k = corre(x, y, 12, 2, 7), b = corre(x, y, 20, 3, 21); return { c: mezcla(mezcla(hex(0x35c39c), AGUA, k), hex(0xf4fffb), b * 0.75), h: k * 0.04, r: 0.5, e: 0.58 }; }],
  piso: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 10, 10, 7, 2), t = dado(g.i, g.j, 4), q = g.d > 0.09 && g.d < 0.13; return { c: por(mezcla(hex(0x737f7a), hex(0x98a49d), n * 0.7 + t * 0.35), (1 - linea(g.d, 0.03) * 0.5) * (q ? 0.86 : 1)), h: suave(0, 0.05, g.d) * 0.025, r: 0.9 }; }],
  acero: [2, (x, y) => { const g = grilla(x, y, 1, 0.5), n = nubes(x, y, 8, 8, 6, 2), k = 1 - suave(0.02, 0.034, hypot(min(g.u, 1 - g.u) - 0.09, min(g.v, 1 - g.v) * 0.5 - 0.09)); return { c: por(mezcla(mezcla(ACERO, hex(0xc3cdc8), n * 0.75), NEGRO, linea(g.d, 0.02) * 0.55), 1 + k * 0.2), h: suave(0, 0.03, g.d) * 0.03 + k * 0.025, r: 0.45 }; }],
  // compuerta: justa. Hoja de acero con costillas, columna de tuerca al medio y la luz que se escapa por abajo
  compuerta: [1, (x, y) => { const m = min(min(x, 1 - x), 1 - y), X = abs(x - 0.5), n = nubes(x, y, 8, 8, 4, 2), k = mod(y - 0.1, 0.2) / 0.2, col = X < 0.05, raya = X > 0.3 && X < 0.35; return m < 0.075 ? { c: mezcla(JADE, JADE2, n), h: 0.05, r: 0.4 } : y < 0.075 ? { c: AGUA, h: 0, r: 0.4, e: 0.62 } : raya ? { c: [0.9, 0.9, 0.9], h: 0.01, r: 0.5, b: 1 } : { c: col ? por(NEGRO, 1.5) : por(mezcla(ACERO, hex(0xb9c5c0), n * 0.6 + 0.1), k < 0.14 ? 0.55 : k < 0.3 ? 1.15 : 1), h: k > 0.14 && k < 0.3 ? 0.03 : 0, r: 0.5 }; }],
  // paño de muro con una ranura larga y encendida
  ventana: [2.4, (x, y) => { const e = encofrado(x * 1.6667, y * 1.6667, 9), v = y > 1.3 && y < 1.78, g = grilla(x, y, 0.6, 2.4), pal = g.d < 0.045, ma = !v && y > 1.18 && y < 1.9, t = dado(g.i, 2, 5); return { c: v ? (pal ? NEGRO : t > 0.3 ? mezcla(hex(0x57d9b4), AGUA, t) : hex(0x23504a)) : ma ? por(JADE, 1.1) : e.c, h: v ? (pal ? 0 : -0.08) : ma ? 0.05 : e.h * 0.6, r: v ? 0.25 : 0.9, e: v && !pal && t > 0.3 ? 0.6 : 0 }; }],
  // indicador de nivel: justo, de abajo a arriba
  nivel: [1, (x, y) => { const m = min(x, 1 - x) < 0.2 || y < 0.03 || y > 0.97, k = mod(y, 0.1) < 0.02, l = y < 0.68; return m ? { c: por(JADE, 1.1), h: 0.03, r: 0.4 } : { c: k ? NEGRO : l ? mezcla(hex(0x4fdcb4), AGUA, y) : por(NEGRO, 1.6), h: 0, r: 0.25, e: l && !k ? 0.62 : 0 }; }],
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), o = (c) => abs(y - c - 0.045 * sin(x * 4 * PI)) < 0.035, f = x < 0.07 || x > 0.93 || y < 0.06 || y > 0.94, w = o(0.3) || o(0.5) || o(0.7); return f ? { c: por(JADE, pl * 1.2), h: 0, r: 0.9 } : w ? { c: por(hex(0xf0fff8), pl), h: 0, r: 0.9 } : { c: [pl * 0.92, pl * 0.92, pl * 0.92], h: 0, r: 0.9, b: 1 }; }],
  // cuadro inundado: matas en hilera sobre el agua
  arrozal: [2, (x, y) => { const g = grilla(x, y, 0.25, 0.5), r = hypot((g.u - 0.5 + (dado(g.i, g.j, 1) - 0.5) * 0.3) * 0.25, (g.v - 0.5) * 0.5) - 0.02 * dado(g.i, g.j, 4), v = 1 - suave(0.09, 0.15, r), n = nubes(x, y, 20, 20, 3, 1), w = nubes(x, y, 4, 4, 9, 2); return { c: mezcla(mezcla(hex(0x2a8f7a), hex(0x62d6b4), w), mezcla(hex(0x2f6a24), hex(0xa6cf4e), n), v), h: v * 0.1, r: v > 0.5 ? 0.9 : 0.3, e: v > 0.4 ? 0 : 0.52 }; }],
  // justa, para el plato de la pista: una gota y sus ondas
  plato: [1, (x, y) => { const r = hypot(x - 0.5, y - 0.5) * 2, a = mod(atan2(y - 0.5, x - 0.5) / (2 * PI) * 8 + 0.5, 1), n = nubes(x, y, 9, 9, 3, 2), o = linea(r - 0.93, 0.045) + (linea(r - 0.66, 0.035) + linea(r - 0.42, 0.03)) * (abs(a - 0.5) < 0.38 ? 1 : 0), cen = r < 0.16; return o > 0.5 ? { c: [0.95, 0.95, 0.95], h: 0, r: 0.5, b: 1, e: 0.52 } : cen ? { c: AGUA, h: 0, r: 0.3, e: 0.6 } : { c: por(mezcla(hex(0x31403c), hex(0x4c5e58), n), abs(a - 0.5) > 0.485 ? 0.6 : 1), h: 0, r: 0.8 }; }],
  vidrio: [2, (x, y) => { const g = grilla(x, y, 0.5, 1), n = nubes(x, y, 4, 4, 9, 2), f = g.d < 0.04, t = dado(g.i, g.j, 13); return { c: f ? NEGRO : mezcla(hex(0x2c8a74), AGUA, n * 0.5 + t * 0.5), h: f ? 0.05 : 0, r: f ? 0.5 : 0.16, e: f ? 0 : 0.57 + t * 0.08 }; }],
};

const cuadro = ([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const llano = (p, [x0, z0, x1, z1], y) => p.tapa([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
/**
 * Muro en arco, como una presa. Los ángulos corren de +x hacia +z: de PI a 2 PI es la mitad de atrás, y así queda abierto al frente. `abajo` y `arriba`: radio de adentro y de afuera.
 */
function presa(p, [a0, a1], abajo, arriba, y0, y1, { n = 20, capa = 'hormigon', dentro = capa, lomo = capa, suave: s = 40 } = {}) {
  const o = { arco: a1 - a0, desde: a0, suave: s }; p.pone(capa).torno([[abajo[1], y0], [arriba[1], y1]], n, o); p.pone(dentro).torno([[arriba[0], y1], [abajo[0], y0]], n, o); p.pone(lomo).torno([[arriba[1], y1], [arriba[0], y1]], n, o); p.pone(capa);
  for (const [a, d] of [[a0, 0], [a1, 1]]) { const q = (r, y) => [cos(a) * r, y, sin(a) * r], L = [q(abajo[0], y0), q(arriba[0], y1), q(arriba[1], y1), q(abajo[1], y0)]; p.tapa(d ? L.reverse() : L); }
}
/** Una tabla de la persiana, a lo largo de x, con su canto encendido adelante. `dos`: canto de los dos lados, para las que giran enteras. */
function tabla(p, l, w, { e = 0.13, dos = false } = {}) { p.pone('tabla').caja(-l / 2, -e / 2, -w / 2, l / 2, e / 2, w / 2, { sin: dos ? '' : 'y-' }); p.pone('canto'); for (const s of dos ? [-1, 1] : [1]) p.caja(-l / 2 - 0.02, -e / 2 - 0.05, min(s * (w / 2 - 0.02), s * (w / 2 + 0.12)), l / 2 + 0.02, e / 2 + 0.05, max(s * (w / 2 - 0.02), s * (w / 2 + 0.12)), { sin: '' }); }
/** Techo de persiana: `n` tablas paralelas al frente, con agua encendida entre medio. `gira`: cada una da vueltas sobre su eje mientras se trabaja. */
function persiana(p, [x0, z0, x1, z1], y, n, { gira = 0, alza = 0.42, hondo = 0.55, ancho = 0.92 } = {}) {
  const d = (z1 - z0) / n, cx = (x0 + x1) / 2; p.pone('agua', { tono: 0.35 }); llano(p, [x0, z0, x1, z1], y - hondo);
  for (let i = 0; i < n; i++) { const z = z0 + d * (i + 0.5), pon = () => p.en(lugar(cx, y, z, { gx: alza }), (o) => tabla(o, x1 - x0 - 0.1, d * ancho, { dos: !!gira })); if (gira) p.parte('trabaja', [cx, y, z], pon, { eje: 0, v: gira }); else pon(); }
}
/** Anillo parado, de frente a +z: chapa por fuera y una luz corrida por adentro. */
function anillo(p, x, y, z, r, g, d, { capa = 'tabla', n = 24, luz = true } = {}) { p.en(lugar(x, y, z, { gx: PI / 2 }), (o) => { o.pone(capa).torno([[r - g, -d], [r + g, -d], [r + g, d], [r - g, d], [r - g, -d]], n, { suave: 20 }); if (luz) o.pone('canto').torno([[r + g + 0.02, -d * 0.4], [r + g + 0.1, -d * 0.4], [r + g + 0.1, d * 0.4], [r + g + 0.02, d * 0.4]], n, { suave: 20 }); }); }
/** Canal recto de `a` a `b` ([x, z]): cordones de hormigón y agua encendida. */
function canal(p, a, b, y, w = 0.6, alto = 0.16) { const l = hypot(b[0] - a[0], b[1] - a[1]); p.en(lugar((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { gy: atan2(b[0] - a[0], b[1] - a[1]) }), (o) => { o.pone('hormigon', { tono: 1.1 }); for (const s of [-1, 1]) o.caja(s * (w / 2 + 0.09) - 0.09, 0, -l / 2, s * (w / 2 + 0.09) + 0.09, alto, l / 2); o.pone('agua'); llano(o, [-w / 2, -l / 2, w / 2, l / 2], 0.07); }); }
/** Caída de agua en dos escalones, mirando a +z. Nace a `y1` y termina a `y0`; `z`: cuánto sale abajo. */
function caida(p, w, y1, ym, y0, z) { const m = w / 2; p.pone('hormigon').caja(-m - 0.25, y0 - 0.4, -0.2, m + 0.25, ym - 0.05, z * 0.75); p.pone('cascada'); const L = [[0, y1], [z * 0.28, ym + 0.1], [z * 0.75 + 0.05, ym], [z, y0]]; p.en(lugar(0, 0, 0, { gy: -PI / 2 }), (o) => o.perfil([...L].map(([a, b]) => [a, b]), -m, m, { tapas: false, suave: 0 })); }

export const PLANOS = {
  /** El Centro: la Presa. Muro en medialuna con tres compuertas y tres caídas a una pileta redonda; al medio, la torre de mando con su anillo parado y la torreta arriba. */
  centro(p) {
    p.pone('piso').losa(17.5, 17.5, 0.35, { n: 9, chaflan: 2.2, borde: 'hormigon' }); const Z = 0.2, A = [PI - 0.42, 2 * PI + 0.42];
    p.en(lugar(0, 0, Z), (o) => {
      presa(o, A, [6.2, 8.35], [6.85, 7.95], 0.2, 7.9, { n: 24, lomo: 'piso' }); presa(o, [0.42, PI - 0.42], [6.2, 6.6], [6.2, 6.6], 0.2, 1.05, { n: 12, lomo: 'canto' }); o.pone('agua').torno([[6.3, 0.8], [0, 0.8]], 28);
      // la corona: tablas puestas como rayos. Desde arriba es el peine que dibuja la medialuna
      for (let i = 0; i < 17; i++) { const a = A[0] + 0.14 + ((A[1] - A[0] - 0.28) * i) / 16, c = [-0.86, 0, 0.86].some((q) => abs(a - 1.5 * PI - q) < 0.17); if (!c) o.en(lugar(cos(a) * 7.4, 8.02, sin(a) * 7.4, { gy: -a }), (q) => q.en(lugar(0, 0, 0, { gx: 0.2 }), (w) => tabla(w, 1.75, 1.16, { e: 0.2 }))); }
    });
    // tres compuertas que suben y bajan mientras se trabaja, cada una con su caída
    for (const q of [-0.86, 0, 0.86]) { const a = 1.5 * PI + q, L = lugar(cos(a) * 6.75, 0, Z + sin(a) * 6.75, { gy: atan2(-cos(a), -sin(a)) }); p.en(L, (o) => { o.pone('hormigon', { tono: 1.06 }); for (const s of [-1, 1]) o.caja(s * 1.35 - 0.26, 6.6, -1.35, s * 1.35 + 0.26, 9.5, 0.35); o.pone('tabla').caja(-1.75, 9.5, -1.45, 1.75, 9.75, 0.45); o.pone('canto').caja(-1.78, 9.52, 0.45, 1.78, 9.73, 0.56, { sin: '' }); caida(o, 2.1, 7.7, 4.3, 0.8, 1.35); }); p.parte('vaiven', [0, 0, 0], () => p.en(L, (o) => { o.pone('compuerta').cartel([-1.1, 7.6, 0.22], [1.1, 7.6, 0.22], [1.1, 9.2, 0.22], [-1.1, 9.2, 0.22]); o.pone('acero').caja(-1.1, 7.6, -0.05, 1.1, 9.2, 0.2, { sin: 'z+' }); }), { eje: 1, v: 0.28 }); }
    // cabezales del muro
    for (const s of [-1, 1]) { const x = s * 6.75, z = Z + 3.25; p.pone('hormigon', { tono: 1.05 }).tronco(cuadro([x - 1.15, z - 0.8, x + 1.15, z + 0.9]), [[0.2, 0], [8.6, 0.12]]); p.pone('tabla').caja(x - 1.2, 8.6, z - 0.85, x + 1.2, 8.85, z + 0.95); p.pone('canto').caja(x - 1.22, 8.62, z + 0.95, x + 1.22, 8.83, z + 1.06, { sin: '' }); p.pone('nivel').cartel([x - 0.4, 1.4, z + 0.95], [x + 0.4, 1.4, z + 0.95], [x + 0.4, 7.6, z + 0.84], [x - 0.4, 7.6, z + 0.84]); baliza(p, x, 8.85, z, 0.2); }
    // torre de mando: tambor, anillo parado, plataforma y torreta
    p.en(lugar(0, 0, Z), (o) => { o.pone('hormigon').torno([[2.35, 0.3], [2.35, 1.3], [1.95, 1.6], [1.7, 6.2]], 16, { suave: 30 }); o.pone('vidrio').torno([[1.95, 6.1], [2.05, 7.3]], 16); o.pone('tabla').torno([[1.75, 5.9], [2.1, 6], [2.1, 6.15]], 16, { suave: 20 }); o.pone('tabla').torno([[2.05, 7.3], [2.95, 7.9], [2.95, 8.3]], 16, { suave: 20 }); o.pone('canto').torno([[2.95, 8.05], [3.08, 8.05], [3.08, 8.35], [2.75, 8.35]], 16, { suave: 20 }); o.pone('acero').torno([[2.8, 8.32], [0, 8.32]], 16); }); anillo(p, 0, 4.8, Z, 3.75, 0.2, 0.5, { n: 28 });
    p.parte('torre', [0, 8.35, Z], () => p.en(lugar(0, 0, Z), (o) => { o.pone('tabla').tronco([[-1.05, -1.7], [1.05, -1.7], [1.6, -0.5], [1.3, 0.9], [0.7, 1.4], [-0.7, 1.4], [-1.3, 0.9], [-1.6, -0.5]], [[8.45, 0.15], [8.8, 0], [9.35, 0.05], [9.8, 0.5]]); o.pone('canto').tronco([[-1.05, -1.7], [1.05, -1.7], [1.6, -0.5], [1.3, 0.9], [0.7, 1.4], [-0.7, 1.4], [-1.3, 0.9], [-1.6, -0.5]], [[8.95, 0.02], [8.95, -0.07], [9.12, -0.07], [9.12, 0.02]], { sin: 'y-y+' }); o.pone('canto').en(lugar(0, 9.8, -0.4), (q) => q.torno([[0.55, 0], [0.55, 0.16], [0, 0.16]], 12, { suave: 20 })); }));
    p.parte('canon', [0, 8.35, Z], () => p.en(lugar(0, 0, Z), (o) => { for (const s of [-0.4, 0.4]) { o.pone('acero').barra([s, 9.1, 1], [s, 9.45, 3.8], 0.17, 7); o.pone('canto').barra([s, 9.17, 1.6], [s, 9.27, 2.4], 0.23, 7); o.pone('tabla').barra([s, 9.4, 3.4], [s, 9.48, 4.05], 0.25, 7); } })); p.boca(0, 9.5, 4.1);
    // pasarela con el portal, y a los lados el agua que sale para el frente
    p.pone('piso').caja(-1.25, 0.3, 1.9, 1.25, 1.12, 8.3); p.pone('canto'); for (const s of [-1, 1]) p.caja(s * 1.3 - 0.06, 1.0, 2, s * 1.3 + 0.06, 1.24, 8.3); p.pone('compuerta').cartel([-1.05, 1.12, Z + 2.38], [1.05, 1.12, Z + 2.38], [1.05, 3.6, Z + 1.98], [-1.05, 3.6, Z + 1.98]); p.pone('hormigon', { tono: 1.08 }); for (const s of [-1, 1]) p.tronco(cuadro([s * 1.95 - 0.42, 6.5, s * 1.95 + 0.42, 7.7]), [[0.3, 0], [4.3, 0.08]]); p.pone('tabla').en(lugar(0, 4.55, 7.1, { gx: 0.18 }), (o) => tabla(o, 5.4, 1.7, { e: 0.22 }));
    for (const s of [-1, 1]) { canal(p, [s * 3.6, 6.1], [s * 3.6, 8.7], 0.35, 1.1, 0.5); p.pone('cascada').cartel([s * 3.6 - 0.55, 0.4, 6.55], [s * 3.6 + 0.55, 0.4, 6.55], [s * 3.6 + 0.55, 0.85, 6.5], [s * 3.6 - 0.55, 0.85, 6.5]); }
    mastil(p, 7.05, 8.1, -3.4, 6, { ancho: 2.7, caida: 1.7, tela: 'estandarte', palo: 'acero', r: 0.1 });
  },

  /** Dos bloques de hormigón en escuadra, cada uno bajo una sola tabla grande; entre los dos pasa el canal y adelante queda un patio redondo. */
  vivienda(p) {
    p.pone('piso').losa(8.5, 8.5, 0.2, { n: 5, borde: 'hormigon' });
    const bloque = (x, z, gy, l, w, ha, hb) => p.en(lugar(x, 0, z, { gy }), (o) => { const m = w / 2, k = (hb - ha) / w; o.pone('ventana', { ajusta: true }).caja(-l / 2, 0.2, -m, l / 2, ha, m, { sin: 'y-y+' }); o.pone('hormigon').en(lugar(0, 0, 0, { gy: PI / 2 }), (q) => q.perfil([[-m, ha - 0.01], [-m, ha], [m, hb], [m, ha - 0.01]], -l / 2, l / 2, { cerrado: true, suave: 0 })); o.en(lugar(0, (ha + hb) / 2 + 0.16, 0, { gx: Math.atan(k) }), (q) => { tabla(q, l + 0.7, hypot(w, hb - ha) + 0.9, { e: 0.2 }); q.fino(() => { q.pone('tabla', { tono: 1.25 }); for (const a of [-0.3, 0, 0.3]) q.caja(l * a - 0.06, 0.1, -w / 2 - 0.3, l * a + 0.06, 0.2, w / 2 + 0.3); }); }); });
    bloque(-1.35, -1.95, 0, 4.7, 3.4, 3.1, 5.1); bloque(2.65, 0.9, -PI / 2, 4.6, 2.3, 2.6, 3.8);
    canal(p, [1.2, -4.1], [1.2, 4.2], 0.2, 0.42, 0.14); p.pone('compuerta').cartel([-2.3, 0.2, -0.22], [-0.9, 0.2, -0.22], [-0.9, 2.3, -0.22], [-2.3, 2.3, -0.22]); p.pone('acero').caja(0.7, 0.2, 1, 1.7, 0.42, 2);
    p.en(lugar(-1.75, 0, 2.1), (o) => { presa(o, [0.35, PI - 0.1], [1.75, 2.05], [1.75, 2.05], 0.15, 0.85, { n: 10, lomo: 'canto' }); o.pone('hormigon').torno([[0.8, 0.2], [0.8, 0.5], [0.62, 0.5], [0.62, 0.35]], 12, { suave: 20 }); o.pone('agua').torno([[0.65, 0.4], [0, 0.4]], 12); }); arbol(p, -3.5, 0.2, 1.6, 0.7, 6); tambor(p, 3.8, 0.2, -2.6, 'tabla', 0.36, 1); tambor(p, 3.1, 0.2, -3, 'acero', 0.36, 1); cajon(p, 2.4, 0.2, -3.5, 0.75, 0.3, 'acero');
  },

  /** Cuadros inundados entre canales en cruz, con la bomba y su rueda en el rincón del fondo. */
  huerta(p) {
    p.pone('hormigon').losa(11.7, 11.7, 0.14, { n: 5, hondo: 0.8, bisel: 0.2 }); const C = [-3.85, 0, 3.85];
    C.forEach((x, i) => C.forEach((z, j) => { if (i === 2 && j === 0) return; const R = [x - 1.62, z - 1.62, x + 1.62, z + 1.62]; p.pone('hormigon', { tono: 1.12 }).tronco(cuadro(R), [[0.1, 0], [0.55, 0], [0.55, 0.2], [0.35, 0.2]], { sin: 'y-y+' }); p.pone('arrozal'); llano(p, [R[0] + 0.18, R[1] + 0.18, R[2] - 0.18, R[3] - 0.18], 0.42); if ((i + j) % 2 === 0) { p.pone('hojas', { tono: 1.15 }); for (const q of [-0.95, 0, 0.95]) p.tronco(cuadro([x - 1.3, z + q - 0.24, x + 1.3, z + q + 0.24]), [[0.4, 0], [1, 0.14]]); } }));
    // los canales: agua encendida entre los cuadros
    p.pone('agua'); for (const q of [-1.925, 1.925]) { llano(p, [q - 0.26, -5.6, q + 0.26, 5.7], 0.2); llano(p, [-5.6, q - 0.26, 5.6, q + 0.26], 0.21); }
    // bomba: tambor de hormigón y la rueda parada que levanta el agua
    p.en(lugar(4, 0, -4), (o) => { o.pone('hormigon').torno([[1.5, 0.1], [1.4, 0.8], [1, 1], [0.95, 1.9]], 14, { suave: 25 }); o.pone('canto').torno([[1.02, 1.55], [1.02, 1.78]], 14); o.pone('tabla').torno([[1.25, 1.9], [1.25, 2.12], [0, 2.12]], 14, { suave: 20 }); }); p.pone('hormigon', { tono: 1.08 }); for (const s of [-1, 1]) p.tronco(cuadro([4 + s * 0.62 - 0.14, -4.35, 4 + s * 0.62 + 0.14, -3.65]), [[2, 0], [3.9, 0.12]]);
    p.parte('gira', [4, 3.6, -4], () => p.en(lugar(4, 3.6, -4, { gy: PI / 2 }), (o) => { anillo(o, 0, 0, 0, 1.4, 0.12, 0.34, { n: 18 }); o.pone('acero'); for (let i = 0; i < 6; i++) o.en(lugar(0, 0, 0, { gz: (i * PI) / 3 }), (q) => q.caja(0.15, -0.06, -0.3, 1.34, 0.06, 0.3, { sin: 'x+' })); o.en(lugar(0, 0, 0, { gx: PI / 2 }), (q) => q.torno([[0, -0.62], [0.2, -0.62], [0.2, 0.62], [0, 0.62]], 8)); }), { eje: 0, v: 0.9 }); p.pone('acero'); cano(p, [[3, 1.5, -4], [2.2, 1.5, -4], [1.93, 0.4, -4]], 0.2);
    for (const [x, z] of [[-5.55, 5.55], [5.55, 5.55], [-5.55, -5.55]]) mastil(p, x, 0, z, 2.6, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'acero', r: 0.05 });
  },

  /** Dos piletones abiertos y una cisterna alta con el nivel a la vista; adelante, el muelle con el montacargas. */
  deposito(p) {
    p.pone('piso').losa(8.5, 8.5, 0.2, { n: 5, borde: 'hormigon' });
    const pileta = (x, z, r, h) => p.en(lugar(x, 0.2, z), (o) => { o.pone('hormigon').torno([[r, 0], [r * 0.94, h]], 18); o.pone('canto').torno([[r * 0.94, h - 0.1], [r * 1.02, h - 0.06], [r * 1.02, h + 0.12], [r * 0.8, h + 0.12]], 18, { suave: 20 }); o.pone('hormigon', { tono: 0.9 }).torno([[r * 0.8, h + 0.12], [r * 0.8, h - 0.45]], 18); o.pone('agua').torno([[r * 0.82, h - 0.32], [0, h - 0.32]], 18); o.pone('acero').caja(-r * 0.85, h + 0.12, -0.16, r * 0.85, h + 0.24, 0.16); o.en(lugar(0, h + 0.24, 0), (q) => q.torno([[0.3, 0], [0.26, 0.35], [0, 0.35]], 8, { suave: 20 })); o.pone('nivel').cartel([-0.28, 0.3, r + 0.03], [0.28, 0.3, r + 0.03], [0.28, h - 0.35, r * 0.95 + 0.04], [-0.28, h - 0.35, r * 0.95 + 0.04]); });
    pileta(1.95, -2.2, 1.85, 2.7); pileta(-2.35, 2.15, 1.55, 1.9);
    p.en(lugar(-2.3, 0.2, -2.2), (o) => { o.pone('hormigon').torno([[1.75, 0], [1.75, 0.7], [1.5, 0.9], [1.5, 5.6]], 18, { suave: 25 }); for (const y of [2.1, 3.7]) o.pone('acero').torno([[1.5, y], [1.6, y + 0.05], [1.6, y + 0.3], [1.5, y + 0.35]], 18, { suave: 20 }); o.pone('tabla').torno([[1.5, 5.5], [1.95, 5.8], [1.95, 6.1], [0.5, 6.45], [0, 6.45]], 18, { suave: 20 }); o.pone('canto').torno([[1.95, 5.84], [2.05, 5.84], [2.05, 6.06], [1.95, 6.06]], 18, { suave: 20 }); o.pone('nivel').cartel([-0.36, 1.1, 1.53], [0.36, 1.1, 1.53], [0.36, 5.3, 1.53], [-0.36, 5.3, 1.53]); }); p.en(lugar(-2.3, 7.05, -2.2, { gy: 0.6 }), (o) => anillo(o, 0, 0, 0, 0.55, 0.1, 0.12, { n: 12, luz: false }));
    p.pone('acero'); cano(p, [[-0.8, 1.2, -2.2], [0.2, 1.2, -2.2]], 0.2); cano(p, [[-2.35, 1.1, -0.6], [-2.35, 1.1, 0.7]], 0.2);
    // muelle: la plataforma sube y baja entre dos guías, bajo una tabla
    p.pone('hormigon', { tono: 1.06 }).caja(0.2, 0.15, 0.7, 3.95, 0.8, 3.95, { bisel: 0.08 }); canal(p, [0.0, 0.5], [0.0, 4.15], 0.2, 0.3, 0.12); cajon(p, 0.95, 0.8, 1.5, 0.9, 0.1, 'acero'); cajon(p, 0.95, 0.8, 2.6, 0.8, 0.5, 'tabla'); cajon(p, 1, 0.8, 3.4, 0.7, 0.2, 'acero'); p.pone('acero'); for (const z of [1.1, 3.6]) p.caja(3.45, 0.8, z - 0.12, 3.7, 4.1, z + 0.12); p.en(lugar(3, 4.2, 2.35, { gz: -0.16 }), (o) => o.en(lugar(0, 0, 0, { gy: PI / 2 }), (q) => tabla(q, 3.2, 1.7, { e: 0.16 })));
    p.parte('vaiven', [0, 0, 0], () => { p.pone('tabla').caja(1.8, 1.95, 1.35, 3.5, 2.1, 3.35, { sin: '' }); p.pone('acero').caja(2.1, 2.1, 1.7, 3, 2.8, 3, { bisel: 0.08 }); p.pone('canto').caja(2.08, 2.35, 1.68, 3.02, 2.5, 3.02); }, { eje: 1, v: 0.85 });
  },

  /** Una presa de contrafuertes, baja y larga: costillas al frente bajo una sola tabla de visera y, en la azotea, cuatro vertederos redondos en fila con su rueda, que gira cuando se entrena.
   * No lleva persiana: con el mismo techo que la Fábrica, desde arriba no se sabía cuál era cuál. */
  cuartel(p) {
    p.pone('piso').losa(11.5, 11.5, 0.22, { n: 7, borde: 'hormigon' }); const yo = 4.5, frente = (y) => 0.54 - (0.3 * (y - 0.2)) / (yo - 0.2);
    p.pone('hormigon', { tono: 1.04 }).tronco(cuadro([-5.45, -5.45, 5.45, 0.5]), [[0.2, 0], [yo, 0.3]], { sin: 'y-y+' }); p.pone('ventana', { ajusta: true }); for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-4.75, -2.3] : [2.3, 4.75]; p.cartel([a, 0.6, frente(0.6)], [b, 0.6, frente(0.6)], [b, 3.9, frente(3.9)], [a, 3.9, frente(3.9)]); }
    // las costillas, con su filo encendido, y la visera
    p.en(lugar(0, 0, 0, { gy: PI / 2 }), (o) => { for (const x of [-5.4, -4.15, -2.9, 2.4, 3.65, 4.9]) { o.pone('hormigon', { tono: 1.1 }).perfil([[-1.75, 0.2], [-1.75, 0.8], [-0.4, 4.4], [0.3, 4.4], [0.3, 0.2]], x, x + 0.5, { cerrado: true, suave: 0 }); o.pone('canto').perfil([[-1.79, 0.82], [-0.43, 4.43]], x + 0.15, x + 0.35, { tapas: false, suave: 0 }); } });
    p.en(lugar(0, 4.74, 0.92, { gx: 0.36 }), (o) => tabla(o, 11.1, 1.5, { e: 0.2 }));
    // la azotea: piso oscuro, pretil claro, un canal a lo largo y los vertederos, que desaguan en él
    p.pone('piso', { tono: 0.72 }); llano(p, [-5.1, -5.1, 5.1, 0.2], yo); p.pone('hormigon', { tono: 1.14 }).tronco(cuadro([-5.15, -5.15, 5.15, 0.2]), [[yo - 0.1, 0], [yo - 0.1, -0.14], [yo + 0.42, -0.14], [yo + 0.42, 0.22], [yo, 0.22]], { sin: 'y-y+' }); canal(p, [-4.85, -0.75], [4.85, -0.75], yo, 0.62, 0.2);
    for (const x of [-3.72, -1.24, 1.24, 3.72]) { p.pone('agua'); llano(p, [x - 0.3, -2.3, x + 0.3, -1.1], yo + 0.06); p.en(lugar(x, yo, -3.2), (o) => { o.pone('tabla', { tono: 1.15 }).torno([[1.16, 0], [1.16, 0.62], [0.94, 0.62], [0.94, 0.3]], 14, { suave: 20 }); o.pone('canto').torno([[1.19, 0.5], [1.19, 0.68], [1.02, 0.68]], 14, { suave: 20 }); o.pone('cascada').torno([[0.95, 0.44], [0, 0.3]], 14); });
      p.parte('trabaja', [x, yo, -3.2], () => p.en(lugar(x, yo, -3.2), (o) => { o.pone('tabla').torno([[0.24, 0.32], [0.18, 0.72], [0, 0.76]], 7, { suave: 30 }); for (let i = 0; i < 5; i++) o.en(lugar(0, 0, 0, { gy: i * PI * 0.4 }), (q) => q.caja(0.12, 0.46, -0.07, 0.9, 0.6, 0.07, { sin: 'x-y-' })); }), { eje: 1, v: 2.4 }); }
    // la boca: un anillo parado con la compuerta adentro
    p.pone('hormigon', { tono: 1.05 }).caja(-2.3, 0.2, 0.3, 2.3, 3.4, 2.5, { bisel: 0.2 }); anillo(p, 0, 2.15, 2.6, 1.95, 0.24, 0.42, { n: 22 }); p.pone('compuerta').cartel([-1.35, 0.25, 2.56], [1.35, 0.25, 2.56], [1.35, 3.35, 2.56], [-1.35, 3.35, 2.56]); baliza(p, -2.05, 3.4, 2.2); baliza(p, 2.05, 3.4, 2.2);
    p.en(lugar(0, 0, 0.55), (o) => { for (const [a, b] of [[0.16, PI / 2 - 0.42], [PI / 2 + 0.42, PI - 0.16]]) presa(o, [a, b], [4.75, 5.25], [4.8, 5.15], 0.15, 1.1, { n: 8, lomo: 'canto' }); }); for (const s of [-1, 1]) canal(p, [s * 3, 0.8], [s * 3, 4.4], 0.22, 0.4, 0.12);
    mastil(p, 4, 0.2, 4.35, 6.8, { ancho: 1.9, caida: 1.3, tela: 'estandarte', palo: 'acero' }); cajon(p, -4.1, 0.22, 2.6, 0.9, 0.2, 'acero'); cajon(p, -4, 0.22, 3.5, 0.7, 0.7, 'tabla');
  },

  /** Esclusa: la nave de tablas suelta el vehículo a una cámara con agua a los costados, entre la compuerta que sube y las dos hojas del frente. */
  fabrica(p) {
    p.pone('piso').losa(14.5, 14.5, 0.22, { n: 8, borde: 'hormigon' });
    // la nave: dos muros gruesos, el fondo y seis tablas
    for (const [a, b] of [[-7, -5.7], [4, 5.3]]) { p.en(lugar(0, 0, 0, { gy: PI / 2 }), (o) => { o.pone('hormigon', { tono: 1.02 }).perfil([[-3, 0.2], [-3, 1.5], [-1.5, 6.2], [-0.8, 6.7], [6.2, 6.7], [6.95, 5.9], [6.95, 0.2]], a, b, { cerrado: true, suave: 0 }); o.pone('cascada').perfil([[-3.03, 1.55], [-1.54, 6.25], [-0.82, 6.76], [6.2, 6.76]], a + 0.42, b - 0.42, { tapas: false, suave: 0 }); o.pone('hormigon', { tono: 1.12 }); for (const q of [a + 0.3, b - 0.3]) o.perfil([[-1.56, 6.2], [-0.84, 6.9], [6.2, 6.9], [6.2, 6.7], [-0.8, 6.7]], q - 0.1, q + 0.1, { cerrado: true, suave: 0 }); }); }
    p.pone('ventana', { ajusta: true }).cartel([4, 0.2, -6.9], [-5.7, 0.2, -6.9], [-5.7, 5.2, -6.9], [4, 5.2, -6.9]); p.pone('hormigon').caja(-5.7, 5.2, -6.9, 4, 5.5, -6.3); persiana(p, [-5.65, -6.4, 3.95, 0.9], 5.95, 6, { gira: 0.7, hondo: 0.9, ancho: 0.95 });
    p.pone('acero', { tono: 0.25 }).cartel([-5.7, 0.25, -0.6], [4, 0.25, -0.6], [4, 5.2, -0.6], [-5.7, 5.2, -0.6]); p.pone('hormigon', { tono: 1.08 }).caja(-5.7, 4.9, 0.7, 4, 5.5, 1.7, { sin: '' }); p.parte('vaiven', [0, 0, 0], () => { p.pone('compuerta').cartel([-5.6, 3.5, 1.55], [-0.85, 3.5, 1.55], [-0.85, 6.7, 1.55], [-5.6, 6.7, 1.55]); p.cartel([-0.85, 3.5, 1.55], [3.9, 3.5, 1.55], [3.9, 6.7, 1.55], [-0.85, 6.7, 1.55]); p.pone('acero').caja(-5.6, 3.5, 1.3, 3.9, 6.7, 1.53, { sin: 'z+' }); }, { eje: 1, v: 0.45 });
    // cisterna de empuje: lo más alto, con el nivel a la vista
    p.en(lugar(6.05, 0.2, -5.3), (o) => { o.pone('hormigon').torno([[1.15, 0], [1.1, 7.6]], 14); o.pone('canto'); for (const y of [2.4, 5]) o.torno([[1.12, y], [1.22, y + 0.04], [1.22, y + 0.24], [1.12, y + 0.28]], 14, { suave: 20 }); o.pone('tabla').torno([[1.1, 7.5], [1.45, 7.8], [1.45, 8.1], [0.4, 8.5], [0, 8.5]], 14, { suave: 20 }); o.pone('nivel').cartel([-0.32, 0.9, 1.17], [0.32, 0.9, 1.17], [0.32, 7.2, 1.14], [-0.32, 7.2, 1.14]); }); p.pone('acero').caja(5.4, 0.2, -3.8, 6.9, 2.2, -1.6, { bisel: 0.2 }); cano(p, [[6.1, 1.5, -1.7], [6.1, 1.5, 0.4], [5.2, 1.5, 0.4]], 0.24);
    // la cámara: muros bajos, agua a los dos lados y las hojas del frente, abiertas
    for (const s of [-1, 1]) { const x = s * 6.55; p.pone('hormigon', { tono: 1.08 }).caja(x - 0.5, 0.2, 3, x + 0.5, 1.3, 7.05, { bisel: 0.08 }); p.pone('canto').caja(x - s * 0.5 - 0.06, 1.1, 3, x - s * 0.5 + 0.06, 1.36, 7.05); p.pone('agua'); llano(p, [min(s * 3.1, s * 6.1), 2, max(s * 3.1, s * 6.1), 7.1], 0.34); p.en(lugar(s * 6, 0.25, 6.85, { gy: s > 0 ? PI - 0.5 : 0.5 }), (o) => { o.pone('acero').caja(0, 0, -0.14, 2.6, 1.5, 0.14); o.pone('canto').caja(0, 1.48, -0.18, 2.6, 1.66, 0.18); }); }
    p.parte('vaiven', [0, 0, 0], () => { p.pone('acero'); for (const s of [-1, 1]) { p.caja(s * 6.55 - 0.2, 1.3, 4.1, s * 6.55 + 0.2, 4.6, 4.5); p.caja(s * 6.55 - 0.2, 1.3, 5.4, s * 6.55 + 0.2, 4.6, 5.8); } p.pone('tabla').caja(-6.95, 4.6, 4.2, 6.95, 5.15, 5.7, { sin: '' }); p.pone('canto').caja(-6.97, 4.7, 5.7, 6.97, 5.05, 5.82, { sin: '' }); p.pone('acero').caja(-0.9, 4.1, 4.3, 0.9, 5.4, 5.6, { sin: '' }); p.barra([0, 2.3, 4.95], [0, 4.2, 4.95], 0.07, 4); p.pone('tabla').caja(-0.5, 2, 4.55, 0.5, 2.35, 5.35, { sin: '' }); }, { eje: 2, v: 0.7 });
    p.pone('hormigon', { tono: 1.1 }).caja(-2.9, 0.2, 2, 2.9, 0.5, 7.05); p.pone('acero', { tono: 0.4 }); for (const z of [4.1, 5.45]) p.caja(-2.2, 0.5, z, 2.1, 1.15, z + 0.65, { bisel: 0.12 }); p.pone('tabla').tronco([[-2, 4.25], [1.7, 4.25], [2.3, 5.1], [1.7, 5.95], [-2, 5.95]], [[0.95, 0], [1.6, 0.35]]); p.pone('canto').en(lugar(-0.4, 1.55, 5.1), (o) => o.torno([[0.7, 0], [0.6, 0.32], [0, 0.32]], 8, { suave: 0 })); baliza(p, -6.35, 6.79, 1.1, 0.2); baliza(p, 4.65, 6.79, 1.1, 0.2);
  },

  /** Una turbina parada sobre su pileta en medialuna: el anillo está quieto y las paletas giran cuando se investiga. */
  arsenal(p) {
    p.pone('piso').losa(11.5, 11.5, 0.25, { n: 7, chaflan: 2.6, borde: 'hormigon' }); const Z = -1, Y = 4.95;
    p.en(lugar(0, 0, Z), (o) => { presa(o, [PI - 0.5, 2 * PI + 0.5], [3.7, 4.55], [3.8, 4.35], 0.2, 2.9, { n: 20, lomo: 'canto', dentro: 'hormigon' }); presa(o, [0.5, PI - 0.5], [3.7, 4.05], [3.7, 4.05], 0.2, 0.85, { n: 10, lomo: 'canto' }); o.pone('agua').torno([[3.75, 0.62], [0, 0.62]], 20); });
    anillo(p, 0, Y, Z, 3.6, 0.32, 0.8, { capa: 'hormigon', n: 26 }); p.en(lugar(0, Y, Z, { gx: PI / 2 }), (o) => { o.pone('tabla'); for (const y of [-0.92, 0.8]) o.torno([[3.2, y], [3.98, y], [3.98, y + 0.12], [3.2, y + 0.12], [3.2, y]], 26, { suave: 20 }); }); p.pone('hormigon', { tono: 1.05 }).tronco(cuadro([-0.8, Z - 2.9, 0.8, Z - 0.9]), [[0.2, 0], [Y + 0.6, 0.25]]); for (const s of [-1, 1]) p.tronco(cuadro([s * 2.5 - 0.5, Z - 0.9, s * 2.5 + 0.5, Z + 0.9]), [[0.5, 0], [2.7, 0.15]]);
    p.parte('trabaja', [0, Y, Z], () => p.en(lugar(0, Y, Z), (o) => { for (let i = 0; i < 9; i++) o.en(lugar(0, 0, 0, { gz: (i * 2 * PI) / 9 }), (q) => q.en(lugar(0, 1.95, 0, { gy: 0.62 }), (w) => { w.pone(i % 3 ? 'acero' : 'canto').tronco([[-0.42, -0.07], [0.42, -0.07], [0.42, 0.07], [-0.42, 0.07]].map(([a, b]) => [a, b]), [[-1.35, 0], [1.2, 0]], { sin: '' }); })); o.pone('tabla').en(lugar(0, 0, 0, { gx: PI / 2 }), (q) => q.torno([[0, -0.75], [0.8, -0.6], [0.8, 0.5], [0.45, 0.95], [0, 1.1]], 12, { suave: 30 })); }), { eje: 2, v: 1.7 });
    // dos torres de vidrio adelante y la pasarela al medio
    for (const s of [-1, 1]) p.en(lugar(s * 3.95, 0.2, 3.55), (o) => { o.pone('hormigon').torno([[1.4, 0], [1.4, 1.1], [1.2, 1.3]], 14, { suave: 25 }); o.pone('vidrio').torno([[1.15, 1.25], [1.15, 2.7]], 14); o.pone('tabla').torno([[1.15, 2.65], [1.5, 2.85], [1.5, 3.1], [0.4, 3.35], [0, 3.35]], 14, { suave: 20 }); o.pone('canto').torno([[1.5, 2.88], [1.6, 2.88], [1.6, 3.07], [1.5, 3.07]], 14, { suave: 20 }); }); baliza(p, -3.95, 3.55, 3.55, 0.18); baliza(p, 3.95, 3.55, 3.55, 0.18);
    p.pone('hormigon', { tono: 1.08 }).caja(-1.5, 0.2, 2.7, 1.5, 2.7, 4.3, { bisel: 0.15 }); p.pone('compuerta').cartel([-1.05, 0.25, 4.33], [1.05, 0.25, 4.33], [1.05, 2.25, 4.33], [-1.05, 2.25, 4.33]); p.en(lugar(0, 2.85, 3.6, { gx: 0.2 }), (o) => tabla(o, 3.4, 2, { e: 0.16 })); for (const s of [-1, 1]) { canal(p, [s * 2.05, 2.4], [s * 2.05, 5.7], 0.25, 0.42, 0.14); p.pone('acero'); cano(p, [[s * 4.3, 0.8, -2.2], [s * 4.95, 0.8, 0.6], [s * 4.2, 0.8, 2.6]], 0.2); }
  },

  /** Plato de aterrizaje rodeado por una pileta en ronda; atrás, la torre de tambor con su cabina encendida y un hangar de tres tablas. */
  pista(p) {
    p.pone('piso').losa(14.5, 14.5, 0.3, { n: 8, chaflan: 1.4, borde: 'hormigon' }); p.en(lugar(-0.9, 0, 1.05), (o) => {
      o.pone('hormigon').torno([[6.25, 0.2], [6.15, 0.95]], 28); o.pone('canto').torno([[6.15, 0.9], [6.24, 0.95], [6.24, 1.1], [5.9, 1.1], [5.9, 0.8]], 28, { suave: 20 }); o.pone('hormigon').torno([[5.9, 0.95], [5.9, 0.6]], 28); o.pone('agua').torno([[5.95, 0.72], [4.75, 0.72]], 28); o.pone('hormigon', { tono: 1.1 }).torno([[4.85, 0.5], [4.85, 1.02], [4.55, 1.05]], 28, { suave: 20 });
      const q = (a, r) => o.v([cos(a) * r, 1.05, sin(a) * r], [0.5 + cos(a) * r / 9.2, 0.5 + sin(a) * r / 9.2]); o.pone('plato'); for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * PI, b = ((i + 1) / 28) * 2 * PI; o.t(q(0, 0), q(b, 4.6), q(a, 4.6), 0); } ronda(8, (a) => baliza(p, sin(a) * 6.05, 1.1, cos(a) * 6.05, 0.17), 0.39); o.pone('piso').caja(-0.9, 0.3, 4.6, 0.9, 1.06, 6.35); });
    const X = 5.3, W = -5.1; p.en(lugar(X, 0, W), (o) => { o.pone('hormigon').torno([[1.45, 0.2], [1.4, 0.8], [0.95, 1.2], [0.85, 4.5]], 14, { suave: 25 }); o.pone('tabla').torno([[0.85, 4.4], [1.75, 5], [1.75, 5.25]], 14, { suave: 20 }); o.pone('vidrio').torno([[1.62, 5.2], [1.72, 6.25]], 14); o.pone('tabla').torno([[1.72, 6.2], [2.05, 6.35], [2.05, 6.55], [0.5, 6.85], [0, 6.85]], 14, { suave: 20 }); o.pone('canto').torno([[2.05, 6.37], [2.15, 6.37], [2.15, 6.53], [2.05, 6.53]], 14, { suave: 20 }); o.pone('nivel').cartel([-0.26, 1.5, 0.98], [0.26, 1.5, 0.98], [0.26, 4.2, 0.92], [-0.26, 4.2, 0.92]); }); p.parte('gira', [X, 7.6, W], () => anillo(p, X, 7.6, W, 0.72, 0.1, 0.14, { n: 14 }), { eje: 1, v: 0.8 });
    p.pone('ventana', { ajusta: true }).caja(-6.95, 0.25, -6.95, -0.9, 2.6, -3.95, { sin: 'y-y+' }); p.pone('compuerta').cartel([-5.6, 0.3, -3.9], [-2.2, 0.3, -3.9], [-2.2, 2.35, -3.9], [-5.6, 2.35, -3.9]); persiana(p, [-6.95, -6.95, -0.9, -3.95], 3.05, 3, { hondo: 0.42 }); for (const x of [-7, -0.95]) p.pone('hormigon', { tono: 1.08 }).caja(x - 0.02, 2.5, -6.95, x + 0.12, 3.5, -3.9, { sin: '' });
    tambor(p, 0.9, 0.3, -5.6, 'tabla', 0.42, 1.1); tambor(p, 1.9, 0.3, -5.9, 'acero', 0.42, 1.1); tambor(p, 1.2, 0.3, -6.5, 'acero', 0.42, 1.1); mastil(p, 6.6, 0.3, -2.7, 4.6, { ancho: 1.4, caida: 0.8, tela: 'bando', palo: 'acero', r: 0.06 });
  },

  /** Boya de hormigón: ancha abajo, cintura encendida y la ametralladora en la copa. */
  nido(p, { arma }) {
    p.pone('piso').losa(5.4, 5.4, 0.2, { n: 3, chaflan: 1.2, borde: 'hormigon' }); const y = 2.7; p.pone('hormigon').torno([[2.3, 0.15], [2.25, 0.55], [1.3, 1.15], [1.2, 1.55]], 16, { suave: 25 }); p.pone('canto').torno([[1.24, 1.5], [1.34, 1.55], [1.34, 1.8], [1.24, 1.85]], 16, { suave: 20 }); p.pone('hormigon', { tono: 1.06 }).torno([[1.2, 1.8], [2.1, 2.45], [2.1, y]], 16, { suave: 25 }); p.pone('acero').torno([[2.1, y], [0, y]], 16);
    ronda(4, (a) => presa(p, [a + 0.16, a + PI / 2 - 0.16], [1.78, 2.12], [1.72, 1.98], y, y + 0.68, { n: 5, capa: 'tabla', lomo: 'canto' })); p.pone('tabla'); ronda(4, (a) => p.en(lugar(0, 0, 0, { gy: a }), (o) => o.perfil([[1.0, 0.2], [2.45, 0.2], [2.1, 0.95], [1.5, 1.35], [1.9, 2.2], [1.1, 2.2]], -0.13, 0.13, { cerrado: true, suave: 0 })), PI / 4); p.pone('compuerta').en(lugar(0, 0, 0), (o) => o.cartel([-0.45, 0.3, 2.28], [0.45, 0.3, 2.28], [0.4, 1.25, 1.36], [-0.4, 1.25, 1.36])); arma('mg', [0, y, 0], 1.75);
  },

  /** Media presa chica: muro en medialuna con su corona de tablas, pileta al frente y el obús en el medio. */
  canon(p, { arma }) {
    p.pone('piso').losa(5.7, 5.7, 0.15, { n: 3, chaflan: 1.2, borde: 'hormigon' }); p.pone('hormigon').torno([[2.05, 0.1], [2, 0.9]], 16); p.pone('acero').torno([[2, 0.9], [0, 0.9]], 16); const A = [PI - 0.5, 2 * PI + 0.5]; presa(p, A, [2.1, 2.8], [2.25, 2.68], 0.1, 1.55, { n: 14, lomo: 'piso' });
    for (let i = 0; i < 11; i++) { const a = A[0] + 0.14 + ((A[1] - A[0] - 0.28) * i) / 10; p.en(lugar(cos(a) * 2.46, 1.72, sin(a) * 2.46, { gy: -a }), (q) => q.en(lugar(0, 0, 0, { gx: 0.4 }), (w) => tabla(w, 0.72, 0.62, { e: 0.09 }))); }
    presa(p, [0.5, PI - 0.5], [2.55, 2.8], [2.55, 2.8], 0.1, 0.5, { n: 8, lomo: 'canto' }); p.pone('agua').torno([[2.6, 0.38], [2, 0.38]], 10, { arco: PI - 1, desde: 0.5 }); for (const s of [-1, 1]) { p.pone('hormigon', { tono: 1.08 }).tronco(cuadro([s * 2.25 - 0.36, 1, s * 2.25 + 0.36, 1.75]), [[0.1, 0], [1.9, 0.06]]); p.pone('canto').caja(s * 2.25 - 0.36, 1.9, 1, s * 2.25 + 0.36, 2.02, 1.75); } arma('obus', [0, 0.95, 0], 1.2);
  },
};

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): torre redonda de hormigón con la galería de vidrio y el plato de acero. Medidas a ojo. */
export const REMATE = (o) => { o.pone('hormigon').cilindro(1.45, 0, 3.3, 10, { r1: 1.3 }); o.pone('vidrio').cilindro(1.5, 3.3, 4.3, 10, { r1: 1.62 }); o.pone('acero').torno([[1.62, 4.3], [2.05, 4.42], [2.05, 4.55], [0.5, 4.95], [0, 5.0]], 10); o.pone('acero').barra([0, 4.95, 0], [0, 6.3, 0], 0.05, 4); o.pone('nivel').cartel([-0.4, 0.9, 1.44], [0.4, 0.9, 1.44], [0.4, 2.9, 1.34], [-0.4, 2.9, 1.34]); };

/**
 * La esclusa de los canales, en tres piezas sueltas (src/vista/propio/SHD.js las planta: una donde el agua sale del Centro y otra cada tres tramos). El origen, en el eje del canal; el agua corre hacia +z.
 *   pilar   dos machones de hormigón con capa jade, a los costados de la zanja: por el medio pasa hasta un Tanque
 *   sello   la tapa redonda de arriba de cada machón, con la onda en relieve. Va en `canto`, que toma el color que le pidan: bronce, y con luz cuando corre
 *   hoja    media compuerta, con la bisagra en el origen: abierta queda contra la orilla; cerrada, hace cuña contra la corriente
 */
const ORILLA = 3.95;                                   // metros del eje del canal al medio de cada machón
export const PROPIOS = {
  pilar(p) {
    for (const s of [-1, 1]) {
      const x = s * ORILLA; p.pone('hormigon', { tono: 1.08 }).tronco(cuadro([x - 0.78, -0.95, x + 0.78, 0.95]), [[-0.5, 0], [0.5, 0], [0.62, 0.16], [1.75, 0.2]], { sin: 'y-' }); p.pone('tabla').tronco(cuadro([x - 0.78, -0.95, x + 0.78, 0.95]), [[1.75, 0.08], [2, 0.08], [2.08, 0.18]], { sin: '' });
      p.pone('hormigon', { tono: 0.95 }); for (const z of [-1, 1]) p.en(lugar(x + s * 0.05, 0.1, z * 1.5), (o) => o.tronco(cuadro([-0.4, -0.62, 0.4, 0.62]), [[-0.4, 0], [0.28, 0], [0.36, 0.08]], { sin: 'y-' }));
      p.pone('acero').barra([x - s * 0.72, 0.1, 0], [x - s * 0.72, 1.7, 0], 0.13, 6);
    }
  },
  sello(p) { for (const s of [-1, 1]) p.en(lugar(s * ORILLA, 2.08, 0), (o) => { o.pone('canto', { tono: 0.8 }).torno([[0.86, 0], [0.86, 0.16], [0.7, 0.2]], 16, { suave: 25 }); o.pone('canto', { tono: 0.5 }).torno([[0.7, 0.2], [0.66, 0.13], [0, 0.13]], 16, { suave: 10 }); o.pone('canto', { tono: 1.15 }); for (const k of [-0.28, 0, 0.28]) for (let i = 0; i < 4; i++) { const a = -0.48 + i * 0.24, y = (q) => k + 0.08 * sin(q * 6.6); o.barra([a, 0.17, y(a)], [a + 0.24, 0.17, y(a + 0.24)], 0.055, 4, { puntas: false }); } }); },
  hoja(p) { p.pone('compuerta').caja(0, 0.02, -0.09, 3.2, 1.45, 0.09, { sin: 'y-' }); p.pone('tabla').caja(-0.02, 1.45, -0.16, 3.24, 1.62, 0.16, { sin: '' }); p.pone('acero'); for (const z of [-0.14, 0.14]) p.barra([0.1, 0.2, z], [3.05, 1.3, z], 0.06, 4); },
};
