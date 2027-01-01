/**
 * Una facción de mentira, PRB: reglas tontas, inventadas para que cada gancho de CONTRATO.md se use de verdad al menos una vez. No es de ninguna de las diez, no está en `src/` y no se juega nunca.
 * Sirve de ejemplo de cómo se escribe una ley, y `ley.mjs` le pasa las mismas pruebas que les va a pasar a todas. `VECES` cuenta cuántas veces llamó el núcleo a cada función, y de qué manera contestó: ninguna puede quedar en cero.
 */
import { LEYES } from '../../src/nucleo/propio/index.js'; import { COMUN, congela } from '../../src/nucleo/propio/comun.js';
import { enTregua, enCirculo, conTiros, quieta, entre, enMonte, tomaPor, cadaCerca, cercano, deTipo, PLANTIN, AMEDIAS, CRECIDO } from '../../src/nucleo/propio/reglas.js'; import { redondel } from '../../src/nucleo/propio/piso.js';
import { F, T, UNI } from '../../src/nucleo/datos.js'; import { funda, seDescarga } from '../../src/nucleo/edificios.js'; import { rehaceCampos, camina, mira2, golpea, quieto } from '../../src/nucleo/obreros.js'; import { dana } from '../../src/nucleo/combate.js';
import * as Cuentas from '../../src/nucleo/cuentas.js';

export const VECES = {}, forma = (k) => { VECES[k] = (VECES[k] ?? 0) + 1; };
/** Los edificios del otro que se pueden tocar con un verbo que respeta el círculo: los que puso, o tomó, lejos de su casa. Los primeros de la lista son siempre el Centro y lo que tiene pegado. */
const afuera = (P, b) => P.edis[1 - b].filter((e) => !enCirculo(P, b, P.x[e], P.z[e]));
const uno = (P, b, si) => { for (let a = 0; a < P.cuantas[b]; a++) if (si(P.lista[b][a])) return P.lista[b][a]; return -1; }, cerca = (P, b, tipo, x, z, r) => { for (const e of P.edis[b]) if (P.tipo[e] === tipo && P.obra[e] >= 1 && P.alBorde(e, x, z) < r) return e; return -1; };
const SEIS = Object.freeze(['fus', 'fus', 'fus', 'fus', 'at', 'at']), NADIE = Object.freeze([]), UNO = Object.fromEntries(Object.keys(UNI).map((k) => [k, Object.freeze([k])])), NO_TIENE = new Set(['exp', 'fabrica', 'arsenal', 'armas', 'serie']);
const PAUSA = 1, ZANJA = 3, JURADA = 77, RETENIDA = 78;       // `marca` de una unidad apagada · bit 1 del suelo · las marcas que jugando no se juntan nunca: la de la que jura, que pone `pone`, y la de la que no se va, que pone la prueba de la pantalla

const PRB = {
  ...COMUN, clave: 'PRB', miedo: { fus: 1, tan: 2, bar: 1 }, viaja: false, da: 0.5, seQueda: false, restos: true, motivos: ['noseva', 'lleno', 'fama'],
  campo: { ...COMUN.campo, monte: { k: 'h', siembra: 150, resiembra: null, lug: 3, rinde: 1.5, clase: 'trigal' } },
  suyas: { jia: { de: 'cuartel', et: 1, tope: [2, 3, 4, 4] },               // la única: un renglón, y sale
    // el edificio único (unico.js), con un poco de cada cosa: saca solo, clona, da un pelotón, abre los tramos que se arrastran y la torre que va pegada, y una mejora de la Vivienda
    muralla: { et: 2, tope: 1, saca: { k: 'dro', cada: 45, tope: 3 }, clona: 'cuartel' }, dro: { de: 'muralla', et: 2, con: 'muralla' }, tramo: { et: 2, tope: 8, pide: 'muralla', linea: 1, junta: ['tramo', 'torreon'], sucasa: 110, aguanta: { seg: 20, calma: 60 } }, torreon: { et: 2, tope: 2, pegado: ['tramo'] }, parapeto: { et: 2, sobre: 'vivienda' },
    maf: { de: 'muralla', et: 2, salen: ['maf', 'maa'], grupo: 1, tope: 2, repone: 0.6 }, maa: { de: 'muralla', et: 2, con: 'maf' } },
  mejoras: { turno: { en: 'muralla', et: 2, $: { c: 0, h: 60, l: 0 }, t: 10, cada: { dro: 30 }, anda: { fus: 1.1 }, tarda: { fus: 0.8 }, precio: { fus: 0.9 } } },
  /* ---- qué tiene */
  cosa(P, b, k, en) {
    if (NO_TIENE.has(k)) return null;
    if (k === 'leg') return { et: 1, $: { c: 220 + 20 * P.propio[b].legiones, h: 90, l: 0 }, t: 30 }; if (k === 'bar') return { et: 1, $: { c: 90, h: 120, l: 0 }, t: 25 }; if (k === 'arp') return { et: 2, $: { c: 100, h: 180, l: 0 }, t: 25 }; if (k === 'age') return { et: 1, $: { c: 0, h: 60, l: 0 }, t: 12 }; if (k === 'car') return { et: 1, $: { c: 30, h: 30, l: 0 }, t: 15 };
    if (k === 'monte') return { et: 1, $: { c: 20, h: 0, l: 0 }, t: 8, verbo: true };   // sólo con la W
    if (k === 'andamio') return { et: 1, $: { c: 0, h: 0, l: 0 }, t: en?.e >= 0 && P.marca[en.e] ? 20 : 12, verbo: true }; if (k === 'templo') return { et: 1, $: { c: 0, h: 60 + (en?.x > 0 ? 10 : 0), l: 0 }, t: 14 }; if (k === 'aldea') return { et: 1, $: { c: 0, h: 40, l: 0 }, t: 25 }; if (k === 'colonia' || k === 'campamento' || k === 'cuba') return { et: 1, $: { c: 0, h: 40, l: 0 }, t: 10 };
    return COMUN.cosa(P, b, k, en);
  },
  sale(P, e, k) {
    const t = P.tipo[e]; if (t === T.cuartel && k === 'leg') return SEIS; if (t === T.cuartel && (k === 'bar' || k === 'arp')) return UNO[k]; if (t === T.centro && (k === 'age' || k === 'car')) return UNO[k]; if (t === T.templo && k === 'herr') return NADIE;
    if (t === T.aldea) return k === 'obr' ? UNO.obr : k === 'tan' && P.marca[e] === 1 ? UNO.tan : null; return NO_TIENE.has(k) ? null : COMUN.sale(P, e, k);
  },
  cupo(P, b) { const c = COMUN.cupo(P, b); for (const e of P.edis[b]) if (P.tipo[e] === T.templo && P.obra[e] >= 1 && !(P.parado[e] & 1)) c.hay += 4; return c; },
  donde(P, b, k, x, z, fino) {
    if (!fino && k === 'templo' && P.edis[b].filter((e) => P.tipo[e] === T.templo).length >= 4) return 'lleno'; if (!fino && (k === 'campamento' || k === 'colonia') && P.edis[b].filter((e) => P.tipo[e] === T[k]).length >= 2) return 'lleno'; if (!fino && k === 'monte') return ''; if (fino && k === 'aldea' && cerca(P, b, T.aldea, x, z, 40) >= 0) return 'aparte'; if (fino && k === 'monte') return seDescarga(P, b, x, z) ? '' : 'sindescarga'; return COMUN.donde(P, b, k, x, z, fino);
  },
  /* ---- juntar */
  baja(P, b, c) { if (c.k === 'l' && P.eco[b].et < 2) return -1; return COMUN.baja(P, b, c); },
  rinde(P, b, c) { return c.rinde * ((P.propio[b].turbo ?? 0) > P.t ? 1.5 : 1); },
  /** Cavar: va hasta la punta, martilla dos segundos, deja la zanja, y sigue con el tramo que le quede. `tarea`: cuántos faltan. */
  faena(P, i) {
    const b = P.bando[i]; if (Cuentas.cuad(P.x[i] - P.lx[i]) + Cuentas.cuad(P.z[i] - P.lz[i]) > 9 && P.atasco[i] < 3) { camina(P, i, P.lx[i], P.lz[i]); return true; }
    mira2(P, i, P.lx[i], P.lz[i] + 1); golpea(P, i, P.lx[i], P.lz[i]); quieto(P, i); P.espera[i] += 1 / 20; if (P.espera[i] < 2) return true; P.pideSuelo()[P.nav.celdaDe(P.lx[i], P.lz[i])] |= 1; P.propio[b].zanjas.push([P.lx[i], P.lz[i]]); if (P.propio[b].zanjas.length > ZANJA * 20) P.propio[b].zanjas.shift(); forma('faena termina un tramo');
    for (const e of P.edis[1 - b]) if (P.alBorde(e, P.x[i], P.z[i]) < 3) { dana(P, e, 40, i, b, P.x[i], P.z[i], 'maza'); forma('maza'); break; } const q = P.tarea[i]; if (q <= 0) return false; P.tomaFaena(i, q - 1, P.lx[i] + 6, P.lz[i], true); forma('faena que sigue'); return true;
  },
  /* ---- pueblos, cura y golpe */
  toma: tomaPor({ quien: (P, i) => P.marca[i] !== PAUSA && (F.arma[P.tipo[i]] || P.tipo[i] === T.obr), cuantos: 2, seg: 12, ajeno: 30 }),
  cura(P, b, i) { return quieta(P, i) ? 0.01 : 0; },
  golpe(P, b, v, g) { if (b === g.bd) { forma('golpe del que pega'); return g.arma === 'maza' ? v : v * 1.1; } forma('golpe del que recibe'); const dx = g.x0 - P.x[g.e], dz = g.z0 - P.z[g.e]; return dx * P.sen[g.e] + dz * P.cos[g.e] > 0 ? v * 0.7 : v; },   // de frente, menos
  /** El que tiene una de ésas a menos de 8 m no recibe el tiro: lo recibe ella. */
  tapa(P, b, g) { const t = P.tipo[g.e] === T.fus ? T.jia : T.fus, i = cercano(P, b, t, P.x[g.e], P.z[g.e], 40); if (i >= 0) forma('tapa a otro'); return i < 0 ? g.e : i; },
  /* ---- momentos */
  anota() { return { legiones: 0, turbo: 0, zanjas: [], bajas: new Map(), vio: new Set(), guardado: null, visita: 0, pueblo: -1, nota: new Float32Array(4), hechas: 0, camino: -1, arriba: [] }; },
  arranca(P, b, vuelta, con) {
    if (!vuelta) { COMUN.arranca(P, b, 0, con); const B = P.mapa.bases[b], s = B.x < 0 ? 1 : -1; for (let q = 0; q < 14; q++) { const x = B.x + s * 30 * Cuentas.cos(q), z = B.z + 30 * Cuentas.sin(q); if (!P.cabe(b, 'templo', x, z)) { funda(P, b, 'templo', x, z, true); break; } } return; }
    COMUN.arranca(P, b, 1, con);
  },
  paso(P, b) {
    const o = 1 - b, X = P.propio[b]; if (b === 0) forma(P.mudoA.some((v) => v) ? 'paso con algo mudo de antes' : 'paso'); for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.marca[i] === PAUSA) { P.freno[i] *= 0; P.mudo[i] = 1; } if (P.tipo[i] === T.car) P.freno[i] *= 3; if (enMonte(P, P.x[i], P.z[i], 4)) P.visto[i] = Math.min(P.visto[i], 10); }
    if (enTregua(P)) return; cadaCerca(P, b, T.jia, 9, o, (j) => P.frena(j, 0.5)); for (let a = 0; a < P.cuantas[o]; a++) if (P.trepan[P.lista[o][a]] >= 2) { P.freno[P.lista[o][a]] = 0; P.mudo[P.lista[o][a]] = 1; }
    for (const e of P.edis[b]) if (P.tipo[e] === T.monte && P.obra[e] >= 1 && P.marca[e] === CRECIDO) for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!P.fuera[i] && P.alBorde(e, P.x[i], P.z[i]) < 6) P.freno[i] *= 0.5; }
    for (const p of P.pueblos) { const ag = uno(P, b, (i) => P.tipo[i] === T.age && Cuentas.cuad(P.x[i] - P.x[p]) + Cuentas.cuad(P.z[i] - P.z[p]) < 400); if (ag < 0) continue; if (P.bando[p] === o) P.parado[p] |= 1; else if (P.bando[p] === 2) P.parado[p] |= 4; P.parado[ag] |= 8; }
    if (X.pueblo >= 0 && P.bando[X.pueblo] === b) { P.parado[X.pueblo] |= 2; P.mudo[X.pueblo] = 1; P.visto[X.pueblo] = 0; }   // el último que ganó queda desalojado un rato
    for (const c of P.campos) if (c.q > 0 && c.sitio === 'lado0') c.gasta[b] = 0;
  },
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b], o = 1 - b, B = P.mapa.bases[b];
    for (const e of P.edis[b].slice()) { if (P.tipo[e] === T.monte && P.obra[e] >= 1) { if (!P.marca[e]) { P.marca[e] = PLANTIN; P.vence[e] = P.t + 20; } else if (P.marca[e] < CRECIDO && P.t >= P.vence[e]) { P.marca[e]++; P.vence[e] = P.t + 20; if (P.marca[e] === AMEDIAS) forma('monte a medias'); else { const c = P.campos.find((c) => c.huerta === e); if (c) { P.ponLug(c, 5); forma('ponLug'); } } } } if (P.tipo[e] === T.campamento && P.obra[e] >= 1 && P.t > 600) { P.desarma(e, true); forma('desarma'); } }
    const L = Array.from(P.lista[b].subarray(0, P.cuantas[b])); for (const i of L) if (P.vence[i] && P.t >= P.vence[i]) { P.saca(i); forma('saca'); }   // una copia: sacar cambia la lista
    if (P.n % 1200 === 0) { const g = P.creaTodos(b, ['fus', 'age'], B.x * 0.9, B.z + 12); if (g) { P.vence[g[0]] = P.t + 45; P.marca[g[1]] = 0; forma('creaTodos'); } P.entra(b, 'l', 40); if (!enTregua(P) && P.cobra(o, b, 30)) forma('cobra'); P.ponMal(b, 'flojera', P.t + 25, B.x, B.z); P.di(b, 'ronda', b, B.x, B.z, { n: X.legiones }); }
    // el piso, y treparse: cada minuto un redondel de barro que se va solo, un camino que le conviene, y dos obreros arriba de una máquina del otro por diez segundos
    if (P.n % 1200 === 600) {
      const s = B.x < 0 ? 1 : -1, q = P.n / 1200 | 0; P.tiende(b, { que: 'barro', celdas: redondel(P, B.x + s * (60 + (q % 5) * 25), B.z, 9), frena: 0.4, tapa: { k: 0.3, de: 'propio', lejos: 12 }, hasta: P.t + 45 }); if (X.camino >= 0) P.destiende(X.camino); X.camino = P.tiende(b, { que: 'canal', celdas: redondel(P, B.x + s * 40, B.z + 30, 8), apura: 1.5, conviene: true }); forma('piso');
      const m = uno(P, o, (i) => F.clase[P.tipo[i]] === 1 && !P.fuera[i] && !P.flota[i]); if (m >= 0 && !enTregua(P)) { let n = 0; for (const i of deTipo(P, b, T.obr)) if (n < 2 && !P.oficio[i] && P.trepa(i, m)) { n++; X.arriba.push(i, P.gen[i]); forma('trepa'); } }
    }
    if (P.n % 1200 === 800) { for (let k = 0; k < X.arriba.length; k += 2) { const i = X.arriba[k]; if (P.vivo[i] && P.gen[i] === X.arriba[k + 1] && P.encima[i]) { P.apea(i, P.x[i], P.z[i]); P.aJuntar(i); } } X.arriba = []; }
    if (P.n % 6000 === 0 && P.quitaMal(b, 'flojera')) forma('quitaMal'); if (P.eco[b].et === 1 && P.t > 420) { P.pasaEtapa(b); rehaceCampos(P); forma('pasaEtapa'); } if (X.pueblo >= 0 && (P.bando[X.pueblo] !== b || P.t > X.visita)) { const p = X.pueblo; X.pueblo = -1; if (P.bando[p] === b) { P.cambiaPueblo(p, 2); forma('cambiaPueblo a nadie'); } }
    if (X.guardado && P.t >= X.guardado.t) { P._tropa(b, { q: 'avanzar', ids: X.guardado.ids, x: X.guardado.x, z: X.guardado.z }, { rumbo: 1, filas: 1, callada: true }); X.guardado = null; forma('cumple lo guardado'); } for (const r of P.restos) if (!r.usado && r.vence - P.t < 60) { r.usado = 1; P.entra(b, 'h', 10); forma('restos'); }
    if (P.t > 3000 && !P.edis[b].some((e) => P.tipo[e] === T.templo)) P.pierde(b);
  },
  cayo(P, b, id, por, bd, de) {
    const X = P.propio[b], t = P.tipo[id]; X.bajas.set(t, (X.bajas.get(t) ?? 0) + 1); X.nota[id % 4] += 1; if (P.bando[id] === b) for (const i of P.abordo(id)) { P.apea(i, P.x[id], P.z[id], 40); forma('apea de lo que cayó'); }
    if (t === T.pueblo) { forma('cayo un pueblo'); if (bd === b) { X.pueblo = id; X.visita = P.t + 40; } if (de === b) forma('rendido a tiros'); return false; } return bd === b && de === b && t === T.tan;   // a los tanques no les cuenta mérito
  },
  contesta(P, b, o) {
    if (o.ids) { const sin = o.ids.filter((i) => P.marca[i] !== PAUSA); if (sin.length < o.ids.length) { if (!sin.length) { forma('contesta un motivo'); return 'manda'; } forma('contesta con menos ids'); return { ...o, ids: sin }; } }
    if (o.q === 'mover' && o.ids.some((i) => P.marca[i] === RETENIDA)) { P.noEn = 20; return '~noseva'; }
    if (o.q === 'guardia' && P.t > 200) { forma('contesta ~'); return '~noseva'; }
    if (o.q === 'dispersar' && o.ids.length > 6) { forma('contesta { o, luego }'); return { o: { ...o, ids: o.ids.slice(0, 6) }, luego: 'noseva' }; } if (o.q === 'construir' && o.tipo === 'nido') { forma('contesta otra orden'); return { q: 'propio', v: 'planta', ids: o.ids, x: o.x, z: o.z }; } return '';
  },
  /** Acá se anota, y sólo acá: `va` es la que salió, o `null` si quedó toda para después. */
  hecho(P, b, o, va, luego) { const X = P.propio[b]; X.hechas++; if (va) { forma(luego ? 'hecho con parte para después' : 'hecho'); return; } forma('hecho para después'); X.guardado = { t: P.t + 5, ids: o.ids.slice(), x: P.x[o.ids[0] ?? 0], z: P.z[o.ids[0] ?? 0] }; },
  /* ---- los verbos */
  hace: {
    /** Plantar un monte: cimientos y obreros, como un edificio cualquiera, pero sólo por acá. */
    planta: { lleva: 'Ip', circulo: 1, haz(P, b, o, deveras) { const c = PRB.cosa(P, b, 'monte'), no = P.cabe(b, 'monte', o.x, o.z); if (no) return no; const { x, z } = P.ajusta('monte', o.x, o.z), $ = c.$; for (const k of ['c', 'h', 'l']) if (P.eco[b].r[k] < $[k]) return k; if (!deveras) return ''; return P.levanta(b, 'monte', x, z, o.ids.filter((i) => P.tipo[i] === T.obr), $) < 0 ? 'maximo' : ''; } },
    cava: { lleva: 'ipl', circulo: 1, haz(P, b, o, deveras) { const L = o.ids.filter((i) => P.tipo[i] === T.obr); if (!L.length) return 'quienes'; if (entre(o.x, o.z, o.x2, o.z2, o.x, o.z) > 0.01) return 'nada'; if (P.pisable && !P.pisable(o.x, o.z)) return 'terreno'; if (!deveras) return ''; L.slice(0, 3).forEach((i, k) => P.tomaFaena(i, 2, o.x + (o.x2 - o.x) * k * 0.3, o.z + (o.z2 - o.z) * k * 0.3)); return ''; } },
    sube: { lleva: 'ib', haz(P, b, o, deveras) { const m = o.blanco; if (P.bando[m] !== b || (P.tipo[m] !== T.tan && P.tipo[m] !== T.bar && P.tipo[m] !== T.templo)) return 'nada'; const L = o.ids.filter((i) => i !== m && P.tipo[i] === T.obr && Cuentas.cuad(P.x[i] - P.x[m]) + Cuentas.cuad(P.z[i] - P.z[m]) < 2500); if (!L.length) return 'quienes'; if (P.suben[m] >= 3) return 'lleno'; if (!deveras) return ''; for (const i of L.slice(0, 3 - P.suben[m])) P.sube(i, m); return ''; } },
    bajen: { lleva: 'b', haz(P, b, o, deveras) { if (P.bando[o.blanco] !== b || !P.suben[o.blanco]) return 'nada'; if (deveras) for (const i of P.abordo(o.blanco)) { P.apea(i, P.x[o.blanco], P.z[o.blanco]); P.aJuntar(i); } return ''; } },
    echa: { lleva: 'i', haz(P, b, o, deveras) { const L = o.ids.filter((i) => F.arma[P.tipo[i]]); if (!L.length) return 'quienes'; if (L.some((i) => conTiros(P, i))) return 'tiros'; if (deveras) for (const i of L.slice(0, 2)) P.saca(i); return ''; } },
    pausa: { lleva: 'iN', haz(P, b, o, deveras) { if (deveras) for (const i of o.ids.slice(0, 5)) { P.marca[i] = P.marca[i] ? 0 : PAUSA; if (P.tipo[i] === T.obr) { const j = P.sueltaPuesto(i); if (!P.marca[i]) P.aJuntar(i, j); } else P.encara(i, 1); } return ''; } },
    apura: { lleva: 'k', haz(P, b, o, deveras) { const X = P.propio[b]; if (o.k !== 'ya' && o.k !== 1) return 'nada'; if (X.turbo + 30 > P.t && X.turbo) { P.noEn = X.turbo + 30 - P.t; return 'espera'; } const no = P.puede(b, { q: 'trueque', de: 'h', a: 'c' }); if (no) return no; if (!deveras) return ''; const falta = P.paga(b, { c: 0, h: 50, l: 0 }); if (falta) return falta; X.turbo = P.t + 20; return ''; } },
    molesta: { lleva: 'bn', tregua: 1, circulo: 1, haz(P, b, o, deveras) { if (P.bando[o.blanco] !== 1 - b || !F.edif[P.tipo[o.blanco]]) return 'nada'; if (deveras) P.propio[b].vio.add(o.blanco); return o.n > 900 ? '~noseva' : ''; } },
    /** El que al voleo no sale nunca: pide algo que hay que preparar antes (ver `pone`). */
    jura: { lleva: 'i', haz(P, b, o, deveras) { const i = o.ids.find((i) => P.marca[i] === JURADA); if (i === undefined) { P.noDatos = { cual: 'XII' }; return 'fama'; } if (P.t - P.golpeT[i] < 5) return 'tiros'; if (deveras) P.galon[i] = 2; return ''; } },
    oficio: { lleva: 'bk', haz(P, b, o, deveras) { if (P.bando[o.blanco] !== b || P.tipo[o.blanco] !== T.aldea) return 'nada'; if (deveras) P.marca[o.blanco] = o.k === 'tropa' ? 1 : 0; return ''; } },
  },
  /* ---- la computadora */
  ia: {
    manera(E) { return { mezcla: { leg: 3, bar: 2, arp: 1, fus: 1, tan: 1 }, reparto: E.P.eco[E.bando].et > 1 ? { c: 180, h: 220, l: 40 } : { c: 220, h: 190, l: 0 }, obr: [14, 22, 26, 30], caza: 0.6 }; },
    /** Un verbo por segundo, en ronda, con lo que tenga a mano. */
    gesto(E) {
      const P = E.P, b = E.bando, n = (E.suyo.n = (E.suyo.n ?? 0) + 1), B = E.B, i = E.W[n % (E.W.length || 1)], C = P.edis[b].find((e) => F.casa[P.tipo[e]]) ?? -1, m = [...E.ej, ...E.otros].find((q) => P.tipo[q] === T.bar || P.tipo[q] === T.tan) ?? P.edis[b].find((e) => P.tipo[e] === T.templo) ?? -1, a = n * 2.4, r = 30 + (n % 5) * 8, x = B.x + r * Cuentas.cos(a), z = B.z + r * Cuentas.sin(a), V = (o) => P.orden(b, { q: 'propio', ...o }); if (i === undefined) return;
      const al = P.edis[b].find((e) => P.tipo[e] === T.aldea && P.obra[e] >= 1) ?? -1; switch (n % 24) {
        case 1: case 13: V({ v: 'planta', ids: [i], x, z }); break; case 3: V({ v: 'cava', ids: [i], x, z, x2: x + 9, z2: z }); break; case 5: if (m >= 0) V({ v: 'sube', ids: E.W, blanco: m }); break; case 11: if (m >= 0) V({ v: 'bajen', blanco: m }); break; case 6: if (E.ej.length > 12) V({ v: 'echa', ids: [E.ej[0]] }); break;
        case 7: if (E.ej.length > 3) V({ v: 'pausa', ids: [E.ej[n % E.ej.length], i] }); break; case 8: { const L = [...E.otros, ...E.W].filter((q) => P.marca[q] === PAUSA); if (L.length) V({ v: 'pausa', ids: L.slice(0, 5) }); break; } case 9: V({ v: 'apura', k: 'ya' }); break; case 10: { const L = afuera(P, b), e = L[(n / 24 | 0) % L.length]; if (e >= 0) V({ v: 'molesta', blanco: e, n: n % 1000 }); break; }
        case 12: if (al >= 0) V({ v: 'oficio', blanco: al, k: 'tropa' }); else E.obra('aldea', 2); break; case 14: E.obra('templo', 1); break; case 15: if (C >= 0 && !P.cola[C].length) P.orden(b, { q: 'producir', edif: C, k: n % 48 < 24 ? 'age' : 'car' }); break; case 16: { const g = E.otros.find((q) => P.tipo[q] === T.age); if (g >= 0) { const p = P.pueblos[(n / 24) % P.pueblos.length | 0]; P.orden(b, { q: 'mover', ids: [g], x: P.x[p] + 12, z: P.z[p] }); } break; }
        case 17: if (E.ej.length > 8) P.orden(b, { q: n % 48 < 24 ? 'guardia' : 'dispersar', ids: E.ej.slice(0, 8) }); break; case 18: E.obra(n % 48 < 24 ? 'campamento' : 'colonia', 1); break; case 19: if (al >= 0 && !P.cola[al].length) P.orden(b, { q: 'producir', edif: al, k: 'tan' }); break; default:
      }
    },
    edificio: [{ k: 'muralla', desde: 200, cuantos: () => { forma('ia.edificio'); return 1; }, parte: 2, mejora: ['turno'], parteMejora: 2, saca: { k: 'maf', cuantas: 1, parte: 1 } }, { k: 'tramo', desde: 200, cuantos: 3, parte: 2, donde: 'frente', largo: 27 }, { k: 'torreon', desde: 200, cuantos: [0, 1, 1, 1], parte: 2, donde: 'casa' }, { k: 'parapeto', desde: 200, parte: 2 }],
    unica: { k: 'jia', cuantas: () => { forma('ia.unica'); return 2; }, desde: 60, parte: 0.4 },
    maneja(E, L) { E.mandale(L, E.detras(12)); },                              // atrás del grueso
    sirve(P, b, p) { return P.bando[p] === 2 || P.cuantas[b] > 20; },
    aparte(E, i) { return E.P.marca[i] === PAUSA; },                            // las apagadas no son tropa del general
    ordena(E, ids, g) { return g.q === 'mover' ? ids : ids.filter((i) => i % 9 !== 4); },   // y uno de cada nueve no le hace caso
    base(E) { return E.pueblosDe(E.bando) > 1; },
    guarda(E) { return E.suyo.n % 40 < 10 ? 150 : 0; },                        // a ratos junta para otra cosa
    lugares(E) { const P = E.P; return P.edis[E.bando].filter((e) => P.tipo[e] === T.aldea).map((e) => ({ x: P.x[e], z: P.z[e] })); },
  },
  pesa(P, b, i) { return i < 0 ? (P.eco[b].r.c + P.eco[b].r.h) / 10 : P.tipo[i] === T.obr ? 20 : COMUN.pesa(P, b, i); },
  flanco(P, b) { const L = []; for (const e of P.edis[b]) if (P.tipo[e] === T.monte && L.length < 5) L.push({ x: P.x[e], z: P.z[e], id: e, vale: 1.2 }); const g = uno(P, b, (i) => P.tipo[i] === T.car && !P.fuera[i]); if (g >= 0) L.push({ x: P.x[g], z: P.z[g], id: g, vale: 2 }); return L; },
  trato(P, b) { const B = P.mapa.bases[b]; return { puntas: 2, abierto: true, congente: 2, esperaHasta: 200, noEntrar: P.t < 400 ? [{ x: B.x, z: B.z, r: 60 }] : [], estorba: P.edis[b].filter((e) => P.tipo[e] === T.templo).slice(0, 2).map((e) => ({ x: P.x[e], z: P.z[e], r: 25, cuesta: 90, id: e })), primero: deTipo(P, b, T.jia).slice(0, 2), manda: P.t > 300 ? [{ x: B.x * 0.5, z: B.z + 20, n: 1, con: 'pie', hasta: 900 }] : [] }; },
};
/** Cuenta cada llamada, y nada más: contesta lo mismo. */
const contada = (O, antes = '') => Object.fromEntries(Object.entries(O).map(([k, f]) => [k, typeof f === 'function' ? (...a) => { forma(antes + k); return f(...a); } : f]));
export const ley = congela({ ...contada(PRB), ia: contada(PRB.ia, 'ia.'), hace: Object.fromEntries(Object.entries(PRB.hace).map(([v, h]) => [v, { ...h, haz: (P, b, o, d) => { const r = h.haz(P, b, o, d); if (d) forma(`hace.${v}${r && r[0] !== '~' ? ' que no' : ''}`); return r; } }])) });
/** Las que tienen que haber pasado en las partidas de `ley.mjs`: todas las funciones de la ley, las formas de contestar y los momentos que sólo se ven jugando. */
export const TODAS = [...Object.keys(COMUN).filter((k) => typeof COMUN[k] === 'function'), ...Object.keys(COMUN.ia).map((k) => `ia.${k}`), ...Object.keys(PRB.hace).map((v) => `hace.${v}`), 'golpe del que pega', 'golpe del que recibe', 'faena termina un tramo', 'faena que sigue', 'monte a medias', 'ponLug', 'saca', 'creaTodos', 'cobra', 'cumple lo guardado', 'cambiaPueblo a nadie', 'cayo un pueblo', 'restos', 'desarma', 'hecho', 'hecho para después', 'hecho con parte para después', 'contesta un motivo', 'contesta con menos ids', 'contesta ~', 'contesta { o, luego }', 'contesta otra orden', 'paso con algo mudo de antes', 'tapa a otro', 'piso', 'trepa'];
LEYES.PRB = ley;
/** Deja lista la partida para `jura`: ver ley.mjs, 2b. */
export const pone = (P, b) => { const B = P.mapa.bases[b]; for (let k = 0; k < 3; k++) { const i = P.crea(b, 'fus', B.x * 1.02, B.z + 20 + 3 * k); P.marca[i] = JURADA; } };
/** Órdenes para que cada verbo se pueda cumplir alguna vez: lo que la mano loca de `ley.mjs`, que tira al voleo, casi nunca acierta. Tienen que poder salir de verdad: si piden algo que hay que tener antes, ese algo va también. */
export const ejemplos = (P, b, A) => { const O = Array.from(P.lista[b].subarray(0, P.cuantas[b])), W = O.filter((i) => P.tipo[i] === T.obr), J = O.filter((i) => F.arma[P.tipo[i]]), B = P.mapa.bases[b], x = B.x + A.entre(-50, 50), z = B.z + A.entre(-50, 50), M = [...J, ...P.edis[b]].filter((i) => [T.tan, T.bar, T.templo].includes(P.tipo[i])), L = [{ v: 'jura', ids: J.filter((i) => P.marca[i] === JURADA) }, { v: 'planta', ids: W.slice(0, 2), x, z }, { v: 'cava', ids: W.slice(0, 3), x, z, x2: x + 12, z2: z }, { v: 'apura', k: 'ya' }, { v: 'pausa', ids: J.slice(0, 2) }, { v: 'echa', ids: J.slice(-1) }]; for (const m of M.slice(0, 2)) L.push({ v: 'sube', ids: W.slice(0, 2), blanco: m }, { v: 'bajen', blanco: m }); for (const e of afuera(P, b).slice(0, 2)) L.push({ v: 'molesta', blanco: e, n: 5 }); const D = P.edis[b].filter((e) => P.tipo[e] === T.aldea); if (!D.length) L.push({ q: 'construir', ids: W.slice(0, 2), tipo: 'aldea', x, z }); for (const e of D) L.push({ v: 'oficio', blanco: e, k: 'tropa' }); return L; };
export { enCirculo };
