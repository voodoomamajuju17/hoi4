// Ballesta de Vagón y dron Frailecillo (tools/modelos/especial_zal.py). El clavo mira a -Z con el origen en la cola; la manivela gira en X; la pala
// (la derecha) se dobla girando en Y del juego, con la punta para atrás; la hélice del dron gira en Z y el ala aletea en Z.
export default {
  arma: {
    plantilla: 'fusil',
    boca: [0, 0.1215, -0.46],
    ojo: [0, 0.163],
    movil: {
      clavo: { en: [[0, 0.1215, -0.1545]] },
      manivela: { en: [[-0.0275, 0.076, -0.055]] },
      pala: { en: [[0.032, 0.098, -0.4075]], espejo: true },
    },
    puntos: { nuez: [[0, 0.1185, -0.152]], punta: [[0.178, 0.0185, 0.0666]] },
  },
  dron: {
    movil: { helice: { en: [[0, 0.02, 0.279]] }, ala: { en: [[0.1005, 0.034, -0.022]], espejo: true } },
    ojo: [0, 0.03, -0.235],
    boca: [0, -0.071, -0.212],
    luz: [[0, 0.142, 0.226], [0.1005, 0.034, -0.073], [-0.1005, 0.034, -0.073]],
  },
};
