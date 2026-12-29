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

/** A quiénes: a las dos que pelean en la prueba, así se ve también lo del otro. */
export const CLAVES = ['EFE', 'ASC'];
for (const clave of CLAVES) {
LEYES[clave] = congela({ ...ley, clave });
Object.assign(FACCIONES[clave], {
  tarjeta: ['Cavás zanjas con la W: los obreros abren el paso.', 'Montes en vez de Huertas, y se plantan solos.', 'Apurar cuesta chatarra: no lo hagas de entrada.'],
  voz: { gesto: 'La cuadrilla', todas: 'El puesto' },
  avisos: { ronda: { mio: 'Cobraste la ronda: van {n} legiones', suyo: 'Pasó la ronda de ellos', tono: 'bien' }, flojera: { mio: 'Tu gente anda floja', suyo: 'Andan flojos: es ahora' }, uno: { mio: 'Se cortó el agua', suyo: 'Se les cortó el agua' }, dos: { mio: 'El Templo quedó a oscuras y nadie sabe bien por qué', suyo: 'Se les apagó el Templo' } },
  propio: {
    verbo: { v: 'cava', n: 'Cavar', forma: 'linea', quien: 'obreros', ancho: 4, ayuda: 'Tres obreros abren una zanja de punta a punta', dibujo: '<path d="M4 20l9-9M11 5l8 8M13 3l8 8-3 3-8-8z"/>', dice: (P, b, o, no) => (no ? '' : `${Math.round(Math.hypot(o.x2 - o.x, o.z2 - o.z))} m`) },
    otros: [
      { v: 'planta', n: 'Monte', forma: 'punto', quien: 'obreros', tipo: 'monte', ayuda: 'Planta un monte: tarda en crecer', dibujo: '<path d="M12 21v-6M5 15l7-11 7 11z"/>', dice: (P, b, o, no) => (no ? '' : '20 de comida') },
      { v: 'apura', n: 'Apurar', forma: 'ya', quien: null, mantiene: 1.5, largo: 'apura lo mismo, pero con la otra clave', arma: (P, b, o) => ({ k: o.largo ? 1 : 'ya' }), ayuda: 'Todos juntan más rápido veinte segundos', dibujo: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>' },
      { v: 'pausa', n: 'Pausar', forma: 'ya', quien: 'tropa', ayuda: 'Apaga y prende a cinco de los elegidos', dibujo: 'parar' },
    ],
    clic: [{ v: 'sube', cuando: (P, b, ids, blanco) => blanco >= 0 && P.bando[blanco] === b && P.tipo[blanco] === T.templo && ids.some((i) => P.tipo[i] === T.obr), dice: (P, b, o, no) => (no ? '' : 'Que se suban') }],
    cuenta: { n: 'Zanjas', dice: 'Los tramos que abriste. Al lado, lo que le queda al apuro', dibujo: '<path d="M3 7h5l3 10h2l3-10h5"/>', lee: (P, b) => ({ v: P.propio[b].zanjas.length, de: 60, reloj: P.propio[b].turbo > P.t ? P.propio[b].turbo : undefined, tono: P.mal[b].length ? 'mal' : '' }), ajena: true },
    cosas: { leg: { n: 'Legión', pl: 'Legiones', dibujo: '<path d="M4 20V8l8-5 8 5v12M8 20v-7h8v7"/>', dice: 'Seis de una vez', mas: 'Cuatro Fusileros y dos Antitanques, juntos.', tecla: 'V' }, templo: { mas: 'Suma cuatro lugares.' } },
    no: { noseva: 'Todavía no se va', lleno: 'No entra ninguno más', circulo: 'Ahí no se cava: queda muy cerca de su base' },
  },
});
Object.assign(FACCIONES[clave].frases, { arranca: ['Cuadrillas listas. A cavar.'], gesto: ['Ahí vamos con las palas.', 'De punta a punta, jefe.'], propio: ['Va eso también.'], mal: ['Se nos viene floja la gente.'] });
}

/** Usa las cuatro piezas: las zanjas como camino, el monte que crece como círculo que se llena, un reloj arriba del que tiene hora, y un precio que se toca. */
class Cuadrilla extends Vista {
  constructor(d) { super(d); this.veces = { evento: 0, fantasma: 0, suelta: 0 }; (globalThis.vistasDePrueba ??= []).push(this); }
  evento() { this.veces.evento++; }
  fantasma(o) { this.veces.fantasma++; if (o) this.ult = o; }
  suelta() { this.veces.suelta++; }
  actualiza() {
    const P = this.P, b = this.b, p = this.piezas, Z = P.propio[b].zanjas, color = b === this.yo ? 'mio' : 'suyo'; for (let q = 1; q < Z.length; q++) if (Math.hypot(Z[q][0] - Z[q - 1][0], Z[q][1] - Z[q - 1][1]) < 20) p.camino([Z[q - 1], Z[q]], { ancho: 4, color: 'ambar' }); for (const [x, z] of Z) p.marca(x, z, 2, { color });
    for (const e of P.edis[b]) if (P.tipo[e] === T.monte && P.vence[e] > P.t) { p.circulo(P.x[e], P.z[e], 9, { color, parte: 1 - (P.vence[e] - P.t) / 20 }); p.reloj(e, P.vence[e], { parte: 1 - (P.vence[e] - P.t) / 20 }); }
    if (b !== this.yo) return; const B = P.mapa.bases[b], o = { v: 'apura', k: 'ya' }; p.precio('apuro', { x: B.x + 24, z: B.z + 24, texto: 'Apurar', $: { h: 50 }, o, no: P.puede(b, { q: 'propio', ...o }) });
  }
}
for (const clave of CLAVES) VISTAS[clave] = Cuadrilla;
/** Otras dos que puede haber: `#dos`, la que tiene el principal y dos más, y `#sin`, la que no declara ninguno. */
const cual = globalThis.location?.hash; if (cual === '#dos') FACCIONES.EFE.propio.otros.length = 2; if (cual === '#sin') { FACCIONES.EFE.propio.verbo = null; FACCIONES.EFE.propio.otros.length = 0; }
