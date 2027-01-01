/**
 * Roma: los cañones pegan más y toda la tropa sube de grado antes (`VENTAJA.NRE`, ventajas.js). Arriba de eso, dos extras: el águila, que junta a un grupo a pie en una legión que nace veterana, aprende junta y guarda lo que aprendió, y el Testudo, que se come los tiros de frente de los que van atrás.
 * Las reglas numeradas son las de plan/facciones/hojas/NRE.md, y sus números están en `HOJA`. El que nunca toca la W ni saca un Testudo juega, paso por paso, la partida de la ventaja sola: el cuaderno queda vacío hasta la primera legión (pruebas/propio/NRE.mjs).
 *
 * `P.propio[b].leg`: las legiones que hay, hasta tres. De cada una: `n`, cuál es, de 1 a 3 (I, V y XII) · `ids`, los suyos, el primero lleva el palo · `nivel`, el grado del águila, que no baja · `forma`, a qué hora queda formada; 0, ya está · `poca`, si ya se avisó que le quedan pocos · `sola`, 1 si cayó el último que estaba afuera y adentro de algo quedan menos de seis · `x`, `z`, dónde está el águila. `veces` y `caidas`: cuántas se formaron y cuántas águilas se perdieron
 * De la tropa: `marca`, su legión, de 1 a 3; 0, anda suelto · `vence`, desde qué hora el recién llegado tiene el grado del águila.
 */
import { F, T, GALON } from '../datos.js';
import { paga, falta } from '../economia.js';
import { MOVER, AVANZAR } from '../marcha.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { cercano, conTiros } from './reglas.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  min: 6, max: 12, cuesta: Object.freeze({ c: 100, h: 0, l: 0 }), forma: 8, por: Object.freeze([0, 1, 2, 3, 3]),   // de cuántos a cuántos · lo que sale · segundos plantados · cuántas legiones a la vez, por etapa
  cerca: 18, nuevo: 60, nace: 1, medio: 3, entre: 2, poca: 3, lejos: 25,                          // metros a los que se está junto · segundos hasta que el nuevo tiene el grado · con qué grado nace el águila · la mitad es de tres para arriba · lo que rompe uno les cuenta a los demás, partido por esto · con cuántos se avisa que se la lleven · a cuántos metros del águila el que quedó suelto vuelve solo
  cubre: 10, frente: 0.5,                                                    // el Testudo: metros para atrás que cubre · hasta qué costado, en coseno: 60 grados
});
/** Cómo se llaman, por su número en `marca`. */
export const NUMERO = Object.freeze(['', 'I', 'V', 'XII']);
const NADA = Object.freeze([]), AJENA = 120, ATAJA = new Set(['bala', 'cohete', 'perforante']), VAN = new Set(['mover', 'avanzar', 'atacar', 'parar', 'guardia', 'dispersar']);
const d2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z), APIE = F.inf.map((v, t) => !!v && !!F.arma[t] && !F.edif[t]);

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
export const legiones = (P, b) => P.propio[b].leg ?? NADA;
/** ¿Sirve para una legión? Los de a pie con arma, y que no estén adentro de algo. */
export const sirve = (P, i) => APIE[P.tipo[i]] && !P.fuera[i];
/** De qué legión es, o `undefined`. */
export const deCual = (P, i) => (P.marca[i] > 0 && APIE[P.tipo[i]] ? legiones(P, P.bando[i]).find((L) => L.n === P.marca[i]) : undefined);
/** Los que le quedan: el que se fue no cuenta, y su número puede ser ya de otro. */
export const quedan = (P, b, L) => L.ids.filter((i) => P.vivo[i] && P.bando[i] === b && P.marca[i] === L.n);
/** El grado que se ganó cada uno solo, sin contar el del águila. */
export function grado(P, i) { const t = P.tipo[i], g = P.merito[i] / F.precio[t], de = P.ley[P.bando[i]].ventaja?.grado[t] ?? GALON; return g >= de.dos ? 2 : g >= de.uno ? 1 : 0; }
export const tope = (P, b) => HOJA.por[P.eco[b].et];
/** De los sueltos, los que están a menos de `HOJA.cerca` de ahí, los más cercanos primero. */
const alLado = (P, L, x, z) => L.filter((i) => d2(P, i, x, z) < HOJA.cerca * HOJA.cerca).sort((i, j) => d2(P, i, x, z) - d2(P, j, x, z) || i - j);
/** Los que harían una legión: alrededor del que más gente tiene al lado, hasta doce. El promedio de dos grupos cae en el pasto. */
export function juntos(P, L) { let M = NADA; for (const i of L) { const C = alLado(P, L, P.x[i], P.z[i]); if (C.length > M.length) M = C; } return M.slice(0, HOJA.max); }
/** A quiénes sumaría: los elegidos que anden sueltos y los que estén al lado del águila. */
export function sumaria(P, b, L, ids = NADA) { const de = new Set(ids), C = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!P.marca[i] && P.vivo[i] && sirve(P, i)) C.push(i); } const V = alLado(P, C, L.x, L.z); return [...V.filter((i) => de.has(i)), ...V.filter((i) => !de.has(i))].slice(0, HOJA.max - quedan(P, b, L).length); }
/** Desde cuándo va a tener el grado el que entró último; 0, ya lo tienen todos. */
export const aprenden = (P, b, L) => quedan(P, b, L).reduce((h, i) => (P.vence[i] > P.t ? Math.max(h, P.vence[i]) : h), 0);

/* ---------------------------------------------------------------- la vida de una legión */
const saca = (P, b, L) => { const G = P.propio[b].leg; G.splice(G.indexOf(L), 1); };
/** 1. Se movieron, o quedaron menos de seis: no se forma, y vuelve la plata. */
function deja(P, b, L) { saca(P, b, L); for (const i of quedan(P, b, L)) P.marca[i] = P.vence[i] = 0; paga(P, b, HOJA.cuesta, -1); if (!legiones(P, b).some((o) => o.forma)) P.quitaMal(b, 'forma'); P.di(b, 'noforma', b, L.x, L.z); }
/** Una vez por segundo: se termina de formar, sube el águila, cada uno recibe su grado, y el que se quedó atrás vuelve. */
function corre(P, b, L) {
  L.ids = quedan(P, b, L); const V = L.ids, n = V.length, dato = { n: NUMERO[L.n] };
  if (L.forma) { if (n < HOJA.min) return deja(P, b, L); if (P.t + 1e-6 < L.forma) return; L.forma = 0; if (!legiones(P, b).some((o) => o.forma)) P.quitaMal(b, 'forma'); P.di(2, 'legion', b, L.x, L.z, { ...dato, k: n }); }
  if (!n || L.sola) { saca(P, b, L); for (const i of V) { P.marca[i] = P.vence[i] = 0; P.galon[i] = grado(P, i); } P.propio[b].caidas = (P.propio[b].caidas ?? 0) + 1; P.di(2, 'caida', b, L.x, L.z, dato); return; }      // 6. cayó entera, o no quedó nadie afuera: uno guardado en una casa no sostiene el águila
  L.x = P.x[V[0]]; L.z = P.z[V[0]]; const G = V.map((i) => grado(P, i)), pide = Math.max(HOJA.medio, n / 2);
  for (let g = 2; g > L.nivel; g--) if (G.filter((v) => v >= g).length >= pide) { L.nivel = g; P.di(2, g > 1 ? 'elite' : 'veterana', b, L.x, L.z, dato); break; }   // 3. el grado que ya alcanzó la mitad es del águila
  V.forEach((i, k) => { const g = P.vence[i] <= P.t ? Math.max(G[k], L.nivel) : G[k]; if (P.galon[i] !== g) P.galon[i] = g; });
  if (n > HOJA.poca) L.poca = 0; else if (!L.poca) { L.poca = 1; P.di(b, 'poca', b, L.x, L.z, { ...dato, k: n }); }
  const S = V.filter((i) => P.ord[i] === 0 && P.blanco[i] < 0 && !P.fuera[i] && !P.oficio[i] && d2(P, i, L.x, L.z) > HOJA.lejos * HOJA.lejos); if (S.length) P._tropa(b, { q: 'avanzar', ids: S, x: L.x, z: L.z }, { callada: true });   // 5. no se separan
}
/** 1 y 2. Seis a doce juntos, plantados ocho segundos. */
function forma(P, b, A, deveras) {
  const G = legiones(P, b), t = tope(P, b); if (G.length >= t) { P.noDatos = { n: t }; return 'aguilas'; } if (A.length < HOJA.min) return 'pocos'; const ids = juntos(P, A); if (ids.length < HOJA.min) return 'separados'; const no = falta(P, b, HOJA.cuesta); if (no || !deveras) return no;
  const X = P.propio[b], x = P.x[ids[0]], z = P.z[ids[0]], n = [1, 2, 3].find((k) => !G.some((L) => L.n === k)), L = { n, ids, nivel: HOJA.nace, forma: Math.ceil(P.t - 1e-6) + HOJA.forma, poca: 0, x, z }; paga(P, b, HOJA.cuesta); (X.leg ??= []).push(L); X.veces = (X.veces ?? 0) + 1;
  for (const i of ids) { P.marca[i] = n; P.vence[i] = 0; } P._tropa(b, { q: 'parar', ids }); if (P.armado(1 - b, x, z, AJENA) || P.edis[1 - b].some((e) => F.casa[P.tipo[e]] && d2(P, e, x, z) < AJENA * AJENA)) P.ponMal(b, 'forma', L.forma, x, z); else P.di(b, 'forma', b, x, z, { hasta: L.forma }); return '';
}
/** 4. Los de a pie que estén al lado entran a la legión, hasta doce. Con tiros encima no: ahí se la termina, o se la saca. */
function repone(P, b, L, ids, deveras) {
  if (L.forma) { P.noEn = L.forma - P.t; return 'formando'; } const V = quedan(P, b, L); if (V.length >= HOJA.max) return 'llena'; if (V.some((i) => conTiros(P, i))) return 'tiros'; const S = sumaria(P, b, L, ids); if (!S.length) return 'sinnadie';
  if (deveras) { for (const i of S) { P.marca[i] = L.n; P.vence[i] = P.t + HOJA.nuevo; L.ids.push(i); } const v = P.manda[L.ids[0]]; if (v && (v.tipo === MOVER || v.tipo === AVANZAR)) P._tropa(b, { q: v.tipo === MOVER ? 'mover' : 'avanzar', ids: S, x: v.x, z: v.z }, { callada: true }); P.di(b, 'suma', b, L.x, L.z, { n: NUMERO[L.n], k: S.length, s: HOJA.nuevo }); } return '';
}

/* ---------------------------------------------------------------- la computadora */

const IA = Object.freeze({ gente: 6, lejos: 60, plata: 40, desde: 170, casa: 45, junta: 90, cada: 25, quedan: 6, pierde: 1.3, fus: 1.3, at: 1.2, exp: 0.85, tan: 0.95 });   // con cuántos forma · a cuántos metros no puede haber nadie del otro · qué le tiene que quedar en la caja · desde qué hora · a cuántos metros de la plaza ya está en casa · desde cuántos metros llama a los sueltos, y cada cuánto · con cuántos se va de una pelea perdida, y cuánto más tiene que haber del otro
/** La que junta legiones quiere más gente a pie: con dos soldados sueltos no hay águila. */
function manera(E) { const m = SOLAS.NRE.ia.manera(E); if (!E.suyo.aguila) return m; const g = { ...m.gusta }; for (const k of ['fus', 'at', 'exp', 'tan']) g[k] *= IA[k]; return { ...m, gusta: g }; }
/** Los de una legión van con el grupo en el que está la mayoría. Al que mandaron solo a un pueblo lo releva el suelto que esté más cerca. */
function juntas(E, L, V) {
  const P = E.P, U = E.de, D = V.filter((i) => U.has(i)); if (!D.length) return; const de = new Map(); for (const i of D) { const s = U.get(i).cura >= 0 ? null : U.get(i).sq; de.set(s, (de.get(s) ?? 0) + 1); } let S = null, w = 0; for (const [s, n] of de) if (n > w) { w = n; S = s; }
  const llego = D.some((i) => U.get(i).sq === S && U.get(i).lleg);
  for (const i of D) {
    const u = U.get(i); if (u.sq === S && u.cura < 0) continue; const q = u.cura < 0 ? u.sq : null; u.cura = -1; u.sq = S; u.lleg = llego; u.o = ''; if (!q || q === E.main) continue;
    let m = -1, md = 1e9; for (const j of E.ej) { const v = U.get(j); if (P.marca[j] || !APIE[P.tipo[j]] || P.fuera[j] || !v || v.cura >= 0 || (v.sq && v.sq !== E.main)) continue; const d = d2(P, j, P.x[i], P.z[i]); if (d < md) { md = d; m = j; } } if (m >= 0) Object.assign(U.get(m), { sq: q, lleg: true, o: '' });
  }
}
const lejosDeCasa = (E, L) => Cuentas.cuad(L.x - E.plaza.x) + Cuentas.cuad(L.z - E.plaza.z) > IA.casa * IA.casa;
/** Una vez por segundo: forma con los primeros seis que se junten, donde no haya nadie cerca; repone apenas puede; y si el águila ya vale, la trae a casa cuando le quedan tres, o la mitad y la pelea va perdida. */
function gesto(E) {
  if (!E.suyo.aguila) { E.suyo.aguila = 1; E.acomoda(); }
  const P = E.P, b = E.bando, t = P.t, U = E.de, G = legiones(P, b), libre = (i) => { const u = U.get(i); return !P.marca[i] && APIE[P.tipo[i]] && !P.fuera[i] && u && u.cura < 0 && (!u.sq || u.sq === E.main); };
  for (const L of G) {
    const V = quedan(P, b, L); if (!V.length) continue; if (L.forma) { for (const i of V) if (U.has(i)) { U.get(i).sale = L.forma + 0.2; U.get(i).o = ''; } continue; } juntas(E, L, V);
    if (V.length < HOJA.max && !V.some((i) => conTiros(P, i)) && sumaria(P, b, L).length) P.orden(b, { q: 'propio', v: 'aguila', ids: V });
    if (L.nivel && lejosDeCasa(E, L) && (V.length <= HOJA.poca || (V.length <= IA.quedan && P.pesa(1 - b, L.x, L.z, 60) > IA.pierde * P.pesa(b, L.x, L.z, 60)))) { for (const i of V) if (U.has(i)) Object.assign(U.get(i), { sq: null, lleg: false, sale: t + 2.5, o: '' }); E.mandale(V, { q: 'mover', x: E.plaza.x, z: E.plaza.z }); }
  }
  if (t < IA.desde || G.length >= tope(P, b) || E.alarma || E.main.st !== 'aguanta' || P.eco[b].r.c < HOJA.cuesta.c + IA.plata) return; const S = E.ej.filter(libre), C = juntos(P, S); if (S.length < IA.gente || P.armado(1 - b, P.x[C[0]], P.z[C[0]], IA.lejos)) return;
  if (C.length >= IA.gente) { P.orden(b, { q: 'propio', v: 'aguila', ids: C }); return; } if (t < (E.suyo.llama ?? 0)) return; E.suyo.llama = t + IA.cada; const x = P.x[C[0]], z = P.z[C[0]];   // hay gente y anda desparramada: que vengan
  const V = S.filter((i) => d2(P, i, x, z) < IA.junta * IA.junta).sort((i, j) => d2(P, i, x, z) - d2(P, j, x, z) || i - j).slice(0, HOJA.max); if (V.length < IA.gente) return; for (const i of V) Object.assign(U.get(i), { sale: t + Math.min(20, Math.sqrt(d2(P, i, x, z)) / 4 + 3), o: '' }); E.mandale(V.filter((i) => d2(P, i, x, z) > 25), { q: 'mover', x, z });
}
/** Una orden a una legión es para todos: vale si le hablan a la mitad o más. Los que se están formando no se mueven, y a cuidar un lugar van los sueltos. */
function ordena(E, ids, g) {
  const P = E.P, b = E.bando, G = legiones(P, b); if (!G.length) return ids; const de = new Set(ids), no = new Set();
  for (const L of G) { const V = quedan(P, b, L), n = V.filter((i) => de.has(i)).length; if (n && (L.forma || g.q === 'ocupar' || (2 * n < V.length && !(g.q === 'mover' && P.mudo[ids[0]])))) for (const i of V) no.add(i); } return no.size ? ids.filter((i) => !no.has(i)) : ids;
}

/** Cuántos Testudos: uno cada seis a pie, que son los que tapa, y a lo sumo uno, dos y uno según la etapa. Medido contra la que no los hace, 40 partidas cada uno: con dos también en la Meganación ganaba 45 de 100 (hasta los 20 minutos iba adelante, y después eran la plata de un Tanque que no estaba); así, 50. */
const testudos = (E) => Math.min([0, 1, 2, 1][E.P.eco[E.bando].et - 1], Math.floor(((E.n.fus ?? 0) + (E.n.at ?? 0)) / 6));

export default congela({
  ...SOLAS.NRE, motivos: ['aguilas', 'pocos', 'separados', 'formando', 'llena', 'sinnadie'],
  suyas: { tes: { de: 'fabrica', et: 2 } },
  /** 1 y 5. Los que se están formando, plantados y sin tirar; una legión va al paso del más lento. */
  paso(P, b) {
    for (const L of legiones(P, b)) { const V = quedan(P, b, L); if (L.forma) { for (const i of V) { P.freno[i] *= 0; P.mudo[i] = 1; } continue; } let v = 99; for (const i of V) if (!P.fuera[i]) v = Math.min(v, F.v[P.tipo[i]]); for (const i of V) if (F.v[P.tipo[i]] > v) P.freno[i] *= v / F.v[P.tipo[i]]; }
  },
  segundo(P, b) { for (const L of [...legiones(P, b)]) corre(P, b, L); COMUN.segundo(P, b); },
  /** 3. Lo que rompe uno les cuenta a los demás de su legión, por la mitad; a él, entero, como siempre. Y donde cayó el último queda el águila; lo demás, en el segundo que viene. */
  cayo(P, b, id, por, bd) {
    if (P.bando[id] === b) { const L = deCual(P, id); if (L) { L.x = P.x[id]; L.z = P.z[id]; if (!L.forma && !P.fuera[id] && bd === 1 - b) { const V = quedan(P, b, L).filter((i) => i !== id); if (V.length < HOJA.min && V.every((i) => P.fuera[i])) L.sola = 1; } } } else if (bd === b && por >= 0 && !P.vivo[id] && P.vivo[por] && HOJA.entre) { const L = deCual(P, por); if (L && !L.forma) for (const i of quedan(P, b, L)) if (i !== por) P.merito[i] += F.precio[P.tipo[id]] / HOJA.entre; } return false;
  },
  /** 5. Una orden a uno es para toda su legión. Al que está adentro de algo no se lo saca, y para entrar van los que se manden. */
  contesta(P, b, o) {
    if (!VAN.has(o.q) || !legiones(P, b).length) return ''; const ids = new Set(o.ids); for (const L of legiones(P, b)) if (!L.forma) { const V = quedan(P, b, L); if (V.some((i) => ids.has(i))) for (const i of V) if (!P.fuera[i]) ids.add(i); } return ids.size > o.ids.length ? { ...o, ids: [...ids].sort((i, j) => i - j) } : '';
  },
  /** 1. Si se mueven, no se forma. Plantarse no es moverse. */
  hecho(P, b, o, va) { if (!va?.ids || va.q === 'guardia') return; for (const L of [...legiones(P, b)]) if (L.forma && va.ids.some((i) => P.marca[i] === L.n && L.ids.includes(i))) deja(P, b, L); },
  hace: {
    aguila: { lleva: 'I', haz(P, b, o, deveras) {
      const A = (o.ids ?? NADA).filter((i) => sirve(P, i)); if (!A.length) return 'quienes'; const de = new Map(); for (const i of A) { const L = deCual(P, i); if (L) de.set(L, (de.get(L) ?? 0) + 1); }
      if (!de.size) return forma(P, b, A, deveras); const [L] = [...de].sort((p, q) => q[1] - p[1] || p[0].n - q[0].n)[0]; return repone(P, b, L, A, deveras);
    } },
  },
  /** El Testudo: de frente, la bala, el cohete y el perforante que iban a uno de a pie que tiene atrás se los come él. Si hay dos, el que esté más cerca. */
  tapa(P, b, g) {
    const e = g.e; if (!F.inf[P.tipo[e]] || !ATAJA.has(g.arma) || (g.de >= 0 && F.clase[P.tipo[g.de]] === 2)) return e; const x = P.x[e], z = P.z[e];
    const t = cercano(P, b, T.tes, x, z, HOJA.cubre, (i) => { if (P.flota[i]) return false; const a = g.x0 - P.x[i], c = g.z0 - P.z[i]; return (x - P.x[i]) * P.sen[i] + (z - P.z[i]) * P.cos[i] < 0 && a * P.sen[i] + c * P.cos[i] >= HOJA.frente * Math.sqrt(a * a + c * c); }); return t >= 0 ? t : e;
  },
  ia: { ...SOLAS.NRE.ia, gesto, ordena, manera, unica: { k: 'tes', cuantas: testudos, desde: 0, parte: 0.2 } },
  /** Contra ella: al que se está formando le entran los que estén a mano, y a la legión que está por caer se la termina antes que a otra cosa: dejar dos vivos le guarda el grado. */
  trato(P, b) {
    const primero = [], manda = []; for (const L of legiones(P, b)) { const V = quedan(P, b, L); if (L.forma) { primero.push(...V); if (V.length && P.armado(1 - b, L.x, L.z, AJENA)) manda.push({ id: V[0], n: 4 }); } else if (L.nivel && V.length <= HOJA.poca + 1) primero.push(...V); } return primero.length ? { primero, manda } : {};
  },
});
