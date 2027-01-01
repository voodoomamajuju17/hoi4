import { T, F, EMBISTE } from '../nucleo/datos.js';
import { HOJA, CASAS, libro, presta, suyos, enCaja } from '../nucleo/propio/ZJP.js';

/* Los tres faroles, con la misma forma que en el campo: redondo el de Sakaguchi, alto el de Akabane, cuadrado el de Kanemura. El papel (`papel`) es la vela: se vacía desde arriba, y en el cobro se pone rojo (mando/propio.css) */
const lampara = (color, papel, resto) => `<path class="papel" style="--papel:${color}" d="${papel}"/><path d="${resto}"/>`;
const FAROL = {
  sak: lampara('#f2502e', 'M7.5 6h9l4 4v5l-4 4h-9l-4-4v-5z', 'M9 4h6M12 1.5V4M7.5 6h9l4 4v5l-4 4h-9l-4-4v-5zM3.5 12.5h17M9 21h6'),
  kan: lampara('#2fbd72', 'M4.5 6.5h15v12h-15z', 'M12 1.5V4M3 6l2.5-2h13L21 6M4.5 6.5h15v12h-15zM12 6.5v12M4.5 12.5h15M3 21h18'),
  aka: lampara('#a56cf5', 'M8 5h8v14.5H8z', 'M9.5 2.5h5M12 1v1.5M8 5h8v14.5H8zM8 9.8h8M8 14.6h8M10 22h4'),
};
const CASA = { sak: 'Sakaguchi', kan: 'Kanemura', aka: 'Akabane' }, UNO = { obr: ['obrero', 'obreros'], exp: ['Explorador', 'Exploradores'], tan: ['Tanque', 'Tanques'], art: ['Artillería', 'Artillerías'], fus: ['Fusilero', 'Fusileros'], at: ['Antitanque', 'Antitanques'] };
const son = (L) => [...new Set(L)].map((k) => { const n = L.filter((q) => q === k).length; return `${n} ${UNO[k][+(n > 1)]}`; }), mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, num = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, '.');
/** Cuánto va, y cuánto es. A Akabane se le debe un pueblo, y no hay a medias. */
const va = (P, b, k) => { const X = libro(P, b, k); return k === 'aka' ? 'debe un pueblo' : `${num(Math.min(k === 'sak' ? enCaja(P, b) : X.van, X.pide))} de ${num(X.pide)}`; };
const PAGA = { sak: ($) => `Se paga con ${num($.pide)} de lo que sea, tocando de nuevo, en ${mm($.seg)}`, kan: ($) => `Se paga rompiendo cosas del otro por ${num($.pide)} en ${mm($.seg)}; obreros y cargueros valen la mitad`, aka: ($) => `Se paga sumando un pueblo${$.modo ? ' del otro' : ''} en ${mm($.seg)}` };
const siNo = (n) => `Si llegás, ${n === 1 ? 'se queda' : 'se quedan'} para siempre y esa Casa cierra ${mm(HOJA.cierra)}; si no, ${n === 1 ? 'se va' : 'se van'} y cierra ${mm(HOJA.falla)}`;
/** Cuántos segundos eran los de esa deuda, para la vela. */
const dura = (P, b, k) => (k === 'aka' ? HOJA.aka.seg[libro(P, b, k).modo] : HOJA[k].seg);
/** Un farol: qué da y qué pide; si se debe, cuánto va y la vela; en el cobro, lo que falta para que terminen. */
const farol = (k) => (P, b) => {
  const X = libro(P, b, k), debe = suyos(P, b, k).length; if (X.para > P.t) return { dice: 'Cobrando', reloj: X.para, de: HOJA.cobro, tono: 'mal', globo: `Vinieron a cobrar: los que se deben no tiran y se van caminando. Después cierra ${mm(HOJA.falla)}` };
  if (X.vence) { const listo = k === 'sak' && enCaja(P, b) >= X.pide; return { dice: listo ? `Pagar ${num(X.pide)}` : va(P, b, k), reloj: X.vence, de: dura(P, b, k), tono: listo ? 'bien' : X.vence - P.t < HOJA.avisa[0] + 0.5 ? 'mal' : '', globo: `${PAGA[k]({ pide: X.pide, seg: X.vence - P.t, modo: X.modo })}. ${siNo(debe)}` }; }
  const $ = presta(P, b, k); if (!$) return { dice: 'un pueblo', globo: 'Presta soldados para tomar un pueblo, y ahora no hay ninguno que se pueda' };
  const L = son($.gente); return { dice: L.length > 1 ? `${$.gente.length} ${k === 'aka' ? 'soldados' : 'máquinas'}` : L[0], pie: k === 'aka' ? 'pide un pueblo' : `pide ${num($.pide)}`, globo: `Presta ${L.join(' y ')}, y ${$.gente.length === 1 ? 'llega' : 'llegan'} ya. ${PAGA[k]($)}. ${siNo($.gente.length)}` };
};
const medio = (P, L, B) => (L.length ? { x: L.reduce((s, i) => s + P.x[i], 0) / L.length, z: L.reduce((s, i) => s + P.z[i], 0) / L.length } : { x: B.x, z: B.z });
const deCasas = (f) => Object.fromEntries(CASAS.flatMap((k) => Object.entries(f(CASA[k], k))));

/** El Shogunato: los astilleros que apagaron la radio y se quedaron con sus barcos. Diques, grúas, tres Casas y una deuda que nunca se termina de pagar.
 *  Qué es cada campo: ver src/facciones/index.js. */
export default {
  n: 'Shogunato', el: 'el Shogunato', largo: 'Shogunato de los Astilleros',
  quienes: 'Cada soldador es un soldado y cada grúa, una torre. La deuda se paga.',
  color: 0xb3203f, tinta: '#e3728a', tonos: ['#c93c5b', '#8f2b42', '#611f2e'],
  // la grúa pórtico del dique, maciza: con reticulado y gancho, en chico, parecía una letra
  escudo: { fondo: '#3a1019', filo: '#c93c5b', dibujo: '<g fill="#e3728a" stroke="none"><path d="M9.6 12.4h22.8V16H9.6z"/><path d="M11.5 15.5h3.5l2.5 13.7h-2.8l-1.5-8.1-1.5 8.1H8.9z"/><path d="M30.5 15.5H27l-2.5 13.7h2.8l1.5-8.1 1.5 8.1h2.8z"/><path d="M18.3 20.2h5.4v4.3h-5.4z"/></g><path stroke-width="1.5" d="M21 15.5v5"/>' },
  apodo: { fus: 'Fusil Tachi', at: 'Lanzador Yari', exp: 'Tanuki', tan: 'Komainu', nav: 'Tsubame', art: 'Raijin', bes: 'Mecha' },
  edificios: { cuartel: 'Armería de Sendai', fabrica: 'Kaze Motors', pista: 'Tsubame Aero', arsenal: 'Kurogane Jūkō', canon: 'Raijin Hōjutsu' },
  automata: false,

  // con las reglas de cada una: lo que rueda, y las tres Casas. Habla siempre el que lleva el Libro del Giri: nunca amenaza, recuerda
  tarjeta: [
    'Lo que rueda corre y aguanta más, y tres Casas le prestan gente.',
    'El Tanque anda 15 % más rápido, y aguanta 1.265 y no 1.150. Con W, J y L llegan ya obreros, máquinas o soldados: se pagan juntando, rompiendo o con un pueblo. Si no llega a tiempo, se van.',
    'Se le gana con Antitanques plantados. Lo que rompas de lo prestado te paga; y cuando una Casa cobra, esa gente se va de espaldas: ahí se entra.',
  ],
  unica: 'Ashigaru: no tira, embiste. Con 15 metros de carrera pega como pocos.',
  voz: { todas: 'Tadashi Mori', gesto: 'Sakaguchi', maquinas: 'Kanemura', soldados: 'Akabane', sale_bes: 'El piloto' },
  lema: 'La deuda se paga. Con acero o con sangre.',
  avisos: {
    prestasak: { mio: 'Sakaguchi prestó {n} obreros: son {pide}', tono: 'bien', va: false }, prestakan: { mio: 'Kanemura prestó lo suyo: hay que romper por {pide}', tono: 'bien', va: false }, prestaaka: { mio: 'Akabane prestó soldados: quiere un pueblo', tono: 'bien', va: false },
    // a los 30 s, al que debe se lo dice Mori por la radio, y no se repite acá
    ...deCasas((n, k) => ({
      [`salda${k}`]: { mio: `${n}: deuda saldada, y se quedan`, tono: 'bien', va: false, frase: `salda${k}` },
      [`falta30${k}`]: { suyo: `En 30 segundos ${n} le viene a cobrar al Shogunato`, tono: 'ambar', va: false, frase: `falta${k}` },
      [`falta10${k}`]: { mio: `${n} ya está en la puerta: diez segundos`, suyo: `Diez segundos, y ${n} le cobra al Shogunato`, tono: 'ambar', va: false },
      [`cobra${k}`]: { mio: `${n} vino a cobrar: lo que se debe se va`, suyo: `${n} le cobra al Shogunato: esa gente no tira. ¡Entrale!`, tono: 'mal' },
      [`lleva${k}`]: { mio: `${n} se llevó lo suyo, y cierra ${mm(HOJA.falla)}`, tono: 'ambar', va: false },
    })),
    rompio: { suyo: 'Rompiste algo prestado: +{n} de {h}', tono: 'bien', va: false },
  },
  propio: {
    modelos: [],   // sólo piezas sueltas (la percha, los faroles): ningún edificio propio
    verbo: { v: 'pide', k: 'sak', n: CASA.sak, forma: 'ya', quien: null, dibujo: FAROL.sak, ayuda: 'Presta 4 obreros; tocando de nuevo se le paga', lee: farol('sak'), arma: (P, b) => { const { vence } = libro(P, b, 'sak'); return vence && vence - P.t < HOJA.sak.seg - 3 ? { v: 'paga' } : null; },   // recién a los tres segundos: con dos toques seguidos al empezar se iba la caja entera
      consejo: (P, b) => (P.t > 8 && !libro(P, b, 'sak').veces && P.puede(b, { q: 'propio', v: 'pide', k: 'sak' }) === '' ? `Con la W, Sakaguchi te presta ${presta(P, b, 'sak').gente.length} obreros ya. Si juntás ${presta(P, b, 'sak').pide} en ${mm(HOJA.sak.seg)} y la tocás de nuevo, se quedan; si no, se van.` : null) },
    otros: [
      { v: 'pide', k: 'kan', n: CASA.kan, forma: 'ya', quien: null, dibujo: FAROL.kan, frase: 'maquinas', ayuda: 'Presta máquinas; se le paga rompiendo cosas del otro', lee: farol('kan') },
      { v: 'pide', k: 'aka', n: CASA.aka, forma: 'ya', quien: null, dibujo: FAROL.aka, frase: 'soldados', ayuda: 'Presta soldados; se le paga con un pueblo', lee: farol('aka') },
    ],
    ajenas: (P, b) => [...CASAS].reverse().map((k) => { const X = libro(P, b, k), L = suyos(P, b, k), cobra = X.para > P.t; return { n: CASA[k], dibujo: FAROL[k], de: cobra ? HOJA.cobro : dura(P, b, k), dice: cobra ? '' : X.vence ? (k === 'aka' ? 'Pueblo' : num(X.pide - (k === 'kan' ? Math.min(X.pide, X.van) : 0))) : '', reloj: cobra ? X.para : X.vence || undefined, tono: cobra ? 'mal' : '', globo: { sak: 'Lo que le tiene que pagar por los obreros, y en cuánto', kan: 'Lo que le falta romper por las máquinas, y en cuánto', aka: 'Si le debe un pueblo, y en cuánto' }[k], ids: L, ...medio(P, L, P.mapa.bases[b]) }; }),
    unidades: ['ash'],   // las que ya tienen modelo, public/unidades/ZJP_ash.json
    cosas: { obr: { apodo: () => 'Soldador' }, ash: { n: 'Ashigaru', pl: 'Ashigaru', tecla: 'U', dice: 'No tira: embiste', mas: 'Pega según la velocidad con que choca: dale 15 metros de carrera. Embiste una vez cada 9 segundos. A la gente a pie casi no le hace nada, y a las Naves no llega.', gana: 'explorador y artillería', pierde: 'antitanque y tanque', contra: 'Tiene un Ashigaru, que embiste. Que no agarre carrera: los Antitanques lo paran antes de que llegue.',
      campo: { talle: { r: 2.4, alto: 5.2, barra: 3.4, celdas: 6 }, cuerpo: { huella: -1, ma: 1.7, ml: 1.3, alto: 2.6, tam: 0.9 }, motor: 'fus', tiro: 'propio' },
      consejo: (P, b) => { const e = P.edis[b].find((q) => P.tipo[q] === T.fabrica && P.obra[q] >= 1), $ = P.ley[b].cosa(P, b, 'ash')?.$, r = P.eco[b].r; return e !== undefined && $ && P.eco[b].et >= 2 && !P.eco[b].hechas.ash && r.c >= $.c && r.h >= $.h && r.l >= $.l ? `Ya podés sacar un Ashigaru: con la Fábrica elegida, la U. No tira, embiste: mandalo de lejos contra Exploradores, Artillería o un Nido, y nunca de frente a los Antitanques.` : null; } } },
    /** Lo que dice su ficha: si puede embestir, o cuánto le falta. */
    como: (P, i) => (P.tipo[i] !== T.ash ? '' : P.cd[i] > 0 ? `Toma aire: ${Math.ceil(P.cd[i])} s` : Math.min(P.v[i], P.vel[i]) > EMBISTE.desde + 2 ? 'Viene lanzado' : ''),
    frases: { sale_bes: ['¡Mecha, de pie!'], perdida: ['Uno no volvió.'], perdido: ['Primero, pagarles a las viudas.', 'Nos arriaron el estandarte.'], victoria: ['Desde hoy, los astilleros responden a mí. — Kaede Mori, la Shōgun'], derrota: ['No volvió ninguno.'] },
    // fierro de astillero. Prestan: dos planchas que se apoyan y el farol que sube. Se salda: el sello, y una campanita. Quedan pocos segundos: la misma campanita, sola y seca. Cobran: cae la compuerta, y un fierro largo que baja
    sonidos: {
      presta: { db: -15, dur: 0.9, eco: 0.25, toca: [['golpe', 0, { f: 92, dur: 0.1, nivel: 0.45 }], ['chapa', 0, { partes: [{ f: 310, q: 16, g: 0.3, decay: 0.18 }, { f: 820, q: 20, g: 0.12, decay: 0.12 }] }], ['chapa', 0.16, { partes: [{ f: 392, q: 18, g: 0.28, decay: 0.2 }, { f: 1040, q: 22, g: 0.1, decay: 0.12 }] }], ['soplo', 0.24, { f0: 500, f1: 1500, q: 1.1, nivel: 0.16, ataque: 0.05, dur: 0.22 }], ['nota', 0.28, { tipo: 'triangle', f: 440, f1: 587, nivel: 0.2, ataque: 0.04, dur: 0.34 }]] },
      salda: { db: -15, dur: 1.5, eco: 0.35, toca: [['soplo', 0, { f0: 2400, f1: 900, q: 0.6, nivel: 0.24, ataque: 0.01, dur: 0.12 }], ['golpe', 0.12, { f: 130, dur: 0.09, nivel: 0.55 }], ['chapa', 0.3, { partes: [{ f: 880, q: 90, g: 0.2, decay: 1 }, { f: 1330, q: 90, g: 0.12, decay: 0.7 }] }], ['chapa', 0.44, { partes: [{ f: 1320, q: 90, g: 0.18, decay: 1 }, { f: 1990, q: 90, g: 0.08, decay: 0.6 }] }]] },
      falta: { db: -18, dur: 1, eco: 0.3, toca: [['chapa', 0, { partes: [{ f: 1175, q: 80, g: 0.22, decay: 0.7 }, { f: 1770, q: 80, g: 0.09, decay: 0.4 }] }], ['chapa', 0.24, { partes: [{ f: 1175, q: 60, g: 0.14, decay: 0.4 }] }]] },
      cobra: { db: -9, dur: 2.6, eco: 0.5, toca: [['soplo', 0, { color: 'brown', f0: 300, f1: 1100, q: 0.7, nivel: 0.3, ataque: 0.16, dur: 0.22 }], ['golpe', 0.2, { f: 46, dur: 0.5, nivel: 0.8 }], ['chapa', 0.2, { partes: [{ f: 98, q: 30, g: 0.5, decay: 1.4 }, { f: 233, q: 34, g: 0.34, decay: 1 }, { f: 612, q: 30, g: 0.16, decay: 0.5 }], roce: 0.012 }], ['nota', 0.26, { tipo: 'sawtooth', f: 220, f1: 147, nivel: 0.16, ataque: 0.05, dur: 1.5, corte: 700 }], ['golpe', 0.95, { f: 42, dur: 0.4, nivel: 0.55 }], ['chapa', 0.95, { partes: [{ f: 87, q: 30, g: 0.36, decay: 1.2 }, { f: 207, q: 34, g: 0.22, decay: 0.8 }], roce: 0.012 }]] },
    },
    final: (P, b) => { const s = (q) => CASAS.reduce((n, k) => n + libro(P, b, k)[q], 0); return [['Deudas saldadas', `${s('cumplio')} de ${s('cumplio') + s('fallo')}`], ['Vinieron a cobrar', s('fallo')]]; },
    no: {
      debe: ['A esa Casa todavía se le debe: faltan {n} s', 'Ya se le debe'], cobran: ['Están cobrando: {n} s', 'Cobrando'], sobre: ['Al sobre le faltan {faltan}', 'Faltan {faltan}'], sinpueblo: ['No hay ningún pueblo que se pueda tomar', 'No hay cuál'], puerta: ['No hay por dónde salir', 'Sin salida'],
      manda: ['Les vinieron a cobrar: no hacen caso por {n} s', 'Cobrando'], espera: ['Esa Casa no presta todavía: {n} s', 'Cerrado'],
    },
  },

  // cómo suena: dos golpes de metal que caen; los tiros, secos y con más cuerpo
  timbre: {
    radio: { onda: 'triangle', nota: 440, aire: 0.6, brillo: 0.05 },
    elige: [[0, 1.5], [0.1, 1]], mover: [[0, 1], [0.09, 1.067], [0.18, 1.5]], atacar: [[0, 1.6], [0.07, 1.5], [0.14, 2]],
    tiro: { de: 'seco', tono: 0.9, cola: 1.1 },
  },

  // salen de la radio del shooter y de las crónicas del mod: la Casa, la deuda y el astillero. Lo que no está acá lo dice la frase neutra de vista/son/frases.js
  frases: {
    arranca: ['Nadie se olvida de lo que debe. Yo me ocupo.'], gesto: ['El sobre de Sakaguchi, si es tan amable.'], maquinas: ['Construimos para el que pague.'], soldados: ['Vienen de Sendai. No improvisan.'],
    ...deCasas((n, k) => ({ [`salda${k}`]: [`Con ${n}, la deuda está saldada.`], [`falta${k}`]: [`Disculpe que lo moleste: a ${n} le quedan treinta segundos de paciencia.`] })),
    mal: ['Los cuarteles de Sendai no contestan.', 'La deuda se paga de pie.'],
    elige: ['A su lado.', 'Soldado y soldador.', 'La Casa me manda.', 'De pie.', 'El acero recuerda.'],
    mover: ['Sigo mi camino.', 'Lo sigo.', 'Sin ruido.', 'La Casa avanza.'],
    atacar: ['Será cortado.', 'Ya eligió su final.', 'Un solo golpe.', 'La deuda se cobra hoy.'],
    avanzar: ['Tres turnos, un solo paso.', 'Se avanza en fila.'],
    parar: ['Quieto como casco en seco.', 'El silencio también es una orden.'],
    guardia: ['Aquí se planta el estandarte.', 'Cada grúa es una torre.'],
    dispersar: ['Como la viruta.', 'Cada uno a su dique.'],
    atacan: ['¡Me alcanzaron!', '¡Aguanta la armadura!'],
    perdida: ['Uno saldó su deuda.', 'Primero, pagarles a las viudas.'],
    llega: ['Aquí estoy.', 'El camino terminó.'],
    nohaypaso: ['El camino está cerrado.'],
    juntar: ['Para la Casa.', 'El astillero lo pide.'],
    construir: ['Primero la quilla.', 'Se levanta para que dure.'],
    ayudar: ['De pie. Todavía no es la hora.', 'Un cordón más y sale.'],
    reunion: ['Que esperen bajo el estandarte.'],
    producir: ['El soplete está prendido.', 'La Casa llama a otro.'],
    campana: ['¡Todos al dique!', '¡Cierren las compuertas!'],
    trueque: ['Queda en deuda mi Casa.', 'Trato entre casas.'],
    levantado: ['La última plancha está puesta.', 'Tiene techo. Ya es nuestra.'],
    sale: ['Sale del astillero.', 'Recibió su armadura.'],
    etapa: ['Se abre otro dique.', 'La Casa creció.'],
    mejora: ['La soldadura quedó mejor.', 'Otra plancha, mejor templada.'],
    plata: ['Con eso no prende la forja.', 'La Casa no tiene con qué.'],
    cupo: ['No hay techo para más.', 'Faltan casas.'],
    base: ['¡Fuego en los diques!', '¡Golpean nuestra puerta!'],
    obreros: ['¡Atacan a los del astillero!', '¡Los nuestros no tienen fusil!'],
    agotado: ['No queda nada que sacar.', 'La veta se cerró.'],
    sintrabajo: ['Hay manos quietas en la Casa.'],
    pueblo: ['El pueblo aceptó el estandarte.', 'Otro pueblo en deuda con la Casa.'],
    perdido: ['Nos arriaron el estandarte.', 'Un pueblo se pasó a otra Casa.'],
    dominio: ['Cinco pueblos, un solo estandarte. A resistir.'],
    victoria: ['Desde hoy, los astilleros responden a mí.', 'La deuda está saldada.'],
    derrota: ['No volvió ninguno.', 'La Casa cayó de pie.'],
    tipos: {
      fus: { elige: ['Dormí con la armadura puesta.', 'Fusil y soplete.'] },
      at: { elige: ['El largo está cargado.', 'Mi lanza rompe acero.'], atacar: ['A la juntura de la coraza.'] },
      exp: { elige: ['Tanuki. Nadie nos oyó.', 'Miro, y no me ven.'], mover: ['Por la sombra.'], atacar: ['Un corte y me voy.'] },
      tan: { elige: ['Komainu. Cuido la compuerta.', 'La frente baja.'], mover: ['Pesa, pero llega.'], atacar: ['Que venga a romperse acá.'] },
      art: { elige: ['Raijin despierta.', 'El tambor está tenso.'], atacar: ['Habla el trueno.'] },
      ash: { elige: ['Primero la lanza, después yo.', 'Con carrera, lo que quieras.'], mover: ['Paso corto, y pesado.'], atacar: ['¡Lanza abajo!', 'Que alguien abra la puerta. Yo.'] },
      nav: { elige: ['Tsubame en el aire.', 'Alas quietas, ojos abiertos.'], mover: ['Vuelo bajo.'], atacar: ['Caigo derecho.'] },
      obr: { elige: ['Mis manos son de la Casa.', 'Maestro del astillero.'], mover: ['Llevo las herramientas.'], juntar: ['Cargo lo que haga falta.'], construir: ['Cada plancha en su lugar.'] },
      bes: { elige: ['¡Mecha, de pie!', 'Decían que era una grúa.'], mover: ['Tiemble el suelo.'], atacar: ['Hablan los dos truenos.'] },
    },
  },
};
