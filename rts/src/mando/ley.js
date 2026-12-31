/**
 * Lo que declara cada facción en su `propio` (qué es cada campo, en src/facciones/index.js), leído para la pantalla, y qué botones le tocan según su ley.
 * Sin `P.conLey` contesta lo de siempre: ni un verbo, y los mismos botones. No importa el DOM: las pruebas de node lo usan igual.
 */
import { TIPOS, T, F, UNI, EDI, MEJORAS, PUEBLO, BARCO } from '../nucleo/datos.js';
import { MOTIVOS, CIRCULO, CIRCULO_DE } from '../nucleo/propio/reglas.js';
import { FACCIONES } from '../facciones/index.js';
import { SACA, OBRAS, OBRAS_MAR, deQue, teclaDe, esMejora, abre, cosaDe, num } from './fichas.js';
import { comoSeToma, deADos } from './razones.js';

const NADA = Object.freeze({}), HACE = [...Object.keys(UNI), 'etapa', ...Object.keys(MEJORAS)], LEVANTA = [...OBRAS, ...TIPOS.filter((k) => EDI[k] && k !== 'pueblo' && !EDI[k].lugar && !OBRAS.includes(k))];
/** Las letras de lo propio, por orden: la del principal y las de los otros tres. Con facciones, hacer un grupo pasa de la W a la Y. */
export const LETRAS = ['W', 'J', 'L', 'Mayús+W'];
/** Los «no» que no dependen de dónde se apunta: los que apagan el botón, y los que se miran antes de haber marcado la segunda punta. */
export const DE_ENTRADA = new Set([...MOTIVOS.filter((m) => m !== 'circulo'), 'c', 'h', 'l', 'etapa', 'maximo', 'unico', 'ya']);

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
/** Cómo se queda ese bando con un pueblo que no es suyo: lo que diga la facción, si su ley los toma de otra manera o no los toma, o lo de todas, que al que quedó del otro lado del agua lo dice aparte. `tropa`: hay gente armada elegida, y el clic la mandaría ahí. */
export const comoToma = (P, b, p, tropa = false) => suyo(P, b).pueblo?.(P, b, p, tropa) || comoSeToma(P.bando[p], P.t, deADos(P, b, p), alOtroLado(P, b, p));
/** Lo que le da por minuto un pueblo a ese bando, según su ley. */
export const daPueblo = (P, b) => (P.ley?.[b]?.da ?? PUEBLO.da) * 60;
/** Y dicho: lo que diga la facción, si le da otra cosa, o cuánto y de qué. `p`: cuál es, por si ahora se lo cerraron y no da nada · `pone`: cómo se escribe esa cantidad. */
export const dicePueblo = (P, b, k, p = -1, pone = (n, k) => `${num(n)} de ${deQue(P.conLey ? P.bandos[b]?.fac : undefined, k)}`) => (P.conLey && p >= 0 && P.parado[p] & 1 ? 'Cerrado: ahora no da nada' : suyo(P, b).da ?? `Da ${pone(daPueblo(P, b), k)} por minuto`);
/** Los recursos que ese bando no usa, porque su ley los cambia por otro apenas entran: no van arriba ni en el trueque. El que le entra como él mismo, sí. */
export const noUsa = (P, b, k) => { const q = P.conLey && P.ley[b]?.caja?.[k]; return !!q && q[0] !== k; };
/** Si sus obreros se asustan: a los que no, la campana no les dice nada. */
export const conMiedo = (P, b) => !P.conLey || P.ley[b]?.miedo !== 0;
/** De lo elegido, los que saben hacer eso. */
export const sirven = (P, V, ids) => { if (!V.quien) return []; const si = QUIEN[V.quien] ?? V.quien; return ids.filter((i) => P.vivo[i] && si(P, i)); };
/** Los lugares van al cuarto de metro, como los guarda el núcleo: si no, en el borde el fantasma dice una cosa y la orden otra. */
export const cuarto = (v) => Math.round(v * 4) / 4 || 0;
/** La orden de un verbo con lo que haya: `ids`, `x`, `z`, `x2`, `z2`, `blanco` y, si se la mantuvo apretada, `largo`. La completa `arma`, si la facción la trae. */
export function pide(P, b, V, { ids = [], largo = false, blanco = -1, ...lugar } = {}) {
  const o = { q: 'propio', v: V.v }; if (V.k !== undefined) o.k = V.k; if (V.quien) o.ids = sirven(P, V, ids); for (const k in lugar) if (lugar[k] !== undefined) o[k] = cuarto(lugar[k]); if (blanco >= 0) o.blanco = blanco;
  const mas = V.arma?.(P, b, { ...o, largo }); if (mas) Object.assign(o, mas); delete o.largo; return o;
}

/** Los botones de un edificio: los de siempre primero y en su orden, y después lo propio. Lo que sale con un verbo no lleva botón. */
export function sacaDe(P, b, e) {
  const S = SACA[TIPOS[P.tipo[e]]] ?? []; if (!P.conLey || !P.ley[b]) return S; const L = P.ley[b];
  return [...new Set([...S, ...Object.keys(suyo(P, b).cosas ?? NADA), ...HACE])].filter((k) => { if (Object.hasOwn(EDI, k) || !L.sale(P, e, k)) return false; if (esMejora(k) || k === 'etapa') return true; const c = L.cosa(P, b, k, { e }); return !!c && !c.verbo; });
}
/** Los edificios que levantan los obreros de ese bando. */
export function obrasDe(P, b) { if (!P.conLey || !P.ley[b]) return P.mapa?.agua ? OBRAS_MAR : OBRAS; const L = P.ley[b]; return LEVANTA.filter((k) => { const c = L.cosa(P, b, k); return !!c && !c.verbo; }); }
/** Lo que se abre al llegar a una etapa, según la ley de ese bando: lo que no tiene no se nombra, y lo que le llega antes o después va en la suya. */
export function abreEn(P, b, et) {
  if (!P.conLey || !P.ley[b]) return abre(et, !!P.mapa?.agua); const L = P.ley[b], fac = P.bandos[b]?.fac, v = [...LEVANTA, ...Object.keys(UNI)].filter((k) => { const c = L.cosa(P, b, k); return c && !c.verbo && c.et === et; }).map((k) => cosaDe(fac, k)?.n ?? (EDI[k] ?? UNI[k]).n);
  for (const k in MEJORAS) if (L.cosa(P, b, k)) MEJORAS[k].et.forEach((e, i) => { if (e === et) v.push((cosaDe(fac, k)?.n ?? MEJORAS[k].n) + (MEJORAS[k].et.length > 1 ? ' ' + (i + 1) : '')); }); return v;
}
/** La letra de un botón: la que diga la facción o, si no dice, la de siempre. */
export const teclaEn = (P, b, k) => { const C = suyo(P, b).cosas ?? NADA, t = teclaDe(k); return C[k]?.tecla ?? (P.conLey && CON_MAYUS[k] && (t === 'Y' || verbos(P, b).some((V) => V.tecla === t) || Object.values(C).some((c) => c.tecla === t)) ? CON_MAYUS[k] : t); };
/** Las de lo nuevo, si con facciones esa letra ya es de un verbo, de otro edificio o de hacer un grupo. */
const CON_MAYUS = { barricada: 'Mayús+N', anti: 'Mayús+K', aer: 'Mayús+Y' };
