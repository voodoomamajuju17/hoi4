import { SKILL } from '../battle/bots.js';
import { FRENTES, COMPRAS, OPS, PAIS, PRECIO, nueva, migrar, operaciones, objetivo, mercado, comprar, comprado, condiciones, resultado, delegar, apuntar, mover, puede, reclutar, puedeReclutar, obra, puedeObra, pronostica, propio, enfrente, grado, nombreEsc } from '../battle/campana.js';
import { UNIDADES, OBRAS, COSTA, PLAZAS, cuantas } from '../battle/ejercito.js';
import { nombreU, silueta, pasos, pronostico } from './ejercito.js';
import { corto } from './menu.js';
import { esc, masGente, may, plu } from './util.js';
import { FACCIONES, other } from '../facciones/index.js';

/** Pantallas de la campaña: menú, mapa de la guerra, parte de cada batalla y final. Se mezcla con HudSystem. */
const COL = { EFE: '#8fd05c', ASC: '#ff6a5f', null: '#c9cec6' };
export const guarda = { lee(k) { try { return JSON.parse(localStorage.getItem('mag2100.' + k)); } catch { return null; } }, pone(k, v) { try { v == null ? localStorage.removeItem('mag2100.' + k) : localStorage.setItem('mag2100.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };

/* Costas de Magallanes en [longitud, latitud], a mano y simplificadas. */
const TIERRA = [
  [[-76, -49.9], [-68.2, -49.9], [-68.6, -50.2], [-69.1, -50.6], [-69.1, -51.1], [-69.2, -51.6], [-68.9, -51.75], [-68.5, -52.2], [-68.4, -52.4], [-69.1, -52.25], [-69.5, -52.45], [-70.0, -52.5], [-70.3, -52.65], [-70.75, -52.75], [-70.85, -53.1], [-70.95, -53.4], [-70.93, -53.75], [-71.3, -53.9], [-71.8, -53.75], [-72.2, -53.5], [-71.9, -53.35], [-71.3, -53.2], [-71.1, -52.95], [-71.5, -52.8], [-72.0, -53.0], [-72.5, -53.3], [-73.0, -53.25], [-73.3, -52.95], [-72.8, -52.75], [-72.2, -52.65], [-72.6, -52.5], [-73.2, -52.6], [-73.7, -52.5], [-73.5, -52.15], [-72.9, -52.05], [-72.6, -51.75], [-73.0, -51.8], [-73.6, -51.75], [-74.0, -51.4], [-73.9, -51.0], [-74.5, -50.8], [-74.5, -50.3], [-75.2, -50.2], [-76, -50.4]],
  [[-68.6, -52.65], [-69.2, -52.6], [-69.6, -52.55], [-69.95, -52.75], [-70.4, -52.75], [-70.3, -53.0], [-70.45, -53.3], [-70.1, -53.4], [-69.4, -53.35], [-69.5, -53.55], [-70.1, -53.55], [-70.1, -53.8], [-69.8, -54.1], [-69.2, -54.45], [-69.9, -54.4], [-70.7, -54.25], [-71.4, -54.35], [-71.9, -54.55], [-71.1, -54.75], [-70.1, -54.85], [-69.0, -54.88], [-68.0, -54.85], [-66.8, -54.95], [-65.3, -54.7], [-65.3, -54.6], [-66.4, -54.45], [-67.2, -54.1], [-67.75, -53.75], [-68.1, -53.3], [-68.3, -52.95]],
  [[-70.5, -53.55], [-70.35, -53.8], [-70.3, -54.1], [-70.6, -54.1], [-70.85, -53.85]],
  [[-74.7, -52.75], [-74.0, -52.95], [-73.3, -53.2], [-72.8, -53.45], [-73.2, -53.45], [-74.1, -53.15]],
  [[-73.8, -53.5], [-73.0, -53.6], [-72.4, -53.75], [-72.4, -54.05], [-73.1, -54.05], [-73.6, -53.85]],
  [[-72.1, -53.95], [-71.5, -54.05], [-71.4, -54.2], [-72.0, -54.35], [-72.3, -54.2]],
  [[-69.6, -54.98], [-68.4, -54.97], [-67.4, -55.05], [-67.9, -55.3], [-68.8, -55.35], [-69.5, -55.2]],
  [[-75.4, -50.7], [-74.8, -51.0], [-74.6, -51.5], [-74.9, -51.7], [-75.3, -51.2]],
  [[-75.0, -51.95], [-74.4, -52.0], [-74.2, -52.4], [-74.8, -52.5]],
];
const HIELO = [[-73.5, -49.9], [-73.1, -50.3], [-73.3, -50.8], [-73.5, -51.2], [-73.8, -51.0], [-73.9, -50.5], [-74.1, -49.9]];
const LON0 = -76, LAT0 = -49.9, PX = 100, PY = 164, px = (lon) => (lon - LON0) * PX, py = (lat) => (LAT0 - lat) * PY, WM = 1000, HM = py(-55.3);
const LUGAR = { paso: [-72.95, -51.05], punta: [-70.95, -53.05], estrecho: [-70.98, -53.72], fortaleza: [-70.2, -51.55] };
const ETI = { paso: ['start', 34, 6], punta: ['start', 34, -8], estrecho: ['end', -34, 26], fortaleza: ['start', 40, 6] };
const RUTAS = [['paso', 'punta', [-72.0, -52.2]], ['punta', 'estrecho', [-70.75, -53.4]], ['punta', 'fortaleza', [-70.4, -52.3]]];

/** Suaviza la costa: curvas por los puntos medios. */
const curva = (L) => { const P = L.map(([a, b]) => [px(a), py(b)]), m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; let d = `M${m(P[P.length - 1], P[0])}`; P.forEach((p, i) => { d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m(p, P[(i + 1) % P.length])}`; }); return d + 'Z'; };

const CAJA = '<svg class="rc r0" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4zM12 9.200l5.400-2.400L12 4.500 6.600 6.800zM5 8.800v7l6 2.700v-7zM19 8.800l-6 2.700v7l6-2.700z" fill-rule="evenodd"/></svg>';

export const HUDCAMP = {
  _campInicio() { const V = guarda.lee('camp'); let M = null; try { M = V && migrar(V); } catch { /* guardado roto: se empieza de nuevo */ } this.C = M ? masGente(M) : null; if (V && V !== this.C) { guarda.pone('camp', this.C); guarda.pone('camp0', null); } this.modo = guarda.lee('modo') ?? (V ? 'camp' : 'mundo'); this.enCamp = false; },
  _campGuarda() { guarda.pone('camp', this.C); },

  _campDom() {
    return `<section id="camp" class="scr"><header class="barra gu"><div class="yo"></div><div class="mt"></div><div class="rec"></div><button class="ib" id="cMenu">Menú</button></header>
      <div class="esc"><div class="mapa"><svg viewBox="0 -95 ${WM} ${Math.round(HM) + 95}" preserveAspectRatio="xMidYMid slice" aria-label="Mapa de Magallanes"></svg></div>
      <aside class="hoja"><div class="cu"></div><div class="row pie"><button class="btn alt" id="cDel" title="La resuelven los oficiales y ves el parte">Delegar</button><button class="btn" id="cGo"></button></div></aside></div></section>`;
  },
  _campEventos() {
    this.$('cMenu').onclick = () => this.show('menu'); this.$('cGo').onclick = () => this._campSale(); this.$('cDel').onclick = () => { guarda.pone('camp0', this.C); this._res = delegar(this.C, this.sitio); this._campGuarda(); this._campVe(); };
  },

  /* ------------------------------------------------------------- menú */

  _menuCamp() {
    const c = this.modo === 'camp', C = this.C, viva = c && C; this.$('mCamp').setAttribute('aria-pressed', c); this.$('mSuelta').setAttribute('aria-pressed', this.modo === 'suelta');
    this.$('bFrente').hidden = this.modo !== 'suelta'; this.$('bCamp').hidden = !c; this.$('nueva').hidden = !viva; this.$('play').textContent = !c ? 'Ir al frente' : !C ? 'Empezar la campaña' : C.fin ? 'Ver cómo terminó' : 'Seguir la campaña';
    if (!c) return;
    this.$('bCamp').innerHTML = !C ? '<h2>Cómo se juega</h2><ol class="pasos"><li><b>Reclutás.</b> Los suministros alcanzan para poco: hay que elegir.</li><li><b>Repartís.</b> La tropa va a uno de los tres frentes o queda en reserva.</li><li><b>Peleás.</b> Entrás a la batalla con lo que llevaste. Lo que perdés no vuelve.</li><li><b>Cerrás.</b> Con los tres frentes tuyos se juega el final, en la fortaleza Dialéctica.</li></ol>'
      : `<div class="res"><div class="qn">${FACCIONES[C.team].icono}<b>${esc(FACCIONES[C.team].name)}</b></div><div class="nums"><div><b>${C.turno}</b>turno</div><div><b>${C.tot.batallas}</b>${C.tot.batallas === 1 ? 'batalla' : 'batallas'}</div><div><b>${C.tot.ganadas}</b>${C.tot.ganadas === 1 ? 'ganada' : 'ganadas'}</div></div>${C.fin ? `<p><b>${C.fin.gana ? 'Guerra ganada.' : 'Guerra perdida.'}</b></p>` : ''}<ul class="fre">${Object.keys(FRENTES).map((k) => `<li><i style="background:${COL[C.frentes[k].d]}"></i><b>${FRENTES[k].nombre}</b><span>${C.frentes[k].d ? corto(C.frentes[k].d) : 'en disputa'}</span></li>`).join('')}</ul><p class="nota">Rivales: ${SKILL[C.skill].name}. Batallas de ${C.size} contra ${C.size}.</p></div>`;
  },
  _modo(m) {
    this.modo = m;
    guarda.pone('modo', m); this._seguro = false; this.$('nueva').textContent = m === 'mundo' ? 'Guerra nueva' : 'Campaña nueva'; this._menuSync(); },
  _campNueva() {
    if (this.C && !this.C.fin && !this._seguro) { this._seguro = true; this.$('nueva').textContent = 'Se borra la actual. ¿Seguro?'; return; }
    this._seguro = false; this.C = this._res = this.sitio = null; guarda.pone('camp', null); guarda.pone('camp0', null); this.$('nueva').textContent = 'Campaña nueva'; this._menuSync();
  },
  _campEntra() { const S = this.sel; if (!this.C) { this.C = nueva(this._miBando(), S.skill, S.size); this._campGuarda(); } this.show('camp'); },

  /* ------------------------------------------------------------- mapa */

  _campVe() {
    const C = this.C, O = operaciones(C), yo = C.team, el = yo === 'EFE' ? 'ASC' : 'EFE'; this._viste(yo); this.war.paused = true;
    const L = Object.keys(O); if (!C.fin && !(this.sitio in O) && !(C.frentes[this.sitio]?.d === yo)) this.sitio = L.find((k) => O[k] === 'disputar') ?? L.find((k) => O[k] === 'defender') ?? L[0];
    if (!this._res) apuntar(C, this.sitio);
    const bar = this.$('camp').querySelector('.barra'), tit = C.fin ? (C.fin.gana ? 'Ganaste la guerra' : 'Perdiste la guerra') : { final: 'La batalla final', ultima: 'Contra las cuerdas', guerra: `Turno ${C.turno}` }[C.etapa];
    const txt = C.fin ? '' : { final: yo === 'EFE' ? 'Los tres frentes son tuyos. Queda la Dialéctica: hay que volarla desde adentro.' : 'Los tres frentes son tuyos. El Imperio va a tratar de volar la Dialéctica.', ultima: yo === 'EFE' ? 'La Comuna tiene los tres frentes. Si este desembarco falla, se terminó.' : 'El Imperio tiene los tres frentes y va por la Dialéctica. Si cae, se terminó.', guerra: C.amenaza ? `${may(PAIS[el])} viene por ${FRENTES[C.amenaza].corto} con ${plu(cuantas(C.ataque.E), 'unidad', 'unidades')}` : `${may(PAIS[el])} no se mueve este turno` }[C.etapa];
    bar.children[0].innerHTML = `${FACCIONES[yo].icono}<div><b>${corto(yo)}</b><span>${tit}</span></div>`; bar.children[1].innerHTML = txt ? `<p class="${C.etapa !== 'guerra' || C.amenaza ? 'av' : ''}">${txt}</p>` : ''; bar.children[2].innerHTML = `<div title="Suministros para reclutar, construir y comprar">${CAJA}<b>${C.sum[yo]}</b><small>suministros</small></div>`;
    this._campMapa(C, O); this._campHoja(C, O);
  },

  _campMapa(C, O) {
    const svg = this.$('camp').querySelector('.mapa>svg'), yo = C.team, el = yo === 'EFE' ? 'ASC' : 'EFE', T = TIERRA.map(curva);
    let h = `<defs><pattern id="ray" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#e4ebee" stroke-width="2" opacity=".5"/></pattern></defs><rect x="-400" y="-400" width="1800" height="1800" fill="#12222a"/>`;
    for (const [w, o] of [[30, 0.16], [16, 0.2], [6, 0.3]]) h += `<g fill="none" stroke="#5f8790" stroke-width="${w}" opacity="${o}">${T.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    h += `<g fill="#3c4433" stroke="#8b947e" stroke-width="1.6">${T.map((d) => `<path d="${d}"/>`).join('')}</g><path d="${curva(HIELO)}" fill="url(#ray)" stroke="#dfe7ea" stroke-width="1" opacity=".75"/>`;
    // hasta dónde llega cada uno: el terreno alrededor del frente se tiñe del color del dueño
    h += `<clipPath id="ct">${T.map((d) => `<path d="${d}"/>`).join('')}</clipPath><g clip-path="url(#ct)">${Object.keys(FRENTES).map((k) => { const [x, y] = LUGAR[k], d = C.frentes[k].d; return d ? `<circle cx="${px(x)}" cy="${py(y)}" r="${k === 'paso' ? 150 : 92}" fill="${COL[d]}" opacity=".2"/>` : ''; }).join('')}</g>`;
    h += `<g fill="none" stroke="#d9d3bd" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".55">${RUTAS.map(([a, b, m]) => `<path d="M${px(LUGAR[a][0])} ${py(LUGAR[a][1])}Q${px(m[0])} ${py(m[1])} ${px(LUGAR[b][0])} ${py(LUGAR[b][1])}"/>`).join('')}</g>`;
    h += `<g class="mar"><text x="${px(-74.9)}" y="${py(-54.6)}">Océano Pacífico</text><text x="${px(-67.3)}" y="${py(-52.3)}">Mar Argentino</text></g><g class="tie"><text x="${px(-68.5)}" y="${py(-54.0)}">Tierra del Fuego</text></g>`;
    for (const k of [...Object.keys(FRENTES), 'fortaleza']) {
      const [lx, ly] = LUGAR[k], x = px(lx), y = py(ly), f = k === 'fortaleza', d = f ? 'ASC' : C.frentes[k].d, [an, dx, dy] = ETI[k], op = O[k], on = this.sitio === k && !C.fin, act = !this._res && (op || (!f && d === yo && !C.fin)), n = f || !d ? 0 : cuantas(C.frentes[k].E), roto = f && C.fin && (C.fin.gana === (yo === 'EFE'));
      h += `<g class="fr${act ? ' act' : ''}${on ? ' on' : ''}" data-k="${k}" ${act ? 'tabindex="0" role="button"' : ''} aria-label="${f ? 'La Dialéctica' : FRENTES[k].nombre}"><rect x="${an === 'end' ? x - 300 : x - 40}" y="${y - 40}" width="340" height="86" fill="transparent"/>`;
      if (C.amenaza === k && !C.fin) h += `<circle class="am" cx="${x}" cy="${y}" r="26" fill="none" stroke="${COL[el]}" stroke-width="3"/>`;
      if (on) h += `<circle cx="${x}" cy="${y}" r="31" fill="none" stroke="#fff" stroke-width="2.5"/>`;
      h += f ? `<path d="M${x - 25} ${y + 9}L${x - 19} ${y - 8}H${x - 6}V${y - 16}H${x + 8}V${y - 8}H${x + 20}L${x + 26} ${y + 9}Z" fill="${roto ? '#4a4f4c' : COL.ASC}" stroke="#141a1a" stroke-width="2.5"/>${roto ? `<path d="M${x - 14} ${y - 22}L${x + 14} ${y + 14}M${x + 14} ${y - 22}L${x - 14} ${y + 14}" stroke="#fff" stroke-width="4"/>` : ''}` : `<circle cx="${x}" cy="${y}" r="18" fill="${COL[d]}" stroke="#141a1a" stroke-width="3"/>${n ? `<text class="un" x="${x}" y="${y + 7}" text-anchor="middle">${n}</text>` : ''}`;
      const sub = f ? (roto ? 'destruida' : op ? OPS[op] : 'Comuna') : `${d ? (d === 'EFE' ? 'Imperio' : 'Comuna') + (C.frentes[k].E.bun ? `, ${C.frentes[k].E.bun} ${C.frentes[k].E.bun > 1 ? 'búnkeres' : 'búnker'}` : '') : 'en disputa'}${C.amenaza === k && !C.fin ? `, atacan con ${cuantas(C.ataque.E)}` : ''}`;
      h += `<text class="n" x="${x + dx}" y="${y + dy}" text-anchor="${an}">${f ? 'La Dialéctica' : FRENTES[k].nombre}</text><text class="s" x="${x + dx}" y="${y + dy + 21}" text-anchor="${an}">${sub}</text></g>`;
    }
    svg.innerHTML = h;
    svg.querySelectorAll('.act').forEach((g) => { const e = () => { this.sitio = g.dataset.k; this._campVe(); this._campGuarda(); }; g.onclick = e; g.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); e(); } }; });
  },

  _campHoja(C, O) {
    const yo = C.team, k = this.sitio, op = O[k], cu = this.$('camp').querySelector('.cu'), go = this.$('cGo'), del = this.$('cDel'); let h = ''; del.hidden = true;
    if (this._res) {
      const r = this._res; h = `<h2 class="gr">${!r.frente ? 'Pasó el turno' : `${r.gana ? 'Victoria' : 'Derrota'} en ${r.frente === 'fortaleza' ? 'la Dialéctica' : FRENTES[r.frente].corto}`}</h2>${r.frente ? '<p>La pelearon los oficiales.</p>' : ''}<ul class="po">${r.L.map((x) => `<li class="${x.b ? 'si' : 'no'}">${esc(x.t)}</li>`).join('')}</ul>`;
      go.textContent = 'Seguir'; go.disabled = go.hidden = false; cu.innerHTML = h; cu.scrollTop = 0; return;
    }
    if (C.fin) {
      const T = C.tot, w = C.fin.gana, m = Math.round(T.tiempo / 60);
      h = `<h2 class="gr">${w ? 'Se terminó' : 'Hasta acá llegaste'}</h2><p>${esc(w ? (yo === 'EFE' ? 'La Dialéctica se partió al medio en la estepa y las lengas ya le crecen entre las orugas. Magallanes es del Imperio.' : 'El último asalto se deshizo en los pasillos. La Dialéctica sigue andando y los turnos vuelven a empezar a las seis.') : yo === 'EFE' ? 'Los barcos dieron la vuelta. Desde la cubierta se ven las luces de los datacenters, prendidas otra vez en toda la costa.' : 'Se apagó la Dialéctica y con ella las cámaras, los turnos y las fábricas. El bosque avanza sobre los galpones vacíos.')}</p>
        <dl><dt>Batallas</dt><dd>${T.batallas}</dd><dt>Ganadas</dt><dd>${T.ganadas}</dd><dt>Unidades que perdiste</dt><dd>${T.perdidas}</dd><dt>Unidades que les rompiste</dt><dd>${T.rotas}</dd><dt>Bajas tuyas</dt><dd>${T.bajas}</dd><dt>Compañeros levantados</dt><dd>${T.levantados}</dd><dt>Tiempo de combate</dt><dd>${m} min</dd></dl>${this._campEsc(C)}`;
      go.textContent = w ? 'Campaña nueva' : 'Repetir la última batalla'; go.disabled = !w && !guarda.lee('camp0'); go.hidden = go.disabled; cu.innerHTML = h; return;
    }
    const compra = (c) => { const x = COMPRAS[c], on = comprado(C, c); return `<button class="co" data-c="${c}" aria-pressed="${on}" ${!on && C.sum[yo] < x.costo ? 'disabled' : ''}><b>${x.n}</b><i>${x.costo}</i><span>${x.d}</span></button>`; };
    const tienda = `<div class="cos">${mercado(C, k).map(compra).join('')}</div>`, fort = k === 'fortaleza', mia = !fort && C.frentes[k].d === yo;
    if (!op) {
      h = `<h2 class="gr">${FRENTES[k].nombre}</h2><p>Es tuyo y nadie lo amenaza este turno.${FRENTES[k].vivero ? ' Tiene vivero y datacenter.' : ' Tiene datacenter.'} Podés reforzarlo, llevarte tropa o levantar obras.</p>${this._campTropa(C, k, false)}${tienda}${this._campEsc(C)}`;
      go.textContent = 'Pasar el turno'; go.disabled = false; go.hidden = false;
    } else {
      const { P } = condiciones(C, k), o = objetivo(C, k), otroF = C.amenaza && C.amenaza !== k ? C.amenaza : null, a = otroF && C.frentes[otroF].d === yo && pronostica(C, otroF), p = pronostica(C, k), n = cuantas(propio(C, k));
      h = `<h2 class="gr">${fort ? OPS[op] : `${OPS[op]} ${FRENTES[k].corto}`}</h2>
        ${otroF ? `<p class="av">Si peleás acá, ${FRENTES[otroF].corto} queda ${a !== false ? `con su guarnición: viene ${pronostico(a)}, ${Math.round(a * 100)} % de aguantar` : 'servido para el rival'}.</p>` : ''}
        ${this._campTropa(C, k, true)}
        <p>${n ? `Si peleás como uno más, viene ${pronostico(p)}: ${Math.round(p * 100)} % de ganar.` : fort ? 'No mandás a nadie: entrás con lo mínimo.' : 'No tenés a nadie acá.'} ${mia ? 'Si perdés, lo que quede se repliega a la reserva.' : fort ? 'Adentro pesa sobre todo la infantería.' : 'Si ganás, lo que quede se instala ahí.'}</p>
        <ul class="po">${P.map((x) => `<li class="${x.b == null ? "" : x.b ? "si" : "no"}">${esc(x.t)}</li>`).join('')}</ul>
        <p class="ob"><b>Objetivo extra</b> ${esc(o.texto)}. Da 2 de suministros.</p>${tienda}${this._campEsc(C)}`;
      go.textContent = 'Al combate'; go.disabled = !n && !fort && !mia; go.hidden = false; del.hidden = false; del.disabled = go.disabled;
    }
    const y = cu.scrollTop; cu.innerHTML = h; cu.scrollTop = y;
    cu.querySelectorAll('.pa').forEach((p) => (p.onclick = (e) => { const n = +e.target.dataset?.s, D = p.dataset; if (!n) return; if (D.r ? reclutar(C, D.r, n) : D.o ? obra(C, k, D.o, n) : mover(C, k, D.m, n)) { this._campGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._campVe(); } }));
    cu.querySelectorAll('.co').forEach((b) => (b.onclick = () => { if (comprar(C, b.dataset.c)) { this._campGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.6); this._campVe(); } }));
  },
  /** Planilla de tropa: lo que hay en la reserva (y se puede reclutar), lo que va a este frente y lo que hay enfrente. */
  _campTropa(C, k, pelea) {
    const yo = C.team, fort = k === 'fortaleza', mia = !fort && C.frentes[k].d === yo, E = propio(C, k), R = C.res[yo], B = pelea ? enfrente(C, k) : null, su = pelea && !fort && C.frentes[k].d && !mia;
    const fila = (u) => { const ob = !!OBRAS[u], mar = u === 'flo' && !fort && !COSTA.has(k); return `<div class="fu"><span class="q">${silueta(u)}<b>${nombreU(u, yo)}</b><small>cuesta ${PRECIO[u]}</small></span>${ob ? '<span></span>' : pasos({ r: u }, R[u], puedeReclutar(C, u, -1), puedeReclutar(C, u, 1))}${ob ? (mia ? pasos({ o: u }, E[u], puedeObra(C, k, u, -1), puedeObra(C, k, u, 1)) : '<span></span>') : mar ? '<span class="nm">sin mar</span>' : u === 'uni' && fort ? '<span class="nm">no entra</span>' : pasos({ m: u }, E[u], puede(C, k, u, -1), puede(C, k, u, 1))}${B ? `<b class="el">${B[u] || (ob && !su ? '' : '0')}</b>` : ''}</div>`; };
    return `<div class="pla tr${B ? '' : ' dos'}"><div class="ca"><span>Con + en la reserva reclutás</span><b>Reserva<small>${cuantas(R)}</small></b><b>${mia ? 'Acá' : 'Van'}<small>${cuantas(E)} de ${PLAZAS}</small></b>${B ? `<b class="el">Ellos<small>${cuantas(B)}</small></b>` : ''}</div>${Object.keys(UNIDADES).map(fila).join('')}${mia || su ? Object.keys(OBRAS).map(fila).join('') : ''}</div>`;
  },
  _campEsc(C) {
    return `<h3>Tu escuadrón</h3><div class="ros">${C.esc.map((s, i) => { const q = s.baja ? C.supl[i] : s, cl = { asalto: 'Asalto', apoyo: 'Apoyo', antitanque: 'Antitanque' }[s.cls]; return `<div><b>${esc(nombreEsc(C.team, q.n))}</b><span>${grado(C.team, q.vet)}, ${cl.toLowerCase()}</span><em>${q.bajas} bajas${q.lev ? `, ${q.lev} ${C.team === 'EFE' ? 'levantados' : 'reparados'}` : ''}</em>${s.baja ? `<small>${esc(nombreEsc(C.team, s.n))} se recupera</small>` : ''}</div>`; }).join('')}</div>`;
  },

  /* --------------------------------------------------- salir y volver */

  _campSale() {
    const C = this.C;
    if (this._res) { this._res = null; this.sitio = null; this._campVe(); return; }
    if (C.fin) { if (C.fin.gana) { this.C = null; guarda.pone('camp', null); guarda.pone('camp0', null); this.war.paused = false; this.show('menu'); } else { this.C = migrar(guarda.lee('camp0')); this._campGuarda(); this._campVe(); } return; }
    if (!operaciones(C)[this.sitio]) { this._res = resultado(C, null, null); this._campGuarda(); this._campVe(); return; }
    const k = this.sitio, { K } = condiciones(C, k); guarda.pone('camp0', C); this.enCamp = k;
    this._arranca({ map: k, team: C.team, skill: C.skill, size: C.size, cond: K }, `${OPS[K.op]}${k === 'fortaleza' ? '' : ' ' + FRENTES[k].corto}`);
  },
  /** Lo que pasó en la batalla, en el formato que entiende la campaña. */
  _campR(o) {
    const W = this.war, me = W.me, cl = {}; for (const f of W.flags) if (f.kind) cl[f.kind] = f.owner;
    return { gana: o?.winner, flags: W.flags.map((f) => f.owner), ej: W.ejer ? { [me.team]: W.parteDe(me.team), [other(me.team)]: W.parteDe(other(me.team)) } : null, quedan0: W.ejer?.[me.team].tickets0 ?? 150, bio: W.bio.value, mios: W.cuenta.mios, caps: me.caps ?? 0, bajas: me.kills, lev: me.levanto ?? 0, tiempo: W.time, clave: cl, esc: W.esc.members.map((m) => ({ bajas: m.kills, lev: m.levanto ?? 0, muertes: m.deaths })) };
  },
  /** Avisa cuando se cumple el objetivo, y arma el texto para el despliegue. */
  _campPaso(raw) {
    if (!this.enCamp || this.attract || !this.war.cond || (this._obT = (this._obT ?? 0) - raw) > 0) return; this._obT = 0.5;
    const o = objetivo(this.C, this.enCamp, this._campR()); if (!o) return; this._obj = o;
    if (o.hecho && !this._obH && this.C.obj[this.enCamp] !== 'clave') { this._obH = true; this.note({ text: 'Objetivo cumplido', pts: '+2 suministros' }); }
  },
  _campFin(o) {
    const r = resultado(this.C, this.enCamp, this._campR(o)); this._campGuarda(); this.enCamp = false; this.sitio = null; return r;
  },
};
