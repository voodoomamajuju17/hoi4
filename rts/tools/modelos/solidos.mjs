/**
 * Para armar piezas a mano: cajas, tornos, caños, prismas y mallas traídas, todo en una sola malla con un material por triángulo.
 * No hay coordenadas de textura: la pintura es una función del lugar (ver tools/edificios/pinturas.mjs) y se hornea después.
 */
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norma = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** Transformaciones como [x, y, z, origen], cada una un vector. */
const IGUAL = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]];
const lleva = (M, p) => [0, 1, 2].map((k) => M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2] + M[3][k]);
const compone = (A, B) => { const v = (q) => [0, 1, 2].map((k) => A[0][k] * q[0] + A[1][k] * q[1] + A[2][k] * q[2]); return [v(B[0]), v(B[1]), v(B[2]), lleva(A, B[3])]; };
/** Corrimiento, giros en radianes (primero z, después x, después y) y tamaño. */
export const lugar = (x = 0, y = 0, z = 0, { gy = 0, gx = 0, gz = 0, e = 1 } = {}) => {
  const [ex, ey, ez] = Array.isArray(e) ? e : [e, e, e], c = Math.cos, s = Math.sin, Y = [[c(gy), 0, -s(gy)], [0, 1, 0], [s(gy), 0, c(gy)], [0, 0, 0]], X = [[1, 0, 0], [0, c(gx), s(gx)], [0, -s(gx), c(gx)], [0, 0, 0]], Z = [[c(gz), s(gz), 0], [-s(gz), c(gz), 0], [0, 0, 1], [0, 0, 0]];
  const G = compone(compone(Y, X), Z); return [G[0].map((v) => v * ex), G[1].map((v) => v * ey), G[2].map((v) => v * ez), [x, y, z]];
};

export class Pieza {
  constructor() { this.P = []; this.I = []; this.H = []; this.mat = []; this.pide = []; this.N = []; this.U = []; this.M = IGUAL; this.hueso = 0; this.m = 0; }
  get tris() { return this.I.length / 3; }
  /** Todo lo que se haga adentro de `f` queda corrido, girado y agrandado. */
  en(L, f) { const a = this.M; this.M = compone(a, L); f(this); this.M = a; return this; }
  /** Material y hueso de lo que sigue. */
  de(m, h = this.hueso) { this.m = m; this.hueso = h; return this; }
  v(p, u = [0, 0]) { this.P.push(...lleva(this.M, p)); this.H.push(this.hueso); this.U.push(...u); this.N.push(0, 0, 0); return this.H.length - 1; }
  /** Triángulo; mira para donde gira en contra del reloj. `suave`: grados de quiebre hasta los que comparte luz con el vecino. */
  t(a, b, c, suave = 30) { const M = this.M, d = cruz(M[0], M[1]), der = d[0] * M[2][0] + d[1] * M[2][1] + d[2] * M[2][2] >= 0; this.I.push(a, ...(der ? [b, c] : [c, b])); this.mat.push(this.m); this.pide.push(suave); }
  q(a, b, c, d, s) { this.t(a, b, c, s); this.t(a, c, d, s); }

  /** Caja por sus dos esquinas. `bisel`: chanfle de las aristas de arriba; `sin`: caras que no van ('x-', 'y+'...). */
  caja(x0, y0, z0, x1, y1, z1, { bisel = 0, sin = 'y-' } = {}) {
    if (bisel) return this.tronco([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [[y0, 0], [y1 - bisel, 0], [y1, bisel]], { sin });
    for (const [n, u, w] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [0, 1]) {
      if (sin.includes('xyz'[n] + (s ? '+' : '-'))) continue; const lo = [x0, y0, z0], hi = [x1, y1, z1], q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const p = []; p[n] = s ? hi[n] : lo[n]; p[u] = i ? hi[u] : lo[u]; p[w] = j ? hi[w] : lo[w]; return this.v(p); });
      if (s) this.q(q[0], q[1], q[2], q[3], 0); else this.q(q[0], q[3], q[2], q[1], 0);
    }
    return this;
  }
  /** Una planta (puntos [x, z], en cualquier sentido) que sube por pisos: [[alto, cuánto se mete], ...]. */
  tronco(planta, pisos, { sin = 'y-', suave = 0 } = {}) {
    let A = 0; planta.forEach((p, i) => { const q = planta[(i + 1) % planta.length]; A += p[0] * q[1] - q[0] * p[1]; }); const L = A > 0 ? [...planta].reverse() : planta, n = L.length;      // visto desde arriba, en contra del reloj con z hacia abajo
    const mete = (d) => L.map((p, i) => { if (!d) return p; const a = L[(i + n - 1) % n], b = L[(i + 1) % n], u = norma([p[0] - a[0], 0, p[1] - a[1]]), v = norma([b[0] - p[0], 0, b[1] - p[1]]), nu = [u[2], -u[0]], nv = [v[2], -v[0]], k = 1 + nu[0] * nv[0] + nu[1] * nv[1]; return [p[0] + ((nu[0] + nv[0]) / k) * d, p[1] + ((nu[1] + nv[1]) / k) * d]; });
    const aros = pisos.map(([y, d]) => mete(d).map(([x, z]) => [x, y, z]));
    // cada piso con sus propios vértices: así el quiebre queda marcado
    for (let k = 0; k + 1 < aros.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [aros[k][i], aros[k][j], aros[k + 1][j], aros[k + 1][i]].map((p) => this.v(p)); this.q(q[0], q[1], q[2], q[3], suave); }
    if (!sin.includes('y+')) this.tapa(aros.at(-1)); if (!sin.includes('y-')) this.tapa([...aros[0]].reverse()); return this;
  }
  /** Polígono plano (convexo o con entrantes suaves), en abanico por orejas. */
  tapa(puntos) {
    const id = puntos.map((p) => this.v(p)), L = puntos.map((_, i) => i); let n = [0, 0, 0]; puntos.forEach((p, i) => { const q = puntos[(i + 1) % puntos.length]; n = n.map((v, k) => v + cruz(p, q)[k]); }); n = norma(n);
    const lado = (a, b, c) => { const k = cruz(res(puntos[b], puntos[a]), res(puntos[c], puntos[a])); return k[0] * n[0] + k[1] * n[1] + k[2] * n[2]; };
    let tope = 400; while (L.length > 3 && tope--) { let hecho = false; for (let i = 0; i < L.length; i++) { const a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length]; if (lado(a, b, c) <= 1e-9 || L.some((q) => q !== a && q !== b && q !== c && lado(a, b, q) >= 0 && lado(b, c, q) >= 0 && lado(c, a, q) >= 0)) continue; this.t(id[a], id[b], id[c], 0); L.splice(i, 1); hecho = true; break; } if (!hecho) break; }
    if (L.length === 3) this.t(id[L[0]], id[L[1]], id[L[2]], 0); return this;
  }
  /** Perfil [radio, alto] que gira alrededor de y. `n`: lados; `arco`: cuánto da la vuelta; `suave`: grados. */
  torno(perfil, n = 16, { arco = Math.PI * 2, desde = 0, suave = 50 } = {}) {
    const entero = arco > Math.PI * 1.999, m = entero ? n : n + 1, A = perfil.map(([r, y]) => r < 1e-5 ? [this.v([0, y, 0])] : Array.from({ length: m }, (_, i) => { const a = desde + (i / n) * arco; return this.v([Math.cos(a) * r, y, Math.sin(a) * r]); }));
    for (let k = 0; k + 1 < A.length; k++) for (let i = 0; i < n; i++) { const j = entero ? (i + 1) % n : i + 1, a = A[k], b = A[k + 1]; if (a.length === 1 && b.length === 1) continue; if (a.length === 1) this.t(a[0], b[i], b[j], suave); else if (b.length === 1) this.t(a[i], b[0], a[j], suave); else this.q(a[i], b[i], b[j], a[j], suave); }
    return this;
  }
  cilindro(r, y0, y1, n = 12, { r1 = r, abajo = false, arriba = true, suave = 50 } = {}) { return this.torno([...(abajo ? [[0, y0]] : []), [r, y0], [r1, y1], ...(arriba ? [[0, y1]] : [])], n, { suave }); }
  /** Media esfera (o lo que pida `hasta`, de 0 a 1), achatada con `alto`. */
  cupula(r, n = 16, pisos = 5, { alto = r, hasta = 1, suave = 50 } = {}) { return this.torno(Array.from({ length: pisos + 1 }, (_, i) => { const a = (i / pisos) * hasta * Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * alto]; }).map(([a, b]) => [a < 1e-4 ? 0 : a, b]), n, { suave }); }
  /** Caño entre dos puntos. */
  barra(a, b, r = 0.05, n = 5, { r1 = r, puntas = true } = {}) {
    const d = res(b, a), l = Math.hypot(...d), y = d.map((v) => v / l), x = norma(cruz(Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y)), z = cruz(x, y);
    return this.en([x, y, z, a], (o) => o.torno([...(puntas ? [[0, 0]] : []), [r, 0], [r1, l], ...(puntas ? [[0, l]] : [])], n));
  }
  /** Perfil [x, y] estirado en z de z0 a z1 (techos, galpones). Abierto, mira para arriba si va de izquierda a derecha. `cerrado`: une el último con el primero. */
  perfil(L, z0, z1, { tapas = true, cerrado = false, suave = 30, ambas = false } = {}) {
    if (cerrado || tapas) { let A = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) L = [...L].reverse(); }
    const n = L.length, a = L.map(([x, y]) => this.v([x, y, z0])), b = L.map(([x, y]) => this.v([x, y, z1]));
    for (let i = 0; i < (cerrado ? n : n - 1); i++) { const j = (i + 1) % n; this.q(a[i], b[i], b[j], a[j], suave); if (ambas) this.q(a[i], a[j], b[j], b[i], suave); }
    if (tapas) { this.tapa(L.map(([x, y]) => [x, y, z1]).reverse()); this.tapa(L.map(([x, y]) => [x, y, z0])); } return this;
  }
  /** Suma una malla de afuera: { P, N, U, I } y, si trae, H. `mat` es la textura que le toca; `sirve(tri)` elige qué partes. */
  malla(G, mat, { hueso = null, sirve = null } = {}) {
    const re = new Map(), pon = (i) => { let j = re.get(i); if (j === undefined) { const M = this.M, d = [G.N[i * 3], G.N[i * 3 + 1], G.N[i * 3 + 2]], n = norma([0, 1, 2].map((k) => (M[0][k] * d[0]) / (M[0][0] ** 2 + M[0][1] ** 2 + M[0][2] ** 2) + (M[1][k] * d[1]) / (M[1][0] ** 2 + M[1][1] ** 2 + M[1][2] ** 2) + (M[2][k] * d[2]) / (M[2][0] ** 2 + M[2][1] ** 2 + M[2][2] ** 2))); j = this.v([G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]], [G.U[i * 2], G.U[i * 2 + 1]]); this.N.splice(j * 3, 3, ...n); if (hueso) this.H[j] = hueso(G.H ? G.H[i * 2] : 0); re.set(i, j); } return j; };
    const a = this.m; this.m = mat; for (let t = 0; t < G.I.length / 3; t++) if (!sirve || sirve(t)) this.t(pon(G.I[t * 3]), pon(G.I[t * 3 + 1]), pon(G.I[t * 3 + 2]), -1); this.m = a; return this;
  }
  /** Cierra: calcula las normales que faltan y devuelve arreglos como los de leer.mjs, con `mat` por triángulo. */
  cierra() {
    const T = this.tris, P = [], N = [], U = [], H = [], I = [], cara = [], junto = new Map(), k3 = (i) => Math.round(this.P[i * 3] * 500) + ',' + Math.round(this.P[i * 3 + 1] * 500) + ',' + Math.round(this.P[i * 3 + 2] * 500) + ',' + this.H[i];
    for (let t = 0; t < T; t++) { const [a, b, c] = this.I.slice(t * 3, t * 3 + 3).map((i) => this.P.slice(i * 3, i * 3 + 3)), f = cruz(res(b, a), res(c, a)), l = Math.hypot(...f) || 1e-12; cara.push([f, f.map((v) => v / l)]); if (this.pide[t] >= 0) for (let e = 0; e < 3; e++) { const k = k3(this.I[t * 3 + e]); if (!junto.has(k)) junto.set(k, []); junto.get(k).push(t); } }
    const ya = new Map(); for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
      const i = this.I[t * 3 + e]; let n; if (this.pide[t] < 0) n = this.N.slice(i * 3, i * 3 + 3); else { const c = Math.cos((this.pide[t] * Math.PI) / 180) - 1e-6; n = [0, 0, 0]; for (const o of junto.get(k3(i))) { const g = cara[o]; if (o === t || (this.pide[t] > 0 && this.pide[o] > 0 && g[1][0] * cara[t][1][0] + g[1][1] * cara[t][1][1] + g[1][2] * cara[t][1][2] >= c)) for (let k = 0; k < 3; k++) n[k] += g[0][k]; } n = norma(n); }
      const k = i + ',' + n.map((v) => Math.round(v * 200)).join(); let j = ya.get(k); if (j === undefined) { j = P.length / 3; ya.set(k, j); P.push(...this.P.slice(i * 3, i * 3 + 3)); N.push(...n); U.push(this.U[i * 2], this.U[i * 2 + 1]); H.push(this.H[i], this.H[i]); } I.push(j);
    }
    return { P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), H: Uint8Array.from(H), W: new Float32Array(P.length / 3), I: Uint32Array.from(I), mat: Uint8Array.from(this.mat) };
  }
}
