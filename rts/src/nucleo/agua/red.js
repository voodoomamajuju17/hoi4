/**
 * Los caminos de los barcos. Es la misma cuenta que la de tierra (nav.js), sobre otra grilla: donde hay agua honda se pasa y lo demás está cerrado.
 * `Nav` sabe de dos anchos y acá también son dos: la clase CHICO entra donde pasa cualquier barco (`hondo` 2 y 3) y la GRANDE sólo en lo más ancho (3).
 * Lo que tapa a uno no tapa al otro: un edificio en la orilla no toca esta red, y un Astillero la podrá cerrar con `cambia`, igual que en tierra.
 */
import { Nav } from '../nav.js';

export const CHICO = 0, GRANDE = 1;
/** La red de barcos de un mapa, o null si es seco. Sus `lugares` son los fondeaderos y lo que se junta en el mar: `tapa` avisa si algo los encierra. */
export function red(mapa) {
  const a = mapa.agua; if (!a) return null; const paso = new Uint8Array(a.hondo.length); for (let k = 0; k < paso.length; k++) paso[k] = 3 - Math.max(1, a.hondo[k]);
  return new Nav({ n: mapa.n, celda: mapa.celda, medio: mapa.medio, paso, bases: a.fondeaderos, pueblos: [], campos: a.campos });
}
