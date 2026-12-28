/**
 * Por qué no se puede, dicho con palabras. El núcleo contesta con una clave corta (`P.puede`, `P.cabe`, `P.no`); acá se vuelve una frase que dice qué hacer.
 * Sin DOM: se prueba en node.
 */
import { DEFENSAS, DOMINIO, TRUEQUE, JUNTA } from '../nucleo/datos.js';
import { FICHA, RECURSO, num, lista, mmss, plu, RINDEN, FLOJOS, POR, UNI, EDI, ETAPAS, MEJORAS, ALCE, PUEBLO, POB, TIPOS, UNIDADES } from './fichas.js';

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

/** Los que no entraron en el campo al que se los mandó: siguen con lo suyo, y si nadie lo dice parece que la orden se perdió. */
export const sobraron = (van, quedan) => `${van === 1 ? 'Entró uno' : `Entraron ${van}`}: ${quedan === 1 ? 'el otro no tiene' : `los otros ${quedan} no tienen`} lugar ahí`;
/** Obreros parados, y si es porque no hay campo libre, la salida (`masCampo`). */
export const parados = (n, salida = '') => plu(n, 'obrero sin trabajo', 'obreros sin trabajo') + (salida && `. ${salida}`);

/** Una clave del núcleo, en palabras. `d`: { q, k, falta, eco, salida }, lo que se sepa: qué orden era, de qué cosa, cuánto faltaba y, si el campo está lleno, qué hacer (`masCampo`). */
export function frasea(no, { q, k, falta, eco, salida } = {}) {
  if (q === 'juntar') return no === 'lejos' ? `No hay dónde descargar cerca: levantá un ${EDI.deposito.n} al lado` : no === 'ocupado' ? `Ese campo está completo${salida ? '. ' + salida : ''}` : 'Ahí no queda nada para juntar';
  if (q === 'ayudar') return no === 'h' ? 'Falta chatarra para reparar' : 'Ya está entero'; if (q === 'demoler' && no === 'unico') return `Es tu único ${EDI.centro.n}`; if ((q === 'campana' || q === 'trueque') && no === 'nada') return `Hace falta un ${EDI.centro.n}`;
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

/* ---------- obreros y campos */
/** Cómo se nombra cada campo: solo, en medio de una frase, cuando se acabó y cuando le queda poco. */
export const CAMPO = {
  trigal: { n: 'Trigal', en: 'el trigal', agoto: 'Se agotó el trigal', queda: 'Al trigal le quedan' }, fierros: { n: 'Fierros', en: 'los fierros', agoto: 'Se agotaron los fierros', queda: 'A los fierros les quedan' },
  veta: { n: 'Veta de litio', en: 'la veta', agoto: 'Se agotó la veta', queda: 'A la veta le quedan' }, ruinas: { n: 'Ruinas', en: 'las ruinas', agoto: 'Se agotaron las ruinas', queda: 'A las ruinas les quedan' },
};
export const cuantosObreros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (TIPOS[P.tipo[P.lista[b][a]]] === 'obr') n++; return n; };
/** ¿Queda algún campo con lugar y dónde descargar? */
export const hayCampo = (P, b) => { const c = P.mapa.bases[b]; return P.mejorCampo(b, c.x, c.z, null) >= 0; };

/**
 * El campo más cercano a `desde` donde hoy entra un Depósito que le sirva, o null. `si`: además, que cumpla esto.
 * Se pregunta de verdad, porque sólo se construye cerca de un Centro o de un pueblo propio: con lo de este lado ya ocupado, «al lado de otro campo» era mandar a la persona a la puerta del otro, donde no la dejan.
 */
export function paraDeposito(P, b, si = () => true, desde = P.mapa.bases[b]) {
  const lejos = (f) => Math.hypot(f.x - desde.x, f.z - desde.z), entra = (f) => { for (let r = 9; r < JUNTA.baja; r += 6) for (let a = 0; a < 6.28; a += 0.4) { const q = P.ajusta('deposito', f.x + Math.sin(a) * r, f.z + Math.cos(a) * r); if (!P.cabe(b, 'deposito', q.x, q.z)) return true; } return false; };
  return P.campos.filter((f) => f.q > 0 && f.baja[b] < 0 && !(f.huerta >= 0) && si(f)).sort((f, g) => lejos(f) - lejos(g)).find(entra) ?? null;
}
/** El pueblo que habría que tener para llegar a otro campo que cumpla `si`: { p: su id, f: el campo }, o null. */
export function abreCampo(P, b, si = () => true) {
  const c = P.mapa.bases[b]; let m = null, d = Infinity; for (const p of P.pueblos) if (P.bando[p] !== b) for (const f of P.campos) { if (!(f.q > 0) || f.baja[b] >= 0 || f.huerta >= 0 || !si(f) || Math.hypot(f.x - P.x[p], f.z - P.z[p]) > JUNTA.baja) continue; const e = Math.hypot(P.x[p] - c.x, P.z[p] - c.z); if (e < d) { d = e; m = { p, f }; } }
  return m;
}
/** Qué hacer con los que no entran: si en otro campo queda lugar, cuál; si no, qué levantar. Con lo de la base se llega a una docena de obreros, y el que sigue no tiene dónde. El Depósito se nombra sólo si hay dónde ponerlo. */
export function masCampo(P, b) {
  const c = P.mapa.bases[b], j = P.mejorCampo(b, c.x, c.z, null); if (j >= 0) return `Queda lugar en ${P.campos[j].huerta >= 0 ? `una ${EDI.huerta.n}` : CAMPO[P.campos[j].clase].en}`;
  return `Para más obreros: una ${EDI.huerta.n}${paraDeposito(P, b) ? `, o un ${EDI.deposito.n} al lado de otro campo` : abreCampo(P, b) ? ', o tomar otro pueblo, que abre los campos de al lado' : ''}`;
}

/* ---------- pueblos y avisos */
/** Lo que se acaba de perder. `n`: cuántos de cada tipo. Los edificios van con su nombre propio, como en el resto de los textos. */
export const perdiste = (n) => `Perdiste ${lista(FICHA.flatMap((F, t) => { const cual = (x) => (F.edif ? x : x.toLowerCase()); return n[t] ? [n[t] > 1 ? `${n[t]} ${cual(F.pl)}` : `${F.f ? 'una' : 'un'} ${cual(F.n)}`] : []; }))}`;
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
export const textoDominio = (d) => (d.antes ? (d.de === 0 ? `Tenés los cinco pueblos. Desde los ${mmss(DOMINIO.desde)}, si los aguantás ${mmss(DOMINIO.aguante)} seguidos, ganás` : `Tienen los cinco pueblos. Desde los ${mmss(DOMINIO.desde)}, si los aguantan ${mmss(DOMINIO.aguante)} seguidos, perdés`) : d.de === 0 ? `Tenés los cinco pueblos: ganás en ${mmss(d.falta)}` : `Tienen los cinco pueblos. Recuperá uno o perdés en ${mmss(d.falta)}`);
/** Cómo se queda con un pueblo. Vacío, con uno solo alcanza. Ajeno, hay que tirarle con algo que le haga mella: ocho fusileros solos se mueren antes de rendirlo. */
const con = (v) => v.map((k) => POR[k].pl.toLowerCase());
export const comoSeToma = (bando) => (bando === 2 ? `Se toma con uno solo de tu tropa parado al lado ${PUEBLO.toma} s, sin enemigos cerca` : `Tirale${RINDEN.length ? ` con ${con(RINDEN).join(' o ')}` : ''} hasta que se rinda${FLOJOS.length && RINDEN.length ? `. Los ${lista(con(FLOJOS))} casi no le hacen nada` : ''}`);
export { DOMINIO, UNIDADES };
