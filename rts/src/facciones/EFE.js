/** El Imperio: piedra, madera, chapa verde y filos dorados. Una dictadura que planta por la fuerza: habla poco y da órdenes, y a nadie le cuenta que el monte es lindo.
 *  Qué es cada campo: ver src/facciones/index.js. */
import { F, T } from '../nucleo/datos.js';
import { HOJA, montes, tapado, tanda, topeDe } from '../nucleo/propio/EFE.js';
import { PLANTIN } from '../nucleo/propio/reglas.js';

const SALE = 20, num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const ARBOLES = '<path d="M8 3L3.500 9.500h2.200L2.500 15h11L10.300 9.500h2.200z"/><path d="M8 15v5.500M16.500 7.500l4.500 8h-6M16.500 15.500v5M2.500 20.500h19"/>';
/** Cuánto falta para que tape el primero de esa tanda: llegar, cavar y crecer. */
const tardaEn = (P, b, o, n) => { const V = tanda(P, b, o.x, o.z, 1)[0]; if (!V) return HOJA.cava + HOJA.crece; let d = Infinity; for (const i of o.ids.length ? o.ids : P.lista[b].subarray(0, P.cuantas[b])) if (P.tipo[i] === T.obr) d = Math.min(d, Math.hypot(P.x[i] - V.x, P.z[i] - V.z)); return Math.round((d < 1e6 ? (d * 1.15) / F.v[T.obr] : 0) + HOJA.cava + HOJA.crece); };
const tapados = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (tapado(P, P.lista[b][a])) n++; return n; };

export default {
  n: 'Imperio', el: 'el Imperio', largo: 'Imperio Ecofascista',
  quienes: 'Cuidan el monte a la fuerza. Las cubas se lo comen igual.',
  color: 0x8fe03a, tinta: '#a4dc72', tonos: ['#7fae58', '#5a8340', '#3c5a2b'],
  escudo: { fondo: '#24401c', filo: '#8fd05c', dibujo: '<path d="M21 33V15M21 24l-7-6M21 28l8-7M21 17l-4-5M21 18l5-6M15 33h12"/>' },
  apodo: { fus: 'Fusil Espina', at: 'Lanzador Tábano', exp: 'Tatú', tan: 'Yaguareté', nav: 'Harpía', art: 'Quebracho', bes: 'Gliptodonte', obr: 'Sembrador' },
  edificios: { centro: 'Custodia de la Tierra', cuartel: 'Armería Verde de Gaia', fabrica: 'Bioforjas de la Pampa', pista: 'Aeroforjas Harpía', arsenal: 'Laboratorio de Gaia', canon: 'Cañones del Monte' },
  automata: false,
  tarjeta: [
    'Sus Tanques aguantan más y suben de grado antes: 1.495 de vida y no 1.150.',
    'Con la W marcás un punto y los obreros plantan un monte hasta ahí. A tu gente a pie, quieta entre los árboles, de lejos le entra la mitad. El Tanque ya es veterano al romper por 600, y de élite por 1.800.',
    'Se le gana con Antitanques y Naves. Al monte, Artillería; y el plantín se pisa con cualquier máquina antes de los 45 segundos.',
  ],
  unica: 'Carpincho: arregla tus máquinas en pleno campo, sin volver a casa.',
  // lo que sólo se ve con las reglas de cada una: qué va en cada campo, en src/facciones/index.js. Lo que se dibuja en el campo, en src/vista/propio/EFE.js
  avisos: {
    planto: { mio: `Plantado: en ${HOJA.crece} segundos tapa`, tono: 'bien' },
    crece: { mio: 'El monte está creciendo: que no lo pisen', suyo: 'El Imperio planta un monte: ¡pisalo antes de que crezca!', tono: ['ambar', 'mal'], frase: 'crece' },
    llego: { mio: 'La cuadrilla llegó y vuelve a juntar: el monte crece solo', tono: 'bien', frase: 'llego' },
    lleno: { mio: 'Es todo el monte que se puede cuidar', tono: 'ambar' },
    trabado: { mio: 'La cuadrilla volvió: no hay por dónde seguir', tono: 'ambar' },
    sincomida: { mio: 'La cuadrilla espera: falta comida', tono: 'ambar', frase: 'plata' },
    volteado: { mio: 'Nos voltearon un monte', suyo: 'Le volteaste un monte al Imperio', tono: ['mal', 'bien'] },
    pisado: { mio: 'Nos pisaron un plantín', suyo: 'Le pisaste un plantín al Imperio', tono: ['mal', 'bien'] },
  },
  propio: {
    unidades: ['cpi'],   // las que ya tienen modelo, public/unidades/EFE_cpi.json
    pisos: { monte: { tapa: 'en el monte' } },
    verbo: {
      v: 'bosque', n: 'Bosque', forma: 'punto', quien: 'obreros', solo: 1, radio: HOJA.llega, dibujo: ARBOLES,
      ayuda: `Hasta ${HOJA.cuadrilla} obreros de los elegidos, o el más cercano, plantan un monte hasta ahí, de a un plantín de ${SALE} de comida cada uno. A los ${HOJA.crece} s de plantado tapa: a tu gente a pie, quieta adentro, de más de ${HOJA.lejos} m le entra la mitad, y al otro lo frena a la mitad`,
      dice: (P, b, o, no) => { if (no) return ''; const n = Math.max(1, Math.min(HOJA.cuadrilla, o.ids.length)); return `${num(n * SALE)} de comida · tapa en ${mm(tardaEn(P, b, o, n))}`; },
      lee: (P, b, ids) => { const L = montes(P, b).filter((e) => P.marca[e] === PLANTIN), n = Math.min(HOJA.cuadrilla, ids.length); return L.length ? { reloj: Math.min(...L.map((e) => P.vence[e])), de: HOJA.crece, dice: 'Creciendo' } : { pie: P.propio[b].rumbos?.length ? 'Plantando' : `${Math.max(1, n) * SALE} de comida` }; },
      // cuando hay de dónde y con qué, y un pueblo de afuera sin un árbol
      consejo: (P, b) => { if (P.t < 100 || P.propio[b].rumbos || P.eco[b].r.c < 4 * SALE + 40 || P.puede(b, { q: 'propio', v: 'bosque', ids: [] }) === 'c') return null; const p = P.pueblos.find((p) => P.bando[p] === b); return p === undefined ? null : `Tenés un pueblo que cuidar: elegí ${HOJA.cuadrilla} obreros, tocá la W y marcá delante del pueblo. Al rato hay un monte, y a los de a pie que se queden quietos adentro, de lejos les entra la mitad.`; },
    },
    cuenta: {
      n: 'Montes', dibujo: ARBOLES, dice: 'Los que hay y los que podés cuidar en esta etapa. El que crece ya cuenta', ajena: true,
      lee: (P, b) => { const L = montes(P, b), N = L.filter((e) => P.marca[e] === PLANTIN), T0 = tapados(P, b); return { v: L.length, de: topeDe(P, b), reloj: N.length ? Math.min(...N.map((e) => P.vence[e])) : undefined, tono: N.length ? 'ambar' : '', dice: T0 ? `${T0} tapado${T0 > 1 ? 's' : ''}` : P.propio[b].rumbos?.length ? 'plantando' : L.length ? 'nadie adentro' : 'con la W' }; },
    },
    cosas: {
      cpi: {
        n: 'Carpincho', pl: 'Carpinchos', tecla: 'U', dice: 'Arregla en pleno campo', mas: `Quieto, arregla de a una la máquina tuya más golpeada a menos de ${HOJA.manguera} m, si hace ${HOJA.calma} segundos que no le tiran. Mientras arregla no tira. A las Naves y a los barcos, no.`, contra: 'Tiene un Carpincho, que arregla sus máquinas atrás de la pelea. Rompelo primero: mientras arregla no tira.',
        campo: { como: 'exp', radio: 'exp' },
        consejo: (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] === T.tan && P.hp[i] < 0.6 * P.hpMax[i]) n++; if (P.tipo[i] === T.cpi) return null; } return n && P.eco[b].et > 1 ? 'Tenés un Tanque golpeado: sacá un Carpincho en la Fábrica y dejalo quieto atrás de la pelea. A los heridos que se le arrimen los deja enteros sin volver a casa.' : null; },
      },
      monte: { n: 'Monte', pl: 'Montes', dibujo: ARBOLES, dice: 'Tapa a los de a pie', mas: `A tu gente a pie, quieta adentro, de más de ${HOJA.lejos} m le entra la mitad. Al otro lo frena a la mitad, y a tus máquinas no las tapa. Con ${HOJA.crece} segundos de plantado ya sirve; antes, lo pisa cualquier máquina.`, contra: `Un monte del Imperio: a sus soldados quietos adentro, de lejos les entra la mitad. Voltealo con Artillería, o entrá a menos de ${HOJA.lejos} m. El plantín, pisalo con una máquina.`, calla: 1 },
    },
    como: (P, i) => (P.tipo[i] === T.monte ? (P.marca[i] === PLANTIN ? 'Plantín' : 'Crecido') : P.tipo[i] === T.cpi && P.lazo[i] ? 'Arreglando' : tapado(P, i) ? 'Entre los árboles' : ''),
    // lo que tiene que saber el que va para allá
    ojo: (P, b, ids, x, z) => { const m = montes(P, b).find((e) => Math.abs(P.x[e] - x) < 10 && Math.abs(P.z[e] - z) < 10); return m === undefined ? '' : P.marca[m] === PLANTIN ? (ids.some((i) => F.clase[P.tipo[i]] === 1) ? 'Plantín: pasá por arriba y chau' : 'Plantín: una máquina lo pisa') : `Monte: adentro se anda a la mitad`; },
    frases: {
      gesto: ['Cuadrilla, al frente. Se planta.', 'Pala y silencio.', 'Hasta ahí, y sin quejas.', 'Todo eso va a ser monte.'], crece: ['Nadie pisa los plantines.', 'Que no pase ninguna máquina.'], llego: ['Llegó el monte. Adentro.', 'Plantado hasta la marca.'],
      sale_cpi: ['El Carpincho sale del agua.', 'Tanque lleno, mangueras listas.'], victoria: ['El campo es nuestro. Mañana se planta.'],
    },
    // el monte que se cierra: un viento que sube, hojas, y ramas que crujen; y el que se viene abajo
    sonidos: {
      crece: { db: -10, dur: 2.4, eco: 0.35, toca: [['soplo', 0, { f0: 500, f1: 2600, q: 0.6, nivel: 0.42, ataque: 0.7, dur: 1.9 }], ['soplo', 0.15, { color: 'brown', f0: 200, f1: 700, q: 0.6, nivel: 0.45, ataque: 0.5, dur: 1.5 }], ['golpe', 0.35, { f: 210, dur: 0.04, nivel: 0.3 }], ['golpe', 0.55, { f: 170, dur: 0.05, nivel: 0.32 }], ['golpe', 0.7, { f: 240, dur: 0.03, nivel: 0.24 }], ['golpe', 0.98, { f: 150, dur: 0.06, nivel: 0.3 }], ['golpe', 1.05, { f: 62, dur: 0.3, nivel: 0.4 }]] },
      cae: { db: -10, dur: 1.9, eco: 0.35, toca: [['golpe', 0, { f: 190, dur: 0.05, nivel: 0.45 }], ['golpe', 0.13, { f: 150, dur: 0.06, nivel: 0.4 }], ['soplo', 0.1, { f0: 2400, f1: 500, q: 0.6, nivel: 0.42, ataque: 0.25, dur: 1.1 }], ['golpe', 0.62, { f: 58, dur: 0.4, nivel: 0.65 }], ['soplo', 0.62, { color: 'brown', f0: 700, f1: 160, q: 0.6, nivel: 0.5, ataque: 0.01, dur: 0.9 }]] },
    },
    final: (P, b) => { const X = P.propio[b]; return [['Montes plantados', X.plantados ?? 0], ['Montes en pie', montes(P, b).length]]; },
    no: {
      circulo: ['Ahí no: queda muy cerca de su base', 'Muy cerca'], quienes: ['No hay ningún obrero libre para plantar', 'Sin obreros'], notantos: ['No se puede cuidar más monte en esta etapa', 'Tope'],
      raiz: ['No hay de dónde plantar: hace falta un Centro, un pueblo o un monte', 'Sin raíz'], nohaydonde: ['No hay lugar para un plantín', 'Sin lugar'],
    },
  },

  // cómo suena: dos o tres notas redondas con soplo de radio vieja; los tiros, graves y sucios
  timbre: {
    radio: { onda: 'triangle', nota: 520, aire: 1, brillo: 0.13 },
    elige: [[0, 1], [0.085, 1.335]], mover: [[0, 1.335], [0.08, 1], [0.16, 1.5]], atacar: [[0, 1.5], [0.07, 1.5], [0.14, 2]],
    tiro: { de: 'sucio', tono: 1, cola: 1 },
  },

  frases: {
    elige: ['Primero la Tierra. Siempre.', '¿Qué hacemos?', 'Decime.', 'La Guardia está acá.', 'Te escucho.'],
    mover: ['Vamos para allá.', 'Salimos.', 'Dale, movemos.', 'Ahí vamos.', 'En marcha.'],
    atacar: ['A ese.', 'Lo tengo.', 'Dejámelo a mí.', 'Que no quede en pie.', 'Fuego, y sin apuro.'],
    avanzar: ['Avanzamos tirando.', 'Al frente, juntos.', 'Limpiamos el paso.'],
    parar: ['Alto.', 'Quietos todos.', 'Frenamos acá.'],
    guardia: ['Nos quedamos.', 'Acá nos plantamos.', 'Cubrimos esto.'],
    dispersar: ['¡Abran, abran!', 'Que no nos agarren juntos.'],
    atacan: ['¡Nos están dando!', '¡Fuego enemigo!'],
    perdida: ['Perdimos a uno.', 'Cayó uno de los nuestros.'],
    llega: ['Llegamos.', 'Ya estamos.'],
    nohaypaso: ['Por ahí no se pasa.', 'No hay camino.'],
    juntar: ['A juntar.', 'Vamos al campo.', 'Que nadie se siente.'],
    construir: ['Lo levantamos.', 'Marcá y arrancamos.', 'Manos a la obra.'],
    ayudar: ['Damos una mano.', 'Lo dejamos entero.'],
    reunion: ['Nos juntamos ahí.', 'Ahí los espero.'],
    producir: ['Anotado.', 'Ya se larga.'],
    campana: ['¡Todos adentro!', '¡Al Centro, corriendo!'],
    trueque: ['Trato hecho.'],
    levantado: ['Quedó en pie.', 'Obra terminada.'],
    sale: ['Uno más.', 'Listo para salir.'],
    etapa: ['Crecimos. Ahora se puede más.', 'La base ya es otra cosa.'],
    mejora: ['Esto rinde más.', 'Mejora lista.'],
    plata: ['No alcanza.', 'Falta juntar.'],
    cupo: ['No hay dónde dormir.', 'Falta lugar para la gente.'],
    base: ['¡Atacan la base!', '¡Nos están rompiendo todo!'],
    obreros: ['¡Les tiran a los obreros!', '¡Cuiden a la gente!'],
    agotado: ['Este campo no da más.', 'Acá no queda nada.'],
    sintrabajo: ['Hay gente de brazos cruzados.'],
    pueblo: ['Pueblo recuperado.', 'Acá mandamos nosotros.'],
    perdido: ['La gente volvió al pueblo.', 'Nos sacaron un pueblo.'],
    dominio: ['Los cinco pueblos. Hay que aguantar.'],
    victoria: ['El campo es nuestro. Mañana se planta.'],
    derrota: ['En una pared quedó escrito: MENOS CUBAS, MÁS PAN.', 'Nos vamos. Esto no terminó.'],
    tipos: {
      fus: { elige: ['Espina cargado.', 'Guardia presente.'], atacar: ['Apunten bien.'] },
      at: { elige: ['Tábano al hombro.', 'Traeme un tanque.'], atacar: ['Ese fierro se abre.'] },
      exp: { elige: ['El Tatú asoma el hocico.', 'Motor en marcha.'], mover: ['Voy y vengo.', 'Pisalo.'] },
      tan: { elige: ['Yaguareté despierto.', 'Blindaje entero.'], mover: ['Pesado, pero llega.'], atacar: ['¡Caparazón arriba y adelante!', 'Cañón al blanco.'] },
      art: { elige: ['Quebracho plantado.', 'Marcame dónde.'], mover: ['Levantamos el caño.'], atacar: ['Va por arriba.'] },
      nav: { elige: ['Harpía en el aire.', 'Buen viento.'], mover: ['Planeamos.'], atacar: ['Bajo y tiro.'] },
      obr: { elige: ['Pala en mano.', '¿Qué levantamos?', 'Acá, al pie del surco.'], mover: ['Voy.'], juntar: ['Hay cosecha para rato.'], construir: ['Dame un rato y está.'] },
      bes: { elige: ['El Gliptodonte escucha.', 'Tiembla el piso.'], mover: ['Correte del camino.'], atacar: ['Eso ya no está más.'] },
    },
  },
};
