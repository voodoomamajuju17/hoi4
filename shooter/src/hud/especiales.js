import { clamp, clamp01 } from '../battle/noise.js';
import { FACCIONES } from '../facciones/index.js';
import { ESPECIAL } from '../especiales/index.js';
import { TAREA, DRONES } from '../especiales/dron.js';
import { esc } from './util.js';
import { icono, trazo } from './iconos.js';

/** Armas especiales y drones en pantalla: cajones en el mapa y en el campo, qué estás por agarrar, la mira de cada arma y la ficha de tu dron. Se mezcla con HudSystem. */
const AMBAR = '#ffb84a', CIELO = '#7fe0ff', ROJO = '#ff5146', K_ARMA = trazo('especial'), K_DRON = trazo('dron');
const ficha = (c) => (c.k === 'dron' ? DRONES[c.fac] : ESPECIAL[c.fac]);
const corto = (n) => n.split(' ')[0];

export const HUDESP = {
  /* ------------------------------------------------------------- fichas */
  /** Tu dron, arriba del equipo: qué está haciendo, cuánto aguanta y a cuántos tiene a la vista. */
  _espVe() {
    const d = this.war.me.suDron, B = this.$('dron'), ver = !!d?.alive && this.war.me.alive; if (B.hidden === ver) B.hidden = !ver; if (!ver) return;
    const [, P, b] = B.children, T = TAREA[d.modo], O = d.orden, n = d.nMarca ?? 0, W = this.war; this._set(P.children[0], d.name); this._set(P.children[1], W.time < (d.tonto ?? 0) ? 'aturdido' : O?.t ? 'va contra ' + O.t.name : O?.p ? 'cuida el lugar que marcaste' : T.d);
    this._set(P.children[2], T.n); this._set(P.children[3], n ? `${n} a la vista` : ''); this._ancho(b.firstElementChild, d.hp / d.max); const m = d.hp < d.max * 0.35; if (B._m !== m) { B._m = m; B.classList.toggle('mal', m); } if (B._t !== d.modo) { B._t = d.modo; B.dataset.t = d.modo; }
  },
  _espPrompt(c) {
    const W = this.war, me = W.me, F = ficha(c), ajena = c.de !== me.team && !c.suelta, tag = ajena ? '<em class="ro">Del enemigo</em>' : c.k === 'dron' ? '<em class="ce">Dron</em>' : '<em class="am">Arma especial</em>';
    return `${tag}<kbd>E</kbd>${c.k === 'dron' ? (me.suDron?.alive ? 'Cambiar tu dron por' : 'Soltar') : me.esp ? (me.esp.fac === c.fac ? 'Sumar' : 'Cambiar por') : 'Agarrar'}: ${esc(F.n)}${c.k === 'arma' && c.tiros < ESPECIAL[c.fac].tiros * 0.97 ? ` <small>${Math.round((c.tiros / ESPECIAL[c.fac].tiros) * 100)} %</small>` : ''}<span>${esc(F.d)}</span>`;
  },
  _espAviso({ tipo, c, de, quien, robada }) {
    if (!this._live() || this.war.over) return; const me = this.war.me, F = ficha(c), A = this.ctx.get('audio'), V = (this._espV ??= {});
    if (tipo === 'cae') {
      if (de !== me.team) { if (!V.otro) { V.otro = 1; this.note({ text: 'El enemigo recibe un cajón: se lo podés quitar', pts: '' }); } return; }
      if (!V[c.k]) { V[c.k] = 1; this.aviso(c.k === 'dron' ? 'Baja un dron para tu bando' : 'Baja un arma especial', c.k === 'dron' ? `${F.n}. Buscá la luz celeste` : `${F.n}. Buscá la luz ámbar: es del primero que la agarre`, me.team); } else this.note({ text: `Baja un cajón: ${F.n}`, pts: '' }); A.ui?.('radio', 0.6); return;
    }
    if (quien.isPlayer) { this.banner(F.n, c.k === 'dron' ? 'V le cambia la tarea. Mantenida, lo mandás adonde mirás.' : F.como, c.fac); this._bT = 6; if (robada && !c.suelta) this.note({ text: 'Cajón robado al enemigo', pts: '+80' }); return; }
    if (robada && !c.suelta) this.note({ text: quien.team === me.team ? 'le robó al enemigo: ' + F.n : 'les robó: ' + F.n, pts: '', who: quien.name }); else if (quien.team !== me.team && c.k === 'arma' && quien.pos.distanceTo(me.pos) < 90) this.note({ text: `lleva ${F.n}`, pts: '', who: quien.name });
  },
  _dronAviso({ tipo, d, by }) {
    if (!this._live()) return; const me = this.war.me, A = this.ctx.get('audio');
    if (d.dueno !== me) return; if (tipo === 'roto') this.note({ text: `Bajaron a ${d.name}`, pts: '', who: by?.name ?? '' }); else if (tipo === 'modo' || tipo === 'orden') A.ui?.('click', 0.7); else if (tipo === 'marca' && !(this.war.time < this._marcaT)) { this._marcaT = this.war.time + 1.2; A.ui?.('hit', 0.35); }
  },

  /* --------------------------------------------------------------- mapa */
  _espMapa(g, X, Y, u, n) {
    const W = this.war, me = W.me; if (!W.esp) return;
    for (const c of W.cajas) {
      if (c.de !== me.team && c.estado === 'cae' && c.alto > 26) continue; if (c.suelta && c.pos.distanceToSquared(me.pos) > 1600) continue; const x = clamp(X(c.x), 11 * u, n - 11 * u), y = clamp(Y(c.z), 11 * u, n - 11 * u), r = (c.suelta ? 6 : 8.5) * u, col = c.k === 'dron' ? CIELO : AMBAR;
      g.globalAlpha = c.estado === 'cae' ? 0.55 + 0.4 * Math.sin(W.time * 6) : 1; g.fillStyle = '#10181a'; g.strokeStyle = c.de === me.team || c.suelta ? col : ROJO; g.lineWidth = 2.2 * u; g.beginPath(); g.rect(x - r, y - r, r * 2, r * 2); g.fill(); g.stroke(); this._espIcono(g, c.k, x, y, r * 1.5, col); g.globalAlpha = 1;
    }
    for (const d of W.drones) {
      const mio = d.team === me.team; if (d.senuelo || !d.alive || (!mio && !this._espSeVe(d))) continue; const x = X(d.c.x), y = Y(d.c.z), r = (d.dueno === me ? 6.5 : 4.5) * u; g.strokeStyle = '#000b'; g.lineWidth = 4 * u; g.lineCap = 'round';
      for (const p of [0, 1]) { if (p) { g.strokeStyle = d.dueno === me ? '#fff' : mio ? CIELO : ROJO; g.lineWidth = 2 * u; } g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } g.lineCap = 'butt';
      if (d.dueno === me && d.modo === 'explorar') { g.globalAlpha = 0.3; g.strokeStyle = CIELO; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(x, y, Math.abs(X(d.c.x + d.R.ve) - x), 0, 7); g.stroke(); g.globalAlpha = 1; }
    }
  },
  _espIcono(g, k, x, y, t, col) { g.save(); g.translate(x - t / 2, y - t / 2); g.scale(t / 24, t / 24); g.fillStyle = col; g.fill(k === 'dron' ? K_DRON : K_ARMA, 'evenodd'); g.restore(); },
  /** Un dron enemigo se marca si se lo tiene a la vista (se mira cada tanto). */
  _espSeVe(d) {
    const W = this.war, cam = this.ctx.camera.position; if (!((d._mt ?? 0) > W.time)) { d._mt = W.time + 0.25; const l = d.c.distanceTo(cam); d._mv = l < 55 && W.seVen(cam, d.c, true) ? W.time + 1.2 : d._mv; } return (d._mv ?? 0) > W.time;
  },

  /* --------------------------------------------------------- en el campo */
  _espMarcas(g, proj, w, h) {
    const W = this.war, me = W.me, cam = this.ctx.camera.position, cx = w / 2, cy = h / 2; if (!W.esp || !me.alive) return; g.font = '500 13px Saira,sans-serif'; const sombra = (t, x, y) => { g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(t, x, y); g.shadowBlur = 0; };
    for (const c of W.cajas) {
      const d = Math.hypot(c.x - cam.x, c.z - cam.z), mia = c.de === me.team; if (c === W.cercaE || d > (c.suelta ? 28 : mia ? 170 : 75)) continue; const p = proj(c.pos, c.alto + (c.suelta ? 1 : 1.7)); if (!p || p.x < 0 || p.x > w || p.y < 60) continue;
      const col = c.k === 'dron' ? CIELO : AMBAR, r = 9; g.globalAlpha = Math.hypot(p.x - cx, p.y - cy) < 60 ? 0.35 : clamp(1.15 - d / 200, 0.45, 0.95); g.fillStyle = 'rgba(12,16,16,.72)'; g.strokeStyle = mia || c.suelta ? col : ROJO; g.lineWidth = 1.6; g.beginPath(); g.rect(p.x - r, p.y - r, r * 2, r * 2); g.fill(); g.stroke(); this._espIcono(g, c.k, p.x, p.y, 15, col);
      g.fillStyle = '#fff'; sombra(c.suelta ? ficha(c).n : Math.round(d) + ' m', p.x, p.y + r + 10); if (d < 40 && !c.suelta) sombra(ficha(c).n, p.x, p.y - r - 9); g.globalAlpha = 1;
    }
    for (const d of W.drones) {
      if (!d.alive || d.senuelo) continue; const mio = d.team === me.team, l = d.c.distanceTo(cam); if (mio ? l > 120 : !this._espSeVe(d)) continue; const p = proj(d.c, 0.55); if (!p) continue; const propio = d.dueno === me;
      g.globalAlpha = clamp(1.1 - l / 120, 0.35, 0.95) * (Math.hypot(p.x - cx, p.y - cy) < 40 && mio ? 0.4 : 1); const col = propio ? '#fff' : mio ? CIELO : ROJO; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; const r = mio ? 5 : 7;
      for (const q of [0, 1]) { if (q) { g.strokeStyle = col; g.lineWidth = 2; } g.beginPath(); if (mio) { g.moveTo(p.x - r, p.y - 4); g.lineTo(p.x, p.y); g.lineTo(p.x + r, p.y - 4); } else { g.moveTo(p.x, p.y - r - 6); g.lineTo(p.x + r, p.y - 6); g.lineTo(p.x, p.y + r - 6); g.lineTo(p.x - r, p.y - 6); g.closePath(); } g.stroke(); }
      if (propio) { g.fillStyle = '#fff'; sombra(`${d.name} ${l > 20 ? Math.round(l) + ' m' : ''}`, p.x, p.y - 15); } else if (!mio && d.hp < d.max) { g.fillStyle = '#0009'; g.fillRect(p.x - 13, p.y + 5, 26, 4); g.fillStyle = ROJO; g.fillRect(p.x - 12, p.y + 6, 24 * clamp01(d.hp / d.max), 2); } g.globalAlpha = 1;
      if (propio && d.T?.alive) { const q = proj(d.T.pos, d.T.isVehicle ? 1.3 : 1.1); if (q) { g.strokeStyle = CIELO; g.lineWidth = 2; const k = clamp(600 / d.T.pos.distanceTo(cam), 9, 40); for (let i = 0; i < 3; i++) { const a = W.time * 1.5 + i * 2.094; g.beginPath(); g.arc(q.x, q.y, k, a, a + 1.1); g.stroke(); } } }
    }
    // adónde lo vas a mandar, mientras se mantiene la tecla
    const A = W.dronApunta; if (A) { const p = A.t ? proj(A.t.pos, A.t.isVehicle ? 1.3 : 1.1) : proj(A.p, 0.1); if (p) { g.strokeStyle = CIELO; g.fillStyle = CIELO; g.lineWidth = 2.5; if (A.t) { g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.stroke(); sombra(`${corto(me.suDron?.name ?? 'Dron')} contra ${A.t.name}`, p.x, p.y + 34); } else { g.beginPath(); g.ellipse(p.x, p.y, 24, 9, 0, 0, 7); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - 30); g.stroke(); this._espIcono(g, 'dron', p.x, p.y - 40, 20, CIELO); } } }
    // lo que marca el arma que llevás: objetivos fijados, clavos para juntar…
    const E = me.esp; if (E?.marcas?.length && E.enMano) for (const M of E.marcas) {
      const q = M.t; if (q && !q.alive) continue; const p = q ? proj(q.pos, q.isVehicle ? 1.3 : 1.05) : proj(M.p, 0); if (!p) continue; const l = (q?.pos ?? M.p).distanceTo(cam), r = M.r ?? clamp((q?.isVehicle ? 1500 : 620) / l, 11, 55), k = M.k ?? 1; g.strokeStyle = M.c ?? (k >= 1 ? ROJO : AMBAR); g.lineWidth = 2.5; const s = r * (1.7 - 0.7 * k);
      if (M.chica) { g.beginPath(); g.arc(p.x, p.y, 5, 0, 7); g.stroke(); } else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(p.x + a * s, p.y + b * s * 0.4); g.lineTo(p.x + a * s, p.y + b * s); g.lineTo(p.x + a * s * 0.4, p.y + b * s); g.stroke(); }
      if (M.n) { g.fillStyle = '#fff'; g.font = '700 15px "Saira Condensed",sans-serif'; sombra(M.n, p.x + s + 9, p.y - s); g.font = '500 13px Saira,sans-serif'; }
    }
  },

  /** La mira de cada arma: `mira.tipo` de su ficha. El calor y la carga van en arco. */
  _espMira(g, E, cx, cy, h, stroke, line, spread) {
    const M = E.A.mira ?? {}, tipo = M.tipo ?? 'cruz', al = 'rgba(255,255,255,.95)', vivo = E.sobre?.alive && E.sobre.team !== E.team, col = E.trabada ? ROJO : vivo ? '#ff9b8f' : al, cam = this.ctx.camera, px = (gr) => (Math.tan((gr * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360)) * (h / 2); const arco = (r, a, b, c, l = 2) => stroke(() => { g.beginPath(); g.arc(cx, cy, r, a, b); g.stroke(); }, c, l);
    if (tipo === 'cruz') { const s = clamp(spread, 4, 90), L = 7; stroke(() => { line(cx - s - L, cy, cx - s, cy); line(cx + s, cy, cx + s + L, cy); line(cx, cy + s, cx, cy + s + L); line(cx, cy - s - L, cx, cy - s); }, col); }
    else if (tipo === 'chorro') { const r = clamp(px(M.grados ?? 8) * (E.dos ? 0.5 : 1), 14, 150); g.globalAlpha = 0.55; for (let i = 0; i < 4; i++) arco(r, i * Math.PI / 2 + 0.45, i * Math.PI / 2 + 1.12, col); g.globalAlpha = 1; stroke(() => line(cx - 1.5, cy, cx + 1.5, cy), col, 3); }
    else if (tipo === 'haz') { arco(3, 0, 7, col, 2); for (let i = 0; i < 3; i++) arco(13, i * 2.094 - 1.9, i * 2.094 - 1.2, col); }
    else if (tipo === 'guia') { const r = M.r ?? 30; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) stroke(() => { g.beginPath(); g.moveTo(cx + a * r, cy + b * r * 0.5); g.lineTo(cx + a * r, cy + b * r); g.lineTo(cx + a * r * 0.5, cy + b * r); g.stroke(); }, col); stroke(() => line(cx - 2, cy, cx + 2, cy), col, 3); }
    else if (tipo === 'filo') { arco(17, -2.5, -0.64, col); stroke(() => line(cx - 1.5, cy, cx + 1.5, cy), col, 3); }
    else if (tipo === 'arco') { const s = clamp(16 - 11 * E.carga, 4, 20); stroke(() => { line(cx - s - 9, cy, cx - s, cy); line(cx + s, cy, cx + s + 9, cy); line(cx, cy + 5, cx, cy + 26); for (const k of [11, 18]) line(cx - 4, cy + k, cx + 4, cy + k); }, col); }
    else if (tipo === 'iman') { for (const a of [-1, 1]) stroke(() => { g.beginPath(); g.arc(cx, cy, 20, a < 0 ? Math.PI * 0.72 : -Math.PI * 0.28, a < 0 ? Math.PI * 1.28 : Math.PI * 0.28); g.stroke(); }, col); stroke(() => line(cx - 1.5, cy, cx + 1.5, cy), col, 3); }
    g.lineCap = 'round'; if (M.calor && E.calor > 0.02) this._arcoCalor(g, cx, cy, clamp01(E.calor), E.trabada, stroke); else if (M.carga && E.carga > 0.02) { arco(30, Math.PI * 0.25, Math.PI * 0.75, 'rgba(255,255,255,.25)', 3); arco(30, Math.PI * 0.75 - Math.PI * 0.5 * clamp01(E.carga), Math.PI * 0.75, E.carga >= 1 ? AMBAR : '#fff', 3); } g.lineCap = 'butt';
    if (E.aviso) { g.fillStyle = '#fff'; g.font = '600 15px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(E.aviso, cx, cy + 56); g.shadowBlur = 0; }
  },
};
