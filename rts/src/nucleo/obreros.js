/**
 * Obreros: juntar, llevar, levantar, reparar y esconderse. Cada uno sigue solo con lo suyo hasta que se acaba o le mandan otra cosa.
 * Van y vienen por los mismos caminos que la tropa (`marcha.js`), con un campo de flujo por lugar al que se va, que se comparte. Mientras trabajan pasan a través de los propios:
 * a la gente de a pie ni la miran, a los vehículos los rodean si pueden y, si no, los cruzan. Por eso una fila de diez no se puede trabar.
 * Cada campo tiene un puesto de verdad para cada uno, y cada uno deja la carga en el pedazo de pared que le queda enfrente: con treinta en la base nadie espera a nadie.
 * Los campos se acaban. La Huerta también, pero se resiembra sola si hay chatarra; si no hay, avisa y rinde el rastrojo, que es poco pero no es nada.
 */
import { F, T, TIPOS, REC, HERR, JUNTA, REFUGIO, REPARAR, OBRA, MIEDO } from './datos.js';
import { NADA, QUIETA, FAENA } from './marcha.js';
import { alBorde, afuera } from './edificios.js';
import { fuerza } from './economia.js';
import { enTregua } from './propio/reglas.js';
import * as Cuentas from './cuentas.js';

const DT = 1 / 20, OBR = T.obr;
export const LIBRE = 0, JUNTAR = 1, LEVANTAR = 2, ADENTRO = 3, PROPIA = 4, SUBIDO = 5;   // P.oficio. Los dos últimos, sólo con leyes: una faena de la suya, y arriba de una máquina (que puede ser cualquiera, no sólo un obrero)
const VA = 0, TRABAJA = 1, LLEVA = 2;                                       // P.fase
const MANO = 1.9, PEGADO = 2.2;                                             // a cuántos metros de la pared alcanza a dejar la carga, y a levantar
const FILA = [0, 1.9, -1.9, 3.8, -3.8, 5.7, -5.7, 7.6];                     // el lugar de cada uno a lo largo de la pared que levanta
const HOMBRO = 2.5, ABRE = 1.15;                                            // metros entre un puesto y el de al lado; hasta dónde se abre cada fila de puestos, en radianes para cada lado
const abrigo = (P, e) => F.caben[P.tipo[e]];                                 // cuántos obreros entran
const punto = { x: 0, z: 0 };

/** Lo que junta de más por herramientas y etapa: vale para el ritmo y para la carga. */
export const provecho = (P, b) => 1 + HERR * P.eco[b].mej.herr + JUNTA.etapa * (P.eco[b].et - 1);
export const esObrero = (P, i) => P.tipo[i] === OBR;

/* ------------------------------------------------------------ campos */
/** Quién descarga dónde, según la ley de cada uno; -1, ese bando no lo trabaja. El campo de un edificio es sólo de su dueño. Se rehace cuando cambia algún edificio; si a una ley le cambia por otra cosa, la llama ella. */
export function rehaceCampos(P) {
  for (const c of P.campos) for (let b = 0; b < 2; b++) {
    c.lugar[b] = null; c.baja[b] = c.huerta < 0 || P.bando[c.huerta] === b ? P.ley[b].baja(P, b, c) : -1;
  }
}
/** Los puestos de un campo: en filas curvas del lado de donde se descarga, a unos pasos uno del otro; primero los de adelante, que son los que menos caminan. Si ahí no se puede pisar, en el borde. */
export function puestos(P, c, b) {
  if (c.lugar[b]) return c.lugar[b]; const N = P.nav, Z = N.zona[0], e = c.baja[b], q = e >= 0 ? { x: P.x[e], z: P.z[e] } : P.mapa.bases[b], a0 = Cuentas.atan2(q.x - c.x, q.z - c.z), L = new Float32Array(c.lug * 2);
  for (let s = 0, r0 = c.r * 0.78, k = 0; s < c.lug; s++, k++) {
    while (((k + 1) >> 1) * (HOMBRO / r0) > ABRE + 1e-6 && r0 > HOMBRO * 1.5) { r0 -= HOMBRO; k = 0; }   // se llenó la fila: la que sigue, más adentro del campo
    const a = a0 + ((k + 1) >> 1) * (k & 1 ? 1 : -1) * (HOMBRO / r0); let x = 0, z = 0, va = false;
    for (let r = r0; r < c.r + 7 && !va; r += 0.75) { x = c.x + Cuentas.sin(a) * r; z = c.z + Cuentas.cos(a) * r; va = Math.abs(x) < N.borde && Math.abs(z) < N.borde && Z[N.celdaDe(x, z)] === N.mayor[0]; }
    if (!va) { const k = N.cercana(0, c.x, c.z, N.mayor[0]); x = N.cx(k); z = N.cz(k); } L[2 * s] = x; L[2 * s + 1] = z;
  }
  return (c.lugar[b] = L);
}
/** El mejor campo de un recurso para un obrero que está en (x, z): cerca de donde se descarga, con lugar y sin enemigos. Con `solo`, sólo los que descargan en ese edificio. */
export function elige(P, b, x, z, k, salvo = -1, solo = -1) {
  let m = -1, md = Infinity;
  for (let j = 0; j < P.campos.length; j++) {
    const c = P.campos[j], e = c.baja[b]; if (j === salvo || (k && c.k !== k) || c.q <= 0 || c.g >= c.lug || e < 0 || (solo >= 0 && e !== solo) || c.mal[b]) continue; const r = P.ley[b].rinde(P, b, c); if (!(r > 0)) continue;
    const d = (Math.sqrt(Cuentas.cuad(c.x - P.x[e]) + Cuentas.cuad(c.z - P.z[e])) * 2) / r + Math.sqrt(Cuentas.cuad(c.x - x) + Cuentas.cuad(c.z - z)) * 0.3; if (d < md) { md = d; m = j; }
  }
  return m;
}
/** Le da un lugar en ese campo. Si trae otra cosa encima, primero la deja. */
export function asigna(P, i, j) {
  const c = P.campos[j]; if (P.campoDe_[i] !== j) { sueltaCampo(P, i); let s = 0; while (s < c.lug - 1 && c.quien[s] >= 0) s++; c.quien[s] = i; c.g++; P.campoDe_[i] = j; P.puesto[i] = s; }
  P.oficio[i] = JUNTAR; P.tarea[i] = -1; P.espera[i] = 0; const k = REC.indexOf(c.k); P.fase[i] = P.carga[i] > 0.01 && (P.cargaDe[i] !== k || P.carga[i] >= JUNTA.carga * provecho(P, P.bando[i]) - 0.01) ? LLEVA : VA; quieto(P, i); return true;
}
export function sueltaCampo(P, i) { const j = P.campoDe_[i]; if (j < 0) return; const c = P.campos[j]; if (c.quien[P.puesto[i]] === i) { c.quien[P.puesto[i]] = -1; c.g--; } P.campoDe_[i] = -1; }
/** Deja todo lo que estaba haciendo (menos lo que lleva encima). */
export function olvida(P, i) {
  if (P.oficio[i] === ADENTRO) sale(P, i); sueltaCampo(P, i); P.oficio[i] = LIBRE; P.fase[i] = VA; P.tarea[i] = -1; P.susto[i] = 0; P.fant[i] = 0; P.sueltaFlujo(i); quieto(P, i);
}
export const quieto = (P, i) => { P.marcha[i] = QUIETA; P.gv[i] = 0; P.atasco[i] = 0; };

/* ------------------------------------------------------------ tareas */
/** Va a levantar (o a reparar) ese edificio. Su lugar en el campo se le guarda. */
export function tomaObra(P, i, e) {
  let s = 0; for (let a = 0, b = P.bando[i], L = P.lista[b]; a < P.cuantas[b]; a++) { const j = L[a]; if (j !== i && P.oficio[j] === LEVANTAR && P.tarea[j] === e) s++; }
  P.oficio[i] = LEVANTAR; P.fase[i] = VA; P.tarea[i] = e; P.genTarea[i] = P.gen[e]; P.repara[i] = P.obra[e] >= 1 ? 1 : 0; P.puesto2[i] = Math.min(s, FILA.length - 1); enPared(P, e, P.x[i], P.z[i], P.puesto2[i], punto); P.lx[i] = punto.x; P.lz[i] = punto.z; quieto(P, i); return true;
}
/** Un punto pegado a la pared de un edificio, del lado de (x, z) y corrido según el turno. */
function enPared(P, e, x, z, s, out) {
  const r = F.radio[P.tipo[e]], h = r + 1.1, X = P.x[e], Z = P.z[e], dx = x - X, dz = z - Z, deX = Math.abs(dx) > Math.abs(dz), N = P.nav, lim = (v, m) => Math.max(-m, Math.min(m, v));
  for (let q = 0; q < FILA.length; q++) { const o = FILA[(s + q) % FILA.length], a = deX ? X + Math.sign(dx) * h : X + lim(lim(dx, r - 1.5) + o, r), b = deX ? Z + lim(lim(dz, r - 1.5) + o, r) : Z + (Math.sign(dz) || 1) * h; if (N.zona[0][N.celdaDe(a, b)] === N.mayor[0]) { out.x = a; out.z = b; return; } }
  Object.assign(out, afuera(P, e, x, z, 0, 1.1));
}
/** Dónde deja la carga el que viene de (x, z): en la pared, en lo que le queda más a mano. A los que vienen de más allá de una esquina se los reparte por lo que sigue de la pared, para que no se junten todos en la punta. */
function enPuerta(P, e, x, z, s, out) {
  const r = F.radio[P.tipo[e]], h = r + 1.1, dx = x - P.x[e], dz = z - P.z[e], N = P.nav, deX = Math.abs(dx) > Math.abs(dz), v = deX ? dz : dx, pasa = Math.abs(v) - r + 0.4, w = Math.sign(v) * Math.max(0, Math.min(Math.abs(v), r - 0.4) - (pasa > 0 ? (s % 4) * 1.1 : 0));
  out.x = deX ? P.x[e] + Math.sign(dx) * h : P.x[e] + w; out.z = deX ? P.z[e] + w : P.z[e] + (Math.sign(dz) || 1) * h; if (N.zona[0][N.celdaDe(out.x, out.z)] !== N.mayor[0]) enPared(P, e, x, z, s, out);
}
/** Lo próximo de su cola, si le queda algo. */
export function retoma(P, i) {
  for (let p; (p = P.pendientes[i].shift()); ) {
    if (p.obra !== undefined) { if (P.vivo[p.obra] && P.gen[p.obra] === p.gen && (P.obra[p.obra] < 1 || P.hp[p.obra] < P.hpMax[p.obra] - 0.5)) return tomaObra(P, i, p.obra); continue; }
    if (p.campo !== undefined) { const c = P.campos[p.campo], b = P.bando[i], j = c.q > 0 && c.g < c.lug && c.baja[b] >= 0 ? p.campo : elige(P, b, c.x, c.z, c.k, p.campo); if (j >= 0) return asigna(P, i, j); continue; }
    olvida(P, i); P._empieza(i, p.o, p.x, p.z); return true;
  }
  return false;
}
/** Terminó (o se quedó sin) lo que estaba levantando: lo próximo de la cola, el campo de al lado, o lo de antes. */
function acaba(P, i, e = -1) {
  P.tarea[i] = -1; P.fase[i] = VA; quieto(P, i); if (retoma(P, i)) return; const b = P.bando[i], t = e >= 0 ? P.tipo[e] : -1, antes = P.campoDe_[i]; let j = -1;
  if (e >= 0 && !P.repara[i]) { if (F.baja[t]) { if (antes >= 0) j = elige(P, b, P.x[i], P.z[i], P.campos[antes].k, -1, e); if (j < 0) j = elige(P, b, P.x[i], P.z[i], null, -1, e); } else if (F.campo[t]) j = P.campos.findIndex((c) => c.huerta === e && c.g < c.lug); }
  if (j >= 0) return void asigna(P, i, j); if (antes >= 0) return void asigna(P, i, antes); desocupa(P, i, true);
}
/** Se quedó sin trabajo: parado donde está, y se avisa. */
function desocupa(P, i, avisa) { sueltaCampo(P, i); P.oficio[i] = LIBRE; P.fase[i] = VA; P.tarea[i] = -1; P.sueltaFlujo(i); quieto(P, i); P.ord[i] = NADA; P.hx[i] = P.x[i]; P.hz[i] = P.z[i]; if (avisa) P.alarma(P.bando[i], 'sintrabajo', P.x[i], P.z[i], { id: i }); }

/** Terminaron un edificio: los que lo estaban levantando siguen con otra cosa. */
export function alTerminar(P, e) { const b = P.bando[e]; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tarea[i] === e && P.oficio[i] === LEVANTAR && P.genTarea[i] === P.gen[e]) acaba(P, i, e); } }
/** Se cayó un edificio: los que estaban adentro salen vivos, y los que lo levantaban o reparaban siguen con otra cosa. */
export function alCaer(P, e) {
  const b = P.bando[e]; if (b > 1) return;
  for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === ADENTRO && P.tarea[i] === e) { sale(P, i); P.susto[i] = 0; } if (P.oficio[i] === LEVANTAR && P.tarea[i] === e) acaba(P, i); }
}

/* ------------------------------------------------------------ un paso */
/** `meta`: la celda a la que va, para compartir el camino con los que van al mismo lugar. */
export function camina(P, i, x, z, meta = P.nav.celdaDe(x, z)) {
  const a = x - P.gx[i], b = z - P.gz[i]; if (P.marcha[i] !== FAENA || a * a + b * b > 1) { P.sucio[i] = 1; P.esqgx[i] = 1e9; }
  P.marcha[i] = FAENA; P.gx[i] = x; P.gz[i] = z; P.ga[i] = 0; P.gv[i] = F.v[OBR] * P.freno[i]; P.metaF[i] = meta;
}
export const mira2 = (P, i, x, z) => { P.marcha[i] = QUIETA; P.gv[i] = 0; P.rumbo[i] = Cuentas.atan2(x - P.x[i], z - P.z[i]); };
export const golpea = (P, i, x, z) => { if ((P.n + i * 7) % 20) return; const a = x - P.x[i], b = z - P.z[i], d = Math.sqrt(a * a + b * b) || 1; P.avisa({ q: 'golpea', id: i, x: P.x[i] + a / d, z: P.z[i] + b / d }); };

/** Lo que hace en este paso el que tiene oficio, o el que está huyendo. */
export function trabaja(P, i) {
  if (P.susto[i] > P.t && huye(P, i)) return;
  if (P.oficio[i] === JUNTAR) junta(P, i); else if (P.oficio[i] === LEVANTAR) levanta(P, i); else if (P.oficio[i] === PROPIA) { if (!P.ley[P.bando[i]].faena(P, i) && P.oficio[i] === PROPIA) acaba(P, i); } else quieto(P, i);
}
/** Entra a la caja lo que lleva encima. */
function deja(P, i, b) { const k = REC[P.cargaDe[i]], n = P.carga[i], m = P.entra(b, k, n); P.carga[i] = 0; if (n > 0.01) P.avisa({ q: 'descarga', id: i, k: P.ley[b].caja?.[k]?.[0] ?? k, n: m, x: P.x[i], z: P.z[i], bando: b }); }
function junta(P, i) {
  const b = P.bando[i], j = P.campoDe_[i], c = j >= 0 ? P.campos[j] : null, ley = P.ley[b];
  if (P.fase[i] === LLEVA && !ley.viaja) { deja(P, i, b); P.fase[i] = VA; quieto(P, i); }   // lo juntado viaja solo
  if (P.fase[i] === LLEVA) {
    let e = c ? c.baja[b] : -1; if (e < 0) e = descarga(P, i); if (e < 0) return mira2(P, i, P.x[i], P.z[i] + 1);
    if (alBorde(P, e, P.x[i], P.z[i]) > MANO) { const L = c ? puestos(P, c, b) : null, s = c ? P.puesto[i] : i % 6; enPuerta(P, e, L ? L[2 * s] : P.x[i], L ? L[2 * s + 1] : P.z[i], s, punto); return camina(P, i, punto.x, punto.z, P.nav.celdaDe(P.x[e], P.z[e])); }
    deja(P, i, b); P.fase[i] = VA; quieto(P, i);
  }
  if (!c || c.q <= 0 || c.baja[b] < 0) {                                      // se agotó, o se quedó sin dónde dejarlo: lo que lleva encima, primero
    if (P.carga[i] > 0.01 && descarga(P, i) >= 0) { P.fase[i] = LLEVA; return; } const k = c ? c.k : REC[P.cargaDe[i]], o = elige(P, b, P.x[i], P.z[i], k); if (o >= 0) return void asigna(P, i, o); if (!retoma(P, i)) desocupa(P, i, true); return;
  }
  const L = puestos(P, c, b), s = P.puesto[i], x = L[2 * s], z = L[2 * s + 1], d2 = Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z);
  if (P.fase[i] === VA) {
    if (c.mal[b] && !P.firme[i] && Cuentas.cuad(P.x[i] - c.x) + Cuentas.cuad(P.z[i] - c.z) > Cuentas.cuad(MIEDO.espera)) {   // hay enemigos en el campo: espera al lado de donde descarga a que se despeje y, si va para largo, busca otro
      P.espera[i] += DT; if (P.espera[i] > 8 && (P.n + i) % 20 === 0) { const o = elige(P, b, P.x[i], P.z[i], c.k, j); if (o >= 0) return void asigna(P, i, o); }
      const e = c.baja[b]; if (alBorde(P, e, P.x[i], P.z[i]) < 6) return quieto(P, i); enPared(P, e, P.x[i], P.z[i], s, punto); return camina(P, i, punto.x, punto.z, P.nav.celdaDe(P.x[e], P.z[e]));
    }
    P.espera[i] = d2 < 12 ? P.espera[i] + DT : 0; if (d2 > 0.5 && P.espera[i] < 1.2) return camina(P, i, x, z, P.nav.celdaDe(x, z)); P.fase[i] = TRABAJA; const k = REC.indexOf(c.k); if (P.cargaDe[i] !== k) { P.carga[i] = 0; P.cargaDe[i] = k; } P.atasco[i] = 0; P.espera[i] = 0;   // si algo le tapa el puesto (un tanque estacionado), trabaja desde ahí al lado
  }
  if (d2 > 25) { P.fase[i] = VA; return; }                                  // lo corrieron de su lugar
  const h = Math.max(0.1, Math.sqrt(Cuentas.cuad(c.x - x) + Cuentas.cuad(c.z - z))); mira2(P, i, P.x[i] + (c.x - x) / h, P.z[i] + (c.z - z) / h); golpea(P, i, c.x, c.z);
  // si su ley le saca más a ese campo, también trae más por viaje: con la misma carga y la caminata en el medio, ×1,6 terminaba siendo ×1,3
  const mas = provecho(P, b), r = ley.rinde(P, b, c), tope = JUNTA.carga * mas * (r > c.rinde ? r / c.rinde : 1), v = Math.max(0, Math.min(JUNTA.ritmo * r * mas * DT, c.q, tope - P.carga[i])); P.carga[i] += v; if (!c.seca && c.gasta[b]) c.q -= v; if (c.q < 1e-6) c.q = 0; if (c.q <= 0 && c.huerta >= 0) siembra(P, c);
  if (P.carga[i] >= tope - 0.01 || c.q <= 0) { if (ley.viaja || c.q <= 0) P.fase[i] = LLEVA; else deja(P, i, b); if (c.q <= 0 && !(c.dicho & (1 << b))) { c.dicho |= 1 << b; P.avisa({ q: 'aviso', bando: b, clase: 'agotado', k: c.k, campo: j, x: c.x, z: c.z }); } }
}
/** Se cosechó todo lo de una Huerta: se vuelve a sembrar sola, si hay chatarra. Si no hay, queda seca (avisa una vez) y rinde el rastrojo, sin gastarse, hasta que haya. El campo que no se resiembra (un monte) se lleva a su edificio, al final del paso. */
export function siembra(P, c) {
  const S = P.eco[P.bando[c.huerta]], D = P.ley[P.bando[c.huerta]].campo[TIPOS[P.tipo[c.huerta]]]; if (!D || D.resiembra === null) { P.seVan.push({ e: c.huerta, gen: P.gen[c.huerta] }); return; }
  if (S.r.h >= D.resiembra) { S.r.h -= D.resiembra; S.siembras++; c.q = c.max; c.seca = 0; c.rinde = D.rinde; P.avisa({ q: 'siembra', id: c.huerta, bando: P.bando[c.huerta], x: c.x, z: c.z }); return; }
  if (!c.seca) { c.seca = 1; c.rinde = D.rinde * JUNTA.rastrojo; P.avisa({ q: 'aviso', bando: P.bando[c.huerta], clase: 'resembrar', id: c.huerta, x: c.x, z: c.z }); } c.q = 1;   // un puñado: así para todo lo demás sigue siendo un campo donde se puede trabajar
}
/** El Centro o Depósito propio más cercano, para el que se quedó sin campo con la carga encima. */
function descarga(P, i) { let m = -1, md = Infinity; for (const e of P.edis[P.bando[i]]) if (F.baja[P.tipo[e]] && P.obra[e] >= 1) { const d = alBorde(P, e, P.x[i], P.z[i]); if (d < md) { md = d; m = e; } } return m; }

/** Segundos sin que le peguen para que un edificio de ese tipo se pueda reparar. */
export const calma = (t) => (F.casa[t] ? REPARAR.centro.calma : REPARAR.calma);
/** Qué parte de su vida le devuelve por segundo un obrero. */
export const arregla = (t) => REPARAR.ritmo * (F.casa[t] ? REPARAR.centro.ritmo : 1);
function levanta(P, i) {
  const e = P.tarea[i], b = P.bando[i]; if (e < 0 || !P.vivo[e] || P.gen[e] !== P.genTarea[i] || P.bando[e] !== b) return acaba(P, i);
  const lista = P.obra[e] >= 1; if (lista && (!P.repara[i] || P.hp[e] >= P.hpMax[e])) return acaba(P, i, e);
  const d = alBorde(P, e, P.x[i], P.z[i]); if (d > PEGADO) { P.fase[i] = VA; return camina(P, i, P.lx[i], P.lz[i], P.nav.celdaDe(P.x[e], P.z[e])); }
  if (P.fase[i] === VA) { const a = Cuentas.cuad(P.x[i] - P.lx[i]) + Cuentas.cuad(P.z[i] - P.lz[i]); if (a > 0.5 && P.atasco[i] < 2 && !(P.espera[i] > 1.5)) { P.espera[i] += DT; camina(P, i, P.lx[i], P.lz[i], P.nav.celdaDe(P.x[e], P.z[e])); } else { P.fase[i] = TRABAJA; P.espera[i] = 0; P.atasco[i] = 0; } }   // ya trabaja: el último par de pasos es para no quedar encimados
  if (P.fase[i] === TRABAJA) { mira2(P, i, Math.max(P.x[e] - 1, Math.min(P.x[e] + 1, P.x[i])), Math.max(P.z[e] - 1, Math.min(P.z[e] + 1, P.z[i]))); }
  const v = DT * (P.mano[e] ? OBRA.ayuda : 1), t = P.tipo[e], T0 = P.durObra(e);    // cada obrero más suma la mitad
  if (!lista) { P.mano[e]++; golpea(P, i, P.x[e], P.z[e]); P.hp[e] = Math.min(P.hpMax[e], P.hp[e] + (P.hpMax[e] * 0.9 * v) / T0); if ((P.obra[e] += v / T0) >= 1 - 1e-6) P.levantado(e); return; }
  if (P.t - P.golpeT[e] < calma(t)) return; const S = P.eco[b], r = arregla(t), $ = F.precio[t] * REPARAR.cuesta * r * v; if (S.r.h < $) return acaba(P, i);   // reparar: con el edificio en calma, y mientras haya chatarra
  P.mano[e]++; golpea(P, i, P.x[e], P.z[e]); S.r.h -= $; P.hp[e] = Math.min(P.hpMax[e], P.hp[e] + P.hpMax[e] * r * v);
}

/* ------------------------------------------------------------ miedo */
/** Corre al Centro o al Depósito más cercano que tenga lugar. false si no hay ninguno: sigue con lo suyo. */
function huye(P, i) {
  let m = -1, md = Infinity, lleno = true; for (const e of P.edis[P.bando[i]]) if (abrigo(P, e) && P.obra[e] >= 1) { const cabe = P.gente[e] < abrigo(P, e), d = alBorde(P, e, P.x[i], P.z[i]); if ((cabe && lleno) || (cabe !== lleno && d < md)) { m = e; md = d; lleno = !cabe; } } if (m < 0) return false;
  if (md > MANO) { enPared(P, m, P.x[i], P.z[i], i % 5, punto); camina(P, i, punto.x, punto.z, P.nav.celdaDe(P.x[m], P.z[m])); return true; }
  if (lleno) { mira2(P, i, P.x[m], P.z[m]); return true; }                   // no entran más: se queda pegado a la pared
  P.ofi0[i] = P.oficio[i]; P.tarea0[i] = P.tarea[i]; P.genT0[i] = P.genTarea[i]; P.oficio[i] = ADENTRO; P.tarea[i] = m; P.genTarea[i] = P.gen[m]; P.fuera[i] = 1; P.gente[m]++; P.blanco[i] = -1; P.v[i] = P.mx[i] = P.mz[i] = P.vel[i] = 0; P.estado[i] = 0; P.sueltaFlujo(i); quieto(P, i); return true;
}
/** Un paso del que está adentro de un Centro o de un Depósito. */
export function adentro(P, i) {
  P.hp[i] = Math.min(P.hpMax[i], P.hp[i] + DT); if (P.susto[i] > P.t) return; sale(P, i); if (P.oficio[i] !== JUNTAR) return;
  const b = P.bando[i], j = P.campoDe_[i], c = P.campos[j]; if (!c?.mal[b]) return; let o = elige(P, b, P.x[i], P.z[i], c.k, j); if (o < 0) o = elige(P, b, P.x[i], P.z[i], null, j); if (o >= 0) asigna(P, i, o);   // el suyo sigue tomado: a otro, en vez de salir y volver a entrar cada cinco segundos
}
function sale(P, i) {
  const e = P.tarea[i]; if (P.vivo[e] && P.gen[e] === P.genTarea[i]) P.gente[e]--; P.fuera[i] = 0; P.oficio[i] = P.ofi0[i]; P.tarea[i] = P.tarea0[i]; P.genTarea[i] = P.genT0[i];
  const N = P.nav; if (N.zona[0][N.celdaDe(P.x[i], P.z[i])] !== N.mayor[0]) { const h = P._hueco(0, F.radio[OBR], P.x[i], P.z[i]); if (h) { P.x[i] = h.x; P.z[i] = h.z; } } P.px[i] = P.qx[i] = P.x[i]; P.pz[i] = P.qz[i] = P.z[i]; if (P.oficio[i] === LIBRE) { P.hx[i] = P.x[i]; P.hz[i] = P.z[i]; } quieto(P, i);
}
/** ¿Algún edificio del otro, terminado y con cañón, llega a ese punto? A ése no se le gana esperando a que pase: el que trabaja ahí se va, y ese campo no sirve hasta que caiga. */
const aTiro = (P, b, x, z) => P.edis[1 - b].some((e) => { const t = P.tipo[e], M = P.ley[b].miedo; return F.arma[t] && (M === null || (M && M[TIPOS[t]] > 0)) && P.obra[e] >= 1 && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < Cuentas.cuad(F.ran[t] + 2); });
/** ¿Hay enemigos como para correr alrededor de ese punto? Uno o dos que pasan, no: corre el que recibió un tiro. Con tropa propia de sobra al lado, tampoco. El que ya está adentro sale recién cuando queda menos de la mitad: si no, entraría y saldría a cada rato. */
/** Lo que asusta a un obrero: como `fuerza`, pero la nave cuenta REFUGIO.nave, porque a la gente casi no le hace nada (cohete contra infantería: 15 de 100). */
const NAVE = T.nav, asusta = (P, b, x, z, R) => { const M = P.ley[1 - b].miedo; if (M !== null) return M ? temido(P, b, x, z, R, M) : 0; let v = fuerza(P, b, x, z, R); if (v > 0) { const L = P.lista[b], R2 = R * R; for (let a = 0, n = P.cuantas[b]; a < n; a++) { const i = L[a]; if (P.tipo[i] !== NAVE) continue; const dx = P.x[i] - x, dz = P.z[i] - z; if (dx * dx + dz * dz < R2) v -= ((1 - REFUGIO.nave) * F.precio[NAVE] * P.hp[i]) / P.hpMax[i]; } } return v; };
/** Cuando la ley dice a quién se le tiene miedo, y cuánto a cada uno. */
const temido = (P, b, x, z, R, M) => { let v = 0; const L = P.lista[b]; for (let a = 0; a < P.cuantas[b]; a++) { const i = L[a], m = M[TIPOS[P.tipo[i]]]; if (m > 0 && !P.fuera[i] && Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z) < R * R) v += (m * F.precio[P.tipo[i]] * P.hp[i]) / P.hpMax[i]; } return v; };
export const peligro = (P, b, x, z, R, i = -1) => { if (enTregua(P)) return false; const e = asusta(P, 1 - b, x, z, R); return (e > REFUGIO.grupo * (i >= 0 && P.oficio[i] === ADENTRO ? 0.5 : 1) || (e > 0 && i >= 0 && P.t - P.golpeT[i] < REFUGIO.pegado)) && e > MIEDO.parte * fuerza(P, b, x, z, MIEDO.propios); };
/** Una vez por segundo, cada obrero: si hay que correr, y si está avanzando. */
export function revisaObrero(P, i) {
  const b = P.bando[i], en = P.oficio[i] === ADENTRO ? P.tarea[i] : i, malo = peligro(P, b, P.x[en], P.z[en], en === i ? REFUGIO.susto : MIEDO.adentro, i) || (en === i && !enTregua(P) && aTiro(P, b, P.x[i], P.z[i]));
  if (malo && !P.firme[i]) P.susto[i] = Math.max(P.susto[i], P.t + REFUGIO.calma); else if (!malo && P.firme[i] && (P.oficio[i] === JUNTAR ? P.fase[i] !== VA && !P.campos[P.campoDe_[i]]?.mal[b] : P.oficio[i] ? P.fase[i] !== VA : P.ord[i] === NADA) && !P.eco[b].campana) P.firme[i] = 0;
  if (P.eco[b].campana && !P.firme[i]) P.susto[i] = P.t + 1.5; if (en !== i || P.marcha[i] !== FAENA) return;
  const dx = P.x[i] - P.qx[i], dz = P.z[i] - P.qz[i], hizo = Math.sqrt(dx * dx + dz * dz); P.qx[i] = P.x[i]; P.qz[i] = P.z[i]; if (hizo > 0.35 * P.gv[i]) { if (P.atasco[i]) P.atasco[i]--; return; }
  const a = ++P.atasco[i]; P.sucio[i] = 1; P.lado[i] = 0; P.esqgx[i] = 1e9; if (a >= 2) P.fant[i] = 1.6;   // primero prueba por otro lado; después se cuela entre los propios
  if (a >= 9) { const N = P.nav, f = P.flujoDe(i), k = N.apoyo(0, P.x[i], P.z[i]); if (k >= 0 && f.listo) { const q = N.baja(f, k); P.x[i] = N.cx(q); P.z[i] = N.cz(q); } }   // último recurso, por si queda encajado contra algo: un paso a la fuerza por el camino
}
/** Una vez por segundo: las Huertas que quedaron secas y tienen quién las trabaje. Lo del bando que se quedó sin nada está en su ley. */
export function resiembra(P) { for (const c of P.campos) if (c.seca && c.huerta >= 0 && c.g > 0) siembra(P, c); }
/** Una vez por segundo: qué campos tienen al enemigo encima. */
export function miraCampos(P) {
  const paz = enTregua(P); for (const c of P.campos) for (let b = 0; b < 2; b++) { if (paz || c.q <= 0 || c.baja[b] < 0) { c.mal[b] = 0; continue; } const e = asusta(P, 1 - b, c.x, c.z, MIEDO.campo); c.mal[b] = (e > REFUGIO.grupo && e > MIEDO.campoParte * fuerza(P, b, c.x, c.z, MIEDO.campoPropios)) || aTiro(P, b, c.x, c.z) ? 1 : 0; }
}
