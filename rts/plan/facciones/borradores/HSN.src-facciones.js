/** Alta Mar: mercantes que viven de la red y del peaje, más contadores y estibadores que piratas. Pontones, contenedores, plumas de un pie y el faro de la Cámara de Compensación.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): la cuenta y las reglas están en src/nucleo/propio/HSN.js. */
import { T } from '../nucleo/datos.js';
import { enTregua } from '../nucleo/propio/reglas.js';
import { flete, cuantosVan, pasoEn, aduana, entro, peaje, REDONDEL, POR_PUEBLO } from '../nucleo/propio/HSN.js';

const carguero = (P, i) => P.tipo[i] === T.car, barco = (P, i) => P.tipo[i] === T.bar || P.tipo[i] === T.arp;
/** El pueblo que se está señalando: el de abajo del cursor, o uno a menos de 14 m de su pared. */
const pueblo = (P, x, z, blanco) => (P.pueblos.includes(blanco) ? blanco : P.pueblos.find((p) => P.alBorde(p, x, z) < 14));
const DE = { c: 'comida', h: 'chatarra', l: 'litio' };
/** «+41 por punta»: lo que se decide es cuál ruta, y eso es el número. */
const diceRuta = (P, b, o, no) => { const p = o.blanco, n = P.pueblos.indexOf(p); return no || n < 0 ? '' : `+${flete(P, b, p)} por punta: allá, ${DE[P.mapa.pueblos[n].da]}${P.bando[p] === 1 - b ? ', y la mitad es para él' : ''}. Van ${cuantosVan(P, b, p)} de ${POR_PUEBLO}`; };
const diceAduana = (P, b, o, no) => { const q = P.mapa.pasos[o.n]; return no || !q ? '' : `${q.nombre}: ancla y cobra a ${REDONDEL} m${aduana(P, b, o.n) >= 0 ? '. Ya hay una cobrando' : aduana(P, 1 - b, o.n) >= 0 ? '. Ahí ya cobra la otra' : ''}`; };

export default {
  n: 'Alta Mar', el: 'la Alta Mar', largo: 'Nación de Mercado de Alta Mar',
  quienes: 'Marinos de la red y del peaje. Donde paran, arman el puerto.',
  color: 0x0f95a6, tinta: '#4fa9b8', tonos: ['#14808f', '#0f5d69', '#0a4049'],
  escudo: { fondo: '#0a2f36', filo: '#4fa9b8', dibujo: '<path d="M11.5 31h19M12 16.7h11M26.5 31V20.5M23.5 20.5h10v5"/><path d="M13.5 30l1.5-11.7h5L21.5 30zM14.3 14.5v-3l3.2-3.7 3.2 3.7v3z" fill="#4fa9b8" stroke="none"/>' },
  apodo: { tan: 'Orca', nav: 'Petrel', art: 'Tifón', bes: 'Kraken' },
  edificios: { centro: 'Cámara de Compensación', fabrica: 'Kaiyo Armor Works', pista: 'Pacific Wing', arsenal: 'Harbor Arms', canon: 'Straits Ordnance' },
  automata: false,

  // cómo suena: un pito de contramaestre; los tiros, secos y con cola larga de agua abierta
  timbre: {
    radio: { onda: 'sine', nota: 880, aire: 0.5, brillo: 0.12 },
    elige: [[0, 1], [0.12, 1.26]], mover: [[0, 1.26], [0.09, 1], [0.18, 1.26]], atacar: [[0, 1.26], [0.07, 1.5], [0.14, 1.26], [0.21, 1.5]],
    tiro: { de: 'seco', tono: 1.05, cola: 1.2 },
  },

  // las primeras de cada orden salen de la radio del shooter; el resto sigue esa voz: todo es barco, aun en tierra firme
  frases: {
    elige: ['A bordo.', 'Con vos, capitán.', 'Vuelvo con la marea.', 'Listo en cubierta.'],
    // las cuatro de sus reglas
    arranca: ['No tenemos frontera: tenemos una ruta. Y cobramos el paso.'],
    gesto: ['Suelten amarras, que hay carga.'],
    propio: ['Casillas nuevas, los mismos precios.'],
    mal: ['Perdimos una casilla.', 'Salvar los libros contables.'],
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
      car: { elige: ['Carga a bordo.', '¿Qué puerto?'], mover: ['Vamos sin carga, que conste.'], atacan: ['¡Nos asaltan en la mitad!'], perdida: ['Estaba asegurado.'] },
      bar: { elige: ['Casilla lista.', 'Marines en la baranda.'], mover: ['Levamos.'], guardia: ['Ancla al fondo y tarifa a la vista.'] },
      arp: { elige: ['Arpón grande en cubierta.'], atacar: ['Ese es de los grandes.'] },
      bes: { elige: ['Kraken en tierra firme.', 'El mar llegó hasta acá.'], mover: ['Cuatro orugas, un solo rumbo.'], atacar: ['Batería principal, fuego.'] },
    },
  },

  /* ---- sus reglas */
  tarjeta: ['Vive de llevar carga y de cobrarte el paso.', 'Trazás rutas: cuanto más largas, más dan y más fácil es que te las roben. Y anclás barcazas en los pasos para que el otro pague al entrar. No tomás pueblos: comerciás.', 'Asaltale los cargueros a mitad de camino, que lo que llevan te lo quedás vos. Y rompele las aduanas que estén solas.'],
  voz: { gesto: 'El capitán de puerto', todas: 'El del Libro de Fletes' },
  avisos: {
    aduana: { mio: 'Aduana puesta. {paso}: desde ahora cobra', suyo: 'Te pusieron una aduana. {paso}: entrar cuesta la décima parte', tono: 'ambar' }, peaje: { mio: 'Peaje: +{n}. {paso}', suyo: 'Te cobraron {n} de peaje. {paso}' },
    asaltan: { mio: 'Le tiran a un carguero: corre al puerto', tono: 'ambar' }, asalto: { mio: 'Te asaltaron: se llevaron el carguero y {n} de carga', suyo: 'Rompiste un carguero: la carga es tuya, +{n}', tono: 'ambar' },
    casilla: { mio: 'Perdiste una aduana: el paso quedó libre', suyo: 'Se quedaron sin una aduana: se pasa gratis' }, leva: { mio: 'Levó: no tira ni cobra', suyo: 'Una barcaza levó: ahora no tira' },
  },
  propio: {
    verbo: { v: 'ruta', n: 'Ruta', forma: 'punto', quien: carguero, elegi: 'Elegí cargueros', ayuda: 'Los cargueros elegidos van y vienen solos entre tu Centro y ese pueblo', dibujo: '<path d="M3 15h14l-2 4H5zM6 15v-4h7v4"/><path d="M4 6h15M16 3l3 3-3 3"/>', arma: (P, b, o) => ({ blanco: pueblo(P, o.x, o.z, o.blanco) }), dice: diceRuta },
    otros: [{ v: 'aduana', n: 'Aduana', forma: 'punto', quien: barco, elegi: 'Elegí barcazas', ayuda: 'Las barcazas elegidas van a ese paso, anclan y cobran al que entra', dibujo: '<path d="M12 3v16M12 7h5M12 7H7"/><path d="M4 13c0 4 4 6.500 8 6.500s8-2.500 8-6.500"/>', arma: (P, b, o) => { const n = pasoEn(P, o.x, o.z, REDONDEL); return { n: n < 0 ? undefined : n, blanco: undefined }; }, dice: diceAduana }],
    clic: [
      { v: 'ruta', cuando: (P, b, ids, blanco) => P.pueblos.includes(blanco) && ids.every((i) => carguero(P, i)), dice: diceRuta },
      // encima de un pueblo el clic derecho sigue siendo ir contra él: para cobrar ahí se señala el suelo de al lado
      { v: 'aduana', cuando: (P, b, ids, blanco, p) => { if (blanco >= 0 || !ids.every((i) => barco(P, i)) || !ids.some((i) => P.tipo[i] === T.bar)) return false; const n = pasoEn(P, p.x, p.z); return n >= 0 && { n }; }, dice: diceAduana },
    ],
    cuenta: { n: 'Último minuto', dice: 'Lo que entró por fletes y por peaje en los últimos 60 segundos', dibujo: '<path d="M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h4"/>', lee: (P, b) => ({ v: entro(P, b) }) },
    pueblo: (P, b, p) => `Acá no se toman: se comercia. Paga ${flete(P, b, p)} por punta${P.bando[p] === 1 - b ? ', la mitad para él' : ''}, y van ${cuantosVan(P, b, p)} de ${POR_PUEBLO}`,
    // antes de meterse en un redondel que cobra, el otro ve cuánto le sale
    ojo: (P, b, ids, x, z) => { const q = pasoEn(P, x, z, REDONDEL), v = q >= 0 && aduana(P, b, q) >= 0 && !enTregua(P) ? peaje(P, b, ids, q) : 0; return v ? `Peaje: ${v}` : ''; },
    final: (P, b) => { const X = P.propio[b]; return [['Por fletes', X.porFlete], ['Por peaje', X.porPeaje], ['Le asaltaron', X.robado]]; },
    cosas: {
      cuartel: { n: 'Astillero', pl: 'Astilleros', dice: 'Barcazas y Arponeras', mas: 'Saca barcos y nada más: Barcazas desde el principio y Arponeras desde Villa. Si marcás un paso como punto de reunión, la que sale va y ancla ahí.' },
      car: { n: 'Carguero', pl: 'Cargueros', tecla: 'F', dibujo: '<path d="M2 14h20l-3 6H5zM5 14V9h5v5M11 14V7h5v7"/>', dice: 'Lleva carga a un pueblo', mas: 'Con la W le das una ruta y va y viene solo. Cobra en cada punta: el doble de lejos, cuatro veces más. Cinco por pueblo. No tira, y si le tiran corre al puerto más cercano.' },
      bar: { n: 'Barcaza', pl: 'Barcazas', tecla: 'F', dibujo: '<path d="M2 13h20l-3 6H5zM8 13V9h6v4M14 10h6"/>', dice: 'Ancla en un paso y cobra', mas: 'Tira sólo anclada, que es dos segundos quieta. En uno de los cinco pasos le cobra a todo lo que entra por tierra la décima parte de lo que vale.', gana: 'fusilero y explorador', pierde: 'antitanque y tanque' },
      arp: { n: 'Arponera', pl: 'Arponeras', tecla: 'R', dibujo: '<path d="M2 13h20l-3 6H5zM9 13V9h4v4M11 9l9-5M17 4h3v3"/>', dice: 'Contra los tanques', mas: 'El mismo casco, con un arpón de 130 cada tres segundos. También tira sólo anclada, y no cobra peaje.', gana: 'tanque', pierde: 'fusilero' },
    },
    no: { lleno: [`Ya van ${POR_PUEBLO} a ese pueblo: abrí otra ruta`, 'Lleno'], carguero: 'Eso lo hacen los cargueros', barcaza: 'Para cobrar hace falta una barcaza', pueblo: 'Señalá un pueblo', paso: 'Señalá uno de los cinco pasos', maximo: ['Ocho obreros es el tope', 'Al máximo'] },
  },
};
