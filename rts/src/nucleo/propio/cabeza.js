/**
 * La cabeza de la computadora para los edificios únicos (unico.js): los dos lados. Va aparte del general para no enredarlo: estratega.js la llama en pocos lugares, todo corre sólo con leyes, y manda por `P.orden` como lo demás. Ninguna facción se nombra acá.
 *
 * LA QUE LO TIENE. Su ley lo pide con una línea en `ia.edificio`, o una lista si son varios (la muralla, sus tramos y sus torres):
 *   { k: 'hangar', desde: 540, cuantos: 1, parte: .3, donde: 'atras', mejora: ['turno'], saca: { k: 'gvg', cuantas: 1, parte: .4 } }
 *   desde: segundo desde el que lo quiere · cuantos: un número, uno por etapa o `(E) => n` · parte: que lo que lleva gastado en ésos no pase de esa parte de lo que pesa su tropa
 *   donde: 'atras' (en casa, atrás: lo de siempre) · 'frente' (adelante de su pueblo más avanzado; sin pueblos, adelante de casa) · 'casa' (adelante de casa) · `(E, k) => ({ x, z })` o null. Lo que va pegado a otra cosa se busca solo su lugar, y la mejora de uno ya puesto elige el que está más cerca del otro
 *   largo: metros de la línea, si se pone arrastrando (30) · mejora: las de la ley que compra, en orden · parteMejora: lo mismo que `parte`, para eso (.35)
 *   saca: lo que encarga ahí, con los mismos campos que `ia.unica`; a los pelotones les repone los caídos
 * LA DEL OTRO. Lo que cierra el paso cuenta para elegir camino y, si no hay rodeo, se rompe · a lo que tiene gente adentro, Artillería · un nido que no vio no existe: manda adelante un Explorador, y el que vio una vez no lo olvida · a lo caro y al que se esconde, primero · de donde va a caer un tiro avisado, sale.
 */
import { F, T, TIPOS, REC, UNI, EDI, LADO, CELDA, ESCONDE } from '../datos.js';
import { adentroDe, servida } from '../ocupa.js';
import { tieneMejora, pelotonDe, reponible, porCaer, aguante } from './unico.js';
import * as Cuentas from '../cuentas.js';

const PARTE = .3, PARTE_MEJORA = .35, LARGO = 30;              // a ojo
const FRENTE = 24, EN_CASA = 64;                               // metros adelante del pueblo, y de la casa: más allá de los cañones del Centro
const ENTRA = { ve: 95, puerta: 60, lejos: 60, calma: 20 };    // a cuántos metros ve venir al otro para meter a alguien en lo suyo; cuánto del otro en la puerta ya no deja; hasta dónde busca a quién; y segundos sin nadie hasta que salen
const PASO = 150, PIEZA = 40;                                  // metros de más que vale rodear una muralla, y un obstáculo
const ADELANTE = 30, FALTAN = .4, VUELVEN = 60;                // el Explorador, a esos metros del grueso · con qué parte del pelotón caída vuelve a reponerse, y cuántos segundos espera ahí
const REFLEJO = [0, 1.9, 1.1, .5];                             // por nivel: cuánto tarda en ver que ahí va a caer algo. El aviso es de 3 s: el Fácil casi siempre llega tarde
const PRIMEROS = [T.gig, T.sic];                               // a quién se le tira antes que al que está más a mano, si se lo ve
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d)), suma = ($) => $.c + $.h + $.l, es = (o, k) => Object.hasOwn(o, k);
const lista = (E) => { const L = E.unica ? E.ley.ia.edificio : null; return !L ? [] : Array.isArray(L) ? L : [L]; };
const tope = (v, E) => (typeof v === 'function' ? v(E) : Array.isArray(v) ? v[E.P.eco[E.bando].et - 1] : v ?? 1);

/* ------------------------------------------------------------ la que lo tiene */
/** Lo que suma a sus listas de compras. Lo llama `piensa`, antes de pagar. */
export function pide(E, { crece, guerra, haz, obra, fuerza, otra }) {
  const P = E.P, b = E.bando; for (const U of lista(E)) {
    const q = E.ley.suyas[U.k]; if (!q || P.t < (U.desde ?? 0) || !E.abre(U.k) || E.alarma?.p > 220) continue;
    const L = P.edis[b].filter((e) => P.tipo[e] === T[U.k]), n = L.length + (q.sobre ? P.edis[b].filter((e) => P.cola[e].some((c) => c.k === U.k)).length : 0), $ = suma(P.cuesta(b, U.k)), pesa = Math.max(fuerza, 400);
    if (n < tope(U.cuantos, E) && ($ * (n + 1) <= (U.parte ?? PARTE) * pesa) && fuerza > .5 * otra && !(q.pide && !E.E[q.pide])) {
      if (q.sobre) { const e = masAdelante(E, (E.E[q.sobre] ?? []).filter((e) => !P.cola[e].length)); if (e !== undefined) haz(guerra, e, U.k, false); }
      else if (q.linea) guerra.push({ k: U.k, $: P.cuesta(b, U.k), espera: false, hace: () => linea(E, U) });
      else obra(guerra, U.k, 2, () => lugar(E, U, q));
    }
    if (!L.some((e) => P.obra[e] >= 1)) continue; for (const m of U.mejora ?? []) { if (tieneMejora(P, b, m)) continue; const e = E.que(m)[0]; if (e !== undefined && E.abre(m) && suma(P.cuesta(b, m)) <= (U.parteMejora ?? PARTE_MEJORA) * pesa) haz(guerra, e, m); break; }
  }
  for (const p of P.pelotones) if (p.b === b) pelotones(E, p, guerra);
}
const masAdelante = (E, L) => L.sort((x, y) => E.adel(E.P.x[y], E.P.z[y]) - E.adel(E.P.x[x], E.P.z[x]) || x - y)[0];
/** El punto alrededor del que va lo de adelante. */
function frente(E, donde) {
  const P = E.P, b = E.bando; let m = null, w = -1e9; if (donde !== 'casa') for (const p of P.pueblos) if (P.bando[p] === b && !E.islas.has(p) && P.t - P.golpeT[p] > 30 && !P.pesa(1 - b, P.x[p], P.z[p], 110)) { const a = E.adel(P.x[p], P.z[p]); if (a > w) { w = a; m = { x: P.x[p] + E.ax * FRENTE, z: P.z[p] + E.az * FRENTE }; } }
  return m ?? { x: E.B.x + E.ax * EN_CASA, z: E.B.z + E.az * EN_CASA };
}
function lugar(E, U, q) {
  const P = E.P, b = E.bando, D = U.donde ?? 'atras'; if (typeof D === 'function') return D(E, U.k); if (!q.pegado) { if (D === 'atras') return E.enBase(U.k); const c = frente(E, D); return E.lugar(U.k, c.x, c.z, 30, (x, z) => lejos(x, z, c.x, c.z)); }
  // pegado a uno de los suyos: los cuatro costados de cada uno, primero los de atrás
  const L = []; for (const e of P.edis[b]) if (P.obra[e] >= 1 && q.pegado.includes(TIPOS[P.tipo[e]])) { const d = ((LADO[TIPOS[P.tipo[e]]] + LADO[U.k]) * CELDA) / 2; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = P.x[e] + i * d, z = P.z[e] + j * d; L.push({ x, z, v: E.adel(x, z) - E.adel(P.x[e], P.z[e]), e }); } }
  L.sort((x, y) => x.v - y.v || x.e - y.e || x.x - y.x || x.z - y.z); return L.find((p) => !P.cabe(b, U.k, p.x, p.z)) ?? null;
}
/** Una línea atravesada en el camino del otro. */
function linea(E, U) {
  const P = E.P, b = E.bando, c = typeof U.donde === 'function' ? U.donde(E, U.k) : frente(E, U.donde), h = (U.largo ?? LARGO) / 2, L = E.sirven(); if (!c || !L.length) return false; if (c.x2 !== undefined) return P.orden(b, { q: 'linea', tipo: U.k, ids: cerca(E, L, c, 3), ...c });
  for (const [mas, l] of [[0, 0], [8, 0], [0, 14], [0, -14], [-8, 0]]) { const x = c.x + E.ax * mas - E.az * l, z = c.z + E.az * mas + E.ax * l, o = { x: x - E.az * h, z: z + E.ax * h, x2: x + E.az * h, z2: z - E.ax * h }; if (P.orden(b, { q: 'linea', tipo: U.k, ids: cerca(E, L, c, 3), ...o })) return true; } return false;
}
const cerca = (E, L, c, n) => L.slice().sort((i, j) => E.dista(i, c) - E.dista(j, c) || i - j).slice(0, n);
/** Le faltan: si está en su edificio, los repone; si cayó una buena parte y nadie lo apura, vuelve a buscarlos. */
function pelotones(E, p, guerra) {
  const P = E.P, b = E.bando, r = reponible(P, p), V = p.quien.filter((i) => i >= 0); if (!r) { if (!P.edis[b].some((e) => P.cola[e].some((c) => c.rep === p.id))) for (const i of V) { const u = E.de.get(i); if (u) u.espera = 0; } return; }
  if (r.e >= 0) { guerra.unshift({ k: p.k, $: r.$, espera: true, hace: () => P.orden(b, { q: 'reponer', blanco: V[0] }) }); return; }
  let hay = 0, falta = 0; for (const i of V) hay += F.precio[P.tipo[i]]; for (const u of r.sale) falta += UNI[u].val; const e = (E.E[E.ley.suyas[p.k].de] ?? [])[0];
  if (e === undefined || falta < FALTAN * (hay + falta) || E.alarma || V.some((i) => P.pesa(1 - b, P.x[i], P.z[i], 60) > 0) || suma(P.eco[b].r) < suma(r.$)) return;
  for (const i of V) { const u = E.de.get(i); if (u && u.cura !== e) Object.assign(u, { cura: e, sq: null, lleg: false, o: '', espera: P.t + VUELVEN }); }
}
/** Lo que quiere que salga de ahí: `[clave, …]`. Lo llama `contra`. */
export function quiere(E) {
  const P = E.P, b = E.bando, L = []; for (const U of lista(E)) {
    const s = U.saca; if (!s || P.t < (s.desde ?? 0) || !E.abre(s.k) || !E.hace(s.k)) continue; const q = E.ley.suyas[s.k], d = E.dato(s.k), n = q?.grupo ? P.pelotones.filter((p) => p.b === b && p.k === s.k).length + P.edis[b].filter((e) => P.cola[e].some((c) => c.k === s.k && c.rep === undefined)).length : UNI[s.k] ? E.n[s.k] ?? 0 : Math.floor((E.n[d.L[0]] ?? 0) / d.L.filter((u) => u === d.L[0]).length);
    if (n >= tope(s.cuantas, E)) continue; let tot = d.val; for (const k in E.n) if (UNI[k].arma && !UNI[k].mar) tot += E.n[k] * UNI[k].val; if ((n + 1) * d.val <= (s.parte ?? 1) * tot) L.push(s.k);
  } return L;
}
/** ¿De ahí sale algo suyo que tire? Para que el general sepa que es de donde se saca tropa. */
export const arman = (ley) => { let L = ARMAN.get(ley); if (!L) ARMAN.set(ley, (L = Object.keys(ley.suyas).filter((k) => !es(EDI, k) && !ley.suyas[k].verbo))); return L; };
const ARMAN = new WeakMap();

/** Lo suyo que se ocupa: con el otro viniendo, entra el que esté más a mano, soldado o, si no hay, obrero; y cuando se va, salen. Las trincheras no hace falta: el que espera cerca ya se para adentro (`abrigo`). */
export function guarnece(E) {
  const P = E.P, b = E.bando; E.puestas ??= new Map(); for (const [e, q] of [...E.puestas]) if (!P.vivo[e] || P.gen[e] !== q.gen || P.bando[e] !== b) E.puestas.delete(e);
  for (const e of P.huecos) {
    const t = P.tipo[e]; if (P.bando[e] !== b || P.obra[e] < 1 || F.zanja[t] || !F.desde[t]) continue; const X = P.x[e], Z = P.z[e], viene = P.pesa(1 - b, X, Z, ENTRA.ve), q = E.puestas.get(e); if (viene && q) q.t = P.t;
    if (!viene) { if (q && P.t - q.t > ENTRA.calma) { E.puestas.delete(e); if (P.suben[e]) P.orden(b, { q: 'salir', edif: e }); } continue; }
    if (servida(P, e) || P.hp[e] < .25 * P.hpMax[e] || P.pesa(1 - b, X, Z, 20) > ENTRA.puerta || (q && P.t - q.van < 6)) continue; const D = (i) => lejos(P.x[i], P.z[i], X, Z), va = (L, d) => L.filter((i) => !P.fuera[i] && P.manda[i]?.entra !== e && D(i) < d).sort((i, j) => D(i) - D(j) || i - j).slice(0, F.desde[t]);
    let L = va(E.ej.filter((i) => F.inf[P.tipo[i]] && !(E.de.get(i)?.cura >= 0) && P.pelo[i] < 0), ENTRA.lejos); if (L.length < F.desde[t]) L = va(E.sirven(), ENTRA.lejos / 2); if (L.length < F.desde[t] || !P.orden(b, { q: 'ocupar', ids: L, blanco: e })) continue; for (const i of L) { const u = E.de.get(i); if (u) u.sale = P.t + 8; } E.puestas.set(e, { gen: P.gen[e], t: P.t, van: P.t });
  }
}

/* ------------------------------------------------------------ la del otro */
/** Los que no se ven no los conoce; el que vio una vez, sí, mientras siga en pie. `E.sabe`, por número. Lo llama `mira`. */
export function aprende(E) { const P = E.P, o = 1 - E.bando; for (const [e, g] of E.sabe) if (!P.vivo[e] || P.gen[e] !== g) E.sabe.delete(e); if (P.escondidos) for (const e of P.edis[o]) if (ESCONDE_EDI[P.tipo[e]] && !P.oculto[e]) E.sabe.set(e, P.gen[e]); }
const ESCONDE_EDI = TIPOS.map((k, t) => F.edif[t] === 1 && !!ESCONDE[k]);
/** ¿Está ahí, hasta donde sabe ese bando? */
export const sabido = (E, e) => !E.P.oculto[e] || E.P.bando[e] === E.bando || E.sabe.has(e);
/** ¿El otro puede tener alguno escondido y todavía sin ver? */
export function sospecha(E) { const P = E.P, o = 1 - E.bando, S = P.ley[o].suyas; for (const k in S) if (ESCONDE[k] && EDI[k] && P.eco[o].et >= (S[k].et ?? 9)) return true; return false; }
/** Con qué carga la cuenta de por dónde ir: lo que cierra el paso. Se suma a `trato.estorba`. */
export function estorban(P, o) { const L = []; for (const e of P.edis[o]) { const t = P.tipo[e]; if (P.obra[e] >= 1 && (F.porton[t] || t === T.erizo)) L.push({ x: P.x[e], z: P.z[e], r: F.radio[t] + 2, cuesta: F.porton[t] ? PASO : PIEZA, id: F.porton[t] ? e : -1 }); } return L; }
/** A quién primero: lo que se ve de PRIMEROS. Se suma a `trato.primero`. */
export function primeros(P, o) { const S = P.ley[o].suyas; if (!PRIMEROS.some((t) => es(S, TIPOS[t]))) return NADIE; const L = []; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (PRIMEROS.includes(P.tipo[i]) && !P.oculto[i]) L.push(i); } return L; }
const NADIE = Object.freeze([]);
/** Cuánto más se tiene que pensar en Artillería: lo ocupado que tira, y la muralla de a cuatro tramos. */
export function duros(P, o) { let v = 0; for (const e of P.huecos) if (P.bando[e] === o && P.suben[e] && !F.def[P.tipo[e]]) v++; for (const e of P.edis[o]) if (F.porton[P.tipo[e]]) v += .25; return v; }
/** El Explorador que va adelante, si puede haber un nido sin ver: devuelve a quién hay que dejar afuera de las órdenes del grupo, o -1. Lo llama `lleva`. */
export function adelante(E, q, g) {
  if (q !== E.main || q.st !== 'va' || g.q !== 'avanzar' || !sospecha(E)) return -1; const P = E.P, d = lejos(q.cx, q.cz, g.x, g.z); if (d < 20) return -1; let m = -1, w = -1e9; for (const i of q.ids) { const u = E.de.get(i); if (P.tipo[i] !== T.exp || !u.lleg || P.hp[i] < .5 * P.hpMax[i]) continue; const a = (P.x[i] - q.cx) * (g.x - q.cx) + (P.z[i] - q.cz) * (g.z - q.cz) + (u.o.startsWith('punta') ? 1e4 : 0); if (a > w) { w = a; m = i; } }
  if (m < 0) return -1; const k = Math.min(ADELANTE, d) / d, x = q.cx + (g.x - q.cx) * k, z = q.cz + (g.z - q.cz) * k, u = E.de.get(m), f = `punta:${Math.round(x / 8)}:${Math.round(z / 8)}`; if (u.o !== f && E.pisable(x, z)) { u.o = f; u.t = P.t; E.ordena([m], { q: 'mover', x, z }); } return m;
}
/** De donde va a caer un tiro avisado salen todos, cada uno por donde le quede más cerca. Un cuarto de segundo entre mirada y mirada. */
export function aparta(E) {
  const P = E.P; if (!P.caen.length) return; for (const q of P.caen) {
    if (q.b === E.bando || F.aviso[q.t] - q.en < REFLEJO[E.nivel]) continue; const r = F.area[q.t]; for (const i of P.cerca(q.x, q.z, r + 1, E.bando)) {
      const u = E.de.get(i); if (!u || u.gen !== P.gen[i] || F.clase[P.tipo[i]] === 2 || u.sale > P.t || !(P.freno[i] > 0)) continue; let dx = P.x[i] - q.x, dz = P.z[i] - q.z, l = Math.sqrt(dx * dx + dz * dz); if (l < 1) { dx = E.az; dz = -E.ax; l = 1; } const x = q.x + (dx / l) * (r + 6), z = q.z + (dz / l) * (r + 6); u.sale = P.t + q.en + .3; u.o = ''; E.ordena([i], { q: 'mover', x, z }); E.hizo.aparta = (E.hizo.aparta ?? 0) + 1;
    }
  }
}
