/**
 * Lo del edificio único (src/nucleo/propio/unico.js) dicho en la pantalla: lo que lleva la cuenta solo, lo que aguanta, lo que no se ve, y el botón de reponer a un pelotón. Es lo mismo para las diez; los nombres los pone cada una en `propio.cosas`. Sin leyes no contesta nada.
 */
import { TIPOS, T, UNI } from '../nucleo/datos.js';
import { suyoDe, cadaCuanto, aguante, reponible, vivosDe } from '../nucleo/propio/unico.js';
import { seEsconde } from '../nucleo/escondite.js';
import { fichaDe, mmss, plu, letras } from './fichas.js';

const fac = (P, b) => (P.conLey ? P.bandos[b]?.fac : undefined), ficha = (P, b, k) => fichaDe(fac(P, b), T[k]);
const es = (o, k) => !!o && Object.hasOwn(o, k);
/** ¿Se compra una sola vez? Las mejoras de la ley de ese bando. Las de todas las sabe `esMejora`, en fichas.js. */
export const deUna = (P, b, k) => !!P.conLey && es(P.ley[b]?.mejoras, k);
/** ¿Se pone arrastrando una línea? */
export const enLinea = (P, b, k) => k === 'barricada' || (P.conLey && !!P.ley[b]?.suyas[k]?.linea);
/** ¿Es una mejora que se le hace a uno ya puesto? */
export const esSobre = (P, b, k) => !!P.conLey && !!P.ley[b]?.suyas[k]?.sobre;
const vivos = (P, b, k) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T[k]) n++; return n; };
/** Lo que saca solo: { k, n, de, falta (segundos, o -1 si espera), parte }, o null. */
export function brota(P, e) {
  const s = P.conLey && P.obra[e] >= 1 ? suyoDe(P, e)?.saca : null; if (!s) return null; const b = P.bando[e], n = vivos(P, b, s.k), T_ = cadaCuanto(P, e), lugar = P.eco[b].pob + UNI[s.k].pob <= P.eco[b].cupo, falta = n >= s.tope || (P.brota[e] >= T_ && !lugar) ? -1 : Math.max(0, T_ - P.brota[e]); return { k: s.k, n, de: s.tope, falta, parte: Math.min(1, P.brota[e] / T_), lugar };
}
/** Un renglón corto con lo que está haciendo ese edificio, o ''. Va al lado de la vida; `ajeno`: lo que se le puede ver al del otro. */
export function enQueAnda(P, e, ajeno = false) {
  const q = suyoDe(P, e); if (!q || P.obra[e] < 1) return ''; const b = P.bando[e], a = aguante(P, e);
  if (q.aguanta && a !== 0) return a < 0 ? `Aguanta ${q.aguanta.seg} s de tiros sin romperse` : `Aguanta: quedan ${Math.ceil(a)} s`; if (q.aguanta && P.hp[e] < P.hpMax[e] - 0.5) return `Ya no aguanta. Vuelve con ${mmss(Math.ceil(Math.max(0, q.aguanta.calma - (P.t - P.golpeT[e]))))} sin tiros`;
  if (seEsconde(P.tipo[e])) return P.oculto[e] ? 'Escondido: no lo ven' : ajeno ? '' : 'Lo están viendo'; if (ajeno) return ''; const s = brota(P, e), f = s && ficha(P, b, s.k);
  if (s) return `${s.falta >= 0 ? `Sale ${f.f ? 'una' : 'uno'} en ${mmss(Math.ceil(s.falta))}` : s.n >= s.de ? 'Están todos' : 'Espera lugar'}: ${s.n} de ${s.de}`; if (q.clona) return `${ficha(P, b, q.clona).n}: por cada uno a pie, otro gratis`; return '';
}
/** Los pelotones a los que les faltan: los de lo elegido, o los que se reponen en ese edificio. [{ p, i (cualquiera de ellos), r, n: el nombre }] */
export function faltan(P, b, { ids, e } = {}) { const L = []; if (!P.conLey) return L; for (const p of P.pelotones) { if (p.b !== b || (ids && !ids.some((i) => P.pelo[i] === p.id)) || (e !== undefined && P.ley[b].suyas[p.k].de !== TIPOS[P.tipo[e]])) continue; const r = reponible(P, p), i = vivosDe(p)[0]; if (r && i !== undefined) L.push({ p, i, r, n: pelotonN(P, b, p.k) }); } return L; }
/** Cómo se llama el pelotón: lo que diga el botón con el que se encarga. */
export const pelotonN = (P, b, k) => { const f = ficha(P, b, k); return f.boton?.n ?? f.pl; };
/** Lo que dice el botón de reponer: { t, d }. */
export const dice = ({ r, n }) => ({ t: `Reponer ${r.sale.length === 1 ? 'al que falta' : `a los ${letras(r.sale.length)} que faltan`}`, d: `${n}: ${plu(r.sale.length, 'caído', 'caídos')}` });
