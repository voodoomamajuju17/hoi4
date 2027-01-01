/**
 * Lo que tiene que cumplir cada edificio, sea de la facción que sea: así un Cuartel es un Cuartel en las diez, tapa lo que tiene que tapar y gasta lo mismo. Sale de medir los del Imperio y los de la Comuna.
 * Lo usan convertir.mjs, que avisa al convertir, y pruebas/facciones.mjs, que mira los ya guardados.
 *   lado    planta, en metros: la losa llega justo hasta ahí y nada sale más de `vuela` para afuera (sólo banderas y caños)
 *   alto    de cuánto a cuánto · tris: tope de triángulos
 *   partes  clases que tienen que estar, y cuántas como mínimo. 'anda' vale por cualquiera de gira, trabaja o vaiven: algo se tiene que mover, y si es de los que producen, mientras trabaja
 *   boca    de cuántos lados tira: si es 1, lleva `p.boca` (o el arma de la facción, que ya la trae)
 */
export const VUELA = 0.7;
export const REGLA = {
  centro: { lado: 17.5, alto: [11, 15.5], tris: 6000, partes: { torre: 1, canon: 1, bandera: 1, baliza: 2 }, boca: 1 },
  vivienda: { lado: 8.5, alto: [5, 7.6], tris: 1600, partes: {}, boca: 0 },
  huerta: { lado: 11.7, alto: [2, 6.5], tris: 2200, partes: { anda: 1, bandera: 3 }, boca: 0 },
  deposito: { lado: 8.5, alto: [5, 8], tris: 2200, partes: { anda: 1 }, boca: 0 },
  cuartel: { lado: 11.5, alto: [5.8, 8.6], tris: 2400, partes: { anda: 1, bandera: 1, baliza: 2 }, boca: 0 },
  fabrica: { lado: 14.5, alto: [7.5, 11], tris: 3000, partes: { anda: 1, baliza: 2 }, boca: 0 },
  arsenal: { lado: 11.5, alto: [7, 10], tris: 2800, partes: { anda: 1, baliza: 1 }, boca: 0 },
  pista: { lado: 14.5, alto: [6.5, 10], tris: 2600, partes: { bandera: 1, baliza: 5 }, boca: 0 },
  nido: { lado: 5.4, alto: [4.8, 6.5], tris: 2600, partes: { torre: 1, canon: 1 }, boca: 1 },
  canon: { lado: 5.7, alto: [3, 4.6], tris: 3200, partes: { torre: 1, canon: 1 }, boca: 1 },
  // los de una sola facción, que van en su PROPIOS
  templo: { lado: 11.5, alto: [9, 12.5], tris: 3600, partes: { espejo: 2, carga: 1, bandera: 1 }, boca: 0 },
  aldea: { lado: 14.5, alto: [8.5, 11.5], tris: 3600, partes: { anda: 1, bandera: 1, baliza: 1 }, boca: 0 },
  // los edificios únicos (EDIFICIOS.md, parte 3). El lado, el de los de siempre que ocupan lo mismo (LADO, en nucleo/datos.js); el alto y los triángulos, a ojo, cerca de sus parecidos
  hangar: { lado: 11.5, alto: [5.5, 9], tris: 2800, partes: { anda: 1, baliza: 2 }, boca: 0 },
  guarida: { lado: 5.4, alto: [1.6, 4], tris: 2200, partes: { torre: 1, canon: 1 }, boca: 1 },
  academia: { lado: 11.5, alto: [6, 10], tris: 2800, partes: { bandera: 1 }, boca: 0 },
  mercado: { lado: 11.5, alto: [4.5, 9], tris: 2800, partes: { anda: 1 }, boca: 0 },
  muralla: { lado: 11.5, alto: [6, 10.5], tris: 2800, partes: { bandera: 1 }, boca: 0 },
  tramo: { lado: 9, alto: [3.2, 5.5], tris: 900, partes: {}, boca: 0 },     // puede haber veinte, y va de borde a borde: 3 celdas son 9 m
  torreon: { lado: 8.5, alto: [6.5, 11], tris: 2400, partes: { torre: 1, canon: 1 }, boca: 1 },
  parapeto: { lado: 8.5, alto: [5, 8.5], tris: 2200, partes: { torre: 1, canon: 1 }, boca: 1 },
  escuela: { lado: 11.5, alto: [5.5, 9], tris: 2800, partes: { bandera: 1 }, boca: 0 },
  horno: { lado: 14.5, alto: [9, 14], tris: 3400, partes: { anda: 1, baliza: 1 }, boca: 0 },
  foso: { lado: 11.5, alto: [0.6, 2.6], tris: 2000, partes: {}, boca: 0 },
  casamata: { lado: 8.5, alto: [2, 4.5], tris: 1800, partes: { torre: 1, canon: 1 }, boca: 1 },
  erizo: { lado: 5.4, alto: [0.8, 2.2], tris: 500, partes: {}, boca: 0 },
  clonera: { lado: 11.5, alto: [5.5, 9.5], tris: 2800, partes: { anda: 1 }, boca: 0 },
};
/** Pinturas por facción, KB de mallas, KB de las que sólo salen con sus reglas (eran 110; con el edificio único, 200: NAS ya iba por 103) y KB de color. */
export const TOPE = { pinturas: 16, mallas: 380, propios: 200, color: 150 };

/** Lo que no es un edificio y va igual en PROPIOS (un farol, una percha): cuántos triángulos, como mucho. */
export const PIEZA = 900;

/** Qué le falta a un edificio, en palabras. `M`: { alto, lo, hi, tris, clases: ['torre', …], bocas } */
export function quejas(k, M) {
  if (!REGLA[k]) return M.tris > PIEZA ? [`${M.tris} triángulos (una pieza suelta, hasta ${PIEZA})`] : [];
  const R = REGLA[k], L = [], cuenta = (c) => M.clases.filter((x) => (c === 'anda' ? ['gira', 'trabaja', 'vaiven'].includes(x) : x === c)).length, m = R.lado / 2;
  if (M.tris > R.tris) L.push(`${M.tris} triángulos (tope ${R.tris})`); if (M.alto < R.alto[0] || M.alto > R.alto[1]) L.push(`alto ${M.alto.toFixed(1)} m (de ${R.alto.join(' a ')})`);
  const s = Math.max(-M.lo[0], M.hi[0], -M.lo[2], M.hi[2]) - m; if (s > VUELA + (R.boca ? 0.7 : 0)) L.push(`se sale ${s.toFixed(2)} m de su planta de ${R.lado}`); if (s < -0.3) L.push(`no llega al borde de su planta de ${R.lado}: le faltan ${(-s).toFixed(2)} m`);
  for (const [c, n] of Object.entries(R.partes)) if (cuenta(c) < n) L.push(`${c === 'anda' ? 'nada que se mueva' : `le falta ${c}`}${n > 1 ? ` (${cuenta(c)} de ${n})` : ''}`); if ((M.bocas ? 1 : 0) !== R.boca) L.push(R.boca ? 'no dice de dónde sale el tiro' : 'tiene boca y no tira'); return L;
}
