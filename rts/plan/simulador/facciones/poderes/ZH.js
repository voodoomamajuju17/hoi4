/**
 * El Shogunato: le prestan todo, y siempre está debiendo. Tres Casas: Sakaguchi presta obreros y se le paga con lo juntado; Kanemura, máquinas, y se le paga rompiendo; Akabane, soldados, y se le paga con un pueblo.
 * Las reglas numeradas están en plan/facciones/FACCIONES.md, hoja ZJP; acá van en el mismo orden y con sus números en `HOJA`.
 *
 * `P.propio[b]`: { sak, kan, aka }, el libro de cada Casa: `pide`, lo que se debe · `van`, lo que va · `vence`, a qué hora; 0, no se debe nada · `para`, hasta qué hora está cobrando; 0, no cobra · `cierra`, desde qué hora vuelve a prestar
 * `veces`, cuántas prestó · `cumplio` y `fallo`, cómo terminaron · `modo`, con qué se le paga a Akabane · `dicho`, el último aviso que se dio de esa vela.
 * De cada unidad: `marca`, la Casa que la dio, de 1 a 3, y no se le va más; 0, es suya de siempre · `vence`, la hora en que vencía lo que se debe por ella; 0, está pagada · `lazo`, en el cobro, a qué tiene que volver el obrero.
 */
import { F, T } from '../../../../src/nucleo/datos.js';
import { COMUN, congela } from '../../../../src/nucleo/propio/comun.js';
import { tomaPor } from '../../../../src/nucleo/propio/reglas.js';
import * as Cuentas from '../../../../src/nucleo/cuentas.js';

const de = (...L) => Object.freeze(L);
export const HOJA = Object.freeze({
  caja: Object.freeze({ c: 50 / 330, h: 80 / 330 }), cobro: 25, cierra: 150, descansa: 150, avisa: de(30, 10), chatarra: 1 / 4, da: 0.5,                        // `caja`: qué parte de la de siempre; con la de siempre, 50 y 80
  sak: Object.freeze({ desde: 0, seg: 120, gente: de('obr', 'obr', 'obr', 'obr'), pide: 320, sube: 40, tope: 560 }),
  kan: Object.freeze({ desde: 240, seg: 150, cuanto: 1.3, floja: 0.5, gente: de(null, de('exp'), de('exp', 'exp'), de('tan'), de('tan', 'art')) }),   // `cuanto`: el tornillo, cuántas veces su valor hay que romper, a la decena · `gente`, por etapa
  aka: Object.freeze({ desde: 150, seg: de(90, 180), gente: de(de('fus'), de('fus', 'fus', 'at')) }),                        // con pueblos vacíos, y después
});
export const CASAS = de('sak', 'kan', 'aka');
const VACIO = 0, AJENO = 1, SIGUE = 20000, NO_TIENE = new Set(['fabrica', 'pista', 'tan', 'art', 'nav', 'serie']), BES = de('bes'), CORRE = de('c', 'h', 'c', 'h');   // `modo` de Akabane · con esto más, `lazo` es un edificio a medio levantar

/* ---------------------------------------------------------------- preguntas, para la ley y para la pantalla */
/** La puerta de donde salen: su Centro en pie, el más cercano a donde empezó; -1, si no queda ninguno. */
export function puerta(P, b) { const B = P.mapa.bases[b]; let m = -1, md = Infinity; for (const e of P.edis[b]) if (F.casa[P.tipo[e]] && P.obra[e] >= 1) { const d = Cuentas.cuad(P.x[e] - B.x) + Cuentas.cuad(P.z[e] - B.z); if (d < md) { md = d; m = e; } } return m; }
const seToma = (P, p) => !(P.parado[p] & 6);
/** Una barcaza de Alta Mar que ya echó el ancla: para Akabane vale como un pueblo. */
const anclada = (P, i) => P.tipo[i] === T.bar && P.vence[i] > 0 && P.t >= P.vence[i];
/** Con qué se le puede pagar ahora a Akabane: con un pueblo vacío, con uno ajeno, o `-1`, con nada. */
export function pueblo(P, b) {
  if (P.pueblos.some((p) => P.bando[p] === 2 && seToma(P, p))) return VACIO; if (P.pueblos.some((p) => P.bando[p] === 1 - b && seToma(P, p))) return AJENO;
  for (let a = 0; a < P.cuantas[1 - b]; a++) if (anclada(P, P.lista[1 - b][a])) return AJENO; return -1;
}
/** Lo que prestaría hoy esa Casa: `{ gente, pide, seg, modo }`, o `null`. */
export function presta(P, b, k) {
  if (k === 'sak') { const A = HOJA.sak; return { gente: A.gente, pide: Math.min(A.tope, A.pide + A.sube * P.propio[b].sak.veces), seg: A.seg, modo: 0 }; }
  if (k === 'kan') { const gente = HOJA.kan.gente[P.eco[b].et]; let v = 0; for (const u of gente) v += F.precio[T[u]]; return { gente, pide: 10 * Math.round((v * HOJA.kan.cuanto) / 10), seg: HOJA.kan.seg, modo: 0 }; }
  const modo = pueblo(P, b); return modo < 0 ? null : { gente: HOJA.aka.gente[modo], pide: 1, seg: HOJA.aka.seg[modo], modo };
}
/** Los que dio esa Casa alguna vez, en orden. `debe`: sólo los que todavía se deben. */
export function suyos(P, b, k, debe = false) { const L = [], m = CASAS.indexOf(k) + 1; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.marca[i] === m && (!debe || P.vence[i] > 0)) L.push(i); } return L; }
/** Lo que vale para Kanemura romper eso: lo que cuesta; obreros y cargueros, la mitad; lo que se está levantando, la parte que ya está. */
const cuenta = (P, i) => { const t = P.tipo[i]; return F.precio[t] * (t === T.obr || t === T.car ? HOJA.kan.floja : F.edif[t] ? P.obra[i] : 1); };
/** ¿Se está yendo a casa porque vinieron a cobrar? */
export const enCobro = (P, b, i) => P.marca[i] > 0 && P.vence[i] > 0 && P.propio[b][CASAS[P.marca[i] - 1]].para > P.t;
export const enCaja = (P, b) => { const r = P.eco[b].r; return Math.floor(r.c + r.h + r.l + 1e-6); };
export const sinNadie = (P, b) => { for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T.obr) return false; return true; };
/** Dónde está esa gente: el que está más cerca del medio de todos. El medio solo, con unos acá y otros allá, es un lugar vacío. */
const medio = (P, b, L) => { if (!L.length) return P.mapa.bases[b]; let x = 0, z = 0; for (const i of L) { x += P.x[i] / L.length; z += P.z[i] / L.length; } let m = L[0], w = Infinity; for (const i of L) { const d = Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z); if (d < w) { w = d; m = i; } } return { x: P.x[m], z: P.z[m] }; };

/* ---------------------------------------------------------------- lo que pasa con una deuda */
/** Salen por la puerta del Centro y van a lo suyo: los obreros, a juntar; los demás, unos pasos adelante, o al punto de reunión del Cuartel. */
function llegan(P, b, k, { gente, pide, seg, modo }, e) {
  const X = P.propio[b][k], B = P.mapa.bases[b], s = B.x < 0 ? 1 : -1, ids = P.creaTodos(b, gente, P.x[e] + s * 12.5, P.z[e], (s * Math.PI) / 2); if (!ids) return false;
  const S = P.eco[b]; for (const u of gente) S.hechas[u] = (S.hechas[u] ?? 0) + 1;
  X.veces++; X.pide = pide; X.van = 0; X.vence = Math.floor(P.t) + seg; X.modo = modo; X.para = X.cierra = X.dicho = 0; ids.forEach((i) => { P.marca[i] = CASAS.indexOf(k) + 1; P.vence[i] = X.vence; });
  if (k === 'sak') { const j = P.reune[e]?.campo ?? -1; ids.forEach((i, n) => { const q = j >= 0 ? j : P.mejorCampo(b, P.x[i], P.z[i], CORRE[n % 4]); P.aJuntar(i, q); }); } else { const c = P.edis[b].find((q) => P.tipo[q] === T.cuartel && P.obra[q] >= 1 && P.reune[q]), r = c === undefined ? { x: P.x[e] + s * 30, z: P.z[e] } : P.reune[c]; P._tropa(b, { q: 'avanzar', ids, x: r.x, z: r.z }, { callada: true }); }
  P.di(2, `presta${k}`, b, P.x[e], P.z[e], { n: ids.length, pide }); return true;
}
/** 5. Cumplió: lo prestado es suyo, y queda entero. */
function salda(P, b, k) { const X = P.propio[b][k]; for (const i of suyos(P, b, k, true)) { P.vence[i] = 0; P.hp[i] = P.hpMax[i]; } X.van = X.pide; X.vence = 0; X.cumplio++; X.cierra = P.t + HOJA.descansa; const e = puerta(P, b), B = e < 0 ? P.mapa.bases[b] : { x: P.x[e], z: P.z[e] }; P.di(2, `salda${k}`, b, B.x, B.z); }
/** 6. No cumplió: todo lo que dio esa Casa deja de tirar y se vuelve caminando. Si no le queda nadie no hay a quién ver irse: cierra y listo. */
function cobra(P, b, k) {
  const X = P.propio[b][k], L = suyos(P, b, k, true), { x, z } = medio(P, b, L), e = puerta(P, b); X.vence = 0; X.fallo++; if (!L.length) { X.cierra = P.t + HOJA.cierra; return; } X.para = P.t + HOJA.cobro; for (const i of L) P.mudo[i] = 1;
  for (const i of L) if (P.tipo[i] === T.obr) { const o = P.oficio[i] === 2 ? P.tarea[i] : P.oficio[i] === 3 && P.ofi0[i] === 2 ? P.tarea0[i] : -1; P.lazo[i] = o >= 0 ? SIGUE + o : P.campoDe_[i]; }
  if (e >= 0) { const s = P.mapa.bases[b].x < 0 ? 1 : -1; P._tropa(b, { q: 'mover', ids: L, x: P.x[e] + s * 16, z: P.z[e] }, { callada: true }); } P.ponMal(b, `cobra${k}`, X.para, x, z);
}
/** Terminó de cobrar: se lleva lo que se debía, y lo pagado vuelve a hacer caso; el obrero, además, a lo que estaba haciendo. */
function seLleva(P, b, k) {
  const X = P.propio[b][k], van = suyos(P, b, k, true), e = puerta(P, b); X.para = 0; X.cierra = P.t + HOJA.cierra; for (const i of van) P.saca(i); const L = suyos(P, b, k), armados = L.filter((i) => P.tipo[i] !== T.obr); if (armados.length) P._tropa(b, { q: 'parar', ids: armados });
  for (const i of L) if (P.tipo[i] === T.obr) { const o = P.lazo[i], q = o - SIGUE; P.lazo[i] = -1; if (!(q >= 0 && P.vivo[q] && P.bando[q] === b && P.gen[q] === P.genTarea[i] && P.obra[q] < 1 && P._hace(b, { q: 'ayudar', ids: [i], blanco: q }) === '')) P.aJuntar(i, q >= 0 ? -1 : o); }
  if (!van.length && !L.length) return; if (armados.length) { const M = medio(P, b, armados); P.di(2, `deja${k}`, b, M.x, M.z, { n: armados.length }); return; } const B = e < 0 ? P.mapa.bases[b] : { x: P.x[e], z: P.z[e] }; P.di(2, `lleva${k}`, b, B.x, B.z, { n: van.length });
}

/* ---------------------------------------------------------------- la computadora */
const IA = Object.freeze({ obreros: 26, anda: 270, lugar: 6, cerca: 200, sobra: 1.3, viaje: 40 });   // cuántos obreros quiere · metros que se caminan en un minuto · lugares que tiene que haber de más · a cuántos metros y cuántas veces la deuda, para pedirle a Kanemura · segundos que tarda el otro en llegar
const van = (E, i) => { const Y = E.suyo.toma; return !!Y && Y.ids.some((q, n) => q === i && Y.gen[n] === E.P.gen[i]); };
const lejos = (P, i, x, z) => Math.sqrt(Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z));
/** Lo que se puede romper a menos de `r` metros de un lugar, como lo cuenta Kanemura. Los Centros no: eso no se voltea en dos minutos. */
function rompible(P, o, x, z, r) { let v = 0; for (const L of [P.lista[o].subarray(0, P.cuantas[o]), P.edis[o]]) for (const i of L) { const t = P.tipo[i]; if (P.vivo[i] && !F.casa[t] && t !== T.pueblo && lejos(P, i, x, z) < r) v += cuenta(P, i); } return v; }
/** ¿Esa deuda llega a pagarse, a como viene? Pasada la mitad, tiene que ir por la mitad. */
function llega(P, b, k) { const X = P.propio[b][k]; if (!X.vence) return true; const de = k === 'aka' ? HOJA.aka.seg[X.modo] : HOJA[k].seg, falta = X.vence - P.t; return falta > de / 2 || (k === 'sak' ? enCaja(P, b) : X.van) >= X.pide * (1 - falta / de); }
/** Una vez por segundo: pagar, tener lugar para los que vengan, y pedir lo que se va a poder pagar. */
function gesto(E) {
  const P = E.P, b = E.bando, o = 1 - b, X = P.propio[b], S = P.eco[b], Y = E.suyo, M = E.main, V = (v, k) => P.orden(b, { q: 'propio', v, k }), puede = (k) => P.puede(b, { q: 'propio', v: 'pide', k }) === '', bien = CASAS.every((k) => llega(P, b, k)), e = puerta(P, b);
  if (X.sak.vence && enCaja(P, b) >= X.sak.pide) V('paga', 'sak'); const viv = E.obras.reduce((s, i) => s + F.cupo[P.tipo[i]], 0); if (S.pob + IA.lugar > S.cupo + viv && S.cupo + viv < S.techo) E.obra('vivienda', 1); if (S.et >= 2 && !E.hay.arsenal && P.t > 700) E.obra('arsenal', 2);
  if (Y.toma && (P.bando[Y.toma.p] === b || !X.aka.vence)) Y.toma = null;
  if (Y.toma) { const { p, x, z } = Y.toma, L = Y.toma.ids.filter((i, n) => P.vivo[i] && P.gen[i] === Y.toma.gen[n] && P.ord[i] === 0 && lejos(P, i, P.x[p], P.z[p]) > 18); if (L.length) P.orden(b, { q: 'avanzar', ids: L, x, z }); }
  if (E.W.length + 4 <= IA.obreros && puede('sak')) V('pide', 'sak'); if (e < 0 || !bien) return;
  /* Akabane: con un pueblo vacío a menos de un minuto de la puerta y sin nadie, van esos dos derecho a tomarlo. Uno ajeno, si está a un minuto de la tropa y la tropa le puede */
  if (puede('aka')) {
    let m = -1, md = IA.anda; const vacio = pueblo(P, b) === VACIO, mio = E.suma(M.ids);
    for (const p of P.pueblos) if (P.bando[p] === (vacio ? 2 : o) && seToma(P, p)) { const d = vacio ? lejos(P, e, P.x[p], P.z[p]) : M.ids.length ? lejos(P, p, M.cx, M.cz) : Infinity; if (d < md && P.pesa(o, P.x[p], P.z[p], 90) * 1.2 <= (vacio ? 0 : mio)) { md = d; m = p; } }
    if (m >= 0 && V('pide', 'aka') && vacio) { const ids = suyos(P, b, 'aka', true), l = md || 1, x = P.x[m] + ((P.x[e] - P.x[m]) / l) * 13, z = P.z[m] + ((P.z[e] - P.z[m]) / l) * 13; Y.toma = { p: m, ids, gen: ids.map((i) => P.gen[i]), x, z }; P.orden(b, { q: 'avanzar', ids, x, z }); }
  }
  /* Kanemura: con algo cerca de la tropa, o de la puerta, que valga más que la deuda, y con qué romperlo */
  if (puede('kan')) { const $ = presta(P, b, 'kan').pide, hay = Math.max(M.ids.length ? rompible(P, o, M.cx, M.cz, IA.cerca) : 0, rompible(P, o, P.x[e], P.z[e], IA.cerca)); if (hay > IA.sobra * $ && P.pesa(b) + $ > 0.8 * P.pesa(o)) V('pide', 'kan'); }
}

export default congela({
  ...COMUN, clave: 'ZJP', da: HOJA.da, motivos: ['debe', 'cobran', 'sobre', 'sinpueblo', 'puerta'],
  /* 1. Con qué empieza y qué no tiene. La Bestia, que es de todas, sale del Arsenal: es la grúa grande del astillero */
  cosa(P, b, k, en) { return NO_TIENE.has(k) ? null : COMUN.cosa(P, b, k, en); },
  sale(P, e, k) { if (k === 'obr' || NO_TIENE.has(k)) return null; if (k === 'bes') return P.tipo[e] === T.arsenal ? BES : null; return COMUN.sale(P, e, k); },
  anota() { return Object.fromEntries(CASAS.map((k) => [k, { pide: 0, van: 0, vence: 0, para: 0, cierra: 0, veces: 0, cumplio: 0, fallo: 0, modo: 0, dicho: 0 }])); },
  arranca(P, b, vuelta, { caja, obreros }) { COMUN.arranca(P, b, vuelta, { caja: { c: Math.round(caja.c * HOJA.caja.c), h: Math.round(caja.h * HOJA.caja.h), l: caja.l }, obreros }); },
  /** Un pueblo vacío lo toma uno a pie y con arma, en 15 s; el ajeno, a tiros, y queda suyo. */
  toma: tomaPor({ quien: (P, i) => P.tipo[i] === T.fus || P.tipo[i] === T.at, cuantos: 1, radio: 24, seg: 15 }),

  /* 6. En el cobro no tiran */
  paso(P, b) { const X = P.propio[b]; if (CASAS.some((k) => X[k].para)) for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (enCobro(P, b, i)) P.mudo[i] = 1; } },
  /** Las tres velas. Sin el socorro de siempre: ver la 8. */
  segundo(P, b) {
    for (const k of CASAS) {
      const X = P.propio[b][k]; if (X.para) { const L = suyos(P, b, k), { x, z } = medio(P, b, L); if (P.t >= X.para || !L.length) { P.quitaMal(b, `cobra${k}`); seLleva(P, b, k); } else P.ponMal(b, `cobra${k}`, X.para, x, z); continue; }   // la franja lleva adonde están ahora
      if (!X.vence) continue; if (X.van >= X.pide) { salda(P, b, k); continue; } const falta = X.vence - P.t; if (falta <= 1e-6) { cobra(P, b, k); continue; }
      const n = HOJA.avisa.filter((s) => falta <= s + 1e-6).length; if (n > X.dicho) { X.dicho = n; const { x, z } = medio(P, b, suyos(P, b, k, true)); P.di(suyos(P, b, k).length ? 2 : b, `falta${HOJA.avisa[n - 1]}${k}`, b, x, z); }   // 7: al otro, sólo si hay a quién ver irse
    }
  },
  /** 3, 4 y 8: qué cuenta para cada Casa, y lo que cobra el que rompe algo prestado. El pueblo se anota antes de que cambie de dueño: `P.bando` es el de antes. */
  cayo(P, b, id, por, bd) {
    const { kan, aka } = P.propio[b], t = P.tipo[id], o = 1 - b;
    if (t === T.pueblo) { if (bd === b && aka.vence && (aka.modo === VACIO || P.bando[id] === o)) aka.van = 1; return false; }
    if (P.bando[id] === o && bd === b) { if (kan.vence) kan.van += cuenta(P, id); if (aka.vence && anclada(P, id)) aka.van = 1; }
    if (P.bando[id] === b && bd === o && P.marca[id] && P.vence[id] > 0) { const n = P.entra(o, 'h', F.precio[t] * HOJA.chatarra); P.di(o, 'rompio', b, P.x[id], P.z[id], { n: Math.round(n) }); } return false;
  },
  /** A los que se están yendo no los para nadie; los demás de esa orden, sí van. */
  contesta(P, b, o) { if (!o.ids?.length) return ''; const van = o.ids.filter((i) => !enCobro(P, b, i)); if (van.length === o.ids.length) return ''; if (van.length) return { ...o, ids: van }; P.noEn = Math.max(...o.ids.map((i) => P.propio[b][CASAS[P.marca[i] - 1]].para)) - P.t; return 'manda'; },

  hace: {
    /** 2, 3 y 4: pedirle a una Casa. Sin ningún obrero, Sakaguchi presta siempre: aunque se le deba, aunque esté cerrado y aunque no haya lugar. */
    pide: { lleva: 'k', haz(P, b, o, deveras) {
      const k = o.k; if (!CASAS.includes(k)) return 'nada'; const X = P.propio[b][k], e = puerta(P, b), pozo = k === 'sak' && sinNadie(P, b), en = (s, no) => { P.noEn = s; return no; }; if (e < 0) return 'nada';
      if (!pozo) { if (X.para) return en(X.para - P.t, 'cobran'); if (X.vence) return en(X.vence - P.t, 'debe'); const abre = Math.max(HOJA[k].desde, X.cierra); if (P.t < abre) return en(abre - P.t, 'espera'); }
      const da = presta(P, b, k); if (!da) return 'sinpueblo'; if (!pozo) { const c = P.ley[b].cupo(P, b); let n = 0; for (const u of da.gente) n += F.pob[T[u]]; if (c.usa + n > Math.min(c.max, c.hay)) return 'cupo'; }
      if (!deveras) return ''; if (X.para) P.quitaMal(b, `cobra${k}`); return llegan(P, b, k, da, e) ? '' : 'puerta';
    } },
    /** 2. El sobre de Sakaguchi: entero y de una vez, de lo que más haya. A las otras dos Casas no se les paga con plata. */
    paga: { lleva: 'k', haz(P, b, o, deveras) {
      const X = P.propio[b].sak; if (o.k !== 'sak' || !X.vence) return 'nada'; const hay = enCaja(P, b); if (hay < X.pide) { P.noDatos = { faltan: X.pide - hay }; return 'sobre'; } if (!deveras) return '';
      let n = X.pide; for (let q = 0; q < 3 && n > 0; q++) n -= P.cobra(b, -1, n); salda(P, b, 'sak'); return '';
    } },
  },

  /* ---------------------------------------------------------------- para la computadora */
  ia: {
    ...COMUN.ia,
    /** Sin Fábrica: lo suyo es gente a pie, y las máquinas, las que presta Kanemura. */
    manera(E) { const et = E.P.eco[E.bando].et; return { obr: [IA.obreros, IA.obreros, IA.obreros, IA.obreros], et: [14, 20, 23], mezcla: et === 1 ? { fus: 3.8, at: 1.4, exp: 1.6 } : { fus: 3.4, at: 3, exp: 1.4 }, reparto: et === 1 ? { c: 230, h: 170, l: 0 } : { c: 230, h: 200, l: 30 } }; },
    gesto,
    /** Los que mandó a tomar el pueblo que se le debe a Akabane, y los que se están yendo, no son del general. */
    aparte(E, i) { return enCobro(E.P, E.bando, i) || van(E, i); },
    ordena(E, ids) { return ids.filter((i) => !enCobro(E.P, E.bando, i)); },
    /** Lo de Sakaguchi va primero: mientras se le debe, esa plata no es para otra cosa. */
    guarda(E) { const { sak } = E.P.propio[E.bando]; return sak.vence ? sak.pide : 0; },
  },
  /** El que se está yendo no pesa: ni para el general propio, que recula, ni para el otro, que entra. */
  pesa(P, b, i) { return i >= 0 && P.marca[i] > 0 && enCobro(P, b, i) ? 0 : COMUN.pesa(P, b, i); },
  /** Contra él: si lo de una Casa que está por vencer vale más que todo lo demás que tiene, se espera a que le cobren; si no, a romperle lo prestado, que es el `flanco`. */
  trato(P, b) {
    const X = P.propio[b]; let todo = 0, m = 0, hasta = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (F.arma[P.tipo[i]]) todo += F.precio[P.tipo[i]]; }
    for (const k of ['kan', 'aka']) if (X[k].vence) { let v = 0; for (const i of suyos(P, b, k)) v += F.precio[P.tipo[i]]; if (v > m) { m = v; hasta = X[k].vence; } } return m > todo - m ? { esperaHasta: hasta - IA.viaje } : {};
  },
  /** Lo prestado y sin pagar, que además paga. */
  flanco(P, b) { const L = []; for (const k of ['kan', 'aka', 'sak']) for (const i of suyos(P, b, k, true)) if (!P.fuera[i] && L.length < 8) L.push({ x: P.x[i], z: P.z[i], id: i, vale: 1.3 }); return L; },
});
