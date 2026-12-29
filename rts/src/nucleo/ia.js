/**
 * La computadora. Manda con `P.orden`, igual que una persona, y sabe lo mismo que ella (todavía no hay niebla): no hace trampa.
 * Cada tanto junta lo que sabe (dónde hay enemigos y qué son), reparte la tropa en dos o tres grupos y a cada uno le busca una pelea que le convenga.
 */
import { F } from './datos.js';
import { NADA } from './marcha.js';
import * as Cuentas from './cuentas.js';

/**
 * cada: segundos entre decisiones · grupos · sale: segundos hasta la primera salida · tarde: segundos que se demora cada grupo respecto del anterior con 50 unidades (con el doble, el doble: sus peleas también duran más)
 * rodea: los rápidos entran por el costado · junto: los grupos se esperan, y los rápidos no salen hasta que el grueso hizo contacto · afloja: con qué balance se retira (0, nunca) · cuida: saca de la línea al vehículo muy golpeado
 */
export const NIVELES = {
  // Fácil y Normal van en tres partes iguales y cada una entra por su cuenta: la que se adelanta pelea sola, y ahí está la ventaja de la persona. Difícil llega junta y rodea
  1: { cada: 10, grupos: 3, sale: 12, tarde: 14, rodea: false, junto: false, afloja: 0, cuida: false },
  2: { cada: 7, grupos: 3, sale: 10, tarde: 5, rodea: false, junto: false, afloja: 0.35, cuida: false },
  3: { cada: 3, grupos: 2, sale: 10, tarde: 0, rodea: true, junto: true, afloja: 0.45, cuida: true, escolta: true },
};
/** El rodeo, en metros: a qué distancia del grueso esperan los rápidos, cuánto se abren para entrar y a cuánto ya van derecho. */
export const RODEO = { al: 34, abre: 48, entra: 55, escolta: 45, espera: 170 };
export const JUNTA = 0, ATACA = 1, RODEA = 2, HUYE = 3;
const NT = F.precio.length;
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));

export class Computadora {
  constructor(P, bando, nivel = 2) {
    this.P = P; this.bando = bando; this.nivel = NIVELES[nivel] ? nivel : 2; this.c = NIVELES[this.nivel]; this.grupos = []; this.de = new Map(); this.empezo = P.t; this.de0 = P.cuantas[bando] || 50; this.prox = P.n + 10 + bando * 7;
    this.sale = this.c.sale + P.azar.num() * 6; this.corre = (P.azar.num() - 0.5) * 50;   // cuándo sale y por qué costado se junta, distinto cada vez: si no, dos batallas seguidas salen calcadas
  }
  paso() { if (this.P.n < this.prox || this.P.fin) return; this.prox = this.P.n + Math.round(this.c.cada * 20); this.piensa(); }

  /* ------------------------------------------------------------ cuentas */
  suma(ids) {
    const P = this.P, s = { n: ids.length, x: 0, z: 0, hp: new Float64Array(NT), ids, vale: 0 };
    for (const i of ids) { const t = P.tipo[i]; s.x += P.x[i]; s.z += P.z[i]; s.hp[t] += P.hp[i]; s.vale += (F.precio[t] * P.hp[i]) / P.hpMax[i]; } if (s.n) { s.x /= s.n; s.z /= s.n; } return s;
  }
  /** Quién gana si se cruzan: más de 1, gana A. Cuenta qué arma le entra a qué blindaje. */
  balance(A, B) {
    let ta = 0, tb = 0, da = 0, db = 0; for (let t = 0; t < NT; t++) { ta += A.hp[t]; tb += B.hp[t]; } if (!tb) return 9; if (!ta) return 0;
    for (let a = 0; a < NT; a++) for (let b = 0; b < NT; b++) { const pega = F.dmg[a] / F.cd[a] / F.hp[a], roba = F.dmg[b] / F.cd[b] / F.hp[b]; if (A.hp[a]) da += A.hp[a] * pega * F.contra[a][b] * (B.hp[b] / tb); if (B.hp[b]) db += B.hp[b] * roba * F.contra[b][a] * (A.hp[a] / ta); }
    return Math.sqrt((da * ta + 1) / (db * tb + 1));
  }
  /** Montones de enemigos: los que están a menos de 45 m entre sí van juntos. */
  montones() {
    const P = this.P, b = 1 - this.bando, L = P.lista[b], n = P.cuantas[b], puesto = new Set(), M = [];
    for (let a = 0; a < n; a++) { if (puesto.has(L[a])) continue; const g = [], x = P.x[L[a]], z = P.z[L[a]]; for (let c = a; c < n; c++) if (!puesto.has(L[c]) && lejos(P.x[L[c]], P.z[L[c]], x, z) < 45) { puesto.add(L[c]); g.push(L[c]); } M.push(this.suma(g)); }
    return M;
  }

  /* ------------------------------------------------------------ grupos */
  reparte() {
    const P = this.P, L = P.lista[this.bando], n = P.cuantas[this.bando], K = this.c.rodea && n < 60 ? 2 : this.c.grupos, sueltas = [];
    while (this.grupos.length < this.c.grupos) this.grupos.push({ papel: this.grupos.length, hace: JUNTA, ids: [], x: 0, z: 0, desde: P.t, v0: 0, fugas: 0, mandado: null });
    for (const g of this.grupos) g.ids = [];
    for (let a = 0; a < n; a++) { const i = L[a], d = this.de.get(i); if (d && d.gen === P.gen[i]) this.grupos[d.g].ids.push(i); else sueltas.push(i); }
    // el 1 es el de rodear: lo rápido. El 2 (difícil), un tercio de los tanques con los antitanques. El 0 es el grueso. En fácil, partes iguales
    const van = new Int32Array(NT); for (const i of sueltas) { const t = P.tipo[i], q = van[t]++; let g = 0; if (K < 2) g = 0; else if (!this.c.rodea) g = q % K; else if (F.v[t] > 8) g = 1; else if (K > 2) g = t === 1 || (t === 3 && q % 3 === 2) ? 2 : 0; this.de.set(i, { g, gen: P.gen[i] }); this.grupos[g].ids.push(i); this.grupos[g].mandado = null; }
    // el que quedó en nada se suma al que tenga más cerca
    const pocos = this.c.rodea && n < 24 ? 2 : 4;   // en un ejército chico, dos exploradores por el costado ya hacen la diferencia
    for (const g of this.grupos) if (g.ids.length && g.ids.length < pocos && n > g.ids.length) { const s = this.suma(g.ids); let m = null, md = 1e9; for (const o of this.grupos) if (o !== g && o.ids.length >= pocos) { const u = this.suma(o.ids), d = lejos(s.x, s.z, u.x, u.z); if (d < md) { md = d; m = o; } } if (m) { for (const i of g.ids) { this.de.set(i, { g: this.grupos.indexOf(m), gen: P.gen[i] }); m.ids.push(i); } g.ids = []; m.mandado = null; } }
    if (this.de.size > 2 * n + 50) for (const [i, d] of this.de) if (!P.vivo[i] || P.gen[i] !== d.gen) this.de.delete(i);
  }
  manda(g, q, x, z, cola = false) {
    const lim = this.P.mapa.medio - 14; x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z)); this.P.orden(this.bando, { q, ids: g.ids, x, z, cola }); if (!cola) g.mandado = { q, x, z, t: this.P.t };
  }
  pasa(g, hace) { if (g.hace !== hace) { g.hace = hace; g.desde = this.P.t; g.mandado = null; } }

  piensa() {
    const P = this.P, C = this.c; this.reparte(); const M = this.montones(); if (!M.length || !P.cuantas[this.bando]) return;
    const yo = this.suma([...P.lista[this.bando].subarray(0, P.cuantas[this.bando])]), casa = P.mapa.bases[this.bando], G = this.grupos.filter((g) => g.ids.length); for (const g of G) { g.s = this.suma(g.ids); g.v0 = Math.max(g.v0, g.s.vale); g.choca = P.cerca(g.s.x, g.s.z, 62, 1 - this.bando).length > 0; }
    // el primer lugar de reunión: un poco adelante de donde está el grueso, del lado del enemigo
    this.punto ??= { x: yo.x + (M[0].x - yo.x) * 0.12, z: yo.z + (M[0].z - yo.z) * 0.12 + this.corre };
    const T = this.elige(M, yo, G); if (C.cuida) this.saca(casa);
    for (const g of G) this.decide(g, G, this.nivel === 1 ? this.cercano(M, g.s) : T, yo, casa);
  }
  cercano(M, s) { return M.reduce((a, e) => (lejos(e.x, e.z, s.x, s.z) < lejos(a.x, a.z, s.x, s.z) ? e : a)); }
  /** Contra qué montón va todo el ejército: el que mejor le gana, que no quede lejos, y sin cambiar de idea a cada rato. El que ya está peleando con uno de los nuestros, primero. */
  elige(M, yo, G) {
    let m = null, mp = -1;
    for (const e of M) {
      const pelea = G.some((g) => g.choca && lejos(g.s.x, g.s.z, e.x, e.z) < 75), sigue = this.va && lejos(this.va.x, this.va.z, e.x, e.z) < 45;
      const p = Math.min(2.5, this.balance(yo, e)) * Cuentas.exp(-lejos(e.x, e.z, yo.x, yo.z) / 220) * (e.n < 3 ? 0.6 : 1) * (pelea ? 2 : 1) * (sigue ? 1.3 : 1); if (p > mp) { mp = p; m = e; }
    }
    // al medio de lo que hay ahí, no de lo que tocó juntar: contra un ejército ancho, ir a un pedazo de la punta es darle el costado
    for (let k = 0; k < 2; k++) { const L = this.P.cerca(m.x, m.z, 60, 1 - this.bando); if (L.length) m = this.suma(L); }
    this.va = { x: m.x, z: m.z }; return m;
  }
  /** Difícil: el vehículo que quedó muy golpeado se corre para atrás una vez, y vuelve a entrar cuando se lo llevan los demás. */
  saca(casa) {
    const P = this.P, b = this.bando;
    for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a], d = this.de.get(i); if (F.inf[P.tipo[i]] || !d || d.salvo || P.hp[i] > P.hpMax[i] * 0.3 || P.alerta[i] <= 0) continue; d.salvo = true;
      const x = casa.x - P.x[i], z = casa.z - P.z[i], l = Math.sqrt(x * x + z * z) || 1; if (l > 60) { P.orden(b, { q: 'mover', ids: [i], x: P.x[i] + (x / l) * 32, z: P.z[i] + (z / l) * 32 }); d.hasta = P.t + 9; }
    }
  }

  decide(g, G, m, yo, casa) {
    const P = this.P, s = g.s, C = this.c, hace = P.t - g.desde, orden = G.indexOf(g);
    if (g.hace === HUYE) { if (hace > 20 || lejos(s.x, s.z, g.x, g.z) < 22) { g.v0 = s.vale; this.pasa(g, JUNTA); } else return; }
    // va perdiendo: se retira hacia los suyos; si no hay a dónde ir, hacia su base. Una sola vez, que escapar también cuesta
    if (C.afloja && g.choca && !g.fugas && s.vale < g.v0 * 0.75) {
      const b = this.balance(this.suma(P.cerca(s.x, s.z, 70, this.bando)), this.suma(P.cerca(s.x, s.z, 70, 1 - this.bando)));
      if (b < C.afloja) {
        const otro = G.filter((o) => o !== g && o.hace !== HUYE && lejos(o.s.x, o.s.z, s.x, s.z) > 45).sort((a, c) => c.s.vale - a.s.vale)[0], x = otro ? otro.s.x : casa.x, z = otro ? otro.s.z : casa.z, d = lejos(x, z, s.x, s.z) || 1, l = Math.min(d, 110);
        g.x = s.x + ((x - s.x) / d) * l; g.z = s.z + ((z - s.z) / d) * l; g.fugas++; this.pasa(g, HUYE); return this.manda(g, 'mover', g.x, g.z);
      }
    }
    const alguien = this.nivel > 1 ? G.some((o) => o.choca) : g.choca, rapido = C.rodea && g.papel === 1 && G.length > 1;
    if (g.hace === JUNTA) {
      // se juntan antes de salir; si alguno ya está peleando, se terminó la espera
      const p = this.punto, cerca = g.ids.filter((i) => lejos(P.x[i], P.z[i], p.x, p.z) < 34).length;
      if (!g.fugas) { if (!g.mandado) this.manda(g, 'avanzar', p.x + (orden === 2 ? -10 : 0), p.z + (orden ? (orden === 1 ? 26 : -26) : 0)); if (!alguien && (P.t - this.empezo < this.sale + orden * C.tarde * Math.max(0.6, this.de0 / 50) || (cerca < g.ids.length * 0.75 && hace < 16 + this.sale))) return; }
      this.pasa(g, rapido ? RODEA : ATACA);
    }
    if (g.hace === RODEA) {
      if (g.mandado?.entra) { if (g.choca || P.t - g.mandado.t > 25) this.pasa(g, ATACA); else return; }
      else if (C.junto && !alguien) {
        // al costado y un poco atrás del grueso, hasta que el grueso se tope con algo
        const o = G.find((x) => x !== g), ax = m.x - o.s.x, az = m.z - o.s.z, d = Math.sqrt(ax * ax + az * az) || 1, k = this.mano(), x = o.s.x - (ax / d) * 14 + (az / d) * RODEO.al * k, z = o.s.z - (az / d) * 14 - (ax / d) * RODEO.al * k;
        if (lejos(s.x, s.z, x, z) > 22) this.manda(g, 'mover', x, z); return;
      } else {
        // ahora sí: abierto, a la altura del enemigo, y de ahí para adentro
        const ax = m.x - s.x, az = m.z - s.z, d = Math.sqrt(ax * ax + az * az) || 1, k = this.mano(), abre = RODEO.abre; if (d < RODEO.entra) this.pasa(g, ATACA);
        else { this.manda(g, 'mover', m.x - (ax / d) * 12 + (az / d) * abre * k, m.z - (az / d) * 12 - (ax / d) * abre * k); this.manda(g, 'avanzar', m.x, m.z, true); g.mandado.entra = true; return; }
      }
    }
    if (C.junto && !g.choca && G.length > 1) {
      // nadie llega solo: el que se adelantó espera a los que vienen atrás
      const d = lejos(s.x, s.z, m.x, m.z); let atras = 0; for (const o of G) if (o !== g && !(C.rodea && o.papel === 1) && o.hace !== HUYE) atras = Math.max(atras, lejos(o.s.x, o.s.z, m.x, m.z));
      if (!alguien && d < 190 && d < atras - 24) { if (g.mandado?.q !== 'guardia') this.manda(g, 'guardia', s.x, s.z); return; }
    }
    // si el otro ya viene, lo espera formado: el que llega caminando entra de a uno
    if (C.escolta && !alguien && !rapido) { const x = s.x - m.x, z = s.z - m.z, d = Math.sqrt(x * x + z * z) || 1; let v = 0; for (const i of m.ids) v += (P.vel[i] * (Cuentas.sin(P.giro[i]) * x + Cuentas.cos(P.giro[i]) * z)) / d; if (d < RODEO.espera && v / m.n > 1.5) { if (g.mandado?.q !== 'guardia') this.manda(g, 'guardia', s.x, s.z); return this.escolta(g, m); } }
    const ids = g.ids, o = g.mandado; let ociosos = 0; for (const i of ids) if (P.ord[i] === NADA && P.blanco[i] < 0) ociosos++;
    if (!o || o.q === 'guardia' || lejos(o.x, o.z, m.x, m.z) > (g.choca ? 30 : 18) || (ociosos > ids.length * 0.3 && P.t - o.t > 3)) { g.ids = ids.filter((i) => !(this.de.get(i).hasta > P.t)); if (g.ids.length) this.manda(g, 'avanzar', m.x, m.z); g.ids = ids; }
    if (C.escolta) this.escolta(g, m);
  }
  /** Difícil: los antitanques llegan más lejos que un tanque, así que el tanque que va adelante de su infantería se come los cohetes de todos. Los tanques marchan detrás de la gente de a pie y entran cuando ella ya está tirando. */
  escolta(g, m) {
    const P = this.P, a = this.suma(g.ids.filter((i) => F.inf[P.tipo[i]])), T = g.ids.filter((i) => !F.inf[P.tipo[i]] && !(this.de.get(i).hasta > P.t)); if (a.n < 3 || !T.length) return; const x = m.x - a.x, z = m.z - a.z, d = Math.sqrt(x * x + z * z) || 1, ya = d < RODEO.escolta;
    if (ya) { if (g.atras) { g.atras = 0; P.orden(this.bando, { q: 'avanzar', ids: T, x: m.x, z: m.z }); } return; } g.atras = 1; P.orden(this.bando, { q: 'mover', ids: T, x: a.x - (x / d) * 12, z: a.z - (z / d) * 12 });
  }
  /** De qué lado se abre primero: se sortea una vez por partida. */
  mano() { return (this._mano ??= this.P.azar.num() < 0.5 ? 1 : -1); }
}
