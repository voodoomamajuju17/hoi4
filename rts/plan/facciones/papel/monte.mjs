// Tercera: desde cuantos metros se ve al que esta en el monte, y a que paso camina ahi el ajeno. Peleas de papel: puntos en 2D, sin caminos ni edificios. NO es el juego. Base: ../tramposo/choque.mjs y monte.mjs, con las reglas corregidas.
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
      const ran = enM(e) ? Math.min(r.ve ?? 8, u.u.ran) : u.u.ran, vel = u.u.v * (r.monte && u.b === 1 && u.x <= 0 && u.x >= -r.monte ? (r.lento ?? .6) : 1);
      if (r.recula && u.b === 0 && u.u.bl === 'inf' && d < (r.ve ?? 8) + 3 && u.x > -r.monte + 1) { u.x -= u.u.v * DT; u.mv = t; continue; }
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


for (const [ve, lento] of [[8, .6], [7, .55], [6, .6], [6, .5], [5, .5]]) for (const recula of [0, 1]) for (const n of [9, 10, 11, 12, 13]) corre(`se ve a ${ve} m, paso ${lento}, ${recula ? 'reculan desde el borde' : 'plantados a 18 m    '}: 8 contra ${n}`, van(f(8), f(n), recula ? 4 : 18, 45), { monte: 24, ve, lento, recula, quietos: 1, quieto: 0 });
