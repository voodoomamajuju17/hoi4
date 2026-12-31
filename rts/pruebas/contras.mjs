/**
 * Quién le gana a quién, por el mismo valor de cada lado: tienen que dar para el mismo lado que el simulador del plan. Y cuánto duran: el ritmo del combate sale de ahí.
 * Cada cruce se juega con los bandos cambiados, para que no cuente quién va primero.
 */
import { Partida, TIPOS, vale, resumen } from './base.mjs';
import { F, T } from '../src/nucleo/datos.js';
import { llano } from './campo.mjs';
const PELEAN = TIPOS.slice(0, 6), V = 2400, S = 4, M = llano();
// DISENO.md, sección 5: 2400 de costo por lado; lo que le queda a la fila menos lo que le queda a la columna, en %. El explorador contra la artillería cambió de signo con la cosecha nueva: llega a 22 m en vez de 28, y ahí adentro la artillería (que no tira a menos de 24) no le puede hacer nada. El Antitanque contra la Nave también: ya no le tira, para eso se vuelve Antiaéreo (DEFENSA.md)
const PLAN = { fus: [0, 92, 50, -31, -92, 94], at: [-92, 0, 54, 84, -87, -100], exp: [-50, -54, 0, -94, 20, -28], tan: [31, -84, 94, 0, 63, -100], art: [92, 87, -20, -63, 0, -100], nav: [-94, 100, 28, 100, 100, 0] };
/** Pelean hasta el final. Devuelve cuánto dura (desde el primer tiro) y qué parte de su vida le queda a cada uno. */
export function pelea(A, B, semilla, tope = 150) {
  const P = new Partida({ mapa: M, semilla }), g = [[], []]; [A, B].forEach((E, l) => { let j = 0; const s = l ? 1 : -1; for (const k in E) for (let c = 0; c < E[k]; c++, j++) g[l].push(P.crea(l, k, s * ((F.ran[T[k]] > 40 ? 62 : 48) + Math.floor(j / 12) * 4) + P.azar.entre(-2, 2), ((j % 12) - (Math.min(12, E[k]) - 1) / 2) * 4.5 + P.azar.entre(-1.5, 1.5), (-s * Math.PI) / 2)); });
  const medio = (l) => { let x = 0, z = 0; for (let a = 0; a < P.cuantas[l]; a++) { x += P.x[P.lista[l][a]] / P.cuantas[l]; z += P.z[P.lista[l][a]] / P.cuantas[l]; } return { x, z }; };
  const van = () => { for (const l of [0, 1]) if (P.cuantas[0] && P.cuantas[1]) { const ids = [...P.lista[l].subarray(0, P.cuantas[l])].filter((i) => !P.ord[i] && P.blanco[i] < 0); if (ids.length) P.orden(l, { q: 'avanzar', ids, ...medio(1 - l) }); } };
  van(); let t0 = 0; while (P.t < tope && !P.fin) { P.paso(); if (!t0 && P.eventos.some((e) => e.q === 'tiro')) t0 = P.t; P.eventos.length = 0; if (P.n % 60 === 0) van(); }
  const queda = (l) => g[l].reduce((x, i) => x + (P.vivo[i] ? P.hp[i] / P.hpMax[i] : 0), 0) / g[l].length; return { t: P.t - t0, a: queda(0), b: queda(1), fin: P.fin };
}
const n = (k) => Math.max(1, Math.round(V / F.precio[T[k]])), malos = [], R = {}, medio = (L) => L.sort((a, b) => a - b)[L.length >> 1];
for (const a of PELEAN) for (const b of PELEAN) if (a < b) { let x = 0; for (let s = 1; s <= S; s++) { const p = pelea({ [a]: n(a) }, { [b]: n(b) }, s), q = pelea({ [b]: n(b) }, { [a]: n(a) }, s + 50); x += p.a - p.b + q.b - q.a; } R[a + b] = x = Math.round((50 * x) / S); R[b + a] = -x; }
console.log(`       ${PELEAN.join('    ')}`); for (const a of PELEAN) { console.log(`  ${a}  ${PELEAN.map((b) => (a === b ? '·' : String(R[a + b])).padEnd(6)).join(' ')}`); PELEAN.forEach((b, j) => { if (a < b && Math.sign(R[a + b]) !== Math.sign(PLAN[a][j]) && (Math.abs(R[a + b]) > 15 || Math.abs(PLAN[a][j]) > 40)) malos.push(`${a}-${b}: ${R[a + b]}, en el plan ${PLAN[a][j]}`); }); }
vale(!malos.length, malos.length ? malos.join('; ') : 'los 15 cruces dan para el mismo lado que en el plan (un parejo de hasta 15 puede caer para cualquiera, si en el plan tampoco era claro)');
{ // el tanque: cuántos hacen falta
  const gana = (E) => { let g = 0; for (let s = 1; s <= 6; s++) { const p = s & 1 ? pelea({ tan: 1 }, E, s) : pelea(E, { tan: 1 }, s); g += (s & 1 ? p.a > p.b : p.b > p.a) ? 1 : 0; } return g; }, c = gana({ fus: 9 }), l = gana({ fus: 16 }), d = gana({ at: 2 }), q = gana({ at: 5 });
  vale(c >= 5 && l <= 1 && d >= 5 && q <= 1, `un tanque solo le gana a 9 fusileros (${c} de 6) y a 2 antitanques (${d}); pierde con 16 (${l}) y con 5 (${q})`);
}
{ // las defensas, por lo mismo que cuestan: un Cañón y un Nido paran a todos menos a la artillería y a la bestia
  const contra = (k, m) => { const P = new Partida({ mapa: M, semilla: 5 }), d = [P.crea(1, 'canon', 0, -6), P.crea(1, 'nido', 0, 6)], ids = Array.from({ length: m }, (_, j) => P.crea(0, k, -84, (j - (m - 1) / 2) * 4, 1.57)); while (P.t < 200 && P.edis[1].length && P.cuantas[0]) { if (P.n % 60 === 0) { const o = ids.filter((i) => P.vivo[i] && !P.ord[i] && P.blanco[i] < 0); if (o.length) P.orden(0, { q: 'avanzar', ids: o, x: 6, z: 0 }); } P.paso(); P.eventos.length = 0; } return P.edis[1].length ? 0 : 1; }, v = F.precio[T.canon] + F.precio[T.nido], L = ['fus', 'at', 'exp', 'tan', 'art', 'bes'].map((k) => [k, contra(k, Math.max(1, Math.round(v / F.precio[T[k]])))]);
  vale(L.map((q) => q[1]).join('') === '000011', `contra un Cañón y un Nido, por lo mismo que cuestan: ${L.map(([k, g]) => `${k} ${g ? 'los voltea' : 'no'}`).join(', ')}`);
}
const dura = (A) => medio(Array.from({ length: 9 }, (_, s) => pelea(A, A, s + 1).t)), t1 = dura({ tan: 1 }), t8 = dura({ fus: 3, at: 2, tan: 3 }), m8 = dura({ fus: 4, at: 2, exp: 1, tan: 1 });
vale(t1 >= 12 && t1 <= 20, `tanque contra tanque: ${t1.toFixed(1)} s (de 12 a 20)`); vale(t8 >= 30 && t8 <= 60 && m8 >= 30 && m8 <= 60, `ocho contra ocho: ${t8.toFixed(0)} s con tres tanques, ${m8.toFixed(0)} s con uno (de 30 a 60)`); resumen('contras');
