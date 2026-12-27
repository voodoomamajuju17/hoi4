/**
 * A quién le tiran, cuándo y qué pasa cuando pega. El daño entra cuando el proyectil llega: el golpe se ve y se cobra a la vez.
 * `asig` es el daño que ya tiene prometido cada blanco y `vuelo` el que ya salió: así no le tiran cuarenta al mismo que está muerto.
 */
import { F, GALON } from './datos.js';
import { MOVER, ATACAR, AVANZAR, GUARDIA, PARAR, QUIETA, giraA } from './marcha.js';

const DT = 1 / 20, CADA = 8;
/** Lo que promete pegarle al que eligió: un tiro, o segundo y medio de ráfaga. */
const promesa = (t, u) => F.contra[t][u] * Math.max(F.dmg[t], (F.dmg[t] / F.cd[t]) * 1.5);

/** El mejor blanco: al que mejor le pega, a tiro, cerca, y que no esté ya condenado. -1 si no hay. */
export function busca(P, i, salvo = -1) {
  const t = P.tipo[i], q = P.ord[i], R = F.ran[t], b = P.bando[i], K = F.contra[t], L = P.lista[1 - b], n = P.cuantas[1 - b], x = P.x[i], z = P.z[i], min = F.min[t];
  if (!F.arma[t] || (q === MOVER && !F.anda[t])) return -1;
  const veo = q === MOVER || q === PARAR ? R : q === AVANZAR || q === ATACAR ? Math.max(R + 12, 46) : q === GUARDIA ? R + 12 : R + (P.alerta[i] > 0 ? 60 : 12), v2 = veo * veo, actual = P.blanco[i];
  let mejor = -1, mp = 0;
  for (let a = 0; a < n; a++) {
    const e = L[a], dx = P.x[e] - x; if (dx > veo || dx < -veo) continue; const dz = P.z[e] - z, d2 = dx * dx + dz * dz; if (d2 > v2 || e === salvo) continue;
    const u = P.tipo[e], k = K[u]; if (!k) continue; const d = Math.sqrt(d2); if (d < min) continue;
    let p = k * Math.min(1, (F.dmg[t] * 3) / P.hp[e] + 0.4) * (d <= R ? 1.6 : 1) * (1.4 - (d / veo) * 0.6), prom = P.asig[e];
    if (e === actual) { p *= 1.3; prom -= promesa(t, u); }
    if (prom > P.hp[e] * 1.15) p *= 0.35; if (p > mp) { mp = p; mejor = e; }
  }
  return mejor;
}

export function apunta(P) {
  const n = P.tope; P.asig.fill(0, 0, n);
  for (let i = 0; i < n; i++) {
    if (!P.vivo[i]) continue; const e = P.blanco[i];
    if (e >= 0) { if (!P.vivo[e] || P.gen[e] !== P.genBlanco[i]) { P.blanco[i] = -1; P.tb[i] = Math.min(P.tb[i], (i + P.n) % 3); } else P.asig[e] += promesa(P.tipo[i], P.tipo[e]); }
  }
  for (let i = 0; i < n; i++) {
    if (!P.vivo[i]) continue; const t = P.tipo[i];
    if (P.alerta[i] > 0) P.alerta[i] -= DT; if (P.libreDe[i] > 0) P.libreDe[i] -= DT; if (P.fant[i] > 0) P.fant[i] -= DT;
    if (P.ord[i] === ATACAR) { const o = P.manda[i]; P.ponBlanco(i, P.vivo[o.blanco] && P.gen[o.blanco] === o.gen ? o.blanco : -1); }
    else if (--P.tb[i] <= 0) { P.tb[i] = CADA; P.ponBlanco(i, busca(P, i)); }
    P.cd[i] = Math.max(0, P.cd[i] - DT); let e = P.blanco[i], hacia = P.giro[i], aTiro = false;
    if (e >= 0) {
      if (P.alerta[i] > 0) P.alerta[i] = Math.max(P.alerta[i], 2);           // mientras tenga con quién, sigue en pelea: si no, a los tres segundos vuelve a su lugar, le pegan otra vez y así
      let dx = P.x[e] - P.x[i], dz = P.z[e] - P.z[i], d = Math.sqrt(dx * dx + dz * dz); P.dBlanco[i] = d; aTiro = d <= F.ran[t] && d >= F.min[t];
      const firme = F.anda[t] || (P.modo[i] === QUIETA && P.v[i] < 0.6);
      if (d < F.ran[t] * 1.25 && firme) hacia = Math.atan2(dx, dz);
      if (aTiro && firme) {
        // plantada: el cuerpo también se acomoda hacia el blanco; la infantería siempre, el vehículo sólo si quedó muy cruzado
        const cuerpo = giraA(P.giro[i], hacia); if (P.modo[i] === QUIETA && (F.inf[t] || Math.abs(cuerpo) > 0.9)) { const g = F.gira[t] * DT * (F.inf[t] ? 1 : 0.5); P.giro[i] += Math.max(-g, Math.min(g, cuerpo)); P.rumbo[i] = 9; }
        if (P.cd[i] <= 0 && Math.abs(giraA(P.torre[i], hacia)) < 0.14) {
          if (P.vuelo[e] >= P.hp[e] && P.ord[i] !== ATACAR) { const o = busca(P, i, e); P.tb[i] = CADA; if (o >= 0) { P.ponBlanco(i, o); e = o; } else e = -1; } else if (P.vuelo[e] < P.hp[e]) tira(P, i, e, d);
        }
      }
    }
    const g = F.torre[t] * DT, dt = giraA(P.torre[i], hacia); P.torre[i] += Math.max(-g, Math.min(g, dt));
    P.estado[i] = aTiro && P.blanco[i] >= 0 ? 2 : P.modo[i] !== QUIETA ? 1 : 0;
  }
}

function tira(P, i, e, d) {
  const t = P.tipo[i], k = P.nProy; P.cd[i] += F.cd[t]; if (k >= P.pA.length) return;
  const vuela = d / F.vproy[t], dano = F.dmg[t] * GALON.dano[P.galon[i]] * (0.9 + 0.2 * P.azar.num());
  P.pDe[k] = i; P.pGenDe[k] = P.gen[i]; P.pA[k] = e; P.pGenA[k] = P.gen[e]; P.pT[k] = vuela; P.pDano[k] = dano; P.pTipo[k] = t; P.nProy++; P.vuelo[e] += P.pCuenta[k] = (dano * F.contra[t][P.tipo[e]]) / GALON.aguante[P.galon[e]];
  // a dónde va el dibujo: donde va a estar el blanco cuando llegue, con la dispersión del arma
  const f = (F.disp[t] * d) / F.ran[t], ox = (P.azar.num() - 0.5) * 2 * f, oz = (P.azar.num() - 0.5) * 2 * f;
  P.avisa({ q: 'tiro', de: i, a: e, x0: P.x[i], z0: P.z[i], x1: P.x[e] + P.mx[e] * vuela + ox, z1: P.z[e] + P.mz[e] * vuela + oz, arma: F.arma[t], vuela });
}

/** Los proyectiles en el aire: el que llega, pega. */
export function vuelan(P) {
  for (let k = 0; k < P.nProy;) {
    if ((P.pT[k] -= DT) > 0) { k++; continue; }
    const e = P.pA[k], t = P.pTipo[k], de = P.gen[P.pDe[k]] === P.pGenDe[k] ? P.pDe[k] : -1, dano = P.pDano[k], cuenta = P.pCuenta[k], vive = P.vivo[e] && P.gen[e] === P.pGenA[k];
    const u = --P.nProy; P.pDe[k] = P.pDe[u]; P.pGenDe[k] = P.pGenDe[u]; P.pA[k] = P.pA[u]; P.pGenA[k] = P.pGenA[u]; P.pT[k] = P.pT[u]; P.pDano[k] = P.pDano[u]; P.pCuenta[k] = P.pCuenta[u]; P.pTipo[k] = P.pTipo[u];
    if (!vive) continue; const x = P.x[e], z = P.z[e], b = P.bando[e];
    if (F.arma[t] !== 'bala') P.avisa({ q: 'golpe', de, a: e, x, z, arma: F.arma[t] });
    P.vuelo[e] = P.vuelo[e] - cuenta < 0.01 ? 0 : P.vuelo[e] - cuenta; dana(P, e, dano * F.contra[t][P.tipo[e]], de);
    const R = F.area[t]; if (R) { const L = P.lista[b]; for (let a = 0; a < P.cuantas[b]; a++) { const o = L[a]; if (o === e || !P.vivo[o] || F.clase[P.tipo[o]] === 2) continue; const d2 = (P.x[o] - x) ** 2 + (P.z[o] - z) ** 2; if (d2 < R * R) dana(P, o, dano * F.contra[t][P.tipo[o]] * (1 - (0.6 * Math.sqrt(d2)) / R), de); } }
  }
}

export function dana(P, e, v, de) {
  if (!P.vivo[e] || v <= 0) return; P.hp[e] -= v / GALON.aguante[P.galon[e]]; if (P.alerta[e] <= 0 && P.blanco[e] < 0) P.tb[e] = Math.min(P.tb[e], 2); 
  if (P.alerta[e] < 3) for (let a = 0, b = P.bando[e], x = P.x[e], z = P.z[e]; a < P.cuantas[b]; a++) { const o = P.lista[b][a]; if (P.alerta[o] < 3 && Math.abs(P.x[o] - x) < 70 && Math.abs(P.z[o] - z) < 70) { P.alerta[o] = 3; if (P.blanco[o] < 0) P.tb[o] = Math.min(P.tb[o], 3); } }   // le pegaron a uno: los de alrededor van a ayudar, nadie mira la pelea de al lado
  P.alerta[e] = 4;
  P.alarma(P.bando[e], 'atacan', P.x[e], P.z[e]); if (P.hp[e] <= 0) P.mata(e, de);
}
