import { FACCIONES, El, de, plural } from '../facciones/index.js';
import { TIERRAS } from '../facciones/caudillos.js';
import { ANA, CAMBIOS, DATO, DEPOSITO, EDIFICIOS, ENCLAVES, F, HOLGADO, MISIL, PROYECTOS, RAMAS, RECURSO, REGION, REGIONES, TIEMPOS, animo, blancos, cambiar, conEnclave, costo, costoProyecto, cuentas, decidir, demoler, deRama, dueño, edificados, escena, lugares, misil, pedir, proyecto, puedeCambiar, puedeReclutar, suyos, tasa, tiempoDe, trabaMisil, trabaObra, trabaProyecto } from '../mundo/reglas.js';
import { cuantas, enPalabras } from '../battle/ejercito.js';
import { corto } from './menu.js';
import { esc, may, pc, plu } from './util.js';

/** Las hojas de gobierno de la guerra mundial: economía, proyectos, regiones y sucesos; y lo que un territorio tiene de propio. Se mezcla con HUDMUNDO. */
const IC = ['<path d="M3 21V10l6 4v-4l6 4V4h5v17z"/>', '<path d="M12 4a3.4 3.4 0 1 1 0 6.8A3.4 3.4 0 0 1 12 4zM5 21c0-5 3-8 7-8s7 3 7 8z"/>', '<path d="M12 3c4 5.5 6 8 6 11.5a6 6 0 0 1-12 0C6 11 8 8.5 12 3z"/>'];
export const ico = (i) => `<svg class="rc r${i}" viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>`;
export const cuesta = (c) => c.map((n, i) => (n ? `<span title="${RECURSO[i]}">${ico(i)}${n}</span>` : '')).join('');
const color = (t, k) => FACCIONES[t === ANA ? TIERRAS[k].p : t].color;
const signo = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');
export const premio = (c) => c.map((n, i) => (n ? `<span title="${RECURSO[i]}">${ico(i)}${signo(n)}</span>` : '')).join('');
/** Nombres de una facción para los sucesos: «la Unión» en medio de la frase, «La Unión» al empezar. */
const nom = (t) => ({ pais: FACCIONES[t].pais, quien: El(t) });
export const HOJAS = { sit: 'Situación', eco: 'Economía', gen: 'Generales', pro: 'Proyectos', reg: 'Regiones' };

export const GOBIERNO = {
  _muPestañas() { const G = this.G, H = this.mu.hoja ?? 'sit', av = { sit: !!G.suceso, gen: this._muJefesAviso(G), pro: G.F[G.yo].inv !== G.turno && Object.keys(PROYECTOS).some((p) => !trabaProyecto(G, p)) }; return `<div class="pes" role="tablist">${Object.entries(HOJAS).map(([k, n]) => `<button role="tab" data-hoja="${k}" aria-selected="${H === k}" class="${av[k] ? 'pun' : ''}">${n}</button>`).join('')}</div>`; },

  /* ---------------------------------------------------------- economía */

  _muEconomia(G) {
    const yo = G.yo, C = cuentas(G), X = G.F[yo], T = tasa(G), S = suyos(G, yo), n = S.length, di = { tierras: (x) => `${plu(n, 'territorio', 'territorios')}${x ? `<small>${plu(x, 'rinde', 'rinden')} la mitad</small>` : ''}`, gobierno: () => 'Gobierno', region: (x) => `${REGIONES[x].n}, entera`, socio: (x) => `Comercio con ${FACCIONES[x].pais}`, don: () => esc(F[yo].don[0]), auto: () => PROYECTOS.auto.n, cose: () => PROYECTOS.cose.n };
    const fila = (a, r, c = '') => `<div class="${c}"><span>${a}</span>${r.map((x) => `<b class="${x < 0 ? 'me' : ''}">${x ? signo(x) : '·'}</b>`).join('')}</div>`, falta = C.neta.map((x, i) => (X.r[i] + x < 0 ? RECURSO[i] : null)).filter(Boolean), sobra = X.r.map((x, i) => (x + C.neta[i] > DEPOSITO ? RECURSO[i] : null)).filter(Boolean);
    return `<h2 class="gr">Economía</h2>${falta.length ? `<p class="av">El turno que viene no te alcanza ${falta.join(' ni ')}: por cada cosa que falte, deserta una unidad.</p>` : sobra.length ? `<p class="av">El depósito guarda ${DEPOSITO} de cada cosa. Te va a sobrar ${sobra.join(' y ')}: conviene gastarlo.</p>` : ''}
      <div class="cta"><div class="ca"><span>Por turno</span>${[0, 1, 2].map((i) => `<b title="${may(RECURSO[i])}">${ico(i)}</b>`).join('')}</div>${C.L.map(([k, x, r]) => fila(di[k](x), r)).join('')}${fila(`Mantener ${plu(C.sosten.n, 'unidad', 'unidades')}<small>${C.sosten.ej} en ejércitos y ${C.sosten.guar} de guarnición, que cuestan la mitad. ${C.sosten.gratis} van gratis</small>`, C.sosten.r.map((x) => -x))}${C.deuda ? fila(`Deuda<small>${plu(X.deuda.n, 'pago', 'pagos')} más</small>`, [-C.deuda, 0, 0]) : ''}${fila('Queda', C.neta, 'to')}</div>
      <p class="ch">Blindados, aviación, flota y unidad única son lo más caro de sostener.${n > HOLGADO ? ` Con ${n} territorios, la tropa te cuesta un ${pc(C.sosten.lejos - 1)} más.` : ` Después del territorio ${HOLGADO}, cada uno encarece la tropa un 3 %.`}</p>
      <h3>Mercado <small>${plu(CAMBIOS - (X.camb?.t === G.turno ? X.camb.n : 0), 'cambio', 'cambios')} este turno</small></h3>
      <div class="mer">${[0, 1, 2].flatMap((i) => [0, 1, 2].filter((j) => j !== i).map((j) => `<button data-cam="${i}${j}" ${puedeCambiar(G, i, j) ? '' : 'disabled'} title="Dar ${T} de ${RECURSO[i]} por 1 de ${RECURSO[j]}">${T}${ico(i)}<i>→</i>1${ico(j)}</button>`)).join('')}</div>`;
  },

  /* --------------------------------------------------------- proyectos */

  _muProyectos(G) {
    const X = G.F[G.yo]; return `<h2 class="gr">Proyectos</h2><p>Uno por turno, y quedan para siempre. Cada uno pide el anterior de su rama.</p>${Object.keys(RAMAS).map((r) => `<h3>${RAMAS[r]} <small>${deRama(r).filter((p) => X.proy[p]).length} de 3</small></h3><div class="cos">${deRama(r).map((p) => { const P = PROYECTOS[p], no = trabaProyecto(G, p), ya = !!X.proy[p]; return `<button class="co${ya ? ' he' : ''}" data-pro="${p}" ${no ? 'disabled' : ''}><b>${P.n}</b><i class="cst">${ya ? 'listo' : cuesta(costoProyecto(G, p))}</i><span>${P.d}${!ya && no && no !== 'No alcanzan los recursos' ? ` <em>${no}.</em>` : ''}</span></button>`; }).join('')}</div>`).join('')}`;
  },

  /* ---------------------------------------------------------- regiones */

  _muRegiones(G) {
    const yo = G.yo, L = Object.keys(REGIONES).map((r) => [r, REGIONES[r].L.filter((k) => G.T[k].d === yo).length]).sort((a, b) => b[1] / REGIONES[b[0]].L.length - a[1] / REGIONES[a[0]].L.length);
    return `<h2 class="gr">Regiones</h2><p>El que tiene una región entera cobra su premio todos los turnos.</p><div class="rgs">${L.map(([r, n]) => { const R = REGIONES[r], d = dueño(G, r), t = G.tiempo?.r === r ? TIEMPOS[G.tiempo.q] : null; return `<button data-rg="${r}" class="${d === yo ? 'ok' : ''}" aria-pressed="${this.mu.rg === r}"><b>${R.n}</b><i class="cst">${premio(R.da)}</i><span class="pts">${R.L.map((k) => `<i style="background:${color(G.T[k].d, k)}" title="${DATO[k].n}"></i>`).join('')}</span><em>${d ? (d === yo ? 'Es tuya' : `La tiene ${FACCIONES[d].pais}`) : n ? `Tenés ${n} de ${R.L.length}` : ''}</em>${t ? `<small>${t.n}: ${t.d}, ${plu(G.tiempo.n, 'turno', 'turnos')} más</small>` : ''}</button>`; }).join('')}</div>
      <h3>Enclaves</h3><div class="cos">${Object.entries(ENCLAVES).map(([k, E]) => `<button class="co" data-ve="${k}"><b>${E.n}</b><i class="ddue"><i style="background:${color(G.T[k].d, k)}"></i>${DATO[k].n}</i><span>${E.d}</span></button>`).join('')}</div>`;
  },

  /* ----------------------------------------------------------- sucesos */

  _muSuceso(G) { const S = escena(G, nom); return `<p class="sup">Hay algo que decidir</p><h2 class="gr">${esc(S.t)}</h2><p>${esc(S.d)}</p><div class="cos suc">${S.ops.map((o, i) => `<button class="co" data-suc="${i}" ${o.puede ? '' : 'disabled'}><b>${esc(o.n)}</b><i class="cst">${premio(o.r)}${o.ord ? `<span>${signo(o.ord)} ${Math.abs(o.ord) === 1 ? 'orden' : 'órdenes'}</span>` : ''}</i><span>${esc(o.d)}</span></button>`).join('')}</div>`; },

  /* -------------------------------------------------------- territorio */

  /** Región, enclave y lo que frena a un territorio. */
  _muLugar(G, k) {
    const T = G.T[k], r = REGION[k], R = REGIONES[r], n = R.L.filter((x) => G.T[x].d === G.yo).length, E = ENCLAVES[k], t = tiempoDe(G, k), d = dueño(G, r), A = [];
    if (T.oc > 0) A.push(`Recién conquistado: rinde la mitad por ${plu(T.oc, 'turno', 'turnos')} más.`); if (T.ais) A.push(`Quedó cortado de ${T.d === G.yo ? 'tu capital' : 'su capital'}: rinde la mitad y solo puede reclutar infantería.`); if (t) A.push(`${TIEMPOS[t.q].n} en la región: ${TIEMPOS[t.q].d} por ${plu(t.n, 'turno', 'turnos')}.`);
    return `${A.map((x) => `<p class="${/más\.$/.test(x) && t?.q === 'cosecha' ? 'bi' : 'av'}">${x}</p>`).join('')}<button class="reg" data-rg="${r}" style="--c:${R.c}"><b>${R.n}</b><i class="cst">${premio(R.da)}</i><span class="pts">${R.L.map((x) => `<i style="background:${color(G.T[x].d, x)}" title="${DATO[x].n}"></i>`).join('')}</span><em>${d ? (d === G.yo ? 'Es tuya, entera' : `La tiene entera ${FACCIONES[d].pais}`) : `Tenés ${n} de ${R.L.length}`}</em></button>${E ? `<p class="enc"><b>${E.n}.</b> ${E.d}</p>` : ''}`;
  },
  _muEdificios(G, k) {
    const T = G.T[k], n = edificados(G, k).length, L = lugares(k), M = this.mu; return `<p class="ch">${n < L ? `Hay lugar para ${plu(L - n, 'edificio', 'edificios')} más` : 'No queda lugar. Se puede tirar uno abajo para levantar otro'}. Uno por turno.</p><div class="cos">${Object.entries(EDIFICIOS).filter(([u, O]) => T[u] || !O.si || O.si(DATO[k])).sort((a, b) => !!T[b[0]] - !!T[a[0]]).map(([u, O]) => {
      if (T[u]) return `<button class="co he" data-dem="${u}" title="Tirarlo abajo hace lugar y devuelve un tercio de la industria"><b>${O.n}</b><i class="cst">${M.dem === u + k ? 'demoler' : 'listo'}</i><span>${M.dem === u + k ? 'Tocá de nuevo para tirarlo abajo.' : O.d + '.'}</span></button>`;
      const no = trabaObra(G, k, u); return `<button class="co" data-ob="${u}" ${puedeReclutar(G, k, u) ? '' : 'disabled'} title="${no ?? ''}"><b>${O.n}</b><i class="cst">${cuesta(costo(G, G.yo, u))}</i><span>${O.d}.</span></button>`; }).join('')}</div>`;
  },
  _muMisil(G, k) { if (!conEnclave(G, G.yo, 'silos')) return ''; const no = trabaMisil(G, k); return `<div class="cos"><button class="co" data-mis="${k}" ${no ? 'disabled' : ''}><b>Lanzar un misil de Minot</b><i class="cst">${cuesta(MISIL.cuesta)}</i><span>${no ? no + '.' : `Rompe hasta ${MISIL.rompe} unidades y un búnker. Después tarda ${MISIL.cada} turnos en cargar.`}</span></button></div>`; },
  /** Lo que se le puede pedir a un socio. */
  _muPedir(G, t) { const L = blancos(G, t), ya = G.F[t].blanco?.hasta >= G.turno ? G.F[t].blanco.t : null, dijo = G.F[t].pedido === G.turno; return `${ya ? `<p>Está moviendo su tropa contra ${FACCIONES[ya].pais}.</p>` : ''}${L.length ? `<h3>Pedirle que ataque <small>1 orden</small></h3><div class="chs">${L.map((x) => `<button data-ped="${t}" data-con="${x}" ${dijo || !G.ordenes || ya === x ? 'disabled' : ''}><i style="background:${color(x)}"></i>${corto(x)}<em>${pc(animo(G, t, x))}</em></button>`).join('')}</div>` : ''}`; },

  /* --------------------------------------------------------- noticias */

  _muDi(G) {
    const n = (t) => (t === G.yo ? 'vos' : FACCIONES[t].pais), v = (t, a, b) => (t === G.yo ? a : `${El(t)} ${b}`);
    return {
      region: (x) => (x.t === G.yo ? `Completaste una región: ${REGIONES[x.r].n}` : `${El(x.t)} ya ${plural(x.t) ? 'tienen' : 'tiene'} entera la región ${REGIONES[x.r].n}`),
      misil: (x) => `Un misil ${x.t === G.yo ? 'tuyo' : de(x.t)} cayó en ${DATO[x.k].n}`,
      deserta: (x) => `No alcanzó ${RECURSO[x.i]}: desertó tropa en ${DATO[x.k].n}`,
      coalicion: (x) => (x.t === G.yo ? 'El mundo se junta contra vos: te van a atacar más y firmar menos' : `Todos contra ${n(x.t)}: con lo que tiene, nadie duerme tranquilo`),
      tiempo: (x) => `${TIEMPOS[x.e].n} en ${REGIONES[x.r].n}: ${TIEMPOS[x.e].d} por tres turnos`,
    };
  },

  /* --------------------------------------------------------- acciones */

  /** Los clics de estas hojas. Devuelve true si lo atendió. */
  _muGobierna(D, hecho) {
    const G = this.G, M = this.mu, F1 = (t) => FACCIONES[t].pais;
    if (D.hoja) { M.hoja = D.hoja; M.rg = null; M.gen = null; if (D.hoja === 'reg') this.capa = 'reg'; else if (this.capa === 'reg') this.capa = 'pol'; this._muVe(); return true; }
    if (D.cara) { M.cara = D.cara; this._muVe(); return true; }
    if (D.capa) { this.capa = D.capa; this._muVe(); return true; }
    if (D.rg) { M.rg = M.rg === D.rg ? null : D.rg; const L = REGIONES[D.rg].L.map((k) => DATO[k]), x = L.reduce((s, d) => s + d.x, 0) / L.length, y = L.reduce((s, d) => s + d.y, 0) / L.length, w = Math.max(150, 1.5 * (Math.max(...L.map((d) => d.x)) - Math.min(...L.map((d) => d.x)) + 60)); const V = this.vis; if (V) this._muVista({ x: x - w / 2, y: y - (w * V.h) / V.w / 2, w }); this.capa = 'reg'; this._muVe(); return true; }
    if (D.cam) { hecho(cambiar(G, +D.cam[0], +D.cam[1])); return true; } if (D.pro) { hecho(proyecto(G, D.pro)); return true; }
    if (D.dem) { const c = D.dem + M.sel; if (M.dem !== c) { M.dem = c; this._muVe(); } else { M.dem = null; hecho(demoler(G, M.sel, D.dem)); } return true; }
    if (D.suc) { const r = decidir(G, +D.suc, nom); if (r) { if (r.L.length) M.res = { t: r.t, L: r.L }; hecho(true); } return true; }
    if (D.mis) { const p = misil(G, D.mis); if (p) { M.res = { t: `El misil cayó en ${DATO[D.mis].n}`, L: [{ t: cuantas(p) ? `Perdieron ${enPalabras(p)}` : 'No había nadie', b: true }] }; hecho(true); } return true; }
    if (D.ped) { const si = pedir(G, D.ped, D.con); if (si != null) { M.res = { t: si ? 'Dijeron que sí' : 'Dijeron que no', L: [{ t: si ? `Por cuatro turnos ${F1(D.ped)} va a apuntar contra ${F1(D.con)}` : `${El(D.ped)} no quiere meterse con ${F1(D.con)}`, b: si }] }; hecho(true); } return true; }
    return false;
  },
};
