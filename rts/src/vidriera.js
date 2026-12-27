/** Lo que se ve detrás de la pantalla de inicio: las dos tropas formadas en el campo, a punto de encontrarse. Nadie tira ni se mueve. */
import { Partida } from './nucleo/partida.js';
import { GIRO } from './vista/camara.js';

/** Devuelve { P, foco } para main.js. `fac`: el bando elegido, que queda adelante. */
export function vidriera(mapa, fac = 'EFE') {
  const P = new Partida({ mapa, semilla: 3, bandos: [{ fac }, { fac: fac === 'EFE' ? 'ASC' : 'EFE' }] }), cx = -124, cz = 6;
  // todo se piensa en la pantalla: d, metros a la derecha; a, metros hacia arriba
  const lugar = (d, a) => [cx - Math.cos(GIRO) * d + Math.sin(GIRO) * a, cz + Math.sin(GIRO) * d + Math.cos(GIRO) * a], rumbo = GIRO - 0.95;
  /** Un cuadro de tropa con el frente en (d, a): `ancho` por fila, y las filas hacia atrás. */
  const cuadro = (b, t, d, a, ancho, filas, sep, fondo) => { const [x, z] = lugar(d, a), g = rumbo + (b ? Math.PI : 0), s = Math.sin(g), c = Math.cos(g); for (let f = 0; f < filas; f++) for (let k = 0; k < ancho; k++) { const u = (k - (ancho - 1) / 2) * sep; P.crea(b, t, x + c * u - s * f * fondo, z - s * u - c * f * fondo, g); } };
  cuadro(0, 'tan', 5, -5, 3, 2, 9, 11); cuadro(0, 'exp', 19, -22, 2, 2, 7.5, 9); cuadro(0, 'fus', -12, 11, 5, 4, 2.6, 2.6); cuadro(0, 'at', -4, -25, 5, 2, 2.6, 2.6);
  cuadro(1, 'tan', 33, 14, 3, 2, 9, 11); cuadro(1, 'fus', 21, 29, 5, 3, 2.6, 2.6); cuadro(1, 'exp', 45, 1, 2, 1, 7.5, 9);
  P.paso = () => {}; return { P, foco: { x: cx, z: cz, dist: 114 } };
}
