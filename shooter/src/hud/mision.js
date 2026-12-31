import { clamp, clamp01 } from '../battle/noise.js';
import { MIS, cosas } from '../battle/mision.js';
import { nombreArma } from '../battle/arsenal.js';
import { FACCIONES, El, plural } from '../facciones/index.js';
import { esc, lee, mmss } from './util.js';

/** Interfaz de una misión: la orden de ahora con su reloj, marcas de lo que hay que volar, avisos con la cara del que habla y texto del cierre. Se mezcla con HudSystem. */
const junta = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0] ?? '');

export const HUDMISION = {
  _misNombres(P) { return junta((P.flags ?? []).map((id) => this.war.flagById[id]?.name ?? id)); },
  /** Qué hay que hacer ahora, en una línea. */
  _misOrden(P = this.war.mis?.P) {
    const W = this.war, S = W.mis; if (!P) return ''; if (P.orden) return P.orden;
    if (P.tipo === 'tomar') { const L = P.flags.map((id) => W.flagById[id]).filter((f) => f.owner !== S.A); return `Tomá ${P.l && (L.length === P.flags.length || !L.length) ? P.l : junta((L.length ? L : P.flags.map((id) => W.flagById[id])).map((f) => f.name))}`; }
    if (P.tipo === 'volar') return `Volá ${cosas(P.que, W._misBlancos().length || P.hay || P.n)}`; if (P.tipo === 'aguantar') return `Aguantá ${P.l ?? this._misNombres(P)}`;
    if (P.tipo === 'romper') return `Rompé ${cosas(P.que, P.n)}`; if (P.tipo === 'cazar') return `Bajá a ${W.caudillos?.[S.Q]?.C.n ?? 'su oficial'}`; return '';
  },
  _misReloj() {
    const W = this.war, S = W.mis, R = this.$('reloj'), P = S.P; if (R.hidden) { R.hidden = false; this.$('ciega').style.opacity = 0; } if (!P) return;
    const n = S.D.pasos.length, a = P.tipo === 'aguantar' ? mmss(Math.max(0, S.resta)) : P.tipo === 'volar' ? `${(P.hay ?? P.n) - W._misBlancos().length} de ${P.hay ?? P.n}` : P.tipo === 'romper' ? `${Math.min(P.n, (S.rotos[P.que] ?? 0) - S.desde)} de ${P.n}` : `Orden ${S.i + 1} de ${n}`;
    const mal = P.tipo === 'aguantar' && S.sin > 0 && !P.flags.some((id) => W.flagById[id].owner === S.A); R.classList.toggle('ya', mal || (P.tipo === 'aguantar' && S.resta < 30));
    this._set(R.children[0], a); this._set(R.children[1], mal ? `Recuperá ${P.l ?? this._misNombres(P)}` : this._misOrden(P)); const q = Math.round(S.k * 200) / 200; if (R._k !== q) { R._k = q; R.style.setProperty('--k', q); }
    const e = R.children[2]; this._set(e, mal ? `Se pierde en ${Math.ceil(MIS.hueco - S.sin)}` : n > 1 && P.tipo !== 'tomar' ? `Orden ${S.i + 1} de ${n}` : S.plata ? `Juntaste $${S.plata}` : ''); e.className = mal ? 'ya' : 'no';
  },
  _misMarcas(g, proj, w, h) {
    const W = this.war, S = W.mis, cam = this.ctx.camera, me = W.me; if (!S || W.over) return;
    const texto = (t, x, y) => { g.font = '500 13px Saira,sans-serif'; g.fillStyle = '#fff'; lee(g, t, x, y); }, arco = (x, y, r, k, col) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = r > 30 ? 9 : 7; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = r > 30 ? 5 : 4; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(k)); g.stroke(); g.lineCap = 'butt'; };
    for (const o of W._misBlancos()) {
      const p = proj({ x: o.x, y: o.y, z: o.z }, 2.9); if (p) {
        p.x = clamp(p.x, 34, w - 34); p.y = clamp(p.y, 150, h - 150); const d = Math.hypot(o.x - cam.position.x, o.z - cam.position.z), cerca = Math.hypot(p.x - w / 2, p.y - h / 2) < 80, C = o.carga > 0; g.globalAlpha = cerca ? 0.55 : 0.95;
        g.fillStyle = C ? '#ffb020' : '#c8452f'; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(p.x - 19, p.y); g.lineTo(p.x - 7, p.y); g.moveTo(p.x + 19, p.y); g.lineTo(p.x + 7, p.y); g.moveTo(p.x, p.y - 19); g.lineTo(p.x, p.y - 7); g.moveTo(p.x, p.y + 19); g.lineTo(p.x, p.y + 7); g.stroke();
        texto(C ? `Explota en ${Math.ceil(o.carga)}` : `${Math.round(d)} m`, p.x, p.y + 32); if (o.k > 0.02 && o.quien !== me) arco(p.x, p.y, 24, o.k, FACCIONES[S.A].claro); g.globalAlpha = 1;
      }
      if (o.quien === me && o.vivo > 0) { arco(w / 2, h / 2, 46, o.k, FACCIONES[me.team].claro); g.font = '600 18px "Saira Condensed",sans-serif'; g.fillStyle = '#fff'; lee(g, 'Poniendo la carga', w / 2, h / 2 + 72); }
    }
    if (S.rev > 0.02) { arco(w / 2, h / 2, 40, S.rev / MIS.revisa, '#e0b93a'); }
    // los caídos sin revisar que están cerca
    g.textAlign = 'center'; for (const r of S.restos) { if (r.visto) continue; const d = Math.hypot(r.x - cam.position.x, r.z - cam.position.z); if (d > 22) continue; const p = proj(r, 0.75); if (!p || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue; g.globalAlpha = clamp01((24 - d) / 8) * 0.9; g.fillStyle = '#e0b93a'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#161103'; g.font = '700 11px Saira,sans-serif'; g.fillText('$', p.x, p.y + 0.5); } g.globalAlpha = 1;
    const G = S.guia; if (G?.alive && !G.vehicle && !W.esc) { const d = Math.hypot(G.pos.x - cam.position.x, G.pos.z - cam.position.z), p = d < 130 && proj(G.pos, 2.35); if (p && p.x > 0 && p.x < w && p.y > 0 && p.y < h) { g.globalAlpha = 0.9; g.fillStyle = FACCIONES[S.A].acento ?? '#e0b93a'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - 7, p.y - 7); g.lineTo(p.x + 7, p.y - 7); g.lineTo(p.x, p.y + 3); g.closePath(); g.stroke(); g.fill(); texto(d > 14 ? `${G.name}, ${Math.round(d)} m` : G.name, p.x, p.y - 18); g.globalAlpha = 1; } }
  },
  _misPrompt() {
    const A = this.war.accion, S = this.war.mis; if (!A) return ''; if (A.tipo === 'volar') return A.sitio.quien === this.war.me && A.sitio.vivo > 0 ? '' : '<kbd>E</kbd>Mantené para poner la carga'; if (S.rev > 0.02) return '';
    const E = this.war.cond.equipo, r = A.resto; return A.tipo === 'resto' ? '<kbd>E</kbd>Mantené para revisarlo' : `<kbd>E</kbd>Mantené para llevarte: ${esc(nombreArma(r.de, r.arma))}${E?.arma ? '<em class="s">dejás la tuya</em>' : ''}`;
  },
  _misMapa(g, X, Y, u, n) {
    const W = this.war, S = W.mis; if (!S || W.over) return; for (const o of W._misBlancos()) { const x = clamp(X(o.x), 12 * u, n - 12 * u), y = clamp(Y(o.z), 12 * u, n - 12 * u), r = 9 * u; g.fillStyle = '#c8452f'; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - r * 1.6, y); g.lineTo(x + r * 1.6, y); g.moveTo(x, y - r * 1.6); g.lineTo(x, y + r * 1.6); g.stroke(); }
    const G = S.guia; if (G?.alive && !W.esc) { const x = X(G.pos.x), y = Y(G.pos.z); g.fillStyle = '#e0b93a'; g.beginPath(); g.arc(x, y, 6 * u, 0, 7); g.fill(); }
  },
  _misAviso({ que, P, i, o, faltan, punto, quien, n }) {
    if (!this._live() || this.screen === 'entra') { if (que === 'paso') this._misPend = { que, P, i }; return; } const W = this.war, S = W.mis, me = W.me, cara = S.D.cara;
    if (que === 'paso') { this.banner(this._misOrden(P), P.dice ?? '', S.A, cara); this._bT = 6.5; this._bF = 3; }
    else if (que === 'seguro') this.aviso(`${punto.name} asegurado`, '', S.A);
    else if (que === 'puesta') { if (quien !== me) this.note({ text: `${quien.name} puso una carga` }); }
    else if (que === 'volado') this.aviso(faltan ? `Voló. Quedan ${faltan}` : 'Volaron todos', '', S.A);
    else if (que === 'perdido') { this.banner('Perdimos la posición', `Recuperala antes de ${MIS.hueco} segundos o se terminó`, S.Q); this._bT = 5; }
    else if (que === 'ola') { if (n % 2) this.note({ text: 'Viene otra tanda' }); }
    else if (que === 'fuego') this.note({ text: '¡Artillería! A cubierto' });
  },
  _misPista(f, owner) { const S = this.war.mis, P = S.P; if (P?.tipo === 'aguantar') return owner === S.A ? 'El reloj sigue corriendo' : P.flags.length > 1 ? 'Mientras quede uno nuestro, el reloj corre' : ''; return ''; },
  _misFinal(o) {
    const S = this.war.mis, D = S.D, gano = o.winner === S.A, T = { refuerzos: gano ? `${El(S.Q)} se ${plural(S.Q) ? 'quedaron' : 'quedó'} sin gente` : 'Nos quedamos sin gente', posicion: 'Perdimos la posición', tarde: 'Se nos fue el tiempo', cumplida: '' }[o.motivo] ?? '';
    return { titulo: gano ? D.gana?.[0] ?? 'Misión cumplida' : D.pierde?.[0] ?? 'Misión fallida', texto: `${T ? T + '. ' : ''}${(gano ? D.gana?.[1] : D.pierde?.[1]) ?? ''} Duró ${mmss(o.time)}.` };
  },
};
