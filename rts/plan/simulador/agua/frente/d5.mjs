import { cruce, costa } from './duelos.mjs'; import { F, T } from './banco/rts/src/nucleo/datos.js';
const c = T.cru, f = (r) => r.join('/');
for (const [hp, dmg, ran, area, ex] of [[1250, 130, 52, 5, 1.3], [1100, 130, 52, 5, 1.25], [1100, 120, 52, 4, 1.3], [1000, 120, 52, 4, 1.25], [1100, 120, 52, 4, 1.5]]) {
  F.hp[c] = hp; F.dmg[c] = dmg; F.ran[c] = ran; F.area[c] = area; F.contra[T.art][c] = F.contra[c][c] = ex;
  console.log([hp, dmg, ran, area, ex].join('/'), 'espejo', cruce({ cru: 1 }, { cru: 1 })[1], 'mar: esc', f(cruce('cru', 'esc', 1600)), 'sub', f(cruce('cru', 'sub', 1600)), '| gana la tierra: art', f(costa('art', 'cru', 14, 6, 1100)), 'art 2100', f(costa('art', 'cru', 14, 6, 2100)), 'art 2+canon 1 contra 2', f(costa({ canon: 1, art: 2 }, { cru: 2 }, 10, 6)), 'art 2+at 5 contra 2', f(costa({ art: 2, at: 3 }, { cru: 2 }, 6, 6)));
}
