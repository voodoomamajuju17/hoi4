/**
 * Roma en el campo. Lo ven los dos, y se lee sin cartel:
 *   el águila    en su palo, al lado del primero de la legión, con la tabla del número y un galón por grado. Siempre de cara al que mira. Mientras se forma la van levantando, y queda derecha cuando está lista; si cae entera, el palo se cae ahí
 *   la legión    un redondel cortado a los pies de los suyos; al recién llegado se le va cerrando hasta que sabe lo que los otros
 *   se forma     el aro del piso, que se cierra en los ocho segundos: ahí es cuando hay que entrarle
 *   el Testudo   parado abre a los costados la pared de escudos, y en marcha la pliega. Cuando recibe por otro, saltan chispas en su frente y se marca para dónde tapa
 * Los modelos son los de PROPIOS (tools/edificios/nre.mjs) y van en el dibujo de los edificios: ni una luz ni un dibujo de más.
 */
import { Vista } from './piezas.js';
import { F, T } from '../../nucleo/datos.js';
import { DT } from '../../nucleo/partida.js';
import { HOJA, NUMERO, legiones, quedan } from '../../nucleo/propio/NRE.js';

const { sin, cos, min, max, atan2, hypot, exp, PI } = Math, lim = (v, a, b) => min(b, max(a, v));
const TABLA = ['', 'uno', 'cinco', 'doce'], ECHA = -0.34, GALONES = 0.4, LADO = 0.62;   // la pieza de cada número · cuánto se echa para atrás el palo, que desde arriba si no se ve de canto · metros entre un galón y el otro · a qué distancia del que lo lleva
const CAIDA = 9, HUNDE = 2;                                                       // segundos que queda el águila en el piso, y en los que se hunde
const ANCHO = 1.42, FRENTE = 2.75, ABIERTA = 0.16, PLEGADA = PI / 2 - 0.03;       // la pared del Testudo: dónde van las bisagras, desde su centro · cuánto se tira para atrás, abierta y plegada
const TAPA = 1.6;                                                                 // segundos que se ve para dónde tapa, después de que recibió por otro

export default class Roma extends Vista {
  constructor(d) { super(d); Object.assign(this, { t: 0, palos: new Map(), senala: new Set(), caidas: [], paredes: new Map(), tapo: new Map() }); }
  get color() { return this.b === this.yo || this.yo < 0 && !this.b ? 'mio' : 'suyo'; }
  _hora() { return this.P.t + ((this.piezas.alfa ?? 1) - 1) * DT; }

  evento(e) {
    const P = this.P;
    if (e.q === 'tapa' && P.bando[e.id] === this.b) return this._recibe(e);
    if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b) return;
    if (e.clave === 'caida' && e.bando === max(0, this.yo)) { const n = NUMERO.indexOf(e.n), q = this.palos.get(n); this.caidas.push({ n, x: q?.x ?? e.x, z: q?.z ?? e.z, giro: q?.giro ?? 0, tz: q?.tz ?? 0, nivel: q?.nivel ?? 0, esc: q?.esc ?? 1, t: 0 }); this.palos.delete(n); }
    if (e.bando !== max(0, this.yo)) return; const q = { forma: 'forma', legion: 'legion', veterana: 'sube', elite: 'sube', caida: 'cae' }[e.clave]; if (q) this.sonido?.propio?.('NRE', q, e.x, e.z);
  }
  /** El tiro que iba a otro: chispas en la chapa de adelante, del lado del que vino. */
  _recibe(e) {
    const P = this.P, i = e.id, fx = this.fx, U = this.unidades, d = hypot(e.x0 - P.x[i], e.z0 - P.z[i]) || 1; this.tapo.set(i, this.t); if (!fx) return; const x = P.x[i] + ((e.x0 - P.x[i]) / d) * 2.6, z = P.z[i] + ((e.z0 - P.z[i]) / d) * 2.6, y = (U?.esta[i] ? U.y[i] : this.piezas.mapa.alto(x, z)) + 1.3; if (fx.enCuadro(x, y, z, 0.05)) fx._pica(fx.t, x, y, z, { veh: 1 }, 1.7);
  }

  /* ---------- lo sólido */
  solidos(alfa, dt) { this.t += dt; if (!this.modelos?.m?.NRE_aguila) return; this._aguilas(dt, this.motor.camara.position); this._caidas(dt); this._testudos(dt); }
  /** Un palo con su tabla y sus galones. `tz`: cuánto está volteado para el costado. */
  _palo(x, y, z, { n, nivel, giro, tz = 0, tx = ECHA, esc = 1, golpe = 0.1 }) {
    const E = this.edificios, o = { giro, tx, tz, esc, golpe, alza: 2 }; E.pieza('NRE_aguila', this.b, x, y, z, o); E.pieza('NRE_' + TABLA[n], this.b, x, y, z, { ...o, sombra: false });
    for (let g = 0; g < nivel; g++) { const h = -g * GALONES * esc, u = -sin(tz) * h, v = cos(tz) * h, a = sin(tx) * v; E.pieza('NRE_galon', this.b, x + cos(giro) * u + sin(giro) * a, y + cos(tx) * v, z - sin(giro) * u + cos(giro) * a, { ...o, sombra: false }); }
  }
  _aguilas(dt, o) {
    const P = this.P, b = this.b, t = this._hora(), H = this.piezas.mapa.alto.bind(this.piezas.mapa), hay = new Set();
    for (const L of legiones(P, b)) {
      const i = quedan(P, b, L).find((j) => !P.fuera[j]); if (i === undefined) continue; hay.add(L.n); let [x, z] = this.piezas.donde(i), q = this.palos.get(L.n); const lejos = !q || hypot(q.px - x, q.pz - z) > 40; if (lejos) this.palos.set(L.n, (q = { dx: 0, dz: 0, lleva: i, px: x, pz: z, nivel: L.nivel, golpe: 0, sale: 0 }));
      if (q.lleva !== i) { q.dx += q.px - x; q.dz += q.pz - z; q.lleva = i; } const k = exp(-4 * dt), v = dt > 0 ? hypot(x - q.px, z - q.pz) / dt : 0; q.dx *= k; q.dz *= k; q.px = x; q.pz = z; q.anda = (q.anda ?? 0) + (min(1, v / 3) - (q.anda ?? 0)) * (1 - exp(-6 * dt));   // el que lo llevaba cayó: lo levanta otro
      if (L.nivel > q.nivel) q.golpe = 1.2; q.nivel = L.nivel; q.golpe *= exp(-2.5 * dt); q.sale = min(1, q.sale + dt * 3); const d = hypot(o.x - x, o.y - H(x, z), o.z - z), giro = atan2(o.x - x, o.z - z); x += q.dx + cos(giro) * LADO; z += q.dz - sin(giro) * LADO;
      const f = L.forma ? lim(1 - (L.forma - t) / HOJA.forma, 0, 1) : 1, cae = L.forma ? (1 - f * f * (3 - 2 * f)) * 1.25 : 0, esc = lim(d / 90, 0.8, 1.7) * max(0.05, q.sale) * (1 + 0.12 * q.golpe);
      Object.assign(q, { x, z, giro, esc, tz: cae + q.anda * 0.05 * sin(this.t * 8 + L.n), tx: ECHA + q.anda * 0.03 * sin(this.t * 16) }); this._palo(x, H(x, z), z, { n: L.n, nivel: L.nivel, giro, esc, tz: q.tz, tx: q.tx, golpe: 0.1 + min(0.7, q.golpe) });
    }
    for (const n of this.palos.keys()) if (!hay.has(n)) this.palos.delete(n);
  }
  /** La que cayó: el palo se va para el costado, rebota y queda tirado. */
  _caidas(dt) { this.caidas = this.caidas.filter((c) => (c.t += dt) < CAIDA + HUNDE); for (const c of this.caidas) { const k = min(1, c.t / 0.7), r = c.t > 0.7 && c.t < 1 ? 0.12 * sin(((c.t - 0.7) / 0.3) * PI) : 0; this._palo(c.x, this.piezas.mapa.alto(c.x, c.z) + 0.12 * k - max(0, c.t - CAIDA) * 0.4, c.z, { ...c, tz: c.tz + (PI / 2 - 0.06 - c.tz) * k * k - r, tx: ECHA * (1 - k * 0.6) }); } }
  /** La pared de cada Testudo: se abre cuando para, y se pliega antes de arrancar. */
  _testudos(dt) {
    const P = this.P, b = this.b, U = this.unidades, E = this.edificios; if (!U || !this.modelos.m.NRE_pared) return; const hay = this.paredes; for (const i of hay.keys()) if (!P.vivo[i] || P.tipo[i] !== T.tes || P.bando[i] !== b) hay.delete(i);
    for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a]; if (P.tipo[i] !== T.tes || !U.esta[i] || P.fuera[i]) continue; let q = hay.get(i); if (!q) hay.set(i, (q = { k: 0, v: 0 })); q.v += (hypot(P.x[i] - P.px[i], P.z[i] - P.pz[i]) / DT - q.v) * (1 - exp(-8 * dt)); q.k = lim(q.k + (q.v < 0.8 ? dt * 2.2 : -dt * 3.4), 0, 1);
      const k = q.k * q.k * (3 - 2 * q.k), atras = PLEGADA + (ABIERTA - PLEGADA) * k, g = U.g[i], ip = U.ip[i], ir = U.ir[i], s = sin(g), c = cos(g), da = this.t - (this.tapo.get(i) ?? -9), golpe = da < 0.25 ? 0.5 : 0.05, f = P.hp[i] / P.hpMax[i];
      for (const l of [1, -1]) { const lx = l * ANCHO, x = U.x[i] + s * FRENTE + c * lx, z = U.z[i] + c * FRENTE - s * lx, y = U.y[i] - sin(ip) * FRENTE + sin(ir) * lx; E.pieza(l > 0 ? 'NRE_pared' : 'NRE_pared2', b, x, y, z, { giro: g + l * atras, golpe, quema: lim((0.55 - f) / 0.7, 0, 1), semilla: i }); }
    }
  }

  /* ---------- lo que se pinta en el suelo y se lee */
  actualiza() {
    const P = this.P, b = this.b, p = this.piezas, color = this.color, t = this._hora(); this.senala.clear();
    for (const L of legiones(P, b)) {
      const V = quedan(P, b, L); if (L.forma) { let r = 3.2; for (const i of V) this.senala.add(i), r = max(r, hypot(P.x[i] - L.x, P.z[i] - L.z) + 1.6); p.circulo(L.x, L.z, r, { color, grosor: 0.1, a: 0.5 }); p.circulo(L.x, L.z, r, { color, grosor: 0.4, parte: lim(1 - (L.forma - t) / HOJA.forma, 0, 1) }); continue; }
      for (const i of V) if (!P.fuera[i]) { const [x, z] = p.donde(i), r = F.radio[P.tipo[i]] + 0.55, falta = P.vence[i] - t; if (falta > 0) { p.circulo(x, z, r, { color: 'claro', grosor: 0.16, parte: lim(1 - falta / HOJA.nuevo, 0.03, 1) }); p.circulo(x, z, r, { color, grosor: 0.06, a: 0.5 }); } else p.circulo(x, z, r, { color, grosor: 0.12, raya: 0.8, a: 0.75 }); }
    }
    for (const [i, h] of this.tapo) { const f = 1 - (this.t - h) / TAPA; if (f <= 0 || !P.vivo[i] || P.tipo[i] !== T.tes) { this.tapo.delete(i); continue; } const [x, z] = p.donde(i); p.abanico(x, z, P.giro[i], PI / 3, 6, { color, grosor: 0.2, a: 0.85 * min(1, f * 2) }); }
  }
  /** En el radar, dónde está cada águila; la que se está formando, más grande: es ahí donde hay que ir. */
  radar(r) { for (const L of legiones(this.P, this.b)) r.punto(L.x, L.z, { color: L.forma ? 'ambar' : this.color, r: L.forma ? 5 : 4 }); }
}
