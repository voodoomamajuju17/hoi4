import { cruce, costa, precio, n } from './duelos.mjs'; import { F, T } from './banco/rts/src/nucleo/datos.js';
const c = T.cru;
for (const [hp, dmg, ran, area] of [[1250, 140, 54, 6], [1400, 130, 52, 5], [1500, 120, 52, 4], [1400, 140, 52, 4], [1600, 110, 52, 4]]) {
  F.hp[c] = hp; F.dmg[c] = dmg; F.ran[c] = ran; F.area[c] = area; const f = (r) => r.join('/');
  console.log([hp, dmg, ran, area].join('/'), 'espejo', cruce({ cru: 1 }, { cru: 1 })[1], 'mar: esc', f(cruce('cru', 'esc', 1600)), 'sub', f(cruce('cru', 'sub', 1600)), 'nav', f(cruce('cru', 'nav', 1600)), '| gana la tierra: art', f(costa('art', 'cru', 14, 6, 1100)), 'art 2100', f(costa('art', 'cru', 14, 6, 2100)), 'canon 2 contra 1 a 6 m', f(costa({ canon: 2 }, { cru: 1 }, 6, 4)), 'art 2+canon 1 contra 2', f(costa({ canon: 1, art: 2 }, { cru: 2 }, 10, 6)));
}
