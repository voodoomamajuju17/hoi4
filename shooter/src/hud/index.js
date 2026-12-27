import * as THREE from 'three';
import { MAPS } from '../battle/maps.js';
import { CIELOS, cieloPara } from '../battle/cielos.js';
import { HUDMANDO } from './mando.js';
import { HUDEJER } from './ejercito.js';
import { CLASSES } from '../battle/war.js';
import { FACCIONES, ORDEN, PRINCIPALES, bandos, other } from '../facciones/index.js';
import { EQUIPO, nombreArma } from '../battle/arsenal.js';
import { SKILL } from '../battle/bots.js';
import { clamp, clamp01, angDiff, damp } from '../battle/noise.js';
import { HUDSAB } from './sabotaje.js';
import { FORTALEZAS } from '../facciones/fortalezas.js';
import { HUDBESTIAS } from './bestias.js';
import { HUDESC } from './escuadron.js';
import { HUDCAMP } from './campana.js';
import { HUDARM } from './armeria.js';
import { HUDMUNDO } from './mundo.js';

const store = {
  get(k, d) { try { return localStorage.getItem('mag2100.' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mag2100.' + k, v); } catch { /* sin almacenamiento */ } },
};
const COL = Object.fromEntries(ORDEN.map((t) => [t, FACCIONES[t].hud]));
const KEYS = [['W A S D', 'moverse'], ['Mouse', 'apuntar y disparar'], ['Clic derecho', 'mira'], ['Shift', 'correr'], ['C', 'agacharse'], ['Espacio', 'saltar'], ['R', 'recargar'], ['1 2 / rueda', 'cambiar arma'], ['G', 'granada o el equipo que hayas elegido'], ['H', 'granada de humo'], ['T', 'cambiar de munición, a pie o en un vehículo'], ['1 a 4', 'cambiar de puesto en un vehículo'], ['Q', 'habilidad de clase'], ['E', 'subir o bajar de un vehículo, avión o arma fija'], ['Z', 'orden al escuadrón según lo que mirás; mantenida, elegís'], ['M', 'mapa de mando: órdenes a todo el ejército y artillería'], ['E (mantener)', 'levantar a un herido'], ['F', 'golpe cuerpo a cuerpo'], ['V', 'cámara del vehículo'], ['Tab', 'marcador'], ['Esc', 'pausa'], ['E (mantener)', 'también arma o desarma la carga'], ['B', 'soltar la carga']];
const VKEYS = { land: 'Clic: cañón. Espacio: ametralladora. T: munición. 1 y 2: puestos. E: bajar.', EFE_bestia: 'Clic: cañón. Espacio: ametralladora. 1 y 2: puestos. E: bajar. Sin que le peguen, se cura.', ASC_bestia: 'Clic: cañones. Espacio: ametralladora. E: bajar. Gira en el lugar.', ZJP_bestia: 'Clic: cañones de riel. Espacio: katana. E: bajar.', APF_bestia: 'Clic: cañón. Espacio: ametralladora. 1 a 6: puestos. E: bajar. Va por el agua.', buggy: 'Clic: ametralladora, si no hay artillero. 1 a 4: puestos. E: bajar.', fly: 'W/S: avanzar y frenar. Espacio/C: subir y bajar. Clic: autocañón. Clic derecho: cohetes. T: munición. 1 a 4: puestos. E: saltar.',
  art: 'Clic: disparar en ráfagas. Clic derecho: acercar. Números: cambiar de puesto. E: bajar.', pas: 'Vas de acompañante. Números: cambiar de puesto. E: bajar.',
  mg: 'Clic: disparar en ráfagas, se recalienta. Clic derecho: acercar. E: soltar.', aa: 'Clic: disparar. Los proyectiles estallan cerca de naves y aviones: apuntá adelante. T: munición perforante. E: bajar.', obus: 'Mouse: rumbo y alcance. Clic derecho: ver el blanco desde arriba. Clic: fuego. T: humo. E: dejar.',
  bombas: 'El morro sigue a la mira. W/S: acelerador. A/D: ladear. Clic: cañones. Clic derecho: bombas en el círculo. T: munición. E: saltar.', misiles: 'El morro sigue a la mira. W/S: acelerador. A/D: ladear. Clic: cañones. Clic derecho: misiles, siguen al blanco marcado. T: munición. E: saltar.' };
const ayuda = (v, i = 0) => VKEYS[i ? (v.def.puestos[i].arma ? 'art' : 'pas') : v.def.avion ? FACCIONES[v.bando].avion : v.def.fija ? v.kind : v.kind === 'bestia' ? v.bando + '_bestia' : v.def.fly ? 'fly' : v.kind === 'tanque' ? 'land' : 'buggy'];
const ARMA = { mg: 'Ametralladora pesada', aa: 'Cañones antiaéreos', obus: 'Obús', bombas: 'Cañones y bombas', misiles: 'Cañones y misiles', EFE_bestia: 'Cañón y ametralladora', ASC_bestia: 'Dos cañones y ametralladora', ZJP_bestia: 'Cañones de riel y katana', APF_bestia: 'Cañón y ametralladora' };
/** Los dos bandos elegidos la última vez (o los de la dirección: ?bandos=NRE,ASC). El primero es el del jugador. */
export function parLeido() {
  const q = new URLSearchParams(location.search).get('bandos')?.split(','), vale = (t) => ORDEN.includes(t);
  const team = [q?.[0], store.get('team', 'EFE')].find(vale) ?? 'EFE';
  return { team, rival: [q?.[1], store.get('rival', null), 'ASC', 'EFE'].find((t) => vale(t) && t !== team) };
}
/** La campaña es del Imperio y la Comuna. */
const DE_CAMPANA = ['EFE', 'ASC'];
const _v = new THREE.Vector3();
/** «Imperio», «Roma», «Alta Mar»: para donde no entra el nombre entero. */
const corto = (t) => FACCIONES[t].pais.replace(/^(el|la|las) /, '');
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class HudSystem {
  static id = 'hud';
  static deps = ['war'];

  init(ctx) {
    this.ctx = ctx; this.war = ctx.get('war'); this.world = ctx.get('world');
    this.sel = { map: this.world.map.id, ...parLeido(), skill: store.get('skill', 'veterano'), size: +store.get('size', 12), cls: store.get('cls', 'asalto'), spawn: 'base' };
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.screen = null; this.hitT = 0; this.notes = []; this.arcs = [];
    this.ui = document.getElementById('ui');
    this.cv = document.getElementById('over'); this.g = this.cv.getContext('2d');
    this._campInicio(); this._muInicio(); this._armInicio(); this._ejerInicio(); this._build(); this._events();
    if (this.touch) { document.body.classList.add('touch'); this._touch(); }
    this.volume(+store.get('vol', 0.8));
    this.scale = 1;
  }

  /* ======================================================= estructura */

  _build() {
    const u = this.ui;
    u.append(
      el(`<div id="hud"><div id="scope"></div>
        <div id="top"><div class="t"><span class="tk" id="tkO"></span><div id="flags"></div><span class="tk" id="tkE"></span></div>
          <div id="eco"></div><div id="bes" hidden></div></div>
        <div id="reloj" hidden><b></b><span></span></div>
        <div id="banner"></div><div id="feed"></div>
        <div id="radio"></div><div id="esc" hidden><div class="or"><kbd>Z</kbd><span></span></div><div class="ms"></div></div><div id="caido" hidden><b></b><p></p><div class="b"><i></i></div><small></small></div>
        <div id="left"><canvas id="mini" width="392" height="392"></canvas><div id="hp"><em id="sis" hidden></em><b></b><span></span><div class="b"><i></i></div></div></div>
        <div id="right"><div id="seats"></div><div id="ammo"></div><div id="wname"></div><div id="slot2"></div><div id="kit"></div></div>
        <div id="prompt"></div><div id="notes"></div><div id="fps"></div></div>`),
      el('<div id="touch"></div>'),
      el(`<section id="menu" class="scr"><div class="in"><h1>Magallanes 2100</h1>
        <button id="carta" class="carta"></button>
        <div class="modos"><button id="mMundo">Guerra mundial</button><button id="mCamp">Magallanes</button><button id="mSuelta">Batalla suelta</button></div>
        <div id="bCamp"></div>
        <div id="bBando"><h2>Tu bando</h2><div class="sides">${PRINCIPALES.map((t) => `<button class="side" data-t="${t}" title="${FACCIONES[t].name}">${FACCIONES[t].icono}<b>${corto(t)}</b></button>`).join('')}</div><p id="lema"></p>
          <div id="contra"><span>Contra</span>${PRINCIPALES.map((t) => `<button class="riv" data-t="${t}" title="${FACCIONES[t].name}">${FACCIONES[t].icono}${corto(t)}</button>`).join('')}</div></div>
        <div id="bMundo"></div>
        <div id="bFrente"><h2>Frente</h2><div class="maps">${MAPS.map((m) => `<button class="map" data-m="${m.id}"><b>${m.name}</b><span>${m.blurb}</span></button>`).join('')}</div></div>
        <div id="bEjer"></div>
        <div class="opts"><label>Rivales<select id="oS">${Object.entries(SKILL).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('')}</select></label>
          <label>Tamaño<select id="oN"><option value="8">8 contra 8</option><option value="12">12 contra 12</option><option value="16">16 contra 16</option></select></label>
          <label id="lF">Fortaleza<select id="oF"></select></label>
          <label id="lC">Cielo<select id="oC"><option value="azar">Al azar</option>${Object.entries(CIELOS).map(([k, c]) => `<option value="${k}">${c.n}</option>`).join('')}</select></label>
          <label>Gráficos<select id="oQ"><option value="low">Bajos</option><option value="medium">Medios</option><option value="high">Altos</option><option value="ultra">Máximos</option></select></label></div>
        <div class="row"><button class="btn" id="play">Ir al frente</button><button class="btn alt" id="nueva" hidden>Campaña nueva</button><button class="btn alt" id="howto">Controles</button></div>
        <div class="keys" id="keys" hidden>${KEYS.map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`).join('')}</div></div></section>`),
      el(`<section id="deploy" class="scr"><div class="in"><div id="why"></div>
        <div class="cls">${Object.entries(CLASSES).map(([k, c], i) => `<button class="cl" data-c="${k}"><b>${c.name}</b><kbd>${i + 1}</kbd><span></span></button>`).join('')}</div>
        <div><canvas id="dmap" width="800" height="800"></canvas></div>
        <div style="grid-column:1/-1"><h2>Dónde salís</h2><div id="spw" style="margin:0"></div></div>
        <div class="row sale"><button class="btn" id="go"></button><button class="btn alt" id="equipo">Cambiar equipo</button><button class="btn alt" id="dMando">Mapa de mando</button></div></div></section>`),
      el('<section id="score" class="scr"><div class="panel"><div class="tabs" id="tabs"></div></div></section>'),
      el(`<section id="pause" class="scr"><div class="panel"><h2>Pausa</h2><button class="btn" id="resume">Seguir</button>
        <div class="sl"><span>Sensibilidad</span><input type="range" id="rS" min="0.2" max="3" step="0.05"><span class="num" id="vS"></span></div>
        <div class="sl"><span>Campo de visión</span><input type="range" id="rF" min="55" max="95" step="1"><span class="num" id="vF"></span></div>
        <div class="sl"><span>Volumen</span><input type="range" id="rV" min="0" max="1" step="0.05"><span class="num" id="vV"></span></div>
        <div class="keys">${KEYS.map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`).join('')}</div>
        <div class="row"><button class="btn alt" id="suic">Volver a desplegar</button><button class="btn alt" id="quit">Salir al menú</button></div></div></section>`),
      el('<section id="end" class="scr"><div class="panel"><h2></h2><p></p><div id="carr"></div><ul class="po" id="parte"></ul><div class="tabs" id="etabs"></div><div class="row"><button class="btn" id="again">Otra batalla</button><button class="btn alt" id="eArm">Armería</button><button class="btn alt" id="toMenu">Menú</button></div></div></section>'),
      el(this._campDom()), el(this._muDom()), el(this._armDom()), el(this._mandoDom()),
      el('<section id="load" class="scr" style="align-items:center;justify-content:center;background:#11181a;z-index:40;font-size:20px"></section>'),
    );
    const $ = (this.$ = (id) => document.getElementById(id));
    const S = this.sel, cfg = this.ctx.config;
    $('oS').value = S.skill; $('oN').value = S.size; $('oQ').value = cfg.quality;
    document.querySelectorAll('.side').forEach((b) => (b.onclick = () => this._elige(b.dataset.t, S.rival === b.dataset.t ? S.team : S.rival)));
    document.querySelectorAll('.riv').forEach((b) => (b.onclick = () => this._elige(S.team, b.dataset.t)));
    this._estilos();
    document.querySelectorAll('.map').forEach((b) => (b.onclick = () => this._pickMap(b.dataset.m)));
    $('oS').onchange = (e) => { S.skill = e.target.value; store.set('skill', S.skill); };
    S.fort = store.get('fort', 'suya'); $('oF').onchange = (e) => { S.fort = e.target.value; store.set('fort', S.fort); if (S.map === 'fortaleza') this._loading('Abriendo el hangar', () => { this._attract(); this._menuSync(); }); };
    $('oC').value = S.cielo = CIELOS[store.get('cielo', 'mapa')] ? store.get('cielo', 'mapa') : 'azar'; $('oC').onchange = (e) => { S.cielo = e.target.value; store.set('cielo', S.cielo); if (S.cielo !== 'azar') this._loading('Esperando el tiempo justo', () => { this._attract(); this._menuSync(); }); };
    $('oN').onchange = (e) => { S.size = +e.target.value; store.set('size', S.size); };
    $('oQ').onchange = (e) => { store.set('q', e.target.value); this._quality(e.target.value); };
    $('howto').onclick = () => { $('keys').hidden = !$('keys').hidden; };
    $('play').onclick = () => (this.modo === 'camp' ? this._campEntra() : this.modo === 'mundo' ? this._muEntra() : this._begin());
    $('mCamp').onclick = () => this._modo('camp'); $('mSuelta').onclick = () => this._modo('suelta'); $('mMundo').onclick = () => this._modo('mundo'); $('nueva').onclick = () => (this.modo === 'mundo' ? this._muNueva() : this._campNueva()); this._campEventos(); this._muEventos(); this._armEventos(); this._mandoEventos(); this._ejerEventos();
    document.querySelectorAll('.cl').forEach((b) => (b.onclick = () => { S.cls = b.dataset.c; store.set('cls', S.cls); this._deploySync(); }));
    $('go').onclick = () => this._go(); $('dMando').onclick = () => this.mando(true);
    $('dmap').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(), H = this.world.map.half; const x = ((e.clientX - r.left) / r.width) * 2 * H - H, z = ((e.clientY - r.top) / r.height) * 2 * H - H; let b = null, bd = 46; for (const o of this.war.spawnOptions()) { const d = Math.hypot(o.x - x, o.z - z); if (o.ok && d < bd) { bd = d; b = o; } } if (b) { S.spawn = b.id; this._deploySync(); } };
    const range = (id, v, val, fmt, fn) => { const i = $(id), o = $(v); i.value = val; o.textContent = fmt(+i.value); i.oninput = () => { o.textContent = fmt(+i.value); fn(+i.value); }; };
    range('rS', 'vS', +store.get('sens', 1), (x) => x.toFixed(2), (x) => { cfg.sensitivity = 0.0022 * x; store.set('sens', x); });
    range('rF', 'vF', cfg.fov, (x) => x + '°', (x) => { cfg.fov = x; store.set('fov', x); });
    range('rV', 'vV', +store.get('vol', 0.8), (x) => Math.round(x * 100) + ' %', (x) => { this.volume(x); store.set('vol', x); });
    $('resume').onclick = () => this.pause(false);
    $('suic').onclick = () => { this.pause(false); this.war.kill(this.war.me, null, 'Repliegue'); };
    $('quit').onclick = $('toMenu').onclick = () => { const c = this.enCamp ? 'camp' : this.enMundo || this._parte?.mundo ? 'mun' : 'menu'; this.enCamp = this.enMundo = false; this.war.paused = false; this.ctx.time.scale = 1; this._attract(); this.show(c); };
    $('again').onclick = () => { if (this._parte) { this._attract(); this.show(this._parte.mundo ? 'mun' : 'camp'); } else this._begin(); };
  }

  /** Reglas de color de cada facción: tarjetas del menú y registro de bajas. */
  _estilos() {
    const e = document.createElement('style');
    e.textContent = ORDEN.map((t) => { const F = FACCIONES[t]; return `.side[data-t=${t}][aria-pressed=true],.riv[data-t=${t}][aria-pressed=true]{background:${F.fondo};box-shadow:inset 0 0 0 2px ${F.acento}}#feed .${t}{color:${F.claro}}#feed .me .${t}{color:${F.oscuro}}`; }).join('');
    document.head.append(e);
  }

  /** Pinta la interfaz con los colores de una facción. */
  _viste(t) {
    const F = FACCIONES[t], r = document.documentElement.style; r.setProperty('--me', F.acento); r.setProperty('--bo', F.boton[0]); r.setProperty('--bot', F.boton[1]);
  }

  /** Elige bando y rival para la batalla suelta. Los modelos que falten empiezan a bajar ya. */
  _elige(team, rival) {
    const S = this.sel;
    if (this.modo !== 'suelta') { S.team = team; if (S.rival === team) S.rival = ORDEN.find((t) => t !== team); }
    else { S.team = team; S.rival = rival; }
    store.set('team', S.team); store.set('rival', S.rival);
    this._menuSync();
    this.ctx.config.modelos.then((M) => M.traer([S.team, S.rival].filter((t) => !M.tiene(t)))).catch(() => {});
  }
  /** De quién es la fortaleza en la batalla suelta: la tuya (defendés) o la del rival (la vas a volar). */
  _fuerte(dos = [this.sel.team, this.sel.rival]) { return this.sel.fort === 'mia' ? dos[0] : dos[1]; }
  /** El bando elegido en el menú, según el modo. */
  _miBando() { const t = this.sel.team; return this.modo === 'mundo' && this.G ? this.G.yo : this.modo !== 'camp' ? t : this.C ? this.C.team : DE_CAMPANA.includes(t) ? t : 'EFE'; }

  volume(x) { const A = this.ctx.get('audio'); this._vol = x; const m = A.mixer; if (m) { m.masterVolume = 0.95 * x; if (m.masterSum) m.masterSum.gain.value = x; this._volSet = m; } }

  _quality(q) {
    const cfg = this.ctx.config;
    cfg.setQuality(q);
    this.scale = 1; this._base = cfg.q.renderScale;
    this.ctx.engine.resize();
    this.$('oQ').parentElement.dataset.n = 'x';
    if (!this._qn) { this._qn = el('<span style="font-size:14px;color:#cdd3cc;align-self:end;max-width:30ch">Las sombras y efectos nuevos se aplican al recargar la página.</span>'); this.$('oQ').closest('.opts').append(this._qn); }
  }

  _events() {
    const ev = this.ctx.events, W = this.war;
    ev.on('war:hit', (e) => { this.hit = { t: 0.22 + (e.kill ? 0.18 : 0), ...e }; if (e.kill) this.ctx.get('audio').ui?.('kill', 1); });
    ev.on('war:note', (e) => this.note(e));
    ev.on('war:kill', (e) => this.kill(e));
    ev.on('war:flag', ({ flag, owner, prev }) => {
      if (!this._live() || W.over) return;
      const mine = owner === W.me.team;
      if (owner) this.banner(mine ? `Tomamos ${flag.name}` : `Perdimos ${flag.name}`, this._flagHint(flag, owner, prev), owner);
      else if (prev === W.me.team) this.banner(`${flag.name} está cayendo`, '', other(W.me.team));
      if (owner) this.ctx.get('audio').ui?.(mine ? 'kill' : 'damage', 0.6);
    });
    ev.on('war:bestia', (e) => this._besAviso(e));
    ev.on('war:bomba', (e) => this._sabAviso(e));
    ev.on('war:radio', (e) => this._radio(e));
    ev.on('war:rendido', () => { this._diedT = 1.6; });
    ev.on('war:sistema', ({ team, titulo, texto }) => this._live() && this.banner(titulo, texto, team));
    ev.on('war:died', () => { this._diedT = 0; });
    ev.on('war:end', (o) => { if (this.attract) return; this._endT = W.cine ? (o.winner === W.sab?.ataca ? 11.5 : 8) : 3.2; this._endO = o; if (W.cine) { this.show('cine'); this.banner(this._sabFinal(o).titulo, '', o.winner); this._bT = 5; } });
    ev.on('war:start', () => { this.$('feed').textContent = ''; this.$('notes').textContent = ''; this.notes.length = 0; this.$('banner').style.opacity = 0; this._flagsDom(); this._sisDom(); this._besDom(); this._mapImg = null; });
    ev.on('war:vehicle', ({ v, on }) => { if (on && !this.touch) this.banner(v.asientos.length > 1 ? `${v.name}: ${v.def.puestos[W.me.asiento].n.toLowerCase()}` : v.name, ayuda(v, W.me.asiento), v.team); });
    document.addEventListener('pointerlockchange', () => {
      const locked = !!document.pointerLockElement;
      if (locked) this._hadLock = true;
      else if (this._hadLock && this.screen === 'play' && !this._noPause) this.pause(true);
      this._noPause = false;
    });
    document.addEventListener('pointerlockerror', () => { this.ctx.input.dragLook = true; if (!this._dl) { this._dl = true; this.note({ text: 'El navegador no deja capturar el mouse: mirá arrastrando con un botón apretado' }); } });
    addEventListener('keydown', (e) => {
      if (this.screen === 'mando') return this._mandoTecla(e);
      if (e.code === 'KeyM' && !e.repeat && (this.screen === 'play' || this.screen === 'deploy')) { e.preventDefault(); return this.mando(true); }
      if (this.screen === 'deploy') {
        const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (i >= 0) document.querySelectorAll('.cl')[i].click();
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this._go(); }
      } else if (e.code === 'Escape' || e.code === 'KeyP') { if (this.screen === 'pause') this.pause(false); else if (this.screen === 'play') this.pause(true); }
      if (e.code === 'Tab' && (this.screen === 'play' || this.screen === 'deploy')) { e.preventDefault(); this._score(true); }
      if (e.code === 'F3') { e.preventDefault(); const f = this.$('fps'); f.style.display = f.style.display === 'block' ? 'none' : 'block'; }
    });
    addEventListener('keyup', (e) => { if (e.code === 'Tab') this._score(false); });
    addEventListener('blur', () => { this._score(false); if (this.screen === 'play' && document.visibilityState === 'hidden') this.pause(true); });
  }

  _live() { return !this.attract && this.screen && this.screen !== 'menu'; }
  _flagHint(f, owner, prev) {
    if (this.war.sab) return this._sabPista(f, owner);
    // primero lo que le cambia al que lo tomó; si no le cambia nada, lo que pierde el otro
    for (const t of [owner, other(owner)]) { const x = this.war.sis[t].pista(f, owner, prev); if (x) return x; }
    return '';
  }

  /* ========================================================= pantallas */

  show(s) {
    this.screen = s;
    if (this.screen !== 'mando' && this.ctx.input.sordo) { this.ctx.input.sordo = false; if (this.ctx.time.scale) this.ctx.time.scale = 1; }
    for (const id of ['menu', 'camp', 'mun', 'arm', 'deploy', 'mando', 'pause', 'end']) this.$(id).classList.toggle('on', id === s);
    this.$('hud').classList.toggle('on', s === 'play' || s === 'cine'); this.$('hud').classList.toggle('cine', s === 'cine');
    this.$('touch').classList.toggle('on', this.touch && s === 'play');
    const inp = this.ctx.input;
    inp.frozen = s !== 'play';
    if (s !== 'play') { inp._onBlur(); if (document.pointerLockElement) { this._noPause = true; document.exitPointerLock(); } }
    this.war.freeCam = false;
    if (s === 'menu') { this.war.paused = false; if (!this.war.running) this._attract(); this._menuSync(); }
    if (s === 'camp') this._campVe(); if (s === 'mun') this._muVe();
    if (s === 'pause') this.$('quit').textContent = this.enCamp || this.enMundo ? 'Dejar la batalla (no cuenta)' : 'Salir al menú';
    if (s === 'deploy') this._deploySync();
  }

  _attract() {
    this.attract = true; const M = this.war.modelos, S = this.sel, dos = [S.team, S.rival].every((t) => M.tiene(t)) ? [S.team, S.rival] : [...bandos()]; this._viste(this._miBando());
    this.war.start({ map: S.map, team: dos[0], rival: dos[1], skill: 'recluta', size: this.ctx.config.quality === 'low' ? 6 : 10, spectate: true, cond: S.map === 'fortaleza' ? { fort: this._fuerte(dos) } : S.cielo && S.cielo !== 'azar' && this.modo === 'suelta' ? { cielo: cieloPara(S.cielo, S.map) } : null });
    this.war._foy = null;
  }

  _menuSync() {
    const S = this.sel, mio = this._miBando();
    document.querySelectorAll('.side').forEach((b) => { const c = this.modo === 'camp'; b.hidden = c && !DE_CAMPANA.includes(b.dataset.t); b.setAttribute('aria-pressed', b.dataset.t === mio); });
    document.querySelectorAll('.riv').forEach((b) => { b.hidden = b.dataset.t === mio; b.setAttribute('aria-pressed', b.dataset.t === S.rival); });
    this.$('contra').hidden = this.modo !== 'suelta'; this.$('lC').hidden = this.modo !== 'suelta' || S.map === 'fortaleza'; this.$('lF').hidden = this.modo !== 'suelta' || S.map !== 'fortaleza'; if (!this.$('lF').hidden) { const [a, b] = [S.team, S.rival].map((t) => FORTALEZAS[t].n); this.$('oF').innerHTML = `<option value="suya">Volar la ${b}</option><option value="mia">Defender la ${a}</option>`; this.$('oF').value = S.fort; } this.$('lema').innerHTML = `<b>${FACCIONES[mio].name}.</b> ${FACCIONES[mio].lema}`; this.$('bBando').classList.toggle('duo', this.modo === 'camp'); this._viste(mio);
    document.querySelectorAll('.map').forEach((b) => { const m = MAPS.find((q) => q.id === b.dataset.m); b.setAttribute('aria-pressed', m.id === S.map); this._set(b.lastElementChild, m.blurb); });
    this._menuCamp(); this._menuMundo(); this._armTarjeta(); this._ejerVe();
  }

  _loading(text, fn) {
    const L = this.$('load'); L.textContent = text; L.classList.add('on');
    setTimeout(() => { try { fn(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => L.classList.remove('on'))); } }, 40);
  }
  /** Espera a tener los modelos de esas facciones y recién ahí sigue. Si ya están, sigue en el acto. */
  _conModelos(ts, texto, fn) {
    const M = this.war.modelos, falta = ts.filter((t) => !M.tiene(t)); if (!falta.length) return this._loading(texto, fn);
    const L = this.$('load'), di = (p) => { L.textContent = `Bajando a ${falta.map((t) => FACCIONES[t].name).join(' y ')}: ${Math.round(p * 100)} %`; }; di(0); L.classList.add('on');
    M.traer(falta, di).then(() => this._loading(texto, fn), (e) => { console.error(e); L.textContent = 'No se pudieron bajar los modelos. Revisá la conexión y probá de nuevo.'; setTimeout(() => L.classList.remove('on'), 3500); });
  }

  _pickMap(id) {
    if (id === this.world.map.id) { this.sel.map = id; return this._menuSync(); }
    this.sel.map = id;
    this._loading('Viajando a ' + MAPS.find((m) => m.id === id).name, () => { this._attract(); this._menuSync(); });
  }

  _begin() {
    const S = this.sel; this.enCamp = this.enMundo = false;
    this._arranca({ map: S.map, team: S.team, rival: S.rival === S.team ? null : S.rival, skill: S.skill, size: S.size, cond: this._condSuelta() }, 'Formando escuadrones');
  }

  /** Ejércitos, cielo y de qué lado sale cada uno: la batalla suelta cambia de punta la mitad de las veces. */
  _condSuelta() {
    const S = this.sel, K = this._ejerCond(); if (S.map === 'fortaleza') return { ...K, fort: this._fuerte() }; const bestias = this.ej.bes !== false; const L = Object.keys(CIELOS);
    return { ...K, bestias, cielo: cieloPara(S.cielo === 'azar' ? L[(Math.random() * L.length) | 0] : S.cielo, S.map), vuelta: Math.random() < 0.5 };
  }

  _arranca(o, texto) {
    const S = this.sel; o.rival ??= o.team === 'ASC' ? 'EFE' : 'ASC';
    this._conModelos([o.team, o.rival], texto, () => {
      this.attract = false; this._armArranca(); this._endT = null; this._parte = null; this._obj = null; this._obH = false; this._viste(o.team);
      this.war.paused = false;
      this.war.start(o); this.war.modelos.soltar(bandos());
      this.war.me.deadT = 99; S.spawn = 'base'; this._firstSpawn = true;
      this.show('deploy');
    });
  }

  _go() {
    if (this.war.me.respawnT > 0 && !this._firstSpawn) return;
    const inp = this.ctx.input;
    if (!this.war.deploy(this.sel.cls, this.sel.spawn)) return;
    const n = +store.get('avisoEsc', 0); if (this._firstSpawn && this.war.esc && n < 2) { store.set('avisoEsc', n + 1); this.banner('Tu escuadrón va con vos', this.touch ? 'Un toque en Órdenes los manda a donde mirás. Mantenido, elegís.' : 'Un toque de Z los manda a donde mirás. Mantenida, elegís.'); this._bT = 7; }
    this._firstSpawn = false;
    this.show('play');
    if (!this.touch && !inp.dragLook) inp.requestPointerLock();
    this.$('scope').style.display = 'none';
  }

  pause(on) {
    if (on) { this.war.paused = true; this.ctx.time.scale = 0; this.show('pause'); }
    else { this.war.paused = false; this.ctx.time.scale = 1; this.show(this.war.me.alive ? 'play' : 'deploy'); if (this.war.me.alive && !this.touch && !this.ctx.input.dragLook) this.ctx.input.requestPointerLock(); }
  }

  _deploySync() {
    const S = this.sel, W = this.war, opts = W.spawnOptions(), t0 = W.me.team;
    document.querySelectorAll('.cl').forEach((b) => { const c = CLASSES[b.dataset.c]; b.setAttribute('aria-pressed', b.dataset.c === S.cls); const q = this.K.kit[b.dataset.c]; b.lastElementChild.textContent = `${nombreArma(t0, q.p)} y ${nombreArma(t0, q.s)}. ${c.ability}: ${c.abilityText[0].toLowerCase() + c.abilityText.slice(1)}.`; });
    if (!opts.find((o) => o.id === S.spawn && o.ok)) S.spawn = 'base';
    const key = opts.map((o) => o.id + o.ok + (o.m?.name ?? '')).join() + S.spawn;
    if (key !== this._spk) {
      this._spk = key;
      const box = this.$('spw'); box.textContent = '';
      for (const o of opts) { const b = el(`<button class="sp"></button>`); b.textContent = (o.vehicle || o.m || o.id === 'base' ? '' : o.id + ' · ') + o.name + (o.vehicle ? { tanque: ' (tanque)', explorador: ' (explorador)', nave: ' (nave)', avion: ' (avión)' }[o.vehicle.kind] ?? '' : '') + (o.ok ? '' : o.m ? ' (en combate)' : ' (en disputa)'); b.disabled = !o.ok; b.setAttribute('aria-pressed', o.id === S.spawn); b.onclick = () => { S.spawn = o.id; this._deploySync(); }; box.append(b); }
    }
    const me = W.me, why = this.$('why');
    why.textContent = me.killer ? `Te abatió ${me.killer.name} (${me.killedHow ?? 'Fusil'})` : this._firstSpawn ? `${FACCIONES[me.team].name}. Elegí clase y lugar.` : '';
    this.$('dMando').hidden = !!W.sab; { const r = this._reservas(); if (r) why.textContent += ` Te quedan ${r}.`; }
    if (this.enCamp && this._obj) why.textContent += `${why.textContent ? ' ' : ''}Objetivo extra: ${this._obj.texto[0].toLowerCase() + this._obj.texto.slice(1)}${this._obj.hecho && this._obj.n > 1 ? ' (cumplido)' : this._obj.n > 1 ? ` (${this._obj.van} de ${this._obj.n})` : ''}.`;
    const t = this._firstSpawn ? 0 : Math.ceil(me.respawnT ?? 0), go = this.$('go');
    const sin = W.sab && W.tickets[me.team] <= 0; go.disabled = t > 0 || sin; go.textContent = sin ? 'Sin refuerzos: queda la última tanda' : t > 0 ? `Refuerzos en ${t}` : 'Desplegar';
    this._map(this.$('dmap'), true);
  }

  _table(t) {
    const W = this.war, L = W.soldiers.filter((s) => s.team === t).sort((a, b) => b.score - a.score);
    const e = el(`<table><caption style="color:${COL[t]}">${FACCIONES[t].name}</caption><thead><tr><th>Soldado</th><th>Puntos</th><th>Bajas</th><th>Muertes</th></tr></thead><tbody></tbody></table>`);
    for (const s of L) e.tBodies[0].append(el(`<tr class="${s.isPlayer ? 'me' : s.squad?.mia ? 'mia' : ''} ${s.alive ? '' : 'dead'}"><td>${esc(s.name)}</td><td>${s.score}</td><td>${s.kills}</td><td>${s.deaths}</td></tr>`));
    return e;
  }
  _score(on) { const s = this.$('score'); if (on && !s.classList.contains('on')) { const m = this.war.me.team; this.$('tabs').replaceChildren(this._table(m), this._table(other(m))); } s.classList.toggle('on', on); }

  _end(o) {
    const W = this.war, me = W.me, win = o.winner === me.team, p = this.$('end');
    const F = W.sab ? this._sabFinal(o) : null;
    p.querySelector('h2').textContent = F ? F.titulo : win ? 'Victoria' : 'Derrota';
    const mm = Math.floor(o.time / 60), ss = String(Math.floor(o.time % 60)).padStart(2, '0');
    p.querySelector('p').textContent = F ? F.texto : `${FACCIONES[o.winner].name} ganó en ${mm}:${ss}, con ${W.tickets[o.winner]} refuerzos de sobra. Hiciste ${me.kills} ${me.kills === 1 ? 'baja' : 'bajas'}, ${me.caps ?? 0} ${me.caps === 1 ? 'captura' : 'capturas'}${me.levanto ? `, levantaste a ${me.levanto}` : ''} y ${me.score} puntos.`;
    const obj = this.enCamp && this._obj?.hecho, R = (this._parte = this.enCamp ? this._campFin(o) : this.enMundo ? { ...this._muCierra(o), mundo: true } : null), U = this.$('parte'), Q = R ?? this._ejerParte(); U.hidden = !Q; U.innerHTML = Q ? Q.L.map((x) => `<li class="${x.b ? 'si' : 'no'}">${esc(x.t)}</li>`).join('') : '';
    this.$('carr').innerHTML = this._armFin(win, obj);
    this.$('again').textContent = !R ? 'Otra batalla' : R.mundo ? (this.G.fin ? 'Ver cómo terminó' : 'Seguir la guerra') : this.C.fin ? 'Ver cómo terminó' : 'Seguir la campaña';
    this.$('etabs').replaceChildren(this._table(me.team), this._table(other(me.team)));
    W.setPlayerActive(false);
    me.vehicle?.saca(me);
    me.alive = false; me.deadT = 99; me.killer = null;
    this.show('end');
  }

  /* =========================================================== avisos */

  banner(t, sub, team) { const b = this.$('banner'); b.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); b.style.color = team ? COL[team] : '#fff'; b.style.opacity = 1; this._bT = 3.6; }
  note({ text, pts, who }) {
    const d = el(`<div>${esc(text)}${who ? ' · ' + esc(who) : ''}${pts ? `<b>${esc(pts)}</b>` : ''}</div>`);
    this.$('notes').prepend(d); this.notes.push({ d, t: 2.6 });
    while (this.$('notes').children.length > 4) this.$('notes').lastChild.remove();
  }
  kill({ victim, by, how, head }) {
    if (this.attract) return;
    const f = this.$('feed'), n = (s) => `<span class="${s.team}">${esc(s.name)}</span>`;
    const d = el(`<div class="${victim.isPlayer || by?.isPlayer ? 'me' : ''}">${by ? n(by) : ''}<em>${esc(how)}${head ? ', cabeza' : ''}</em>${n(victim)}</div>`);
    f.append(d); setTimeout(() => (d.style.opacity = 0), 5200); setTimeout(() => d.remove(), 5800);
    while (f.children.length > 6) f.firstChild.remove();
  }

  _flagsDom() { this.$('flags').replaceChildren(...this.war.flags.map((f) => { const e = el(`<div class="fl" title="${esc(f.name)}"><i></i><b>${f.id}</b></div>`); f.dom = e; return e; })); }

  /** Refuerzos y barra del sistema de cada bando, el del oeste a la izquierda. */
  _sisDom() {
    this._eco = {}; const [O, E] = bandos(); this.$('tkO').style.color = FACCIONES[O].claro; this.$('tkE').style.color = FACCIONES[E].claro;
    this.$('eco').replaceChildren(...[O, E].map((t) => (this._eco[t] = el(`<div><span></span><div class="b"><i style="background:${FACCIONES[t].hud}"></i>${this.war.sis[t].marcas.map((k) => `<s style="left:${k * 100}%"></s>`).join('')}</div></div>`))));
  }

  /* =========================================================== cuadro */

  update(dt) { this._ordenEntrada(dt); }

  lateUpdate(dt, ctx) {
    const raw = Math.min(0.1, ctx.time.dt || 0.016), W = this.war;
    if (!this.screen) return;
    const A = ctx.get('audio'); if (A.mixer && this._volSet !== A.mixer) this.volume(this._vol);
    this._perf(); this._campPaso(raw); this._armPaso();
    if (this._rT > 0 && (this._rT -= raw) <= 0) this.$('radio').style.opacity = 0;
    if (this._bT > 0 && (this._bT -= raw) <= 0) this.$('banner').style.opacity = 0;
    for (let i = this.notes.length - 1; i >= 0; i--) { const n = this.notes[i]; n.t -= raw; if (n.t < 0.4) n.d.style.opacity = 0; if (n.t <= 0) { n.d.remove(); this.notes.splice(i, 1); } }
    if (this.screen === 'arm') { this._armCuadro(raw); this.g.clearRect(0, 0, this.cv.width, this.cv.height); return; }
    if (this.attract) {
      if (W.over && !(W.cine?.t < 11)) this._attract();
      if (!W.cine) W.flyover(raw);
      this.g.clearRect(0, 0, this.cv.width, this.cv.height);
      return;
    }
    if (this._endT != null && (this._endT -= raw) <= 0) { this._endT = null; this._end(this._endO); }
    if (this.screen === 'end' || this.screen === 'cine') { if (!W.cine) W.flyover(raw); this.g.clearRect(0, 0, this.cv.width, this.cv.height); return; }
    if (this.screen === 'play' && W.me.caido) this._diedT = 0;
    else if (this.screen === 'play' && !W.me.alive) { this._diedT = (this._diedT ?? 0) + raw; if (this._diedT > 2.8 && !W.over) this.show('deploy'); }
    if (this.screen === 'mando') this._mandoCuadro(raw);
    if (this.screen === 'deploy') { this._dT = (this._dT ?? 0) - raw; if (this._dT <= 0) { this._dT = 0.25; this._deploySync(); } }
    if (this.screen === 'play') this._hud(raw);
    this._overlay(raw);
    this.touch && this._touchSync();
  }

  _set(e, v) { if (e._v !== v) { e._v = v; e.textContent = v; } }

  _hud(dt) {
    const W = this.war, me = W.me, $ = this.$;
    const [O, E] = bandos(); this._set($('tkO'), W.tickets[O]); this._set($('tkE'), W.sab ? '∞' : W.tickets[E]); this._sabReloj(); this._besVe(); this._escPanel(); this._caidoVe();
    for (const f of W.flags) {
      const i = f.dom.firstElementChild, p = Math.abs(f.prog), t = f.prog > 0 ? O : E;
      i.style.height = p * 100 + '%'; i.style.background = FACCIONES[t].color; i.style.opacity = f.owner ? 1 : 0.65;
      f.dom.classList.toggle('hot', f.contested || (f.count[O] + f.count[E] > 0 && p < 1));
    }
    for (const t of [O, E]) {
      const b = W.sis[t].barra(), e = this._eco[t]; if (!b) continue;
      this._set(e.firstElementChild, b.texto); e.querySelector('i').style.width = clamp01(b.k) * 100 + '%'; e.classList.toggle('over', !!b.alerta);
    }
    { const x = W.sis[me.team].insignia(me), q = $('sis'); if (q.hidden === !!x) q.hidden = !x; if (x) this._set(q, x); }
    // vida y armas
    const v = me.vehicle, P = W.player, wp = W.weapons;
    if (v) {
      const hp = Math.max(0, Math.ceil((v.hp / v.def.hp) * 100));
      this._set($('hp').children[0], hp); this._set($('hp').children[1], v.name);
      $('hp').querySelector('i').style.width = hp + '%'; $('hp').querySelector('i').style.background = hp < 35 ? '#ff8d5a' : '#eef0ea';
      this._enV = true; $('ammo').style.opacity = 1;
      const s = v.def.shell, D = v.def, i = me.asiento, A = i === 1 ? v.art : null, L = v.municiones, M = !i && L ? L[v.muni] : null;
      this._set($('ammo'), i ? (A?.trabada ? 'Recalentada' : '') : D.mg?.calor ? (v.trabada ? 'Recalentada' : '') : D.avion ? String(v.mag) : !s ? '' : s.mag ? (v.mag > 0 ? String(v.mag) : 'Recargando') : v.cdShell > 0 ? v.cdShell.toFixed(1) : 'Listo');
      this._set($('wname'), i ? (A ? (A.arma.torreta ? 'Ametralladora pesada' : 'Ametralladora') : 'Acompañante') : v.kind === 'explorador' && v.artilleroDe ? 'La torreta la maneja el artillero' : ARMA[v.kind] ?? ARMA[v.bando + '_' + v.kind] ?? (v.def.fly ? 'Autocañón y cohetes' : v.kind === 'tanque' ? 'Cañón y ametralladora' : 'Ametralladora pesada'));
      this._set($('slot2'), D.indirecto ? `Alcance ${Math.round(v.alcance)} m` : D.fija ? '' : D.avion && !v.volando ? 'Encendiendo motores' : v.def.fly ? `${Math.round(Math.abs(v.speed) * 3.6)} km/h · ${Math.max(0, Math.round(v.pos.y - W.world.height(clamp(v.pos.x, -W.world.map.half, W.world.map.half), clamp(v.pos.z, -W.world.map.half, W.world.map.half))))} m` : `${Math.round(Math.abs(v.speed) * 3.6)} km/h`);
      const kv = 'v' + (M?.n ?? ''); if (this._kitK !== kv) { this._kitK = kv; $('kit').innerHTML = M ? `<div class="kt"><kbd>T</kbd>${esc(M.n)}</div>` : ''; }
      const ks = v.asientos.length > 1 ? v.id + v.asientos.map((_, q) => { const o = v.en(q); return o ? (o.isPlayer ? 2 : 1) : 0; }).join('') : '';
      if (this._ks !== ks) { this._ks = ks; $('seats').innerHTML = ks ? v.asientos.map((_, q) => { const o = v.en(q); return `<div class="${o?.isPlayer ? 'yo' : o ? '' : 'li'}"><kbd>${q + 1}</kbd>${v.def.puestos[q].n}<span>${o ? (o.isPlayer ? 'vos' : esc(o.name)) : 'libre'}</span></div>`; }).join('') : ''; }
    } else {
      if (this._ks) { this._ks = ''; $('seats').textContent = ''; }
      if (this._enV) { this._enV = false; this._am = null; $('ammo')._v = null; }
      const hp = me.alive ? Math.max(1, Math.ceil(P.health.value)) : 0, h = wp.getHudState();
      this._set($('hp').children[0], hp); this._set($('hp').children[1], CLASSES[me.cls].name);
      $('hp').querySelector('i').style.width = hp + '%'; $('hp').querySelector('i').style.background = hp < 35 ? '#ff8d5a' : '#eef0ea';
      if (this._am !== h.ammo + '/' + h.reserve + h.reloading) { this._am = h.ammo + '/' + h.reserve + h.reloading; $('ammo').innerHTML = `${h.ammo}<small>${h.reserve}</small>`; $('ammo').style.opacity = h.reloading ? 0.55 : 1; }
      this._set($('wname'), h.name);
      const o = wp.loadout.find((i) => i !== wp.activeId); this._set($('slot2'), o ? wp.states.get(o).def.label : '');
      const cd = me.abilityCd, C = CLASSES[me.cls], cdm = me.abilityMax ?? C.cd, mu = wp.muni, lleva = W.sab?.portador === me, kk = me.nades + '|' + me.humos + (cd > 0) + me.cls + me.eq + (mu?.n ?? '') + lleva;
      if (this._kitK !== kk) { this._kitK = kk; $('kit').innerHTML = `${lleva ? '<div class="kt"><kbd>B</kbd>Soltar carga</div>' : ''}<div class="kt ${me.nades ? '' : 'off'}"><kbd>G</kbd>${EQUIPO[me.eq].corto} ${me.nades}</div><div class="kt ${me.humos ? '' : 'off'}"><kbd>H</kbd>Humo ${me.humos}</div>${mu ? `<div class="kt"><kbd>T</kbd>${mu.n}</div>` : ''}<div class="kt ${cd > 0 ? 'off' : ''}"><kbd>Q</kbd>${C.ability}<i></i></div>`; }
      const bar = $('kit').querySelector('i'); if (bar) bar.style.width = cd > 0 ? (1 - cd / cdm) * 100 + '%' : '100%';
    }
    const scoped = me.alive && !v && wp.current?.scope && wp.adsProgress > 0.82;
    if (this._sc !== scoped) { this._sc = scoped; $('scope').style.display = scoped ? 'block' : 'none'; }
    // avisos de contexto
    let pr = '';
    if (W.accion && me.alive) pr = this._sabPrompt();
    else if (W.auxilio && me.alive) pr = this._escPrompt();
    else if (me.inEnemyBase) pr = 'Base enemiga: sus defensas te están pegando';
    else if (!v && me.alive && W.near) pr = `<kbd>E</kbd>${W.near.driver ? 'Tomar el mando' : W.near.def.fija ? 'Usar' : 'Subir'}: ${W.near.name}`;
    else if (v?.vuelta) pr = 'Fuera del frente: el avión pega la vuelta';
    else if (me.alive) { const f = W.flags.find((q) => Math.hypot(q.x - me.pos.x, q.z - me.pos.z) < (q.r ?? 14) && Math.abs(q.y - me.pos.y) < 5); if (f && f.owner !== me.team) pr = f.contested ? `${f.name}: en disputa` : `Capturando ${f.name}`; }
    if (this._pr !== pr) { this._pr = pr; $('prompt').innerHTML = pr; $('prompt').style.display = pr ? 'block' : 'none'; }
    this._mT = (this._mT ?? 0) - dt;
    if (this._mT <= 0) { this._mT = 0.066; this._map($('mini'), false); }
  }

  /* ============================================================= mapa */

  _terrainImg() {
    if (this.world.map.interior) return this._planoImg();
    const T = this.world.terrain, M = this.world.map, n = 256, H = M.half;
    const c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 2 * H - H, z = ((j + 0.5) / n) * 2 * H - H, y = T.height(x, z), e = 1.6;
      const s = clamp((T.height(x - e, z - e) - T.height(x + e, z + e)) * 0.16 + 0.55, 0.15, 1.1), k = (j * n + i) * 4;
      let r, gg, b;
      if (M.sea != null && y < M.sea) { const d = clamp01((M.sea - y) / 6); [r, gg, b] = M.ice ? [150, 178, 190] : [62 - d * 26, 88 - d * 28, 96 - d * 22]; }
      else { const h = clamp01(y / 34), sn = M.nevado ? 1 : 0, [mr, mg, mb] = M.mini ?? [128, 138, 104]; r = (mr + h * 60 + sn * 60) * s + 22; gg = (mg + h * 50 + sn * 66) * s + 22; b = (mb + h * 60 + sn * 96) * s + 22; }
      im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const P = (v) => ((v + H) / (2 * H)) * n;
    for (const t of this.world.kit.trees) { g.fillStyle = 'rgba(38,56,32,.55)'; g.beginPath(); g.arc(P(t.x), P(t.z), 1.3, 0, 7); g.fill(); }
    const caja = (r, c) => { g.save(); g.translate(P(r.x), P(r.z)); g.rotate(-r.yaw); g.fillStyle = c; const w = (r.hx / H) * n, h = (r.hz / H) * n; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
    for (const c of M.cultivos ?? []) caja({ ...c, hx: c.hx, hz: c.hz }, 'rgba(214,176,84,.5)');
    for (const r of this.world.kit.slabs) if (r.puente) caja(r, '#b9ad93');
    g.fillStyle = 'rgba(226,224,214,.9)';
    for (const r of this.world.kit.rects) if (r.hx < 20) { g.save(); g.translate(P(r.x), P(r.z)); g.rotate(-r.yaw); g.fillStyle = r.zanja ? 'rgba(92,70,46,.95)' : 'rgba(226,224,214,.9)'; const w = (r.hx / H) * n, h = (r.hz / H) * n; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
    return c;
  }

  _map(cv, big) {
    const W = this.war, H = this.world.map.half, g = cv.getContext('2d'), n = cv.width, me = W.me;
    if (!this._mapImg || this._mapId !== this.world.map.id) { this._mapImg = this._terrainImg(); this._mapId = this.world.map.id; }
    const k = big ? (this.world.map.interior ? 1.12 : 1) : 2.15, cx = big ? 0 : clamp(me.pos.x, -H + H / k, H - H / k), cz = big ? 0 : clamp(me.pos.z, -H + H / k, H - H / k);
    const X = (x) => n / 2 + ((x - cx) / H) * (n / 2) * k, Y = (z) => n / 2 + ((z - cz) / H) * (n / 2) * k;
    g.imageSmoothingEnabled = true;
    g.drawImage(this._mapImg, X(-H), Y(-H), n * k, n * k);
    const u = cv._u ?? n / 392;
    const tri = (x, y, a, r, c) => { g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore(); };
    for (const s of W.soldiers) {
      if (!s.alive || (s.vehicle && !s.vehicle.def.fija) || s.isPlayer || s.squad.mia) continue;
      const mine = s.team === me.team;
      if (!mine && !(s.spotted > W.time) && !(s.alive && me.alive && s.pos.distanceToSquared(me.pos) < 900 && s.cd > 0)) continue;
      tri(X(s.pos.x), Y(s.pos.z), s.yaw, 7 * u, COL[s.team]);
    }
    for (const v of W.vehicles) {
      if (!v.alive || v.kind === 'bestia' || (v.team !== me.team && !v.driver && !v.def.fija)) continue;
      if (v.def.fija) {                                // armas fijas: triángulo (MG), cruz (AA) o círculo (obús)
        const x = X(v.pos.x), y = Y(v.pos.z), r = 6.5 * u; g.strokeStyle = '#000c'; g.fillStyle = v.team ? COL[v.team] : '#e8e4d4'; g.lineWidth = 2 * u; g.beginPath();
        if (v.kind === 'obus') g.arc(x, y, r * 0.85, 0, 7); else if (v.kind === 'mg') { g.moveTo(x, y - r); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.closePath(); } else { const a = r * 0.34; for (const [i, j] of [[-a, -r], [a, -r], [a, -a], [r, -a], [r, a], [a, a], [a, r], [-a, r], [-a, a], [-r, a], [-r, -a], [-a, -a]]) g.lineTo(x + i, y + j); g.closePath(); }
        g.stroke(); g.fill(); continue;
      }
      const x = X(v.pos.x), y = Y(v.pos.z), r = 9 * u;
      g.save(); g.translate(x, y); g.rotate(-v.yaw); g.fillStyle = COL[v.team]; g.strokeStyle = '#000a'; g.lineWidth = 2 * u;
      if (v.def.avion) { g.beginPath(); for (const [i, j] of [[0, -1.35], [0.22, -0.5], [1.35, 0.15], [1.35, 0.42], [0.22, 0.25], [0.18, 0.85], [0.55, 1.15], [-0.55, 1.15], [-0.18, 0.85], [-0.22, 0.25], [-1.35, 0.42], [-1.35, 0.15], [-0.22, -0.5]]) g.lineTo(i * r, j * r); g.closePath(); } else if (v.def.fly) { g.beginPath(); g.moveTo(0, -r * 1.2); g.lineTo(r * 1.2, r * 0.3); g.lineTo(0, r * 0.8); g.lineTo(-r * 1.2, r * 0.3); g.closePath(); } else { g.beginPath(); g.rect(-r * 0.6, -r, r * 1.2, r * 2); }
      g.stroke(); g.globalAlpha = v.driver ? 1 : 0.55; g.fill(); g.restore();
    }
    if (me.vehicle?.def.indirecto) { const v = me.vehicle, x = X(v.destino.x), y = Y(v.destino.z); g.strokeStyle = '#f0b45a'; g.lineWidth = 2.5 * u; g.setLineDash([6 * u, 5 * u]); g.beginPath(); g.moveTo(X(v.pos.x), Y(v.pos.z)); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(x, y, Math.max(6 * u, (v.def.shell.r / H) * (n / 2) * k), 0, 7); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const f2 = big ? 2 : 1;
    for (const f of W.flags) {
      const x = clamp(X(f.x), 16 * u, n - 16 * u), y = clamp(Y(f.z), 16 * u, n - 16 * u), r = 14 * u * (big ? 0.82 : 1) * (big ? 1.15 : 1);
      g.fillStyle = f.owner ? FACCIONES[f.owner].color : '#5d6566'; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.rect(x - r, y - r, r * 2, r * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${r * 1.5}px "Saira Condensed",sans-serif`; g.fillText(f.id, x, y + 1);
      if (big) { g.font = `500 ${17 * u}px Saira,sans-serif`; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(0,0,0,.75)'; const yy = y + r + 12 * u; g.strokeText(f.name, clamp(x, 80 * u, n - 80 * u), yy); g.fillText(f.name, clamp(x, 80 * u, n - 80 * u), yy); }
    }
    this._sabMapa(g, X, Y, u, n, big); this._besMapa(g, X, Y, u, n); this._escMapa(g, X, Y, u, tri);
    if (big) {
      const o = W.spawnOptions().find((q) => q.id === this.sel.spawn);
      if (o && this.screen === 'deploy') { const x = X(o.x), y = Y(o.z); g.strokeStyle = '#f0b45a'; g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, 24 * u, 0, 7); g.stroke(); }
      const B = this.world.map.bases[me.team]; g.fillStyle = COL[me.team]; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.arc(X(B.x) + (B.x < 0 ? 6 : -6) * u, Y(B.z), 9 * u, 0, 7); g.fill(); g.stroke();
    } else if (me.alive) tri(X(me.pos.x), Y(me.pos.z), me.vehicle ? (me.asiento ? (me.asiento === 1 && me.vehicle.art ? me.vehicle.art.yaw : W._mirada?.aimYaw ?? me.yaw) : me.vehicle.ctrl.aimYaw) : me.yaw, 11 * u, '#fff');
  }

  /* ======================================================== superpuesto */

  _overlay(dt) {
    const cv = this.cv, g = this.g, dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.screen !== 'play') return;
    const W = this.war, me = W.me, cam = this.ctx.camera;
    cam.updateMatrixWorld();
    const proj = (p, y) => { _v.set(p.x, p.y + y, p.z).project(cam); return _v.z < 1 && _v.z > -1 ? { x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h } : null; };
    const cx = w / 2, cy = h / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // banderas
    for (const f of W.flags) {
      const d = Math.hypot(f.x - cam.position.x, f.z - cam.position.z), p = proj({ x: f.px, y: f.y, z: f.pz }, 12.5 * (f.cloth.userData.k ?? 1) + (f.r ? 0.6 : 0));
      if (!p || p.x < -30 || p.x > w + 30 || p.y < 0) continue;
      const near = Math.hypot(p.x - cx, p.y - cy) < 90, al = near ? 0.35 : 0.85, r = 11;
      p.y = Math.max(p.y, 132);
      g.globalAlpha = al; g.fillStyle = f.owner ? FACCIONES[f.owner].color : '#667072'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      g.beginPath(); g.rect(p.x - r, p.y - r, r * 2, r * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 17px "Saira Condensed",sans-serif'; g.fillText(f.id, p.x, p.y + 1);
      g.font = '500 13px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(Math.round(d) + ' m', p.x, p.y + r + 10); g.shadowBlur = 0;
    }
    g.globalAlpha = 1; this._sabMarcas(g, proj, w, h); this._besMarcas(g, w, h, cam, proj); this._escMarcas(g, proj, w, h);
    // aliados y marcados
    for (const s of W.soldiers) {
      if (!s.alive || s.isPlayer || s.squad.mia || (s.vehicle && !s.vehicle.def.fija)) continue;
      const mine = s.team === me.team, d = s.pos.distanceTo(cam.position);
      if (mine ? d > 90 : !(s.spotted > W.time)) continue;
      const p = proj(s.pos, 2.15); if (!p) continue;
      g.fillStyle = COL[s.team];
      if (mine) {
        g.globalAlpha = clamp(1.1 - d / 90, 0.25, 0.9); const q = 4.5;
        g.beginPath(); g.moveTo(p.x - q, p.y - q); g.lineTo(p.x + q, p.y - q); g.lineTo(p.x, p.y + 1); g.fill();
        if (Math.hypot(p.x - cx, p.y + 20 - cy) < 70 && d < 45) { g.font = '500 14px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(s.name, p.x, p.y - 14); g.shadowBlur = 0; }
      } else { g.strokeStyle = '#0009'; g.lineWidth = 2; g.save(); g.translate(p.x, p.y); g.rotate(Math.PI / 4); g.strokeRect(-5, -5, 10, 10); g.fillRect(-5, -5, 10, 10); g.restore(); }
      g.globalAlpha = 1;
    }
    for (const v of W.vehicles) {
      if (!v.alive || v === me.vehicle || v.fuera) continue;
      const d = v.pos.distanceTo(cam.position);
      if (v.def.fija) {
        if (v.driver || d > 45 || me.vehicle) continue; const p = proj(v.pos, 2.1); if (!p) continue;
        g.globalAlpha = clamp(1.2 - d / 45, 0, 0.9); g.fillStyle = '#f3efe0'; g.font = '500 13px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(v.name, p.x, p.y); g.shadowBlur = 0; g.globalAlpha = 1; continue;
      }
      if (v.team !== me.team) {                        // aeronave enemiga a la vista: solo desde el antiaéreo o desde otra aeronave
        const M = me.vehicle; if (!v.def.fly || !v.viva || !M || !(M.kind === 'aa' || M.def.fly) || d > 320) continue;
        const p = proj(v.pos, 0); if (!p) continue; const f = M.fijado === v ? M.fijando > 0.7 ? 2 : 1 : 0, r = clamp(900 / d, 12, 60);
        g.globalAlpha = 0.9; g.strokeStyle = f === 2 ? '#ffd27a' : COL[v.team]; g.lineWidth = f ? 3 : 1.6; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(p.x + a * r, p.y + b * r * 0.45); g.lineTo(p.x + a * r, p.y + b * r); g.lineTo(p.x + a * r * 0.45, p.y + b * r); g.stroke(); }
        g.fillStyle = g.strokeStyle; g.font = '500 13px Saira,sans-serif'; g.fillText(Math.round(d) + ' m', p.x, p.y + r + 11);
        if (M.def.mg) { const t = d / 300, q = proj(_v.copy(v.pos).addScaledVector(v.vel, M.kind === 'aa' ? 0.05 : t * 0.2).clone(), 0); if (q) { g.beginPath(); g.arc(q.x, q.y, 4, 0, 7); g.stroke(); } }
        g.globalAlpha = 1; continue;
      }
      if (d > 140 || v.kind === 'bestia') continue;
      const p = proj(v.pos, v.def.fly ? 2.2 : 3.4); if (!p) continue;
      g.globalAlpha = 0.8; g.fillStyle = COL[v.team]; g.fillRect(p.x - 16, p.y, 32 * clamp01(v.hp / v.def.hp), 3.5); g.strokeStyle = '#0008'; g.lineWidth = 1; g.strokeRect(p.x - 16.5, p.y - 0.5, 33, 4.5);
      if (!v.driver && d < 40) { g.font = '500 13px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(v.name + ' libre', p.x, p.y - 10); g.shadowBlur = 0; }
      g.globalAlpha = 1;
    }
    if (!me.alive) return;
    // mira
    const v = me.vehicle;
    const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    const stroke = (fn, col = 'rgba(255,255,255,.95)', lw = 2) => { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = lw + 2; fn(); g.strokeStyle = col; g.lineWidth = lw; fn(); };
    if (v && me.asiento) {
      const A = me.asiento === 1 ? v.art : null;
      if (A) { stroke(() => { g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.stroke(); line(cx - 2, cy, cx + 2, cy); }, 'rgba(255,255,255,.85)', 1.5); if (A.calor > 0.02) { g.lineCap = 'round'; this._arcoCalor(g, cx, cy, A.calor, A.trabada, stroke); g.lineCap = 'butt'; } }
    } else if (v) {
      if (!v.def.indirecto) stroke(() => { g.beginPath(); g.arc(cx, cy, v.def.fly ? 17 : 13, 0, 7); g.stroke(); }, 'rgba(255,255,255,.85)', 1.5);
      if (!v.def.indirecto) stroke(() => line(cx - 2, cy, cx + 2, cy));
      if (v.def.indirecto) this._miraObus(g, v, proj, stroke, line);
      else if (v.def.mg?.calor) {                      // calor del arma, en arco bajo la mira
        if (v.calor > 0.02) { g.lineCap = 'round'; this._arcoCalor(g, cx, cy, v.calor, v.trabada, stroke); g.lineCap = 'butt'; }
        if (v.kind === 'aa') for (const r of [38, 74]) { g.globalAlpha = 0.35; stroke(() => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }, '#fff', 1); g.globalAlpha = 1; }
      }
      if (v.def.avion && v.volando) this._miraAvion(g, v, proj, stroke, cx, cy);
      if (v.def.indirecto) { /* ya está */ } else if (!v.def.fly) { v.muzzle(_v); const a = _v.clone(); v.aimDir(_v); const D = v.aimPoint ? a.distanceTo(v.aimPoint) : 100, q = proj(a.addScaledVector(_v, D), 0); if (q) stroke(() => { line(q.x - 9, q.y, q.x - 3, q.y); line(q.x + 3, q.y, q.x + 9, q.y); line(q.x, q.y + 3, q.x, q.y + 9); }, v.cdShell > 0 && v.def.shell ? '#f0b45a' : COL[v.team]); }
      else { v.forward(_v); const q = proj(v.pos.clone().addScaledVector(_v, 120), 0); if (q) stroke(() => { g.beginPath(); g.moveTo(q.x - 12, q.y); g.lineTo(q.x - 4, q.y); g.lineTo(q.x, q.y + 5); g.lineTo(q.x + 4, q.y); g.lineTo(q.x + 12, q.y); g.stroke(); }, COL[v.team]); }
    } else {
      const wp = W.weapons, a = wp.adsProgress;
      if (a < 0.6 && !W.player.movement.sprinting) {
        const px = Math.tan((wp.spreadDegrees * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360) * (h / 2);
        const s = clamp(px, 4, 90), L = 7; g.globalAlpha = 1 - a / 0.6;
        stroke(() => { line(cx - s - L, cy, cx - s, cy); line(cx + s, cy, cx + s + L, cy); line(cx, cy + s, cx, cy + s + L); line(cx, cy - s - L, cx, cy - s); });
        g.globalAlpha = 1;
      }
    }
    if (this.hit?.t > 0) {
      this.hit.t -= dt; const q = this.hit, s = q.kill ? 9 : 6, L = q.kill ? 11 : 7;
      g.globalAlpha = clamp01(q.t * 7);
      stroke(() => { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) line(cx + a * s, cy + b * s, cx + a * (s + L), cy + b * (s + L)); }, q.kill ? '#ff5146' : q.weak ? '#9aa' : q.head ? '#ffd27a' : '#fff', 2.5);
      g.globalAlpha = 1;
    }
    // de dónde viene el fuego
    const camYaw = cam.rotation.order === 'YXZ' ? new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ').y : cam.rotation.y;
    for (const i of W.player.health.indicators) {
      if (!i.active) continue;
      const a = angDiff(camYaw, Math.atan2(-(i.worldX - cam.position.x), -(i.worldZ - cam.position.z)));
      g.save(); g.translate(cx, cy); g.rotate(a); g.globalAlpha = clamp01(1 - i.life / 1.6);
      g.strokeStyle = '#ff4b3c'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, Math.min(h * 0.2, 150), -Math.PI / 2 - 0.22, -Math.PI / 2 + 0.22); g.stroke(); g.restore();
    }
    g.globalAlpha = 1;
    if (this._z?.L) { g.globalAlpha = 1; g.textAlign = 'center'; this._rueda(g, cx, cy); }
  }

  _arcoCalor(g, cx, cy, c, trabada, stroke) {
    stroke(() => { g.beginPath(); g.arc(cx, cy, 30, Math.PI * 0.75, Math.PI * 0.25, true); g.stroke(); }, 'rgba(255,255,255,.25)', 3);
    stroke(() => { g.beginPath(); g.arc(cx, cy, 30, Math.PI * 0.75, Math.PI * (0.75 - 0.5 * c), true); g.stroke(); }, trabada ? '#ff5146' : c > 0.7 ? '#ffae4a' : '#fff', 3);
  }

  /** Dónde cae el obús: círculo sobre el terreno, distancia y tiempo de vuelo. */
  _miraObus(g, v, proj, stroke, line) {
    const P = v.destino, r = v.bala.humo ?? v.def.shell.r, w = this.world, listo = v.cdShell <= 0 && v.lista, col = listo ? '#fff' : '#f0b45a';
    stroke(() => { g.beginPath(); let a = false; for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI * 2, x = P.x + Math.cos(t) * r, z = P.z + Math.sin(t) * r, q = proj({ x, y: Math.max(w.height(x, z), w.map.sea ?? -99) + 0.3, z }, 0); if (!q) { a = false; continue; } a ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); a = true; } g.stroke(); }, col, 2);
    const q = proj(P, 0.3); if (!q) return;
    stroke(() => { line(q.x - 7, q.y, q.x + 7, q.y); line(q.x, q.y - 7, q.x, q.y + 7); }, col, 2);
    g.fillStyle = '#fff'; g.font = '500 14px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(`${Math.round(v.alcance)} m · ${(v.sol?.t ?? 0).toFixed(1)} s`, q.x, q.y - 34); g.shadowBlur = 0;
  }

  /** Avión: punto de caída de las bombas, acelerador y horizonte. */
  _miraAvion(g, v, proj, stroke, cx, cy) {
    if (v.bombardea && v.impacto && v.mag > 0) { const q = proj(v.impacto, 0); if (q) stroke(() => { g.beginPath(); g.arc(q.x, q.y, 14, 0, 7); g.moveTo(q.x - 3, q.y); g.lineTo(q.x + 3, q.y); g.stroke(); }, '#f0b45a', 2); }
    const x = cx - 150, y0 = cy + 60, H = 120; g.globalAlpha = 0.85;
    stroke(() => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - H); g.stroke(); }, 'rgba(255,255,255,.35)', 3);
    stroke(() => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - H * v.gas); g.stroke(); }, '#fff', 3);
    g.save(); g.translate(cx, cy); g.rotate(-v.roll); stroke(() => { g.beginPath(); g.moveTo(-64, 0); g.lineTo(-40, 0); g.moveTo(40, 0); g.lineTo(64, 0); g.stroke(); }, 'rgba(255,255,255,.55)', 1.5); g.restore();
    if (v.alt < 22 && v.vel.y < -4) { g.fillStyle = '#ff5146'; g.font = '700 22px "Saira Condensed",sans-serif'; g.fillText('Subí', cx, cy - 78); }
    g.globalAlpha = 1;
  }

  /* ====================================================== rendimiento */

  /** Resolución dinámica: baja la escala si no se llega a ~45 fps, la sube si sobra. */
  _perf() {
    const now = performance.now(), d = now - (this._lt ?? now); this._lt = now;
    if (d > 400 || d <= 0) return;
    this._ft = this._ft ? this._ft * 0.95 + d * 0.05 : d;
    this._pc = (this._pc ?? 0) + 1;
    if (this._pc % 30 === 0) this._set(this.$('fps'), `${Math.round(1000 / this._ft)} fps · ${Math.round(this.scale * 100)} %`);
    if (this._pc < 90 || this.noDrs) return;
    this._pc = 0;
    const q = this.ctx.config.q; this._base ??= q.renderScale;
    let s = this.scale;
    if (this._ft > 23) s = Math.max(0.55, s - 0.12); else if (this._ft < 13.5 && s < 1) s = Math.min(1, s + 0.08);
    if (s !== this.scale) { this.scale = s; q.renderScale = this._base * s; this.ctx.engine.resize(); }
  }

  /* ============================================================ táctil */

  _touch() {
    const T = this.$('touch'), inp = this.ctx.input, W = this.war;
    inp.dragLook = true;
    T.append(el('<div id="stick"><i></i></div>'));
    const btn = (id, label, r, b, down, up, sz) => { const e = el(`<button id="t${id}">${label}</button>`); e.style.right = r + 'px'; e.style.bottom = b + 'px'; if (sz) e.style.width = e.style.height = sz + 'px'; const on = (ev) => { ev.preventDefault(); ev.stopPropagation(); e.classList.add('dn'); down(); }, off = (ev) => { ev.preventDefault(); e.classList.remove('dn'); up?.(); }; e.addEventListener('touchstart', on, { passive: false }); e.addEventListener('touchend', off); e.addEventListener('touchcancel', off); T.append(e); return e; };
    const key = (c) => [() => inp._pendingDown.add(c), () => inp._pendingUp.add(c)];
    /* el dedo que aprieta Órdenes es el que elige en la rueda */
    const elige = (e) => { let x = 0, y = 0; e.addEventListener('touchstart', (ev) => { x = ev.changedTouches[0].clientX; y = ev.changedTouches[0].clientY; }, { passive: true }); e.addEventListener('touchmove', (ev) => { const t = ev.changedTouches[0]; inp._rawLook.x += t.clientX - x; inp._rawLook.y += t.clientY - y; x = t.clientX; y = t.clientY; ev.preventDefault(); }, { passive: false }); };
    this.tb = {
      fire: btn('f', 'Fuego', 28, 96, ...key('Mouse0'), 84), ads: btn('a', 'Mira', 126, 128, () => { this._ads = !this._ads; (this._ads ? inp._pendingDown : inp._pendingUp).add('Mouse2'); if (W.me.vehicle?.def.fly) this._ads = false; }, () => { if (W.me.vehicle) { inp._pendingUp.add('Mouse2'); this._ads = false; } }),
      jump: btn('j', 'Saltar', 28, 22, ...key('Space')), cr: btn('c', 'Agachar', 98, 40, ...key('KeyC')), rl: btn('r', 'Cargar', 168, 40, ...key('KeyR')),
      nade: btn('g', 'Granada', 28, 194, () => (W.touchNade = true)), ab: btn('q', 'Clase', 98, 206, () => (W.touchAbility = true)), sw: btn('x', 'Arma', 168, 206, ...key('KeyX')), hu: btn('h', 'Humo', 28, 264, () => (W.touchHumo = true)), go: btn('m', 'Golpe', 238, 206, () => (W.touchGolpe = true)), or: btn('z', 'Órdenes', 238, 276, () => (this._ordT = true), () => (this._ordFin = true)), mu: btn('t', 'Munición', 98, 276, () => (W.touchMuni = true)), pu: btn('s', 'Puesto', 168, 276, () => (W.touchPuesto = true)), use: btn('e', 'Subir', 196, 124, () => (W.touchUse = W.touchHold = true), () => (W.touchHold = false)), dr: btn('d', 'Soltar', 238, 206, () => (W.touchSuelta = true)),
      pause: btn('p', 'Pausa', 14, 0, () => this.pause(true)), map: btn('n', 'Mapa', 70, 0, () => this.mando(true)),
    };
    elige(this.tb.or); for (const b of [this.tb.pause, this.tb.map]) Object.assign(b.style, { bottom: 'auto', top: '10px', width: '48px', height: '48px' });
    let mv = null, lk = null; const nub = T.querySelector('#stick i');
    inp.touch = { x: 0, y: 0 };
    const start = (e) => { for (const t of e.changedTouches) { if (t.clientX < innerWidth * 0.42) { if (!mv) mv = { id: t.identifier, x: t.clientX, y: t.clientY }; } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY }; } e.preventDefault(); };
    const move = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === mv?.id) { const dx = clamp((t.clientX - mv.x) / 52, -1, 1), dy = clamp((t.clientY - mv.y) / 52, -1, 1); inp.touch.x = Math.abs(dx) < 0.12 ? 0 : dx; inp.touch.y = Math.abs(dy) < 0.12 ? 0 : dy; nub.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; }
        if (t.identifier === lk?.id) { inp._rawLook.x += (t.clientX - lk.x) * 2.3; inp._rawLook.y += (t.clientY - lk.y) * 2; lk.x = t.clientX; lk.y = t.clientY; }
      }
      e.preventDefault();
    };
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === mv?.id) { mv = null; inp.touch.x = inp.touch.y = 0; nub.style.transform = ''; } if (t.identifier === lk?.id) lk = null; } };
    T.addEventListener('touchstart', start, { passive: false }); T.addEventListener('touchmove', move, { passive: false }); T.addEventListener('touchend', end); T.addEventListener('touchcancel', end);
  }

  _touchSync() {
    const v = this.war.me.vehicle, b = this.tb, k0 = this.war.me.asiento, k = !v ? 0 : k0 ? 3 : v.def.fija ? 3 : v.def.avion ? v.bombardea ? 4 : 5 : v.def.fly ? 2 : 1;
    const A = this.war.accion, ac = A && !A.aviso; const he = !ac && !v && this.war.auxilio; b.use.style.display = v || ac || he || this.war.near ? 'block' : 'none'; b.or.style.display = this.war.esc ? 'block' : 'none'; b.map.style.display = this.war.sab ? 'none' : 'block'; b.dr.style.display = this.war.sab?.portador === this.war.me ? 'block' : 'none';
    const tu = ac ? { agarrar: 'Agarrar', plantar: 'Armar', desarmar: 'Desarmar', devolver: 'Devolver' }[A.tipo] : he ? 'Levantar' : v ? 'Bajar' : 'Subir'; if (this._tu !== tu) { this._tu = tu; b.use.textContent = tu; }
    const m2 = !v || (!k0 && !!v.municiones), p2 = !!v && v.asientos.length > 1; if (this._tm !== m2 + '' + p2) { this._tm = m2 + '' + p2; b.mu.style.display = m2 ? 'block' : 'none'; b.pu.style.display = p2 ? 'block' : 'none'; b.hu.style.display = v ? 'none' : 'block'; b.mu.style.bottom = b.pu.style.bottom = v ? '196px' : '276px'; }
    const eq = EQUIPO[this.war.me.eq]?.corto ?? 'Granadas'; if (this._teq !== eq) { this._teq = eq; b.nade.textContent = eq === 'Granadas' ? 'Granada' : eq; }
    if (this._tk === k) return; this._tk = k;
    b.jump.textContent = ['Saltar', 'Metralla', 'Subir'][k] ?? ''; b.ads.textContent = ['Mira', 'Mira', 'Cohetes', 'Mira', 'Bombas', 'Misiles'][k]; b.jump.style.display = k > 2 ? 'none' : 'block'; b.cr.textContent = k === 2 ? 'Bajar' : 'Agachar';
    for (const n of ['rl', 'nade', 'ab', 'sw', 'go']) b[n].style.display = v ? 'none' : 'block'; b.cr.style.display = k === 1 || k > 2 ? 'none' : 'block';
  }
}

Object.assign(HudSystem.prototype, HUDSAB, HUDESC, HUDCAMP, HUDARM, HUDMANDO, HUDEJER, HUDMUNDO, HUDBESTIAS);
