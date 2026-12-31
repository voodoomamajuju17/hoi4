import { SKILL } from '../battle/bots.js';
import { MANAS } from '../battle/manas.js';
import { UNIDADES, OBRAS, TODO, PLAZAS, MIN_PLAZAS, ponPlazas, tropa, cuantas } from '../battle/ejercito.js';
import { FACCIONES, LIBRES, El, de, plural } from '../facciones/index.js';
import { ANA, ATACA, BASES, BOTIN, CAPITALES, ENCLAVES, FORMA, REGALO, REGION, REGIONES, alcance, amenaza, atacar, baseDe, caudillo, cieloDe, coalicion, condiciones, costo, costoBase, cruza, cupo, DATO, defiende, delegar, devolver, disolver, DOMINIO, edificados, ejEn, ejercitos, enGuar, F, formar, fortaleza, gente, GOLPE, golpear, golpeChance, golpeDe, golpeTraba, guardia, hayEn, IDS, integrar, integrarCuesta, interes, lugares, marchar, meta, nafta, nivelBase, nombreEj, nueva, pacto, PACTO, pasar, peleada, pronostico as suerte, proponer, puedeDevolver, puedeDisolver, puedeIntegrar, puedePasar, puedeReclutar, puntos, reclutar, RECURSO, renta, repara, rinde, romper, sigue, subirBase, tabla, tantea, terminar, todo, topeEj, traba, trabaAtaque, trabaBase, trabaFormar, trabaMarcha, trabaSalir, tropas, TURNOS, vecinos } from '../mundo/reglas.js';
import { DONES, TIERRAS } from '../facciones/caudillos.js';
import { CAPITAL, deCap } from '../facciones/capitales.js';
import { MAPA } from '../mundo/mapa.js';
import { sale } from '../mundo/generales.js';
import { GOBIERNO, cuesta, ico } from './gobierno.js';
import { cara } from './caudillos.js';
import { ESTADOMAYOR, marcaGen } from './estadomayor.js';
import { guarda } from './campana.js';
import { limiteDe, nombreU, oyeLimite, pasos, pronostico, silueta } from './ejercito.js';
import { corto } from './menu.js';
import { esc, masGente, may, pc, plu } from './util.js';

/** Guerra mundial en pantalla: menú, mapa con zoom, hoja del territorio, ataques y partes. Se mezcla con HudSystem. */
const TERRENO = { costa: 'Costa', nieve: 'Montaña y nieve', ciudad: 'Ciudad en ruinas', desierto: 'Desierto', selva: 'Selva', estepa: 'Estepa', puerto: 'Puerto' };
const color = (t, k) => FACCIONES[t === ANA ? TIERRAS[k].p : t].color;
/** Las tierras libres van rayadas con el color de su pueblo: se ve de una que no son de ninguna facción. */
const rayas = (id) => LIBRES.map((t) => `<pattern id="${id}${t}" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.4" height="3.4" fill="${FACCIONES[t].color}" fill-opacity=".3"/><rect width="1.5" height="3.4" fill="${FACCIONES[t].color}" fill-opacity=".72"/></pattern>`).join('');
const relleno = (t, k, id) => (t === ANA ? `url(#${id}${TIERRAS[k].p})` : FACCIONES[t].color);
const X0 = -268, Y0 = -142, W0 = 536, H0 = 250;
/** Meridianos y paralelos cada 40 unidades. */
const GRATI = Array.from({ length: 22 }, (_, i) => `M${-440 + i * 40} -400V400M-600 ${-400 + i * 40}H600`).join('');
const ESTRELLA = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 13 : 22; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');

/** Ancho real de un cartel del mapa, con la letra que usa. */
let regla; const ancho = (t) => { regla ??= document.createElement('canvas').getContext('2d'); regla.font = '600 13.5px Saira,sans-serif'; return regla.measureText(t).width; };

/** Las tres caras del mapa. */
const CAPAS = { pol: 'Dueños', reg: 'Regiones', rec: 'Recursos' };

export const HUDMUNDO = {
  ...GOBIERNO, ...ESTADOMAYOR,
  _muInicio() { const G = guarda.lee('mundo'); this.G = null; try { if (G?.v === 1 && G.yo in F && MAPA.every((m) => G.T?.[m.id]?.E) && Object.keys(F).every((t) => G.F?.[t]?.r)) this.G = masGente(repara(G)); } catch (e) { console.warn('[mundo] guerra guardada rota', e); } this.enMundo = false; this.mu = { sel: null, desde: null, E: null, res: null }; this.largo = guarda.lee('largo') ?? 'corta'; },
  _muGuarda() { guarda.pone('mundo', this.G); },
  _muDom() {
    return `<section id="mun" class="scr"><header class="barra gu"><div class="yo"></div><div class="mt"></div><div class="rec"></div><button class="ib" id="uMenu">Menú</button></header>
      <div class="esc"><div class="mapa"><svg aria-label="Mapa del mundo"></svg><div class="capas seg" role="group" aria-label="Qué muestra el mapa"></div><div class="zo"><button data-z="1" aria-label="Acercar" title="Acercar">+</button><button data-z="-1" aria-label="Alejar" title="Alejar">−</button><button data-z="0" aria-label="Ver todo el mundo" title="Ver todo el mundo"><svg viewBox="0 0 24 24"><path d="M3 9V3h6v2.400H5.400V9zM15 3h6v6h-2.400V5.400H15zM3 15h2.400v3.600H9V21H3zM18.600 15H21v6h-6v-2.400h3.600z"/></svg></button></div></div>
      <aside class="hoja"><button class="ib atras" id="uAtras">Volver</button><div class="cu"></div><div class="row pie"><button class="btn alt" id="uDel" title="La resuelven los oficiales y ves el parte">Delegar</button><button class="btn" id="uGo"></button></div></aside></div></section>`;
  },
  _muEventos() {
    this.$('uGo').onclick = () => this._muSigue(); this.$('uDel').onclick = () => this._muDelega(); this.$('uMenu').onclick = () => this.show('menu'); this.$('uAtras').onclick = () => this._muAtras();
    const box = this.$('mun').querySelector('.mapa'), svg = box.querySelector('svg'), P = new Map(); let mov = 0, d0 = 0, w0 = 0;
    box.querySelector('.zo').onclick = (e) => { const z = e.target.closest('[data-z]')?.dataset.z; if (z == null) return; if (z === '0') this._muVista({ x: X0, y: Y0, w: 1e4 }); else this._muZoom(z === '1' ? 0.66 : 1.5); };
    svg.addEventListener('wheel', (e) => { e.preventDefault(); this._muZoom(e.deltaY > 0 ? 1.18 : 0.85, e.clientX, e.clientY); }, { passive: false });
    svg.onpointerdown = (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) mov = 0; else { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); w0 = this.vis.w; } };
    svg.onpointermove = (e) => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (P.size === 1) { mov += Math.abs(dx) + Math.abs(dy); if (mov > 7) { try { svg.setPointerCapture(e.pointerId); } catch { /* ya se soltó */ } this._muVista({ x: this.vis.x - dx * this.vis.k, y: this.vis.y - dy * this.vis.k, w: this.vis.w }); } }
      else { mov = 99; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 10 && d > 10) this._muZoom((w0 * d0) / d / this.vis.w, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    };
    const fin = (e) => { P.delete(e.pointerId); }; svg.onpointerup = fin; svg.onpointercancel = fin;
    svg.onclick = (e) => { if (mov > 7) return; const k = e.target.closest?.('[data-k]')?.dataset.k; this._muToca(k ?? null, e.target.closest?.('[data-e]')?.dataset.e); };
    svg.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._muToca(e.target.dataset?.k ?? null); } };
    new ResizeObserver(() => { if (this.screen === 'mun' && this.vis) this._muVista(this.vis); }).observe(box);
    this.$('mun').querySelector('.cu').onclick = (e) => this._muClic(e); box.querySelector('.capas').onclick = (e) => this._muClic(e);
  },

  /* ------------------------------------------------------------- menú */

  _menuMundo() {
    const on = this.modo === 'mundo', G = this.G, B = this.$('bMundo'); this.$('mMundo').setAttribute('aria-pressed', on); B.hidden = !on; if (!on) return;
    this.$('nueva').hidden = !G; this.$('play').textContent = !G ? 'Empezar la guerra' : G.fin ? 'Ver cómo terminó' : 'Seguir la guerra';
    if (G) {
      const n = tabla(G), Q = meta(G); B.innerHTML = `<div class="res"><div class="qn">${FACCIONES[G.yo].icono}<b>${esc(FACCIONES[G.yo].name)}</b></div><div class="nums"><div><b>${G.turno}</b>${G.max ? `turno de ${G.max}` : 'turno'}</div><div><b>${Q.n}</b>${Q.n === 1 ? 'territorio' : 'territorios'}</div><div><b>${n.findIndex((x) => x[0] === G.yo) + 1}.º</b>de diez</div></div>
        ${G.fin ? `<p><b>${G.fin.gana ? 'Guerra ganada.' : 'Guerra perdida.'}</b></p>` : `<p><b>${esc(Q.nombre)}.</b> ${Q.pide ? `${Q.van} de ${Q.pide} objetivos y ` : ''}${Q.n} de ${Q.total} territorios${G.max ? '' : `, o ${Q.caps} de ${CAPITALES} capitales`}.</p>`}<p class="nota">Rivales: ${SKILL[G.skill].name}. Batallas de ${G.size} contra ${G.size}.</p>${G.fin ? '' : limiteDe(G.plazas ?? MIN_PLAZAS, 'Vale para las diez. Si lo bajás, los ejércitos que ya pasaron siguen como están.')}</div>
        <svg class="planis" viewBox="${X0} ${Y0} ${W0} ${H0}" aria-hidden="true"><defs>${rayas('p')}</defs>${MAPA.map((m) => `<path d="${m.d}" fill="${relleno(G.T[m.id].d, m.id, 'p')}" class="${G.T[m.id].d === ANA ? 'an' : G.T[m.id].d === G.yo ? 'mio' : ''}"/>`).join('')}</svg>`; oyeLimite(B, (n) => { G.plazas = ponPlazas(n); this._muGuarda(); this._menuMundo(); }); return;
    }
    const t = this._miBando(), O = F[t].obj, n = O[3] ?? 3; B.innerHTML = `<h2>Su ventaja</h2><p><b>${esc(F[t].don[0])}.</b> ${esc(F[t].don[1])}</p><h2>Cómo se gana</h2><div class="dur"><button data-l="corta" aria-pressed="${this.largo === 'corta'}"><b>Guerra corta</b><em>${TURNOS} turnos</em><span>${esc(O[0])}: tomá ${n < 4 ? `${n} de estos` : 'estos'} cuatro (${O[1].map((k) => DATO[k].n).join(', ')}) y terminá con ${O[2] ?? 3} territorios más que al empezar.</span></button><button data-l="larga" aria-pressed="${this.largo === 'larga'}"><b>Guerra larga</b><em>Sin límite</em><span>Gana el primero que tenga ${DOMINIO} territorios o ${CAPITALES} capitales.</span></button></div><h2>Los ejércitos</h2>${limiteDe(this.plazas ??= ponPlazas(guarda.lee('plazas')), 'De 8 a 20, para las diez facciones. Con más lugar hay menos frentes y batallas más largas.')}`; oyeLimite(B, (n) => { this.plazas = ponPlazas(n); guarda.pone('plazas', n); });
    B.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { this.largo = b.dataset.l; guarda.pone('largo', this.largo); this._menuMundo(); }));
  },
  _muNueva() {
    if (this.G && !this.G.fin && !this._seguro) { this._seguro = true; this.$('nueva').textContent = 'Se borra la actual. ¿Seguro?'; return; }
    this._seguro = false; this.G = null; guarda.pone('mundo', null); this.vis = null; this._menuSync();
  },
  _muEntra() { const S = this.sel; if (!this.G) { this.G = nueva(this._miBando(), { skill: S.skill, size: S.size, larga: this.largo === 'larga', plazas: ponPlazas(this.plazas ?? guarda.lee('plazas')) }); this.vis = null; this.mu = { sel: null }; this._muGuarda(); } this.show('mun'); },

  /* ------------------------------------------------------------- mapa */

  _muVista({ x, y, w }) {
    const svg = this.$('mun').querySelector('.mapa>svg'), r = svg.getBoundingClientRect(); if (!r.width) return; const a = r.width / r.height, W = Math.max(W0, H0 * a); w = Math.min(W, Math.max(70, w)); const h = w / a;
    const lim = (v, lo, tam, tot) => (tam >= tot ? lo + (tot - tam) / 2 : Math.max(lo - 20, Math.min(lo + tot - tam + 20, v))); x = lim(x, X0, w, W0); y = lim(y, Y0, h, H0);
    this.vis = { x, y, w, h, k: w / r.width }; svg.setAttribute('viewBox', `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    const px = 1 / this.vis.k, e = Math.min(1, 0.42 + px * 0.165) * this.vis.k; for (const g of svg.querySelectorAll('.mk,.rgn g')) g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${e.toFixed(4)})`);
    this._muRotulos(px, e / this.vis.k);
    // los carteles de región que se pisarían de lejos se guardan: primero los que más te importan
    const A = []; for (const g of [...svg.querySelectorAll('.rgn g')].sort((a, b) => (b.dataset.v ?? 0) - (a.dataset.v ?? 0))) { const x = +g.dataset.x * px, y = +g.dataset.y * px, h = 24 * e * px, w = g.firstChild.textContent.length * 5.3 * e * px, q = [x - w, y - h, x + w, y + h * 0.8], no = A.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]); g.classList.toggle('no', no); if (!no) A.push(q); }
  },
  /** Qué nombres se ven y dónde: primero lo elegido, después vecinos, lo tuyo, capitales y el resto. Abajo del círculo, arriba o al costado: donde no pise nada. */
  _muRotulos(px, e) {
    const L = this._muMk; if (!L) return; const V = this.vis, A = [], cho = (q) => A.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);
    // un cartel más cerca del círculo de al lado que del suyo se lee como nombre del otro
    const ajeno = (q, m) => { const x = (q[0] + q[2]) / 2, y = (q[1] + q[3]) / 2, d = Math.hypot(x - m.q[0], y - m.q[1]); return L.some((o) => o !== m && Math.hypot(x - o.q[0], y - o.q[1]) < d * 1.05); };
    for (const m of L) { const x = (m.q[0] = (m.x - V.x) * px), y = (m.q[1] = (m.y - V.y) * px), k = 11 * e; A.push([x - k, y - k, x + k, y + k]); if (m.obj) A.push([x - 19 * e, y - 27 * e, x - 5 * e, y - 12 * e]); if (m.ej) A.push([x - 2 * e, y - 34 * e, x + 31 * e, y - 12 * e]); }
    for (const m of [...L].sort((a, b) => a.o - b.o)) {
      const [x, y] = m.q, ab = m.b ? 21 : 15, ar = m.ej ? 34 : m.cap ? 24 : 15, co = m.cap ? 24 : 16, n = m.w, P = px > 1.7 || m.o < 2 ? [[-n, ab, 0, ab + 11.5, 'middle'], ...(m.obj ? [] : [[-n, -ar - 14, 0, -ar - 3, 'middle']]), [co, -7, co, 5, 'start'], [-co - 2 * n, -7, -co, 5, 'end'], [8 - 2 * n, ab, 8, ab + 11.5, 'end'], [-8, ab, -8, ab + 11.5, 'start']] : [];
      const r = (p) => [x + p[0] * e, y + p[1] * e, x + (p[0] + 2 * n) * e, y + (p[1] + 14) * e], p = P.find((q) => !cho(r(q)) && !ajeno(r(q), m)) ?? (m.o > 2 ? null : P.find((q) => !cho(r(q))) ?? (m.o ? null : P[0])); if (p) A.push(r(p));
      const k = p ? p[4] + p[3] : ''; if (m.k !== k) { m.k = k; m.g.classList.toggle('mudo', !p); if (p) { const t = m.g.lastElementChild; t.setAttribute('x', p[2]); t.setAttribute('y', p[3]); t.style.textAnchor = p[4]; } }
    }
  },
  _muZoom(f, cx, cy) { const V = this.vis, r = this.$('mun').querySelector('.mapa>svg').getBoundingClientRect(), u = cx == null ? 0.5 : (cx - r.left) / r.width, v = cy == null ? 0.5 : (cy - r.top) / r.height, w = Math.max(70, Math.min(V.w * f, Math.max(W0, (H0 * V.w) / V.h))); this._muVista({ x: V.x + (V.w - w) * u, y: V.y + (V.h - (w * V.h) / V.w) * v, w }); },
  _muCentra(k, w = 190) { const D = DATO[k], svg = this.$('mun').querySelector('.mapa>svg').getBoundingClientRect(), a = (svg.width || 1) / (svg.height || 1); if (a < 1) w *= 0.8; this._muVista({ x: D.x - w / 2, y: D.y - w / a / 2, w }); },
  _muMapa() {
    const G = this.G, svg = this.$('mun').querySelector('.mapa>svg'), yo = G.yo, s = this.mu.sel, cambio = new Set(G.parte.filter((x) => x.k).map((x) => x.k)), O = new Set(meta(G).L.map((x) => x[0])), ir = this._muIr(G), AS = s && !this.mu.desde && !this.mu.gen && this.mu.cara === 'ej' && G.T[s].d === yo && !(G.asalto ?? G.mia) && !G.fin ? ejEn(G, s) : null, RA = AS && G.ordenes && !trabaSalir(G, G.T[s].a) ? alcance(G, G.T[s].a) : {}, listoA = AS && G.ordenes && !trabaAtaque(G, G.T[s].a);
    if (!svg.firstChild) svg.innerHTML = `<defs>${rayas('r')}<radialGradient id="mar" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#1d333b"/><stop offset="1" stop-color="#0e191d"/></radialGradient></defs><rect x="-900" y="-700" width="1800" height="1400" fill="#0e191d"/><rect x="${X0 - 40}" y="${Y0 - 40}" width="${W0 + 80}" height="${H0 + 80}" fill="url(#mar)"/><path class="grati" d="${GRATI}"/><g class="cs">${MAPA.map((m) => `<path d="${m.d}"/>`).join('')}</g><g class="tr">${MAPA.map((m) => `<path data-k="${m.id}" d="${m.d}"/>`).join('')}</g><g class="ru"></g><g class="rgn">${Object.entries(REGIONES).map(([r, R]) => { const L = R.L.map((k) => DATO[k]); return `<g data-r="${r}" data-x="${(R.p?.[0] ?? L.reduce((s, d) => s + d.x, 0) / L.length).toFixed(1)}" data-y="${(R.p?.[1] ?? L.reduce((s, d) => s + d.y, 0) / L.length).toFixed(1)}"><text y="-4">${R.n}</text><text class="s" y="13"></text></g>`; }).join('')}</g><g class="ms">${MAPA.map((m) => `<g class="mk" data-k="${m.id}" data-x="${m.x}" data-y="${m.y}" tabindex="0" role="button"></g>`).join('')}</g>`;
    const capa = (this.capa ??= 'pol'), rg = this.mu.rg ?? (s ? REGION[s] : null); svg.setAttribute('class', 'c-' + capa); this.$('mun').querySelector('.capas').innerHTML = Object.entries(CAPAS).map(([k, n]) => `<button data-capa="${k}" aria-pressed="${capa === k}">${n}</button>`).join('');
    svg.querySelectorAll('.rgn g').forEach((g) => { const L = REGIONES[g.dataset.r].L, v = L.filter((k) => G.T[k].d === yo).length; g.dataset.v = (rg === g.dataset.r ? 9 : 0) + v; g.lastElementChild.textContent = v ? `${v} de ${L.length}` : ''; });
    svg.querySelectorAll('.tr path').forEach((p) => { const k = p.dataset.k, d = G.T[k].d; p.setAttribute('fill', capa === 'reg' ? REGIONES[REGION[k]].c : relleno(d, k, 'r')); p.setAttribute('class', `${rg === REGION[k] ? 'rg ' : ''}${G.T[k].ais ? 'ais ' : ''}${G.T[k].oc > 0 ? 'oc ' : ''}${d === yo ? 'mio' : d === ANA ? 'an' : ''}${s === k || this.mu.desde === k ? ' on' : ''}${cambio.has(k) && G.fase === 'ordenes' ? ' nu' : ''}`); });
    const base = this.mu.desde ?? s, V = base ? vecinos(base) : []; svg.querySelector('.ru').innerHTML = V.filter((x) => x[1]).map(([x]) => { const a = DATO[base], b = DATO[x], lejos = Math.abs(a.x - b.x) > 270; return lejos ? [[a, b], [b, a]].map(([p, q]) => `<path d="M${p.x} ${p.y}L${q.x + (q.x < p.x ? 1 : -1) * 520} ${q.y}"/>`).join('') : `<path d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`; }).join('');
    const LM = (this._muMk = []);
    svg.querySelectorAll('.mk').forEach((g) => {
      const k = g.dataset.k, T = G.T[k], n = enGuar(G, k), c = T.d === ANA ? '#c3cabb' : FACCIONES[T.d].claro, A = ejEn(G, k); g.setAttribute('aria-label', `${DATO[k].n}, ${FACCIONES[gente(G, k)].name}, guarnición de ${n}${A ? `, y un ejército de ${cuantas(A.E)}` : ''}`);
      const ve = base && V.some((x) => x[0] === k), mia = T.d === yo; g.setAttribute('class', `mk${ve ? ' ve' : ''}${s === k ? ' on' : ''}${mia ? ' mia' : ''}${ir ? (ir.has(k) ? ' ir' : ' noir') : AS ? (RA[k] != null && !trabaMarcha(G, G.T[s].a, k) ? ' ir' : listoA && !mia && ve && !pacto(G, yo, T.d) && !traba(G, G.T[s].a, k, this._muLleva(G, G.T[s].a, k)) ? ' ir at' : '') : ''}`);
      LM.push({ g, x: DATO[k].x, y: DATO[k].y, q: [0, 0], w: ancho(DATO[k].n) / 2 + 1, b: !!T.E.bun, cap: !!T.cap, ej: !!A, obj: O.has(k), o: s === k || this.mu.desde === k ? 0 : ve ? 1 : mia ? 2 : T.cap || O.has(k) ? 3 : 4 });
      g.innerHTML = `${T.cap ? `<polygon points="${ESTRELLA}" fill="#ffd66e" stroke="#141a1a" stroke-width="2"/>` : ''}${mia && G.fase === 'ordenes' && !G.fin && amenaza(G, k) ? '<circle class="pel" r="17.5"/>' : ''}<circle r="12.5" fill="${c}" stroke="${s === k ? '#fff' : T.d === yo ? '#fff' : '#141a1a'}" stroke-width="${s === k ? 3.5 : 2}"/>${capa === 'rec' ? '' : `<text y="5.3">${n}</text>`}${O.has(k) ? `<path class="obj" d="M-19 -9V-27l13 5-11 5" stroke="#141a1a"/>` : ''}${ENCLAVES[k] ? '<path class="en" d="M17 1l7 7-7 7-7-7z"/>' : ''}${capa === 'rec' ? `<rect class="pil" x="-27" y="-11" width="54" height="22" rx="3"/><text class="ri" y="5.500">${rinde(G, k).r.map((x, i) => `<tspan x="${-17 + i * 17}" class="t${i}${x ? '' : ' ce'}">${Math.floor(x)}</tspan>`).join('')}</text>` : ''}${A && capa !== 'rec' ? `<g class="ej${mia ? ' mi' : ''}${AS === A ? ' on' : ''}" data-e="${T.a}"><title>${nombreEj(A)}, ${plu(cuantas(A.E), 'unidad', 'unidades')}</title><path d="M0 -33V-12"/><rect x="-1" y="-34" width="30" height="20" rx="2" style="stroke:${c}"/><text x="14" y="-18.500">${cuantas(A.E)}</text>${mia && G.fase === 'ordenes' && !G.fin && !trabaSalir(G, T.a) ? '<circle class="li" cx="29" cy="-14" r="4"/>' : ''}</g>` : ''}${T.g ? marcaGen(mia, !!A && capa !== 'rec') : ''}${nivelBase(G, k) > 1 && capa !== 'rec' ? `<path class="bs" d="${nivelBase(G, k) > 2 ? 'M-9 -14l4.500-4 4.500 4M-9 -19l4.500-4 4.500 4' : 'M-9 -14l4.500-4 4.500 4'}"/>` : ''}${T.E.bun ? `<path class="bu" d="M-9 13h18v5H-9z"/>` : ''}<text class="no" y="${T.E.bun ? 32 : 28}">${DATO[k].n}</text>`;
    });
    if (!this.vis) this._muCentra(IDS.find((k) => G.T[k].cap === yo) ?? IDS.find((k) => G.T[k].d === yo) ?? 'rom'); else this._muVista(this.vis);
  },

  /* ------------------------------------------------------------- hoja */

  _muVe() {
    const G = this.G, M = this.mu; if (!G) return this.show('menu'); this._viste(G.yo); this.war.paused = true;
    if (G.fase === 'rivales' && !G.asalto && !M.res && !G.fin) { sigue(G); M.sel = M.desde = null; this._muGuarda(); }
    if (M.desde && (G.T[M.desde].d !== G.yo || !M.sel)) M.desde = null; if (M.gen && ((G.asalto ?? G.mia) || M.res || G.fin)) M.gen = null;
    const Q = meta(G), B = G.asalto ?? G.mia, c = G.max && Q.hecho === false ? G.max - G.turno : null, bar = this.$('mun').querySelector('.barra'), av = G.fin ? '' : B && !M.res ? (B.golpe ? `Hay gente adentro de la fortaleza, en ${DATO[B.a].n}` : `Hay una batalla en ${DATO[B.a].n}`) : c != null && c <= 5 ? (c ? `Quedan ${plu(c, 'turno', 'turnos')}` : 'Es el último turno') : '';
    bar.children[0].innerHTML = `${FACCIONES[G.yo].icono}<div><b>${corto(G.yo)}</b><span>${G.fin ? (G.fin.gana ? 'Ganaste la guerra' : 'Perdiste la guerra') : `Turno ${G.turno}${G.max ? ` de ${G.max}` : ''}`}</span></div>`;
    bar.children[1].innerHTML = G.fin ? '' : `<button data-meta="1" title="Ver el objetivo"><b>${esc(Q.nombre)}</b><span>${Q.pide ? `${Q.van} de ${Q.pide} objetivos, ` : ''}${Q.n} de ${Q.total} territorios</span><div class="b"><i style="width:${Math.min(1, Q.n / Q.total) * 100}%"></i></div></button>${av ? `<em>${av}</em>` : ''}`; const bm = bar.querySelector('[data-meta]'); if (bm) bm.onclick = () => { if (!(G.asalto ?? G.mia) && !M.res) { M.sel = M.desde = M.gen = null; this._muVe(); } };
    if (B && !M.res) M.sel = B.a; this._muMapa(); this._muRec(); this._muHoja();
  },
  _muRec() {
    const G = this.G, r = G.F[G.yo].r, d = renta(G, G.yo), q = tropas(G), of = Math.max(3, G.ordenes), el = this.$('mun').querySelector('.rec');
    el.innerHTML = `<button data-eco="1" title="Ver las cuentas">${r.map((x, i) => `<div class="${x + d[i] < 0 ? 'lleno' : ''}" title="${may(RECURSO[i])}: tenés ${x}, y te ${d[i] < 0 ? 'faltan' : 'quedan'} ${Math.abs(d[i])} por turno después de mantener la tropa">${ico(i)}<b>${x}</b><small class="${d[i] < 0 ? 'me' : ''}">${d[i] < 0 ? '−' : d[i] ? '+' : ''}${Math.abs(d[i])}</small></div>`).join('')}<div class="trp" title="Unidades que tenés: ${q.ej} en ejércitos y ${q.guar} en guarniciones. ${q.gratis} se mantienen gratis">${silueta('inf')}<b>${q.n}</b></div></button><div class="ord" title="Órdenes que te quedan: marchar, atacar o pactar gasta una"><span>${Array.from({ length: of }, (_, i) => `<i class="${i < G.ordenes ? 'si' : ''}"></i>`).join('')}</span><small>${plu(G.ordenes, 'orden', 'órdenes')}</small></div>`;
    el.querySelector('[data-eco]').onclick = () => { if ((G.asalto ?? G.mia) || this.mu.res || G.fin) return; this.mu.sel = this.mu.desde = this.mu.gen = null; this.mu.hoja = 'eco'; this._muVe(); };
  },
  _muHoja() {
    const G = this.G, M = this.mu, yo = G.yo, cu = this.$('mun').querySelector('.cu'), go = this.$('uGo'), del = this.$('uDel'), at = this.$('uAtras'), B = G.asalto ?? G.mia; go.disabled = go.hidden = false; del.hidden = at.hidden = true; let h;
    if (M.res) { const r = M.res; h = `<h2 class="gr">${esc(r.t)}</h2>${r.p ? `<p>${esc(r.p)}</p>` : ''}<ul class="po">${r.L.map((x) => `<li class="${x.b ? 'si' : 'no'}">${esc(x.t)}</li>`).join('')}</ul>`; go.textContent = 'Seguir'; }
    else if (G.fin) { h = this._muFin(G); go.textContent = 'Guerra nueva'; }
    else if (B) {
      const mio = B.por === yo, p = suerte(B), q = mio ? p : 1 - p;
      h = B.golpe ? this._muGolpe(G, B, mio, q) : `<h2 class="gr">${mio ? `Ataque a ${DATO[B.a].n}` : `${El(B.por)} ataca ${DATO[B.a].n}`}</h2><p>${mio ? 'La batalla quedó sin terminar.' : `Viene${plural(B.por) ? 'n' : ''} desde ${DATO[B.de].n}. ${G.T[B.a].cap === yo ? 'Es tu capital: si cae, se llevan la mitad de tus reservas. Se pelea en las calles, por etapas.' : ejEn(G, B.a) ? 'Si perdés, cae la guarnición, y el ejército se repliega a un territorio tuyo vecino.' : 'La defiende la guarnición sola. Si perdés, cae con el lugar.'}`}</p>${this._muDuelo(G, B, mio)}${this._muCompara(mio ? B.E : B.D, mio ? B.D : B.E, !mio)}<p>Si peleás como uno más, viene ${pronostico(q)}: ${pc(q)} de ganar. Con vos adentro, bastante mejor.</p>`;
      go.textContent = mio ? 'Pelear' : 'Defender'; del.hidden = false;
    } else if (M.gen) { h = this._muLegajo(G, M.gen); go.textContent = 'Terminar turno'; at.hidden = false; }
    else if (M.desde) { h = this._muSalida(G, M, go, del); at.hidden = false; }
    else if (M.sel) { h = G.T[M.sel].d === yo ? this._muMio(G, M.sel) : this._muAjeno(G, M.sel); go.textContent = 'Terminar turno'; at.hidden = false; }
    else { const H = M.hoja ?? 'sit'; h = this._muPestañas() + (H === 'eco' ? this._muEconomia(G) : H === 'pro' ? this._muProyectos(G) : H === 'reg' ? this._muRegiones(G) : H === 'gen' ? this._muJefes(G) : G.suceso ? this._muSuceso(G) : this._muGeneral(G)); go.textContent = 'Terminar turno'; go.disabled = !!G.suceso && H === 'sit'; }
    const clave = `${M.gen}${M.cara}${M.hoja}${M.sel}${M.desde}${!!M.res}${!!B}`, y = this._muK === clave ? cu.scrollTop : 0; this._muK = clave; cu.innerHTML = h; cu.scrollTop = y;
  },
  _muGeneral(G) {
    const Q = meta(G), yo = G.yo, N = this._muNoticias(G), T = tabla(G), co = coalicion(G);
    return `<h2 class="gr">${esc(Q.nombre)}</h2><p>${Q.pide ? `Tené ${Q.pide < 4 ? `${Q.pide} de estos 4 territorios` : 'estos 4 territorios'} y ${Q.total} en total, antes de que termine el turno ${G.max}.` : `Llegá a ${Q.total} territorios o a ${CAPITALES} capitales antes que los demás. Tenés ${plu(Q.caps, 'capital', 'capitales')}.`}</p>
      ${Q.L.length ? `<div class="chs">${Q.L.map(([k, si]) => `<button data-ve="${k}" class="${si ? 'ok' : ''}"><i style="background:${color(G.T[k].d, k)}"></i>${DATO[k].n}</button>`).join('')}</div>` : ''}
      ${N.length ? `<h3>Mientras tanto</h3><ul class="no">${N.join('')}</ul>` : G.turno === 1 ? `<p>Tocá un territorio tuyo para reclutar y construir, o uno ajeno para ver quién lo cuida y desde dónde atacarlo. Las banderas son los ejércitos: se mueven, atacan y se refuerzan donde están. El número del círculo es la guarnición, que cuida el lugar y no sale. Marchar, atacar o pactar gasta una orden. La tropa hay que mantenerla: en Economía está lo que entra y lo que sale. Cuando termines, juegan los demás.</p>` : ''}
      <h3>El mundo <small>${co ? (co === yo ? 'todos contra vos' : `todos contra ${FACCIONES[co].pais}`) : ''}</small></h3><div class="tb">${T.map(([t, n]) => `<button data-fac="${t}" class="${t === yo ? 'yo' : ''}" ${n ? '' : 'disabled'}><i style="background:${color(t)}"></i><b>${corto(t)}</b>${t !== yo && pacto(G, yo, t) ? `<em>pacto, ${plu(pacto(G, yo, t) - 1, 'turno', 'turnos')}</em>` : '<em></em>'}<span>${n || 'afuera'}</span></button>`).join('')}</div>`;
  },
  _muNoticias(G) {
    const yo = G.yo, P = G.parte.map((x) => ({ ...x, mio: x.t === yo || x.de === yo || x.por === yo })), L = [...P.filter((x) => x.mio), ...P.filter((x) => !x.mio && x.q !== 'toma' && x.q !== 'deserta' && (x.q !== 'gen' || x.e !== 'herido')), ...P.filter((x) => !x.mio && x.q === 'toma')].slice(0, 9), n = (t) => (t === yo ? 'vos' : FACCIONES[t].pais);
    const di = { toma: (x) => `${El(x.t)} ${plural(x.t) ? 'tomaron' : 'tomó'} ${DATO[x.k].n}${x.de === yo ? ', que era tuyo' : x.de === ANA ? `, tierra ${de(TIERRAS[x.k].p)}` : `, que era ${de(x.de)}`}`, cae: (x) => `${El(x.t)} ${plural(x.t) ? 'quedaron' : 'quedó'} afuera de la guerra`, traicion: (x) => `${El(x.t)} rompió su pacto con ${n(x.de)}`, pacto: (x) => `${El(x.t)} y ${n(x.de)} firmaron un pacto`, vence: (x) => `Venció tu pacto con ${n(x.t)}`, golpe: (x) => (x.si ? `${El(x.t)} ${plural(x.t) ? 'volaron' : 'voló'} la fortaleza ${de(x.de)}` : `${El(x.t)} ${plural(x.t) ? 'trataron' : 'trató'} de volar la fortaleza ${de(x.de)}`), integra: (x) => `${DATO[x.k].n} se sumó a la Federación sin pelear`, ...this._muDi(G), ...this._muDiGen(G) };
    return L.filter((x) => !(x.q === 'toma' && x.t === yo)).map((x) => `<li${x.mio ? ' class="mi"' : ''}${x.k ? ` data-ve="${x.k}"` : ''}><i style="background:${x.t ? color(x.t) : REGIONES[x.r].c}"></i>${esc(di[x.q](x))}</li>`);
  },
  _muGolpe(G, B, mio, q) {
    const Q = fortaleza(G, B.a), n = Q?.n ?? 'fortaleza'; return `<h2 class="gr">${mio ? `Golpe a la ${n}` : `${El(B.por)} ${plural(B.por) ? 'entraron' : 'entró'} a la ${n}`}</h2>
      <p>${mio ? `Tu gente ya está en el hangar de la fortaleza ${de(B.contra)}, con la carga. Hay que tomar dos salas, armarla y aguantar.` : `Se metieron en tu fortaleza desde ${DATO[B.de].n}, con una carga. Que no la armen, o que no llegue a explotar.`}</p>
      <p>${mio ? `Si cae, se lleva la mitad de la guarnición de ${DATO[B.a].n} y por ${GOLPE.ruina} turnos no la defiende nadie desde arriba.` : `Si cae, perdés la mitad de la guarnición de ${DATO[B.a].n} y te quedás sin fortaleza por ${GOLPE.ruina} turnos.`}</p>
      <p><b>${MANAS[B.contra].n}.</b> ${MANAS[B.contra].d}</p>
      <p>Si peleás como uno más, viene ${pronostico(q)}: ${pc(q)} de ganar. Con vos adentro, bastante mejor.</p>`;
  },
  /** Si es una capital en manos de su dueña, dónde y cómo se pelea. */
  _muToma(G, k) { const T = G.T[k], C = T.cap === T.d && CAPITAL[T.d]; return C ? `Se pelea por las calles de ${C.n}, en tres etapas. Al final, ${C.final.pide[0].toLowerCase() + C.final.pide.slice(1)}` : ''; },
  /** Cómo está la fortaleza de una capital. */
  _muFort(G, k) { const Q = fortaleza(G, k); return Q.pie ? `La ${Q.n} la defiende: vale por un búnker` : `La ${Q.n} está en ruinas: vuelve en ${plu(Q.falta, 'turno', 'turnos')}`; },
  _muFicha(G, k) { const D = DATO[k], T = G.T[k], r = rinde(G, k).r.map(Math.floor); return `<h2 class="gr">${D.n}</h2><p class="fi"><i style="background:${color(T.d, k)}"></i>${T.d === G.yo ? 'Tuyo' : T.d === ANA ? `Tierra libre: ${FACCIONES[gente(G, k)].name}` : FACCIONES[T.d].name}${T.cap === T.d ? ', capital' : ''}. ${baseDe(G, k).n}.${fortaleza(G, k) ? ` ${this._muFort(G, k)}.` : ''} ${TERRENO[D.t]}${cieloDe(G, k) ? ', este turno ' + cieloDe(G, k).en.toLowerCase() : ''}. <span class="cst">${cuesta(r) || 'No da recursos'}</span></p>${this._muLugar(G, k)}`; },
  _muMio(G, k) {
    const A = ejEn(G, k), cara = this.mu.cara ?? 'guar', B = baseDe(G, k), tab = (c, n) => `<button role="tab" data-cara="${c}" aria-selected="${cara === c}">${n}</button>`;
    return `${this._muFicha(G, k)}${this._muJefe(G, k)}<div class="pes tre" role="tablist">${tab('ej', A ? `Ejército<small>${cuantas(A.E)} de ${PLAZAS}</small>` : 'Ejército<small>ninguno</small>')}${tab('guar', `Guarnición<small>${enGuar(G, k)} de ${B.cupo}</small>`)}${tab('obra', `Edificios<small>${edificados(G, k).length} de ${lugares(k)}</small>`)}</div>${cara === 'obra' ? this._muEdificios(G, k) : cara === 'ej' ? this._muEjercito(G, k, A) : this._muGuarnicion(G, k, A)}`;
  },
  /** Cuánto se puede reclutar todavía en un territorio este turno. */
  _muCupo(G, k) { const T = G.T[k], q = cupo(G, k) - (T.n ?? 0); return q <= 0 ? 'Este turno no se recluta más acá.' : `Acá podés reclutar ${plu(q, 'unidad', 'unidades')} más este turno${T.ais ? ', solo infantería' : ''}.`; },
  /** Una planilla de reclutar: a la izquierda qué, en el medio pasar de un lado al otro, a la derecha − n +. */
  _muFilas(G, k, E, aE, L) {
    const yo = G.yo, A = ejEn(G, k), ha = aE ? 'g' : 'e'; return L.map((u) => (u === 'flo' && !DATO[k].costa ? '' : `<div class="fu"><span class="q">${silueta(u)}<b>${nombreU(u, yo)}</b><small class="cst">${cuesta(costo(G, yo, u))}</small></span>${A ? (UNIDADES[u] ? `<button class="ps" data-pas="${u}" data-ha="${ha}" ${puedePasar(G, k, u, ha) ? '' : 'disabled'} title="${aE ? 'Dejar una en la guarnición' : 'Sumar una al ejército'}" aria-label="${aE ? 'Dejar una en la guarnición' : 'Sumar una al ejército'}"><svg viewBox="0 0 24 24"><path d="${aE ? 'M12 20 4 11h5V4h6v7h5z' : 'M12 4l8 9h-5v7H9v-7H4z'}"/></svg></button>` : '<span></span>') : ''}${pasos(aE ? { r: u, x: 1 } : { r: u }, E[u], puedeDevolver(G, k, u, yo, aE), puedeReclutar(G, k, u, yo, aE))}</div>`)).join('');
  },
  _muEjercito(G, k, A) {
    const yo = G.yo, id = G.T[k].a, n = ejercitos(G, yo).length, tope = topeEj(G, yo);
    if (!A) { const no = trabaFormar(G, k); return `<p>Acá no hay ningún ejército. Son los únicos que se mueven y atacan. Tenés ${n} de ${tope}${tope < 5 ? ', y hay lugar para uno más cada cinco territorios' : ''}.</p><div class="cos"><button class="co" data-form="${k}" ${no ? 'disabled' : ''}><b>Formar un ejército</b><i>${plu(FORMA, 'orden', 'órdenes')}</i><span>${no ? `${no}.` : 'Sale de la guarnición, que se queda con una de infantería. Puede marchar desde el turno que viene.'}</span></button></div>`; }
    const no = trabaSalir(G, id), at = trabaAtaque(G, id), R = no ? {} : alcance(G, id), V = vecinos(k).filter(([x]) => G.T[x].d !== yo), va = Object.keys(R).sort((a, b) => R[a] - R[b]), si = this.mu.des;
    return `<p><b>${nombreEj(A)}.</b> ${no ? `${no}.` : !G.ordenes ? 'No te quedan órdenes este turno.' : at ? `Puede marchar ${plu(A.p, 'paso', 'pasos')} más, pero hoy ya no ataca.` : `Listo: puede marchar ${plu(A.p, 'paso', 'pasos')}, o atacar${A.p > ATACA ? ', y hasta marchar uno antes' : ''}.`}</p>
      ${si ? '<div class="cos"><button class="co" data-des="1"><b>Deshacer la marcha</b><i></i><span>Vuelve a donde estaba y recuperás la orden.</span></button></div>' : ''}
      ${no ? '' : `<h3>Atacar</h3><div class="chs ds">${V.map(([x, mar]) => this._muBlanco(G, id, x, mar)).join('') || '<p class="ch">No hay nadie al lado.</p>'}</div>${va.length ? `<h3>Marchar <small>también tocando el mapa</small></h3><div class="chs ds">${va.map((x) => { const t = trabaMarcha(G, id, x) || !G.ordenes; return `<button data-mar="${x}" ${t ? 'disabled' : ''}><i style="background:${color(yo)}"></i>${DATO[x].n}<em>${ejEn(G, x) ? (t ? 'ocupado' : 'se unen') : plu(R[x], 'paso', 'pasos')}</em></button>`; }).join('')}</div>` : ''}`}
      <h3>Reforzarlo <small>${cuantas(A.E)} de ${PLAZAS}</small></h3><p class="ch">${this._muCupo(G, k)}${yo === 'FCU' || G.T[k].cua || G.F[yo].proy.punt ? '' : ' Si suma reclutas, este turno no marcha.'}</p><div class="pla uno pas">${this._muFilas(G, k, A.E, true, Object.keys(UNIDADES))}</div>
      <div class="cos"><button class="co" data-dis="${k}" ${puedeDisolver(G, k) ? '' : 'disabled'}><b>Disolverlo</b><i></i><span>${puedeDisolver(G, k) ? 'Toda su tropa queda de guarnición.' : 'La guarnición no tiene lugar para todos.'}</span></button></div>`;
  },
  _muGuarnicion(G, k, A) {
    const T = G.T[k], n = nivelBase(G, k), B = BASES[n], S = BASES[n + 1], no = trabaBase(G, k), c = costoBase(G, k);
    return `<div class="base"><span class="nvb">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'si' : ''}"></i>`).join('')}</span><b>${B.n}</b><p>${B.d}. Entran ${B.cupo} de guarnición, ${plu(B.bun, 'búnker', 'búnkeres')} y ${plu(B.aa, 'antiaéreo', 'antiaéreos')}.</p></div>
      ${S ? `<div class="cos"><button class="co" data-base="${k}" ${no ? 'disabled' : ''}><b>Subir a ${S.n.toLowerCase()}</b><i class="cst">${cuesta(c)}</i><span>${no && no !== 'No alcanzan los recursos' ? `${no}. ` : ''}${S.d}. Entran ${S.cupo} de guarnición.</span></button></div>` : ''}
      <p class="ch">${enGuar(G, k) >= B.cupo ? 'La guarnición está completa.' : this._muCupo(G, k)} No sale nunca, pelea desde el arranque si atacan, y mantenerla cuesta la mitad.</p><div class="pla uno${A ? ' pas' : ''}">${this._muFilas(G, k, T.E, false, [...Object.keys(UNIDADES), ...Object.keys(OBRAS)])}</div>`;
  },
  /** Lo que un ejército llevaría a un ataque: todo, menos los barcos tierra adentro y lo que no tenga combustible. */
  _muLleva(G, id, b) { const A = G.A[id], E = tropa(A.E), g = sale(G, A.k, G.yo); if (!DATO[b].costa) E.flo = 0; while (nafta(E, G, G.yo, g) > G.F[G.yo].r[2]) { if (E.avi) E.avi--; else if (E.mot) E.mot--; else if (E.tan) E.tan--; else E.uni--; } return E; },
  /** Un blanco posible de un ejército, con la chance si va con todo. `yoSoy`: en la hoja ajena se nombra al ejército, no al blanco. */
  _muBlanco(G, id, b, mar, yoSoy = false) {
    const T = G.T[b], A = G.A[id], P = pacto(G, G.yo, T.d), E = this._muLleva(G, id, b), no = trabaAtaque(G, id), por = P ? 'pacto' : mar && !cruza(G, A.k, A.E, G.yo) ? 'falta flota' : no ? (/reclutas/.test(no) ? 'suma reclutas' : 'ya marchó') : pc(tantea(G, id, b, E));
    return `<button data-ata="${id}" data-b="${b}" ${P || no || !G.ordenes || (mar && !cruza(G, A.k, A.E, G.yo)) ? 'disabled' : ''} title="${no ?? ''}"><i style="background:${color(yoSoy ? G.yo : T.d, b)}"></i>${yoSoy ? `${nombreEj(A)}, en ${DATO[A.k].n}` : DATO[b].n}<em>${por}</em></button>`;
  },
  _muAjeno(G, k) {
    const T = G.T[k], t = T.d, yo = G.yo, L = vecinos(k).filter(([x]) => G.T[x].d === yo), LE = L.filter(([x]) => ejEn(G, x)), P = t !== ANA && pacto(G, yo, t), n = hayEn(G, k), A = ejEn(G, k); let h = this._muFicha(G, k); if (t === ANA) h += this._muCau(G, k); else h += this._muJefe(G, k);
    h += `<p>${t === ANA ? `<b>${FACCIONES[gente(G, k)].name}.</b> ${FACCIONES[gente(G, k)].lema}</p><p>${plu(n, 'unidad la defiende', 'unidades la defienden')} y no salen de ahí.` : F[t].don ? `<b>${F[t].don[0]}.</b> ${F[t].don[1]}` : ''}</p>${A ? `<p>Está el ${nombreEj(A)}, con ${cuantas(A.E)}, y ${enGuar(G, k) ? `${enGuar(G, k)} de guarnición` : 'la guarnición vacía'}. Si lo atacás, pelean juntos.</p>` : ''}${this._muCompara(null, guardia(G, k), false)}`;
    h += LE.length ? `<h3>Atacar con</h3><div class="chs ds">${LE.map(([x, mar]) => this._muBlanco(G, G.T[x].a, k, mar, true)).join('')}</div>` : L.length ? '<p>No tenés ningún ejército al lado. Acercá uno: las guarniciones no atacan.</p>' : '<p>No tenés territorios al lado.</p>';
    if (yo === 'APF' && t === ANA && L.length) h += `<div class="cos"><button class="co" data-int="${k}" ${puedeIntegrar(G, k) ? '' : 'disabled'}><b>Integrarla</b><i class="cst">${cuesta([0, integrarCuesta(G), 0])}</i><span>${G.F.APF.integra > 0 ? `Hay que esperar ${plu(G.F.APF.integra, 'turno', 'turnos')}.` : 'Se suma a la Federación sin pelear, con su guarnición.'}</span></button></div>`;
    if (fortaleza(G, k) && L.length) { const no = golpeTraba(G, k), Q = fortaleza(G, k), de = golpeDe(G, k); h += `<h3>Golpe a la fortaleza</h3><div class="cos"><button class="co" data-gol="${k}" ${no ? 'disabled' : ''}><b>Volar la ${Q.n}</b><i class="cst">${cuesta(GOLPE.cuesta)}</i><span>${no ? `${no}.` : `Entran dos de infantería desde ${DATO[de].n}. Si sale, cae la mitad de la guarnición y no hay fortaleza por ${GOLPE.ruina} turnos. Para los oficiales, ${pc(golpeChance(T.E))}. La maña de la casa: ${MANAS[T.d].n.toLowerCase()}.`}</span></button></div>`; }
    if (t !== ANA) { const i = interes(G, t, yo), dijo = G.F[t].no === G.turno; h += `<h3>Diplomacia</h3><div class="cos">${P ? `<button class="co" data-rom="${t}" aria-pressed="${this._muSeg === t}"><b>${this._muSeg === t ? 'Tocá de nuevo para romperlo' : 'Romper el pacto'}</b><i></i><span>${P - 1 > 0 ? `Quedan ${plu(P - 1, 'turno', 'turnos')}. ` : ''}Mientras dure, comercian. Podés romperlo y atacar ya, pero nadie más firma con vos por 8 turnos.</span></button>` : `<button class="co" data-pac="${t}" ${dijo || !G.ordenes ? 'disabled' : ''}><b>Proponer un pacto</b><i>1 orden</i><span>${dijo ? 'Dijeron que no. Probá el turno que viene.' : `No se atacan por ${PACTO} turnos. ${G.F[yo].traidor > 0 ? 'Por la traición, van a decir que no.' : i > 0.6 ? 'Es probable que acepten.' : i > 0.35 ? 'Puede ser que acepten.' : 'Lo más probable es que digan que no.'} Mientras dure, cada uno cobra 2 de lo que al otro le sobra.`}</span></button>${dijo || G.F[yo].traidor > 0 ? '' : `<button class="co" data-pac="${t}" data-reg="1" ${!G.ordenes || G.F[yo].r[0] < REGALO ? 'disabled' : ''}><b>Proponerlo con un regalo</b><i class="cst">1 orden ${cuesta([REGALO, 0, 0])}</i><span>Un cuarto más de chances, y se olvidan de la mitad de los agravios. El regalo no vuelve.</span></button>`}`}</div>${P ? this._muPedir(G, t) : ''}`; }
    h += P ? '' : this._muMisil(G, k);
    return h;
  },
  /** Quién manda en una tierra libre. */
  _muCau(G, k) { const C = caudillo(G, k); return `<div class="cauf" style="--c:${FACCIONES[C.p].color}"><img src="${cara(k)}" alt=""${C.vivo ? '' : ' class="no"'}><div><b>${esc(C.t)}</b><p>${C.vivo ? esc(C.q) : `Cayó en batalla el turno ${G.T[k].cayo}. Nadie tomó su lugar, y la guarnición ya no se repone.`}</p>${C.vivo && C.c ? `<blockquote>«${esc(C.c)}»</blockquote>` : ''}</div></div>${C.vivo ? `<p>En la batalla pelea con los suyos: mientras viva, ${DONES[C.da].d}. Si cae y tomás la tierra, te quedás con ${BOTIN} de cada recurso.</p>` : ''}`; },
  /** Elegir con qué ataca un ejército. */
  _muSalida(G, M, go, del) {
    const id = M.ata, a = M.desde, b = M.sel, yo = G.yo, T = G.T[b], X = G.A[id], E = M.E, mar = vecinos(a).find((x) => x[0] === b)?.[1], no = traba(G, id, b, E), p = cuantas(E) ? tantea(G, id, b, E) : 0, na = nafta(E, G, yo, sale(G, a, yo)), D = guardia(G, b), U = Object.keys(UNIDADES).filter((u) => X.E[u] || D[u]), queda = cuantas(X.E) - cuantas(E);
    go.textContent = 'Atacar'; go.disabled = !!no || !G.ordenes; del.hidden = false; del.disabled = go.disabled;
    const fila = (u) => `<div class="fu"><span class="q">${silueta(u)}<b>${E[u] || X.E[u] ? nombreU(u, yo) : nombreU(u, gente(G, b))}</b><small>${UNIDADES[u] ? `de ${X.E[u]}` : ''}</small></span>${UNIDADES[u] ? pasos({ e: u }, E[u], E[u] > 0, E[u] < X.E[u]) : '<span></span>'}<b class="el">${D[u] || 0}</b></div>`;
    return `<h2 class="gr">Atacar ${DATO[b].n}</h2><p>Va el ${nombreEj(X)} desde ${DATO[a].n}${mar ? ', por mar' : ''}. ${this._muToma(G, b) || TERRENO[DATO[b].t]}${cieloDe(G, b) ? ', ' + cieloDe(G, b).en.toLowerCase() : ''}. ${baseDe(G, b).d}${T.a ? ', y un ejército adentro' : ''}. Si ganás, el ejército se instala ahí; si perdés, vuelve.${caudillo(G, b)?.vivo ? ` La defiende ${esc(caudillo(G, b).t)}.` : ''}</p>
      ${this._muVan(G, M)}<div class="pla tr un"><div class="ca"><span></span><b>Van<small>${cuantas(E)}</small></b><b class="el">Ellos<small>${cuantas(D)}</small></b></div>${U.map(fila).join('')}${Object.keys(OBRAS).filter((u) => D[u]).map(fila).join('')}</div>
      ${no || !G.ordenes ? `<p class="av">${esc(no ?? 'No quedan órdenes este turno')}.</p>` : `<p>${G.F[yo].proy.elit ? 'Tus cuerpos de élite suman 40 refuerzos. ' : ''}${G.F[T.d]?.proy.elit ? 'Los de ellos suman 40 refuerzos. ' : ''}Si peleás como uno más, viene ${pronostico(p)}: ${pc(p)} de ganar.${na ? ` Gasta ${na} de combustible.` : ''}${T.d === 'ZAL' && (E.tan || E.mot || E.avi) && cuantas(E) > 1 ? ' La Rotura te va a dejar un vehículo en el camino.' : ''}</p>`}${queda && !no && G.ordenes ? `<p class="ch">${plu(queda, 'unidad queda', 'unidades quedan')} en reserva. Si ganás, ${queda === 1 ? 'entra' : 'entran'} con el resto.</p>` : ''}<div class="chs"><button data-inf="1"><i style="background:${color(T.d, b)}"></i>Ver ${DATO[b].n}</button></div>`;
  },
  _muCompara(A, B, defiendo) {
    const L = Object.keys(TODO).filter((u) => A?.[u] || B?.[u]); return `<div class="pla tr un${A ? '' : ' so'}"><div class="ca"><span></span>${A ? `<b>Vos<small>${cuantas(A)}</small></b>` : ''}<b class="el">Ellos<small>${cuantas(B)}</small></b></div>${L.map((u) => `<div class="fu"><span class="q">${silueta(u)}<b>${TODO[u].n}</b><small></small></span>${A ? `<b class="yo">${A[u] || (OBRAS[u] && !defiendo ? '' : 0)}</b>` : ''}<b class="el">${B[u] || 0}</b></div>`).join('')}</div>`;
  },
  _muFin(G) {
    const T = G.tot, w = G.fin.gana, n = tabla(G); return `<h2 class="gr">${w ? (G.fin.por === 'puntos' ? 'Primera potencia' : esc(meta(G).nombre)) : { tiempo: 'Se acabó el tiempo', afuera: 'Te quedaste sin territorios', dominio: `${El(G.fin.t ?? 'NRE')} domina el mundo` }[G.fin.por]}</h2><p>${w && G.fin.por === 'puntos' ? 'El objetivo quedó a medias, pero nadie terminó la guerra con más que vos. Sos la primera potencia de 2100.' : w ? `Lo lograste en ${plu(G.turno, 'turno', 'turnos')}. El mapa de 2100 se dibuja de nuevo, y esta vez con tu color.` : { tiempo: `Pasaron los veinticinco turnos y el objetivo quedó a medias. La primera potencia es ${G.fin.t ? FACCIONES[G.fin.t].pais : 'otra'}, con ${G.fin.t ? puntos(G, G.fin.t) : 0} puntos.`, afuera: 'La última guarnición entregó las armas. La guerra sigue sin vos.', dominio: 'Nadie llegó a tiempo a frenarlos.' }[G.fin.por]}</p>
      <dl><dt>Territorios</dt><dd>${meta(G).n}</dd><dt>Puesto</dt><dd>${n.findIndex((x) => x[0] === G.yo) + 1} de 10</dd><dt title="Un punto por territorio, tres por cada capital ajena y dos por cada región entera">Puntos</dt><dd>${puntos(G, G.yo)}</dd><dt>Batallas</dt><dd>${T.batallas}</dd><dt>Ganadas</dt><dd>${T.ganadas}</dd><dt>Peleadas por vos</dt><dd>${T.peleadas}</dd><dt>Territorios tomados</dt><dd>${T.tomados}</dd><dt>Perdidos</dt><dd>${T.perdidos}</dd></dl>`;
  },

  /* ----------------------------------------------------------- acciones */

  _muToca(k, e = null) {
    const G = this.G, M = this.mu; if (!G || M.res || G.fin || G.asalto || G.mia) return; this._muSeg = null; if (M.gen) { if (this._muTocaGen(k)) return; M.gen = null; M.sel = null; }
    if (e && G.A[e]?.t === G.yo && !(M.sel && M.sel !== G.A[e].k && M.cara === 'ej' && ejEn(G, M.sel))) { const ya = M.sel === G.A[e].k && M.cara === 'ej' && !M.desde; if (M.sel !== G.A[e].k) M.des = null; M.desde = null; M.sel = ya ? null : G.A[e].k; M.cara = 'ej'; this.ctx.get('audio').ui?.('hitmarker', 0.35); return this._muVe(); }
    const mio = M.sel && !M.desde && G.T[M.sel].d === G.yo ? G.T[M.sel].a : null;
    if (k && mio && k !== M.sel && G.T[k].d !== G.yo && vecinos(M.sel).some((x) => x[0] === k) && !trabaAtaque(G, mio) && !pacto(G, G.yo, G.T[k].d)) return this._muDesde(mio, k);
    if (k && mio && k !== M.sel && G.T[k].d === G.yo && M.cara === 'ej' && !trabaMarcha(G, mio, k)) return this._muMarcha(mio, k);
    M.desde = null; if (k !== M.sel) M.des = null; M.sel = k && k !== M.sel ? k : null; if (M.cara === 'ej') M.cara = 'guar'; this.ctx.get('audio').ui?.('hitmarker', 0.35); this._muVe();
  },
  /** Marcha y se queda mirando al ejército donde llegó. Se puede deshacer mientras no se haga otra cosa. */
  _muMarcha(id, b) { const G = this.G, M = this.mu, antes = JSON.stringify(G); if (!marchar(G, id, b)) return; M.sel = b; M.cara = 'ej'; M.desde = null; M.des = antes; this._muGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._muVe(); },
  /** Prepara el ataque de un ejército. */
  _muDesde(id, b) { const M = this.mu; M.ata = id; M.desde = this.G.A[id].k; M.sel = b; M.des = null; M.E = this._muLleva(this.G, id, b); this._muVe(); },
  _muClic(e) {
    const b = e.target.closest('[data-ve],button'), G = this.G, M = this.mu; if (!b || b.disabled) return; const D = b.dataset, hecho = (ok) => { if (ok === false) return; this._muGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._muVe(); };
    if (D.rom && this._muSeg !== D.rom) { this._muSeg = D.rom; return this._muVe(); } this._muSeg = null;
    if (!D.dem) M.dem = null; if (D.des) { const id = G.T[M.sel].a; this.G = JSON.parse(M.des); M.des = null; M.sel = this.G.A[id]?.k ?? null; this._muGuarda(); return this._muVe(); } if (!D.capa && !D.cara) M.des = null;
    if (D.mar) return this._muMarcha(G.T[M.sel].a, D.mar); if (D.form) { M.cara = 'ej'; return hecho(!!formar(G, D.form)); } if (D.dis) { M.cara = 'guar'; return hecho(disolver(G, D.dis)); } if (D.base) return hecho(subirBase(G, D.base)); if (D.pas) return hecho(pasar(G, M.sel, D.pas, D.ha));
    if (this._muMandaGen(D, hecho) || this._muGobierna(D, hecho)) return; if (D.inf) { M.desde = null; this._muVe(); } else if (D.ve) { M.sel = D.ve; M.desde = null; this._muCentra(D.ve, Math.min(this.vis.w, 220)); this._muVe(); }
    else if (D.fac) { const k = IDS.find((q) => G.T[q].d === D.fac && G.T[q].cap === D.fac) ?? IDS.find((q) => G.T[q].d === D.fac); M.sel = k; this._muCentra(k); this._muVe(); }
    else if (D.ata) this._muDesde(D.ata, D.b); else if (D.ob) hecho(reclutar(G, M.sel, D.ob)); else if (D.gol) { const B = golpear(G, D.gol); if (B) { G.mia = B; hecho(true); } } else if (D.int) hecho(integrar(G, D.int)); else if (D.rom) hecho(romper(G, G.yo, D.rom));
    else if (D.pac) { const si = proponer(G, D.pac, Math.random, !!D.reg); if (si != null) { M.res = { t: si ? 'Pacto firmado' : 'Dijeron que no', L: [{ t: si ? `${El(D.pac)} y ${FACCIONES[G.yo].pais} no se atacan por ${PACTO} turnos` : `${El(D.pac)} no quiere atarse las manos con vos`, b: si }] }; hecho(true); } }
    else if (D.s) { const p = b.closest('.pa').dataset, n = +D.s; if (p.e) { M.E[p.e] += n; this._muVe(); } else hecho(n > 0 ? reclutar(G, M.sel, p.r, G.yo, !!p.x) : devolver(G, M.sel, p.r, G.yo, !!p.x)); }
  },
  /** Un paso atrás: de la salida al territorio, y del territorio a la vista general. */
  _muAtras() { const M = this.mu, G = this.G; if (!G || G.fin || M.res || (G.asalto ?? G.mia) || !(M.desde || M.sel || M.gen)) return; if (M.gen) M.gen = null; else if (M.desde) { M.sel = M.desde; M.desde = null; } else M.sel = null; this._muVe(); },
  _muSigue() {
    const G = this.G, M = this.mu; if (M.res) { M.res = null; M.sel = M.desde = null; return this._muVe(); }
    if (G.fin) { this.G = null; guarda.pone('mundo', null); this.vis = null; this.war.paused = false; this.modo = 'mundo'; return this.show('menu'); }
    if (G.asalto ?? G.mia) return this._muPelea();
    if (M.desde) { const B = atacar(G, M.ata, M.sel, M.E); if (!B) return; G.mia = B; M.desde = null; this._muGuarda(); return this._muPelea(); }
    if (G.suceso) { M.sel = null; M.hoja = 'sit'; return this._muVe(); } M.sel = M.gen = M.des = null; M.hoja = 'sit'; if (this.capa === 'reg') this.capa = 'pol'; M.rg = null; terminar(G); this._muVe();
  },
  _muDelega() { const G = this.G, M = this.mu; let B = G.asalto ?? G.mia; if (!B) { B = atacar(G, M.ata, M.sel, M.E); if (!B) return; } G.asalto = null; delete G.mia; M.desde = null; this._muParte(B, delegar(G, B), true); this._muGuarda(); this._muVe(); },
  _muParte(B, r, solo) { const mio = B.por === this.G.yo, g = mio === r.gana; this.mu.res = { t: `${g ? 'Victoria' : 'Derrota'} en ${B.golpe ? `la fortaleza de ${DATO[B.a].n}` : DATO[B.a].n}`, p: solo ? 'La pelearon los oficiales.' : '', L: r.L }; return { gana: g, L: r.L }; },
  _muPelea() { const G = this.G, B = G.asalto ?? G.mia; this.enMundo = B; this._arranca(condiciones(G, B), B.golpe ? (B.por === G.yo ? 'Entrando por el hangar' : 'Corriendo a la fortaleza') : this._muToma(G, B.a) ? `${B.por === G.yo ? 'A la toma' : 'En defensa'} ${deCap(B.contra)}` : `${B.por === G.yo ? 'Atacando' : 'Defendiendo'} ${DATO[B.a].n}`, B.golpe ? null : DATO[B.a].n); },
  /** Terminó la batalla peleada: aplica las bajas y devuelve el parte para la pantalla de cierre. */
  _muCierra(o) {
    const G = this.G, B = this.enMundo, W = this.war; this.enMundo = false; G.asalto = null; delete G.mia;
    const r = peleada(G, B, o.winner, B.golpe ? null : { [B.por]: W.parteDe(B.por), [defiende(B)]: W.parteDe(defiende(B)) }, W.caudillos?.[defiende(B)]?.vivo === false, Object.fromEntries(Object.entries(W.caudillos ?? {}).filter(([, E]) => E.gen).map(([t, E]) => [t, { cayo: !E.vivo }]))), p = this._muParte(B, r); this.mu.res = null; this.mu.sel = B.a; this._muGuarda(); return p;
  },
};
