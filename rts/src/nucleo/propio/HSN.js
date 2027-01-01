/**
 * Alta Mar: le entra plata sola y manda en el agua (`VENTAJA.HSN`, ventajas.js), y además un poder y una unidad. El flete: Cargueros que van y vienen solos entre el Centro y un pueblo propio, y cada punta paga según lo lejos. El Contenedor: de lo que le rompan al lado vuelve un cuarto.
 * Las reglas numeradas son las de plan/facciones/hojas/HSN.md, y sus números están en `HOJA`. El que nunca hace un Carguero ni un Contenedor juega, paso por paso, la partida de la ventaja sola (pruebas/propio/HSN.mjs).
 * `P.propio[b]` nace vacío, y recién con el primer flete, o con lo primero que se cobra, anota: { van, los que tienen ruta: [{ i, g, su generación; p, el pueblo; va, 1 al pueblo, 0 a casa; n, lo que lleva y le pagan al llegar; v, cuántas puntas cobró; huye, 0 no, 1 corre a la punta más cercana, 2 adentro; t, desde cuándo }]
 *   pagos, lo del último minuto: [[hora, cuánto]] · perdio, lo que le asaltaron: [{ p, t, n }], de dos minutos · vuelto: { n, x, z, t }, lo asegurado que falta avisar · carga, seguro, robado: los totales, para el Libro de Fletes }
 */
import { F, T, TIPOS, REC, CURA } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { cercano, deTipo, quieta } from './reglas.js';
import { SUBIDO } from '../obreros.js';
import { enIsla } from '../agua/orilla.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  paga: 4,                                      // 3. lo que cobra en cada punta: esto por (metros ÷ 100)², en línea recta. Medido: con 3,5 ganaba 46 de 100 en El Estrecho, y con 4,5, 75 en la Estepa
  llega: 7, patio: 25, rato: 10, mira: 30,      // a cuántos metros de la pared ya llegó, y a cuántos sale cargado el que recién se manda (los que salen del Centro paran ahí) · 4. los segundos sin nadie cerca para volver a salir, y a cuántos metros mira
  cubre: 30, parte: 0.25, avisa: 2.5,           // el Contenedor: metros, qué parte vuelve, y cada cuántos segundos se dice, junto
  libro: 60, memoria: 120,                      // segundos que se cuentan en «entró en el último minuto», y los que se acuerda de un asalto
});
const lejos = (P, i, x, z) => Math.sqrt(Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z)), esCar = (P, i) => P.tipo[i] === T.car;

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
/** La punta de casa: el Centro terminado más cercano a donde arrancó; -1, no hay ninguno. */
export function casa(P, b) { const B = P.mapa.bases[b]; let m = -1, w = Infinity; for (const e of P.edis[b]) if (F.casa[P.tipo[e]] && P.obra[e] >= 1) { const d = lejos(P, e, B.x, B.z); if (d < w) { w = d; m = e; } } return m; }
/** 3. Lo que paga cada punta de una ruta a ese pueblo, y por minuto, yendo derecho a paso de Carguero. Sin casa, 0. */
export function punta(P, b, p) { const c = casa(P, b); return c < 0 ? 0 : HOJA.paga * Cuentas.cuad(lejos(P, c, P.x[p], P.z[p]) / 100); }
export function porMinuto(P, b, p) { const c = casa(P, b), m = c < 0 ? 0 : lejos(P, c, P.x[p], P.z[p]); return m ? (punta(P, b, p) * 60 * F.v[T.car]) / m : 0; }
/** Los suyos que tienen ruta, y la de uno: la ficha de arriba, o undefined. */
export const enRuta = (P, b) => (P.propio[b].van ?? []).filter((f) => P.vivo[f.i] && P.gen[f.i] === f.g), rutaDe = (P, i) => (P.bando[i] < 2 ? enRuta(P, P.bando[i]).find((f) => f.i === i) : undefined);
/** Todos los Cargueros suyos, también los que están adentro. */
export function cargueros(P, b) { const L = []; for (let a = 0; a < P.cuantas[b]; a++) if (esCar(P, P.lista[b][a])) L.push(P.lista[b][a]); return L; }
/** Lo que le entró solo en el último minuto: lo de siempre y los fletes. */
export const entroSolo = (P, b) => { const c = casa(P, b), V = c < 0 ? null : P.ley[b].ventaja?.entra; return (V ? V.reduce((s, [, n]) => s + n * 60, 0) : 0) + (P.propio[b].pagos ?? []).reduce((s, [t, n]) => s + (P.t - t < HOJA.libro ? n : 0), 0); };
/** Qué se descarga en esa punta: en el pueblo, lo que da; en casa, comida o chatarra, la que menos tenga el que cobra. */
export const queDa = (P, f, b) => (f.va ? P.mapa.pueblos[P.pueblos.indexOf(f.p)]?.da : null) ?? (P.eco[b].r.h < P.eco[b].r.c ? 'h' : 'c');
/** Lo que costó eso, entero. */
function salio(P, b, i) { const k = TIPOS[P.tipo[i]], $ = F.edif[P.tipo[i]] && P.pago[i] ? P.pago[i] : P.cuesta(b, k); if (!$) return null; if (k !== 'aer') return $; const A = P.cuesta(b, 'at'); return { c: $.c + A.c, h: $.h + A.h, l: $.l + A.l }; }

/* ---------------------------------------------------------------- el flete, una vez por segundo */
/** Al lado de `e`, del lado que mira a `o`. */
function puerta(P, e, o) { const dx = P.x[o] - P.x[e], dz = P.z[o] - P.z[e], k = (F.radio[P.tipo[e]] + 3.5) / (Math.max(Math.abs(dx), Math.abs(dz)) || 1); return { x: P.x[e] + dx * k, z: P.z[e] + dz * k }; }
const manda = (P, b, i, e, o) => { P._tropa(b, { q: 'mover', ids: [i], ...puerta(P, e, o) }, { callada: true }); }, llego = (P, i, e) => { const d = P.alBorde(e, P.x[i], P.z[i]); return d < HOJA.llega || (d < 2.5 * HOJA.llega && P.ord[i] === 0 && quieta(P, i)); };
/** Llegó: cobra lo que trae, carga para la otra punta y se da vuelta. */
function cobra(P, b, f, e) {
  const X = P.propio[b]; if (f.n > 0 && !(f.va && P.parado[f.p] & 1)) { P.entra(b, queDa(P, f, b), f.n); f.v++; X.carga = (X.carga ?? 0) + f.n; (X.pagos ??= []).push([P.t, f.n]); P.avisa({ q: 'flete', bando: b, id: f.i, x: P.x[e], z: P.z[e], n: f.n }); } f.n = punta(P, b, f.p); f.va = 1 - f.va;
}
/** Un Carguero, un segundo. Devuelve si sigue en la ruta. */
function sigue(P, b, f, c) {
  const i = f.i; if (!P.vivo[i] || P.gen[i] !== f.g) return false; const adentro = P.oficio[i] === SUBIDO; if (P.bando[f.p] !== b) { if (adentro) P.apea(i, P.x[i], P.z[i]); if (c >= 0) manda(P, b, i, c, f.p); return false; }
  if (f.huye === 2) { if (adentro) { const e = P.tarea[i]; if (P.armado(1 - b, P.x[e], P.z[e], HOJA.mira)) f.t = P.t; if (P.t - f.t < HOJA.rato - 1e-6) return true; const o = e === f.p ? c : f.p, s = o < 0 ? P.mapa.bases[b] : puerta(P, e, o); P.apea(i, s.x, s.z); } f.huye = 0; f.t = P.t; if (c >= 0) manda(P, b, i, f.va ? f.p : c, f.va ? c : f.p); return true; }
  if (!f.huye && P.golpeT[i] > f.t) { f.huye = 1; f.t = P.t; f.a = c >= 0 && P.alBorde(c, P.x[i], P.z[i]) < P.alBorde(f.p, P.x[i], P.z[i]) ? 0 : 1; manda(P, b, i, f.a ? f.p : c, f.a ? (c >= 0 ? c : f.p) : f.p); return true; }
  if (c < 0 && !(f.huye ? f.a : f.va)) return true;   // sin casa, el que volvía espera donde está
  const a = f.huye ? f.a : f.va, e = a ? f.p : c; if (!llego(P, i, e)) { if (P.ord[i] === 0 && quieta(P, i)) manda(P, b, i, e, a ? (c >= 0 ? c : e) : f.p); return true; }
  if (a === f.va) cobra(P, b, f, e); if (f.huye) { f.huye = P.sube(i, e) ? 2 : 0; f.t = P.t; } else if (c >= 0) manda(P, b, i, f.va ? f.p : c, f.va ? c : f.p); return true;
}

/* ---------------------------------------------------------------- la computadora: la partida la juega el general de siempre, y esto es lo que hace de más, una vez por segundo */
/** A ojo, menos `hay`, `con` y `cola`, que salen de probar: con Cargueros antes de Villa se pasaba 42 s después de etapa, y sacándolos en lugar de obreros juntaba lo mismo que sin ellos (medido, 13 partidas y tandas de 16). */
const IA = Object.freeze({
  hay: [0, 3, 5, 5], con: [0, 18, 22, 24], cola: 0,   // por etapa: cuántos quiere, y desde cuántos obreros · los encarga sólo en un Centro que no está haciendo nada
  rinde: 24, muda: 1.4,                               // cuánto por minuto tiene que dejar la mejor ruta para encargar otro (un obrero anda por ahí) · y cuántas veces mejor tiene que ser para mudar al que ya anda
  pierde: 45, peligro: 60,                            // cuánto le baja a una ruta cada Carguero que ahí perdió · a cuántos metros mira si en el camino hay más de ellos
  medio: 40, vale: 2,                                 // contra ella: a cuántos metros de las dos puntas ya está a mitad de camino, y cuánto vale cazarlo
  atras: 20, baja: 0.45, vuelve: 0.85,                // el Contenedor: metros atrás del grueso, con qué parte de la vida se va a componer, y con cuánta vuelve
});
/** Lo que le deja por minuto una ruta a ese pueblo: lo que paga, menos lo que ahí perdió en los últimos dos minutos. */
export const deja = (P, b, p) => porMinuto(P, b, p) - (P.propio[b].perdio ?? []).reduce((s, q) => s + (q.p === p ? IA.pierde + q.n / 2 : 0), 0);
/** El medio de una ruta. */
const medio = (P, b, p) => { const c = casa(P, b); return { x: (P.x[c] + P.x[p]) / 2, z: (P.z[c] + P.z[p]) / 2 }; };
/** ¿Hay más de ellos que nuestros en el medio de ese camino o en el pueblo? */
const fea = (P, b, p) => { const m = medio(P, b, p); return [[m.x, m.z], [P.x[p], P.z[p]]].some(([x, z]) => P.pesa(1 - b, x, z, IA.peligro) > 1.2 * P.pesa(b, x, z, IA.peligro) + 60); };
function gesto(E) {
  const P = E.P, b = E.bando, S = P.eco[b], c = casa(P, b); if (c < 0) return; const mios = P.pueblos.filter((p) => P.bando[p] === b && !(P.parado[p] & 1) && !enIsla(P, p)); if (!mios.length) return;
  const L = cargueros(P, b), van = enRuta(P, b), sirve = mios.filter((p) => deja(P, b, p) > 0 && !fea(P, b, p)).sort((p, q) => deja(P, b, q) - deja(P, b, p) || p - q);
  /* al que no tiene ruta, la mejor; y al que anda en una bastante peor, también */
  const mejor = sirve.length ? deja(P, b, sirve[0]) : 0, libres = L.filter((i) => { const f = van.find((f) => f.i === i); return P.oficio[i] !== SUBIDO && (!f || (!f.huye && f.p !== sirve[0] && mejor > IA.muda * deja(P, b, f.p))); }); if (libres.length && sirve.length) P.orden(b, { q: 'propio', v: 'flete', ids: libres, blanco: sirve[0] });
  /* otro Carguero */
  const haciendo = P.edis[b].reduce((s, e) => s + P.cola[e].filter((q) => q.k === 'car').length, 0), tope = E.W.length >= IA.con[S.et - 1] ? IA.hay[S.et - 1] : 0;
  if (mejor >= IA.rinde && L.length + haciendo < tope && !E.alarma && S.r.h >= P.cuesta(b, 'car').h && !haciendo) { const e = P.edis[b].filter((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1 && P.cola[e].length <= IA.cola && !P.cola[e].some((q) => q.k === 'etapa')).sort((p, q) => P.cola[p].length - P.cola[q].length || p - q)[0]; if (e !== undefined && P.orden(b, { q: 'producir', edif: e, k: 'car' })) E.gE += P.cuesta(b, 'car').h; }
}
/** Dónde se compone: el Centro o el pueblo nuestro que tenga más a mano, sin enemigos encima. */
const taller = (E, i) => { const P = E.P, b = E.bando; let m = -1, md = 1e9; for (const e of P.edis[b]) { const t = P.tipo[e]; if ((t !== T.centro && t !== T.pueblo) || P.obra[e] < 1 || enIsla(P, e)) continue; const d = Cuentas.cuad(P.x[e] - P.x[i]) + Cuentas.cuad(P.z[e] - P.z[i]); if (d < md && P.pesa(1 - b, P.x[e], P.z[e], IA.peligro) < 60) { m = e; md = d; } } return { e: m, d: md }; };
/** El Contenedor, atrás del grueso y al medio. Al que le dieron mucho, a componerse y de vuelta: uno roto no asegura nada. */
const maneja = (E, ids) => {
  const P = E.P, van = []; for (const i of ids) { const v = P.hp[i] / P.hpMax[i], s = v < IA.vuelve ? taller(E, i) : null; if (s && s.e >= 0 && (v < IA.baja || s.d < Cuentas.cuad(CURA.cerca - 8))) E.mandale([i], { q: 'mover', ...E.puerta(P.tipo[s.e], P.x[s.e], P.z[s.e]) }); else van.push(i); }
  E.mandale(van, { q: 'mover', ...E.detras(IA.atras) });
};

export default congela({
  ...SOLAS.HSN, motivos: ['cargueros', 'ajeno', 'sincasa', 'nocruza', 'yava'],
  suyas: { ctn: { de: 'fabrica', et: 2 }, car: { de: 'centro', et: 1, tope: [2, 3, 5, 5] } },
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b]; if (X.van?.length) { const c = casa(P, b), antes = new Set(X.van.map((f) => f.p)); X.van = X.van.filter((f) => sigue(P, b, f, c)); for (const p of antes) if (P.bando[p] !== b) P.di(b, 'sinpuerto', b, P.x[p], P.z[p]); }
    if (X.pagos?.length && P.t - X.pagos[0][0] >= HOJA.libro) X.pagos = X.pagos.filter(([t]) => P.t - t < HOJA.libro); if (X.perdio?.length && P.t - X.perdio[0].t >= HOJA.memoria) X.perdio = X.perdio.filter((q) => P.t - q.t < HOJA.memoria);
    const V = X.vuelto; if (V?.n && P.t - V.t >= HOJA.avisa) { P.di(b, 'seguro', b, V.x, V.z, { n: Math.round(V.n) }); V.n = 0; }
  },
  /** 5 y la regla del Contenedor: el que rompe un Carguero cargado se lleva la carga, y de lo que rompen al lado de un Contenedor vuelve un cuarto. */
  cayo(P, b, id, por, bd) {
    if (P.bando[id] !== b || P.tipo[id] === T.pueblo) return false; const X = P.propio[b], t = P.tipo[id], x = P.x[id], z = P.z[id], f = t === T.car && X.van?.find((q) => q.i === id && q.g === P.gen[id]);
    if (f) { X.van = X.van.filter((q) => q !== f); if (bd === 1 - b && f.n > 0) { const n = Math.round(P.entra(bd, queDa(P, f, bd), f.n)); X.robado = (X.robado ?? 0) + f.n; (X.perdio ??= []).push({ p: f.p, t: P.t, n: f.n }); P.di(b, 'asaltado', b, x, z, { n: Math.round(f.n) }); P.di(bd, 'botin', b, x, z, { n }); } }
    if (bd !== 1 - b || t === T.ctn || cercano(P, b, T.ctn, x, z, HOJA.cubre) < 0) return false; const $ = salio(P, b, id); if (!$) return false; let n = 0; for (const r of REC) { const q = $[r] * HOJA.parte; P.eco[b].r[r] += q; n += q; }   // es plata que vuelve: no se cuenta como juntada
    if (n > 0) { X.seguro = (X.seguro ?? 0) + n; const V = (X.vuelto ??= { n: 0, x, z, t: 0 }); if (!V.n) V.t = P.t; V.n += n; V.x = x; V.z = z; P.avisa({ q: 'seguro', bando: b, x, z, n }); } return false;
  },
  /** 2. El que recibe otra orden deja la ruta. */
  hecho(P, b, o) { const X = P.propio[b]; if (X.van?.length && o.ids?.length) { const no = new Set(o.ids); if (X.van.some((f) => no.has(f.i))) X.van = X.van.filter((f) => !no.has(f.i)); } },
  hace: {
    /** 1 y 2. Esos Cargueros, a ese pueblo. Sin elegir ninguno, van los que no tienen ruta. */
    flete: { lleva: 'Ib', haz(P, b, o, deveras) {
      const X = P.propio[b], p = o.blanco, todos = cargueros(P, b); if (P.tipo[p] !== T.pueblo || P.bando[p] !== b) return 'ajeno'; if (!todos.length) return 'cargueros'; const con = new Map(enRuta(P, b).map((f) => [f.i, f.p])), E = (o.ids ?? []).filter((i) => esCar(P, i)), L = E.length ? E : todos.filter((i) => !con.has(i)); if (!L.length) return 'quienes';
      const c = casa(P, b); if (c < 0) return 'sincasa'; if (enIsla(P, p)) return 'nocruza'; const van = L.filter((i) => con.get(i) !== p && P.oficio[i] !== SUBIDO); if (!van.length) return 'yava'; if (!deveras) return '';
      X.van = enRuta(P, b).filter((f) => !van.includes(f.i)); for (const i of van) {   // el que está en una punta sale cargado; el que está en el medio va vacío a la más cercana
        const dc = P.alBorde(c, P.x[i], P.z[i]), dp = P.alBorde(p, P.x[i], P.z[i]), en = Math.min(dc, dp) < HOJA.patio, f = { i, g: P.gen[i], p, va: dc < dp ? 0 : 1, n: 0, v: 0, huye: 0, a: 0, t: P.t }; if (en) { f.va = 1 - f.va; f.n = punta(P, b, p); } X.van.push(f); manda(P, b, i, f.va ? p : c, f.va ? c : p);
      } X.van.sort((q, w) => q.i - w.i); return '';
    } },
  },

  ia: { ...SOLAS.HSN.ia, gesto, maneja, unica: { k: 'ctn', cuantas: 1, desde: 0, parte: 0.19 } },   // cuando el ejército pasa de 1.500: la hoja
  /** Los que van cargados y lejos de las dos puntas. */
  flanco(P, b) { const c = casa(P, b), L = []; for (const f of enRuta(P, b)) { const i = f.i; if (f.n > 0 && !P.fuera[i] && !P.flota[i] && P.alBorde(f.p, P.x[i], P.z[i]) > IA.medio && (c < 0 || P.alBorde(c, P.x[i], P.z[i]) > IA.medio)) L.push({ x: P.x[i], z: P.z[i], id: i, vale: IA.vale }); } return L; },
  /** En la pelea, primero al Contenedor: lo que se rompa después ya no se paga. */
  trato(P, b) { return { ...COMUN.trato(P, b), primero: deTipo(P, b, T.ctn) }; },
});
