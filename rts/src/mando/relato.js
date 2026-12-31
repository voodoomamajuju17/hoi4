/**
 * Una partida guardada, dicha con palabras: contra quién fue, cómo terminó, qué se mandó, y por qué no se pudo leer un texto. Lo usan la pantalla (repetir.js) y tools/repite.mjs. Sin DOM.
 * `d`: los datos que devuelve lee() de nucleo/repeticion.js. El bando 0 es la persona; el 1, la computadora.
 */
import { BANDO, NIVELES, ETAPAS, EDI, POR, RECURSO, FICHA, mmss, plu, un, num } from './fichas.js';
import { DT } from '../nucleo/partida.js';
import { CAMPO, deNadie } from './razones.js';
import { lugarDeCab } from './mapas.js';

const mayus = (s) => s[0].toUpperCase() + s.slice(1), del = (el) => (el.startsWith('el ') ? 'del ' + el.slice(3) : 'de ' + el);
const hay = (fac) => typeof fac === 'string' && Object.hasOwn(BANDO, fac);
export const cual = (d, b) => (hay(d.cab.bandos[b]?.fac) ? BANDO[d.cab.bandos[b].fac] : null) ?? { n: d.cab.bandos[b]?.fac ?? '?', el: d.cab.bandos[b]?.fac ?? 'nadie' };
/** ¿Es de gente, de un nivel y de un campo que este juego tiene? Con las mismas reglas no puede no ser: si no, el texto lo armó alguien. De otra versión, sí. */
export const conoce = (d) => d.cab.bandos.length === 2 && d.cab.bandos.every((b) => hay(b.fac)) && !!NIVELES[d.cab.nivel] && !!lugarDeCab(d.cab);
export const elBando = (d, b) => cual(d, b).el, ElBando = (d, b) => mayus(cual(d, b).el), delBando = (d, b) => del(cual(d, b).el);
export const dura = (d) => mmss(d.n * DT), aHora = (n) => mmss(n * DT);
/** «Imperio contra Comuna, Normal, 23:10» */
export const titulo = (d) => `${cual(d, 0).n} contra ${cual(d, 1).n}${d.cab.modo === 'base' ? '' : ', pelea suelta'}, ${NIVELES[d.cab.nivel] ?? 'nivel ' + d.cab.nivel}, ${dura(d)}`;
/** Lo que se copia: un renglón que se entiende y, abajo, las letras. */
export const paraPasar = (d, texto) => `Partida de Magallanes desde arriba: ${titulo(d)}\n${texto}`;

/** Cómo terminó, en dos palabras y para el que la jugó. */
export const termino = (d) => (!d.fin ? 'Sin terminar' : d.fin.gana === 0 ? 'Ganaste' : d.fin.gana === 1 ? 'Perdiste' : 'Empate');
/** Cómo terminó, para cualquiera: sin decirle «vos» a nadie. */
export function final(d) {
  const f = d.fin, g = f?.gana, C = EDI.centro.n; if (!f) return 'Quedó sin terminar'; if (g !== 0 && g !== 1) return 'Cayeron todos a la vez';
  const El = ElBando(d, g), Otro = ElBando(d, 1 - g); return `${f.por === 'pueblos' ? `${El} aguantó todos los pueblos hasta el final` : f.por === 'rinde' ? `${Otro} se rindió` : f.por === 'centro' ? `${Otro} se quedó sin ningún ${C}` : `${Otro} se quedó sin tropa`}`;
}
/** Cada marca de la línea de tiempo. `mapa`: para el nombre del pueblo. */
export const hito = (d, h, mapa) => (h.q === 'etapa' ? `${ElBando(d, h.b)} pasó a ${ETAPAS[h.v]?.n ?? 'otra etapa'}` : h.q === 'pueblo' ? (h.b > 1 ? deNadie(mapa?.pueblos?.[h.v]?.n ?? 'Un pueblo') : `${ElBando(d, h.b)} tomó ${mapa?.pueblos?.[h.v]?.n ?? 'un pueblo'}`) : h.q === 'centro' ? `Cayó un ${EDI.centro.n} ${delBando(d, h.b)}` : `Pelea grande: ${h.v} caídos`);

/** Por qué no se puede leer lo que se pegó. `e`: el error de lee(). */
export const noSeLee = (e) => ({ nada: 'Ahí no hay ninguna partida. Tiene que estar el texto entero, desde donde dice MAG.', formato: 'Es de un juego más nuevo que éste. Abrí la última versión y pegala ahí.', cortado: e.van ? `Llegó cortada: hay ${num(e.hay)} letras de ${num(e.van)}. Copiala de nuevo, entera.` : 'Llegó cortada: está sólo el principio. Copiala de nuevo, entera.', raro: 'Eso no salió de una partida: habla de cosas que en este juego no hay.' })[e.que] ?? 'Está entera, pero alguna letra cambió en el camino, o quedó algo escrito en el medio. Copiala de nuevo.';
export const VIEJA = 'Esta partida es de una versión anterior del juego', OTRA = 'Esta partida no se puede ver acá';

const VERBO = { mover: 'mover', avanzar: 'avanzar', atacar: 'atacar', parar: 'parar', guardia: 'guardia', dispersar: 'dispersar', juntar: 'juntar', ayudar: 'ayudar a levantar o reparar', mejorar: 'volver antiaéreos', barricada: 'levantar barricadas', ocupar: 'ocupar' }, cosaDe = (k) => (POR[k] ? un(k) : k === 'etapa' ? 'la etapa que sigue' : `la mejora «${k}»`);
/** Una orden: «avanzar 12 a (−40, 12): 8 Fusileros, 4 Tanques». `P`: la partida justo antes de cumplirla. */
export function orden(P, o) {
  const cosa = (i) => (P.vivo[i] ? `${FICHA[P.tipo[i]].n} ${i}` : `lo que era ${i}`), campo = (j) => { const c = P.campos?.[j]; return c?.huerta >= 0 ? `la ${EDI.huerta.n} ${c.huerta}` : `el campo ${j}${c ? ` (${CAMPO[c.clase]?.n.toLowerCase()})` : ''}`; }, a = Number.isFinite(o.x) ? ` a (${num(o.x || 0)}, ${num(o.z || 0)})` : '', cola = o.cola ? ', a la cola' : '';
  if (o.q === 'producir') return `encargar ${cosaDe(o.k)}${o.edif === undefined ? '' : ` en ${cosa(o.edif)}`}`; if (o.q === 'cancelar') return `cancelar el lugar ${(o.n ?? 0) + 1} de ${cosa(o.edif)}`; if (o.q === 'reunion') return `reunión de ${cosa(o.edif)}${o.campo >= 0 ? ` en ${campo(o.campo)}` : a}`;
  if (o.q === 'trueque') return `trueque de ${RECURSO[o.de]} por ${RECURSO[o.a]}`; if (o.q === 'campana') return o.si === false ? 'campana: vuelven a lo suyo' : 'campana: todos a resguardo'; if (o.q === 'demoler') return `demoler ${cosa(o.edif)}`; if (o.q === 'rinde') return 'rendirse'; if (o.q === 'salir') return `${o.blanco >= 0 ? `sacar a ${cosa(o.blanco)}` : 'sacar a todos'} de ${cosa(o.edif)}`; if (o.q === 'girar') return `girar ${cosa(o.edif)} hacia (${num(o.x || 0)}, ${num(o.z || 0)})`;
  const n = {}; for (const i of o.ids ?? []) { const f = FICHA[P.tipo[i]]; n[f.clave] = (n[f.clave] ?? 0) + 1; } const quien = Object.entries(n).map(([k, c]) => `${c} ${c === 1 ? POR[k].n : POR[k].pl}`).join(', ');
  if (o.q === 'barricada') return `${VERBO.barricada} de (${num(o.x || 0)}, ${num(o.z || 0)}) a (${num(o.x2 || 0)}, ${num(o.z2 || 0)})${cola}: ${quien || 'nadie'}`;
  return `${o.q === 'construir' ? `construir ${cosaDe(o.tipo)}` : VERBO[o.q] ?? o.q}${o.blanco >= 0 ? ` a ${cosa(o.blanco)}` : o.campo >= 0 ? ` en ${campo(o.campo)}` : a}${cola}: ${quien || 'nadie'}${o.ids?.length === 1 ? ` ${o.ids[0]}` : ''}`;
}
export { plu };
