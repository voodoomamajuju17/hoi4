// Cuentas de papel NRE y ZAL con lo que pide la nota de lore. Puntos en 2D, sin caminos ni edificios. NO es el juego. Base: ../cierre/pelea.mjs.
import { UNI, CONTRA } from '../../../../src/nucleo/tablas.js';
const DT = .1; let s = 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const U = { ...UNI, mar: { hp: 150, bl: 'inf', arma: 'martillo', dmg: 30, cd: 1.2, ran: 2.5, v: 4.6 } }, K = { ...CONTRA, martillo: { inf: 30, lig: 100, pes: 100, aire: 0 } };
const GD = [1, 1.2, 1.4], GA = [1, 1.15, 1.3];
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
console.log('NRE: una legion de 6 fusiles segun su fama'); for (const g of [0, 1, 2]) { for (const n of [7, 8, 9, 10, 11]) corre(`fama ${g}, plantada y de frente, contra ${n} fus`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...pone(1, f(n), 45)], { escudo: E, quieta: 1 }); }
for (const g of [1, 2]) for (const n of [6, 7, 8, 9]) corre(`fama ${g}, marchando (sin escudo), contra ${n} fus`, () => [...legion(0, -20, 0, 0, f(6), { g }), ...pone(1, f(n), 25)], {});
console.log('NRE: con dos cohetes (4 fus y 2 at)'); const LC = [['fus', 4], ['at', 2]]; for (const g of [0, 1, 2]) for (const [n, L] of [['1 tan', [['tan', 1]]], ['1 tan 3 fus', [['tan', 1], ['fus', 3]]], ['2 tan', [['tan', 2]]], ['8 fus', f(8)], ['10 fus', f(10)]]) corre(`fama ${g}, plantada, contra ${n}`, () => [...legion(0, 0, 0, 0, LC, { g }), ...pone(1, L, 45)], { escudo: E, quieta: 1 });
console.log('NRE: la famosa que sale a buscar contra una plantada que espera; 5 at que reculan y 6 fus de costado');
for (const [q, sale, g] of [['obedece (fama 1)', 0, 1], ['famosa, sale', 1, 2], ['famosa, si obedeciera', 0, 2]]) { corre(`${q}: contra 4 at que reculan solos (400)`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...pone(1, [['at', 4]], 50)], { escudo: E, quieta: 1, sale, recula: 30 }); corre(`${q}: 2 at de cebo y 6 fus a 40 m para el costado (560)`, () => [...legion(0, 0, 0, 0, f(6), { g }), ...pone(1, [['at', 2]], 50), ...pone(1, f(6), 50, 40)], { escudo: E, quieta: 1, sale }); }
console.log('NRE: tres legiones, una famosa, contra dos puntas'); for (const g of [0, 1, 2]) for (const n of [10, 11, 12, 13]) corre(`tres en triangulo (una con fama ${g}) contra ${2 * n} fus en dos puntas`, () => [...[0, 1, 2].flatMap((i) => { const a = (i * 2 * Math.PI) / 3; return legion(i, Math.cos(a) * 4, Math.sin(a) * 4, a, f(6), { g: i ? 0 : g }); }), ...punta(f(n), .5), ...punta(f(n), .5 + Math.PI)], { escudo: E, quieta: 1 });
console.log('ZAL: tanque con tres adentro (bando 0) contra lo comun; salen con media vida');
const T3 = (n, a = 3) => pone(0, [['tan', n]], -20, 0, { adentro: a });
for (const b of [0, .5, 1]) for (const [n, k, L] of [['1 tan', 1, [['tan', 1]]], ['2 tan', 2, [['tan', 2]]], ['1 tan 3 fus', 1, [['tan', 1], ['fus', 3]]], ['6 at (600)', 1, [['at', 6]]], ['3 at 5 fus (600)', 1, [['at', 3], ['fus', 5]]]]) corre(`${k} tanque de Albion (salen con ${b} de vida) contra ${n}`, () => [...T3(k, b ? 3 : 0), ...pone(1, L, 20)], { bajan: b });
for (const [n, L] of [['1 tan 5 fus (900)', [['tan', 1], ['fus', 5]]], ['4 at 8 fus (880)', [['at', 4], ['fus', 8]]], ['15 fus (900)', f(15)]]) for (const a of [0, 3]) corre(`1 tanque (${a} adentro) y 6 obreros (900) contra ${n}`, () => [...T3(1, a), ...pone(0, [['mar', 6]], -24), ...pone(1, L, 20)], {});
for (const [n, L] of [['1 tan', [['tan', 1]]], ['8 fus', f(8)]]) corre(`2 exploradores con 2 adentro contra ${n}`, () => [...pone(0, [['exp', 2]], -20, 0, { adentro: 2 }), ...pone(1, L, 20)], {});
