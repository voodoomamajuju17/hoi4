/** Batallas en tandas y en varios hilos. Uso: node batalla.mjs [semillas] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { pelea } from './pelea.mjs';
export const reparte = (casos, N, hilos = 4, suelto = false) => new Promise((ok) => { const T = []; casos.forEach((c, i) => { for (let s = 0; s < N; s++) T.push([i, s]); }); const R = casos.map(() => []); let f = 0; for (let h = 0; h < hilos; h++) { const w = new Worker(new URL(import.meta.url), { workerData: { casos, suelto, T: T.filter((_, i) => i % hilos === h) } }); w.on('message', (m) => { for (const [i, r] of m) R[i].push(r); if (++f === hilos) ok(R); }); w.on('error', (e) => { console.error(e); process.exit(1); }); } });
const med = (L, f) => { const a = L.map(f).filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; }, prom = (L, f) => L.length ? L.reduce((s, x) => s + f(x), 0) / L.length : NaN, mm = (s) => s == null ? '—' : `${s / 60 | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`;
export const linea = (n, L) => { const g = L.filter((x) => x.gana), p = L.filter((x) => !x.gana); return `| ${n} | ${Math.round(100 * g.length / L.length)} | ${mm(med(L, (x) => x.t))} | ${prom(g, (x) => x.qA).toFixed(1)} | ${prom(p, (x) => x.qA).toFixed(1)} | ${prom(g, (x) => x.qD).toFixed(1)} | ${prom(p, (x) => x.qD).toFixed(1)} | ${Math.round(prom(L, (x) => x.hechasA))}/${Math.round(prom(L, (x) => x.hechasD))} | ${Math.round(prom(L, (x) => x.pico))} | ${Math.round(100 * L.filter((x) => x.limite).length / L.length)} |`; };
export const CAB = '| Caso | gana el que ataca % | duración mediana | vuelven si gana | vuelven si pierde | salva el que defiende si pierde | si gana | fabricadas A/D | pico de unidades | al límite % |\n|---|---|---|---|---|---|---|---|---|---|';
export const CASOS = {
  '1 contra 3 (inf)': [{ inf: 1 }, { inf: 2, tan: 1 }],
  '2 contra 3': [{ inf: 1, tan: 1 }, { inf: 2, tan: 1 }],
  '3 contra 3': [{ inf: 2, tan: 1 }, { inf: 2, tan: 1 }],
  '4 contra 3': [{ inf: 2, tan: 1, art: 1 }, { inf: 2, tan: 1 }],
  '5 contra 3 y búnker (lo típico)': [{ inf: 2, tan: 2, mot: 1 }, { inf: 2, tan: 1, bun: 1 }],
  '6 contra 3 y búnker (lo típico)': [{ inf: 2, tan: 2, mot: 1, art: 1 }, { inf: 2, tan: 1, bun: 1 }],
  '8 contra 3 y búnker': [{ inf: 3, tan: 2, mot: 1, art: 1, avi: 1 }, { inf: 2, tan: 1, bun: 1 }],
  '8 contra 6, 2 búnkeres y antiaéreo («ataque parejo»)': [{ inf: 3, mot: 1, tan: 2, art: 1, avi: 1 }, { inf: 3, mot: 1, tan: 1, art: 1, bun: 2, aa: 1 }],
  '8 con bestia contra capital (4, fábrica, 2 búnkeres)': [{ inf: 3, tan: 2, art: 1, mot: 1, uni: 1 }, { inf: 3, tan: 1, art: 1, bun: 2, fab: 1, cap: 1 }],
  '8 con bestia contra capital con la fortaleza en ruinas': [{ inf: 3, tan: 2, art: 1, mot: 1, uni: 1 }, { inf: 2, tan: 0, art: 0, bun: 1, fab: 1, cap: 1, sinFuerte: 1 }],
  '6 contra vacío': [{ inf: 3, tan: 2, art: 1 }, {}],
  '3 contra 6 y búnker': [{ inf: 2, tan: 1 }, { inf: 3, tan: 2, art: 1, bun: 1 }],
};
if (!isMainThread && workerData?.T) parentPort.postMessage(workerData.T.map(([i, s]) => { const [E, D, o] = workerData.casos[i]; return [i, pelea(E, D, { ...o, s: 1000 + s * 7 + (workerData.suelto ? i * 13 : 0) + (o?.otra ?? 0) })]; }));
else if (isMainThread && import.meta.url === `file://${process.argv[1]}`) {
  const N = +process.argv[2] || 24, t0 = Date.now(), n = Object.keys(CASOS), R = await reparte(Object.values(CASOS), N); console.log(CAB); n.forEach((k, i) => console.log(linea(k, R[i])));
  const T = R.flat(); console.log(`\n${T.length} batallas en ${((Date.now() - t0) / 1000).toFixed(1)} s. Duración: p10 ${mm(T.map((x) => x.t).sort((a, b) => a - b)[T.length * .1 | 0])}, mediana ${mm(med(T, (x) => x.t))}, p90 ${mm(T.map((x) => x.t).sort((a, b) => a - b)[T.length * .9 | 0])}. Primer tanque del que ataca ${mm(med(T, (x) => x.tanqueA))}; primera ola ${mm(med(T, (x) => x.oleada))}; con disparo de superarma ${Math.round(100 * T.filter((x) => x.tiroA || x.tiroD).length / T.length)} % (mediana ${mm(med(T, (x) => x.tiroA ?? x.tiroD))}); retiradas ${Math.round(100 * T.filter((x) => x.fuga).length / T.length)} %.`);
  console.log('Lo traído contra lo fabricado (valor en créditos), el que ataca con 6:', Math.round(prom(R[5], (x) => x.traidoA)), 'contra', Math.round(prom(R[5], (x) => x.hechoA)));
}
