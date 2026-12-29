// Cañón del Desolador e Igrushka. Ejes del juego: +X derecha, +Y arriba, −Z al frente.
const X = 0.186, D = 0.178, Y = 0.026;       // los cuatro motores del Igrushka

export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.1, -0.725],                                                // la boca del cono de cerámica
    ojo: [0, 0.225],
    movil: {
      aguja: { en: [[0, 0.1835, -0.006, -0.6981, 0, 0]] },                 // gira en Z del juego (la Y de Python): 0 = para arriba, +2.09 = sin dosis, de -0.84 a -2.09 la zona roja
    },
    // la mochila va en la espalda: origen en el contacto, crece hacia atrás. `mangueras` es la punta del cable en el arma y `mochila` la del cajón (en su propio espacio)
    puntos: { geiger: [[0, 0.1835, -0.006]], cono: [[0, 0.1, -0.62]], mangueras: [[0.103, -0.048, 0.262]], mochila: [[0.19, -0.115, 0.03]] },
  },
  dron: {
    movil: {
      helice: { en: [[X, Y, -D], [-X, Y, -D], [X, Y, D], [-X, Y, D]] },     // gira en Y del juego (Z de Python)
      ojo: { en: [[0, -0.036, -0.088]] },                                  // cabecea en X
      granada: { en: [[0, -0.112, 0.004]] },                               // origen en su centro; se suelta entera
    },
    ojo: [0, -0.036, -0.106],
    boca: [0, -0.17, 0],                                                   // de donde cae la granada
    luz: [[0, 0.004, 0.113]],
  },
};
