/**
 * El Reino Celeste: la ley común, con su ventaja (la Pista y las Naves, `TABLA` de ventajas.js), y su poder, la luz, que va en la W. Las reglas numeradas son las de plan/facciones/hojas/NAS.md, y sus números están en `HOJA`.
 * La luz se suma: el que no la toca juega, paso por paso, la partida de `SOLAS.NAS` (pruebas/propio/NAS.mjs lo mira). Por eso lo que lee la computadora del otro (`pesa`, `flanco`, `trato`) recién habla cuando la usó alguna vez o levantó un Templo.
 *
 * `P.propio[b]`: { luz, x z, dónde está el redondel · dx dz, adónde va · modo, ver abajo · campo, el que tiene abajo (prendida) o el que la vuelve a prender (apagada), o -1 · llega, 1 si la mandaron a cegar y todavía no llegó · hasta, a qué hora termina el Sol Hambriento, o 0
 *   caidos, los nombres de los Templos que ya se perdieron, un bit por cada uno · usada y ciegos, lo gastado y los encandilados, y rotos, los Templos que perdió: para la hoja del final · sube, cuándo avisó por última vez que le tiran al de la loma }. `P.marca[e]` de un Templo es su nombre, de 1 a 5; 0, todavía no lo tiene.
 * Prendida gasta y apagada junta: no hay otro reloj. Dónde está el redondel y cuánta luz queda lo ven los dos.
 * Su única, los Hijos del Cóndor (regla 7): `salto` marca un punto fuera de los 110 m, cobra los cuatro y a los `cae` segundos pisan. Los que están en el aire van en `P.propio[b].caen`, que nace con el primer salto: el que no los usa tiene el
 *   cuaderno de siempre. `P.vence[e]` de una Pista es hasta cuándo no saca nada, y `P.lazo[i]` de cada uno es el número de su tanda, desde 1: la computadora los manda juntos.
 */
import { F, T, CELDA, BARCO, UNI, REC } from '../datos.js';
import { COMUN, congela, primeroArt } from './comun.js';
import { SOLAS } from './ventajas.js';
import { falta as faltaPlata, poblacion } from '../economia.js';
import { enCirculo, enTregua, TREGUA } from './reglas.js';
import * as Cuentas from '../cuentas.js';

/** `cae`: segundos desde que se marca hasta que pisan los Hijos del Cóndor · `quieta`: los que esa Pista no saca nada · `insiste`: los que buscan dónde pisar si se llenó de gente; después vuelve la plata
 *  `templos`: cuántos entran en cada etapa, además del Centro · `flojo`: cuánto pesa su tropa para las dos computadoras durante el Sol Hambriento */
export const HOJA = Object.freeze({
  guarda: 20, templos: Object.freeze([0, 2, 3, 4, 4]), llena: 40, arranca: 20,
  radio: 10, corre: 20, alcance: 130, altura: 210,
  alumbra: 1, piso: 10, rinde: 1.2, cura: 0.03, pueblo: 20, cuida: 24,
  ciega: 10, minimo: 30, oscuras: 20, flojo: 0.7,
  templo: Object.freeze({ h: 90, t: 20 }), avisa: 45,
  cae: 6, quieta: 45, insiste: 4,
});
/** Los cuatro modos, que son también el `k` de la orden. */
export const APAGADA = 0, ALUMBRA = 1, CIEGA = 2, FONDO = 3;
/** Cómo se llama cada Templo que se levanta, por orden. El quinto es el del que se hace después de perder uno. */
export const TEMPLOS = Object.freeze(['lago', 'costa', 'ecuador', 'blanco', 'desierto']);
const DT = 0.2, NADA = 1e-6, NADIE = 2;                                                              // `paso` corre cada cuatro
const d2 = (a, b, c, d) => Cuentas.cuad(a - c) + Cuentas.cuad(b - d), R2 = HOJA.radio * HOJA.radio;

/* ---------------------------------------------------------------- miradas: las usan la ley, la computadora y lo que se dibuja */
/** Las dos lomas de su lado. */
export const lomasDe = (P, b) => (P.mapa.lomas ?? []).filter((l) => l.x * P.mapa.bases[b].x > 0);
export const enLoma = (P, b, x, z) => lomasDe(P, b).some((l) => d2(x, z, l.x, l.z) < l.r * l.r);
/** Todo lo que tiene espejos: `r`, hasta dónde llegan · `guarda`, si además junta luz: los Templos y un solo Centro. `parado`: en `paso` va el de antes (`P.paradoA`). */
export function espejos(P, b, parado = P.parado) {
  const L = []; let casa = false; for (const e of P.edis[b]) {
    const t = P.tipo[e], templo = t === T.templo, centro = t === T.centro; if ((!templo && !centro && t !== T.pueblo) || P.obra[e] < 1 || parado[e] & 1) continue;
    L.push({ e, x: P.x[e], z: P.z[e], r: templo && enLoma(P, b, P.x[e], P.z[e]) ? HOJA.altura : HOJA.alcance, guarda: templo || (centro && !casa) }); if (centro) casa = true;
  } return L;
}
const junta = (L) => { let n = 0; for (const s of L) if (s.guarda) n++; return n * HOJA.guarda; };
/** Cuánta luz entra ahora. */
export const techoDe = (P, b) => junta(espejos(P, b));
/** Cuántos metros le faltan a un punto para que algún espejo llegue; 0, llega. */
const falta = (L, x, z) => { let m = Infinity; for (const s of L) m = Math.min(m, Math.sqrt(d2(x, z, s.x, s.z)) - s.r); return Math.max(0, m); };
export const llega = (P, b, x, z) => falta(espejos(P, b), x, z) === 0;
export const templosDe = (P, b) => P.edis[b].filter((e) => P.tipo[e] === T.templo);
/** Cuántos Templos entran en esta etapa. */
export const topeDe = (P, b) => HOJA.templos[P.eco[b].et];
/** El campo propio que queda abajo del redondel: uno solo, el más cercano al medio. */
export function campoEn(P, b, x, z) { let m = -1, w = R2; for (let j = 0; j < P.campos.length; j++) { const c = P.campos[j]; if (c.q <= 0 || c.baja[b] < 0) continue; const d = d2(c.x, c.z, x, z); if (d < w) { w = d; m = j; } } return m; }
/** Los del otro que se encandilan ahí: la tropa y las defensas, nunca el Centro, la aldea ni el pueblo. */
export function adentro(P, b, x, z) {
  const L = [], o = 1 - b; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.arma[P.tipo[i]] && !P.fuera[i] && d2(P.x[i], P.z[i], x, z) < R2) L.push(i); }
  for (const e of P.edis[o]) { const t = P.tipo[e]; if (F.arma[t] && !F.casa[t] && t !== T.pueblo && t !== T.aldea && P.obra[e] >= 1 && d2(P.x[e], P.z[e], x, z) < R2) L.push(e); } return L;
}
/** Al que está a cubierto y nadie ve no se lo cuenta: preguntar no lo delata. */
export const seVe = (P, b, i) => P.visto[i] === Infinity || P.cerca(P.x[i], P.z[i], P.visto[i], b).length > 0;
export const aLaVista = (P, b, x, z) => adentro(P, b, x, z).filter((i) => seVe(P, b, i));
/** El segundo toque: ahí ya está apuntada, prendida, y hay a quién encandilar. */
export const segundoToque = (P, b, x, z) => { const X = P.propio[b]; return X.modo !== APAGADA && d2(x, z, X.dx, X.dz) < R2 && aLaVista(P, b, x, z).length > 0; };
/** ¿Está quieta, encima de donde la mandaron? */
export const llego = (X) => X.x === X.dx && X.z === X.dz;

/* ---------------------------------------------------------------- la luz */
function apaga(X, campo = -1) { X.modo = APAGADA; X.campo = campo; X.dx = X.x; X.dz = X.z; }
/** Un tramo del camino. Contesta si todavía le falta. */
function corre(X) { const dx = X.dx - X.x, dz = X.dz - X.z, d = Math.sqrt(dx * dx + dz * dz), v = HOJA.corre * DT; if (d <= v) { X.x = X.dx; X.z = X.dz; return false; } X.x += (dx / d) * v; X.z += (dz / d) * v; return true; }
/** El primer nombre que no esté en uso; los de los caídos, recién cuando no queda otro. */
const nombre = (P, b, X) => { const usa = templosDe(P, b).reduce((m, e) => (P.marca[e] ? m | (1 << (P.marca[e] - 1)) : m), 0); for (const no of [usa | X.caidos, usa]) for (let k = 0; k < TEMPLOS.length; k++) if (!(no & (1 << k))) return k + 1; return 1; };

/** 2 a 5. `k`: apagar, alumbrar ahí, cegar ahí, gastar también el fondo. */
function haz(P, b, o, deveras) {
  const X = P.propio[b], { k, x, z } = o; if (P.t < X.hasta) { P.noEn = X.hasta - P.t; return 'espera'; }
  if (k === APAGADA) { if (!X.modo && X.campo < 0) return 'apagada'; if (deveras) apaga(X); return ''; }
  if (k === FONDO) { if (X.modo !== CIEGA) return 'cegando'; if (deveras) X.modo = FONDO; return ''; } if ((k !== ALUMBRA && k !== CIEGA) || x === undefined) return 'nada';
  const m = falta(espejos(P, b), x, z); if (m > 0) { P.noDatos = { m: Math.ceil(m) }; return 'alcance'; } const poca = (n) => { P.noDatos = { falta: Math.max(1, Math.ceil(n - X.luz)) }; return 'poca'; };
  if (k === ALUMBRA) { if (X.luz <= HOJA.piso + NADA) return poca(HOJA.piso + 1); if (deveras) Object.assign(X, { dx: x, dz: z, modo: ALUMBRA, campo: -1 }); return ''; }
  if (enTregua(P)) { P.noEn = TREGUA - P.t; return 'tregua'; } if (!X.modo || d2(x, z, X.dx, X.dz) >= R2) return 'apunta'; if (X.modo < CIEGA && X.luz < HOJA.minimo) return poca(HOJA.minimo); if (!aLaVista(P, b, x, z).length) return 'nadie';
  if (deveras) { if (X.modo < CIEGA) { X.modo = CIEGA; X.llega = 1; } X.dx = x; X.dz = z; X.campo = -1; } return '';
}

/* ---------------------------------------------------------------- los Hijos del Cóndor */
export const SON = 4;
const LOS = Object.freeze(Array(SON).fill('con')), CON = T.con;
/** Los que están en el aire: [{ x, z, hora, de, $ }]. La clave está recién desde el primero: el que nunca los usó tiene el mismo cuaderno que antes. */
export const caen = (P, b) => P.propio[b].caen ?? NADIE_CAE;
const NADIE_CAE = Object.freeze([]), pistas = (P, b) => P.edis[b].filter((e) => P.tipo[e] === T.pista && P.obra[e] >= 1 && !(P.parado[e] & 1));
/** Hasta qué hora esa Pista no saca nada, o 0. */
export const ocupada = (P, e) => (P.tipo[e] === T.pista && P.vence[e] > P.t + NADA ? P.vence[e] : 0);
/** De qué Pista saldrían a ese lugar: la que esté libre y más cerca. -1, ninguna. */
export function pistaPara(P, b, x, z) { let m = -1, w = Infinity; for (const e of pistas(P, b)) { if (ocupada(P, e)) continue; const d = d2(P.x[e], P.z[e], x, z); if (d < w) { w = d; m = e; } } return m; }
/** 7. Se marca el lugar, se paga, y a los seis segundos caen los cuatro. */
function salto(P, b, o, deveras) {
  const X = P.propio[b], S = P.eco[b], c = P.ley[b].cosa(P, b, 'con'); if (S.et < c.et) return 'etapa'; const L = pistas(P, b); if (!L.length) return 'sinpista';
  const e = pistaPara(P, b, o.x, o.z); if (e < 0) { P.noEn = Math.min(...L.map((q) => P.vence[q])) - P.t; return 'ocupada'; } if (!P._hueco(CON, o.x, o.z)) return 'terreno'; if (S.pob + SON * UNI.con.pob > S.cupo) return 'cupo';
  const no = faltaPlata(P, b, c.$); if (no) { P.noDatos = { faltan: Math.ceil(c.$[no] - S.r[no]) }; return no; } if (!deveras) return '';
  P.paga(b, c.$); const hora = Math.floor(P.t + NADA) + HOJA.cae; (X.caen ??= []).push({ x: o.x, z: o.z, hora, de: e, $: c.$ }); P.vence[e] = P.t + HOJA.quieta; poblacion(P); P.di(2, 'salto', b, o.x, o.z, { n: HOJA.cae }); return '';
}
/** Pisan. Si se llenó de gente, dan unas vueltas buscando dónde; y si no hay, vuelve la plata y la Pista queda libre. */
function pisan(P, b, v) {
  const S = P.eco[b], o = P.mapa.bases[1 - b], ids = P.creaTodos(b, LOS, v.x, v.z, Cuentas.atan2(o.x - v.x, o.z - v.z));
  if (!ids) { if (P.t < v.hora + HOJA.insiste) return false; for (const r of REC) S.r[r] += v.$[r]; if (P.vivo[v.de] && P.tipo[v.de] === T.pista) P.vence[v.de] = 0; P.di(b, 'nocae', b, v.x, v.z); return true; }
  S.hechas.con = (S.hechas.con ?? 0) + SON; for (const i of ids) P.lazo[i] = S.hechas.con / SON; P.di(b, 'pisan', b, v.x, v.z, { n: SON }); return true;
}

/* ---------------------------------------------------------------- la computadora: la partida la juega el general de siempre, y esto es de más */
const PELEA = 45, RECIEN = 3, VALE = 300, JUNTA = 110;                                               // metros a los que la tropa propia ya está en esa pelea · segundos desde el último tiro · lo que tiene que haber adentro para gastarla en cegar · desde qué hora junta para el primer pueblo
const pelea = (P, i) => P.t - Math.max(P.tiroT[i], P.golpeT[i]) < RECIEN || P.mudo[i] === 1;
/** Lo que se calla si se ciega ahí: el que todavía no entró en la pelea vale menos de la mitad. */
const callados = (P, L) => { let v = 0; for (const i of L) { const t = P.tipo[i]; v += (F.edif[t] ? F.peso[t] : (F.precio[t] * P.hp[i]) / P.hpMax[i]) * (pelea(P, i) ? 1 : 0.4); } return v; };
/** Dónde agarra a más de los que se están tirando con los suyos: `{ x, z, v }`, o null. `cerca`: sólo adentro de ese redondel. */
function blanco({ P, bando: b }, L, cerca = null) {
  const o = 1 - b; let m = null; for (const i of [...P.lista[o].subarray(0, P.cuantas[o]), ...P.edis[o]]) {
    const t = P.tipo[i], x = P.x[i], z = P.z[i]; if (!F.arma[t] || P.fuera[i] !== F.edif[t] || !pelea(P, i) || (cerca && d2(x, z, cerca.x, cerca.z) >= R2) || falta(L, x, z) > 0 || !P.armado(b, x, z, PELEA)) continue;
    const v = callados(P, aLaVista(P, b, x, z)); if (!m || v > m.v) m = { x, z, v };
  } return m;
}
/** Lo que valdría arreglar a los golpeados de alrededor de un punto que ya no están peleando. */
const roto = ({ P, ej }, x, z) => { let v = 0; for (const i of ej) if (P.t - Math.max(P.golpeT[i], P.tiroT[i]) > 5 && d2(P.x[i], P.z[i], x, z) < R2) v += F.precio[P.tipo[i]] * (1 - P.hp[i] / P.hpMax[i]); return v; };
/** Un lugar para el Templo en esa loma: en la punta justa no entra, así que el más cercano a ella. */
export function sitioEnLoma(P, b, l) {
  let m = null, w = Infinity; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const p = P.ajusta('templo', l.x + i * CELDA, l.z + j * CELDA), d = d2(p.x, p.z, l.x, l.z); if (d < w && d < l.r * l.r && !P.cabe(b, 'templo', p.x, p.z)) { w = d; m = p; } } return m;
}
/** Los Templos, de a uno y si la etapa deja: el primero en casa, del lado del pueblo; los que siguen en las lomas, que desde ahí llegan a los pueblos del medio, primero la de ese lado; y el que falta, en casa. */
function levanta(E) {
  const { P, bando: b, B } = E, hay = E.hay.templo ?? 0; if (hay >= topeDe(P, b) || P.t < [25, 95, 330, 600][hay] || E.alarma || E.obras.some((e) => P.tipo[e] === T.templo)) return;
  const p = E.lado?.pt >= 0 ? { x: P.x[E.lado.pt], z: P.z[E.lado.pt] } : B, h = { x: B.x + (p.x - B.x) * 0.3, z: B.z + (p.z - B.z) * 0.3 }, l = hay && lomasDe(P, b).filter((q) => !templosDe(P, b).some((e) => d2(P.x[e], P.z[e], q.x, q.z) < q.r * q.r)).sort((q, r) => d2(q.x, q.z, p.x, p.z) - d2(r.x, r.z, p.x, p.z) || q.z - r.z)[0];
  if (!l || !E.obra('templo', 1, () => sitioEnLoma(P, b, l))) E.obra('templo', 1, () => E.lugar('templo', h.x, h.z, 45, (x, z) => d2(x, z, h.x, h.z)) ?? E.enBase('templo'));
}
/** Los números de los Cóndores en la computadora, a ojo: desde cuánto vale la pena un lugar · lo que vale un obrero ahí, un pueblo vacío y ayudar al grueso que está peleando · qué parte de lo que valen ellos cuatro puede haber cuidándolo, y sobre la Artillería, con el grueso encima · a cuántos metros buscan obreros · con cuántas veces lo suyo enfrente se van · cuántos segundos andan solos */
const IA = Object.freeze({ vale: 180, obrero: 55, pueblo: 260, ayuda: 190, cuida: 0.6, cuidaArt: 1.6, busca: 60, huye: 1.3, mandado: 45 });
const cuantos = (P, o, t, x, z, r) => P.cerca(x, z, r, o).filter((i) => P.tipo[i] === t && !P.fuera[i]).length;
/** Lo que hay cuidando un lugar, sin contar la Artillería, que de cerca no tira. */
const cuidan = (E, x, z, r = 55) => { const P = E.P, o = 1 - E.bando; let v = E.muro(o, x, z, 48); for (const i of P.cerca(x, z, r, o)) { const t = P.tipo[i]; if (F.arma[t] && !F.edif[t] && t !== T.art) v += E.vale(i); } return v; };
/** ¿El grueso está peleando lejos de casa, ni ganado ni perdido? Cuatro más, ahí y ya, valen más que cuatro caminando. */
const enPelea = (E) => { const P = E.P, M = E.main; if (!M.ids.length || d2(M.cx, M.cz, E.B.x, E.B.z) < 8100) return false; const v = P.pesa(E.bando, M.cx, M.cz, 60), o = P.pesa(1 - E.bando, M.cx, M.cz, 70); return o > 0.3 * v && o < 1.7 * v; };
/** Dónde conviene tirarlos: el campo del otro que está lejos de su casa y con obreros, la Artillería que nos está tirando, el pueblo vacío al que no va nadie y, si no, al lado del grueso que pelea. */
function adonde(E) {
  const P = E.P, b = E.bando, o = 1 - b, B = P.mapa.bases[o], M = E.main, L = [], van = SON * F.precio[CON], fuera = (x, z, k) => { const a = x - B.x, c = z - B.z, l = Math.sqrt(a * a + c * c) || 1; return { x: x + (a / l) * k, z: z + (c / l) * k }; }, solos = (x, z) => P.pesa(b, x, z, 60) < van;
  for (const c of P.campos) if (c.q > 0 && c.baja[o] >= 0 && solos(c.x, c.z)) { const n = cuantos(P, o, T.obr, c.x, c.z, 16); if (n > 1) L.push({ ...fuera(c.x, c.z, 9), v: n * IA.obrero, r: 55, tope: IA.cuida, solos: 1 }); }
  for (const p of P.pueblos) if (P.bando[p] === NADIE && !(P.parado[p] & 6) && solos(P.x[p], P.z[p])) L.push({ x: P.x[p] - E.ax * 9, z: P.z[p] - E.az * 9, v: IA.pueblo, r: 55, tope: IA.cuida });
  if (enPelea(E)) { for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (P.tipo[i] === T.art && !P.fuera[i] && P.visto[i] === Infinity && d2(P.x[i], P.z[i], M.cx, M.cz) < 6400) L.push({ ...fuera(P.x[i], P.z[i], -6), v: IA.ayuda + 60 * cuantos(P, o, T.art, P.x[i], P.z[i], 14), r: 24, tope: IA.cuidaArt, solos: 1 }); } L.push({ ...E.detras(4, 10), v: IA.ayuda, r: 0, tope: 9 }); }
  let m = null; for (const q of L) { if (enCirculo(P, b, q.x, q.z) || caen(P, b).some((v) => d2(v.x, v.z, q.x, q.z) < 900)) continue; const malo = q.r ? cuidan(E, q.x, q.z, q.r) : 0; if (malo > q.tope * van) continue; const v = q.v - malo * 0.2; if (v > IA.vale && v > (m?.v ?? 0) && P._hueco(CON, q.x, q.z)) m = { x: q.x, z: q.z, v, solos: q.solos ?? 0 }; } return m;
}
/** Si el general quiere otros cuatro, hay con qué y hay dónde, los tira. Hay dónde y no hay con qué: se junta la plata. */
function tira(E) { E.suyo.salto = null; if (E.quiereUnica() !== 'con') return; const P = E.P, b = E.bando, no = P.puede(b, { q: 'propio', v: 'salto', x: E.B.x, z: E.B.z }); if (no && no !== 'terreno' && !REC.includes(no)) return; const m = adonde(E); if (!m) return; if (P.orden(b, { q: 'propio', v: 'salto', x: m.x, z: m.z })) E.suyo.solos = m.solos; else E.suyo.salto = m; }
/** ¿Ése está en su mandado? Los primeros `mandado` segundos los que cayeron atrás del otro no son del general; después, o apenas se quedan sin nada que hacer, son tropa como cualquiera. */
const enMandado = (E, i) => E.P.tipo[i] === CON && (E.suyo.mandado?.get(E.P.lazo[i]) ?? 0) > E.P.t;
/** Los que cayeron solos: la Artillería y los obreros que tengan a mano, nunca el edificio. Con de más enfrente, o cuando ya no queda a quién, se terminó el mandado y se los lleva el general. */
function mandados(E) {
  const P = E.P, b = E.bando, o = 1 - b, Y = E.suyo, D = (Y.mandado ??= new Map()), G = new Map(); for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] !== CON) continue; const k = P.lazo[i]; if (!D.has(k)) D.set(k, Y.solos ? P.t + IA.mandado : 0); if (D.get(k) > P.t && !P.fuera[i]) { if (!G.has(k)) G.set(k, []); G.get(k).push(i); } }
  for (const [k, L] of G) {
    let x = 0, z = 0, mio = 0; for (const i of L) { x += P.x[i] / L.length; z += P.z[i] / L.length; mio += E.vale(i); } let m = -1, w = 0;
    if (cuidan(E, x, z, 45) <= IA.huye * (mio + P.pesa(b, x, z, 45) - mio)) for (const i of P.cerca(x, z, IA.busca, o)) { const t = P.tipo[i]; if (P.fuera[i] || !(P.visto[i] > 0) || (t !== T.obr && t !== T.art) || enCirculo(P, b, P.x[i], P.z[i])) continue; const v = (t === T.art ? 4 : 2.5) / (1 + Math.sqrt(d2(P.x[i], P.z[i], x, z)) / 20); if (v > w && cuidan(E, P.x[i], P.z[i], 45) < IA.huye * mio) { w = v; m = i; } }
    if (m >= 0) { E.mandale(L, { q: 'atacar', blanco: m, x: P.x[m], z: P.z[m] }, 10); continue; } D.set(k, 0); const c = E.main.ids.length ? E.detras(8, 8) : E.B; E.mandale(L, { q: 'mover', x: c.x, z: c.z });
  }
}
/** Una vez por segundo. Si hay pelea y la luz alcanza, ciega donde más se tiran; si no, el pueblo vacío al que no va nadie, los golpeados, y si no hay nada, el campo con más obreros. */
function gesto(E) {
  const { P, bando: b } = E, X = P.propio[b]; levanta(E); if (E.unica) { tira(E); if (E.n.con) mandados(E); } if (P.t < X.hasta) return;
  const L = espejos(P, b), techo = junta(L), luz = (k, p) => P.orden(b, p ? { q: 'propio', v: 'luz', k, x: p.x, z: p.z } : { q: 'propio', v: 'luz', k }), ya = (p) => X.modo === ALUMBRA && d2(p.x, p.z, X.dx, X.dz) < 1, va = (p) => { if (!ya(p)) luz(ALUMBRA, p); };
  if (X.modo >= CIEGA) { if (callados(P, adentro(P, b, X.dx, X.dz)) > VALE / 2) return; const m = blanco(E, L, { x: X.dx, z: X.dz }); return void (m?.v > VALE / 2 ? luz(CIEGA, m) : luz(APAGADA)); }
  if (!enTregua(P) && X.luz >= HOJA.minimo) { const m = blanco(E, L); if (m?.v > VALE) return void luz(X.modo && d2(m.x, m.z, X.dx, X.dz) < R2 ? CIEGA : ALUMBRA, m); }
  const pide = (p) => HOJA.piso + HOJA.pueblo + Math.sqrt(d2(P.x[p], P.z[p], X.x, X.z)) / HOJA.corre + 1, solo = P.t < JUNTA ? [] : P.pueblos.filter((p) => P.bando[p] === NADIE && !(P.parado[p] & 6) && pide(p) <= techo && falta(L, P.x[p], P.z[p]) === 0 && !P.armado(b, P.x[p], P.z[p], 60) && !P.armado(1 - b, P.x[p], P.z[p], HOJA.cuida + 8)).sort((p, q) => d2(P.x[p], P.z[p], E.B.x, E.B.z) - d2(P.x[q], P.z[q], E.B.x, E.B.z));
  if (solo.length) { const p = solo[0], en = { x: P.x[p], z: P.z[p] }; if (ya(en)) return; if (!enTregua(P) && X.luz >= pide(p)) return void luz(ALUMBRA, en); if (X.modo || X.campo >= 0) luz(APAGADA); return; }   // si no alcanza para los veinte segundos, junta
  if (X.modo && X.campo < 0 && roto(E, X.dx, X.dz) > 60) return; let g = null; if (X.luz > HOJA.piso + 8) for (const i of E.ej) if (P.hp[i] < 0.9 * P.hpMax[i] && falta(L, P.x[i], P.z[i]) === 0) { const v = roto(E, P.x[i], P.z[i]); if (v > (g?.v ?? 70)) g = { x: P.x[i], z: P.z[i], v }; } if (g) return va(g);
  // en el campo no baja de la reserva: así la pelea nunca la encuentra vacía
  const guarda = enTregua(P) ? 0 : Math.max(HOJA.minimo, 0.6 * techo), c = P.campos.filter((q) => q.q > 0 && q.g > 0 && q.baja[b] >= 0 && falta(L, q.x, q.z) === 0).sort((p, q) => q.g - p.g)[0], esta = P.campos[X.campo]; if (X.modo && X.luz <= guarda) return void luz(APAGADA);
  if (c && !(esta?.g > c.g - 3) && (X.modo || X.luz >= (guarda ? techo - 1 : 0.6 * techo))) va(c);
}

export default congela({
  ...SOLAS.NAS, motivos: ['templos', 'apagada', 'cegando', 'alcance', 'poca', 'apunta', 'nadie', 'sinpista', 'ocupada'], hace: { luz: { lleva: 'Pk', haz }, salto: { lleva: 'p', circulo: 1, haz: salto } }, suyas: { con: { de: 'pista', et: 3, salen: 4, verbo: 'salto' } }, ia: { ...SOLAS.NAS.ia, gesto, aparte: enMandado, guarda: (E) => (E.suyo.salto ? SON * F.precio[CON] : 0), unica: { k: 'con', cuantas: (E) => (E.P.eco[E.bando].hechas.con ? primeroArt(E, [0, 0, 4, 4], 0) : 4), desde: 0, parte: 0.2 } },

  /* 1: el Templo, que además entra en las lomas de su lado */
  cosa(P, b, k, en) { return k === 'templo' ? { et: 1, $: { c: 0, h: HOJA.templo.h, l: 0 }, t: HOJA.templo.t } : COMUN.cosa(P, b, k, en); },
  donde(P, b, k, x, z, fino) { if (k !== 'templo') return COMUN.donde(P, b, k, x, z, fino); if (!fino && templosDe(P, b).length >= topeDe(P, b)) return 'templos'; return x !== undefined && enLoma(P, b, x, z) ? '' : COMUN.donde(P, b, k, x, z, fino); },
  anota(P, b) { const { x, z } = P.mapa.bases[b]; return { luz: HOJA.arranca, x, z, dx: x, dz: z, modo: APAGADA, campo: -1, llega: 0, hasta: 0, caidos: 0, usada: 0, ciegos: 0, sube: -99, rotos: 0 }; },

  /* 3: alumbrar. La tropa toma pueblos y se cura como la de todas; con la luz encima, lo que sea mejor */
  rinde(P, b, c) { const X = P.propio[b]; return X.modo === ALUMBRA && P.campos[X.campo] === c ? c.rinde * HOJA.rinde : c.rinde; },
  cura(P, b, i) { const X = P.propio[b]; return X.modo === ALUMBRA && F.arma[P.tipo[i]] && d2(P.x[i], P.z[i], X.x, X.z) < R2 ? HOJA.cura : COMUN.cura(P, b, i); },
  toma(P, b, p) { const X = P.propio[b]; return COMUN.toma(P, b, p) || (P.bando[p] === NADIE && X.modo === ALUMBRA && llego(X) && d2(P.x[p], P.z[p], X.x, X.z) < R2 && !P.armado(1 - b, P.x[p], P.z[p], HOJA.cuida) ? 1 / HOJA.pueblo : 0); },

  /* 1 a 5, cinco veces por segundo */
  paso(P, b) {
    const X = P.propio[b]; if (X.caen) for (const e of P.edis[b]) if (ocupada(P, e)) P.mudo[e] = 1; if (X.hasta) { if (P.t < X.hasta) return; X.hasta = 0; P.di(2, 'vuelve', b, X.x, X.z); } const L = espejos(P, b, P.paradoA), techo = junta(L); if (X.luz > techo) X.luz = techo;
    if (X.modo && falta(L, X.dx, X.dz) > 0) { apaga(X); P.di(b, 'corta', b, X.x, X.z); }                       // se quedó sin el espejo que llegaba hasta ahí
    if (!X.modo) {
      if (X.luz < techo) { X.luz = Math.min(techo, X.luz + (techo / HOJA.llena) * DT); if (X.luz > techo - NADA) { X.luz = techo; if (X.campo < 0 || campoEn(P, b, X.x, X.z) < 0) P.di(b, 'llena', b, X.x, X.z); } }   // también si el campo que la esperaba se terminó: ya no se prende sola
      if (X.luz >= techo && X.campo >= 0) { if (campoEn(P, b, X.x, X.z) >= 0) X.modo = ALUMBRA; X.campo = -1; } return;
    }
    const va = corre(X); if (X.modo >= CIEGA && X.llega && !va) { X.llega = 0; const n = aLaVista(P, b, X.x, X.z).length; if (n) { X.ciegos += n; P.di(2, 'ciega', b, X.x, X.z, { n }); } else X.modo = ALUMBRA; }   // llegó: encandila a los que haya; si se corrieron, sigue alumbrando y no quema la carga
    const ciega = X.modo >= CIEGA && !va, gasta = (ciega ? HOJA.ciega : HOJA.alumbra) * DT; X.luz -= gasta; X.usada += gasta;
    if (X.modo === ALUMBRA) X.campo = campoEn(P, b, X.x, X.z); else if (ciega) for (const i of adentro(P, b, X.x, X.z)) P.mudo[i] = 1;
    if (X.modo === FONDO ? X.luz > NADA : X.luz > HOJA.piso + NADA) return;
    if (X.modo === FONDO) { X.luz = 0; apaga(X); X.hasta = P.t + HOJA.oscuras; const B = P.mapa.bases[b]; P.ponMal(b, 'hambriento', X.hasta, B.x, B.z); return; }
    const sigue = X.modo === ALUMBRA ? X.campo : -1; X.luz = Math.max(X.luz, Math.min(HOJA.piso, techo)); apaga(X, sigue); if (sigue < 0) P.di(b, 'corta', b, X.x, X.z);
  },
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b]; if (X.caen?.length) { const n = X.caen.length; X.caen = X.caen.filter((v) => P.t < v.hora - NADA || !pisan(P, b, v)); if (X.caen.length < n) poblacion(P); } const L = templosDe(P, b), alto = (e) => enLoma(P, b, P.x[e], P.z[e]); for (const e of L) if (P.obra[e] >= 1 && !P.marca[e]) { P.marca[e] = nombre(P, b, X); if (alto(e)) P.di(2, 'altura', b, P.x[e], P.z[e]); }
    const e = P.t - X.sube > HOJA.avisa ? L.find((e) => P.t - P.golpeT[e] < 1 && alto(e)) : undefined; if (e !== undefined) { X.sube = P.t; P.di(b, 'sube', b, P.x[e], P.z[e]); }
  },
  /** 6: cayó un Templo, y con él se va su parte de lo guardado. */
  cayo(P, b, i) {
    if (P.bando[i] !== b || P.tipo[i] !== T.templo || P.obra[i] < 1) return false; const X = P.propio[b], n = junta(espejos(P, b)) / HOJA.guarda; X.rotos++; if (!(P.parado[i] & 1)) X.luz *= n / (n + 1); if (P.marca[i]) { X.caidos |= 1 << (P.marca[i] - 1); P.di(2, TEMPLOS[P.marca[i] - 1], b, P.x[i], P.z[i]); } return false;
  },

  /** 7: el que está en el aire ya ocupa su lugar. */
  cupo(P, b) { const c = COMUN.cupo(P, b); c.usa += caen(P, b).length * SON * UNI.con.pob; return c; },

  /* ---------------------------------------------------------------- para las dos computadoras */
  /** La luz que alcanza para cegar vale como tropa; con menos de 30 no, y ahí conviene entrarle. En el Sol Hambriento su tropa pesa menos: el otro se anima y no se va, y la suya se cuida. */
  pesa(P, b, i) { const X = P.propio[b]; if (i >= 0) return COMUN.pesa(P, b, i) * (P.t < X.hasta ? HOJA.flojo : 1); return X.usada && X.luz >= HOJA.minimo ? (X.luz - HOJA.piso) * 4 : 0; },
  flanco(P, b) { return templosDe(P, b).map((e) => ({ x: P.x[e], z: P.z[e], id: e, vale: enLoma(P, b, P.x[e], P.z[e]) ? 2.5 : 1.5 })); },
  trato(P, b) { const X = P.propio[b], C = caen(P, b), manda = C.length ? { manda: C.map((v) => ({ x: v.x, z: v.z, n: SON + 1, con: 'pie', r: 14, hasta: v.hora + 12 })) } : {}; return X.usada ? { abierto: true, sale: X.modo >= CIEGA && llego(X) ? [{ x: X.x, z: X.z, r: HOJA.radio }] : [], ...manda } : manda; },
});
