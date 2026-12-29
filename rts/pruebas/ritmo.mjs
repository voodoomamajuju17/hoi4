/**
 * Tiempo por paso con 400 unidades peleando. La batalla se repite igual y de cada paso vale el mejor de cinco tiempos:
 * así no se le cobra al núcleo lo que haga otro programa en la misma máquina (con tres vueltas, la máquina cargada la hacía fallar una de cada tantas). La primera vuelta, en frío, se informa aparte.
 */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
import { ajedrez } from './patio.mjs';
const TROPA = { fus: 110, at: 40, exp: 20, tan: 30 };
function vuelta() {
  const P = new Partida({ mapa: estepa(1), semilla: 1 }), g = [0, 1].map((b) => pon(P, b, b ? 95 : -95, 0, b ? -1.57 : 1.57, TROPA, 60)), T = [];
  const van = (q) => { for (const b of [0, 1]) for (let k = 0; k < 4; k++) P.orden(b, { q, ids: g[b].filter((_, i) => i % 4 === k), x: (b ? -1 : 1) * 95, z: (k - 1.5) * 45 }); };
  van('avanzar'); while (P.t < 60) { if (P.n % 200 === 199) van('avanzar'); const a = performance.now(); P.paso(); T.push(performance.now() - a); P.eventos.length = 0; } return { T, quedan: P.cuantas.join(' y ') };
}
const V = Array.from({ length: 6 }, vuelta), n = 500, mejor = V[0].T.map((_, i) => Math.min(...V.slice(1).map((v) => v.T[i]))), media = (L) => L.reduce((a, b) => a + b) / L.length, peor = (L) => L.reduce((a, b) => Math.max(a, b), 0);
const m = media(mejor.slice(0, n)), p = peor(mejor); console.log(`       en frío: media ${media(V[0].T.slice(0, n)).toFixed(2)} ms, peor ${peor(V[0].T).toFixed(1)} ms · quedan ${V[0].quedan}`);
vale(m <= 6, `media de los primeros 25 s, con todos vivos y peleando: ${m.toFixed(2)} ms (tope 6)`); vale(p <= 12, `el peor paso: ${p.toFixed(2)} ms (tope 12)`);
// basura: lo que se junta marchando, sin tiros (los eventos sí piden memoria, y son de la vista). Se miran cinco tandas de 10 s y vale la del medio: en las otras se cuela lo que junta el compilador, que va de 5 a 60 KB según la corrida
const P = new Partida({ mapa: estepa(1), semilla: 1 }), ids = [0, 1].flatMap((b) => pon(P, 0, b ? 95 : -95, 0, 0, TROPA, 60)); P.orden(0, { q: 'avanzar', ids, x: 200, z: 200 }); for (let i = 0; i < 100; i++) P.paso();
const tandas = Array.from({ length: 5 }, () => { globalThis.gc?.(); const a = process.memoryUsage().heapUsed; for (let i = 0; i < 200; i++) P.paso(); return (process.memoryUsage().heapUsed - a) / 200 / 1024; }), kb = tandas.sort((a, b) => a - b)[2];
vale(kb < 40, `memoria nueva por paso, 400 unidades en marcha: ${kb.toFixed(0)} KB (tope 40; una limpieza chica cada medio minuto)`); 

// la partida entera: 200 unidades y 100 edificios, los obreros trabajando, la tropa peleando adentro de una base, y cada tres segundos un edificio que se pone o se cae
function partida() {
  const P = new Partida({ mapa: estepa(1), semilla: 2, modo: 'base' }).arranca({ obreros: 0 }), T = [], puestos = [[], []]; for (const b of [0, 1]) { P.eco[b].et = 4; Object.assign(P.eco[b].r, { c: 9e4, h: 9e4, l: 9e4 }); puestos[b] = ajedrez(P, b, 50); }
  const obr = [0, 1].map((b) => { const L = []; for (let i = 0; i < 38; i++) L.push(P.crea(b, 'obr', P.mapa.bases[b].x + (b ? -14 : 14) + (i % 2), (i - 18) * 1.5)); for (let i = 0; i < 38; i++) P.orden(b, { q: 'juntar', ids: [L[i]], campo: P.mejorCampo(b, P.x[L[i]], P.z[L[i]], null) }); return L; }), tropa = [0, 1].map((b) => pon(P, b, b ? 150 : 95, 0, b ? -1.57 : 1.57, { fus: 25, at: 14, exp: 8, tan: 10, art: 3, nav: 2 }, 45)), n0 = P.cuantas[0] + P.cuantas[1], e0 = P.edis[0].length + P.edis[1].length;
  while (P.t < 60 && !P.fin) { if (P.n % 200 === 0) for (const b of [0, 1]) for (let k = 0; k < 3; k++) P.orden(b, { q: 'avanzar', ids: tropa[b].filter((_, i) => i % 3 === k), x: b ? 120 : 225, z: (k - 1) * 40 }); if (P.n % 60 === 30) { const b = (P.n / 60) & 1, L = puestos[b]; const e = L.find((q) => P.vivo[q.id]); if (e && (P.n / 60) % 2) P.mata(e.id); else P.orden(b, { q: 'construir', ids: [obr[b][0]], tipo: 'vivienda', x: P.mapa.bases[b].x - (b ? -45 : 45), z: -40 + P.t }); } const a = performance.now(); P.paso(); T.push(performance.now() - a); P.eventos.length = 0; }
  return { T, n0, e0, quedan: P.cuantas.join(' y '), edis: P.edis[0].length + P.edis[1].length };
}
{ const V = Array.from({ length: 6 }, partida), L = V[0].T.map((_, i) => Math.min(...V.slice(1).map((v) => v.T[i]))), m = media(L), p = peor(L); console.log(`       en frío: media ${media(V[0].T).toFixed(2)} ms, peor ${peor(V[0].T).toFixed(1)} ms · quedan ${V[0].quedan} y ${V[0].edis} edificios`); vale(V[0].n0 >= 200 && V[0].e0 >= 100 && m <= 6, `con ${V[0].n0} unidades y ${V[0].e0} edificios: ${m.toFixed(2)} ms de media (tope 6)`); vale(p <= 16, `el peor paso: ${p.toFixed(2)} ms (tope 16)`); }
resumen('ritmo');
