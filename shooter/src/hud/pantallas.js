import { CLASSES } from '../battle/war.js';
import { EQUIPO, nombreArma } from '../battle/arsenal.js';
import { El, FACCIONES, other, plural } from '../facciones/index.js';
import { silueta } from './ejercito.js';
import { icono } from './iconos.js';
import { el, esc, mmss, plu, store } from './util.js';

/** Despliegue, marcador, pausa y final de la batalla. Se mezcla con HudSystem. */
const VEH = { tanque: ['tan', 'Tanque'], explorador: ['mot', 'Explorador'], nave: ['avi', 'Nave'], avion: ['avi', 'Avión'], bestia: ['uni', 'Unidad única'] };

export const HUDPANT = {
  _despDom() {
    return `<section id="deploy" class="scr"><header class="barra"><div id="why"></div></header>
      <div class="esc"><div class="cls"><h2>Clase</h2><div id="lleva" hidden></div>${Object.entries(CLASSES).map(([k, c], i) => `<button class="cl" data-c="${k}">${icono(k)}<b>${c.name}</b><kbd>${i + 1}</kbd><span></span></button>`).join('')}</div>
        <div class="mp"><canvas id="dmap" width="1000" height="1000"></canvas></div>
        <div class="sal"><h2>Dónde salís</h2><div id="spw"></div></div></div>
      <footer class="acc"><button class="btn alt" id="dPausa">Pausa</button><button class="btn alt" id="equipo">Armería</button><button class="btn alt" id="dMando">Mapa de mando</button><button class="btn" id="go"></button></footer></section>`;
  },
  _marcDom() { return '<section id="score" class="scr"><div class="panel"><header></header><div class="tabs" id="tabs"></div></div></section>'; },
  _pausaDom() {
    return `<section id="pause" class="scr"><div class="panel"><div class="iz"><h2>Pausa</h2><button class="btn" id="resume">Seguir</button><button class="btn alt" id="suic">Volver a desplegar</button><button class="btn alt" id="quit">Salir al menú</button></div><div class="hueco"></div></div></section>`;
  },
  _finDom() {
    return `<section id="end" class="scr"><div class="panel"><div class="iz"><h2></h2><p></p><div class="nums"></div><div id="carr"></div><ul class="po" id="parte"></ul><div class="row pie"><button class="btn" id="again">Otra batalla</button><button class="btn alt" id="eArm">Armería</button><button class="btn alt" id="toMenu">Menú</button></div></div><div class="tabs" id="etabs"></div></div></section>`;
  },
  _pantEventos() {
    const $ = this.$, S = this.sel;
    document.querySelectorAll('.cl').forEach((b) => (b.onclick = () => { S.cls = b.dataset.c; store.set('cls', S.cls); this._deploySync(); }));
    $('go').onclick = () => this._go(); $('dMando').onclick = () => this.mando(true); $('dPausa').onclick = () => this.pause(true);
    $('spw').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; S.spawn = b.dataset.o; this._deploySync(); };
    $('dmap').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(), H = this.world.map.half, k = (2 * H) / r.width / (this.world.map.interior ? 1.12 : 1), x = (e.clientX - r.left - r.width / 2) * k, z = (e.clientY - r.top - r.height / 2) * k; let b = null, bd = 46; for (const o of this.war.spawnOptions()) { const d = Math.hypot(o.x - x, o.z - z); if (o.ok && d < bd) { bd = d; b = o; } } if (b) { S.spawn = b.id; this._deploySync(); } };
    $('resume').onclick = () => this.pause(false);
    $('suic').onclick = () => { this.pause(false); if (this.war.me.caido) this.war._rendirse(); else if (this.war.me.alive) this.war.kill(this.war.me, null, 'Repliegue'); };
    $('quit').onclick = $('toMenu').onclick = () => { const c = this.enCarrera || this._parte?.carrera ? 'camp' : this.enMundo || this._parte?.mundo ? 'mun' : 'menu'; this.enCarrera = this.enMundo = false; this.war.paused = false; this.ctx.time.scale = 1; this._attract(); this.show(c); };
    $('again').onclick = () => { if (this._parte) { this._attract(); this.show(this._parte.mundo ? 'mun' : 'camp'); } else this._begin(); };
  },

  /** ¿Le toca ver la batalla o la pantalla de despliegue? Herido se sigue en la batalla. */
  _vuelve() { const m = this.war.me; return m.alive || m.caido ? 'play' : 'deploy'; },
  pause(on) {
    if (on) { if (!['play', 'deploy'].includes(this.screen) || this.war.over) return; this.war.paused = true; this.ctx.time.scale = 0; this.show('pause'); }
    else { this.war.paused = false; this.ctx.time.scale = 1; this.show(this._vuelve()); if (this.screen === 'play' && !this.touch && !this.ctx.input.dragLook) this.ctx.input.requestPointerLock(); }
  },

  _deploySync() {
    const S = this.sel, W = this.war, opts = W.spawnOptions(), t0 = W.me.team, $ = this.$;
    document.querySelectorAll('.cl').forEach((b) => { const c = CLASSES[b.dataset.c], q = this.K.kit[b.dataset.c]; b.setAttribute('aria-pressed', b.dataset.c === S.cls); const h = `${esc(nombreArma(t0, q.p))} y ${esc(nombreArma(t0, q.s))}<small>${c.ability}: ${c.abilityText[0].toLowerCase() + c.abilityText.slice(1)}</small>`; if (b._h !== h) { b._h = h; b.lastElementChild.innerHTML = h; } });
    const E = W.cond?.equipo, lv = $('lleva'); lv.hidden = !E; $('equipo').hidden = !!E; document.querySelectorAll('.cl').forEach((b) => { b.hidden = !!E; }); this._set(lv.previousElementSibling, E ? 'Lo que llevás' : 'Clase');
    if (E) { const h = `${E.slots.map((b) => `<div><b>${esc(E.defs[b].label)}</b><em>${E.balas[b] ?? 0} ${b === 'launcher' ? 'cohetes' : 'balas'}</em></div>`).join('')}<div><b>${esc(EQUIPO[E.eq].corto)}</b><em>${E.nades ?? 0}</em></div><div><b>Humo</b><em>${E.humos ?? 0}</em></div><p>Salís como ${CLASSES[E.cls].name.toLowerCase()}. Las balas son contadas: revisá a los que caen, que algo traen.</p>`; if (lv._h !== h) { lv._h = h; lv.innerHTML = h; } }
    if (!opts.find((o) => o.id === S.spawn && o.ok)) S.spawn = 'base';
    const h = opts.map((o) => {
      const v = o.vehicle, k = v && VEH[v.kind], f = !v && !o.m && o.id !== 'base' ? W.flagById[o.id] : null, est = o.ok ? '' : o.m ? 'en combate' : 'en disputa';
      return `<button class="sp" data-o="${o.id}" aria-pressed="${o.id === S.spawn}" ${o.ok ? '' : 'disabled'}>${f ? `<i class="hx" style="--c:${FACCIONES[t0].color}">${f.id}</i>` : v ? silueta(k?.[0] ?? 'mot') : icono(o.id === 'base' ? 'base' : 'grupo')}<b>${esc(o.name)}</b>${est ? `<small>${est}</small>` : k && k[1] !== o.name ? `<small>${k[1]}</small>` : ''}</button>`;
    }).join('');
    if (h !== this._spk) { this._spk = h; $('spw').innerHTML = h; }
    const me = W.me, r = this._reservas(), O = this.enCarrera && this._enc?.filter((o) => !o.hecho || o.max);
    const why = `<b>${me.killer ? `Te abatió ${esc(me.killer.name)}` : this._firstSpawn ? FACCIONES[t0].name : 'Volvé a la pelea'}</b><span>${[me.killer && `Con ${esc(me.killedHow ?? 'Fusil')}.`, this._firstSpawn && (E ? 'Elegí por dónde salís.' : 'Elegí clase y lugar.'), r && `Te quedan ${r}.`, O?.length && `Encargos: ${O.map((o) => esc(o.texto[0].toLowerCase() + o.texto.slice(1)) + (o.n > 1 && !o.max ? ` (${Math.min(o.v, o.n)} de ${o.n})` : '')).join('; ')}.`].filter(Boolean).join(' ')}</span>`;
    if (why !== this._why) { this._why = why; $('why').innerHTML = why; }
    $('dMando').hidden = !!W.sab || !W.permite('mando');
    const t = this._firstSpawn ? 0 : Math.ceil(me.respawnT ?? 0), go = $('go'), sin = W.sab && W.tickets[me.team] <= 0; go.disabled = t > 0 || sin; this._set(go, sin ? 'Sin refuerzos: queda la última tanda' : t > 0 ? `Refuerzos en ${t}` : 'Desplegar');
    this._map($('dmap'), true);
  },

  /* ------------------------------------------------------- marcador y final */

  _table(t) {
    const W = this.war, L = W.soldiers.filter((s) => s.team === t).sort((a, b) => b.score - a.score);
    return el(`<table style="--c:${FACCIONES[t].hud}"><caption>${FACCIONES[t].icono}<b>${FACCIONES[t].name}</b><span>${W.sab && t !== W.sab.ataca ? '' : W.tickets[t]}</span></caption><thead><tr><th>Soldado</th><th>Bajas</th><th>Muertes</th><th>Puntos</th></tr></thead><tbody>${L.map((s) => `<tr class="${s.isPlayer ? 'me' : s.squad?.mia ? 'mia' : ''}${s.alive ? '' : ' dead'}"><td>${icono(s.cls)}${esc(s.name)}</td><td>${s.kills}</td><td>${s.deaths}</td><td>${s.score}</td></tr>`).join('')}</tbody></table>`);
  },
  _score(on) {
    const s = this.$('score'), W = this.war;
    if (on && !s.classList.contains('on')) { const m = W.me.team, mias = W.flags.filter((f) => f.owner === m).length; s.querySelector('header').innerHTML = `<h2>${esc(this._lugar ?? this.world.map.name)}</h2><span>${mmss(W.time)}</span><span>${W.cap ? (W.cap.fase === 'final' ? 'Final' : `Etapa ${W.cap.etapa + 1} de 3`) : W.sab ? `${mias} de ${W.flags.length} salas` : `${mias} de ${W.flags.length} puntos`}</span>`; this.$('tabs').replaceChildren(this._table(m), this._table(other(m))); }
    s.classList.toggle('on', on);
  },
  _end(o) {
    const W = this.war, me = W.me, win = o.winner === me.team, p = this.$('end'), F = W.caza ? this._cazaCierre(o) : W.sab ? this._sabFinal(o) : W.cap ? this._tomaFinal(o) : W.mis ? this._misFinal(o) : null, u = o.winner;
    p.classList.toggle('gana', win); p.querySelector('h2').textContent = win ? 'Victoria' : 'Derrota';
    p.querySelector('p').textContent = F ? `${F.titulo}. ${F.texto}` : `${El(u)} ${plural(u) ? 'ganaron' : 'ganó'} en ${mmss(o.time)}, con ${plu(W.tickets[u], 'refuerzo', 'refuerzos')} de sobra.`;
    const Z = (this.enCarrera && this._cazaR) || { bajas: 0, muertes: 0 }, nb = me.kills + Z.bajas, nm = me.deaths + Z.muertes; this.$('eArm').hidden = this.enCarrera;
    p.querySelector('.nums').innerHTML = [[nb, nb === 1 ? 'baja' : 'bajas'], [nm, nm === 1 ? 'muerte' : 'muertes'], [me.caps ?? 0, me.caps === 1 ? 'captura' : 'capturas'], [me.levanto ?? 0, me.levanto === 1 ? 'levantado' : 'levantados'], [me.score, 'puntos']].map(([n, x]) => `<div><b>${n}</b>${x}</div>`).join('');
    const obj = this.enCarrera && !!this._obH?.size, R = (this._parte = this.enCarrera ? this._carFin(o) : this.enMundo ? { ...this._muCierra(o), mundo: true } : null), U = this.$('parte'), Q = R ?? this._ejerParte(); U.hidden = !Q; U.innerHTML = Q ? Q.L.map((x) => `<li class="${x.b ? 'si' : 'no'}">${esc(x.t)}</li>`).join('') : '';
    this.$('carr').innerHTML = this._armFin(win, obj);
    this.$('again').textContent = !R ? 'Otra batalla' : R.mundo ? (this.G.fin ? 'Ver cómo terminó' : 'Seguir la guerra') : this.C.fin ? 'Ver cómo terminó' : 'Seguir la carrera';
    this.$('etabs').replaceChildren(this._table(me.team), this._table(other(me.team)));
    W.setPlayerActive(false);
    me.vehicle?.saca(me);
    W._espCae(me); me.alive = false; me.deadT = 99; me.killer = null;
    this.show('end');
  },

  /* ------------------------------------------------------- mochila, abajo a la derecha */

  /** Fichas del equipo: [ícono, tecla, cantidad o nombre, apagada, avance]. */
  _fichas(L) { return L.map(([i, k, n, off, tx]) => `<div class="kt${off ? ' off' : ''}" title="${esc(tx)}">${icono(i)}<kbd>${k}</kbd>${n === '' ? '' : `<b>${n}</b>`}<i></i><span>${esc(tx)}</span></div>`).join(''); },
  _mochila(me, lleva, mu) {
    const C = CLASSES[me.cls]; return this._fichas([...(me.esp ? [['especial', this.war.weapons.state?.def.especial ? '1' : '3', '', 0, this.war.weapons.state?.def.especial ? 'Volver al arma' : me.esp.A.n]] : []), ...(lleva ? [['adhesiva', 'B', '', 0, 'Soltar la carga']] : []), [me.eq, 'G', me.nades, !me.nades, EQUIPO[me.eq].corto], ['humo', 'H', me.humos, !me.humos, 'Humo'], ...(mu ? [['municion', 'T', '', 0, mu.n]] : []), ['h_' + me.cls, 'Q', '', me.abilityCd > 0, C.ability]]);
  },
};
