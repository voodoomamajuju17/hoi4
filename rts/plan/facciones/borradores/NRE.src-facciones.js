/** Roma: legiones que marchan en formación y levantan un campamento donde paran.
 *  Qué es cada campo: ver src/facciones/index.js. Desde `tarjeta` hasta `propio`, lo que sólo se usa con las reglas de cada una; la regla está en nucleo/propio/NRE.js y lo que se pinta, en vista/propio/NRE.js. */
import { HOJA, LEGIONES, SUELTA, ACAMPADA, PLANTADA, comeAca, deCual, hilera, tierraDe } from '../nucleo/propio/NRE.js';

const CASTRA = '<path d="M3 20v-6l3-3 3 3 3-3 3 3 3-3 3 3v6zM12 11V4l5 2-5 2"/>', ESTA = { [SUELTA]: 'Marcha', [PLANTADA]: 'Plantada', [ACAMPADA]: 'Acampada' };
/** Cuál de las tres tiene más fama, y qué dice cada una: el contador es uno solo. */
const mejor = (P, b) => P.propio[b].leg.reduce((m, L) => (L.ids.length && (!m || L.roto > m.roto) ? L : m), null);
/** Lo que va al lado del cursor mientras se elige dónde: qué se come ahí. De la que no se va ya avisa el motivo. */
function ahi(P, b, o, no) {
  if (no) return ''; const { L } = hilera(P, b, o), X = P.propio[b], p = L[0]; if (!p) return ''; const q = comeAca(P, b, p.x, p.z), quien = L.map((p) => LEGIONES[p.n]).join(', '); return `${quien}: ${q === 'pueblo' ? 'come del pueblo' : q ? `quedan ${Math.round(HOJA.hasta - (tierraDe(X, p.x, p.z)?.q ?? 0))} de comida` : 'tierra pelada, no come'}`;
}

export default {
  n: 'Roma', el: 'Roma', largo: 'Neo Imperio Romano',
  quienes: 'Legiones otra vez en marcha. Donde paran, levantan una ciudad.',
  color: 0x701a28, tinta: '#c9bdb4', tonos: ['#8a2b3c', '#651f2c', '#44151e'],
  escudo: { fondo: '#3f0f1a', filo: '#c9964a', dibujo: '<path d="M10.5 17.5 21 10l10.5 7.5zM14 18v10.5M21 18v10.5M28 18v10.5M12.5 30.5h17"/>' },
  apodo: { fus: 'Fusil Pilum', at: 'Lanzador Scorpio', tan: 'Legionario', nav: 'Aquila', art: 'Ballista', bes: 'Onagro' },
  edificios: { centro: 'Foro', deposito: 'La Annona', cuartel: 'Armería Pretoriana', fabrica: 'Blindados Legio', pista: 'Águilas de Júpiter', arsenal: 'Forjas Imperiales', canon: 'Tormenta de Marte' },
  automata: false,

  // cómo suena: una trompeta corta; los tiros, pesados y largos
  timbre: {
    radio: { onda: 'sawtooth', nota: 392, aire: 0.8, brillo: 0.08 },
    elige: [[0, 1], [0.09, 1.5]], mover: [[0, 1], [0.09, 1], [0.16, 1.5]], atacar: [[0, 1.5], [0.07, 1.5], [0.14, 1.5], [0.21, 2]],
    tiro: { de: 'sucio', tono: 0.92, cola: 1.15 },
  },

  tarjeta: ['Tres legiones y ningún soldado suelto. De frente les duele mucho menos.', 'Con la W elegís dónde se planta cada una: ahí come, se repone y construye. La que más gana se hace famosa: pelea mejor, pero si la sacás de una pelea tarda veinte segundos en hacerte caso.', 'Entrale por dos lados, o con Artillería. Y la del águila encendida no se va enseguida: cerrala por atrás.'],
  voz: { arranca: 'Arbogast', gesto: 'Vasilescu', propio: 'Aydın', mal: 'Arbogast', todas: 'Vasilescu' },
  avisos: {
    noseva: { suyo: 'La {leg} de ellos no se va: cerrala por atrás', tono: 'ambar' },
    sale: { mio: 'La {leg} ya sale', tono: 'bien' },
    acampa: { mio: 'La {leg} levantó campamento', tono: 'bien' },
    acampapelada: { mio: 'La {leg} acampó en tierra pelada: ahí no come', tono: 'ambar' },
    pelada: { mio: 'La {leg} se comió todo: esa tierra quedó pelada', tono: 'ambar' },
    veterana: { mio: 'La {leg} es Veterana: pega más y aguanta más', suyo: 'La {leg} de ellos ya es Veterana', tono: 'bien' },
    famosa: { mio: 'La {leg} es Famosa. Podés darle la tierra', suyo: 'La {leg} de ellos ya es Famosa', tono: 'bien' },
    tierra: { mio: 'La {leg} tiene su tierra', suyo: 'La {leg} de ellos se quedó a sembrar: es una menos', tono: 'bien' },
    colonia: { mio: 'Se perdió la Colonia de la {leg}', suyo: 'Cayó la Colonia de la {leg}', tono: 'mal' },
    cayo: { mio: 'Cayó entera la {leg}', suyo: 'Cayó entera la {leg} de ellos', tono: 'mal' },
    aguila: { mio: 'Se perdió el águila de la {leg}', suyo: 'La {leg} de ellos perdió el águila', tono: 'mal', frase: 'mal' },
  },
  propio: {
    verbo: { v: 'planta', n: 'Plantar', forma: 'linea', quien: 'tropa', ayuda: 'El punto dice dónde se para la legión; la flecha, para dónde mira. A los diez segundos sin tiros, acampa', dibujo: '<path d="M5 3h14v11l-7 7-7-7zM12 3v18M5 10h14"/>', dice: ahi },
    otros: [{ v: 'tierra', n: 'Dar tierra', forma: 'ya', quien: 'tropa', ayuda: 'Una Famosa acampada se queda ahí para siempre, y el campamento pasa a ser una Colonia que da comida', dibujo: '<path d="M3 20h18M4 16c4-3 12-3 16 0M12 13V5M12 8c-3 0-4-2-4-4 3 0 4 2 4 4zm0 2c3 0 4-2 4-4-3 0-4 2-4 4z"/>' }],
    cuenta: { n: 'Fama', dice: 'Lo que rompió la legión que más rompió. Con 500 es Veterana; con 1.200, Famosa', dibujo: 'galon', lee: (P, b) => { const L = mejor(P, b); return { v: L ? Math.round(L.roto) : 0, de: HOJA.fama[L?.nivel ?? 0], reloj: P.propio[b].leg.find((L) => L.noVa > P.t)?.noVa }; }, ajena: true },
    filas: (P, b) => P.propio[b].leg.map((L, n) => { const va = L.ids.length; return { n: LEGIONES[n], dice: !va ? 'Sin gente' : L.noVa > P.t ? 'No se va' : ESTA[L.estado] + (va < HOJA.hombres ? ` ${va}/${HOJA.hombres}` : ''), reloj: L.noVa > P.t ? L.noVa : undefined, tono: !va || L.noVa > P.t ? 'mal' : L.estado === ACAMPADA && comeAca(P, b, L.x, L.z) ? 'bien' : '', ids: L.ids, x: L.x, z: L.z }; }),
    pueblo: (P, b, p) => (P.bando[p] === 2 ? 'Se toma con una legión acampada al lado 15 s' : 'Se toma con una legión plantada al lado 40 s, si no lo cuida nadie'),
    final: (P, b) => [['Colonias', P.propio[b].colonia.filter((e) => e >= 0).length]],
    cosas: {
      leg: { n: 'Legión', pl: 'Legiones', dibujo: '<path d="M6 21v-7h3v7M11 21v-7h3v7M16 21v-7h3v7M12 11V4M8 6l4-2 4 2"/>', dice: 'Seis hombres juntos', mas: 'Tres y no más. Desde Villa, dos llevan cohete.', tecla: 'V' },
      campamento: { n: 'Castra', pl: 'Castra', dibujo: CASTRA, mas: 'Se levanta solo donde se planta una legión, y se va con ella.' }, colonia: { n: 'Colonia de Veteranos', pl: 'Colonias de Veteranos', dibujo: CASTRA, mas: 'Da 60 de comida por minuto. Al lado se construye.' },
    },
    junto: (P, i) => deCual(P, P.bando[i], i)?.ids ?? [i],
    no: { noseva: ['La {leg} no se va todavía: {n} s', 'No se va'], manda: 'La legión va entera o no va', arboles: 'Entre los árboles no cierran filas', fama: ['Eso lo pide una Famosa', 'Sin fama'], acampada: ['Primero tiene que acampar', 'Sin acampar'], tiene: ['Ésa ya tiene su tierra', 'Ya tiene'], quienes: ['Elegí una legión', 'Elegí legión'], maximo: ['Son tres legiones y no más', 'Ya son tres'] },
  },

  // hablan como quien marcha hace años en la misma fila: corto, sin levantar la voz y con algún chiste de cuartel
  frases: {
    elige: ['Firmes y descansados.', 'Con vos, hasta el final.', 'Cerramos filas.', 'La legión escucha.', 'A la orden del estandarte.'],
    mover: ['Paso ligero.', 'Marchamos.', 'Camino hecho, camino andado.', 'Agua para cuatro días.'],
    atacar: ['Que pague el peaje.', 'Nadie rompe la fila.', 'Escudos y adelante.', 'Júpiter contesta.'],
    avanzar: ['Avanza la línea.', 'Despacio y en fila.'],
    parar: ['A discreción.', 'Alto la marcha.'],
    guardia: ['Escudos acá.', 'Se aguanta la línea.'],
    dispersar: ['Abrimos la formación.'],
    atacan: ['¡Nos pegan en el flanco!', '¡Escudos arriba!'],
    perdida: ['Uno ya cruzó el río.', 'Un lugar vacío en la fila.'],
    llega: ['Campamento a la vista.', 'Llegamos en orden.'],
    nohaypaso: ['No llego, hay demasiado fuego.', 'Por ahí no hay calzada.'],
    juntar: ['Roma come catorce mil toneladas de trigo por día.', 'Al remolque con todo.'],
    construir: ['A cordel y a plomada.', 'Primero el foso, después el muro.'],
    ayudar: ['Faltan vendas y sobran estandartes.', 'Con argamasa aguanta.'],
    reunion: ['El estandarte va acá.'],
    producir: ['Se alistan.', 'A formar los nuevos.'],
    campana: ['¡Todos detrás del muro!', 'Suena la trompeta. Adentro.'],
    trueque: ['Buen precio en el mercado.'],
    levantado: ['Última piedra puesta.', 'Listo. Esto no se cae más.'],
    sale: ['Uno más en la fila.', 'Sale con la capa limpia.'],
    etapa: ['Roma crece otra vez.', 'Se abre una vía nueva.'],
    mejora: ['Salió mejor de la forja.', 'La fragua cumplió.'],
    plata: ['El tesoro está vacío.', 'No alcanza ni para la sal.'],
    cupo: ['No entra otro catre.', 'Falta techo para otra fila.'],
    base: ['¡Atacan el campamento!', '¡Fuego en las murallas!'],
    obreros: ['¡Van por los constructores!', '¡Atacan a los de la obra!'],
    agotado: ['Esa cantera no da más.', 'Se secó el pozo.'],
    sintrabajo: ['Hay manos mirando el cielo.'],
    pueblo: ['Un pueblo más en el camino.', 'Nos abrieron las puertas.'],
    perdido: ['Un pueblo menos en el camino.', 'Nos cerraron las puertas.'],
    dominio: ['Cinco pueblos nuestros. A sostenerlos.'],
    arranca: ['Marchamos con el águila adelante.'],
    gesto: ['¡Formen la tortuga!', 'Escudo con escudo.'],
    propio: ['Esta tierra la ganamos nosotros.'],
    mal: ['Se perdió el águila.'],
    victoria: ['Roma no se pide. Se toma.', 'Hoy pago yo, en Ostia.'],
    derrota: ['Se apagó el fuego del campamento.', 'Marchamos de vuelta. Esta vez.'],
    tipos: {
      fus: { elige: ['Hombro con hombro.', 'Escudo y fusil.'], mover: ['Nadie sale de la fila.'] },
      at: { elige: ['El Scorpio está cargado.', 'Traigan algo con blindaje.'], atacar: ['Va el aguijón.'] },
      exp: { elige: ['Ruedas listas, ojos afuera.', 'Conozco cada calzada.'], mover: ['Miro y vuelvo.'] },
      tan: { elige: ['Legionario, motor caliente.', 'Yo abro la fila.'], mover: ['Tiembla el empedrado.'], atacar: ['Uno solo alcanza.'] },
      art: { elige: ['Ballista armada y nivelada.', 'Decime dónde cae.'], atacar: ['Sale en arco.', 'Que abran el paraguas.'] },
      nav: { elige: ['Aquila, alto y con sol.', 'Desde acá se ve el mar.'], mover: ['Viento a favor.'], atacar: ['Bajo a saludar.'] },
      obr: { elige: ['¿Dónde va el muro?', 'Pala, plomada y vino.'], mover: ['Voy con la carretilla.'], juntar: ['Para el granero.'], construir: ['Derecho como columna.'] },
      bes: { elige: ['Onagro, tubos cargados.', 'Cuidado con la patada.'], mover: ['Abran la calzada.'], atacar: ['¡Las dos baterías, fuego!', 'Va la tormenta.'] },
    },
  },
};
