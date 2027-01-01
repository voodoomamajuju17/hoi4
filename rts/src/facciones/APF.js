/** La Federación de los Pueblos Africanos: consejos comunitarios que se hablan por radio, acerías propias, cúpulas de madera laminada y árboles solares.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/APF.js. */
import { HOJA, aPie, abriendo, aldeas, contestan, corriendo, esKiboko, esperando, libres, llamadas, llevando, tropa } from '../nucleo/propio/APF.js';

const mmss = (s) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, vienen = (n) => (n === 1 ? 'Viene 1' : `Vienen ${n}`);
const RADIO = '<path d="M6 10h12v11H6zM9 10V3M9.500 14h5M9.500 17.500h2M15 17.500h.01M13 5.500a3 3 0 0 1 0 0M12.500 3.500a4 4 0 0 1 4 4M12.500 .8a6.700 6.700 0 0 1 6.700 6.700"/>', ALDEA = '<path d="M3 21v-6a5 5 0 0 1 10 0v6zM6.500 21v-3.500h3V21M13 21h8M17.500 21V8M17.500 12l-3-2.500M17.500 12l3-2.500M14.500 6l3-2 3 2-3 2z"/>';
/** El botón de la J: con un Kiboko elegido, bajar; si no, la Aldea. */
function jota(P, b, ids) {
  if (ids.length) { let n = 0; for (const i of ids) n += P.suben[i]; return { n: 'Bajar', dice: n === 1 ? '1 a bordo' : `${n} a bordo`, tono: n ? 'bien' : undefined }; }
  const n = aldeas(P, b).length; return { n: 'Aldea', dice: P.eco[b].et < 2 ? 'Desde Villa' : n ? `Van ${n} de ${HOJA.aldeas}` : 'Lejos de casa', globo: `Depósito, Vivienda para seis y defensa en uno, a más de ${HOJA.aldea} m de tu Centro. Hasta ${HOJA.aldeas}. Va el Obrero más a mano. Con un Kiboko elegido, esta letra baja a los que lleva` };
}

export default {
  n: 'Federación', el: 'la Federación', largo: 'Federación de los Pueblos Africanos',
  quienes: 'Muchos pueblos, un solo consejo. Acá nadie sobra.',
  color: 0xff7a14, tinta: '#f0913a', tonos: ['#f57a2a', '#b4591f', '#793c16'],
  // un árbol solar: el tronco y tres paneles de seis lados
  escudo: { fondo: '#4e2a0c', filo: '#f57a2a', dibujo: '<path d="M25 13.3L21 15.6L17 13.3L17 8.7L21 6.4L25 8.7zM15.4 18.7L11.4 21L7.4 18.7L7.4 14.1L11.4 11.8L15.4 14.1zM34.6 18.7L30.6 21L26.6 18.7L26.6 14.1L30.6 11.8L34.6 14.1zM21 15.6V33M21 28.5l-6.8-7.8M21 28.5l6.8-7.8M13 33.5h16"/>' },
  apodo: { fus: 'Fusil Uhuru', at: 'Lanzador Nyati', exp: 'Guepardo', tan: 'Simba', nav: 'Tai', art: 'Kilimanjaro', bes: 'Tembo' },
  edificios: { deposito: 'Bancos de Granos', cuartel: 'Milicias de Aldea', fabrica: 'Acerías de Katanga', pista: 'Red de Aeródromos', canon: 'Artillería del Sahel' },
  automata: false,
  tarjeta: [
    'Levanta todo en tres cuartos del tiempo y sus obreros salen antes.',
    'Con la W marcás un punto por radio: cada uno sale a su hora, corre y llegan juntos. Desde Villa, con la J fundás hasta tres Aldeas lejos de casa: Depósito, Vivienda y defensa en uno.',
    'Se le gana yendo temprano: lo que levanta de más no pelea. Y cuando suena la radio, su casa quedó sola.',
  ],
  unica: 'Kiboko: lleva a seis a pie, y los baja donde sea.',
  lema: 'Se construye mientras crece.',
  voz: { radio: 'Radios Comunitarias', lista: 'Radios Comunitarias', todas: 'El consejo' },
  avisos: {
    radio: { mio: 'Van {n}: llegan en {s} segundos', suyo: 'Sonó la radio de la Federación: llegan en {s} segundos a este punto', tono: ['bien', 'mal'], frase: 'radio' },
    sola: { mio: 'Tu casa quedó sola', suyo: 'Sonó la radio: su casa quedó sola. ¡Entrale!' },
    quedo: { mio: 'Uno se quedó peleando en el camino', tono: 'ambar' },
    lista: { mio: 'La radio está lista', tono: 'bien', va: false, frase: 'lista' },
    rompieron: { mio: 'Rompieron el Kiboko: los de adentro bajaron con media vida', suyo: 'Rompiste el Kiboko: los que llevaba quedaron con media vida', tono: ['mal', 'bien'] },
  },
  // lo que sólo se ve con las reglas de cada una: qué va en cada campo, en src/facciones/index.js. Lo que se dibuja en el campo, en src/vista/propio/APF.js
  propio: {
    unidades: ['kib'], modelos: ['aldea'],   // public/unidades/APF_kib.json y public/edificios/APF_p.json: su lugar en las tiras de retratos es el de estas listas
    cosas: {
      kib: { n: 'Kiboko', pl: 'Kibokos', tecla: 'U', dice: 'Lleva a seis a pie', mas: 'Con gente elegida, soldados u obreros, clic derecho en él y suben. Los baja donde le digas, con la J. Si lo rompen, bajan ahí con la mitad de la vida.', contra: 'Tiene un Kiboko, que lleva a seis a pie y los baja atrás tuyo. Rompelo en el camino: los de adentro bajan con la mitad de la vida.' },
      aldea: { n: 'Aldea', pl: 'Aldeas', f: 1, tecla: 'J', dibujo: ALDEA, dice: 'Depósito y Vivienda', mas: `Va a más de ${HOJA.aldea} m de tu Centro y de otra Aldea, hasta tres. Ahí se descarga, da lugar para seis y se defiende sola. No es un Centro: no saca Obreros, y con ella sola no alcanza para no perder.`, contra: 'Fundó una Aldea lejos de su casa: aguanta más que un Depósito, y le da de comer. Volteala antes de que junte.' },
    },
    verbo: {
      v: 'radio', n: 'Radio', forma: 'punto', quien: null, opta: 'tropa', dibujo: RADIO, radio: 6, frase: 'radio',
      ayuda: `Van los que elegiste, o todos si no elegiste a nadie. Cada uno sale a su hora, corre ${Math.round(HOJA.corre * 100 - 100)}\u00a0% más rápido y sin tirar, y llegan juntos. Otra, al minuto`,
      lee(P, b) { const X = P.propio[b], n = HOJA.contestan[P.eco[b].et - 1]; return X.radio > P.t ? { dice: 'Descansa', reloj: X.radio, de: HOJA.vuelve } : { dice: n > 99 ? 'Contestan todos' : `Contestan ${n}` }; },
      dice(P, b, o, no) { if (no) return ''; const { L, s } = contestan(P, b, o.ids, o.x, o.z); return `${vienen(L.length)} · ${L.length === 1 ? 'llega' : 'llegan'} en ${mmss(s)}`; },
      consejo(P, b) { if (P.propio[b].n || P.t < 240 || tropa(P, b).length < 6) return null; const p = P.pueblos.find((e) => P.bando[e] === b && P.t - P.golpeT[e] < 6); return p === undefined ? null : `Le están pegando a un pueblo tuyo. Apretá la W y hacé clic al lado: cada uno sale a su hora, corren y llegan todos juntos, en vez de caer de a uno.`; },
    },
    otros: [{
      v: 'baja', n: 'Bajar', forma: 'punto', quien: esKiboko, funda: 'aldea', dibujo: ALDEA, radio: HOJA.ronda, frase: 'propio', lee: jota,
      ayuda: `El Kiboko va hasta ese punto y baja a los que lleva, en ronda y en ${HOJA.abre} segundos. Sin un Kiboko elegido, la J funda una Aldea`,
      dice: (P, b, o, no) => { if (no || !o.ids) return ''; let n = 0; for (const i of o.ids) n += P.suben[i]; return n === 1 ? 'Baja 1 acá' : `Bajan ${n} acá`; },
    }],
    clic: [{
      v: 'sube', n: 'Subir', cuando: (P, b, ids, m) => m >= 0 && P.bando[m] === b && esKiboko(P, m) && ids.some((i) => aPie(P, i)),
      dice: (P, b, o, no) => { if (no) return ''; const V = o.ids.filter((i) => aPie(P, i)), n = Math.min(V.length, libres(P, o.blanco, V)); return n < V.length ? `Suben ${n} de ${V.length}: no entran más` : n === 1 ? 'Que suba' : `Que suban los ${n}`; },
    }],
    cuenta: { n: 'Radio', dibujo: RADIO, dice: 'Cuánto falta para poder llamar otra vez', lee: (P, b) => (P.propio[b].radio > P.t ? { reloj: P.propio[b].radio } : { dice: 'lista' }) },
    /** Las llamadas en camino y los Kibokos con gente: se tocan, y quedan elegidos. */
    filas(P, b) {
      const L = []; for (const c of llamadas(P, b)) { const ids = []; for (let a = 0; a < P.cuantas[b]; a++) if (P.lazo[P.lista[b][a]] === c.n && (esperando(P, P.lista[b][a]) || corriendo(P, P.lista[b][a]))) ids.push(P.lista[b][a]); if (ids.length) L.push({ n: 'Radio', dice: vienen(ids.length), reloj: c.llegan, tono: 'bien', ids, x: c.x, z: c.z }); }
      for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (esKiboko(P, i) && P.suben[i]) L.push({ n: 'Kiboko', dice: `Lleva ${P.suben[i]}`, ids: [i], x: P.x[i], z: P.z[i] }); } return L;
    },
    como: (P, i) => (P.edis ? (esperando(P, i) ? 'Espera su hora' : corriendo(P, i) ? 'Corre' : abriendo(P, i) ? 'Bajan' : llevando(P, i) ? 'Lleva gente' : '') : ''),
    /** Lo que ve el otro donde va a mandar a los suyos: que ahí llegan, y cuándo. */
    ojo(P, b, ids, x, z) { const c = llamadas(P, b).find((q) => q.dicho && Math.hypot(q.x - x, q.z - z) < 40); return c ? `Ahí llegan los de la Federación en ${Math.max(1, Math.ceil(c.llegan - P.t))} s` : ''; },
    final: (P, b) => [['Llamadas', P.propio[b].n ?? 0], ['Aldeas', P.eco[b].hechas.aldea ?? 0], ['Llevó en Kiboko', P.propio[b].subio ?? 0]],
    no: {
      espera: ['La radio está lista en {n} s', 'Descansa'], nadie: ['No hay tropa que pueda venir: los que están de guardia no contestan', 'Sin tropa'], yaestan: ['Ya están ahí', 'Ya están'],
      cercaaldea: [`Muy cerca: una Aldea va a más de ${HOJA.aldea} m de tu Centro y de otra Aldea`, 'Muy cerca'], solopie: ['Sube gente a pie: máquinas no', 'Sólo a pie'], lleno: ['Está lleno: entran seis', 'Lleno'], sinnadie: ['No lleva a nadie: elegí gente a pie y hacé clic derecho en él', 'Vacío'], aflote: ['Está en el agua: que se arrime a la orilla', 'En el agua'],
    },
    frases: { arranca: ['Buen día, radio. Se construye mientras crece.'], radio: ['A todas las radios: nos vemos ahí.', 'Cada uno a su hora, y llegamos juntos.', 'Consejo a las aldeas: vengan.'], lista: ['Micrófono abierto.'], propio: ['Bajen con cuidado, que llegamos.'], mal: ['Quedó poca gente en la casa.'], sale_kib: ['Kiboko listo. Suban, que hay lugar.'] },
    // la radio: el chasquido al abrir, tres notas con soplo y el corte; y el Kiboko, que abre las puertas
    sonidos: {
      radio: { db: -11, dur: 1.9, eco: 0.3, toca: [['soplo', 0, { f0: 2600, f1: 1700, q: 0.5, nivel: 0.3, ataque: 0.004, dur: 1.5 }], ['golpe', 0, { f: 170, dur: 0.05, nivel: 0.35 }], ['nota', 0.12, { tipo: 'triangle', f: 349, nivel: 0.3, ataque: 0.01, dur: 0.26, corte: 2300 }], ['nota', 0.4, { tipo: 'triangle', f: 440, nivel: 0.3, ataque: 0.01, dur: 0.26, corte: 2300 }], ['nota', 0.68, { tipo: 'triangle', f: 587, nivel: 0.34, ataque: 0.01, dur: 0.6, corte: 2500 }], ['golpe', 1.45, { f: 150, dur: 0.06, nivel: 0.35 }]] },
      puertas: { db: -14, dur: 1.1, eco: 0.2, toca: [['soplo', 0, { f0: 3800, f1: 700, q: 0.7, nivel: 0.36, ataque: 0.01, dur: 0.5 }], ['chapa', 0.28, { partes: [{ f: 310, q: 18, g: 0.32, decay: 0.2 }, { f: 760, q: 22, g: 0.15, decay: 0.12 }] }], ['golpe', 0.3, { f: 95, dur: 0.12, nivel: 0.45 }]] },
    },
  },

  // cómo suena: las Radios Comunitarias, una voz con aire de fondo que sube y baja como quien habla; los tiros, medios y apretados
  timbre: {
    radio: { onda: 'triangle', nota: 349, aire: 0.95, brillo: 0.06 },
    elige: [[0, 1], [0.11, 1.12]], mover: [[0, 1.12], [0.1, 1], [0.17, 1.26]], atacar: [[0, 1.26], [0.09, 1.26], [0.15, 1.12], [0.23, 1.5]],
    tiro: { de: 'sucio', tono: 1.06, cola: 0.9 },
  },

  // las primeras de cada orden salen de la radio del shooter; el resto sigue esa voz: se habla en plural, se vota, se pregunta y se avisa por radio
  frases: {
    elige: ['Vamos juntos.', 'Presente, consejo.', 'Con vos, hermana.', 'Te escuchamos.'],
    mover: ['Caminamos.', 'Hacé lugar, que somos varios.', 'Adelante, juntos.', 'Paso largo.'],
    atacar: ['A ése lo rodeamos.', 'De ahí no pasa.', 'Todos sobre ése.', 'Nadie se salva solo.'],
    avanzar: ['Abrimos camino.', 'Juntos y mirando lejos.'],
    parar: ['El consejo decide.', 'Paramos acá.'],
    guardia: ['De acá no se mueve nadie.', 'Raíces acá.'],
    dispersar: ['Cada cual por su lado.'],
    atacan: ['¡Hermanos, me dieron!', '¡Nos tiran, cierren la ronda!'],
    perdida: ['Se calló una radio.', 'Guarden su lugar en la ronda.'],
    llega: ['Llegamos todos.'],
    nohaypaso: ['Ese camino no llega.'],
    juntar: ['Vamos por la carga.', 'Entre varios pesa menos.'],
    construir: ['Lo levantamos entre todos.', 'Arriba esas vigas.'],
    ayudar: ['Arriba, que faltás.', 'Se arregla entre todos.'],
    reunion: ['Nos vemos en ese punto.'],
    producir: ['Que vengan más manos.', 'Va el pedido por radio.'],
    campana: ['¡Aviso a todas las radios: adentro!', '¡A la ronda, rápido!'],
    trueque: ['Trato hecho, vecina.', 'Nos sirve a los dos.'],
    levantado: ['Está en pie.', 'Terminado y conectado.'],
    sale: ['Llega uno más a la ronda.', 'Ya está con nosotros.'],
    etapa: ['El consejo dio el paso.', 'Donde se levanta uno, se levantan todos.'],
    mejora: ['Votado y aprobado.', 'Aprendimos otra forma.'],
    plata: ['El granero quedó corto.', 'Falta otra cosecha.'],
    cupo: ['No queda lugar para otro.', 'Hacen falta más casas.'],
    base: ['¡Atacan el consejo!', '¡Fuego en nuestras casas!'],
    obreros: ['¡Atacan a los que trabajan!', '¡Ayuda en el campo!'],
    agotado: ['Este campo ya dio todo.', 'Se terminó. A otra parte.'],
    sintrabajo: ['Hay manos sin tarea.'],
    pueblo: ['Un pueblo más en el consejo.', 'Nos abrieron la puerta.'],
    perdido: ['Un pueblo menos en la ronda.', 'Falta una voz en el consejo.', 'Vamos a volver a preguntar.'],
    dominio: ['Cinco pueblos, un consejo. Aguanten.'],
    victoria: ['Soy porque somos.'],
    derrota: ['Volveremos. El baobab sigue ahí.'],
    tipos: {
      fus: { elige: ['Aquí, en la ronda.', 'Paso firme.'] },
      at: { elige: ['La carga está lista.', 'Que se acerque el grande.'], atacar: ['Derecho al hierro.'] },
      exp: { elige: ['Guepardo al acecho.', 'Ya vi el otro lado.'], mover: ['El guepardo corre.'] },
      tan: { elige: ['Simba escucha.', 'Quietos, pero despiertos.'], atacar: ['Que se oiga el rugido.'] },
      art: { elige: ['Kilimanjaro en posición.', 'Contá hasta el trueno.'], atacar: ['Que truene.'] },
      nav: { elige: ['Tai arriba.', 'Se ve todo el valle.'], mover: ['Con el viento.'] },
      obr: { elige: ['Manos listas.', '¿Qué falta hacer?'], mover: ['Ya voy, hermana.'], atacar: ['¡Con la pala, entonces!'], construir: ['Pasame la viga.'] },
      bes: { elige: ['Tembo está con nosotros.', 'Donde pisa Tembo, queda camino.'], mover: ['Tiembla el suelo.'], atacar: ['Giren la torre.'] },
    },
  },
};
