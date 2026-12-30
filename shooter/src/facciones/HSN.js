import { clamp01 } from '../battle/noise.js';
import { EFE } from './EFE.js';
import { derivar } from './derivar.js';

const LUZ = 0x5ff0ff, FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };

/** Nación de Alta Mar: infantería de marina de blanco y verde agua, con máquinas pintadas como cascos de barco. */
export const HSN = derivar(EFE, {
  id: 'HSN', name: 'Nación de Alta Mar', short: 'HSN', pais: 'Alta Mar', gente: 'La marinería de Alta Mar', lema: 'Vive de la red: con cada punto unido toma los siguientes más rápido, y con tres se repara sola.',
  color: '#17a0b3', hud: '#4fd3e4', claro: '#7be2ef', oscuro: '#0a5c68', fondo: '#0f3a42', acento: '#22b4c8', boton: ['#17a0b3', '#041416'], luz: 0x5ff0ff,
  dibujo: '<circle cx="21" cy="12" r="3"/><path d="M21 15v18M14 20h14M10 25c1 5 5 8 11 8s10-3 11-8"/>', insignia: { galon: 'v', pieza: 'aguila' },
  base: 'contenedores', caja: ['white', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 2, avion: 'misiles',
  trato: 'Mno. ', nombres: ['Aldana', 'Tavake', 'Kealoha', 'Arriaga', 'Nguyen', 'Strand', 'Okoro', 'Lim', 'Santos', 'Rahman', 'Teo', 'Bakri', 'Moana', 'Duarte', 'Lau', 'Ferreira', 'Ocampo', 'Tan', 'Vaea', 'Silva', 'Cruz'],
  vehiculos: ['Rompeolas', 'Cangrejo', 'Albatros', 'Fragata', 'Ametralladora Arpón', 'Antiaéreo Gaviota', 'Obús Marejada'],
  armas: ['Bitácora', 'Mástil', 'Grumete', 'Garfio', 'Abordaje', 'Resaca', 'Oleaje', 'Tifón', 'Catalejo', 'Cormorán', 'Sextante', 'Corsario', 'Bichero', 'Estrella Polar', 'Cabo', 'Ancla', 'Remache'],
  rangos: ['Grumete', 'Marinero', 'Marinero primero', 'Cabo de mar', 'Contramaestre segundo', 'Contramaestre', 'Contramaestre mayor', 'Piloto', 'Oficial de cubierta', 'Alférez', 'Teniente de navío', 'Capitán de corbeta', 'Capitán de fragata', 'Capitán de navío', 'Almirante', 'Señor de los Estrechos'],
  radio: {
    sigue: ['En tu estela.', 'Con vos, capitán.', 'Navego a tu popa.'], punto: ['Rumbo a {x}.', 'Ponemos proa a {x}.'], defiende: ['Echamos ancla en {x}.', '{x} es puerto nuestro.'],
    aca: ['Anclados acá.', 'Posición tomada.'], ataca: ['Al abordaje de {x}.', 'Lo tengo a proa.', 'Fuego por la borda.'], sube: ['Permiso para subir a bordo.', 'A bordo.'], baja: ['A tierra.'], libre: ['A la deriva, pero con ganas.', 'Suelten amarras.'],
    abatido: ['Hombre al agua.', 'Hundido.', 'Se fue a pique.'], cae: ['¡Hago agua!', '¡Me dieron!'], voy: ['¡Aguantá a flote, voy!', '¡Te tiro un cabo!'], arriba: ['Arriba, que sube la marea.', 'Listo, a cubierta.'], gracias: ['Te debo un ron.', 'Gracias, marinero.'], muerto: ['El mar se llevó a {x}.'], vuelve: ['Vuelvo con la marea.', 'De nuevo a bordo.'], nadie: ['Mar picado, no llego.'], artilleria: ['Andanada en camino.'],
  },
  soldado: { luz: 0x7ff0ff, tono: [1.1, 1.1, 1.1], tejido: 1 }, brillo: { soldado: 1.5, vehiculo: 1.3, armas: 1.7 }, vivo: true, aire: { luz: 0xc8f6ff }, prefiere: null,
  helice: false, armonico: 0.75, panza: true,
  piezas: {
    tanque: { casco: 'Chasis', resorte: [55, 7, 1], techo: ['Torre', 0.45, 0.9, 0.45], mira: ['Cuna', 0.5, 0.62, 0.3], torre: 'Torre', canon: 'Cuna', culata: 'Tubo', boca: [['Tubo', 0, 0, -1.7]], coax: [['Cuna', 0.3, 0.05, -0.6]], luz: LUZ, rueda: 'Eje_03' },
    explorador: { casco: 'Chasis', resorte: [85, 8, 1.3], ruedas: [['Rueda_1_D', 1], ['Rueda_1_I', 1], ['Rueda_2_D', 0], ['Rueda_2_I', 0], ['Rueda_3_D', -0.4], ['Rueda_3_I', -0.4]], mira: ['Cuna', 0, 0.62, 0.5], torre: 'Torre', canon: 'Cuna', culata: 'Tubo', boca: [['Tubo', 0, 0, -0.5]], coax: [['Tubo', 0, 0, -0.5]], luz: LUZ, rueda: 'Rueda_1_D' },
    nave: { mira: ['Chasis', 0, 0.62, -2.5], boca: [['Canon1', 0, 0, -0.5], ['Canon3', 0, 0, -0.5]], pods: [['Chasis', 2.05, -0.42, -1.3], ['Chasis', -2.05, -0.42, -1.3], ['Chasis', 2.75, -0.35, -1.1], ['Chasis', -2.75, -0.35, -1.1]], aspas: ['Fan1', 'Fan3'], turbinas: [[1.08, 1.14, 1.3, 0.22], [-1.08, 1.14, 1.3, 0.22]], patas: [[0, -0.1, -1.9], [0.8, 0, 1.2], [-0.8, 0, 1.2]], luz: LUZ },
    avion: { mira: ['airframe', 0, 0.9, -2.6], boca: [['airframe', 0.25, -0.2, -4.6], ['airframe', -0.25, -0.2, -4.6]], pods: ['store1_0', 'store-1_0'], misiles: ['store1_0', 'store-1_0'], alto: 1.05, patas: [[0, -0.3, -3], [0.9, -0.3, 1], [-0.9, -0.3, 1]], punta: [3.4, 0, 3], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.2]], mira: ['canon', 0, 0.36, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0, -2.1], ['culata', -0.24, 0, -2.1]], mira: ['torre', 0, 1.88, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.64, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.56, 1.76, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.17, inclina: [0.03, -0.05], giros: { Torre: [0.02, 1.1, 0.04], Cuna: [-0.14, 0, 0] }, cajas: [[0, 0, 3.6, 1.7, 6.3], [0, 0.4, 2.2, 2.8, 2.6]] },
    explorador: { y: -0.2, inclina: [0.03, 0.09], giros: { Torre: [0.02, 2, 0.03], Cuna: [-0.2, 0, 0] }, cajas: [[0, 0, 2.5, 2.1, 4.9]] },
    nave: { y: 0.32, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 1.8, 1.4, 6.8]] },
  },
  /** Red de Nodos: puntos seguidos en la mano. */
  sistema: (war, t) => ({
    n: 0, marcas: [0.333, 0.667], get captura() { return 1 + 0.16 * Math.min(4, this.n); }, get cura() { return this.n >= 3 ? 1 : 0; }, get pulso() { return 0.94 - 0.03 * Math.min(4, this.n); }, get dispersion() { return 0.96 - 0.03 * Math.min(4, this.n); },
    paso() { const n = war.held[t]; if (n === this.n) return; const sube = n > this.n; this.n = n; war.brilla(t, 1 + n * 0.3, 1 + n * 0.3, 1 + n * 0.25); if (sube && n === 3 && !this.dijo) { this.dijo = 1; war.anuncia(t, 'Red completa', war.me.team === t ? 'Tres nodos unidos: la tropa se cura sola' : 'Alta Mar unió tres puntos y su tropa se cura sola'); } },
    barra() { return { texto: `Red: ${this.n} ${this.n === 1 ? 'nodo' : 'nodos'}`, k: clamp01(this.n / 3) }; },
    pista: (f, d, a) => (d === t ? 'Un nodo más para Alta Mar' : a === t ? 'Alta Mar pierde un nodo' : null),
  }),
});
