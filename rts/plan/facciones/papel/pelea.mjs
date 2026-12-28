// Peleas de papel para el cierre: puntos en 2D, sin caminos ni edificios. NO es el juego. Base: ../tramposo/choque.mjs y monte.mjs, con las reglas corregidas.
import { UNI, CONTRA } from '../../../src/nucleo/tablas.js';
const DT = .1; let s = 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const U = { ...UNI }, K = { ...CONTRA };
const mar = (inf) => { U.mar = { hp: 150, bl: 'inf', arma: 'martillo', dmg: 30, cd: 1.2, ran: 2.5, v: 4.6 }; K.martillo = { inf, lig: 100, pes: 100, aire: 0 }; };
const bar = (dmg, hp = 480) => { U.bar = { hp, bl: 'lig', arma: 'bala', dmg, cd: 1, ran: 30, v: 7, ancla: 2 }; U.arp = { hp, bl: 'lig', arma: 'cohete', dmg: 110, cd: 3, ran: 38, v: 7, ancla: 2 }; };
mar(35); bar(28);
const pone = (b, L, x, z = 0, mira = b ? Math.PI : 0) => { const o = []; let n = 0; for (const [k, c] of L) for (let i = 0; i < c; i++, n++) { const r = Math.floor(n / 6); o.push({ b, k, u: U[k], hp: U[k].hp, x: x + (b ? 1 : -1) * r * 2.3, z: z + ((n % 6) - 2.5) * 2.3, cd: rnd() * U[k].cd, anc: 0, mv: 0, leg: -1, mira }); } return o; };
/** r.escudo: cuanto entra de frente · r.pasa: armas que lo ignoran · r.para: cuantos martillos frenan un vehiculo · r.monte: hondura · r.quietos: los vehiculos solo se tapan quietos */
function pelea(L, r, max = 300) {
  let t = 0, par = 0; for (; t < max; t += DT) { par ^= 1;
    const v = [0, 1].map((b) => L.filter((u) => u.b === b && u.hp > 0)); if (!v[0].length || !v[1].length) break; const G = [];
    for (const u of L) u.enc = 0; if (r.para) for (const u of L) if (u.k === 'mar' && u.hp > 0 && u.obj?.hp > 0 && u.obj.u.bl !== 'inf' && Math.hypot(u.x - u.obj.x, u.z - u.obj.z) < 3.2) u.obj.enc++;
    const enM = (o) => r.monte && o.b === 0 && o.x <= 0 && o.x >= -r.monte && (o.u.bl === 'inf' || !r.quietos || t - o.mv > 2);
    for (const u of par ? L : L.slice().reverse()) {
      if (u.hp <= 0) continue; if (r.para && u.enc >= r.para) continue; u.cd = Math.max(0, u.cd - DT); let e = null, d = 1e9, w = 1e9;
      for (const o of v[1 - u.b]) { if (o.hp <= 0 || !K[u.u.arma][o.u.bl]) continue; const q = Math.hypot(o.x - u.x, o.z - u.z), p = q * (u.k === 'mar' && o.u.bl === 'inf' ? 1.6 : 1); if (p < w) { w = p; d = q; e = o; } } if (!e) continue; u.obj = e;
      const ran = enM(e) ? Math.min(8, u.u.ran) : u.u.ran, vel = u.u.v * (r.monte && u.b === 1 && u.x <= 0 && u.x >= -r.monte ? .6 : 1);
      if (d > ran) { if (r.quieto === u.b) continue; if (!u.cd) u.cd = rnd() * u.u.cd * .5; u.anc = 0; u.mv = t; u.x += ((e.x - u.x) / d) * vel * DT; u.z += ((e.z - u.z) / d) * vel * DT; continue; }
      if (u.u.ancla && (u.anc += DT) < u.u.ancla) continue; if (u.cd > 0 || d < (u.u.min ?? 0)) continue; u.cd = u.u.cd;
      const pega = (o, m) => { let f = (K[u.u.arma][o.u.bl] / 100) * m; if (r.escudo && o.leg >= 0 && !(r.pasa ?? ['explosivo']).includes(u.u.arma) && v[0].filter((q) => q.leg === o.leg).length >= 3) { let a = Math.atan2(u.z - o.z, u.x - o.x) - o.mira; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a < Math.PI / 3) f *= r.escudo; } G.push([o, u.u.dmg * f * (.9 + .2 * rnd())]); };
      pega(e, 1); if (u.u.area) for (const o of v[1 - u.b]) if (o !== e) { const q = Math.hypot(o.x - e.x, o.z - e.z); if (q < u.u.area) pega(o, 1 - (.6 * q) / u.u.area); }
    }
    for (const [e, q] of G) e.hp -= q;
  } return [L.filter((u) => u.b === 0 && u.hp > 0).length, L.filter((u) => u.b === 1 && u.hp > 0).length, t];
}
const N = 24, corre = (n, arma, r = {}) => { let g = 0; const q = [0, 0, 0]; for (let k = 0; k < N; k++) { s = 1000 + 77 * k; for (let i = 0; i < 5; i++) rnd(); const R = pelea(arma(), r); g += R[0] > 0 && !R[1]; R.forEach((v, i) => (q[i] += v / N)); } console.log(' ', n.padEnd(64), `gana ${String(Math.round((g / N) * 100)).padStart(3)}%`, 'quedan', q[0].toFixed(1), 'a', q[1].toFixed(1), q[2].toFixed(0) + 's'); };
const f = (n) => [['fus', n]], van = (a, b, da = 25, db = 25) => () => [...pone(0, a, -da), ...pone(1, b, db)];
const legion = (g, x, z, mira, L = f(6)) => pone(0, L, x, z, mira).map((u, i) => { const c = ((i % 6) - 2.5) * 2.3; u.leg = g; u.x = x - Math.sin(mira) * c; u.z = z + Math.cos(mira) * c; return u; }), tri = () => [0, 1, 2].flatMap((g) => { const a = (g * 2 * Math.PI) / 3; return legion(g, Math.cos(a) * 4, Math.sin(a) * 4, a); });
const punta = (L, a, R = 45) => pone(1, L, 0).map((u, i) => { const c = ((i % 6) - 2.5) * 2.3, r = R + Math.floor(i / 6) * 2.3; u.x = Math.cos(a) * r - Math.sin(a) * c; u.z = Math.sin(a) * r + Math.cos(a) * c; return u; });
const P1 = ['explosivo'], P2 = ['explosivo', 'perforante', 'demoledor', 'martillo'];
console.log('NRE: una legion quieta, de frente. A) solo la explosion pasa el escudo  B) tambien el cañonazo');
for (const [n, L] of [['7 fus', f(7)], ['8 fus', f(8)], ['1 tanque', [['tan', 1]]], ['1 tanque y 3 fus', [['tan', 1], ['fus', 3]]]]) for (const [q, p] of [['A', P1], ['B', P2]]) corre(`${q} legion contra ${n}`, () => [...legion(0, 0, 0, 0), ...pone(1, L, 45)], { escudo: 2 / 3, pasa: p, quieto: 0 });
for (const [q, p] of [['A', P1], ['B', P2]]) { corre(`${q} tres legiones en triangulo contra 12 fus y 2 tan en dos puntas`, () => [...tri(), ...punta([['fus', 6], ['tan', 1]], .5), ...punta([['fus', 6], ['tan', 1]], .5 + Math.PI)], { escudo: 2 / 3, pasa: p, quieto: 0 }); corre(`${q} tres legiones (12 fus 6 at) contra 9 fus 3 at 2 tan de frente`, () => [...[-14, 0, 14].flatMap((z, g) => legion(g, 0, z, 0, [['fus', 4], ['at', 2]])), ...pone(1, [['fus', 9], ['at', 3], ['tan', 2]], 45)], { escudo: 2 / 3, pasa: p, quieto: 0 }); }
console.log('ZAL: martillos (50 cada uno) contra gente (60) segun cuanto pega a la gente');
for (const m of [25, 35, 45]) { mar(m); for (const [a, b] of [[12, 6], [12, 8], [16, 10], [20, 12]]) corre(`pega ${m}: ${a} obreros (${a * 50}) contra ${b} fus (${b * 60}), arrancan a 30 m`, van([['mar', a]], f(b), 15, 15), { para: 3 }); }
mar(35); for (const [a, L, n] of [[4, [['tan', 1]], '1 tanque'], [6, [['tan', 1]], '1 tanque'], [8, [['tan', 1], ['fus', 3]], '1 tanque y 3 fus'], [6, [['exp', 2]], '2 exploradores'], [10, [['tan', 2]], '2 tanques']]) corre(`${a} obreros contra ${n}`, van([['mar', a]], L), { para: 3 });
corre('8 obreros y 2 exploradores (680) contra 11 fus (660)', van([['exp', 2], ['mar', 8]], f(11)), { para: 3 });
console.log('HSN: barcaza segun daño, a igual gasto si sale 300'); for (const d of [28, 32, 38]) { bar(d); for (const [a, b] of [[1, 5], [2, 10], [4, 20]]) corre(`pega ${d}: ${a} barcazas (${a * 300}) contra ${b} fus (${b * 60})`, van([['bar', a]], f(b), 30, 30)); corre(`pega ${d}: 2 barcazas (600) contra 4 fus 4 at (640)`, van([['bar', 2]], [['fus', 4], ['at', 4]], 30, 30)); corre(`pega ${d}: 2 barcazas contra 4 exp (560)`, van([['bar', 2]], [['exp', 4]], 30, 30)); }
bar(32); for (const [a, b] of [[2, 1], [4, 2], [3, 2]]) corre(`${a} de arpon (${a * 320}) contra ${b} tanques (${b * 600})`, van([['arp', a]], [['tan', b]], 30, 30)); corre('2 barcazas y 2 de arpon (1240) contra 1 tan 6 fus 3 at (1260)', van([['bar', 2], ['arp', 2]], [['tan', 1], ['fus', 6], ['at', 3]], 30, 30));
console.log('EFE: 24 m de monte, los vehiculos tapados solo quietos; los de adentro esperan');
for (const [n, A, B] of [['8 fus contra 10 fus', f(8), f(10)], ['8 fus contra 12 fus', f(8), f(12)], ['2 tan contra 8 at', [['tan', 2]], [['at', 8]]], ['2 tan contra 12 at', [['tan', 2]], [['at', 12]]], ['2 tan contra 3 tan', [['tan', 2]], [['tan', 3]]], ['6 fus 2 at 1 tan (1160) contra 10 fus 4 at 1 tan (1600)', [['fus', 6], ['at', 2], ['tan', 1]], [['fus', 10], ['at', 4], ['tan', 1]]]]) corre(n, van(A, B, 6, 45), { monte: 24, quietos: 1, quieto: 0 });
