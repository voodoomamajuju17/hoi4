// Alta Mar en la Estepa (seca): cuánto le cuesta que su tropa de tierra aguante menos, y cuánta plata de más lo empareja. Computadora contra computadora, Normal, reglas de todas; las mismas semillas de los dos lados.
// uso: node seco.mjs <vida de la tropa de tierra> <plata de más> <semilla desde> <hasta>
import { R, E1 } from './mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { F } = await import(R + '/src/nucleo/datos.js');
const [vida, mas, s0, s1] = process.argv.slice(2).map(Number); let g = 0, n = 0;
for (let s = s0; s <= s1; s++) for (const b of [0, 1]) {
  const P = new Partida({ mapa: E1, semilla: s, modo: 'base' }), e0 = P.entra.bind(P); P.entra = (q, k, v) => e0(q, k, q === b ? v * (1 + mas) : v); P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); const ya = new Map();
  while (P.t < 3000 && !P.fin) { P.paso(); for (const e of P.eventos) if (e.q === 'sale' && e.bando === b) { const i = e.id, t = P.tipo[i]; if (P.vivo[i] && F.arma[t] && F.clase[t] < 2 && ya.get(i) !== P.gen[i]) { ya.set(i, P.gen[i]); P.hpMax[i] *= vida; P.hp[i] *= vida; } } P.eventos.length = 0; }
  const v = P.fin ? +(P.fin.gana === b) : .5; g += v; n++; appendFileSync(new URL('./seco.txt', import.meta.url).pathname, `${vida} ${mas} s${s} b${b} ${v} ${Math.round(P.t)} ${P.fin?.por ?? '-'}\n`);
}
console.log(`vida ${vida}, plata +${mas}: gana ${g} de ${n} = ${(100 * g / n).toFixed(0)} %`);
