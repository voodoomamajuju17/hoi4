/**
 * Edificios: dónde entran, cimientos, obra terminada y derrumbe. Un edificio es una unidad más (mismo `id`, mismos arreglos), quieto y con sus celdas cerradas al paso.
 * `P.ocupa` dice, celda por celda, qué edificio hay encima (-1, ninguno): la Huerta no cierra el paso pero también ocupa.
 */
import { F, T, TIPOS, EDI, LADO, CELDA, DEFENSAS, JUNTA, BARCO } from './datos.js';
import { rehaceCampos, alTerminar, alCaer } from './obreros.js';
import { alQuedarSin, poblacion } from './economia.js';
import { enCirculo } from './propio/reglas.js';
import { esIsla } from './agua/orilla.js';
import { aLaValla, quita, despeja } from './cobijo.js';
import { aprende } from './agua/cruce.js';
import { alCaerMuelle } from './agua/pesca.js';
import { encara } from './ocupa.js';
import { seJuntan, alTerminar as terminaLoSuyo, alCaer as caeLoSuyo } from './propio/unico.js';
import * as Cuentas from './cuentas.js';

const DESNIVEL = 3.6;                        // metros entre la punta más alta y la más baja de lo que ocupa: con más, queda colgado
const PUEBLO = T.pueblo;
/** `P`: en un mapa con agua también los del mar (el Astillero). */
export const seConstruye = (tipo, P) => Object.hasOwn(EDI, tipo) && T[tipo] !== undefined && (EDI[tipo].et < 9 || (EDI[tipo].mar > 0 && !!P?.mapa.agua)) && !F.linea[T[tipo]];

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
  if (F.linea[P.tipo[e]]) return aLaValla(P, e, x, z);
  const h = F.radio[P.tipo[e]], a = Math.abs(x - P.x[e]) - h, b = Math.abs(z - P.z[e]) - h; return a > 0 ? (b > 0 ? Math.sqrt(a * a + b * b) : a) : b > 0 ? b : 0;
}
/** Qué edificio hay en un punto, o -1. */
export const enPunto = (P, x, z) => P.ocupa[P.nav.celdaDe(x, z)];

/** El Centro propio terminado, o el pueblo propio, que deja construir en ese punto: `{ centro, pueblo, otro }`, cada uno con a qué distancia queda (Infinity si no llega). `cual`: qué pueblo · `otro`: los que dejan construir al lado pero no poner defensas (la aldea). */
export function alcance(P, b, x, z) {
  const r = { centro: Infinity, pueblo: Infinity, otro: Infinity, cual: -1 };
  for (const e of P.edis[b]) { const t = P.tipo[e], h = F.alce[t]; if (!h || P.obra[e] < 1) continue; const d = alBorde(P, e, x, z); if (d >= h) continue; if (F.casa[t]) r.centro = Math.min(r.centro, d); else if (t !== PUEBLO) r.otro = Math.min(r.otro, d); else if (d < r.pueblo) { r.pueblo = d; r.cual = e; } }
  return r;
}
/** Cuántas defensas tiene un bando al lado de ese pueblo; con -1, en la base. Las que están en obra cuentan. */
export function guardias(P, b, pueblo = -1) { let n = 0; for (const e of P.edis[b]) if (F.def[P.tipo[e]] && P.tipo[e] !== PUEBLO && P.alLado[e] === pueblo) n++; return n; }
/** Las defensas van sólo cerca de lo propio: ¿ésta queda a mano de un Centro o de un pueblo? */
export const cuidaAlgo = (a) => a.centro < DEFENSAS.lejosCasa || a.pueblo < DEFENSAS.lejosPueblo;
/** A qué cuenta va una defensa puesta ahí: el pueblo, o -1 si es de la base. undefined si las dos están llenas. */
export function cuentaDe(P, b, x, z) {
  const a = alcance(P, b, x, z), base = a.centro < DEFENSAS.lejosCasa && guardias(P, b) < DEFENSAS.casa, pueblo = a.pueblo < DEFENSAS.lejosPueblo && guardias(P, b, a.cual) < DEFENSAS.pueblo;
  return pueblo && (!base || a.pueblo < a.centro) ? a.cual : base ? -1 : undefined;
}

/** Los campos que dejó un edificio llevan su nombre en `sitio`, y lo siguen llevando cuando se cae. */
const deEdificio = (c) => F.campo[T[c.sitio]] === 1;
/** Un Depósito es para descargar: va cerca de un campo (`'sincampo'`) y a cierta distancia de otro propio (`'aparte'`). Si no, como tira y da refugio, serviría de torre barata. Los campos del mapa valen aunque ya no les quede nada: la Huerta pide un Depósito cerca, y en un pueblo gastado no se podía poner ni una cosa ni la otra. La Huerta que se cayó, no. */
export function sirveDeposito(P, b, x, z) {
  const h = (LADO.deposito * CELDA) / 2; if (!P.campos.some((c) => (c.huerta < 0 ? !deEdificio(c) : c.q > 0 && P.bando[c.huerta] === b) && Cuentas.hypot(Math.max(0, Math.abs(c.x - x) - h), Math.max(0, Math.abs(c.z - z) - h)) < JUNTA.baja)) return 'sincampo';
  return P.edis[b].some((e) => P.tipo[e] === T.deposito && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < Cuentas.cuad(JUNTA.aparte)) ? 'aparte' : '';
}
/** ¿Lo que se junte ahí tiene dónde dejarse? Un Centro o un Depósito propio a menos de JUNTA.baja, terminado o en obra: la misma cuenta que saca `rehaceCampos`. */
export const seDescarga = (P, b, x, z) => P.edis[b].some((e) => F.baja[P.tipo[e]] && alBorde(P, e, x, z) < JUNTA.baja);
/** `''` si va, o por qué no. No cambia nada: se puede preguntar en cada cuadro. Acá, la forma y lo que ya hay; a quién le toca y cerca de qué, lo dice la ley. `salvo`: un edificio que se hace de cuenta que no está. */
export function cabe(P, b, tipo, x, z, salvo = -1) {
  if (!Object.hasOwn(EDI, tipo) || !Number.isFinite(x) || !Number.isFinite(z)) return 'nada'; ({ x, z } = ajusta(P, tipo, x, z)); const L = P.ley[b]; if (P.conLey ? !L.cosa(P, b, tipo, { x, z }) : !seConstruye(tipo, P)) return 'nada';
  if (P.conLey && enCirculo(P, b, x, z, tipo)) return 'circulo'; const va = L.donde(P, b, tipo, x, z, 0); if (va) return va;
  const C = celdas(P, tipo, x, z), f = forma(P, b, tipo, x, z, salvo, C); if (f) return f; const no = L.donde(P, b, tipo, x, z, 1); if (no) return no; return !F.pisa[T[tipo]] && P.nav.tapa(C) ? 'tapa' : '';
}
/** Lo de una pieza que viene con otro edificio: que entre, y nada más. */
export const entraAhi = (P, b, tipo, x, z) => { const C = celdas(P, tipo, x, z); return forma(P, b, tipo, x, z, -1, C) || (!F.pisa[T[tipo]] && P.nav.tapa(C) ? 'tapa' : ''); };
/** El terreno y lo que ya hay. `C`: las celdas que ocuparía. */
function forma(P, b, tipo, x, z, salvo, C) {
  const A = C && celdas(P, tipo, x, z, 1), M = P.mapa; if (!A) return 'terreno';
  const h = (LADO[tipo] * CELDA) / 2;                                      // los campos antes que el suelo: los fierros cierran el paso, y al que construía encima le decía que buscara una parte más pareja
  for (const c of P.campos) if (c.q > 0 && c.huerta < 0) { const p = Math.max(0, Math.abs(c.x - x) - h), q = Math.max(0, Math.abs(c.z - z) - h); if (p * p + q * q < c.r * c.r) return 'campo'; }   // la Huerta es un edificio: ésa contesta «ocupado»
  let y0 = Infinity, y1 = -Infinity; for (const k of C) { if (M.paso[k] !== 0) return M.agua?.hondo[k] ? 'agua' : 'terreno'; const y = M.alto(P.nav.cx(k), P.nav.cz(k)); if (y < y0) y0 = y; if (y > y1) y1 = y; } if (y1 - y0 > DESNIVEL) return 'terreno'; if (M.agua && esIsla(P, C, b)) return 'isla';   // del otro lado del agua: ver agua/orilla.js
  for (const k of A) if (P.ocupa[k] >= 0 && P.ocupa[k] !== salvo && !(P.conLey && !C.includes(k) && seJuntan(P, b, tipo, P.ocupa[k]))) return 'ocupado';              // siempre queda una celda libre entre uno y otro
  for (let i = 0, o = 1 - b; i < P.cuantas[o]; i++) { const e = P.lista[o][i], r = F.radio[P.tipo[e]]; if (!P.fuera[e] && F.clase[P.tipo[e]] !== 2 && Math.abs(P.x[e] - x) < h + r && Math.abs(P.z[e] - z) < h + r) return 'ocupado'; }   // a la tropa propia se le pide que se corra; a la enemiga, no
  if (P.suelo) for (const k of C) if (P.suelo[k] & 1) return 'ocupado'; return '';
}

/** Pone un edificio, terminado o en cimientos. Devuelve el id, o -1 si no hay más lugar en los arreglos. Las reglas las mira `cabe`; acá no. */
export function funda(P, b, tipo, x, z, listo = true) {
  const t = T[tipo]; ({ x, z } = ajusta(P, tipo, x, z)); const C = celdas(P, tipo, x, z); if (!C) return -1; const i = P._nueva(b, t, x, z, 0); if (i < 0) return -1;
  P.fuera[i] = 1; P.celdas[i] = C; P.cola[i] = []; P.obra[i] = listo ? 1 : 0; P.hp[i] = P.hpMax[i] * (listo ? 1 : 0.1); P.alLado[i] = -1; P.toma[i] = 0; P.tomaDe[i] = 2; P.gente[i] = 0; P.golpeT[i] = -99; P.reune[i] = null; P.edis[b].push(i); P.torre[i] = P.ptorre[i] = P.x[i] < 0 ? Math.PI / 2 : -Math.PI / 2;
  if (F.arco[t] && b < 2) encara(P, i); if (F.zanja[t]) P.fosos.push(i); if (F.entran[t]) P.huecos.push(i);
  if (EDI[tipo].def && t !== PUEBLO && b < 2) P.alLado[i] = cuentaDe(P, b, x, z) ?? -1;
  if (P.vallas[0].length || P.vallas[1].length) despeja(P, x, z, F.radio[t]); for (const k of C) P.ocupa[k] = i; if (!F.pisa[t]) { P.cierra(C, true, F.porton[t] ? b : -1); corre(P, i); } rehaceCampos(P);
  if (!listo) P.avisa({ q: 'cimientos', id: i, tipo, bando: b, x, z }); else termina(P, i, true); return i;
}
/** La gente propia que quedó adentro de los cimientos sale caminando, y a la que iba para ahí se le corre el lugar. */
function corre(P, e) {
  const h = F.radio[P.tipo[e]], X = P.x[e], Z = P.z[e], adentro = (x, z, m) => Math.abs(x - X) < h + m && Math.abs(z - Z) < h + m;
  for (let i = 0; i < P.tope; i++) {
    if (!P.vivo[i] || P.fuera[i]) continue; const c = F.clase[P.tipo[i]], r = c ? 2.2 : 0.8; if (c === 2 || F.red[P.tipo[i]] === BARCO) continue;   // lo que vuela y los barcos no están nunca donde va un edificio
    if (adentro(P.x[i], P.z[i], c ? 0.6 : 0.2)) { P.zafa[i] = e + 1; P.zafaT[i] = 6; }
    if (adentro(P.hx[i], P.hz[i], r)) { const p = afuera(P, e, P.hx[i], P.hz[i], c, r); P.hx[i] = p.x; P.hz[i] = p.z; }
    if (P.manda[i] && adentro(P.lx[i], P.lz[i], r)) { const p = afuera(P, e, P.lx[i], P.lz[i], c, r); P.lx[i] = p.x; P.lz[i] = p.z; P.sucio[i] = 1; }
    for (const p of P.pendientes[i]) if (p.o && adentro(p.x, p.z, r)) Object.assign(p, afuera(P, e, p.x, p.z, c, r));
  }
}
/** El lugar libre más cercano a un punto, afuera de un edificio y a `r` metros de su pared. */
export function afuera(P, e, x, z, c, r) {
  const N = P.nav, R = F.radio[P.tipo[e]] + r, X = P.x[e], Z = P.z[e], cx = Math.max(X - R, Math.min(X + R, x)), cz = Math.max(Z - R, Math.min(Z + R, z)); let m = null, md = Infinity;
  for (const [a, b] of [[X - R, cz], [X + R, cz], [cx, Z - R], [cx, Z + R], [X - R, Z - R], [X + R, Z - R], [X - R, Z + R], [X + R, Z + R]]) { const k = N.celdaDe(a, b), d = Cuentas.cuad(a - x) + Cuentas.cuad(b - z); if (d < md && P.pisa(c, k)) { md = d; m = { x: a, z: b }; } }
  if (m) return m; const k = N.cercana(c, x, z, N.mayor[c]); return k < 0 ? { x, z } : { x: N.cx(k), z: N.cz(k) };
}
/** Sin gente terminada no hay edificio: acá empieza a servir. */
export function termina(P, e, callado = false) {
  const t = P.tipo[e], b = P.bando[e], tipo = TIPOS[t]; P.obra[e] = 1; if (t === PUEBLO) return; if (F.linea[t]) { P.avisa({ q: 'levantado', id: e, tipo, bando: b, x: P.x[e], z: P.z[e] }); alTerminar(P, e); return; } if (!callado) { P.hechasEdi(b, tipo); P.avisa({ q: 'levantado', id: e, tipo, bando: b, x: P.x[e], z: P.z[e] }); }
  const D = F.campo[t] ? P.ley[b].campo[tipo] : null; if (D) ponCampo(P, { x: P.x[e], z: P.z[e], k: D.k, q: D.siembra, max: D.siembra, seca: 0, gasta: [1, 1], lug: D.lug, r: F.radio[t], clase: D.clase ?? 'trigal', sitio: tipo, rinde: D.rinde, g: 0, de: b, baja: [-1, -1], huerta: e, mal: [0, 0], quien: [], lugar: [null, null], dicho: 0 });
  if (F.campo[t] || F.baja[t]) rehaceCampos(P); if (F.casa[t] && !P.reune[e]) P.reune[e] = trigalDe(P, e); if (F.muelle[t]) aprende(P, b); alTerminar(P, e); if (P.conLey && b < 2) terminaLoSuyo(P, e); poblacion(P);   // el primer Astillero enseña a cruzar
}
/** El campo que deja un edificio. Con leyes se vuelve a usar el lugar de uno que ya se fue: con el monte la lista crecería sin parar. Nadie puede quedar apuntando a ese número. */
function ponCampo(P, c) {
  const j = P.conLey ? P.campos.findIndex((v) => v.q <= 0 && v.huerta < 0 && v.g <= 0 && deEdificio(v)) : -1; if (j < 0) { P.campos.push(c); return; } P.campos[j] = c;
  for (let i = 0; i < P.tope; i++) { if (P.campoDe_[i] === j) P.campoDe_[i] = -1; if (P.reune[i]?.campo === j) P.reune[i].campo = -1; if (P.pendientes[i].length) P.pendientes[i] = P.pendientes[i].filter((p) => p.campo !== j); }
}
/** El punto de reunión con el que nace un Centro: el trigal más cercano de los que descargan en él. */
function trigalDe(P, e) {
  let m = -1, md = Infinity; for (let j = 0; j < P.campos.length; j++) { const c = P.campos[j]; if (c.k !== 'c' || c.q <= 0 || c.huerta >= 0 || c.baja[P.bando[e]] !== e) continue; const d = Cuentas.cuad(c.x - P.x[e]) + Cuentas.cuad(c.z - P.z[e]); if (d < md) { md = d; m = j; } }
  return m < 0 ? null : { x: P.campos[m].x, z: P.campos[m].z, campo: m };
}
/** Se vino abajo (o lo desarmaron). Devuelve las celdas, larga a la gente y se lleva lo que tenía en la cola. */
export function cae(P, e) {
  if (F.linea[P.tipo[e]]) { quita(P, e); alCaer(P, e); return; }
  const t = P.tipo[e], b = P.bando[e], L = P.edis[b]; L.splice(L.indexOf(e), 1); for (const k of P.celdas[e]) if (P.ocupa[k] === e) P.ocupa[k] = -1; if (!F.pisa[t]) P.cierra(P.celdas[e], false); P.celdas[e] = null; if (F.entran[t]) P.huecos.splice(P.huecos.indexOf(e), 1); if (F.zanja[t]) { P.fosos.splice(P.fosos.indexOf(e), 1); for (let i = 0; i < P.tope; i++) if (P.zanja[i] === e) P.zanja[i] = -1; }
  alQuedarSin(P, e); for (const c of P.campos) if (c.huerta === e) { c.q = 0; c.huerta = -1; } if (F.muelle[t]) alCaerMuelle(P, e); alCaer(P, e); if (P.conLey && b < 2) caeLoSuyo(P, e); rehaceCampos(P); poblacion(P);
}
