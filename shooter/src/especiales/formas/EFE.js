// EFE: lanzallamas Ceibo y Torito. Ejes del juego: +X derecha, +Y arriba, -Z al frente (en Python: x, z, -y).
export default {
  arma: {
    plantilla: 'fusil',
    boca: [0, 0.083, -0.72],
    ojo: [0, 0.15],                                   // por encima de la glándula; la pavesa queda justo debajo del punto y los cuernitos del guion la encuadran
    puntos: {
      pavesa: [[0, 0.135, -0.7165]],                  // la gota siempre encendida: asoma por el hueco de los labios de arriba (la llama llega a 0.143)
      // la manguera de tendón está terminada en las dos puntas con su acople. Si se la quiere dibujar entera, va de una boca a la otra:
      manguera: [[0, -0.0375, 0.259]],                // la del arma, bajo la cantonera: mira hacia atrás (+Z)
      vaina: [[0.109, -0.112, 0.037]],                // la de la mochila, en el espacio de `arma.mochila` (origen en el contacto con la espalda, crece hacia +Z): mira hacia arriba
    },
  },
  dron: {
    movil: {
      // las dos giran sobre su eje largo de cuerpo (Y de Python = Z del juego, rz); están modeladas acostadas hacia +X y rz las levanta en V
      ala: { en: [[0.052, 0.06, -0.028, 0, 0, 0.98]], espejo: true },
      velo: { en: [[0.056, 0.053, -0.012, 0, 0, 0]], espejo: true },      // el juego lo sacude 0.75 para cada lado: con este reposo pasa por debajo de la tapa y por encima del vientre
      ojo: { en: [[0, -0.056, -0.148]] },             // bolita: gira en X y en Y
    },
    ojo: [0, -0.056, -0.17],
    boca: [0, -0.022, -0.235],                        // entre las mandíbulas
    luz: [[0, 0.002, 0.188]],                         // la punta de la cola
  },
};
