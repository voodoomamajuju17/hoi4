/** Ariete Pojia y Tongxin. Ejes del juego: +X derecha, +Y arriba, −Z al frente. */
const X = 0.212, Y = 0, D = 0.128;          // las cuatro jaulas del Tongxin

export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.108, -0.6],
    ojo: [0, 0.302],          // por encima de la hoja levantada (llega a 0.294): al tirar no tapa la cruz
    hip: [0.155, -0.225, -0.3],
    movil: {
      compuerta: { en: [[0, 0.108, -0.5675]] },          // sube en Y del juego: con 0.13 la boca queda libre; origen en el centro de la hoja
      aguja: { en: [[-0.05, 0.205, -0.16]] },            // gira en Z del juego (la Y de Python): 0 = para arriba, +2.2 = sin presión, de -0.35 a -1.35 el verde, hasta -2.2 el rojo
    },
    // la mochila va en la espalda: origen en el contacto, crece hacia atrás. `mangueras` son las dos puntas del arma y `mochila` las del tanque (en su propio espacio)
    puntos: { manometro: [[-0.05, 0.205, -0.16]], mangueras: [[-0.054, 0.0435, 0.264], [-0.057, 0.0705, 0.264]], mochila: [[0.168, -0.196, 0.012], [0.168, -0.184, 0.042]] },
  },
  dron: {
    movil: { helice: { en: [[X, Y, -D], [-X, Y, -D], [X, Y, D], [-X, Y, D]] }, ojo: { en: [[0, -0.012, -0.184]] } },          // el ojo cabecea en X y gira en Y
    ojo: [0, -0.012, -0.22],
    boca: [0, -0.05, -0.2],
    luz: [[0, 0.02, 0.153], [0.313, 0.001, 0.128], [-0.313, 0.001, 0.128]],
  },
};
