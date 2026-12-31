import { clamp01 } from '../battle/noise.js';
import { ASC } from './ASC.js';
import { derivar } from './derivar.js';

const LUZ = 0x7affd0, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Directorio Sino-Armónico: autómatas de jade que se mueven como el agua de una represa, todos juntos o ninguno. */
export const SHD = derivar(ASC, {
  id: 'SHD', name: 'Directorio Sino-Armónico', short: 'SHD', pais: 'el Directorio', gente: 'Los autómatas del Directorio', lema: 'Tres caudales: puntos, orden y tropa en pie. Con los tres parejos rinde más; si uno se vacía, falla todo.',
  color: '#6cc3a2', hud: '#86e0bd', claro: '#a0ebcd', oscuro: '#1d6249', fondo: '#1b4437', acento: '#6cc3a2', boton: ['#4fae8b', '#04140d'], luz: 0x7affd0,
  dibujo: '<path d="M10 16q5.5-5 11 0t11 0M10 22q5.5-5 11 0t11 0M10 28q5.5-5 11 0t11 0"/>', insignia: { galon: 'barra', pieza: 'engranaje' },
  base: 'contenedores', caja: ['white', 'glowG'], marca: 'green', helipuerto: 'glowG',
  trato: 'Caudal ', nombres: null,
  vehiculos: ['Represa', 'Compuerta', 'Grulla', 'Garza', 'Ametralladora Goteo', 'Antiaéreo Llovizna', 'Obús Crecida'],
  armas: ['Cauce', 'Presa', 'Arroyo', 'Afluente', 'Esclusa', 'Corriente', 'Acequia', 'Catarata', 'Nivel', 'Plomo Quieto', 'Fondo del Río', 'Marea Alta', 'Vertedero', 'Meandro', 'Gota', 'Cántaro', 'Rocío'],
  rangos: ['Unidad sin asignar', 'Unidad', 'Unidad regulada', 'Unidad ejemplar', 'Enlace', 'Enlace mayor', 'Regulador', 'Regulador de sección', 'Ingeniero de campo', 'Ingeniero', 'Ingeniero mayor', 'Intendente', 'Intendente de cuenca', 'Comisario', 'Comisario del Yangtsé', 'Armonía Perfecta'],
  radio: {
    sigue: ['Caudal alineado.', 'Unidad en cauce.', 'Sigo su corriente.'], punto: ['Flujo hacia {x}.', 'Corriente a {x}.'], defiende: ['{x} es dique.', 'Contención en {x}.'],
    aca: ['Compuerta cerrada.', 'Nivel estable acá.'], ataca: ['Desvío hacia {x}.', 'Presión sobre {x}.', 'Blanco en cauce.'], sube: ['Acoplando.', 'A bordo.'], baja: ['Desacoplando.'], libre: ['Cauce libre.', 'Caudal sin asignar.'],
    abatido: ['Desborde corregido.', 'Blanco eliminado.', 'Residuo retirado.'], cae: ['Fuga.', 'Pierdo presión.'], voy: ['Voy a sellar la fuga.', 'Reparación en camino.'], arriba: ['Presión restituida.', 'Siga fluyendo.'], gracias: ['Aporte registrado.', 'Armonía restituida.'], muerto: ['Se secó {x}.'], vuelve: ['Unidad repuesta.', 'Caudal renovado.'], nadie: ['Cauce obstruido.'], artilleria: ['Se abren las compuertas.'],
  },
  soldado: { luz: 0x7affd0, tono: [1.1, 1.1, 1.1], tejido: 1 }, brillo: { soldado: 1.6, vehiculo: 1.4, armas: 1.8 }, aire: { luz: 0xc8ffe8 }, prefiere: null,
  avion: 'misiles', helice: false, armonico: 1.3, panza: true,
  piezas: {
    tanque: { casco: 'hull', resorte: [55, 7, 1], techo: ['ring', 0.5, 1.02, 0.4], mira: ['cradle', 0.62, 0.62, -0.1], torre: 'ring', canon: 'cradle', culata: 'recoil', boca: [['recoil', 0, 0, -3.72]], coax: [['cradle', 0.32, 0.05, -0.8]], luz: LUZ, rueda: 'axle_3' },
    explorador: { casco: 'Chasis', resorte: [80, 8, 1.2], mira: ['Cuna', 0, 0.8, 0.5], torre: 'Torre', canon: 'Cuna', culata: 'Tubo', boca: [['Tubo', 0, 0, -2.12]], coax: [['Cuna', 0.2, 0, -0.6]], luz: LUZ, rueda: 'Eje_03' },
    nave: { mira: ['hull', 0, 0.66, -2.2], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], turbinas: [[0, 0.4, 3.9, 0.3]], patas: [[0, -0.3, -1.8], [1.1, -0.2, 1.1], [-1.1, -0.2, 1.1]], luz: LUZ },
    avion: { mira: ['hull', 0, 0.75, -2.6], boca: ['boca_canon'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], alto: 1.05, patas: [[0, -0.35, -3], [0.8, -0.35, 1.4], [-0.8, -0.35, 1.4]], punta: [4.7, 0.05, 3.6], luz: LUZ },
    mg: { ...FIJA, retro: 0.04, boca: [['culata', 0, 0, -1.16]], mira: ['canon', 0, 0.69, 0.7], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.12, boca: [['culata', 0.24, 0, -2.2], ['culata', -0.24, 0, -2.2]], mira: ['canon', 0, 0.68, 0.45], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.6, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.84, 2.15, -0.1], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.03, 0.05], giros: { ring: [0.02, 0.9, 0.03], cradle: [-0.13, 0, 0] }, cajas: [[0, 0, 3.6, 1.6, 6.5], [0, 0.4, 2.6, 2.6, 3]] },
    explorador: { y: -0.12, inclina: [0.03, -0.07], giros: { Torre: [0.02, 1.7, 0.03], Cuna: [-0.2, 0, 0] }, cajas: [[0, 0, 2.7, 1.4, 4.8], [0, 0.4, 1.8, 2.1, 2.2]] },
    nave: { y: 0.42, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 1.8, 1.4, 6.8]] },
  },
  /** Tres Caudales: puntos, orden (bajas recientes) y tropa en pie. Manda el más bajo. */
  sistema: (war, t) => ({
    orden: 1, a: 0.5, b: 1, c: 1, marcas: [0.3, 0.65], T: 0, get k() { return Math.min(this.a, this.b, this.c); },
    get pulso() { return 0.9 - 0.12 * clamp01((this.k - 0.45) / 0.35); }, get dispersion() { return this.k > 0.65 ? 0.88 : 1; }, get error() { return this.k < 0.3 ? 0.18 : 0; }, dano() { return this.k > 0.65 ? 0.86 : this.k > 0.3 ? 0.95 : 1; },
    baja(m) { if (m.team === t) this.orden = Math.max(0, this.orden - 1.15 / war.size); },
    paso(dt) {
      this.orden = Math.min(1, this.orden + 0.028 * dt); if ((this.T -= dt) > 0) return; this.T = 0.5; let v = 0, n = 0; for (const s of war.soldiers) if (s.team === t) { n++; v += s.alive; }
      this.a = clamp01(0.35 + 0.17 * war.held[t]); this.b = this.orden; this.c = clamp01((v / (n || 1)) * 1.15); const z = this.k < 0.3 ? 0 : this.k > 0.65 ? 2 : 1;
      if (z !== this.z) { this.z = z; war.brilla(t, [0.6, 1.6, 3.2][z], [0.6, 1.6, 3.2][z], [0.8, 1.6, 3][z]); if (z === 0 && war.time - (this.av ?? -99) > 60) { this.av = war.time; war.anuncia(t, 'Desborde', war.me.team === t ? 'Se vació un caudal: apuntamos peor hasta recuperarlo' : 'El Directorio se desbordó: sus autómatas apuntan peor'); } }
    },
    barra() { const q = this.k, cual = q === this.a ? 'puntos' : q === this.b ? 'orden' : 'tropa'; return { texto: `Caudales ${Math.round(q * 100)} %${q < 0.65 ? ', falta ' + cual : ''}`, k: q, alerta: q < 0.3 }; },
    pista: (f, d, a) => (d === t ? 'Sube el caudal del Directorio' : a === t ? 'Baja el caudal del Directorio' : null),
  }),
});
