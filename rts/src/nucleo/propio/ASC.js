/**
 * La Comuna: tiene más robots de los que puede prender. Apaga a los que cosechan para prender a los que pelean, y al revés; y en un apuro sobrecarga la red, y después se le duerme la mitad de todo.
 * Las reglas numeradas están en plan/facciones/FACCIONES.md, hoja ASC; acá van en el mismo orden y con sus números en `HOJA`.
 *
 * `P.propio[b]`: { carga, hasta qué hora está sobrecargada; 0, no lo está · apagon, hasta qué hora dura el corte; 0, no hay · vuelve, desde qué hora se puede repetir
 *   veces, cuántas sobrecargó · rotas, cuántas se las cortaron rompiéndole un Datacenter · alerta, 1 mientras el sistema propone ir a la guerra, 2 si ya se le hizo caso · propuso y aprobo, cuántas veces, y a cuántas se le hizo caso
 *   guerra, 1 desde que se manda todo a la guerra y mientras quede alguien cerca; 2 cuando no queda nadie y propone volver; 0, al trabajo · cerca, a qué hora hubo alguien por última vez en esa guerra; 0, todavía nadie }.
 * De cada unidad: `marca`, cómo está: 0, recién salida, la ley todavía no la miró; 1, la apagó su dueño; 2, se apagó sola; 3, prendida · `vence`, de una prendida, a qué hora termina de prenderse; de una apagada, -1 si ni con todos los obreros dormidos entra · `lazo`, del obrero apagado, el campo donde estaba, o -1.
 * De un Datacenter, `marca` 1: ya tiene su vida de más.
 */
import { F, T, UNI, SOCORRO, BARCO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { enTregua, TREGUA, TIROS, tomaPor } from './reglas.js';
import { asigna, elige, JUNTAR, LEVANTAR } from '../obreros.js';
import * as Cuentas from '../cuentas.js';

const de = (...L) => Object.freeze(L);
export const HOJA = Object.freeze({
  come: 0.52, caja: 560 / 330,                         // lo que se pedía en comida, en chatarra · de la chatarra de siempre al empezar, cuántas veces
  centro: de(7, 4), pueblo: 2, datacenter: 5, tope: de(0, 1, 3, 5, 7), casa: Object.freeze({ c: 0, h: 120, l: 0 }), tarda: 22, vida: 900, mas: 1.5,   // `datacenter`: el tornillo, cuánto Cómputo da cada uno · `tope`: cuántos, por etapa · `mas`: cuántas veces lo que puede prender
  prende: 2, descansa: 0.02,
  carga: 20, golpe: 1.5, apagon: 25, vuelve: 90,
  viene: 300, cerca: 90, aire: 0.3, calma: 8,          // lo que tiene que valer lo que se acerca para que el sistema proponga algo, y a cuántos metros de lo suyo · cuánto cuenta la nave que pasa y no tira · cuántos segundos sin nadie cerca para proponer la vuelta
});
const MANO = 1, SOLA = 2, PRENDIDA = 3, OBR = T.obr, VIV = T.vivienda, TRABAJO = 0, GUERRA = 1, CARGA = 2;
const d2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z);

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
export const apagada = (P, i) => P.marca[i] === MANO || P.marca[i] === SOLA;
/** Ya tiene su lugar, pero le faltan unos segundos para andar. */
export const prendiendo = (P, i) => P.marca[i] === PRENDIDA && P.vence[i] > P.t;
const quieta = (P, i) => apagada(P, i) || prendiendo(P, i), esTropa = (P, i) => !!F.arma[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO;
/** 2. Cuánto da para prender. `parado`: en `paso` va el de antes (`P.paradoA`). */
export function computo(P, b, parado = P.parado) {
  let n = 0, c = 0; for (const e of P.edis[b]) { if (P.obra[e] < 1 || parado[e] & 1) continue; const t = P.tipo[e]; n += t === VIV ? HOJA.datacenter : t === T.pueblo ? HOJA.pueblo : F.casa[t] ? HOJA.centro[Math.min(c++, 1)] : 0; } return n;
}
export const datacenters = (P, b) => { let n = 0; for (const e of P.edis[b]) if (P.tipo[e] === VIV) n++; return n; };
/** Cuántos son y cuántos lugares ocupan: la tropa y los obreros, prendidos (`on`) y en total. */
export function cuenta(P, b) {
  const R = { tropa: 0, tropaOn: 0, obr: 0, obrOn: 0, on: 0, n: 0, apagados: 0 }; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], p = F.pob[P.tipo[i]], si = !apagada(P, i); R.n += p; if (P.tipo[i] === OBR) { R.obr += p; if (si) R.obrOn += p; } else { R.tropa += p; if (si) R.tropaOn += p; } if (si) R.on += p; else R.apagados++; } return R;
}
/** Los lugares que ya están dados. La recién salida no cuenta hasta que `paso` la mira y decide si entra: si no, por un momento parece que falta Cómputo. */
const gasta = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.marca[i] === PRENDIDA) n += F.pob[P.tipo[i]]; } return n; };
/** Hasta que `segundo` la corta: entre la hora y el corte no se puede empezar otra. */
export const enCarga = (P, b) => P.propio[b].carga > 0, enApagon = (P, b) => P.propio[b].apagon > 0;
/** Dónde se están tirando: el medio de los suyos que tiraron o recibieron hace poco. Si nadie, la casa del otro: lo de adelante es lo que está más cerca. */
export function pelea(P, b) {
  let x = 0, z = 0, n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] !== OBR && !P.fuera[i] && P.t - Math.max(P.golpeT[i], P.tiroT[i]) < TIROS) { x += P.x[i]; z += P.z[i]; n++; } } return n ? { x: x / n, z: z / n } : P.mapa.bases[1 - b];
}
const deCerca = (P, L, { x, z }) => L.sort((i, j) => d2(P, i, x, z) - d2(P, j, x, z) || i - j), suyas = (P, b, si) => { const L = []; for (let a = 0; a < P.cuantas[b]; a++) if (si(P.lista[b][a])) L.push(P.lista[b][a]); return L; };
const medio = (P, b, L) => { if (!L.length) return P.mapa.bases[b]; let x = 0, z = 0; for (const i of L) { x += P.x[i] / L.length; z += P.z[i] / L.length; } return { x, z }; };
/** De un montón repartido, uno de verdad: el que más tiene alrededor. El promedio de dos grupos cae en el pasto. */
const grueso = (P, b, L) => { let m = -1, k = 0; for (const i of L) { let n = 0; for (const j of L) if (d2(P, j, P.x[i], P.z[i]) < 900) n++; if (n > k) { k = n; m = i; } } return m < 0 ? P.mapa.bases[b] : { x: P.x[m], z: P.z[m] }; };
/**
 * Lo que se le viene encima: donde hay más tropa del otro a `cerca` metros de algo suyo o, con `casa`, de algo construido. `null`, o `{ x, z, v, tira, va }`: cuánto vale, si ya le están pegando, y cuánto cuenta para prender a alguien,
 * que la nave que da vueltas sin tirar cuenta un tercio: una sola le sacaba el 6 % de la cosecha.
 */
export function viene(P, b, cerca = HOJA.cerca, casa = false) {
  const o = 1 - b, R = cerca * cerca; let m = null; if (enTregua(P)) return null;
  for (let a = 0; a < P.cuantas[o]; a++) {
    const i = P.lista[o][a]; if (!esTropa(P, i) || P.fuera[i] || !(P.visto[i] > 0)) continue; const x = P.x[i], z = P.z[i]; let si = P.edis[b].some((e) => d2(P, e, x, z) < R); for (let q = 0; q < P.cuantas[b] && !si && !casa; q++) si = d2(P, P.lista[b][q], x, z) < R; if (!si) continue;
    const v = P.pesa(o, x, z, 70); if (!m || v > m.v) m = { x, z, v, tira: false, va: v };
  }
  if (!m) return null; m.tira = P.edis[b].some((e) => P.t - P.golpeT[e] < 5 && d2(P, e, m.x, m.z) < R) || suyas(P, b, (i) => P.t - P.golpeT[i] < 5 && d2(P, i, m.x, m.z) < R).length > 0; if (!m.tira) for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.clase[P.tipo[i]] === 2 && !P.fuera[i] && d2(P, i, m.x, m.z) < 4900) m.va -= (1 - HOJA.aire) * P.ley[o].pesa(P, o, i); } return m;
}
const tirando = (P, b) => { for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] !== OBR && P.t - Math.max(P.golpeT[i], P.tiroT[i]) < TIROS) return true; } return false; };

/* ---------------------------------------------------------------- prender y apagar */
/** El obrero deja su lugar en el campo para otro, y se acuerda de cuál era. El que está levantando algo se queda con su obra. */
function descansa(P, i, como) { P.marca[i] = como; P.vence[i] = 0; if (P.tipo[i] === OBR && P.oficio[i] === JUNTAR) P.lazo[i] = P.sueltaPuesto(i); }
function despierta(P, i, ya = false) { P.marca[i] = PRENDIDA; P.vence[i] = ya ? 0 : P.t + HOJA.prende; if (P.tipo[i] === OBR && !P.oficio[i]) { P.aJuntar(i, P.lazo[i]); P.lazo[i] = -1; } }
/** Los obreros que se pueden apagar para hacerle lugar a la tropa: los más lejanos a ella primero, y al final los que están levantando algo. */
const ceden = (P, b, salvo, p) => deCerca(P, suyas(P, b, (i) => P.tipo[i] === OBR && !apagada(P, i) && !salvo.has(i)), p).reverse().sort((i, j) => (P.oficio[i] === LEVANTAR) - (P.oficio[j] === LEVANTAR));
/**
 * Qué cambia si se quiere prender a `L`, en ese orden: `{ prende, apaga }`. Lo que entra, entra; para lo demás se apaga a los de `C`, en su orden. La que no entra ni así, queda como está, y se prueba con la que sigue.
 */
function cambio(P, b, L, C) {
  let libre = computo(P, b) - gasta(P, b), k = 0, da = 0; for (const i of C) da += F.pob[P.tipo[i]]; const prende = [], apaga = [];
  for (const i of L) { const p = F.pob[P.tipo[i]]; if (libre + da < p) continue; while (libre < p) { const q = F.pob[P.tipo[C[k]]]; apaga.push(C[k++]); libre += q; da -= q; } libre -= p; prende.push(i); } return { prende, apaga };
}
/** Lo que haría «Todo a la guerra» ahora. `si`: a quiénes; sin nada, a todos los que duermen. */
export function aGuerra(P, b, si = apagada) { const p = pelea(P, b), L = deCerca(P, suyas(P, b, (i) => P.tipo[i] !== OBR && si(P, i)), p); return cambio(P, b, L, ceden(P, b, new Set(), p)); }
/** Y «Todo al trabajo»: se apaga la tropa que está más lejos de la pelea, la que haga falta. */
export function aTrabajo(P, b) { const p = pelea(P, b), B = P.mapa.bases[b], L = deCerca(P, suyas(P, b, (i) => P.tipo[i] === OBR && apagada(P, i)), B); return cambio(P, b, L, deCerca(P, suyas(P, b, (i) => P.tipo[i] !== OBR && !apagada(P, i)), p).reverse()); }
/** Un grupo, con la W: la tropa hace lugar apagando obreros que no son del grupo; un obrero sólo entra si hay lugar. */
export function deGrupo(P, b, ids) { const p = medio(P, b, ids), L = ids.filter((i) => apagada(P, i)), salvo = new Set(ids); const A = cambio(P, b, deCerca(P, L.filter((i) => P.tipo[i] !== OBR), pelea(P, b)), ceden(P, b, salvo, p)); let libre = computo(P, b) - gasta(P, b); for (const i of A.apaga) libre += F.pob[P.tipo[i]]; for (const i of A.prende) libre -= F.pob[P.tipo[i]]; for (const i of L) if (P.tipo[i] === OBR && libre >= 1) { A.prende.push(i); libre--; } return A; }
/** Lo que le toca al grupo con un toque: si alguno duerme y se puede prender, prenderlos (1); si no, apagarse todos (0). */
export const toque = (P, b, ids) => { const n = ids.filter((i) => apagada(P, i)).length; return n && (n === ids.length || (!enApagon(P, b) && deGrupo(P, b, ids).prende.length)) ? 1 : 0; };
/** 6. Se puede pasar de la raya sólo con la tropa en marcha: con la mayor parte prendida, o sin más lugar para prender. */
export const enGuerra = (P, b) => { const { tropa, tropaOn } = cuenta(P, b); return tropaOn > 0 && (2 * tropaOn >= tropa || !aGuerra(P, b).prende.length); };
/** Por qué no hay a quién prender: no hay nadie, ya están todos, o no entra ninguno más. */
const porque = (P, b, k) => { const Q = cuenta(P, b), [n, on] = k ? [Q.tropa, Q.tropaOn] : [Q.obr, Q.obrOn]; return on < n ? 'computo' : k ? (n ? 'prendida' : 'sintropa') : 'turno'; };
function hacelo(P, { prende, apaga }) { for (const i of apaga) descansa(P, i, SOLA); for (const i of prende) despierta(P, i); }

/** 4. Lo que no entra se apaga solo, y lo que se apagó solo se prende cuando hay lugar. */
function ajusta(P, b) {
  const p = pelea(P, b); let libre = computo(P, b) - gasta(P, b); const on = (si) => suyas(P, b, (i) => !apagada(P, i) && (P.tipo[i] === OBR) === si);
  if (libre < 0) { const van = []; for (const i of [...ceden(P, b, new Set(), p), ...deCerca(P, on(false), p).reverse()]) { if (libre >= 0) break; descansa(P, i, SOLA); libre += F.pob[P.tipo[i]]; van.push(i); } const { x, z } = grueso(P, b, van); P.di(b, 'apaga', b, x, z, { n: van.length }); }
  else if (!enApagon(P, b)) for (const si of [false, true]) for (const i of deCerca(P, suyas(P, b, (i) => P.marca[i] === SOLA && (P.tipo[i] === OBR) === si), si ? P.mapa.bases[b] : p)) { const q = F.pob[P.tipo[i]]; if (q <= libre) { despierta(P, i); libre -= q; } }
  // la apagada que ni con todos los obreros dormidos entraría no asusta a nadie: ver `pesa`
  let queda = computo(P, b); for (const i of on(false)) queda -= F.pob[P.tipo[i]]; for (const i of deCerca(P, suyas(P, b, (i) => P.tipo[i] !== OBR && apagada(P, i)), p)) { const q = F.pob[P.tipo[i]]; if (q <= queda) { queda -= q; P.vence[i] = 0; } else P.vence[i] = -1; }
}
/** 6. Todo prendido, aunque no entre. */
function sobrecarga(P, b) {
  const X = P.propio[b], { x, z } = pelea(P, b), L = suyas(P, b, (i) => P.tipo[i] !== OBR && !apagada(P, i)), c = P.t - Math.max(...L.map((i) => Math.max(P.golpeT[i], P.tiroT[i]))) < TIROS ? { x, z } : grueso(P, b, L); X.carga = Math.floor(P.t + 1e-6) + HOJA.carga; X.veces++; X.guerra = 1; for (const i of suyas(P, b, (i) => apagada(P, i))) despierta(P, i); P.di(2, 'carga', b, c.x, c.z, { n: HOJA.carga });
}
/** Y se corta: la mitad de la tropa y la mitad de los obreros, contando lugares, empezando por los que están más cerca de la casa del otro. */
function corte(P, b) {
  const X = P.propio[b], O = P.mapa.bases[1 - b], van = []; X.carga = 0; X.apagon = P.t + HOJA.apagon; X.vuelve = X.apagon + HOJA.vuelve;
  for (const si of [false, true]) { const L = deCerca(P, suyas(P, b, (i) => (P.tipo[i] === OBR) === si), O); let n = 0, h = 0; for (const i of L) n += F.pob[P.tipo[i]]; for (const i of L) { if (2 * h >= n) break; h += F.pob[P.tipo[i]]; descansa(P, i, SOLA); if (!si) van.push(i); } }
  const { x, z } = grueso(P, b, van); P.ponMal(b, 'apagon', X.apagon, x, z);
}

/* ---------------------------------------------------------------- la computadora */
const IA = Object.freeze({ guardia: 3, obr: de(18, 32, 38, 40), herrW: de(17, 24, 30), cerca: 62, sobra: 1.3, todo: 3, aguanta: 6, junto: 80, golpeada: 0.65, sana: 0.97, hay: 500, par: de(0.9, 1.8), encima: 36, pelean: 0.3, parte: 0.85, vuelta: 14, atras: 80, queda: 0.35, puesto: 10 });   // cuántos lugares antes de llenarse levanta otro Datacenter · obreros por etapa, y con cuántos cada Herramienta: con obreros dormidos, que rinda más cada uno que anda · a cuántos metros de lo suyo le importa lo que viene · cuántas veces lo que viene prende, y cuántas si ya le tiran · segundos antes de cambiar de idea · metros de una pelea · con menos de esta vida se la pone a dormir, y hasta cuánto · para pasarse: cuánta gente tiene que haber enfrente, entre qué y qué veces lo del otro tiene que valer lo suyo, a cuántos metros es de cerca, qué parte de los otros tiene que estar tirando y qué parte de lo suyo tiene que estar ahí · los últimos segundos, para irse atrás; cuántos metros, y sólo si al otro le queda más de esta parte de lo suyo · a cuántos metros de su lugar ya llegó el que cuida un pueblo
/** 6. ¿Vale la pena pasarse? Es una pelea de verdad: casi todo lo suyo está ahí, están encima y tirándose, y viene pareja o un poco mejor. En las chicas se pierde más de cosecha que lo que se gana, y de lejos el otro recula y vuelve cuando se corta. Está medido: ver EQUILIBRIO.md. */
export function pasarse(P, b, ids = suyas(P, b, (i) => esTropa(P, i) && !P.fuera[i])) {
  const o = 1 - b, suma = (L) => { let v = 0; for (const i of L) v += P.ley[b].pesa(P, b, i); return v; }, R = IA.junto * IA.junto, tiran = ids.filter((i) => !apagada(P, i) && P.t - P.tiroT[i] < 2.5); if (tiran.length < 3) return false;
  const { x, z } = medio(P, b, tiran), hay = P.pesa(o, x, z, IA.junto), r = suma(ids.filter((i) => !apagada(P, i) && d2(P, i, x, z) < R)) / (hay + 1); if (hay < IA.hay || r < IA.par[0] || r > IA.par[1]) return false;
  const suyos = suyas(P, o, (i) => esTropa(P, i) && d2(P, i, x, z) < R), pelean = suyos.filter((i) => P.t - P.tiroT[i] < 2.5).length, encima = tiran.filter((i) => suyos.some((e) => d2(P, i, P.x[e], P.z[e]) < IA.encima * IA.encima)).length;
  return r * (hay + 1) >= IA.parte * suma(ids) && pelean >= suyos.length * IA.pelean && encima * 2 >= tiran.length;
}
/** Una vez por segundo: quién tiene que estar prendido. La tropa que va a algún lado, y la que haga falta para lo que viene; con lo demás, a trabajar. */
function gesto(E) {
  const P = E.P, b = E.bando, X = P.propio[b], S = P.eco[b], Y = E.suyo, t = P.t, orden = (o) => P.orden(b, { q: 'propio', ...o }), luz = (ids, n) => { if (!ids.length || !orden({ v: 'luz', ids, n })) return false; if (n) for (const i of ids) { const u = E.de.get(i); if (u) u.o = ''; } return true; };
  { const C = computo(P, b) + HOJA.datacenter * E.obras.filter((e) => P.tipo[e] === VIV).length; if (S.pob + IA.guardia > C && datacenters(P, b) < HOJA.tope[S.et]) E.obra('vivienda', S.pob > C + 4 ? 2 : 1); } if (X.carga || X.apagon > t) {
    const M = E.main, B = P.mapa.bases[b], hasta = X.carga ? X.carga + HOJA.apagon : X.apagon, quedan = P.pesa(1 - b) > IA.queda * P.pesa(b); E.tNo = Math.max(E.tNo, hasta); if (quedan && M.st === 'va' && !M.T.cuida && M.t0 > hasta - HOJA.apagon - HOJA.carga) E.aguanta(M, M.cx, M.cz);   // lo que vale de más es por veinte segundos: con eso no se empieza nada nuevo
    // los corrió, pero les queda con qué volver: los últimos segundos son para irse atrás, que donde esté cuando se corte se le duerme la mitad
    if (quedan && X.carga && M.ids.length && M.st !== 'huye' && t > X.carga - IA.vuelta && P.pesa(1 - b, M.cx, M.cz, 75) < HOJA.viene / 2 && !M.ids.some((i) => t - P.tiroT[i] < 2)) { const q = Math.min(1, IA.atras / (Cuentas.hypot(B.x - M.cx, B.z - M.cz) + 1)); E.huye(M, { x: M.cx + (B.x - M.cx) * q, z: M.cz + (B.z - M.cz) * q }); }
    return;
  }
  const V = viene(P, b, IA.cerca), ya = V && (V.va >= HOJA.viene || V.tira) ? V : null, quiere = new Set();
  for (const i of E.ej) { const u = E.de.get(i), q = u?.sq; if (q && (q.st !== 'aguanta' || !u.lleg || (q.pt !== undefined && d2(P, i, q.x, q.z) > IA.puesto * IA.puesto))) quiere.add(i); }   // el que le tocó cuidar un pueblo (`trato.deja`), hasta que está ahí
  if (ya) { let v = 0; for (const i of deCerca(P, E.ej.slice(), ya)) { if (v >= (ya.tira ? IA.todo : IA.sobra) * ya.v) break; if (P.vence[i] < 0) continue; quiere.add(i); v += E.vale(i); } }
  const L = E.ej.filter((i) => quiere.has(i));
  if (pasarse(P, b, E.ej)) { if (orden({ v: 'todos', k: CARGA })) return; } const duermen = L.filter((i) => apagada(P, i)); if (duermen.length && luz(duermen, 1)) { Y.baja = t; return; }
  // nadie los necesita: los golpeados a dormir, que es como se curan; y si hay obreros apagados, la tropa que les saca el lugar
  const sobran = E.ej.filter((i) => !quiere.has(i) && !apagada(P, i) && P.ord[i] === 0 && t - Math.max(P.golpeT[i], P.tiroT[i]) > IA.aguanta), mal = E.ej.filter((i) => !apagada(P, i) && t - P.golpeT[i] > 3 && (E.de.get(i)?.cura >= 0 || (!quiere.has(i) && P.hp[i] < P.hpMax[i] * IA.golpeada)) && !P.pesa(1 - b, P.x[i], P.z[i], 62)); if (mal.length && luz(mal, 0)) return;
  let faltan = 0; for (const i of E.W) if (P.marca[i] === SOLA) faltan++; faltan -= computo(P, b) - gasta(P, b);
  if (faltan > 0 && t - (Y.baja ?? -99) > IA.aguanta) { const van = []; for (const i of deCerca(P, sobran.slice(), P.mapa.bases[1 - b]).reverse()) { if (faltan <= 0) break; van.push(i); faltan -= F.pob[P.tipo[i]]; } if (van.length && luz(van, 0)) { Y.baja = t; return; } }
  // y si sobra lugar, que ande: la que ya está sana, sin apagar a nadie
  let libre = computo(P, b) - gasta(P, b); const sube = E.ej.filter((i) => P.marca[i] === MANO && P.hp[i] >= P.hpMax[i] * IA.sana && (libre -= F.pob[P.tipo[i]]) >= 0); if (sube.length && t - (Y.sube ?? -99) > IA.aguanta) { Y.sube = t; luz(sube, 1); }
}

export default congela({
  ...COMUN, clave: 'ASC', da: 0, miedo: 0, motivos: ['apagada', 'computo', 'carga', 'apagon', 'guerra', 'sintropa', 'prendida', 'turno', 'topedc', 'nocome'],
  /* 1. No come. 2. El Datacenter, en el lugar de la Vivienda */
  caja: { c: ['h', HOJA.come] },
  cosa(P, b, k, en) { const c = COMUN.cosa(P, b, k, en); if (!c) return c; if (k === 'vivienda') return { et: c.et, $: { ...HOJA.casa }, t: HOJA.tarda }; if (c.$.c) { c.$.h += Math.round(c.$.c * HOJA.come + 1e-6); c.$.c = 0; } return c; },
  baja(P, b, c) { return c.k === 'c' ? -1 : COMUN.baja(P, b, c); },
  donde(P, b, k, x, z, fino) { return !fino && k === 'vivienda' && datacenters(P, b) >= HOJA.tope[P.eco[b].et] ? 'topedc' : COMUN.donde(P, b, k, x, z, fino); },
  /** 3. Todos los que tiene, prendidos o no, contra una vez y media lo que puede prender. El tope es el de esta etapa, con todos los Datacenters puestos. */
  cupo(P, b) { const c = computo(P, b); let n = 0; for (const e of P.edis[b]) if (P.tipo[e] === VIV && P.obra[e] >= 1) n++; return { usa: COMUN.cupo(P, b).usa, hay: Math.floor(HOJA.mas * c), max: Math.floor(HOJA.mas * (c + HOJA.datacenter * Math.max(0, HOJA.tope[P.eco[b].et] - n))) }; },
  /** 7. El Desguace, en el lugar de la Huerta: lo mismo, y da chatarra. */
  campo: { huerta: { ...COMUN.campo.huerta, k: 'h', clase: 'fierros' } },

  anota() { return { carga: 0, apagon: 0, vuelve: 0, veces: 0, rotas: 0, alerta: 0, propuso: 0, aprobo: 0, guerra: 0, cerca: 0 }; },
  /** 9. Seis obreros, a los fierros. */
  arranca(P, b, vuelta, { caja, obreros }) {
    if (!vuelta) return COMUN.arranca(P, b, vuelta, { caja: { c: 0, h: Math.round(caja.h * HOJA.caja), l: caja.l }, obreros });
    const { x, z } = P.mapa.bases[b], s = x < 0 ? 1 : -1; for (let j = 0; j < obreros; j++) { const i = P.crea(b, 'obr', x + s * 12.5, z + (j - (obreros - 1) / 2) * 2.4, (s * Math.PI) / 2); if (i < 0) continue; let k = elige(P, b, P.x[i], P.z[i], 'h'); if (k < 0) k = elige(P, b, P.x[i], P.z[i], null); if (k >= 0) asigna(P, i, k); }
  },
  /** Un pueblo vacío lo toma un robot armado y prendido, en 15 s; el ajeno, a tiros, y queda suyo. */
  toma: tomaPor({ quien: (P, i) => P.tipo[i] !== OBR && !quieta(P, i), cuantos: 1, radio: 24, seg: 15 }),

  /** 3 y 4. La apagada no anda ni tira; la recién salida, si no entra, nace apagada. */
  paso(P, b) {
    const c = enCarga(P, b); let libre = null; for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a]; if (!P.marca[i]) { if (c) P.marca[i] = PRENDIDA; else { if (libre === null) { libre = computo(P, b, P.paradoA); for (let q = 0; q < P.cuantas[b]; q++) if (P.marca[P.lista[b][q]] === PRENDIDA) libre -= F.pob[P.tipo[P.lista[b][q]]]; } const p = F.pob[P.tipo[i]]; if (p <= libre && !enApagon(P, b)) { libre -= p; P.marca[i] = PRENDIDA; } else P.marca[i] = SOLA; P.vence[i] = 0; P.lazo[i] = -1; } }
      if (quieta(P, i)) { P.freno[i] *= 0; P.mudo[i] = 1; }
    }
  },
  segundo(P, b) {
    const X = P.propio[b]; for (const e of P.edis[b]) if (P.tipo[e] === VIV && !P.marca[e]) { P.marca[e] = 1; const f = HOJA.vida / P.hpMax[e]; P.hpMax[e] *= f; P.hp[e] *= f; }
    if (X.carga && P.t >= X.carga - 1e-6) corte(P, b); else if (X.apagon && P.t >= X.apagon - 1e-6) { X.apagon = 0; X.cerca = P.t; P.quitaMal(b, 'apagon'); const { x, z } = grueso(P, b, suyas(P, b, (i) => P.marca[i] === SOLA && P.tipo[i] !== OBR)); P.di(2, 'vuelve', b, x, z); }
    for (const i of suyas(P, b, (i) => apagada(P, i) && P.tipo[i] === OBR && P.oficio[i] === JUNTAR)) P.lazo[i] = P.sueltaPuesto(i);   // el que salió apagado, o el que terminó dormido la obra en la que estaba
    /* en guerra, la tropa que se durmió sola se prende sola: la que recién sale y, cuando vuelve la luz, la que se había cortado. La que apagó su dueño, no */
    const anda = !X.carga && !X.apagon; if (anda && X.guerra === 1) hacelo(P, aGuerra(P, b, (Q, i) => Q.marca[i] === SOLA)); if (!X.carga) ajusta(P, b);
    /* PLAN-41 propone. La guerra: vienen a algo construido y hay tropa que se podría prender; lejos de casa no dice nada, que ahí el que fue es él */
    const V = viene(P, b, HOJA.cerca, true), hay = !!V && V.va >= HOJA.viene, n = hay && anda && !X.alerta ? aGuerra(P, b).prende.length : 0; if (n) { X.propuso++; X.alerta = 1; P.di(b, 'propone', b, V.x, V.z, { n }); } else if (!hay) X.alerta = 0;
    /* y la vuelta: hubo alguien, hace rato que no queda nadie ni se tira, y hay obreros durmiendo */
    if (X.guerra && anda) {
      const U = viene(P, b); if ((U && U.va >= HOJA.viene) || tirando(P, b)) { X.cerca = P.t; X.guerra = 1; } else if (X.guerra === 1 && X.cerca && P.t - X.cerca >= HOJA.calma) { const L = aTrabajo(P, b).prende; X.guerra = L.length ? 2 : 0; if (L.length) { const { x, z } = grueso(P, b, L); P.di(b, 'calma', b, x, z, { n: L.length }); } }
    }
    /* el socorro: sin un obrero, chatarra para uno; sin ningún campo, para un Desguace */
    if (!P.edis[b].some((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1)) return; const S = P.eco[b], uno = suyas(P, b, (i) => P.tipo[i] === OBR).length > 0 || P.edis[b].some((e) => P.cola[e].some((q) => q.sale.includes('obr'))), tope = !uno ? P.cuesta(b, 'obr').h : !P.campos.some((c) => c.q > 0 && c.baja[b] >= 0) ? P.cuesta(b, 'huerta').h : 0; if (S.r.h < tope) P.entra(b, 'h', Math.min(SOCORRO, tope - S.r.h));
  },
  /** 5. Descansar es recargar, y no se cura de otra manera. */
  cura(P, b, i) { return apagada(P, i) ? HOJA.descansa : 0; },
  /** 6. Le rompieron un Datacenter en plena sobrecarga: se corta ahí. */
  cayo(P, b, id, por, bd) { const X = P.propio[b]; if (P.bando[id] === b && P.tipo[id] === VIV && P.obra[id] >= 1 && X.carga > P.t) { X.carga = P.t; if (bd === 1 - b) X.rotas++; } return false; },
  golpe(P, b, v, g) { return P.bando[g.e] !== b && enCarga(P, b) && !(g.de >= 0 && F.edif[P.tipo[g.de]]) ? v * HOJA.golpe : v; },

  /** A los apagados no los mueve nadie; los demás de esa orden, sí van. Y con la comida no se hace nada. */
  contesta(P, b, o) {
    if (o.q === 'trueque') return o.de === 'c' || o.a === 'c' ? 'nocome' : ''; if (!o.ids?.length) return ''; const van = o.ids.filter((i) => !apagada(P, i)); return van.length === o.ids.length ? '' : van.length ? { ...o, ids: van } : 'apagada';
  },

  hace: {
    /** 3 y 4: prender o apagar un grupo. `n`: 0, apagarlo; 1, prenderlo; sin nada, lo que le toque. */
    luz: { lleva: 'iN', haz(P, b, o, deveras) {
      const X = P.propio[b], n = o.n ?? toque(P, b, o.ids); if (n > 1) return 'nada'; if (enCarga(P, b)) { P.noEn = Math.max(0, X.carga - P.t); return 'carga'; }
      if (!n) { if (!o.ids.some((i) => !apagada(P, i))) return 'apagada'; if (deveras) for (const i of o.ids) descansa(P, i, MANO); return ''; }
      if (!o.ids.some((i) => apagada(P, i))) return 'ya'; if (enApagon(P, b)) { P.noEn = X.apagon - P.t; return 'apagon'; } const A = deGrupo(P, b, o.ids); if (!A.prende.length) return 'computo'; if (!deveras) return ''; if (X.alerta === 1) { X.aprobo++; X.alerta = 2; } hacelo(P, A); return '';
    } },
    /** 4 y 6: todo al trabajo (0), todo a la guerra (1), sobrecargar (2). */
    todos: { lleva: 'k', haz(P, b, o, deveras) {
      const X = P.propio[b], k = o.k, en = (h, no) => { P.noEn = Math.max(0, h - P.t); return no; }; if (k !== TRABAJO && k !== GUERRA && k !== CARGA) return 'nada'; if (enCarga(P, b)) return en(X.carga, 'carga'); if (enApagon(P, b)) return en(X.apagon, 'apagon');
      if (k === CARGA) { if (enTregua(P)) return en(TREGUA, 'tregua'); if (P.t < X.vuelve) return en(X.vuelve, 'espera'); if (!enGuerra(P, b)) return cuenta(P, b).tropa ? 'guerra' : 'sintropa'; if (deveras) sobrecarga(P, b); return ''; }
      const A = k ? aGuerra(P, b) : aTrabajo(P, b); if (!A.prende.length && (k || !X.guerra)) return porque(P, b, k); if (!deveras) return ''; if (k && X.alerta === 1) { X.aprobo++; X.alerta = 2; } X.guerra = k; X.cerca = 0; hacelo(P, A); return '';
    } },
  },

  /* ---------------------------------------------------------------- para la computadora */
  ia: {
    ...COMUN.ia,
    /** El Cuartel, a los 0:45: con la tropa barata y antes de eso, a los 3:00 tenía el triple que el Shogunato y se quedaba con el mapa. No junta comida: esa parte va a la chatarra. Nadie vuelve a casa a curarse, que se cura durmiendo donde está. */
    manera(E) { const et = E.P.eco[E.bando].et; return { hue0: 60, cuar0: 45, obr: IA.obr, herr0: 420, herrW: IA.herrW, herr1: 1, reparto: [null, { c: 0, h: 380, l: 0 }, { c: 0, h: 380, l: 60 }, { c: 0, h: 410, l: 60 }, { c: 0, h: 390, l: 80 }][et] }; },
    gesto,
    ordena(E, ids) { return ids.filter((i) => !apagada(E.P, i)); },
  },
  /** La apagada cuenta entera mientras se pueda prender: en dos segundos está tirando. La que no entra de ninguna manera, y la que se durmió en el apagón, nada. */
  pesa(P, b, i) { const v = COMUN.pesa(P, b, i); return !v || !apagada(P, i) ? (v && enCarga(P, b) ? v * HOJA.golpe : v) : P.vence[i] < 0 || enApagon(P, b) ? 0 : v; },
  /** Por donde le duele: los Datacenters. En plena sobrecarga, el doble: es la manera de cortársela. */
  flanco(P, b) { const L = [], vale = enCarga(P, b) ? 2 : 1.3; for (const e of P.edis[b]) if (P.tipo[e] === VIV && P.obra[e] >= 1) L.push({ x: P.x[e], z: P.z[e], id: e, vale }); return L; },
  /** Contra ella: por dos lados, que no le alcanza para los dos. Al rojo, no se le entra; cuando se le corta la luz, sí. */
  trato(P, b) { if (!enCarga(P, b)) return { puntas: 2 }; const { x, z } = pelea(P, b); return { puntas: 2, esperaHasta: P.propio[b].carga, noEntrar: [{ x, z, r: HOJA.cerca }] }; },
});
