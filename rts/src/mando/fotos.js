/**
 * Las tiras de fotos de una facción, que bajan con ella: public/img/XXX.webp, la tropa, y XXX_e.webp, sus diez edificios en el orden de TIPOS (las saca tools/edificios/tira.cjs).
 *   traeFotos(facs)       las pide, para que estén cuando se abra el panel; lo llama src/surtido.js con las que juegan
 *   lugarEdi(fac, k)      qué lugar de la tira es ese edificio, o -1: el pueblo no es de ninguna, y mientras la tira no haya bajado (o si no baja) va el dibujo de iconos.js
 */
import { TIPOS, UNIDADES } from '../nucleo/datos.js';
import { LUGARES } from './fichas.js';

const YA = new Set();                                // las que ya tienen la tira de edificios
export function traeFotos(facs) { for (const f of facs) { new Image().src = `img/${f}.webp`; const i = new Image(); i.onload = () => YA.add(f); i.src = `img/${f}_e.webp`; } }
export const lugarEdi = (fac, k) => { const n = TIPOS.indexOf(k) - UNIDADES; return n >= 0 && n < LUGARES && YA.has(fac) ? n : -1; };
