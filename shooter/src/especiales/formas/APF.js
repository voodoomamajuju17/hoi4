// Nyati y Ndege (tools/modelos/especial_apf.py). Ejes del juego: +x derecha, +y arriba, -z al frente.
const misil = (s) => [s * 0.0684, 0.1473, -0.455, 0.2963, s * 0.1202, 0];                                            // en el eje de la punta del cuerno, que es un caño derecho: para arriba y un poco para adentro
export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.159, -0.5],
    ojo: [0, 0.203],                                                                                                  // por arriba de la caja de puntería y entre las dos bocas
    movil: { misil: { en: [misil(1), misil(-1)] } },                                                                 // origen en el centro, sale para -z de su propio espacio
    puntos: { bocas: [[0.0635, 0.1592, -0.494], [-0.0635, 0.1592, -0.494]] },
  },
  dron: {
    movil: { helice: { en: [[0, 0.004, 0.172]] }, ojo: { en: [[0, -0.068, -0.142]] } },                              // la hélice empuja desde atrás: gira en Z del juego (Y de Python). El ojo es una bola entre los dos pernos de la horquilla: gira en X
    ojo: [0, -0.068, -0.168],
    boca: [0, -0.066, -0.17],
    luz: [[0, -0.066, -0.035], [0.394, 0.092, -0.04], [-0.394, 0.092, -0.04]],                                       // panza y las dos puntas del ala
  },
};
