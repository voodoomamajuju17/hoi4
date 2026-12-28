/**
 * Por qué no se puede, dicho con palabras. El núcleo contesta con una clave corta (`P.puede`, `P.cabe`, `P.no`); acá se vuelve una frase que dice qué hacer.
 * Sin DOM: se prueba en node.
 */
import { DEFENSAS, DOMINIO, TRUEQUE } from '../nucleo/datos.js';
import { RECURSO, num, lista, mmss, POR, UNI, EDI, ETAPAS, MEJORAS, ALCE, PUEBLO, POB, TIPOS, UNIDADES } from './fichas.js';

const RES = ['c', 'h', 'l'];
/** Las respuestas que hablan del lugar y no de la orden: un botón apagado no las mira, el fantasma sí. */
const LUGAR = new Set(['lejos', 'terreno', 'ocupado', 'campo', 'tapa', 'tope']);

/** Lo que falta para pagar `$`: [['l', 40], ...], de lo que más falta a lo que menos. */
export const faltan = (r, $) => RES.map((k) => [k, Math.ceil(($[k] ?? 0) - r[k] - 1e-6)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
const plata = (v) => `${v[0][1] === 1 && v.length === 1 ? 'Falta' : 'Faltan'} ${lista(v.map(([k, n]) => `${num(n)} de ${RECURSO[k]}`))}`;

/** Si falta una sola cosa y otra sobra de lejos, que se sepa que el Centro las cambia: es lo que saca del pozo al que se quedó sin fierros. */
const trueca = (v, r) => { if (!r || v.length !== 1) return ''; const sale = Math.ceil(v[0][1] / TRUEQUE.recibe) * TRUEQUE.da, k = RES.filter((q) => q !== v[0][0]).sort((a, b) => r[b] - r[a])[0]; return r[k] >= Math.max(10 * TRUEQUE.da, 3 * sale) ? `. Te sobra ${RECURSO[k]}: en el ${EDI.centro.n} se cambia` : ''; };

/** Etapa desde la que se puede `k` (con las mejoras, el nivel que sigue). */
export const etapaDe = (k, eco) => UNI[k]?.et ?? EDI[k]?.et ?? MEJORAS[k]?.et[Math.min(eco.mej[k] ?? 0, MEJORAS[k].et.length - 1)] ?? 0;

/** Una clave del núcleo, en palabras. `d`: { q, k, falta, eco }, lo que se sepa: qué orden era, de qué cosa y cuánto faltaba. */
export function frasea(no, { q, k, falta, eco } = {}) {
  if (q === 'juntar') return no === 'lejos' ? `No hay dónde descargar cerca: levantá un ${EDI.deposito.n} al lado` : no === 'ocupado' ? 'Ese campo está completo' : 'Ahí no queda nada para juntar';
  if (q === 'ayudar') return 'Ya está entero'; if (q === 'demoler' && no === 'unico') return `Es tu único ${EDI.centro.n}`; if ((q === 'campana' || q === 'trueque') && no === 'nada') return `Hace falta un ${EDI.centro.n}`;
  switch (no) {
    case '': return '';
    case 'c': case 'h': case 'l': return falta?.length ? plata(falta) + trueca(falta, eco?.r) : `Falta ${RECURSO[no]}`;
    case 'etapa': return k && etapaDe(k, eco) ? `Falta la etapa ${ETAPAS[etapaDe(k, eco)].n}` : 'Falta pasar de etapa';
    case 'cupo': return eco && eco.cupo >= POB ? `Ya no entra más gente: el tope es ${POB}` : `No hay lugar: levantá una ${EDI.vivienda.n}`;
    case 'cola': return 'La cola está llena';
    case 'ya': return k === 'etapa' ? 'Ya están pasando de etapa' : 'Ya se está haciendo';
    case 'unico': return 'Hay una sola a la vez';
    case 'maximo': return k === 'etapa' ? 'Ya es la última etapa' : 'Ya está al máximo';
    case 'lejos': return `Muy lejos: a menos de ${ALCE.centro} m de tu ${EDI.centro.n} o de ${ALCE.pueblo} m de un pueblo tuyo`;
    case 'terreno': return 'Ahí el suelo no da';
    case 'ocupado': return 'Está ocupado: dejá una calle libre alrededor';
    case 'campo': return 'Taparía un campo';
    case 'tapa': return 'Dejaría a alguien sin salida';
    case 'tope': return `No van más defensas acá: hasta ${DEFENSAS.casa} en la base y ${DEFENSAS.pueblo} por pueblo`;
    default: return 'Ahora no se puede';
  }
}
/**
 * Por qué un botón está apagado, o null si anda. { clave, corto (entra en el botón), largo (cartel de ayuda), falta: { l: 40 } }.
 * Primero lo que no depende de esperar (ya está, falta la etapa), después la plata, al final el lugar: es el orden en que conviene resolverlo.
 */
export function traba(P, b, o) {
  const eco = P.eco[b], k = o.q === 'construir' ? o.tipo : o.k; let no = P.puede(b, o); if (LUGAR.has(no) && o.x == null) no = '';
  const v = no === 'maximo' ? [] : faltan(eco.r, P.cuesta(b, k)), falta = Object.fromEntries(v), arma = (clave, corto, largo = corto) => ({ clave, corto, largo, falta });
  if (no === 'maximo' || no === 'ya' || no === 'unico' || no === 'cola') return arma(no, no === 'ya' ? 'Ya está en marcha' : no === 'unico' ? 'Hay una sola' : frasea(no, { k }), frasea(no, { k }));
  if (etapaDe(k, eco) > eco.et || no === 'etapa') return arma('etapa', frasea('etapa', { k, eco }), frasea('etapa', { k, eco }) + `. Se pasa en el ${EDI.centro.n}.`);
  if (v.length) return arma('plata', plata(v.slice(0, 1)), plata(v) + trueca(v, eco.r)); return no ? arma(no, no === 'cupo' && eco.cupo < POB ? `Falta una ${EDI.vivienda.n}` : no === 'cupo' ? `Tope: ${POB} lugares` : frasea(no, { k, eco }), frasea(no, { k, eco })) : null;
}

/* ---------- pueblos y avisos */
const baja = (s) => s[0].toLowerCase() + s.slice(1);
/** El nombre de un pueblo por su id; `medio` lo pone en el medio de una frase: «las ruinas». */
export const puebloDe = (P, mapa, id, medio = false) => { const n = mapa.pueblos?.[P.pueblos?.indexOf(id)]?.n ?? 'Un pueblo'; return medio ? baja(n) : n; };
/** Lo que hay cerca de un punto, para decir qué están atacando: el edificio propio más cercano. */
export function cualEs(P, mapa, b, x, z) {
  let m = -1, d = 30 * 30; for (const i of P.edis?.[b] ?? []) { const e = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (e < d) { d = e; m = i; } }
  if (m < 0) return 'la base'; const k = TIPOS[P.tipo[m]]; return k === 'pueblo' ? puebloDe(P, mapa, m, true) : `tu ${POR[k].n}`;
}
/** La cuenta de los cinco pueblos: quién los tiene y cuánto falta, o null. */
export function dominio(P) {
  if (!P.pueblos?.length || P.fin) return null; const de = [0, 1].find((b) => P.pueblos.every((i) => P.bando[i] === b)); if (de == null) return null;
  return P.t < DOMINIO.desde && !(P.eco[de].dom > 0) ? { de, antes: DOMINIO.desde - P.t } : { de, falta: Math.max(0, DOMINIO.aguante - P.eco[de].dom) };
}
export const textoDominio = (d) => (d.antes ? (d.de === 0 ? `Tenés los cinco pueblos. La cuenta para ganar arranca a los ${mmss(DOMINIO.desde)}` : `Tienen los cinco pueblos. A los ${mmss(DOMINIO.desde)} les empieza a correr la cuenta`) : d.de === 0 ? `Tenés los cinco pueblos: ganás en ${mmss(d.falta)}` : `Tienen los cinco pueblos. Recuperá uno o perdés en ${mmss(d.falta)}`);
/** Cómo se queda con un pueblo. */
export const comoSeToma = (bando) => (bando === 2 ? `Se toma parando tropa al lado ${PUEBLO.toma} s, sin enemigos cerca` : 'Tirale hasta que se rinda y pasa a ser tuyo');
export { DOMINIO, UNIDADES };
