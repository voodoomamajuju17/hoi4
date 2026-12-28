import * as THREE from 'three';
import { clamp } from '../battle/noise.js';
import { other } from '../facciones/index.js';
import { GENERALES, ORDEN, espera } from '../facciones/generales.js';
import { DONES } from '../facciones/caudillos.js';
import { esc } from './util.js';

/**
 * El general en la batalla: su orden (tecla N), por dónde va a caer lo que se apunta, las zonas que quedan en el campo y los avisos.
 * El retrato, la vida y el lugar los muestra caudillos.js. Se mezcla con HudSystem.
 */
const ORO = '#ffcf6b', ROJO = '#ff6a5f';
const _d = new THREE.Vector3();
/** El retrato de un general: seis en fila en la lámina de su facción. */
export const retratoGen = (id, cls = '') => `<u class="rgen ${cls}" role="img" aria-label="${esc(GENERALES[id].n)}" style="background-image:url(arte/gen_${GENERALES[id].f}.webp);background-position:${GENERALES[id].i * 20}% 0"></u>`;
/** Qué dice el cartel cuando la orden es de los otros, y cuando es la propia. */
const DELOTRO = {
  barrera: 'Una barrera de artillería viene avanzando', avion: 'Viene un avión con bombas', humo: 'Taparon el frente con humo para cruzar', freno: 'Cerraron una zona: ahí se camina lento y lastima', comando: 'Van a aparecer por atrás', carga: 'Corren más y pegan más durante veinte segundos',
  muro: 'Por veinticinco segundos aguantan casi el doble en sus puntos', refuerzo: 'Les llegaron refuerzos', cura: 'Curaron a todos y levantaron a los que habían caído', ojos: 'Por veinte segundos nos ven a todos', apagon: 'Nos quedamos sin mapa, y los vehículos van lentos', blindados: 'Les llegó otro tanque',
};
const NUESTRA = {
  barrera: 'La artillería avanza. Seguila de atrás, sin apurarte', avion: 'El avión ya viene', humo: 'Crucen ahora, que no los ven', freno: 'El que pise ahí va a la rastra', comando: 'Cuatro de los nuestros salen por atrás', carga: 'Veinte segundos para correr más, pegar más y tomar más rápido',
  muro: 'Quedate en un punto nuestro o cerca del general: ahí aguantás casi el doble', refuerzo: 'Llegaron refuerzos, y los que esperaban ya están saliendo', cura: 'Todos enteros, y los vehículos reparados', ojos: 'Por veinte segundos se los ve a todos', apagon: 'Están sin mapa y tiran peor. Aprovechá', blindados: 'Salió un tanque más de la base',
};
const VA = { carga: 'Carga', muro: 'Aguantan', ojos: 'Se los ve a todos', apagon: 'Están a ciegas' };

export const HUDGENERALES = {
  _genDom() { this._gA = null; const D = this.$('gen'), E = this.war.generalDe?.(); D.hidden = !E; if (E) D.innerHTML = `<div class="or"><kbd>N</kbd><b>${esc(E.C.on)}</b><em></em></div><div class="b"><i></i></div><small></small>`; },
  /** Renglón de la orden: lista, cuánto falta, cuántas quedan y qué está corriendo. */
  _genVe() {
    const W = this.war, t = W.me.team, D = this.$('gen'), E = W.generalDe(t); if (D.hidden === !!E) this._genDom(); if (!E) return; const tr = W.genTraba(t), [o, b, s] = D.children, dura = Object.keys(VA).find((k) => W.genVa(t, k)), n = W.time;
    this._set(o.lastElementChild, E.vivo && E.cargas ? `${E.cargas}` : ''); D.classList.toggle('ya', !tr); this._ancho(b.firstElementChild, dura ? (W._gef[t][dura] - n) / 20 : tr === 'espera' ? 1 - (E.listo - n) / espera(E.gen) : tr ? 0 : 1);
    const a = W.me.alive && W.me.aura ? `Cerca de ${E.C.n}: ${DONES[W.me.aura].n.toLowerCase()}` : '';
    this._set(s, this._gA ? 'Soltá la tecla para dar la orden' : dura ? `${VA[dura]}: ${Math.ceil(W._gef[t][dura] - n)} s` : tr === 'cayo' ? 'Sin general no hay orden' : tr === 'gastada' ? a || 'No queda ninguna' : tr === 'viene' ? `${E.C.n} todavía no volvió` : tr === 'espera' ? a || `Lista en ${Math.ceil(E.listo - n)} s` : a || ORDEN[E.C.o].n);
  },
  /** Tecla N: las órdenes de todos salen con un toque; las que se apuntan, manteniéndola y soltando donde se mira. */
  _genEntrada(dt) {
    const I = this.ctx.input, W = this.war, me = W.me; if (this.screen !== 'play' || W.over || !W.generalDe?.() || !me.alive) { this._gA = null; return; }
    const O = ORDEN[W.generalDe().C.o], mal = (x) => { this.note({ text: x }); this.ctx.get('audio').ui?.('damage', 0.3); };
    if (I.pressed('KeyN')) { const tr = W.genTraba(); if (tr) return mal(this._genNo(tr)); if (!O.apunta) { W.ordenGeneral(me.team, null, me); return; } this._gA = { t: 0, pos: null }; }
    const A = this._gA; if (!A) return; if (W.genTraba()) { this._gA = null; return mal(this._genNo(W.genTraba())); }
    if (I.held('KeyN')) { A.t += dt; A.pos = this._genMira(); return; }
    this._gA = null; if (A.t < 0.16) return mal(`Mantené N y mirá dónde. También se marca en el mapa, con M`); if (!A.pos) return mal('Apuntá al suelo'); W.ordenGeneral(me.team, A.pos, me);
  },
  _genNo(tr) { const E = this.war.generalDe(); return tr === 'cayo' ? `${E.C.n} cayó: no hay más órdenes` : tr === 'viene' ? `${E.C.n} todavía no volvió` : tr === 'gastada' ? 'No quedan órdenes' : `Falta para la próxima orden: ${Math.ceil(E.listo - this.war.time)} s`; },
  /** El suelo que se está mirando, hasta 420 m. */
  _genMira() {
    const cam = this.ctx.camera, P = this.war.phys, v = this.war.me.vehicle, H = this.world.map.half - 4; _d.set(0, 0, -1).applyQuaternion(cam.quaternion); if (v) v.collider.enabled = false; const h = P.raycast(cam.position, _d, 420, P.MASK.WORLD); if (v) v.collider.enabled = true;
    return h.hit && Math.abs(h.point.x) < H && Math.abs(h.point.z) < H ? { x: h.point.x, z: h.point.z } : null;
  },

  /** La forma de una orden sobre el terreno, en puntos del mundo. */
  _genForma(o, t, p) {
    const d = this.war._rumbo(t, p), r = ORDEN[o].r, caja = (a, b, k = 0) => [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]].flatMap(([u, w], i, L) => { const q = L[i + 1]; return q ? Array.from({ length: 6 }, (_, j) => [u + ((q[0] - u) * j) / 6, w + ((q[1] - w) * j) / 6]) : [[u, w]]; }).map(([u, w]) => ({ x: p.x - d.z * u + d.x * (w + k), z: p.z + d.x * u + d.z * (w + k) }));
    if (o === 'barrera') return caja(14, 23); if (o === 'avion') return caja(7, 26); if (o === 'humo') return caja(28, 5, -2); return Array.from({ length: 41 }, (_, i) => ({ x: p.x + Math.cos(i * 0.15708) * r, z: p.z + Math.sin(i * 0.15708) * r }));
  },
  _genTraza(g, L, col, u = 1, lleno = true) { g.beginPath(); let va = false; for (const p of L) { if (!p) { va = false; continue; } va ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); va = true; } if (lleno) { g.fillStyle = col + '2e'; g.fill(); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4.5 * u; g.stroke(); g.strokeStyle = col; g.lineWidth = 2.4 * u; g.stroke(); },
  _genMarcas(g, w, h, cam, proj) {
    const W = this.war, me = W.me; if (!W._gef) return; const H = W.world.map.half - 1, en = (L) => L.map((p) => proj({ x: p.x, y: W.world.floor(clamp(p.x, -H, H), clamp(p.z, -H, H)), z: p.z }, 0.25));
    for (const L of W.lodos) if (Math.hypot(L.x - cam.position.x, L.z - cam.position.z) < 160) this._genTraza(g, en(this._genForma('freno', L.t, L)), L.t === me.team ? ORO : ROJO, 0.9, false);
    for (const P of W.pasadas) if (P.s < 25 && (P.t === me.team || Math.hypot(P.x - cam.position.x, P.z - cam.position.z) < 90)) this._genTraza(g, en(this._genForma('avion', P.t, P)), P.t === me.team ? ORO : ROJO, 0.9, false);
    const A = this._gA; if (!A?.pos || A.t < 0.1) return; const o = W.generalDe().C.o, L = en(this._genForma(o, me.team, A.pos)); this._genTraza(g, L, ORO); const p = proj({ x: A.pos.x, y: W.world.floor(A.pos.x, A.pos.z), z: A.pos.z }, 0.3);
    if (p) { g.fillStyle = '#fff'; g.font = '600 15px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(`${ORDEN[o].n}, ${Math.round(Math.hypot(A.pos.x - me.pos.x, A.pos.z - me.pos.z))} m`, p.x, p.y - 16); g.shadowBlur = 0; }
  },
  _genMapa(g, X, Y, u) {
    const W = this.war, me = W.me; if (!W._gef) return; const en = (L) => L.map((p) => ({ x: X(p.x), y: Y(p.z) }));
    for (const L of W.lodos) this._genTraza(g, en(this._genForma('freno', L.t, L)), L.t === me.team ? ORO : ROJO, u * 0.8); for (const P of W.pasadas) if (P.s < 25 && P.t === me.team) this._genTraza(g, en(this._genForma('avion', P.t, P)), ORO, u * 0.8);
    if (this._gA?.pos) this._genTraza(g, en(this._genForma(W.generalDe().C.o, me.team, this._gA.pos)), ORO, u);
  },
  /** Con el apagón enemigo encima, el mapa es ruido. Devuelve true si lo tapó. */
  _genSinMapa(g, n, u) {
    const W = this.war; if (!W._gef || !W.genVa(other(W.me.team), 'apagon')) return false; g.fillStyle = '#0c1112'; g.fillRect(0, 0, n, n); const p = Math.max(3, Math.round(5 * u));
    for (let i = 0; i < 900; i++) { const k = Math.random(); g.fillStyle = `rgba(190,205,205,${k * 0.32})`; g.fillRect(((Math.random() * n) / p | 0) * p, ((Math.random() * n) / p | 0) * p, p * (1 + k * 5), p * 0.7); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(12,17,18,.8)'; g.fillRect(n / 2 - 74 * u, n / 2 - 17 * u, 148 * u, 34 * u); g.fillStyle = '#ffb0a6'; g.font = `600 ${19 * u}px Saira,sans-serif`; g.fillText(`Sin señal, ${Math.ceil(W._gef[other(W.me.team)].apagon - W.time)} s`, n / 2, n / 2 + u); return true;
  },
  _genAviso({ E, team, o, mia }) {
    if (!this._live() || this.war.over) return; const mio = team === this.war.me.team; this.banner(`«${E.C.on}»`, `${mio ? `Orden de ${E.C.n}` : `${E.C.n}, del lado enemigo`}. ${(mio ? NUESTRA : DELOTRO)[o]}`, team, retratoGen(E.k)); this._bT = mia ? 4 : 5; this.ctx.get('audio').ui?.(mio ? 'kill' : 'damage', 0.8);
  },
  /** Renglón del mapa de mando. */
  _genBoton() { const W = this.war, E = W.generalDe?.(); if (!E) return ''; const tr = W.genTraba(); return `<button data-u="gen" aria-pressed="${this._mf === 'gen'}" ${tr ? 'disabled' : ''}><b>${esc(E.C.on)}</b><em>${tr === 'cayo' ? `${esc(E.C.n)} cayó` : tr === 'viene' ? 'el general no volvió' : tr === 'gastada' ? 'no queda ninguna' : E.cargas === 1 ? 'queda 1' : `quedan ${E.cargas}`}</em>${tr === 'espera' ? `<span>Lista en ${Math.ceil(E.listo - W.time)} s</span>` : `<span>${ORDEN[E.C.o].n}</span>`}</button>`; },
};
