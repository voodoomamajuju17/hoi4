/**
 * El Imperio: los Tanques que más aguantan (`VENTAJA.EFE`, ventajas.js), un poder, el Bosque que Marcha, y una unidad que no tiene nadie más, el Carpincho.
 * Los números están en `HOJA`, y son los de plan/facciones/hojas/EFE.md. Lo que acá no se nombra es lo de todas: el que nunca toca la W ni saca un Carpincho juega, paso por paso, la partida de la ventaja sola (pruebas/propio/EFE.mjs).
 *
 * El monte es un edificio que se pisa (`monte`, tablas.js): chico y flojo mientras crece, y cuando `marca` llega a CRECIDO tiende un piso que tapa a lo propio y frena al ajeno (piso.js). `vence`, en el plantín: a qué hora crece.
 * `P.propio[b]` nace vacío, y recién con la primera W anota: { rumbos: [{ n, x, z, hasta, tandas, falta }], n, plantados }. Un rumbo es una cuadrilla que va plantando hasta un punto, de a una tanda: un plantín cada uno, y a esperar que crezcan, porque la que sigue sale de ésos. Los de la cuadrilla son los que tienen la faena con ese número (`P.tarea`); sin nadie, el rumbo se olvida.
 * Del obrero, `fase`: ESPERA, VA (al lugar `lx, lz`) o CAVA. Del Carpincho, `lazo`: a quién está arreglando, más uno.
 */
import { F, T, BARCO, CELDA, LADO } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { SOLAS } from './ventajas.js';
import { deTipo, enCirculo, quieta, PLANTIN, CRECIDO } from './reglas.js';
import { falta, topeSuyo, notantos } from '../economia.js';
import { alBorde, celdas } from '../edificios.js';
import { camina, golpea, mira2, quieto } from '../obreros.js';
import * as Cuentas from '../cuentas.js';

export const HOJA = Object.freeze({
  cuadrilla: 4, llega: 14, cava: 25, crece: 45, cerca: 24, tapa: 0.5, lejos: 12, frena: 0.5, brote: 120, avisa: 60,   // obreros, como mucho · metros del punto a los que ya está · segundos de pala, y los que tarda en crecer · metros de lo que ya está, a los que se planta · qué parte de lo que tiran de más de `lejos` metros no entra · el paso del ajeno · la vida del plantín (a ojo: lo voltea un Fusilero en lo que tarda en crecer) · metros de algo del otro a los que se le avisa
  topes: Object.freeze([8, 16, 30, 30]),                                      // montes por etapa: FACCIONES.md, parte 3
  arregla: 0.008, manguera: 8, calma: 3,                                      // qué parte de su vida le devuelve por segundo · metros hasta el borde de la máquina · segundos sin recibir un tiro
});
export const ESPERA = 0, VA = 1, CAVA = 2;
const DT = 1 / 20, MITAD = (LADO.monte * CELDA) / 2, PASO = LADO.monte * CELDA + CELDA, OFICIO = 4, ADENTRO = 3, GIROS = 16, PIDE = 3, TARDA = 60, CORRE = 26;   // la cuarta parte del plantín · de un monte al de al lado, con la celda libre que pide `cabe` · la faena de una ley, y el que está escondido (obreros.js) · en cuántas direcciones se busca · metros que tiene que ganar una tanda para que valga plantarla · segundos para llegar a su lugar: después se busca otro · metros que se corre uno adentro del monte para llegar a tirar: tres montes seguidos (a ojo)
const d2 = (x, z, a, c) => Cuentas.cuad(x - a) + Cuentas.cuad(z - c), lejos = (x, z, a, c) => Math.sqrt(d2(x, z, a, c)), $ = { c: 20, h: 0, l: 0 };

/* ---------------------------------------------------------------- preguntas, para la ley, la computadora y la pantalla */
export const montes = (P, b) => P.edis[b].filter((e) => P.tipo[e] === T.monte), crecidos = (P, b) => montes(P, b).filter((e) => P.marca[e] === CRECIDO);
export const topeDe = (P, b) => HOJA.topes[P.eco[b].et - 1];
/** Los de una cuadrilla, también el que corrió a esconderse, que después vuelve. */
export function cuadrilla(P, b, n) { const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if ((P.oficio[i] === OFICIO && P.tarea[i] === n) || (P.oficio[i] === ADENTRO && P.ofi0[i] === OFICIO && P.tarea0[i] === n)) L.push(i); } return L; }
/** ¿Está tapado por su monte? De más de doce metros le entra la mitad. */
export const tapado = (P, i) => { if (!P.enPiso.size || !F.inf[P.tipo[i]] || !F.arma[P.tipo[i]] || P.marcha[i] !== 0 || P.fuera[i]) return false; const L = P.enPiso.get(P.nav.celdaDe(P.x[i], P.z[i])); return L !== undefined && L.some((k) => { const p = P.pisos.get(k); return p.si && p.que === 'monte' && p.b === P.bando[i]; }); };
/** De dónde puede salir un monte: de uno crecido, de un Centro o de un pueblo propio. `r`: hasta dónde, desde el medio. */
const raices = (P, b) => P.edis[b].filter((e) => P.obra[e] >= 1 && (P.tipo[e] === T.pueblo || F.casa[P.tipo[e]] || (P.tipo[e] === T.monte && P.marca[e] === CRECIDO))).map((e) => ({ e, x: P.x[e], z: P.z[e], monte: P.tipo[e] === T.monte, r: HOJA.cerca + (P.tipo[e] === T.monte ? 0 : F.radio[P.tipo[e]]) }));
const prende = (P, b, x, z) => raices(P, b).some((q) => (q.monte ? d2(x, z, q.x, q.z) <= q.r * q.r : alBorde(P, q.e, x, z) <= HOJA.cerca));
/**
 * Dónde va la próxima tanda del que quiere llegar a (x, z): hasta `n` lugares, cada uno el más cercano al punto de los que se puede. `menos`: los que ya están pedidos. `desde`: a cuántos metros del punto está lo que ya creció; lo que no gana terreno no se planta.
 */
export function tanda(P, b, x, z, n, menos = [], desde = Infinity) {
  const R = raices(P, b).sort((p, q) => d2(p.x, p.z, x, z) - d2(q.x, q.z, x, z) || p.e - q.e).slice(0, 6), L = new Map(), dan = [];
  const suma = (X, Z) => { const p = P.ajusta('monte', X, Z), k = `${p.x}:${p.z}`; if (!L.has(k)) { const d = lejos(p.x, p.z, x, z); if (d < desde - PIDE && prende(P, b, p.x, p.z)) L.set(k, { ...p, d }); } };
  for (const q of R) { if (lejos(q.x, q.z, x, z) <= q.r) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) suma(x + i * PASO, z + j * PASO); for (let k = 0; k < GIROS; k++) { const a = Cuentas.atan2(x - q.x, z - q.z) + (k * Math.PI * 2) / GIROS; for (const r of [q.r - 1, q.r - 4, q.r - 8]) suma(q.x + Cuentas.sin(a) * r, q.z + Cuentas.cos(a) * r); } }
  const N = P.nav; for (const p of [...L.values()].sort((p, q) => p.d - q.d || p.x - q.x || p.z - q.z)) {
    if (dan.length >= n) break; if ([...dan, ...menos].some((q) => Math.abs(q.x - p.x) < PASO - 0.5 && Math.abs(q.z - p.z) < PASO - 0.5) || N.zona[0][N.celdaDe(p.x, p.z)] !== N.mayor[0] || P.cabe(b, 'monte', p.x, p.z)) continue; dan.push(p);
  } return dan;
}
/** La máquina propia más golpeada que ese Carpincho tiene a mano y no arregla otro, o -1. */
function golpeada(P, i, ya) {
  const b = P.bando[i]; let m = -1, w = 0.999; for (let a = 0; a < P.cuantas[b]; a++) { const j = P.lista[b][a], t = P.tipo[j]; if (F.clase[t] !== 1 || t === T.cpi || F.red[t] === BARCO || !P.vivo[j] || P.fuera[j] || P.encima[j] || ya.has(j) || P.t - P.golpeT[j] < HOJA.calma) continue; const v = P.hp[j] / P.hpMax[j]; if (v < w && d2(P.x[j], P.z[j], P.x[i], P.z[i]) < Cuentas.cuad(HOJA.manguera + F.radio[t])) { w = v; m = j; } } return m;
}

/* ---------------------------------------------------------------- el monte */
/** 2. Un plantín en su lugar, y a crecer. */
function planta(P, b, r, i) {
  const { x, z } = P.ajusta('monte', P.lx[i], P.lz[i]), e = prende(P, b, x, z) && !P.cabe(b, 'monte', x, z) ? P.crea(b, 'monte', x, z) : -1; if (e < 0) { P.entra(b, 'c', $.c); return; }   // se ocupó mientras cavaba: la comida vuelve
  P.propio[b].plantados = (P.propio[b].plantados ?? 0) + 1; P.marca[e] = PLANTIN; P.vence[e] = P.t + HOJA.crece; P.hp[e] = P.hpMax[e] = HOJA.brote; P.avisa({ q: 'cimientos', id: e, tipo: 'monte', bando: b, x, z }); if (r.hasta < P.t) P.di(b, 'planto', b, x, z); r.hasta = P.vence[e]; r.tandas = Math.max(1, r.tandas);
  const o = 1 - b, R = HOJA.avisa * HOJA.avisa; if (P.edis[o].some((q) => d2(P.x[q], P.z[q], x, z) < R) || P.pueblos.some((p) => d2(P.x[p], P.z[p], x, z) < R)) P.ponMal(b, 'crece', P.vence[e], x, z);
}
const plantines = (P, b) => montes(P, b).filter((e) => P.marca[e] === PLANTIN);
/** 5. Lo que pisan las máquinas del otro. Cada 4 pasos: a la que más corre, en un segundo entero se le escapa. */
function pisan(P, b) {
  const o = 1 - b; for (const e of plantines(P, b)) for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], t = P.tipo[i]; if (F.clase[t] !== 1 || F.red[t] === BARCO || P.fuera[i] || P.flota[i]) continue; const m = MITAD + F.radio[t] * 0.5; if (Math.abs(P.x[i] - P.x[e]) < m && Math.abs(P.z[i] - P.z[e]) < m) { P.mata(e, i); break; } }
}
/** 3. Y lo que ya creció. */
function crecen(P, b) {
  const L = plantines(P, b); for (const e of L) {
    if (P.t + 1e-6 < P.vence[e]) continue;
    P.marca[e] = CRECIDO; P.vence[e] = 0; const v = P.hp[e] / P.hpMax[e]; P.hpMax[e] = F.hp[T.monte]; P.hp[e] = P.hpMax[e] * v; P.tiende(b, { que: 'monte', celdas: celdas(P, 'monte', P.x[e], P.z[e], 1) ?? P.celdas[e], frena: HOJA.frena, tapa: { k: HOJA.tapa, lejos: HOJA.lejos }, x: P.x[e], z: P.z[e], r: MITAD + CELDA, e, gen: P.gen[e] });
  }
  if (!plantines(P, b).length) P.quitaMal(b, 'crece');
}
/** Las celdas de los montes crecidos de ese bando a las que se llega a pie: { k, x, z }. `cual`: sólo las de esos montes. */
const celdasDe = (P, b, cual = () => true) => { const N = P.nav, S = new Set(); for (const p of P.pisos.values()) if (p.b === b && p.que === 'monte' && cual(p.e)) for (const k of p.celdas) if (N.zona[0][k] === N.mayor[0]) S.add(k); return [...S].map((k) => ({ k, x: N.cx(k), z: N.cz(k) })); };
/** De esas, la más cercana a `i`, a menos de `corre` metros, desde donde queda a menos de `R` de (X, Z) y no pegado. `borde`: en vez de la más cercana, la que está más del lado de (X, Z). */
function celdaPara(P, i, L, usa, X, Z, R, corre, borde = false) { let q = null, w = Infinity; for (const c of L) { const d = d2(c.x, c.z, P.x[i], P.z[i]); if (d < corre * corre && !usa.has(c.k)) { const l = d2(c.x, c.z, X, Z), v = borde ? Math.sqrt(l) + 0.3 * Math.sqrt(d) : d; if (v < w && l <= R * R && l > 169) { w = v; q = c; } } } return q; }
/** 3. El que está tapado y sin orden, si le tiran y desde ahí no llega, se corre adentro del monte hasta donde sí. Sin esto pelean nada más que los de adelante, y el monte resta en vez de sumar (medido: 8 peleas parejas). */
function seAcomodan(P, b) {
  const o = 1 - b, L = [...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => P.ord[i] === 0 && tapado(P, i)); if (!L.length) return; const N = P.nav, malos = [...P.lista[o].subarray(0, P.cuantas[o])].filter((j) => P.t - P.tiroT[j] < 3 && !P.fuera[j] && F.clase[P.tipo[j]] !== 2); if (!malos.length) return; let C = null, usa = null;
  for (const i of L) {
    const t = P.tipo[i], R = F.ran[t] - 0.5; let e = -1, w = R + CORRE; for (const j of malos) if (F.contra[t][P.tipo[j]] > 0) { const d = lejos(P.x[i], P.z[i], P.x[j], P.z[j]); if (d < w) { w = d; e = j; } } if (e < 0 || w <= R) continue;
    if (!C) { C = celdasDe(P, b); usa = new Set(L.map((q) => N.celdaDe(P.x[q], P.z[q]))); } const q = celdaPara(P, i, C, usa, P.x[e], P.z[e], R - 0.5, CORRE); if (q) { usa.add(q.k); P.orden(b, { q: 'mover', ids: [i], x: q.x, z: q.z }); }
  }
}
/** 1. Cada cuadrilla, una vez por segundo: cuando creció lo de antes, los lugares que siguen, uno para cada uno. */
function rumbos(P, b) {
  const X = P.propio[b]; for (const r of [...X.rumbos]) {
    const L = cuadrilla(P, b, r.n), fin = (que) => { if (que) P.di(b, que, b, r.x, r.z); X.rumbos.splice(X.rumbos.indexOf(r), 1); }; if (!L.length) { fin(); continue; }
    const S = L.filter((i) => P.oficio[i] === OFICIO), ocupados = S.filter((i) => P.fase[i] !== ESPERA); for (const i of ocupados) if (P.fase[i] === VA && P.espera[i] > TARDA) P.fase[i] = ESPERA; if (!S.length || ocupados.length) continue; if (r.tandas && montes(P, b).some((e) => lejos(P.x[e], P.z[e], r.x, r.z) <= HOJA.llega)) { fin('llego'); continue; } if (P.t < r.hasta) continue;   // plantado el último, ya se vuelven: crece solo
    const d = crecidos(P, b).reduce((m, e) => Math.min(m, lejos(P.x[e], P.z[e], r.x, r.z)), Infinity);
    const hay = topeDe(P, b) - montes(P, b).length; if (hay <= 0) { fin('lleno'); continue; }
    const pedidos = X.rumbos.flatMap((q) => (q === r ? [] : cuadrilla(P, b, q.n).filter((i) => P.oficio[i] === OFICIO && P.fase[i] !== ESPERA).map((i) => ({ x: P.lx[i], z: P.lz[i] })))), V = tanda(P, b, r.x, r.z, Math.min(hay - pedidos.length, S.length), pedidos, r.tandas ? d : Infinity); if (!V.length) { fin(r.tandas && d < 2 * HOJA.cerca ? 'llego' : 'trabado'); continue; }
    r.tandas++; for (const v of V) { let m = -1, w = Infinity; for (const i of S) { const q = d2(P.x[i], P.z[i], v.x, v.z); if (P.fase[i] === ESPERA && q < w) { w = q; m = i; } } if (m < 0) break; P.lx[m] = v.x; P.lz[m] = v.z; P.fase[m] = VA; P.espera[m] = 0; }
    for (const i of S) if (P.fase[i] === ESPERA) { P.lx[i] = V[0].x; P.lz[i] = V[0].z; }   // el que quedó sin lugar, al lado
  }
}

/* ---------------------------------------------------------------- la computadora */
const IA = Object.freeze({ et: 2, adelante: 28, quedan: 15, van: 2, comida: 200, atras: 10, cura: 0.45, sano: 0.92, busca: 130, corre: 13, yendo: 30, ve: 66, sale: 2.2, parejo: Object.freeze([0.8, 1.3]), lejos: 110, encima: 45, repliega: 80, dura: 40, vuelve: 60, junta: 55, huye: 80, guardia: 400 });   // desde qué etapa (antes, la comida es para pasar a Villa: plantando en Campamento llegaba dos minutos después), a cuántos metros del pueblo del frente, con cuántos obreros en lo suyo, de a cuántos y con qué comida · lo del Carpincho · a cuántos metros vale correrse hasta un árbol con el otro ya a tiro, y todavía no, y desde qué distancia del monte cuenta · cuántos segundos queda de su cuenta · con cuánto enfrente, contra lo suyo, el grueso lo espera adentro del monte, desde qué distancia lo ve venir, a cuánto ya lo tiene encima, cuánto se corre para atrás, cuántos segundos lo espera, y en cuántos más no vuelve a esperar: el que se queda pierde los pueblos · a cuántos metros de un monte se cuenta lo propio que puede pelear ahí · con el otro a cuántos metros, y más que lo que los cuida, los obreros largan la pala · cuánta tropa, en plata, tiene que haber en un pueblo para plantarle delante/** Adónde conviene un monte ahora: adelante de los pueblos propios más adelantados, si ahí hay tropa, que lo usa y cuida a los que plantan. Con lugar para el Nido en el medio, que así le tira al que cruza los árboles despacio: con el monte pegado al pueblo levantaba la mitad. Con el otro cerca, sólo si lo de uno alcanza. Plantando en cualquier lado gastaba más de lo que el monte devolvía (medido, 20 partidas). */
function adonde(E) {
  const P = E.P, b = E.bando, o = 1 - b, M = montes(P, b), quieto = (x, z) => { const v = P.pesa(o, x, z, 85); return !(v > 0) || P.pesa(b, x, z, 45) > 1.5 * v; }, mios = P.pueblos.filter((p) => P.bando[p] === b && !E.islas.has(p) && !E.allende(p)).sort((p, q) => E.adel(P.x[q], P.z[q]) - E.adel(P.x[p], P.z[p]) || p - q);
  const falta = (x, z, n) => M.filter((e) => d2(P.x[e], P.z[e], x, z) < 900).length < n && quieto(x, z) && { x, z }, en = (p, n) => p !== undefined && P.pesa(b, P.x[p], P.z[p], 60) > IA.guardia && falta(P.x[p] + E.ax * IA.adelante, P.z[p] + E.az * IA.adelante, n), [uno, dos] = mios;
  return en(uno, 4) || en(dos, 2) || null;
}
/** Los de a pie que tienen un árbol a mano, tiran desde ahí, quietos: si el otro ya los alcanza, el que esté al lado y desde donde llegue; si viene, se meten antes de que llegue. Los que ya están adentro se acomodan solos. Sólo en los montes donde lo de uno alcanza: clavados ahí de a pocos contra un ejército, al lado de sus montes perdía casi el triple que el otro (medido, 20 partidas). */
function adentro(E) {
  const P = E.P, b = E.bando, o = 1 - b, t = P.t, V2 = IA.ve * IA.ve, C = crecidos(P, b).filter((e) => { const v = P.pesa(o, P.x[e], P.z[e], IA.ve); return v > 0 && v < IA.parejo[1] * P.pesa(b, P.x[e], P.z[e], IA.junta); }); if (!C.length) return; const N = P.nav, usa = new Set(), malos = [...P.lista[o].subarray(0, P.cuantas[o])].filter((i) => F.arma[P.tipo[i]] && !P.fuera[i] && C.some((e) => d2(P.x[i], P.z[i], P.x[e], P.z[e]) < V2)); if (!malos.length) return; let L = null;
  for (const i of E.ej) {
    const T0 = P.tipo[i], u = E.de.get(i); if (!F.inf[T0] || !u || u.cura >= 0 || u.sq?.st === 'huye' || P.fuera[i]) continue; let e = -1, w = 1e9, corto = false; for (const j of malos) { const d = lejos(P.x[i], P.z[i], P.x[j], P.z[j]); if (d < F.ran[P.tipo[j]] + 4) corto = true; if (F.contra[T0][P.tipo[j]] > 0 && d < w) { w = d; e = j; } } if (e < 0 || (!corto && u.sq?.st === 'va')) continue;   // el que va por algo no se para a esperar a nadie
    const R = F.ran[T0] - 1; if (tapado(P, i) && C.some((e) => d2(P.x[i], P.z[i], P.x[e], P.z[e]) < 225)) { usa.add(N.celdaDe(P.x[i], P.z[i])); if (w <= R + 13) { u.sale = t + IA.sale; u.o = ''; } continue; }
    const q = celdaPara(P, i, (L ??= celdasDe(P, b, (e) => C.includes(e))), usa, P.x[e], P.z[e], corto ? R : Math.max(R, w - 6), corto ? IA.corre : IA.yendo, !corto); if (!q) continue; usa.add(q.k); u.sale = t + IA.sale; u.o = ''; if (d2(P.x[i], P.z[i], q.x, q.z) > 2) E.mandale([i], { q: 'mover', x: q.x, z: q.z }, 2, 2); else if (P.marcha[i] !== 0) P.orden(b, { q: 'parar', ids: [i] });
  }
}
/** Si lo que viene es parecido a lo suyo y hay árboles atrás, lo espera ahí adentro: el grueso se corre hasta el monte más cercano, siempre que llegue antes de que le tiren. Al que es menos lo va a buscar, y del que es mucho más se va, como siempre: 1.200 en el monte contra 1.800 pierden igual (medido, 3 peleas). */
function espera(E) {
  const P = E.P, b = E.bando, o = 1 - b, t = P.t, M = E.main, [a, z] = IA.parejo; if (!M.ids.length || M.st === 'huye' || M.T?.c !== undefined) return; const hay = P.pesa(o, M.cx, M.cz, IA.lejos), mio = E.suma(M.ids); if (!(hay > a * mio && hay < z * mio)) return; const de = E.tArbol ?? -999; if (t > de + IA.dura) { if (t < de + IA.dura + IA.vuelve) return; E.tArbol = t; }
  const encima = P.pesa(o, M.cx, M.cz, IA.encima) > 0.15 * mio; let m = null, w = encima ? IA.corre * 2 : IA.repliega; for (const e of crecidos(P, b)) { const d = lejos(P.x[e], P.z[e], M.cx, M.cz); if (d < w && !(P.pesa(o, P.x[e], P.z[e], 35) > 0)) { w = d; m = e; } } if (m === null) return;
  if (M.st === 'va') E.aguanta(M, P.x[m], P.z[m]); else if (w < 45) { M.x = P.x[m]; M.z = P.z[m]; } M.foco = null; M.firme = true; M.tc = t + 2.5; E.tNo = Math.max(E.tNo, t + 6);
}
/** Si donde plantan se viene el otro y no hay quién los cuide, los obreros largan la pala: el general los manda a juntar. Sin esto se le morían el doble (medido, 20 partidas). */
function vuelvan(E) {
  const P = E.P, b = E.bando, o = 1 - b; for (const r of P.propio[b].rumbos) { const L = cuadrilla(P, b, r.n).filter((i) => P.oficio[i] === OFICIO && (P.pesa(o, P.x[i], P.z[i], IA.huye) > P.pesa(b, P.x[i], P.z[i], 45) || P.pesa(o, r.x, r.z, IA.huye) > P.pesa(b, r.x, r.z, 45))); if (L.length) P.orden(b, { q: 'parar', ids: L }); }
}
/** Un rumbo por vez, con dos obreros y si quedan bastantes juntando. */
function gesto(E) {
  const P = E.P, b = E.bando, X = P.propio[b]; if (X.rumbos) { espera(E); adentro(E); vuelvan(E); } if (P.eco[b].et < IA.et || E.alarma || X.rumbos?.length || P.eco[b].r.c < IA.comida || topeDe(P, b) - montes(P, b).length < IA.van) return;
  const W = E.sirven(); if (W.length < IA.quedan + IA.van) return; const g = adonde(E); if (!g) return; const ids = W.filter((i) => P.oficio[i] <= 1).sort((i, j) => E.dista(i, g) - E.dista(j, g) || i - j).slice(0, IA.van); if (ids.length === IA.van) P.orden(b, { q: 'propio', v: 'bosque', ids, ...g });
}
/** Los Carpinchos van atrás del grueso, y el Tanque golpeado va hasta ellos en vez de volver a casa. */
function maneja(E, ids) {
  const P = E.P, b = E.bando, t = P.t, quietos = ids.filter((i) => P.lazo[i]); ids.forEach((i, k) => { if (!quietos.includes(i)) E.mandale([i], { q: 'mover', ...E.detras(IA.atras + 6 * (k >> 1), k % 2 ? 7 : -7) }, 10); });
  for (const j of E.ej) { const u = E.de.get(j), v = P.hp[j] / P.hpMax[j]; if (!u || F.clase[P.tipo[j]] !== 1 || F.precio[P.tipo[j]] < 100 || v > (u.arregla ? IA.sano : IA.cura)) { if (u?.arregla) { u.arregla = 0; u.o = ''; } continue; }
    let m = -1, w = IA.busca * IA.busca; for (const i of ids) { const d = d2(P.x[i], P.z[i], P.x[j], P.z[j]); if (d < w && !(P.pesa(1 - b, P.x[i], P.z[i], 45) > 0)) { w = d; m = i; } } if (m < 0) { if (u.arregla) { u.arregla = 0; u.o = ''; } continue; }
    u.arregla = 1; u.sale = t + 1.5; if (u.cura >= 0) { u.cura = -1; u.o = ''; } if (w > 36) E.mandale([j], { q: 'mover', x: P.x[m], z: P.z[m] }, 5, 2);
  }
}

export default congela({
  ...SOLAS.EFE,
  motivos: ['raiz', 'nohaydonde'],
  suyas: { cpi: { de: 'fabrica', et: 2 }, monte: { et: 1, tope: [...HOJA.topes], verbo: 'bosque' } },
  ia: { ...SOLAS.EFE.ia, gesto, maneja, unica: { k: 'cpi', cuantas: (E) => Math.min(3, Math.floor(((E.n.tan ?? 0) + 2) / 3)), desde: 0, parte: 0.3 } },
  /** 2 y 6. El monte no se arrima a la base como un edificio: sale de otro monte, de un Centro o de un pueblo. */
  donde(P, b, k, x, z, fino) { if (k !== 'monte') return COMUN.donde(P, b, k, x, z, fino); if (fino) return ''; return x !== undefined && !prende(P, b, x, z) ? 'lejos' : montes(P, b).length >= topeDe(P, b) ? notantos(P, b, k, topeDe(P, b)) : ''; },
  hace: {
    /** 1. Hasta cuatro obreros, de los elegidos o el más a mano, y a plantar hasta ahí. Lo que cuesta se paga plantín por plantín. */
    bosque: { lleva: 'Ip', haz(P, b, o, deveras) {
      if (enCirculo(P, b, o.x, o.z, 'monte')) return 'circulo'; const cerca = (L) => L.filter((i) => P.vivo[i] && P.tipo[i] === T.obr).sort((i, j) => d2(P.x[i], P.z[i], o.x, o.z) - d2(P.x[j], P.z[j], o.x, o.z) || i - j); let L = cerca(o.ids).slice(0, HOJA.cuadrilla); if (!L.length) L = cerca([...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => P.oficio[i] <= 1)).slice(0, 1); if (!L.length) return 'quienes';
      const hay = topeDe(P, b) - montes(P, b).length; if (hay <= 0) return notantos(P, b, 'monte', topeDe(P, b)); const no = falta(P, b, $); if (no) return no; if (!raices(P, b).length) return 'raiz'; if (!tanda(P, b, o.x, o.z, 1).length) return 'nohaydonde'; if (!deveras) return '';
      const X = P.propio[b]; X.rumbos ??= []; X.n = (X.n ?? 0) % 9999 + 1; const r = { n: X.n, x: o.x, z: o.z, hasta: 0, tandas: 0, falta: 0 }; X.rumbos.push(r); for (const i of L) { P.tomaFaena(i, r.n, P.x[i], P.z[i]); P.fase[i] = ESPERA; } rumbos(P, b); return '';
    } },
  },
  /** 2. Lo que hace cada uno de la cuadrilla en este paso. `false`: terminó, y vuelve solo a lo que estaba haciendo. */
  faena(P, i) {
    const b = P.bando[i], r = P.propio[b].rumbos?.find((q) => q.n === P.tarea[i]); if (!r) return false; const x = P.lx[i], z = P.lz[i], d = d2(P.x[i], P.z[i], x, z);
    if (P.fase[i] === ESPERA) { if (d > 64) camina(P, i, x, z); else quieto(P, i); return true; }
    if (P.fase[i] === VA) { P.espera[i] += DT; if (d > 6) { camina(P, i, x, z); return true; } if (falta(P, b, $)) { quieto(P, i); if (!r.falta) { r.falta = 1; P.di(b, 'sincomida', b, x, z); } P.espera[i] = 0; return true; } r.falta = 0; P.paga(b, $); P.fase[i] = CAVA; P.espera[i] = 0; }
    if (d > 25) { camina(P, i, x, z); return true; } mira2(P, i, x + 0.01, z); golpea(P, i, x, z); if ((P.espera[i] += DT) < HOJA.cava) return true; P.fase[i] = ESPERA; P.espera[i] = 0; planta(P, b, r, i); return true;
  },
  /** El piso se levanta con su monte. Y el Carpincho que arregla no tira. */
  paso(P, b) {
    if (P.propio[b].rumbos) pisan(P, b);
    for (const p of P.pisos.values()) if (p.b === b && p.que === 'monte' && (!P.vivo[p.e] || P.gen[p.e] !== p.gen)) P.destiende(p.id);
    const ya = new Set(); for (const i of deTipo(P, b, T.cpi)) { const j = quieta(P, i) ? golpeada(P, i, ya) : -1; P.lazo[i] = j + 1; if (j >= 0) { ya.add(j); P.mudo[i] = 1; } }
  },
  segundo(P, b) {
    COMUN.segundo(P, b); if (P.propio[b].rumbos) { crecen(P, b); if (P.enPiso.size) seAcomodan(P, b); if (P.propio[b].rumbos.length) rumbos(P, b); }
    // el Carpincho que se quedó sin orden se planta de guardia: no se va detrás de nadie, que arreglar es estar quieto
    for (const i of deTipo(P, b, T.cpi)) { if (P.ord[i] === 0 && !P.fuera[i]) P.orden(b, { q: 'guardia', ids: [i] }); const j = P.lazo[i] - 1; if (j >= 0 && P.vivo[j] && P.bando[j] === b) P.hp[j] = Math.min(P.hpMax[j], P.hp[j] + P.hpMax[j] * HOJA.arregla); }
  },
  cayo(P, b, id, por, bd) { if (bd === 1 - b && P.bando[id] === b && P.tipo[id] === T.monte) P.di(2, P.marca[id] === CRECIDO ? 'volteado' : 'pisado', b, P.x[id], P.z[id]); return false; },

  /** El tapado, para el otro, vale como si fueran 1,4: así cuenta si le conviene entrar. */
  pesa(P, b, i) { const v = COMUN.pesa(P, b, i); return v > 0 && tapado(P, i) ? v * 1.4 : v; },
  trato(P, b) {
    const manda = montes(P, b).filter((e) => P.marca[e] === PLANTIN && P.vence[e] - P.t > 5).map((e) => ({ x: P.x[e], z: P.z[e], n: 1, con: 'rueda', hasta: P.vence[e] }));
    return { ...COMUN.trato(P, b), manda, primero: deTipo(P, b, T.cpi) };
  },
});
