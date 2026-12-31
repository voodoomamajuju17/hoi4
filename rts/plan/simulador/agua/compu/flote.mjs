/** Quién queda a flote más de la cuenta: node flote.mjs --a ASC --b COMUN --semilla 6 [--siempre] [--tope 14] [--mas 60] */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, mas = +dato('--mas', 60);
const { T, TIPOS } = await import('../../../../src/nucleo/datos.js'); const fl = new Map();
const mira = (P) => { if (P.n % 20) return; for (const b of [0, 1]) { const E = P.ias.find((c) => c.bando === b); for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!P.flota[i]) { fl.delete(i); continue; } const n = (fl.get(i) ?? 0) + 1; fl.set(i, n);
  if (n >= mas && n % 10 === 0) { const u = E.de.get(i), q = u?.sq; console.log(`${mm(P.t)} bando ${b} ${TIPOS[P.tipo[i]]} #${i} lleva ${n} s a flote en (${P.x[i].toFixed(0)}, ${P.z[i].toFixed(0)}) ord ${P.ord[i]} va a (${P.dx?.[i]?.toFixed?.(0)}, ${P.dz?.[i]?.toFixed?.(0)}) grupo ${q?.n} st ${q?.st} T ${JSON.stringify(q?.T)?.slice(0, 120)} oficio ${P.oficio[i]} u.o ${u?.o}`); } } } };
const r = await juega([dato('--a', 'ASC'), dato('--b', 'COMUN')], { semilla: +dato('--semilla', 6), mapa: 'estrecho', siempre: A.includes('--siempre'), tope: 60 * +dato('--tope', 14), mira });
console.log(JSON.stringify(r.mar));
