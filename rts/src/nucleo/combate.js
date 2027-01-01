/**
 * A quién le tiran, cuándo y qué pasa cuando pega. El daño entra cuando el proyectil llega: el golpe se ve y se cobra a la vez.
 * `asig` es el daño que ya tiene prometido cada blanco y `vuelo` el que ya salió: así no le tiran cuarenta al mismo que está muerto.
 * A un edificio se le mide hasta la pared; el alcance de los edificios que tiran sale del medio.
 */
import { F, T, TIPOS, GALON, SUBE, CRECE, REFUGIO, MAR, BARCO, EMBISTE, PROYECTIL, PULSO } from './datos.js';
import { MOVER, ATACAR, AVANZAR, GUARDIA, PARAR, QUIETA, giraA } from './marcha.js';
import { alBorde } from './edificios.js';
import { cambia } from './pueblos.js';
import { enTregua } from './propio/reglas.js';
import { cubre, alcanza, PASA } from './cobijo.js';
import { enArco, vira, descansa, servida, ritmo, recargo, ventanas, asoma } from './ocupa.js';
import { alAlcance } from './agua/cruce.js';
import { delata } from './escondite.js';
import { aguantaTodo, avisaTiro } from './propio/unico.js';
import * as Cuentas from './cuentas.js';

const DT = 1 / 20, CADA = 8, VALLA = T.barricada, CENTRO = T.centro, PUEBLO = T.pueblo, OBR = T.obr, ADENTRO = 5;
const CASI = .11;                                                           // al que le hace menos que esto un barco no lo busca solo: la Escolta que pasa no se queda peleando con una casa, ni con un tanque en la playa. Si se lo mandan, sí
const CAZA = [T.exp, T.nav];                                                // van a buscar la artillería
/** Lo que promete pegarle al que eligió: un tiro, o segundo y medio de ráfaga. */
const promesa = (t, u) => { const A = con(t, u); return F.contra[t][u] * Math.max(A.dmg, (A.dmg / A.cd) * 1.5); };
/** Con qué le tira: lo de siempre, o la segunda arma del que tiene dos (`otra`, tablas.js). */
const UNA = TIPOS.map((k, t) => ({ arma: F.arma[t], dmg: F.dmg[t], cd: F.cd[t], v: F.vproy[t], disp: F.disp[t] })), DOS = UNA.map((a, t) => (F.otra[t] ? { ...a, arma: F.otra[t].arma, dmg: F.otra[t].dmg * PULSO, cd: F.otra[t].cd, v: PROYECTIL[F.otra[t].arma].v, disp: PROYECTIL[F.otra[t].arma].disp } : a));
const con = (t, u) => (F.con2[t] !== null && F.con2[t][u] ? DOS[t] : UNA[t]);
/** Lo que mejora a toda la tropa de un bando: el armamento y la etapa. */
const temple = (S) => (1 + SUBE.armas * S.mej.armas) * (1 + SUBE.etapa[S.et - 1]);
/** Cuánto divide el daño que recibe: galones, armamento y etapa. Los edificios, nada. El que va a flote recibe la mitad de lo que recibiría en tierra, con cualquier arma (plan/AGUA.md, parte 2). */
export const aguante = (P, e) => (F.edif[P.tipo[e]] ? 1 : (GALON.aguante[P.galon[e]] * temple(P.eco[P.bando[e]])) / (P.flota[e] ? MAR.mitad : 1));
/** Cuánto multiplica lo que pega: la ventaja de los suyos; galones, armamento y etapa la tropa; el Centro y el Depósito, la gente que tienen adentro, y el Centro además su etapa. */
export const empuje = (P, i) => { const t = P.tipo[i], S = P.eco[P.bando[i]], v = P.ley[P.bando[i]]?.ventaja?.pega[t] ?? 1; return v * (!F.edif[t] ? GALON.dano[P.galon[i]] * temple(S) : (t === CENTRO ? CRECE.tiro[S.et - 1] : 1) * (F.muelle[t] ? 1 : 1 + REFUGIO.tira * P.gente[i])); };   // los pesqueros guardados no tiran por el Astillero

/** El mejor blanco: al que mejor le pega, a tiro, cerca, y que no esté ya condenado. Primero lo que tira; después los obreros y, si no hay nada mejor, los edificios. -1 si no hay. */
export function busca(P, i, salvo = -1) {
  const t = P.tipo[i], q = P.ord[i], dentro = P.oficio[i] === ADENTRO, R = F.ran[t] + (dentro ? asoma(P, i) : 0), b = P.bando[i], K = F.contra[t], L = P.lista[1 - b], n = P.cuantas[1 - b], x = P.x[i], z = P.z[i], min = F.min[t], torre = F.edif[t], alMar = F.alMar[t] === 1, arco = F.arco[t], barco = F.red[t] === BARCO;   // el Astillero y el Submarino: sólo a lo que está en el agua
  if (!F.arma[t] || (q === MOVER && !F.anda[t])) return -1;
  const veo = torre || dentro || q === MOVER || q === PARAR || P.miope[i] > 0 ? R : q === AVANZAR || q === ATACAR ? Math.max(R + 12, 46) : q === GUARDIA ? R + 12 : R + (P.alerta[i] > 0 ? 60 : 12), v2 = veo * veo, actual = P.blanco[i], caza = CAZA.includes(t);
  let mejor = -1, mp = 0;
  for (let a = 0; a < n; a++) {
    const e = L[a], dx = P.x[e] - x; if (dx > veo || dx < -veo || P.fuera[e]) continue; const dz = P.z[e] - z, d2 = dx * dx + dz * dz; if (d2 > v2 || e === salvo || (P.encima[e] && P.tarea[e] === i)) continue;
    const u = P.tipo[e], k = K[u]; if (!k || (alMar && !P.flota[e] && F.red[u] !== BARCO)) continue; if (barco && k < CASI && !P.flota[e] && F.red[u] !== BARCO) continue; const d = Math.sqrt(d2); if (d < min || d >= P.visto[e] || (t === PUEBLO && P.parado[e] & 8) || (arco && !enArco(P, i, dx, dz))) continue;
    let p = k * Math.min(1, (F.dmg[t] * 3) / P.hp[e] + 0.4) * (d <= R && d <= alcanza(P, i, e, R) ? 1.6 : 1) * (1.4 - (d / veo) * 0.6) * (F.arma[u] ? 1 : 0.5) * (caza && F.min[u] ? 3 : 1), prom = P.asig[e];
    if (e === actual) { p *= 1.3; prom -= promesa(t, u); }
    if (prom > P.hp[e] * 1.15) p *= 0.35; if (p > mp) { mp = p; mejor = e; }
  }
  // los lugares del mapa que tiene el otro: tiran, o tapan al que tira. Con lo que no les hace casi nada, sólo si no hay otra cosa; la artillería, antes que a nadie
  for (const e of P.sitios) {
    const u = P.tipo[e]; if (P.bando[e] !== 1 - b || F.zanja[u] || e === salvo || !K[u] || (arco && !enArco(P, i, P.x[e] - x, P.z[e] - z))) continue; const d = alBorde(P, e, x, z); if (d < min || d > (!torre && !dentro && (q === AVANZAR || q === ATACAR) && !(P.miope[i] > 0) ? veo : R)) continue;
    let p = K[u] * recargo(P, e, F.arma[t]) * 0.8 * (d <= R ? 1.6 : 1) * (1.4 - (d / veo) * 0.6), prom = P.asig[e]; if (e === actual) { p *= 1.3; prom -= promesa(t, u); } if (prom > P.hp[e] * 1.15) p *= 0.35; if (p > mp) { mp = p; mejor = e; }
  }
  if (torre || mp >= 0.25 || !P.edis[1 - b].length) return mejor;
  // el que avanza va por los edificios que se cruza; el que está sin orden sólo le tira a lo que ya tiene a tiro, y si le están pegando sale a buscar la defensa que lo castiga
  const sale = (q === AVANZAR || q === ATACAR) && !(P.miope[i] > 0);
  for (const e of P.edis[1 - b]) {
    if (e === salvo) continue; const u = P.tipo[e], d = alBorde(P, e, x, z); if (barco && K[u] < CASI) continue; if (d >= P.visto[e] || (u === PUEBLO && P.parado[i] & 8)) continue; const arma = F.arma[u] && P.obra[e] >= 1 && servida(P, e); if (d < min || d > (sale ? veo : arma && P.alerta[i] > 0 && q !== GUARDIA && q !== PARAR && q !== MOVER ? R + 12 : R)) continue;
    let p = K[u] * recargo(P, e, F.arma[t]) * (arma ? 0.8 : 0.35) * (d <= R ? 1.6 : 1) * (1.4 - (d / veo) * 0.6), prom = P.asig[e]; if (e === actual) { p *= 1.3; prom -= promesa(t, u); } if (prom > P.hp[e] * 1.15) p *= 0.35; if (p > mp) { mp = p; mejor = e; }
  }
  return mejor;
}

/** ¿Le puede seguir tirando? Vivo, el mismo de antes, del otro bando y a la vista. */
const sirve = (P, i, e, gen) => P.vivo[e] === 1 && P.gen[e] === gen && (P.bando[e] === 1 - P.bando[i] || (P.bando[e] === 2 && F.lugar[P.tipo[e]] === 1 && P.ord[i] === ATACAR && P.manda[i].blanco === e)) && (!P.fuera[e] || F.edif[P.tipo[e]] === 1) && (P.visto[e] === Infinity || tapado(P, i, e)) && (!F.alMar[P.tipo[i]] || alAlcance(P, e)) && !(P.parado[e] & 8 && P.tipo[i] === PUEBLO) && !(P.encima[e] && P.tarea[e] === i);   // ni al que se le subió: ése está pegado al casco
/** Al que está a cubierto le sigue tirando el que lo ve; y si se lo mandaron atacar, va hasta verlo, salvo la artillería, que de tan cerca no tira. */
const tapado = (P, i, e) => F.min[P.tipo[i]] < P.visto[e] && (P.ord[i] === ATACAR || (F.edif[P.tipo[e]] ? alBorde(P, e, P.x[i], P.z[i]) : Math.sqrt(Cuentas.cuad(P.x[e] - P.x[i]) + Cuentas.cuad(P.z[e] - P.z[i]))) < P.visto[e]);
export function apunta(P) {
  const n = P.tope, paz = enTregua(P); P.asig.fill(0, 0, n);
  for (let i = 0; i < n; i++) {
    if (!P.vivo[i]) continue; const e = P.blanco[i];
    if (e >= 0) { if (paz || !sirve(P, i, e, P.genBlanco[i])) { P.blanco[i] = -1; P.tb[i] = Math.min(P.tb[i], (i + P.n) % 3); } else if (!P.mudo[i]) P.asig[e] += promesa(P.tipo[i], P.tipo[e]); }
  }
  for (let i = 0; i < n; i++) {
    if (!P.vivo[i] || P.fuera[i]) continue; const t = P.tipo[i];
    if (P.alerta[i] > 0) P.alerta[i] -= DT; if (P.libreDe[i] > 0) P.libreDe[i] -= DT; if (P.miope[i] > 0) P.miope[i] -= DT; if (P.fant[i] > 0) P.fant[i] -= DT;
    if (t === OBR) { P.torre[i] = P.giro[i]; P.estado[i] = P.marcha[i] !== QUIETA ? 1 : 0; continue; }
    if (P.ord[i] === ATACAR) { const o = P.manda[i]; P.ponBlanco(i, sirve(P, i, o.blanco, o.gen) ? o.blanco : -1); }
    else if (--P.tb[i] <= 0) { P.tb[i] = CADA; P.ponBlanco(i, paz ? -1 : busca(P, i)); }
    P.cd[i] = Math.max(0, P.cd[i] - DT); let e = P.blanco[i], hacia = P.giro[i], aTiro = false;
    if (e >= 0) {
      if (P.alerta[i] > 0) P.alerta[i] = Math.max(P.alerta[i], 2);           // mientras tenga con quién, sigue en pelea: si no, a los tres segundos vuelve a su lugar, le pegan otra vez y así
      let dx = P.x[e] - P.x[i], dz = P.z[e] - P.z[i], d = F.edif[P.tipo[e]] ? alBorde(P, e, P.x[i], P.z[i]) : Math.sqrt(dx * dx + dz * dz); P.dBlanco[i] = d; aTiro = d <= Math.min(alcanza(P, i, e, F.ran[t]), P.visto[e]) && d >= F.min[t];
      const firme = F.anda[t] || (P.marcha[i] === QUIETA && P.v[i] < 0.6);
      if (d < F.ran[t] * 1.25 && firme) hacia = Cuentas.atan2(dx, dz);
      if (aTiro && firme) {
        // plantada: el cuerpo también se acomoda hacia el blanco; la infantería siempre, el vehículo sólo si quedó muy cruzado
        const cuerpo = giraA(P.giro[i], hacia); if (P.marcha[i] === QUIETA && (F.inf[t] || Math.abs(cuerpo) > 0.9)) { const g = F.gira[t] * DT * (F.inf[t] ? 1 : 0.5); P.giro[i] += Math.max(-g, Math.min(g, cuerpo)); P.rumbo[i] = 9; }
        if (P.cd[i] <= 0 && !F.pasa[t] && !P.mudo[i] && !(P.muda[i] > 0) && Math.abs(giraA(P.torre[i], hacia)) < 0.14) {
          if (P.vuelo[e] >= P.hp[e] && P.ord[i] !== ATACAR) { const o = busca(P, i, e); P.tb[i] = CADA; if (o >= 0) { P.ponBlanco(i, o); e = o; } else e = -1; } else if (P.vuelo[e] < P.hp[e]) tira(P, i, e, d);
        }
      }
    }
    const g = F.torre[t] * DT, dt = giraA(P.torre[i], hacia); P.torre[i] += Math.max(-g, Math.min(g, dt));
    P.estado[i] = aTiro && P.blanco[i] >= 0 && !P.mudo[i] ? 2 : P.marcha[i] !== QUIETA ? 1 : 0;
  }
  for (let b = 0; b < 2; b++) for (const i of P.edis[b]) if (F.arma[P.tipo[i]]) defiende(P, i, paz);
  if (P.sitios.length) { for (const i of P.sitios) if (P.bando[i] < 2 && F.arma[P.tipo[i]]) defiende(P, i, paz); } ventanas(P, paz, DT, CON);
}
const CON = { busca, tira };
/** Un edificio que tira: elige, gira el cañón y tira. En obra, o mudo, nada. */
function defiende(P, i, paz) {
  const t = P.tipo[i], arco = F.arco[t]; if (P.obra[i] < 1 || P.mudo[i] || !servida(P, i)) { P.estado[i] = 0; return; } P.cd[i] = Math.max(0, P.cd[i] - DT * ritmo(P, i)); if (arco && vira(P, i, DT)) return; if (--P.tb[i] <= 0) { P.tb[i] = CADA; P.ponBlanco(i, paz ? -1 : busca(P, i)); }
  let e = P.blanco[i]; if (e < 0) { P.estado[i] = 0; if (arco) descansa(P, i, DT); return; } const dx = P.x[e] - P.x[i], dz = P.z[e] - P.z[i], d = F.edif[P.tipo[e]] ? alBorde(P, e, P.x[i], P.z[i]) : Math.sqrt(dx * dx + dz * dz); P.dBlanco[i] = d; if (d > Math.min(F.ran[t], P.visto[e]) || (F.alMar[t] && !P.flota[e] && F.red[P.tipo[e]] !== BARCO) || d < F.min[t] || (arco && !enArco(P, i, dx, dz))) { P.blanco[i] = -1; P.estado[i] = 0; return; }   // se le fue de alcance, o ya pisó tierra
  const hacia = Cuentas.atan2(dx, dz), g = F.torre[t] * DT; P.torre[i] += Math.max(-g, Math.min(g, giraA(P.torre[i], hacia))); P.estado[i] = 2; if (P.cd[i] > 0 || Math.abs(giraA(P.torre[i], hacia)) > 0.2) return;
  if (P.vuelo[e] >= P.hp[e]) { e = busca(P, i, e); if (e < 0) return; P.ponBlanco(i, e); return; } tira(P, i, e, d);
}

function tira(P, i, e, d) {
  const t = P.tipo[i], k = P.nProy, u = P.tipo[e], A = con(t, u); P.cd[i] += A.cd; P.tiroT[i] = P.t; if (P.escondidos) delata(P, i); if (k >= P.pA.length) return;
  const vuela = d / A.v, dano = A.dmg * empuje(P, i) * (0.9 + 0.2 * P.azar.num());
  // a dónde va el dibujo: donde va a estar el blanco cuando llegue, con la dispersión del arma; contra un edificio, a cualquier parte de lo que se ve de él
  if (F.aviso[t]) { const en = avisaTiro(P, i, e, dano, vuela); P.avisa({ q: 'tiro', de: i, a: e, x0: P.x[i], z0: P.z[i], x1: P.x[e], z1: P.z[e], arma: A.arma, vuela: en }); return; }
  const f = (A.disp * d) / F.ran[t], a = P.azar.num() - 0.5, c = P.azar.num() - 0.5, h = F.edif[u] ? F.radio[u] * 0.8 : 0, x1 = P.x[e] + P.mx[e] * vuela + a * 2 * f, z1 = P.z[e] + P.mz[e] * vuela + c * 2 * f;
  P.pDe[k] = i; P.pGenDe[k] = P.gen[i]; P.pBando[k] = P.bando[i]; P.pA[k] = e; P.pGenA[k] = P.gen[e]; P.pT[k] = vuela; P.pDano[k] = dano; P.pTipo[k] = t; P.pOx[k] = P.x[i]; P.pOz[k] = P.z[i]; P.nProy++; P.vuelo[e] += P.pCuenta[k] = (dano * F.contra[t][u] * recargo(P, e, A.arma) * (1 - cubre(P, e, P.x[i], P.z[i], A.arma, t).k)) / aguante(P, e);
  P.pX[k] = h ? P.x[e] + Math.max(-h, Math.min(h, P.x[i] - P.x[e])) + a * h * 0.6 : NaN; P.pZ[k] = h ? P.z[e] + Math.max(-h, Math.min(h, P.z[i] - P.z[e])) + c * h * 0.6 : NaN;
  P.avisa({ q: 'tiro', de: i, a: e, x0: P.x[i], z0: P.z[i], x1: h ? P.pX[k] : x1, z1: h ? P.pZ[k] : z1, arma: A.arma, vuela });
}

/* ------------------------------------------------------------ el que embiste */
/** Metros de la trompa de `i` al cuerpo de `e`. */
function trompa(P, i, e) {
  const t = P.tipo[i], u = P.tipo[e], x = P.x[i] + P.sen[i] * F.eje[t], z = P.z[i] + P.cos[i] * F.eje[t]; if (F.edif[u]) return P.alBorde(e, x, z) - F.radio[t];
  const dx = x - P.x[e], dz = z - P.z[e], s = F.eje[u], a = Math.max(-s, Math.min(s, dx * P.sen[e] + dz * P.cos[e])), b = dx - P.sen[e] * a, c = dz - P.cos[e] * a; return Math.sqrt(b * b + c * c) - F.radio[t] - F.radio[u];
}
/** Una vez por paso, después de que se movieron todos y si hay alguno (`P.pasan`): el que viene con carrera y toca a su blanco, o a otra máquina que se le cruzó, le pega según la velocidad (EMBISTE). Va por el mismo camino que cualquier tiro: la ventaja, los galones, CONTRA, las dos leyes. El choque lo frena, y hasta que pueda de nuevo se aparta (marcha.js). */
export function embisten(P) {
  if (enTregua(P)) return; for (let b = 0; b < 2; b++) for (let a = 0; a < P.cuantas[b]; a++) {
    const i = P.lista[b][a], t = P.tipo[i]; if (!F.pasa[t] || !P.vivo[i] || P.fuera[i] || P.cd[i] > 0 || P.mudo[i] || P.flota[i] || P.ord[i] === MOVER) continue; const corre = Math.min(P.v[i], P.vel[i]); if (corre <= EMBISTE.desde) continue;   // lo que avanza de verdad: el que empuja contra uno no junta velocidad
    let e = P.blanco[i]; if (e < 0 || !P.vivo[e] || !F.contra[t][P.tipo[e]] || trompa(P, i, e) > EMBISTE.toca) { e = -1; for (let c = 0, L = P.lista[1 - b], n = P.cuantas[1 - b]; c < n; c++) { const o = L[c], dx = P.x[o] - P.x[i]; if (dx > 9 || dx < -9 || !P.vivo[o] || P.fuera[o] || P.encima[o] || F.inf[P.tipo[o]] || !F.contra[t][P.tipo[o]] || !(P.visto[o] > 0) || Math.abs(P.z[o] - P.z[i]) > 9 || trompa(P, i, o) > EMBISTE.toca) continue; e = o; break; } if (e < 0) continue; }
    const v = EMBISTE.por * (corre - EMBISTE.desde) * empuje(P, i) * F.contra[t][P.tipo[e]] * recargo(P, e, F.arma[t]); P.avisa({ q: 'golpe', de: i, a: e, x: P.x[i] + P.sen[i] * (F.eje[t] + F.radio[t]), z: P.z[i] + P.cos[i] * (F.eje[t] + F.radio[t]), arma: F.arma[t], v: corre });
    P.v[i] *= EMBISTE.queda; P.cd[i] = F.cd[t]; P.tiroT[i] = P.t; dana(P, e, v, i, b, P.x[i], P.z[i], F.arma[t]);
  }
}

/** Los proyectiles en el aire: el que llega, pega. */
const DATOS = ['pDe', 'pGenDe', 'pBando', 'pA', 'pGenA', 'pT', 'pDano', 'pCuenta', 'pTipo', 'pX', 'pZ', 'pOx', 'pOz'];
export function vuelan(P) {
  for (let k = 0; k < P.nProy;) {
    if ((P.pT[k] -= DT) > 0) { k++; continue; }
    const e = P.pA[k], t = P.pTipo[k], de = P.gen[P.pDe[k]] === P.pGenDe[k] ? P.pDe[k] : -1, bd = P.pBando[k], x0 = P.pOx[k], z0 = P.pOz[k], dano = P.pDano[k], cuenta = P.pCuenta[k], suyo = P.pGenA[k], edif = F.edif[P.tipo[e]] === 1, x = edif ? P.pX[k] : P.x[e], z = edif ? P.pZ[k] : P.z[e], vive = P.vivo[e] && P.gen[e] === P.pGenA[k] && P.bando[e] !== bd && (!P.fuera[e] || edif);
    const arma = con(t, P.tipo[e]).arma, u = --P.nProy; for (let a = 0; a < DATOS.length; a++) { const V = P[DATOS[a]]; V[k] = V[u]; }
    if (P.vivo[e] && P.gen[e] === suyo) P.vuelo[e] = P.vuelo[e] - cuenta < 0.01 ? 0 : P.vuelo[e] - cuenta; if (!vive) continue; const b = P.bando[e];
    if (arma !== 'bala') P.avisa({ q: 'golpe', de, a: e, x, z, arma });
    const c = cubre(P, e, x0, z0, arma, t), v = dano * F.contra[t][P.tipo[e]] * recargo(P, e, arma); if (c.de >= 0) dana(P, c.de, v * c.k, de, bd, x0, z0, arma, t); dana(P, e, v * (1 - c.k), de, bd, x0, z0, arma);   // lo que tapó la barricada le entra a ella
    const R = F.area[t]; if (R && b < 2 && P.vallas[b].length) for (const o of P.vallas[b].slice()) { const d = P.alBorde(o, x, z); if (o !== e && d < R) dana(P, o, dano * F.contra[t][VALLA] * (1 - (0.6 * d) / R), de, bd, x0, z0, F.arma[t]); }
    if (R) { const L = P.lista[b]; for (let a = 0; a < P.cuantas[b]; a++) { const o = L[a]; if (o === e || !P.vivo[o] || P.fuera[o] || F.clase[P.tipo[o]] === 2) continue; const d2 = Cuentas.cuad(P.x[o] - x) + Cuentas.cuad(P.z[o] - z); if (d2 < R * R) dana(P, o, dano * F.contra[t][P.tipo[o]] * (1 - (0.6 * Math.sqrt(d2)) / R), de, bd, x0, z0, F.arma[t]); } }
  }
}

const GOLPE = { e: 0, de: 0, bd: 0, arma: '', x0: 0, z0: 0 };                // lo que se le cuenta a la ley: es siempre el mismo objeto, que esto pasa miles de veces
/** Le pegan. `de`: quién (o -1, si ya no está) · `bd`: de qué bando venía el tiro · `x0, z0`: desde dónde · `arma`: con qué, o 'maza' si fue a mano · `con`: el tipo del que tiró, si se sabe. Con leyes opinan las dos: primero la del que pega y después la del que recibe. */
export function dana(P, e, v, de, bd = 1 - P.bando[e], x0 = P.x[e], z0 = P.z[e], arma = 'maza', con = de >= 0 ? P.tipo[de] : -1, pasado = false) {
  if (!P.vivo[e] || v <= 0) return; const t = P.tipo[e], b = P.bando[e]; if (F.zanja[t] && F.lugar[t]) return;
  if (P.conLey) {
    if ((b > 1 && !F.lugar[t]) || enTregua(P) || (b < 2 && F.edif[t] && aguantaTodo(P, e))) return; const g = GOLPE; g.e = e; g.de = de; g.bd = bd; g.arma = arma; g.x0 = x0; g.z0 = z0;
    if (b < 2 && !pasado && !PASA.has(arma)) { const o = P.ley[b].tapa(P, b, g); if (o !== e && o >= 0 && P.vivo[o] && P.bando[o] === b && !P.fuera[o]) { P.avisa({ q: 'tapa', id: o, a: e, x0, z0 }); return dana(P, o, v, de, bd, x0, z0, arma, con, true); } }   // hay otro que se lo come: le entra lo mismo que le iba a entrar a éste, y no se pasa de nuevo
    if (bd === 1 - b) v = P.ley[bd].golpe(P, bd, v, g); if (b < 2) v = P.ley[b].golpe(P, b, v, g); if (!(v > 0)) return;   // al pueblo que se vació con el tiro en el aire, ese tiro no le hace nada
  }
  const edif = F.edif[t], x = P.x[e], z = P.z[e]; P.hp[e] -= v / aguante(P, e); if (!edif && P.alerta[e] <= 0 && P.blanco[e] < 0) P.tb[e] = Math.min(P.tb[e], 2);
  if (edif ? P.t - P.golpeT[e] > 1 : P.alerta[e] < 3) for (let a = 0; a < P.cuantas[b]; a++) { const o = P.lista[b][a]; if (P.alerta[o] < 3 && P.hp[o] > 0.5 * P.hpMax[o] && Math.abs(P.x[o] - x) < 70 && Math.abs(P.z[o] - z) < 70) { P.alerta[o] = 3; if (P.blanco[o] < 0) P.tb[o] = Math.min(P.tb[o], 3); } }   // le pegaron a uno: los de alrededor van a ayudar, nadie mira la pelea de al lado
  P.alerta[e] = 4; P.golpeT[e] = P.t; if (t !== VALLA) P.alarma(b, F.lugar[t] ? 'atacan' : edif ? 'base' : t === OBR ? 'obreros' : 'atacan', x, z); if (P.hp[e] > 0) return;
  if (t === PUEBLO) cambia(P, e, (P.conLey && (bd !== 1 - b || !P.ley[bd].seQueda)) || (con >= 0 && F.red[con] === BARCO) ? 2 : bd, de, bd); else P.mata(e, de, bd);   // el pueblo que rinde un barco queda vacío: un barco no toma pueblos
}
