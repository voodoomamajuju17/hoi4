/**
 * Edificios de la Federación de los Pueblos Africanos: LA CASA DEL CONSEJO. Una ciudad redonda que se junta bajo una sola cúpula y saca la luz de sus árboles.
 * Tres cosas que no tiene nadie más: la cúpula baja en aros encimados, de cerámica esmaltada sobre madera laminada, con alero sobre columnas en V; los árboles solares, de seis hojas; y el canto de bloques de color que cierra toda base.
 * De la cúpula de gajos del Imperio se separa por las rayas: allá bajan, acá dan la vuelta. Nunca rojo, amarillo y verde seguidos: entre bloques va siempre piedra.
 * UNA SOLA GUARDA POR EDIFICIO y lo demás liso: en el Centro, los triángulos al pie de la cúpula; en los otros, el canto de bloques. Con guardas en todas las caras parecía una feria.
 * El frente mira a +z, que es de donde mira la cámara. Lo que tiene que cumplir cada uno (planta, alto, triángulos, partes que se mueven) está en reglas.mjs, y lo avisa convertir.mjs.
 *   node tools/edificios/convertir.mjs APF --solo cuartel --en /tmp/x      cuentas y archivos de ése solo, sin tocar public/
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs APF,EFE --en /tmp/x --a /tmp/x/foto.png
 *   node tools/edificios/convertir.mjs APF                                  todo, a public/edificios
 */
import { baliza, cajon, lugar, mastil, reticulado, ronda, tambor } from './muebles.mjs';
import { chorrea, dado, grilla, hex, linea, mezcla, mod, nubes, por, suave } from './pintura.mjs';
const { floor, abs, min, max, sin, cos, sign, hypot, atan2, sqrt, PI } = Math, TAU = 2 * PI;

const TERRA = hex(0xb05a34), TERRA2 = hex(0x8c4427), TEJA = hex(0x9a5f47), TEJA2 = hex(0x6b3c2a), OCRE = hex(0xd0a04e), OCRE2 = hex(0xa1732b), CREMA = hex(0xecd6a8), CREMA2 = hex(0xcdb27e), PIEDRA = hex(0xb39b6a), OLIVA = hex(0x5c6b41), NOCHE = hex(0x262a30), MADERA = hex(0x7b4a2a), MADERA2 = hex(0x4c2b19), TIBIA = hex(0xffcf8a);
/** Fila de triángulos: 1 adentro. `u` y `v` de 0 a 1 en cada uno. */
const tri = (u, v) => abs(u - 0.5) < (1 - v) * 0.5;

/**
 * Pinturas: nombre: [metros que mide, (x, y) => ({ c: color, h: relieve en metros, r: aspereza, b: 1 donde va el color de la facción, e: luz propia })]. Hasta 14, más las dos de las armas; entre todos los edificios.
 * `cupula`, `muros` y `cintas` son varias tiras en una: cada tira da la vuelta entera a lo ancho y ocupa un pedazo justo del alto. Se eligen con FILA.
 */
export const PINTURAS = {
  // piedra pulida en placas de dos metros, con una junta de ocre cada tanto
  losa: [4, (x, y) => { const g = grilla(x, y, 2, 2, 0.5), n = nubes(x, y, 7, 7, 3), m = nubes(x, y, 22, 22, 9, 2), t = dado(g.i, g.j, 5); return { c: por(mezcla(hex(0xa88c58), hex(0xd4b880), n * 0.6 + t * 0.4), (0.94 + m * 0.1) * (1 - linea(g.d, 0.03) * 0.35)), h: suave(0, 0.03, g.d) * 0.01, r: 0.7 }; }],
  crema: [3, (x, y) => { const g = grilla(x, y, 1.5, 1), n = nubes(x, y, 6, 6, 3); return { c: por(mezcla(CREMA2, CREMA, 0.25 + n * 0.8), 0.98 - linea(g.d, 0.018) * 0.2 - chorrea(x, y, 5) * 0.08), h: suave(0, 0.02, g.d) * 0.012, r: 0.75 }; }],
  // bloque de tierra prensada: hiladas parejas, una más clara cada tanto
  terra: [2, (x, y) => { const g = grilla(x, y, 0.5, 0.25, 0.5), n = nubes(x, y, 6, 6, 3), t = dado(g.i, g.j, 4); return { c: por(mezcla(TERRA2, TERRA, 0.2 + n * 0.5 + t * 0.4), 1.02 - linea(g.d, 0.014) * 0.3), h: suave(0, 0.02, g.d) * 0.016, r: 0.8 }; }],
  // la cúpula, cuatro tiras: teja esmaltada con la malla de madera laminada en rombos; terracota en gajos grandes; chapa verde con nervios, y paneles crema con junta de bronce. La de rombos empieza en nudo y termina en medio paso
  cupula: [4, (x, y) => {
    const f = floor(y) % 4, v = mod(y, 1), n = nubes(x, y, 6, 6, 3), s = nubes(x, y, 20, 20, 7, 2);
    if (f === 0) { const u = x / 2, a = mod(u - v / 2, 1), b = mod(u + v / 2, 1), d = min(min(a, 1 - a), min(b, 1 - b)) * 2, k = 1 - suave(0.075, 0.12, d), J = floor(v * 5), q = mod(x * 2 + (J & 1) * 0.5, 1), t = dado(mod(floor(x * 2 + (J & 1) * 0.5), 8), J, 7), z = mod(v * 5, 1), j = min(min(q, 1 - q) * 0.5, min(z, 1 - z) * 0.4); return { c: mezcla(por(mezcla(TEJA2, TEJA, 0.3 + t * 0.3 + n * 0.4), (0.92 + z * 0.1) * (1 - linea(j, 0.016) * 0.28)), hex(0x586a47), k), h: k * 0.09 + (1 - z) * 0.014, r: k > 0.5 ? 0.6 : 0.36 }; }
    if (f === 1) { const j = min(mod(x, 1), 1 - mod(x, 1)), t = dado(floor(x), 1, 7); return { c: por(mezcla(TERRA2, TERRA, 0.25 + t * 0.2 + n * 0.55), (0.96 + s * 0.08) * (1 - linea(j, 0.03) * 0.4)), h: suave(0, 0.05, j) * 0.02, r: 0.4 }; }
    if (f === 2) { const j = abs(mod(x * 2, 1) - 0.5), k = 1 - suave(0.07, 0.12, j), m = v < 0.05 || v > 0.95; return { c: por(mezcla(hex(0x55653f), hex(0x74825a), 0.15 + n * 0.7 + k * 0.25), (0.95 + s * 0.08) * (m ? 0.72 : 1) * (1 - suave(0.12, 0.14, j) * (1 - suave(0.16, 0.2, j)) * 0.22)), h: k * 0.05, r: 0.5 }; }
    const j = min(mod(x, 1), 1 - mod(x, 1)), t = dado(floor(x), 3, 7), m = 1 - suave(0.03, 0.05, j); return { c: mezcla(por(mezcla(CREMA2, CREMA, 0.3 + t * 0.15 + n * 0.45), 0.94 + s * 0.06), OCRE2, m), h: (1 - m) * 0.02, r: 0.4 };
  }],
  // paredes enteras, del piso al techo. Abajo, terracota con ventanas altas; arriba, crema
  muros: [4, (x, y) => {
    const f = floor(y / 2), v = mod(y, 2) / 2, u = mod(x, 1), X = abs(u - 0.5), n = nubes(x, y, 6, 6, 3), i = floor(x), l = dado(i, f, 5) > 0.35, g = grilla(x, y, 0.25, 0.125, 0.5), t = dado(g.i, g.j, 4), arco = 0.72 - (X / 0.2) ** 2 * 0.07;
    if (v < 0.08) return { c: por(f ? TERRA : TEJA2, 0.9 + n * 0.2), h: 0.05, r: 0.8 }; if (v > 0.86) return { c: por(v < 0.875 ? OCRE2 : f ? TERRA : CREMA2, 0.92 + n * 0.14), h: 0.04, r: 0.6 };
    if (X < 0.2 && v > 0.2 && v < arco) { const m = X < 0.018 || abs(v - 0.48) < 0.012; return { c: m ? MADERA2 : l ? mezcla(TIBIA, hex(0xd98a3c), 1 - v) : hex(0x2c3a44), h: -0.09, r: 0.25, e: l && !m ? 0.55 : 0 }; } if (X < 0.26 && v > 0.16 && v < arco + 0.05) return { c: por(f ? MADERA : OCRE, 0.95), h: 0.04, r: 0.7 };
    return f ? { c: por(mezcla(CREMA2, CREMA, 0.3 + n * 0.75), 0.99), h: 0, r: 0.8 } : { c: por(mezcla(TERRA2, TERRA, 0.2 + n * 0.5 + t * 0.4), 1.02 - linea(g.d, 0.014) * 0.3), h: suave(0, 0.02, g.d) * 0.016, r: 0.85 };
  }],
  // tiras de un metro: el canto de bloques, la guarda de triángulos (sólo en el Centro), el vidrio encendido con parantes y chapa crema acanalada
  cintas: [4, (x, y) => {
    const f = floor(y) % 4, v = mod(y, 1), n = nubes(x, y, 9, 9, 3), s = nubes(x, y, 24, 24, 6, 2);
    if (f === 0) { const i = floor(x * 2) % 8, u = mod(x * 2, 1), P = [OLIVA, PIEDRA, por(PIEDRA, 1.07), PIEDRA, TERRA, PIEDRA, por(PIEDRA, 1.07), PIEDRA], j = u < 0.03 || u > 0.97; return { c: por(P[i], (0.88 + n * 0.16 + s * 0.08) * (j ? 0.55 : 1) * (v > 0.6 && v < 0.64 ? 0.72 : 1)), h: j ? 0 : 0.05, r: 0.7 }; }
    if (f === 1) { const u = mod(x, 1), i = floor(x) & 1, b = v < 0.09 || v > 0.91, t = tri(u, (v - 0.09) / 0.82); return { c: por(b ? TEJA2 : t ? (i ? NOCHE : TERRA) : OCRE, 0.9 + n * 0.16), h: t ? 0.03 : 0.01, r: 0.5 }; }
    if (f === 2) { const u = mod(x, 1), m = min(u, 1 - u) < 0.07 || v < 0.1 || v > 0.9, h = abs(v - 0.62) < 0.03; return m || h ? { c: por(MADERA, 0.8 + n * 0.3), h: 0.05, r: 0.7 } : { c: mezcla(hex(0xe89a45), hex(0xffe3ad), v * 0.8 + n * 0.3), h: 0, r: 0.2, e: 0.66 }; }
    const k = 0.5 + 0.5 * cos(mod(x * 2, 1) * TAU); return { c: por(mezcla(CREMA2, CREMA, 0.2 + n * 0.5), 0.86 + k * 0.1 + s * 0.05), h: k * 0.05, r: 0.55 };
  }],
  // justo: una hoja de árbol solar, de seis lados: marco claro y celdas pizarra
  panel: [1, (x, y) => { const X = (x - 0.5) * 2, Y = (y - 0.5) * 2, d = max(abs(X), abs(X * 0.5 + Y * 0.866), abs(X * 0.5 - Y * 0.866)), n = nubes(x, y, 3, 3, 9, 2), g = min(abs(mod(X * 3 + 0.5, 1) - 0.5), abs(mod(Y * 3 + 0.5, 1) - 0.5)); return d > 0.775 ? { c: hex(0xb9c0bd), h: 0.03, r: 0.45 } : { c: g < 0.045 ? hex(0x76869a) : mezcla(hex(0x263349), hex(0x48607c), n * 0.7 + (Y + 1) * 0.2), h: 0, r: 0.18 }; }],
  madera: [2, (x, y) => { const v = nubes(x, y, 2, 24, 5, 2), j = linea(mod(y, 0.25) - 0.125, 0.012); return { c: por(mezcla(hex(0x68402a), hex(0x9c6640), v), 1 - j * 0.25), h: 0, r: 0.6 }; }],
  // chapa de blindaje: placas oliva con bulones y el canto gastado
  chapa: [3, (x, y) => { const g = grilla(x, y, 1.5, 1, 0.5), n = nubes(x, y, 6, 6, 3), w = 1 - suave(0.015, 0.035, g.d), u = min(g.u, 1 - g.u) * 1.5, v = min(g.v, 1 - g.v), b = hypot(u - 0.1, v - 0.1) < 0.03; return { c: por(mezcla(hex(0x55613d), hex(0x7f8a5f), 0.15 + n * 0.8), 1 - w * 0.25 + (b ? 0.25 : 0)), h: suave(0.01, 0.04, g.d) * 0.02 + (b ? 0.02 : 0), r: 0.6 }; }],
  // bronce esmaltado: filos de los aros, remates y marcos
  ocre: [2, (x, y) => { const n = nubes(x, y, 5, 5, 3), g = grilla(x, y, 2, 2); return { c: por(mezcla(OCRE2, hex(0xd8a955), 0.2 + n * 0.85), 1 - linea(g.d, 0.02) * 0.2), h: 0, r: 0.38 }; }],
  brasa: [1, (x, y) => ({ c: mezcla(hex(0xe0500f), hex(0xff9a34), nubes(x, y, 4, 4, 3)), h: 0, r: 0.8, e: 0.45 })],
  // justo: el piso de la pista: un anillo liso, marcas de aproximación y un árbol solar visto de arriba al medio
  pista: [1, (x, y) => { const X = x - 0.5, Y = y - 0.5, r = hypot(X, Y), a = atan2(X, Y) / TAU + 0.5, n = nubes(x, y, 6, 6, 3), g = grilla(x, y, 0.125, 0.125), q = mod(a * 12, 1), fondo = por(mezcla(hex(0xa88c58), hex(0xd4b880), 0.2 + n * 0.8), 1 - linea(g.d, 0.006) * 0.22); let c = null; if (r > 0.44 && r < 0.47) c = TEJA2; if (r > 0.325 && r < 0.345 && q > 0.2 && q < 0.8) c = NOCHE; for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU, u = X - sin(b) * 0.15, w = Y - cos(b) * 0.15, d = max(abs(u), abs(u * 0.5 + w * 0.866), abs(u * 0.5 - w * 0.866)); if (d < 0.066) c = d > 0.054 ? CREMA : hex(0x33475f); } if (r < 0.045) c = OCRE; return { c: c ? por(c, 0.9 + n * 0.2) : fondo, h: 0, r: 0.75 }; }],
  // justo, cuatro láminas de medio lado (LAMINA): portón, boca del horno, ventanal de taller y hangar por dentro
  laminas: [1, (x, y) => {
    const f = (x < 0.5 ? 0 : 1) + (y < 0.5 ? 0 : 2), u = mod(x, 0.5) * 2, v = mod(y, 0.5) * 2, X = abs(u - 0.5), n = nubes(x, y, 6, 6, 3);
    if (f === 0) { if (X > 0.46 || v > 0.96) return { c: OCRE, h: 0.03, r: 0.5 }; if (X < 0.012) return { c: hex(0xffd694), h: 0, r: 0.4, e: 0.6 }; const a = X / 0.46, d = abs(a - 0.5) * 1.15 + abs(v - 0.52) * 1.25, m = d > 0.4 && d < 0.47, w = abs(mod(v * 4, 1) - 0.5) > 0.47; return { c: m ? OCRE : por(mezcla(MADERA2, MADERA, 0.25 + n * 0.8), w ? 0.75 : 0.97), h: m ? 0.015 : 0, r: 0.55 }; }
    if (f === 1) { const q = hypot(X * 1.5, v * 0.85), l = suave(0.85, 0.05, q), a = abs(mod(hypot(X * 1.25, v) * 5, 1) - 0.5) > 0.43 && q > 0.35; return { c: a ? por(MADERA, 0.5 + l * 0.5) : mezcla(hex(0x20150f), hex(0xff8f34), l ** 1.4), h: 0, r: 0.8, e: a ? 0 : l ** 1.4 * 0.62 }; }
    if (f === 2) { const m = X > 0.45 || v < 0.05 || v > 0.93 || abs(X - 0.15) < 0.016 || abs(v - 0.55) < 0.02; return { c: m ? por(OLIVA, 0.8) : mezcla(hex(0xc9752c), hex(0xffd79a), v * 0.7 + n * 0.3), h: m ? 0.03 : 0, r: 0.4, e: m ? 0 : 0.5 }; }
    const a = abs(mod(hypot(X * 1.6, v) * 4, 1) - 0.5) > 0.42, l = v < 0.12; return { c: l ? hex(0x7d6c4c) : a ? por(MADERA2, 1.1) : mezcla(hex(0x17191b), hex(0x2d2a24), v), h: 0, r: 0.9 };
  }],
  // justo: paño del bando con un árbol solar, dos ondas de radio y la guarda abajo
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI), X = x - 0.5, Y = y - 0.62; let k = hypot(X, Y) < 0.055; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, q = X - sin(a) * 0.155, w = Y - cos(a) * 0.155; if (max(abs(q), abs(q * 0.5 + w * 0.866), abs(q * 0.5 - w * 0.866)) < 0.064) k = true; } if (abs(X) < 0.02 && Y < -0.05 && y > 0.27) k = true; const r = hypot(X, Y); if (Y > -0.12 && abs(X) > 0.14 && r > 0.27 && r < 0.305) k = true; const f = min(min(x, 1 - x), 1 - y) < 0.05 || y < 0.04, t = y > 0.06 && y < 0.2 && tri(mod(x * 5, 1), (y - 0.06) / 0.14); return k || t || f ? { c: por(f ? MADERA2 : CREMA, pl), h: 0, r: 0.9 } : { c: [pl * 0.95, pl * 0.95, pl * 0.95], h: 0, r: 0.9, b: 1 }; }],
};
/** Tiras de las pinturas partidas: [alto de abajo, alto de arriba], en metros de la pintura. El margen es para que de lejos no se mezcle con la de al lado. */
const T = (i) => [i + 0.03, i + 0.97], TEJAS = ['cupula', T(0)], TERRAS = ['cupula', T(1)], VERDES = ['cupula', T(2)], CREMAS = ['cupula', T(3)], PARED = ['muros', [0.02, 1.98]], PARED2 = ['muros', [2.02, 3.98]], BLOQUES = ['cintas', T(0)], GUARDA = ['cintas', T(1)], VIDRIO = ['cintas', T(2)], ONDA = ['cintas', T(3)];
const LAMINA = { porton: [0, 0], horno: [0.5, 0], taller: [0, 0.5], hangar: [0.5, 0.5] };

/* ------------------------------------------------------------------ muebles propios */
/**
 * Cinta que da la vuelta siguiendo un perfil [radio, alto], de abajo para arriba y de afuera para adentro. `que`: una pintura, o una tira [pintura, [y0, y1]] que entra justa en el perfil.
 * La planta es redonda; con `l`, alargada en x con puntas redondas (l: medio tramo recto); con `m` mayor que 2, un cuadrado de esquinas redondas. `veces`: cuántas veces entra la pintura en la vuelta.
 * El ángulo 0 mira a +z y crece hacia +x; con `arco` menor que la vuelta queda abierta.
 */
function vuelta(p, que, perfil, { x = 0, z = 0, l = 0, m = 2, n = 16, veces = 0, desde = 0, arco = TAU, suave: s = 50, fase = 0, tono = 1 } = {}) {
  const [capa, fila] = Array.isArray(que) ? que : [que, null]; p.pone(capa, { tono }); const tam = p.capa.tam, pot = (v) => sign(v) * abs(v) ** (2 / m), D = [];
  if (l) { for (const [o, a0] of [[l, 0], [-l, PI]]) for (let i = 0; i <= n / 2; i++) { const a = a0 + (i / (n / 2)) * PI; D.push([o, sin(a), cos(a)]); } D.push([l, 0, 1]); } else for (let i = 0; i <= n; i++) { const a = desde + (arco * i) / n; D.push([0, pot(sin(a)), pot(cos(a))]); }
  const pt = ([o, a, b], r, y) => [x + o + a * r, y, z + b * r], R = max(...perfil.map((q) => q[0])), U = [0]; for (let i = 1; i < D.length; i++) { const a = pt(D[i - 1], R, 0), b = pt(D[i], R, 0); U.push(U[i - 1] + hypot(a[0] - b[0], a[2] - b[2])); }
  const ku = ((veces || max(1, Math.round(U.at(-1) / tam))) * tam) / U.at(-1), S = [0]; for (let j = 1; j < perfil.length; j++) S.push(S[j - 1] + hypot(perfil[j][0] - perfil[j - 1][0], perfil[j][1] - perfil[j - 1][1]));
  const V = (j) => (fila ? fila[0] + ((fila[1] - fila[0]) * S[j]) / (S.at(-1) || 1) : S[j]), F = perfil.map(([r, y], j) => D.map((d, i) => p.v(pt(d, r, y), [U[i] * ku + fase * tam, -V(j)])));
  for (let j = 0; j + 1 < F.length; j++) for (let i = 0; i + 1 < D.length; i++) { const [a, b, c, d] = [F[j][i], F[j][i + 1], F[j + 1][i + 1], F[j + 1][i]]; if (perfil[j + 1][0] < 1e-4 && !l) p.t(a, b, c, s); else if (perfil[j][0] < 1e-4 && !l) p.t(a, c, d, s); else p.q(a, b, c, d, s); }
}
/** Piso, con la pintura derecha: corona entre dos radios (r1 = 0, entero). Misma planta que `vuelta`. */
function plato(p, capa, r0, r1, y, { x = 0, z = 0, m = 2, n = 24, desde = 0, arco = TAU, tono = 1 } = {}) {
  p.pone(capa, { tono }); const pot = (v) => sign(v) * abs(v) ** (2 / m), P = (i, r) => { const a = desde + (arco * i) / n; return p.v([x + pot(sin(a)) * r, y, z + pot(cos(a)) * r]); };
  for (let i = 0; i < n; i++) if (r1) p.q(P(i, r0), P(i + 1, r0), P(i + 1, r1), P(i, r1), 0); else p.t(P(i, r0), P(i + 1, r0), p.v([x, y, z]), 0);
}
/** La base de toda la casa: baja al suelo aunque haya pendiente, canto de bloques y piso pulido. `boca`: cuánto se abre adelante el canto, en radianes, para la entrada. */
function base(p, r, alto, { m = 2, n = 32, canto = 0.6, boca = 0, z = 0, bloque = 1.15, piso = 'losa', que = BLOQUES } = {}) {
  const L = TAU * r * (m > 2 ? 1.14 : 1), o = { m, n, z, desde: boca, arco: TAU - 2 * boca, veces: max(1, Math.round((L * (1 - boca / PI)) / (bloque * 8))) };
  vuelta(p, 'losa', [[r, -3.4], [r, 0.02]], { m, n: n / 2, z, tono: 0.7 }); vuelta(p, que, [[r + 0.03, 0], [r - 0.04, alto], [r - canto, alto]], { ...o, suave: 20 }); vuelta(p, 'ocre', [[r - canto, alto + 0.02], [r - canto - 0.22, alto - 0.02]], { ...o, veces: 0 });
  if (boca) plato(p, piso, r - 0.02, r - canto - 0.3, alto - 0.03, { m, z, n: 4, desde: -boca, arco: 2 * boca }); plato(p, piso, r - canto - 0.2, 0, alto - 0.03, { m, n, z });
}
/** Palo entre dos puntos, con la luz corrida de lado a lado: gasta menos puntas que `barra`. */
function vara(p, a, b, r = 0.08, n = 3, r1 = r) { const d = b.map((v, i) => v - a[i]), l = hypot(...d), y = d.map((v) => v / l), u = abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c = (m, q) => [m[1] * q[2] - m[2] * q[1], m[2] * q[0] - m[0] * q[2], m[0] * q[1] - m[1] * q[0]], x0 = c(u, y), k = hypot(...x0), x = x0.map((v) => v / k); p.en([x, y, c(x, y), a], (o) => o.torno([[r, 0], [r1, l]], n, { suave: 130 })); }
/** Columnas en V de madera laminada, en ronda. */
const enV = (p, x, z, r0, r1, y0, y1, n, { g = 0.075, desde = 0, l = 0, arco = TAU } = {}) => { p.pone('madera', { tono: 1.15 }); for (let i = 0; i < n; i++) { const a = desde + (arco * (i + 0.5)) / n, d = (arco / n) * 0.36, o = l ? sign(sin(a)) * l : 0; for (const s of [-1, 1]) vara(p, [x + o + sin(a) * r0, y0, z + cos(a) * r0], [x + o + sin(a + s * d) * r1, y1, z + cos(a + s * d) * r1], g); } };
/**
 * Cúpula en aros encimados: cada aro monta un poco sobre el de abajo y remata en un filo de bronce. `aros`: [de, a, tira], de 0 (alero) a 1 (punta). Devuelve en qué radio y alto termina.
 * `veces`: cuántas veces entra la malla (dos rombos) en la vuelta; los nervios y las juntas de paneles van uno por cara, justo en la arista, para que salgan derechos; `corta`: la abre adelante, para la nave de la Fábrica y el hangar.
 */
const GRANDE = [[0, 0.14, GUARDA], [0.14, 0.62, TEJAS], [0.62, 0.81, CREMAS]], CHICA = [[0, 0.58, TEJAS], [0.58, 0.86, CREMAS]], MINI = [[0, 0.86, TEJAS]], GRANO = [[0, 0.86, VERDES]];
function cupula(p, x, z, R, y, H, { n = 24, veces = 12, aros = GRANDE, monta = 0.1, l = 0, desde = 0, arco = TAU, alero = 0.16, pisos = 2, tono = 1 } = {}) {
  const f = (t) => [R * cos((t * PI) / 2) ** 0.92, y + H * sin((t * PI) / 2)], o = { x, z, l, n, desde, arco }; let fase = 0;
  vuelta(p, 'bando', [[R + 0.03, y - alero], [R + 0.12, y + 0.01], [R - 0.02, y + 0.07]], { ...o, suave: 25 });
  for (const [a, b, que] of aros) { const e = a ? monta : 0.02, np = b - a < 0.2 ? 1 : pisos, P = Array.from({ length: np + 1 }, (_, i) => { const t = a + ((b - a) * i) / np, [r, h] = f(t), k = e * (1 - i / np); return [r + k * 0.8, h + k * 0.6]; }); if (a) { const [r, h] = f(a); vuelta(p, 'ocre', [[P[0][0] + 0.06, P[0][1] - 0.1], [P[0][0] - 0.07, P[0][1] + 0.09]], o); } const [v, d] = l || que === TEJAS ? [veces, fase] : que === VERDES ? [n / 8, 0.0625] : que === GUARDA ? [veces * 0.5, 0] : [n / 4, 0]; vuelta(p, que, P, { ...o, veces: l && que !== TEJAS ? veces / 2 : v, fase: d, tono }); fase = fase ? 0 : 0.25; }
  return f(aros.at(-1)[1]);
}
/** Linterna: corona de vidrio encendido con tapa. Devuelve el alto donde termina. */
function linterna(p, x, z, r, y, h, { n = 12, techo = true, l = 0 } = {}) {
  vuelta(p, 'crema', [[r * 1.25, y - 0.12], [r, y + 0.12]], { x, z, n, l }); vuelta(p, VIDRIO, [[r, y + 0.1], [r, y + h]], { x, z, n, l, veces: max(1, Math.round((TAU * r) / 4)) }); vuelta(p, 'bando', [[r * 1.24, y + h - 0.03], [r * 1.28, y + h + 0.12], [r * 1.0, y + h + 0.2]], { x, z, n, l, suave: 60 }); if (!techo) return y + h + 0.2;
  vuelta(p, 'chapa', [[r * 1.05, y + h + 0.18], [0, y + h + 0.2 + r * 0.4]], { x, z, n, l }); return y + h + 0.2 + r * 0.4;
}
/** Árbol solar: tronco de madera laminada que se abre en seis ramas, y una hoja de seis lados en cada una, apenas volcadas para afuera. */
function solar(p, x, z, y, alto, r, { gira = 0.26, n = 6 } = {}) {
  p.en(lugar(x, y, z, { gy: gira }), (o) => {
    const h = r * 0.36, d = r * 0.655, c = alto - r * 0.55; o.pone('madera', { tono: 1.1 }).torno([[r * 0.13, -0.05], [r * 0.075, c * 0.45], [r * 0.085, c]], 5, { suave: 80 }); 
    ronda(n, (a) => { o.pone('madera', { tono: 1.1 }); vara(o, [0, c - 0.1, 0], [sin(a) * d, alto - 0.05, cos(a) * d], r * 0.045, 3, r * 0.03); o.en(lugar(sin(a) * d, alto, cos(a) * d, { gy: a, gx: -0.16 }), (q) => { q.pone('panel'); const P = (y0) => Array.from({ length: 6 }, (_, i) => { const b = (i / 6) * TAU; return q.v([sin(b) * h, y0, cos(b) * h], [0.5 + sin(b) * 0.5, 0.5 + cos(b) * 0.5]); }), A = P(0.05); q.q(A[0], A[1], A[2], A[3], 0); q.q(A[0], A[3], A[4], A[5], 0); }); });
    o.pone('ocre').torno([[r * 0.17, alto - 0.12], [0, alto + 0.1]], 6, { suave: 80 });
  });
}
/** Puntos de un arco de medio ancho `w` y alto `h`, de izquierda a derecha. `m`: 2, media elipse; más, hombros llenos. */
const arcada = (w, h, y, n = 10, m = 2, x = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = PI - (i / n) * PI, c = cos(t), s = max(0, sin(t)); return [x + sign(c) * abs(c) ** (2 / m) * w, y + s ** (2 / m) * h]; });
/** Bóveda que sigue un arco, de z0 a z1 (adelante). La tira va a lo largo; `veces`, cuántas entran en el arco. */
function boveda(p, que, L, z0, z1, { veces = 0, tono = 1, dentro = false, suave: s = 50 } = {}) {
  const [capa, fila] = Array.isArray(que) ? que : [que, [0, abs(z1 - z0)]]; p.pone(capa, { tono }); const tam = p.capa.tam, S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const k = ((veces || max(1, Math.round(S.at(-1) / tam))) * tam) / S.at(-1), A = L.map(([x, y], i) => p.v([x, y, z0], [S[i] * k, -fila[1]])), B = L.map(([x, y], i) => p.v([x, y, z1], [S[i] * k, -fila[0]]));
  for (let i = 0; i + 1 < L.length; i++) if (dentro) p.q(A[i], A[i + 1], B[i + 1], B[i], s); else p.q(A[i], B[i], B[i + 1], A[i + 1], s);
}
/** Marco en arco, macizo: la cara de adelante, el lomo y la panza. */
function marco(p, capa, A, B, z0, z1, { cara = capa, atras = false } = {}) {
  boveda(p, capa, A, z0, z1); boveda(p, capa, B, z0, z1, { dentro: true }); const [c, fila] = Array.isArray(cara) ? cara : [cara, null]; p.pone(c); const tam = p.capa.tam, S = [0]; for (let i = 1; i < A.length; i++) S.push(S[i - 1] + hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1])); const k = (max(1, Math.round((S.at(-1) * (fila ? 1.6 : 1)) / tam)) * tam) / S.at(-1), P = (L, i, z, f) => p.v([L[i][0], L[i][1], z], fila ? [S[i] * k, -fila[f]] : undefined);
  for (let i = 0; i + 1 < A.length; i++) { p.q(P(B, i, z1, 0), P(B, i + 1, z1, 0), P(A, i + 1, z1, 1), P(A, i, z1, 1), 0); if (atras) p.q(P(A, i, z0, 1), P(A, i + 1, z0, 1), P(B, i + 1, z0, 0), P(B, i, z0, 0), 0); }
}
/** Una lámina entera en una boca con forma de arco, mirando a +z. */
function boca(p, que, L, z) { p.pone('laminas'); const [u0, v0] = LAMINA[que], X = L.map((q) => q[0]), Y = L.map((q) => q[1]), x0 = min(...X), w = max(...X) - x0, y0 = min(...Y), h = max(...Y) - y0, P = (x, y) => p.v([x, y, z], [u0 + 0.005 + ((x - x0) / w) * 0.49, -(v0 + 0.005 + ((y - y0) / h) * 0.49)]); for (let i = 0; i + 1 < L.length; i++) p.t(P(x0 + w / 2, y0), P(...L[i + 1]), P(...L[i]), 0); }
/** Una lámina en un cuadro de cuatro puntos, desde abajo a la izquierda y en contra del reloj. */
function lamina(p, que, a, b, c, d) { p.pone('laminas'); const [u, v] = LAMINA[que], q = [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]].map(([P, i, j]) => p.v(P, [u + 0.005 + i * 0.49, -(v + 0.005 + j * 0.49)])); p.q(...q, 0); }

/** Portal: bóveda que sale de una pared mirando a +z, con marco del color y la puerta. `y`: el piso; `w`, medio ancho; de z0 a z1. */
function portal(p, w, h, y, z0, z1, { n = 8 } = {}) {
  const A = arcada(w, h, y, n, 2.7), g = w * 0.07; boveda(p, TEJAS, A, z0, z1 - 0.4, { veces: 3 }); marco(p, 'bando', arcada(w + g, h + g, y, n, 2.7), arcada(w - g * 1.6, h - g * 1.6, y, n, 2.7), z1 - 0.45, z1, { cara: 'crema' }); boca(p, 'porton', arcada(w - g * 1.5, h - g * 1.5, y, n, 2.7), z1 - 0.3);
}
/** Puerta chica en la pared redonda de un pabellón, mirando para `gy`. */
const puerta = (p, x, y, z, r, gy, w = 0.62, h = 1.9) => p.en(lugar(x, 0, z, { gy }), (o) => { const d = r + 0.12; lamina(o, 'porton', [-w, y, d], [w, y, d], [w, y + h, d], [-w, y + h, d]); o.pone('madera').caja(-w - 0.14, y, r * 0.8, -w, y + h, d + 0.12); o.caja(w, y, r * 0.8, w + 0.14, y + h, d + 0.12); o.pone('bando').caja(-w - 0.3, y + h, r * 0.7, w + 0.3, y + h + 0.16, d + 0.42, { sin: '' }); });
/** Pabellón redondo: pared entera, cúpula con alero y linterna baja. `h`: alto de la pared. Devuelve dónde termina. */
function pabellon(p, x, z, r, y, h, H, { que = PARED2, n = 14, veces = 4, luz = 0.24, tono = 1 } = {}) {
  vuelta(p, que, [[r * 0.86, y - 0.03], [r * 0.86, y + h + 0.05]], { x, z, n, veces: max(1, Math.round((TAU * r * 0.84) / 5)) });
  const [a, b] = cupula(p, x, z, r, y + h, H, { n, veces, aros: luz ? CHICA : MINI, monta: 0.07, alero: 0.12, pisos: 1 }); if (!luz) { vuelta(p, 'ocre', [[a + 0.06, b - 0.06], [0, b + a * 0.5]], { x, z, n: 8 }); return b; } return linterna(p, x, z, r * luz, b - 0.02, r * 0.17, { n: 9 });
}
/** Silo: zócalo de chapa, cuerpo acanalado, zuncho del bando y tapa cónica que sale en alero, con su boca de carga arriba. Devuelve dónde termina. */
const silo = (p, x, z, y, r, h, H) => { const q = r * 0.94, o = { x, z, n: 14 }; vuelta(p, 'chapa', [[q + 0.08, y - 0.03], [q + 0.03, y + 0.5]], { ...o, tono: 0.85 }); vuelta(p, ONDA, [[q, y + 0.48], [q, y + h]], { ...o, veces: max(1, Math.round(r * 1.6)) }); vuelta(p, 'bando', [[q + 0.07, y + h - 0.62], [q + 0.07, y + h - 0.3]], { ...o, suave: 20 }); vuelta(p, 'viga', [[q, y + h - 0.02], [r + 0.12, y + h - 0.04]], { ...o, tono: 0.7 }); vuelta(p, VERDES, [[r + 0.12, y + h - 0.04], [r * 0.34, y + h + H]], { ...o, veces: 1.75, fase: 0.0625, suave: 60 }); vuelta(p, 'crema', [[r * 0.36, y + h + H - 0.05], [r * 0.36, y + h + H + 0.3], [r * 0.3, y + h + H + 0.38], [0, y + h + H + 0.4]], { x, z, n: 8, suave: 40 }); return y + h + H + 0.2; };
/** Tapial bajo y liso, en arco. */
const tapial = (p, r, y, h, desde, arco, { x = 0, z = 0, an = 0.17, n = 8, fase = 0, veces = 0, que = 'crema' } = {}) => { const f = [[r + an, y - 0.05], [r + an, y + h], [r - an, y + h], [r - an, y - 0.05]]; vuelta(p, que, f, { x, z, n, desde, arco, fase, veces, suave: 20 }); p.pone('losa', { tono: 0.8 }); for (const [a, g] of [[desde, 1], [desde + arco, 0]]) { const q = f.map(([d, b]) => p.v([x + sin(a) * d, b, z + cos(a) * d])); p.q(...(g ? q.reverse() : q), 0); } };
/** Boca de aire del techo: cuello crema, aro de chapa y dos palas que giran cuando se trabaja. */
function extractor(p, x, y, z, r) { vuelta(p, 'crema', [[r * 1.3, y - 0.12], [r * 1.12, y + 0.4]], { x, z, n: 10 }); vuelta(p, 'chapa', [[r * 1.18, y + 0.36], [r * 1.18, y + 0.66], [r * 0.95, y + 0.7], [r * 0.93, y + 0.45]], { x, z, n: 10, suave: 60, tono: 0.85 }); vuelta(p, 'viga', [[r * 0.95, y + 0.46], [0, y + 0.46]], { x, z, n: 10, tono: 0.5 }); p.parte('trabaja', [x, y, z], () => { p.pone('viga', { tono: 1.5 }); for (const g of [0, PI / 2]) p.en(lugar(x, y + 0.58, z, { gy: g }), (o) => { for (const s of [0, PI]) o.en(lugar(0, 0, 0, { gy: s }), (q) => q.en(lugar(r * 0.45, 0, 0, { gx: 0.4 }), (w) => w.caja(-r * 0.45, 0, -r * 0.17, r * 0.42, 0.02, r * 0.17, { sin: 'x-x+y-z-z+' }))); }); }, { eje: 1, v: 9 }); }
/** Valla recta de defensa, de `l` metros, centrada y a lo largo de x: crema lisa con la tapa de chapa. */
function tapia(p, l, y, h) { p.pone('crema', { tono: 0.92 }).caja(-l / 2, y - 0.05, -0.19, l / 2, y + h, 0.19, { sin: 'y-y+' }); p.pone('chapa', { tono: 0.9 }).caja(-l / 2 - 0.06, y + h - 0.02, -0.25, l / 2 + 0.06, y + h + 0.12, 0.25, { sin: 'y-' }); }
/** Media cúpula abierta adelante: el hangar. */
function concha(p, X, Z, R, y, h, H, que, { n = 12, veces = 4, hondo = 0.8 } = {}) {
  const M = { x: X, z: Z, desde: PI / 2, arco: PI, n }, f = (r, q) => [[X - r, y], ...arcada(r, q, y + h, n, 2.05, X), [X + r, y]]; vuelta(p, PARED2, [[R - 0.2, y - 0.05], [R - 0.2, y + h]], { ...M, veces: 2 }); cupula(p, X, Z, R, y + h, H, { ...M, veces, aros: [[0, 0.62, TEJAS], [0.62, 1, CREMAS]], pisos: 1, monta: 0.07, alero: 0.1 }); marco(p, 'bando', f(R + 0.14, H + 0.1), f(R - 0.32, H - 0.32), Z - 0.2, Z + 0.25, { cara: 'crema' }); boveda(p, 'madera', f(R - 0.32, H - 0.32), Z - hondo, Z - 0.15, { dentro: true, tono: 0.6 }); boca(p, que, f(R - 0.32, H - 0.32), Z - hondo);
}
/** Granada de artillería parada: culote y faja de bronce, cuerpo de chapa y ojiva de acero. */
const granada = (p, x, y, z, r, h, tono = 1) => p.en(lugar(x, 0, z), (o) => { o.pone('ocre', { tono }).torno([[r, y], [r, y + h * 0.2]], 8, { suave: 60 }); o.pone('chapa', { tono: tono * 0.9 }).torno([[r * 0.94, y + h * 0.2], [r * 0.94, y + h * 0.6]], 8, { suave: 60 }); o.pone('viga', { tono: tono * 1.5 }).torno([[r * 0.96, y + h * 0.59], [r * 0.72, y + h * 0.82], [0, y + h]], 8, { suave: 70 }); });

/** Planos: nombre(p) { … }, con p una Casa (casa.mjs) y las medidas en metros. */
export const PLANOS = {
  /** La Casa del Consejo: una cúpula para todos, con la ronda de columnas, el portal abovedado, tres árboles solares y los bancos donde se vota. */
  centro(p) {
    base(p, 8.62, 0.95, { n: 30, boca: 0.24, que: 'crema' }); const Z = -0.7, y = 0.92;
    plato(p, 'ocre', 7.0, 6.82, y + 0.045, { z: Z, n: 28 });
    // tambor, columnas y cúpula
    vuelta(p, PARED, [[5.1, y - 0.04], [5.1, 4.75]], { z: Z, n: 24, veces: 6 }); enV(p, 0, Z, 5.7, 5.85, y - 0.05, 4.65, 13, { g: 0.11, desde: 0.35, arco: TAU - 0.7 });
    const [r, h] = cupula(p, 0, Z, 6.3, 4.75, 4.15, { n: 28, veces: 14 }); vuelta(p, 'chapa', [[r + 0.08, h - 0.08], [1.2, h + 0.14]], { z: Z, n: 18 }); linterna(p, 0, Z, 1.3, h + 0.05, 1.25, { techo: false, n: 12 }); const Y = h + 1.5; vuelta(p, 'chapa', [[1.4, Y - 0.05], [0, Y - 0.05]], { z: Z, n: 12 });
    // la torreta: chapa de la fortaleza con un bloque de color a cada costado
    p.parte('torre', [0, Y, Z], () => p.en(lugar(0, Y, Z), (o) => { o.pone('chapa').tronco([[-1.15, -1.2], [1.15, -1.2], [1.4, -0.4], [1.15, 0.9], [0.6, 1.35], [-0.6, 1.35], [-1.15, 0.9], [-1.4, -0.4]], [[0, 0.12], [0.35, 0], [0.85, 0.12], [1.12, 0.42]]); o.pone('bando').tronco([[-0.62, -0.85], [0.62, -0.85], [0.62, 0.25], [-0.62, 0.25]], [[1.1, 0], [1.24, 0.08]]); o.pone('terra', { tono: 0.95 }); for (const s of [-1, 1]) o.caja(s * 1.42 - 0.1, 0.25, -0.75, s * 1.42 + 0.1, 0.72, 0.25, { sin: '' }); o.fino(() => { o.pone('viga').barra([-0.5, 1.1, -0.75], [-0.5, 2.3, -0.85], 0.035, 3); }); }));
    p.parte('canon', [0, Y + 0.55, Z], () => { for (const s of [-0.36, 0.36]) { p.pone('chapa', { tono: 0.8 }).barra([s, Y + 0.55, Z + 1], [s, Y + 0.72, Z + 3.5], 0.14, 6); p.pone('viga', { tono: 0.9 }).barra([s, Y + 0.7, Z + 3.1], [s, Y + 0.76, Z + 3.9], 0.2, 6); } p.pone('ocre').caja(-0.62, Y + 0.3, Z + 1.1, 0.62, Y + 0.85, Z + 1.45, { sin: 'z-' }); }); p.boca(0, Y + 0.76, 3.95);
    // portal, y escalones entre dos cajones de bloques
    portal(p, 2.15, 3.75, y, 4.2, 6.95);
    p.pone('losa'); for (let i = 0; i < 3; i++) p.caja(-1.9, 0, 7.7 + i * 0.36, 1.9, y * (1 - (i + 0.5) / 3) + 0.12, 8.1 + i * 0.36, { sin: 'y-z-' }); for (const s of [-1, 1]) { vuelta(p, 'terra', [[0.42, 0], [0.42, 1.15], [0.36, 1.25], [0, 1.25]], { x: s * 2.35, z: 8.0, n: 4, veces: 1, desde: PI / 4, suave: 0 }); baliza(p, s * 2.35, 1.25, 8.0, 0.2); }
    // árboles; al pie del más bajo, los bancos en ronda
    solar(p, -6.0, -4.9, y, 6.3, 2.5); solar(p, 6.15, 3.55, y, 4.3, 2.0, { gira: 0.1 }); solar(p, -6.5, 3.2, y, 3.7, 1.85, { gira: 0.4 }); vuelta(p, 'crema', [[1.45, y - 0.05], [1.45, y + 0.42], [1.05, y + 0.42], [1.05, y - 0.05]], { x: 6.15, z: 3.55, n: 12, desde: 0.5, arco: 5.2, suave: 20 });
    // mástil de radio con el estandarte
    mastil(p, 5.3, y, -5.5, 12.6, { ancho: 2.9, caida: 1.9, tela: 'estandarte', palo: 'madera', punta: 'ocre', r: 0.12 }); p.pone('ocre'); p.fino(() => { for (const [q, w] of [[9.2, 0.7], [9.8, 0.55], [10.3, 0.4]]) vara(p, [5.3 - w, y + q, -5.5], [5.3 + w, y + q, -5.5], 0.05); });
  },

  /** La acería: media cúpula abierta adelante, con el horno prendido adentro, y un arco atirantado que cruza el patio con el aparejo. */
  fabrica(p) {
    const y = 0.72, X = -0.4, Z = -0.9, R = 6.1, H = 6.1, M = { x: X, z: Z, desde: PI / 2, arco: PI }; base(p, 7.2, 0.75, { m: 4.4, n: 32 });
    // cáscara: pared baja y media cúpula en aros
    vuelta(p, PARED, [[R - 0.35, y - 0.05], [R - 0.35, 2.5]], { ...M, n: 16, veces: 4 }); cupula(p, X, Z, R, 2.45, H, { n: 18, veces: 7, desde: PI / 2, arco: PI, aros: [[0, 0.5, TEJAS], [0.5, 0.84, CREMAS]], pisos: 2 });
    // boca: el marco sigue el borde de la cáscara, liso; adentro, bóveda de madera y el fondo encendido
    const f = (r, h, n = 14) => [[X - r, y], ...arcada(r, h, 2.45, n, 2.05, X), [X + r, y]], zf = Z - 2.7; marco(p, 'bando', f(R + 0.2, H + 0.12), f(R - 0.5, H - 0.55), Z - 0.3, Z + 0.4, { cara: 'crema' }); boveda(p, 'madera', f(R - 0.5, H - 0.55), zf, Z - 0.2, { dentro: true, tono: 0.62 }); boca(p, 'horno', f(R - 0.5, H - 0.55), zf);
    // el convertidor volcado y las barras al rojo que salen al patio
    p.en(lugar(1.5, 3, Z - 1.1, { gx: 0.5, gz: 0.25 }), (o) => { o.pone('chapa', { tono: 0.9 }).torno([[0, -1.6], [0.9, -1.5], [1.35, -0.7], [1.35, 0.5], [0.85, 1.35]], 12, { suave: 40 }); o.pone('ocre').torno([[1.38, -0.25], [1.5, -0.2], [1.5, 0.15], [1.38, 0.2]], 12, { suave: 20 }); o.pone('brasa').torno([[0.86, 1.33], [0, 1.25]], 12); }); p.pone('viga', { tono: 1.2 }); for (const s of [-1, 1]) p.caja(1.5 + s * 1.75 - 0.22, y, Z - 1.6, 1.5 + s * 1.75 + 0.22, 3.4, Z - 0.7);
    p.pone('chapa', { tono: 0.7 }).caja(-3.6, y, Z - 1.9, -1.5, y + 0.45, 2.1); p.pone('brasa'); for (let i = 0; i < 4; i++) p.caja(-3.35, y + 0.45, Z - 1.4 + i * 1.0, -1.75, y + 0.72, Z - 1.0 + i * 1.0);
    linterna(p, X, Z - 2, 1.05, 8.3, 0.5, { n: 10 }); baliza(p, X - R + 0.1, 3.3, Z + 0.45, 0.2); baliza(p, X + R - 0.1, 3.3, Z + 0.45, 0.2);
    // el arco del patio: madera laminada con el tirante de acero por donde corre el aparejo
    const za = 4.2, B = arcada(6.1, 6.9, y, 14, 2.2); marco(p, 'madera', B, B.map(([a, b]) => [a * 0.93, y + (b - y) * 0.94]), za - 0.45, za + 0.45, { atras: true }); p.pone('ocre').caja(-5.45, 4.75, za - 0.3, 5.45, 5.15, za + 0.3, { sin: '' }); p.pone('viga'); for (const q of [-3.4, -1.15, 1.15, 3.4]) vara(p, [q, 5.1, za], [q, y + 6.5 * sqrt(1 - (q / 6.1) ** 2), za], 0.06); for (const s of [-1, 1]) vuelta(p, 'chapa', [[0.75, y - 0.1], [0.75, y + 0.7], [0.68, y + 0.8], [0, y + 0.8]], { x: s * 5.95, z: za, n: 4, veces: 1, desde: PI / 4, suave: 0 });
    p.parte('vaiven', [0, 0, 0], () => { p.pone('chapa').caja(-0.75, 4.45, za - 0.55, 0.75, 5.35, za + 0.55, { sin: '' }); p.pone('bando').caja(-0.6, 5.35, za - 0.45, 0.6, 5.6, za + 0.45); p.pone('viga').barra([0, 2.75, za], [0, 4.5, za], 0.06, 3); p.pone('ocre').caja(-0.4, 2.35, za - 0.35, 0.4, 2.8, za + 0.35, { sin: '' }); }, { eje: 0, v: 3.4 });
    // lo que se está armando
    p.pone('chapa', { tono: 1.1 }).tronco([[-2.4, 3.25], [1.5, 3.25], [2.3, 4.2], [1.5, 5.15], [-2.4, 5.15]], [[1.2, 0.15], [1.6, 0], [2.05, 0.3]]); p.pone('viga', { tono: 0.8 }); for (const x of [-1.9, -0.6, 0.8]) for (const z of [3.2, 4.9]) p.en(lugar(x, 1.22, z, { gx: PI / 2 }), (o) => o.cilindro(0.5, 0, 0.3, 8, { abajo: z < 5 }));
  },

  /** Dos pabellones, uno grande y uno chico, con el patio entre los dos y su árbol solar. */
  vivienda(p) {
    const y = 0.4; base(p, 4.2, 0.42, { m: 3, n: 24, canto: 0.36, bloque: 0.85 }); pabellon(p, -1.05, -1.3, 2.45, y, 2.55, 1.75, { n: 18, veces: 6 }); enV(p, -1.05, -1.3, 2.22, 2.28, y, y + 2.45, 7, { g: 0.075 }); pabellon(p, 1.85, 1.15, 1.75, y, 2.0, 1.2, { n: 13, veces: 4, que: PARED, luz: 0 });
    puerta(p, -1.05, y, -1.3, 2.1, 0.12, 0.6, 1.85); puerta(p, 1.85, y, 1.15, 1.5, -0.7, 0.52, 1.6);
    // patio: tapial, el árbol con su banco en ronda y la mesa
    tapial(p, 3.45, y, 0.62, -1.75, 1.3, { an: 0.14, fase: 0.3 }); solar(p, -2.35, 2.0, y, 2.9, 1.25, { gira: 0.1 }); vuelta(p, 'crema', [[0.75, y - 0.05], [0.75, y + 0.34], [0.5, y + 0.34], [0.5, y - 0.05]], { x: -2.35, z: 2.0, n: 9, desde: 1, arco: 5, suave: 20 }); cajon(p, 3.1, y, -1.3, 0.6, 0.4, 'madera'); tambor(p, 2.6, y, -2.1, 'crema', 0.42, 1.5);
  },

  /** Ronda de riego: tres anillos de surcos cortados por cuatro caminos y, desde la bomba del medio, un brazo con ruedas que los recorre. */
  huerta(p) {
    base(p, 5.78, 0.3, { n: 28, canto: 0.42, bloque: 1.0 }); const y = 0.27, C = [['trigo', 'hojas', 'trigo', 'hojas'], ['trigo', 'hojas', 'trigo', 'hojas'], ['hojas', 'trigo', 'hojas', 'tierra'], ['hojas', 'trigo', 'hojas', 'tierra']];
    [[5.1, 4.5], [4.3, 3.7], [3.5, 2.9], [2.7, 2.0]].forEach(([a, b], k) => { for (let i = 0; i < 4; i++) { const g = 0.42 / ((a + b) / 2), d = (i * PI) / 2 + PI / 4 + g, w = PI / 2 - 2 * g, f = [[a, y - 0.03], [a - 0.18, y + 0.42], [b + 0.18, y + 0.42], [b, y - 0.03]]; vuelta(p, C[k][i], f, { n: 6 - k, desde: d, arco: w, suave: 100, tono: 1.18 }); p.pone('tierra'); for (const [q, z] of [[d, 1], [d + w, 0]]) { const P = f.map(([r, h]) => p.v([sin(q) * r, h, cos(q) * r])); p.q(...(z ? P.reverse() : P), 0); } } });
    // bomba, con su árbol
    vuelta(p, 'chapa', [[1.05, y - 0.05], [1.05, y + 0.7]], { n: 10, veces: 2 }); vuelta(p, 'crema', [[1.05, y + 0.68], [0.95, y + 0.8], [0, y + 0.85]], { n: 10, suave: 20 }); solar(p, 0, 0, y + 0.8, 3.1, 1.7, { gira: 0 });
    p.parte('gira', [0, 1.5, 0], () => { p.pone('chapa', { tono: 1.1 }).torno([[0.5, 1.2], [0.5, 1.7], [0.3, 1.85]], 8, { suave: 20 }); p.pone('ocre'); vara(p, [0, 1.62, 0.3], [0, 1.62, 4.95], 0.1, 4); vara(p, [0, 2.25, 1.3], [0, 2.25, 4.1], 0.07); vara(p, [0, 1.65, 0.4], [0, 2.25, 1.3], 0.07); vara(p, [0, 2.25, 4.1], [0, 1.65, 4.9], 0.07); for (const z of [1.3, 2.7, 4.1]) vara(p, [0, 1.62, z], [0, 2.25, z], 0.06); p.fino(() => { p.pone('viga'); for (let z = 1; z < 4.6; z += 0.9) vara(p, [0, 1.6, z], [0, 1.05, z], 0.035); }); p.pone('bando').caja(-0.28, 1.5, 4.7, 0.28, 1.95, 5.1, { sin: '' }); p.pone('viga', { tono: 1.1 }); for (const s of [-1, 1]) { vara(p, [0, 1.6, 4.9], [s * 0.62, 0.68, 4.9], 0.07); p.en(lugar(s * 0.62, 0.68, 4.78, { gx: PI / 2 }), (o) => o.cilindro(0.38, 0, 0.24, 8)); } }, { eje: 1, v: 0.28 });
    for (const a of [PI / 4, -PI / 4, PI + PI / 4]) mastil(p, sin(a) * 5.35, y, cos(a) * 5.35, 2.9, { ancho: 1.0, caida: 0.62, tela: 'bando', palo: 'madera', r: 0.07 }); cajon(p, 3.9, y, -3.9, 0.7, 0.3, 'madera');
  },

  /** Banco de granos: tres silos de chapa crema con tapa cónica verde de nervios, unidos por caños de carga, y un montacargas que sube por el alto. */
  deposito(p) {
    const y = 0.45; base(p, 4.2, 0.47, { m: 3, n: 24, canto: 0.36, bloque: 0.85 });
    const a = silo(p, -2.05, -1.75, y, 1.62, 3.0, 0.8), b = silo(p, 1.35, -1.75, y, 1.75, 5.1, 0.85), c = silo(p, -2.15, 1.75, y, 1.45, 2.3, 0.72); p.pone('ocre'); p.barra([1.35, b, -1.75], [-2.05, a, -1.75], 0.2, 6, { puntas: false }); p.barra([-2.05, a, -1.75], [-2.15, c, 1.75], 0.17, 6, { puntas: false });
    // montacargas: dos rieles contra el silo alto y la plataforma con bolsas
    p.pone('ocre'); for (const s of [-1, 1]) p.barra([1.35 + s * 0.62, y, 0.12], [1.35 + s * 0.62, y + 5.2, 0.12], 0.09, 4); p.caja(0.6, y + 5.1, -0.35, 2.1, y + 5.35, 0.3, { sin: '' }); p.pone('chapa', { tono: 0.9 }).caja(0.75, y + 5.35, -0.3, 1.95, y + 5.75, 0.25);
    p.parte('vaiven', [0, 0, 0], () => { p.pone('bando').caja(0.55, 2.5, 0.2, 2.15, 2.68, 1.45, { sin: '' }); p.pone('viga').caja(0.7, 2.68, 0.2, 2, 3.5, 0.32); p.pone('bolsa', { tono: 1.1 }).caja(0.75, 2.68, 0.45, 1.95, 3.2, 1.3, { bisel: 0.12 }); }, { eje: 1, v: 1.7 });
    // playón: bolsas, cajones y un árbol chico
    p.pone('madera').caja(0.5, y, 2.0, 2.2, y + 0.16, 3.4); p.pone('bolsa').caja(0.6, y + 0.16, 2.1, 1.4, y + 0.75, 3.3, { bisel: 0.14 }); p.caja(1.45, y + 0.16, 2.2, 2.1, y + 0.55, 3.1, { bisel: 0.12 }); solar(p, 3.0, 1.55, y, 3.3, 1.2, { gira: 0 }); cajon(p, -0.4, y, 3.1, 0.8, 0.3, 'madera'); cajon(p, -0.2, y + 0.64, 3.05, 0.55, 0.6, 'madera');
  },

  /** La casa larga de la milicia: puntas redondas, un solo techo en aros y cuatro ventiladores en el lomo. Adelante, el patio de formar con sus vallas. */
  cuartel(p) {
    const y = 0.45, z = -2.35, l = 2.75; base(p, 5.72, 0.47, { m: 4.4, n: 28, canto: 0.45, bloque: 1.0 });
    vuelta(p, PARED, [[2.2, y - 0.04], [2.2, 3.35]], { z, l, n: 16, veces: 5 }); p.pone('madera', { tono: 1.15 }); for (let i = 0; i < 7; i++) if (i !== 3) { const x = (i - 3) * 0.95; for (const s of [-1, 1]) vara(p, [x, y, z + 2.55], [x + s * 0.38, 3.25, z + 2.62], 0.08); } for (const s of [-1, 1]) for (const a of [0.45, 1.1, 1.75]) for (const q of [-0.2, 0.2]) vara(p, [s * (l + sin(a) * 2.55), y, z + cos(a) * 2.55], [s * (l + sin(a + q) * 2.62), 3.25, z + cos(a + q) * 2.62], 0.08);
    const [r, h] = cupula(p, 0, z, 2.75, 3.35, 2.35, { l, n: 20, veces: 12, aros: CHICA, monta: 0.09, pisos: 2 }); vuelta(p, 'chapa', [[r + 0.06, h - 0.02], [r * 0.6, h + 0.16], [0, h + 0.2]], { z, l, n: 12, suave: 30 });
    for (const x of [-3, -1, 1, 3]) { extractor(p, x, h, z, 0.66); }
    portal(p, 1.45, 2.95, y, z + 1.9, 1.75, { n: 8 }); for (const s of [-1, 1]) baliza(p, s * 1.95, y + 2.2, 1.5, 0.17); p.pone('ocre'); for (const s of [-1, 1]) vara(p, [s * 1.95, y, 1.5], [s * 1.95, y + 2.2, 1.5], 0.09, 4);
    // patio: dos vallas de cada lado y las marcas de formar
    for (const s of [-1, 1]) { p.en(lugar(s * 3.35, 0, 4.35), (o) => tapia(o, 2.3, y, 0.85)); p.en(lugar(s * 4.55, 0, 2.5, { gy: PI / 2 }), (o) => tapia(o, 1.9, y, 0.85)); } p.pone('ocre'); for (let i = 0; i < 4; i++) for (const q of [2.5, 3.4]) p.caja(-2.05 + i * 1.2, y - 0.03, q, -1.55 + i * 1.2, y + 0.012, q + 0.16, { sin: 'x-x+y-z-z+' });
    mastil(p, 4.6, y, 4.55, 6.9, { ancho: 1.9, caida: 1.4, tela: 'estandarte', palo: 'madera', punta: 'ocre', r: 0.09 }); solar(p, -4.6, 1.1, y, 3.1, 1.15); cajon(p, 3.5, y, 2.4, 0.7, 0.2, 'madera');
  },

  /** El taller de artillería: una sola cúpula de chapa verde partida al medio. En el tajo, a la vista, la prensa y el carrusel de granadas; a los costados, los caños en sus caballetes y la munición lista. */
  arsenal(p) {
    const y = 0.55, Z = -1.0, G = 1.8, R = 3.3, h = 1.2, H = 4.3; base(p, 5.68, 0.57, { n: 26, canto: 0.48, bloque: 1.05 });
    // dos medias cáscaras corridas para los costados, cada una con su pared, su cubierta y el forro de madera
    const f = (r, q) => [[-r, y], ...arcada(r, q, y + h, 12, 2.05), [r, y]];
    for (const s of [-1, 1]) {
      const o = { x: s * G, z: Z, desde: s > 0 ? 0 : PI, arco: PI, n: 12 }; vuelta(p, PARED2, [[R - 0.18, y - 0.05], [R - 0.18, y + h]], { ...o, veces: 2 }); cupula(p, s * G, Z, R, y + h, H, { desde: o.desde, arco: PI, n: 12, veces: 6, aros: [[0, 0.5, VERDES], [0.5, 1, VERDES]], pisos: 2, monta: 0.09, alero: 0.12 });
      p.en(lugar(s * G, 0, Z, { gy: s > 0 ? -PI / 2 : PI / 2 }), (q) => { marco(q, 'bando', f(R + 0.14, H + 0.1), f(R - 0.42, H - 0.42), -0.2, 0.28, { cara: 'crema' }); boca(q, 'horno', f(R - 0.42, H - 0.42), -0.12); });
    }
    // el piso del taller y el carrusel, que gira con seis granadas
    p.pone('chapa', { tono: 0.6 }).caja(-G - 0.1, y - 0.04, Z - R, G + 0.1, y + 0.1, Z + R + 0.2, { sin: 'y-x-x+' }); p.pone('ocre'); for (const s of [-1, 1]) p.caja(s * 1.45 - 0.08, y + 0.08, Z - R, s * 1.45 + 0.08, y + 0.2, 4.6, { sin: 'y-' });
    vuelta(p, 'viga', [[1.25, y + 0.1], [1.25, y + 0.75]], { z: 2.1, n: 12, tono: 1.1 });
    p.parte('gira', [0, y + 0.8, 2.1], () => p.en(lugar(0, 0, 2.1), (o) => { o.pone('chapa', { tono: 1.1 }).torno([[1.5, y + 0.72], [1.5, y + 0.95], [0, y + 1.0]], 14, { suave: 20 }); ronda(6, (a) => granada(o, sin(a) * 1.05, y + 0.95, cos(a) * 1.05, 0.33, 1.75)); o.pone('viga', { tono: 1.3 }).torno([[0.24, y + 0.95], [0.24, y + 1.9], [0, y + 2.0]], 7, { suave: 50 }); }), { eje: 1, v: 0.5 });
    // la prensa: dos columnas, la cabeza que asoma por el tajo y el pistón que baja
    p.pone('chapa', { tono: 0.85 }); for (const s of [-1, 1]) p.caja(s * 1.25 - 0.3, y, Z - 1.6, s * 1.25 + 0.3, 5.7, Z - 0.5); p.pone('bando').caja(-1.7, 5.6, Z - 1.8, 1.7, 6.45, Z - 0.3, { bisel: 0.16, sin: '' }); p.pone('chapa', { tono: 1.05 }).caja(-0.95, y, Z - 1.65, 0.95, y + 1.3, Z - 0.35); p.pone('viga', { tono: 1.5 }); for (const q of [-0.95, 0.95]) p.en(lugar(q, 0, Z - 1.05), (o) => o.torno([[0.42, 6.4], [0.42, 7.05], [0.3, 7.12], [0.3, 7.3], [0, 7.32]], 8, { suave: 40 }));
    p.parte('vaiven', [0, 0, 0], () => { p.pone('viga', { tono: 1.6 }).en(lugar(0, 0, Z - 1.05), (o) => o.torno([[0.36, 3.5], [0.36, 5.7]], 8, { suave: 60 })); p.pone('ocre').caja(-0.75, 2.9, Z - 1.6, 0.75, 3.6, Z - 0.5, { sin: '', bisel: 0.1 }); }, { eje: 1, v: 1.1 });
    baliza(p, 0, 6.45, Z - 1.05, 0.22);
    // caños terminados en sus caballetes, y al otro lado la munición
    p.pone('viga', { tono: 1.1 }); for (const z of [2.75, 4.0]) p.caja(-3.75, y, z - 0.12, -1.85, y + 0.5, z + 0.12); for (const [x, t] of [[-3.3, 0.85], [-2.35, 1.0]]) { p.pone('chapa', { tono: t }).barra([x, y + 0.72, 2.3], [x, y + 0.72, 3.5], 0.27, 8); p.barra([x, y + 0.72, 3.5], [x, y + 0.72, 4.75], 0.17, 8); }
    p.pone('madera').caja(1.95, y, 2.65, 3.9, y + 0.2, 4.1); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) granada(p, 2.3 + i * 0.62, y + 0.2, 3.05 + k * 0.68, 0.25, 1.35, 0.95 + k * 0.08);
  },

  /** Aeródromo: plato de piedra con canto de bloques, torre cónica de vidrio y hangar en media cúpula. */
  pista(p) {
    base(p, 7.18, 0.4, { m: 4.4, n: 28, canto: 0.3, que: 'terra' }); const cx = -0.75, cz = 1.0, R = 5.95; vuelta(p, BLOQUES, [[R + 0.04, 0.3], [R - 0.04, 0.86], [R - 0.62, 0.86]], { x: cx, z: cz, n: 32, veces: 4, suave: 20 }); vuelta(p, 'bando', [[R - 0.62, 0.85], [R - 0.77, 0.94], [R - 0.96, 0.85]], { x: cx, z: cz, n: 32, suave: 60 });
    p.pone('pista'); { const n = 32, r = R - 0.94, P = (i) => { const a = (i / n) * TAU; return p.v([cx + sin(a) * r, 0.86, cz + cos(a) * r], [0.5 + sin(a) * 0.5, 0.5 - 1 + cos(a) * 0.5]); }; for (let i = 0; i < n; i++) p.t(p.v([cx, 0.86, cz], [0.5, -0.5]), P(i), P(i + 1), 0); } ronda(8, (a) => baliza(p, cx + sin(a) * (R - 0.32), 0.86, cz + cos(a) * (R - 0.32), 0.17), PI / 8);
    // torre
    const x = 5.15, z = -5.05, y = 0.37; vuelta(p, 'terra', [[1.5, y - 0.05], [1.42, y + 0.9]], { x, z, n: 12 }); vuelta(p, 'crema', [[1.36, y + 0.85], [0.86, 4.9]], { x, z, n: 12 });  vuelta(p, 'madera', [[0.88, 4.7], [1.5, 5.25]], { x, z, n: 12 }); vuelta(p, VIDRIO, [[1.48, 5.25], [1.62, 6.35]], { x, z, n: 12, veces: 3 }); const [a, b] = cupula(p, x, z, 1.95, 6.35, 0.85, { n: 14, veces: 5, aros: MINI, monta: 0.06, alero: 0.1, pisos: 1 }); vuelta(p, 'ocre', [[a + 0.04, b - 0.04], [0, b + 0.16]], { x, z, n: 8 });
    p.parte('gira', [x, 7.6, z], () => { p.pone('viga').barra([x, 7.1, z], [x, 7.75, z], 0.07, 5); p.pone('ocre').caja(x - 1.05, 7.6, z - 0.1, x + 1.05, 8.0, z + 0.1, { sin: '' }); }, { eje: 1, v: 1.2 }); mastil(p, 6.55, y, -3.3, 5.6, { ancho: 1.5, caida: 0.95, tela: 'bando', palo: 'madera', r: 0.08 });
    concha(p, -4.35, -4.75, 2.3, y, 0.5, 2.2, 'hangar', { n: 12, veces: 4, hondo: 0.7 }); solar(p, 0.6, -5.9, y, 3.6, 1.15); for (let i = 0; i < 3; i++) tambor(p, 1.9 + (i % 2) * 0.8, y, -6.1 + (i >> 1) * 0.8, 'chapa', 0.34, 1); cajon(p, 3.1, y, -5.6, 0.8, 0.3, 'madera');
  },

  /** Torre cónica lisa, con zócalo de chapa y una corona de bloques; adentro de la corona, la ametralladora. */
  nido(p, { arma }) {
    const y = 0.35; base(p, 2.66, 0.37, { n: 18, canto: 0.3, bloque: 0.7, que: 'terra' }); vuelta(p, 'crema', [[1.95, y - 0.05], [1.5, 2.5]], { n: 16 }); vuelta(p, 'chapa', [[2.0, y - 0.05], [1.92, 0.95]], { n: 16 }); enV(p, 0, 0, 1.55, 2.0, 2.0, 2.65, 8, { g: 0.07 });
    vuelta(p, BLOQUES, [[2.05, 2.55], [2.1, 3.5], [1.74, 3.5]], { n: 18, veces: 2, suave: 20 }); vuelta(p, 'bando', [[1.98, 3.48], [1.86, 3.6], [1.73, 3.48]], { n: 18, suave: 60 }); vuelta(p, 'terra', [[1.74, 3.5], [1.74, 2.75]], { n: 18 }); plato(p, 'losa', 1.78, 0, 2.78, { n: 16 });
    puerta(p, 0, y, 0, 1.72, 0, 0.5, 1.35); arma('mg', [0, 2.78, 0], 1.75);
  },

  /** Ronda de batería: anillo de bloques abierto atrás, con el obús al medio. */
  canon(p, { arma }) {
    base(p, 2.8, 0.3, { n: 18, canto: 0.25, bloque: 0.7, que: 'terra' }); const g = 0.42, o = { n: 20, desde: PI + g, arco: TAU - 2 * g }; vuelta(p, BLOQUES, [[2.62, 0.22], [2.45, 1.35], [1.98, 1.35]], { ...o, veces: 2, suave: 20 }); vuelta(p, 'bando', [[2.12, 1.33], [2.02, 1.44], [1.92, 1.33]], { ...o, suave: 60 }); vuelta(p, 'terra', [[1.95, 1.36], [2.0, 0.6]], o); p.pone('losa', { tono: 0.85 }); for (const [a, k] of [[PI + g, 1], [PI - g, 0]]) { const q = [[2.62, 0.2], [2.45, 1.33], [1.95, 1.33], [2.0, 0.2]].map(([r, h]) => p.v([sin(a) * r, h, cos(a) * r])); p.q(...(k ? q.reverse() : q), 0); }
    plato(p, 'losa', 2.05, 0, 0.8, { n: 18 }); vuelta(p, 'terra', [[2.05, 0.2], [2.05, 0.8]], { n: 18 }); plato(p, 'ocre', 1.7, 1.55, 0.845, { n: 18 }); p.fino(() => { p.pone('chapa').caja(-0.5, 0.25, -2.62, 0.5, 0.75, -2.15); }); arma('obus', [0, 0.82, 0], 1.22);
  },
};

/** Lo que sólo sale con sus reglas: va en APF_p.json, con las mismas pinturas. */
export const PROPIOS = {
  /** La Aldea: un pueblo entero en un plato. Al medio, el árbol solar más grande de la Federación, que da sombra a la ronda de bancos; atrás, el pabellón donde se vive y los dos silos donde se descarga; y la antena, que es de donde sale la radio. Desde arriba se la conoce por la copa de seis hojas. */
  aldea(p) {
    const y = 0.45; base(p, 7.2, 0.47, { m: 3.4, n: 28, canto: 0.5, bloque: 1.1 });
    // la ronda: el piso de la reunión, los bancos en cuatro arcos y el árbol
    const X = 0.55, Z = 1.35; plato(p, 'ocre', 3.0, 2.82, y + 0.02, { x: X, z: Z, n: 18 }); plato(p, 'losa', 2.82, 0, y + 0.02, { x: X, z: Z, n: 18, tono: 1.18 }); for (let i = 0; i < 4; i++) vuelta(p, i & 1 ? 'crema' : BLOQUES, [[2.42, y], [2.42, y + 0.46], [1.98, y + 0.46], [1.98, y]], { x: X, z: Z, n: 4, desde: i * PI / 2 + 0.22, arco: PI / 2 - 0.44, veces: 1, suave: 20 });
    solar(p, X, Z, y, 7.6, 3.15, { gira: 0.3 }); vuelta(p, 'terra', [[0.95, y], [0.8, y + 0.55], [0.55, y + 0.55]], { x: X, z: Z, n: 10, suave: 25 });
    // donde se vive
    pabellon(p, -3.35, -3.3, 3.05, y, 2.5, 2.05, { n: 15, veces: 7 }); enV(p, -3.35, -3.3, 2.75, 2.85, y, y + 2.4, 7, { g: 0.08 }); puerta(p, -3.35, y, -3.3, 2.62, 0.5, 0.7, 1.95); pabellon(p, 4.75, 1.5, 1.8, y, 1.9, 1.2, { n: 10, veces: 4, que: PARED, luz: 0 }); puerta(p, 4.75, y, 1.5, 1.55, -0.9, 0.5, 1.5);
    // donde se descarga: dos silos con su caño, y las bolsas
    const a = silo(p, 1.75, -4.55, y, 1.85, 4.3, 0.95), b = silo(p, 5.0, -3.75, y, 1.5, 2.9, 0.75); p.pone('ocre').barra([1.75, a, -4.55], [5.0, b, -3.75], 0.17, 6, { puntas: false }); p.pone('madera').caja(1.0, y, -2.35, 3.6, y + 0.16, -1.3); p.pone('bolsa').caja(1.1, y + 0.16, -2.25, 2.0, y + 0.72, -1.4, { bisel: 0.14 }); p.caja(2.1, y + 0.16, -2.2, 3.0, y + 0.58, -1.45);
    // la antena: reticulado, dos aros y la barra que gira. Es lo más alto
    const h = 10.2, ax = -5.35, az = 2.75; vuelta(p, 'terra', [[0.95, y - 0.02], [0.8, y + 0.7], [0, y + 0.72]], { x: ax, z: az, n: 8, suave: 25 }); reticulado(p, [ax, y + 0.6, az], [ax, h - 1.2, az], 0.62, 1.55, 0.065); for (const [q, r] of [[h - 3.1, 0.95], [h - 2.1, 0.7]]) vuelta(p, 'ocre', [[r, q], [r + 0.02, q + 0.16], [r - 0.12, q + 0.16], [r - 0.12, q]], { x: ax, z: az, n: 7, suave: 30 }); p.pone('madera').barra([ax, h - 1.25, az], [ax, h, az], 0.06, 4);
    p.parte('gira', [ax, h - 1, az], () => { p.pone('bando').caja(ax - 1.15, h - 1.15, az - 0.1, ax + 1.15, h - 0.72, az + 0.1, { sin: '' }); }, { eje: 1, v: 0.9 }); baliza(p, ax, h, az, 0.2);
    // el frente: dos tapiales que dejan la entrada, la bandera y lo que quedó de la obra
    for (const s of [-1, 1]) p.en(lugar(s * 4.1, 0, 5.75, { gy: -s * 0.24 }), (o) => tapia(o, 3.2, y, 0.62)); mastil(p, 5.6, y, 4.5, 6.6, { ancho: 2, caida: 1.45, tela: 'estandarte', palo: 'madera', punta: 'ocre', r: 0.09 });
  },
  /** El banderín de la radio: una vara con una hoja solar en la punta y el paño del bando. Chico, a la espalda de cada uno de los que contestan; grande, clavado donde se juntan. */
  banderin(p) {
    p.pone('madera', { tono: 1.3 }).barra([0, 0, 0], [0, 2.75, 0], 0.035, 4, { r1: 0.022 }); p.pone('panel').en(lugar(0, 2.9, 0), (o) => { const P = (y0) => Array.from({ length: 6 }, (_, i) => { const b = (i / 6) * TAU; return o.v([sin(b) * 0.24, 0.24 * cos(b), y0], [0.5 + sin(b) * 0.5, 0.5 + cos(b) * 0.5]); }), A = P(0.02), B = P(-0.02).reverse(); for (const L of [A, B]) { o.q(L[0], L[5], L[4], L[3], 0); o.q(L[0], L[3], L[2], L[1], 0); } });
    p.parte('bandera', [0, 2.6, 0], () => p.pone('bando', { tono: 1.25 }).cartel([0, 1.95, 0], [0.2, 2.12, -1.35], [0.2, 2.44, -1.35], [0, 2.62, 0], { doble: true, cortes: 4 }));
  },
};
/** Desde dónde se saca la foto de cada uno (tira.cjs). */
export const FOTO = { aldea: { giro: 0.45, alza: 0.5 } };

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): cúpula tejida sobre un tambor crema, con la brasa en la punta. Medidas a ojo. */
export const REMATE = (o) => { o.pone('crema').cilindro(1.5, 0, 2.5, 10); o.pone('terra').cilindro(1.6, 2.5, 2.8, 10); o.pone('cupula').en(lugar(0, 2.8, 0), (q) => q.cupula(1.6, 10, 4, { alto: 2.1 })); o.pone('ocre').barra([0, 4.8, 0], [0, 5.6, 0], 0.08, 5, { r1: 0.03 }); o.pone('brasa').en(lugar(0, 5.6, 0), (q) => q.torno([[0, 0], [0.2, 0.2], [0, 0.45]], 5)); };
