/**
 * Cómo se ve y se oye en el campo la unidad que es de una sola facción. Cada una lo dice en lo suyo, `propio.cosas.kib.campo` (src/facciones/XXX.js), y así nadie toca las tablas comunes de marcas.js, efectos.js ni sonido.js:
 *   como 'exp'   de cuál de las de todas toma lo que no diga; y con cuál se dibuja hasta que llegue su modelo (`propio.unidades`). La de a pie, 'fus'; la que vuela, 'nav'
 *   talle        { r, alto, barra, celdas }: para marcarla y acertarle con el mouse (TALLE, en marcas.js)
 *   cuerpo       { ma, ml, alto, boca, tam, … }: huella, polvo y explosión (CUERPO, en efectos.js). `huella: -1`, ninguna: la que camina. `oruga: true`, la huella del Tanque
 *   radio        ['exp', 1.1]: con qué radio contesta y a qué velocidad · motor 'exp': con qué motor anda: 'tan', 'exp' o 'fus', que son pasos
 *   tiro         'fusil', 'ametralla', 'canon', 'cohete'…: con qué se ve y se oye lo que tira · 'propio': ni una cosa ni la otra, lo hace su vista con el evento 'tiro'
 * No usa three: lo lee también el sonido.
 */
import { TIPOS, T, F, UNI, UNICAS, SACADAS } from '../nucleo/datos.js';
import { FACCIONES } from '../facciones/index.js';

/** Las que hoy puede tener una facción y no son de todas: las únicas, el Carguero y lo que sale de los edificios únicos. */
export const SUYAS = Object.freeze([...UNICAS, 'car', ...SACADAS]);
const DICE = {}; for (const f of Object.values(FACCIONES)) for (const [k, c] of Object.entries(f.propio?.cosas ?? {})) if (c.campo && UNI[k]) DICE[k] = { ...DICE[k], ...c.campo };
/** De cuál de las de todas toma lo que no dice. */
export const comoQuien = (k) => DICE[k]?.como ?? (F.inf[T[k]] ? 'fus' : F.min[T[k]] > 0 && F.v[T[k]] < 3 ? 'art' : F.clase[T[k]] === 2 ? 'nav' : 'exp');
/** Lo que dijo de eso, o undefined. */
export const suCampo = (k, q) => DICE[k]?.[q];
/** Una tabla por clave, con el renglón de cada una de las de una sola facción: el suyo encima del de la que se le parece. El que la tabla ya traía, si no dijo nada, queda. */
export const conSuyas = (tabla, q, arma = (v) => v) => { for (const k of SUYAS) { const d = suCampo(k, q); if (d) tabla[k] = Array.isArray(d) || typeof d !== 'object' ? d : arma({ ...tabla[comoQuien(k)], ...d }); else tabla[k] ??= tabla[comoQuien(k)]; } return tabla; };
/** Con qué lote de las ocho de siempre se dibuja ese tipo, si es de una sola facción y todavía no tiene modelo. */
export const prestado = (k) => TIPOS.indexOf(comoQuien(k));
