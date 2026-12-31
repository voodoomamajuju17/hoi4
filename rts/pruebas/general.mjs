/**
 * El general de la computadora: qué hace con la tropa. Que se retire cuando ya no hay cómo volver, que conteste a las naves, que salga a molestar, y que una sola unidad dando vueltas no le pare ni la base ni la tropa.
 * Lo de la base y la partida entera está en estratega.mjs.
 */
import { Partida, estepa, vale, resumen } from './base.mjs';
import { F, T } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, arma = (mapa, semilla, a, b) => { const P = new Partida({ mapa, semilla, modo: 'base' }).arranca(); if (a) P.computadora(0, { nivel: a }); if (b) P.computadora(1, { nivel: b }); return P; }, juega = (P, tope, cada) => { while (!P.fin && P.t < tope) { P.paso(); P.eventos.length = 0; cada?.(); } };

/* se retira cuando ya no hay cómo volver, pasados los 25:00 y no siempre a la misma hora; con pelea pareja sigue */
{
  const horas = [1, 2, 3, 4].map((s) => { const Q = arma(estepa(1), s, 0, 2), c = Q.ias[0]; juega(Q, 5); Q.fuerza = (b, x) => (x === undefined ? (b ? 1000 : 2000) : 0); Q.seRinde = (b) => { Q.fin = { gana: 1 - b, por: 'rinde' }; }; for (const p of Q.pueblos) Q.bando[p] = 0; for (let k = 0; k < 6; k++) Q.crea(0, 'obr', Q.x[Q.edis[0][0]] - 20, k * 3); let t = 1200; for (; t < 2700 && !Q.fin; t++) { Q.t = t; c.mira(); c.m.obr = [0, 0, 0, 0]; c.piensa(1); } return t; });
  vale(horas.every((t) => t > 1500 && t < 2160) && new Set(horas).size >= 3, `arrinconada se retira, y no siempre a la misma hora: ${horas.map(mm).join(', ')}`);
  const Q = arma(estepa(1), 1, 0, 2), c = Q.ias[0]; juega(Q, 5); Q.fuerza = (b, x) => (x === undefined ? 1000 : 0); for (const p of Q.pueblos) Q.bando[p] = 0; for (let t = 1200; t < 2700; t++) { Q.t = t; c.mira(); c.m.obr = [0, 0, 0, 0]; c.piensa(1); } vale(!Q.fin, 'sin pueblos pero con la tropa pareja, no se retira');
  const mas = [1, 2, 3, 4].map((s) => { const Q = arma(estepa(1), s, 0, 2), c = Q.ias[0]; juega(Q, 5); Q.fuerza = (b, x) => (x === undefined ? (b ? 1000 : 2000) : 0); Q.seRinde = (b) => { Q.fin = { gana: 1 - b, por: 'rinde' }; }; for (const p of Q.pueblos) Q.bando[p] = 0; for (let k = 0; k < 6; k++) Q.crea(1, 'obr', Q.x[Q.edis[1][0]] + 20, k * 3); let t = 1200; for (; t < 3000 && !Q.fin; t++) { Q.t = t; c.mira(); c.m.obr = [0, 0, 0, 0]; c.piensa(1); } return { t, porfia: c.m.harta + c.m.porfia }; });
  vale(mas.every((x) => x.t > x.porfia && x.t < x.porfia + 330), `arrinconada pero con más obreros que el otro sigue diez minutos más, y se retira a los ${mas.map((x) => mm(x.t)).join(', ')}`);
}
/* lo que ve de naves lo contesta con lo que tira para arriba; y sale a molestar lo suelto aunque no tenga la mayoría de los pueblos */
{
  const Q = arma(estepa(1), 9, 2, 0); juega(Q, 660); const c = Q.ias[0], x = Q.x[Q.edis[1][0]], z = Q.z[Q.edis[1][0]]; Q.eco[0].et = Math.max(3, Q.eco[0].et); c.mira(); c.contra(); const antes = { ...c.quiere }, N = [0, 1, 2, 3].map((k) => Q.crea(1, 'nav', x + 10, z - 20 + k * 10)); c.mira(); c.contra(); const con = { ...c.quiere }; vale(con.at + con.fus > (antes.at + antes.fus) * 1.2 && con.art < antes.art, `contra cuatro naves, la parte de antitanques y fusileros pasa de ${(100 * (antes.at + antes.fus)).toFixed(0)} a ${(100 * (con.at + con.fus)).toFixed(0)} %`);
  for (const i of N) Q.mata(i); const d = Q.crea(1, 'deposito', x - 110, z + 10); c.mira(); const G = c.suelto(1500, x - 260, z); vale(G && Math.hypot(G.x - Q.x[d], G.z - Q.z[d]) < 1 && G.corta, 'para la salida corta elige el Depósito que está lejos de los cañones, y no lo de adentro');
}
/* dos naves arriba de la base no traen de vuelta al grueso: se ocupan los que tiran para arriba. Dos tanques, sí. En el grueso van cuatro antiaéreos puestos a mano, para que siempre haya de los que tiran para arriba. Antes con dos naves alcanzaba para tener a la tropa del Difícil atada a su casa toda la partida */
{
  const prueba = (k) => {
    const Q = arma(estepa(1), 9, 3, 0); juega(Q, 700); const c = Q.ias[0], x = Q.x[Q.edis[0][0]], z = Q.z[Q.edis[0][0]]; c.mira(); for (const e of [...Q.edis[1]]) if (Q.tipo[e] !== T.centro) Q.mata(e); const L = [0, 1, 2].map((i) => Q.crea(0, 'tan', 0, i * 8 - 8, 1.57)), A = [0, 1, 2, 3].map((i) => Q.crea(0, 'aer', -8, i * 5 - 8, 1.57)); for (const i of [...L, ...A]) c.de.set(i, { gen: Q.gen[i], sq: c.main, lleg: true, cura: -1, o: '', t: -99 });
    for (let i = 0; i < 4; i++) Q.crea(1, 'tan', Q.x[Q.edis[1][0]] + 22, i * 7 - 10, -1.57); c.aguanta(c.main, 0, 0); c.m.pideBase = 99; const N = [-1, 1].map((s) => Q.crea(1, k, x + 26, z + s * 14, -1.57)); for (const i of N) Q.hp[i] = Q.hpMax[i] = 1e5; Q.hpMax[N[0]] = Q.hpMax[N[1]] = 1e5; for (const i of N) Q.orden(1, { q: 'guardia', ids: [i] }); let vuelve = 0, n = 0; juega(Q, 745, () => { if (Q.n % 20) return; n++; if (c.main.T?.cuida || (c.main.st === 'aguanta' && c.main.dentro)) vuelve++; }); let arriba = 0; for (const i of c.ej) if (Q.vivo[i] && (Q.tipo[i] === T.fus || Q.tipo[i] === T.aer) && !c.de.get(i)?.sq) arriba += c.vale(i); return { vuelve: vuelve / n, arriba, lejos: Math.min(...L.filter((i) => Q.vivo[i]).map((i) => Math.hypot(Q.x[i] - x, Q.z[i] - z))) };
  }, a = prueba('nav'), t = prueba('tan');
  vale(a.vuelve === 0 && a.arriba >= 300 && a.lejos > 120, `con dos naves encima de la base, el grueso no vuelve (${(100 * a.vuelve).toFixed(0)} % del rato) y se quedan en casa ${a.arriba.toFixed(0)} de los que tiran para arriba`); vale(t.vuelve > 0.4, `con dos tanques sí vuelve (${(100 * t.vuelve).toFixed(0)} % del rato)`);
}
/* un explorador dando vueltas por la base (que no tira: acá se mira nada más el susto): se sigue construyendo y repartiendo gente, y la tropa entera no sale a correrlo */
{
  const da = (con) => {
    const Q = arma(estepa(1), 12, 2, 0); juega(Q, 420); const c = Q.ias[0], B = Q.edis[0].find((e) => Q.tipo[e] === T.centro), x = Q.x[B], z = Q.z[B], i = con ? Q.crea(1, 'exp', x + 40, z + 34) : -1; if (con) Q.hp[i] = Q.hpMax[i] = 1e6; let k = 0, corre = 0, n = 0; const e0 = Q.edis[0].length + c.W.length;
    juega(Q, 600, () => { if (con) Q.cd[i] = 99; if (con && Q.n % 60 === 0) { const a = (k++ * Math.PI) / 3; Q.orden(1, { q: 'mover', ids: [i], x: x + 45 * Math.cos(a), z: z + 45 * Math.sin(a) }); } if (Q.n % 20 === 0) { n++; if (c.main.ids.length > 2 && (c.main.T?.cuida || c.main.foco)) corre++; } }); c.mira(); return { corre: corre / n, crece: Q.edis[0].length + c.W.length - e0 };
  }, solo = da(false), con = da(true);
  vale(con.corre < 0.1, `un explorador da vueltas tres minutos por la base: el grueso lo corre el ${(100 * con.corre).toFixed(0)} % del rato`); vale(con.crece >= 0.7 * solo.crece, `y mientras tanto suma ${con.crece} entre edificios y obreros; sin él, ${solo.crece}`);
}
/* a los pueblos que quedan a mitad de camino, de a dos */
{
  let solos = 0, pares = 0; for (const s of [21, 22, 23]) { const Q = arma(estepa(1), s, 2, 2); juega(Q, 270, () => { if (Q.n % 40) return; for (const c of Q.ias) for (const q of c.sqs) if (q.n === 'partida' && q.T?.pt !== undefined && c.adel(Q.x[q.T.pt], Q.z[q.T.pt]) > c.m.lejos * c.largo && !(q.ids.length === 1 && Q.tipo[q.ids[0]] === T.exp)) { if (!q.v1) { q.v1 = 1; if (q.ids.length > 1) pares++; else solos++; } } }); } vale(pares >= 2 && !solos, `a los pueblos del medio salieron ${pares} parejas y ${solos} a pie solos`);
}
resumen('general');
