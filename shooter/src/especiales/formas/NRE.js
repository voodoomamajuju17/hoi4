// NRE: la Fulminata y el Umbo. Ejes del juego: +X derecha, +Y arriba, -Z al frente (en Python: x, z, -y).
export default {
  arma: {
    plantilla: 'fusil',
    boca: [0, 0.075, -0.742],
    ojo: [0, 0.15],                                   // entre las alas del águila, por encima de su cabeza; el guion está en el capitel
    puntos: {
      bobinas: [[0, 0.075, -0.441], [0, 0.075, -0.4905], [0, 0.075, -0.54]],   // de atrás adelante, en el orden en que se encienden; radio 0.047
      dientes: [[-0.0125, 0.075, -0.742], [0.0125, 0.075, -0.742]],            // entre las dos puntas (los electrodos de adentro, en z -0.7235)
    },
  },
  dron: {
    movil: {
      helice: { en: [[-0.15, 0.024, 0.145], [0.15, 0.024, 0.145]] },         // gira sobre Y del juego (Z de Python); mejor cada una para su lado
      ojo: { en: [[0, 0, -0.088]] },                  // la bola del umbo: gira en X y en Y, hasta unos 25 grados
    },
    ojo: [0, 0, -0.14],
    boca: [0, -0.142, -0.14],                         // el cañito bajo el umbo
    luz: [[-0.267, 0.425, 0.03], [0.267, 0.425, 0.03]],
  },
};
