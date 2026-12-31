/**
 * Lo que le rinde el mar a la computadora en los primeros minutos, contra una que lo ignora: la misma semilla, de un lado y del otro.
 *   node eco.mjs "COMUN+mar0=110" [--n 12] [--hasta 14] [--siempre] [--contra COMUN+mar=0]
 * Dice, a los 6, 8, 10, 12 y 14 minutos, la diferencia media (la que pesca menos la otra) de lo juntado, de lo que vale la tropa y de obreros; y cuándo tuvo el Astillero y los cuatro pesqueros.
 */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, a = A[0], contra = dato('--contra', 'COMUN+mar=0'), n = +dato('--n', 12), hasta = +dato('--hasta', 14), mm = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
const { T } = await import('../../../../src/nucleo/datos.js');
const M = [4, 6, 8, 10, 12, 14, 16, 18, 20].filter((m) => m <= hasta), S = Object.fromEntries(M.map((m) => [m, { junta: [], pesa: [], obr: [], et: [], pue: [] }])), cuando = { ast: [], p4: [], faro: [] }, med = (L) => (L.length ? L.reduce((x, y) => x + y, 0) / L.length : NaN), mediana = (L) => { const s = L.filter((v) => v != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
for (let k = 0; k < n; k++) {
  const semilla = 1 + (k >> 1), lado = k & 1, yo = lado, L = lado ? [contra, a] : [a, contra], c = {};
  const mira = (P) => { const E = P.ias.find((q) => q.bando === yo); if (E?.mar) { if (c.ast == null && P.cruza[yo]) c.ast = P.t; if (c.p4 == null && E.mar.botes().length >= 4) c.p4 = P.t; if (c.faro == null && [...E.lejanas.keys()].some((p) => P.bando[p] === yo)) c.faro = P.t; }
    for (const m of M) if (P.n === m * 1200) { const v = (b) => { const s = P.eco[b]; return { junta: s.juntado.c + s.juntado.h + s.juntado.l, pesa: P.pesa(b), obr: P.ias.find((q) => q.bando === b).W.length, et: s.et, pue: P.pueblos.filter((p) => P.bando[p] === b).length }; }, x = v(yo), y = v(1 - yo); for (const q in x) S[m][q].push(x[q] - y[q]); } };
  await juega(L, { semilla, mapa: dato('--mapa', 'estrecho'), siempre: A.includes('--siempre'), tope: hasta * 60 + 1, mira }); for (const q in cuando) cuando[q].push(c[q] ?? null);
}
console.log(`${a} contra ${contra}, ${n} partidas hasta los ${hasta}:00${A.includes('--siempre') ? ', sin leyes' : ''}`);
console.log(`  permiso de cruzar: mediana ${mm(mediana(cuando.ast))} · cuatro pesqueros: ${mm(mediana(cuando.p4))} (${cuando.p4.filter((v) => v != null).length} de ${n}) · el faro: ${mm(mediana(cuando.faro))} (${cuando.faro.filter((v) => v != null).length} de ${n})`);
for (const m of M) console.log(`  a los ${String(m).padStart(2)}:00  juntó ${med(S[m].junta) >= 0 ? '+' : ''}${med(S[m].junta).toFixed(0)}   tropa ${med(S[m].pesa) >= 0 ? '+' : ''}${med(S[m].pesa).toFixed(0)}   obreros ${med(S[m].obr) >= 0 ? '+' : ''}${med(S[m].obr).toFixed(1)}   etapa ${med(S[m].et) >= 0 ? '+' : ''}${med(S[m].et).toFixed(2)}   pueblos ${med(S[m].pue) >= 0 ? '+' : ''}${med(S[m].pue).toFixed(2)}`);
