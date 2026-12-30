/**
 * El amague: la computadora común con tres exploradores que sólo se asoman a la casa de la otra y se vuelven apenas ven a alguien armado, o al avión. No tiran, no se pierden y salen 420: si con eso gana mucho más, la otra computadora se deja engañar.
 *   node pruebas/propio/amague.mjs FCU --n 20 --en con.txt           // con el amague; de a pares, la misma semilla de los dos lados
 *   node pruebas/propio/amague.mjs FCU --n 20 --sin --en sin.txt     // las mismas partidas sin nadie que se asome
 *   node pruebas/propio/amague.mjs COMUN --n 20 …                    // el control: a la común, la misma trampa
 *   --desde 1, la primera semilla · --que exp --cuantos 3, quiénes se asoman
 * No va con todas.mjs, porque veinte partidas son un cuarto de hora: ahí queda un caso corto, en FCU.mjs. Lo medido está en plan/facciones/EQUILIBRIO.md.
 */
import { fileURLToPath } from 'node:url'; import { appendFileSync, existsSync, readFileSync } from 'node:fs'; import { F, UNI } from '../../src/nucleo/datos.js'; import { juega } from '../../tools/cruces.mjs';

/** Los que se asoman a la casa de `u`. Los paga el otro apenas tiene con qué, desde los 3:20, y su computadora no los manda. Devuelve qué hacer en cada paso; `vueltas`: cuántas veces los corrieron. */
export function amaga(P, u, { que = 'exp', cuantos = 3 } = {}) {
  const o = 1 - u, B = P.mapa.bases[u], O = P.mapa.bases[o], E = P.ias.find((c) => c.bando === o), $ = UNI[que].$, D = Math.hypot(O.x - B.x, O.z - B.z), dx = (O.x - B.x) / D, dz = (O.z - B.z) / D, a = (m) => ({ x: B.x + dx * m, z: B.z + dz * m }), cerca = a(120), lejos = a(215), casa = a(D - 60); let G = [], puso = false, va = true;
  if (E) { const mira = E.mira.bind(E); E.mira = () => { mira(); for (let k = E.ej.length - 1; k >= 0; k--) if (G.includes(E.ej[k])) E.otros.push(...E.ej.splice(k, 1)); }; }
  const A = { vueltas: 0, quedan: () => G.length, paso() {
    if (P.n % 10) return; const S = P.eco[o], manda = (d) => P.orden(o, { q: 'mover', ids: G, ...d }); if (!puso && P.t >= 200 && ['c', 'h', 'l'].every((k) => S.r[k] >= $[k] * cuantos)) { puso = true; for (const k of ['c', 'h', 'l']) S.r[k] -= $[k] * cuantos; for (let n = 0; n < cuantos; n++) G.push(P.crea(o, que, O.x - dx * 40, O.z - dz * 40 + n * 4)); P._listas(); }
    G = G.filter((i) => P.vivo[i] && P.bando[i] === o); if (!G.length) return; const avion = (P.propio[u]?.envios?.length ?? 0) > 0; let d = 1e9; for (let n = 0; n < P.cuantas[u]; n++) { const i = P.lista[u][n]; if (F.arma[P.tipo[i]]) for (const j of G) d = Math.min(d, Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j])); }
    if (va && (d < 62 || avion)) { va = false; A.vueltas++; manda(lejos); } else if (!va && d > 140 && !avion) { va = true; manda(cerca); } else if (P.n % 60 === 0) manda(va ? cerca : d < 70 ? casa : lejos);
  } }; return A;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const L = process.argv.slice(2), dato = (k, v) => { const i = L.indexOf(`--${k}`); return i < 0 ? v : L[i + 1]; }, V = L[0]?.startsWith('--') || !L[0] ? 'FCU' : L[0], n = +dato('n', 20), desde = +dato('desde', 1), en = dato('en', ''), sin = L.includes('--sin'), ya = en && existsSync(en) ? readFileSync(en, 'utf8').split('\n') : [], mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let gana = 0, hay = 0;
  for (let k = 0; k < n; k++) {
    const semilla = desde + (k >> 1), u = k & 1, de = `${semilla}${u ? 'd' : 'i'}`, vieja = ya.find((r) => r.startsWith(`${de} `)); if (vieja) { gana += +vieja.split(' ')[1]; hay++; continue; } let A = null;
    const r = await juega(u ? ['COMUN', V] : [V, 'COMUN'], { semilla, mira: sin ? null : (P) => (A ??= amaga(P, u, { que: dato('que', 'exp'), cuantos: +dato('cuantos', 3) })).paso() }), p = r.gana < 0 ? 0.5 : r.gana === u ? 1 : 0; gana += p; hay++; const d = `${de} ${p} ${r.por} ${mm(r.t)}, los corrieron ${A?.vueltas ?? 0} veces`; console.log(d); if (en) appendFileSync(en, d + '\n');
  }
  console.log(`${V} ${sin ? 'sin' : 'con'} el amague: gana ${gana} de ${hay}`);
}
