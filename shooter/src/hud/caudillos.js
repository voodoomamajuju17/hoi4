import { clamp, clamp01 } from '../battle/noise.js';
import { FACCIONES, bandos, other } from '../facciones/index.js';
import { esc } from './util.js';
import { retratoGen } from './generales.js';

/** Los caudillos en pantalla: cara, vida y por dónde andan, el cartel sobre la cabeza y el punto en el mapa. Se mezcla con HudSystem. */
/** «a Grigorenko», «al Coronel», «a la Rani». */
const aEl = (n) => (n.startsWith('El ') ? 'al ' + n.slice(3) : n.startsWith('La ') ? 'a la ' + n.slice(3) : 'a ' + n);
export const cara = (k) => `arte/cau_${k}.webp`;
const foto = (E) => (E.gen ? retratoGen(E.k) : cara(E.k));

export const HUDCAUDILLOS = {
  _cauDom() {
    const B = this.$('cau'), W = this.war, Q = W.caudillos ?? {}; this._cau = {}; B.hidden = !Object.keys(Q).length; B.textContent = ''; if (B.hidden) return;
    B.innerHTML = [W.me.team, other(W.me.team)].map((t) => { const E = Q[t]; return `<div data-t="${t}" style="--c:${FACCIONES[t].hud}">${E ? `${E.gen ? retratoGen(E.k) : `<img src="${cara(E.k)}" alt="">`}<p><b>${esc(E.C.n)}</b><small></small></p><div class="b"><i></i></div>` : ''}</div>`; }).join('');
    for (const d of B.children) if (Q[d.dataset.t]) this._cau[d.dataset.t] = { d, s: d.querySelector('small'), i: d.querySelector('.b i') };
  },
  _cauVe() {
    const W = this.war, Q = W.caudillos; if (!Q) return;
    for (const t in Q) {
      const E = Q[t], D = this._cau[t]; if (!D) continue; const b = E.b, f = E.vivo && b.alive ? W.cauDonde(E) : null;
      this._set(D.s, !E.vivo ? 'cayó' : f ? `en ${f.name}` : 'en camino'); D.i.style.width = (E.vivo ? clamp01(b.hp / 100) : 0) * 100 + '%'; D.d.classList.toggle('no', !E.vivo);
    }
  },
  _cauAviso({ que, E, don }) {
    if (!this._live() || this.war.over) return; const me = this.war.me, mio = E.t === me.team, A = this.ctx.get('audio');
    if (que === 'sale') { const libre = !(this._bF > 0); this.aviso(mio ? `${E.C.n} pelea con vos` : `${E.C.n} está en el campo`, mio ? E.gen ? `Mientras viva, ${don.d}. ${this.touch ? `Su orden, «${E.C.on}», se da desde el mapa de mando` : `Su orden es «${E.C.on}»: se da con N`}` : `Mientras viva, ${don.d}. No dejes que lo volteen` : `Mientras viva, ${don.d}. Si cae, se desordenan`, E.t, foto(E)); if (libre) this._bF = 2.6; }
    else { this.banner(mio ? `Cayó ${E.C.n}` : E.por?.isPlayer ? `Derrotaste ${aEl(E.C.n)}` : `Cayó ${E.C.n}`, mio ? `Perdimos ${E.pierde} refuerzos, y la gente está desorientada` : `Pierden ${E.pierde} refuerzos y por un rato tiran peor`, E.t, foto(E)); this._bF = 2.8; A.ui?.(mio ? 'damage' : 'kill', 1); }
    this._bT = 6;
  },
  /** Nombre y vida sobre el caudillo: el propio siempre, el rival cuando está cerca o en la mira. */
  _cauMarcas(g, w, h, cam, proj) {
    const W = this.war, me = W.me; for (const t in W.caudillos ?? {}) {
      const E = W.caudillos[t], b = E.b; if (!E.vivo || !b.alive || b.vehicle) continue; const d = b.pos.distanceTo(cam.position), mio = t === me.team; if (d > (mio ? 140 : 110)) continue;
      if (!mio) { if ((E._vT = (E._vT ?? 0) - 1) <= 0) { E._vT = 12; const P = W.phys, q = cam.position, dy = b.pos.y + 1.8 - q.y; E.visto = d < 14 || !P.raycastAny(q.x, q.y, q.z, (b.pos.x - q.x) / d, dy / d, (b.pos.z - q.z) / d, d - 0.6, P.MASK.WORLD); } if (!E.visto) continue; }
      const p = proj(b.pos, 2.55); if (!p || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue; const c = FACCIONES[t].hud; g.globalAlpha = clamp(1.25 - d / 140, 0.35, 0.95) * (Math.hypot(p.x - w / 2, p.y - h / 2) < 40 ? 0.5 : 1);
      g.fillStyle = 'rgba(12,16,16,.7)'; g.fillRect(p.x - 27, p.y - 1, 54, 6); g.fillStyle = c; g.fillRect(p.x - 26, p.y, 52 * clamp01(b.hp / 100), 4);
      g.font = '600 15px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillStyle = mio ? '#fff' : FACCIONES[t].claro; g.fillText(E.C.n, p.x, p.y - 7); g.shadowBlur = 0; g.globalAlpha = 1;
    }
  },
  _cauMapa(g, X, Y, u) {
    const W = this.war; for (const t in W.caudillos ?? {}) {
      const E = W.caudillos[t], b = E.b; if (!E.vivo || !b.alive || (t !== W.me.team && !E.visto)) continue; const x = X(b.pos.x), y = Y(b.pos.z), r = 9 * u;
      g.fillStyle = FACCIONES[t].hud; g.strokeStyle = '#fff'; g.lineWidth = 1.8 * u; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
    }
  },
};
