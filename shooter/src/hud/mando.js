import { CON_NAVE } from '../battle/ejercito.js';
import { FACCIONES, other } from '../facciones/index.js';
import { esc } from './util.js';
import { ORDEN } from '../facciones/generales.js';

/**
 * MAPA DE MANDO (M) — la batalla desde arriba, en cámara lenta: se eligen escuadrones y vehículos y se les dice adónde ir.
 * También pide la artillería y los cañones de la flota. Se mezcla con HudSystem.
 */
const ORO = '#ffcf6b', ROJO = '#ff6a5f', LENTO = 0.2;
const COSAS = { tanque: ['tanque', 'tanques'], explorador: ['explorador', 'exploradores'], nave: ['nave', 'naves'], avion: ['avión', 'aviones'] };
const SIN = { tanque: 'tanques', explorador: 'exploradores', nave: 'naves', avion: 'aviones', obus: 'obuses', aa: 'antiaéreos' };

export const HUDMANDO = {
  _mandoDom() {
    return `<section id="mando" class="scr"><div class="mm"><canvas id="mmap"></canvas></div><div class="mp"><div class="mc"><h2>Mapa de mando</h2><p id="mPl" hidden></p><p id="mAy" role="status"></p><h3>Elegir</h3>
      <div class="fi"><button data-f="todo">Todos</button><button data-f="pie">A pie</button><button data-f="motor">Vehículos</button><button data-f="nada">Ninguno</button></div>
      <div id="mG"></div><h3>Orden directa</h3><div class="fi" id="mO"><button data-o="libre">Que decida el comando</button><button data-o="sigue">Que me siga mi escuadrón</button></div><div id="mF"></div><p id="mR"></p></div>
      <div class="pie"><button class="btn" id="mX">Volver al combate</button></div></div></section>`;
  },
  _mandoEventos() {
    const $ = this.$, cv = $('mmap'); this._mS = new Set(); this._mf = null;
    $('mX').onclick = () => this.mando(false);
    $('mando').querySelector('.fi').onclick = (e) => { const f = e.target.dataset.f; if (!f) return; this._mS.clear(); for (const g of this.war.grupos()) if (f === 'todo' || (f === 'pie' && g.sq) || (f === 'motor' && g.v)) this._mS.add(g.id); this._mf = null; this._mandoVe(true); };
    $('mG').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.g; this._mS.has(id) ? this._mS.delete(id) : this._mS.add(id); this._mf = null; this._mandoVe(true); };
    $('mO').onclick = (e) => { const o = e.target.dataset.o; if (!o) return; if (o === 'sigue') this.war.ordenar('sigue'); else this._manda(o); this._mandoVe(true); };
    $('mF').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.u === 'gen' && !ORDEN[this.war.generalDe().C.o].apunta) { this._mAviso = this.war.ordenGeneral(this.war.me.team, null, this.war.me) ? 'Orden dada' : 'Ahora no se puede'; this._mf = null; return this._mandoVe(true); } this._mf = this._mf === b.dataset.u ? null : b.dataset.u; this._mandoVe(true); };
    const lugar = (e) => { const r = cv.getBoundingClientRect(), H = this.world.map.half; return { x: e.clientX - r.left, y: e.clientY - r.top, k: (2 * H) / r.width, H }; };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = lugar(e); this._mD = { ...p, x1: p.x, y1: p.y, b: e.button }; try { cv.setPointerCapture(e.pointerId); } catch { /* evento sintético */ } });
    cv.addEventListener('pointermove', (e) => { const D = this._mD, p = lugar(e); this._mP = p; if (D) { D.x1 = p.x; D.y1 = p.y; D.mueve ||= Math.hypot(p.x - D.x, p.y - D.y) > 9; } });
    cv.addEventListener('pointerleave', () => { this._mP = null; }); cv.addEventListener('pointercancel', () => { this._mD = null; });
    cv.addEventListener('pointerup', (e) => { const D = this._mD; this._mD = null; if (!D) return; if (D.mueve && !D.b && !this._mf) this._mandoCaja(D, e.shiftKey); else this._mandoClic(D, e.shiftKey); this._mandoVe(true); });
    this.ctx.events.on('war:agotado', ({ team, kind }) => { if (!this._live()) return; const mio = team === this.war.me.team; this.banner(mio ? `Nos quedamos sin ${SIN[kind]}` : `Se quedaron sin ${SIN[kind]}`, mio ? 'No quedan repuestos en esta batalla' : '', team); });
    this.ctx.events.on('war:fuego', ({ team, mar, x, z }) => { const me = this.war.me; if (!this._live() || team === me.team || !me.alive || Math.hypot(x - me.pos.x, z - me.pos.z) > 32) return; this.banner(mar ? 'Tiran desde el mar' : 'Artillería enemiga', 'Cae donde estás parado. Corré', team); this.ctx.get('audio').ui?.('damage', 0.8); });
  },

  /** Abre o cierra el mapa. */
  mando(si) {
    const W = this.war; if (si === (this.screen === 'mando')) return;
    if (si) {
      if (W.over || W.sab || !W.permite('mando') || !W.running || this.attract || !['play', 'deploy'].includes(this.screen)) return;
      const V = new Set(W.grupos().map((g) => g.id)); for (const id of this._mS) if (!V.has(id)) this._mS.delete(id);
      this._mf = W.bestiaLista ? 'bes' : null; if (this._mf === 'gen') this._mf = null; this._mD = null; this._mAviso = ''; this.show('mando'); this.ctx.input.sordo = true; this.ctx.time.scale = LENTO; this._mandoVe(true);
    } else {
      this.show(W.me.alive || W.me.caido ? 'play' : 'deploy'); if (this.screen === 'play' && !this.touch && !this.ctx.input.dragLook) this.ctx.input.requestPointerLock();
    }
  },

  /** Lo que hay bajo un punto del mapa, en píxeles de pantalla. */
  _bajo(D) {
    const W = this.war, me = W.me, cerca = (L, max, y = (q) => q) => { let b = null, bd = max; for (const o of L) { const p = y(o), d = Math.hypot((p.x + D.H) / D.k - D.x, (p.z + D.H) / D.k - D.y); if (d < bd) { bd = d; b = o; } } return b; };
    const ene = [...W.soldiers.filter((s) => s.alive && s.team !== me.team && !(s.vehicle && !s.vehicle.def.fija) && s.spotted > W.time), ...W.vehicles.filter((v) => v.alive && v.team === other(me.team) && v.viva)];
    return { g: cerca(W.grupos().filter((g) => g.hay), 17), e: cerca(ene, 15, (s) => s.pos), f: cerca(W.flags, 24), toca: cerca(W.flags, 11), pos: { x: D.x * D.k - D.H, z: D.y * D.k - D.H } };
  },
  _mandoCaja(D, suma) {
    const a = Math.min(D.x, D.x1), b = Math.max(D.x, D.x1), c = Math.min(D.y, D.y1), d = Math.max(D.y, D.y1); if (!suma) this._mS.clear();
    for (const g of this.war.grupos()) { const x = (g.x + D.H) / D.k, y = (g.z + D.H) / D.k; if (g.hay && x >= a && x <= b && y >= c && y <= d) this._mS.add(g.id); }
    this._mAviso = '';
  },
  _mandoClic(D, suma) {
    const W = this.war, B = this._bajo(D), S = this._mS, son = (k) => this.ctx.get('audio').ui?.(k, 0.6); this._mAviso = '';
    if (this._mf === 'gen') { const q = B.e?.pos ?? B.f ?? B.pos; if (W.ordenGeneral(W.me.team, { x: q.x, z: q.z }, W.me)) { this._mAviso = 'Orden dada'; son('kill'); } else { this._mAviso = 'Ahora no se puede'; son('damage'); } this._mf = null; return; }
    if (this._mf) {
      if (this._mf === 'bes') { const q = B.e?.pos ?? B.f ?? B.pos; if (W.bestiaTira({ x: q.x, z: q.z })) { this._mf = null; this._mAviso = 'Va para allá. No te acerques'; son('kill'); } else { this._mAviso = 'Todavía está cargando'; son('damage'); } return; }
      const mar = this._mf === 'mar', p = B.f ?? B.pos, q = B.e?.pos ?? p; if (W.pideFuego({ x: q.x, z: q.z }, { mar })) { this._mf = null; this._mAviso = 'Va la andanada. No te acerques'; son('kill'); } else { this._mAviso = 'Todavía están cargando'; son('damage'); } return;
    }
    if (B.g && !D.b && !(S.size && !S.has(B.g.id) && !suma && (B.f || B.e))) { if (S.has(B.g.id)) S.delete(B.g.id); else { if (!suma && !this.touch) S.clear(); S.add(B.g.id); } return; }
    if (!S.size) { this._mAviso = 'Primero elegí a quién mandar'; return; }
    if (B.e && !B.toca) this._manda('ataca', { blanco: B.e }); else if (B.f) this._manda('punto', { f: B.f });
    else {
      const N = W.world.nav, L = W.grupos().filter((g) => S.has(g.id)), q = { x: B.pos.x, z: B.pos.z }; if (N.blocked(q.x, q.z)) N.libreCerca(W.me.team, q.x, q.z, 10, q);
      if (N.dist(W.me.team, q.x, q.z) > 1e8 && !L.every((g) => g.v?.def.fly)) { this._mAviso = 'Ahí no se puede llegar'; son('damage'); return; } this._manda('aca', { pos: q });
    }
  },
  _manda(tipo, o = {}) {
    const W = this.war, L = W.grupos().filter((g) => this._mS.has(g.id)); if (!L.length) { this._mAviso = 'Primero elegí a quién mandar'; return; }
    if (W.mandar(L, tipo, o)) { const n = L.length > 1 ? `${L.length} grupos` : L[0].nombre, v = L.length > 1; this._mAviso = `${n}: ${{ punto: o.f && `${o.f.owner === W.me.team ? (v ? 'defienden' : 'defiende') : v ? 'van a tomar' : 'va a tomar'} ${o.f.name}`, aca: v ? 'van para ahí' : 'va para ahí', ataca: o.blanco && `${v ? 'atacan' : 'ataca'} a ${o.blanco.name}`, libre: v ? 'deciden por su cuenta' : 'decide por su cuenta' }[tipo]}`; this.ctx.get('audio').ui?.('hitmarker', 0.6); }
  },
  /** «132 refuerzos, 3 tanques y 1 avión», o nada si la batalla es sin límite. */
  _reservas(t = this.war.me.team) {
    const J = this.war.ejer?.[t]; if (!J) return ''; const L = [`${this.war.tickets[t]} refuerzos`]; for (const k in COSAS) if (J.campo[k] && (k !== 'nave' || CON_NAVE.has(this.world.map.id))) L.push(J.vidas[k] ? `${J.vidas[k]} ${COSAS[k][J.vidas[k] === 1 ? 0 : 1]}` : `ni ${{ tanque: 'un tanque', explorador: 'un explorador', nave: 'una nave', avion: 'un avión' }[k]}`);
    return L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0];
  },

  /** Cada cuadro con el mapa abierto. */
  _mandoCuadro(raw) { if (this.war.over && !this._endT) return; this._mVT = (this._mVT ?? 0) - raw; this._mandoVe(this._mVT <= 0); },
  _mandoVe(panel) {
    const W = this.war, cv = this.$('mmap'), r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), n = Math.max(200, Math.round(r.width * dpr)); if (cv.width !== n) cv.width = cv.height = n; cv._u = dpr * 1.05;
    const G = W.grupos(), me = W.me; if (panel) { this._mVT = 0.2; this._mandoPanel(G); }
    this._map(cv, true); const g = cv.getContext('2d'), H = this.world.map.half, X = (x) => ((x + H) / (2 * H)) * n, Y = (z) => ((z + H) / (2 * H)) * n, u = cv._u;
    for (const F of W._fuego) if (F.team === me.team) this._mandoAro(g, X(F.x), Y(F.z), (Math.max(F.T.r, F.T.colosal ? F.T.radio : 0) / (2 * H)) * n, ROJO, u);
    // el plan del comandante: adónde manda a los que no tienen una orden tuya
    const pl = W.planEnPalabras?.(); g.lineWidth = 1.6 * u; g.strokeStyle = 'rgba(255,255,255,.42)'; g.fillStyle = 'rgba(255,255,255,.6)';
    for (const q of G) {
      if (!q.hay || q.vacio || (q.orden && q.orden.tipo !== 'libre')) continue; const f = q.sq ? q.sq.cmd?.f : W.flagById[q.v.meta]; if (!f) continue;
      const a = X(q.x), b = Y(q.z), dx = X(f.x) - a, dy = Y(f.z) - b, l = Math.hypot(dx, dy); if (l < 40 * u) continue; const i = 13 * u / l, e = 1 - 17 * u / l, x = a + dx * e, y = b + dy * e, c = Math.atan2(dy, dx);
      g.beginPath(); g.moveTo(a + dx * i, b + dy * i); g.lineTo(x, y); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(c - 0.45) * 9 * u, y - Math.sin(c - 0.45) * 9 * u); g.lineTo(x - Math.cos(c + 0.45) * 9 * u, y - Math.sin(c + 0.45) * 9 * u); g.fill();
    }
    if (pl?.f) { g.strokeStyle = ORO; g.lineWidth = 2.2 * u; g.beginPath(); g.arc(X(pl.f.x), Y(pl.f.z), 19 * u, 0, 7); g.stroke(); }
    // adónde va cada uno
    for (const q of G) {
      const o = q.orden, on = this._mS.has(q.id); if (!q.hay || !o || ['libre', 'sigue', 'sube'].includes(o.tipo)) continue; const O = o.tipo === 'punto' ? o.f : W.flagById[q.mia ? 'ord' : o.campo]; if (!O) continue;
      const x = X(O.x), y = Y(O.z), at = o.tipo === 'ataca'; g.strokeStyle = at ? ROJO : on ? ORO : 'rgba(255,255,255,.6)'; g.lineWidth = (on ? 2.4 : 1.4) * u; g.setLineDash([7 * u, 5 * u]); g.beginPath(); g.moveTo(X(q.x), Y(q.z)); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
      if (o.tipo !== 'punto') { g.beginPath(); g.arc(x, y, 7 * u, 0, 7); g.moveTo(x - 11 * u, y); g.lineTo(x - 4 * u, y); g.moveTo(x + 4 * u, y); g.lineTo(x + 11 * u, y); g.moveTo(x, y - 11 * u); g.lineTo(x, y - 4 * u); g.moveTo(x, y + 4 * u); g.lineTo(x, y + 11 * u); g.stroke(); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const q of G) {
      if (!q.hay) continue; const x = X(q.x), y = Y(q.z), on = this._mS.has(q.id), a = 9 * u;
      if (q.sq) { g.fillStyle = on ? ORO : q.mia ? '#3b3216' : '#141b1b'; g.strokeStyle = on ? '#fff' : q.mia ? ORO : FACCIONES[me.team].hud; g.lineWidth = 2 * u; g.beginPath(); g.roundRect(x - a, y - a, a * 2, a * 2, 4 * u); g.fill(); g.stroke(); g.fillStyle = on ? '#1a1608' : '#fff'; g.font = `700 ${14 * u}px "Saira Condensed",sans-serif`; g.fillText(q.n, x, y + u); }
      else if (on) { g.strokeStyle = ORO; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(x, y, 14 * u, 0, 7); g.stroke(); }
    }
    if (me.alive) { const x = X(me.pos.x), y = Y(me.pos.z), a = 10 * u; g.save(); g.translate(x, y); g.rotate(-me.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(0, -a); g.lineTo(a * 0.7, a * 0.8); g.lineTo(0, a * 0.4); g.lineTo(-a * 0.7, a * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    const D = this._mD, P = this._mP; if (D?.mueve && !this._mf) { const k = n / r.width; g.strokeStyle = ORO; g.fillStyle = 'rgba(255,207,107,.14)'; g.lineWidth = 1.5 * u; g.beginPath(); g.rect(D.x * k, D.y * k, (D.x1 - D.x) * k, (D.y1 - D.y) * k); g.fill(); g.stroke(); }
    if (this._mf === 'gen' && P && W.generalDe()) { const k = n / r.width, q = 2 * H / n; this._genTraza(g, this._genForma(W.generalDe().C.o, me.team, { x: P.x * k * q - H, z: P.y * k * q - H }).map((p) => ({ x: X(p.x), y: Y(p.z) })), ORO, u); }
    else if (this._mf && P) { const k = n / r.width; this._mandoAro(g, P.x * k, P.y * k, ((this._mf === 'bes' ? Math.max(FACCIONES[me.team].bestia.fuego.T.r, FACCIONES[me.team].bestia.fuego.T.radio) : this._mf === 'mar' ? 15 : 12) / (2 * H)) * n, ROJO, u); }
  },
  _mandoAro(g, x, y, r, col, u) { r = Math.max(r, 9 * u); g.strokeStyle = col; g.fillStyle = 'rgba(255,106,95,.2)'; g.lineWidth = 2.4 * u; g.setLineDash([6 * u, 4 * u]); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); },

  _mandoPanel(G) {
    const W = this.war, $ = this.$, S = this._mS, A = W.apoyo;
    const h = G.map((g) => `<button data-g="${g.id}" aria-pressed="${S.has(g.id)}" class="${g.hay ? '' : 'no'}"><b>${g.sq ? `<i class="nu${g.mia ? ' mi' : ''}">${g.n}</i>` : ''}${esc(g.nombre)}</b><em>${g.sq ? `${g.vivos} de ${g.total}` : g.hay ? Math.round(g.vida * 100) + ' %' : ''}</em><span>${esc(W.ordenEnPalabras(g))}</span></button>`).join(''); if (this._mGh !== h) { this._mGh = h; $('mG').innerHTML = h; }
    const Z = this._besFuego(); if ((this._mf === 'bes' && !Z?.lista) || (this._mf === 'gen' && W.genTraba())) this._mf = null;
    const n = S.size, f = A ? [['art', 'Artillería', A.tiros], ['mar', 'Cañones de la flota', A.mar]].filter((x, i) => !W.permite('fuego') ? false : W.ejer ? W.ejer[W.me.team][i ? 'mar' : 'art'] : !i) : [], carga = W._fuego.some((F) => F.team === W.me.team && !F.bestia && !F.ciudad && !F.gen) || W.time < (A?.listo ?? 0);
    const hf = this._genBoton() + f.map(([k, t, q]) => `<button data-u="${k}" aria-pressed="${this._mf === k}" ${q ? '' : 'disabled'}><b>${t}</b><em>${q ? (q === 1 ? 'queda 1' : `quedan ${q}`) : 'sin tiros'}</em>${q && carga ? '<span>Cargando</span>' : ''}</button>`).join('') + (Z ? `<button data-u="bes" aria-pressed="${this._mf === 'bes'}" ${Z.lista ? '' : 'disabled'}><b>${esc(Z.n)}</b><em>${Z.lista ? 'listo' : Z.tira ? 'tirando' : `${Math.round(Z.k * 20) * 5} %`}</em>${Z.salvas != null ? `<span>${Z.salvas === 1 ? 'Queda una andanada' : `Quedan ${Z.salvas} andanadas`}</span>` : ''}</button>` : ''); if (this._mFh !== hf) { this._mFh = hf; $('mF').innerHTML = hf; }
    $('mO').querySelector('[data-o=libre]').disabled = !n; $('mO').querySelector('[data-o=sigue]').hidden = !W.esc;
    this._set($('mAy'), this._mf ? 'Tocá dónde tiene que caer.' : this._mAviso ? this._mAviso + '.' : n ? 'Tocá el mapa: un punto para tomarlo o defenderlo, un enemigo para atacarlo, o cualquier lugar para ir.' : `Elegí a quién mandar, en la lista o en el mapa.${this.touch ? '' : ' Arrastrando elegís varios.'}`);
    const pl = W.planEnPalabras?.(); $('mPl').hidden = !pl; if (pl) this._set($('mPl'), `Plan: ${pl.texto[0].toLowerCase() + pl.texto.slice(1)}.`);
    const q = this._reservas(); this._set($('mR'), q ? `Te quedan ${q}.` : ''); this._set($('mX'), W.me.alive || W.me.caido ? 'Volver al combate' : 'Volver al despliegue');
  },
  _mandoTecla(e) {
    if (e.repeat) return; if (e.code === 'KeyM' || e.code === 'Escape') { e.preventDefault(); if (e.code === 'Escape' && (this._mf || this._mS.size)) { this._mf = null; this._mS.clear(); this._mandoVe(true); return; } return this.mando(false); }
    const G = this.war.grupos(), i = /^Digit([1-9])$/.exec(e.code)?.[1]; if (i && G[i - 1]) { const id = G[i - 1].id; this._mS.has(id) ? this._mS.delete(id) : this._mS.add(id); } else if (e.code === 'KeyA') for (const g of G) this._mS.add(g.id); else if (e.code === 'KeyF' && (this.war.apoyo || this.war.bestiaLista)) this._mf = this._mf ? null : this.war.bestiaLista ? 'bes' : this.war.apoyo?.tiros ? 'art' : this.war.apoyo?.mar ? 'mar' : null; else return;
    e.preventDefault(); this._mandoVe(true);
  },
};
