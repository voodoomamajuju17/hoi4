import * as THREE from 'three';
import { ARSENAL, CLASE_ARMAS, PIEZAS, RANURAS, FAMILIA, EQUIPO, MEJORAS, ACABADOS, MAX_RANGO, XP_NIVEL, XP_FINAL, xpDe, rango, nombreRango, nombreArma, piezasDe, premios, nombrePremio, sanear, sumarXp, sumarBaja, tieneArma, tienePieza, componer, armado, barras } from '../battle/arsenal.js';
import { CLASSES } from '../battle/war.js';
import { guarda } from './campana.js';
import { FACCIONES } from '../facciones/index.js';
import { icono } from './iconos.js';
import { esc, store } from './util.js';
import { ESPECIAL, FORMAS } from '../especiales/index.js';
import { DRONES, TAREA } from '../especiales/dron.js';

/** Rangos y armería en pantalla: tarjeta del menú, ascensos en batalla, cierre y la pantalla para equiparse. Se mezcla con HudSystem. */
const _x = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Vector3(), _q = new THREE.Quaternion();
const num = (x) => Math.round(x).toLocaleString('es-AR');
const FAM = { rifle: 'fusiles', smg: 'subfusiles y escopeta', lmg: 'ametralladoras', sniper: 'rifles de precisión', pistol: 'pistolas' };

/** Insignia de cada grado. Tropa: galones. Suboficiales: galones y barras. Oficiales: la pieza de su facción (hojas, engranajes, águilas). */
export function insignia(t, n) {
  const { claro: c, fondo: f, insignia: I } = FACCIONES[t], E = I.galon === 'v', R = I.galon === 'columna', L = [];
  // Roma: el galón es un festón, media corona de laurel vista de frente
  const galon = (y) => (R ? `<path d="M12 ${y - 2}q12 7.5 24 0" />` : E ? `<path d="M11 ${y + 7}L24 ${y}l13 7" />` : `<path d="M12 ${y - 0.5}h24" />`), barra = (y) => `<path d="M12 ${y}h24" stroke-width="2.6"/>`;
  const pieza = (x, y, r) => (I.pieza === 'aguila' ? `<path d="M${x} ${y + r}L${x - r * 0.42} ${y + r * 0.2}L${x - r * 1.15} ${y - r * 0.05}Q${x - r * 1.1} ${y - r * 0.75} ${x - r * 0.75} ${y - r * 0.95}Q${x - r * 0.6} ${y - r * 0.35} ${x - r * 0.24} ${y - r * 0.3}L${x} ${y - r}L${x + r * 0.24} ${y - r * 0.3}Q${x + r * 0.6} ${y - r * 0.35} ${x + r * 0.75} ${y - r * 0.95}Q${x + r * 1.1} ${y - r * 0.75} ${x + r * 1.15} ${y - r * 0.05}L${x + r * 0.42} ${y + r * 0.2}Z" fill="${c}" stroke="none"/>` : E ? `<path d="M${x} ${y + r}C${x - r * 1.1} ${y + r * 0.2} ${x - r * 0.7} ${y - r * 0.8} ${x} ${y - r}C${x + r * 0.7} ${y - r * 0.8} ${x + r * 1.1} ${y + r * 0.2} ${x} ${y + r}Z" fill="${c}" stroke="none"/><path d="M${x} ${y + r * 1.3}V${y - r * 0.3}" stroke="${f}" stroke-width="1.5"/>`
    : `<circle cx="${x}" cy="${y}" r="${r * 0.66}" stroke-width="${r * 0.5}"/>` + Array.from({ length: 6 }, (_, i) => { const a = i * 1.0472; return `<path d="M${(x + Math.cos(a) * r * 0.85).toFixed(1)} ${(y + Math.sin(a) * r * 0.85).toFixed(1)}L${(x + Math.cos(a) * r * 1.2).toFixed(1)} ${(y + Math.sin(a) * r * 1.2).toFixed(1)}" stroke-width="${r * 0.42}"/>`; }).join(''));
  if (n === 1) L.push('<circle cx="24" cy="27" r="3.4" fill="' + c + '" stroke="none"/>');
  else if (n <= 5) for (let i = 0; i < n - 1; i++) L.push(galon(33 - i * 6.4 - (E ? 1 : 0)));
  else if (n <= 9) { for (let i = 0; i < 3; i++) L.push(galon(33 - i * 5.8 - (E ? 1.5 : 0))); const k = n - 6; if (n === 9) L.push(pieza(24, 13, 5)); else for (let i = 0; i < k + 1; i++) L.push(barra(16.5 - i * 4)); }
  else if (n <= 12) { const k = n - 9, r = [10, 8, 6.4][k - 1]; for (let i = 0; i < k; i++) L.push(pieza(24 + (i - (k - 1) / 2) * (r * 1.75), 23, r)); }
  else if (n <= 15) { const k = n - 12, r = [8.6, 7.6, 6.4][k - 1]; L.push(barra(35)); L.push('<path d="M17 39.5h14" stroke-width="2.6"/>'); for (let i = 0; i < k; i++) L.push(pieza(24 + (i - (k - 1) / 2) * (r * 1.75), 19, r)); }
  else { L.push(pieza(24, 24, 11)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.push(`<path d="M${24 + s * (10.5 + i * 1.6)} ${39 - i * 7}q${s * 5} ${-1} ${s * 4.5} ${-6}" stroke="#ffcf6b" stroke-width="2.4"/>`); }
  return `<svg class="ins" viewBox="0 0 48 50" aria-hidden="true"><path d="M5 5h38v26L24 47 5 31z" fill="${f}" stroke="${n === 16 ? '#ffcf6b' : c}" stroke-width="1.6"/><g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="${E || R ? 'round' : 'butt'}" stroke-linejoin="round">${L.join('')}</g></svg>`;
}

const avance = (K) => { const n = rango(K), a = xpDe(n), b = n < MAX_RANGO ? xpDe(n + 1) : a; return { n, a, b, k: b > a ? (K.xp - a) / (b - a) : 1, txt: b > a ? `${num(K.xp)} de ${num(b)} de experiencia` : `${num(K.xp)} de experiencia, rango máximo` }; };

export const HUDARM = {
  _armInicio() {
    this.K = sanear(guarda.lee('carrera')); this.war.kitDe = (c, t) => armado(this.K, c, t); this.xpB = null; this._xpS = null;
    this.gira = { y: -1.25, x: 0.08, v: 0 };
    this.ctx.events.on('war:kill', (e) => { if (e.by?.isPlayer && !this.attract) this._armBaja(e); });
  },
  _armGuarda() { guarda.pone('carrera', this.K); },
  _armTeam() { return this._armDe === 'deploy' || this._armDe === 'end' ? this.war.me.team : this._armDe === 'camp' ? this.C.team : this._miBando(); },

  /* ------------------------------------------------- tarjeta del menú */

  _armTarjeta() {
    const t = this._miBando(), A = avance(this.K);
    this.$('carta').innerHTML = `${insignia(t, A.n)}<span><b>${nombreRango(t, A.n)}</b><i class="b"><i style="width:${A.k * 100}%"></i></i></span><em>Armería</em>`; this.$('carta').title = `Rango ${A.n}. ${A.txt}`;
  },

  /* ------------------------------------------------- experiencia */

  _armArranca() { this._xpS = 0; this.xpB = { xp0: this.K.xp, n0: rango(this.K), batalla: 0, nuevos: [] }; },
  _armGana(x) {
    if (!(x > 0)) return; const K = this.K, L = sumarXp(K, x); this._armGuarda(); if (!L.length) return;
    const t = this.war.me.team, n = L[L.length - 1], P = L.flatMap(premios); this.xpB?.nuevos.push(...P);
    if (this.screen === 'play' || this.screen === 'deploy') { this.banner(`Ascendiste a ${nombreRango(t, n)}`, P.length ? 'Nuevo en la armería: ' + P.map((p) => nombrePremio(t, p)).join(', ') : '', t); this._bT = 5; this.ctx.get('audio').ui?.('kill', 0.8); }
  },
  _armPaso() {
    if (this._xpS == null || this.attract) return; const me = this.war.me, d = me.score - this._xpS; if (!d) return; this._xpS = me.score;
    if (d > 0) { const x = Math.round(d * XP_NIVEL[this.war.skillId]); this.xpB.batalla += x; this._armGana(x); }
  },
  _armBaja({ how }) {
    const W = this.war.weapons, b = W.loadout.find((i) => W.states.get(i).def.label === how); this.K.tot.bajas++; if (!b || !FAMILIA[b]?.length) return;
    const p = sumarBaja(this.K, b); this._armGuarda(); if (!p) return;
    this.xpB?.nuevos.push({ tipo: 'pieza', id: p, base: b }); this.note({ text: 'Nuevo accesorio', who: `${PIEZAS[p].n} para ${FAM[b]}`, pts: '' });
  },
  /** Cierre de la batalla: premio final y resumen para la pantalla del final. */
  _armFin(gana, objetivo) {
    this._armPaso(); const B = this.xpB, K = this.K, t = this.war.me.team, m = XP_NIVEL[this.war.skillId]; if (!B) return ''; this._xpS = null;
    const f = Math.round(XP_FINAL[gana ? 'gana' : 'pierde'] * m), o = objetivo ? Math.round(XP_FINAL.objetivo * m) : 0; K.tot.batallas++; if (gana) K.tot.ganadas++;
    this._armGana(f + o); this._armGuarda(); this.xpB = null; const A = avance(K), n0 = B.n0 === A.n ? Math.max(0, (B.xp0 - A.a) / Math.max(1, A.b - A.a)) : 0;
    const L = [`batalla ${num(B.batalla)}`, `${gana ? 'victoria' : 'derrota'} ${num(f)}`]; if (o) L.push(`objetivo ${num(o)}`);
    const nu = B.nuevos.map((p) => (p.tipo === 'pieza' ? `${PIEZAS[p.id].n} (${FAM[p.base]})` : nombrePremio(t, p)));
    return `${insignia(t, A.n)}<div><b>${B.n0 < A.n ? 'Ascendiste a ' : ''}${nombreRango(t, A.n)}</b><span>+${num(K.xp - B.xp0)} de experiencia: ${L.join(', ')}</span><div class="b"><u style="width:${A.k * 100}%"></u><i style="width:${n0 * 100}%"></i></div>${nu.length ? `<p>Nuevo en la armería: ${nu.join(', ')}.</p>` : A.n < MAX_RANGO ? `<p>Faltan ${num(A.b - K.xp)} para ${nombreRango(t, A.n + 1)}.</p>` : ''}</div>`;
  },

  /* ------------------------------------------------- la pantalla */

  _armDom() {
    return `<section id="arm" class="scr"><header class="barra"><div class="cab"></div><nav class="pest cl4">${Object.entries(CLASSES).map(([k, c]) => `<button data-c="${k}">${icono(k)}${c.name}</button>`).join('')}</nav><button class="btn" id="aVolver">Listo</button></header>
      <div class="esc"><div class="izq"><div class="vit" aria-label="Arrastrá para girar el arma"></div><div class="fi"></div></div><aside class="hoja"><div class="cu"></div></aside></div></section>`;
  },
  _armEventos() {
    const A = this.$('arm'), v = A.querySelector('.vit'); let u = null;
    this.$('aVolver').onclick = () => this._armSale(); this.$('carta').onclick = () => this._armAbre('menu'); this.$('equipo').onclick = () => this._armAbre('deploy'); this.$('eArm').onclick = () => this._armAbre('end');
    A.querySelectorAll('.cl4 button').forEach((b) => (b.onclick = () => { this.ar = { c: b.dataset.c, m: 'p' }; this._armVe(true); }));
    v.onpointerdown = (e) => { u = e; v.setPointerCapture(e.pointerId); }; v.onpointerup = v.onpointercancel = () => { u = null; };
    v.onpointermove = (e) => { if (!u) return; const G = this.gira; G.y += (e.clientX - u.clientX) * 0.009; G.x = Math.max(-0.7, Math.min(0.9, G.x + (e.clientY - u.clientY) * 0.006)); G.v = 3; u = e; };
    addEventListener('resize', () => this.screen === 'arm' && this._armVe());
  },
  /** Fondo liso y oscuro en lugar del mapa, con la luz atrás del arma. */
  _armFondo(on) {
    const W = this.world; W.root.visible = this.war.group.visible = !on;
    if (on && !this._armF) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 112, 6, 128, 128, 150); for (const [k, x] of [[0, '#8d9893'], [0.3, '#5d6966'], [0.65, '#2b3434'], [1, '#121818']]) q.addColorStop(k, x); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this._armF = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, fog: false })); this._armF.userData.owNoShadow = true; this._armF.frustumCulled = false; this.ctx.scene.add(this._armF);
    }
    if (this._armF) this._armF.visible = on;
  },
  _armAbre(de) {
    this._armDe = de; const t = this._armTeam(), M = this.war.modelos; if (!M.tiene(t)) return this._conModelos([t], 'Abriendo la armería', () => this._armAbre(de));
    this._armFondo(true); this._armP = this.war.paused; this.war.paused = true; this.ar = { c: this.sel.cls, m: 'p' }; this._viste(t); this.show('arm'); this._armVe(true);
  },
  _armSale() {
    const de = this._armDe; this.war.weapons.vitrina(null); this._armFondo(false); this.war.paused = this._armP; this.war._foy = null; this.sel.cls = this.ar.c; this.show(de); this._armDe = null;
    store.set('cls', this.sel.cls); if (de === 'menu') this._menuSync();
  },

  _armVe(arriba) {
    const K = this.K, t = this._armTeam(), { c, m } = this.ar, k = K.kit[c], A = this.$('arm'), n = rango(K), X = this.ar.x && this.war._espHay(t) ? this.ar.x : null, id = X ? k[m] : this.ar.ve ?? k[m], V = avance(K), mio = tieneArma(K, id);
    A.querySelector('.cab').innerHTML = `${insignia(t, V.n)}<b>${nombreRango(t, V.n)}</b><span>Rango ${V.n}. ${V.txt}</span><div class="b"><i style="width:${V.k * 100}%"></i></div>`;
    A.querySelectorAll('.cl4 button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === c));
    const traba = (r) => `<i>Rango ${r}</i>`;
    const arma = (q) => (id2) => { const R = ARSENAL[id2].rango, ok = tieneArma(K, id2); return `<button class="co${ok ? '' : ' no'}${id2 === id ? ' ve' : ''}" data-m="${q}" data-a="${id2}" aria-pressed="${k[q] === id2}"><b>${nombreArma(t, id2)}</b>${ok ? '<i></i>' : traba(R)}<span>${ARSENAL[id2].d}</span></button>`; };
    const cosa = (T, q, val) => Object.entries(T).map(([i, x]) => `<button class="co" data-q="${q}" data-i="${i}" aria-pressed="${val === i}" ${x.rango > n ? 'disabled' : ''}><b>${x.n}</b>${x.rango > n ? traba(x.rango) : '<i></i>'}${x.d ? `<span>${x.d}</span>` : ''}</button>`).join('');
    const cu = A.querySelector('.cu'), y = arriba ? 0 : cu.scrollTop, fi = A.querySelector('.fi');
    // ficha del arma
    const S = K.pz[id] ?? {}, d = componer(id, mio ? S : {}, t), d0 = componer(id, {}, t), B0 = barras(d0), P = piezasDe(id), base = ARSENAL[id].base, hechas = K.bajas[base] ?? 0;
    const chip = (q) => {
      const L = P.filter((p) => PIEZAS[p.id].r === q); if (!L.length) return ''; const s = S[q];
      return `<div class="ra"><h4>${RANURAS[q]}</h4><div>${`<button data-r="${q}" data-p="" aria-pressed="${!s}">De fábrica</button>`}${L.map((p) => { const ok = tienePieza(K, id, p.id); return `<button data-r="${q}" data-p="${p.id}" aria-pressed="${s === p.id}" ${ok ? '' : 'disabled'} title="${PIEZAS[p.id].d}">${PIEZAS[p.id].n}${ok ? '' : `<small>${p.bajas} bajas</small>`}</button>`; }).join('')}</div></div>`;
    };
    const pie = !mio ? `<p class="av">Se desbloquea con el rango ${ARSENAL[id].rango}, ${nombreRango(t, ARSENAL[id].rango)}.</p>` : P.length ? `<p class="cta">${this.ar.pz && S[PIEZAS[this.ar.pz].r] === this.ar.pz ? `${PIEZAS[this.ar.pz].n}. ${PIEZAS[this.ar.pz].d}` : `Los accesorios se ganan con bajas. Llevás ${num(hechas)} con ${FAM[base]}.`}</p>` : '';
    const Ra = d.rasgo;
    if (X) fi.innerHTML = this._armCampo(t, X); else fi.innerHTML = `<h2>${nombreArma(t, id)}</h2>${Ra ? `<p class="rasgo"><b>${Ra.n}.</b> ${Ra.d}</p>` : ''}<div class="st">${barras(d).map(([q, v], i) => { const a = B0[i][1], x = Math.min(a, v), dd = v - a; return `<div><span>${q}</span><div class="b"><i style="width:${x * 100}%"></i>${Math.abs(dd) > 0.004 ? `<u class="${dd > 0 ? 'mas' : 'menos'}" style="left:${x * 100}%;width:${Math.abs(dd) * 100}%"></u>` : ''}</div></div>`; }).join('')}</div>${mio && P.length ? `<div class="ras">${Object.keys(RANURAS).map(chip).join('')}</div>` : ''}${pie}`;
    const G = CLASE_ARMAS[c];
    cu.innerHTML = `<h3>Arma principal</h3><div class="cos">${G.p.map(arma('p')).join('')}</div><h3>Segunda arma</h3><div class="cos">${G.s.map(arma('s')).join('')}</div><h3>Equipo</h3><div class="cos">${cosa(EQUIPO, 'eq', k.eq)}</div>${this.war._espHay(t) ? `<h3>En el campo</h3><div class="cos">${[['arma', ESPECIAL[t].n, 'especial', ESPECIAL[t].d], ['dron', DRONES[t].n, 'dron', DRONES[t].d]].map(([q, nn, ic, dd]) => `<button class="co campo${X === q ? ' ve' : ''}" data-x="${q}"><b>${esc(nn)}</b>${icono(ic)}<span>${esc(dd)}</span></button>`).join('')}</div>` : ''}<h3>Mejora</h3><div class="cos">${cosa(MEJORAS, 'mej', k.mej)}</div><h3>Acabado de las armas</h3><div class="cos tres">${cosa(ACABADOS, 'ac', K.ac)}</div>`;
    const col = innerWidth <= 820 && innerHeight > innerWidth, junto = col || innerHeight <= 480; A.classList.toggle('col', col); A.classList.toggle('junto', junto);
    if (junto) cu.prepend(fi); else A.querySelector('.izq').append(fi);
    cu.scrollTop = y;
    const ya = () => { this._armGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._armVe(); };
    cu.querySelectorAll('.co[data-a]').forEach((b) => (b.onclick = () => { const a = b.dataset.a; this.ar.m = b.dataset.m; this.ar.ve = a; if (this.ar.x) { this.ar.x = null; this._armGira(); } if (tieneArma(K, a)) k[b.dataset.m] = a; ya(); }));
    cu.querySelectorAll('.co[data-q]').forEach((b) => (b.onclick = () => { if (b.dataset.q === 'ac') K.ac = b.dataset.i; else k[b.dataset.q] = b.dataset.i; ya(); }));
    fi.querySelectorAll('.ra button').forEach((b) => (b.onclick = () => { const p = (K.pz[id] ??= {}); this.ar.pz = b.dataset.p || null; if (b.dataset.p) p[b.dataset.r] = b.dataset.p; else delete p[b.dataset.r]; ya(); }));
    cu.querySelectorAll('.co[data-x]').forEach((b) => (b.onclick = () => { this.ar.x = b.dataset.x; this._armGira(); ya(); }));
    if (X) { const W = this.war, g = W._espGeos(t)[0], iX = X === 'dron' ? 'esp_d_' + t : 'esp_' + t; this._armW = W.weapons.vitrinaEspecial(iX, X === 'dron' ? DRONES[t] : ESPECIAL[t], FORMAS[t][X], g, W._espMat(t), X, t); this._armId = iX; return; }
    this.war.weapons.vitrina(base, d, ACABADOS[K.ac], t); this._armId = base;
  },

  /** El dron se mira un poco desde arriba; las armas, de costado. */
  _armGira() { const d = this.ar.x === 'dron'; this.gira.y = d ? -0.7 : -1.25; this.gira.x = d ? 0.42 : 0.08; },
  /** Lo que se dice del arma especial o del dron: no se eligen, se encuentran. */
  _armCampo(t, que) {
    if (que === 'dron') { const D = DRONES[t]; return `<h2>${esc(D.n)}</h2><p class="rasgo"><b>Dron.</b> ${esc(D.d)}</p><p class="rasgo">Baja en un cajón con luz celeste, cada tanto y cerca de tu frente. ${Object.values(TAREA).map((q) => `<b>${q.n}:</b> ${q.d}.`).join(' ')} V le cambia la tarea; mantenida, lo manda adonde mirás.</p>`; }
    const E = ESPECIAL[t]; return `<h2>${esc(E.n)}</h2><p class="rasgo"><b>Arma especial.</b> ${esc(E.d)} ${esc(E.como)}</p><p class="rasgo">Trae ${E.tiros} ${esc(E.unidad)} y no se recarga. Baja en un cajón con luz ámbar, cerca del frente de cada bando, y es del primero que la agarra. El que la lleva la suelta al caer.</p>`;
  },
  /** Cámara al cielo y el arma flotando en su lugar de la pantalla. */
  _armCuadro(raw) {
    const cam = this.ctx.camera, vc = this.ctx.viewCamera, W = this.war.weapons, vm = W.viewmodel, w = vm.weapons.get(this._armId), G = this.gira, O = vm.rigOverride; if (!w || !O) return;
    cam.position.set(0, 150, 0); cam.rotation.set(0.12, 0.6, 0, 'YXZ'); this.war._setFov(50); { const F = this._armF, d = 9, h = 2 * d * Math.tan((25 * Math.PI) / 180) * 1.12; F.quaternion.copy(cam.quaternion); F.position.set(0, 0, -d).applyQuaternion(cam.quaternion).add(cam.position); F.scale.set(h * (innerWidth / innerHeight), h, 1); }
    if ((G.v -= raw) < 0) G.y += Math.sin((this._armT = (this._armT ?? 0) + raw) * 0.5) * raw * 0.05;
    const r = this.$('arm').querySelector('.vit').getBoundingClientRect(), T = Math.tan((vc.fov * Math.PI) / 360), as = innerWidth / innerHeight, z0 = w.muzzle.z, cu = w.group.children.find((m) => m.visible && m.name.endsWith('.body')); if (cu && !cu.geometry.boundingBox) cu.geometry.computeBoundingBox(); const Bx = this.ar.x ? w.caja : null, z1 = cu ? cu.geometry.boundingBox.max.z * cu.scale.z + cu.position.z : 0.3, L = z1 - z0;
    let D = Math.max((L * 1.05) / (2 * T * as * (r.width / innerWidth)), (this._armId === 'pistol' ? 0.33 : 0.375) / (2 * T * (r.height / innerHeight)));
    { const F = this._armF; F.position.addScaledVector(_x.set(1, 0, 0).applyQuaternion(cam.quaternion), ((r.left + r.width / 2) / innerWidth - 0.5) * F.scale.x / 1.12).addScaledVector(_x.set(0, 1, 0).applyQuaternion(cam.quaternion), (0.5 - (r.top + r.height / 2) / innerHeight) * F.scale.y / 1.12); F.scale.multiplyScalar(1.9); }
    const nx = ((r.left + r.width / 2) / innerWidth) * 2 - 1, ny = 1 - ((r.top + r.height / 2) / innerHeight) * 2;
    O.quaternion.setFromEuler((this._armE ??= cam.rotation.clone()).set(G.x, G.y, 0, 'XYZ'));
    if (Bx) {                                       // lo del campo: por su caja entera, que hay alas, rotores y una hoja que va para arriba
      const c = Bx.getCenter(_c), m = Bx.getSize(_m).multiplyScalar(0.5), tw = T * as * (r.width / innerWidth) * 0.92, th = T * (r.height / innerHeight) * 0.92, para = this.ar.x === 'arma' && m.y > m.z * 1.2;
      if (para) O.quaternion.multiply(_q.setFromAxisAngle(_x.set(1, 0, 0), -Math.PI / 2)); O.position.copy(c).negate().applyQuaternion(O.quaternion);
      if (this.ar.x === 'dron') { const R = Math.hypot(m.x, m.z); D = 0.84 * Math.max((R * Math.hypot(1, tw)) / tw, (m.y * Math.cos(G.x) + R * Math.abs(Math.sin(G.x))) / th + R); O.position.x += nx * T * as * D; }      // gira sin cambiar de tamaño
      else { const px = O.position.x, h = para ? m.y : m.z, e = [-h, h].map((k) => _x.set(0, para ? k : 0, para ? 0 : k).applyQuaternion(O.quaternion).toArray()); let dx = nx * T * as * D; D = Math.max((h * 2.1) / (2 * tw), ((para ? m.x : m.y) * 3.4) / (2 * th), 0.375 / (2 * th));
        for (let i = 0; i < 4; i++) { const [a, b] = e.map((q) => (q[0] + dx) / (T * as * (D - q[2]))), an = (Math.abs(a - b) / 2) * (innerWidth / r.width); if (an > 0.86) D *= an / 0.86; dx += (nx - (a + b) / 2) * T * as * D; } O.position.x = px + dx; }
      O.position.y += ny * T * D; O.position.z -= D; return;
    }
    const B = cu?.geometry.boundingBox; O.position.set(0, this._armId === 'pistol' && B ? -(B.min.y + B.max.y) / 2 : this._armId === 'launcher' ? -0.05 : -0.02, -(z0 + z1) / 2).applyQuaternion(O.quaternion); O.position.y += ny * T * D;
    // la perspectiva agranda la punta que está cerca: se centra y se ajusta por lo que se ve, no por el largo
    const px = O.position.x, e = [z0, z1].map((z) => _x.set(0, 0, z).applyQuaternion(O.quaternion).add(O.position).toArray()); let dx = nx * T * as * D;
    for (let i = 0; i < 4; i++) { const [a, b] = e.map((q) => (q[0] + dx) / (T * as * (D - q[2]))), an = (Math.abs(a - b) / 2) * (innerWidth / r.width); if (an > 0.86) D *= an / 0.86; dx += (nx - (a + b) / 2) * T * as * D; }
    O.position.x = px + dx; O.position.z -= D;
  },
};
