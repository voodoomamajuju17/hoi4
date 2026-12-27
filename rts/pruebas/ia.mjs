/** Computadora contra computadora en la Estepa: que se peleen, que termine, y que cada nivel le gane al de abajo. */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
const S = 12, M = [1, 2, 3, 4].map((s) => estepa(s)), TROPA = { fus: 14, at: 8, exp: 6, tan: 10 };
function serie(a, b) {
  let gana = 0, larga = 0, fin = 0, rodeos = 0, fugas = 0;
  for (let s = 1; s <= S; s++) {
    const P = new Partida({ mapa: M[s % 4], semilla: s }), l = s & 1; for (const k of [0, 1]) pon(P, k, M[0].bases[k].x, M[0].bases[k].z, k ? -1.57 : 1.57, TROPA, 25); const A = P.computadora(l, { nivel: a }), B = P.computadora(1 - l, { nivel: b });
    let r = false; while (P.t < 480 && !P.fin) { P.paso(); P.eventos.length = 0; for (const C of [A, B]) for (const g of C.grupos) if (g.mandado?.entra) r = true; }
    if (P.fin) fin++; if (P.fin?.gana === l) gana++; if (r) rodeos++; for (const C of [A, B]) fugas += C.grupos.reduce((x, g) => x + g.fugas, 0); larga = Math.max(larga, P.t);
  }
  vale(fin === S, `nivel ${a} contra ${b}: terminan ${fin} de ${S}, la más larga en ${larga.toFixed(0)} s`); vale(gana >= S * 0.58, `nivel ${a} le gana al ${b} ${gana} de ${S}; con rodeo en ${rodeos}, con retirada ${fugas} veces`);
}
serie(2, 1); serie(3, 1); serie(3, 2); resumen('ia');
