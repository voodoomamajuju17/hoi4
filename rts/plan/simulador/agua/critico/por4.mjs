// Las partidas de juega.mjs, pero con los caminos que propone el plan: el agua cuesta cuatro veces más y `ve` no corta por ella. Uso: node por4.mjs <mapa> <desde> <hasta> <archivo> <1|4>
import { arma, R } from '../plan/mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Nav } = await import(R + '/src/nucleo/nav.js'), { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { F, T } = await import(R + '/src/nucleo/datos.js');
const [, , nom, s0, s1, sal, por] = process.argv, K = +por; let AG = null, tope = 0;
if (K > 1) {
  const m0 = Nav.prototype._mideAlrededor, v0 = Nav.prototype.ve;
  Nav.prototype._mideAlrededor = function (c, i0, i1, j0, j1) { m0.call(this, c, i0, i1, j0, j1); const n = this.n, a = Math.max(0, j0 - 4), b = Math.min(n - 1, j1 + 4), d = Math.max(0, i0 - 4), e = Math.min(n - 1, i1 + 4); for (let j = a; j <= b; j++) for (let i = d; i <= e; i++) { const k = j * n + i; if (!AG[k] || !this.libre[c][k]) continue; for (const A of [this.recta[c], this.diag[c]]) for (const g of [0, 1]) { const v = A[g][k] * K; if (v > tope) tope = v; A[g][k] = Math.min(63, v); } } };
  Nav.prototype.ve = function (c, x0, z0, x1, z1, w) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 1.5) || 1; for (let q = 0; q <= n; q++) if (AG[this.celdaDe(x0 + (x1 - x0) * q / n, z0 + (z1 - z0) * q / n)]) return false; return v0.call(this, c, x0, z0, x1, z1, w); };
}
const orilla = (M) => { const n = M.n, O = new Int32Array(n * n).fill(-1), q = []; for (let k = 0; k < n * n; k++) if (!M.agua[k] && M.paso[k] === 0) { O[k] = k; q.push(k); } for (let h = 0; h < q.length; h++) for (const s of [1, -1, n, -n]) { const v = q[h] + s; if (v >= 0 && v < n * n && O[v] < 0) { O[v] = O[q[h]]; q.push(v); } } return O; };
const ts = [];
for (let s = +s0; s <= +s1; s++) {
  const M = arma(nom, 0); AG = M.agua; const ORI = orilla(M), W = M.agua, P = new Partida({ mapa: M, semilla: s, modo: 'base' }), N = P.nav; let moj = 0, valor = 0, segA = 0, segT = 0;
  P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 });
  while (P.t < 3600 && !P.fin) {
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !F.edif[P.tipo[i]] && F.clase[P.tipo[i]] < 2) { const m = W[N.celdaDe(P.x[i], P.z[i])]; if (m && !P.mudo[i]) { moj++; valor += F.precio[P.tipo[i]]; } if (P.n % 20 === 0) { segT++; if (m) segA++; } P.mudo[i] = m; P.freno[i] = m ? Math.min(1, 4 / F.v[P.tipo[i]]) : 1; if (m) { P.blanco[i] = -1; P.tb[i] = 50; P.alerta[i] = 0; if ((P.n + i) % 40 === 0 && (!P.ord[i] || P.ord[i] === 2) && !P.oficio[i] && !P.vel[i]) { const k = ORI[N.celdaDe(P.x[i], P.z[i])]; P.orden(P.bando[i], { q: 'mover', ids: [i], x: N.cx(k), z: N.cz(k) }); } } }
    P.paso(); P.eventos.length = 0;
  }
  ts.push(P.t); appendFileSync(sal, `${nom} x${K} s${s} ${P.fin ? P.fin.gana : '-'} ${Math.round(P.t)} ${P.fin?.por ?? '-'} cruces ${moj} plata a flote ${Math.round(valor)} tiempo a flote ${(100 * segA / segT).toFixed(1)} %\n`);
}
ts.sort((a, b) => a - b); appendFileSync(sal, `== ${nom} x${K}: mediana ${Math.round(ts[ts.length >> 1])} s, antes de la hora ${ts.filter((t) => t < 3600).length} de ${ts.length}, tope de costo ${tope}\n`);
