import { sueltaTela } from '../especiales/cajon.js';
import { avisos } from '../facciones/unidades.js';
import { avisosArmas } from '../facciones/armas.js';
import { ESPECIAL } from '../especiales/armas/index.js';
import { DRONES } from '../especiales/dron.js';
import { MAPS } from '../battle/maps.js';
import { CIELOS, cieloPara } from '../battle/cielos.js';
import { SKILL } from '../battle/bots.js';
import { FACCIONES, LIBRES, ORDEN, PRINCIPALES, bandos } from '../facciones/index.js';
import { FORTALEZAS } from '../facciones/fortalezas.js';
import { MANAS } from '../battle/manas.js';
import { modelosCapital } from '../battle/capitales/index.js';
import { CAPITAL } from '../facciones/capitales.js';
import { cuantas, refuerzos, chance } from '../battle/ejercito.js';
import { pronostico } from './ejercito.js';
import { icono } from './iconos.js';
import { el, esc, segmenta, store } from './util.js';

/** Menú principal, opciones y pantalla de carga. Se mezcla con HudSystem. */

/** La campaña es del Imperio y la Comuna. */
const DE_CAMPANA = ['EFE', 'ASC'];
/** «Imperio», «Roma», «Alta Mar»: para donde no entra el nombre entero. */
export const corto = (t) => FACCIONES[t].corto ?? FACCIONES[t].pais.replace(/^(el|la|los|las) /, '');
export const retrato = (t) => `arte/${t}.webp`;
export const foto = (m) => `arte/${m}.webp`;

const CONTROLES = [
  ['A pie', [['W A S D', 'Moverse'], ['Shift', 'Correr'], ['C', 'Agacharse'], ['Espacio', 'Saltar'], ['Clic', 'Disparar'], ['Clic derecho', 'Apuntar con la mira'], ['R', 'Recargar'], ['1 2 o rueda', 'Cambiar de arma'], ['T', 'Cambiar de munición'], ['B', 'Automático, ráfaga o tiro a tiro'], ['G', 'Granada o equipo'], ['H', 'Granada de humo'], ['Q', 'Habilidad de la clase'], ['F', 'Golpe cuerpo a cuerpo']]],
  ['Vehículos, aviones y armas fijas', [['E', 'Subir y bajar'], ['1 a 6', 'Cambiar de puesto'], ['T', 'Cambiar de munición'], ['V', 'Cambiar la cámara'], ['R', 'Avión: aterrizar solo y recargar']]],
  ['Escuadrón y mando', [['Z', 'Orden según lo que mirás'], ['Z mantenida', 'Elegir la orden'], ['M', 'Mapa de mando: ejército y artillería'], ['N', 'Orden del general'], ['E mantenida', 'Levantar a un herido, armar o desarmar la carga'], ['B con la carga', 'Soltarla'], ['Tab', 'Marcador'], ['Esc', 'Pausa']]],
];
/** Lo que puede caer en un cajón en esta batalla. */
const avisosCampo = (dos) => dos.flatMap((t) => [ESPECIAL[t] && `En un cajón puede bajar: ${ESPECIAL[t].n}. ${ESPECIAL[t].d}`, DRONES[t] && `Dron ${DRONES[t].n}. ${DRONES[t].d}`]).filter(Boolean);
const CONSEJOS = ['Las armas especiales bajan en cajones con luz ámbar; los drones, con luz celeste. Son del primero que llega, también del enemigo.', 'V le cambia la tarea a tu dron: explorar, atacar o cuidarte. Mantenida, lo mandás adonde mirás.', 'Al que lleva un arma especial se la podés sacar: la suelta cuando cae.', 'Un toque de Z manda a tu escuadrón adonde mirás. Mantenida, elegís la orden.', 'M abre el mapa de mando: la batalla sigue en cámara lenta mientras das órdenes.', 'Los heridos de tu escuadrón se levantan manteniendo E al lado. Si caés, ellos vienen por vos.', 'La granada de humo tapa la vista de todos, también la de los que manejan armas fijas.', 'En un vehículo, los números cambian de puesto: el artillero maneja su propia ametralladora.', 'Con T cambiás de munición. El tanque lleva perforante para blindados, explosiva para la tropa y metralla para cuando los tenés encima.', 'Agachado te ven menos, y entre el follaje casi nada.', 'Un punto con gente de los dos bandos no se mueve: hay que limpiarlo antes de tomarlo.', 'El Antitanque arregla vehículos con Q. El Apoyo cura y reparte munición.', 'A un tanque se le pega de costado o de atrás. De frente el proyectil rebota o apenas lo marca.', 'Un tiro bajo en el costado corta la oruga. Uno atrás prende el motor.', 'Con la oruga cortada, quedate quieto: la dotación la arregla en unos segundos. Mientras tanto, dales el frente.'];

export const HUDMENU = {
  _menuDom() {
    const fila = (c, L) => `<div class="sides">${L.map((t) => `<button class="${c}" data-t="${t}" title="${FACCIONES[t].name}">${FACCIONES[t].icono}<b>${corto(t)}</b></button>`).join('')}</div>`, lista = (c, id) => `${fila(c, PRINCIPALES)}<div class="libs"><h3>Tierras libres</h3>${fila(c, LIBRES)}</div><div class="ficha" id="${id}"></div>`;
    return `<section id="menu" class="scr"><header class="barra"><h1>Magallanes 2100</h1>
        <nav class="pest"><button id="mMundo">Guerra mundial</button><button id="mCamp">Campaña</button><button id="mSuelta">Batalla suelta</button></nav>
        <button id="carta" class="carta" title="Rangos y armería"></button><button id="bOpc" class="ib">${icono('engranaje')}Opciones</button></header>
      <div class="esc">
        <div class="lado" id="bBando"><h2>Tu facción</h2>${lista('side', 'lema')}</div>
        <div class="rets" aria-hidden="true"><img id="rA" alt=""><img id="rB" alt=""></div>
        <div class="lado der" id="contra"><h2>Contra</h2>${lista('riv', 'lemaB')}</div>
        <div id="bCamp"></div><div id="bMundo"></div>
        <div class="opts" id="bOpts">
          <div class="op" id="lE"><h3>Ejércitos</h3><button class="ib" id="bArmar"></button></div>
          <div class="op"><h3>Rivales</h3><select id="oS">${Object.entries(SKILL).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('')}</select></div>
          <div class="op"><h3>Por bando</h3><select id="oN"><option value="8">8</option><option value="12">12</option><option value="16">16</option><option value="20">20</option></select></div>
          <div class="op" id="lF"><h3>Misión</h3><select id="oF"></select></div>
          <div class="op" id="lC"><h3>Cielo</h3><select id="oC"><option value="azar">Al azar</option>${Object.entries(CIELOS).map(([k, c]) => `<option value="${k}">${c.n}</option>`).join('')}</select></div></div>
        <div id="bFrente"><div class="maps">${[...MAPS, { id: 'capital', name: 'Capital', blurb: 'La ciudad de la facción elegida, en tres etapas y con su propio final.', foto: 'cap_ASC' }].map((m) => `<button class="map" data-m="${m.id}" title="${esc(m.blurb)}"><img src="${foto(m.foto ?? m.id)}" alt="" loading="lazy"><b>${m.name}</b></button>`).join('')}</div></div></div>
      <footer class="acc"><p id="resumen"></p><button class="btn alt" id="nueva" hidden>Campaña nueva</button><button class="btn" id="play">Ir al frente</button></footer>
      <div class="velo" id="vEjer" hidden><div class="panel ejer"><div id="bEjer"></div><div class="row pie"><button class="btn" id="eListo">Listo</button></div></div></div></section>`;
  },
  _opcDom() {
    return `<div class="ajustes"><nav class="pest"><button data-p="a" aria-pressed="true">Ajustes</button><button data-p="c" aria-pressed="false">Controles</button></nav>
      <div class="aj" data-p="a">
        <div class="sl"><h3>Gráficos</h3><select id="oQ"><option value="min">Mínimos</option><option value="low">Bajos</option><option value="medium">Medios</option><option value="high">Altos</option><option value="ultra">Máximos</option></select></div><p class="nota" id="notaQ" hidden>Las sombras y los efectos nuevos se ven al recargar la página.</p>
        <div class="sl"><h3>Sensibilidad</h3><input type="range" id="rS" min="0.2" max="3" step="0.05" aria-label="Sensibilidad"><span class="num" id="vS"></span></div>
        <div class="sl"><h3>Campo de visión</h3><input type="range" id="rF" min="55" max="95" step="1" aria-label="Campo de visión"><span class="num" id="vF"></span></div>
        <div class="sl"><h3>Volumen</h3><input type="range" id="rV" min="0" max="1" step="0.05" aria-label="Volumen"><span class="num" id="vV"></span></div>
        <div class="sl"><h3>Ambiente</h3><input type="range" id="rAmb" min="0" max="1" step="0.05" aria-label="Volumen del ambiente"><span class="num" id="vAmb"></span></div></div>
      <div class="aj ctl" data-p="c" hidden>${CONTROLES.map(([t, L]) => `<div><h3>${t}</h3><dl>${L.map(([k, x]) => `<dt>${k.split(/ (?=[A-Z]$|[A-Z] )/).map((q) => `<kbd>${q}</kbd>`).join('')}</dt><dd>${x}</dd>`).join('')}</dl></div>`).join('')}</div></div>`;
  },
  _menuEventos() {
    const $ = this.$, S = this.sel, cfg = this.ctx.config;
    $('oS').value = S.skill; $('oN').value = S.size; $('oQ').value = cfg.quality;
    for (const k of ['oS', 'oN', 'oF', 'oQ']) segmenta($(k));
    document.querySelectorAll('.side').forEach((b) => (b.onclick = () => this._elige(b.dataset.t, S.rival === b.dataset.t ? S.team : S.rival)));
    document.querySelectorAll('.riv').forEach((b) => (b.onclick = () => this._elige(S.team, b.dataset.t)));
    document.querySelectorAll('.map').forEach((b) => (b.onclick = () => this._pickMap(b.dataset.m)));
    for (const i of document.querySelectorAll('#menu img')) i.onerror = () => { i.style.visibility = 'hidden'; };
    $('oS').onchange = (e) => { S.skill = e.target.value; store.set('skill', S.skill); };
    $('oN').onchange = (e) => { S.size = +e.target.value; store.set('tam', S.size); };
    S.fort = store.get('fort', 'suya'); $('oF').onchange = (e) => { S.fort = e.target.value; store.set('fort', S.fort); if (S.map === 'fortaleza') this._conModelos([S.team, S.rival], 'Abriendo el hangar', () => { this._attract(); this._menuSync(); }); else if (this._esCap()) this._pickMap('capital'); };
    $('oC').value = S.cielo = CIELOS[store.get('cielo', 'mapa')] ? store.get('cielo', 'mapa') : 'azar'; $('oC').onchange = (e) => { S.cielo = e.target.value; store.set('cielo', S.cielo); if (S.cielo !== 'azar') this._loading('Esperando el tiempo justo', () => { this._attract(); this._menuSync(); }); };
    $('oQ').onchange = (e) => { store.set('q', e.target.value); this._quality(e.target.value); };
    $('play').onclick = () => (this.modo === 'camp' ? this._campEntra() : this.modo === 'mundo' ? this._muEntra() : this._begin());
    $('mCamp').onclick = () => this._modo('camp'); $('mSuelta').onclick = () => this._modo('suelta'); $('mMundo').onclick = () => this._modo('mundo');
    $('nueva').onclick = () => (this.modo === 'mundo' ? this._muNueva() : this._campNueva());
    $('bArmar').onclick = () => { $('vEjer').hidden = false; }; $('eListo').onclick = () => this._armarCierra(); $('vEjer').onclick = (e) => { if (e.target === $('vEjer')) this._armarCierra(); };
    $('bOpc').onclick = () => this._abreOpc(true);
    const range = (id, v, val, fmt, fn) => { const i = $(id), o = $(v), pinta = () => { o.textContent = fmt(+i.value); i.style.setProperty('--k', (i.value - i.min) / (i.max - i.min)); }; i.value = val; pinta(); i.oninput = () => { pinta(); fn(+i.value); }; };
    range('rS', 'vS', +store.get('sens', 1), (x) => x.toFixed(2).replace('.', ','), (x) => { cfg.sensitivity = 0.0022 * x; store.set('sens', x); });
    range('rF', 'vF', cfg.fov, (x) => x + '°', (x) => { cfg.fov = x; store.set('fov', x); });
    range('rV', 'vV', +store.get('vol', 0.8), (x) => Math.round(x * 100) + ' %', (x) => { this.volume(x); store.set('vol', x); });
    range('rAmb', 'vAmb', +store.get('amb', 0.5), (x) => Math.round(x * 100) + ' %', (x) => { store.set('amb', x); this.ambiente(x); });
    const A = this._aj; A.querySelector('.pest').onclick = (e) => { const p = e.target.dataset.p; if (p) this._ajuste(p); };
    this._estilos();
  },
  _ajuste(p) { for (const b of this._aj.querySelectorAll('.pest button')) b.setAttribute('aria-pressed', b.dataset.p === p); for (const d of this._aj.querySelectorAll('.aj')) d.hidden = d.dataset.p !== p; },
  /** Opciones desde el menú: el mismo panel que se ve en la pausa. */
  _abreOpc(si) { const V = this.$('opc'); V.classList.toggle('on', si); if (si) { V.querySelector('.hueco').append(this._aj); this._ajuste('a'); } },
  _armarCierra() { this.$('vEjer').hidden = true; this._menuSync(); },

  /** Reglas de color de cada facción: tarjetas del menú y registro de bajas. */
  _estilos() {
    const e = document.createElement('style');
    e.textContent = ORDEN.map((t) => { const F = FACCIONES[t]; return `:is(.side,.riv)[data-t=${t}]{--c:${F.acento};--cf:${F.fondo}}#feed .${t}{color:${F.claro}}`; }).join('');
    document.head.append(e);
  },
  /** Pinta la interfaz con los colores de una facción. */
  _viste(t) {
    const F = FACCIONES[t], r = document.documentElement.style; r.setProperty('--me', F.acento); r.setProperty('--mec', F.claro); r.setProperty('--mef', F.fondo); r.setProperty('--bo', F.boton[0]); r.setProperty('--bot', F.boton[1]);
  },

  /** Elige bando y rival para la batalla suelta. Los modelos que falten empiezan a bajar ya. */
  _elige(team, rival) {
    const S = this.sel;
    if (this.modo !== 'suelta') { S.team = team; if (S.rival === team) S.rival = PRINCIPALES.find((t) => t !== team); }
    else { S.team = team; S.rival = rival; }
    store.set('team', S.team); store.set('rival', S.rival);
    if (S.map === 'fortaleza' && !this._fuerte()) return this._pickMap(MAPS[0].id);   // los pueblos libres no tienen fortaleza
    if (this._esCap()) return this._pickMap(this._ciudad() ? 'capital' : MAPS[0].id);
    this._menuSync();
    this.ctx.config.modelos.then((M) => M.traer([S.team, S.rival].filter((t) => !M.tiene(t)))).catch(() => {});
  },
  /** De quién es la fortaleza en la batalla suelta: la tuya (defendés) o la del rival (la vas a volar). */
  _fuerte(dos = [this.sel.team, this.sel.rival]) { const [a, b] = this.sel.fort === 'mia' ? dos : [dos[1], dos[0]]; return FORTALEZAS[a] ? a : FORTALEZAS[b] ? b : null; },
  _esCap(m = this.sel.map) { return m.startsWith('cap_'); },
  /** De quién es la capital: la del rival (la atacás) o la tuya (la defendés). Usa la misma elección que la fortaleza. */
  _ciudad() { const [a, b] = this.sel.fort === 'mia' ? [this.sel.team, this.sel.rival] : [this.sel.rival, this.sel.team]; return CAPITAL[a] ? a : CAPITAL[b] ? b : null; },
  /** El bando elegido en el menú, según el modo. */
  _miBando() { const t = this.sel.team; return this.modo === 'mundo' && this.G ? this.G.yo : this.modo !== 'camp' ? t : this.C ? this.C.team : DE_CAMPANA.includes(t) ? t : 'EFE'; },

  _quality(q) {
    const cfg = this.ctx.config;
    cfg.setQuality(q);
    this.scale = 1; this._tope = 1; this._base = cfg.q.renderScale; this._lento = this._cpuT = this._cpuN = 0; this._prueba = null; this._dijo = false;
    this.ctx.engine.resize();
    this.$('notaQ').hidden = false;
  },

  _menuSync() {
    if (this.modo !== 'suelta' && FACCIONES[this.sel.team].libre) { this.sel.team = 'EFE'; if (this.sel.rival === 'EFE') this.sel.rival = 'ASC'; }   // los pueblos libres sólo se juegan en la batalla suelta
    const S = this.sel, $ = this.$, mio = this._miBando(), suelta = this.modo === 'suelta', viva = this.modo === 'mundo' ? !!this.G : this.modo === 'camp' && !!this.C;
    const E = $('menu').querySelector('.esc'); E.dataset.modo = this.modo; E.classList.toggle('viva', viva);
    document.querySelectorAll('.side').forEach((b) => { const c = this.modo === 'camp'; b.hidden = c && !DE_CAMPANA.includes(b.dataset.t); b.setAttribute('aria-pressed', b.dataset.t === mio); });
    document.querySelectorAll('.riv').forEach((b) => { b.disabled = b.dataset.t === mio; b.setAttribute('aria-pressed', b.dataset.t === S.rival); });
    $('bBando').hidden = viva; $('contra').hidden = !suelta; $('bOpts').hidden = viva; $('lE').hidden = !suelta || S.map === 'fortaleza'; $('lC').hidden = !suelta || S.map === 'fortaleza'; $('lF').hidden = !suelta || (S.map !== 'fortaleza' && !this._esCap());
    if (!$('lF').hidden && this._esCap()) { const [a, b] = [S.team, S.rival].map((t) => CAPITAL[t]?.n); $('oF').innerHTML = `${b ? '<option value="suya">Atacar</option>' : ''}${a ? '<option value="mia">Defender</option>' : ''}`; $('oF').value = this._ciudad() === S.team ? 'mia' : 'suya'; $('oF').ve(); }
    else if (!$('lF').hidden) { const [a, b] = [S.team, S.rival].map((t) => FORTALEZAS[t]?.n); $('oF').innerHTML = `${b ? `<option value="suya">Volar la ${b}</option>` : ''}${a ? `<option value="mia">Defender la ${a}</option>` : ''}`; $('oF').value = this._fuerte() === S.team ? 'mia' : 'suya'; $('oF').ve(); }
    const ficha = (t) => `<b style="color:${FACCIONES[t].claro}">${FACCIONES[t].name}</b><p>${FACCIONES[t].lema}</p>`; $('lema').innerHTML = ficha(mio); $('lemaB').innerHTML = ficha(S.rival); this._viste(mio);
    this._retrato($('rA'), mio); this._retrato($('rB'), suelta ? S.rival : this.modo === 'camp' ? (mio === 'EFE' ? 'ASC' : 'EFE') : null);
    document.querySelectorAll('.map').forEach((b) => { const cap = b.dataset.m === 'capital'; b.disabled = cap ? !this._ciudad() : b.dataset.m === 'fortaleza' && !this._fuerte(); b.setAttribute('aria-pressed', cap ? this._esCap() : b.dataset.m === S.map); if (cap) { const c = this._ciudad(), i = b.querySelector('img'), u = foto('cap_' + c); if (c && !i.src.endsWith(u)) { i.src = u; i.style.visibility = ''; } b.querySelector('b').textContent = c ? `Capital: ${CAPITAL[c].n}` : 'Capital'; } });
    this._menuCamp(); this._menuMundo(); this._armTarjeta(); this._ejerVe(); this._resumen();
  },
  /** La fortaleza elegida, con su maña. */
  _resumenFort() { const t = this._fuerte(), i = document.querySelector('.map[data-m=fortaleza] img'), u = foto('fort_' + t); if (i && !i.src.endsWith(u)) i.src = u; const D = MANAS[t], mia = t === this.sel.team; return `<b>${mia ? 'Defender' : 'Volar'} la ${FORTALEZAS[t].n}</b>${D.n}: ${D.d[0].toLowerCase() + D.d.slice(1)}`; },
  /** La capital elegida: qué se pelea al final y con qué se defiende la ciudad. */
  _resumenCap() { const t = this.sel.map.slice(4), C = CAPITAL[t], mia = t === this.sel.team, d = C.defensa; return `<b>${mia ? 'Defender' : 'Tomar'} ${C.n}</b>Tres etapas: ${C.etapas.map((e) => e.replace(/^(El|La|Los|Las) /, (x) => x.toLowerCase())).join('; ')}. ${mia ? C.final.cuida : C.final.pide}. ${d.n}: ${d.d[0].toLowerCase() + d.d.slice(1)}`; },
  _retrato(i, t) {
    if (i._t === t) return; i._t = t; i.style.visibility = ''; i.hidden = !t; if (!t) return; i.src = retrato(t); i.classList.remove('entra'); void i.offsetWidth; i.classList.add('entra');
  },
  /** Una línea al pie: qué va a pasar si apretás el botón. */
  _resumen() {
    const S = this.sel, J = this.ej, M = MAPS.find((m) => m.id === S.map), post = this._post(), ej = J.on && S.map !== 'fortaleza', d = post === 'defender' ? 'A' : post === 'atacar' ? 'B' : null;
    if (ej) { const [a, b] = this._ejerRef(d), n = [cuantas(J.A), cuantas(J.B)]; this.$('bArmar').innerHTML = `<span><b>${{ atacar: 'Atacás', defender: 'Defendés', encuentro: 'Encuentro' }[post]}, ${n[0]} contra ${n[1]}</b><small>${a} y ${b} refuerzos, ${pronostico(chance(J.A, J.B, S.map, d))}</small></span>`; }
    else this.$('bArmar').innerHTML = `<span><b>Sin límite</b><small>${J.bes !== false ? 'Con bestias' : 'Sin bestias'}</small></span>`;
    this.$('resumen').innerHTML = this.modo === 'suelta' ? S.map === 'fortaleza' ? this._resumenFort() : this._esCap() ? this._resumenCap() : `<b>${M.name}</b>${M.blurb}` : this.modo === 'mundo' ? '<b>Guerra mundial</b>Sesenta y cuatro territorios y diez facciones, por turnos. Cada ataque lo peleás vos o lo delegás. Se guarda sola.' : '<b>La guerra por Magallanes</b>Tres frentes y un ejército contado. Lo que perdés no vuelve. Se guarda sola.';
  },

  /* ------------------------------------------------- carga */

  _cargaDom() { return '<section id="load"><div class="fondo"></div><div class="in"><div class="vs"></div><h2></h2><div class="b"><i></i></div><p></p></div></section>'; },
  /** Muestra la carga. `D`: { map, dos } para la pantalla entera; sin eso, un aviso chico sobre lo que ya se ve. */
  _carga(texto, k, D) {
    const L = this.$('load'), I = L.querySelector('.in');
    if (!D?.dos) D = null; L.classList.toggle('chica', !D);
    if (D && !L.classList.contains('on')) { L.querySelector('.fondo').style.backgroundImage = `url(${foto(D.map)})`; I.querySelector('.vs').innerHTML = D.dos.map((t) => `<span style="color:${FACCIONES[t].claro}">${FACCIONES[t].icono}<b>${corto(t)}</b></span>`).join('<em>contra</em>'); const A = Math.random() < 0.72 ? [...avisos(D.dos), ...avisosArmas(D.dos), ...avisosCampo(D.dos)] : CONSEJOS; I.querySelector('p').textContent = A[(Math.random() * A.length) | 0]; }
    I.querySelector('h2').textContent = texto; I.querySelector('.b').hidden = k == null; I.querySelector('i').style.width = (k ?? 0) * 100 + '%'; L.classList.add('on');
  },
  _loading(text, fn, D) {
    const L = this.$('load'); this._carga(text, D ? 1 : null, D);
    setTimeout(async () => { try { fn(); if (D?.dos) await this._calienta(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => L.classList.remove('on'))); } }, 40);
  },
  /** Con la batalla armada y todavía tapada por la carga, deja compilado y subido a la placa todo lo que se va a ver. */
  async _calienta() {
    if (new URLSearchParams(location.search).get('prewarm') === '0') return;
    const W = this.war; this._carga('Preparando los gráficos', 1, { dos: 1 }); W.paused = true;
    let g = null; try { g = W._espMuestra(); g.position.copy(this.ctx.camera.position); g.position.y -= 40; this.ctx.scene.add(g); } catch (e) { console.warn('[carga] muestra', e); }
    try { this._calor = await this.ctx.get('render').calienta(); } finally { if (g) { for (const c of g.children) sueltaTela(c); g.removeFromParent(); } W.paused = false; }
  },
  /** Espera a tener los modelos de esas facciones y recién ahí sigue. Si ya están, sigue en el acto. */
  _conModelos(ts, texto, fn, D) {
    const M = this.war.modelos, falta = ts.filter((t) => !M.tiene(t)), ciudad = modelosCapital(D?.map), gen = D?.mas ?? [], mas = [...(M.tieneLos(ciudad) ? [] : ciudad), ...(M.tieneLos(gen) ? [] : gen)]; if (!falta.length && !mas.length) return this._loading(texto, fn, D);
    const di = (p) => this._carga(`Bajando a ${[...falta.map((t) => FACCIONES[t].name), ...(!M.tieneLos(ciudad) ? [CAPITAL[D.map.slice(4)].n] : []), ...(!M.tieneLos(gen) ? [gen.length > 1 ? 'los generales' : 'el general'] : [])].join(', ').replace(/, ([^,]*)$/, ' y $1')}`, p, D ?? null); di(0);
    M.traer(falta, di, mas).then(() => this._loading(texto, fn, D), (e) => { console.error(e); this._carga('No se pudieron bajar los modelos. Revisá la conexión y probá de nuevo.', null, D); setTimeout(() => this.$('load').classList.remove('on'), 3500); });
  },

  _pickMap(id) {
    if (id === 'capital') { const c = this._ciudad(); if (!c) return this._menuSync(); id = 'cap_' + c; }
    if (id === this.world.map.id) { this.sel.map = id; return this._menuSync(); }
    this.sel.map = id; this._menuSync();
    if (this._esCap()) return this._conModelos([this.sel.team, this.sel.rival], 'Viajando a ' + CAPITAL[id.slice(4)].n, () => { if (this.sel.map !== id) return; this._attract(); this._menuSync(); }, { map: id });
    const ir = () => { if (this.sel.map !== id) return; this._attract(); this._menuSync(); }, va = 'Viajando a ' + MAPS.find((m) => m.id === id).name;
    if (id === 'fortaleza') this._conModelos([this.sel.team, this.sel.rival], va, ir); else this._loading(va, ir);      // la fortaleza que se ve es la elegida: hacen falta sus modelos
  },
  _attract() {
    this.attract = true; const M = this.war.modelos, S = this.sel, dos = [S.team, S.rival].every((t) => M.tiene(t)) ? [S.team, S.rival] : [...bandos()]; this._viste(this._miBando());
    this.war.start({ map: S.map, team: dos[0], rival: dos[1], skill: 'recluta', size: this.ctx.config.floja ? 6 : 10, spectate: true, cond: S.map === 'fortaleza' ? { fort: this._fuerte(dos) } : S.cielo && S.cielo !== 'azar' && this.modo === 'suelta' ? { cielo: cieloPara(S.cielo, S.map) } : null });
    this.war._foy = null;
  },
  _opcVelo() { return el('<div id="opc" class="velo scr"><div class="panel"><h2>Opciones</h2><div class="hueco"></div><div class="row pie"><button class="btn" id="opcX">Listo</button></div></div></div>'); },
};
