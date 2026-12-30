import { derivar, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

const LUZ = 0x7fdcff, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Unión Libre Corporativa: contratistas con cerámica blanca, vehículos de directorio y armas de riel. */
export const FCU = derivar(EFE, {
  id: 'FCU', name: 'Unión Libre Corporativa', short: 'FCU', pais: 'la Unión', gente: 'Los contratistas de la Unión', lema: 'Cada punto tomado paga dividendos. Cuando la caja se llena, llegan refuerzos contratados.',
  color: '#4d69cf', hud: '#8ea6ff', claro: '#a9bbff', oscuro: '#25409c', fondo: '#1c2750', acento: '#6f8bf0', boton: ['#4d69cf', '#fff'], luz: LUZ,
  dibujo: '<path d="M12 30V20M18 30v-6M24 30V17M30 30V12M11 15l7 2 6-6 6-1"/>', insignia: { galon: 'barra', pieza: 'engranaje' },
  base: 'contenedores', caja: ['dark', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 5, aire: { luz: 0x9fdcff }, prefiere: null,
  trato: 'Ctta. ', nombres: ['Rourke', 'Halvorsen', 'Price', 'Osei', 'Navarro', 'Whitaker', 'Boone', 'Delgado', 'Mercer', 'Quill', 'Hayes', 'Stroud', 'Kessler', 'Ortega', 'Doyle', 'Vance', 'Tully', 'Marsh', 'Coyle', 'Pruitt', 'Lang'],
  vehiculos: ['Dividendo', 'Cobrador', 'Bono', 'Mercado Negro', 'Ametralladora Cláusula', 'Antiaéreo Póliza', 'Obús Embargo'],
  armas: ['Meridian M4', 'Acreedor', 'Pasante', 'Viático', 'Desalojo', 'Contrato', 'Anticipo', 'Monopolio', 'Auditor', 'Balance', 'Obsidiana', 'Quiebra', 'Multa', 'Blue Chip', 'Propina', 'Soborno', 'Comisión'],
  rangos: ['A prueba', 'Contratista', 'Contratista fijo', 'Agente', 'Agente principal', 'Supervisor', 'Supervisor de zona', 'Coordinador', 'Gerente de turno', 'Gerente', 'Gerente regional', 'Director', 'Director general', 'Vicepresidente', 'Presidente', 'Accionista mayoritario'],
  radio: {
    sigue: ['Te sigo. Va a la factura.', 'Con vos, jefe.', 'Detrás tuyo, por contrato.'], punto: ['Vamos a {x}.', 'Adquirimos {x}.', 'Se abre la licitación por {x}.'], defiende: ['{x} es un activo. Se cuida.', 'Aguantamos {x}.'],
    aca: ['Nos instalamos acá.', 'Sucursal abierta.', 'Posición tomada.'], ataca: ['Blanco presupuestado.', 'Fuego sobre {x}.', 'Ese paga extra.'], sube: ['Subimos. Corre el reloj.', 'A bordo.'], baja: ['Bajamos.'], libre: ['Trabajo por mi cuenta.', 'Fuera de horario, entonces.'],
    abatido: ['Cuenta cerrada.', 'Uno menos.', 'Facturado.'], cae: ['¡Me dieron! ¡Avisen al seguro!', '¡Caí!'], voy: ['¡Voy! ¡No firmes nada!', '¡Aguantá, ya llego!'], arriba: ['Arriba, que no cubre la póliza.', 'Listo, a trabajar.'], gracias: ['Te debo una. Por escrito.', 'Gracias.'], muerto: ['Se rescindió a {x}.'], vuelve: ['Contrato renovado.', 'Ya estoy con ustedes.'], nadie: ['No llego. No me pagan para eso.'], artilleria: ['Envío en camino.'],
  },
  soldado: { luz: 0x86e8ff, tono: [1.12, 1.12, 1.12], tejido: 1 }, brillo: { soldado: 1.5, vehiculo: 1.6, armas: 1.8 },
  avion: 'misiles', helice: false, armonico: 0.75, panza: false,
  piezas: {
    tanque: { casco: 'chassis', resorte: [55, 7, 1], techo: ['turret', 0.42, 0.98, 0.35], mira: ['barrel', 0.6, 0.5, -0.2], torre: 'turret', canon: 'barrel', culata: 'barrel', boca: [['barrel', 0, 0, -3.2]], coax: [['barrel', 0.34, 0.02, -0.9]], luz: LUZ, rueda: 'wheel_2' },
    explorador: { casco: 'chassis', resorte: [90, 8, 1.35], ruedas: [['wheel_8', 1], ['wheel_4', 1], ['wheel_7', 0.6], ['wheel_3', 0.6], ['wheel_6', 0], ['wheel_2', 0], ['wheel_5', 0], ['wheel_1', 0]], mira: ['barrel', 0, 0.42, 0.3], torre: 'turret', canon: 'barrel', boca: [['barrel', 0, 0, -0.3]], coax: [['barrel', 0, 0, -0.3]], luz: LUZ, rueda: 'wheel_2' },
    nave: { art: ['chica', 'chica_canon', [['chica_canon', 0, 0, -0.16]], ['chica', 0, 0.62, 0.7]], mira: ['hull', 0, 0.62, -2.3], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], patas: [[0, -0.2, -2.1], [0.8, -0.2, 1.2], [-0.8, -0.2, 1.2]], luz: LUZ },
    avion: { mira: ['airframe', 0, 0.75, -2.6], boca: [['airframe', 0.5, -0.1, -2.6], ['airframe', -0.5, -0.1, -2.6]], pods: [['store_R', 0, 0, -0.9], ['store_L', 0, 0, -0.9], ['airframe', 1.2, -0.3, -0.6], ['airframe', -1.2, -0.3, -0.6]], misiles: ['store_R', 'store_L'], alto: 1.05, patas: [[0, -0.35, -3], [1.3, -0.35, 1.4], [-1.3, -0.35, 1.4]], punta: [4.3, -0.3, 1.6], luz: LUZ },
    mg: { ...FIJA, retro: 0.04, boca: [['culata', 0, 0, -1.2]], mira: ['canon', 0, 0.34, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.12, boca: [['culata', 0.24, 0, -2.2], ['culata', -0.24, 0, -2.2]], mira: ['torre', 0, 1.88, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.6, boca: [['culata', 0, 0, -2.95]], mira: ['torre', -0.56, 1.78, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.03, 0.05], giros: { turret: [0.02, 0.9, 0.03], barrel: [-0.13, 0, 0] }, cajas: [[0, 0, 3.4, 1.6, 6.4], [0, 0.4, 2, 2.4, 2.6]] },
    explorador: { y: -0.2, inclina: [0.03, -0.09], giros: { turret: [0, 2, 0], barrel: [-0.3, 0, 0] }, cajas: [[0, 0, 2.2, 1.8, 5]] },
    nave: { y: 0.42, inclina: [-0.08, 0.16], giros: { chica: [0, 1.2, 0] }, cajas: [[0, 0, 1.8, 1.4, 6.8]] },
  },
  /** Dividendos: cada punto paga; con la caja llena, refuerzos. */
  sistema: (war, t) => ({
    value: war.ejer ? 0 : 20, pagos: 0, marcas: [],
    paso(dt) {
      this.value += (0.3 + 0.4 * war.held[t]) * dt; if (this.value < 100) return;
      this.value -= 100; this.pagos++; refuerza(war, t, 6); war.brilla(t, 2, 2, 2);
      if (war.sab) { this.value = 0; return; } war.anuncia(t, 'Refuerzos contratados', war.me.team === t ? 'Los dividendos pagaron 6 refuerzos más' : 'La Unión pagó 6 refuerzos más. Sacale puntos y se queda sin caja');
    },
    barra() { return { texto: `Dividendos ${Math.floor(this.value)} %`, k: this.value / 100 }; },
    pista: (f, d) => (d === t ? 'Suma dividendos para la Unión' : null),
  }),
});
