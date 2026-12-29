// Generado por tools/especiales.mjs
import APF from './APF.js';
import ASC from './ASC.js';
import EFE from './EFE.js';
import FCU from './FCU.js';
import HSN from './HSN.js';
import NAS from './NAS.js';
import NRE from './NRE.js';
import SHD from './SHD.js';
import ZAL from './ZAL.js';
import ZAN from './ZAN.js';
import ZJP from './ZJP.js';
import ZWB from './ZWB.js';
import ZWE from './ZWE.js';
import ZWI from './ZWI.js';
import ZWM from './ZWM.js';
import { registra } from '../../audio/especiales.js';
/** Las armas especiales, por facción. */
export const ESPECIAL = { APF, ASC, EFE, FCU, HSN, NAS, NRE, SHD, ZAL, ZAN, ZJP, ZWB, ZWE, ZWI, ZWM };
for (const k in ESPECIAL) if (ESPECIAL[k].sonidos) registra(ESPECIAL[k].sonidos);
