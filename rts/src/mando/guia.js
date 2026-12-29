/**
 * Guía de los primeros minutos: siete pasos que se tachan solos, en el orden en que conviene jugar. Se puede cerrar por esta partida; una vez hecha entera no vuelve más.
 * Enseña a crecer, que es de lo que se trata: el Centro no para nunca de sacar obreros, el Depósito va pegado al campo porque caminar es lo que más tiempo se lleva, y un soldado solo alcanza para cada pueblo vacío.
 * El Centro va primero porque cada segundo que está parado es un obrero que falta después. El de la chatarra pide más de los que ya hay al arrancar: lo que sale del Centro va solo al trigal, y sin eso no se levanta nada.
 * No frena nada ni tapa el campo: es una lista en una esquina, y cada paso, si se toca, lleva a donde se hace.
 *
 * Se explica un paso por vez, el primero que esté sin hacer, sin empezar y que ya se pueda. Los que están en marcha (el Centro sacando, la obra levantándose) no se quedan con la explicación:
 * el de los obreros dura tres minutos, y mientras tanto hay que saber cómo sigue. Al que le falta plata se lo saltea si hay otro que se pueda hacer ya; si no hay, dice cuánto falta y para cuándo:
 * juntar es lento, y el que espera sin saber qué espera cree que hizo algo mal. Cuando no queda más que esperar, dice qué se espera.
 */
import { icono } from './iconos.js';
import { TIPOS, EDI, ETAPAS, POR, PUEBLO, teclaDe, mmss, pc } from './fichas.js';
import { comoSeToma, cuantosObreros, acorta, traba, CAMPO } from './razones.js';
import { OBREROS } from '../nucleo/datos.js';
import { di } from './dedos.js';

/** A cuántos obreros hay que llegar: el doble que al empezar. Sin parar se llega cerca de los tres minutos, y es con lo que anda la computadora a esa hora. */
export const META = OBREROS * 2, PUEBLOS = 2;
const AFLOJA = 10;                                    // segundos con menos gente que ésa para destildarlo: el que mandó uno a levantar algo y vuelve no lo ve parpadear
/** Cuántos en los fierros para empezar: la mitad de los que hay al minuto, que es como reparte la computadora. La partida arranca con dos ahí y todo lo que sale va al trigal. */
export const FIERROS = 4;
const de = (P, b, k) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k), hay = (P, b, k) => de(P, b, k).some((i) => P.obra[i] >= 1), encola = (P, b, k) => P.edis[b].some((i) => P.cola[i]?.some((c) => c.k === k)), mios = (P, b) => P.pueblos.filter((i) => P.bando[i] === b).length;
const enFierros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === 'h') n++; } return n; };
const cerca = (P, b, L) => { const c = P.mapa.bases[b]; let m = null, d = Infinity; for (const f of L) { const e = Math.hypot(f.x - c.x, f.z - c.z); if (e < d) { d = e; m = f; } } return m; }, aqui = (h, p) => { if (p) h.camara.va(p.x, p.z); };
/** Cuántos de los propios están al lado de un pueblo vacío, o yendo. */
const yendo = (P, b) => { const v = P.pueblos.filter((p) => P.bando[p] === 2); return v.filter((p) => { for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] === 'obr') continue; if (Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)) return true; } return false; }).length; };
/** Dónde poner el primer Depósito: donde más caminan los que ya trabajan o, si no hay lugar, los fierros. */
const alCampo = (P) => acorta(P, 0) ?? cerca(P, 0, P.campos.filter((f) => f.k === 'h' && f.q > 0)), obra = (k) => ({ q: 'construir', tipo: k }), abierto = (P) => P.t >= PUEBLO.abre, tropa = (P) => { let n = 0; for (let a = 0; a < P.cuantas[0]; a++) n += TIPOS[P.tipo[P.lista[0][a]]] !== 'obr'; return n; };
/** k clave · t qué hacer · c cómo · antes: el paso sin el que éste no se puede · que: lo que se encarga o se levanta, para saber si alcanza la plata · listo si ya está · lleva cuánto va de cuánto · anda si ya está en marcha · en qué se espera entonces · sigue: no alcanza con haberlo hecho, tiene que seguir así · va a dónde lleva tocarlo */
export const PASOS = [
  { k: 'obreros', que: { q: 'producir', k: 'obr' }, t: 'Sacá obreros', c: () => `${di(`<kbd>C</kbd> elige tu ${EDI.centro.n} y <kbd>${teclaDe('obr')}</kbd> encarga uno`, `Tocá tu ${EDI.centro.n} y después «${POR.obr.n}»`)}. Que no pare nunca.`, listo: (P, b) => cuantosObreros(P, b) >= META, lleva: (P, b) => [Math.min(META, cuantosObreros(P, b)), META], anda: (P, b) => encola(P, b, 'obr'), en: () => `Van saliendo. Si la cola se vacía, encargá más.`, va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
  { k: 'vivienda', que: obra('vivienda'), t: `Levantá una ${EDI.vivienda.n}`, c: () => `Da lugar para ${EDI.vivienda.pob} más. Sin lugar no sale nadie.`, listo: (P, b) => hay(P, b, 'vivienda'), anda: (P, b) => de(P, b, 'vivienda').length > 0, en: () => 'La están levantando. Con dos obreros va más rápido.', va: (h) => h.entrada.accion('construir') },
  { k: 'cuartel', que: obra('cuartel'), t: `Levantá un ${EDI.cuartel.n}`, c: () => 'De ahí sale la tropa de a pie.', listo: (P, b) => hay(P, b, 'cuartel'), anda: (P, b) => de(P, b, 'cuartel').length > 0, en: () => 'Lo están levantando. Con dos obreros va más rápido.', va: (h) => h.entrada.accion('construir') },
  { k: 'fierros', t: 'Juntá chatarra', c: () => `Con eso se levanta todo. Que sean ${FIERROS} obreros: ${di('clic en uno y clic derecho en', 'tocá uno y después')} los fierros.`, listo: (P, b) => enFierros(P, b) >= FIERROS, lleva: (P, b) => [enFierros(P, b), FIERROS], sigue: true, va: (h) => aqui(h, cerca(h.P, 0, h.P.campos.filter((f) => f.k === 'h' && f.q > 0))) },
  { k: 'deposito', que: obra('deposito'), t: `Arrimá un ${EDI.deposito.n} a un campo`, c: (P) => { const o = acorta(P, 0); return o ? `Al lado ${CAMPO[o.c.clase].del}: hoy caminan ${Math.round(o.d)}\u00a0m con cada carga, y así van a juntar ${pc(o.mas)} más.` : 'Ahí descargan: cuanto menos caminan, más juntan.'; }, listo: (P, b) => hay(P, b, 'deposito'), anda: (P, b) => de(P, b, 'deposito').length > 0, en: () => 'Lo están levantando. Con dos obreros va más rápido.', va: (h) => { aqui(h, alCampo(h.P)); h.entrada.accion('construir'); } },
  { k: 'pueblo', antes: 'cuartel', t: 'Tomá dos pueblos', c: (P) => (!P.pueblos.some((i) => P.bando[i] === 2) ? `Ya no queda ninguno vacío. ${comoSeToma(1)}.` : abierto(P) ? `Sacá ${POR.fus.pl.toLowerCase()} del ${EDI.cuartel.n} y mandá uno solo a cada pueblo vacío: con uno alcanza, y el que llega primero se lo queda.` : `Se abren a los ${mmss(PUEBLO.abre)}. ${tropa(P) < PUEBLOS ? `Andá sacando dos ${POR.fus.pl.toLowerCase()} del ${EDI.cuartel.n}, y dejá` : 'Dejá'} uno parado al lado de cada pueblo.`), listo: (P, b) => mios(P, b) >= PUEBLOS, lleva: (P, b) => [mios(P, b), PUEBLOS], anda: (P, b) => mios(P, b) + yendo(P, b) >= PUEBLOS, en: (P) => (abierto(P) ? `Van en camino. Al llegar, ${PUEBLO.toma} segundos parados y es tuyo.` : `Van en camino. Que esperen al lado: a los ${mmss(PUEBLO.abre)} se abren, y en ${PUEBLO.toma} segundos son tuyos.`), va: (h) => aqui(h, cerca(h.P, 0, h.P.pueblos.filter((i) => h.P.bando[i] === (h.P.pueblos.some((q) => h.P.bando[q] === 2) ? 2 : 1)).map((i) => ({ x: h.P.x[i], z: h.P.z[i] })))) },
  { k: 'etapa', que: { q: 'producir', k: 'etapa' }, antes: 'obreros', t: `Pasá a ${ETAPAS[2].n}`, c: () => `Se encarga en el ${EDI.centro.n}${di(`, con <kbd>${teclaDe('etapa')}</kbd>`, '')}. Abre ${POR.tan.pl.toLowerCase()}, un segundo ${EDI.centro.n} y mejoras.`, listo: (P, b) => P.eco[b].et >= 2, anda: (P, b) => encola(P, b, 'etapa'), en: (P) => (P.edis[0].some((i) => P.cola[i]?.[0]?.k === 'etapa' && P.cola[i][0].va) ? `Ya está en marcha. Mientras tanto, ese ${EDI.centro.n} no saca obreros.` : `Encargada: arranca cuando el ${EDI.centro.n} termine lo que tiene adelante en la cola.`), va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
];
/** Lo que le falta a un paso para poder encargarlo, si es sólo plata: la frase, o ''. */
export const leFalta = (P, p) => { const t = p.que && traba(P, 0, p.que); return t?.clave === 'plata' ? t.largo : ''; };

export class Guia {
  constructor(hud, e, alTerminar) { Object.assign(this, { hud, e, alTerminar }); this.hechos = new Set(); this.flojo = new Map(); this.t = 0; this.chau = 0; this.toca = null; e.hidden = false; e.classList.remove('lista'); this._arma(); }
  _arma() { this.e.innerHTML = `<header><b>Para arrancar</b><button type="button" class="x" data-a="guia" aria-label="Cerrar la guía">${icono('cierra')}</button></header><ol>${PASOS.map((p) => `<li><button type="button" data-paso="${p.k}"><i>${icono('llega')}</i><span>${p.t}${p.lleva ? ' <em></em>' : ''}</span><small></small></button></li>`).join('')}</ol>`; }
  va(k) { PASOS.find((p) => p.k === k)?.va(this.hud); }
  /** El paso `k` todavía está por hacerse, ni siquiera empezado: mientras la guía lo diga, un consejo no lo repite. */
  falta(k) { return !this.cerrada && !this.hechos.has(k) && !PASOS.find((p) => p.k === k)?.anda?.(this.hud.P, 0); }
  actualiza(dt) {
    if (this.chau && (this.chau -= dt) <= 0) return this.cierra(); if ((this.t -= dt) > 0) return; this.t = 0.5; const P = this.hud.P; let toca = null, espera = null, corto = null;
    for (const p of PASOS) { const ya = p.listo(P, 0, this); if (ya) { this.hechos.add(p.k); this.flojo.delete(p.k); } else if (p.sigue && this.hechos.has(p.k)) { const t = this.flojo.get(p.k) ?? P.t; this.flojo.set(p.k, t); if (P.t - t >= AFLOJA) this.hechos.delete(p.k); } if (toca || this.hechos.has(p.k)) continue; if (p.anda?.(P, 0)) espera ??= p; else if (!p.antes || this.hechos.has(p.antes)) { if (leFalta(P, p)) corto ??= p; else toca = p; } }
    const explica = toca ? toca.c(P) : corto ? `${corto.c(P)} <u>${leFalta(P, corto)}.</u>` : espera ? espera.en(P) : ''; toca ??= corto ?? espera; this.toca = toca?.k ?? null;
    const lleva = PASOS.map((p) => (p.lleva && !this.hechos.has(p.k) ? p.lleva(P, 0).join(' de ') : '')), c = [...this.hechos].join() + this.toca + lleva.join() + explica; if (c === this.hecho) return; this.hecho = c;
    PASOS.forEach((p, n) => { const e = this.e.querySelector(`[data-paso=${p.k}]`), em = e.querySelector('em'); e.classList.toggle('ya', this.hechos.has(p.k)); e.classList.toggle('toca', p === toca); if (em) em.textContent = lleva[n]; if (p === toca) e.querySelector('small').innerHTML = explica; });
    if (!toca && !this.chau) { this.chau = 9; this.e.classList.add('lista'); this.e.querySelector('header b').textContent = `Listo. Y que el ${EDI.centro.n} no pare de sacar obreros`; this.alTerminar(); }
  }
  cierra() { this.e.hidden = true; this.cerrada = true; }
}
