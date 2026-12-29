// Lanzador Chakra y dron Nazar (tools/modelos/especial_zwi.py). La rueda de atrás gira en Z del juego (el eje del tubo); el disco va acostado, con el
// origen en el centro, y gira en Y; las cuatro hélices del dron giran en Y.
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.095, -0.5],
    ojo: [0, 0.183],
    movil: { rueda: { en: [[0, 0.095, 0.1165]] }, disco: { en: [[0, 0.095, -0.42]] } },
    puntos: {},
  },
  dron: {
    movil: { helice: { en: [[0.2, 0.062, -0.178], [-0.2, 0.062, -0.178], [0.2, 0.062, 0.178], [-0.2, 0.062, 0.178]] } },
    ojo: [0, 0.02, -0.13],
    boca: [0, -0.0745, -0.13],
    luz: [[0, 0.236, 0], [0, -0.13, 0], [0, -0.01, 0.125]],
  },
};
