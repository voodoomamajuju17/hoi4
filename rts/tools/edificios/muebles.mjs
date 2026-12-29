/** Piezas que se repiten en los edificios de todas las facciones. Las usan todas: si una necesita otra cosa, va en su archivo y no acá. Todas reciben la mesa (`p`, una Casa) y medidas en metros. */
import { lugar } from '../modelos/solidos.mjs';
export { lugar };
const { sin, cos, PI, max } = Math, TAU = PI * 2;

/** Azar propio y parejo, para que cada corrida dé el mismo edificio. */
export const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Repite algo en ronda: f recibe el ángulo (0 mira a +z). */
export const ronda = (n, f, desde = 0) => { for (let i = 0; i < n; i++) f(desde + (i / n) * TAU, i); };
/** Polígono de n lados, radio `r` de punta. Con `desde` en medio paso, el lado queda de frente. */
export const poli = (n, r, desde = PI / n, rz = r) => Array.from({ length: n }, (_, i) => { const a = desde + (i / n) * TAU; return [sin(a) * r, cos(a) * rz]; });

/** Techo a dos aguas sobre x0..x1, z0..z1, con la cumbrera a lo largo de x (o de z). Pone también los dos tímpanos. */
export function techo(p, x0, x1, z0, z1, y, sube, { eje = 'x', capa, timpano, filo, alero = 0.45, grueso = 0.18, faja = null, tono = 1 } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, [l, w] = eje === 'x' ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0], h = w / 2, k = sube / h, a = h + alero, b = y - alero * k, m = l / 2;
  p.en(lugar(cx, 0, cz, { gy: eje === 'x' ? PI / 2 : 0 }), (o) => {
    if (timpano) o.pone(timpano).perfil([[-h, y], [0, y + sube], [h, y]], -m, m, { tapas: true, suave: 0 });
    o.pone(capa, { tono }).perfil([[-a, b], [0, y + sube], [a, b], [a, b + grueso], [0, y + sube + grueso * 1.25], [-a, b + grueso]], -m - alero * 0.8, m + alero * 0.8, { cerrado: true, suave: 0 });
    if (filo) { o.pone(filo).barra([0, y + sube + grueso * 1.3, -m - alero * 0.9], [0, y + sube + grueso * 1.3, m + alero * 0.9], 0.13, 5); o.fino(() => { for (const s of [-1, 1]) for (const q of [-1, 1]) o.barra([q * a, b + grueso * 0.6, s * (m + alero * 0.82)], [0, y + sube + grueso * 0.7, s * (m + alero * 0.82)], 0.1, 4); }); }
    if (faja) { const [z, an, c] = faja, e = grueso * 1.25 + 0.05; o.pone(c).perfil([[-a - 0.03, b + e - 0.02], [0, y + sube + e + 0.03], [a + 0.03, b + e - 0.02]], z - an / 2, z + an / 2, { tapas: false, suave: 0 }); }
  });
}
/** Ventilador de techo: aro, fondo negro y aspas que giran cuando se trabaja. */
export function ventilador(p, x, y, z, r = 0.7, { aro = 'metal', aspas = 'metal', alto = 0.4, v = 9 } = {}) {
  p.en(lugar(x, y, z), (o) => { o.pone(aro).torno([[r * 1.12, 0], [r * 1.12, alto], [r * 0.92, alto], [r * 0.92, alto * 0.35]], 10, { suave: 20 }); o.pone('viga', { tono: 0.5 }).torno([[r * 0.92, alto * 0.36], [0, alto * 0.36]], 10); });
  p.fino(() => p.parte('trabaja', [x, y, z], () => p.en(lugar(x, y + alto * 0.62, z), (o) => { o.pone(aspas, { tono: 1.25 }); for (let i = 0; i < 4; i++) o.en(lugar(0, 0, 0, { gy: (i * PI) / 2 }), (q) => q.en(lugar(r * 0.46, 0, 0, { gx: 0.4 }), (w) => w.caja(-r * 0.4, -0.02, -r * 0.17, r * 0.4, 0.03, r * 0.17))); o.torno([[r * 0.16, 0], [r * 0.12, 0.12], [0, 0.12]], 6); }), { eje: 1, v }));
}
/** Asta con bandera al viento. `tela`: pintura justa. */
export function mastil(p, x, y, z, alto, { ancho = 1.9, caida = 1.15, tela = 'bandera', palo = 'metal', punta = null, r = 0.075 } = {}) {
  p.pone(palo).en(lugar(x, y, z), (o) => { o.cilindro(r, 0, alto, 5, { r1: r * 0.7 }); if (punta) o.pone(punta).en(lugar(0, alto + 0.08, 0), (q) => q.torno([[0, -0.14], [0.16, 0], [0, 0.2]], 6)); });
  const X = x + 0.9 * ancho, Z = z + 0.42 * ancho, h = y + alto; p.parte('bandera', [x, h, z], () => p.pone(tela).cartel([x, h - caida, z], [X, h - caida, Z], [X, h, Z], [x, h, z], { doble: true, cortes: 5 }));
}
/** Muro de bolsas, o parapeto, siguiendo una línea de puntos [x, z]. `cerrado`: vuelve al principio. */
export function parapeto(p, L, y, alto, ancho, { cerrado = true, capa = 'bolsa', arriba = null, mete = 0.07 } = {}) {
  const n = L.length; for (let i = 0; i < (cerrado ? n : n - 1); i++) {
    const a = L[i], b = L[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), e = cerrado ? ancho * 0.42 : 0.02; p.en(lugar((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { gy: -Math.atan2(dz, dx) }), (o) => { o.pone(capa).tronco([[-l / 2 - e, -ancho / 2], [l / 2 + e, -ancho / 2], [l / 2 + e, ancho / 2], [-l / 2 - e, ancho / 2]], [[0, 0], [alto, mete]], { sin: arriba ? 'y-y+' : 'y-' }); if (arriba) o.pone(arriba).caja(-l / 2 - e + mete, alto - 0.02, -ancho / 2 + mete - 0.05, l / 2 + e - mete, alto + 0.1, ancho / 2 - mete + 0.05); });
  }
}
/** Cajones y tambores sueltos. */
export function cajon(p, x, y, z, a = 0.8, gy = 0.3, capa = 'tablon') { p.fino(() => p.en(lugar(x, y, z, { gy }), (o) => o.pone(capa).caja(-a / 2, 0, -a / 2, a / 2, a * 0.8, a / 2))); }
export function tambor(p, x, y, z, capa = 'metal', r = 0.32, h = 0.95) { p.fino(() => p.en(lugar(x, y, z), (o) => o.pone(capa).cilindro(r, 0, h, 7))); }
/** Lámpara que parpadea cuando el edificio trabaja. Va en el lugar donde se esté armando. */
export function baliza(p, x, y, z, r = 0.16) { const M = p.M, q = [0, 1, 2].map((k) => M[0][k] * x + M[1][k] * y + M[2][k] * z + M[3][k]); p.parte('baliza', q, () => p.pone('foco').en(lugar(x, y, z), (o) => o.torno([[r, 0], [r * 0.8, r * 1.2], [0, r * 1.5]], 6))); }
/** Caño por puntos. */
export function cano(p, L, r = 0.15, n = 6) { for (let i = 0; i + 1 < L.length; i++) p.barra(L[i], L[i + 1], r, n, { puntas: false }); }
/** Copa de árbol: tres bochas desparejas sobre un tronco. */
export function arbol(p, x, y, z, e = 1, semilla = 1) {
  const R = azar(semilla * 977); p.pone('viga', { tono: 1.3 }).barra([x, y, z], [x + 0.15 * e, y + 1.7 * e, z], 0.16 * e, 5); p.pone('hojas');
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(), d = 0.55 * e, r = (0.95 + R() * 0.4) * e; p.en(lugar(x + cos(a) * d, y + (2.1 + i * 0.35) * e, z + sin(a) * d, { gy: R() * 6, e: [r, r * 0.82, r] }), (o) => o.torno([[0, -0.8], [0.75, -0.55], [1, 0], [0.72, 0.62], [0, 0.95]], 7, { suave: 70 })); }
}
/** Escalones hacia +z. */
export function escalera(p, x0, x1, z, y, n = 3, paso = 0.35) { for (let i = 0; i < n; i++) p.caja(x0, 0, z + i * paso, x1, y * (1 - i / n), z + (i + 1) * paso, { sin: 'y-z-' }); }
/** Viga de reticulado entre dos puntos: cuatro largueros y las diagonales. */
export function reticulado(p, a, b, w = 0.5, tramo = 1, r = 0.05) {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), y = d.map((v) => v / l), u = Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], nn = (m) => { const q = Math.hypot(...m); return m.map((v) => v / q); }, x = nn(c(u, y)), z = c(x, y), pt = (i, j, t) => [0, 1, 2].map((k) => a[k] + y[k] * t + x[k] * i * w / 2 + z[k] * j * w / 2), Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [i, j] of Q) p.barra(pt(i, j, 0), pt(i, j, l), r, 4, { puntas: false }); const n = max(1, Math.round(l / tramo)); p.fino(() => { for (let k = 0; k < n; k++) for (let e = 0; e < 4; e++) { const A = Q[e], B = Q[(e + 1) % 4], s = (k + e) & 1; p.barra(pt(...(s ? A : B), (k / n) * l), pt(...(s ? B : A), ((k + 1) / n) * l), r * 0.7, 3, { puntas: false }); } });
}
