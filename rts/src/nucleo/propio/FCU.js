/**
 * La Unión: no tiene ejército, tiene cuatro empresas y un solo auto. El lugar donde frena dice cuál firma: en campo abierto, Meridian tira soldados del cielo; al lado de un pueblo vacío, Halvorsen-Ito le pone precio; al lado de uno ajeno, Castellane le cierra la válvula. La plata la lleva Obsidian Ledger, y se ve.
 * Las reglas numeradas están en plan/facciones/FACCIONES.md, hoja FCU; acá van en el mismo orden y con sus números en `HOJA`.
 *
 * `P.propio[b]`: `envios`, lo que está cayendo: [{ k, n, x, z, hora, $ }] · `tanda`, desde qué hora sale la otra · `debe`, el sueldo que no alcanzó a pagar · `quiebra`, a qué hora se van todos; 0, hay con qué · `justo`, ya se avisó que no llega · `tilde`: 1, al terminar se van solos
 * `auto`: { p, gen, desde, solo, venta }: qué está cerrando (-1, nada), desde cuándo, desde qué hora no lo cuida nadie, y si está en venta: 1, ya lo sabe ella; 2, y también el dueño · `compra`: { p, hasta, $, de }: el pueblo que se está firmando (-1, ninguno), a qué hora es suyo, lo que se pagó y de quién era
 * `gasto`: { firmas, sueldos, valvula, compras }, para la hoja del final: lo que se pagó, lo que entró por las válvulas y cuántos pueblos compró.
 * De cada unidad: `marca` 1, contratada · `vence`, hasta qué hora se queda si no pasa nada.
 */
import { F, T, UNI, EDI, MEJORAS, BARCO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { quieta, conTiros, enCirculo, enTregua, TREGUA } from './reglas.js';
import { guardias } from '../edificios.js';
import { puede } from '../ordenes.js';
import { cuantosPueblos } from '../pueblos.js';
import * as Cuentas from '../cuentas.js';

const de = (...L) => Object.freeze(L);
export const HOJA = Object.freeze({
  obreros: 4 / 6, caja: 800 / 660, caro: 1.25, cae: 10, da: 0.5,                                       // qué parte de los obreros y de la caja de siempre · cuánto más caros los edificios, y en cuántos segundos caen
  tanda: 15, sombra: 6, cerca: 25, lote: de(0, 2, 5, 5, 5), maquinas: 2,                               // cada cuánto se contrata, lo que tarda en caer, a cuántos metros del auto o de un Centro · cuántos a pie en cada etapa, y desde cuál vienen máquinas
  firma: 0.6, sueldo: 0.13, plazo: 10, avisa: 20,                                                       // `sueldo`: el tornillo, qué parte del precio por minuto · segundos sin plata hasta que se van, y a cuántos de irse se avisa
  vacio: 200, sube: 150, ajeno: 300, compra: 10, valvula: 0.5, solo: 20, guardia: 24,                  // lo que sale un pueblo · segundos de la firma · lo que entra por segundo con la válvula cerrada · segundos sin nadie armado, a esos metros, para que se pueda comprar
  queda: 25, ve: 120,                                                                                  // «despedir al terminar»: segundos quieto sin enemigos a esos metros
});
export const GENTE = de('fus', 'at', 'exp', 'tan', 'art', 'nav', 'bes');
const NO_TIENE = new Set(['cuartel', 'fabrica', 'pista']), PIDE = new Set(['tan', 'art', 'nav', 'bes']), AGE = de('age'), SOLO = Object.fromEntries(GENTE.map((k) => [k, de(k)])), A_PIE = new Set(['fus', 'at', 'aer']);
const suma = ($) => $.c + $.h + $.l, cinco = (v) => 5 * Math.round(v / 5), en = (P, s, no) => { P.noEn = s; return no; };
const lejos = (P, i, x, z) => Math.sqrt(Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z));

/* ---------------------------------------------------------------- preguntas, para la ley y para la pantalla */
/** El auto, o -1. Hay uno solo. */
export function auto(P, b) { for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T.age) return P.lista[b][a]; return -1; }
export const arsenal = (P, b) => P.edis[b].some((e) => P.tipo[e] === T.arsenal && P.obra[e] >= 1);
export const contratada = (P, i) => P.marca[i] === 1 && F.arma[P.tipo[i]] !== null && !F.edif[P.tipo[i]];
/** Lo que vale hoy uno de ésos: con la producción en serie el Tanque baja, y su sueldo también. */
const vale = (P, b, k) => suma(COMUN.cosa(P, b, k).$);
/** Una tanda de `k`: `{ k, n, firma, sueldo, et, ars }`, con el sueldo por minuto de todos juntos; `null`, eso no se contrata. */
export function tanda(P, b, k) {
  if (!GENTE.includes(k)) return null; const pie = A_PIE.has(k), n = pie ? HOJA.lote[P.eco[b].et] : 1, v = vale(P, b, k); return { k, n, firma: n * Math.round(v * HOJA.firma), sueldo: n * v * HOJA.sueldo, et: Math.max(UNI[k].et, pie ? 1 : HOJA.maquinas), ars: PIDE.has(k) };
}
/** Lo que se le paga por minuto a todos los que hay. */
export function sueldos(P, b) { let s = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (contratada(P, i)) s += vale(P, b, GENTE[T_DE[P.tipo[i]]]); } return s * HOJA.sueldo; }
const T_DE = Object.fromEntries([...GENTE.map((k, n) => [T[k], n]), [T.aer, GENTE.indexOf('at')]]);   // el Antitanque que se volvió Antiaéreo sigue cobrando lo mismo
/** Para cuántos segundos alcanza la caja, contando lo que entra: Infinity, no se termina. */
export function alcanza(P, b) { const S = P.eco[b], s = sueldos(P, b) - S.entra.h; return s > 0 ? (60 * S.r.h) / s : Infinity; }
/** ¿Ahí se puede tirar gente? A mano del auto o de un Centro propio. */
export const aMano = (P, b, x, z) => { const i = auto(P, b); return (i >= 0 && lejos(P, i, x, z) <= HOJA.cerca) || P.edis[b].some((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1 && P.alBorde(e, x, z) <= HOJA.cerca); };
/** El pueblo adonde descarga algún carguero del otro: `lazo` es su puerto. */
const puerto = (P, o, p) => { if (P.tipo[p] !== T.pueblo) return false; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (P.tipo[i] === T.car && P.lazo[i] === p) return true; } return false; };
/** ¿A eso le puede cerrar la válvula? Un pueblo ajeno, un puerto o una cuba; ni adentro del círculo del otro ni desalojado. */
export const seCierra = (P, b, e) => { const o = 1 - b, t = P.tipo[e]; return ((t === T.pueblo && (P.bando[e] === o || puerto(P, o, e))) || (t === T.cuba && P.bando[e] === o && P.obra[e] >= 1)) && !(P.parado[e] & 2) && !enCirculo(P, b, P.x[e], P.z[e]); };
/** Lo que sale ese pueblo. */
export const precio = (P, b, p) => HOJA.vacio + HOJA.sube * cuantosPueblos(P, b) + (P.bando[p] === 1 - b ? HOJA.ajeno : 0);
/** Al lado de qué está parado el auto: lo más cerca que se pueda comprar o cerrar, o -1. En marcha, nada. */
export function alLado(P, b) {
  const i = auto(P, b); if (i < 0 || !quieta(P, i) || P.flota[i]) return -1; let m = -1, md = HOJA.cerca;   // a flote no compra: hay que pisar
  for (const L of [P.pueblos, P.edis[1 - b]]) for (const e of L) { if (L !== P.pueblos && P.tipo[e] !== T.cuba) continue; if (!(P.tipo[e] === T.pueblo && P.bando[e] === 2) && !seCierra(P, b, e)) continue; const d = lejos(P, i, P.x[e], P.z[e]); if (d < md) { md = d; m = e; } } return m;
}
/** Por qué ese pueblo no se puede firmar ahora, o ''. La plata, aparte. */
export function traba(P, b, p) {
  if (P.tipo[p] !== T.pueblo || P.bando[p] === b) return 'nada'; const X = P.propio[b]; if (auto(P, b) < 0) return 'sinauto'; if (alLado(P, b) !== p) return 'frena'; if (P.parado[p] & 6) return 'nada'; if (P.armado(1 - b, P.x[p], P.z[p], HOJA.guardia)) return 'guardia';
  if (P.bando[p] === 2) return ''; if (X.auto.p !== p) return 'cerrando'; const falta = X.auto.solo + HOJA.solo - P.t; return falta > 1e-6 ? en(P, falta, 'cerrando') : '';
}
/** ¿Sigue en pie esa firma? */
const vaCompra = (P, b) => { const C = P.propio[b].compra; return C.p >= 0 && P.bando[C.p] === C.de && alLado(P, b) === C.p && !P.armado(1 - b, P.x[C.p], P.z[C.p], HOJA.guardia); };
/** ¿Tiene a alguien armado que pueda estar al lado de ese pueblo antes de que termine la firma? Contando las vueltas del camino. */
function llega(P, o, p) { for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.arma[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO && !P.fuera[i] && 1.2 * (lejos(P, i, P.x[p], P.z[p]) - HOJA.guardia) < F.v[P.tipo[i]] * P.freno[i] * HOJA.compra) return true; } return false; }
/** ¿Hay algo del otro a menos de `r`? Gente o edificios. */
function algoCerca(P, o, x, z, r) { for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!P.fuera[i] && lejos(P, i, x, z) < r) return true; } return P.edis[o].some((e) => lejos(P, e, x, z) < r); }
/** El medio de los contratados, para el cartel. */
function medio(P, b) { let x = 0, z = 0, n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (contratada(P, i)) { x += P.x[i]; z += P.z[i]; n++; } } return n ? { x: x / n, z: z / n } : P.mapa.bases[b]; }

/* ---------------------------------------------------------------- lo que pasa en cada segundo */
/** 2. Los edificios que están cayendo. */
function caen(P, b) { for (const e of P.edis[b].slice()) if (P.obra[e] < 1) { const v = 1 / HOJA.cae; P.hp[e] = Math.min(P.hpMax[e], P.hp[e] + P.hpMax[e] * 0.9 * v); if ((P.obra[e] += v) >= 1 - 1e-6) P.levantado(e); } }
/** 4. Llegan los de una tanda. Si no hay lugar donde caigan se prueba unos segundos, y después vuelve la firma. */
function llegan(P, b, v) {
  const o = P.mapa.bases[1 - b], ids = P.creaTodos(b, Array(v.n).fill(v.k), v.x, v.z, Cuentas.atan2(o.x - v.x, o.z - v.z)); if (!ids) { if (P.t - v.hora < 5) return false; P.eco[b].r.h += v.$; P.propio[b].gasto.firmas -= v.$; P.di(b, 'nocae', b, v.x, v.z, { por: v.$ }); return true; }
  const S = P.eco[b]; S.hechas[v.k] = (S.hechas[v.k] ?? 0) + v.n; for (const i of ids) P.marca[i] = 1; for (let a = 0; a < P.cuantas[b]; a++) if (contratada(P, P.lista[b][a])) P.vence[P.lista[b][a]] = P.t + HOJA.queda; P.di(b, 'llegan', b, v.x, v.z, { n: v.n }); return true;
}
/** 5 y 6. La válvula y la firma. */
function negocios(P, b) {
  const X = P.propio[b], A = X.auto, C = X.compra, o = 1 - b, p = enTregua(P) ? -1 : alLado(P, b), cierra = p >= 0 && seCierra(P, b, p);
  if (A.p >= 0 && (p !== A.p || P.gen[p] !== A.gen || !cierra)) { if (P.vivo[A.p] && P.gen[A.p] === A.gen && P.bando[A.p] !== b) P.di(2, 'abre', b, P.x[A.p], P.z[A.p]); A.p = -1; A.venta = 0; }
  if (cierra) {
    const cuida = P.armado(o, P.x[p], P.z[p], HOJA.guardia); if (A.p < 0) { if (!(P.paradoA[p] & 1)) { A.p = p; A.gen = P.gen[p]; A.desde = A.solo = P.t; A.venta = 0; P.di(2, 'cierra', b, P.x[p], P.z[p]); } }   // si ya se la cerró otro, no hay qué cobrar
    else { P.entra(b, 'h', HOJA.valvula); X.gasto.valvula += HOJA.valvula; if (cuida) { A.solo = P.t; A.venta = 0; } else if (A.venta < 2 && P.tipo[p] === T.pueblo && P.bando[p] === o && P.t - A.solo >= HOJA.solo - 1e-6) { const $ = precio(P, b, p); if (!A.venta) { A.venta = 1; P.di(b, 'venta', b, P.x[p], P.z[p], { por: $ }); } if (P.eco[b].r.h >= $) { A.venta = 2; P.di(o, 'venta', b, P.x[p], P.z[p], { por: $ }); } } }   // al dueño se le avisa recién cuando le alcanza la plata: antes no se lo podía llevar nadie
  }
  if (C.p < 0) return; if (P.bando[C.p] === b) { X.gasto.compras++; P.di(2, 'compro', b, P.x[C.p], P.z[C.p], { por: C.$ }); C.p = -1; } else if (!vaCompra(P, b) || P.t > C.hasta + 1.5) { P.eco[b].r.h += C.$; P.di(2, 'nocompro', b, P.x[C.p], P.z[C.p], { por: C.$ }); C.p = -1; }
}
/** 7. Los sueldos. Lo que no alcanza queda debiéndose; si a los `plazo` segundos no se puso al día, se van todos juntos. */
function cobran(P, b) {
  const X = P.propio[b], S = P.eco[b], s = sueldos(P, b) / 60; if (!s) { if (X.quiebra) P.quitaMal(b, 'quiebra'); X.debe = X.quiebra = X.justo = 0; return; }
  X.debe += s; const n = Math.min(S.r.h, X.debe); S.r.h -= n; X.debe -= n; X.gasto.sueldos += n; const { x, z } = medio(P, b);
  if (X.debe > 1e-6) { if (!X.quiebra) X.quiebra = P.t + HOJA.plazo; if (P.t < X.quiebra - 1e-6) { P.ponMal(b, 'quiebra', X.quiebra, x, z); return; } let v = 0; for (const i of P.lista[b].slice(0, P.cuantas[b])) if (contratada(P, i)) { P.saca(i); v++; } P.quitaMal(b, 'quiebra'); X.debe = X.quiebra = X.justo = 0; P.di(2, 'sefueron', b, x, z, { n: v }); return; }
  if (X.quiebra) { X.quiebra = 0; P.quitaMal(b, 'quiebra'); } const q = alcanza(P, b); if (q <= HOJA.avisa - HOJA.plazo) { if (!X.justo) { X.justo = 1; P.di(b, 'justo', b, x, z); } } else if (q > 45) X.justo = 0;
}
/** 7. Despedir al terminar: se queda el que tiene algo del otro cerca, el que está yendo a algún lado, el que está de Guardia y el que recibió un tiro recién. Y a todos se les renueva el plazo con cada tanda que cae (`llegan`): mientras se junta gente no se va nadie. */
function terminan(P, b) {
  const X = P.propio[b], o = 1 - b, L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!contratada(P, i)) continue; const q = P.ord[i]; if (!X.tilde || (q > 0 && q < 5) || !quieta(P, i) || conTiros(P, i) || algoCerca(P, o, P.x[i], P.z[i], HOJA.ve)) P.vence[i] = P.t + HOJA.queda; else if (P.t >= P.vence[i] - 1e-6) L.push(i); }
  if (!L.length) return; const { x, z } = medio(P, b); for (const i of L) P.saca(i); P.di(b, 'sevan', b, x, z, { n: L.length });
}

/* ---------------------------------------------------------------- la computadora */
const IA = Object.freeze({
  colchon: 45, tandas: de(0, 3, 4, 7, 9), sobra: 1.25, base: 1.15,      // segundos de sueldo que deja sin tocar cuando firma · cuántas tandas cuenta para ir a pelear, y cuánto más que lo de enfrente quiere, afuera y en la casa del otro
  casa: 140, molesta: 230, grave: 700, ronda: 90, puesto: 55, queda: 15, asusta: 40, atras: 28, junta: 75, sitio: 135,             // a cuántos metros del Centro ya se defiende, y desde cuánta gente · con cuánta deja todo lo demás, aunque no hayan tirado un tiro; con menos, alcanza la ronda: cuántos segundos la guarda desde que vio a alguien, a cuántos metros de casa la planta, y a los cuántos de no irse los corre · de quién huye el auto · cuánto atrás del choque va · a cuántos metros de un pueblo o de una base se junta la gente
  paga: 12, resto: 100, quita: 18, lugar: de(0, 5, 12, 20, 26), reserva: 1, piso: de(0, 100, 300, 500, 900), guerra: de(0, 0.18, 0.38, 0.52, 0.62),      // un pueblo se compra si se paga en estos minutos, y desde el segundo si además le queda esto para contratar · lo que le saca al otro por minuto · cupo que deja libre en cada etapa · qué parte de la tropa del otro quiere poder contratar
  espera: 170, vuelve: 40, minimo: 260, todo: 0.8, llega: 260, rica: 1100, aprieta: 780, nido: 400, armas: de(1500, 4500, 9000), serie: 4,                                // lo que dura como mucho una salida antes de entrar · cuánto descansa después · con menos tropa que eso no sale · con cuánto gastado en contratos se paga cada Armamento, y con cuántos Tanques la producción en serie
});
const VALE = { fus: 60, at: 100, exp: 140, tan: 600, art: 400, nav: 450, bes: 1700 };
/** Lo que pesa la gente de `L`, y dónde está. */
const pesan = (E, L) => { let v = 0, x = 0, z = 0; for (const i of L) { v += E.vale(i); x += E.P.x[i] / L.length; z += E.P.z[i] / L.length; } return { v, x, z }; };
/** Qué conviene firmar contra lo que hay cerca de `x`, `z`: lo que le gana, y de eso lo que más mete en una tanda. Devuelve la tanda, o null si no hay con qué pagarla. */
function cual(E, x, z, muro, falta) {
  const P = E.P, b = E.bando, o = 1 - b, S = P.eco[b], v = { inf: 0.6, lig: 0.3, pes: 0.4, art: 0.1, aire: 0.05 }; let total = 1.45; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], t = P.tipo[i]; if (!F.arma[t] || F.red[t] === BARCO) continue; const q = (F.precio[t] / 400) * (lejos(P, i, x, z) < 170 ? 1 : 0.35), k = F.min[t] ? 'art' : F.inf[t] ? 'inf' : t === T.exp ? 'lig' : t === T.nav ? 'aire' : 'pes'; v[k] += q; total += q; } for (const k in v) v[k] /= total;
  const f = { fus: 0.6 + 1.2 * v.inf + 2 * v.aire, at: 0.4 + 2.4 * v.pes + 4 * v.aire + 0.5 * v.lig, exp: 0.3 + 0.8 * v.inf + 1.4 * v.art, tan: 0.9 + 1.2 * v.lig + 0.6 * v.pes + v.art + (muro ? 0.5 : 0) - v.aire, art: muro ? 0.7 : 0.3, nav: 0.5 + 1.2 * v.pes + 2 * v.art, bes: 2.4 };
  let m = null, w = 0; for (const k of GENTE) {
    const D = tanda(P, b, k); if (S.et < D.et || (D.ars && !arsenal(P, b)) || (k === 'exp' && v.art < 0.2)) continue; if (k === 'art' && P.lista[b].slice(0, P.cuantas[b]).filter((i) => P.tipo[i] === T.art).length > 1) continue; if (k === 'bes' && P.lista[b].slice(0, P.cuantas[b]).some((i) => P.tipo[i] === T.bes)) continue;
    const no = S.r.h < D.firma + ((sueldos(P, b) + D.sueldo) * IA.colchon) / 60, p = f[k] * Math.sqrt(Math.min(D.n * VALE[k], Math.max(250, falta))) * (no ? 0.6 : 1); if (p > w) { w = p; m = no ? null : D; }   // si lo que conviene no alcanza todavía, se espera, salvo que otra cosa sirva casi igual
  } return m;
}
/** Firma una tanda por ahí: del lado del auto o del Centro que da la espalda a `x`, `z`. */
function firma(E, desde, x, z, muro, falta) {
  const P = E.P, b = E.bando, X = P.propio[b]; if (P.t < X.tanda || enTregua(P)) return false; const D = cual(E, x, z, muro, falta); if (!D) return false; const a0 = Cuentas.atan2(z - desde.z, x - desde.x) + (desde.casa ? 0 : Math.PI);
  for (const r of desde.casa ? [30, 24, 34] : [12, 18, 7, 22]) for (const g of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.1]) { const o = { q: 'propio', v: 'firma', k: D.k, x: desde.x + Cuentas.cos(a0 + g) * r, z: desde.z + Cuentas.sin(a0 + g) * r }; if (P.puede(b, o) === '') return P.orden(b, o); } return false;
}
/** El auto va para allá; repetírselo a cada rato no lo hace llegar antes. */
function maneja(E, i, x, z, cerca = 4) { const P = E.P, G = E.suyo, d = lejos(P, i, x, z); if (d < cerca && quieta(P, i)) return true; if (G.ax === undefined || Cuentas.cuad(G.ax - x) + Cuentas.cuad(G.az - z) > 25 || (P.ord[i] === 0 && P.t > G.at + 2)) { if (d < cerca) { P.orden(E.bando, { q: 'parar', ids: [i] }); G.ax = undefined; return false; } G.ax = x; G.az = z; G.at = P.t; P.orden(E.bando, { q: 'mover', ids: [i], x, z }); } return false; }
/** ¿Cuánto podría juntar enseguida? Lo que tiene y las tandas que puede pagar. */
function alcance(E, v) { const P = E.P, b = E.bando, et = P.eco[b].et, uno = et === 1 ? 200 : arsenal(P, b) ? 600 : 400; return v + Math.min(IA.tandas[et] * uno, Math.max(0, P.eco[b].r.h - 60 - (E.suyo.ahorra ?? 0)) / 0.75); }
/** Lo que hace falta para ir a su casa: lo que tiene por ahí, buena parte de lo que anda lejos, y la pared. */
const base = (E, C) => { const P = E.P, o = 1 - E.bando; return IA.base * (E.m.ojo * Math.max(P.pesa(o, C.x, C.z, 240), 0.75 * P.pesa(o)) + 1.2 * (C.muro ?? 0)); };
/** Adónde ir a pelear: a defender un pueblo propio, a sacarle uno, a romperle algo suelto o, si le sobra, a su casa. `null`, a ningún lado. */
function blanco(E, v) {
  const P = E.P, b = E.bando, o = 1 - b, B = E.B, hay = alcance(E, v); let m = null, w = 0; if (hay < IA.minimo) return null; const pon = (T, vale, pide, d, ya) => { pide = Math.max(IA.minimo * 0.7, pide, v > 0.9 * P.pesa(o) ? 0 : (ya ? 0.6 : 1) * IA.sobra * IA.todo * P.pesa(o, T.x, T.z, IA.llega)); if (pide > hay) return; const f = vale / (1 + Math.sqrt(Cuentas.cuad(T.x - B.x) + Cuentas.cuad(T.z - B.z)) / 300) / (1 + pide / 900); if (f > w) { w = f; m = { T, pide, d }; } };
  for (const p of P.pueblos) { const x = P.x[p], z = P.z[p]; if ((P.parado[p] & 2) || E.islas.has(p)) continue; if (P.bando[p] === b) { const q = P.pesa(o, x, z, 90); if (q > 60) pon({ x, z, cuida: 1 }, 1.4, IA.sobra * E.hayQue(x, z), IA.junta); } else if (P.bando[p] === o) pon({ pt: p, x, z }, E.suyo.aprieta ? 3 : 1, IA.sobra * E.hayQue(x, z), enCirculo(P, b, x, z) ? IA.sitio : IA.junta, E.suyo.aprieta); }
  const C = E.suCentro(B.x, B.z); if (C) pon(C, 3.2, base(E, C), IA.sitio); if (P.t > 300) { const s = E.suelto(hay / IA.sobra, B.x, B.z); if (s) pon(s, 1, IA.sobra * E.hayQue(s.x, s.z, 105), IA.sitio); } return m;
}
/** ¿Conviene comprarlo? El que se paga solo, sin quedarse seca si ya tiene uno; el que le falta para los cinco; el que le corta la cuenta al otro; o cualquiera, si le sobra. */
function quiere(P, b, p) { const o = 1 - b, $ = precio(P, b, p), n = cuantosPueblos(P, b), h = P.eco[b].r.h; return ($ <= (HOJA.da * 60 + (P.bando[p] === o ? IA.quita : 0)) * IA.paga && (!n || h > $ + IA.resto)) || n === P.pueblos.length - 1 || h > $ + IA.rica || cuantosPueblos(P, o) > 3; }
/** Hay uno vacío para comprar ya: antes de salir a otra pelea, el auto pasa por ahí. `islas`: los del otro lado del agua, adonde el auto no llega. */
const vacios = (P, b, islas) => P.t > TREGUA && P.pueblos.some((p) => P.bando[p] === 2 && !islas.has(p) && !(P.parado[p] & 6) && P.eco[b].r.h >= precio(P, b, p) && quiere(P, b, p) && !P.armado(1 - b, P.x[p], P.z[p], 55));
/** Lo que hace el auto cuando no hay pelea: comprar lo que se paga solo, y si no, cerrar una válvula. */
function pasea(E, i) {
  const P = E.P, b = E.bando, o = 1 - b, X = P.propio[b], S = P.eco[b], G = E.suyo, B = E.B, quiero = (p) => quiere(P, b, p), malo = (x, z, r) => P.armado(o, x, z, r);
  if (X.compra.p >= 0) return; const l = alLado(P, b); if (l >= 0 && P.tipo[l] === T.pueblo && quiero(l) && P.puede(b, { q: 'propio', v: 'compra', blanco: l }) === '') { P.orden(b, { q: 'propio', v: 'compra', blanco: l }); return; }
  let m = -1, w = 0; for (const L of [P.pueblos, P.edis[o]]) for (const e of L) {
    const t = P.tipo[e]; if ((L !== P.pueblos && t !== T.cuba) || P.bando[e] === b || E.islas.has(e) || (P.parado[e] & 6) || (G.no?.[e] ?? 0) > P.t || malo(P.x[e], P.z[e], 55)) continue; let v = 0; if (t === T.pueblo && P.bando[e] === 2 && !seCierra(P, b, e)) v = quiero(e) && P.t > TREGUA - 45 && S.r.h + (P.t < TREGUA ? 150 : 60) >= precio(P, b, e) ? 3 : 0; else if (seCierra(P, b, e) && P.t > TREGUA - 30) v = X.auto.p === e ? 1.6 : P.t < (G.val ?? 0) ? 0 : 1; if (E.m.valvula === 0 && !(t === T.pueblo && P.bando[e] === 2)) v = 0;
    if (!v) continue; const f = v / (1 + lejos(P, i, P.x[e], P.z[e]) / 200); if (f > w) { w = f; m = e; }
  }
  if (m < 0) { const l = E.ax * 30; maneja(E, i, B.x + l, B.z + 14, 8); return; } if (X.auto.p === m && P.bando[m] === o && P.t - X.auto.desde > 95 && !quiero(m) && !G.aprieta) { G.val = P.t + 60; (G.no ??= {})[m] = P.t + 150; return; }
  if (lejos(P, i, P.x[m], P.z[m]) < HOJA.cerca - 2 && quieta(P, i)) return; const d = Math.sqrt(Cuentas.cuad(B.x - P.x[m]) + Cuentas.cuad(B.z - P.z[m])) || 1; maneja(E, i, P.x[m] + ((B.x - P.x[m]) / d) * 19, P.z[m] + ((B.z - P.z[m]) / d) * 19, 5);
}
/** Una vez por segundo: pide lo que su ley tiene y las demás no, firma, manda a los contratados y lleva el auto. */
function gesto(E) {
  const P = E.P, b = E.bando, o = 1 - b, X = P.propio[b], S = P.eco[b], G = E.suyo, B = E.B, t = P.t, i = auto(P, b), q = (G.q ??= { n: 'contrato', st: 'aguanta', x: B.x, z: B.z, T: null, ids: [], cx: B.x, cz: B.z, v0: 0, t0: 0, dentro: false, cerca: false });
  if (i < 0 && t > 8) { const e = P.edis[b].find((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1); if (e !== undefined && !P.edis[b].some((e) => P.cola[e].some((c) => c.k === 'age'))) P.orden(b, { q: 'producir', edif: e, k: 'age' }); }
  const R = (G.r ??= { ...q, n: 'ronda', ids: [] }), casas = P.edis[b].filter((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1), enCasa = (x, z) => casas.some((e) => lejos(P, e, x, z) < 45);
  /* los que caen en la puerta de casa son la ronda, y ahí se quedan; los demás van con el auto */
  for (const j of E.otros) if (contratada(P, j) && E.de.get(j)?.gen !== P.gen[j]) E.de.set(j, { gen: P.gen[j], sq: enCasa(P.x[j], P.z[j]) ? R : q, lleg: true, cura: -1, o: '', t: -99 });
  for (const s of [q, R]) s.ids = E.otros.filter((j) => contratada(P, j) && E.de.get(j).sq === s);
  const { v, x, z } = pesan(E, q.ids), w = pesan(E, R.ids); let vienen = 0, llegan = 0; for (const e of X.envios) if (enCasa(e.x, e.z)) llegan += e.n * VALE[e.k]; else vienen += e.n * VALE[e.k]; if (q.ids.length) { q.cx = x; q.cz = z; } if (R.ids.length) { R.cx = w.x; R.cz = w.z; }
  /* si le andan cerca de casa se defiende. Si son pocos y no tiran, son de los que se asoman para que gaste y no haga otra cosa: contra ésos sale la ronda, una vez, y todo lo demás sigue. Y al que se queda ahí parado sin atacar, con gente de sobra, se lo va a buscar: esperándolo se iba la partida */
  const al = E.alarma, pega = P.pesa(o, B.x, B.z, IA.casa), mal = Math.max(pega, al ? P.pesa(o, al.x, al.z, 130) : 0), tiran = E.W.some((j) => t - P.golpeT[j] < 10) || P.edis[b].some((e) => t - P.golpeT[e] < 10 && lejos(P, e, B.x, B.z) < IA.casa), sobran = !al && v + w.v >= IA.sobra * mal;
  if (!(mal > IA.molesta)) G.anda = 0; else { G.visto = t; G.anda ||= t; if ((tiran || mal > IA.grave) && !sobran) G.susto = t; } const defiende = t - (G.susto ?? -99) < (sobran ? 1 : 12);
  /* crecer va antes que la reserva: los obreros, el Arsenal y pasar de etapa */
  const quieto = !defiende || (!al && (sobran || S.r.h > IA.rica)), van = E.W.length + (E.n.obr ?? 0), pasa = casas.some((e) => P.cola[e].some((c) => c.k === 'etapa')), toca = !pasa && S.et < 4 && t >= E.m.etT[S.et - 1] && E.W.length >= E.m.et[S.et - 1] && (S.et < 3 || E.hay.arsenal), ellos = cuantosPueblos(P, o); G.ahorra = toca ? P.cuesta(b, 'etapa').h : 0; G.aprieta = t > IA.aprieta && ellos > 3; if (G.aprieta) G.ahorra = Math.max(G.ahorra, HOJA.vacio + HOJA.sube * cuantosPueblos(P, b) + HOJA.ajeno);
  if (quieto && toca) for (const e of casas) if (P.orden(b, { q: 'producir', edif: e, k: 'etapa' })) break; if (quieto && van < E.m.obr[S.et - 1] + (casas.length > 1 ? E.m.otro[S.et - 1] : 0)) for (const e of casas) if (!P.cola[e].length && P.orden(b, { q: 'producir', edif: e, k: 'obr' })) break;
  /* y los que no tienen dónde juntar, también: guardando para una salida se quedaba con veinte parados y sin pagar la Huerta */
  if (E.W.filter((j) => P.oficio[j] === 0 && P.ord[j] === 0).length > 2 && S.r.h >= P.cuesta(b, 'huerta').h && E.obras.filter((e) => P.tipo[e] === T.huerta).length < 2) E.obra('huerta', 2);
  if (quieto && !toca) for (const k of ['herr', 'serie', 'armas']) { const M = MEJORAS[k], l = S.mej[k]; if (l >= M.$.length || S.et < M.et[l] || !(k === 'herr' ? E.W.length >= E.m.herrW[l] : k === 'serie' ? (S.hechas.tan ?? 0) > IA.serie : X.gasto.firmas > IA.armas[l])) continue; const e = E.que(k)[0]; if (e !== undefined && S.r.h >= P.cuesta(b, k).h + IA.piso[1]) P.orden(b, { q: 'producir', edif: e, k }); }
  if (S.et >= 2 && !E.hay.arsenal && S.r.h >= P.cuesta(b, 'arsenal').h) E.obra('arsenal', 1); const viene = E.obras.reduce((s, e) => s + F.cupo[P.tipo[e]], 0); if (t > 60 && S.cupo + viene < S.techo && S.cupo + viene - S.pob < IA.lugar[S.et] && S.r.h >= P.cuesta(b, 'vivienda').h) E.obra('vivienda', 1);
  if (quieto && t > IA.nido && S.r.h > 165 + 0.5 * IA.piso[S.et] + G.ahorra && !E.obras.some((e) => F.def[P.tipo[e]])) for (const p of P.pueblos) if (P.bando[p] === b && !guardias(P, b, p) && t - P.golpeT[p] > 15 && !P.pesa(o, P.x[p], P.z[p], 100)) { const x = P.x[p] + E.ax * 12 - E.az * 8, z = P.z[p] + E.az * 12 + E.ax * 8; if (E.obra('nido', 1, () => E.lugar('nido', x, z, 24, (c, d) => Math.sqrt(Cuentas.cuad(c - x) + Cuentas.cuad(d - z))))) break; }
  /* con plata de sobra no los echa ni deja que se vayan solos: se los guarda de una pelea para la otra */
  const rica = S.r.h > (X.tilde ? 2 : 0.4) * IA.rica; if (X.tilde === (rica ? 1 : 0)) P.orden(b, { q: 'propio', v: 'tilde', k: rica ? 0 : 1 });
  /* en casa: se tira la gente en la puerta, y el auto sigue en lo suyo */
  const falta = IA.sobra * mal - w.v - llegan - (defiende ? v + vienen : 0); if (mal > IA.molesta && falta > -60) { const D = al ?? cercano(P, b, B.x, B.z), c = casas.slice().sort((p, r) => lejos(P, p, D.x, D.z) - lejos(P, r, D.x, D.z))[0]; if (c !== undefined) firma(E, { x: P.x[c], z: P.z[c], casa: 1 }, D.x, D.z, 0, Math.max(60, falta)); }
  if (defiende) {
    G.op = null; const D = al ?? { x: B.x + E.ax * 60, z: B.z + E.az * 60 }, muro = E.muro(b, D.x, D.z, 60);
    for (const s of [q, R]) if (s.ids.length) { if (al && v + w.v + 0.6 * muro > mal) { if (!s.T?.cuida || Cuentas.cuad(s.T.x - al.x) + Cuentas.cuad(s.T.z - al.z) > 400) E.va(s, { x: al.x, z: al.z, cuida: 1 }, v + w.v); } else E.aguanta(s, B.x + E.ax * 22, B.z + E.az * 22); }
  } else { if (sobran && pega > IA.grave && !G.op?.T.cuida) { const T = { ...cercano(P, b, B.x, B.z), cuida: 1 }; G.op = { T, x: B.x + E.ax * 30, z: B.z + E.az * 30, pide: 0, desde: t, fase: 'entra', llego: t, entro: t }; E.va(q, T, v); } sale(E, i, v, vienen, t - (G.visto ?? -99) > 20 ? w.v : 0); if (R.ids.length) ronda(E, R, w.v, mal, pega); }
  for (const s of [q, R]) if (s.ids.length) E.lleva(s);
  /* el auto */
  if (i < 0) return; const cerca = P.pesa(o, P.x[i], P.z[i], IA.asusta), op = G.op; if (op) { const d = Math.sqrt(Cuentas.cuad(op.x - x) + Cuentas.cuad(op.z - z)) || 1; if (op.fase === 'junta' || !q.ids.length) { if (cerca > v + 0.5 * vienen) { G.op = null; G.tNo = t + 25; huye(E, i); } else maneja(E, i, op.x, op.z, 8); } else { let ux = B.x - q.cx, uz = B.z - q.cz; const l = Math.sqrt(ux * ux + uz * uz) || 1, y = { x: q.cx + (ux / l) * IA.atras, z: q.cz + (uz / l) * IA.atras }; if (cerca > 0.7 * v) huye(E, i); else if (enCirculo(P, b, y.x, y.z)) maneja(E, i, op.x, op.z, 8); else if (lejos(P, i, y.x, y.z) > 14) maneja(E, i, y.x, y.z, 8); } return; }
  if (cerca > 0 && P.armado(o, P.x[i], P.z[i], IA.asusta)) { const p = X.auto.p; if (p >= 0) (G.no ??= {})[p] = t + 45; huye(E, i); return; } if (t < (G.corre ?? 0)) return; pasea(E, i);
}
/** Los que quedaron en casa después de un susto. Se plantan entre la casa y el que anda cerca, para que no llegue ni a mirar, y ahí siguen un rato: echarlos apenas se iba era pagar la firma de nuevo cada vez que volvía. Si no se va, lo corren. Sin nadie cerca, se suman a la salida o se los despide. */
function ronda(E, R, v, mal, pega) {
  const P = E.P, b = E.bando, B = E.B, G = E.suyo, q = G.q, t = P.t, hace = t - (G.visto ?? -99); if (hace > 20 && G.op) { for (const j of R.ids) { const u = E.de.get(j); u.sq = q; u.lleg = lejos(P, j, q.cx, q.cz) < 55; u.o = ''; } return; }
  if (hace > IA.ronda) { const L = P.propio[b].tilde ? R.ids.filter((j) => !conTiros(P, j)) : []; if (L.length) P.orden(b, { q: 'propio', v: 'echa', ids: L }); return; }
  if (mal > IA.molesta) { const D = cercano(P, b, B.x, B.z), d = Math.sqrt(Cuentas.cuad(D.x - B.x) + Cuentas.cuad(D.z - B.z)) || 1, x = B.x + ((D.x - B.x) / d) * IA.puesto, z = B.z + ((D.z - B.z) / d) * IA.puesto; if (R.px === undefined || Cuentas.cuad(R.px - x) + Cuentas.cuad(R.pz - z) > 900) { R.px = x; R.pz = z; } if (pega > IA.molesta && t - G.anda > IA.queda && v >= IA.sobra * mal) { if (!R.T?.cuida || Cuentas.cuad(R.T.x - D.x) + Cuentas.cuad(R.T.z - D.z) > 400) E.va(R, { ...D, cuida: 1 }, v); return; } }
  E.aguanta(R, R.px ?? B.x + E.ax * IA.puesto, R.pz ?? B.z + E.az * IA.puesto); const L = R.ids.filter((j) => P.ord[j] === 0 && quieta(P, j) && lejos(P, j, R.x, R.z) < 25); if (L.length && P.propio[b].tilde) P.orden(b, { q: 'guardia', ids: L });
}
/** Dónde está el armado del otro que más cerca anda de ahí. */
function cercano(P, b, x, z) { const o = 1 - b; let m = -1, w = 1e9; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], d = lejos(P, i, x, z); if (F.arma[P.tipo[i]] && d < w) { w = d; m = i; } } return { x: P.x[m], z: P.z[m] }; }
/** El auto se va para casa, lejos del que lo asustó. */
function huye(E, i) { const P = E.P, B = E.B; E.suyo.corre = P.t + 5; maneja(E, i, B.x - E.ax * 6, B.z + 24, 8); }
/** La salida: juntar la gente al lado del auto, entrar con lo que hace falta, y al terminar echarlos o seguir con otra cosa. `suma`: la ronda, si ya no tiene a quién cuidar: apenas hay adónde ir, va con los demás. */
function sale(E, i, v, vienen, suma) {
  const P = E.P, b = E.bando, o = 1 - b, G = E.suyo, q = G.q, t = P.t, S = P.eco[b]; let op = G.op; const echa = () => { const L = q.ids.filter((j) => !conTiros(P, j)); if (L.length) P.orden(b, { q: 'propio', v: 'echa', ids: L }); };
  if (!op) {
    const antes = i >= 0 && vacios(P, b, E.islas); if (!antes && S.et >= 2 && i >= 0 && t >= (G.tNo ?? 0) && !P.armado(o, P.x[i], P.z[i], IA.asusta)) { const N = blanco(E, v + vienen + suma); if (N) { const T = N.T, de = q.ids.length ? { x: q.cx, z: q.cz } : { x: P.x[i], z: P.z[i] }, p = E.entrada(de.x, de.z, T.x, T.z, N.d) ?? { x: E.B.x + E.ax * 40, z: E.B.z + E.az * 40 }; op = G.op = { T, x: p.x, z: p.z, pide: N.pide, desde: t, fase: 'junta', llego: 0 }; G.salidas = (G.salidas ?? 0) + 1; } }
    if (!op) { if (q.ids.length && !vienen) { if (P.pesa(o, q.cx, q.cz, 90) > 1.2 * v) E.huye(q, { x: E.B.x + E.ax * 20, z: E.B.z + E.az * 20 }); else if (q.st !== 'huye') E.aguanta(q, q.cx, q.cz); if (!antes && P.propio[b].tilde) echa(); } return; }
  }
  const T = op.T, hay = v + vienen + suma, hecho = (T.pt !== undefined && P.bando[T.pt] !== o) || (T.c !== undefined && (!P.vivo[T.c] || P.gen[T.c] !== T.gen)) || (T.cuida && !P.pesa(o, T.x, T.z, 90) && t - op.desde > 12) || (T.corta && !P.edis[o].some((e) => P.tipo[e] !== T.pueblo && lejos(P, e, T.x, T.z) < 80));
  if (hecho) { G.op = null; G.tNo = t + 1; if (q.ids.length) E.aguanta(q, q.cx, q.cz); return; }
  const pide = Math.max(op.pide, T.casa && !T.corta ? base(E, T) : IA.sobra * Math.max((G.aprieta && T.pt !== undefined ? 0.6 : 1) * IA.todo * P.pesa(o, T.x, T.z, IA.llega), E.hayQue(T.x, T.z)));
  if (op.fase === 'junta') {
    if (i < 0 || t - op.desde > IA.espera || pide > 1.25 * alcance(E, hay)) { G.op = null; G.tNo = t + IA.vuelve; return; } if (lejos(P, i, op.x, op.z) < 16 && !op.llego) op.llego = t; if (op.llego && hay < pide) firma(E, { x: P.x[i], z: P.z[i] }, T.x, T.z, T.casa || T.pt !== undefined, pide - hay); if (q.ids.length) E.aguanta(q, op.x, op.z);
    if (v >= pide || (op.llego && t - op.llego > 45 && v > 0.85 * pide)) { op.fase = 'entra'; op.entro = t; E.va(q, T, v); } else if (op.llego && t - op.llego > 60) { G.op = null; G.tNo = t; } return;
  }
  if (!q.ids.length && !vienen) { G.op = null; G.tNo = t + IA.vuelve; return; } const enfrente = E.hayQue(q.cx, q.cz, 85); if (v < enfrente * 0.55 || t - op.entro > 240) { G.op = null; G.tNo = t + IA.vuelve; E.huye(q, { x: op.x, z: op.z }); return; } if (i >= 0 && hay < 1.15 * pide && quieta(P, i) && lejos(P, i, q.cx, q.cz) < 90) firma(E, { x: P.x[i], z: P.z[i] }, q.cx, q.cz, T.casa || T.pt !== undefined, 1.15 * pide - hay); if (q.st !== 'va') E.va(q, T, v);
  if (T.pt !== undefined) { if (P.pesa(o, q.cx, q.cz, 70) < 40) { T.presa = T.pt; T.gen = P.gen[T.pt]; } else delete T.presa; }   // sin nadie enfrente van derecho al pueblo: avanzando se quedaban tirándole a otro, de paso, y el sueldo corría
}

export default congela({
  ...COMUN, clave: 'FCU', da: HOJA.da, seQueda: false, caja: { c: ['h', 1], h: ['h', 1], l: ['h', 1] }, motivos: ['lejosauto', 'arsenal', 'sinauto', 'frena', 'guardia', 'cerrando', 'firmando', 'cae'],
  /* 1 y 2. Una sola caja: todo sale la suma, en Dividendos, y los edificios un cuarto más. La tropa se contrata: no sale de ningún lado */
  cosa(P, b, k, donde) {
    if (NO_TIENE.has(k)) return null; if (k === 'age') return { et: 1, $: { c: 0, h: suma(UNI.age.$), l: 0 }, t: UNI.age.t }; const c = COMUN.cosa(P, b, k, donde); if (!c) return null; const s = suma(c.$), ed = Object.hasOwn(EDI, k), g = GENTE.includes(k);
    return { et: g ? tanda(P, b, k).et : c.et, $: { c: 0, h: ed ? cinco(s * HOJA.caro) : s, l: 0 }, t: ed ? HOJA.cae : g ? HOJA.sombra : c.t, ...(g ? { verbo: true } : {}) };
  },
  /** El auto sale del Centro. La tropa figura saliendo de ahí, para que la computadora sepa que tiene de dónde sacarla: con `verbo` no lleva botón ni se encarga. */
  sale(P, e, k) { if (k === 'age' || GENTE.includes(k)) return P.tipo[e] === T.centro ? (k === 'age' ? AGE : SOLO[k]) : null; return COMUN.sale(P, e, k); },
  /** Los que están cayendo ya ocupan su lugar. */
  cupo(P, b) { const c = COMUN.cupo(P, b); for (const v of P.propio[b].envios ?? []) c.usa += v.n * UNI[v.k].pob; return c; },
  anota() { return { envios: [], tanda: 0, debe: 0, quiebra: 0, justo: 0, tilde: 1, auto: { p: -1, gen: 0, desde: 0, solo: 0, venta: 0 }, compra: { p: -1, hasta: 0, $: 0, de: 2 }, gasto: { firmas: 0, sueldos: 0, valvula: 0, compras: 0 } }; },
  arranca(P, b, vuelta, { caja, obreros }) { COMUN.arranca(P, b, vuelta, { caja: { c: 0, h: Math.round(suma(caja) * HOJA.caja), l: 0 }, obreros: Math.round(obreros * HOJA.obreros) }); },
  /** 5 y 6. Un pueblo es suyo a los diez segundos de firmar, y de ninguna otra manera: el que se le rinde a tiros queda de nadie (`seQueda`), y hay que comprarlo. */
  toma(P, b, p) { return P.propio[b].compra.p === p && vaCompra(P, b) ? 1 / HOJA.compra : 0; },
  /** 9. No se cura nadie. */
  cura() { return 0; },
  /** 3 y 6. Los pueblos no le tiran al que firma, y el que cierra la válvula deja al otro sin nada. */
  paso(P, b) { const X = P.propio[b], i = auto(P, b); if (i < 0) return; P.parado[i] |= 8; const p = X.auto.p; if (p >= 0 && P.vivo[p] && P.gen[p] === X.auto.gen && quieta(P, i) && lejos(P, i, P.x[p], P.z[p]) < HOJA.cerca) P.parado[p] |= 1; },
  segundo(P, b) {
    const X = P.propio[b], S = P.eco[b]; caen(P, b); for (const v of X.envios.slice()) if (P.t >= v.hora - 1e-6 && llegan(P, b, v)) X.envios.splice(X.envios.indexOf(v), 1); negocios(P, b); cobran(P, b); terminan(P, b);
    /* el socorro de siempre, en su caja: para un obrero, o para una Huerta */
    if (!P.edis[b].some((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1)) return; let hay = P.edis[b].some((e) => P.cola[e].some((q) => q.k === 'obr')); for (let a = 0; a < P.cuantas[b] && !hay; a++) hay = P.tipo[P.lista[b][a]] === T.obr;
    const k = !hay ? 'obr' : !P.campos.some((c) => c.q > 0 && c.baja[b] >= 0) ? 'huerta' : null; if (k) { const tope = P.cuesta(b, k).h; if (S.r.h < tope) P.entra(b, 'h', Math.min(0.5, tope - S.r.h)); }
  },
  cayo(P, b, id, por, bd) { if (P.bando[id] === b && P.tipo[id] === T.age && bd === 1 - b) P.di(2, 'sinauto', b, P.x[id], P.z[id]); return false; },
  /** 2. Construir es pedir que lo tiren: no ocupa a ningún obrero. Con una sola moneda no hay qué cambiar. */
  contesta(P, b, o) {
    if (o.q === 'construir') return o.x === undefined || o.z === undefined ? 'nada' : { q: 'propio', v: 'baja', k: o.tipo, x: o.x, z: o.z }; if (o.q === 'trueque') return 'nada'; const e = o.blanco; if (o.q === 'ayudar' && Number.isInteger(e) && e >= 0 && P.vivo[e] && P.bando[e] === b && P.obra[e] < 1) return 'cae'; return '';
  },

  hace: {
    /** 4. Una tanda de `k` ahí: se paga la firma y a los seis segundos caen. */
    firma: { lleva: 'kp', circulo: 1, tregua: 1, haz(P, b, o, deveras) {
      const D = tanda(P, b, o.k), X = P.propio[b], S = P.eco[b]; if (!D) return 'nada'; if (S.et < D.et) return 'etapa'; if (D.ars && !arsenal(P, b)) return 'arsenal';
      if (UNI[o.k].unico) { if (X.envios.some((v) => v.k === o.k)) return 'unico'; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T[o.k]) return 'unico'; }
      if (P.t < X.tanda - 1e-6) return en(P, X.tanda - P.t, 'espera'); if (S.r.h < D.firma) { P.noDatos = { faltan: Math.ceil(D.firma - S.r.h) }; return 'h'; } const c = P.ley[b].cupo(P, b); if (c.usa + D.n * UNI[o.k].pob > Math.min(c.max, c.hay)) return 'cupo'; if (!aMano(P, b, o.x, o.z)) return 'lejosauto'; const t = T[o.k]; if (!P._hueco(F.clase[t], F.radio[t] + F.eje[t], o.x, o.z)) return 'terreno'; if (!deveras) return '';
      P.paga(b, { c: 0, h: D.firma, l: 0 }); X.gasto.firmas += D.firma; X.tanda = P.t + HOJA.tanda; X.envios.push({ k: o.k, n: D.n, x: o.x, z: o.z, hora: P.t + HOJA.sombra, $: D.firma }); P.di(2, 'firma', b, o.x, o.z, { n: D.n }); return '';
    } },
    /** 7. Se corta el sueldo de ésos, menos el de los que recibieron un tiro recién. */
    echa: { lleva: 'i', haz(P, b, o, deveras) {
      const L = o.ids.filter((i) => contratada(P, i)); if (!L.length) return 'quienes'; const van = L.filter((i) => !conTiros(P, i)); if (!van.length) return en(P, Math.min(...L.map((i) => P.golpeT[i])) + 7 - P.t, 'tiros'); if (!deveras) return ''; for (const i of van) P.saca(i); return '';
    } },
    /** 2. Un edificio entero, que cae en diez segundos. Lo que se puede y lo que no, lo mismo que construir. */
    baja: { lleva: 'kp', haz(P, b, o, deveras) { if (typeof o.k !== 'string') return 'nada'; const no = puede(P, b, { q: 'construir', tipo: o.k, x: o.x, z: o.z }); if (no) return no; if (!deveras) return ''; const { x, z } = P.ajusta(o.k, o.x, o.z); return P.levanta(b, o.k, x, z, [], P.cuesta(b, o.k)) < 0 ? 'maximo' : ''; } },
    /** 5 y 6. El toque que firma. Si en el medio el auto se va o aparece alguien armado, la plata vuelve entera. */
    compra: { lleva: 'b', tregua: 1, haz(P, b, o, deveras) {
      const X = P.propio[b], p = o.blanco; if (P.tipo[p] !== T.pueblo) return 'nada'; if (X.compra.p >= 0) return en(P, X.compra.hasta - P.t, 'firmando'); const no = traba(P, b, p); if (no) return no; const $ = precio(P, b, p); if (P.eco[b].r.h < $) { P.noDatos = { faltan: Math.ceil($ - P.eco[b].r.h) }; return 'h'; } if (!deveras) return '';
      P.paga(b, { c: 0, h: $, l: 0 }); X.compra = { p, hasta: P.t + HOJA.compra, $, de: P.bando[p] }; P.di(b, 'firmo', b, P.x[p], P.z[p], { por: $ }); P.di(1 - b, llega(P, 1 - b, p) ? 'firmo' : 'firmolejos', b, P.x[p], P.z[p], { por: $ }); return '';
    } },
    /** 7. Despedir al terminar, sí o no. */
    tilde: { lleva: 'k', haz(P, b, o, deveras) { if (o.k !== 0 && o.k !== 1) return 'nada'; if (deveras) P.propio[b].tilde = o.k; return ''; } },
  },

  /* ---------------------------------------------------------------- la computadora */
  ia: {
    ...COMUN.ia,
    /** No tiene de dónde sacar tropa, así que espera más por lo que quiere; y como casi nunca hay tropa en el campo, no se da por perdida por eso. Y con menos obreros que las demás: con los de todas, y dándoles siempre dónde juntar, le ganaba 74 de 100 a la común. */
    manera() { return { obr: [14, 22, 26, 30], harta: 1e9, et: [10, 19, 25], etT: [170, 480, 1080], exp0: 330, espera: [400, 400, 300, 300], reparto: { c: 220, h: 220, l: 120 } }; },
    gesto,
    aparte(E, i) { return contratada(E.P, i); },
    /** Para contratar aparta una parte de todo lo que juntó, menos lo que ya se fue en contratos: así primero crece y después guarda para una salida. Nunca más de lo que hace falta para la tropa que tiene enfrente. */
    guarda(E) { const P = E.P, b = E.bando, S = P.eco[b], { firmas, sueldos } = P.propio[b].gasto, j = S.juntado; return P.t < 100 ? 0 : Math.max(IA.piso[S.et], Math.min(IA.reserva * P.pesa(1 - b), IA.guerra[S.et] * (j.c + j.h + j.l) - firmas - sueldos)); },
  },
  /** Lo que tiene para contratar ya: la caja, hasta dos tandas. */
  pesa(P, b, i) { if (i >= 0) return COMUN.pesa(P, b, i); let m = 0; for (const k of GENTE) { const D = tanda(P, b, k); if (P.eco[b].et >= D.et && (!D.ars || arsenal(P, b))) m = Math.max(m, D.n * VALE[k] * (k === 'bes' ? 0.5 : 1)); } return Math.min(P.eco[b].r.h / 0.7, 2 * m); },
  /** Contra ella: uno parado en cada pueblo, así tiene que pelear para comprarlo, y dos al auto apenas frena a cerrar algo. */
  trato(P, b) { const i = auto(P, b); return { deja: 1, manda: i >= 0 && P.propio[b].auto.p >= 0 ? [{ id: i, n: 2 }] : [] }; },
  /** El auto: hay uno solo, y sin él no hay nada afuera de su casa. */
  flanco(P, b) { const i = auto(P, b); return i >= 0 && !P.fuera[i] ? [{ x: P.x[i], z: P.z[i], id: i, vale: 4 }] : []; },
});
