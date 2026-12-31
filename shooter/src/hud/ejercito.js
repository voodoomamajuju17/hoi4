import { UNIDADES, OBRAS, TODO, PLAZAS, MIN_PLAZAS, MAX_PLAZAS, ARMADAS, COSTA, CON_NAVE, copia, cabe, cuantas, chance, bajas, enPalabras, refuerzos, ponPlazas, recorta, escala } from '../battle/ejercito.js';
import { FACCIONES, other } from '../facciones/index.js';
import { duenaDe } from '../facciones/capitales.js';
import { ESPECIAL, GENERALES, ORDEN, efecto, enSuma, generalesDe } from '../facciones/generales.js';
import { guarda } from './campana.js';
import { retratoGen } from './generales.js';
import { esc } from './util.js';

/** Armar ejércitos: la planilla de −/+ (batalla suelta y campaña), el pronóstico y el parte de bajas. Se mezcla con HudSystem. */
const POST = { atacar: 'Atacás', defender: 'Defendés', encuentro: 'Encuentro' };

/** Siluetas de cada unidad, para reconocerlas de un vistazo. */
const SIL = {
  inf: '<path d="M12 3a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 0 1 12 3zM8 21l1.3-6H8V9.8h8V15h-1.3l1.3 6h-2.6L12 15.6 10.6 21z"/>', mot: '<path d="M3 15v-4l3-1 2-4h7l3 4 3 1v4h-1.6a2.7 2.7 0 0 1-5.2 0H9.8a2.7 2.7 0 0 1-5.2 0z"/>',
  tan: '<path d="M7 7h7v1.4h8v1.8h-8V12H7zM3 13h18l-2.4 5H5.4z"/>', art: '<path d="M4 15.5 19.6 5.6l1.1 1.8L11 14.2a3.6 3.6 0 1 1-6.6 2.6L2 18.3l-.9-1.5z"/>',
  avi: '<path d="M12 2.5 13.3 9 22 13v2l-8.7-2-.5 5 2.6 2v1.2L12 20.3l-3.4.9V20l2.6-2-.5-5L2 15v-2l8.7-4z"/>', flo: '<path d="M11 4h2v3h3v4h5l-2.6 7H4.6L2.5 11H8V7h3z"/>',
  uni: '<path d="M12 2l2.2 4.3L19 5l-1.3 4.8L22 12l-4.3 2.2L19 19l-4.8-1.3L12 22l-2.2-4.3L5 19l1.3-4.8L2 12l4.3-2.2L5 5l4.8 1.3zM9.4 10.6l1 3.2h3.2l1-3.2-2.6 1.3z" fill-rule="evenodd"/>',
  bun: '<path d="M3 18v-7l3-3h12l3 3v7zm3-6v2h12v-2z" fill-rule="evenodd"/>', aa: '<path d="M8 13 14 3l1.7 1-4.9 8.4zM11.6 14 17.6 4l1.7 1-4.9 9zM5 14h14v3h-5l2 4H8l2-4H5z"/>',
};
export const silueta = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIL[k]}</svg>`;
/** Fila de siluetas con su cantidad: «▮3 ▮1 ▮2». */
export const tiraDe = (E) => { const L = Object.keys(TODO).filter((k) => E?.[k]); return L.length ? `<span class="tira">${L.map((k) => `<span title="${TODO[k].n}">${silueta(k)}<b>${E[k]}</b></span>`).join('')}</span>` : '<span class="tira na">nada</span>'; };
/** Botones − n +. `d` son los datos que vuelven en el clic. */
export const nombreU = (u, t) => (u === 'uni' && FACCIONES[t]?.bestia?.n) || TODO[u].n;
export const pasos = (d, n, menos, mas) => `<span class="pa" ${Object.entries(d).map(([k, v]) => `data-${k}="${v}"`).join(' ')}><button data-s="-1" ${menos ? '' : 'disabled'} aria-label="Menos">−</button><b>${n}</b><button data-s="1" ${mas ? '' : 'disabled'} aria-label="Más">+</button></span>`;
/** El deslizador del límite de unidades por ejército, y qué hacer cuando se suelta. */
export const limiteDe = (n, nota = '') => `<div class="sl lim"><h3>Unidades por ejército</h3><input type="range" min="${MIN_PLAZAS}" max="${MAX_PLAZAS}" step="1" value="${n}" style="--k:${(n - MIN_PLAZAS) / (MAX_PLAZAS - MIN_PLAZAS)}" data-plazas aria-label="Unidades por ejército"><span class="num">${n}</span>${nota ? `<small>${nota}</small>` : ''}</div>`;
export function oyeLimite(caja, fn) {
  const i = caja.querySelector('[data-plazas]'); if (!i) return; i.oninput = () => { i.nextElementSibling.textContent = i.value; i.style.setProperty('--k', (i.value - i.min) / (i.max - i.min)); }; i.onchange = (e) => { e.stopPropagation(); fn(+i.value); };
}
/** Qué tan pareja viene una batalla, en palabras. */
export const pronostico = (p) => (p > 0.8 ? 'muy a favor' : p > 0.6 ? 'a favor' : p >= 0.4 ? 'parejo' : p >= 0.2 ? 'en contra' : 'muy en contra');

/** Lo que cambia peleando en una capital: las armas fijas ya son las de la ciudad. */
const EN_CIUDAD = { art: '4 andanadas', bun: '20 refuerzos' };
export const HUDEJER = {
  _ejerInicio() {
    const g = guarda.lee('ej'), v = g && POST[g.post] && g.A && g.B; this.ej = v ? { on: !!g.on, max: ponPlazas(g.max), bes: g.bes !== false, post: g.post, A: copia(g.A), B: copia(g.B), gA: g.gA, gB: g.gB } : { on: true, max: MIN_PLAZAS, bes: true, post: ARMADAS[0][1], A: copia(ARMADAS[0][2]), B: copia(ARMADAS[0][3]) };
  },
  _ejerEventos() {
    this.$('bEjer').onclick = (e) => {
      const b = e.target.closest('button'), J = this.ej; if (!b) return; const D = b.dataset;
      if (D.lim) J.on = D.lim === '1'; else if (D.bes) J.bes = D.bes === '1'; else if (D.post) { J.post = D.post; } else if (D.arm) { const [, post, A, B] = ARMADAS[+D.arm]; Object.assign(J, { post, A: escala(A), B: escala(B) }); }
      else if (D.s) { const p = b.closest('.pa').dataset, E = J[p.l]; E[p.k] += +D.s; } else return;
      this._ejerVe(); this._resumen();
    };
    this.$('bEjer').onchange = (e) => { const l = e.target.dataset?.gen; if (!l) return; this.ej['g' + l] = e.target.value; this._ejerVe(); this._resumen(); };
  },
  /** El general elegido para cada lado en la batalla suelta: { id, n, ras }, o null. Van a nivel 3, sin rasgos. Los pueblos libres llevan a su caudillo. */
  _ejerGen(l, t) { const v = this.ej['g' + l]; if (FACCIONES[t].libre || v === '-') return null; return { id: GENERALES[v]?.f === t ? v : generalesDe(t)[0], n: 3, ras: [] }; },
  /** Qué hace el jugador: en una capital lo dice la dueña de la ciudad. */
  _post() { const M = this.sel.map; return M.startsWith('cap_') ? (duenaDe(M.slice(4)) === this.sel.team ? 'defender' : 'atacar') : this.ej.post; },
  _ejerVe() {
    const J = this.ej, S = this.sel, M = S.map, post = this._post(), toma = M.startsWith('cap_'), box = this.$('bEjer'), camp = this.modo !== 'suelta', fort = M === 'fortaleza'; box.hidden = camp || fort; if (box.hidden) return; J.max = ponPlazas(J.max);
    if (!COSTA.has(M)) J.A.flo = J.B.flo = 0; for (const l of ['A', 'B']) if (!cuantas(J[l])) J[l].inf = 1; 
    const d = post === 'defender' ? 'A' : post === 'atacar' ? 'B' : null, yo = FACCIONES[S.team], el = FACCIONES[S.rival] ?? FACCIONES[S.team === 'ASC' ? 'EFE' : 'ASC'], conB = [yo, el].filter((F) => F.bestia), tapa = { A: !yo.bestia, B: !el.bestia };
    // los pueblos libres no tienen unidad única
    for (const l of ['A', 'B']) if (tapa[l] && J[l].uni) { J[l].uni = 0; if (!cuantas(J[l])) J[l].inf = 1; } guarda.pone('ej', J);
    let h = `<header><h2>Ejércitos</h2><div class="seg"><button data-lim="0" aria-pressed="${!J.on}">Sin límite</button><button data-lim="1" aria-pressed="${J.on}">Contados</button></div></header>`;
    if (!J.on) h += `<p>Los vehículos vuelven siempre y los dos bandos tienen lo mismo.</p>${conB.length ? `<div class="op"><h3>Unidades únicas</h3><div class="seg"><button data-bes="1" aria-pressed="${J.bes !== false}">Con bestias</button><button data-bes="0" aria-pressed="${J.bes === false}">Sin bestias</button></div></div>${J.bes !== false ? `<p class="nota">${conB.length > 1 ? 'Entra una por bando' : 'Entra'}, con la batalla empezada.</p><dl class="bes">${conB.map((F) => `<dt style="color:${F.claro}">${F.bestia.n}</dt><dd>${F.bestia.uni}.</dd>`).join('')}</dl>` : ''}` : ''}`;
    else {
      const igual = (a, b) => Object.keys(TODO).every((k) => (a[k] ?? 0) === (b[k] ?? 0)), gA = this._ejerGen('A', S.team), gB = this._ejerGen('B', this._ejerRival()), con = (E, g) => (g ? { ...E, gen: g } : E), p = chance(con(J.A, gA), con(J.B, gB), M, d);
      h += `<p>Cada bando pelea con lo que lleva: lo que se rompe no vuelve.</p><div class="op"><h3>Armados</h3><div class="fi">${ARMADAS.map(([n, po, A, B], i) => (toma && po !== post) || ((B.flo || A.flo) && !COSTA.has(M)) || (A.uni && tapa.A) || (B.uni && tapa.B) ? '' : `<button data-arm="${i}" aria-pressed="${post === po && igual(J.A, escala(A)) && igual(J.B, escala(B))}">${n}</button>`).join('')}</div></div>
        ${limiteDe(J.max, J.max > 12 ? 'Más tropa, batallas más largas.' : '')}<div class="op"${toma ? ' hidden' : ''}><h3>Vos</h3><div class="seg">${Object.entries(POST).map(([k, n]) => `<button data-post="${k}" aria-pressed="${J.post === k}">${n}</button>`).join('')}</div></div>
        <div class="pla"><div class="ca"><span>Hasta ${PLAZAS} unidades${COSTA.has(M) ? '' : ', sin salida al mar'}</span><b style="color:${yo.claro}">Vos<small>${cuantas(J.A)} de ${PLAZAS}</small></b><b style="color:${el.claro}">Ellos<small>${cuantas(J.B)} de ${PLAZAS}</small></b></div>`;
      const jefe = (l, t, g) => (FACCIONES[t].libre ? '' : `<div class="jf">${g ? retratoGen(g.id) : '<u class="rgen na"></u>'}<div><label><span>${l === 'A' ? 'Tu general' : 'El de ellos'}</span><select data-gen="${l}"><option value="-">Sin general</option>${generalesDe(t).map((id) => `<option value="${id}"${g?.id === id ? ' selected' : ''}>${esc(GENERALES[id].n)}</option>`).join('')}</select></label>${g ? `<p><b>${esc(GENERALES[g.id].on)}.</b> ${ORDEN[GENERALES[g.id].o].d}.</p><p>${ESPECIAL[GENERALES[g.id].es].n}: ${enSuma(efecto(g, J[l], M, d === l)) || 'acá no suma nada'}.</p>` : ''}</div></div>`), jefes = jefe('A', S.team, gA) + jefe('B', this._ejerRival(), gB);
      const fila = (k, solo) => `<div class="fu"><span class="q">${silueta(k)}<b>${TODO[k].n}</b><small>${k === 'avi' && !CON_NAVE.has(M) ? '20 refuerzos y un avión, con otro de repuesto' : k === 'uni' ? `Entra con la batalla empezada. ${yo.bestia ? `Vos: ${yo.bestia.n}. ` : ''}${el.bestia ? `Ellos: ${el.bestia.n}` : ''}` : toma && EN_CIUDAD[k] ? EN_CIUDAD[k] : TODO[k].d}</small></span>${['A', 'B'].map((l) => (solo && solo !== l) || (k === 'uni' && tapa[l]) ? '<span></span>' : pasos({ l, k }, J[l][k], J[l][k] > 0 && (OBRAS[k] || cuantas(J[l]) > 1), cabe(J[l], k, M))).join('')}</div>`;
      h += Object.keys(UNIDADES).filter((k) => (k !== 'flo' || COSTA.has(M)) && (k !== 'uni' || conB.length)).map((k) => fila(k)).join('') + (d ? Object.keys(OBRAS).filter((k) => !toma || k !== 'aa').map((k) => fila(k, d)).join('') : '');
      h += `</div>${jefes ? `<div class="op jfs"><h3>Generales</h3>${jefes}</div>` : ''}<p class="nota">${this._ejerRef(d).join(' refuerzos contra ')}. Si peleás como uno más, viene ${pronostico(p)}: ${Math.round(p * 100)} % de ganar.</p>`;
    }
    box.innerHTML = h; oyeLimite(box, (n) => { J.max = ponPlazas(n); J.A = recorta(J.A); J.B = recorta(J.B); this._ejerVe(); this._resumen(); });
  },
  /** Los refuerzos de cada lado, con lo que suma su general. `d`: el lado que defiende. */
  _ejerRef(d) { const S = this.sel; return [['A', S.team], ['B', this._ejerRival()]].map(([l, t]) => { const g = this._ejerGen(l, t); return refuerzos(this.ej[l], d === l) + (g ? efecto(g, this.ej[l], S.map, d === l).ref : 0); }); },
  _ejerRival() { const S = this.sel; return S.rival === S.team || !FACCIONES[S.rival] ? (S.team === 'ASC' ? 'EFE' : 'ASC') : S.rival; },
  /** Condiciones para `war.start`, o null si es sin límite. */
  _ejerCond() {
    const J = this.ej, S = this.sel, post = this._post(); if (!J.on || S.map === 'fortaleza') return null; const r = this._ejerRival(), limpio = (E, obras, g) => { const q = copia(E); if (!obras) q.bun = q.aa = 0; if (g) q.gen = g; return q; };
    return { ejercito: { [S.team]: limpio(J.A, post === 'defender', this._ejerGen('A', S.team)), [r]: limpio(J.B, post === 'atacar', this._ejerGen('B', r)) }, defiende: post === 'defender' ? S.team : post === 'atacar' ? r : null, gracia: 60 };
  },
  /** Parte de bajas de la batalla suelta: qué se perdió y qué quedó de cada lado. */
  _ejerParte() {
    const W = this.war, yo = W.me.team, L = []; if (!W.ejer || this.enCamp || this.enMundo) return null;
    for (const t of [yo, other(yo)]) {
      const E = W.cond.ejercito[t], r = W.parteDe(t), q = bajas(E, r), p = {}; for (const k in UNIDADES) p[k] = (E[k] ?? 0) - q[k]; const mio = t === yo, n = cuantas(p);
      L.push({ b: mio ? n === 0 || r.gana : n > 0, t: n ? `${mio ? 'Perdiste' : 'Perdieron'} ${enPalabras(p)}` : mio ? 'No perdiste ninguna unidad' : 'No perdieron ninguna unidad' });
      if (cuantas(q)) L.push({ b: mio, t: `${mio ? 'Te queda' : 'Les queda'}${cuantas(q) > 1 ? 'n' : ''} ${enPalabras({ ...q, bun: 0, aa: 0 })}` });
      const J = W.caudillos?.[t]; if (J?.gen) L.push({ b: mio === J.vivo, t: J.vivo ? `${J.C.n} salió con vida` : `${J.C.n} cayó en el campo` });
    }
    return { L };
  },
};
