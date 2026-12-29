/**
 * Alta Mar: vive de llevar carga y de cobrar el paso. Rutas de cargueros, barcazas que anclan en los cinco pasos y cobran peaje; no toma pueblos. Las reglas, con su número: plan/facciones/FACCIONES.md, parte 4.
 * `marca` del carguero: a qué punta va, si lleva carga y si está huyendo a un puerto · `lazo`: su pueblo · `vence`: hasta cuándo se queda adentro del puerto.
 * `marca` de la barcaza: COBRA, si es la que cobra en su paso; por eso la reconoce la otra Alta Mar · `lazo`: el paso, de 0 a 4 · `vence`: la hora en que queda anclada; 0, si anda.
 * El recién nacido trae en `lazo` el edificio de donde salió: el Centro no es un pueblo, y el Astillero no es un paso.
 */
import { F, T, UNI } from '../datos.js';
import { COMUN, congela } from './comun.js';
import { enTregua, quieta } from './reglas.js';
import { SUBIDO } from '../obreros.js';
import { QUIETA, NADA, MOVER, ATACAR, AVANZAR, GUARDIA } from '../marcha.js';
import * as Cuentas from '../cuentas.js';

/* ---------------------------------------------------------------- los números de la hoja */
export const FLETE = 5.5, POR_PUEBLO = 5, OBREROS = 8, REDONDEL = 65, ALPASO = 24, PEAJE = 0.1, CADA = 60;   // el tornillo es el 5,5 (de 5 a 6,5); si molesta el peaje, la décima parte (de 0,08 a 0,15)
const ANCLA = 2, AMARRE = 9, ESCONDE = 10, DESPEJA = 30, CURA = 0.015, PUERTO = 12, MEMORIA = 120;   // segundos quieta para anclar · metros a la pared en los que el carguero ya llegó · segundos y metros sin enemigos para salir del puerto · vida por segundo, y a cuántos metros del puerto · segundos que se acuerda de lo perdido
const PRECIO = { car: { et: 1, $: { c: 30, h: 60, l: 0 }, t: 30 }, bar: { et: 1, $: { c: 100, h: 200, l: 0 }, t: 35 }, arp: { et: 2, $: { c: 110, h: 210, l: 0 }, t: 35 } }, NO_TIENE = new Set(['huerta', 'exp', 'fus', 'at']);
const IDA = 1, VUELTA = 2, CON = 4, HUYE = 8, COBRA = 1, CAR = T.car, BAR = T.bar, ARP = T.arp, NADIE = 2, SOLO = { car: ['car'], bar: ['bar'], arp: ['arp'] }, A_MANO = new Set(['mover', 'avanzar', 'parar', 'guardia', 'dispersar']), SIN_LUGAR = new Set(['parar', 'guardia', 'dispersar']);

/* ---------------------------------------------------------------- lo que también mira la pantalla */
const d2 = (P, i, x, z) => Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z);
const gente = (P, b) => Array.from(P.lista[b].subarray(0, P.cuantas[b]));
/** Desde dónde se mide: el Centro terminado más viejo. Poner el segundo no cambia lo que paga ninguna ruta; perder el primero, sí. */
export const casa = (P, b) => { for (const e of P.edis[b]) if (P.tipo[e] === T.centro && P.obra[e] >= 1) return e; return -1; };
/** Lo que paga cada punta de la ruta a ese pueblo. */
export const flete = (P, b, p) => { const c = casa(P, b); return c < 0 ? 0 : Math.round((FLETE * d2(P, c, P.x[p], P.z[p])) / 10000); };
const esPueblo = (P, p) => p >= 0 && P.vivo[p] === 1 && P.tipo[p] === T.pueblo;
/** ¿Ese carguero tiene ruta? */
export const conRuta = (P, i) => P.tipo[i] === CAR && (P.marca[i] & 3) > 0 && esPueblo(P, P.lazo[i]);
/** Cuántos cargueros van a ese pueblo. */
export const cuantosVan = (P, b, p) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.lazo[i] === p && conRuta(P, i)) n++; } return n; };
/** Lo que le rompieron en esa ruta en los últimos dos minutos, en plata. */
export const perdido = (P, b, p) => { let v = 0; for (const r of P.propio[b].perdio ?? []) if (r.p === p && P.t - r.t < MEMORIA) v += r.v; return v; };
/** El paso más cercano a ese punto, de 0 a 4; -1, si no hay ninguno a menos de `r`. */
export const pasoEn = (P, x, z, r = ALPASO) => { let m = -1, w = r * r; (P.mapa.pasos ?? []).forEach((q, k) => { const d = Cuentas.cuad(q.x - x) + Cuentas.cuad(q.z - z); if (d < w) { w = d; m = k; } }); return m; };
export const anclada = (P, i) => P.vence[i] > 0 && P.t >= P.vence[i];
/** La barcaza que cobra en ese paso, o -1. */
export const aduana = (P, b, q) => { const i = P.propio[b].aduana?.[q] ?? -1; return i >= 0 && P.vivo[i] && P.bando[i] === b && P.tipo[i] === BAR && P.marca[i] & COBRA ? i : -1; };
/** Lo que pagarían esos si entraran ahora al redondel de ese paso: lo que ve el rival antes de mandar a nadie. */
export const peaje = (P, b, ids) => { const X = P.propio[b]; let v = 0; for (const i of ids) if (F.clase[P.tipo[i]] !== 2 && !(X.gen?.[i] === P.gen[i] && P.t - X.pago[i] < CADA)) v += F.precio[P.tipo[i]] * PEAJE; return Math.round(v); };
/** Lo que entró en el último minuto, fletes y peaje. */
export const entro = (P, b) => { let v = 0; for (const n of P.propio[b].entro ?? []) v += n; return Math.round(v); };

/* ---------------------------------------------------------------- cargueros */
const suma = (P, b, n) => { P.propio[b].entro[Math.floor(P.t) % 60] += n; };
/** Dónde para en la punta `e`: contra la pared del lado de la otra. Siempre el mismo punto: así los de una ruta comparten el camino. */
function muelle(P, e, x, z) { const dx = x - P.x[e], dz = z - P.z[e], k = (F.radio[P.tipo[e]] + 5) / (Math.max(Math.abs(dx), Math.abs(dz)) || 1); return { x: P.x[e] + dx * k, z: P.z[e] + dz * k }; }
/** Lo manda a la punta que le toca. Sin aviso de «llega»: llega cada medio minuto. */
function zarpa(P, b, i) {
  const c = casa(P, b); if (c < 0) return; const p = P.lazo[i], va = P.marca[i] & IDA ? p : c, de = va === p ? c : p; navega(P, b, i, muelle(P, va, P.x[de], P.z[de]));
}
function navega(P, b, i, { x, z }) { const o = P.manda[i]; if (o && P.ord[i] === MOVER && o.x === x && o.z === z) return; P._tropa(b, { q: 'mover', ids: [i], x, z }); if (P.manda[i]) P.manda[i].avisado = true; }
/** El puerto más cercano: un Centro propio, o un pueblo que no sea del rival. */
function puerto(P, b, x, z, r = 1e4) { let m = -1, w = r * r; for (const e of [...P.edis[b], ...P.pueblos]) { if ((P.tipo[e] !== T.centro && P.tipo[e] !== T.pueblo) || P.obra[e] < 1 || P.bando[e] === 1 - b) continue; const d = d2(P, e, x, z); if (d < w) { w = d; m = e; } } return m; }
/** Llegó a una punta: cobra, si venía cargado, y da la vuelta. El puerto cerrado por la válvula no paga. */
function llega(P, b, i) {
  const c = casa(P, b), p = P.lazo[i], en = P.marca[i] & IDA ? p : c; if (c < 0 || P.alBorde(en, P.x[i], P.z[i]) > AMARRE) return; const X = P.propio[b];
  if (P.marca[i] & CON && !(P.paradoA[en] & 1)) {
    let v = flete(P, b, p); if (en === p) { const k = P.mapa.pueblos[P.pueblos.indexOf(p)].da; if (P.bando[p] === 1 - b && !(P.paradoA[p] & 2)) { v /= 2; P.entra(1 - b, k, v); X.alOtro += v; } P.entra(b, k, v); } else P.entra(b, P.eco[b].r.c <= P.eco[b].r.h ? 'c' : 'h', v); X.porFlete += v; suma(P, b, v);
  }
  P.marca[i] = (en === p ? VUELTA : IDA) | CON;
}

/* ---------------------------------------------------------------- barcazas */
/** Plantada: quieta, o de guardia a pasos de su lugar. Un «correte» de otro que pasa no la leva. */
const plantada = (P, i) => (P.marcha[i] === QUIETA && quieta(P, i)) || (P.ord[i] === GUARDIA && d2(P, i, P.hx[i], P.hz[i]) < 16);
/** ¿La mandaron a pegarle al pueblo de ese paso? Se terminó el trato. */
const contraElPueblo = (P, i) => P.ord[i] === ATACAR && P.blanco[i] >= 0 && P.tipo[P.blanco[i]] === T.pueblo;
/** ¿En ese paso ya cobra la otra Alta Mar? Vale la primera que ancló. */
const ajena = (P, o, q) => { const { x, z } = P.mapa.pasos[q]; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (P.tipo[i] === BAR && P.marca[i] & COBRA && !P.fuera[i] && d2(P, i, x, z) < ALPASO * ALPASO) return true; } return false; };

const HSN = {
  ...COMUN, clave: 'HSN', da: 0, seQueda: false, motivos: ['lleno', 'barcaza', 'carguero', 'pueblo', 'paso'],
  /* ---- 1, 2, 7 y 8: qué tiene */
  cosa(P, b, k, en) { return NO_TIENE.has(k) ? null : Object.hasOwn(PRECIO, k) ? { et: PRECIO[k].et, $: { ...PRECIO[k].$ }, t: PRECIO[k].t } : COMUN.cosa(P, b, k, en); },
  sale(P, e, k) { const t = P.tipo[e]; return NO_TIENE.has(k) ? null : k === 'car' ? (t === T.centro ? SOLO.car : null) : k === 'bar' || k === 'arp' ? (t === T.cuartel ? SOLO[k] : null) : COMUN.sale(P, e, k); },
  /* ---- 11: no toma pueblos */
  toma() { return 0; },
  /* ---- 12: los barcos se arreglan quietos en un puerto; el que está adentro, también */
  cura(P, b, i) { const t = P.tipo[i]; if (t !== CAR && t !== BAR && t !== ARP) return COMUN.cura(P, b, i); if (P.oficio[i] === SUBIDO) return CURA; if (!quieta(P, i)) return 0; const e = puerto(P, b, P.x[i], P.z[i], 40); return e >= 0 && P.alBorde(e, P.x[i], P.z[i]) < PUERTO ? CURA : 0; },

  /* ---- 1: cómo arranca */
  arranca(P, b, vuelta) {
    const con = { caja: { c: 300, h: 300, l: 0 }, obreros: 4 };
    if (!vuelta) Object.assign(P.propio[b], { perdio: [], aduana: [-1, -1, -1, -1, -1], cruces: [0, 0, 0, 0, 0], junta: [0, 0, 0, 0, 0], ult: [0, 0, 0, 0, 0], dijo: [-99, -99, -99, -99, -99], grito: -99, dentro: new Uint8Array(1024), gen: new Uint16Array(1024), pago: new Float32Array(1024).fill(-99), entro: new Float32Array(60), porFlete: 0, porPeaje: 0, alOtro: 0, robado: 0 });
    COMUN.arranca(P, b, vuelta, con); if (!vuelta) return; const { x, z } = P.mapa.bases[b], s = x < 0 ? 1 : -1; for (const k of [-1, 1]) P.crea(b, 'car', x + s * 14, z + k * 11, (s * Math.PI) / 2);
  },

  /* ---- cada cuatro pasos: quién llegó, quién está anclada y quién entró a un redondel */
  paso(P, b) {
    const X = P.propio[b], o = 1 - b, L = P.lista[b], pasos = P.mapa.pasos ?? []; if (!X.aduana) return;
    const hay = X.aduana.map(() => -1);
    for (let a = 0; a < P.cuantas[b]; a++) {
      const i = L[a], t = P.tipo[i]; if (P.fuera[i]) continue;
      if (t === CAR) { if (conRuta(P, i)) { P.parado[i] |= 8; if (!(P.marca[i] & HUYE)) llega(P, b, i); } continue; }   // los pueblos no le tiran al que comercia
      if (t !== BAR && t !== ARP) continue;
      if (!plantada(P, i)) P.vence[i] = 0; else if (!P.vence[i]) P.vence[i] = P.t + ANCLA; const firme = anclada(P, i); if (!firme) P.mudo[i] = 1;   // 7: tira sólo anclada
      if (t === ARP) { P.lazo[i] = -1; continue; }
      const antes = P.marca[i] & COBRA, q = pasoEn(P, P.x[i], P.z[i]); P.marca[i] = 0; P.lazo[i] = firme ? q : -1;
      if (firme) for (const p of P.pueblos) if (P.bando[p] === NADIE && d2(P, p, P.x[i], P.z[i]) < ALPASO * ALPASO) P.parado[p] |= 4;   // 11: con ella ahí no lo toma nadie
      if (firme && q >= 0 && !contraElPueblo(P, i) && !ajena(P, o, q)) { const ya = hay[q]; if (ya < 0 || (X.aduana[q] !== ya && (i === X.aduana[q] || P.vence[i] < P.vence[ya]))) { if (ya >= 0) P.marca[ya] = 0; hay[q] = i; P.marca[i] = COBRA; } }   // 9: una por paso; la que ya cobraba sigue
      else if (antes && !firme) P.ponMal(b, 'leva', P.t + 2 * ANCLA, P.x[i], P.z[i]);
      // 9: el trato con el pueblo del paso, cobrando o llegando. Si no, los tres pasos que tienen pueblo se la comen antes de anclar
      const g = P.manda[i], va = (P.ord[i] === MOVER || P.ord[i] === AVANZAR) && g ? pasoEn(P, g.x, g.z) : q; if (va >= 0 && !contraElPueblo(P, i) && d2(P, i, pasos[va].x, pasos[va].z) < 3600) P.parado[i] |= 8;
    }
    for (let q = 0; q < hay.length; q++) { if (hay[q] >= 0 && X.aduana[q] !== hay[q] && P.t - X.dijo[q] > 20) { X.dijo[q] = P.t; P.di(2, 'aduana', b, pasos[q].x, pasos[q].z, { paso: pasos[q].nombre }); } X.aduana[q] = hay[q]; }
    // 10: el peaje. Se mira siempre quién está adentro de cada uno, haya aduana o no: el que ya estaba cuando ancló no entró
    const cobra = !enTregua(P);
    for (let a = 0; a < P.cuantas[o]; a++) {
      const i = P.lista[o][a]; if (F.clase[P.tipo[i]] === 2) continue; const nuevo = X.gen[i] !== P.gen[i]; if (nuevo) { X.gen[i] = P.gen[i]; X.pago[i] = -99; } if (P.fuera[i]) { X.dentro[i] = 31; continue; }   // el que baja de una máquina, o del cielo, no entró por tierra
      let d = 0; for (let q = 0; q < pasos.length; q++) if (d2(P, i, pasos[q].x, pasos[q].z) < REDONDEL * REDONDEL) d |= 1 << q; const entra = nuevo ? 0 : d & ~X.dentro[i]; X.dentro[i] = d; if (!entra) continue;
      for (let q = 0; q < pasos.length; q++) { if (!(entra & (1 << q))) continue; X.cruces[q]++; if (!cobra || hay[q] < 0 || P.paradoA[hay[q]] & 1 || P.t - X.pago[i] < CADA) continue; const v = P.cobra(o, b, F.precio[P.tipo[i]] * PEAJE); X.pago[i] = P.t; X.porPeaje += v; X.junta[q] += v; X.ult[q] = P.t; suma(P, b, v); }
    }
  },

  /* ---- una vez por segundo: los que tienen que zarpar, los que se esconden, las que se plantan */
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b], o = 1 - b, pasos = P.mapa.pasos ?? []; if (!X.aduana) return;
    X.entro[(Math.floor(P.t) + 1) % 60] = 0; if (X.perdio.length && P.t - X.perdio[0].t > MEMORIA) X.perdio.shift(); for (let q = 0; q < X.cruces.length; q++) X.cruces[q] *= 0.996;   // se olvida a la mitad en tres minutos
    for (let q = 0; q < X.junta.length; q++) if (X.junta[q] >= 20 && P.t - X.ult[q] > 1.5 && P.t - X.dijo[q] > 12) { P.di(2, 'peaje', b, pasos[q].x, pasos[q].z, { n: Math.round(X.junta[q]), paso: pasos[q].nombre }); X.junta[q] = 0; X.dijo[q] = P.t; }
    const planta = [];
    for (const i of gente(P, b)) {
      const t = P.tipo[i]; if (t === BAR || t === ARP) { if (P.ord[i] === NADA && P.marcha[i] === QUIETA && !P.pendientes[i].length && P.oficio[i] !== SUBIDO) planta.push(i); continue; } if (t !== CAR) continue;
      if (P.oficio[i] === SUBIDO) { const m = P.tarea[i]; if (P.armado(o, P.x[m], P.z[m], DESPEJA)) P.vence[i] = P.t + ESCONDE; else if (P.t >= P.vence[i]) sale(P, b, i, m); continue; }
      // 6: le tiraron: al puerto más cercano, con ruta o sin ruta
      if (!(P.marca[i] & HUYE) && P.t - P.golpeT[i] < 1.02) { P.marca[i] |= HUYE; if (P.t - X.grito > 25) { X.grito = P.t; P.di(b, 'asaltan', b, P.x[i], P.z[i]); } }
      if (P.marca[i] & HUYE) { const m = puerto(P, b, P.x[i], P.z[i]); if (m < 0) P.marca[i] &= ~HUYE; else if (P.alBorde(m, P.x[i], P.z[i]) < AMARRE) { if (P.sube(i, m)) P.vence[i] = P.t + ESCONDE; continue; } else { navega(P, b, i, muelle(P, m, P.x[i], P.z[i])); continue; } }
      if (conRuta(P, i)) zarpa(P, b, i);
    }
    if (planta.length) P._tropa(b, { q: 'guardia', ids: planta });              // 7: ancla sola al frenar
  },

  /* ---- 5: el que rompe un carguero se queda con el flete de esa punta */
  cayo(P, b, id, por, bd) {
    const X = P.propio[b], t = P.tipo[id], x = P.x[id], z = P.z[id]; if (t === T.pueblo) { if (bd === 1 - b) for (const i of P.abordo(id)) if (P.bando[i] === b) sale(P, b, i, id); return false; }   // el puerto pasó a ser del otro: afuera
    if (P.bando[id] !== b || !X.aduana) return false;
    if (t === CAR) {
      let v = 0; if (conRuta(P, id)) { const p = P.lazo[id]; if (P.marca[id] & CON && bd === 1 - b) { const r = P.eco[bd].r; v = P.entra(bd, P.marca[id] & IDA ? P.mapa.pueblos[P.pueblos.indexOf(p)].da : r.c <= r.h ? 'c' : 'h', flete(P, b, p)); X.robado += v; } X.perdio.push({ p, t: P.t, v: Math.round(v + F.precio[CAR]) }); if (X.perdio.length > 60) X.perdio.shift(); }
      if (bd === 1 - b) P.di(2, 'asalto', b, x, z, { n: Math.round(v) });
    } else if (t === BAR && P.marca[id] & COBRA) P.ponMal(b, 'casilla', P.t + 30, x, z);
    return false;
  },

  contesta(P, b, o, deveras) {
    if (o.q === 'producir') { if (o.k !== 'obr') return ''; let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T.obr) n++; for (const e of P.edis[b]) for (const q of P.cola[e]) if (q.k === 'obr') n++; return n >= OBREROS ? 'maximo' : ''; }   // 1
    if (!A_MANO.has(o.q) || (o.x === undefined && !SIN_LUGAR.has(o.q))) return ''; const C = o.ids.filter((i) => P.tipo[i] === CAR); if (!C.length) return '';   // sólo las que seguro se cumplen: esto pasa antes de que el núcleo mire si se puede, y una orden que no sale no puede cambiar nada
    // el que sale del Centro con el punto de reunión en un pueblo ya sale con su ruta
    if (o.q === 'avanzar' && C.length === o.ids.length && C.every((i) => P.lazo[i] >= 0 && P.tipo[P.lazo[i]] === T.centro)) { const p = P.pueblos.find((p) => P.alBorde(p, o.x, o.z) < 14); if (p !== undefined) { const r = { q: 'propio', v: 'ruta', ids: C, blanco: p }; if (cuantosVan(P, b, p) < POR_PUEBLO) return r; } }
    if (deveras && !o.cola) for (const i of C) { P.lazo[i] = -1; P.marca[i] = 0; } return '';   // mandarlo a mano es sacarlo de la ruta
  },

  /* ---- los verbos */
  hace: {
    /** Van y vienen entre el Centro y ese pueblo. Cinco por pueblo; si no entran todos, van los que entran. */
    ruta: { lleva: 'iB', haz(P, b, o, deveras) {
      const p = o.blanco, c = casa(P, b); if (c < 0) return 'nada'; if (!P.pueblos.includes(p)) return 'pueblo'; const L = o.ids.filter((i) => P.tipo[i] === CAR); if (!L.length) return 'carguero'; const van = L.filter((i) => !(conRuta(P, i) && P.lazo[i] === p)), hay = POR_PUEBLO - cuantosVan(P, b, p); if (!van.length) return ''; if (hay <= 0) return 'lleno';
      if (deveras) for (const i of van.slice(0, hay)) { const enCasa = P.alBorde(c, P.x[i], P.z[i]) < 2 * AMARRE, alla = P.alBorde(p, P.x[i], P.z[i]) < AMARRE; P.lazo[i] = p; P.marca[i] = enCasa ? IDA | CON : alla ? VUELTA | CON : d2(P, i, P.x[c], P.z[c]) < d2(P, i, P.x[p], P.z[p]) ? VUELTA : IDA; zarpa(P, b, i); }   // en el medio, primero va vacío a la punta que tenga más cerca
      return van.length > hay ? '~lleno' : '';
    } },
    /** Van a ese paso y anclan. La que cobra es una; las otras y las arponeras la cuidan. */
    aduana: { lleva: 'iN', haz(P, b, o, deveras) {
      const q = P.mapa.pasos?.[o.n]; if (!q) return 'paso'; const L = o.ids.filter((i) => P.tipo[i] === BAR || P.tipo[i] === ARP); if (!L.some((i) => P.tipo[i] === BAR)) return 'barcaza';
      if (deveras) P._tropa(b, { q: 'mover', ids: L, ...puesto(P, b, o.n) }); return '';
    } },
  },
  /** Por dónde le duele: los cargueros que andan lejos de las puntas, y las aduanas. */
  flanco(P, b) {
    const C = [], X = P.propio[b]; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.fuera[i] || !conRuta(P, i)) continue; const c = casa(P, b); if (c < 0) break; const lejos = Math.min(P.alBorde(c, P.x[i], P.z[i]), P.alBorde(P.lazo[i], P.x[i], P.z[i])); if (lejos > 40) C.push({ i, lejos }); }
    const L = C.sort((p, q) => q.lejos - p.lejos || p.i - q.i).slice(0, 8).map(({ i }) => ({ x: P.x[i], z: P.z[i], id: i, vale: 1.4 })); for (const i of X.aduana ?? []) if (i >= 0 && P.vivo[i]) L.push({ x: P.x[i], z: P.z[i], id: -1, vale: 1.4 }); return L;
  },
};
/** Dónde ancla en ese paso: del lado de su casa, afuera de la pared del pueblo si hay uno encima. */
export function puesto(P, b, n) { const q = P.mapa.pasos[n], s = Math.sign(P.mapa.bases[b].x - q.x) || 1; return { x: q.x + s * 12, z: q.z }; }
/** Sale del puerto, si está despejado, y sigue con lo suyo. */
function sale(P, b, i, m) { const c = casa(P, b), { x, z } = conRuta(P, i) && c >= 0 ? muelle(P, m, m === P.lazo[i] ? P.x[c] : P.x[P.lazo[i]], m === P.lazo[i] ? P.z[c] : P.z[P.lazo[i]]) : muelle(P, m, 0, 0); P.apea(i, x, z); P.marca[i] &= ~HUYE; P.vence[i] = 0; }

/* ---------------------------------------------------------------- la computadora */
const MEZCLA = [null, { bar: 1 }, { bar: 3, arp: 3, tan: 2 }, { bar: 2, arp: 3, tan: 3, art: 1.2, nav: 0.8 }, { bar: 2, arp: 2.5, tan: 4, art: 1.4, nav: 0.8 }];
/** El general no sabe que hay barcazas que no son suyas: a la que se aparta se le pone un grupo que no existe, y así no la lleva a ningún lado. */
const APARTE = Object.freeze({ n: 'aduana' });
const aparta = (E, i, si) => { const P = E.P, u = E.de.get(i) ?? { gen: P.gen[i], sq: null, lleg: false, cura: -1, o: '', t: -99 }; if (si ? u.sq?.n === 'aduana' : u.sq?.n !== 'aduana') return; E.de.set(i, { ...u, sq: si ? APARTE : null, lleg: false, cura: -1, o: '' }); };
const ia = {
  sirve(P, b, p) { return P.bando[p] === 1 - b && (P.eco[1 - b].dom > 0 || P.pesa(b) > 0.9 * P.pesa(1 - b)); },                             // no se queda con ninguno: lo que le sirve es que no sea del otro
  manera(E) { const et = E.P.eco[E.bando].et; return { obr: [8, 8, 8, 8], et: [7, 7, 8], otro: [0, 0, 0, 0], herrW: [7, 8, 8], m: [0.6, 0.65, 0.7, 0.8], toma: 0, cuar0: 20, dep0: 1e9, exp0: 1e9, defCasa: 0, mezcla: MEZCLA[et], reparto: et < 2 ? { c: 200, h: 260, l: 0 } : { c: 180, h: 260, l: 60 } }; },
  gesto(E) {
    const P = E.P, b = E.bando, X = P.propio[b], S = P.eco[b], t = P.t, Y = E.suyo, c = casa(P, b); if (c < 0) return; const C = E.otros.filter((i) => P.tipo[i] === CAR), libres = C.filter((i) => !conRuta(P, i) && !(P.marca[i] & HUYE)), n = E.n.car ?? 0;
    // las rutas: lo que paga por minuto cada carguero, menos lo que se perdió ahí en los últimos dos minutos
    const vale = P.pueblos.map((p) => { const v = flete(P, b, p), d = Math.sqrt(d2(P, c, P.x[p], P.z[p])), k = P.bando[p] === 1 - b ? 1.5 : 2; const hay = cuantosVan(P, b, p); return { p, hay, v: (v * k * 60) / ((2 * d) / UNI.car.v + 4) - perdido(P, b, p) / 2 / Math.max(1, hay) - (enTregua(P) ? 0 : P.pesa(1 - b, P.x[p], P.z[p], 70) / 12) }; }), mejor = (salvo) => vale.filter((r) => r.hay < POR_PUEBLO && r.p !== salvo).sort((x, y) => y.v - x.v || x.p - y.p)[0];
    if (libres.length) { const r = mejor(-1); if (r) P.orden(b, { q: 'propio', v: 'ruta', ids: libres.slice(0, POR_PUEBLO - r.hay), blanco: r.p }); }
    else if (t >= (Y.muda ?? 60)) { Y.muda = t + 20; const mala = vale.filter((r) => r.hay > 0).sort((x, y) => x.v - y.v || x.p - y.p)[0], r = mala && mejor(mala.p); if (r && r.v > mala.v + 12) { const L = C.filter((i) => P.lazo[i] === mala.p && !(P.marca[i] & HUYE) && P.alBorde(c, P.x[i], P.z[i]) < 40); if (L.length) P.orden(b, { q: 'propio', v: 'ruta', ids: L.slice(0, POR_PUEBLO - r.hay), blanco: r.p }); } }
    // más cargueros, mientras haya ruta que pague lo que sale en unos tres minutos; y sin comerse la etapa
    const quiero = Math.min(15, 4 + Math.floor(t / 60)), junta = t > E.m.etT[S.et - 1] - 40 && S.et < 4 && n >= 5 * S.et; if (n < quiero && !junta && P.cola[c].length < 2 && !P.cola[c].some((q) => q.k === 'car') && X.perdio.length < 3 && (mejor(-1)?.v ?? 0) > 28) P.orden(b, { q: 'producir', k: 'car', edif: c });
    // el litio de Salar y Estación sobra hasta que hay con qué gastarlo
    if (S.r.l > (S.et < 2 ? 100 : 340) && Math.min(S.r.c, S.r.h) < 200) P.orden(b, { q: 'trueque', de: 'l', a: S.r.c < S.r.h ? 'c' : 'h' });
    // las aduanas: a la primera barcaza, el paso por donde más cruzó el otro
    const B = E.ej.filter((i) => P.tipo[i] === BAR), A = E.ej.filter((i) => P.tipo[i] === ARP), quiere = t < 110 ? 0 : t < 540 ? 1 : t < 1080 ? 2 : 3, G = (Y.g ??= []); for (let k = G.length - 1; k >= 0; k--) if (!P.vivo[G[k].i] || P.gen[G[k].i] !== G[k].gen) G.splice(k, 1);
    const paso = () => { let m = -1, w = -1; for (let q = 0; q < X.cruces.length; q++) { if (G.some((g) => g.q === q) || ajena(P, 1 - b, q)) continue; const { x, z } = P.mapa.pasos[q]; if (P.pesa(1 - b, x, z, 70) > 300) continue; const v = 1 + X.cruces[q] + (q === 0 ? 0.5 : 0) - (Math.abs(z) > 200 ? 0.4 : 0); if (v > w) { w = v; m = q; } } return m; };
    const otro = (L) => { const M = L.filter((i) => !G.some((g) => g.i === i || g.a === i) && P.hp[i] > 0.7 * P.hpMax[i]); return M.sort((i, j) => d2(P, i, E.B.x, E.B.z) - d2(P, j, E.B.x, E.B.z) || i - j)[0]; };
    if (G.length < quiere && B.length > (t < 540 ? 0 : 2)) { const i = otro(B), q = i === undefined ? -1 : paso(); if (q >= 0 && P.orden(b, { q: 'propio', v: 'aduana', ids: [i], n: q })) G.push({ i, gen: P.gen[i], q, a: -1, vuelve: 0 }); }
    for (const g of G) {
      const { i } = g, p = puesto(P, b, g.q); if (E.m.aparta !== 0) aparta(E, i, true); if (g.a >= 0 && (!P.vivo[g.a] || P.tipo[g.a] !== ARP)) g.a = -1; if (g.a < 0 && A.length > 1) { const j = otro(A); if (j !== undefined) { g.a = j; P.orden(b, { q: 'mover', ids: [j], x: p.x + Math.sign(E.B.x) * 7, z: p.z + 7 }); } } if (g.a >= 0 && E.m.aparta !== 0) aparta(E, g.a, true);
      if (!g.vuelve && P.hp[i] < 0.67 * P.hpMax[i] && t - P.golpeT[i] < 4) { g.vuelve = 1; const m = puerto(P, b, E.B.x, E.B.z), L = [i, g.a].filter((k) => k >= 0); P.orden(b, { q: 'mover', ids: L, x: P.x[m] + Math.sign(-E.B.x) * 14, z: P.z[m] }); } else if (g.vuelve && P.hp[i] > 0.95 * P.hpMax[i]) { g.vuelve = 0; const q = paso(); if (q >= 0) g.q = q; }
      if (!g.vuelve && P.ord[i] !== MOVER && t >= (g.t ?? 0) && d2(P, i, P.mapa.pasos[g.q].x, P.mapa.pasos[g.q].z) > ALPASO * ALPASO) { g.t = t + 5; P.orden(b, { q: 'propio', v: 'aduana', ids: [i, g.a].filter((k) => k >= 0), n: g.q }); }
    }
    // sin pueblos el general no se anima nunca a la base: pide tener la mayoría. Alta Mar va cuando pesa bastante más, y con la partida ya larga se anima con menos: entre dos Alta Mar nadie tiene pueblos, y no terminaba nunca
    const M = E.main; if (E.m.embiste !== 0 && t > 780 && M.st === 'aguanta' && M.ids.length > 4 - 2 * E.vieja && !E.flaco && !(E.alarma?.p > 220) && t >= E.tNo) { const G = E.suCentro(M.cx, M.cz), v = E.suma(M.ids); if (G && v > (1.15 * P.pesa(1 - b, G.x, G.z, 200) + 1.1 * G.muro) * (1 - 0.6 * E.vieja)) E.va(M, G, v); }
  },
};
export default congela({ ...HSN, ia });
