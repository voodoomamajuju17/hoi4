import { TIPOS } from '../nucleo/datos.js';
import { conTiros, TREGUA } from '../nucleo/propio/reglas.js';
import { HOJA, GENTE, auto, contratada, contratados, tanda, sueldos, alcanza, alLado, tope } from '../nucleo/propio/FCU.js';

const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), NOMBRE = { fus: 'Fusileros', at: 'Antitanques', exp: 'Explorador', tan: 'Tanque', art: 'Artillería' }, suma = ($) => $.c + $.h + $.l;
/** «5 Fusileros», «Tanque» */
export const deTanda = ({ k, n }) => (n > 1 ? `${n} ${NOMBRE[k]}` : NOMBRE[k]);
/* La marca de cada empresa */
export const MARCA = {
  meridian: '<path d="M2.5 16.5 6 13l9-5.5 1.5 2.5-6 4v4.5H7v-3.5l-3 2zM16 7l5-3"/>', halvorsen: '<path d="M12 21.5V8M12 8.5C9 8 7.5 5.5 8 3c2.7.4 4 2.7 4 5.5zm0 0c3-.5 4.5-3 4-5.5-2.7.4-4 2.7-4 5.5zM12 15c-3.5 0-5.5-2-5.5-5 3 0 5.5 2 5.5 5zm0 0c3.5 0 5.5-2 5.5-5-3 0-5.5 2-5.5 5z"/>',
};
const AUTO = '<path d="M2.5 16v-4l3-1 3-4h7l3 4 3 1v4h-2.5M8.5 16h7M5 16a1.8 1.8 0 103.6 0A1.8 1.8 0 105 16zM15.4 16a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0zM8 11h9"/>';
/* El Libro Mayor: las mismas barras, en la tapa */
const LIBRO = '<path d="M6 4.6A1.6 1.6 0 017.6 3H19v18H7.6A1.6 1.6 0 016 19.4zM6 19.2a1.6 1.6 0 011.6-1.6H19M10 14v-2.5M12.7 14V9.3M15.4 14V7"/>';
const PAPEL = ['Escrow', 'Short Seller', 'Golden Parachute', 'Due Diligence', 'Non-Compete'];
/** En qué anda el Hard Asset, para su tarjeta. Tocarla lo elige y lleva hasta ahí. */
const enQue = (P, b, i) => { const X = P.propio[b]; return X.compra.p >= 0 ? { dice: 'Firmando', reloj: X.compra.hasta, tono: 'bien' } : { dice: alLado(P, b) >= 0 ? 'Compra acá' : X.planta === i ? 'Es Depósito' : P.ord[i] ? 'En camino' : 'Frenando', ...(X.planta === i ? { tono: 'bien' } : {}) }; };

/** La Unión: contratistas con cerámica blanca, vehículos de directorio y armas de riel.
 *  Qué es cada campo: ver src/facciones/index.js. */
export default {
  n: 'Unión', el: 'la Unión', largo: 'Unión Libre de Capital Corporativo',
  quienes: 'Contratistas de armadura blanca. Cada metro de campo tiene su factura.',
  color: 0x3f6bff, tinta: '#a9bbff', tonos: ['#6f8bf0', '#5267b2', '#384678'],
  escudo: { fondo: '#1c2750', filo: '#6f8bf0', dibujo: '<path d="M11 29.5v-5M16 29.5v-9M21 29.5v-6.5M26 29.5V17M31 29.5V12" stroke-width="3.2" stroke-linecap="butt"/>' },
  // el Bison, el Pathfinder y el Eagle Prime del mod son también un blindado, una camioneta y un robot de verdad: van otros tres nombres suyos, el Apex, el Express Delivery y el Blue Chip
  apodo: { fus: 'Fusil Liberty', at: 'Hostile Takeover', exp: 'Express Delivery', tan: 'Apex', nav: 'Blue Chip', art: 'Dividend', bes: 'Ala de Obsidiana', obr: 'Subcontratista' },
  edificios: { centro: 'Casa central', deposito: 'Bóveda', arsenal: 'Meridian Armor Systems', canon: 'Meridian Ordnance' },
  automata: false,

  tarjeta: [
    'Sus pueblos dan más y crecer le sale menos. Y con plata, contrata soldados.',
    'Cada pueblo le da 24 por minuto y no 18; etapas y mejoras, 2\u00a0% menos. La W tira gente del cielo al lado del Hard Asset o de un Centro: cobran por minuto, no ocupan lugar y, sin chatarra, se van.',
    'Se le gana sacándole los pueblos, que es de lo que vive, y cazando el Hard Asset: hay uno solo y no tira. El que recula le hace pagar el minuto.',
  ],
  unica: 'Hard Asset: un Depósito con ruedas que compra pueblos vacíos.',
  voz: { todas: 'Obsidian Ledger', gesto: 'Meridian', compra: 'Halvorsen-Ito', sale: 'Contratista' },
  lema: 'Todo tiene precio. Hasta el silencio.',
  avisos: {
    firmo: { suyo: 'La Unión compra un pueblo: llevá a alguien armado y se le cae', tono: 'mal' },
    compro: { mio: 'Pueblo comprado, a {por}', tono: 'bien', frase: 'compra' },
    nocompro: { mio: 'Se cayó la firma: volvieron {por}', suyo: 'A la Unión se le cayó la compra', tono: ['ambar', 'bien'] },
    nocae: { mio: 'No tenían dónde caer: volvió la plata', tono: 'ambar' },
    justo: { mio: 'No alcanza para pagarles: echá a algunos o se van todos', tono: 'mal' },
    quiebra: { mio: 'No hay con qué pagarles: se van', suyo: 'La Unión no puede pagar: se le van todos' },
    sefueron: { mio: 'Se fueron {n}: no había con qué pagarles', suyo: 'A la Unión se le fueron {n}: no les pudo pagar', tono: ['mal', 'bien'] },
    sinauto: { mio: 'Perdiste el Hard Asset: pedí otro en el Centro', suyo: 'Le rompiste el Hard Asset a la Unión', tono: ['mal', 'bien'], frase: 'perdida' },
  },
  propio: {
    modelos: ['age'],
    verbo: {
      v: 'firma', n: 'Contratar', forma: 'punto', quien: null, dibujo: '<path d="M3 11a9 8 0 0118 0zM3 11l9 10 9-10M8.5 11 12 21l3.5-10"/>', radio: 4, fijos: ['taller', 'tanda'], ayuda: 'Caen a los seis segundos, cerca del Hard Asset o de un Centro. No ocupan lugar',
      opciones: (P, b) => GENTE.map((k) => { const D = tanda(P, b, k); return { k, n: deTanda(D), $: D.$, et: D.et, dice: `y ${num(D.sueldo)} por min`, globo: `<b>${deTanda(D)}</b>. Al firmar se paga el 60\u00a0% de lo que salen, y después ${num(D.sueldo)} de chatarra por minuto mientras estén. ${tope(P, b) > 1 ? 'Hasta dos tandas a la vez' : 'De a una tanda'}, con ${HOJA.tanda} segundos en el medio` }; }),
      lee: (P, b, ids, k) => { const D = tanda(P, b, k); return { dice: deTanda(D), pie: `firma ${num(suma(D.$))}`, reloj: P.propio[b].tanda, de: HOJA.tanda, globo: `${deTanda(D)}: ${num(suma(D.$))} al firmar y ${num(D.sueldo)} de chatarra por minuto. Caen a los ${HOJA.sombra} segundos, a menos de ${HOJA.cerca} m del Hard Asset o de un Centro` }; },
      // la primera pelea en la que hay con qué: dos de los suyos recibiendo tiros, y la plata de una tanda
      consejo: (P, b) => { if (P.propio[b].gasto.gente || P.t < TREGUA) return null; const k = ['at', 'fus'].find((k) => !Object.entries(tanda(P, b, k).$).some(([r, n]) => P.eco[b].r[r] < n + (r === 'h' ? 60 : 0))); if (!k) return null; let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.t - P.golpeT[P.lista[b][a]] < 3) n++; const D = tanda(P, b, k); return n < 2 ? null : `Te están pegando y tenés con qué: con la W, ${deTanda(D)} caen a los ${HOJA.sombra} segundos al lado del Centro o del Hard Asset. Cobran ${num(D.sueldo)} por minuto: cuando termine la pelea, elegilos y despedilos con la J.`; },
      dice: (P, b, o, no) => { const D = tanda(P, b, o.k); return no || !D ? '' : `${deTanda(D)}: ${num(suma(D.$))} ahora y ${num(D.sueldo)} por minuto`; },
    },
    otros: [
      { v: 'echa', n: 'Despedir', forma: 'ya', quien: (P, i) => contratada(P, i), elegi: 'Elegí a quién', frase: 'echa', dibujo: '<path d="M12 4H4v16h8M10 12h11M17 7.5l4.5 4.5-4.5 4.5"/>', ayuda: 'Se van los contratados que elegiste, y no cobran más', lee: (P, b) => { const s = sueldos(P, b); return { dice: s ? `${num(s)} por min` : 'Nadie' }; }, segura: (P, b, ids) => { const L = ids.filter((i) => contratada(P, i) && !conTiros(P, i)), D = L.map((i) => tanda(P, b, TIPOS[P.tipo[i]])); return new Set(L.map((i) => P.marca[i])).size > 1 ? `Otra vez y se van ${L.length}. Volver a llamarlos sale ${num(D.reduce((s, d) => s + suma(d.$) / d.n, 0))}` : ''; } },
    ],
    cuenta: { n: 'Libro Mayor', dibujo: LIBRO, dice: 'Los sueldos por minuto, y para cuánto alcanza la chatarra', ajena: true, lee: (P, b) => { const s = sueldos(P, b), a = alcanza(P, b), q = P.propio[b].quiebra; return { v: Math.round(s), reloj: q || undefined, dice: !s ? 'sin sueldos' : a < 3600 ? `alcanza ${mm(a)}` : 'por minuto', tono: q || a < HOJA.avisa ? 'mal' : '', globo: s ? `. ${num(s)} de chatarra por minuto en sueldos; en la caja hay ${num(Math.floor(P.eco[b].r.h))}${a < 3600 ? ` y alcanza para ${mm(a)}` : ', y con lo que entra no se termina'}. Si se acaba, a los ${HOJA.plazo} segundos se van todos` : '. Ahora no le paga a nadie' }; } },
    filas: (P, b) => { const i = auto(P, b), L = contratados(P, b), medio = (A) => L.reduce((s, i) => s + A[i], 0) / L.length; return [...(i >= 0 ? [{ n: 'Hard Asset', ids: [i], x: P.x[i], z: P.z[i], ...enQue(P, b, i) }] : []), ...(L.length ? [{ n: 'Contratados', dice: `${L.length} a ${num(sueldos(P, b))}/min`, ids: L, x: medio(P.x), z: medio(P.z) }] : [])]; },
    cosas: { age: { n: 'Hard Asset', pl: 'Hard Assets', contra: 'Tiene un Hard Asset, que compra pueblos vacíos parándose al lado. No tira, y hay uno solo: rompelo.', calla: 1, dibujo: AUTO, dice: 'Un Depósito con ruedas', mas: 'Uno solo, y no tira. Donde para, tus obreros descargan. Con él cerca contratás soldados (W), y al lado de un pueblo vacío lo comprás.', tecla: 'U', apodo: (P, i) => PAPEL[P.gen[i] % PAPEL.length] } },
    // un ascensor caro: notas limpias y cortas. La firma es un sello y dos notas; el avión llega, frena y se va; sin plata, las mismas notas para abajo y la persiana
    sonidos: {
      firma: { db: -16, dur: 1, eco: 0.25, toca: [['soplo', 0, { f0: 3200, f1: 1800, q: 0.8, nivel: 0.14, ataque: 0.01, dur: 0.09 }], ['golpe', 0.09, { f: 150, dur: 0.07, nivel: 0.45 }], ['nota', 0.14, { tipo: 'sine', f: 660, nivel: 0.24, ataque: 0.01, dur: 0.3 }], ['nota', 0.26, { tipo: 'sine', f: 990, nivel: 0.24, ataque: 0.01, dur: 0.6 }]] },
      avion: { db: -11, dur: 3.8, eco: 0.3, toca: [['soplo', 0, { color: 'brown', f0: 180, f1: 620, q: 0.7, nivel: 0.55, ataque: 2.1, dur: 3 }], ['soplo', 2.4, { color: 'brown', f0: 640, f1: 150, q: 0.7, nivel: 0.5, ataque: 0.25, dur: 1.3 }], ['nota', 0.3, { tipo: 'sawtooth', f: 74, f1: 98, nivel: 0.12, ataque: 1.6, dur: 2.8, corte: 420 }], ['nota', 0.3, { tipo: 'sawtooth', f: 75.5, f1: 100, nivel: 0.1, ataque: 1.6, dur: 2.8, corte: 420 }]] },
      caen: { db: -13, dur: 0.9, eco: 0.25, toca: [['golpe', 0, { f: 84, dur: 0.16, nivel: 0.6 }], ['soplo', 0, { color: 'brown', f0: 900, f1: 240, q: 0.6, nivel: 0.5, ataque: 0.01, dur: 0.4 }], ['golpe', 0.13, { f: 70, dur: 0.14, nivel: 0.4 }], ['soplo', 0.2, { f0: 1500, f1: 500, q: 0.9, nivel: 0.12, ataque: 0.08, dur: 0.5 }]] },
      compra: { db: -13, dur: 1.5, eco: 0.35, toca: [['golpe', 0, { f: 130, dur: 0.09, nivel: 0.5 }], ['nota', 0.06, { tipo: 'sine', f: 660, nivel: 0.22, ataque: 0.01, dur: 0.4 }], ['nota', 0.18, { tipo: 'sine', f: 825, nivel: 0.22, ataque: 0.01, dur: 0.5 }], ['nota', 0.3, { tipo: 'sine', f: 990, nivel: 0.22, ataque: 0.01, dur: 0.6 }], ['nota', 0.42, { tipo: 'sine', f: 1320, nivel: 0.2, ataque: 0.01, dur: 0.9 }]] },
      quiebra: { db: -10, dur: 2.2, eco: 0.4, toca: [['nota', 0, { tipo: 'triangle', f: 660, f1: 622, nivel: 0.26, ataque: 0.01, dur: 0.4 }], ['nota', 0.24, { tipo: 'triangle', f: 494, f1: 466, nivel: 0.26, ataque: 0.01, dur: 0.4 }], ['nota', 0.48, { tipo: 'triangle', f: 330, f1: 262, nivel: 0.3, ataque: 0.01, dur: 1.1 }], ['soplo', 0.55, { f0: 1700, f1: 420, q: 2, nivel: 0.28, ataque: 0.02, dur: 0.7 }], ['golpe', 1.2, { f: 58, dur: 0.4, nivel: 0.7 }], ['chapa', 1.2, { partes: [{ f: 147, q: 26, g: 0.36, decay: 0.7 }, { f: 390, q: 30, g: 0.16, decay: 0.4 }], roce: 0.012 }]] },
      echa: { db: -17, dur: 0.7, eco: 0.2, toca: [['soplo', 0, { f0: 2600, f1: 1400, q: 0.8, nivel: 0.14, ataque: 0.01, dur: 0.1 }], ['golpe', 0.08, { f: 140, dur: 0.08, nivel: 0.5 }], ['nota', 0.12, { tipo: 'sine', f: 660, f1: 495, nivel: 0.2, ataque: 0.01, dur: 0.4 }]] },
    },
    consejo: { tropa: 'Te quedó mucho sin gastar. Con el Hard Asset cerca de la pelea, eso son cinco soldados a los seis segundos (W).' },
    final: (P, b) => { const g = P.propio[b].gasto; return [['En contratos', Math.round(g.firmas + g.sueldos)], ['Contratados', g.gente], ['Pueblos comprados', g.compras]]; },
    // algunas de las de siempre las dice cuando arranca, contrata, compra o se queda sin plata, y ahí donde estaban dice otra cosa
    frases: { arranca: ['El dividendo primero.'], gesto: ['Resultados garantizados, o le devolvemos su dinero.'], gesto2: ['Halvorsen-Ito pregunta por qué otra vez Meridian.'], compra: ['Adquirir. Fusionar. Repetir.', 'Pueblo adquirido.'], mal: ['No llego. No me pagan para eso.'], elige: ['Con vos, jefe.', 'Contrato renovado.', 'Corre el reloj.', 'Oferta recibida.'], nohaypaso: ['Hasta ahí no llega el contrato.'], sale: ['Te sigo. Va a la factura.'], producir: ['Orden de compra firmada.', 'Lo entregamos llave en mano.'], perdido: ['Hablemos de números.'], levantado: ['Entregado en término.', 'Obra entregada y cobrada.'], plata: ['Fondos insuficientes.'], campana: ['Todos adentro. No se paga aparte.'] },
    no: {
      tregua: ['Hasta las 2:30 no se firma nada', 'Tregua'], espera: ['La próxima tanda, en {n} s', 'En {n} s'], tanda: (eco) => (eco?.et >= 3 ? ['Ya hay dos tandas en el campo: cuando no quede nadie de una se firma otra. Con la J los echás', 'Hay dos'] : ['Ya hay una tanda en el campo: cuando no quede nadie se firma otra. Con la J los echás', 'Hay una']),
      lejosauto: `Muy lejos: a menos de ${HOJA.cerca} m del Hard Asset o de un Centro tuyo`, taller: ['Pide una Fábrica', 'Falta Fábrica'], sinauto: ['Hace falta el Hard Asset: sale del Centro, desde Villa', 'Falta el auto'], frena: ['El Hard Asset tiene que estar quieto al lado', 'Falta el auto'],
      guardia: ['Hay alguien armado del otro al lado: así no lo venden', 'Lo cuidan'], firmando: ['Ya se está firmando uno: {n} s', 'Firmando'], tiros: ['Le están tirando: faltan {n} s', 'Le tiran'], quienes: 'De los elegidos no hay ningún contratado',
      circulo: 'Muy cerca de su base: ahí Meridian no tira a nadie',
    },
  },

  // cómo suena: un timbre limpio de ascensor caro; los tiros de riel, agudos y cortos
  timbre: {
    radio: { onda: 'sine', nota: 660, aire: 0.35, brillo: 0.2 },
    elige: [[0, 1], [0.06, 1.5]], mover: [[0, 1], [0.06, 1.25], [0.12, 1.5]], atacar: [[0, 1.5], [0.06, 1.25], [0.12, 1.5], [0.18, 1.875]],
    tiro: { de: 'seco', tono: 1.18, cola: 0.85 },
  },

  // salen de la radio del shooter: contratos, facturas y letra chica. Lo que no está acá lo dice la frase neutra de vista/son/frases.js
  frases: {
    echa: ['Cuenta cerrada.', 'Contrato cumplido.'],
    elige: ['Con vos, jefe.', 'Contrato renovado.', 'Corre el reloj.', 'El dividendo primero.', 'Oferta recibida.'],
    mover: ['Subimos. Corre el reloj.', 'Va a la factura.', 'Viáticos aparte.', 'Hacia el cliente.'],
    atacar: ['Blanco presupuestado.', 'Ese paga extra.', 'Eso va a salir caro. Para ellos.', 'Se ejecuta la garantía.'],
    avanzar: ['En expansión constante.', 'Abrimos mercado.'],
    parar: ['Trabajo por mi cuenta, entonces.', 'Descanso no facturable.'],
    guardia: ['Nos instalamos acá.', 'Sucursal abierta.'],
    dispersar: ['Diversificamos.', 'Riesgo repartido.'],
    atacan: ['¡Avisen al seguro!', '¡Esto no estaba en el contrato!'],
    perdida: ['Se rescindió un contrato.', 'Una vacante más.'],
    llega: ['Entrega en término.', 'Llegamos. Firme acá.'],
    nohaypaso: ['No llego. No me pagan para eso.'],
    juntar: ['A recaudar.', 'Eso ya tiene dueño: nosotros.'],
    construir: ['Obra licitada.', 'Lo entregamos llave en mano.'],
    ayudar: ['Arriba, que no cubre la póliza.', 'Servicio de posventa.'],
    reunion: ['Nos vemos en la sucursal.'],
    producir: ['Resultados garantizados, o le devolvemos su dinero.', 'Orden de compra firmada.'],
    campana: ['Todos adentro. No se paga aparte.', 'Evacuación de personal.'],
    trueque: ['Operación cerrada.', 'El mercado nunca cierra.'],
    levantado: ['Inauguración, sin brindis.', 'Obra entregada y cobrada.'],
    sale: ['Personal nuevo, a prueba.', 'Unidad entregada con garantía.'],
    etapa: ['Subimos de categoría.', 'La Junta aprobó la ampliación.'],
    mejora: ['Versión nueva instalada.', 'Inversión amortizada.'],
    plata: ['Fondos insuficientes.', 'La Junta no aprueba ese gasto.'],
    cupo: ['No hay más contratos. Faltan viviendas.', 'Plantel completo.'],
    base: ['¡Atacan la casa central!', '¡Daños en propiedad privada!'],
    obreros: ['¡Tiran contra el personal!', '¡Accidente laboral!'],
    agotado: ['Yacimiento amortizado.', 'Ya no da ganancia.'],
    sintrabajo: ['Hay personal ocioso. Se descuenta.'],
    pueblo: ['Adquirir. Fusionar. Repetir.', 'Pueblo adquirido.'],
    perdido: ['Hablemos de números.', 'Nos cerraron una sucursal.'],
    dominio: ['Cinco pueblos en cartera. A sostener.'],
    victoria: ['Mercado cerrado. Cobramos.'],
    derrota: ['Se vende en el estado en que se encuentra.', 'Quiebra. Apaguen las luces.'],
    tipos: {
      fus: { elige: ['Contratista en servicio.', 'Tarifa por hora.'] },
      at: { elige: ['Embalaje reforzado listo.', 'Traje el pesado.'], atacar: ['Adquisición hostil.', 'Lo damos de baja del inventario.'] },
      exp: { elige: ['Envío en la calle.', 'Entrega en el día.'], mover: ['Puerta a puerta.'], atacar: ['Se entrega en mano.'] },
      tan: { elige: ['Apex a la orden.', 'Asientos de cuero, motor caliente.'], mover: ['Capital en movimiento.'], atacar: ['Posición dominante.'] },
      art: { elige: ['Dividend listo para repartir.', 'Riel cargado.'], atacar: ['Reparto de utilidades.'] },
      nav: { elige: ['Blue Chip en alza.', 'Clase ejecutiva, sin escalas.'], mover: ['Cambio de cotización.'] },
      obr: { elige: ['Subcontratista presente.', 'Traje mis herramientas.'], mover: ['Voy. Se cobra el viaje.'], juntar: ['Comisión por tonelada.'], construir: ['Según pliego.'] },
      bes: { elige: ['Ala de Obsidiana. Activo estratégico.', 'La Junta en persona.'], mover: ['Despejen la pista.'], atacar: ['Liquidación total.'] },
    },
  },
};
