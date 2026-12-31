/**
 * Tres familias, todas dibujadas acá:
 *   icono(k)    24 × 24 de trazo parejo, del color del texto que lo rodea
 *   recurso(k)  comida, chatarra y litio: macizos y con su color, para distinguirlos de reojo
 *   trazo(d)    un ícono de los de 24 × 24 por su nombre o, si es de una facción, por sus trazos de SVG
 *   dibujo(k)   64 × 48, edificios, obrero y mejoras en perspectiva, con las partes pintadas del color del bando (lo pone el CSS según data-fac)
 * y los escudos de las facciones.
 */
import { cada } from '../facciones/index.js';

const D = {
  azar: '<path d="M12 2.800l8 4.600v9.200l-8 4.600-8-4.600V7.400zM4 7.400l8 4.600 8-4.600M12 12v9.200"/><path d="M12 6.900v.6M7.600 13.200v.6M8.800 16.200v.6M15 15.300v.6M16.800 12.600v.6"/>',
  avanzar: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/><path d="M21 5v14"/>',
  mover: '<path d="M12 3v11M7 9.500l5 5 5-5"/><path d="M4 16.500c0 2.500 3.600 4 8 4s8-1.500 8-4"/>',
  parar: '<path d="M8.300 3.500h7.400l4.800 4.800v7.400l-4.800 4.800H8.300l-4.800-4.800V8.300z"/><path d="M9 9h6v6H9z"/>',
  guardia: '<path d="M12 3l7.500 2.800v5.400c0 4.600-3 7.900-7.500 9.800-4.500-1.900-7.500-5.200-7.500-9.800V5.800z"/><path d="M12 8v8M8.500 12h7"/>',
  dispersar: '<path d="M10 10L4 4M4 8V4h4M14 10l6-6M16 4h4v4M10 14l-6 6M4 16v4h4M14 14l6 6M20 16v4h-4"/>',
  todas: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="9" cy="10" r="1.700"/><circle cx="15" cy="10" r="1.700"/><circle cx="12" cy="15" r="1.700"/>',
  aviso: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17v.500"/>',
  ejercito: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  atacar: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>', sigue: '<path d="M7 4.500l12 7.500-12 7.500z"/>',
  sonido: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mudo: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  teclas: '<path d="M3 6.500h18v11H3z"/><path d="M6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14h8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  completa: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  perdida: '<path d="M5 5l14 14M19 5L5 19"/>',
  reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  llega: '<path d="M4 12.500l5 5L20 6.500"/>', cierra: '<path d="M6 6l12 12M18 6L6 18"/>',
  construir: '<path d="M13.500 3.500l7 7M16.500 6.500l-3 3-4-4 2-2h4z"/><path d="M11 8L3.500 15.500l3 3L14 11"/><path d="M3 21h18"/>',
  libre: '<circle cx="10" cy="8" r="3.500"/><path d="M3.500 20v-2.500a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4V20"/><path d="M16.500 3H21l-4.500 5H21"/>',
  gente: '<circle cx="8.500" cy="8.500" r="3"/><path d="M3 19.500v-2a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v2"/><path d="M15 5.700a3 3 0 0 1 0 5.600M17 13.700a4 4 0 0 1 4 3.800v2"/>',
  centro: '<path d="M4 20V10l8-6 8 6v10z"/><path d="M12 9v7M8.500 12.500h7"/>',
  campana: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500h4M12 3v2"/>',
  reunion: '<path d="M6 21V4M6 5h12l-3.500 4 3.500 4H6"/>',
  pescar: '<path d="M15.500 5v9.500a4.500 4.500 0 0 1-9 0V12"/><path d="M3.500 14.500l3-3 3 3"/><circle cx="15.500" cy="3.500" r="1.500"/>',
  quitar: '<path d="M4 7h10M4 12h7M4 17h5"/><path d="M14 13l6 6M20 13l-6 6"/>',
  salir: '<path d="M13 4H4v16h9"/><path d="M9 12h12M17 8l4 4-4 4"/>', ocupar: '<path d="M11 4h9v16h-9"/><path d="M3 12h12M11 8l4 4-4 4"/>', girar: '<path d="M20 12a8 8 0 1 1-2.800-6.100"/><path d="M20 2.500V7h-4.500M12 12l4-4"/>',
  demoler: '<path d="M4 20l3-8 3 3 3-7 2 5 2-2 3 9z"/><path d="M15 3l1.500 3M20 5l-2.500 2"/>',
  obra: '<path d="M4 20V8h9M4 8l9 0 7 4M9 8v12M4 13h5M4 20h16"/>', nohaypaso: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', galon: '<path d="M5 13l7-5 7 5M5 18l7-5 7 5"/>',
};
export const icono = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">${D[k] ?? ''}</svg>`;

/** `d`: el nombre de uno de los de arriba, o los trazos de otro en el mismo lienzo. `clase`: 'dibujo' para que ocupe el lugar de una foto. */
export const trazo = (d, clase = 'ic') => `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${clase === 'ic' ? 2 : 1.6}" stroke-linecap="square" stroke-linejoin="miter">${D[d] ?? d ?? ''}</svg>`;

const HEX = 'M21 3 36 12v18L21 39 6 30V12z';
/** El escudo de cada facción: el mismo hexágono con su dibujo. */
export const ESCUDO = cada(({ tinta, escudo: e }) => `<svg class="escudo" viewBox="0 0 42 42" aria-hidden="true"><path fill="${e.fondo}" stroke="${e.filo}" stroke-width="1.500" d="${HEX}"/><g fill="none" stroke="${e.trazo ?? tinta}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${e.dibujo}</g></svg>`);

/* ---------- recursos */
const R = {
  c: '<path d="M12 22V9" stroke="#8a6a1e" stroke-width="1.800" fill="none"/><path d="M12 9.500C9.500 8 9.500 4.500 12 2c2.500 2.500 2.500 6 0 7.500zM11.300 13.500C8 13.500 6.200 11.300 6.200 8c3.300 0 5.100 2.200 5.100 5.500zM12.700 13.500c0-3.300 1.800-5.500 5.100-5.500 0 3.300-1.800 5.500-5.100 5.500zM11.300 18.500c-3.300 0-5.100-2.200-5.100-5.500 3.300 0 5.100 2.200 5.100 5.500zM12.700 18.500c0-3.300 1.800-5.500 5.100-5.500 0 3.300-1.800 5.500-5.100 5.500z" fill="#f0c659"/>',
  h: '<path d="M10.300 2h3.400l.5 2.700 2 .8 2.300-1.500 2.400 2.400-1.500 2.300.8 2 2.700.5v3.400l-2.700.5-.8 2 1.500 2.300-2.400 2.400-2.300-1.500-2 .8-.5 2.700h-3.400l-.5-2.700-2-.8-2.300 1.500L3.100 19.400l1.500-2.300-.8-2-2.700-.5v-3.400l2.700-.5.8-2L3.100 6.400 5.500 4l2.300 1.500 2-.8z" fill="#d08a5e"/><circle cx="12" cy="12.300" r="3.600" fill="#3a2216"/>',
  l: '<path d="M12 1.500l6 8.500-6 12.500L6 10z" fill="#7fdcf2"/><path d="M12 1.500l6 8.500h-6zM12 10l0 12.500L6 10z" fill="#c6f4ff"/><path d="M18.500 13l3 4-3 5.500-2.800-5.500z" fill="#5bb9d2"/><path d="M5.500 14.500L8 18l-2.500 4L3 18z" fill="#5bb9d2"/>',
};
export const recurso = (k) => `<svg class="ic r" viewBox="0 0 24 24" aria-hidden="true">${R[k]}</svg>`;

/* ---------- dibujos en perspectiva */
/** Del plano a la hoja: x va hacia abajo a la derecha, y hacia abajo a la izquierda, z hacia arriba. */
const iso = (x, y, z = 0) => `${(32 + (x - y) * 0.87).toFixed(1)} ${(31 + (x + y) * 0.5 - z).toFixed(1)}`;
const cara = (v, c) => `<path d="M${v.map((p) => iso(...p)).join('L')}z" fill="${c}"/>`;
/** Tres tonos por material: techo, lado con sol y lado en sombra. */
const M = {
  losa: ['#7e8570', '#5f6553', '#494e3f'], muro: ['#c9ccb8', '#a3a892', '#777c69'], hondo: ['#4a5142', '#333929', '#23281c'], tono: ['var(--t1)', 'var(--t2)', 'var(--t3)'], metal: ['#b8c0bb', '#8b948f', '#646c68'], madera: ['#a98a5c', '#84683f', '#5f4a2b'], tierra: ['#7d6440', '#5d4a2e', '#453620'], brote: ['#a8c94f', '#7c9c35', '#587224'], cobre: ['#d9a05c', '#b07a3b', '#7e5424'],
};
const caja = (x0, y0, z0, x1, y1, z1, m) => cara([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], M[m][1]) + cara([[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], M[m][2]) + cara([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], M[m][0]);
/** Techo a dos aguas con la cumbrera a lo largo de x. */
const aguas = (x0, y0, z, x1, y1, h, m, muro = 'muro') => { const c = (y0 + y1) / 2; return cara([[x0, y0, z], [x1, y0, z], [x1, c, z + h], [x0, c, z + h]], M[m][2]) + cara([[x1, y1, z], [x1, y0, z], [x1, c, z + h]], M[muro][2]) + cara([[x0, y1, z], [x1, y1, z], [x1, c, z + h], [x0, c, z + h]], M[m][0]); };
/** Cilindro parado. */
const tubo = (x, y, z0, z1, r, m) => { const [a, b] = iso(x, y, z0).split(' ').map(Number), t = +iso(x, y, z1).split(' ')[1], w = r * 1.23, h = r * 0.71; return `<path d="M${a - w} ${t}V${b}A${w} ${h} 0 0 0 ${a + w} ${b}V${t}z" fill="${M[m][1]}"/><path d="M${a} ${t}V${b + h}A${w} ${h} 0 0 0 ${a + w} ${b}V${t}z" fill="${M[m][2]}"/><ellipse cx="${a}" cy="${t}" rx="${w}" ry="${h}" fill="${M[m][0]}"/>`; };
const raya = (v, c, g = 1.4) => `<path d="M${v.map((p) => iso(...p)).join('L')}" stroke="${c}" stroke-width="${g}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Bandera con el color del bando. */
const flamea = (x, y, z, h = 9) => raya([[x, y, z], [x, y, z + h]], '#d8dccb', 1) + cara([[x, y, z + h], [x + 6, y, z + h - 1], [x + 6, y, z + h - 4.5], [x, y, z + h - 4]], 'var(--t1)');
const venta = (y, v, z0, z1, c = '#2c3324') => v.map(([a, b]) => cara([[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]], c)).join('');
const costado = (x, v, z0, z1, c = '#1f2418') => v.map(([a, b]) => cara([[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1]], c)).join('');

/** Un barquito de madera con la proa hacia +x: casco, caseta del color del bando y palo. `e`: escala. */
const casco = (x, y, z, e) => caja(x - 6 * e, y - 2.4 * e, z, x + 4 * e, y + 2.4 * e, z + 2.4 * e, 'madera') + cara([[x + 4 * e, y + 2.4 * e, z], [x + 8 * e, y, z + 0.6 * e], [x + 8 * e, y, z + 2.9 * e], [x + 4 * e, y + 2.4 * e, z + 2.4 * e]], M.madera[1]) + cara([[x + 4 * e, y - 2.4 * e, z + 2.4 * e], [x + 8 * e, y, z + 2.9 * e], [x + 4 * e, y + 2.4 * e, z + 2.4 * e]], M.madera[0]) + caja(x - 4.500 * e, y - 1.5 * e, z + 2.4 * e, x - 0.500 * e, y + 1.5 * e, z + 5.2 * e, 'muro') + caja(x - 4.800 * e, y - 1.8 * e, z + 5.2 * e, x - 0.200 * e, y + 1.8 * e, z + 5.9 * e, 'tono') + raya([[x + 1.5 * e, y, z + 2.4 * e], [x + 1.5 * e, y, z + 8.5 * e]], '#d8dccb', 0.9) + raya([[x + 1.5 * e, y, z + 8 * e], [x + 5.5 * e, y, z + 4.5 * e]], '#d8dccb', 0.7);
/** Un cuadro de agua, más clara adelante; y un pez visto de arriba. */
const olas = () => cara([[-18, -18, 0], [18, -18, 0], [18, 18, 0], [-18, 18, 0]], '#245f70') + cara([[-18, 2, 0.1], [18, 2, 0.1], [18, 18, 0.1], [-18, 18, 0.1]], '#2f7a90'), pez = (x, y, c) => cara([[x - 3, y, 0.3], [x, y - 1.5, 0.3], [x + 3, y, 0.3], [x, y + 1.5, 0.3]], c) + cara([[x - 2.500, y, 0.3], [x - 4.500, y - 1.5, 0.3], [x - 4.500, y + 1.5, 0.3]], c);
const G = {
  centro: () => caja(-17, -17, 0, 17, 17, 2, 'losa') + caja(-12, -13, 2, 8, 5, 11, 'muro') + venta(5, [[-10, -6], [-4, 0], [2, 6]], 4, 8) + caja(-12, -13, 11, 8, 5, 12.5, 'tono') + caja(-9, -11, 12.500, 1, -2, 19, 'muro') + venta(-2, [[-8, 0]], 14.5, 17, '#8fdcee') + caja(-9, -11, 19, 1, -2, 20, 'tono') + raya([[-4, -6.500, 20], [-4, -6.500, 23.500]], '#d8dccb', 1.1) + caja(-6, 7, 2, 12, 14, 6, 'muro') + costado(12, [[8, 13]], 2, 5) + caja(-6, 7, 6, 12, 14, 7, 'tono') + flamea(14, -13, 2, 12),
  vivienda: () => caja(-15, -15, 0, 15, 15, 1.5, 'losa') + caja(-12, -12, 1.5, 6, -2, 8, 'muro') + aguas(-13, -13, 8, 7, -1, 6, 'tono') + venta(-2, [[-10, -7], [-4, -1]], 3.5, 6.5, '#f3d98a') + caja(-8, 3, 1.5, 11, 12, 8, 'muro') + aguas(-9, 2, 8, 12, 13, 6, 'tono') + venta(12, [[-6, -3], [6, 9]], 3.5, 6.500, '#f3d98a') + venta(12, [[0, 3]], 1.5, 6),
  huerta: () => caja(-17, -17, 0, 17, 17, 1.5, 'tierra') + [-13, -7, -1, 5, 11].map((y) => raya([[-14, y, 2], [14, y, 2]], '#3f3119', 2.6) + raya([[-14, y, 4], [y < -4 ? 0 : 14, y, 4]], '#8fb23c', 3.4) + raya([[-14, y, 5.2], [y < -4 ? 0 : 14, y, 5.2]], '#bfdc62', 1.3)).join('') + caja(3, -15, 1.5, 14, -5, 8, 'muro') + aguas(2, -16, 8, 15, -4, 5, 'tono') + venta(-5, [[6, 10]], 1.5, 6),
  deposito: () => caja(-16, -16, 0, 16, 16, 1.5, 'losa') + caja(-13, -13, 1.5, 4, 2, 10, 'muro') + venta(2, [[-10, 1]], 1.5, 8) + caja(-14, -14, 10, 5, 3, 11.500, 'tono') + tubo(11, -8, 1.5, 15, 4, 'metal') + tubo(11, -8, 14.5, 15.5, 2, 'tono') + caja(-10, 7, 1.5, -4, 13, 6, 'cobre') + caja(-3, 7, 1.5, 3, 13, 6, 'madera') + caja(-7, 7.500, 6, -1.5, 12.500, 10, 'cobre') + caja(6, 5, 1.5, 12, 11, 5.5, 'metal'),
  cuartel: () => caja(-17, -17, 0, 17, 17, 1.5, 'losa') + caja(-14, -12, 1.5, 10, 0, 8.500, 'muro') + aguas(-15, -13, 8.500, 11, 1, 7, 'tono') + venta(0, [[-12, -9], [-6, -3], [0, 3], [6, 8.500]], 4, 7) + raya([[-13, 7, 1.7], [9, 7, 1.7]], '#d9cf9a', 0.9) + [-9, -3, 3].map((x) => tubo(x, 10, 1.5, 5.5, 1.5, 'tono') + tubo(x, 10, 5.500, 7.500, 1, 'cobre')).join('') + flamea(13, 9, 1.5, 15),
  fabrica: () => caja(-18, -18, 0, 18, 18, 1.5, 'losa') + caja(-15, -14, 1.5, 12, 6, 10, 'muro') + [-15, -8.250, -1.5, 5.250].map((x) => cara([[x, 6, 10], [x + 6.750, 6, 10], [x, 6, 15]], M.muro[1]) + cara([[x, -14, 15], [x, 6, 15], [x + 6.750, 6, 10], [x + 6.750, -14, 10]], M.tono[0])).join('') + venta(6, [[-11, -2]], 1.5, 8.5) + venta(6, [[2, 9]], 4, 7, '#8fdcee') + tubo(15, -12, 1.5, 21, 2.300, 'metal') + tubo(15, -12, 18, 19.500, 2.600, 'tono') + caja(-9, 9, 1.5, -2, 14.500, 4, 'hondo') + caja(-7.500, 10, 4, -3.500, 13.500, 6, 'tono') + raya([[-3.500, 12, 5.200], [2.500, 12, 5.200]], '#4f7536', 1.4),
  arsenal: () => caja(-17, -17, 0, 17, 17, 1.5, 'losa') + caja(-13, -13, 1.5, 7, 3, 9, 'muro') + caja(-14, -14, 9, 8, 4, 10.500, 'tono') + caja(-9, -9, 10.500, 1, -1, 13.500, 'metal') + venta(3, [[-10, -2]], 1.5, 7.500) + costado(7, [[-9, -2]], 3, 7) + [[-9, 11], [-3.500, 11], [2, 11], [7.500, 11]].map(([x, y]) => tubo(x, y, 1.5, 7, 1.700, 'cobre') + `<path d="M${iso(x - 1.7, y + 1.7, 7)}Q${iso(x, y, 13)} ${iso(x + 1.7, y - 1.7, 7)}z" fill="#e4b878"/>`).join(''),
  pista: () => caja(-18, -18, 0, 18, 18, 1.5, 'losa') + cara([[-14, -4, 1.6], [10, -4, 1.6], [10, 15, 1.6], [-14, 15, 1.6]], '#3a4034') + cara([[-11, -1, 1.7], [7, -1, 1.7], [7, 12, 1.7], [-11, 12, 1.7]], '#4b5243') + raya([[-7, 9, 1.8], [-7, 2, 1.8]], '#e9e4b4', 1.8) + raya([[3, 9, 1.8], [3, 2, 1.8]], '#e9e4b4', 1.8) + raya([[-7, 5.500, 1.8], [3, 5.500, 1.8]], '#e9e4b4', 1.8) + caja(-14, -15, 1.5, -2, -8, 7, 'muro') + caja(-14, -15, 7, -2, -8, 8, 'tono') + tubo(9, -12, 1.5, 15, 2.600, 'muro') + tubo(9, -12, 15, 19, 4, 'tono') + raya([[9, -12, 20.500], [9, -12, 25]], '#d8dccb', 1),
  nido: () => tubo(0, 0, 0, 2, 16, 'losa') + tubo(0, 0, 2, 7, 13, 'madera') + tubo(0, 0, 6.900, 7, 10, 'hondo') + tubo(0, 0, 4, 10, 4.500, 'tono') + raya([[-1, 3, 11], [-1, 21, 12.500]], '#a6afa9', 2.4) + raya([[4, 3, 11], [4, 21, 12.500]], '#a6afa9', 2.4) + caja(-2.500, -4, 10, 6, 5, 13.500, 'metal') + raya([[-9, 9.300, 4.500], [9.300, 9, 4.500]], '#5f4a2b', 0.8),
  canon: () => tubo(0, 0, 0, 3, 16.500, 'losa') + tubo(0, 0, 3, 7, 11, 'muro') + caja(-8, -8, 7, 8, 6, 14, 'tono') + caja(-5, -5, 14, 4, 2, 16, 'metal') + raya([[0, 6, 11], [0, 24, 12]], '#23281c', 5) + raya([[0, 6, 11.500], [0, 24, 12.500]], '#a6afa9', 3) + raya([[0, 22, 12.400], [0, 25, 12.600]], '#6b7470', 5),
  anti: () => tubo(0, 0, 0, 2, 15, 'losa') + caja(-6, -6, 2, 6, 6, 13, 'muro') + caja(-8, -8, 13, 8, 8, 15, 'tono') + tubo(0, 0, 15, 18, 5, 'metal') + [-3.5, 3.5].map((x) => raya([[x, 0, 17], [x + 9, -9, 29]], '#23281c', 4) + raya([[x, 0, 17.5], [x + 9, -9, 29.5]], '#a6afa9', 2.2)).join('') + venta(6, [[-3, 3]], 2, 8),
  barricada: () => caja(-18, -3, 0, 18, 4, 1, 'tierra') + [-17, -10, -3, 4, 11].map((x) => caja(x, -2, 1, x + 6, 3, 6, 'madera')).join('') + [-13.5, -6.5, 0.5, 7.5].map((x) => caja(x, -2, 6, x + 6, 3, 11, 'tierra')).join('') + [-14, 0, 14].map((x) => raya([[x - 3, 9, 0], [x + 3, 3, 12]], '#a6afa9', 2) + raya([[x + 3, 9, 0], [x - 3, 3, 12]], '#8b948f', 2)).join(''),
  pueblo: () => caja(-17, -17, 0, 17, 17, 1, 'tierra') + caja(-14, -14, 1, -2, -6, 7, 'muro') + aguas(-15, -15, 7, -1, -5, 5, 'madera') + caja(3, -13, 1, 13, -5, 6, 'muro') + aguas(2, -14, 6, 14, -4, 4.500, 'cobre') + tubo(1, 1, 1, 12, 3, 'metal') + caja(-13, 5, 1, -3, 13, 7, 'muro') + aguas(-14, 4, 7, -2, 14, 5, 'cobre') + venta(13, [[-10, -7]], 1, 5) + caja(5, 5, 1, 13, 12, 5, 'muro') + aguas(4, 4, 5, 14, 13, 4, 'madera') + flamea(1, 1, 12, 12),
  // los del mar: todavía sin foto. El Astillero, con media losa en el agua y un casco en la rampa; el Pesquero, de costado sobre el agua
  astillero: () => cara([[-18, -18, 0], [18, -18, 0], [18, 18, 0], [-18, 18, 0]], '#245f70') + cara([[3, -18, 0.1], [18, -18, 0.1], [18, 18, 0.1], [3, 18, 0.1]], '#2f7a90') + caja(-17, -17, 0, 3, 17, 1.5, 'losa') + caja(-14, -14, 1.5, -1, 0, 9, 'muro') + aguas(-15, -15, 9, 0, 1, 6, 'tono') + venta(0, [[-12, -4]], 1.5, 7.500) + cara([[-9, 5, 1.6], [13, 5, 0.3], [13, 14, 0.3], [-9, 14, 1.6]], M.madera[0]) + casco(3, 9.500, 1.6, 0.8) + raya([[-12, 9.500, 1.5], [-12, 9.500, 15], [-2, 9.500, 15]], '#8b948f', 1.6) + raya([[-2, 9.500, 15], [-2, 9.500, 9]], '#d8dccb', 0.8),
  pesq: () => olas() + casco(0, 0, 0, 1.9) + raya([[10, 0, 4], [19, 0, 0.5]], '#d8dccb', 0.7),
  // los campos de mar: peces, un casco roto de fierro que asoma, uno entero de madera a medio hundir, y la mancha clara de la salmuera con su sal
  cardumen: () => olas() + [[-9, -8], [1, -11], [8, -3], [-4, 0], [5, 7], [-11, 8], [-1, 11]].map(([x, y], n) => pez(x, y, n % 3 ? '#e3bd55' : '#f0d98a')).join(''),
  pecio: () => olas() + cara([[-11, -3, 0], [5, -3, 0], [9, -3, 9], [-6, -3, 6]], '#8a4a2a') + cara([[5, -3, 0], [5, 4, 0], [9, 3, 9], [9, -3, 9]], '#6e3a20') + cara([[-6, -3, 6], [9, -3, 9], [9, 3, 9], [-6, 4, 6]], '#d07a45') + raya([[-2, 0.500, 7], [-2, 0.500, 14]], '#8a4a2a', 1.6) + cara([[-14, 6, 0], [-8, 6, 0], [-9, 9, 2.5], [-13, 9, 2]], '#a85c34'),
  naufragio: () => olas() + casco(-2, -2, -3, 2.3) + cara([[-18, 3, 0.2], [18, 3, 0.2], [18, 18, 0.2], [-18, 18, 0.2]], '#2f7a90') + cara([[6, 9, 0.3], [13, 9, 0.3], [12, 12, 2.4], [7, 12, 2]], '#a85c34') + cara([[-13, 10, 0.3], [-8, 10, 0.3], [-9, 13, 1.8]], '#d07a45'),
  salmuera: () => olas() + cara([[-12, -6, 0.2], [-2, -13, 0.2], [10, -9, 0.2], [14, 2, 0.2], [6, 12, 0.2], [-8, 10, 0.2], [-14, 2, 0.2]], '#4fb9cf') + cara([[-7, -4, 0.3], [0, -8, 0.3], [8, -4, 0.3], [9, 3, 0.3], [2, 7, 0.3], [-6, 5, 0.3]], '#8fe6f5') + [[-3, -2], [4, 1], [-1, 4], [6, -5], [-9, 6]].map(([x, y]) => cara([[x - 1.6, y, 0.4], [x, y - 1.6, 0.4], [x + 1.6, y, 0.4], [x, y + 1.6, 0.4]], '#f3fbfd')).join(''),
  casona: () => caja(-17, -17, 0, 17, 17, 1, 'tierra') + caja(-12, -10, 1, 10, 8, 12, 'muro') + aguas(-13.5, -11.5, 12, 11.5, 9.5, 8, 'madera') + venta(8, [[-9.5, -6], [5, 8.500]], 5, 9) + venta(8, [[-2, 2]], 1, 9, '#5f4a2b') + costado(10, [[-7, -3.500], [1, 4.500]], 5, 9) + caja(-9, 11, 1, -3, 14, 4.5, 'tierra') + caja(3, 11, 1, 9, 14, 4.5, 'tierra'),
  bunker: () => caja(-17, -17, 0, 17, 17, 1, 'tierra') + caja(-14, -14, 1, 14, 14, 4, 'tierra') + caja(-11, -11, 4, 11, 11, 12, 'losa') + caja(-13, -13, 12, 13, 13, 15, 'muro') + venta(11, [[-8, 8]], 7, 9.5) + costado(11, [[-6, 6]], 7, 9.5) + raya([[0, 11, 8.2], [0, 20, 8.2]], '#a6afa9', 2.4),
  trinchera: () => caja(-18, -18, 0, 18, 18, 1, 'tierra') + caja(-15, -11, 1, 15, -6, 6, 'tierra') + cara([[-15, -6, 1.1], [15, -6, 1.1], [15, 6, 1.1], [-15, 6, 1.1]], '#2c2113') + [-12, -5, 2, 9].map((x) => raya([[x, -6, 1.2], [x, -6, 6]], '#a98a5c', 1.8)).join('') + caja(-15, 6, 1, 15, 11, 5, 'tierra') + [-14, -7, 0, 7].map((x) => caja(x, 6.5, 5, x + 6, 10.5, 8, 'madera')).join(''),
  caida: () => caja(-18, -18, 0, 18, 18, 1, 'tierra') + cara([[-16, -4, 1.1], [14, -8, 1.1], [16, 10, 1.1], [-12, 12, 1.1]], '#2c2113') + caja(-13, -5, 1, 9, 6, 7, 'metal') + caja(-9, -3, 7, 3, 4, 11, 'hondo') + cara([[9, -5, 7], [16, 0, 3], [16, 2, 3], [9, 6, 7]], '#8b948f') + cara([[-6, 6, 4], [2, 6, 4], [-2, 19, 2], [-8, 19, 2]], '#b8c0bb') + cara([[-11, -5, 6], [-6, -5, 6], [-10, -13, 17], [-14, -12, 17]], '#646c68') + raya([[-4, 0, 13], [5, 5, 17]], '#23281c', 5) + raya([[-4, 0, 13.4], [5, 5, 17.4]], '#d08a5e', 3),
  fortin: () => caja(-18, -18, 0, 18, 18, 3, 'losa') + caja(-15, -15, 3, 15, 15, 12, 'muro') + caja(-16, -16, 12, 16, 16, 14, 'losa') + venta(15, [[-11, -7], [7, 11]], 6, 10) + costado(15, [[-11, -7], [7, 11]], 6, 10) + venta(15, [[-3, 3]], 3, 10, '#3f3119') + tubo(0, -2, 14, 19, 9, 'muro') + caja(-6, -8, 19, 6, 4, 24, 'metal') + raya([[0, 4, 22], [0, 22, 25]], '#23281c', 5.5) + raya([[0, 4, 22.5], [0, 22, 25.5]], '#a6afa9', 3.4),
  // de medio cuerpo, como los retratos de la tropa
  obr: () => '<path d="M14 48c0-9 4-14 11-15l14 0c7 1 11 6 11 15z" fill="var(--t2)"/><path d="M39 33c7 1 11 6 11 15H38z" fill="var(--t3)"/><path d="M22 34l4 14h12l4-14-6-1h-8z" fill="#e7a33d"/><path d="M26 48l-4-14 3-.7L30 48zM38 48l4-14-3-.7L34 48z" fill="#f6d79a"/><path d="M27 28h10v6c-3 2.500-7 2.500-10 0z" fill="#a8764d"/><path d="M23.500 17h17v8c0 5-4 8-8.500 8s-8.500-3-8.500-8z" fill="#c99467"/><path d="M34 17h6.500v8c0 5-4 8-8 8 2.500-3 3-10 1.500-16z" fill="#a8764d"/><path d="M21 18c0-8 4.500-12.500 11-12.500S43 10 43 18z" fill="#e9ece2"/><path d="M34 5.700C39.500 6.500 43 11 43 18h-6c.5-6-.5-10-3-12.300z" fill="#b4baab"/><path d="M19 17.500h26v2.800H19z" fill="#ffffff"/><path d="M50.500 44L53.500 13" stroke="#8a6a3c" stroke-width="2.600"/><path d="M45 15c4-5 11-5.500 16-2-5-.5-10 .5-14 4z" fill="#b8c0bb"/>',
  herr: () => '<path d="M17 41L43 13" stroke="#8a6a3c" stroke-width="4.500" stroke-linecap="round"/><path d="M34 8c8-3 16 0 20 8-6-4-11-4-16-1z" fill="#b8c0bb"/><path d="M34 8c-2 2-2 4-1 6l6 1z" fill="#8b948f"/><path d="M47 41L23 15" stroke="#6d5330" stroke-width="4.500" stroke-linecap="round"/><path d="M12 14l8-8 9 5-4 4 2 3-5 5-3-3-3 1z" fill="var(--t1)"/><path d="M12 14l3 6 3-1 3 3 5-5-2-2z" fill="var(--t2)"/>',
  armas: () => '<path d="M32 3l17 6v13c0 11-7 18-17 23C22 40 15 33 15 22V9z" fill="var(--t2)"/><path d="M32 3l17 6v13c0 11-7 18-17 23z" fill="var(--t3)"/><path d="M32 8l12 4.200V22c0 8-5 13.500-12 17.500C25 35.500 20 30 20 22v-9.800z" fill="#23281c"/><path d="M25 32V19c0-3 1.200-5 2.500-7 1.300 2 2.500 4 2.500 7v13zM34 32V19c0-3 1.200-5 2.500-7 1.300 2 2.500 4 2.500 7v13z" fill="#e4b878"/><path d="M25 25h5v7h-5zM34 25h5v7h-5z" fill="#b07a3b"/>',
  serie: () => [[13, 0], [0, 9], [26, 9]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M3 14h28l-4 7H7z" fill="#6b7257"/><path d="M8 17.500h18" stroke="#33392a" stroke-width="3" stroke-dasharray="3 1.800"/><path d="M7 8h20l4 6H3z" fill="var(--t2)"/><path d="M12 2h9l3 6H10z" fill="var(--t1)"/><path d="M22 5h14" stroke="#b8c0bb" stroke-width="2.600"/></g>`).join('') + '<path d="M8 41h40M42 35l8 6-8 6" stroke="#ffc53d" stroke-width="3.400" fill="none"/>',
  trueque: () => '<path d="M14 17h30l-7-8M50 31H20l7 8" stroke="var(--t1)" stroke-width="5" fill="none"/>',
};
/** Las cuatro etapas: una casa más por cada una, sobre la misma loma. */
const ETAPA = [null, 1, 2, 3, 4].map((n) => n && (() => caja(-17, -17, 0, 17, 17, 1.5, 'losa') + (n > 2 ? caja(-14, -14, 1.5, -5, -5, n > 3 ? 17 : 13, 'muro') + caja(-14, -14, n > 3 ? 17 : 13, -5, -5, n > 3 ? 18.500 : 14.500, 'tono') + venta(-5, [[-12, -10], [-9, -7]], n > 3 ? 11 : 8, n > 3 ? 14 : 11, '#f3d98a') : '') + (n > 3 ? caja(3, -14, 1.5, 13, -5, 14, 'muro') + caja(3, -14, 14, 13, -5, 15.500, 'tono') + venta(-5, [[4.500, 7], [9, 11.500]], 9, 12, '#8fdcee') : '') + (n > 1 ? caja(-14, 1, 1.5, -4, 12, 8, 'muro') + aguas(-15, 0, 8, -3, 13, 5, 'tono') : '') + (n === 1 ? cara([[-8, 9, 1.5], [9, 9, 1.5], [0.500, 0, 17]], M.tono[0]) + cara([[9, 9, 1.5], [9, -9, 1.5], [0.500, 0, 17]], M.tono[2]) + cara([[-2, 9, 1.5], [3, 9, 1.5], [0.500, 5, 10]], '#23281c') : caja(3, 3, 1.5, 13, 13, 6 + n, 'muro') + caja(3, 3, 6 + n, 13, 13, 7.500 + n, 'tono') + venta(13, [[5, 7.500], [9, 11.500]], 3, 6, '#f3d98a')) + flamea(15, -4, 1.5, 12)));
const YA = new Map();
/** El dibujo de una cosa por su clave; `etapa1` a `etapa4` para las etapas. */
export const dibujo = (k) => { if (!YA.has(k)) { const f = G[k] ?? ETAPA[/^etapa(\d)$/.exec(k)?.[1]]; YA.set(k, f ? `<svg class="dibujo" viewBox="0 0 64 48" aria-hidden="true">${f()}</svg>` : ''); } return YA.get(k); };
/** Lo que todavía no tiene ni foto ni dibujo: una caja gris con la tapa del bando, de edificio o de unidad, como se ve en el campo. */
export const gris = (edif) => `<svg class="dibujo" viewBox="0 0 64 48" aria-hidden="true">${edif ? caja(-15, -15, 0, 15, 15, 11, 'metal') + caja(-9, -9, 11, 9, 9, 14, 'tono') : caja(-14, -8, 0, 14, 8, 9, 'metal') + caja(-8, -5, 9, 6, 5, 13, 'tono')}</svg>`;
/** Luz, cara y sombra de los dibujos, con el color de cada facción: la hoja que pone hud.js. */
export const TONOS = Object.entries(cada((F) => F.tonos)).map(([f, t]) => `[data-fac=${f}]{${t.map((c, i) => `--t${i + 1}:${c}`).join(';')}}`).join('');
