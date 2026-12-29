// ZJP: la Katana de Vibración y el Orizuru. Ejes del juego: +X derecha, +Y arriba, -Z al frente (en Python: x, z, -y).
export default {
  arma: {
    plantilla: 'espada',
    boca: [0, 0.852, 0.07],                           // la punta de la hoja
    ojo: [0, 0.15],
    hip: [0.2, -0.28, -0.46], hipRot: [-0.931, 1.012, 0.289],   // la guardia de armas/ZJP.js (YO.reposo), que es la que manda en el juego: girada sobre la hoja, para que se vean el temple y el filo y no sólo el lomo
    movil: { filo: { en: [[0, 0, 0]] } },             // la línea del filo, aparte: brilla y tiembla de costado (en X)
    puntos: {
      base: [[0, 0.1, -0.016]],                       // donde empieza el filo, pegado al habaki
      punta: [[0, 0.852, 0.07]],
      motor: [[0, -0.224, 0]],                        // el pomo con aletas: de acá sale el zumbido
      oscilador: [[0, 0.1, 0.0315]],                  // el cilindrito del lomo, con su lucecita arriba
    },
  },
  dron: {
    movil: {
      // la derecha, con el origen en la bisagra: aletea sobre su eje largo de cuerpo (Y de Python = Z del juego, rz); rz positivo la levanta
      ala: { en: [[0.062, 0.024, 0, 0, 0, 0.16]], espejo: true },
    },
    ojo: [0, 0.2, -0.3],
    boca: [0, 0.158, -0.39],                          // la punta del pico, que es el soplete
    luz: [[0, 0.184, 0.372], [0, -0.08, 0]],          // la punta de la cola y el farol de la panza
  },
};
