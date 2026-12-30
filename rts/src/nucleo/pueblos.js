/** Los cinco pueblos: el vacío se toma parándose al lado, desde PUEBLO.abre; el ajeno, tirándole hasta que se rinde. No se destruyen: cambian de dueño. */
import { F, T, PUEBLO, REPARAR } from './datos.js';
import { RECIEN } from './propio/reglas.js';

export const NADIE = 2;
export const cuantosPueblos = (P, b) => { let n = 0; for (const p of P.pueblos) if (P.bando[p] === b) n++; return n; };

/** Una vez por segundo: quién está tomando cada vacío, lo que da cada uno y lo que se arregla solo. */
export function pasaPueblos(P) {
  if (Math.round(P.t) === PUEBLO.abre) for (const b of [0, 1]) P.avisa({ q: 'aviso', bando: b, clase: 'pueblosabren' });
  for (let q = 0; q < P.pueblos.length; q++) {
    const p = P.pueblos[q], b = P.bando[p], da = P.mapa.pueblos[q].da;
    if (P.t >= PUEBLO.abre && (b === NADIE || P.conLey)) {
      const no = P.parado[p] & (b === NADIE ? 6 : 2), a0 = no || b === 0 ? 0 : P.ley[0].toma(P, 0, p), a1 = no || b === 1 ? 0 : P.ley[1].toma(P, 1, p), de = a0 > 0 && !a1 ? 0 : a1 > 0 && !a0 ? 1 : NADIE, v = de === 1 ? a1 : a0;   // con los dos cerca no lo toma nadie; el tapado y el desalojado, tampoco. Menos de 0: ésa no lo toma, y tampoco lo deja tomar
      if (de === NADIE || de !== P.tomaDe[p]) { P.toma[p] = de === NADIE ? 0 : v; P.tomaDe[p] = de; } else P.toma[p] += v; if (de !== NADIE && P.toma[p] >= 1 - 1e-4) { cambia(P, p, de); continue; }
    }
    if (b !== NADIE && !(P.parado[p] & 3)) { P.entra(b, da, P.ley[b].da); if (P.hp[p] < P.hpMax[p] && P.t - P.golpeT[p] > REPARAR.calma) P.hp[p] = Math.min(P.hpMax[p], P.hp[p] + PUEBLO.arregla); }
  }
}
/** Cambia de dueño; `b`: también puede quedar de nadie. El que estaba vacío queda con PUEBLO.nuevo de su vida (entero), o con RECIEN si hay leyes; el que se rindió, con PUEBLO.queda. `por` y `de`: quién lo rindió a tiros y de qué bando, que no siempre es el que se lo queda. Los que tenía adentro y no son del que se lo queda bajan al lado. */
export function cambia(P, p, b, por = -1, de = -1) {
  const antes = P.bando[p]; if (antes === b) return; if (P.conLey) { P.ley[0].cayo(P, 0, p, por, b, de); P.ley[1].cayo(P, 1, p, por, b, de); for (const j of P.abordo(p)) if (P.bando[j] !== b) P.apea(j, P.x[p], P.z[p]); P.marca[p] = P.vence[p] = 0; P.lazo[p] = -1; } const L = P.edis[antes]; L.splice(L.indexOf(p), 1); P.edis[b].push(p); P.bando[p] = b; P.hp[p] = P.hpMax[p] * (antes === NADIE ? (P.conLey ? RECIEN : PUEBLO.nuevo) : PUEBLO.queda); P.toma[p] = 0; P.tomaDe[p] = NADIE; P.golpeT[p] = P.t; P.blanco[p] = -1; P.cd[p] = F.cd[T.pueblo]; P.vuelo[p] = 0;
  P.avisa({ q: 'pueblo', id: p, antes, bando: b, x: P.x[p], z: P.z[p] });
}
