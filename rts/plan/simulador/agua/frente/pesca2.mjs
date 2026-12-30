// ¿Cuánto pesa la pesca? La mitad de tierra de El Estrecho con la computadora de hoy; a un bando se le carga una pesca de mentira: paga Astillero y pesqueros, le ocupan cupo, y le entra lo que da la cuenta de papel. Con `guerra`, además paga barcos que en tierra no hacen nada.
import { estepa } from '../../arbol/agua/rts/src/nucleo/mapa.js'; import { Partida } from '../../arbol/agua/rts/src/nucleo/partida.js'; import '../../arbol/agua/rts/src/nucleo/estratega.js'; import { COMUN } from '../../arbol/agua/rts/src/nucleo/propio/comun.js'; import { ESTRECHO, celdas, N } from './mapas.mjs';
const [cual, n0, n1] = process.argv.slice(2), V = { p4: { bar: [[0, 4]], g: [] }, p8: { bar: [[0, 4], [420, 8]], g: [] }, p0: { bar: [], g: [] }, p12: { bar: [[0, 4], [360, 8], [720, 12]], g: [] }, p8g: { bar: [[0, 4], [420, 8]], g: [[390, 'esc'], [450, 'esc'], [660, 'esc'], [780, 'cru'], [900, 'esc']] } }[cual.replace('o', '')], REEMPLAZA = cual.endsWith('o');
const COSTO = { esc: { c: 70, h: 190, l: 0, pob: 2 }, cru: { c: 90, h: 300, l: 150, pob: 3 } }, CASA = 42 / 60, LEJOS = 16 / 60, STOCK = 3000, E = estepa(1), { agua } = celdas(ESTRECHO, 4.2);
const m = { ...E, paso: E.paso.map((v, k) => (agua[k] ? 2 : v)), campos: E.campos.filter((c) => c.sitio !== 'norte').map((c) => (c.sitio === 'ruinas' ? { ...c, z: 26 } : c)), pueblos: E.pueblos.map((p, i) => ({ ...p, x: ESTRECHO.pueblos[i].x, z: ESTRECHO.pueblos[i].z })).filter((p, i) => !ESTRECHO.pueblos[i].puerto) };
for (const c of m.campos) if (c.sitio === 'ruinas') for (let k = 0; k < N * N; k++) { const x = -315 + ((k % N) + .5) * 3, z = -315 + (((k / N) | 0) + .5) * 3; if (Math.hypot(x - c.x, z - c.z) < c.r && m.paso[k] === 0) m.paso[k] = 1; else if (Math.hypot(x - c.x, z + 26) < c.r && !agua[k]) m.paso[k] = 0; }
let g = 0, tot = 0, pescado = 0; const T = [];
for (let s = +n0; s <= +n1; s++) for (const A of [0, 1]) {
  const P = new Partida({ mapa: m, semilla: s * 7919 + 13, bandos: [{ fac: 'EFE' }, { fac: 'ASC' }], modo: 'base' }), X = { ast: 0, b: 0, haz: 0, pob: 0, saco: 0, g: 0 }; P.ley[A] = { ...COMUN, cupo(Q, b) { const c = COMUN.cupo(Q, b); return { ...c, usa: c.usa + X.pob }; } };
  P.arranca(); P.computadora(0); P.computadora(1); let seg = 0; const ia = P.ias.find((c) => c.bando === A), obr0 = [...ia.m.obr];
  while (P.t < 3000 && !P.fin) { P.paso(); P.eventos.length = 0; if (P.t < seg) continue; seg++; const S = P.eco[A], t = P.t, R = S.r, lugar = (k) => S.pob + k <= S.cupo;
    if (cual === 'p0') continue; if (!X.ast) { if (t > 130 && R.h >= 150) { R.h -= 150; X.ast = t + 40; } continue; } if (t < X.ast) continue;                                                       // 150 h, y lo que tarda un obrero en hacerlo
    let q = 0; for (const [d, n] of V.bar) if (t >= d) q = n; if (X.b < q && t >= X.haz && R.h >= 80 && lugar(1)) { R.h -= 80; X.b++; X.pob++; X.haz = t + 25; }
    const w = V.g[X.g]; if (w && t >= w[0]) { const c = COSTO[w[1]]; if (R.c >= c.c && R.h >= c.h && R.l >= c.l && lugar(c.pob)) { R.c -= c.c; R.h -= c.h; R.l -= c.l; X.pob += c.pob; X.g++; } }
    if (REEMPLAZA) ia.m.obr = obr0.map((v) => v - X.b); if (X.b) { const v = X.b * (X.saco < STOCK ? CASA : LEJOS); X.saco += v; P.entra(A, 'c', v); } }
  const gana = P.fin?.gana === A ? 1 : 0; g += gana; tot++; T.push(P.t); pescado += X.saco; console.log(cual, s, A, gana, Math.round(P.t), P.fin?.por, Math.round(X.saco), X.b, X.g);
}
T.sort((a, b) => a - b); console.log(cual, 'gana', g, 'de', tot, `${(100 * g / tot).toFixed(0)} %`, 'mediana', Math.round(T[T.length >> 1]), 's; pescado por partida', Math.round(pescado / tot));
