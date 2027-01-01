/**
 * Lo que declara cada facción en su `propio` (qué es cada campo, en src/facciones/index.js), leído para la pantalla, y qué botones le tocan según su ley.
 * Sin `P.conLey` contesta lo de siempre: ni un verbo, y los mismos botones. No importa el DOM: las pruebas de node lo usan igual.
 */
import { TIPOS, T, F, UNI, EDI, MEJORAS, PUEBLO, BARCO, COBIJO } from '../nucleo/datos.js';
import { MOTIVOS, CIRCULO, CIRCULO_DE } from '../nucleo/propio/reglas.js';
import { FACCIONES } from '../facciones/index.js';
import { pisosEn } from '../nucleo/propio/piso.js';
import { SACA, OBRAS, OBRAS_MAR, TAPA, RECURSO, teclaDe, tipoDe, nombre, esMejora, abre, cosaDe, fichaDe, num } from './fichas.js';
import { comoSeToma, deADos } from './razones.js';
import { esSobre } from './unico.js';

const NADA = Object.freeze({}), HACE = [...Object.keys(UNI), 'etapa', ...Object.keys(MEJORAS)], LEVANTA = [...OBRAS, ...TIPOS.filter((k) => EDI[k] && k !== 'pueblo' && !EDI[k].lugar && !OBRAS.includes(k))];
/** Las letras de lo propio, por orden: la del principal y las de los otros tres. Con facciones, hacer un grupo pasa de la W a la Y. */
export const LETRAS = ['W', 'J', 'L', 'Mayús+W'];
/** Los «no» que no dependen de dónde se apunta: los que apagan el botón, y los que se miran antes de haber marcado la segunda punta. */
export const DE_ENTRADA = new Set([...MOTIVOS.filter((m) => m !== 'circulo'), 'c', 'h', 'l', 'etapa', 'maximo', 'unico', 'ya', 'notantos']);

export const suyo = (P, b) => (P.conLey && FACCIONES[P.bandos[b]?.fac]?.propio) || NADA;
/** Los verbos de ese bando: el principal y, atrás, los otros. Los que la ley no sabe hacer, afuera. `q`: cómo los llaman las teclas y los botones · `circulo`: a cuántos metros de la base del otro no se puede, o 0. */
export function verbos(P, b) {
  const p = suyo(P, b), H = P.ley?.[b]?.hace ?? NADA;
  return [p.verbo, ...(p.otros ?? []).slice(0, LETRAS.length - 1)].map((V, n) => V && Object.hasOwn(H, V.v) && { ...V, q: `propio${n || ''}`, tecla: n ? V.tecla ?? LETRAS[n] : LETRAS[0], circulo: H[V.v].circulo ? CIRCULO : V.circulo ? CIRCULO_DE[V.circulo] ?? CIRCULO : 0 }).filter(Boolean);
}
const QUIEN = { obreros: (P, i) => P.tipo[i] === T.obr, tropa: (P, i) => !F.edif[P.tipo[i]] && F.arma[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO, todos: (P, i) => !F.edif[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO };   // lo de tierra no sube al barco
/**
 * ¿Ese edificio está en otra tierra que la grande, que es de donde sale todo? false: se llega a pie · true: hay que cruzar el agua y ese bando todavía no sabe (le falta el Astillero) · 'cruza': ya sabe.
 * No es `enIsla`, del núcleo, que contesta por el dueño del edificio: de un pueblo vacío o ajeno acá importa si llega el que pregunta. La cuenta de las celdas es la de `toca`, en nucleo/agua/orilla.js.
 */
export function alOtroLado(P, b, e) {
  const C = P.mapa?.agua && P.celdas?.[e]; if (!C) return false; const N = P.nav, L = N.zona[0], S = N.salto, z = N.mayor[0];
  for (const k of C) { if (L[k] === z) return false; for (let q = 0; q < 8; q += 2) if (L[k + S[q]] === z) return false; } return P.cruza?.[b] ? 'cruza' : true;
}
/** Con qué se cubre, dicho en medio de una frase («entre los árboles»). Lo que una facción tendió en el suelo lo dice ella, en `propio.pisos`. */
export const dondeTapa = (P, que) => TAPA[que] ?? (P.bandos ?? []).map((_, b) => suyo(P, b).pisos?.[que]?.tapa).find(Boolean) ?? 'en su lugar';
/** Qué parte de cada tiro no entra ahí, si lo que cubre es `que` (`resguarda`, en cobijo.js). */
export const cuantoTapa = (P, x, z, que) => (que === 'barricada' ? COBIJO.barricada : TAPA[que] ? COBIJO.natural : Math.max(0, ...pisosEn(P, x, z).map((p) => (p.que === que ? p.tapa?.k ?? 0 : 0))));
/** Cómo se queda ese bando con un pueblo que no es suyo: lo que diga la facción, si su ley los toma de otra manera o no los toma, o lo de todas, que al que quedó del otro lado del agua lo dice aparte. `tropa`: hay gente armada elegida, y el clic la mandaría ahí. */
export const comoToma = (P, b, p, tropa = false) => suyo(P, b).pueblo?.(P, b, p, tropa) || comoSeToma(P.bando[p], P.t, deADos(P, b, p), alOtroLado(P, b, p));
/** Lo que le da por minuto un pueblo a ese bando, según su ley. */
export const daPueblo = (P, b) => (P.ley?.[b]?.da ?? PUEBLO.da) * 60;
/** Y dicho: lo que diga la facción, si le da otra cosa, o cuánto y de qué. `p`: cuál es, por si ahora se lo cerraron y no da nada · `pone`: cómo se escribe esa cantidad. */
export const dicePueblo = (P, b, k, p = -1, pone = (n, k) => `${num(n)} de ${RECURSO[k]}`) => (P.conLey && p >= 0 && P.parado[p] & 1 ? 'Cerrado: ahora no da nada' : suyo(P, b).da ?? `Da ${pone(daPueblo(P, b), k)} por minuto`);
/** Si sus obreros se asustan: a los que no, la campana no les dice nada. */
export const conMiedo = (P, b) => !P.conLey || P.ley[b]?.miedo !== 0;
/** De lo elegido, los que saben hacer eso. */
export const sirven = (P, V, ids) => { if (!V.quien) return []; const si = QUIEN[V.quien] ?? V.quien; return ids.filter((i) => P.vivo[i] && si(P, i)); };
/** Los lugares van al cuarto de metro, como los guarda el núcleo: si no, en el borde el fantasma dice una cosa y la orden otra. */
export const cuarto = (v) => Math.round(v * 4) / 4 || 0;
/** La orden de un verbo con lo que haya: `ids`, `x`, `z`, `x2`, `z2`, `blanco` y, si se la mantuvo apretada, `largo`. La completa `arma`, si la facción la trae. */
export function pide(P, b, V, { ids = [], largo = false, blanco = -1, ...lugar } = {}) {
  const o = { q: 'propio', v: V.v }; if (V.k !== undefined) o.k = V.k; if (V.quien) o.ids = sirven(P, V, ids); else if (V.opta) { const L = sirven(P, { quien: V.opta }, ids); if (L.length) o.ids = L; } for (const k in lugar) if (lugar[k] !== undefined) o[k] = cuarto(lugar[k]); if (blanco >= 0) o.blanco = blanco;
  const mas = V.arma?.(P, b, { ...o, largo }); if (mas) Object.assign(o, mas); delete o.largo; return o;
}

/** Los botones de un edificio: los de siempre primero y en su orden, y después lo propio. Lo que sale con un verbo no lleva botón. */
export function sacaDe(P, b, e) {
  const S = SACA[TIPOS[P.tipo[e]]] ?? []; if (!P.conLey || !P.ley[b]) return S; const L = P.ley[b];
  return [...new Set([...S, ...Object.keys(suyo(P, b).cosas ?? NADA), ...Object.keys(L.suyas), ...Object.keys(L.mejoras), ...HACE])].filter((k) => { if ((Object.hasOwn(EDI, k) && !esSobre(P, b, k)) || !L.sale(P, e, k)) return false; if (esMejora(k) || k === 'etapa' || Object.hasOwn(L.mejoras, k)) return true; const c = L.cosa(P, b, k, { e }); return !!c && !c.verbo; });
}
/** Los edificios que levantan los obreros de ese bando. */
export function obrasDe(P, b) { if (!P.conLey || !P.ley[b]) return P.mapa?.agua ? OBRAS_MAR : OBRAS; const L = P.ley[b]; return LEVANTA.filter((k) => { const c = L.cosa(P, b, k); return !!c && !c.verbo && !esSobre(P, b, k); }); }
/** Lo que se abre al llegar a una etapa, según la ley de ese bando: lo que no tiene no se nombra, y lo que le llega antes o después va en la suya. */
export function abreEn(P, b, et) {
  if (!P.conLey || !P.ley[b]) return abre(et, !!P.mapa?.agua); const L = P.ley[b], fac = P.bandos[b]?.fac, v = [...LEVANTA, ...Object.keys(UNI)].filter((k) => { const c = L.cosa(P, b, k); return c && !c.verbo && c.et === et; }).map((k) => cosaDe(fac, k)?.boton?.n ?? cosaDe(fac, k)?.n ?? (EDI[k] ?? UNI[k]).n);
  for (const k in MEJORAS) if (L.cosa(P, b, k)) MEJORAS[k].et.forEach((e, i) => { if (e === et) v.push((cosaDe(fac, k)?.n ?? MEJORAS[k].n) + (MEJORAS[k].et.length > 1 ? ' ' + (i + 1) : '')); }); for (const k in L.mejoras) if (L.mejoras[k].et === et) v.push(nombre(k, P.eco[b], fac)); return v;
}
/* lo que la guía y los consejos le preguntan a la ley antes de pedir algo: así no nombran lo que esa facción no tiene */
/** ¿Lo tiene? Lo que su ley no hace, o le llega sólo con un verbo, no. */
export const tiene = (P, b, k) => { const c = P.conLey ? P.ley[b].cosa(P, b, k) : 1; return !!c && !c.verbo; };
/** El edificio propio en pie de donde sale eso, o undefined. */
export const dondeSale = (P, b, k) => P.edis[b].find((e) => P.obra[e] >= 1 && (P.conLey ? P.ley[b].sale(P, e, k) : SACA[TIPOS[P.tipo[e]]]?.includes(k)));
/** ¿Su Centro saca obreros? */
export const haceObreros = (P, b) => { const c = P.edis[b].find((e) => P.tipo[e] === T.centro); return !P.conLey || c === undefined || !!P.ley[b].sale(P, c, 'obr'); };
/** ¿Toma los pueblos como todas? Si no, cómo se hace lo dice ella (`comoToma`). */
export const tomaIgual = (P, b) => !suyo(P, b).pueblo;
/** Cómo le dice esa facción a eso: { n, pl, f }. */
export const lo = (P, b, k) => fichaDe(P.conLey ? P.bandos[b]?.fac : undefined, tipoDe(k));
/** «una Vivienda», «otra Vivienda» y «la Vivienda», o como le diga ella. */
export const una = (P, b, k) => `${lo(P, b, k).f ? 'una' : 'un'} ${lo(P, b, k).n}`, otra = (P, b, k) => `${lo(P, b, k).f ? 'otra' : 'otro'} ${lo(P, b, k).n}`, la = (P, b, k) => `${lo(P, b, k).f ? 'la' : 'el'} ${lo(P, b, k).n}`;
/** La letra de un botón: la que diga la facción o, si no dice, la de siempre. */
export const teclaEn = (P, b, k) => { const C = suyo(P, b).cosas ?? NADA, t = teclaDe(k) ?? (P.conLey ? DE_MEJORA[Object.keys(P.ley[b].mejoras).indexOf(k)] : undefined); return C[k]?.tecla ?? (P.conLey && CON_MAYUS[k] && (t === 'Y' || verbos(P, b).some((V) => V.tecla === t) || Object.values(C).some((c) => c.tecla === t)) ? CON_MAYUS[k] : t); };
/** Las de las mejoras de la ley (`mejoras`), por orden, si la facción no les puso otra. */
const DE_MEJORA = ['E', 'R', 'T', 'V'];
/** Las de lo nuevo, si con facciones esa letra ya es de un verbo, de otro edificio o de hacer un grupo. */
const CON_MAYUS = { barricada: 'Mayús+N', anti: 'Mayús+K', aer: 'Mayús+Y' };
