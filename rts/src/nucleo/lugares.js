/**
 * Dónde están los lugares que trae cada mapa para ocupar (qué hace cada uno, en ocupa.js). Se dice un solo lado, el de la izquierda; el otro es el reflejo exacto, y el que va en x = 0 es uno solo.
 * El que cae mal con esa semilla (una piedra, un monte) se corre un poco; si no hay caso, no va de ninguno de los dos lados. Ninguno queda a menos de LEJOS metros de una casa del arranque, ni encima de un camino, de lo que se junta, de un pueblo o de un monte.
 * `mira`: para dónde apunta el que tiene arco, en radianes (0 es +z, y un cuarto de vuelta es +x: hacia el otro lado).
 */
import { EDI, LADO, CELDA, OCUPA } from './datos.js';
import * as Cuentas from './cuentas.js';

export const LEJOS = 110;
const CUARTO = Math.PI / 2, PUEBLO = 14, CAMPO = 5, SUELTO = 2;   // metros que quedan libres hasta el medio de un pueblo (de más sobre su mitad) y hasta el borde de un campo, y lo que se separa de un camino
/** Las casas, donde pasa la pelea por los pueblos; los búnkers, en el camino a cada base; las trincheras, en campo abierto; la nave, una de cada lado del medio; la fortaleza, en el medio. */
const PONE = {   // por el nombre del mapa
  Estepa: [['casona', -121.5, 85.5, CUARTO], ['casona', -40.5, -133.5, CUARTO], ['bunker', -118.5, 16.5, CUARTO], ['trinchera', -66, 54, CUARTO], ['caida', -48, -63, 0.9], ['fortin', 0, 57, 0]],
  // con el mar al norte: la nave es un barco encallado en la playa de la bahía, y la fortaleza mira al agua, en la cabecera del muelle: el caminito que baja le pasa pegado a la pared (el último número es lo que se separa de un camino: menos de cero, lo pisa apenas con una esquina)
  'El Estrecho': [['casona', -121.5, 85.5, CUARTO], ['casona', -40.5, 139.5, CUARTO], ['bunker', -118.5, 16.5, CUARTO], ['trinchera', -66, 54, CUARTO], ['caida', -57, -45, 1.75, -1], ['fortin', 0, -21, Math.PI, -2]],
};

function bien(M, k, x, z, ya, suelto = SUELTO) {
  const n = M.n, m = M.medio, l = LADO[k], h = (l * CELDA) / 2; if (M.bases.some((b) => Cuentas.hypot(b.x - x, b.z - z) < LEJOS + h + 9)) return false;
  for (const s of x ? [1, -1] : [1]) {
    const X = s * x, i0 = Math.round((X + m) / CELDA - l / 2) - 1, j0 = Math.round((z + m) / CELDA - l / 2) - 1; let y0 = Infinity, y1 = -Infinity;
    for (let j = 0; j < l + 2; j++) for (let i = 0; i < l + 2; i++) { const q = (j0 + j) * n + i0 + i; const canto = !i || !j || i > l || j > l; if (M.paso[q] && !(canto && M.agua?.hondo[q])) return false; if (canto) continue; const y = M.alto(-m + (i0 + i + 0.5) * CELDA, -m + (j0 + j + 0.5) * CELDA); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (y1 - y0 > 3.6) return false;
    const borde = (p, r) => Cuentas.hypot(Math.max(0, Math.abs(p.x - X) - h), Math.max(0, Math.abs(p.z - z) - h)) < r;
    if (M.campos.some((c) => borde(c, c.r + CAMPO)) || M.pueblos.some((p) => Cuentas.hypot(p.x - X, p.z - z) < h + PUEBLO - 3) || (M.caminos ?? []).some((L) => L.some((p) => borde(p, L.ancho / 2 + suelto)))) return false;
  }
  return !ya.some((q) => Cuentas.hypot(q.x - x, q.z - z) < 24);
}
/** Los lugares de ese mapa: [{ k, x, z, mira }]. Se calcula una sola vez y queda en `mapa.lugares`; un mapa que no es de los del juego no trae ninguno. */
export function lugares(M) {
  if (M.lugares) return M.lugares; const L = []; if (!OCUPA.si || !Object.hasOwn(PONE, M.nombre ?? '')) return (M.lugares = L);
  for (const [k, x0, z0, mira, suelto] of PONE[M.nombre]) for (let q = 0; q < 40; q++) {
    const r = 1.1 * Math.sqrt(q), w = q * 2.4, x = x0 ? x0 + Math.round(r * Cuentas.sin(w)) * CELDA : 0, z = z0 + Math.round(r * Cuentas.cos(w)) * CELDA; if (!EDI[k] || !bien(M, k, x, z, L, suelto)) continue;
    if (x) L.push({ k, x, z, mira }, { k, x: -x, z, mira: -mira }); else L.push({ k, x: 0, z, mira }); break;
  }
  return (M.lugares = L);
}
