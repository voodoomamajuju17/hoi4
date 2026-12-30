import { cruce, costa, precio, n } from './duelos.mjs'; import { F, T } from './banco/rts/src/nucleo/datos.js';
const c = T.cru, base = { hp: F.hp[c], dmg: F.dmg[c], ran: F.ran[c], area: F.area?.[c] };
console.log(Object.isFrozen(F.ran), base);
for (const [hp, dmg, ran, area] of [[1250, 140, 54, 6], [1250, 140, 50, 6], [1100, 125, 50, 5], [1100, 140, 48, 4], [1000, 125, 50, 4], [1250, 110, 50, 4]]) {
  F.hp[c] = hp; F.dmg[c] = dmg; F.ran[c] = ran; F.area[c] = area;
  console.log([hp, dmg, ran, area].join('/'), 'mar: contra esc', cruce('cru', 'esc', 1600).join('/'), 'contra sub', cruce('cru', 'sub', 1600).join('/'), '| orilla, gana la tierra: art', costa('art', 'cru', 14, 6, 1100).join('/'), 'art con 2.100', costa('art', 'cru', 14, 6, 2100).join('/'), 'at', costa('at', 'cru', 2, 4, 1100).join('/'), 'tan', costa('tan', 'cru', 2, 4, 1200).join('/'), 'canon a 6 m', costa({ canon: 2 }, { cru: 1 }, 6, 4).join('/'), 'canon 2+nido 1 a 6 contra 2', costa({ canon: 2, nido: 2 }, { cru: 2 }, 6, 4).join('/'));
}
