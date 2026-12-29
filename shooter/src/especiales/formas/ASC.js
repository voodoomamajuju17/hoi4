/** Lanzaenjambre Asamblea y Relé. Ejes del juego: +X derecha, +Y arriba, −Z al frente. */
const X = [-0.06225, -0.02075, 0.02075, 0.06225], Y = [0.1225, 0.0815];          // las ocho celdas: fila de arriba primero, de izquierda a derecha

export default {
  arma: {
    plantilla: 'lanzador',
    boca: [0, 0.102, -0.57],
    ojo: [0, 0.206],
    movil: { tapa: { en: Y.flatMap((y) => X.map((x) => [x, y + 0.0196, -0.5575])) },       // bisagra en el borde de arriba: gira en X, positivo abre para arriba
      cohete: { en: Y.flatMap((y) => X.map((x) => [x, y, -0.497])) } },       // la punta roja que asoma en cada celda; mismo orden que las tapas
    puntos: { celdas: Y.flatMap((y) => X.map((x) => [x, y, -0.56])), tablero: [[-0.011, 0.174, -0.023]] },
  },
  dron: {
    movil: { helice: { en: [[0.1065, 0.001, -0.0885], [-0.1065, 0.001, -0.0885], [0.1065, 0.001, 0.0965], [-0.1065, 0.001, 0.0965]] } },
    ojo: [0, 0.004, -0.1],
    boca: [0, -0.02, -0.095],
    luz: [[0, 0.004, 0.108], [0.1065, -0.016, 0.0965], [-0.1065, -0.016, 0.0965]],
  },
};
