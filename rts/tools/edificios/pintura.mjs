/**
 * Pinturas de los edificios: cada una es una cuenta sobre un pedacito de pared o de techo que se repite, en metros, con x a la derecha e y para arriba.
 * Devuelve color (0 a 1, como en pantalla), relieve `h` (metros), aspereza `r`, dónde va el color del bando `b` y cuánta luz larga `e`.
 * El relieve no viaja: se convierte en luz y sombra dentro del color. Así alcanza con dos imágenes chicas por bando y desde arriba no se nota.
 */
export const L = 256;                                    // puntos por lado de cada pintura
const { floor, abs, min, max, sin, cos, hypot, sqrt, PI } = Math;
const mod = (a, n) => ((a % n) + n) % n, tope = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const suave = (a, b, x) => { const t = tope((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mezcla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const por = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/** Número al azar de una celda, siempre el mismo. */
export const dado = (i, j, s = 0) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Ruido que se repite cada `n` celdas; x e y en celdas. */
const ruido = (x, y, nx, ny, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), d = (p, q) => dado(mod(i + p, nx), mod(j + q, ny), s); return (d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v; };
/** Manchas: tres capas de ruido. `fx`, `fy`: celdas a lo ancho y a lo alto de la pintura (enteros, para que empalme). */
let T = 3;
export const nubes = (x, y, fx, fy = fx, s = 0, capas = 3) => { let a = 0, p = 0.55, t = 0; for (let k = 0; k < capas; k++) { a += ruido((x / T) * fx, (y / T) * fy, fx, fy, s + k * 17) * p; t += p; p *= 0.5; fx *= 2; fy *= 2; } return a / t; };
/** Grilla de `px` por `py` metros; `traba`: las hiladas van corridas media pieza. Da la celda, lo que falta al borde y el lugar adentro (0 a 1). */
const grilla = (x, y, px, py, traba = 0) => { const j = floor(y / py), X = x + (j & 1 ? traba * px : 0), i = floor(X / px), u = X / px - i, v = y / py - j, nx = Math.round(T / px), ny = Math.round(T / py); return { i: mod(i, nx), j: mod(j, ny), u, v, d: min(min(u, 1 - u) * px, min(v, 1 - v) * py) }; };
const linea = (d, w) => 1 - suave(w * 0.5, w * 1.5, abs(d));                       // 1 sobre la raya
/** Chorreado de agua y polvo: rayas verticales que nacen arriba. */
const chorrea = (x, y, s, f = 24) => suave(0.55, 0.95, nubes(x, y, f, 2, s, 2));
/** Pintura saltada en los cantos. */
const saltada = (d, x, y, s, w = 0.05) => suave(0.45, 0.75, nubes(x, y, 16, 16, s)) * (1 - suave(0, w, d));

/* ------------------------------------------------------------------ dibujos sueltos */
/** Corona de laurel centrada en 0,0 con radio 1: 1 donde hay hoja. */
const laurel = (x, y) => { const a = Math.atan2(abs(x), -y), r = hypot(x, y); if (a > 2.75 || r > 1.25 || r < 0.6) return 0; const n = 9, k = a / (2.75 / n), i = floor(k), f = k - i - 0.5; let m = linea(r - 0.93, 0.035); for (const l of [1, -1]) { const q = r - 0.93 - l * 0.1 - l * f * 0.1, t = f * 1.5; m = max(m, 1 - suave(0.75, 1.0, hypot(t * 1.5, q / 0.105))); } return i >= 0 ? m : 0; };
/** Engranaje de seis lados con ventana al medio. */
const engrane = (x, y) => { const r = hypot(x, y), a = Math.atan2(y, x), d = suave(-0.25, 0.25, cos(a * 9)) * 0.16, h = max(abs(x) * 0.866 + abs(y) * 0.5, abs(y)); return (1 - suave(0.84 + d, 0.88 + d, r)) * suave(0.5, 0.54, h) + (1 - suave(0.24, 0.28, h)); };
/** Rayas de aviso a 45 grados. */
const aviso = (x, y, w = 0.5) => suave(0.46, 0.54, abs(mod((x + y) / w, 1) - 0.5) * 2);

/* ------------------------------------------------------------------ del Imperio */
const VERDE = hex(0x4f6a35), VERDE2 = hex(0x35492a), VERDE3 = hex(0x6d8443), PIEDRA = hex(0xa79f7e), PIEDRA2 = hex(0x7d7859), MUSGO = hex(0x5f6c35), ORO = hex(0xd2a548), ORO2 = hex(0x86622a), LENA = hex(0x6d4a2e), LENA2 = hex(0x472f1e), HIERRO = hex(0x474c44), TIBIA = hex(0xffcf82);
const camufla = (x, y, s) => { const a = nubes(x, y, 3, 3, s), b = nubes(x, y, 4, 4, s + 40); return a > 0.56 ? VERDE2 : b > 0.58 ? VERDE3 : b < 0.36 ? hex(0x5b5a34) : VERDE; };
const sillar = (x, y, px = 1, py = 0.5) => { const g = grilla(x, y, px, py, 0.5), t = dado(g.i, g.j, 3), m = nubes(x, y, 8, 8, 1); return { g, c: mezcla(mezcla(PIEDRA2, PIEDRA, 0.45 + t * 0.4 + m * 0.3), MUSGO, suave(0.55, 0.85, nubes(x, y, 5, 5, 9)) * 0.55), h: suave(0, 0.05, g.d) * (0.05 + t * 0.025) + m * 0.02 }; };
export const EFE = {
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

/* ------------------------------------------------------------------ de la Comuna */
const BLANCO = hex(0xe2ded5), GRISC = hex(0xbdbcb5), PIZARRA = hex(0x3a4149), PIZARRA2 = hex(0x262b31), ACERO = hex(0x7d8388), NARANJO = hex(0xd8782a), CIAN = hex(0xbfeaf2);
/** Chapas de distinto tamaño: la grilla grande partida al azar. */
const chapon = (x, y, p, s) => { let g = grilla(x, y, p, p), t = dado(g.i, g.j, s); if (t > 0.45) { const q = t > 0.75 ? grilla(x, y, p / 2, p) : grilla(x, y, p, p / 2); g = q; } return { ...g, t: dado(g.i + 31, g.j + 7, s) }; };
const blanca = (x, y, p, s, c = BLANCO) => { const g = chapon(x, y, p, s), n = nubes(x, y, 9, 9, s), j = linea(g.d, 0.022), rem = 1 - suave(0.025, 0.045, hypot(min(g.u, 1 - g.u) - 0.1, min(g.v, 1 - g.v) - 0.1)); return { g, j, c: por(mezcla(c, GRISC, g.t * 0.5 + n * 0.35), 1 - j * 0.62 - chorrea(x, y, s + 5) * 0.13), h: suave(0, 0.04, g.d) * 0.04 + rem * 0.02 }; };
export const ASC = {
  panel: [4, (x, y) => { const b = blanca(x, y, 2, 3), m = b.g.t > 0.86 && b.g.u > 0.7 && b.g.u < 0.85 && b.g.v > 0.6 && b.g.v < 0.8; return { c: m ? [0.8, 0.8, 0.8] : b.c, h: b.h, r: 0.55, b: m ? 1 : 0 }; }],
  pizarra: [3, (x, y) => { const g = chapon(x, y, 1.5, 6), n = nubes(x, y, 9, 9, 6), s = saltada(g.d, x, y, 9, 0.05); return { c: mezcla(por(mezcla(PIZARRA2, PIZARRA, 0.35 + g.t * 0.6 + n * 0.3), 1 - linea(g.d, 0.025) * 0.5), ACERO, s * 0.6), h: suave(0, 0.04, g.d) * 0.04, r: 0.6 }; }],
  gajo: [3, (x, y) => { const b = blanca(x, y, 3, 8), t = linea(mod(x, 0.75) - 0.375, 0.012) * 0.25; return { c: por(b.c, 1 - t), h: b.h - t * 0.05, r: 0.5 }; }],
  cubierta: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 10, 10, 4), o = abs(sin(x * 8 * PI)) * abs(sin(y * 8 * PI)), e = dado(g.i, g.j, 2) > 0.7 && g.d > 0.3; return { c: mezcla(mezcla(hex(0xa3a39c), hex(0xc4c3bb), n), PIZARRA, max(linea(g.d, 0.02) * 0.75, e ? 0.55 : 0)), h: suave(0, 0.04, g.d) * 0.03 + o * 0.012 + (e ? 0.05 : 0), r: 0.75 }; }],
  rojo: [2, (x, y) => { const n = nubes(x, y, 8, 8, 5), d = min(mod(x, 1), 1 - mod(x, 1)), s = saltada(d, x, y, 2, 0.08), c = 0.58 + n * 0.25; return { c: s > 0.45 ? ACERO : [c, c, c], h: suave(0, 0.03, d) * 0.03, r: 0.5, b: s > 0.45 ? 0 : 1 }; }],
  aviso: [2, (x, y) => { const a = aviso(x, y, 0.5), n = nubes(x, y, 8, 8, 5); return { c: mezcla(por(hex(0xe0b52a), 0.8 + n * 0.3), PIZARRA2, a), h: 0, r: 0.7 }; }],
  bando: [3, (x, y) => { const g = grilla(x, y, 1.5, 3), n = nubes(x, y, 7, 7, 2), c = 0.76 + n * 0.24 - chorrea(x, y, 5) * 0.15 - linea(g.d, 0.02) * 0.4; return { c: [c, c, c], h: suave(0, 0.04, g.d) * 0.04, r: 0.5, b: 1 }; }],
  ventana: [3, (x, y) => {     // tira corrida de vidrio negro con luces de a ratos
    const b = blanca(x, y, 1.5, 12), v = y > 1.25 && y < 2.15, ma = !v && y > 1.13 && y < 2.27, g = grilla(x, y, 0.75, 3), pal = g.d < 0.04, t = dado(g.i, 1, 7), lin = y > 2.62 && y < 2.8; return { c: v ? (pal ? PIZARRA : t > 0.45 ? CIAN : hex(0x1d2d38)) : ma ? PIZARRA2 : lin ? [0.85, 0.85, 0.85] : b.c, h: v ? (pal ? 0 : -0.06) : ma ? 0.08 : b.h, r: v ? 0.2 : 0.55, e: v && !pal && t > 0.45 ? 0.66 : 0, b: lin ? 1 : 0 };
  }],
  porton: [1, (x, y) => {      // justo: persiana gris con rayas del bando y marco de aviso
    const m = min(min(x, 1 - x), 1 - y), marco = m < 0.075, k = mod(y, 0.125) / 0.125, n = nubes(x, y, 8, 8, 4), r = !marco && abs(x - 0.5) > 0.16 && abs(x - 0.5) < 0.27; return { c: marco ? mezcla(hex(0xe0b52a), PIZARRA2, aviso(x, y, 0.1)) : r ? [0.85, 0.85, 0.85] : por(mezcla(ACERO, GRISC, 0.3 + n * 0.5), k < 0.1 ? 0.5 : 1), h: marco ? 0.02 : suave(0, 0.2, k) * 0.012, r: 0.6, b: r ? (k < 0.1 ? 0.6 : 1) : 0 };
  }],
  piso: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 10, 10, 7), t = dado(g.i, g.j, 4); return { c: por(mezcla(hex(0x9d9b92), hex(0xb9b7ad), n * 0.7 + t * 0.4), 1 - linea(g.d, 0.03) * 0.45), h: suave(0, 0.05, g.d) * 0.025 + n * 0.01, r: 0.9 }; }],
  metal: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 8, 8, 6), rej = g.d > 0.14 && mod(g.i + g.j, 2) === 0, o = rej ? 0.5 + 0.5 * cos((y / 0.125) * 2 * PI) : 1; return { c: mezcla(por(ACERO, 0.65 + n * 0.5), PIZARRA2, rej ? 0.85 - o * 0.8 : linea(g.d, 0.02) * 0.6), h: o * 0.05 + suave(0, 0.03, g.d) * 0.03, r: 0.5 }; }],
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), E = engrane((x - 0.5) / 0.3, (y - 0.66) / 0.15), fr = y < 0.3 && y > 0.25 || y < 0.2 && y > 0.17, f = E > 0.5 || fr; return { c: f ? por(BLANCO, pl) : [pl * 0.9, pl * 0.9, pl * 0.9], h: 0, r: 0.9, b: f ? 0 : 1 }; }],
  solar: [2, (x, y) => { const g = grilla(x, y, 1, 1), c = grilla(x, y, 0.1667, 0.1667), n = nubes(x, y, 3, 3, 4); return { c: g.d < 0.035 ? GRISC : por(mezcla(hex(0x16294f), hex(0x2f5596), n * 0.8 + 0.1), c.d < 0.008 ? 1.5 : 1), h: g.d < 0.035 ? 0.05 : 0, r: g.d < 0.035 ? 0.5 : 0.22 }; }],
  vidriera: [2, (x, y) => { const g = grilla(x, y, 0.5, 0.5), n = nubes(x, y, 4, 4, 9), f = g.d < 0.03, t = dado(g.i, g.j, 13); return { c: f ? PIZARRA : mezcla(hex(0x6fa9bd), CIAN, n * 0.6 + t * 0.4), h: f ? 0.05 : 0, r: f ? 0.5 : 0.18, e: f ? 0 : 0.56 + t * 0.1 }; }],
};

/* ------------------------------------------------------------------ de todos: obras, escombros, huertas y pueblos */
const HORMIGON = hex(0x9b968a), ADOBE = hex(0xd9c6a0), TEJA = hex(0xb5623a);
export const COMUN = {
  obra: [4, (x, y) => {      // hormigón recién colado: paños de 2 m, manchas de humedad y las puntas de los hierros
    const g = grilla(x, y, 2, 2), h = grilla(x, y, 0.5, 0.5), n = nubes(x, y, 9, 9, 3), m = nubes(x, y, 4, 4, 8), p = hypot(h.u - 0.5, h.v - 0.5) * 0.5, f = 1 - suave(0.045, 0.07, p); return { c: mezcla(por(HORMIGON, (0.62 + n * 0.28 + dado(g.i, g.j, 4) * 0.1 - suave(0.5, 0.75, m) * 0.16) * (1 - linea(g.d, 0.04) * 0.5)), hex(0x8a4a28), f * 0.85), h: f * 0.09 + n * 0.02 - linea(g.d, 0.05) * 0.05, r: 0.95 };
  }],
  tierra: [3, (x, y) => { const s = 0.5 + 0.5 * cos((y / 0.75) * 2 * PI), n = nubes(x, y, 20, 20, 3), t = nubes(x, y, 5, 5, 6); return { c: por(mezcla(hex(0x4a3320), hex(0x7c5a38), n * 0.6 + s * 0.35), 0.85 + t * 0.3), h: s * 0.1 + n * 0.08, r: 1 }; }],
  trigo: [2, (x, y) => { const v = nubes(x, y, 48, 4, 3), n = nubes(x, y, 24, 24, 5), k = v * 0.55 + n * 0.45; return { c: mezcla(hex(0x7d6a26), hex(0xecc65c), suave(0.25, 0.75, k)), h: k * 0.12, r: 0.95 }; }],
  hojas: [2, (x, y) => { const a = nubes(x, y, 14, 14, 3), b = nubes(x, y, 30, 30, 9), k = a * 0.6 + b * 0.4; return { c: mezcla(hex(0x243c17), hex(0x7fa53c), suave(0.3, 0.72, k)), h: k * 0.25, r: 0.9 }; }],
  tablon: [2, (x, y) => { const g = grilla(x, y, 2, 0.25), t = dado(g.j, 0, 2), v = nubes(x, y, 3, 40, 5); return { c: por(mezcla(hex(0x9a7446), hex(0xcda56a), t * 0.5 + v * 0.5), 1 - linea(g.d, 0.02) * 0.6), h: suave(0, 0.02, g.d) * 0.03, r: 0.95 }; }],
  cano: [1, (x, y) => { const n = nubes(x, y, 6, 6, 2); return { c: mezcla(hex(0xc98f1e), hex(0xf0b935), n), h: 0, r: 0.6 }; }],
  escombro: [3, (x, y) => { let m = [9, 0, 9]; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const i = floor(x / 0.5) + p, j = floor(y / 0.5) + q, a = dado(mod(i, 6), mod(j, 6), 1), b = dado(mod(i, 6), mod(j, 6), 2), d = hypot(x - (i + 0.15 + a * 0.7) * 0.5, y - (j + 0.15 + b * 0.7) * 0.5); if (d < m[0]) { m[2] = m[0]; m[0] = d; m[1] = dado(mod(i, 6), mod(j, 6), 3); } else if (d < m[2]) m[2] = d; } const n = nubes(x, y, 16, 16, 4), c = m[1] > 0.86 ? hex(0x7d4a36) : m[1] > 0.66 ? hex(0x35322d) : por(HORMIGON, 0.42 + m[1] * 0.55); return { c: por(c, 0.7 + n * 0.5), h: suave(0, 0.14, m[2] - m[0]) * (0.1 + m[1] * 0.12), r: 1 }; }],
  ladrillo: [2, (x, y) => { const g = grilla(x, y, 0.25, 0.125, 0.5), t = dado(g.i, g.j, 4), n = nubes(x, y, 8, 8, 5); return { c: mezcla(mezcla(hex(0x8a4630), hex(0xb9704c), t * 0.7 + n * 0.3), hex(0xb7a88c), linea(g.d, 0.012) * 0.8), h: suave(0, 0.015, g.d) * 0.02, r: 0.95 }; }],
  revoque: [4, (x, y) => { const n = nubes(x, y, 6, 6, 3), m = nubes(x, y, 20, 20, 5), cae = suave(0.68, 0.72, nubes(x, y, 5, 5, 12)), g = grilla(x, y, 0.25, 0.125, 0.5); return { c: cae > 0.5 ? por(hex(0xa3614a), g.d < 0.012 ? 1.2 : 0.95) : por(ADOBE, 0.82 + n * 0.25 + m * 0.08 - chorrea(x, y, 6) * 0.15), h: cae > 0.5 ? 0 : 0.03 + m * 0.01, r: 0.95 }; }],
  colonial: [2, (x, y) => { const o = abs(cos((x / 0.25) * PI)), j = floor(y / 0.4), v = y / 0.4 - j, t = dado(mod(floor(x / 0.25 + 0.5), 8), mod(j, 5), 6), n = nubes(x, y, 5, 5, 4); return { c: por(mezcla(hex(0x9a4a2b), hex(0xcf8052), t * 0.55 + n * 0.45), (0.6 + o * 0.45) * (v < 0.1 ? 0.6 : 1)), h: o * 0.09 + (1 - v) * 0.03, r: 0.9 }; }],
  postigo: [3, (x, y) => { const n = nubes(x, y, 6, 6, 3), X = x - 1.5, w = abs(X) < 0.45 && y > 0.95 && y < 2.15, p = !w && abs(X) < 0.92 && y > 0.9 && y < 2.2, m = w && (abs(X) < 0.03 || abs(y - 1.6) < 0.03), z = y < 0.3; return { c: w ? (m ? hex(0xe8dcc0) : hex(0x6f5a34)) : p ? por(hex(0x3f6b58), 0.8 + 0.3 * abs(sin(y * 30))) : z ? hex(0x8e5a45) : por(ADOBE, 0.85 + n * 0.25 - chorrea(x, y, 6) * 0.15), h: w ? -0.08 : p ? 0.05 : z ? 0.04 : 0, r: w ? 0.3 : 0.95, e: w && !m ? 0.56 : 0 }; }],
  bandera: [1, (x, y) => { const pl = 0.9 + 0.1 * nubes(x, y, 5, 5, 3), f = min(min(x, 1 - x) * 1.55, min(y, 1 - y)) < 0.11; return { c: f ? [pl * 0.97, pl * 0.94, pl * 0.85] : [pl, pl, pl], h: 0, r: 0.95, b: f ? 0 : 1 }; }],
  algas: [1, (x, y) => { const n = nubes(x, y, 8, 8, 3), a = mod(x, 1) < 0.07, br = suave(0.35, 0.5, mod(y, 0.5)) * suave(0.7, 0.55, mod(y, 0.5)); return { c: a ? hex(0x33393f) : mezcla(hex(0x3f8f1c), hex(0xb4ec4e), n * 0.8 + 0.1), h: 0, r: a ? 0.5 : 0.15, e: a ? 0 : 0.58 }; }],
  zinc: [3, (x, y) => { const o = 0.5 + 0.5 * cos((x / 0.1875) * 2 * PI), n = nubes(x, y, 6, 6, 4), ox = chorrea(x, y, 8, 20) * suave(0, 1, nubes(x, y, 3, 3, 6)); return { c: mezcla(mezcla(hex(0x7f8583), hex(0xb0b4ae), n), hex(0x8a5230), ox), h: o * 0.045 + (mod(y, 1.5) < 0.05 ? 0 : 0.02), r: 0.6 }; }],
  viga: [1, (x, y) => { const n = nubes(x, y, 6, 6, 2); return { c: mezcla(hex(0x2e2a27), hex(0x6a4732), n), h: n * 0.02, r: 0.9 }; }],
  foco: [1, () => ({ c: hex(0xffe2a6), h: 0, r: 0.4, e: 1 })],
  bolsa: [1, (x, y) => { const g = grilla(x, y, 0.5, 0.25, 0.5), u = g.u - 0.5, v = g.v - 0.5, n = nubes(x, y, 24, 24, 3), t = dado(g.i, g.j, 4), q = 1 - 4 * (u * u + v * v) * 0.5; return { c: por(mezcla(hex(0x9c8658), hex(0xc4ae7c), t * 0.6 + n * 0.4), 0.55 + 0.45 * suave(0, 0.05, g.d)), h: q * 0.09 + n * 0.01, r: 1 }; }],
};

/** Pinta una: dos planos de L × L, el color (con la luz del relieve puesta) y los datos (aspereza, bando, luz). */
export function pinta([tam, f], S = 2) {
  T = tam; const R = L * S, C = new Float32Array(R * R * 3), D = new Float32Array(R * R * 3), H = new Float32Array(R * R), paso = tam / R;
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const z = f((i + 0.5) * paso, tam - (j + 0.5) * paso), o = j * R + i; C[o * 3] = z.c[0]; C[o * 3 + 1] = z.c[1]; C[o * 3 + 2] = z.c[2]; H[o] = z.h ?? 0; D[o * 3] = z.r ?? 0.9; D[o * 3 + 1] = z.b ?? 0; D[o * 3 + 2] = z.e ?? 0; }
  // hondo: lo que queda por debajo de su alrededor recibe menos luz. Se promedia en dos pasadas, dando la vuelta por los bordes
  const w = max(2, Math.round(0.09 / paso / (tam === 1 ? 6 : 1))), B = new Float32Array(R * R), A = new Float32Array(R * R); for (const [a, b, dx] of [[H, A, 1], [A, B, 0]]) for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { let s = 0; for (let k = -w; k <= w; k++) s += dx ? a[j * R + mod(i + k, R)] : a[mod(j + k, R) * R + i]; b[j * R + i] = s / (2 * w + 1); }
  const c = new Float32Array(L * L * 3), d = new Float32Array(L * L * 3), q = 1 / (S * S), g = (tam === 1 ? 1 : 1) / (2 * paso);
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
    const o = j * R + i, hx = (H[j * R + mod(i + 1, R)] - H[j * R + mod(i - 1, R)]) * g, hy = (H[mod(j - 1, R) * R + i] - H[mod(j + 1, R) * R + i]) * g, l = 1 / sqrt(1 + hx * hx + hy * hy), luz = (-hx * -0.45 - hy * 0.6 + 1) * l, k = tope(0.35 + luz * 0.65, 0.4, 1.45) * tope(1 + (H[o] - B[o]) * 9, 0.55, 1.12), t = floor(j / S) * L + floor(i / S);
    for (let e = 0; e < 3; e++) { c[t * 3 + e] += tope(C[o * 3 + e] * k) * q; d[t * 3 + e] += D[o * 3 + e] * q; }
  }
  return { c, d };
}
