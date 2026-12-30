import { cruce, costa, precio, n, pelea } from './duelos.mjs';
const f = (r) => r.join('/'), B = ['esc', 'sub', 'cru'];
console.log('Leviatán', precio('lev'), 'contra 1.000:', B.map((b) => `${n(b, 1000)} ${b} ${f(cruce({ lev: 1 }, b, 1000))}`).join('  '), '| contra 1.600:', B.map((b) => `${n(b, 1600)} ${b} ${f(cruce({ lev: 1 }, b, 1600))}`).join('  '), '| 2 nav', f(cruce({ lev: 1 }, { nav: 2 })));
console.log('orilla, 1.100 por lado (14 m), gana la tierra:', ['fus', 'at', 'exp', 'tan', 'art'].map((t) => `${t}: esc ${f(costa(t, 'esc', 14, 4, 1100))} cru ${f(costa(t, 'cru', 14, 4, 1100))}`).join('  '));
console.log('defensas a 14 m, igual plata:', [['nido', 2], ['canon', 2], ['ast', 2]].map(([t, c]) => `${c} ${t} (${precio(t) * c}): esc ${n('esc', precio(t) * c)} ${f(costa({ [t]: c }, 'esc', 14, 4, precio(t) * c))} cru ${n('cru', precio(t) * c)} ${f(costa({ [t]: c }, 'cru', 14, 4, precio(t) * c))}`).join('  '));
console.log('leviatán contra costa: 2 canon 2 nido', f(costa({ canon: 2, nido: 2 }, { lev: 1 }, 14, 4)), '3 art', f(costa({ art: 3 }, { lev: 1 }, 14, 4)));
