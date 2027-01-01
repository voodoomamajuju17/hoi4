/** El Reino Celeste: gente de altura, piedra encastrada, poncho, casco de oro y luz del sol guardada.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/NAS.js. */
import { F, T, ETAPAS, PUEBLO } from '../nucleo/datos.js';
import { HOJA, TEMPLOS, ALUMBRA, CIEGA, FONDO, APAGADA, adentro, aLaVista, campoEn, segundoToque, techoDe, llego, seVe, SON, caen, ocupada, pistaPara } from '../nucleo/propio/NAS.js';

const RINDE = String(HOJA.rinde).replace('.', ',');
const cerca = (P, i, x, z) => (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2 < HOJA.radio ** 2, seg = (v) => Math.max(0, Math.floor(v + 1e-6));
/** Para qué alcanza la luz que hay: segundos de alumbrar y segundos de cegar. */
const campo = (P, b) => seg((P.propio[b].luz - HOJA.piso) / HOJA.alumbra), ceguera = (P, b) => (P.propio[b].luz < HOJA.minimo ? 0 : seg((P.propio[b].luz - HOJA.piso) / HOJA.ciega));
/** Cada Templo tiene su nombre, que es el del aviso cuando cae. */
const DE = { lago: 'del Lago', costa: 'de la Costa', ecuador: 'del Ecuador', blanco: 'Blanco', desierto: 'del Desierto' };
/** Prendida: hasta cuándo ciega, con un decimal. Si no, para qué alcanza: para cegar o, si no llega, para el campo. */
const alcanza = (P, b) => { const X = P.propio[b], c = ceguera(P, b); return X.modo >= CIEGA ? `ciega ${(Math.max(0, X.modo === FONDO ? X.luz : X.luz - HOJA.piso) / HOJA.ciega).toFixed(1).replace('.', ',')} s` : c ? `ciega ${c} s` : `campo ${campo(P, b)} s`; };
const van = (n, uno, mas) => (n === 1 ? uno : `${n} ${mas}`);
/** ¿Hay alguien armado del otro que frene la luz en ese pueblo? Sólo los que se ven. */
const armadoCerca = (P, b, p) => { for (let a = 0; a < P.cuantas[1 - b]; a++) { const i = P.lista[1 - b][a]; if (F.arma[P.tipo[i]] && !P.fuera[i] && (P.x[i] - P.x[p]) ** 2 + (P.z[i] - P.z[p]) ** 2 < HOJA.cuida ** 2 && seVe(P, b, i)) return true; } return false; };
/** Qué va a hacer la luz ahí, dicho antes del clic: a quién encandila, qué campo rinde más, cuántos se curan, si el pueblo sale. */
function dice(P, b, o, no) {
  if (no || o.x === undefined) return ''; const X = P.propio[b], n = aLaVista(P, b, o.x, o.z).length; if (o.k === CIEGA) return `Encandila a ${van(n, 'uno', 'de ellos')}: hasta ${ceguera(P, b) || 1} s sin tirar`;
  const p = P.pueblos.find((q) => cerca(P, q, o.x, o.z)), hay = campo(P, b), cura = P.lista[b].slice(0, P.cuantas[b]).filter((i) => F.arma[P.tipo[i]] && P.hp[i] < P.hpMax[i] - 1 && cerca(P, i, o.x, o.z)).length;
  if (n) return X.luz < HOJA.minimo ? `Ya alumbrada, otro clic encandila: pide ${HOJA.minimo} de luz y hay ${seg(X.luz)}` : 'Con otro clic, ya encima, los encandila';
  if (p !== undefined && P.bando[p] === 2 && P.t < PUEBLO.abre) return 'Los pueblos se abren a las 2:30';
  if (p !== undefined && P.bando[p] === 2 && armadoCerca(P, b, p)) return 'Hay uno de ellos cerca: mientras esté, el pueblo no sale';
  if (p !== undefined && P.bando[p] === 2) { const pide = HOJA.pueblo + Math.sqrt((X.x - o.x) ** 2 + (X.z - o.z) ** 2) / HOJA.corre; return hay >= pide ? `Pueblo vacío: ${HOJA.pueblo} s quieta encima, y es tuyo` : `Para el pueblo faltan ${Math.ceil(pide - hay)} de luz${techoDe(P, b) < 2 * HOJA.guarda ? ': levantá un Templo' : ''}`; }
  if (p !== undefined && P.bando[p] === 1 - b) return 'Es de ellos: primero, a tiros'; if (campoEn(P, b, o.x, o.z) >= 0) return `Tu campo: rinde ${RINDE} veces. ${hay} s de luz`; if (P.campos.some((c) => c.q > 0 && c.baja[b] < 0 && (c.x - o.x) ** 2 + (c.z - o.z) ** 2 < HOJA.radio ** 2)) return 'Sin un Depósito al lado, la luz no le hace nada a ese campo'; return cura ? `Cura a ${van(cura, 'uno', 'de los tuyos')}, tras 7 s sin pelear` : '';
}
/** El botón de los Cóndores: cuántas Pistas hay libres, o cuánto les falta a los que están en el aire o a la que descansa. */
const cielo = (P, b) => {
  const C = caen(P, b), L = P.edis[b].filter((e) => P.tipo[e] === T.pista && P.obra[e] >= 1), libres = L.filter((e) => !ocupada(P, e)).length, globo = 'Caen a los 6 segundos, fuera de los 110 metros de la base del otro. La Pista de donde salen queda 45 segundos sin sacar nada';
  if (C.length) return { dice: 'Están cayendo', reloj: Math.min(...C.map((v) => v.hora)), de: HOJA.cae, tono: 'bien', globo }; if (L.length && !libres) return { dice: 'Pista ocupada', reloj: Math.min(...L.map((e) => ocupada(P, e))), de: HOJA.quieta, tono: '', globo };
  return { dice: L.length > 1 ? `${libres} Pistas` : 'Caen cuatro', globo };
};
/** Lo que se lee antes del clic: a quién le caen encima, sólo con lo que se ve. */
const bajo = (P, b, o, no) => { if (no || o.x === undefined) return ''; let obr = 0, arma = 0; for (let a = 0; a < P.cuantas[1 - b]; a++) { const i = P.lista[1 - b][a]; if (P.fuera[i] || !seVe(P, b, i) || (P.x[i] - o.x) ** 2 + (P.z[i] - o.z) ** 2 > 900) continue; if (P.tipo[i] === T.obr) obr++; else if (F.arma[P.tipo[i]]) arma++; } return arma > 5 ? `Ojo: hay ${arma} de ellos ahí abajo` : obr ? `Le caen encima a ${van(obr, 'un obrero', 'obreros')}` : 'Caen cuatro, en 6 s'; };

export default {
  n: 'Reino Celeste', el: 'el Reino Celeste', largo: 'Reino Celeste Neoandino',
  quienes: 'Gente de piedra y de sol. Suben por donde nadie sube.',
  color: 0xffc21f, tinta: '#ffee9a', tonos: ['#f5d452', '#b39a38', '#796826'],
  // tres gradas de andén y, encima, el disco de espejos: un aro solo, sin rayos ni punto en el medio
  escudo: { fondo: '#443610', filo: '#f5d452', dibujo: '<circle cx="21" cy="13" r="4.5"/><path d="M9 32v-4h5v-4h4v-3h6v3h4v4h5v4z"/>' },
  apodo: { fus: 'Fusil Inti', at: 'Lanzador Waraka', exp: 'Chasqui', tan: 'Uturunku', nav: 'Kuntur', art: 'Illapa', bes: 'Sacsayhuamán' },
  edificios: { centro: 'El Trono del Sol', huerta: 'Andenes', cuartel: 'Armería de Cusco', fabrica: 'Forjas del Inti', pista: 'Cóndores del Sol', arsenal: 'Observatorio del Sol', canon: 'Cañones de la Cordillera' },
  automata: false,

  // cómo suena: una flauta de caña con mucho aire; los tiros, claros y con eco de cerro
  timbre: {
    radio: { onda: 'sine', nota: 740, aire: 0.9, brillo: 0.3 },
    elige: [[0, 1], [0.1, 1.335]], mover: [[0, 1.335], [0.08, 1.19], [0.16, 1.5]], atacar: [[0, 1.5], [0.07, 1.78], [0.14, 2]],
    tiro: { de: 'sucio', tono: 1.12, cola: 1.1 },
  },

  // las primeras de cada orden salen de la radio del shooter
  frases: {
    elige: ['Presente, y descansado.', 'Con vos, por el camino.', 'Vuelvo con el Sol.', 'Acá estoy, wayqi.'],
    mover: ['Arriba, que hay cuesta.', 'Te sigo el paso.', 'Conozco el sendero.', 'Paso corto, y llegamos.'],
    atacar: ['Ese no llega al mediodía.', 'Le caemos de arriba.', 'Se le hace de noche.'],
    avanzar: ['Subimos despacio y mirando.', 'Loma por loma.'],
    parar: ['Descanso la carga.', 'Acá hago alto.'],
    guardia: ['Nos hacemos cerro.', 'Esto es piedra. No se mueve.'],
    dispersar: ['Cada uno por su sendero.', 'Sueltos, como las vicuñas.'],
    atacan: ['¡Me dieron, wayqi!', '¡Pedrada, y de las grandes!'],
    perdida: ['Uno volvió a la montaña.', 'Se apagó uno de los nuestros.'],
    llega: ['Llegamos. Linda vista.', 'Era acá nomás.'],
    nohaypaso: ['No hay sendero.', 'Ni las llamas pasan por ahí.'],
    juntar: ['Lleno el aguayo.', 'Traigo lo que dé la tierra.'],
    construir: ['Piedra con piedra, sin barro.', 'Que encastre bien.'],
    ayudar: ['De pie, que hay luz.', 'Aguantá, hermano, voy.'],
    reunion: ['Nos vemos en esa apacheta.'],
    producir: ['Que vengan los de arriba.', 'Ya bajan.'],
    campana: ['¡Todos detrás de la piedra!', '¡Adentro, familias!'],
    trueque: ['Trueque parejo.', 'Buen cambio, wayqi.'],
    levantado: ['No entra ni un cuchillo en la junta.', 'Quedó para mil años.'],
    sale: ['Bajó uno más.', 'Listo para el camino.'],
    etapa: ['Subimos otra terraza.', 'Más arriba. Ya se ve el Sol.'],
    mejora: ['Los viejos ya lo sabían.', 'Quedó mejor templado.'],
    plata: ['El aguayo está vacío.', 'No alcanza, wayqi.'],
    cupo: ['Falta techo para tanta gente.', 'Hay que levantar otra casa.'],
    base: ['¡Nos tiran las terrazas!', '¡Están pegando en la casa!'],
    obreros: ['¡Les tiran a los del andén!', '¡Corren a los nuestros!'],
    agotado: ['Esta tierra ya dio todo.', 'Acá no queda ni la raíz.'],
    sintrabajo: ['Hay brazos al sol, sin tarea.'],
    pueblo: ['Este pueblo camina con nosotros.', 'Hay fuego en otra cocina.'],
    perdido: ['Nos quitaron un pueblo.', 'Se apagó un pueblo.'],
    dominio: ['Cinco pueblos al sol. A sostenerlos.'],
    victoria: ['Amaneció del todo.'],
    derrota: ['Se puso el Sol. Mañana sale.'],
    // las de sus reglas
    arranca: ['Que el Sol nos vea.'],
    gesto: ['El Sol no pide permiso.'],
    propio: ['Ése no llega al mediodía.', 'Se le apagó el día.'],
    llena: ['La luz se puede guardar.'],
    sube: ['Que suban.', 'El que sube, pelea contra la altura.'],
    mal: ['Templos vacíos. Veinte segundos a oscuras.'],
    vuelve: ['El Sol va a volver a salir.'],
    lago: ['Cayó el Templo del Lago.'], costa: ['Cayó el Templo de la Costa.'], ecuador: ['Cayó el Templo del Ecuador.'], blanco: ['Cayó el Templo Blanco.'], desierto: ['Cayó el Templo del Desierto.'],
    tipos: {
      fus: { elige: ['La waraka está cargada.', 'Vista larga, wayqi.'] },
      at: { elige: ['Piedra pesada, y bien puesta.'], atacar: ['A ese lo bajo rodando.'] },
      exp: { elige: ['Chasqui, sin aliento perdido.', '¿Qué mensaje llevo?'], mover: ['Llego antes que la noticia.'] },
      tan: { elige: ['Uturunku mira de frente.', 'Pesa lo que pesa un cerro.'], atacar: ['Que se corra, o lo corro.'] },
      art: { elige: ['Illapa espera para tronar.', '¿Dónde doy vuelta la tierra?'], atacar: ['Truena la montaña.'] },
      nav: { elige: ['Kuntur, arriba de las nubes.', 'Tengo buen viento.'], mover: ['Voy por el filo del cerro.'] },
      obr: { elige: ['Manos para la minga.', 'Traje la barreta.'], mover: ['Voy bajando.'], construir: ['Ésta calza justo.'] },
      con: { elige: ['Con el viento en la cara.', 'Los cuatro, y sin soltarse.'], mover: ['Más fácil que bajar.'], atacar: ['No miraban para arriba.'] },
      bes: { elige: ['La montaña pelea con nosotros.', 'Tres murallas, y las tres en pie.'], mover: ['Se mueve el cerro. Abran paso.'], atacar: ['Que suban, si pueden.'] },
    },
  },

  /* ---- sus reglas */
  tarjeta: [
    'Naves desde Villa, 30 % más baratas, y aguantan 25 % más: 788, y no 630.',
    'Con la W apuntás la luz de sus Templos: tu campo rinde 1,2 veces, tu tropa se cura y el enemigo, con otro clic, queda ciego y sin tirar. Si la gastás hasta el fondo, 20 segundos a oscuras.',
    'Sus Naves caen con Fusileros. Salí del redondel apenas encandila, rompele los Templos y entrá cuando se queda a oscuras.',
  ],
  unica: 'Hijos del Cóndor: cuatro Fusileros que caen donde marques, lejos de la base del otro.',
  voz: { gesto: 'La sacerdotisa de los espejos', propio: 'La sacerdotisa de los espejos', todas: 'El quipucamayoc Atoc Yupanqui' },
  avisos: {
    ciega: { mio: 'Encandilaste a {n}', suyo: 'Te encandilan a {n}: sacalos del redondel', frase: 'propio' },
    corta: { mio: 'Se cortó la luz: ya está juntando', tono: 'ambar' },
    llena: { mio: 'Los Templos están llenos', frase: 'llena', va: false },
    hambriento: { mio: 'Sol Hambriento: los Templos quedaron sin luz', suyo: 'Sol Hambriento: están a oscuras, es ahora', frase: 'mal' },
    vuelve: { mio: 'Los Templos vuelven a juntar luz', suyo: 'Al Reino Celeste le vuelve la luz', frase: 'vuelve', va: false },
    altura: { mio: 'Templo en la altura: llega más lejos', suyo: 'Pusieron un Templo en la altura: su luz llega más lejos' },
    sube: { mio: 'Le tiran al Templo de la altura', tono: 'mal', frase: 'sube' },
    lago: { mio: 'Cayó el Templo del Lago: entra menos luz', suyo: 'Cayó el Templo del Lago: tienen menos luz', tono: ['mal', 'bien'], frase: 'lago' },
    costa: { mio: 'Cayó el Templo de la Costa: entra menos luz', suyo: 'Cayó el Templo de la Costa: tienen menos luz', tono: ['mal', 'bien'], frase: 'costa' },
    ecuador: { mio: 'Cayó el Templo del Ecuador: entra menos luz', suyo: 'Cayó el Templo del Ecuador: tienen menos luz', tono: ['mal', 'bien'], frase: 'ecuador' },
    blanco: { mio: 'Cayó el Templo Blanco: entra menos luz', suyo: 'Cayó el Templo Blanco: tienen menos luz', tono: ['mal', 'bien'], frase: 'blanco' },
    salto: { mio: 'Los Hijos del Cóndor saltaron', suyo: 'Te caen cuatro del cielo ahí, en {n} segundos', tono: ['bien', 'mal'], frase: 'salto' },
    pisan: { mio: 'Pisaron los cuatro', frase: 'pisan' },
    nocae: { mio: 'No había dónde caer: volvió la plata, y la Pista quedó libre', tono: 'ambar' },
    desierto: { mio: 'Cayó el Templo del Desierto: entra menos luz', suyo: 'Cayó el Templo del Desierto: tienen menos luz', tono: ['mal', 'bien'], frase: 'desierto' },
  },
  propio: {
    modelos: ['templo'],
    verbo: {
      v: 'luz', n: 'Luz', forma: 'punto', quien: null, radio: HOJA.radio, mantiene: 1, largo: `mientras ciega, gasta también el fondo: un segundo más, y después ${HOJA.oscuras} a oscuras`,
      ayuda: `Los espejos apuntan ahí: un campo tuyo rinde ${RINDE} veces, tu tropa se cura y un pueblo vacío se hace tuyo. Otro clic, ya encima del enemigo, lo encandila: no tira`,
      dibujo: '<path d="M4 5.500a8 4 0 0 0 16 0z"/><path d="M8 13l-2 3M12 13.500V16M16 13l2 3"/><ellipse cx="12" cy="19.800" rx="9" ry="2.200"/>',   // un espejo que echa la luz sobre el redondel
      arma: (P, b, o) => (o.largo ? { k: FONDO } : { k: segundoToque(P, b, o.x, o.z) && (P.propio[b].modo >= CIEGA || P.propio[b].luz >= HOJA.minimo) ? CIEGA : ALUMBRA }), dice,   // si no alcanza para cegar, otro clic la corre: se puede estar curando
      consejo: (P, b) => (P.t > 20 && !P.propio[b].usada ? `Con la W, un clic en tu campo y rinde ${RINDE} veces. Pasada la tregua, un clic encima del enemigo y otro cuando la luz llega: adentro no tira nadie de ellos.` : null),
    },
    otros: [{ v: 'luz', n: 'Apagar', forma: 'ya', quien: null, ayuda: 'Corta la luz, y los Templos se ponen a juntar', dibujo: '<path d="M4 5.500a8 4 0 0 0 16 0z"/><path d="M8.500 12.500l7 4M15.500 12.500l-7 4"/><path d="M3 21h2M9 21h6M19 21h2"/>', arma: () => ({ k: APAGADA }) },
      { v: 'salto', n: 'Cóndores', forma: 'punto', quien: null, radio: 8, tecla: 'Mayús+U', frase: 'salto', fijos: ['sinpista', 'ocupada'], ayuda: 'Cuatro Hijos del Cóndor caen donde marques, a más de 110 metros de la base del otro. Salen de una Pista, que queda 45 segundos sin sacar nada', dicho: () => 'Hijos del Cóndor', lee: cielo, dice: bajo,
        dibujo: '<path d="M3 5h18l-3 3H6z"/><path d="M7 8v5M10.300 8v8M13.700 8v5M17 8v8"/><circle cx="7" cy="15" r="1.600"/><circle cx="10.300" cy="18" r="1.600"/><circle cx="13.700" cy="15" r="1.600"/><circle cx="17" cy="18" r="1.600"/>' }],   // la nave, y los cuatro en las sogas
    cuenta: {
      n: 'Luz', dice: `La que hay guardada y la que entra. La raya marca los ${HOJA.minimo} que hacen falta para encandilar`, disco: true, ajena: true,
      lee: (P, b) => { const X = P.propio[b], de = techoDe(P, b); return { v: seg(X.luz), de, reloj: X.hasta > P.t ? X.hasta : undefined, tono: X.hasta > P.t ? 'mal' : '', dice: alcanza(P, b), parte: de ? X.luz / de : 0, raya: de > HOJA.minimo ? HOJA.minimo / de : 0 }; },
    },
    unidades: [],
    cosas: { con: { n: 'Hijo del Cóndor', pl: 'Hijos del Cóndor', tecla: 'Mayús+U', dice: 'Cuatro, y caen del cielo', mas: 'Son cuatro Fusileros que caen donde marques, a más de 110 metros de la base del otro. Esa Pista queda 45 segundos sin sacar nada.', contra: 'Puede tirar cuatro Fusileros en cualquier parte del campo. Dejá a alguien con los obreros y en el pueblo de atrás.',
        consejo: (P, b) => { const e = pistaPara(P, b, P.mapa.bases[1 - b].x, P.mapa.bases[1 - b].z), $ = P.ley[b].cosa(P, b, 'con')?.$; return P.eco[b].et >= 3 && e >= 0 && $ && !P.eco[b].hechas.con && P.eco[b].r.c >= $.c && P.eco[b].r.h >= $.h && P.eco[b].r.l >= $.l ? 'Ya pueden caer los Hijos del Cóndor: con Mayús y la U marcás un lugar y en 6 segundos hay cuatro Fusileros ahí. Buscá obreros lejos de su base, o un pueblo que no cuide nadie.' : null; } },
      templo: { n: 'Templo', pl: 'Templos', tecla: 'L', apodo: (P, e) => (P.marca[e] ? DE[TEMPLOS[P.marca[e] - 1]] : ''), dibujo: '<path d="M2.500 21h19M4.500 21v-4h2.500v-3.500h10V17h2.500v4"/><circle cx="12" cy="6.500" r="4"/><path d="M12 10.500v3"/>', dice: `Guarda ${HOJA.guarda} de luz`, mas: `Suma ${HOJA.guarda} de luz a la del Centro. Entran ${HOJA.templos[1]} en ${ETAPAS[1].n}, ${HOJA.templos[2]} en ${ETAPAS[2].n} y ${HOJA.templos[3]} desde ${ETAPAS[3].n}. Los espejos llegan a ${HOJA.alcance} m; desde una de las dos lomas de tu lado, a ${HOJA.altura}. No tira: si lo rompen, se va su parte de la luz.` } },
    ojo: (P, b, ids, x, z) => { const X = P.propio[b]; return X.modo >= CIEGA && llego(X) && (X.x - x) ** 2 + (X.z - z) ** 2 < HOJA.radio ** 2 ? 'Ahí encandila la luz: adentro no tiran' : ''; },
    final: (P, b) => { const X = P.propio[b]; return [['Luz gastada', Math.round(X.usada)], ['Encandilados', X.ciegos], ['Templos perdidos', X.rotos], ...(P.eco[b].hechas.con ? [['Hijos del Cóndor', P.eco[b].hechas.con]] : [])]; },
    // las de las unidades y el final son las de siempre hasta que se juega con sus reglas: ahí hablan los de los templos
    frases: { victoria: ['El Sol no cede nada.'], derrota: ['Mi padre contaba papas.'], sale_nav: ['¡Desde el cielo, como el cóndor!'], salto: ['¡Abran las manos, y a volar!', 'Se cae parado, o no se cae.'], pisan: ['Pisamos. ¿Quién sigue?', 'De la montaña se baja así.'] },
    // lo que se oye, los dos: el disco que se acomoda y la caña que sube; el fogonazo, vidrio y bronce; se corta; y los espejos que caen
    sonidos: {
      nave: { db: -9, dur: 4, eco: 0.3, toca: [['soplo', 0, { color: 'brown', f0: 260, f1: 900, q: 0.8, nivel: 0.5, ataque: 2.2, dur: 3.9 }], ['nota', 0, { tipo: 'sawtooth', f: 74, f1: 104, nivel: 0.12, ataque: 1.8, dur: 3.9, corte: 520 }], ['nota', 1.6, { tipo: 'sine', f: 1480, f1: 740, nivel: 0.14, ataque: 0.3, dur: 1.6 }]] },
      prende: { db: -12, dur: 1.3, eco: 0.35, toca: [['soplo', 0, { f0: 700, f1: 2600, q: 1.4, nivel: 0.16, ataque: 0.12, dur: 0.6 }], ['nota', 0.02, { tipo: 'sine', f: 740, nivel: 0.26, ataque: 0.05, dur: 0.3 }], ['nota', 0.16, { tipo: 'sine', f: 988, nivel: 0.24, ataque: 0.05, dur: 0.34 }], ['nota', 0.3, { tipo: 'sine', f: 1480, nivel: 0.2, ataque: 0.06, dur: 0.7 }], ['nota', 0.3, { tipo: 'sine', f: 1487, nivel: 0.12, ataque: 0.06, dur: 0.7 }]] },
      ciega: { db: -10, dur: 1.6, eco: 0.4, toca: [['soplo', 0, { f0: 5200, f1: 1500, q: 0.6, nivel: 0.42, ataque: 0.003, dur: 0.22 }], ['golpe', 0, { f: 70, dur: 0.18, nivel: 0.4 }], ['chapa', 0, { partes: [{ f: 1180, q: 60, g: 0.2, decay: 0.9 }, { f: 1770, q: 70, g: 0.14, decay: 0.7 }, { f: 2660, q: 80, g: 0.09, decay: 0.4 }] }], ['nota', 0.01, { tipo: 'sine', f: 2220, f1: 2960, nivel: 0.12, ataque: 0.02, dur: 0.9 }], ['nota', 0.01, { tipo: 'sine', f: 2236, f1: 2974, nivel: 0.1, ataque: 0.02, dur: 0.9 }], ['nota', 0, { tipo: 'triangle', f: 370, f1: 555, nivel: 0.18, ataque: 0.01, dur: 0.5 }]] },
      corta: { db: -16, dur: 0.8, eco: 0.25, toca: [['nota', 0, { tipo: 'sine', f: 988, nivel: 0.24, ataque: 0.01, dur: 0.14 }], ['nota', 0.12, { tipo: 'sine', f: 740, f1: 700, nivel: 0.24, ataque: 0.02, dur: 0.3 }], ['soplo', 0.05, { f0: 1900, f1: 500, q: 1.2, nivel: 0.12, ataque: 0.03, dur: 0.35 }]] },
      hambre: { db: -9, dur: 2.6, eco: 0.5, toca: [['nota', 0, { tipo: 'sawtooth', f: 294, f1: 98, nivel: 0.24, ataque: 0.02, dur: 1.5, corte: 900 }], ['nota', 0, { tipo: 'sawtooth', f: 311, f1: 104, nivel: 0.18, ataque: 0.02, dur: 1.5, corte: 900 }], ['soplo', 0, { color: 'brown', f0: 1600, f1: 160, q: 0.7, nivel: 0.5, ataque: 0.02, dur: 1.2 }], ['chapa', 0.5, { partes: [{ f: 262, q: 30, g: 0.34, decay: 0.8 }, { f: 700, q: 30, g: 0.12, decay: 0.5 }] }], ['chapa', 0.74, { partes: [{ f: 233, q: 30, g: 0.34, decay: 1 }, { f: 620, q: 30, g: 0.12, decay: 0.6 }] }], ['golpe', 0.74, { f: 44, dur: 0.6, nivel: 0.5 }]] },
    },
    no: {
      templos: (eco) => { const n = HOJA.templos[eco?.et ?? 1], s = ETAPAS.findIndex((_, k) => HOJA.templos[k] > n); return [`Ya hay ${n} Templos: ${s > 0 ? `en ${ETAPAS[s].n} entra otro` : 'más no van'}`, `Ya hay ${n}`]; }, alcance: ['Los espejos no llegan: faltan {m} m. Un Templo más cerca, o en una loma', 'No llega'], poca: ['Falta luz: {falta} más. Apagada, junta sola', 'Falta luz'],
      apunta: ['Primero alumbrá ahí: encandila el segundo toque', 'Primero ahí'], nadie: ['Ahí no hay a quién encandilar', 'No hay nadie'], cegando: ['El fondo se gasta mientras encandila', 'No ciega'], apagada: ['Ya está apagada, juntando', 'Apagada'],
      espera: ['Sol Hambriento: faltan {n} s', 'A oscuras'], ocupada: ['La Pista está ocupada: faltan {n} s. Con otra Pista cae otra tanda', 'Pista ocupada'], sinpista: ['Salen de una Pista de vuelo: hace falta una en pie', 'Falta una Pista'],
    },
  },
};
