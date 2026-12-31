/** La vida de una unidad, cada 5 s: node sigue.mjs --id 22 --desde 600 --hasta 760 --a ASC --b COMUN --semilla 6 */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, id = +dato('--id', 22), d = +dato('--desde', 0), h = +dato('--hasta', 840);
const { T, TIPOS } = await import('../../../../src/nucleo/datos.js'); let puesto = false;
const mira = (P) => { if (!puesto) { puesto = true; const o = P.orden; P.orden = (b, q) => { const si = o.call(P, b, q); if (P.t >= d && (q.ids?.includes(id) || q.q === 'construir')) console.log(`${mm(P.t)}   orden ${JSON.stringify(q).slice(0, 160)} → ${si}`); return si; }; }
  if (P.t < d || P.n % 100) return; const i = id; console.log(`${mm(P.t)} ${TIPOS[P.tipo[i]]} vivo ${P.vivo[i]} (${P.x[i].toFixed(0)}, ${P.z[i].toFixed(0)}) flota ${P.flota[i]} ord ${P.ord[i]} oficio ${P.oficio[i]} tarea ${P.tarea[i]} campo ${P.campoDe_[i]} susto ${(P.susto[i] - P.t).toFixed(0)} freno ${P.freno[i].toFixed(2)} carga ${P.carga[i].toFixed(0)}`); };
await juega([dato('--a', 'ASC'), dato('--b', 'COMUN')], { semilla: +dato('--semilla', 6), mapa: 'estrecho', siempre: A.includes('--siempre'), tope: h, mira });
