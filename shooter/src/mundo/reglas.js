import { MAPA } from './mapa.js';
import { UNIDADES, OBRAS, PLAZAS, vacio, copia, tropa, cuantas, bajas, chance, fuerza, resolver, enPalabras } from '../battle/ejercito.js';
import { CLIMA, cieloPara } from '../battle/cielos.js';
import { FORTALEZAS } from '../facciones/fortalezas.js';
import { TIERRAS } from '../facciones/caudillos.js';
import { EDIFICIOS, ENCLAVES, DISTANCIA, GRATIS, HOLGADO, PROYECTOS, RAMAS, REGION, REGIONES, SOSTEN, TIEMPOS, deRama } from './datos.js';
import { SUCESOS } from './sucesos.js';
import { GENERALES } from '../facciones/generales.js';
import { cierreG, empiezaG, enG, ficha, iaG, sale, turnoG } from './generales.js';
import { ATACA, BASES, alcance, amarra, baseDe, borra, cabeE, cabeG, costoBase, crea, descansa, ejEn, ejercitos, empiezaE, enGuar, formar, hayEn, marchar, migraE, nivelBase, nivelInicial, pasar, pasosDe, pone, quita1, repliega, subirBase, suma1, todo, topeEj, trabaAtaque, trabaBase, trabaFormar, trabaSalir } from './ejercitos.js';
export { ATACA, BASES, FORMA, PASOS, alcance, baseDe, cabeE, cabeG, costoBase, disolver, ejEn, ejercitos, enGuar, formar, hayEn, marchar, nivelBase, nombreEj, pasar, puedeDisolver, puedePasar, subirBase, todo, topeEj, trabaBase, trabaFormar, trabaAtaque, trabaMarcha, trabaSalir } from './ejercitos.js';
export { EDIFICIOS, ENCLAVES, DISTANCIA, GRATIS, HOLGADO, PROYECTOS, RAMAS, REGION, REGIONES, SOSTEN, SUCESOS, TIEMPOS, deRama };

/**
 * GUERRA MUNDIAL — solo las reglas. El estado es un objeto simple que se guarda como texto; acá no hay pantalla ni batalla.
 *   64 territorios, diez facciones y las anarquías. Cada territorio tiene su base y su guarnición, que no sale; los ejércitos van por el mapa y son los que atacan (ver ejercitos.js).
 *   Un turno: cobrás, reclutás y construís (cuesta recursos), y marchás, atacás o pactás (cuesta órdenes). Después juegan los rivales de a uno;
 *   si uno te ataca, el turno se frena (G.asalto) hasta que esa batalla se pelee o se delegue.
 *   Las anarquías no juegan: tienen una guarnición que se repone de a poco, y nunca salen de su territorio.
 */
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const DATO = Object.fromEntries(MAPA.map((m) => [m.id, m])), IDS = MAPA.map((m) => m.id);
export const BATALLA = { costa: 'estrecho', nieve: 'paso', ciudad: 'punta', desierto: 'desierto', selva: 'selva', estepa: 'estepa', puerto: 'puerto' };
const URBANO = new Set(['ciudad', 'puerto']);
export const ORDENES = 4, TURNOS = 25, DOMINIO = 16, CAPITALES = 4, PACTO = 6, ANA = 'ANA', DEPOSITO = 40;
/** Desde cuántos territorios el mundo se junta contra uno, cuánto tarda en rendir entero lo conquistado, y lo que se trae por comercio. */
export const COALICION = 12, OCUPA = 3, COMERCIO = 2;
/** Lo que cuesta cada cosa: industria, gente y combustible. */
export const PRECIO = { inf: [1, 3, 0], mot: [3, 2, 0], tan: [5, 1, 1], art: [4, 1, 0], avi: [5, 1, 2], flo: [6, 1, 1], uni: [7, 2, 2], bun: [4, 0, 0], aa: [3, 0, 0] };
export const RECURSO = ['industria', 'gente', 'combustible'];

/** Carácter de cada facción cuando la juega la computadora, su don en el mapa y su objetivo en la guerra corta. */
export const F = {
  EFE: { mas: 6, aud: 0.62, leal: 0.7, gusta: { inf: 3, tan: 3, art: 1, mot: 1, avi: 0.6 }, don: ['Vivero', 'Cada turno le crece gratis una unidad de infantería en el territorio más flojo, mientras haya gente para sostenerla.'], obj: ['La selva vuelve a crecer', ['ama', 'nor', 'spa', 'alt'], 3] },
  NAS: { mas: 2, aud: 0.68, leal: 0.9, gusta: { inf: 4, art: 2, avi: 2.4, tan: 1.4, mot: 1 }, don: ['Señor de la montaña y del cielo', 'En la nieve defiende como si tuviera un búnker más. Su aviación pega más que ninguna y le cuesta 1 de industria y 1 de combustible menos.'], obj: ['Los cuatro suyus', ['ama', 'mex', 'stg', 'gua'], 3, 2] },
  FCU: { mas: 7, aud: 0.62, leal: 0.3, gusta: { mot: 2, tan: 2.4, avi: 1.4, inf: 2.4, art: 1 }, don: ['Contratistas', 'Sus ejércitos marchan y atacan el mismo turno que suman reclutas.'], obj: ['Adquisición hostil', ['lln', 'son', 'yuk', 'ant'], 3, 3] },
  HSN: { mas: 0, aud: 0.62, leal: 0.5, gusta: { inf: 3, flo: 1.6, avi: 1.4, mot: 1, tan: 1.4 }, don: ['Red de Nodos', 'Cruza el mar sin necesitar flota.'], obj: ['Todos los estrechos', ['gan', 'dec', 'can', 'kyu'], 1, 2] },
  APF: { mas: -5, aud: 0.68, leal: 0.95, gusta: { inf: 4, mot: 2, tan: 1.4, art: 1.4, avi: 0.5 }, don: ['Integración', 'Puede sumar una anarquía vecina sin pelear, pagando con gente. Una cada cinco turnos, y cada vez más cara.'], obj: ['Un solo continente', ['sah', 'ara', 'mes', 'ind'], 6, 3] },
  NRE: { mas: 5, aud: 0.58, leal: 0.6, gusta: { inf: 3.4, tan: 2, art: 1.6, mot: 1, avi: 1 }, don: ['Legiones', 'El ejército que gana atacando suma una unidad de infantería.'], obj: ['Mare Nostrum', ['mgb', 'nil', 'mes', 'kie'], 2, 2] },
  ZAL: { mas: -3, aud: 0.62, leal: 0.8, gusta: { inf: 3.6, flo: 1.4, art: 1.6, tan: 1.4, avi: 1 }, don: ['La Rotura', 'El que lo ataca pierde un vehículo antes de empezar.'], obj: ['Donde no se pone el sol', ['gal', 'his', 'esc', 'gro'], 3, 2] },
  ASC: { mas: 5, aud: 0.6, leal: 0.6, gusta: { tan: 3, mot: 1.6, inf: 2.4, art: 1.4, avi: 1 }, don: ['Línea de montaje', 'Motorizadas y blindados le cuestan 1 de industria menos.'], obj: ['El Plan', ['kie', 'mos', 'gal', 'dac'], 4] },
  SHD: { mas: 4, aud: 0.66, leal: 0.7, gusta: { inf: 3.4, art: 2.4, tan: 1.8, mot: 1, avi: 0.8 }, don: ['Tres Caudales', 'Si le sobra de los tres recursos cuando cobra, recibe 2 más de industria y de gente, y 1 más de combustible.'], obj: ['Todo bajo el cielo', ['ich', 'gan', 'ind', 'per'], 3, 3] },
  ZJP: { mas: 1, aud: 0.58, leal: 0.45, gusta: { tan: 2, flo: 1.6, inf: 2.6, avi: 1.4, art: 1 }, don: ['Giri', 'Las Casas le adelantan 3 de industria por turno. Si pierde un territorio, le cobran 6.'], obj: ['La marea de los astilleros', ['cor', 'fil', 'sib', 'can'], 4, 2] },
};
export const FACS = Object.keys(F);
/** Cuántos ataques como mucho te caen en un mismo turno. */
const GOLPES = { recluta: 1, veterano: 1, elite: 2 };
const NIVEL = { recluta: 0.8, veterano: 1, elite: 1.2 };

/* ------------------------------------------------------------- consultas */

export const suyos = (G, t) => IDS.filter((k) => G.T[k].d === t);
/** Órdenes por turno: cuatro, y una más cada seis territorios desde el séptimo. */
export const ordenesDe = (G, t) => ORDENES + Math.max(0, Math.floor((suyos(G, t).length - 1) / 6)) + (tiene(G, t, 'mayo') ? 1 : 0) + (conEnclave(G, t, 'canal') ? 1 : 0);
export const tiene = (G, t, p) => !!G.F[t]?.proy?.[p];
const DONDE = Object.fromEntries(Object.entries(ENCLAVES).map(([k, e]) => [e.id, k]));
export const conEnclave = (G, t, id) => G.T[DONDE[id]].d === t;
/** Si esa tropa puede salir por mar desde ese territorio. */
export const cruza = (G, a, E, t) => t === 'HSN' || E.flo > 0 || !!G.T[a].ast || conEnclave(G, t, 'dique');
export const vivas = (G) => FACS.filter((t) => IDS.some((k) => G.T[k].d === t));
/** El mapa donde se pelea por un territorio. Una capital que sigue en manos de su dueña es su ciudad, con sus reglas. */
export const mapaDe = (k, G) => { const T = G?.T[k] ?? {}; return T.cap && T.cap === T.d ? 'cap_' + T.cap : BATALLA[DATO[k].t]; };
/** Vecinos: [id, por mar]. */
export const vecinos = (k) => VEC[k];
const VEC = Object.fromEntries(MAPA.map((m) => [m.id, [...m.v.map((x) => [x, false]), ...m.m.map((x) => [x, true])]]));
export const pacto = (G, a, b) => G.pactos[a < b ? a + b : b + a] ?? 0;
const ponePacto = (G, a, b, n) => { const k = a < b ? a + b : b + a; if (n) G.pactos[k] = n; else delete G.pactos[k]; };
export const enemigo = (G, a, b) => a !== b && !pacto(G, a, b);
/** Lo que un territorio puede mover este turno: lo que no llegó recién. */
/** Quién pelea por un territorio: su dueño o, en una tierra libre, el pueblo que vive ahí. */
export const gente = (G, k) => (G.T[k].d === ANA ? TIERRAS[k].p : G.T[k].d);
export const defiende = (B) => (B.contra === ANA ? TIERRAS[B.a].p : B.contra);
/** El caudillo de una tierra libre, si nadie lo derrotó todavía. */
export const caudillo = (G, k) => (G.T[k].d === ANA ? { ...TIERRAS[k], vivo: !G.T[k].cayo } : null);
/** Lo que deja en la mano un caudillo derrotado cuando además le toman la tierra. */
export const BOTIN = 2;
export const costo = (G, t, u) => {
  const c = [...(EDIFICIOS[u]?.c ?? PRECIO[u])], v = u === 'tan' || u === 'mot'; if (t === 'ASC' && v) c[0]--; if (t === 'NAS' && u === 'avi') { c[0]--; c[2]--; } if (v && conEnclave(G, t, 'salar')) c[0]--;
  if (u === 'avi' && conEnclave(G, t, 'raras')) { c[0] -= 2; c[2]--; } if (u in OBRAS && tiene(G, t, 'fort')) c[0] = Math.ceil(c[0] / 2); return c;
};
export const alcanza = (G, t, c) => c.every((x, i) => x <= 0 || G.F[t].r[i] >= x);
export const paga = (G, t, c, s = 1) => c.forEach((x, i) => { G.F[t].r[i] -= s * x; });
/** Cuántas unidades se pueden reclutar por turno en un territorio. */
export const cupo = (G, k) => { const T = G.T[k], i = DATO[k].i + (T.fab ? 2 : 0); return (i >= 5 ? 4 : i >= 3 ? 3 : i >= 1 ? 2 : 1) + (T.cua ? 1 : 0); };
/** Lugares para edificios: uno, dos con algo de industria, tres en las ciudades grandes. */
export const lugares = (k) => 1 + (DATO[k].i >= 2 ? 1 : 0) + (DATO[k].i >= 4 ? 1 : 0);
export const edificados = (G, k) => Object.keys(EDIFICIOS).filter((u) => G.T[k].d !== ANA && G.T[k][u]);

/* -------------------------------------------------------------- cuentas */

/** Marca los territorios de `t` que quedaron cortados de su capital (o de lo mejor que tenga, si la perdió). El mar propio también une. */
function _une(G, t) {
  const S = suyos(G, t); if (!S.length) return; if (t === 'HSN') { for (const k of S) delete G.T[k].ais; return; }
  const v = S.find((k) => G.T[k].cap === t) ?? [...S].sort((a, b) => valor(b) - valor(a))[0], ya = new Set([v]), Q = [v]; while (Q.length) for (const [x] of VEC[Q.pop()]) if (G.T[x].d === t && !ya.has(x)) { ya.add(x); Q.push(x); }
  for (const k of S) if (ya.has(k)) delete G.T[k].ais; else G.T[k].ais = 1;
}
/** Lo que rinde un territorio este turno: { r, por: qué lo frena o lo empuja }. */
export function rinde(G, k) {
  const D = DATO[k], T = G.T[k], r = [D.i, D.g, D.c], por = [], mas = (d) => d?.forEach((x, i) => { r[i] += x; });
  if (T.d !== ANA) { for (const u of edificados(G, k)) mas(EDIFICIOS[u].da); if (T.fab && tiene(G, T.d, 'auto')) r[0]++; mas(ENCLAVES[k]?.da); if (T.cap && T.cap !== T.d) mas([3, 2, 1]); }
  let x = 1; if (T.oc > 0) { x *= 0.5; por.push('oc'); } if (T.ais) { x *= 0.5; por.push('ais'); } const t = tiempoDe(G, k); if (t) { x *= TIEMPOS[t.q].x; por.push(t.q); } return { r: r.map((q) => q * x), por };
}
export const tiempoDe = (G, k) => { const t = G.tiempo; return t && t.r === REGION[k] ? t : null; };
/** Quién tiene una región entera, o null. */
export const dueño = (G, r) => { const L = REGIONES[r].L, t = G.T[L[0]].d; return t !== ANA && L.every((k) => G.T[k].d === t) ? t : null; };
/** De qué tiene más una facción: lo que manda cuando comercia. */
const sobra = (G, t) => { const r = [0, 0, 0]; for (const k of suyos(G, t)) { const D = DATO[k]; r[0] += D.i; r[1] += D.g; r[2] += D.c * 1.5; } return r.indexOf(Math.max(...r)); };
export const socios = (G, t) => FACS.filter((x) => x !== t && pacto(G, t, x) && suyos(G, x).length);
/** Lo que cuesta mantener la tropa por turno: { r, n, ej, guar, gratis, lejos }. La guarnición vive en su casa: cuesta la mitad. */
export function sosten(G, t = G.yo) {
  const r = [0, 0, 0]; let n = 0, g = 0; const va = (E, x) => { for (const u in SOSTEN) for (let i = 0; i < 3; i++) r[i] += x * E[u] * SOSTEN[u][i]; };
  for (const k of suyos(G, t)) { const E = G.T[k].E; g += cuantas(E); va(E, 0.5); } for (const id of ejercitos(G, t)) { n += cuantas(G.A[id].E); va(G.A[id].E, 1); }
  const lejos = 1 + DISTANCIA * Math.max(0, suyos(G, t).length - HOLGADO), gratis = GRATIS + (F[t].mas ?? 0) + (conEnclave(G, t, 'granero') ? 6 : 0), q = n + g / 2, x = (q ? Math.max(0, q - gratis) / q : 0) * (tiene(G, t, 'guer') ? 0.75 : 1) * lejos; return { r: r.map((v) => Math.round(v * x)), n: n + g, ej: n, guar: g, gratis, lejos };
}
/** Las cuentas del turno: { L: [[clave, renglón, [i, g, c]]], bruta, sosten, neta }. */
export function cuentas(G, t = G.yo) {
  const L = [], add = (k, r, x) => { if (r.some((v) => v)) L.push([k, x, r]); }, tie = [0, 0, 0]; let pierde = 0; for (const k of suyos(G, t)) { const q = rinde(G, k); q.r.forEach((x, i) => { tie[i] += x; }); if (q.por.some((p) => p === 'oc' || p === 'ais')) pierde++; }
  add('tierras', tie.map(Math.floor), pierde); add('gobierno', [2, 2, 1]); for (const r in REGIONES) if (dueño(G, r) === t) add('region', REGIONES[r].da, r);
  for (const b of socios(G, t)) { const r = [0, 0, 0]; r[sobra(G, b)] = COMERCIO; add('socio', r, b); }
  if (t === 'ZJP') add('don', [3, 0, 0]); if (tiene(G, t, 'auto')) add('auto', [2, 0, 0]); if (tiene(G, t, 'cose')) add('cose', [0, 3, 0]); if (t === 'SHD' && G.F[t].r.every((x) => x > 0)) add('don', [2, 2, 1]);
  const bruta = L.reduce((r, x) => r.map((v, i) => v + x[2][i]), [0, 0, 0]); if (t !== G.yo) bruta.forEach((x, i) => { bruta[i] = Math.round(x * NIVEL[G.skill]); });
  const S = sosten(G, t), d = G.F[t].deuda?.x ?? 0; return { L, bruta, sosten: S, deuda: d, neta: bruta.map((x, i) => x - S.r[i] - (i ? 0 : d)) };
}
export const renta = (G, t) => cuentas(G, t).neta;
export const tropas = (G, t = G.yo) => sosten(G, t);
/** La facción contra la que se junta el mundo, si alguna se escapó. */
export function coalicion(G) { const T = tabla(G); return T[0][1] >= COALICION && T[0][1] >= T[1][1] + 2 ? T[0][0] : null; }
/** Puntos para el final por tiempo: un territorio vale uno, una capital ajena tres y una región dos. */
export const puntos = (G, t) => suyos(G, t).reduce((s, k) => s + 1 + (G.T[k].cap && G.T[k].cap !== t ? 3 : 0), 0) + 2 * Object.keys(REGIONES).filter((r) => dueño(G, r) === t).length;

/* ------------------------------------------------ mercado y proyectos */

export const CAMBIOS = 3;
export const tasa = (G, t = G.yo) => (conEnclave(G, t, 'oro') ? 2 : 3);
export const puedeCambiar = (G, i, j, t = G.yo) => { const X = G.F[t]; return i !== j && X.r[i] >= tasa(G, t) && X.r[j] < DEPOSITO && (X.camb?.t === G.turno ? X.camb.n : 0) < CAMBIOS; };
export function cambiar(G, i, j, t = G.yo) { if (!puedeCambiar(G, i, j, t)) return false; const X = G.F[t]; X.r[i] -= tasa(G, t); X.r[j]++; if (X.camb?.t === G.turno) X.camb.n++; else X.camb = { t: G.turno, n: 1 }; return true; }
export const costoProyecto = (G, p, t = G.yo) => PROYECTOS[p].c.map((x) => (conEnclave(G, t, 'chips') ? Math.ceil(x * 0.75) : x));
/** Por qué no se puede empezar un proyecto; null si se puede. */
export function trabaProyecto(G, p, t = G.yo) {
  const X = G.F[t], L = deRama(PROYECTOS[p].r), a = L[L.indexOf(p) - 1]; if (X.proy?.[p]) return 'Listo'; if (a && !X.proy?.[a]) return `Antes: ${PROYECTOS[a].n}`; if (X.inv === G.turno) return 'Uno por turno'; return alcanza(G, t, costoProyecto(G, p, t)) ? null : 'No alcanzan los recursos';
}
export function proyecto(G, p, t = G.yo) { if (trabaProyecto(G, p, t)) return false; paga(G, t, costoProyecto(G, p, t)); (G.F[t].proy ??= {})[p] = G.turno; G.F[t].inv = G.turno; if (t === G.yo && p === 'mayo') G.ordenes++; return true; }

const objetivo = (G, t) => G.F[t].obj;
/** Cómo va el objetivo de una facción: { nombre, L: [[id, lo tiene]], van, pide (cuántos de esos), n, total (territorios), hecho }. En la guerra larga, solo cuenta el dominio. */
export function meta(G, t = G.yo) {
  const n = suyos(G, t).length; if (!G.max) return { nombre: 'Dominar el mundo', L: [], van: 0, pide: 0, n, total: DOMINIO, caps: capitales(G, t), hecho: domina(G, t) };
  const O = objetivo(G, t), L = O.map((k) => [k, G.T[k].d === t]); const van = L.filter((x) => x[1]).length; return { nombre: F[t].obj[0], L, van, pide: G.F[t].pide, n, total: G.F[t].total, hecho: n >= G.F[t].total && van >= G.F[t].pide };
}
/** Capitales que tiene una facción, la suya incluida. Dominar es tener tantos territorios, o cuatro capitales. */
export const capitales = (G, t) => suyos(G, t).filter((k) => G.T[k].cap).length;
export const domina = (G, t) => suyos(G, t).length >= DOMINIO || capitales(G, t) >= CAPITALES;
export const valor = (k) => { const D = DATO[k]; return D.i * 1.6 + D.g + D.c * 1.1 + (URBANO.has(D.t) ? 0.5 : 0); };
/** Cuánto pesa la aviación del Reino en una batalla delegada: sus pilotos son los mejores. */
const ALAS = (t) => (t === 'NAS' ? { alas: 1.6 } : {});
export const guardia = (G, k) => { const T = G.T[k], E = todo(G, k); E.base = nivelBase(G, k); if (T.d === 'NAS' && DATO[k].t === 'nieve') E.bun++; if (fortaleza(G, k)?.pie) E.bun++; if (T.cap === T.d && tiene(G, T.d, 'fort')) E.bun++; const x = Math.max(0, E.bun - OBRAS.bun.max); E.bun -= x; const ref = 20 * x + (tiene(G, T.d, 'elit') ? ELITE : 0); if (ref) E.ref = ref; Object.assign(E, ALAS(T.d)); if (enG(G, k)) E.gen = ficha(G, enG(G, k)); return E; };
const ELITE = 40;
/** La fortaleza de una capital que sigue en manos de su dueña: { t, n, pie, falta: turnos para que vuelva a andar }. */
export const fortaleza = (G, k) => { const T = G.T[k]; if (!T.cap || T.cap !== T.d) return null; const r = G.F[T.d].ruina ?? 0; return { t: T.d, n: FORTALEZAS[T.d].n, pie: r <= 0, falta: r }; };

/* ---------------------------------------------------------------- empezar */

const guarnicion = (D, capital) => copia({ inf: capital ? 3 : D.g > 1 ? 2 : 1, art: capital || D.i >= 3 || D.c >= 3 ? 1 : 0, mot: !capital && D.i ? 1 : 0, bun: capital ? 1 : 0 });
const anarquia = (D) => copia({ inf: 2 + Math.min(3, D.g), mot: 1, art: D.i ? 1 : 0, tan: D.i > 1 ? 1 : 0, bun: 1 + (URBANO.has(D.t) ? 1 : 0) });

/** Una guerra guardada antes de las unidades únicas: le faltan casilleros. */
export function repara(G) { for (const B of [G?.asalto, G?.mia]) if (B) { B.E = copia(B.E); B.D = copia(B.D); } if (G?.T) for (const k in G.T) { G.T[k].E = copia(G.T[k].E); } if (G?.F) for (const t of FACS) { G.F[t].proy ??= {}; if (G.T) _une(G, t); } if (G?.T && !G.gen) empiezaG(G); if (G?.T && !G.A) migraE(G); if (G?.A) for (const id in G.A) G.A[id].E = copia(G.A[id].E); return G; }

export function nueva(yo, { skill = 'veterano', size = 12, larga = false, plazas = PLAZAS } = {}, rnd = Math.random) {
  const G = { v: 1, yo, skill, size, plazas, max: larga ? 0 : TURNOS, turno: 1, fase: 'ordenes', T: {}, F: {}, pactos: {}, asalto: null, cola: [], parte: [], fin: null, ordenes: ORDENES, tot: { batallas: 0, ganadas: 0, peleadas: 0, tomados: 0, perdidos: 0 } };
  const cap = new Set(); for (const D of MAPA) {
    const c = D.de && !cap.has(D.de); if (c) cap.add(D.de);
    G.T[D.id] = { d: D.de ?? ANA, E: D.de ? guarnicion(D, c) : anarquia(D), f: nivelInicial(D, c, URBANO.has(D.t)), ...(c ? { cap: D.de } : {}) };
  }
  for (const t of FACS) G.F[t] = { r: [6, 6, 3], enojo: {}, integra: 0, obj: F[t].obj[1], total: suyos(G, t).length + (F[t].obj[2] ?? 3), pide: F[t].obj[3] ?? 3, traidor: 0, proy: {} };
  // las islas arrancan con una flota: sin ella no salen
  for (const [t, k] of [['ZAL', 'lon'], ['ZJP', 'tok']]) if (G.T[k].d === t) G.T[k].E.flo = 1;
  // alguna guerra ya está evitada
  for (let i = 0; i < 4; i++) { const a = FACS[(rnd() * 10) | 0], b = FACS[(rnd() * 10) | 0]; if (a !== b && a !== yo && b !== yo) ponePacto(G, a, b, 3 + ((rnd() * 5) | 0)); }
  G.ordenes = ordenesDe(G, yo); for (const t of FACS) _une(G, t); empiezaG(G, rnd); empiezaE(G); _cobra(G, yo); return G;
}

/* ---------------------------------------------------------------- órdenes */

/** Por qué no se puede levantar un edificio, sin mirar los recursos; null si se puede. */
export function trabaObra(G, k, u) { const T = G.T[k], O = EDIFICIOS[u]; if (T[u]) return 'Listo'; if (O.si && !O.si(DATO[k])) return O.no; if (T.oc > 0) return 'Hay que esperar a que se calme la ocupación'; if (T.ob === G.turno) return 'Uno por turno en cada territorio'; return edificados(G, k).length >= lugares(k) ? 'No queda lugar' : null; }
/** Tirar un edificio abajo para hacer lugar: devuelve un tercio de la industria. */
export function demoler(G, k, u, t = G.yo) { const T = G.T[k]; if (T.d !== t || !T[u]) return false; delete T[u]; G.F[t].r[0] += Math.floor(EDIFICIOS[u].c[0] / 3); return true; }
/** `aE`: la unidad va al ejército que está ahí; si no, a la guarnición. */
export function puedeReclutar(G, k, u, t = G.yo, aE = false) {
  const T = G.T[k]; if (T.d !== t || !alcanza(G, t, costo(G, t, u))) return false;
  if (u in EDIFICIOS) return !trabaObra(G, k, u);
  if (u in OBRAS) return T.E[u] < Math.min(OBRAS[u].max, baseDe(G, k)[u]) && !(T.o?.[u] >= 1);
  const A = aE ? ejEn(G, k) : null; if (aE && !A) return false;
  return (!T.ais || u === 'inf') && (T.n ?? 0) < cupo(G, k) && (aE ? cabeE(A, u) : cabeG(G, k, u)) && (u !== 'flo' || !!DATO[k].costa) && (u !== 'uni' || !conUnica(G, t));
}
/** Dónde tiene una facción su unidad única, si la tiene. */
export const conUnica = (G, t = G.yo) => suyos(G, t).find((k) => todo(G, k).uni > 0) ?? null;
export function reclutar(G, k, u, t = G.yo, aE = false) {
  if (!puedeReclutar(G, k, u, t, aE)) return false; const T = G.T[k]; paga(G, t, costo(G, t, u));
  if (u in EDIFICIOS) { T[u] = 1; T.ob = G.turno; } else if (u in OBRAS) { T.E[u]++; (T.o ??= {})[u] = 1; }
  else { const X = aE ? ejEn(G, k) : T; X.E[u]++; T.n = (T.n ?? 0) + 1; (X.r ??= {})[u] = (X.r[u] ?? 0) + 1; if (aE && t !== 'FCU' && !T.cua && !tiene(G, t, 'punt')) (X.nu ??= {})[u] = (X.nu[u] ?? 0) + 1; }
  return true;
}
/** Se puede devolver lo reclutado este turno si sigue ahí sin haberse movido. */
export function puedeDevolver(G, k, u, t = G.yo, aE = false) { const T = G.T[k]; if (T.d !== t) return false; if (u in OBRAS) return !!T.o?.[u]; const X = aE ? ejEn(G, k) : T; return !!X && u in UNIDADES && (X.r?.[u] ?? 0) > 0 && X.E[u] > 0 && (T.n ?? 0) > 0; }
export function devolver(G, k, u, t = G.yo, aE = false) {
  if (!puedeDevolver(G, k, u, t, aE)) return false; const T = G.T[k]; paga(G, t, costo(G, t, u), -1); if (u in OBRAS) { T.E[u]--; delete T.o[u]; return true; }
  const X = aE ? ejEn(G, k) : T; X.E[u]--; X.r[u]--; T.n--; if (X.nu?.[u]) X.nu[u]--; return true;
}

/** Por qué un ejército no puede atacar `b` con lo que elige de su tropa (E); null si puede. Lo que no elige queda en reserva: no pelea, y entra con el resto si gana. */
export function traba(G, id, b, E) {
  const A = G.A[id], t = A.t, a = A.k, no = trabaAtaque(G, id); if (no) return no; const v = VEC[a].find((x) => x[0] === b); if (!v) return 'No es vecino'; const n = cuantas(E); if (!n) return 'Elegí con qué atacar'; for (const u in UNIDADES) if ((E[u] ?? 0) > A.E[u]) return 'No tiene esa tropa';
  if (v[1] && !cruza(G, a, A.E, t)) return 'Para cruzar el mar hace falta una flota o un astillero'; if (E.flo && !DATO[b].costa) return 'La flota no puede entrar tierra adentro';
  if (pacto(G, t, G.T[b].d)) return 'Hay un pacto'; if (nafta(E, G, t, sale(G, a, t)) > G.F[t].r[2]) return 'Falta combustible'; if (E.flo && n === E.flo) return 'La flota sola no toma un territorio'; return null;
}
/** Atacar gasta combustible: uno por cada motorizada y blindado, dos por la aviación y la unidad única. Un general de logística lo baja. */
export const nafta = (E, G, t, g = null) => { if (G && (tiene(G, t, 'punt') || (g && G.gen[g].ras.includes('logistica')))) return 0; const n = (E.mot ?? 0) + (E.tan ?? 0) + 2 * (E.avi ?? 0) + 2 * (E.uni ?? 0); return g && GENERALES[g].es === 'log' ? Math.ceil(n / 2) : n; };

/** Sale un ataque: descuenta la tropa y la nafta y devuelve la batalla { por, contra, de, a, ej, E, D, mapa }, todavía sin pelear. */
export function atacar(G, id, b, E, t = G.yo) {
  const X = G.A[id]; if (!X || X.t !== t || G.T[b].d === t || traba(G, id, b, E)) return null; if (t === G.yo) { if (G.ordenes < 1) return null; G.ordenes--; }
  const a = X.k, A = tropa(E), contra = G.T[b].d, g = sale(G, a, t); G.F[t].r[2] -= nafta(A, G, t, g); for (const u in UNIDADES) X.E[u] -= A[u]; X.p = 0; delete X.r;
  const B = { por: t, contra, de: a, a: b, ej: id, E: { ...vacio(), ...A, ...(tiene(G, t, 'elit') ? { ref: ELITE } : {}), ...ALAS(t), ...(g ? { gen: ficha(G, g) } : {}) }, D: guardia(G, b), mapa: mapaDe(b, G) };
  if (contra === 'ZAL') { const u = ['tan', 'mot', 'avi'].find((q) => B.E[q]); if (u && cuantas(B.E) > 1) { B.E[u]--; B.roto = u; } }
  if (contra !== ANA) G.F[contra].enojo[t] = (G.F[contra].enojo[t] ?? 0) + 1; return B;
}
export const pronostico = (B) => B.golpe ? golpeChance(B.D) : chance(B.E, B.D, B.mapa, 'B');
/** Lo que daría un ataque, sin hacerlo. `de`: desde dónde saldría, si primero marcha. */
export const tantea = (G, id, b, E = G.A[id].E) => { const t = G.A[id].t, g = sale(G, G.A[id].k, t), e = { ...vacio(), ...tropa(E), ...(tiene(G, t, 'elit') ? { ref: ELITE } : {}), ...ALAS(t), ...(g ? { gen: ficha(G, g) } : {}) }; if (G.T[b].d === 'ZAL') { const u = ['tan', 'mot', 'avi'].find((q) => e[q]); if (u && cuantas(e) > 1) e[u]--; } return chance(e, guardia(G, b), mapaDe(b, G), 'B'); };

/* ------------------------------------------------ golpe a la fortaleza */

/** Dos de infantería se meten en la fortaleza de una capital vecina para volarla. Si sale, cae la mitad de la guarnición y no hay fortaleza por unos turnos. */
export const GOLPE = { inf: 2, cuesta: [3, 2, 0], ruina: 6 };
/** Desde qué territorio saldría el golpe, o null. */
export const golpeDe = (G, k, t = G.yo) => VEC[k].filter(([x, mar]) => G.T[x].d === t && todo(G, x).inf >= GOLPE.inf && (!mar || cruza(G, x, todo(G, x), t))).map((x) => x[0]).sort((a, b) => todo(G, b).inf - todo(G, a).inf)[0] ?? null;
/** Por qué no se puede dar el golpe; null si se puede. */
export function golpeTraba(G, k, t = G.yo) {
  const Q = fortaleza(G, k); if (!Q || Q.t === t) return 'No hay fortaleza'; if (!Q.pie) return `En ruinas por ${Q.falta} ${Q.falta === 1 ? 'turno' : 'turnos'} más`;
  if (pacto(G, t, Q.t)) return 'Hay un pacto'; if (G.F[t].golpe === G.turno) return 'Ya diste un golpe este turno'; if (!golpeDe(G, k, t)) return `Hacen falta ${GOLPE.inf} de infantería en un territorio vecino`;
  if (!alcanza(G, t, GOLPE.cuesta)) return 'No alcanzan los recursos'; if (t === G.yo && G.ordenes < 1) return 'No quedan órdenes'; return null;
}
export function golpear(G, k, t = G.yo) {
  if (golpeTraba(G, k, t)) return null; const de = golpeDe(G, k, t), contra = G.T[k].d; if (t === G.yo) G.ordenes--; paga(G, t, GOLPE.cuesta); for (let i = 0; i < GOLPE.inf; i++) quita1(G, de, 'inf'); G.F[t].golpe = G.turno;
  G.F[contra].enojo[t] = (G.F[contra].enojo[t] ?? 0) + 1; return { golpe: true, por: t, contra, de, a: k, E: copia({ inf: GOLPE.inf }), D: { ...G.T[k].E }, mapa: 'fortaleza' };
}
/** Cuánto le cuesta al que entra: con más infantería en la guarnición hay más gente en los pasillos. */
export const golpeChance = (D) => lim(0.6 - 0.045 * D.inf, 0.3, 0.55);
function cierraGolpe(G, B, R) {
  const { por, contra, de, a } = B, T = G.T[a], n = FORTALEZAS[contra].n, mio = por === G.yo ? 'A' : contra === G.yo ? 'B' : null, L = [], di = (t, b = null) => L.push({ t, b }), p = vacio();
  if (R.gana) {
    G.F[contra].ruina = GOLPE.ruina; let c = Math.floor(cuantas(T.E) / 2); for (let v = 0; c > 0 && v < 40; v++) { const u = ['inf', 'mot', 'tan', 'art', 'avi'][v % 5]; if (T.E[u] > 0) { T.E[u]--; p[u]++; c--; } }
    for (const k of [de, ...suyos(G, por)]) if (G.T[k].d === por && suma1(G, k, 'inf')) break;
  }
  if (mio) {
    const g = (mio === 'A') === R.gana; G.tot.batallas++; if (g) G.tot.ganadas++; if (!R.solo) G.tot.peleadas++;
    di(R.gana ? `Cayó la ${n}` : `La ${n} sigue en pie`, g);
    if (R.gana) { di(cuantas(p) ? `Con ella ${mio === 'A' ? 'perdieron' : 'perdiste'} ${enPalabras(p)}` : 'No había guarnición adentro', mio === 'A'); di(`Vuelve a andar en ${GOLPE.ruina} turnos. Hasta entonces, la capital tiene un búnker menos`, mio === 'A'); }
    di(mio === 'A' ? (R.gana ? 'De los tuyos, volvió la mitad' : 'Los que entraron no volvieron') : R.gana ? 'La mitad de los que entraron se escapó' : 'No volvió ninguno de los que entraron', mio === 'A' ? (R.gana ? null : false) : !R.gana);
  }
  anota(G, 'golpe', { t: por, de: contra, k: a, si: R.gana }); return { gana: R.gana, k: a, L };
}

/** La batalla resuelta por los oficiales. */
export function delegar(G, B, rnd = Math.random) {
  if (B.golpe) return cierraGolpe(G, B, { gana: rnd() < golpeChance(B.D), solo: true });
  const r = resolver(B.E, B.D, B.mapa, 'B', rnd); return cierra(G, B, { gana: r.ganaA, A: r.A, B: r.B, solo: true }, rnd); }
/** La batalla peleada. ej = { [bando]: parte } como en mando.js; gens = { [bando]: { cayo } }, qué fue de cada general. */
export function peleada(G, B, ganador, ej, cayo = false, gens = {}, rnd = Math.random) { if (B.golpe) return cierraGolpe(G, B, { gana: ganador === B.por }); return cierra(G, B, { gana: ganador === B.por, A: bajas(B.E, ej[B.por]), B: bajas(B.D, ej[defiende(B)]), cayo: cayo && B.contra === ANA, gens }, rnd); }

/** Aplica el final de una batalla y devuelve el parte { gana (el que atacó), L: [{ t, b }] } desde el lado del jugador. */
function cierra(G, B, R, rnd = Math.random) {
  const { por, contra, de, a } = B, T = G.T[a], L = [], mio = por === G.yo ? 'A' : contra === G.yo ? 'B' : null, di = (t, b = null) => L.push({ t, b }), D = DATO[a].n, perdio = (E, q) => { const p = vacio(); for (const u in UNIDADES) p[u] = Math.max(0, E[u] - q[u]); return p; };
  const salva = (t, k, E, q) => { const c = E.inf - q.inf, h = c > 0 && [k, ...VEC[k].map((x) => x[0])].some((j) => G.T[j].d === t && G.T[j].hos); if (h) q.inf += Math.ceil(c / 2); if (tiene(G, t, 'sani')) q.inf += Math.min(E.inf - q.inf, Math.ceil(c / 4)); if (E.gen?.ras.includes('recupera')) q.inf += Math.min(1, E.inf - q.inf); return h; };
  const qa = tropa(R.A), qb = tropa(R.B), X = G.A[B.ej], DJ = ejEn(G, a), dj = T.a, ha = salva(por, R.gana ? a : de, B.E, qa), hb = contra !== ANA && salva(contra, a, B.D, qb), pa = perdio(B.E, qa), pb = perdio(B.D, qb);
  const obras = { bun: T.E.bun, aa: T.E.aa }, jefe = R.cayo ? TIERRAS[a].n : null; if (jefe) { T.cayo = G.turno; if (R.gana) G.F[por].r.forEach((_, i, r) => (r[i] += BOTIN)); }
  if (R.gana) {
    if (!cuantas(qa) && !cuantas(X.E)) qa.inf = 1; if (por === 'NRE' && cuantas(qa) + cuantas(X.E) < PLAZAS && qa.inf < UNIDADES.inf.max) qa.inf++;
    // la guarnición cae con el lugar; el ejército que estaba ahí se repliega
    let rinde1 = 0, va = null; for (const u in UNIDADES) { const s = DJ ? Math.min(DJ.E[u], Math.round((qb[u] * DJ.E[u]) / Math.max(1, DJ.E[u] + T.E[u]))) : 0; rinde1 += qb[u] - s; pb[u] += qb[u] - s; if (DJ) DJ.E[u] = s; } T.d = por; delete T.a;
    if (DJ) { if (cuantas(DJ.E)) { va = repliega(G, dj); for (const u in va) if (u in pb) pb[u] += va[u]; } else borra(G, dj); }
    T.E = { ...vacio(), bun: Math.max(0, obras.bun - 1), aa: Math.max(0, obras.aa - 1) }; T.f = Math.max(1, nivelBase(G, a) - 1); T.E.bun = Math.min(T.E.bun, BASES[T.f].bun); T.E.aa = Math.min(T.E.aa, BASES[T.f].aa); T.n = 9; T.r = T.o = undefined; if (DATO[a].de === por) delete T.oc; else T.oc = tiene(G, por, 'cose') ? 1 : OCUPA;
    if (T.g) { G.gen[T.g].k = null; delete T.g; } for (const u in UNIDADES) X.E[u] = Math.min(UNIDADES[u].max, X.E[u] + qa[u]); amarra(G, B.ej, a); pone(G, B.ej, a); X.p = 0;
    if (mio === 'B' && rinde1) di('Lo que quedaba de la guarnición se rindió', false); if (mio === 'B' && va && cuantas(va)) di('Parte del ejército no tuvo adónde replegarse', false);
    if (contra === 'ZJP') G.F.ZJP.r[0] = Math.max(0, G.F.ZJP.r[0] - 6);
    if (T.cap === contra) { const r = G.F[contra].r; r.forEach((x, i) => { const b = Math.floor(x / 2); r[i] -= b; G.F[por].r[i] += b; }); }
  } else {
    for (const u in UNIDADES) { const s = DJ ? Math.min(DJ.E[u], Math.round((qb[u] * DJ.E[u]) / Math.max(1, DJ.E[u] + T.E[u]))) : 0; T.E[u] = qb[u] - s; if (DJ) DJ.E[u] = s; X.E[u] += qa[u]; }
    if (DJ && !cuantas(DJ.E)) borra(G, dj); if (!cuantas(X.E)) borra(G, B.ej); if (contra === ANA && !cuantas(T.E)) T.E.inf = 1;
  }
  const gg = cierreG(G, B, R, rnd);
  if (mio) {
    const g = (mio === 'A') === R.gana; G.tot.batallas++; if (g) G.tot.ganadas++; if (!R.solo) G.tot.peleadas++; if (R.gana) G.tot[mio === 'A' ? 'tomados' : 'perdidos']++;
    di(mio === 'A' ? (R.gana ? `Tomaste ${D}` : `${D} resistió`) : R.gana ? `Perdiste ${D}` : `${D} sigue en tus manos`, g);
    const [mi, su] = mio === 'A' ? [pa, pb] : [pb, pa]; di(cuantas(mi) ? `Perdiste ${enPalabras(mi)}` : 'No perdiste ninguna unidad', !cuantas(mi)); di(cuantas(su) ? `Perdieron ${enPalabras(su)}` : 'Se fueron sin perder unidades', cuantas(su) > 0);
    if (mio === 'A' ? ha : hb) di('El hospital salvó a la mitad de los heridos', true); if (B.roto && mio === 'A') di('La Rotura te dejó un vehículo en el camino', false);
    for (const x of gg) di(x.t, x.b);
    if (jefe) di(R.gana ? `${jefe} cayó: te quedaste con lo que tenía guardado, ${BOTIN} de cada cosa` : `${jefe} cayó: sin jefe, ${D} no va a reponer gente`, true);
    if (R.gana && T.cap === contra) di(mio === 'A' ? 'Era su capital: te quedaste con la mitad de sus reservas' : 'Era tu capital: se llevaron la mitad de tus reservas', mio === 'A');
  }
  if (R.gana) { _une(G, por); if (contra !== ANA) _une(G, contra); const r = REGION[a]; if (dueño(G, r) === por) { anota(G, 'region', { t: por, r }); if (mio === 'A') di(`Toda la región es tuya: ${REGIONES[r].n}`, true); } }
  if (contra !== ANA && !suyos(G, contra).length) { anota(G, 'cae', { t: contra, por }); if (mio === 'A') di('No les queda ningún territorio: están afuera de la guerra', true); }
  if (R.gana) anota(G, 'toma', { t: por, de: contra, k: a }); G.pactos && _final(G); return { gana: R.gana, k: a, L };
}
/* ---------------------------------------------------------------- pactos */

/** Cuánto le conviene a `b` un pacto con `a` (0 a 1). */
export function interes(G, b, a) {
  if (G.F[a].traidor > 0) return 0; const fa = poder(G, a), fb = poder(G, b), junto = suyos(G, b).some((k) => VEC[k].some(([x]) => G.T[x].d === a));
  let p = 0.34 + 0.4 * (F[b].leal - 0.5) + 0.35 * (fa / (fa + fb) - 0.5) * 2 - 0.09 * (G.F[b].enojo[a] ?? 0) + (junto ? 0.08 : -0.04); const O = objetivo(G, b); if (G.max && O.some((k) => G.T[k].d === a)) p -= 0.18;
  const otros = FACS.filter((t) => t !== a && t !== b && pacto(G, b, t)).length; const co = coalicion(G); if (co === a) p -= 0.35; else if (co && co !== b) p += 0.2; return lim(p - 0.12 * otros, 0.02, 0.92);
}
export const poder = (G, t) => suyos(G, t).reduce((s, k) => s + 1.4 + hayEn(G, k) * 0.5 + DATO[k].i * 0.4, 0);
/** Un regalo de industria ablanda a cualquiera. */
export const REGALO = 6, ABLANDA = 0.25;
/** Proponer cuesta una orden, salga o no. El regalo se entrega igual. */
export function proponer(G, t, rnd = Math.random, regalo = false) { const yo = G.yo; if (G.ordenes < 1 || pacto(G, yo, t) || G.F[t].no === G.turno || (regalo && G.F[yo].r[0] < REGALO)) return null; G.ordenes--; if (regalo) { G.F[yo].r[0] -= REGALO; G.F[t].r[0] += REGALO; G.F[t].enojo[yo] = (G.F[t].enojo[yo] ?? 0) * 0.5; } const si = rnd() < Math.min(0.95, interes(G, t, yo) + (regalo && !(G.F[yo].traidor > 0) ? ABLANDA : 0)); if (si) ponePacto(G, yo, t, PACTO + 1); else G.F[t].no = G.turno; return si; }
/** A quiénes les puede apuntar un socio tuyo si se lo pedís. */
export const blancos = (G, t) => FACS.filter((x) => x !== t && x !== G.yo && suyos(G, x).length && !pacto(G, t, x) && suyos(G, x).some((k) => VEC[k].some(([q, mar]) => G.T[q].d === t && (!mar || DATO[q].costa))));
export const animo = (G, t, x) => lim(0.3 + 0.35 * F[t].leal + 0.09 * Math.min(3, G.F[t].enojo[x] ?? 0) + (coalicion(G) === x ? 0.25 : 0) - 0.2 * lim(poder(G, x) / poder(G, t) - 1, -0.5, 1), 0.08, 0.92);
/** Pedirle a un socio que vaya contra alguien: cuesta una orden. */
export function pedir(G, t, x, rnd = Math.random) { const Q = G.F[t]; if (G.ordenes < 1 || !pacto(G, G.yo, t) || Q.pedido === G.turno || !blancos(G, t).includes(x)) return null; G.ordenes--; Q.pedido = G.turno; const si = rnd() < animo(G, t, x); if (si) { Q.blanco = { t: x, hasta: G.turno + 4 }; for (const id of ejercitos(G, t)) delete G.A[id].plan; } return si; }
/** El misil de Minot. */
export const MISIL = { cada: 6, rompe: 3, cuesta: [5, 0, 4] };
export function trabaMisil(G, k, t = G.yo) { const X = G.F[t], d = G.T[k].d; if (!conEnclave(G, t, 'silos')) return 'Hacen falta los Silos de Minot'; if (d === t || pacto(G, t, d)) return 'Hay un pacto'; if ((X.misil ?? 0) > G.turno) return `Se está cargando: ${X.misil - G.turno === 1 ? 'falta un turno' : `faltan ${X.misil - G.turno} turnos`}`; return alcanza(G, t, MISIL.cuesta) ? (hayEn(G, k) ? null : 'No hay a qué tirarle') : 'No alcanzan los recursos'; }
export function misil(G, k, t = G.yo) {
  if (trabaMisil(G, k, t)) return null; const T = G.T[k], p = vacio(); paga(G, t, MISIL.cuesta); G.F[t].misil = G.turno + MISIL.cada; let n = MISIL.rompe; for (let v = 0; n > 0 && v < 30; v++) { const u = ['tan', 'art', 'inf', 'avi', 'mot', 'uni'][v % 6]; const A = ejEn(G, k); if (A?.E[u] > 0) { A.E[u]--; p[u]++; n--; if (!cuantas(A.E)) borra(G, T.a); } else if (T.E[u] > 0) { T.E[u]--; p[u]++; n--; } }
  if (T.E.bun) T.E.bun--; if (T.d !== ANA) G.F[T.d].enojo[t] = (G.F[T.d].enojo[t] ?? 0) + 2; anota(G, 'misil', { t, de: T.d, k }); return p;
}
/** Romperlo es gratis, pero por ocho turnos nadie firma con vos, y el traicionado no se olvida. */
export function romper(G, a, b) { if (!pacto(G, a, b)) return false; ponePacto(G, a, b, 0); G.F[a].traidor = 8; G.F[b].enojo[a] = (G.F[b].enojo[a] ?? 0) + 4; anota(G, 'traicion', { t: a, de: b }); return true; }

/* ----------------------------------------------------------- integración */

/** Sumar una anarquía cuesta gente, y cada vez más. */
export const integrarCuesta = (G) => 12 + 5 * (G.F.APF.sumadas ?? 0);
export const puedeIntegrar = (G, k, t = G.yo) => t === 'APF' && G.T[k].d === ANA && G.F.APF.integra <= 0 && G.F.APF.r[1] >= integrarCuesta(G) && (t !== G.yo || G.ordenes > 0) && VEC[k].some(([x]) => G.T[x].d === 'APF');
export function integrar(G, k, t = G.yo) { if (!puedeIntegrar(G, k, t)) return false; if (t === G.yo) G.ordenes--; G.F.APF.r[1] -= integrarCuesta(G); G.F.APF.integra = 5; G.F.APF.sumadas = (G.F.APF.sumadas ?? 0) + 1; const T = G.T[k]; T.d = 'APF'; T.n = 9; _une(G, t); anota(G, 'integra', { t, k }); _final(G); return true; }

/* ---------------------------------------------------------------- turnos */

export const anota = (G, q, o) => { G.parte.push({ q, ...o }); };
function _cobra(G, t) {
  const X = G.F[t]; _une(G, t); const r = renta(G, t);
  X.r = X.r.map((x, i) => Math.min(x + r[i], DEPOSITO)); X.cobro = r; if (X.integra > 0) X.integra--; if (X.ruina > 0) X.ruina--; if (X.traidor > 0) X.traidor--; if (X.deuda && --X.deuda.n <= 0) delete X.deuda;
  // el que no puede pagar pierde tropa: la que más gasta de eso que falta
  X.r.forEach((x, i) => { if (x >= 0) return; X.r[i] = 0; const L = suyos(G, t).flatMap((k) => Object.keys(SOSTEN).filter((u) => todo(G, k)[u] && SOSTEN[u][i] > 0).map((u) => [k, u, SOSTEN[u][i] - 0.1 * (G.T[k].cap === t)])).sort((a, b) => b[2] - a[2])[0]; if (L) { quita1(G, L[0], L[1]); anota(G, 'deserta', { t, k: L[0], u: L[1], i }); } });
  descansa(G, t); for (const k of suyos(G, t)) { const T = G.T[k]; T.r = T.o = undefined; T.n = 0; if (T.oc > 0 && !--T.oc) delete T.oc; }
  if (t === 'EFE' && (X.r[1] >= 8 || r[1] > 0)) { const L = suyos(G, t).sort((a, b) => hayEn(G, a) - hayEn(G, b)).find((k) => suma1(G, k, 'inf')); if (L) X.brote = L; }
}
function _final(G) {
  if (G.fin) return; const yo = G.yo; if (!suyos(G, yo).length) { G.fin = { gana: false, por: 'afuera' }; return; }
  const d = vivas(G).find((t) => t !== yo && domina(G, t)); if (d) { G.fin = { gana: false, por: 'dominio', t: d }; return; }
  if (meta(G).hecho || vivas(G).length === 1) G.fin = { gana: true, por: 'objetivo' };
}
/** Cierra tu turno: empiezan a jugar los demás. Seguir con `sigue` hasta que devuelva 'turno' o 'fin'. */
export function terminar(G, rnd = Math.random) { if (G.fase !== 'ordenes' || G.fin) return; if (G.suceso) decidir(G, SUCESOS[G.suceso.id].ops.length - 1, undefined, rnd); for (const id of ejercitos(G, G.yo)) if (!cuantas(G.A[id].E)) borra(G, id); G.fase = 'rivales'; G.parte = []; G.golpes = 0; G.cola = FACS.filter((t) => t !== G.yo && suyos(G, t).length).map((t) => [rnd(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); G.hizo = null; }
/** Avanza a los rivales. Devuelve 'asalto' si alguien te ataca (la batalla está en G.asalto), 'turno' si te toca, o 'fin'. */
export function sigue(G, rnd = Math.random) {
  while (!G.fin) {
    if (G.asalto) return 'asalto'; const t = G.cola[0];
    if (!t) { _nuevoTurno(G, rnd); return G.fin ? 'fin' : 'turno'; }
    if (G.hizo?.t !== t) { G.hizo = { t, n: 0, a: 0 }; if (suyos(G, t).length) { _cobra(G, t); _prepara(G, t, rnd); } }
    const B = suyos(G, t).length ? _ataque(G, t, rnd) : null; if (!B) { if (suyos(G, t).length) _reparte(G, t); G.cola.shift(); continue; }
    G.hizo.a++; if (B.contra === G.yo) { G.asalto = B; G.golpes = (G.golpes ?? 0) + 1; return 'asalto'; } delegar(G, B, rnd);
  }
  return 'fin';
}
function _nuevoTurno(G, rnd) {
  for (const k in G.pactos) if (--G.pactos[k] <= 0) { const a = k.slice(0, 3), b = k.slice(3); delete G.pactos[k]; if (a === G.yo || b === G.yo) anota(G, 'vence', { t: a === G.yo ? b : a }); }
  for (const t of FACS) for (const k in G.F[t].enojo) { G.F[t].enojo[k] *= 0.85; if (Math.abs(G.F[t].enojo[k]) < 0.2) delete G.F[t].enojo[k]; }
  if (G.turno % 3 === 0) for (const D of MAPA) if (G.T[D.id].d === ANA && !G.T[D.id].cayo) { const q = anarquia(D), E = G.T[D.id].E, u = ['inf', 'mot', 'art', 'tan', 'bun'].find((x) => E[x] < q[x]); if (u) E[u]++; }
  // los rivales firman entre ellos cuando a los dos les conviene
  const V = vivas(G).filter((t) => t !== G.yo); for (let i = 0; i < 2; i++) { const a = V[(rnd() * V.length) | 0], b = V[(rnd() * V.length) | 0]; if (a && a !== b && !pacto(G, a, b) && rnd() < interes(G, a, b) * interes(G, b, a)) { ponePacto(G, a, b, PACTO); anota(G, 'pacto', { t: a, de: b }); } }
  G.turno++; G.fase = 'ordenes'; G.hizo = null; turnoG(G, rnd); if (G.max && G.turno > G.max) { G.turno = G.max; const P = FACS.map((t) => [t, puntos(G, t)]).sort((a, b) => b[1] - a[1]), yo = puntos(G, G.yo); G.fin = yo >= P[0][1] ? { gana: true, por: 'puntos' } : { gana: false, por: 'tiempo', t: P[0][0] }; return; }
  G.ordenes = ordenesDe(G, G.yo); _cobra(G, G.yo); _tiempo(G, rnd); const c = coalicion(G); if (c !== (G.coa ?? null)) { G.coa = c; if (c) anota(G, 'coalicion', { t: c }); } _suceso(G, rnd); _final(G);
}
/** Cada cuatro turnos le cambia la suerte a una región, por tres turnos. */
function _tiempo(G, rnd) {
  if (G.tiempo && --G.tiempo.n <= 0) G.tiempo = null; if (G.tiempo || G.turno % 4 !== 2) return; const L = Object.keys(REGIONES), r = L[(rnd() * L.length) | 0], q = ['sequia', 'cosecha', 'cosecha', 'apagon'][(rnd() * 4) | 0]; G.tiempo = { r, q, n: 3 }; anota(G, 'tiempo', { r, e: q });
}

/* -------------------------------------------------------------- sucesos */

function _suceso(G, rnd) {
  G.suceso = null; const yo = G.yo, S = suyos(G, yo); if (!S.length) return; const el = (L) => L[(rnd() * L.length) | 0], V = [...new Set(S.flatMap((k) => VEC[k].map(([x]) => G.T[x].d)))].filter((t) => t !== yo && t !== ANA && !pacto(G, yo, t));
  // un vecino que te supera pide tributo; uno al que le convenís ofrece un pacto
  const T = V.filter((t) => poder(G, t) > poder(G, yo) * 1.25 && (G.F[t].tributo ?? 0) <= G.turno), O = FACS.filter((t) => t !== yo && suyos(G, t).length && !pacto(G, yo, t) && interes(G, t, yo) > 0.42);
  if (G.turno > 4 && T.length && rnd() < 0.16) { const t = el(T); G.F[t].tributo = G.turno + 8; G.suceso = { id: 'tributo', k: S[0], t }; return; }
  if (G.turno > 2 && O.length && rnd() < 0.13) { G.suceso = { id: 'oferta', k: S[0], t: el(O) }; return; }
  if (G.turno % 3 !== 0) return; G.vistos ??= []; const P = Object.keys(SUCESOS).filter((id) => !SUCESOS[id].solo && !G.vistos.includes(id)); if (P.length < 3) G.vistos = []; const id = el(P), Q = SUCESOS[id];
  const L = S.filter((k) => (Q.con === 'costa' ? DATO[k].costa && !todo(G, k).flo : Q.con === 'pozo' ? !trabaObra(G, k, 'ref') : cabeG(G, k, 'inf') || (ejEn(G, k) && cabeE(ejEn(G, k), 'inf')))); if (!L.length) return;
  G.vistos.push(id); G.suceso = { id, k: el(L), t: Q.con === 'facción' ? el(FACS.filter((t) => t !== yo && suyos(G, t).length)) : null };
}
/** Todo lo que un suceso necesita para contarse y resolverse. `nom` da los nombres de las facciones: { pais, quien }. */
export function escena(G, nom = (t) => ({ pais: t, quien: t }), rnd = Math.random) {
  const { id, k, t } = G.suceso, yo = G.yo, cap = suyos(G, yo).find((q) => G.T[q].cap === yo) ?? suyos(G, yo)[0];
  const X = { yo, k, t, cap, n: DATO[k].n, ...(t ? nom(t) : {}), azar: rnd, lugar: (q) => edificados(G, q).length < lugares(q), saca: (q, u, n) => { for (let i = 0; i < n; i++) quita1(G, q, u); }, pacta: (n) => ponePacto(G, yo, t, n),
    pone: (q, u, n) => { let si = false; for (let i = 0; i < n; i++) if ([q, ...suyos(G, yo)].some((z) => (u !== 'flo' || DATO[z].costa) && suma1(G, z, u))) si = true; return si; } };
  const Q = SUCESOS[id]; return { id, X, t: Q.t, d: Q.d(X), ops: Q.ops.map((o, i) => ({ ...o, puede: i === Q.ops.length - 1 || alcanza(G, yo, o.r.map((x) => -x)) })) };
}
/** Toma una salida. Devuelve los renglones de lo que pasó, o null si no se podía. */
export function decidir(G, i, nom, rnd = Math.random) {
  if (!G.suceso) return null; const S = escena(G, nom, rnd), o = S.ops[i]; if (!o?.puede) return null; const X = G.F[G.yo], L = [], dio = o.r.map((x, j) => { const a = X.r[j]; X.r[j] = lim(a + x, 0, DEPOSITO); return X.r[j] - a; });
  dio.forEach((x, j) => { if (x) L.push({ t: `${x > 0 ? 'Entran' : 'Se van'} ${Math.abs(x)} de ${RECURSO[j]}`, b: x > 0 }); }); if (o.ord) { G.ordenes = Math.max(0, G.ordenes + o.ord); L.push({ t: o.ord > 0 ? `${o.ord} órdenes más este turno` : 'Una orden menos este turno', b: o.ord > 0 }); }
  const m = o.hace?.(G, S.X); if (typeof m === 'string') L.push({ t: m, b: null }); G.suceso = null; return { t: S.t, L };
}
/** Puesto de cada facción, de la que más tiene a la que menos: [id, territorios]. */
export const tabla = (G) => FACS.map((t) => [t, suyos(G, t).length]).sort((a, b) => b[1] - a[1]);

/* --------------------------------------------------------------- rivales */

/** Los ejércitos ajenos que podrían caerle a un territorio: los que están al lado o a un paso de estarlo. */
function acechan(G, k, t) {
  const L = []; for (const id in G.A) { const A = G.A[id], q = A.t; if (q === t || pacto(G, t, q)) continue; const d = VEC[k].find(([x, mar]) => (x === A.k || (G.T[x].d === q && VEC[x].some(([y, m2]) => y === A.k && (!m2 || cruza(G, y, A.E, q))))) && (!mar || cruza(G, x, A.E, q))); if (d) L.push(id); } return L;
}
/** Lo más fuerte que le puede caer encima a un territorio. */
function peligro(G, k, t) {
  let p = 0; for (const id of acechan(G, k, t)) { const A = G.A[id], g = enG(G, A.k); p = Math.max(p, fuerza(g ? { ...tropa(A.E), gen: ficha(G, g) } : tropa(A.E), mapaDe(k, G)) * (1 + 0.1 * Math.min(3, G.F[t].enojo[A.t] ?? 0))); } return p;
}
/** ¿Hay un ejército cerca que hoy ganaría si ataca? Para marcarlo en el mapa. */
export const amenaza = (G, k, t = G.yo) => acechan(G, k, t).some((id) => cuantas(G.A[id].E) > 1 && tantea(G, id, k) > 0.55);
const frente = (G, k, t) => VEC[k].some(([x, mar]) => G.T[x].d !== t && enemigo(G, t, G.T[x].d) && (!mar || t === 'HSN' || DATO[k].costa));
/** Cuánto quiere una facción un territorio ajeno. */
function ganas(G, t, k) {
  const T = G.T[k], q = objetivo(G, t); let v = 2 + valor(k); if (G.max && q.includes(k)) v *= G.F[t].foco ?? 1.9; if (T.d === ANA) v *= 1.25; else v *= 1 + 0.16 * Math.min(4, G.F[t].enojo[T.d] ?? 0);
  const X = G.F[t], r = REGIONES[REGION[k]].L, van = r.filter((x) => G.T[x].d === t).length; v *= 1 + 0.35 * (van / r.length) + (van === r.length - 1 ? 0.35 : 0); if (T.d !== ANA && dueño(G, REGION[k]) === T.d) v *= 1.2; if (ENCLAVES[k]) v += 3; if (G.coa === T.d) v *= 1.45; if (X.blanco?.t === T.d && X.blanco.hasta >= G.turno) v *= 1.8;
  if (T.cap === T.d) v *= 1.45; if (T.cap === t) v *= 2; const amigos = VEC[k].filter(([x]) => G.T[x].d === t).length; return v * (0.85 + 0.12 * amigos);
}
/** Lo que un ejército puede llevar a un ataque: sin barcos si es tierra adentro, y sin lo que no tiene nafta. */
function _lleva(G, id, b, t, X) {
  const A = G.A[id], E = tropa(A.E); if (!DATO[b].costa) E.flo = 0; const g = sale(G, A.k, t); while (nafta(E, G, t, g) > X.r[2]) { if (E.avi) E.avi--; else if (E.mot) E.mot--; else if (E.tan) E.tan--; else E.uni--; } return E;
}
function _ataque(G, t, rnd) {
  const H = G.hizo, X = G.F[t], n = suyos(G, t).length; if (H.a >= 2 + Math.floor(n / 9)) return null; let m = null; const pide = X.aud ?? F[t].aud - 0.06 * (n > 10) + (n <= 2 ? 0.08 : 0);
  for (const id of ejercitos(G, t)) {
    const A = G.A[id]; if (trabaAtaque(G, id) || cuantas(A.E) - A.E.flo < 2) continue; const D = A.p > ATACA ? alcance(G, id, A.p - ATACA) : {}; D[A.k] = 0;
    for (const a in D) if (a === A.k || !G.T[a].a) for (const [b, mar] of VEC[a]) {
      const T = G.T[b], q = T.d; if (q === t || (q === G.yo && (G.golpes ?? 0) >= GOLPES[G.skill]) || (mar && !cruza(G, a, A.E, t))) continue; const P = pacto(G, t, q);
      if (P && rnd() > (1 - F[t].leal) * 0.06) continue;                       // traicionar es raro, y más para los leales
      const E = _lleva(G, id, b, t, X); if (cuantas(E) - E.flo < 2) continue; const p = tantea(G, id, b, E); if (p < pide) continue;
      const w = ganas(G, t, b) * p * (P ? 0.7 : 1) * (0.85 + 0.3 * rnd()) * (1 - 0.08 * D[a]) * (q === G.yo ? { recluta: 0.55, veterano: 0.75, elite: 1 }[G.skill] : 1); if (w > (m?.w ?? 0)) m = { w, id, a, b, P, q };
    }
  }
  // de vez en cuando, en lugar de ir de frente, tratan de volar la fortaleza de una capital vecina
  if (G.turno > 3 && X.golpe !== G.turno && X.probo !== G.turno) {
    X.probo = G.turno; const k = IDS.find((q) => !golpeTraba(G, q, t) && (G.T[q].d !== G.yo || (G.golpes ?? 0) < GOLPES[G.skill]) && fuerza(guardia(G, q), mapaDe(q, G), true) > 160);
    if (k && rnd() < (G.T[k].d === G.yo ? { recluta: 0.12, veterano: 0.22, elite: 0.3 }[G.skill] : 0.22)) return golpear(G, k, t);
  }
  if (!m) return null; if (m.P) romper(G, t, m.q); const A = G.A[m.id]; if (A.k !== m.a) { _deja(G, t, m.id); if (!marchar(G, m.id, m.a, t)) return null; } return atacar(G, m.id, m.b, _lleva(G, m.id, m.b, t, X), t);
}
/** A qué va cada ejército: un territorio ajeno y el lugar propio desde donde se lo ataca. Se mantiene unos turnos para que llegue. */
function _planE(G, t, id, rnd, ya) {
  const A = G.A[id], P = A.plan; if (P && P.hasta >= G.turno && G.T[P.a].d === t && enemigo(G, t, G.T[P.b].d) && !ya.has(P.b)) return P; const d = alcance(G, id, 8); d[A.k] = 0; let m = null; const mia = fuerza(tropa(A.E), 'estepa') + 90;
  for (const a in d) for (const [b, mar] of VEC[a]) {
    if (!enemigo(G, t, G.T[b].d) || ya.has(b) || (mar && !cruza(G, a, A.E, t) && !DATO[a].costa)) continue;
    const w = (ganas(G, t, b) * (0.7 + 0.6 * rnd()) * lim(1.5 - fuerza(guardia(G, b), mapaDe(b, G), true) / mia, 0.15, 1)) / (1 + 0.22 * d[a]) * (mar && !cruza(G, a, A.E, t) ? 0.6 : 1); if (w > (m?.w ?? 0)) m = { w, a, b, mar, hasta: G.turno + 4 };
  }
  return (A.plan = m);
}
/** Al irse, deja a alguien si el lugar queda vacío. */
function _deja(G, t, id) { const A = G.A[id], k = A.k, q = frente(G, k, t) ? 2 : 1; while (enGuar(G, k) < q && A.E.inf > 1 && cuantas(A.E) > 3 && pasar(G, k, 'inf', 'g', t)); }
/** Lo que puede bancar una facción, mirando `col` turnos para adelante. Devuelve { suma, neta }. */
function _caja(G, t) {
  const X = G.F[t], neta = cuentas(G, t).neta, fs = (tiene(G, t, 'guer') ? 0.75 : 1) * (1 + DISTANCIA * Math.max(0, suyos(G, t).length - HOLGADO));
  const banca = (u, col, x = 1) => { const c = costo(G, t, u); return SOSTEN[u].every((v, i) => X.r[i] - c[i] + col * (neta[i] - v * fs * x) >= 0); };
  const recl = (k, u, aE, col = 4) => { const x = aE ? 1 : 0.5; if (!banca(u, col, x) || !reclutar(G, k, u, t, aE)) return false; SOSTEN[u].forEach((v, i) => { neta[i] -= v * fs * x; }); return true; };
  const uno = (k, W, aE, col = 4) => { const E = todo(G, k), u = Object.keys(W).filter((q) => W[q] > 0 && puedeReclutar(G, k, q, t, aE) && banca(q, col, aE ? 1 : 0.5)).sort((a, b) => W[b] / (1 + E[b]) - W[a] / (1 + E[a]))[0]; return !!u && recl(k, u, aE, col); };
  return { neta, recl, uno };
}
/** Invierte, cuida lo que está en peligro y manda a los generales. La tropa de los ejércitos se recluta después de marchar. */
function _prepara(G, t, rnd) {
  const X = G.F[t], S = suyos(G, t); if (t === 'APF') { const k = IDS.filter((q) => puedeIntegrar(G, q, t)).sort((a, b) => ganas(G, t, b) - ganas(G, t, a))[0]; if (k) integrar(G, k, t); }
  const C = _caja(G, t), neta = C.neta, ya = new Set(), W0 = F[t].gusta; for (const id of ejercitos(G, t)) { const P = _planE(G, t, id, rnd, ya); if (P) ya.add(P.b); }
  const pelig = (k) => peligro(G, k, t) / fuerza(guardia(G, k), mapaDe(k, G), true); iaG(G, t, null, (k) => (G.T[k].a ? 1.6 + cuantas(ejEn(G, k).E) / 8 : 0.5 * pelig(k)), rnd);
  // cambia lo que sobra por lo que falta
  for (let v = 0; v < CAMBIOS; v++) { const m = [0, 1, 2].map((i) => X.r[i] + 3 * neta[i]), i = m.indexOf(Math.max(...m)), j = m.indexOf(Math.min(...m)); if (X.r[i] < 16 || X.r[j] > 4 || !cambiar(G, i, j, t)) break; }
  // los que salen marchando el mismo turno se suman antes de atacar
  for (const id of ejercitos(G, t)) { const k = G.A[id].k; if (t === 'FCU' || G.T[k].cua || tiene(G, t, 'punt')) while (C.uno(k, W0, true)); }
  // la guarnición de lo que está en peligro
  const pide = S.map((k) => [k, pelig(k)]).filter((x) => x[1] > 0.95).sort((a, b) => b[1] * valor(b[0]) - a[1] * valor(a[0])).slice(0, 3); for (const [k] of pide) for (let i = 0; i < 2; i++) C.uno(k, { inf: 4, art: 1.5, tan: 1 }, false, 2);
  for (const k of S) if (!enGuar(G, k) && frente(G, k, t)) C.recl(k, 'inf', false);
  X.junta = rnd() < (pide.length > 1 ? 0.2 : 0.45) || X.r[0] >= 24 ? !_invierte(G, t, rnd, neta, pide) && X.r[0] < 18 : false;
  const r = pide.find(([k]) => puedeReclutar(G, k, 'bun', t)); if (r && X.r[0] >= 5) reclutar(G, r[0], 'bun', t);
  if (conEnclave(G, t, 'silos')) { const k = IDS.filter((q) => hayEn(G, q) > 4 && !trabaMisil(G, q, t) && (ya.has(q) || enemigo(G, t, G.T[q].d)) && (G.T[q].d !== G.yo || G.skill !== 'recluta')).sort((a, b) => ganas(G, t, b) * (ya.has(b) ? 3 : 1) - ganas(G, t, a) * (ya.has(a) ? 3 : 1))[0]; if (k) misil(G, k, t); }
}
function _invierte(G, t, rnd, neta, pide) {
  const X = G.F[t], S = suyos(G, t), n = neta.map((x, i) => x + X.r[i] / 5), falta = n.indexOf(Math.min(n[0] * 0.8, n[1], n[2] * 1.3) === n[0] * 0.8 ? n[0] : Math.min(n[1], n[2] * 1.3) === n[1] ? n[1] : n[2]);
  const pr = Object.keys(PROYECTOS).filter((p) => !trabaProyecto(G, p, t)).map((p) => [p, (PROYECTOS[p].r === 'prod' ? 1.5 : 1) * (0.5 + rnd()) * (30 / (10 + PROYECTOS[p].c[0]))]).sort((a, b) => b[1] - a[1])[0];
  if (pr && rnd() < 0.5) return proyecto(G, pr[0], t);
  // una base mejor donde aprieta, o en la capital
  if (rnd() < 0.35) { const k = [...pide.map((x) => x[0]), S.find((q) => G.T[q].cap === t), ...S.filter((q) => valor(q) > 5)].find((q) => q && !trabaBase(G, q, t)); if (k) return subirBase(G, k, t); }
  const u = ['fab', 'viv', 'ref'][falta], k = S.filter((q) => puedeReclutar(G, q, u, t) && peligro(G, q, t) < 1.3 * fuerza(guardia(G, q), mapaDe(q, G), true)).sort((a, b) => valor(b) - valor(a))[0]; if (k) return reclutar(G, k, u, t);
  const e = ejercitos(G, t).map((id) => G.A[id].k); if (e[0] && rnd() < 0.5) { const o = rnd() < 0.6 ? 'cua' : 'hos', q = e.find((x) => puedeReclutar(G, x, o, t)); if (q) return reclutar(G, q, o, t); }
  return pr ? proyecto(G, pr[0], t) : false;
}
/** Después de pelear: cada ejército marcha hacia su objetivo, vuelve a cubrir lo que está en peligro o va a buscar gente. Al final se recluta. */
function _reparte(G, t, rnd = Math.random) {
  const X = G.F[t], S = suyos(G, t), W0 = F[t].gusta, L = ejercitos(G, t).sort((a, b) => cuantas(G.A[b].E) - cuantas(G.A[a].E)); let n = ordenesDe(G, t) - G.hizo.a; const cubre = new Set();
  const pasaP = (k, id) => { const p = peligro(G, k, t); return p > 60 && p > 0.9 * fuerza(guardia(G, k), mapaDe(k, G), true) && !cubre.has(k) && (!G.T[k].a || G.T[k].a === id) ? valor(k) + (G.T[k].cap === t ? 8 : 0) : 0; };
  for (const id of L) {
    const A = G.A[id]; if (!A || n <= 0 || trabaSalir(G, id)) continue; const R = alcance(G, id), van = [A.k, ...Object.keys(R).filter((k) => !G.T[k].a)], chico = cuantas(A.E) < 5, P = A.plan && G.T[A.plan.a].d === t ? A.plan : null;
    // cuánto falta desde cada lugar hasta la punta de lanza
    const d = {}; if (P) { d[P.a] = 0; const Q = [P.a]; while (Q.length) { const k = Q.shift(); for (const [x, mar] of VEC[k]) if (G.T[x].d === t && d[x] == null && (!mar || cruza(G, x, A.E, t))) { d[x] = d[k] + 1; Q.push(x); } } }
    const vale = (k) => 1.3 * pasaP(k, id) + (P && d[k] != null ? 7 / (1 + d[k]) : 0) + (chico ? 1.7 * Math.min(cupo(G, k), PLAZAS - cuantas(A.E)) : 0) - 0.3 * (R[k] ?? 0) + (k === A.k ? 0.5 : 0); const b = van.sort((x, y) => vale(y) - vale(x))[0];
    if (pasaP(b, id)) cubre.add(b); if (b !== A.k) { _deja(G, t, id); if (marchar(G, id, b, t)) n--; }
  }
  if (X.junta) return; const C = _caja(G, t), E1 = ejercitos(G, t), W = { ...W0, flo: 0 };
  for (const id of E1) { const A = G.A[id]; if (A.plan?.mar && !cruza(G, A.k, A.E, t) && DATO[A.k].costa) C.recl(A.k, 'flo', true); if (G.turno >= 3 && rnd() < 0.35) C.recl(A.k, 'uni', true); while (C.uno(A.k, W, true)); }
  // un ejército más, si hay puesto y con qué
  if (E1.length < topeEj(G, t) && X.r[0] >= 8 && X.r[1] >= 6) { const k = S.filter((q) => !G.T[q].a).sort((a, b) => cupo(G, b) + 2 * !!frente(G, b, t) + enGuar(G, b) - cupo(G, a) - 2 * !!frente(G, a, t) - enGuar(G, a))[0]; if (k) { if (enGuar(G, k) < 2) C.uno(k, W, false); if (enGuar(G, k) >= 2 && formar(G, k, t)) while (C.uno(k, W, true)); } }
  if (X.r[0] > 14) for (const k of S) if (frente(G, k, t)) C.uno(k, { inf: 4, art: 1, tan: 1 }, false, 5);
}

/* -------------------------------------------------- condiciones de batalla */

/** Un número fijo para ese territorio en ese turno: lo que ves antes de atacar es lo que te toca. */
const azar = (G, k) => { let h = 2166136261 ^ (G.turno * 7919); for (const c of k + 'cielo') h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
/** Hora y tiempo que hay este turno en un territorio (null: los de siempre del mapa). */
export const cieloDe = (G, k) => { const L = CLIMA[DATO[k].t]; return cieloPara(L[azar(G, k) % L.length], mapaDe(k, G)); };

/** Los puntos de los mapas llevan nombres de Magallanes; en el resto del mundo van sin apellido. */
const NOMBRES = { 'Faro San Isidro': 'Faro', 'Vivero de bioacero': 'Vivero', 'Datacenter Austral': 'Datacenter', 'Muelle Hambre': 'Muelle', 'Refugio Las Torres': 'Refugio', 'Datacenter Glaciar': 'Datacenter', 'Zona Franca': 'Depósitos', 'Datacenter Sur': 'Datacenter' };

/** Con qué arranca la batalla si la peleás vos: { map, team, rival, cond, P: líneas para mostrar }. */
export function condiciones(G, B) {
  const yo = G.yo, du = defiende(B), el = B.por === yo ? du : B.por, tl = B.contra === ANA ? (G.T[B.a].cayo ? { sinCaudillo: true } : { caudillo: B.a }) : {};
  if (B.golpe) return { map: 'fortaleza', team: yo, rival: el, skill: G.skill, size: G.size, cond: { mundo: true, fort: B.contra, sab: lim(1.15 - 0.04 * B.D.inf, 0.88, 1.12) } };
  return { map: B.mapa, team: yo, rival: el, skill: G.skill, size: G.size, cond: { mundo: true, ejercito: { [B.por]: copia(B.E), [du]: copia(B.D) }, defiende: du, ...tl, gracia: 60, cielo: cieloDe(G, B.a), vuelta: !!((azar(G, B.a) >>> 9) & 1), nombres: NOMBRES } };
}
/** Para los simuladores: jugar una facción como la juega la computadora. */
export const _ia = { prepara: _prepara, ataque: _ataque, reparte: _reparte };
