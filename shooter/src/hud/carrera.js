import * as R from '../carrera/reglas.js';
import { MISIONES, RUTA, DE_REVANCHA, YO, RIVAL } from '../carrera/misiones.js';
import { ARSENAL, CLASE_ARMAS, EQUIPO, MEJORAS, PIEZAS, piezasDe, nombreArma } from '../battle/arsenal.js';
import { CLASSES } from '../battle/war.js';
import { UNIDADES, MIN_PLAZAS, MAX_PLAZAS, cuantas } from '../battle/ejercito.js';
import { MAPS } from '../battle/maps.js';
import { CAPITALES } from '../battle/capitales/index.js';
import { GENERALES } from '../facciones/generales.js';
import { FACCIONES } from '../facciones/index.js';
import { nombreU, silueta, pasos } from './ejercito.js';
import { esc, guarda, mmss, plu } from './util.js';

/** Pantallas del Modo carrera: menú, ruta a Los Ángeles, misión, almacén, gente, legajo y finales. Las reglas están en carrera/. Se mezcla con HudSystem. */

export const ENTRADA = { camion: ['En la caja de un camión', 'Subir al camión'], blindado: ['Adentro de un blindado', 'Subir al blindado'], lancha: ['Por agua, en lancha', 'Subir a la lancha'], paracaidas: ['En paracaídas', 'Saltar'], nave: ['En una nave, a ras del piso', 'Subir a la nave'], columna: ['Arriba de un tanque, con la columna', 'Subir al tanque'], caza: ['En una technical, a toda máquina', 'Arrancar'], abordaje: ['Por la rampa, en marcha', 'Entrar'] };
const FINALES = {
  gano: ['Los Ángeles no tiene dueño', 'Empezaste con una pistola prestada y sesenta pesos. Terminaste arriba del Ayuntamiento, con la ciudad prendida abajo y Rosario Valenzuela pasándote una cantimplora. —Agua de los pozos de Mexicali —te dijo—. La primera que tomaste, ¿te acordás?'],
  visitas: ['Se terminó la paciencia', 'Cuatro veces te mandaron de vuelta. La cuarta no hubo revancha: Rosario le dio tu gente a otro y te dejó una pistola y sesenta pesos. Lo mismo con lo que habías llegado.'],
  revancha: ['Hasta acá llegaste', 'Perdiste la revancha y con ella la campaña. Los camiones volvieron al sur con las luces apagadas. En la frontera dicen que alguien, algún día, va a volver a intentarlo.'],
};

/* ------------------------------------------------------------- la ruta: el sur de California, a mano */
const LO = -119.75, LA = 35.32, KX = 196, KY = 236, X = (lon) => (lon - LO) * KX, Y = (lat) => (LA - lat) * KY, W = 1040, H = 846;
const COSTA = [[-121.8, 34.62], [-120.47, 34.45], [-119.7, 34.4], [-119.3, 34.27], [-119.12, 34.08], [-118.8, 34.0], [-118.52, 34.03], [-118.4, 33.86], [-118.43, 33.75], [-118.27, 33.7], [-118.17, 33.78], [-118.02, 33.68], [-117.88, 33.59], [-117.71, 33.46], [-117.4, 33.2], [-117.27, 32.88], [-117.25, 32.68], [-117.13, 32.62], [-117.1, 32.4], [-116.9, 32.2], [-116.62, 31.88], [-116.72, 31.7], [-116.45, 31.3], [-116.0, 30.4]];
const GOLFO = [[-114.9, 30.4], [-114.72, 31.1], [-114.82, 31.5], [-114.98, 31.74], [-114.8, 31.92], [-114.62, 31.78], [-114.4, 31.55], [-113.9, 31.4], [-113.2, 31.1], [-113.2, 30.4]];
const SALTON = [[-116.12, 33.52], [-115.95, 33.5], [-115.72, 33.3], [-115.6, 33.14], [-115.72, 33.08], [-115.95, 33.24], [-116.1, 33.4]];
const ISLAS = [[[-118.6, 33.48], [-118.42, 33.42], [-118.3, 33.33], [-118.42, 33.31], [-118.56, 33.42]], [[-118.58, 33.02], [-118.42, 32.86], [-118.36, 32.82], [-118.46, 32.92]]];
const SIERRA = [[-118.9, 34.62], [-118.45, 34.42], [-118.05, 34.32], [-117.75, 34.3], [-117.28, 34.22], [-116.95, 34.12], [-116.72, 33.82], [-116.6, 33.45], [-116.5, 33.05], [-116.4, 32.7], [-116.1, 32.35], [-115.85, 31.9]];
const LUGAR = { 7: [-118.43, 34.17], 8: [-118.2, 34.04], 2: [-115.52, 32.99], 4: [-117.46, 34.29], 5: [-117.62, 34.68], D: [-117.86, 33.87], B: [-114.92, 32.2] };
const ETI = { 1: ['start', 26, 6], 2: ['start', 26, 6], 3: ['end', -26, 14], 4: ['start', 26, 10], 5: ['end', -26, -2], 6: ['end', -26, 20], 7: ['end', -26, -4], 8: ['end', -26, 12], A: ['end', -22, 24], B: ['end', -20, 18], C: ['start', 22, 6], D: ['start', 22, 12] };
const donde = (k) => LUGAR[k] ?? MISIONES[k].px;
const curva = (L, cierra = true) => { const P = L.map(([a, b]) => [X(a), Y(b)]), m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; if (!cierra) { let d = `M${P[0].map((v) => v.toFixed(1)).join(' ')}`; for (let i = 1; i < P.length - 1; i++) d += `Q${P[i].map((v) => v.toFixed(1)).join(' ')} ${m(P[i], P[i + 1])}`; return d + `L${P.at(-1).map((v) => v.toFixed(1)).join(' ')}`; } let d = `M${m(P.at(-1), P[0])}`; P.forEach((p, i) => { d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m(p, P[(i + 1) % P.length])}`; }); return d + 'Z'; };
const TIERRA = curva(COSTA, false) + `L${X(-113.2)} ${Y(30.4)}L${X(-112)} ${Y(30.4)}L${X(-112)} ${Y(37)}L${X(-121.8)} ${Y(37)}Z`;
const plata = (n) => '$' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const FAMILIA = [['Pistolas', 'pistol', null], ['Fusiles', 'rifle', 'asalto'], ['Subfusiles', 'smg', 'antitanque'], ['Ametralladoras', 'lmg', 'apoyo'], ['Precisión', 'sniper', 'tirador'], ['Lanzacohetes', 'launcher', null]];
const PEST = [['mision', 'Misión'], ['almacen', 'Almacén'], ['gente', 'Tu gente'], ['legajo', 'Legajo']];

export const HUDCARRERA = {
  _carInicio() { this.C = R.sanear(guarda.lee('angeles')); const m = guarda.lee('modo'); this.modo = m === 'camp' ? 'carrera' : m ?? (this.C ? 'carrera' : 'mundo'); this.enCarrera = false; this.hojaC = 'mision'; },
  _carGuarda() { guarda.pone('angeles', this.C); },

  _carDom() {
    return `<section id="camp" class="scr"><header class="barra gu"><div class="yo"></div><div class="mt"></div><div class="rec"></div><button class="ib" id="cMenu">Menú</button></header>
      <div class="esc"><div class="mapa"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-label="La ruta a Los Ángeles"></svg></div>
      <aside class="hoja"><nav class="pes" id="cPes" role="tablist"></nav><div class="cu"></div><div class="row pie"><button class="btn" id="cGo"></button></div></aside></div></section>`;
  },
  _carEventos() {
    this.$('cMenu').onclick = () => this.show('menu'); this.$('cGo').onclick = () => this._carSale();
    this.$('cPes').onclick = (e) => { const h = e.target.closest('button')?.dataset.h; if (h) { this.hojaC = h; this._carVe(); this.$('camp').querySelector('.cu').scrollTop = 0; } };
    this.$('camp').querySelector('.cu').onclick = (e) => this._carToca(e); this.$('camp').querySelector('.cu').oninput = (e) => { if (e.target.id === 'cPz') { R.ponLimite(this.C, +e.target.value); this._carGuarda(); this._carVe(); } };
  },

  /* ------------------------------------------------------------- menú */

  _menuCar() {
    const c = this.modo === 'carrera', C = this.C, viva = c && C; this.$('mCamp').setAttribute('aria-pressed', c); this.$('mSuelta').setAttribute('aria-pressed', this.modo === 'suelta');
    this.$('bFrente').hidden = this.modo !== 'suelta'; this.$('bCamp').hidden = !c; this.$('nueva').hidden = !viva; this.$('play').textContent = !c ? 'Ir al frente' : !C ? 'Alistarse' : C.fin ? 'Ver cómo terminó' : 'Seguir la carrera'; if (!c) return;
    this.$('bCamp').innerHTML = !C ? '<h2>De recluta a comandante</h2><ol class="pasos"><li><b>Empezás con sesenta pesos.</b> Alcanza para una pistola y unas balas. Vas donde te dicen y hacés lo que te piden.</li><li><b>Ocho misiones hasta Los Ángeles.</b> Cobrás, comprás, juntás armas del piso y en cada ascenso te toca más gente a cargo.</li><li><b>Si perdés, hay revancha.</b> Ganala y seguís de largo; perdela y se terminó. A la misma revancha se va tres veces como mucho.</li><li><b>Al final el ejército es tuyo:</b> lo armás, lo equipás y tomás la ciudad.</li></ol>'
      : `<div class="res"><div class="qn">${FACCIONES[YO].icono}<b>${R.grado(C).n}</b></div><div class="nums"><div><b>${C.nivel}</b>de 8 niveles</div><div><b>${plata(C.plata)}</b>en el bolsillo</div><div><b>${C.tot.bajas}</b>${C.tot.bajas === 1 ? 'baja' : 'bajas'}</div></div><p>${C.fin ? `<b>${FINALES[C.fin.gana ? 'gano' : C.fin.por][0]}.</b>` : `<b>${C.rev ? 'Revancha: ' : 'Sigue: '}${R.mision(C).n}.</b> ${R.mision(C).lugar}.`}</p></div>`;
  },
  _modo(m) { this.modo = m; guarda.pone('modo', m); this._seguro = false; this.$('nueva').textContent = m === 'mundo' ? 'Guerra nueva' : 'Carrera nueva'; this._ponLimite('menu'); this._menuSync(); },
  _carNueva() {
    if (this.C && !this.C.fin && !this._seguro) { this._seguro = true; this.$('nueva').textContent = 'Se borra la actual. ¿Seguro?'; return; }
    this._seguro = false; this.C = this._res = null; guarda.pone('angeles', null); this.$('nueva').textContent = 'Carrera nueva'; this._menuSync();
  },
  _carEntra() { const S = this.sel; if (!this.C) { this.C = R.nueva({ skill: S.skill, size: S.size }); this.hojaC = 'mision'; this._asc = null; this._carGuarda(); } this.show('camp'); },

  /* ------------------------------------------------------------- pantalla */

  _carVe() {
    const C = this.C, G = R.grado(C), M = R.mision(C), n = C.nivel; this._viste(YO); this.war.paused = true; if (C.fin) this.hojaC = this.hojaC === 'legajo' ? 'legajo' : 'mision'; if (this.hojaC === 'gente' && n < 3) this.hojaC = 'mision';
    const bar = this.$('camp').querySelector('.barra'), r = DE_REVANCHA[n], q = R.TOPE_REV - C.visitas[r];
    bar.children[0].innerHTML = `${FACCIONES[YO].icono}<div><b>${G.n}</b><span>${C.fin ? 'Fin de la campaña' : C.rev ? `Revancha ${C.rev}` : `Nivel ${n} de 8`}</span></div>`;
    bar.children[1].innerHTML = `<div class="gra">${R.GRADOS.map((g, i) => `<i class="${i < n - 1 ? 'si' : i === n - 1 ? 'yo' : ''}" title="${g.n}"></i>`).join('')}</div>`;
    bar.children[2].innerHTML = `${C.fin ? '' : `<div title="Revanchas que te quedan en este tramo"><b>${q}</b><small>${q === 1 ? 'revancha' : 'revanchas'}</small></div>`}<div title="Lo que tenés para gastar"><b>${plata(C.plata)}</b></div>`;
    this.$('cPes').innerHTML = PEST.filter(([k]) => (k !== 'gente' || n >= 3) && (!C.fin || k === 'mision' || k === 'legajo')).map(([k, t]) => `<button role="tab" data-h="${k}" aria-selected="${this.hojaC === k}">${k === 'mision' && C.fin ? 'Final' : t}</button>`).join('');
    this._carMapa(C); const cu = this.$('camp').querySelector('.cu'), y = cu.scrollTop, go = this.$('cGo');
    cu.innerHTML = this.hojaC === 'almacen' ? this._carAlmacen(C) : this.hojaC === 'gente' ? this._carGente(C) : this.hojaC === 'legajo' ? this._carLegajo(C) : C.fin ? this._carFinal(C) : this._carMision(C, M); cu.scrollTop = y;
    cu.querySelectorAll('input[type=range]').forEach((i) => i.style.setProperty('--k', (i.value - i.min) / (i.max - i.min)));
    go.textContent = C.fin ? 'Carrera nueva' : ENTRADA[M.entrada.tipo][1]; const sin = !C.fin && M.arma && R.puedeG(C, 'ejercito') && !cuantas(C.ejercito); go.disabled = sin; go.title = sin ? 'No armaste tu ejército' : '';
  },

  _carMapa(C) {
    const svg = this.$('camp').querySelector('.mapa>svg'), F = FACCIONES, n = C.nivel, ya = (k) => k < n || !!C.fin?.gana; let h = `<defs><clipPath id="ct"><path d="${TIERRA}"/></clipPath><radialGradient id="cn"><stop offset="0" stop-color="${F[YO].acento}" stop-opacity=".5"/><stop offset="1" stop-color="${F[YO].acento}" stop-opacity="0"/></radialGradient><radialGradient id="ce"><stop offset="0" stop-color="${F[RIVAL].hud}" stop-opacity=".5"/><stop offset="1" stop-color="${F[RIVAL].hud}" stop-opacity="0"/></radialGradient></defs><rect x="-1400" y="-900" width="4000" height="2800" fill="#12222a"/>`;
    for (const [w, o] of [[34, 0.14], [18, 0.18], [7, 0.28]]) h += `<path d="${TIERRA}" fill="none" stroke="#5f8790" stroke-width="${w}" opacity="${o}"/>`;
    h += `<path d="${TIERRA}" fill="#4a4331" stroke="#a4977a" stroke-width="1.6"/><path d="M${X(-112)} ${Y(30.4)}V${Y(37)}H${2600}V${Y(30.4)}Z" fill="#4a4331"/>`;
    h += `<g clip-path="url(#ct)">${RUTA.map((k) => { const [a, b] = donde(k); return `<circle cx="${X(a)}" cy="${Y(b)}" r="${ya(k) ? 150 : 120}" fill="url(#${ya(k) ? 'cn' : 'ce'})"/>`; }).join('')}<path d="${curva(SIERRA, false)}" fill="none" stroke="#2f2b20" stroke-width="40" opacity=".5" stroke-linejoin="round"/><path d="${curva(SIERRA, false)}" fill="none" stroke="#6d6147" stroke-width="22" opacity=".45" stroke-dasharray="3 9"/></g>`;
    h += `<g fill="#1a3038" stroke="#8fa9a8" stroke-width="1.3"><path d="${curva(GOLFO)}"/><path d="${curva(SALTON)}"/></g><g fill="#4a4331" stroke="#a4977a" stroke-width="1.2">${ISLAS.map((i) => `<path d="${curva(i)}"/>`).join('')}</g>`;
    h += `<path d="M${X(-117.13)} ${Y(32.535)}L${X(-114.72)} ${Y(32.72)}L${X(-114.81)} ${Y(32.49)}L${X(-111.5)} ${Y(31.5)}" fill="none" stroke="#e9dcc3" stroke-width="1.6" stroke-dasharray="9 6" opacity=".5"/>`;
    h += `<g class="mar"><text x="${X(-119.35)}" y="${Y(33.05)}">Océano Pacífico</text></g><g class="tie"><text x="${X(-116.7)}" y="${Y(34.62)}">Mojave</text><text x="${X(-116.1)}" y="${Y(31.95)}">Baja California</text></g>`;
    // la ruta: lo andado va lleno; lo que falta, a rayas
    const tramo = (a, b, cl) => { const [p, q] = [donde(a), donde(b)], x0 = X(p[0]), y0 = Y(p[1]), x1 = X(q[0]), y1 = Y(q[1]), dx = x1 - x0, dy = y1 - y0; return `<path class="${cl}" d="M${x0} ${y0}Q${(x0 + x1) / 2 - dy * 0.12} ${(y0 + y1) / 2 + dx * 0.12} ${x1} ${y1}"/>`; };
    h += `<g class="ru">${RUTA.slice(1).map((k) => tramo(k - 1, k, ya(k - 1) || k <= n ? 'si' : '')).join('')}${Object.keys(C.visitas).filter((k) => C.visitas[k]).map((k) => { const v = RUTA.filter((q) => DE_REVANCHA[q] === k); return tramo(k === C.rev ? n : v[0], k, 're'); }).join('')}</g>`;
    for (const k of [...RUTA, ...Object.keys(C.visitas)]) {
      const M = MISIONES[k], [a, b] = donde(k), x = X(a), y = Y(b), rev = isNaN(k), on = !C.fin && R.clave(C) == k, hecho = !rev && ya(+k), [an, dx, dy] = ETI[k], rr = rev ? 12 : 17, gris = rev ? !C.visitas[k] : +k > n;
      h += `<g class="no2${gris ? ' gr' : ''}${on ? ' on' : ''}">${on ? `<circle class="am" cx="${x}" cy="${y}" r="${rr + 8}" fill="none" stroke="${F[YO].acento}" stroke-width="3"/>` : ''}<circle cx="${x}" cy="${y}" r="${rr}" fill="${hecho ? F[YO].acento : on ? '#fff' : rev ? '#3a3527' : F[RIVAL].color}" stroke="#141a1a" stroke-width="2.5"/><text class="un" x="${x}" y="${y + 7}" text-anchor="middle" ${rev && !on ? 'style="fill:#e9dcc3"' : hecho || on ? '' : 'style="fill:#fff"'}>${k}</text>`;
      if (!rev || C.visitas[k]) h += `<text class="n" x="${x + dx}" y="${y + dy}" text-anchor="${an}">${rev ? `Revancha ${k}` : k === 8 ? 'Los Ángeles' : esc(M.lugar.split(',')[0])}</text>`; h += '</g>';
    }
    svg.innerHTML = h;
  },

  /* --------------------------------------------------------------- hojas */

  _carMision(C, M) {
    const O = R.encargos(C), r = DE_REVANCHA[C.nivel], q = R.TOPE_REV - C.visitas[r], A = this._asc, F = M.caza ? ['Alcanzarla y limpiar la escolta', 'Volar las torretas de un costado', 'Abordarla en marcha', 'Poner la bomba y salir'] : M.toma ? ['El viaducto y la estación', 'El centro de la ciudad', 'El Ayuntamiento, y las cuatro antenas'] : M.pasos.map((p) => this._carOrden(M, p));
    return `${A ? `<div class="asc"><b>Ascendiste a ${A.n}</b><span>${A.d}</span></div>` : ''}<div><h2 class="gr">${esc(M.n)}</h2><p class="nota">${esc(M.lugar)}, ${M.hora}</p></div>
      <div class="dice"><img src="arte/cau_son.webp" alt=""><p>${esc(M.parte)}</p></div>
      ${C.armas.length ? '' : `<button class="co av0" data-a="ir" data-i="almacen"><b>No tenés arma</b><i>${plata(C.plata)}</i><span>En el almacén te alcanza para una pistola y unas balas. Si salís sin nada, Rosario te presta la suya.</span></button>`}<h3>Órdenes</h3><ol class="ords">${F.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <h3>Cómo entrás</h3><p>${ENTRADA[M.entrada.tipo][0]}.${M.tk && M.casa === 'nosotros' ? ` Son ${M.tk[0]} y no hay refuerzos.` : ''}</p>
      <h3>Te pagan <b>${plata(M.paga)}</b></h3><ul class="enca">${O.map((o) => `<li><span>${esc(o.texto)}</span><b>${plata(o.plata)}</b></li>`).join('')}</ul>
      <p class="nota">${C.rev ? `Si ganás, seguís de largo${C.nivel < 8 ? ` al nivel ${C.nivel + 1}` : ' a Los Ángeles'}. Si perdés, se termina la campaña.` : q > 0 ? `Si perdés, te toca la revancha ${r}, en ${esc(MISIONES[r].lugar.split(',')[0])}. Podés ir ${q === 1 ? 'una vez más' : `${q} veces más`}.` : 'No te quedan revanchas: si perdés, se termina la campaña.'}</p>`;
  },
  _carOrden(M, p) {
    const id = (f) => { const x = [...MAPS, ...CAPITALES].find((q) => q.id === M.mapa)?.flags.find((q) => q.id === f); return x ? M.nombres?.[x.name] ?? x.name : f; }, L = p.l ?? (p.flags ?? []).map(id).join(' y ');
    return p.tipo === 'tomar' ? `Tomar ${L}` : p.tipo === 'aguantar' ? `Aguantar ${L}, ${mmss(p.seg)}` : p.tipo === 'volar' ? `Volar ${p.n} ${p.que === 'aa' ? 'antiaéreos' : 'cañones'}` : p.tipo === 'romper' ? (p.n === 1 ? 'Romper la patrulla motorizada' : `Romper ${p.n} tanques`) : `Bajar al general ${GENERALES[M.ej[1].gen]?.n.split(' ').at(-1) ?? 'enemigo'}`;
  },

  _carAlmacen(C) {
    const slot = (k, tit) => {
      const a = R.arma(C, k), L = C.armas.map((x, i) => [x, i]).filter(([x]) => R.mano(x.id) === k), b = a && ARSENAL[a.id].base, n = b ? C.balas[b] ?? 0 : 0, cu = b ? R.cupo(C, b) : 0, p = b && R.precio(C, 'bala', b), lz = b === 'launcher';
      return `<div class="sl2"><h3>${tit}</h3>${L.length ? `<div class="chs">${L.map(([x, i]) => `<button data-a="llevar" data-k="${k}" data-i="${i}" aria-pressed="${C.lleva[k] === i}" class="${C.lleva[k] === i ? 'pu' : ''}">${esc(nombreArma(x.de, x.id))}</button>`).join('')}</div>` : `<p class="nota">${k === 'p' ? 'Nada. Comprá una o sacásela al primero que caiga.' : 'Nada.'}</p>`}
        ${a ? `<div class="bal"><div><b class="num ${n < R.cargador(C, b) ? 'mal' : ''}">${n}</b><small>de ${cu} ${lz ? 'cohetes' : 'balas'}</small><span class="b"><i style="width:${Math.min(100, (n / cu) * 100)}%"></i></span></div><button class="ib" data-a="bala" data-i="${b}" ${p == null || C.plata < p ? 'disabled' : ''}>${p == null ? 'Lleno' : `${lz ? 'Un cohete' : 'Un cargador'} ${plata(p)}`}</button>${p == null ? '' : `<button class="ib" data-a="llena" data-i="${b}" ${C.plata < p ? 'disabled' : ''}>Llenar</button>`}</div>${this._carPiezas(C, a)}${C.armas.length > 1 ? `<button class="lk" data-a="vender" data-i="${C.lleva[k]}">Vender por ${plata(R.usada(a))}</button>` : ''}` : ''}</div>`;
    };
    const arma = (id) => { const p = R.precio(C, 'arma', id), nv = R.desde(id), ya = C.armas.some((a) => a.id === id && a.de === YO); if (ya) return ''; return `<button class="co" data-a="arma" data-i="${id}" ${p == null || C.plata < p ? 'disabled' : ''}><b>${esc(nombreArma(YO, id))}</b><i>${nv > C.nivel ? `nivel ${nv}` : plata(R.PRECIO[id])}</i><span>${esc(ARSENAL[id].d)}</span></button>`; };
    const cosas = (T, D, que, eq) => Object.keys(T).filter((k) => T[k].nv <= C.nivel).map((k) => { const p = R.precio(C, que, k), n = que === 'cosa' ? C.cosas[k] ?? 0 : C.prendas.includes(k), x = D[k] ?? T[k], tiene = que === 'cosa' ? n > 0 : n, on = k !== 'humo' && C.lleva[eq] === k && tiene; return `<div class="co${on ? ' si' : ''}"><b>${esc(x.n)}</b><i>${que === 'cosa' ? `${n} de ${T[k].max}` : n ? '' : plata(T[k].p)}</i><span>${esc(que === 'cosa' ? x.d.replace(/^(Dos|Tres|Una)\. /, '') : x.d)}</span><div class="row">${p != null ? `<button class="ib" data-a="${que}" data-i="${k}" ${C.plata < p ? 'disabled' : ''}>Comprar ${plata(p)}</button>` : ''}${tiene && k !== 'humo' ? `<button class="ib" data-a="llevar" data-k="${eq}" data-i="${k}" ${on ? 'disabled' : ''}>${on ? 'La llevás' : 'Llevar'}</button>` : ''}</div></div>`; }).join('');
    const P = R.arma(C, 'p'), cls = P ? Object.keys(CLASE_ARMAS).find((c) => CLASE_ARMAS[c].p.includes(P.id)) : 'asalto';
    return `<div class="man">${slot('p', 'Arma larga')}${slot('s', 'Segunda arma')}</div><p class="nota"><b>${CLASSES[cls].name}.</b> Con ${P ? 'esa arma' : 'una pistola'} salís como ${CLASSES[cls].name.toLowerCase()}. ${CLASSES[cls].ability}: ${CLASSES[cls].abilityText[0].toLowerCase() + CLASSES[cls].abilityText.slice(1)}</p>
      ${FAMILIA.map(([t, b, c]) => { const L = Object.keys(ARSENAL).filter((id) => ARSENAL[id].base === b).map(arma).join(''); return L ? `<h3>${t}${c ? `<small>${CLASSES[c].name}</small>` : ''}</h3><div class="cos">${L}</div>` : ''; }).join('')}
      <h3>Granadas y equipo<small>Se lleva un tipo por vez</small></h3><div class="cos">${cosas(R.COSAS, EQUIPO, 'cosa', 'eq')}</div>
      <h3>Encima<small>Se lleva una por vez</small></h3><div class="cos">${cosas(R.PRENDAS, MEJORAS, 'prenda', 'mej')}</div>`;
  },
  _carPiezas(C, a) {
    const L = piezasDe(a.id), ab = this._pzAb === a.id; if (!L.length) return ''; const pu = Object.values(C.pz[a.id] ?? {}); if (!ab) return `<button class="lk" data-a="pzab" data-i="${a.id}">Accesorios${pu.length ? `: ${pu.map((p) => PIEZAS[p].n.toLowerCase()).join(', ')}` : ''}</button>`;
    return `<div class="pzs">${L.map(({ id }) => { const on = pu.includes(id), mia = R.tienePieza(C, a.id, id), p = R.precio(C, 'pieza', `${a.id}/${id}`); return `<button data-a="pieza" data-i="${a.id}/${id}" aria-pressed="${on}" title="${esc(PIEZAS[id].d)}" ${!on && !mia && C.plata < p ? 'disabled' : ''}>${esc(PIEZAS[id].n)}<small>${on ? 'puesta' : mia ? 'la tenés' : plata(p)}</small></button>`; }).join('')}</div>`;
  },

  _carGente(C) {
    const cos = (T, que) => Object.keys(T).map((k) => { const x = T[k], p = R.precio(C, que, k), on = C[que].includes(k); return `<button class="co" data-a="${que}" data-i="${k}" aria-pressed="${on}" ${!on && (p == null || C.plata < p) ? 'disabled' : ''}><b>${x.n}</b><i>${on ? 'listo' : x.nv > C.nivel ? `nivel ${x.nv}` : plata(x.p)}</i><span>${x.d}</span></button>`; }).join('');
    let h = `<h2 class="gr">Tu gente</h2><h3>Escuadrón<small>Con Z les das órdenes</small></h3><div class="ros">${C.esc.map((e, i) => `<div><b>${esc(e.n)}</b><em>${plu(e.b, 'baja', 'bajas')}</em><span>${CLASSES[['asalto', 'apoyo', 'antitanque'][i]].name}</span></div>`).join('')}</div>${C.nivel >= 4 ? `<div class="cos">${cos(R.GRUPO, 'grupo')}</div>` : '<p class="nota">Cuando seas sargento vas a poder equiparlos.</p>'}`;
    if (!R.puedeG(C, 'ejercito')) return h + (C.nivel >= 5 ? '<h3>El resto</h3><p>Con M abrís el mapa de mando y movés a los demás escuadrones y a los vehículos.</p>' : '');
    const E = C.ejercito, L = R.limite(C), mx = C.nivel >= 8 ? MAX_PLAZAS : 12, usa = R.gasta(E), hay = R.puntos(L), M = R.mision(C);
    h += `<h3>Ejército<small>${M.arma ? 'Con esto salís' : 'Esta misión viene con su propia gente'}</small></h3><div class="sl lim"><h3>Unidades</h3><input type="range" id="cPz" min="${MIN_PLAZAS}" max="${mx}" step="1" value="${L}" aria-label="Límite de unidades"><span class="num">${cuantas(E)} de ${L}</span><small>Ellos también traen más: cuanto más grande, más larga la batalla.</small></div>
      <div class="pla uno"><div class="ca"><span>${usa} de ${hay} de fuerza</span><b></b></div>${Object.keys(UNIDADES).filter((u) => u !== 'uni').map((u) => `<div class="fu"><span class="q">${silueta(u)}<b>${nombreU(u, YO)}</b><small>${esc(UNIDADES[u].d)}. Vale ${R.VALE[u]}</small></span>${pasos({ u }, E[u] ?? 0, R.puedeU(C, u, -1), R.puedeU(C, u, 1))}</div>`).join('')}</div>
      <h3>Equipo para todos</h3><div class="cos">${cos(R.TROPA, 'tropa')}</div>`; return h;
  },

  _carLegajo(C) {
    const T = C.tot, I = R.INSIGNIAS;
    return `<h2 class="gr">Legajo</h2><dl><dt>Misiones</dt><dd>${T.batallas}</dd><dt>Ganadas</dt><dd>${T.ganadas}</dd><dt>Bajas</dt><dd>${T.bajas}</dd><dt>Veces que te bajaron</dt><dd>${T.muertes}</dd><dt>Cañones volados por vos</dt><dd>${T.volo}</dd><dt>Heridos levantados</dt><dd>${T.levantados}</dd><dt>Plata que juntaste</dt><dd>${plata(T.plata)}</dd><dt>Tiempo de combate</dt><dd>${Math.round(T.tiempo / 60)} min</dd></dl>
      <h3>Insignias</h3><ul class="ins">${Object.keys(I).map((k) => `<li class="${C.insignias.includes(k) ? 'si' : ''}"><b>${I[k].n}</b><span>${I[k].d}</span></li>`).join('')}</ul>
      ${C.hist.length ? `<h3>Lo que hiciste</h3><ul class="po">${C.hist.map((x) => `<li class="${x.gana ? 'si' : 'no'}">${esc(MISIONES[x.id].n)}<small>${plu(x.bajas, 'baja', 'bajas')}, ${plata(x.plata)}</small></li>`).join('')}</ul>` : ''}
      <h3>Grados</h3><ul class="gdo">${R.GRADOS.map((g, i) => `<li class="${i < C.nivel ? 'si' : ''}"><b>${g.n}</b><span>${g.d}</span></li>`).join('')}</ul>`;
  },
  _carFinal(C) { const k = C.fin.gana ? 'gano' : C.fin.por, F = FINALES[k]; return `<h2 class="gr">${F[0]}</h2><div class="dice"><img src="arte/cau_son.webp" alt=""><p>${F[1]}</p></div><div class="nums"><div><b>${C.tot.ganadas}</b>${C.tot.ganadas === 1 ? 'ganada' : 'ganadas'}</div><div><b>${C.tot.bajas}</b>bajas</div><div><b>${plata(C.tot.plata)}</b>juntaste</div></div><p class="nota">Llegaste a ${R.grado(C).n.toLowerCase()}, con ${plu(C.insignias.length, 'insignia', 'insignias')}. En el legajo está todo.</p>`; },

  /** Un solo manejador para todos los botones de la hoja. */
  _carToca(e) {
    const b = e.target.closest('button'), C = this.C; if (!b || b.disabled) return; const pa = b.closest('.pa'), { a, i, k } = b.dataset; let ok = false;
    if (pa) ok = !!b.dataset.s && R.ponU(C, pa.dataset.u, +b.dataset.s); else if (a === 'llevar') { R.llevar(C, k, k === 'p' || k === 's' ? +i : i); ok = true; } else if (a === 'vender') ok = R.vender(C, +i);
    else if (a === 'ir') { this.hojaC = i; ok = true; } else if (a === 'pzab') { this._pzAb = i; ok = true; } else if (a === 'llena') { while (R.comprar(C, 'bala', i)) ok = true; } else if (a) ok = R.comprar(C, a, i);
    if (ok) { this._carGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._carVe(); }
  },

  /* --------------------------------------------------- salir y volver */

  _carSale() {
    const C = this.C; if (C.fin) { this.C = null; guarda.pone('angeles', null); this.war.paused = false; this.show('menu'); return; }
    this._asc = null; this._prestada = R.presta(C); this._carGuarda(); const M = R.mision(C), o = R.condiciones(C); this.enCarrera = true; this._mFija = this._mRotos = this._mBomba = this._mTorre = 0; this._cazaR = null;
    this._arranca(o, M.n, M.lugar);
  },
  /** Lo que pasó en la batalla, en el formato de las reglas. */
  _carR(o) {
    const W = this.war, me = W.me, S = W.mis ?? {}, E = W.cond?.equipo, Z = this._cazaR; if (o && E && me.alive && !W.caza) W._guardaBalas();
    return { gana: o?.winner === me.team, bajas: me.kills + (Z?.bajas ?? 0), muertes: me.deaths + (Z?.muertes ?? 0), capturas: me.caps ?? 0, levantados: me.levanto ?? 0, volo: S.mias ?? 0, revisados: S.revisados ?? 0, plata: S.plata ?? 0, vehiculos: this._mRotos ?? 0, fija: this._mFija ?? 0, torretas: this._mTorre ?? 0, bomba: this._mBomba ?? 0, tiempo: W.time + (Z?.tiempo ?? 0), equipo: E, esc: W.esc?.members.map((m) => m.kills) ?? [] };
  },
  /** Los encargos avisan apenas se cumplen. */
  _carPaso(raw) {
    if (!this.enCarrera || this.attract || !this.war.cond || (this._obT = (this._obT ?? 0) - raw) > 0) return; this._obT = 0.5; const O = (this._enc = R.encargos(this.C, this._carR()));
    for (const o of O) if (o.hecho && !o.max && !this._obH?.has(o.id)) { (this._obH ??= new Set()).add(o.id); this.note({ text: `Encargo cumplido: ${o.texto[0].toLowerCase() + o.texto.slice(1)}`, pts: `+$${o.plata}` }); }
  },
  _carFin(o) { const r = R.resultado(this.C, this._carR(o)); this._asc = r.asciende; this.hojaC = 'mision'; this._carGuarda(); this.enCarrera = false; return { ...r, carrera: true, L: [...r.L, r.asciende ? { b: 1, t: `Ascendés a ${r.asciende.n}` } : r.sigue === 'revancha' ? { b: 0, t: `Te toca la revancha ${this.C.rev}: ${MISIONES[this.C.rev].n}` } : r.sigue === 'fin' ? { b: 0, t: 'Se terminó la campaña' } : r.sigue === 'vuelve' ? { b: 1, t: 'Los Ángeles te espera otra vez' } : { b: 1, t: 'Los Ángeles es nuestra' }] }; },
};

