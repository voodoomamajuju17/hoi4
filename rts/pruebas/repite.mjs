/** Misma semilla y mismas órdenes, misma batalla: la huella tiene que coincidir en cada control durante 5 minutos. */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
import { Azar } from '../src/nucleo/azar.js';
function juega(semilla) {
  const P = new Partida({ mapa: estepa(1), semilla }), A = new Azar(77), H = [], Q = ['mover', 'avanzar', 'avanzar', 'dispersar', 'guardia', 'parar', 'atacar'];
  for (const b of [0, 1]) pon(P, b, b ? 120 : -120, 0, 0, { fus: 40, at: 16, exp: 8, tan: 16 }, 35);
  P.computadora(1, { nivel: 3 });
  while (P.n < 6000) {
    if (P.n % 47 === 0) { const L = [...P.lista[0].subarray(0, P.cuantas[0])], q = Q[A.entero(Q.length)], a = A.entero(5), d = 1 + A.entero(4); P.orden(0, { q, ids: L.filter((_, i) => i % d === a % d), x: A.entre(-250, 250), z: A.entre(-250, 250), blanco: P.lista[1][0], cola: A.num() < 0.3 }); }
    if (P.n % 500 === 499) for (const b of [0, 1]) if (P.cuantas[b] < 90) pon(P, b, b ? 200 : -200, A.entre(-80, 80), 0, { fus: 8, at: 4, exp: 2, tan: 4 }, 20);   // refuerzos, para que dure
    P.paso(); P.eventos.length = 0; if (P.n % 600 === 0) H.push(P.huella());
  }
  return { H, bajas: P.bajas.join(' y '), vivos: P.cuantas.join(' y ') };
}
const a = juega(5), b = juega(5), c = juega(6);
vale(a.H.join() === b.H.join(), `5 minutos con la semilla 5, dos veces: ${a.H[9].toString(16)} y ${b.H[9].toString(16)} (bajas ${a.bajas}, quedan ${a.vivos})`);
vale(a.H[9] !== c.H[9], `con la semilla 6 da otra cosa: ${c.H[9].toString(16)}`);
resumen('repite');
