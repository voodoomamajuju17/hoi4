/**
 * La flota de la computadora (plan/AGUA.md, parte 10, puntos 3 a 7). Cuelga de `Flota` (flota.js), que es la que pesca y cruza: `compra` va con lo de la base y `manda`, con lo de la tropa. En un campo seco no existe.
 *
 * - Son dos cuentas de fuerza aparte: los barcos no están en `E.ej`, así que no suman para un asalto, para rendirse ni para tomar un pueblo; y acá, cuánto puede cada flota contra la otra lo dice la rueda (`GANA`).
 * - No hace trampa: cuenta los barcos que ve (escondite.js) y los que vio hace menos de `recuerda` segundos, donde los vio.
 * - Es un solo grupo, y hace lo primero de esta lista que haya: `cura` a los averiados en el Astillero; `cuida` lo propio que está en el agua; va contra los que cruzan; va 40 metros adelante de los suyos que cruzan; busca a la flota del otro si le gana; sus pesqueros;
 *   `castiga` con los Cruceros lo que esté cerca del agua, y primero lo que hay en el pueblo del otro lado; y si no hay nada de eso, espera entre los pesqueros y el otro.
 * - No se compra de gusto: con el otro sin nada en el agua, las Escoltas de `m.escolta` y basta. Si el otro ya tiene cuatro pueblos, ningún barco. Y si el mar se perdió (`perdio`), tampoco: Artillería, un Nido al lado del Astillero, y Naves, que son lo que le gana a un Crucero.
 *
 * `m.flota` en 0 (tools/cruces.mjs: `COMUN+flota=0`): pesca y cruza, y no hace un solo barco de guerra.
 */
import { F, T, TIPOS, UNI, LADO, CELDA, BARCO } from '../datos.js';
import { alBorde, guardias } from '../edificios.js';
import { seLoVe } from '../escondite.js';
import { atraque, muelle, GUARDADO } from './pesca.js';
import * as Cuentas from '../cuentas.js';

const ESC = T.esc, SUB = T.sub, CRU = T.cru, NAV = T.nav, CLASES = ['esc', 'sub', 'cru'], lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));
/** Cuánto rinde la plata de la fila contra la de la columna [de la rueda medida, pruebas/rueda.mjs, a ojo pasada a factor]. */
const GANA = { esc: { esc: 1, sub: 1.6, cru: 0.45, nav: 2.2 }, sub: { esc: 0.6, sub: 0.7, cru: 2.4, nav: 0 }, cru: { esc: 1.8, sub: 0.4, cru: 1, nav: 0 }, nav: { esc: 0.45, sub: 3, cru: 3, nav: 1 } };
/**
 * [todo a ojo] recuerda: segundos que cuenta al que dejó de ver · cerca: metros a los que un barco del otro molesta lo propio · pelea y huye: a partir de qué ventaja va a buscar, y con cuál se vuelve · averiado y sano: con qué parte de la vida va al Astillero, y con cuál sale
 * muelle: lo que pesa un Astillero contra Escoltas y Submarinos (al Crucero no lo alcanza) · adelante: metros adelante de los que cruzan · tope: lo más que se lleva la flota de toda la tropa, aunque el otro tenga más · otra: segundos sin comprar después de perder el mar
 * alcance: hasta a cuántos metros del agua honda llega un Crucero a castigar (un poco menos que su tiro)
 */
export const ARMADA = { recuerda: 75, cerca: 75, pelea: 1.15, huye: 0.6, averiado: 0.42, sano: 0.92, muelle: 380, adelante: 40, tope: 0.42, otra: 240, alcance: 49, solo: 0.7 };

export class Armada {
  constructor(M) { this.M = M; this.E = M.E; this.vistos = new Map(); this.de = new Map(); this.curan = new Set(); this.eran = 0; this.perdio = -1; this.tHuye = [-1, -1]; this.que = ''; this.algo = false; this.honda = new Map(); this.S = []; Object.assign(M.hizo, { barcos: 0, perdidos: 0, hundio: 0, castigo: 0, perdioMar: null }); }
  get puede() { const E = this.E; return !!(E.m.flota && E.m.mar && E.P.mar); }
  /** Los barcos de guerra propios, vivos. */
  mios() { const P = this.E.P; return this.E.otros.filter((i) => F.red[P.tipo[i]] === BARCO && F.arma[P.tipo[i]]); }
  /** Los del otro que ve o vio hace poco: `{ i, k, v, x, z, ve }`. */
  mira() {
    const E = this.E, P = E.P, b = E.bando, o = 1 - b, t = P.t, V = this.vistos;
    for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.red[P.tipo[i]] === BARCO && F.arma[P.tipo[i]] && seLoVe(P, b, i)) V.set(i, { i, gen: P.gen[i], t, k: TIPOS[P.tipo[i]], v: E.vale(i), x: P.x[i], z: P.z[i] }); }
    this.S.length = 0; for (const [i, q] of V) { if (!P.vivo[i] || P.gen[i] !== q.gen) { V.delete(i); this.M.hizo.hundio++; } else if (t - q.t > ARMADA.recuerda) V.delete(i); else { q.ve = q.t === t; this.S.push(q); } } return this.S;
  }
  /** Lo que puede una flota contra otra. `A` y `B`: listas de `{ k, v }`. Contra nadie, lo que vale. */
  poder(A, B) { let s = 0, w = 0; for (const q of B) w += q.v; for (const p of A) { if (!w) { s += p.v; continue; } let g = 0; for (const q of B) g += (q.v / w) * GANA[p.k][q.k]; s += p.v * g; } return s; }
  /** Lo del bando `b` que desde tierra le tira a lo que ande en ese punto del agua: sus defensas, el Astillero y la tropa que le hace algo a un barco. */
  costa(b, x, z, mas = 6) {
    const E = this.E, P = E.P; let v = 0; for (const e of P.edis[b]) { const t = P.tipo[e]; if (!F.arma[t] || P.obra[e] < 1 || F.contra[t][ESC] < 0.15 || lejos(P.x[e], P.z[e], x, z) > F.ran[t] + mas) continue; v += F.muelle[t] ? ARMADA.muelle : F.peso[t] * (t === T.nido ? 0.6 : 1.2); }
    for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], t = P.tipo[i]; if (F.arma[t] && F.red[t] !== BARCO && !P.fuera[i] && !P.flota[i] && F.contra[t][ESC] >= 0.5 && lejos(P.x[i], P.z[i], x, z) < F.ran[t] + mas) v += E.vale(i); } return v;
  }
  /** Con cuánta ventaja se pelea en ese punto: la flota `A` y lo que la ayude desde tierra, contra lo del otro que hay a 90 metros. Más de 1, se gana. */
  ventaja(A, x, z) { const b = this.E.bando, N = this.S.filter((q) => lejos(q.x, q.z, x, z) < 90); return (this.poder(A, N) + (N.length ? 0.8 * this.costa(b, x, z) : 0) + 1) / (this.poder(N, A) + this.costa(1 - b, x, z) + 1); }
  fila(L) { const P = this.E.P; return L.map((i) => ({ k: TIPOS[P.tipo[i]], v: this.E.vale(i) })); }

  /* ------------------------------------------------------------ qué se compra */
  /** Lo del mar en la lista de guerra. Lo que vale la flota va contra lo que vale la tropa: `m.flota`, y más si el otro tiene más barcos, hasta `ARMADA.tope`. */
  /** Cuántas Escoltas tiene siempre. Ninguna si el otro no anda en el agua ni la cruza ni tiene Naves; una si pesca o cruza, que alcanza para correrle los pesqueros y cuidar los de casa; las de `m.escolta`, cuando el otro ya sacó un barco de guerra o tiene Naves. */
  escoltas(suya) { const E = this.E, P = E.P, o = 1 - E.bando; if (suya > 0 || this.M.hizo.hundio || this.M.hizo.perdidos) return E.m.escolta; for (let a = 0; a < P.cuantas[o]; a++) if (P.tipo[P.lista[o][a]] === NAV) return E.m.escolta; return this.algo ? 1 : 0; }
  compra({ guerra, haz, obra }) {
    const E = this.E, P = E.P, b = E.bando, o = 1 - b, m = E.m, t = P.t, n = E.n; if (!this.puede || t < m.flota0 || !E.hay.astillero) return; const S = this.S, plata = CLASES.reduce((s, k) => s + (n[k] ?? 0) * UNI[k].val, 0), suya = S.reduce((s, q) => s + q.v, 0), tierra = P.pesa(b);
    if (this.perdio > t) return void this.enTierra(guerra, obra); const A = E.que('esc'); if (!A.length || (n.pesq ?? 0) < Math.min(m.pesqYa, m.pesq) || E.pueblosDe(o) >= 4 || (E.flaco && !suya) || E.alarma?.p > 400) return;
    let botes = 0; for (let a = 0; a < P.cuantas[o]; a++) if (F.pesca[P.tipo[P.lista[o][a]]]) botes++; this.algo = suya > 0 || botes > 0 || P.cruza[o] === 1;
    // sin nadie enfrente, nada, o un Crucero si en tierra va ganando. Con alguien, una parte de la tropa; y si tiene más barcos, lo que haga falta para alcanzarlo, hasta el tope
    const poco = this.escoltas(suya) * UNI.esc.val, todo = tierra + plata, castiga = m.crucero && P.eco[b].et >= 3 && tierra > (this.algo ? 0.95 : ARMADA.solo) * P.pesa(o) && suya <= 0.5 * plata ? this.blancos().reduce((s, q) => s + q.w, 0) > 2 : false;
    let cru = 0; for (const q of S) if (q.k === 'cru') cru += q.v; const caza = cru > (n.sub ?? 0) * UNI.sub.val && this.abre('sub');   // a un Crucero, un Submarino: es lo único que lo saca barato
    const meta = Math.max(poco, caza ? Math.min(plata + UNI.sub.val, 1.4 * ARMADA.tope * todo) : 0, suya > 0 ? m.flota * todo : 0, Math.min(1.25 * suya, ARMADA.tope * todo), castiga ? poco + (1 + (!this.algo && tierra > P.pesa(o))) * UNI.cru.val : 0); const k = this.cual(S, n, castiga); if (!k || plata + 0.6 * UNI[k].val > meta) return; haz(guerra, A[0], k);
  }
  /** Cuál. Escoltas siempre, que son las que ven submarinos y bajan Naves; Cruceros si el otro tiene Escoltas; Submarinos si tiene Cruceros. */
  cual(S, n, castiga) {
    const E = this.E, P = E.P, m = E.m, o = 1 - E.bando, v = { esc: 0, sub: 0, cru: 0, nav: 0 }; for (const q of S) v[q.k] += q.v; for (let a = 0; a < P.cuantas[o]; a++) if (P.tipo[P.lista[o][a]] === NAV) v.nav += 0.35 * UNI.nav.val;
    if ((n.esc ?? 0) < this.escoltas(v.esc + v.sub + v.cru)) return this.abre('esc') ? 'esc' : null; if (v.cru > (n.sub ?? 0) * UNI.sub.val && this.abre('sub')) return 'sub'; const hay = (k) => (n[k] ?? 0) * UNI[k].val, q = { esc: v.sub * 0.9 + v.nav * 0.7 + 0.25 * v.esc + (this.algo ? 120 : 0), cru: v.esc * 0.9 + (castiga ? 2 * UNI.cru.val : 0) + 0.2 * v.cru, sub: v.cru * 0.9 };
    let r = null, w = -Infinity; for (const k of CLASES) { if (!this.abre(k) || !q[k]) continue; const d = q[k] - hay(k); if (d > w) { w = d; r = k; } } return r;
  }
  /** ¿Lo puede botar ya, según su ley y su etapa? */
  abre(k) { const { P, bando: b } = this.E, c = P.ley[b].cosa(P, b, k); return !!c && !c.verbo && P.eco[b].et >= c.et && this.E.que(k, false).length > 0; }
  /** Se perdió el mar: un Nido al lado del Astillero, que frena a las Escoltas. Lo otro, en `contra`. */
  enTierra(guerra, obra) {
    const E = this.E, P = E.P, b = E.bando, A = P.edis[b].find((e) => F.muelle[P.tipo[e]] && P.obra[e] >= 1); if (A === undefined || !E.hay.cuartel) return; const x = P.x[A], z = P.z[A];
    if (!P.edis[b].some((e) => P.tipo[e] === T.nido && lejos(P.x[e], P.z[e], x, z) < 32) && guardias(P, b) < 4 && !P.pesa(1 - b, x, z, 90)) obra(guerra, 'nido', 1, () => E.lugar('nido', x, z, 26, (a, c) => { const k = P.mar.cercana(0, a, c, P.mar.mayor[0]); return lejos(a, c, x, z) * 0.5 + lejos(a, c, P.mar.cx(k), P.mar.cz(k)); }), false);
  }
  /** Lo que se corre de la mezcla de tierra (`Estratega.contra`): perdido el mar, Naves contra lo que no tenga Escoltas alrededor, y Artillería si le están castigando la costa. */
  contra(r) {
    if (!this.puede || !this.S.length) return; const v = { esc: 0, sub: 0, cru: 0 }; for (const q of this.S) v[q.k] += q.v; const todo = v.esc + v.sub + v.cru; if (this.perdio <= this.E.P.t && v.cru < 1000) return;
    if (r.nav !== undefined && this.E.n.nav * UNI.nav.val < 1.2 * todo + 1) r.nav += Math.max(0, 14 * (1 - (1.8 * v.esc) / todo)); if (r.art !== undefined && v.cru) r.art += 8;
  }

  /* ------------------------------------------------------------ qué hace */
  manda() {
    const E = this.E, P = E.P, b = E.bando, t = P.t; if (!this.puede) return; const S = this.mira(), L = this.mios(); this.M.hizo.barcos = CLASES.reduce((s, k) => s + (P.eco[b].hechas[k] ?? 0), 0);
    if (L.length < this.eran) this.M.hizo.perdidos += this.eran - L.length; const cayo = L.length < this.eran; this.eran = L.length; for (const i of this.de.keys()) if (!P.vivo[i] || P.gen[i] !== this.de.get(i).gen) { this.de.delete(i); this.curan.delete(i); }
    // ¿se perdió el mar? Se quedó sin nada, o con mucho menos, y el otro tiene con qué
    const suya = S.reduce((s, q) => s + q.v, 0), A = this.fila(L); if (suya > 380 && (cayo || this.perdio > t || this.M.hizo.perdidos) && this.poder(A, S) < 0.4 * this.poder(S, A)) { if (this.perdio <= t) this.M.hizo.perdioMar ??= Math.round(t); this.perdio = Math.max(this.perdio, t + ARMADA.otra * 0.5); }
    this.naves(S); if (!L.length) return;
    // los averiados, al Astillero, quietos: ahí se arreglan y además los cubre
    for (const i of L) { const p = P.hp[i] / P.hpMax[i]; if (this.curan.has(i) ? p > ARMADA.sano : p >= ARMADA.averiado) { this.curan.delete(i); continue; } const e = muelle(P, b, P.x[i], P.z[i], true); if (e < 0) { this.curan.delete(i); continue; } this.curan.add(i); const k = atraque(P, e); this.dale([i], { q: 'mover', x: P.mar.cx(k), z: P.mar.cz(k), r: 14, n: 'cura' }); }
    const van = L.filter((i) => !this.curan.has(i)); if (!S.length) { this.va(van.filter((i) => P.tipo[i] !== CRU)); this.va(van.filter((i) => P.tipo[i] === CRU)); } else this.va(van);   // con el mar vacío, las Escoltas a los pesqueros y los Cruceros a la costa; si hay con quién pelear, todos juntos
  }
  va(van) { const P = this.E.P; if (!van.length) return; let cx = 0, cz = 0; for (const i of van) { cx += P.x[i] / van.length; cz += P.z[i] / van.length; } this.lleva(van, this.tarea(van, cx, cz)); }
  /** El punto de agua por donde anda toda la flota (la honda, si hay Cruceros) más cercano a ese lugar. */
  enElAgua(x, z, c = 1) { const N = this.E.P.mar, k = N.cercana(c, x, z, N.mayor[c]); return { x: N.cx(k), z: N.cz(k) }; }
  tarea(van, cx, cz) {
    const E = this.E, P = E.P, b = E.bando, o = 1 - b, t = P.t, S = this.S, A = this.fila(van), v = A.reduce((s, q) => s + q.v, 0), N = P.mar, cru = van.filter((i) => P.tipo[i] === CRU), casa = this.casa();
    const ir = (n, x, z, r = 16) => ({ n, q: 'avanzar', ...this.enElAgua(x, z, cru.length ? 1 : 0), r }), corre = () => ({ ...ir('huye', casa.x, casa.z, 18), q: 'mover' });
    // encima tiene más de lo que puede: a casa, donde ayuda el Astillero
    const g = cru.length ? 1 : 0; if (this.tHuye[g] > t) return corre(); const aca = this.ventaja(A, cx, cz); if (aca < ARMADA.huye && lejos(cx, cz, casa.x, casa.z) > 45) { this.tHuye[g] = t + 14; return corre(); }
    // lo propio que está en el agua: los pesqueros, los que cruzan y los Astilleros. El barco del otro que ande cerca de eso, si se le gana
    const mio = [...this.M.botes().filter((i) => P.oficio[i] !== GUARDADO), ...P.lista[b].subarray(0, P.cuantas[b]).filter((i) => P.flota[i]), ...P.edis[b].filter((e) => F.muelle[P.tipo[e]])]; let m = null, w = Infinity;
    for (const q of S) { if (q.t < t - 20 || !mio.some((i) => lejos(P.x[i], P.z[i], q.x, q.z) < ARMADA.cerca)) continue; const d = lejos(q.x, q.z, cx, cz); if (d < w && this.ventaja(A, q.x, q.z) > 0.8) { w = d; m = q; } } if (m) return ir('cuida', m.x, m.z, 12);
    // los del otro que van a flote, si no están abajo de sus cañones: es el momento de agarrarlos
    w = 260; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!P.flota[i] || P.tipo[i] === T.obr) continue; const d = lejos(P.x[i], P.z[i], cx, cz) - 0.1 * E.vale(i); if (d < w && this.ventaja(A, P.x[i], P.z[i]) > 1.4) { w = d; m = { x: P.x[i], z: P.z[i] }; } } if (m) return ir('caza', m.x, m.z, 12);
    // los propios que cruzan, o están por cruzar: adelante de ellos, del lado de donde puede venir el otro
    for (const q of E.sqs) { const I = q.st === 'va' && q.T?.pt !== undefined ? this.M.lejanas.get(q.T.pt) : undefined; if (!I || !(q.T.cruzo ? t - q.T.cruzo < 60 : lejos(q.cx, q.cz, I.playa.x, I.playa.z) < 60)) continue; const d = lejos(I.playa.x, I.playa.z, I.baja.x, I.baja.z) || 1, f = Math.min(0.7, ARMADA.adelante / d); return ir('cruce', I.playa.x + (I.baja.x - I.playa.x) * f + E.ax * 22, I.playa.z + (I.baja.z - I.playa.z) * f + E.az * 22); }
    // la flota del otro, si la ve y le gana
    w = 400; for (const q of S) { if (!q.ve) continue; const d = lejos(q.x, q.z, cx, cz); if (d < w && this.ventaja(A, q.x, q.z) > ARMADA.pelea) { w = d; m = q; } } if (m) return ir('busca', m.x, m.z, 12);
    // con Cruceros, lo que esté cerca del agua: uno por vez, y los demás al lado de ellos
    if (cru.length && !(S.length && aca < (this.que ? 0.8 : 1))) { const q = this.blanco(cx, cz, A); if (q) { this.M.hizo.castigo += this.que === `c${q.e}` ? 0 : 1; this.que = `c${q.e}`; return { n: `castiga${q.e}`, q: 'atacar', blanco: q.e, x: q.x, z: q.z, r: 1e9, al: cru[0] }; } } if (cru.length) this.que = '';
    // sus pesqueros, donde no los cuide más de lo que lleva
    w = 500; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!F.pesca[P.tipo[i]] || P.fuera[i]) continue; const d = lejos(P.x[i], P.z[i], cx, cz); if (d < w && this.ventaja(A, P.x[i], P.z[i]) > 1.2) { w = d; m = { x: P.x[i], z: P.z[i] }; } } if (m) return ir('pesqueros', m.x, m.z, 12);
    // sin nada a mano: a taparle el campo donde pesca, un poco afuera de sus cañones; el pesquero que ve un barco de guerra no sale
    const f = this.tapa(A, cx, cz); if (f) return ir('tapa', f.x, f.z, 20);
    return ir('espera', ...this.puesto(casa), 20);
  }
  /** El fondeadero: el agua de su Astillero, o la de la base si no hay. */
  casa() { const E = this.E, P = E.P, e = muelle(P, E.bando, E.B.x, E.B.z, true), k = e >= 0 ? atraque(P, e) : -1; return k >= 0 ? { x: P.mar.cx(k), z: P.mar.cz(k) } : this.enElAgua(E.B.x, E.B.z); }
  /** Dónde espera: entre los pesqueros que están afuera y el otro. */
  puesto(casa) { const E = this.E, P = E.P, B = this.M.botes().filter((i) => P.marDe[i] >= 0).map((i) => P.mares[P.marDe[i]]), n = B.length || 1, x = B.length ? B.reduce((s, c) => s + c.x, 0) / n : casa.x, z = B.length ? B.reduce((s, c) => s + c.z, 0) / n : casa.z; return [Math.round((x + E.ax * 26) / 12) * 12, Math.round(z / 12) * 12 - 10]; }
  /** El campo del otro donde plantarse, o null: si él pesca, si no se le ve nada armado cerca, y si ahí no manda él. */
  tapa(A, cx, cz) {
    const E = this.E, P = E.P, o = 1 - E.bando, B = P.mapa.bases[o]; let hay = false; if (A.some((q) => q.k === 'cru')) return null; for (let a = 0; a < P.cuantas[o] && !hay; a++) hay = F.pesca[P.tipo[P.lista[o][a]]] === 1; if (!hay || this.S.length) return null;
    let m = null, w = Infinity; for (const c of P.mares) { if (c.q <= 0 || lejos(c.x, c.z, B.x, B.z) > 170) continue; for (const [a, d] of [[0, 0], [26, 0], [-26, 0], [0, 26], [0, -26], [0, -44]]) { const q = this.enElAgua(c.x + a, c.z + d); if (this.costa(o, q.x, q.z, 10)) continue; const l = lejos(q.x, q.z, c.x, c.z) * 3 + 0.3 * lejos(q.x, q.z, cx, cz); if (l < w) { w = l; m = q; } } } return m;
  }
  /** A cuántos metros de su pared está el agua donde entra un Crucero. Se saca una vez por edificio. */
  agua(e) { const P = this.E.P, c = e * 65536 + P.gen[e]; let q = this.honda.get(c); if (!q) { const N = P.mar, k = N.cercana(1, P.x[e], P.z[e], N.mayor[1]); q = { x: N.cx(k), z: N.cz(k), d: alBorde(P, e, N.cx(k), N.cz(k)) }; if (this.honda.size > 300) this.honda.clear(); this.honda.set(c, q); } return q; }
  /** Lo del otro que un Crucero puede castigar desde el agua: `{ e, x, z, w }`. Adelante, lo que tira y lo que hay en el pueblo del otro lado (así se vacía, y va la partida a tomarlo). */
  blancos() {
    const E = this.E, P = E.P, b = E.bando, L = []; for (const e of [...P.edis[1 - b]]) { const t = P.tipo[e], q = this.agua(e); if (q.d > ARMADA.alcance || !seLoVe(P, b, e)) continue; L.push({ e, x: q.x, z: q.z, w: (E.allende(e) || (P.alLado[e] >= 0 && E.allende(P.alLado[e])) ? 3 : 1) * (F.muelle[t] ? 1.6 : t === T.canon || t === T.nido ? 1.5 : F.baja[t] || t === T.pueblo ? 1.2 : F.linea[t] ? 0.2 : 0.8) }); } return L;
  }
  blanco(cx, cz, A) { let m = null, w = 0; const P = this.E.P; for (const q of this.blancos()) { if (this.S.length && this.ventaja(A, q.x, q.z) < (`c${q.e}` === this.que ? 0.7 : 1)) continue; const f = (q.w * (`c${q.e}` === this.que ? 4 : 1) * (1.5 - (0.5 * P.hp[q.e]) / P.hpMax[q.e])) / (1 + lejos(q.x, q.z, cx, cz) / 160); if (f > w) { w = f; m = q; } } return m; }

  /** La orden de cada uno. Los que no castigan van al lado del Crucero, del lado del agua. */
  lleva(van, g) {
    if (g.q !== 'atacar') return this.dale(van, g); const P = this.E.P, C = van.filter((i) => P.tipo[i] === CRU), R = van.filter((i) => P.tipo[i] !== CRU); this.dale(C, g); if (!R.length) return; const c = g.al, a = P.x[c] - P.x[g.blanco], d = P.z[c] - P.z[g.blanco], l = Math.sqrt(a * a + d * d) || 1;
    this.dale(R, { n: g.n, q: 'avanzar', ...this.enElAgua(P.x[c] + (a / l) * 10 + this.E.ax * 12, P.z[c] + (d / l) * 10 + this.E.az * 12, 0), r: 22 });
  }
  /** Sólo al que no la tiene, o al que se quedó parado lejos. */
  dale(ids, g) {
    const E = this.E, P = E.P, t = P.t, L = [], firma = `${g.n}${g.q}${g.blanco ?? ''}:${Math.round(g.x / 14)}:${Math.round(g.z / 14)}`;
    for (const i of ids) { const u = this.de.get(i); if (u && u.gen === P.gen[i] && u.o === firma && !(t - u.t > 5 && P.ord[i] === 0 && P.blanco[i] < 0 && (g.blanco !== undefined || lejos(P.x[i], P.z[i], g.x, g.z) > g.r))) continue; this.de.set(i, { gen: P.gen[i], o: firma, t }); L.push(i); }
    if (L.length) P.orden(E.bando, { q: g.q, ids: L, x: g.x, z: g.z, blanco: g.blanco });
  }

  /* ------------------------------------------------------------ las Naves contra los barcos */
  /** Lo que cuidan las Escoltas, la torre y los Antiaéreos del otro alrededor de un punto, contra Naves. */
  cielo(x, z) { const E = this.E, P = E.P, o = 1 - E.bando; let v = 0; for (const q of this.S) if (q.k === 'esc' && lejos(q.x, q.z, x, z) < 50) v += 1.8 * q.v; for (const e of P.edis[o]) if (P.tipo[e] === T.anti && P.obra[e] >= 1 && lejos(P.x[e], P.z[e], x, z) < 58) v += 700; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (P.tipo[i] === T.aer && lejos(P.x[i], P.z[i], x, z) < 55) v += 300; } return v; }
  /** El Crucero o el Submarino que se ve y conviene que hundan las Naves `v`. */
  presa(v, x, z) { let m = null, w = Infinity; for (const q of this.S) { if (!q.ve || q.k === 'esc' || this.cielo(q.x, q.z) > 0.9 * v) continue; const d = lejos(q.x, q.z, x, z) - (q.k === 'cru' ? 120 : 0); if (d < w) { w = d; m = q; } } return m && { x: m.x, z: m.z, presa: m.i, gen: this.E.P.gen[m.i] }; }
  /** Saca del grueso a las Naves que hagan falta y las manda. */
  naves(S) {
    const E = this.E, P = E.P; if (!S.some((q) => q.ve && q.k !== 'esc') || E.sqs.some((q) => q.n === 'mar')) return; const L = E.ej.filter((i) => { const u = E.de.get(i); return P.tipo[i] === NAV && u && u.cura < 0 && (!u.sq || u.sq === E.main) && P.hp[i] > 0.5 * P.hpMax[i]; }), v = E.suma(L); if (!L.length) return;
    const G = this.presa(v, P.x[L[0]], P.z[L[0]]); if (G) { E.aparte('mar', L.slice(0, 4), G, v); }
  }
  /** ¿Siguen las que salieron a hundir? El blanco puede haber caído o haberse escondido: a otro que vean, o a casa. */
  cazan(q) { const E = this.E, P = E.P, v = E.suma(q.ids); if (!q.ids.length || this.cielo(q.cx, q.cz) > 1.3 * v) return false; const G = q.T, i = G?.presa; if (i !== undefined && P.vivo[i] && P.gen[i] === G.gen && seLoVe(P, E.bando, i) && this.cielo(P.x[i], P.z[i]) < 1.2 * v) return true; const O = this.presa(v, q.cx, q.cz); if (!O) return false; q.T = O; return true; }
}
