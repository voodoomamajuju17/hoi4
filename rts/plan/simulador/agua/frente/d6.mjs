import { cruce, costa, precio, n } from './duelos.mjs'; import { F, T } from './banco/rts/src/nucleo/datos.js';
const B = ['esc', 'sub', 'cru'], f = (r) => r.join('/'), mez = { esc: 4, sub: 2, cru: 2 };
console.log('FINAL común, igual plata 1.600: ', [['esc', 'sub'], ['sub', 'cru'], ['cru', 'esc'], ['nav', 'esc'], ['nav', 'sub'], ['nav', 'cru']].map(([a, b]) => `${a}-${b} ${f(cruce(a, b, 1600))}`).join('  '));
console.log('mezcla 4/2/2 contra nav de igual plata (6)', f(cruce(mez, { nav: 6 })), '; contra esc', f(cruce(mez, 'esc', 2720)), 'sub', f(cruce(mez, 'sub', 2720)), 'cru', f(cruce(mez, 'cru', 2720)));
console.log('uno a uno, s:', B.map((a) => `${a} ${cruce({ [a]: 1 }, { [a]: 1 })[1]}`).join(' '));
for (const m of [1.1, 1.15, 1.2, 1.25]) console.log(`Alta Mar vida x${m}: espejo`, B.map((a) => `${a} ${f(cruce(a, a, 1600, 4, [m, 1]))}`).join(' '), 'flota 4/2/2', f(cruce(mez, mez, 0, 4, [m, 1])), '| con la rueda en contra', [['esc', 'cru'], ['sub', 'esc'], ['cru', 'sub']].map(([a, b]) => `${a}-${b} ${f(cruce(a, b, 1600, 3, [m, 1]))}`).join(' '));
