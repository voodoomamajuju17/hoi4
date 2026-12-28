/** Colores que comparten las marcas y los efectos, en lineal: los tres recursos y los de cada facción. */
import * as THREE from 'three';
import { COLORES } from '../modelos.js';

export const lineal = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Comida, chatarra y litio. En hexadecimal, por si alguien los quiere en la pantalla. */
export const REC_HEX = { c: '#f0c659', h: '#e08a55', l: '#7fdcf2' };
export const REC_COLOR = Object.fromEntries(Object.entries(REC_HEX).map(([k, v]) => [k, lineal(v)]));
/** El color con el que se marca a un bando. `bando` 2 es de nadie. */
const NADIE = lineal('#d9cfb4'), HECHOS = {};
export const delBando = (P, bando) => { const f = P?.bandos?.[bando]?.fac; return f ? (HECHOS[f] ??= lineal(COLORES[f] ?? 0xffffff)) : NADIE; };
