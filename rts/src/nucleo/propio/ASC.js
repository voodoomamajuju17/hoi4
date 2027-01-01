/**
 * La Comuna: un obrero de regalo cada tres minutos y torres mejores (`VENTAJA.ASC`, ventajas.js), un poder: la Sobrecarga, y su unidad: la Vigía. Veinte segundos con toda la tropa pegando más; después se corta la luz y se le duerme la mitad. La Vigía es una torre que camina: caminando no tira, y plantada tira como un Nido y ocupa el lugar de uno.
 * Las reglas numeradas son las de plan/facciones/hojas/ASC.md, y sus números están en `HOJA`. Lo que acá no se nombra es lo de todas: el que nunca aprieta la W juega, paso por paso, la partida de la ventaja sola (pruebas/propio/ASC.mjs).
 * `P.propio[b]` nace vacío, y recién al sobrecargar anota: { carga, hasta qué hora está al rojo; 0, no lo está · apagon, hasta qué hora no hay luz; 0, hay · vuelve, desde qué hora se puede otra vez · veces, cuántas van }. De la tropa, `marca`: 1, dormida; de la Vigía, además, 2, se está plantando o ya lo está, y 4, se está levantando; `vence`, a qué hora termina de hacerlo, y `lazo`, de la plantada, a qué cuenta va: el pueblo, -1 la casa o -2 el campo abierto.
 */
import { F, T, EDI, DEFENSAS } from '../datos.js';
import { alBorde, alcance, cuentaDe, guardias } from '../edificios.js';
import { COMUN, congela, primeroArt } from './comun.js';
import { SOLAS } from './ventajas.js';
import { TIROS, deTipo } from './reglas.js';
import { ATACAR, AVANZAR, GUARDIA } from '../marcha.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({ carga: 20, golpe: 1.3, apagon: 25, vuelve: 90, cerca: 90, planta: 3, afuera: 2 });   // segundos al rojo · por cuánto pega · segundos sin luz · segundos desde que vuelve hasta que se puede otra vez · metros de una pelea al rojo en los que al otro no le conviene meterse · segundos que tarda la Vigía en plantarse, y en levantarse · cuántas plantadas entran en campo abierto
const DORMIDA = 1, FIRME = 2, SUBE = 4, CASA = -1, CAMPO = -2, VIG = T.vig, TROPA = F.arma.map((a, t) => !!a && !F.edif[t]);
const d2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z), suma = (P, b, L) => L.reduce((v, i) => v + P.ley[b].pesa(P, b, i), 0);

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
export const enCarga = (P, b) => P.propio[b].carga > 0, enApagon = (P, b) => P.propio[b].apagon > 0;
export const dormida = (P, i) => (P.marca[i] & DORMIDA) > 0;
export function tropa(P, b, si = () => true) { const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TROPA[P.tipo[i]] && si(i)) L.push(i); } return L; }
/** Dónde está la cosa: de los que se están tirando o, si nadie, de todos, el que más tiene alrededor. El promedio de dos grupos cae en el pasto. */
export function pelea(P, b) {
  const T = tropa(P, b), tiran = T.filter((i) => P.t - Math.max(P.golpeT[i], P.tiroT[i]) < TIROS), L = tiran.length ? tiran : T; let m = -1, k = 0;
  for (const i of L) { let n = 0; for (const j of L) if (d2(P, j, P.x[i], P.z[i]) < 900) n++; if (n > k) { k = n; m = i; } } return m < 0 ? P.mapa.bases[b] : { x: P.x[m], z: P.z[m] };
}

/* ---------------------------------------------------------------- la Vigía */
/** Cómo está: 'camina', 'planta' (se está plantando), 'firme' (plantada: tira) o 'levanta'. */
export const comoEsta = (P, i) => (P.marca[i] & FIRME ? (P.t + 1e-6 < P.vence[i] ? 'planta' : 'firme') : P.marca[i] & SUBE ? 'levanta' : 'camina');
/** Cuántos lugares de defensa se están usando ahí, entre edificios y Vigías: `d` es un pueblo, -1 la casa o -2 el campo abierto. `sin`: una que no se cuenta. */
export function usados(P, b, d, sin = -1) { let n = d === CAMPO ? 0 : guardias(P, b, d); for (const i of deTipo(P, b, VIG)) if (i !== sin && P.marca[i] & FIRME && P.lazo[i] === d) n++; return n; }
const caben = (d) => (d === CAMPO ? HOJA.afuera : d === CASA ? DEFENSAS.casa : DEFENSAS.pueblo);
/** A qué cuenta va una Vigía que se planta ahí, o undefined si no entra: al lado de un pueblo o de la casa, la de los Nidos; lejos de todo, la del campo. El que está cerca de lo suyo no puede decir que está en el campo. */
export function lugarDe(P, b, x, z, sin = -1) {
  const a = alcance(P, b, x, z), casa = a.centro < DEFENSAS.lejosCasa, pueblo = a.pueblo < DEFENSAS.lejosPueblo, hay = (d) => usados(P, b, d, sin) < caben(d); if (!casa && !pueblo) return hay(CAMPO) ? CAMPO : undefined;
  const p = pueblo && hay(a.cual), c = casa && hay(CASA); return p && (!c || a.pueblo < a.centro) ? a.cual : c ? CASA : undefined;
}
/** Lo mismo, contado para la pantalla: dónde iría, cuántos lugares van usados ahí y cuántos hay. */
export function cuentaVig(P, b, x, z) { const a = alcance(P, b, x, z), d = lugarDe(P, b, x, z) ?? (a.pueblo < DEFENSAS.lejosPueblo ? a.cual : a.centro < DEFENSAS.lejosCasa ? CASA : CAMPO); return { en: d === CAMPO ? 'Campo' : d === CASA ? 'Casa' : 'Pueblo', hay: usados(P, b, d), de: caben(d) }; }
/** Se empieza a plantar, o a levantar. A la dormida se le puede decir: lo hace cuando vuelve la luz. */
const pone = (P, b, i, si, d = CAMPO) => { P.marca[i] = (P.marca[i] & DORMIDA) | (si ? FIRME : SUBE); P.vence[i] = (dormida(P, i) ? Math.max(P.t, P.propio[b].apagon) : P.t) + HOJA.planta; if (si) { P.lazo[i] = d; if (P.ord[i] !== ATACAR || P.dBlanco[i] > F.ran[VIG]) P._tropa(b, { q: 'guardia', ids: [i] }); } };
const aTiro = (P, i, e) => e >= 0 && P.vivo[e] === 1 && (F.edif[P.tipo[e]] ? alBorde(P, e, P.x[i], P.z[i]) : Math.sqrt(d2(P, i, P.x[e], P.z[e]))) <= F.ran[VIG];
/** Cada cuatro pasos: la que camina no tira, y la que no camina está clavada. La plantada se queda en guardia: si persiguiera a alguien, dejaría de tirar. */
function vigias(P, b) {
  for (const i of deTipo(P, b, VIG)) {
    const q = comoEsta(P, i); if (q === 'camina') { P.mudo[i] = 1; continue; } P.freno[i] *= 0; if (q === 'levanta' && P.t + 1e-6 >= P.vence[i]) { P.marca[i] &= DORMIDA; P.mudo[i] = 1; continue; } if (q !== 'firme') P.mudo[i] = 1;
    if (q !== 'levanta' && P.ord[i] !== GUARDIA && !(P.ord[i] === ATACAR && P.blanco[i] >= 0 && P.dBlanco[i] <= F.ran[VIG])) P._tropa(b, { q: 'guardia', ids: [i] });
  }
}
/** Una vez por segundo: la que iba a atacar, o avanzando, y ya tiene a alguien a tiro, se planta sola; y la que estaba en el campo y le creció un pueblo propio al lado pasa a la cuenta de ése. */
function planta(P, b) {
  for (const i of deTipo(P, b, VIG)) {
    if (P.marca[i] & FIRME) { if (P.lazo[i] === CAMPO) { const d = lugarDe(P, b, P.x[i], P.z[i], i); if (d >= CASA) P.lazo[i] = d; } continue; } if (P.marca[i] || (P.ord[i] !== ATACAR && P.ord[i] !== AVANZAR) || P.blanco[i] < 0 || P.dBlanco[i] > F.ran[VIG] - 1 || !F.contra[VIG][P.tipo[P.blanco[i]]]) continue;
    const d = lugarDe(P, b, P.x[i], P.z[i]); if (d !== undefined) pone(P, b, i, true, d);
  }
}

/** 2. Se corta: la mitad de la tropa, contando lugares y para arriba, empezando por la que está más cerca de la casa del otro. */
function corte(P, b) {
  const X = P.propio[b], O = P.mapa.bases[1 - b], L = tropa(P, b).sort((i, j) => d2(P, i, O.x, O.z) - d2(P, j, O.x, O.z) || i - j); let n = 0, h = 0; for (const i of L) n += F.pob[P.tipo[i]];
  for (const i of L) { if (2 * h >= n) break; h += F.pob[P.tipo[i]]; P.marca[i] |= DORMIDA; } X.carga = 0; X.apagon = P.t + HOJA.apagon; const { x, z } = L.length ? { x: P.x[L[0]], z: P.z[L[0]] } : pelea(P, b); P.ponMal(b, 'apagon', X.apagon, x, z);
}
function vuelta(P, b) { const X = P.propio[b], { x, z } = pelea(P, b); X.apagon = 0; for (const i of tropa(P, b)) P.marca[i] &= ~DORMIDA; P.quitaMal(b, 'apagon'); P.di(2, 'vuelve', b, x, z); }

/* ---------------------------------------------------------------- la computadora */
const IA = Object.freeze({ junto: 80, hay: 500, par: Object.freeze([0.9, 1.8]), encima: 36, pelean: 0.3, parte: 0.85, tiran: 2.5, atras: 80, vuelta: 14, libre: 150, queda: 0.35, rodea: 60, delante: 14, vuelve: 0.3, mal: 60 }), SUELTA = 0.3;   // ver `conviene` y `gesto`; medidos: EQUILIBRIO.md · las de la Vigía, a ojo: metros de rodeo que vale la pena dar para no pasarle por abajo, a cuántos metros del pueblo se planta, con qué parte de la vida se vuelve a casa, y a cuántos metros tiene que haber alguien para que no se levante · lo que vale, para el otro, la que camina
/** ¿Es el momento? Una pelea de verdad (al otro le importa: `hay`), pareja o un poco mejor (`par`), con casi todo lo suyo ahí (`parte`), y encima: a tiro corto y con los otros tirando. De lejos, o en una chica, el otro recula y vuelve cuando se corta. */
export function conviene(P, b) {
  const o = 1 - b, R = IA.junto * IA.junto, T = tropa(P, b), va = (i) => P.t - P.tiroT[i] < IA.tiran, A = T.filter(va); if (A.length < 3) return false; let x = 0, z = 0; for (const i of A) { x += P.x[i] / A.length; z += P.z[i] / A.length; }
  const aca = (i) => d2(P, i, x, z) < R, O = tropa(P, o, aca), hay = suma(P, o, O), v = suma(P, b, T.filter(aca)), r = v / (hay + 1); if (hay < IA.hay || r < IA.par[0] || r > IA.par[1] || v < IA.parte * suma(P, b, T)) return false;
  return O.filter(va).length >= O.length * IA.pelean && 2 * A.filter((i) => O.some((e) => d2(P, i, P.x[e], P.z[e]) < IA.encima * IA.encima)).length >= A.length;
}
/** Una vez por segundo. Lo que vale de más es por veinte segundos: con eso no se empieza nada nuevo. Y si los corrió pero les queda con qué volver, los últimos son para irse atrás: donde esté cuando se corte se le duerme la mitad. */
function gesto(E) {
  const P = E.P, b = E.bando, X = P.propio[b], M = E.main, t = P.t; if (!enCarga(P, b) && !enApagon(P, b)) { if (t >= (X.vuelve ?? 0) && conviene(P, b)) P.orden(b, { q: 'propio', v: 'carga', k: 1 }); return; }
  E.tNo = Math.max(E.tNo, X.apagon || X.carga + HOJA.apagon); if (!X.carga || t < X.carga - IA.vuelta || !M.ids.length || M.st === 'huye' || P.pesa(1 - b) < IA.queda * P.pesa(b) || P.pesa(1 - b, M.cx, M.cz, 75) > IA.libre || M.ids.some((i) => t - P.tiroT[i] < 2)) return;
  const B = P.mapa.bases[b], q = Math.min(1, IA.atras / (Cuentas.hypot(B.x - M.cx, B.z - M.cz) + 1)); E.huye(M, { x: M.cx + (B.x - M.cx) * q, z: M.cz + (B.z - M.cz) * q });
}

/**
 * Las Vigías de la computadora, una vez por segundo: una por pueblo propio, empezando por el que está más adelante y tiene menos defensas; se para del lado del otro y se planta. Si el pueblo se perdió y no hay nadie a tiro, se levanta y va a otro; la muy golpeada vuelve a casa.
 * Sin pueblo que la necesite, a la puerta de casa. La que tiene a quién tirarle no se mueve.
 */
function maneja(E, ids) {
  const P = E.P, b = E.bando, B = P.mapa.bases[b], cuida = new Map(), pone1 = (p, i) => cuida.set(p, i), libre = [];
  const rota = (i) => P.hp[i] < IA.vuelve * P.hpMax[i], mio = (p) => P.bando[p] === b, puesto = (p) => ({ x: P.x[p] + E.ax * IA.delante, z: P.z[p] + E.az * IA.delante });
  for (const i of ids) { if (P.fuera[i]) continue; const d = P.lazo[i], firme = P.marca[i] & FIRME; if (firme && (P.blanco[i] >= 0 || P.pesa(1 - b, P.x[i], P.z[i], IA.mal) > 0 || dormida(P, i))) { if (d >= 0) pone1(d, i); continue; } if (firme && d >= 0 && mio(d) && !cuida.has(d) && !rota(i)) { pone1(d, i); continue; } libre.push(i); }
  const quieren = P.pueblos.filter((p) => mio(p) && !cuida.has(p) && usados(P, b, p) < DEFENSAS.pueblo && !(P.pesa(1 - b, P.x[p], P.z[p], 90) > 300)).sort((p, q) => usados(P, b, p) - usados(P, b, q) || E.adel(P.x[q], P.z[q]) - E.adel(P.x[p], P.z[p]));
  for (const p of quieren) { let m = -1, w = 1e9; for (const i of libre) if (!rota(i)) { const d = d2(P, i, P.x[p], P.z[p]); if (d < w) { w = d; m = i; } } if (m < 0) break; libre.splice(libre.indexOf(m), 1); va(E, m, puesto(p), p); }
  for (const i of libre) va(E, i, { x: B.x + E.ax * 40, z: B.z + E.az * 40 + (i % 5 - 2) * 6 }, CASA);
}
/** Ésta, a plantarse ahí. Si ya está cerca y entra, se planta. */
function va(E, i, { x, z }, d) {
  const P = E.P, b = E.bando, cerca = d2(P, i, x, z) < 81; if (P.marca[i] & FIRME) { if (!cerca && P.lazo[i] !== d) E.mandale([i], { q: 'mover', x, z }); return; }
  if (cerca && P.orden(b, { q: 'propio', v: 'planta', ids: [i], k: 1 })) return; if (P.blanco[i] >= 0 && P.dBlanco[i] < F.ran[VIG] - 1 && P.orden(b, { q: 'propio', v: 'planta', ids: [i], k: 1 })) return; if (!cerca) E.mandale([i], { q: 'mover', x, z });
}

export default congela({
  ...SOLAS.ASC, motivos: ['aprieta', 'carga', 'apagon', 'sintropa', 'duermen', 'yaplanta', 'yacamina', 'lleno'],
  /** 1. Al rojo pega más la tropa, y nadie más: ni el obrero ni la torre. */
  golpe(P, b, v, g) { return enCarga(P, b) && P.bando[g.e] !== b && (g.de < 0 || TROPA[P.tipo[g.de]]) ? v * HOJA.golpe : v; },
  /** 2. La dormida ni anda ni tira. */
  paso(P, b) { vigias(P, b); if (enApagon(P, b)) for (const i of tropa(P, b)) if (dormida(P, i)) { P.freno[i] *= 0; P.mudo[i] = 1; } },
  segundo(P, b) { const X = P.propio[b], ya = P.t + 1e-6; if (X.carga && ya >= X.carga) corte(P, b); else if (X.apagon && ya >= X.apagon) vuelta(P, b); planta(P, b); COMUN.segundo(P, b); },
  /** Lo que se les manda a las dormidas vale: lo hacen cuando vuelve la luz. */
  contesta(P, b, o) { return enApagon(P, b) && o.ids?.some((i) => dormida(P, i)) ? { o, luego: 'duermen' } : ''; },
  /** A la plantada que mandan a otro lado, o a pegarle a algo que no tiene a tiro, se levanta y va. */
  hecho(P, b, o, va) {
    if (!va || !['mover', 'avanzar', 'atacar', 'dispersar'].includes(va.q)) return; const e = va.blanco;
    for (const i of va.ids) if (P.tipo[i] === VIG && P.marca[i] & FIRME && !(va.q === 'atacar' && aTiro(P, i, e))) pone(P, b, i, false);
  },
  /** El Nido o el Cañón que iría adonde ya hay una Vigía plantada no entra: la cuenta es una sola. */
  donde(P, b, k, x, z, fino) { const no = COMUN.donde(P, b, k, x, z, fino); if (no || !fino || !EDI[k].def) return no; const d = cuentaDe(P, b, x, z); return usados(P, b, d) < caben(d) ? '' : 'tope'; },
  hace: {
    /** 5. La Vigía. `k`: 1, plantarse; 0, levantarse; sin nada, lo que toque: si alguna camina, se plantan las que caminan. Se plantan las que entran, de la primera a la última. */
    planta: { lleva: 'iK', haz(P, b, o, deveras) {
      const V = o.ids.filter((i) => P.tipo[i] === VIG); if (!V.length) return 'quienes'; const van = V.filter((i) => !(P.marca[i] & FIRME)), si = o.k === undefined ? van.length > 0 : o.k > 0; if (!si) { const L = V.filter((i) => P.marca[i] & FIRME); if (!L.length) return 'yacamina'; if (deveras) for (const i of L) { pone(P, b, i, false); P._tropa(b, { q: 'parar', ids: [i] }); } return ''; }
      if (!van.length) return 'yaplanta'; let n = 0; for (const i of van) { const d = lugarDe(P, b, P.x[i], P.z[i]); if (d === undefined) continue; n++; if (!deveras) break; pone(P, b, i, true, d); } return n ? '' : 'lleno';
    } },
    /** 3 y 4. Con `k`, prende la red, y ya no se corta. Sin `k` es la W apenas tocada: no hace nada, y dice cómo es. */
    carga: { lleva: 'K', tregua: 1, haz(P, b, o, deveras) {
      const X = P.propio[b], en = (h, no) => { P.noEn = Math.max(0, h - P.t); return no; }; if (enCarga(P, b)) return en(X.carga, 'carga'); if (enApagon(P, b)) return en(X.apagon, 'apagon'); if (P.t < X.vuelve) return en(X.vuelve, 'espera');
      if (!tropa(P, b).length) return 'sintropa'; if (o.k !== 1) return 'aprieta'; if (deveras) { const { x, z } = pelea(P, b); X.carga = Math.floor(P.t + 1e-6) + HOJA.carga; X.apagon = 0; X.vuelve = X.carga + HOJA.apagon + HOJA.vuelve; X.veces = (X.veces ?? 0) + 1; P.di(2, 'carga', b, x, z, { n: HOJA.carga }); } return '';
    } },
  },
  suyas: { vig: { de: 'fabrica', et: 2 } },
  ia: { ...SOLAS.ASC.ia, gesto, maneja, unica: { k: 'vig', cuantas: (E) => primeroArt(E, [0, 1, 2, 2], 1), desde: 0, parte: 0.2 } },
  /** Al rojo vale más, y dormida no asusta a nadie. La Vigía que camina, casi nada: no tira. */
  pesa(P, b, i) { const v = COMUN.pesa(P, b, i) * (i >= 0 && P.tipo[i] === VIG && !(P.marca[i] & FIRME) ? SUELTA : 1); return enCarga(P, b) ? v * HOJA.golpe : i >= 0 && dormida(P, i) ? 0 : v; },
  /** Contra ella: al rojo no se le entra, y el que está peleando recula y vuelve; cuando se le corta la luz, sí. A la Vigía plantada, como a un Nido: no se le pasa por abajo, y si está sola se la rompe entre todos. */
  trato(P, b) {
    const V = deTipo(P, b, VIG).filter((i) => P.marca[i] & FIRME && !dormida(P, i) && P.visto[i] > 0), estorba = V.length ? { estorba: V.map((i) => ({ x: P.x[i], z: P.z[i], r: F.ran[VIG], cuesta: IA.rodea, id: i })) } : {}; if (!enCarga(P, b)) return estorba; const p = { ...pelea(P, b), r: HOJA.cerca }, hasta = P.propio[b].carga; return { ...estorba, esperaHasta: hasta, noEntrar: [p], recula: { ...p, hasta } };
  },
});
