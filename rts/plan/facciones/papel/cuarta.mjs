// Cuarta: Albion contra robots a pie y contra dos legiones; la barcaza contra antitanques; tanques en el monte a 6 m y media marcha. Peleas de papel: puntos en 2D, sin caminos ni edificios. NO es el juego. Base: ../tramposo/choque.mjs y monte.mjs, con las reglas corregidas.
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
    for (const u of L) u.enc = 0; if (r.para) for (const u of L) if (u.k === 'mar' && u.hp > 0 && u.obj?.hp > 0 && (u.obj.u.bl !== 'inf' || u.obj.u.rob) && Math.hypot(u.x - u.obj.x, u.z - u.obj.z) < 3.2) u.obj.enc++;
    const enM = (o) => r.monte && o.b === 0 && o.x <= 0 && o.x >= -r.monte && (o.u.bl === 'inf' || !r.quietos || t - o.mv > 2);
    for (const u of par ? L : L.slice().reverse()) {
      if (u.hp <= 0) continue; if (r.para && u.enc >= (u.u.rob ? 1 : r.para)) continue; u.cd = Math.max(0, u.cd - DT); let e = null, d = 1e9, w = 1e9;
      for (const o of v[1 - u.b]) { if (o.hp <= 0 || !K[u.u.arma][o.u.bl]) continue; const q = Math.hypot(o.x - u.x, o.z - u.z), p = q * (u.k === 'mar' && o.u.bl === 'inf' ? 1.6 : 1); if (p < w) { w = p; d = q; e = o; } } if (!e) continue; u.obj = e;
      const ran = enM(e) ? Math.min(r.ve ?? 8, u.u.ran) : u.u.ran, vel = u.u.v * (r.monte && u.b === 1 && u.x <= 0 && u.x >= -r.monte ? (r.lento ?? .6) : 1);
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


const rob = (pega) => { U.rob = { ...UNI.fus, bl: 'rob', rob: 1 }; for (const k in K) K[k] = { ...K[k], rob: K[k].inf }; K.martillo.rob = pega; };
for (const pega of [30, 40, 50]) { mar(30); rob(pega); for (const [a, n] of [[17, 16], [12, 11], [12, 13], [9, 11]]) corre(`robots, pega ${pega}, uno lo para: ${a} obreros (${a * 50}) contra ${n} (${n * 53})`, van([['mar', a]], [['rob', n]], 15, 15), { para: 3 }); }
mar(30); const dos = (mira) => [legion(0, 0, -8, mira), legion(1, 0, 8, mira)].flat();
for (const n of [12, 14, 16, 18, 20]) corre(`dos legiones quietas (720) contra ${n} obreros (${n * 50}) de frente, el escudo no para martillos`, () => [...dos(0), ...pone(1, [['mar', n]], 30)], { escudo: 2 / 3, pasa: ['explosivo', 'martillo'], quieto: 0, para: 3 });
bar(38); U.arp.dmg = 130; for (const [a, n] of [[3, 9], [3, 7], [4, 12], [4, 9]]) corre(`${a} barcazas (${a * 300}) contra ${n} at (${n * 100})`, van([['bar', a]], [['at', n]], 30, 30));
corre('3 barcazas y 1 de arpon (1220) contra 1 tan 6 fus (960)', van([['bar', 3], ['arp', 1]], [['tan', 1], ['fus', 6]], 30, 30)); corre('9 obreros (450) contra 2 barcazas (600)', van([['mar', 9]], [['bar', 2]], 20, 20), { para: 3 });
for (const n of [6, 8, 10]) corre(`2 tan quietos en el monte (6 m, media marcha) contra ${n} at (${n * 100})`, van([['tan', 2]], [['at', n]], 18, 45), { monte: 24, quietos: 1, quieto: 0, ve: 6, lento: .5 }); corre('2 tan quietos en el monte (6 m, media marcha) contra 3 tan', van([['tan', 2]], [['tan', 3]], 18, 45), { monte: 24, quietos: 1, quieto: 0, ve: 6, lento: .5 });
