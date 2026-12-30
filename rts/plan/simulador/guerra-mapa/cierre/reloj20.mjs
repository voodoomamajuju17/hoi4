// Las batallas con lo que quedó en el plan: sin tregua, los cinco pueblos cuentan desde los 10:00 y hay que aguantarlos 5:00, la computadora afloja desde los 8:00, apoyo a los 6:00.
//   nice -n 15 node reloj.mjs <casos> --n 12 --en r.txt
globalThis.AJ = { 'RINDE.desde': 480, 'RINDE.con': 700, 'DOMINIO.desde': 1200 };
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
const { arma } = await import('../batalla/mide.mjs'), { despliega } = await import('../../../../src/despliegue.js');
const viv = 'justas', MED = { fus: 7, at: 3, exp: 2 }, G26 = { fus: 9, at: 4, exp: 3 }, T20 = { fus: 4, at: 2, tan: 1 }, MIL = { fus: 4, at: 2 }, LLENA = { fus: 8, at: 4 }, N0 = { cuartel: 1, nido: 2 };
const CASOS = {
  par20: { A: { tropa: MED, viv }, B: { tropa: MED, viv } },
  par26: { A: { tropa: G26, viv }, B: { tropa: G26, viv } },
  sola: { A: { tropa: MED, viv }, B: { tropa: MIL, viv, edis: N0 } },
  llena: { A: { tropa: MED, viv }, B: { tropa: LLENA, viv, edis: N0 } },
  llenaT: { A: { tropa: T20, viv }, B: { tropa: LLENA, viv, edis: N0 } },
  llenaAp: { A: { tropa: MED, viv, apoyo: { t: 360, tropa: MED } }, B: { tropa: LLENA, viv, edis: N0 } },
  fuerteAp: { A: { tropa: MED, viv, apoyo: { t: 360, tropa: MED } }, B: { tropa: LLENA, viv, edis: { cuartel: 1, nido: 2, canon: 2 }, obreros: 2 } },
};
const X = process.argv.slice(2), dato = (k, si) => { const i = X.indexOf(k); return i < 0 ? si : X.splice(i, 2)[1]; }, n = +dato('--n', 12), en = dato('--en', 'r.txt'), cual = X[0].split(',');
const ya = new Set(existsSync(en) ? readFileSync(en, 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return r.caso + r.k; }) : []);
for (let k = 0; k < n; k++) for (const caso of cual) {
  if (ya.has(caso + k)) continue; const C = CASOS[caso], esp = JSON.stringify(C.A) === JSON.stringify(C.B), ladoA = esp ? 0 : k & 1, semilla = esp ? 201 + k : 201 + (k >> 1), { P, L, traidos } = arma(C, { semilla, ladoA, tregua: 0 }), ap = [0, 1].map((b) => L[b].apoyo), a = ladoA, val = {}, m1 = performance.now();
  const vivos = (b) => { const Q = traidos[b], t = Q.reduce((s, q) => s + q.v, 0); return t ? +(Q.filter((q) => P.vivo[q.i] && P.gen[q.i] === q.gen).reduce((s, q) => s + q.v, 0) / t).toFixed(2) : 0; };
  while (!P.fin && P.t < 2700) { P.paso(); P.eventos.length = 0; for (const b of [0, 1]) if (ap[b] && P.t >= ap[b].t) { despliega(P, b, ap[b].tropa); ap[b] = null; } if ([300, 600, 900].some((s) => P.n === s * 20)) val[Math.round(P.t / 60)] = [Math.round(P.pesa(a)), Math.round(P.pesa(1 - a)), vivos(a), vivos(1 - a), P.pueblos.filter((p) => P.bando[p] === a).length, P.pueblos.filter((p) => P.bando[p] === 1 - a).length]; }
  const g = P.fin?.gana ?? -1, r = { caso, k, semilla, ladoA, gana: g < 0 ? '-' : g === a ? 'A' : 'B', por: P.fin?.por ?? 'tope', t: Math.round(P.t), quedan: [vivos(a), vivos(1 - a)], pueblos: [P.pueblos.filter((p) => P.bando[p] === a).length, P.pueblos.filter((p) => P.bando[p] === 1 - a).length], val, ms: Math.round(performance.now() - m1) }; appendFileSync(en, JSON.stringify(r) + '\n'); console.log(caso, k, r.gana, r.por, (r.t / 60).toFixed(1), r.ms);
}
console.log('LISTO');
