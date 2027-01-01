/** Alta Mar: mercantes que viven de la red y del peaje, más contadores y estibadores que piratas. Pontones, contenedores, plumas de un pie y el faro de la Cámara de Compensación.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/HSN.js. */
import { T, UNI } from '../nucleo/datos.js';
import { HOJA, casa, punta, porMinuto, enRuta, rutaDe, cargueros, entroSolo } from '../nucleo/propio/HSN.js';

const num = (n) => Math.round(n).toLocaleString('es-AR'), esCar = (P, i) => P.tipo[i] === T.car, suyo = (P, b, p) => p >= 0 && P.vivo[p] && P.tipo[p] === T.pueblo && P.bando[p] === b, nombre = (P, p) => P.mapa.pueblos[P.pueblos.indexOf(p)]?.n ?? 'El pueblo';
/** Lo que paga esa ruta, para el cursor y las tarjetas. */
const paga = (P, b, p) => `+${num(punta(P, b, p))} por punta · ${num(porMinuto(P, b, p))} por minuto`;
const LIBRO = '<path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9 8h6M9 11.5h4"/>', CAMION = '<path d="M2 17h2M8 17h7M19 17h3v-5l-3-3.5h-3V17M2 17V8h13v9M6 8v9M10.5 8v9"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>';

export default {
  n: 'Alta Mar', el: 'la Alta Mar', largo: 'Nación de Mercado de Alta Mar',
  quienes: 'Marinos de la red y del peaje. Donde paran, arman el puerto.',
  color: 0x0f95a6, tinta: '#4fa9b8', tonos: ['#14808f', '#0f5d69', '#0a4049'],
  escudo: { fondo: '#0a2f36', filo: '#4fa9b8', dibujo: '<path d="M11.5 31h19M12 16.7h11M26.5 31V20.5M23.5 20.5h10v5"/><path d="M13.5 30l1.5-11.7h5L21.5 30zM14.3 14.5v-3l3.2-3.7 3.2 3.7v3z" fill="#4fa9b8" stroke="none"/>' },
  apodo: { fus: 'Fusil Monzón', at: 'Lanzador Arpón', exp: 'Corredor de Muelle', tan: 'Orca', nav: 'Petrel', art: 'Tifón', bes: 'Kraken' },
  edificios: { centro: 'Cámara de Compensación', fabrica: 'Kaiyo Armor Works', pista: 'Pacific Wing', arsenal: 'Harbor Arms', canon: 'Straits Ordnance' },
  automata: false,
  tarjeta: [
    'Le entran 36 por minuto sin hacer nada, y sus barcos son los mejores.',
    'Mandás Cargueros a un pueblo tuyo (W): van y vienen solos, y cuanto más lejos, más pagan. A cambio, su tropa de tierra aguanta un poco menos: el Fusilero, 169 y no 182.',
    'Se le gana en tierra, donde aguanta un poco menos. Y el que rompe un Carguero se queda con la carga.',
  ],
  unica: 'Contenedor: de lo que te rompan al lado, vuelve un cuarto.',
  lema: 'Nadie ataca dos veces un convoy asegurado.',
  voz: { todas: 'Kofi Aldana', seguro: 'La Aseguradora', atacan: 'Cubierta' },
  avisos: {
    asaltado: { mio: 'Te asaltaron un Carguero: se llevaron {n}', tono: 'mal', frase: 'mal' },
    botin: { suyo: 'Carga ajena: {n} para vos', tono: 'bien' },
    sinpuerto: { mio: 'Ese puerto ya no es nuestro: los Cargueros vuelven', tono: 'ambar' },
    seguro: { mio: 'Estaba asegurado: vuelven {n}', tono: 'bien', frase: 'seguro' },
  },
  // lo que sólo se ve con las reglas de cada una: qué va en cada campo, en src/facciones/index.js. Lo que se dibuja en el campo, en src/vista/propio/HSN.js
  propio: {
    unidades: ['ctn'],   // las que ya tienen modelo, public/unidades/HSN_ctn.json. El Carguero lo pinta su vista
    modelos: ['car'],    // es de PROPIOS, para que su foto salga en la tira: public/img/HSN_p.webp
    verbo: {
      v: 'flete', n: 'Flete', forma: 'punto', como: 'Clic en un pueblo tuyo', quien: esCar, solo: 1, elegi: 'Elegí Cargueros', dibujo: CAMION, fijos: ['cargueros', 'sincasa', 'quienes'], ayuda: 'Un Carguero va y viene solo entre un pueblo tuyo y el Centro, y cobra en cada punta. Sin elegir ninguno, van los que están parados',
      lee: (P, b) => { const n = enRuta(P, b).length, t = cargueros(P, b).length; return { dice: t ? `${n} de ${t} en ruta` : 'sin Cargueros', pie: 'a un pueblo tuyo' }; },
      dice: (P, b, o) => (suyo(P, b, o.blanco) ? paga(P, b, o.blanco) : ''),
      // con un Carguero parado, una vez
      consejo: (P, b) => { const L = P.pueblos.filter((p) => P.bando[p] === b); return L.length && cargueros(P, b).length > enRuta(P, b).length ? `Tenés un Carguero parado. Apretá la W y hacé clic en ${L.length > 1 ? 'tu pueblo más lejano' : 'tu pueblo'}: va y viene solo, y cobra en cada punta.` : null; },
    },
    clic: [{ v: 'flete', n: 'Flete', cuando: (P, b, ids, blanco) => suyo(P, b, blanco) && ids.length > 0 && ids.every((i) => esCar(P, i)), dice: (P, b, o) => paga(P, b, o.blanco) }],   // con puros Cargueros elegidos, el clic derecho en un pueblo propio ya es eso
    cuenta: { n: 'Entró sola', dibujo: LIBRO, dice: 'Lo que entró sin que nadie lo junte en el último minuto: lo de siempre y los Cargueros', lee: (P, b) => { const n = entroSolo(P, b), f = (P.propio[b].pagos ?? []).reduce((s, [t, v]) => s + (P.t - t < HOJA.libro ? v : 0), 0); return { v: Math.round(n), dice: 'sola por min', globo: `: ${num(n)} en el último minuto. ${num(n - f)} de siempre${f ? ` y ${num(f)} de los Cargueros` : '. Con Cargueros entra más: salen del Centro'}` }; } },
    // una tarjeta por ruta, de la que más paga a la que menos
    filas: (P, b) => { const R = new Map(); for (const f of enRuta(P, b)) R.set(f.p, [...(R.get(f.p) ?? []), f]); return [...R].map(([p, L]) => { const mal = L.some((f) => f.huye), n = L.length * porMinuto(P, b, p); return { n: nombre(P, p), dice: mal ? `${L.length} · les tiran` : `${L.length} · ${num(n)}/min`, tono: mal ? 'mal' : '', ids: L.map((f) => f.i), x: P.x[p], z: P.z[p], orden: n }; }).sort((q, w) => w.orden - q.orden); },
    cosas: {
      ctn: {
        n: 'Contenedor', pl: 'Contenedores', tecla: 'U', dice: 'Devuelve un cuarto', mas: `De cada cosa tuya que te rompan a menos de ${HOJA.cubre}\u00a0m vuelve un cuarto de lo que salió. Lo que demolés no cuenta, y dos juntos no suman.`, contra: 'Tiene un Contenedor: de lo que le rompés cerca, recupera un cuarto. Rompelo a él primero.',
        campo: { como: 'exp', talle: { r: 3.5, alto: 4.1, barra: 4.4, celdas: 7 }, cuerpo: { ma: 1.7, ml: 3, alto: 1.7, boca: 2, tam: 0.95 }, oruga: true, radio: ['tan', 1.12], motor: 'tan', tiro: 'ametralla' },
      },
      car: {
        n: 'Carguero', pl: 'Cargueros', tecla: 'U', dibujo: CAMION, dice: 'Trae plata de lejos', mas: 'Va y viene solo entre un pueblo tuyo y el Centro (W), y cobra en cada punta: cuanto más lejos, más. No tira, y el que lo rompe se queda con la carga.', contra: 'Tiene Cargueros: van y vienen de sus pueblos con plata encima, y no tiran. El que rompe uno en el camino se queda con la carga.',
        consejo: (P, b) => { if (cargueros(P, b).length || P.eco[b].r.h < UNI.car.$.h) return null; const p = P.pueblos.filter((p) => P.bando[p] === b).sort((q, w) => porMinuto(P, b, w) - porMinuto(P, b, q))[0]; return p === undefined ? null : `Ya tenés ${nombre(P, p)}. Un Carguero trae de ahí ${num(porMinuto(P, b, p))} por minuto, solo: sale del Centro por ${UNI.car.$.h} de chatarra, y con la W le decís adónde.`; },
        campo: { como: 'exp', talle: { r: 3.6, alto: 3.6, barra: 4.2, celdas: 5 }, cuerpo: { ma: 1.3, ml: 3.4, alto: 1.4, boca: 0, tam: 0.8 }, radio: ['obr', 0.92], motor: 'exp' },
      },
    },
    // cómo va cada uno, en su ficha
    como: (P, i) => { if (!esCar(P, i)) return ''; const f = rutaDe(P, i); return !f ? 'Sin ruta' : f.huye === 2 ? 'Escondido' : f.huye ? 'Escapa' : f.n > 0 ? `Lleva ${num(f.n)}` : 'Va a cargar'; },
    final: (P, b) => { const X = P.propio[b]; return [['Por carga', Math.round(X.carga ?? 0)], ['Por seguros', Math.round(X.seguro ?? 0)], ['Le asaltaron', Math.round(X.robado ?? 0)]]; },
    consejo: { obreros: 'Con dos Cargueros a tu pueblo más lejano entra lo de dos obreros más, y no gastan los campos (W).' },
    frases: {
      arranca: ['El mar no tiene dueño. Tiene peaje.'], gesto: ['Anotado: qué lleva, adónde y quién lo pagó.', 'Todo barco que pasa paga, en carga o en silencio.', 'Suelten amarras. El libro queda abierto.'], mal: ['¡Nos abordaron uno! Eso va a la cuenta.', 'Se llevaron la carga. Que alguien cuide esa ruta.'],
      seguro: ['Siniestro cubierto. Firme acá.', 'Estaba asegurado. Pague la prima y siga.'], sale_ctn: ['El Blindado, sellado y con póliza.'], sale_car: ['Carguero listo. ¿A qué puerto?'], perdido: ['Un puerto menos en el libro.'],
    },
    // un puerto: el pito corto del que manda, la chapa del contenedor y el sello en la póliza
    sonidos: {
      cobra: { db: -21, dur: 0.8, eco: 0.25, toca: [['chapa', 0, { partes: [{ f: 196, q: 18, g: 0.3, decay: 0.22 }, { f: 412, q: 22, g: 0.14, decay: 0.16 }], roce: 0.01 }], ['nota', 0.1, { tipo: 'sine', f: 880, nivel: 0.2, ataque: 0.005, dur: 0.22 }], ['nota', 0.18, { tipo: 'sine', f: 1320, nivel: 0.18, ataque: 0.005, dur: 0.4 }]] },
      seguro: { db: -17, dur: 0.9, eco: 0.25, toca: [['golpe', 0, { f: 120, dur: 0.1, nivel: 0.6 }], ['soplo', 0, { f0: 2400, f1: 1200, q: 0.8, nivel: 0.12, ataque: 0.005, dur: 0.08 }], ['nota', 0.12, { tipo: 'sine', f: 588, nivel: 0.2, ataque: 0.01, dur: 0.3 }], ['nota', 0.24, { tipo: 'sine', f: 784, nivel: 0.2, ataque: 0.01, dur: 0.5 }]] },
      asalto: { db: -11, dur: 1.6, eco: 0.35, toca: [['chapa', 0, { partes: [{ f: 131, q: 22, g: 0.4, decay: 0.6 }, { f: 311, q: 26, g: 0.2, decay: 0.4 }], roce: 0.02 }], ['golpe', 0.02, { f: 62, dur: 0.3, nivel: 0.7 }], ['nota', 0.3, { tipo: 'triangle', f: 523, f1: 392, nivel: 0.24, ataque: 0.01, dur: 0.5 }]] },
    },
    no: {
      cargueros: ['Todavía no tenés Cargueros: salen del Centro, a 90 de chatarra', 'Hacé uno'], quienes: ['Todos tus Cargueros ya tienen ruta. Elegí a los que quieras mandar a otra', 'Elegí Cargueros'], ajeno: ['Tiene que ser un pueblo tuyo', 'Un pueblo tuyo'], sincasa: ['Hace falta un Centro en pie: es la otra punta', 'Falta el Centro'],
      nocruza: ['Está del otro lado del agua: hace falta un Astillero para cruzar', 'Hay agua'], yava: ['Ya va y viene de ahí', 'Ya va'],
    },
  },

  // cómo suena: un pito de contramaestre; los tiros, secos y con cola larga de agua abierta
  timbre: {
    radio: { onda: 'sine', nota: 880, aire: 0.5, brillo: 0.12 },
    elige: [[0, 1], [0.12, 1.26]], mover: [[0, 1.26], [0.09, 1], [0.18, 1.26]], atacar: [[0, 1.26], [0.07, 1.5], [0.14, 1.26], [0.21, 1.5]],
    tiro: { de: 'seco', tono: 1.05, cola: 1.2 },
  },

  // las primeras de cada orden salen de la radio del shooter; el resto sigue esa voz: todo es barco, aun en tierra firme
  frases: {
    elige: ['A bordo.', 'Con vos, capitán.', 'Vuelvo con la marea.', 'Listo en cubierta.'],
    mover: ['En tu estela.', 'Suelten amarras.', 'Rumbo puesto.', 'Avante, sin apuro.'],
    atacar: ['Lo tengo a proa.', 'Fuego por la borda.', 'Todos pagan. Con gusto.', 'Ese se va a pique.'],
    avanzar: ['Proa al frente y ojo al agua.', 'Avante toda.'],
    parar: ['A la deriva, pero con ganas.', 'Máquinas quietas.'],
    guardia: ['Anclados acá.', 'Guardia en la borda.'],
    dispersar: ['Ábranse, que hay oleaje.'],
    atacan: ['¡Hago agua!', '¡Nos dan por babor!'],
    perdida: ['El mar se llevó a uno.', 'Una litera vacía.'],
    llega: ['Tocamos puerto.'],
    nohaypaso: ['Mar picado, no llego.'],
    juntar: ['Se carga la bodega.', 'Al muelle con todo.'],
    construir: ['Acá va el muelle.', 'Bajen el pontón.'],
    ayudar: ['Listo, a cubierta.', 'Tapo la vía de agua.'],
    reunion: ['Echen el ancla ahí.'],
    producir: ['Al astillero.', 'Pidan tripulación.'],
    campana: ['¡Todos bajo cubierta!', '¡Cierren las escotillas!'],
    trueque: ['Anotado en el Libro de Fletes.'],
    levantado: ['Bien calzado en tierra.', 'Otra bandera en el muelle.'],
    sale: ['Botado y a flote.', 'Uno más en la lista de a bordo.'],
    etapa: ['Cambió la marea.', 'Subió el agua, y nosotros con ella.'],
    mejora: ['Casco nuevo, viejas mañas.', 'Quedó mejor que de astillero.'],
    plata: ['La bodega está vacía.', 'Los libros no cierran.'],
    cupo: ['No quedan literas.', 'Hacen falta camarotes.'],
    base: ['¡Atacan el puerto!', '¡Fuego en el muelle!'],
    obreros: ['¡Están sobre los estibadores!', '¡Nos pegan en la descarga!'],
    agotado: ['Acá no queda nada que cargar.', 'Fondo limpio. A otra parte.'],
    sintrabajo: ['Hay gente mirando el agua.'],
    pueblo: ['Un puerto más, un peaje más.', 'Ya amarramos ahí.'],
    perdido: ['Nos soltaron las amarras.', 'Un puerto menos.'],
    dominio: ['Cinco puertos nuestros. A aguantar.'],
    victoria: ['Cada barco que pasa, paga.'],
    derrota: ['El mar se acuerda de las deudas.'],
    tipos: {
      fus: { elige: ['Marinero en tierra.', 'Pie firme, aunque se mueva.'] },
      at: { elige: ['Arpón cargado.', 'Traigan uno grande.'], atacar: ['Arpón al agua.'] },
      exp: { elige: ['Ya piso la orilla.', 'Seis ruedas y buena vista.'], mover: ['Camino por la arena.'] },
      tan: { elige: ['Orca en tierra, y con hambre.', 'Que rompan contra mí.'], atacar: ['Embisto.'] },
      art: { elige: ['Tifón a la espera.', 'Marcame el rumbo.'], atacar: ['Andanada larga.'] },
      nav: { elige: ['Petrel al viento.', 'De acá se ve la costa.'], mover: ['Viento de cola.'] },
      obr: { elige: ['Estibador listo.', 'Mandame, contramaestre.'], mover: ['Voy al muelle.'], atacar: ['¡A fierrazos!'], construir: ['Se calza y se remacha.'] },
      bes: { elige: ['Kraken en tierra firme.', 'El mar llegó hasta acá.'], mover: ['Cuatro orugas, un solo rumbo.'], atacar: ['Batería principal, fuego.'] },
    },
  },
};
