import * as THREE from 'three';
import { HUDMANDO } from './mando.js';
import { HUDEJER } from './ejercito.js';
import { CLASSES } from '../battle/war.js';
import { FACCIONES, ORDEN, bandos, other } from '../facciones/index.js';
import { clamp, clamp01, angDiff } from '../battle/noise.js';
import { EQUIPO } from '../battle/arsenal.js';
import { CIELOS, cieloPara } from '../battle/cielos.js';
import { HUDSAB } from './sabotaje.js';
import { modelosCapital } from '../battle/capitales/index.js';
import { modelosGen } from '../battle/generales.js';
import { HUDESP } from './especiales.js';
import { HUDMISION } from './mision.js';
import { HUDCAZA } from './caza.js';
import { HUDCAPITAL } from './capital.js';
import { HUDBESTIAS } from './bestias.js';
import { HUDCAUDILLOS } from './caudillos.js';
import { HUDGENERALES } from './generales.js';
import { HUDESC } from './escuadron.js';
import { HUDENTRADA } from './entrada.js';
import { HUDCARRERA } from './carrera.js';
import * as REGLAS from '../carrera/reglas.js';
import { HUDARM } from './armeria.js';
import { ponPlazas } from '../battle/ejercito.js';
import { HUDMUNDO } from './mundo.js';
import { HUDMENU } from './menu.js';
import { HUDPANT } from './pantallas.js';
import { el, esc, hexa, store, teclas, lee } from './util.js';

const COL = Object.fromEntries(ORDEN.map((t) => [t, FACCIONES[t].hud]));
/** Cómo se maneja cada cosa: «tecla: acción». */
const VKEYS = { land: 'Clic: cañón. Espacio: ametralladora. T: munición. 1 y 2: puestos. E: bajar.', EFE_bestia: 'Clic: cañón. Espacio: ametralladora. 1 y 2: puestos. E: bajar. Sin que le peguen, se cura.', ASC_bestia: 'Clic: cañones. Espacio: ametralladora. E: bajar. Gira en el lugar.', ZJP_bestia: 'Clic: cañones de riel. Espacio: katana. E: bajar.', APF_bestia: 'Clic: cañón. Espacio: ametralladora. 1 a 6: puestos. E: bajar. Va por el agua.', buggy: 'Clic: ametralladora. 1 a 4: puestos. E: bajar. Si hay artillero, tira él.', fly: 'W S: avanzar y frenar. Espacio: subir. C: bajar. Clic: autocañón. Clic der.: cohetes. T: munición. 1 a 4: puestos. E: saltar.',
  caza: 'W: a fondo. S: frenar. Shift: nitro. Espacio: derrapar. Clic: ametralladora. G: lanza explosiva. 2: pasar a la torreta.', cazaT: 'Clic: ráfagas. G: lanza explosiva. W A S D: decirle al conductor dónde ponerse. 1: volver al volante.',
  art: 'Clic: ráfagas. Clic der.: acercar. Números: puestos. E: bajar.', pas: 'Números: puestos. E: bajar. Vas de acompañante.',
  mg: 'Clic: ráfagas. Clic der.: acercar. E: soltar. Se recalienta.', aa: 'Clic: disparar. T: munición perforante. E: bajar. Estalla solo al pasar cerca del blanco.', obus: 'Mouse: rumbo y alcance. Clic der.: ver el blanco desde arriba. Clic: fuego. T: humo. E: dejar.',
  bombas: 'W S: acelerador. A D: ladear. Clic: cañones. Clic der.: bombas en el círculo. T: munición. R: volver y aterrizar solo para recargar. E: saltar.', misiles: 'W S: acelerador. A D: ladear. Clic: cañones. Clic der.: misiles al blanco marcado. T: munición. R: volver y aterrizar solo para recargar. E: saltar.' };
const ayuda = (v, i = 0) => VKEYS[i ? (v.def.puestos[i].arma ? 'art' : 'pas') : v.def.avion ? FACCIONES[v.bando].avion : v.def.fija ? v.kind : v.kind === 'bestia' ? v.bando + '_bestia' : v.def.fly ? 'fly' : v.kind === 'tanque' ? 'land' : 'buggy'];
const ARMA = { mg: 'Ametralladora pesada', aa: 'Cañones antiaéreos', obus: 'Obús', bombas: 'Cañones y bombas', misiles: 'Cañones y misiles', EFE_bestia: 'Cañón y ametralladora', ASC_bestia: 'Dos cañones y ametralladora', ZJP_bestia: 'Cañones de riel y katana', APF_bestia: 'Cañón y ametralladora' };
/** Los dos bandos elegidos la última vez (o los de la dirección: ?bandos=NRE,ASC). El primero es el del jugador. */
export function parLeido() {
  const q = new URLSearchParams(location.search).get('bandos')?.split(','), vale = (t) => ORDEN.includes(t);
  const team = [q?.[0], store.get('team', 'EFE')].find(vale) ?? 'EFE';
  return { team, rival: [q?.[1], store.get('rival', null), 'ASC', 'EFE'].find((t) => vale(t) && t !== team) };
}
const _v = new THREE.Vector3(), _va = new THREE.Vector3();

export class HudSystem {
  static id = 'hud';
  static deps = ['war'];

  init(ctx) {
    this.ctx = ctx; this.war = ctx.get('war'); this.world = ctx.get('world');
    this.sel = { map: this.world.map.id, ...parLeido(), skill: store.get('skill', 'veterano'), size: +store.get('tam', 20), cls: store.get('cls', 'asalto'), spawn: 'base' };
    if (!CLASSES[this.sel.cls]) this.sel.cls = 'asalto';
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.screen = null; this.hitT = 0; this.notes = [];
    this.ui = document.getElementById('ui');
    this.cv = document.getElementById('over'); this.g = this.cv.getContext('2d');
    this.carReglas = REGLAS; this._carInicio(); this._muInicio(); this._armInicio(); this._ejerInicio(); this._build(); this._events();
    if (this.touch) { document.body.classList.add('touch'); this._touch(); }
    this.volume(+store.get('vol', 0.8));
    this.scale = 1;
  }

  /* ======================================================= estructura */

  _build() {
    this.ui.append(
      el(`<div id="hud"><div id="scope"></div><div id="ciega"></div>
        <div id="top"><div class="t"><div class="lad"><span class="tk" id="tkY"></span><div class="b"><i></i></div></div><div id="flags"></div><div class="lad"><span class="tk" id="tkR"></span><div class="b"><i></i></div></div></div>
          <div id="eco"></div><div id="bes" hidden></div><div id="cau" hidden></div></div>
        <div id="reloj" hidden><b></b><span></span><em></em></div>
        <div id="cap" hidden><i class="hx"></i><div><span></span><div class="b"><i></i></div></div><em></em></div>
        <div id="banner"></div><div id="feed"></div>
        <div id="caido" hidden><b></b><p></p><div class="b"><i></i></div><small></small></div>
        <div id="left"><div id="radio"></div><div id="gen" hidden></div><div id="esc" hidden><div class="or"><kbd>Z</kbd><span></span></div><div class="ms"></div></div><div class="mi0"><canvas id="mini" width="440" height="440"></canvas><span id="mTec"><kbd>M</kbd>Mando</span></div></div>
        <div id="right"><div id="dron" hidden><kbd>V</kbd><p><b></b><span></span><em></em><small></small></p><div class="b"><i></i></div></div><div id="seats"></div><div id="kit"></div><div class="ar"><div><div id="wname"></div><div id="slot2"></div></div><div id="ammo"></div></div><div id="hp"><em id="sis" hidden></em><b></b><span></span><div class="b"><i></i></div></div></div>
        <div id="prompt"></div><div id="tips"></div><div id="notes"></div><div id="fps"></div></div>`),
      el('<div id="touch"></div>'),
      el(this._menuDom()), el(this._despDom()), el(this._marcDom()), el(this._pausaDom()), el(this._finDom()),
      el(this._carDom()), el(this._muDom()), el(this._armDom()), el(this._mandoDom()), this._opcVelo(), el(this._cargaDom()), el(this._entDom()),
    );
    this._aj = el(this._opcDom()); this.ui.querySelector('#opc .hueco').append(this._aj);
    this.$ = (id) => document.getElementById(id);
    this._menuEventos(); this._pantEventos(); this._carEventos(); this._muEventos(); this._armEventos(); this._mandoEventos(); this._ejerEventos(); this._entEventos();
    this.$('opcX').onclick = () => this._abreOpc(false);
    // un clic suave en todo lo que se aprieta fuera de la batalla
    this.ui.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled) this.ctx.get('audio').ui?.('hitmarker', 0.3); }, true);
  }

  volume(x) { const A = this.ctx.get('audio'); this._vol = x; const m = A.mixer; if (m) { m.masterVolume = 0.95 * x; if (m.masterSum) m.masterSum.gain.value = x; this._volSet = m; this.ambiente(+store.get('amb', 0.5)); } }
  /** Fondo de la batalla (viento, lluvia, ciudad): a la mitad queda como viene. */
  ambiente(x) { this.ctx.get('audio').setBusVolume('ambience', x * 2); }

  _events() {
    const ev = this.ctx.events, W = this.war;
    ev.on('war:hit', (e) => { this.hit = { t: 0.22 + (e.kill ? 0.18 : 0), ...e }; if (e.kill) this.ctx.get('audio').ui?.('kill', 1); });
    ev.on('war:note', (e) => this.note(e));
    ev.on('war:kill', (e) => { this.kill(e); if (this.enCarrera && e.by?.isPlayer && e.by.vehicle?.def.fija) this._mFija++; });
    ev.on('war:roto', ({ v, by }) => { if (this.enCarrera && by?.isPlayer && !v.def.fija) this._mRotos++; });
    ev.on('war:flag', ({ flag, owner, prev }) => {
      if (!this._live() || W.over) return;
      const mine = owner === W.me.team;
      if (owner) this.aviso(mine ? `Tomamos ${flag.name}` : `Perdimos ${flag.name}`, this._flagHint(flag, owner, prev), owner);
      else if (prev === W.me.team) this.aviso(`${flag.name} está cayendo`, '', other(W.me.team));
      if (owner) this.ctx.get('audio').ui?.(mine ? 'kill' : 'damage', 0.6);
    });
    ev.on('war:bestia', (e) => this._besAviso(e));
    ev.on('war:caudillo', (e) => this._cauAviso(e));
    ev.on('war:general', (e) => this._genAviso(e));
    ev.on('war:bomba', (e) => { if (e.tipo === 'planta' && e.quien?.isPlayer) this._mBomba = (this._mBomba ?? 0) + 1; this._sabAviso(e); });
    ev.on('war:cajon', (e) => this._espAviso(e));
    ev.on('war:pista', ({ v, que }) => { if (v !== W.me.vehicle || !this._live()) return; if (que === 'listo') this.note({ text: 'Avión listo', who: `Reparado, con ${v.mag + v.carga} ${v.bombardea ? 'bombas' : 'misiles'}. W: despegar` }); });
    ev.on('war:dron', (e) => this._dronAviso(e));
    ev.on('war:mana', (e) => this._manaAviso(e));
    ev.on('war:capital', (e) => this._tomaAviso(e)); ev.on('war:mision', (e) => this._misAviso(e)); ev.on('war:caza', (e) => this._cazaAviso(e));
    ev.on('war:radio', (e) => this._radio(e));
    ev.on('war:rendido', () => { this._diedT = 1.6; });
    ev.on('war:sistema', ({ team, titulo, texto }) => this._live() && this.aviso(titulo, texto, team));
    ev.on('war:died', () => { this._diedT = 0; });
    ev.on('war:end', (o) => { if (this.attract) return; this._endT = W.caza ? (o.motivo === 'abordaje' ? 2.6 : 5) : W.cine ? (W.cap ? (o.winner === W.cap.A ? 11 : 9) : o.winner === W.sab?.ataca ? 11.5 : 8) : 3.2; this._endO = o; if (W.caza) { this.$('hud').classList.add('fin'); const z = this._cazaCierre(o); this.banner(z.titulo, z.sub, o.winner); this._bT = 5; } if (W.cine) { this.show('cine'); this.banner((W.cap ? this._tomaFinal(o) : this._sabFinal(o)).titulo, '', o.winner); this._bT = 5; } });
    ev.on('war:start', () => { this._espV = null; this._kitK = null; this._cazaH = !!this.war.caza; this.$('hud').classList.toggle('caza', this._cazaH); this.$('hud').classList.remove('fin'); this._marcaT = 0; this._bF = 0; this._bQ = null; this.$('feed').textContent = ''; this.$('notes').textContent = ''; this.notes.length = 0; this._tkM = {}; this._tT = 0; for (const k of ['banner', 'tips', 'radio']) this.$(k).style.opacity = 0; this._flagsDom(); this._sisDom(); this._besDom(); this._cauDom(); this._mapImg = null; this.$('hud').classList.toggle('toma', !!this.war.cap); const R = this.$('reloj'); R.hidden = true; R._k = 0; R.style.setProperty('--k', 0); const C = this.$('ciega'); C.style.opacity = 0; C._o = 0; });
    ev.on('war:vehicle', ({ v, on }) => { if (!on) { this._tT = 0; this.$('tips').style.opacity = 0; return; } if (this.touch) return; this.$('tips').innerHTML = teclas(W.caza ? VKEYS[W.me.asiento ? 'cazaT' : 'caza'] : ayuda(v, W.me.asiento)); this.$('tips').style.opacity = 1; this._tT = 9; });
    document.addEventListener('pointerlockchange', () => {
      const locked = !!document.pointerLockElement;
      if (locked) { this._hadLock = true; this._lkN = 0; if (!this.touch) this.ctx.input.dragLook = false; }
      else if (this._hadLock && this.screen === 'play' && !this._noPause) this.pause(true);
      else if (this._hadLock && this.screen === 'entra' && !this._noPause) { this._entPausa = true; this.war.entSalta(); }
      this._noPause = false;
    });
    document.addEventListener('pointerlockerror', () => {
      // después de Escape, el navegador rechaza la captura por un segundo: se vuelve a pedir solo, y si no, con un clic
      if (this._hadLock) { clearTimeout(this._lkT); this._lkT = setTimeout(() => { if (this.screen === 'play' && !this.ctx.input.pointerLocked && !(this._lkN++ > 2)) this.ctx.input.requestPointerLock(); }, 700); if (this._lkN === 3) this.note({ text: 'Hacé clic para volver a mirar' }); return; }
      this.ctx.input.dragLook = true; if (!this._dl) { this._dl = true; this.note({ text: 'El navegador no deja capturar el mouse: mirá arrastrando con un botón apretado' }); } });
    addEventListener('keydown', (e) => {
      const carga = this.$('load').classList; if (carga.contains('on') && !carga.contains('chica')) return; // la batalla todavía se está preparando
      if (this.$('opc').classList.contains('on')) { if (e.code === 'Escape') this._abreOpc(false); return; }
      if (this.screen === 'mando') return this._mandoTecla(e);
      if (e.code === 'KeyM' && !e.repeat && !this.war.caza && (this.screen === 'play' || this.screen === 'deploy')) { e.preventDefault(); return this.mando(true); }
      if (e.code === 'Escape' || (e.code === 'KeyP' && this.screen !== 'deploy')) {
        if (this.screen === 'pause') this.pause(false); else if (this.screen === 'play' || this.screen === 'deploy') this.pause(true);
        else if (this.screen === 'menu' && !this.$('vEjer').hidden) this._armarCierra(); else if (e.code === 'Escape' && this.screen === 'mun') this._muAtras(true); else if (e.code === 'Escape' && this.screen === 'arm') this._armSale();
      } else if (this.screen === 'deploy') {
        const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (i >= 0) document.querySelectorAll('.cl')[i].click();
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); this._go(); }
      }
      if (e.code === 'Tab' && (this.screen === 'play' || this.screen === 'deploy')) { e.preventDefault(); this._score(true); }
      if (e.code === 'F3') { e.preventDefault(); const f = this.$('fps'); f.style.display = f.style.display === 'block' ? 'none' : 'block'; }
    });
    addEventListener('keyup', (e) => { if (e.code === 'Tab') this._score(false); });
    addEventListener('blur', () => { this._score(false); if (this.screen === 'play' && document.visibilityState === 'hidden') this.pause(true); });
  }
  _live() { return !this.attract && this.screen && this.screen !== 'menu'; }
  _flagHint(f, owner, prev) {
    if (this.war.sab) return this._sabPista(f, owner); if (this.war.cap) return this._tomaPista(f, owner); if (this.war.mis) return this._misPista(f, owner);
    // primero lo que le cambia al que lo tomó; si no le cambia nada, lo que pierde el otro
    for (const t of [owner, other(owner)]) { const x = this.war.sis[t].pista(f, owner, prev); if (x) return x; }
    return '';
  }

  /* ========================================================= pantallas */

  show(s) {
    this.screen = s; if (s === 'end' || s === 'cine') this.war.player.health.reset(true);
    if (this.screen !== 'mando' && this.ctx.input.sordo) { this.ctx.input.sordo = false; if (this.ctx.time.scale) this.ctx.time.scale = 1; }
    for (const id of ['menu', 'camp', 'mun', 'arm', 'deploy', 'mando', 'pause', 'end']) this.$(id).classList.toggle('on', id === s);
    this.$('opc').classList.remove('on'); if (s !== 'play' && s !== 'deploy') this._score(false);
    this.$('hud').classList.toggle('on', s === 'play' || s === 'cine' || s === 'entra'); this.$('hud').classList.toggle('cine', s === 'cine'); this.$('hud').classList.toggle('entra', s === 'entra'); this.$('cin').classList.toggle('on', s === 'entra');
    this.$('touch').classList.toggle('on', this.touch && s === 'play');
    const inp = this.ctx.input;
    inp.frozen = s !== 'play' && s !== 'entra';
    if (inp.frozen) { inp._onBlur(); if (document.pointerLockElement) { this._noPause = true; document.exitPointerLock(); } }
    this.war.freeCam = false;
    if (s === 'menu') { this.war.paused = false; if (!this.war.running) this._attract(); this._menuSync(); }
    this._ponLimite(s);
    if (s === 'camp') this._carVe(); if (s === 'mun') this._muVe();
    if (s === 'pause') { this.$('quit').textContent = this.enCarrera || this.enMundo ? 'Dejar la batalla (no cuenta)' : 'Salir al menú'; this.$('suic').hidden = this._vuelve() === 'deploy'; this.$('pause').querySelector('.hueco').append(this._aj); this._ajuste('c'); }
    if (s === 'deploy') this._deploySync();
  }

  /** Cada modo tiene su límite de unidades por ejército. */
  _ponLimite(s) { if (s === 'menu') ponPlazas(this.modo === 'mundo' ? this.G?.plazas ?? this.plazas : this.ej.max); else if (s === 'mun') ponPlazas(this.G?.plazas); }

  _begin() {
    const S = this.sel; this.enCarrera = this.enMundo = false;
    this._arranca({ map: S.map, team: S.team, rival: S.rival === S.team ? null : S.rival, skill: S.skill, size: S.size, cond: this._condSuelta() }, 'Formando escuadrones');
  }

  /** Ejércitos, cielo y de qué lado sale cada uno: la batalla suelta cambia de punta la mitad de las veces. */
  _condSuelta() {
    const S = this.sel, K = this._ejerCond(); if (S.map === 'fortaleza') return { ...K, fort: this._fuerte() }; if (this._esCap()) return { ...K, bestias: this.ej.bes !== false, cielo: S.cielo === 'azar' ? null : cieloPara(S.cielo, S.map) }; const bestias = this.ej.bes !== false; const L = Object.keys(CIELOS);
    return { ...K, bestias, cielo: cieloPara(S.cielo === 'azar' ? L[(Math.random() * L.length) | 0] : S.cielo, S.map), vuelta: Math.random() < 0.5 };
  }

  /** `lugar`: el nombre del territorio, si no es el del mapa. */
  _arranca(o, texto, lugar) {
    const S = this.sel; o.rival ??= o.team === 'ASC' ? 'EFE' : 'ASC';
    this._conModelos([o.team, o.rival], texto, () => {
      this.attract = false; if (this.enCarrera) { this.xpB = this._xpS = null; } else this._armArranca(); this._endT = null; this._parte = null; this._obj = null; if (!o.sigue) this._obH = null; this._lugar = lugar; this._viste(o.team);
      this.war.paused = false;
      this.war.start(o); this.war.modelos.soltar(bandos(), [...modelosCapital(this.world.map.id), ...modelosGen(o.cond)]);
      this.war.me.deadT = 99; S.spawn = 'base'; this._firstSpawn = true;
      this.show(this.sinEntradas || !this.war.entPrepara() ? 'deploy' : 'entra');
    }, { map: o.map === 'fortaleza' ? 'fort_' + (o.cond?.fort ?? 'ASC') : o.map, dos: [o.team, o.rival], mas: modelosGen(o.cond) });
  }

  _go() {
    if (this.war.me.respawnT > 0 && !this._firstSpawn) return;
    const inp = this.ctx.input;
    if (!this.war.deploy(this.war.cond?.equipo?.cls ?? this.sel.cls, this.sel.spawn)) return;
    const n = +store.get('avisoEsc', 0); if (this._firstSpawn && this.war.esc && n < 2) { store.set('avisoEsc', n + 1); this.banner('Tu escuadrón va con vos', this.touch ? 'Un toque en Órdenes los manda a donde mirás. Mantenido, elegís.' : 'Un toque de Z los manda a donde mirás. Mantenida, elegís.'); this._bT = 7; }
    this._firstSpawn = false;
    this.show('play');
    if (!this.touch && !inp.dragLook) inp.requestPointerLock();
    this.$('scope').style.display = 'none';
  }

  /* =========================================================== avisos */

  /** Un aviso común: si hay uno importante recién puesto (`_bF`), espera a que se lea. Esperan dos como mucho. */
  aviso(...a) { if (!(this._bF > 0)) return this.banner(...a); (this._bQ ??= []).push(a); if (this._bQ.length > 2) this._bQ.shift(); }
  banner(t, sub, team, foto) { const b = this.$('banner'); b.innerHTML = `${foto ? (foto[0] === '<' ? foto : `<img src="${foto}" alt="">`) : ''}<b>${esc(t)}</b>` + (sub ? `<small>${esc(sub)}</small>` : ''); b.style.setProperty('--c', team ? COL[team] : '#ffffff'); b.style.opacity = 1; this._bT = 3.6; }
  note({ text, pts, who }) {
    const d = el(`<div>${esc(text)}${who ? ` <span>${esc(who)}</span>` : ''}${pts ? `<b>${esc(pts)}</b>` : ''}</div>`);
    this.$('notes').prepend(d); this.notes.push({ d, t: 2.6 });
    while (this.$('notes').children.length > 4) this.$('notes').lastChild.remove();
  }
  kill({ victim, by, how, head }) {
    if (this.attract) return;
    const f = this.$('feed'), n = (s) => `<span class="${s.team}">${esc(s.name)}</span>`;
    const d = el(`<div class="${victim.isPlayer || by?.isPlayer ? 'me' : ''}">${by ? n(by) : ''}<em>${esc(how)}${head ? ', cabeza' : ''}</em>${n(victim)}</div>`);
    f.append(d); setTimeout(() => (d.style.opacity = 0), 5200); setTimeout(() => d.remove(), 5800);
    while (f.children.length > 5) f.firstChild.remove();
  }

  _flagsDom() { this.$('flags').replaceChildren(...this.war.flags.map((f) => { const e = el(`<div class="fl hx" title="${esc(f.name)}"><i></i><b>${f.id}</b></div>`); e.hidden = !!f.oculto; f.dom = e; return e; })); }

  /** Refuerzos y barra del sistema de cada bando: el tuyo a la izquierda, siempre. */
  _sisDom() {
    this._eco = {}; const yo = this.war.me.team, D = [yo, other(yo)], L = this.$('top').querySelectorAll('.lad'); D.forEach((t, i) => L[i].style.setProperty('--c', FACCIONES[t].hud));
    this.$('eco').replaceChildren(...D.map((t) => (this._eco[t] = el(`<div><span></span><div class="b"><i style="background:${FACCIONES[t].hud}"></i>${this.war.sis[t].marcas.map((k) => `<s style="left:${k * 100}%"></s>`).join('')}</div></div>`))));
  }

  /* =========================================================== cuadro */

  update(dt) { this._ordenEntrada(dt); this._genEntrada(dt); }

  lateUpdate(dt, ctx) {
    const raw = Math.min(0.1, ctx.time.dt || 0.016), W = this.war;
    if (!this.screen) return;
    const A = ctx.get('audio'); if (A.mixer && this._volSet !== A.mixer) this.volume(this._vol);
    this._perf(); this._carPaso(raw); this._armPaso();
    if (this._rT > 0 && (this._rT -= raw) <= 0) this.$('radio').style.opacity = 0;
    if (this._bT > 0 && (this._bT -= raw) <= 0) this.$('banner').style.opacity = 0;
    if (this._bF > 0 && (this._bF -= raw) <= 0 && this._bQ?.length) { const q = this._bQ.shift(); if (this._live() && !this.war.over) { this.banner(...q); if (this._bQ.length) this._bF = 2.4; } else this._bQ = null; }
    if (this._tT > 0 && (this._tT -= raw) <= 0) this.$('tips').style.opacity = 0;
    for (let i = this.notes.length - 1; i >= 0; i--) { const n = this.notes[i]; n.t -= raw; if (n.t < 0.4) n.d.style.opacity = 0; if (n.t <= 0) { n.d.remove(); this.notes.splice(i, 1); } }
    if (this.screen === 'arm') { this._armCuadro(raw); this._limpia(); return; }
    if (this.attract) {
      if (W.over && !(W.cine?.t < 11)) this._attract();
      if (!W.cine) W.flyover(raw);
      this._limpia();
      return;
    }
    if (this._endT != null && (this._endT -= raw) <= 0) { this._endT = null; if (W.caza && this.enCarrera && this._endO.motivo === 'abordaje') this._cazaAborda(); else this._end(this._endO); }
    if (this.screen === 'entra') { this._limpia(); return; }
    if (this.screen === 'end' || this.screen === 'cine') { if (!W.cine) W.flyover(raw); this._limpia(); return; }
    if (this.screen === 'play' && W.me.caido) this._diedT = 0;
    else if (this.screen === 'play' && !W.me.alive) { this._diedT = (this._diedT ?? 0) + raw; if (this._diedT > 2.8 && !W.over && !W.caza) this.show('deploy'); }
    if (this.screen === 'mando') this._mandoCuadro(raw);
    if (this.screen === 'deploy') { this._dT = (this._dT ?? 0) - raw; if (this._dT <= 0) { this._dT = 0.25; this._deploySync(); } }
    if (this.screen === 'play') this._hud(raw);
    this._overlay(raw);
    this.touch && this._touchSync();
  }

  _limpia() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); }
  _set(e, v) { if (e._v !== v) { e._v = v; e.textContent = v; } }
  _ancho(i, k) { k = Math.round(clamp01(k) * 1000) / 10; if (i._k !== k) { i._k = k; i.style.width = k + '%'; } }

  _hud(dt) {
    const W = this.war, me = W.me, $ = this.$;
    const [O, E] = bandos(), yo = me.team; W.cap ? this._tomaReloj() : W.caza ? this._cazaReloj() : W.mis ? this._misReloj() : this._sabReloj(); this._besVe(); this._cauVe(); this._genVe(); this._espVe(); this._escPanel(); this._caidoVe();
    if (W.caza) this._cazaTop(yo); else for (const [t, id] of [[yo, 'tkY'], [other(yo), 'tkR']]) { const inf = W.sab && t !== W.sab.ataca, n = W.tickets[t], M = (this._tkM[t] = Math.max(this._tkM[t] ?? 1, n)); this._set($(id), inf ? '∞' : n); this._ancho($(id).nextElementSibling.firstElementChild, inf ? 1 : n / M); }
    for (const f of W.flags) {
      const i = f.dom.firstElementChild, p = Math.abs(f.prog), t = f.prog > 0 ? O : E, k = `${Math.round(p * 50)}${t}${f.owner ?? ''}`;
      if (f.dom._k !== k) { f.dom._k = k; i.style.height = p * 100 + '%'; i.style.background = FACCIONES[t].color; i.style.opacity = f.owner ? 1 : 0.6; }
      f.dom.classList.toggle('cer', !!f.cerrado); f.dom.classList.toggle('hot', f.contested || (!f.cerrado && f.count[O] + f.count[E] > 0 && p < 1));
    }
    for (const t of [O, E]) {
      const b = W.sis[t].barra(), e = this._eco[t]; if (!b) continue;
      this._set(e.firstElementChild, b.texto); this._ancho(e._i ??= e.querySelector('i'), b.k); e.classList.toggle('over', !!b.alerta);
    }
    { const x = W.sis[yo].insignia(me), q = $('sis'); if (q.hidden === !!x) q.hidden = !x; if (x) this._set(q, x); }
    // vida y armas
    const v = me.vehicle ?? W.caza?.mio, P = W.player, wp = W.weapons, vida = (hp, n) => { const H = $('hp'), k = hp < 35; this._set(H.children[1], hp); this._set(H.children[2], n); this._ancho(H.lastElementChild.firstElementChild, hp / 100); if (H._b !== k) { H._b = k; H.classList.toggle('mal', k); } };
    if (v) {
      vida(Math.max(0, Math.ceil((v.hp / v.def.hp) * 100)), v.name);
      this._enV = true; $('ammo').style.opacity = 1;
      const s = v.def.shell, D = v.def, i = me.asiento, A = i === 1 ? v.art : null, L = v.municiones, M = !i && L ? L[v.muni] : null;
      const am = i ? (A?.trabada ? 'Recalentada' : '') : D.mg?.calor ? (v.trabada ? 'Recalentada' : '') : D.avion ? `${v.mag}/${v.carga}` : !s ? '' : s.mag ? (v.mag > 0 ? String(v.mag) : 'Recargando') : v.cdShell > 0 ? v.cdShell.toFixed(1).replace('.', ',') : 'Listo';
      if (D.avion && !i) { if (this._am !== am) { this._am = am; $('ammo')._v = null; $('ammo').innerHTML = `${v.mag}<small>${v.carga}</small>`; $('ammo').classList.remove('txt'); } } else { this._set($('ammo'), am); $('ammo').classList.toggle('txt', am.length > 4); }
      this._set($('wname'), i ? (A ? (A.arma.torreta ? 'Ametralladora pesada' : 'Ametralladora') : 'Acompañante') : v.kind === 'explorador' && v.artilleroDe && !W.caza ? 'La torreta la maneja el artillero' : ARMA[v.kind] ?? ARMA[v.bando + '_' + v.kind] ?? (v.def.fly ? 'Autocañón y cohetes' : v.kind === 'tanque' ? 'Cañón y ametralladora' : 'Ametralladora pesada'));
      this._set($('slot2'), D.indirecto ? `Alcance ${Math.round(v.alcance)} m` : D.fija ? '' : D.avion && (v.fase !== 'aire') ? this._enPista(v) : v.def.fly ? `${Math.round(Math.abs(v.speed) * 3.6)} km/h, a ${Math.max(0, Math.round(v.pos.y - W.world.height(clamp(v.pos.x, -W.world.map.half, W.world.map.half), clamp(v.pos.z, -W.world.map.half, W.world.map.half))))} m` : `${Math.round(Math.abs(v.speed) * 3.6)} km/h`);
      if (W.caza) this._cazaKit(v); const kv = 'v' + (M?.n ?? ''); if (!W.caza && this._kitK !== kv) { this._kitK = kv; $('kit').innerHTML = M ? this._fichas([['municion', 'T', '', 0, M.n]]) : ''; }
      const ks = v.asientos.length > 1 ? v.id + v.asientos.map((_, q) => { const o = v.en(q); return o ? (o.isPlayer ? 2 : 1) : 0; }).join('') : '';
      if (this._ks !== ks) { this._ks = ks; $('seats').innerHTML = ks ? v.asientos.map((_, q) => { const o = v.en(q); return `<div class="${o?.isPlayer ? 'yo' : o ? '' : 'li'}"><kbd>${q + 1}</kbd>${v.def.puestos[q].n}<span>${o ? (o.isPlayer ? 'vos' : esc(o.name)) : 'libre'}</span></div>`; }).join('') : ''; }
    } else {
      if (this._tT > 0) { this._tT = 0; $('tips').style.opacity = 0; }
      if (this._ks) { this._ks = ''; $('seats').textContent = ''; }
      if (this._enV) { this._enV = false; this._am = null; $('ammo')._v = null; $('ammo').classList.remove('txt'); }
      const h = wp.getHudState(); vida(me.alive ? Math.max(1, Math.ceil(P.health.value)) : 0, CLASSES[me.cls].name);
      const X = h.especial, am = h.ammo + '/' + (X ? X.fac + (X.sub ?? '') : h.reserve) + h.reloading; if (this._am !== am) { this._am = am; $('ammo').innerHTML = `${h.ammo}<small>${X ? esc(X.sub ?? X.A.unidad) : h.reserve}</small>`; $('ammo').classList.toggle('esp', !!X); $('ammo').style.opacity = h.reloading ? 0.5 : 1; }
      this._set($('wname'), h.name);
      const o = wp.loadout.find((i) => i !== wp.activeId); this._set($('slot2'), o ? wp.states.get(o).def.label : '');
      const cd = me.abilityCd, cdm = me.abilityMax ?? CLASSES[me.cls].cd, mu = wp.muni, lleva = W.sab?.portador === me, kk = me.nades + '|' + me.humos + (cd > 0) + me.cls + me.eq + (mu?.n ?? '') + lleva + (me.esp ? me.esp.fac + !!h.especial : '');
      if (this._kitK !== kk) { this._kitK = kk; $('kit').innerHTML = this._mochila(me, lleva, mu); this._cdI = $('kit').lastElementChild.querySelector('i'); this._cdI.classList.add('cd'); }
      const c = cd > 0 ? Math.round((cd / cdm) * 60) / 60 : 0; if (this._cdI._k !== c) { this._cdI._k = c; this._cdI.style.height = c * 100 + '%'; }
    }
    const scoped = me.alive && !v && wp.current?.scope && wp.adsProgress > 0.82;
    if (this._sc !== scoped) { this._sc = scoped; $('scope').style.display = scoped ? 'block' : 'none'; }
    // avisos de contexto
    let pr = '';
    if (W.caza) pr = this._cazaPrompt(); else if (W.accion && me.alive) pr = W.cap ? this._tomaPrompt() : W.mis ? this._misPrompt() : this._sabPrompt();
    else if (W.auxilio && me.alive) pr = this._escPrompt();
    else if (me.inEnemyBase) pr = '<em>Base enemiga</em>Sus defensas te están pegando';
    else if (!v && me.alive && W.cercaE) pr = this._espPrompt(W.cercaE);
    else if (!v && me.alive && W.near) pr = `<kbd>E</kbd>${W.near.driver ? 'Tomar el mando' : W.near.def.fija ? 'Usar' : 'Subir'}: ${W.near.name}`;
    else if (v?.vuelta && !v.auto) pr = '<em>Fuera del frente</em>El avión pega la vuelta';
    if (this._pr !== pr) { this._pr = pr; $('prompt').innerHTML = pr; $('prompt').style.display = pr ? 'flex' : 'none'; }
    this._capVe(me, yo, other(yo), O);
    this._mT = (this._mT ?? 0) - dt;
    if (this._mT <= 0) { this._mT = 0.066; this._map($('mini'), false); }
  }

  /** El punto donde estás parado: de quién es, cuánto falta y cuántos hay de cada lado. */
  _capVe(me, yo, rival, O) {
    const C = this.$('cap'), W = this.war, f = me.alive && !(me.vehicle?.def.fly) ? W.flags.find((q) => !q.cerrado && Math.hypot(q.x - me.pos.x, q.z - me.pos.z) < (q.r ?? 14) && Math.abs(q.y - me.pos.y) < (q.r ? 2.4 : 12)) : null, p = f ? (yo === O ? f.prog : -f.prog) : 0;
    const ver = !!f && (p < 0.995 || f.contested); if (C.hidden === ver) C.hidden = !ver; if (!ver) return;
    const t = p < 0 ? rival : yo, [h, q, n] = C.children; this._set(h, f.id); const c = FACCIONES[f.owner ?? t].color; if (h._c !== c) { h._c = c; h.style.setProperty('--c', c); }
    this._set(q.firstElementChild, f.contested ? `${f.name}: en disputa` : f.count[yo] ? `${f.owner === yo ? 'Asegurando' : p < 0 ? 'Quitando' : 'Tomando'} ${f.name}` : f.name); const i = q.lastElementChild.firstElementChild; this._ancho(i, Math.abs(p)); if (i._c !== t) { i._c = t; i.style.background = FACCIONES[t].hud; }
    this._set(n, `${f.count[yo]} contra ${f.count[rival]}`); C.classList.toggle('dis', !!f.contested);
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
    for (const r of this.world.kit.rects) if (r.hx < 20) { g.save(); g.translate(P(r.x), P(r.z)); g.rotate(-r.yaw); g.fillStyle = r.zanja ? 'rgba(92,70,46,.95)' : r.pista ? 'rgba(52,56,62,.95)' : 'rgba(226,224,214,.9)'; const w = (r.hx / H) * n, h = (r.hz / H) * n; g.fillRect(-w / 2, -h / 2, w, h); if (r.pista) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = -2; i <= 2; i++) g.fillRect(-0.6, i * h * 0.19 - h * 0.05, 1.2, h * 0.1); } g.restore(); }
    return c;
  }

  _map(cv, big) {
    if (this.war.caza) return this._cazaMapa(cv, big);
    const W = this.war, H = this.world.map.half, g = cv.getContext('2d'), n = cv.width, me = W.me;
    if (!this._mapImg || this._mapId !== this.world.map.id) { this._mapImg = this._terrainImg(); this._mapId = this.world.map.id; }
    const k = big ? (this.world.map.interior ? 1.12 : 1) : 2.15, cx = big ? 0 : clamp(me.pos.x, -H + H / k, H - H / k), cz = big ? 0 : clamp(me.pos.z, -H + H / k, H - H / k);
    const X = (x) => n / 2 + ((x - cx) / H) * (n / 2) * k, Y = (z) => n / 2 + ((z - cz) / H) * (n / 2) * k;
    g.imageSmoothingEnabled = true;
    g.drawImage(this._mapImg, X(-H), Y(-H), n * k, n * k);
    const u = cv._u ?? n / 392; if (this._genSinMapa(g, n, u)) return;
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
    for (const f of W.flags) {
      if (f.oculto) continue; const x = clamp(X(f.x), 16 * u, n - 16 * u), y = clamp(Y(f.z), 16 * u, n - 16 * u), r = 14 * u * (big ? 0.82 : 1) * (big ? 1.15 : 1) * (f.cerrado ? 0.8 : 1); g.globalAlpha = f.cerrado ? 0.55 : 1;
      g.fillStyle = f.owner ? FACCIONES[f.owner].color : '#5d6566'; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; hexa(g, x, y, r * 1.2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${r * 1.4}px "Saira Condensed",sans-serif`; g.fillText(f.id, x, y + 1);
      if (big && !f.cerrado) { g.font = `500 ${17 * u}px Saira,sans-serif`; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(0,0,0,.75)'; const yy = y + r + 12 * u; g.strokeText(f.name, clamp(x, 80 * u, n - 80 * u), yy); g.fillText(f.name, clamp(x, 80 * u, n - 80 * u), yy); }
    }
    g.globalAlpha = 1; this._sabMapa(g, X, Y, u, n, big); this._tomaMapa(g, X, Y, u, n); this._misMapa(g, X, Y, u, n); this._besMapa(g, X, Y, u, n); this._genMapa(g, X, Y, u); this._cauMapa(g, X, Y, u); this._espMapa(g, X, Y, u, n); this._escMapa(g, X, Y, u, tri);
    if (big) {
      const o = W.spawnOptions().find((q) => q.id === this.sel.spawn);
      if (o && this.screen === 'deploy') { const x = X(o.x), y = Y(o.z); g.strokeStyle = '#f0b45a'; g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, 24 * u, 0, 7); g.stroke(); }
      const B = this.world.map.bases[me.team]; g.fillStyle = COL[me.team]; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.arc(X(B.x) + (B.x < 0 ? 6 : -6) * u, Y(B.z), 9 * u, 0, 7); g.fill(); g.stroke();
    } else if (me.alive) tri(X(me.pos.x), Y(me.pos.z), me.vehicle ? (me.asiento ? (me.asiento === 1 && me.vehicle.art ? me.vehicle.art.yaw : W._mirada?.aimYaw ?? me.yaw) : me.vehicle.ctrl.aimYaw) : me.yaw, 11 * u, '#fff');
  }

  /* ======================================================== superpuesto */

  _overlay(dt) {
    const cv = this.cv, g = this.g, dpr = Math.min(2, devicePixelRatio || 1, this.ctx.config.floja ? Math.sqrt(2.2e6 / (innerWidth * innerHeight)) : 2), W0 = Math.round(innerWidth * dpr), H0 = Math.round(innerHeight * dpr);
    if (cv.width !== W0 || cv.height !== H0) { cv.width = W0; cv.height = H0; this._esc = null; }
    // todo lo dibujado crece con la pantalla, igual que el resto de la interfaz
    const U = (this._esc ??= Math.max(0.85, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)), w = innerWidth / U, h = innerHeight / U;
    g.setTransform(dpr * U, 0, 0, dpr * U, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.screen !== 'play' || (this.war.caza && this.war.over)) return;
    const W = this.war, me = W.me, cam = this.ctx.camera;
    cam.updateMatrixWorld();
    const proj = (p, y) => { _v.set(p.x, p.y + y, p.z).project(cam); return _v.z < 1 && _v.z > -1 ? { x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h } : null; };
    const cx = w / 2, cy = h / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // banderas
    for (const f of W.flags) {
      if (f.cerrado) continue; const d = Math.hypot(f.x - cam.position.x, f.z - cam.position.z), p = proj({ x: f.px, y: f.y, z: f.pz }, 12.5 * (f.cloth.userData.k ?? 1) + (f.r ? 0.6 : 0));
      if (!p || p.x < -30 || p.x > w + 30 || p.y < 0) continue;
      const near = Math.hypot(p.x - cx, p.y - cy) < 90, al = near ? 0.35 : 0.85, r = 11;
      p.y = Math.max(p.y, 132);
      g.globalAlpha = al; g.fillStyle = f.owner ? FACCIONES[f.owner].color : '#5a6466'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      hexa(g, p.x, p.y, r * 1.2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 16px "Saira Condensed",sans-serif'; g.fillText(f.id, p.x, p.y + 1);
      g.font = '500 13px Saira,sans-serif'; lee(g, Math.round(d) + ' m', p.x, p.y + r + 10);
    }
    this._reconoce(dt, cam);
    g.globalAlpha = 1; this._sabMarcas(g, proj, w, h); this._tomaMarcas(g, proj, w, h); this._misMarcas(g, proj, w, h); this._cazaMarcas(g, proj, w, h); this._besMarcas(g, w, h, cam, proj); this._genMarcas(g, w, h, cam, proj); this._cauMarcas(g, w, h, cam, proj); this._espMarcas(g, proj, w, h); this._escMarcas(g, proj, w, h);
    // aliados y marcados; de los aliados, el nombre del que más cerca está de la mira
    let cerca = null;
    for (const s of W.soldiers) {
      if (!s.alive || s.isPlayer || s.squad.mia || (s.vehicle && !s.vehicle.def.fija)) continue;
      const mine = s.team === me.team, d = s.pos.distanceTo(cam.position);
      if (mine ? d > 90 : !(s.spotted > W.time || s.visto > W.time)) continue;
      const p = proj(s.pos, 2.15); if (!p) continue;
      g.fillStyle = COL[s.team];
      if (mine) {
        g.globalAlpha = clamp(1.1 - d / 90, 0.25, 0.9); const q = 4.5;
        g.beginPath(); g.moveTo(p.x - q, p.y - q); g.lineTo(p.x + q, p.y - q); g.lineTo(p.x, p.y + 1); g.fill();
        const k = Math.hypot(p.x - cx, p.y + 20 - cy); if (k < (cerca?.k ?? 70) && d < 45 && !me.vehicle) cerca = { k, n: s.name, x: p.x, y: p.y - 14 };
      } else { g.strokeStyle = '#0009'; g.lineWidth = 2; g.save(); g.translate(p.x, p.y); g.rotate(Math.PI / 4); g.strokeRect(-5, -5, 10, 10); g.fillRect(-5, -5, 10, 10); g.restore(); }
      g.globalAlpha = 1;
    }
    if (cerca) { g.fillStyle = COL[me.team]; g.font = '500 14px Saira,sans-serif'; lee(g, cerca.n, cerca.x, cerca.y); }
    for (const v of W.vehicles) {
      if (!v.alive || v === me.vehicle || v.fuera) continue;
      const d = v.pos.distanceTo(cam.position);
      if (v.def.fija) {
        if (v.driver || d > 45 || me.vehicle) continue; const p = proj(v.pos, 2.1); if (!p) continue;
        g.globalAlpha = clamp(1.2 - d / 45, 0, 0.9); g.fillStyle = '#f3efe0'; g.font = '500 13px Saira,sans-serif'; lee(g, v.name, p.x, p.y); g.globalAlpha = 1; continue;
      }
      if (W.caza && v.team !== me.team) continue;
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
      if (!v.driver && d < 40 && !me.vehicle) { g.font = '500 13px Saira,sans-serif'; lee(g, v.name + ' libre', p.x, p.y - 10); }
      g.globalAlpha = 1;
    }
    if (!me.alive) return;
    const X = this._enMira;
    if (X && !me.vehicle?.def.avion) { g.fillStyle = '#ff6a5c'; g.font = '600 15px Saira,sans-serif'; lee(g, X.n, cx, cy + 62); g.font = '500 13px Saira,sans-serif'; lee(g, X.d + ' m', cx, cy + 79); }
    // mira
    const v = me.vehicle;
    const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    const stroke = (fn, col = X ? '#ff5a4a' : 'rgba(255,255,255,.95)', lw = 2) => { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = lw + 2; fn(); g.strokeStyle = col; g.lineWidth = lw; fn(); };
    if (v && me.asiento) {
      const A = me.asiento === 1 ? v.art : null;
      if (A) { this._miraFija(g, v, proj, stroke, line, cx, cy); if (A.calor > 0.02) { g.lineCap = 'round'; this._arcoCalor(g, cx, cy, A.calor, A.trabada, stroke); g.lineCap = 'butt'; } }
    } else if (v) {
      if (v.def.fija && !v.def.indirecto) this._miraFija(g, v, proj, stroke, line, cx, cy);
      else if (!v.def.indirecto) { stroke(() => { g.beginPath(); g.arc(cx, cy, v.def.fly ? 17 : 13, 0, 7); g.stroke(); }, 'rgba(255,255,255,.85)', 1.5); stroke(() => line(cx - 2, cy, cx + 2, cy)); }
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
      const px = Math.tan((wp.spreadDegrees * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360) * (h / 2);
      if (me.esp?.enMano) { if (!W.player.movement.sprinting || me.esp.gatillo) this._espMira(g, me.esp, cx, cy, h, stroke, line, px); }
      else if (a < 0.6 && !W.player.movement.sprinting) {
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

  /** Qué está haciendo el avión cuando no lo llevás vos. */
  _enPista(v) { return v.fase === 'vuelve' ? 'Aterriza solo. R: seguir volando' : v.fase === 'carrera' ? 'Despegando' : v.fase === 'rueda' ? 'Rodando a la cabecera' : v.listo ? 'W: despegar' : 'Reparando y recargando'; }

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
    g.fillStyle = '#fff'; g.font = '500 14px Saira,sans-serif'; lee(g, `${Math.round(v.alcance)} m · ${(v.sol?.t ?? 0).toFixed(1)} s`, q.x, q.y - 34);
  }

  /** Mira de las armas fijas: cruz abierta con punto, que crece al acercar, y los aviones enemigos entre corchetes para el antiaéreo. */
  _miraFija(g, v, proj, stroke, line, cx, cy) {
    const z = this.war.cam.zoom ?? 0, r = 16 + z * 26, L = 9 + z * 16, col = this._enMira ? '#ff5a4a' : '#fff';
    stroke(() => { line(cx - r - L, cy, cx - r, cy); line(cx + r, cy, cx + r + L, cy); line(cx, cy + r, cx, cy + r + L); if (z > 0.5) line(cx, cy - r - L, cx, cy - r); }, col, 2);
    stroke(() => { g.beginPath(); g.arc(cx, cy, 1.6, 0, 7); g.stroke(); }, col, 2);
    if (z > 0.05) { g.globalAlpha = z * 0.7; stroke(() => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }, '#fff', 1); g.globalAlpha = 1; }
    if (v.kind !== 'aa') return;
    for (const q of this.war.vehicles) {
      if (!q.alive || !q.def.fly || !q.viva || q.team === v.team) continue;
      const d = q.pos.distanceTo(v.pos); if (d > 300) continue;
      const p = proj(q.pos, 0); if (!p) continue;
      const m = Math.max(12, Math.min(46, 1700 / d)), e = m * 0.45;
      stroke(() => { g.beginPath(); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.moveTo(p.x + a * m, p.y + b * (m - e)); g.lineTo(p.x + a * m, p.y + b * m); g.lineTo(p.x + a * (m - e), p.y + b * m); } g.stroke(); }, '#ff5a4a', 2);
    }
  }

  /** Avión: punto de caída de las bombas, acelerador y horizonte. */
  _miraAvion(g, v, proj, stroke, cx, cy) {
    const vacio = v.mag < 1 && v.carga < 1, mal = v.hp < v.def.hp * 0.4, R = v.pista;
    if (R && (v.auto || vacio || mal)) {
      const q = proj({ x: R.x, y: R.y + 2, z: R.z }, 0); if (q && !v.auto) stroke(() => { g.beginPath(); g.moveTo(q.x - 9, q.y); g.lineTo(q.x + 9, q.y); g.moveTo(q.x - 5, q.y - 5); g.lineTo(q.x, q.y); g.lineTo(q.x + 5, q.y - 5); g.stroke(); }, '#fff', 2);
      g.save(); g.fillStyle = '#fff'; g.font = '600 17px "Saira Condensed",sans-serif'; lee(g, v.auto ? 'Volviendo a la pista' : vacio ? `Sin ${v.bombardea ? 'bombas' : 'misiles'}. R: volver a recargar` : 'Muy golpeado. R: volver a reparar', cx, cy + 70); g.restore();
    }
    if (v.auto) return;
    if (v.bombardea && v.impacto && v.mag > 0) { const q = proj(v.impacto, 0); if (q) stroke(() => { g.beginPath(); g.arc(q.x, q.y, 14, 0, 7); g.moveTo(q.x - 3, q.y); g.lineTo(q.x + 3, q.y); g.stroke(); }, '#f0b45a', 2); }
    const x = cx - 150, y0 = cy + 60, H = 120; g.globalAlpha = 0.85;
    stroke(() => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - H); g.stroke(); }, 'rgba(255,255,255,.35)', 3);
    stroke(() => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - H * v.gas); g.stroke(); }, '#fff', 3);
    g.save(); g.translate(cx, cy); g.rotate(-v.roll); stroke(() => { g.beginPath(); g.moveTo(-64, 0); g.lineTo(-40, 0); g.moveTo(40, 0); g.lineTo(64, 0); g.stroke(); }, 'rgba(255,255,255,.55)', 1.5); g.restore();
    if (v.alt < 22 && v.vel.y < -4) { g.fillStyle = '#ff5146'; g.font = '700 22px "Saira Condensed",sans-serif'; g.fillText('Subí', cx, cy - 78); }
    g.globalAlpha = 1;
  }

  /**
   * Quién es ese: diez veces por segundo mira qué enemigo a la vista cae en la mira, y lo dice (nombre, distancia y la mira en
   * rojo). Al que está en la mira, y al que te tira de cerca y se ve, le queda la marca un par de segundos. Es solo de la
   * pantalla: los bots no se enteran. El que está escondido en el pasto no aparece.
   */
  _reconoce(dt, cam) {
    if ((this._recT = (this._recT ?? 0) - dt) > 0) return; this._recT = 0.1;
    const W = this.war, me = W.me; this._enMira = null; if (!me.alive) return;
    const P = cam.position, F = _v.set(0, 0, -1).applyQuaternion(cam.quaternion), fx = F.x, fy = F.y, fz = F.z, L = [], ph = this.ctx.get('physics');
    const ve = (x, y, z) => { _va.set(x, y, z); return ph.lineOfSight(P, _va, ph.MASK.WORLD); };
    for (const s of W.soldiers) {
      if (!s.alive || s.caido || s.team === me.team || s.isPlayer || (s.vehicle && !s.vehicle.def.fija)) continue;
      const dx = s.pos.x - P.x, dy = s.pos.y + (s.crouched ? 0.7 : 1.15) - P.y, dz = s.pos.z - P.z, d = Math.hypot(dx, dy, dz); if (d > 190) continue;
      const al = dx * fx + dy * fy + dz * fz; if (al < d * 0.5) continue;
      if (d > 12 && ((s.velado > W.time) || (s.crouched && W.time - (s.tiroT ?? -9) > 3 && this.world.esconde(s.pos.x, s.pos.z)))) continue;
      const f = Math.sqrt(Math.max(0, d * d - al * al)), tira = d < 120 && W.time - (s.tiroT ?? -9) < 0.6;
      if (f < 0.75 + d * 0.012) L.push({ s, d, k: f - 1000 }); else if (tira && !(s.visto > W.time + 0.7)) L.push({ s, d, k: d });
    }
    L.sort((a, b) => a.k - b.k); let n = 0;
    for (const q of L) { if (n++ > 3) break; const s = q.s; if (!ve(s.pos.x, s.pos.y + (s.crouched ? 0.95 : 1.5), s.pos.z)) continue; if (q.k < 0) { s.visto = W.time + 2.5; if (!this._enMira) this._enMira = { n: s.name, d: Math.round(q.d) }; } else s.visto = Math.max(s.visto ?? 0, W.time + 1.6); }
    if (this._enMira) return;
    for (const v of W.vehicles) {
      if (!v.alive || v.team === me.team || v.def.fija || v.fuera || !v.name) continue;
      const dx = v.pos.x - P.x, dy = v.pos.y + 1.4 - P.y, dz = v.pos.z - P.z, d = Math.hypot(dx, dy, dz), al = dx * fx + dy * fy + dz * fz; if (d > 260 || al < d * 0.7 || Math.sqrt(Math.max(0, d * d - al * al)) > 2.2 + d * 0.01) continue;
      if (ve(v.pos.x, v.pos.y + 2, v.pos.z)) { this._enMira = { n: v.name, d: Math.round(d) }; return; }
    }
  }

  /* ====================================================== rendimiento */

  /** Resolución dinámica: baja la escala si no se llega a ~45 fps, enseguida si va muy mal, y la sube de a poco si sobra. */
  /** F3. La segunda línea dice en qué se va el cuadro: lo que tarda el juego, lo que tarda en armar el dibujo, y la placa por etapa. */
  _medidas() {
    const c = this.ctx, R = c.get('render'), A = c.get('audio'), E = c.engine, M = R.medidor, el = this.$('fps'), si = !el.classList.contains('no') && getComputedStyle(el).display !== 'none', s = R.screenSize; if (M) M.detalle = si; if (!si) return;
    const son = (A.running ? (A.actx.state === 'running' ? 'andando, nivel ' + (A.stats.nivel ?? 0).toFixed(2) + (A.stats.huecos > 0.005 ? `, huecos ${(A.stats.huecos * 100).toFixed(0)} %` : '') + (A.stats.alivio ? `, aliviado ${A.stats.alivio}` : '') : 'en pausa') : A.failed ? 'apagado' : 'sin empezar') + (A.stats.rehechos ? ` (rearmado ${A.stats.rehechos}: ${A.stats.motivo})` : ''), n = (x) => (x ?? 0).toFixed(1);
    const partes = M?.ms != null ? `placa ${n(M.ms)} ms (${Object.entries(M.partes).filter(([, v]) => v > 0.05).map(([k, v]) => `${k} ${n(v)}`).join(', ')})` : 'placa sin medir', I = R.renderer.info.render;
    this._set(el, `${Math.round(1000 / this._ft)} fps · ${s.width}×${s.height} · ${c.config.gpu ?? ''} · sonido ${son}\ncuadro ${n(this._ft)} ms · juego ${n((E.ms ?? 0) - (E.msDibujo ?? 0))} ms · dibujo ${n(E.msDibujo)} ms · ${partes} · ${I.calls} dibujos, ${(I.triangles / 1e6).toFixed(1)} M triángulos, ${R.renderer.info.programs?.length ?? 0} programas`);
  }

  _perf() {
    const now = performance.now(), d = now - (this._lt ?? now); this._lt = now;
    if (d <= 0 || d > 5000 || document.hidden) return;
    if (this.$('load').classList.contains('on')) { this._ft = 0; this._pt = -1500; this._prueba = null; return; }        // la carga no cuenta como lentitud
    if (d > 400) { if ((this._hipo = (this._hipo ?? 0) + 1) < 3) return; } else this._hipo = 0;        // un tirón suelto (una carga) no cuenta; varios seguidos, sí
    const a = 1 - Math.exp(-d / 500); this._ft = this._ft ? this._ft + (d - this._ft) * a : d;
    if ((this._fpsT = (this._fpsT ?? 0) + d) > 500) { this._fpsT = 0; this._medidas(); }
    if (this.noDrs || (this._pt = (this._pt ?? 0) + d) < 1200) return;
    const ft = this._ft, q = this.ctx.config.q, paso = this._pt; this._pt = 0; this._base ??= q.renderScale; this._tope ??= 1;
    const piso = Math.max(0.5, 0.38 / this._base); let s = this.scale; this._sube = (this._sube ?? 0) + paso; this._bien = ft < 17.6 ? (this._bien ?? 0) + paso : 0;
    if (this._cpuT > 0) this._cpuT -= paso;
    // ¿Sirvió bajar? Con menos píxeles el cuadro tiene que tardar menos. Si tarda casi lo mismo, el freno no es la placa sino el
    // procesador, y achicar la imagen solo la deja borrosa: se vuelve a la resolución entera y por un rato no se toca más.
    const P = this._prueba; this._prueba = null;
    // Si el navegador mide la placa no hay que adivinar: se busca que la placa termine en unos 13 ms (lo que entra en 60 por segundo),
    // sin bajar de tres cuartos de la resolución salvo que ni así alcance. Si va lento y a la placa le sobra tiempo, no se toca.
    const M = this.ctx.get('render').medidor, pl = M?.cuantos > 3 ? M.ms : null, sobra = pl != null && pl < Math.min(15, ft * 0.6);
    if (M?.ext && !this.sinPlacaMedida) {
      if (pl == null) { if ((this._espera = (this._espera ?? 0) + paso) > 12000) this.sinPlacaMedida = true; return; }
      this._espera = 0; const lim = Math.max(piso, pl > 28 ? 0 : pl > 20 ? 0.62 : 0.74);
      if (pl > 15.4 && ft > 17.6) s = Math.max(Math.min(s, lim), s * Math.max(0.75, Math.min(0.97, Math.sqrt(13.2 / pl))));
      else if (pl < 10.8 && s < 1 && this._sube > 4000) s = Math.min(1, s + 0.06);
      if (s !== this.scale) this._sube = 0;
    } else if (sobra && ft > 22) { if (s < this._tope) s = Math.min(this._tope, s + 0.12); this._bien = 0; this._cpuT = 5000; }
    else if (P && 1 - ft / P.ft < (1 - (s * s) / (P.s * P.s)) * 0.3) { this._cpuN = (this._cpuN ?? 0) + 1; this._cpuT = Math.min(240000, 30000 * 2 ** (this._cpuN - 1)); s = this._tope; this._bien = 0; }
    else if (ft > 22 && !(this._cpuT > 0)) { if (P) this._cpuN = 0; if (this._sube < 8000 && this._subio) this._tope = this.scale - 0.08; this._subio = false; s = Math.max(piso, s * Math.max(0.65, Math.min(0.94, Math.sqrt(18 / ft)))); if (s < this.scale - 0.004) this._prueba = { s: this.scale, ft }; }
    else if (this._bien > 5000 && s < this._tope) { s = Math.min(this._tope, s + 0.08); this._bien = this._sube = 0; this._subio = true; }
    this._lento = ft > 38 && (s <= piso + 0.01 || this._cpuT > 0) ? (this._lento ?? 0) + paso : 0;
    if (this._lento > 6000 && !this._dijo && this.screen === 'play') { this._dijo = true; const c = this.ctx.config; if (c.sinPlaca) this.note({ text: 'Va lento porque el navegador no usa la placa de video', who: 'Prendé la aceleración de gráficos en la configuración del navegador y reinicialo.' }); else if (c.quality !== 'min') this.note({ text: 'Va lento', who: 'En Opciones podés poner los gráficos en Mínimos y recargar la página.' }); }
    if (Math.abs(s - this.scale) > 0.004) { this.scale = s; q.renderScale = this._base * s; this.ctx.engine.resize(); this.ctx.get('render').medidor?.olvida(); }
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

for (const M of [HUDENTRADA, HUDSAB, HUDCAPITAL, HUDMISION, HUDCAZA, HUDESP, HUDESC, HUDCARRERA, HUDARM, HUDMANDO, HUDEJER, HUDMUNDO, HUDBESTIAS, HUDCAUDILLOS, HUDGENERALES, HUDMENU, HUDPANT]) for (const k of Object.keys(M)) { if (k in HudSystem.prototype) throw new Error(`Método repetido en la interfaz: ${k}`); HudSystem.prototype[k] = M[k]; }
