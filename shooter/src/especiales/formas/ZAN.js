// Electroimán de Desguace y El Ventilador. Ejes del juego: +X derecha, +Y arriba, −Z al frente.
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.066, -0.625],                                            // el centro de la cara del plato
    ojo: [0, 0.205],
    movil: {
      plato: { en: [[0, 0.066, -0.553]] },                               // el origen es la rótula: se bambolea en X y en Z del juego
      chatarra: { en: [[0, 0.066, -0.735]] },                            // el bloque pegado al plato; crece con lo que junta
    },
    puntos: { bobina: [[0, 0.079, -0.371]], lampara: [[-0.0345, 0.121, -0.13]], amperimetro: [[0, 0.117, -0.05]] },
  },
  dron: {
    movil: {
      helice: { en: [[0, 0.115, 0]] },                                   // gira en Y del juego (Z de Python)
      ojo: { en: [[0, -0.112, -0.034]] },                                // cabecea en X
    },
    ojo: [0, -0.112, -0.068],
    boca: [0, -0.112, -0.07],
    luz: [[0.032, -0.055, 0.115], [-0.032, -0.055, 0.115]],
  },
};
