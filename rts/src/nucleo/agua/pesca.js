/**
 * La pesca (plan/AGUA.md, parte 4). El Pesquero va y viene solo, como un obrero: del campo de mar al Astillero o al faro propio que le quede más cerca.
 * Carga MAR.carga, a MAR.ritmo por segundo, y entra a la caja de siempre por `P.entra` (comida, chatarra o litio: no hay recurso nuevo). Lo de tierra no sube al barco: ni herramientas ni etapa.
 *
 * - Los campos de mar son `P.mares` (los de `mapa.agua.campos`, en el mismo orden) y no están en `P.campos`: ningún obrero, ninguna ley y ninguna cuenta de las de tierra los ve.
 * - Del Pesquero: `P.oficio` PESCA (6) o GUARDADO (7, adentro de un Astillero, con `fuera` en 1); `P.marDe[i]`, en qué campo; `P.fase` (0 va, 1 pesca, 2 lleva); `P.carga` y `P.cargaDe`, como el obrero.
 * - Se guarda solo en el Astillero propio más cercano si le pegan o si tiene enfrente tropa que valga REFUGIO.grupo, y sale cuando pasa. Un campo a tiro de un edificio enemigo no lo trabaja.
 * - El camino lo pide en la red de los barcos (`P.mar`), así que nunca pisa tierra; `marcha.js` lo lleva igual que a un obrero en su faena.
 * `El Carguero usa lo mismo`, dice el plan: lo que cambie será de dónde a dónde.
 */
import { F, T, REC, MAR, REFUGIO } from '../datos.js';
import { QUIETA, FAENA, NADA } from '../marcha.js';
import { alBorde } from '../edificios.js';
import { enTregua } from '../propio/reglas.js';
import * as Cuentas from '../cuentas.js';

const DT = 1 / 20, PUEBLO = T.pueblo, VA = 0, TRABAJA = 1, LLEVA = 2, punto = { x: 0, z: 0 };
export const PESCA = 6, GUARDADO = 7;
const quieto = (P, i) => { P.marcha[i] = QUIETA; P.gv[i] = 0; P.atasco[i] = 0; };

/** Los campos de mar de una partida: `{ x, z, k, q, max, r, clase, sitio: 'mar', lug, g, quien, dicho }`. `g`: cuántos pesqueros lo tienen; `quien`: cuál en cada lugar. */
export const mares = (mapa) => (mapa.agua?.campos ?? []).map((c) => ({ ...c, max: c.q, lug: MAR.lug, g: 0, quien: new Array(MAR.lug).fill(-1), dicho: 0 }));

/* ------------------------------------------------------------ dónde se descarga */
/** La celda de agua navegable más cercana a un edificio: ahí se bota, se descarga y se entra. -1 si le queda a más de MAR.atraca de la pared. Se saca una vez por edificio. */
export function atraque(P, e) {
  const M = (P.atraques ??= new Map()), clave = e * 65536 + P.gen[e]; let k = M.get(clave);
  if (k === undefined) { const N = P.mar; k = N ? N.cercana(0, P.x[e], P.z[e], N.mayor[0]) : -1; if (k >= 0 && alBorde(P, e, N.cx(k), N.cz(k)) > MAR.atraca) k = -1; if (M.size > 400) M.clear(); M.set(clave, k); }
  return k;
}
/** ¿Ese edificio recibe la pesca de `b`? Un Astillero propio terminado, o un pueblo propio con el agua al lado (el faro). */
export const recibe = (P, b, e) => P.vivo[e] === 1 && P.bando[e] === b && P.obra[e] >= 1 && (F.muelle[P.tipo[e]] === 1 || P.tipo[e] === PUEBLO) && atraque(P, e) >= 0;
/** El que recibe más cerca de un punto, o -1. `guarda`: sólo Astilleros, que es donde se entra. */
export function muelle(P, b, x, z, guarda = false) { let m = -1, md = Infinity; for (const e of P.edis[b]) if ((!guarda || F.muelle[P.tipo[e]] === 1) && recibe(P, b, e)) { const d = alBorde(P, e, x, z); if (d < md) { md = d; m = e; } } return m; }
/** ¿Algún edificio del otro, terminado y con arma que le haga algo a un barco, llega a ese punto? */
const aTiro = (P, b, x, z) => P.edis[1 - b].some((e) => { const t = P.tipo[e]; return F.arma[t] && P.obra[e] >= 1 && F.contra[t][T.pesq] > 0 && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < Cuentas.cuad(F.ran[t] + 2); });
/** Lo que vale la tropa enemiga que le puede tirar desde ahí cerca: la que va a flote no tira. */
function amenaza(P, b, x, z, R) { let v = 0; const o = 1 - b, L = P.lista[o]; for (let a = 0; a < P.cuantas[o]; a++) { const i = L[a], t = P.tipo[i]; if (F.arma[t] && !P.fuera[i] && !P.flota[i] && F.contra[t][T.pesq] > 0 && Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z) < R * R) v += (F.precio[t] * P.hp[i]) / P.hpMax[i]; } return v; }

/* ------------------------------------------------------------ campos */
/** El mejor campo de mar para el que está en (x, z): con algo, con lugar, con dónde descargar y sin un cañón enemigo encima. Con `k`, sólo de ese recurso. Índice en `P.mares`, o -1. */
export function eligeMar(P, b, x, z, k = null, salvo = -1) {
  let m = -1, md = Infinity;
  for (let j = 0; j < P.mares.length; j++) {
    const c = P.mares[j]; if (j === salvo || (k && c.k !== k) || c.q <= 0 || c.g >= c.lug || aTiro(P, b, c.x, c.z)) continue; const e = muelle(P, b, c.x, c.z); if (e < 0) continue;
    const d = alBorde(P, e, c.x, c.z) * 2 + Math.sqrt(Cuentas.cuad(c.x - x) + Cuentas.cuad(c.z - z)) * 0.3; if (d < md) { md = d; m = j; }
  }
  return m;
}
/** El campo de mar que hay en ese punto, o -1. */
export function marEn(P, x, z) { for (let j = 0; j < P.mares.length; j++) { const c = P.mares[j]; if (Cuentas.cuad(c.x - x) + Cuentas.cuad(c.z - z) < Cuentas.cuad(c.r + 4)) return j; } return -1; }
export function sueltaMar(P, i) { const j = P.marDe[i]; if (j < 0) return; const c = P.mares[j]; if (c.quien[P.puesto[i]] === i) { c.quien[P.puesto[i]] = -1; c.g--; } P.marDe[i] = -1; }
/** A pescar a ese campo; si no se puede, al mejor de los iguales; si no hay, a cualquiera. `false` si no hay ninguno. */
export function aPescar(P, i, j = -1) {
  const b = P.bando[i]; let c = P.mares[j]; if (P.oficio[i] === GUARDADO) saleBote(P, i);
  if (!c || c.q <= 0 || (P.marDe[i] !== j && c.g >= c.lug) || muelle(P, b, c.x, c.z) < 0) { let o = c ? eligeMar(P, b, P.x[i], P.z[i], c.k, j) : -1; if (o < 0) o = eligeMar(P, b, P.x[i], P.z[i], null); if (o < 0) return false; j = o; c = P.mares[j]; }
  if (P.marDe[i] !== j) { sueltaMar(P, i); let s = 0; while (s < c.lug - 1 && c.quien[s] >= 0) s++; c.quien[s] = i; c.g++; P.marDe[i] = j; P.puesto[i] = s; }
  const k = REC.indexOf(c.k); P.oficio[i] = PESCA; P.tarea[i] = -1; P.espera[i] = 0; P.fase[i] = P.carga[i] > 0.01 && (P.cargaDe[i] !== k || P.carga[i] >= MAR.carga - 0.01) ? LLEVA : VA; quieto(P, i); return true;
}
/** Deja la pesca (menos lo que lleva encima): le mandaron otra cosa, o se fue a pique. */
export function sueltaPesca(P, i) { if (P.oficio[i] === GUARDADO) saleBote(P, i); sueltaMar(P, i); P.oficio[i] = 0; P.fase[i] = VA; P.tarea[i] = -1; P.susto[i] = 0; P.firme[i] = 0; P.fant[i] = 0; P.sueltaFlujo(i); quieto(P, i); }
/** Se quedó sin dónde pescar: parado donde está, y se avisa (`sinpesca`). */
function desocupa(P, i) { sueltaMar(P, i); P.oficio[i] = 0; P.fase[i] = VA; P.tarea[i] = -1; P.sueltaFlujo(i); quieto(P, i); P.ord[i] = NADA; P.hx[i] = P.x[i]; P.hz[i] = P.z[i]; P.alarma(P.bando[i], 'sinpesca', P.x[i], P.z[i], { id: i }); }
/**
 * El lugar de cada uno en el campo: en ronda alrededor del medio. Donde el medio se navega (cardumen, salmuera), a `c.r` (a ojo: más adentro, cuatro barcos de 6,6 m mirando al medio se encimaban por la proa). El pecio y el naufragio no se navegan (son el casco hundido): desde el medio se sale para afuera hasta encontrar agua donde entre el barco.
 * Se saca una vez por campo y queda en `c.px` (x y z de cada lugar).
 */
function sitio(P, c, s, out) {
  if (!c.px) {
    const N = P.mar, va = (x, z) => Math.abs(x) < N.borde && Math.abs(z) < N.borde && N.zona[0][N.celdaDe(x, z)] === N.mayor[0]; c.px = new Float32Array(c.lug * 2); const abierto = va(c.x, c.z);
    for (let q = 0; q < c.lug; q++) {
      const a = ((q + 0.5) * 2 * Math.PI) / c.lug, u = Cuentas.sin(a), w = Cuentas.cos(a); let x = 0, z = 0, d = c.r * (abierto ? 1 : 0.55); for (; d <= c.r + 18; d += 1.5) { x = c.x + u * d; z = c.z + w * d; if (va(x, z) && va(x + u * 2, z + w * 2)) break; }
      if (d > c.r + 18) { const k = N.cercana(0, c.x, c.z, N.mayor[0]); x = N.cx(k); z = N.cz(k); } c.px[2 * q] = x; c.px[2 * q + 1] = z;
    }
  }
  out.x = c.px[2 * s]; out.z = c.px[2 * s + 1];
}

/* ------------------------------------------------------------ un paso */
function navega(P, i, x, z, meta = P.mar.celdaDe(x, z)) {
  const a = x - P.gx[i], b = z - P.gz[i]; if (P.marcha[i] !== FAENA || a * a + b * b > 1) { P.sucio[i] = 1; P.esqgx[i] = 1e9; }
  P.marcha[i] = FAENA; P.gx[i] = x; P.gz[i] = z; P.ga[i] = 0; P.gv[i] = F.v[P.tipo[i]] * P.freno[i]; P.metaF[i] = meta;
}
/** Entra a la caja lo que trae: el mismo evento que el obrero (`descarga`). Lo pescado se lleva aparte por recurso (`eco.pescado`, que nace con la primera descarga: en un mapa seco no existe), para decirlo en el final. */
function deja(P, i, b) { const k = REC[P.cargaDe[i]], n = P.carga[i], m = P.entra(b, k, n); P.carga[i] = 0; (P.eco[b].pescado ??= { c: 0, h: 0, l: 0 })[k] += n; if (n > 0.01) P.avisa({ q: 'descarga', id: i, k: P.ley[b].caja?.[k]?.[0] ?? k, n: m, x: P.x[i], z: P.z[i], bando: b }); }
const lejos2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z);

/** Lo que hace en este paso el Pesquero que tiene oficio, o el que está huyendo. `false`: no tiene nada de esto que hacer (asustado, sin dónde guardarse y sin pesca), y sigue con la orden que tenga. */
export function pesca(P, i) { if (P.susto[i] > P.t && seGuarda(P, i)) return true; if (P.oficio[i] !== PESCA) return false; faena(P, i); return true; }
function faena(P, i) {
  const b = P.bando[i], N = P.mar, j = P.marDe[i], c = j >= 0 ? P.mares[j] : null;
  if (P.fase[i] === LLEVA) {
    let e = P.tarea[i]; if (!(e >= 0 && P.gen[e] === P.genTarea[i] && recibe(P, b, e))) { e = P.tarea[i] = muelle(P, b, P.x[i], P.z[i]); if (e >= 0) P.genTarea[i] = P.gen[e]; }
    if (e < 0) return quieto(P, i);                                           // cayó el Astillero y no hay otro, ni faro: espera con la carga encima
    const k = atraque(P, e), x = N.cx(k), z = N.cz(k); if (lejos2(P, i, x, z) > Cuentas.cuad(MAR.mano)) return navega(P, i, x, z, k);
    deja(P, i, b); P.fase[i] = VA; P.tarea[i] = -1; quieto(P, i);
  }
  if (!c || c.q <= 0 || aTiro(P, b, c.x, c.z)) {                              // se agotó, o le pusieron un cañón encima: lo que lleva, primero; después a otro igual, a cualquiera, o a esperar
    if (P.carga[i] > 0.01 && muelle(P, b, P.x[i], P.z[i]) >= 0) { P.fase[i] = LLEVA; P.tarea[i] = -1; return; }
    let o = eligeMar(P, b, P.x[i], P.z[i], c ? c.k : REC[P.cargaDe[i]], j); if (o < 0) o = eligeMar(P, b, P.x[i], P.z[i], null, j); if (o < 0 || !aPescar(P, i, o)) desocupa(P, i); return;
  }
  sitio(P, c, P.puesto[i], punto); const x = punto.x, z = punto.z, d2 = lejos2(P, i, x, z);
  if (P.fase[i] === VA) { if (d2 > Cuentas.cuad(MAR.mano)) return navega(P, i, x, z); P.fase[i] = TRABAJA; const k = REC.indexOf(c.k); if (P.cargaDe[i] !== k) { P.carga[i] = 0; P.cargaDe[i] = k; } }
  if (d2 > Cuentas.cuad(MAR.mano + 6)) { P.fase[i] = VA; return; }             // lo corrieron de su lugar
  quieto(P, i); P.rumbo[i] = Cuentas.atan2(c.x - P.x[i], c.z - P.z[i]);
  const v = Math.max(0, Math.min(MAR.ritmo * DT, c.q, MAR.carga - P.carga[i])); P.carga[i] += v; c.q -= v; if (c.q < 1e-6) c.q = 0;
  if (P.carga[i] >= MAR.carga - 0.01 || c.q <= 0) { P.fase[i] = LLEVA; P.tarea[i] = -1; if (c.q <= 0 && !(c.dicho & (1 << b))) { c.dicho |= 1 << b; P.avisa({ q: 'aviso', bando: b, clase: 'agotado', k: c.k, mar: j, x: c.x, z: c.z }); } }
}

/* ------------------------------------------------------------ miedo */
/** Va al Astillero propio más cercano y se mete: deja lo que trae, y sale del campo. `false` si no hay ninguno: sigue con lo suyo. */
function seGuarda(P, i) {
  const b = P.bando[i], m = muelle(P, b, P.x[i], P.z[i], true); if (m < 0) return false; const N = P.mar, k = atraque(P, m), x = N.cx(k), z = N.cz(k);
  if (lejos2(P, i, x, z) > Cuentas.cuad(MAR.mano)) { navega(P, i, x, z, k); return true; }
  if (P.carga[i] > 0.01) { deja(P, i, b); if (P.fase[i] === LLEVA) P.fase[i] = VA; }
  P.ofi0[i] = P.oficio[i]; P.oficio[i] = GUARDADO; P.tarea[i] = m; P.genTarea[i] = P.gen[m]; P.fuera[i] = 1; P.gente[m]++; P.blanco[i] = -1; P.v[i] = P.mx[i] = P.mz[i] = P.vel[i] = 0; P.estado[i] = 0; P.sueltaFlujo(i); quieto(P, i); return true;
}
/** Un paso del que está adentro: sale cuando pasó el susto, o si el Astillero ya no está. */
export function guardado(P, i) { const e = P.tarea[i]; if (P.susto[i] > P.t && P.vivo[e] && P.gen[e] === P.genTarea[i]) return; saleBote(P, i); }
export function saleBote(P, i) {
  const e = P.tarea[i]; if (e >= 0 && P.vivo[e] && P.gen[e] === P.genTarea[i] && P.gente[e]) P.gente[e]--; P.fuera[i] = 0; P.oficio[i] = P.ofi0[i] === PESCA ? PESCA : 0; P.tarea[i] = -1;
  P.px[i] = P.qx[i] = P.hx[i] = P.x[i]; P.pz[i] = P.qz[i] = P.hz[i] = P.z[i]; quieto(P, i);
}
/** Se cayó un Astillero: los que tenía adentro quedan en el agua, vivos. */
export function alCaerMuelle(P, e) { const b = P.bando[e]; if (b > 1) return; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === GUARDADO && P.tarea[i] === e) { saleBote(P, i); P.susto[i] = 0; } } }
/** Una vez por segundo, cada Pesquero: si hay que guardarse, y si está avanzando. El que recibió una orden de la persona con el enemigo cerca la cumple (`firme`) hasta que se despeje. */
export function revisaBote(P, i) {
  const b = P.bando[i], dentro = P.oficio[i] === GUARDADO, malo = !enTregua(P) && (P.t - P.golpeT[i] < REFUGIO.pegado || amenaza(P, b, P.x[i], P.z[i], REFUGIO.susto) > REFUGIO.grupo || aTiro(P, b, P.x[i], P.z[i]));
  if (malo && !P.firme[i]) P.susto[i] = Math.max(P.susto[i], P.t + REFUGIO.calma); else if (!malo) P.firme[i] = 0; if (dentro || P.marcha[i] !== FAENA) return;
  const dx = P.x[i] - P.qx[i], dz = P.z[i] - P.qz[i], hizo = Math.sqrt(dx * dx + dz * dz); P.qx[i] = P.x[i]; P.qz[i] = P.z[i]; if (hizo > 0.35 * P.gv[i]) { if (P.atasco[i]) P.atasco[i]--; return; }
  const a = ++P.atasco[i]; P.sucio[i] = 1; P.lado[i] = 0; P.esqgx[i] = 1e9; if (a >= 2) P.fant[i] = 1.6;
}
