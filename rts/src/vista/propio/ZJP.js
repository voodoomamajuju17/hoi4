/**
 * El Shogunato en el campo: qué es prestado y qué vence, y quién se está yendo. Lo ven los dos, porque el otro tiene que saber qué romper y cuándo entrar. Se lee sin cartel:
 *   delante de la boca del dique, que es lo que ve la cámara, la percha con los tres faroles, en el orden de los botones. Cada Casa por su forma: redondo Sakaguchi, cuadrado Kanemura, alto Akabane. Prendido, se le debe: la parte con luz es la vela, y baja. Rojo entero, está cobrando
 *   lo prestado lleva a la espalda el farol chico de su Casa, prendido; lo pagado, la chapita, sin luz
 *   en el cobro, los faroles chicos de los que se deben se ponen rojos, y ésos bajan el arma y se van caminando; el de la chapita se queda
 *   el Ashigaru: cuando agarra carrera levanta polvo por atrás y lleva marcado adónde va, para que el otro sepa a quién; y mientras toma aire, un aro a los pies que se va llenando
 * Al que nunca le pidió nada a nadie se le ve la percha con los tres faroles apagados, y nada más.
 * Los modelos son los de PROPIOS (tools/edificios/zjp.mjs) y van en el dibujo de los edificios. No hay luces: el color pasado de 1 y la vela dibujada alcanzan.
 */
import * as THREE from 'three';
import { Vista } from './piezas.js';
import { T, F, EMBISTE } from '../../nucleo/datos.js';
import { HOJA, CASAS, libro, enCobro, puerta } from '../../nucleo/propio/ZJP.js';

const SEP = 4.2, LEJOS = 10, TOPE = 7.75, GRANDE = 1.4, PIE = 1.6, APURO = 30;   // metros: entre faroles; del medio del Centro a la percha; de dónde cuelgan · cuánto más grandes que en su modelo · el pie, en su modelo (PIE en zjp.mjs) · segundos desde los que la vela titila
const ALTO = { sak: 1.8, kan: 1.8, aka: 2.9 };                            // el papel de cada uno, como en zjp.mjs
/** El papel de cada Casa, y el rojo del cobro. Son de los faroles: ni el verde de lo propio ni el rojo del otro (fx/bandos.js). */
const PAPEL = { sak: 0xe2350f, kan: 0x12a35a, aka: 0x7a35e0 }, COBRO = 0xf00a02, C = (h, k) => new THREE.Color(h).multiplyScalar(k);
const APAGADO = {}, PRENDIDO = {}, CHICO = {}, CHAPA = {}; for (const k of CASAS) { APAGADO[k] = C(PAPEL[k], 0.28); PRENDIDO[k] = C(PAPEL[k], 1); CHICO[k] = C(PAPEL[k], 1); CHAPA[k] = C(PAPEL[k], 0.6); }
const MARCHITO = C(COBRO, 0.3), ROJO = C(COBRO, 1);
/** Dónde va la caña del que la lleva, en su cuerpo: metros para atrás y de alto, de qué tamaño y para dónde se dobla. A pie, en la espalda; en lo que anda sobre ruedas, en la cola y para atrás, que la torre gira. */
const { sin, cos, max, min, atan2, PI } = Math, CARGADO = 0.55;   // metros: cuánto sube la caña del que vuelve con el bulto al hombro, que si no lo tapa
const LLEVA = { obr: [0.12, 1.55, 1], fus: [0.12, 1.55, 1], at: [0.12, 1.55, 1], exp: [1.6, 1.15, 1.35, PI], tan: [2.3, 1.2, 1.6, PI], art: [1.5, 0.9, 1.4, PI] }, POR = Object.fromEntries(Object.entries(LLEVA).map(([k, v]) => [T[k], v]));

export default class Shogunato extends Vista {
  constructor(d) { super(d); this.t = 0; this.senala = new Set(); this.rojo = {}; this.sube = new Map(); this.polvo = 0; }
  /** Cuánto dura la deuda de esa Casa, para la vela. */
  _dura(k) { return k === 'aka' ? HOJA.aka.seg[libro(this.P, this.b, 'aka').modo] : HOJA[k].seg; }
  /** Cuánta vela queda, de 0 a 1; sin deuda ni cobro, 0. */
  _vela(k) { const { vence, para } = libro(this.P, this.b, k), t = this.P.t; return para > t ? (para - t) / HOJA.cobro : vence > t ? (vence - t) / this._dura(k) : 0; }

  /** Lo suyo se oye donde pasa. Que presten o que se pague, sólo el dueño; que quede poco y que cobren, los dos. */
  evento(e) {
    if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b || e.bando !== this.yo) return; const q = /^(presta|salda|falta|cobra)/.exec(e.clave)?.[0]; if (!q || (this.yo !== this.b && (q === 'presta' || q === 'salda'))) return; this.sonido?.propio?.('ZJP', q, e.x, e.z);
  }

  solidos(alfa, dt) { this.t += dt; this._toros(dt); if (!this.modelos.m.ZJP_percha) return; this._percha(); this._gente(dt); }
  /** El que viene lanzado: más polvo cuanto más rápido, por los dos pies. */
  _toros(dt) {
    const P = this.P, fx = this.fx; if (!fx) return; this.polvo -= dt; if (this.polvo > 0) return; this.polvo = 0.09;
    for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (P.tipo[i] !== T.ash || P.fuera[i]) continue; const v = min(P.v[i], P.vel[i]); if (v > 4.5) { const s = sin(P.giro[i]), c = cos(P.giro[i]); fx._sale(fx.t, P.x[i] - s * 1.6 + c * (this.polvoL = -(this.polvoL ?? 0.8)), P.z[i] - c * 1.6 - s * this.polvoL); } }
  }
  /** A quién va a chocar, y cuánto le falta para poder de nuevo. */
  _marcaToros() {
    const P = this.P, p = this.piezas, c = this.b === this.yo ? 'mio' : 'suyo'; for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = P.lista[this.b][a]; if (P.tipo[i] !== T.ash || P.fuera[i]) continue; const [x, z] = p.donde(i), e = P.blanco[i]; if (P.cd[i] > 0) { if (this.b === this.yo) p.circulo(x, z, 3.3, { color: 'ambar', grosor: 0.35, a: 0.9, parte: 1 - P.cd[i] / F.cd[T.ash] }); continue; }
      if (e < 0 || !P.vivo[e] || min(P.v[i], P.vel[i]) < EMBISTE.desde) continue; const [u, w] = p.donde(e), d = Math.hypot(u - x, w - z); if (d > 40) continue; p.camino([[x, z], [u, w]], { color: c, a: 0.45, ancho: 1.1 }); p.marca(u, w, F.radio[P.tipo[e]] + 1.4, { color: c });
    }
  }
  /** Los tres faroles grandes. Se caen con el Centro. */
  _percha() {
    const P = this.P, E = this.edificios, e = puerta(P, this.b); if (e >= 0) this.casa = E.de.get(e) ?? this.casa; const r = this.casa; if (!r) return;
    const cae = e >= 0 ? 0 : min(1, max(0, (r.caeT ?? 9) - (r.espera ?? 0)) / (r.caeEn || 1)); if (cae >= 1) { this.casa = null; return; } const y = r.y - cae * cae * 8, golpe = r.golpe * 0.5;
    E.pieza('ZJP_percha', this.b, r.x, y, r.z, { tx: (r.tx ?? 0) * cae, tz: (r.tz ?? 0) * cae, golpe });
    CASAS.forEach((k, n) => {
      const X = libro(P, this.b, k), cobra = X.para > P.t, v = cae ? 0 : this._vela(k), x = r.x + (1 - n) * SEP, z = r.z + LEJOS, h = ALTO[k], apura = !cobra && v > 0 && X.vence - P.t < APURO, o = { esc: GRANDE, giro: 0.12 * sin(this.t * 0.7 + n * 2), tx: 0.035 * sin(this.t * 0.9 + n), semilla: n, golpe };
      const pie = y + TOPE - (PIE + h + 0.14) * GRANDE; E.pieza(`ZJP_${k}`, this.b, x, pie, z, { ...o, color: cobra ? MARCHITO : APAGADO[k], golpe: golpe + (v > 0 ? 0.25 : 0) }); if (v <= 0) return;
      const late = cobra ? 0.95 + 0.4 * sin(this.t * 7) : apura ? 0.78 + 0.22 * sin(this.t * 5 + sin(this.t * 13)) : 0.96 + 0.04 * sin(this.t * 3 + n);   // la llama
      E.pieza(`ZJP_luz_${k}`, this.b, x, pie, z, { ...o, color: this._tono(k, cobra ? ROJO : PRENDIDO[k], late), corte: PIE + 0.1 + (h - 0.2) * (cobra ? 1 : max(0.05, v)), quema: -1, golpe: 0.75 * late, sombra: false });
    });
  }
  _tono(k, c, f) { return (this.rojo[k] ??= new THREE.Color()).copy(c).multiplyScalar(f); }
  /** Lo que lleva cada uno a la espalda, y el que se va. En el cobro el farol se prende y se apaga del todo: el de Sakaguchi ya es rojo, y con el color solo no se notaba. La chapita mira siempre para el lado de la cámara: de espaldas o de canto no se sabía de quién era. */
  _gente(dt) {
    const P = this.P, L = P.lista[this.b], U = this.unidades, E = this.edificios, late = sin(this.t * 7) > 0 ? 1.25 : 0.08, rojo = this._tono('chico', ROJO, late), ojo = this.motor.camara.position; this.senala.clear();
    for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = L[a], k = CASAS[P.marca[i] - 1]; if (!k) continue; const va = enCobro(P, this.b, i); U.baja[i] = va ? 1 : 0; if (va) this.senala.add(i); if (!U.esta[i]) continue; const [atras, alto, esc, da = 0] = POR[P.tipo[i]] ?? LLEVA.tan, g = U.g[i], x = U.x[i] - sin(g) * atras, z = U.z[i] - cos(g) * atras, antes = this.sube.get(i) ?? 0, sube = antes + max(-dt * 2, min(dt * 2, (P.carga?.[i] > 0.5 && P.tipo[i] === T.obr ? CARGADO : 0) - antes)), y = U.y[i] + alto + sube, debe = P.vence[i] > 0; this.sube.set(i, sube);
      const anda = min(1, U.v[i] / 3), o = { giro: g + da, esc, tx: 0.05 * anda * sin(this.t * 9 + i), tz: 0.06 * sin(this.t * 1.7 + i), sombra: false }; if (va || debe) E.pieza(`ZJP_chico_${k}`, this.b, x, y, z, { ...o, color: va ? rojo : CHICO[k], golpe: va ? 0.9 * late : 0.6 }); else E.pieza(`ZJP_pago_${k}`, this.b, x, y, z, { ...o, giro: atan2(ojo.x - x, ojo.z - z), color: CHAPA[k] });
    }
  }

  /** Los relojes: uno por Casa, en su farol si corre apuro y arriba de uno de los que se van. Con uno en cada cabeza no se veía el trigal. */
  actualiza() {
    const P = this.P, p = this.piezas, L = P.lista[this.b], dicho = new Set(), r = this.casa; this._marcaToros();
    for (let a = 0; a < P.cuantas[this.b]; a++) { const i = L[a], k = CASAS[P.marca[i] - 1]; if (k && enCobro(P, this.b, i) && !P.fuera[i] && !dicho.has(k)) { dicho.add(k); p.reloj(i, libro(P, this.b, k).para, { color: 'suyo', parte: this._vela(k) }); } }
    if (r && puerta(P, this.b) >= 0) CASAS.forEach((k, n) => { const { vence, para } = libro(P, this.b, k), va = para > P.t, hasta = va ? para : vence; if (hasta > P.t && (va || vence - P.t < APURO)) p.numero(r.x + (1 - n) * SEP, r.z + LEJOS, hasta - P.t, { color: va ? 'suyo' : 'ambar', alto: 9.6 }); });
  }
  /** En el radar, los que se están yendo. */
  radar(r) { const P = this.P; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (enCobro(P, this.b, i)) r.punto(P.x[i], P.z[i], { color: 'ambar', r: 3 }); } }
}
