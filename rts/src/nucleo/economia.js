/**
 * La cuenta de cada bando: caja, gente y cupo, etapas, mejoras, lo que hace cada edificio y lo que se mide para mostrarlo.
 * Una vez por segundo pasan los pueblos, las curas, los campos en peligro y cómo se termina la batalla.
 */
import { F, T, REC, UNI, ETAPAS, MEJORAS, POB, CURA, DOMINIO, RINDE, COLA, MAR, BARCO } from './datos.js';
import { miraCampos, resiembra, asigna, elige, SUBIDO } from './obreros.js';
import { pasaPueblos, cuantosPueblos } from './pueblos.js';
import { atraque, aPescar, marEn, muelle } from './agua/pesca.js';
import { encerrado } from './ocupa.js';
import { traba, alSalir, alNacer, sacan } from './propio/unico.js';
import * as Cuentas from './cuentas.js';

const DT = 1 / 20, CENTRO = T.centro, OBR = T.obr;
const VENTANA = 60;                          // segundos sobre los que se mide lo que entra: cada obrero descarga cada 20 o 25, y con menos el número salta
const AVISA_DOMINIO = [0, 0.5, 0.8, 0.9].map((p) => Math.round(DOMINIO.aguante * p));   // a cuántos segundos de tener los cinco pueblos se avisa: al empezar, a la mitad y cuando falta poco

export const cuentaNueva = () => ({ r: { c: 0, h: 0, l: 0 }, et: 1, mej: { herr: 0, armas: 0, serie: 0 }, pob: 0, cupo: 0, techo: POB, siembras: 0, juntado: { c: 0, h: 0, l: 0 }, entra: { c: 0, h: 0, l: 0 }, dom: 0, hechas: {}, perdidas: {}, roto: 0, historia: [], campana: false, flojo: 0, aguanta: null, anillo: new Float64Array(3 * VENTANA) });

/* ------------------------------------------------------------ miradas */
/** Lo que vale la tropa de un bando a menos de R metros de un lugar (entera, su precio; golpeada, la parte de vida que le queda). Los barcos no cuentan nunca, y el que va a flote no cuenta en ningún lugar (sí en el total): así un barco no toma un pueblo y el que cruza no lo toma hasta pisar. */
export function fuerza(P, b, x, z, R = 1e9) {
  let v = 0; const L = P.lista[b], R2 = R * R; for (let a = 0, n = P.cuantas[b]; a < n; a++) { const i = L[a], t = P.tipo[i], dx = P.x[i] - x; if (!F.arma[t] || dx > R || dx < -R || F.red[t] === BARCO) continue; const dz = P.z[i] - z; if (dx * dx + dz * dz < R2 && !((P.fuera[i] || P.flota[i]) && R < 1e9)) v += (F.precio[t] * P.hp[i]) / P.hpMax[i]; } return v;
}
export const valor = (P, b) => fuerza(P, b, 0, 0);
/** Obreros que trabajan: el que va subido a una máquina, no. */
const manos = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] === OBR && P.oficio[i] !== SUBIDO) n++; } return n; };
const cuantosSon = (P, b, t) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === t) n++; return n; };
/** Cuántos de ésos hay encargados. */
const cuantosVienen = (P, b, k) => { let n = 0; for (const e of P.edis[b]) for (const c of P.cola[e]) for (const u of c.sale) if (u === k) n++; return n; };
/** ¿Alguien del bando lo está haciendo o lo tiene en la cola? */
const enCola = (P, b, k) => { for (const e of P.edis[b]) for (const c of P.cola[e]) if (c.k === k || c.sale.includes(k)) return true; return false; };
/** Centros propios; con `listos`, sólo los terminados. */
export const cuantosCentros = (P, b, listos = false) => { let n = 0; for (const e of P.edis[b]) if (P.tipo[e] === CENTRO && (!listos || P.obra[e] >= 1)) n++; return n; };
/** Cuántos de ésos le entran ahora, según `suyas`, de su ley (propio/comun.js): un número, o uno por etapa. Infinity, los que quiera. */
/** Anota por qué no entran más: `n`, cuántos son, y `mas`, si con otra etapa entran más. Lo dice la pantalla. */
export const notantos = (P, b, k, n) => { const t = P.ley[b].suyas[k].tope; P.noDatos = { n, mas: Array.isArray(t) && t.at(-1) > n ? 1 : 0 }; return 'notantos'; };
export const topeSuyo = (P, b, k) => { const t = P.ley[b].suyas[k]?.tope; return t === undefined ? Infinity : typeof t === 'number' ? t : t[P.eco[b].et - 1]; };
/** Gente y cupo, de nuevo: la cuenta la hace la ley. */
export function poblacion(P) {
  for (let b = 0; b < 2; b++) { const S = P.eco[b], c = P.ley[b].cupo(P, b); S.techo = c.max; S.pob = c.usa; S.cupo = Math.min(c.max, c.hay); }
}

/* ------------------------------------------------------------ precios */
const NADA$ = { c: 0, h: 0, l: 0 };
/** Lo que sale y lo que tarda una unidad, un edificio, la mejora que sigue o la etapa que sigue, según la ley. Lo que ese bando no tiene, cero. */
export const cuesta = (P, b, k, en) => P.ley[b].cosa(P, b, k, en)?.$ ?? { ...NADA$ };
export const tarda = (P, b, k, en) => P.ley[b].cosa(P, b, k, en)?.t ?? 0;
/** `''` si alcanza; si no, la letra de lo primero que falta. */
export function falta(P, b, $) { for (const k of REC) if (P.eco[b].r[k] < $[k]) return k; return ''; }
export function paga(P, b, $, signo = 1) { for (const k of REC) P.eco[b].r[k] -= signo * $[k]; }

/* ------------------------------------------------------------ lo que hacen los edificios */
/** El que se quedó sin ni un obrero puede sacar uno aunque no haya lugar: si no, con el cupo lleno de tropa y sin nadie que levante una Vivienda, no salía más del pozo. */
const primero = (P, b, sale) => sale.includes('obr') && !manos(P, b) && !P.edis[b].some((e) => P.cola[e][0]?.va && P.cola[e][0].sale.includes('obr'));
const gente = (sale) => { let n = 0; for (const k of sale) n += UNI[k].pob; return n; };
/** ¿Se puede encargar `k` en ese edificio? Sin `edif`, en alguno. */
export function puedeProducir(P, b, k, edif) {
  const L = P.ley[b], S = P.eco[b], M = Object.hasOwn(MEJORAS, k) ? MEJORAS[k] : null, sirve = (e) => P.vivo[e] === 1 && P.bando[e] === b && F.edif[P.tipo[e]] === 1 && P.obra[e] >= 1 && L.sale(P, e, k) !== null, en = edif !== undefined ? edif : P.edis[b].find(sirve);
  if (en === undefined || !sirve(en)) return 'nada'; if (M ? S.mej[k] >= M.$.length : (k === 'etapa' && S.et >= ETAPAS.length - 1) || (P.conLey && P.tiene[b][k])) return 'maximo';
  const c = L.cosa(P, b, k, edif !== undefined ? { e: edif } : undefined), sale = L.sale(P, en, k); if (!c || c.verbo) return 'nada'; if (S.et < c.et) return 'etapa'; if (P.conLey) { const no = traba(P, b, k, en); if (no) return no; }
  for (const u of sale) if (F.solo1[T[u]] && (enCola(P, b, u) || cuantosSon(P, b, T[u]))) return 'unico'; for (const u of sale) if (F.tope[T[u]] && cuantosSon(P, b, T[u]) + cuantosVienen(P, b, u) >= F.tope[T[u]]) return 'topemar'; if (P.conLey && !L.suyas[k]?.grupo) for (const u of sale) { const n = topeSuyo(P, b, u); if (n < 99 && cuantosSon(P, b, T[u]) + cuantosVienen(P, b, u) >= n) return notantos(P, b, u, n); } if ((M || k === 'etapa') && enCola(P, b, k)) return 'ya';   // `topemar`: los pesqueros, hasta cuatro
  if (edif !== undefined ? P.cola[edif].length >= COLA : P.edis[b].every((e) => !sirve(e) || P.cola[e].length >= COLA)) return 'cola';
  return falta(P, b, c.$) || (gente(sale) > 0 && S.pob + gente(sale) > S.cupo && !primero(P, b, sale) ? 'cupo' : '');   // el que no ocupa lugar (el Pesquero) sale aunque no haya
}
/** Se paga al encargar. `$` es lo que costó, para devolver justo eso; `va`, si ya empezó (y ya ocupa su lugar); `sale`, a quiénes saca: queda dicho acá, y si después el edificio cambia de oficio lo que se pagó sale igual. */
export function encarga(P, b, e, k) { const { $, t } = P.ley[b].cosa(P, b, k, { e }); paga(P, b, $); P.cola[e].push({ k, t: 0, T: t, $, va: false, sale: P.ley[b].sale(P, e, k) }); arranca(P, e); return ''; }
export function cancela(P, b, e, n) { const [q] = P.cola[e].splice(n, 1); if (!q) return 'nada'; paga(P, b, q.$, -1); poblacion(P); arranca(P, e); return ''; }   // primero se cuenta de nuevo: con el lugar del que se fue todavía ocupado, la etapa se le adelantaba al obrero que entraba justo
/** Terminó la producción en serie: los tanques que esperaban su turno pasan al precio y al tiempo nuevos, y vuelve la diferencia. Si no, convenía cancelarlos y encargarlos de nuevo. */
function rehace(P, b) { for (const e of P.edis[b]) for (const q of P.cola[e]) if (q.k === 'tan' && !q.va) { paga(P, b, q.$, -1); const c = P.ley[b].cosa(P, b, 'tan', { e }); if (c) { q.$ = c.$; q.T = c.t; } paga(P, b, q.$); } }
/** Lo primero de la cola empieza si tiene lugar; si no, espera. La etapa y las mejoras no ocupan lugar: si el de adelante espera una Vivienda, pasan primero, que ya están pagadas. */
function arranca(P, e) {
  const C = P.cola[e], b = P.bando[e], S = P.eco[b]; if (!C.length || C[0].va) return; const L = C[0].sale, u = gente(L);
  if (u > 0 && S.pob + u > S.cupo && !primero(P, b, L)) { const n = C.findIndex((q) => !q.sale.length); if (n < 0) return; C.unshift(C.splice(n, 1)[0]); C[0].va = true; return; }
  C[0].va = true; S.pob += u;
}
export function pasaColas(P) {
  for (let b = 0; b < 2; b++) for (const e of P.edis[b]) {
    P.mano[e] = 0; const C = P.cola[e], q = C[0]; if (!q || P.obra[e] < 1 || P.mudo[e]) continue;
    if (!q.va) { arranca(P, e); if (!q.va) { if (P.n % 20 === 0) P.alarma(b, 'cupo', P.x[e], P.z[e]); continue; } }
    if (q.t < q.T) q.t = Math.min(q.T, q.t + DT); if (q.t < q.T || (P.n + e) % 5) continue;
    if (q.sale.length && !nace(P, e, q)) continue;                             // no hay lugar en la puerta: espera
    C.shift(); const S = P.eco[b]; if (q.k === 'etapa') P.pasaEtapa(b); else if (Object.hasOwn(MEJORAS, q.k)) { S.mej[q.k]++; if (q.k === 'serie') rehace(P, b); P.avisa({ q: 'mejora', bando: b, k: q.k, nivel: S.mej[q.k] }); } else if (P.conLey) alSalir(P, e, q); poblacion(P); arranca(P, e);
  }
}
/** Salen por el lado del punto de reunión (o por el que mira al enemigo) y van para allá; si son varios, todos o ninguno, y con una sola orden. El obrero, al campo marcado; si está lleno, a otro igual; y si no hay, a cualquiera que tenga lugar. */
export function nace(P, e, de) {
  const { sale } = de;  const b = P.bando[e], r = P.reune[e], t = T[sale[0]], h = F.radio[P.tipo[e]] + F.radio[t] + F.eje[t] + 1.4, X = P.x[e], Z = P.z[e], tx = r ? r.x - X : -P.mapa.bases[b].x, tz = r ? r.z - Z : 0, l = Math.max(Math.abs(tx), Math.abs(tz)) || 1;
  const bota = F.red[t] === BARCO ? atraque(P, e) : -1; if (F.red[t] === BARCO && bota < 0) return false; const x = bota < 0 ? X + (tx / l) * h : P.mar.cx(bota), z = bota < 0 ? Z + (tz / l) * h : P.mar.cz(bota);   // el barco se bota al agua, en el atraque
  const ids = P.creaTodos(b, sale, x, z, bota < 0 ? Cuentas.atan2(tx, tz) : Cuentas.atan2(x - X, z - Z)); if (!ids) return false; const S = P.eco[b], van = [], obr = []; ids.forEach((i, n) => { const k = sale[n]; S.hechas[k] = (S.hechas[k] ?? 0) + 1; if (P.conLey) P.lazo[i] = e; P.avisa({ q: 'sale', id: i, edif: e, tipo: k, bando: b }); }); if (P.conLey && de.k) alNacer(P, b, de, ids);
  for (const i of ids) if (F.pesca[P.tipo[i]]) { if (!aPescar(P, i, r ? marEn(P, r.x, r.z) : -1)) P.alarma(b, 'sinpesca', P.x[i], P.z[i], { id: i }); } else if (P.tipo[i] !== OBR) van.push(i); else if (!(r?.campo >= 0)) obr.push(i); else { const c = P.campos[r.campo]; let j = c.q > 0 && c.g < c.lug && c.baja[b] >= 0 && !c.mal[b] ? r.campo : elige(P, b, P.x[i], P.z[i], c.k, r.campo); if (j < 0) j = elige(P, b, P.x[i], P.z[i], null); if (j >= 0) asigna(P, i, j); else P.alarma(b, 'sintrabajo', P.x[i], P.z[i], { id: i }); }
  if (r && van.length) P.orden(b, { q: 'avanzar', ids: van, x: r.x, z: r.z }); if (r && obr.length) P.orden(b, { q: 'mover', ids: obr, x: r.x, z: r.z }); return true;
}
/** Se cayó un edificio: lo que estaba haciendo se pierde; lo que ni había empezado, vuelve a la caja. */
export function alQuedarSin(P, e) { const b = P.bando[e]; for (const q of P.cola[e]) if (!q.va || q.t === 0) paga(P, b, q.$, -1); P.cola[e] = []; }

/* ------------------------------------------------------------ una vez por segundo */
export function segundo(P) {
  const s = Math.round(P.t); if (P.pueblos.length) pasaPueblos(P); if (P.campos.length) miraCampos(P); if (P.modo === 'base' && P.arrancada) { resiembra(P); P.ley[0].segundo(P, 0); P.ley[1].segundo(P, 1); if (P.conLey) { sacan(P, 0); sacan(P, 1); poblacion(P); } } cura(P);
  for (let b = 0; b < 2; b++) {
    const S = P.eco[b], A = S.anillo, k0 = s % VENTANA, cuanto = 60 / Math.min(VENTANA, Math.max(5, s)); REC.forEach((k, q) => { S.entra[k] = Math.max(0, S.juntado[k] - A[3 * k0 + q]) * cuanto; A[3 * k0 + q] = S.juntado[k]; });
    if (P.modo === 'base') domina(P, b);
    if (s % 10 === 0) S.historia.push({ t: s, juntado: Math.round(S.juntado.c + S.juntado.h + S.juntado.l), obreros: cuantosSon(P, b, OBR), tropa: P.tropa[b], valor: Math.round(valor(P, b)), et: S.et, pueblos: cuantosPueblos(P, b) });
  }
  if (P.modo === 'base' && !P.fin) for (let b = 0; b < 2; b++) if (rinde(P, b)) { P.fin = { gana: 1 - b, por: 'rinde' }; break; }
}
/** Al barco quieto lo arregla el Astillero propio que tenga a MAR.cerca o menos. Lo de tierra no sube al barco: acá no opina la ley. */
const arreglo = (P, b, i) => { if (P.marcha[i] !== 0) return 0; const e = muelle(P, b, P.x[i], P.z[i], true); return e >= 0 && P.alBorde(e, P.x[i], P.z[i]) <= MAR.cerca ? MAR.arregla : 0; };
/** La que hace rato que no pelea se cura, si su ley dice que ahí se cura. */
function cura(P) {
  for (let b = 0; b < 2; b++) for (let a = 0; a < P.cuantas[b]; a++) {
    const i = P.lista[b][a]; if (P.hp[i] >= P.hpMax[i] || encerrado(P, i) || P.t - Math.max(P.golpeT[i], P.tiroT[i]) <= CURA.calma) continue; const v = F.red[P.tipo[i]] === BARCO ? arreglo(P, b, i) : P.ley[b].cura(P, b, i); if (v > 0) P.hp[i] = Math.min(P.hpMax[i], P.hp[i] + P.hpMax[i] * v);
  }
}
/** Los cinco pueblos a la vez, desde DOMINIO.desde: se cuenta en voz alta, para los dos. */
function domina(P, b) {
  const S = P.eco[b], antes = S.dom, todos = P.pueblos.length > 0 && cuantosPueblos(P, b) === P.pueblos.length, dice = (falta, corta) => { const c = P.pueblos.at(-1); for (const a of [0, 1]) P.avisa({ q: 'aviso', bando: a, clase: 'dominio', de: b, falta, corta, x: P.x[c], z: P.z[c] }); };
  if (P.t < DOMINIO.desde || !todos) { S.dom = 0; if (antes > 0) dice(DOMINIO.aguante, true); return; }
  if (!antes || AVISA_DOMINIO.includes(antes)) dice(DOMINIO.aguante - antes, false); S.dom++; if (S.dom >= DOMINIO.aguante && !P.fin) P.fin = { gana: b, por: 'pueblos' };
}
/** La computadora afloja cuando ya no tiene cómo volver, salvo que le estén contando los cinco pueblos: ésa se juega hasta el final. A la persona nadie la rinde: para eso está `P.seRinde`. */
function rinde(P, b) {
  if (!P.ias.some((c) => c.bando === b) || P.t < RINDE.desde || P.eco[1 - b].dom > 0) return false; const S = P.eco[b], w = P.pesa(1 - b), mal = w > RINDE.con && P.pesa(b) < w * RINDE.parte && cuantosPueblos(P, b) <= RINDE.pueblos;
  S.flojo = mal ? S.flojo + 1 : 0; if (mal) S.aguanta ??= RINDE.aguante + Math.round(RINDE.varia * P.azar.num()); return mal && S.flojo > S.aguanta;
}
/** Sin ninguna casa terminada (un Centro) se pierde; y también si lo dijo su ley. */
export function miraFin(P) { const hay = [0, 1].map((b) => !P.perdio[b] && P.edis[b].some((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1)); if (!P.fin && (!hay[0] || !hay[1])) P.fin = { gana: hay[0] ? 0 : hay[1] ? 1 : -1, por: 'centro' }; }
