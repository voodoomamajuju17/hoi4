/**
 * El Shogunato: la base entera, sus vehículos (la ventaja, en ventajas.js) y las tres Casas, que son un extra: prestan gente que llega ya y se cobra después. Sakaguchi, obreros, y se le paga con lo juntado; Akabane, soldados, y con un pueblo; Kanemura, máquinas, y rompiendo.
 * Las reglas numeradas son las de plan/facciones/hojas/ZJP.md, y sus números están en `HOJA`. El que nunca pide juega, paso por paso, la partida de su ventaja sola: el cuaderno está vacío hasta el primer préstamo.
 *
 * `P.propio[b][k]`, lo de cada Casa a la que alguna vez se le pidió (se lee con `libro`): `pide`, lo que se debe · `van`, lo que va · `vence`, a qué hora; 0, no se debe nada · `para`, hasta qué hora está cobrando; 0, no cobra · `cierra`, desde qué hora vuelve a prestar
 * `veces`, cuántas prestó · `cumplio` y `fallo`, cómo terminaron · `modo`, con qué se le paga a Akabane · `dicho`, cuántos avisos de esa deuda ya se dieron.
 * De cada unidad: `marca`, la Casa que la dio, de 1 a 3 · `vence`, la hora en que vence lo que se debe por ella; 0, está pagada o es suya de siempre.
 */
import { F, T, EMBISTE } from '../datos.js';
import { COMUN, congela, primeroArt } from './comun.js';
import { enCirculo } from './reglas.js';
import { ATACAR } from '../marcha.js';
import { SOLAS } from './ventajas.js';
import * as Cuentas from '../cuentas.js';

const de = (...L) => Object.freeze(L), SOLA = SOLAS.ZJP;
export const HOJA = Object.freeze({
  cobro: 25, cierra: 300, falla: 600, avisa: de(30, 10), chatarra: 1 / 4,                // segundos que tardan en irse · los que cierra una Casa a la que se le pagó · y los que cierra si se tuvo que llevar lo suyo: con 5:00 iguales, pedir siempre y no pagar nunca ganaba 22 de 24 (EQUILIBRIO.md, pasada 13) · cuándo avisa que vence · lo que se lleva el que rompe algo que se debe
  sak: Object.freeze({ desde: 0, seg: 120, gente: de('obr', 'obr', 'obr', 'obr'), pide: 400, sube: 40, tope: 640 }),
  aka: Object.freeze({ desde: 150, seg: de(90, 180), gente: de(de('fus'), de('fus', 'fus')) }),                                                    // mientras queden pueblos vacíos, y después
  kan: Object.freeze({ desde: 240, seg: 90, cuanto: 1.3, floja: 0.5, gente: de(null, de('exp'), de('exp'), de('exp', 'exp'), de('tan')) }),      // `cuanto`: cuántas veces su valor hay que romper, a la decena · `floja`: lo que cuentan obreros y cargueros · `gente`, por etapa
});
export const CASAS = de('sak', 'kan', 'aka');
const VACIO = 0, AJENO = 1, CORRE = de('c', 'h', 'c', 'h'), NUEVO = Object.freeze({ pide: 0, van: 0, vence: 0, para: 0, cierra: 0, veces: 0, cumplio: 0, fallo: 0, modo: 0, dicho: 0 });

/* ---------------------------------------------------------------- preguntas, para la ley y para la pantalla */
export const libro = (P, b, k) => P.propio[b][k] ?? NUEVO;
/** La puerta de donde salen: su Centro en pie, el más cercano a donde empezó; -1, si no queda ninguno. */
export function puerta(P, b) { const B = P.mapa.bases[b]; let m = -1, md = Infinity; for (const e of P.edis[b]) if (F.casa[P.tipo[e]] && P.obra[e] >= 1) { const d = Cuentas.cuad(P.x[e] - B.x) + Cuentas.cuad(P.z[e] - B.z); if (d < md) { md = d; m = e; } } return m; }
const lugar = (P, e, b) => (e < 0 ? P.mapa.bases[b] : { x: P.x[e], z: P.z[e] }), seToma = (P, p) => !(P.parado[p] & 6);
/** Con qué se le puede pagar ahora a Akabane: con un pueblo vacío, con uno ajeno, o `-1`, con nada. */
export const pueblo = (P, b) => { const hay = (de) => P.pueblos.some((p) => P.bando[p] === de && seToma(P, p)); return hay(2) ? VACIO : hay(1 - b) ? AJENO : -1; };
/** Lo que prestaría hoy esa Casa: `{ gente, pide, seg, modo }`, o `null`. */
export function presta(P, b, k) {
  const { sak, kan, aka } = HOJA; if (k === 'sak') return { gente: sak.gente, pide: Math.min(sak.tope, sak.pide + sak.sube * libro(P, b, k).veces), seg: sak.seg, modo: 0 };
  if (k === 'kan') { const gente = kan.gente[P.eco[b].et], v = gente.reduce((s, u) => s + F.precio[T[u]], 0); return { gente, pide: 10 * Math.round((v * kan.cuanto) / 10), seg: kan.seg, modo: 0 }; }
  const modo = pueblo(P, b); return modo < 0 ? null : { gente: aka.gente[modo], pide: 1, seg: aka.seg[modo], modo };
}
/** Los que se le deben a esa Casa, en orden. */
export function suyos(P, b, k) { const L = [], m = CASAS.indexOf(k) + 1; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.marca[i] === m && P.vence[i] > 0) L.push(i); } return L; }
/** Lo que vale para Kanemura romper eso: lo que cuesta; obreros y cargueros, la mitad; lo que se está levantando, la parte que ya está. */
const cuenta = (P, i) => { const t = P.tipo[i]; return F.precio[t] * (t === T.obr || t === T.car ? HOJA.kan.floja : F.edif[t] ? P.obra[i] : 1); };
/** ¿Se está yendo porque vinieron a cobrar? Lo pagado no se va nunca. */
export const enCobro = (P, b, i) => P.marca[i] > 0 && P.vence[i] > 0 && libro(P, b, CASAS[P.marca[i] - 1]).para > P.t;
export const enCaja = (P, b) => { const r = P.eco[b].r; return Math.floor(r.c + r.h + r.l + 1e-6); };
/** Dónde está esa gente: el que está más cerca del medio de todos. El medio solo, con unos acá y otros allá, es un lugar vacío. */
const medio = (P, b, L) => { if (!L.length) return P.mapa.bases[b]; let x = 0, z = 0; for (const i of L) { x += P.x[i] / L.length; z += P.z[i] / L.length; } const d = (i) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z), m = L.reduce((a, i) => (d(i) < d(a) ? i : a)); return lugar(P, m); };

/* ---------------------------------------------------------------- lo que pasa con una deuda */
/** Salen por la puerta del Centro y van a lo suyo: los obreros, a juntar; los demás, unos pasos adelante, o al punto de reunión del Cuartel. */
function llegan(P, b, k, { gente, pide, seg, modo }, e) {
  const s = P.mapa.bases[b].x < 0 ? 1 : -1, ids = P.creaTodos(b, gente, P.x[e] + s * 12.5, P.z[e], (s * Math.PI) / 2); if (!ids) return false; const X = (P.propio[b][k] ??= { ...NUEVO }), H = P.eco[b].hechas; for (const u of gente) H[u] = (H[u] ?? 0) + 1;
  X.veces++; X.pide = pide; X.vence = Math.floor(P.t) + seg; X.modo = modo; X.van = X.para = X.cierra = X.dicho = 0; for (const i of ids) { P.marca[i] = CASAS.indexOf(k) + 1; P.vence[i] = X.vence; }
  if (k === 'sak') { const j = P.reune[e]?.campo ?? -1; ids.forEach((i, n) => P.aJuntar(i, j >= 0 ? j : P.mejorCampo(b, P.x[i], P.z[i], CORRE[n % 4]))); } else { const c = P.edis[b].find((q) => P.tipo[q] === T.cuartel && P.obra[q] >= 1 && P.reune[q]), r = c === undefined ? { x: P.x[e] + s * 30, z: P.z[e] } : P.reune[c]; P._tropa(b, { q: 'avanzar', ids, x: r.x, z: r.z }, { callada: true }); }
  P.di(2, `presta${k}`, b, P.x[e], P.z[e], { n: ids.length, pide }); return true;
}
/** 4 y 6. Cumplió: lo prestado es suyo y queda entero, y la Casa cierra un rato igual. */
function salda(P, b, k) { const X = P.propio[b][k], { x, z } = lugar(P, puerta(P, b), b); for (const i of suyos(P, b, k)) { P.vence[i] = 0; P.hp[i] = P.hpMax[i]; } X.van = X.pide; X.vence = 0; X.cumplio++; X.cierra = P.t + HOJA.cierra; P.di(2, `salda${k}`, b, x, z); }
/** 5. No cumplió: los que se deben dejan de tirar y se vuelven caminando. Si no queda ninguno no hay a quién ver irse: cierra y listo. */
function cobra(P, b, k) {
  const X = P.propio[b][k], L = suyos(P, b, k), { x, z } = medio(P, b, L), e = puerta(P, b), s = P.mapa.bases[b].x < 0 ? 1 : -1; X.vence = 0; X.fallo++; if (!L.length) { X.cierra = P.t + HOJA.falla; return; }
  X.para = P.t + HOJA.cobro; for (const i of L) P.mudo[i] = 1; if (e >= 0) P._tropa(b, { q: 'mover', ids: L, x: P.x[e] + s * 16, z: P.z[e] }, { callada: true }); P.ponMal(b, `cobra${k}`, X.para, x, z);
}
/** Una vez por segundo, la deuda de esa Casa: cobra, vence, avisa que falta poco, o está paga. */
function corre(P, b, k, X) {
  const L = suyos(P, b, k), { x, z } = medio(P, b, L);
  if (X.para) { if (P.t < X.para && L.length) P.ponMal(b, `cobra${k}`, X.para, x, z); else { const p = lugar(P, puerta(P, b), b); P.quitaMal(b, `cobra${k}`); X.para = 0; X.cierra = P.t + HOJA.falla; for (const i of L) P.saca(i); if (L.length) P.di(2, `lleva${k}`, b, p.x, p.z, { n: L.length }); } return; }   // la franja lleva adonde están ahora
  if (!X.vence) return; if (X.van >= X.pide) return salda(P, b, k); const falta = X.vence - P.t; if (falta <= 1e-6) return cobra(P, b, k);
  const n = HOJA.avisa.filter((s) => falta <= s + 1e-6).length; if (n > X.dicho) { X.dicho = n; P.di(L.length ? 2 : b, `falta${HOJA.avisa[n - 1]}${k}`, b, x, z); }   // al otro, sólo si hay a quién ver irse
}

/* ---------------------------------------------------------------- la computadora */
/** A ojo, salvo `paga`, que se probó. `anda`: hasta qué pueblo vacío manda al de Akabane, en metros desde el Centro · `viaje`: con cuánto de aviso sale el otro a esperar el cobro · `paga`: con cuántos segundos en el reloj le paga a Sakaguchi · `trae`: lo que junta un obrero por segundo, para no apartar lo que todavía va a entrar · `sobra`: cuántas veces la deuda de Kanemura tiene que haber a mano para romper, y `cerca`, a cuántos metros · `floja`: con qué parte de la tropa del otro, contando lo que presta, ya se anima · `encima`: a cuántos metros del que va a chocar, el otro ya le tira todos juntos al Ashigaru */
const IA = Object.freeze({ anda: 270, viaje: 40, paga: 30, trae: 0.4, sobra: 1.3, cerca: 200, floja: 0.8, encima: 32 });
const lejos = (P, i, x, z) => Math.sqrt(Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z));
const vaATomar = (E, i) => { const Y = E.suyo.toma; return !!Y && Y.ids.some((q, n) => q === i && Y.gen[n] === E.P.gen[i]); };
function rompible(P, o, x, z, r) { let v = 0; for (const L of [P.lista[o].subarray(0, P.cuantas[o]), P.edis[o]]) for (const i of L) { const t = P.tipo[i]; if (P.vivo[i] && !F.casa[t] && t !== T.pueblo && lejos(P, i, x, z) < r) v += cuenta(P, i); } return v; }
/** Una vez por segundo: pagar, tener lugar para los que vengan, y pedir lo que se va a poder pagar. */
function gesto(E) {
  const P = E.P, b = E.bando, o = 1 - b, S = P.eco[b], Y = E.suyo, M = E.main, V = (v, k) => P.orden(b, { q: 'propio', v, k }), puede = (k) => P.puede(b, { q: 'propio', v: 'pide', k }) === '', sak = libro(P, b, 'sak'), e = puerta(P, b); if (e < 0) return;
  const otro = (E.E.centro ?? []).length > 1 ? E.m.otro[S.et - 1] : 0, meta = E.m.obr[S.et - 1] + otro, W = E.W.length;
  if (sak.vence && enCaja(P, b) >= sak.pide && sak.vence - P.t < IA.paga && W - HOJA.sak.gente.length < meta) V('paga', 'sak');
  /* lugar: que haya cuando esa Casa abre */
  const viv = E.obras.reduce((s, i) => s + F.cupo[P.tipo[i]], 0), abre = (k) => { const X = libro(P, b, k); return !X.vence && !X.para && Math.max(X.cierra, HOJA[k].desde) < P.t + 25; }; let falta = 0; for (const k of CASAS) if (abre(k)) falta = Math.max(falta, (presta(P, b, k)?.gente ?? []).reduce((s, u) => s + F.pob[T[u]], 0));
  if (falta && S.pob + falta > S.cupo + viv && S.cupo + viv < S.techo && P.t > 10) E.obra('vivienda', 1);
  if (W + HOJA.sak.gente.length <= meta && puede('sak')) V('pide', 'sak');
  if (Y.toma && (P.bando[Y.toma.p] === b || !libro(P, b, 'aka').vence)) Y.toma = null;
  if (Y.toma) { const { p, x, z } = Y.toma, L = Y.toma.ids.filter((i, n) => P.vivo[i] && P.gen[i] === Y.toma.gen[n] && P.ord[i] === 0 && lejos(P, i, P.x[p], P.z[p]) > 18); if (L.length) P.orden(b, { q: 'avanzar', ids: L, x, z }); }
  if (puede('aka')) {
    const vacio = pueblo(P, b) === VACIO; let m = -1, md = IA.anda;
    if (vacio) { for (const p of P.pueblos) if (P.bando[p] === 2 && seToma(P, p) && !E.islas.has(p) && !P.pesa(o, P.x[p], P.z[p], 90)) { const d = lejos(P, e, P.x[p], P.z[p]) + (E.sqs.some((q) => q.T?.pt === p) ? 60 : 0); if (d < md) { md = d; m = p; } } }
    else if (M.st === 'va' && M.T?.pt !== undefined && P.bando[M.T.pt] === o) { V('pide', 'aka'); E.tRef = 0; }
    if (m >= 0 && V('pide', 'aka')) { const ids = suyos(P, b, 'aka'), l = lejos(P, e, P.x[m], P.z[m]) || 1, x = P.x[m] + ((P.x[e] - P.x[m]) / l) * 13, z = P.z[m] + ((P.z[e] - P.z[m]) / l) * 13; Y.toma = { p: m, ids, gen: ids.map((i) => P.gen[i]), x, z }; P.orden(b, { q: 'avanzar', ids, x, z }); }
  }
  if (puede('kan')) {
    const $ = presta(P, b, 'kan').pide, hay = Math.max(M.ids.length ? rompible(P, o, M.cx, M.cz, IA.cerca) : 0, rompible(P, o, P.x[e], P.z[e], IA.cerca));
    if (hay > IA.sobra * $ && P.pesa(b) + $ > IA.floja * P.pesa(o)) { V('pide', 'kan'); E.tRef = 0; }
  }
}

/* ---------------------------------------------------------------- el Ashigaru en la computadora */
/** A ojo; lo de elegir uno cada uno y no soltarlo se probó mirando cargas. `busca`: a cuántos metros miran por alguien a quien chocar · `llega`: en cuántos segundos tienen que alcanzarlo · `freno`: a cuántos metros del blanco pesa un Antitanque, y `lejos`, si van sin el grueso · `malo`: cuántas veces lo que valen ellos puede haber ahí en Antitanques, Tanques y defensas · `tropa`: y además, qué parte de lo que vale el grueso propio que está ahí cerca, que es el que se lleva los tiros · `solo`: con cuánto menos de eso van sin el grueso al lado · `firme`: desde cuántos metros ya no se frena por nada · `toma`: con cuántos segundos para el golpe que viene arranca de nuevo · `pelea`: qué parte del grueso tiene que haber tirado en los últimos `hace` segundos para entrar con él · `herido`: con qué parte de la vida se vuelven */
const TORO = Object.freeze({ busca: 100, llega: 13, freno: 34, lejos: 60, malo: 1.5, tropa: 1, solo: 0.6, cerca: 75, firme: 45, toma: 2.5, hace: 3, pelea: 0.15, herido: 0.25 });
/** Lo que conviene chocar: cuánto vale cada golpe. La Artillería, que de cerca no tira, y el Explorador, que no lo para; las defensas y el que levanta un campo; al Tanque, si anda solo. A la gente no: es un cuarto. */
const CHOCA = Object.freeze({ art: 3, exp: 2.4, kib: 2, tan: 1, bes: 0.7, vig: 1.4, canon: 1.7, nido: 1.5, deposito: 1.1, huerta: 1.1, astillero: 0.6, arsenal: 0.7, fabrica: 0.7, cuartel: 0.6, pista: 0.6, vivienda: 0.5, centro: 0.4 }), POR_T = new Map(Object.entries(CHOCA).filter(([k]) => T[k] !== undefined).map(([k, v]) => [T[k], v]));
/** Lo que los para: los Antitanques y los Tanques enteros, y las defensas a medias. Los Fusileros casi nada. */
const frena = (E, x, z, menos, r) => { const P = E.P, o = 1 - E.bando; let v = 0.5 * E.muro(o, x, z, TORO.freno); for (const j of P.cerca(x, z, r, o)) { const t = P.tipo[j]; if (j === menos || F.edif[t] || !(P.visto[j] > 0)) continue; v += E.vale(j) * (t === T.at || t === T.aer ? 1.5 : t === T.tan || t === T.bes || t === T.jia ? 1 : F.inf[t] ? 0.2 : t === T.art ? 0 : 0.4); } return v; };
const llegando = (P, i) => P.ord[i] === ATACAR && !(P.cd[i] > 0) && P.v[i] > 2 * EMBISTE.desde && P.blanco[i] >= 0 && P.vivo[P.blanco[i]] === 1 && lejos(P, i, P.x[P.blanco[i]], P.z[P.blanco[i]]) < 25;   // a tres segundos del golpe no se vuelve, ni golpeado
/** Cada uno al suyo, y nunca más de los que hacen falta para romperlo: con el grueso cerca, por el costado a la Artillería, los Exploradores y las defensas; sin él, a los campos y a lo que ande suelto. Al que se va tan rápido como ellos no lo corren, y cerca del blanco ya no se vuelven. El que acaba de chocar o está muy golpeado se aparta; sin nadie, al costado y atrás del grueso, con lugar para tomar carrera. */
function maneja(E, ids) {
  const P = E.P, b = E.bando, o = 1 - b, M = E.main, van = [], libres = [], ya = new Map(); let mio = 0;
  for (const i of ids) { if (P.fuera[i]) continue; if (P.hp[i] < TORO.herido * P.hpMax[i] && lejos(P, i, E.B.x, E.B.z) > 60 && !llegando(P, i)) E.mandale([i], { q: 'mover', x: E.B.x + E.ax * 26, z: E.B.z + E.az * 26 }); else { van.push(i); mio += E.vale(i); } }
  let tiran = 0; for (const i of M.ids) if (P.t - P.tiroT[i] < TORO.hace) tiran++; const pelea = tiran > 1 && tiran > TORO.pelea * M.ids.length;   // entran cuando el grueso ya está tirando: si van primeros, se llevan todos los tiros
  const gente = M.ids.length ? P.pesa(b, M.cx, M.cz, 60) : 0, aguanta = TORO.malo * mio + (M.st === 'huye' ? 0 : TORO.tropa * gente);
  for (const i of van) {
    if (P.cd[i] > TORO.toma) { libres.push(i); continue; } const x = P.x[i], z = P.z[i], antes = P.ord[i] === ATACAR ? P.blanco[i] : -1; let m = -1, w = 0;
    for (const j of P.cerca(x, z, TORO.busca, o)) {
      const q = POR_T.get(P.tipo[j]); if (!q || !(P.visto[j] > 0) || (ya.get(j) ?? 0) >= P.hp[j]) continue; const a = P.x[j], c = P.z[j], d = lejos(P, j, x, z), va = P.v[j] > 0.5 ? (P.v[j] * (P.sen[j] * (a - x) + P.cos[j] * (c - z))) / (d || 1) : 0, tarda = d / Math.max(0.1, P.vel[i] - va); if (tarda > TORO.llega) continue;
      if (j !== antes || d > TORO.firme) { const ayuda = pelea && Cuentas.cuad(M.cx - a) + Cuentas.cuad(M.cz - c) < TORO.cerca * TORO.cerca; if ((!ayuda && enCirculo(P, b, a, c, 'monte')) || frena(E, a, c, j, ayuda ? TORO.freno : TORO.lejos) > (ayuda ? aguanta : TORO.solo * mio)) continue; }
      const v = (q * (j === antes ? 2 : 1) * (1.3 - 0.5 * (P.hp[j] / P.hpMax[j]))) / (1 + tarda / 6); if (v > w) { w = v; m = j; }
    }
    if (m < 0) { libres.push(i); continue; } ya.set(m, (ya.get(m) ?? 0) + F.dmg[T.ash]); E.mandale([i], { q: 'atacar', blanco: m, x: P.x[m], z: P.z[m] }, 14);
  }
  if (!libres.length) return; const A = E.alarma; if (A && P.pesa(o, A.x, A.z, 60) < 2 * mio) { const L = libres.filter((i) => !(P.cd[i] > TORO.toma)); if (L.length) E.mandale(L, { q: 'avanzar', x: A.x, z: A.z }, 10); if (L.length === libres.length) return; }
  E.mandale(A ? libres.filter((i) => P.cd[i] > TORO.toma || P.pesa(o, A.x, A.z, 60) >= 2 * mio) : libres, { q: 'mover', ...E.detras(8, EMBISTE.lejos) }, 14);
}

export default congela({
  ...SOLA, motivos: ['debe', 'cobran', 'sobre', 'sinpueblo', 'puerta'],
  /** 5. En el cobro no tiran. */
  paso(P, b) { if (CASAS.some((k) => libro(P, b, k).para)) for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (enCobro(P, b, i)) P.mudo[i] = 1; } },
  segundo(P, b) { COMUN.segundo(P, b); for (const k of CASAS) if (P.propio[b][k]) corre(P, b, k, P.propio[b][k]); },
  /** 2, 3 y 6: qué cuenta para cada Casa, y lo que cobra el que rompe algo que todavía se debe. El pueblo se anota antes de que cambie de dueño: `P.bando` es el de antes. */
  cayo(P, b, id, por, bd) {
    const { kan = NUEVO, aka = NUEVO } = P.propio[b], t = P.tipo[id], o = 1 - b, era = P.bando[id];
    if (t === T.pueblo) { if (bd === b && aka.vence && (aka.modo === VACIO || era === o)) aka.van = 1; } else if (era === o && bd === b && kan.vence) kan.van += cuenta(P, id);
    else if (era === b && bd === o && P.marca[id] && P.vence[id] > 0) P.di(o, 'rompio', b, P.x[id], P.z[id], { n: Math.round(P.entra(o, 'h', F.precio[t] * HOJA.chatarra)) }); return false;
  },
  /** A los que se están yendo no los para nadie; los demás de esa orden, sí van. */
  contesta(P, b, o) { const van = o.ids?.filter((i) => !enCobro(P, b, i)); if (!van || van.length === o.ids.length) return ''; if (van.length) return { ...o, ids: van }; P.noEn = Math.max(...o.ids.map((i) => libro(P, b, CASAS[P.marca[i] - 1]).para)) - P.t; return 'manda'; },

  hace: {
    /** 1, 2 y 3: pedirle a una Casa. Vienen todos o ninguno. */
    pide: { lleva: 'k', haz(P, b, { k }, deveras) {
      const e = puerta(P, b), en = (s, no) => { P.noEn = s; return no; }; if (!CASAS.includes(k) || e < 0) return 'nada'; const X = libro(P, b, k), abre = Math.max(HOJA[k].desde, X.cierra);
      if (X.para) return en(X.para - P.t, 'cobran'); if (X.vence) return en(X.vence - P.t, 'debe'); if (P.t < abre) return en(abre - P.t, 'espera');
      const da = presta(P, b, k); if (!da) return 'sinpueblo'; const c = P.ley[b].cupo(P, b), n = da.gente.reduce((s, u) => s + F.pob[T[u]], 0); if (c.usa + n > Math.min(c.max, c.hay)) return 'cupo'; return !deveras || llegan(P, b, k, da, e) ? '' : 'puerta';
    } },
    /** 1. El sobre de Sakaguchi: entero y de una vez, de lo que más haya. A las otras dos Casas no se les paga con plata. */
    paga: { lleva: 'k', haz(P, b, { k }, deveras) {
      const X = libro(P, b, 'sak'), hay = enCaja(P, b); if (k !== 'sak' || !X.vence) return 'nada'; if (hay < X.pide) { P.noDatos = { faltan: X.pide - hay }; return 'sobre'; } if (!deveras) return '';
      let n = X.pide; for (let q = 0; q < 3 && n > 0; q++) n -= P.cobra(b, -1, n); salda(P, b, 'sak'); return '';
    } },
  },

  /* ---------------------------------------------------------------- para la computadora */
  suyas: { ash: { de: 'fabrica', et: 2 } },
  ia: {
    ...SOLA.ia, gesto, maneja, unica: { k: 'ash', cuantas: (E) => primeroArt(E, [0, 1, 2, 3], 1), desde: 0, parte: 0.2 },
    /** Los que mandó a tomar el pueblo que se le debe a Akabane, y los que se están yendo, no son del general. */
    aparte(E, i) { return enCobro(E.P, E.bando, i) || vaATomar(E, i); },
    ordena(E, ids) { return ids.filter((i) => !enCobro(E.P, E.bando, i)); },
    /** Lo de Sakaguchi: se aparta sólo lo que no va a llegar a entrar en lo que queda. */
    guarda(E) { const X = libro(E.P, E.bando, 'sak'), falta = X.vence - E.P.t; return X.vence && E.m.obr[E.P.eco[E.bando].et - 1] > E.W.length - HOJA.sak.gente.length ? Math.max(0, X.pide - Math.max(0, falta - 15) * E.W.length * IA.trae) : 0; },
  },
  /** El que se está yendo no pesa: ni para el general propio, que recula, ni para el otro, que entra. */
  pesa(P, b, i) { return i >= 0 && enCobro(P, b, i) ? 0 : COMUN.pesa(P, b, i); },
  /** Contra él: si lo de una Casa que está por vencer vale más que todo lo demás que tiene, se espera a que le cobren; si no, a romperle lo prestado, que es el `flanco`. Y al Ashigaru que viene lanzado y ya está encima de alguno se le tira antes que a nadie: que no llegue. Antes no: con todos tirándole desde lejos, de 106 cargas miradas 19 terminaron en golpe. */
  trato(P, b) {
    let todo = 0, m = 0, hasta = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (F.arma[P.tipo[i]]) todo += F.precio[P.tipo[i]]; }
    for (const k of ['kan', 'aka']) { const v = suyos(P, b, k).reduce((s, i) => s + F.precio[P.tipo[i]], 0); if (libro(P, b, k).vence && v > m) { m = v; hasta = P.propio[b][k].vence; } } const toros = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] !== T.ash || P.fuera[i] || P.v[i] < 2 * EMBISTE.desde) continue; const e = P.blanco[i]; if (e >= 0 && P.vivo[e] && lejos(P, i, P.x[e], P.z[e]) < IA.encima) toros.push(i); } return { ...(m > todo - m && { esperaHasta: hasta - IA.viaje }), ...(toros.length && { primero: toros }) };
  },
  /** Lo prestado y sin pagar, que además paga. */
  flanco(P, b) { return ['kan', 'aka', 'sak'].flatMap((k) => suyos(P, b, k)).filter((i) => !P.fuera[i]).slice(0, 8).map((i) => ({ x: P.x[i], z: P.z[i], id: i, vale: 1.3 })); },
});
