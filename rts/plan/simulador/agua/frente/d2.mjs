import { cruce, costa, precio, n } from './duelos.mjs';
const B = ['esc', 'sub', 'cru'];
for (const V of [1000, 2600]) { console.log('mar abierto, plata', V, B.map((k) => `${k} ${n(k, V)}`).join(', ')); for (const [a, b] of [['esc', 'sub'], ['sub', 'cru'], ['cru', 'esc']]) console.log(`  ${a} contra ${b}: ${cruce(a, b, V).join(' en ')} s`); }
console.log('mezcla contra uno solo (2.600):'); const mez = { esc: 4, sub: 2, cru: 2 }; for (const b of B) console.log(`  4 esc 2 sub 2 cru (${4 * 260 + 600 + 1080}) contra ${b} ${n(b, 2720)}: ${cruce(mez, b, 2720).join(' en ')} s`);
console.log('orilla, tierra plantada a 14 m del agua, plata 1.100 por lado. >0 gana la tierra');
for (const t of ['fus', 'at', 'tan', 'art', 'exp']) console.log(' ', t, n(t, 1100), B.filter((b) => b !== 'sub').map((b) => `${b} ${costa(t, b, 14, 4, 1100).join(' en ')} s`).join(' · '));
console.log('defensas a 14 m del agua, 2 por lado contra igual plata'); for (const [t, c] of [['nido', 2], ['canon', 2], ['ast', 1]]) { const V = precio(t) * c; console.log(' ', t, c, V, B.filter((b) => b !== 'sub').map((b) => `${b} ${n(b, V)}: ${costa({ [t]: c }, b, 14, 4, V).join(' en ')} s`).join(' · ')); }
