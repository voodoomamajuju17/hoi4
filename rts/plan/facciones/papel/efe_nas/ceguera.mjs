// Escuadras en 2D sin caminos ni edificios, como la maqueta del diseño. NO es el juego. Lo nuevo: el Sol largado cuando ya se tiran, la legion acampada que se completa, tres legiones en triangulo.
// Variante: la ceguera dura lo que habia guardado y la pausa es apagon (20) mas juntar.
import { UNI, CONTRA } from '../../../../src/nucleo/tablas.js';
const DT = .1; let s = 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const U = { ...UNI, bar: { hp: 480, bl: 'lig', arma: 'bala', dmg: 38, cd: 1, ran: 30, v: 7, val: 220 }, car: { hp: 300, bl: 'lig', arma: null, v: 6, val: 90 }, mar: { hp: 150, bl: 'inf', arma: 'martillo', dmg: 30, cd: 1.2, ran: 2.5, v: 4.6, val: 50 } };
const K = { ...CONTRA, martillo: { inf: 25, lig: 100, pes: 100, aire: 0 } };
const linea = (b, L, x, z = 0, mira = b ? Math.PI : 0, sep = 2.3) => { const o = []; let n = 0; for (const [k, c] of L) for (let i = 0; i < c; i++, n++) { const r = Math.floor(n / 6); o.push({ b, k, u: U[k], hp: U[k].hp, x: x + (b ? 1 : -1) * r * sep, z: z + ((n % 6) - 2.5) * sep, cd: rnd() * U[k].cd, vivo: true, mira, leg: -1 }); } return o; };
function pelea(L, r = {}, max = 240) {
  let t = 0, t0 = -1; const rep = {};
  while (t < max) {
    t += DT; const viv = [0, 1].map((b) => L.filter((u) => u.b === b && u.vivo)); if (!viv[0].length || !viv[1].length) break;
    if (t0 < 0 && viv[0].some((a) => viv[1].some((e) => Math.hypot(a.x - e.x, a.z - e.z) <= 27))) t0 = t;
    let sol = null; if (r.sol && (r.sol.ya || t0 >= 0)) { const f = (t - (r.sol.ya ? 0 : t0)) % (r.sol.dura + (r.sol.pausa ?? 20)); if (f < r.sol.dura && !(r.sol.una && t - t0 > r.sol.dura)) { if (f < DT * 1.5 || !r.S) { let w = -1; for (const e of viv[1]) { const n = viv[1].filter((o) => Math.hypot(o.x - e.x, o.z - e.z) < 10).length; if (n > w) { w = n; r.S = { x: e.x, z: e.z }; } } } sol = r.S; } }
    if (r.repone && Math.floor(t / 10) > Math.floor((t - DT) / 10)) for (const g of new Set(L.map((u) => u.leg))) if (g >= 0) { const m = viv[0].filter((u) => u.leg === g); if (m.length && m.length < 6) { const j = L.find((u) => u.leg === g && !u.vivo); j.vivo = true; j.hp = j.u.hp; j.x = j.x0; j.z = j.z0; r.gasto = (r.gasto ?? 0) + 60; } }
    const golpes = [];
    for (const u of L) {
      if (!u.vivo || !u.u.arma) continue; u.cd = Math.max(0, u.cd - DT); let e = null, d = 1e9; for (const o of viv[1 - u.b]) if (o.vivo && K[u.u.arma][o.u.bl] > 0) { const q = Math.hypot(o.x - u.x, o.z - u.z); if (q < d) { d = q; e = o; } } if (!e) continue;
      const ciego = sol && u.b === 1 && Math.hypot(u.x - sol.x, u.z - sol.z) < 10; if (ciego && r.sol.sale) { const a = u.x - sol.x, c = u.z - sol.z, l = Math.hypot(a, c) || 1; u.x += (a / l) * u.u.v * DT; u.z += (c / l) * u.u.v * DT; continue; }
      const min = u.u.min ?? 0; if (d > u.u.ran) { if (r.quieto === u.b) continue; u.x += ((e.x - u.x) / d) * u.u.v * DT; u.z += ((e.z - u.z) / d) * u.u.v * DT; continue; }
      if (ciego || u.cd > 0 || d < min) continue; u.cd = u.u.cd; const pega = (o, m) => { let f = (K[u.u.arma][o.u.bl] / 100) * m; if (r.escudo && o.leg >= 0 && u.u.arma !== 'explosivo' && viv[0].filter((q) => q.leg === o.leg).length >= 3) { let a = Math.atan2(u.z - o.z, u.x - o.x) - o.mira; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a < Math.PI / 3) f *= r.escudo; } golpes.push([o, u.u.dmg * f * (.9 + .2 * rnd())]); };
      pega(e, 1); if (u.u.area) for (const o of viv[1 - u.b]) if (o !== e) { const q = Math.hypot(o.x - e.x, o.z - e.z); if (q < u.u.area) pega(o, 1 - (.6 * q) / u.u.area); }
    }
    for (const [e, v] of golpes) if (e.vivo && (e.hp -= v) <= 0) e.vivo = false;
  }
  return [L.filter((u) => u.b === 0 && u.vivo).length, L.filter((u) => u.b === 1 && u.vivo).length, t, r.gasto ?? 0];
}
const corre = (n, arma, r = {}) => { let g = 0, q = [0, 0, 0, 0]; const N = 24; for (let k = 0; k < N; k++) { s = 1000 + k * 77; for (let i = 0; i < 5; i++) rnd(); const R = pelea(arma(), { ...r }); g += R[0] > 0 && !R[1]; R.forEach((v, i) => (q[i] += v / N)); } console.log(n.padEnd(66), 'gana', String(Math.round((g / N) * 100)).padStart(3) + '%', 'quedan', q[0].toFixed(1), 'a', q[1].toFixed(1), q[2].toFixed(0) + 's', q[3] ? 'repuso ' + q[3].toFixed(0) : ''); };
const f = (n) => [['fus', n]], van = (a, b) => () => [...linea(0, a, -25), ...linea(1, b, 25)];
const legion = (g, x, z, mira, L = f(6)) => linea(0, L, x, z, mira).map((u, i) => { const r = Math.floor(i / 6), c = ((i % 6) - 2.5) * 2.3; u.leg = g; u.x = u.x0 = x - Math.sin(mira) * c; u.z = u.z0 = z + Math.cos(mira) * c; return u; });
const M = [['fus', 9], ['at', 4], ['tan', 2]], M8 = [['fus', 12], ['at', 4], ['tan', 2]];
const G17=[['fus',11],['at',4],['tan',2]],G20=[['fus',12],['at',5],['tan',3]],G15=M;
for (const [n,E] of [['15 iguales',G15],['17',G17],['20 (con un tanque mas)',G20]]) for (const sale of [0,1]) {
  corre(`15 contra ${n}${sale?', salen corriendo':''}: sin luz`, van(M,E));
  for (const luz of [40,60,80,100]) { corre(`   luz ${luz}, la vacia (${luz/10} s, ${20+40} s sin nada)`, van(M,E), { sol:{dura:luz/10,pausa:60,sale} }); }
  corre(`   luz 60, se guarda 1 s y no apaga (5 s, 33 s juntando)`, van(M,E), { sol:{dura:5,pausa:33,sale} });
  corre(`   como estaba: 8 s cada 28`, van(M,E), { sol:{dura:8,sale} });
}
