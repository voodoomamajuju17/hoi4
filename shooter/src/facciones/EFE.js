import { clamp } from '../battle/noise.js';

const LUZ = 0x6bff3a;
const FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };
const NIVELES = [
  { at: 5, name: 'Fundiciones de Bioacero', text: 'blindaje +8 %' },
  { at: 10, name: 'Industria del Bioacero', text: 'blindaje +13 % y curación' },
  { at: 15, name: 'Armadura Viviente', text: 'blindaje +18 % y curación rápida' },
];
const BLINDAJE = [0, 0.08, 0.13, 0.18];
const APELLIDOS = ['Quiroga', 'Mansilla', 'Oyarzún', 'Barría', 'Vera', 'Cárcamo', 'Sosa', 'Paredes', 'Ibarra', 'Mamani', 'Ledesma', 'Funes', 'Cayún', 'Ojeda', 'Rivas', 'Aguilar', 'Lucero', 'Bórquez', 'Godoy', 'Muñoz', 'Arce'];

export const EFE = {
  id: 'EFE', name: 'Imperio Ecofascista', short: 'EFE', pais: 'el Imperio', gente: 'La tropa del Imperio', lema: 'Junta Bioacero: con 5, 10 y 15 la tropa se vuelve cada vez más dura.',
  color: '#5f9a3c', hex: 0x4f8a34, rgb: [95, 154, 60],
  // hud: marcas y tablas; claro / oscuro: letra sobre fondo negro y sobre blanco; fondo: el de sus tarjetas; acento: botones
  hud: '#8fd05c', claro: '#a4dc72', oscuro: '#2f6a12', fondo: '#24401c', acento: '#7fb84f', boton: ['#7fb84f', '#10180d'],
  icono: '<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="#8fd05c" d="M21 3 36 12v18L21 39 6 30V12z" opacity=".25"/><path fill="none" stroke="#a4dc72" stroke-width="2.6" stroke-linecap="round" d="M21 35V15M21 24l-7-6M21 28l8-7M21 17l-4-5M21 18l5-6M14 35h14"/></svg>',
  insignia: { galon: 'v', pieza: 'hoja' },

  vivo: true, voz: 0,
  nombre: (i) => 'Gdia. ' + APELLIDOS[i % APELLIDOS.length],
  // el verde se pierde contra la estepa a la sombra: se levanta un poco
  soldado: { luz: 0xffc24a, tono: [1.62, 1.42, 1.42], tejido: 1 }, luzArmas: 0xffb648,
  brillo: { soldado: 1, vehiculo: 1, armas: 1.4 },
  caja: ['green', 'glowG'], marca: 'green', helipuerto: 'glowG', base: 'cabanas', aire: { luz: 0x9dff6a },
  prefiere: 'vivero',

  avion: 'bombas', helice: true, armonico: 0.502, panza: true,
  vehiculos: { tanque: 'Yaguareté', explorador: 'Ñandú', nave: 'Cóndor', avion: 'Carancho', mg: 'Ametralladora Quebracho', aa: 'Antiaéreo Tero', obus: 'Obús Volcán' },
  piezas: {
    tanque: { casco: 'hull', resorte: [55, 7, 1], gira: ['arma', 0.7, 0.31], art: ['arma', 'arma', ['muzzle_arma'], ['arma', 0, 0.62, 0.62]], mira: ['canon', 0.62, 0.42, -0.9], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.32, 0.12, -1.6]], luz: LUZ, rueda: 'rueda_D0' },
    explorador: { casco: 'hull', resorte: [95, 8, 1.3], ruedas: [['eje_D0', 1], ['eje_I0', 1], ['eje_D1', 0.25], ['eje_I1', 0.25], ['eje_D2', 0], ['eje_I2', 0]], mastil: ['tramo1', 'tramo2', 'cabeza'], mira: ['arma', 0, 0.5, 0.25], torre: 'arma', canon: 'arma', boca: ['muzzle_arma'], coax: ['muzzle_arma'], luz: LUZ, rueda: 'eje_D0' },
    nave: { mira: ['hull', 0, 0.62, -2.6], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], motores: ['motor_D', 'motor_I'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], ventila: 'aspa', tapas: ['tapa_D', 'tapa_I'], patas: [[0, 0.02, -2.2], [0.75, 0.1, 1.2], [-0.75, 0.1, 1.2]], luz: LUZ },
    avion: { mira: ['hull', 0, 0.62, -2.5], boca: ['boca_D', 'boca_I'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], helices: ['helice_P', 'helice_R'], rotores: ['rotor_D', 'rotor_I'], alto: 1.05, patas: [[0, -0.2, -1.8], [1.3, -0.2, 0.6], [-1.3, -0.2, 0.6]], punta: [5.2, 1.4, -0.2], luz: LUZ },
    // boca, manos y mira van respecto del muñón; asiento, en el plano de la torre [x, alto, atrás]; sentado: alto de la cadera y pies
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.16]], mira: ['canon', 0, 0.78, 0.7], expulsa: [['canon', 0.1, 0, 0]], asiento: [0, 0, 0.98], manos: [['canon', 0.1, 0, 0.6], ['canon', -0.1, 0, 0.6]] },
    aa: { ...FIJA, retro: 0.16, boca: [['culata', 0.19, 0, -2.24], ['culata', -0.19, 0, -2.24]], mira: ['canon', 0, 0.68, 0.45], expulsa: [['canon', 0.32, 0, 0.1], ['canon', -0.32, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.72, boca: [['culata', 0, 0, -2.95]], mira: ['torre', -0.84, 1.95, -0.1], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.62, 0.1, 0.66], manos: [['torre', -0.36, 1.06, 0.2], ['torre', -0.5, 1.2, 0.22]] },
  },
  // unidades quemadas que decoran el mapa. giros: huesos torcidos; cajas: colisión [x, z, ancho, alto, largo] con el frente en −z
  restos: {
    tanque: { y: -0.16, inclina: [0.03, 0.05], giros: { torre: [0, 0.9, 0], canon: [-0.12, 0, 0] }, cajas: [[0, 0, 3.4, 1.7, 6.2], [0, 0.2, 2, 2.5, 2.4]] },
    explorador: { y: -0.18, inclina: [0.02, -0.09], giros: { arma: [-0.3, 2.2, 0] }, cajas: [[0, 0, 2.2, 1.7, 4.7]] },
    nave: { y: 0.55, inclina: [-0.13, 0.3], giros: { motor_D: [0.9, 0, 0], motor_I: [0.3, 0, 0] }, cajas: [[0, 0, 1.8, 1.4, 6.6]] },
  },

  armas: {
    rifle: 'Fusil Lenga-31', rifle_pesado: 'Fusil Quebracho', rifle_corto: 'Carabina Calafate', smg: 'Subfusil Coihue', smg_escopeta: 'Escopeta Caldén', lmg: 'Ametralladora Alerce', lmg_ligera: 'Ametralladora Ciprés', lmg_pesada: 'Ametralladora Ombú',
    sniper: 'Carabina Cóndor', sniper_semi: 'Fusil Chimango', sniper_pesado: 'Rifle Ñandubay', launcher: 'Lanzacohetes Puma', launcher_ligero: 'Lanzacohetes Zorrino', launcher_guiado: 'Lanzamisiles Aguilucho', pistol: 'Pistola Ñire', pistol_pesada: 'Pistola Espinillo', pistol_auto: 'Pistola Colihue',
  },
  rangos: ['Recluta', 'Guardia', 'Guardia primero', 'Cabo', 'Cabo primero', 'Sargento', 'Sargento primero', 'Sargento ayudante', 'Suboficial mayor', 'Subteniente', 'Teniente', 'Capitán', 'Mayor', 'Teniente coronel', 'Coronel', 'Laurel de Bioacero'],
  /** Lo que contestan por radio. {x} es el nombre del lugar o del blanco. */
  radio: {
    sigue: ['Vamos con vos.', 'Detrás tuyo.', 'Te seguimos.'], punto: ['Vamos a {x}.', 'Tomamos {x}.', 'En marcha a {x}.'], defiende: ['Aguantamos {x}.', '{x} no se entrega.'],
    aca: ['Cubrimos acá.', 'Nos quedamos.', 'Posición tomada.'], ataca: ['Lo tengo.', 'A ese.', 'Fuego sobre {x}.'], sube: ['Subimos.', 'A bordo.'], baja: ['Bajamos.'], libre: ['Nos arreglamos.', 'Vamos por la nuestra.'],
    abatido: ['Cayó.', 'Uno menos.', 'Blanco abatido.'], cae: ['¡Me dieron!', '¡Estoy en el suelo!'], voy: ['¡Aguantá, voy!', '¡Ya llego, no te duermas!'], arriba: ['Arriba, que falta.', 'Listo, seguí.'], gracias: ['Te debo una.', 'Gracias.'], muerto: ['Perdimos a {x}.'], vuelve: ['Me reincorporo.', 'Ya estoy con ustedes.'], nadie: ['No llego, hay demasiado fuego.'], artilleria: ['Fuego en camino.'],
  },

  /** Bioacero: sube con el tiempo, más rápido con un vivero, y endurece a toda la tropa. */
  sistema: (war, t) => ({
    value: war.cond?.bio ?? (war.ejer ? 4 : 0), tier: 0, rate: 0, marcas: [0.25, 0.5, 0.75],
    get cura() { return this.tier; },
    dano() { return 1 - BLINDAJE[this.tier]; }, danoVeh() { return 1 - this.tier * 0.06; },
    paso(dt) {
      const viv = war.flags.find((f) => f.kind === 'vivero');
      let r = viv ? (viv.owner === t ? 0.03 * (war.world.map.bioRate ?? 1) : -0.006) : 0.01;
      r += 0.006 + war.held[t] * 0.008; this.rate = r; this.value = clamp(this.value + r * dt, 0, 20);
      const n = this.value >= 15 ? 3 : this.value >= 10 ? 2 : this.value >= 5 ? 1 : 0; if (n === this.tier) return;
      const sube = n > this.tier; this.tier = n;
      war.brilla(t, [1.4, 3, 5.5, 9][n], [1.6, 3, 5, 8][n], [0.7, 1.4, 2.4, 3.6][n]);
      if (sube) { const I = NIVELES[n - 1]; war.anuncia(t, I.name, `${war.me.team === t ? 'Nuestra' : 'Su'} tropa: ${I.text}`); }
    },
    barra() { return { texto: `Bioacero ${this.value.toFixed(1).replace('.', ',')}${this.tier ? ` (nivel ${this.tier})` : ''}`, k: this.value / 20 }; },
    pista: (f, d) => (f.kind !== 'vivero' ? null : d === t ? 'El Bioacero crece más rápido' : 'El Imperio se queda sin Bioacero'),
  }),
};
