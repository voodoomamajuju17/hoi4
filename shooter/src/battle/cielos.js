/**
 * CIELOS — hora y tiempo de una batalla. Datos puros: los usan la guerra mundial, la batalla suelta y el mundo que se dibuja.
 *   cieloPara(id, mapa)  devuelve lo que `world.load` espera en `cielo`: { hour, weather, particles, mojado, ve, exposure }
 *   `ve` es cuánto ven los soldados de los dos bandos comparado con un día claro.
 */
const W = (cloudCoverage, fogDensity, turbidity, mas = {}) => ({ cloudCoverage, fogDensity, turbidity, ...mas });
export const CIELOS = {
  mapa: { n: 'El de siempre' },
  manana: { n: 'Mañana', en: 'A la mañana', hour: 8.3, weather: W(0.26, 1.3, 1.9) },
  mediodia: { n: 'Mediodía', en: 'Al mediodía', hour: 12.9, weather: W(0.16, 0.7, 1.5) },
  tarde: { n: 'Atardecer', en: 'Al atardecer', hour: 18.7, weather: W(0.42, 1.2, 2.7) },
  nublado: { n: 'Nublado', en: 'Con el cielo cubierto', hour: 11, weather: W(0.92, 2.6, 2.8, { cubierto: 0.72, manto: [0.5, 0.55, 0.6] }) },
  niebla: { n: 'Niebla', en: 'Con niebla', hour: 7.6, weather: W(0.7, 13, 3, { cubierto: 0.9, manto: [0.94, 0.98, 1], fogHeight: 34 }), exposure: -0.5, ve: 0.62 },
  tormenta: { n: 'Tormenta', en: 'Con tormenta', hour: 15.2, weather: W(0.98, 6, 3.4, { cloudDensity: 2.4, cubierto: 0.94, manto: [0.27, 0.31, 0.35] }), exposure: 0.45, particles: 'rain', mojado: 1, ve: 0.75 },
  noche: { n: 'Noche', en: 'De noche', hour: 22.6, weather: W(0.18, 1.4, 1.5), luz: { groundFill: 0.02, bounceFill: 0.02 }, exposure: 0.85, ve: 0.6 },
};
/** La tormenta de cada lugar es distinta. */
const PROPIA = {
  paso: { n: 'Ventisca', en: 'Con ventisca', weather: W(0.98, 13, 3, { cubierto: 0.94, manto: [0.82, 0.9, 1], fogHeight: 40 }), exposure: -0.2, particles: 'ventisca', mojado: 0, ve: 0.6 },
  desierto: { n: 'Tormenta de arena', en: 'Con tormenta de arena', hour: 14.6, weather: W(0.5, 17, 6, { cubierto: 0.94, manto: [0.9, 0.7, 0.46], fogHeight: 45 }), exposure: 0.2, particles: 'arena', mojado: 0, ve: 0.55 },
  selva: { n: 'Aguacero', en: 'Con aguacero', weather: W(0.98, 7, 3, { cubierto: 0.94, manto: [0.3, 0.35, 0.35] }) },
};
export function cieloPara(id, mapa) {
  const c = CIELOS[id]; if (!c || id === 'mapa') return null;
  return { id, ...c, ...(id === 'tormenta' ? PROPIA[mapa] : null) };
}
/** Qué puede tocar en cada terreno de la guerra mundial, con repeticiones para que lo raro sea raro. */
export const CLIMA = {
  costa: 'mapa mapa manana mediodia tarde nublado niebla tormenta noche', nieve: 'mapa mapa mediodia tarde nublado niebla tormenta tormenta noche', ciudad: 'mapa mapa manana mediodia tarde nublado niebla tormenta noche',
  desierto: 'mapa mapa manana mediodia tarde tarde tormenta tormenta noche', selva: 'mapa mapa manana mediodia nublado niebla tormenta tormenta noche', estepa: 'mapa mapa manana mediodia tarde nublado niebla tormenta noche',
  puerto: 'mapa mapa manana mediodia tarde nublado niebla tormenta noche',
};
for (const k in CLIMA) CLIMA[k] = CLIMA[k].split(' ');
