/** Contratos de la Unión sin faltas, para medir: la ventaja de la tabla, y encima firmar gente que cae al lado de un Centro. La partida la juega el general de siempre; `gesto` sólo firma. */
import { LEYES } from '../../../../src/nucleo/propio/index.js'; import { congela } from '../../../../src/nucleo/propio/comun.js'; import { SOLAS } from '../../../../src/nucleo/propio/ventajas.js'; import { F, T, UNI, REC } from '../../../../src/nucleo/datos.js';
const B = SOLAS.FCU, LOTE = [0, 2, 5, 5, 5], suya = (P, i) => P.marca[i] === 1 && F.arma[P.tipo[i]], cerca = (P, i, x, z, r) => (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2 < r * r;
const con = (clave, { firma, sueldo, nunca = 0, sobrio = 0, tandas = null }) => congela({ ...B, clave,
  anota: (P, b) => ({ ...B.anota(P, b), sig: 0, envios: [], debe: 0, quiebra: 0, gasto: 0, sueldos: 0, n: 0, sefueron: 0, calma: 0 }),
  segundo(P, b) {
    B.segundo(P, b); const X = P.propio[b], S = P.eco[b];
    X.envios = X.envios.filter((v) => { if (P.t < v.t) return true; const ids = P.creaTodos(b, Array(v.n).fill(v.k), v.x, v.z, 0); if (!ids) { if (P.t - v.t < 5) return true; for (const r of REC) S.r[r] += v.$[r]; return false; } for (const i of ids) P.marca[i] = 1; S.hechas[v.k] = (S.hechas[v.k] ?? 0) + v.n; X.n += v.n; return false; });
    let s = 0; const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (suya(P, i)) { s += (F.precio[P.tipo[i]] * sueldo) / 60; L.push(i); } } if (!L.length) { X.debe = X.quiebra = 0; return; }
    X.debe += s; const n = Math.min(S.r.h, X.debe); S.r.h -= n; X.debe -= n; X.sueldos += n; if (X.debe > 1e-6) { X.quiebra ||= P.t + 10; if (P.t >= X.quiebra) { for (const i of L) P.saca(i); X.sefueron += L.length; X.debe = X.quiebra = 0; } } else X.quiebra = 0;
  },
  ia: { ...B.ia, gesto(E) {
    if (nunca) return; const P = E.P, b = E.bando, o = 1 - b, X = P.propio[b], S = P.eco[b], t = P.t; if (t < 150) return; const al = E.alarma, casa = P.edis[b].filter((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1); if (!casa.length) return;
    const pelea = al || E.main.st === 'va'; if (pelea) X.calma = t; else if (t - X.calma > 40) { for (const i of [...P.lista[b].subarray(0, P.cuantas[b])]) if (suya(P, i) && t - P.golpeT[i] > 7 && Math.abs(P.vel[i]) < .3) { P.saca(i); X.sefueron++; } }
    if (tandas) { let v = 0; for (let q = 0; q < P.cuantas[b]; q++) { const i = P.lista[b][q]; if (suya(P, i)) v += F.inf[P.tipo[i]] ? 1 : LOTE[S.et]; } for (const e of X.envios) v += LOTE[S.et]; if (v > LOTE[S.et] * (tandas[S.et] - 1)) return; }
    if (sobrio) { let v = 0; for (let q = 0; q < P.cuantas[b]; q++) if (suya(P, P.lista[b][q])) v++; if (v || X.envios.length || t < (X.ult ?? 0) || !al) return; }
    if (t < X.sig || !((al && al.p > 180 && casa.some((e) => cerca(P, e, al.x, al.z, 160))) || (E.main.st === 'va' && S.r.c + S.r.h > 500))) return;
    let inf = 1, pes = 1; for (let a = 0; a < P.cuantas[o]; a++) { const u = P.tipo[P.lista[o][a]]; if (F.arma[u]) { if (F.inf[u]) inf += F.precio[u]; else pes += F.precio[u]; } }
    const K = S.et >= 3 && inf > pes ? ['tan', 'fus', 'at'] : pes > .7 * inf ? ['at', 'fus'] : ['fus', 'at'], D = al ?? { x: 0, z: 0 }, c = casa.sort((p, q) => (P.x[p] - D.x) ** 2 + (P.z[p] - D.z) ** 2 - (P.x[q] - D.x) ** 2 - (P.z[q] - D.z) ** 2 || p - q)[0];
    for (const k of K) { const n = k === 'tan' ? 1 : LOTE[S.et], q = P.cuesta(b, k), $ = {}; if (S.pob + n * UNI[k].pob > S.cupo) continue; for (const r of REC) $[r] = Math.round(q[r] * n * firma); if (REC.some((r) => S.r[r] < $[r])) continue;
      for (const r of REC) { S.r[r] -= $[r]; X.gasto += $[r]; } const g = Math.sqrt((D.x - P.x[c]) ** 2 + (D.z - P.z[c]) ** 2) || 1; X.envios.push({ k, n, $, t: t + 6, x: P.x[c] + ((D.x - P.x[c]) / g) * 26, z: P.z[c] + ((D.z - P.z[c]) / g) * 26 }); X.sig = t + 15; X.ult = t + 60; return; }
  } } });
LEYES.FCUU = B; LEYES.FCUF = con('FCUF', { firma: .6, sueldo: .13, tandas: [0, 1, 1, 2, 2] });
