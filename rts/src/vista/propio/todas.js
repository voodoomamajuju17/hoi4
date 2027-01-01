/**
 * Lo propio de las facciones en el campo. main.js arma uno por partida, sólo con `P.conLey`, y lo llama desde adentro de `Marcas.actualiza`, que es cuando se puede pintar en el suelo.
 * Lo común a las diez está acá: lo que se ve de su ventaja (ventaja.js), lo gris, el fantasma de lo que se apunta, el círculo de la casa del otro mientras hace falta, y el gris de lo que está quieto, tapado o mudo. Lo de cada una, en su `Vista` (piezas.js).
 */
import { F, CELDA, BARCO } from '../../nucleo/datos.js';
import { seLoVe } from '../../nucleo/escondite.js';
import { CIRCULO, CIRCULO_DE } from '../../nucleo/propio/reglas.js';
import { VISTAS } from './index.js';
import { Piezas } from './piezas.js';
import { Gris } from './gris.js';
import { Ventaja } from './ventaja.js';

const ANCHO = 3, RADIO = 3;                            // metros del trazo y del lugar que se apunta, si el verbo no dice

export class Propias {
  constructor({ motor, P, mapa, yo, modelos, marcas, edificios, unidades, fx = null, sonido = null, terreno = null }) {
    Object.assign(this, { motor, P, yo, edificios }); this.dia = (motor._dia ??= [motor.sol?.intensity, motor.cielo?.intensity]); this.piezas = new Piezas(marcas, P, mapa); this.gris = new Gris({ motor, P, mapa, unidades, edificios }); this.apunta = null;
    this.v = P.bandos.map(({ fac }, b) => (Object.hasOwn(VISTAS, fac) ? new VISTAS[fac]({ motor, P, mapa, yo, b, modelos, edificios, unidades, fx, sonido, terreno, piezas: this.piezas }) : null)); this.gris.suyas = this.v.map((v) => v?.dibuja); this.dan = P.bandos.map((_, b) => new Ventaja({ P, b, yo, piezas: this.piezas }));
    if (edificios) edificios.suma = (alfa, dt) => { this.piezas.alfa = alfa; for (const v of this.v) v?.solidos(alfa, dt); };   // antes que `actualiza`: los edificios se dibujan primero
  }
  evento(e) { for (const v of this.dan) v.evento(e); for (const v of this.v) v?.evento(e); }
  /** Lo que se está apuntando: el verbo, la orden como va a salir, por qué no se puede y si la línea todavía no llega a serlo. Con null, nada. */
  fantasma(V, o, no = '', corta = false) { if (V && o) { this.apunta = { V, o, no, corta }; return; } if (!this.apunta) return; this.apunta = null; this.v[this.yo]?.fantasma(null, ''); if (this.conEdi) { this.conEdi = false; this.edificios?.fantasma(null); } }
  /** `obra`: el edificio que se está por poner, si hay uno. */
  actualiza(alfa, dt, camara, obra = null) {
    const p = this.piezas, a = this.apunta; p.empieza(alfa); this.gris.actualiza(alfa); this._apagados(); for (const v of this.dan) v.actualiza(dt);
    const R = obra ? CIRCULO_DE[obra.tipo] ?? CIRCULO : a ? a.V.circulo : 0, B = this.P.mapa.bases[1 - Math.max(0, this.yo)]; this.cerca = R; if (R) p.circulo(B.x, B.z, R, { color: 'suyo', grosor: 0.45, raya: 7, a: 0.85 });
    if (this.P.nPiso) this._pisos(); if (this.P.caen.length) this._caen(); if (this.P.escondidos) this._ocultos(); for (const v of this.v) v?.actualiza(alfa, dt, camara); this._dia(Math.max(...this.v.map((v) => v?.nubla ?? 0))); if (obra && Number.isFinite(obra.x)) this.v[this.yo]?.obra(obra); if (a && this.v[this.yo]?.fantasma(a.o, a.no) !== true) this._apuntado(a);
  }
  /** Cuánto se le va el sol al campo entero, de 0 a 1: lo que pida la que más. Se mueven las dos luces que ya hay; no es otra. */
  _dia(n) { if (n === (this.nublado ?? 0)) return; this.nublado = n; const { sol, cielo } = this.motor; if (sol) { sol.intensity = this.dia[0] * (1 - 0.56 * n); cielo.intensity = this.dia[1] * (1 - 0.26 * n); } }
  _apuntado({ V, o, no, corta }) {
    const p = this.piezas, color = no ? 'suyo' : 'mio'; if (V.tipo) { this.conEdi = true; return this.edificios?.fantasma({ tipo: V.tipo, bando: this.yo, x: o.x, z: o.z, no }); }
    if (V.forma !== 'linea') return p.circulo(o.x, o.z, V.radio ?? RADIO, { color, grosor: 0.22 }); if (corta) return p.circulo(o.x, o.z, (V.ancho || ANCHO) / 2, { color, grosor: 0.22 });
    p.camino([[o.x, o.z], [o.x2, o.z2]], { ancho: V.ancho ?? ANCHO, color });
  }
  /** Lo tendido en el suelo que la vista de su dueño todavía no pinta: el borde nada más, verde lo propio y rojo lo ajeno, para que se vea dónde está. */
  _pisos() {
    for (const q of this.P.pisos.values()) { if (!q.si || this.v[q.b]?.pisos?.has(q.que)) continue; const color = q.b === Math.max(0, this.yo) ? 'mio' : 'suyo'; if (q.x2 !== undefined) this.piezas.camino([[q.x, q.z], [q.x2, q.z2]], { ancho: q.ancho ?? 4, color, a: 0.6 }); else this.piezas.circulo(q.x, q.z, q.r ?? Math.sqrt((q.celdas.length * CELDA * CELDA) / Math.PI), { color, grosor: 0.25, raya: 3, a: 0.6 }); }
  }
  /** El tiro que avisa (`F.aviso`, nucleo/propio/unico.js): dónde va a caer, para los dos bandos, y un aro que se cierra hasta que llega. Verde el de uno, rojo el del otro. */
  _caen() { const p = this.piezas; for (const q of this.P.caen) { const r = F.area[q.t], color = q.b === Math.max(0, this.yo) ? 'mio' : 'suyo', f = Math.max(0, Math.min(1, q.en / F.aviso[q.t])); p.circulo(q.x, q.z, r, { color, grosor: 0.5 }); p.circulo(q.x, q.z, r * (0.15 + 0.85 * f), { color, grosor: 0.3, a: 0.7 }); p.marca(q.x, q.z, 1.2, { color }); } }
  /** Lo propio que ahora el otro no ve (nucleo/escondite.js): un aro claro de a puntos. Los barcos ya lo muestran hundiéndose. */
  _ocultos() { const P = this.P, p = this.piezas; for (let i = 0; i < P.tope; i++) if (P.oculto[i] && P.vivo[i] && !P.fuera[i] && F.red[P.tipo[i]] !== BARCO && P.obra[i] >= (F.edif[P.tipo[i]] ? 1 : 0) && seLoVe(P, this.yo, i)) p.aro(i, { color: 'claro', a: 0.75 }); }
  /** En gris, lo que ahora no anda: la gente que casi no se mueve o no tira, y el edificio cerrado, desalojado o tapado. */
  _apagados() { const P = this.P, ya = this.v.map((v) => v?.senala).filter(Boolean); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !ya.some((s) => s.has(i)) && (F.edif[P.tipo[i]] ? P.parado[i] & 7 : !P.fuera[i] && (P.freno[i] < 0.35 || (P.mudo[i] && F.arma[P.tipo[i]])))) this.piezas.aro(i); }
  suelta() { this._dia(0); for (const v of this.v) v?.suelta(); if (this.edificios) this.edificios.suma = null; this.fantasma(null); this.gris.suelta(); this.piezas.suelta(); }
}
