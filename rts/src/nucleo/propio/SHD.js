/**
 * El Directorio: la ley común, con su ventaja (toda la tropa, `TABLA` de ventajas.js), su poder, los canales (W y J), y su unidad, el Jiaolong, que moja. Las reglas numeradas son las de plan/facciones/hojas/SHD.md, y sus números están en `HOJA`.
 * El que no cava ni saca un Jiaolong juega, paso por paso, la partida de `SOLAS.SHD` (pruebas/propio/SHD.mjs lo mira): el cuaderno nace vacío y se escribe recién cuando pasa algo.
 *
 * `P.propio[b]`: { red, con cada tramo: { n, x z x2 z2, obra, de qué trazo es · vio, cuándo tuvo quien lo cave por última vez · va, de 0 a 1, cuánto lleva cavado (1, hecho) · piso, el número de su pieza en `P.pisos` · corre · pisa, segundos que lleva pisado · tapado, 1, y suelta, desde qué hora se destapa }
 *   a, metros por el canal desde el Centro hasta su punta
 *   n y obras, por qué número van · barro, hasta qué hora hay, y lodo, su pieza · cavo, abrio y tapo, para la hoja del final · moja, un Map de unidad ajena a [hasta qué hora está mojada, su `gen`], sólo si hubo un Jiaolong }
 * Un tramo corre si está hecho, nadie lo pisa y por la red se llega de él a un Centro en pie: el que quedó del otro lado de uno tapado o roto está, y no corre.
 */
import { F, T, BARCO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { falta } from '../economia.js';
import { camina, mira2, golpea, PROPIA, JUNTAR, LIBRE } from '../obreros.js';
import { enCirculo, quieta, entre, enTregua, deTipo } from './reglas.js';
import { franja } from './piso.js';
import * as Cuentas from '../cuentas.js';

/**
 * `tramo` y `ancho`, metros; el ancho, con los dos cordones: con seis, de un grupo grande la mitad iba por afuera, y todos llegaban como sin canal (27 de a pie, con orugas y con ruedas, de casa al medio: por adentro, el 71 % de los pasos con nueve y el 55 % con seis)
 * `h` y `seg`, lo que sale y lo que tarda cada uno, con un obrero · `van`, cuántos salen solos, y `cavan`, cuántos a la vez como mucho: con dos la zanja ya va como camina un obrero. El marco decía 20 h, seis segundos y cuatro. Medido contra la ventaja sola: con la red regalada la computadora ganaba 23 de 39; con 10 h, seis segundos y dos obreros, 6 de 34: a los doce minutos le faltaba un 7 % de lo juntado
 * `vence`, segundos sin nadie y la marca se borra, y vuelve lo que no se cavó · `corre`, cuánto más rápido · `tope`, tramos por etapa · `pega`, a cuántos metros del Centro o de otro tramo se engancha la punta
 * `rompe` tramos, `barro` segundos, `lado` metros para cada lado y `frena`: la compuerta · `mira`, a cuántos metros de un canal hay que tocar · `tapan`, cuántos, `tapa`, segundos, y `suelta`, los que tarda en destaparse solo · `moja`, `cerca`, `seca` y `mas`, cuánto más le entra a lo mojado: el Jiaolong. Lo de `mas` lo dejó dicho el marco (9.4) por si no se notaba, y no se notaba: con él la computadora ganaba 13 de 40, y sin él, 22
 */
export const HOJA = Object.freeze({
  tramo: 12, ancho: 9, h: 5, seg: 4, van: 1, cavan: 2, vence: 60, corre: 1.5, tope: Object.freeze([0, 12, 24, 40, 40]), pega: 20,
  rompe: 3, barro: 45, lado: 12, frena: 0.4, mira: 20, tapan: 2, tapa: 3, suelta: 10,
  moja: 0.5, cerca: 9, seca: 2, mas: 1.25,
});
/** Lo que se rodea, y a cuántos metros del derecho va el codo. */
const ESQUIVA = new Set(['cerro', 'edificio', 'campo', 'agua']), CODO = Object.freeze([9, -9, 16, -16, 28, -28]);
const DT = 1 / 20, NUEVO = Object.freeze({ red: Object.freeze([]), n: 0, obras: 0, barro: 0, lodo: 0, cavo: 0, abrio: 0, tapo: 0 });
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));

/* ---------------------------------------------------------------- miradas: las usan la ley, la computadora y lo que se dibuja */
export const libro = (P, b) => (P.propio[b].red ? P.propio[b] : NUEVO);
const abreLibro = (P, b) => { const X = P.propio[b]; if (!X.red) Object.assign(X, NUEVO, { red: [] }); return X; };
export const topeDe = (P, b) => HOJA.tope[P.eco[b].et];
export const hechos = (P, b) => libro(P, b).red.filter((t) => t.va >= 1);
const aTramo = (t, x, z) => entre(x, z, t.x, t.z, t.x2, t.z2);
const centros = (P, b) => P.edis[b].filter((e) => P.tipo[e] === T.centro && P.obra[e] >= 1);
/** El que cava, ¿para cuál trazo? -1, ninguno. */
export const cavaEn = (P, i) => (P.oficio[i] === PROPIA ? P.tarea[i] : -1);
export const cavan = (P, b, obra) => { const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (cavaEn(P, i) === obra && P.tipo[i] === T.obr) L.push(i); } return L; };
/** ¿Está mojada ahora? */
export const mojada = (P, b, i) => { const m = P.propio[b].moja?.get(i); return m !== undefined && m[1] === P.gen[i] && P.t < m[0]; };

/** ¿Ese lugar es barro suyo, ahora? */
export const enBarro = (P, b, x, z) => { const X = libro(P, b); return P.t < X.barro && !!P.enPiso.get(P.nav.celdaDe(x, z))?.includes(X.lodo); };

/** De dónde sale el agua: el borde del Centro que mira para allá, o el punto del canal que quede más a mano; null si no hay nada a menos de `HOJA.pega` metros. */
export function engancha(P, b, x, z, x2, z2) {
  let m = null, w = HOJA.pega; for (const t of libro(P, b).red) { const d = aTramo(t, x, z); if (d < w) { w = d; const dx = t.x2 - t.x, dz = t.z2 - t.z, s = Math.max(0, Math.min(1, ((x - t.x) * dx + (z - t.z) * dz) / (HOJA.tramo * HOJA.tramo))), q = s < 0.25 ? 0 : s > 0.75 ? 1 : s; m = { x: t.x + dx * q, z: t.z + dz * q, a: t.a - (1 - q) * HOJA.tramo }; } }
  for (const e of centros(P, b)) { const r = F.radio[T.centro], d = Math.max(0, lejos(P.x[e], P.z[e], x, z) - r * 1.2); if (d >= w) continue; const l = lejos(P.x[e], P.z[e], x2, z2); w = d; const ux = l ? (x2 - P.x[e]) / l : 1, uz = l ? (z2 - P.z[e]) / l : 0, k = (r + 1.5) / Math.max(Math.abs(ux), Math.abs(uz)); m = { x: P.x[e] + ux * k, z: P.z[e] + uz * k, a: 0 }; }
  return m;
}
/** Por qué no se puede cavar ahí, o ''. Se mira la línea del medio y una vara de cada lado: que un borde pise una piedra no molesta. */
function traba(P, b, x, z, x2, z2) {
  const M = P.mapa, N = P.nav, ux = (x2 - x) / HOJA.tramo, uz = (z2 - z) / HOJA.tramo; if (enCirculo(P, b, x2, z2) || enCirculo(P, b, x, z)) return 'circulo';
  const C = P.campos.filter((c) => c.q > 0 && c.huerta < 0 && Cuentas.cuad(c.x - (x + x2) / 2) + Cuentas.cuad(c.z - (z + z2) / 2) < Cuentas.cuad(c.r + HOJA.tramo)); for (let a = 0; a <= HOJA.tramo; a += 1.5) for (const o of [0, 1.5, -1.5]) {
    const X = x + ux * a - uz * o, Z = z + uz * a + ux * o; if (Math.abs(X) > N.borde || Math.abs(Z) > N.borde) return 'borde'; const k = N.celdaDe(X, Z); if (P.ocupa[k] >= 0) return 'edificio'; if (M.agua?.hondo[k]) return 'agua'; if (M.paso[k]) return 'cerro';
    if (C.length && C.some((c) => Cuentas.cuad(c.x - X) + Cuentas.cuad(c.z - Z) < Cuentas.cuad(c.r + 0.5))) return 'campo';
  } const red = libro(P, b), lodo = red.barro > P.t ? P.pisos.get(red.lodo) : null; if (lodo && lodo.mas.some((t) => aTramo(t, x2, z2) < HOJA.lado)) return 'lodo';
  return red.red.some((t) => aTramo(t, x2, z2) < 4 && aTramo(t, (x + x2) / 2, (z + z2) / 2) < 4) ? 'yahay' : '';
}
/** Los tramos derechos que entran desde `p` hasta ese punto: `{ L, no }`. `L`, enteros, hasta donde se pueda · `no`, qué los corta, o ''. */
export function tira(P, b, p, x2, z2, queda) {
  const L = [], l = lejos(p.x, p.z, x2, z2), n = Math.max(1, Math.round(l / HOJA.tramo)); if (l < 4) return { L, no: 'corto' }; const ux = (x2 - p.x) / l, uz = (z2 - p.z) / l;
  for (let k = 0; k < n; k++) { const a = k * HOJA.tramo, c = a + HOJA.tramo, t = { x: p.x + ux * a, z: p.z + uz * a, x2: p.x + ux * c, z2: p.z + uz * c, a: (p.a ?? 0) + c }, no = k >= queda ? 'tramos' : traba(P, b, t.x, t.z, t.x2, t.z2); if (no) return { L, no }; L.push(t); } return { L, no: '' };
}
export const quedan = (P, b) => topeDe(P, b) - libro(P, b).red.length;
/** Lo que saldría de arrastrar de un punto al otro: derecho, y si en el medio hay algo que no se cava, con un codo que lo libre, el más corto; hasta cuatro. Si `L` está vacía, `no` es por qué no se puede. */
export function traza(P, b, x, z, x2, z2) {
  let p = engancha(P, b, x, z, x2, z2), q = quedan(P, b); if (!p) return { L: [], no: 'desde' }; const S = [];
  for (let n = 0; ; n++) {
    const D = tira(P, b, p, x2, z2, q), l = lejos(p.x, p.z, x2, z2), fin = () => ({ L: [...S, ...D.L], no: D.no === 'corto' && S.length ? '' : D.no }); if (!ESQUIVA.has(D.no) || l < 24 || n > 3) return fin(); const ux = (x2 - p.x) / l, uz = (z2 - p.z) / l, u = D.L[D.L.length - 1]; let m = null, w = (u ? lejos(u.x2, u.z2, x2, z2) : l) - 6;
    for (const o of CODO) for (const a of [18, 36, 60, 96]) {
      if (a > l) break; const A = tira(P, b, p, p.x + ux * a - uz * o, p.z + uz * a + ux * o, q); if (A.no) continue; const k = A.L[A.L.length - 1], B = tira(P, b, { x: k.x2, z: k.z2, a: k.a }, x2, z2, q - A.L.length), L = [...A.L, ...B.L], c = L[L.length - 1], v = B.no && B.no !== 'corto' ? lejos(c.x2, c.z2, x2, z2) + L.length * 1.5 : L.length * 0.1 - 1e3; if (v < w) { w = v; m = L; }
    } if (!m) return fin(); S.push(...m); q -= m.length; const c = m[m.length - 1]; if (!q) return { L: S, no: 'tramos' }; if (w < 0) return { L: S, no: '' }; p = { x: c.x2, z: c.z2, a: c.a };
  }
}
/** Los más a mano para cavar ahí: los que juntan o están parados, y a falta de ésos, ninguno. */
export function losQueCavan(P, b, x, z, n = HOJA.van) {
  const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] === T.obr && (P.oficio[i] === JUNTAR || P.oficio[i] === LIBRE) && !P.fuera[i] && !P.flota[i] && !(P.susto[i] > P.t)) L.push(i); }
  const d = (i) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z); return L.sort((i, j) => d(i) - d(j) || i - j).slice(0, n);
}
/** Segundos, más o menos, desde que se manda hasta que corre entero: ir, y después lo que tarde más, cavar o caminarlo. */
export const demora = (P, b, L) => { if (!L.length) return 0; const Q = losQueCavan(P, b, L[0].x, L[0].z), v = F.v[T.obr]; if (!Q.length) return 0; return Math.min(...Q.map((i) => lejos(P.x[i], P.z[i], L[0].x, L[0].z))) / v + Math.max((L.length * HOJA.seg) / Q.length, (L.length * HOJA.tramo) / (v * 1.2)); };
/** Los tramos que se romperían tocando ahí: el más cercano y los que le siguen; vacía si no hay ninguno a mano. */
export function losQueRompe(P, b, x, z) { const L = hechos(P, b), m = L.reduce((w, t) => Math.min(w, aTramo(t, x, z)), 1e9), d = (t) => Cuentas.cuad((t.x + t.x2) / 2 - x) + Cuentas.cuad((t.z + t.z2) / 2 - z); return m > HOJA.mira ? [] : L.sort((s, t) => d(s) - d(t) || s.n - t.n).slice(0, HOJA.rompe); }
/** El trazo a medio cavar que hay en ese punto, o -1. */
export const obraEn = (P, b, x, z) => libro(P, b).red.find((t) => t.va < 1 && aTramo(t, x, z) < 6)?.obra ?? -1;

/* ---------------------------------------------------------------- la red */
const seTocan = (s, t) => aTramo(s, t.x, t.z) < 4 || aTramo(s, t.x2, t.z2) < 4 || aTramo(t, s.x, s.z) < 4 || aTramo(t, s.x2, s.z2) < 4;
/** 4. A cuáles les llega el agua: se sale de los Centros y se sigue por los hechos que nadie tapó. Los que cambiaron se prenden o se apagan. */
function corre(P, b) {
  const X = P.propio[b], L = X.red.filter((t) => t.va >= 1 && !t.tapado), si = new Set(), C = centros(P, b), Q = L.filter((t) => C.some((e) => aTramo(t, P.x[e], P.z[e]) < F.radio[T.centro] + 7)); for (const t of Q) si.add(t);
  while (Q.length) { const s = Q.pop(); for (const t of L) if (!si.has(t) && seTocan(s, t)) { si.add(t); Q.push(t); } }
  for (const t of X.red) { const va = si.has(t) ? 1 : 0; if (t.va >= 1 && t.corre !== va) { t.corre = va; P.apagaPiso(t.piso, !va); } }
}
function termina(P, b, t) {
  t.va = 1; t.corre = 1; t.piso = P.tiende(b, { que: 'canal', celdas: franja(P, t.x, t.z, t.x2, t.z2, HOJA.ancho).filter((k) => !P.mapa.paso[k] && P.ocupa[k] < 0), apura: HOJA.corre, conviene: true, nadie: true, x: t.x, z: t.z, x2: t.x2, z2: t.z2, ancho: HOJA.ancho }); P.propio[b].cavo++; corre(P, b);
  if (!P.propio[b].red.some((o) => o.obra === t.obra && o.va < 1)) P.di(b, 'canal', b, t.x2, t.z2);
}
/** 1. Cavan caminando al lado de la punta, de los dos lados. */
function cava(P, i) {
  const b = P.bando[i], t = libro(P, b).red.find((q) => q.obra === P.tarea[i] && q.va < 1); if (!t) return false; const x = t.x + (t.x2 - t.x) * t.va, z = t.z + (t.z2 - t.z) * t.va, ux = (t.x2 - t.x) / HOJA.tramo, uz = (t.z2 - t.z) / HOJA.tramo, o = (i & 1 ? 1 : -1) * (HOJA.ancho / 2 + 0.6), a = (i & 2 ? 2 : 0) + 0.5;
  let px = x + ux * a - uz * o, pz = z + uz * a + ux * o; if (!P.pisa(0, P.nav.celdaDe(px, pz))) { px = x; pz = z; } P.lx[i] = px; P.lz[i] = pz; const d = lejos(P.x[i], P.z[i], px, pz); if (d > 1.6) camina(P, i, px, pz); else mira2(P, i, x, z);
  if (d < 6) { golpea(P, i, x, z); t.va += DT / HOJA.seg; if (t.va >= 1 - 1e-6) termina(P, b, t); } return true;
}

/** 1. La marca que pasó un minuto sin nadie se borra, y devuelve lo que no se cavó. */
function borra(P, b) {
  const X = P.propio[b], L = X.red.filter((t) => t.va < 1); if (!L.length) return; const Q = new Set(); for (let a = 0; a < P.cuantas[b]; a++) { const n = cavaEn(P, P.lista[b][a]); if (n >= 0) Q.add(n); } for (const t of L) if (Q.has(t.obra)) t.vio = P.t;
  const V = L.filter((t) => P.t - t.vio >= HOJA.vence); if (!V.length) return; X.red = X.red.filter((t) => !V.includes(t)); P.eco[b].r.h += V.reduce((v, t) => v + (1 - t.va) * HOJA.h, 0); P.di(b, 'borra', b, V[0].x, V[0].z);
}

/* ---------------------------------------------------------------- los dos verbos */
const canal = { lleva: 'Ipl', circulo: 1, haz(P, b, o, deveras) {
  const { L, no } = traza(P, b, o.x, o.z, o.x2, o.z2); if (!L.length) { if (no === 'tramos') P.noDatos = { n: topeDe(P, b) }; return no; } const $ = { c: 0, h: L.length * HOJA.h, l: 0 }, f = falta(P, b, $); if (f) { P.noDatos = { faltan: Math.ceil($.h - P.eco[b].r.h) }; return f; }
  const Q = losQueCavan(P, b, L[0].x, L[0].z); if (!Q.length) return 'sinbrazos'; if (!deveras) return ''; P.paga(b, $); const X = abreLibro(P, b), obra = X.obras++ % 32000; for (const t of L) X.red.push({ n: ++X.n, ...t, obra, vio: P.t, va: 0, piso: 0, corre: 0, pisa: 0, tapado: 0, suelta: 0 });
  P.di(1 - b, 'marca', b, L[0].x2, L[0].z2); for (const i of Q) P.tomaFaena(i, obra, L[0].x, L[0].z); return '';
} };
/** Los que se mandan a mano a seguir un trazo a medio hacer: el que se quedó sin nadie no se paga de nuevo. */
const sigue = { lleva: 'ip', haz(P, b, { ids, x, z }, deveras) {
  const obra = obraEn(P, b, x, z), Q = ids.filter((i) => P.tipo[i] === T.obr && cavaEn(P, i) !== obra); if (obra < 0 || !Q.length) return 'nada'; const n = HOJA.cavan - cavan(P, b, obra).length; if (n <= 0) return 'brazos'; if (deveras) for (const i of Q.slice(0, n)) P.tomaFaena(i, obra, x, z); return '';
} };
/** 3. La compuerta. */
const abre = { lleva: 'p', tregua: 1, haz(P, b, { x, z }, deveras) {
  const Y = libro(P, b); if (P.t < Y.barro) { P.noEn = Y.barro - P.t; return 'espera'; } const L = losQueRompe(P, b, x, z); if (!L.length) return Y.red.some((t) => t.va >= 1) ? 'sincanal' : 'niuno'; if (!deveras) return ''; const X = P.propio[b], K = new Set(), mx = (L[0].x + L[0].x2) / 2, mz = (L[0].z + L[0].z2) / 2;
  for (const t of L) { P.destiende(t.piso); for (const k of franja(P, t.x, t.z, t.x2, t.z2, 2 * HOJA.lado)) if (!P.mapa.agua?.hondo[k]) K.add(k); } X.red = X.red.filter((t) => !L.includes(t)); X.barro = P.t + HOJA.barro; X.abrio++;
  X.lodo = P.tiende(b, { que: 'barro', celdas: [...K].sort((p, q) => p - q), frena: HOJA.frena, hasta: X.barro, x: mx, z: mz, ancho: 2 * HOJA.lado, mas: L.map((t) => ({ x: t.x, z: t.z, x2: t.x2, z2: t.z2 })) }); corre(P, b); P.ponMal(b, 'compuerta', X.barro, mx, mz); return '';
} };

/* ---------------------------------------------------------------- para las dos computadoras */
/** `sobra`: la chatarra que tiene que quedarle después de marcar · `desde`, hasta qué hora no cava (con agua en el mapa, primero cruza: hasta que tiene un pueblo del otro lado, o hasta `conMar`), y `basta`, con cuántos tramos le alcanza · `cada`: segundos entre un intento y otro, y `espera`, los que deja pasar si corrieron al que cavaba · `llega`: a cuántos metros de un pueblo termina el canal, y `ajeno`, si es del otro · `frente`, cuánto más cerca de una casa que de la otra puede quedar ese pueblo · `lejos`, a cuántos metros de la punta no puede haber del otro · `medio`, de a cuántos tramos como poco · `vale`: cuánto del otro tiene que haber en la franja para abrir, y `tira`, a cuántos metros cuenta la gente propia · `junto`, hasta cuántos metros del grueso moja el Jiaolong, y `corre`, si el que moja se está yendo · `flojo`, con qué parte de la vida se queda más atrás · `otro`, segundos hasta que pide uno nuevo si se lo rompieron · `corta`, desde cuántos tramos conviene mandar a taparlo */
const IA = Object.freeze({ desde: 240, conMar: 600, sobra: 20, basta: 40, cada: 6, espera: 45, llega: 15, ajeno: 45, frente: 130, lejos: 70, vale: 300, tira: 48, corre: 60, junto: 42, flojo: 0.4, otro: 180, corta: 6, medio: 4 });
/** Por dónde seguir para llegar a ese punto cavando lo menos posible, desde un Centro o desde la punta de un tramo. El viaje entero, desde el Centro, no puede ser mucho más largo que ir derecho: un canal que da un rodeo no lo toma nadie. El arrastre, `{ x, z, L }`, o null. */
function camino(P, b, x, z, antes) {
  const B = P.mapa.bases[b], w = 1.5 * lejos(B.x, B.z, x, z) - 12, S = [...centros(P, b).map((e) => ({ x: P.x[e], z: P.z[e], a: 0 })), ...libro(P, b).red.map((t) => ({ x: t.x2, z: t.z2, a: t.a }))].map((s) => ({ ...s, l: lejos(s.x, s.z, x, z) })).filter((s) => s.l > antes + 9).sort((s, t) => s.l - t.l).slice(0, 4); let m = null;
  for (const s of S) { const { L } = traza(P, b, s.x, s.z, x - ((x - s.x) / s.l) * antes, z - ((z - s.z) / s.l) * antes); if (L.length < 2 || (m && L.length >= m.L.length)) continue; const u = L[L.length - 1]; if (u.a + lejos(u.x2, u.z2, x, z) * HOJA.corre < w) m = { x: s.x, z: s.z, L }; } return m;
}
/** En un mapa con agua, la chatarra y los brazos del arranque son para el Astillero y para cruzar: gastados en otra cosa, el pueblo de enfrente se lo quedaba el otro (29 de 40 contra 10). */
const cruzando = (E) => E.mar !== null && E.P.t < IA.conMar && ![...E.lejanas].some((p) => E.P.bando[p] === E.bando);
/** ¿Ya hay canal hasta ahí? */
const llega = (P, b, x, z, antes) => libro(P, b).red.some((t) => aTramo(t, x, z) < antes + 8);
/** Abre si en la franja hay bastante del otro y su gente lo tiene a tiro, o si se está yendo y la corren por ahí. */
function compuerta(E) {
  const { P, bando: b } = E, o = 1 - b, H = hechos(P, b); if (!H.length || enTregua(P) || P.t < libro(P, b).barro) return; let m = null, w = IA.vale;
  for (const t of H) { const x = (t.x + t.x2) / 2, z = (t.z + t.z2) / 2, v = P.pesa(o, x, z, 18); if (v <= w || P.pesa(b, x, z, IA.tira) + E.muro(b, x, z, 45) < 0.4 * v) continue; w = v; m = { x, z }; } if (!m) return; const L = losQueRompe(P, b, m.x, m.z).sort((s, t) => s.n - t.n); if (P.orden(b, { q: 'propio', v: 'abre', ...m })) E.suyo.roto = { x: L[0].x, z: L[0].z, x2: L[L.length - 1].x2, z2: L[L.length - 1].z2 };
}
/** ¿Se puede cavar ahí sin que los corran? */
const tranquilo = (P, b, x, z, r) => P.pesa(1 - b, x, z, r) <= 0.5 * P.pesa(b, x, z, 40);
/** Una vez por segundo. El canal va a donde está la guerra, cuando ya está el Cuartel: a los pueblos que quedan a mitad de camino de las dos casas, el más cerca primero, sean de quien sean, que es por donde anda la tropa (se contaron los metros de seis partidas); al que es del otro, hasta un poco antes, y si hay peligro, hasta donde se pueda. Al pueblo de la casa no: está a la vuelta. Al que cava con el otro encima lo manda a juntar: asustado no cava, y si se queda lo matan; y por un rato no vuelve nadie. */
function gesto(E) {
  const { P, bando: b } = E, X = libro(P, b), Y = E.suyo, h = P.eco[b].r.h, manda = (c) => P.orden(b, { q: 'propio', v: 'canal', x: c.x, z: c.z, x2: c.x2, z2: c.z2 }); compuerta(E);
  const F_ = [...new Set(X.red.filter((t) => t.va < 1).map((t) => t.obra))].map((q) => X.red.find((t) => t.obra === q && t.va < 1)); for (const t of F_) for (const i of cavan(P, b, t.obra)) if (!tranquilo(P, b, t.x, t.z, 60) || !tranquilo(P, b, P.x[i], P.z[i], 60)) { const campo = P.campoDe_[i] >= 0 ? P.campoDe_[i] : P.mejorCampo(b, E.B.x, E.B.z, null); P.orden(b, campo >= 0 ? { q: 'juntar', ids: [i], campo } : { q: 'parar', ids: [i] }); Y.canal = P.t + IA.espera; }
  if (E.alarma || P.t < (Y.canal ?? 0)) return; Y.canal = P.t + IA.cada; const falta = F_.find((t) => tranquilo(P, b, t.x, t.z, 80));
  if (falta) { if (!cavan(P, b, falta.obra).length) { const L = losQueCavan(P, b, falta.x, falta.z); if (L.length) P.orden(b, { q: 'propio', v: 'sigue', ids: L, x: (falta.x + falta.x2) / 2, z: (falta.z + falta.z2) / 2 }); } return; }
  if (Y.roto && P.t > X.barro) { const c = Y.roto; if (!tranquilo(P, b, c.x2, c.z2, 80) || h < HOJA.rompe * HOJA.h + IA.sobra) return; Y.roto = null; return void manda(c); }
  if (P.t < IA.desde || cruzando(E) || !E.E.cuartel?.length || quedan(P, b) < 2 || X.red.length > IA.basta - 2 || X.barro > P.t) return; const O = P.mapa.bases[1 - b], hasta = (p) => (P.bando[p] === 1 - b ? IA.ajeno : IA.llega), mia = (p) => lejos(P.x[p], P.z[p], E.B.x, E.B.z), al = (p) => Math.abs(mia(p) - lejos(P.x[p], P.z[p], O.x, O.z)) + mia(p) * 0.1;
  const L = P.pueblos.filter((p) => !E.islas.has(p) && al(p) < IA.frente && !llega(P, b, P.x[p], P.z[p], hasta(p))).sort((p, q) => al(p) - al(q));
  for (const p of L) { const c = camino(P, b, P.x[p], P.z[p], hasta(p)); if (!c) continue; let n = Math.min(c.L.length, IA.basta - X.red.length); while (n >= 2 && !tranquilo(P, b, c.L[n - 1].x2, c.L[n - 1].z2, IA.lejos)) n -= 2; if (n < Math.min(c.L.length, IA.medio)) continue; n = Math.min(n, Math.floor((h - IA.sobra) / HOJA.h)); if (n < Math.min(c.L.length, IA.medio)) return; const u = c.L[n - 1]; manda({ x: c.x, z: c.z, x2: u.x2, z2: u.z2 }); return; } Y.canal = P.t + 20;
}
/** ¿Se está yendo de ese punto? */
const seVa = (P, i, x, z) => { const dx = P.x[i] - x, dz = P.z[i] - z, l = Math.sqrt(dx * dx + dz * dz) || 1; return P.vel[i] > 1.5 && (P.sen[i] * dx + P.cos[i] * dz) / l > 0.5; };
/** El Jiaolong va pegado atrás del grueso, y moja lo que los suyos tienen a tiro; al que se escapa lo corre un poco más lejos. Solo no va a ningún lado: aguanta poco, y cada uno sale como medio Tanque. */
function maneja(E, ids) {
  const { P, bando: b } = E, o = 1 - b, M = E.main; if (!M.ids.length) return void E.mandale(ids, E.detras(10)); let m = -1, w = 0;
  for (let a = 0; a < P.cuantas[o]; a++) {
    const i = P.lista[o][a], t = P.tipo[i]; if (F.clase[t] > 1 || F.red[t] === BARCO || P.fuera[i] || !(P.visto[i] > 0) || !F.arma[t]) continue; const d = lejos(P.x[i], P.z[i], M.cx, M.cz), va = seVa(P, i, M.cx, M.cz); if (d > (va ? IA.corre : IA.junto) || E.muro(o, P.x[i], P.z[i], 50) > 0) continue;
    const v = (F.precio[t] * (va ? 2 : 1) * (mojada(P, b, i) ? 0.7 : 1)) / (1 + d / 20); if (v > w && P.pesa(b, P.x[i], P.z[i], 40) > P.pesa(o, P.x[i], P.z[i], 25)) { w = v; m = i; }
  }
  const sanos = ids.filter((i) => P.hp[i] > IA.flojo * P.hpMax[i]), flojos = ids.filter((i) => !sanos.includes(i)); if (flojos.length) E.mandale(flojos, E.detras(35)); if (!sanos.length) return; if (m >= 0) E.mandale(sanos, { q: 'atacar', blanco: m }, 8, 3); else E.mandale(sanos, E.detras(10));
}
/** Uno por ejército, y si se lo rompen, no otro enseguida. */
const cuantas = (E) => { const t = E.P.t; if (E.n.jia) E.suyo.jia = t; return E.n.jia || (!cruzando(E) && t - (E.suyo.jia ?? -1e3) > IA.otro) ? 1 : 0; };

export default congela({
  ...SOLAS.SHD, motivos: ['desde', 'corto', 'borde', 'edificio', 'agua', 'cerro', 'campo', 'lodo', 'yahay', 'tramos', 'sinbrazos', 'brazos', 'sincanal', 'niuno'], hace: { canal, sigue, abre }, faena: cava,
  suyas: { jia: { de: 'fabrica', et: 2 } },
  ia: { ...SOLAS.SHD.ia, gesto, maneja, unica: { k: 'jia', cuantas, desde: 0, parte: 0.15 } },

  /** El Jiaolong: a quién mojó, y a los que tenía al lado. Ni lo que vuela ni los barcos ni los edificios. */
  golpe(P, b, v, g) {
    if (g.bd === b && mojada(P, b, g.e)) v *= HOJA.mas; if (g.de < 0 || P.bando[g.de] !== b || P.tipo[g.de] !== T.jia || P.bando[g.e] !== 1 - b) return v; const m = (P.propio[b].moja ??= new Map()), o = 1 - b, x = P.x[g.e], z = P.z[g.e], h = P.t + HOJA.seca;
    for (let a = 0, L = P.lista[o], n = P.cuantas[o]; a < n; a++) { const i = L[a], t = P.tipo[i]; if (F.clase[t] > 1 || F.red[t] === BARCO || P.fuera[i] || Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z) >= HOJA.cerca * HOJA.cerca) continue; m.set(i, [h, P.gen[i]]); } return v;
  },
  paso(P, b) { const m = P.propio[b].moja; if (m?.size) for (const [i, [h, g]] of m) if (P.t >= h || P.gen[i] !== g || !P.vivo[i]) m.delete(i); else P.frena(i, HOJA.moja); },
  /** 4. Con dos a pie parados encima, ese tramo se tapa a los tres segundos, y se destapa solo a los diez de que se fueron. */
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b]; if (!X.red?.length) return; borra(P, b); const o = 1 - b, C = new Map(), antes = X.red.some((t) => t.tapado); if (P.enPiso.size) for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.clase[P.tipo[i]] || P.fuera[i] || P.flota[i] || P.encima[i] || !quieta(P, i)) continue; for (const id of P.enPiso.get(P.nav.celdaDe(P.x[i], P.z[i])) ?? []) C.set(id, (C.get(id) ?? 0) + 1); }
    for (const t of X.red) { if (t.va < 1) continue; if ((C.get(t.piso) ?? 0) >= HOJA.tapan) { t.suelta = P.t + HOJA.suelta; if (++t.pisa >= HOJA.tapa && !t.tapado) { t.tapado = 1; X.tapo++; if (!antes) for (const q of [b, o]) P.di(q, 'tapan', b, (t.x + t.x2) / 2, (t.z + t.z2) / 2); } } else { t.pisa = 0; if (t.tapado && P.t >= t.suelta) t.tapado = 0; } }
    corre(P, b); if (antes && !X.red.some((t) => t.tapado)) { const t = X.red.find((q) => q.va >= 1) ?? X.red[0]; for (const q of [b, o]) P.di(q, 'libre', b, t.x, t.z); }
  },
  /** Contra él: primero al Jiaolong, que si no, no se va nadie; dos a pie a la mitad del canal, donde no haya quien lo cuide; y mientras dura el barro, por otro lado. */
  trato(P, b) {
    const X = P.propio[b], J = deTipo(P, b, T.jia), Z = {}; if (J.length) Z.primero = J; if (!X.red) return Z; const H = X.red.filter((t) => t.va >= 1 && (t.corre || t.tapado)), W = P.pisos.get(X.lodo);
    if (H.length >= IA.corta) { const B = P.mapa.bases[b], q = H.map((t) => ({ x: (t.x + t.x2) / 2, z: (t.z + t.z2) / 2 })).filter((p) => lejos(p.x, p.z, B.x, B.z) > 75 && !P.armado(b, p.x, p.z, 40))[0]; if (q) Z.manda = [{ ...q, n: HOJA.tapan, con: 'pie', r: 2.5 }]; }
    if (W && P.t < X.barro) { Z.noEntrar = [{ x: W.x, z: W.z, r: 16 }]; Z.estorba = W.mas.map((t) => ({ x: (t.x + t.x2) / 2, z: (t.z + t.z2) / 2, r: HOJA.lado, cuesta: 30, id: -1 })); } return Z;
  },
});
