/**
 * Por qué no se puede, dicho con palabras. El núcleo contesta con una clave corta (`P.puede`, `P.cabe`, `P.no`); acá se vuelve una frase que dice qué hacer.
 * Sin DOM: se prueba en node.
 */
import { CRECE, DEFENSAS, DOMINIO, TRUEQUE, JUNTA, REFUGIO, OBRA, BARRICADA, F, MAR, REC } from '../nucleo/datos.js';
import { alBorde } from '../nucleo/edificios.js';
import { provecho, calma, arregla } from '../nucleo/obreros.js';
import { muelle, PESCA } from '../nucleo/agua/pesca.js';
import { TREGUA } from '../nucleo/propio/reglas.js';
import { FACCIONES } from '../facciones/index.js';
import { recibe, pasoObrero, entraSolo, ventaja } from './ventaja.js';
import { di } from './dedos.js';
import { FLOJO, voltean, FICHA, fichaDe, cosaDe, RECURSO, num, lista, mmss, plu, letras, pc, RINDEN, FLOJOS, POR, UNI, EDI, ETAPAS, MEJORAS, ALCE, PUEBLO, TECHO, CENTROS, TIPOS, UNIDADES } from './fichas.js';

const RES = ['c', 'h', 'l'];
/** Las respuestas que hablan del lugar y no de la orden: un botón apagado no las mira, el fantasma sí. */
const LUGAR = new Set(['lejos', 'terreno', 'agua', 'isla', 'orilla', 'ocupado', 'campo', 'tapa', 'tope', 'sincampo', 'aparte', 'sindescarga', 'sucasa']);

/** Lo que falta para pagar `$`: [['l', 40], ...], de lo que más falta a lo que menos. */
export const faltan = (r, $) => RES.map((k) => [k, Math.ceil(($[k] ?? 0) - r[k] - 1e-6)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
const plata = (v, fac) => `${v[0][1] === 1 && v.length === 1 ? 'Falta' : 'Faltan'} ${lista(v.map(([k, n]) => `${num(n)} de ${RECURSO[k]}`))}`;

/** Lo mismo sin saber cuánto. */
const sinPlata = (k) => `Falta ${RECURSO[k]}`;

/** ¿Tiene qué cambiar? */
export const cambian = (P, b) => !P.conLey || P.ley[b].contesta(P, b, { q: 'trueque', de: 'c', a: 'h' }) !== 'nada';
/** Si falta una sola cosa y otra sobra de lejos, que se sepa que el Centro las cambia: es lo que saca del pozo al que se quedó sin fierros. */
const trueca = (v, r, P, b) => { if (!r || v.length !== 1 || (P && !cambian(P, b))) return ''; const sale = Math.ceil(v[0][1] / (P ? recibe(P, b) : TRUEQUE.recibe)) * TRUEQUE.da, k = RES.filter((q) => q !== v[0][0]).sort((a, b) => r[b] - r[a])[0]; return r[k] >= Math.max(10 * TRUEQUE.da, 3 * sale) ? `. Te sobra ${RECURSO[k]}: en el ${EDI.centro.n} se cambia` : ''; };

/** «en 40 s», «en 1:10»: redondeado, que es una cuenta con lo que entró en el último minuto y no una promesa. */
const enCuanto = (s) => (s < 60 ? `en ${Math.max(5, Math.ceil(s / 5) * 5)} s` : `en ${mmss(Math.ceil(s / 10) * 10)}`), PACIENCIA = 300;
const DONDE = { c: 'a la comida', h: 'a los fierros', l: 'al litio' };
/** Lo que va a entrar por minuto con los que están juntando ahora y los pueblos que se tienen. No es `eco.entra`, que cuenta el minuto que pasó: al que recién mandó más obreros, ésta ya se lo muestra. */
export function ritmo(P, b, k) {
  let s = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], c = P.oficio[i] === 1 ? P.campos[P.campoDe_[i]] : null; if (c?.k === k) s += rinde(P, b, c); else if (P.oficio[i] === PESCA) { const m = P.mares[P.marDe[i]]; if (m?.k === k) s += pesca(P, b, m); } }
  P.pueblos.forEach((i, n) => { if (P.bando[i] === b && P.mapa.pueblos[n]?.da === k) s += P.ley?.[b]?.da ?? PUEBLO.da; }); return s * 60 + entraSolo(P, b, k);
}
/** Cuándo va a alcanzar, a como viene entrando: juntar es lento, y sin esto no se sabe si conviene esperar o poner más obreros. Lo que nadie junta se dice; lo que va para muy largo, también. */
export function cuando(P, b, v) {
  if (!v?.length || !P.campos?.length) return ''; const w = v.map(([k, n]) => { const r = ritmo(P, b, k); return { k, t: r < 1 ? Infinity : (n / r) * 60 }; }).sort((p, q) => q.t - p.t), { k, t } = w[0];
  return t === Infinity ? (cuantosObreros(P, b) ? `Nadie junta ${RECURSO[k]}: mandá obreros` : '') : t > PACIENCIA ? `Entra muy poco: mandá más obreros ${DONDE[k]}` : `Alcanza ${enCuanto(t)}`;
}

/** Etapa desde la que se puede `k` (con las mejoras, el nivel que sigue). */
export const etapaDe = (k, eco) => { const et = UNI[k]?.et ?? EDI[k]?.et ?? MEJORAS[k]?.et[Math.min(eco.mej[k] ?? 0, MEJORAS[k].et.length - 1)] ?? 0; return et < 9 ? et : 0; };   // 9: es de alguna facción, y desde cuándo lo dice su ley

/** Los que no entraron en el campo al que se los mandó: siguen con lo suyo, y si nadie lo dice parece que la orden se perdió. */
export const sobraron = (van, quedan) => `${van === 1 ? 'Entró uno' : `Entraron ${van}`}: ${quedan === 1 ? 'el otro no tiene' : `los otros ${quedan} no tienen`} lugar ahí`;
/** Los que no hacen nada, obreros y pesqueros: «2 obreros y un pesquero sin trabajo». '' si no hay ninguno. */
export const ociosos = (obr, bot) => (obr || bot ? `${lista([obr && (bot ? plu(obr, 'obrero', 'obreros') : ''), bot && (bot === 1 ? 'un pesquero' : `${bot} pesqueros`)].filter(Boolean)) || plu(obr, 'obrero', 'obreros')} sin trabajo` : '');
/** Obreros parados, y si es porque no hay campo libre, la salida (`masCampo`). */
export const parados = (n, salida = '') => plu(n, 'obrero sin trabajo', 'obreros sin trabajo') + (salida && `. ${salida}`);

/** Ya no entra más gente, ni con más Viviendas: cuál es el tope de este momento, y cómo sube. */
export const alTope = (eco) => `Ya no entra más gente: tu tope es ${eco.techo}${eco.techo < TECHO ? `. Con ${letras(CENTROS.tope)} ${POR.centro.pl} sube a ${TECHO}` : ''}`;
/** Ya se pagó y todavía no arrancó: la cola es de a uno, y tiene algo adelante. Ahí «ya está en marcha» es mentira. */
export function espera(P, b, k) { for (const e of P.edis[b]) { const n = (P.cola[e] ?? []).findIndex((q) => q.k === k); if (n >= 0) return !P.cola[e][n].va; } return false; }
/** Queda algún lugar, pero no los que ocupa ése. */
const entraJusto = (k, eco) => UNI[k]?.pob > 1 && eco.cupo > eco.pob;
/** Un texto de la facción con sus datos: «Quedan {n}». */
export const llena = (t, d) => t?.replace(/\{(\w+)\}/g, (_, k) => (Number.isFinite(d?.[k]) ? num(d[k]) : d?.[k] ?? ''));
/** Cómo le dice esa facción a ese «no», si le cambia las palabras: `propio.no`, un texto o dos, [el entero, el del botón], o una función de `eco` que los da, si dependen de cómo viene. `{n}` son los segundos que faltan; lo demás, lo que la ley dejó en `P.noDatos`. */
export const suNo = (fac, no, { en, datos, eco } = {}, corto = false) => { const T = FACCIONES[fac]?.propio?.no?.[no], t = typeof T === 'function' ? T(eco) : T; return llena(Array.isArray(t) ? t[+corto] : corto ? undefined : t, { n: Math.max(1, Math.ceil(en || 0)), ...datos }); };
const uno = (k) => (POR[k] && !POR[k].f ? 'uno solo' : 'una sola');
/** Una clave del núcleo, en palabras. `d`: { q, k, falta, eco, salida, espera }, lo que se sepa: qué orden era, de qué cosa, cuánto faltaba, si el campo está lleno o no hay dónde descargar, qué hacer (`masCampo`, `paraJuntar`) y, si ya estaba encargado, por qué no arrancó (`espera`). Con las reglas de cada facción, además, `fac`, en cuántos segundos se va a poder (`en`), lo que la ley le suma a la frase (`datos`) y desde qué etapa (`et`). */
export function frasea(no, { q, k, falta, eco, salida, espera, fac, en, datos, et } = {}) {
  const suya = fac && suNo(fac, no, { en, datos, eco }); if (suya) return suya; if (no === 'isla') return `Queda del otro lado del agua: tus obreros no llegan. Con un ${EDI.astillero.n} cruzan solos`;
  if (q === 'pescar') return no === 'sinmuelle' ? `No hay dónde descargar la pesca: hace falta un ${EDI.astillero.n} tuyo, o el faro` : no === 'ocupado' ? 'No hay dónde pescar: lo que queda está completo o no tiene dónde descargar' : 'Ahí no queda nada para pescar';
  if (q === 'juntar') return no === 'lejos' ? salida || `No hay dónde descargar cerca: levantá un ${EDI.deposito.n} al lado` : no === 'ocupado' ? `Ese campo está completo${salida ? '. ' + salida : ''}` : 'Ahí no queda nada para juntar';
  if (q === 'ayudar') return no === 'h' ? `${sinPlata('h')} para reparar` : 'Ya está entero'; if (q === 'demoler' && no === 'unico') return `Es tu único ${EDI.centro.n}`; if ((q === 'campana' || q === 'trueque') && no === 'nada') return `Hace falta un ${EDI.centro.n}`;
  if (q === 'salir' && no === 'nada') return 'Ahí no hay nadie adentro';
  switch (no) {
    case '': return '';
    case 'c': case 'h': case 'l': return falta?.length ? plata(falta, fac) + trueca(falta, eco?.r) : datos?.faltan ? plata([[no, datos.faltan]], fac) : sinPlata(no);
    case 'etapa': et ??= k && etapaDe(k, eco); return et ? `Falta la etapa ${ETAPAS[et].n}` : 'Falta pasar de etapa';
    case 'cupo': return eco && eco.cupo >= eco.techo ? alTope(eco) : entraJusto(k, eco) ? `No hay lugar: ${POR[k].f ? 'la' : 'el'} ${POR[k].n} ocupa ${UNI[k].pob} y ${eco.cupo - eco.pob === 1 ? 'queda' : 'quedan'} ${eco.cupo - eco.pob}. Levantá una ${EDI.vivienda.n}` : `No hay lugar: levantá una ${EDI.vivienda.n}`;
    case 'cola': return 'La cola está llena';
    case 'ya': return espera ? 'Ya está pago: arranca cuando termine lo que tiene adelante en la cola' : k === 'etapa' ? 'Ya están pasando de etapa' : 'Ya se está haciendo';
    case 'unico': return `Hay ${uno(k)} a la vez`;
    case 'maximo': return k && !EDI[k] && !UNI[k] && !MEJORAS[k] && k !== 'etapa' ? 'Ya está comprada' : k === 'etapa' ? 'Ya es la última etapa' : k === 'centro' ? `Ya tenés ${letras(CENTROS.tope)} ${POR.centro.pl}: más no van` : EDI[k] ? 'Ya no entran más edificios en el campo' : 'Ya está al máximo';
    case 'lejos': return EDI[k]?.def ? `Muy lejos: las defensas van a menos de ${DEFENSAS.lejosCasa} m de tu ${EDI.centro.n} o de ${DEFENSAS.lejosPueblo} m de un pueblo tuyo` : `Muy lejos: a menos de ${ALCE.centro} m de tu ${EDI.centro.n} o de ${ALCE.pueblo} m de un pueblo tuyo`;
    case 'sincampo': return `No hay ningún campo cerca: el ${EDI.deposito.n} va a menos de ${JUNTA.baja} m de uno, y mejor pegado`;
    case 'sindescarga': return `Queda lejos para descargar: va a menos de ${JUNTA.baja} m de tu ${EDI.centro.n} o de un ${EDI.deposito.n}`;
    case 'aparte': return `Muy cerca de otro ${EDI.deposito.n} tuyo: dejá ${JUNTA.aparte} m entre los dos`;
    case 'terreno': return 'Ahí el suelo no da: buscá una parte más pareja';
    case 'agua': return 'Ahí hay agua: va en tierra firme';
    case 'orilla': return `El ${EDI.astillero.n} va en la orilla: en tierra firme, con un costado pegado al agua donde entre un barco`;
    case 'notantos': return datos?.n ? `Ya tenés ${letras(datos.n)}: ${datos.mas ? 'con otra etapa entran más' : 'más no van'}` : datos?.mas ? 'Falta pasar de etapa' : 'Ya no entran más';
    case 'topemar': return `Ya tenés ${letras(UNI[k]?.tope ?? UNI.pesq.tope)} ${(POR[k] ?? POR.pesq).pl.toLowerCase()}: más no van`;
    case 'ocupado': return k === 'barricada' ? 'Ahí ya hay algo: correla un poco' : 'Está ocupado: dejá una calle libre alrededor';
    case 'vallas': return `Ya tenés ${BARRICADA.tope} tramos: más no van`;
    case 'sucasa': return k && k !== 'barricada' ? 'Muy cerca de su base: ponelo más lejos' : `Muy cerca de su base: van a más de ${BARRICADA.lejos} m`;
    case 'pide': { const f = fichaDe(fac, TIPOS.indexOf(datos?.k)); return f ? `Antes hace falta ${f.f ? 'una' : 'un'} ${f.n}` : 'Falta algo antes'; }
    case 'pegado': { const f = fichaDe(fac, TIPOS.indexOf(datos?.k)); return f ? `Va pegado a ${f.f ? 'una' : 'un'} ${f.n}: pared con pared` : 'Va pegado a otra cosa'; }
    case 'sincasa': return 'Llevalos al lado del edificio de donde salieron';
    case 'campo': return 'Taparía un campo: ponelo al lado';
    case 'tapa': return 'Dejaría a alguien sin salida: correlo un poco';
    case 'tope': return `Acá ya no van más defensas: son ${DEFENSAS.casa} en la base y ${DEFENSAS.pueblo} al lado de cada pueblo tuyo`;
    case 'tregua': return `Hasta las ${mmss(TREGUA)} no se tira`;
    case 'circulo': return 'Está muy cerca de su base';
    case 'tiros': return 'Le están tirando: ahora no';
    case 'espera': return en > 0 ? `En ${Math.ceil(en)} s` : 'Todavía no';
    case 'quienes': return 'Nadie de los elegidos sabe hacer eso';
    case 'manda': return 'Ahora no te hacen caso';
    case 'lleno': return 'Está completo: no entra nadie más';
    case 'deotro': return 'Está ocupado por el otro: hay que sacarlos a tiros';
    case 'apie': return 'Ahí entra sólo la gente de a pie';
    case 'vacio': return 'No hay nadie adentro';
    case 'miedo': return 'Tus obreros no se esconden: no hay campana';
    default: return q === 'propio' ? 'Ahí no se puede' : 'Ahora no se puede';
  }
}
/**
 * Por qué un botón está apagado, o null si anda. { clave, corto (entra en el botón), largo (cartel de ayuda), falta: { l: 40 } }.
 * Primero lo que no depende de esperar (ya está, falta la etapa), después la plata, al final el lugar: es el orden en que conviene resolverlo.
 */
export function traba(P, b, o) {
  const eco = P.eco[b], k = o.q === 'construir' ? o.tipo : o.q === 'barricada' ? 'barricada' : o.q === 'mejorar' ? 'aer' : o.k; let no = P.puede(b, o); const en_ = P.noEn, d_ = { en: en_, datos: P.noDatos, eco }, fac = P.conLey ? P.bandos[b].fac : undefined, et = P.conLey ? P.ley[b].cosa(P, b, k)?.et ?? 0 : etapaDe(k, eco); if (LUGAR.has(no) && o.x == null) no = ''; if (no && fac && suNo(fac, no, d_)) return { clave: no, corto: suNo(fac, no, d_, true) ?? suNo(fac, no, d_), largo: suNo(fac, no, d_), falta: {} };
  const v = no === 'maximo' ? [] : faltan(eco.r, P.cuesta(b, k, o.edif >= 0 ? { e: o.edif } : undefined)), falta = Object.fromEntries(v), arma = (clave, corto, largo = corto) => ({ clave, corto, largo, falta }), en = no === 'ya' && espera(P, b, k);
  if (no === 'maximo' || no === 'ya' || no === 'unico' || no === 'cola' || no === 'topemar' || no === 'notantos') return arma(no, no === 'ya' ? (en ? 'Pagado, en la cola' : 'Ya está en marcha') : no === 'unico' ? `Hay ${uno(k)}` : no === 'notantos' ? (d_.datos?.n ? `Ya son ${letras(d_.datos.n)}` : 'Falta etapa') : no === 'topemar' ? `Ya son ${letras(UNI[k].tope)}` : no === 'maximo' && k === 'centro' ? `Ya tenés ${letras(CENTROS.tope)}` : frasea(no, { k }), frasea(no, { k, espera: en, datos: d_.datos }));
  if (no === 'pide') return arma(no, frasea(no, { k, fac, datos: d_.datos }));
  if (et > eco.et || no === 'etapa') return arma('etapa', frasea('etapa', { k, eco, et }), frasea('etapa', { k, eco, et }) + `. Se pasa en el ${EDI.centro.n}.`);
  if (v.length) { const c = cuando(P, b, v); return arma('plata', plata(v.slice(0, 1), fac), plata(v, fac) + (trueca(v, eco.r, P, b) || (c && `. ${c}`))); } return no ? arma(no, no === 'cupo' && eco.cupo < eco.techo ? (entraJusto(k, eco) ? `Falta lugar: ocupa ${UNI[k].pob}` : `Falta una ${EDI.vivienda.n}`) : no === 'cupo' ? `Tope: ${eco.techo} lugares` : frasea(no, { k, eco, en: en_ }), frasea(no, { k, eco, en: en_ })) : null;
}

/** Si hay que ir levantando dónde meter gente: '' si no, 'lleno' si ya no entra nadie, o 'justo' si con uno más de cada cola que anda no entra el que sigue. Una Vivienda tarda casi lo que un obrero: la que se empieza con el cupo lleno ya frenó todo. Con una en obra, o en el tope, no hay nada que decir. */
export function faltaLugar(P, b) {
  const E = P.eco[b]; if (E.cupo >= E.techo || P.edis[b].some((i) => P.obra[i] < 1 && EDI[TIPOS[P.tipo[i]]].pob)) return ''; const C = P.edis[b].map((i) => P.cola[i]).filter((c) => c?.length);
  if (E.pob >= E.cupo || C.some((c) => c[0].va === false)) return 'lleno'; return E.cupo - E.pob <= C.reduce((s, c) => s + (UNI[(c[1] ?? c[0]).k]?.pob ?? 0), 0) ? 'justo' : '';
}

/* ---------- obreros y campos */
/** Cómo se nombra cada campo: solo, en medio de una frase, cuando se acabó y cuando le queda poco. */
export const CAMPO = {
  trigal: { n: 'Trigal', en: 'el trigal', del: 'del trigal', agoto: 'Se agotó el trigal', queda: 'Al trigal le quedan' }, fierros: { n: 'Fierros', en: 'los fierros', del: 'de los fierros', agoto: 'Se agotaron los fierros', queda: 'A los fierros les quedan' },
  veta: { n: 'Veta de litio', en: 'la veta', del: 'de la veta', agoto: 'Se agotó la veta', queda: 'A la veta le quedan' }, ruinas: { n: 'Ruinas', en: 'las ruinas', del: 'de las ruinas', agoto: 'Se agotaron las ruinas', queda: 'A las ruinas les quedan' },
  // los del mar (`P.mares`): los trabajan los pesqueros
  cardumen: { n: 'Cardumen', en: 'el cardumen', del: 'del cardumen', agoto: 'Se agotó el cardumen', queda: 'Al cardumen le quedan' }, pecio: { n: 'Pecio', en: 'el pecio', del: 'del pecio', agoto: 'Se agotó el pecio', queda: 'Al pecio le quedan' },
  naufragio: { n: 'Naufragio', en: 'el naufragio', del: 'del naufragio', agoto: 'Se agotó el naufragio', queda: 'Al naufragio le quedan' }, salmuera: { n: 'Salmuera', f: 1, en: 'la salmuera', del: 'de la salmuera', agoto: 'Se agotó la salmuera', queda: 'A la salmuera le quedan' },
};
/** La Huerta de ese bando, o lo que tenga en su lugar: cómo se llama, qué recurso da, cuánto vale empezarla de nuevo y cómo se dice (`cosas.huerta.otra`, si no es sembrar). */
const OTRA = ['sembrar', 'siembra', 'sembrando', 'sembró', 'seca'], HUERTA = TIPOS.indexOf('huerta');
export function suHuerta(P, b) { const fac = P.conLey ? P.bandos[b]?.fac : undefined, f = fichaDe(fac, HUERTA), c = P.ley?.[b]?.campo?.huerta; return { n: f.n, pl: f.pl, f: f.f, una: `${f.f ? 'una' : 'un'} ${f.n}`, k: c?.k ?? 'c', vale: c?.resiembra ?? JUNTA.resiembra, otra: cosaDe(fac, 'huerta')?.otra ?? OTRA }; }
export const cuantosObreros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (TIPOS[P.tipo[P.lista[b][a]]] === 'obr') n++; return n; };
const cuantosAdentro = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] === 'obr' && P.oficio[i] === 3) n++; } return n; };
/** Por qué no hay ningún obrero para mandar, y qué hacer: no es lo mismo que estén escondidos que no tener ninguno. '' si hay alguno afuera. */
export function sinObreros(P, b) {
  const n = cuantosObreros(P, b), E = P.eco[b], C = EDI.centro.n; if (n > cuantosAdentro(P, b)) return '';
  if (n) return E.campana ? `Tus obreros están refugiados: tocá ${di('Z', '«Campana»')} y vuelven a lo suyo` : 'Tus obreros están refugiados: salen solos cuando se vaya el enemigo';
  if (P.edis[b].some((e) => P.cola[e].some((q) => q.k === 'obr'))) return `No te queda ningún obrero: esperá al que está saliendo del ${C}`;
  return !faltan(E.r, P.cuesta?.(b, 'obr') ?? UNI.obr.$).length ? `No te queda ningún obrero: sacá uno del ${C}` : `No te queda ningún obrero: el ${C} va a juntar solo hasta que alcance para uno`;
}
/** Cuántos obreros entran a resguardo hoy, entre los Centros y los Depósitos en pie. */
export const refugio = (P, b) => P.edis[b].reduce((n, e) => n + (P.obra[e] < 1 ? 0 : TIPOS[P.tipo[e]] === 'centro' ? REFUGIO.caben : TIPOS[P.tipo[e]] === 'deposito' ? REFUGIO.depo : 0), 0);

/* lo que rinde un campo: el obrero llena la carga, camina hasta la pared donde descarga y vuelve */
const camina = (P, c, e) => Math.max(0, alBorde(P, e, c.x, c.z) - c.r * 0.78);
const porObrero = (P, b, c, d) => (JUNTA.carga * provecho(P, b)) / (JUNTA.carga / (JUNTA.ritmo * c.rinde) + (2 * d) / pasoObrero(P, b) + 1);
/** Lo que junta por segundo un obrero en ese campo, descargando donde descarga hoy. */
const rinde = (P, b, c) => (c.baja[b] >= 0 ? porObrero(P, b, c, camina(P, c, c.baja[b])) : 0);
/* lo mismo en el mar: el Pesquero llena la carga, va hasta donde descarga (un Astillero suyo o el faro) y vuelve */
/** Segundos de maniobra por viaje, a ojo sobre lo que midió el núcleo: en la caleta da 23 a 25 por minuto (plan/AGUA.md, parte 4), y con 6 la cuenta da 24. */
const MANIOBRA = 6;
/** Lo que trae por segundo un Pesquero de `b` en ese campo de mar, descargando en lo que hoy le queda más cerca; 0 si no tiene dónde. `e`: descargando en ese edificio, sea de quien sea (para decir cuánto rendiría un faro que todavía no es de uno). */
export function pesca(P, b, c, e = muelle(P, b, c.x, c.z)) { return e < 0 ? 0 : MAR.carga / (MAR.carga / MAR.ritmo + (2 * Math.max(0, alBorde(P, e, c.x, c.z) - c.r)) / UNI.pesq.v + MANIOBRA); }
/** Segundos que le quedan a un campo de mar con los pesqueros que tiene, o Infinity si nadie lo trabaja. */
export const duraMar = (P, b, c) => { const r = c.g * pesca(P, b, c); return r > 0 ? c.q / r : Infinity; };
/** En qué anda un Pesquero, dicho. */
export function haceBote(P, i) {
  const o = P.oficio[i], n = Math.floor(P.carga[i]), c = P.mares[P.marDe[i]], que = RECURSO[REC[P.cargaDe[i]]]; if (o === 7) return 'Guardado en el ' + EDI.astillero.n;
  if (o === PESCA) return P.susto[i] > P.t ? (muelle(P, P.bando[i], P.x[i], P.z[i], true) >= 0 ? `Vuelve al ${EDI.astillero.n}: lo corren` : 'Se aleja: lo corren') : P.fase[i] === 2 ? `Lleva ${n} de ${que}` : P.fase[i] === 1 ? `Pesca en ${CAMPO[c?.clase]?.en ?? 'el mar'}${n ? `: lleva ${n} de ${MAR.carga}` : ''}` : `Va a ${CAMPO[c?.clase]?.en ?? 'pescar'}`.replace(' a el ', ' al ');
  return P.ord[i] ? 'En camino' : n ? `Sin trabajo, con ${n} de ${que} encima` : 'Sin trabajo';
}
/** Segundos que le quedan a un campo con los que tiene hoy, o Infinity si nadie lo trabaja. */
export const dura = (P, b, c) => (c.g > 0 && c.baja[b] >= 0 && !c.seca ? c.q / (c.g * rinde(P, b, c)) : Infinity);
/** «unos 3 minutos», «menos de un minuto» */
export const minutos = (s) => (s < 50 ? 'menos de un minuto' : s < 90 ? 'un minuto' : `unos ${Math.round(s / 60)} minutos`);

/** El campo con lugar y dónde descargar al que conviene mandar gente, el más a mano, o -1. En la primera etapa la veta no cuenta: ahí nada pide litio, y mandarlos sería mandarlos a nada. */
export function conviene(P, b) { const c = P.mapa.bases[b], j = P.mejorCampo(b, c.x, c.z, null); if (j < 0 || P.eco[b].et > 1 || P.campos[j].k !== 'l') return j; const v = ['c', 'h'].map((k) => P.mejorCampo(b, c.x, c.z, k)).filter((j) => j >= 0), d = (j) => Math.hypot(P.campos[j].x - c.x, P.campos[j].z - c.z); return v.sort((p, q) => d(p) - d(q))[0] ?? -1; }
/** ¿Queda alguno? */
export const hayCampo = (P, b) => conviene(P, b) >= 0;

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
/** Qué hace falta para juntar en un campo donde no hay cómo descargar: un Depósito al lado, si ahí se puede; si no, antes el pueblo que deja construir. */
export function paraJuntar(P, b, c) {
  if (paraDeposito(P, b, (f) => f === c)) return `No hay dónde descargar cerca: levantá un ${EDI.deposito.n} al lado`; const m = abreCampo(P, b, (f) => f === c);
  return m ? `Acá no hay dónde descargar. Con ${puebloDe(P, P.mapa, m.p, true)} en tus manos, podés levantar un ${EDI.deposito.n} al lado` : 'Acá no hay dónde descargar';
}
/**
 * El mejor lugar para acortarles el camino a los que ya trabajan: el campo donde más se camina y entra un Depósito bien pegado. { c, d: metros que caminan hoy, gente, x, z: dónde, mas: cuánto más van a juntar } o null.
 * Los campos de casa descargan en el Centro, que está a la vista pero lejos: con diez obreros yendo y viniendo se pierde uno de cada cinco.
 */
export function acorta(P, b) {
  const L = P.campos.filter((c) => c.q > 0 && c.g > 1 && c.baja[b] >= 0 && !(c.huerta >= 0)).map((c) => ({ c, d: camina(P, c, c.baja[b]), gente: c.g })).filter((o) => o.d > 8).sort((p, q) => q.d * q.gente - p.d * p.gente || q.c.q - p.c.q);
  for (const o of L) { const l = pegado(P, b, o.c); if (l) return { ...o, ...l, mas: porObrero(P, b, o.c, Math.max(0, l.d2 - o.c.r * 0.78)) / porObrero(P, b, o.c, o.d) - 1 }; } return null;
}
/** Dónde entra un Depósito tocando ese campo, o null. */
function pegado(P, b, c) { for (let r = c.r + 5; r < c.r + 9; r += 2) for (let a = 0; a < 6.28; a += 0.35) { const q = P.ajusta('deposito', c.x + Math.sin(a) * r, c.z + Math.cos(a) * r); if (!P.cabe(b, 'deposito', q.x, q.z)) return { ...q, d2: r - 4.5 }; } return null; }
/**
 * Lo que conviene saber del lugar que se está eligiendo para un edificio, aunque ahí se pueda: { t, bien } o null.
 * El Depósito rinde más cuanto más pegado al campo, y la Huerta, cuanto más cerca de donde descargan. Donde no hay dónde descargar, el núcleo no la deja poner (`'sindescarga'`).
 */
export function lugar(P, b, tipo, x, z) {
  const h = F.radio[TIPOS.indexOf(tipo)];
  if (tipo === 'deposito') {
    let m = null, d = Infinity; for (const c of P.campos) { if (!(c.q > 0) || c.huerta >= 0) continue; const e = Math.max(0, Math.hypot(Math.max(0, Math.abs(c.x - x) - h), Math.max(0, Math.abs(c.z - z) - h)) - c.r); if (e < d) { d = e; m = c; } }
    return !m || d > JUNTA.baja ? null : d < 7 ? { t: `Bien pegado a ${CAMPO[m.clase].en}`.replace(' a el ', ' al '), bien: true } : { t: `A ${Math.round(d)} m ${CAMPO[m.clase].del}: cuanto más pegado, menos caminan`, bien: false };
  }
  if (tipo !== 'huerta') return null; const d = Math.min(...P.edis[b].filter((e) => ['centro', 'deposito'].includes(TIPOS[P.tipo[e]])).map((e) => alBorde(P, e, x, z)));
  return d > 24 && d < JUNTA.baja ? { t: `A ${Math.round(d)} m de donde descargan: más cerca, rinde más`, bien: false } : null;
}
/** Qué hacer con los que no entran: si en otro campo queda lugar, cuál; si no, qué levantar. Con lo de la base se llega a dos docenas de obreros, y el que sigue no tiene dónde. El Depósito se nombra sólo si hay dónde ponerlo. */
export function masCampo(P, b) {
  const j = conviene(P, b), H = suHuerta(P, b); if (j >= 0) return `Queda lugar en ${P.campos[j].huerta >= 0 ? H.una : CAMPO[P.campos[j].clase].en}`;
  return `Para más obreros: ${H.una}${paraDeposito(P, b) ? `, o un ${EDI.deposito.n} al lado de otro campo` : abreCampo(P, b) ? `, o tomar otro pueblo${P.t < PUEBLO.abre ? ` desde los ${mmss(PUEBLO.abre)}` : ''}, que abre los campos de al lado` : ''}`;
}

/* ---------- reparar */
/** Cuántos segundos más tiene que pasar ese edificio sin que le peguen para que se pueda empezar a reparar: 0 si ya se puede. El Centro espera más que los demás. */
export const enCalma = (P, id) => Math.max(0, Math.ceil(calma(P.tipo[id]) - (P.t - P.golpeT[id]) - 0.01));   // la hora del golpe se guarda con menos cifras que el reloj: sin ese centésimo, recién golpeado decía un segundo de más
/** Los segundos que lleva dejarlo entero con `n` obreros. El Centro va más lento que los demás. */
export const entero = (P, id, n) => (1 - P.hp[id] / P.hpMax[id]) / (arregla(P.tipo[id]) * (1 + (n - 1) * OBRA.ayuda));

/* ---------- lo que vuelve */
/** Lo que se recupera al desarmar una obra: { $: cuánto de cada cosa, entera }. La que recibió tiros devuelve sólo la parte que sigue en pie. Es la cuenta de `cancelar`, en nucleo/ordenes.js; pruebas/mando/panel.mjs mira que sigan diciendo lo mismo. */
export function vuelve(P, id) {
  const f = Math.min(1, P.hp[id] / (P.hpMax[id] * (0.1 + 0.9 * P.obra[id])) + 0.02), $ = P.pago[id] ?? {}; return { $: Object.fromEntries(RES.map((k) => [k, Math.floor(($[k] ?? 0) * f + 1e-6)])), entera: f >= 1 };
}
/** «53 de comida y 120 de chatarra» */
export const montos = ($, fac) => lista(RES.filter((k) => $[k] >= 1).map((k) => `${num($[k])} de ${RECURSO[k]}`));
/** Lo mismo, dicho: `corto` para el botón, `largo` para el cartel, y `ojo` si se pierde algo. */
export function desarma(P, id) {
  const { $, entera } = vuelve(P, id), m = montos($, P.conLey ? P.bandos[P.bando[id]]?.fac : undefined); return { corto: m ? `Desarmar: ${entera ? 'vuelve todo,' : 'vuelven sólo'} ${m}` : 'Desarmar', largo: entera ? `Deja la obra y vuelve todo lo pagado${m && `: ${m}`}` : `Recibió tiros: vuelve sólo la parte que sigue en pie${m && `, ${m}`}`, ojo: !entera };
}
/** La producción en serie recién terminada: cuántos tanques sin empezar bajaron de precio en las colas, y cuánto devolvieron, o null. El núcleo ya los cambió y ya puso la plata en la caja. */
export function porSerie(P, b) {
  const $ = P.cuesta(b, 'tan'), f = ventaja(P, b)?.precio.tan ?? 1, n = P.edis[b].reduce((s, e) => s + (P.cola[e] ?? []).filter((q) => q.k === 'tan' && RES.every((k) => q.$[k] === $[k])).length, 0);
  return n ? { n, $: Object.fromEntries(RES.map((k) => [k, n * (Math.round((UNI.tan.$[k] ?? 0) * f) - $[k])])) } : null;
}

/* ---------- pueblos y avisos */
/** Lo que se acaba de perder. `n`: cuántos de cada tipo. Los edificios van con su nombre propio, como en el resto de los textos. */
export const perdiste = (n, fac) => `Perdiste ${lista(FICHA.flatMap((_, t) => { const c = n[t], F = fichaDe(fac, t), cual = F.edif ? (c > 1 ? F.pl : F.n) : (c > 1 ? F.varias ?? F.pl : F.n).toLowerCase(); return c ? [`${c > 1 ? c : F.f ? 'una' : 'un'} ${cual}`] : []; }))}`;
const baja = (s) => s[0].toLowerCase() + s.slice(1), con = (v) => v.map((k) => POR[k].pl.toLowerCase());
/** El nombre de un pueblo por su id; `medio` lo pone en el medio de una frase: «las ruinas». */
export const puebloDe = (P, mapa, id, medio = false) => { const n = mapa.pueblos?.[P.pueblos?.indexOf(id)]?.n ?? 'Un pueblo'; return medio ? baja(n) : n; };
/** «La granja quedó de nadie», «Las ruinas quedaron de nadie» */
export const deNadie = (n) => `${n[0].toUpperCase()}${n.slice(1)} ${/^[lL][ao]s /.test(n) ? 'quedaron' : 'quedó'} de nadie`;
/** Lo que hay cerca de un punto, para decir qué están atacando: el edificio propio más cercano. */
export function cualEs(P, mapa, b, x, z) {
  let m = -1, d = 30 * 30; for (const i of P.edis?.[b] ?? []) { const e = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (e < d) { d = e; m = i; } }
  if (m < 0) return 'la base'; const k = TIPOS[P.tipo[m]]; return k === 'pueblo' ? puebloDe(P, mapa, m, true) : `tu ${fichaDe(P.conLey ? P.bandos[b]?.fac : undefined, P.tipo[m]).n}`;
}
/** La cuenta de tener todos los pueblos: quién los tiene, cuántos son y cuánto falta, o null. */
export function dominio(P) {
  if (!P.pueblos?.length || P.fin) return null; const de = [0, 1].find((b) => P.pueblos.every((i) => P.bando[i] === b)); if (de == null) return null;
  const son = P.pueblos.length; return P.t < DOMINIO.desde && !(P.eco[de].dom > 0) ? { de, son, antes: DOMINIO.desde - P.t } : { de, son, falta: Math.max(0, DOMINIO.aguante - P.eco[de].dom) };
}
export const textoDominio = (d) => (d.antes ? (d.de === 0 ? `Tenés los ${letras(d.son)} pueblos. Desde los ${mmss(DOMINIO.desde)}, si los aguantás ${mmss(DOMINIO.aguante)} seguidos, ganás` : `Tienen los ${letras(d.son)} pueblos. Desde los ${mmss(DOMINIO.desde)}, si los aguantan ${mmss(DOMINIO.aguante)} seguidos, perdés`) : d.de === 0 ? `Tenés los ${letras(d.son)} pueblos: ganás en ${mmss(d.falta)}` : `Tienen los ${letras(d.son)} pueblos. Recuperá uno o perdés en ${mmss(d.falta)}`);
/** Al otro le queda igual de cerca, o más: también lo quiere, y el que llega solo se encuentra con alguien. A esos conviene ir de a dos; al de tu lado, con uno alcanza. */
export const deADos = (P, b, id) => { const d = (q) => Math.hypot(P.x[id] - P.mapa.bases[q].x, P.z[id] - P.mapa.bases[q].z); return d(1 - b) < 1.5 * d(b); };
/** Cuánto falta para que se puedan tomar los vacíos: «en 1:45», o '' si ya se puede. */
export const abrenEn = (P) => (P.t < PUEBLO.abre ? `en ${mmss(Math.ceil(PUEBLO.abre - P.t))}` : '');
/** Cómo se queda con un pueblo. Vacío, con uno solo alcanza, pero recién cuando se abren: antes, pararse al lado no sirve de nada (`t`: la hora). `dos`: es de los que el otro también quiere (`deADos`). `isla`: quedó del otro lado del agua: `true` si ese bando todavía no sabe cruzar (hace falta un Astillero; lo que vuela llega igual), 'cruza' si ya sabe. Ajeno, hay que tirarle con algo que le haga mella: ocho fusileros solos se mueren antes de rendirlo. */
export const comoSeToma = (bando, t = Infinity, dos = false, isla = false) => (isla ? `Del otro lado del agua${isla === 'cruza' ? ': tu tropa cruza sola' : `: hacé un ${EDI.astillero.n} y tu tropa cruza sola`}. ${bando !== 2 ? comoSeToma(bando) : `${t < PUEBLO.abre ? `Se abre ${abrenEn({ t })}, y ahí s` : 'S'}e toma con uno de tu tropa parado al lado ${PUEBLO.toma}\u00a0s, sin enemigos cerca`}${isla === 'cruza' ? '' : `. Las ${POR.nav.pl} llegan volando`}` : bando === 2 ? `${t < PUEBLO.abre ? `Se abre ${abrenEn({ t })}. Ahí se toma` : 'Se toma'} con uno${dos ? '' : ' solo'} de tu tropa parado al lado ${PUEBLO.toma}\u00a0s, sin enemigos cerca${dos ? '. Andá de a dos: el otro también lo quiere' : ''}` : `Tirale${RINDEN.length ? ` con ${con(RINDEN).join(' o ')}` : ''} hasta que se rinda${FLOJOS.length && RINDEN.length ? `. Los ${lista(con(FLOJOS))} casi no le hacen nada` : ''}`);

/* ---------- a quién se le puede tirar */
/** De los que se mandan a atacar a `blanco`, a cuáles no les entra ni un tiro: { nada: sus tipos, todos: si no le pega ninguno }, o null si le pegan todos. Los obreros no cuentan. */
export function noLePegan(P, ids, blanco) {
  const u = P.tipo[blanco], v = [...ids].map((i) => P.tipo[i]).filter((t) => F.arma[t]), no = v.filter((t) => !F.contra[t][u]); return no.length ? { nada: [...new Set(no)].map((t) => TIPOS[t]), todos: no.length === v.length } : null;
}
/** Dicho antes de mandar: a una nave no le tira cualquiera. Los que no le pegan van igual hasta ahí, peleando con lo que se cruce. */
export function noAlcanza(P, ids, blanco) {
  const q = noLePegan(P, ids, blanco); if (!q) return ''; const u = P.tipo[blanco], a = `Con ${lista(con(q.nada))} no le hacés nada a ${FICHA[u].f ? 'una' : 'un'} ${FICHA[u].n}`;
  if (q.todos && P.modo === 'base' && q.nada.length === 1 && q.nada[0] === 'at' && F.contra[TIPOS.indexOf('aer')][u] > 0) return `${a}: volvelos ${POR.aer.pl}, uno por uno`;
  return q.todos ? `${a}. Le pegan los ${lista(con(Object.keys(UNI).filter((k) => UNI[k].et < 9 && k !== TIPOS[u] && F.contra[TIPOS.indexOf(k)][u] > 0)))}` : `${a}: le tiran sólo los demás`;
}
/** Le pegan, pero contra algo que no se mueve es gastar gente: todos los que van son de los que casi no le hacen nada. '' si va alguno que sirva. */
export function flojos(P, ids, blanco) {
  const a = TIPOS[P.tipo[blanco]]; if (!F.edif[P.tipo[blanco]]) return ''; const v = [...new Set([...ids].map((i) => TIPOS[P.tipo[i]]))].filter((k) => F.contra[TIPOS.indexOf(k)]?.[P.tipo[blanco]] > 0 && F.arma[TIPOS.indexOf(k)]); if (!v.length || v.some((k) => !FLOJO(k, a))) return ''; const w = voltean(a);
  return `Los ${lista(con(v))} casi no le hacen nada a ${POR[a].f ? 'una' : 'un'} ${POR[a].n}${w.length ? `: llevá ${con(w).join(' o ')}` : ''}`;
}
/** Lo que tiran las defensas y los Centros de `b` alrededor de un punto, en la misma cuenta que `P.fuerza` hace con la tropa. Es la que saca la computadora antes de salir (nucleo/estratega.js, muro). */
export const muro = (P, b, x, z, R) => P.edis[b].reduce((v, e) => { const t = P.tipo[e]; return !F.peso[t] || P.obra[e] < 1 || Math.hypot(P.x[e] - x, P.z[e] - z) > R ? v : v + F.peso[t] * (TIPOS[t] === 'centro' ? CRECE.peso[P.eco[b].et - 1] : 1) * (0.4 + (0.6 * P.hp[e]) / P.hpMax[e]); }, 0);
export { DOMINIO, UNIDADES, pc };
