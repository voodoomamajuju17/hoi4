// Motor del Espejismo y Sacre (tools/modelos/especial_zwm.py). Ejes del juego: +x derecha, +y arriba, -z al frente.
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.1, -0.37],
    ojo: [0, 0.24],                                                                                                   // rasante al trono del astrolabio
    movil: { caperuza: { en: [[0, 0.211, -0.352]] } },                                                               // origen en la bisagra. Cerrada = 0; abre sumando en rx (sube por adelante). Del todo abierta, rx = 4.71: queda echada sobre el tambor y no tapa la mira
    puntos: { lente: [[0, 0.1, -0.369]] },
  },
  dron: {
    movil: { ala: { en: [[0.066, 0.022, -0.04]], espejo: true } },                                                   // aletea en Z del juego (Y de Python), origen en el hombro; el ventilador va embutido en el ala
    ojo: [0, 0.03, -0.21],
    boca: [0, -0.055, -0.1],
    luz: [[0, -0.06, -0.09], [0.03, 0.035, -0.19], [-0.03, 0.035, -0.19]],                                           // la lámpara del pecho y los dos ojos
  },
};
