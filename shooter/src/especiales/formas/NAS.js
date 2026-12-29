// Intihuatana y Cóndor de montaña (tools/modelos/especial_nas.py). Ejes del juego: +x derecha, +y arriba, -z al frente.
const rayo = (g) => [0, 0.078, -0.293 + Math.abs(g) * 0.00012, 0, 0, (g * Math.PI) / 180];                            // cada uno un pelo más atrás, para que cerrados no se pisen
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.078, -0.41],
    ojo: [0, 0.224],                                                                                                  // por arriba de la gnomon de cristal y, con aire, del rayo del medio
    movil: { espejo: { en: [0, 25, -25, 50, -50, 75, -75, 100, -100].map(rayo) } },                                   // gira en Z del juego (rz) sobre el eje de la lente; así está abierto: cerrado es juntar los rz hacia 0
    puntos: { lente: [[0, 0.078, -0.4]] },
  },
  dron: {
    movil: { ala: { en: [[0.075, 0.022, -0.045]], espejo: true } },                                                   // la derecha, origen en el hombro: aletea en rz
    ojo: [0, -0.055, -0.1],                                                                                           // la lente del pecho
    boca: [0, -0.058, -0.105],
    luz: [[0, -0.07, 0.07], [0, 0.0225, 0.19]],                                                                      // la panza y el farol de la vaina de la cola
  },
};
