import * as THREE from 'three';
import { BASE, Y0 } from './urbe.js';
import { CAPITAL } from '../../facciones/capitales.js';

const C = (h) => new THREE.Color(h);
/** Canales y dársenas: rectángulos [x0, z0, x1, z1] hundidos en el piso parejo, con agua hasta la cintura. */
export const AGUA = Y0 - 1.5, FONDO = AGUA - 0.82;
export const canales = (L) => ({ canales: L, sea: AGUA, agua: { color: 0x14302e, calma: true, fondo: 2.6 }, height: (x, z) => { let d = -9; for (const [a, b, c, e] of L) d = Math.max(d, Math.min(x - a, c - x, z - b, e - z)); const t = Math.min(1, Math.max(0, d / 2.2)); return Y0 + (FONDO - Y0) * t * t * (3 - 2 * t); } });
/** Una capital: el mapa de siempre más lo que usan las ciudades. `fac` es la dueña y siempre defiende desde el este. */
export function capital({ fac, mats, palette, ...o }) {
  return {
    id: 'cap_' + fac, capital: fac, final: CAPITAL[fac].final, half: 180, compBase: 0.95, bioRate: 0.9, sea: null, duro: true, wind: 0.7, tanques: true, particles: null, seed: 9001, mini: [118, 114, 106], hour: 14,
    luz: { groundFill: 0.09, bounceFill: 0.13, skyFill: 0.9 }, weather: { cloudCoverage: 0.35, cloudDensity: 1.5, turbidity: 2.4, fogDensity: 1.5 }, flora: { arboles: [['alta', 1]], matas: 0, caidos: false }, paths: [[-1e4, 0, -9999, 0, 1]], suelo: 'concrete',
    palette: { a: C(0x4c4a42), b: C(0x45463a), dirt: C(0x4e483e), rock: C(0x77736a), beach: C(0x5e5a50), path: C(0x55534e), snow: C(0xe6ebef), ...palette }, mats: { ...BASE, ...mats }, height: () => Y0, ...o,
  };
}
/** Punto fijo de armas de la ciudad: se declara en cada pasada para que el mapa y el Kit queden de acuerdo. */
export function armas(K, M, L) {
  M.fijas = [];
  for (const [kind, x, z, yaw, bando, clave] of L) {
    const h = { mg: 0.45, aa: 0.8, obus: 1.35 }[kind], c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c]; M.fijas.push({ kind, x, z, yaw, bando, clave });
    const B = kind === 'mg' ? [[0, -1.55, 2.6, 0, 4], [-1.65, -0.75, 1.7, 1.05, 3], [1.65, -0.75, 1.7, -1.05, 3]] : kind === 'aa' ? [[0, -2.75, 3.2, 0, 3], [-2.5, -1.2, 2.6, 1.1, 3], [2.5, -1.2, 2.6, -1.1, 3]] : [[-1.7, -3.2, 2.6, 0.45, 3], [1.7, -3.2, 2.6, -0.45, 3]];
    for (const [a, b, l, g, n] of B) K.sandbags(...F(a, b), l, yaw + g, n); if (K.building) K.nav.push({ x, z, hx: h, hz: h, yaw, y0: Y0, y1: Y0 + 1.3 });
  }
}
