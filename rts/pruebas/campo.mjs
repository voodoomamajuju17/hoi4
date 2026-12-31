/** Mapas de prueba: campos planos con obstáculos puestos a mano. Cumplen el contrato de nucleo/mapa.js en lo que mira el núcleo. */
import { Azar } from '../src/nucleo/azar.js';
export function campo({ medio = 315, arma = null, nombre = 'prueba' } = {}) {
  const celda = 3, n = Math.round(2 * medio / celda), paso = new Uint8Array(n * n);
  const M = { nombre, medio, alto: () => 0, bases: [{ x: -medio + 60, z: 0 }, { x: medio - 60, z: 0 }], celda, n, paso, arboles: [], rocas: [], casas: [], caminos: [], trigo: [], campos: [], pueblos: [] };
  const pon = (x0, z0, x1, z1, v = 2) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -medio + (i + 0.5) * celda, z = -medio + (j + 0.5) * celda; if (x > x0 && x < x1 && z > z0 && z < z1) paso[j * n + i] = v; } };
  arma?.(pon, M); return M;
}
export const llano = () => campo({ nombre: 'llano' });
/** Un muro de lado a lado con un solo hueco, de una celda (3 m) si no se dice otra cosa. */
export const muro = (hueco = 3) => campo({ nombre: 'muro', arma: (pon) => { pon(-3, -400, 3, 400); pon(-3, 0, 3, hueco, 0); } });
/** Bosque, casas, un muro cortado y un corral sin salida: lo peor de todo junto. */
export function revuelto(semilla = 1) {
  return campo({ nombre: 'revuelto', arma: (pon, M) => {
    const A = new Azar(semilla);
    for (let q = 0; q < 240; q++) { const x = A.entre(-290, 290), z = A.entre(-290, 290); pon(x, z, x + 3, z + 3, A.num() < 0.6 ? 1 : 2); }
    for (let q = 0; q < 26; q++) { const x = A.entre(-230, 230), z = A.entre(-260, 260), a = A.entre(8, 22), l = A.entre(8, 22); pon(x, z, x + a, z + l); }
    pon(-20, -400, -14, 400); pon(-20, 10, -14, 16, 0); pon(-20, -150, -14, -138, 0); pon(-20, 170, -14, 173, 0);
    pon(60, 60, 110, 63); pon(60, 100, 110, 103); pon(107, 60, 110, 103);
    for (const b of M.bases) pon(b.x - 40, b.z - 40, b.x + 40, b.z + 40, 0);
  } });
}
/** Agua abierta para probar barcos: todo mar de x > `costa` para allá, y tierra pelada de ahí para acá. Sin `costa`, todo mar. Los bordes, honda: entran los dos calados. */
export function mar({ costa = -Infinity, medio = 315 } = {}) {
  const M = campo({ medio, nombre: 'mar', arma: (pon) => pon(costa, -400, 400, 400) }), N = M.n * M.n, hondo = new Uint8Array(N), flota = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (M.paso[k] === 2) { hondo[k] = 3; flota[k] = 1; }
  M.agua = { nivel: 0, hondo, flota, cruce: 4, fondeaderos: [{ x: M.medio - 60, z: 0 }], campos: [] }; return M;
}
