/**
 * Edificios de Roma. Un campamento que decidió quedarse: anillo cuadrado con el patio abierto al medio y una torre en cada esquina, con remate corrido. De abajo para arriba, siempre lo mismo: zócalo de
 * hierro oscuro, muro de travertino, cornisa de bronce; y arriba de las torres, lo que dice qué año es: paneles que escuchan, enfriadores, reflectores.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs NRE --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs NRE,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs NRE                                  todo, a public/edificios
 */
import { arbol, azar, baliza, cajon, cano, escalera, lugar, mastil, ronda, tambor, techo, ventilador } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, sqrt, PI } = Math;

// TEJA, techos color vino, que vierten hacia adentro; VINO, hierro pintado; BRONCE, remates y cornisas: es lo que dibuja cada edificio visto de arriba
const TEJA = hex(0x7a3029), VINO = hex(0x541d25), BRONCE = hex(0xb08b4c);

/** Lajas de muchos lados: a qué distancia queda el borde más cercano, y cuál es. Empalma cada `n` celdas de `m` metros. */
const lajas = (x, y, m, n, s) => { const X = x / m, Y = y / m, i0 = floor(X), j0 = floor(Y); let a = 9, b = 9, t = 0; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const I = mod(i, n), J = mod(j, n), d = hypot(i + 0.15 + dado(I, J, s) * 0.7 - X, j + 0.15 + dado(I, J, s + 1) * 0.7 - Y); if (d < a) { b = a; a = d; t = dado(I, J, s + 2); } else if (d < b) b = d; } return { d: ((b - a) * m) / 2, t }; };
/** Travertino: vetas acostadas, huequitos y la mancha de la lluvia. Las juntas apenas se ven: marcadas, eran ladrillos de juguete, y el blanco parejo, tiza. */
const sillar = (x, y, px, py, s = 3) => { const g = grilla(x, y, px, py, 0.5), k = dado(g.i, g.j, s), v = nubes(x, y, 6, 22, s), h = suave(0.66, 0.78, nubes(x, y, 24, 60, s + 4)), m = suave(0.5, 0.85, nubes(x, y, 5, 5, s + 7)); return { g, c: por(mezcla(mezcla(mezcla(hex(0xe2d3b4), hex(0xfaf3e3), suave(0.2, 0.8, v * 0.55 + k * 0.45)), hex(0x8d7758), h * 0.28), hex(0xb7a07a), m * 0.32), 1 - linea(g.d, 0.012) * 0.2), h: suave(0, 0.03, g.d) * 0.006 - h * 0.008 }; };
/**
 * Pinturas: nombre: [metros que mide, (x, y) => ({ c: color, h: relieve en metros, r: aspereza, b: 1 donde va el color de la facción, e: luz propia })]. Hasta 14, más las dos de las armas; entre todos los edificios.
 * Los metros tienen que ser múltiplo de lo que se repita adentro, así empalma. Las de COMUN (obra, tierra, trigo, hojas, tablon, cano, bolsa, algas, bando…) ya están: se usan por su nombre, sin ponerlas acá.
 */
export const PINTURAS = {
  travertino: [4, (x, y) => { const s = sillar(x, y, 2, 1); return { c: s.c, h: s.h, r: 0.9 }; }],
  // tejas planas con canaleta: el lomo redondo va en la dirección del agua, y eso es lo que se lee de arriba
  teja: [2, (x, y) => { const u = mod(x, 0.5) / 0.5, l = abs(u - 0.5) < 0.24 ? sqrt(max(0, 1 - ((u - 0.5) / 0.24) ** 2)) : 0, v = mod(y, 0.5) / 0.5, t = dado(floor(x / 0.5), floor(y / 0.5), 5), n = nubes(x, y, 7, 7, 2); return { c: por(mezcla(mezcla(hex(0x5c231f), TEJA, 0.35 + t * 0.6), hex(0xb06a54), n * 0.34), (0.72 + l * 0.42) * (1 - suave(0.86, 1, v) * 0.4)), h: l * 0.12 + v * 0.04, r: 0.85 }; }],
  basalto: [6, (x, y) => { const g = lajas(x, y, 1, 6, 11), n = nubes(x, y, 20, 20, 3), j = 1 - suave(0.03, 0.09, g.d); return { c: mezcla(por(mezcla(hex(0x2f2d30), hex(0x5a554f), g.t * 0.7 + n * 0.4), 0.95), hex(0x8f8166), j * 0.55), h: suave(0.02, 0.12, g.d) * 0.06, r: 0.8 }; }],
  // piedra lisa de columnas y pretiles, un tono más clara que el muro
  marmol: [2, (x, y) => { const n = nubes(x, y, 4, 14, 9), v = 1 - suave(0, 0.05, abs(nubes(x, y, 4, 4, 12) - 0.5)); return { c: mezcla(mezcla(hex(0xf7eeda), hex(0xd6c5a4), n * 0.75), hex(0xa58d6a), v * 0.22), h: 0, r: 0.6 }; }],
  // chapa de blindaje: placas de 1,5 por 1, unas de hierro pelado y otras pintadas de vino, con bulones y alguna rejilla de ventilación
  hierro: [3, (x, y) => { const g = grilla(x, y, 1.5, 1), t = dado(g.i, g.j, 6), n = nubes(x, y, 9, 9, 6), q = 1 - suave(0.03, 0.05, hypot(min(g.u, 1 - g.u) * 1.5 - 0.12, min(g.v, 1 - g.v) - 0.12)), rej = t > 0.72 && abs(g.u - 0.5) < 0.3 && abs(g.v - 0.5) < 0.28, o = rej ? 0.5 + 0.5 * sin(y * 2 * PI * 8) : 0, b = t < 0.52 ? mezcla(hex(0x2f292b), hex(0x4b4343), n) : mezcla(hex(0x3d191e), hex(0x5f272b), n), s = suave(0.55, 0.8, nubes(x, y, 16, 16, 9)) * (1 - suave(0, 0.09, g.d)); return { c: por(mezcla(rej ? mezcla(hex(0x191516), hex(0x53474a), o) : b, hex(0x8a6a45), s * 0.45), 1 - linea(g.d, 0.03) * 0.5 + q * 0.4), h: suave(0, 0.04, g.d) * 0.04 + q * 0.03 + o * 0.04, r: 0.5 }; }],
  bronce: [2, (x, y) => { const n = nubes(x, y, 6, 6, 5), m = nubes(x, y, 28, 28, 7), v = suave(0.62, 0.78, nubes(x, y, 5, 5, 8)); return { c: mezcla(mezcla(mezcla(hex(0x664b28), BRONCE, 0.46 + n * 0.62), hex(0xd0bb8c), suave(0.6, 0.85, m) * 0.25), hex(0x55705f), v * 0.28), h: n * 0.015, r: 0.42 }; }],
  // la membrana de los patios: un solo bordó, con la costura apenas hundida. El borde de bronce lo pone `vela`
  lona: [3, (x, y) => { const u = mod(x, 1.5) / 1.5, n = nubes(x, y, 5, 12, 4), c = 0.66 + n * 0.3 + 0.08 * sin(u * 2 * PI) - linea(u - 0.5, 0.02) * 0.22; return { c: [c, c, c], h: n * 0.06, r: 0.9, b: 1 }; }],
  // la arcada: arcos grandes y hondos con el borde liso, una hilada de bronce donde apoyan y otra al pie. Algunos, con luz que sube del piso
  ventana: [3, (x, y) => { const s = sillar(x, y, 1.5, 0.75, 6), u = mod(x, 1.5) - 0.75, a = 1.85, d = y > a ? hypot(u, y - a) : abs(u), v = d < 0.47 && y > 0.3, m = !v && d < 0.62 && y > 0.3, b = !v && (linea(y - a, 0.05) > 0.5 || linea(y - 0.22, 0.06) > 0.5), l = v && dado(floor(x / 1.5), 1, 4) > 0.45 ? 1 - suave(0.3, 2.3, y) * 0.75 : 0; return { c: v ? mezcla(hex(0x221e20), hex(0xe8b476), l) : b ? BRONCE : m ? hex(0xf0e6ce) : s.c, h: v ? -0.12 : b ? 0.05 : m ? 0.09 : s.h, r: b ? 0.45 : 0.85, e: l * 0.6 }; }],
  porton: [1, (x, y) => { const m = min(min(x, 1 - x), 1 - y), g = grilla(x, y, 0.25, 0.25), q = 1 - suave(0.02, 0.035, hypot(g.u - 0.5, g.v - 0.5) * 0.25), n = nubes(x, y, 10, 10, 3); return m < 0.07 ? { c: mezcla(hex(0x5c4420), BRONCE, 0.5 + n * 0.5), h: 0.08, r: 0.5 } : { c: mezcla(por(mezcla(VINO, hex(0x742a33), n), 1 - linea(x - 0.5, 0.02) * 0.7), BRONCE, q), h: q * 0.04, r: 0.6 }; }],
  // el paño: un escudo de formar, con su bollo y nada más
  estandarte: [1, (x, y) => { const X = abs(x - 0.5), Y = abs(y - 0.53), q = max(X / 0.2, Y / 0.31), a = linea((q - 1) * 0.2, 0.045) * (X / 0.2 + Y / 0.31 < 1.86 ? 1 : 0), c = hypot(X / 0.085, Y / 0.055) < 1 ? 1 : 0, f = y < 0.09 || y > 0.93 || x < 0.06 || x > 0.94, n = nubes(x, y, 6, 14, 5); return max(a, c) > 0.5 || f ? { c: hex(0xe6c27a), h: 0, r: 0.7 } : { c: [0.7 + n * 0.3, 0.7 + n * 0.3, 0.7 + n * 0.3], h: 0, r: 1, b: 1 }; }],
  // la columna: una cinta de bronce que sube en espiral y, entre vuelta y vuelta, una fila apretada de escudos de formar. Sube dos metros por cada repetición, así que da la vuelta sin cortarse
  friso: [4, (x, y) => { const v = mod(y + x / 2, 2), u = mod(x, 0.5) - 0.25, n = nubes(x, y, 8, 8, 4); if (v < 0.42) return { c: por(mezcla(hex(0x8a6428), hex(0xd9a850), 0.3 + n * 0.7), v < 0.07 || v > 0.35 ? 0.62 : 1.1), h: 0.05, r: 0.45 }; const Y = v - 1.21 - u * 0.25, d = max(abs(u) - 0.19, abs(Y) - 0.52), m = 1 - suave(-0.03, 0.02, d), b = hypot(u, Y) < 0.075; return b ? { c: por(hex(0xc79a4c), 1), h: 0.12, r: 0.45 } : { c: por(mezcla(hex(0x9c8560), hex(0xeaddc2), m), 0.94 + n * 0.12), h: m * 0.07 + (m > 0.9 ? (0.19 - abs(u)) * 0.15 : 0), r: 0.85 }; }],
  // justo: el plato de posarse. Chapa de hierro en sectores, la compuerta de bronce al medio, una sola guarda fina de bronce en octógono y, afuera, cuatro tramos del color del bando para saber dónde es el borde
  mosaico: [1, (x, y) => {
    const X = x - 0.5, Y = y - 0.5, r = hypot(X, Y), an = Math.atan2(Y, X) / (2 * PI), n = nubes(x, y, 40, 40, 3), m = nubes(x, y, 9, 9, 6), s = mod(an * 16, 1), js = min(s, 1 - s) * r * 0.39, oc = max(max(abs(X), abs(Y)), (abs(X) + abs(Y)) / Math.SQRT2), z = (c, h = 0, a = 0.6) => ({ c, h, r: a });
    const t = dado(floor(mod(an * 16, 16)), r > 0.255 ? 1 : 0, 4), chapa = por(mezcla(mezcla(hex(0x4a4241), hex(0x74675d), t * 0.6 + n * 0.4), hex(0x2a2424), suave(0.45, 0.75, m) * 0.5), 1 - (linea(js, 0.003) + linea(r - 0.255, 0.003)) * 0.5), br = mezcla(hex(0x7c5b2c), BRONCE, 0.3 + n * 0.9);
    if (r > 0.478) return z(br, 0.01, 0.4); if (r > 0.435) { const q = abs(mod(an * 4, 1) - 0.5); return q < 0.2 && r < 0.472 && r > 0.441 ? { c: por([1, 1, 1], 0.72 + n * 0.3), h: 0, r: 0.7, b: 1 } : z(por(hex(0x352c2d), 0.8 + n * 0.4)); }
    if (r < 0.085) return z(por(br, abs(X) < 0.004 || abs(r - 0.07) < 0.004 ? 0.4 : 1), 0.01, 0.4); if (r < 0.095) return z(hex(0x1d1819)); if (oc > 0.318 && oc < 0.338) return z(por(br, mod(an * 64, 1) < 0.5 ? 1.05 : 0.6), 0, 0.4); return z(chapa, 0, 0.55);
  }],
  agua: [2, (x, y) => { const n = nubes(x, y, 5, 5, 3), m = nubes(x, y, 12, 12, 7), l = suave(0.56, 0.7, m) * 0.6; return { c: mezcla(mezcla(hex(0x59645d), hex(0x97a294), n), hex(0xd6dccb), l * 0.7), h: m * 0.02, r: 0.2 }; }],
  // chapa crema de los silos: acanalada a lo largo de la vuelta, con las costuras y el óxido que chorrea
  chapa: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5, 0.5), t = dado(g.i, g.j, 3), n = nubes(x, y, 7, 7, 4), o = chorrea(x, y, 8, 20), w = 0.5 + 0.5 * sin((y / 0.25) * 2 * PI); return { c: por(mezcla(mezcla(hex(0xc6baa0), hex(0xece4cf), t * 0.4 + n * 0.6), hex(0x7d5b3f), o * 0.3), (0.92 + w * 0.09) * (1 - linea(g.d, 0.02) * 0.4)), h: w * 0.05, r: 0.5 }; }],
};

/** Redondel con una pintura justa: la cruz de ejes queda en el centro y no sobran las puntas del cuadrado. */
const disco = (o, y, r, n) => { const B = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return o.v([cos(a) * r, y, sin(a) * r], [0.5 + cos(a) / 2, 0.5 + sin(a) / 2]); }), c = o.v([0, y, 0], [0.5, 0.5]); for (let i = 0; i < n; i++) o.t(c, B[(i + 1) % n], B[i], 0); };
const cuadro = (a, b = a) => [[-a, -b], [a, -b], [a, b], [-a, b]];
/** Techo en anillo: cuatro faldones de teja que vierten para adentro. `a`, `b`: lado de afuera y del patio, [x0, z0, x1, z1]; `y`: alto de afuera y de adentro. Pone también los muros de los dos lados; con `muro: null`, sólo el de adentro. */
function anillo(p, a, b, [ya, yb], { muro = 'travertino', dentro = 'ventana', base = 0.2 } = {}) {
  const P = ([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O = P(a), I = P(b), al = 0.25;
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, [o0, o1, i0, i1] = [O[k], O[j], I[k], I[j]], m = (q) => q.map((v, c) => v + (c ? Math.sign((b[1] + b[3]) / 2 - v) : Math.sign((b[0] + b[2]) / 2 - v)) * al); p.pone('teja').tapa([[o0[0], ya, o0[1]], [m(i0)[0], yb - 0.06, m(i0)[1]], [m(i1)[0], yb - 0.06, m(i1)[1]], [o1[0], ya, o1[1]]]); p.pone(dentro, { ajusta: false }).tapa([[i0[0], base, i0[1]], [i1[0], base, i1[1]], [i1[0], yb, i1[1]], [i0[0], yb, i0[1]]]); }
  // la limatesa y la cornisa, de bronce: es lo que dibuja el cuadrado desde arriba, y no titila como titilaba el blanco
  p.pone('bronce'); p.fino(() => { for (let k = 0; k < 4; k++) p.barra([O[k][0], ya + 0.05, O[k][1]], [I[k][0], yb + 0.02, I[k][1]], 0.14, 4, { puntas: false }); });
  if (muro) { const z = base + 1.25; p.pone('hierro').tronco(O, [[-3, 0], [z, 0], [z + 0.08, 0.1]], { sin: 'y-y+' }); p.pone(muro).tronco(O, [[z + 0.05, 0.1], [ya + 0.05, 0.1]], { sin: 'y-y+' }); } const g = 0.34; p.pone('bronce'); for (let k = 0; k < 4; k++) { const [x0, z0] = O[k], [x1, z1] = O[(k + 1) % 4]; p.caja(min(x0, x1) - (x0 === x1 ? g / 2 : 0), ya - 0.1, min(z0, z1) - (z0 === z1 ? g / 2 : 0), max(x0, x1) + (x0 === x1 ? g / 2 : 0), ya + 0.16, max(z0, z1) + (z0 === z1 ? g / 2 : 0)); }
}
/** Torre de campamento: zócalo de chapa, la arcada en pisos y un remate corrido de hierro que vuela un poco, con el filete de bronce. `remate`: cuánto sube el pretil. */
const RAIZ = Math.SQRT2, cinta = (o, L) => o.torno(L.map(([r, y]) => [r * RAIZ, y]), 4, { desde: PI / 4, suave: 0 });
function torre(p, x, z, l, alto, { remate = 0.55, vuela = 0.18 } = {}) {
  const h = l / 2, R = h + vuela, t = 0.2; p.en(lugar(x, 0, z), (o) => {
    o.pone('hierro').tronco(cuadro(h + 0.1), [[-3, 0], [1.15, 0], [1.25, 0.1]], { sin: 'y-y+' }); o.pone('ventana', { ajusta: true }).caja(-h, 1.2, -h, h, alto - 0.4, h, { sin: 'y-y+' });
    cinta(o.pone('hierro'), [[h, alto - 0.5], [R, alto - 0.2], [R, alto + remate - 0.12]]); cinta(o.pone('bronce'), [[R + 0.05, alto + remate - 0.14], [R + 0.05, alto + remate], [R - t, alto + remate]]); cinta(o.pone('hierro', { tono: 0.9 }), [[R - t, alto + remate], [R - t, alto]]); o.pone('basalto').caja(-R, alto - 0.1, -R, R, alto, R, { sin: 'y-x-x+z-z+' });
  });
}
/** Lo que va arriba de las torres: 'panel', dos planchas que escuchan, en un pie; 'aire', el enfriador, con su ventilador; 'aletas', el radiador del horno; 'luz', un reflector. */
function equipo(p, que, x, y, z, e = 1, gy = 0) {
  if (que === 'aire') { p.pone('hierro').caja(x - 0.62 * e, y, z - 0.62 * e, x + 0.62 * e, y + 0.34 * e, z + 0.62 * e, { sin: 'y-' }); return ventilador(p, x, y + 0.34 * e, z, 0.52 * e, { aro: 'bronce', aspas: 'bronce', alto: 0.3 * e }); }
  p.en(lugar(x, y, z, { gy, e }), (o) => {
    if (que === 'panel') { o.pone('hierro').cilindro(0.14, 0, 1.15, 6, { r1: 0.1 }); for (const s of [-1, 1]) o.en(lugar(s * 0.42, 1.25, 0, { gx: -0.45, gy: s * 0.25 }), (q) => { q.pone('bronce').caja(-0.4, -0.55, -0.07, 0.4, 0.55, 0.02); q.pone('agua', { tono: 0.3 }).cartel([-0.33, -0.48, 0.03], [0.33, -0.48, 0.03], [0.33, 0.48, 0.03], [-0.33, 0.48, 0.03]); }); }
    if (que === 'aletas') { o.pone('hierro').caja(-0.7, 0, -0.62, 0.7, 0.35, 0.62, { sin: 'y-' }); o.pone('viga', { tono: 1.1 }); for (let k = 0; k < 4; k++) o.caja(-0.53 + k * 0.31, 0.35, -0.55, -0.4 + k * 0.31, 0.95, 0.55, { sin: 'y-' }); o.pone('bronce').caja(-0.62, 0.9, -0.12, 0.62, 1.05, 0.12); }
    if (que === 'luz') { o.pone('hierro').caja(-0.16, 0, -0.16, 0.16, 0.5, 0.16, { sin: 'y-y+' }); o.en(lugar(0, 0.72, 0, { gx: PI / 2 + 0.3 }), (q) => { q.pone('bronce').torno([[0, -0.38], [0.3, -0.3], [0.44, 0.2], [0.26, 0.14]], 8, { suave: 30 }); q.pone('foco').torno([[0.26, 0.14], [0, 0.14]], 8); }); }
  });
}
/** Pórtico de dintel, mirando a +z: columnas y, arriba, una losa de hierro con el canto de bronce y su lucarna. */
function portico(p, x0, x1, z0, z1, alto, n) {
  for (let i = 0; i < n; i++) columna(p, x0 + 0.3 + ((x1 - x0 - 0.6) * i) / (n - 1), z1 - 0.32, 0.2, alto);
  p.pone('hierro').caja(x0 - 0.1, alto, z0, x1 + 0.1, alto + 0.42, z1 + 0.05, { sin: '' }); p.pone('bronce').caja(x0 - 0.22, alto + 0.42, z0, x1 + 0.22, alto + 0.6, z1 + 0.18, { sin: '' }); const m = (x0 + x1) / 2; p.pone('hierro').caja(m - (x1 - x0) * 0.3, alto + 0.6, z0 + 0.15, m + (x1 - x0) * 0.3, alto + 0.85, z1 - 0.3); p.pone('bando').caja(m - (x1 - x0) * 0.24, alto + 0.85, z0 + 0.3, m + (x1 - x0) * 0.24, alto + 0.92, z1 - 0.45);
}
function columna(p, x, z, y0, y1, r = 0.24, n = 6, pie = true) { p.pone('marmol').en(lugar(x, 0, z), (o) => { o.cilindro(r, y0, y1 - 0.22, n, { r1: r * 0.84, arriba: false }); o.caja(-r * 1.4, y1 - 0.3, -r * 1.4, r * 1.4, y1, r * 1.4, { sin: '' }); if (pie) o.caja(-r * 1.42, y0, -r * 1.42, r * 1.42, y0 + 0.22, r * 1.42); }); }
/** Membrana tendida entre cuatro puntas: de a-b a d-c, con panza de `cae` metros y una relinga de bronce en cada punta. */
function vela(p, a, b, c, d, cae = 0.4, { n = 5, m = 3 } = {}) {
  const pt = (s, t) => [0, 1, 2].map((k) => (a[k] * (1 - t) + b[k] * t) * (1 - s) + (d[k] * (1 - t) + c[k] * t) * s - (k === 1 ? cae * (sin(s * PI) * 0.8 + sin(t * PI) * 0.35 * sin(s * PI)) : 0)), L = (q, r) => hypot(...q.map((v, k) => v - r[k])), w = Math.max(1, Math.round((L(a, b) + L(c, d)) / 3)) * 1.5, l = (L(a, d) + L(b, c)) / 2;
  p.pone('lona'); const V = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => p.v(pt(i / n, j / m), [(j / m) * w, (i / n) * l]))), arriba = (() => { const A = pt(0, 0), B = pt(0.5, 0), C = pt(0, 0.5); return (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0; })();
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const Q = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]]; p.q(...(arriba ? Q : Q.reverse()), 60); }
  p.pone('bronce').barra(a, b, 0.09, 4, { puntas: false }).barra(d, c, 0.09, 4, { puntas: false });
}
/** Cuerpo con techo de un agua: `gy` 0, vierte a la izquierda; PI / 2, para adelante; -PI / 2, para atrás; PI, a la derecha. */
function cobertizo(p, x, z, largo, hondo, ya, yb, gy, { cara = 'ventana', y0 = 0.2 } = {}) {
  const h = hondo / 2, m = largo / 2, k = (ya - yb) / hondo, al = 0.35, g = 0.16; p.en(lugar(x, 0, z, { gy }), (o) => {
    o.pone('travertino').perfil([[-h, y0], [-h, yb], [h, ya], [h, y0]], -m, m, { cerrado: true, suave: 0 }); o.pone(cara, { ajusta: true }); const q = [[-h - 0.03, y0, -m], [-h - 0.03, y0, m], [-h - 0.03, yb, m], [-h - 0.03, yb, -m]].map((v) => o.v(v)); o.q(...q, 0);
    o.pone('teja').perfil([[-h - al, yb - al * k], [h, ya], [h, ya + g], [-h - al, yb - al * k + g]], -m - 0.15, m + 0.15, { cerrado: true, suave: 0 }); o.pone('bronce').caja(h - 0.2, ya - 0.1, -m - 0.22, h + 0.14, ya + 0.3, m + 0.22); o.pone('hierro').caja(-h + 0.3, -1, -m - 0.07, h + 0.07, y0 + 1.1, m + 0.07, { sin: 'y-x-' });
    for (let k = 0, n = Math.round(largo / 1.9), l = (largo - 0.5) / n; k <= n; k++) { const q = -m + 0.25 + k * l; o.pone('hierro').caja(h - 0.05, y0, q - 0.16, h + 0.2, ya - 0.1, q + 0.16, { sin: 'x-y-y+' }); if (k < n) o.pone('ventana').cartel([h + 0.03, y0 + 1.25, q + l / 2 + 0.5], [h + 0.03, y0 + 1.25, q + l / 2 - 0.5], [h + 0.03, ya - 0.35, q + l / 2 - 0.5], [h + 0.03, ya - 0.35, q + l / 2 + 0.5]); }
  });
}
/** Silo: faldón de hierro, cuerpo cilíndrico de chapa crema con un zuncho de bronce y tapa plana remachada, con la escotilla corrida a un costado y la escalera por afuera. `gy`: para dónde mira la escalera. */
function silo(p, x, z, r, h, y = 0.2, gy = 0) {
  p.en(lugar(x, y, z, { gy }), (o) => { const n = 16; o.pone('hierro').torno([[r + 0.07, 0], [r + 0.07, h * 0.24], [r, h * 0.24 + 0.08]], n); o.pone('chapa').torno([[r, h * 0.24], [r, h - 0.1]], n); o.pone('bronce'); o.torno([[r, h * 0.62 - 0.09], [r + 0.09, h * 0.62 - 0.07], [r + 0.09, h * 0.62 + 0.07], [r, h * 0.62 + 0.09]], n); o.torno([[r + 0.13, h - 0.24], [r + 0.13, h], [r - 0.12, h]], n);
    o.pone('hierro').torno([[r - 0.12, h], [0, h + 0.1]], n); o.pone('bronce').caja(-r * 0.62, h, -0.13, r * 0.2, h + 0.3, 0.13, { sin: 'y-' }); o.pone('bando').caja(r * 0.12, h + 0.02, -r * 0.36, r * 0.68, h + 0.34, r * 0.36, { sin: 'y-' });
    o.fino(() => { o.pone('viga'); for (const s of [-0.22, 0.22]) o.barra([s, 0.1, r + 0.22], [s, h + 0.5, r + 0.22], 0.045, 3, { puntas: false }); for (let k = 0; k < 7; k++) o.barra([-0.22, 0.4 + (k * (h - 0.3)) / 7, r + 0.22], [0.22, 0.4 + (k * (h - 0.3)) / 7, r + 0.22], 0.035, 3, { puntas: false }); }); });
}
/** Muro calado de arcos a lo largo de x. `X`: dónde está el medio de cada pilar; `w`: ancho del pilar; `yi`: dónde arranca el arco; `ya`: hasta dónde sube el muro. */
function arcos(p, X, w, z0, z1, yi, ya, y0 = 0.2) {
  for (const x of X) { p.pone('travertino').caja(x - w / 2, y0, z0, x + w / 2, ya, z1); p.pone('bronce').caja(x - w / 2 - 0.1, yi - 0.25, z0 - 0.1, x + w / 2 + 0.1, yi, z1 + 0.1, { sin: '' }); p.pone('hierro').caja(x - w / 2 - 0.08, -1, z0 - 0.08, x + w / 2 + 0.08, 1.3, z1 + 0.08); }
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i] + w / 2, b = X[i + 1] - w / 2, r = (b - a) / 2, c = (a + b) / 2, A = (R, n = 8) => Array.from({ length: n + 1 }, (_, k) => [c + cos((k / n) * PI) * R, yi + sin((k / n) * PI) * R]); p.pone('travertino').perfil([[a, yi], [a, ya], [b, ya], ...A(r)], z0, z1, { cerrado: true, suave: 0 }); p.pone('bronce').perfil([...A(r + 0.24), ...A(r - 0.02).reverse()], z1, z1 + 0.07, { cerrado: true, suave: 0 }); }
}
/** Olivo: copa chata y gris sobre un tronco torcido. Más barato que el árbol común, que acá van cuatro. */
const olivo = (p, x, z, k) => { p.pone('viga', { tono: 1.3 }).barra([x, 0, z], [x + 0.2, 1.1, z], 0.13, 4, { puntas: false }); for (const [a, b, c, e] of [[0, 1.35, 0, 1], [0.35, 1.7, -0.25, 0.7]]) p.pone('hojas', { tono: 0.92 }).en(lugar(x + a, b, z + c, { gy: k * 1.7, e }), (o) => o.torno([[0, -0.5], [0.95, -0.15], [0.9, 0.25], [0, 0.65]], 7, { suave: 70 })); };
/** El fondo de un cuerpo largo, que pelado era la pared de una caja: contrafuertes de hierro con ventanas angostas entre uno y otro. `X`: medio ancho; `z`: la cara; `m`: lo que tapa la torre de cada punta; `n`: en cuántos paños. */
const fondo = (p, X, z, m, alto, n) => { const w = X - m, l = (2 * w) / n; for (let k = 0; k <= n; k++) { const x = -w + k * l; p.pone('hierro').caja(x - 0.2, 0.2, z - 0.24, x + 0.2, alto, z + 0.05); if (k < n) p.pone('ventana').cartel([x + l * 0.5 + 0.62, 1.55, z + 0.08], [x + l * 0.5 - 0.62, 1.55, z + 0.08], [x + l * 0.5 - 0.62, alto, z + 0.08], [x + l * 0.5 + 0.62, alto, z + 0.08]); } };
/** Huellas de carro: dos rayas gastadas en la laja, hacia el frente. */
const huellas = (p, x, z0, z1, y, d = 0.75) => { p.pone('basalto', { tono: 0.55 }); for (const s of [-d, d]) p.caja(x + s - 0.16, y - 0.05, z0, x + s + 0.16, y + 0.015, z1); };
/** Placas de blindaje paradas entre dos puntos [x, z], de chapa y con el canto de bronce, apenas volcadas para afuera (el afuera queda a la izquierda, yendo de `a` a `b`). `n`: en cuántos paños. */
const placas = (p, a, b, y, alto, { n = 1, vuelca = 0.12, entre = 0.12 } = {}) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) / n, m = l / 2 - entre / 2; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; p.en(lugar(a[0] + dx * k, y, a[1] + dz * k, { gy: -Math.atan2(dz, dx), gx: -vuelca }), (o) => { o.pone('hierro', { tono: 1.15 }).caja(-m, 0, -0.07, m, alto - 0.1, 0.07, { sin: 'y-y+' }); o.pone('bronce').caja(-m - 0.05, alto - 0.18, -0.14, m + 0.05, alto, 0.14); }); } };
const colgado = (p, x, y0, y1, z, w = 1) => p.pone('estandarte').cartel([x - w / 2, y0, z], [x + w / 2, y0, z], [x + w / 2, y1, z], [x - w / 2, y1, z]);
const aro3 = (o, r, g, n = 14) => o.torno([[r - g, -g], [r + g, -g], [r + g, g], [r - g, g], [r - g, -g]], n, { suave: 20 });

/** Planos: nombre(p) { … }, con p una Casa (casa.mjs) y las medidas en metros. */
export const PLANOS = {
  /** El Foro: galería de columnas en las cuatro caras, una torre con sus aparatos en cada esquina y, en el medio del patio, la columna con el friso en espiral. Arriba de la columna va la torreta. */
  centro(p) {
    p.pone('basalto').losa(17.5, 17.5, 0.4, { n: 9, borde: 'hierro' }); const e = 7.95, i = 6.2;
    p.pone('marmol'); for (const [a, b, c, d] of [[-e, i, e, e], [-e, -e, e, -i], [-e, -i, -i, i], [i, -i, e, i]]) p.caja(a, 0.3, b, c, 0.72, d);
    p.pone('travertino').tronco(cuadro(6.45), [[0.4, 0], [1.3, 0]], { sin: 'y-y+' }); p.pone('ventana', { ajusta: true }).tronco(cuadro(6.4), [[1.3, 0], [4.7, 0]], { sin: 'y-y+' });
    for (const s of [-1, 1]) { for (const x of [-4.9, -3.1, 3.1, 4.9]) columna(p, x, s * 7.4, 0.7, 4.55, 0.29, 6, false); for (const z of [-4.9, -2.45, 0, 2.45, 4.9]) columna(p, s * 7.4, z, 0.7, 4.55, 0.29, 6, false); } for (const x of [-1.05, 1.05]) columna(p, x, -7.4, 0.7, 4.55, 0.29, 6, false);
    p.pone('hierro'); for (const [a, b, c, d] of [[-7.8, 7.05, 7.8, 7.8], [-7.8, -7.8, 7.8, -7.05], [-7.8, -7.05, -7.05, 7.05], [7.05, -7.05, 7.8, 7.05]]) p.caja(a, 4.55, b, c, 5.1, d, { sin: '' });
    anillo(p, [-7.7, -7.7, 7.7, 7.7], [-4.35, -4.35, 4.35, 4.35], [5.65, 4.25], { muro: null, base: 0.4 }); p.pone('travertino').tronco(cuadro(7.6), [[5.05, 0], [5.6, 0]], { sin: 'y-y+' });
    for (const [x, z, h] of [[-7.05, 7.05, 6.9], [7.05, 7.05, 6.9], [-7.05, -7.05, 8], [7.05, -7.05, 8]]) { torre(p, x, z, 2.9, h, { remate: 0.7 }); if (z > 0) equipo(p, 'panel', x, h, z, 1.15, PI + x * 0.06); else if (x < 0) equipo(p, 'aire', x, h, z, 1.5); if (z > 0) colgado(p, x, 1.7, 6, z + 1.5, 1.2); p.en(lugar(x, 0, z, { gy: x > 0 ? PI / 2 : -PI / 2 }), (o) => colgado(o, 0, 1.7, 6, 1.5, 1.2)); }
    // la columna, con las dos velas del patio atadas al cuello
    disco(p.pone('mosaico'), 0.43, 3.6, 20); p.pone('marmol').tronco(cuadro(1.75), [[0.4, 0], [1.9, 0], [2.05, -0.12], [2.25, -0.12], [2.4, 0.2]]); p.pone('friso').torno([[1.34, 2.3], [1.16, 9.1]], 16, { veces: 2 }); p.pone('marmol').torno([[1.5, 2.2], [1.55, 2.5], [1.34, 2.65]], 16); p.pone('bronce').torno([[1.17, 8.9], [1.3, 9.05], [1.95, 9.75]], 16, { suave: 40 }); p.pone('hierro').tronco(cuadro(2), [[9.7, 0.25], [9.85, 0], [10.2, 0], [10.3, 0.1]], { sin: 'y-' });
    for (const s of [-1, 1]) vela(p, [s * 1.2, 7.9, s * -0.75], [s * 1.2, 7.9, s * 0.75], [s * 4.75, 4.75, s * 3.7], [s * 4.75, 4.75, s * -3.7], 0.5, { n: 5, m: 4 });
    p.parte('torre', [0, 10.3, 0], () => { p.pone('hierro').tronco([[-1.15, -1.45], [1.15, -1.45], [1.35, -0.3], [1.15, 0.85], [-1.15, 0.85], [-1.35, -0.3]], [[10.4, 0], [11.1, 0], [11.5, 0.38]]); p.pone('bronce').torno([[1.4, 10.3], [1.4, 10.5]], 12); p.pone('bando').caja(-0.62, 11.48, -1, 0.62, 11.58, 0.4);
      // el mantelete: un escudo grande y combado, de los de formar
      const A = (r) => Array.from({ length: 6 }, (_, k) => { const a = PI * 0.78 - (k / 5) * PI * 0.56; return [cos(a) * r, sin(a) * r]; }); p.en(lugar(0, 10.35, -0.35, { gx: PI / 2 }), (o) => { o.pone('hierro').perfil([...A(1.95), ...A(1.78).reverse()], -1.5, 0, { cerrado: true, suave: 40 }); o.pone('bronce').perfil([...A(2.02), ...A(1.72).reverse()], -1.68, -1.48, { cerrado: true, suave: 40 }); }); });
    p.parte('canon', [0, 10.3, 0], () => { for (const s of [-0.44, 0.44]) { p.pone('hierro').barra([s, 10.95, 0.9], [s, 11.2, 3.5], 0.17, 7); p.pone('bronce').barra([s, 11.13, 2.9], [s, 11.23, 3.85], 0.25, 7); p.barra([s, 10.97, 1.2], [s, 11.05, 1.9], 0.24, 7); } }); p.boca(0, 11.25, 3.95);
    // el arco de entrada
    p.pone('travertino').caja(-2.35, 0.4, 5.6, 2.35, 5.9, 8.3); p.pone('bronce').caja(-2.55, 5.8, 5.5, 2.55, 6.1, 8.5, { sin: '' }); p.pone('hierro').tronco([[-2.35, 5.65], [2.35, 5.65], [2.35, 8.35], [-2.35, 8.35]], [[6.1, 0], [6.75, 0], [7, 0.3]], { sin: 'y-' }); p.pone('bando').caja(-1.5, 7, 6.3, 1.5, 7.08, 7.7); p.pone('hierro'); for (const s of [-1, 1]) p.caja(s * 1.95 - 0.3, 0.4, 8.2, s * 1.95 + 0.3, 5.8, 8.52); p.pone('porton').cartel([-1.4, 0.42, 8.34], [1.4, 0.42, 8.34], [1.4, 4.2, 8.34], [-1.4, 4.2, 8.34]); p.pone('bronce').en(lugar(0, 5, 8.32, { gx: PI / 2 }), (o) => o.torno([[0.5, 0], [0.42, 0.12], [0, 0.2]], 10)); p.pone('marmol'); escalera(p, -2.3, 2.3, 8.3, 0.4, 1, 0.42);
    mastil(p, 7.05, 7.9, -7.05, 5, { ancho: 2.8, caida: 2.1, tela: 'estandarte', palo: 'bronce', punta: 'bronce', r: 0.1 }); baliza(p, -2.2, 6.15, 8.3, 0.2); baliza(p, 2.2, 6.15, 8.3, 0.2);
  },

  /** Dos casas de un agua en escuadra que vierten al patiecito, con pileta y toldo; en el rincón, una torrecita con el enfriador arriba. */
  vivienda(p) {
    p.pone('basalto').losa(8.5, 8.5, 0.22, { n: 5, borde: 'hierro' }); cobertizo(p, -1.15, -2.1, 5.4, 3.2, 4.7, 3, PI / 2); cobertizo(p, 2.65, 1.1, 4.9, 2.4, 4, 2.7, 0); torre(p, 2.75, -2.65, 2.3, 5.7);
    p.pone('porton').cartel([-1.7, 0.22, -0.43], [-0.5, 0.22, -0.43], [-0.5, 2.3, -0.43], [-1.7, 2.3, -0.43]);
    p.pone('marmol'); for (const [a, b, c, d] of [[-3.5, 0.9, -1, 1.2], [-3.5, 2.9, -1, 3.2], [-3.5, 1.2, -3.2, 2.9], [-1.3, 1.2, -1, 2.9]]) p.caja(a, 0.2, b, c, 0.62, d); p.pone('agua').cartel([-3.2, 0.45, 2.9], [-1.3, 0.45, 2.9], [-1.3, 0.45, 1.2], [-3.2, 0.45, 1.2]);
    vela(p, [1.5, 2.95, -0.1], [1.5, 2.95, 3.3], [-0.75, 2.45, 3.3], [-0.75, 2.45, -0.1], 0.25, { n: 4, m: 2 }); p.pone('bronce'); p.barra([-0.75, 0.2, 3.3], [-0.75, 2.5, 3.3], 0.08, 5); p.barra([-0.75, 0.2, -0.05], [-0.75, 2.5, -0.05], 0.08, 5);
    equipo(p, 'aire', 2.75, 5.7, -2.65, 1.1); for (const x of [-2.6, 0.1]) p.en(lugar(x, 4.02, -2.05, { gx: Math.atan2(1.7, 3.2) }), (o) => { o.pone('bronce').caja(-1.05, 0, -0.95, 1.05, 0.1, 0.95); o.pone('agua', { tono: 0.3 }).caja(-0.95, 0.1, -0.85, 0.95, 0.13, 0.85); });
    arbol(p, -3.4, 0.2, 0.2, 0.62, 5); p.fino(() => { tambor(p, 0.1, 0.2, 3.75, 'bronce'); p.pone('hojas').caja(-3.9, 0.2, 3.5, -0.9, 0.75, 3.95); });
  },

  /** Centuria de cuatro cuadros partida por dos caminos: olivos, trigo, viña en espaldera y el tanque de riego, con el molinete de bronce que reparte el agua. */
  huerta(p) {
    p.pone('tierra').losa(11.7, 11.7, 0.1, { n: 5, hondo: 0.8, bisel: 0.3 }); p.pone('basalto', { tono: 1.15 }).caja(-0.45, 0, -5.7, 0.45, 0.17, 5.7); p.caja(-5.7, 0, -0.45, -0.45, 0.17, 0.45); p.caja(0.45, 0, -0.45, 5.7, 0.17, 0.45);
    // cerca baja de chapa, abierta en los caminos
    p.pone('hierro', { tono: 1.25 }); for (const s of [-1, 1]) for (const q of [-1, 1]) { p.caja(min(s * 0.8, s * 5.75), 0, q * 5.6 - 0.16, max(s * 0.8, s * 5.75), 0.6, q * 5.6 + 0.16); p.caja(s * 5.6 - 0.16, 0, min(q * 0.8, q * 5.45), s * 5.6 + 0.16, 0.6, max(q * 0.8, q * 5.45)); }
    for (const [x, z, k] of [[-4.2, -4.2, 1], [-1.8, -4.1, 2], [-4.1, -1.8, 3], [-1.8, -1.8, 4]]) olivo(p, x, z, k);
    const R = azar(12); for (let i = 0; i < 4; i++) { const z = 1.25 + i * 1.2, h = 0.75 + R() * 0.2; p.pone(i % 2 ? 'hojas' : 'trigo').tronco([[-5.2, z - 0.46], [-0.8, z - 0.46], [-0.8, z + 0.46], [-5.2, z + 0.46]], [[0.05, 0], [h * 0.7, 0.05], [h, 0.24]], { sin: 'y-', suave: 40 }); }
    for (let i = 0; i < 4; i++) { const x = 1.35 + i * 1.15; p.pone('hojas', { tono: 1.12 }).tronco([[x - 0.3, 0.85], [x + 0.3, 0.85], [x + 0.3, 5.15], [x - 0.3, 5.15]], [[0.55, 0.1], [0.95, 0], [1.3, 0.14]], { sin: '', suave: 40 }); p.pone('tablon'); for (const z of [0.95, 3, 5.05]) p.caja(x - 0.07, 0, z - 0.07, x + 0.07, 1.55, z + 0.07); p.fino(() => { p.pone('bando'); for (let k = 0; k < 4; k++) p.en(lugar(x + (k % 2 ? 0.27 : -0.27), 0.85, 1.4 + k * 1.05), (o) => o.torno([[0, -0.2], [0.13, 0], [0, 0.08]], 5)); }); }
    // el tanque y su molinete: cuatro brazos con picos, colgados de un poste
    const X = 3.2, Z = -3.2; p.en(lugar(X, 0, Z), (o) => { o.pone('hierro').torno([[2.12, 0], [2.12, 0.85]], 16); o.pone('bronce').torno([[2.2, 0.8], [2.2, 1], [1.92, 1], [1.92, 0.5]], 16, { suave: 20 }); o.pone('agua').torno([[1.93, 0.78], [0, 0.78]], 16); o.pone('hierro').torno([[0.6, 0.7], [0.5, 1.15], [0.16, 1.2], [0.13, 3.1], [0, 3.2]], 8, { suave: 30 }); });
    p.pone('bronce'); cano(p, [[X, 0.35, Z + 2.1], [X, 0.35, 0.2], [X, 0.35, 0.55]], 0.12, 5);
    p.parte('gira', [X, 1.45, Z], () => { for (let k = 0; k < 4; k++) p.en(lugar(X, 0, Z, { gy: (k * PI) / 2 }), (o) => { o.pone('bronce').barra([0.1, 1.45, 0], [1.75, 1.3, 0], 0.085, 5); o.pone('viga').barra([0.08, 2.95, 0], [1.5, 1.35, 0], 0.03, 3, { puntas: false }); o.pone('hierro'); for (const x of [0.75, 1.2, 1.65]) o.caja(x - 0.06, 1.02, -0.06, x + 0.06, 1.36, 0.06); }); p.en(lugar(X, 0, Z), (o) => o.pone('bronce').torno([[0.26, 1.25], [0.26, 1.65], [0.14, 1.75]], 8).pone('bando').torno([[0.24, 2.85], [0.24, 3.05], [0, 3.2]], 8)); }, { eje: 1, v: 0.7 });
    mastil(p, -5.6, 0.6, 5.6, 1.9, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'bronce', r: 0.05 }); mastil(p, 5.6, 0.6, 5.6, 1.9, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'bronce', r: 0.05 }); mastil(p, -5.6, 0.6, -5.6, 1.9, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'bronce', r: 0.05 });
  },

  /** La Annona: tres silos de chapa, dos petisos y uno alto, unidos por el caño de carga; la grúa con su malacate de bronce, que sube un cajón, y el remolque de orugas. */
  deposito(p) {
    p.pone('basalto').losa(8.5, 8.5, 0.22, { n: 5, borde: 'hierro' }); p.pone('travertino').tronco([[-4.05, -4.05], [3.4, -4.05], [3.4, -0.9], [-0.9, -0.9], [-0.9, 3.4], [-4.05, 3.4]], [[0.2, 0], [0.62, 0], [0.72, 0.1]], { sin: 'y-' });
    silo(p, 1.55, -2.4, 1.55, 6, 0.62, PI); silo(p, -2.3, -2.3, 1.6, 4.4, 0.62, -PI / 2); silo(p, -2.35, 1.5, 1.5, 3.6, 0.62, -PI / 2);
    // caño de carga: de la boca de la alta a las otras dos
    p.pone('bronce'); cano(p, [[0.5, 6.85, -2.4], [-0.6, 6.85, -2.4], [-2.3, 5.4, -2.3], [-2.35, 4.6, 1.5], [-2.35, 4.2, 1.5]], 0.15, 6); cano(p, [[-2.3, 5.4, -2.3], [-2.3, 4.9, -2.3]], 0.15, 6);
    // grúa
    p.pone('hierro'); for (const s of [-1, 1]) p.barra([1.9 + s * 1.15, 0.2, -0.3], [1.9 + s * 0.12, 5, 1.6], 0.15, 5); p.barra([1.12, 1.55, 0.24], [2.68, 1.55, 0.24], 0.1, 5); p.pone('viga').barra([1.9, 4.85, 1.55], [3.6, 0.7, -0.9], 0.05, 4); p.pone('bronce').caja(1.6, 4.5, 1.35, 2.2, 5.05, 1.85, { sin: '' }); p.pone('viga').barra([1.9, 1.6, 0.35], [1.9, 4.7, 1.45], 0.04, 4);
    p.parte('trabaja', [1.9, 1.55, 0.24], () => p.en(lugar(1.9, 1.55, 0.24, { gz: PI / 2 }), (o) => { o.pone('bronce').torno([[0, -0.52], [0.46, -0.52], [0.46, -0.4], [0.24, -0.36], [0.24, 0.36], [0.46, 0.4], [0.46, 0.52], [0, 0.52]], 9, { suave: 20 }); for (const a of [0, PI / 2]) o.en(lugar(0, 0.6, 0, { gy: a }), (q) => q.caja(-0.62, -0.05, -0.05, 0.62, 0.05, 0.05, { sin: '' })); }), { eje: 0, v: 2.2 });
    p.parte('vaiven', [1.9, 0, 1.6], () => { p.pone('viga').barra([1.9, 3.5, 1.6], [1.9, 4.9, 1.6], 0.035, 3, { puntas: false }); p.pone('tablon').caja(1.45, 2.75, 1.15, 2.35, 3.5, 2.05, { sin: '' }); }, { eje: 1, v: 0.7 });
    // remolque
    p.pone('hierro').caja(0.75, 0.95, 2.25, 3.35, 1.15, 4, { sin: '' }); for (const z of [2.25, 3.92]) p.caja(0.75, 1.15, z, 3.35, 1.5, z + 0.08, { sin: '' }); p.pone('viga', { tono: 0.8 }).barra([3.3, 1, 3.1], [4.15, 0.45, 3.1], 0.07, 4); for (const z of [2.05, 3.75]) p.pone('viga', { tono: 0.75 }).perfil([[0.85, 0.62], [1.2, 0.98], [2.9, 0.98], [3.25, 0.62], [2.9, 0.22], [1.2, 0.22]], z, z + 0.45, { cerrado: true, suave: 0 }); p.fino(() => { p.pone('bronce'); for (const x of [1.3, 2.05, 2.8]) p.en(lugar(x, 0.58, 4.2, { gx: PI / 2 }), (o) => o.cilindro(0.2, 0, 0.06, 6)); });
    tambor(p, 1.2, 1.15, 2.75, 'bronce'); tambor(p, 1.2, 1.15, 3.5, 'chapa'); cajon(p, 2.05, 1.15, 3.1, 0.85, 0.08); cajon(p, 2.88, 1.15, 2.85, 0.65, 0.2); tambor(p, -0.2, 0.22, 3.7, 'bronce');
    mastil(p, -3.9, 0.2, 3.9, 4.2, { ancho: 1.2, caida: 0.75, tela: 'bando', palo: 'bronce', r: 0.05 });
  },

  /** Cuartel de cuatro alas alrededor de un patio, con torre en cada esquina, media lona tendida y pórtico al medio. Adelante, el patio de formar, cercado con placas de blindaje. */
  cuartel(p) {
    p.pone('basalto').losa(11.5, 11.5, 0.25, { n: 7, borde: 'hierro' }); anillo(p, [-5.1, -5.1, 5.1, 1.5], [-3.1, -3.3, 3.1, -0.4], [4.7, 3.5]);
    for (const [x, z] of [[-4.75, -4.75], [4.75, -4.75], [4.75, 1.15], [-4.75, 1.15]]) { torre(p, x, z, 1.7, 5.9, { remate: 0.45 }); if (z < 0) equipo(p, 'aire', x, 5.9, z, 0.85); else equipo(p, 'luz', x, 5.9, z, 1, x > 0 ? 0.5 : -0.5); }
    fondo(p, 5.1, -5.1, 1.7, 4, 3);
    // la lona cubre medio patio y cuelga un poco al medio
    p.pone('lona').perfil(Array.from({ length: 6 }, (_, i) => [0.1 + 0.66 * i, 3.85 - 0.5 * sin((i / 5) * PI)]), -3.45, -0.25, { tapas: false }); p.pone('bronce'); for (const x of [0.1, 3.4]) p.barra([x, 3.87, -3.45], [x, 3.87, -0.25], 0.09, 4, { puntas: false });
    // los costados: dos nichos y un paño, que el muro pelado parecía el fondo de una caja
    for (const q of [-1, 1]) { p.pone('ventana'); for (const z of [-3.1, -0.5]) p.cartel([q * 5.12, 1, z + q * 0.7], [q * 5.12, 1, z - q * 0.7], [q * 5.12, 4, z - q * 0.7], [q * 5.12, 4, z + q * 0.7]); p.pone('estandarte').cartel([q * 5.2, 1.2, -1.8 + q * 0.45], [q * 5.2, 1.2, -1.8 - q * 0.45], [q * 5.2, 3.6, -1.8 - q * 0.45], [q * 5.2, 3.6, -1.8 + q * 0.45]); }
    p.fino(() => p.pone('hojas', { tono: 1.1 }).caja(-2.4, 0.25, -2.5, -0.7, 0.75, -1.2));
    p.pone('ventana').cartel([-3.7, 0.9, 1.6], [-2.2, 0.9, 1.6], [-2.2, 3.9, 1.6], [-3.7, 3.9, 1.6]); p.cartel([2.2, 0.9, 1.6], [3.7, 0.9, 1.6], [3.7, 3.9, 1.6], [2.2, 3.9, 1.6]);
    p.pone('porton').cartel([-1.1, 0.25, 1.62], [1.1, 0.25, 1.62], [1.1, 3.2, 1.62], [-1.1, 3.2, 1.62]); portico(p, -2.05, 2.05, 1.5, 3.1, 3.5, 4); p.pone('marmol'); escalera(p, -1.9, 1.9, 3.1, 0.5, 2, 0.28);
    placas(p, [-5.38, 2.5], [-5.38, 5.35], 0.2, 1.1, { n: 2 }); placas(p, [-5.3, 5.42], [-2.4, 5.42], 0.2, 1.1, { n: 2 }); placas(p, [2.4, 5.42], [5.3, 5.42], 0.2, 1.1, { n: 2 }); placas(p, [5.38, 5.35], [5.38, 2.5], 0.2, 1.1, { n: 2 });
    mastil(p, 4.3, 0.2, 4.2, 6.8, { ancho: 1.7, caida: 1.7, tela: 'estandarte', palo: 'bronce', punta: 'bronce' }); cajon(p, -4.1, 0.25, 4.2, 0.9, 0.2); cajon(p, -3.2, 0.25, 4.4, 0.7, 0.9); p.pone('hierro'); for (const x of [-4.5, -4.1, -3.7]) p.fino(() => p.en(lugar(x, 0.25, 3.0, { gx: -0.35 }), (o) => o.caja(-0.17, 0, -0.04, 0.17, 0.85, 0.05))); baliza(p, -1.55, 3.05, 3.2); baliza(p, 1.55, 3.05, 3.2);
  },

  /** Taller en anillo con el horno al aire en el medio, y adelante un viaducto de tres arcos: es el pórtico; por arriba van el riel de la grúa y los caños que enfrían el horno. */
  fabrica(p) {
    p.pone('basalto').losa(14.5, 14.5, 0.25, { n: 8, borde: 'hierro' }); huellas(p, 0, 1.4, 7.2, 0.25, 1); anillo(p, [-6.9, -6.9, 6.9, 1.3], [-3.3, -5.1, 3.3, -1.5], [5, 3.8]);
    p.pone('viga', { tono: 0.35 }).cartel([-1.75, 0.25, 1.33], [1.75, 0.25, 1.33], [1.75, 4.3, 1.33], [-1.75, 4.3, 1.33]); p.pone('ventana', { ajusta: false }); for (const x of [-4.4, 4.4]) p.cartel([x - 1.5, 0.6, 1.33], [x + 1.5, 0.6, 1.33], [x + 1.5, 3.6, 1.33], [x - 1.5, 3.6, 1.33]);
    p.en(lugar(0, 0, -3.3), (o) => { o.pone('hierro').torno([[1.6, 0.2], [1.5, 1.5], [1.2, 1.9]], 12, { suave: 20 }); o.pone('bronce').torno([[1.3, 1.85], [1.3, 2.1], [0.95, 2.1], [0.95, 1.7]], 12, { suave: 20 }); o.pone('foco').torno([[0.96, 1.8], [0, 1.95]], 12); });
    for (const x of [-6.2, 6.2]) { torre(p, x, -6.2, 1.9, 6.9); equipo(p, 'aletas', x, 6.9, -6.2, 1.15); }
    fondo(p, 6.9, -6.9, 2.6, 4.2, 4);
    // viaducto: la viga de hierro, el canto de bronce y dos caños gruesos con sus bridas, que bajan a la derecha
    arcos(p, [-6.55, -2.35, 2.35, 6.55], 1, 1.75, 2.95, 4.1, 6.5); p.pone('bronce').caja(-7.15, 6.42, 1.6, 7.15, 6.72, 3.1, { sin: '' }); p.pone('hierro').caja(-7.05, 6.72, 1.72, 7.05, 7.3, 2.98); for (const x of [-2.35, 2.35]) colgado(p, x, 1.4, 4, 3.06, 0.95);
    p.pone('bronce', { tono: 1.1 }); for (const z of [2.05, 2.65]) p.barra([-6.8, 7.55, z], [6.8, 7.55, z], 0.23, 8); p.pone('hierro'); for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) p.caja(x - 0.14, 7.28, 1.75, x + 0.14, 7.86, 2.95);
    p.pone('bronce', { tono: 1.1 }); cano(p, [[6.85, 7.3, 3.2], [6.85, 0.9, 3.2]], 0.2, 7); p.pone('hierro').caja(6.2, 0.2, 3.05, 7.15, 1.5, 4.9); p.pone('bando').caja(6.32, 1.5, 3.3, 7.05, 1.58, 4.7);
    // grúa: corre por la cornisa y baja la torreta sobre el casco
    p.parte('vaiven', [0, 0, 0], () => { p.pone('bronce', { tono: 0.9 }); for (const s of [-0.55, 0.55]) p.caja(s - 0.16, 6.72, 1.3, s + 0.16, 7.08, 6, { sin: '' }); p.pone('hierro').caja(-0.8, 7.05, 1.4, 0.8, 8, 2.9); p.pone('bronce').en(lugar(0, 6.9, 5.3, { gz: PI / 2 }), (o) => o.cilindro(0.3, -0.6, 0.6, 8, { abajo: true })); p.pone('viga').barra([0, 2.9, 5.3], [0, 6.8, 5.3], 0.05, 4); p.pone('hierro').tronco([[-0.85, 4.5], [0.85, 4.5], [1, 5.3], [0.6, 6.1], [-0.6, 6.1], [-1, 5.3]], [[2.2, 0], [2.65, 0], [2.95, 0.3]], { sin: '' }); }, { eje: 0, v: 1.3 });
    p.pone('hierro', { tono: 0.8 }).tronco([[-1.4, 3.7], [1.4, 3.7], [1.4, 6.6], [0.9, 7], [-0.9, 7], [-1.4, 6.6]], [[0.65, 0], [1.25, 0], [1.45, 0.25]], { sin: '' }); p.pone('viga', { tono: 0.8 }); for (const s of [-1.5, 1.5]) p.caja(s - 0.28, 0.25, 3.6, s + 0.28, 0.95, 6.9, { bisel: 0.18 });
    // toldo sobre el patio de la izquierda
    vela(p, [-6.9, 4.4, 3], [-2.95, 4.4, 3], [-3.3, 3.1, 6.7], [-6.8, 3.1, 6.7], 0.45, { n: 5, m: 3 }); p.pone('bronce'); for (const x of [-6.8, -3.3]) p.barra([x, 0.2, 6.75], [x, 3.2, 6.7], 0.09, 5); cajon(p, -4.6, 0.25, 5.2, 1, 0.2); cajon(p, -5.8, 0.25, 5.4, 0.8, 0.5); tambor(p, 3.7, 0.25, 4.2, 'bronce'); tambor(p, 4.5, 0.25, 4, 'hierro'); cajon(p, 4.3, 0.25, 6.3, 0.9, 0.4); baliza(p, -6.95, 7.3, 2.95, 0.2); baliza(p, 6.95, 7.3, 2.95, 0.2);
  },

  /** La rotonda: galería redonda de columnas con el techo abierto, y saliendo del hueco una esfera de anillos de bronce que gira. */
  arsenal(p) {
    p.pone('basalto').losa(11.5, 11.5, 0.3, { n: 7, chaflan: 2.2, borde: 'hierro' }); const Z = -0.75, Y = 6.35;
    p.en(lugar(0, 0, Z), (o) => { o.pone('hierro').torno([[4.75, 0.2], [4.75, 0.9], [3.4, 0.9]], 18, { suave: 20 }); o.pone('ventana').torno([[3.55, 0.8], [3.55, 4]], 18); ronda(12, (a) => columna(o, sin(a) * 4.25, cos(a) * 4.25, 0.8, 3.95, 0.27, 6, false), PI / 12); o.pone('hierro').torno([[4.05, 3.95], [4.6, 3.95], [4.6, 4.5]], 18, { suave: 20 }); o.pone('bronce').torno([[4.6, 4.45], [4.82, 4.55], [4.82, 4.85], [4.55, 4.9]], 18, { suave: 20 }); o.pone('bronce', { tono: 0.82 }).torno([[4.62, 4.85], [2.3, 3.95]], 18); o.pone('hierro', { tono: 1.1 }); for (let k = 0; k < 6; k++) o.torno([[4.56, 5.0], [2.28, 4.12]], 1, { arco: 0.07, desde: (k * PI) / 3 + 0.3 }); o.pone('bronce').torno([[2.3, 3.98], [2.3, 4.1], [2.1, 4.1], [2.1, 3.7]], 18, { suave: 20 }); o.pone('ventana').torno([[2.12, 3.75], [2.12, 0.3]], 18); });
    p.en(lugar(0, 0, Z), (o) => { o.pone('marmol').torno([[1.3, 0.25], [1.3, 0.9], [0.75, 1.2], [0.62, 3.2], [1, 3.6], [1, 3.8], [0, 3.8]], 12, { suave: 30 }); }); const media = Array.from({ length: 6 }, (_, k) => { const a = PI + (k / 5) * PI; return [cos(a) * 2.25, Y + sin(a) * 2.25, Z]; }); p.pone('bronce', { tono: 0.8 }); cano(p, media, 0.13, 5); for (const s of [-1, 1]) p.en(lugar(s * 2.25, Y, Z), (o) => o.torno([[0, -0.3], [0.28, 0], [0, 0.3]], 6));
    p.parte('gira', [0, Y, Z], () => { p.pone('bronce', { tono: 1.15 }); p.en(lugar(0, Y, Z, { gx: PI / 2 }), (o) => aro3(o, 1.95, 0.1)); p.en(lugar(0, Y, Z, { gz: 0.41 }), (o) => { aro3(o, 1.9, 0.1); o.torno([[1.55, 0.98], [1.7, 0.98], [1.7, 1.12], [1.55, 1.12]], 12, { suave: 20 }); }); p.en(lugar(0, Y, Z, { gz: PI / 2 }), (o) => aro3(o, 1.95, 0.08)); }, { eje: 1, v: 0.35 });
    p.parte('trabaja', [0, Y, Z], () => { p.pone('bando').en(lugar(0, Y, Z, { gx: PI / 2, gz: 1.1 }), (o) => aro3(o, 1.4, 0.12, 12)); }, { eje: 1, v: -2.4 }); p.pone('agua').en(lugar(0, Y, Z), (o) => o.torno([[0, -0.72], [0.62, -0.36], [0.72, 0], [0.62, 0.36], [0, 0.72]], 8, { suave: 70 })); p.pone('bronce').barra([0, 3.8, Z], [0, Y - 0.4, Z], 0.12, 5);
    for (const x of [-4.1, 4.1]) { torre(p, x, 3.75, 1.9, 4.7); equipo(p, 'aletas', x, 4.7, 3.75, 1.1, PI / 2); colgado(p, x, 1.4, 3.6, 4.74, 0.95); } p.pone('porton').cartel([-1, 0.5, 3.35], [1, 0.5, 3.35], [1, 3, 3.35], [-1, 3, 3.35]); p.pone('travertino').caja(-1.6, 0.3, 2.4, 1.6, 3.3, 3.3); portico(p, -1.75, 1.75, 2.9, 4.95, 3.3, 4); p.pone('marmol'); escalera(p, -1.7, 1.7, 4.95, 0.55, 2, 0.3); baliza(p, -1.75, 3.65, 5.05); baliza(p, 1.75, 3.65, 5.05);
  },

  /** La arena: el plato de posarse, de chapa, entre dos medias gradas con su techo. Atrás, la torre de control y un hangar de tres portones. */
  pista(p) {
    p.pone('basalto').losa(14.5, 14.5, 0.4, { n: 8, borde: 'hierro' }); const Z = 1;
    p.en(lugar(0, 0, Z), (o) => { o.pone('bronce').torno([[5.5, 0.3], [5.5, 0.66], [5.38, 0.72], [4.9, 0.72]], 28, { suave: 20 }); disco(o.pone('mosaico'), 0.72, 4.95, 28);
      for (const c of [0, PI]) { const an = 1.86, d = c - an / 2; o.pone('travertino', { tono: 1.08 }).torno([[7.1, 0], [7.1, 1.85], [6.7, 1.85], [6.7, 1.45], [6.3, 1.45], [6.3, 1.05], [5.95, 1.05], [5.95, 0.6]], 12, { arco: an, desde: d, suave: 20 }); o.pone('hierro').torno([[7.16, 0], [7.16, 1.2]], 12, { arco: an, desde: d }); o.pone('bronce').torno([[7.18, 1.75], [7.18, 2.05], [6.88, 2.05], [6.88, 1.8]], 12, { arco: an, desde: d, suave: 20 });
        for (const e of [d, d + an]) o.en(lugar(cos(e) * 6.5, 0, sin(e) * 6.5, { gy: -e }), (q) => { q.pone('travertino').caja(-0.75, 0.3, -0.3, 0.68, 2.25, 0.3); q.pone('bronce').caja(-0.82, 2.15, -0.38, 0.75, 2.36, 0.38, { sin: '' }); });
        const t = 1.2; o.pone('lona').torno([[7.1, 3.5], [6.6, 3.25], [5.9, 3.05]], 7, { arco: t, desde: c - t / 2 }); o.pone('bronce').torno([[7.12, 3.42], [7.16, 3.58], [7, 3.52]], 7, { arco: t, desde: c - t / 2 }).torno([[5.92, 2.98], [5.84, 3.04], [5.96, 3.12]].reverse(), 7, { arco: t, desde: c - t / 2 }); o.pone('bronce'); for (const k of [-0.5, 0, 0.5]) { const e = c + k * t; o.barra([cos(e) * 7, 1.9, sin(e) * 7], [cos(e) * 7, 3.5, sin(e) * 7], 0.07, 4); } }
      for (const s of [-1, 1]) for (const q of [-1, 1]) equipo(o, 'luz', s * 3.88, 2.36, q * 5.21, 0.9, Math.atan2(-s * 3.88, -q * 5.21)); ronda(8, (a) => baliza(o, sin(a) * 5.2, 0.7, cos(a) * 5.2, 0.17), PI / 8); });
    // la torre: fuste de chapa y piedra, y arriba la cabina vidriada que vuela, con el radar plano
    p.en(lugar(5.5, 0, -5.5), (o) => { o.pone('hierro').tronco(cuadro(1.3), [[-3, 0], [1.6, 0], [1.7, 0.12]], { sin: 'y-y+' }); o.pone('ventana', { ajusta: true }).tronco(cuadro(1.18), [[1.65, 0], [4.7, 0]], { sin: 'y-y+' }); cinta(o.pone('bronce'), [[1.18, 4.55], [1.5, 4.85], [1.5, 5.05]]); o.pone('agua', { tono: 0.5 }).tronco(cuadro(1.5), [[5.05, 0], [6.15, -0.2]], { sin: 'y-y+' }); o.pone('bronce'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.barra([a * 1.52, 5, b * 1.52], [a * 1.72, 6.15, b * 1.72], 0.1, 4, { puntas: false }); o.pone('hierro').tronco(cuadro(1.85), [[6.12, 0], [6.4, 0], [6.6, 0.3]], { sin: '' }); cinta(o.pone('bronce'), [[1.9, 6.1], [1.9, 6.3]]); });
    equipo(p, 'panel', 5.1, 6.6, -5.2, 1, PI - 0.4); mastil(p, 6.3, 6.6, -6.3, 2.6, { ancho: 1.6, caida: 1.2, tela: 'estandarte', palo: 'bronce', punta: 'bronce', r: 0.07 });
    cobertizo(p, -3.75, -5.75, 5.6, 2.5, 4, 3, PI / 2, { cara: 'travertino' }); for (const x of [-5.6, -3.75, -1.9]) { p.pone('porton').cartel([x - 0.7, 0.42, -4.45], [x + 0.7, 0.42, -4.45], [x + 0.7, 2.5, -4.45], [x - 0.7, 2.5, -4.45]); } p.pone('hierro').en(lugar(-3.75, 3, -4.6, { gx: 0.3 }), (o) => o.caja(-2.8, 0, 0, 2.8, 0.1, 0.8, { sin: '' }));
    for (let i = 0; i < 3; i++) tambor(p, 0.6 + i * 0.7, 0.4, -6.4, i % 2 ? 'hierro' : 'bronce'); cajon(p, 2.8, 0.4, -5.7, 1, 0.3);
  },

  /** Torre de campamento, petisa: zócalo de hierro, travertino, un paño en cada cara, el remate corrido de chapa con su filete de bronce y placas de blindaje alrededor. */
  nido(p, { arma }) {
    p.pone('basalto').losa(5.4, 5.4, 0.2, { n: 3, borde: 'hierro' }); const y = 2.7; p.pone('hierro').tronco(cuadro(1.72), [[0.15, 0], [0.9, 0], [1, 0.12]], { sin: 'y-y+' }); p.pone('travertino').tronco(cuadro(1.6), [[0.95, 0], [2.2, 0.08]], { sin: 'y-y+' }); p.pone('basalto').tronco(cuadro(1.97), [[y - 0.02, 0], [y, 0]]);
    cinta(p.pone('hierro'), [[1.52, 2.15], [1.97, 2.4], [1.97, y + 0.5]]); cinta(p.pone('bronce'), [[2.03, y + 0.42], [2.03, y + 0.6], [1.76, y + 0.6]]); cinta(p.pone('hierro', { tono: 0.9 }), [[1.76, y + 0.6], [1.76, y]]); for (const a of [0, 1, 2, 3]) p.en(lugar(0, 0, 0, { gy: (a * PI) / 2 }), (o) => { o.pone('hierro').caja(-0.62, y + 0.3, 1.72, 0.62, y + 0.92, 2.08); o.pone('bando').caja(-0.55, y + 0.92, 1.76, 0.55, y + 0.98, 2.04); if (a !== 2) colgado(o, 0, 0.85, 2.3, 1.66, 0.95); });
    placas(p, [-2.45, 2.52], [-0.8, 2.52], 0.15, 0.95); placas(p, [0.8, 2.52], [2.45, 2.52], 0.15, 0.95); placas(p, [-2.52, 0.2], [-2.52, 2.4], 0.15, 0.95); placas(p, [2.52, 2.4], [2.52, 0.2], 0.15, 0.95); p.fino(() => { p.pone('tablon'); for (const s of [-0.25, 0.25]) p.barra([s, 0.2, -2.5], [s, y + 0.5, -1.95], 0.05, 4); for (let i = 0; i < 6; i++) p.barra([-0.25, 0.6 + i * 0.4, -2.43 + i * 0.075], [0.25, 0.6 + i * 0.4, -2.43 + i * 0.075], 0.035, 3); }); arma('mg', [0, y, 0], 1.75);
  },

  /** Batería de campaña: terraplén cuadrado de travertino, blindaje de chapa sobre cada cara y postes de hierro con remate de bronce. */
  canon(p, { arma }) {
    p.pone('basalto').losa(5.7, 5.7, 0.15, { n: 3, borde: 'hierro' }); p.pone('travertino').tronco(cuadro(2.72), [[0.1, 0], [0.95, 0.26]], { sin: 'y-y+' }); p.pone('basalto').tronco(cuadro(2.5), [[0.9, 0], [0.96, 0]], { sin: 'y-' });
    for (const a of [0, 1, 2, 3]) p.en(lugar(0, 0, 0, { gy: (a * PI) / 2 }), (o) => { placas(o, [-1.86, 2.2], [1.86, 2.2], 0.9, 0.95, { n: 2 }); o.pone('hierro').caja(1.95, 0.1, 1.95, 2.4, 1.95, 2.4); o.pone('bronce').tronco([[1.95, 1.95], [2.4, 1.95], [2.4, 2.4], [1.95, 2.4]], [[1.9, -0.06], [2.05, -0.06], [2.25, 0.2]]); for (const x of [-0.95, 0.95]) o.pone('estandarte').cartel([x - 0.45, 0.2, 2.88], [x + 0.45, 0.2, 2.88], [x + 0.45, 1.5, 2.62], [x - 0.45, 1.5, 2.62], { doble: true }); }); arma('obus', [0, 1, 0], 1.2);
  },
};

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): templete: podio de travertino, cuatro columnas de mármol y el techo de tejas con su bronce. Medidas a ojo. */
export const REMATE = (o) => { o.pone('travertino').caja(-1.65, 0, -1.65, 1.65, 0.7, 1.65, { bisel: 0.1 }); o.pone('basalto').caja(-0.95, 0.7, -0.95, 0.95, 3.5, 0.95); o.pone('marmol'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.en(lugar(sx * 1.3, 0.7, sz * 1.3), (q) => q.cilindro(0.2, 0, 2.8, 7, { r1: 0.16 })); o.pone('travertino').caja(-1.6, 3.5, -1.6, 1.6, 3.85, 1.6, { sin: '' }); techo(o, -1.6, 1.6, -1.6, 1.6, 3.85, 1.05, { eje: 'z', capa: 'teja', timpano: 'travertino', alero: 0.2 }); o.pone('bronce').barra([0, 4.9, 1.7], [0, 5.9, 1.7], 0.08, 5, { r1: 0.02 }); };

/**
 * Lo que va en el campo y no es un edificio: el águila de la legión. src/vista/propio/NRE.js la pone al lado del primero de la legión, de cara al que mira.
 * De campaña y no de museo: un palo de hierro, un águila de aluminio de perfil con las alas cerradas, y colgada del travesaño la tabla con el número. Los galones van debajo, uno por grado.
 */
const chapon = (p, L, z = 0.05) => p.perfil(L, -z, z, { cerrado: true, suave: 0 });
/** Un trazo derecho del número, de (x0, y0) a (x1, y1), con `g` de ancho. */
const trazo = (p, x0, y0, x1, y1, g = 0.11) => { const l = hypot(x1 - x0, y1 - y0), u = (-(y1 - y0) / l) * g * 0.5, v = ((x1 - x0) / l) * g * 0.5; chapon(p, [[x0 + u, y0 + v], [x0 - u, y0 - v], [x1 - u, y1 - v], [x1 + u, y1 + v]], 0.09); };
/** Lo mismo con un borde oscuro que asoma `e` metros alrededor: sin él, claro sobre pasto seco o sobre litio, el pájaro se perdía. */
const perfilado = (p, pintura, tono, L, z, e = 0.055) => { const x = L.reduce((a, q) => a + q[0], 0) / L.length, y = L.reduce((a, q) => a + q[1], 0) / L.length; p.pone('hierro', { tono: 0.3 }); chapon(p, L.map(([a, b]) => { const d = hypot(a - x, b - y) || 1; return [a + ((a - x) / d) * e, b + ((b - y) / d) * e]; }), 0.03); p.pone(pintura, { tono }); chapon(p, L, z); };
/** La tabla, con su número a los dos lados: `f(p)` dibuja los trazos en un cuadro de 0,6 de alto con el centro en 0. */
const ALTO = 4.1, tabla = (ancho, f) => (p) => p.en(lugar(0, ALTO - 0.72, 0.1, { e: 1.2 }), (o) => { o.pone('bronce', { tono: 1.2 }); chapon(o, [[-ancho - 0.08, -0.43], [ancho + 0.08, -0.43], [ancho + 0.08, 0.43], [-ancho - 0.08, 0.43]], 0.045); o.pone('hierro', { tono: 0.35 }); chapon(o, [[-ancho, -0.36], [ancho, -0.36], [ancho, 0.36], [-ancho, 0.36]], 0.06); o.pone('marmol', { tono: 1.5 }); f(o); });
/** Media pared de escudos del Testudo: tres, encimados como tejas y un poco combados, colgados de una bisagra en el origen. `s`: hacia +x o hacia -x. En marcha se pliega contra el costado; parado, se abre. */
const pared = (s) => (p) => {
  for (let k = 0; k < 3; k++) p.en(lugar(s > 0 ? 0.12 + k * 0.76 : -0.96 - k * 0.76, 0.32, k % 2 ? 0.09 : -0.03), (o) => {
    const L = (y, e) => [[0, 0], [0.24, 0.1], [0.6, 0.1], [0.84, 0]].map(([x, z]) => [x, y, z + e]); o.pone('bando', { tono: 0.95 }); for (const c of [0, 1]) for (let i = 0; i < 3; i++) { const A = L(0, c * 0.09), B = L(1.62, c * 0.09), q = [A[i], A[i + 1], B[i + 1], B[i]]; o.tapa(c ? q : q.reverse()); }
    o.pone('bronce', { tono: 1.25 }); for (const y of [0, 1.56]) for (let i = 0; i < 3; i++) { const A = L(y, 0), n = L(y, 0)[i + 1]; o.barra([A[i][0], y + 0.04, A[i][2] + 0.045], [n[0], y + 0.04, n[2] + 0.045], 0.065, 4, { puntas: false }); } for (const x of [0, 0.84]) o.barra([x, 0, 0.045], [x, 1.62, 0.045], 0.05, 4, { puntas: false });
    o.pone('marmol', { tono: 1.15 }).caja(0.35, 0.1, 0.02, 0.49, 1.5, 0.215, { sin: '' }); o.pone('bronce', { tono: 1.5 }); o.caja(0.29, 0.66, -0.02, 0.55, 0.94, 0.27, { sin: '' });
  });
  p.pone('hierro', { tono: 0.7 }).barra([0, 0.35, 0], [0, 1.9, 0], 0.09, 6); p.barra([0, 0.7, -0.06], [s * 2.3, 0.7, -0.06], 0.05, 4); p.barra([0, 1.55, -0.06], [s * 2.3, 1.55, -0.06], 0.05, 4);
};
export const PROPIOS = {
  aguila(p) {
    p.pone('hierro', { tono: 0.6 }).barra([0, 0, 0], [0, ALTO + 0.1, 0], 0.06, 6); p.barra([-0.95, ALTO - 0.1, 0], [0.95, ALTO - 0.1, 0], 0.055, 5); p.pone('bronce', { tono: 1.3 }); for (const s of [-1, 1]) p.barra([s * 0.95, ALTO - 0.1, 0], [s * 1.08, ALTO - 0.1, 0], 0.095, 6); p.torno([[0.24, ALTO], [0.3, ALTO + 0.1], [0.2, ALTO + 0.22], [0, ALTO + 0.22]], 8, { suave: 0 });
    p.en(lugar(-0.05, ALTO + 0.2, 0, { e: 1.55 }), (o) => {
      // de perfil, mirando a la derecha. Todo con piezas sin huecos, que se tapan una con otra: cola, patas, cuerpo, cuello, cabeza, pico. El aluminio va gris claro, y el ala más oscura: blanca y pareja era una paloma
      perfilado(o, 'chapa', 0.6, [[-0.3, 0.3], [-0.66, -0.2], [-0.5, -0.29], [-0.36, -0.25], [-0.1, 0.16]], 0.05); for (const x of [-0.05, 0.13]) perfilado(o, 'bronce', 1.35, [[x - 0.05, 0.2], [x - 0.03, 0], [x + 0.15, 0], [x + 0.14, 0.06], [x + 0.08, 0.2]], 0.06, 0.03);
      perfilado(o, 'chapa', 1.12, [[-0.3, 0.32], [-0.14, 0.14], [0.14, 0.14], [0.36, 0.42], [0.38, 0.62], [0.24, 0.84], [-0.02, 0.8]], 0.12); perfilado(o, 'marmol', 1.2, [[0.0, 0.78], [0.3, 0.72], [0.34, 0.9], [0.31, 1.04], [0.08, 1.06], [0.0, 0.96]], 0.1);
      perfilado(o, 'bronce', 1.5, [[0.3, 0.88], [0.42, 0.87], [0.47, 0.74], [0.56, 0.88], [0.5, 1.0], [0.31, 1.03]], 0.08, 0.045); o.pone('hierro', { tono: 0.25 }); chapon(o, [[0.14, 0.93], [0.3, 0.9], [0.3, 0.95], [0.12, 1.0]], 0.115);                                                     // el ojo, con la ceja caída para adelante: es lo que la hace brava
      // el ala cerrada, en tres hojas que bajan hacia la cola, cada una con su filo oscuro
      for (const [t, z, L] of [[0.5, 0.14, [[-0.76, -0.02], [-0.62, -0.08], [0.06, 0.34], [0.18, 0.66], [-0.04, 0.8], [-0.24, 0.68]]], [0.72, 0.16, [[-0.58, 0.16], [-0.44, 0.1], [0.08, 0.44], [0.18, 0.7], [-0.03, 0.82], [-0.22, 0.7]]], [0.95, 0.18, [[-0.36, 0.38], [-0.2, 0.34], [0.1, 0.54], [0.18, 0.74], [-0.01, 0.85], [-0.18, 0.74]]]]) { o.pone('hierro', { tono: 0.3 }); chapon(o, L.map(([x, y]) => [x - 0.03, y - 0.045]), z - 0.008); o.pone('chapa', { tono: t }); chapon(o, L, z); }
    });
  },
  uno: tabla(0.42, (o) => { trazo(o, 0, -0.24, 0, 0.24, 0.13); for (const y of [-0.26, 0.26]) trazo(o, -0.15, y, 0.15, y, 0.07); }),
  cinco: tabla(0.46, (o) => { trazo(o, -0.24, 0.27, 0.0, -0.27, 0.13); trazo(o, 0.24, 0.27, 0.0, -0.27, 0.08); for (const s of [-1, 1]) trazo(o, s * 0.24 - 0.12, 0.27, s * 0.24 + 0.12, 0.27, 0.07); }),
  doce: tabla(0.72, (o) => { trazo(o, -0.58, 0.26, -0.16, -0.26, 0.13); trazo(o, -0.16, 0.26, -0.58, -0.26, 0.08); for (const x of [0.12, 0.44]) { trazo(o, x, -0.24, x, 0.24, 0.12); for (const y of [-0.26, 0.26]) trazo(o, x - 0.13, y, x + 0.13, y, 0.07); } }),
  pared: pared(1), pared2: pared(-1),
  /** Un galón, para debajo de la tabla: con el segundo grado va otro más abajo. */
  galon(p) { p.pone('bronce', { tono: 1.9 }).en(lugar(0, 2.62, 0.1, { e: 1.15 }), (o) => { for (const s of [-1, 1]) chapon(o, s > 0 ? [[0, 0], [0.42, -0.22], [0.42, -0.04], [0, 0.18]] : [[-0.42, -0.22], [0, 0], [0, 0.18], [-0.42, -0.04]], 0.05); }); },
};
