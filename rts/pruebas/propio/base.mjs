/**
 * Lo que se le pide igual a cada facción que ya tiene su ventaja en la lista (nucleo/propio/index.js): que tiene todo lo de la base, que la partida hace los números de su hoja, y que la ficha, los botones, la tarjeta del inicio, la guía y los consejos los dicen.
 * La usa la prueba de cada una (EFE.mjs, NRE.mjs…), que pone sus números a mano: si alguien mueve la tabla de ventajas.js sin tocar la hoja y la tarjeta, salta acá.
 *   suya('EFE', { hechos: { tan: { hp: 1495 } }, tarjeta: ['1.495'], ventaja: ['Tus Tanques aguantan 30 % más y suben de grado antes.'], dice: { tan: 'Aguanta 30 % más que lo común.' } })
 *   hechos    por cada cosa: `hp dmg v` como los dice la ficha y los hace el núcleo; `$` [comida, chatarra, litio]; `t` segundos; `grado` [veterano, élite], en lo que vale lo roto
 *   tarjeta   lo que tienen que decir sus tres líneas · `ventaja`: todo lo que hace mejor, como lo dicen el escudo y el consejo · `dice`: la frase de una cosa · `iguales`: cosas que son como las de todas
 * Lo que una ley con poder le agregue no molesta: sólo se mira que no le falte nada de lo de todas.
 */
import { vale as anota, estepa } from '../base.mjs'; import { Partida } from '../../src/nucleo/partida.js'; import '../../src/nucleo/estratega.js'; import { T, UNI, EDI, MEJORAS, F, GALON } from '../../src/nucleo/datos.js'; import { empuje } from '../../src/nucleo/combate.js';
import { LEYES } from '../../src/nucleo/propio/index.js'; import { COMUN } from '../../src/nucleo/propio/comun.js'; import { VENTAJA } from '../../src/nucleo/propio/ventajas.js'; import { FACCIONES } from '../../src/facciones/index.js';
import { suFicha, suVentaja, suVentajaDel, dicho, veces } from '../../src/mando/ventaja.js'; import { CONSEJOS } from '../../src/mando/consejos.js'; import { PASOS } from '../../src/mando/guia.js';

const vale = (si, t, por = '') => anota(si, si || !por ? t : `${t} → ${por}`);
const M = estepa(1), TODO = [...Object.keys(UNI), ...Object.keys(EDI), ...Object.keys(MEJORAS), 'etapa'], RES = ['c', 'h', 'l'], cerca = (a, b, e) => Math.abs(a - b) <= e;
const arma = (fac, et = 3) => { const P = new Partida({ mapa: M, semilla: 5, bandos: [{ fac }, { fac: fac === 'EFE' ? 'NRE' : 'EFE' }], modo: 'base', propio: 1 }).arranca({ caja: { c: 9000, h: 9000, l: 9000 } }); P.eco[0].et = P.eco[1].et = et; return P; };

export function suya(s, { hechos = {}, tarjeta = [], ventaja = [], dice = {}, iguales = [] }) {
  const L = LEYES[s], P = arma(s), N = arma('XXX');
  /* lo de la base */
  { const mal = []; for (const et of [1, 2, 3, 4]) { const A = arma(s, et), C = arma('XXX', et); for (const k of TODO) { const a = L.cosa(A, 0, k), c = COMUN.cosa(C, 0, k); if (c && (!a || a.et > c.et || a.verbo)) mal.push(`${k} en la etapa ${et}`); } } vale(!mal.length, `${s} tiene todo lo de la base: infantería, mecanizado, tanques, artillería, naves, edificios y mejoras`, mal.slice(0, 5).join(', ')); }
  vale(L.ventaja === VENTAJA[s] && L.clave === s, `${s} juega con su ventaja puesta`);
  /* los números: lo que hace el núcleo y lo que dice la ficha */
  for (const [k, q] of Object.entries(hechos)) {
    const mal = [], f = T[k] === undefined ? null : suFicha(P, 0, T[k]), c = L.cosa(P, 0, k), i = f && (!F.edif[T[k]] || F.arma[T[k]]) ? P.crea(0, k, -40, 100) : -1, j = i >= 0 ? N.crea(0, k, -40, 100) : -1, mide = (n, da, va, e = 0.5) => { if (!cerca(da, va, e)) mal.push(`${n} ${da} y va ${va}`); };
    if (q.hp) { mide('ficha: vida', f.hp, q.hp); if (i >= 0) mide('vida', P.hpMax[i] / N.hpMax[j] * F.hp[T[k]], q.hp, 0.6); } if (q.dmg) { mide('ficha: daño', f.dmg, q.dmg); mide('daño', empuje(P, i) / empuje(N, j) * F.dmg[T[k]], q.dmg, 0.6); } if (q.v) { mide('ficha: paso', f.v, q.v, 0.01); mide('paso', L.ventaja.anda[T[k]] * UNI[k].v, q.v, 0.06); }
    if (q.$) RES.forEach((r, n) => mide('precio', c.$[r], q.$[n], 0)); if (q.t) mide('tiempo', c.t, q.t, 0.01); if (q.grado) { const g = L.ventaja.grado[T[k]] ?? GALON; mide('veterano', g.uno * F.precio[T[k]], q.grado[0], 0); mide('élite', g.dos * F.precio[T[k]], q.grado[1], 0); }
    vale(!mal.length, `${s}, ${k}: ${Object.entries(q).map(([n, v]) => `${n} ${v}`).join(' · ')}, y lo dice la ficha`, mal.join(' | '));
  }
  for (const k of iguales) vale(!Object.keys(veces(P, 0, k)).length && dicho(P, 0, k) === '', `${s}, ${k}: como el de todas, y no dice otra cosa`, JSON.stringify(veces(P, 0, k)));
  /* lo que se lee */
  for (const [k, t] of Object.entries(dice)) vale(dicho(P, 0, k) === t, `${s}, el cartel de ${k}: «${t}»`, dicho(P, 0, k));
  const V = suVentaja(P, 0); vale(V.join() === ventaja.join(), `${s}, lo que hace mejor: «${ventaja.join(' ')}»`, V.join(' ')); vale(!/\b(tus?|te)\b/i.test(suVentajaDel(P, 0).join(' ')), 'y visto del otro lado, habla de él', suVentajaDel(P, 0).join(' '));
  const X = FACCIONES[s], J = X.tarjeta.join(' '), falta = tarjeta.filter((t) => !J.includes(t)); vale(X.tarjeta.length === 3 && !falta.length, `${s}: la tarjeta del inicio, en tres líneas y con los mismos números`, falta.join(', ')); vale(!/no tiene|no puede|todavía|próximamente|más adelante/i.test(`${J}${X.unica}${X.quienes ?? ''}`), 'y no cuenta lo que le falta ni promete nada', J);
  /* la guía y los consejos, mirando ocho minutos de la computadora */
  { const Q = new Partida({ mapa: M, semilla: 5, bandos: [{ fac: s }, { fac: s === 'EFE' ? 'NRE' : 'EFE' }], modo: 'base', propio: 1 }).arranca(); for (const b of [0, 1]) Q.computadora(b, { nivel: 2 }); const textos = new Set(), guia = PASOS.filter((p) => !p.si || p.si(Q, 0)), dio = new Set(), hechosDe = new Set();
    while (Q.t < 480 && !Q.fin) { Q.paso(); Q.eventos.length = 0; if (Q.n % 40) continue; for (const c of CONSEJOS) { const d = c.mira(Q, 0); if (d) { dio.add(c.k); textos.add(`${d.t} ${d.va?.[0] ?? ''} ${d.pista ?? ''}`); } } for (const p of guia) if (p.listo(Q, 0)) hechosDe.add(p.k); else { textos.add(p.c(Q, 0)); if (p.anda?.(Q, 0)) textos.add(p.en(Q, 0)); } }
    const malos = [...textos].filter((t) => !t || /undefined|NaN|null|\[object|Infinity/.test(t)); vale(guia.length === PASOS.length && dio.has('suya') && !malos.length && hechosDe.size >= PASOS.length - 1, `${s}: la guía tiene los ${PASOS.length} pasos, los consejos salen, y uno cuenta lo suyo (${textos.size} textos)`, `pasos ${guia.length}, cumplidos ${[...hechosDe]}, consejos ${[...dio]}; ${malos.slice(0, 3).join(' | ')}`); }
}
