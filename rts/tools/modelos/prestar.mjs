/**
 * Pinta una malla liviana con la hoja de otra unidad de la misma facción, la del Tanque o la del Explorador, que ya bajó: así la única no suma ni una textura.
 * De la hoja ajena se eligen unos pocos retazos lisos, uno por tono, y uno más con el color del bando; cada cara lleva el retazo que más se parece a la pintura que tenía el modelo original, corrida a los colores de esa hoja.
 * Se pierden el dibujo fino y los números pintados: a la altura del juego queda la mancha, que es lo que se ve.
 */

/** Los retazos: [{ x, y, c: color }] del más oscuro al más claro, y el del bando. `mas`: otros, elegidos a mano, [x, y, lado]: un color que en la hoja está sólo en franjas angostas, como el oro. `T`: { c, n, m, lc, ln, lm } de la hoja ajena, color sRGB. */
export function retazos(T, { lado = 26, cuantos = 9, mas = [] } = {}) {
  const L = T.lc, V = [], B = [], mide = (I, l, x, y, lado) => { const k = l / L, s = [0, 0, 0], d = [0, 0, 0]; let n = 0; for (let j = 0; j < lado; j += 2) for (let i = 0; i < lado; i += 2) { const o = (Math.floor((y + j) * k) * l + Math.floor((x + i) * k)) * 3; n++; for (let q = 0; q < 3; q++) { s[q] += I[o + q]; d[q] += I[o + q] ** 2; } } return { m: s.map((v) => v / n), d: Math.sqrt(Math.max(0, d.reduce((a, v) => a + v, 0) / n - s.reduce((a, v) => a + (v / n) ** 2, 0))) }; };
  const busca = (lado, paso) => { for (let y = 0; y + lado <= L; y += paso) for (let x = 0; x + lado <= L; x += paso) { const m = mide(T.m, T.lm, x, y, lado); if (m.m[0] > 0.06) continue; const c = mide(T.c, L, x, y, lado), n = mide(T.n, T.ln, x, y, lado); (m.m[2] > 0.8 ? B : m.m[2] < 0.05 ? V : []).push({ x, y, lado, c: c.m, mal: c.d + n.d * 0.7 + (c.d < 0.004 ? 1 : 0) }); } }; busca(lado, 5); const W0 = V.splice(0); for (const l of [18, 12, 8]) if (!B.length) busca(l, 3); V.length = 0; V.push(...W0);   // la franja del bando es angosta: se la busca hasta en retazos de 8 puntos
  V.sort((a, b) => a.mal - b.mal); B.sort((a, b) => a.mal - b.mal); const W = V.slice(0, Math.max(60, V.length * 0.45)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), luz = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  // los centros, lo más repartidos que se pueda: el primero el más común, y cada uno el que quede más lejos de los que ya están
  const med = [0, 1, 2].map((k) => W.reduce((s, v) => s + v.c[k], 0) / W.length), C = [W.reduce((m, v) => (dist(v.c, med) < dist(m.c, med) ? v : m))]; while (C.length < cuantos) C.push(W.reduce((m, v) => { const d = Math.min(...C.map((c) => dist(c.c, v.c))) - v.mal * 0.3; return d > m.d ? { d, v } : m; }, { d: -1e9, v: null }).v);
  for (const [x, y, lado] of mas) C.push({ x, y, lado, c: mide(T.c, L, x, y, lado).m });
  return { L, tonos: C.sort((a, b) => luz(a.c) - luz(b.c)), bando: B[0] ?? null };
}
/** `tal`: el modelo ya viene con los colores de esa hoja, y no se le corre la media. Las uv de cada cara de `G`, en puntos de la hoja ajena. `color(t)`: la pintura que tenía ahí, sRGB · `esBando(t)`: si va con el color del bando. */
export function prestar(G, { color, esBando, R, T, tal = 0 }) {
  const n = G.I.length / 3, area = new Float64Array(n), c = [], p = (v, k) => G.P[v * 3 + k]; for (let t = 0; t < n; t++) { const [a, b, d] = G.I.subarray(t * 3, t * 3 + 3), u = [0, 1, 2].map((k) => p(b, k) - p(a, k)), v = [0, 1, 2].map((k) => p(d, k) - p(a, k)); area[t] = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 + 1e-9; c.push(color(t)); }
  // del color del original al de la hoja: la misma media y el mismo desvío, canal por canal
  const de = (L, w) => { const s = w.reduce((a, b) => a + b, 0), m = [0, 1, 2].map((k) => L.reduce((a, v, i) => a + v[k] * w[i], 0) / s); return { m, d: [0, 1, 2].map((k) => Math.sqrt(L.reduce((a, v, i) => a + (v[k] - m[k]) ** 2 * w[i], 0) / s) + 1e-3) }; }, S = de(c, [...area]), H = []; for (let i = 0; i < T.c.length; i += 3 * 97) H.push([T.c[i], T.c[i + 1], T.c[i + 2]]); const D = de(H, H.map(() => 1));
  const clase = Int32Array.from({ length: n }, (_, t) => { if (R.bando && esBando?.(t)) return -1; const q = tal ? c[t] : c[t].map((v, k) => D.m[k] + ((v - S.m[k]) / S.d[k]) * D.d[k]); let m = 0, w = 1e9; R.tonos.forEach((z, i) => { const d = Math.hypot(z.c[0] - q[0], z.c[1] - q[1], z.c[2] - q[2]); if (d < w) { w = d; m = i; } }); return m; });
  // la cara suelta que quedó de un tono distinto de todas las de al lado toma el de la mayoría: si no, parece un arlequín
  const ar = new Map(); for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const i = G.I[t * 3 + e], j = G.I[t * 3 + (e + 1) % 3], k = i < j ? i * 1e6 + j : j * 1e6 + i; if (!ar.has(k)) ar.set(k, []); ar.get(k).push(t); } const al = Array.from({ length: n }, () => []); for (const L of ar.values()) if (L.length === 2) { al[L[0]].push(L[1]); al[L[1]].push(L[0]); }
  for (let v = 0; v < 3; v++) for (let t = 0; t < n; t++) if (clase[t] >= 0) { const q = al[t].filter((o) => clase[o] >= 0); if (q.length > 1 && q.every((o) => clase[o] !== clase[t])) { const m = q.find((o, i) => q.some((z, j) => j !== i && clase[z] === clase[o])) ?? (area[t] < 0.02 ? q[0] : -1); if (m >= 0) clase[t] = clase[m]; } }
  // cada retazo se estira sobre toda la máquina, de arriba y un poco sesgado: es liso, así que no se nota, y los vértices no se parten más que donde cambia el tono
  const lo = [1e9, 1e9], hi = [-1e9, -1e9], pl = (v) => [p(v, 0) + 0.31 * p(v, 1), p(v, 2) + 0.43 * p(v, 1)]; for (const v of G.I) pl(v).forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); const ancho = Math.max(hi[0] - lo[0], hi[1] - lo[1]), uv = new Map();
  for (let t = 0; t < n; t++) { const z = clase[t] < 0 ? R.bando : R.tonos[clase[t]], e = (z.lado - 4) / ancho; uv.set(t, [0, 1, 2].flatMap((c) => { const q = pl(G.I[t * 3 + c]); return [(z.x + 2 + (q[0] - lo[0]) * e) * (512 / R.L), (z.y + 2 + (q[1] - lo[1]) * e) * (512 / R.L)]; })); }
  return { uv, tonos: new Set(clase).size, bando: clase.filter((k) => k < 0).length };
}
