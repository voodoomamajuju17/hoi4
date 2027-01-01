/**
 * Guía de los primeros minutos: siete pasos que se tachan solos, en el orden en que conviene jugar. Se puede cerrar por esta partida; una vez que se llegó a la Villa no vuelve más.
 * Enseña a crecer, que es de lo que se trata: el Centro no para nunca de sacar obreros, el Depósito va pegado al campo porque caminar es lo que más tiempo se lleva, y a los pueblos vacíos no hace falta mandar a todos.
 * Se despide sola al llegar a la Villa, que es donde termina el arranque, o a los diez minutos (`DURA`), y con la campana sonando o la base golpeada no vuelve para atrás: en medio de un ataque pedía juntar chatarra otra vez.
 * El Centro va primero porque cada segundo que está parado es un obrero que falta después. El de la chatarra le sigue por dos cosas: lo que sale del Centro va solo al trigal, y sin eso no se levanta nada;
 * y el primer obrero tarda en salir, así que en ese rato hay algo para hacer: encargar, mandar gente a los fierros y elegir dónde va la Vivienda.
 * No frena nada ni tapa el campo: es una lista en una esquina, y cada paso, si se toca, lleva a donde se hace.
 *
 * Se explica un paso por vez, el primero que esté sin hacer, sin empezar y que ya se pueda. Los que están en marcha (el Centro sacando, la obra levantándose) no se quedan con la explicación:
 * el de los obreros dura tres minutos, y mientras tanto hay que saber cómo sigue. Al que le falta plata se lo saltea si hay otro que se pueda hacer ya; si no hay, dice cuánto falta y para cuándo:
 * juntar es lento, y el que espera sin saber qué espera cree que hizo algo mal. Cuando no queda más que esperar, dice qué se espera.
 *
 * Donde hay mar (El Estrecho) son tres más, al final (`pasosDe`): el Astillero, los pesqueros y cruzar al pueblo del otro lado del agua. El Astillero se pide a la hora a la que lo levanta la computadora (`MAR0`), que es después de la Villa:
 * por eso ahí la guía no se despide al llegar a la Villa sino cuando termina con el mar (o a los diez minutos), y mientras espera esa hora lo dice. En un mapa seco la lista y la despedida son las de siempre.
 *
 * Con las reglas de cada facción (`P.conLey`) los números, los nombres y lo que hace mejor salen de su ley, y el paso que esa facción no tiene (`si`) no está.
 */
import { icono } from './iconos.js';
import { TIPOS, UNI, EDI, ETAPAS, POR, PUEBLO, teclaDe, cosaDe, propio, lista, letras, pc, mmss } from './fichas.js';
import { comoSeToma, deADos, abrenEn, puebloDe, cuantosObreros, acorta, traba, CAMPO } from './razones.js';
import { tiene, haceObreros, tomaIgual, comoToma, lo, una, otra, la, suyo, teclaEn } from './ley.js';
import { que } from './ventaja.js';
import { MANERA } from '../nucleo/estratega.js';
import { QUIERE } from '../nucleo/agua/flota.js';
import { alOtroLado } from './ley.js';
import { di } from './dedos.js';

/** Con cuántos obreros anda la computadora en Normal: `META`, al pasar a la Villa, cerca de los cinco minutos; `HASTA`, los que quiere tener cuando ya creció. Son los que se le piden a la persona, acá y en los consejos. */
export const META = MANERA.normal.et[0] + 1, HASTA = MANERA.normal.obr[2], PUEBLOS = 2;
/** Desde cuándo se pide el Depósito, en segundos: antes, la chatarra del arranque es para la Vivienda, el Cuartel y los primeros fusileros, que tienen que estar cuando se abran los pueblos. La computadora lo levanta a esa misma hora. */
export const ARRIMA = 120;
/** A los cuántos segundos se va sola, esté como esté: para entonces lo que falta lo dicen los consejos, que miran cómo viene la partida. */
export const DURA = 600;
const AFLOJA = 10;                                    // segundos con menos gente que ésa para destildarlo: el que mandó uno a levantar algo y vuelve no lo ve parpadear
/** Cuántos en los fierros para empezar: la mitad de los que hay al minuto, que es como reparte la computadora. La partida arranca con dos ahí y todo lo que sale va al trigal. */
export const FIERROS = 4;
/** No entra nadie más, y si alguien ya está levantando dónde meterlos. */
const lleno = (P, b) => P.eco[b].pob >= P.eco[b].cupo, agranda = (P, b) => P.edis[b].some((i) => P.obra[i] < 1 && EDI[TIPOS[P.tipo[i]]].pob);
/** Lo que le falta al que está saliendo del Centro, en segundos, o null si no hay ninguno saliendo. */
const falta = (P, b) => { const q = P.edis[b].map((i) => P.cola[i]?.[0]).find((q) => q?.va && q.k === 'obr'); return q ? Math.max(1, Math.ceil(q.T - q.t)) : null; };
const de = (P, b, k) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k), hay = (P, b, k) => de(P, b, k).some((i) => P.obra[i] >= 1), encola = (P, b, k) => P.edis[b].some((i) => P.cola[i]?.some((c) => c.k === k)), mios = (P, b) => P.pueblos.filter((i) => P.bando[i] === b).length;
const enFierros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === 'h') n++; } return n; };
/** Alguno está levantando algo: el que salió de los fierros para eso vuelve solo, y pedir otro en su lugar los llenaba. */
const levantan = (P, b) => { for (let a = 0; a < P.cuantas[b]; a++) if (P.oficio[P.lista[b][a]] === 2) return true; return false; };
/** Suena la campana, o le están pegando a un obrero o a la base: los que no están en los fierros están a resguardo, no de vagos. Mientras dure no se destilda nada. */
const alarma = (P, b) => { if (P.eco[b].campana) return true; const g = (i) => P.t - P.golpeT[i] < AFLOJA; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 3 || (TIPOS[P.tipo[i]] === 'obr' && g(i))) return true; } return P.edis[b].some((i) => TIPOS[P.tipo[i]] !== 'pueblo' && P.obra[i] > 0 && g(i)); };
const cerca = (P, b, L) => { const c = P.mapa.bases[b]; let m = null, d = Infinity; for (const f of L) { const e = Math.hypot(f.x - c.x, f.z - c.z); if (e < d) { d = e; m = f; } } return m; }, aqui = (h, p) => { if (p) h.camara.va(p.x, p.z); };
/** Cuántos de los propios están al lado de un pueblo vacío, o yendo. */
const yendo = (P, b) => { const v = P.pueblos.filter((p) => P.bando[p] === 2); return v.filter((p) => { for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] === 'obr' || UNI[TIPOS[P.tipo[i]]]?.mar) continue; if (Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)) return true; } return false; }).length; };
/** Dónde poner el primer Depósito: donde más caminan los que ya trabajan o, si no hay lugar, los fierros. */
const alCampo = (P) => acorta(P, 0) ?? cerca(P, 0, P.campos.filter((f) => f.k === 'h' && f.q > 0)), obra = (k) => ({ q: 'construir', tipo: k }), abierto = (P) => P.t >= PUEBLO.abre, tropa = (P) => { let n = 0; for (let a = 0; a < P.cuantas[0]; a++) { const k = TIPOS[P.tipo[P.lista[0][a]]]; n += k !== 'obr' && !UNI[k]?.mar; } return n; };   // un pesquero no es tropa
/** Los pueblos vacíos a los que se llega: al que quedó del otro lado del agua (El faro, en El Estrecho) la guía no manda a nadie hasta que haya un Astillero, que es cuando la tropa cruza. */
const libres = (P) => P.pueblos.filter((p) => P.bando[p] === 2 && alOtroLado(P, 0, p) !== true);
/** A cuál uno y a cuáles dos: «uno a la granja y de a dos a los del medio». Con uno alcanza para el que le queda lejos al otro. */
const aCuales = (P) => { const v = libres(P), sola = v.filter((p) => !deADos(P, 0, p)), medio = v.length > sola.length; return [sola.length && `uno a ${lista(sola.map((p) => puebloDe(P, P.mapa, p, true)))}`.replace(' a el ', ' al '), medio && (sola.length ? 'de a dos a los del medio' : 'de a dos, que el otro también los quiere')].filter(Boolean).join(' y '); };
/** Con cuántos fusileros se toman dos: uno al de este lado, que está lejos del otro, y dos a uno del medio. */
const PARA = 1 + PUEBLOS, vacios = (P) => libres(P).length > 0;
/** Cómo le dice su facción a ese edificio, adelante de lo que se explica; en el juego de siempre, nada. */
const dicen = (P, b, k) => { const n = P.conLey && propio(P.bandos[b].fac, k); return n ? `${n}. ` : ''; };
/** Nadie la levanta a mano, si a esa facción le caen hechas; o la están levantando. */
const levantando = (k) => (P, b = 0) => `${lo(P, b, k).f ? 'La' : 'Lo'} están levantando. Con dos obreros va más rápido.`;
/** La unidad que sólo tiene esa facción, si es de las que abre la Villa: «el Kiboko». */
const deElla = (P, b) => (P.conLey ? Object.keys(P.ley[b].suyas).filter((k) => UNI[k] && tiene(P, b, k) && P.ley[b].cosa(P, b, k).et === 2).map((k) => la(P, b, k)) : []);
/** Lo que abre la Villa que más cambia la partida, con lo que esa facción hace mejor. */
const abreVilla = (P, b) => { const ya = (k) => (P.conLey ? tiene(P, b, k) && P.ley[b].cosa(P, b, k).et === 2 : k === 'tan'); return lista([...['tan', 'nav'].filter(ya).map((k) => POR[k].pl.toLowerCase() + que(P, b, k)), ...deElla(P, b), tiene(P, b, 'centro') && `un segundo ${EDI.centro.n}`, 'mejoras'].filter(Boolean)); };
/** k clave · si: esa facción lo tiene · nom: el título, si ella le dice de otra manera · t qué hacer · c cómo · antes: el paso sin el que éste no se puede · desde: antes de esa hora no se pide · que: lo que se encarga o se levanta, para saber si alcanza la plata · listo si ya está · lleva cuánto va de cuánto · anda si ya está en marcha · en qué se espera entonces · sigue: no alcanza con haberlo hecho, tiene que seguir así · fuera: ya no se puede hacer, y se dice eso en vez de pedirlo · va a dónde lleva tocarlo */
export const PASOS = [
  { k: 'obreros', si: haceObreros, que: { q: 'producir', k: 'obr' }, t: 'Sacá obreros', c: (P, b = 0) => `${di(`<kbd>C</kbd> elige tu ${EDI.centro.n} y <kbd>${teclaDe('obr')}</kbd> encarga uno`, `Tocá tu ${EDI.centro.n} y después «${POR.obr.n}»`)}. ${lleno(P, b) ? `Antes, ${otra(P, b, 'vivienda')}: no queda lugar.` : `Sale uno cada ${Math.round(P.tarda(b, 'obr'))}\u00a0s: encargá dos o tres, que no pare nunca.`}`, listo: (P, b) => cuantosObreros(P, b) >= META, lleva: (P, b) => [Math.min(META, cuantosObreros(P, b)), META], anda: (P, b) => encola(P, b, 'obr') || (lleno(P, b) && agranda(P, b)), en: (P, b = 0) => { const s = falta(P, b); return s ? `Van saliendo: el que sigue, en ${s}\u00a0s. Si la cola se vacía, encargá más.` : lleno(P, b) ? `Esperan lugar. ${agranda(P, b) ? `Con ${la(P, b, 'vivienda')} siguen saliendo` : `Levantá ${otra(P, b, 'vivienda')}`}.` : 'En la cola hay algo antes. Después siguen los obreros.'; }, va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
  { k: 'fierros', t: 'Juntá chatarra', c: () => `Con eso se levanta todo. Que sean ${FIERROS} obreros: ${di('clic en uno y clic derecho en', 'tocá uno y después')} los fierros.`, listo: (P, b) => enFierros(P, b) >= FIERROS, lleva: (P, b) => [enFierros(P, b), FIERROS], sigue: true, va: (h) => aqui(h, cerca(h.P, 0, h.P.campos.filter((f) => f.k === 'h' && f.q > 0))) },
  { k: 'vivienda', que: obra('vivienda'), t: `Levantá una ${EDI.vivienda.n}`, si: (P, b) => tiene(P, b, 'vivienda'), nom: (P, b) => `Levantá ${una(P, b, 'vivienda')}`, c: (P, b = 0) => (P.conLey && cosaDe(P.bandos[b].fac, 'vivienda')?.mas) || `Da lugar para ${EDI.vivienda.pob} más, y hoy ${lleno(P, b) ? 'no queda' : `quedan ${P.eco[b].cupo - P.eco[b].pob}`}. Cuando se llena, no sale nadie.`, listo: (P, b) => hay(P, b, 'vivienda'), anda: (P, b) => de(P, b, 'vivienda').length > 0, en: levantando('vivienda'), va: (h) => h.entrada.accion('construir') },
  { k: 'cuartel', que: obra('cuartel'), t: `Levantá un ${EDI.cuartel.n}`, si: (P, b) => tiene(P, b, 'cuartel'), c: (P, b = 0) => `${dicen(P, b, 'cuartel')}De ahí sale la tropa de a pie${que(P, b, 'fus', false)}${P.t < PUEBLO.abre && tomaIgual(P, b) ? `, y con ella se toman los pueblos. Se abren ${abrenEn(P)}: con ${PARA} ${POR.fus.pl.toLowerCase()} para entonces, dos son tuyos` : ''}.`, listo: (P, b) => hay(P, b, 'cuartel'), anda: (P, b) => de(P, b, 'cuartel').length > 0, en: levantando('cuartel'), va: (h) => h.entrada.accion('construir') },
  { k: 'pueblo', antes: 'cuartel', t: `Tomá ${letras(PUEBLOS)} pueblos`, c: (P, b = 0) => (vacios(P) && !tomaIgual(P, b) ? `${comoToma(P, b, libres(P)[0])}.` : !vacios(P) ? `Ya no queda ninguno vacío. ${comoSeToma(1)}.` : abierto(P) ? `${tropa(P) ? 'Mandá' : `Sacá ${POR.fus.pl.toLowerCase()} del ${EDI.cuartel.n} y mandá`} ${aCuales(P)}. Parados ahí ${PUEBLO.toma}\u00a0s, es tuyo.` : `Se abren ${abrenEn(P)}. ${tropa(P) < PARA ? `Para entonces, ${PARA} ${POR.fus.pl.toLowerCase()} del ${EDI.cuartel.n}: ` : 'Que esperen ahí: '}${aCuales(P)}.`), fuera: (P, b) => (abierto(P) && !vacios(P) && mios(P, b) < PUEBLOS ? 'Los pueblos ya tienen dueño: se sacan a tiros, más adelante' : ''), listo: (P, b) => mios(P, b) >= PUEBLOS, lleva: (P, b) => [mios(P, b), PUEBLOS], anda: (P, b) => mios(P, b) + yendo(P, b) >= PUEBLOS, en: (P, b = 0) => (!tomaIgual(P, b) ? 'Van en camino.' : abierto(P) ? `Van en camino. Al llegar, ${PUEBLO.toma} segundos parados y es tuyo.` : `Que esperen al lado. Se abren ${abrenEn(P)}, y en ${PUEBLO.toma} segundos son tuyos.`), va: (h) => aqui(h, cerca(h.P, 0, (vacios(h.P) ? libres(h.P) : h.P.pueblos.filter((i) => h.P.bando[i] === 1)).map((i) => ({ x: h.P.x[i], z: h.P.z[i] })))) },
  { k: 'deposito', antes: 'cuartel', desde: ARRIMA, si: (P, b) => tiene(P, b, 'deposito'), que: obra('deposito'), t: `Arrimá un ${EDI.deposito.n} a un campo`, c: (P) => { const o = acorta(P, 0); return o ? `Al lado ${CAMPO[o.c.clase].del}: hoy caminan ${Math.round(o.d)}\u00a0m con cada carga, y así van a juntar ${pc(o.mas)} más.` : 'Ahí descargan: cuanto menos caminan, más juntan.'; }, listo: (P, b) => hay(P, b, 'deposito'), anda: (P, b) => de(P, b, 'deposito').length > 0, en: levantando('deposito'), va: (h) => { aqui(h, alCampo(h.P)); h.entrada.accion('construir'); } },
  { k: 'etapa', que: { q: 'producir', k: 'etapa' }, antes: 'obreros', t: `Pasá a ${ETAPAS[2].n}`, c: (P, b = 0) => `Se encarga en el ${EDI.centro.n}${di(`, con <kbd>${teclaEn(P, b, 'etapa')}</kbd>`, '')}. Abre ${abreVilla(P, b)}.${haceObreros(P, b) ? ' Mientras tanto no salen obreros.' : ''}`, listo: (P, b) => P.eco[b].et >= 2, anda: (P, b) => encola(P, b, 'etapa'), en: (P) => (P.edis[0].some((i) => P.cola[i]?.[0]?.k === 'etapa' && P.cola[i][0].va) ? `Ya está en marcha.${haceObreros(P, 0) ? ` Mientras tanto, ese ${EDI.centro.n} no saca obreros.` : ''}` : `Encargada: arranca cuando el ${EDI.centro.n} termine lo que tiene adelante en la cola.`), va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
];
/** Desde cuándo se pide el Astillero y cuántos pesqueros: la hora a la que lo levanta la computadora en Normal (medida: antes, esa chatarra son los fusileros con los que se ganan los pueblos), y los que encarga de entrada (`QUIERE`, en nucleo/agua/flota.js). */
export const MAR0 = QUIERE[2].mar0, BOTES = QUIERE[2].pesqYa;
const botes = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) n += TIPOS[P.tipo[P.lista[b][a]]] === 'pesq'; return n; }, enCola = (P, b, k) => P.edis[b].reduce((n, i) => n + (P.cola[i]?.filter((c) => c.k === k).length ?? 0), 0);
/** Los pueblos del otro lado del agua, y el que le queda más cerca a la base. */
const enfrente = (P) => P.pueblos.filter((p) => alOtroLado(P, 0, p) !== false), elDeEnfrente = (P) => cerca(P, 0, enfrente(P).map((i) => ({ i, x: P.x[i], z: P.z[i] })));
/** Alguno de la tropa va a flote, o tiene la orden de ir a un pueblo de enfrente. */
const cruzan = (P, b) => { const v = enfrente(P); for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], k = TIPOS[P.tipo[i]]; if (k === 'obr' || UNI[k]?.mar) continue; if (P.flota[i] || v.some((p) => Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6))) return true; } return false; };
/** Los tres del mar (`mar`: no se callan al llegar a la Villa). `cual`: el pueblo de enfrente, con su nombre («el faro»). `pronto`: lo que se dice mientras no es la hora. */
const delMar = (P) => { const f = elDeEnfrente(P), cual = f ? puebloDe(P, P.mapa, f.i, true) : '', al = `a ${cual}`.replace(/^a el /, 'al '), Cual = cual && cual[0].toUpperCase() + cual.slice(1); return [
  { k: 'astillero', mar: 1, antes: 'cuartel', desde: MAR0, pronto: () => `Conviene desde los ${mmss(MAR0)}: antes, esa chatarra rinde más en obreros y en ${POR.fus.pl.toLowerCase()}.`, que: obra('astillero'), t: `Levantá un ${EDI.astillero.n}`, c: () => `Va en la orilla, pegado al agua. De ahí salen los ${POR.pesq.pl.toLowerCase()}, y con él tu tropa cruza el agua sola.`, listo: (P, b) => hay(P, b, 'astillero'), anda: (P, b) => de(P, b, 'astillero').length > 0, en: () => 'Lo están levantando. Con dos obreros va más rápido.', va: (h) => { aqui(h, cerca(h.P, 0, h.P.mares.filter((c) => c.q > 0))); h.entrada.construye('astillero'); } },
  { k: 'pesqueros', mar: 1, antes: 'astillero', que: { q: 'producir', k: 'pesq' }, t: `Sacá ${POR.pesq.pl.toLowerCase()}`, c: () => `${di(`Elegí el ${EDI.astillero.n} y <kbd>${teclaDe('pesq')}</kbd> encarga uno`, `Tocá el ${EDI.astillero.n} y después «${POR.pesq.n}»`)}. Salen a pescar solos y no ocupan lugar: son ${letras(UNI.pesq.tope)} como mucho.`, listo: (P, b) => botes(P, b) >= BOTES, lleva: (P, b) => [Math.min(BOTES, botes(P, b)), BOTES], anda: (P, b) => botes(P, b) + enCola(P, b, 'pesq') >= BOTES, en: () => 'Van saliendo, y se ponen a pescar solos.', va: (h) => { const a = de(h.P, 0, 'astillero')[0]; if (a === undefined) return; h.sel.pon([a]); aqui(h, { x: h.P.x[a], z: h.P.z[a] }); } },
  ...(!f ? [] : [{ k: 'faro', mar: 1, antes: 'astillero', t: `Cruzá ${al}`, c: (P) => `Con el ${EDI.astillero.n}, tu tropa cruza sola: elegila y ${di('clic derecho en', 'tocá')} ${cual}. A flote va despacio y no tira. ${Cual}, tuyo, también recibe la pesca.`, fuera: (P, b) => (enfrente(P).some((p) => P.bando[p] === 2 || P.bando[p] === b) ? '' : `${Cual} ya tiene dueño: se saca a tiros, más adelante`), listo: (P, b) => enfrente(P).some((p) => P.bando[p] === b), anda: (P, b) => cruzan(P, b), en: () => `Van cruzando. Al pisar la otra orilla, ${PUEBLO.toma} segundos parados al lado y es tuyo.`, va: (h) => aqui(h, elDeEnfrente(h.P)) }]),
]; };
/** Los pasos de esta partida: los de siempre y, donde hay mar, los suyos al final. */
export const pasosDe = (P) => (P.mares?.length ? [...PASOS, ...delMar(P)] : PASOS);
/** Lo que le falta a un paso para poder encargarlo, si es sólo plata: la frase, o ''. */
export const leFalta = (P, p) => { const t = p.que && traba(P, 0, p.que); return t?.clave === 'plata' ? t.largo : ''; };

export class Guia {
  constructor(hud, e, alTerminar) { Object.assign(this, { hud, e, alTerminar }); this.pasos = this.L = pasosDe(hud.P).filter((p) => !p.si || p.si(hud.P, 0)); this.hechos = new Set(); this.flojo = new Map(); this.t = 0; this.chau = 0; this.toca = null; e.hidden = false; e.classList.remove('lista'); this._arma(); }
  _arma() { this.e.innerHTML = `<header><b>Para arrancar</b><button type="button" class="x" data-a="guia" aria-label="Cerrar la guía">${icono('cierra')}</button></header><ol>${this.L.map((p) => `<li><button type="button" data-paso="${p.k}"><i>${icono('llega')}</i><span>${this._titulo(p)}${p.lleva ? ' <em></em>' : ''}</span><small></small></button></li>`).join('')}</ol>`; }
  _titulo(p) { return (this.hud.P.conLey && p.nom?.(this.hud.P, 0)) || p.t; }
  va(k) { this.L.find((p) => p.k === k)?.va(this.hud); }
  /** El paso `k` todavía está por hacerse, ni siquiera empezado: mientras la guía lo diga, un consejo no lo repite. */
  falta(k) { const p = this.L.find((p) => p.k === k); return !this.cerrada && !!p && !this.hechos.has(k) && !p.anda?.(this.hud.P, 0); }
  actualiza(dt) {
    const P = this.hud.P; if ((this.chau && (this.chau -= dt) <= 0) || (!this.chau && P.t > DURA)) return this.cierra(); if ((this.t -= dt) > 0) return; this.t = 0.5; const susto = alarma(P, 0), villa = P.eco[0].et > 1; if (villa && !this.hecho) { this.alTerminar(); return this.cierra(); } let toca = null, espera = null, corto = null, pronto = null;
    const PASOS = this.pasos; for (const p of this.L) { const ya = p.listo(P, 0, this); if (ya) { this.hechos.add(p.k); this.flojo.delete(p.k); } else if (susto) this.flojo.delete(p.k); else if (p.sigue && this.hechos.has(p.k) && !levantan(P, 0)) { const t = this.flojo.get(p.k) ?? P.t; this.flojo.set(p.k, t); if (P.t - t >= AFLOJA) this.hechos.delete(p.k); } if (toca || (villa && !p.mar) || this.hechos.has(p.k) || p.fuera?.(P, 0)) continue; if (p.anda?.(P, 0)) espera ??= p; else if ((!p.antes || this.hechos.has(p.antes) || !this.L.some((q) => q.k === p.antes)) && !(P.t < p.desde)) { if (leFalta(P, p)) corto ??= p; else toca = p; } else if (p.pronto && P.t < p.desde) pronto ??= p; }   // lo del mar tiene su hora, que es después de la Villa
    const explica = toca ? toca.c(P, 0) : corto ? `${corto.c(P, 0)} <u>${leFalta(P, corto)}.</u>` : espera ? espera.en(P, 0) : pronto ? pronto.pronto(P) : ''; toca ??= corto ?? espera ?? pronto; this.toca = toca?.k ?? null;
    const fuera = this.L.map((p) => (!this.hechos.has(p.k) && p.fuera?.(P, 0)) || ''), lleva = this.L.map((p, n) => (p.lleva && !this.hechos.has(p.k) && !fuera[n] ? p.lleva(P, 0).join(' de ') : '')), c = [...this.hechos].join() + this.toca + lleva.join() + fuera.join() + explica; if (c === this.hecho) return; this.hecho = c;
    this.L.forEach((p, n) => { const e = this.e.querySelector(`[data-paso=${p.k}]`), em = e.querySelector('em'); e.classList.toggle('ya', this.hechos.has(p.k)); e.classList.toggle('toca', p === toca); if (em) { em.textContent = lleva[n]; const w = e.querySelector('span').firstChild; if (w) w.textContent = `${fuera[n] || this._titulo(p)} `; } if (p === toca) e.querySelector('small').innerHTML = explica; });
    if (!toca && !this.chau) { this.chau = 9; this.e.classList.add('lista'); this.e.querySelector('header b').textContent = haceObreros(P, 0) ? `Listo. Que el ${EDI.centro.n} siga: hasta unos ${HASTA} obreros` : 'Listo'; this.alTerminar(); }
  }
  cierra() { this.e.hidden = true; this.cerrada = true; }
}
