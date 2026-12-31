/**
 * La computadora en el mar (plan/AGUA.md, parte 10). Es lo que el Estratega sabe de más en un mapa con agua: lo arma `Estratega.empieza` sólo si hay `mapa.agua`, y en un campo seco no existe ni corre nada de esto.
 * Manda como una persona, con `P.orden`, y por las mismas listas de la base (`urge`, `crece`, `guerra`): no tiene plata aparte.
 *
 * Etapa 2, lo que hay:
 * - `base`: el Astillero en su caleta (`sitio`) cuando ya abrió la partida, los pesqueros hasta los que quiere, reponerlos si no se los están hundiendo, y un Nido en el pueblo del otro lado del agua si el otro puede llegar.
 * - `pesca`: el que quedó sin nada vuelve a pescar; del campo donde los corrieron se van un rato; pasan al que rinde más (el naufragio y la salmuera cuando se acaba lo de casa, y contra el faro cuando es propio, que es muelle);
 *   y de a uno se reparten entre lo que hay para sacar, según lo que le falta a la base.
 * - `alFaro`, `cruce`, `guarda`: con el permiso de cruzar, a un pueblo del otro lado del agua va una partida y no el grueso; se junta en la playa (`playa`), cruza toda junta y sólo si enfrente no la esperan con más de lo que lleva;
 *   y al tomarlo deja unos pocos hasta que haya una defensa. El grueso cruza nada más que por el quinto pueblo o cuando el otro ya tiene los cinco, y con el enemigo en casa vuelve como siempre.
 * - `seco`: ninguna orden de caminar termina en el agua. Con permiso, el que va a un punto mojado se mete a flote, sale por la orilla y lo vuelven a mandar: se le da la tierra más cercana.
 * La flota armada (Escolta, Submarino, Crucero: puntos 3 a 7 del plan) está en armada.js; de acá salen las tres puertas por donde la llama el Estratega: `base` (qué compra), `flota` (qué hace) y `contra` (qué cambia en la tropa de tierra).
 *
 * Qué quiere cada nivel lo dice `QUIERE`; cada cosa se puede pisar desde `m` (tools/cruces.mjs: `COMUN+mar=0` es la que ignora el agua).
 */
import { F, T, UNI, LADO, CELDA, REC, PUEBLO, AIRE, A_PIE } from '../datos.js';
import { celdas, alBorde, guardias } from '../edificios.js';
import { enLaOrilla } from './cruce.js';
import { muelle, PESCA, GUARDADO } from './pesca.js';
import { Armada } from './armada.js';
import * as Cuentas from '../cuentas.js';

/**
 * Por nivel. mar: 0, ignora el agua (ni Astillero, ni pesca, ni cruzar) · pesq: cuántos pesqueros [plan: cuatro; el Fácil, la mitad] · pesqYa: cuántos de ésos van con lo urgente; los demás, adelante de lo de crecer [a ojo]
 * mar0: desde qué segundo quiere el Astillero. El plan decía 2:30 y a la computadora no le da: a esa hora abren los pueblos, y los 150 del Astillero son los dos fusileros con los que se los gana. Medido en El Estrecho contra la que ignora
 *   el agua, 16 partidas por horario, lo que le lleva a los 20:00 en lo juntado y en lo que vale la tropa: a las 2:30, +88 y −111; a las 4:30, +454 y −117; a las 5:30, +697 y +61; a las 6:40, +650 y +187. Queda 5:30; el Fácil, 1,7 veces más tarde, como sus etapas
 * repone: segundos que espera para encargar otro después de que le hunden uno [a ojo] · reparte: 1, los mueve al campo que rinde más y según lo que le falta; 0, los deja donde los puso el núcleo
 * flota: qué parte de lo que vale la tropa va en barcos de guerra (0, ninguno) · flota0: desde cuándo · escolta: cuántas Escoltas quiere siempre · crucero: 1, se hace uno para castigar la costa si el otro no tiene con qué contestar [plan: 25 %; lo demás a ojo]
 * faro: 1, manda una partida al pueblo del otro lado del agua; 0, sólo si le toca en una de sus visitas · guarda: cuántos deja ahí al tomarlo, hasta que haya una defensa [a ojo] · nido: 1, le pone un Nido. Las dos cosas, sólo si el otro puede llegar (`vienen`)
 */
export const QUIERE = {
  1: { mar: 1, mar0: 560, pesq: 2, pesqYa: 0, repone: 150, reparte: 0, flota: 0.08, flota0: 1080, escolta: 1, crucero: 0, faro: 0, guarda: 0, nido: 0 },
  2: { mar: 1, mar0: 330, pesq: 4, pesqYa: 2, repone: 60, reparte: 1, flota: 0.25, flota0: 540, escolta: 2, crucero: 1, faro: 1, guarda: 2, nido: 1 },
  3: { mar: 1, mar0: 330, pesq: 4, pesqYa: 4, repone: 30, reparte: 1, flota: 0.25, flota0: 480, escolta: 2, crucero: 1, faro: 1, guarda: 2, nido: 1 },
};
/**
 * Cruzar [todo a ojo, menos lo que dice otra cosa]. pide: cuánto más que lo que hay enfrente tiene que valer lo que cruza: va medio minuto a flote sin tirar y recibiendo la mitad, y baja de a uno. Con 1,5, en una partida mirada,
 *   cuatro partidas seguidas de 600 a 800 contra un Nido y un guardia (400) cruzaron y no volvió ninguna; con 2,5, diez de a pie (665) contra un Nido y dos fusileros (242), tampoco. Con 2,8 y 3,1 y tanques adelante, lo tomaron: 3
 * poco: lo menos que se manda (un pueblo vacío se toma con uno) · parte: la partida no se lleva más que esta parte de la tropa · junta: segundos que espera en la playa a los que vienen atrás (los mismos 30 de un asalto)
 * espera: segundos en la playa sin que dé la cuenta antes de dejarlo · veda: cuántos deja pasar para volver a probar · hasta: segundos que tiene la partida para tomarlo · astillero: lo que pesa cada Astillero del otro a tiro del cruce (le tira sólo al que va a flote)
 * guarda: segundos que se quedan, como mucho, los que cuidan el pueblo tomado
 */
export const CRUZA = { pide: 3, poco: 50, parte: 0.6, junta: 30, espera: 45, veda: 150, hasta: 300, astillero: 200, guarda: 240 };
/**
 * Pescar. casa: a menos de estos metros de la base, un campo de mar es «de casa» (El Estrecho: el cardumen y el pecio quedan a 102 y a 98; el naufragio, a 222) · rinde: lo que junta un Pesquero contado en obreros (RINDE_OBRERO, 0,5 por segundo):
 * en casa 23 a 25 por minuto y afuera de 12 a 20 [medido, plan/AGUA.md parte 4] · sitio: hasta cuántos metros de la base se busca dónde poner el Astillero · veda: segundos que no vuelve al campo donde lo corrieron
 * cambia: se muda de campo si otro le queda a esta parte del viaje, o menos · cada: segundos entre una mudanza y la otra · queda: con menos que esto por pescar (lo que cuestan dos) no encarga otro
 */
export const PESCAR = { casa: 130, rinde: [0.8, 0.5], sitio: 120, veda: 90, cambia: 0.6, cada: 8, queda: 160 };
const MOLESTA = 220;   // la misma de estratega.js: lo que vale, como mucho, uno solo que anda molestando
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));

export class Flota {
  constructor(E) {
    const P = E.P, N = P.nav, A = P.anf, n = N.n, B = E.B, Q = QUIERE[E.nivel]; this.E = E; for (const k in Q) E.m[k] ??= Q[k];
    this.hizo = { astillero: null, pesq: 0, hundidos: 0, cruces: 0, nocruza: 0, faro: null };   // para medir: cuándo terminó el primer Astillero, pesqueros que sacó y que le hundieron, veces que cruzó y que no se animó, y cuándo tuvo el faro
    this.casa = P.mares.map((c) => lejos(c.x, c.z, B.x, B.z) < PESCAR.casa); this.malo = P.mares.map(() => 0); this.eran = 0; this.tRepone = this.tCambia = 0; this.no = new Map(); this.idas = new Map(); this.fallos = new Map(); this.armada = new Armada(this);   // no: hasta cuándo no se va a ese pueblo · idas: cuándo cruzó el último que fue · fallos: cuántas veces seguidas volvió sin tomarlo
    /** Los pueblos del otro lado del agua: `{ n, zona, playa: dónde se junta el que va, baja: adónde va al cruzar }`. `tierra[k]`: de cuál es cada celda seca de esas islas (su `n`), o 0. */
    this.tierra = new Uint8Array(n * n); this.lejanas = new Map(); if (!A) return;
    for (const p of E.islas) {
      const x = P.x[p], z = P.z[p], k0 = [[12, 0], [-12, 0], [0, 12], [0, -12], [15, 15], [-15, 15], [15, -15], [-15, -15]].map(([a, c]) => N.celdaDe(x + a, z + c)).find((k) => N.libre[1][k] && A.libre[1][k]); if (k0 === undefined) continue;
      const I = { n: this.lejanas.size + 1, zona: N.zona[1][k0], playa: null, baja: null }, z0 = N.zona[0][k0]; for (let k = 0; k < n * n; k++) if (N.zona[0][k] === z0 && N.libre[0][k]) this.tierra[k] = I.n;
      // la playa: de toda la orilla del continente, la que tiene menos agua hasta la isla; entre dos iguales (el mapa es un espejo), la de este lado
      A.mide(1, k0, 420); let m = -1, w = Infinity; for (let k = 0; k < n * n; k++) if (N.zona[1][k] === N.mayor[1] && A.ribera[k] <= 2 && !A.moja[k]) { const v = A.medido(k) + 0.25 * lejos(N.cx(k), N.cz(k), B.x, B.z); if (v < w) { w = v; m = k; } } if (m < 0) continue;
      const px = N.cx(m), pz = N.cz(m), d = lejos(px, pz, x, z) || 1, tx = px + ((px - x) / d) * 10, tz = pz + ((pz - z) / d) * 10; I.playa = E.pisable(tx, tz) ? { x: tx, z: tz } : { x: px, z: pz }; I.baja = { x: x + ((px - x) / d) * 13, z: z + ((pz - z) / d) * 13 }; this.lejanas.set(p, I);
    }
  }
  /** Lo que hace la flota armada, una vez por mirada del general. */
  flota() { this.armada.manda(); }
  contra(r) { this.armada.contra(r); }
  cazan(q) { return this.armada.cazan(q); }
  get sabe() { return this.E.P.cruza[this.E.bando] === 1; }
  /** Los pesqueros que tiene, vivos (los guardados en el Astillero también). */
  botes() { const P = this.E.P; return this.E.otros.filter((i) => F.pesca[P.tipo[i]] === 1); }

  /* ------------------------------------------------------------ la base */
  /** Lo que queda por pescar donde hoy se puede: en casa, o con dónde descargar. */
  queda() { const E = this.E, P = E.P; let v = 0; P.mares.forEach((c, j) => { if (c.q > 0 && (this.casa[j] || muelle(P, E.bando, c.x, c.z) >= 0)) v += c.q; }); return v; }
  /** Lo del mar en las listas de la base. El Astillero va con lo urgente: sin él no hay pesca ni cruce, y son 150. Los pesqueros, los primeros también y los demás adelante de lo de crecer: cada uno vuelve lo que costó en unos tres minutos y no ocupa lugar. */
  base({ urge, crece, guerra, obra, haz }) {
    const E = this.E, P = E.P, b = E.bando, m = E.m, t = P.t, n = E.n; this.vuelta(); if (!m.mar || !P.mar || !E.tiene('astillero')) return;
    if (E.E.astillero?.length && this.hizo.astillero === null) this.hizo.astillero = Math.round(t); if (this.sabe) for (const [p] of this.lejanas) if (P.bando[p] === b) this.hizo.faro ??= Math.round(t);
    if (!E.hay.astillero) { if (t >= m.mar0 && this.queda() > PESCAR.queda) obra(urge, 'astillero', 1, () => this.sitio()); return; }
    this.armada.compra({ guerra, haz, obra }); const A = E.que('pesq'), quiere = Math.min(m.pesq, UNI.pesq.tope); if (A.length && (n.pesq ?? 0) < quiere && t >= this.tRepone && this.queda() > PESCAR.queda * ((n.pesq ?? 0) + 1) && E.tiene('pesq') && P.pesa(1 - b, P.x[A[0]], P.z[A[0]], 90) <= MOLESTA) haz((n.pesq ?? 0) < m.pesqYa ? urge : crece, A[0], 'pesq');   // `crece` todavía está vacía: van adelante de lo demás de crecer
    if (m.nido && this.sabe && this.vienen()) for (const [p] of this.lejanas) if (P.bando[p] === b && !guardias(P, b, p) && t - P.golpeT[p] > 30 && !P.pesa(1 - b, P.x[p], P.z[p], 100)) { const x0 = P.x[p] + E.ax * 11, z0 = P.z[p] + E.az * 11; obra(guerra, 'nido', 1, () => E.lugar('nido', x0, z0, 24, (x, z) => lejos(x, z, x0, z0)), false); break; }
  }
  /** ¿El otro puede llegar al pueblo del otro lado del agua? Si sabe cruzar o tiene naves. Si no, no hay de quién cuidarlo. */
  vienen() { const P = this.E.P, o = 1 - this.E.bando; if (P.cruza[o] === 1) return true; for (let a = 0; a < P.cuantas[o]; a++) if (P.tipo[P.lista[o][a]] === T.nav) return true; return false; }
  /** Dónde va el Astillero: en la orilla de casa, con el atraque lo más cerca que se pueda de lo que hay para pescar ahí y sin pisar una calle. null si no hay. */
  sitio() {
    const E = this.E, P = E.P, b = E.bando, N = P.nav, R = P.mar, B = E.B, l = LADO.astillero, C = P.mares.filter((c, j) => this.casa[j] && c.q > 0), todo = C.reduce((s, c) => s + c.q, 0); if (!C.length || !R) return null;
    const de = P.edis[b].filter((e) => P.obra[e] >= 1 && F.alce[P.tipo[e]] > 0), c0 = P.ajusta('astillero', B.x, B.z), m = Math.ceil(PESCAR.sitio / CELDA), L = [];
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
      const x = c0.x + i * CELDA, z = c0.z + j * CELDA; if (Math.abs(x) > N.borde - 12 || Math.abs(z) > N.borde - 12) continue; const q = N.celdaDe(x, z); if (E.calle[q] || P.ocupa[q] >= 0 || P.mapa.paso[q] !== 0) continue;
      const Q = celdas(P, 'astillero', x, z); if (!Q || Q.some((k) => E.calle[k]) || !enLaOrilla(P, Q, l) || !de.some((e) => alBorde(P, e, x, z) < F.alce[P.tipo[e]])) continue;
      const k = R.cercana(0, x, z, R.mayor[0]); if (k < 0) continue; let v = 0.15 * lejos(x, z, B.x, B.z); for (const c of C) v += (lejos(R.cx(k), R.cz(k), c.x, c.z) * c.q) / todo; L.push({ x, z, v });
    }
    L.sort((p, q) => p.v - q.v || p.x - q.x || p.z - q.z); for (let a = 0; a < L.length && a < 12; a++) if (!P.cabe(b, 'astillero', L[a].x, L[a].z)) return L[a]; return null;
  }
  /** Los pesqueros también son manos: se suman a los que trabajan cada recurso, contados en obreros, para que la base reparta a los suyos sabiendo lo que entra del mar. */
  suma(L) { const P = this.E.P; L.mar = 0; for (const i of this.botes()) { const j = P.marDe[i]; if (j < 0) continue; const c = P.mares[j], v = PESCAR.rinde[this.casa[j] ? 0 : 1]; L.trabajan[c.k] += v; L.mar += v; if (c.q > 300) L.dura[c.k] += v; } }

  /* ------------------------------------------------------------ los pesqueros */
  /** Lo que cuesta pescar en el campo `j` para el bote `i`: el viaje al muelle, ida y vuelta, y un poco lo que tarda en llegar. Infinity si no se puede o no conviene ir. */
  viaje(i, j) {
    const E = this.E, P = E.P, b = E.bando, c = P.mares[j]; if (c.q <= 0 || this.malo[j] > P.t || (P.marDe[i] !== j && c.g >= c.lug)) return Infinity; const e = muelle(P, b, c.x, c.z); if (e < 0) return Infinity;
    if (P.pesa(1 - b, c.x, c.z, 60) > MOLESTA || P.pesa(1 - b, P.x[e], P.z[e], 60) > MOLESTA) return Infinity; return alBorde(P, e, c.x, c.z) * 2 + lejos(c.x, c.z, P.x[i], P.z[i]) * 0.3;
  }
  /** El mejor campo para ese bote; con `k`, sólo de ese recurso. -1 si no hay. */
  mejor(i, k = null) { let m = -1, w = Infinity; for (let j = 0; j < this.E.P.mares.length; j++) { if (k && this.E.P.mares[j].k !== k) continue; const v = this.viaje(i, j); if (v < w) { w = v; m = j; } } return m; }
  pesca() {
    const E = this.E, P = E.P, b = E.bando, t = P.t, m = E.m, B = this.botes(), manda = (i, j) => j >= 0 && P.orden(b, { q: 'pescar', ids: [i], campo: j });
    if (B.length < this.eran) { this.hizo.hundidos += this.eran - B.length; this.tRepone = t + m.repone; } this.hizo.pesq = P.eco[b].hechas.pesq ?? 0; this.eran = B.length; if (!B.length || !m.mar) return;
    // el campo donde a uno le pegaron o lo asustaron queda vedado un rato; si el susto fue en la caleta, lo de casa
    for (const i of B) { const j = P.marDe[i]; if (j >= 0 && P.susto[i] > t && P.oficio[i] !== GUARDADO && lejos(P.x[i], P.z[i], P.mares[j].x, P.mares[j].z) < P.mares[j].r + 45) this.malo[j] = t + PESCAR.veda; }
    for (const i of B) {
      if (P.oficio[i] === GUARDADO || P.susto[i] > t) continue; const j = P.marDe[i];
      if (P.oficio[i] !== PESCA) { if (P.ord[i] === 0) manda(i, this.mejor(i)); continue; }                    // quedó sin nada (se agotó todo lo que tenía a mano, o cayó el muelle)
      if (j >= 0 && this.malo[j] > t) { manda(i, this.mejor(i, P.mares[j].k) >= 0 ? this.mejor(i, P.mares[j].k) : this.mejor(i)); continue; }   // de ahí lo corrieron: a otro
    }
    if (!m.reparte || t < this.tCambia) return; const en = B.filter((i) => P.oficio[i] === PESCA && P.marDe[i] >= 0 && P.susto[i] <= t && P.fase[i] !== 2 && P.carga[i] < 3);
    // al que rinde más: el núcleo, cuando se acaba un campo, busca primero otro igual aunque quede del otro lado del mapa
    for (const i of en) { const j = P.marDe[i], a = this.viaje(i, j), o = this.mejor(i, null); if (o >= 0 && o !== j && this.viaje(i, o) < PESCAR.cambia * a && manda(i, o)) { this.tCambia = t + PESCAR.cada; return; } }
    // y entre lo que hay a mano, por lo que falta: la mitad a cada cosa, y uno más a lo que la base está pidiendo
    const todos = B.filter((i) => P.oficio[i] === PESCA && P.marDe[i] >= 0), hay = {}, i0 = en[0]; if (i0 === undefined) return; for (const i of todos) { const k = P.mares[P.marDe[i]].k; hay[k] = (hay[k] ?? 0) + 1; }
    const ks = REC.filter((k) => { if (!E.usa(k)) return false; const o = this.mejor(i0, k); return o >= 0 && this.viaje(i0, o) < 1.5 * this.viaje(i0, P.marDe[i0]) + 30; }); if (ks.length < 2) return;
    const meta = (k) => todos.length / ks.length + (ks.includes(E.falta) ? (k === E.falta ? 1 : -1 / (ks.length - 1)) : 0); let de = null, a = null, x = 0.99, y = 0.99; for (const k of ks) { const d = (hay[k] ?? 0) - meta(k); if (d > x) { x = d; de = k; } if (-d > y) { y = -d; a = k; } } if (!de || !a) return;
    const i = en.filter((q) => P.mares[P.marDe[q]].k === de).sort((p, q) => P.carga[p] - P.carga[q] || p - q)[0]; if (i !== undefined && manda(i, this.mejor(i, a))) this.tCambia = t + PESCAR.cada;
  }

  /* ------------------------------------------------------------ cruzar */
  /** ¿Ese pueblo queda del otro lado del agua y por ahora no se va? Sin permiso no se llega; con permiso, mientras dure la veda del que no se animó. */
  vedado(p) { return (this.no.get(p) ?? 0) > this.E.P.t; }
  /** ¿Es de una isla? Su número (`tierra`), mirando alrededor si el punto está tapado; 0 si no. */
  isla(x, z) { const N = this.E.P.nav; for (const [a, c] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) { const v = this.tierra[N.celdaDe(x + a, z + c)]; if (v) return v; } return 0; }
  mojado(x, z) { const A = this.E.P.anf; return !!A && A.moja[A.celdaDe(x, z)] === 1; }
  /**
   * Lo que hay que llevar para tomar un pueblo del otro lado. Lo que ya está ahí parado (tropa, defensas, y los Astilleros del otro, que le tiran al que cruza) vale `CRUZA.pide` veces: tira mientras uno va a flote.
   * Los del otro que van para ahí a flote (que `pesa` no cuenta) valen lo que valen: llegan igual de mojados. El que espera en su playa no cuenta. Y cada vez que se volvió sin tomarlo, la mitad más.
   */
  pide(p) {
    const E = this.E, P = E.P, N = P.nav, o = 1 - E.bando, x = P.x[p], z = P.z[p], n = this.lejanas.get(p)?.n ?? -1; let v = this.parado(x, z), w = 0;
    for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], d = lejos(P.x[i], P.z[i], x, z); if (P.flota[i]) { if (d < 130) w += E.vale(i); } else if (d >= 75 && F.arma[P.tipo[i]] && this.tierra[N.celdaDe(P.x[i], P.z[i])] === n) v += E.m.ojo * E.vale(i); }   // y los que andan por la isla, lejos del pueblo
    return (1 + 0.5 * (this.fallos.get(p) ?? 0)) * (CRUZA.pide * v + w);
  }
  /** Lo que hay parado en un lugar del otro lado del agua: tropa y defensas a 75 m, y los Astilleros del otro que llegan a tirarle al que cruza. */
  parado(x, z) { const E = this.E, P = E.P, o = 1 - E.bando; let v = E.hayQue(x, z, 75); for (const e of P.edis[o]) if (F.alMar[P.tipo[e]] && P.obra[e] >= 1 && lejos(P.x[e], P.z[e], x, z) < 90) v += CRUZA.astillero; return v; }
  /** `Estratega.hayQue` para un lugar de una isla, cuando ya se sabe cruzar: lo de siempre, `CRUZA.pide` veces. Así el general, y la ley que hace sus cuentas con `hayQue`, piden de más para ir ahí sin saber nada del agua. */
  caro(x, z, v) { return v > 0 && this.sabe && this.isla(x, z) ? CRUZA.pide * v : v; }
  /** Los que cruzaron, ¿volvieron con el pueblo? Si no, un rato no se va, cada vez más largo, y la próxima se pide más. */
  vuelta() { const E = this.E, P = E.P, t = P.t; for (const [p] of this.idas) { if (E.sqs.some((q) => q.T?.pt === p && q.T.cruzo)) continue; this.idas.delete(p); if (P.bando[p] === E.bando) this.fallos.delete(p); else { const f = (this.fallos.get(p) ?? 0) + 1; this.fallos.set(p, f); this.no.set(p, t + CRUZA.veda * f); } } }
  /**
   * Con permiso, al pueblo del otro lado va una partida: los que hagan falta de los que el grueso tiene más cerca de la playa (primero los de a pie si está vacío, y lo que aguanta si lo cuidan),
   * sin artillería, bestia ni nada que vuele (llega antes y solo), y nunca más que `CRUZA.parte` de la tropa.
   * Así el grueso no queda a flote ni del otro lado cuando le entran en casa.
   */
  alFaro(M, total) {
    const E = this.E, P = E.P, b = E.bando, t = P.t, m = E.m; if (!m.faro || !m.mar || !this.sabe || t < PUEBLO.abre || E.flaco || E.alarma?.p > MOLESTA || M.st === 'huye' || E.punta || E.pueblosDe(b) >= E.topePueblos) return;
    for (const [p, I] of this.lejanas) {
      if (P.bando[p] === b || !E.queda(p) || E.sqs.some((q) => q.T?.pt === p || q.pt === p)) continue; const falta = Math.max(CRUZA.poco, 1.2 * this.pide(p)), van = []; let v = 0;
      // a un pueblo vacío, los de a pie (a flote van todos igual de lento). Si lo cuidan, adelante lo que aguanta: a diez fusileros un Nido los barre en la playa
      const aPie = (i) => F.clase[P.tipo[i]] === A_PIE, cuidado = this.parado(P.x[p], P.z[p]) > 0, orden = (i) => (aPie(i) === cuidado ? 1 : 0);
      const C = M.ids.filter((i) => { const u = E.de.get(i); return u.sq === M && u.cura < 0 && P.tipo[i] !== T.art && P.tipo[i] !== T.bes && F.clase[P.tipo[i]] !== AIRE && P.hp[i] > 0.6 * P.hpMax[i]; }).sort((x, y) => (orden(x) - orden(y)) || E.dista(x, I.playa) / Cuentas.cuad(F.v[P.tipo[x]]) - E.dista(y, I.playa) / Cuentas.cuad(F.v[P.tipo[y]]) || x - y);
      for (const i of C) { if (v >= falta) break; van.push(i); v += E.vale(i); } if (v < falta || (van.length > 1 && v > CRUZA.parte * total)) continue;
      if (cuidado && !van.some(aPie)) { const i = C.find(aPie); if (i !== undefined) { van.push(i); v += E.vale(i); } }   // y uno de a pie, que con algunas leyes es el que toma el pueblo
      const G = E.aPueblo(p); G.hasta = t + CRUZA.hasta; return E.aparte('partida', van, G, v);
    }
  }
  /**
   * La orden de un grupo que va a un pueblo del otro lado del agua. Hasta que cruza, a la playa: ahí espera a los que vienen atrás y mira lo que hay enfrente; si no le da, se queda y al rato lo deja.
   * Cuando cruza van todos juntos y derecho al pueblo: a flote nadie se para. `g.tierra` le dice a `seco` de qué isla es el destino.
   */
  cruce(q, meta) {
    const E = this.E, P = E.P, G = q.T, I = q.st === 'va' && G && G.pt !== undefined ? this.lejanas.get(G.pt) : undefined; if (!I || !this.sabe) return meta(); const N = P.nav, r = 14 + 2.6 * Math.sqrt(q.ids.length), t = P.t;
    let v = 0, alla = 0; for (const i of q.ids) { const w = E.vale(i); v += w; if (P.flota[i] || this.tierra[N.celdaDe(P.x[i], P.z[i])] === I.n) alla += w; }
    if (G.cruzo || alla > 0.5 * v) { G.cruzo ??= t; G.entra = true; const g = meta(), va = (o) => o && { ...o, tierra: I.n }; return this.mojado(g.x, g.z) && g.blanco === undefined ? { q: 'avanzar', ...I.baja, r, tierra: I.n } : { ...g, tierra: I.n, art: va(g.art), atras: va(g.atras) }; }
    const playa = { q: 'avanzar', ...I.playa, r }; if (G.dejo) return playa; if (lejos(q.cx, q.cz, I.playa.x, I.playa.z) > 34) { G.tp = undefined; return playa; } G.tp ??= t;
    let juntos = 0; for (const i of q.ids) if (lejos(P.x[i], P.z[i], q.cx, q.cz) < 42) juntos += E.vale(i); if (t - G.tp < CRUZA.junta && !(t - G.tp > 3 && juntos > 0.88 * v)) return playa;
    // el grupo que arma una ley por su cuenta (los contratados de la Unión) ya hizo su cuenta y nadie más lo va a sacar de la playa: se junta y cruza. El grueso y las partidas del general, con la cuenta de acá
    const suyo = q === E.main || q.n === 'partida'; if (suyo && E.alarma?.p > MOLESTA && !G.apuro) { if (q !== E.main) { G.hasta = t; G.dejo = true; } return playa; }   // con el otro en casa no se empieza a cruzar: la partida se deshace y vuelve con el grueso
    if (G.apuro || !suyo || v > this.pide(G.pt)) { G.cruzo = t; G.entra = true; q.v0 = v; this.hizo.cruces++; this.idas.set(G.pt, t); return { q: 'avanzar', ...I.baja, r, tierra: I.n }; }
    if (t - G.tp > CRUZA.espera) { this.hizo.nocruza++; this.no.set(G.pt, t + CRUZA.veda); if (q === E.main) { E.aguanta(q, q.cx, q.cz); E.tEsp = t; } else { G.hasta = t; G.dejo = true; } }   // no da: la partida se deshace en la próxima mirada del general
    return playa;
  }
  /** El grupo que tomó el pueblo del otro lado deja ahí a los más baratos, hasta que haya una defensa; los demás vuelven. `true`: se quedó. */
  guarda(q) {
    const E = this.E, P = E.P, b = E.bando, p = q.T?.pt, n = E.m.guarda; if (!n || !this.vienen() || !this.lejanas.has(p) || P.bando[p] !== b || this.defendido(p) || E.sqs.some((o) => o.n === 'faro' && o.pt === p)) return false;
    const L = q.ids.slice().sort((x, y) => E.vale(x) - E.vale(y) || x - y); for (const i of L.slice(n)) { const u = E.de.get(i); u.sq = E.main; u.lleg = false; u.o = ''; } q.ids = L.slice(0, n); q.n = 'faro'; q.pt = p; q.fijo = true; q.hasta = P.t + CRUZA.guarda; E.aguanta(q, P.x[p] + E.ax * 9, P.z[p] + E.az * 9); return true;
  }
  defendido(p) { const P = this.E.P; return P.edis[this.E.bando].some((e) => F.def[P.tipo[e]] && P.tipo[e] !== T.pueblo && P.alLado[e] === p && P.obra[e] >= 1); }
  /** ¿Siguen los que cuidan el pueblo? Hasta que haya defensa, se pierda, pase el rato o los superen. */
  sigue(q) { const E = this.E, P = E.P; return P.bando[q.pt] === E.bando && P.t < q.hasta && !this.defendido(q.pt) && E.hayQue(q.cx, q.cz, 75) <= 1.6 * E.suma(q.ids); }
  /** Una orden de caminar nunca termina en el agua: con permiso, el punto mojado pasa a la tierra más cercana (la isla adonde va, si `g.tierra`; si no, el continente). */
  seco(g) {
    if (!this.sabe || g.blanco !== undefined || !Number.isFinite(g.x) || !this.mojado(g.x, g.z)) return g; const N = this.E.P.nav; let zona = N.mayor[1]; if (g.tierra) for (const I of this.lejanas.values()) if (I.n === g.tierra) zona = I.zona;
    const k = N.cercana(1, g.x, g.z, zona); return k < 0 ? g : { ...g, x: N.cx(k), z: N.cz(k) };
  }
}
