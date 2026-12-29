/**
 * Alguien que juega: para grabar partidas de verdad sin una persona al lado. No es la computadora del juego, que decide todo en el mismo paso y con números redondos.
 * Lo que hay que hacer lo piensa el mismo estratega, mirando la partida desde afuera (con su azar propio: la partida no se entera de que existe), pero manda como una mano:
 * de a una orden, con un rato entre una y otra, a lugares con decimales que nunca son dos veces el mismo, y en la pelea agarra puñados de tropa con una caja y los corre, los vuelve a mandar o los junta contra uno.
 */
import { Partida } from '../src/nucleo/partida.js';
import { Azar } from '../src/nucleo/azar.js';
import { F, UNIDADES } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';

export class Persona {
  /** `nervio`: segundos entre un manotazo y otro cuando hay pelea. */
  constructor(P, { semilla = 1, bando = 0, nivel = 2, nervio = 4.5 } = {}) {
    this.P = P; this.b = bando; this.z = new Azar(semilla * 7919 + 13); this.nervio = nervio; this.cola = []; this.prox = 20; this.mano = 200; this.dadas = 0; this.negadas = 0;
    const yo = this; this.ve = Object.create(P, { azar: { value: new Azar(semilla + 77) }, orden: { value(b, o) { const no = P.puede(b, o); if (!no) yo.cola.push(o); return !no; } }, seRinde: { value() {} } }); this.piensa = new Partida.Estratega(this.ve, bando, { nivel });
  }
  manda(o) { this.P.orden(this.b, o) ? this.dadas++ : this.negadas++; }
  tiembla(v, m) { return v + this.z.entre(-m, m) + this.z.entre(-m, m); }
  /** Una vez antes de cada paso. */
  juega() {
    const P = this.P, z = this.z; if (P.fin) return; if (!this.cola.length && P.arrancada) this.piensa.paso(); if (P.n < this.prox) return;
    if (this.cola.length) {
      const o = this.cola.shift(); this.prox = P.n + 3 + z.entero(o.q === 'producir' ? 8 : 22); if (o.ids?.length > 20) this.cola.unshift({ ...o, ids: o.ids.slice(20) }), (o.ids = o.ids.slice(0, 20));
      if (Number.isFinite(o.x) && o.q !== 'construir') { o.x = this.tiembla(o.x, 1.5); o.z = this.tiembla(o.z, 1.5); } this.manda(o.ids && o.q !== 'construir' ? { x: 0, z: 0, blanco: -1, cola: false, ...o } : o); return;   // con gente elegida la pantalla manda siempre esos cuatro, los use la orden o no
    }
    if (P.n >= this.mano) { this.mano = P.n + Math.round((this.nervio * (0.4 + 1.2 * z.num())) * 20); this.manotea(); }
  }
  /** Una caja sobre los que están peleando (o, si no hay pelea, sobre cualquiera) y una orden. */
  manotea() {
    const P = this.P, z = this.z, L = []; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (F.arma[P.tipo[i]]) L.push(i); } if (!L.length) return; const pelean = L.filter((i) => P.estado[i] === 2), de = pelean.length ? pelean : z.num() < 0.35 ? L : []; if (!de.length) return;
    const c = de[z.entero(de.length)], r = z.entre(4, 28), ids = L.filter((i) => Math.abs(P.x[i] - P.x[c]) < r && Math.abs(P.z[i] - P.z[c]) < r * 0.7).slice(0, 20); let e = -1, d = 60; for (const j of P.cerca(P.x[c], P.z[c], 60, 1 - this.b)) { const q = Math.sqrt((P.x[j] - P.x[c]) * (P.x[j] - P.x[c]) + (P.z[j] - P.z[c]) * (P.z[j] - P.z[c])); if (P.tipo[j] < UNIDADES && q < d) { d = q; e = j; } }
    const que = z.num(), lado = P.mapa.bases[this.b].x < 0 ? -1 : 1, base = { x: 0, z: 0, blanco: -1, cola: false, ids };
    if (e >= 0 && que < 0.35) return this.manda({ ...base, q: 'atacar', x: P.x[e], z: P.z[e], blanco: e }); if (que < 0.6) return this.manda({ ...base, q: 'avanzar', x: this.tiembla(P.x[c] - lado * 14, 12), z: this.tiembla(P.z[c], 12) });
    if (que < 0.85) return this.manda({ ...base, q: 'mover', x: this.tiembla(P.x[c] + lado * 16, 10), z: this.tiembla(P.z[c], 10), cola: z.num() < 0.1 }); this.manda({ ...base, q: que < 0.92 ? 'dispersar' : que < 0.97 ? 'guardia' : 'parar' });
  }
}

/** Graba una partida entera de ésas. `hasta`: segundos, como mucho · `cada(P, C)`: después de cada paso. Devuelve la partida terminada, su cinta y quién la jugó. */
export function graba({ semilla = 11, facs = ['ASC', 'EFE'], nivel = 2, nervio = 3, hasta = 1800, marca = 'prueba', cada = null } = {}, { mapa, nace, Cinta }) {
  const cab = { semilla: (semilla * 7777777) >>> 0, bandos: facs.map((fac) => ({ fac })), nivel, modo: 'base', mapa: mapa.semilla, marca, cuando: 29900000 }, P = nace(cab, { mapa }), C = new Cinta(P, cab), H = new Persona(P, { semilla, nervio, nivel: 2 });
  while (P.n < hasta * 20 && !P.fin) { H.juega(); P.paso(); P.eventos.length = 0; cada?.(P, C); } return { P, C, H };
}
