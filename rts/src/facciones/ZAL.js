import { F, T, UNI } from '../nucleo/datos.js';
import { enTregua } from '../nucleo/propio/reglas.js';
import { HOJA, aEsa, arribaDe, bastan, cuantos, cuidan, noSeTrepa, raya, rompen, van, zanjas } from '../nucleo/propio/ZAL.js';

/* Los dibujos de sus botones: el martillo del escudo, sobre una chapa; y la zanja con la tierra a los lados y uno agachado adentro */
export const MARTILLO = '<path d="M12.500 7.500v8M6.500 3.500h9l3 2-3 2h-9z"/><path d="M3 19.500h18M6 16.500l12 0M7.500 19.500v1.500M16.500 19.500v1.500"/>', ZANJA = '<path d="M1.500 9.500H5L7 20.500h10L19 9.500h3.500M5 9.500 3.500 7M19 9.500 20.500 7"/><circle cx="12" cy="8" r="3"/><path d="M8.500 20.500v-4c0-4.500 7-4.500 7 0v4"/>';
const obrero = (P, i) => P.tipo[i] === T.obr, zapa = (P, i) => P.tipo[i] === T.tej, reloj = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`, num = (n) => String(Math.round(n)).replace('.', ',');
/** Lo que va al lado del martillo cuando apunta a una máquina: cuántos van a llegar y en cuánto la rompen. */
function dice(P, b, o, no) {
  if (no || !(o.blanco >= 0)) return no ? '' : 'Marcá una máquina de ellos'; const m = o.blanco, ya = aEsa(P, b, m).length, L = (o.ids ?? []).filter((i) => obrero(P, i) && P.oficio[i] !== 5), n = Math.min(HOJA.entran, ya + Math.min(L.length, cuantos(P, b) - van(P, b).length)), hacen = bastan(P, m);
  if (n < hacen) return `Van ${n}: para pararla hacen falta ${hacen}`; const c = cuidan(P, b, m); return `La rompen en ${reloj(rompen(P, m, n))}${c > 1 ? `, pero tiene ${c} a pie al lado que los bajan` : ''}`;
}
/** La máquina suelta que tus obreros tienen a mano, o -1: para el consejo. */
function suelta(P, b) {
  if (enTregua(P) || van(P, b).length) return -1; const W = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (obrero(P, i) && !P.fuera[i]) W.push(i); } if (W.length < 8) return -1;
  for (let a = 0; a < P.cuantas[1 - b]; a++) { const m = P.lista[1 - b][a]; if (!noSeTrepa(P, b, m) && Math.abs(P.vel[m]) < 2 && W.filter((i) => (P.x[i] - P.x[m]) ** 2 + (P.z[i] - P.z[m]) ** 2 < 3600).length >= 4 && cuidan(P, b, m) < 2) return m; } return -1;
}

/** Albión: obreros de taller, remaches y martillos. Máquinas, sí; pero mecánicas, armadas a mano y con uno de ellos adentro.
 *  Qué es cada campo: ver src/facciones/index.js. */
export default {
  n: 'Albión', el: 'Albión', largo: 'República Obrera de Albión',
  quienes: 'Gente de taller. Las máquinas, sí; pero con uno de ellos adentro.',
  color: 0x6db4ff, tinta: '#e6f1ff', tonos: ['#acd2f6', '#7a96b1', '#4b5f73'],
  escudo: { fondo: '#1c3558', filo: '#acd2f6', dibujo: '<path d="M21 17v16M12.5 9.5H27l3.5 3.8-3.5 3.7H12.5z"/>' },
  apodo: { fus: 'Fusil Arco Largo', at: 'Lanzador Pica', exp: 'Terrier', tan: 'Mastín', nav: 'Vencejo', art: 'Penino', bes: 'Percherón' },
  edificios: { centro: 'Parlamento Obrero', cuartel: 'Sheffield Gunsmiths’ Guild', fabrica: 'Clyde & Mersey Motor Carriage', pista: 'Albion Aerial Company', arsenal: 'Brunel & Hale Ironworks', canon: 'Woolwich Ordnance' },
  automata: false,
  tarjeta: [
    'Su gente a pie aguanta 20 % más, y sus obreros van y vuelven más rápido.',
    'Con obreros elegidos y la W, marcás una máquina y se le suben: con tres arriba no anda ni tira, y la rompen a martillazos. El Fusilero tiene 218 de vida y no 182; el obrero anda a 5,4 m/s y no a 4,6.',
    'Se le gana con Artillería, y con Tanques que no vayan solos: cuatro a pie bajan a los que se trepan, y a la que se mueve no la alcanzan.',
  ],
  unica: 'Tejón: cava trincheras que quedan, para doce a pie.',
  lema: 'Traigan martillos. No traigan fuego: los edificios son nuestros.',
  voz: { gesto: 'Las Brigadas del Martillo', gesto2: 'Las Brigadas del Martillo', arriba: 'Las Brigadas del Martillo', rota: 'Las Brigadas del Martillo', todas: 'La delegada del taller' },
  avisos: {
    vienen: { suyo: 'Se le vienen a trepar {n} a una máquina: movela, o gente a pie', tono: 'ambar' },
    arriba: { mio: 'Están arriba: en {n} segundos la rompen', suyo: 'Se te treparon: en {n} s la rompen. ¡Mandá gente a pie!', tono: ['bien', 'mal'], frase: 'arriba' },
    falta: { mio: 'Hay dos arriba y falta uno', tono: 'ambar' },
    faltan: { mio: 'Arriba hay {n}: para pararla hacen falta {de}', tono: 'ambar' },
    rota: { mio: 'La rompieron a martillazos: vuelven a lo suyo', suyo: 'Te rompieron una máquina a martillazos', tono: ['bien', 'mal'], frase: 'rota' },
    sefue: { mio: 'Se les fue: a la que se mueve no la alcanzan', tono: 'ambar' },
    cavo: { mio: 'Trinchera lista, {n} de 3: tapa a la gente a pie que espera', tono: 'bien', frase: 'cavo' },
    nocava: { mio: 'Ahí ya no se puede cavar', tono: 'ambar' },
  },
  // lo que sólo se ve con las reglas de cada una: qué va en cada campo, en src/facciones/index.js. Lo que se dibuja en el campo, en src/vista/propio/ZAL.js
  propio: {
    verbo: {
      v: 'trepar', n: 'Treparse', forma: 'punto', quien: 'obreros', elegi: 'Elegí obreros', dibujo: MARTILLO, fijos: ['muchos'], dice, como: 'Clic en una máquina de ellos',
      ayuda: `Tus obreros se le suben a esa máquina: con ${HOJA.bastan} arriba no anda ni tira, y la rompen a martillazos. La Bestia pide ${HOJA.bestia}. A Naves, barcos y edificios, no`,
      consejo: (P, b) => { const m = suelta(P, b); return m < 0 ? null : `Hay ${P.tipo[m] === T.art || P.tipo[m] === T.bes ? 'una' : 'un'} ${UNI[Object.keys(T).find((k) => T[k] === P.tipo[m])]?.n ?? 'máquina'} sin gente a pie, cerca de tus obreros. Elegí cuatro o más, W, y un clic encima: se le suben, no anda más y se rompe.`; },
    },
    otros: [{
      v: 'trinchera', n: 'Trinchera', forma: 'linea', ancho: HOJA.ancho, quien: zapa, elegi: 'Elegí un Tejón', dibujo: ZANJA, frase: 'propio',
      ayuda: `Apretá y arrastrá, de ${HOJA.corto} a ${HOJA.largo} metros: el Tejón la cava andando, y queda. A la gente quieta adentro, de quien sea, le entra 30 % menos de cada tiro. Van ${HOJA.zanjas}: la que sigue borra la más vieja`,
      dice: (P, b, o, no) => { if (no) return ''; const L = raya(o), n = zanjas(P, b).length; return `${num(L.d)} m, ${num((L.d / HOJA.largo) * HOJA.cava)} s${n >= HOJA.zanjas ? '. Borra la más vieja' : ''}`; },
    }],
    clic: [{ v: 'trepar', cuando: (P, b, ids, blanco) => blanco >= 0 && P.bando[blanco] === 1 - b && ids.length > 0 && ids.every((i) => obrero(P, i)) && !noSeTrepa(P, b, blanco), dice }],
    cuenta: {
      n: 'Trepados', dibujo: MARTILLO, dice: 'Los que están arriba de una máquina o corren a treparse, y cuántos pueden a la vez. Suben con la etapa',
      lee: (P, b) => { const V = van(P, b), n = V.length, de = cuantos(P, b), M = [...new Set(V.filter((q) => q.n).map((q) => q.m))].filter((m) => P.vivo[m] && arribaDe(P, b, m) >= bastan(P, m)); return { v: n, de, parte: de ? n / de : 0, tono: n ? 'bien' : '', dice: M.length ? `la rompen en ${reloj(Math.min(...M.map((m) => rompen(P, m, arribaDe(P, b, m)))))}` : n ? 'yendo' : enTregua(P) ? 'en tregua, no' : 'nadie arriba' }; },
    },
    pisos: { zanja: { tapa: 'en la trinchera' } },
    unidades: ['tej'],   // las que ya tienen modelo, public/unidades/ZAL_tej.json
    como: (P, i) => { const X = P.propio[P.bando[i]]; if (obrero(P, i)) return P.oficio[i] === 5 && P.encima[i] ? 'Martillando' : X.van?.some((q) => q.i === i) ? 'Va a treparse' : ''; const q = zapa(P, i) && X.cavan?.find((w) => w.i === i); return q ? (q.e === 2 ? 'Cavando' : 'Va a cavar') : ''; },
    ojo: (P, b, ids, x, z) => { if (enTregua(P) || !ids.length || ids.length > 8 || !ids.every((i) => F.clase[P.tipo[i]] === 1)) return ''; let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (obrero(P, i) && !P.fuera[i] && P.visto[i] > 0 && (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2 < 1600) n++; } return n >= HOJA.bastan ? 'Ahí hay obreros que se trepan: que vaya gente a pie' : ''; },
    final: (P, b) => { const X = P.propio[b]; return [['Máquinas rotas a martillo', X.rotas ?? 0], ['Obreros que no volvieron', X.caen ?? 0], ['Trincheras', X.cavadas ?? 0]]; },
    cosas: {
      tej: {
        n: 'Tejón', pl: 'Tejones', tecla: 'U', dice: 'Cava trincheras', mas: 'Con la J, apretás y arrastrás: en 20 segundos deja una trinchera de 24 metros, para doce a pie. Al que se queda quieto adentro, sea de quien sea, le entra 30 % menos de cada tiro. Van tres: la cuarta borra la más vieja.',
        contra: 'Tiene un Tejón, que cava trincheras. Sirven a los dos: si la tomás, cubre a los tuyos. La Artillería y las Naves le pegan igual al que está adentro.',
        consejo: (P, b) => (P.eco[b].et >= 2 && P.pueblos.some((p) => P.bando[p] === b) && !P.eco[b].hechas.tej ? 'Un Tejón cava una trinchera adelante de tu pueblo, y la gente que espera adentro aguanta más. Sale de la Fábrica, con la U; después, J y arrastrás.' : null),
        campo: { como: 'exp', cuerpo: { oruga: true }, radio: ['exp', 0.9], motor: 'tan', tiro: 'ametralla' },
      },
    },
    frases: { sale_tej: ['La pala adelante, y a cavar.', 'Tejón afuera. ¿Dónde rompemos el piso?'] },
    // lo que se oye, los dos: los que saltan arriba de la chapa; el motor que se frena de golpe, con los hierros trabados; el blindaje que cede; y la pala que entra en la tierra
    sonidos: {
      sube: { db: -12, dur: 0.7, eco: 0.2, toca: [['chapa', 0, { partes: [{ f: 330, q: 14, g: 0.5, decay: 0.1 }, { f: 820, q: 18, g: 0.25, decay: 0.08 }] }], ['golpe', 0, { f: 95, dur: 0.09, nivel: 0.5 }], ['chapa', 0.16, { partes: [{ f: 290, q: 14, g: 0.45, decay: 0.1 }, { f: 760, q: 18, g: 0.2, decay: 0.08 }] }]] },
      traba: { db: -9, dur: 1.5, eco: 0.3, toca: [['nota', 0, { tipo: 'sawtooth', f: 210, f1: 58, nivel: 0.3, ataque: 0.01, dur: 0.55, corte: 1100 }], ['chapa', 0.1, { partes: [{ f: 1240, q: 40, g: 0.2, decay: 0.35 }, { f: 1870, q: 45, g: 0.14, decay: 0.3 }] }], ['chapa', 0.5, { partes: [{ f: 240, q: 12, g: 0.6, decay: 0.22 }, { f: 610, q: 20, g: 0.3, decay: 0.2 }] }], ['golpe', 0.5, { f: 60, dur: 0.2, nivel: 0.6 }], ['soplo', 0.55, { f0: 2600, f1: 700, q: 0.8, nivel: 0.2, ataque: 0.02, dur: 0.7 }]] },
      rompe: { db: -7, dur: 1.4, eco: 0.35, toca: [['chapa', 0, { partes: [{ f: 180, q: 10, g: 0.7, decay: 0.3 }, { f: 470, q: 16, g: 0.4, decay: 0.35 }, { f: 1130, q: 30, g: 0.16, decay: 0.5 }] }], ['golpe', 0, { f: 52, dur: 0.35, nivel: 0.7 }], ['chapa', 0.28, { partes: [{ f: 880, q: 30, g: 0.2, decay: 0.3 }, { f: 1410, q: 30, g: 0.12, decay: 0.25 }] }], ['chapa', 0.5, { partes: [{ f: 990, q: 30, g: 0.12, decay: 0.3 }] }]] },
      pala: { db: -15, dur: 0.8, eco: 0.1, toca: [['soplo', 0, { color: 'brown', f0: 900, f1: 220, q: 0.7, nivel: 0.5, ataque: 0.03, dur: 0.45 }], ['golpe', 0.02, { f: 70, dur: 0.14, nivel: 0.35 }]] },
    },
    no: {
      sinmaquina: ['Marcá una máquina de ellos', 'Una máquina'], propia: ['Ésa es tuya', 'Es tuya'], edificio: ['A los edificios no: son nuestros', 'Edificio no'], vuela: ['A ésa no se trepa: vuela', 'Vuela'], barco: ['A los barcos no se trepa', 'Barco no'], apie: ['Se trepan a las máquinas, no a la gente', 'A pie no'], aflote: ['Está en el agua: esperá a que salga', 'En el agua'],
      yavan: ['Ésos ya van para ahí', 'Ya van'], llena: ['Arriba no entran más', 'No entran'], muchos: ['Ya hay {n} en eso: no van más a la vez. Suben con la etapa', 'No van más'], yahay: ['Ahí ya hay una trinchera', 'Ya hay una'], encargadas: ['Ya tiene tres encargadas', 'Tiene tres'], campo: ['Encima de un campo no se cava', 'Hay un campo'], ocupado: ['Ahí no entra: hay algo en el medio', 'No entra'], terreno: ['Ahí no se puede cavar', 'No se puede'], agua: ['En el agua no se cava', 'Agua'],
    },
  },

  // cómo suena: un martillo sobre el yunque, golpe y golpe en la misma nota; los tiros, los más graves de todos
  timbre: {
    radio: { onda: 'square', nota: 247, aire: 0.55, brillo: 0.28 },
    elige: [[0, 1], [0.13, 1]], mover: [[0, 1], [0.1, 1], [0.2, 1.26]], atacar: [[0, 1], [0.08, 1], [0.16, 1], [0.24, 1.5]],
    tiro: { de: 'sucio', tono: 0.82, cola: 1.25 },
  },

  // hablan como en el taller, por encima del ruido: de compañero a compañera, de lo que se hace con las manos
  frases: {
    arranca: ['Mineros, tejedores y estibadores: ya saben romper una máquina.', 'Buen día, taller. Hoy se trabaja en la calle.'],
    gesto: ['¡Martillos arriba!', 'A ésa la conocemos por dentro.', '¡Todos a la tapa, compañeros!'], gesto2: ['Otra más. Aflojen los remaches.', 'Y ésa también.'],
    propio: ['Clavá la pala, Tejón.', 'Se cava. El que venga después lo agradece.'],
    arriba: ['¡Trabada! Ahora, los remaches.', 'Quietita. Vamos por la tapa.'], rota: ['Se terminó el turno de esa máquina.', 'Desarmada. Cada uno a lo suyo.'], cavo: ['La trinchera está. Adentro, que hay lugar.'],
    elige: ['Con vos, compañera.', 'Con vos, compañero.', 'Presente, brigada.', 'Decime y lo hacemos.', 'Herramientas a mano.'],
    mover: ['Sin apuro y sin pausa.', 'Arriba, que sale el turno.', 'Vamos cantando.', 'Con el té en el termo.'],
    atacar: ['A martillazos con ese.', 'Ya le busco la tuerca.', 'Ese no ficha mañana.', 'Se desarma.'],
    avanzar: ['Todos juntos y despacio.', 'Pasamos el rastrillo.'],
    parar: ['Fin del viaje.', 'Freno puesto.'],
    guardia: ['De acá, ni con grúa.', 'Turno de guardia, entonces.'],
    dispersar: ['Cada uno a su puesto.'],
    atacan: ['¡Saltó un remache!', '¡Nos están abollando!'],
    perdida: ['Uno no vuelve al taller.', 'Queda un gancho vacío.'],
    llega: ['Final del recorrido.', 'Llegamos. Nadie quedó atrás.'],
    nohaypaso: ['No puedo llegar, tiran de todos lados.', 'Por ahí no pasa ni un tornillo.'],
    juntar: ['Hacé lugar en el galpón.', 'Se carga el contenedor.'],
    construir: ['Ladrillo, plomada y a subir.', 'Medimos dos veces.'],
    ayudar: ['Remachado y listo.', 'Eso con un golpe sale.'],
    reunion: ['Nos vemos acá, entonces.'],
    producir: ['Entra al horno.', 'Se prende la fragua.'],
    campana: ['¡Suena la sirena, adentro!', '¡Todos al taller!'],
    trueque: ['Mano a mano, sin vuelto.'],
    levantado: ['Techado y con la puerta abierta.', 'Listo. Que entre el turno.'],
    sale: ['Sale del taller, tibio todavía.', 'Uno más para la brigada.'],
    etapa: ['Máquinas nuevas en el taller.', 'Se agranda el taller.'],
    mejora: ['Ajustado y engrasado.', 'Ahora sí muerde.'],
    plata: ['No queda ni para remaches.', 'La caja del taller está vacía.'],
    cupo: ['No hay más camas.', 'Faltan casas para el turno nuevo.'],
    base: ['¡Nos atacan el taller!', '¡Tiran contra los galpones!'],
    obreros: ['¡Van por la gente del taller!', '¡Atacan a la cuadrilla!'],
    agotado: ['Esa veta no da más.', 'Se terminó. A otra cosa.'],
    sintrabajo: ['Dos tazas por día. ¿Quién se tomó la mía?'],
    pueblo: ['Un pueblo más con nosotros.', 'Nos hicieron lugar en la mesa.'],
    perdido: ['Nos levantaron de la mesa.', 'Se nos fue un pueblo.'],
    dominio: ['Cinco pueblos. Ahora, a cuidarlos.'],
    victoria: ['Ninguna máquina decide por una persona.', 'Te debo una pinta.'],
    derrota: ['Dios salve a lo que quede.', 'Mañana se arma de nuevo.'],
    tipos: {
      fus: { elige: ['Fusil sin circuitos.', 'Aceitado y cargado.'] },
      at: { elige: ['Traigo el caño largo.', '¿Qué hay que abrir?'], atacar: ['Chapa abierta.'] },
      exp: { elige: ['Terrier, con la nariz afuera.', 'Conozco los atajos.'], mover: ['Arranco y salgo.'] },
      tan: { elige: ['Mastín, bien plantado.', 'Peguen, que estoy hecho para eso.'], mover: ['Despacio, que piso fuerte.'], atacar: ['Va un martillazo.'] },
      art: { elige: ['Penino está despierto.', 'Tápense los oídos.'], atacar: ['Penino saluda desde lejos.', 'Salió. Cuenten hasta tres.'] },
      nav: { elige: ['Acá arriba, quietos en el viento.', 'Remache por remache, vuela.'], mover: ['Tomo altura.'], atacar: ['Lo vi primero.'] },
      obr: { elige: ['¿Qué se rompió?', 'Gorra puesta.'], mover: ['Llevo la caja de herramientas.'], juntar: ['Lleno el balde.'], construir: ['Esto queda derecho.'] },
      bes: { elige: ['Percherón. Estamos todos adentro.', 'Manso, hasta que tira.'], mover: ['Abran paso, que no frena.', 'Cuidado los pies.'], atacar: ['Las dos torres, al mismo.', 'Chatarra.'] },
    },
  },
};
