/**
 * La Unión: hace su tropa como todas, y además la contrata. Se marca un punto al lado del Hard Asset o de un Centro, a los seis segundos caen, y desde ahí cobran por minuto. Sin plata, se van.
 * Las reglas numeradas están en plan/facciones/hojas/FCU.md; acá van en el mismo orden y con sus números en `HOJA`. El que nunca firma y nunca saca el auto juega, paso por paso, lo mismo que con la ventaja sola.
 *
 * `P.propio[b]`: `envios`, lo que está cayendo: [{ k, n, m, x, z, hora, $ }] · `tanda`, desde qué hora se puede firmar otra · `debe`, el sueldo que no alcanzó a pagar · `quiebra`, a qué hora se van todos; 0, hay con qué · `justo`, ya se avisó que no llega
 * `planta`: el Hard Asset, si está parado y sirve de Depósito; -1, no · `desde`: la última vez que se movió · `compra`: { p, hasta, $ }: el pueblo que se está firmando (-1, ninguno), a qué hora es suyo y lo que se pagó
 * `gasto`: { firmas, sueldos, gente, compras }, para el Libro Mayor y la hoja del final.
 * De cada unidad: `marca`, de qué tanda es (1 o 2); 0, es propia.
 */
import { F, T, UNI, REC, JUNTA, BARCO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { quieta, conTiros, enTregua, TIROS } from './reglas.js';
import { rehaceCampos } from '../obreros.js';
import { cuantosPueblos } from '../pueblos.js';
import { falta, poblacion } from '../economia.js';
import * as Cuentas from '../cuentas.js';

const de = (...L) => Object.freeze(L);
export const HOJA = Object.freeze({
  cerca: 25, sombra: 6, lote: de(0, 2, 5, 5, 5), maquinas: 2,          // 1. a cuántos metros del auto o de un Centro, y lo que tardan en caer · cuántos a pie en cada etapa, y desde cuál vienen máquinas
  firma: 0.6, sueldo: 0.13,                                             // 2. qué parte del precio al firmar, y cuánto por minuto
  vivas: de(0, 1, 1, 2, 2), tanda: 15,                                  // 3. cuántas tandas a la vez en cada etapa, y segundos entre una y otra
  plazo: 10, avisa: 20,                                                 // 4. segundos sin plata hasta que se van, y a cuántos de quedarse seca se avisa
  vacio: 200, sube: 150, compra: 10, guardia: 24,                       // 5. lo que sale un pueblo vacío, y cuánto más por cada uno que ya tenga · los segundos de la firma · a cuántos metros la corta alguien armado
  planta: 3,                                                            // el Hard Asset: segundos quieto para ser Depósito
});
export const GENTE = de('fus', 'at', 'exp', 'tan', 'art');
const A_PIE = new Set(['fus', 'at']), CLAVE = new Map([...GENTE.map((k) => [T[k], k]), [T.aer, 'at']]);   // el Antitanque que se volvió Antiaéreo sigue cobrando lo mismo
const suma = ($) => $.c + $.h + $.l, en = (P, s, no) => { P.noEn = s; return no; }, lejos = (P, i, x, z) => Math.sqrt(Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z));
const vuelve = (P, b, $) => { for (const r of REC) P.eco[b].r[r] += $[r]; };
/** Lo que falta para pagar eso, y cuánto; '', alcanza. Con `deveras`, además lo cobra. */
const paga = (P, b, $, deveras) => { const no = deveras ? P.paga(b, $) : falta(P, b, $); if (no) P.noDatos = { faltan: Math.ceil($[no] - P.eco[b].r[no]) }; return no; };

/* ---------------------------------------------------------------- preguntas, para la ley y para la pantalla */
/** El auto, o -1. Hay uno solo. */
export function auto(P, b) { for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T.age) return P.lista[b][a]; return -1; }
export const contratada = (P, i) => P.marca[i] > 0 && CLAVE.has(P.tipo[i]);
export const contratados = (P, b) => { const L = []; for (let a = 0; a < P.cuantas[b]; a++) if (contratada(P, P.lista[b][a])) L.push(P.lista[b][a]); return L; };
/** Lo que se le paga por minuto a uno de ésos: con la producción en serie el Tanque baja, y su sueldo también. */
export const cobra = (P, b, k) => suma(COMUN.cosa(P, b, k).$) * HOJA.sueldo;
/** Una tanda de `k`: cuántos vienen, lo que se paga al firmar y por minuto entre todos, desde qué etapa y si pide la Fábrica. `null`, eso no se contrata. */
export function tanda(P, b, k) {
  if (!GENTE.includes(k)) return null; const pie = A_PIE.has(k), n = pie ? HOJA.lote[P.eco[b].et] : 1, { $ } = COMUN.cosa(P, b, k);
  return { k, n, $: { c: Math.round($.c * n * HOJA.firma), h: Math.round($.h * n * HOJA.firma), l: Math.round($.l * n * HOJA.firma) }, sueldo: n * cobra(P, b, k), et: Math.max(UNI[k].et, pie ? 1 : HOJA.maquinas), taller: !pie };
}
export const taller = (P, b) => P.edis[b].some((e) => P.tipo[e] === T.fabrica && P.obra[e] >= 1);
/** Lo que se les paga por minuto a todos los que hay. */
export const sueldos = (P, b) => contratados(P, b).reduce((s, i) => s + cobra(P, b, CLAVE.get(P.tipo[i])), 0);
/** Para cuántos segundos alcanza la chatarra, contando la que entra: Infinity, no se termina. */
export function alcanza(P, b) { const S = P.eco[b], s = sueldos(P, b) - S.entra.h; return s > 0 ? (60 * S.r.h) / s : Infinity; }
/** Qué tandas quedan, contando las que están cayendo; y cuántas pueden quedar. */
export const vivas = (P, b) => new Set([...contratados(P, b).map((i) => P.marca[i]), ...(P.propio[b].envios ?? []).map((v) => v.m)]);
export const tope = (P, b) => HOJA.vivas[P.eco[b].et];
/** ¿Ahí se puede tirar gente? A mano del auto o de un Centro propio. */
export const aMano = (P, b, x, z) => { const i = auto(P, b); return (i >= 0 && lejos(P, i, x, z) <= HOJA.cerca) || P.edis[b].some((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1 && P.alBorde(e, x, z) <= HOJA.cerca); };
/** Lo que sale el próximo pueblo. */
export const precio = (P, b) => HOJA.vacio + HOJA.sube * cuantosPueblos(P, b);
/** El pueblo vacío que el auto tiene al lado, parado; -1, ninguno. */
export function alLado(P, b) { const i = auto(P, b); if (i < 0 || !quieta(P, i) || P.flota[i]) return -1; /* a flote no firma: hay que pisar */ return P.pueblos.find((p) => P.bando[p] === 2 && !(P.parado[p] & 6) && lejos(P, i, P.x[p], P.z[p]) < HOJA.cerca) ?? -1; }
/** ¿Alguien armado del otro corta esa firma? */
const cortan = (P, b, p) => P.armado(1 - b, P.x[p], P.z[p], HOJA.guardia);
const sigue = (P, b, p) => p >= 0 && alLado(P, b) === p && !cortan(P, b, p);

/* ---------------------------------------------------------------- lo que pasa en cada segundo */
/** 1. Llegan los de una tanda. Si no hay lugar donde caigan se prueba unos segundos, y después vuelve la firma. */
function llegan(P, b, v) {
  const o = P.mapa.bases[1 - b], S = P.eco[b], X = P.propio[b], ids = P.creaTodos(b, Array(v.n).fill(v.k), v.x, v.z, Cuentas.atan2(o.x - v.x, o.z - v.z));
  if (!ids) { if (P.t - v.hora < 5) return false; vuelve(P, b, v.$); X.gasto.firmas -= suma(v.$); P.di(b, 'nocae', b, v.x, v.z); return true; }
  S.hechas[v.k] = (S.hechas[v.k] ?? 0) + v.n; X.gasto.gente += v.n; for (const i of ids) P.marca[i] = v.m; P.di(b, 'llegan', b, v.x, v.z, { n: v.n }); return true;
}
/** 5. La firma del pueblo: el que lo hace suyo es `toma`; acá se cierra la cuenta, o vuelve la plata. */
function firman(P, b) {
  const X = P.propio[b], { p, hasta, $ } = X.compra; if (p < 0) return; const x = P.x[p], z = P.z[p];
  if (P.bando[p] === b) { X.gasto.compras++; P.di(2, 'compro', b, x, z, { por: $ }); } else if (!sigue(P, b, p) || P.t > hasta + 1.5) { P.eco[b].r.h += $; P.di(2, 'nocompro', b, x, z, { por: $ }); } else return; X.compra.p = -1;
}
/** 2 y 4. Los sueldos. Lo que no alcanza queda debiéndose; si a los `plazo` segundos no se puso al día, se van todos juntos. */
function cobran(P, b) {
  const X = P.propio[b], S = P.eco[b], L = contratados(P, b); if (!L.length) { if (X.quiebra) P.quitaMal(b, 'quiebra'); X.debe = X.quiebra = X.justo = 0; return; }
  X.debe += sueldos(P, b) / 60; const n = Math.min(S.r.h, X.debe), x = P.x[L[0]], z = P.z[L[0]]; S.r.h -= n; X.debe -= n; X.gasto.sueldos += n;
  if (X.debe > 1e-6) { X.quiebra ||= P.t + HOJA.plazo; if (P.t < X.quiebra - 1e-6) return void P.ponMal(b, 'quiebra', X.quiebra, x, z); for (const i of L) P.saca(i); P.quitaMal(b, 'quiebra'); X.debe = X.quiebra = X.justo = 0; return void P.di(2, 'sefueron', b, x, z, { n: L.length }); }
  if (X.quiebra) { X.quiebra = 0; P.quitaMal(b, 'quiebra'); } const q = alcanza(P, b); if (q > 45) X.justo = 0; else if (q <= HOJA.avisa && !X.justo) { X.justo = 1; P.di(b, 'justo', b, x, z); }
}

/* ---------------------------------------------------------------- la computadora: la partida la juega el general de siempre, y esto es lo que hace de más, una vez por segundo */
const IA = Object.freeze({
  molesta: 180, casa: 160, sobra: 1.5,          // cuánta gente del otro es un ataque, a cuántos metros de un Centro propio, y con cuántas veces eso ya no hace falta nadie más
  caja: 400, fierro: 120,                       // para sumarle gente a un asalto: cuánto tiene que haber entre los tres recursos, y cuánto en chatarra
  resto: 150,                                   // con menos que eso, lo que queda de una tanda son los restos
  auto: 3, hauto: 300,                          // desde qué etapa saca el Hard Asset, y con cuánta chatarra
  calma: 150, une: 60, tan: 3, junta: 40,       // segundos sin pelea hasta despedirlos: el que ya cobró la firma sale 13 % por minuto, y volver a firmarlo, 60 · a cuántos metros del grueso ya son del grueso · desde qué etapa contrata Tanques · cuántos segundos antes de la etapa que sigue deja de tocar esa plata
});
/** Con qué se le firma a eso: a lo que vuela, Fusileros (el Antitanque de fábrica no le pega); a la gente, el Tanque; a los Tanques, Antitanques. Lo que está cerca pesa cuatro veces más. */
function conviene(E, x, z) {
  const P = E.P, o = 1 - E.bando; let pie = 1, pesa = 1, aire = 0; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], t = P.tipo[i]; if (!F.arma[t] || F.red[t] === BARCO) continue; const w = ((F.precio[t] * P.hp[i]) / P.hpMax[i]) * (lejos(P, i, x, z) < 150 ? 1 : 0.25); if (t === T.nav) aire += w; else if (F.inf[t]) pie += w; else pesa += w; }
  return aire > 0.5 * (pie + pesa) ? ['fus'] : pie > pesa ? ['tan', 'fus', 'at'] : ['at', 'tan', 'fus'];
}
/** El Hard Asset: uno desde Ciudad, y a descargar en el campo que más lejos camina, contando a los que juntan ahí. Sin ninguno que valga, al lado del Centro. */
function lleva(E) {
  const P = E.P, b = E.bando, S = P.eco[b], t = P.t, G = E.suyo, i = auto(P, b);
  if (i < 0) { if (S.et < IA.auto || !E.hay.fabrica || t <= (G.otro ?? 0) || S.r.h <= IA.hauto || E.alarma || P.edis[b].some((e) => P.cola[e].some((c) => c.k === 'age'))) return; const e = P.edis[b].find((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1); if (e !== undefined && P.orden(b, { q: 'producir', edif: e, k: 'age' })) G.otro = t + 240; return; }
  if (t < (G.mira ?? 0)) return; G.mira = t + 5;
  const falta = (c) => { let q = 60; for (const e of P.edis[b]) if (F.baja[P.tipo[e]] && P.obra[e] >= 1) q = Math.min(q, P.alBorde(e, c.x, c.z) - c.r); return q; };
  let c = P.campos[G.campo ?? -1]; if (!c || c.q < 150 || falta(c) < 6) { let w = 0; G.campo = -1; P.campos.forEach((k, j) => { if (k.huerta >= 0 || k.q < 500 || k.baja[b] < 0 || k.g < 2) return; const f = falta(k); if (f > 8 && f * k.g > w) { w = f * k.g; G.campo = j; } }); c = P.campos[G.campo]; }
  let x = E.B.x - E.ax * 14, z = E.B.z - E.az * 14; if (c) { const l = Math.sqrt(Cuentas.cuad(E.B.x - c.x) + Cuentas.cuad(E.B.z - c.z)) || 1; x = c.x + ((E.B.x - c.x) / l) * (c.r + 4); z = c.z + ((E.B.z - c.z) / l) * (c.r + 4); } if (lejos(P, i, x, z) > 9 && quieta(P, i)) P.orden(b, { q: 'mover', ids: [i], x, z });
}
/** Firma cuando le atacan una casa y no le sobra gente, o cuando el grueso sale a donde lo esperan y hay con qué. Todo cae en el borde del Centro que mira para ese lado. */
function gesto(E) {
  lleva(E); const P = E.P, b = E.bando, o = 1 - b, S = P.eco[b], t = P.t, G = E.suyo, M = E.main, m = E.m, L = contratados(P, b), casas = P.edis[b].filter((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1), al = E.alarma?.p > IA.molesta ? E.alarma : null; if (!casas.length) return;
  for (const i of L) { const u = E.de.get(i); if (u && !u.sq && u.cura < 0 && M.ids.length && lejos(P, i, M.cx, M.cz) < IA.une) { u.sq = M; u.lleg = true; u.o = ''; } }
  if (al || M.st === 'va' || L.some((i) => t - Math.max(P.golpeT[i], P.tiroT[i]) < 8)) G.calma = t; else if (L.length && t - (G.calma ??= t) > IA.calma) P.orden(b, { q: 'propio', v: 'echa', ids: L });
  if (enTregua(P) || t < P.propio[b].tanda) return;
  let c, D = null; if (al) { c = casas.filter((e) => lejos(P, e, al.x, al.z) < IA.casa).sort((p, q) => lejos(P, p, al.x, al.z) - lejos(P, q, al.x, al.z) || p - q)[0]; if (c !== undefined) { if (P.pesa(b, al.x, al.z, 90) > IA.sobra * P.pesa(o, al.x, al.z, 100)) return; D = al; } }
  if (!D) { if (M.st !== 'va' || !M.T || M.T.cuida || E.hayQue(M.T.x, M.T.z) < IA.molesta || S.r.h <= IA.fierro || suma(S.r) <= IA.caja) return; c = casas[0]; D = P.mapa.bases[o]; }
  /* con las tandas llenas, si de una quedan los restos se los despide y entra otra entera: uno solo que quedó vivo no deja firmar */
  const V = [...vivas(P, b)], restos = V.length < tope(P, b) ? [] : V.map((n) => L.filter((i) => P.marca[i] === n)).find((K) => K.length && !P.propio[b].envios.some((v) => v.m === P.marca[K[0]]) && K.reduce((s, i) => s + E.vale(i), 0) < IA.resto && !K.some((i) => conTiros(P, i))); if (!restos) return;
  const guarda = D !== al && S.et < 4 && t >= m.etT[S.et - 1] - IA.junta && E.W.length >= m.et[S.et - 1] - 2 && !P.edis[b].some((e) => P.cola[e].some((q) => q.k === 'etapa')) ? P.cuesta(b, 'etapa') : null, a0 = Cuentas.atan2(D.x - P.x[c], D.z - P.z[c]);
  for (const k of conviene(E, D.x, D.z)) {
    const Q = tanda(P, b, k); if ((k === 'tan' && S.et < IA.tan) || REC.some((r) => S.r[r] - Q.$[r] < (guarda?.[r] ?? 0)) || S.r.h - Q.$.h < sueldos(P, b) + Q.sueldo - S.entra.h / 2) continue;
    if (restos.length) P.orden(b, { q: 'propio', v: 'echa', ids: restos });
    for (const g of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3]) { const q = { q: 'propio', v: 'firma', k, x: P.x[c] + Cuentas.sin(a0 + g) * 26, z: P.z[c] + Cuentas.cos(a0 + g) * 26 }, no = P.puede(b, q); if (!no) { P.orden(b, q); E.gM += 1.2 * suma(Q.$); return; } if (no !== 'terreno' && no !== 'circulo' && no !== 'lejosauto') break; }   // y cuenta como gastado en guerra: si no, el general gasta en tropa lo mismo otra vez
  }
}

export default congela({
  ...SOLAS.FCU, motivos: ['lejosauto', 'tanda', 'taller', 'sinauto', 'frena', 'guardia', 'firmando'],
  suyas: { age: { de: 'centro', et: 2 } },
  /** Los contratados no ocupan lugar: viven en otra parte. El límite son las tandas (`vivas`). */
  cupo(P, b) { const c = COMUN.cupo(P, b); for (const i of contratados(P, b)) c.usa -= UNI[CLAVE.get(P.tipo[i])].pob; return c; },
  /** Donde para el Hard Asset, se descarga: el que esté más a mano. */
  baja(P, b, c) { const e = COMUN.baja(P, b, c), i = P.propio[b].planta; return i >= 0 && P.alBorde(i, c.x, c.z) < (e >= 0 ? P.alBorde(e, c.x, c.z) : JUNTA.baja) ? i : e; },
  toma(P, b, p) { return Math.max(COMUN.toma(P, b, p), P.propio[b].compra.p === p && sigue(P, b, p) ? 1 / HOJA.compra : 0); },
  anota() { return { envios: [], tanda: 0, debe: 0, quiebra: 0, justo: 0, planta: -1, desde: 0, compra: { p: -1, hasta: 0, $: 0 }, gasto: { firmas: 0, sueldos: 0, gente: 0, compras: 0 } }; },
  paso(P, b) { const X = P.propio[b], i = auto(P, b); if (i < 0 || !quieta(P, i)) X.desde = P.t; const v = P.t - X.desde >= HOJA.planta - 1e-6 ? i : -1; if (v !== X.planta) { X.planta = v; rehaceCampos(P); } },
  segundo(P, b) { COMUN.segundo(P, b); const X = P.propio[b]; X.envios = X.envios.filter((v) => P.t < v.hora - 1e-6 || !llegan(P, b, v)); firman(P, b); cobran(P, b); },
  cayo(P, b, id) { if (P.bando[id] === b && P.tipo[id] === T.age) { const X = P.propio[b]; if (X.planta >= 0) { X.planta = -1; rehaceCampos(P); } X.desde = P.t; P.di(2, 'sinauto', b, P.x[id], P.z[id]); } return false; },

  ia: { ...SOLAS.FCU.ia, gesto },
  hace: {
    /** 1, 2 y 3. Una tanda de `k` ahí: se paga la firma y a los seis segundos caen. */
    firma: { lleva: 'kp', circulo: 1, tregua: 1, haz(P, b, o, deveras) {
      const D = tanda(P, b, o.k), X = P.propio[b]; if (!D) return 'nada'; if (P.eco[b].et < D.et) return 'etapa'; if (D.taller && !taller(P, b)) return 'taller';
      const V = vivas(P, b); if (V.size >= tope(P, b)) return 'tanda'; if (P.t < X.tanda - 1e-6) return en(P, X.tanda - P.t, 'espera');
      if (!aMano(P, b, o.x, o.z)) return 'lejosauto'; const t = T[o.k]; if (!P._hueco(t, o.x, o.z)) return 'terreno';
      const no = paga(P, b, D.$, deveras); if (no || !deveras) return no;
      X.gasto.firmas += suma(D.$); X.tanda = P.t + HOJA.tanda; X.envios.push({ k: o.k, n: D.n, m: V.has(1) ? 2 : 1, x: o.x, z: o.z, hora: P.t + HOJA.sombra, $: D.$ }); poblacion(P); P.di(2, 'firma', b, o.x, o.z, { n: D.n }); return '';
    } },
    /** 4. Se corta el sueldo de ésos, menos el de los que recibieron un tiro recién. */
    echa: { lleva: 'i', haz(P, b, o, deveras) {
      const L = o.ids.filter((i) => contratada(P, i)); if (!L.length) return 'quienes'; const van = L.filter((i) => !conTiros(P, i)); if (!van.length) return en(P, Math.min(...L.map((i) => P.golpeT[i])) + TIROS - P.t, 'tiros'); if (deveras) for (const i of van) P.saca(i); return '';
    } },
    /** 5. El toque que compra. Si en el medio el auto se va o llega alguien armado, la plata vuelve entera. */
    compra: { lleva: 'b', tregua: 1, haz(P, b, o, deveras) {
      const X = P.propio[b], p = o.blanco; if (P.tipo[p] !== T.pueblo || P.bando[p] !== 2 || P.parado[p] & 6) return 'nada'; if (X.compra.p >= 0) return en(P, X.compra.hasta - P.t, 'firmando'); if (auto(P, b) < 0) return 'sinauto'; if (alLado(P, b) !== p) return 'frena'; if (cortan(P, b, p)) return 'guardia';
      const $ = { c: 0, h: precio(P, b), l: 0 }, no = paga(P, b, $, deveras); if (no || !deveras) return no;
      X.compra = { p, hasta: P.t + HOJA.compra, $: $.h }; P.di(b, 'firmo', b, P.x[p], P.z[p], { por: $.h }); P.di(1 - b, 'firmo', b, P.x[p], P.z[p], { por: $.h }); return '';
    } },
  },

  /** El Hard Asset: hay uno solo, y no tira. */
  flanco(P, b) { const i = auto(P, b); return i >= 0 && !P.fuera[i] ? [{ x: P.x[i], z: P.z[i], id: i, vale: 4 }] : []; },
  /** Dos corren a cortarle la firma de un pueblo; y si no tiene con qué pagarles, el asalto espera a que se vayan. */
  trato(P, b) { const X = P.propio[b]; return { ...COMUN.trato(P, b), esperaHasta: X.quiebra, manda: X.compra.p >= 0 ? [{ id: auto(P, b), n: 2 }] : [] }; },
});
