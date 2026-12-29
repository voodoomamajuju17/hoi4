/**
 * Con qué se pintan los edificios: las ayudas, las pinturas comunes a todas (COMUN) y `pinta`, que las dibuja. Las de cada facción están con sus planos, en su archivo (PINTURAS).
 * Cada pintura es una cuenta sobre un pedacito de pared o de techo que se repite, en metros, con x a la derecha e y para arriba.
 * Devuelve color (0 a 1, como en pantalla), relieve `h` (metros), aspereza `r`, dónde va el color del bando `b` y cuánta luz larga `e`.
 * El relieve no viaja: se convierte en luz y sombra dentro del color. Así alcanza con dos imágenes chicas por bando y desde arriba no se nota.
 */
export const L = 256;                                    // puntos por lado de cada pintura
const { floor, abs, min, max, sin, cos, hypot, sqrt, PI } = Math;
export const mod = (a, n) => ((a % n) + n) % n, tope = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const suave = (a, b, x) => { const t = tope((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mezcla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const por = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/** Número al azar de una celda, siempre el mismo. */
export const dado = (i, j, s = 0) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Ruido que se repite cada `n` celdas; x e y en celdas. */
export const ruido = (x, y, nx, ny, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), d = (p, q) => dado(mod(i + p, nx), mod(j + q, ny), s); return (d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v; };
/** Manchas: tres capas de ruido. `fx`, `fy`: celdas a lo ancho y a lo alto de la pintura (enteros, para que empalme). */
let T = 3;
export const nubes = (x, y, fx, fy = fx, s = 0, capas = 3) => { let a = 0, p = 0.55, t = 0; for (let k = 0; k < capas; k++) { a += ruido((x / T) * fx, (y / T) * fy, fx, fy, s + k * 17) * p; t += p; p *= 0.5; fx *= 2; fy *= 2; } return a / t; };
/** Grilla de `px` por `py` metros; `traba`: las hiladas van corridas media pieza. Da la celda, lo que falta al borde y el lugar adentro (0 a 1). */
export const grilla = (x, y, px, py, traba = 0) => { const j = floor(y / py), X = x + (j & 1 ? traba * px : 0), i = floor(X / px), u = X / px - i, v = y / py - j, nx = Math.round(T / px), ny = Math.round(T / py); return { i: mod(i, nx), j: mod(j, ny), u, v, d: min(min(u, 1 - u) * px, min(v, 1 - v) * py) }; };
export const linea = (d, w) => 1 - suave(w * 0.5, w * 1.5, abs(d));                       // 1 sobre la raya
/** Chorreado de agua y polvo: rayas verticales que nacen arriba. */
export const chorrea = (x, y, s, f = 24) => suave(0.55, 0.95, nubes(x, y, f, 2, s, 2));
/** Pintura saltada en los cantos. */
export const saltada = (d, x, y, s, w = 0.05) => suave(0.45, 0.75, nubes(x, y, 16, 16, s)) * (1 - suave(0, w, d));

/** Rayas de aviso a 45 grados. */
export const aviso = (x, y, w = 0.5) => suave(0.46, 0.54, abs(mod((x + y) / w, 1) - 0.5) * 2);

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
  // lisa y con el color de quien sea: tapas, banderas de obra, escombros y grúa. Va última
  bando: [3, (x, y) => { const g = grilla(x, y, 1.5, 3), n = nubes(x, y, 7, 7, 2), c = 0.76 + n * 0.24 - chorrea(x, y, 5) * 0.15 - linea(g.d, 0.02) * 0.4; return { c: [c, c, c], h: suave(0, 0.04, g.d) * 0.04, r: 0.5, b: 1 }; }],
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
