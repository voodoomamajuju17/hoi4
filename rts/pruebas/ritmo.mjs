/**
 * Tiempo por paso con 400 unidades peleando. La batalla se repite igual tres veces y de cada paso vale el mejor tiempo:
 * así no se le cobra al núcleo lo que haga otro programa en la misma máquina. La primera vuelta, en frío, se informa aparte.
 */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
const TROPA = { fus: 110, at: 40, exp: 20, tan: 30 };
function vuelta() {
  const P = new Partida({ mapa: estepa(1), semilla: 1 }), g = [0, 1].map((b) => pon(P, b, b ? 95 : -95, 0, b ? -1.57 : 1.57, TROPA, 60)), T = [];
  const van = (q) => { for (const b of [0, 1]) for (let k = 0; k < 4; k++) P.orden(b, { q, ids: g[b].filter((_, i) => i % 4 === k), x: (b ? -1 : 1) * 95, z: (k - 1.5) * 45 }); };
  van('avanzar'); while (P.t < 60) { if (P.n % 200 === 199) van('avanzar'); const a = performance.now(); P.paso(); T.push(performance.now() - a); P.eventos.length = 0; } return { T, quedan: P.cuantas.join(' y ') };
}
const V = [vuelta(), vuelta(), vuelta(), vuelta()], n = 500, mejor = V[0].T.map((_, i) => Math.min(V[1].T[i], V[2].T[i], V[3].T[i])), media = (L) => L.reduce((a, b) => a + b) / L.length, peor = (L) => L.reduce((a, b) => Math.max(a, b), 0);
const m = media(mejor.slice(0, n)), p = peor(mejor); console.log(`       en frío: media ${media(V[0].T.slice(0, n)).toFixed(2)} ms, peor ${peor(V[0].T).toFixed(1)} ms · quedan ${V[0].quedan}`);
vale(m <= 6, `media de los primeros 25 s, con todos vivos y peleando: ${m.toFixed(2)} ms (tope 6)`); vale(p <= 12, `el peor paso: ${p.toFixed(2)} ms (tope 12)`);
// basura: lo que se junta marchando, sin tiros (los eventos sí piden memoria, y son de la vista). Se miran cinco tandas de 10 s y vale la peor, menos la primera: ahí todavía se cuenta lo que junta el compilador, que va de 5 a 60 KB según la corrida
const P = new Partida({ mapa: estepa(1), semilla: 1 }), ids = [0, 1].flatMap((b) => pon(P, 0, b ? 95 : -95, 0, 0, TROPA, 60)); P.orden(0, { q: 'avanzar', ids, x: 200, z: 200 }); for (let i = 0; i < 100; i++) P.paso();
const tandas = Array.from({ length: 5 }, () => { globalThis.gc?.(); const a = process.memoryUsage().heapUsed; for (let i = 0; i < 200; i++) P.paso(); return (process.memoryUsage().heapUsed - a) / 200 / 1024; }), kb = peor(tandas.slice(1));
vale(kb < 40, `memoria nueva por paso, 400 unidades en marcha: ${kb.toFixed(0)} KB (tope 40; una limpieza chica cada medio minuto)`); resumen('ritmo');
