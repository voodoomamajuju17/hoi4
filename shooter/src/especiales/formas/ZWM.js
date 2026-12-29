// Motor del Espejismo y Sacre (tools/modelos/especial_zwm.py). Ejes del juego: +x derecha, +y arriba, -z al frente.
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.1, -0.37],
    ojo: [0, 0.254],                                                                                                  // el centro del aro del astrolabio
    movil: { caperuza: { en: [[0, 0.205, -0.3605]] } },                                                               // origen en la bisagra. Cerrada = 0; abre sumando en rx (sube por adelante). Tope 4.6: queda acostada entre la campana y la mira, por debajo del aro; a 4.71 ya toca
    puntos: { lente: [[0, 0.1, -0.369]] },
  },
  dron: {
    movil: { ala: { en: [[0.066, 0.022, -0.04]], espejo: true } },                                                   // aletea en Z del juego (Y de Python), origen en el hombro; la turbina va embutida en el ala, con rejilla fija
    ojo: [0, -0.061, -0.096],                                                                                        // la lámpara del pecho: la cabeza y el pico quedan arriba, fuera de cuadro
    boca: [0, -0.055, -0.1],
    luz: [[0, -0.058, -0.091], [0, 0.023, 0.187]],                                                                   // la lámpara del pecho y el farol de la vaina de la cola; los ojos ya brillan solos (material encendido)
  },
};
