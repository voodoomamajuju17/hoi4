import { JUNTA, TIPOS } from '../nucleo/datos.js';
import { enTregua, conTiros, TREGUA } from '../nucleo/propio/reglas.js';
import { HOJA, GENTE, auto, arsenal, contratada, tanda, sueldos, alcanza, alLado, seCierra, precio, traba } from '../nucleo/propio/FCU.js';
import { esIsla } from '../nucleo/agua/orilla.js';

const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), NOMBRE = { fus: 'Fusileros', at: 'Antitanques', exp: 'Explorador', tan: 'Tanque', art: 'Artillería', nav: 'Nave', bes: 'Bestia' };
/** «5 Fusileros», «Tanque» */
export const deTanda = ({ k, n }) => (n > 1 ? `${n} ${NOMBRE[k]}` : NOMBRE[k]);
/* La marca de cada empresa, y la moneda: las barras del escudo adentro de un disco */
export const MARCA = {
  meridian: '<path d="M2.5 16.5 6 13l9-5.5 1.5 2.5-6 4v4.5H7v-3.5l-3 2zM16 7l5-3"/>', halvorsen: '<path d="M12 21.5V8M12 8.5C9 8 7.5 5.5 8 3c2.7.4 4 2.7 4 5.5zm0 0c3-.5 4.5-3 4-5.5-2.7.4-4 2.7-4 5.5zM12 15c-3.5 0-5.5-2-5.5-5 3 0 5.5 2 5.5 5zm0 0c3.5 0 5.5-2 5.5-5-3 0-5.5 2-5.5 5z"/>',
  castellane: '<path d="M12 3c4 5 6 8 6 11.5a6 6 0 01-12 0C6 11 8 8 12 3zM4 4l16 17"/>',
};
const MONEDA = '<circle cx="12" cy="12" r="9" fill="#23407a" stroke="#a9bbff"/><path d="M8 16.5v-3M12 16.5v-9M16 16.5v-6" stroke="#eef2ff" stroke-width="2.4"/>', AUTO = '<path d="M2.5 16v-4l3-1 3-4h7l3 4 3 1v4h-2.5M8.5 16h7M5 16a1.8 1.8 0 103.6 0A1.8 1.8 0 105 16zM15.4 16a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0zM8 11h9"/>';
/* El Libro Mayor: las mismas barras, en la tapa */
const LIBRO = '<path d="M6 4.6A1.6 1.6 0 017.6 3H19v18H7.6A1.6 1.6 0 016 19.4zM6 19.2a1.6 1.6 0 011.6-1.6H19M10 14v-2.5M12.7 14V9.3M15.4 14V7"/>';
const AVISA = 10;                                        // a cuántos segundos de irse solos lo dice su tarjeta
const PAPEL = ['Escrow', 'Short Seller', 'Golden Parachute', 'Due Diligence', 'Non-Compete'];
/** Los contratados, y el medio de todos. */
const nomina = (P, b) => { const ids = [...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => contratada(P, i)); return { ids, x: ids.reduce((s, i) => s + P.x[i], 0) / (ids.length || 1), z: ids.reduce((s, i) => s + P.z[i], 0) / (ids.length || 1) }; };
/** En qué anda el auto, para su tarjeta. Tocarla lo elige y lleva hasta ahí; sin auto, al Centro, que es donde se pide otro. */
const agente = (P, b) => {
  const i = auto(P, b), X = P.propio[b]; if (i < 0) { const e = P.edis[b].find((e) => P.ley[b].sale(P, e, 'age')?.length && P.obra[e] >= 1); return { n: 'Agente', dice: 'No hay auto', tono: 'mal', ids: e === undefined ? [] : [e], x: P.x[e ?? 0], z: P.z[e ?? 0] }; }
  const d = { n: 'Agente', ids: [i], x: P.x[i], z: P.z[i] }; if (X.compra.p >= 0) return { ...d, dice: 'Firmando', reloj: X.compra.hasta, tono: 'bien' }; if (X.auto.p >= 0) return X.auto.venta ? { ...d, dice: 'Se vende', tono: 'bien' } : { ...d, dice: 'Cierra: +30', reloj: X.auto.solo + HOJA.solo, tono: 'bien' };
  const p = alLado(P, b); return { ...d, dice: p >= 0 && enTregua(P) ? `Desde ${mm(TREGUA)}` : p >= 0 && !seCierra(P, b, p) ? 'Se vende' : P.ord[i] ? 'En camino' : 'Libre' };
};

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

  // con las reglas de cada una: un auto y cuatro empresas. Por la radio habla la empresa que firma; el Libro Mayor lo lleva Obsidian Ledger
  tarjeta: [
    'No tiene ejército: tiene cuatro empresas y un solo auto. Donde frena, firma.',
    'La W tira soldados cerca del auto o del Centro, y la J los echa. Los pueblos no se toman, se compran: frená el auto al lado de uno vacío y tocá el precio. Al ajeno le corta lo que da, y a los 20 s se vende.',
    'Cazá al del auto, que hay uno solo. Mirale la caja, que está a la vista, y dejá un soldado en cada pueblo.',
  ],
  voz: { todas: 'Obsidian Ledger', gesto: 'Meridian', valvula: 'Castellane', compra: 'Halvorsen-Ito', sale: 'Contratista' },
  lema: 'Todo tiene precio. Hasta el silencio.',
  avisos: {
    cierra: { mio: 'Válvula cerrada: te entran 30 por minuto', suyo: 'La Unión te cerró un pueblo: no te da nada. Rompele el auto', tono: ['bien', 'mal'], frase: 'valvula' },
    abre: { mio: 'Se abrió la válvula', suyo: 'El pueblo que te había cerrado la Unión vuelve a dar', tono: ['ambar', 'bien'] },
    venta: { mio: 'Ese pueblo ya se vende, a {por}: tocá el precio', suyo: 'Tu pueblo se vende por {por}: rompé el auto o dejá un soldado', tono: ['bien', 'mal'] },
    firmo: { suyo: 'La Unión compra un pueblo: llevá ya a alguien armado y se le cae', tono: 'mal' },
    firmolejos: { suyo: 'La Unión está comprando un pueblo', tono: 'ambar' },
    compro: { mio: 'Pueblo comprado, a {por}', tono: 'bien', frase: 'compra' },
    nocompro: { mio: 'Se cayó la firma: volvieron {por}', suyo: 'A la Unión se le cayó la compra', tono: ['ambar', 'bien'] },
    nocae: { mio: 'No tenían dónde caer: volvieron {por}', tono: 'ambar' },
    justo: { mio: 'No alcanza para pagarles: echá a algunos o se van todos', tono: 'mal' },
    quiebra: { mio: 'No hay con qué pagarles: se van', suyo: 'La Unión no puede pagar: se le van todos' },
    sefueron: { mio: 'Se fueron {n}: no había con qué pagarles', suyo: 'A la Unión se le fueron {n}: no les pudo pagar', tono: ['mal', 'bien'] },
    sevan: { mio: 'Terminó el contrato de {n}. De Guardia (G), se quedan', tono: 'bien', frase: 'propio' },
    sinauto: { mio: 'Perdiste el auto: pedí otro en el Centro', suyo: 'Le rompiste el auto a la Unión', tono: ['mal', 'bien'], frase: 'perdida' },
  },
  propio: {
    modelos: ['age'],
    caja: { n: 'dividendos', falta: 'Faltan dividendos', corto: 'No alcanza', dibujo: MONEDA, sale: (P, b) => sueldos(P, b) - (P.propio[b].auto.p >= 0 ? HOJA.valvula * 60 : 0), dice: (P, b) => { const s = sueldos(P, b), a = alcanza(P, b); return s ? `Los sueldos se llevan <b>${num(s)}</b> por minuto${a === Infinity ? ', y con lo que entra alcanza' : `: alcanza para ${mm(a)}`}.` : 'Ahora no le pagás a nadie.'; } },
    verbo: {
      v: 'firma', n: 'Contratar', forma: 'punto', quien: null, dibujo: '<path d="M3 11a9 8 0 0118 0zM3 11l9 10 9-10M8.5 11 12 21l3.5-10"/>', radio: 4, fijos: ['arsenal'], ayuda: 'Caen a los seis segundos, cerca del auto o de un Centro',
      opciones: (P, b) => GENTE.map((k) => { const D = tanda(P, b, k); return { k, n: deTanda(D), $: { h: D.firma }, antes: 'Firma', dice: `Sueldo: ${num(D.sueldo)}/min`, globo: `<b>${deTanda(D)}</b>. Se pagan ${num(D.firma)} al firmar y ${num(D.sueldo)} por minuto mientras estén. Una tanda cada ${HOJA.tanda} segundos, de lo que sea` }; }),
      lee: (P, b, ids, k) => { const D = tanda(P, b, k), X = P.propio[b]; return { dice: deTanda(D), pie: `firma ${num(D.firma)}`, reloj: X.tanda, de: HOJA.tanda, globo: `${deTanda(D)}: se pagan ${num(D.firma)} al firmar y ${num(D.sueldo)} por minuto. Caen a los ${HOJA.sombra} segundos, a menos de ${HOJA.cerca} m del auto o de un Centro` }; },
      dice: (P, b, o, no) => { const D = tanda(P, b, o.k); return no || !D ? '' : `${deTanda(D)}: ${num(D.firma)} ahora y ${num(D.sueldo)} por minuto`; },
    },
    otros: [
      { v: 'echa', n: 'Despedir', forma: 'ya', quien: (P, i) => contratada(P, i), elegi: 'Elegí a quién', frase: 'echa', dibujo: '<path d="M12 4H4v16h8M10 12h11M17 7.5l4.5 4.5-4.5 4.5"/>', ayuda: 'Se van los elegidos, y se corta su sueldo', lee: (P, b) => { const s = sueldos(P, b); return { dice: s ? `${num(s)} por min` : 'Nadie' }; }, segura: (P, b, ids) => { const L = ids.filter((i) => contratada(P, i) && !conTiros(P, i)), D = L.map((i) => tanda(P, b, TIPOS[P.tipo[i]])); return D.reduce((s, d) => s + 1 / d.n, 0) > 1.01 ? `Otra vez y se van ${L.length}. Volver a llamarlos sale ${num(D.reduce((s, d) => s + d.firma / d.n, 0))}` : ''; } },
      { v: 'tilde', n: 'Al terminar', forma: 'ya', quien: null, frase: '', dibujo: '<path d="M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 7.5V12l3.5 2.5"/>', arma: (P, b) => ({ k: P.propio[b].tilde ? 0 : 1 }), ayuda: `Qué hacen cuando no queda pelea`, lee: (P, b) => { const si = P.propio[b].tilde; return { dice: si ? 'Se van' : 'Se quedan', tono: si ? 'bien' : '', globo: si ? `Se despiden solos a los ${HOJA.queda} segundos de estar quietos sin nada del otro a ${HOJA.ve} m, contados desde la última tanda. Los que están de Guardia (G) se quedan, cobrando. Tocalo y se quedan todos` : 'Se quedan hasta que los eches, y se les sigue pagando. Tocalo y se van solos cuando no hay pelea' }; } },
    ],
    cuenta: { n: 'Libro Mayor', dibujo: LIBRO, dice: 'La caja, y para cuánto alcanza con lo que ya se paga', ajena: true, lee: (P, b) => { const a = alcanza(P, b), q = P.propio[b].quiebra; return { v: Math.floor(P.eco[b].r.h), reloj: q || undefined, dice: a < 3600 ? `alcanza ${mm(a)}` : '', tono: q || a < HOJA.avisa ? 'mal' : '' }; } },
    filas: (P, b) => { const N = nomina(P, b), V = N.ids.length && P.propio[b].tilde ? N.ids.filter((i) => P.vence[i] - P.t <= AVISA) : [], reloj = V.length ? Math.min(...V.map((i) => P.vence[i])) : 0; return [agente(P, b), ...(N.ids.length ? [{ n: 'Nómina', dice: reloj ? `Se ${V.length > 1 ? 'van' : 'va'} ${V.length}` : `${N.ids.length} a ${num(sueldos(P, b))}/min`, ...N, ...(reloj ? { reloj, tono: 'mal' } : {}) }] : [])]; },
    cosas: {
      age: { n: 'Agente', pl: 'Agentes', calla: 1, dibujo: AUTO, dice: 'El auto: uno solo', mas: 'No tira. Con él cerca contratás soldados; frenado al lado de un pueblo vacío, tocás el precio y es tuyo; al lado de uno ajeno, le corta lo que da.', tecla: 'U', apodo: (P, i) => PAPEL[P.gen[i] % PAPEL.length] },
      obr: { dice: 'Junta y repara', mas: 'Los edificios no los levantan ellos: caen hechos. También repara. No pelea.' }, arsenal: { dice: 'Abre lo pesado', mas: 'Con uno en pie Meridian te vende el Tanque, la Artillería, la Nave y la Bestia. También hace el Armamento y la producción en serie.' },
      huerta: { mas: `Entran ${JUNTA.huerta} obreros, y lo que juntan va a la caja, como todo. Cuando se acaba se siembra sola otra vez, por ${JUNTA.resiembra} dividendos. Va cerca del Centro o de un Depósito.` },
      etapa: { mas: ' Con cada una, Meridian vende más.' },
    },
    // un ascensor caro: notas limpias y cortas. La firma es un sello y dos notas; el avión llega, frena y se va; la válvula, el fierro que gira y el caño que se queda sin aire; sin plata, las mismas notas para abajo y la persiana
    sonidos: {
      firma: { db: -16, dur: 1, eco: 0.25, toca: [['soplo', 0, { f0: 3200, f1: 1800, q: 0.8, nivel: 0.14, ataque: 0.01, dur: 0.09 }], ['golpe', 0.09, { f: 150, dur: 0.07, nivel: 0.45 }], ['nota', 0.14, { tipo: 'sine', f: 660, nivel: 0.24, ataque: 0.01, dur: 0.3 }], ['nota', 0.26, { tipo: 'sine', f: 990, nivel: 0.24, ataque: 0.01, dur: 0.6 }]] },
      avion: { db: -11, dur: 3.8, eco: 0.3, toca: [['soplo', 0, { color: 'brown', f0: 180, f1: 620, q: 0.7, nivel: 0.55, ataque: 2.1, dur: 3 }], ['soplo', 2.4, { color: 'brown', f0: 640, f1: 150, q: 0.7, nivel: 0.5, ataque: 0.25, dur: 1.3 }], ['nota', 0.3, { tipo: 'sawtooth', f: 74, f1: 98, nivel: 0.12, ataque: 1.6, dur: 2.8, corte: 420 }], ['nota', 0.3, { tipo: 'sawtooth', f: 75.5, f1: 100, nivel: 0.1, ataque: 1.6, dur: 2.8, corte: 420 }]] },
      caen: { db: -13, dur: 0.9, eco: 0.25, toca: [['golpe', 0, { f: 84, dur: 0.16, nivel: 0.6 }], ['soplo', 0, { color: 'brown', f0: 900, f1: 240, q: 0.6, nivel: 0.5, ataque: 0.01, dur: 0.4 }], ['golpe', 0.13, { f: 70, dur: 0.14, nivel: 0.4 }], ['soplo', 0.2, { f0: 1500, f1: 500, q: 0.9, nivel: 0.12, ataque: 0.08, dur: 0.5 }]] },
      cierra: { db: -12, dur: 1.5, eco: 0.35, toca: [['chapa', 0, { partes: [{ f: 540, q: 40, g: 0.18, decay: 0.2 }, { f: 1310, q: 44, g: 0.1, decay: 0.16 }] }], ['chapa', 0.2, { partes: [{ f: 480, q: 40, g: 0.2, decay: 0.2 }, { f: 1180, q: 44, g: 0.1, decay: 0.16 }] }], ['soplo', 0.05, { f0: 2600, f1: 260, q: 1.1, nivel: 0.3, ataque: 0.03, dur: 0.62 }], ['golpe', 0.62, { f: 78, dur: 0.2, nivel: 0.6 }], ['chapa', 0.62, { partes: [{ f: 196, q: 26, g: 0.4, decay: 0.6 }, { f: 420, q: 30, g: 0.2, decay: 0.4 }] }]] },
      abre: { db: -17, dur: 1, eco: 0.25, toca: [['chapa', 0, { partes: [{ f: 420, q: 36, g: 0.2, decay: 0.22 }, { f: 1040, q: 40, g: 0.1, decay: 0.16 }] }], ['soplo', 0.08, { f0: 300, f1: 2000, q: 1, nivel: 0.24, ataque: 0.2, dur: 0.6 }]] },
      venta: { db: -16, dur: 0.9, eco: 0.3, toca: [['nota', 0, { tipo: 'sine', f: 1320, nivel: 0.22, ataque: 0.005, dur: 0.22 }], ['nota', 0.11, { tipo: 'sine', f: 1980, nivel: 0.18, ataque: 0.005, dur: 0.6 }]] },
      compra: { db: -13, dur: 1.5, eco: 0.35, toca: [['golpe', 0, { f: 130, dur: 0.09, nivel: 0.5 }], ['nota', 0.06, { tipo: 'sine', f: 660, nivel: 0.22, ataque: 0.01, dur: 0.4 }], ['nota', 0.18, { tipo: 'sine', f: 825, nivel: 0.22, ataque: 0.01, dur: 0.5 }], ['nota', 0.3, { tipo: 'sine', f: 990, nivel: 0.22, ataque: 0.01, dur: 0.6 }], ['nota', 0.42, { tipo: 'sine', f: 1320, nivel: 0.2, ataque: 0.01, dur: 0.9 }]] },
      quiebra: { db: -10, dur: 2.2, eco: 0.4, toca: [['nota', 0, { tipo: 'triangle', f: 660, f1: 622, nivel: 0.26, ataque: 0.01, dur: 0.4 }], ['nota', 0.24, { tipo: 'triangle', f: 494, f1: 466, nivel: 0.26, ataque: 0.01, dur: 0.4 }], ['nota', 0.48, { tipo: 'triangle', f: 330, f1: 262, nivel: 0.3, ataque: 0.01, dur: 1.1 }], ['soplo', 0.55, { f0: 1700, f1: 420, q: 2, nivel: 0.28, ataque: 0.02, dur: 0.7 }], ['golpe', 1.2, { f: 58, dur: 0.4, nivel: 0.7 }], ['chapa', 1.2, { partes: [{ f: 147, q: 26, g: 0.36, decay: 0.7 }, { f: 390, q: 30, g: 0.16, decay: 0.4 }], roce: 0.012 }]] },
      echa: { db: -17, dur: 0.7, eco: 0.2, toca: [['soplo', 0, { f0: 2600, f1: 1400, q: 0.8, nivel: 0.14, ataque: 0.01, dur: 0.1 }], ['golpe', 0.08, { f: 140, dur: 0.08, nivel: 0.5 }], ['nota', 0.12, { tipo: 'sine', f: 660, f1: 495, nivel: 0.2, ataque: 0.01, dur: 0.4 }]] },
    },
    obra: 'está cayendo: en unos segundos queda en pie',
    pueblo: (P, b, p, tropa) => { const X = P.propio[b]; if (esIsla(P, P.celdas[p], b)) return 'Del otro lado del agua: sin un Astillero el auto no cruza, y sin él al lado no se compra'; return X.compra.p === p ? 'Se está firmando: que el auto no se mueva' : X.auto.p === p && P.bando[p] !== 2 ? (X.auto.venta ? `Ya se vende, a ${num(precio(P, b, p))}: tocá el precio, arriba del auto` : `Se vende en ${Math.max(1, Math.ceil(X.auto.solo + HOJA.solo - P.t))} s, si no vuelve nadie armado`) : P.bando[p] === 2 ? `${tropa ? 'Tus soldados no lo toman: f' : 'F'}rená el auto al lado y tocá el precio: ${num(precio(P, b, p))}` : `Frená el auto al lado: deja de darle, y a los ${HOJA.solo} s sin nadie armado se vende, a ${num(precio(P, b, p))}`; }, tuyo: 'Ahí también podés pedir edificios. La tropa no se cura: se cambia.', toma: 'tu auto',
    ojo: (P, b, ids, x, z) => { const i = auto(P, b), A = P.propio[b].auto; return i >= 0 && A.p >= 0 && Math.hypot(P.x[A.p] - x, P.z[A.p] - z) < 45 ? 'Rompé el auto y vuelve a dar' : ''; },
    consejo: { obreros: 'Tuvo más obreros desde temprano. Que el Centro no pare nunca de sacar: acá todo sale de la misma caja.', tropa: 'Te quedó mucho sin gastar. Con el auto cerca de la pelea, eso es una tanda cada quince segundos.' },
    final: (P, b) => { const g = P.propio[b].gasto; return [['En contratos', Math.round(g.firmas + g.sueldos)], ['Por las válvulas', Math.round(g.valvula)], ['Pueblos comprados', g.compras]]; },
    // cuatro de las de siempre cambian de lugar: con estas reglas las dice cuando arranca, contrata, compra o se queda sin plata, y ahí donde estaban dice otra cosa
    frases: { arranca: ['El dividendo primero.'], gesto: ['Resultados garantizados, o le devolvemos su dinero.'], gesto2: ['Halvorsen-Ito pregunta por qué otra vez Meridian.'], compra: ['Adquirir. Fusionar. Repetir.', 'Pueblo adquirido.'], mal: ['No llego. No me pagan para eso.'], elige: ['Con vos, jefe.', 'Contrato renovado.', 'Corre el reloj.', 'Oferta recibida.'], nohaypaso: ['Hasta ahí no llega el contrato.'], sale: ['Te sigo. Va a la factura.'], producir: ['Orden de compra firmada.', 'Lo entregamos llave en mano.'], perdido: ['Hablemos de números.'], levantado: ['Entregado en término.', 'Obra entregada y cobrada.'], plata: ['Fondos insuficientes.'], campana: ['Todos adentro. No se paga aparte.'] },
    no: {
      tregua: ['Hasta las 2:30 no se firma ni se tira', 'Tregua'], espera: ['La próxima tanda, en {n} s', 'En {n} s'], lejosauto: `Muy lejos: a menos de ${HOJA.cerca} m del auto o de un Centro tuyo`, arsenal: ['Hace falta un Arsenal en pie', 'Falta Arsenal'], sinauto: ['No hay auto: pedí un Agente en el Centro', 'Falta el auto'], frena: ['El auto tiene que estar quieto al lado', 'Falta el auto'],
      guardia: ['Hay alguien armado del otro al lado: así no lo venden', 'Lo cuidan'], cerrando: ['Se vende en {n} s, si no vuelve nadie armado', 'En {n} s'], firmando: ['Ya se está firmando uno: {n} s', 'Firmando'], cae: 'Está cayendo solo: no hace falta nadie', tiros: ['Le están tirando: faltan {n} s', 'Le tiran'], quienes: 'De los elegidos no hay ningún contratado',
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
    echa: ['Cuenta cerrada.'], propio: ['Contrato cumplido.'], valvula: ['El que bebe, paga.'],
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
