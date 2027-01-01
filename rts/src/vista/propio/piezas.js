/**
 * Las piezas con las que se pinta lo propio de cada facción en el campo. Se piden en cada cuadro, desde `actualiza` o `fantasma` de una Vista, y duran ese cuadro: el que deja de pedirla, la borra.
 *
 *   p.circulo(x, z, r, { color, raya, parte })       borde apoyado en el suelo. `raya`: cada cuántos metros se corta · `parte`: hasta dónde va prendido, de 0 a 1 (un círculo que se llena)
 *   p.camino([[x, z], …], { ancho, color, lleno })   una zanja, un canal, un rumbo: dos bordes a `ancho` metros y una línea que corre en el sentido en que va. Con `ancho` 0, sólo la línea
 *   p.marca(x, z, r, { color })                      cuatro arcos en el suelo: «esto se toca»
 *   p.reloj(i, hasta, { color, parte })              cuántos segundos faltan, arriba de una unidad o de un edificio; `parte`, de 0 a 1, le suma la barra
 *   p.numero(x, z, n, { color, alto, de })           un número suelto, a `alto` metros del suelo; con `de`, «3/5»
 *   p.cartel(x, z, 'XII', { color, alto, talla })    lo mismo con letras: un nombre corto, hasta doce. `talla`: cuántas veces más grande
 *   p.abanico(x, z, giro, medio, r, { color, raya }) un pedazo de círculo con sus dos lados: para dónde mira, y `medio` a cada lado (en radianes, como `P.giro`)
 *   p.precio(clave, { x, z, texto, $, o, no, dibujo }) un cartelito que se toca y manda la orden propia `o`, que es { v, … }: el que lo dibuja es la pantalla (mando/propio.js). `dibujo`: trazos de SVG en 24 × 24, adelante del texto. `no` se dice abajo, si la facción le puso palabras cortas
 *   p.elegido[v]                                     con cuál de sus `opciones` saldría ese verbo; sin nada, la primera
 *
 * `color`: 'mio', 'suyo', 'claro', 'ambar', 'celeste', 'naranja', 'gris', o [r, g, b]. Verde es de uno y rojo es del otro, juegue quien juegue: el color de la facción acá no va.
 */
import * as THREE from 'three';
import { F } from '../../nucleo/datos.js';
import { TINTE } from '../fx/bandos.js';

const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, NUMERO = 21;                       // el grande de marcas.js: se lee de lejos
export const GRIS = TINTE.gris, COLORES = Object.fromEntries(Object.entries(TINTE).map(([k, h]) => [k, C(h)]));
const LETRA = 30, LIENZO = 48;                         // puntos de alto de un cartel, en una pantalla de 1080 · y en el dibujo del que sale
const color = (c, si = 'ambar') => (Array.isArray(c) ? c : COLORES[c] ?? COLORES[si]);

export class Piezas {
  constructor(marcas, P, mapa) { Object.assign(this, { m: marcas, P, mapa }); this.precios = new Map(); this.elegido = {}; this.alfa = 0; this.letras = new Map(); }
  /** Arranca un cuadro: lo que se tocaba y nadie vuelve a pedir, se va. */
  empieza(alfa) { this.alfa = alfa; this.precios.clear(); for (const L of this.letras.values()) { for (const s of L.hechos) s.visible = false; L.n = 0; } }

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
  abanico(x, z, giro, medio, r, { color: c, a = 0.9, grosor = 0.24, raya = 0 } = {}) {
    const v = color(c), n = Math.max(4, Math.ceil((medio * 2 * r) / 4)), en = (k) => { const w = giro - medio + (medio * 2 * k) / n; return [x + Math.sin(w) * r, z + Math.cos(w) * r]; }; let [px, pz] = en(0); this.m._tramo(x, z, px, pz, grosor, v, a, raya);
    for (let k = 1; k <= n; k++) { const [qx, qz] = en(k); this.m._tramo(px, pz, qx, qz, grosor, v, a, raya); px = qx; pz = qz; } this.m._tramo(px, pz, x, z, grosor, v, a, raya);
  }
  marca(x, z, r = 3, { color: c, a = 0.95 } = {}) { this.m._aro(x, z, r * 1.25, color(c), a, 1, r, 0, 0); }
  /** Aro cortado alrededor de algo que se mueve o no: el gris de lo que está quieto, tapado o mudo. */
  aro(i, { color: c = 'gris', a = 0.9 } = {}) { const P = this.P, [x, z] = this.donde(i); if (F.edif[P.tipo[i]]) this.m._marco(x, z, F.radio[P.tipo[i]] + 1.4, color(c), a, 0.8, 1.3); else this.m._ronda(x, z, F.radio[P.tipo[i]] + 1.1, 0.16, color(c), a, 1.1); }
  /** Dónde se está dibujando una unidad en este cuadro. */
  donde(i) { const P = this.P, a = this.alfa; return [P.px[i] + (P.x[i] - P.px[i]) * a, P.pz[i] + (P.z[i] - P.pz[i]) * a]; }
  /** De los pies al techo, en metros. */
  techo(i) { return (F.edif[this.P.tipo[i]] ? this.m.edificios?.alto?.(i) : this.m.unidades?.alto?.(i)) ?? 3; }
  numero(x, z, n, { color: c = 'claro', alto = 2, sube = 0, de } = {}) { const v = Math.max(0, Math.ceil(n)); if (de !== undefined) return this.cartel(x, z, `${v}/${de}`, { color: c, alto }); this.m._cartel(x, this.mapa.alto(x, z) + alto, z, v, String(v).length, 0, 0, color(c), 1, NUMERO, sube); }
  reloj(i, hasta, { color: c = 'ambar', parte = null } = {}) {
    const P = this.P, falta = hasta - P.t; if (falta <= 0) return; const [x, z] = this.donde(i), y = (F.edif[P.tipo[i]] ? this.mapa.alto(x, z) : this.m._pies(i, x, z)) + this.techo(i) + 0.6; if (parte != null) this.m._cartel(x, y, z, parte, parte, 4, 1, color(c), 1, 0, 1);
    const v = Math.ceil(falta); this.m._cartel(x, y, z, v, String(v).length, 0, 0, color(c), 1, NUMERO, parte != null ? 20 : 12);
  }
  /** Letras de un tamaño parejo en la pantalla, que ningún edificio tapa. Cada texto se dibuja una vez y se guarda. */
  cartel(x, z, texto, { color: c = 'claro', alto = 2, talla = 1 } = {}) {
    const v = color(c), t = String(texto).slice(0, 12), k = `${t}|${v}`; let L = this.letras.get(k); if (!L) this.letras.set(k, (L = { ...escribe(t, v), hechos: [], n: 0 }));
    const s = (L.hechos[L.n++] ??= this._letra(L)), cam = this.m.motor.camara, h = (2 * (LETRA + 10) * talla * Math.tan((cam.fov * Math.PI) / 360)) / 1080; s.visible = true; s.position.set(x, this.mapa.alto(x, z) + alto, z); s.scale.set(h * L.ancho, h, 1);
  }
  _letra(L) { const s = new THREE.Sprite(L.tinta); s.center.set(0.5, 0); s.renderOrder = 91; s.name = 'propio-cartel'; this.m.motor.escena.add(s); return s; }
  suelta() { for (const L of this.letras.values()) { for (const s of L.hechos) this.m.motor.escena.remove(s); L.tinta.map.dispose(); L.tinta.dispose(); } this.letras.clear(); }
  precio(clave, d) { this.precios.set(clave, d); }
}

/** Un texto con borde oscuro, en su dibujo: { tinta, ancho }, con el ancho en altos. */
function escribe(t, c) {
  const H = LIENZO + 16, x = document.createElement('canvas').getContext('2d'), letra = `700 condensed ${LIENZO}px "Saira", "Arial Narrow", "Liberation Sans Narrow", sans-serif`; x.font = letra; const W = Math.ceil(x.measureText(t).width) + 16; x.canvas.width = W; x.canvas.height = H;
  Object.assign(x, { font: letra, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: 9, strokeStyle: 'rgba(3,5,2,.88)', fillStyle: `#${new THREE.Color(...c).getHexString()}` }); x.strokeText(t, W / 2, H / 2 + 3); x.fillText(t, W / 2, H / 2 + 3);
  const map = new THREE.CanvasTexture(x.canvas); map.colorSpace = THREE.SRGBColorSpace; return { ancho: W / H, tinta: new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, fog: false }) };
}

/** De acá salen las de cada facción. Se arma una por bando que la juega, la maneje quien la maneje: lo que el otro tiene que ver sale de la suya. Mira `P` y no escribe nunca. */
export class Vista {
  /** `b`: de qué bando es · `yo`: el que mira (-1, nadie) · `piezas`: lo de arriba · `modelos`: los de los edificios · `edificios`: los dibujados, con `guia` para sus espejos y sus cargas, `oscuro` para los que se quedaron sin luz, `pieza` y `otro` para lo que les agrega o les cambia · `unidades`: ídem, con `baja` para los que se van con el arma baja, `apaga` para los que se quedaron sin luz y `sueltas` para los que se ven y no están · `fx`: el polvo, el humo, el vapor y las chispas (efectos.js); puede no haber · `sonido` · `terreno`, con `despeja(x, z, lado)` para sacar las plantas de donde pone algo; puede no haber. La que quiera menos sol en el campo deja en `nubla` cuánto, de 0 a 1; y la que ya señala a su manera a los que dejó mudos o quietos, en `senala` cuáles, y ésos no llevan el aro gris de todas. La que dibuja ella con sus piezas a una unidad que no tiene modelo de tropa deja en `dibuja` sus tipos (un Set, al crearse), y la caja gris no sale. */
  constructor(d) { Object.assign(this, d); }
  // y si tiende algo en el suelo (`P.pisos`), en `pisos` va el Set de los nombres (`que`) que pinta ella; lo que no esté ahí sale con un borde común
  /** En cada cuadro. `dt`: segundos de partida, cero en pausa. */
  actualiza(_alfa, _dt, _camara) {}
  /** En cada cuadro, antes que lo anterior: las piezas suyas que van en el dibujo de los edificios, con `this.edificios.pieza(…)` (vista/edificios.js). Los modelos salen de PROPIOS, en tools/edificios/xxx.mjs. */
  solidos(_alfa, _dt) {}
  /** Cada evento del núcleo, antes de que se borre. */
  evento(_e) {}
  /** La orden que se está apuntando y por qué no se puede ('' si se puede). Con null, se soltó. La que devuelve `true` ya pintó todo: el fantasma de fábrica no va. */
  fantasma(_o, _no) {}
  /** El edificio que el que juega está por ubicar: `{ tipo, x, z, no }`. Sólo en la suya. */
  obra(_o) {}
  /** Lo suyo en el radar, quince veces por segundo. `r.linea([[x, z], …], { color, raya })` y `r.punto(x, z, { color, r })`, en metros del campo (mando/radar.js). */
  radar(_r) {}
  suelta() {}
}
