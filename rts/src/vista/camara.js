import * as THREE from 'three';

/**
 * Cámara de estrategia: mira un punto del suelo (`foco`) desde `dist` metros, inclinada, y se acuesta un poco al acercarse.
 *
 * `giro` es hacia dónde mira, con la convención del núcleo (0 mira a +z). En π el norte (−z) queda arriba y +x a la derecha; arranca girada unos 30 grados
 * respecto de eso (GIRO): la tropa se ve de tres cuartos, el enemigo queda arriba a la derecha, y el sol le da al lado que se ve.
 * `mueve(dx, dz)` va en metros y según la pantalla: dx a la derecha, dz hacia abajo. Con giro π coincide con el mundo.
 * Los píxeles son de CSS, medidos desde la esquina de arriba a la izquierda del canvas.
 */
const CERCA = 35, LEJOS = 160, INCL = [0.68, 0.85];       // distancias y cuánto se inclina (radianes sobre el horizonte)
export const GIRO = Math.PI - 0.52;
const { min, max, exp, hypot, sin, cos, PI } = Math;
const sujeta = (v, a, b) => min(b, max(a, v));

export class Camara {
  constructor(motor, mapa, { x = 0, z = 0, dist = 95, giro = GIRO } = {}) {
    this.motor = motor; this.mapa = mapa; this.cam = motor.camara; this.cam.fov = 30; this.cam.near = 4; this.cam.far = 700; this.cam.updateProjectionMatrix();
    this.foco = { x, z }; this.dist = dist; this.giro = giro; this.y = this._relieve(x, z);
    this._meta = { x, z, dist, giro }; this._ancla = null; this._golpe = 0; this._t = 0;
    this._r = new THREE.Vector3(); this._v = new THREE.Vector3(); this._esq = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0 })); this._sello = 0; this._vista = -1;
    // para saber dónde puede tocar un rayo
    let a = 1e9, b = -1e9; for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) { const h = mapa.alto((i / 40) * (mapa.borde ?? mapa.medio), (j / 40) * (mapa.borde ?? mapa.medio)); a = min(a, h); b = max(b, h); }
    this._alto = [a - 3, b + 3]; motor.tamano(); this._pone();
  }

  get inclinacion() { const t = sujeta((this.dist - CERCA) / (LEJOS - CERCA), 0, 1); return INCL[0] + (INCL[1] - INCL[0]) * t ** 0.7; }
  /** Metros de suelo por píxel en el foco: para que el paneo por teclado o por arrastre vaya a la par de la pantalla. */
  get metrosPorPixel() { return (2 * this.dist * Math.tan((this.cam.fov * PI) / 360)) / this.motor.canvas.clientHeight; }

  /** Altura promedio alrededor: la cámara sigue la loma, no cada pozo. */
  _relieve(x, z) { let s = 0; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 2.6; s += this.mapa.alto(x + cos(a) * r, z + sin(a) * r); } return s / 9; }
  _limita(m) { const l = this.mapa.medio - 6 - (this.dist - CERCA) * 0.22; m.x = sujeta(m.x, -l, l); m.z = sujeta(m.z, -l, l); }

  mueve(dx, dz) {
    const m = this._meta, s = sin(m.giro), c = cos(m.giro);   // adelante = (s, c); derecha = (−c, s)
    m.x += -c * dx - s * dz; m.z += s * dx - c * dz; this._limita(m); this._ancla = null;
  }
  /** f multiplica la distancia: menos de 1 acerca. Con (px, py), lo que está bajo el cursor queda quieto. */
  acerca(f, px, py) {
    const m = this._meta, d = sujeta(m.dist * f, CERCA, LEJOS); if (d === m.dist) return; m.dist = d;
    if (px === undefined) { this._ancla = null; return; }
    const p = this.suelo(px, py); this._ancla = p && { px, py, ...p };
  }
  /** Gira alrededor del foco. */
  gira(a) { this._meta.giro += a; this._ancla = null; }
  /** Vuelve al giro de arranque, por el lado más corto. */
  endereza() { const m = this._meta; m.giro = GIRO + Math.round((m.giro - GIRO) / (2 * PI)) * 2 * PI; }
  /** Va a un punto. De lejos salta; de cerca se desliza. */
  va(x, z, { ya = false, dist } = {}) {
    const m = this._meta; m.x = x; m.z = z; if (dist) m.dist = sujeta(dist, CERCA, LEJOS); this._limita(m); this._ancla = null;
    if (ya || hypot(m.x - this.foco.x, m.z - this.foco.z) > this.dist * 1.6) { this.foco.x = m.x; this.foco.z = m.z; if (dist) this.dist = m.dist; this.y = this._relieve(m.x, m.z); this._pone(); }
  }
  /** Sacudón por una explosión: fuerza de 0 a 1. */
  sacude(f) { this._golpe = min(1, this._golpe + f); }

  actualiza(dt) {
    if (this.motor._sucio !== false) this.motor.tamano();     // si cambió la ventana, todo el cuadro usa ya la medida nueva
    const m = this._meta, k = (v) => 1 - exp(-v * dt); this._t += dt;
    const l = Math.log(m.dist / this.dist); if (Math.abs(l) < 0.0006) { this.dist = m.dist; } else this.dist *= exp(l * k(13));
    const g = m.giro - this.giro; this.giro = Math.abs(g) < 1e-4 ? m.giro : this.giro + g * k(12);
    this.y += (this._relieve(this.foco.x, this.foco.z) - this.y) * k(7);
    const a = this._ancla;
    if (a) {
      // el punto del suelo bajo el cursor no se mueve mientras cambia la distancia
      for (let i = 0; i < 2; i++) { this._pone(false); const r = this._rayo(a.px, a.py), t = (a.y - this.cam.position.y) / r.y; if (r.y > -0.02) break; this.foco.x += a.x - (this.cam.position.x + r.x * t); this.foco.z += a.z - (this.cam.position.z + r.z * t); }
      this._limita(this.foco); m.x = this.foco.x; m.z = this.foco.z; if (this.dist === m.dist) this._ancla = null;
    } else { this._limita(m); const q = k(20); this.foco.x += (m.x - this.foco.x) * q; this.foco.z += (m.z - this.foco.z) * q; }
    this._golpe = max(0, this._golpe - dt * 1.6); this._pone();
  }

  _pone(todo = true) {
    const c = this.cam, e = this.inclinacion, h = cos(e) * this.dist, s = sin(this.giro), q = cos(this.giro), f = this.foco;
    c.position.set(f.x - s * h, this.y + sin(e) * this.dist, f.z - q * h);
    c.rotation.set(-e, this.giro + PI, 0, 'YXZ');
    if (todo && this._golpe > 0) { const g = this._golpe ** 2, t = this._t * 34; c.position.x += sin(t) * g * 0.9; c.position.y += sin(t * 1.31 + 2) * g * 0.7; c.rotation.z = sin(t * 0.83 + 1) * g * 0.012; }
    // nunca bajo una loma
    if (todo) { const p = this.mapa.alto(c.position.x, c.position.z) + 6; if (c.position.y < p) c.position.y = p; }
    c.updateMatrixWorld(); this._sello++;
    if (todo) { this.motor.piso = this.y; const n = this.motor.escena.fog; n.near = this.dist * 1.05; n.far = this.dist * 5.5 + 120; }
  }

  /** Dirección del rayo por un píxel, sin normalizar. */
  _rayo(px, py) { const m = this.motor, r = this._r; return r.set((px / (m.ancho || m.canvas.clientWidth)) * 2 - 1, 1 - (py / (m.alto || m.canvas.clientHeight)) * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); }

  /** Punto del suelo bajo un píxel, o null si mira al cielo o fuera del campo dibujado. */
  suelo(px, py) {
    const r = this._rayo(px, py), o = this.cam.position, A = this.mapa.alto; if (r.y > -0.01) return null;
    let t = max(0, (this._alto[1] - o.y) / r.y), fin = (this._alto[0] - o.y) / r.y, f = o.y + r.y * t - A(o.x + r.x * t, o.z + r.z * t), t0 = t, f0 = f;
    // avanza en proporción a lo que falta: con lomas suaves nunca se pasa de largo por más de un paso corto
    for (let i = 0; i < 90 && f > 0 && t < fin; i++) { t0 = t; f0 = f; t = min(fin, t + max(0.6, (f / -r.y) * 0.55)); f = o.y + r.y * t - A(o.x + r.x * t, o.z + r.z * t); }
    if (f > 0) return null;
    for (let i = 0; i < 14 && t - t0 > 1e-3; i++) { const k = t0 + (t - t0) * sujeta(f0 / (f0 - f), 0.08, 0.92), g = o.y + r.y * k - A(o.x + r.x * k, o.z + r.z * k); if (g > 0) { t0 = k; f0 = g; } else { t = k; f = g; } }
    const x = o.x + r.x * t, z = o.z + r.z * t, b = this.mapa.borde ?? this.mapa.medio; if (Math.abs(x) > b || Math.abs(z) > b) return null;
    return { x, y: A(x, z), z };
  }
  /** Dónde cae un punto en la pantalla. z es la profundidad de recorte: mayor que 1 quiere decir detrás de la cámara. */
  pantalla(x, y, z) {
    const m = this.motor, v = this._v.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse), atras = v.z > -this.cam.near; v.applyMatrix4(this.cam.projectionMatrix);
    return { x: (v.x * 0.5 + 0.5) * (m.ancho || m.canvas.clientWidth), y: (0.5 - v.y * 0.5) * (m.alto || m.canvas.clientHeight), z: atras ? 2 : v.z };
  }
  /** Las cuatro esquinas de lo que se ve, en el suelo: arriba izq., arriba der., abajo der., abajo izq. El arreglo se reusa. */
  vista() {
    if (this._vista === this._sello) return this._esq; this._vista = this._sello;
    const m = this.motor, w = m.ancho || m.canvas.clientWidth, h = m.alto || m.canvas.clientHeight, q = m.esquinas(this.y);
    [[0, 0], [w, 0], [w, h], [0, h]].forEach(([a, b], i) => { const p = this.suelo(a, b) ?? { x: q[i].x, y: this.y, z: q[i].z }; Object.assign(this._esq[i], p); });
    return this._esq;
  }
}
