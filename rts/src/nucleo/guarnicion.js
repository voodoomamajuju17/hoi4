/**
 * La cabeza de la computadora para lo que se ocupa y lo que apunta (ocupa.js). Va aparte del general para no enredarlo: estratega.js la llama en pocos lugares, y manda por `P.orden` como todo lo demás.
 *
 * - `reparte` (con cada vuelta del general): qué lugares del mapa le sirven ahora y a quién manda. Le sirven los que quedan cerca de donde espera el grueso, de lo que está por tomar o de un pueblo propio. A lo sumo tantos lugares y tal parte de la tropa: el resto pelea afuera.
 * - `cuida` (con cada vuelta de la tropa): el que no llegó, que vaya; el que ya no hace falta, afuera; y cuando la pared se viene abajo, afuera antes de que caiga.
 * - `amenaza`: lo que pesa un lugar del otro. Entra en la cuenta de cuánta fuerza hace falta para meterse ahí, al lado de los edificios que tiran.
 * - `rumbo` y `apunta`: para dónde pone un Cañón, y cuándo lo gira.
 * A lo que ocupó el otro se le tira de lejos con Artillería: es el mismo sitio que ya hacía contra las defensas (`sitia`), que ahora también mira los lugares.
 */
import { F, T, TIPOS, OCUPA } from './datos.js';
import { adentroDe, asomados, encerrado, enArco, libres, ritmo, servida, zanjaDe } from './ocupa.js';
import { giraA, QUIETA } from './marcha.js';
import { sabido } from './propio/cabeza.js';
import * as Cuentas from './cuentas.js';

/**
 * Por nivel. lugares: cuántos tiene a la vez, sin contar la Fortaleza · parte: hasta qué parte de lo que vale su tropa deja adentro · cerca: a cuántos metros de donde pelea · sale: con qué parte de la vida de la construcción saca a los suyos (0: nunca, caen con ella)
 * calma: segundos sin nadie cerca, y sin que le quede a mano, hasta dejarlo · ojo: segundos viendo que le vienen por afuera del arco hasta girar un Cañón
 */
const G = [null, { lugares: 1, parte: 0.2, cerca: 45, sale: 0, calma: 40, ojo: 9 }, { lugares: 2, parte: 0.25, cerca: 55, sale: 0.22, calma: 25, ojo: 4 }, { lugares: 3, parte: 0.3, cerca: 65, sale: 0.28, calma: 15, ojo: 1.5 }];
/** Cuánto le gusta cada uno, con cuántos se conforma, y cuánto más lejos que una casa lo va a buscar: el búnker, la trinchera y la nave están en el camino, lejos de los pueblos. El lanzacohetes de la nave vale más si el otro trae máquinas. */
const GUSTA = { casona: [2, 2, 1], bunker: [3, 1, 1.8], trinchera: [1.6, 4, 1.7], caida: [2, 1, 1.5], fortin: [4, 4, 1.1] };
const ADENTRO = 1.5, SOBRA = 25, VUELVE = 40;   // por cuánto vale el que tira desde adentro de una casa · metros de más, después del alcance, que mira un Cañón · segundos sin nadie hasta que vuelve a mirar a donde miraba
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));

/* ------------------------------------------------------------ mirar */
/** ¿Desde ahí tiran? Un arma con gente que la sirva, o gente en las ventanas. */
export const tira = (P, e) => { const t = P.tipo[e]; return F.arma[t] ? servida(P, e) : F.suyo[t] === 1 && P.suben[e] > 0; };
/** Hasta dónde llega lo que tira desde ahí. */
export const llega = (P, e) => (F.arma[P.tipo[e]] ? F.ran[P.tipo[e]] : F.ran[T.fus] + 1.42 * F.radio[P.tipo[e]]);
/** Los edificios de un bando y los lugares que tiene ocupados y tiran: la misma lista de siempre cuando no hay ninguno. `E`, quién pregunta: lo escondido que no vio no está. Lo suyo que se ocupa (`huecos`) y está vacío, tampoco: no tira. */
export function conLugares(P, b, E = null) { let L = P.huecos.length || (E && P.escondidos) ? P.edis[b].filter((e) => !(F.entran[P.tipo[e]] && !tira(P, e)) && (!E || sabido(E, e))) : null; for (const e of P.sitios) if (P.bando[e] === b && tira(P, e)) (L ??= P.edis[b].slice()).push(e); return L ?? P.edis[b]; }
const pesaUno = (P, e) => { const t = P.tipo[e], v = 0.4 + (0.6 * P.hp[e]) / P.hpMax[e]; let s = 0; if (F.suyo[t]) for (const i of asomados(P, e)) if (F.arma[P.tipo[i]]) s += F.precio[P.tipo[i]]; return ((F.arma[t] && servida(P, e) ? F.peso[t] * ritmo(P, e) : 0) + s * ADENTRO) * v; };
/** Lo que pesan los lugares ocupados por ese bando a menos de R metros. */
export function amenaza(P, b, x, z, R) { let v = 0; for (const S of [P.sitios, P.huecos]) for (const e of S) if (P.bando[e] === b && P.suben[e] && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < R * R) v += pesaUno(P, e); return v; }
/** El lugar ocupado por el otro que tiene más a mano la Artillería que espera en (x, z), o -1. */
export function paraArtilleria(P, b, x, z) { let m = -1, w = F.ran[T.art] + 20; for (const e of P.huecos.length ? [...P.sitios, ...P.huecos] : P.sitios) { if (P.bando[e] !== 1 - b || !P.suben[e] || F.zanja[P.tipo[e]] || !(P.visto[e] > 0)) continue; const d = lejos(P.x[e], P.z[e], x, z); if (d < w) { w = d; m = e; } } return m; }
/** Una trinchera donde se pueda cubrir la gente que espera ahí: no hace falta mandarla a ocupar, con pararse adentro alcanza. */
export function zanjaCerca(P, b, x, z, r) { let p = null, w = r; for (const e of P.fosos.length ? [...P.sitios, ...P.fosos.filter((e) => P.bando[e] === b && P.obra[e] >= 1)] : P.sitios) if (F.zanja[P.tipo[e]] && P.bando[e] !== 1 - b) { const d = lejos(P.x[e], P.z[e], x, z); if (d < w) { w = d; p = { x: P.x[e], z: P.z[e] }; } } return p; }

/* ------------------------------------------------------------ ocupar */
/** Los lugares por los que pelea ahora: donde espera el grueso, lo que está por tomar si ya llegó, y los pueblos propios que le quedan de frente o tienen a alguien encima. */
function focos(E) {
  const P = E.P, b = E.bando, M = E.main, L = []; if (M.ids.length) { if (M.st === 'aguanta' && !M.dentro) L.push({ x: M.x, z: M.z }); else if (M.st === 'va' && !M.T.prisa && lejos(M.cx, M.cz, M.T.x, M.T.z) < 85) L.push({ x: M.T.x, z: M.T.z }); }
  if (E.flaco) return L; let q = null, a = -1e9; for (const p of E.afuera(true)) { const d = E.adel(p.x, p.z); if (P.pesa(1 - b, p.x, p.z, 110) > 100) L.push(p); else if (d > a) { a = d; q = p; } } if (q) L.push(q); return L;
}
const aMano = (P, m, L) => { let d = 1e9; for (const f of L) d = Math.min(d, lejos(P.x[m], P.z[m], f.x, f.z)); return d; };
/** Suelta a los que quedaban de ese lugar: vuelven al grueso caminando. `saca`: si están adentro, que salgan. */
function deja(E, m, saca = true) {
  const P = E.P, g = E.guarda.get(m); E.guarda.delete(m); if (!g) return; if (saca && P.vivo[m] && P.gen[m] === g.gen && P.bando[m] === E.bando && P.suben[m]) P.orden(E.bando, { q: 'salir', edif: m });
  for (const i of g.ids) { const u = E.de.get(i); if (u?.sq === g) Object.assign(u, { sq: E.main, lleg: false, o: '' }); }
}
/** ¿Está adentro (o en esa zanja)? */
const metido = (P, i, m) => zanjaDe(P, i) === m || (encerrado(P, i) && P.tarea[i] === m);

export function cuida(E) {
  const P = E.P, b = E.bando, t = P.t, K = G[E.nivel]; if (!P.sitios.length && !E.guarda.size) return; const L = E.guarda.size ? focos(E) : null;
  for (const [m, g] of [...E.guarda]) {
    g.ids = g.ids.filter((i) => P.vivo[i] && E.de.get(i)?.gen === P.gen[i] && E.de.get(i).sq === g); if (!g.ids.length || !P.vivo[m] || P.gen[m] !== g.gen || P.bando[m] === 1 - b) { deja(E, m); continue; }
    const X = P.x[m], Z = P.z[m], cae = P.hp[m] / P.hpMax[m], gente = P.pesa(1 - b, X, Z, 70); if (K.sale && cae < K.sale && t - P.golpeT[m] < 3 && !F.zanja[P.tipo[m]]) { E.evita.set(m, t + 90); deja(E, m); continue; }
    if (gente || aMano(P, m, L) < K.cerca * (GUSTA[TIPOS[P.tipo[m]]]?.[2] ?? 1) + 20) g.t = t; if (t - g.t > K.calma) { deja(E, m); continue; }
    const van = g.ids.filter((i) => !metido(P, i, m) && !(P.manda[i]?.entra === m) && (P.ord[i] === 0 || t - E.de.get(i).t > 12) && P.marcha[i] === QUIETA); if (!van.length) continue;   // el que se quedó por el camino
    if (t - g.t0 > 45 && !g.ids.some((i) => metido(P, i, m))) { E.evita.set(m, t + 60); deja(E, m); continue; } for (const i of van) E.de.get(i).t = t; if (!manda(E, van, m)) for (const i of van) Object.assign(E.de.get(i), { sq: E.main, lleg: false, o: '' });
  }
  // se achicó la tropa y quedó demasiada adentro: vuelve la guardia más grande de las que no tienen a nadie encima
  if (E.guarda.size) { let v = 0, m = -1, w = 0; for (const [e, g] of E.guarda) { const c = E.suma(g.ids); v += c; if (c > w && !P.pesa(1 - b, P.x[e], P.z[e], 70)) { w = c; m = e; } } if (m >= 0 && v > OCUPA.achica * K.parte * E.suma(E.ej)) { E.evita.set(m, t + 60); deja(E, m); } }
}
function manda(E, ids, m) { const P = E.P, f = P.conLey ? E.ley.ia.ordena : null, L = f ? f(E, ids, { q: 'ocupar', x: P.x[m], z: P.z[m], blanco: m }) : ids; return L.length > 0 && P.orden(E.bando, { q: 'ocupar', ids: L, blanco: m }); }

export function reparte(E) {
  const P = E.P, b = E.bando, o = 1 - b, K = G[E.nivel], M = E.main; if (!P.sitios.length || !M.ids.length || M.st === 'huye' || E.punta || E.guarda.size > K.lugares || (E.alarma && E.alarma.p > 220)) return;
  const L = focos(E); if (!L.length) return; let hay = K.parte * E.suma(E.ej); for (const g of E.guarda.values()) hay -= E.suma(g.ids);
  let pesado = 0, todo = 1, art = 0; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], t = P.tipo[i]; if (!F.arma[t]) continue; todo += F.precio[t]; if (F.clase[t]) pesado += F.precio[t]; }
  const C = M.ids.filter((i) => { const u = E.de.get(i); return u.sq === M && u.cura < 0 && F.inf[P.tipo[i]] && P.hp[i] > 0.5 * P.hpMax[i]; }), S = [];
  for (const m of P.sitios) {
    const k = TIPOS[P.tipo[m]], [g, pide, mas] = GUSTA[k] ?? [0, 1, 1], d = aMano(P, m, L), X = P.x[m], Z = P.z[m]; if (!g || E.guarda.has(m) || P.bando[m] === o || (E.evita.get(m) ?? 0) > P.t || d > K.cerca * mas || libres(P, m) < pide || (!F.zanja[P.tipo[m]] && P.hp[m] < 0.35 * P.hpMax[m])) continue;
    if (P.pesa(o, X, Z, 32) > MANO) continue; art = 0; for (const i of P.cerca(X, Z, 75, o)) if (P.tipo[i] === T.art) art++; if (art > 1) continue;   // con el otro en la puerta no se llega, y con su Artillería enfrente es una trampa
    const f = L.reduce((p, q) => (lejos(q.x, q.z, X, Z) < lejos(p.x, p.z, X, Z) ? q : p)), v = g * (k === 'caida' ? 0.4 + 1.6 * (pesado / todo) : 1) * (enArco(P, m, E.ax * 40 + f.x - X, E.az * 40 + f.z - Z) ? 1 : 0.35); if (v < 0.8) continue; S.push({ m, pide, v: v / (1 + d / (60 * mas)) });
  }
  S.sort((x, y) => y.v - x.v || x.m - y.m);
  for (const { m, pide } of S) {
    if (!cabe(E, m)) continue; const X = P.x[m], Z = P.z[m], cerca = C.filter((i) => E.de.get(i).sq === M && lejos(P.x[i], P.z[i], X, Z) < 100).sort((i, j) => E.dista(i, { x: X, z: Z }) - E.dista(j, { x: X, z: Z }) || i - j), van = []; let v = 0; for (const i of cerca) { if (van.length >= libres(P, m)) break; const w = E.vale(i); if (v + w > hay) break; v += w; van.push(i); }
    if (van.length < pide || M.ids.length - van.length < 3 || !manda(E, van, m)) continue; hay -= v; const g = { n: 'guardia', gen: P.gen[m], ids: van, t: P.t, t0: P.t }; for (const i of van) Object.assign(E.de.get(i), { sq: g, lleg: true, o: '', t: P.t }); E.guarda.set(m, g); E.junta(M);
  }
}
/** Le queda cupo para ése. La Fortaleza va aparte: si no, cuando hay con quién tomarla los cupos ya se fueron en casas. */
function cabe(E, m) { let n = 0; for (const g of E.guarda.keys()) if (TIPOS[E.P.tipo[g]] !== 'fortin') n++; return TIPOS[E.P.tipo[m]] === 'fortin' || n < G[E.nivel].lugares; }
const MANO = 60;   // hasta cuánto del otro al lado de la puerta no asusta

/* ------------------------------------------------------------ apuntar */
/** Por dónde le vendrían a uno que esté en (x, z): el camino más corto desde la casa del otro, a cincuenta metros de ahí. Si ya hay alguien cerca, hacia ése. */
export function rumbo(E, x, z) {
  const P = E.P, N = P.nav, o = 1 - E.bando, O = P.mapa.bases[o], g = gente(P, o, x, z, 100, () => true); if (g) return g; N.mide(1, N.cercana(1, O.x, O.z, N.mayor[1]), 2 * E.largo); let m = null, w = Infinity;
  for (let k = 0; k < 24; k++) { const px = x + 50 * Cuentas.sin((k * Math.PI) / 12), pz = z + 50 * Cuentas.cos((k * Math.PI) / 12); if (!E.pisable(px, pz)) continue; const d = N.medido(N.celdaDe(px, pz)); if (d < w) { w = d; m = { x: px, z: pz }; } } return m ?? { x: O.x, z: O.z };
}
/** El medio de los del otro que andan por ahí, según lo que valen. null: nadie. */
function gente(P, o, x, z, r, si) { let v = 0, a = 0, c = 0; for (const i of P.cerca(x, z, r, o)) { const t = P.tipo[i]; if (F.edif[t] || !F.arma[t] || F.clase[t] === 2 || !si(i)) continue; const w = F.precio[t]; v += w; a += P.x[i] * w; c += P.z[i] * w; } return v ? { x: a / v, z: c / v, v } : null; }
/** Cada Cañón propio: si lo que viene está afuera de su arco y adentro no hay casi nadie, se lo gira. Cuando no queda nadie, vuelve a mirar por donde se viene. */
export function apunta(E) {
  const P = E.P, b = E.bando, t = P.t, K = G[E.nivel];
  for (const e of P.edis[b]) {
    const k = P.tipo[e]; if (!F.arco[k] || F.fijo[k] || P.obra[e] < 1 || P.vira[e] > 0) continue; let q = E.giros.get(e); if (!q || q.gen !== P.gen[e]) E.giros.set(e, (q = { gen: P.gen[e], a: P.mira[e], ve: 0, t }));
    const X = P.x[e], Z = P.z[e], R = F.ran[k] + SOBRA, fuera = gente(P, 1 - b, X, Z, R, (i) => !enArco(P, e, P.x[i] - X, P.z[i] - Z)), al = fuera && gente(P, 1 - b, X, Z, R, (i) => enArco(P, e, P.x[i] - X, P.z[i] - Z));
    if (!fuera) { if (P.blanco[e] >= 0) q.t = t; q.ve = 0; if (t - q.t > VUELVE && Math.abs(giraA(P.mira[e], q.a)) > 0.3) { P.orden(b, { q: 'girar', edif: e, x: X + 40 * Cuentas.sin(q.a), z: Z + 40 * Cuentas.cos(q.a) }); q.t = t; } continue; }
    if ((al?.v ?? 0) * 1.6 > fuera.v) { q.ve = 0; q.t = t; continue; } q.ve ||= t; if (t - q.ve < K.ojo) continue; q.ve = 0; q.t = t; P.orden(b, { q: 'girar', edif: e, x: fuera.x, z: fuera.z });
  }
}
