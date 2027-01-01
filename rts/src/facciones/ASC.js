/** La Comuna: paneles blancos, tapas rojas, juntas negras. Autómatas que trabajan por turnos: el sistema propone, el Consejo aprueba y todo suena a aviso de oficina.
 *  Qué es cada campo: ver src/facciones/index.js. Lo de «sus reglas» sólo se mira con ellas prendidas (?propio=1): están en src/nucleo/propio/ASC.js. */
import { HOJA, comoEsta, conviene, cuentaVig, dormida, enApagon, enCarga } from '../nucleo/propio/ASC.js';
import { DEFENSAS, F, T } from '../nucleo/datos.js';

const mas = Math.round(HOJA.golpe * 100 - 100), queda = (P, h) => Math.max(1, Math.ceil(h - P.t));
/** El botón de la W: al rojo, sin luz o enfriándose, con su reloj; y en verde cuando conviene de verdad, que es la misma cuenta que hace la computadora. */
function red(P, b) {
  const X = P.propio[b]; if (enCarga(P, b)) return { dice: 'Al rojo', reloj: X.carga, de: HOJA.carga, tono: 'bien', globo: `Tu tropa pega ${mas}\u00a0% más. Cuando se corta se duerme la mitad, los de adelante primero: traelos para atrás antes` };
  if (enApagon(P, b)) return { dice: 'Sin luz', reloj: X.apagon, de: HOJA.apagon, tono: 'mal', globo: 'Duerme la mitad de tu tropa. Cuando vuelve la luz se levantan solos y hacen lo que les hayas mandado' };
  if (P.t < X.vuelve) return { dice: 'Enfriando', reloj: X.vuelve, de: HOJA.vuelve }; return conviene(P, b) ? { dice: 'Es el momento', tono: 'bien' } : { dice: 'Apretada 1 s' };
}

const VIG = (P, i) => P.tipo[i] === T.vig, plantada = (P, i) => ['planta', 'firme'].includes(comoEsta(P, i));
/** El botón de la J: qué va a hacer con las elegidas, y cuántos lugares de defensa van usados donde está la primera. */
function plantar(P, b, ids) {
  if (!ids.length) return {}; const va = ids.filter((i) => !plantada(P, i)); if (!va.length) return { n: 'Levantar', dice: `Tarda ${HOJA.planta} s`, globo: 'Se levanta y puede caminar, pero caminando no tira. También se levanta sola si la mandás a otro lado' };
  const c = cuentaVig(P, b, P.x[va[0]], P.z[va[0]]); return { n: 'Plantar', dice: `${c.en}: ${c.hay} de ${c.de}`, tono: c.hay < c.de ? 'bien' : 'mal' };
}

export default {
  n: 'Comuna', el: 'la Comuna', largo: 'Comuna Socialista Automatizada',
  quienes: 'Autómatas sin patrón. Hay un plan para cada cosa, y el plan no duerme.',
  color: 0xe8180f, tinta: '#ff8d84', tonos: ['#e2685c', '#b8453b', '#822e28'],
  escudo: { fondo: '#4e1a18', filo: '#ff6a5f', trazo: '#fff', dibujo: '<circle cx="21" cy="21" r="7.5"/><circle cx="21" cy="21" r="2.6" fill="#fff" stroke="none"/>' },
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
    carga: ['Todo va más rápido, hasta que algo se funde.'],
    apagon: [`Corte programado. Duración estimada: ${HOJA.apagon} segundos.`],
    vuelve: ['Red en servicio. Se retoma el turno.'],
    planta: ['Vigía: puesto asignado.', 'Seis patas, un puesto fijo.'],
    tipos: {
      fus: { elige: ['Fusil calibrado.', 'Operario de tiro.'] },
      at: { elige: ['Carga montada.', 'Huelga convocada.'], atacar: ['Se declara la huelga.'] },
      exp: { elige: ['Centinela en línea.', 'Sensores activos.'], mover: ['Recorrido en curso.'] },
      tan: { elige: ['Consejo en sesión.', 'Motor en temperatura.'], atacar: ['Aprobado. Cuarenta a uno.'] },
      art: { elige: ['Plenario convocado.', 'Coordenadas, por favor.'], atacar: ['Parábola resuelta.'] },
      vig: { elige: ['Vigía en turno.', 'Sin relevo previsto.'], mover: ['Seis patas en marcha.', 'Cambio de puesto.'], atacar: ['Se planta y procede.'] },
      nav: { elige: ['Enjambre en altura.', 'Rotores parejos.'], mover: ['Corredor aéreo asignado.'] },
      obr: { elige: ['Operario presente.', 'Herramienta retirada.'], mover: ['Me traslado.'], construir: ['Según plano.'] },
      bes: { elige: ['Centinela III operativo.', 'Seis patas, un turno.'], mover: ['Despejen la vía.'], atacar: ['Demolición autorizada.'] },
    },
  },

  /* ---- sus reglas */
  tarjeta: [
    'Cada 2:30 le sale un obrero gratis, y sus torres aguantan y pegan 25\u00a0% más.',
    `La W apretada sobrecarga la red: ${HOJA.carga} segundos con toda la tropa pegando ${mas}\u00a0% más. Después se corta la luz ${HOJA.apagon} segundos y se duerme la mitad, los de adelante primero.`,
    `Si se pone al rojo, retrocedé ${HOJA.carga} segundos y volvé cuando se le corta la luz. Y pegale lejos de casa, donde sus torres no llegan.`,
  ],
  unica: 'Vigía: camina, y plantada es un Nido que también les tira a las Naves.',
  lema: 'Nadie sobra. Nada se pierde.',
  voz: { perdida: 'El Consejo', derrota: 'Anneliese Brandt', todas: 'PLAN-41' },
  avisos: {
    regalo: { mio: 'Salió un Autómata de regalo', tono: 'bien' },
    carga: { mio: 'Al rojo {n} s: antes de que se corte, traé a los de adelante', suyo: 'La Comuna se puso al rojo: retrocedé {n} s y se le corta', tono: ['bien', 'mal'], frase: 'carga' },
    apagon: { mio: 'Se cortó la luz: duerme la mitad', suyo: 'Se le cortó la luz a la Comuna: pegales a los dormidos', frase: 'apagon' },
    vuelve: { mio: 'Volvió la luz', suyo: 'A la Comuna le volvió la luz', tono: ['bien', 'ambar'], frase: 'vuelve' },
  },
  propio: {
    modelos: ['hangar'],   // public/edificios/ASC_p.json, e img/ASC_p.webp. Está dibujado; la ley, todavía no lo trae
    unidades: ['vig'],   // las que ya tienen modelo, public/unidades/ASC_vig.json
    cosas: { vig: { n: 'Vigía', pl: 'Vigías', f: 1, tecla: 'U', dice: 'Un Nido que camina', mas: `Caminando no tira. Con la J se planta donde está, en ${HOJA.planta} segundos, y tira a ${F.ran[T.vig]} m, también a las Naves. Si la mandás a atacar, se planta sola al llegar. Plantada ocupa el lugar de un Nido.`, gana: 'fusilero, explorador y nave', pierde: 'artillería, tanque y antitanque', contra: 'Tiene una Vigía: plantada es un Nido. Con Artillería la rompés de lejos, y mientras camina no tira.' , campo: { talle: { r: 2.6, alto: 3.6, celdas: 3 }, cuerpo: { huella: -1, ma: 1.4, ml: 1.6 }, tiro: 'ametralla', motor: 'exp' } } },
    verbo: {
      v: 'carga', n: 'Sobrecarga', forma: 'ya', quien: null, mantiene: 1, frase: 'carga', dibujo: '<path d="M13 2.500L5.500 13.500H11L10 21.500l8.500-12H12.500z"/>',
      ayuda: `Toda tu tropa pega ${mas}\u00a0% más por ${HOJA.carga} s. Después, ${HOJA.apagon} s sin luz: se duerme la mitad, los de adelante primero. Sirve en una pelea grande, pareja y de cerca`,
      arma: (P, b, o) => (o.largo ? { k: 1 } : null), lee: red,
      consejo: (P, b) => (P.t >= (P.propio[b].vuelve ?? 0) && !enCarga(P, b) && !enApagon(P, b) && conviene(P, b) ? `Es el momento de sobrecargar: pelea grande, pareja y de cerca. Dejá la W apretada un segundo: ${HOJA.carga} s pegando ${mas}\u00a0% más. Después se te duerme media tropa.` : null),
    },
    otros: [{
      v: 'planta', n: 'Plantar', forma: 'ya', quien: VIG, elegi: 'Elegí la Vigía', frase: 'planta', dibujo: '<path d="M12 3v3M8 6h8l1.500 6h-11z"/><path d="M7 12l-3.500 8.500M17 12l3.500 8.500M10 12l-1 8.500M14 12l1 8.500"/>',
      ayuda: `La Vigía se planta donde está, en ${HOJA.planta} s, y ahí tira como un Nido. Ocupa el lugar de uno: entran ${DEFENSAS.casa} en casa, ${DEFENSAS.pueblo} por pueblo tuyo y ${HOJA.afuera} en el campo. Otra vez, se levanta`,
      arma: (P, b, o) => ({ k: o.ids.some((i) => !plantada(P, i)) ? 1 : 0 }), lee: plantar, dicho: (o) => (o.k ? 'Se planta' : 'Se levanta'),
    }],
    como: (P, i) => (dormida(P, i) ? 'Dormido' : VIG(P, i) ? { camina: 'Camina: no tira', planta: 'Plantándose', firme: 'Plantada', levanta: 'Levantándose' }[comoEsta(P, i)] : ''),
    // las que ya dice alguien de arriba no se dicen dos veces, y las de una persona no van en boca de otra
    frases: { juntar: ['Recolección asignada.', 'Cuota en curso.'], cupo: ['Sin plazas disponibles.', 'Faltan plazas de descanso.'], pueblo: ['Comuna incorporada.'], perdido: ['El Plan quedó tuerto.'], sintrabajo: ['Ocupación: ninguna requerida.'], derrota: ['Voté que no dos veces.'], perdida: ['Me preguntan si el sistema puede equivocarse. Sí. Lo que no hace es avisar.'] },
    // la red que sube hasta zumbar; el corte, con la térmica que salta; y vuelve
    sonidos: {
      planta: { db: -13, dur: 0.7, eco: 0.2, toca: [['golpe', 0, { f: 74, dur: 0.14, nivel: 0.5 }], ['golpe', 0.09, { f: 66, dur: 0.16, nivel: 0.5 }], ['chapa', 0.02, { partes: [{ f: 310, q: 22, g: 0.3, decay: 0.2 }, { f: 940, q: 26, g: 0.12, decay: 0.12 }] }]] },
      carga: { db: -9, dur: 2.6, eco: 0.35, toca: [['golpe', 0, { f: 60, dur: 0.25, nivel: 0.5 }], ['nota', 0, { tipo: 'sawtooth', f: 55, f1: 220, nivel: 0.26, ataque: 0.15, dur: 2.2, corte: 900 }], ['nota', 0, { tipo: 'sawtooth', f: 56, f1: 226, nivel: 0.2, ataque: 0.15, dur: 2.2, corte: 900 }], ['soplo', 0.4, { f0: 900, f1: 4200, q: 0.8, nivel: 0.34, ataque: 0.8, dur: 1.8 }], ['nota', 0.5, { tipo: 'square', f: 440, nivel: 0.1, ataque: 0.01, dur: 0.22, corte: 2200 }], ['nota', 0.95, { tipo: 'square', f: 554, nivel: 0.1, ataque: 0.01, dur: 0.22, corte: 2200 }], ['nota', 1.4, { tipo: 'square', f: 659, nivel: 0.12, ataque: 0.01, dur: 0.5, corte: 2200 }]] },
      corte: { db: -8, dur: 2.8, eco: 0.45, toca: [['golpe', 0, { f: 48, dur: 0.5, nivel: 0.6 }], ['chapa', 0, { partes: [{ f: 420, q: 25, g: 0.3, decay: 0.25 }, { f: 1130, q: 30, g: 0.14, decay: 0.15 }] }], ['soplo', 0, { f0: 6000, f1: 900, q: 0.6, nivel: 0.36, ataque: 0.002, dur: 0.18 }], ['nota', 0.06, { tipo: 'sawtooth', f: 220, f1: 27, nivel: 0.28, ataque: 0.01, dur: 1.9, corte: 800 }], ['nota', 0.06, { tipo: 'sine', f: 110, f1: 24, nivel: 0.32, ataque: 0.01, dur: 2 }], ['soplo', 0.2, { color: 'brown', f0: 1300, f1: 140, q: 0.7, nivel: 0.4, ataque: 0.05, dur: 1.6 }], ['golpe', 0.45, { f: 80, dur: 0.12, nivel: 0.3 }], ['golpe', 0.78, { f: 66, dur: 0.14, nivel: 0.26 }]] },
      vuelve: { db: -16, dur: 1.8, eco: 0.3, toca: [['golpe', 0, { f: 90, dur: 0.08, nivel: 0.35 }], ['golpe', 0.22, { f: 100, dur: 0.08, nivel: 0.35 }], ['nota', 0.1, { tipo: 'sine', f: 50, f1: 200, nivel: 0.3, ataque: 0.2, dur: 1.4 }], ['nota', 0.5, { tipo: 'square', f: 440, nivel: 0.1, ataque: 0.005, dur: 0.12, corte: 2400 }], ['nota', 0.7, { tipo: 'square', f: 659, nivel: 0.1, ataque: 0.005, dur: 0.12, corte: 2400 }], ['nota', 0.9, { tipo: 'square', f: 880, nivel: 0.12, ataque: 0.005, dur: 0.45, corte: 2400 }]] },
    },
    ojo: (P, b) => (enCarga(P, b) ? `Está al rojo ${queda(P, P.propio[b].carga)} s más: pega ${mas}\u00a0% más` : enApagon(P, b) ? `Sin luz ${queda(P, P.propio[b].apagon)} s: los dormidos no tiran` : ''),
    final: (P, b) => [['Sobrecargas', P.propio[b].veces ?? 0]],
    no: {
      aprieta: ['Dejá la W apretada un segundo', 'Apretada 1 s'], carga: ['La red ya está al rojo: {n} s', 'Al rojo'], apagon: ['No hay luz: vuelve en {n} s', 'Sin luz'], espera: ['La red se está enfriando: {n} s', 'Enfriando'],
      sintropa: ['Todavía no tenés tropa', 'Sin tropa'], yaplanta: ['Ya está plantada', 'Ya está'], yacamina: ['Ya está suelta', 'Ya está'],
      lleno: [`Acá no entra otra: son ${DEFENSAS.casa} en casa, ${DEFENSAS.pueblo} por pueblo y ${HOJA.afuera} en el campo, contando los Nidos y Cañones`, 'No entra'], duermen: ['Los dormidos lo hacen cuando vuelva la luz', 'Duermen'],
    },
  },
};
