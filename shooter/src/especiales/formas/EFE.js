// EFE: lanzallamas Ceibo y Torito. Ejes del juego: +X derecha, +Y arriba, -Z al frente (en Python: x, z, -y).
export default {
  arma: {
    plantilla: 'fusil',
    boca: [0, 0.083, -0.72],
    ojo: [0, 0.15],                                   // por encima de la glándula y del zarcillo; los cuernitos del guion encuadran
    // la mochila va en la espalda: origen en el contacto, crece hacia atrás. La manguera de tendón sale del arma en [0.034, -0.036, 0.262]
    // y de la vaina en [0.142, -0.128, 0.022] (en su propio espacio), por si se quiere unirlas.
    puntos: { pavesa: [[0, 0.1085, -0.7315]] },       // la gota encendida delante de la boca
  },
  dron: {
    movil: {
      // las dos giran sobre su eje largo de cuerpo (Y de Python = Z del juego, rz); están modeladas acostadas hacia +X y rz las levanta en V
      ala: { en: [[0.052, 0.06, -0.028, 0, 0, 0.9]], espejo: true },
      velo: { en: [[0.05, 0.05, -0.012, 0, 0, 0.14]], espejo: true },
      ojo: { en: [[0, -0.056, -0.148]] },             // bolita: gira en X y en Y
    },
    ojo: [0, -0.056, -0.17],
    boca: [0, -0.022, -0.235],                        // entre las mandíbulas
    luz: [[0, 0.002, 0.188]],                         // la punta de la cola
  },
};
