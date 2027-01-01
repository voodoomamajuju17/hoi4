/** Las leyes de cada facción. Es el único lugar del núcleo donde se escribe una sigla. La lista no va congelada: las pruebas le suman la suya. */
import { COMUN } from './comun.js';
import APF from './APF.js';
import ASC from './ASC.js';
import EFE from './EFE.js';
import FCU from './FCU.js';
import HSN from './HSN.js';
import NAS from './NAS.js';
import NRE from './NRE.js';
import SHD from './SHD.js';
import ZAL from './ZAL.js';
import ZJP from './ZJP.js';

export const LEYES = { APF, ASC, EFE, FCU, HSN, NAS, NRE, SHD, ZAL, ZJP };
/** La ley de una facción; una sigla que no está juega con la de todas. */
export const leyDe = (fac) => (Object.hasOwn(LEYES, fac) ? LEYES[fac] : COMUN);
