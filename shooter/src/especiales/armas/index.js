// Generado por tools/especiales.mjs
import EFE from './EFE.js';
import FCU from './FCU.js';
import { registra } from '../../audio/especiales.js';
/** Las armas especiales, por facción. */
export const ESPECIAL = { EFE, FCU };
for (const k in ESPECIAL) if (ESPECIAL[k].sonidos) registra(ESPECIAL[k].sonidos);
