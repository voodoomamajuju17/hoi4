/**
 * Cruzar el agua (plan/AGUA.md, parte 5). Sólo con `mapa.agua`: en un mapa seco `P.anf` es null y nada de esto corre.
 *
 * - `anfibia(mapa)`: la red del bando que ya sabe cruzar. Es la de tierra (nav.js) con el agua abierta: `moja` dice dónde se va a flote, ese paso cuesta `agua.cruce` veces el de tierra
 *   (4 en El Estrecho: si se llega caminando, van caminando), y `ve` no corta camino por la orilla. El que todavía no sabe sigue con `P.nav`, donde el agua está cerrada: se arrima y espera (agua/orilla.js).
 * - El permiso (`P.cruza[b]`) lo da el primer Astillero que termina un bando (`aprende`), y no se pierde aunque caiga.
 * - `flotan(P)`, una vez por paso: quién está a flote (`P.flota[i]`), el rato quieto al subir y al bajar (`P.bote[i]`, en pasos) y lo que eso le hace: va a MAR.lento y no tira.
 *   Con leyes va después de `rehace`, que cada cuatro pasos devuelve `freno` y `mudo` a su neutro: por eso se escribe en todos los pasos. A los barcos, con leyes, les deja `freno` y `mudo` en su neutro.
 *   Que reciba la mitad está en combate.js (`aguante`); que no se plante ni persiga, en marcha.js; que no cuente para tomar un pueblo, en economia.js (`fuerza`).
 */
import { F, MAR, BARCO } from '../datos.js';
import { Nav } from '../nav.js';
import * as Cuentas from '../cuentas.js';

const NADAN = .8;                            // el que cruza solo, sin gomón ni Astillero (`F.anfibio`): a qué parte de su paso va por el agua, sin el rato quieto de la orilla (a ojo)
const LEJOS = 24, PASOS = Math.round(MAR.sube * 20);

export function anfibia(mapa) {
  const a = mapa.agua; if (!a) return null; const n = mapa.n, N = n * n, moja = a.flota, paso = new Uint8Array(N), ribera = new Uint8Array(N).fill(LEJOS), S = [1, n + 1, n, n - 1, -1, -n - 1, -n, -n + 1];
  for (let k = 0; k < N; k++) paso[k] = moja[k] ? 0 : mapa.paso[k];
  // a cuántas celdas está lo otro (el agua para el que va en seco, la tierra para el que flota): 1, pegada. Dos barridos, como la holgura de nav.js
  for (let j = 1; j < n - 1; j++) for (let k = j * n + 1, f = j * n + n - 2; k <= f; k++) { let v = LEJOS; for (let q = 0; q < 8; q++) if (moja[k + S[q]] !== moja[k]) v = 1; ribera[k] = Math.min(v, 1 + Math.min(ribera[k - 1], ribera[k - n], ribera[k - n - 1], ribera[k - n + 1])); }
  for (let j = n - 2; j > 0; j--) for (let k = j * n + n - 2, f = j * n + 1; k >= f; k--) ribera[k] = Math.min(ribera[k], 1 + ribera[k + 1], 1 + ribera[k + n], 1 + ribera[k + n + 1], 1 + ribera[k + n - 1]);
  // ningún paso puede costar 64 o más (los casilleros de nav.js): con la diagonal a 1,4, el agua no pasa de 44
  return new Nav({ n, celda: mapa.celda, medio: mapa.medio, paso, bases: mapa.bases, pueblos: mapa.pueblos, campos: mapa.campos, moja, ribera, flote: Math.max(5, Math.min(44, Math.round(5 * (a.cruce ?? MAR.cruce)))) });
}

/** ¿Está en el agua? El que va a flote, y cualquier barco. */
export const enAgua = (P, e) => P.flota[e] === 1 || F.red[P.tipo[e]] === BARCO;
/** ¿Le puede dar el que tira sólo por el agua (`F.alMar`: el Submarino, el Astillero)? A lo que está en el agua, y al Astillero, que tiene un costado en ella. */
export const alAlcance = (P, e) => enAgua(P, e) || F.muelle[P.tipo[e]] === 1;

/** El bando aprende a cruzar: de acá en más su gente y sus vehículos piden camino en la red que cruza. Avisa una vez (`{ q: 'cruza', bando }`). */
export function aprende(P, b) {
  if (!P.anf || b > 1 || P.cruza[b]) return false; P.cruza[b] = 1; P.orillas?.clear(); if (P.can[b]) { const v = P.can[b].barata; P.can[b] = null; P.can[b] = P._copiaRed(b, v); }   // la de sus canales se rehace desde la que cruza
 
  for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; P.sueltaFlujo(i); P.sucio[i] = 1; }   // el camino que tenía pedido era de la otra red
  P.avisa({ q: 'cruza', bando: b }); return true;
}

export function flotan(P) {
  const N = P.anf, W = N.moja, FL = P.flota, B = P.bote, n = P.tope, ley = P.conLey === 1;
  for (let i = 0; i < n; i++) {
    if (!P.vivo[i]) continue; const t = P.tipo[i]; if (F.red[t] === BARCO) { if (ley) { P.freno[i] = 1; P.mudo[i] = 0; } continue; }   // lo de tierra no sube al barco: la ley no lo frena ni lo calla (plan/AGUA.md, parte 9)
    if (F.red[t] > BARCO || F.edif[t]) continue;                              // ni lo que vuela, ni edificios
    const w = P.fuera[i] || P.encima[i] ? 0 : W[N.celdaDe(P.x[i], P.z[i])]; if (w !== FL[i]) { FL[i] = w; if (!P.fuera[i]) { B[i] = F.anfibio[t] ? 0 : PASOS; P.avisa({ q: 'flota', id: i, si: w === 1 }); } }
    if (B[i]) { B[i]--; P.freno[i] = 0; P.mudo[i] = 1; }                      // infla el gomón, o lo deja en la playa
    else if (w) { P.freno[i] = ley && P.freno[i] <= 0 ? 0 : F.anfibio[t] ? NADAN : MAR.lento / F.v[t]; P.mudo[i] = 1; }   // todos al mismo paso, tengan la ley que tengan; al que su ley frenó del todo, no lo suelta
    else if (!ley) { P.freno[i] = 1; P.mudo[i] = 0; }                         // sin leyes nadie más toca esto: vuelve a su neutro
  }
}

/** La tierra firme más cercana para el que quedó a flote sin nada que hacer: una celda, o -1. */
export function orillaDe(P, i) {
  const N = P.anf, W = N.moja, c = F.cr[P.tipo[i]], L = N.libre[c], n = N.n, x = P.x[i], z = P.z[i], k0 = N.celdaDe(x, z), i0 = k0 % n, j0 = (k0 / n) | 0; let m = -1, md = Infinity;
  for (let r = 1; r < n && (m < 0 || (r - 1) * N.celda <= Math.sqrt(md)); r++) for (let j = Math.max(1, j0 - r); j <= Math.min(n - 2, j0 + r); j++) {
    const lleno = j === j0 - r || j === j0 + r; for (let q = i0 - r; q <= i0 + r; q += lleno ? 1 : 2 * r) { if (q < 1 || q > n - 2) continue; const k = j * n + q; if (W[k] || !L[k] || !P.pisa(c, k)) continue; const d = Cuentas.cuad(N.cx(k) - x) + Cuentas.cuad(N.cz(k) - z); if (d < md) { md = d; m = k; } }
  }
  return m;
}

/** ¿Tiene el agua navegable al lado? Un costado a MAR.orilla celdas o menos, con MAR.frente celdas de esa agua por lo menos. `C`: las celdas del edificio, de lado `l`. */
export function enLaOrilla(P, C, l) {
  const H = P.mapa.agua?.hondo; if (!H) return false; const n = P.mapa.n, k0 = C[0], g = MAR.orilla + 1; let toca = 0;
  for (let q = 0; q < l; q++) for (let e = 1; e <= g; e++) for (const k of [k0 + q - e * n, k0 + q + (l - 1 + e) * n, k0 + q * n - e, k0 + q * n + l - 1 + e]) if (k >= 0 && k < H.length && H[k] >= 2) toca++;
  return toca >= MAR.frente;
}
