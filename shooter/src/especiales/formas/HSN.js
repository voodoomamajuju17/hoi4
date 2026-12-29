// Arpón de Cabrestante y dron Pardela (tools/modelos/especial_hsn.py). El arpón mira a -Z con el origen en la cola; el carrete gira en X; el ala aletea en Z.
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.085, -0.422],
    ojo: [0, 0.172],
    movil: { arpon: { en: [[0, 0.085, -0.212]] }, carrete: { en: [[-0.082, 0.097, -0.044]] } },
    puntos: { cable: [[0, 0.085, -0.418]] },
  },
  dron: {
    movil: { ala: { en: [[0.0405, 0.0165, -0.03]], espejo: true } },
    ojo: [0, -0.034, -0.1],
    boca: [0, -0.062, -0.13],
    luz: [[0, 0.014, 0.236], [0.062, 0.0165, -0.066], [-0.062, 0.0165, -0.066]],
  },
};
