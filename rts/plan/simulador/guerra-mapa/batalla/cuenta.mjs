// node cuenta.mjs r1.txt [r2.txt ...] : una tabla por caso
import { readFileSync } from 'node:fs';
const R = process.argv.slice(2).filter((f) => f[0] !== '-').flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l[0] === '{').map((l) => JSON.parse(l)));
const mm = (s) => (s === null || s === undefined || Number.isNaN(s) ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`), q = (L, p) => { const S = L.filter((v) => v !== null && v !== undefined).sort((a, b) => a - b); if (!S.length) return null; const k = (S.length - 1) * p, i = Math.floor(k); return S[i] + (S[Math.min(S.length - 1, i + 1)] - S[i]) * (k - i); }, med = (L) => q(L, 0.5), avg = (L) => L.reduce((a, b) => a + b, 0) / (L.length || 1);
const entre = (p, n) => { const z = 1.96, c = (p + (z * z) / (2 * n)) / (1 + (z * z) / n), d = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n); return [Math.max(0, c - d), Math.min(1, c + d)]; };
const G = new Map(); for (const r of R) { const k = `${r.caso}${r.asalto ? " ASALTO" : ""} tregua=${r.tregua}${r.aj ? " " + r.aj : ""}`; G.set(k, [...(G.get(k) ?? []), r]); }
const largo = process.argv.includes('--largo');
for (const [k, L] of [...G].sort((a, b) => 0)) {
  const n = L.length, w = (r) => (r.gana === 'A' ? 1 : r.gana === 'B' ? 0 : 0.5), p = avg(L.map(w)), [a, b] = entre(p, n), T = L.map((r) => r.t), por = {}; for (const r of L) por[r.gana + ':' + r.por] = (por[r.gana + ':' + r.por] ?? 0) + 1;
  // desde qué minuto el que ganó no volvió a tener menos tropa que el otro
  const dec = L.filter((r) => r.gana !== '-').map((r) => { const g = r.gana === 'A' ? 0 : 1, M = Object.keys(r.alos).map(Number).sort((x, y) => x - y); let d = M.at(-1); for (let i = M.length - 1; i >= 0; i--) { const f = r.alos[M[i]]; if (f[g][0] < f[1 - g][0]) break; d = M[i]; } return d * 60; });
  const gl = [0, 1].map((l) => { const Q = L.filter((r) => r.ladoA === l); return `${Q.reduce((s, r) => s + w(r), 0)}/${Q.length}`; });
  console.log(`${k.padEnd(26)} n=${n}  gana A ${(100 * p).toFixed(0)}% (${(100 * a).toFixed(0)}-${(100 * b).toFixed(0)}) izq ${gl[0]} der ${gl[1]}  dura ${mm(med(T))} [${mm(Math.min(...T))} a ${mm(Math.max(...T))}] medio ${mm(q(T, 0.25))}-${mm(q(T, 0.75))}  <15m ${T.filter((t) => t < 900).length}  25-38 ${T.filter((t) => t >= 1500 && t <= 2280).length}  decidida ${mm(med(dec))} | ${JSON.stringify(por)}`);
  if (largo) {
    const min = (m, i, j) => L.filter((r) => r.alos[m]).map((r) => r.alos[m][i][j]); const et = (i, e) => { const Q = L.map((r) => r.etapas[i][e]).filter(Boolean); return `${Q.length}@${mm(med(Q))}`; };
    console.log(`     baja 1a ${mm(med(L.map((r) => r.primera)))}  edificio caído en casa A ${mm(med(L.map((r) => r.golpeCasa[0])))} B ${mm(med(L.map((r) => r.golpeCasa[1])))}`);
    for (const m of [5, 10, 15, 20, 25]) { const c = min(m, 0, 0).length; if (c < 2) continue; console.log(`     ${m}: n${c} tropa$ ${med(min(m, 0, 0))}/${med(min(m, 1, 0))}  pueblos ${avg(min(m, 0, 1)).toFixed(1)}/${avg(min(m, 1, 1)).toFixed(1)}  obreros ${med(min(m, 0, 3))}/${med(min(m, 1, 3))}  tropa ${med(min(m, 0, 4))}/${med(min(m, 1, 4))}  juntó ${med(min(m, 0, 5))}/${med(min(m, 1, 5))}  et ${avg(min(m, 0, 2)).toFixed(1)}/${avg(min(m, 1, 2)).toFixed(1)}`); }
    console.log(`     Villa A ${et(0, 2)} B ${et(1, 2)}  Ciudad A ${et(0, 3)} B ${et(1, 3)}  Mega A ${et(0, 4)} B ${et(1, 4)}`);
    for (const i of [0, 1]) { const Q = L.filter((r) => r.vuelve[i].n); if (!Q.length) continue; const g = Q.filter((r) => r.gana === 'AB'[i]), x = Q.filter((r) => r.gana === 'BA'[i]), v = (S) => (S.length ? `${(100 * avg(S.map((r) => r.vuelve[i].valQuedan / r.vuelve[i].val))).toFixed(0)}% del valor, ${avg(S.map((r) => r.vuelve[i].quedan)).toFixed(1)} de ${S[0].vuelve[i].n}` : '—'); console.log(`     lo traído por ${'AB'[i]} que queda vivo: si gana ${v(g)} · si pierde ${v(x)}`); }
    const arm = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'bes'], h = (i) => arm.map((u) => avg(L.map((r) => r.hechas[i][u] ?? 0)).toFixed(1) + u).join(' '); console.log(`     fabricó A: ${h(0)}\n     fabricó B: ${h(1)}`);
  }
}
