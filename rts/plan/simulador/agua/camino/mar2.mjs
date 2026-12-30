// Lo mismo que mar.mjs, con una flota que está en un lugar y se puede hundir: dos Lanchas y una Fragata (940, 1.810 de vida), que andan a 7 m/s atrás de lo ajeno a flote más cercano y le tiran a 35 m o menos.
// Le contesta todo lo del otro que esté en tierra (o en el aire) y la tenga a tiro, con su daño contra un blindaje pesado. Si la hunden, el dueño aparta otra vez 4 de cada 10 hasta pagar otra. El otro no hace barcos nunca: es la partida del que regala el mar.
// uso: FUEGO=<daño por segundo contra lo que va a flote> PASO=<por segundo que cobra> node mar2.mjs <estrecho|canales> <semilla desde> <hasta>
import { arma, R } from './mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { F, T } = await import(R + '/src/nucleo/datos.js'); const { dana } = await import(R + '/src/nucleo/combate.js');
const [, , nom, s0, s1] = process.argv, FUEGO = +(process.env.FUEGO ?? 86), PASO = +(process.env.PASO ?? 1), sal = `${new URL('.', import.meta.url).pathname}mar2_${nom}_${FUEGO}_${PASO}.txt`; let g = 0, n = 0;
for (let s = +s0; s <= +s1; s++) for (const b of [0, 1]) {
  const M = arma(nom, { mojado: 0 }), W = M.agua, P = new Partida({ mapa: M, semilla: s, modo: 'base' }), N = P.nav, o = 1 - b, e0 = P.entra.bind(P), [cx, cz] = M.boyas[b]; let debe = 940, hay = false, hp = 0, x = cx, z = cz, hund = 0, flotas = 0, perdidas = 0, sola = 0;
  P.entra = (q, k, v) => { if (q === b && debe > 0 && P.t > 330) { const d = Math.min(debe, v * .4); debe -= d; v -= d; if (debe <= 0) { hay = true; hp = 1810; [x, z] = [cx, cz]; flotas++; } } return e0(q, k, v); };
  P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 });
  while (P.t < 3000 && !P.fin) {
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !F.edif[P.tipo[i]] && F.clase[P.tipo[i]] < 2) { const m = W[N.celdaDe(P.x[i], P.z[i])]; P.mudo[i] = m; P.freno[i] = m ? Math.min(1, 4 / F.v[P.tipo[i]]) : 1; }
    P.paso();
    if (P.n % 20 === 0 && hay) {
      sola++; for (const k of ['c', 'h', 'l']) e0(b, k, PASO / 3);
      let q = -1, w = 1e9; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], d = Math.hypot(P.x[i] - x, P.z[i] - z); if (F.clase[P.tipo[i]] < 2 && !F.edif[P.tipo[i]] && W[N.celdaDe(P.x[i], P.z[i])]) { if (d < w) { w = d; q = i; } } else if (F.arma[P.tipo[i]] && !P.mudo[i] && d < F.ran[P.tipo[i]] && d > (F.min?.[P.tipo[i]] ?? 0)) hp -= F.dmg[P.tipo[i]] / F.cd[P.tipo[i]] * F.contra[P.tipo[i]][T.tan]; }
      for (const e of P.edis[o]) if (P.obra[e] >= 1 && F.arma[P.tipo[e]] && Math.hypot(P.x[e] - x, P.z[e] - z) < F.ran[P.tipo[e]]) hp -= F.dmg[P.tipo[e]] / F.cd[P.tipo[e]] * F.contra[P.tipo[e]][T.tan];
      if (q >= 0 && w <= 35) { dana(P, q, FUEGO, -1, b); if (!P.vivo[q]) hund++; } else { const tx = q >= 0 ? P.x[q] : cx, tz = q >= 0 ? P.z[q] : cz, d = Math.hypot(tx - x, tz - z), v = Math.min(7, d); if (d > 0) { const nx = x + (tx - x) / d * v, nz = z + (tz - z) / d * v; if (W[N.celdaDe(nx, nz)]) { x = nx; z = nz; } else if (W[N.celdaDe(x, nz)]) z = nz; else if (W[N.celdaDe(nx, z)]) x = nx; } }
      if (hp <= 0) { hay = false; debe = 940; perdidas++; }
    }
    P.eventos.length = 0;
  }
  const v = P.fin ? +(P.fin.gana === b) : .5; g += v; n++; appendFileSync(sal, `s${s} b${b} ${v} ${Math.round(P.t)} ${P.fin?.por ?? '-'} flotas ${flotas} perdidas ${perdidas} hundidos ${hund} con flota ${Math.round(100 * sola / P.t)} %\n`);
}
appendFileSync(sal, `== ${nom} fuego ${FUEGO} paso ${PASO}: gana ${g} de ${n}\n`);
