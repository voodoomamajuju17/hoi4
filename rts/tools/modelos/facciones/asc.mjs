/** La Comuna: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs. */
import { leer } from '../leer.mjs';
export const OBRERO = { cuerpo: 'asalto', pantalon: [0.1, 0.12, 0.17], lona: [0.35, 0.37, 0.4] };
/** El Centinela III del shooter, tal cual. */
export const BESTIA = null;
/** La Vigía, del mod: seis patas, torreta con dos caños. Los campos, en ../convertir.mjs. */
export const UNICA = { k: 'vig', arma: () => leer('mod:ASC_mecanizada@5.6'), piezas: { casco: 'chassis', torre: 'torreta', canon: 'elevacion', culata: 'retroceso0', retros: ['retroceso1'], boca: [['pulso0', 0, 0, 0.1], ['pulso1', 0, 0, -0.82]], paso: 0.1 }, tex: 'exp', meta: [2500, 1000] };
