import { costa, pelea, cruce } from '../frente/duelos.mjs'; import { F, T } from '../frente/banco/rts/src/nucleo/datos.js';
// Igual plata: torres quietas contra tropa de tierra que avanza (llano, sin orilla). >0 gana la torre
const V = 1200, pr = (k) => F.precio[T[k]], n = (k) => Math.max(1, Math.round(V / pr(k))); const S = 4;
for (const t of ['ast', 'canon', 'nido']) { const r = []; for (const a of ['fus', 'at', 'exp', 'tan', 'art']) { let x = 0; for (let s = 1; s <= S; s++) { const p = pelea({ [t]: n(t) }, { [a]: n(a) }, s, { quieto: 0, d0: 23 }); x += p.a - p.b; } r.push(`${a} ${Math.round(100 * x / S)}`); } console.log(`${n(t)} ${t} (${V} de plata) contra igual plata de:`, r.join(' · ')); }
