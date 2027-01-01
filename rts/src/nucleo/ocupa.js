/**
 * Ocupar y apuntar (plan/facciones/EDIFICIOS.md, partes 1 y 2).
 *
 * OCUPAR. Una construcción con lugares (`F.entran`) recibe gente de a pie. El que entra queda subido (`P.sube`, lo mismo que en una máquina o en un pueblo): sale del campo, no recibe tiros y no se cura. Lo que tira depende de la construcción:
 *   `suyo`: cada uno, con lo que lleva, desde una ventana · `desde`: tira el arma de la construcción, si hay por lo menos ésos adentro, y más seguido cuantos más sean; con las dos cosas, ésos sirven el arma y los que sobran tiran con lo suyo · `zanja`: no se entra, se está encima, y tapa (cuelga de cobijo.js).
 * Los obreros también entran: sirven un arma, pero sin arma propia de una ventana no tiran. Si la rompen, salen con media vida. La Artillería le pega más a lo ocupado (OCUPA.art).
 * Los lugares del mapa (`F.lugar`, dónde están: lugares.js) viven en `P.sitios` y no en `P.edis`: por eso no son una casa, no dejan construir al lado, no cuentan como defensa ni como pueblo. Son de nadie (bando 2) hasta que alguien entra, y vuelven a ser de nadie cuando sale el último. Rotos, no están más.
 * Un edificio de una facción que se ocupe es lo mismo sin `lugar`: con decir `entran` en su tabla ya recibe gente, y nada más que la suya.
 *
 * APUNTAR. Lo que tiene `F.arco` tira nada más que para un lado: `P.mira[e]` es hacia dónde, y `F.arco` cuánto se abre de cada costado. Se elige al ponerlo (`construir` con x2, z2: un punto al que mira) y se cambia con `girar`: OCUPA.gira segundos, que quedan en `P.vira[e]`, sin tirar.
 *
 * Órdenes: { q: 'ocupar', ids, blanco, cola } · { q: 'salir', edif, blanco: uno solo, o nada para todos } · { q: 'girar', edif, x, z }. Avisa `ocupa` y `desocupa` { id, tipo, bando, x, z }.
 */
import { F, T, TIPOS, OCUPA, EDI } from './datos.js';
import { celdas, afuera, alBorde } from './edificios.js';
import { MOVER, QUIETA, giraA } from './marcha.js';
import { SUBIDO } from './obreros.js';
import { lugares } from './lugares.js';
import * as Cuentas from './cuentas.js';

const NADIE = 2;
/** Los lugares del mapa, por clave. */
export const LUGARES = Object.freeze(Object.fromEntries(TIPOS.filter((k, t) => F.lugar[t]).map((k) => [k, EDI[k]])));

/* ------------------------------------------------------------ apuntar */
/** ¿Ese corrimiento (dx, dz), desde el que tira, cae adentro de su arco? */
export const enArco = (P, e, dx, dz) => { const a = F.arco[P.tipo[e]]; return !a || Math.abs(giraA(P.mira[e], Cuentas.atan2(dx, dz))) <= a; };
/** El rumbo desde un punto hacia otro. Encima de él no hay rumbo: queda el que se le diga. */
export const rumboA = (x, z, x2, z2, si = 0) => (Cuentas.cuad(x2 - x) + Cuentas.cuad(z2 - z) < 1 ? si : Cuentas.atan2(x2 - x, z2 - z));
/** Hacia dónde queda mirando el recién puesto: al punto que se eligió o, si no, a la casa del otro. */
export const hacia = (P, b, x, z, x2, z2) => { const o = P.mapa.bases[1 - b] ?? { x: -x, z }, a = rumboA(x, z, o.x, o.z); return Number.isFinite(x2) && Number.isFinite(z2) ? rumboA(x, z, x2, z2, a) : a; };
export function encara(P, e, x2, z2) { P.mira[e] = hacia(P, P.bando[e], P.x[e], P.z[e], x2, z2); P.torre[e] = P.ptorre[e] = P.mira[e]; P.vira[e] = 0; }
/** Mientras gira: el cañón acompaña, llega justo a tiempo y no tira. Devuelve si todavía está girando. */
export function vira(P, e, DT) {
  if (!(P.vira[e] > 0)) return false; const falta = giraA(P.torre[e], P.mira[e]), paso = P.vira[e] > DT ? (falta * DT) / P.vira[e] : falta; P.torre[e] += paso; P.vira[e] = Math.max(0, P.vira[e] - DT); P.blanco[e] = -1; P.estado[e] = 0; return true;
}
/** Sin nadie a quien tirarle, el que tiene arco vuelve a mirar al medio. */
export function descansa(P, e, DT) { const g = F.torre[P.tipo[e]] * 0.3 * DT; P.torre[e] += Math.max(-g, Math.min(g, giraA(P.torre[e], P.mira[e]))); }

/* ------------------------------------------------------------ ocupar */
/** ¿Hay gente suficiente para que tire su arma? La que no se ocupa, siempre. */
export const servida = (P, e) => P.suben[e] >= F.desde[P.tipo[e]];
/** A qué parte de su cadencia tira: lleno, entera; con la mitad de la gente, la mitad. */
export const ritmo = (P, e) => { const n = F.entran[P.tipo[e]]; return n && F.desde[P.tipo[e]] ? P.suben[e] / n : 1; };
/** Por cuánto le entra ese tiro por estar ocupada. */
export const recargo = (P, e, arma) => ((arma === 'explosivo' || arma === 'naval') && P.suben[e] > 0 && F.entran[P.tipo[e]] ? OCUPA.art : 1);
/** ¿Cuenta como gente de esa zanja? */
const enZanja = (P, m, x, z) => Math.abs(x - P.x[m]) < F.radio[P.tipo[m]] && Math.abs(z - P.z[m]) < F.radio[P.tipo[m]];
/** La zanja que tapa a ése, o -1. */
export const zanjaDe = (P, i) => P.zanja[i];
/** La zanja de ahí en la que todavía entra uno de ese bando, o -1. */
export function zanjaEn(P, b, x, z) { for (const m of P.sitios) if (F.zanja[P.tipo[m]] && P.bando[m] !== 1 - b && enZanja(P, m, x, z)) return m; for (const m of P.fosos) if (P.bando[m] === b && P.obra[m] >= 1 && enZanja(P, m, x, z)) return m; return -1; }
/** Quiénes están adentro (o en la zanja), por número. */
export const adentroDe = (P, m) => { if (!F.zanja[P.tipo[m]]) return P.abordo(m); const L = []; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.zanja[i] === m) L.push(i); return L; };
/** Cuántos lugares le quedan. */
export const libres = (P, m) => F.entran[P.tipo[m]] - P.suben[m];
/** ¿Ése está adentro de algo que se ocupa? En la zanja se está al aire. */
export const encerrado = (P, i) => P.oficio[i] === SUBIDO && P.tarea[i] >= 0 && F.entran[P.tipo[P.tarea[i]]] > 0;
/** El lugar que hay en un punto, o -1. */
export function sitioEn(P, x, z, m = 0) { for (const e of P.sitios) if (alBorde(P, e, x, z) <= m) return e; return -1; }

/** Cada lugar del mapa, de nadie. Se llama una vez, al arrancar la partida. */
export function planta(P) {
  for (const { k, x, z, mira } of lugares(P.mapa)) {
    const t = T[k], C = celdas(P, k, x, z), i = C ? P._nueva(NADIE, t, x, z, mira) : -1; if (i < 0) continue;
    P.fuera[i] = 1; P.celdas[i] = C; P.obra[i] = 1; P.alLado[i] = -1; P.gente[i] = 0; P.golpeT[i] = -99; P.mira[i] = P.torre[i] = P.ptorre[i] = P.giro[i]; P.hp[i] = P.hpMax[i] * (EDI[k].nace ?? 1); P.sitios.push(i);
    for (const c of C) P.ocupa[c] = i; if (!F.pisa[t]) P.cierra(C, true);
  }
}
/** Lo rompieron: las celdas quedan libres, y los que estaban adentro salen con media vida. */
export function cae(P, m) {
  if (!P.vivo[m]) { const L = P.sitios, k = L.indexOf(m); if (k >= 0) L.splice(k, 1); for (const c of P.celdas[m] ?? []) if (P.ocupa[c] === m) P.ocupa[c] = -1; if (P.celdas[m] && !F.pisa[P.tipo[m]]) P.cierra(P.celdas[m], false); P.celdas[m] = null; }
  echa(P, m);
}
/** Bajan todos, golpeados: es lo que pasa cuando se rompe una construcción ocupada, sea del mapa o de una facción. */
export function echa(P, m) { for (const i of P.abordo(m)) P.apea(i, P.x[m], P.z[m], Math.max(1, Math.min(P.hp[i], P.hpMax[i] * OCUPA.sale))); }

/** El de adentro tira desde la pared, y se le mide desde el medio: esto es lo que se le suma, hasta la esquina. Así al que le tira a la casa desde su alcance, el de adentro también le llega. */
export const asoma = (P, i) => 1.42 * F.radio[P.tipo[P.tarea[i]]];
function esDe(P, m, b) { const antes = P.bando[m]; if (antes === b || !F.lugar[P.tipo[m]]) return; P.bando[m] = b; P.blanco[m] = -1; P.vuelo[m] = 0; P.avisa({ q: b === NADIE ? 'desocupa' : 'ocupa', id: m, tipo: TIPOS[P.tipo[m]], bando: b === NADIE ? antes : b, x: P.x[m], z: P.z[m] }); }
function entra(P, i, m) { const b = P.bando[i]; esDe(P, m, b); if (!P.sube(i, m)) return; P.cd[i] = Math.max(P.cd[i], 0.6); P.tb[i] = 1; P.x[i] = P.px[i] = P.hx[i] = P.x[m]; P.z[i] = P.pz[i] = P.hz[i] = P.z[m]; }
/** ¿Ése todavía puede entrar ahí? */
const abierta = (P, i, o) => P.vivo[o.entra] === 1 && P.gen[o.entra] === o.genE && ocupable(P, P.bando[i], o.entra) === '';
/** Lo llama `P.termina`: llegó a donde lo mandaron. Si es la puerta y hay lugar, se mete. */
export function entraAl(P, i, o) { if (!abierta(P, i, o) || alBorde(P, o.entra, P.x[i], P.z[i]) >= OCUPA.puerta) return false; entra(P, i, o.entra); return P.oficio[i] === SUBIDO; }
/** Sale por el lado de su casa. */
function saca(P, i, m) { const c = P.mapa.bases[P.bando[i]], p = afuera(P, m, c.x, c.z, 0, 1); P.apea(i, p.x, p.z); }

/**
 * Cada cuatro pasos: el que llegó a la puerta, entra; el lugar vacío vuelve a ser de nadie; y en cada zanja se cuenta quién está. La zanja es del primero que se metió: mientras le quede uno, el otro que se tira adentro no se cubre.
 */
export function pasa(P) {
  if (P.grupos.some((o) => o.entra >= 0)) for (let i = 0; i < P.tope; i++) { const o = P.vivo[i] ? P.manda[i] : null; if (o?.entra >= 0 && (!abierta(P, i, o) || alBorde(P, o.entra, P.x[i], P.z[i]) < OCUPA.puerta)) P.termina(i, true); }
  if (!P.sitios.length && !P.fosos.length) return; let hay = P.fosos.length > 0;
  for (const m of P.sitios) if (F.zanja[P.tipo[m]]) hay = true; else if (P.bando[m] < 2 && !P.suben[m]) esDe(P, m, NADIE);
  if (!hay) return; P.zanja.fill(-1, 0, P.tope);
  for (const m of P.sitios) {
    const t = P.tipo[m]; if (!F.zanja[t]) continue; let b = P.bando[m]; const n = [0, 0];
    for (const v of b < 2 ? [b, 1 - b] : [0, 1]) { for (let a = 0; a < P.cuantas[v]; a++) { const i = P.lista[v][a]; if (F.inf[P.tipo[i]] && F.arma[P.tipo[i]] && !P.fuera[i] && P.marcha[i] === QUIETA && enZanja(P, m, P.x[i], P.z[i])) { if (n[v] < F.entran[t]) P.zanja[i] = m; n[v]++; } } }
    const de = b < 2 && n[b] ? b : n[0] === n[1] ? NADIE : n[0] > n[1] ? 0 : 1; if (de !== b) esDe(P, m, (b = de)); P.suben[m] = b < 2 ? Math.min(n[b], F.entran[t]) : 0;
    if (n[0] && n[1]) for (let a = 0; a < P.cuantas[1 - b] && b < 2; a++) { const i = P.lista[1 - b][a]; if (P.zanja[i] === m) P.zanja[i] = -1; }
  }
  for (const m of P.fosos) {                                                 // la que levantó una facción: es siempre suya, y al otro no lo tapa
    const t = P.tipo[m], b = P.bando[m]; let n = 0; if (P.obra[m] >= 1) for (let a = 0; a < P.cuantas[b] && n < F.entran[t]; a++) { const i = P.lista[b][a]; if (F.inf[P.tipo[i]] && F.arma[P.tipo[i]] && !P.fuera[i] && P.marcha[i] === QUIETA && enZanja(P, m, P.x[i], P.z[i])) { P.zanja[i] = m; n++; } } P.suben[m] = n;
  }
}

/** Los que quedan para las ventanas: todos, menos los que sirven el arma del lugar. La sirven primero los que no llevan ninguna. */
export function asomados(P, m) { const n = F.desde[P.tipo[m]], L = P.abordo(m); return n ? L.sort((a, c) => (F.arma[P.tipo[a]] ? 1 : 0) - (F.arma[P.tipo[c]] ? 1 : 0) || a - c).slice(n) : L; }
/** Los que tiran desde adentro con lo suyo. `busca` y `tira` son los de combate.js: es el mismo soldado, con otra pared. */
export function ventanas(P, paz, DT, { busca, tira }) {
  for (const L of [P.sitios, P.edis[0], P.edis[1]]) for (const m of L) {
    if (!F.suyo[P.tipo[m]] || !P.suben[m]) continue; let tiran = 0;
    for (const i of asomados(P, m)) {
      const t = P.tipo[i]; if (!F.arma[t] || P.mudo[i]) continue; P.cd[i] = Math.max(0, P.cd[i] - DT); if (--P.tb[i] <= 0) { P.tb[i] = 8; P.ponBlanco(i, paz ? -1 : busca(P, i)); } const e = P.blanco[i]; if (e < 0) { P.estado[i] = 0; continue; }
      const dx = P.x[e] - P.x[i], dz = P.z[e] - P.z[i], d = F.edif[P.tipo[e]] ? alBorde(P, e, P.x[i], P.z[i]) : Math.sqrt(dx * dx + dz * dz); P.dBlanco[i] = d; if (d > Math.min(F.ran[t] + asoma(P, i), P.visto[e]) || d < F.min[t]) { P.blanco[i] = -1; P.estado[i] = 0; continue; }
      const hacia = Cuentas.atan2(dx, dz); P.giro[i] = P.torre[i] = hacia; P.estado[i] = 2; tiran++; if (P.cd[i] > 0) continue; if (P.vuelo[e] >= P.hp[e]) { const o = busca(P, i, e); if (o >= 0) P.ponBlanco(i, o); continue; } tira(P, i, e, d);
    }
    if (!F.arma[P.tipo[m]]) P.estado[m] = tiran ? 2 : 0;
  }
}

/* ------------------------------------------------------------ las órdenes */
const entero = (P, e) => Number.isInteger(e) && e >= 0 && e < P.tope && P.vivo[e] === 1;
/** Los de a pie de esa lista que andan sueltos. */
export const pueden = (P, b, ids) => { const L = []; for (const i of new Set(ids?.[Symbol.iterator] ? ids : [])) if (entero(P, i) && P.bando[i] === b && F.clase[P.tipo[i]] === 0 && P.oficio[i] !== SUBIDO) L.push(i); return L.sort((a, c) => a - c); };
/** ¿Ese bando la puede ocupar? '' o por qué no. */
export function ocupable(P, b, m) { if (!entero(P, m) || !F.entran[P.tipo[m]] || P.obra[m] < 1) return 'nada'; if (P.bando[m] !== b && !(F.lugar[P.tipo[m]] && P.bando[m] === NADIE)) return 'deotro'; return libres(P, m) < 1 ? 'lleno' : ''; }
export function puedeOcupa(P, b, o) {
  const e = o.edif;
  if (o.q === 'ocupar') { const no = ocupable(P, b, o.blanco); return no || (o.ids === undefined || pueden(P, b, o.ids).some((i) => !F.zanja[P.tipo[o.blanco]] || F.arma[P.tipo[i]]) ? '' : 'apie'); }
  if (!entero(P, e) || P.bando[e] !== b || !F.edif[P.tipo[e]]) return 'nada';
  if (o.q === 'salir') return !F.entran[P.tipo[e]] || !P.suben[e] ? 'vacio' : o.blanco >= 0 && !adentroDe(P, e).includes(o.blanco) ? 'nada' : '';
  return !F.arco[P.tipo[e]] || F.lugar[P.tipo[e]] || F.fijo[P.tipo[e]] ? 'nada' : o.x === undefined ? '' : !Number.isFinite(o.x) || !Number.isFinite(o.z) || Cuentas.cuad(o.x - P.x[e]) + Cuentas.cuad(o.z - P.z[e]) < 1 ? 'nada' : '';
}
/** Los puestos de una zanja: dos filas en zigzag, a lo largo de z. */
export const puestos = (P, m) => Array.from({ length: F.entran[P.tipo[m]] }, (_, k) => ({ x: P.x[m] + (k & 1 ? 1.7 : -1.7), z: P.z[m] + (k - 3.5) * 1.35 }));

export const ORDENES = {
  /** Entran los que caben, primero los más cercanos (y a una ventana, los que tiran); el resto y las máquinas se arriman peleando. */
  ocupar(P, b, o) {
    const m = o.blanco, no = puedeOcupa(P, b, o); if (no) return no; const t = P.tipo[m], z = F.zanja[t], X = P.x[m], Z = P.z[m], d = (i) => Cuentas.cuad(P.x[i] - X) + Cuentas.cuad(P.z[i] - Z), peor = (i) => ((z || F.suyo[t]) && !F.arma[P.tipo[i]] ? 1 : 0);
    const L = pueden(P, b, o.ids).filter((i) => !z || (F.arma[P.tipo[i]] && P.zanja[i] !== m)).sort((a, c) => peor(a) - peor(c) || d(a) - d(c) || a - c); if (!L.length) return z ? '' : 'apie'; const son = new Set(L); let hay = libres(P, m);
    if (!z) for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === b && !son.has(i) && P.manda[i]?.entra === m) hay--;
    const van = L.splice(0, Math.max(0, hay)); if (!van.length) return 'lleno'; van.sort((a, c) => a - c); const g = P._grupo(MOVER, van.length); g.avisado = true;
    if (z) {
      let S = puestos(P, m).filter((s) => { for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!son.has(i) && !P.fuera[i] && Cuentas.cuad((P.manda[i] ? P.lx[i] : P.x[i]) - s.x) + Cuentas.cuad((P.manda[i] ? P.lz[i] : P.z[i]) - s.z) < 1) return false; } return true; }); if (!S.length) S = puestos(P, m);
      g.x = X; g.z = Z; P._campos(g, van, false); van.forEach((i, k) => { const s = S[k % S.length]; P._entrega(i, g, s.x, s.z, o.cola === true); });
    } else {
      let cx = 0, cz = 0; for (const i of van) { cx += P.x[i] / van.length; cz += P.z[i] / van.length; } const p = afuera(P, m, cx, cz, 0, 1); g.entra = m; g.genE = P.gen[m]; g.x = p.x; g.z = p.z; P._campos(g, van, false); for (const i of van) P._entrega(i, g, p.x, p.z, o.cola === true);
    }
    const resto = (o.ids?.[Symbol.iterator] ? [...o.ids] : []).filter((i) => !van.includes(i) && P.zanja[i] !== m); if (resto.length) { const c = P.mapa.bases[b], p = afuera(P, m, c.x, c.z, 1, 5); P._tropa(b, { q: 'avanzar', ids: resto, x: p.x, z: p.z, cola: o.cola === true }); } return '';
  },
  salir(P, b, o) {
    const no = puedeOcupa(P, b, o); if (no) return no; const m = o.edif, L = o.blanco >= 0 ? [o.blanco] : adentroDe(P, m); if (!F.zanja[P.tipo[m]]) { for (const i of L) saca(P, i, m); if (!P.suben[m]) esDe(P, m, NADIE); return ''; }
    const c = P.mapa.bases[b], p = afuera(P, m, c.x, c.z, 0, 5); P._tropa(b, { q: 'mover', ids: L, x: p.x, z: p.z }); return '';
  },
  girar(P, b, o) { const no = puedeOcupa(P, b, { ...o, x: o.x ?? NaN }); if (no) return no; const e = o.edif; P.mira[e] = rumboA(P.x[e], P.z[e], o.x, o.z); P.vira[e] = P.obra[e] < 1 ? 0 : OCUPA.gira; if (P.obra[e] < 1) P.torre[e] = P.ptorre[e] = P.mira[e]; P.blanco[e] = -1; return ''; },
};
/** Lo que suma a la huella: sin lugares y sin arcos, nada. */
export function huella(P, mete, pone) {
  for (const L of [P.sitios, P.edis[0], P.edis[1]]) for (const e of L) if (F.entran[P.tipo[e]] || F.arco[P.tipo[e]]) { mete(e + 17); mete(P.bando[e] * 16 + P.suben[e]); pone(P.mira[e]); pone(P.vira[e]); }
  for (const o of P.grupos) if (o.entra >= 0) mete(o.entra + 19);
}
