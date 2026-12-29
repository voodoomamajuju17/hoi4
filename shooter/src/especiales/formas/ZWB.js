// Dona Fátima y Carapanã. Ejes del juego: +X derecha, +Y arriba, −Z al frente.
export default {
  arma: {
    plantilla: 'fusil',
    boca: [0, 0.075, -1.0],                                              // la punta de la espada
    ojo: [0, 0.2],
    hip: [0.3, -0.26, -0.42], hipRot: [0.2, 0.65, -0.35],                 // pose sugerida: cruzada delante del pecho, con la espada entera a la vista
    movil: {
      cadena: { en: [[0, 0.075, -0.4]] },                                // origen en el piñón: tiembla unos milímetros en Z del juego (a lo largo)
    },
    puntos: { punta: [[0, 0.075, -1.012]], base: [[0, 0.075, -0.49]], escape: [[0.0745, 0.143, 0.073]] },
  },
  dron: {
    movil: {
      helice: { en: [[0.192, 0.028, -0.15], [-0.192, 0.028, -0.15], [0.192, 0.028, 0.165], [-0.192, 0.028, 0.165]] },      // gira en Y del juego (Z de Python)
      ojo: { en: [[0, -0.002, -0.13]] },                                // cabecea en X
    },
    ojo: [0, -0.002, -0.16],
    boca: [0, -0.02, -0.16],
    luz: [[-0.02, 0.006, 0.144]],
  },
};
