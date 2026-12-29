/**
 * Las piezas con las que se pinta lo propio de cada facción en el campo. Se piden en cada cuadro, desde `actualiza` o `fantasma` de una Vista, y duran ese cuadro: el que deja de pedirla, la borra.
 *
 *   p.circulo(x, z, r, { color, raya, parte })       borde apoyado en el suelo. `raya`: cada cuántos metros se corta · `parte`: hasta dónde va prendido, de 0 a 1 (un círculo que se llena)
 *   p.camino([[x, z], …], { ancho, color, lleno })   una zanja, un canal, un rumbo: dos bordes a `ancho` metros y una línea que corre en el sentido en que va. Con `ancho` 0, sólo la línea
 *   p.marca(x, z, r, { color })                      cuatro arcos en el suelo: «esto se toca»
 *   p.reloj(i, hasta, { color, parte })              cuántos segundos faltan, arriba de una unidad o de un edificio; `parte`, de 0 a 1, le suma la barra
 *   p.numero(x, z, n, { color, alto })               un número suelto, a `alto` metros del suelo
 *   p.precio(clave, { x, z, texto, $, o, no })       un cartelito que se toca y manda la orden propia `o`, que es { v, … }: el que lo dibuja es la pantalla (mando/propio.js)
 *
 * `color`: 'mio', 'suyo', 'claro', 'ambar', 'celeste', 'naranja', 'gris', o [r, g, b]. Verde es de uno y rojo es del otro, juegue quien juegue: el color de la facción acá no va.
 */
import * as THREE from 'three';
import { F } from '../../nucleo/datos.js';
import { MARCA, TONO } from '../fx/bandos.js';

const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, NUMERO = 21;                       // el grande de marcas.js: se lee de lejos
export const GRIS = '#8a8f94', COLORES = { mio: C(MARCA.propio), suyo: C(MARCA.ajeno), claro: C(TONO.claro), ambar: C(TONO.ambar), celeste: C(TONO.celeste), naranja: C(TONO.naranja), gris: C(GRIS) };
const color = (c, si = 'ambar') => (Array.isArray(c) ? c : COLORES[c] ?? COLORES[si]);

export class Piezas {
  constructor(marcas, P, mapa) { Object.assign(this, { m: marcas, P, mapa }); this.precios = new Map(); this.alfa = 0; }
  /** Arranca un cuadro: lo que se tocaba y nadie vuelve a pedir, se va. */
  empieza(alfa) { this.alfa = alfa; this.precios.clear(); }

  circulo(x, z, r, { color: c, a = 0.9, grosor = 0.3, raya = 0, parte = 1 } = {}) { this.m._ronda(x, z, r, grosor, color(c), a, raya, parte); }
  camino(L, { ancho = 0, color: c, a = 0.9, lleno = false } = {}) {
    const v = color(c), m = this.m, h = ancho / 2; let s = 0;
    for (let i = 1; i < L.length; i++) {
      const [x0, z0] = L[i - 1], [x1, z1] = L[i], d = Math.hypot(x1 - x0, z1 - z0); if (d < 0.05) continue; const nx = (-(z1 - z0) / d) * h, nz = ((x1 - x0) / d) * h;
      if (h) for (const k of [1, -1]) m._tramo(x0 + nx * k, z0 + nz * k, x1 + nx * k, z1 + nz * k, 0.24, v, a); if (lleno && h) for (let q = h * 0.6; q < d; q += 3) { const t = q / d, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; m._tramo(x + nx, z + nz, x - nx, z - nz, 0.12, v, a * 0.5); }
      s = m._linea(x0, z0, x1, z1, v, a * 0.85, s);
    }
    if (h && L.length > 1) for (const [p, q] of [[L[0], L[1]], [L.at(-1), L.at(-2)]]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / d) * h, nz = ((q[0] - p[0]) / d) * h; m._tramo(p[0] + nx, p[1] + nz, p[0] - nx, p[1] - nz, 0.24, v, a); }
  }
  marca(x, z, r = 3, { color: c, a = 0.95 } = {}) { this.m._aro(x, z, r * 1.25, color(c), a, 1, r, 0, 0); }
  /** Aro cortado alrededor de algo que se mueve o no: el gris de lo que está quieto, tapado o mudo. */
  aro(i, { color: c = 'gris', a = 0.9 } = {}) { const P = this.P, [x, z] = this.donde(i); if (F.edif[P.tipo[i]]) this.m._marco(x, z, F.radio[P.tipo[i]] + 1.4, color(c), a, 0.8, 1.3); else this.m._ronda(x, z, F.radio[P.tipo[i]] + 1.1, 0.16, color(c), a, 1.1); }
  /** Dónde se está dibujando una unidad en este cuadro. */
  donde(i) { const P = this.P, a = this.alfa; return [P.px[i] + (P.x[i] - P.px[i]) * a, P.pz[i] + (P.z[i] - P.pz[i]) * a]; }
  /** De los pies al techo, en metros. */
  techo(i) { return (F.edif[this.P.tipo[i]] ? this.m.edificios?.alto?.(i) : this.m.unidades?.alto?.(i)) ?? 3; }
  numero(x, z, n, { color: c = 'claro', alto = 2, sube = 0 } = {}) { const v = Math.max(0, Math.ceil(n)); this.m._cartel(x, this.mapa.alto(x, z) + alto, z, v, String(v).length, 0, 0, color(c), 1, NUMERO, sube); }
  reloj(i, hasta, { color: c = 'ambar', parte = null } = {}) {
    const P = this.P, falta = hasta - P.t; if (falta <= 0) return; const [x, z] = this.donde(i), y = (F.edif[P.tipo[i]] ? this.mapa.alto(x, z) : this.m._pies(i, x, z)) + this.techo(i) + 0.6; if (parte != null) this.m._cartel(x, y, z, parte, parte, 4, 1, color(c), 1, 0, 1);
    const v = Math.ceil(falta); this.m._cartel(x, y, z, v, String(v).length, 0, 0, color(c), 1, NUMERO, parte != null ? 20 : 12);
  }
  precio(clave, d) { this.precios.set(clave, d); }
}

/** De acá salen las de cada facción. Se arma una por bando que la juega, la maneje quien la maneje: lo que el otro tiene que ver sale de la suya. Mira `P` y no escribe nunca. */
export class Vista {
  /** `b`: de qué bando es · `yo`: el que mira (-1, nadie) · `piezas`: lo de arriba · `modelos`: los de los edificios. */
  constructor(d) { Object.assign(this, d); }
  /** En cada cuadro. `dt`: segundos de partida, cero en pausa. */
  actualiza(_alfa, _dt, _camara) {}
  /** Cada evento del núcleo, antes de que se borre. */
  evento(_e) {}
  /** La orden que se está apuntando y por qué no se puede ('' si se puede). Con null, se soltó. La que devuelve `true` ya pintó todo: el fantasma de fábrica no va. */
  fantasma(_o, _no) {}
  suelta() {}
}
