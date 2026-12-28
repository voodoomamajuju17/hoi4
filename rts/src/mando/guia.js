/**
 * Guía del primer minuto: cinco pasos que se tachan solos, en cualquier orden. Se puede cerrar por esta partida; una vez hecha entera no vuelve más.
 * El primero cuenta los que mandó la persona: la partida ya arranca con algunos en los fierros.
 * No frena nada ni tapa el campo: es una lista en una esquina, y cada paso, si se toca, lleva a donde se hace.
 */
import { icono } from './iconos.js';
import { TIPOS, EDI, ETAPAS, PUEBLO, POR } from './fichas.js';

const hay = (P, b, k) => P.edis[b].some((i) => TIPOS[P.tipo[i]] === k && P.obra[i] >= 1), cerca = (P, b, k) => { const c = P.mapa.bases[b]; let m = null, d = Infinity; for (const f of P.campos) if (f.k === k && f.q > 0) { const e = Math.hypot(f.x - c.x, f.z - c.z); if (e < d) { d = e; m = f; } } return m; };
/** clave · qué hacer · cómo · si ya está · a dónde lleva */
export const PASOS = [
  ['fierros', 'Mandá obreros a los fierros', 'Clic en uno o dos y clic derecho sobre la chatarra: con eso se levanta todo.', (P, b, g) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === 'h') n++; } g.menos ??= n; g.menos = Math.min(g.menos, n); return n > g.menos; }, (h) => { const c = cerca(h.P, 0, 'h'); if (c) h.camara.va(c.x, c.z); }],
  ['vivienda', `Levantá una ${EDI.vivienda.n}`, `Da lugar para ${EDI.vivienda.pob} más. Sin lugar no sale nadie.`, (P, b) => hay(P, b, 'vivienda'), (h) => h.entrada.accion('construir')],
  ['cuartel', `Levantá un ${EDI.cuartel.n}`, 'De ahí sale la tropa de a pie.', (P, b) => hay(P, b, 'cuartel'), (h) => h.entrada.accion('construir')],
  ['pueblo', 'Tomá un pueblo', `Parale tropa al lado ${PUEBLO.toma} segundos. Da recursos solo, y ahí también podés construir.`, (P, b) => P.pueblos.some((i) => P.bando[i] === b), (h) => { const p = h.P.pueblos[0]; h.camara.va(h.P.x[p], h.P.z[p]); }],
  ['etapa', `Pasá a ${ETAPAS[2].n}`, `Se encarga en el ${POR.centro.n}. Abre ${POR.tan.pl.toLowerCase()}, defensas y mejoras.`, (P, b) => P.eco[b].et >= 2, (h) => { h.sel.limpia(); h.entrada.accion('centro'); }],
];

export class Guia {
  constructor(hud, e, alTerminar) { Object.assign(this, { hud, e, alTerminar }); this.hechos = new Set(); this.t = 0; this.chau = 0; this.toca = null; e.hidden = false; e.classList.remove('lista'); this._arma(); }
  _arma() { this.e.innerHTML = `<header><b>Para arrancar</b><button type="button" class="x" data-a="guia" aria-label="Cerrar la guía">${icono('cierra')}</button></header><ol>${PASOS.map(([k, t, c]) => `<li><button type="button" data-paso="${k}"><i>${icono('llega')}</i><span>${t}</span><small>${c}</small></button></li>`).join('')}</ol>`; }
  va(k) { PASOS.find((p) => p[0] === k)?.[4](this.hud); }
  actualiza(dt) {
    if (this.chau && (this.chau -= dt) <= 0) return this.cierra(); if ((this.t -= dt) > 0) return; this.t = 0.5; const P = this.hud.P; let toca = null;
    for (const [k, , , listo] of PASOS) { if (!this.hechos.has(k) && listo(P, 0, this)) this.hechos.add(k); if (!toca && !this.hechos.has(k)) toca = k; }
    const c = [...this.hechos].join() + toca; if (c === this.hecho) return; this.hecho = c; for (const b of this.e.querySelectorAll('[data-paso]')) { b.classList.toggle('ya', this.hechos.has(b.dataset.paso)); b.classList.toggle('toca', b.dataset.paso === toca); }
    if (!toca && !this.chau) { this.chau = 7; this.e.classList.add('lista'); this.e.querySelector('header b').textContent = 'Listo, ya sabés lo básico'; this.alTerminar(); }
  }
  cierra() { this.e.hidden = true; this.cerrada = true; }
}
