/** Reducción de mallas con meshoptimizer, para mirarlas desde arriba: primero saca lo que nunca se ve y después junta triángulos cuidando la forma. */
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import { qGira } from './leer.mjs';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;

/** Vértices repetidos fuera. `fino`: a cuánto se redondea la posición (m). */
export function soldar(G, fino = 2e-4) {
  const m = new Map(), re = new Uint32Array(G.P.length / 3), v = [];
  for (let i = 0; i < re.length; i++) {
    const k = [Math.round(G.P[i * 3] / fino), Math.round(G.P[i * 3 + 1] / fino), Math.round(G.P[i * 3 + 2] / fino), Math.round(G.U[i * 2] * 4096), Math.round(G.U[i * 2 + 1] * 4096), Math.round(G.N[i * 3] * 6), Math.round(G.N[i * 3 + 1] * 6), Math.round(G.N[i * 3 + 2] * 6), G.H[i * 2], G.H[i * 2 + 1]].join();
    let j = m.get(k); if (j === undefined) { j = v.length; m.set(k, j); v.push(i); } re[i] = j;
  }
  return compacta(G, v, Uint32Array.from(G.I, (i) => re[i]));
}
/** Arma una malla con los vértices `v` de otra. */
function compacta(G, v, I) {
  const n = v.length, r = { P: new Float32Array(n * 3), N: new Float32Array(n * 3), U: new Float32Array(n * 2), H: new Uint8Array(n * 2), W: new Float32Array(n), I: [] };
  v.forEach((a, b) => { for (let k = 0; k < 3; k++) { r.P[b * 3 + k] = G.P[a * 3 + k]; r.N[b * 3 + k] = G.N[a * 3 + k]; } for (let k = 0; k < 2; k++) { r.U[b * 2 + k] = G.U[a * 2 + k]; r.H[b * 2 + k] = G.H[a * 2 + k]; } r.W[b] = G.W[a]; });
  const L = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i] !== I[i + 2] && I[i + 1] !== I[i + 2]) L.push(I[i], I[i + 1], I[i + 2]);
  r.I = Uint32Array.from(L); return r;
}
export function usar(G, I) { const re = new Map(), v = []; const J = Uint32Array.from(I, (i) => { let j = re.get(i); if (j === undefined) { j = v.length; re.set(i, j); v.push(i); } return j; }); return compacta(G, v, J); }

/** Vértices en una pose: { q, t } por hueso. */
export function posar(G, Z) {
  const n = G.P.length / 3, r = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = [G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]], a = Z[G.H[i * 2]], A = qGira(a.q, p), w = G.W[i];
    if (w > 0) { const b = Z[G.H[i * 2 + 1]], B = qGira(b.q, p); for (let k = 0; k < 3; k++) r[i * 3 + k] = (A[k] + a.t[k]) * (1 - w) + (B[k] + b.t[k]) * w; }
    else for (let k = 0; k < 3; k++) r[i * 3 + k] = A[k] + a.t[k];
  }
  return r;
}

/**
 * Qué triángulos se ven alguna vez desde arriba. Dibuja la malla en cada pose desde un montón de lados con una memoria de profundidad y anota quién quedó adelante.
 * `grupo(tri)`: cada grupo se tapa sólo a sí mismo (la torreta gira: lo que hoy tapa mañana no).
 */
export function visibles(G, poses, grupo = () => 0, { alturas = [22, 45, 68], lados = 10, R = 340, cuenta = null } = {}) {
  const T = G.I.length / 3, si = new Uint8Array(T), Z = new Float32Array(R * R), Q = new Int32Array(R * R), gs = Array.from({ length: T }, (_, t) => grupo(t)), nG = Math.max(...gs) + 1;
  for (const P of poses) {
    let r = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > -1.2) r = Math.max(r, Math.hypot(P[i], P[i + 1] - 0.9, P[i + 2]));      // lo que está guardado bajo tierra no cuenta
    for (let g = 0; g < nG; g++) for (const al of alturas) for (let l = 0; l < lados; l++) {
      const a = ((l + (al % 7) / 7) / lados) * 2 * Math.PI, e = (al * Math.PI) / 180, X = [Math.cos(a), 0, -Math.sin(a)], D = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]], k = R / 2 / r;
      Z.fill(-1e9); Q.fill(-1);
      const S = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1] - 0.9, z = P[i + 2]; S[i] = (x * X[0] + z * X[2]) * k + R / 2; S[i + 1] = (x * Y[0] + y * Y[1] + z * Y[2]) * k + R / 2; S[i + 2] = x * D[0] + y * D[1] + z * D[2]; }
      for (let t = 0; t < T; t++) {
        if (gs[t] !== g) continue;
        const i = G.I[t * 3] * 3, j = G.I[t * 3 + 1] * 3, m = G.I[t * 3 + 2] * 3, ax = S[i], ay = S[i + 1], bx = S[j], by = S[j + 1], cx = S[m], cy = S[m + 1], ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (ar <= 1e-6) continue;                      // de espaldas (y para arriba: antihorario)
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(R - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(R - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ar, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ar, w = 1 - u - v;
          if (u < 0 || v < 0 || w < 0) continue;
          const z = u * S[i + 2] + v * S[j + 2] + w * S[m + 2], o = y * R + x; if (z > Z[o]) { Z[o] = z; Q[o] = t; }
        }
      }
      for (let o = 0; o < Q.length; o++) if (Q[o] >= 0) { si[Q[o]] = 1; if (cuenta) cuenta[Q[o]] += 1 / (k * k); }
    }
  }
  // los triangulitos que no llegaron a un punto se salvan si tocan a uno visible
  const clave = (v) => Math.round(G.P[v * 3] * 2000) + ',' + Math.round(G.P[v * 3 + 1] * 2000) + ',' + Math.round(G.P[v * 3 + 2] * 2000), ve = new Set();
  for (let t = 0; t < T; t++) if (si[t]) for (let c = 0; c < 3; c++) ve.add(clave(G.I[t * 3 + c]));
  const L = [];
  for (let t = 0; t < T; t++) {
    let k = si[t];
    if (!k) { const a = G.I[t * 3], b = G.I[t * 3 + 1], c = G.I[t * 3 + 2], d = (i, j) => Math.hypot(G.P[i * 3] - G.P[j * 3], G.P[i * 3 + 1] - G.P[j * 3 + 1], G.P[i * 3 + 2] - G.P[j * 3 + 2]); k = Math.max(d(a, b), d(b, c), d(a, c)) < 0.05 && ve.has(clave(a)) && ve.has(clave(b)) && ve.has(clave(c)); }
    if (k) L.push(G.I[t * 3], G.I[t * 3 + 1], G.I[t * 3 + 2]);
  }
  return Uint32Array.from(L);
}

/** Une los vértices que están en el mismo lugar y cuelgan del mismo hueso; la textura y la normal se rehacen después. */
export function soldarForma(G, fino = 1e-3) {
  const m = new Map(), re = new Uint32Array(G.P.length / 3), v = [];
  for (let i = 0; i < re.length; i++) { const k = [Math.round(G.P[i * 3] / fino), Math.round(G.P[i * 3 + 1] / fino), Math.round(G.P[i * 3 + 2] / fino), G.H[i * 2], G.H[i * 2 + 1], Math.round(G.W[i] * 6)].join(); let j = m.get(k); if (j === undefined) { j = v.length; m.set(k, j); v.push(i); } re[i] = j; }
  return compacta(G, v, Uint32Array.from(G.I, (i) => re[i]));
}

/**
 * Baja a `meta` triángulos a la vista mirando sólo la forma. Trabaja con las piezas enteras (cerradas se achican bien; con agujeros se deshacen en astillas)
 * y recién al final saca lo que no se ve. `ver(G, cuenta)`: devuelve los triángulos visibles y suma en `cuenta` cuánto ocupa cada uno.
 * `minimo`: qué parte de todo lo que se ve tiene que ocupar una pieza suelta para quedarse. `queda(hueso)`: las que se quedan igual. El caño de la Bestia del Imperio viene en
 * tramos y el del medio, finito, no llegaba: quedaba la boca flotando en el aire.
 */
export function reducir(G, meta, ver, { error = 1, hueso = 0.02, minimo = 0, queda = () => false } = {}) {
  let F = soldarForma(G); const T = F.I.length / 3, c = new Float64Array(T); ver(F, c);
  // piezas sueltas: afuera las que casi no se ven
  const g = Array.from({ length: F.P.length / 3 }, (_, i) => i), raiz = (i) => { while (g[i] !== i) i = g[i] = g[g[i]]; return i; }; for (let i = 0; i < F.I.length; i += 3) { g[raiz(F.I[i])] = raiz(F.I[i + 1]); g[raiz(F.I[i + 1])] = raiz(F.I[i + 2]); }
  const S = new Map(); let todo = 0; for (let t = 0; t < T; t++) { const r = raiz(F.I[t * 3]); S.set(r, (S.get(r) ?? 0) + c[t]); todo += c[t]; }
  F = usar(F, F.I.filter((_, i) => { const v = F.I[i - (i % 3)]; return S.get(raiz(v)) > todo * minimo || queda(F.H[v * 2]); }));
  const m = F.P.length / 3, B = new Float32Array(m * 2); for (let i = 0; i < m; i++) B.set([(F.H[i * 2] * 0.618) % 1, F.W[i]], i * 2);
  let mejor = null, dif = 1e9;
  for (let pide = meta * 1.6, k = 0; k < 8; k++) {
    const [I] = MeshoptSimplifier.simplifyWithAttributes(F.I, F.P, 3, B, 2, [hueso, hueso], null, Math.min(F.I.length, Math.round(pide) * 3), error, ['Prune', 'Permissive']), Q = usar(F, I), V = usar(Q, ver(Q)), t = V.I.length / 3;
    if (Math.abs(t - meta) < dif) { dif = Math.abs(t - meta); mejor = V; } if (dif < meta * 0.03 || pide * 3 >= F.I.length) break; pide *= Math.min(1.5, Math.max(0.6, meta / t));
  }
  return mejor;
}

/** Malla final: `uv` trae las seis coordenadas de cada triángulo. Alrededor de cada punto, las caras que se siguen con menos de `grados` de quiebre comparten normal. */
export function vestir(G, uv, grados = 38) {
  const c = Math.cos((grados * Math.PI) / 180), T = G.I.length / 3, F = new Float32Array(T * 3), D = new Float32Array(T * 3), pos = new Map();
  for (let t = 0; t < T; t++) {
    const [a, b, d] = G.I.subarray(t * 3, t * 3 + 3), p = (i, k) => G.P[i * 3 + k], u = [0, 1, 2].map((k) => p(b, k) - p(a, k)), v = [0, 1, 2].map((k) => p(d, k) - p(a, k));
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f) || 1e-12;
    F.set(f, t * 3); D.set(f.map((x) => x / l), t * 3); [a, b, d].forEach((i, e) => { if (!pos.has(i)) pos.set(i, []); pos.get(i).push(t * 3 + e); });
  }
  const nv = [], nn = [], nu = [], I = new Uint32Array(T * 3);
  for (const [a, E] of pos) {
    const g = E.map((_, i) => i), raiz = (i) => { while (g[i] !== i) i = g[i]; return i; };
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const x = Math.floor(E[i] / 3) * 3, y = Math.floor(E[j] / 3) * 3; if (D[x] * D[y] + D[x + 1] * D[y + 1] + D[x + 2] * D[y + 2] >= c) g[raiz(i)] = raiz(j); }
    const S = new Map(); E.forEach((e, i) => { const r = raiz(i), t = Math.floor(e / 3) * 3; if (!S.has(r)) S.set(r, { n: [0, 0, 0], v: new Map() }); const s = S.get(r); for (let k = 0; k < 3; k++) s.n[k] += F[t + k]; });
    E.forEach((e, i) => { const s = S.get(raiz(i)), t = Math.floor(e / 3), q = uv.get(t), u = q[(e % 3) * 2], v = q[(e % 3) * 2 + 1], k = Math.round(u * 20) + ',' + Math.round(v * 20); let j = s.v.get(k); if (j === undefined) { const l = Math.hypot(...s.n) || 1; j = nv.length; s.v.set(k, j); nv.push(a); nn.push(s.n.map((x) => x / l)); nu.push([u, v]); } I[e] = j; });
  }
  const r = compacta(G, nv, I); nn.forEach((n, i) => { r.N.set(n, i * 3); r.U.set(nu[i], i * 2); }); return r;
}

/** Orden bueno para la placa. */
export function ordenar(G) {
  const I = G.I.slice(), [re, n] = MeshoptEncoder.reorderMesh(I, true, false), v = new Array(n);
  re.forEach((a, b) => { if (a !== 0xffffffff) v[a] = b; });
  return compacta(G, v, I);
}
