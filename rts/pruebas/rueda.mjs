/**
 * La flota: quién le gana a quién, por el mismo valor de cada lado (plan/AGUA.md, parte 2). Es la prueba de la rueda, como contras.mjs lo es de la tierra: Escolta a Submarino, Submarino a Crucero, Crucero a Escolta.
 *  - en mar abierto: los tres barcos entre ellos y con las Naves, de los dos lados, para que no cuente quién va primero
 *  - en la orilla: tropa plantada a 14 metros del agua contra barcos que se arriman; las defensas, por lo mismo que cuestan; y el Astillero
 * `--medidas`: las tablas enteras, con más peleas · `--n 8`: cuántas semillas por cruce
 */
import { Partida, vale, resumen } from './base.mjs';
import { F, T, UNI, EDI } from '../src/nucleo/datos.js';
import { mar } from './campo.mjs';
const A = process.argv, MIDE = A.includes('--medidas'), S = A.includes('--n') ? +A[A.indexOf('--n') + 1] : MIDE ? 8 : 4, COSTA = -30, abierto = mar(), orilla = mar({ costa: COSTA });
export const cuantos = (k, V) => Math.max(1, Math.round(V / F.precio[T[k]])), BARCOS = ['esc', 'sub', 'cru'];

/** Pelean hasta el final, o hasta `tope` segundos. `quieto`: el lado que espera plantado, con las defensas en su lugar. Devuelve cuánto dura y qué parte de la vida le queda a cada uno. */
export function pelea(L0, L1, semilla, { mapa = abierto, tope = 240, quieto = -1, lejos = 14 } = {}) {
  const P = new Partida({ mapa, semilla }), g = [[], []], seco = mapa !== abierto;
  [L0, L1].forEach((E, l) => { const s = l ? 1 : -1, tot = Object.values(E).reduce((a, b) => a + b, 0), ancho = Math.min(8, tot); let j = 0; for (const k in E) for (let c = 0; c < E[k]; c++, j++) { const edif = F.edif[T[k]], x = l === quieto ? COSTA - lejos - (edif ? F.radio[T[k]] : 0) - Math.floor(j / 8) * 5 : s * (seco ? 55 : 45) + Math.floor(j / 8) * 13 * s, z = ((j % 8) - (ancho - 1) / 2) * (edif ? 15 : l === quieto ? 6 : 10) + P.azar.entre(-1, 1); const i = P.crea(l, k, x, z, (-s * Math.PI) / 2); if (i < 0) throw new Error('no entra ' + k); g[l].push(i); } });
  const vive = (l) => g[l].filter((i) => P.vivo[i]), medio = (l) => { const V = vive(l); return { x: V.reduce((a, i) => a + P.x[i], 0) / V.length, z: V.reduce((a, i) => a + P.z[i], 0) / V.length }; };
  // el que manda va para donde está el otro; al que está escondido no lo ve nadie, pero se sabe por dónde anda: es una pelea, no una búsqueda
  const van = () => { for (const l of [0, 1]) if (vive(0).length && vive(1).length) { const ids = vive(l).filter((i) => !F.edif[P.tipo[i]] && !P.ord[i] && P.blanco[i] < 0); if (!ids.length) continue; if (l === quieto) P.orden(l, { q: 'guardia', ids }); else P.orden(l, { q: 'avanzar', ids, ...medio(1 - l) }); } };
  van(); let t0 = 0; while (P.t < tope && vive(0).length && vive(1).length) { P.paso(); if (!t0 && P.eventos.some((e) => e.q === 'tiro')) t0 = P.t; P.eventos.length = 0; if (P.n % 60 === 0) van(); }
  const queda = (l) => g[l].reduce((x, i) => x + (P.vivo[i] ? P.hp[i] / P.hpMax[i] : 0), 0) / g[l].length; return { t: P.t - t0, a: queda(0), b: queda(1), fin: !vive(0).length || !vive(1).length, P };
}
const medio = (L) => L.sort((a, b) => a - b)[L.length >> 1], tropa = (e, V) => (typeof e === 'string' ? { [e]: cuantos(e, V) } : e);
/** En mar abierto, de los dos lados. Lo que le queda a `a` menos lo que le queda a `b`, en %, y cuánto dura. */
export function cruce(a, b, V = 1600, n = S) { let x = 0; const t = []; for (let s = 1; s <= n; s++) { const p = pelea(tropa(a, V), tropa(b, V), s), q = pelea(tropa(b, V), tropa(a, V), s + 50); x += p.a - p.b + q.b - q.a; t.push(p.t, q.t); } return [Math.round((50 * x) / n), Math.round(medio(t))]; }
/** Desde la orilla: `tierra` plantada, `barcos` que se arriman. Más de cero, gana la tierra. */
export function costa(tierra, barcos, V = 1100, n = S, o = {}) { let x = 0; const t = []; for (let s = 1; s <= n; s++) { const p = pelea(tropa(tierra, V), tropa(barcos, V), s, { mapa: orilla, quieto: 0, ...o }); x += p.a - p.b; t.push(p.t); } return [Math.round((100 * x) / n), Math.round(medio(t))]; }

if (process.argv[1]?.endsWith('rueda.mjs')) {
  const dice = ([x, t]) => `${x} (${t} s)`;
  const es = cruce('esc', 'sub'), sc = cruce('sub', 'cru'), ce = cruce('cru', 'esc');
  vale(es[0] > 25 && sc[0] > 25 && ce[0] > 25, `la rueda, por 1.600 de cada lado: Escolta a Submarino ${dice(es)}, Submarino a Crucero ${dice(sc)}, Crucero a Escolta ${dice(ce)}`);
  const en = cruce('esc', 'nav'), ns = cruce('nav', 'sub'), nc = cruce('nav', 'cru');
  vale(en[0] > 25 && ns[0] > 60 && nc[0] > 60, `la Escolta es la única que baja Naves: ${dice(en)}; la Nave les gana al Submarino, ${dice(ns)}, y al Crucero, ${dice(nc)}`);
  const L = ['tan', 'at', 'art', 'fus', 'exp'], fila = {}; for (const k of L) fila[k] = ['esc', 'cru'].map((b) => costa(k, b)); console.log('  desde la playa, 1.100 por lado (más de cero, gana la tierra):  ' + L.map((k) => `${k}: Escolta ${dice(fila[k][0])}, Crucero ${dice(fila[k][1])}`).join(' · '));
  vale(fila.tan[0][0] > 25 && fila.art[1][0] > 0, `la Escolta no puede con los Tanques de la playa y la Artillería le gana al Crucero`);
  vale(fila.tan[1][0] < -40 && fila.at[1][0] < -40, `el Crucero castiga la costa: a Tanques y Antitanques les gana desde afuera de su alcance`);
  const D = [['nido', 2], ['canon', 2], ['anti', 2], ['astillero', 1]].map(([k, n]) => [k, n, ['esc', 'cru', 'sub'].map((b) => costa({ [k]: n }, b, F.precio[T[k]] * n, Math.max(2, S >> 1), { lejos: 6 }))]); for (const [k, n, r] of D) console.log(`  ${n} ${EDI[k].n}, contra la misma plata en Escoltas ${dice(r[0])}, Cruceros ${dice(r[1])}, Submarinos ${dice(r[2])}`);
  vale(D[0][2][0][0] > 0 && D[1][2][0][0] > 0, `dos Nidos o dos Cañones frenan a las Escoltas por la misma plata`);
  if (MIDE) for (const V of [540, 1100, 2400]) console.log(`  con ${V} de cada lado: ` + [['esc', 'sub'], ['sub', 'cru'], ['cru', 'esc'], ['esc', 'nav']].map(([a, b]) => `${UNI[a].n} a ${UNI[b].n} ${dice(cruce(a, b, V))}`).join(', '));
  resumen('rueda');
}
