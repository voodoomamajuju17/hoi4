/**
 * Edificios: dónde entran, cimientos, obra terminada y derrumbe. Un edificio es una unidad más (mismo `id`, mismos arreglos), quieto y con sus celdas cerradas al paso.
 * `P.ocupa` dice, celda por celda, qué edificio hay encima (-1, ninguno): la Huerta no cierra el paso pero también ocupa.
 */
import { F, T, TIPOS, EDI, LADO, CELDA, ALCE, DEFENSAS, JUNTA, CENTROS } from './datos.js';
import { rehaceCampos, alTerminar, alCaer } from './obreros.js';
import { alQuedarSin, poblacion, cuantosCentros } from './economia.js';
import * as Cuentas from './cuentas.js';

const DESNIVEL = 3.6;                        // metros entre la punta más alta y la más baja de lo que ocupa: con más, queda colgado
const HUERTA = T.huerta, CENTRO = T.centro, PUEBLO = T.pueblo;
export const seConstruye = (tipo) => EDI[tipo] !== undefined && T[tipo] !== undefined && EDI[tipo].et < 9;

/** El punto acomodado a la grilla: los de lado par caen en un cruce de líneas; los de lado impar, en el medio de una celda. */
export function ajusta(P, tipo, x, z) {
  const m = P.mapa.medio, f = LADO[tipo] & 1 ? (v) => (Math.floor((v + m) / CELDA) + 0.5) * CELDA - m : (v) => Math.round((v + m) / CELDA) * CELDA - m;
  return { x: f(x), z: f(z) };
}
/** Las celdas que ocupa, con `borde` celdas más por lado. null si se sale del campo. */
export function celdas(P, tipo, x, z, borde = 0) {
  const n = P.mapa.n, m = P.mapa.medio, l = LADO[tipo], i0 = Math.round((x + m) / CELDA - l / 2) - borde, j0 = Math.round((z + m) / CELDA - l / 2) - borde, w = l + 2 * borde, L = [];
  if (i0 < 1 || j0 < 1 || i0 + w > n - 1 || j0 + w > n - 1) return null; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) L.push((j0 + j) * n + i0 + i); return L;
}
/** Metros desde un punto hasta el borde de un edificio; 0 adentro. */
export function alBorde(P, e, x, z) {
  const h = F.radio[P.tipo[e]], a = Math.abs(x - P.x[e]) - h, b = Math.abs(z - P.z[e]) - h; return a > 0 ? (b > 0 ? Math.sqrt(a * a + b * b) : a) : b > 0 ? b : 0;
}
/** Qué edificio hay en un punto, o -1. */
export const enPunto = (P, x, z) => P.ocupa[P.nav.celdaDe(x, z)];

/** El Centro propio terminado, o el pueblo propio, que deja construir en ese punto: `{ centro, pueblo }`, cada uno con a qué distancia queda (Infinity si no llega). `cual`: qué pueblo. */
function alcance(P, b, x, z) {
  const r = { centro: Infinity, pueblo: Infinity, cual: -1 };
  for (const e of P.edis[b]) { const t = P.tipo[e]; if ((t !== CENTRO && t !== PUEBLO) || P.obra[e] < 1) continue; const d = alBorde(P, e, x, z); if (t === CENTRO) { if (d < ALCE.centro) r.centro = Math.min(r.centro, d); } else if (d < ALCE.pueblo && d < r.pueblo) { r.pueblo = d; r.cual = e; } }
  return r;
}
/** Cuántas defensas tiene un bando al lado de ese pueblo; con -1, en la base. Las que están en obra cuentan. */
export function guardias(P, b, pueblo = -1) { let n = 0; for (const e of P.edis[b]) if (F.def[P.tipo[e]] && P.tipo[e] !== PUEBLO && P.alLado[e] === pueblo) n++; return n; }
/** Las defensas van sólo cerca de lo propio: ¿ésta queda a mano de un Centro o de un pueblo? */
const cuidaAlgo = (a) => a.centro < DEFENSAS.lejosCasa || a.pueblo < DEFENSAS.lejosPueblo;
/** A qué cuenta va una defensa puesta ahí: el pueblo, o -1 si es de la base. undefined si las dos están llenas. */
function cuentaDe(P, b, x, z) {
  const a = alcance(P, b, x, z), base = a.centro < DEFENSAS.lejosCasa && guardias(P, b) < DEFENSAS.casa, pueblo = a.pueblo < DEFENSAS.lejosPueblo && guardias(P, b, a.cual) < DEFENSAS.pueblo;
  return pueblo && (!base || a.pueblo < a.centro) ? a.cual : base ? -1 : undefined;
}

/** Un Depósito es para descargar: va cerca de un campo que tenga algo (`'sincampo'`) y a cierta distancia de otro propio (`'aparte'`). Si no, como tira y da refugio, serviría de torre barata. */
function sirveDeposito(P, b, x, z) {
  const h = (LADO.deposito * CELDA) / 2; if (!P.campos.some((c) => c.q > 0 && (c.huerta < 0 || P.bando[c.huerta] === b) && Cuentas.hypot(Math.max(0, Math.abs(c.x - x) - h), Math.max(0, Math.abs(c.z - z) - h)) < JUNTA.baja)) return 'sincampo';
  return P.edis[b].some((e) => P.tipo[e] === T.deposito && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < Cuentas.cuad(JUNTA.aparte)) ? 'aparte' : '';
}
/** ¿Lo que se junte ahí tiene dónde dejarse? Un Centro o un Depósito propio a menos de JUNTA.baja, terminado o en obra: la misma cuenta que saca `rehaceCampos`. */
export const seDescarga = (P, b, x, z) => P.edis[b].some((e) => (P.tipo[e] === CENTRO || P.tipo[e] === T.deposito) && alBorde(P, e, x, z) < JUNTA.baja);
/** `''` si va, o por qué no. No cambia nada: se puede preguntar en cada cuadro. */
export function cabe(P, b, tipo, x, z) {
  if (!seConstruye(tipo) || !Number.isFinite(x) || !Number.isFinite(z)) return 'nada'; ({ x, z } = ajusta(P, tipo, x, z));
  const a = alcance(P, b, x, z); if ((a.centro === Infinity && a.pueblo === Infinity) || (EDI[tipo].def && !cuidaAlgo(a))) return 'lejos'; if (tipo === 'centro' && cuantosCentros(P, b) >= CENTROS.tope) return 'maximo';
  const C = celdas(P, tipo, x, z), A = C && celdas(P, tipo, x, z, 1), M = P.mapa; if (!A) return 'terreno';
  const h = (LADO[tipo] * CELDA) / 2;                                      // los campos antes que el suelo: los fierros cierran el paso, y al que construía encima le decía que buscara una parte más pareja
  for (const c of P.campos) if (c.q > 0 && c.huerta < 0) { const p = Math.max(0, Math.abs(c.x - x) - h), q = Math.max(0, Math.abs(c.z - z) - h); if (p * p + q * q < c.r * c.r) return 'campo'; }   // la Huerta es un edificio: ésa contesta «ocupado»
  let y0 = Infinity, y1 = -Infinity; for (const k of C) { if (M.paso[k] !== 0) return 'terreno'; const y = M.alto(P.nav.cx(k), P.nav.cz(k)); if (y < y0) y0 = y; if (y > y1) y1 = y; } if (y1 - y0 > DESNIVEL) return 'terreno';
  for (const k of A) if (P.ocupa[k] >= 0) return 'ocupado';              // siempre queda una celda libre entre uno y otro
  for (let i = 0, o = 1 - b; i < P.cuantas[o]; i++) { const e = P.lista[o][i], r = F.radio[P.tipo[e]]; if (!P.fuera[e] && F.clase[P.tipo[e]] !== 2 && Math.abs(P.x[e] - x) < h + r && Math.abs(P.z[e] - z) < h + r) return 'ocupado'; }   // a la tropa propia se le pide que se corra; a la enemiga, no
  if (EDI[tipo].def && cuentaDe(P, b, x, z) === undefined) return 'tope'; if (tipo === 'deposito') { const no = sirveDeposito(P, b, x, z); if (no) return no; }
  if (tipo === 'huerta') return seDescarga(P, b, x, z) ? '' : 'sindescarga'; return P.nav.tapa(C) ? 'tapa' : '';
}

/** Pone un edificio, terminado o en cimientos. Devuelve el id, o -1 si no hay más lugar en los arreglos. Las reglas las mira `cabe`; acá no. */
export function funda(P, b, tipo, x, z, listo = true) {
  const t = T[tipo]; ({ x, z } = ajusta(P, tipo, x, z)); const C = celdas(P, tipo, x, z); if (!C) return -1; const i = P._nueva(b, t, x, z, 0); if (i < 0) return -1;
  P.fuera[i] = 1; P.celdas[i] = C; P.cola[i] = []; P.obra[i] = listo ? 1 : 0; P.hp[i] = P.hpMax[i] * (listo ? 1 : 0.1); P.alLado[i] = -1; P.toma[i] = 0; P.tomaDe[i] = 2; P.gente[i] = 0; P.golpeT[i] = -99; P.reune[i] = null; P.edis[b].push(i); P.torre[i] = P.ptorre[i] = P.x[i] < 0 ? Math.PI / 2 : -Math.PI / 2;
  if (EDI[tipo].def && t !== PUEBLO && b < 2) P.alLado[i] = cuentaDe(P, b, x, z) ?? -1;
  for (const k of C) P.ocupa[k] = i; if (t !== HUERTA) { P.nav.cambia(C, true); corre(P, i); } rehaceCampos(P);
  if (!listo) P.avisa({ q: 'cimientos', id: i, tipo, bando: b, x, z }); else termina(P, i, true); return i;
}
/** La gente propia que quedó adentro de los cimientos sale caminando, y a la que iba para ahí se le corre el lugar. */
function corre(P, e) {
  const h = F.radio[P.tipo[e]], X = P.x[e], Z = P.z[e], adentro = (x, z, m) => Math.abs(x - X) < h + m && Math.abs(z - Z) < h + m;
  for (let i = 0; i < P.tope; i++) {
    if (!P.vivo[i] || P.fuera[i]) continue; const c = F.clase[P.tipo[i]], r = c ? 2.2 : 0.8; if (c === 2) continue;
    if (adentro(P.x[i], P.z[i], c ? 0.6 : 0.2)) { P.zafa[i] = e + 1; P.zafaT[i] = 6; }
    if (adentro(P.hx[i], P.hz[i], r)) { const p = afuera(P, e, P.hx[i], P.hz[i], c, r); P.hx[i] = p.x; P.hz[i] = p.z; }
    if (P.manda[i] && adentro(P.lx[i], P.lz[i], r)) { const p = afuera(P, e, P.lx[i], P.lz[i], c, r); P.lx[i] = p.x; P.lz[i] = p.z; P.sucio[i] = 1; }
    for (const p of P.pendientes[i]) if (p.o && adentro(p.x, p.z, r)) Object.assign(p, afuera(P, e, p.x, p.z, c, r));
  }
}
/** El lugar libre más cercano a un punto, afuera de un edificio y a `r` metros de su pared. */
export function afuera(P, e, x, z, c, r) {
  const N = P.nav, R = F.radio[P.tipo[e]] + r, X = P.x[e], Z = P.z[e], cx = Math.max(X - R, Math.min(X + R, x)), cz = Math.max(Z - R, Math.min(Z + R, z)); let m = null, md = Infinity;
  for (const [a, b] of [[X - R, cz], [X + R, cz], [cx, Z - R], [cx, Z + R], [X - R, Z - R], [X + R, Z - R], [X - R, Z + R], [X + R, Z + R]]) { const k = N.celdaDe(a, b), d = Cuentas.cuad(a - x) + Cuentas.cuad(b - z); if (d < md && N.zona[c][k] === N.mayor[c]) { md = d; m = { x: a, z: b }; } }
  if (m) return m; const k = N.cercana(c, x, z, N.mayor[c]); return k < 0 ? { x, z } : { x: N.cx(k), z: N.cz(k) };
}
/** Sin gente terminada no hay edificio: acá empieza a servir. */
export function termina(P, e, callado = false) {
  const t = P.tipo[e], b = P.bando[e], tipo = TIPOS[t]; P.obra[e] = 1; if (t === PUEBLO) return; if (!callado) { P.hechasEdi(b, tipo); P.avisa({ q: 'levantado', id: e, tipo, bando: b, x: P.x[e], z: P.z[e] }); }
  if (t === HUERTA) { P.campos.push({ x: P.x[e], z: P.z[e], k: 'c', q: JUNTA.siembra, max: JUNTA.siembra, seca: 0, lug: JUNTA.huerta, r: F.radio[t], clase: 'trigal', sitio: 'huerta', rinde: JUNTA.rindeHuerta, g: 0, de: b, baja: [-1, -1], huerta: e, mal: [0, 0], quien: [], lugar: [null, null], dicho: 0 }); }
  if (t === HUERTA || t === CENTRO || t === T.deposito) rehaceCampos(P); if (t === CENTRO && !P.reune[e]) P.reune[e] = trigalDe(P, e); alTerminar(P, e); poblacion(P);
}
/** El punto de reunión con el que nace un Centro: el trigal más cercano de los que descargan en él. */
function trigalDe(P, e) {
  let m = -1, md = Infinity; for (let j = 0; j < P.campos.length; j++) { const c = P.campos[j]; if (c.k !== 'c' || c.q <= 0 || c.huerta >= 0 || c.baja[P.bando[e]] !== e) continue; const d = Cuentas.cuad(c.x - P.x[e]) + Cuentas.cuad(c.z - P.z[e]); if (d < md) { md = d; m = j; } }
  return m < 0 ? null : { x: P.campos[m].x, z: P.campos[m].z, campo: m };
}
/** Se vino abajo (o lo desarmaron). Devuelve las celdas, larga a la gente y se lleva lo que tenía en la cola. */
export function cae(P, e) {
  const t = P.tipo[e], b = P.bando[e], L = P.edis[b]; L.splice(L.indexOf(e), 1); for (const k of P.celdas[e]) if (P.ocupa[k] === e) P.ocupa[k] = -1; if (t !== HUERTA) P.nav.cambia(P.celdas[e], false); P.celdas[e] = null;
  alQuedarSin(P, e); for (const c of P.campos) if (c.huerta === e) { c.q = 0; c.huerta = -1; } alCaer(P, e); rehaceCampos(P); poblacion(P);
}
