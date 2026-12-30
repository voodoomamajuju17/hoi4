/**
 * La Comuna en el campo: quién duerme, y cómo está la red. Lo ven los dos, porque el otro tiene que saber qué romper y cuándo entrar. Se lee sin cartel:
 *   la que duerme      sin luz y con el cuerpo caído, gris y quieta (`unidades.apaga`): por eso no lleva el aro gris de todas. Al prenderse parpadea mientras se levanta
 *   al rojo            los Datacenters se prenden de abajo para arriba y las torres echan vapor; la tropa, que pega de más, va largando el suyo. El reloj, arriba de cada Datacenter: es lo que hay que romperle
 *   sin luz            algo se funde en cada Datacenter y media base queda a oscuras, de los Datacenters para afuera; cuando vuelve, se prende al revés. Nunca se apaga el Centro, ni lo que tira ni lo que está fabricando: eso anda igual, y a oscuras mentiría. El reloj, arriba de uno de los que se durmieron adelante
 *   el Desguace        tres montones que se achican de a uno con lo que se saca, y la grúa, que va del montón a la prensa mientras haya alguien trabajando
 * En el radar, los Datacenters al rojo y los dormidos del corte. Los modelos son los de PROPIOS (tools/edificios/asc.mjs). No hay luces de verdad ni sombras de más: es un dato por unidad y otro por edificio.
 */
import { Vista } from './piezas.js';
import { F, T } from '../../nucleo/datos.js';
import { HOJA, apagada, prendiendo } from '../../nucleo/propio/ASC.js';
import { C } from '../fx/texturas.js';
import { az, brilla, CHISPA, CLARO, HOLLIN, NARANJA, R } from '../fx/paleta.js';

const { sin, min, max, hypot, atan2, exp, floor, PI } = Math, entre = (v, a, b) => max(a, min(b, v)), vuelta = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const TORRES = [[3.1, 6.5, -2.75, 1], [3.2, 5.3, -0.35, 0.78]];                        // del Datacenter: la boca de cada torre, en metros desde el medio, y cuánto echa
const PIE = [4.4, -4.4], PRENSA = atan2(-3.6 - 4.4, -3.6 + 4.4), MONTON = [[1.35, 0.85, 0.94, 4.4], [-1.4, 0.75, 1, 2.3], [0.1, -1.35, 1.08, 0.3]];   // del Desguace: el pie de la grúa, para dónde queda la prensa, y los montones, en el orden en que se acaban: x, z, tamaño, giro
const CALIENTA = 1.8, ONDA = 70;                                         // segundos que tarda un Datacenter en ponerse al rojo · metros por segundo a los que corre el apagón
const VAPOR = [0.94, 0.95, 0.97], TIBIO = brilla(NARANJA, 0.6);
/** La luz que se corta no se va de una: parpadea dos veces. De 0 a 1, cuánto falta, a los `s` segundos. */
const parpadea = (s) => (s <= 0 ? 0 : s < 0.1 ? 0.8 : s < 0.2 ? 0.15 : s < 0.32 ? 0.9 : s < 0.4 ? 0.35 : 1);

export default class Comuna extends Vista {
  constructor(d) { super(d); this.t = 0; this.senala = new Set(); this.rojo = 0; this.corte = 0; this.fin = -99; this.oscuros = new Set(); this.patio = new Map(); this.debe = new Map(); this.sono = -9; this.antes = null; }
  _datacenters() { const P = this.P; return P.edis[this.b].filter((e) => P.tipo[e] === T.vivienda && P.obra[e] >= 1); }
  /** Los que se durmieron en el corte y están afuera: la tropa. */
  _dormidos() { const P = this.P, L = []; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (P.tipo[i] !== T.obr && !P.fuera[i] && apagada(P, i)) L.push(i); } return L; }

  /* ---------- lo que se oye */
  /** Al rojo, el corte y la vuelta los oyen los dos. */
  evento(e) { if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b || e.bando !== this.yo) return; const q = { carga: 'carga', apagon: 'corte', vuelve: 'vuelve' }[e.clave]; if (q) { this.sono = this.t; this.sonido?.propio?.('ASC', q, e.x, e.z); } }

  solidos(_alfa, dt) {
    this.t += dt; const X = this.P.propio[this.b]; this._llaves(); if (!this.edificios) return; if (X.apagon && this.corte !== X.apagon) this._corta(X); else if (!X.apagon && this.corte) { this.corte = 0; this.fin = this.P.t; }
    this._luces(dt, X); this._desguaces(dt); if (dt > 0 && this.fx?.humo) this._vapores(dt, X.carga > this.P.t);
  }
  /** Quién duerme, para el dibujo de cada una. Y si cambiaron varias juntas, o una a mano, se oye: sólo el dueño, que es el que lo mandó. */
  _llaves() {
    const P = this.P, U = this.unidades, L = P.lista[this.b], n = [0, 0], ya = this.antes; this.senala.clear(); this.antes = true; let x = 0, z = 0, mano = 0;
    for (let a = 0; a < P.cuantas[this.b]; a++) { const i = L[a], si = apagada(P, i) ? 1 : 0; if (si || prendiendo(P, i)) this.senala.add(i); if (!U || U.apaga[i] === si) continue; U.apaga[i] = si; if (!U.esta[i]) continue; n[si]++; x += P.x[i]; z += P.z[i]; if (P.marca[i] === 1) mano = 1; }
    const k = n[0] + n[1]; if (ya && k && this.yo === this.b && (k > 1 || mano) && this.t - this.sono > 0.8) { this.sono = this.t; this.sonido?.propio?.('ASC', n[0] >= n[1] ? 'prende' : 'apaga', x / k, z / k); }
  }

  /* ---------- los edificios */
  /** Qué queda a oscuras: se elige una vez, cuando se corta. De lo que ni tira ni es el Centro, la mitad, empezando por lo que está más adelante, igual que la tropa. */
  _corta(X) {
    const P = this.P, O = P.mapa.bases[1 - this.b], de = (e) => hypot(P.x[e] - O.x, P.z[e] - O.z), L = P.edis[this.b].filter((e) => P.obra[e] >= 1 && !F.arma[P.tipo[e]] && P.tipo[e] !== T.vivienda && !F.casa[P.tipo[e]]).sort((a, b) => de(a) - de(b));
    this.corte = X.apagon; this.oscuros = new Set(L.slice(0, Math.ceil(L.length / 2))); if (P.t - (X.apagon - HOJA.apagon) < 1 && this.fx?.humo) for (const e of this._datacenters()) this._funde(e);
  }
  _luces(dt, X) {
    const P = this.P, E = this.edificios, si = X.carga > P.t, B = P.mapa.bases[this.b]; this.rojo = si ? min(1, this.rojo + dt / CALIENTA) : max(0, this.rojo - dt / (X.apagon ? 0.3 : 0.9));
    for (const e of P.edis[this.b]) {
      const dc = P.tipo[e] === T.vivienda; if (dc) E.guia.set(e, [0, 0, -this.rojo, 0]); if (!dc && !this.oscuros.has(e)) { if (E.oscuro.has(e)) E.oscuro.delete(e); continue; }
      const lejos = dc ? 0 : hypot(P.x[e] - B.x, P.z[e] - B.z) / ONDA, v = this.corte ? parpadea(P.t - (this.corte - HOJA.apagon) - lejos) : 1 - parpadea(P.t - this.fin - lejos * 2); E.oscuro.set(e, P.obra[e] < 1 || (!dc && P.cola[e]?.length) ? 0 : v);
    }
  }
  /** Lo que va suelto en cada Desguace. La grúa no mira dónde está nadie: va y viene entre el montón que se está gastando y la prensa. */
  _desguaces(dt) {
    const P = this.P, E = this.edificios; if (!this.modelos.m.ASC_chatarra) return;
    for (const e of P.edis[this.b]) {
      if (P.tipo[e] !== T.huerta || P.obra[e] < 1) continue; const r = E.de.get(e), c = P.campos.find((q) => q.huerta === e); if (!r || r.obra < 1 || !c) continue; let g = this.patio.get(e); if (!g || g.gen !== P.gen[e]) this.patio.set(e, (g = { gen: P.gen[e], q: 1, giro: 0.3, va: 0, t: e }));
      const q = c.seca ? 0.06 : entre(c.q / c.max, 0, 1); g.q += (q - g.q) * (1 - exp(-3 * dt)); const tx = -Math.atan(r.sz), tz = Math.atan(r.sx), en = (x, z) => [r.x + x, r.y + r.sx * x + r.sz * z, r.z + z], o = { tx, tz, color: r.color, golpe: r.golpe, quema: r.quema, fab: -(E.oscuro.get(e) ?? 0) }; let cual = 2;
      MONTON.forEach(([x, z, s, giro], k) => { const f = entre(g.q * 3 - (2 - k), 0, 1); if (f < 0.02) return; cual = min(cual, k); E.pieza('ASC_chatarra', this.b, ...en(x, z), { ...o, giro, esc: s * (0.45 + 0.55 * f), ey: 0.35 + 0.65 * f, semilla: k }); });
      // medio ciclo en cada punta, y en el medio gira: sólo si hay alguien prendido trabajando
      if (c.g > 0 && !o.fab) g.t += dt; const u = (g.t / 7) % 1, al = u < 0.35 ? 0 : u < 0.5 ? (u - 0.35) / 0.15 : u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15, s = al * al * (3 - 2 * al), M = MONTON[cual], de = atan2(M[0] - PIE[0], M[1] - PIE[1]); g.de = g.de === undefined ? de : g.de + vuelta(de - g.de) * (1 - exp(-2 * dt));
      E.pieza('ASC_pluma', this.b, ...en(...PIE), { ...o, giro: g.de + vuelta(PRENSA - g.de) * s, semilla: r.semilla });
    }
    for (const e of this.patio.keys()) if (!P.vivo[e]) this.patio.delete(e);
  }

  /* ---------- vapor: copos de los mismos que el polvo y el humo (vista/efectos.js) */
  /** Cuántos copos tocan ahora, a tantos por segundo. */
  _toca(k, porSeg, dt) { const v = min(3, (this.debe.get(k) ?? R()) + porSeg * dt), n = floor(v); this.debe.set(k, v - n); return n; }
  _vapores(dt, rojo) {
    const P = this.P, fx = this.fx, H = fx.humo, t = fx.t, q = fx.q ?? 1;
    for (const e of P.edis[this.b]) {
      if (P.tipo[e] !== T.vivienda || P.obra[e] < 1 || (this.corte && P.t > this.corte - HOJA.apagon + 0.3)) continue; const y = this.edificios.de.get(e)?.y ?? 0; if (!fx.enCuadro(P.x[e], y + 10, P.z[e], 0.3)) continue;
      TORRES.forEach(([x, h, z, s], k) => {
        const a = this.rojo, fuerte = a > 0.25; for (let n = this._toca(e * 2 + k, (0.9 + 6.6 * a) * s * q, dt); n > 0; n--) {
          const X = P.x[e] + x + az(-0.3, 0.3) * s, Y = y + h - 0.35, Z = P.z[e] + z + az(-0.3, 0.3) * s;
          if (fuerte) H.pon(t, X, Y, Z, az(-0.5, 0.5), az(4, 6.5), az(-0.5, 0.5), az(2.2, 3.4), 0.85 * s, az(2.7, 3.8) * s * (fx.copoT ?? 1), 1.1, az(2.2, 3.2), C.humo + (R() * C.humos | 0), 0, VAPOR, 0.78 * (fx.copoA ?? 1)); else H.pon(t, X, Y, Z, 0, 0.9, 0, az(1.8, 2.6), 0.5 * s, az(1.2, 1.6) * s, 0.8, 0.9, C.humo + (R() * C.humos | 0), 0, VAPOR, 0.3);
        }
        if (a > 0.5 && R() < 5 * dt) fx.fuego?.pon(t, P.x[e] + x, y + h - 0.2, P.z[e] + z, 0, 0.6, 0, 0.4, 1.3 * s, 1.7 * s, 0, 0, C.brillo, 0, 0, TIBIO, 0.3);   // lo caliente de adentro, que asoma por la boca
      });
    }
    // la tropa que está pegando de más
    if (rojo) for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = P.lista[this.b][a], U = this.unidades; if (P.tipo[i] === T.obr || P.fuera[i] || !U?.esta[i] || this.senala.has(i)) continue; const veh = P.tipo[i] !== T.fus && P.tipo[i] !== T.at; if (!this._toca(`u${i}`, (veh ? 3.2 : 1.7) * q, dt)) continue;
      const g = U.g[i], l = veh ? 1.7 : 0.25, y = (U.y?.[i] ?? 0) + U.alto(i) * (veh ? 0.8 : 0.85), x = U.x[i] - sin(g) * l, z = U.z[i] - Math.cos(g) * l; if (fx.enCuadro(x, y, z, 0.05)) H.pon(t, x, y, z, az(-0.4, 0.4), az(1.6, 2.6), az(-0.4, 0.4), az(0.8, 1.3), veh ? 0.4 : 0.18, veh ? az(1.5, 2.1) : az(0.75, 1.05), 1.6, 1.6, C.humo + (R() * C.humos | 0), 0, VAPOR, 0.55);
    }
    if (this.debe.size > 400) this.debe.clear();
  }
  /** «Hasta que algo se funde»: el último golpe de vapor, humo sucio y unas chispas en las rejas. */
  _funde(e) {
    const P = this.P, fx = this.fx, t = fx.t, y = this.edificios.de.get(e)?.y ?? 0, x = P.x[e], z = P.z[e]; if (!fx.enCuadro(x, y + 5, z, 0.3)) return;
    for (const [a, h, b, s] of TORRES) for (let k = 0; k < 5; k++) fx.humo.pon(t + k * 0.05, x + a, y + h, z + b, az(-1.2, 1.2), az(5, 9), az(-1.2, 1.2), az(1.8, 2.8), 0.9 * s, az(3, 4.2) * s, 1.4, 1.8, C.humo + (R() * C.humos | 0), 0, k % 2 ? CLARO : HOLLIN, 0.7);
    for (let k = 0; k < 14; k++) fx.fuego.pon(t + az(0, 0.35), x + az(-3.4, 1.4), y + az(1.2, 3.6), z + 2.9, az(-4, 4), az(1, 6), az(2, 7), az(0.35, 0.8), 0.13, 0.04, 1.2, 14, C.chispa, 5, 0, CHISPA, 1.2);
    for (let k = 0; k < 4; k++) fx.humo.pon(t + az(0.2, 1.2), x + az(-3, 1), y + 3.6, z + az(-1.5, 2.5), az(-0.3, 0.3), az(0.8, 1.6), az(-0.3, 0.3), az(2, 3), 0.5, az(1.7, 2.4), 1.3, 1.6, C.humo + (R() * C.humos | 0), 0, HOLLIN, 0.5);
  }

  /* ---------- los relojes y el radar */
  actualiza() {
    const P = this.P, X = P.propio[this.b], p = this.piezas; if (X.carga > P.t) for (const e of this._datacenters()) p.reloj(e, X.carga, { color: 'naranja', parte: (X.carga - P.t) / HOJA.carga });
    if (X.apagon > P.t) { const o = P.mapa.bases[1 - this.b], L = this._dormidos().sort((i, j) => hypot(P.x[i] - o.x, P.z[i] - o.z) - hypot(P.x[j] - o.x, P.z[j] - o.z)); if (L.length) p.reloj(L[0], X.apagon, { color: this.b === this.yo ? 'suyo' : 'ambar', parte: (X.apagon - P.t) / HOJA.apagon }); }
  }
  radar(r) { const P = this.P, X = P.propio[this.b]; if (X.carga > P.t) for (const e of this._datacenters()) r.punto(P.x[e], P.z[e], { color: 'naranja', r: 5 }); if (X.apagon > P.t) for (const i of this._dormidos()) r.punto(P.x[i], P.z[i], { color: 'ambar', r: 3 }); }
}
