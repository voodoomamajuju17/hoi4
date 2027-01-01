/** Las órdenes de la base. `puede` dice por qué no se puede dar una (o `''`), sin cambiar nada; `HACE` las cumple, y también devuelve por qué no. Las de la tropa siguen en partida.js. */
import { F, T, TRUEQUE, EDI, REC, REFUGIO, JUNTA, BARRICADA } from './datos.js';
import { cabe, ajusta, alBorde } from './edificios.js';
import { falta, paga, puedeProducir, encarga, cancela } from './economia.js';
import { asigna, elige, tomaObra, olvida, peligro, esObrero, LIBRE, LEVANTAR, ADENTRO, PROPIA, SUBIDO } from './obreros.js';
import { conTiros } from './propio/reglas.js';
import { enIsla } from './agua/orilla.js';
import { planea, clava } from './cobijo.js';
import { aPescar, recibe } from './agua/pesca.js';
import { ORDENES, puedeOcupa, encara } from './ocupa.js';
import { faltaPieza, planeaLinea, puedeReponer, repone } from './propio/unico.js';
import * as Cuentas from './cuentas.js';

const puesta = (P, b, o) => Object.hasOwn(EDI, o.tipo ?? '') && F.linea[T[o.tipo]] === 1;                   // la barricada no va por `construir`: tiene su orden
const mio = (P, b, e) => Number.isInteger(e) && e >= 0 && P.vivo[e] === 1 && P.bando[e] === b && F.edif[P.tipo[e]] === 1, dueno = (P, b, e) => mio(P, b, e) && !F.lugar[P.tipo[e]];   // el lugar del mapa es suyo mientras lo ocupa: se arregla, pero no se tira abajo ni se le pide nada
const obreros = (P, b, ids) => { const L = []; for (const i of new Set(ids?.[Symbol.iterator] ? ids : [])) if (P.vivo[i] && P.bando[i] === b && esObrero(P, i) && P.oficio[i] !== SUBIDO) L.push(i); return L.sort((a, c) => a - c); };

/** Los Antitanques propios de esa lista que todavía se pueden volver Antiaéreos. */
export const mudan = (P, b, ids) => { const L = []; for (const i of new Set(ids?.[Symbol.iterator] ? ids : [])) if (P.vivo[i] && P.bando[i] === b && P.tipo[i] === T.at && !(P.muda[i] > 0) && P.oficio[i] !== SUBIDO) L.push(i); return L.sort((a, c) => a - c); };

/** Los pesqueros de la lista. */
const botes = (P, b, ids) => { const L = []; for (const i of new Set(ids?.[Symbol.iterator] ? ids : [])) if (P.vivo[i] && P.bando[i] === b && F.pesca[P.tipo[i]] === 1) L.push(i); return L.sort((a, c) => a - c); };

/** Con leyes: a lo que le están tirando no se lo tira abajo ni se lo desarma, que ya es del otro. Es la misma regla que con la tropa. */
const leTiran = (P, e) => P.conLey === 1 && conTiros(P, e);

/** Detrás de otra cosa se puede pedir un campo sin dónde descargar, si a alguno de ellos ya se le encargó el Depósito (o el Centro) que le va a quedar cerca. */
const prometido = (P, b, ids, c) => obreros(P, b, ids).some((i) => ocupado(P, i) && [{ obra: P.oficio[i] === LEVANTAR ? P.tarea[i] : -1, gen: P.genTarea[i] }, ...P.pendientes[i]].some(({ obra: e, gen }) => mio(P, b, e) && P.gen[e] === gen && F.baja[P.tipo[e]] && alBorde(P, e, c.x, c.z) < JUNTA.baja));

/** Lo que dice la ley de ese edificio puesto ahí, o `null` si no lo tiene. */
const loDe = (P, b, o) => (Object.hasOwn(EDI, o.tipo) ? P.ley[b].cosa(P, b, o.tipo, Number.isFinite(o.x) && Number.isFinite(o.z) ? ajusta(P, o.tipo, o.x, o.z) : undefined) : null);
/** Sin x, z no mira el lugar: sirve para saber si el botón va prendido. */
function puedeConstruir(P, b, o) {
  const c = loDe(P, b, o); if (!c || c.verbo || puesta(P, b, o)) return 'nada'; if (P.eco[b].et < c.et) return 'etapa'; const m = P.ley[b].donde(P, b, o.tipo, undefined, undefined, 0); if (m) return m; const f = falta(P, b, c.$); if (f) return f;
  return o.x === undefined ? '' : cabe(P, b, o.tipo, o.x, o.z) || (P.conLey ? faltaPieza(P, b, o.tipo, o.x, o.z, o.x2, o.z2) : '');
}
export function puede(P, b, o) {
  const e = o.edif;
  switch (o.q) {
    case 'construir': return puedeConstruir(P, b, o);
    case 'producir': return puedeProducir(P, b, o.k, e);
    case 'juntar': { const c = P.campos[o.campo]; return !c || c.q <= 0 || (c.huerta >= 0 && P.bando[c.huerta] !== b) ? 'nada' : c.baja[b] < 0 && !(o.cola && prometido(P, b, o.ids, c)) ? 'lejos' : ''; }
    case 'pescar': { const c = P.mares[o.campo]; return !P.mar || (o.campo !== undefined && !(c?.q > 0)) ? 'nada' : P.edis[b].some((e) => recibe(P, b, e)) ? '' : 'sinmuelle'; }   // `campo`: cuál de `P.mares`; sin decirlo, el mejor
    case 'ayudar': return mio(P, b, o.blanco) && (P.obra[o.blanco] < 1 || P.hp[o.blanco] < P.hpMax[o.blanco]) ? (enIsla(P, o.blanco) ? 'isla' : P.obra[o.blanco] >= 1 && P.eco[b].r.h < 1 ? 'h' : '') : 'nada';
    case 'cancelar': return !(mio(P, b, e) && P.tipo[e] !== T.pueblo && (P.obra[e] < 1 || P.cola[e][o.n ?? 0])) ? 'nada' : P.obra[e] < 1 && leTiran(P, e) ? 'tiros' : '';
    case 'reunion': return dueno(P, b, e) && Number.isFinite(o.x ?? P.campos[o.campo]?.x) && Number.isFinite(o.z ?? P.campos[o.campo]?.z) ? '' : 'nada';
    case 'trueque': return !REC.includes(o.de) || !REC.includes(o.a) || o.de === o.a || !P.edis[b].some((q) => F.casa[P.tipo[q]] && P.obra[q] >= 1) ? 'nada' : P.eco[b].r[o.de] < TRUEQUE.da ? o.de : '';
    case 'campana': return o.si === false || P.ley[b].miedo !== 0 && P.edis[b].some((q) => F.casa[P.tipo[q]] && P.obra[q] >= 1) ? '' : 'nada';
    case 'demoler': return !dueno(P, b, e) || P.tipo[e] === T.pueblo ? 'nada' : F.casa[P.tipo[e]] && P.obra[e] >= 1 && P.edis[b].filter((q) => F.casa[P.tipo[q]] && P.obra[q] >= 1).length < 2 ? 'unico' : leTiran(P, e) ? 'tiros' : '';
    case 'barricada': return ![o.x, o.z, o.x2, o.z2].every(Number.isFinite) ? (o.x === undefined ? (P.vallas[b].length >= BARRICADA.tope ? 'vallas' : falta(P, b, P.cuesta(b, 'barricada'))) : 'nada') : planea(P, b, o).no;
    case 'mejorar': { const L = mudan(P, b, o.ids); return !L.length ? 'nada' : P.eco[b].et < P.ley[b].cosa(P, b, 'aer').et ? 'etapa' : falta(P, b, P.cuesta(b, 'aer')); }
    case 'ocupar': case 'salir': case 'girar': return puedeOcupa(P, b, o);
    case 'linea': return !P.conLey || !obreros(P, b, o.ids).length && o.ids !== undefined ? 'nada' : o.x === undefined ? puedeConstruir(P, b, o) : ![o.x, o.z, o.x2, o.z2].every(Number.isFinite) ? 'nada' : planeaLinea(P, b, o.tipo, o).no;
    case 'reponer': return P.conLey ? puedeReponer(P, b, o) : 'nada';
    case 'propio': return 'nada';                                             // sin leyes no hay ninguna
    default: return '';
  }
}

/** La orden de una persona cerca del enemigo se cumple: el obrero no se escapa hasta que haya llegado y esté despejado. */
export function afirma(P, b, i, x, z) { P.firme[i] = P.eco[b].campana || peligro(P, b, P.x[i], P.z[i], REFUGIO.susto, i) || peligro(P, b, x, z, REFUGIO.susto) ? 1 : 0; P.susto[i] = 0; }
/** ¿Está en algo que termina? Entonces lo nuevo puede esperar su turno. El que junta no termina nunca: arranca ya mismo. */
const ocupado = (P, i) => P.oficio[i] === LEVANTAR || P.oficio[i] === PROPIA || (P.oficio[i] === LIBRE && P.ord[i] !== 0 && P.ord[i] !== 4);
export function libera(P, i) { P._vacia(i); P._deja(i); P.ord[i] = 0; P.abre[i] = P.cede[i] = 0; if (P.oficio[i] === ADENTRO) { const j = P.campoDe_[i]; olvida(P, i); if (j >= 0 && P.campos[j].g < P.campos[j].lug) asigna(P, i, j); } }
export const manda = (P, b, L, e, cola) => { for (const i of L) { if (cola && ocupado(P, i)) { P.pendientes[i].push({ obra: e, gen: P.gen[e] }); continue; } libera(P, i); afirma(P, b, i, P.x[e], P.z[e]); tomaObra(P, i, e); } };

/** Varias obras de una vez entre esos obreros: todos las levantan todas, cada uno empezando por otro lado. */
function reparte(P, b, L, E, cola) {
  if (!E.length) return 'maximo'; const d = (i) => Cuentas.cuad(P.x[i] - P.x[E[0]]) + Cuentas.cuad(P.z[i] - P.z[E[0]]); L.sort((a, c) => d(a) - d(c) || a - c);
  L.forEach((i, k) => { const s = Math.floor((k * E.length) / L.length); for (let q = 0; q < E.length; q++) manda(P, b, [i], E[(s + q) % E.length], cola || q > 0); }); return '';
}

export const HACE = {
  construir(P, b, o) {
    const L = obreros(P, b, o.ids); if (!L.length) return 'nada'; const no = puedeConstruir(P, b, { ...o, x: o.x ?? NaN }); if (no) return no; const { x, z } = ajusta(P, o.tipo, o.x, o.z), e = P.levanta(b, o.tipo, x, z, L, loDe(P, b, o).$, o.cola); if (e < 0) return 'maximo'; if (F.arco[P.tipo[e]] && Number.isFinite(o.x2) && Number.isFinite(o.z2)) encara(P, e, o.x2, o.z2); return '';   // x2, z2: para dónde mira el que tiene arco
  },
  ayudar(P, b, o) { const L = obreros(P, b, o.ids), no = L.length ? puede(P, b, o) : 'nada'; if (no) return no; manda(P, b, L, o.blanco, o.cola); return ''; },
  juntar(P, b, o) {
    const L = obreros(P, b, o.ids), no = L.length ? puede(P, b, o) : 'nada'; if (no) return no; const c = P.campos[o.campo]; let van = 0; L.sort((a, q) => Cuentas.cuad(P.x[a] - c.x) + Cuentas.cuad(P.z[a] - c.z) - Cuentas.cuad(P.x[q] - c.x) - Cuentas.cuad(P.z[q] - c.z) || a - q);
    for (const i of L) { if (o.cola && ocupado(P, i)) { P.pendientes[i].push({ campo: o.campo }); van++; continue; } if (c.baja[b] < 0) continue; const j = P.campoDe_[i] === o.campo || c.g < c.lug ? o.campo : elige(P, b, c.x, c.z, c.k, o.campo); if (j < 0) continue; libera(P, i); afirma(P, b, i, P.campos[j].x, P.campos[j].z); if (P.campos[j].mal[b]) P.firme[i] = 1; asigna(P, i, j); van++; }
    return van ? '' : 'ocupado';
  },
  /** Los pesqueros de `ids`, a ese campo de mar (o al mejor): dejan lo que estaban haciendo, y el que estaba guardado sale. */
  pescar(P, b, o) {
    const L = botes(P, b, o.ids), no = L.length ? puede(P, b, o) : 'nada'; if (no) return no; let van = 0;
    for (const i of L) { P._vacia(i); P._deja(i); P.ord[i] = 0; P.susto[i] = 0; P.firme[i] = 1; if (aPescar(P, i, o.campo ?? -1)) van++; } return van ? '' : 'ocupado';
  },
  producir(P, b, o) {
    let e = o.edif; if (e === undefined && !puedeProducir(P, b, o.k)) for (const q of P.edis[b]) if (!puedeProducir(P, b, o.k, q) && (e === undefined || P.cola[q].length < P.cola[e].length)) e = q;   // sin decir dónde, en el más desocupado
    const no = puedeProducir(P, b, o.k, e); return no || encarga(P, b, e, o.k);
  },
  cancelar(P, b, o) { const no = puede(P, b, o); if (no) return no; if (P.obra[o.edif] >= 1) return cancela(P, b, o.edif, o.n ?? 0); if (P.pago[o.edif]) paga(P, b, P.pago[o.edif], -Math.min(1, P.hp[o.edif] / (P.hpMax[o.edif] * (0.1 + 0.9 * P.obra[o.edif])) + 0.02)); P.desarma(o.edif); return ''; },
  reunion(P, b, o) { const no = puede(P, b, o); if (no) return no; const c = P.campos[o.campo]; P.reune[o.edif] = { x: o.x ?? c.x, z: o.z ?? c.z, campo: c && c.q > 0 ? o.campo : -1 }; return ''; },
  trueque(P, b, o) { const no = puede(P, b, o); if (no) return no; P.eco[b].r[o.de] -= TRUEQUE.da; P.eco[b].r[o.a] += P.ley[b].ventaja?.trueque ?? TRUEQUE.recibe; return ''; },
  campana(P, b, o) { const si = o.si !== false, no = puede(P, b, o); if (si && no) return no; P.eco[b].campana = si; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!esObrero(P, i)) continue; P.firme[i] = 0; P.susto[i] = si ? P.t + 1.5 : 0; if (si && P.oficio[i] === LIBRE && P.ord[i]) { libera(P, i); P.hx[i] = P.x[i]; P.hz[i] = P.z[i]; } } return ''; },
  /** Una línea de barricadas, de punta a punta: van las que entran y alcanza la plata. Todos levantan todas, cada uno empezando por otro lado. */
  barricada(P, b, o) {
    const L = obreros(P, b, o.ids); if (!L.length) return 'nada'; const no = puede(P, b, { ...o, x: o.x ?? NaN }); if (no) return no; const $ = P.cuesta(b, 'barricada'), E = [];
    for (const t of planea(P, b, o).L) { if (t.no) continue; const e = clava(P, b, t, false); if (e < 0) break; paga(P, b, $); P.pago[e] = { ...$ }; E.push(e); } return reparte(P, b, L, E, o.cola);
  },
  /** Lo mismo con un edificio de una facción que se pone de a varios (`linea`, propio/unico.js): los tramos de una muralla. */
  linea(P, b, o) {
    const L = P.conLey ? obreros(P, b, o.ids) : []; if (!L.length) return 'nada'; const no = puede(P, b, { ...o, x: o.x ?? NaN }); if (no) return no; const E = [];
    for (const t of planeaLinea(P, b, o.tipo, o).L) { if (t.no) continue; const e = P.levanta(b, o.tipo, t.x, t.z, [], loDe(P, b, { tipo: o.tipo, x: t.x, z: t.z }).$); if (e < 0) break; E.push(e); } return reparte(P, b, L, E, o.cola);
  },
  reponer(P, b, o) { return P.conLey ? repone(P, b, o) : 'nada'; },
  /** De los más cerca de morir no: en el orden de la lista, hasta donde alcance la plata. Mientras dura camina, pero no tira. */
  mejorar(P, b, o) { const no = puede(P, b, o); if (no) return no; const { $, t } = P.ley[b].cosa(P, b, 'aer'); for (const i of mudan(P, b, o.ids)) { if (falta(P, b, $)) break; paga(P, b, $); P.muda[i] = t; } return ''; },
  ...ORDENES,
  demoler(P, b, o) { const no = puede(P, b, o); if (no) return no; P.desarma(o.edif); return ''; },
};
