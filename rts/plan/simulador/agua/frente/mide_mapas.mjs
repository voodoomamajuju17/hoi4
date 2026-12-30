import { TODOS, celdas, N, M, CEL, centro } from './mapas.mjs';
import { estepa } from '../../arbol/agua/rts/src/nucleo/mapa.js';
import { Nav } from '../../arbol/agua/rts/src/nucleo/nav.js';
import { writeFileSync } from 'node:fs';
const E = estepa(1), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (const W of TODOS) {
  const { agua, nave } = celdas(W), T = N * N, tierra = new Uint8Array(T), mar = new Uint8Array(T); let na = 0, nn = 0, sim = 0;
  for (let k = 0; k < T; k++) { na += agua[k]; nn += nave[k]; mar[k] = nave[k] ? 0 : 2; tierra[k] = agua[k] ? 2 : E.paso[k]; const j = (k / N) | 0, i = k % N; if (agua[k] !== agua[j * N + N - 1 - i]) sim++; }
  const base = { n: N, celda: CEL, medio: M, bases: E.bases, pueblos: [], campos: [] }, NM = new Nav({ ...base, paso: mar }), NT = new Nav({ ...base, paso: tierra });
  const zs = NM.tam[1].slice(1).sort((a, b) => b - a), zt = NT.tam[1].slice(1).sort((a, b) => b - a);
  console.log(`\n== ${W.n}: agua ${(100 * na / T).toFixed(1)} %, navegable ${(100 * nn / T).toFixed(1)} %, asimétricas ${sim}. Zonas de mar ${zs.slice(0, 4)}; de tierra (vehículos, con lo cerrado de la Estepa) ${zt.slice(0, 4)}`);
  // Astillero: 4x4 celdas de tierra, un costado contra navegable a 2 celdas o menos, y a mano de un Centro o de un pueblo de tierra
  const cab = [], ok = (i, j) => i > 0 && j > 0 && i < N - 1 && j < N - 1;
  for (let j = 3; j < N - 7; j++) for (let i = 3; i < N - 7; i++) { let t = true; for (let b = 0; b < 4 && t; b++) for (let a = 0; a < 4 && t; a++) if (agua[(j + b) * N + i + a]) t = false; if (!t) continue; let toca = 0; for (let q = 0; q < 4; q++) for (const [a, b] of [[q, -1], [q, 4], [-1, q], [4, q], [q, -2], [q, 5], [-2, q], [5, q], [q, -3], [q, 6], [-3, q], [6, q]]) if (nave[(j + b) * N + i + a]) toca++; if (toca < 3) continue; const x = -M + (i + 2) * CEL, z = -M + (j + 2) * CEL; cab.push({ x, z }); }
  const alB = (p, x, z, h) => Math.hypot(Math.max(0, Math.abs(p.x - x) - h), Math.max(0, Math.abs(p.z - z) - h)), deBase = cab.filter((c) => c.x > 0 && alB(E.bases[1], c.x, c.z, 9) < 66), dePue = W.pueblos.filter((p) => !p.puerto).map((p) => [p.n, cab.filter((c) => alB(p, c.x, c.z, 6) < 45).length]);
  console.log('lugares de Astillero: de casa', deBase.length, deBase.length ? `x ${Math.min(...deBase.map((c) => c.x))}..${Math.max(...deBase.map((c) => c.x))}, z ${Math.min(...deBase.map((c) => c.z))}..${Math.max(...deBase.map((c) => c.z))}` : '', '· por pueblo', JSON.stringify(dePue));
  // del agua navegable a lo que importa
  const cerca = (x, z, h) => { let m = 1e9; for (let k = 0; k < T; k++) if (nave[k]) m = Math.min(m, alB({ x, z }, centro(k % N), centro((k / N) | 0), h)); return m.toFixed(0); };
  console.log('de lo navegable a la pared del Centro', cerca(240, 0, 9), 'm; al borde de los fierros', cerca(236, -33, 8), '; trigal', cerca(234, 34, 9), '; pueblos', W.pueblos.map((p) => `${p.n} ${cerca(p.x, p.z, 0)}`).join(', '));
  // largos por agua y por tierra
  const muelle = (deBase.length ? deBase : cab.filter((c) => c.x > 0)).slice().sort((a, b) => Math.abs(a.x - 240) - Math.abs(b.x - 240) || a.z - b.z)[0], por = (Nv, a, b) => { const k0 = Nv.cercana(1, a.x, a.z, Nv.mayor[1]), k1 = Nv.cercana(1, b.x, b.z, Nv.mayor[1]); Nv.mide(1, k0, 3000); return Nv.medido(k1); };
  console.log('muelle', muelle, 'muelle a muelle', por(NM, muelle, { x: -muelle.x, z: muelle.z }).toFixed(0), 'm; a cada campo', W.mares.filter((c) => c.x > 0).map((c) => `${c.n} ${por(NM, muelle, c).toFixed(0)}`).join(', '), '; a cada puerto', W.pueblos.filter((p) => p.puerto).map((p) => `${p.n} ${por(NM, muelle, p).toFixed(0)}`).join(', '));
  console.log('campos en navegable', W.mares.map((c) => (NM.zona[1][NM.celdaDe(c.x, c.z)] === NM.mayor[1] ? 1 : 0)).join(''), 'suma por recurso', JSON.stringify(W.mares.reduce((s, c) => (s[c.k] = (s[c.k] ?? 0) + c.q, s), {})), 'por tierra de base a base', NT.zona[1][NT.celdaDe(E.bases[0].x, 0)] === NT.zona[1][NT.celdaDe(E.bases[1].x, 0)] ? por(NT, E.bases[0], E.bases[1]).toFixed(0) + ' m' : 'no se llega');
  for (const p of W.playas.filter((p) => p.x > 0)) console.log(`playa (${p.x}, ${p.z}): tierra ${!agua[NM.celdaDe(p.x, p.z)]}, agua ${!!nave[NM.celdaDe(p.ax, p.az)]}, al Centro propio ${d(p, { x: 240, z: 0 }).toFixed(0)} m; por agua desde el muelle del otro ${por(NM, { x: -muelle.x, z: muelle.z }, { x: p.ax, z: p.az }).toFixed(0)} m`);
  // lo angosto: el ancho máximo que pasa entre muelle y muelle (holgura)
  const H = NM.holg[1]; let lo = 0; for (let w = 1; w < 12; w++) { const v = new Uint8Array(T), Q = [NM.cercana(1, muelle.x, muelle.z, NM.mayor[1])]; let a = Q[0]; while (H[a] < 2 && w > 1) { let b = a; for (const s of [1, -1, N, -N]) if (H[a + s] > H[b]) b = a + s; if (b === a) break; a = b; } if (H[a] < w) break; const c = ((a / N) | 0) * N + N - 1 - (a % N); v[a] = 1; const q = [a]; for (let h = 0; h < q.length; h++) for (const s of [1, -1, N, -N]) { const m = q[h] + s; if (m >= 0 && m < T && !v[m] && H[m] >= w) { v[m] = 1; q.push(m); } } if (v[c]) lo = w; else break; } console.log('paso más angosto de muelle a muelle: unos', lo * 6 - 3, 'm navegables');
  // dibujo
  const px = Buffer.alloc(T * 3); for (let k = 0; k < T; k++) { const c = nave[k] ? [58, 110, 140] : agua[k] ? [110, 160, 175] : E.paso[k] === 2 ? [90, 85, 70] : E.paso[k] === 1 ? [140, 140, 95] : [176, 160, 116]; px.set(c, k * 3); }
  const pon = (x, z, r, c) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(centro(i) - x, centro(j) - z) < r) px.set(c, (j * N + i) * 3); };
  for (const c of W.mares) pon(c.x, c.z, c.r, c.k === 'c' ? [230, 200, 60] : c.k === 'h' ? [200, 90, 50] : [90, 220, 200]); for (const c of cab) pon(c.x, c.z, 2, [230, 230, 230]); for (const p of W.pueblos) pon(p.x, p.z, 7, p.puerto ? [255, 90, 200] : [180, 60, 160]); for (const b of E.bases) pon(b.x, b.z, 9, [220, 30, 30]); for (const p of W.playas) { pon(p.x, p.z, 4, [255, 240, 190]); pon(p.ax, p.az, 3, [20, 20, 60]); }
  writeFileSync(`${W.n.replace(/ /g, '_')}.ppm`, Buffer.concat([Buffer.from(`P6\n${N} ${N}\n255\n`), px]));
}
