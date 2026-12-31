/**
 * EJÉRCITOS — qué lleva cada bando y qué le queda después. Reglas puras: nada de esto toca la pantalla ni la batalla.
 *   `gen` = { id, n, ras } es el general que lo manda, si tiene: lo que suma sale de efecto().
 *   Un ejército es { inf, mot, tan, art, avi, flo, uni }: hasta PLAZAS unidades. `uni` es la bestia de cada facción: una sola. El que defiende suma { bun, aa }, que no ocupan lugar.
 *   aCampo()  convierte dos ejércitos en lo que hay en el mapa: refuerzos, vehículos con repuestos contados, artillería, obras
 *   bajas()   dice qué sobrevive de cada uno según cómo terminó la batalla
 *   chance()  estima quién gana sin pelear; está ajustada con batallas de bots
 */
import { efecto, presencia } from '../facciones/generales.js';

const lim = (x, a, b) => Math.max(a, Math.min(b, x));
/** Cuántas unidades entran en un ejército. Lo elige el jugador, de 8 a 20: cada modo guarda el suyo y lo pone con ponPlazas() al entrar. */
export const MIN_PLAZAS = 8, MAX_PLAZAS = 20, BASE = 60;
export let PLAZAS = MIN_PLAZAS;
export const UNIDADES = {
  inf: { n: 'Infantería', uno: 'una de infantería', max: 8, d: '35 refuerzos' },
  mot: { n: 'Motorizada', uno: 'una motorizada', max: 4, d: '15 refuerzos y un explorador, con otro de repuesto' },
  tan: { n: 'Blindados', uno: 'una de blindados', max: 6, d: 'Un tanque y otro de repuesto' },
  art: { n: 'Artillería', uno: 'una de artillería', max: 3, d: 'Atacando, 4 andanadas. Defendiendo, un obús fijo' },
  avi: { n: 'Aviación', uno: 'una de aviación', max: 2, d: '20 refuerzos, un avión y una nave de apoyo, con sus repuestos' },
  flo: { n: 'Flota', uno: 'una flota', max: 2, d: '5 andanadas pesadas desde el mar. Solo en la costa' },
  uni: { n: 'Unidad única', uno: 'la unidad única', max: 1, d: '40 refuerzos y la bestia de la facción, que entra con la batalla empezada' },
};
export const OBRAS = {
  bun: { n: 'Búnkeres', uno: 'un búnker', max: 3, d: 'Un búnker con su trinchera, y 20 refuerzos' },
  aa: { n: 'Antiaéreos', uno: 'un antiaéreo', max: 2, d: 'Un antiaéreo fijo junto a un punto' },
};
export const TODO = { ...UNIDADES, ...OBRAS };
/** Cuántas de cada una con el límite en 8 y con el límite en 20: en el medio, a prorrata. */
const HASTA = { inf: [8, 20], mot: [4, 8], tan: [6, 12], art: [3, 6], avi: [2, 4], flo: [2, 4], uni: [1, 1] };
export function ponPlazas(n) {
  PLAZAS = lim(Math.round(+n || MIN_PLAZAS), MIN_PLAZAS, MAX_PLAZAS); const k = (PLAZAS - MIN_PLAZAS) / (MAX_PLAZAS - MIN_PLAZAS);
  for (const u in HASTA) UNIDADES[u].max = Math.round(HASTA[u][0] + (HASTA[u][1] - HASTA[u][0]) * k); return PLAZAS;
}
const U = Object.keys(UNIDADES), O = Object.keys(OBRAS);
/** Mapas con salida al mar, y mapas donde entran las naves. */
export const COSTA = new Set(['estrecho', 'punta', 'puerto', 'cap_EFE', 'cap_FCU', 'cap_HSN', 'cap_ZJP', 'cap_APF', 'cap_ZAL']), CON_NAVE = new Set(['estrecho', 'paso', 'desierto', 'selva', 'estepa']);

export const vacio = () => Object.fromEntries([...U, ...O].map((k) => [k, 0]));
export const copia = (E) => ({ ...vacio(), ...E });
export const tropa = (E) => Object.fromEntries(U.map((k) => [k, E?.[k] ?? 0]));
export const cuantas = (E) => U.reduce((n, k) => n + (E?.[k] ?? 0), 0);
export const suma = (a, b) => { const r = vacio(); for (const k in r) r[k] = (a?.[k] ?? 0) + (b?.[k] ?? 0); return r; };
/** ¿Se le puede sumar una unidad (o una obra) más a este ejército en este mapa? */
export function cabe(E, k, mapa = null) {
  if ((E[k] ?? 0) >= TODO[k].max || (k === 'flo' && mapa && !COSTA.has(mapa)) || (k === 'uni' && mapa === 'fortaleza')) return false;
  return O.includes(k) || cuantas(E) < PLAZAS;
}
/** Le saca a un ejército lo que no entra en el límite de ahora: primero lo que se pasa de cada tipo, después lo que más hay. */
export function recorta(E) {
  const q = copia(E); for (const u of U) q[u] = Math.min(q[u], UNIDADES[u].max);
  while (cuantas(q) > PLAZAS) { const u = U.filter((x) => q[x]).sort((a, b) => q[b] / UNIDADES[b].max - q[a] / UNIDADES[a].max)[0]; q[u]--; } return q;
}
/** El mismo ejército, a la medida del límite: con lugar para 16, el doble de cada cosa. */
export function escala(E, k = PLAZAS / MIN_PLAZAS) {
  if (k <= 1) return recorta(E); const q = copia(E), n = Math.min(PLAZAS, Math.round(cuantas(E) * k)); for (const u of U) q[u] = u === 'uni' ? E[u] ?? 0 : Math.min(UNIDADES[u].max, Math.floor((E[u] ?? 0) * k));
  while (cuantas(q) < n && q.inf < UNIDADES.inf.max) q.inf++; return recorta(q);
}
/** «3 de infantería, 1 de blindados y 2 búnkeres». */
export function enPalabras(E) {
  const N = { inf: 'de infantería', mot: 'motorizada', tan: 'de blindados', art: 'de artillería', avi: 'de aviación', flo: 'flota', uni: 'unidad única', bun: 'búnker', aa: 'antiaéreo' }, P = { mot: 'motorizadas', flo: 'flotas', bun: 'búnkeres', aa: 'antiaéreos' };
  const L = [...U, ...O].filter((k) => E?.[k]).map((k) => `${E[k]} ${E[k] > 1 ? P[k] ?? N[k] : N[k]}`); return L.length ? L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0] : 'nada';
}

/** Los refuerzos que suma la base del que defiende, según su nivel. */
export const PUESTO = [0, 20, 40, 60];
export const refuerzos = (E, defiende = false) => BASE + 35 * (E.inf ?? 0) + 15 * (E.mot ?? 0) + 20 * (E.avi ?? 0) + (E.uni ? 40 : 0) + (E.ref ?? 0) + (defiende ? 20 * (E.bun ?? 0) + PUESTO[E.base ?? 0] : 0);

/**
 * Lo que hay en el campo. `E` = { [bando]: ejército }, `defiende` el bando que está en su casa (o null si es un encuentro).
 * Por bando: tickets; campo { tanque, explorador, nave, avion } a la vez; vidas de cada uno; art y mar, andanadas; obras { bun, aa, obus }.
 */
export function aCampo(E, mapa, defiende = null) {
  const R = {};
  for (const t in E) {
    const e = E[t], d = t === defiende, nave = CON_NAVE.has(mapa) && e.avi ? 1 : 0, g = e.gen ? efecto(e.gen, e, mapa, d) : { ref: 0, art: 0, mar: 0, tan: 0, avi: 0, ala: 0 }, av = Math.min(2, Math.max(e.avi ?? 0, g.ala));
    R[t] = {
      tickets: refuerzos(e, d) + g.ref, gen: e.gen ?? null,
      campo: { tanque: Math.min(6, e.tan ?? 0, 4 + Math.max(0, Math.floor(((e.tan ?? 0) - 4) / 3))), explorador: Math.min(3, e.mot ?? 0), nave, avion: av, bestia: e.uni ? 1 : 0 },
      vidas: { tanque: 2 * (e.tan ?? 0) + g.tan, explorador: 2 * (e.mot ?? 0), nave: nave * 2 * (e.avi ?? 0), avion: 2 * (e.avi ?? 0) + (av ? g.avi : 0), bestia: e.uni ? 1 : 0 },
      art: 4 * (d && !mapa.startsWith('cap_') ? Math.max(0, (e.art ?? 0) - 3) : e.art ?? 0) + g.art, mar: (COSTA.has(mapa) ? 5 * (e.flo ?? 0) : 0) + g.mar,        // en su capital no hay obuses: la artillería tira desde atrás
      obras: d ? { bun: e.bun ?? 0, aa: e.aa ?? 0, obus: Math.min(3, e.art ?? 0), base: e.base || 1 } : { bun: 0, aa: 0, obus: 0, base: 0 },
    };
  }
  return R;
}

/**
 * Qué queda de un ejército. r = { gana, resto: 0 a 1 de los refuerzos, vidas: { tanque, … } las que le quedaron, defiende, sinSalida }.
 * Los heridos vuelven: aun el que se queda sin refuerzos salva parte de la infantería, si tiene adónde irse.
 */
export function bajas(E, r) {
  if (r.sinSalida && !r.gana) return vacio();
  const q = copia(E), v = r.vidas ?? {}, f = lim(r.resto, 0, 1), sano = lim(0.42 + 0.68 * f, 0, 1);
  q.inf = Math.min(E.inf ?? 0, Math.round((E.inf ?? 0) * sano));
  // el que se queda con el campo remolca y arregla la mitad de lo que le rompieron
  const de = (n, k) => { const x = Math.min(2 * n, v[k] ?? 2 * n); return Math.min(n, Math.ceil((r.gana ? x + Math.floor((2 * n - x) / 2) : x) / 2)); };
  q.tan = de(E.tan ?? 0, 'tanque'); q.mot = Math.max(de(E.mot ?? 0, 'explorador'), Math.round((E.mot ?? 0) * sano * 0.5)); q.avi = de(E.avi ?? 0, 'avion');
  q.uni = E.uni && (v.bestia ?? 1) > 0 ? 1 : 0;
  if (r.gana) { if (r.defiende && v.obus != null) q.art = Math.min(E.art ?? 0, Math.max(v.obus, Math.ceil((E.art ?? 0) / 2))); }
  else q.art = r.defiende ? 0 : Math.floor(((E.art ?? 0) + 1) / 2);          // el que se va, deja cañones en el camino
  return q;
}

/* Cuánto pesa cada cosa en refuerzos equivalentes. Sale de comparar batallas de bots. */
const PESO = { tan: 56, mot: 8, avi: 18, art: 20, obus: 5, flo: 22, bun: 5, aa: 5, uni: 25 };
export function fuerza(E, mapa, defiende = false, contra = null) {
  let f = refuerzos(E, defiende); const p = PESO;
  f += p.tan * Math.min(E.tan ?? 0, 4) + p.tan * 0.4 * Math.max(0, (E.tan ?? 0) - 4) + p.mot * (E.mot ?? 0) + (E.uni ? p.uni : 0);
  f += p.avi * (E.avi ?? 0) * (E.alas ?? 1) * (contra?.aa ? 0.8 : 1);
  f += (defiende ? p.obus : p.art) * (E.art ?? 0) + (COSTA.has(mapa) ? p.flo * (E.flo ?? 0) : 0);
  if (defiende) f += p.bun * (E.bun ?? 0) + p.aa * (E.aa ?? 0) + 25;
  if (E.gen) { const g = efecto(E.gen, E, mapa, defiende); f += g.ref + 4 * g.art + 4.4 * g.mar + ((E.tan ?? 0) ? 20 : 0) * g.tan + 8 * g.avi + (E.avi ? 0 : 12 * g.ala) + presencia(E.gen); }
  return f;
}
/** Probabilidad de que gane A. `defiende`: 'A', 'B' o null. */
export function chance(A, B, mapa, defiende = null) {
  const a = fuerza(A, mapa, defiende === 'A', B), b = fuerza(B, mapa, defiende === 'B', A); return 1 / (1 + (b / a) ** 5);
}
/** Una batalla en la que el jugador no está. Devuelve { ganaA, A, B }, con lo que queda de cada uno. */
export function resolver(A, B, mapa, defiende = null, rnd = Math.random, sinSalida = {}) {
  const p = chance(A, B, mapa, defiende), ganaA = rnd() < p, q = ganaA ? p : 1 - p;
  const parte = (E, gana, d, sin) => {
    const resto = gana ? lim(0.1 + 0.6 * q + (rnd() - 0.5) * 0.3, 0.05, 0.85) : 0, de = (n) => { let v = 0; for (let i = 0; i < 2 * n; i++) v += rnd() < (gana ? 0.2 + 0.4 * resto : 0.28) ? 1 : 0; return v; };
    return bajas(E, { gana, resto, defiende: d, sinSalida: sin, vidas: { tanque: de(E.tan ?? 0), explorador: de(E.mot ?? 0), avion: de(E.avi ?? 0), bestia: E.uni && rnd() < (gana ? 0.72 : 0.4) ? 1 : 0 } });
  };
  return { ganaA, p, A: parte(A, ganaA, defiende === 'A', sinSalida.A), B: parte(B, !ganaA, defiende === 'B', sinSalida.B) };
}

/** Las batallas armadas del menú: [nombre, lo que hacés vos, vos, ellos]. */
export const ARMADAS = [
  ['Ataque parejo', 'atacar', { inf: 3, mot: 1, tan: 2, art: 1, avi: 1 }, { inf: 3, mot: 1, tan: 1, art: 1, bun: 2, aa: 1 }],
  ['Golpe blindado', 'atacar', { inf: 1, mot: 1, tan: 4, art: 1, avi: 1 }, { inf: 4, art: 1, bun: 2 }],
  ['Llegás sin tanques', 'atacar', { inf: 5, mot: 2, art: 1 }, { inf: 2, tan: 3, art: 1, aa: 1 }],
  ['Aguantar la posición', 'defender', { inf: 4, art: 2, bun: 3, aa: 1 }, { inf: 3, mot: 1, tan: 3, avi: 1 }],
  ['Desembarco', 'atacar', { inf: 4, tan: 1, avi: 1, flo: 2 }, { inf: 3, mot: 1, art: 2, bun: 2 }],
  ['Choque de columnas', 'encuentro', { inf: 2, mot: 2, tan: 3, avi: 1 }, { inf: 2, mot: 2, tan: 3, avi: 1 }],
  ['Duelo de bestias', 'encuentro', { inf: 4, mot: 1, tan: 1, avi: 1, uni: 1 }, { inf: 4, mot: 1, tan: 1, avi: 1, uni: 1 }],
];
