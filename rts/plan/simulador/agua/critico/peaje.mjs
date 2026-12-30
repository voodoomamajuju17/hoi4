// Lo que cobraría el Leviatán (1.000 de plata): la décima parte del precio, una vez por minuto cada uno, a lo ajeno a flote en 65 m. La partida es la de hoy (juega.mjs, sin barcos); se prueban muchos fondeaderos y se queda con el mejor, elegido sabiendo la partida entera.
import { arma, celdas, POR, R } from '../plan/mapas.mjs'; import { appendFileSync } from 'node:fs';
const { Partida } = await import(R + '/src/nucleo/partida.js'); await import(R + '/src/nucleo/estratega.js'); const { F, T } = await import(R + '/src/nucleo/datos.js');
const [, , nom, s0, s1, sal] = process.argv, DESDE = 960;
const orilla = (M) => { const n = M.n, O = new Int32Array(n * n).fill(-1), q = []; for (let k = 0; k < n * n; k++) if (!M.agua[k] && M.paso[k] === 0) { O[k] = k; q.push(k); } for (let h = 0; h < q.length; h++) for (const s of [1, -1, n, -n]) { const v = q[h] + s; if (v >= 0 && v < n * n && O[v] < 0) { O[v] = O[q[h]]; q.push(v); } } return O; };
for (let s = +s0; s <= +s1; s++) {
  const M = arma(nom, 0), ORI = orilla(M), W = M.agua, P = new Partida({ mapa: M, semilla: s, modo: 'base' }), N = P.nav, { nave } = celdas(POR[nom]);
  const C = []; for (let z = -300; z <= 300; z += 20) for (let x = -300; x <= 300; x += 20) if (nave[N.celdaDe(x, z)]) C.push({ x, z, g: [0, 0], v: [new Map(), new Map()] });
  P.arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); let seg = 0; const flota = [0, 0];
  while (P.t < 3600 && !P.fin) {
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !F.edif[P.tipo[i]] && F.clase[P.tipo[i]] < 2) { const m = W[N.celdaDe(P.x[i], P.z[i])]; if (m && !P.mudo[i] && P.t >= DESDE) flota[P.bando[i]] += F.precio[P.tipo[i]]; P.mudo[i] = m; P.freno[i] = m ? Math.min(1, 4 / F.v[P.tipo[i]]) : 1; if (m) { P.blanco[i] = -1; P.tb[i] = 50; P.alerta[i] = 0; if ((P.n + i) % 40 === 0 && (!P.ord[i] || P.ord[i] === 2) && !P.oficio[i] && !P.vel[i]) { const k = ORI[N.celdaDe(P.x[i], P.z[i])]; P.orden(P.bando[i], { q: 'mover', ids: [i], x: N.cx(k), z: N.cz(k) }); } } }
    P.paso(); P.eventos.length = 0; if (P.t < seg) continue; seg++; if (P.t < DESDE) continue;
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.mudo[i] && !F.edif[P.tipo[i]]) { const b = P.bando[i], id = i * 65536 + P.gen[i]; for (const c of C) { const dx = P.x[i] - c.x, dz = P.z[i] - c.z; if (dx * dx + dz * dz > 65 * 65) continue; const u = c.v[b].get(id) ?? -99; if (P.t - u >= 60) { c.v[b].set(id, P.t); c.g[b] += F.precio[P.tipo[i]] / 10; } } }
  }
  for (const b of [0, 1]) { let m = C[0]; for (const c of C) if (c.g[b] > m.g[b]) m = c; appendFileSync(sal, `${nom} s${s} cruza ${b} dura ${Math.round(P.t)} cobra ${Math.round(m.g[b])} en (${m.x},${m.z}) por minuto ${(m.g[b] / Math.max(1, (P.t - DESDE) / 60)).toFixed(1)} puesto a flote ${Math.round(flota[b])}\n`); }
}
