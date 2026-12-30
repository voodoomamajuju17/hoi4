import { clamp, clamp01 } from '../battle/noise.js';

const LUZ = 0xff3a22;
const FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

export const ASC = {
  id: 'ASC', name: 'Comuna Socialista Automatizada', short: 'ASC', pais: 'la Comuna', gente: 'Los autómatas de la Comuna', lema: 'Autómatas precisos, si el Cómputo alcanza. Sin datacenter se saturan.',
  color: '#e04a43', hex: 0xc93a36, rgb: [224, 74, 67],
  hud: '#ff6a5f', claro: '#ff8d84', oscuro: '#a81d14', fondo: '#4e1a18', acento: '#ef5a50', boton: ['#c0362e', '#fff'],
  icono: '<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="#ff6a5f" d="M21 3 36 12v18L21 39 6 30V12z" opacity=".25"/><circle cx="21" cy="21" r="8.5" fill="none" stroke="#ff8278" stroke-width="2.6"/><circle cx="21" cy="21" r="3" fill="#ff8278"/><path stroke="#ff8278" stroke-width="2.6" stroke-linecap="round" d="M21 12.5V7M21 35v-5.5M29.5 21H35M7 21h5.5"/></svg>',
  insignia: { galon: 'barra', pieza: 'engranaje' },

  vivo: false,
  nombre: (i) => 'U-' + String(1040 + i * 37).slice(-4),
  soldado: { luz: LUZ, tono: [1, 1, 1], tejido: 0.35 }, luzArmas: 0xffffff,
  brillo: { soldado: 1, vehiculo: 1, armas: 3.2 },
  caja: ['white', 'glowR'], marca: 'red', helipuerto: 'glowR', base: 'contenedores', aire: { luz: 0xff5a48 },
  prefiere: 'datacenter',

  avion: 'misiles', helice: false, armonico: 2.01,
  vehiculos: { tanque: 'Tractor T-90 Comunal', explorador: 'Centinela', nave: 'Vector', avion: 'Saeta', mg: 'Ametralladora Doble Turno', aa: 'Antiaéreo Cuádruple', obus: 'Obús Plan Quinquenal' },
  piezas: {
    tanque: { casco: 'chassis', resorte: [55, 7, 1], gira: ['estacion', 0.9, 0.23], art: ['estacion', 'secundaria', ['pulso2'], ['estacion', 0.06, 0.74, 0.62]], mira: ['elevacion', 0.62, 0.62, -0.7], torre: 'torreta', canon: 'elevacion', culata: 'retroceso0', boca: ['pulso0'], coax: ['pulso1'], luz: LUZ, rueda: 'wheel2' },
    explorador: { casco: 'hull', resorte: [80, 7, 1.25], ruedas: [['wheel_L1', 1, 'arm_L1'], ['wheel_R1', 1, 'arm_R1'], ['wheel_L2', 0, 'arm_L2'], ['wheel_R2', 0, 'arm_R2'], ['wheel_L3', -0.8, 'arm_L3'], ['wheel_R3', -0.8, 'arm_R3']], alza: -0.428, mira: ['elevation', 0, 0.647, 0.075], torre: 'turret', canon: 'elevation', boca: [['recoil_L', 0, 0.762, -1.7], ['recoil_R', 0, 0.762, -1.7]], coax: [['recoil_L', 0, 0.762, -1.7], ['recoil_R', 0, 0.762, -1.7]], barre: 'scan', luz: LUZ, rueda: 'wheel_R1' },
    nave: { art: ['torre', 'canon', ['boca_canon'], ['torre', 0, -0.62, -0.2]], bocaPiloto: [['hull', 0, -0.3, -3.2]], mira: ['hull', 0, -0.25, -4.1], torre: 'torre', canon: 'canon', boca: ['boca_canon'], pods: ['muzzle_misil_0D', 'muzzle_misil_1I', 'muzzle_misil_2D', 'muzzle_misil_3I', 'muzzle_misil_4D', 'muzzle_misil_5I'], misiles: ['misil_0D', 'misil_1I', 'misil_2D', 'misil_3I', 'misil_4D', 'misil_5I'], ductos: ['ducto_PD', 'ducto_PI', 'ducto_RD', 'ducto_RI'], palas: ['pala_PD', 'pala_PI', 'pala_RD', 'pala_RI'], patas: [[0.95, -0.1, -1.9], [-0.95, -0.1, -1.9], [0.95, -0.1, 1.7], [-0.95, -0.1, 1.7]], luz: LUZ },
    avion: { mira: ['hull', 0, 0.35, -3.6], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], alto: 2.4, patas: [[0, -0.05, -2.8], [1.2, -0.05, 1.4], [-1.2, -0.05, 1.4]], punta: [3.6, 0, 2.2], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0.055, 0, -1.12], ['culata', -0.055, 0, -1.12]], mira: ['canon', 0, 0.27, 0.72], expulsa: [['canon', 0.13, -0.05, 0], ['canon', -0.13, -0.05, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.11, 0, 0.62], ['canon', -0.11, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.12, boca: [['culata', 0.48, 0.09, -1.88], ['culata', -0.48, 0.09, -1.88], ['culata', 0.48, -0.09, -1.88], ['culata', -0.48, -0.09, -1.88]], mira: ['torre', 0, 1.72, -0.12], expulsa: [['canon', 0.7, -0.1, 0.1], ['canon', -0.7, -0.1, 0.1]], asiento: [0, 0, 0.94], sentado: [0.99, 0.6, 0.4], manos: [['torre', 0.2, 1.15, 0.63], ['torre', -0.2, 1.15, 0.63]] },
    obus: { ...FIJA, retro: 0.6, boca: [['culata', 0, 0, -2.8]], mira: ['torre', -0.62, 1.95, 0.5], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.98, 0.12, 0.42], manos: [['torre', -0.56, 1.05, 0.2], ['torre', -0.62, 1.2, 0.05]] },
  },
  restos: {
    tanque: { y: -0.2, inclina: [-0.03, -0.06], giros: { torreta: [0.05, -1.9, 0.09], elevacion: [-0.16, 0, 0] }, cajas: [[0, 0, 3.3, 1.7, 5.8], [0, 0.2, 2, 2.5, 2.4]] },
    explorador: { y: -0.2, inclina: [0.05, 0.1], giros: { turret: [0, 1.2, 0], elevation: [-0.4, 0, 0] }, cajas: [[0, 0, 2.1, 1.6, 4.3]] },
    nave: { y: 0.55, inclina: [-0.13, 0.3], giros: { torre: [0, 0.6, 0] }, cajas: [[0, 0, 1.8, 1.4, 6]] },
  },

  armas: {
    rifle: 'Fusil Norma-7', rifle_pesado: 'Fusil Quinquenal', rifle_corto: 'Carabina Cupo', smg: 'Subfusil Turno', smg_escopeta: 'Escopeta Prensa', lmg: 'Ametralladora Cadena', lmg_ligera: 'Ametralladora Relevo', lmg_pesada: 'Ametralladora Laminadora',
    sniper: 'Rifle Teodolito', sniper_semi: 'Rifle Plomada', sniper_pesado: 'Rifle Punzón', launcher: 'Lanzacohetes Martillo', launcher_ligero: 'Lanzacohetes Cuña', launcher_guiado: 'Lanzamisiles Plomo Fino', pistol: 'Pistola Remache', pistol_pesada: 'Pistola Yunque', pistol_auto: 'Pistola Destajo',
  },
  rangos: ['Unidad auxiliar', 'Unidad', 'Unidad de choque', 'Unidad modelo', 'Nodo', 'Nodo de enlace', 'Delegado de turno', 'Delegado de sección', 'Capataz', 'Supervisor', 'Inspector', 'Planificador', 'Planificador mayor', 'Comisario', 'Comisario general', 'Héroe del Trabajo'],
  radio: {
    sigue: ['Seguimiento activo.', 'Unidad en formación.'], punto: ['Trayecto a {x}.', 'Objetivo: {x}.'], defiende: ['Defensa de {x}.', '{x}: posición asignada.'],
    aca: ['Posición fijada.', 'Cobertura en curso.'], ataca: ['Blanco asignado.', 'Prioridad: {x}.'], sube: ['Embarcando.'], baja: ['Descenso.'], libre: ['Criterio propio habilitado.'],
    abatido: ['Blanco eliminado.', 'Tarea cumplida.'], cae: ['Chasis dañado.', 'Unidad fuera de servicio.'], voy: ['Reparación en camino.', 'Mantenga la posición.'], arriba: ['Reparación completa.', 'Unidad operativa.'], gracias: ['Agradecimiento registrado.'], muerto: ['Se perdió a {x}.'], vuelve: ['Unidad repuesta.', 'Reincorporado al turno.'], nadie: ['Ruta bloqueada.'], artilleria: ['Tiro confirmado.'],
  },

  /** Cómputo: cada autómata usa capacidad; si hay más unidades de las que alimentan los datacenters, todas apuntan peor. */
  sistema: (war, t) => ({
    cap: war.size, use: 0, load: 0, penalty: 0, bonus: 0, marcas: [0.666],
    get error() { return this.penalty; }, get pulso() { return 0.9 * (1 - this.bonus); }, get dispersion() { return (1 + this.penalty * 0.5) * (1 - this.bonus); },
    paso() {
      const c = this, n = war.size; let use = 0;
      for (const s of war.soldiers) if (s.alive && s.team === t) use += s.vehicle && !s.asiento ? 2 : 1;
      const dc = war.flags.find((f) => f.kind === 'datacenter');
      c.cap = Math.round(n * (war.world.map.compBase ?? 0.8) + war.held[t] * n * 0.09 + (dc?.owner === t ? n * 0.4 : 0) + n * 0.3 * clamp01(1.4 - war.time / 75)); // reserva inicial
      if (war.cond?.comp) c.cap = Math.round(c.cap * war.cond.comp);
      c.use = use; c.load = use / c.cap;
      const was = c.penalty;
      c.penalty = clamp((c.load - 1) * 1.6, 0, 0.7);
      c.bonus = clamp((0.92 - c.load) * 0.7, 0, 0.13); // cómputo de sobra: puntería asistida
      const g = c.penalty > 0 ? 1.6 + Math.sin(war.time * 19) * 1.4 * (Math.sin(war.time * 7.3) > 0 ? 1 : 0.2) : 3.2;
      war.brilla(t, g, g, c.penalty > 0 ? 0.6 + Math.random() * 0.8 : 1.5);
      if (was <= 0.02 && c.penalty > 0.12 && war.time - (this._ovT ?? -99) > 45) {
        this._ovT = war.time;
        war.anuncia(t, 'Cómputo saturado', war.me.team === t ? 'Hay más unidades que capacidad: todos disparamos peor. Hace falta el datacenter.' : 'Los autómatas están fallando. Es el momento de avanzar.');
      }
    },
    barra() { return { texto: `Cómputo ${this.use} de ${this.cap}${this.penalty > 0.02 ? ', saturado' : ''}`, k: clamp01(this.load / 1.5), alerta: this.penalty > 0.02 }; },
    pista: (f, d) => (f.kind !== 'datacenter' ? null : d === t ? 'La Comuna recupera Cómputo' : 'Los autómatas pierden Cómputo'),
  }),
};
