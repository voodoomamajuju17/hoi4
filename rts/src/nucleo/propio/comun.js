/**
 * La ley común: lo que el juego hace siempre. Es la que rige sin facciones, y de la que copia cada facción lo que no cambia: `export default congela({ ...COMUN, lo suyo })`.
 * Una ley no guarda nada: es un objeto congelado de datos y funciones, y lo que cambia vive en `P` (lo de ella sola, en `P.propio[b]`). Qué puede tocar cada función, qué recibe y qué contesta: CONTRATO.md, parte 4.
 * Acá se hace la misma cuenta y en el mismo orden que se hacía en cada archivo: si cambia un decimal, se corren todas las partidas (pruebas/propio/viejas.mjs).
 */
import { F, T, TIPOS, REC, UNI, EDI, ETAPAS, MEJORAS, SUBE, POB, CENTROS, CURA, JUNTA, PUEBLO, SOCORRO, LADO } from '../datos.js';
import { alcance, cuidaAlgo, cuentaDe, sirveDeposito, seDescarga, alBorde, funda, celdas } from '../edificios.js';
import { enLaOrilla } from '../agua/cruce.js';
import { fuerza, cuantosCentros, nace } from '../economia.js';
import { asigna, elige, SUBIDO } from '../obreros.js';
import * as Cuentas from '../cuentas.js';

const NINGUNO = Object.freeze([]), ROBOT = Object.freeze({ sale: Object.freeze(['obr']) }), SOLO = Object.fromEntries(Object.keys(UNI).map((k) => [k, Object.freeze([k])])), VACIO = 2;
const es = (tabla, k) => Object.hasOwn(tabla, k);
/** Lo que dice la tabla: desde qué etapa, cuánto sale y cuánto tarda. */
function tabla(P, b, k) {
  const S = P.eco[b]; if (k === 'etapa') { const E = ETAPAS[S.et + 1]; return E ? { et: 1, $: { ...E.$ }, t: E.t } : null; }
  if (es(MEJORAS, k)) { const M = MEJORAS[k], n = S.mej[k]; return n < M.$.length ? { et: M.et[n], $: { ...M.$[n] }, t: M.t[n] } : null; }
  const d = es(UNI, k) ? UNI[k] : es(EDI, k) ? EDI[k] : null; if (!d) return null; if (d.et >= 9) return d.mar > 0 && P.mapa.agua ? { et: d.mar, $: { ...d.$ }, t: d.t } : null;   // lo del mar existe sólo donde hay agua, y lo tienen todas
  if (k !== 'tan' || !S.mej.serie) return { et: d.et, $: { ...d.$ }, t: d.t };
  const p = SUBE.serie.precio; return { et: d.et, $: { c: Math.round(d.$.c * p), h: Math.round(d.$.h * p), l: Math.round(d.$.l * p) }, t: d.t * SUBE.serie.t };
}

export const COMUN = congela({
  clave: 'COMUN',
  /* ---------------------------------------------------------------- datos */
  ventaja: null,                                                             // los números en los que ésta es mejor: ventajas.js
  miedo: null, viaja: true, caja: null, da: PUEBLO.da, seQueda: true, restos: false, motivos: [], hace: {},
  campo: { huerta: { k: 'c', siembra: JUNTA.siembra, resiembra: JUNTA.resiembra, lug: JUNTA.huerta, rinde: JUNTA.rindeHuerta, clase: 'trigal' } },
  ia: { manera: null, gesto: null, sirve: null, ordena: null, aparte: null, base: null, lugares: null, guarda: null },

  /* ---------------------------------------------------------------- qué tiene, cuánto sale y dónde va */
  cosa(P, b, k) {
    const c = tabla(P, b, k), V = P.ley[b].ventaja; if (!c || !V) return c;
    if (V.precio[k]) for (const r of REC) c.$[r] = Math.round(c.$[r] * V.precio[k]); c.t *= V.tarda[k] ?? 1; if (V.et[k] < c.et) c.et = V.et[k]; return c;
  },
  sale(P, e, k) { const de = TIPOS[P.tipo[e]]; return es(UNI, k) ? (UNI[k].de === de ? SOLO[k] : null) : (es(MEJORAS, k) ? MEJORAS[k].de : k === 'etapa' ? 'centro' : null) === de ? NINGUNO : null; },
  /** La que se está haciendo ya ocupa su lugar. El techo sube con el segundo Centro. */
  cupo(P, b) {
    let usa = 0, hay = 0; for (let a = 0; a < P.cuantas[b]; a++) usa += F.pob[P.tipo[P.lista[b][a]]];
    for (const e of P.edis[b]) { if (P.obra[e] >= 1 && !(P.parado[e] & 1)) hay += F.cupo[P.tipo[e]]; const q = P.cola[e][0]; if (q?.va) for (const k of q.sale) usa += UNI[k].pob; }
    return { usa, hay, max: POB + CENTROS.techo * Math.max(0, Math.min(CENTROS.tope, cuantosCentros(P, b, true)) - 1) };
  },
  donde(P, b, k, x, z, fino) {
    if (!fino) { if (x !== undefined) { const a = alcance(P, b, x, z); if ((a.centro === Infinity && a.pueblo === Infinity && a.otro === Infinity) || (EDI[k].def && !cuidaAlgo(a))) return 'lejos'; } return k === 'centro' && cuantosCentros(P, b) >= CENTROS.tope ? 'maximo' : ''; }
    if (EDI[k].def && cuentaDe(P, b, x, z) === undefined) return 'tope'; if (F.muelle[T[k]]) return enLaOrilla(P, celdas(P, k, x, z), LADO[k]) ? '' : 'orilla'; if (k === 'deposito') return sirveDeposito(P, b, x, z); return k === 'huerta' && !seDescarga(P, b, x, z) ? 'sindescarga' : '';
  },

  /* ---------------------------------------------------------------- juntar */
  baja(P, b, c) { let m = -1, md = JUNTA.baja; for (const e of P.edis[b]) if (F.baja[P.tipo[e]] && P.obra[e] >= 1) { const d = alBorde(P, e, c.x, c.z); if (d < md) { md = d; m = e; } } return m; },
  rinde(P, b, c) { return c.rinde; },
  faena() { return false; },

  /* ---------------------------------------------------------------- pueblos, cura y golpe */
  toma(P, b, p) { return P.bando[p] === VACIO && fuerza(P, b, P.x[p], P.z[p], PUEBLO.cerca) > 0 ? 1 / PUEBLO.toma : 0; },
  /** Al lado de un Centro o de un pueblo propio, la tropa que hace rato que no pelea se cura sola. */
  cura(P, b, i) { if (!F.arma[P.tipo[i]]) return 0; for (const e of P.edis[b]) if ((P.tipo[e] === T.centro || P.tipo[e] === T.pueblo) && P.obra[e] >= 1 && Cuentas.cuad(P.x[e] - P.x[i]) + Cuentas.cuad(P.z[e] - P.z[i]) < Cuentas.cuad(CURA.cerca)) return CURA.ritmo; return 0; },
  golpe(P, b, v) { return v; },

  /* ---------------------------------------------------------------- momentos */
  /** Con qué cuaderno empieza: lo que devuelve queda en `P.propio[b]` antes de que se funde nada. */
  anota() { return {}; },
  arranca(P, b, vuelta, { caja, obreros }) {
    const { x, z } = P.mapa.bases[b]; if (!vuelta) { Object.assign(P.eco[b].r, caja); funda(P, b, 'centro', x, z); return; }
    const s = x < 0 ? 1 : -1; for (let j = 0; j < obreros; j++) { const i = P.crea(b, 'obr', x + s * 12.5, z + (j - (obreros - 1) / 2) * 2.4, (s * Math.PI) / 2); if (i < 0) continue; const c = j % 5 < 3 ? 'c' : 'h'; let k = elige(P, b, P.x[i], P.z[i], c); if (k < 0) k = elige(P, b, P.x[i], P.z[i], null); if (k >= 0) asigna(P, i, k); }
  },
  paso() {},
  /** Con una casa en pie, lo que su ventaja le da sin hacer nada; y el socorro: el que se quedó sin nada junta de a poco para un obrero o para una Huerta (ver SOCORRO). El que va subido a una máquina no cuenta: no trabaja. */
  segundo(P, b) {
    const casa = P.edis[b].find((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1); if (casa === undefined) return; const S = P.eco[b], V = P.ley[b].ventaja, X = P.propio[b];
    if (V?.entra) for (const [k, n] of V.entra) P.entra(b, k, n); if (V?.regala) { X.regalo = (X.regalo ?? 0) + 1; if (X.regalo >= V.regala && S.pob < S.cupo && nace(P, casa, ROBOT)) X.regalo = 0; }   // sin lugar, espera en la puerta
    let hay = false; for (let a = 0; a < P.cuantas[b] && !hay; a++) { const i = P.lista[b][a]; hay = P.tipo[i] === T.obr && P.oficio[i] !== SUBIDO; } hay ||= P.edis[b].some((e) => P.cola[e].some((q) => q.k === 'obr'));
    const k = !hay ? 'c' : !P.campos.some((c) => c.q > 0 && c.baja[b] >= 0) ? 'h' : null, tope = k === 'c' ? UNI.obr.$.c : EDI.huerta.$.h; if (k && S.r[k] < tope) P.entra(b, k, Math.min(SOCORRO, tope - S.r[k]));
  },
  cayo() { return false; },
  /** Qué se hace con una orden de siempre: '' sigue, un motivo la niega, '~motivo' la guarda, otra orden la cambia. Sólo mira: se la llama también para saber si se puede. Siempre contesta algo. */
  contesta() { return ''; },
  /** Esa orden, que ya pasó por `contesta`, salió (`va`: la que se cumplió) o quedó para después (`va`: null; `luego`: el motivo). Acá se anota. */
  hecho() {},

  /* ---------------------------------------------------------------- para la computadora */
  /** Lo que vale ahora esa unidad propia: entera, su precio; golpeada, la parte de vida que le queda. Con -1, lo que vale el bando fuera de su tropa. */
  pesa(P, b, i) { return i >= 0 && F.arma[P.tipo[i]] ? (F.precio[P.tipo[i]] * P.hp[i]) / P.hpMax[i] : 0; },
  /** Por dónde le duele a este bando: `[{ x, z, id, vale }]`. `id`, si es algo que se rompe o que camina; -1, un lugar. `vale`: 1, como un edificio cualquiera; 1,4, como un Depósito. */
  flanco() { return []; },
  /**
   * Cómo conviene jugar contra este bando; lo lee la computadora del otro cada vez que decide. `puntas`: 2, que entre por dos lados a la vez · `abierto`: que marche en tres filas separadas, para que un golpe no agarre a todos
   * `congente`: cuánto a pie por cada vehículo, en plata · `esperaHasta`: hasta qué hora no empieza nada · `noEntrar`: `[{ x, z, r }]`, donde no va ningún grupo salvo a defender
   * `estorba`: `[{ x, z, r, cuesta, id }]`, donde pasar sale caro: `cuesta`, en metros de rodeo que vale la pena dar; `id`, lo que hay que romper para que deje de estorbar, o -1
   * `sale`: `[{ x, z, r }]`, una marca de la que hay que salir ya: ésta se mira cuatro veces por segundo, y salen los de adentro que no pueden tirar
   * `deja`: cuántos a pie conviene dejar parados al lado de cada pueblo propio · `manda`: `[{ id, n }]`, a qué unidad suya hay que correr ya, y con cuántos
   */
  trato() { return { puntas: 1, abierto: false, congente: 0, esperaHasta: 0, noEntrar: [], estorba: [], sale: [], deja: 0, manda: [] }; },
});

/** Congela una ley entera y revisa que esté completa: con todas las claves de la común, ninguna de más, y cada una de lo que tiene que ser. Una ley sin congelar anda en la partida y se rompe al volver atrás en una repetición, que copia el estado. */
export function congela(ley) {
  const mal = (q) => { throw new Error(`ley ${ley.clave}: ${q}`); }, hondo = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { if (ArrayBuffer.isView(v)) mal('los arreglos con tipo no se congelan'); Object.freeze(v); for (const k of Object.keys(v)) hondo(v[k]); } return v; };
  if (ley.clave !== 'COMUN') {
    for (const k of Object.keys(COMUN)) if (!(k in ley)) mal(`falta ${k}`); else if (typeof COMUN[k] === 'function' && typeof ley[k] !== 'function') mal(`${k} tiene que ser una función`);
    for (const k of Object.keys(ley)) if (!(k in COMUN)) mal(`${k} no se usa en ningún lado`); for (const k of Object.keys(ley.ia)) if (!(k in COMUN.ia)) mal(`ia.${k} no se usa en ningún lado`);
    for (const [v, h] of Object.entries(ley.hace)) if (!/^[a-z]{1,12}$/.test(v) || typeof h.haz !== 'function' || !/^[iplbknIPLBKN]*$/.test(h.lleva)) mal(`el verbo ${v} está mal escrito`);
  }
  return hondo(ley);
}
