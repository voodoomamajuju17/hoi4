/**
 * Injertos: una bestia hecha con pedazos de modelos del shooter y piezas por programa, en una sola malla y un solo esqueleto. Lo que sale tiene la misma forma que lo de leer.mjs
 * (más un material por triángulo), así que convertir.mjs la reduce, la despliega y la pinta como a cualquier otra.
 *   export const BESTIA = { arma: (K) => { … }, piezas: { … } }      en facciones/<xxx>.mjs
 * K es una Pieza (solidos.mjs: caja, tronco, torno, barra, perfil, cupula… con `en(lugar(…), f)`) que además sabe:
 *   K.modelo('FCU_tanque', { en: lugar(0, 0, 0, { e: 1.2 }), cuelga, pre, solo, sin, gira, tono, retoca, vueltas })
 *       trae un modelo con sus huesos y su marcha. `solo` y `sin`: nombres de huesos o expresiones regulares, con todo lo que cuelga de ellos; `cuelga`: de qué hueso ya puesto va prendido;
 *       `pre`: se antepone a los nombres, para traer dos veces lo mismo; `tono` multiplica el color; `retoca(p, n, color, hueso)` lo cambia (p en metros de la bestia terminada).
 *       `gira`: { ala_D: { gz: 1.2 } } tuerce de entrada una pieza (y lo que cuelga) alrededor de su pivote, en el modelo original: para plegar un ala o enderezar un caño.
 *       El primero que se trae es el que manda en la marcha; los demás dan `vueltas` ciclos enteros (1) mientras él da uno.
 *   K.eje('torre', 'hull', [0, 2.1, 0.3], (k) => ({ gx, gy, gz, t }))     un hueso nuevo con su pivote, en metros de la bestia; la función, si está, lo mueve en la marcha (k de 0 a 1, y cierra en 1)
 *   K.sobre('FCU_obus', 'canon', [0, 2.4, 0.5], { e: 1.6 }) -> el lugar para `en` que deja ese pivote ahí · K.pivote('torre') -> dónde quedó
 *   K.mueve('Maglev_B1', (k) => …)      lo mismo para un hueso traído
 *   K.pinta(liso([r, g, b], aspereza, luz)) -> número de material; K.de(material, K.idx.torre).caja(…) dibuja con él y en ese hueso
 * El frente mira a -z. Los nombres que pide `piezas` (casco, torre, canon, culata, retros, boca, rueda, resorte…) son los de las fichas de ../shooter/src/facciones/index.js: lo que cuelga de `torre` gira,
 * lo que cuelga de `canon` cabecea y lo que cuelga de `culata` retrocede. `boca`: [['canon', x, y, z]], corrida desde el pivote de ese hueso. Con `rueda` la marcha va con el piso; con `paso`, metros por cuadro del ciclo.
 * Si el caño viene para arriba, `alza` (radianes, negativo baja) lo nivela; ahí `boca` se da en la punta como está dibujada, que gira con él. Si son dos y cabecean por separado, el otro va en `canon2`.
 */
import { leer, pose, qGira, qInv, qNorma, qPor } from './leer.mjs';
import { soldar } from './reducir.mjs';
import { Pieza, lugar } from './solidos.mjs';
export { lugar } from './solidos.mjs';
export { liso, web } from './obrero.mjs';

const largo = (v) => Math.hypot(...v);
/** El giro de un lugar, sin el tamaño, como [x, y, z, w]. */
function giro(L) {
  const [a, b, c] = [0, 1, 2].map((k) => { const l = largo(L[k]) || 1; return L[k].map((v) => v / l); }), t = a[0] + b[1] + c[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(b[2] - c[1]) / s, (c[0] - a[2]) / s, (a[1] - b[0]) / s, s / 4]; }
  else if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; q = [s / 4, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s]; }
  else if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; q = [(b[0] + a[1]) / s, s / 4, (c[1] + b[2]) / s, (c[0] - a[2]) / s]; }
  else { const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; q = [(c[0] + a[2]) / s, (c[1] + b[2]) / s, s / 4, (a[1] - b[0]) / s]; }
  return qNorma(q);
}
const lleva = (L, p) => [0, 1, 2].map((k) => L[0][k] * p[0] + L[1][k] * p[1] + L[2][k] * p[2] + L[3][k]);
const mitad = (a, e) => [e[0] * Math.sin(a / 2), e[1] * Math.sin(a / 2), e[2] * Math.sin(a / 2), Math.cos(a / 2)], angulos = ({ gx = 0, gy = 0, gz = 0 }) => qPor(qPor(mitad(gy, [0, 1, 0]), mitad(gx, [1, 0, 0])), mitad(gz, [0, 0, 1]));

export class Injerto extends Pieza {
  constructor() { super(); this.huesos = []; this.mundo = []; this.idx = {}; this.mats = []; this.traidos = []; this.gestos = []; }
  static hace(arma) { const K = new Injerto(); arma(K); return K.termina(); }

  eje(n, cuelga = null, donde = [0, 0, 0], gesto = null, q = [0, 0, 0, 1]) {
    if (this.idx[n] !== undefined) throw new Error('ya hay un hueso ' + n + ' (usá `pre`)'); const p = cuelga === null ? -1 : this.idx[cuelga]; if (p === undefined) throw new Error('no hay hueso ' + cuelga);
    const i = this.huesos.length; if (i > 254) throw new Error('más de 255 huesos: traé menos (`sin`)'); this.idx[n] = i; this.mundo[i] = { q, t: donde };
    if (p < 0) this.huesos[i] = { n, p, q, t: donde }; else { const R = this.mundo[p], v = qInv(R.q); this.huesos[i] = { n, p, q: qNorma(qPor(v, q)), t: qGira(v, donde.map((x, k) => x - R.t[k])) }; }
    if (gesto) this.gestos[i] = gesto; return i;
  }
  /** El lugar que deja el pivote de `hueso` de un modelo justo en `punto`, con ese tamaño y giro: para cambiarle la torreta a algo. */
  sobre(nombre, hueso, punto, o = {}) { const S = leer(nombre), L = lugar(0, 0, 0, o), p = lleva(L, S.mundo[S.idx[hueso]].t); return [L[0], L[1], L[2], punto.map((v, k) => v - p[k])]; }
  /** Dónde está el pivote de un hueso ya puesto. */
  pivote(n) { return this.mundo[this.idx[n]].t; }
  mueve(n, gesto) { if (this.idx[n] === undefined) throw new Error('no hay hueso ' + n); this.gestos[this.idx[n]] = gesto; }
  pinta(f) { return this.mats.push(f) - 1; }

  modelo(nombre, { en = lugar(), cuelga = null, pre = '', solo = null, sin = null, gira = {}, tono = [1, 1, 1], retoca = null, vueltas = 1 } = {}) {
    const S = leer(nombre), G = soldar({ ...S, I: S.I[0] }), es = (L, n) => [L].flat().some((q) => (q instanceof RegExp ? q.test(n) : q === n)), de = (h, L) => { for (let i = h; i >= 0; i = S.huesos[i].p) if (es(L, S.huesos[i].n)) return true; return false; };
    for (const n of [solo, sin].flat()) if (typeof n === 'string' && S.idx[n] === undefined) throw new Error(`${nombre} no tiene hueso ${n}: ${S.huesos.map((h) => h.n).join(' ')}`);
    const va = S.huesos.map((_, h) => (!solo || de(h, solo)) && !(sin && de(h, sin))), R = giro(en), nuevo = [], mat = this.mats.push({ tex: S.tex, tono, retoca }) - 1;
    S.huesos.forEach((h, i) => { if (!va[i]) return; let p = h.p; while (p >= 0 && !va[p]) p = S.huesos[p].p; nuevo[i] = this.eje(pre + h.n, p >= 0 ? this.huesos[nuevo[p]].n : cuelga, lleva(en, S.mundo[i].t), null, qNorma(qPor(R, S.mundo[i].q))); });
    for (const [n, g] of Object.entries(gira)) { const h = S.idx[n], q = angulos(g), c = S.mundo[h].t; for (let i = 0; i < G.P.length / 3; i++) { if (!de(G.H[i * 2], n)) continue; const p = qGira(q, [0, 1, 2].map((k) => G.P[i * 3 + k] - c[k])), m = qGira(q, [G.N[i * 3], G.N[i * 3 + 1], G.N[i * 3 + 2]]); for (let k = 0; k < 3; k++) { G.P[i * 3 + k] = p[k] + c[k]; G.N[i * 3 + k] = m[k]; } } }
    this.en(en, () => this.malla(G, mat, { hueso: (h) => nuevo[h], sirve: (t) => va[G.H[G.I[t * 3] * 2]] })); this.traidos.push({ S, en, R, nuevo, vueltas }); return mat;
  }

  termina() {
    const G = this.cierra(), guia = this.traidos.find((z) => z.S.clips.move), f = guia ? guia.S.clips.move.f : 33, nb = this.huesos.length, Q = new Float32Array(f * nb * 4), T = new Float32Array(f * nb * 3), ant = [];
    for (let c = 0; c < f; c++) {
      const k = c / (f - 1), W = this.mundo.map((m) => ({ ...m })), suyo = [];
      // dónde queda cada hueso traído según su propia marcha; después se cuelga todo en orden y se le suman los gestos
      for (const { S, en, R, nuevo, vueltas } of this.traidos) { const C = S.clips.move; if (!C) continue; const n = C.f - 1, Z = pose(S, 'move', Math.round(((k * vueltas) % 1) * n)); nuevo.forEach((h, i) => { if (h === undefined) return; const m = S.mundo[i], q = qPor(Z[i].q, m.q), t = qGira(Z[i].q, m.t).map((v, j) => v + Z[i].t[j]); suyo[h] = { q: qNorma(qPor(R, q)), t: lleva(en, t) }; }); }
      const quieto = (h) => suyo[h] ?? this.mundo[h];
      for (let h = 0; h < nb; h++) {
        const p = this.huesos[h].p; let l = p < 0 ? quieto(h) : (() => { const R = quieto(p), v = qInv(R.q), m = quieto(h); return { q: qPor(v, m.q), t: qGira(v, m.t.map((x, j) => x - R.t[j])) }; })();
        const g = this.gestos[h]?.(k); if (g) l = { q: qPor(l.q, qPor(qInv(this.mundo[h].q), qPor(angulos(g), this.mundo[h].q))), t: g.t ? l.t.map((v, j) => v + g.t[j]) : l.t };
        let q = qNorma(l.q); if (ant[h] && q.reduce((s, v, j) => s + v * ant[h][j], 0) < 0) q = q.map((v) => -v); ant[h] = q; Q.set(q, (c * nb + h) * 4); T.set(l.t, (c * nb + h) * 3); W[h] = l;
      }
    }
    const L = this.huesos.map((_, i) => i); return { ...G, V: G.P.length / 3, huesos: this.huesos, idx: this.idx, mundo: this.mundo, mats: this.mats, clips: { move: { f, q: L, t: L, Q, T } } };
  }
}
