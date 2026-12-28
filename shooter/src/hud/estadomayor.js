import { FACCIONES, El, de } from '../facciones/index.js';
import { DONES } from '../facciones/caudillos.js';
import { ESPECIAL, GENERALES, NIVELES, ORDEN, RASGOS, TOPE, cargas, efecto, enSuma, espera, ofrece } from '../facciones/generales.js';
import { activos, asciende, canjear, cautivos, costoG, debeRasgo, deGen, destinos, dondeG, enG, ficha, nivel, nombrar, plazasG, porNombrar, presosDe, rescatar, rescate, sale, trabaCanje, trabaNombrar, trabaRescate, trabaViaje, viajar } from '../mundo/generales.js';
import { DATO, mapaDe, suyos } from '../mundo/reglas.js';
import { cuesta } from './gobierno.js';
import { retratoGen } from './generales.js';
import { esc, plu } from './util.js';

/** Los generales en la guerra mundial: la hoja con todos, el legajo de cada uno, y quién manda en cada territorio y en cada ataque. Se mezcla con HUDMUNDO. */
const STAR = 'M0-7 1.7-2.300 6.700-2.200 2.700.9 4.100 5.700 0 2.900-4.100 5.700-2.700.9-6.700-2.200-1.700-2.300z';
export const nivelV = (n) => `<span class="nv" title="Nivel ${n} de ${TOPE}">${Array.from({ length: TOPE }, (_, i) => `<svg viewBox="-8 -8 16 16" class="${i < n ? 'si' : ''}" aria-hidden="true"><path d="${STAR}"/></svg>`).join('')}</span>`;
export const marcaGen = (mio) => `<path class="gj${mio ? ' mi' : ''}" transform="translate(-15 9)" d="${STAR}"/>`;
const suma = (gen, E, mapa, def) => enSuma(efecto(gen, E ?? {}, mapa, def));

export const ESTADOMAYOR = {
  /** ¿Hay algo para decidir en esta hoja? */
  _muJefesAviso(G) { const yo = G.yo; return activos(G, yo).some((id) => debeRasgo(G, id)); },

  _muJefes(G) {
    const yo = G.yo, A = activos(G, yo), P = plazasG(G, yo), N = porNombrar(G, yo), c = costoG(G, yo), M = deGen(G, yo).filter((id) => G.gen[id].e === 'muerto'), Q = presosDe(G, yo), lugar = A.length < P, plata = c.every((x, i) => G.F[yo].r[i] >= x);
    const tar = (id, x, d = 'gen', no = '') => { const g = GENERALES[id]; return `<button class="gt${debeRasgo(G, id) && g.f === yo ? ' as' : ''}" data-${d}="${id}" ${no}>${retratoGen(id)}<span><b>${esc(g.n)}</b>${x}</span></button>`; };
    return `<h2 class="gr">Generales</h2><p>Cada uno manda en un territorio: suma cuando lo defienden, sale con la tropa cuando ataca y pelea en el campo. En el mapa los marca una estrella. ${lugar ? `Tenés ${plu(P - A.length, 'puesto libre', 'puestos libres')} de ${P}` : `Los ${P} puestos están ocupados`}${P < 5 ? ', y hay uno más cada cinco territorios' : ''}.</p>
      <div class="gts">${A.map((id) => { const X = G.gen[id]; return tar(id, `${nivelV(nivel(G, id))}${debeRasgo(G, id) ? '<em class="as">Ascendió: elegí un rasgo</em>' : ''}${debeRasgo(G, id) && X.e === 'campo' ? '' : `<em>${X.e === 'preso' ? `En manos ${de(X.de)}` : dondeG(G, id)}</em>`}`); }).join('') || '<p>No te queda ninguno en servicio.</p>'}</div>
      ${N.length ? `<h3>Para nombrar <small class="cst">${cuesta(c)}</small></h3>${lugar ? plata ? '' : '<p class="ch">No alcanzan los recursos.</p>' : '<p class="ch">Hace falta un puesto libre.</p>'}<div class="gts">${N.map((id) => tar(id, `<em>${ESPECIAL[GENERALES[id].es].n}</em><em>${ORDEN[GENERALES[id].o].n}</em>`)).join('')}</div>` : ''}
      ${Q.length ? `<h3>Tus prisioneros</h3><div class="gts">${Q.map((id) => tar(id, `${nivelV(nivel(G, id))}<em>${El(GENERALES[id].f)}</em>`)).join('')}</div>` : ''}
      ${M.length ? `<h3>Los que ya no están</h3><div class="gts mu">${M.map((id) => tar(id, `${nivelV(nivel(G, id))}`)).join('')}</div>` : ''}`;
  },

  /** El legajo: quién es, qué hace, cuánto aprendió y qué se puede hacer con él. */
  _muLegajo(G, id) {
    const g = GENERALES[id], X = G.gen[id], yo = G.yo, mio = g.f === yo, n = X ? nivel(G, id) : 1, ras = X?.ras ?? [], sig = NIVELES[n], gen = { id, n, ras }, debe = mio && debeRasgo(G, id); let h = `<div class="leg" style="--c:${FACCIONES[g.f].color}">${retratoGen(id)}<div><h2 class="gr">${esc(g.t)}</h2><p class="al">${esc(g.a)}</p>${nivelV(n)}<p class="do">${!X ? 'Todavía sin puesto' : X.e === 'preso' ? (mio ? `En manos ${de(X.de)}` : 'En tu poder') : dondeG(G, id)}</p></div></div>`;
    if (debe) h += `<h3>Ascendió a nivel ${n}: ¿qué aprendió?</h3><div class="cos">${ofrece(id, ras).map((r) => `<button class="co" data-asc="${r}"><b>${RASGOS[r].n}</b><i></i><span>${RASGOS[r].d}.</span></button>`).join('')}</div>`;
    if (!X && mio) h += this._muNombra(G, id); else if (mio && X.e === 'campo') h += this._muViaja(G, id, X); else if (X?.e === 'preso') h += this._muPreso(G, id, X, mio);
    h += `<p>${esc(g.q)}</p><dl class="fic"><dt>${ESPECIAL[g.es].n}</dt><dd>${ESPECIAL[g.es].d}.</dd><dt>Orden: ${esc(g.on)}</dt><dd>${ORDEN[g.o].d}. ${plu(cargas(gen), 'vez', 'veces')} por batalla, cada ${Math.round(espera(gen))} segundos.</dd><dt>En el campo</dt><dd>Mientras viva, ${DONES[g.da].d}. Si cae, se pierde un décimo de los refuerzos.</dd>${ras.map((r) => `<dt>${RASGOS[r].n}</dt><dd>${RASGOS[r].d}.</dd>`).join('')}</dl>`;
    if (X && X.e !== 'muerto') h += `<p class="ch">${sig ? `Experiencia: ${X.xp} de ${sig} para el nivel ${n + 1}. Gana con cada batalla, y más si la peleás vos.` : 'Ya no tiene nada que aprender.'}</p>`; return h;
  },
  _muNombra(G, id) {
    const t = trabaNombrar(G, id, null), L = suyos(G, G.yo).filter((k) => !G.T[k].g); return `<h3>Nombrar en <small class="cst">${cuesta(costoG(G, G.yo))}</small></h3>${t ? `<p class="av">${t}.</p>` : `<p class="ch">Puede salir a atacar desde el turno que viene${G.yo === 'FCU' ? ', o ya mismo: la Unión paga por adelantado' : ''}.</p><div class="chs">${L.map((k) => `<button data-nom="${k}">${DATO[k].n}</button>`).join('')}</div>`}`;
  },
  _muViaja(G, id, X) {
    const L = destinos(G, id).filter((k) => !trabaViaje(G, id, k)), ya = X.mov === G.turno && !L.length; if (ya) return '<p class="ch">Ya viajó este turno.</p>'; if (!L.length) return '';
    return `<h3>Viajar a <small>no gasta órdenes</small></h3><p class="ch">También podés tocar el territorio en el mapa. ${X.ras.includes('maniobra') ? 'Puede llegar y atacar en el mismo turno.' : 'El turno que viaja no ataca, pero ya defiende.'}</p><div class="chs">${L.map((k) => { const o = G.T[k].g; return `<button data-via="${k}">${DATO[k].n}${o ? `<em>cambia con ${esc(GENERALES[o].n)}</em>` : ''}</button>`; }).join('')}</div>`;
  },
  _muPreso(G, id, X, mio) {
    const rival = mio ? X.de : GENERALES[id].f, no = trabaRescate(G, id), con = (mio ? presosDe(G, G.yo).filter((q) => GENERALES[q].f === rival) : cautivos(G, G.yo).filter((q) => G.gen[q].de === rival));
    return `<h3>${mio ? 'Cómo recuperar a ' + esc(GENERALES[id].n) : 'Qué hacer'} <small>1 orden</small></h3><div class="cos"><button class="co" data-resc="${id}" ${no ? 'disabled' : ''}><b>${mio ? 'Pagar el rescate' : 'Cobrar el rescate'}</b><i class="cst">${cuesta(rescate(G, id))}</i><span>${no ? no + '.' : mio ? 'Vuelve en un turno.' : `Paga ${FACCIONES[rival].pais}. Vuelve a pelear en un turno.`}</span></button>${con.map((q) => { const t = trabaCanje(G, id, q); return `<button class="co" data-canje="${q}" ${t ? 'disabled' : ''}><b>Cambiar por ${esc(GENERALES[q].n)}</b><i>${nivelV(nivel(G, q))}</i><span>${t ? t + '.' : 'Uno por uno. Los dos vuelven en un turno.'}</span></button>`; }).join('')}</div>${mio ? '' : '<p class="ch">Mientras siga acá, no pelea contra vos. Cada turno puede escaparse.</p>'}`;
  },

  /* ----------------------------------------------- en las otras hojas */

  /** Quién manda en un territorio. */
  _muJefe(G, k) {
    const T = G.T[k], id = enG(G, k), mio = T.d === G.yo; if (id) { const g = GENERALES[id]; return `<button class="gt an${mio && debeRasgo(G, id) ? ' as' : ''}" data-gen="${id}">${retratoGen(id)}<span><b>${esc(g.n)}</b>${nivelV(nivel(G, id))}<em>${mio && debeRasgo(G, id) ? 'Ascendió: elegí un rasgo' : suma(ficha(G, id), T.E, mapaDe(k, G), true) || ESPECIAL[g.es].n}${mio ? '' : ', defendiendo'}</em></span></button>`; }
    if (!mio) return ''; const L = activos(G, G.yo).filter((q) => G.gen[q].e === 'campo' && !trabaViaje(G, q, k)); return `<div class="sing"><span>Sin general.${L.length ? ' Puede venir:' : ''}</span>${L.map((q) => `<button data-ven="${q}">${esc(GENERALES[q].n)}<em>${G.gen[q].k ? DATO[G.gen[q].k].n : 'reserva'}</em></button>`).join('')}</div>`;
  },
  /** El renglón de la salida: si el general va con la tropa, y quién espera del otro lado. */
  _muVan(G, M) {
    const a = M.desde, b = M.sel, mio = G.T[b].d === G.yo, id = enG(G, a), va = sale(G, a, G.yo), el = mio ? null : enG(G, b); let h = '';
    if (id) { const g = GENERALES[id], no = !va ? (G.gen[id].mov === G.turno ? 'llegó este turno: no sale hasta el que viene' : 'no puede salir') : mio && G.T[b].g ? `allá ya manda ${GENERALES[G.T[b].g].n}` : null, si = !no && M.con !== false; h += `<button class="gt an va${si ? ' si' : ''}" data-lleva="1" aria-pressed="${si}" ${no ? 'disabled' : ''}>${retratoGen(id)}<span><b>${esc(g.n)} ${no ? 'se queda' : si ? 'va con ellos' : 'se queda'}</b>${nivelV(nivel(G, id))}<em>${no ? no[0].toUpperCase() + no.slice(1) : mio ? 'Tocá para cambiarlo' : si ? suma(ficha(G, id), M.E, mapaDe(b, G), false) || 'Pelea en el campo' : 'Tocá para que vaya'}</em></span></button>`; }
    if (el) { const g = GENERALES[el]; h += `<button class="gt an el" data-gen="${el}">${retratoGen(el)}<span><b>Enfrente, ${esc(g.n)}</b>${nivelV(nivel(G, el))}<em>${suma(ficha(G, el), G.T[b].E, mapaDe(b, G), true)}</em></span></button>`; } return h ? `<div class="vans">${h}</div>` : '';
  },
  /** Los dos que mandan, en una batalla que está por empezar. */
  _muDuelo(G, B, mio) {
    const m = B.mapa, L = [[B.E.gen, false, mio], [B.D.gen, true, !mio]].filter((x) => x[0]).sort((a, b) => b[2] - a[2]); return L.length ? `<div class="vans">${L.map(([gen, def, yo]) => `<div class="gt an${yo ? '' : ' el'}">${retratoGen(gen.id)}<span><b>${yo ? '' : 'Enfrente, '}${esc(GENERALES[gen.id].n)}</b>${nivelV(gen.n)}<em>${suma(gen, def ? B.D : B.E, m, def)}</em></span></div>`).join('')}</div>` : '';
  },
  _muDiGen(G) {
    const N = (id) => GENERALES[id].n, yo = G.yo, du = (id) => (GENERALES[id].f === yo ? '' : `, ${de(GENERALES[id].f)},`); return {
      gen: (x) => ({ herido: `${N(x.id)}${du(x.id)} cayó en batalla y se recupera`, preso: `${N(x.id)}${du(x.id)} quedó en ${x.por === yo ? 'tus manos' : `manos ${de(x.por)}`}`, muerto: `${N(x.id)}${du(x.id)} murió en batalla` }[x.e]),
      rescate: (x) => (x.t === yo ? `Pagaste el rescate de ${N(x.id)}` : `${El(x.t)} pagó el rescate de ${N(x.id)}`), canje: (x) => `Canje de prisioneros: ${N(x.a)} por ${N(x.b)}`, vuelve: (x) => `${N(x.id)} volvió al servicio${x.k ? ` y está en ${DATO[x.k].n}` : ''}`, escapa: (x) => (x.t === yo ? `${N(x.id)} se escapó: vuelve el turno que viene` : `Se te escapó ${N(x.id)}`),
    };
  },

  /* ---------------------------------------------------------- acciones */

  /** Tocar el mapa con un legajo abierto: viaja, o se nombra ahí. Devuelve true si lo atendió. */
  _muTocaGen(k) {
    const G = this.G, M = this.mu, id = M.gen, X = G.gen[id]; if (!id || GENERALES[id].f !== G.yo || !k || G.T[k].d !== G.yo) return false; const ok = !X ? nombrar(G, id, k) : X.e === 'campo' && viajar(G, id, k); if (!ok) return false; this._muGuarda(); this.ctx.get('audio').ui?.('hitmarker', 0.5); this._muVe(); return true;
  },
  /** A dónde puede ir el del legajo abierto: se marcan en el mapa. */
  _muIr(G) { const id = this.mu.gen, X = G.gen?.[id]; if (!id || GENERALES[id].f !== G.yo || (G.asalto ?? G.mia)) return null; return new Set(!X ? (trabaNombrar(G, id, null) ? [] : suyos(G, G.yo).filter((k) => !G.T[k].g)) : X.e === 'campo' ? destinos(G, id).filter((k) => !trabaViaje(G, id, k)) : []); },
  _muMandaGen(D, hecho) {
    const G = this.G, M = this.mu; if (D.gen) { M.gen = D.gen; this._muVe(); return true; } if (D.lleva) { M.con = M.con === false; this._muVe(); return true; }
    if (D.asc) { hecho(asciende(G, M.gen, D.asc)); return true; } if (D.nom) { hecho(nombrar(G, M.gen, D.nom)); return true; } if (D.via) { hecho(viajar(G, M.gen, D.via)); return true; } if (D.ven) { hecho(viajar(G, D.ven, M.sel)); return true; }
    if (D.resc) { const mio = GENERALES[D.resc].f === G.yo, ok = rescatar(G, D.resc); if (ok && !mio) M.gen = null; hecho(ok); return true; } if (D.canje) { const mio = GENERALES[M.gen].f === G.yo, ok = canjear(G, M.gen, D.canje); if (ok && !mio) M.gen = null; hecho(ok); return true; } return false;
  },
};
