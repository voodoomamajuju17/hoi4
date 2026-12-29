/**
 * Roma: tres legiones con nombre y ningún soldado suelto. Las reglas numeradas están en plan/facciones/FACCIONES.md, hoja NRE; acá van en el mismo orden y con sus números en `HOJA`.
 * BORRADOR de la Vuelta 0: están todas, para ver si los ganchos alcanzan. Lo que hubo que decidir porque la hoja no lo dice va marcado con «a ojo».
 *
 * `P.propio[b]`: { leg: [tres legiones], tierra: [{ x, z, q }], colonia: [tres ids o -1] }. `P.marca[i]` de un soldado es el número de su legión, de 1 a 3; 0, todavía no lo contaron.
 * Una legión: `ids`, el más viejo primero · `estado` · `x z`, el medio de los que quedan · `giro sen cos`, para dónde mira · `sin`, hasta qué hora va sin escudo · `desde`, cuándo se plantó · `tiro`, el último que dio o recibió
 * `va`, dónde se está por plantar · `iba`, lo último que le mandaron · `camp`, su campamento · `repone`, a qué hora entra otro · `roto nivel`, la fama · `noVa pide usada`, la Famosa que no se va
 */
import { F, T, PUEBLO, CURA, CELDA } from '../datos.js';
import { alcance } from '../edificios.js';
import { COMUN, congela } from './comun.js';
import { enCirculo, enMonte } from './reglas.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  hombres: 6, cohetes: 2, t: 60, frente: 2 / 3, medio: 0.5, enpie: 3, mira: 60, gira: Math.PI / 4, abre: 3,         // `medio`: el coseno de 60 grados, la mitad de los 120
  acampa: 10, come: 80 / 60, hasta: 400, pelada: 90, pueblo: 24, cada: 10, hombre: Object.freeze({ c: 45, h: 15, l: 0 }), calma: 7,
  fama: Object.freeze([500, 1200]), aguanta: 20, enfrente: 300, ronda: 60, colonia: 1, vacio: 15, ajeno: 40,
});
/** Sus nombres, y cómo está cada una: sin nadie, suelta (marcha o está parada sin plantarse), plantada, acampada. */
export const LEGIONES = Object.freeze(['I', 'V', 'XII']), NO = 0, SUELTA = 1, PLANTADA = 2, ACAMPADA = 3;
const TAPA = new Set(['bala', 'cohete', 'perforante']), MANDA = new Set(['mover', 'avanzar', 'atacar', 'parar', 'dispersar', 'guardia']), GUARDIA = 4, LEJOS = 40, HILERA = 9, TRAZO = 2;
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d)), vuelta = (a) => { const v = Math.abs(a) % (2 * Math.PI); return v > Math.PI ? 2 * Math.PI - v : v; };
const legion = () => ({ ids: [], estado: NO, x: 0, z: 0, giro: 0, sen: 0, cos: 1, sin: 0, desde: 0, tiro: -99, va: null, iba: null, camp: -1, repone: 0, roto: 0, nivel: 0, noVa: 0, pide: null, usada: 0 });
const soldado = (P, i) => P.tipo[i] === T.fus || P.tipo[i] === T.at;
/** Su legión, o null si no es un soldado contado de ese bando. */
export const deCual = (P, b, i) => (P.bando[i] === b && P.marca[i] && soldado(P, i) ? P.propio[b].leg[P.marca[i] - 1] : null);
/** ¿Tiene el escudo puesto? Con tres en pie, plantada, y sin haber girado recién. */
export const cubre = (P, L) => L.estado >= PLANTADA && L.ids.length >= HOJA.enpie && P.t >= L.sin;
/** El que manda en una legión: el fusilero más viejo, o el más viejo de todos. La orden que lo lleva es para la legión entera; la que no, no es para nadie (ver `contesta`). */
const cabo = (P, L) => L.ids.find((i) => P.tipo[i] === T.fus) ?? L.ids[0];

/* ---------------------------------------------------------------- miradas */
/** La tropa del otro que se ve a menos de R metros: lo que vale, su medio y el más cercano. Ni edificios ni obreros. */
export function enfrente(P, b, x, z, R) {
  const o = 1 - b, r = { v: 0, x: 0, z: 0, d: Infinity }; for (let a = 0; a < P.cuantas[o]; a++) {
    const e = P.lista[o][a]; if (!F.arma[P.tipo[e]] || P.fuera[e]) continue; const d = lejos(P.x[e], P.z[e], x, z); if (d >= R || d >= P.visto[e]) continue; const v = (F.precio[P.tipo[e]] * P.hp[e]) / P.hpMax[e]; r.v += v; r.x += P.x[e] * v; r.z += P.z[e] * v; r.d = Math.min(r.d, d);
  }
  if (r.v > 0) { r.x /= r.v; r.z /= r.v; } return r;
}
const suTiro = (P, L) => { let t = -99; for (const i of L.ids) t = Math.max(t, P.golpeT[i], P.tiroT[i]); return t; };
/** ¿Está en el medio de una pelea? Regla 6: tiros hace menos de 7 s y más de 300 de tropa a la vista a menos de 60 m. Cegada, no. */
const enPelea = (P, b, L, E) => P.t - suTiro(P, L) < HOJA.calma && E.v > HOJA.enfrente && !L.ids.some((i) => P.mudo[i]);
/** ¿Le está pidiendo a una Famosa que se vaya de una pelea? Irse es terminar más lejos del enemigo de lo que está (a ojo: la hoja dice «los pasos que la alejan»). Contesta los segundos que va a aguantar, o 0. */
export function noSeVa(P, b, L, x, z) {
  if (L.nivel < 2 || L.usada || !Number.isFinite(x)) return 0; const E = enfrente(P, b, L.x, L.z, HOJA.ronda); if (!enPelea(P, b, L, E) || lejos(x, z, E.x, E.z) < lejos(L.x, L.z, E.x, E.z) + 5) return 0; return L.noVa > P.t ? L.noVa - P.t : HOJA.aguanta;
}
/** Guarda lo que le pidieron para cuando se le pase. Avisa una vez por pelea. */
function retiene(P, b, L, n, seg, pide) { L.pide = pide; if (L.noVa > P.t) return; L.noVa = P.t + seg; P.di(2, 'noseva', b, L.x, L.z, { leg: LEGIONES[n] }); }
/** La tierra que ya se empezó a comer a menos de 90 m, la más comida primero. */
export const tierraDe = (X, x, z) => { let m = null; for (const t of X.tierra) if (lejos(t.x, t.z, x, z) < HOJA.pelada && (!m || t.q > m.q)) m = t; return m; };
const alPueblo = (P, b, x, z) => P.pueblos.some((p) => P.bando[p] === b && !(P.parado[p] & 1) && lejos(P.x[p], P.z[p], x, z) < HOJA.pueblo);
/** Qué se come acá: 'pueblo', sin pelar · 'tierra' · '' si está pelada o al lado de una Colonia, que es de otros. */
export function comeAca(P, b, x, z) {
  if (alPueblo(P, b, x, z)) return 'pueblo'; const X = P.propio[b]; if (X.colonia.some((e) => e >= 0 && P.alBorde(e, x, z) < F.alce[T.colonia])) return ''; return (tierraDe(X, x, z)?.q ?? 0) < HOJA.hasta ? 'tierra' : '';
}

/* ---------------------------------------------------------------- plantarse */
/**
 * Cada uno a su lugar: los fusileros en una fila, los cohetes atrás, que tiran de más lejos. En dos filas de fusileros la de atrás no llegaba, y plantada nadie da un paso: tiraban tres de seis.
 * Se arma a mano con las piezas de adentro de `P._tropa`, que no deja decir para dónde se queda mirando: mira para donde viene caminando.
 */
function forma(P, b, L, { x, z, giro }) {
  const s = Cuentas.sin(giro), c = Cuentas.cos(giro), de = (i) => P.x[i] * c - P.z[i] * s, o = P._grupo(1, L.ids.length); o.x = x; o.z = z; P._campos(o, L.ids, false); o.rumbo = giro;
  [T.fus, T.at].forEach((t, f) => { L.ids.filter((i) => P.tipo[i] === t).sort((i, j) => de(i) - de(j) || i - j).forEach((i, k, K) => { const u = f ? -2.2 : 0.4, v = (k - (K.length - 1) / 2) * 2.3; let X = x + s * u + c * v, Z = z + c * u - s * v; const q = P.nav.celdaDe(X, Z); if (!P.nav.libre[0][q] || P.nav.zona[0][q] !== P.nav.mayor[0]) { X = x; Z = z; } P._entrega(i, o, X, Z, false); }); });
}
/** La manda a plantarse: si queda lejos, primero va junta y peleando; de cerca, derecho a su lugar. */
function vaA(P, b, L, x, z, giro) {
  L.estado = SUELTA; L.noVa = 0; L.pide = null; L.va = { x, z, giro, fase: lejos(L.x, L.z, x, z) > LEJOS ? 0 : 1, t: 0 }; if (L.va.fase) forma(P, b, L, L.va); else P._tropa(b, { q: 'avanzar', ids: L.ids, x, z });
}
function mirando(L, giro) { L.giro = giro; L.sen = Cuentas.sin(giro); L.cos = Cuentas.cos(giro); }
function quedaPlantada(P, L, giro) { L.va = null; L.estado = PLANTADA; L.desde = P.t; L.sin = 0; mirando(L, giro); }
/** Llegaron todos, o dos de cada tres y los demás no aparecen. */
function llegando(P, b, L) {
  const v = L.va, n = L.ids.length; let q = 0; for (const i of L.ids) if (P.ord[i] === 0 || P.ord[i] === GUARDIA) q++; if (q * 3 < n * 2) { v.t = 0; return; } if (!v.t) v.t = P.t; if (q < n && P.t - v.t < 5) return;
  if (!v.fase) { v.fase = 1; v.t = 0; return forma(P, b, L, v); } P._tropa(b, { q: 'guardia', ids: L.ids }); quedaPlantada(P, L, v.giro); for (const i of L.ids) P.encara(i, v.giro);
}
/** Plantada, gira sola hacia el que más vale a menos de 60 m; entre iguales, el que tiene más de frente. Girar más de 45 grados la abre tres segundos. */
function gira(P, b, L) {
  const o = 1 - b; let m = -1, w = 0; for (let a = 0; a < P.cuantas[o]; a++) { const e = P.lista[o][a]; if (!F.arma[P.tipo[e]] || P.fuera[e]) continue; const dx = P.x[e] - L.x, dz = P.z[e] - L.z, d = Math.sqrt(dx * dx + dz * dz); if (d >= HOJA.mira || d >= P.visto[e]) continue; const v = F.precio[P.tipo[e]] + (dx * L.sen + dz * L.cos) / (d + 1); if (v > w) { w = v; m = e; } }
  if (m < 0) return; const g = Cuentas.atan2(P.x[m] - L.x, P.z[m] - L.z); if (vuelta(g - L.giro) > HOJA.gira) L.sin = P.t + HOJA.abre; mirando(L, g); for (const i of L.ids) P.encara(i, g);
}

/* ---------------------------------------------------------------- el campamento */
/** Lo levanta donde entre, lo más cerca posible del medio de la legión. */
const ANILLO = (() => { const L = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) L.push([i, j]); return L.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[0] - b[0] || a[1] - b[1]); })();
export function sitio(P, b, x, z) { if (enCirculo(P, b, x, z, 'campamento') || enMonte(P, x, z, 4)) return null; for (const [i, j] of ANILLO) { const p = P.ajusta('campamento', x + i * CELDA, z + j * CELDA); if (!P.cabe(b, 'campamento', p.x, p.z)) return p; } return null; }
function acampa(P, b, L, n) {
  const p = sitio(P, b, L.x, L.z), e = p ? P.crea(b, 'campamento', p.x, p.z) : -1; if (e < 0) return; L.camp = e; L.estado = ACAMPADA; L.repone = P.t + HOJA.cada; P.di(b, comeAca(P, b, p.x, p.z) ? 'acampa' : 'acampapelada', b, p.x, p.z, { leg: LEGIONES[n] });
}
/** Lo que pasa cada segundo adentro del campamento: come y repone. */
function campa(P, b, L, n) {
  const X = P.propio[b], x = P.x[L.camp], z = P.z[L.camp], q = comeAca(P, b, x, z); if (q) P.entra(b, 'c', HOJA.come);
  if (q === 'tierra') { let t = tierraDe(X, x, z); if (!t) X.tierra.push((t = { x, z, q: 0 })); t.q = Math.min(HOJA.hasta, t.q + HOJA.come); if (t.q > HOJA.hasta - 1e-6) { t.q = HOJA.hasta; P.di(b, 'pelada', b, x, z, { leg: LEGIONES[n] }); } }
  if (L.ids.length >= HOJA.hombres) { L.repone = P.t + HOJA.cada; return; } if (P.t - L.tiro < HOJA.calma || P.t < L.repone) return; let at = 0; for (const i of L.ids) if (P.tipo[i] === T.at) at++;
  const $ = HOJA.hombre, r = P.eco[b].r; if (r.c < $.c || r.h < $.h) return; const i = P.crea(b, P.eco[b].et > 1 && at < HOJA.cohetes ? 'at' : 'fus', x, z, L.giro); if (i < 0) return; P.paga(b, $); entraA(P, L, n, i); P._tropa(b, { q: 'guardia', ids: [i] }); P.encara(i, L.giro); L.repone = P.t + HOJA.cada;
}
function entraA(P, L, n, i) { P.marca[i] = n + 1; P.galon[i] = L.nivel; L.ids.push(i); }
function medio(P, L) { let x = 0, z = 0; for (const i of L.ids) { x += P.x[i]; z += P.z[i]; } L.x = x / L.ids.length; L.z = z / L.ids.length; }
/** Los que salieron del Cuartel y todavía no son de nadie, por el edificio del que salieron: van a la primera legión que no tenga gente. */
function agrupa(P, b, X) {
  const S = new Map(); for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!soldado(P, i) || P.marca[i]) continue; const k = P.lazo[i]; if (!S.has(k)) S.set(k, []); S.get(k).push(i); }
  for (const K of S.values()) for (let k = 0; k < K.length; k += HOJA.hombres) { const n = X.leg.findIndex((L) => !L.ids.length); if (n < 0) return; Object.assign(X.leg[n], legion(), { estado: SUELTA }); K.slice(k, k + HOJA.hombres).sort((i, j) => P.tipo[i] - P.tipo[j] || i - j).forEach((i) => entraA(P, X.leg[n], n, i)); medio(P, X.leg[n]); }
}
/** Cuántas legiones hay, contando las que se están haciendo. */
export function cuantasSon(P, b) { let n = 0; for (const L of P.propio[b].leg) if (L.ids.length) n++; for (const e of P.edis[b]) for (const q of P.cola[e]) if (q.k === 'leg') n++; return n; }

/* ---------------------------------------------------------------- las órdenes */
/** De una lista de ids, los números de las legiones a las que les hablan. */
const lasDe = (P, b, ids) => { const N = []; P.propio[b].leg.forEach((L, n) => { if (L.ids.length && ids.includes(cabo(P, L))) N.push(n); }); return N; };
/** La orden de siempre, ¿la va a cumplir el núcleo? Hay que saberlo antes de anotar nada: `contesta` pasa primero. */
function saldra(P, b, o) { if (o.q === 'mover' || o.q === 'avanzar') return Number.isFinite(o.x) && Number.isFinite(o.z); const e = o.blanco; return o.q !== 'atacar' || (Number.isInteger(e) && e >= 0 && P.vivo[e] === 1 && P.bando[e] !== b && P.visto[e] > 0); }

/** Con esa flecha, dónde queda cada legión y para dónde miran: una al lado de la otra, sin que se crucen. De acá salen la orden y lo que se dibuja mientras se apunta. */
export function hilera(P, b, o) {
  const X = P.propio[b], N = lasDe(P, b, o.ids); if (!N.length) return { L: [], giro: 0 }; let x = 0, z = 0; for (const n of N) { x += X.leg[n].x / N.length; z += X.leg[n].z / N.length; }
  const flecha = o.x2 !== undefined && lejos(o.x, o.z, o.x2, o.z2) >= TRAZO, dx = flecha ? o.x2 - o.x : o.x - x, dz = flecha ? o.z2 - o.z : o.z - z, giro = Math.abs(dx) + Math.abs(dz) > 1 ? Cuentas.atan2(dx, dz) : X.leg[N[0]].giro, c = Cuentas.cos(giro), s = Cuentas.sin(giro);
  N.sort((n, m) => X.leg[n].x * c - X.leg[n].z * s - (X.leg[m].x * c - X.leg[m].z * s) || n - m); return { giro, L: N.map((n, k) => { const v = (k - (N.length - 1) / 2) * HILERA; return { n, x: o.x + c * v, z: o.z - s * v }; }) };
}

const PRIMEROS = 4, SEIS = Object.freeze(new Array(6).fill('fus')), CON = Object.freeze(['fus', 'fus', 'fus', 'fus', 'at', 'at']), SIN = new Set(['huerta', 'exp', 'fus', 'at']);

const ROMA = {
  ...COMUN, clave: 'NRE',
  da: 0, seQueda: false, motivos: ['noseva', 'arboles', 'fama', 'acampada', 'tiene'],

  /* ---------------------------------------------------------------- 1 y 8: qué tiene */
  cosa(P, b, k, en) {
    if (k === 'leg') return { et: 1, $: { c: 270, h: P.eco[b].et > 1 ? 170 : 90, l: 0 }, t: HOJA.t }; if (k === 'campamento' || k === 'colonia') return { et: 1, $: { c: 0, h: 0, l: 0 }, t: 1, verbo: true };
    return SIN.has(k) ? null : COMUN.cosa(P, b, k, en);
  },
  sale(P, e, k) { return k === 'leg' ? (P.tipo[e] === T.cuartel ? (P.eco[P.bando[e]].et > 1 ? CON : SEIS) : null) : SIN.has(k) ? null : COMUN.sale(P, e, k); },
  /** La legión ocupa sus seis lugares aunque le falten hombres: si no, otro se los queda y no se puede reponer. */
  cupo(P, b) { const c = COMUN.cupo(P, b); for (const L of P.propio[b].leg ?? []) if (L.ids.length) c.usa += HOJA.hombres - L.ids.length; return c; },   // `?? []`: el Centro del otro se funda antes de que arranque la nuestra, y ya pregunta
  /** Al lado de un campamento o de una Colonia va todo menos el Centro, el Nido y el Cañón. */
  donde(P, b, k, x, z, fino) {
    if (k === 'campamento' || k === 'colonia') return ''; if (k === 'centro' && !fino && x !== undefined) { const a = alcance(P, b, x, z); if (a.centro === Infinity && a.pueblo === Infinity) return 'lejos'; } return COMUN.donde(P, b, k, x, z, fino);
  },
  arranca(P, b, vuelta, { caja, obreros }) {
    if (!vuelta) { P.propio[b] = { leg: [legion(), legion(), legion()], tierra: [], colonia: [-1, -1, -1] }; return COMUN.arranca(P, b, 0, { caja: { c: Math.max(0, caja.c - 90), h: Math.max(0, caja.h - 90), l: caja.l }, obreros }); }
    COMUN.arranca(P, b, 1, { caja, obreros: Math.max(0, obreros - 1) }); const B = P.mapa.bases[b], s = B.x < 0 ? 1 : -1, ids = obreros ? P.creaTodos(b, SEIS.slice(0, PRIMEROS), B.x + s * 26, B.z, (s * Math.PI) / 2) : null; if (!ids) return;
    const L = P.propio[b].leg[0]; L.estado = SUELTA; ids.forEach((i) => entraA(P, L, 0, i)); medio(P, L); mirando(L, (s * Math.PI) / 2);
  },

  /* ---------------------------------------------------------------- 2: el escudo · 4: la cura */
  golpe(P, b, v, g) {
    const L = TAPA.has(g.arma) ? deCual(P, b, g.e) : null; if (!L || !cubre(P, L)) return v; const dx = g.x0 - L.x, dz = g.z0 - L.z; return dx * L.sen + dz * L.cos > HOJA.medio * Math.sqrt(dx * dx + dz * dz) ? v * HOJA.frente : v;
  },
  cura(P, b, i) { const L = deCual(P, b, i); return L ? (L.estado === ACAMPADA ? CURA.ritmo : 0) : COMUN.cura(P, b, i); },

  /* ---------------------------------------------------------------- 3 a 7, una vez por segundo */
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b];
    for (const L of X.leg) { L.ids = L.ids.filter((i) => P.vivo[i] && P.bando[i] === b); if (!L.ids.length && L.camp >= 0) P.desarma(L.camp); } agrupa(P, b, X);
    X.leg.forEach((L, n) => {
      if (!L.ids.length) return; medio(P, L); L.tiro = suTiro(P, L); if (L.camp < 0 && L.estado === ACAMPADA) { L.estado = PLANTADA; L.desde = P.t; }
      if (L.nivel > 1) {                                                        // 6. la Famosa: aguanta, y recién ahí sale; o antes, si se terminó
        const hay = enPelea(P, b, L, enfrente(P, b, L.x, L.z, HOJA.ronda)); if (L.noVa && (P.t >= L.noVa || !hay)) { const o = L.pide; L.noVa = 0; L.pide = null; L.usada = 1; if (o) { if (o.q === 'planta') vaA(P, b, L, o.x, o.z, o.giro); else { L.estado = SUELTA; L.va = null; P._tropa(b, { ...o, ids: L.ids }); } P.di(b, 'sale', b, L.x, L.z, { leg: LEGIONES[n] }); } } if (!hay) L.usada = 0;
      }
      if (L.va) llegando(P, b, L); if (L.estado >= PLANTADA) gira(P, b, L); if (L.estado === PLANTADA && P.t - Math.max(L.desde, L.tiro) >= HOJA.acampa) acampa(P, b, L, n); else if (L.estado === ACAMPADA) campa(P, b, L, n); if (L.estado !== ACAMPADA && L.camp >= 0) P.desarma(L.camp);
    });
    for (const e of X.colonia) if (e >= 0) P.entra(b, 'c', HOJA.colonia);
  },
  /** La fama es de la legión: lo que rompe uno lo suman todos, y el que entra la hereda. */
  cayo(P, b, id, por, bd) {
    const X = P.propio[b]; if (P.bando[id] === b) {
      const n = X.leg.findIndex((L) => L.camp === id), c = X.colonia.indexOf(id); if (n >= 0) X.leg[n].camp = -1; if (c >= 0) { X.colonia[c] = -1; P.di(2, 'colonia', b, P.x[id], P.z[id], { leg: LEGIONES[c] }); } const L = deCual(P, b, id);
      if (L) { const k = L.ids.indexOf(id); if (k >= 0) L.ids.splice(k, 1); if (!L.ids.length) { P.di(2, L.nivel ? 'aguila' : 'cayo', b, P.x[id], P.z[id], { leg: LEGIONES[P.marca[id] - 1] }); Object.assign(L, { ...legion(), ids: L.ids, camp: L.camp }); } }
    }
    const L = bd === b && P.bando[id] !== b && por >= 0 ? deCual(P, b, por) : null; if (!L) return false; L.roto += F.precio[P.tipo[id]]; const v = L.roto >= HOJA.fama[1] ? 2 : L.roto >= HOJA.fama[0] ? 1 : 0;
    if (v > L.nivel) { L.nivel = v; for (const i of L.ids) P.galon[i] = v; P.di(2, v > 1 ? 'famosa' : 'veterana', b, L.x, L.z, { leg: LEGIONES[P.marca[por] - 1] }); } return true;
  },
  /** Un pueblo es de la legión que acampa al lado; el ajeno, de la que se planta cuarenta segundos sin que haya nadie armado. Acampada no podría ser: el pueblo le tira. */
  toma(P, b, p) {
    const vacio = P.bando[p] === 2; if (!vacio && P.armado(1 - b, P.x[p], P.z[p], HOJA.pueblo)) return 0; const min = vacio ? ACAMPADA : PLANTADA;
    return P.propio[b].leg.some((L) => L.estado >= min && lejos(L.x, L.z, P.x[p], P.z[p]) < HOJA.pueblo) ? 1 / (vacio ? HOJA.vacio : HOJA.ajeno) : 0;
  },

  /* ---------------------------------------------------------------- lo que le mandan */
  contesta(P, b, o, deveras) {
    if (o.q === 'producir') return o.k === 'leg' && cuantasSon(P, b) >= 3 ? 'maximo' : ''; if (!MANDA.has(o.q) || !o.ids.length || !saldra(P, b, o)) return '';
    const X = P.propio[b], N = lasDe(P, b, o.ids), ids = o.ids.filter((i) => !deCual(P, b, i)), e = o.blanco, x = o.q === 'atacar' ? P.x[e] : o.q === 'mover' || o.q === 'avanzar' ? o.x : NaN, z = o.q === 'atacar' ? P.z[e] : o.z; let queda = 0;
    for (const n of N) {
      const L = X.leg[n], seg = noSeVa(P, b, L, x, z); if (seg) { queda = Math.max(queda, seg); if (deveras) retiene(P, b, L, n, seg, { q: o.q, x: o.x ?? 0, z: o.z ?? 0, blanco: e ?? -1 }); continue; } ids.push(...L.ids); if (!deveras) continue;
      L.va = null; L.noVa = 0; L.pide = null; L.iba = o.q === 'parar' || o.q === 'guardia' || o.q === 'dispersar' ? null : { q: o.q, x: x, z: z, blanco: e ?? -1, gen: e >= 0 ? P.gen[e] : 0 }; if (o.q === 'guardia') quedaPlantada(P, L, P.giro[cabo(P, L)]); else L.estado = SUELTA;
    }
    if (queda) P.noEn = queda; if (!ids.length) return queda ? '~noseva' : 'manda'; const r = { ...o, ids: ids.sort((i, j) => i - j) }; return queda ? { o: r, luego: 'noseva' } : r;
  },
  hace: {
    /** W: el punto dice dónde se para; la flecha, para dónde mira. Con varias, una al lado de la otra. */
    planta: {
      lleva: 'ipL', haz(P, b, o, deveras) {
        const X = P.propio[b], { L, giro } = hilera(P, b, o); if (!L.length) return 'quienes';
        if (L.some((p) => enMonte(P, p.x, p.z, 2))) return 'arboles'; let queda = 0, va = 0; for (const p of L) p.seg = noSeVa(P, b, X.leg[p.n], p.x, p.z); for (const p of L) if (p.seg) queda = Math.max(queda, p.seg); else va++;
        if (deveras) for (const p of L) if (p.seg) retiene(P, b, X.leg[p.n], p.n, p.seg, { q: 'planta', x: p.x, z: p.z, giro }); else { X.leg[p.n].iba = null; vaA(P, b, X.leg[p.n], p.x, p.z, giro); } if (queda) P.noEn = queda; return queda ? '~noseva' : '';
      },
    },
    /** Regla 7. La primera Famosa de las elegidas que pueda: se va para siempre y el campamento queda. */
    tierra: {
      lleva: 'i', haz(P, b, o, deveras) {
        const X = P.propio[b], N = lasDe(P, b, o.ids); if (!N.length) return 'quienes'; const f = N.filter((n) => X.leg[n].nivel > 1); if (!f.length) return 'fama'; const g = f.filter((n) => X.colonia[n] < 0); if (!g.length) return 'tiene'; const a = g.filter((n) => X.leg[n].estado === ACAMPADA && X.leg[n].camp >= 0); if (!a.length) return 'acampada';
        const n = a.find((n) => P.t - suTiro(P, X.leg[n]) >= HOJA.calma); if (n === undefined) return 'tiros'; const L = X.leg[n], x = P.x[L.camp], z = P.z[L.camp]; if (enCirculo(P, b, x, z)) return 'circulo'; if (!deveras) return '';
        const ids = L.ids.slice(), e = L.camp; L.ids = []; for (const i of ids) P.saca(i); P.desarma(e); Object.assign(L, legion()); X.colonia[n] = P.crea(b, 'colonia', x, z); P.di(2, 'tierra', b, x, z, { leg: LEGIONES[n] }); return '';
      },
    },
  },

  /* ---------------------------------------------------------------- para la computadora */
  pesa(P, b, i) { const v = COMUN.pesa(P, b, i), L = v ? deCual(P, b, i) : null; return L ? v * (cubre(P, L) ? 1.3 : 1) * [1, 1.17, 1.35][L.nivel] : v; },   // lo de la fama, a ojo: la mitad de lo que suma pegar y aguantar más
  flanco(P, b) { return P.propio[b].colonia.filter((e) => e >= 0).map((e) => ({ x: P.x[e], z: P.z[e], id: e, vale: 1.4 })); },
  trato() { return { puntas: 2, abierto: false, congente: 0, esperaHasta: 0, noEntrar: [] }; },
  ia: { manera, gesto, sirve: null, ordena },
};

/** Qué quiere en cada etapa: las tres legiones primero, y comida, que es lo que se lleva cada una; después, fierros para los tanques. */
function manera(E) {
  const et = E.P.eco[E.bando].et; return { m: [0.8, 0.62, 0.68, 0.75], obr: [11, 18, 25, 30], et: [9, 16, 22], etT: [270, 570, 1000], espera: [200, 150, 60, 45], toma: 0, npar: 0, caza: 0, salva: 0, cuar0: 0, mezcla: [null, { leg: 3 }, { leg: 3, tan: 3.6 }, { leg: 3, tan: 4.4, art: 1.3, nav: 0.8 }, { leg: 2.6, tan: 5.4, art: 1.5, nav: 0.9 }][et], reparto: [null, { c: 225, h: 175, l: 0 }, { c: 230, h: 190, l: 50 }, { c: 210, h: 240, l: 60 }, { c: 180, h: 260, l: 80 }][et] };
}
/** ¿El grueso va a pelear? Ir a un pueblo vacío no es: de eso se ocupa el gesto. */
const guerrea = (E) => !!E.alarma || (E.main.st === 'va' && !!E.main.T && !(E.main.T.pt !== undefined && E.P.bando[E.main.T.pt] === 2));
/** Lo que el general les quiere mandar. Una legión va entera, así que se lo dice al cabo; en calma es del gesto y no se entera; plantada en una pelea, sólo hace caso si es para irse. */
function ordena(E, ids, g) {
  const P = E.P, b = E.bando, Y = E.suyo, S = ids.filter((i) => !deCual(P, b, i)), va = guerrea(E); Y.quiere ??= [null, null, null];
  P.propio[b].leg.forEach((L, n) => {
    if (!L.ids.length || !L.ids.some((i) => ids.includes(i))) return; Y.quiere[n] = { q: g.q, x: g.x, z: g.z, blanco: g.blanco ?? -1, gen: g.blanco >= 0 ? P.gen[g.blanco] : 0 };
    if (E.main.st === 'huye' || g.q === 'mover' || (va && !(L.estado >= PLANTADA && enfrente(P, b, L.x, L.z, 60).v > 60))) S.push(cabo(P, L));
  }); return S.sort((i, j) => i - j);
}
/** Una vez por segundo, legión por legión. El general dice adónde va cada una (ver `ordena`); acá se decide cuándo se planta, dónde acampa y a quién se le da la tierra. */
function gesto(E) {
  const P = E.P, b = E.bando, o = 1 - b, X = P.propio[b], Y = E.suyo; Y.hasta ??= [0, 0, 0]; const hay = [0, 1, 2].filter((n) => X.leg[n].ids.length), M = E.main, casa = P.mapa.bases[o], guerra = guerrea(E);
  const planta = (L, n, x, z, x2, z2) => { Y.hasta[n] = P.t + 4; return P.orden(b, { q: 'propio', v: 'planta', ids: L.ids.slice(), x, z, x2, z2 }); }, hacia = (x, z, d) => { const l = lejos(x, z, casa.x, casa.z) || 1; return [x + ((casa.x - x) / l) * d, z + ((casa.z - z) / l) * d]; };
  if (P.t < 1320 && hay.length > 2) for (const n of hay) { const L = X.leg[n]; if (L.nivel > 1 && L.estado === ACAMPADA && !enfrente(P, b, L.x, L.z, 120).v && P.orden(b, { q: 'propio', v: 'tierra', ids: L.ids.slice() })) return; }
  const libres = []; for (const n of hay) {
    const L = X.leg[n]; if (P.t < Y.hasta[n]) continue; const e = enfrente(P, b, L.x, L.z, 60), g = Y.quiere?.[n] ?? null, blanco = g && g.blanco >= 0 && P.vivo[g.blanco] && P.gen[g.blanco] === g.gen ? g.blanco : -1;
    // le viene encima mucho más de lo que hay ahí: vuelve con los demás, antes de que lleguen
    if (!E.alarma && P.t - L.tiro > 3 && lejos(L.x, L.z, E.plaza.x, E.plaza.z) > 60 && P.pesa(o, L.x, L.z, 95) > 1.3 * (P.pesa(b, L.x, L.z, 60) + 0.5 * E.muro(b, L.x, L.z, 45))) { Y.hasta[n] = P.t + 8; P.orden(b, { q: 'mover', ids: L.ids.slice(), x: E.plaza.x, z: E.plaza.z }); continue; }
    if (e.v > 60) { if (L.estado === SUELTA && !L.va && M.st !== 'huye' && e.d < (guerra && !E.alarma ? 32 : 40)) planta(L, n, L.x, L.z, e.x, e.z); else if (L.estado >= PLANTADA && guerra && g && P.t - L.tiro > 5 && e.d > 40) { Y.hasta[n] = P.t + 6; P.orden(b, { ...g, ids: L.ids.slice() }); } continue; }
    if (guerra && blanco >= 0 && P.tipo[blanco] === T.pueblo) { if (L.estado === SUELTA && !L.va && lejos(L.x, L.z, P.x[blanco], P.z[blanco]) < 45) { const l = lejos(L.x, L.z, P.x[blanco], P.z[blanco]) || 1, k = 15 / l; planta(L, n, P.x[blanco] + (L.x - P.x[blanco]) * k, P.z[blanco] + (L.z - P.z[blanco]) * k, P.x[blanco], P.z[blanco]); } continue; }
    if (guerra && E.de.get(cabo(P, L))?.sq === M) { if (L.estado >= PLANTADA && g && lejos(L.x, L.z, g.x, g.z) > 25 && P.t - L.tiro > 5) { Y.hasta[n] = P.t + 6; P.orden(b, { ...g, ids: L.ids.slice() }); } continue; } const q = L.va ?? (L.estado >= PLANTADA ? L : null); if (!L.va && !E.alarma && !(q && P.t - L.desde < 75 && P.pueblos.some((p) => P.bando[p] !== b && lejos(q.x, q.z, P.x[p], P.z[p]) < HOJA.pueblo))) libres.push(n);   // la que está tomando un pueblo no se va a otro
  }
  // en calma: al próximo pueblo, la de menos fama; las demás, a comer donde todavía hay
  const van = (p) => hay.some((n) => { const L = X.leg[n], q = L.va ?? (L.estado >= PLANTADA ? L : null); return q && lejos(q.x, q.z, P.x[p], P.z[p]) < HOJA.pueblo; }); let p0 = -1, w = 1e9;
  if (P.t > PUEBLO.abre - 40) for (const p of P.pueblos) if (P.bando[p] !== b && E.queda(p) && !van(p) && !enCirculo(P, b, P.x[p], P.z[p]) && P.pesa(o, P.x[p], P.z[p], 70) < 100 && E.muro(o, P.x[p], P.z[p], 45) <= F.peso[T.pueblo]) { const d = lejos(P.x[p], P.z[p], E.B.x, E.B.z); if (d < w) { w = d; p0 = p; } }
  if (p0 >= 0 && libres.length) { const [n] = libres.slice().sort((m, k) => X.leg[m].roto - X.leg[k].roto || m - k), L = X.leg[n], l = lejos(E.B.x, E.B.z, P.x[p0], P.z[p0]) || 1, x = P.x[p0] + ((E.B.x - P.x[p0]) / l) * 15, z = P.z[p0] + ((E.B.z - P.z[p0]) / l) * 15; if (planta(L, n, x, z, ...hacia(x, z, 20))) { Y.hasta[n] = P.t + 10; libres.splice(libres.indexOf(n), 1); } }
  for (const n of libres) {
    const L = X.leg[n]; if (L.estado === ACAMPADA && comeAca(P, b, L.x, L.z)) continue; if (L.estado === PLANTADA && P.t - Math.max(L.desde, L.tiro) < HOJA.acampa + 4) continue; const p = buscaTierra(E, X, n, hay); Y.hasta[n] = P.t + 12; if (p) { if (planta(L, n, p.x, p.z, ...hacia(p.x, p.z, 20))) { Y.hasta[n] = P.t + 12; Y.mudanzas = (Y.mudanzas ?? 0) + 1; } } else if (L.estado === SUELTA) planta(L, n, L.x, L.z, ...hacia(L.x, L.z, 20));
  }
}
/** Tierra sin pelar, hacia adelante, a mano de otra legión o de casa, y sin nadie del otro cerca. */
function buscaTierra(E, X, n, hay) {
  const P = E.P, b = E.bando, L = X.leg[n]; let m = null, w = 1e9; for (let a = 0; a < 16; a++) for (const r of [35, 70, 100, 135, 170]) {
    const x = L.x + r * Cuentas.sin((a * Math.PI) / 8), z = L.z + r * Cuentas.cos((a * Math.PI) / 8), u = E.adel(x, z); if (u < 20 || u > 0.55 * E.largo) continue; const t = tierraDe(X, x, z); if (t && t.q > 0.6 * HOJA.hasta) continue; if (P.pesa(1 - b, x, z, 110) > 0) continue;
    let d = lejos(x, z, E.B.x, E.B.z) - 60; for (const k of hay) if (k !== n) d = Math.min(d, lejos(x, z, X.leg[k].x, X.leg[k].z)); const v = r * 0.5 + Math.max(0, d - 60) - u * 0.15 + (t ? 40 : 0); if (v < w && sitio(P, b, x, z)) { w = v; m = { x, z }; }
  } return m;
}

export default congela(ROMA);
