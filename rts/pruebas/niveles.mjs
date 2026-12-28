/** Que los niveles digan la verdad: una persona que juega simple (atacar de frente, o plantarse a mitad de camino y rematar) le gana a Fácil, pelea parejo con Normal y sufre con Difícil. Y que la tropa no se quede mirando. */
import { Partida, estepa, vale, resumen } from './base.mjs';
import { despliega } from '../src/despliegue.js';
import { reparto } from '../src/mando/fichas.js';
import { Azar } from '../src/nucleo/azar.js';
const S = 16, N = 16, M = estepa(1);
const medio = (P, b) => { let x = 0, z = 0; const n = P.cuantas[b]; for (let k = 0; k < n; k++) { const i = P.lista[b][k]; x += P.x[i] / n; z += P.z[i] / n; } return { x, z }; };
const persona = {
  ataca: (P, L, m) => { const e = medio(P, 1); if (!m.ya || (P.n % 200 === 0 && L.filter((i) => !P.ord[i] && P.blanco[i] < 0).length > L.length / 2)) { m.ya = 1; P.orden(0, { q: 'avanzar', ids: L, x: e.x, z: e.z }); } },
  espera: (P, L, m) => { const e = medio(P, 1); if (!m.ya) { m.ya = 1; const a = medio(P, 0); P.orden(0, { q: 'avanzar', ids: L, x: a.x + (e.x - a.x) * 0.3, z: a.z + (e.z - a.z) * 0.3 }); } else if (P.t > 90 && P.n % 100 === 0) { const l = L.filter((i) => !P.ord[i] && P.blanco[i] < 0); if (l.length > L.length * 0.4) P.orden(0, { q: 'avanzar', ids: l, x: e.x, z: e.z }); } },
};
const ocio = { mira: 0, todo: 0 };
function juega(nivel, como, s) {
  const az = new Azar(s * 7919), P = new Partida({ mapa: M, semilla: s * 31 }), crea = P.crea, m = {}; P.crea = function (b, t, x, z, g) { return crea.call(this, b, t, x + az.entre(-2.5, 2.5), z + az.entre(-2.5, 2.5), g); };   // un poco corridas: si no, todas las batallas salen iguales
  for (const b of [0, 1]) despliega(P, b, reparto(N)); P.computadora(1, { nivel }); let desde = 0;
  while (!P.fin && P.t < 600) {
    if (P.n % 20 === 0) persona[como](P, [...P.lista[0].subarray(0, P.cuantas[0])], m); P.paso(); if (!desde && P.eventos.some((e) => e.q === 'tiro')) desde = P.t; P.eventos.length = 0;
    if (desde && P.t - desde > 10 && P.n % 10 === 0) for (let k = 0; k < P.cuantas[0]; k++) { const i = P.lista[0][k]; if (P.blanco[i] < 0) continue; ocio.todo++; if (P.estado[i] !== 2 && (P.marcha[i] === 0 || P.marcha[i] === 3)) ocio.mira++; }
  }
  return P.fin?.gana === 0;
}
const suma = (nivel) => { let g = 0; for (const como of ['ataca', 'espera']) for (let s = 1; s <= S; s++) if (juega(nivel, como, s)) g++; return g; };
const f = suma(1), n = suma(2), d = suma(3), T = 2 * S;
vale(f >= T * 0.85, `Fácil: jugando simple se gana ${f} de ${T}`); vale(n >= T * 0.3 && n <= T * 0.85, `Normal: ${n} de ${T}`); vale(d <= T * 0.35, `Difícil: ${d} de ${T}`);
const o = ocio.mira / ocio.todo; vale(o < 0.1, `en plena pelea, los que tienen blanco pero ni tiran ni se acercan son el ${(o * 100).toFixed(0)} %`); resumen('niveles');
