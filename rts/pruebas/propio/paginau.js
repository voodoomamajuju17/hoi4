/** El juego entero con los edificios únicos puestos en las diez, aunque su ley todavía no los traiga: los renglones son los de filas.mjs, y las palabras las de palabras.mjs. La que ya los tiene, con lo suyo. Lo arma servir.mjs para edificio.mjs. */
import { FILAS } from './filas.mjs'; import { conPalabras } from './palabras.mjs'; import { LEYES } from '../../src/nucleo/propio/index.js'; import { congela } from '../../src/nucleo/propio/comun.js'; import { FACCIONES } from '../../src/facciones/index.js';
for (const s in FILAS) { LEYES[s] = congela({ ...LEYES[`${s}U`], clave: s }); Object.assign(FACCIONES[s], conPalabras(FACCIONES[s], s)); }
import('../../src/main.js');
