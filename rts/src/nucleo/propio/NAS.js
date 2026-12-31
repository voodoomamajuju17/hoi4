/**
 * El Reino Celeste: sus templos guardan luz y la apuntan con espejos, todos a un mismo lugar. Las reglas numeradas están en plan/facciones/FACCIONES.md, hoja NAS; acá van en el mismo orden y con sus números en `HOJA`.
 *
 * `P.propio[b]`: { luz, x z, dónde está el redondel · dx dz, adónde va · modo, ver abajo · campo, el que tiene abajo (prendida) o el que la vuelve a prender (apagada), o -1 · llega, 1 si la mandaron a cegar y todavía no llegó · hasta, a qué hora termina el Sol Hambriento, o 0
 *   caidos, los nombres de los Templos que ya se perdieron, un bit por cada uno · usada y ciegos, lo gastado y los encandilados, y rotos, los Templos que perdió: para la hoja del final · sube, cuándo avisó por última vez que le tiran al de la loma }. `P.marca[e]` de un Templo es su nombre, de 1 a 5; 0, todavía no lo tiene.
 * Prendida gasta y apagada junta: no hay otro reloj. Dónde está el redondel y cuánta luz queda lo ven los dos.
 */
import { F, T, CELDA, BARCO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { enTregua, TREGUA } from './reglas.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  guarda: 20, templos: 4, llena: 40, arranca: 20,
  radio: 10, corre: 20, alcance: 130, altura: 210,
  alumbra: 1, piso: 10, rinde: 1.6, cura: 0.03, pueblo: 20, cuida: 24,
  ciega: 10, minimo: 30, oscuras: 20,
  templo: Object.freeze({ h: 90, t: 20 }), menos: 1, da: 0.5, avisa: 45,
});
/** Los cuatro modos, que son también el `k` de la orden. */
export const APAGADA = 0, ALUMBRA = 1, CIEGA = 2, FONDO = 3;
/** Cómo se llama cada Templo que se levanta, por orden. El último es el del que se hace después de perder uno. */
export const TEMPLOS = Object.freeze(['lago', 'costa', 'ecuador', 'blanco', 'desierto']);
const DT = 0.2, NADA = 1e-6, NADIE = 2, VILLA = 2, CIUDAD = 3;                                             // `paso` corre cada cuatro
const d2 = (a, b, c, d) => Cuentas.cuad(a - c) + Cuentas.cuad(b - d), R2 = HOJA.radio * HOJA.radio;

/* ---------------------------------------------------------------- miradas: las usan la ley, la computadora y lo que se dibuja */
/** Las dos lomas de su lado. */
export const lomasDe = (P, b) => (P.mapa.lomas ?? []).filter((l) => l.x * P.mapa.bases[b].x > 0);
export const enLoma = (P, b, x, z) => lomasDe(P, b).some((l) => d2(x, z, l.x, l.z) < l.r * l.r);
/** Todo lo que tiene espejos: `r`, hasta dónde llegan · `guarda`, si además junta luz: los Templos y un solo Centro. `parado`: en `paso` va el de antes (`P.paradoA`). */
export function espejos(P, b, parado = P.parado) {
  const L = []; let casa = false; for (const e of P.edis[b]) {
    const t = P.tipo[e], templo = t === T.templo, centro = t === T.centro; if ((!templo && !centro && t !== T.pueblo) || P.obra[e] < 1 || parado[e] & 1) continue;
    L.push({ e, x: P.x[e], z: P.z[e], r: templo && enLoma(P, b, P.x[e], P.z[e]) ? HOJA.altura : HOJA.alcance, guarda: templo || (centro && !casa) }); if (centro) casa = true;
  } return L;
}
const junta = (L) => { let n = 0; for (const s of L) if (s.guarda) n++; return n * HOJA.guarda; };
/** Cuánta luz entra ahora. */
export const techoDe = (P, b) => junta(espejos(P, b));
/** Cuántos metros le faltan a un punto para que algún espejo llegue; 0, llega. */
const falta = (L, x, z) => { let m = Infinity; for (const s of L) m = Math.min(m, Math.sqrt(d2(x, z, s.x, s.z)) - s.r); return Math.max(0, m); };
export const llega = (P, b, x, z) => falta(espejos(P, b), x, z) === 0;
/** El campo propio que queda abajo del redondel: uno solo, el más cercano al medio. */
export function campoEn(P, b, x, z) { let m = -1, w = R2; for (let j = 0; j < P.campos.length; j++) { const c = P.campos[j]; if (c.q <= 0 || c.baja[b] < 0) continue; const d = d2(c.x, c.z, x, z); if (d < w) { w = d; m = j; } } return m; }
/** Los del otro que se encandilan ahí: la tropa y las defensas, nunca el Centro, la aldea ni el pueblo. */
export function adentro(P, b, x, z) {
  const L = [], o = 1 - b; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.arma[P.tipo[i]] && !P.fuera[i] && d2(P.x[i], P.z[i], x, z) < R2) L.push(i); }
  for (const e of P.edis[o]) { const t = P.tipo[e]; if (F.arma[t] && !F.casa[t] && t !== T.pueblo && P.obra[e] >= 1 && d2(P.x[e], P.z[e], x, z) < R2) L.push(e); } return L;
}
/** Al que está a cubierto y nadie ve no se lo cuenta: preguntar no lo delata. */
export const seVe = (P, b, i) => P.visto[i] === Infinity || P.cerca(P.x[i], P.z[i], P.visto[i], b).length > 0;
export const aLaVista = (P, b, x, z) => adentro(P, b, x, z).filter((i) => seVe(P, b, i));
/** El segundo toque: ahí ya está apuntada, prendida, y hay a quién encandilar. */
export const segundoToque = (P, b, x, z) => { const X = P.propio[b]; return X.modo !== APAGADA && d2(x, z, X.dx, X.dz) < R2 && aLaVista(P, b, x, z).length > 0; };
/** ¿Está quieta, encima de donde la mandaron? */
export const llego = (X) => X.x === X.dx && X.z === X.dz;

/* ---------------------------------------------------------------- la luz */
function apaga(X, campo = -1) { X.modo = APAGADA; X.campo = campo; X.dx = X.x; X.dz = X.z; }
/** Un tramo del camino. Contesta si todavía le falta. */
function corre(X) { const dx = X.dx - X.x, dz = X.dz - X.z, d = Math.sqrt(dx * dx + dz * dz), v = HOJA.corre * DT; if (d <= v) { X.x = X.dx; X.z = X.dz; return false; } X.x += (dx / d) * v; X.z += (dz / d) * v; return true; }
const nombre = (P, b, X) => { const usa = P.edis[b].reduce((m, e) => (P.tipo[e] === T.templo && P.marca[e] ? m | (1 << (P.marca[e] - 1)) : m), 0), libre = (k, no) => !((usa | no) & (1 << k)); if (X.caidos && libre(4, X.caidos)) return 5; for (const no of [X.caidos, 0]) for (let k = 0; k < TEMPLOS.length; k++) if (libre(k, no)) return k + 1; return 1; };

/** 2 a 5. `k`: apagar, alumbrar ahí, cegar ahí, gastar también el fondo. */
function haz(P, b, o, deveras) {
  const X = P.propio[b], { k, x, z } = o; if (P.t < X.hasta) { P.noEn = X.hasta - P.t; return 'espera'; }
  if (k === APAGADA) { if (!X.modo && X.campo < 0) return 'apagada'; if (deveras) apaga(X); return ''; }
  if (k === FONDO) { if (X.modo !== CIEGA) return 'cegando'; if (deveras) X.modo = FONDO; return ''; } if ((k !== ALUMBRA && k !== CIEGA) || x === undefined) return 'nada';
  const m = falta(espejos(P, b), x, z); if (m > 0) { P.noDatos = { m: Math.ceil(m) }; return 'alcance'; } const poca = (n) => { P.noDatos = { falta: Math.max(1, Math.ceil(n - X.luz)) }; return 'poca'; };
  if (k === ALUMBRA) { if (X.luz <= HOJA.piso + NADA) return poca(HOJA.piso + 1); if (deveras) Object.assign(X, { dx: x, dz: z, modo: ALUMBRA, campo: -1 }); return ''; }
  if (enTregua(P)) { P.noEn = TREGUA - P.t; return 'tregua'; } if (!X.modo || d2(x, z, X.dx, X.dz) >= R2) return 'apunta'; if (X.modo < CIEGA && X.luz < HOJA.minimo) return poca(HOJA.minimo); if (!aLaVista(P, b, x, z).length) return 'nadie';
  if (deveras) { if (X.modo < CIEGA) { X.modo = CIEGA; X.llega = 1; } X.dx = x; X.dz = z; X.campo = -1; } return '';
}

/* ---------------------------------------------------------------- la computadora */
const PELEA = 45, VIENE = 75, RECIEN = 3, VALE = 300, ESPERA = 10;                                                     // metros a los que la tropa propia ya está en esa pelea · y a los que está por estar · segundos desde el último tiro · lo que tiene que haber adentro · segundos que se la guarda mirando a uno que no se decide
const vale = (P, i) => (F.edif[P.tipo[i]] ? F.peso[P.tipo[i]] : (F.precio[P.tipo[i]] * P.hp[i]) / P.hpMax[i]), suma = (P, L) => { let v = 0; for (const i of L) v += vale(P, i); return v; };
/** ¿Tiró o le tiraron recién? El que todavía no entró en la pelea vale menos de la mitad: callarlo no le saca nada. */
const pelea = (P, i) => P.t - Math.max(P.tiroT[i], P.golpeT[i]) < RECIEN || P.mudo[i] === 1, callados = (P, L) => { let v = 0; for (const i of L) v += vale(P, i) * (pelea(P, i) ? 1 : 0.4); return v; };
/** Los del otro que pueden quedar abajo de la luz: tropa y defensas. */
const suyos = (P, o) => { const C = []; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (F.arma[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO && !P.fuera[i]) C.push(i); } for (const e of P.edis[o]) if (F.def[P.tipo[e]] && P.tipo[e] !== T.pueblo && P.obra[e] >= 1) C.push(e); return C; };
/** Dónde agarra a más de los que se están tirando: `{ x, z, v }`, o null. `cerca`: sólo a menos de un redondel de ese punto. */
function mejorBlanco(E, L, cerca = null) {
  const P = E.P, b = E.bando; let m = null; for (const i of suyos(P, 1 - b)) { const x = P.x[i], z = P.z[i]; if (!pelea(P, i) || (cerca && d2(x, z, cerca.x, cerca.z) >= R2) || falta(L, x, z) > 0 || !seVe(P, b, i) || !P.armado(b, x, z, PELEA)) continue; const v = callados(P, aLaVista(P, b, x, z)); if (!m || v > m.v) m = { x, z, v }; } return m;
}
/** El montón del otro que se le está por venir encima a la tropa: ahí conviene que ya esté la luz. */
function amenaza(E, L) {
  const P = E.P, b = E.bando; let m = null; for (const i of suyos(P, 1 - b)) { const x = P.x[i], z = P.z[i]; if (F.edif[P.tipo[i]] || falta(L, x, z) > 0 || !seVe(P, b, i) || !P.armado(b, x, z, VIENE)) continue; const v = suma(P, aLaVista(P, b, x, z)); if (!m || v > m.v) m = { x, z, v }; } return m && P.pesa(1 - b, m.x, m.z, 30) > VALE ? m : null;
}
/** Dónde hay más tropa propia golpeada y ya sin pelear: `{ x, z, v }`, con `v` lo que valdría arreglarla. */
function golpeados(E, L) {
  const P = E.P, C = E.ej.filter((i) => P.hp[i] < 0.9 * P.hpMax[i] && P.t - Math.max(P.golpeT[i], P.tiroT[i]) > 5), quita = (i) => F.precio[P.tipo[i]] * (1 - P.hp[i] / P.hpMax[i]); let m = null;
  for (const i of C) { if (falta(L, P.x[i], P.z[i]) > 0) continue; let v = 0; for (const j of C) if (d2(P.x[i], P.z[i], P.x[j], P.z[j]) < R2) v += quita(j); if (!m || v > m.v) m = { x: P.x[i], z: P.z[i], v }; } return m;
}
/** Un lugar para el Templo en esa loma: en la punta justa no entra, así que el más cercano a ella. */
export function sitioEnLoma(P, b, l) {
  let m = null, w = Infinity; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const p = P.ajusta('templo', l.x + i * CELDA, l.z + j * CELDA), d = d2(p.x, p.z, l.x, l.z); if (d < w && d < l.r * l.r && !P.cabe(b, 'templo', p.x, p.z)) { w = d; m = p; } } return m;
}
/** Los Templos: el primero en casa, del lado del pueblo, para llegarle apenas se abre; el segundo ya en la loma de ese lado, que desde ahí llega a los del medio; después la otra loma, y el que falta otra vez en casa. De a uno. */
function levanta(E) {
  const P = E.P, b = E.bando, t = P.t, hay = E.hay.templo ?? 0, S = P.eco[b]; if (hay >= HOJA.templos || E.obras.some((e) => P.tipo[e] === T.templo) || !(E.hay.cuartel || t > 90) || E.alarma || t < [25, 95, 330, 600][hay]) return;
  const p = E.lado?.pt, B = E.B, hacia = p >= 0 ? { x: B.x + (P.x[p] - B.x) * 0.3, z: B.z + (P.z[p] - B.z) * 0.3 } : B, casa = () => E.lugar('templo', hacia.x, hacia.z, 45, (x, z) => d2(x, z, hacia.x, hacia.z)) ?? E.enBase('templo');
  const libres = lomasDe(P, b).filter((l) => !P.edis[b].some((e) => P.tipo[e] === T.templo && d2(P.x[e], P.z[e], l.x, l.z) < l.r * l.r)).sort((q, r) => (p >= 0 ? d2(q.x, q.z, P.x[p], P.z[p]) - d2(r.x, r.z, P.x[p], P.z[p]) : 0) || q.z - r.z);
  if (hay && libres.length && E.obra('templo', 1, () => sitioEnLoma(P, b, libres[0]))) return; if (!hay || S.et >= VILLA) E.obra('templo', 1, casa);
}
/** Una vez por segundo: encandila si ya se están tirando; si no, el pueblo vacío, los golpeados, y si no hay nada el campo con más obreros. Con gente del otro cerca de la suya, guarda. */
function gesto(E) {
  const P = E.P, b = E.bando, X = P.propio[b], t = P.t; levanta(E); if (t < X.hasta) return; const manda = (k, p) => P.orden(b, p ? { q: 'propio', v: 'luz', k, x: p.x, z: p.z } : { q: 'propio', v: 'luz', k }), L = espejos(P, b), techo = junta(L), S = (E.suyo.luz ??= { v0: 0, pide: E.m?.pide, corre: E.m?.corre }), pelean = !enTregua(P) && E.m?.ciega !== 0;   // `ciega: 0` es para medir (tools/cruces.mjs, NAS+ciega=0): la luz, sólo al campo, al pueblo y a los golpeados
  if (E.m && E.main) { const G = E.main.T ?? { x: E.main.cx, z: E.main.cz }, f = falta(L, G.x ?? 0, G.z ?? 0) > 20 ? -0.15 : X.luz >= HOJA.minimo ? X.luz / 300 : 0; E.m.pide = S.pide / (1 + f); E.m.corre = S.corre / (1 + f); }   // con luz para cegar se le anima a más gente; donde no llega, a menos
  if (X.modo >= CIEGA) {
    const v = callados(P, adentro(P, b, X.dx, X.dz)); if (v > 0.5 * S.v0 && v > VALE / 2) {
      // el segundo de más, sólo si la pelea está pareja y casi todo lo del otro está adentro
      if (X.modo === CIEGA && llego(X) && X.luz < HOJA.piso + 8 && E.nivel > 1) { const suyo = P.pesa(1 - b, X.x, X.z, PELEA), mio = P.pesa(b, X.x, X.z, PELEA); if (v > 0.6 * suyo && mio > 0.7 * suyo && mio < 1.5 * suyo) manda(FONDO); } return;
    }
    const m = mejorBlanco(E, L, { x: X.dx, z: X.dz }); if (m && m.v > Math.max(VALE / 2, v * 1.3) && manda(CIEGA, m)) { S.v0 = m.v; return; } const n = mejorBlanco(E, L); if (n && n.v > VALE && X.luz >= HOJA.minimo) return void manda(ALUMBRA, n); return void manda(APAGADA);
  }
  if (pelean && X.luz >= HOJA.minimo) { const m = mejorBlanco(E, L); if (m && m.v > VALE) { S.mira = t; if (X.modo && d2(m.x, m.z, X.dx, X.dz) < R2) { if (manda(CIEGA, m)) S.v0 = m.v; } else manda(ALUMBRA, m); return; } }
  const da = (p) => { if (!(X.modo === ALUMBRA && X.dx === p.x && X.dz === p.z)) manda(ALUMBRA, p); }, viene = pelean ? amenaza(E, L) : null; if (!viene || (E.ej.some((i) => pelea(P, i)))) S.mira = t;
  if (viene && t - S.mira < ESPERA) {   // que la pelea la encuentre llena y ya encima. Pero al que se queda parado cerca sin tirar no se lo espera para siempre: ahí la luz sigue en lo suyo, sin bajar de la reserva
    const l = Math.sqrt(d2(viene.x, viene.z, X.dx, X.dz)); if (X.luz > HOJA.minimo + l / HOJA.corre + 2 && l > 2 * HOJA.radio) return void manda(ALUMBRA, viene); if (X.modo && llego(X)) manda(APAGADA); return;
  }
  // el pueblo vacío: con la luz que hace falta para los veinte segundos y el viaje; si no la tiene, la junta. Antes de que se abran, lo mismo: que lo encuentre llena, y ya en camino
  {
    let p = -1, w = Infinity; for (const q of P.pueblos) if (P.bando[q] === NADIE && !(P.parado[q] & 6) && falta(L, P.x[q], P.z[q]) === 0 && !P.armado(1 - b, P.x[q], P.z[q], HOJA.cuida + 8)) { const d = d2(P.x[q], P.z[q], E.B.x, E.B.z); if (d < w) { w = d; p = q; } }
    if (p >= 0) {
      const en = { x: Math.round(P.x[p] * 4) / 4, z: Math.round(P.z[p] * 4) / 4 }, va = Math.sqrt(d2(en.x, en.z, X.x, X.z)) / HOJA.corre, pide = HOJA.piso + HOJA.pueblo + va + 0.6, sobra = TREGUA - va - t; if (X.modo && X.dx === en.x && X.dz === en.z) return;
      if (techo >= pide && sobra <= 0) { if (X.luz >= Math.min(techo, pide + 1)) return da(en); if (X.modo || X.campo >= 0) manda(APAGADA); return; }
      if (techo >= pide && X.luz + (sobra * techo) / HOJA.llena < pide + 3) { if (X.modo || X.campo >= 0) manda(APAGADA); return; }
    }
  }
  const g = golpeados(E, L); if (X.modo && S.cura) { let v = 0; for (const i of E.ej) if (d2(P.x[i], P.z[i], X.dx, X.dz) < R2) v += F.precio[P.tipo[i]] * (1 - P.hp[i] / P.hpMax[i]); if (v > 60) return; } S.cura = false; if (g && g.v > 70 && X.luz > HOJA.piso + 8) { S.cura = true; return da(g); }
  let c = null; for (const q of P.campos) if (q.q > 0 && q.baja[b] >= 0 && falta(L, q.x, q.z) === 0 && (!c || q.g > c.g)) c = q; if (!c || !c.g) return;
  // en el campo no baja de la reserva: de lo alto a la mitad o de la mitad al fondo prende la misma parte del tiempo, y así la pelea nunca la encuentra vacía
  const guarda = enTregua(P) ? 0 : Math.max(HOJA.minimo, 0.6 * techo), ya = X.campo >= 0 ? P.campos[X.campo] : null; if (X.modo && X.luz <= guarda) return void manda(APAGADA);
  if (X.modo ? !ya || ya.g < c.g - 2 : (!ya || ya.g < c.g - 2) && X.luz >= (guarda ? techo - 1 : 0.6 * techo)) manda(ALUMBRA, c);
}
/** Naves desde Villa y Tanques recién en Ciudad. Lo muy golpeado se junta al lado del Centro o de un pueblo, como en todas: solo no se cura, pero ahí la luz los agarra a todos juntos. */
const MEZCLA = [null, { fus: 3.8, at: 1.2, exp: 3 }, { fus: 3, at: 2.4, exp: 1.2, nav: 3 }, { fus: 3, at: 2.6, exp: 0.8, tan: 3.6, art: 1.1, nav: 1.6 }, { fus: 2.8, at: 2.3, exp: 0.6, tan: 4.8, art: 1.3, nav: 1.5 }], REPARTO = [null, { c: 230, h: 180, l: 0 }, { c: 190, h: 210, l: 75 }, { c: 165, h: 265, l: 65 }, { c: 140, h: 270, l: 80 }];
const manera = (E) => { const et = E.P.eco[E.bando].et; return { mezcla: MEZCLA[et], reparto: REPARTO[et] }; };

export default congela({
  ...COMUN, clave: 'NAS',
  da: HOJA.da, seQueda: false, motivos: ['templos', 'apagada', 'cegando', 'alcance', 'poca', 'apunta', 'nadie'],
  hace: { luz: { lleva: 'Pk', haz } },
  ia: { ...COMUN.ia, manera, gesto, sirve: (P, b, p) => P.bando[p] !== NADIE || llega(P, b, P.x[p], P.z[p]) },

  /* 6 y 7: el Templo; sin Herramientas, las Naves en Villa y el Tanque en Ciudad */
  cosa(P, b, k, en) { if (k === 'herr') return null; if (k === 'templo') return { et: 1, $: { c: 0, h: HOJA.templo.h, l: 0 }, t: HOJA.templo.t }; const c = COMUN.cosa(P, b, k, en); return c && (k === 'nav' || k === 'pista') ? { ...c, et: VILLA } : c && k === 'tan' ? { ...c, et: CIUDAD } : c; },
  sale(P, e, k) { return k === 'herr' ? null : COMUN.sale(P, e, k); },
  donde(P, b, k, x, z, fino) { if (k !== 'templo') return COMUN.donde(P, b, k, x, z, fino); if (!fino && P.edis[b].filter((e) => P.tipo[e] === T.templo).length >= HOJA.templos) return 'templos'; return x !== undefined && enLoma(P, b, x, z) ? '' : COMUN.donde(P, b, k, x, z, fino); },
  /* 1 y 8 */
  anota(P, b) { const { x, z } = P.mapa.bases[b]; return { luz: HOJA.arranca, x, z, dx: x, dz: z, modo: APAGADA, campo: -1, llega: 0, hasta: 0, caidos: 0, usada: 0, ciegos: 0, sube: -99, rotos: 0 }; },
  arranca(P, b, vuelta, { caja, obreros }) { COMUN.arranca(P, b, vuelta, { caja, obreros: Math.max(0, obreros - HOJA.menos) }); },

  /* 3: alumbrar */
  rinde(P, b, c) { const X = P.propio[b]; return X.modo === ALUMBRA && P.campos[X.campo] === c ? c.rinde * HOJA.rinde : c.rinde; },
  cura(P, b, i) { const X = P.propio[b]; return X.modo === ALUMBRA && F.arma[P.tipo[i]] && d2(P.x[i], P.z[i], X.x, X.z) < R2 ? HOJA.cura : 0; },
  /** La tropa no lo toma, pero como la de cualquiera no lo deja tomar: -1. */
  toma(P, b, p) { const X = P.propio[b]; if (P.bando[p] !== NADIE) return 0; if (X.modo === ALUMBRA && llego(X) && d2(P.x[p], P.z[p], X.x, X.z) < R2 && !P.armado(1 - b, P.x[p], P.z[p], HOJA.cuida)) return 1 / HOJA.pueblo; return COMUN.toma(P, b, p) > 0 ? -1 : 0; },

  /* 1 a 5, cinco veces por segundo */
  paso(P, b) {
    const X = P.propio[b]; if (X.hasta) { if (P.t < X.hasta) return; X.hasta = 0; P.di(2, 'vuelve', b, X.x, X.z); } const L = espejos(P, b, P.paradoA), techo = junta(L); if (X.luz > techo) X.luz = techo;
    if (X.modo && falta(L, X.dx, X.dz) > 0) { apaga(X); P.di(b, 'corta', b, X.x, X.z); }                       // se quedó sin el espejo que llegaba hasta ahí
    if (!X.modo) {
      if (X.luz < techo) { X.luz = Math.min(techo, X.luz + (techo / HOJA.llena) * DT); if (X.luz > techo - NADA) { X.luz = techo; if (X.campo < 0 || campoEn(P, b, X.x, X.z) < 0) P.di(b, 'llena', b, X.x, X.z); } }   // también si el campo que la esperaba se terminó: ya no se prende sola
      if (X.luz >= techo && X.campo >= 0) { if (campoEn(P, b, X.x, X.z) >= 0) X.modo = ALUMBRA; X.campo = -1; } return;
    }
    const va = corre(X); if (X.modo >= CIEGA && X.llega && !va) { X.llega = 0; const n = aLaVista(P, b, X.x, X.z).length; if (n) { X.ciegos += n; P.di(2, 'ciega', b, X.x, X.z, { n }); } else X.modo = ALUMBRA; }   // llegó: encandila a los que haya; si se corrieron, sigue alumbrando y no quema la carga
    const ciega = X.modo >= CIEGA && !va, gasta = (ciega ? HOJA.ciega : HOJA.alumbra) * DT; X.luz -= gasta; X.usada += gasta;
    if (X.modo === ALUMBRA) { X.campo = campoEn(P, b, X.x, X.z); if (X.campo >= 0) P.campos[X.campo].gasta[b] = 0; } else if (ciega) for (const i of adentro(P, b, X.x, X.z)) P.mudo[i] = 1;
    if (X.modo === FONDO ? X.luz > NADA : X.luz > HOJA.piso + NADA) return;
    if (X.modo === FONDO) { X.luz = 0; apaga(X); X.hasta = P.t + HOJA.oscuras; const B = P.mapa.bases[b]; P.ponMal(b, 'hambriento', X.hasta, B.x, B.z); return; }
    const sigue = X.modo === ALUMBRA ? X.campo : -1; X.luz = Math.max(X.luz, Math.min(HOJA.piso, techo)); apaga(X, sigue); if (sigue < 0) P.di(b, 'corta', b, X.x, X.z);
  },
  segundo(P, b) { COMUN.segundo(P, b); const X = P.propio[b]; for (const e of P.edis[b]) if (P.tipo[e] === T.templo && P.obra[e] >= 1 && !P.marca[e]) { P.marca[e] = nombre(P, b, X); if (enLoma(P, b, P.x[e], P.z[e])) P.di(2, 'altura', b, P.x[e], P.z[e]); }
    if (P.t - X.sube > HOJA.avisa) for (const e of P.edis[b]) if (P.tipo[e] === T.templo && P.t - P.golpeT[e] < 1 && enLoma(P, b, P.x[e], P.z[e])) { X.sube = P.t; P.di(b, 'sube', b, P.x[e], P.z[e]); break; } },
  /** Cayó un Templo: con él se va su parte de lo guardado. */
  cayo(P, b, i) {
    if (P.bando[i] !== b || P.tipo[i] !== T.templo || P.obra[i] < 1) return false; const X = P.propio[b], n = junta(espejos(P, b)) / HOJA.guarda; X.rotos++; if (!(P.parado[i] & 1)) X.luz *= n / (n + 1); if (P.marca[i]) { X.caidos |= 1 << (P.marca[i] - 1); P.di(2, TEMPLOS[P.marca[i] - 1], b, P.x[i], P.z[i]); } return false;
  },

  /* ---------------------------------------------------------------- para la computadora del otro */
  /** Fuera de su tropa vale la luz que ya alcanza para cegar: con el disco abajo de 30, o en el Sol Hambriento, es cuando conviene entrarle. */
  pesa(P, b, i) { if (i >= 0) return COMUN.pesa(P, b, i); const X = P.propio[b]; return X.luz < HOJA.minimo ? 0 : (X.luz - HOJA.piso) * 4; },
  flanco(P, b) { return P.edis[b].filter((e) => P.tipo[e] === T.templo).map((e) => ({ x: P.x[e], z: P.z[e], id: e, vale: enLoma(P, b, P.x[e], P.z[e]) ? 2.5 : 1.5 })); },
  trato(P, b) { const X = P.propio[b]; return { ...COMUN.trato(), abierto: true, sale: X.modo >= CIEGA && llego(X) ? [{ x: X.x, z: X.z, r: HOJA.radio }] : [] }; },
});
