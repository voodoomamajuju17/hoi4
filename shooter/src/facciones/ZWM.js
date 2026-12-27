import { derivar, pueblo } from './derivar.js';
import { EFE } from './EFE.js';

/** El Néyed: caras tapadas, camiones que el resto del mundo daba por chatarra y una tormenta que siempre les sopla a favor. */
const CADA = 72, DURA = 20;
export const ZWM = derivar(EFE, pueblo({
  id: 'ZWM', name: 'El Néyed', short: 'ZWM', pais: 'el Néyed', gente: 'Los jinetes del Néyed', lema: 'Pelean con la tormenta de arena a la espalda: cuando se levanta, el rival ve poco y apunta peor.',
  color: '#c9a46a', hud: '#ecd09a', claro: '#f5dfb4', oscuro: '#6f4d1c', fondo: '#3b2e1e', acento: '#d8b47a', boton: ['#d8b47a', '#171005'], luz: 0xffcf8a,
  dibujo: '<path d="M8 32l9-13 5 7 4-5 8 11M27 12a5 5 0 1 0 3 8 6 6 0 0 1-3-8"/>', insignia: { galon: 'v', pieza: 'sol' }, voz: 9,
  trato: '', nombres: ['Al-Harbi', 'Haddad', 'Kamali', 'Al-Obeidi', 'Khoury', 'Al-Hashimi', 'Mazrui', 'Farsi', 'Nasser', 'Zahra', 'Rahimi', 'Darwish', 'Saadi', 'Tabrizi', 'Qasim', 'Bakr', 'Mansour', 'Diallo', 'Cissé', 'Sultani', 'Hamdan'],
  vehiculos: ['Pozo Negro', 'Yamal', 'Buitre comprado', 'Halcón comprado', 'Ametralladora de Caravana', 'Antiaéreo Alminar', 'Obús del Oasis'],
  armas: ['del Oasis', 'del Emir', 'de Caravana', 'de Zoco', 'del Chacal', 'del Pozo', 'de la Duna', 'del Camello', 'Halconera', 'de Medianoche', 'del Rub al-Jali', 'Escorpión', 'Langosta', 'Simún', 'Media Luna', 'Damasco', 'Avispa'],
  rangos: ['Aguatero', 'Camellero', 'Jinete', 'Guía', 'Guía viejo', 'Rastreador', 'Jefe de caravana', 'Caíd menor', 'Caíd', 'Caíd mayor', 'Sardar', 'Jefe de oasis', 'Jeque', 'Emir de campo', 'Emir de los Ejércitos', 'Señor de los Pozos'],
  radio: {
    sigue: ['Seguimos tu huella.', 'Detrás tuyo, sin luces.', 'Vamos con vos.'], punto: ['A {x}, por las dunas.', 'La caravana va a {x}.'], defiende: ['{x} tiene agua. No se entrega.', 'Aguantamos {x}.'],
    aca: ['Acampamos acá.', 'Buen lugar para esperar.', 'Quietos y tapados.'], ataca: ['A ese lo tapa la arena.', 'Lo tengo.', 'Todos sobre {x}.'], sube: ['Arriba, que hay nafta.', 'Subimos.'], baja: ['Bajamos.', 'Sigo a pie.'], libre: ['Cada uno a su pozo.', 'El desierto nos conoce.'],
    abatido: ['Lo tapó la duna.', 'Uno menos.', 'Ese no toma más agua.'], cae: ['¡Me dieron!', '¡Hermanos, caí!'], voy: ['¡Aguantá, voy!', '¡Ya llego!'], arriba: ['Arriba, tomá agua.', 'Listo, seguí.'], gracias: ['Te debo una cantimplora.', 'Gracias, hermano.'], muerto: ['La arena se quedó con {x}.'], vuelve: ['Volví con la caravana.', 'Presente.'], nadie: ['No llego, no hay reparo.'], artilleria: ['Tiembla el oasis. Cuerpo a tierra.'],
  },
  soldado: { luz: 0xffd090, tono: [1.12, 1.1, 1.06], tejido: 1 }, aire: { luz: 0xffd9a0 }, avion: 'misiles', armonico: 0.75,
  piezas: {
    tanque: { casco: 'hull', resorte: [52, 7, 1.1], gira: ['mg', 0.7, 0.29], art: ['mg', 'mg', ['muzzle_mg'], ['mg', 0, 0.62, 0.62]], mira: ['canon', 0.55, 0.45, -0.4], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.3, 0.1, -1.2]], rueda: 'rueda_D0' },
    explorador: { casco: 'hull', resorte: [85, 8, 1.4], ruedas: [['eje_D0', 1], ['eje_I0', 1], ['eje_D1', 0], ['eje_I1', 0], ['eje_D2', 0], ['eje_I2', 0]], mira: ['arma', 0, 0.72, 0.4], torre: 'arma', canon: 'arma', boca: ['muzzle_a', 'muzzle_b'], coax: ['muzzle_a', 'muzzle_b'], rueda: 'eje_D0' },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.05], giros: { torre: [0.02, 1, 0.04], canon: [-0.12, 0, 0] }, cajas: [[0, 0, 3.2, 1.6, 6.3], [0, 0, 2, 2.3, 2.6]] },
    explorador: { y: -0.18, inclina: [0.03, 0.09], giros: { arma: [-0.3, 2, 0] }, cajas: [[0, 0, 1.9, 2, 5.2]] },
    nave: { y: 0.55, inclina: [-0.08, 0.2], giros: {}, cajas: [[0, 0, 1.9, 1.4, 7.4]] },
  },
  /** La tormenta: se levanta cada tanto y dura veinte segundos. Ellos pelean igual, con la cara tapada. */
  sistema: (war, t) => ({
    prox: 34, hasta: -1, k: 0, get sopla() { return this.hasta > war.time; },
    estorba() { return this.sopla ? 0.24 : 0; }, tapa() { return this.k * 0.42; },
    paso(dt) {
      if (war.sab) return; const S = this.sopla;
      if (!S && war.time > this.prox - 4 && !this.aviso) { this.aviso = true; war.anuncia(t, 'Se levanta el viento', war.me.team === t ? 'La tormenta viene de nuestro lado' : 'Se te viene encima una tormenta de arena'); }
      if (!S && war.time > this.prox) { this.hasta = war.time + DURA; this.prox = war.time + CADA; this.aviso = false; }
      const era = this.k; this.k += ((S ? 1 : 0) - this.k) * Math.min(1, dt * 0.8); if (Math.abs(this.k - era) > 1e-4 || S) war.world.tormentaArena?.(this.k < 0.01 ? 0 : this.k * (war.me.team === t ? 0.5 : 1));
    },
    barra() { const s = this.hasta - war.time; return s > 0 ? { texto: `Tormenta ${Math.ceil(s)} s`, k: s / DURA, alerta: true } : { texto: `Viento en ${Math.max(0, Math.ceil(this.prox - war.time))} s`, k: 1 - Math.min(1, (this.prox - war.time) / CADA) }; },
  }),
}, { tela: 0x2f3a66, chapa: 0xf2d7a4 }));
