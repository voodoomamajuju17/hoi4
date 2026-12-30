import { clamp01 } from '../battle/noise.js';
import { ASC } from './ASC.js';
import { derivar, refuerza } from './derivar.js';

const LUZ = 0xff6a58, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Shogunato de los Astilleros: samuráis de acero, tanques con máscara y aviones que se tiran en picada. */
export const ZJP = derivar(ASC, {
  id: 'ZJP', name: 'Shogunato de los Astilleros', short: 'ZJP', pais: 'el Shogunato', gente: 'Los samuráis de acero del Shogunato', lema: 'Giri: las Casas prestan tropa cada tanto. Tomá un punto a tiempo y la deuda queda saldada; si no, se la cobran.',
  color: '#b8385a', hud: '#ff6f95', claro: '#ff93af', oscuro: '#86183a', fondo: '#47142a', acento: '#d64a71', boton: ['#b8385a', '#fff'], luz: LUZ,
  dibujo: '<path d="M9 13q12 4 24 0M12 19h18M15 14v19M27 14v19"/>', insignia: { galon: 'barra', pieza: 'aguila' },
  base: 'contenedores', caja: ['dark', 'glowR'], marca: 'red', helipuerto: 'glowR', vivo: true, voz: 1, aire: { luz: 0xffa07a }, prefiere: null,
  trato: 'Ronin ', nombres: ['Mori', 'Kanemura', 'Sakaguchi', 'Akabane', 'Amano', 'Minase', 'Tachibana', 'Shimizu', 'Kuroda', 'Hayashi', 'Oda', 'Nagai', 'Uesugi', 'Ishida', 'Murata', 'Okita', 'Saitō', 'Honda', 'Date', 'Fujii', 'Endō'],
  vehiculos: ['Kabuto', 'Kitsune', 'Tonbo', 'Hayabusa', 'Ametralladora Hachi', 'Antiaéreo Tsuru', 'Obús Raijin'],
  armas: ['Katana-4', 'Nodachi', 'Tantō', 'Shuriken', 'Oni', 'Taiko', 'Shamisen', 'Daibutsu', 'Yumi', 'Kyūdō', 'Fuji', 'Raiden', 'Kunai', 'Kamikaze', 'Hanko', 'Kabuki', 'Semi'],
  rangos: ['Ashigaru', 'Ronin', 'Kenin', 'Gokenin', 'Samurái', 'Samurái mayor', 'Hatamoto', 'Hatamoto mayor', 'Karō', 'Taishō menor', 'Taishō', 'Daimyō menor', 'Daimyō', 'Gran Daimyō', 'Shikken', 'Brazo de la Shōgun'],
  radio: {
    sigue: ['A su lado.', 'Lo sigo.', 'Mi sable es suyo.'], punto: ['Marcha a {x}.', 'Por {x} y por la Casa.'], defiende: ['{x} se guarda con la vida.', 'Defensa de {x}.'],
    aca: ['Aquí se planta el estandarte.', 'No retrocedo de acá.'], ataca: ['Será cortado.', 'Ese es mío.', 'Voy por {x}.'], sube: ['Monto.', 'A bordo, señor.'], baja: ['A pie, entonces.'], libre: ['Sin señor, sin rumbo.', 'Sigo mi camino.'],
    abatido: ['Un corte.', 'Honor cumplido.', 'Cayó con honor.'], cae: ['Armadura rota.', '¡Me alcanzaron!'], voy: ['Voy a su lado.', 'Resista.'], arriba: ['De pie, guerrero.', 'Todavía no es la hora.'], gracias: ['Queda en deuda mi Casa.', 'No lo olvido.'], muerto: ['{x} saldó su deuda.'], vuelve: ['Vuelvo a las filas.', 'La Casa me manda de nuevo.'], nadie: ['El camino está cerrado.'], artilleria: ['Habla el trueno.'],
  },
  soldado: { luz: 0xff5a48, tono: [1.14, 1.14, 1.14], tejido: 1 }, brillo: { soldado: 1.5, vehiculo: 1.4, armas: 1.8 },
  avion: 'bombas', helice: false, armonico: 1.5, panza: true,
  piezas: {
    tanque: { casco: 'chassis', resorte: [55, 7, 1], techo: ['turret', 0.5, 1.02, 0.3], mira: ['gun', 0.62, 0.62, -0.1], torre: 'turret', canon: 'gun', culata: 'gun', boca: [['gun', 0, 0, -3.52]], coax: [['gun', 0.34, 0.05, -1.4]], luz: LUZ, rueda: 'wh1_1' },
    explorador: { casco: 'chassis', resorte: [80, 7, 1.35], ruedas: [['wheel1_1', 1], ['wheel-1_1', 1], ['wheel1_0', -0.35], ['wheel-1_0', -0.35]], mira: ['gun', 0, 0.98, 0.3], torre: 'turret', canon: 'gun', boca: [['gun', 0, 0, -1.7]], coax: [['gun', 0, 0, -1.7]], luz: LUZ, rueda: 'wheel1_1' },
    nave: { mira: ['hull', 0, 0.7, -2.4], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], turbinas: [[1.44, 0.95, 0.3, 0.26], [-1.44, 0.95, 0.3, 0.26]], patas: [[0, -0.1, -0.4], [1.44, -0.1, 0.9], [-1.44, -0.1, 0.9]], luz: LUZ },
    avion: { mira: ['airframe', 0, 0.8, -3.0], boca: [['gun', 0.76, 0.16, -1.15], ['gun', -0.76, 0.16, -1.15]], pods: [['airframe', 1.5, -0.4, 0.4], ['airframe', -1.5, -0.4, 0.4], ['airframe', 2.3, -0.3, 0.8], ['airframe', -2.3, -0.3, 0.8]], misiles: [], alto: 1.05, patas: [[0, -0.2, -3.2], [0.8, -0.2, 1.2], [-0.8, -0.2, 1.2]], punta: [4.0, 0, 1.8], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.14]], mira: ['canon', 0, 0.36, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0.1, -2.1], ['culata', -0.24, 0.1, -2.1], ['culata', 0.24, -0.1, -2.1], ['culata', -0.24, -0.1, -2.1]], mira: ['torre', 0, 1.88, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.68, boca: [['culata', 0, 0, -2.85]], mira: ['torre', -0.56, 1.76, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.18, inclina: [0.02, -0.06], giros: { turret: [0.02, 1.1, 0.04], gun: [-0.14, 0, 0] }, cajas: [[0, 0, 3.5, 1.7, 6.2], [0, 0.4, 2.2, 2.5, 2.8]] },
    explorador: { y: -0.22, inclina: [0.03, 0.09], giros: { turret: [0, 1.6, 0.05], gun: [-0.3, 0, 0] }, cajas: [[0, 0, 2.4, 2, 4.8]] },
    nave: { y: 0.36, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 3.4, 1.3, 6.6]] },
  },
  /** Giri: cada 80 s una Casa presta 9 refuerzos. Con un punto tomado en 70 s queda saldado; si no, cobra 11. */
  sistema: (war, t) => ({
    T: 45, vence: -1, marcas: [], casa: 0, get debe() { return this.vence > 0; }, get pulso() { return this.debe ? 0.94 : 0.99; }, get dispersion() { return this.debe ? 0.96 : 1; },
    punto(f, d) { if (d === t && this.debe) { this.vence = -1; this.T = 60; war.brilla(t, 1, 1, 2.4); war.anuncia(t, 'Deuda saldada', war.me.team === t ? `${f.name} vale lo que debíamos` : 'El Shogunato pagó su favor con un punto'); } },
    paso(dt) {
      if (war.sab) return; this.T -= dt; if (this.T > 0) return;
      if (this.debe) { this.vence = -1; this.T = 60; refuerza(war, t, -11); war.brilla(t, 1, 1, 2.4); war.anuncia(t, 'Se cobran la deuda', war.me.team === t ? 'La Casa retira 11 refuerzos' : 'El Shogunato no cumplió: pierde 11 refuerzos'); return; }
      this.vence = 1; this.T = 70; refuerza(war, t, 9); war.brilla(t, 2.6, 2.6, 4); war.anuncia(t, `Favor de la Casa ${['Kanemura', 'Sakaguchi', 'Akabane'][this.casa++ % 3]}`, war.me.team === t ? '9 refuerzos prestados. Tomá un punto en 70 segundos o se los cobran con interés' : 'El Shogunato recibió 9 refuerzos prestados');
    },
    barra() { return this.debe ? { texto: `Deuda: ${Math.ceil(this.T)} s`, k: clamp01(this.T / 70), alerta: this.T < 20 } : { texto: `Próximo favor ${Math.ceil(Math.max(0, this.T))} s`, k: 1 - clamp01(this.T / 60) }; },
    pista(f, d) { return d === t || !this.debe ? null : 'Tomarlo salda la deuda del Shogunato'; },
  }),
});
