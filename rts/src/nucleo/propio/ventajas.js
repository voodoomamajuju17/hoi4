/**
 * Lo que cada facción hace mejor: los números de las diez, juntos, en `TABLA`. Están siempre puestos y no hay que tocar nada: el poder (la W) y la unidad única van aparte, en la ley de cada una. Por qué son éstos: plan/facciones/FACCIONES.md, parte 2; lo medido y cada valor que se probó: EQUILIBRIO.md.
 * A ninguna le falta nada: esto sólo multiplica lo de tablas.js. El que escribe la ley de una pone `ventaja: VENTAJA.XXX`, y si tiene `da`, `da: SOLAS.XXX.da`; mientras llame a `COMUN.cosa` y a `COMUN.segundo`, el resto sale solo.
 * Quién lee cada cosa: `vida` y `grado`, partida.js · `pega`, combate.js · `anda`, reglas.js (es el `freno` con el que arranca cada vuelta: el que frena o apura multiplica) · `precio tarda et entra regala`, la ley común · `trueque`, ordenes.js
 * La llevan puesta las diez de index.js. Para medirla sola, sin el poder, `node tools/cruces.mjs NAS+solo=1 COMUN`.
 */
import { REC, TIPOS, UNI, EDI, MEJORAS } from '../datos.js';
import { COMUN, congela } from './comun.js';

const PIE = ['fus', 'at', 'aer'], RUEDA = ['exp', 'tan', 'art', 'bes'], TIERRA = [...PIE, ...RUEDA], TROPA = [...TIERRA, 'nav'], DEFENSA = ['nido', 'canon', 'anti'], OBRA = Object.keys(EDI), SUBE = Object.keys(MEJORAS);
const BARCO = ['esc', 'sub', 'cru'];         // los de guerra (plan/AGUA.md, parte 9). Lo de tierra no sube al barco: por eso TROPA se escribe a mano y no sale de «todo lo que tiene arma»
// La única de cada una, su edificio único y lo que saca se suman a mano donde les toca (CONTRATO.md, 19.2 y 22): lo que no está en ningún renglón no lleva la ventaja, y eso lo mira pruebas/propio/ventajas.mjs
// De lo de los edificios únicos: la Pieza gigante sube de grado como la tropa de NRE, y el Nido escondido de APF se levanta rápido, como todo lo suyo (OBRA son todos). El resto no lleva nada: sus números ya son los de ellos. Los marines, a propósito, tampoco la contra de tierra de HSN (EDIFICIOS.md, parte 3)
const por = (L, v) => Object.fromEntries(L.map((k) => [k, v]));

/**
 * `vida pega anda`: por cuánto, para cada uno · `grado`: { a quién: [uno, dos] }, con cuántas veces lo que cuesta sube · `precio tarda`: por cuánto; valen también `etapa` y las mejoras · `et`: desde qué etapa · `da`: lo que da por segundo un pueblo suyo
 * `entra`: por segundo, sin hacer nada · `regala`: cada cuántos segundos le sale un obrero gratis · `trueque`: cuánto recibe por TRUEQUE.da
 * `general`: por cuánto quiere cada cosa la computadora (ver MANERA y `caracter`, en estratega.js), para que use lo que tiene · `etapas`: lo que quiere en una etapa y no en las otras, entero: `{ 2: { mezcla, reparto } }` (ver MEZCLA y REPARTO, ahí mismo)
 */
export const TABLA = {
  EFE: { vida: por(['tan'], 1.3), grado: por(['tan'], [1, 3]), general: { gusta: { tan: 1.6, fus: 0.6, at: 0.8, exp: 0.6 } } },
  ASC: { regala: 150, vida: por(DEFENSA, 1.25), pega: por(DEFENSA, 1.25), general: { cadaDef: 0.5, tPon: 0.7 } },
  FCU: { precio: { ...por(SUBE, 0.98), etapa: 0.98 }, da: 0.4, trueque: 75, general: { armas0: 0.7 } },
  ZJP: { anda: por([...RUEDA, 'ash'], 1.15), vida: por([...RUEDA, 'ash'], 1.1), general: { gusta: { exp: 1.3, tan: 1.5, art: 1.2, fus: 0.8 } } },
  NRE: { pega: por(['art'], 1.5), grado: por([...TROPA, 'tes', 'gig'], [1, 3]), general: { gusta: { art: 1.3 } } },
  ZAL: { vida: por(PIE, 1.2), anda: { obr: 1.17 }, general: { gusta: { fus: 1.5, at: 1.3, exp: 0.5, tan: 0.8 } } },
  NAS: { et: { pista: 2, nav: 2 }, precio: { pista: 0.5, nav: 0.7 }, vida: { nav: 1.25 }, general: { gusta: { nav: 1.5 } }, etapas: { 2: { mezcla: { fus: 3, at: 2.2, exp: 1.2, tan: 3, nav: 0.6 } } } },
  SHD: { precio: por([...TROPA, 'jia'], 0.9), anda: por([...TROPA, 'jia'], 1.1) },
  APF: { tarda: { ...por(OBRA, 0.75), obr: 0.92 }, general: { obr: 1.08 } },
  HSN: { entra: { c: 0.3, h: 0.3, l: 0 }, vida: { ...por([...TIERRA, 'ctn'], 0.93), ...por(BARCO, 1.2) }, pega: por(BARCO, 1.15) },
};

/** Como lo lee el núcleo: lo que se mira en cada paso, por tipo y con el 1 puesto; lo demás, por nombre. */
const arma = ({ vida, pega, anda, grado, precio = {}, tarda = {}, et = {}, entra = null, regala = 0, trueque = null }) => {
  for (const o of [vida, pega, anda, grado]) for (const k in o ?? {}) if (!TIPOS.includes(k)) throw new Error(`ventajas: no hay ningún ${k}`); for (const o of [precio, tarda, et]) for (const k in o) if (!UNI[k] && !EDI[k] && !MEJORAS[k] && k !== 'etapa') throw new Error(`ventajas: no hay ningún ${k}`);
  const lista = (o, si) => TIPOS.map((k) => o?.[k] ?? si); return { vida: lista(vida, 1), pega: lista(pega, 1), anda: lista(anda, 1), grado: TIPOS.map((k) => (grado?.[k] ? { uno: grado[k][0], dos: grado[k][1] } : null)), precio, tarda, et, entra: entra && REC.map((k) => [k, entra[k]]).filter(([, n]) => n > 0), regala, trueque };
};
/** El general de siempre con el gusto corrido: se multiplica lo que le tocó en el sorteo, así sigue habiendo uno distinto en cada partida. Se la llama en cada etapa: la cuenta va siempre contra lo del principio. */
const corre = (v, f) => (typeof v === 'number' ? v * f : Array.isArray(v) ? v.map((x) => x * f) : { ...v, ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, (v[k] ?? 1) * x])) });
const manera = (general = {}, etapas = {}) => (E) => { const m0 = (E.suyo.antes ??= { ...E.m }); return { ...Object.fromEntries(Object.entries(general).map(([k, f]) => [k, corre(m0[k], f)])), ...etapas[E.P.eco[E.bando].et] }; };

/** La ley común con un renglón como los de la tabla, y nada más. */
export const ley = (clave, { da = COMUN.da, general, etapas, ...V }) => congela({ ...COMUN, clave, da, ventaja: arma(V), ia: { ...COMUN.ia, manera: general || etapas ? manera(general, etapas) : null } });
/** Las diez, con su ventaja sola. */
export const SOLAS = Object.freeze(Object.fromEntries(Object.entries(TABLA).map(([k, V]) => [k, ley(k, V)])));
export const VENTAJA = Object.freeze(Object.fromEntries(Object.entries(SOLAS).map(([k, L]) => [k, L.ventaja])));
