/** Quién le gana a quién, por la misma plata. El signo tiene que ser el del simulador del plan (los casi empates no cuentan). */
import { Partida, TIPOS, vale, resumen } from './base.mjs';
import { UNI } from '../src/nucleo/datos.js';
import { llano } from './campo.mjs';
// plan/simulador/combate.mjs con 4500 créditos: valor que le queda a la fila menos el de la columna, en %
const PLAN = { fus: [0, 88, -66, -69, -63, 93], at: [-88, 0, -23, 82, -61, 95], exp: [64, 22, 0, -95, 70, 50], tan: [70, -82, 95, 0, 81, -100], art: [65, 42, -71, -82, 0, -100], nav: [-93, -95, -51, 100, 100, 0] };
const V = 4500, S = 4, M = llano(), n = (k) => Math.max(1, Math.round(V / UNI[k].$));
function duelo(a, b, semilla) {
  const P = new Partida({ mapa: M, semilla }), g = [[], []]; [a, b].forEach((k, l) => { for (let j = 0; j < n(k); j++) g[l].push(P.crea(l, k, (l ? 1 : -1) * (55 + (UNI[k].ran > 40 ? 18 : 0)), ((j * 7.3) % 60) - 30, l ? -Math.PI / 2 : Math.PI / 2)); });
  const van = () => { for (const l of [0, 1]) if (P.cuantas[0] && P.cuantas[1]) P.orden(l, { q: 'avanzar', ids: P.lista[l].slice(0, P.cuantas[l]), x: P.x[P.lista[1 - l][0]], z: P.z[P.lista[1 - l][0]] }); };
  van(); while (P.t < 120 && !P.fin) { P.paso(); if (P.n % 300 === 0) van(); } const queda = (l) => g[l].reduce((x, i) => x + (P.vivo[i] ? P.hp[i] / P.hpMax[i] : 0), 0) / g[l].length; return queda(0) - queda(1);
}
console.log(`       ${TIPOS.join('    ')}`); const malos = [], R = {};
for (const a of TIPOS) for (const b of TIPOS) if (a < b) { let x = 0; for (let s = 1; s <= S; s++) x += duelo(a, b, s) - duelo(b, a, s + 50); R[a + b] = x = Math.round((50 * x) / S); R[b + a] = -x; }
for (const a of TIPOS) { console.log(`  ${a}  ${TIPOS.map((b) => (a === b ? '·' : String(R[a + b])).padEnd(6)).join(' ')}`); TIPOS.forEach((b, j) => { if (a < b && Math.sign(R[a + b]) !== Math.sign(PLAN[a][j])) malos.push(`${a}-${b}: ${R[a + b]}, en el plan ${PLAN[a][j]}`); }); }
vale(!malos.length, malos.length ? malos.join('; ') : 'los 15 cruces mantienen el signo del plan'); resumen('contras');
