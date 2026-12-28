/**
 * La cuenta de cada bando: caja, gente y cupo, etapas, mejoras, lo que hace cada edificio y lo que se mide para mostrarlo.
 * Una vez por segundo pasan los pueblos, las curas, los campos en peligro y cómo se termina la batalla.
 */
import { F, T, REC, UNI, EDI, ETAPAS, MEJORAS, SUBE, POB, CURA, DOMINIO, RINDE, COLA } from './datos.js';
import { miraCampos, asigna, elige } from './obreros.js';
import { pasaPueblos, cuantosPueblos } from './pueblos.js';

const DT = 1 / 20, CENTRO = T.centro, PUEBLO = T.pueblo, OBR = T.obr;
const VENTANA = 30;                          // segundos sobre los que se mide lo que entra
const AVISA_DOMINIO = [0, 300, 480, 540];    // a cuántos segundos de tener los cinco pueblos se avisa

export const cuentaNueva = () => ({ r: { c: 0, h: 0, l: 0 }, et: 1, mej: { herr: 0, armas: 0, serie: 0 }, pob: 0, cupo: 0, juntado: { c: 0, h: 0, l: 0 }, entra: { c: 0, h: 0, l: 0 }, dom: 0, hechas: {}, perdidas: {}, roto: 0, historia: [], campana: false, flojo: 0, anillo: new Float64Array(3 * VENTANA) });

/* ------------------------------------------------------------ miradas */
/** Lo que vale la tropa de un bando a menos de R metros de un lugar (entera, su precio; golpeada, la parte de vida que le queda). */
export function fuerza(P, b, x, z, R = 1e9) {
  let v = 0; const L = P.lista[b], R2 = R * R; for (let a = 0, n = P.cuantas[b]; a < n; a++) { const i = L[a], t = P.tipo[i], dx = P.x[i] - x; if (!F.arma[t] || dx > R || dx < -R) continue; const dz = P.z[i] - z; if (dx * dx + dz * dz < R2) v += (F.precio[t] * P.hp[i]) / P.hpMax[i]; } return v;
}
export const valor = (P, b) => fuerza(P, b, 0, 0);
const cuantosSon = (P, b, t) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === t) n++; return n; };
/** ¿Alguien del bando lo está haciendo o lo tiene en la cola? */
const enCola = (P, b, k) => { for (const e of P.edis[b]) for (const c of P.cola[e]) if (c.k === k) return true; return false; };
/** Gente y cupo, de nuevo. La que se está haciendo ya ocupa su lugar. */
export function poblacion(P) {
  for (let b = 0; b < 2; b++) { let p = 0, c = 0; for (let a = 0; a < P.cuantas[b]; a++) p += F.pob[P.tipo[P.lista[b][a]]]; for (const e of P.edis[b]) { if (P.obra[e] >= 1) c += F.cupo[P.tipo[e]]; const q = P.cola[e][0]; if (q?.va && UNI[q.k]) p += UNI[q.k].pob; } P.eco[b].pob = p; P.eco[b].cupo = Math.min(POB, c); }
}

/* ------------------------------------------------------------ precios */
const NADA$ = { c: 0, h: 0, l: 0 };
export function cuesta(P, b, k) {
  const S = P.eco[b]; if (k === 'etapa') return { ...(ETAPAS[S.et + 1]?.$ ?? NADA$) }; if (MEJORAS[k]) return { ...(MEJORAS[k].$[S.mej[k]] ?? NADA$) }; const d = (UNI[k] ?? EDI[k])?.$; if (!d) return { ...NADA$ };
  if (k !== 'tan' || !S.mej.serie) return { ...d }; const p = SUBE.serie.precio; return { c: Math.round(d.c * p), h: Math.round(d.h * p), l: Math.round(d.l * p) };
}
export function tarda(P, b, k) { const S = P.eco[b]; if (k === 'etapa') return ETAPAS[S.et + 1]?.t ?? 0; if (MEJORAS[k]) return MEJORAS[k].t[S.mej[k]] ?? 0; const d = UNI[k] ?? EDI[k]; return d ? d.t * (k === 'tan' && S.mej.serie ? SUBE.serie.t : 1) : 0; }
/** `''` si alcanza; si no, la letra de lo primero que falta. */
export function falta(P, b, $) { for (const k of REC) if (P.eco[b].r[k] < $[k]) return k; return ''; }
export function paga(P, b, $, signo = 1) { for (const k of REC) P.eco[b].r[k] -= signo * $[k]; }

/* ------------------------------------------------------------ lo que hacen los edificios */
/** ¿Se puede encargar `k` en ese edificio? Sin `edif`, en alguno. */
export function puedeProducir(P, b, k, edif) {
  const U = UNI[k], M = MEJORAS[k], de = U ? U.de : M ? M.de : k === 'etapa' ? 'centro' : null, S = P.eco[b]; if (!de) return 'nada';
  const sirve = (e) => P.vivo[e] === 1 && P.bando[e] === b && P.tipo[e] === T[de] && P.obra[e] >= 1;
  if (edif !== undefined ? !sirve(edif) : !P.edis[b].some(sirve)) return 'nada';
  if (U) { if (S.et < U.et) return 'etapa'; if (U.unico && (enCola(P, b, k) || cuantosSon(P, b, T[k]))) return 'unico'; }
  else if (M) { const n = S.mej[k]; if (n >= M.$.length) return 'maximo'; if (S.et < M.et[n]) return 'etapa'; if (enCola(P, b, k)) return 'ya'; }
  else { if (S.et >= ETAPAS.length - 1) return 'maximo'; if (enCola(P, b, k)) return 'ya'; }
  if (edif !== undefined ? P.cola[edif].length >= COLA : P.edis[b].every((e) => !sirve(e) || P.cola[e].length >= COLA)) return 'cola';
  return falta(P, b, cuesta(P, b, k)) || (U && S.pob + U.pob > S.cupo ? 'cupo' : '');
}
/** Se paga al encargar. `$` es lo que costó, para devolver justo eso; `va`, si ya empezó (y ya ocupa su lugar). */
export function encarga(P, b, e, k) { const $ = cuesta(P, b, k); paga(P, b, $); P.cola[e].push({ k, t: 0, T: tarda(P, b, k), $, va: false }); arranca(P, e); return ''; }
export function cancela(P, b, e, n) { const [q] = P.cola[e].splice(n, 1); if (!q) return 'nada'; paga(P, b, q.$, -1); arranca(P, e); poblacion(P); return ''; }
/** Lo primero de la cola empieza si tiene lugar; si no, espera. */
function arranca(P, e) { const q = P.cola[e][0], b = P.bando[e]; if (!q || q.va) return; const u = UNI[q.k], S = P.eco[b]; if (u && S.pob + u.pob > S.cupo) return; q.va = true; if (u) S.pob += u.pob; }
export function pasaColas(P) {
  for (let b = 0; b < 2; b++) for (const e of P.edis[b]) {
    P.mano[e] = 0; const C = P.cola[e], q = C[0]; if (!q || P.obra[e] < 1) continue;
    if (!q.va) { arranca(P, e); if (!q.va) { if (P.n % 20 === 0) P.alarma(b, 'cupo', P.x[e], P.z[e]); continue; } }
    if (q.t < q.T) q.t = Math.min(q.T, q.t + DT); if (q.t < q.T || (P.n + e) % 5) continue;
    if (UNI[q.k] && !nace(P, e, q.k)) continue;                             // no hay lugar en la puerta: espera
    C.shift(); const S = P.eco[b]; if (q.k === 'etapa') { S.et++; P.avisa({ q: 'etapa', bando: b, et: S.et }); } else if (MEJORAS[q.k]) { S.mej[q.k]++; P.avisa({ q: 'mejora', bando: b, k: q.k, nivel: S.mej[q.k] }); } arranca(P, e); poblacion(P);
  }
}
/** Sale por el lado del punto de reunión (o por el que mira al enemigo) y va para allá. El obrero, al campo marcado; si está lleno, a otro igual; y si no hay, a cualquiera que tenga lugar. */
function nace(P, e, k) {
  const b = P.bando[e], r = P.reune[e], t = T[k], h = F.radio[P.tipo[e]] + F.radio[t] + F.eje[t] + 1.4, X = P.x[e], Z = P.z[e], tx = r ? r.x - X : -P.mapa.bases[b].x, tz = r ? r.z - Z : 0, l = Math.max(Math.abs(tx), Math.abs(tz)) || 1, x = X + (tx / l) * h, z = Z + (tz / l) * h;
  const i = P.crea(b, k, x, z, Math.atan2(tx, tz)); if (i < 0) return false; const S = P.eco[b]; S.hechas[k] = (S.hechas[k] ?? 0) + 1; P.avisa({ q: 'sale', id: i, edif: e, tipo: k, bando: b });
  if (t === OBR && r?.campo >= 0) { const c = P.campos[r.campo]; let j = c.q > 0 && c.g < c.lug && c.baja[b] >= 0 && !c.mal[b] ? r.campo : elige(P, b, P.x[i], P.z[i], c.k, r.campo); if (j < 0) j = elige(P, b, P.x[i], P.z[i], null); if (j >= 0) asigna(P, i, j); else P.alarma(b, 'sintrabajo', P.x[i], P.z[i], { id: i }); }
  else if (r) P.orden(b, { q: t === OBR ? 'mover' : 'avanzar', ids: [i], x: r.x, z: r.z }); return true;
}
/** Se cayó un edificio: lo que estaba haciendo se pierde; lo que ni había empezado, vuelve a la caja. */
export function alQuedarSin(P, e) { const b = P.bando[e]; for (const q of P.cola[e]) if (!q.va || q.t === 0) paga(P, b, q.$, -1); P.cola[e] = []; }

/* ------------------------------------------------------------ una vez por segundo */
export function segundo(P) {
  const s = Math.round(P.t); if (P.pueblos.length) pasaPueblos(P); if (P.campos.length) miraCampos(P); cura(P);
  for (let b = 0; b < 2; b++) {
    const S = P.eco[b], A = S.anillo, k0 = s % VENTANA, cuanto = 60 / Math.min(VENTANA, Math.max(5, s)); REC.forEach((k, q) => { S.entra[k] = Math.max(0, S.juntado[k] - A[3 * k0 + q]) * cuanto; A[3 * k0 + q] = S.juntado[k]; });
    if (P.modo === 'base') domina(P, b);
    if (s % 10 === 0) S.historia.push({ t: s, juntado: Math.round(S.juntado.c + S.juntado.h + S.juntado.l), obreros: cuantosSon(P, b, OBR), tropa: P.tropa[b], valor: Math.round(valor(P, b)), et: S.et, pueblos: cuantosPueblos(P, b) });
  }
  if (P.modo === 'base' && !P.fin) for (let b = 0; b < 2; b++) if (rinde(P, b)) { P.fin = { gana: 1 - b, por: 'rinde' }; break; }
}
/** Al lado de un Centro o de un pueblo propio, la tropa que hace rato que no pelea se cura sola. */
function cura(P) {
  for (let b = 0; b < 2; b++) for (let a = 0; a < P.cuantas[b]; a++) {
    const i = P.lista[b][a]; if (P.hp[i] >= P.hpMax[i] || !F.arma[P.tipo[i]] || P.t - Math.max(P.golpeT[i], P.tiroT[i]) <= CURA.calma) continue;
    for (const e of P.edis[b]) if ((P.tipo[e] === CENTRO || P.tipo[e] === PUEBLO) && P.obra[e] >= 1 && (P.x[e] - P.x[i]) ** 2 + (P.z[e] - P.z[i]) ** 2 < CURA.cerca ** 2) { P.hp[i] = Math.min(P.hpMax[i], P.hp[i] + P.hpMax[i] * CURA.ritmo); break; }
  }
}
/** Los cinco pueblos a la vez, desde DOMINIO.desde: se cuenta en voz alta, para los dos. */
function domina(P, b) {
  const S = P.eco[b], antes = S.dom, todos = P.pueblos.length > 0 && cuantosPueblos(P, b) === P.pueblos.length, dice = (falta, corta) => { const c = P.pueblos.at(-1); for (const a of [0, 1]) P.avisa({ q: 'aviso', bando: a, clase: 'dominio', de: b, falta, corta, x: P.x[c], z: P.z[c] }); };
  if (P.t < DOMINIO.desde || !todos) { S.dom = 0; if (antes > 0) dice(DOMINIO.aguante, true); return; }
  if (!antes || AVISA_DOMINIO.includes(antes)) dice(DOMINIO.aguante - antes, false); S.dom++; if (S.dom >= DOMINIO.aguante && !P.fin) P.fin = { gana: b, por: 'pueblos' };
}
/** La computadora afloja cuando ya no tiene cómo volver. A la persona nadie la rinde: para eso está `P.seRinde`. */
function rinde(P, b) {
  if (!P.ias.some((c) => c.bando === b) || P.t < RINDE.desde) return false; const S = P.eco[b], w = valor(P, 1 - b), mal = w > RINDE.con && valor(P, b) < w * RINDE.parte && cuantosPueblos(P, b) <= RINDE.pueblos;
  S.flojo = mal ? S.flojo + 1 : 0; return S.flojo > RINDE.aguante;
}
/** Sin ningún Centro terminado se pierde. */
export function miraFin(P) { const hay = [0, 1].map((b) => P.edis[b].some((e) => P.tipo[e] === CENTRO && P.obra[e] >= 1)); if (!P.fin && (!hay[0] || !hay[1])) P.fin = { gana: hay[0] ? 0 : hay[1] ? 1 : -1, por: 'centro' }; }
