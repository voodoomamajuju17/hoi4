/**
 * Albión: la gente a pie aguanta más y el obrero camina más rápido (`VENTAJA.ZAL`, ventajas.js), y un poder: Treparse. Los obreros se le suben a una máquina del otro; con tres arriba no anda ni tira, y la rompen a martillazos.
 * Su unidad, el Tejón (`tej`), cava trincheras que quedan y que usa cualquiera.
 * Las reglas numeradas son las de plan/facciones/hojas/ZAL.md, y sus números están en `HOJA`. Lo que acá no se nombra es lo de todas: el que no aprieta la W ni saca un Tejón juega, paso por paso, la partida de la ventaja sola (pruebas/propio/ZAL.mjs).
 * `P.propio[b]` nace vacío, y recién al usar algo anota:
 *   van      los obreros que van o ya están arriba: [{ i, g, m, gm, t, n, c, o, go, x, z, dijo, fin }]. m: a qué máquina · t: cuándo salieron · n: en qué paso se subió; 0, todavía no · c, o: a qué campo o a qué obra vuelve · x, z: dónde estaba
 *   veces    cuántas veces se mandó · rotas, solas: máquinas que rompieron, y cuántas de ésas no tenían dos a pie al lado · valen: lo que costaban · caen: obreros que no volvieron
 *   cavan    las que se están cavando o esperan: [{ i, g, x, z, x2, z2, d, h, e, corta }]. d: metros · h: cuántos lleva · e: 0, espera su turno; 1, va para ahí; 2, cava
 *   zanjas   las suyas que quedaron, por número de `P.pisos`, de la más vieja a la más nueva · cavadas: cuántas hizo
 */
import { F, T, BARCO, CELDA } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { enTregua } from './reglas.js';
import { franja } from './piso.js';
import { PROPIA, SUBIDO, LEVANTAR, camina, mira2, tomaObra } from '../obreros.js';
import { dana, aguante } from '../combate.js';
import * as Cuentas from '../cuentas.js';

/**
 * bastan: con cuántos arriba no anda ni tira, y `bestia`, la Bestia · entran: cuántos caben arriba de una, y `fila`, cuántos se le pueden mandar a la Bestia: los que sobran esperan abajo a que caiga uno · golpe: lo que le saca cada uno por segundo, tenga el blindaje que tenga (son 30 cada 1,2 s: con 15 rompían media máquina por partida y no movía nada) · van: cuántos a la vez, por etapa · llega: metros de la chapa a los que ya se sube · corren: segundos que la persiguen
 * largo, corto y ancho: metros de una trinchera; menos que `corto`, no se cava · cava: segundos para una de `largo` · tapa: qué parte de cada tiro no entra · zanjas: cuántas quedan; la que sigue borra la más vieja
 */
export const HOJA = Object.freeze({ bastan: 3, bestia: 6, entran: 6, fila: 10, golpe: 25, van: Object.freeze([4, 8, 12, 12]), llega: 1.2, corren: 20, largo: 24, corto: 8, ancho: 5, cava: 20, tapa: 0.3, zanjas: 3 });
const OBR = T.obr, TEJ = T.tej, d2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z);

/* ---------------------------------------------------------------- treparse: preguntas, para la ley, la computadora y la pantalla */
/** Con cuántos arriba esa máquina no anda ni tira. */
export const bastan = (P, m) => (P.tipo[m] === T.bes ? HOJA.bestia : HOJA.bastan);
/** A cuántos se le puede mandar. */
export const lugar = (P, m) => (P.tipo[m] === T.bes ? HOJA.fila : HOJA.entran);
/** Cuántos obreros pueden estar yendo o arriba a la vez. */
export const cuantos = (P, b) => HOJA.van[P.eco[b].et - 1];
export const van = (P, b) => P.propio[b].van ?? [];
/** Los que van para esa máquina o ya están arriba. */
export const aEsa = (P, b, m) => van(P, b).filter((q) => q.m === m && q.gm === P.gen[m]);
/** Los de `b` que ya están arriba de ésa. */
export const arribaDe = (P, b, m) => { let n = 0; for (const q of van(P, b)) if (q.n && q.m === m && q.gm === P.gen[m] && P.vivo[q.i] && P.gen[q.i] === q.g) n++; return n; };
/** Segundos que tardan `n` en romperla desde que están arriba. */
export const rompen = (P, m, n) => (n > 0 ? (P.hp[m] * aguante(P, m)) / (n * HOJA.golpe) : Infinity);
/** La gente armada a pie del otro que hay al lado: la que los baja. */
export function cuidan(P, b, m, r = 25) { let n = 0; for (let a = 0, L = P.lista[1 - b]; a < P.cuantas[1 - b]; a++) { const i = L[a], t = P.tipo[i]; if (F.inf[t] && F.arma[t] && !P.fuera[i] && P.vivo[i] && d2(P, i, P.x[m], P.z[m]) < r * r) n++; } return n; }
/** 1. A qué no se trepa: por qué, o ''. */
export function noSeTrepa(P, b, m) {
  if (m === undefined || !P.vivo[m]) return 'sinmaquina'; const t = P.tipo[m]; if (F.edif[t]) return 'edificio'; if (P.bando[m] !== 1 - b) return 'propia'; if (F.clase[t] === 2) return 'vuela'; if (F.red[t] === BARCO) return 'barco'; if (F.clase[t] !== 1) return 'apie';
  return P.flota[m] ? 'aflote' : P.fuera[m] || !(P.visto[m] > 0) ? 'sinmaquina' : '';
}
const sigue = (P, q) => P.vivo[q.i] && P.gen[q.i] === q.g, entera = (P, q) => P.vivo[q.m] && P.gen[q.m] === q.gm && !P.fuera[q.m] && !P.flota[q.m];

/* ---------------------------------------------------------------- treparse: lo que pasa */
/** 1 y 6. A quiénes de esos obreros se manda: los que ya van a otra y no se subieron pueden cambiar; de los demás, los más cercanos, hasta los que entran arriba y los que van a la vez. */
function manda(P, b, ids, m) {
  const V = van(P, b), O = ids.filter((i) => P.tipo[i] === OBR && P.oficio[i] !== SUBIDO); if (!O.length) return { no: 'quienes' }; const no = noSeTrepa(P, b, m); if (no) return { no: m === undefined && V.length >= cuantos(P, b) ? 'muchos' : no };
  const ya = new Set(aEsa(P, b, m).map((q) => q.i)), L = O.filter((i) => !ya.has(i)); if (!L.length) return { no: 'yavan' }; const cambian = V.filter((q) => !q.n && L.includes(q.i)).length, hay = cuantos(P, b) - (V.length - cambian), caben = lugar(P, m) - ya.size;
  if (caben <= 0) return { no: 'llena' }; if (hay <= 0) return { no: 'muchos' }; return { no: '', L: L.sort((i, j) => d2(P, i, P.x[m], P.z[m]) - d2(P, j, P.x[m], P.z[m]) || i - j).slice(0, Math.min(hay, caben)) };
}
function salen(P, b, L, m) {
  const X = P.propio[b]; X.van ??= []; for (const i of L) {
    const era = X.van.findIndex((q) => q.i === i), de = era >= 0 ? X.van.splice(era, 1)[0] : null, obra = P.oficio[i] === LEVANTAR ? P.tarea[i] : -1, x = P.x[i], z = P.z[i]; P.tomaFaena(i, m, P.x[m], P.z[m]); P.firme[i] = 1;
    X.van.push({ i, g: P.gen[i], m, gm: P.gen[m], t: P.t, n: 0, c: P.campoDe_[i], o: de ? de.o : obra, go: de ? de.go : obra >= 0 ? P.gen[obra] : 0, x: de ? de.x : x, z: de ? de.z : z, dijo: 0, fin: 0 });
  }
  X.veces = (X.veces ?? 0) + 1; P.di(1 - b, 'vienen', b, P.x[m], P.z[m], { n: L.length, id: m });
}
/** 5. Vuelve solo a lo que hacía: su obra, su campo o el lugar donde estaba. */
function vuelve(P, b, q) {
  const i = q.i; if (q.o >= 0 && P.vivo[q.o] && P.gen[q.o] === q.go && P.obra[q.o] < 1) return tomaObra(P, i, q.o); if (q.c >= 0 && P.aJuntar(i, q.c)) return true; return P._tropa(b, { q: 'mover', ids: [i], x: q.x, z: q.z }, { callada: true });
}
/** Uno por paso: el que va corre atrás de la máquina, y al que llega se lo sube el núcleo (`P.trepa`). Si ya hay seis, espera abajo; si no la alcanza, se vuelve. */
function corre(P, i) {
  const b = P.bando[i], q = van(P, b).find((w) => w.i === i && w.g === P.gen[i]); if (!q) return false; if (!entera(P, q) || P.t - q.t > HOJA.corren) { q.fin = entera(P, q) ? 2 : 1; return false; }
  const m = q.m, t = P.tipo[m], d = Math.sqrt(d2(P, i, P.x[m], P.z[m])) - F.radio[t] - F.eje[t] - F.radio[OBR]; if (d > HOJA.llega) { camina(P, i, P.x[m], P.z[m]); return true; }
  if (P.trepan[m] >= HOJA.entran) { mira2(P, i, P.x[m], P.z[m]); return true; } if (!P.trepa(i, m)) { q.fin = 1; return false; } q.n = P.n - (P.n % 4); return true;
}
/** 2. Cada cuatro pasos: con los que hacen falta arriba, no anda ni tira. El martillo de cada uno cae a su tiempo; lo que rompe se cobra una vez por segundo, en `martillan`. */
function arriba(P, b, X) {
  const M = new Map(); for (const q of X.van) if (sigue(P, q) && entera(P, q)) { const w = M.get(q.m) ?? { n: 0, vienen: 0, Q: [] }; M.set(q.m, w); w.Q.push(q); if (q.n) { w.n++; if ((P.n + 4 * P.fase[q.i]) % 20 === 0) P.avisa({ q: 'golpea', id: q.i, x: P.x[q.i], z: P.z[q.i] }); } else w.vienen++; }
  for (const [m, { n, vienen, Q }] of M) {
    const hacen = bastan(P, m), dijo = Math.max(...Q.map((q) => q.dijo)); if (n >= hacen) { P.freno[m] = 0; P.mudo[m] = 1; }
    if (n >= hacen && dijo < 2) { for (const q of Q) q.dijo = 2; P.di(2, 'arriba', b, P.x[m], P.z[m], { n: Math.ceil(rompen(P, m, n)), id: m }); } else if (n && n < hacen && !vienen && dijo < 1) { for (const q of Q) q.dijo = 1; P.di(b, n === 2 && hacen === 3 ? 'falta' : 'faltan', b, P.x[m], P.z[m], { n, de: hacen, id: m }); }
  }
}
/** 3 y 5. Una vez por segundo: lo que martillaron, y a lo suyo los que terminaron. `fin`: 1, la máquina ya no está; 2, se les fue. */
function martillan(P, b, X) {
  for (const m of new Set(X.van.filter((q) => q.n && sigue(P, q) && entera(P, q)).map((q) => q.m))) {
    const A = P.arribaDe(m).filter((i) => P.bando[i] === b), solos = cuidan(P, b, m) < 2; if (!A.length) continue; const x = P.x[m], z = P.z[m], v = F.precio[P.tipo[m]]; dana(P, m, A.length * HOJA.golpe, -1, b, x, z, 'maza');
    if (!P.vivo[m]) { P._listas(); X.rotas = (X.rotas ?? 0) + 1; X.valen = (X.valen ?? 0) + v; if (solos) X.solas = (X.solas ?? 0) + 1; P.di(2, 'rota', b, x, z, { n: A.length }); }
  }
  const quedan = []; let sefue = null; for (const q of X.van) {
    if (!sigue(P, q)) { X.caen = (X.caen ?? 0) + 1; continue; } const i = q.i; if (q.n && P.oficio[i] === SUBIDO) { if (entera(P, q)) { quedan.push(q); continue; } P.apea(i, P.x[i], P.z[i]); } if (!q.n && !q.fin && P.oficio[i] === PROPIA && P.tarea[i] === q.m) { quedan.push(q); continue; }
    if (q.fin === 2) sefue = q; if ((q.n || q.fin) && !P.ord[i] && (P.oficio[i] === 0 || (q.fin && q.o >= 0 && P.oficio[i] === 1))) vuelve(P, b, q);   // al que mandaron a otra cosa no se lo toca
  }
  X.van = quedan; if (sefue && !quedan.some((q) => q.m === sefue.m)) P.di(b, 'sefue', b, P.x[sefue.m], P.z[sefue.m]);
}

/* ---------------------------------------------------------------- el Tejón y sus trincheras */
/** La raya, como va a quedar: de lo que se arrastró, entre `corto` y `largo` metros, desde donde se empezó. */
export function raya({ x, z, x2, z2 }) { const a = x2 - x, c = z2 - z, l = Math.sqrt(a * a + c * c) || 1, d = Math.max(HOJA.corto, Math.min(HOJA.largo, l)); return { x, z, x2: x + (a / l) * d, z2: z + (c / l) * d, d }; }
/** ¿Ahí se puede cavar? Sobre una que ya está, propia o ajena, no: no se suman. */
export function sePuede(P, b, L) {
  for (const c of P.campos) if (c.q > 0) for (const t of [0, 0.5, 1]) if (Cuentas.cuad(c.x - L.x - (L.x2 - L.x) * t) + Cuentas.cuad(c.z - L.z - (L.z2 - L.z) * t) < Cuentas.cuad(c.r + 1)) return 'campo';
  const M = P.mapa, N = P.nav, n = Math.ceil(L.d / CELDA) * 2; for (let k = 0; k <= n; k++) { const x = L.x + ((L.x2 - L.x) * k) / n, z = L.z + ((L.z2 - L.z) * k) / n; if (Math.abs(x) > N.borde - 1 || Math.abs(z) > N.borde - 1) return 'terreno'; const q = N.celdaDe(x, z); if (P.ocupa[q] >= 0) return 'ocupado'; if (M.paso[q] || !P.pisa(1, q)) return M.agua?.hondo[q] ? 'agua' : 'terreno'; }
  const C = franja(P, L.x, L.z, L.x2, L.z2, HOJA.ancho); return C.filter((k) => P.enPiso.get(k)?.some((id) => P.pisos.get(id).que === 'zanja')).length * 3 > C.length ? 'yahay' : '';
}
/** 7. La trinchera queda: tapa a la gente quieta de cualquier bando, de las balas, los cohetes y el cañón que vienen por el suelo. Lo que explota y lo que tiran las Naves entra entero. No la cierra nadie. La que pasa del tope borra la más vieja. El que mañana cave de otra manera llama a ésta. */
export function zanja(P, b, x, z, x2, z2) {
  const X = P.propio[b], id = P.tiende(b, { que: 'zanja', celdas: franja(P, x, z, x2, z2, HOJA.ancho), tapa: { k: HOJA.tapa, de: 'todos', aire: false }, x, z, x2, z2, ancho: HOJA.ancho });
  X.zanjas = [...(X.zanjas ?? []), id]; while (X.zanjas.length > HOJA.zanjas) P.destiende(X.zanjas.shift()); X.cavadas = (X.cavadas ?? 0) + 1; return id;
}
export const zanjas = (P, b) => (P.propio[b].zanjas ?? []).map((id) => P.pisos.get(id)).filter(Boolean);
const metros = (P, q) => Math.max(0, Math.min(q.d, ((P.x[q.i] - q.x) * (q.x2 - q.x) + (P.z[q.i] - q.z) * (q.z2 - q.z)) / q.d));
/** Lo que lleva cavado ahora, en metros: la vista la dibuja creciendo. */
export const cavado = (P, q) => (q.e === 2 ? Math.max(q.h, metros(P, q)) : 0);
const vaHasta = (P, b, i, x, z) => P._tropa(b, { q: 'mover', ids: [i], x, z }, { callada: true });
/** Una vez por segundo. Va hasta una punta, y cava andando despacio hasta la otra. Si lo sacan o lo rompen antes, queda lo que haya cavado, si alcanza para algo. */
function cavando(P, b, X) {
  const queda = [], ocupados = new Set(); for (const q of X.cavan) {
    const i = q.i; if (!sigue(P, q) || q.corta) { if (q.h >= HOJA.corto) termina(P, b, q, q.h); continue; } if (ocupados.has(i)) { queda.push(q); continue; } ocupados.add(i); queda.push(q);
    if (P.flota[i] || P.fuera[i]) continue; if (!q.e) { q.e = 1; vaHasta(P, b, i, q.x, q.z); }
    if (q.e === 1) { const d = d2(P, i, q.x, q.z); if (d < 9) { if (sePuede(P, b, q)) { queda.pop(); P.di(b, 'nocava', b, q.x, q.z); continue; } q.e = 2; vaHasta(P, b, i, q.x2, q.z2); } else if (!P.ord[i]) { if ((q.no = (q.no ?? 0) + 1) > 3) queda.pop(); else vaHasta(P, b, i, q.x, q.z); } continue; }
    q.h = cavado(P, q); if (q.h >= q.d - 1.4 || !P.ord[i]) { queda.pop(); if (q.h >= HOJA.corto - 1.4) termina(P, b, q, q.h >= q.d - 1.4 ? q.d : q.h); }
  } X.cavan = queda;
}
function termina(P, b, q, h) { zanja(P, b, q.x, q.z, q.x + ((q.x2 - q.x) * h) / q.d, q.z + ((q.z2 - q.z) * h) / q.d); P.di(b, 'cavo', b, (q.x + q.x2) / 2, (q.z + q.z2) / 2, { n: zanjas(P, b).length }); }

/* ---------------------------------------------------------------- la computadora */
/**
 * En una pelea armada, los que hay van a la máquina que tienen más a mano, sin más cuentas: en peleas chicas, con lo de una partida a los 20 minutos, seis obreros así dejan de 600 a 2.200 más que quedándose atrás. Lejos de los suyos, en cambio, se hace la cuenta (`deja`).
 * pelea: con cuántos propios con arma al lado de la máquina es una pelea, si además pesan más que `pareja` de lo que hay enfrente · ayuda: a cuántos metros se los cuenta, y tirándole ellos también, con `mitad` ya cuesta la mitad · mano: desde cuántos metros van · van: cuántos a la vez, y cuántos son la cuadrilla que sale con el grueso: con doce, lo que dejaban de juntar costaba más que lo que rompían (8 partidas)
 * lejos: sin pelea, a cuántos metros de los obreros tiene que estar · anda: a qué velocidad ya no se la alcanza · quedan: con cuántos obreros, como poco, y `parte`, qué parte de ellos puede ir a la vez · vale: lo que le duele perder uno, con lo que deja de juntar · junta: lo que trae uno por segundo · gana: cuánto tiene que dejar, por lo menos · vienen: a cuántos metros están los que se van a meter
 * maquinas, avista, trae, gente, casa: la cuadrilla sale cuando el grueso tiene tantas máquinas del otro a esos metros, con obreros que no estén más lejos que `trae`, si en el grueso son tantos y si quedan tantos juntando · atras: a cuántos metros lo sigue · espera: segundos que se queda cuando ya no hay ninguna
 * adelante: metros del pueblo a la trinchera, donde para el grueso · susto: el Tejón se va si a esos metros el otro pesa más · guarda: a cuántos metros del Centro espera
 */
const IA = Object.freeze({ pelea: 4, pareja: 0.6, ayuda: 40, mitad: 6, mano: 60, van: 6, lejos: 95, anda: 2, quedan: 12, parte: 0.3, vale: 90, junta: 0.8, gana: 60, vienen: 60, maquinas: 2, avista: 100, trae: 130, gente: 6, casa: 20, atras: 14, espera: 5, adelante: 14, susto: 70, guarda: 26 });
/** Cuánta vida por segundo les van a sacar a los `n` que estén arriba de `m`, sin contarla a ella: la gente, las máquinas y las torres que les llegan, y la mitad de los que andan cerca, que van a venir. Lo que explota les pega a todos los que están juntos. */
export function fuego(P, b, m, n = 1) {
  const o = 1 - b, x = P.x[m], z = P.z[m]; let v = 0; const suma = (i, t) => { if (!F.arma[t] || !F.contra[t][OBR] || P.fuera[i] || i === m || P.mudo[i]) return; const d = d2(P, i, x, z), cerca = d < Cuentas.cuad(F.ran[t] + (F.edif[t] ? 0 : 8)); if (cerca || (!F.edif[t] && d < IA.vienen * IA.vienen)) v += pega(t, n) * (cerca ? 1 : 0.5); };
  for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; suma(i, P.tipo[i]); } for (const e of P.edis[o]) if (P.obra[e] >= 1) suma(e, P.tipo[e]); return v;
}
const pega = (t, n) => ((F.arma[t] ? F.dmg[t] * F.contra[t][OBR] : 0) / F.cd[t]) * (F.area[t] > 0 ? 1 + (n - 1) * 0.7 : 1);
/** Lo que deja mandar `n`, si les sacan `v` por segundo, y ella misma `w` mientras vienen, y tardan `va` en llegar: lo que vale la máquina, si llegan a romperla, menos los que caen. Van cayendo de a uno, y cada vez martillan menos. */
function deja(P, m, n, v, w, hp, va) {
  const una = F.hp[OBR]; let quedan = n * una - (v / 2 + w * 0.7) * va, h = hp; for (;;) { const k = Math.ceil(quedan / una); if (k <= 0) return -n * IA.vale; const da = Math.min(HOJA.entran, k) * HOJA.golpe, dura = v > 0 ? (quedan - (k - 1) * una) / v : Infinity, t = h / da; if (t <= dura) return F.precio[P.tipo[m]] - (n - (quedan - t * (v || 0)) / una) * IA.vale; h -= da * dura; quedan = (k - 1) * una; }
}
/** La cuadrilla: los que se arriman al grueso cuando hay máquinas a la vista. Mientras tanto no juntan, y el general no los cuenta (`ia.aparte`). */
const enCuadrilla = (E, i) => { const C = E.suyo.cuadrilla; return !!C && C.ids.some((q, n) => q === i && C.gen[n] === E.P.gen[i]); };
function cuadrilla(E) {
  const P = E.P, b = E.bando, M = E.main, C = E.suyo.cuadrilla; let n = 0; if (M.ids.length && M.st !== 'huye') for (let a = 0; a < P.cuantas[1 - b]; a++) { const m = P.lista[1 - b][a]; if (!noSeTrepa(P, b, m) && d2(P, m, M.cx, M.cz) < IA.avista * IA.avista) n++; }
  if (C) { const ids = C.ids.filter((i, n) => P.vivo[i] && P.gen[i] === C.gen[n]); if (n) C.hasta = P.t + IA.espera; if (!ids.length || P.t > C.hasta || M.st === 'huye') { E.suyo.cuadrilla = null; return []; } C.ids = ids; C.gen = ids.map((i) => P.gen[i]); E.mandale(ids.filter((i) => P.oficio[i] < PROPIA && !P.zafa[i]), { q: 'mover', ...E.detras(IA.atras) }); return ids; }
  if (n < IA.maquinas || M.ids.length < IA.gente || E.W.length < IA.casa + IA.van) return [];
  const L = E.W.filter((i) => P.oficio[i] < 2 && !P.zafa[i] && P.carga[i] < 5 && d2(P, i, M.cx, M.cz) < IA.trae * IA.trae).sort((i, j) => d2(P, i, M.cx, M.cz) - d2(P, j, M.cx, M.cz) || i - j).slice(0, IA.van); if (L.length < IA.van) return []; E.suyo.cuadrilla = { ids: L, gen: L.map((i) => P.gen[i]), hasta: P.t + IA.espera }; return L;
}
/** A cuál conviene, y quiénes van: ni a la que se va, ni a la que tiene con qué defenderse. Al que se asustó o se metió adentro también se lo llama: la máquina que lo asustó es justo ésa. Contesta { m, L } o null. */
export function presa(E, mas = []) {
  const P = E.P, b = E.bando, o = 1 - b, tope = Math.min(cuantos(P, b), Math.max(mas.length, Math.min(Math.floor(E.W.length * IA.parte), E.W.length - IA.quedan))) - van(P, b).length; if (tope < 1) return null; const W = [...E.W, ...mas].filter((i) => P.oficio[i] < PROPIA && !P.zafa[i] && P.freno[i] > 0 && !P.flota[i]); let r = null, w = 0;
  for (let a = 0; a < P.cuantas[o]; a++) {
    const m = P.lista[o][a]; if (noSeTrepa(P, b, m)) continue; const t = P.tipo[m], ya = aEsa(P, b, m).length, x = P.x[m], z = P.z[m]; let mios = 0, hay = 0; for (let c = 0; c < P.cuantas[b]; c++) { const i = P.lista[b][c]; if (!F.arma[P.tipo[i]] || P.fuera[i]) continue; const d = d2(P, i, x, z); if (d < IA.ayuda * IA.ayuda) mios++; if (d < IA.vienen * IA.vienen) hay++; }
    const pelea = hay >= IA.pelea && P.pesa(b, x, z, IA.vienen) > IA.pareja * P.pesa(o, x, z, IA.vienen); if (!ya && !pelea && Math.abs(P.vel[m]) > IA.anda) continue; const hasta = pelea ? IA.mano : IA.lejos, L = W.filter((i) => d2(P, i, x, z) < hasta * hasta).sort((i, j) => d2(P, i, x, z) - d2(P, j, x, z) || i - j), cabe = Math.min(tope, (pelea ? HOJA.entran : lugar(P, m)) - ya, L.length); if (cabe < 1) continue;
    if (pelea) { const cabe = Math.min(IA.van - van(P, b).length, HOJA.entran - ya, L.length); if (cabe < 1 || ya + cabe < bastan(P, m)) continue; const q = 1e3 - Math.sqrt(d2(P, L[cabe - 1], x, z)); if (q > w) { w = q; r = { m, L: L.slice(0, cabe) }; } continue; }
    const v = (n) => fuego(P, b, m, n) * (n / (n + mios)), hp = (P.hp[m] * aguante(P, m) * IA.mitad) / (IA.mitad + mios), antes = ya >= bastan(P, m) ? deja(P, m, ya, v(ya), 0, hp, 0) : 0; for (let n = cabe; n > 0 && (ya || n > bastan(P, m)); n--) { const va = Math.sqrt(d2(P, L[n - 1], x, z)) / 5, T0 = hp / (HOJA.golpe * Math.min(HOJA.entran, n + ya)) + va + 5, g = deja(P, m, n + ya, v(n + ya), pega(t, n), hp, va) - Math.max(0, antes) - n * (T0 + va) * IA.junta - IA.gana, q = g / T0; if (g > 0 && q > w) { w = q; r = { m, L: L.slice(0, n) }; } }
  } return r;
}
function gesto(E) { const P = E.P; if (enTregua(P)) return; const q = presa(E, cuadrilla(E)); if (q) P.orden(E.bando, { q: 'propio', v: 'trepar', ids: q.L, blanco: q.m }); }
/** El Tejón cava donde el general espera: adelante de los pueblos de afuera, el de más adelante primero, y en la plaza de armas. No pelea: si se le vienen encima deja lo que hace y se va, y cuando no queda qué cavar espera en casa. */
function maneja(E, ids) {
  const P = E.P, b = E.bando, casa = { x: E.B.x + E.ax * IA.guarda, z: E.B.z + E.az * IA.guarda }, sale = ids.filter((i) => { const x = P.x[i], z = P.z[i]; if (P.pesa(1 - b, x, z, IA.susto) <= P.pesa(b, x, z, IA.susto)) return true; E.mandale([i], { q: 'mover', ...casa }); return false; });
  const libres = sale.filter((i) => !P.propio[b].cavan?.some((q) => q.i === i)); if (!libres.length) return; const Z = zanjas(P, b), hay = (q) => Z.some((z) => Cuentas.cuad((z.x + z.x2) / 2 - q.x) + Cuentas.cuad((z.z + z.z2) / 2 - q.z) < 900);
  const van = P.pueblos.filter((q) => P.bando[q] === b && !E.islas.has(q)).map((q) => ({ x: P.x[q] + E.ax * IA.adelante, z: P.z[q] + E.az * IA.adelante })).sort((p, q) => E.adel(q.x, q.z) - E.adel(p.x, p.z) || p.x - q.x || p.z - q.z), L = [...van.slice(0, 1), E.plaza, ...van.slice(1)];
  if (L.filter(hay).length < HOJA.zanjas) for (const q of L) if (!hay(q) && P.pesa(1 - b, q.x, q.z, 100) < 100) for (const [f, l] of [[0, 0], [4, 0], [0, 6], [0, -6], [-4, 0], [8, 0], [0, 12], [0, -12]]) {
    const x = q.x + E.ax * f + E.az * l, z = q.z + E.az * f - E.ax * l, h = HOJA.largo / 2, o = { q: 'propio', v: 'trinchera', ids: libres, x: x - E.az * h, z: z + E.ax * h, x2: x + E.az * h, z2: z - E.ax * h }; if (P.orden(b, o)) return;
  } E.mandale(libres, { q: 'mover', ...casa });
}
/** Uno desde los 13 minutos, y otro recién a los quince del anterior: si se lo rompen, no se lo repone a cada rato. A los nueve, sus 220 y los 36 s de Fábrica salían de los primeros Tanques: 44 % de 27. */
const tejones = (E) => ((E.P.eco[E.bando].hechas.tej ?? 0) < 1 + Math.floor(E.P.t / 900) ? 1 : 0);

export default congela({
  ...SOLAS.ZAL, motivos: ['sinmaquina', 'propia', 'edificio', 'vuela', 'barco', 'apie', 'aflote', 'yavan', 'llena', 'muchos', 'yahay', 'encargadas'],
  faena: corre,
  paso(P, b) { const X = P.propio[b]; if (X.van?.length) arriba(P, b, X); if (X.cavan?.length) for (const q of X.cavan) if (q.e === 2 && sigue(P, q)) P.freno[q.i] *= HOJA.largo / HOJA.cava / F.v[TEJ]; },
  segundo(P, b) { const X = P.propio[b]; if (X.van?.length) martillan(P, b, X); if (X.cavan?.length) cavando(P, b, X); COMUN.segundo(P, b); },
  /** El que está cavando deja lo que hace si le mandan otra cosa. */
  hecho(P, b, o) { const X = P.propio[b]; if (X.cavan?.length && o.ids && !o.cola) for (const q of X.cavan) if (o.ids.includes(q.i)) q.corta = 1; },
  hace: {
    /** 1. `ids`, los obreros, y `blanco`, la máquina. */
    trepar: { lleva: 'iB', tregua: 1, haz(P, b, { ids, blanco }, deveras) { const { no, L } = manda(P, b, ids, blanco); if (no === 'muchos') P.noDatos = { n: cuantos(P, b) }; if (no) return no; if (deveras) salen(P, b, L, blanco); return ''; } },
    /** 7. Una raya: la cava el que esté más a mano, y si está ocupado queda para después. */
    trinchera: { lleva: 'ipl', circulo: 1, haz(P, b, r, deveras) {
      const J = r.ids.filter((i) => P.tipo[i] === TEJ && !P.fuera[i] && !P.flota[i]); if (!J.length) return 'quienes'; let L = raya(r); const no = sePuede(P, b, L); if (no) return no;
      const X = P.propio[b], tiene = (i) => (X.cavan ?? []).filter((q) => q.i === i && !q.corta).length, i = J.sort((a, c) => tiene(a) - tiene(c) || d2(P, a, L.x, L.z) - d2(P, c, L.x, L.z) || a - c)[0]; if (tiene(i) >= HOJA.zanjas) return 'encargadas'; if (!deveras) return ''; X.cavan ??= [];
      if (!tiene(i) && d2(P, i, L.x2, L.z2) < d2(P, i, L.x, L.z)) L = { x: L.x2, z: L.z2, x2: L.x, z2: L.z, d: L.d }; X.cavan.push({ i, g: P.gen[i], ...L, h: 0, e: 0, corta: 0 }); return '';
    } },
  },
  suyas: { tej: { de: 'fabrica', et: 2 } },
  ia: { ...SOLAS.ZAL.ia, gesto, maneja, aparte: enCuadrilla, unica: { k: 'tej', cuantas: tejones, desde: 780, parte: 0.2 } },
  /** Contra ella, desde que se treparon una vez: ninguna máquina sin gente a pie; a los que están arriba se les tira primero, y cuatro van a bajarlos. */
  trato(P, b) {
    const X = P.propio[b]; if (!X.veces) return {}; const A = van(P, b).filter((q) => q.n && P.vivo[q.i] && P.oficio[q.i] === SUBIDO).map((q) => q.i); return { congente: 1, primero: A, manda: A.length ? [{ id: A[0], n: 4 }] : [] };
  },
});
