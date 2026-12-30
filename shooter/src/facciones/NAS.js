import { derivar } from './derivar.js';
import { NRE } from './NRE.js';

const LUZ = 0xffdf70, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Reino Celeste Neoandino: tropa de montaña con poncho y casco de oro, máquinas con el Sol en la trompa. */
export const NAS = derivar(NRE, {
  id: 'NAS', name: 'Reino Celeste Neoandino', short: 'NAS', pais: 'el Reino', gente: 'La tropa del Reino Celeste', lema: 'Junta Inti-Soma, luz guardada. Al llenarse empieza la ceremonia: medio minuto de puntería y aguante.',
  color: '#e2b83a', hud: '#ffd75a', claro: '#ffe07f', oscuro: '#765700', fondo: '#443610', acento: '#e2b83a', boton: ['#e2b83a', '#181204'], luz: 0xffdf70,
  dibujo: '<circle cx="21" cy="21" r="6"/><path d="M21 8v4M21 30v4M8 21h4M30 21h4M12 12l3 3M27 27l3 3M30 12l-3 3M15 27l-3 3"/>', insignia: { galon: 'v', pieza: 'aguila' },
  base: 'castro', caja: ['bronce', 'glowW'], marca: 'bronce', helipuerto: 'glowW', voz: 1,
  trato: 'Runa ', nombres: ['Quispe', 'Huamán', 'Condori', 'Ccori', 'Mamani', 'Huallpa', 'Choque', 'Yupanqui', 'Sisa', 'Apaza', 'Ticona', 'Cusi', 'Inquil', 'Poma', 'Rimachi', 'Tupa', 'Chura', 'Illa', 'Ñahui', 'Waman', 'Rumi'],
  vehiculos: ['Rumi Ñahui', 'Chasqui', 'Kuntur', 'Relámpago Illapa', 'Ametralladora Waraka', 'Antiaéreo Wayra', 'Obús Pachakutik'],
  armas: ['Inti', 'Huayna', 'Chaski', 'Amaru', 'Puma', 'Huaico', 'Quena', 'Apu', 'Halcón', 'Kuntur', 'Ausangate', 'Illapa', 'Warak’a', 'Quilla', 'Tumi', 'Champi', 'Colibrí'],
  rangos: ['Wawa', 'Runa', 'Runa mayor', 'Chunka kamayuq', 'Pichqa chunka', 'Pachak kamayuq', 'Pichqa pachak', 'Waranqa', 'Waranqa mayor', 'Hunu kamayuq', 'Orejón', 'Orejón mayor', 'Apusquispay', 'Tukuy rikuq', 'Apu del suyu', 'Hijo del Sol'],
  radio: {
    sigue: ['Con vos, por el camino.', 'Detrás tuyo.', 'Te sigo el paso.'], punto: ['Bajamos a {x}.', 'El Sol va por {x}.'], defiende: ['{x} es piedra. No se mueve.', 'Aguantamos {x}.'],
    aca: ['Nos hacemos cerro.', 'Posición tomada.'], ataca: ['Ese no llega al mediodía.', 'Voy por {x}.', 'Lo tengo.'], sube: ['Arriba, que hay cuesta.', 'A bordo.'], baja: ['A pisar tierra.'], libre: ['Cada uno por su sendero.', 'Suelto el paso.'],
    abatido: ['Se le apagó el día.', 'Cayó.', 'Uno menos.'], cae: ['¡Me dieron!', '¡Caí!'], voy: ['¡Aguantá, hermano, voy!', '¡Ya llego, wayqi!'], arriba: ['Arriba, que hay luz.', 'De pie, falta cuesta.'], gracias: ['Te debo una chicha.', 'Gracias, hermano.'], muerto: ['{x} volvió a la montaña.'], vuelve: ['Vuelvo con el Sol.', 'Presente.'], nadie: ['No hay sendero, tiran de todos lados.'], artilleria: ['Truena la montaña.'],
  },
  soldado: { luz: 0xffd060, tono: [1.1, 1.1, 1.1], tejido: 1 }, brillo: { soldado: 1.5, vehiculo: 1.3, armas: 1.6 }, vivo: true, aire: { luz: 0xffdf9a }, prefiere: null,
  avion: 'misiles', helice: false, armonico: 0.9, panza: true,
  piezas: {
    tanque: { casco: 'Chasis', resorte: [55, 7, 1], techo: ['Torre', 0.45, 1.0, 0.45], mira: ['Tubo', 0.5, 0.62, 0.3], torre: 'Torre', canon: 'Cuna', culata: 'Tubo', boca: [['Tubo', 0, 0, -2.08]], coax: [['Cuna', 0.3, 0.05, -0.8]], luz: LUZ, rueda: 'Eje_03' },
    explorador: { casco: 'Chasis', resorte: [85, 8, 1.35], ruedas: [['Rueda_D1', 1], ['Rueda_I1', 1], ['Rueda_D2', 0], ['Rueda_I2', 0], ['Rueda_D3', -0.4], ['Rueda_I3', -0.4]], mira: ['Visor', 0, 0.92, 0.55], torre: 'Visor', canon: 'Visor', monta: ['Visor', 0, 0.26, 0], boca: [['Visor', 0.13, 0.58, -1.16], ['Visor', -0.13, 0.58, -1.16]], coax: [['Visor', 0.13, 0.58, -1.16], ['Visor', -0.13, 0.58, -1.16]], luz: LUZ, rueda: 'Rueda_D1' },
    nave: { mira: ['hull', 0, 0.66, -2.4], boca: ['boca_canon'], pods: ['boca_cohD', 'boca_cohI', 'muzzle_misil_AD', 'muzzle_misil_AI'], misiles: ['misil_AD', 'misil_AI'], turbinas: [[2.61, 0.55, 0.62, 0.24], [-2.61, 0.55, 0.62, 0.24]], patas: [[0, -0.3, -1.9], [0.8, -0.2, 1.2], [-0.8, -0.2, 1.2]], luz: LUZ },
    avion: { mira: ['hull', 0, 0.86, -2.7], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], alto: 1.1, patas: [[0, -0.4, -3], [1.3, -0.4, 1.8], [-1.3, -0.4, 1.8]], punta: [3.1, -0.1, 2.6], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.16]], mira: ['canon', 0, 0.36, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0, -2.2], ['culata', -0.24, 0, -2.2]], mira: ['torre', 0, 1.88, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.66, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.56, 1.76, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.18, inclina: [0.02, -0.06], giros: { Torre: [0.02, 1.1, 0.04], Cuna: [-0.14, 0, 0] }, cajas: [[0, 0, 3.4, 1.9, 6.3], [0, 0.6, 2.2, 2.8, 2.6]] },
    explorador: { y: -0.2, inclina: [0.03, 0.09], giros: { Visor: [-0.3, 2, 0] }, cajas: [[0, 0, 2.4, 1.9, 4.9]] },
    nave: { y: 0.4, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 1.8, 1.4, 6.8]] },
  },
  /** Inti-Soma: se carga sola y con cada punto; llena, ceremonia de 25 segundos. */
  sistema: (war, t) => ({
    value: 0, hasta: -1, marcas: [], get fiesta() { return this.hasta > war.time; },
    dano() { return this.fiesta ? 0.8 : 1; }, danoVeh() { return this.fiesta ? 0.88 : 1; }, get pulso() { return this.fiesta ? 0.8 : 1; }, get dispersion() { return this.fiesta ? 0.75 : 1; }, get captura() { return this.fiesta ? 1.2 : 1; },
    paso(dt) {
      const f = this.fiesta; if (f !== this.era) { this.era = f; war.brilla(t, f ? 4 : 1.6, f ? 4 : 1.6, f ? 3.2 : 1.6); } if (f) return;
      this.value += (0.75 + 0.2 * war.held[t]) * dt; if (this.value < 100) return;
      this.value = 0; this.hasta = war.time + 25; war.anuncia(t, 'Ceremonia del Sol', war.me.team === t ? '25 segundos con mejor puntería y menos daño. ¡Ahora!' : 'El Reino gasta su luz: 25 segundos en los que aguanta y apunta mejor');
    },
    barra() { return this.fiesta ? { texto: `Ceremonia ${Math.ceil(this.hasta - war.time)} s`, k: (this.hasta - war.time) / 25 } : { texto: `Inti-Soma ${Math.floor(this.value)} %`, k: this.value / 100 }; },
    pista: (f, d) => (d === t ? 'Más luz para el Reino' : null),
    insignia(s) { return this.fiesta ? 'Ceremonia, −20 % de daño' : null; },
  }),
});
