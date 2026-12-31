import { derivar, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

const LUZ = 0xffc05a, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Federación de los Pueblos Africanos: milicia de laterita y kente, con máquinas pintadas por cada aldea. */
export const APF = derivar(EFE, {
  id: 'APF', name: 'Pueblos Africanos', short: 'APF', pais: 'la Federación', gente: 'La milicia de la Federación', lema: 'Cada punto que toma suma un pueblo: llega gente nueva y se cuidan entre todos.',
  color: '#dd7f2f', hud: '#ffa75c', claro: '#ffbd83', oscuro: '#8a4406', fondo: '#4e2a0c', acento: '#ee9140', boton: ['#dd7f2f', '#1b0d02'], luz: 0xffc05a,
  dibujo: '<path d="M21 33V19M21 19c-7 0-11-2-12-6 5-2 9-2 12 1 3-3 7-3 12-1-1 4-5 6-12 6zM21 26l-6-3M21 28l6-3M15 34h12"/>', insignia: { galon: 'v', pieza: 'hoja' },
  base: 'cabanas', caja: ['green', 'glowW'], marca: 'bronce', helipuerto: 'glowW', voz: 4,
  trato: 'Cra. ', nombres: ['Nwosu', 'Diallo', 'Dube', 'Ba', 'Alemu', 'Keïta', 'Okafor', 'Mbeki', 'Traoré', 'Achieng', 'Kamau', 'Abebe', 'Ndlovu', 'Sow', 'Mutombo', 'Bekele', 'Adeyemi', 'Zulu', 'Mensah', 'Otieno', 'Cissé'],
  vehiculos: ['Kifaru', 'Duma', 'Tai', 'Mwewe', 'Ametralladora Ngoma', 'Antiaéreo Korongo', 'Obús Radi'],
  armas: ['Baobab', 'Iroko', 'Acacia', 'Suricata', 'Hiena', 'Tambor', 'Kora', 'Trueno', 'Serval', 'Secretario', 'Kilimanjaro', 'Rinoceronte', 'Warthog', 'Fish Eagle', 'Kudú', 'Búfalo', 'Avispa'],
  rangos: ['Vecino', 'Miliciano', 'Miliciano firme', 'Cabo de aldea', 'Cabo de consejo', 'Sargento', 'Sargento de consejo', 'Delegado', 'Delegado mayor', 'Vocero', 'Vocero de región', 'Capitán del pueblo', 'Comandante', 'Comandante de región', 'Mariscal del Congreso', 'León de la Federación'],
  radio: {
    sigue: ['Vamos juntos.', 'Con vos, hermana.', 'Con vos, hermano.'], punto: ['Caminamos a {x}.', '{x} nos espera.'], defiende: ['{x} es casa.', 'Aguantamos {x} entre todos.'],
    aca: ['Nos quedamos como el baobab.', 'Raíces acá.', 'Posición tomada.'], ataca: ['Ese rinoceronte es mío.', 'Lo tengo.', 'Todos sobre {x}.'], sube: ['Hacé lugar, que somos varios.', 'A bordo.'], baja: ['A pisar tierra roja.'], libre: ['Cada cual por su sendero.', 'El consejo decide.'],
    abatido: ['Cayó.', 'Uno menos contra la aldea.', 'Ese no vuelve.'], cae: ['¡Me dieron!', '¡Hermanos, caí!'], voy: ['¡Nadie sobra, voy!', '¡Ya llego!'], arriba: ['Arriba, que faltás.', 'Listo, seguí.'], gracias: ['Soy porque somos.', 'Gracias.'], muerto: ['{x} ya camina con los abuelos.'], vuelve: ['Volví con los míos.', 'Presente, consejo.'], nadie: ['No hay camino, tiran de todos lados.'], artilleria: ['Suenan los tambores.'],
  },
  soldado: { luz: 0xffc468, tono: [1.15, 1.12, 1.1], tejido: 1 }, brillo: { soldado: 1.4, vehiculo: 1.2, armas: 1.6 }, vivo: true, aire: { luz: 0xffe0a8 }, prefiere: null,
  avion: 'bombas', helice: true, armonico: 0.502, panza: true,
  piezas: {
    tanque: { casco: 'Hull', resorte: [55, 7, 1], techo: ['Turret', 0.45, 0.95, 0.5], mira: ['Mantlet', 0.55, 0.66, 0.2], torre: 'Turret', canon: 'Mantlet', culata: 'Recoil', boca: [['Recoil', 0, 0, -3.06]], coax: [['Mantlet', 0.3, 0.05, -0.5]], luz: LUZ, rueda: 'LRoll3' },
    explorador: { casco: 'Carriage', resorte: [80, 8, 1.35], ruedas: [['RWheel0', 1], ['LWheel0', 1], ['RWheel1', 0], ['LWheel1', 0], ['RWheel2', 0], ['LWheel2', 0]], monta: ['CabMount', 0, -0.02, 0], mira: ['CabMount', 0, 0.62, 0.45], torre: 'CabMount', canon: 'CabMount', boca: [['CabMount', 0, 0.22, -1.2]], coax: [['CabMount', 0, 0.22, -1.2]], luz: LUZ, rueda: 'RWheel0' },
    nave: { mira: ['Fuselage', 0, 0.72, -2.3], boca: [['LPulse', 0, 0, -0.3], ['RPulse', 0, 0, -0.3]], pods: ['RMissile0', 'LMissile0', 'RMissile1', 'LMissile1'], misiles: ['RMissile0', 'LMissile0', 'RMissile1', 'LMissile1'], turbinas: [[1.28, 0.92, 3.7, 0.16], [-1.28, 0.92, 3.7, 0.16]], patas: [[0, 0.5, -2], [1.2, 0.5, 1], [-1.2, 0.5, 1]], luz: LUZ },
    avion: { mira: ['hull', 0, 1.2, -3], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], helices: ['helice_0D', 'helice_0I', 'helice_1D', 'helice_1I', 'helice_2D', 'helice_2I', 'helice_3D', 'helice_3I'], alto: 1.2, patas: [[0, -0.5, -3.5], [1, -0.5, 0.7], [-1, -0.5, 0.7]], punta: [6.4, 1.1, -0.6], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.2]], mira: ['canon', 0, 0.83, 0.7], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0, -2.1], ['culata', -0.24, 0, -2.1]], mira: ['canon', 0, 0.68, 0.45], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.68, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.84, 2.05, -0.1], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.06], giros: { Turret: [0.02, 1, 0.04], Mantlet: [-0.13, 0, 0] }, cajas: [[0, 0, 3.2, 1.7, 6.4], [0, 0.4, 2.2, 2.5, 2.8]] },
    explorador: { y: -0.18, inclina: [0.03, 0.09], giros: { CabMount: [0.02, 2, 0.03] }, cajas: [[0, 0, 2.2, 1.8, 5.6]] },
    nave: { y: -0.3, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 1.6, 1.3, 5], [0, 2.9, 2.8, 1.2, 1.6]] },
  },
  /** Integración: el primero que toma cada punto trae más gente. */
  sistema: (war, t) => ({
    vistos: new Set(), n: 0, marcas: [], get cura() { return war.held[t] >= 2 ? 1 : 0; }, get captura() { return 1.12; },
    punto(f, d) { if (d !== t) return; const k = f.id, nuevo = !this.vistos.has(k); this.vistos.add(k); refuerza(war, t, nuevo ? 7 : 2); this.n += nuevo ? 7 : 2; war.brilla(t, 2.4, 2.4, 2); if (nuevo && !war.sab) war.anuncia(t, 'Se sumó un pueblo', `${f.name} manda gente: 7 refuerzos más para la Federación`); },
    barra() { return { texto: `Pueblos ${this.vistos.size} de ${war.flags.length}`, k: this.vistos.size / (war.flags.length || 1) }; },
    pista(f, d) { return d === t ? null : this.vistos.has(f.id) ? null : 'Ese pueblo todavía no se sumó a la Federación'; },
  }),
});
