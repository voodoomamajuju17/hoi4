// Nyati y Ndege (tools/modelos/especial_apf.py). Ejes del juego: +x derecha, +y arriba, -z al frente.
const misil = (s) => [s * 0.0704, 0.1277, -0.455, 0.3106, s * 0.1699, 0];                                            // apuntado como la boca del cuerno: para arriba y un poco para adentro
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.14, -0.5],
    ojo: [0, 0.19],                                                                                                   // rasante a la caja de puntería
    movil: { misil: { en: [misil(1), misil(-1)] } },                                                                 // origen en el centro, sale para -z de su propio espacio
    puntos: { bocas: [[0.0632, 0.1404, -0.494], [-0.0632, 0.1404, -0.494]] },
  },
  dron: {
    movil: { helice: { en: [[0, 0.004, 0.172]] }, ojo: { en: [[0, -0.068, -0.142]] } },                              // la hélice empuja desde atrás: gira en Z del juego (Y de Python). El ojo es una bola: gira para donde mire
    ojo: [0, -0.068, -0.168],
    boca: [0, -0.066, -0.17],
    luz: [[0, -0.066, -0.035], [0.394, 0.092, -0.04], [-0.394, 0.092, -0.04]],                                       // panza y las dos puntas del ala
  },
};
