// Levantar un Astillero con Cruceros enfrente: obra de 30 s, un obrero que no se muere (a favor del que vuelve), barcos a 45 m. ¿Se termina? ¿cuánto dura?
import { Partida } from '../frente/banco/rts/src/nucleo/partida.js'; import { F, T, TIPOS, EDI } from '../frente/banco/rts/src/nucleo/datos.js'; import { campo } from '../frente/banco/rts/pruebas/campo.mjs';
const M = campo({ nombre: 'mar' });
for (const B of [{ cru: 1 }, { cru: 2 }, { cru: 3 }, { cru: 2, esc: 2 }, { esc: 3 }]) for (const oc of [1, 3]) { const r = []; for (let s = 1; s <= 4; s++) {
  const P = new Partida({ mapa: M, semilla: s }), e = P.crea(0, 'ast', 0, 0); P.obra[e] = 0; P.hp[e] = P.hpMax[e] * .1; let j = 0; for (const k in B) for (let c = 0; c < B[k]; c++, j++) P.crea(1, k, k === 'cru' ? 50 : 34, (j - 1.5) * 9, -1.57);
  let fin = 0; const ids = [...P.lista[1].subarray(0, P.cuantas[1])]; P.orden(1, { q: 'atacar', ids, blanco: e }); const v = (1 + (oc - 1) * .5) / 30 / 20;
  while (P.t < 200 && P.vivo[e] && P.cuantas[1]) { if (P.obra[e] < 1) { P.hp[e] = Math.min(P.hpMax[e], P.hp[e] + P.hpMax[e] * .9 * v); P.obra[e] = Math.min(1, P.obra[e] + v); if (P.obra[e] >= 1) fin = P.t; } P.paso(); P.eventos.length = 0; }
  r.push(`${fin ? 'lista a los ' + fin.toFixed(0) : 'no se termina'}${P.vivo[e] ? ', sigue en pie a los 200' : ', cae a los ' + P.t.toFixed(0)}`); }
  console.log(JSON.stringify(B), oc, 'obrero(s):', r.join(' | ')); }
