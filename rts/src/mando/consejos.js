/**
 * Consejos: lo que hay que saber después de la guía, dicho cuando hace falta. Uno por vez, cortos, a un costado, con un botón que hace el primer paso.
 * - Cada uno sale una sola vez por partida, y cuando se le hizo caso no sale nunca más en ninguna. Se apagan ahí mismo o en el menú.
 * - Nunca en plena pelea: si empieza una, el que estaba se retira y, si casi no se llegó a leer, vuelve después.
 * - No repiten lo que la guía está diciendo, ni le hablan al que ya sabe (el que ya tiene dos pueblos sabe cómo se toman).
 * Lo de arriba (`CONSEJOS`, `solas`, `enPelea`) no toca el DOM: se prueba en node. `mira` contesta null, o { t: el texto, x, z: dónde, va: [lo que dice el botón, lo que hace] }.
 */
import { icono } from './iconos.js';
import { TIPOS, UNI, EDI, ETAPAS, MEJORAS, TRUEQUE, POB, POR, PUEBLO, RECURSO, num, plu, un, nombre, teclaDe, abre, lista } from './fichas.js';
import { traba, cuantosObreros, hayCampo, puebloDe, paraDeposito, abreCampo, CAMPO } from './razones.js';
import { JUNTA, OBREROS } from '../nucleo/datos.js';

const RES = ['c', 'h', 'l'], suma = (r) => r.c + r.h + r.l, de = (P, b, k, listo = true) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k && (!listo || P.obra[i] >= 1)), base = (P, b) => P.mapa.bases[b];
const gente = (P, b, si) => { const v = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (si(i)) v.push(i); } return v; }, obrera = (P, i) => TIPOS[P.tipo[i]] === 'obr';
const elige = (id) => (h) => { h.sel.pon([id]); h.camara.va(h.P.x[id], h.P.z[id]); }, construir = ['Ver qué levantar', (h) => h.entrada.accion('construir')];
const cercaDe = (L, c) => L.reduce((m, f) => (!m || Math.hypot(f.x - c.x, f.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? f : m), null);

/** Hay pelea si alguno de los propios está tirando o le pegaron a algo propio hace poco. */
export function enPelea(P, b, hace = 8) {
  for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.estado[i] === 2 || P.t - P.golpeT[i] < hace) return true; }
  return P.edis[b].some((i) => P.t - P.golpeT[i] < hace && P.obra[i] > 0);
}
/** Las obras propias que nadie levanta ni tiene en su lista. */
export function solas(P, b) {
  const con = new Set(); for (const i of gente(P, b, (i) => obrera(P, i))) { if (P.oficio[i] === 2) con.add(P.tarea[i]); for (const p of P.pendientes[i]) if (p.obra !== undefined) con.add(p.obra); if (P.oficio[i] === 3 && P.ofi0[i] === 2) con.add(P.tarea0[i]); }   // el que se escondió vuelve solo a su obra
  return P.edis[b].filter((i) => P.obra[i] < 1 && !con.has(i));
}
/** En qué conviene gastar lo que sobra: lo primero que se pueda pagar ya, de lo que más cambia la partida a lo que menos. */
export function enQue(P, b) {
  const E = P.eco[b], hay = (k) => P.edis[b].some((i) => TIPOS[P.tipo[i]] === k), si = (k, d) => !traba(P, b, d ? { q: 'producir', k } : { q: 'construir', tipo: k });
  const obra = ['cuartel', 'fabrica', 'arsenal', 'deposito', 'pista'].find((k) => !hay(k) && si(k) && (k !== 'deposito' || paraDeposito(P, b))), mejora = Object.keys(MEJORAS).find((k) => si(k, 1)); if (si('etapa', 1)) return { k: 'etapa', de: 'centro' };
  if (obra) return { k: obra }; if (mejora) return { k: mejora, de: MEJORAS[mejora].de }; if (E.et >= EDI.centro.et && de(P, b, 'centro', false).length < 2 && si('centro')) return { k: 'centro' };
  const u = ['bes', 'tan', 'art', 'nav', 'at', 'fus'].find((k) => si(k, 1)); return u ? { k: u, de: UNI[u].de } : null;
}

/** El Centro que está de brazos cruzados con comida para dos obreros y lugar para la gente, o null. Con el triple de los del arranque ya no hace falta insistir. */
function parado(P, b) {
  const C = de(P, b, 'centro'), E = P.eco[b]; return !C.length || C.some((i) => P.cola[i].length) || E.campana || cuantosObreros(P, b) >= OBREROS * 3 || E.r.c < 2 * P.cuesta(b, 'obr').c || E.pob >= E.cupo ? null : C[0];
}

/** k clave · tras cuántos segundos seguidos hace falta que pase · paso el de la guía que dice lo mismo · mira */
export const CONSEJOS = [
  { k: 'cupo', tras: 4, paso: 'vivienda', mira(P, b) {
    const E = P.eco[b]; if (E.cupo >= POB || de(P, b, 'vivienda').length > 2 || ['vivienda', 'centro'].some((k) => de(P, b, k, false).some((i) => P.obra[i] < 1)) || !(E.pob >= E.cupo || P.edis[b].some((i) => P.cola[i]?.[0]?.va === false))) return null;
    return { t: `No queda lugar para más gente: ${E.pob} de ${E.cupo}. Una ${EDI.vivienda.n} suma ${EDI.vivienda.pob}. La próxima, levantala antes de llegar.`, va: construir };
  } },
  { k: 'campo', tras: 5, mira(P, b) {
    if (hayCampo(P, b)) return null; const v = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 0 && !P.ord[i]), C = parado(P, b); if (!v.length && C == null) return null;   // o hay gente de brazos cruzados, o el Centro está parado y el que salga no va a tener dónde
    return { t: `${v.length === 1 ? 'Hay un obrero' : v.length ? `Hay ${v.length} obreros` : 'Tus campos están completos: el próximo obrero queda'} sin ${v.length ? 'campo donde trabajar' : 'trabajo'}. Una ${EDI.huerta.n} da comida y lugar para ${JUNTA.huerta}.${paraDeposito(P, b) ? ` Un ${EDI.deposito.n} al lado de otro campo, para todo ese campo.` : abreCampo(P, b) ? ' Y otro pueblo abre los campos que tiene al lado.' : ''}`, va: ['Ver qué levantar', (h) => { const o = v.filter((i) => h.sel.propia(i)).slice(0, 1); if (o.length) h.sel.pon(o); h.entrada.accion('construir'); }] };
  } },
  { k: 'parado', tras: 12, paso: 'obreros', mira(P, b) {
    const c = parado(P, b); if (c == null || !hayCampo(P, b)) return null;
    return { t: `El ${EDI.centro.n} está parado y hay ${num(P.eco[b].r.c)} de comida. Cada obrero junta el resto de la partida: que no pare nunca.`, va: [`Elegir el ${EDI.centro.n}`, elige(c)], pista: `Después, <kbd>${teclaDe('obr')}</kbd> encarga uno` };
  } },
  { k: 'agota', tras: 2, mira(P, b) {
    for (const [j, c] of P.campos.entries()) {
      if (c.huerta >= 0 || c.baja[b] < 0) continue; const n = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 1 && P.campoDe_[i] === j).length; if (!n || c.q > n * JUNTA.ritmo * 90 || c.q < n * JUNTA.ritmo * 10) continue;   // le queda minuto y medio, o poco más; en los últimos segundos ya no hay tiempo de nada y lo dice «campo»
      if (P.campos.some((o) => o !== c && o.k === c.k && o.q > 0 && o.baja[b] >= 0 && o.lug - o.g >= n && !(o.huerta >= 0 && P.bando[o.huerta] !== b))) continue;   // tienen a dónde ir solos
      const otro = (f) => f.k === c.k && f.q > c.q * 2, o = paraDeposito(P, b, otro, c), pu = !o && c.k !== 'c' && abreCampo(P, b, otro); if (!o && !pu && c.k !== 'c') return null;   // el que sigue tiene que ser uno al que se pueda llegar: con un Depósito, o tomando antes el pueblo de al lado
      const t = `${CAMPO[c.clase].queda} ${num(c.q)} de ${RECURSO[c.k]} y se termina${c.clase === 'fierros' || c.clase === 'ruinas' ? 'n' : ''}. `, no = `, así los ${n > 1 ? `${n} obreros` : 'obreros'} no paran.`; if (!pu) return { t: t + (o ? `Levantá ya un ${EDI.deposito.n} al lado de otro campo` : `Levantá ya una ${EDI.huerta.n}`) + no, ...(o ? { x: o.x, z: o.z, va: ['Ver el más cercano', (h) => h.camara.va(o.x, o.z)] } : { va: construir }) };
      const x = P.x[pu.p], z = P.z[pu.p]; return { t: `${t}Hay más al lado ${`de ${puebloDe(P, P.mapa, pu.p, true)}`.replace(/^de el /, 'del ')}: con ese pueblo tuyo, ahí entra un ${EDI.deposito.n}.`, x, z, va: ['Ver el pueblo', (h) => h.camara.va(x, z)] };
    } return null;
  } },
  { k: 'pueblo', tras: 15, paso: 'pueblo', mira(P, b) {
    const pelea = gente(P, b, (i) => !obrera(P, i)), quietos = pelea.filter((i) => P.estado[i] === 0 && (P.ord[i] === 0 || P.ord[i] === 4)); if (!quietos.length) return null;
    const van = (p) => pelea.some((i) => Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)); if (P.pueblos.filter((p) => P.bando[p] === b || (P.bando[p] === 2 && van(p))).length >= 2) return null;   // el que ya tiene dos, o los tiene en camino, sabe cómo es
    const v = P.pueblos.filter((p) => P.bando[p] === 2 && !P.fuerza(1 - b, P.x[p], P.z[p], PUEBLO.cerca + 20) && !van(p)); if (!v.length) return null;
    const p = cercaDe(v.map((i) => ({ i, x: P.x[i], z: P.z[i] })), base(P, b)), da = P.mapa.pueblos[P.pueblos.indexOf(p.i)].da;
    return { t: `Nadie tomó ${puebloDe(P, P.mapa, p.i, true)} todavía: son ${num(PUEBLO.da * 60)} de ${RECURSO[da]} por minuto. Mandá a uno solo, con uno alcanza.`, x: p.x, z: p.z, va: ['Elegir uno y ver el pueblo', (h) => { const i = quietos.filter((i) => h.sel.propia(i)).sort((a, c) => Math.hypot(P.x[a] - p.x, P.z[a] - p.z) - Math.hypot(P.x[c] - p.x, P.z[c] - p.z))[0]; if (i >= 0) h.sel.pon([i]); h.camara.va(p.x, p.z); }], pista: 'Después, clic derecho al lado' };
  } },
  /* uno por etapa, porque en cada una se abre otra cosa en qué gastar */
  ...[1, 2, 3, 4].map((et) => ({ k: 'plata' + et, tras: 20, paso: 'etapa', mira(P, b) {
    const E = P.eco[b]; if (E.et !== et) return null; const S = ETAPAS[Math.min(ETAPAS.length - 1, E.et + 1)].$; if (P.t < 120 || suma(E.r) < 1.6 * suma(S)) return null; const q = enQue(P, b), tengo = RES.filter((k) => E.r[k] >= 100).map((k) => `${num(E.r[k])} de ${RECURSO[k]}`); if (!tengo.length) return null;
    if (!q) { const [mas, , menos] = [...RES].sort((x, y) => E.r[y] - E.r[x]); if (E.r[mas] < 6 * TRUEQUE.da || !de(P, b, 'centro').length) return null; return { t: `Te sobra ${RECURSO[mas]} (${num(E.r[mas])}) y te falta ${RECURSO[menos]}. En el ${EDI.centro.n} se cambian ${TRUEQUE.da} de una cosa por ${TRUEQUE.recibe} de otra.`, va: [`Elegir el ${EDI.centro.n}`, elige(de(P, b, 'centro')[0])] }; }
    const e = q.de && de(P, b, q.de)[0], que = q.k === 'etapa' ? `pasar a ${nombre('etapa', E)}, que abre ${lista(abre(E.et + 1).slice(0, 3))}` : MEJORAS[q.k] ? `${nombre(q.k, E)}, en el ${EDI[q.de].n}` : q.de ? `más tropa: ${un(q.k)}` : q.k === 'deposito' ? `un ${EDI.deposito.n}: pegado a otro campo, da lugar a más obreros` : `${un(q.k)}: ${POR[q.k].hace[0].toLowerCase()}${POR[q.k].hace.slice(1)}`;
    return { t: `Tenés ${lista(tengo)} sin usar. Alcanza para ${que}.`, va: e >= 0 ? [`Elegir ${POR[q.de].f ? 'la' : 'el'} ${EDI[q.de].n}`, elige(e)] : construir };
  } })),
];
const OBRA = { k: 'obra', texto: (P, i) => `${POR[TIPOS[P.tipo[i]]].f ? 'La' : 'El'} ${POR[TIPOS[P.tipo[i]]].n} quedó por la mitad y nadie ${POR[TIPOS[P.tipo[i]]].f ? 'la' : 'lo'} levanta. Elegí un obrero y hacé clic derecho en la obra.` };
const SOLA = 10, SALE = 16, LEE = 5, HUECO = 15, CALMA = 6;   // segundos: que una obra lleve sola · que dura un consejo · que hay que verlo para darlo por dicho · entre uno y otro · de calma después de una pelea

export class Consejos {
  /** `sabe`: las claves a las que ya se les hizo caso alguna vez; `alSaber(k)` las guarda. `apagados`: no sale ninguno, pero una obra sola se avisa igual. */
  constructor(hud, e, { sabe = [], apagados = false, alSaber = () => {} } = {}) { Object.assign(this, { hud, e, alSaber, apagados }); this.sabe = new Set(sabe); this.dichos = new Set(); this.desde = new Map(); this.obras = new Map(); this.ahora = this.ultimo = null; this.t = 0; this.hueco = 3; this.calma = 0; this._saca(); }
  apaga(si) { this.apagados = si; if (si) this._saca(); }
  _saca() { this.ahora = null; this.e.hidden = true; }
  /** Lo cerró la persona, o se pasó el tiempo. */
  cierra() { if (!this.ahora) return; this.dichos.add(this.ahora.k); this._saca(); this.hueco = HUECO; }
  hace() { const a = this.ahora; if (!a) return; this.cierra(); a.va?.[1](this.hud); }
  _pon(k, d) {
    this.ahora = { ...d, k, texto: d.t, t: 0 }; this.ultimo = { k, t: 0 }; const e = this.e; e.dataset.k = k; e.innerHTML = `<header><b>Consejo</b><button type="button" class="x" data-a="cierraconsejo" aria-label="Cerrar el consejo">${icono('cierra')}</button></header><p></p>${d.va ? `<button type="button" class="hace" data-a="hazconsejo">${d.va[0]}</button>` : ''}${d.pista ? `<small>${d.pista}</small>` : ''}<button type="button" class="nunca" data-a="sinconsejos">Apagar los consejos</button>`; e.querySelector('p').textContent = d.t;
    e.hidden = false; if (d.x != null) this.hud.marcaLugar(d.x, d.z); this.hud.sonido?.ui?.('boton');
  }
  /** Una vez por segundo de partida. `dt`: segundos de verdad, que en pausa no corren para lo que se está leyendo. */
  actualiza(dt) {
    const h = this.hud, P = h.P; if (h.pausada || h.abierto) return; if (this.ahora) this.ahora.t += dt; if (this.ultimo) this.ultimo.t += dt; this.hueco -= dt; if ((this.t -= dt) > 0) return; const paso = 1; this.t = paso;
    const pelea = enPelea(P, 0); this.calma = pelea ? CALMA : this.calma - paso; if (pelea && this.ahora) { if (this.ahora.t >= LEE) this.dichos.add(this.ahora.k); this._saca(); }
    this._obras(); const u = this.ultimo, c = u && CONSEJOS.find((c) => c.k === u.k);
    if (u && c) { if (u.t < 60 && u.t > 1 && !c.mira(P, 0)) { this.ultimo = null; this._aprendio(u.k); if (this.ahora?.k === u.k) this.cierra(); } } if (this.ahora?.k === 'obra' && !solas(P, 0).includes(this.ahora.id)) { this._aprendio('obra'); this.cierra(); }
    if (this.ahora && this.ahora.t > SALE) this.cierra();
    for (const c of CONSEJOS) { const si = !this.dichos.has(c.k) && !this.sabe.has(c.k) && !(c.paso && h.guia?.falta(c.paso)) && c.mira(P, 0); if (!si) this.desde.delete(c.k); else { const t = (this.desde.get(c.k) ?? 0) + paso; this.desde.set(c.k, t); if (t >= c.tras && this._puede(c.k)) this._pon(c.k, si); } }
  }
  _puede(k) { return !this.apagados && !this.ahora && this.hueco <= 0 && this.calma <= 0 && !this.dichos.has(k) && !this.sabe.has(k); }
  _aprendio(k) { if (this.sabe.has(k)) return; this.sabe.add(k); this.alSaber(k); }
  /** Una obra que quedó sola: la primera vez se explica qué hacer; las demás, o con los consejos apagados, un aviso corto. Una vez por obra. */
  _obras() {
    const P = this.hud.P, v = solas(P, 0); for (const i of this.obras.keys()) if (!v.includes(i)) this.obras.delete(i);
    for (const i of v) { const o = this.obras.get(i) ?? { t: P.t, dicho: false }; this.obras.set(i, o); if (o.dicho || P.t - o.t < SOLA) continue; o.dicho = true; const d = { id: i, x: P.x[i], z: P.z[i] }; if (this._puede('obra')) this._pon('obra', { ...d, t: OBRA.texto(P, i), va: ['Elegir un obrero e ir', (h) => { h.entrada.accion('construir'); h.camara.va(d.x, d.z); }] }); else this.hud.aviso('sola', `Nadie levanta ${POR[TIPOS[P.tipo[i]]].f ? 'la' : 'el'} ${POR[TIPOS[P.tipo[i]]].n}`, d.x, d.z); }
  }
}
