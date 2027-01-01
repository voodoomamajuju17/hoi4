/**
 * El edificio único de cada facción (plan/facciones/EDIFICIOS.md, partes 1 y 3): lo que usan varios, escrito una vez y todo como datos en la ley. Ninguna facción se nombra acá. Un ejemplo de cada cosa: CONTRATO.md, parte 22. Todo corre sólo con leyes.
 *
 * En `suyas`, además de lo de siempre (de, et, tope, salen, verbo; ver comun.js):
 *   de un edificio
 *     saca: { k, cada, tope }     saca solo uno de ésos cada tantos segundos, gratis, mientras haya menos de `tope` vivos. Con todos vivos el reloj espera
 *     clona: 'cuartel'            por cada uno a pie y armado que sale de la cola de ese otro edificio, sale otro igual gratis. Ocupa su lugar; si no hay, se pierde. Lo prestado o regalado no pasa por la cola, así que no cuenta
 *     pide: 'foso'                hace falta uno de ésos terminado (vale también para una unidad)
 *     pegado: ['tramo']           sólo tocando a uno propio de ésos · junta: ['tramo']   puede ir tocando a ésos: a los demás les deja la celda libre de siempre
 *     linea: 1                    se ponen varios de una vez, arrastrando: la orden `linea`
 *     sucasa: 110                 a cuántos metros de un Centro del otro, como mínimo
 *     aguanta: { seg, calma }     desde el primer tiro, `seg` segundos en los que no le entra nada. Vuelve a poder con `calma` segundos sin que le tiren
 *     trae: [{ k, a, r, si }]     las piezas que van con él: a `a` grados de para donde mira y `r` metros. Nacen cuando él termina y caen con él. `si`: sin ésa no se puede poner
 *     piso: { que, frena, mas }   lo que tiende en el suelo mientras está en pie (propio/piso.js). `mas`: cuántas celdas de más por lado
 *     sobre: 'vivienda'           no se levanta: es una mejora que se le hace a uno de ésos ya puesto, y se encarga en él (`producir`). Queda con el mismo número y la misma parte de vida
 *   de lo que sale de una cola
 *     salen: ['gvf', 'gvf', 'gva']  quiénes, si no son todos iguales. El precio y el tiempo, la suma
 *     grupo: 1                    es un pelotón: la orden que se le da a uno la cumplen todos y van al paso del más lento. `tope` cuenta pelotones
 *     repone: .6                  los caídos se reponen en el edificio del que salió, a esa parte de su precio (orden `reponer`)
 * Y en la ley, `mejoras`: lo que se compra una sola vez en el edificio. { motores: { en: 'mercado', et: 3, $: { c: 400 }, t: 40, anda: { exp: 1.1 } } }. Con `tarda`, `precio` y `anda` por tipo, y `cada: { dro: 105 }` para `saca`, no hay que escribir nada más; lo demás lo hace la ley, preguntando `tieneMejora`.
 *
 * Lo que guarda: `P.tiene[b]`, las mejoras compradas · `P.pelotones`, [{ id, b, k, gen, quien }] con `quien` en el orden de `salen` y -1 el que cayó; `P.pelo[i]`, el de cada uno, o -1 · `P.brota[e]`, segundos que lleva el que saca solo · `P.aguT[e]`, a qué hora empezó a aguantar; -1, nunca
 *   `P.colgado`, lo que tendió cada edificio · `P.fosos`, las trincheras que se construyeron, y `P.huecos`, todo lo construido que se ocupa · `P.caen`, los tiros avisados que vienen cayendo.
 */
import { F, T, TIPOS, REC, UNI, EDI, LADO, CELDA } from '../datos.js';
import { enTregua } from './reglas.js';
import { ajusta, celdas, funda, alBorde, cabe, entraAhi } from '../edificios.js';
import { falta, paga, nace, poblacion } from '../economia.js';
import { encara, hacia } from '../ocupa.js';
import { dana } from '../combate.js';
import * as Cuentas from '../cuentas.js';

const DT = 1 / 20, CERCA = 25;               // CERCA: a cuántos metros de la pared de su edificio tiene que estar alguno del pelotón para reponer a los que faltan (a ojo)
const es = (o, k) => Object.hasOwn(o, k);
/** El renglón de `suyas` de lo que es `e`, o undefined. */
export const suyoDe = (P, e) => (P.conLey && P.bando[e] < 2 ? P.ley[P.bando[e]].suyas[TIPOS[P.tipo[e]]] : undefined);
/** Los edificios de ese tipo que tiene, terminados; con `todos`, también los que están en obra. */
export const deEdi = (P, b, k, todos = false) => P.edis[b].filter((e) => P.tipo[e] === T[k] && (todos || P.obra[e] >= 1));
const cuantos = (P, b, k) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T[k]) n++; return n; };
/** ¿Está en la cola de alguno? */
const enCola = (P, b, k) => P.edis[b].some((e) => P.cola[e].some((q) => q.k === k));

/* ------------------------------------------------------------ las mejoras de una sola vez */
export const tieneMejora = (P, b, k) => P.tiene[b][k] === 1;
/** El precio y el tiempo con lo que ya compró. Lo llama COMUN.cosa. */
export function conMejoras(P, b, k, c) {
  const M = P.ley[b].mejoras; for (const m in P.tiene[b]) { const q = M[m]; if (!q) continue; if (q.tarda?.[k]) c.t *= q.tarda[k]; if (q.precio?.[k]) for (const r of REC) c.$[r] = Math.round(c.$[r] * q.precio[k]); } return c;
}
/** Lo que las mejoras compradas le suman al paso. Lo llama `rehace`. */
export function andan(P, b) { for (const m in P.tiene[b]) { const A = P.ley[b].mejoras[m]?.anda; if (A) for (let a = 0, L = P.lista[b]; a < P.cuantas[b]; a++) { const v = A[TIPOS[P.tipo[L[a]]]]; if (v) P.freno[L[a]] *= v; } } }

/* ------------------------------------------------------------ lo que sale de una cola */
/** A quiénes saca ese renglón. */
export const queSalen = (q, k) => (Array.isArray(q.salen) ? q.salen : q.salen > 1 ? Array(q.salen).fill(k) : null);
/** Lo que traba a lo de un edificio único, además de lo que mira puedeProducir; '' si nada. `e`: dónde se encargaría. */
export function traba(P, b, k, e) {
  const L = P.ley[b]; if (es(L.mejoras, k)) return enCola(P, b, k) ? 'ya' : ''; const q = L.suyas[k]; if (!q) return ''; if (q.pide && !deEdi(P, b, q.pide).length) { P.noDatos = { k: q.pide }; return 'pide'; }
  const t = q.tope === undefined ? Infinity : typeof q.tope === 'number' ? q.tope : q.tope[P.eco[b].et - 1], mas = Array.isArray(q.tope) && q.tope.at(-1) > t ? 1 : 0;
  if (q.sobre) { if (P.cola[e]?.some((c) => c.k === k)) return 'ya'; if (deEdi(P, b, k, true).length + P.edis[b].filter((o) => P.cola[o].some((c) => c.k === k)).length >= t) { P.noDatos = { n: t, mas }; return 'notantos'; } }
  if (q.grupo) { let n = P.pelotones.filter((p) => p.b === b && p.k === k).length; for (const o of P.edis[b]) for (const c of P.cola[o]) if (c.k === k && c.rep === undefined) n++; if (n >= t) { P.noDatos = { n: t, mas }; return 'notantos'; } } return '';
}
/** Salió algo de la cola de `e`: la mejora queda comprada, el edificio se convierte, y el que clona da lo suyo. */
export function alSalir(P, e, q) {
  const b = P.bando[e], L = P.ley[b]; if (es(L.mejoras, q.k)) { P.tiene[b][q.k] = 1; P.avisa({ q: 'mejora', bando: b, k: q.k, nivel: 1, id: e }); return; } if (L.suyas[q.k]?.sobre) return convierte(P, e, q.k);
  const a = TIPOS[P.tipo[e]], c = P.edis[b].find((o) => P.obra[o] >= 1 && !P.mudo[o] && suyoDe(P, o)?.clona === a); if (c === undefined) return; const pie = q.sale.filter((u) => F.clase[T[u]] === 0 && F.arma[T[u]]); if (!pie.length) return;
  let n = 0; for (const u of pie) n += UNI[u].pob; const S = P.eco[b]; if (S.pob + n > S.cupo) { P.avisa({ q: 'clona', id: e, de: c, bando: b, n: 0 }); return; } if (nace(P, e, { sale: pie })) { poblacion(P); P.avisa({ q: 'clona', id: e, de: c, bando: b, n: pie.length }); }
}
/** La mejora que se le hizo a uno ya puesto: el mismo edificio, con otro oficio. */
function convierte(P, e, k) {
  const t = T[k], b = P.bando[e], v = P.hp[e] / P.hpMax[e]; P.tipo[e] = t; P.hpMax[e] = F.hp[t] * (P.ley[b].ventaja?.vida[t] ?? 1); P.hp[e] = P.hpMax[e] * v; P.cd[e] = 0.5; P.tb[e] = 1; P.blanco[e] = -1; if (F.arco[t]) encara(P, e); if (F.entran[t]) P.huecos.push(e); P.hechasEdi(b, k); P.avisa({ q: 'convierte', id: e, tipo: k, bando: b, x: P.x[e], z: P.z[e] });
}

/* ------------------------------------------------------------ los pelotones */
/** El pelotón de una unidad, o null. */
export const pelotonDe = (P, i) => (P.conLey && P.pelo[i] >= 0 ? P.pelotones.find((p) => p.id === P.pelo[i]) ?? null : null);
/** Los que están vivos, por número. */
export const vivosDe = (p) => p.quien.filter((i) => i >= 0);
/** Nacieron juntos: pelotón nuevo, o los que le faltaban a uno (`rep`). Lo llama `nace`. */
export function alNacer(P, b, { k, rep, sale }, ids) {
  const q = P.ley[b].suyas[k]; if (!q?.grupo) return; let p = rep === undefined ? null : P.pelotones.find((o) => o.id === rep && o.b === b); if (!p) P.pelotones.push((p = { id: P.nPelo++, b, k, quien: (queSalen(q, k) ?? [k]).map(() => -1) })); const S = queSalen(q, k) ?? [k];
  sale.forEach((u, n) => { const a = p.quien.findIndex((i, m) => i < 0 && S[m] === u); if (a < 0) return; p.quien[a] = ids[n]; P.pelo[ids[n]] = p.id; });
}
/** Cayó uno: su lugar queda vacío. Cuando no queda ninguno, no hay a quién reponer: se compra otro entero. */
export function cayoDe(P, i) { const p = pelotonDe(P, i); P.pelo[i] = -1; if (!p) return; p.quien[p.quien.indexOf(i)] = -1; if (p.quien.every((j) => j < 0)) P.pelotones.splice(P.pelotones.indexOf(p), 1); }
/** La orden que se le da a uno es para todo su pelotón. */
export function conPeloton(P, ids) { if (!P.pelotones.length || !ids.some((i) => P.pelo[i] >= 0)) return ids; const L = new Set(ids); for (const i of ids) { const p = pelotonDe(P, i); if (p) for (const j of p.quien) if (j >= 0 && P.oficio[j] !== 5) L.add(j); } return [...L].sort((a, b) => a - b); }
export const DE_TODOS = new Set(['mover', 'avanzar', 'atacar', 'parar', 'guardia', 'dispersar']);
/** Al paso del más lento. El que está frenado del todo no cuenta: si no, uno solo los clavaba a todos. Cada cuatro pasos, al final de `rehace`. */
export function alPaso(P) {
  for (const p of P.pelotones) { let v = Infinity; for (const i of p.quien) if (i >= 0 && !P.fuera[i] && P.freno[i] > 0) v = Math.min(v, F.v[P.tipo[i]] * P.freno[i]); if (v < Infinity) for (const i of p.quien) if (i >= 0 && P.freno[i] > 0) P.freno[i] = Math.min(P.freno[i], v / F.v[P.tipo[i]]); }
}
/** Los que le faltan y lo que sale reponerlos: { sale, $, t, e }, o null si no falta ninguno, no se repone o ya vienen. `e`: el edificio, o -1 si no hay ninguno de ésos a mano. */
export function reponible(P, p) {
  const q = P.ley[p.b].suyas[p.k]; if (!q.repone) return null; const S = queSalen(q, p.k) ?? [p.k], sale = S.filter((u, n) => p.quien[n] < 0); if (!sale.length || P.edis[p.b].some((e) => P.cola[e].some((c) => c.rep === p.id))) return null;
  const e = P.edis[p.b].find((e) => P.tipo[e] === T[q.de] && P.obra[e] >= 1 && p.quien.some((i) => i >= 0 && !P.fuera[i] && alBorde(P, e, P.x[i], P.z[i]) < CERCA)) ?? -1, $ = { c: 0, h: 0, l: 0 }; let t = 0; for (const u of sale) { for (const r of REC) $[r] += UNI[u].$[r] * q.repone; t += UNI[u].t * q.repone; } for (const r of REC) $[r] = Math.round($[r]); return { sale, $, t, e };
}
/** `{ q: 'reponer', blanco }`: blanco, cualquiera del pelotón. */
export function puedeReponer(P, b, o) {
  const i = o.blanco, p = Number.isInteger(i) && i >= 0 && P.vivo[i] && P.bando[i] === b ? pelotonDe(P, i) : null, r = p && reponible(P, p); if (!r) return 'nada'; if (r.e < 0) return 'sincasa'; if (P.cola[r.e].length >= 5) return 'cola'; let n = 0; for (const u of r.sale) n += UNI[u].pob; return falta(P, b, r.$) || (P.eco[b].pob + n > P.eco[b].cupo ? 'cupo' : '');
}
export function repone(P, b, o) { const no = puedeReponer(P, b, o); if (no) return no; const p = pelotonDe(P, o.blanco), r = reponible(P, p); paga(P, b, r.$); P.cola[r.e].push({ k: p.k, rep: p.id, t: 0, T: r.t, $: r.$, va: false, sale: r.sale }); return ''; }

/* ------------------------------------------------------------ lo que sale solo */
/** Cada cuánto saca uno ese edificio, con lo que compró. */
export const cadaCuanto = (P, e) => { const s = suyoDe(P, e)?.saca; if (!s) return 0; let v = s.cada; for (const m in P.tiene[P.bando[e]]) v = P.ley[P.bando[e]].mejoras[m]?.cada?.[s.k] ?? v; return v; };
/** Una vez por segundo. */
export function sacan(P, b) {
  for (const e of P.edis[b]) {
    const s = suyoDe(P, e)?.saca; if (!s || P.obra[e] < 1 || P.mudo[e] || cuantos(P, b, s.k) >= s.tope) continue; const S = P.eco[b]; P.brota[e] += 1; if (P.brota[e] < cadaCuanto(P, e) || S.pob + UNI[s.k].pob > S.cupo || !nace(P, e, { sale: [s.k] })) continue; P.brota[e] = 0; P.di(b, 'brota', b, P.x[e], P.z[e], { k: s.k, id: e });
  }
}

/* ------------------------------------------------------------ aguantar */
/** ¿Ese tiro no le entra? El primero prende el reloj. Lo pregunta `dana` antes que nada. */
export function aguantaTodo(P, e) {
  const A = suyoDe(P, e)?.aguanta; if (!A || P.obra[e] < 1) return false; if (P.aguT[e] < 0 || P.t - P.golpeT[e] >= A.calma) { P.aguT[e] = P.t; P.avisa({ q: 'aguanta', id: e, bando: P.bando[e], hasta: P.t + A.seg, x: P.x[e], z: P.z[e] }); } if (P.t - P.aguT[e] >= A.seg) return false; P.golpeT[e] = P.t; P.alarma(P.bando[e], 'base', P.x[e], P.z[e]); return true;
}
/** Para la pantalla y la computadora: segundos que le quedan de aguantar; 0, le entra · -1, todavía puede · sin esa regla, 0. */
export function aguante(P, e) { const A = suyoDe(P, e)?.aguanta; return !A || P.obra[e] < 1 ? 0 : P.aguT[e] < 0 || P.t - P.golpeT[e] >= A.calma ? -1 : Math.max(0, A.seg - (P.t - P.aguT[e])); }

/* ------------------------------------------------------------ dónde van */
/** Lo suyo que le falta para poder ponerse ahí; '' si nada. Sin lugar, sólo lo que no depende de él. Lo llama COMUN.donde. */
export function dondeVa(P, b, k, x, z) {
  const q = P.ley[b].suyas[k]; if (q.sobre || q.con) return 'nada'; if (q.pide && !deEdi(P, b, q.pide).length) { P.noDatos = { k: q.pide }; return 'pide'; } if (x === undefined) { if (q.pegado && !P.edis[b].some((e) => q.pegado.includes(TIPOS[P.tipo[e]]))) { P.noDatos = { k: q.pegado[0] }; return 'pide'; } return ''; }
  if (q.sucasa && P.edis[1 - b].some((e) => F.casa[P.tipo[e]] && alBorde(P, e, x, z) < q.sucasa)) return 'sucasa'; if (q.pegado) { const p = ajusta(P, k, x, z); if (!tocan(P, b, k, p.x, p.z).some((e) => q.pegado.includes(TIPOS[P.tipo[e]]))) { P.noDatos = { k: q.pegado[0] }; return 'pegado'; } } return '';
}
/** Los edificios propios que tocaría puesto ahí: pared con pared, no de punta. */
export function tocan(P, b, k, x, z) { const C = celdas(P, k, x, z); if (!C) return []; const n = P.mapa.n, L = new Set(); for (const c of C) for (const s of [1, -1, n, -n]) { const e = P.ocupa[c + s]; if (e >= 0 && P.bando[e] === b) L.add(e); } return [...L]; }
/** ¿Puede ir tocando a ése? Lo pregunta `cabe`, que a los demás les pide una celda libre. */
export const seJuntan = (P, b, k, e) => { const q = P.conLey && P.ley[b].suyas[k]; return !!q && P.bando[e] === b && ((q.con && T[q.con] === P.tipo[e]) || (q.pegado?.includes(TIPOS[P.tipo[e]]) || q.junta?.includes(TIPOS[P.tipo[e]])) === true); };

/** Los lugares de una línea, de punta a punta: a lo largo del eje que más se corre, uno al lado del otro; en el otro, donde caiga. Dos seguidos siempre se tocan, aunque sea de esquina, y por una esquina no pasa nadie. */
export function enLinea(P, k, o, tope = 40) {
  const l = LADO[k] * CELDA, a = ajusta(P, k, o.x, o.z), dx = o.x2 - o.x, dz = o.z2 - o.z, ex = Math.abs(dx) >= Math.abs(dz), largo = Math.abs(ex ? dx : dz), n = Math.min(tope, 1 + Math.round(largo / l)), s = (ex ? dx : dz) < 0 ? -1 : 1, sube = largo ? (ex ? dz : dx) / largo : 0, L = [];
  for (let q = 0; q < n; q++) { const u = q * l, v = sube * u; L.push(ex ? ajusta(P, k, a.x + s * u, a.z + v) : ajusta(P, k, a.x + v, a.z + s * u)); } return L;
}
/** Toda la línea: { L: [{ x, z, no }], $, n, no }, como `planea` en cobijo.js. No cambia nada. */
export function planeaLinea(P, b, k, o) {
  const q = P.ley[b].suyas[k], c = q?.linea ? P.ley[b].cosa(P, b, k) : null, $ = { c: 0, h: 0, l: 0 }; if (!c) return { L: [], $, n: 0, no: 'nada' }; if (P.eco[b].et < c.et) return { L: [], $, n: 0, no: 'etapa' };
  const t = q.tope === undefined ? Infinity : typeof q.tope === 'number' ? q.tope : q.tope[P.eco[b].et - 1], libres = t - deEdi(P, b, k, true).length, L = enLinea(P, k, o), suma = new Set(); let n = 0;
  for (const p of L) {
    p.no = n >= libres ? 'notantos' : cabe(P, b, k, p.x, p.z); if (p.no === 'notantos') P.noDatos = { n: t, mas: 0 }; if (p.no) continue; const C = celdas(P, k, p.x, p.z), mas = { c: $.c + c.$.c, h: $.h + c.$.h, l: $.l + c.$.l }; if ((p.no = falta(P, b, mas))) continue;
    for (const k of C) suma.add(k); Object.assign($, mas); n++;
  }
  if (n > 1 && P.nav.tapa([...suma])) { for (const p of L) p.no ||= 'tapa'; return { L, $, n: 0, no: 'tapa' }; } return { L, $, n, no: n ? '' : L[0]?.no ?? 'nada' };
}

/** Las piezas que trae uno puesto ahí y mirando para ese lado: [{ k, x, z, si, no }]. El lugar se mide en cuadrado, que es como ocupan. */
export function piezas(P, b, k, x, z, mira) {
  const L = [], ya = new Set(celdas(P, k, x, z) ?? []); for (const q of P.ley[b].suyas[k]?.trae ?? []) {
    const a = mira + (q.a * Math.PI) / 180, s = Cuentas.sin(a), c = Cuentas.cos(a), r = q.r / Math.max(Math.abs(s), Math.abs(c)), p = ajusta(P, q.k, x + s * r, z + c * r), C = celdas(P, q.k, p.x, p.z); let no = C?.some((w) => ya.has(w)) ? 'ocupado' : entraAhi(P, b, q.k, p.x, p.z); if (!no) for (const w of C) ya.add(w); L.push({ k: q.k, x: p.x, z: p.z, si: q.si === 1, no });
  } return L;
}
/** Por qué no se puede poner con sus piezas, mirando para ahí. */
export const faltaPieza = (P, b, k, x, z, x2, z2) => { if (!P.ley[b].suyas[k]?.trae) return ''; ({ x, z } = ajusta(P, k, x, z)); return piezas(P, b, k, x, z, hacia(P, b, x, z, x2, z2)).find((q) => q.si && q.no)?.no ?? ''; };
/** Terminó un edificio de una facción: nacen sus piezas y tiende lo suyo. */
export function alTerminar(P, e) {
  const q = suyoDe(P, e); if (!q) return; const b = P.bando[e];
  if (q.trae) for (const p of piezas(P, b, TIPOS[P.tipo[e]], P.x[e], P.z[e], P.mira[e])) { if (p.no) continue; const i = funda(P, b, p.k, p.x, p.z, true); if (i < 0) continue; P.lazo[i] = e; P.mira[i] = P.mira[e]; if (F.arco[P.tipo[i]]) encara(P, i, P.x[i] + 20 * Cuentas.sin(P.mira[e]), P.z[i] + 20 * Cuentas.cos(P.mira[e])); P.avisa({ q: 'levantado', id: i, tipo: p.k, bando: b, x: P.x[i], z: P.z[i], pieza: e }); }
  if (q.piso) { const { mas = 0, ...o } = q.piso, C = celdas(P, TIPOS[P.tipo[e]], P.x[e], P.z[e], mas)?.filter((k) => P.mapa.paso[k] < 2); if (C) P.colgado.set(e, P.tiende(b, { ...o, celdas: C, x: P.x[e], z: P.z[e] })); }
}
/** Cayó: se levanta lo que había tendido, y se van las piezas. */
export function alCaer(P, e) {
  const q = suyoDe(P, e); if (!q) return; if (P.colgado.has(e)) { P.destiende(P.colgado.get(e)); P.colgado.delete(e); } if (q.trae) { const K = new Set(q.trae.map((p) => p.k)); for (const i of P.edis[P.bando[e]].slice()) if (P.lazo[i] === e && K.has(TIPOS[P.tipo[i]]) && P.vivo[i]) P.desarma(i, true); }
}

/* ------------------------------------------------------------ el tiro que avisa */
/** Salió uno que se ve venir: cae en un punto fijo, y desde ya lo ven los dos. Lo llama `tira`. */
export function avisaTiro(P, i, e, dano, vuela) {
  const t = P.tipo[i], en = Math.max(vuela, F.aviso[t]), x = P.x[e], z = P.z[e]; P.caen.push({ x, z, en, t, b: P.bando[i], de: i, gen: P.gen[i], x0: P.x[i], z0: P.z[i], dano }); P.avisa({ q: 'cae', de: i, x, z, r: F.area[t], en, bando: P.bando[i], arma: F.arma[t] }); return en;
}
/** Los que vienen cayendo: el que llega le pega a todo lo del otro que quedó ahí. Una vez por paso, si hay alguno. */
export function caen(P) {
  const L = P.caen; P.caen = L.filter((q) => (q.en -= DT) > 0); for (const q of L) {
    if (q.en > 0) continue; const R = F.area[q.t], o = 1 - q.b, K = F.contra[q.t], de = P.vivo[q.de] && P.gen[q.de] === q.gen ? q.de : -1; P.avisa({ q: 'golpe', de, a: -1, x: q.x, z: q.z, arma: F.arma[q.t], r: R }); if (enTregua(P)) continue;
    const pega = (e, d) => { if (d < R && P.vivo[e]) dana(P, e, q.dano * K[P.tipo[e]] * (1 - (0.6 * d) / R), de, q.b, q.x0, q.z0, F.arma[q.t], q.t); };
    for (const e of Array.from(P.lista[o].subarray(0, P.cuantas[o]))) if (!P.fuera[e] && F.clase[P.tipo[e]] !== 2) pega(e, Math.sqrt(Cuentas.cuad(P.x[e] - q.x) + Cuentas.cuad(P.z[e] - q.z)));
    for (const e of [...P.edis[o], ...P.vallas[o], ...P.sitios.filter((m) => P.bando[m] === o)]) pega(e, alBorde(P, e, q.x, q.z));
  }
}
/** ¿Va a caer uno del otro ahí? Los que se ven desde ese punto, para correrse: [{ x, z, r, en }]. */
export const porCaer = (P, b) => P.caen.filter((q) => q.b !== b).map((q) => ({ x: q.x, z: q.z, r: F.area[q.t], en: q.en }));

/* ------------------------------------------------------------ la ley, bien escrita */
const LLEVA = { saca: 'object', clona: 'string', pide: 'string', pegado: 'object', junta: 'object', linea: 'number', sucasa: 'number', aguanta: 'object', trae: 'object', piso: 'object', sobre: 'string', grupo: 'number', repone: 'number' };
/** Lo que está mal en `suyas` o en `mejoras` de esa ley, o ''. Lo llama `congela`. */
export function malEscrito(ley) {
  const U = (k) => es(UNI, k), E = (k) => es(EDI, k);
  for (const [k, q] of Object.entries(ley.suyas)) for (const w in q) if (w in LLEVA) {
    const v = q[w]; if (typeof v !== LLEVA[w]) return `suyas.${k}.${w}`; if ((w === 'saca' && !(U(v.k) && v.cada > 0 && v.tope > 0)) || (['clona', 'pide', 'sobre'].includes(w) && !E(v)) || (['pegado', 'junta'].includes(w) && !v.every(E)) || (w === 'trae' && !v.every((p) => E(p.k) && Number.isFinite(p.a) && p.r > 0 && es(ley.suyas, p.k))) || (w === 'aguanta' && !(v.seg > 0 && v.calma > 0))) return `suyas.${k}.${w}`;
  } else if (w === 'salen' && Array.isArray(q.salen) && !q.salen.every(U)) return `suyas.${k}.salen`;
  for (const [k, m] of Object.entries(ley.mejoras)) if (!/^[a-z]{1,12}$/.test(k) || U(k) || E(k) || !E(m.en) || !(m.et >= 1 && m.et <= 4) || !(m.t > 0) || !REC.every((r) => m.$?.[r] >= 0)) return `mejoras.${k}`; return '';
}
/** Lo que suma a la huella. */
export function huella(P, mete, recorre) { for (const v of [P.tiene, P.pelotones, P.caen, P.colgado]) recorre(v, mete); for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { mete(P.pelo[i] + 7); if (F.edif[P.tipo[i]]) { mete(Math.round(P.aguT[i] * 20)); mete(P.brota[i]); } } }
