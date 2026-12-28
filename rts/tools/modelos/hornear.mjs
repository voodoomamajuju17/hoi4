/** Pasa la pintura, el relieve y la sombra de los rincones del modelo original a la hoja del modelo liviano, tirando rayos. */

/** Árbol de cajas sobre triángulos. */
export class Arbol {
  constructor(P, I) {
    const T = I.length / 3, c = new Float32Array(T * 3), lo = new Float32Array(T * 3), hi = new Float32Array(T * 3); this.P = P; this.I = I;
    for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const a = P[I[t * 3] * 3 + k], b = P[I[t * 3 + 1] * 3 + k], d = P[I[t * 3 + 2] * 3 + k]; lo[t * 3 + k] = Math.min(a, b, d); hi[t * 3 + k] = Math.max(a, b, d); c[t * 3 + k] = (lo[t * 3 + k] + hi[t * 3 + k]) / 2; }
    const o = (this.o = Uint32Array.from({ length: T }, (_, i) => i)); this.C = new Float32Array(T * 4 * 6 + 12); this.N = new Int32Array(T * 4 * 2 + 4); let n = 1;      // N: [hijo o primero, cuántos]
    const arma = (q, a, b) => {
      const L = [1e9, 1e9, 1e9], H = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
      for (let i = a; i < b; i++) { const t = o[i] * 3; for (let k = 0; k < 3; k++) { L[k] = Math.min(L[k], lo[t + k]); H[k] = Math.max(H[k], hi[t + k]); cl[k] = Math.min(cl[k], c[t + k]); ch[k] = Math.max(ch[k], c[t + k]); } }
      this.C.set([...L, ...H], q * 6); if (b - a <= 4) { this.N[q * 2] = a; this.N[q * 2 + 1] = b - a; return; }
      const e = [0, 1, 2].reduce((m, k) => (ch[k] - cl[k] > ch[m] - cl[m] ? k : m), 0), s = o.subarray(a, b).sort((x, y) => c[x * 3 + e] - c[y * 3 + e]), m = a + (s.length >> 1), h = n; n += 2; this.N[q * 2] = h; this.N[q * 2 + 1] = 0; arma(h, a, m); arma(h + 1, m, b);
    };
    arma(0, 0, T); this.pila = new Int32Array(96); this.t = 0; this.u = 0; this.v = 0;
  }
  /** Primer choque desde (ox..) hacia (dx..) hasta `max`. `vale(tri, atras)`: filtro. Devuelve el triángulo o -1; deja t, u, v. */
  rayo(ox, oy, oz, dx, dy, dz, max, vale, cualquiera = false) {
    const { P, I, C, N, o, pila } = this, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let n = 0, va = -1; pila[n++] = 0;
    while (n) {
      const q = pila[--n], c = q * 6; let a = (C[c] - ox) * ix, b = (C[c + 3] - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b);
      a = (C[c + 1] - oy) * iy; b = (C[c + 4] - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (C[c + 2] - oz) * iz; b = (C[c + 5] - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      if (!(t1 >= Math.max(0, t0)) || t0 > max) continue; const k = N[q * 2 + 1]; if (!k) { pila[n++] = N[q * 2]; pila[n++] = N[q * 2] + 1; continue; }
      for (let i = N[q * 2]; i < N[q * 2] + k; i++) {
        const t = o[i], A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, D = I[t * 3 + 2] * 3, ex = P[B] - P[A], ey = P[B + 1] - P[A + 1], ez = P[B + 2] - P[A + 2], fx = P[D] - P[A], fy = P[D + 1] - P[A + 1], fz = P[D + 2] - P[A + 2];
        const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-14) continue;
        const f = 1 / det, sx = ox - P[A], sy = oy - P[A + 1], sz = oz - P[A + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < -1e-5 || u > 1.00001) continue;
        const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * f; if (v < -1e-5 || u + v > 1.00001) continue;
        const d = (fx * qx + fy * qy + fz * qz) * f; if (d < 0 || d >= max || (vale && !vale(t, det < 0))) continue;
        va = t; max = d; this.t = d; this.u = u; this.v = v; if (cualquiera) return t;
      }
    }
    return va;
  }
}

/** Lee la textura de a cuatro puntos, con repetición. */
const lee = (I, L, u, v, s) => {
  const x = u * L - 0.5, y = v * L - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = (p) => ((p % L) + L) % L, i0 = q(i), i1 = q(i + 1), j0 = q(j) * L, j1 = q(j + 1) * L;
  for (let k = 0; k < 3; k++) s[k] = (I[(j0 + i0) * 3 + k] * (1 - a) + I[(j0 + i1) * 3 + k] * a) * (1 - b) + (I[(j1 + i0) * 3 + k] * (1 - a) + I[(j1 + i1) * 3 + k] * a) * b;
};
const RAYOS = Array.from({ length: 18 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 18), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });

/**
 * Hornea una malla liviana (B: P, N, U en puntos de la hoja, I, H) desde la original (O: P, N, U, H, I) en `hoja` (lado L, con `S` muestras por lado de punto).
 * T: { c, n, m, lc, ln, lm } texturas originales en flotante. alcance: cuánto se despega el rayo; rincon: hasta dónde busca lo que tapa.
 * grupo(hueso): qué piezas se pueden pintar entre sí. marca(p, n, hueso): dónde va el color del bando.
 * O.mat (por triángulo) y `mats`: de dónde sale la pintura si no es de T. Una función (p, n) => { c: color lineal, r: aspereza, e: luz, b: color del bando } o
 * otro juego de texturas, con `retoca(p, n, color, hueso)` si hay que cambiarle el color; retoca puede devolver también el lugar del bando.
 */
export function hornear(hoja, B, O, ar, T, { alcance, rincon, grupo, marca, fuerzaRincon = 1, mats = [] }) {
  const { L, S } = hoja, R = L * S, gO = Uint8Array.from({ length: O.I.length / 3 }, (_, t) => grupo(O.H[O.I[t * 3] * 2])), a3 = [0, 0, 0], n3 = [0, 0, 0], m3 = [0, 0, 0], tri = B.I.length / 3; let fallas = 0, total = 0;
  // marco de relieve de cada triángulo original
  const marco = (P, U, i, j, k, f = 1) => {
    const e1 = [0, 1, 2].map((q) => P[j * 3 + q] - P[i * 3 + q]), e2 = [0, 1, 2].map((q) => P[k * 3 + q] - P[i * 3 + q]), u1 = (U[j * 2] - U[i * 2]) * f, v1 = (U[j * 2 + 1] - U[i * 2 + 1]) * f, u2 = (U[k * 2] - U[i * 2]) * f, v2 = (U[k * 2 + 1] - U[i * 2 + 1]) * f, d = u1 * v2 - u2 * v1; if (Math.abs(d) < 1e-14) return null;
    // gradientes de u y de v sobre la superficie: lo mismo que calcula el sombreador con derivadas
    const g11 = e1[0] ** 2 + e1[1] ** 2 + e1[2] ** 2, g12 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], g22 = e2[0] ** 2 + e2[1] ** 2 + e2[2] ** 2, D = g11 * g22 - g12 * g12; if (D < 1e-18) return null;
    const gr = (a, b) => { const x = (g22 * a - g12 * b) / D, y = (g11 * b - g12 * a) / D; return [0, 1, 2].map((q) => e1[q] * x + e2[q] * y); }, t = gr(u1, u2), b = gr(v1, v2), l = 1 / Math.sqrt(Math.max(t[0] ** 2 + t[1] ** 2 + t[2] ** 2, b[0] ** 2 + b[1] ** 2 + b[2] ** 2)); return [t.map((x) => x * l), b.map((x) => x * l)];
  };
  const cache = new Map(), marcoO = (t) => { let m = cache.get(t); if (m === undefined) cache.set(t, (m = marco(O.P, O.U, O.I[t * 3], O.I[t * 3 + 1], O.I[t * 3 + 2]))); return m; };
  for (let t = 0; t < tri; t++) {
    const [i, j, k] = B.I.subarray(t * 3, t * 3 + 3), X = [i, j, k].map((v) => B.U[v * 2] * S), Y = [i, j, k].map((v) => B.U[v * 2 + 1] * S), ar2 = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(ar2) < 1e-9) continue;
    const F = marco(B.P, B.U, i, j, k), g = grupo(B.H[i * 2]), borde = (1.3 * S) / Math.max(1, Math.sqrt(Math.abs(ar2)));      // un poco más allá del borde, para que no se cuele el fondo
    for (let y = Math.max(0, Math.floor(Math.min(...Y) - S)); y <= Math.min(R - 1, Math.ceil(Math.max(...Y) + S)); y++) for (let x = Math.max(0, Math.floor(Math.min(...X) - S)); x <= Math.min(R - 1, Math.ceil(Math.max(...X) + S)); x++) {
      let b = ((X[2] - x - 0.5) * (Y[0] - y - 0.5) - (X[0] - x - 0.5) * (Y[2] - y - 0.5)) / ar2, c = ((X[0] - x - 0.5) * (Y[1] - y - 0.5) - (X[1] - x - 0.5) * (Y[0] - y - 0.5)) / ar2, a = 1 - b - c; const fu = Math.min(a, b, c); if (fu < -borde) continue;
      const o = y * R + x, pr = fu >= 0 ? 2 : 1; if (hoja.va[o] > pr || (hoja.va[o] === 1 && pr === 1 && hoja.fu[o] >= fu)) continue;
      if (fu < 0) { a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c); const s = a + b + c; a /= s; b /= s; c /= s; }
      const p = [0, 1, 2].map((q) => B.P[i * 3 + q] * a + B.P[j * 3 + q] * b + B.P[k * 3 + q] * c); let n = [0, 1, 2].map((q) => B.N[i * 3 + q] * a + B.N[j * 3 + q] * b + B.N[k * 3 + q] * c); const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); total++;
      const tira = (h, vale) => { const r = ar.rayo(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h, -n[0], -n[1], -n[2], h * 2.2, vale); return r; };
      let d = tira(alcance, (q, atras) => !atras && gO[q] === g); if (d < 0) d = tira(alcance * 2.5, (q, atras) => !atras && gO[q] === g); if (d < 0) { fallas++; d = tira(alcance * 3, (q) => gO[q] === g); if (d < 0) d = tira(alcance * 3, null); if (d < 0) continue; }
      const [A, D, E] = [O.I[d * 3], O.I[d * 3 + 1], O.I[d * 3 + 2]], u = ar.u, v = ar.v, w = 1 - u - v, tu = O.U[A * 2] * w + O.U[D * 2] * u + O.U[E * 2] * v, tv = O.U[A * 2 + 1] * w + O.U[D * 2 + 1] * u + O.U[E * 2 + 1] * v, mt = mats[O.mat ? O.mat[d] : 0] ?? T, po = [0, 1, 2].map((q) => O.P[A * 3 + q] * w + O.P[D * 3 + q] * u + O.P[E * 3 + q] * v);
      let m = [0, 1, 2].map((q) => O.N[A * 3 + q] * w + O.N[D * 3 + q] * u + O.N[E * 3 + q] * v), suya = 0; const liso = typeof mt === 'function', M = liso || !mt.n ? null : marcoO(d);
      if (liso) { const l0 = Math.hypot(...m) || 1, z = mt(po, m.map((q) => q / l0)); for (let q = 0; q < 3; q++) a3[q] = z.c[q]; m3[0] = z.e ?? 0; m3[1] = z.r ?? 0.9; m3[2] = 0; suya = z.b ?? 0; }
      else { lee(mt.c, mt.lc, tu, tv, a3); if (mt.m) lee(mt.m, mt.lm, tu, tv, m3); else m3.splice(0, 3, 0, 0.9, 0); if (mt.n) lee(mt.n, mt.ln, tu, tv, n3); if (mt.retoca) { const z = mt.retoca(po, m, a3, O.H[A * 2], m3); if (z) { for (let q = 0; q < 3; q++) a3[q] = z.c[q]; suya = z.b ?? 0; } } }
      if (M) m = m.map((z, q) => z * (n3[2] * 2 - 1) + M[0][q] * (n3[0] * 2 - 1) - M[1][q] * (n3[1] * 2 - 1)); const lm = Math.hypot(...m) || 1; m = m.map((z) => z / lm);
      hoja.va[o] = pr; hoja.fu[o] = fu; for (let q = 0; q < 3; q++) hoja.c[o * 3 + q] = a3[q]; hoja.m[o * 3] = m3[0]; hoja.m[o * 3 + 1] = m3[1]; hoja.m[o * 3 + 2] = m3[2];
      // relieve en el marco del triángulo nuevo
      if (F) { const [tt, bb] = F, e = [m[0] - 0, m[1], m[2]], cn = e[0] * n[0] + e[1] * n[1] + e[2] * n[2], r = [e[0] - n[0] * cn, e[1] - n[1] * cn, e[2] - n[2] * cn], g11 = tt[0] ** 2 + tt[1] ** 2 + tt[2] ** 2, g12 = tt[0] * bb[0] + tt[1] * bb[1] + tt[2] * bb[2], g22 = bb[0] ** 2 + bb[1] ** 2 + bb[2] ** 2, q1 = r[0] * tt[0] + r[1] * tt[1] + r[2] * tt[2], q2 = r[0] * bb[0] + r[1] * bb[1] + r[2] * bb[2], De = g11 * g22 - g12 * g12 || 1; hoja.n[o * 3] = (g22 * q1 - g12 * q2) / De; hoja.n[o * 3 + 1] = (g11 * q2 - g12 * q1) / De; hoja.n[o * 3 + 2] = Math.max(0.15, cn); }
      // rincones: cuánto cielo ve, y dónde va el color del bando
      if (((x | y) & 1) === 0 || S === 1) {
        const ph = [0, 1, 2].map((q) => O.P[A * 3 + q] * w + O.P[D * 3 + q] * u + O.P[E * 3 + q] * v + m[q] * rincon * 0.012), t1 = Math.abs(m[1]) < 0.9 ? [m[2], 0, -m[0]] : [0, -m[2], m[1]], lt = Math.hypot(...t1), t2 = t1.map((z) => z / lt), t3 = [m[1] * t2[2] - m[2] * t2[1], m[2] * t2[0] - m[0] * t2[2], m[0] * t2[1] - m[1] * t2[0]]; let luz = 0; const gi = ((x * 7 + y * 13) % 16) * 0.393, cg = Math.cos(gi), sg = Math.sin(gi);
        for (const [rx0, ry0, rz] of RAYOS) { const rx = rx0 * cg - ry0 * sg, ry = rx0 * sg + ry0 * cg, dx = t2[0] * rx + t3[0] * ry + m[0] * rz, dy = t2[1] * rx + t3[1] * ry + m[1] * rz, dz = t2[2] * rx + t3[2] * ry + m[2] * rz; if (ar.rayo(ph[0], ph[1], ph[2], dx, dy, dz, rincon, null) < 0) luz++; else luz += Math.min(1, (ar.t / rincon) ** 2 * 0.8); }
        hoja.a[o] = 1 - (1 - luz / RAYOS.length) * fuerzaRincon; hoja.b[o] = Math.max(suya, marca ? marca(p, m, B.H[i * 2]) : 0); hoja.hay[o] = 1;
      }
    }
  }
  return total ? fallas / total : 0;
}

export const nuevaHoja = (L, S = 2) => { const n = (L * S) ** 2; return { L, S, va: new Uint8Array(n), fu: new Float32Array(n).fill(-9), hay: new Uint8Array(n), c: new Float32Array(n * 3), n: new Float32Array(n * 3), m: new Float32Array(n * 3), a: new Float32Array(n), b: new Float32Array(n) }; };

/** Junta las muestras de cada punto y estira los bordes hacia lo vacío. Devuelve planos L × L. */
export function cerrarHoja(H) {
  const { L, S } = H, R = L * S, C = 11, D = new Float32Array(L * L * C), va = new Uint8Array(L * L);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const o = (y * L + x) * C; let w = 0, wa = 0; const hayDentro = (() => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (H.va[(y * S + j) * R + x * S + i] === 2) return true; return false; })();
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const q = (y * S + j) * R + x * S + i; if (!H.va[q] || (hayDentro && H.va[q] < 2)) continue; w++;
      for (let k = 0; k < 3; k++) { D[o + k] += H.c[q * 3 + k]; D[o + 3 + k] += H.n[q * 3 + k]; D[o + 6 + k] += H.m[q * 3 + k]; }
      if (H.hay[q]) { wa++; D[o + 9] += H.a[q]; D[o + 10] += H.b[q]; }
    }
    if (!w) continue; for (let k = 0; k < 9; k++) D[o + k] /= w; if (wa) { D[o + 9] /= wa; D[o + 10] /= wa; } else D[o + 9] = -1; va[y * L + x] = 1;
  }
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const o = (y * L + x) * C; if (D[o + 9] >= 0) continue; let w = 0, a = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= L || Y >= L || !va[Y * L + X]) continue; const v = D[(Y * L + X) * C + 9]; if (v >= 0) { a += v; w++; } } D[o + 9] = w ? a / w : 0.8; }
  let frente = va; for (let v = 0; v < 6; v++) {
    const nuevo = frente.slice(); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { if (frente[y * L + x]) continue; let w = 0; const o = (y * L + x) * C; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= L || Y >= L || !frente[Y * L + X]) continue; w++; for (let k = 0; k < C; k++) D[o + k] += D[(Y * L + X) * C + k]; } if (w) { for (let k = 0; k < C; k++) D[o + k] /= w; nuevo[y * L + x] = 1; } } frente = nuevo;
  }
  // lo que quedó vacío, del color medio: los niveles chicos de la textura lo mezclan
  const med = new Float64Array(C); let n = 0; for (let i = 0; i < L * L; i++) if (va[i]) { n++; for (let k = 0; k < C; k++) med[k] += D[i * C + k]; } for (let i = 0; i < L * L; i++) if (!frente[i]) for (let k = 0; k < C; k++) D[i * C + k] = med[k] / n;
  return { D, C, L, lleno: n / (L * L) };
}
