/** Roma: legiones que marchan en formación, con cañones grandes y soldados viejos.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/NRE.js. */
import { HOJA, NUMERO, aprenden, deCual, juntos, legiones, quedan, sirve, sumaria, tope } from '../nucleo/propio/NRE.js';

const SABE = ['', 'veteranos', 'de élite'], AGUILA = '<path d="M12 21V9M9.500 21h5"/><path d="M12 9c-1.500-1-2-2.500-1.200-4.200C11.300 3.700 12.600 3 14 3.600l1.500 1-1.700.6c.4 1.500-.3 3-1.800 3.800z"/><path d="M11 5.500C8 5.500 5.500 7.500 5 12c2-1.500 4-2 7-2"/><path d="M8 13.500h8v4H8z"/>';
/** Cómo está una legión, en doce letras: cuántos son y qué saben. */
const como = (P, b, L) => { const n = quedan(P, b, L).length; return L.nivel ? `${n} ${SABE[L.nivel]}` : `${n} de ${HOJA.max}`; };
const tarjetas = (P, b) => legiones(P, b).slice().sort((p, q) => p.n - q.n).map((L) => { const ids = quedan(P, b, L), h = L.forma || aprenden(P, b, L); return { n: NUMERO[L.n], dice: L.forma ? 'Formando' : como(P, b, L), reloj: h || undefined, de: L.forma ? HOJA.forma : HOJA.nuevo, tono: L.forma || L.poca ? 'mal' : L.nivel ? 'bien' : '', ids, x: L.x, z: L.z }; });
/** El botón de la W: con gente suelta forma, y dice cuántos lleva; con una legión elegida repone, y dice cuántos entrarían. */
function lee(P, b, ids) {
  const L = ids.map((i) => deCual(P, i)).find(Boolean); if (!L) { const n = ids.length ? juntos(P, ids).length : 0; return n >= HOJA.min ? { dice: `Con ${n}`, pie: `${HOJA.cuesta.c} de comida`, tono: 'bien' } : { dice: n ? `${n} de ${HOJA.min}` : `${legiones(P, b).length} de ${tope(P, b)}` }; }
  if (L.forma) return { dice: 'Formando', reloj: L.forma, de: HOJA.forma, globo: 'Plantados y sin tirar hasta que se cierre el aro. Si les mandás algo, no se forma y vuelve la plata' };
  const n = sumaria(P, b, L, ids).length, van = quedan(P, b, L).length; return { n: 'Reponer', dice: n ? `Entran ${n}` : `${van} de ${HOJA.max}`, pie: 'Gratis', tono: n ? 'bien' : '', globo: `Suma a la ${NUMERO[L.n]} a los de a pie que tenga al lado, hasta ${HOJA.max}. A los ${HOJA.nuevo} segundos saben lo que ya sabe ella` };
}

export default {
  n: 'Roma', el: 'Roma', largo: 'Neo Imperio Romano',
  quienes: 'Legiones otra vez en marcha. El que vuelve sabe más que el que fue.',
  color: 0x701a28, tinta: '#c9bdb4', tonos: ['#8a2b3c', '#651f2c', '#44151e'],
  escudo: { fondo: '#3f0f1a', filo: '#c9964a', dibujo: '<path d="M10.5 17.5 21 10l10.5 7.5zM14 18v10.5M21 18v10.5M28 18v10.5M12.5 30.5h17"/>' },
  apodo: { fus: 'Fusil Pilum', at: 'Lanzador Scorpio', exp: 'Speculator', tan: 'Legionario', nav: 'Aquila', art: 'Ballista', bes: 'Onagro' },
  edificios: { centro: 'Foro', deposito: 'La Annona', cuartel: 'Armería Pretoriana', fabrica: 'Blindados Legio', pista: 'Águilas de Júpiter', arsenal: 'Forjas Imperiales', canon: 'Tormenta de Marte' },
  automata: false,
  /* ---- sus reglas */
  tarjeta: [
    'Su Artillería pega 50\u00a0% más y toda su tropa sube de grado antes.',
    `Con 6 a 12 a pie juntos, la W arma una legión con águila: nace veterana, aprenden todos juntos, y el que entra a reponer sabe lo mismo en ${HOJA.nuevo} segundos. Si cae entera, se pierde todo.`,
    `Entrale mientras se forma, que son ${HOJA.forma} segundos quieta, y matala entera: el que quede vivo le guarda el grado. A los cañones, con Naves y Tanques.`,
  ],
  unica: 'Testudo: de frente, los tiros a los que van atrás le pegan a él.',
  lema: 'Cada legión vuelve a tener su águila, y perderla es la peor deshonra.',
  avisos: {
    forma: { mio: `Formando una legión: ${HOJA.forma} s plantados`, suyo: 'Roma está formando una legión: ¡entrale!', tono: 'ambar', frase: 'gesto' },
    noforma: { mio: `No se formó, y volvieron los ${HOJA.cuesta.c} de comida`, tono: 'ambar' },
    legion: { mio: 'Legión {n} formada: {k} veteranos', suyo: 'Roma formó la legión {n}: {k} veteranos', tono: ['bien', 'ambar'], frase: 'legion' },
    veterana: { mio: 'La {n} es veterana, y el que entre también', suyo: 'La {n} de Roma ya es veterana', tono: ['bien', 'mal'], frase: 'veterana' },   // sólo si el águila naciera sin grado (`nace: 0`)
    elite: { mio: 'La {n} es de élite, y el que entre también', suyo: 'La {n} de Roma ya es de élite', tono: ['bien', 'mal'], frase: 'veterana' },
    suma: { mio: 'Entran {k} a la {n}: en {s} s saben lo que sabe ella', tono: 'bien', frase: 'propio' },
    poca: { mio: 'Le quedan {k} a la {n}: sacala', tono: 'mal' },
    caida: { mio: 'Cayó el águila de la {n}', suyo: 'Le tiraste el águila a la {n}', tono: ['mal', 'bien'], frase: 'caida' },
  },
  // lo que se dibuja en el campo, en src/vista/propio/NRE.js
  propio: {
    modelos: [],   // sólo una pieza suelta, el águila en su palo: ningún edificio propio
    unidades: ['tes'],   // las que ya tienen modelo, public/unidades/NRE_tes.json
    verbo: {
      v: 'aguila', n: 'Águila', forma: 'ya', quien: sirve, elegi: 'Elegí a pie', dibujo: AGUILA, lee, fijos: ['aguilas', 'pocos', 'separados', 'formando', 'llena', 'sinnadie', 'tiros'],
      ayuda: `De ${HOJA.min} a ${HOJA.max} a pie juntos hacen una legión: ${HOJA.cuesta.c} de comida y ${HOJA.forma} segundos plantados. Nace veterana: todos con el primer grado. Lo que rompe uno les enseña a todos, y el grado que alcanzó la mitad lo tienen todos. Con una legión elegida, repone`,
      consejo: (P, b) => { if (P.eco[b].r.c < HOJA.cuesta.c || legiones(P, b).length >= tope(P, b)) return null; const S = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!P.marca[i] && sirve(P, i)) S.push(i); } const J = juntos(P, S); return J.length >= HOJA.min + 2 && !P.armado(1 - b, P.x[J[0]], P.z[J[0]], 90) ? `Tenés ${J.length} a pie juntos y nadie cerca: elegilos y apretá la W. Forman una legión: ya nacen veteranos, y lo que aprenden lo guarda el águila para los que entren después.` : null; },
    },
    filas: tarjetas,
    ajenas: (P, b) => tarjetas(P, b).map((f) => ({ ...f, n: `Legión ${f.n}`, dibujo: AGUILA, dice: `${f.n} · ${f.dice}`, tono: f.dice === 'Formando' ? 'bien' : '', globo: 'Cuántos le quedan y qué grado tiene el águila. Si cae entera, lo pierde' })),
    junto: (P, i) => { const L = deCual(P, i); return L ? quedan(P, P.bando[i], L) : [i]; },
    como: (P, i) => { const L = deCual(P, i); return !L ? '' : L.forma ? 'Formando' : `Legión ${NUMERO[L.n]}${P.vence[i] > P.t ? ', nuevo' : ''}`; },
    cosas: {
      tes: { n: 'Testudo', pl: 'Testudos', tecla: 'U', dice: 'Escudo de los de atrás', mas: `De frente, los tiros que van a tu gente a pie, si está atrás a menos de ${HOJA.cubre} m, le pegan a él. De costado, de arriba y lo que explota, no los para.`, contra: 'Tiene un Testudo, que recibe los tiros por los de atrás. Entrale de costado, o con lo que explota.' },
    },
    final: (P, b) => [['Legiones', P.propio[b].veces ?? 0], ['Águilas perdidas', P.propio[b].caidas ?? 0]],
    no: {
      aguilas: (e) => [e?.et >= 3 ? 'Son tres legiones, y no más' : `Con esta etapa ${e?.et === 2 ? 'son dos legiones' : 'es una sola legión'}`, 'Ya están'], pocos: [`Una legión se forma con ${HOJA.min} a pie o más`, 'Son pocos'], separados: [`Juntalos primero: tienen que ser ${HOJA.min} al lado`, 'Separados'],
      formando: ['Todavía se está formando: {n} s', 'Formando'], llena: [`Ya son ${HOJA.max}`, 'Completa'], sinnadie: ['No hay ningún suelto a pie al lado', 'Sin sueltos'], tiros: ['Con tiros encima no entra nadie', 'Le tiran'], quienes: ['Elegí gente a pie, con arma', 'Elegí a pie'],
    },
    // madera y chapa chica: el palo que se clava y los escudos que se juntan; una trompeta corta cuando queda formada; la misma, dos tonos arriba, cuando aprende; y el águila que cae
    sonidos: {
      forma: { db: -13, dur: 1.4, eco: 0.3, toca: [['golpe', 0, { f: 84, dur: 0.12, nivel: 0.6 }], ['chapa', 0.14, { partes: [{ f: 260, q: 14, g: 0.3, decay: 0.14 }, { f: 690, q: 18, g: 0.12, decay: 0.1 }] }], ['chapa', 0.32, { partes: [{ f: 292, q: 14, g: 0.3, decay: 0.14 }, { f: 760, q: 18, g: 0.12, decay: 0.1 }] }], ['chapa', 0.48, { partes: [{ f: 247, q: 14, g: 0.34, decay: 0.2 }, { f: 655, q: 18, g: 0.14, decay: 0.12 }] }], ['golpe', 0.5, { f: 70, dur: 0.16, nivel: 0.5 }]] },
      legion: { db: -12, dur: 1.9, eco: 0.45, toca: [['nota', 0, { tipo: 'sawtooth', f: 392, nivel: 0.2, ataque: 0.03, dur: 0.24, corte: 1900 }], ['nota', 0.22, { tipo: 'sawtooth', f: 392, nivel: 0.2, ataque: 0.02, dur: 0.16, corte: 1900 }], ['nota', 0.36, { tipo: 'sawtooth', f: 587, nivel: 0.24, ataque: 0.03, dur: 1, corte: 2300 }], ['nota', 0.36, { tipo: 'sawtooth', f: 392, nivel: 0.12, ataque: 0.05, dur: 1, corte: 1500 }], ['golpe', 0.36, { f: 76, dur: 0.3, nivel: 0.5 }]] },
      sube: { db: -12, dur: 1.7, eco: 0.45, toca: [['nota', 0, { tipo: 'sawtooth', f: 494, nivel: 0.2, ataque: 0.02, dur: 0.18, corte: 2200 }], ['nota', 0.16, { tipo: 'sawtooth', f: 587, nivel: 0.2, ataque: 0.02, dur: 0.18, corte: 2300 }], ['nota', 0.32, { tipo: 'sawtooth', f: 784, nivel: 0.24, ataque: 0.03, dur: 0.9, corte: 2700 }], ['nota', 0.32, { tipo: 'sawtooth', f: 494, nivel: 0.12, ataque: 0.04, dur: 0.9, corte: 1700 }]] },
      cae: { db: -9, dur: 2.4, eco: 0.5, toca: [['nota', 0, { tipo: 'sawtooth', f: 392, f1: 247, nivel: 0.22, ataque: 0.03, dur: 1.1, corte: 1300 }], ['golpe', 0.3, { f: 58, dur: 0.4, nivel: 0.7 }], ['chapa', 0.34, { partes: [{ f: 610, q: 60, g: 0.26, decay: 0.8 }, { f: 1480, q: 60, g: 0.14, decay: 0.5 }, { f: 2350, q: 50, g: 0.06, decay: 0.3 }] }], ['chapa', 0.62, { partes: [{ f: 640, q: 50, g: 0.14, decay: 0.4 }, { f: 1530, q: 50, g: 0.08, decay: 0.25 }] }]] },
    },
  },

  // cómo suena: una trompeta corta; los tiros, pesados y largos
  timbre: {
    radio: { onda: 'sawtooth', nota: 392, aire: 0.8, brillo: 0.08 },
    elige: [[0, 1], [0.09, 1.5]], mover: [[0, 1], [0.09, 1], [0.16, 1.5]], atacar: [[0, 1.5], [0.07, 1.5], [0.14, 1.5], [0.21, 2]],
    tiro: { de: 'sucio', tono: 0.92, cola: 1.15 },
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
    victoria: ['Roma no se pide. Se toma.', 'Hoy pago yo, en Ostia.'],
    derrota: ['Se apagó el fuego del campamento.', 'Marchamos de vuelta. Esta vez.'],
    // las de sus reglas
    arranca: ['Marchamos con el águila adelante. Es de aluminio y pesa menos que mi mochila.'],
    gesto: ['Cierren filas. Nadie se mueve hasta que el palo esté clavado.'], legion: ['Ya tienen número. Ahora que nadie quiera ser el que la pierda.', 'Una fila más, con su águila.'],
    propio: ['Los nuevos, atrás de los que ya estuvieron.', 'Hay lugar en la fila.'], veterana: ['El que vuelve sabe más que el que fue.', 'Ésos ya no preguntan nada.'], caida: ['Perdimos el águila. No hay peor deshonra.', 'Se cayó el palo, y no quedó nadie para levantarlo.'],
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
