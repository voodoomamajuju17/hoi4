/**
 * Lo que se le suma al Centro con cada etapa, para que se vea desde arriba en cuál está el otro: mástiles con la bandera de la facción en las esquinas del lote (dos en la etapa 2, los cuatro en la 3) y reflectores arriba en la 4.
 * Se arman acá, con las pinturas comunes, y viajan en la misma malla que los edificios: sirven para las diez facciones, no suman dibujos ni bajan nada. El plano del Centro no se toca, así la puerta, la torreta y la grúa quedan donde estaban.
 */
const { sin, cos, PI } = Math;
/** Metros del centro del Centro a cada mástil (el lote llega a 9), y altos. Las esquinas van en el orden en que aparecen: las dos del frente primero. */
const LEJOS = 8.62, ALTO = 11.4, ESQUINAS = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
/** Qué lleva un Centro en la etapa `et`, que puede ir a mitad de camino mientras suben: [{ que, x, z, sube 0-1 }]. */
export function luce(et) {
  const v = []; ESQUINAS.forEach(([x, z], i) => { const s = Math.min(1, et - (i < 2 ? 1 : 2)); if (s > 0) v.push({ que: 'mastil', x: x * LEJOS, z: z * LEJOS, sube: s }); if (et > 3) v.push({ que: 'reflector', x: x * LEJOS, z: z * LEJOS, sube: Math.min(1, et - 3) }); }); return v;
}

/** Junta caras: posición, normal, pintura (en veces que entra) y dato (capa, luz, parte). */
class Arma {
  constructor() { this.P = []; this.N = []; this.U = []; this.D = []; this.I = []; }
  cara(q, n, capa, { u = 1, v = 1, parte = 0, luz = 1 } = {}) { const a = this.P.length / 3; q.forEach((p, i) => { this.P.push(...p); this.N.push(...n.map((x) => Math.round(x * 127)), 0); this.U.push(i === 1 || i === 2 ? u : 0, i > 1 ? v : 0); this.D.push(capa, Math.round(luz * 0.72 * 255), parte, 0); }); this.I.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  /** Un tronco de `n` lados, de radio `a` abajo y `b` arriba. */
  tubo(n, a, b, y0, y1, capa, o = {}) { const p = (i, r, y) => { const g = ((i + 0.5) / n) * 2 * PI; return [sin(g) * r, y, cos(g) * r]; }; for (let i = 0; i < n; i++) { const g = ((i + 1) / n) * 2 * PI; this.cara([p(i, a, y0), p(i + 1, a, y0), p(i + 1, b, y1), p(i, b, y1)], [sin(g), 0, cos(g)], capa, o); if (n === 4 && i === 0) this.cara([p(0, b, y1), p(1, b, y1), p(2, b, y1), p(3, b, y1)], [0, 1, 0], capa, o); } }
}
/** Los dos modelos, como los deja modelosedi.js: { nombre, v, i, P, N, U, D, I, caja, partes }. `capa`: en qué lugar de la hoja común está cada pintura. */
export function insignias(capa) {
  const m = new Arma(), r = new Arma(), h = ALTO, w = 3.5, b = 2.1;
  m.tubo(4, 0.72, 0.6, 0, 0.75, capa.obra); m.tubo(6, 0.17, 0.09, 0.75, h, capa.zinc); m.tubo(4, 0.2, 0.05, h, h + 0.35, capa.cano);
  const T = 6; for (let k = 0; k < T; k++) { const x = [0.1 + (w * k) / T, 0.1 + (w * (k + 1)) / T], y = [h - b - 0.15, h - 0.15], cara = (s) => { const a = m.P.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { m.P.push(x[i], y[j], 0); m.N.push(0, 0, s * 127, 0); m.U.push((k + i) / T, j); m.D.push(capa.bandera, Math.round(0.72 * 255), 1, 0); } m.I.push(...(s > 0 ? [a, a + 1, a + 2, a, a + 2, a + 3] : [a, a + 2, a + 1, a, a + 3, a + 2])); }; cara(1); cara(-1); }
  // el reflector: una cruceta a media altura del mástil con cuatro faroles, cada uno una caja oscura con la cara de afuera encendida y volcada un poco para abajo
  r.tubo(4, 0.95, 0.75, 0.75, 2.4, capa.bando); r.tubo(4, 1.05, 1.05, 6.7, 6.85, capa.viga);
  for (let k = 0; k < 4; k++) {
    const g = (k * PI) / 2 + PI / 4, s = sin(g), c = cos(g), e = (x, y, z) => [c * x + s * z, y, c * z - s * x], w = 0.62, [a, d, at, bajo, alto] = [6.9, 7.85, 0.62, 1.02, 1.3], q = (z, y, x) => e(x, y, z);   // de frente: a, d son el pie y el techo; at, el fondo; bajo y alto, hasta dónde sale la cara
    r.cara([q(bajo, a, -w), q(bajo, a, w), q(alto, d, w), q(alto, d, -w)], e(0, -0.28, 0.96), capa.foco); r.cara([q(alto, d, -w), q(alto, d, w), q(at, d, w), q(at, d, -w)], [0, 1, 0], capa.viga);
    r.cara([q(bajo, a, w), q(at, a, w), q(at, d, w), q(alto, d, w)], e(1, 0, 0), capa.viga); r.cara([q(at, a, -w), q(bajo, a, -w), q(alto, d, -w), q(at, d, -w)], e(-1, 0, 0), capa.viga); r.cara([q(at, a, w), q(at, a, -w), q(at, d, -w), q(at, d, w)], e(0, 0, -1), capa.viga);
  }
  const listo = (nombre, a, caja, partes) => ({ nombre, v: a.P.length / 3, i: a.I.length, P: a.P, N: a.N, U: a.U, D: a.D, I: a.I, caja, partes });
  return [listo('mastil', m, [[-0.8, 0, -0.8], [w + 0.2, h + 0.4, 0.8]], [{ k: 0, p: [0, 0, 0] }, { k: 6, p: [0, h - 1, 0] }]), listo('reflector', r, [[-1.5, 0, -1.5], [1.5, 7.9, 1.5]], [{ k: 0, p: [0, 0, 0] }])];
}
