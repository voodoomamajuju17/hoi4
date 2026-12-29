/** Rotativa Superávit y Cadete. Ejes del juego: +X derecha, +Y arriba, −Z al frente. */
const X = 0.232, Y = 0.014, D = -0.212, T = 0.204;          // las cuatro puntas del Cadete

export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.102, -0.74],
    ojo: [0, 0.216],
    movil: { giro: { en: [[0, 0.102, -0.235]] } },           // el ramillete: gira en Z del juego (la Y de Python)
    puntos: { pantalla: [[-0.062, 0.183, -0.063]], anillos: [[0, 0.102, -0.343], [0, 0.102, -0.451], [0, 0.102, -0.559]] },
  },
  dron: {
    movil: { helice: { en: [[X, Y, D], [-X, Y, D], [X, Y, T], [-X, Y, T]] }, ojo: { en: [[0, -0.04, -0.118]] } },
    ojo: [0, -0.04, -0.14],
    boca: [0, -0.03, -0.19],
    luz: [[0, 0.057, 0.181], [0.021, 0.018, 0.186], [-0.021, 0.018, 0.186]],
  },
};
