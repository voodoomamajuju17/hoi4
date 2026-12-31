/**
 * Los campos en que se juega, con palabras: el nombre, cómo se lo nombra en medio de una frase y qué es, en un renglón. Sin DOM.
 * Cuáles hay lo dice nucleo/mapas.js; acá va lo que lee la persona en el inicio, en la lista de partidas y en el final. Uno nuevo sin renglón acá sale igual, con su nombre solo.
 * El renglón del Estrecho dice lo que hay hoy: pesca y cruce. Cuando haya barcos de guerra, se cambia su `que` y nada más.
 */
import { MAPAS, claveDe } from '../nucleo/mapas.js';

const DICE = {
  estepa: { el: 'la Estepa', f: 1, que: 'Tierra firme: a los cinco pueblos se llega a pie.' },
  estrecho: { el: 'el Estrecho', f: 0, que: 'Costa y mar. Con un Astillero se pesca y la tropa cruza al faro, en una isla.' },
};
/** clave → { k, n: «El Estrecho», el: «el Estrecho», f: 1 si es «la», que } */
export const LUGAR = Object.fromEntries(Object.keys(MAPAS).map((k) => [k, { k, n: MAPAS[k].n, el: MAPAS[k].n, f: 0, que: '', ...DICE[k] }]));
export const LUGARES = Object.keys(LUGAR), DE_SIEMPRE = claveDe();
/** ¿Es la clave de un campo que hay? Lo que viene de la dirección, de la memoria o de un texto pegado puede ser cualquier cosa. */
export const esLugar = (k) => typeof k === 'string' && Object.hasOwn(LUGAR, k);
/** El de un mapa armado: la Estepa no trae `clave`. */
export const lugarDe = (mapa) => LUGAR[esLugar(mapa?.clave) ? mapa.clave : DE_SIEMPRE];
/** En cuál se jugó una partida guardada, o null si acá no lo hay. Las de antes de que hubiera dos no lo dicen: son de la Estepa. */
export const lugarDeCab = (cab) => (cab.cual == null ? DE_SIEMPRE : esLugar(cab.cual) ? cab.cual : null);
