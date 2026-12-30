/**
 * Les pone a EFE y a ASC, sólo en la página de prueba, una ley, unos textos y una vista de mentira: con esto se mira la pantalla del verbo propio antes de que haya una facción de verdad. No está en `src/` ni entra en el juego armado.
 * También es el ejemplo de cómo se declara cada cosa: la ley es la de mentira.mjs, y lo de acá es lo que iría en src/facciones/XXX.js y en src/vista/propio/XXX.js.
 */
import { ley } from './mentira.mjs';
import { LEYES } from '../../src/nucleo/propio/index.js';
import { congela } from '../../src/nucleo/propio/comun.js';
import { FACCIONES } from '../../src/facciones/index.js';
import { VISTAS } from '../../src/vista/propio/index.js';
import { Vista } from '../../src/vista/propio/piezas.js';
import { T } from '../../src/nucleo/datos.js';

const OBREROS = (P, b) => Array.from(P.lista[b].subarray(0, P.cuantas[b])).filter((i) => P.tipo[i] === T.obr);
/** A quiénes: a las dos que pelean en la prueba, así se ve también lo del otro. */
export const CLAVES = ['EFE', 'ASC'];
for (const clave of CLAVES) {
LEYES[clave] = congela({ ...ley, clave });
Object.assign(FACCIONES[clave], {
  // tan largas como puede ser cada una: en 1280×720 tiene que entrar igual
  tarjeta: ['Cavás zanjas con la W, y los obreros abren el paso de punta a punta.', 'Montes en vez de Huertas, y se plantan solos: elegís el lugar y un obrero, y en un minuto el monte da de comer a cinco. Con la L todos juntan más rápido veinte segundos, y con la J plantás otro.', 'Apurar cuesta chatarra, así que no lo hagas de entrada. Y el Templo que queda solo se cae enseguida: conviene cuidarlo, o ir a buscar primero el de ellos.'],
  voz: { gesto: 'La cuadrilla', todas: 'El puesto' },
  avisos: { ronda: { mio: 'Cobraste la ronda: van {n} legiones', suyo: 'Pasó la ronda de ellos', tono: 'bien' }, flojera: { mio: 'Tu gente anda floja', suyo: 'Andan flojos: es ahora' }, aguila: { mio: 'Se perdió el águila', suyo: 'Les sacaste el águila', tono: 'mal', frase: 'mal' }, uno: { mio: 'Se cortó el agua', suyo: 'Se les cortó el agua' }, dos: { mio: 'El Templo quedó a oscuras y nadie sabe bien por qué', suyo: 'Se les apagó el Templo' } },
  propio: {
    verbo: { v: 'cava', n: 'Cavar', forma: 'linea', quien: 'obreros', ancho: 4, ayuda: 'Tres obreros abren una zanja de punta a punta', dibujo: '<path d="M4 20l9-9M11 5l8 8M13 3l8 8-3 3-8-8z"/>', dice: (P, b, o, no) => (no ? '' : `${Math.round(Math.hypot(o.x2 - o.x, o.z2 - o.z))} m`) },
    otros: [
      { v: 'planta', n: 'Monte', forma: 'punto', quien: 'obreros', tipo: 'monte', ayuda: 'Planta un monte: tarda en crecer', dibujo: '<path d="M12 21v-6M5 15l7-11 7 11z"/>', dice: (P, b, o, no) => (no ? '' : '20 de comida') },
      { v: 'apura', n: 'Apurar', forma: 'ya', quien: null, mantiene: 1.5, largo: 'apura lo mismo, pero con la otra clave', arma: (P, b, o) => ({ k: o.largo ? 1 : 'ya' }), ayuda: 'Todos juntan más rápido veinte segundos', dibujo: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>' },
      { v: 'jura', n: 'Jurar', forma: 'ya', quien: (P, i) => P.tipo[i] === T.fus, elegi: 'Elegí fusil', ayuda: 'Una Famosa sube de grado', dibujo: 'parar' },
    ],
    clic: [{ v: 'sube', cuando: (P, b, ids, blanco) => blanco >= 0 && P.bando[blanco] === b && P.tipo[blanco] === T.templo && ids.some((i) => P.tipo[i] === T.obr), dice: (P, b, o, no) => (no ? '' : 'Que se suban') }],
    cuenta: { n: 'Zanjas', dice: 'Los tramos que abriste. Al lado, lo que le queda al apuro', dibujo: '<path d="M3 7h5l3 10h2l3-10h5"/>', lee: (P, b) => ({ v: P.propio[b].zanjas.length, de: 60, reloj: P.propio[b].turbo > P.t ? P.propio[b].turbo : undefined, tono: P.mal[b].length ? 'mal' : '' }), ajena: true },
    cosas: { leg: { n: 'Legión', pl: 'Legiones', dibujo: '<path d="M4 20V8l8-5 8 5v12M8 20v-7h8v7"/>', dice: 'Seis de una vez', mas: 'Cuatro Fusileros y dos Antitanques, juntos.', tecla: 'V' }, templo: { mas: 'Suma cuatro lugares.' }, cuartel: { n: 'Astillero', pl: 'Astilleros' }, bar: { gana: 'todo lo que pase', pierde: 'antitanque' }, car: { mas: 'Lleva carga y no tira.' } },
    filas: (P, b) => ['I', 'V', 'XII'].map((n, k) => ({ n, dice: ['Acampada 5/6', 'En marcha', 'Sin águila'][k], reloj: k ? undefined : 600, tono: ['bien', '', 'mal'][k], ids: OBREROS(P, b).slice(k, k + 1), x: P.mapa.bases[b].x, z: P.mapa.bases[b].z })),
    pueblo: (P, b, p) => (P.bando[p] === 2 ? 'Se toma con dos de los tuyos al lado 12 s' : 'Con dos al lado 30 s, si no lo cuida nadie'),
    ojo: (P, b, ids, x, z) => (P.edis[b].some((e) => P.tipo[e] === T.templo && Math.hypot(P.x[e] - x, P.z[e] - z) < 25) ? `Peaje: ${ids.length * 10}` : ''),
    final: (P, b) => [['Zanjas', P.propio[b].zanjas.length]],
    no: { noseva: 'Todavía no se va: {n} s', fama: ['Eso lo pide una Famosa, y la {cual} no es', 'Sin fama'], lleno: 'No entra ninguno más', circulo: 'Ahí no se cava: queda muy cerca de su base' },
  },
});
Object.assign(FACCIONES[clave].frases, { arranca: ['Cuadrillas listas. A cavar.'], gesto: ['Ahí vamos con las palas.', 'De punta a punta, jefe.'], propio: ['Va eso también.'], mal: ['Se nos viene floja la gente.'] });
}

/** Usa todas las piezas: las zanjas como camino, el monte que crece como círculo que se llena, un reloj arriba del que tiene hora, y un precio que se toca. */
class Cuadrilla extends Vista {
  constructor(d) { super(d); this.veces = { evento: 0, fantasma: 0, suelta: 0, radar: 0 }; (globalThis.vistasDePrueba ??= []).push(this); }
  evento() { this.veces.evento++; }
  fantasma(o) { this.veces.fantasma++; if (o) this.ult = o; }
  suelta() { this.veces.suelta++; }
  radar(r) { this.veces.radar++; const B = this.P.mapa.bases, color = this.b === this.yo ? 'mio' : 'suyo'; r.linea([[B[this.b].x, B[this.b].z], [0, this.b ? 40 : -40]], { color, raya: true }); r.punto(0, this.b ? 40 : -40, { color }); }
  actualiza() {
    const P = this.P, b = this.b, p = this.piezas, Z = P.propio[b].zanjas, color = b === this.yo ? 'mio' : 'suyo'; for (let q = 1; q < Z.length; q++) if (Math.hypot(Z[q][0] - Z[q - 1][0], Z[q][1] - Z[q - 1][1]) < 20) p.camino([Z[q - 1], Z[q]], { ancho: 4, color: 'ambar' }); for (const [x, z] of Z) p.marca(x, z, 2, { color });
    for (const e of P.edis[b]) if (P.tipo[e] === T.monte && P.vence[e] > P.t) { p.circulo(P.x[e], P.z[e], 9, { color, parte: 1 - (P.vence[e] - P.t) / 20 }); p.reloj(e, P.vence[e], { parte: 1 - (P.vence[e] - P.t) / 20 }); }
    { const B = P.mapa.bases[b], s = B.x < 0 ? 1 : -1; p.abanico(B.x + s * 34, B.z - 20, s * 1.57, 0.9, 16, { color }); p.cartel(B.x + s * 34, B.z - 20, 'XII', { color, alto: 5 }); p.numero(B.x + s * 44, B.z - 20, 3, { de: 5, alto: 5 }); }
    if (b !== this.yo) return; const B = P.mapa.bases[b], o = { v: 'apura', k: 'ya' }; p.precio('apuro', { x: B.x + 24, z: B.z + 24, texto: 'Apurar', $: { h: 50 }, o, no: P.puede(b, { q: 'propio', ...o }) });
  }
}
for (const clave of CLAVES) VISTAS[clave] = Cuadrilla;
/** Otras que puede haber: `#dos`, la que tiene el principal y dos más; `#solo`, la del principal y nada al lado; `#sin`, la que no declara ninguno; y `#caja`, la que junta todo en una y elige qué hace la W. */
const cual = globalThis.location?.hash; if (cual === '#dos') FACCIONES.EFE.propio.otros.length = 2; if (cual === '#solo') FACCIONES.EFE.propio.otros.length = 0; if (cual === '#sin') { FACCIONES.EFE.propio.verbo = null; FACCIONES.EFE.propio.otros.length = 0; }
if (cual === '#caja') Object.assign(FACCIONES.EFE.propio, {
  caja: { n: 'fichas', falta: 'Faltan fichas', corto: 'No alcanza', dibujo: '<circle cx="12" cy="12" r="8"/>', dice: () => 'Todo cae en la misma.' }, obra: 'se levanta sola',
  verbo: { v: 'apura', n: 'Apurar', forma: 'punto', quien: null, dibujo: 'parar', ayuda: 'Todos juntan más rápido', opciones: () => [{ k: 'ya', n: 'Un rato', $: { h: 50 }, antes: 'Paga', dice: 'Veinte segundos', globo: 'El de siempre' }, { k: 1, n: 'Dos ratos', $: { h: 5000 }, antes: 'Paga', dice: 'Lo mismo, más caro' }], lee: (P, b, ids, k) => ({ dice: k === 1 ? 'Dos ratos' : 'Un rato', pie: 'paga 50' }) },
});
