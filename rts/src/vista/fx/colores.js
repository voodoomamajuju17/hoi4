/** Colores que comparten las marcas y los efectos, en lineal: los tres recursos y lo propio, lo ajeno y lo de nadie (que se deciden en bandos.js). */
import * as THREE from 'three';
import { MARCA, deQuien } from './bandos.js';

export const lineal = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Comida, chatarra y litio. En hexadecimal, por si alguien los quiere en la pantalla. */
export const REC_HEX = { c: '#f0c659', h: '#e08a55', l: '#7fdcf2' };
export const REC_COLOR = Object.fromEntries(Object.entries(REC_HEX).map(([k, v]) => [k, lineal(v)]));
const DE = Object.fromEntries(Object.entries(MARCA).map(([k, v]) => [k, lineal(v)]));
/** El color con el que se marca lo de `bando` a quien juega con `yo`. `bando` 2 es de nadie. */
export const colorDe = (bando, yo) => DE[deQuien(bando, yo)];
