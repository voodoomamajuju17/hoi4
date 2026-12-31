/**
 * Edificios del Shogunato. Un astillero en seco que nunca paró: naves azul noche con los cantos cortados y un riel dorado en cada canto, un dique hundido entre dos barras y la grúa pórtico dorada pasando por encima de todo.
 * Sale del monumento del mod (Edo de los Diques). El color de la facción va siempre colgado, en paños: nunca en un techo.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs ZJP --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs ZJP,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs ZJP                                  todo, a public/edificios
 */
import { baliza, cano, lugar, mastil, poli, ronda, ventilador } from './muebles.mjs';
import { aviso, chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, hypot, PI } = Math;

// NOCHE, chapa y muro; ORO, la pintura de las grúas; LOSA, muelle; FONDO, piso del dique
const NOCHE = hex(0x304156), CLARA = hex(0x506881), HONDA = hex(0x1b2636), ORO = hex(0xb5822a), SOL = hex(0xe9b94e), FONDO = hex(0x555c5d), LOSA = hex(0x949a98), AMBAR = hex(0xf2b765), VERDE = hex(0xa8dfe0);

/**
 * Pinturas: nombre: [metros que mide, (x, y) => ({ c: color, h: relieve en metros, r: aspereza, b: 1 donde va el color de la facción, e: luz propia })]. Hasta 14, más las dos de las armas; entre todos los edificios.
 * Los metros tienen que ser múltiplo de lo que se repita adentro, así empalma. Las de COMUN (obra, tierra, trigo, hojas, tablon, cano, bolsa, algas, bando…) ya están: se usan por su nombre, sin ponerlas acá.
 */
export const PINTURAS = {
  // chapa acanalada de los techos: un nervio claro cada 75 cm, y cada tres metros la junta de una plancha con la otra
  chapa: [3, (x, y) => { const u = mod(x, 0.75) / 0.75, f = u < 0.16 || u > 0.84, n = nubes(x, y, 5, 5, 3), g = grilla(x, y, 1.5, 3, 0.5), t = dado(g.i, g.j, 5); return { c: por(mezcla(NOCHE, CLARA, n * 0.4 + t * 0.16 + (f ? 0.52 : 0.04)), 1 - linea(g.d, 0.03) * 0.34 - chorrea(x, y, 4) * 0.08), h: f ? 0.09 : 0, r: 0.46 }; }],
  // planchas del muro: de 1,5 × 1, soldadas a mano, cada una un poco distinta
  muro: [3, (x, y) => { const g = grilla(x, y, 1.5, 1), n = nubes(x, y, 6, 6, 4), t = dado(g.i, g.j, 9); return { c: por(mezcla(hex(0x2a3a51), hex(0x4d6380), n * 0.55 + t * 0.35), 1 - linea(g.d, 0.03) * 0.34 - chorrea(x, y, 5) * 0.14), h: suave(0, 0.05, g.d) * 0.03, r: 0.5 }; }],
  // la pintura de las grúas: una junta con sus bulones cada dos metros
  oro: [2, (x, y) => { const n = nubes(x, y, 4, 4, 3), j = min(mod(x, 2), 2 - mod(x, 2)), b = abs(j - 0.1) < 0.028 && mod(y, 0.2) < 0.06; return { c: por(mezcla(ORO, SOL, 0.35 + n * 0.55), (1 - linea(j, 0.03) * 0.3) * (b ? 0.75 : 1)), h: 0, r: 0.36 }; }],
  // losa de muelle
  muelle: [4, (x, y) => { const g = grilla(x, y, 2, 2), n = nubes(x, y, 7, 7, 3), t = dado(g.i, g.j, 2), m = suave(0.55, 0.85, nubes(x, y, 4, 4, 11)); return { c: por(mezcla(LOSA, hex(0xc0c3ba), n * 0.6 + t * 0.35), (1 - linea(g.d, 0.035) * 0.38) * (1 - m * 0.12)), h: suave(0, 0.05, g.d) * 0.02, r: 0.9 }; }],
  // fondo del dique: hormigón mojado, en paños largos
  fondo: [4, (x, y) => { const g = grilla(x, y, 4, 2), n = nubes(x, y, 7, 7, 5), m = suave(0.5, 0.8, nubes(x, y, 3, 3, 8)); return { c: por(mezcla(FONDO, hex(0x7d8480), n), (1 - linea(g.d, 0.045) * 0.42) * (1 - m * 0.22)), h: 0, r: 0.8 - m * 0.35 }; }],
  aviso: [1, (x, y) => ({ c: aviso(x, y, 0.5) > 0.5 ? hex(0xd9a83f) : hex(0x1d2732), h: 0, r: 0.6 })],
  acero: [2, (x, y) => { const n = nubes(x, y, 6, 6, 3), g = grilla(x, y, 2, 1); return { c: por(mezcla(hex(0x4b545c), hex(0x848e95), n), 1 - linea(g.d, 0.02) * 0.22), h: 0, r: 0.45 }; }],
  luz: [1, () => ({ c: VERDE, h: 0, r: 0.4, e: 0.9 })],
  // justa: ventana corrida, angosta y prendida, tres vidrios por tramo de dos metros
  ventana: [2, (x, y) => { const u = mod(x, 2 / 3), m = u < 0.05 || u > 0.617, z = y < 0.2 || y > 1.8, n = nubes(x, y, 5, 5, 6); return { c: m || z ? HONDA : mezcla(hex(0xc7823c), AMBAR, suave(0.1, 1.5, y) * 0.6 + n * 0.4), h: m || z ? 0.05 : 0, r: 0.3, e: m || z ? 0 : 0.72 }; }],
  // justa: persiana de chapa con marco dorado y franja de aviso abajo
  porton: [1, (x, y) => { const m = min(x, 1 - x) < 0.055 || y > 0.94, z = y < 0.14, s = mod(y * 12, 1), n = nubes(x, y, 5, 5, 3); return { c: m ? mezcla(ORO, SOL, 0.3 + n * 0.4) : z ? (mod((x + y) * 7, 1) > 0.5 ? hex(0xd9a83f) : hex(0x1d2732)) : por(mezcla(hex(0x33465d), hex(0x5a7390), n * 0.4 + s * 0.6), s < 0.16 ? 0.5 : 1), h: 0, r: 0.5 }; }],
  // justa: la boca de la nave vista de afuera. Adentro hay luz de trabajo, dos puentes grúa y un casco en la grada
  taller: [1, (x, y) => {
    const a = abs(x - 0.5), n = nubes(x, y, 5, 5, 3), piso = y < 0.12, viga = (y > 0.7 && y < 0.76) || (y > 0.84 && y < 0.89), col = mod(x * 5 + 0.5, 1) < 0.09 && y > 0.1, casco = a < 0.24 - max(0, y - 0.34) * 0.5 && y > 0.12 && y < 0.44, gancho = a < 0.012 && y > 0.44 && y < 0.72, foco = y > 0.895 && y < 0.95 && mod(x * 8, 1) < 0.55;
    const luz = foco ? 1 : casco || gancho || viga || col ? 0 : piso ? 0.4 : 0.34 + 0.3 * suave(0.6, 0.1, y); return { c: foco ? hex(0xfff0c8) : casco ? hex(0x26303d) : viga ? hex(0x6d5226) : gancho || col ? hex(0x2a2f36) : mezcla(hex(0x9a6a35), AMBAR, 0.2 + n * 0.35 + 0.45 * suave(0.75, 0.1, y)), h: 0, r: 0.8, e: luz };
  }],
  // justo: el paño que cuelga de las vigas, del color de la facción, con vivo oscuro y dos filetes de oro abajo. Liso: cualquier dibujo a ese tamaño parecía una letra
  pano: [1, (x, y) => { const p = 0.8 + 0.2 * cos(x * 6 * PI) * suave(1, 0.2, y) + 0.06 * nubes(x, y, 6, 6, 3), z = y < 0.06 || y > 0.95 || min(x, 1 - x) < 0.05, o = (y > 0.13 && y < 0.17) || (y > 0.21 && y < 0.25); return { c: z ? HONDA : o ? por(SOL, p) : [p, p, p], h: 0, r: 0.9, b: z || o ? 0 : 1 }; }],
  // justo: la tapa del dique, donde bajan las naves. Dos hojas que se abren al medio, borde noche y cuatro escuadras doradas
  plato: [1, (x, y) => {
    const X = (x - 0.5) * 11.6, Y = (y - 0.5) * 11.6, a = abs(X), b = abs(Y), o = max(a, b, (a + b) * 0.7071), g = grilla(X + 20, Y + 20, 2, 2), n = nubes(x, y, 9, 9, 3), m = nubes(x, y, 4, 4, 7), q = max(a, b), junta = a < 0.42 && o < 4.9;
    const esc = q > 2.95 && q < 3.45 && min(a, b) > 1.5, c = o > 5.15 ? mezcla(NOCHE, CLARA, 0.25 + n * 0.5) : o > 4.9 ? mezcla(ORO, SOL, 0.4 + n * 0.4) : esc ? mezcla(ORO, SOL, 0.55 + n * 0.45) : junta ? (a < 0.07 ? hex(0x10161e) : mod((X * Math.sign(X) + Y) / 0.9, 1) > 0.5 ? hex(0xd9a83f) : hex(0x1d2732)) : por(mezcla(LOSA, hex(0xc4c7be), n), 1 - linea(g.d, 0.04) * 0.3 - suave(0.5, 0.8, m) * 0.12);
    return { c, h: 0, r: o > 5.15 ? 0.5 : 0.85 };
  }],
  // agua del dique: oscura y opaca, con una marea corta
  agua: [2, (x, y) => { const n = nubes(x, y, 6, 10, 3), o = 0.5 + 0.5 * sin(y * PI * 4 + nubes(x, y, 4, 4, 6) * 5); return { c: mezcla(hex(0x3c5a62), hex(0x7ba3a8), n * 0.55 + o * 0.3), h: o * 0.02, r: 0.16 }; }],
};

/* ---------------------------------------------------------------------- piezas de la casa */
const cuad = (cx, cz, w, d) => [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]], V = { ajusta: true };
/** Viga de cajón entre dos puntos: `w` a lo ancho, `h` de canto. */
function viga(p, a, b, w, h = w, w1 = w, h1 = h) {
  const d = b.map((v, i) => v - a[i]), l = hypot(...d), y = d.map((v) => v / l), c = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], nn = (m) => { const q = hypot(...m); return m.map((v) => v / q); }, x = nn(c(y, abs(y[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])), z = c(x, y);
  p.en([x, y, z, a], (o) => { const A = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], B = [[-w1 / 2, -h1 / 2], [w1 / 2, -h1 / 2], [w1 / 2, h1 / 2], [-w1 / 2, h1 / 2]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = [[A[j], 0], [A[i], 0], [B[i], l], [B[j], l]].map(([[u, v], t]) => o.v([u, t, v])); o.q(q[0], q[1], q[2], q[3], 0); } });
}
/** Nave a lo largo de z: muro noche y techo casi plano con los dos cantos largos cortados y un riel dorado en cada canto. */
function nave(p, x0, x1, z0, z1, y0, y1, { corte = 0.75, sin = 'y-y+' } = {}) {
  const m = (x0 + x1) / 2, w = (x1 - x0) / 2 + 0.22, k = w - corte * 1.05; p.pone('muro').caja(x0, y0, z0, x1, y1 - corte + 0.1, z1, { sin });
  p.pone('chapa').perfil([[m + w, y1 - corte], [m + w, y1 - corte + 0.16], [m + k, y1], [m - k, y1], [m - w, y1 - corte + 0.16], [m - w, y1 - corte]], z0 - 0.18, z1 + 0.18, { suave: 0 });
  p.pone('oro'); for (const s of [-1, 1]) p.caja(m + s * k - 0.17, y1 - 0.08, z0 - 0.24, m + s * k + 0.17, y1 + 0.2, z1 + 0.24); return k;
}
/** Una viga de la grúa, a lo largo de x: tapa maciza arriba (de lejos es lo que se ve), dos cordones abajo y las diagonales a los costados. */
function tirante(p, x0, x1, y, z, { alto = 1.1, ancho = 0.9, tramo = 1.7 } = {}) {
  const h = y + alto, a = ancho / 2; p.pone('oro').caja(x0, h - 0.24, z - a, x1, h, z + a, { sin: '' }); for (const s of [-1, 1]) p.caja(x0 + 0.1, y, z + s * (a - 0.1) - 0.1, x1 - 0.1, y + 0.2, z + s * (a - 0.1) + 0.1, { sin: '' });
  const n = max(2, Math.round((x1 - x0 - 0.4) / tramo)), d = (x1 - x0 - 0.4) / n; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const X = x0 + 0.2 + i * d, Z = z + s * (a - 0.1); p.barra([X, i & 1 ? h - 0.2 : y + 0.1, Z], [X + d, i & 1 ? y + 0.1 : h - 0.2, Z], 0.085, 3, { puntas: false }); }
}
/** El pórtico: dos patas en A y la viga doble. `X`: medio ancho entre patas; `z`: el medio; `a`: cuánto se abren las patas para cada lado; `y0`: donde pisa; `y`: abajo de la viga; `b`: medio paso entre las dos vigas. */
function portico(p, X, z, a, y0, y, { g = 0.55, b = a * 0.45, vuela = 0.9, alto = 1.1, ancho = 0.9, tramo = 1.7 } = {}) {
  for (const s of [-1, 1]) {
    p.pone('muro').caja(s * X - 0.45, y0 - 0.05, z - a - 0.55, s * X + 0.45, y0 + 0.4, z + a + 0.55); p.pone('oro'); for (const q of [-1, 1]) { p.caja(s * X - 0.5, y0 + 0.38, z + q * a - 0.5, s * X + 0.5, y0 + 0.55, z + q * a + 0.5); viga(p, [s * X, y0 + 0.4, z + q * a], [s * X, y + 0.1, z + q * b], g, g, g * 0.8, g * 0.8); }
    const k = (t) => a + (b - a) * t, H = y - y0; for (const t of [0.36, 0.68]) viga(p, [s * X, y0 + H * t, z - k(t)], [s * X, y0 + H * t, z + k(t)], g * 0.5, g * 0.55);
    p.fino(() => { viga(p, [s * X, y0 + 0.6, z - a], [s * X, y0 + H * 0.36, z + k(0.36)], 0.12); viga(p, [s * X, y0 + H * 0.36, z - k(0.36)], [s * X, y0 + H * 0.68, z + k(0.68)], 0.12); }); viga(p, [s * X, y + 0.2, z - b], [s * X, y + 0.2, z + b], g * 0.8);
  }
  for (const q of [-1, 1]) tirante(p, -X - vuela, X + vuela, y, z + q * b, { alto, ancho, tramo });
}
/** Casilla de operador: caja baja con ventana corrida que se abre para arriba, piso dorado que asoma y tapa plana con canto de oro. */
function casilla(p, x, y, z, w, d, h) {
  p.pone('oro').caja(x - w / 2 - 0.2, y, z - d / 2 - 0.2, x + w / 2 + 0.2, y + 0.16, z + d / 2 + 0.2); p.pone('muro').caja(x - w / 2, y + 0.16, z - d / 2, x + w / 2, y + h * 0.45, z + d / 2, { sin: 'y-y+' });
  p.pone('ventana', V).tronco(cuad(x, z, w, d), [[y + h * 0.45, 0], [y + h, -0.16]], { sin: 'y-y+' }); p.pone('oro').caja(x - w / 2 - 0.3, y + h, z - d / 2 - 0.3, x + w / 2 + 0.3, y + h + 0.12, z + d / 2 + 0.3, { sin: '' }); p.pone('chapa', { tono: 1.1 }).caja(x - w / 2 - 0.2, y + h + 0.1, z - d / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.26, z + d / 2 + 0.2);
}
/** Paño de la Casa, colgado entre dos puntos de una viga. `z`: el plano. */
const colgado = (p, x, y, z, w, h) => { p.pone('oro').caja(x - w / 2 - 0.12, y - 0.05, z - 0.07, x + w / 2 + 0.12, y + 0.08, z + 0.07, { sin: '' }); p.pone('pano').cartel([x - w / 2, y - h, z], [x + w / 2, y - h, z], [x + w / 2, y, z], [x - w / 2, y, z], { doble: true }); };
/** Toldo del color de la facción, que cae hacia +z. */
const toldo = (p, x0, x1, y0, z0, y1, z1) => { p.pone('bando').cartel([x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], { doble: true }); p.cartel([x0, y1 - 0.35, z1], [x1, y1 - 0.35, z1], [x1, y1, z1], [x0, y1, z1], { doble: true }); };
/** Pino de copas planas, el único verde del astillero. */
function pino(p, x, y, z, e = 1) { p.pone('viga', { tono: 1.3 }).barra([x, y, z], [x + 0.25 * e, y + 1.15 * e, z + 0.05], 0.13 * e, 5); p.barra([x + 0.25 * e, y + 1.1 * e, z + 0.05], [x - 0.1 * e, y + 2.1 * e, z], 0.1 * e, 5); p.pone('hojas', { tono: 1.05 }); for (const [a, h, b, r] of [[0.55, 1.2, 0.2, 0.75], [-0.6, 1.6, -0.1, 0.7], [0, 2.1, 0, 0.8]]) p.en(lugar(x + a * e, y + h * e, z + b * e, { e: [r * e, r * 0.36 * e, r * 0.85 * e], gy: a * 3 }), (o) => o.torno([[0, -0.5], [0.85, -0.3], [1, 0.15], [0.6, 0.8], [0, 1]], 7, { suave: 60 })); }
/** Taco de grada: donde apoya lo que se está armando. */
const taco = (p, x, y, z, w = 1.2, d = 0.5, h = 0.5) => p.pone('oro').caja(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, { bisel: 0.07 });
/** Pila de planchas o de vigas, un poco corridas. */
function pila(p, x, y, z, w, d, n = 3, { capa = 'acero', gy = 0, h = 0.18 } = {}) { p.en(lugar(x, y, z, { gy }), (o) => { for (let i = 0; i < n; i++) { const k = (dado(i, n, 7) - 0.5) * 0.3; o.pone(capa, { tono: 0.85 + dado(i, 3, 2) * 0.35 }).caja(-w / 2 + k, i * h, -d / 2 + k * 0.6, w / 2 + k, (i + 1) * h - 0.03, d / 2 + k * 0.6); } }); }
/** Cable con su pasteca y lo que cuelga. */
const cable = (p, x, y0, y1, z, r = 0.05) => { p.pone('acero', { tono: 0.6 }); for (const s of [-1, 1]) p.barra([x + s * 0.22, y0, z], [x + s * 0.12, y1, z], r, 3, { puntas: false }); };

/** El Mecha en la grada, a medio armar y con la chapa sin pintar: patas, cadera, pecho y un hombro. Falta un brazo y la cabeza. Atrás, el andamio. */
function mecha(p, x, y, z) {
  p.en(lugar(x, y, z), (o) => {
    for (const s of [-1, 1]) {
      const X = s * 1.02; o.pone('acero', { tono: 1.35 }).tronco([[X - 0.6, -0.85], [X + 0.6, -0.85], [X + 0.52, 1.15], [X - 0.52, 1.15]], [[0, 0], [0.4, 0], [0.8, 0.24]]); o.tronco(cuad(X, 0, 1.1, 1.15), [[0.75, 0.16], [2.2, 0]]); o.pone('oro').caja(X - 0.62, 2.1, -0.55, X + 0.62, 2.62, 0.8, { bisel: 0.12, sin: '' }); o.pone('acero', { tono: 1.35 }).tronco(cuad(X * 0.92, -0.05, 1.15, 1.2), [[2.6, 0.14], [3.9, 0]]);
    }
    o.pone('muro', { tono: 1.2 }).caja(-1.2, 3.75, -0.6, 1.2, 4.35, 0.55); o.pone('acero', { tono: 1.35 }).tronco(cuad(0, 0, 3.3, 1.9), [[4.3, 0.55], [5.6, 0], [6.1, 0.4]]); o.pone('oro').caja(-0.6, 4.75, 0.7, 0.6, 5.5, 1.1, { bisel: 0.1 }); o.pone('muro').en(lugar(0, 6.05, 0), (q) => q.torno([[0.55, 0], [0.45, 0.3], [0, 0.3]], 8));
    o.pone('muro', { tono: 1.4 }).tronco(cuad(-2.15, 0, 1.3, 1.7), [[4.9, 0.2], [5.4, 0], [6.3, 0.35]], { sin: '' }); o.pone('oro').caja(-2.85, 5.25, -0.9, -1.5, 5.45, 0.9, { sin: '' }); o.pone('acero', { tono: 1.3 }).caja(-2.55, 3.1, -0.4, -1.85, 4.95, 0.4, { sin: '' });
    o.pone('oro', { tono: 0.9 }); for (const s of [-1, 1]) o.barra([s * 2.1, 0, -1.7], [s * 2.1, 5.7, -1.7], 0.09, 4, { puntas: false }); for (const h of [2.6, 4.6]) o.caja(-2.4, h, -2, 2.4, h + 0.12, -1.1, { sin: '' });
  });
}

/** El pozo de ocho lados con sus dos torres y la puerta. `medio(p, z)`: lo que lleva adentro y arriba, que es lo que cambia. `canos`: los que esperan turno en el pozo. */
function pozo(p, medio, canos = true) {
  const y = 0.25, R = 4.25, Z = -0.75; p.pone('muelle').losa(11.5, 11.5, y, { n: 6, chaflan: 0.8 }); const L = poli(8, R).map(([a, b]) => [a, b + Z]);
  p.pone('muro', { tono: 1.1 }).tronco(L, [[y, -0.25], [1.1, 0], [3.5, 0]], { sin: 'y-y+' }); p.en(lugar(0, 0, Z, { gy: PI / 8 }), (o) => { o.pone('chapa', { tono: 1.2 }).torno([[R + 0.12, 3.45], [R - 0.15, 3.75], [R - 0.75, 3.75]], 8, { suave: 0 }); o.pone('oro').torno([[R - 0.3, 3.74], [R - 0.3, 3.96], [R - 0.62, 3.96], [R - 0.62, 3.6]], 16, { suave: 20 }); o.pone('muro', { tono: 0.9 }).torno([[R - 0.75, 3.75], [R - 0.75, 1.2]], 8, { suave: 0 }); o.pone('fondo').torno([[R - 0.75, 1.2], [0, 1.2]], 8); o.pone('luz').torno([[R - 1.2, 1.2], [R - 1.2, 1.32], [R - 1.42, 1.32]], 16); });
  // en el pozo, caños parados esperando turno
  if (canos) for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.5, x = sin(a) * 1.7, z = Z + cos(a) * 1.7; p.pone('acero', { tono: 1.2 }).en(lugar(x, 1.2, z), (o) => o.torno([[0.36, 0], [0.3, 1.7], [0.38, 1.7], [0.38, 2.1], [0.2, 2.1], [0.2, 1.8]], 8, { suave: 40 })); }
  for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; p.pone('oro').en(lugar(sin(a) * (R * 0.925 + 0.1), 0, Z + cos(a) * (R * 0.925 + 0.1), { gy: a }), (o) => o.tronco(cuad(0, 0, 0.7, 0.5), [[y, 0], [3.5, 0.06]])); }
  medio(p, Z);
  // dos torres menores adelante, y la puerta
  for (const s of [-1, 1]) { const x = s * 4.35, z = 4.05; p.pone('muro', { tono: 1.1 }).tronco(cuad(x, z, 2.2, 2.2), [[y, 0], [3.4, 0.1]], { sin: 'y-y+' }); casilla(p, x, 3.4, z, 1.9, 1.9, 1.6); p.pone('pano').cartel([x - 0.5, 0.9, z + 1.13], [x + 0.5, 0.9, z + 1.13], [x + 0.5, 3.2, z + 1.05], [x - 0.5, 3.2, z + 1.05]); }
  p.pone('oro').caja(-1.7, y, 3.1, 1.7, 3.3, 3.55); p.pone('porton').cartel([-1.4, y, 3.58], [1.4, y, 3.58], [1.4, 3, 3.58], [-1.4, 3, 3.58]); p.pone('acero').caja(-1.2, y, 3.6, -0.9, y + 0.12, 5.6); p.caja(0.9, y, 3.6, 1.2, y + 0.12, 5.6); baliza(p, -1.5, 3.3, 3.35, 0.18); baliza(p, 1.5, 3.3, 3.35, 0.18); p.fino(() => pila(p, -4.6, y, -4.4, 1.5, 1, 3, { gy: 0.78 }));
}
/** El puente polar del Arsenal de siempre: da vueltas sobre su aro, con un caño colgado atravesado. */
function puente(p, Z) {
  p.parte('gira', [0, 4, Z], () => p.en(lugar(0, 0, Z), (o) => {
    tirante(o, -4.15, 4.15, 4.45, -0.62, { alto: 0.95, ancho: 0.62, tramo: 1.5 }); tirante(o, -4.15, 4.15, 4.45, 0.62, { alto: 0.95, ancho: 0.62, tramo: 1.5 }); for (const s of [-1, 1]) { o.pone('muro', { tono: 1.2 }).caja(s * 3.75 - 0.5, 3.96, -1.2, s * 3.75 + 0.5, 4.5, 1.2, { sin: '' }); }
    o.pone('oro'); for (const s of [-1, 1]) for (const q of [-1, 1]) viga(o, [s * 1.25, 5.35, q * 0.62], [s * 0.3, 7.4, q * 0.3], 0.26); o.pone('muro', { tono: 1.2 }).caja(-0.75, 7.3, -0.75, 0.75, 8, 0.75, { sin: '' }); o.pone('chapa', { tono: 1.2 }).caja(-0.9, 7.98, -0.9, 0.9, 8.15, 0.9, { sin: '' }); o.pone('oro').caja(-0.2, 8.1, -0.95, 0.2, 8.3, 0.95);
    o.pone('acero', { tono: 0.6 }); for (const q of [-1.5, 1.5]) o.barra([0, 7.3, q * 0.4], [0, 6.35, q], 0.06, 4, { puntas: false }); o.pone('acero', { tono: 1.35 }).barra([0, 6.05, -2.5], [0, 6.05, 3.3], 0.42, 10, { r1: 0.3 }); o.pone('oro'); for (const z of [-1.6, 0.1, 1.6]) o.barra([0, 6.05, z - 0.18], [0, 6.05, z + 0.18], 0.52, 10); o.pone('muro', { tono: 1.3 }).caja(-0.62, 5.5, -3.1, 0.62, 6.6, -2.2, { sin: '', bisel: 0.15 }); o.pone('acero').barra([0, 6.05, 3.1], [0, 6.05, 3.6], 0.42, 10);
  }), { eje: 1, v: 0.25 });
}

export const PLANOS = {
  /** El dique: dos naves bajas, el fondo hundido con sus tacos y un Mecha a medio armar, y el pórtico por encima de todo. La cabina de la grúa lleva la torreta. */
  centro(p) {
    const y = 0.4, N = 3.2; p.pone('muelle').losa(17.5, 17.5, y, { n: 8, chaflan: 1.3 });
    p.pone('fondo').cartel([-3.7, y + 0.03, 8.1], [3.7, y + 0.03, 8.1], [3.7, y + 0.03, -5.6], [-3.7, y + 0.03, -5.6]);
    nave(p, -8.1, -3.9, -7.4, 6.9, y, N); nave(p, 3.9, 8.1, -7.4, 6.9, y, N);
    // las gradas del dique: tres escalones dorados de cada lado, y al pie la línea de luz
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { const a = 3.9 - k * 0.4, b = a - 0.4, h = 1.5 - k * 0.42; p.pone('oro', { tono: 1 - k * 0.07 }).caja(min(s * a, s * b), y, -5.4, max(s * a, s * b), y + h, 6.9, { sin: 'y-z-' }); } p.pone('luz'); for (let z = -4.6; z < 7.2; z += 1.7) p.caja(s * 2.4 - 0.1, y, z, s * 2.4 + 0.1, y + 0.07, z + 1.1); }
    for (const z of [-3.6, -1.8, 0, 5.2, 6.6]) for (const s of [-1, 1]) taco(p, s * 1, y, z, 1.3, 0.55);
    // casa de bombas, al fondo
    p.pone('muro').caja(-3.9, y, -8.2, 3.9, 4.9, -5.6, { sin: 'y-y+' }); p.pone('chapa').caja(-4, 4.85, -8.3, 4, 5.1, -5.4); p.pone('oro'); for (const q of [-8.2, -5.5]) p.caja(-4.1, 5, q - 0.16, 4.1, 5.28, q + 0.16);
    p.pone('ventana', V).cartel([-3.3, 3.6, -5.56], [3.3, 3.6, -5.56], [3.3, 4.5, -5.56], [-3.3, 4.5, -5.56]); p.pone('porton').cartel([-1.5, y, -5.56], [1.5, y, -5.56], [1.5, 3.2, -5.56], [-1.5, 3.2, -5.56]);
    mecha(p, 0, y, 2.6); baliza(p, 1.75, y + 6, 2.9, 0.18);
    // la compuerta, que es la puerta: dos pilones y la hoja con franja de aviso
    p.pone('aviso').caja(-3, y, 7.35, 3, y + 1.15, 7.95); p.pone('oro').caja(-3, y + 1.15, 7.3, 3, y + 1.3, 8);
    for (const s of [-1, 1]) { p.pone('muro', { tono: 1.1 }).tronco(cuad(s * 3.65, 7.6, 1.25, 1.25), [[y, 0], [y + 3.1, 0.14]], { sin: 'y-y+' }); p.pone('oro').caja(s * 3.65 - 0.62, y + 3.05, 6.98, s * 3.65 + 0.62, y + 3.35, 8.22, { sin: '' }); p.pone('luz').caja(s * 3.65 - 0.3, y + 1.7, 8.1, s * 3.65 + 0.3, y + 2.5, 8.2); baliza(p, s * 3.65, y + 3.35, 7.6, 0.2); }
    // el pórtico, con la cabina arriba y la torreta en la cabina
    const G = -2.3; portico(p, 6.4, G, 2.8, N + 0.15, 9.3, { g: 0.62, b: 1.3, alto: 1.25, ancho: 1, vuela: 1.5 });
    p.pone('muro').tronco(cuad(0, G, 4.2, 3.7), [[10, 0.2], [11.1, 0]], { sin: 'y+' }); p.pone('ventana', V).tronco(cuad(0, G, 4.2, 3.7), [[11.1, 0], [12, -0.3]], { sin: 'y-y+' }); p.pone('oro').caja(-2.55, 12, G - 2.3, 2.55, 12.18, G + 2.3, { sin: '' }); p.pone('chapa').caja(-2.4, 12.15, G - 2.15, 2.4, 12.4, G + 2.15);
    p.parte('torre', [0, 12.4, G], () => p.en(lugar(0, 0, G), (o) => { o.pone('acero').torno([[1.25, 12.4], [1.25, 12.65]], 10); o.pone('muro', { tono: 1.3 }).tronco([[-1.15, -1.25], [1.15, -1.25], [1.3, 0.3], [0.7, 1.3], [-0.7, 1.3], [-1.3, 0.3]], [[12.6, 0], [13.35, 0.05], [13.9, 0.5]]); o.pone('oro').caja(-0.55, 13.85, -0.7, 0.55, 14.02, 0.45); o.barra([-0.75, 13.6, -0.8], [-0.75, 15, -0.8], 0.05, 4); }));
    p.parte('canon', [0, 13.15, G], () => p.en(lugar(0, 0, G), (o) => { for (const s of [-0.42, 0.42]) { o.pone('acero').barra([s, 13.2, 0.9], [s, 13.35, 3.9], 0.17, 7); o.pone('oro').barra([s, 13.28, 2.4], [s, 13.29, 2.75], 0.25, 7); o.barra([s, 13.33, 3.5], [s, 13.35, 3.95], 0.24, 7); } })); p.boca(0, 13.35, 4);
    // el carro lleva el brazo que falta
    p.pone('muro').caja(2.9, 9.7, G - 1.85, 4.5, 10.9, G + 1.85); p.pone('oro').caja(2.8, 10.85, G - 1.95, 4.6, 11.05, G + 1.95); p.parte('vaiven', [3.7, 9.8, G], () => { cable(p, 3.7, 9.8, 7.4, G); p.pone('oro').caja(3.3, 7, G - 0.35, 4.1, 7.4, G + 0.35); p.pone('acero', { tono: 1.3 }).caja(3.35, 4.9, G - 0.4, 4.05, 6.95, G + 0.4, { sin: '' }); p.pone('oro').caja(3.25, 6.1, G - 0.5, 4.15, 6.5, G + 0.5, { sin: '' }); }, { eje: 1, v: 0.9 });
    colgado(p, -4.3, 9.3, G + 1.9, 1.8, 3.7); colgado(p, 5.5, 9.3, G + 1.9, 1.3, 2.7);
    // arriba de las naves: a la derecha las casillas, a la izquierda planchas y claraboyas
    for (const z of [2.9, 5.4]) casilla(p, 6, N, z, 2, 1.6, 1.7); casilla(p, 6, N, -6.3, 2, 1.4, 1.5); p.pone('luz'); for (const z of [1.6, 3.4, 5.2]) p.caja(-6.6, N, z, -5.4, N + 0.12, z + 1.1); pila(p, -6, N, -6.4, 2, 1.3, 4);
    mastil(p, 7.4, N, -7, 10.3, { ancho: 2.8, caida: 1.9, palo: 'oro', punta: 'oro', r: 0.12 });
    p.fino(() => { pila(p, -6.2, y, 7.8, 2.2, 0.8, 4); pila(p, 6.3, y, 7.8, 2, 0.8, 3, { capa: 'oro', h: 0.2 }); p.pone('ventana', V).cartel([-8.13, 1.5, -6], [-8.13, 1.5, 5.6], [-8.13, 2.1, 5.6], [-8.13, 2.1, -6]); });
  },

  /** La nave de armado: boca encendida, patio con rieles y el pórtico que pasea la torre de un blindado por encima de su casco. */
  fabrica(p) {
    const y = 0.3; p.pone('muelle').losa(14.5, 14.5, y, { n: 7, chaflan: 1.1 }); p.pone('fondo').cartel([-5.2, y + 0.03, 6.9], [5.2, y + 0.03, 6.9], [5.2, y + 0.03, -1], [-5.2, y + 0.03, -1]);
    p.en(lugar(0, 0, -4.05, { gy: PI / 2 }), (o) => nave(o, -2.95, 2.95, -6.95, 6.95, y, 6.6, { corte: 1 }));
    p.pone('taller').cartel([-4.3, y + 0.05, -1.05], [4.3, y + 0.05, -1.05], [4.3, 4.5, -1.05], [-4.3, 4.5, -1.05]); p.pone('aviso').caja(-4.8, 4.5, -1.15, 4.8, 5.05, -0.75, { sin: '' }); p.pone('oro'); for (const s of [-1, 1]) p.caja(s * 4.55 - 0.25, y, -1.15, s * 4.55 + 0.25, 4.5, -0.75);
    p.pone('ventana', V); for (const s of [-1, 1]) p.cartel([s * 5.9 - 0.75, 3.1, -1.07], [s * 5.9 + 0.75, 3.1, -1.07], [s * 5.9 + 0.75, 4, -1.07], [s * 5.9 - 0.75, 4, -1.07]);
    // en el lomo de la nave, tres linternas de vidrio
    for (const x of [-4.4, 0, 4.4]) { p.pone('luz').caja(x - 1.15, 6.6, -5, x + 1.15, 6.95, -3.1, { sin: 'y-y+' }); p.pone('chapa', { tono: 1.25 }).caja(x - 1.35, 6.92, -5.2, x + 1.35, 7.12, -2.9, { sin: '' }); }
    // rieles, pórtico y carro
    for (const s of [-1, 1]) { p.pone('acero').caja(s * 6.15 - 0.3, y, -0.9, s * 6.15 + 0.3, y + 0.12, 7.05); p.pone('oro', { tono: 0.8 }).caja(s * 6.15 - 0.08, y + 0.1, -0.9, s * 6.15 + 0.08, y + 0.24, 7.05); }
    const G = 3.1; portico(p, 6.15, G, 2.1, y + 0.2, 7.6, { g: 0.56, b: 1.15, alto: 1.1, ancho: 0.95, vuela: 0.95 });
    p.parte('vaiven', [0, 8, G], () => { p.pone('muro').caja(-1.2, 7.9, G - 1.75, 1.2, 9.1, G + 1.75); p.pone('oro').caja(-1.3, 9.05, G - 1.85, 1.3, 9.25, G + 1.85); p.pone('pano').cartel([-0.75, 7.2, G + 1.79], [0.75, 7.2, G + 1.79], [0.75, 9, G + 1.79], [-0.75, 9, G + 1.79]); cable(p, 0, 8, 4.5, G, 0.06); p.pone('oro').caja(-0.7, 4.2, G - 0.3, 0.7, 4.5, G + 0.3); p.pone('muro', { tono: 1.3 }).tronco([[-0.9, G - 1], [0.9, G - 1], [1.05, G + 0.3], [0.5, G + 1], [-0.5, G + 1], [-1.05, G + 0.3]], [[3.2, 0], [3.75, 0], [4.2, 0.35]], { sin: '' }); p.pone('acero').barra([0, 3.6, G + 0.8], [0, 3.7, G + 3], 0.14, 6); }, { eje: 0, v: 2 });
    // el casco en la grada
    for (const z of [1.5, 4.7]) taco(p, 0, y, z, 4.2, 0.6, 0.55); for (const s of [-1, 1]) { p.pone('acero', { tono: 0.8 }).en(lugar(s * 1.4, 0, G, { gy: PI / 2 }), (o) => o.perfil([[-2.9, 1.5], [-2.4, 0.85], [2.4, 0.85], [2.9, 1.5], [2.4, 1.95], [-2.4, 1.95]], -0.36, 0.36, { cerrado: true, suave: 0 })); p.pone('oro').caja(s * 1.4 - 0.4, 1.95, G - 2.3, s * 1.4 + 0.4, 2.08, G + 2.3); }
    p.pone('muro', { tono: 1.35 }).tronco([[-1.05, G - 2.6], [1.05, G - 2.6], [1.05, G + 1.7], [0.7, G + 2.9], [-0.7, G + 2.9], [-1.05, G + 1.7]], [[0.95, 0], [2, 0], [2.25, 0.25]]); p.pone('acero', { tono: 0.6 }).en(lugar(0, 2.24, G - 0.1), (o) => o.torno([[0.75, 0], [0.75, 0.12], [0, 0.12]], 10));
    baliza(p, -6.15, 8.7, G - 1.15, 0.22); baliza(p, 6.15, 8.7, G + 1.15, 0.22);
  },

  /** Barraca de módulos: uno largo de dos pisos y otro corto en escuadra, escalera por afuera, ropa de trabajo tendida y un pino en su cajón. */
  vivienda(p) {
    const y = 0.25; p.pone('muelle').losa(8.5, 8.5, y, { n: 4, chaflan: 0.7 });
    p.en(lugar(-0.7, 0, -2.3, { gy: PI / 2 }), (o) => nave(o, -1.45, 1.45, -3.1, 3.1, y, 5.5, { corte: 0.55 })); nave(p, 1.35, 3.95, -0.6, 3.9, y, 3.7, { corte: 0.5 });
    p.pone('oro', { tono: 0.9 }).caja(-3.86, 2.75, -0.95, 1.3, 2.9, 0.05, { sin: '' }); p.pone('ventana', V); for (const h of [1, 3.6]) p.cartel([-3.5, h, -0.81], [1, h, -0.81], [1, h + 1, -0.81], [-3.5, h + 1, -0.81], { cortes: 2 }); p.cartel([1.31, 1.3, 3.4], [1.31, 1.3, 0.4], [1.31, 2.4, 0.4], [1.31, 2.4, 3.4]); p.cartel([1.9, 1.4, 3.94], [3.4, 1.4, 3.94], [3.4, 2.4, 3.94], [1.9, 2.4, 3.94]);
    p.pone('porton').cartel([-0.2, y, -0.79], [0.9, y, -0.79], [0.9, 2.3, -0.79], [-0.2, 2.3, -0.79]);
    // escalera y baranda
    viga(p, [-3.75, y, 2.9], [-3.75, 2.8, -0.2], 0.9, 0.16); p.pone('oro'); viga(p, [-3.75, 2.85, -0.45], [1.3, 2.85, -0.45], 0.12); p.fino(() => { p.pone('oro'); for (const x of [-3.8, -2.1, -0.4, 1.25]) p.barra([x, 2.9, 0], [x, 3.75, 0], 0.05, 4, { puntas: false }); p.barra([-3.8, 3.75, 0], [1.25, 3.75, 0], 0.05, 4); for (const x of [-4.2, -3.3]) p.barra([x, 1.1, 2.9], [x, 3.7, -0.2], 0.05, 4); });
    // en el techo: claraboya, tanque y salida de aire
    p.pone('luz').caja(-2.6, 5.5, -2.8, -0.9, 5.62, -1.8); p.pone('acero').en(lugar(1.2, 5.5, -2.3), (o) => o.torno([[0.62, 0], [0.62, 1.05], [0.45, 1.25], [0, 1.25]], 9)); p.pone('oro').en(lugar(1.2, 5.5, -2.3), (o) => o.torno([[0.66, 0.5], [0.66, 0.72]], 9)); p.pone('acero').caja(2.2, 3.7, 0.4, 3.1, 4.1, 1.5); p.pone('luz').caja(2.1, 3.7, 2.2, 3.2, 3.8, 3.1);
    // patio
    p.pone('muelle', { tono: 1.1 }).tronco(cuad(-1.4, 2.35, 2.2, 2.2), [[y, 0], [y + 0.5, 0], [y + 0.5, 0.2], [y + 0.36, 0.2]]); pino(p, -1.4, y + 0.3, 2.35, 0.95);
    p.fino(() => { p.pone('acero'); p.barra([-3.1, y, 3.7], [-3.1, 2.4, 3.7], 0.05, 4); p.barra([1, y, 3.7], [1, 2.4, 3.7], 0.05, 4); p.barra([-3.1, 2.35, 3.7], [1, 2.35, 3.7], 0.025, 3); }); for (const [x, c, w] of [[-2.7, 'bando', 0.7], [-1.9, 'bolsa', 0.6], [0, 'bando', 0.8]]) p.pone(c).cartel([x, 1.35, 3.72], [x + w, 1.35, 3.72], [x + w, 2.33, 3.7], [x, 2.33, 3.7], { doble: true });
  },

  /** Bateas de muelle: dos con surcos y una inundada para el arroz, y la rueda de paletas que sube el agua, colgada de un marco en A. */
  huerta(p) {
    const y = 0.15, Z = [-3.85, 0, 3.85]; p.pone('muelle').losa(11.7, 11.7, y, { n: 6, hondo: 1.2, chaflan: 0.8 });
    Z.forEach((z, i) => {
      const x0 = i ? -5.4 : -2.6, x1 = 5.4, w = 1.6; p.pone('muelle', { tono: 1.12 }); for (const s of [-1, 1]) { p.caja(x0, y, z + s * w - 0.22, x1, 0.85, z + s * w + 0.22); p.caja(s < 0 ? x0 - 0.1 : x1 - 0.45, y, z - w, s < 0 ? x0 + 0.45 : x1 + 0.1, 0.85, z + w, { sin: 'y-z-z+' }); }
      p.pone('oro'); for (const s of [-1, 1]) p.caja(x0 - 0.1, 0.84, z + s * w - 0.09, x1 + 0.1, 0.96, z + s * w + 0.09); p.pone('muro', { tono: 1.2 }).caja(x1 - 0.5, 0.5, z - 0.6, x1 + 0.12, 1.45, z + 0.6); p.pone('oro').caja(x1 - 0.55, 1.4, z - 0.7, x1 + 0.17, 1.55, z + 0.7, { sin: '' });
      if (i === 1) { p.pone('agua').cartel([x0 + 0.3, 0.55, z + w - 0.15], [x1 - 0.4, 0.55, z + w - 0.15], [x1 - 0.4, 0.55, z - w + 0.15], [x0 + 0.3, 0.55, z - w + 0.15], { cortes: 3 }); p.pone('hojas', { tono: 1.35 }); for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) p.tronco(cuad(x0 + 1.55 + k * 2.45, z - 0.95 + j * 0.95, 1.9, 0.3), [[0.5, 0], [1.15, 0.1]]); return; }
      p.pone('tierra').cartel([x0 + 0.3, 0.6, z + w - 0.15], [x1 - 0.4, 0.6, z + w - 0.15], [x1 - 0.4, 0.6, z - w + 0.15], [x0 + 0.3, 0.6, z - w + 0.15]); for (let j = 0; j < 3; j++) { const k = (i + j) % 2; p.pone(k ? 'trigo' : 'hojas', { tono: 1.1 }).tronco(cuad((x0 + x1) / 2, z - 0.95 + j * 0.95, x1 - x0 - 1.4, 0.72), [[0.55, 0], [k ? 1.3 : 1.12, 0.2]]); }
    });
    // la bomba
    const X = -4.35, C = -3.7; p.pone('agua').cartel([X - 1.2, 0.35, C + 1.9], [X + 1.2, 0.35, C + 1.9], [X + 1.2, 0.35, C - 1.9], [X - 1.2, 0.35, C - 1.9]); p.pone('muelle', { tono: 1.12 }); for (const s of [-1, 1]) p.caja(X - 1.3, y, C + s * 1.9 - 0.18, X + 1.3, 0.7, C + s * 1.9 + 0.18);
    p.pone('oro'); for (const s of [-1, 1]) { for (const q of [-1, 1]) viga(p, [X + s * 1.05, y, C + q * 1.75], [X + s * 0.85, 4.1, C + q * 0.18], 0.24); viga(p, [X + s * 1, 1.5, C - 1.2], [X + s * 1, 1.5, C + 1.2], 0.16); } p.caja(X - 1.35, 4, C - 0.2, X + 1.35, 4.25, C + 0.2, { sin: '' });
    p.parte('gira', [X, 2.45, C], () => p.en(lugar(X, 2.45, C), (o) => { o.pone('acero').barra([-1.05, 0, 0], [1.05, 0, 0], 0.13, 6); for (const s of [-0.55, 0.55]) { o.pone('oro').en(lugar(s, 0, 0, { gz: PI / 2 }), (q) => q.torno([[1.3, -0.07], [1.55, -0.07], [1.55, 0.07], [1.3, 0.07], [1.3, -0.07]], 12, { suave: 20 })); } o.pone('muro', { tono: 1.4 }); ronda(8, (a) => o.en(lugar(0, sin(a) * 1.4, cos(a) * 1.4, { gx: -a }), (q) => q.caja(-0.62, -0.28, -0.05, 0.62, 0.42, 0.05, { sin: '' }))); o.pone('acero'); ronda(4, (a) => o.barra([0, -sin(a / 2) * 1.4, -cos(a / 2) * 1.4], [0, sin(a / 2) * 1.4, cos(a / 2) * 1.4], 0.06, 4)); }), { eje: 0, v: 0.8 });
    p.pone('acero'); cano(p, [[X + 1, 3.3, C], [-2.2, 3, C], [-2.2, 1.1, C]], 0.16, 6);
    for (const [x, z] of [[-5.55, 5.55], [5.55, 5.55], [5.55, -5.55]]) mastil(p, x, y, z, 2.7, { ancho: 0.95, caida: 0.6, tela: 'bando', palo: 'oro', r: 0.05 });
  },

  /** Tolvas de plancha y mineral: tres cuadradas, colgadas en jaula dorada con el embudo a la vista, y un riel por donde sale el bulto. */
  deposito(p) {
    const y = 0.25; p.pone('muelle').losa(8.5, 8.5, y, { n: 4, chaflan: 0.7 });
    const tolva = (x, z, l, h) => {
      const m = l / 2 + 0.16; p.pone('muro', { tono: 1.2 }).tronco(cuad(x, z, l, l), [[y + 0.75, l / 2 - 0.35], [y + 1.9, 0], [h - 0.35, 0]], { sin: 'y+' }); p.pone('chapa', { tono: 1.15 }).tronco(cuad(x, z, l + 0.1, l + 0.1), [[h - 0.4, 0], [h - 0.1, 0.25]]);
      p.pone('oro'); for (const a of [-1, 1]) for (const b of [-1, 1]) p.caja(x + a * m - 0.15, y, z + b * m - 0.15, x + a * m + 0.15, h, z + b * m + 0.15); for (const k of [y + 1.85, h - 0.35]) for (const s of [-1, 1]) { p.caja(x - m, k, z + s * m - 0.11, x + m, k + 0.28, z + s * m + 0.11, { sin: '' }); p.caja(x + s * m - 0.11, k, z - m, x + s * m + 0.11, k + 0.28, z + m, { sin: '' }); }
      for (const s of [-1, 1]) viga(p, [x - s * m, h - 0.02, z - m], [x + s * m, h - 0.02, z + m], 0.24, 0.2); p.fino(() => { p.pone('luz').caja(x - 0.12, y + 2.4, z + l / 2, x + 0.12, h - 0.7, z + l / 2 + 0.05); });
    };
    tolva(-2.55, 0.35, 2.2, 4.9); tolva(0.45, -2.6, 2.2, 4.9); tolva(-2.5, -2.55, 2.4, 7.3);
    // riel que sale de la alta, con su pata
    p.pone('oro'); p.caja(-1.2, 6.15, -0.75, 3.75, 6.55, -0.15, { sin: '' }); viga(p, [-1.3, 6.3, -1.3], [0, 6.3, -0.45], 0.3); for (const q of [-1, 1]) viga(p, [3.45, y, -0.45 + q * 1], [3.45, 6.2, -0.45 + q * 0.15], 0.32); viga(p, [3.45, 2.6, -1.05], [3.45, 2.6, 0.15], 0.2); p.pone('muro').caja(1.7, 5.75, -0.95, 2.9, 6.75, 0.05, { sin: '' });
    p.parte('vaiven', [2.3, 5.7, -0.45], () => { cable(p, 2.3, 5.75, 3.6, -0.45); p.pone('acero', { tono: 1.25 }); for (let k = 0; k < 3; k++) p.caja(1.4 + k * 0.05, 2.5 + k * 0.3, -1.05, 3.2 - k * 0.05, 2.76 + k * 0.3, 0.15, { sin: '' }); p.pone('oro').caja(2.1, 2.45, -1.1, 2.5, 3.6, 0.2, { sin: '' }); }, { eje: 1, v: 1.1 });
    // playón: planchas, mineral y vigas
    p.pone('fondo').cartel([-0.4, y + 0.03, 3.8], [3.9, y + 0.03, 3.8], [3.9, y + 0.03, 0.7], [-0.4, y + 0.03, 0.7]); pila(p, 2.5, y, 2.3, 2.1, 1.3, 5, { gy: 0.1, h: 0.2 }); pila(p, 0.6, y, 2.9, 1.5, 0.9, 3, { capa: 'oro', gy: -0.12, h: 0.22 }); p.pone('escombro').en(lugar(-2.6, y, 3), (o) => o.torno([[1.15, 0], [0.75, 0.6], [0.3, 0.95], [0, 1]], 8)); p.pone('muelle').caja(-3.95, y, 1.75, -1.2, 1, 2.05); 
    baliza(p, 3.45, 6.55, -0.45, 0.16);
  },

  /** Nave de guardia: una sola chapa larga con cuatro bocas de aire doradas, portal de acero con el paño, y un patio con planchas paradas como vallas. */
  cuartel(p) {
    const y = 0.25; p.pone('muelle').losa(11.5, 11.5, y, { n: 6, chaflan: 0.9 }); p.en(lugar(0, 0, -2.7, { gy: PI / 2 }), (o) => nave(o, -2.4, 2.4, -5.35, 5.35, y, 5.6, { corte: 0.8 }));
    for (const x of [-3.75, -1.25, 1.25, 3.75]) ventilador(p, x, 5.58, -2.7, 0.72, { aro: 'oro', aspas: 'acero', alto: 0.45, v: 8 });
    p.pone('ventana', V); for (const s of [-1, 1]) p.cartel([s * 3.55 - 1.5, 3.2, -0.27], [s * 3.55 + 1.5, 3.2, -0.27], [s * 3.55 + 1.5, 4.2, -0.27], [s * 3.55 - 1.5, 4.2, -0.27], { cortes: 2 }); p.cartel([-5.38, 3.2, -4.3], [-5.38, 3.2, -1.1], [-5.38, 4.2, -1.1], [-5.38, 4.2, -4.3], { cortes: 2 });
    // portal
    p.pone('muro', { tono: 1.25 }); for (const s of [-1, 1]) p.tronco(cuad(s * 1.75, 0.55, 0.8, 1.9), [[y, 0], [4.3, 0.06]]); p.pone('oro').caja(-2.3, 4.25, -0.4, 2.3, 4.6, 1.65, { sin: '' }); p.pone('chapa', { tono: 1.15 }).caja(-2.1, 4.58, -0.4, 2.1, 4.72, 1.5); p.pone('porton').cartel([-1.35, y, -0.2], [1.35, y, -0.2], [1.35, 3.3, -0.2], [-1.35, 3.3, -0.2]); p.pone('aviso').caja(-1.4, 3.3, -0.25, 1.4, 3.65, -0.1);
    p.pone('pano'); for (const s of [-1, 1]) p.cartel([s * 1.75 - 0.42, 1.4, 1.62], [s * 1.75 + 0.42, 1.4, 1.62], [s * 1.75 + 0.42, 4.2, 1.56], [s * 1.75 - 0.42, 4.2, 1.56]); toldo(p, -1.38, 1.38, 4.2, 1.6, 3.6, 2.9);
    // patio de formación: raya, vallas de plancha y tacos de asiento
    p.pone('fondo').cartel([-4.8, y + 0.03, 4.6], [4.8, y + 0.03, 4.6], [4.8, y + 0.03, 1.9], [-4.8, y + 0.03, 1.9]); p.pone('oro'); for (const x of [-4, -2.4, 2.4, 4]) taco(p, x, y, 2.5, 0.9, 0.42, 0.42);
    for (const [x, w] of [[-3.6, 3], [3.6, 3]]) { p.pone('muro', { tono: 1.25 }).tronco(cuad(x, 5.1, w, 0.3), [[y, 0], [1.45, 0.03]]); p.pone('oro').caja(x - w / 2 - 0.08, 1.42, 4.9, x + w / 2 + 0.08, 1.56, 5.3, { sin: '' }); } p.pone('aviso').caja(-2.05, y, 5, -1.5, 1.1, 5.2); p.caja(1.5, y, 5, 2.05, 1.1, 5.2);
    mastil(p, 4.7, y, 1.1, 7.7, { ancho: 1.8, caida: 1.2, palo: 'oro', punta: 'oro', r: 0.09 }); baliza(p, -1.75, 4.6, 1.3, 0.17); baliza(p, 1.75, 4.6, 1.3, 0.17); p.fino(() => { pila(p, -4.7, y, 0.7, 1.3, 1, 4); p.pone('luz').caja(-1.2, 4.05, 1.5, 1.2, 4.2, 1.62); });
  },

  /** Pozo de cañones con grúa polar: un pozo de ocho lados y un puente dorado que da vueltas sobre su aro, con un caño colgado atravesado. */
  arsenal(p) { pozo(p, puente); },

  /** La tapa de un dique, cerrada, para que bajen las naves: ocho lados, dos hojas y cuatro escuadras de oro. Torre de cuatro postes y una nave chica de hangar. */
  pista(p) {
    p.pone('muelle').losa(14.5, 14.5, 0.3, { n: 7, chaflan: 1.2 }); const X = -0.9, Z = 1, R = 6.35, y = 1, L = poli(8, R).map(([a, b]) => [X + a, Z + b]); p.pone('muro', { tono: 1.15 }).tronco(L, [[0.25, 0], [0.86, 0]], { sin: 'y-y+' }); p.pone('oro').tronco(L, [[0.84, -0.06], [y, -0.06], [y, 0.1]], { sin: 'y-y+' });
    p.pone('plato'); const Q = poli(8, R - 0.1).map(([a, b]) => [X + a, Z + b]), r = (R - 0.1) * cos(PI / 8), c = p.v([X, y, Z], [0.5, 0.5]), W = Q.map(([a, b]) => p.v([a, y, b], [0.5 + (a - X) / r / 2, 0.5 + (b - Z) / r / 2])); for (let i = 0; i < 8; i++) p.t(c, W[i], W[(i + 1) % 8], 0);
    for (let k = 0; k < 8; k++) { const a = PI / 8 + (k * PI) / 4; baliza(p, X + sin(a) * (R - 0.35), y, Z + cos(a) * (R - 0.35), 0.2); }
    // torre de control: una grúa sin brazo
    const tx = 5.35, tz = -5.1; p.pone('muro').caja(tx - 1.6, 0.3, tz - 1.6, tx + 1.6, 0.9, tz + 1.6); p.pone('oro'); for (const a of [-1, 1]) for (const b of [-1, 1]) viga(p, [tx + a * 1.3, 0.9, tz + b * 1.3], [tx + a * 0.85, 6, tz + b * 0.85], 0.3); for (const h of [2.6, 4.4]) { const m = 1.3 - 0.45 * (h - 0.9) / 5.1; for (const s of [-1, 1]) { viga(p, [tx - m, h, tz + s * m], [tx + m, h, tz + s * m], 0.18); viga(p, [tx + s * m, h, tz - m], [tx + s * m, h, tz + m], 0.18); } } p.fino(() => { for (const s of [-1, 1]) { p.barra([tx - 1.25, 1, tz + s * 1.28], [tx + 1.1, 4.4, tz + s * 1], 0.06, 4); p.barra([tx + s * 1.28, 1, tz + 1.25], [tx + s * 1, 4.4, tz - 1.1], 0.06, 4); } });
    casilla(p, tx, 5.9, tz, 2.4, 2.4, 1.9); p.pone('acero').barra([tx + 0.7, 8, tz - 0.7], [tx + 0.7, 9.6, tz - 0.7], 0.06, 4); p.parte('gira', [tx - 0.2, 8.05, tz], () => { p.pone('acero').barra([tx - 0.2, 8.05, tz], [tx - 0.2, 8.5, tz], 0.1, 5); p.pone('oro').caja(tx - 1.1, 8.5, tz - 0.1, tx + 0.7, 8.85, tz + 0.1, { sin: '' }); }, { eje: 1, v: 1.1 });
    // hangar
    p.en(lugar(-3.7, 0, -5.55, { gy: PI / 2 }), (o) => nave(o, -1.35, 1.35, -3.1, 3.1, 0.3, 3.7, { corte: 0.6 })); p.pone('porton'); for (const x of [-5.1, -2.3]) p.cartel([x - 1.2, 0.35, -4.17], [x + 1.2, 0.35, -4.17], [x + 1.2, 2.75, -4.17], [x - 1.2, 2.75, -4.17]); p.pone('luz').caja(-4.6, 3.7, -5.95, -2.8, 3.82, -5.15);
    for (const x of [0.9, 2.3]) p.en(lugar(x, 0.3, -6.2), (o) => { o.pone('acero', { tono: 1.2 }).torno([[0.6, 0], [0.6, 1.5], [0.35, 1.75], [0, 1.75]], 9); o.pone('oro').torno([[0.64, 0.65], [0.64, 0.9]], 9); }); colgado(p, tx, 5.75, tz + 1.35, 1.3, 2.5); mastil(p, 6.2, 0.3, 6.2, 5.4, { ancho: 1.75, caida: 1.15, palo: 'oro', punta: 'oro', r: 0.08 });
  },

  /** Garita de grúa: cuatro patas abiertas y una canasta de planchas. */
  nido(p, { arma }) {
    p.pone('muelle').losa(5.4, 5.4, 0.2, { n: 3, chaflan: 0.8 }); const y = 2.7; p.pone('muro').caja(-1, 0.2, -1, 1, 1.1, 1, { bisel: 0.15 }); p.pone('acero').barra([0, 1, 0], [0, 2.4, 0], 0.42, 8, { puntas: false });
    p.pone('oro'); for (const a of [-1, 1]) for (const b of [-1, 1]) { p.caja(a * 2.05 - 0.32, 0.2, b * 2.05 - 0.32, a * 2.05 + 0.32, 0.42, b * 2.05 + 0.32); viga(p, [a * 2.05, 0.4, b * 2.05], [a * 1.35, y - 0.2, b * 1.35], 0.34); } for (const s of [-1, 1]) { viga(p, [-1.75, 1.4, s * 1.75], [1.75, 1.4, s * 1.75], 0.18); viga(p, [s * 1.75, 1.4, -1.75], [s * 1.75, 1.4, 1.75], 0.18); }
    p.pone('acero').tronco(cuad(0, 0, 3.5, 3.5), [[y - 0.3, 0.1], [y, 0]], { sin: '' }); for (const g of [0, PI / 2, -PI / 2, PI]) p.en(lugar(0, 0, 0, { gy: g }), (o) => { const w = g === PI ? 0.5 : 1.35; for (const s of g === PI ? [-1, 1] : [0]) { const c = s * 1.05; o.pone('muro', { tono: 1.35 }).tronco(cuad(c, 1.78, w * 2, 0.16), [[y - 0.15, 0], [y + 0.78, 0]]); o.pone('aviso').caja(c - w, y + 0.62, 1.87, c + w, y + 0.82, 1.9, { sin: 'z-' }); o.pone('oro').caja(c - w, y + 0.77, 1.66, c + w, y + 0.88, 1.92, { sin: '' }); } });
    p.pone('oro'); for (const a of [-1, 1]) for (const b of [-1, 1]) p.caja(a * 1.7 - 0.22, y - 0.32, b * 1.7 - 0.22, a * 1.7 + 0.22, y + 1.1, b * 1.7 + 0.22, { sin: '' });
    arma('mg', [0, y, 0], 1.75);
  },

  /** Batería entre planchas: una artesa de losa con las esquinas cortadas, cuatro planchas noche y cuatro columnas de oro. */
  canon(p, { arma }) {
    p.pone('muelle').losa(5.7, 5.7, 0.2, { n: 3, chaflan: 1.3 }); p.pone('fondo').en(lugar(0, 0, 0), (o) => o.torno([[2.15, 0.2], [2.15, 1.05], [0, 1.05]], 12, { suave: 20 })); p.pone('oro').torno([[2.2, 0.85], [2.2, 1.09], [1.95, 1.09]], 12);
    for (let k = 0; k < 4; k++) p.en(lugar(0, 0, 0, { gy: k * PI / 2 }), (o) => { o.pone('muro', { tono: 1.3 }).tronco(cuad(0, 2.55, 3, 0.3), [[0.2, 0], [1.35, 0.02]]); o.pone('oro').caja(-1.5, 1.33, 2.36, 1.5, 1.47, 2.74, { sin: '' }); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.en(lugar(a * 1.98, 0, b * 1.98, { gy: PI / 4 }), (o) => { o.pone('oro').tronco(cuad(0, 0, 0.7, 0.7), [[0.2, 0], [1.75, 0.08]]); o.pone('muro').caja(-0.4, 1.72, -0.4, 0.4, 1.9, 0.4, { sin: '' }); }); for (const s of [-1, 1]) p.pone('aviso').caja(s * 0.8 - 0.35, 0.5, 2.69, s * 0.8 + 0.35, 1.1, 2.72);
    arma('obus', [0, 1.05, 0], 1.18);
  },
};

/* ---------------------------------------------------------------------- lo que sale sólo con sus reglas: ZJP_p.json (vista/propio/ZJP.js) */
/**
 * Los faroles de las tres Casas, que se distinguen por la forma: redondo el de Sakaguchi, cuadrado el de Kanemura, alto el de Akabane. El papel es la pintura `bando`: el color se lo pone la vista a cada uno, y pasado de 1 alumbra.
 * Se arman con el pie en y = `PIE`, que abajo de 1,5 m el sombreador oscurece como si fuera el arranque de una pared. `infla`: sólo el papel, apenas más grande; es la parte prendida, que la vista corta a la altura de la vela.
 */
const PIE = 1.6, ALTO = { sak: 1.8, kan: 1.8, aka: 2.9 }, FAJAS = { sak: 5, kan: 1, aka: 6 }, LADOS = { sak: 12, kan: 4, aka: 10 };   // la parte prendida se parte igual que el papel: si no, se cruzan y queda con dientes
/** El papel, en fajas entre las varillas: cada una se hincha un poco. */
function papel(p, k, e, n, infla = 0, lados = 14) {
  const H = ALTO[k], y0 = 0.14, y1 = H - 0.14, tono = (i) => ({ tono: infla ? 1 : 0.92 + (i & 1) * 0.12 }), y = (i) => PIE * (1 - e) / e + PIE + y0 + ((y1 - y0) * i) / n;
  if (k === 'kan') { const m = 0.72 + infla; p.pone('bando', tono(0)).caja(-m, y(0) - infla, -m, m, y(n) + infla, m, { sin: infla ? 'y-' : 'y-y+' }); return; }
  const r = (i) => (k === 'aka' ? 0.52 + 0.05 * sin((PI * i) / n) : 0.5 + 0.52 * Math.sqrt(max(0, sin((PI * (i + 0.35)) / (n + 0.7)))));
  for (let i = 0; i < n; i++) p.pone('bando', tono(i)).torno([[r(i) + infla, y(i)], [(r(i) + r(i + 1)) / 2 + 0.05 + infla, (y(i) + y(i + 1)) / 2], [r(i + 1) + infla, y(i + 1)]], lados, { suave: infla ? 60 : 20 }); if (infla) p.torno([[r(n) + infla, y(n)], [0, y(n)]], lados);
}
/** El armazón: tapas noche con filo dorado; el cuadrado, además, los cantos y la cruz de cada cara. */
function armazon(p, k, e, lados = 12) {
  const H = ALTO[k], b = PIE * (1 - e) / e + PIE;
  if (k === 'kan') {
    const m = 0.78; p.pone('muro', { tono: 1.1 }).caja(-m - 0.08, b, -m - 0.08, m + 0.08, b + 0.16, m + 0.08, { sin: '' }); p.tronco(cuad(0, 0, 1.9, 1.9), [[b + H - 0.16, 0], [b + H, 0], [b + H + 0.24, 0.55]]); p.pone('oro'); for (const a of [-1, 1]) for (const c of [-1, 1]) p.caja(a * m - 0.08, b + 0.14, c * m - 0.08, a * m + 0.08, b + H - 0.14, c * m + 0.08, { sin: 'y-y+' });
    p.caja(-m - 0.12, b + H - 0.2, -m - 0.12, m + 0.12, b + H - 0.12, m + 0.12, { sin: '' }); for (const s of [-1, 1]) { p.caja(-0.045, b + 0.14, s * 0.76 - 0.04, 0.045, b + H - 0.14, s * 0.76 + 0.04, { sin: 'y-y+' }); p.caja(s * 0.76 - 0.04, b + 0.14, -0.045, s * 0.76 + 0.04, b + H - 0.14, 0.045, { sin: 'y-y+' }); } p.caja(-0.78, b + H * 0.5 - 0.045, -0.79, 0.78, b + H * 0.5 + 0.045, 0.79, { sin: '' });
    return;
  }
  const R = k === 'aka' ? 0.5 : 0.62; p.pone('muro', { tono: 1.1 }).torno([[0, b], [R, b], [R + 0.06, b + 0.18]], lados, { suave: 20 }); p.torno([[R + 0.06, b + H - 0.18], [R + 0.02, b + H], [R * 0.45, b + H + 0.16], [0, b + H + 0.16]], lados, { suave: 20 });
  p.pone('oro'); for (const y of [b + 0.12, b + H - 0.2]) p.torno([[R + 0.02, y], [R + 0.1, y], [R + 0.1, y + 0.09], [R + 0.02, y + 0.09]], lados, { suave: 20 });
}
/** La argolla y el cable, hasta la viga de la percha; abajo, la borla del alto. */
const cuelga = (p, k) => { const y = PIE + ALTO[k] + 0.14; p.pone('acero', { tono: 0.7 }).barra([0, y, 0], [0, y + 0.8, 0], 0.045, 4, { puntas: false }); p.pone('oro').caja(-0.12, y - 0.04, -0.12, 0.12, y + 0.14, 0.12, { sin: '' }); if (k !== 'kan') { p.pone('oro').barra([0, PIE + 0.02, 0], [0, PIE - 0.16, 0], 0.07, 5); p.pone('pano').caja(-0.06, PIE - 0.6, -0.06, 0.06, PIE - 0.14, 0.06, { sin: '' }); } };
/** Lo prestado: una caña a la espalda que se dobla arriba, con el farol chico colgado encima de la cabeza. El pie de la caña es el origen. */
const E = 0.42, chico = (k) => (p) => {
  const h = 1.5; p.pone('oro', { tono: 0.8 }).barra([0, 0, -0.35], [0, h + ALTO[k] * E + 0.22, -0.35], 0.05, 4, { puntas: false }); p.barra([0, h + ALTO[k] * E + 0.2, -0.38], [0, h + ALTO[k] * E + 0.26, 0.1], 0.045, 4);
  p.en(lugar(0, h - PIE, 0.05, { e: E }), (o) => { papel(o, k, E, k === 'aka' ? 4 : 3, 0, 8); armazon(o, k, E, 8); });
};
/** Lo pagado: la chapita de la Casa en una varilla corta, con canto de oro y sin luz, echada para atrás para que se vea de arriba. */
const pago = (k) => (p) => {
  p.pone('oro', { tono: 0.8 }).barra([0, 0, 0], [0, 1.62, 0], 0.045, 4, { puntas: false });
  p.en(lugar(0, 1.78, 0, { gx: -0.75 }), (o) => { const [w, h] = k === 'aka' ? [0.17, 0.4] : [0.27, 0.27], chapa = (c, a, z0, z1) => { o.pone(c); if (k === 'sak') o.en(lugar(0, 0, z0, { gx: PI / 2 }), (q) => q.torno([[w + a, 0], [w + a, z1 - z0], [0, z1 - z0]], 10, { suave: 20 })); else o.caja(-w - a, -h - a, z0, w + a, h + a, z1, { sin: '' }); }; chapa('oro', 0.06, -0.05, 0.03); if (k === 'sak') o.pone('oro').en(lugar(0, 0, -0.05, { gx: -PI / 2 }), (q) => q.torno([[w + 0.06, 0], [0, 0.001]], 10)); chapa('bando', 0, 0.02, 0.075); });
};

/**
 * El Mecha de rodillas en el pozo, disfrazado de grúa: del aro para arriba se ve una casilla con su ventana, dos hombros y dos plumas con el gancho en el medio. Las plumas son los dos caños que lleva al hombro, y el andamio lo tapa.
 * Mira a +z; el piso del pozo es y = 0. El de verdad es ZJP_bes (tools/modelos/facciones/zjp.mjs): mismas chapas, mismos cantos dorados, la misma falda.
 */
function arrodillado(p) {
  const A = (c, tono = 1.25) => p.pone(c, { tono });
  // una rodilla en el piso, la otra arriba
  A('muro'); viga(p, [-0.95, 2.1, 0.1], [-1.15, 0.7, 1.15], 1.05, 1.05, 0.9, 0.9); viga(p, [-1.15, 0.55, 1.2], [-1.1, 0.45, -1.7], 0.95, 0.8); viga(p, [0.95, 2.2, 0.1], [1.35, 2.2, 1.7], 1.05, 1.05, 0.95, 0.95); viga(p, [1.4, 2.2, 1.75], [1.4, 0.1, 1.6], 0.9, 0.95, 1.05, 1.1); A('oro', 1).caja(0.85, 1.85, 1.7, 1.95, 2.6, 2.3, { bisel: 0.15 }); p.caja(0.8, 0, 1.2, 2, 0.3, 2.7, { bisel: 0.1 });
  // la falda de placas, el pecho y su peto
  A('muro', 1.1).tronco(cuad(0, -0.05, 3, 2.1), [[1.75, -0.2], [2.35, 0.15], [2.75, 0.3]]); A('oro', 1).caja(-1.4, 2.6, -1.05, 1.4, 2.8, 0.95, { sin: '' });
  A('muro').tronco(cuad(0, -0.1, 3.3, 2.1), [[2.75, 0.45], [3.9, 0.02], [4.55, 0], [5, 0.4]]); A('oro', 1).tronco(cuad(0, 0.98, 1.3, 0.26), [[3.2, 0.12], [3.7, 0], [4.45, 0]]); p.pone('pano').cartel([-0.5, 2.0, 1.14], [0.5, 2.0, 1.14], [0.5, 3.5, 1.12], [-0.5, 3.5, 1.12]);
  // la cabeza es la casilla: ventana corrida adelante y a los costados, y el techo de placas con dos puntas chicas
  A('muro', 1).tronco(cuad(0, 0.1, 1.5, 1.4), [[4.9, 0], [5.4, 0]], { sin: 'y-y+' }); p.pone('ventana', V).tronco(cuad(0, 0.1, 1.5, 1.4), [[5.4, 0], [5.8, -0.05]], { sin: 'y-y+' }); A('chapa', 1.2).tronco(cuad(0, 0.02, 2.2, 2), [[5.75, 0], [5.95, 0.08], [6.45, 0.62]], { sin: '' }); A('oro', 1).caja(-1.13, 5.72, -1.02, 1.13, 5.84, 1.06, { sin: '' }); for (const s of [-1, 1]) viga(p, [s * 0.12, 6.05, 0.85], [s * 0.62, 6.75, 0.95], 0.13, 0.06, 0.05, 0.04);
  for (const s of [-1, 1]) {
    // hombreras de tres placas, el brazo y la mano agarrada del aro
    p.en(lugar(s * 2.4, 4.55, -0.1, { gz: -s * 0.3 }), (o) => { for (let i = 0; i < 3; i++) { o.pone('muro', { tono: 1.3 - i * 0.08 }).tronco(cuad(s * i * 0.06, 0, 1.55 - i * 0.1, 2.2 - i * 0.1), [[0.1 - i * 0.52, 0], [0.5 - i * 0.52, 0], [0.62 - i * 0.52, 0.18]], { sin: i ? 'y-y+' : 'y-' }); o.pone('oro').caja(s * i * 0.06 - 0.8 + i * 0.05, 0.02 - i * 0.52, -1.12 + i * 0.05, s * i * 0.06 + 0.8 - i * 0.05, 0.13 - i * 0.52, 1.12 - i * 0.05, { sin: '' }); } o.pone('bando').caja(-0.45, 0.6, -0.95, 0.45, 0.68, 0.95); });
    A('muro'); viga(p, [s * 2.45, 3.9, 0], [s * 2.75, 2.75, 1.2], 0.75, 0.75, 0.62, 0.62); viga(p, [s * 2.75, 2.75, 1.1], [s * 2.05, 3.0, 2.95], 0.66, 0.66, 0.52, 0.52); A('oro', 1).caja(s * 2 - 0.42, 2.62, 2.72, s * 2 + 0.42, 3.06, 3.62, { bisel: 0.1, sin: '' });
    // las plumas
    A('muro', 1.3).caja(s * 1.15 - 0.5, 4.95, -2.5, s * 1.15 + 0.5, 5.95, -0.7, { bisel: 0.15, sin: '' }); A('oro', 1).caja(s * 1.15 - 0.55, 5.2, -1.9, s * 1.15 + 0.55, 5.4, -1.3, { sin: '' }); const a = [s * 1.15, 5.45, -0.9], b = [s * 0.95, 7.75, 5.1], en = (t) => a.map((v, i) => v + (b[i] - v) * t); A('acero', 1.35).barra(a, b, 0.38, 8, { r1: 0.27 }); A('oro', 1); for (const t of [0.12, 0.42, 0.7]) p.barra(en(t), en(t + 0.045), 0.47 - t * 0.1, 8); p.barra(en(0.95), en(1.02), 0.4, 8);
  }
  // el travesaño que une las puntas, y lo que cuelga
  A('oro', 1).caja(-1.45, 7.5, 4.72, 1.45, 7.78, 5, { sin: '' }); A('muro').caja(-0.4, 7.3, 4.55, 0.4, 7.95, 5.17, { sin: '' }); baliza(p, 0, 7.95, 4.86, 0.17);
}
/** Lo que queda en el pozo cuando se paró: el andamio, el caballete y los dos apoyos de las rodillas. Con él adentro parece de la grúa. */
function andamio(p) {
  p.pone('oro', { tono: 0.95 }); for (const s of [-1, 1]) { viga(p, [s * 0.7, 4.4, -2.7], [s * 0.12, 7.9, -2.5], 0.2); for (const z of [-2.6, 0.6]) viga(p, [s * 3.15, 0, z], [s * 3.15, 5.2, z], 0.17); viga(p, [s * 3.15, 5.1, -2.7], [s * 3.15, 5.1, 0.7], 0.15); viga(p, [s * 3.15, 2.9, -2.6], [s * 3.15, 5, 0.6], 0.1); taco(p, s * 1.2, 0, 0.1, 1.3, 2.4, 0.14); }
  viga(p, [-3.2, 5.1, -2.6], [3.2, 5.1, -2.6], 0.16); p.caja(-0.3, 7.8, -2.75, 0.3, 8.05, -2.25, { sin: '' }); viga(p, [-3.15, 0.3, -2.6], [-0.7, 4.4, -2.7], 0.13); viga(p, [3.15, 0.3, -2.6], [0.7, 4.4, -2.7], 0.13); p.pone('acero', { tono: 1.2 }); for (const s of [-1, 1]) p.caja(s * 3.1 - 0.42, 4.35, -2.7, s * 3.1 + 0.42, 4.43, 0.7, { sin: '' });
}

export const PROPIOS = {
  /** El Arsenal con el Mecha de rodillas: es la grúa grande del astillero hasta el día que se para. */
  grua(p) {
    pozo(p, (q, Z) => q.en(lugar(0, 1.2, Z - 0.35), (o) => {
      andamio(o); arrodillado(o); o.pone('acero', { tono: 0.6 }); for (const s of [-1, 1]) o.barra([s * 0.1, 7.95, -2.5], [s * 0.95, 7.8, 4.9], 0.045, 3, { puntas: false });
      o.parte('vaiven', [0, 7, 3.7], () => { cable(o, 0, 7.4, 5, 4.86); o.pone('oro').caja(-0.4, 4.6, 4.55, 0.4, 5, 5.17, { sin: '' }); o.pone('acero', { tono: 1.3 }).barra([-1.15, 4.2, 4.86], [1.15, 4.2, 4.86], 0.4, 9); o.pone('oro'); for (const x of [-0.75, 0.75]) o.barra([x - 0.13, 4.2, 4.86], [x + 0.13, 4.2, 4.86], 0.47, 9); }, { eje: 1, v: 0.7 });
    }), false);
  },
  /** El mismo Arsenal cuando el Mecha salió caminando: el andamio vacío. */
  pozo(p) { pozo(p, (q, Z) => q.en(lugar(0, 1.2, Z - 0.35), (o) => { andamio(o); o.pone('acero', { tono: 0.6 }); for (const s of [-1, 1]) o.barra([s * 0.1, 7.95, -2.5], [s * 0.35, 4.6, -2.45], 0.045, 3, { puntas: false }); o.pone('oro').caja(-0.5, 4.3, -2.6, 0.5, 4.6, -2.3, { sin: '' }); }), false); },
  /** La percha de los faroles: un portal de viga de grúa delante de la boca del dique, sobre dos patas que salen del borde del muelle y se echan para adelante. Va por arriba de la gente. */
  percha(p) {
    const Z = 10, Y = 8.1, L = 6.9; for (const s of [-1, 1]) { const x = s * L; p.pone('muro', { tono: 1.15 }).caja(x - 0.55, 0.3, 8.05, x + 0.55, 1.1, 8.72); p.pone('oro'); viga(p, [x, 0.9, 8.42], [x, Y + 0.1, Z - 0.05], 0.55, 0.45, 0.36, 0.36); viga(p, [x, Y - 1.5, 9.75], [x - s * 1.5, Y + 0.05, Z], 0.24); }
    tirante(p, -L - 0.9, L + 0.9, Y, Z, { alto: 0.8, ancho: 0.66, tramo: 1.56 }); p.pone('muro', { tono: 1.25 }); for (const s of [-1, 1]) p.caja(s * (L + 0.75) - 0.3, Y - 0.15, Z - 0.46, s * (L + 0.75) + 0.3, Y + 0.95, Z + 0.46, { sin: '' });
  },
  ...Object.fromEntries(Object.keys(ALTO).flatMap((k) => [
    [k, (p) => { papel(p, k, 1, FAJAS[k], 0, LADOS[k]); armazon(p, k, 1, LADOS[k]); cuelga(p, k); }],
    [`luz_${k}`, (p) => papel(p, k, 1, FAJAS[k], 0.03, LADOS[k])],
    [`chico_${k}`, chico(k)], [`pago_${k}`, pago(k)],
  ])),
};

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): casilla de chapa bajo un pórtico amarillo, con el cartel de aviso. Medidas a ojo. */
export const REMATE = (o) => { o.pone('chapa').caja(-1.4, 0, -1.3, 1.4, 2.9, 1.3); o.pone('acero').caja(-1.5, 2.9, -1.4, 1.5, 3.05, 1.4, { sin: '' }); o.pone('oro'); for (const s of [-1, 1]) o.caja(s * 1.75 - 0.16, 0, -0.2, s * 1.75 + 0.16, 5.6, 0.2); o.caja(-2.0, 5.3, -0.26, 2.0, 5.95, 0.26, { sin: '' }); o.pone('aviso').cartel([-0.6, 3.9, 0.3], [0.6, 3.9, 0.3], [0.6, 5.1, 0.3], [-0.6, 5.1, 0.3], { doble: true }); o.fino(() => o.pone('porton').cartel([-0.5, 0, 1.32], [0.5, 0, 1.32], [0.5, 1.9, 1.32], [-0.5, 1.9, 1.32])); };
