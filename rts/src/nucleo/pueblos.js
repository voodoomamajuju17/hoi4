/** Los cinco pueblos: el vacío se toma parándose al lado, desde PUEBLO.abre; el ajeno, tirándole hasta que se rinde. No se destruyen: cambian de dueño. */
import { F, T, PUEBLO, REPARAR } from './datos.js';
import { fuerza } from './economia.js';

export const NADIE = 2;
export const cuantosPueblos = (P, b) => { let n = 0; for (const p of P.pueblos) if (P.bando[p] === b) n++; return n; };

/** Una vez por segundo: quién está tomando cada vacío, lo que da cada uno y lo que se arregla solo. */
export function pasaPueblos(P) {
  if (Math.round(P.t) === PUEBLO.abre) for (const b of [0, 1]) P.avisa({ q: 'aviso', bando: b, clase: 'pueblosabren' });
  for (let q = 0; q < P.pueblos.length; q++) {
    const p = P.pueblos[q], b = P.bando[p], da = P.mapa.pueblos[q].da;
    if (b === NADIE) {
      if (P.t < PUEBLO.abre) continue;
      const a0 = fuerza(P, 0, P.x[p], P.z[p], PUEBLO.cerca), a1 = fuerza(P, 1, P.x[p], P.z[p], PUEBLO.cerca), de = a0 && !a1 ? 0 : a1 && !a0 ? 1 : NADIE;   // con los dos cerca no lo toma nadie
      if (de === NADIE || de !== P.tomaDe[p]) { P.toma[p] = de === NADIE ? 0 : 1 / PUEBLO.toma; P.tomaDe[p] = de; } else if ((P.toma[p] += 1 / PUEBLO.toma) >= 1 - 1e-4) cambia(P, p, de);
    } else { const S = P.eco[b]; S.r[da] += PUEBLO.da; S.juntado[da] += PUEBLO.da; if (P.hp[p] < P.hpMax[p] && P.t - P.golpeT[p] > REPARAR.calma) P.hp[p] = Math.min(P.hpMax[p], P.hp[p] + PUEBLO.arregla); }
  }
}
/** Cambia de dueño. El que estaba vacío queda con PUEBLO.nuevo de su vida (entero); el que se rindió, con PUEBLO.queda. */
export function cambia(P, p, b) {
  const antes = P.bando[p]; if (antes === b) return; const L = P.edis[antes]; L.splice(L.indexOf(p), 1); P.edis[b].push(p); P.bando[p] = b; P.hp[p] = P.hpMax[p] * (antes === NADIE ? PUEBLO.nuevo : PUEBLO.queda); P.toma[p] = 0; P.tomaDe[p] = NADIE; P.golpeT[p] = P.t; P.blanco[p] = -1; P.cd[p] = F.cd[T.pueblo]; P.vuelo[p] = 0;
  P.avisa({ q: 'pueblo', id: p, antes, bando: b, x: P.x[p], z: P.z[p] });
}
