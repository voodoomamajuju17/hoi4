/**
 * Textura propia para cada malla reducida. Las costuras del modelo original no aguantan una reducción tan fuerte (los triángulos quedan a caballo
 * de dos islas y la pintura se desgarra), así que se desdobla la malla nueva como un molde de papel y se acomoda en la hoja.
 */
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], largo = (a) => Math.hypot(...a);

/** Dos triángulos del plano, orientados igual, se pisan más que `tol`. */
function pisa(a, b, tol) {
  for (const [p, q] of [[a, b], [b, a]]) for (let k = 0; k < 3; k++) {
    const x = p[k * 2], y = p[k * 2 + 1], dx = p[((k + 1) % 3) * 2] - x, dy = p[((k + 1) % 3) * 2 + 1] - y, l = Math.hypot(dx, dy) || 1e-12; let m = -1e9;
    for (let i = 0; i < 3; i++) m = Math.max(m, (dx * (q[i * 2 + 1] - y) - dy * (q[i * 2] - x)) / l); if (m <= tol) return false;
  }
  return true;
}

/** G: { P, I } con vértices soldados. Devuelve moldes: [{ tris: [t], uv: Map(t -> [x0,y0,x1,y1,x2,y2]) }] en metros. `celda`: tamaño de un punto de la textura. */
export function moldes(G, celda, maximo) {
  const T = G.I.length / 3, p = (i) => [G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]], N = [], A = [], ar = new Map(), de = new Int32Array(T).fill(-1), fuera = [];
  for (let t = 0; t < T; t++) {
    const [a, b, c] = [p(G.I[t * 3]), p(G.I[t * 3 + 1]), p(G.I[t * 3 + 2])], n = cruz(resta(b, a), resta(c, a)), l = largo(n) || 1e-12; N.push(n.map((x) => x / l)); A.push(l / 2);
    for (let e = 0; e < 3; e++) { const i = G.I[t * 3 + e], j = G.I[t * 3 + (e + 1) % 3], k = i < j ? i * 1e6 + j : j * 1e6 + i; if (!ar.has(k)) ar.set(k, []); ar.get(k).push(t); }
  }
  const vecinos = (t, e) => { const i = G.I[t * 3 + e], j = G.I[t * 3 + (e + 1) % 3], L = ar.get(i < j ? i * 1e6 + j : j * 1e6 + i); return L.length === 2 ? L[0] === t ? L[1] : L[0] : -1; };
  const orden = [...A.keys()].sort((a, b) => A[b] - A[a]), c2 = celda * 6;
  for (const s of orden) {
    if (de[s] >= 0) continue;
    const M = { tris: [], uv: new Map() }, id = fuera.length, pos = new Map(), oc = new Map(), caja = [1e9, 1e9, -1e9, -1e9];
    // ¿pisa a otro ya puesto? Ejes separadores entre triángulos, con una rejilla para no mirarlos todos
    const cubre = (q, pon) => {
      const x0 = Math.min(q[0], q[2], q[4]), x1 = Math.max(q[0], q[2], q[4]), y0 = Math.min(q[1], q[3], q[5]), y1 = Math.max(q[1], q[3], q[5]), L = [];
      for (let y = Math.floor(y0 / c2); y <= y1 / c2; y++) for (let x = Math.floor(x0 / c2); x <= x1 / c2; x++) L.push(x * 65536 + y);
      if (pon) { for (const h of L) { const l = oc.get(h); if (l) l.push(q); else oc.set(h, [q]); } return true; }
      const vi = new Set(); for (const h of L) for (const r of oc.get(h) ?? []) { if (vi.has(r)) continue; vi.add(r); if (pisa(q, r, celda * 0.12)) return false; } return true;
    };
    const suma = (t, q) => { de[t] = id; M.tris.push(t); M.uv.set(t, q); cubre(q, true); for (let e = 0; e < 3; e++) { const i = G.I[t * 3 + e]; if (!pos.has(i)) pos.set(i, [q[e * 2], q[e * 2 + 1]]); caja[0] = Math.min(caja[0], q[e * 2]); caja[1] = Math.min(caja[1], q[e * 2 + 1]); caja[2] = Math.max(caja[2], q[e * 2]); caja[3] = Math.max(caja[3], q[e * 2 + 1]); } for (let e = 0; e < 3; e++) { const o = vecinos(t, e); if (o >= 0 && de[o] < 0) cola.push([1 - punto(N[t], N[o]), t, e, o]); } };
    const cola = [], [a, b, c] = [p(G.I[s * 3]), p(G.I[s * 3 + 1]), p(G.I[s * 3 + 2])], ab = resta(b, a), L = largo(ab) || 1e-9, x = ab.map((v) => v / L), ac = resta(c, a), cx = punto(ac, x), cy = Math.sqrt(Math.max(0, punto(ac, ac) - cx * cx));
    suma(s, [0, 0, L, 0, cx, cy]);
    while (cola.length) {
      let m = 0; for (let i = 1; i < cola.length; i++) if (cola[i][0] < cola[m][0]) m = i;
      const [q, t, e, o] = cola[m]; cola[m] = cola[cola.length - 1]; cola.pop(); if (de[o] >= 0 || q > 1.6) continue;
      // bisagra: el triángulo vecino gira sobre la arista compartida hasta quedar en el plano
      const i = G.I[t * 3 + e], j = G.I[t * 3 + (e + 1) % 3], f = [0, 1, 2].find((k) => G.I[o * 3 + k] !== i && G.I[o * 3 + k] !== j); if (f === undefined) continue;
      const U = M.uv.get(t), I = [U[e * 2], U[e * 2 + 1]], J = [U[((e + 1) % 3) * 2], U[((e + 1) % 3) * 2 + 1]], k = G.I[o * 3 + f], pi = p(i), ij = resta(p(j), pi), l = largo(ij); if (l < 1e-9) continue;
      const ik = resta(p(k), pi), w = punto(ik, ij) / l, h = Math.sqrt(Math.max(0, punto(ik, ik) - w * w)), dx = (J[0] - I[0]) / l, dy = (J[1] - I[1]) / l;
      let K = [I[0] + dx * w + dy * h, I[1] + dy * w - dx * h]; const ya = pos.get(k), esc = Math.max(l, h);
      if (ya) { if (Math.hypot(ya[0] - K[0], ya[1] - K[1]) < Math.min(esc * 0.3, celda * 6)) K = ya; }     // si no cierra, queda un corte adentro del molde
      const r = new Array(6); for (let v = 0; v < 3; v++) { const g = G.I[o * 3 + v], P = v === f ? K : g === i ? I : J; r[v * 2] = P[0]; r[v * 2 + 1] = P[1]; }
      const area = ((r[2] - r[0]) * (r[5] - r[1]) - (r[4] - r[0]) * (r[3] - r[1])) / 2; if (area < A[o] * 0.55) continue;
      if (Math.max(caja[2], K[0]) - Math.min(caja[0], K[0]) > maximo || Math.max(caja[3], K[1]) - Math.min(caja[1], K[1]) > maximo) continue;
      if (!cubre(r, false)) continue; suma(o, r);
    }
    fuera.push(M);
  }
  // cada molde, girado para que ocupe el rectángulo más chico
  for (const M of fuera) {
    const pts = [...M.uv.values()].flatMap((q) => [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]]); let mejor = null;
    for (let g = 0; g < 18; g++) { const a = (g / 18) * Math.PI, s = Math.sin(a), c = Math.cos(a); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { const X = c * x - s * y, Y = s * x + c * y; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } const ar = (x1 - x0 + celda) * (y1 - y0 + celda); if (!mejor || ar < mejor.ar) mejor = { ar, s, c, x0, y0, w: x1 - x0, h: y1 - y0 }; }
    const { s, c, x0, y0, w, h } = mejor, acostar = h > w; M.w = acostar ? h : w; M.h = acostar ? w : h;
    for (const [t, q] of M.uv) M.uv.set(t, [0, 2, 4].flatMap((k) => { const X = c * q[k] - s * q[k + 1] - x0, Y = s * q[k] + c * q[k + 1] - y0; return acostar ? [Y, w - X] : [X, Y]; }));
  }
  return fuera;
}

/** Achica los moldes que casi no se ven: `peso(t)` va de 0 a 1 por triángulo. */
export function pesar(Ms, areas, peso) {
  for (const M of Ms) { let a = 0, s = 0; for (const t of M.tris) { a += areas[t]; s += areas[t] * peso(t); } const k = (M.k = Math.min(1, Math.max(0.3, Math.sqrt(s / (a || 1))))); M.w *= k; M.h *= k; for (const [t, q] of M.uv) M.uv.set(t, q.map((v) => v * k)); }
}

/** Acomoda los moldes en un rectángulo de la hoja (en puntos). Devuelve la escala (puntos por metro) y las uv por triángulo, ya en puntos. */
export function acomodar(Ms, { x0, y0, w, h }, margen = 1) {
  const prueba = (e) => {
    const cielo = new Int32Array(w), pone = [], L = Ms.map((M) => ({ M, W: Math.ceil(M.w * e) + 1 + margen, H: Math.ceil(M.h * e) + 1 + margen })).sort((a, b) => b.H - a.H || b.W - a.W);
    for (const { M, W, H } of L) {
      if (W > w || H > h) return null;
      // perfil de abajo y de arriba por columna: así una pieza se mete en el hueco de la otra
      const ab = new Int32Array(W).fill(1e9), ar = new Int32Array(W).fill(-1);
      for (const q of M.uv.values()) for (let k = 0; k < 3; k++) { const X0 = q[k * 2] * e + 0.5, Y0 = q[k * 2 + 1] * e + 0.5, X1 = q[((k + 1) % 3) * 2] * e + 0.5, Y1 = q[((k + 1) % 3) * 2 + 1] * e + 0.5, n = Math.ceil(Math.abs(X1 - X0) * 2) + 1; for (let s = 0; s <= n; s++) { const X = X0 + ((X1 - X0) * s) / n, Y = Y0 + ((Y1 - Y0) * s) / n; for (let c = Math.floor(X - 0.5); c <= Math.floor(X + 0.5 + margen); c++) if (c >= 0 && c < W) { ab[c] = Math.min(ab[c], Math.floor(Y - 0.5)); ar[c] = Math.max(ar[c], Math.ceil(Y + 0.5) + margen); } } }
      let mejor = null;
      for (let x = 0; x + W <= w; x++) { let y = 0; for (let c = 0; c < W; c++) if (ar[c] >= 0) y = Math.max(y, cielo[x + c] - Math.max(0, ab[c])); if (y + H > h) continue; if (!mejor || y < mejor.y) mejor = { x, y }; }
      if (!mejor) return null; for (let c = 0; c < W; c++) if (ar[c] >= 0) cielo[mejor.x + c] = Math.max(cielo[mejor.x + c], mejor.y + ar[c]); pone.push([M, mejor.x, mejor.y]);
    }
    return pone;
  };
  let a = 0, b = 4000, va = null; for (let i = 0; i < 22; i++) { const m = a ? (a + b) / 2 : b / 2, r = prueba(m); if (r) { a = m; va = r; } else b = m; if (a && b / a < 1.004) break; }
  if (!va) throw new Error('no entra en la hoja');
  const uv = new Map(); for (const [M, x, y] of va) for (const [t, q] of M.uv) uv.set(t, q.map((v, k) => v * a + 0.5 + (k & 1 ? y0 + y : x0 + x)));
  return { escala: a, uv };
}
