import { TODOS, celdas, N, CEL, M, centro } from './mapas.mjs';
const T = N * N, cel = (x, z) => Math.floor((z + M) / CEL) * N + Math.floor((x + M) / CEL);
for (const W of TODOS) {
  const { agua, nave } = celdas(W), D = new Float32Array(T), borde = []; for (let k = 0; k < T; k++) if (!nave[k]) borde.push(k); const bx = borde.map((k) => k % N), bz = borde.map((k) => (k / N) | 0);
  for (let k = 0; k < T; k++) if (nave[k]) { let m = 1e9; const i = k % N, j = (k / N) | 0; for (let q = 0; q < borde.length; q++) { const a = bx[q] - i, b = bz[q] - j, d = a * a + b * b; if (d < m) m = d; } D[k] = Math.sqrt(m) * CEL - CEL / 2; }
  const muelle = W.n === 'El Lago' ? [84, -6] : [240, -96], ini = cel(...muelle), mejor = new Float32Array(T), hecho = new Uint8Array(T), Q = [ini]; mejor[ini] = D[ini];
  while (Q.length) { let b = 0; for (let q = 1; q < Q.length; q++) if (mejor[Q[q]] > mejor[Q[b]]) b = q; const c = Q[b]; Q[b] = Q.at(-1); Q.pop(); if (hecho[c]) continue; hecho[c] = 1; for (const s of [1, -1, N, -N]) { const v = c + s; if (v < 0 || v >= T || !nave[v]) continue; const w = Math.min(mejor[c], D[v]); if (w > mejor[v]) { mejor[v] = w; Q.push(v); } } }
  const a = (x, z) => { let k = cel(x, z); if (!nave[k]) { let m = 1e9; for (let q = 0; q < T; q++) if (nave[q]) { const d = Math.hypot(centro(q % N) - x, centro((q / N) | 0) - z); if (d < m) { m = d; k = q; } } } return (2 * mejor[k]).toFixed(0); };
  console.log(W.n, 'muelle', nave[ini], 'ancho navegable del mejor camino: al muelle del otro', a(-muelle[0], muelle[1]), '; a los campos', W.mares.filter((c) => c.x > 0).map((c) => `${c.n} ${a(c.x, c.z)}`).join(', '), '; puertos', W.pueblos.filter((p) => p.puerto).map((p) => `${p.n} ${a(p.x, p.z)}`).join(', '));
}
