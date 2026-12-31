/** Qué hay del otro bando cerca del faro cuando alguien cruza: node isla.mjs --a COMUN --b ZJP --semilla 1 --desde 1600 --hasta 1700 */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, d = +dato('--desde', 0), h = +dato('--hasta', 3600), yo = +dato('--yo', 0);
const { T, TIPOS, F } = await import('../../../../src/nucleo/datos.js');
const mira = (P) => { if (P.t < d || P.n % 200) return; const E = P.ias.find((c) => c.bando === yo), o = 1 - yo, [p] = [...E.lejanas.keys()], L = [];
  for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], r = Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]); if (r < 170 && TIPOS[P.tipo[i]] !== 'pesq') L.push(`${TIPOS[P.tipo[i]]}@${Math.round(r)}${P.flota[i] ? 'f' : E.mar.tierra[P.nav.celdaDe(P.x[i], P.z[i])] ? 'i' : ''}`); }
  const ed = P.edis[o].filter((e) => Math.hypot(P.x[e] - P.x[p], P.z[e] - P.z[p]) < 120).map((e) => `${TIPOS[P.tipo[e]]}@${Math.round(Math.hypot(P.x[e] - P.x[p], P.z[e] - P.z[p]))}`);
  const mios = []; for (let a = 0; a < P.cuantas[yo]; a++) { const i = P.lista[yo][a], r = Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]); if (r < 170 && TIPOS[P.tipo[i]] !== 'pesq' && TIPOS[P.tipo[i]] !== 'obr') mios.push(`${TIPOS[P.tipo[i]]}@${Math.round(r)}${P.flota[i] ? 'f' : ''}`); }
  console.log(`${mm(P.t)} faro de ${P.bando[p]} · hayQue75 ${Math.round(E.hayQue(P.x[p], P.z[p], 75))} hayQue90 ${Math.round(E.hayQue(P.x[p], P.z[p]))} pide ${Math.round(E.mar.pide(p))} · suyos: ${L.join(' ')} · edif: ${ed.join(' ')} · míos: ${mios.join(' ')}`); };
await juega([dato('--a', 'COMUN'), dato('--b', 'ZJP')], { semilla: +dato('--semilla', 1), mapa: 'estrecho', siempre: A.includes('--siempre'), tope: h, mira });
