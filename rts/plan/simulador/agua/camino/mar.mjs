// ¿El que gana el mar gana solo? La computadora de hoy en los dos campos, cruzando a 4 m/s y sin tirar, con las mismas semillas de los dos lados. Uno de los dos tiene:
//  paso: las dos boyas desde los 5:00 (+1 por segundo) y nada más.
//  mar: además pone 940 (dos Lanchas y una Fragata; sale de apartar 4 de cada 10 de lo que entra desde los 5:30), y desde que las pagó le tiran a lo ajeno que esté a flote: 86 por segundo a uno por vez, 4 s de una presa a otra. Nadie se las hunde nunca: es el techo, no lo normal.
// uso: node mar.mjs <estrecho|canales> <paso|mar> <semilla desde> <hasta>
import { arma, R } from './mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { F } = await import(R + '/src/nucleo/datos.js'); const { dana } = await import(R + '/src/nucleo/combate.js');
const [, , nom, modo, s0, s1] = process.argv, sal = `${new URL('.', import.meta.url).pathname}mar_${nom}_${modo}.txt`; let g = 0, n = 0;
for (let s = +s0; s <= +s1; s++) for (const b of [0, 1]) {
  const M = arma(nom, { mojado: 0 }), W = M.agua, P = new Partida({ mapa: M, semilla: s, modo: 'base' }), N = P.nav, o = 1 - b, e0 = P.entra.bind(P); let debe = modo === 'mar' ? 940 : 0, pago = 0, presa = -1, calma = 0, hund = 0;
  P.entra = (q, k, v) => { if (q === b && debe > 0 && P.t > 330) { const d = Math.min(debe, v * .4); debe -= d; v -= d; if (debe <= 0) pago = P.t; } return e0(q, k, v); };
  P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 });
  while (P.t < 3000 && !P.fin) {
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !F.edif[P.tipo[i]] && F.clase[P.tipo[i]] < 2) { const m = W[N.celdaDe(P.x[i], P.z[i])]; P.mudo[i] = m; P.freno[i] = m ? Math.min(1, 4 / F.v[P.tipo[i]]) : 1; }
    P.paso();
    if (P.n % 20 === 0) { if (P.t > 300 && (modo === 'paso' || pago)) for (const k of ['c', 'h', 'l']) e0(b, k, 1 / 3);
      if (pago && P.t > pago + 60) { if (calma > 0) calma--; else { const va = (i) => i >= 0 && P.vivo[i] && P.bando[i] === o && F.clase[P.tipo[i]] < 2 && W[N.celdaDe(P.x[i], P.z[i])]; if (!va(presa)) { presa = -1; for (let a = 0; a < P.cuantas[o]; a++) if (va(P.lista[o][a])) { presa = P.lista[o][a]; break; } } if (presa >= 0) { dana(P, presa, 86, -1, b); if (!P.vivo[presa]) { hund++; presa = -1; calma = 4; } } } } }
    P.eventos.length = 0;
  }
  const v = P.fin ? +(P.fin.gana === b) : .5; g += v; n++; appendFileSync(sal, `s${s} b${b} ${v} ${Math.round(P.t)} ${P.fin?.por ?? '-'} flota ${Math.round(pago)} hundidos ${hund}\n`);
}
appendFileSync(sal, `== ${nom} ${modo}: gana ${g} de ${n}\n`);
