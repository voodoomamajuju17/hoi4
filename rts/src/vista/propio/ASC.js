/**
 * La Comuna en el campo: cómo está la red. Lo ven los dos, porque el otro tiene que saber cuándo irse y cuándo entrar. Se lee sin cartel:
 *   al rojo    el Centro con todas las ventanas prendidas, fuego en las chimeneas y un chorro de vapor; la tropa, que pega de más, con el suyo, una brasa y un aro naranja. El reloj, arriba del Centro; sin Centro, arriba de uno de los de adelante
 *   sin luz    algo se funde en el Centro y media base queda a oscuras, de adentro para afuera; cuando vuelve, se prende al revés. Nunca se apaga el Centro, ni lo que tira ni lo que está fabricando: eso anda igual, y a oscuras mentiría
 *   la dormida sin luz y con el cuerpo caído, gris y quieta (`unidades.apaga`): por eso no lleva el aro gris de todas. Al volver la luz parpadea mientras se levanta. El reloj, arriba de una de las de adelante
 *   la Vigía   caminando lleva el caño bajo; al plantarse, un anillo a los pies que se cierra en tres segundos y polvo cuando clava las patas; plantada, el anillo entero, y recién ahí apunta. A la propia elegida se le ve hasta dónde llega
 * En el radar, el Centro al rojo y las dormidas. No hay modelos suyos, ni luces de verdad, ni sombras de más: es un dato por unidad y otro por edificio.
 */
import { Vista } from './piezas.js';
import { F, T } from '../../nucleo/datos.js';
import { HOJA, comoEsta, dormida, enApagon, enCarga, tropa } from '../../nucleo/propio/ASC.js';
import { C } from '../fx/texturas.js';
import { az, brilla, CHISPA, CLARO, HOLLIN, NARANJA, R } from '../fx/paleta.js';

const { sin, cos, min, max, hypot, ceil, floor } = Math;
const BOCAS = [[-5, 13.1, -4.6, 1], [-2.9, 11.3, -5.1, 0.85], [-5.1, 9.9, -2.5, 0.7]];   // las chimeneas del Centro (tools/edificios/asc.mjs): la boca de cada una, en metros desde el medio, y cuánto echa
const CALIENTA = 1.8, ONDA = 70;                                         // segundos que tarda el Centro en ponerse al rojo · metros por segundo a los que corre el apagón
const VAPOR = [0.94, 0.95, 0.97], TIBIO = brilla(NARANJA, 0.6), BRASA = brilla(NARANJA, 0.9);
/** La luz que se corta no se va de una: parpadea dos veces. De 0 a 1, cuánto falta, a los `s` segundos. */
const parpadea = (s) => (s <= 0 ? 0 : s < 0.1 ? 0.8 : s < 0.2 ? 0.15 : s < 0.32 ? 0.9 : s < 0.4 ? 0.35 : 1);

export default class Comuna extends Vista {
  constructor(d) { super(d); this.senala = new Set(); this.rojo = 0; this.corte = 0; this.fin = -99; this.oscuros = new Set(); this.debe = new Map(); this.patas = new Map(); }
  _centros() { const P = this.P; return P.edis[this.b].filter((e) => P.tipo[e] === T.centro && P.obra[e] >= 1); }
  /** De la más cerca de la casa del otro a la más lejos. */
  _delante(L) { const P = this.P, O = P.mapa.bases[1 - this.b], de = (i) => hypot(P.x[i] - O.x, P.z[i] - O.z); return L.sort((i, j) => de(i) - de(j)); }
  _dormidas() { const P = this.P; return tropa(P, this.b, (i) => dormida(P, i) && !P.fuera[i]); }

  /** Al rojo, el corte y la vuelta los oyen los dos. */
  evento(e) { if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b || e.bando !== this.yo) return; const q = { carga: 'carga', apagon: 'corte', vuelve: 'vuelve' }[e.clave]; if (q) this.sonido?.propio?.('ASC', q, e.x, e.z); }

  solidos(_alfa, dt) {
    const P = this.P, X = P.propio[this.b], U = this.unidades; this.senala.clear(); for (const i of tropa(P, this.b)) { const si = dormida(P, i) ? 1 : 0; if (si) this.senala.add(i); if (U && U.apaga[i] !== si) U.apaga[i] = si; }
    this._vigias(); if (!this.edificios) return; if (X.apagon && this.corte !== X.apagon) this._corta(X); else if (!X.apagon && this.corte) { this.corte = 0; this.fin = P.t; } this._luces(dt, X); if (dt > 0 && this.fx?.humo) this._vapores(dt);
  }
  /** Las Vigías: mientras no está plantada no apunta, y cuando clava o suelta las patas levanta tierra. */
  _vigias() {
    const P = this.P, U = this.unidades; if (!U) return; for (const i of this.patas.keys()) if (!P.vivo[i] || P.tipo[i] !== T.vig) this.patas.delete(i);
    for (const i of this._lasVigias()) { const q = comoEsta(P, i); U.baja[i] = q === 'firme' ? 0 : 1; const era = this.patas.get(i); if (era === q) continue; this.patas.set(i, q); if (era && (q === 'firme' || q === 'levanta')) { this.fx?._sale(this.fx.t, P.x[i], P.z[i]); if (q === 'firme') this.sonido?.propio?.('ASC', 'planta', P.x[i], P.z[i]); } }
  }
  _lasVigias() { const P = this.P, L = []; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (P.tipo[i] === T.vig && !P.fuera[i]) L.push(i); } return L; }
  /** Qué queda a oscuras: se elige una vez, cuando se corta. De lo que ni tira ni es el Centro, la mitad, empezando por lo que está más adelante, igual que la tropa. */
  _corta(X) {
    const P = this.P, L = this._delante(P.edis[this.b].filter((e) => P.obra[e] >= 1 && !F.arma[P.tipo[e]] && !F.casa[P.tipo[e]])); this.corte = X.apagon; this.oscuros = new Set(L.slice(0, ceil(L.length / 2))); if (P.t - (X.apagon - HOJA.apagon) < 1 && this.fx?.humo) for (const e of this._centros()) this._funde(e);
  }
  /** Bajo cero, `oscuro` es al revés: todas las luces prendidas, como el que está trabajando a tope. */
  _luces(dt, X) {
    const P = this.P, E = this.edificios, B = P.mapa.bases[this.b]; this.rojo = X.carga > P.t ? min(1, this.rojo + dt / CALIENTA) : max(0, this.rojo - dt / (X.apagon ? 0.3 : 0.9));
    for (const e of P.edis[this.b]) {
      if (P.tipo[e] === T.centro ? this.rojo && P.obra[e] >= 1 : this.oscuros.has(e) && P.obra[e] >= 1 && !P.cola[e]?.length) {
        const lejos = hypot(P.x[e] - B.x, P.z[e] - B.z) / ONDA; E.oscuro.set(e, P.tipo[e] === T.centro ? -this.rojo : this.corte ? parpadea(P.t - (this.corte - HOJA.apagon) - lejos) : 1 - parpadea(P.t - this.fin - lejos * 2));
      } else if (E.oscuro.has(e)) E.oscuro.delete(e);
    }
  }

  /* ---------- vapor: copos de los mismos que el polvo y el humo (vista/efectos.js) */
  /** Cuántos copos tocan ahora, a tantos por segundo. */
  _toca(k, porSeg, dt) { const v = min(3, (this.debe.get(k) ?? R()) + porSeg * dt), n = floor(v); this.debe.set(k, v - n); return n; }
  _vapores(dt) {
    const P = this.P, U = this.unidades, fx = this.fx, H = fx.humo, t = fx.t, q = fx.q ?? 1, a = this.rojo; if (!a) return void this.debe.clear();
    for (const e of this._centros()) {
      const y = this.edificios.de.get(e)?.y ?? 0; if (!fx.enCuadro(P.x[e], y + 12, P.z[e], 0.3)) continue;
      BOCAS.forEach(([x, h, z, s], k) => {
        for (let n = this._toca(e * 3 + k, 7.5 * a * s * q, dt); n > 0; n--) H.pon(t, P.x[e] + x + az(-0.3, 0.3), y + h, P.z[e] + z + az(-0.3, 0.3), az(-0.5, 0.5), az(4, 6.5), az(-0.5, 0.5), az(2.2, 3.4), 0.85 * s, az(2.7, 3.8) * s * (fx.copoT ?? 1), 1.1, az(2.2, 3.2), C.humo + (R() * C.humos | 0), 0, VAPOR, 0.78 * (fx.copoA ?? 1));
        if (a > 0.5 && R() < 9 * dt) fx.fuego?.pon(t, P.x[e] + x, y + h + 0.1, P.z[e] + z, 0, 0.8, 0, 0.45, 1.7 * s, 2.2 * s, 0, 0, C.brillo, 0, 0, BRASA, 0.5);   // lo caliente de adentro, que asoma por la boca
      });
    }
    // la tropa que está pegando de más: larga vapor por atrás, y abajo del vapor, la brasa
    if (enCarga(P, this.b)) for (const i of tropa(P, this.b)) {
      if (P.fuera[i] || !U?.esta[i]) continue; const pie = F.inf[P.tipo[i]]; if (!this._toca(`u${i}`, (pie ? 2 : 3.6) * q, dt)) continue;
      const g = U.g[i], l = pie ? 0.25 : 1.7, y = (U.y?.[i] ?? 0) + U.alto(i) * (pie ? 0.85 : 0.8), x = U.x[i] - sin(g) * l, z = U.z[i] - cos(g) * l; if (!fx.enCuadro(x, y, z, 0.05)) continue;
      H.pon(t, x, y, z, az(-0.4, 0.4), az(1.6, 2.6), az(-0.4, 0.4), az(0.8, 1.3), pie ? 0.18 : 0.4, pie ? az(0.75, 1.05) : az(1.5, 2.1), 1.6, 1.6, C.humo + (R() * C.humos | 0), 0, VAPOR, 0.55); fx.fuego?.pon(t, x, y, z, 0, 0.3, 0, 0.55, pie ? 0.7 : 1.5, pie ? 0.5 : 1.1, 0, 0, C.brillo, 0, 0, TIBIO, 0.5);
    }
    if (this.debe.size > 400) this.debe.clear();
  }
  /** «Hasta que algo se funde»: el último golpe de vapor, humo sucio y unas chispas en las chimeneas. */
  _funde(e) {
    const P = this.P, fx = this.fx, t = fx.t, y = this.edificios.de.get(e)?.y ?? 0, x = P.x[e], z = P.z[e]; if (!fx.enCuadro(x, y + 8, z, 0.3)) return;
    for (const [a, h, b, s] of BOCAS) for (let k = 0; k < 6; k++) { fx.humo.pon(t + k * 0.05, x + a, y + h, z + b, az(-1.2, 1.2), az(5, 9), az(-1.2, 1.2), az(1.8, 2.8), 0.9 * s, az(3, 4.2) * s, 1.4, 1.8, C.humo + (R() * C.humos | 0), 0, k % 2 ? CLARO : HOLLIN, 0.7); fx.fuego.pon(t + az(0, 0.35), x + a, y + h, z + b, az(-5, 5), az(2, 7), az(-3, 6), az(0.5, 1), 0.15, 0.05, 1.2, 14, C.chispa, 5, 0, CHISPA, 1.2); }
  }

  /* ---------- los relojes y el radar */
  actualiza() {
    const P = this.P, X = P.propio[this.b], p = this.piezas; if (enCarga(P, this.b)) { const L = this._centros(); for (const e of L.length ? L : this._delante(tropa(P, this.b)).slice(0, 1)) { p.aro(e, { color: 'naranja' }); p.reloj(e, X.carga, { color: 'naranja', parte: (X.carga - P.t) / HOJA.carga }); } for (const i of tropa(P, this.b)) if (!P.fuera[i]) p.aro(i, { color: 'naranja', a: 0.55 }); }
    const c = this.b === this.yo ? 'mio' : 'suyo', E = p.m.elegidas; for (const i of this._lasVigias()) {
      const q = comoEsta(P, i); if (q === 'camina') continue; const [x, z] = p.donde(i), k = 1 - max(0, P.vence[i] - P.t) / (HOJA.planta || 1); p.circulo(x, z, 3.6, { color: c, grosor: 0.42, a: 0.9, parte: q === 'firme' ? 1 : q === 'planta' ? k : 1 - k });
      if (q !== 'levanta' && this.b === this.yo && E?.has?.(i)) p.circulo(x, z, F.ran[T.vig], { color: 'claro', grosor: 0.22, a: 0.75, raya: 4 });
    }
    if (enApagon(P, this.b)) for (const i of this._delante(this._dormidas()).slice(0, 1)) p.reloj(i, X.apagon, { color: this.b === this.yo ? 'suyo' : 'ambar', parte: (X.apagon - P.t) / HOJA.apagon });
  }
  radar(r) { const P = this.P; for (const i of this._lasVigias()) if (comoEsta(P, i) === 'firme') r.punto(P.x[i], P.z[i], { color: this.b === this.yo ? 'mio' : 'suyo', r: 3 }); if (enCarga(P, this.b)) for (const e of this._centros()) r.punto(P.x[e], P.z[e], { color: 'naranja', r: 5 }); if (enApagon(P, this.b)) for (const i of this._dormidas()) r.punto(P.x[i], P.z[i], { color: 'ambar', r: 3 }); }
}
