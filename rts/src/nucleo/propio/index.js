/** Las leyes de cada facción. Es el único lugar del núcleo donde se escribe una sigla. La lista no va congelada: las pruebas le suman la suya. */
import { COMUN } from './comun.js';
import ASC from './ASC.js';
import FCU from './FCU.js';
import NAS from './NAS.js';
import ZJP from './ZJP.js';

export const LEYES = { ASC, FCU, NAS, ZJP };
/** La ley de una facción; la que todavía no tiene la suya juega con la de todas. */
export const leyDe = (fac) => (Object.hasOwn(LEYES, fac) ? LEYES[fac] : COMUN);
