// Repaso con los números finales y más semillas: lo que va escrito en el diseño sale de acá.
import { cruce, costa, precio, n } from './duelos.mjs'; const f = (r) => `${r[0]} en ${r[1]} s`, mez = { esc: 4, sub: 2, cru: 2 };
console.log('rueda, 1.600 por lado, 8 semillas x 2 lados:', [['esc', 'sub'], ['sub', 'cru'], ['cru', 'esc'], ['esc', 'nav'], ['nav', 'sub'], ['nav', 'cru']].map(([a, b]) => `${a}-${b} ${f(cruce(a, b, 1600, 8))}`).join(' · '));
console.log('Alta Mar x1,2 de vida, flota 4/2/2:', f(cruce(mez, mez, 0, 10, [1.2, 1])), '; pareja', f(cruce(mez, mez, 0, 10)));
console.log('costa a 14 m, 1.100 por lado, 8 semillas:', [['at', 'esc'], ['tan', 'esc'], ['fus', 'esc'], ['art', 'esc'], ['art', 'cru'], ['at', 'cru'], ['tan', 'cru']].map(([a, b]) => `${a}-${b} ${f(costa(a, b, 14, 8, 1100))}`).join(' · '), '| artillería con 2.100', f(costa('art', 'cru', 14, 8, 2100)));
