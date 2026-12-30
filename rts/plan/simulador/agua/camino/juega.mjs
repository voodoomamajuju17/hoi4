// La computadora de hoy, sin tocarle una línea, en los campos con agua, con la regla «la tropa cruza sola»: en el agua anda a 4 m/s y no tira. Dos en Normal, reglas de todas.
// uso: node juega.mjs <estepa|estrecho|canales> <semilla desde> <hasta> <tope s>
import { arma, R, E1 } from './mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { TIPOS, F, T } = await import(R + '/src/nucleo/datos.js');
const [, , nom, s0, s1, tope = 2700] = process.argv, V = 4, FLOTE = process.env.FLOTE === '1', sal = `${new URL('.', import.meta.url).pathname}juega_${nom}${FLOTE ? '_flote' : ''}.txt`;
for (let s = +s0; s <= +s1; s++) {
  const M = nom === 'estepa' ? E1 : arma(nom, { mojado: 0 }), W = M.agua, P = new Partida({ mapa: M, semilla: s, modo: 'base' }); P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 });
  const N = P.nav, t0 = performance.now(); let ahog = 0, muer = 0, cruza = 0, hist = [], prim = [null, null], atorados = 0;
  while (P.t < +tope && !P.fin) {
    if (W) for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !F.edif[P.tipo[i]] && F.clase[P.tipo[i]] < 2) { const moj = W[N.celdaDe(P.x[i], P.z[i])]; if (moj && !P.mudo[i]) cruza++; P.mudo[i] = moj; P.freno[i] = moj ? Math.min(1, V / F.v[P.tipo[i]]) : 1; if (moj && FLOTE) { P.blanco[i] = -1; P.tb[i] = 50; P.alerta[i] = 0; } }
    P.paso(); for (const e of P.eventos) { if (e.q === 'muere' && !F.edif[T[e.tipo]]) { muer++; if (W && W[N.celdaDe(e.x, e.z)] && T[e.tipo] !== T.nav) ahog++; } if (e.q === 'pueblo' && e.bando < 2) prim[e.bando] ??= Math.round(P.t); } P.eventos.length = 0;
    if (P.n % 6000 === 0) hist.push([0, 1].map((b) => { const h = P.eco[b].historia.at(-1); return `${h.obreros}/${h.tropa}/${h.pueblos}/e${h.et}`; }).join(' v '));
  }
  appendFileSync(sal, JSON.stringify({ nom, s, fin: P.fin, t: Math.round(P.t), prim, bajas: muer, enAgua: ahog, cruces: cruza, reina: [0, 1].map((b) => P.eco[b].juntado.c + P.eco[b].juntado.h + P.eco[b].juntado.l | 0), hist, seg: Math.round((performance.now() - t0) / 1000) }) + '\n');
}
