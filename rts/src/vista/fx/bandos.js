/**
 * Quién es quién, en un solo lugar: con qué color se marca lo propio, lo ajeno y lo de nadie en barras, aros, tomas y radar. Sin three: lo usa también el mando.
 * Va por DUEÑO y no por facción: lo tuyo es verde y lo del otro rojo, juegues con quien juegues. También las trazadoras y las bengalas. El color de la facción queda en uniformes, techos y banderas.
 *
 * El tono solo no alcanza (uno de cada doce varones no separa rojo de verde), así que lo ajeno lleva siempre otra señal más:
 *   barras   filo claro (FILO) alrededor y sin celdas; las propias van partidas en celdas, con filo oscuro
 *   aros     cortados y con las puntas hacia adentro, como una mira; los propios, enteros
 *   radar    filo claro alrededor del punto, o la forma que elija quien lo dibuja
 */
export const MARCA = { propio: '#8cff4a', ajeno: '#ff5136', nadie: '#d9cfb4' };
/** Alrededor de lo ajeno. Claro, para que se despegue del fondo aunque el rojo se vea oscuro. */
export const FILO = '#fff0e2';
/** Los demás colores del mando: claro, lo propio bajo el mouse o lo neutro que se elige; ámbar y naranja, lo propio lastimado, poco y mucho; celeste, lo que se fabrica. */
export const TONO = { claro: '#e9ffd6', ambar: '#ffc53d', naranja: '#ff9a2e', celeste: '#7fe6ff' };
/** Con qué nombre los pide lo propio de cada facción, en el campo y en el radar. */
export const TINTE = { mio: MARCA.propio, suyo: MARCA.ajeno, ...TONO, gris: '#8a8f94' };

/** 'propio' | 'ajeno' | 'nadie'. `yo`: el bando de la persona; -1, el que sólo mira: se le muestra como propio el 0. */
export const deQuien = (bando, yo = 0) => (bando !== 0 && bando !== 1 ? 'nadie' : bando === Math.max(0, yo) ? 'propio' : 'ajeno');
/** El color, en hexadecimal, con que se marca algo de `bando` para quien juega con `yo`. */
export const marcaDe = (bando, yo = 0) => MARCA[deQuien(bando, yo)];
