import { derivar } from './derivar.js';
import { EFE } from './EFE.js';

const LUZ = 0xffb45a, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** República Obrera de Albión: brigadas de tweed y delantal, y máquinas remachadas que se arreglan con un martillo. */
export const ZAL = derivar(EFE, {
  id: 'ZAL', name: 'República de Albión', short: 'ZAL', pais: 'Albión', gente: 'Los obreros de Albión', lema: 'Pega más fuerte a máquinas y vehículos. Cuando junta bronca, La Rotura las deja tartamudeando.',
  color: '#5b9bf0', hud: '#8fbeff', claro: '#a9cdff', oscuro: '#1c4f95', fondo: '#1c3558', acento: '#6ea8f5', boton: ['#5b9bf0', '#04101f'], luz: 0x9fd2ff,
  dibujo: '<path d="M13 32 26 14M21 10l9 7-3 4-9-7zM29 32 17 21"/>', insignia: { galon: 'v', pieza: 'engranaje' },
  base: 'cabanas', caja: ['rust', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 6,
  trato: 'Ob. ', nombres: ['Ashworth', 'Cray', 'Pryce', 'Penderyn', 'Sutherland', 'Hughes', 'Fairclough', 'Murray', 'Byrne', 'Clough', 'Tate', 'MacLeod', 'Barlow', 'Rhys', 'Doyle', 'Hargreaves', 'Sykes', 'Nolan', 'Garrick', 'Thorne', 'Ludd'],
  vehiculos: ['Yunque', 'Carbonero', 'Cernícalo', 'Tormenta', 'Ametralladora Remachadora', 'Antiaéreo Chimenea', 'Obús Big Ned'],
  armas: ['Sheffield', 'Yorkshire', 'Tejedor', 'Deshollinador', 'Taberna', 'Telar', 'Lanzadera', 'Locomotora', 'Dover', 'Clyde', 'Highlands', 'Martillo de Ned', 'Tenaza', 'Faro', 'Bulón', 'Cizalla', 'Tranvía'],
  rangos: ['Aprendiz', 'Obrero', 'Oficial tornero', 'Maestro', 'Maestro mayor', 'Delegado', 'Delegado de fábrica', 'Capataz', 'Capataz mayor', 'Secretario', 'Secretario de rama', 'Capitán de brigada', 'Mayor de brigada', 'Coronel de brigada', 'General del Martillo', 'Mano de Ludd'],
  radio: {
    sigue: ['Con vos, compañero.', 'Con vos, compañera.', 'Te cubrimos.'], punto: ['A {x}, sin apuro y sin pausa.', 'Vamos a {x}.'], defiende: ['Barricada en {x}.', '{x} no se entrega.'],
    aca: ['De acá no nos mueve nadie.', 'Turno de guardia, entonces.', 'Posición tomada.'], ataca: ['A martillazos con ese.', 'Lo tengo.', 'Toda la brigada sobre {x}.'], sube: ['Hacé lugar en la caldera.', 'Arriba, que sale el turno.'], baja: ['Fin del viaje.', 'Bajo acá.'], libre: ['Cada uno a su puesto.', 'La brigada sabe qué hacer.'],
    abatido: ['Chatarra.', 'Uno menos.', 'Ese no ficha mañana.'], cae: ['¡Me dieron!', '¡Compañeros, caí!'], voy: ['¡Aguantá, compañero, voy!', '¡Ya llego!'], arriba: ['Arriba, que hay turno.', 'Remachado y listo.'], gracias: ['Te debo una pinta.', 'Gracias.'], muerto: ['{x} no vuelve al taller.', 'Perdimos a {x}. Anotalo.'], vuelve: ['Volví al turno.', 'Presente, brigada.'], nadie: ['No puedo llegar, tiran de todos lados.'], artilleria: ['Suena la sirena. Agachen la cabeza.'],
  },
  soldado: { luz: 0xffc070, tono: [1.15, 1.12, 1.08], tejido: 1 }, brillo: { soldado: 1.4, vehiculo: 1, armas: 1.6 }, vivo: true, aire: { luz: 0xffdca8 }, prefiere: null,
  avion: 'bombas', helice: true, armonico: 0.498, panza: true,
  piezas: {
    tanque: { casco: 'body', resorte: [55, 7, 1], techo: ['turret', 0, 0.95, 0.35], mira: ['barrel', 0.34, 0.34, 0.2], torre: 'turret', canon: 'barrel', culata: 'barrel', retro: 0.3, boca: [['barrel', 0, 0, -2.95]], coax: [['barrel', 0.2, 0.05, -0.45]], luz: LUZ, rueda: 'road3' },
    explorador: { casco: 'body', resorte: [80, 8, 1.35], ruedas: [['wheel0R', 0], ['wheel0L', 0], ['wheel1R', 1], ['wheel1L', 1]], mira: ['barrel', 0, 0.42, 0.3], torre: 'turret', canon: 'barrel', boca: [['barrel', 0, 0, -1.2]], coax: [['barrel', 0, 0, -1.2]], luz: LUZ, rueda: 'wheel0R' },
    nave: { vientre: 0.36, mira: ['airframe', 0, 0.7, -2.2], boca: [['pulseL', 0, 0, -0.34], ['pulseR', 0, 0, -0.34]], pods: ['pulseL', 'pulseR'], misiles: [], turbinas: [[0, 0.72, 3.8, 0.24]], patas: [[0, 0.32, -2.4], [1.1, 0.32, 1.2], [-1.1, 0.32, 1.2]], luz: LUZ },
    avion: { mira: ['body', 0, 1.1, -2], boca: ['gun'], pods: ['rocketL', 'rocketR'], misiles: ['rocketL', 'rocketR'], helices: ['prop'], alto: 1.1, patas: [[0, 0.6, 3.1], [1, 0.5, -1.7], [-1, 0.5, -1.7]], punta: [5.7, 0.75, 0.3], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.2]], mira: ['canon', 0, 0.36, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0, -2.1], ['culata', -0.24, 0, -2.1]], mira: ['torre', 0, 1.88, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.68, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.56, 1.76, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.06], giros: { turret: [0.02, 1, 0.04], barrel: [-0.13, 0, 0] }, cajas: [[0, 0, 3, 1.8, 6.6], [0, 0.3, 1.9, 2.7, 1.7]] },
    explorador: { y: -0.2, inclina: [0.03, 0.09], giros: { turret: [0.02, 2, 0.03], barrel: [-0.2, 0, 0], wheel1R: [0.1, 0.3, 0.2] }, cajas: [[0, 0, 2.1, 1.7, 4.9], [0, 0.3, 1.2, 2.5, 1.2]] },
    nave: { y: -0.3, inclina: [-0.08, 0.16], giros: { elevonR: [0.3, 0, 0] }, cajas: [[0, 0, 1.4, 1.2, 7], [0, 1.2, 6.4, 0.8, 2.8]] },
  },
  /** La Rotura: se junta rompiendo cosas; al llenarse, 12 segundos en que las máquinas del rival fallan. */
  sistema: (war, t) => ({
    value: 0, hasta: -1, marcas: [], get rota() { return this.hasta > war.time; },
    pega(o) { return o.isVehicle || o.def ? (this.rota ? 1.25 : 1.05) : o.maquina ? (this.rota ? 1.18 : 1.04) : 1; }, estorba() { return this.rota ? 0.28 : 0; },
    baja(m, por) { if (por?.team === t) this.value += 22 / war.size; },
    paso(dt) {
      const r = this.rota; if (r !== this.era) { this.era = r; war.brilla(t, r ? 3.4 : 1, r ? 3.4 : 1, r ? 2.6 : 1.4); } if (r) return;
      this.value += 0.65 * dt; if (this.value < 100) return; this.value = 0; this.hasta = war.time + 12;
      war.anuncia(t, 'La Rotura', war.me.team === t ? '12 segundos: sus miras fallan y les pegamos más fuerte a los vehículos' : 'Albión corta los circuitos: por 12 segundos los nuestros apuntan peor');
    },
    barra() { return this.rota ? { texto: `La Rotura ${Math.ceil(this.hasta - war.time)} s`, k: (this.hasta - war.time) / 12 } : { texto: `Bronca ${Math.floor(this.value)} %`, k: this.value / 100 }; },
  }),
});
