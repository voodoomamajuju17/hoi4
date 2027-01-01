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

/** Lo que cada facción pinta en el campo, por sigla: una clase que extiende `Vista` (piezas.js). La que no está, no pinta nada. La lista no va congelada: las pruebas le suman la suya. */
export const VISTAS = { APF, ASC, EFE, FCU, HSN, NAS, NRE, SHD, ZAL, ZJP };
