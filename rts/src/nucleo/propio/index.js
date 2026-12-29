/** Las leyes de cada facción. Es el único lugar del núcleo donde se escribe una sigla. La lista no va congelada: las pruebas le suman la suya. */
import { COMUN } from './comun.js';

export const LEYES = {};
/** La ley de una facción; la que todavía no tiene la suya juega con la de todas. */
export const leyDe = (fac) => (Object.hasOwn(LEYES, fac) ? LEYES[fac] : COMUN);
