import { Suelo } from './campo/suelo.js';
import { Plantas, colorArbol } from './campo/plantas.js';
import { Obras } from './campo/obras.js';
import { Mar } from './campo/agua.js';

/**
 * El campo entero: suelo, plantas y lo construido. `actualiza(t, camara)` va una vez por cuadro, después de mover la cámara:
 * decide qué entra en la pantalla y sólo eso llega a la placa.
 */
export class Terreno {
  constructor(motor, mapa) {
    this.motor = motor; this.mapa = mapa; this._t = 0;
    const hojas = mapa.arboles.map((a) => { const c = a.tipo === 'seca' ? null : colorArbol(a); return { x: a.x, z: a.z, r: (a.tipo === 'alamo' ? 1.5 : a.tipo === 'seca' ? 0.9 : 2.3) * a.esc, color: c && (a.tono > 0.4 || a.monte) ? [c.r, c.g, c.b] : null }; });
    this.suelo = new Suelo(motor, mapa, { hojas });
    this.plantas = new Plantas(motor, mapa, this.suelo.U.tDetalle, this.suelo.U);
    this.obras = new Obras(motor, mapa, this.suelo.U.tDetalle, this.suelo.U);
    this.mar = mapa.agua ? new Mar(motor, mapa, this.suelo.U) : null;
    Object.assign(motor.U, { tDetalle: this.suelo.U.tDetalle, tNubes: this.suelo.U.tNubes });   // para lo que se dibuja aparte y tiene que verse del mismo campo (vista/campos.js)
  }

  /** Vehículo que pasa: voltea los árboles sueltos que toca (el monte es de paso cerrado). Devuelve cuántos cayeron. */
  voltea(x, z, radio = 2, dx = 0, dz = 1) { return this.plantas.voltea(x, z, radio, dx, dz); }

  /** Se ponen los cimientos de algo: saca las matas, los pastos y los árboles de abajo. `lado`: en metros. */
  despeja(x, z, lado) { return this.plantas.despeja(x, z, lado / 2 + 0.8); }

  /** Deja el campo como al empezar. */
  levanta() { this.plantas.levanta(); }

  actualiza(t) {
    const dt = Math.min(0.1, Math.max(0, t - this._t)); this._t = t; this.motor.U.uT.value = t;
    const q = this.motor.esquinas(), toca = this._toca(q), c = this.motor.camara;
    this.suelo.actualiza(toca); this.mar?.actualiza(toca);
    // las plantas se reparten de nuevo cada par de metros, no en cada cuadro
    const P = (v) => Math.round(v / 3); this.plantas.actualiza(dt, q, toca, `${P(q[0].x)},${P(q[0].z)},${P(q[1].x)},${P(q[1].z)},${P(q[2].x)},${P(q[2].z)},${P(c.position.y)}`);
    this.obras.actualiza(t);
  }

  /** Prueba de un rectángulo contra lo que se ve, con margen para las copas altas y las sombras que entran de afuera. */
  _toca(q, margen = 17) {
    const L = []; let cx = 0, cz = 0; for (const p of q) { cx += p.x / 4; cz += p.z / 4; }
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; let nx = b.z - a.z, nz = a.x - b.x; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n; if (nx * (cx - a.x) + nz * (cz - a.z) < 0) { nx = -nx; nz = -nz; } L.push([nx, nz, nx * a.x + nz * a.z - margen]); }
    const x0 = Math.min(...q.map((p) => p.x)) - margen, x1 = Math.max(...q.map((p) => p.x)) + margen, z0 = Math.min(...q.map((p) => p.z)) - margen, z1 = Math.max(...q.map((p) => p.z)) + margen;
    return (a, b, c, d) => a <= x1 && b >= x0 && c <= z1 && d >= z0 && L.every(([nx, nz, k]) => (nx > 0 ? b : a) * nx + (nz > 0 ? d : c) * nz >= k);
  }
}
