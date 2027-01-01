/**
 * La Federación: levanta en tres cuartos del tiempo (`VENTAJA.APF`, ventajas.js), y un poder de dos partes. La Radio: un punto, cada uno sale a su hora, corre sin tirar y llegan juntos; por un rato la casa queda sola y no se puede volver a llamar.
 * Y las Aldeas, desde Villa: un Depósito y una Vivienda en uno, lejos de casa, hasta tres. Su unidad única, el Kiboko, lleva hasta seis a pie y los baja donde sea.
 * Las reglas numeradas son las de plan/facciones/hojas/APF.md, y sus números están en `HOJA`. El que no aprieta la W, no funda ni saca un Kiboko juega, paso por paso, la partida de la ventaja sola (pruebas/propio/APF.mjs).
 * `P.propio[b]` nace vacío y anota recién al llamar o al subir a alguien: { radio, desde qué hora se puede otra vez; 0, ya · n, el número de la última llamada · van, las que están en camino: [{ n, x, z, t, son, llegan, dicho, quedo }] · gente, cuántos llamó en total · subio, a cuántos llevó }.
 * De cada unidad, `marca`: en qué anda (abajo) · `lazo`: el número de su llamada, o el Kiboko al que va · `vence`: hasta qué hora espera. Una orden cualquiera la saca de lo que estaba haciendo.
 */
import { F, T, CELDA } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { deTipo } from './reglas.js';
import { SUBIDO } from '../obreros.js';
import { MOVER, GUARDIA } from '../marcha.js';
import { LEJOS } from '../nav.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  corre: 1.3, llega: 30, espera: 60, vuelve: 60, contestan: Object.freeze([8, 16, 999, 999]), sola: 0.5,   // cuánto más rápido va el que corre · a cuántos metros de su lugar deja de correr · lo más que espera uno para salir · segundos hasta la próxima · cuántos contestan, por etapa · qué parte de la tropa tiene que irse para que su casa quede sola
  aldea: 80, aldeas: 3,                                                      // metros de un Centro propio o de otra aldea · cuántas
  lleva: 6, puerta: 4, abre: 2, ronda: 4.6, vida: 0.5,                       // cuántos entran · a cuántos metros de la chapa se sube · segundos en bajarlos a todos · a cuántos metros quedan parados · con qué parte de la vida que tenían bajan si lo rompen
});
const ESPERA = 1, CORRE = 2, SUBE = 3, LLEVA = 4, ABRE = 5, PACIENCIA = 40, RODEO = 1.1, AVISADA = 1;   // `marca` · segundos que uno persigue a un Kiboko que se va, además de lo que tarda en llegar a donde estaba · cuánto más largo que derecho es el camino, hasta que se sabe · y cuánto se tarda en saberlo, como mucho
const AFORO = F.radio[T.kib] + F.eje[T.kib] + HOJA.puerta, CALLADA = Object.freeze({ callada: true });
/** Los que tienen radio: la tropa que anda por el suelo. Ni las Naves ni los barcos. */
const TROPA = F.arma.map((a, t) => !!a && !F.edif[t] && F.clase[t] < 2 && F.surco[t] < 2);
const gente = (P, b) => Array.from(P.lista[b].subarray(0, P.cuantas[b]));
/** La tropa de a pie y sobre ruedas de ese bando. */
export const tropa = (P, b) => gente(P, b).filter((i) => TROPA[P.tipo[i]]);
const lejos = (x, z, a, b) => Cuentas.hypot(x - a, z - b), suma = (P, b, L) => L.reduce((v, i) => v + P.ley[b].pesa(P, b, i), 0);

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
export const esperando = (P, i) => P.marca[i] === ESPERA, corriendo = (P, i) => P.marca[i] === CORRE, llamado = (P, i) => P.marca[i] === ESPERA || P.marca[i] === CORRE;
export const abriendo = (P, i) => P.marca[i] === ABRE, llevando = (P, i) => P.marca[i] === LLEVA || P.marca[i] === ABRE;
export const esKiboko = (P, i) => P.tipo[i] === T.kib, aPie = (P, i) => F.clase[P.tipo[i]] === 0 && !F.edif[P.tipo[i]];
/** Las llamadas que todavía no llegaron. */
export const llamadas = (P, b) => P.propio[b].van ?? [];
export const aldeas = (P, b) => P.edis[b].filter((e) => P.tipo[e] === T.aldea);
/** Cuántos lugares le quedan a ese Kiboko, contando a los que ya van para allá, menos a `sin`. */
export function libres(P, m, sin = []) { const b = P.bando[m]; let n = HOJA.lleva - P.suben[m]; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.marca[i] === SUBE && P.lazo[i] === m && !sin.includes(i)) n--; } return n; }
/** Lo que pierde el que sale parado hasta agarrar su paso, en segundos: la máquina, además, tiene que girar. Medido. */
const ARRANCA = F.v.map((v, t) => (F.clase[t] === 1 ? 3 + (0.5 * v) / F.acel[t] : 0.5)), AFLOJA = 0.6;   // AFLOJA: hasta cuánto baja el paso el que va adelantado
/** Metros por segundo de uno que corre. */
const paso = (P, i) => F.v[P.tipo[i]] * (P.ley[P.bando[i]].ventaja?.anda[P.tipo[i]] ?? 1) * HOJA.corre;
/**
 * 1, 2 y 4. Quiénes contestarían si se llama a ese punto, y en cuántos segundos están: `{ L: [i], s }`. Los elegidos con arma o, si no hay ninguno, todos los que no estén de guardia ni en otra llamada.
 * Nadie espera más de un minuto: entre los que pueden llegar con menos diferencia que ésa, los que más valgan, y los de más cerca primero. Es lo que se ve antes de llamar; la cuenta fina la lleva cada uno en el camino.
 */
export function contestan(P, b, ids, x, z) {
  const van = (i) => TROPA[P.tipo[i]] && !P.fuera[i] && !P.encima[i] && P.oficio[i] !== SUBIDO, tope = HOJA.contestan[P.eco[b].et - 1]; let D = (ids ?? []).filter(van), hay = D.length > 0;
  if (!hay) for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (van(i) && P.ord[i] !== GUARDIA && !P.marca[i]) D.push(i); }
  hay = D.length > 0; D = D.map((i) => ({ i, s: (lejos(P.x[i], P.z[i], x, z) * RODEO - HOJA.llega) / paso(P, i) })).filter((q) => q.s > 0).sort((p, q) => p.s - q.s || p.i - q.i); let m = [], w = 0;
  for (let k = 0; k < D.length; k++) { let v = 0, n = 0; while (k + n < D.length && n < tope && D[k + n].s - D[k].s <= HOJA.espera) v += F.precio[P.tipo[D[k + n++].i]]; if (v > w) { w = v; m = D.slice(k, k + n); } }
  return { L: m.map((q) => q.i), s: m.length ? m[m.length - 1].s : 0, hay };
}

/* ---------------------------------------------------------------- la radio */
const suelta = (P, i) => { P.marca[i] = 0; P.lazo[i] = -1; P.vence[i] = 0; };
function llama(P, b, L, s, x, z) {
  const X = P.propio[b], casa = P.mapa.bases[b]; X.n = ((X.n ?? 0) % 30000) + 1; X.gente = (X.gente ?? 0) + L.length; X.radio = Math.floor(P.t + 1e-6) + HOJA.vuelve;
  P._tropa(b, { q: 'mover', ids: L, x, z }, CALLADA); for (const i of L) { P.marca[i] = ESPERA; P.lazo[i] = X.n; P.vence[i] = P.t + HOJA.espera; } (X.van ??= []).push({ n: X.n, x, z, t: P.t, son: L.length, llegan: P.t + s, dicho: false, quedo: false });
  if (suma(P, b, L) >= HOJA.sola * suma(P, b, tropa(P, b))) P.ponMal(b, 'sola', X.radio, casa.x, casa.z);   // se fue más de la mitad
}
/** Metros que le faltan para llegar a su lugar, por donde va: los dice su camino apenas está listo. */
function resta(P, i) {
  const d = lejos(P.x[i], P.z[i], P.lx[i], P.lz[i]), f = P.campoDe(i); if (!f?.listo) return d * RODEO; if (d < 1.5 * HOJA.llega) return d; const N = P.red(i), k = N.apoyo(F.cr[P.tipo[i]], P.x[i], P.z[i]), v = k >= 0 ? f.D[k] : LEJOS; if (v === LEJOS) return d * RODEO;
  return d * Math.max(1, Math.min(3, (v * 0.6 + 6) / (lejos(P.x[i], P.z[i], N.cx(f.meta), N.cz(f.meta)) + 6)));   // lo que rodea para ir al medio del grupo, lo rodea también para ir a su lugar
}
/** En cuántos segundos llega, si sale ahora. */
export const faltan = (P, i) => Math.max(0, resta(P, i) - HOJA.llega) / paso(P, i) + (P.marca[i] === ESPERA ? ARRANCA[P.tipo[i]] : 0);
/** Cada quinto de segundo, por cada llamada: al que le toca salir, sale; el que llega, deja de correr y sigue peleando; al que le pegan, se queda ahí. */
function corren(P, b, c, L) {
  const D = [], ya = P.t - c.t > AVISADA; let falta = 0, listo = true;
  for (const i of L) {
    if (P.ord[i] !== MOVER) { suelta(P, i); continue; }
    // 3. al que le pegan se planta y pelea; si ya iba corriendo, después sigue solo, a su paso
    if (P.golpeT[i] > c.t && P.t - P.golpeT[i] < 0.5) { const va = P.marca[i] === CORRE, { [i]: x } = P.lx, { [i]: z } = P.lz; suelta(P, i); P._tropa(b, va ? { q: 'avanzar', ids: [i], x, z } : { q: 'parar', ids: [i] }, CALLADA); if (!c.quedo) { c.quedo = true; P.di(b, 'quedo', b, P.x[i], P.z[i]); } continue; }
    const d = resta(P, i), s = faltan(P, i); if (!(P.campoDe(i)?.listo)) listo = false; if (d <= HOJA.llega && (P.marca[i] === CORRE || ya)) { const x = P.lx[i], z = P.lz[i]; suelta(P, i); if (P.pendientes[i].length) P.termina(i); else P._tropa(b, { q: 'avanzar', ids: [i], x, z }, CALLADA); continue; }
    D.push({ i, s }); falta = Math.max(falta, s);
  }
  if (!D.length) return false; c.llegan = P.t + falta; if (!listo && !ya) { for (const { i } of D) P.freno[i] = 0; return true; }   // en el primer instante, nadie sabe todavía por dónde va
  if (!c.dicho) { c.dicho = true; P.di(2, 'radio', b, c.x, c.z, { n: c.son, s: Math.max(1, Math.round(falta)) }); }
  for (const { i, s } of D) { if (P.marca[i] === ESPERA && (s >= falta - 0.2 || P.t >= P.vence[i])) P.marca[i] = CORRE; if (P.marca[i] === CORRE) { P.freno[i] *= HOJA.corre * Math.max(AFLOJA, Math.min(1, (s + 0.3) / (falta + 0.3))); P.mudo[i] = 1; } else P.freno[i] = 0; } return true;
}

/* ---------------------------------------------------------------- el Kiboko */
/** El que va a subir: si el Kiboko se corrió, lo sigue; si llegó, adentro. */
function trepa(P, b, i) {
  const m = P.lazo[i]; if (!P.vivo[m] || !esKiboko(P, m) || P.bando[m] !== b || P.fuera[m] || P.suben[m] >= HOJA.lleva || P.t >= P.vence[i]) return suelta(P, i); const d = lejos(P.x[i], P.z[i], P.x[m], P.z[m]);
  if (d < AFORO) { suelta(P, i); if (P.sube(i, m)) P.propio[b].subio = (P.propio[b].subio ?? 0) + 1; return; }
  if (P.ord[i] !== MOVER || (Math.floor(P.n / 4) % 5 === i % 5 && lejos(P.lx[i], P.lz[i], P.x[m], P.z[m]) > AFORO + 1)) P._tropa(b, { q: 'mover', ids: [i], x: P.x[m], z: P.z[m] }, CALLADA);
}
/** El que lleva gente a un punto: llega, abre las puertas y los baja en ronda, de a uno, en dos segundos. */
function reparte(P, b, i) {
  if (P.marca[i] === LLEVA) { if (P.ord[i] === MOVER && lejos(P.x[i], P.z[i], P.lx[i], P.lz[i]) > 3) return; P.marca[i] = ABRE; P.vence[i] = P.t + HOJA.abre; }
  P.freno[i] = 0; const L = P.abordo(i); while (L.length && L.length * HOJA.abre > (P.vence[i] - P.t) * HOJA.lleva) { const a = P.giro[i] + Math.PI + (L.length * Math.PI * 2) / HOJA.lleva; P.apea(L.pop(), P.x[i] + Cuentas.sin(a) * HOJA.ronda, P.z[i] + Cuentas.cos(a) * HOJA.ronda); }
  if (!L.length) { suelta(P, i); P._tropa(b, { q: 'parar', ids: [i] }); }
}

/* ---------------------------------------------------------------- la computadora */
const CUESTA = 1.3 * F.precio[T.aldea];
const IA = Object.freeze({ lejos: 75, vale: 450, gana: 1.2, frena: 60, sitia: 105, junto: 60, ronda: 115, nada: 150, cerca: 60, topa: 100, cada: 5, usa: 600, lugar: 6, desde: 170, solos: 160, suben: 4, salen: 3, manda: 0.4, atras: 22, detras: 5, paseo: 110, junta: 75, corre: 1.3, otro: 600 });   // ver `convoca`, `funda` y `lleva`
/** ¿No hay gente de ellos en el camino de un punto al otro? En las puntas no mira. */
function libre({ P, bando }, x, z, a, c) { const n = Math.ceil(lejos(x, z, a, c) / 45); for (let j = 1; j < n; j++) if (P.pesa(1 - bando, x + ((a - x) * j) / n, z + ((c - z) * j) / n, IA.cerca) > IA.topa) return false; return true; }
/**
 * Todos los suyos llegan a la vez a un punto que está antes de lo que quiere el general: a `frena` metros de un pueblo o de lo que hay que socorrer, a `sitia` de una base, que es fuera de tiro de sus cañones. De ahí en más pelea el general, con todos juntos.
 * Llama cuando el grueso sale para algún lado y van lejos, si no deja la casa sola por nada, y si lo que llega junto vale 1,2 veces lo que se va a encontrar: la tropa de ellos que esté por ahí y lo que tira.
 * Con el grueso van también los que en casa esperaban a ser más para salir: a esa pelea llegan todos. Los refuerzos sueltos, si no hay pelea, van caminando: llamarlos dejaba el poder gastado para cuando hacía falta (14 llamadas de una partida, jugadas con la llamada y sin ella).
 */
function convoca(E) {
  const P = E.P, b = E.bando, M = E.main, X = P.propio[b], t = P.t, G = M.T; if (X.radio > t || t < IA.desde || !M.ids.length || M.st !== 'va' || !G || E.punta) return;
  const k = Math.min(1, (G.casa ? IA.sitia : IA.frena) / (lejos(G.x, G.z, M.cx, M.cz) + 1)), x = G.x + (M.cx - G.x) * k, z = G.z + (M.cz - G.z) * k, sirve = (i) => { const u = E.de.get(i); return TROPA[P.tipo[i]] && u && u.cura < 0 && !(u.sale > t) && !P.fuera[i] && !P.flota[i] && !(t - P.golpeT[i] < 4); };
  const lejanos = [], L = M.ids.concat(E.ej.filter((i) => E.de.has(i) && !E.de.get(i).sq)).filter((i) => { if (!sirve(i)) return false; const m = lejos(P.x[i], P.z[i], x, z); if (m > IA.lejos) lejanos.push(i); return m > HOJA.llega; }), v = E.suma(lejanos); if (v < IA.vale || v < 0.5 * E.suma(M.ids)) return;
  const { L: van, s } = contestan(P, b, L, x, z); if (!van.length || E.suma(van) + 0.8 * P.pesa(b, x, z, IA.junto) < IA.gana * E.hayQue(x, z, IA.ronda)) return;
  if (E.suma(van) >= HOJA.sola * suma(P, b, tropa(P, b)) && E.hayQue(G.x, G.z, IA.ronda) < IA.nada) return;   // dejar la casa sola, sólo por una pelea: un pueblo vacío se toma caminando
  if (!libre(E, M.cx, M.cz, x, z)) return;   // corriendo no se tira: por donde hay gente de ellos se va peleando
  if (P.orden(b, { q: 'propio', v: 'radio', ids: van, x, z })) for (const i of van) Object.assign(E.de.get(i), { sq: M, sale: t + s + 1, lleg: true, o: '' });
}
/** Si los que corren se topan con ellos en el camino, se terminó la carrera: vuelven a mandos del general, que pelea con todos juntos y tirando. */
function topan(E) {
  const P = E.P, b = E.bando; for (const c of llamadas(P, b)) { const L = gente(P, b).filter((i) => llamado(P, i) && P.lazo[i] === c.n); if (c.quedo || L.some((i) => corriendo(P, i) && P.pesa(1 - b, P.x[i], P.z[i], IA.cerca) > IA.topa)) for (const i of L) { const u = E.de.get(i); if (u) { u.sale = 0; u.o = ''; } } }
}
/** Un lugar para una aldea: al lado de campos que nadie descarga, en un pueblo propio o donde no hay nadie, y tranquilo. */
function sitio(E) {
  const P = E.P, b = E.bando, o = 1 - b, S = P.eco[b]; let m = null, w = 0;
  for (const s of E.sitios) {
    if (s.casa || s.ajena || (s.pt >= 0 && !E.tomado(s.pt)) || P.pesa(o, s.x, s.z, 100) > 0.8 * P.pesa(b, s.x, s.z, 110)) continue; let v = 0; const C = s.campos.map((j) => P.campos[j]).filter((c) => c.q > IA.usa && E.usa(c.k)); for (const c of C) v += (c.baja[b] < 0 ? 1 : 0.35) * (c.k === 'l' ? 2.5 : c.k === E.falta ? 1.4 : 1); if (!v) continue; v /= 1 + Math.abs(E.adel(s.x, s.z)) / 250; if (v <= w) continue;
    const L = [], c0 = P.ajusta('aldea', s.x, s.z); for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const x = c0.x + i * CELDA, z = c0.z + j * CELDA; if (i * i + j * j > 100 || !E.entra('aldea', x, z, 1) || C.some((c) => lejos(x, z, c.x, c.z) < c.r + 6)) continue; let n = 0; for (const c of C) n += lejos(x, z, c.x, c.z); L.push({ x, z, n }); }
    L.sort((p, q) => p.n - q.n || p.x - q.x || p.z - q.z); const p = L.slice(0, 8).find((q) => !P.cabe(b, 'aldea', q.x, q.z)); if (p) { m = p; w = v; }
  } return m;
}
/** Qué aldea quiere ahora: el lugar, o null. La primera, apenas puede; las otras, cuando hace falta lugar para la gente, en vez de una Vivienda: las tres juntas a los 10:00 eran 270 menos de tropa (16 partidas). Se mira cada `cada` segundos: recorre lugares. */
function quiere(E) { const P = E.P, b = E.bando, X = E.suyo, S = P.eco[b], n = aldeas(P, b).length; if (S.et < 2 || n >= HOJA.aldeas || (n && S.cupo - S.pob > IA.lugar) || E.obras.some((e) => P.tipo[e] === T.aldea)) return null; if (!(X.mira > P.t)) { X.mira = P.t + IA.cada; X.lugar = sitio(E); } return X.lugar; }
function funda(E) { const p = quiere(E); if (p && !E.P.cabe(E.bando, 'aldea', p.x, p.z)) E.obra('aldea', 2, () => p); }
/** El pueblo ajeno que seis a pie se quedan solos: sin tropa cerca, o con menos de la mitad de lo que ellos valen, sin nadie en el camino, y que no sea a donde ya va otro grupo. Los del otro lado del agua cuentan igual, que es a donde nadie más llega con gente a pie. */
function flojo(E, k) {
  const P = E.P, b = E.bando, ya = new Set(E.sqs.map((q) => q.T?.pt)); let m = -1, w = 1e9; for (const p of P.pueblos) { if (P.bando[p] === b || ya.has(p) || (E.allende(p) ? !P.cruza[b] || P.visto[p] === 0 : !E.queda(p)) || E.hayQue(P.x[p], P.z[p], 125) > IA.solos || !libre(E, P.x[k], P.z[k], P.x[p], P.z[p])) continue; const d = lejos(P.x[p], P.z[p], P.x[k], P.z[k]) + 0.7 * Math.max(0, E.adel(P.x[p], P.z[p])); if (d < w) { w = d; m = p; } } return m;
}
/**
 * El Kiboko: en la puerta de la Fábrica espera un rato a los de a pie que van saliendo, y los lleva. Si hay un pueblo flojo los baja ahí, y quedan como partida un minuto y medio; si no, atrás del grueso, que caminando tardan el doble. Si después aparece otro pueblo flojo y el grueso no está peleando, lleva a seis de los suyos. Sin viaje, pelea con el grueso como un Explorador más.
 * Si en el camino le pegan feo, los baja ahí mismo: abajo pelean, y rotos adentro bajan con media vida. Uno desde los 8:00, otro desde los 18:00 y así (`unica.cuantas`): repuesto cada vez que se rompía salían de cinco a diez por partida, en las nueve que se miraron, y con uno cada ocho minutos, 3,6 (40 partidas: 45 % contra la misma sin él).
 */
function lleva(E, K) {
  const P = E.P, b = E.bando, X = E.suyo, M = E.main, t = P.t, cual = (i) => { const u = E.de.get(i); return F.inf[P.tipo[i]] && u && u.cura < 0 && !P.marca[i] && !P.flota[i] && !P.fuera[i] && !(u.sale > t) && !(t - P.golpeT[i] < 6); };
  if (X.van && !X.van.some((i) => P.vivo[i] && P.oficio[i] === SUBIDO)) { const V = X.van.filter((i) => P.vivo[i] && E.de.has(i)), G = X.a; if (V.length && G && t < X.vale && P.bando[G.pt] !== b) E.aparte('partida', V, { ...G, hasta: t + 90 }, E.suma(V)); else for (const i of V) Object.assign(E.de.get(i), { sq: M, lleg: true, o: '' }); X.van = null; }
  for (const k of K) {
    const x = P.x[k], z = P.z[k], cerca = (p, q) => lejos(P.x[p], P.z[p], x, z) - lejos(P.x[q], P.z[q], x, z) || p - q, baja = (d) => P.orden(b, { q: 'propio', v: 'baja', ids: [k], x: d.x, z: d.z }), van = P.abordo(k), falta = lejos(x, z, P.lx[k], P.lz[k]);
    if (P.marca[k]) { if (P.marca[k] === LLEVA && falta > 15) { if (t - P.golpeT[k] < 2 && P.hp[k] < 0.6 * P.hpMax[k]) baja({ x, z }); else if (X.van && !X.a) { const d = E.detras(IA.atras); if (lejos(d.x, d.z, P.lx[k], P.lz[k]) > 40) baja(d); } } continue; }
    const p = flojo(E, k); if (van.length) { if (gente(P, b).some((i) => P.marca[i] === SUBE && P.lazo[i] === k)) continue; if (baja(p < 0 ? E.detras(IA.atras) : { x: P.x[p] + (P.x[p] < E.B.x ? 14 : -14), z: P.z[p] + 4 })) Object.assign(X, { van, a: p < 0 ? null : E.aPueblo(p), vale: t + 120 }); continue; }
    let V = E.alarma || P.flota[k] || (p < 0 && lejos(M.cx, M.cz, x, z) < IA.paseo) ? [] : E.ej.filter((i) => cual(i) && (!E.de.get(i).sq || (E.de.get(i).sq === M && !E.de.get(i).lleg)) && lejos(P.x[i], P.z[i], x, z) < 80).sort(cerca).slice(0, HOJA.lleva);
    if (V.length < IA.suben && p >= 0 && !E.alarma && !P.flota[k] && (M.st === 'aguanta' || (M.st === 'va' && !M.T.casa && E.hayQue(M.cx, M.cz, 110) < IA.topa))) { V = M.ids.filter(cual).sort(cerca).slice(0, HOJA.lleva); if (E.suma(V) >= IA.manda * E.suma(M.ids)) V = []; }
    if (V.length < (p < 0 ? IA.salen : IA.suben)) { const Y = (X.kib ??= {})[k]?.gen === P.gen[k] ? X.kib[k] : (X.kib[k] = { gen: P.gen[k], t }); if (t > Y.t + IA.junta || lejos(x, z, E.B.x, E.B.z) > 90) E.mandale([k], E.detras(IA.detras)); continue; } if (lejos(P.x[V[V.length - 1]], P.z[V[V.length - 1]], x, z) > 40) { E.mandale([k], { q: 'mover', x: P.x[V[0]], z: P.z[V[0]] }); continue; }
    if (P.orden(b, { q: 'propio', v: 'sube', ids: V, blanco: k })) for (const i of V) Object.assign(E.de.get(i), { sale: t + 14, o: '' });
  }
}

export default congela({
  ...SOLAS.APF, motivos: ['nadie', 'yaestan', 'cercaaldea', 'solopie', 'lleno', 'sinnadie', 'aflote'],
  suyas: { kib: { de: 'fabrica', et: 2 }, aldea: { et: 2, tope: HOJA.aldeas } },
  /** 5. La aldea va lejos: a más de 80 m de los Centros propios y de las otras. No le hace falta nada propio al lado. */
  donde(P, b, k, x, z, fino) {
    if (k !== 'aldea' || fino) return COMUN.donde(P, b, k, x, z, fino); const no = COMUN.donde(P, b, k, undefined, undefined, 0); if (no || x === undefined) return no;
    return P.edis[b].some((e) => (F.casa[P.tipo[e]] || P.tipo[e] === T.aldea) && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < HOJA.aldea * HOJA.aldea) ? 'cercaaldea' : '';
  },
  paso(P, b) {
    let L = null; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], m = P.marca[i]; if (!m) continue; if (m <= CORRE) (L ??= []).push(i); else if (m === SUBE) trepa(P, b, i); else reparte(P, b, i); }
    const X = P.propio[b]; if (X.van?.length) X.van = X.van.filter((c) => corren(P, b, c, L?.filter((i) => P.lazo[i] === c.n) ?? []));
  },
  segundo(P, b) { const X = P.propio[b]; if (X.radio && P.t + 1e-6 >= X.radio) { X.radio = 0; const { x, z } = P.mapa.bases[b]; P.di(b, 'lista', b, x, z); } COMUN.segundo(P, b); },
  /** Cualquier otra orden lo saca de la llamada, o de lo que estaba haciendo con el Kiboko; lo que se suma a la cola, no. */
  hecho(P, b, o, va) { if (va?.ids && !o.cola) for (const i of va.ids) if (P.marca[i]) suelta(P, i); },
  /** Si rompen el Kiboko, los de adentro bajan ahí con la mitad de la vida que tenían. */
  cayo(P, b, id) {
    if (P.bando[id] === b && esKiboko(P, id) && P.suben[id]) { const L = P.abordo(id); for (const j of L) P.apea(j, P.x[id], P.z[id], Math.max(1, P.hp[j] * HOJA.vida)); P.di(2, 'rompieron', b, P.x[id], P.z[id], { n: L.length }); } return false;
  },
  /** Por dónde le duele: las Aldeas, de a una, que están lejos y nadie las cuida. */
  flanco(P, b) { return aldeas(P, b).map((e) => ({ x: P.x[e], z: P.z[e], id: e, vale: 1.4 })); },
  /** Cómo jugarle: al Kiboko con gente se le tira primero. Recién llamó y su casa quedó sola: unos pocos entran por sus Obreros. Y si están por caerle encima muchos más de los que hay, el grueso se corre hasta que hayan llegado. */
  trato(P, b) {
    const X = P.propio[b]; if (!X.n && !X.subio) return {}; const o = 1 - b, L = gente(P, b), R = { primero: L.filter((i) => esKiboko(P, i) && P.suben[i]) }, H = P.mapa.bases[o];
    if (P.mal[b].some((m) => m.clave === 'sola')) {   // al Obrero que menos lo cuiden y, entre iguales, al que le quede más cerca
      const tiran = P.edis[b].filter((e) => F.arma[P.tipo[e]] && P.obra[e] >= 1); let m = -1, w = 1e9; for (const i of L) { if (P.oficio[i] === undefined || F.arma[P.tipo[i]] || P.fuera[i] || P.flota[i]) continue; const x = P.x[i], z = P.z[i]; let d = lejos(x, z, H.x, H.z) + 2 * P.pesa(b, x, z, 60); for (const e of tiran) if (lejos(P.x[e], P.z[e], x, z) < 70) d += 2 * F.peso[P.tipo[e]]; if (d < w) { w = d; m = i; } } if (m >= 0) R.manda = [{ id: m, n: 3 }];
    }
    for (const c of llamadas(P, b)) { let v = 0; for (const i of L) if (P.lazo[i] === c.n && llamado(P, i)) v += P.ley[b].pesa(P, b, i); if (v > IA.corre * P.pesa(o, c.x, c.z, 70)) R.recula = { x: c.x, z: c.z, r: 75, hasta: c.llegan + 12 }; } return R;
  },
  hace: {
    /** La W y un punto. */
    radio: { lleva: 'Ip', haz(P, b, o, deveras) {
      const X = P.propio[b]; if (X.radio > P.t + 1e-6) { P.noEn = X.radio - P.t; return 'espera'; } const { L, s, hay } = contestan(P, b, o.ids, o.x, o.z); if (!L.length) return hay ? 'yaestan' : 'nadie'; if (deveras) llama(P, b, L, s, o.x, o.z); return '';
    } },
    /** Gente a pie elegida, y clic derecho en un Kiboko. */
    sube: { lleva: 'ib', haz(P, b, o, deveras) {
      const m = o.blanco; if (P.bando[m] !== b || !esKiboko(P, m)) return 'nada'; const V = o.ids.filter((i) => aPie(P, i) && !P.flota[i] && !P.encima[i]); if (!V.length) return 'solopie'; if (P.flota[m]) return 'aflote'; const n = libres(P, m, V); if (n <= 0) return 'lleno';
      if (deveras) { const L = V.sort((i, j) => lejos(P.x[i], P.z[i], P.x[m], P.z[m]) - lejos(P.x[j], P.z[j], P.x[m], P.z[m]) || i - j).slice(0, n); P._tropa(b, { q: 'mover', ids: L, x: P.x[m], z: P.z[m] }, CALLADA); for (const i of L) { P.marca[i] = SUBE; P.lazo[i] = m; P.vence[i] = P.t + PACIENCIA + lejos(P.x[i], P.z[i], P.x[m], P.z[m]) * RODEO * HOJA.corre / paso(P, i); } } return '';
    } },
    /** El Kiboko elegido, la J y un punto: va, y los baja ahí. */
    baja: { lleva: 'ip', haz(P, b, o, deveras) {
      const K = o.ids.filter((i) => esKiboko(P, i)), L = K.filter((i) => P.suben[i]); if (!K.length) return 'quienes'; if (!L.length) return 'sinnadie'; if (deveras) { P._tropa(b, { q: 'mover', ids: L, x: o.x, z: o.z }, CALLADA); for (const i of L) { P.marca[i] = LLEVA; P.lazo[i] = -1; } } return '';
    } },
  },
  ia: { ...SOLAS.APF.ia, gesto(E) { funda(E); topan(E); convoca(E); }, guarda: (E) => (quiere(E) ? CUESTA : 0), unica: { k: 'kib', cuantas: (E) => ((E.P.eco[E.bando].hechas.kib ?? 0) < E.P.t / IA.otro - 0.8 ? 1 : 0), desde: 0, parte: 0.2 }, maneja: lleva },
});
