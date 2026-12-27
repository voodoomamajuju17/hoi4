import { clamp, clamp01 } from '../battle/noise.js';
import { FACCIONES, bandos, other } from '../facciones/index.js';

/** Las bestias en pantalla: cuándo llegan, cuánto les queda, dónde están y dónde va a caer lo que tiran. Se mezcla con HudSystem. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const HUDBESTIAS = {
  _besDom() {
    const B = this.$('bes'), W = this.war; this._bes = {}; if (!W.bestias) { B.hidden = true; B.textContent = ''; return; }
    B.innerHTML = bandos().map((t) => `<div data-t="${t}" style="--c:${FACCIONES[t].hud}"><span></span><div class="b"><i></i></div><div class="b ca"><i></i></div></div>`).join(''); for (const d of B.children) this._bes[d.dataset.t] = d; B.hidden = true;
  },
  _besVe() {
    const W = this.war, B = this.$('bes'); if (!W.bestias) return; let hay = false;
    for (const t of bandos()) {
      const d = this._bes[t], q = W.bestiaBarra(t); if (!d) continue; d.style.visibility = q ? '' : 'hidden'; if (!q) continue; hay = true;
      this._set(d.firstElementChild, q.llega != null ? `${q.n} en ${q.llega}` : q.cayo ? `${q.n}, afuera` : q.salvas != null ? `${q.n}: ${q.salvas === 1 ? 'última andanada' : `${q.salvas} andanadas`}` : q.n);
      d.children[1].firstElementChild.style.width = q.k * 100 + '%'; const c = d.children[2], ca = t === W.me.team && q.carga != null; c.hidden = !ca; if (ca) { c.firstElementChild.style.width = q.carga * 100 + '%'; c.classList.toggle('ya', q.lista); }
    }
    if (B.hidden === hay) { B.hidden = !hay; }
  },

  _besAviso({ team, F, fase, x, z, lejos }) {
    if (!this._live() || this.war.over) return; const me = this.war.me, mio = team === me.team, b = (t, s, d = 4.5) => { this.banner(t, s, team); this._bT = d; }, A = this.ctx.get('audio');
    if (fase === 'viene') b(F.n, mio ? 'Llega en diez segundos' : 'Viene del lado enemigo', 4);
    else if (fase === 'llega') b(mio ? `${F.n} de tu lado` : `${F.n} en el campo`, mio ? (lejos ? F.lejos : F.que) : lejos ? 'Tira desde el mar, y desde acá no se lo puede tocar. Son cuatro andanadas.' : F.contra, 7);
    else if (fase === 'lista') b(`${F.n}: listo para tirar`, this.touch ? 'Abrí el mapa de mando y tocá dónde. Si no, elige solo' : 'M abre el mapa de mando: tocá dónde. Si no, elige solo', 4);
    else if (fase === 'cae') { b(`${F.n} fuera de combate`, mio ? 'No hay otro' : 'No vuelve más', 5); A.ui?.(mio ? 'damage' : 'kill', 1); }
    else if (fase === 'agota') b(`${F.n}: era la última andanada`, '', 3.6);
    else if (fase === 'tira' && !mio && me.alive && Math.hypot(x - me.pos.x, z - me.pos.z) < 34) { b(`Tira ${F.n}`, 'Cae donde estás parado. Corré', 4); A.ui?.('damage', 0.9); }
  },

  /** Aro en el piso donde va a caer el tiro del cañón enemigo que se ve venir (el resto lo marca _escMarcas), y nombre y vida de cada bestia. */
  _besMarcas(g, w, h, cam, proj) {
    const W = this.war, me = W.me; if (!W.bestias) return;
    for (const t of bandos()) {
      const E = W.bestias[t], O = E?.aro; if (O && W.time < O.hasta && t !== me.team && O.colosal && Math.hypot(O.x - cam.position.x, O.z - cam.position.z) < 220) {
        g.strokeStyle = '#ff5a47'; g.globalAlpha = 0.55 + 0.35 * Math.sin(W.time * 9); g.lineWidth = 3; g.beginPath(); let va = false;
        for (let i = 0; i <= 36; i++) { const a = (i / 36) * 6.2832, x = O.x + Math.cos(a) * O.r, z = O.z + Math.sin(a) * O.r, H = W.world.map.half - 1, p = proj({ x, y: W.world.floor(clamp(x, -H, H), clamp(z, -H, H)), z }, 0.25); if (!p) { va = false; continue; } va ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); va = true; }
        g.stroke(); g.globalAlpha = 1;
      }
      // nombre y vida sobre la bestia
      const v = E?.v; if (!v || !v.alive || v.fuera || v === me.vehicle) continue; const d = v.pos.distanceTo(cam.position); if (d > 420) continue;
      const p = proj(v.pos, v.def.fly ? v.def.hy + 2 : v.def.hy * 2 + (v.def.hz > 20 ? 16 : 1.6)); if (!p || p.x < -40 || p.x > w + 40 || p.y < 0) continue; p.y = Math.max(p.y, 150); const a = clamp(1.25 - d / 420, 0.3, 0.92) * (Math.hypot(p.x - w / 2, p.y - h / 2) < 60 ? 0.45 : 1);
      g.globalAlpha = a; g.fillStyle = FACCIONES[t].hud; g.strokeStyle = '#000a'; g.lineWidth = 1; g.fillRect(p.x - 30, p.y, 60 * clamp01(v.hp / v.def.hp), 4); g.strokeRect(p.x - 30.5, p.y - 0.5, 61, 5);
      g.fillStyle = t === me.team ? '#fff' : FACCIONES[t].claro; g.font = '600 14px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(v.name + (t === me.team && !v.driver && !v.sola && d < 60 ? ' libre' : ''), p.x, p.y - 10); g.shadowBlur = 0; g.globalAlpha = 1;
    }
  },
  _besMapa(g, X, Y, u, n) {
    const W = this.war, me = W.me; if (!W.bestias) return;
    for (const t of bandos()) {
      const E = W.bestias[t], O = E?.aro, k = X(1) - X(0); if (O && W.time < O.hasta && (t === me.team || O.colosal)) { g.strokeStyle = t === me.team ? '#ffcf6b' : '#ff5a47'; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(X(O.x), Y(O.z), Math.max(O.r * k, 8 * u), 0, 7); g.stroke(); }
      const v = E?.v; if (!v || !v.alive || v.fuera) continue; const x = clamp(X(v.pos.x), 15 * u, n - 15 * u), y = clamp(Y(v.pos.z), 15 * u, n - 15 * u), r = 13 * u;
      g.fillStyle = FACCIONES[t].hud; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.save(); g.translate(x, y); g.rotate(-v.yaw); g.beginPath(); for (const [i, j] of [[0, -1.25], [0.85, -0.45], [0.85, 0.85], [-0.85, 0.85], [-0.85, -0.45]]) g.lineTo(i * r, j * r); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, r * 0.15, r * 0.3, 0, 7); g.fill(); g.restore();
    }
  },
  /** Renglón del mapa de mando para la artillería que se apunta desde ahí. */
  _besFuego() { const W = this.war, E = W.bestias?.[W.me.team]; return E?.fase === 'activa' && E.F.fuego ? { n: E.F.n, lista: E.lista, k: clamp01(E.carga / E.F.fuego.cada), salvas: E.lejos ? E.salvas : null, tira: W._fuego.some((q) => q.bestia === E) } : null; },
};
