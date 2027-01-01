/**
 * Las tiras de fotos de una facción, que bajan con ella: public/img/XXX.webp, la tropa, y XXX_e.webp, sus diez edificios en el orden de TIPOS (las saca tools/edificios/tira.cjs).
 *   traeFotos(facs)       las pide, para que estén cuando se abra el panel; lo llama src/surtido.js con las que juegan
 *   lugarEdi(fac, k)      qué lugar de la tira es ese edificio, o -1: el pueblo no es de ninguna, y mientras la tira no haya bajado (o si no baja) va el dibujo de iconos.js
 *   lugarPropio(fac, k)   lo mismo, en XXX_p.webp, de los que esa facción sólo tiene con sus reglas (`propio.modelos`): [lugar, de cuántos, 'p'], o null. La tira baja sólo con el modo
 *                         y en XXX_u.webp, los retratos de sus unidades (`propio.unidades`), que saca `retrato.cjs --suyas`: [lugar, de cuántos, 'u']
 */
import { TIPOS, UNIDADES } from '../nucleo/datos.js';
import { FACCIONES } from '../facciones/index.js';
import { LUGARES } from './fichas.js';

const DEL_MODO = [['p', 'modelos'], ['u', 'unidades']], YA = new Set();                                // las que ya tienen la tira de edificios
export function traeFotos(facs, propias = false) { for (const f of facs) { new Image().src = `img/${f}.webp`; for (const q of ['e', ...(propias ? DEL_MODO.filter(([, k]) => FACCIONES[f]?.propio?.[k]?.length).map(([q]) => q) : [])]) { const i = new Image(); i.onload = () => YA.add(q === 'e' ? f : `${f}_${q}`); i.src = `img/${f}_${q}.webp`; } } }
/** Cuántas tiras de edificios bajaron: cambia cuando llega una. */
export const bajadas = () => YA.size;
export const lugarEdi = (fac, k) => { const n = TIPOS.indexOf(k) - UNIDADES; return n >= 0 && n < LUGARES && YA.has(fac) ? n : -1; };
export const lugarPropio = (fac, k) => { for (const [q, c] of DEL_MODO) { const L = FACCIONES[fac]?.propio?.[c], n = L ? L.indexOf(k) : -1; if (n >= 0 && YA.has(`${fac}_${q}`)) return [n, L.length, q]; } return null; };
