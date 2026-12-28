// Cuentas de papel NRE y ZAL con lo que pide la nota de lore. Puntos en 2D, sin caminos ni edificios. NO es el juego. Base: ../cierre/pelea.mjs.
import { UNI, CONTRA } from '../../../../src/nucleo/tablas.js';
const DT = .1; let s = 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const U = { ...UNI, mar: { hp: 150, bl: 'inf', arma: 'martillo', dmg: 30, cd: 1.2, ran: 2.5, v: 4.6 } }, K = { ...CONTRA, martillo: { inf: 30, lig: 100, pes: 100, aire: 0 } };
const GD = [1, 1.1, 1.2], GA = [1, 1.1, 1.2];
const una = (b, k, x, z, o = {}) => ({ b, k, u: U[k], hp: U[k].hp * GA[o.g ?? 0] * (o.vida ?? 1), m: GD[o.g ?? 0], x, z, cd: rnd() * U[k].cd, leg: -1, mira: b ? Math.PI : 0, adentro: 0, ...o, hx: x, hz: z });
const pone = (b, L, x, z = 0, o = {}) => { const S = []; let n = 0; for (const [k, c] of L) for (let i = 0; i < c; i++, n++) S.push(una(b, k, x + (b ? 1 : -1) * Math.floor(n / 6) * 2.3, z + ((n % 6) - 2.5) * 2.3, o)); return S; };
const legion = (g, x, z, mira, L, o = {}) => pone(0, L, x, z, { ...o, leg: g, mira }).map((u, i) => { const c = ((i % 6) - 2.5) * 2.3; u.x = u.hx = x - Math.sin(mira) * c; u.z = u.hz = z + Math.cos(mira) * c; return u; });
const punta = (L, a, R = 45) => pone(1, L, 0).map((u, i) => { const c = ((i % 6) - 2.5) * 2.3, r = R + Math.floor(i / 6) * 2.3; u.x = Math.cos(a) * r - Math.sin(a) * c; u.z = Math.sin(a) * r + Math.cos(a) * c; return u; });
/** r.escudo: entra de frente si esta plantada · r.quieta: el bando 0 no se mueve · r.sale: la legion persigue y pierde el escudo · r.recula: los at del bando 1 reculan */
function pelea(L, r, max = 300) {
  let t = 0, par = 0; for (; t < max; t += DT) { par ^= 1;
    const v = [0, 1].map((b) => L.filter((u) => u.b === b && u.hp > 0)); if (!v[0].length || !v[1].length) break; const G = [];
    for (const u of L) u.enc = 0; for (const u of L) if (u.k === 'mar' && u.hp > 0 && u.obj?.hp > 0 && u.obj.u.bl !== 'inf' && Math.hypot(u.x - u.obj.x, u.z - u.obj.z) < 3.4) u.obj.enc++;
    for (const u of par ? L.slice() : L.slice().reverse()) {
      if (u.hp <= 0 || u.enc >= 3) continue; u.cd = Math.max(0, u.cd - DT); let e = null, d = 1e9, w = 1e9;
      for (const o of v[1 - u.b]) { if (o.hp <= 0 || !K[u.u.arma][o.u.bl]) continue; const q = Math.hypot(o.x - u.x, o.z - u.z), p = q * (u.k === 'mar' && o.u.bl === 'inf' ? 1.6 : 1); if (p < w) { w = p; d = q; e = o; } } if (!e) continue; u.obj = e; u.anda = false;
      if (r.recula && u.b === 1 && d < r.recula) { u.anda = true; u.x -= ((e.x - u.x) / d) * u.u.v * DT; u.z -= ((e.z - u.z) / d) * u.u.v * DT; continue; }
      if (d > u.u.ran) { if (u.b === 0 && r.quieta && !(r.sale && Math.hypot(e.x - u.hx, e.z - u.hz) < 60 + u.u.ran)) continue; u.anda = true; if (!u.cd) u.cd = rnd() * u.u.cd * .5; u.x += ((e.x - u.x) / d) * u.u.v * DT; u.z += ((e.z - u.z) / d) * u.u.v * DT; continue; }
      if (u.cd > 0 || d < (u.u.min ?? 0)) continue; u.cd = u.u.cd;
      const pega = (o, m) => { let f = (K[u.u.arma][o.u.bl] / 100) * m * u.m; if (r.escudo && o.leg >= 0 && !(o.anda) && u.u.arma !== 'explosivo' && u.u.arma !== 'martillo' && v[0].filter((q) => q.leg === o.leg).length >= 3) { let a = Math.atan2(u.z - o.z, u.x - o.x) - o.mira; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a < Math.PI / 3) f *= r.escudo; } G.push([o, u.u.dmg * f * (.9 + .2 * rnd())]); };
      pega(e, 1); if (u.u.area) for (const o of v[1 - u.b]) if (o !== e) { const q = Math.hypot(o.x - e.x, o.z - e.z); if (q < u.u.area) pega(o, 1 - (.6 * q) / u.u.area); }
    }
    for (const [e, q] of G) { if (e.hp <= 0) continue; e.hp -= q; if (e.hp <= 0 && e.adentro) for (let i = 0; i < e.adentro; i++) L.push(una(e.b, 'mar', e.x + Math.cos(i * 2.1) * 2.6, e.z + Math.sin(i * 2.1) * 2.6, { vida: r.bajan ?? .5 })); }
  } return [L.filter((u) => u.b === 0 && u.hp > 0), L.filter((u) => u.b === 1 && u.hp > 0), t];
}
const N = 40, corre = (n, arma, r = {}) => { let g = 0; const q = [0, 0, 0]; for (let k = 0; k < N; k++) { s = 1000 + 77 * k; for (let i = 0; i < 5; i++) rnd(); const R = pelea(arma(), r), w = [R[0].length, R[1].length, R[2]]; g += w[0] > 0 && !w[1]; w.forEach((v, i) => (q[i] += v / N)); } console.log(' ', n.padEnd(70), `gana ${String(Math.round((g / N) * 100)).padStart(3)}%`, 'quedan', q[0].toFixed(1), 'a', q[1].toFixed(1), q[2].toFixed(0) + 's'); };
const f = (n) => [['fus', n]], E = 2 / 3;
console.log('NRE con fama suave: 10/10 y 20/20');
for (const g of [0, 1, 2]) for (const n of [7, 8, 9, 10]) corre(`fama ${g}, plantada y de frente, contra ${n} fus`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...pone(1, f(n), 45)], { escudo: E, quieta: 1 });
for (const g of [1, 2]) for (const n of [6, 7, 8]) corre(`fama ${g}, marchando (sin escudo), contra ${n} fus`, () => [...legion(0, -20, 0, 0, f(6), { g }), ...pone(1, f(n), 25)], {});
const LC = [['fus', 4], ['at', 2]]; for (const g of [0, 1, 2]) for (const [n, L] of [['1 tan 3 fus', [['tan', 1], ['fus', 3]]], ['2 tan', [['tan', 2]]], ['8 fus', f(8)]]) corre(`fama ${g}, con cohetes, plantada, contra ${n}`, () => [...legion(0, 0, 0, 0, LC, { g }), ...pone(1, L, 45)], { escudo: E, quieta: 1 });
console.log('NRE: rodeada, por dos lados'); for (const g of [0, 1, 2]) for (const n of [3, 4, 5]) corre(`fama ${g}, contra ${2 * n} fus, mitad de frente y mitad de atras`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...punta(f(n), 0), ...punta(f(n), Math.PI)], { escudo: E, quieta: 1 });
console.log('NRE: famosa que sale atras de un cebo hacia lo que espera a 55 m (sin escudo) o que se queda');
for (const g of [2]) for (const sale of [0, 1]) for (const [n, L] of [['6 fus', f(6)], ['7 fus', f(7)], ['8 fus', f(8)], ['1 art y 3 fus', [['art', 1], ['fus', 3]]]]) corre(`${sale ? 'sale a' : 'espera, y vienen'} ${n}`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...pone(1, L, 55).map((u) => (sale ? { ...u, espera: 1 } : u))], sale ? {} : { escudo: E, quieta: 1 });
console.log('ZAL: precio comun menos 50 por cada uno que va adentro. Salen con un cuarto, un tercio o media vida');
for (const b of [.25, .33, .5]) for (const [n, k, L] of [['1 tan', 1, [['tan', 1]]], ['3 tan', 3, [['tan', 3]]], ['1 tan 1 fus', 1, [['tan', 1], ['fus', 1]]], ['1 tan 2 fus', 1, [['tan', 1], ['fus', 2]]], ['5 at', 1, [['at', 5]]]]) corre(`${k} tanque de Albion (salen con ${b}) contra ${n}`, () => [...pone(0, [['tan', k]], -20, 0, { adentro: 3 }), ...pone(1, L, 20)], { bajan: b });
