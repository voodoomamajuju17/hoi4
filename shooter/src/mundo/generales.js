import { GENERALES, generalesDe, nivelDe, ofrece } from '../facciones/generales.js';
import { ANA, DATO, FACS, alcanza, anota, paga, suyos, valor, vecinos } from './reglas.js';

/**
 * LA CARRERA DE LOS GENERALES — solo las reglas. G.gen guarda a los que alguna vez fueron nombrados: { e, k, xp, ras, mov, v, de }.
 *   e: 'campo' (en k, o en la reserva si k es null) · 'herido' (vuelve en el turno v) · 'preso' (lo tiene `de`) · 'muerto'
 *   Cada territorio guarda además al suyo en T.g. Hay uno por territorio como mucho: es el que manda a esa tropa cuando ataca y cuando la atacan.
 *   Aprenden peleando. Si caen y su lado gana, vuelven heridos; si su lado pierde, pueden terminar presos o muertos.
 */
export const HERIDA = 3;
const V = (X) => X.e === 'campo' || X.e === 'herido' || X.e === 'preso';
export const deGen = (G, t) => generalesDe(t).filter((id) => G.gen[id]);
/** Los que ocupan un puesto: también los heridos y los presos. */
export const activos = (G, t) => deGen(G, t).filter((id) => V(G.gen[id]));
export const plazasG = (G, t) => Math.min(5, 2 + Math.floor(suyos(G, t).length / 5));
export const porNombrar = (G, t) => generalesDe(t).filter((id) => !G.gen[id]);
/** Nombrar cuesta industria y gente, y cada uno sale más que el anterior. */
export const costoG = (G, t) => { const n = Math.max(0, deGen(G, t).length - 2); return [5 + 3 * n, 5 + 3 * n, 0]; };
export const nivel = (G, id) => nivelDe(G.gen[id]?.xp ?? 0);
export const debeRasgo = (G, id) => { const X = G.gen[id]; return !!X && X.e !== 'muerto' && nivelDe(X.xp) - 1 > X.ras.length; };
/** Lo que viaja con el ejército a la batalla. */
export const ficha = (G, id) => ({ id, n: nivel(G, id), ras: [...G.gen[id].ras] });
export const enG = (G, k) => G.T[k].g ?? null;
/** ¿Puede salir a atacar este turno? El que recién llegó, no. */
export const listo = (G, id, t) => { const X = G.gen[id]; return X?.e === 'campo' && (X.mov !== G.turno || X.ras.includes('maniobra') || (t === 'FCU' && X.nuevo === G.turno)); };
/** El general que saldría con la tropa de un territorio, o null. */
export const sale = (G, k, t) => { const id = enG(G, k); return id && listo(G, id, t) ? id : null; };

function pon(G, id, k) { const X = G.gen[id]; if (X.k && G.T[X.k]?.g === id) delete G.T[X.k].g; X.k = k; if (k) G.T[k].g = id; }
/** Un lugar propio sin general: el pedido, uno pegado, la capital o el más valioso. */
function hueco(G, t, k = null) {
  const va = (q) => G.T[q].d === t && !G.T[q].g; if (k && va(k)) return k; if (k) for (const [q, mar] of vecinos(k)) if (!mar && va(q)) return q;
  const S = suyos(G, t).filter(va); return S.find((q) => G.T[q].cap === t) ?? S.sort((a, b) => valor(b) - valor(a))[0] ?? null;
}
export function vuelve(G, id, k = null) { const X = G.gen[id]; X.e = 'campo'; delete X.v; delete X.de; pon(G, id, hueco(G, GENERALES[id].f, k)); X.mov = G.turno; }

/** Cada facción arranca con dos: su primera leyenda, en la capital, y otro donde haga falta. */
export function empiezaG(G, rnd = Math.random) {
  G.gen = {}; for (const t of FACS) {
    const S = suyos(G, t); if (!S.length) continue; const L = generalesDe(t), otro = L[1 + ((rnd() * (L.length - 1)) | 0)], c = S.find((k) => G.T[k].cap === t) ?? S[0];
    for (const id of [L[0], otro]) G.gen[id] = { e: 'campo', k: null, xp: 0, ras: [], mov: 0 };
    pon(G, L[0], c); pon(G, otro, S.filter((k) => k !== c).sort((a, b) => valor(b) - valor(a))[0] ?? null);
  }
}

/* ------------------------------------------------------------- órdenes */

/** Por qué no se puede nombrar a alguien en ese territorio; null si se puede. */
export function trabaNombrar(G, id, k, t = G.yo) {
  if (GENERALES[id]?.f !== t || G.gen[id]) return 'Ya no está disponible'; if (activos(G, t).length >= plazasG(G, t)) return 'No quedan puestos: hay uno más cada cinco territorios'; if (k && (G.T[k].d !== t || G.T[k].g)) return 'Ahí ya manda alguien';
  return alcanza(G, t, costoG(G, t)) ? null : 'No alcanzan los recursos';
}
export function nombrar(G, id, k = null, t = G.yo) {
  k ??= hueco(G, t); if (!k || trabaNombrar(G, id, k, t)) return false; paga(G, t, costoG(G, t)); G.gen[id] = { e: 'campo', k: null, xp: 0, ras: [], mov: G.turno, nuevo: G.turno }; pon(G, id, k); return true;
}
/** Hasta dónde puede viajar un general: todo lo propio que esté unido, por tierra o por mar. El que está en la reserva sale de donde quiera. */
export function destinos(G, id, t = GENERALES[id].f) {
  const X = G.gen[id]; if (X?.e !== 'campo') return []; if (!X.k) return suyos(G, t); const ya = new Set([X.k]), Q = [X.k]; while (Q.length) for (const [x] of vecinos(Q.pop())) if (G.T[x].d === t && !ya.has(x)) { ya.add(x); Q.push(x); } ya.delete(X.k); return [...ya];
}
export function trabaViaje(G, id, b, t = G.yo) {
  const X = G.gen[id]; if (GENERALES[id].f !== t || X?.e !== 'campo') return 'No puede viajar'; if (X.mov === G.turno && X.k && !X.ras.includes('maniobra')) return 'Ya viajó este turno'; const o = G.T[b].g; if (o && G.gen[o].mov === G.turno) return 'El que está ahí ya viajó este turno';
  return destinos(G, id, t).includes(b) ? null : 'No hay camino por territorio propio';
}
/** Viajar no gasta órdenes: una vez por turno, y ese turno ya no ataca. Si ahí hay otro, cambian de lugar. */
export function viajar(G, id, b, t = G.yo) {
  if (trabaViaje(G, id, b, t)) return false; const X = G.gen[id], a = X.k, o = G.T[b].g; if (o) { G.gen[o].k = null; delete G.T[b].g; } pon(G, id, b); X.mov = G.turno; delete X.nuevo; if (o) { if (a) pon(G, o, a); G.gen[o].mov = G.turno; } return true;
}
export function asciende(G, id, r) { const X = G.gen[id]; if (!debeRasgo(G, id) || !ofrece(id, X.ras).includes(r)) return false; X.ras.push(r); return true; }

/* ------------------------------------------------------------- batalla */

/** Saca al general del territorio porque se va con la tropa. */
export const parte = (G, id) => { pon(G, id, null); };
/** Llega con la tropa a un territorio propio. Si ahí ya manda otro, se queda donde estaba. */
export function acompaña(G, a, b, t) { const id = sale(G, a, t); if (!id || G.T[b].g) return null; pon(G, id, b); G.gen[id].mov = G.turno; delete G.gen[id].nuevo; return id; }

/**
 * Qué fue de los dos generales. Se llama con el territorio ya en manos del que ganó. R.gens = { [bando]: { cayo } } si se peleó; si la resolvieron los oficiales, se sortea.
 * Devuelve los renglones del parte, vistos por `G.yo`.
 */
export function cierreG(G, B, R, rnd = Math.random) {
  const out = [], de = B.contra; if (R.gana && G.T[B.a].g) { const q = G.T[B.a].g; delete G.T[B.a].g; G.gen[q].k = null; }
  for (const [gen, t, rival, gana, casa] of [[B.E.gen, B.por, de, R.gana, B.de], [B.D.gen, de, B.por, !R.gana, B.a]]) {
    const X = gen && G.gen[gen.id]; if (!X || t === ANA) continue; const g = GENERALES[gen.id], firma = X.ras.includes('firma'), mio = t === G.yo, suyo = rival === G.yo, n0 = nivelDe(X.xp);
    const cayo = R.solo ? rnd() < (gana ? 0.05 : 0.18) * (firma ? 0.5 : 1) : !!R.gens?.[t]?.cayo; let que = 'sigue';
    if (cayo) { const q = rnd(); que = gana || firma ? 'herido' : rival === ANA ? (q < 0.25 ? 'muerto' : 'herido') : q < 0.22 ? 'muerto' : q < 0.78 ? 'preso' : 'herido'; }
    else if (!gana && casa === B.a && !firma && rival !== ANA && !vecinos(B.a).some(([k]) => G.T[k].d === t) && rnd() < 0.5) que = 'preso';       // acorralado: no tuvo por dónde salir
    if (que !== 'muerto') { X.xp += (gana ? 3 : 1) + (R.solo ? 0 : 1) + (gana && casa === B.de && G.T[B.a].cap && G.T[B.a].cap !== t ? 2 : 0); }
    delete X.nuevo; pon(G, gen.id, null);
    if (que === 'sigue') { X.e = 'campo'; const q = hueco(G, t, gana ? B.a : casa); pon(G, gen.id, q); X.mov = G.turno; }
    else if (que === 'herido') { X.e = 'herido'; X.v = G.turno + (suyos(G, t).some((k) => G.T[k].hos) ? HERIDA - 1 : HERIDA); }
    else if (que === 'preso') { X.e = 'preso'; X.de = rival; } else X.e = 'muerto';
    if (que !== 'sigue') anota(G, 'gen', { t, id: gen.id, e: que, por: rival });
    if (mio || suyo) {
      if (que === 'herido') { if (mio) out.push({ t: `${g.n} cayó en el campo, pero salió con vida: vuelve en ${X.v - G.turno} turnos`, b: false }); else out.push({ t: `Heriste a ${g.n}, que mandaba enfrente`, b: true }); }
      if (que === 'preso') out.push(mio ? { t: `${g.n} cayó en manos enemigas`, b: false } : { t: `${g.n} quedó en tus manos`, b: true });
      if (que === 'muerto') out.push(mio ? { t: `${g.n} murió en la batalla`, b: false } : { t: `${g.n}, que mandaba enfrente, murió en la batalla`, b: true });
    }
    if (nivelDe(X.xp) > n0 && que !== 'muerto') { if (mio) out.push({ t: `${g.n} asciende a nivel ${nivelDe(X.xp)}: elegile un rasgo`, b: true }); else while (debeRasgo(G, gen.id)) asciende(G, gen.id, ofrece(gen.id, X.ras)[rnd() < 0.65 ? 0 : 1]); }
  }
  return out;
}

/* ---------------------------------------------------------- prisioneros */

export const presosDe = (G, t) => Object.keys(G.gen).filter((id) => G.gen[id].e === 'preso' && G.gen[id].de === t);
export const cautivos = (G, t) => deGen(G, t).filter((id) => G.gen[id].e === 'preso');
export const rescate = (G, id) => { const n = nivel(G, id); return [5 + 2 * n, 3 + 2 * n, 0]; };
const suelta = (G, id) => { const X = G.gen[id]; X.e = 'herido'; X.v = G.turno + 1; delete X.de; };
/** Pagar el rescate de uno: la plata va del dueño al que lo tiene. La paga el que quiere recuperarlo, o la cobrás vos si el preso es ajeno. */
export function trabaRescate(G, id) { const X = G.gen[id], t = GENERALES[id].f; if (X?.e !== 'preso') return 'No está preso'; if (!alcanza(G, t, rescate(G, id))) return t === G.yo ? 'No alcanzan los recursos' : 'No tienen con qué pagarlo'; if ((t === G.yo || X.de === G.yo) && G.ordenes < 1) return 'No quedan órdenes'; return null; }
export function rescatar(G, id) { if (trabaRescate(G, id)) return false; const c = rescate(G, id), t = GENERALES[id].f, d = G.gen[id].de; if (t === G.yo || d === G.yo) G.ordenes--; paga(G, t, c); if (G.F[d]) c.forEach((x, i) => { G.F[d].r[i] = Math.min(40, G.F[d].r[i] + x); }); suelta(G, id); anota(G, 'rescate', { t, id, de: d }); return true; }
/** Uno por uno. */
export function trabaCanje(G, a, b) { const A = G.gen[a], C = G.gen[b]; if (A?.e !== 'preso' || C?.e !== 'preso' || A.de !== GENERALES[b].f || C.de !== GENERALES[a].f) return 'No hay con quién'; return G.ordenes < 1 && (A.de === G.yo || C.de === G.yo) ? 'No quedan órdenes' : null; }
export function canjear(G, a, b) { if (trabaCanje(G, a, b)) return false; if (G.gen[a].de === G.yo || G.gen[b].de === G.yo) G.ordenes--; suelta(G, a); suelta(G, b); anota(G, 'canje', { t: GENERALES[a].f, de: GENERALES[b].f, a, b }); return true; }
/** Entre turno y turno: vuelven los heridos, algún preso se escapa y las otras facciones arreglan entre ellas. */
export function turnoG(G, rnd = Math.random) {
  for (const id in G.gen) {
    const X = G.gen[id], t = GENERALES[id].f; if (X.e === 'muerto') continue; if (!suyos(G, t).length) { pon(G, id, null); X.e = 'muerto'; continue; }
    if (X.e === 'herido' && X.v <= G.turno) { vuelve(G, id); X.mov = 0; if (t === G.yo) anota(G, 'vuelve', { t, id, k: X.k }); }
    else if (X.e === 'campo' && (X.k && G.T[X.k].d !== t)) pon(G, id, hueco(G, t));
    else if (X.e === 'preso') {
      const d = X.de; if (!suyos(G, d).length || rnd() < 0.04) { suelta(G, id); anota(G, 'escapa', { t, id, de: d }); continue; } if (t === G.yo || d === G.yo) continue;
      const o = cautivos(G, d).find((q) => G.gen[q].de === t); if (o && rnd() < 0.5) canjear(G, id, o); else if (rnd() < 0.25) rescatar(G, id);
    }
  }
}

/* ---------------------------------------------------------- los rivales */

/** La computadora: nombra cuando le sobra, y manda a cada uno adonde haga falta. `riesgo(k)`: cuánto peligra un territorio (1 es parejo). */
export function iaG(G, t, P, riesgo, rnd = Math.random) {
  for (const id of activos(G, t)) while (debeRasgo(G, id)) asciende(G, id, ofrece(id, G.gen[id].ras)[rnd() < 0.65 ? 0 : 1]);
  const S = suyos(G, t), X = G.F[t], falta = () => S.filter((k) => !G.T[k].g).map((k) => [k, k === P?.a ? 2.2 : riesgo(k)]).sort((a, b) => b[1] - a[1])[0];
  if (G.turno >= 3 && activos(G, t).length < plazasG(G, t) && rnd() < 0.4) { const L = porNombrar(G, t), c = costoG(G, t), f = falta(); if (L.length && f && X.r[0] - c[0] >= 5 && X.r[1] - c[1] >= 3) nombrar(G, L[(rnd() * L.length) | 0], f[0], t); }
  const libres = activos(G, t).filter((id) => G.gen[id].e === 'campo' && G.gen[id].mov !== G.turno).map((id) => [id, G.gen[id].k ? (G.gen[id].k === P?.a ? 2.2 : riesgo(G.gen[id].k)) : -1]).sort((a, b) => a[1] - b[1]);
  for (const [id, r] of libres) { const D = destinos(G, id, t), f = S.filter((k) => !G.T[k].g && D.includes(k)).map((k) => [k, k === P?.a ? 2.2 : riesgo(k)]).sort((a, b) => b[1] - a[1])[0]; if (f && f[1] > r + 0.35) viajar(G, id, f[0], t); }
}
/** Dónde está, en palabras. */
export const dondeG = (G, id) => { const X = G.gen[id]; return X.e === 'campo' ? (X.k ? `En ${DATO[X.k].n}` : 'En la reserva') : X.e === 'herido' ? `Se recupera: vuelve en ${Math.max(1, X.v - G.turno)} ${X.v - G.turno > 1 ? 'turnos' : 'turno'}` : X.e === 'muerto' ? 'Murió en la guerra' : 'En manos ajenas'; };
