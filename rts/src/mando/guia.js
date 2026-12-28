/**
 * Guía de los primeros minutos: seis pasos que se tachan solos, en cualquier orden. Se puede cerrar por esta partida; una vez hecha entera no vuelve más.
 * Enseña a crecer, que es de lo que se trata: el Centro no para nunca de sacar obreros, y un soldado solo alcanza para cada pueblo vacío.
 * El Centro va primero porque cada segundo que está parado es un obrero que falta después. El de los fierros cuenta los que mandó la persona: la partida ya arranca con algunos ahí.
 * No frena nada ni tapa el campo: es una lista en una esquina, y cada paso, si se toca, lleva a donde se hace.
 *
 * Se explica un paso por vez, el primero que esté sin hacer, sin empezar y que ya se pueda. Los que están en marcha (el Centro sacando, la obra levantándose) no se quedan con la explicación:
 * el de los obreros dura tres minutos, y mientras tanto hay que saber cómo sigue. Si el Centro se para antes de tiempo, la explicación vuelve ahí. Cuando no queda más que esperar, dice qué se espera.
 */
import { icono } from './iconos.js';
import { TIPOS, EDI, ETAPAS, POR, PUEBLO, teclaDe } from './fichas.js';
import { comoSeToma, cuantosObreros } from './razones.js';
import { OBREROS } from '../nucleo/datos.js';

/** A cuántos obreros hay que llegar: cuatro más que al empezar. Sin parar se llega cerca de los tres minutos, y es con lo que la computadora anda a los cinco. */
export const META = OBREROS + 4, PUEBLOS = 2;
const de = (P, b, k) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k), hay = (P, b, k) => de(P, b, k).some((i) => P.obra[i] >= 1), encola = (P, b, k) => P.edis[b].some((i) => P.cola[i]?.some((c) => c.k === k)), mios = (P, b) => P.pueblos.filter((i) => P.bando[i] === b).length;
const enFierros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === 'h') n++; } return n; };
const cerca = (P, b, L) => { const c = P.mapa.bases[b]; let m = null, d = Infinity; for (const f of L) { const e = Math.hypot(f.x - c.x, f.z - c.z); if (e < d) { d = e; m = f; } } return m; }, aqui = (h, p) => { if (p) h.camara.va(p.x, p.z); };
/** Cuántos de los propios están al lado de un pueblo vacío, o yendo. */
const yendo = (P, b) => { const v = P.pueblos.filter((p) => P.bando[p] === 2); return v.filter((p) => { for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] === 'obr') continue; if (Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)) return true; } return false; }).length; };
/** k clave · t qué hacer · c cómo · antes: el paso sin el que éste no se puede · listo si ya está · lleva cuánto va de cuánto · anda si ya está en marcha · en qué se espera entonces · va a dónde lleva tocarlo */
export const PASOS = [
  { k: 'obreros', t: 'Sacá obreros', c: () => `<kbd>C</kbd> elige tu ${EDI.centro.n} y <kbd>${teclaDe('obr')}</kbd> encarga uno. Encargá varios: que el ${EDI.centro.n} no pare nunca.`, listo: (P, b) => cuantosObreros(P, b) >= META, lleva: (P, b) => [Math.min(META, cuantosObreros(P, b)), META], anda: (P, b) => encola(P, b, 'obr'), en: () => `Van saliendo. Si la cola se vacía, encargá más.`, va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
  { k: 'fierros', t: 'Mandá obreros a los fierros', c: () => 'Clic en uno o dos y clic derecho sobre la chatarra: con eso se levanta todo.', listo: (P, b, g) => { const n = enFierros(P, b); g.menos ??= n; g.menos = Math.min(g.menos, n); return n > g.menos; }, va: (h) => aqui(h, cerca(h.P, 0, h.P.campos.filter((f) => f.k === 'h' && f.q > 0))) },
  { k: 'vivienda', t: `Levantá una ${EDI.vivienda.n}`, c: () => `Da lugar para ${EDI.vivienda.pob} más. Sin lugar no sale nadie.`, listo: (P, b) => hay(P, b, 'vivienda'), anda: (P, b) => de(P, b, 'vivienda').length > 0, en: () => 'La están levantando. Con dos obreros va más rápido.', va: (h) => h.entrada.accion('construir') },
  { k: 'cuartel', t: `Levantá un ${EDI.cuartel.n}`, c: () => 'De ahí sale la tropa de a pie.', listo: (P, b) => hay(P, b, 'cuartel'), anda: (P, b) => de(P, b, 'cuartel').length > 0, en: () => 'Lo están levantando. Con dos obreros va más rápido.', va: (h) => h.entrada.accion('construir') },
  { k: 'pueblo', antes: 'cuartel', t: 'Tomá dos pueblos', c: (P) => (P.pueblos.some((i) => P.bando[i] === 2) ? `Sacá ${POR.fus.pl.toLowerCase()} del ${EDI.cuartel.n} y mandá uno solo a cada pueblo vacío: con uno alcanza, y el que llega primero se lo queda.` : `Ya no queda ninguno vacío. ${comoSeToma(1)}.`), listo: (P, b) => mios(P, b) >= PUEBLOS, lleva: (P, b) => [mios(P, b), PUEBLOS], anda: (P, b) => mios(P, b) + yendo(P, b) >= PUEBLOS, en: () => `Van en camino. Al llegar, ${PUEBLO.toma} segundos parados y es tuyo.`, va: (h) => aqui(h, cerca(h.P, 0, h.P.pueblos.filter((i) => h.P.bando[i] === (h.P.pueblos.some((q) => h.P.bando[q] === 2) ? 2 : 1)).map((i) => ({ x: h.P.x[i], z: h.P.z[i] })))) },
  { k: 'etapa', antes: 'obreros', t: `Pasá a ${ETAPAS[2].n}`, c: () => `Se encarga en el ${EDI.centro.n}, con <kbd>${teclaDe('etapa')}</kbd>. Abre ${POR.tan.pl.toLowerCase()}, defensas y mejoras.`, listo: (P, b) => P.eco[b].et >= 2, anda: (P, b) => encola(P, b, 'etapa'), en: (P) => (P.edis[0].some((i) => P.cola[i]?.[0]?.k === 'etapa' && P.cola[i][0].va) ? `Ya está en marcha. Mientras tanto, ese ${EDI.centro.n} no saca obreros.` : `Encargada: arranca cuando el ${EDI.centro.n} termine lo que tiene adelante en la cola.`), va: (h) => { h.sel.limpia(); h.entrada.accion('centro'); } },
];

export class Guia {
  constructor(hud, e, alTerminar) { Object.assign(this, { hud, e, alTerminar }); this.hechos = new Set(); this.t = 0; this.chau = 0; this.toca = null; e.hidden = false; e.classList.remove('lista'); this._arma(); }
  _arma() { this.e.innerHTML = `<header><b>Para arrancar</b><button type="button" class="x" data-a="guia" aria-label="Cerrar la guía">${icono('cierra')}</button></header><ol>${PASOS.map((p) => `<li><button type="button" data-paso="${p.k}"><i>${icono('llega')}</i><span>${p.t}${p.lleva ? ' <em></em>' : ''}</span><small></small></button></li>`).join('')}</ol>`; }
  va(k) { PASOS.find((p) => p.k === k)?.va(this.hud); }
  /** El paso `k` todavía está por hacerse, ni siquiera empezado: mientras la guía lo diga, un consejo no lo repite. */
  falta(k) { return !this.cerrada && !this.hechos.has(k) && !PASOS.find((p) => p.k === k)?.anda?.(this.hud.P, 0); }
  actualiza(dt) {
    if (this.chau && (this.chau -= dt) <= 0) return this.cierra(); if ((this.t -= dt) > 0) return; this.t = 0.5; const P = this.hud.P; let toca = null, espera = null;
    for (const p of PASOS) { if (!this.hechos.has(p.k) && p.listo(P, 0, this)) this.hechos.add(p.k); if (toca || this.hechos.has(p.k)) continue; if (p.anda?.(P, 0)) espera ??= p; else if (!p.antes || this.hechos.has(p.antes)) toca = p; } const explica = toca ? toca.c(P) : espera ? espera.en(P) : ''; toca ??= espera; this.toca = toca?.k ?? null;
    const lleva = PASOS.map((p) => (p.lleva && !this.hechos.has(p.k) ? p.lleva(P, 0).join(' de ') : '')), c = [...this.hechos].join() + this.toca + lleva.join() + explica; if (c === this.hecho) return; this.hecho = c;
    PASOS.forEach((p, n) => { const e = this.e.querySelector(`[data-paso=${p.k}]`), em = e.querySelector('em'); e.classList.toggle('ya', this.hechos.has(p.k)); e.classList.toggle('toca', p === toca); if (em) em.textContent = lleva[n]; if (p === toca) e.querySelector('small').innerHTML = explica; });
    if (!toca && !this.chau) { this.chau = 9; this.e.classList.add('lista'); this.e.querySelector('header b').textContent = `Listo. Y que el ${EDI.centro.n} no pare de sacar obreros`; this.alTerminar(); }
  }
  cierra() { this.e.hidden = true; this.cerrada = true; }
}
