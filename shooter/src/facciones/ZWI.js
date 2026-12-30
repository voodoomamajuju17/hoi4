import { derivar, pueblo, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

/** Principados del Raj: turbantes, corazas de láminas y un tanque con orejas. Son tantos que nunca terminan de llegar. */
export const ZWI = derivar(EFE, pueblo({
  id: 'ZWI', name: 'Principados del Raj', short: 'ZWI', pais: 'el Raj', gente: 'Los regimientos del Raj', lema: 'La Leva Incontable: los que caen vuelven enseguida, y cada tanto llega otra aldea entera.',
  color: '#e8a13a', hud: '#ffc566', claro: '#ffd68f', oscuro: '#8a4f08', fondo: '#432c12', acento: '#f0ad48', boton: ['#f0ad48', '#1a0f02'], luz: 0xffc04a,
  dibujo: '<circle cx="21" cy="21" r="12"/><circle cx="21" cy="21" r="3"/><path d="M21 9v9M21 24v9M9 21h9M24 21h9M12.500 12.500l6.400 6.400M23.100 23.100l6.400 6.400M29.500 12.500l-6.400 6.400M18.900 23.100l-6.400 6.400"/>', insignia: { galon: 'v', pieza: 'sol' }, voz: 8,
  trato: 'Jawan ', nombres: ['Rathore', 'Gurung', 'Qureshi', 'Nair', 'Chauhan', 'Deshmukh', 'Bose', 'Singh', 'Iyer', 'Rana', 'Patil', 'Thapa', 'Khan', 'Reddy', 'Banerjee', 'Shekhawat', 'Das', 'Gill', 'Joshi', 'Menon', 'Rao'],
  vehiculos: ['Hathi', 'Mototaxi artillado', 'Garuda', 'Vayu', 'Ametralladora del Templo', 'Antiaéreo Minarete', 'Obús Rajgarh'],
  armas: ['Jaipur', 'Rajput', 'Kukri', 'Bombay', 'Tigrera', 'Ganges', 'Monzón', 'Elefante', 'Udaipur', 'Malabar', 'Himalaya', 'Trishul', 'Naga', 'Garuda', 'Cobra', 'Maharajá', 'Mangosta'],
  rangos: ['Recluta de aldea', 'Sepoy', 'Jawan', 'Naik', 'Naik primero', 'Havildar', 'Havildar mayor', 'Jemadar', 'Naib Subedar', 'Subedar', 'Subedar mayor', 'Risaldar', 'Senapati', 'Mahasenapati', 'Señor del Durbar', 'Mil Reyes'],
  radio: {
    sigue: ['Con vos, sahib.', 'Todo el regimiento detrás tuyo.', 'Te seguimos.'], punto: ['Vamos a {x}, y somos muchos.', 'El regimiento marcha a {x}.'], defiende: ['{x} es un templo. No se pisa.', 'Aguantamos {x}.'],
    aca: ['Colina tomada. No se devuelve.', 'Nos quedamos acá.', 'Guardia firme.'], ataca: ['Kukri afuera. A ese.', 'Lo tengo.', 'Todos sobre {x}.'], sube: ['Hacé lugar, somos cinco.', 'Arriba.'], baja: ['Bajamos.', 'Hasta acá el viaje.'], libre: ['Cada sobrino con su tío.', 'Nos arreglamos.'],
    abatido: ['Cayó.', 'Uno menos para el monzón.', 'Que el río se lo lleve.'], cae: ['¡Me dieron!', '¡Hermanos, caí!'], voy: ['¡Aguantá, voy!', '¡Ya llego!'], arriba: ['Arriba, que falta gente.', 'Listo, seguí.'], gracias: ['Te debo un té.', 'Gracias, hermano.'], muerto: ['Cayó {x}. Mandan a su primo.'], vuelve: ['Volví. Traje a dos primos.', 'Presente, regimiento.'], nadie: ['No llego, tiran de todos lados.'], artilleria: ['Habla Rajgarh. Cuerpo a tierra.'],
  },
  soldado: { luz: 0xffc860, tono: [1.16, 1.12, 1.08], tejido: 1 }, aire: { luz: 0xffd27a }, avion: 'misiles', armonico: 0.8,
  piezas: {
    tanque: { casco: 'hull', resorte: [52, 7, 1.1], gira: ['chico', 0.6, 0.33], art: ['chico', 'chico', ['muzzle_chico'], ['chico', 0, 0.55, 0.7]], mira: ['canon', 0.55, 0.5, -0.4], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.3, 0.1, -1.2]], rueda: 'rueda_D0' },
    explorador: { casco: 'tuk_C', resorte: [70, 7, 1.7], ruedas: [['del_C', 1], ['tra_C', 0]], mira: ['arma_C', 0, 0.62, 0.55], torre: 'arma_C', canon: 'arma_C', boca: ['muzzle_C'], coax: ['muzzle_C'], rueda: 'tra_C' },
    nave: { mira: ['hull', 0, 0.8, -2.6], boca: ['boca'], pods: ['muzzle_misil_A', 'muzzle_misil_B', 'muzzle_misil_C', 'muzzle_misil_D'], misiles: ['misil_A', 'misil_B', 'misil_C', 'misil_D'], aspas: ['helice_D', 'helice_I'], turbinas: [[1.51, 1.26, 0.4, 0.22], [-1.51, 1.26, 0.4, 0.22]], patas: [[0, -0.5, -2], [0.9, -0.5, 1.2], [-0.9, -0.5, 1.2]], vientre: 0.1 },
    avion: { mira: ['hull', 0, 1.0, -2.6], boca: ['boca'], pods: ['muzzle_misil_A', 'muzzle_misil_B', 'muzzle_misil_C', 'muzzle_misil_D'], misiles: ['misil_A', 'misil_B', 'misil_C', 'misil_D'], alto: 1.1, patas: [[0, -0.4, -2.8], [1.3, -0.4, 1.6], [-1.3, -0.4, 1.6]], punta: [3.65, 0, 2.6] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.05], giros: { torre: [0.02, 1, 0.04], canon: [-0.12, 0, 0] }, cajas: [[0, 0, 3, 1.6, 6.3], [0, 0, 1.9, 2.7, 2.6]] },
    explorador: { y: -0.14, inclina: [0.04, 0.12], giros: { arma_C: [-0.3, 1.6, 0], del_C: [0, 0.5, 0] }, cajas: [[0, 0, 2, 2.3, 4]] },
    nave: { y: 0.6, inclina: [-0.06, 0.2], giros: { helice_D: [0, 0, 0.7] }, cajas: [[0, 0, 1.9, 1.8, 7.4]] },
  },
  /** La Leva Incontable: se llena sola, más rápido con más puntos en la mano, y trae gente. */
  sistema: (war, t) => ({
    value: 0, llego: 0, error: 0.05, demora: () => (war.sab ? 1 : 0.62),
    paso(dt) { if (war.sab || war.over) return; this.value += (0.95 + 0.3 * (war.held[t] ?? 0)) * dt; if (this.value < 100) return; this.value = 0; const n = Math.max(2, Math.round(war.size * 0.4)); this.llego += n; refuerza(war, t, n); war.anuncia(t, 'Otra aldea entera', war.me.team === t ? `Llegaron ${n} refuerzos` : `Al Raj le llegaron ${n} refuerzos`); },
    barra() { return { texto: `Leva ${Math.floor(this.value)} %`, k: this.value / 100, alerta: this.value > 88 }; },
  }),
}, { tela: 0xd9801f }));
