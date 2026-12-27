/** Combate solo: dos grupos del mismo costo se cruzan en campo abierto. Sale quién gana y con cuánto queda (% del valor). */
import { Partida } from './motor.mjs'; import { UNI, EDI } from './datos.mjs';
export function duelo(A, B, sem, { torres = null, dist = 110 } = {}) {
  const P = new Partida({ semilla: sem, largo: 400 }); for (const i of [0, 1]) { const S = P.bando(i, { ia: false }); S.umbral = 1e18; S.tOla = 1e9; }
  P.piensa = () => {}; const pon = (i, G) => { let v = 0; for (const k in G) for (let j = 0; j < G[k]; j++) { const u = P.une(i, k, (i ? 1 : -1) * (dist / 2 + (UNI[k].ran > 40 ? 18 : 0)), ((j * 7.3) % 60) - 30, false); u.modo = 'ola'; v += u.d.$; } return v; };
  const va = pon(0, A), vb = pon(1, B ?? {}); let vt = 0; if (torres) for (const k of torres) { P.edif(1, k, true, dist / 2 - 10, (vt / 900) * 9 - 20); vt += EDI[k].$; }
  P.lado[1].apagon = 1; P.energia = () => [1, 1]; if (torres) for (const u of P.U) if (u.i === 1) u.modo = 'casa';
  while (P.t < 180) { P.paso(); const a = P.valor(0), b = P.valor(1) + P.B.reduce((s, x) => s + x.E.$ * x.hp / x.max, 0); if (!a || !b) break; }
  const b1 = P.valor(1) + P.B.reduce((s, x) => s + x.E.$ * x.hp / x.max, 0); return { a: P.valor(0) / va, b: b1 / (vb + vt), t: P.t };
}
const n$ = (k, v) => Math.max(1, Math.round(v / (UNI[k].$)));
if (import.meta.url === `file://${process.argv[1]}`) {
  const T = ['fus', 'at', 'exp', 'tan', 'art', 'nav'], V = 4500, R = 12;
  console.log(`Cada celda: valor que le queda a la fila menos el que le queda a la columna, en %, con ${V} créditos por lado (media de ${R} cruces). Positivo = gana la fila.`);
  console.log('| | ' + T.map((k) => UNI[k].n).join(' | ') + ' |'); console.log('|---|' + T.map(() => '---|').join(''));
  for (const a of T) { const f = []; for (const b of T) { let x = 0; for (let s = 0; s < R; s++) { const r = duelo({ [a]: n$(a, V) }, { [b]: n$(b, V) }, s + 1); x += r.a - r.b; } f.push(a === b ? '·' : Math.round(100 * x / R)); } console.log(`| ${UNI[a].n} | ${f.join(' | ')} |`); }
  const G = { 'Todo tanques': { tan: 12 }, 'Todo fusileros': { fus: 90 }, 'Todo antitanque': { at: 36 }, 'Tanques + antitanque + exploradores': { tan: 6, at: 9, exp: 5 }, 'Tanques + fusileros': { tan: 8, fus: 30 }, 'Exploradores + antitanque': { exp: 10, at: 18 }, 'Tanques + artillería + fusileros': { tan: 6, art: 3, fus: 16 } };
  const N = Object.keys(G); console.log('\nComposiciones de 9000 créditos (gana la fila, de 12)'); console.log('| | ' + N.join(' | ') + ' | suma |'); console.log('|---|' + N.map(() => '---|').join('') + '---|');
  for (const a of N) { let tot = 0; const f = N.map((b) => { if (a === b) return '·'; let w = 0; for (let s = 0; s < R; s++) { const r = duelo(G[a], G[b], 50 + s); if (r.a > r.b) w++; } tot += w; return w; }); console.log(`| ${a} | ${f.join(' | ')} | ${tot} |`); }
  console.log('\nContra defensas fijas (4 cañones y 3 nidos, 4800 créditos): qué le queda al que ataca con 4800, y a la defensa');
  for (const [n, g] of Object.entries({ Fusileros: { fus: 48 }, Tanques: { tan: 6 }, 'Artillería sola': { art: 5 }, 'Tanques y artillería': { tan: 4, art: 2 }, Antitanque: { at: 19 }, Naves: { nav: 4 }, '9600 en tanques': { tan: 13 }, '9600 mezcla': { tan: 6, art: 3, fus: 20 } })) { let a = 0, b = 0, t = 0; for (let s = 0; s < R; s++) { const r = duelo(g, null, 90 + s, { torres: ['canon', 'nido', 'canon', 'nido', 'canon', 'nido', 'canon'] }); a += r.a; b += r.b; t += r.t; } console.log(`  ${n}: ataca ${Math.round(100 * a / R)} %, defensa ${Math.round(100 * b / R)} %, ${Math.round(t / R)} s`); }
}
