import { UNIDADES, PLAZAS, vacio, copia, tropa, cuantas } from '../battle/ejercito.js';
import { deGen, enG } from './generales.js';
import { ANA, DATO, FACS, alcanza, cruza, cupo, paga, suyos, tiene, valor, vecinos } from './reglas.js';

/**
 * EJÉRCITOS Y GUARNICIONES — solo las reglas. En cada territorio puede haber dos cosas:
 *   la guarnición (T.E, con sus búnkeres y antiaéreos): cuida ese lugar y no sale nunca. Entra lo que deje la base (T.f, de 1 a 3).
 *   un ejército (T.a, guardado en G.A): hasta PLAZAS unidades (de 8 a 20, según el límite de la guerra) que van juntas. Es lo único que se mueve y lo único que ataca.
 * G.A[id] = { t, k, E, num, p: pasos que le quedan este turno, r: lo reclutado este turno, nu: los que todavía no pueden marchar }.
 * El que defiende pelea con las dos cosas juntas. Si pierde, la guarnición cae y el ejército se repliega.
 */
export const PASOS = 2, ATACA = 2, FORMA = 1;
/** Las bases: todo territorio tiene al menos un puesto. */
export const BASES = {
  1: { n: 'Puesto', cupo: 4, bun: 1, aa: 1, d: 'Un puesto de mando con bolsas y una ametralladora' },
  2: { n: 'Base', cupo: 5, bun: 2, aa: 1, c: [6, 2, 0], d: 'Cuartel cercado, dos ametralladoras y trincheras' },
  3: { n: 'Bastión', cupo: 6, bun: 3, aa: 2, c: [11, 3, 0], d: 'Cuartel de hormigón, tres ametralladoras y un obús' },
};
export const nivelBase = (G, k) => G.T[k].f ?? 1;
export const baseDe = (G, k) => BASES[nivelBase(G, k)];

/* ------------------------------------------------------------- consultas */

export const ejEn = (G, k) => (G.T[k].a && G.A[G.T[k].a]) || null;
export const ejercitos = (G, t) => Object.keys(G.A).filter((id) => G.A[id].t === t);
export const topeEj = (G, t) => Math.min(5, 2 + Math.floor(suyos(G, t).length / 5));
/** Toda la tropa que hay en un territorio: guarnición y ejército. Con las obras. */
export const todo = (G, k) => { const E = copia(G.T[k].E), A = ejEn(G, k); if (A) for (const u in UNIDADES) E[u] += A.E[u]; return E; };
export const hayEn = (G, k) => cuantas(G.T[k].E) + cuantas(ejEn(G, k)?.E);
/** Los barcos amarrados no ocupan lugar en la guarnición. */
export const enGuar = (G, k) => cuantas(G.T[k].E) - G.T[k].E.flo;
export const cabeG = (G, k, u) => (u === 'flo' ? !!DATO[k].costa : enGuar(G, k) < baseDe(G, k).cupo) && G.T[k].E[u] < UNIDADES[u].max;
export const cabeE = (A, u) => cuantas(A.E) < PLAZAS && A.E[u] < UNIDADES[u].max;
/** ¿Los reclutas de acá salen marchando el mismo turno? */
const yaMarchan = (G, k, t) => t === 'FCU' || !!G.T[k].cua || tiene(G, t, 'punt');
const verdes = (A) => Object.values(A.nu ?? {}).some((n) => n > 0);
/** Por qué un ejército no puede salir; null si puede. */
export const trabaSalir = (G, id) => { const A = G.A[id]; return !cuantas(A.E) ? 'No tiene tropa' : verdes(A) ? 'Sumó reclutas este turno: marcha el que viene' : A.p < 1 ? 'Ya marchó este turno' : null; };
export const trabaAtaque = (G, id) => trabaSalir(G, id) ?? (G.A[id].p < ATACA ? 'Después de marchar no le queda tiempo para atacar' : null);
export const pasosDe = (G, t) => PASOS + (tiene(G, t, 'tren') ? 1 : 0);
/** Adónde llega marchando por territorio propio: { territorio: pasos }. */
export function alcance(G, id, n = G.A[id].p) {
  const A = G.A[id], d = { [A.k]: 0 }, Q = [A.k]; while (Q.length) { const k = Q.shift(); if (d[k] >= n) continue; for (const [x, mar] of vecinos(k)) if (G.T[x].d === A.t && d[x] == null && (!mar || cruza(G, k, A.E, A.t))) { d[x] = d[k] + 1; Q.push(x); } } delete d[A.k]; return d;
}
/** ¿Entran los dos ejércitos en uno? */
const juntos = (A, B) => { const E = tropa(A.E); if (!DATO[B.k].costa) E.flo = 0; return cuantas(E) + cuantas(B.E) <= PLAZAS && Object.keys(UNIDADES).every((u) => E[u] + B.E[u] <= UNIDADES[u].max); };
/** Por qué un ejército no puede marchar a un territorio propio; null si puede. */
export function trabaMarcha(G, id, b) {
  const A = G.A[id], no = trabaSalir(G, id); if (no) return no; if (G.T[b].d !== A.t) return 'Ese territorio no es tuyo'; if (alcance(G, id)[b] == null) return 'No llega este turno'; if (!DATO[b].costa && cuantas(A.E) === A.E.flo) return 'La flota no puede ir tierra adentro'; const O = ejEn(G, b); return O && !juntos(A, O) ? 'Ya hay un ejército y no entran los dos' : null;
}
export const nombreEj = (A) => `${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][A.num - 1] ?? A.num} Ejército`;

/* ------------------------------------------------------------- cambios */

export function crea(G, t, k, E = {}) {
  const id = 'e' + (G.nA = (G.nA ?? 0) + 1), ya = ejercitos(G, t).map((x) => G.A[x].num); let num = 1; while (ya.includes(num)) num++;
  G.A[id] = { t, k, E: tropa(E), num, p: 0 }; G.T[k].a = id; return id;
}
export function borra(G, id) { const A = G.A[id]; if (!A) return; if (A.k && G.T[A.k].a === id) delete G.T[A.k].a; delete G.A[id]; }
/** Lo lleva a otro territorio, con su general. */
export function pone(G, id, b) {
  const A = G.A[id], a = A.k, g = a && G.T[a].d === A.t ? enG(G, a) : null; if (a && G.T[a].a === id) delete G.T[a].a; A.k = b; G.T[b].a = id;
  if (g && G.gen[g]) { const o = G.T[b].g; delete G.T[a].g; G.T[b].g = g; G.gen[g].k = b; if (o && o !== g) { G.T[a].g = o; G.gen[o].k = a; } }
}
/** Los barcos no van tierra adentro: quedan amarrados donde estaban. */
export function amarra(G, id, b) { const A = G.A[id]; if (A.E.flo && !DATO[b].costa) { G.T[A.k].E.flo += A.E.flo; A.E.flo = 0; } }

export function marchar(G, id, b, t = G.yo) {
  const A = G.A[id]; if (!A || A.t !== t || trabaMarcha(G, id, b)) return false; if (t === G.yo) { if (G.ordenes < 1) return false; G.ordenes--; }
  A.p -= alcance(G, id)[b]; delete A.r; amarra(G, id, b); const O = ejEn(G, b); if (!O) { pone(G, id, b); return true; }
  const a = A.k, g = G.T[a].g; for (const u in UNIDADES) O.E[u] += A.E[u]; O.p = Math.min(O.p, A.p); borra(G, id); if (g && !G.T[b].g) { delete G.T[a].g; G.T[b].g = g; G.gen[g].k = b; } return true;
}
/** Pasar una unidad de la guarnición al ejército (a = 'e') o al revés (a = 'g'). No gasta órdenes. */
export function puedePasar(G, k, u, a, t = G.yo) { const T = G.T[k], A = ejEn(G, k); if (T.d !== t || !A) return false; return a === 'e' ? T.E[u] > 0 && cabeE(A, u) : A.E[u] > 0 && cabeG(G, k, u); }
export function pasar(G, k, u, a, t = G.yo) {
  if (!puedePasar(G, k, u, a, t)) return false; const T = G.T[k], A = ejEn(G, k), va = (o, d) => { if (o.r?.[u] > 0) { o.r[u]--; (d.r ??= {})[u] = (d.r[u] ?? 0) + 1; return true; } return false; };
  if (a === 'e') { T.E[u]--; A.E[u]++; if ((T.r?.[u] ?? 0) > T.E[u] && va(T, A) && !yaMarchan(G, k, t)) (A.nu ??= {})[u] = (A.nu[u] ?? 0) + 1; } else { A.E[u]--; T.E[u]++; va(A, T); if (A.nu?.[u]) A.nu[u]--; }
  return true;
}
/** Por qué no se puede formar un ejército nuevo con la guarnición; null si se puede. */
export function trabaFormar(G, k, t = G.yo) { const T = G.T[k]; return T.d !== t ? 'No es tuyo' : T.a ? 'Ya hay un ejército acá' : ejercitos(G, t).length >= topeEj(G, t) ? 'No podés tener más ejércitos: hay uno más cada cinco territorios' : !enGuar(G, k) ? 'La guarnición está vacía' : t === G.yo && G.ordenes < FORMA ? 'No quedan órdenes' : null; }
/** Sale toda la guarnición menos uno de infantería, si hay con qué. Marcha el turno que viene. */
export function formar(G, k, t = G.yo) { if (trabaFormar(G, k, t)) return null; if (t === G.yo) G.ordenes -= FORMA; const T = G.T[k], E = tropa(T.E), id = crea(G, t, k); if (cuantas(E) > 1 && E.inf) E.inf--; for (const u in E) for (let i = 0; i < E[u]; i++) pasar(G, k, u, 'e', t); return id; }
/** El ejército se vuelve guarnición. Lo que no entra no deja disolverlo. */
export function puedeDisolver(G, k, t = G.yo) { const A = ejEn(G, k), T = G.T[k]; return !!A && A.t === t && enGuar(G, k) + cuantas(A.E) - A.E.flo <= baseDe(G, k).cupo && Object.keys(UNIDADES).every((u) => T.E[u] + A.E[u] <= UNIDADES[u].max) && (!A.E.flo || !!DATO[k].costa); }
export function disolver(G, k, t = G.yo) { if (!puedeDisolver(G, k, t)) return false; const A = ejEn(G, k), T = G.T[k]; for (const u in UNIDADES) { T.E[u] += A.E[u]; if (A.r?.[u]) (T.r ??= {})[u] = (T.r[u] ?? 0) + A.r[u]; } borra(G, T.a); return true; }

/** Mejorar la base: de a un nivel, y una vez por turno en cada territorio. */
export const costoBase = (G, k, t = G.yo) => { const c = BASES[nivelBase(G, k) + 1]?.c; return c ? (tiene(G, t, 'fort') ? c.map((x) => Math.ceil(x / 2)) : c) : null; };
export function trabaBase(G, k, t = G.yo) { const T = G.T[k], c = costoBase(G, k, t); return T.d !== t ? 'No es tuyo' : !c ? 'Ya es un bastión' : T.oc > 0 ? 'Hay que esperar a que se calme la ocupación' : T.fo === G.turno ? 'Una mejora por turno' : alcanza(G, t, c) ? null : 'No alcanzan los recursos'; }
export function subirBase(G, k, t = G.yo) { if (trabaBase(G, k, t)) return false; paga(G, t, costoBase(G, k, t)); G.T[k].f = nivelBase(G, k) + 1; G.T[k].fo = G.turno; return true; }

/** Suma o quita unidades sueltas (sucesos, golpes, bajas): primero la guarnición, después el ejército. */
export function suma1(G, k, u) { const A = ejEn(G, k); if (cabeG(G, k, u)) G.T[k].E[u]++; else if (A && cabeE(A, u)) A.E[u]++; else return false; return true; }
export function quita1(G, k, u) { const T = G.T[k], A = ejEn(G, k); if (T.E[u] > 0) { T.E[u]--; if (T.r?.[u] > T.E[u]) T.r[u] = T.E[u]; } else if (A?.E[u] > 0) { A.E[u]--; for (const q of [A.r, A.nu]) if (q?.[u] > A.E[u]) q[u] = A.E[u]; if (!cuantas(A.E)) borra(G, T.a); } else return false; return true; }
/** Empieza el turno de una facción. */
export function descansa(G, t) { for (const id of ejercitos(G, t)) { const A = G.A[id]; if (!cuantas(A.E)) { borra(G, id); continue; } A.p = pasosDe(G, t); delete A.r; delete A.nu; } }

/* -------------------------------------------------------- repliegue */

/** El ejército que perdió su lugar se corre a un territorio propio al lado. Si no hay libre, se reparte donde entre. Devuelve lo que se perdió. */
export function repliega(G, id) {
  const A = G.A[id], a = A.k, L = vecinos(a).filter((x) => !x[1] && G.T[x[0]].d === A.t).map((x) => x[0]), pierde = vacio(); if (G.T[a].a === id) delete G.T[a].a; A.k = null; A.p = 0;
  const v = L.filter((k) => !G.T[k].a).sort((x, y) => (G.T[y].cap === A.t) - (G.T[x].cap === A.t) || valor(y) - valor(x))[0];
  if (v) { if (A.E.flo && !DATO[v].costa) { pierde.flo = A.E.flo; A.E.flo = 0; } if (!cuantas(A.E)) { borra(G, id); return pierde; } A.k = v; G.T[v].a = id; return pierde; }
  for (const u of ['uni', 'tan', 'avi', 'art', 'inf', 'mot', 'flo']) while (A.E[u] > 0) { A.E[u]--; if (!L.some((k) => suma1(G, k, u))) pierde[u]++; } delete G.A[id]; return pierde;
}

/* ------------------------------------------------- empezar y migrar */

/** Las dos primeras columnas: una en la capital y otra con el segundo general. */
export function empiezaE(G) {
  G.A = {}; G.nA = 0; for (const t of FACS) {
    const S = suyos(G, t); if (!S.length) continue; const c = S.find((k) => G.T[k].cap === t) ?? S[0], o = deGen(G, t).map((id) => G.gen[id].k).find((k) => k && k !== c) ?? S.find((k) => k !== c);
    crea(G, t, c, { inf: 3, mot: 1, tan: 1, art: 1, flo: G.T[c].E.flo }); G.T[c].E.flo = 0; if (o) crea(G, t, o, { inf: 2, mot: 1, tan: 1 });
  }
}
/** Una guerra guardada de cuando toda la tropa era una sola: los montones más grandes pasan a ser ejércitos. */
export function migraE(G) {
  G.A = {}; G.nA = 0; for (const k in G.T) { const T = G.T[k]; T.f ??= T.cap ? 2 : 1; if (T.E.bun > BASES[T.f].bun) T.f = Math.min(3, T.E.bun); T.m = T.r = T.o = undefined; }
  for (const B of [G.asalto, G.mia]) if (B && G.T[B.de]) for (const u in UNIDADES) G.T[B.de].E[u] += B.E[u] ?? 0; G.asalto = null; delete G.mia;
  for (const t of FACS) {
    const S = suyos(G, t).sort((a, b) => cuantas(G.T[b].E) - cuantas(G.T[a].E)); let n = 0; for (const k of S) {
      const T = G.T[k], E = tropa(T.E), q = cuantas(E); if (q < 3 || (n >= topeEj(G, t) && q <= BASES[T.f].cupo)) continue; let deja = Math.min(2, E.inf); E.inf -= deja; T.E = { ...T.E, ...tropa({ inf: deja }) };
      while (cuantas(E) > PLAZAS) { const u = Object.keys(E).find((x) => E[x]); E[u]--; T.E[u]++; } if (cuantas(E)) { crea(G, t, k, E); n++; } else T.E.inf += 0;
    }
    descansa(G, t);
  }
}
/** Los territorios sin dueño también tienen su puesto. */
export const nivelInicial = (D, capital, urbano) => (capital || (D.de == null && urbano) ? 2 : 1);
export const esLibre = (G, k) => G.T[k].d === ANA;
export { cupo };
