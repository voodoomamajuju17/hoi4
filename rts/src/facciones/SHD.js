import { T, F } from '../nucleo/datos.js';
import { HOJA, libro, topeDe, hechos, cavan, quedan, traza, demora, losQueRompe, obraEn, mojada, enBarro } from '../nucleo/propio/SHD.js';
import { deTipo } from '../nucleo/propio/reglas.js';

/* El canal: la zanja que se angosta a lo lejos, con el agua adentro. La compuerta: la hoja que baja entre dos pilares, y el agua que sale por abajo */
const CANAL = '<path d="M3 21L9.500 3M21 21L14.500 3"/><path d="M7.200 18.500q2.400-2.200 4.800 0t4.800 0M9 13q1.500-1.500 3 0t3 0M10.400 8q.8-.9 1.600 0t1.600 0"/>', COMPUERTA = '<path d="M4 21V4h16v17M8 4v9.500h8V4M12 1.500V8M9.500 8h5"/><path d="M7 17.500q1.700-1.600 3.400 0t3.400 0 3.400 0"/>';
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, tramos = (n) => `${n} tramo${n === 1 ? '' : 's'}`, medio = (t) => ({ x: (t.x + t.x2) / 2, z: (t.z + t.z2) / 2 });
/** Qué frena al trazo que no llegó hasta donde se lo arrastró. */
const HASTA = { borde: 'ahí se termina el campo', edificio: 'más allá hay un edificio', agua: 'más allá hay agua', cerro: 'más allá hay piedra o monte', campo: 'más allá hay un campo', lodo: 'más allá está el barro', yahay: 'más allá ya hay canal', circulo: 'más allá es la casa del otro', tramos: 'no entran más' };
/** El trazo que se está apuntando. Lo piden el cursor y el dibujo en el mismo cuadro, y rodear una piedra lleva su cuenta: se hace una vez. */
let visto = null; export const apuntado = (P, b, o) => { const k = [P.n, b, o.x, o.z, o.x2, o.z2, libro(P, b).red.length].join(); if (visto?.P !== P || visto.k !== k) visto = { P, k, r: traza(P, b, o.x, o.z, o.x2, o.z2) }; return visto.r; };
/** Lo que va al lado del cursor: cuánto entra, cuánto sale y para cuándo está. */
const cursor = (P, b, o) => {
  if ((o.x - o.x2) ** 2 + (o.z - o.z2) ** 2 < 4) return `Arrastrá desde el Centro o desde un canal: ${quedan(P, b) > 1 ? `quedan ${tramos(quedan(P, b))}` : quedan(P, b) ? 'queda un tramo' : 'no quedan tramos'}`;
  const { L, no } = apuntado(P, b, o); if (!L.length) return ''; const s = demora(P, b, L); return `${tramos(L.length)} · ${L.length * HOJA.h} de chatarra${s ? ` · ${mm(s)}` : ''}${no && HASTA[no] ? `: ${HASTA[no]}` : ''}`;
};
/** El trazo que se está cavando: cuántos van y con cuántos, o null. */
const obra = (P, b) => { const t = libro(P, b).red.find((q) => q.va < 1); if (!t) return null; const L = libro(P, b).red.filter((q) => q.obra === t.obra); return { t, van: L.filter((q) => q.va >= 1).length, de: L.length, gente: cavan(P, b, t.obra) }; };
const tapado = (P, b) => libro(P, b).red.find((t) => t.tapado), aPie = (P, ids) => ids.filter((i) => !F.edif[P.tipo[i]] && !F.clase[P.tipo[i]]);

/** El Directorio: ingenieros y soldados de una oficina que maneja el agua. Compuertas, diques y caudales. Son gente, no máquinas; hablan en avisos numerados y no levantan nunca la voz.
 *  Qué es cada campo: ver src/facciones/index.js. */
export default {
  n: 'Directorio', el: 'el Directorio', largo: 'Directorio Sino-Armónico',
  quienes: 'Ingenieros que manejan el agua, y con el agua todo lo demás.',
  color: 0x35e0a4, tinta: '#a0ebcd', tonos: ['#6cc3a2', '#509078', '#366251'],
  escudo: { fondo: '#1b4437', filo: '#6cc3a2', dibujo: '<path d="M10 16q5.5-5 11 0t11 0M10 22q5.5-5 11 0t11 0M10 28q5.5-5 11 0t11 0"/>' },
  // el obús en el mod es Leiting, que es también una artillería de verdad: va Hongshui, «crecida», que está en la misma lista
  apodo: { fus: 'Fusil Hexie', at: 'Lanzador Pojia', exp: 'Qingniao', tan: 'Qinglong', nav: 'Yan', art: 'Hongshui', bes: 'Dragón del Gran Canal', obr: 'Brigada del Río' },
  edificios: { centro: 'Sala de Control', cuartel: 'Armería del Directorio', fabrica: 'Talleres del Río Amarillo', pista: 'Alas de Jade', canon: 'Artillería de las Compuertas' },
  automata: false,
  tarjeta: [
    'Todo soldado sale menos y camina más.',
    'Con la W arrastrás un canal y un obrero lo cava: tu gente corre por ahí la mitad más rápido. Si te entran, con la J abrís la compuerta: se rompe ese pedazo y quedan 45 segundos en el barro.',
    'Se le gana con lo que pega a muchos juntos: Artillería y el Centro. Dos a pie parados encima le tapan el canal.',
  ],
  unica: 'Jiaolong: moja, y lo que moja anda a la mitad y recibe más daño.',
  lema: 'Nadie lo notó. Ese es nuestro trabajo.',
  voz: { todas: 'Dirección de Caudales', gesto: 'La cuadrilla', gesto2: 'La cuadrilla' },
  avisos: {
    marca: { suyo: 'El Directorio empezó a cavar un canal', tono: 'ambar' },
    canal: { mio: 'El canal ya corre', tono: 'bien', frase: 'corre' },
    tapan: { mio: 'Te taparon el canal', suyo: 'Le tapaste el canal', tono: ['mal', 'bien'], frase: 'tapan' },
    libre: { mio: 'El canal corre de nuevo', suyo: 'Al Directorio le volvió a correr el canal', tono: ['bien', 'ambar'] },
    borra: { mio: 'Nadie cavó lo marcado: se borró y volvió la chatarra' },
    compuerta: { mio: `Compuerta abierta: ${HOJA.barro} segundos de barro`, suyo: `Abrieron la compuerta, ¡ahí no hay canal por ${HOJA.barro} segundos!`, frase: 'compuerta' },
  },
  // lo que sólo se ve con las reglas de cada una: qué va en cada campo, en src/facciones/index.js. Lo que se dibuja en el campo, en src/vista/propio/SHD.js
  propio: {
    verbo: {
      v: 'canal', n: 'Canal', forma: 'linea', quien: null, dibujo: CANAL, ancho: HOJA.ancho, ayuda: `Arrastrá desde el Centro o desde otro canal: ${HOJA.h} de chatarra cada ${HOJA.tramo} metros. Lo cava un obrero, y tu gente corre por ahí la mitad más rápido`, dice: cursor, fijos: ['tramos', 'sinbrazos'],
      lee: (P, b) => { const O = obra(P, b), q = quedan(P, b); return O ? { dice: `Cavando ${O.van}/${O.de}`, tono: O.gente.length ? '' : 'mal', globo: O.gente.length ? O.gente.length < HOJA.cavan ? 'Lo cava un obrero. Con otro elegido y clic derecho en lo marcado va más rápido' : 'Lo cavan dos obreros: más no entran' : `Quedó sin nadie: elegí un obrero y clic derecho en lo marcado. En ${HOJA.vence} s se borra y vuelve la chatarra` } : { dice: q ? `quedan ${q}` : 'no entra más', pie: `${HOJA.h} cada uno` }; },
      consejo: (P, b) => (P.t > 150 && !libro(P, b).red.length && P.edis[b].some((e) => P.tipo[e] === T.cuartel && P.obra[e] >= 1) && P.eco[b].r.h >= 20 * HOJA.h ? `Con la W, arrastrá desde el Centro hacia donde peleás: un obrero cava un canal, y tu gente corre por ahí la mitad más rápido. Son ${HOJA.h} de chatarra cada ${HOJA.tramo} metros.` : null),
    },
    otros: [
      { v: 'abre', n: 'Compuerta', forma: 'punto', quien: null, dibujo: COMPUERTA, radio: HOJA.lado, frase: 'propio', ayuda: `Rompe ${HOJA.rompe} tramos de canal y deja ${HOJA.barro} s de barro a los dos lados: el otro ahí casi no anda, y los tuyos sí`, fijos: ['niuno'],
        dice: (P, b, o) => { const n = losQueRompe(P, b, o.x, o.z).length; return n ? `Se rompe${n > 1 ? 'n' : ''} ${tramos(n)}, y ${HOJA.barro} s de barro` : ''; },
        lee: (P, b) => { const X = libro(P, b); return X.barro > P.t ? { dice: 'Hay barro', reloj: X.barro, de: HOJA.barro, tono: 'mal', globo: 'Ahí no tenés canal, y te pueden entrar por otro lado. Cuando se seque se puede volver a cavar' } : { dice: X.red.some((t) => t.va >= 1) ? 'Lista' : 'Sin canal', pie: `${HOJA.barro} s de barro` }; },
        consejo: (P, b) => { if (P.puede(b, { q: 'propio', v: 'abre', x: 1e4, z: 1e4 }) === 'espera') return null; for (const t of hechos(P, b)) { const { x, z } = medio(t), v = P.pesa(1 - b, x, z, 18); if (v > 300 && P.pesa(b, x, z, 50) > 0.4 * v) return `Los tenés arriba del canal. Con la J y un clic ahí se rompe ese pedazo: ${HOJA.barro} segundos de barro, y a los tuyos no los frena.`; } return null; } },
    ],
    clic: [{ v: 'sigue', cuando: (P, b, ids, blanco, p) => !!p && ids.some((i) => P.tipo[i] === T.obr) && obraEn(P, b, p.x, p.z) >= 0, dice: () => 'Seguir cavando' }],
    cuenta: { n: 'Canal', dibujo: CANAL, dice: `Los tramos de ${HOJA.tramo} metros que hay, y cuántos entran en esta etapa`, lee: (P, b) => { const X = libro(P, b), O = obra(P, b), t = tapado(P, b); return { v: hechos(P, b).length, de: topeDe(P, b), reloj: X.barro > P.t ? X.barro : undefined, tono: X.barro > P.t || t ? 'mal' : '', dice: t ? 'tapado' : O ? 'cavando' : X.red.some((q) => q.va >= 1 && !q.corre) ? 'cortado' : X.red.length ? 'corre' : 'sin canal' }; } },
    ajenas: (P, b) => { const X = libro(P, b), H = hechos(P, b), W = X.barro > P.t ? P.pisos.get(X.lodo) : null, t = tapado(P, b) ?? H[H.length >> 1]; return [...(W ? [{ n: 'Barro', dibujo: COMPUERTA, dice: '', reloj: X.barro, de: HOJA.barro, tono: 'mal', globo: 'Ahí andás a menos de la mitad, y ellos no tienen canal: entrá por otro lado', ids: [], x: W.x, z: W.z }] : []), ...(t ? [{ n: 'Canal', dibujo: CANAL, dice: tapado(P, b) ? 'Tapado' : String(H.length), tono: tapado(P, b) ? 'bien' : '', globo: 'Los tramos de canal que tiene. Dos a pie parados encima tres segundos se lo tapan', ids: [], ...medio(t) }] : [])]; },
    modelos: [],   // sólo piezas sueltas (la esclusa): ningún edificio propio
    unidades: ['jia'],   // las que ya tienen modelo, public/unidades/SHD_jia.json
    cosas: {
      jia: { n: 'Jiaolong', pl: 'Jiaolong', tecla: 'U', dice: 'Moja: lo mojado va lento y le entra más', mas: `Al que moja, y a lo que tenga a menos de ${HOJA.cerca} m, lo deja a la mitad del paso y le entra ${Math.round((HOJA.mas - 1) * 100)}\u00a0% más de daño, hasta ${HOJA.seca} segundos después. A las Naves no. Va atrás de los tuyos: solo no gana.`, contra: 'Tiene un Jiaolong: lo que moja anda a la mitad y recibe más daño. Rompelo primero, o no se te va nadie.',
        consejo: (P, b) => (P.eco[b].et >= 2 && !deTipo(P, b, T.jia).length && P.t > 420 && P.pesa(b, 0, 0, 400) > 900 ? 'Con uno alcanza por ejército: el Jiaolong moja a los que se escapan y los deja a la mitad del paso. Sale de la Fábrica.' : null),
        campo: { como: 'exp', talle: { r: 2.5, alto: 1.9, barra: 2.9 }, cuerpo: { ma: 1.5, ml: 2.5, alto: 1.9, boca: 2.2, tam: 1 }, radio: ['exp', 1.15], motor: 'exp', tiro: 'propio' } },
    },
    como: (P, i) => (P.enPiso.get(P.nav.celdaDe(P.x[i], P.z[i]))?.some((id) => { const q = P.pisos.get(id); return q?.que === 'canal' && q.si && q.b === P.bando[i]; }) && !F.edif[P.tipo[i]] ? 'En el canal' : ''),
    ojo: (P, b, ids, x, z) => { if (enBarro(P, b, x, z)) return `Barro ${Math.ceil(libro(P, b).barro - P.t)} s más: ahí se anda al 40\u00a0%`; const t = hechos(P, b).find((q) => P.enPiso.get(P.nav.celdaDe(x, z))?.includes(q.piso)); return !t ? '' : t.tapado ? 'Canal tapado: mientras haya dos encima no corre' : !t.corre ? 'Canal cortado: no le llega el agua del Centro' : aPie(P, ids).length >= HOJA.tapan ? `Canal: con dos a pie quietos ${HOJA.tapa} s se tapa` : 'Canal: se tapa con dos a pie quietos'; },
    final: (P, b) => { const X = libro(P, b); return [['Tramos cavados', X.cavo], ['Compuertas', X.abrio], ['Se lo taparon', X.tapo]]; },
    frases: {
      sale_jia: ['Jiaolong en servicio. Presión máxima.'],
      derrota: ['¿Y quién decide cuándo hace falta?'], perdido: ['Se cortó un afluente.'], victoria: ['Todo encontró su cauce.'],
    },
    // agua en un tubo de hormigón. Corre: la hoja que sube y el agua que entra. Abre: el sello que salta, la hoja que cae y todo el caudal afuera. Tapan: el caño que se ahoga. Moja: el chorro
    sonidos: {
      corre: { db: -14, dur: 1.8, eco: 0.3, toca: [['golpe', 0, { f: 74, dur: 0.14, nivel: 0.4 }], ['chapa', 0, { partes: [{ f: 260, q: 20, g: 0.2, decay: 0.3 }, { f: 610, q: 24, g: 0.09, decay: 0.2 }] }], ['soplo', 0.12, { color: 'brown', f0: 260, f1: 1100, q: 0.7, nivel: 0.42, ataque: 0.35, dur: 1.3 }], ['soplo', 0.3, { f0: 1800, f1: 3200, q: 0.9, nivel: 0.12, ataque: 0.4, dur: 1.1 }], ['nota', 0.5, { tipo: 'sine', f: 494, f1: 740, nivel: 0.12, ataque: 0.02, dur: 0.3 }]] },
      abre: { db: -7, dur: 3, eco: 0.5, toca: [['chapa', 0, { partes: [{ f: 930, q: 60, g: 0.3, decay: 0.6 }, { f: 1410, q: 60, g: 0.14, decay: 0.4 }] }], ['golpe', 0.12, { f: 44, dur: 0.5, nivel: 0.8 }], ['chapa', 0.14, { partes: [{ f: 118, q: 28, g: 0.4, decay: 0.9 }, { f: 287, q: 30, g: 0.22, decay: 0.6 }] }], ['soplo', 0.16, { color: 'brown', f0: 1600, f1: 240, q: 0.6, nivel: 0.6, ataque: 0.05, dur: 2.4 }], ['soplo', 0.24, { f0: 4200, f1: 900, q: 0.6, nivel: 0.26, ataque: 0.08, dur: 1.6 }]] },
      tapa: { db: -15, dur: 1.1, eco: 0.25, toca: [['golpe', 0, { f: 58, dur: 0.2, nivel: 0.5 }], ['nota', 0.04, { tipo: 'sine', f: 370, f1: 140, nivel: 0.2, ataque: 0.01, dur: 0.4 }], ['soplo', 0.05, { color: 'brown', f0: 900, f1: 180, q: 0.9, nivel: 0.3, ataque: 0.02, dur: 0.6 }], ['nota', 0.42, { tipo: 'sine', f: 240, f1: 110, nivel: 0.14, ataque: 0.01, dur: 0.3 }]] },
      moja: { db: -19, dur: 0.62, eco: 0.12, toca: [['soplo', 0, { f0: 1500, f1: 2600, q: 0.7, nivel: 0.3, ataque: 0.05, dur: 0.55 }], ['soplo', 0, { color: 'brown', f0: 500, f1: 380, q: 0.7, nivel: 0.24, ataque: 0.03, dur: 0.5 }]] },
    },
    no: {
      desde: ['Tiene que salir del Centro o de otro canal', 'Desde dónde'], corto: ['Es muy corto: arrastrá más', 'Muy corto'], borde: ['Ahí se termina el campo', 'Borde'], edificio: ['Ahí hay un edificio', 'Edificio'], agua: ['Un canal no cruza el agua', 'Agua'], cerro: ['Por la piedra y por el monte no se cava', 'Piedra'], campo: ['No pasa por arriba de un campo', 'Campo'],
      lodo: ['Ahí todavía hay barro', 'Barro'], yahay: ['Ahí ya hay canal', 'Ya hay'], tramos: [`Entran {n} tramos en esta etapa: pasando a la que sigue, más`, 'No entra más'], sinbrazos: ['No hay ningún obrero para cavar', 'Sin obreros'], brazos: ['Ya hay dos cavando: más no entran', 'Ya hay dos'],
      sincanal: ['Ahí no hay canal: tocá al lado de uno', 'No hay canal'], niuno: ['No tenés ningún canal que romper: con la W', 'Sin canal'], espera: ['Todavía hay barro de la anterior: {n} s', 'Hay barro'],
    },
    consejo: { tropa: 'Con la W, un canal hasta donde peleás pone la tropa en el frente la mitad más rápido.' },
  },

  // cómo suena: gotas en un tubo; los tiros, hondos y apagados
  timbre: {
    radio: { onda: 'sine', nota: 494, aire: 0.15, brillo: 0.35 },
    elige: [[0, 1.5], [0.07, 1]], mover: [[0, 1], [0.06, 1.125], [0.12, 1.5]], atacar: [[0, 1.5], [0.05, 1.68], [0.1, 1.5], [0.15, 2]],
    tiro: { de: 'seco', tono: 0.88, cola: 0.9 },
  },

  // las de su modo: habla la oficina, en avisos cortos, y la cuadrilla que cava
  frases: {
    arranca: ['Aviso número uno: el agua se maneja desde acá.'], gesto: ['Palas al agua. Se cava derecho.', 'Otro tramo. Que corra.'], propio: ['Se levanta la hoja.'],
    corre: ['Tramo en servicio.', 'El caudal llegó.'], tapan: ['Hay gente parada en el cauce.'], compuerta: ['Sello roto. Que se arreglen en el barro.'], mal: ['Tramo fuera de servicio.'],
    elige: ['Dirección de Caudales.', 'Caudal alineado.', 'Cada cosa en su cauce.', 'Nivel a la espera.'],
    mover: ['Ajuste aprobado.', 'Sigo su corriente.', 'El agua ya sabe por dónde.', 'Cauce trazado.'],
    atacar: ['Se programa una interrupción.', 'Se abren las compuertas.', 'Toda la presión ahí.'],
    avanzar: ['Crecemos de a poco.', 'Sube el nivel.'],
    parar: ['Caudal sin asignar.', 'Agua quieta.'],
    guardia: ['Compuerta cerrada.', 'Nivel estable acá.'],
    dispersar: ['Nos abrimos en brazos.', 'Caudal repartido.'],
    atacan: ['Fuga.', 'Pierdo presión.'],
    perdida: ['Se secó una unidad.', 'Una cuadrilla no contesta.'],
    llega: ['Desembocadura alcanzada.', 'Nivel tomado.'],
    nohaypaso: ['Cauce obstruido.', 'Por ahí no corre nada.'],
    juntar: ['Extracción en curso.', 'Se junta gota a gota.'],
    construir: ['Obra autorizada. Sello 40 de 40.', 'Se vuelca el hormigón.'],
    ayudar: ['Presión restituida.', 'Voy a sellar la fuga.'],
    reunion: ['Los brazos se juntan ahí.'],
    producir: ['Sello 12 de 40.', 'Entra en la esclusa.'],
    campana: ['Cierre general. Todos adentro.', 'Se cierran las compuertas.'],
    trueque: ['Aporte registrado.', 'Caudal desviado.'],
    levantado: ['Obra en carga.', 'No pierde ni una gota.'],
    sale: ['Personal asignado al canal.', 'Sale de la esclusa.'],
    etapa: ['Se abre otra compuerta.', 'Nuevo nivel de la obra.'],
    mejora: ['Caudal corregido.', 'Menos pérdida, más presión.'],
    plata: ['Reserva insuficiente.', 'El depósito está bajo.'],
    cupo: ['Pileta llena. Hacen falta viviendas.', 'No entra nadie más.'],
    base: ['Filtración en la presa.', 'Golpean la obra.'],
    obreros: ['Cuadrilla bajo presión.', 'Atacan a los del canal.'],
    agotado: ['Vertiente seca.', 'Fondo a la vista.'],
    sintrabajo: ['Hay agua estancada: obreros sin tarea.'],
    pueblo: ['Pueblo conectado al canal.', 'Un afluente más.'],
    perdido: ['Por mantenimiento, se interrumpe el agua.', 'Se cortó un afluente.'],
    dominio: ['Cinco afluentes. Mantener el nivel.'],
    victoria: ['Nadie lo notó. Ese es nuestro trabajo.', 'Todo encontró su cauce.'],
    derrota: ['¿Y quién decide cuándo hace falta?', 'La presa cedió. El agua vuelve.'],
    tipos: {
      fus: { elige: ['Gota a gota.', 'Fusil a nivel.'] },
      at: { elige: ['Carga a presión.', 'Tubo sellado.'], atacar: ['Se perfora.'] },
      exp: { elige: ['Sondeo el cauce.', 'Aguas abajo, sin novedad.'], mover: ['Voy adelante, como la espuma.'] },
      tan: { elige: ['Qinglong en posición.', 'Motores parejos.'], atacar: ['Cede el dique.'] },
      art: { elige: ['Hongshui calculado.', 'Indique el punto bajo.'], atacar: ['La crecida va en camino.'] },
      nav: { elige: ['Yan sobre el agua.', 'Altura constante.'], mover: ['Vuelo bajo, sigo el río.'] },
      obr: { elige: ['Mantenimiento de canal.', 'Llave de paso en mano.'], mover: ['Me traslado por el borde.'], construir: ['Se desvía el agua y se levanta.'] },
      bes: { elige: ['El Dragón despierta río abajo.', 'Cinco tramos, un caudal.'], mover: ['El canal se mueve.'], atacar: ['Descarga total.'] },
    },
  },
};
