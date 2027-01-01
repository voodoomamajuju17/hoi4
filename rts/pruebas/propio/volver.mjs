/**
 * Guardar en el medio y seguir, y volver atrás en una repetición, con lo que haga la computadora de una facción. La de la izquierda juega desde afuera, como una persona, así sus órdenes van en la cinta.
 *   volver({ fac, mapa, semilla, ve })  `ve(P)`: ¿ya pasa lo que se quiere guardar? Devuelve en qué paso pasó (0 si no pasó antes de `tope` segundos) y si dio lo mismo de las cuatro maneras.
 */
import { nace, Cinta, Repite, lee } from '../../src/nucleo/repeticion.js'; import { Estratega } from '../../src/nucleo/estratega.js';
export function volver({ fac, otro = 'XXX', mapa, semilla = 9, ve, tope = 1500, sigue = 900, gesto = 1 }) {
  const cab = { mapa: 1, semilla, nivel: 2, modo: 'base', propio: 1, bandos: [{ fac }, { fac: otro }], yo: 0 }, P = nace(cab, { mapa }), C = new Cinta(P, cab), azar = P.azar.e, E = new Estratega(P, 0, { nivel: 2, gesto }); P.azar.e = azar;
  let n = 0, corte = '', huella = 0; while (P.n < 20 * tope && !P.fin && !(n && P.n >= n + sigue)) { E.paso(); P.paso(); P.eventos.length = 0; if (!n && ve(P)) { n = P.n; corte = C.texto(); huella = P.huella(); } } if (!n) return { n };
  const m = lee(C.texto()), R = new Repite(m, { mapa, mojones: 8 }), va = (k) => { if (R.n > k) R.acerca(k); R.avanza(k); return R.P.huella(); }, a = va(n), esta = ve(R.P), fin = va(m.n), b = va(n), otra = va(m.n), G = new Repite(lee(corte), { mapa }); G.avanza(n);
  return { n, min: `${Math.floor(n / 1200)}:${String(Math.floor(n / 20) % 60).padStart(2, '0')}`, si: esta && a === huella && b === huella && fin === P.huella() && otra === fin && !R.desvio && !G.desvio && G.P.huella() === huella };
}
