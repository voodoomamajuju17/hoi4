import { clamp, clamp01, angDiff } from '../battle/noise.js';
import { CLASSES } from '../battle/war.js';
import { HERIDO } from '../battle/escuadron.js';
import { FACCIONES } from '../facciones/index.js';

/** Interfaz del escuadrón: panel, radio, rueda de órdenes (Z), marcas de compañeros y heridos. Se mezcla con HudSystem. */
const ORO = '#ffcf6b', ROJO = '#ff6a5f';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const corto = (n) => n.replace(/^(Gdia|Leg)\. /, '');
const nombre = (f) => (f.sitio ? 'el ' + f.name.toLowerCase() : f.name);

export const HUDESC = {
  /** Tecla Z: un toque da la orden según lo que se mira; mantenida abre la rueda. */
  _ordenEntrada(dt) {
    const I = this.ctx.input, W = this.war, me = W.me;
    if (this.screen !== 'play' || !W.esc || !(me.alive) || W.over) { this._cierraRueda(); return; }
    if (I.pressed('KeyZ') || this._ordT) { this._ordT = false; this._z = { t: 0, c: W.contexto() }; }
    const z = this._z; if (!z) return;
    const fin = this.touch ? this._ordFin : !I.held('KeyZ'); this._ordFin = false; z.t += dt;
    if (!z.L && z.t > 0.24 && !fin) { z.L = this._opciones(z.c); I.desvia = z.d = { x: 0, y: 0 }; }
    if (z.L) { const k = Math.hypot(z.d.x, z.d.y), m = 120; if (k > m) { z.d.x *= m / k; z.d.y *= m / k; } z.x = z.d.x; z.y = z.d.y; this.$('radio').style.opacity = 0; const n = z.L.length; z.i = Math.hypot(z.x, z.y) < 26 ? -1 : Math.round((Math.atan2(z.x, -z.y) / (Math.PI * 2)) * n + n) % n; }
    if (!fin) return;
    const o = z.L ? z.L[z.i] : z.c; this._cierraRueda();
    if (o && !o.no) this._ordena(o); else if (o?.no) this.ctx.get('audio').ui?.('damage', 0.3);
  },
  _ordena(o) { const { tipo, ...r } = o; if (tipo === 'fuego') this.war.pideFuego?.(r.pos); else this.war.ordenar(tipo, r); },
  _cierraRueda() { if (!this._z) return; this._z = null; if (this.ctx.input.desvia) this.ctx.input.desvia = null; },
  _opciones(c) {
    const W = this.war, q = W.esc, me = W.me, L = [], P = c.tipo === 'aca' ? c.pos : c.f ? { x: c.f.x, z: c.f.z } : { x: me.pos.x, z: me.pos.z };
    const f = c.tipo === 'punto' ? c.f : W.puntoMirado(), abordo = q.members.some((m) => m.alive && m.vehicle && !m.vehicle.def.fija);
    let v = c.tipo === 'sube' ? c.v : null; if (!v) { let bd = 45; for (const x of W.vehicles) { const d = x.pos.distanceTo(me.pos); if (x.alive && x.team === me.team && !x.def.fija && !x.def.avion && W._enTierra(x) && W._plaza(x) >= 0 && d < bd) { bd = d; v = x; } } }
    L.push({ tipo: 'sigue', n: 'Síganme' });
    if (f) L.push({ tipo: 'punto', f, n: f.owner === me.team ? 'Defiendan' : 'Tomen', s: nombre(f) });
    L.push(c.tipo === 'ataca' ? { tipo: 'ataca', blanco: c.blanco, n: 'Ataquen', s: corto(c.blanco.name) } : { no: true, n: 'Ataquen', s: 'mirá un blanco' });
    L.push({ tipo: 'libre', n: 'A su criterio' });
    if (abordo) L.push({ tipo: 'baja', n: 'Bajen' }); else L.push(v ? { tipo: 'sube', v, n: 'Suban', s: v.name } : { no: true, n: 'Suban', s: 'sin vehículo cerca' });
    L.push({ tipo: 'aca', pos: P, n: 'Cubran acá' });
    if (W.apoyo) { const A = W.apoyo, q = A.tiros || A.mar, n = A.tiros || !A.mar ? 'Artillería' : 'Flota'; L.push(q > 0 && c.pos ? { tipo: 'fuego', pos: c.pos, n, s: q === 1 ? 'queda 1' : `quedan ${q}` } : { no: true, n, s: q > 0 ? 'mirá el suelo' : 'sin tiros' }); }
    return L;
  },

  _escTexto() {
    const q = this.war.esc, o = q.orden, f = o.f, t = this.war.me.team;
    if (q.lejos && o.tipo === 'sigue') return 'Lejos: pelean por su cuenta';
    return { sigue: 'Te siguen', punto: f && `${f.owner === t ? 'Defienden' : 'Van a tomar'} ${nombre(f)}`, aca: 'Cubren la posición', ataca: o.blanco && `Atacan a ${corto(o.blanco.name)}`, sube: o.v && `Suben a ${o.v.name}`, libre: 'Por su cuenta' }[o.tipo];
  },
  /** Panel: orden vigente y estado de cada uno. */
  _escPanel() {
    const W = this.war, q = W.esc, E = this.$('esc'); if (E.hidden !== !q) E.hidden = !q; if (!q) return;
    if (this._escN !== q) { this._escN = q; E.lastElementChild.innerHTML = q.members.map((m) => `<div class="mi"><b>${esc(corto(m.name))}</b><span></span><div class="b"><i></i></div></div>`).join(''); }
    this._set(E.children[0].lastElementChild, this._escTexto());
    q.members.forEach((m, i) => {
      const d = E.lastElementChild.children[i], C = m.caido, st = m.alive ? (m.auxilia ? 'socorre' : m.vehicle ? m.vehicle.name : CLASSES[m.cls].name) : C ? (C.k > 0 ? 'lo levantan' : `herido ${Math.max(0, Math.ceil(HERIDO.espera - C.t))}`) : `vuelve en ${Math.max(1, Math.ceil(m.respawnT))}`;
      this._set(d.children[1], st); const c = m.alive ? '' : C ? 'he' : 'mu'; if (d._c !== c) { d._c = c; d.className = 'mi ' + c; }
      d.lastElementChild.firstElementChild.style.width = (m.alive ? m.hp : C ? (1 - C.t / HERIDO.espera) * 100 : 0) + '%';
    });
  },
  _radio({ quien, texto }) { if (!this._live()) return; const r = this.$('radio'); r.innerHTML = `<b>${esc(corto(quien.name))}</b> ${esc(texto)}`; r.style.opacity = 1; this._rT = 3.4; },

  /** Pantalla del jugador herido. */
  _caidoVe() {
    const W = this.war, me = W.me, C = me.caido, D = this.$('caido'); if (D.hidden !== !C) D.hidden = !C; if (!C) return;
    const a = C.ayuda, d = a ? Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) : 0;
    const maq = !FACCIONES[me.team].vivo;
    this._set(D.children[0], C.k > 0 ? (maq ? 'Te están reparando' : 'Te están levantando') : maq ? 'Unidad dañada' : 'Estás herido');
    this._set(D.children[1], C.k > 0 ? corto(C.por.name) : a ? `${corto(a.name)} viene a ${maq ? 'repararte' : 'levantarte'}, está a ${Math.round(d)} m` : 'Nadie puede llegar todavía');
    D.children[2].firstElementChild.style.width = (C.k > 0 ? C.k : 1 - C.t / HERIDO.jugador) * 100 + '%'; D.children[2].classList.toggle('sube', C.k > 0);
    this._set(D.children[3], `${this.touch ? 'Mantené Saltar' : 'Mantené Espacio'} para volver a desplegar${me.respawnT > 0 ? '' : ' ya'}`);
  },

  _barraC(g, x, y, r, k, col) { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(k)); g.stroke(); g.lineCap = 'butt'; },

  _escMarcas(g, proj, w, h) {
    const W = this.war, q = W.esc, me = W.me, cam = this.ctx.camera, cx = w / 2, cy = h / 2, sombra = (t, x, y) => { g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(t, x, y); g.shadowBlur = 0; };
    // heridos propios
    for (const s of W.soldiers) {
      const C = s.caido; if (!C || s.isPlayer || s.team !== me.team) continue; const mia = s.squad.mia, d = Math.hypot(C.x - cam.position.x, C.z - cam.position.z); if (d > (mia ? 200 : 35)) continue;
      const p = proj(C, 0.9); if (!p) continue; p.x = clamp(p.x, 26, w - 26); p.y = clamp(p.y, 140, h - 120); const r = mia ? 11 : 8.5, T = mia ? HERIDO.espera : Math.max(8, C.t + (s.respawnT ?? 0));
      g.globalAlpha = mia ? 0.95 : 0.75; g.fillStyle = 'rgba(12,16,16,.7)'; g.beginPath(); g.arc(p.x, p.y, r + 3, 0, 7); g.fill(); g.strokeStyle = mia ? ORO : '#eef0ea'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, r + 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (C.k > 0 ? C.k : clamp01(1 - C.t / T))); g.stroke();
      g.fillStyle = C.k > 0 ? '#a4dc72' : '#fff'; const k = r * 0.24, l = r * 0.62; g.fillRect(p.x - k, p.y - l, k * 2, l * 2); g.fillRect(p.x - l, p.y - k, l * 2, k * 2);
      g.font = '500 13px Saira,sans-serif'; if (mia || d < 14) { g.fillStyle = '#fff'; sombra(`${corto(s.name)} ${Math.round(d)} m`, p.x, p.y + r + 13); } g.globalAlpha = 1;
    }
    if (W._ocAux && W.auxilio?.caido) { this._barraC(g, cx, cy, 46, W.auxilio.caido.k, ORO); g.fillStyle = '#fff'; g.font = '600 18px "Saira Condensed",sans-serif'; sombra((FACCIONES[me.team].vivo ? 'Levantando a ' : 'Reparando a ') + corto(W.auxilio.name), cx, cy + 72); }
    for (const F of W._fuego) { if (F.team !== me.team && Math.hypot(F.x - me.pos.x, F.z - me.pos.z) > 45) continue; const p = proj(F, 0.5); if (!p) continue; const r = clamp(8200 / Math.max(20, Math.hypot(F.x - cam.position.x, F.z - cam.position.z)), 16, 130); g.strokeStyle = ROJO; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.4, 0, 0, 7); g.stroke(); g.setLineDash([]); g.font = '600 15px Saira,sans-serif'; g.fillStyle = '#fff'; { const q = (F.bestia ? F.bestia.F.n : F.mar ? 'Cañones de la flota' : 'Artillería') + (F.team !== me.team && !F.bestia ? ' enemiga' : ''); sombra(F.n === F.T.n ? `${q} en ${Math.ceil(F.t)}` : q, p.x, p.y - r * 0.4 - 14); } }
    if (!q) return;
    // compañeros de escuadrón, siempre a la vista
    for (const m of q.members) {
      if (!m.alive || (m.vehicle && !m.vehicle.def.fija)) continue; const d = m.pos.distanceTo(cam.position), p = proj(m.pos, 2.2); if (!p || d > 260) continue;
      g.globalAlpha = clamp(1.15 - d / 260, 0.4, 0.95); g.fillStyle = ORO; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; const r = 6; g.beginPath(); g.moveTo(p.x - r, p.y - r); g.lineTo(p.x, p.y - r * 0.4); g.lineTo(p.x + r, p.y - r); g.lineTo(p.x, p.y + r * 0.7); g.closePath(); g.stroke(); g.fill();
      if (d < 55 || Math.hypot(p.x - cx, p.y - cy) < 90) { g.font = '500 13px Saira,sans-serif'; sombra(d > 30 ? `${corto(m.name)} ${Math.round(d)} m` : corto(m.name), p.x, p.y - 15); } g.globalAlpha = 1;
    }
    // adónde apunta la orden
    const o = q.orden, O = W.flagById.ord;
    if (o.tipo === 'ataca' && o.blanco.alive) { const b = o.blanco, p = proj(b.pos, b.isVehicle ? 1.3 : 1.1); if (p) { const r = clamp((b.isVehicle ? 2600 : 900) / b.pos.distanceTo(cam.position), 12, 70); g.strokeStyle = ROJO; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(p.x, p.y, r, i * Math.PI / 2 + 0.35, i * Math.PI / 2 + 1.22); g.stroke(); } } }
    else if (o.tipo === 'aca') { const p = proj(O, 0.2), d = Math.hypot(O.x - cam.position.x, O.z - cam.position.z); if (p && d < 220) { g.globalAlpha = 0.9; g.strokeStyle = ORO; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - 26); g.stroke(); g.fillStyle = ORO; g.beginPath(); g.moveTo(p.x, p.y - 28); g.lineTo(p.x + 17, p.y - 22); g.lineTo(p.x, p.y - 15); g.fill(); g.font = '500 13px Saira,sans-serif'; sombra(Math.round(d) + ' m', p.x + 4, p.y + 11); g.globalAlpha = 1; } }
    else if (o.tipo === 'punto') { const f = o.f, k = f.cloth?.userData.k ?? 1, p = f.cloth ? proj({ x: f.px, y: f.y, z: f.pz }, 12.5 * k + (f.r ? 0.6 : 0)) : proj(f, 3); if (p && p.x > 0 && p.x < w && p.y > 0) { p.y = Math.max(p.y, f.cloth ? 132 : 150); g.strokeStyle = ORO; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.stroke(); } }
  },

  _rueda(g, cx, cy) {
    const z = this._z, L = z.L, n = L.length, R = Math.min(190, cy * 0.62), r0 = 54;
    g.fillStyle = 'rgba(8,11,11,.35)'; g.beginPath(); g.arc(cx, cy, R + 14, 0, 7); g.fill();
    for (let i = 0; i < n; i++) {
      const o = L[i], a = (i / n) * Math.PI * 2 - Math.PI / 2, m = Math.PI / n - 0.025, on = i === z.i;
      g.beginPath(); g.arc(cx, cy, on ? R + 8 : R, a - m, a + m); g.arc(cx, cy, r0, a + m, a - m, true); g.closePath(); g.fillStyle = on ? (o.no ? 'rgba(110,116,112,.8)' : 'rgba(255,207,107,.95)') : 'rgba(18,24,24,.82)'; g.fill();
      const x = cx + Math.cos(a) * (R + r0) * 0.5, y = cy + Math.sin(a) * (R + r0) * 0.5; g.fillStyle = on && !o.no ? '#1a1608' : o.no ? 'rgba(238,240,234,.45)' : '#fff';
      g.font = '600 17px "Saira Condensed",sans-serif'; g.fillText(o.n, x, o.s ? y - 8 : y); if (o.s) { g.font = '500 12.5px Saira,sans-serif'; const M = R * 0.62; let t = o.s; while (g.measureText(t).width > M && t.length > 4) t = t.slice(0, -2) + '…'; g.fillText(t, x, y + 9); }
    }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + clamp(z.x ?? 0, -40, 40), cy + clamp(z.y ?? 0, -40, 40), 5, 0, 7); g.fill();
  },

  /** En el minimapa: compañeros en dorado, heridos con cruz y la orden. */
  _escMapa(g, X, Y, u, tri) {
    const W = this.war, q = W.esc; for (const s of W.soldiers) { const C = s.caido; if (!C || s.team !== W.me.team || s.isPlayer) continue; const x = X(C.x), y = Y(C.z), a = 5.5 * u, b = 2 * u; g.fillStyle = s.squad.mia ? ORO : '#fff'; g.fillRect(x - b, y - a, b * 2, a * 2); g.fillRect(x - a, y - b, a * 2, b * 2); }
    if (!q) return; for (const m of q.members) if (m.alive && !(m.vehicle && !m.vehicle.def.fija)) tri(X(m.pos.x), Y(m.pos.z), m.yaw, 8.5 * u, ORO);
    if (q.orden.tipo === 'aca') { const O = W.flagById.ord, x = X(O.x), y = Y(O.z); g.strokeStyle = ORO; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(x, y, 8 * u, 0, 7); g.moveTo(x - 4 * u, y); g.lineTo(x + 4 * u, y); g.moveTo(x, y - 4 * u); g.lineTo(x, y + 4 * u); g.stroke(); }
  },
  _escPrompt() { const W = this.war; return W._ocAux || !W.auxilio ? '' : `<kbd>E</kbd>Mantené para ${FACCIONES[W.me.team].vivo ? 'levantar' : 'reparar'} a ${esc(corto(W.auxilio.name))}`; },
};
