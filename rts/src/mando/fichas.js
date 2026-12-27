import { TIPOS, UNI, F as N } from '../nucleo/datos.js';

/** Lo que la pantalla dice de cada unidad. Los números salen de nucleo/datos.js; acá sólo van nombres, retrato (lugar en la tira de imágenes) y consejos. */
const F = {
  fus: { pl: 'Fusileros', foto: 0, gana: 'antitanque', pierde: 'explorador y tanque' },
  at: { pl: 'Antitanques', foto: 1, gana: 'tanque', pierde: 'fusilero' },
  exp: { pl: 'Exploradores', foto: 3, gana: 'fusilero', pierde: 'tanque' },
  tan: { pl: 'Tanques', foto: 2, gana: 'fusilero y explorador', pierde: 'antitanque' },
  art: { pl: 'Artillería', foto: 6, gana: 'infantería y defensas', pierde: 'explorador y tanque' },
  nav: { pl: 'Naves', foto: 4, gana: 'tanque y artillería', pierde: 'fusilero y antitanque' },
};
/** Por índice de tipo: { clave, n, pl, foto, gana, pierde, ...números } */
export const FICHA = TIPOS.map((k, t) => ({ clave: k, ...UNI[k], dmg: Math.round(N.dmg[t]), ...F[k] }));   // el daño, con el pulso puesto: el que de verdad se resta
export const LUGARES = 10;                           // retratos por tira

export const BANDO = {
  EFE: { n: 'Imperio', largo: 'Imperio Ecofascista', tinta: '#a4dc72', apodo: { exp: 'Ñandú', tan: 'Yaguareté', nav: 'Cóndor', art: 'Volcán' } },
  ASC: { n: 'Comuna', largo: 'Comuna Socialista Automatizada', tinta: '#ff8d84', apodo: { exp: 'Centinela', tan: 'T-90 Comunal', nav: 'Vector', art: 'Plan Quinquenal' } },
};

/** Cuántas de cada tipo hay en un ejército de `n`: la pantalla de inicio lo anuncia y main.js lo planta. */
export const TAMANOS = [8, 16, 30, 60];                // por bando: lo que se elige en el inicio. El tanque es caro: pocos, y cada uno pesa
export function reparto(n) {
  const at = Math.round(n * 0.23), exp = Math.round(n * 0.13), tan = Math.round(n * 0.13);
  return { fus: n - at - exp - tan, at, exp, tan };
}
