/** La Comuna: paneles blancos, tapas rojas, juntas negras. Autómatas que trabajan por turnos: el sistema propone, el Consejo aprueba y todo suena a aviso de oficina.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/ASC.js. */
import ASC, { HOJA, aGuerra, aTrabajo, apagada, computo, cuenta, datacenters, deGrupo, enCarga, enGuerra, pasarse, prendiendo, toque } from '../nucleo/propio/ASC.js';
import { EDI, ETAPAS, HERR, JUNTA } from '../nucleo/datos.js';
import { esIsla } from '../nucleo/agua/orilla.js';

const TRABAJO = 0, GUERRA = 1, CARGA = 2, DESGUACE = ASC.campo.huerta, van = (n, uno, mas) => (n === 1 ? uno : `${n} ${mas}`);
/** Lo que haría ahora «Guerra» o «Trabajo»: cuántos despiertan, cuántos se duermen, y cuánto deja de entrar por minuto con esos obreros parados. */
function cambia(P, b, k) { const { prende, apaga } = (k ? aGuerra : aTrabajo)(P, b), E = P.eco[b].entra, { obrOn } = cuenta(P, b); return { n: prende.length, m: apaga.length, menos: k && obrOn ? Math.round(((E.h + E.l) * apaga.length) / obrOn / 10) * 10 : 0 }; }
/** Al rojo, o sin luz: los dos botones lo dicen, con su reloj. */
const corre = (X) => (X.carga ? { dice: 'Al rojo', reloj: X.carga, de: HOJA.carga, tono: 'bien', globo: 'Todo prendido, y la tropa pega la mitad más. Cuando se corta se duerme la mitad, los de adelante primero: traelos para atrás antes' } : X.apagon ? { dice: 'Sin luz', reloj: X.apagon, de: HOJA.apagon, tono: 'mal', globo: 'Duerme la mitad de la tropa y la mitad de los obreros. Cuando vuelve la luz se prende sola la tropa, y los obreros que entren' } : null);
function guerra(P, b) {
  const X = P.propio[b], ya = corre(X); if (ya) return ya; const { n, m, menos } = cambia(P, b, GUERRA), Q = cuenta(P, b);
  if (n) return { dice: van(n, '1 despierta', 'despiertan'), pie: m ? `${m} a dormir` : 'nadie se duerme', globo: `PLAN-41 propone: ${n} a la guerra${m ? `, ${van(m, 'un obrero', 'obreros')} a dormir. Entran ${menos} menos por minuto` : ', y nadie se duerme'}. Y la que salga, sale prendida`, largo: 'lo mismo. Con la tropa ya prendida, sobrecarga' };
  if (!Q.tropa) return { dice: '' }; const ya_ = P.t >= X.vuelve && pasarse(P, b);   // en verde, sólo cuando conviene de verdad: la misma cuenta que hace la computadora
  return { dice: Q.tropaOn < Q.tropa ? 'No entra más' : 'Toda prendida', pie: '1 s: sobrecarga', tono: ya_ ? 'bien' : '', globo: `${Q.tropaOn < Q.tropa ? 'Ya no entra más tropa prendida' : 'Ya está toda la tropa prendida'}. ${ya_ ? 'La pelea es grande, pareja y de cerca: es el momento de sobrecargar' : 'Sobrecargar rinde en una pelea grande y de cerca, con casi toda la tropa ahí. En las demás se pierde más de lo que se gana'}` };
}
function trabajo(P, b) { const ya = corre(P.propio[b]); if (ya) return ya; const { n, m } = cambia(P, b, TRABAJO), Q = cuenta(P, b), G = P.propio[b].guerra; return n ? { tono: G === 2 ? 'bien' : '', dice: van(n, '1 despierta', 'despiertan'), pie: m ? `${m} a dormir` : 'nadie se duerme', globo: `PLAN-41 propone: ${van(n, 'un obrero', 'obreros')} a trabajar${m ? `, y ${m} de la tropa a dormir, los más lejos de la pelea primero` : ', y nadie se duerme'}` } : { dice: Q.obrOn < Q.obr ? 'No entra más' : 'Todos prendidos', ...(G ? { pie: 'fin de guerra', globo: 'Los obreros ya están prendidos. Con esto, la tropa que salga no les saca el lugar' } : {}) }; }
/** El botón de la W dice lo que va a hacer con lo elegido: a cuántos prende, o a cuántos apaga. */
function grupo(P, b, ids = []) { const { apagados } = cuenta(P, b), si = ids.length && toque(P, b, ids), n = si ? deGrupo(P, b, ids).prende.length : ids.length; return { n: `${si ? 'Prender' : 'Apagar'}${n ? ` ${n}` : ''}`, dice: apagados ? van(apagados, '1 apagado', 'apagados') : 'nadie apagado' }; }
/** Cómo se hace más lugar. Con los Datacenters de esta etapa ya puestos, mandar a levantar otro sería mandarlo a nada. */
const masLugar = (eco) => (!eco || eco.cupo < eco.techo ? 'levantá un Datacenter o tomá un pueblo' : ETAPAS[eco.et + 1] ? `pasá a ${ETAPAS[eco.et + 1].n} o tomá un pueblo` : 'tomá un pueblo');

export default {
  n: 'Comuna', el: 'la Comuna', largo: 'Comuna Socialista Automatizada',
  quienes: 'Autómatas sin patrón. Hay un plan para cada cosa, y el plan no duerme.',
  color: 0xe8180f, tinta: '#ff8d84', tonos: ['#e2685c', '#b8453b', '#822e28'],
  escudo: { fondo: '#4e1a18', filo: '#ff6a5f', trazo: '#fff', dibujo: '<circle cx="21" cy="21" r="7.5"/><circle cx="21" cy="21" r="2.6" fill="#fff" stroke="none"/><path d="M21 13.5V8.5M21 33.5v-5M28.5 21h5M8.5 21h5"/>' },
  apodo: { fus: 'Fusil Comuna', at: 'Lanzador Huelga', exp: 'Centinela', tan: 'Consejo', nav: 'Enjambre', art: 'Plenario', bes: 'Centinela III', obr: 'Autómata' },
  edificios: { centro: 'Núcleo del Plan', cuartel: 'Armería Colectiva de Lieja', fabrica: 'Kombinat Panzerwerk 7', pista: 'Aerokombinat Automático', canon: 'Kombinat de Artillería del Ruhr' },
  automata: true,

  // cómo suena: pitidos cortos y exactos de máquina; los tiros, secos y parejos
  timbre: {
    radio: { onda: 'square', nota: 587, aire: 0, brillo: 0 },
    elige: [[0, 1], [0.05, 2]], mover: [[0, 2], [0.045, 1.5], [0.09, 1.5], [0.135, 2]], atacar: [[0, 2], [0.045, 2.38], [0.09, 2], [0.135, 2.38], [0.18, 3]],
    tiro: { de: 'seco', tono: 1, cola: 1 },
  },

  frases: {
    elige: ['Turno iniciado.', 'Unidad a la espera.', 'Instrucción.', 'Línea disponible.', 'Operativa.'],
    mover: ['Traslado en curso.', 'Ruta asignada.', 'Trayecto cargado.', 'Se cumple.'],
    atacar: ['Blanco en planilla.', 'Se procede.', 'Cuota de fuego habilitada.', 'Objetivo asignado.'],
    avanzar: ['Avance por etapas.', 'Barrido en curso.'],
    parar: ['Línea detenida.', 'Pausa.'],
    guardia: ['Puesto fijo.', 'Custodia iniciada.'],
    dispersar: ['Separación reglamentaria.'],
    atacan: ['Se recibe fuego.', 'Daño en la línea.'],
    perdida: ['Baja registrada.', 'El sistema puede equivocarse. Lo que no hace es avisar.'],
    llega: ['Trayecto cumplido.'],
    nohaypaso: ['Ruta inexistente.'],
    juntar: ['Recolección asignada.', 'Cuota en curso.', 'Cada uno recibe lo que necesita. Exactamente.'],
    construir: ['Plano aprobado.', 'Montaje iniciado.'],
    ayudar: ['Mantenimiento en curso.', 'Se repara.'],
    reunion: ['Punto de encuentro fijado.'],
    producir: ['Pedido en línea.', 'Orden de fábrica.'],
    campana: ['Repliegue general.', 'Se suspenden las tareas.'],
    trueque: ['Canje registrado.'],
    levantado: ['Montaje completo.', 'Edificio habilitado.'],
    sale: ['Unidad entregada.', 'Sale de línea.'],
    etapa: ['Nueva etapa del plan.', 'El plan avanza.'],
    mejora: ['Norma actualizada.', 'Rendimiento corregido.'],
    plata: ['Existencias insuficientes.', 'Faltan insumos.'],
    cupo: ['Falta Cómputo.', 'Sin plazas disponibles.'],
    base: ['Ataque en la planta.', 'Daño en las instalaciones.'],
    obreros: ['Autómatas de cosecha bajo fuego.', 'Cuadrilla atacada.'],
    agotado: ['Yacimiento agotado.', 'Fuente sin existencias.'],
    sintrabajo: ['Ocupación: ninguna requerida.'],
    pueblo: ['Comuna incorporada.', 'Las llaves las teníamos nosotros.'],
    perdido: ['El Plan quedó tuerto.', 'Pueblo dado de baja.'],
    dominio: ['Cinco pueblos en planilla. Se sostiene.'],
    victoria: ['Plan cumplido. Fin del turno.'],
    derrota: ['Voté que no dos veces.', 'Meta no alcanzada. Se reprograma.'],
    // las de sus reglas
    arranca: ['Buen turno. Las llaves las teníamos nosotros.'],
    gesto: ['Se corrige la asignación.', 'Planilla corregida.'],
    guerra: ['Queda aprobado. Cuarenta a uno.', 'Enjambre, despierten.'],
    trabajo: ['Al turno. Cada uno recibe lo que necesita. Exactamente.'],
    propone: ['Propone: {n} a la guerra.'],
    carga: ['Todo va más rápido, hasta que algo se funde.'],
    apagon: ['Corte por prioridad de cómputo. Duración estimada: 25 segundos.'],
    vuelve: ['Red en servicio. Se retoma el turno.'],
    calma: ['Sin contacto. Propone: {n} a la cosecha.'],
    tipos: {
      fus: { elige: ['Fusil calibrado.', 'Operario de tiro.'] },
      at: { elige: ['Carga montada.', 'Huelga convocada.'], atacar: ['Se declara la huelga.'] },
      exp: { elige: ['Centinela en línea.', 'Sensores activos.'], mover: ['Recorrido en curso.'] },
      tan: { elige: ['Consejo en sesión.', 'Motor en temperatura.'], atacar: ['Aprobado. Cuarenta a uno.'] },
      art: { elige: ['Plenario convocado.', 'Coordenadas, por favor.'], atacar: ['Parábola resuelta.'] },
      nav: { elige: ['Enjambre en altura.', 'Rotores parejos.'], mover: ['Corredor aéreo asignado.'] },
      obr: { elige: ['Operario presente.', 'Herramienta retirada.'], mover: ['Me traslado.'], construir: ['Según plano.'] },
      bes: { elige: ['Centinela III operativo.', 'Seis patas, un turno.'], mover: ['Despejen la vía.'], atacar: ['Demolición autorizada.'] },
    },
  },

  /* ---- sus reglas */
  tarjeta: [
    'Tiene más robots de los que puede prender.',
    'Apagás a los que cosechan para prender a los que pelean, y al revés. En un apuro sobrecargás la red: veinte segundos pegando la mitad más, y después se te duerme la mitad de todo.',
    'Volale los Datacenters, o atacala en dos lugares: no le alcanza para los dos. Si se pone al rojo, retrocedé y volvé cuando se le corte la luz.',
  ],
  lema: 'Nadie sobra. Nada se pierde.',
  voz: { perdida: 'El Consejo', derrota: 'Anneliese Brandt', guerra: 'El Consejo', todas: 'PLAN-41' },
  avisos: {
    propone: { mio: 'Vienen: tocá Guerra, {n} a la pelea', tono: 'ambar', frase: 'propone' },
    calma: { mio: 'No queda nadie cerca: tocá Trabajo, {n} a la cosecha', tono: 'ambar', frase: 'calma' },
    carga: { mio: 'Al rojo {n} s. Antes de que se corte, traé a los de adelante', suyo: 'La Comuna se puso al rojo: retrocedé {n} s y se le corta la luz', tono: ['bien', 'mal'], frase: 'carga' },
    apagon: { mio: 'Se cortó la luz: duerme la mitad', suyo: 'Se le cortó la luz a la Comuna: pegales a los dormidos', frase: 'apagon' },
    vuelve: { mio: 'Volvió la luz', suyo: 'A la Comuna le volvió la luz', frase: 'vuelve' },
    apaga: { mio: 'Falta Cómputo: {n} a dormir', tono: 'mal', frase: 'perdido' },
  },
  propio: {
    modelos: ['vivienda', 'huerta'],
    verbo: {
      v: 'luz', n: 'Apagar', forma: 'ya', quien: 'todos', elegi: 'Elegí robots', dibujo: '<path d="M12 3v8"/><path d="M7.200 6.200a8 8 0 1 0 9.600 0"/>',
      ayuda: 'Prende a los elegidos que duermen, y si ya están todos prendidos, los apaga. Apagados no gastan Cómputo y se reparan solos, estén donde estén. Prenderse tarda 2 s',
      arma: (P, b, o) => ({ n: toque(P, b, o.ids) }), lee: grupo, dicho: (o) => (o.n ? 'Prender' : 'Apagar'),
    },
    otros: [
      { v: 'todos', k: GUERRA, n: 'Guerra', forma: 'ya', quien: null, mantiene: 1, frase: 'guerra', dibujo: '<path d="M12 21V4M6.500 9.500L12 4l5.500 5.500"/><path d="M5 21h14"/>', ayuda: 'Prende a toda la tropa que entre, y a la que vaya saliendo, y apaga a los obreros que hagan falta',
        largo: `sobrecarga, ${HOJA.carga} s con todo prendido y pegando la mitad más. Después, ${HOJA.apagon} s sin luz: se duerme la mitad, los de adelante primero`, lee: guerra, arma: (P, b, o) => (o.largo && enGuerra(P, b) ? { k: CARGA } : null) },   // con la tropa dormida, apretar fuerte es pedir la guerra: el primero despierta, y el segundo sobrecarga
      { v: 'todos', k: TRABAJO, n: 'Trabajo', forma: 'ya', quien: null, frase: 'trabajo', dibujo: '<path d="M4 20l9-9"/><path d="M9 5.500c4-2.500 8.500-1 10.500 4.500l-3-1.500-3.500 3.500-2.500-2.500L13 6.500z"/>', ayuda: 'Prende a todos los obreros que entren, y apaga a la tropa que haga falta, la más lejana a la pelea primero', lee: trabajo },
    ],
    cuenta: {
      n: 'Cómputo', dibujo: '<path d="M13 2.500L5.500 13.500H11L10 21.500l8.500-12H12.500z"/>', gente: true, ajena: true, dice: 'Los lugares prendidos, y cuántos puede tener prendidos a la vez',
      lee: (P, b) => {
        const X = P.propio[b], C = computo(P, b), { on, apagados } = cuenta(P, b), S = P.eco[b], hasta = X.carga || X.apagon; return { v: on, de: C, reloj: hasta || undefined, tono: X.apagon ? 'mal' : '', dice: apagados ? van(apagados, '1 apagado', 'apagados') : '', parte: hasta ? Math.max(0, hasta - P.t) / (X.carga ? HOJA.carga : HOJA.apagon) : C ? Math.min(1, on / C) : 0,
          globo: `: <b>${on}</b> prendidos de <b>${C}</b>, contando lugares. En total son <b>${S.pob}</b> de <b>${S.cupo}</b>, que es una vez y media.<br>El ${EDI.centro.n} da ${HOJA.centro[0]} y el segundo ${HOJA.centro[1]}, cada pueblo ${HOJA.pueblo}, y cada Datacenter ${HOJA.datacenter}: hay ${datacenters(P, b)}, y en esta etapa entran ${HOJA.tope[S.et]}` };
      },
    },
    como: (P, i) => (apagada(P, i) ? 'Apagado' : prendiendo(P, i) ? 'Prendiéndose' : ''),
    cosas: {
      vivienda: { n: 'Datacenter', pl: 'Datacenters', f: 0, cae: 'perdido', dice: `Prende ${HOJA.datacenter} más`, mas: `Suma ${HOJA.datacenter} de Cómputo: los que puede tener prendidos a la vez. Entran ${HOJA.tope[1]}, ${HOJA.tope[2]}, ${HOJA.tope[3]} y ${HOJA.tope[4]}, según la etapa. Si lo rompen, se apaga lo que sobra.` },
      huerta: { n: 'Desguace', pl: 'Desguaces', f: 0, otra: ['llenar', 'llena', 'llenando', 'llenó', 'vacío'], dice: `Llenarlo cuesta ${DESGUACE.resiembra}`, mas: `Entran ${DESGUACE.lug} obreros y da ${DESGUACE.siembra} de chatarra. Cuando se acaba se llena solo otra vez, por ${DESGUACE.resiembra}. Va a menos de ${JUNTA.baja} m de tu ${EDI.centro.n} o de un ${EDI.deposito.n}, que es donde descargan.` },
      deposito: { mas: `Ponelo pegado a un campo: hasta ${JUNTA.baja} m sirve, y cuanto más cerca, menos caminan. De otro ${EDI.deposito.n}, a ${JUNTA.aparte} m o más. Tira a lo que se acerque y hace las Herramientas.` },
      herr: { dice: `Todos juntan ${Math.round(HERR * 100)}\u00a0% más`, mas: 'Cada obrero junta más rápido y carga más por viaje, también los que salgan después. Con pocos obreros prendidos, esa chatarra rinde más en robots.' },
      centro: { dice: 'Otra vida, más obreros', mas: `Da ${HOJA.centro[1]} de Cómputo, saca otra fila de obreros y se defiende. Perdés cuando te quedás sin ninguno.` },
    },
    // las que ya dice alguien de arriba no se dicen dos veces, y las de una persona no van en boca de otra
    frases: { juntar: ['Recolección asignada.', 'Cuota en curso.'], pueblo: ['Comuna incorporada.'], perdido: ['El Plan quedó tuerto.'], sintrabajo: ['Ocupación: ninguna requerida.'], derrota: ['Voté que no dos veces.'], perdida: ['Me preguntan si el sistema puede equivocarse. Sí. Lo que no hace es avisar.'] },
    // máquinas de fábrica, no monstruos: el transformador que se apaga; el que arranca; la red que sube hasta zumbar; el corte, con la térmica que salta; y vuelve
    sonidos: {
      apaga: { db: -15, dur: 0.9, eco: 0.2, toca: [['golpe', 0, { f: 95, dur: 0.07, nivel: 0.3 }], ['nota', 0, { tipo: 'square', f: 392, f1: 98, nivel: 0.13, ataque: 0.005, dur: 0.55, corte: 1200 }], ['nota', 0.02, { tipo: 'sine', f: 196, f1: 49, nivel: 0.3, ataque: 0.01, dur: 0.7 }], ['soplo', 0.05, { f0: 1500, f1: 260, q: 1, nivel: 0.14, ataque: 0.02, dur: 0.5 }]] },
      prende: { db: -17, dur: 1.6, eco: 0.2, toca: [['golpe', 0, { f: 120, dur: 0.05, nivel: 0.3 }], ['nota', 0, { tipo: 'sine', f: 60, f1: 240, nivel: 0.28, ataque: 0.1, dur: 1.1 }], ['soplo', 0.05, { f0: 300, f1: 1900, q: 1.1, nivel: 0.12, ataque: 0.3, dur: 0.9 }], ['nota', 0.55, { tipo: 'square', f: 587, nivel: 0.1, ataque: 0.004, dur: 0.09, corte: 2600 }], ['nota', 0.72, { tipo: 'square', f: 587, nivel: 0.1, ataque: 0.004, dur: 0.09, corte: 2600 }], ['nota', 0.9, { tipo: 'square', f: 880, nivel: 0.12, ataque: 0.004, dur: 0.3, corte: 2600 }]] },
      carga: { db: -9, dur: 2.6, eco: 0.35, toca: [['golpe', 0, { f: 60, dur: 0.25, nivel: 0.5 }], ['nota', 0, { tipo: 'sawtooth', f: 55, f1: 220, nivel: 0.26, ataque: 0.15, dur: 2.2, corte: 900 }], ['nota', 0, { tipo: 'sawtooth', f: 56, f1: 226, nivel: 0.2, ataque: 0.15, dur: 2.2, corte: 900 }], ['soplo', 0.4, { f0: 900, f1: 4200, q: 0.8, nivel: 0.34, ataque: 0.8, dur: 1.8 }], ['nota', 0.5, { tipo: 'square', f: 440, nivel: 0.1, ataque: 0.01, dur: 0.22, corte: 2200 }], ['nota', 0.95, { tipo: 'square', f: 554, nivel: 0.1, ataque: 0.01, dur: 0.22, corte: 2200 }], ['nota', 1.4, { tipo: 'square', f: 659, nivel: 0.12, ataque: 0.01, dur: 0.5, corte: 2200 }]] },
      corte: { db: -8, dur: 2.8, eco: 0.45, toca: [['golpe', 0, { f: 48, dur: 0.5, nivel: 0.6 }], ['chapa', 0, { partes: [{ f: 420, q: 25, g: 0.3, decay: 0.25 }, { f: 1130, q: 30, g: 0.14, decay: 0.15 }] }], ['soplo', 0, { f0: 6000, f1: 900, q: 0.6, nivel: 0.36, ataque: 0.002, dur: 0.18 }], ['nota', 0.06, { tipo: 'sawtooth', f: 220, f1: 27, nivel: 0.28, ataque: 0.01, dur: 1.9, corte: 800 }], ['nota', 0.06, { tipo: 'sine', f: 110, f1: 24, nivel: 0.32, ataque: 0.01, dur: 2 }], ['soplo', 0.2, { color: 'brown', f0: 1300, f1: 140, q: 0.7, nivel: 0.4, ataque: 0.05, dur: 1.6 }], ['golpe', 0.45, { f: 80, dur: 0.12, nivel: 0.3 }], ['golpe', 0.78, { f: 66, dur: 0.14, nivel: 0.26 }]] },
      vuelve: { db: -16, dur: 1.8, eco: 0.3, toca: [['golpe', 0, { f: 90, dur: 0.08, nivel: 0.35 }], ['golpe', 0.22, { f: 100, dur: 0.08, nivel: 0.35 }], ['nota', 0.1, { tipo: 'sine', f: 50, f1: 200, nivel: 0.3, ataque: 0.2, dur: 1.4 }], ['nota', 0.5, { tipo: 'square', f: 440, nivel: 0.1, ataque: 0.005, dur: 0.12, corte: 2400 }], ['nota', 0.7, { tipo: 'square', f: 659, nivel: 0.1, ataque: 0.005, dur: 0.12, corte: 2400 }], ['nota', 0.9, { tipo: 'square', f: 880, nivel: 0.12, ataque: 0.005, dur: 0.45, corte: 2400 }]] },
    },
    consejo: { obreros: 'Tuvo más obreros andando desde temprano. Más Datacenters para prenderlos y más Desguaces para ocuparlos.', tropa: 'Te quedó mucho sin gastar. Con otro Cuartel, eso es tropa: aunque duerma, está para cuando haga falta.' },
    pueblo: (P, b, p) => (P.bando[p] === 2 ? (esIsla(P, P.celdas[p], b) ? 'Del otro lado del agua: hacé un Astillero y tus robots cruzan solos, o con una Nave prendida encima, 15 s' : 'Se toma con un robot armado y prendido al lado, 15 s, sin enemigos cerca') : 'Es de ellos: a tiros, y cuando se rinde queda tuyo'),
    tuyo: 'Ahí también podés construir.', da: `Suma ${HOJA.pueblo} de Cómputo`, toma: 'un robot tuyo',
    ojo: (P, b) => (enCarga(P, b) ? 'Está al rojo: pega la mitad más' : ''),
    final: (P, b) => { const X = P.propio[b]; return [['Sobrecargas', X.veces], ...(X.propuso ? [['Aprobaste', `${Math.round((100 * X.aprobo) / X.propuso)} % de lo que propuso`]] : []), ...(X.rotas ? [['Cortadas por un Datacenter', X.rotas]] : [])]; },
    no: {
      apagada: ['Están apagados: se prenden con la W', 'Apagados'], computo: (eco) => [`No hay Cómputo para prenderlos: apagá a otros, o ${masLugar(eco)}`, 'Sin Cómputo'], carga: ['La red está al rojo: {n} s', 'Al rojo'], apagon: ['No hay luz: vuelve en {n} s', 'Sin luz'],
      guerra: ['Primero, prendé a más de la tropa', 'Falta prender'], sintropa: ['Todavía no tenés tropa', 'Sin tropa'], prendida: ['Ya está toda la tropa prendida. Si lo dejás apretado, sobrecarga', 'Ya está'], turno: ['Ya están prendidos todos los obreros', 'Ya está'], espera: ['La red se está enfriando: {n} s', 'Enfriando'],
      topedc: ['En esta etapa no entran más Datacenters', 'Tope de etapa'], nocome: ['La Comuna no usa comida', 'No come'], cupo: (eco) => [`No entran más robots: ${masLugar(eco)}`, 'Falta Cómputo'],
    },
  },
};
