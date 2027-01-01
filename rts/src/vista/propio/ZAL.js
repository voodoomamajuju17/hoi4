/**
 * Albión en el campo. Lo ven los dos, y se lee sin cartel:
 *   el que viene     un martillo encima de cada obrero que corre a treparse, verde el propio y rojo el ajeno
 *   la máquina       arriba, cuántos hay y cuántos hacen falta («2/3»); y desde que no anda, el martillo, los segundos que tarda en romperse y humo por la tapa. A los obreros, parados en el techo y martillando, los dibuja vista/unidades.js
 *   la trinchera     tierra a los dos lados, tablas en el piso y la gente metida adentro. Mientras el Tejón la cava, crece atrás de él; queda igual para cualquiera, así que no lleva color
 * En el radar, las trincheras y las máquinas trabadas. Son dos dibujos más, los martillos y las trincheras: ni luces, ni modelos que bajar.
 */
import * as THREE from 'three';
import { Vista } from './piezas.js';
import { F } from '../../nucleo/datos.js';
import { HOJA, arribaDe, bastan, cavado, noSeTrepa, raya, rompen, van, zanjas } from '../../nucleo/propio/ZAL.js';
import { C } from '../fx/texturas.js';
import { az, HOLLIN, POLVO, R } from '../fx/paleta.js';

const { sin, cos, min, max, hypot, ceil } = Math, azar = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const MARTILLOS = 24, TAM = 30;                        // doce por bando, como mucho · puntos de pantalla
/* El corte de una trinchera, de lado a lado: [metros del medio, alto, qué es]. La tierra que sacaron queda a los lados, y el que está adentro asoma de la cintura para arriba */
const CORTE = [[-3.2, 0.03, 0], [-2.75, 0.5, 1], [-2.2, 0.82, 1], [-1.75, 0.7, 2], [-1.5, 0.05, 4], [0, 0.04, 3], [1.5, 0.05, 4], [1.75, 0.7, 2], [2.2, 0.82, 1], [2.75, 0.5, 1], [3.2, 0.03, 0]];
const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace), TIERRA = [rgb(0.3, 0.27, 0.17), rgb(0.41, 0.345, 0.235), rgb(0.3, 0.245, 0.165), rgb(0.12, 0.095, 0.065), rgb(0.07, 0.055, 0.04)], TABLA = rgb(0.45, 0.36, 0.245), BOLSA = rgb(0.6, 0.54, 0.4), PASO = 1.25, VUELTA = 9;

/** Suma a `g` ({ p, c, i }) una trinchera desde (x, z) hacia (ux, uz), de `d` metros. `H`: el alto del suelo. Siempre sale igual para el mismo arranque: la que crece no cambia lo que ya tenía. */
export function pala(g, H, x, z, ux, uz, d) {
  const n = max(1, ceil(d / PASO)), b0 = g.p.length / 3, s0 = x * 3.1 + z * 1.7, K = CORTE.length, pon = (a, w, y, c, v) => { const X = x + ux * a - uz * w, Z = z + uz * a + ux * w; g.p.push(X, H(X, Z) + y, Z); g.c.push(c.r * v, c.g * v, c.b * v); };
  const tuerce = (a) => { const t = (a / VUELTA + 0.25) % 1, q = Math.abs(t * 2 - 1) * 2 - 1; return max(-0.55, min(0.55, q * 1.25)); };     // en zigzag, como se cavan: un tiro no la barre entera
  for (let k = 0; k <= n; k++) { const a = min(d, k * PASO), punta = min(1, min(a, d - a) / 1.6 + 0.12); for (let j = 0; j < K; j++) { const [w, h, q] = CORTE[j], r = azar(s0 + k * 17 + j), alza = h > 0.2 ? h * punta * (0.75 + r * 0.5) : h; pon(a, w + tuerce(a) * (Math.abs(w) < 3 ? 1 : 0.7) + (h > 0.2 ? (r - 0.5) * 0.4 : (r - 0.5) * (Math.abs(w) > 3 ? 0.7 : 0.1)), alza + 0.02, TIERRA[q], 0.8 + azar(s0 + k * 5 + j * 3) * 0.4); } }
  for (let k = 0; k < n; k++) for (let j = 0; j < K - 1; j++) { const a = b0 + k * K + j; g.i.push(a, a + 1, a + K, a + 1, a + K + 1, a + K); }
  /* Una caja acostada: en el metro `a`, a `w` del medio, de `la` × `lw` y `alto`, sobre `y`, torcida `t` */
  const caja = (a, w, y, la, lw, alto, t, c, v) => { const b = g.p.length / 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [h, e] of [[0, 1], [alto, 0.8]]) for (const [i, j] of q) pon(a + i * la * e - j * lw * t, w + j * lw * e + i * la * t, y + h, c, v * (h ? 1 : 0.7)); g.i.push(b + 4, b + 6, b + 5, b + 4, b + 7, b + 6); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.i.push(b + i, b + 4 + i, b + j, b + j, b + 4 + i, b + 4 + j); } };
  for (let a = 0.8, k = 0; a < d - 0.5; a += 1.15, k++) { const r = azar(s0 + k * 7); caja(a + (r - 0.5) * 0.3, tuerce(a) + (r - 0.5) * 0.2, 0.05, 0.27, 1.05 + r * 0.2, 0.1, (azar(s0 + k * 3) - 0.5) * 0.36, TABLA, 0.75 + r * 0.45); }                       // las tablas del piso
  for (const l of [-1, 1]) for (let a = 1.1, k = 0; a < d - 0.8; a += 0.98, k++) { const r = azar(s0 + k * 11 + l * 5); if (r < 0.14) continue; caja(a, tuerce(a) + l * (1.98 + (r - 0.5) * 0.24), 0.6 + r * 0.12, 0.46, 0.25, 0.27, (azar(s0 + k * 13 + l) - 0.5) * 0.3, BOLSA, 0.78 + r * 0.36); }                              // y las bolsas, a los dos lados: tapa para cualquiera
  return g;
}
/** El martillo de los obreros, blanco con el borde oscuro: el color lo pone cada punto. */
function dibujo() {
  const x = document.createElement('canvas').getContext('2d'); x.canvas.width = x.canvas.height = 64; const m = new Path2D('M33 24V56M17 14h26l7 5.500-7 5.500H17z'); Object.assign(x, { lineJoin: 'round', lineCap: 'round', strokeStyle: 'rgba(3,5,2,.92)', lineWidth: 15 }); x.stroke(m); Object.assign(x, { strokeStyle: '#fff', fillStyle: '#fff', lineWidth: 7 }); x.stroke(m); x.fill(new Path2D('M17 14h26l7 5.500-7 5.500H17z'));
  const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default class Zapador extends Vista {
  constructor(d) { super(d); this.senala = new Set(); this.pisos = new Set(['zanja']); this.t = 0; this.son = new Map(); this.debe = 0; this.pala = 0; this.dice = ''; }
  get color() { return this.b === this.yo || (this.yo < 0 && !this.b) ? 'mio' : 'suyo'; }
  _suena(k, x, z) { this.sonido?.propio?.('ZAL', k, x, z); }
  /** Que quedó trabada y que se rompió lo oyen los dos. */
  evento(e) { if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b || e.bando !== max(0, this.yo)) return; const q = { arriba: 'traba', rota: 'rompe' }[e.clave]; if (q) this._suena(q, e.x, e.z); }

  /* ---------- las trincheras: un solo dibujo, que se arma de nuevo cuando cambia algo */
  solidos() {
    const P = this.P, X = P.propio[this.b], L = zanjas(P, this.b).map((q) => [q.x, q.z, q.x2, q.z2, hypot(q.x2 - q.x, q.z2 - q.z)]); for (const q of X.cavan ?? []) { const h = Math.floor(cavado(P, q) / 0.75) * 0.75; if (h > 1) L.push([q.x, q.z, q.x2, q.z2, h]); }
    const dice = L.map((q) => q.map((v) => v.toFixed(1)).join()).join(' '); if (dice === this.dice) return; this.dice = dice; const g = { p: [], c: [], i: [] }, H = this.piezas.mapa.alto; for (const [x, z, x2, z2, d] of L) { const l = hypot(x2 - x, z2 - z) || 1; pala(g, H, x, z, (x2 - x) / l, (z2 - z) / l, d); }
    if (!this.tierra) { this.tierra = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.tierra.name = 'trincheras'; this.tierra.receiveShadow = this.tierra.castShadow = true; this.tierra.matrixAutoUpdate = false; this.motor.escena.add(this.tierra); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); G.setIndex(g.i); if (g.p.length) { G.computeVertexNormals(); G.computeBoundingSphere(); } this.tierra.geometry.dispose(); this.tierra.geometry = G; this.tierra.visible = g.p.length > 0;
  }

  actualiza(_alfa, dt) {
    this.t += dt; const P = this.P, X = P.propio[this.b], p = this.piezas, V = van(P, this.b).filter((q) => P.vivo[q.i] && P.gen[q.i] === q.g), c = this.color, techos = []; this.senala.clear();
    const M = new Map(); for (const q of V) if (P.vivo[q.m] && P.gen[q.m] === q.gm) M.set(q.m, (M.get(q.m) ?? 0) + 1); this.debe = this.debe > 0.25 ? 0 : this.debe + dt;
    for (const m of M.keys()) {
      const n = arribaDe(P, this.b, m), hacen = bastan(P, m), [x, z] = p.donde(m); if (n > (this.son.get(m) ?? 0)) this._suena('sube', x, z); this.son.set(m, n);
      if (n >= hacen) { this.senala.add(m); const alto = p.techo(m) + 4.4; p.aro(m, { color: c }); p.numero(x, z, rompen(P, m, n), { color: c, alto }); techos.push([x, p.mapa.alto(x, z) + alto + 2.3, z]); if (!this.debe) this._humea(m, x, z); } else { p.marca(x, z, F.radio[P.tipo[m]] + 1.6, { color: c }); p.numero(x, z, n, { de: hacen, color: c, alto: p.techo(m) + 3.2 }); }
    }
    for (const m of this.son.keys()) if (!M.has(m)) this.son.delete(m); this._martillos(V, techos, c);
    for (const q of X.cavan ?? []) {
      if (q.e < 2) { if (this.b === max(0, this.yo) && P.vivo[q.i] && P.gen[q.i] === q.g) p.camino([[q.x, q.z], [q.x2, q.z2]], { ancho: HOJA.ancho, color: 'mio', a: 0.45 }); continue; }
      if (!P.vivo[q.i]) continue; this.senala.add(q.i); const [x, z] = p.donde(q.i); if (dt > 0) this._cava(x, z, (q.x2 - q.x) / q.d, (q.z2 - q.z) / q.d, dt); if (this.b === max(0, this.yo)) p.camino([[q.x, q.z], [q.x2, q.z2]], { ancho: HOJA.ancho, color: 'mio', a: 0.3 });
    }
  }
  /** Uno por cada obrero que corre, con un cabeceo; y uno solo arriba del número, golpeando, en la máquina que ya no anda. Se ven a través de todo, como los números. */
  _martillos(V, techos, c) {
    if (!this.puntos) { if (!V.length) return; const g = new THREE.BufferGeometry(), P3 = new THREE.BufferAttribute(new Float32Array(MARTILLOS * 3), 3); P3.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P3); this.puntos = new THREE.Points(g, new THREE.PointsMaterial({ map: dibujo(), size: TAM, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); Object.assign(this.puntos, { name: 'martillos', frustumCulled: false, renderOrder: 90, matrixAutoUpdate: false }); this.motor.escena.add(this.puntos); }
    const P = this.P, p = this.piezas, A = this.puntos.geometry.attributes.position, H = p.mapa.alto; let n = 0; for (const [x, y, z] of techos) if (n < MARTILLOS) A.setXYZ(n++, x, y + Math.abs(sin(this.t * 7)) * 0.7, z); for (const q of V) { if (n >= MARTILLOS || q.n) continue; const [x, z] = p.donde(q.i), y = this.unidades?.y?.[q.i] ?? H(x, z); A.setXYZ(n++, x, y + 3 + Math.abs(sin(this.t * 5 + q.i)) * 0.5, z); }
    this.puntos.visible = n > 0; this.puntos.geometry.setDrawRange(0, n); A.needsUpdate = n > 0; this.puntos.material.color.set(c === 'mio' ? 0x8dff6a : 0xff6a55);
  }
  _humea(m, x, z) { const fx = this.fx; if (!fx?.humo) return; const y = p3(this, m); if (!fx.enCuadro(x, y, z, 0.05)) return; fx.humo.pon(fx.t, x + az(-0.6, 0.6), y, z + az(-0.6, 0.6), az(-0.4, 0.4), az(1.4, 2.2), az(-0.4, 0.4), az(1, 1.6), 0.35, az(1.3, 1.9), 1.6, 1.2, C.humo + ((R() * C.humos) | 0), 0, HOLLIN, 0.5); }
  /** La tierra que la pala tira para los costados. */
  _cava(x, z, ux, uz, dt) {
    if ((this.pala -= dt) <= 0) { this.pala = 1.15; this._suena('pala', x, z); } const fx = this.fx; if (!fx?.humo || R() > dt * 9) return; const y = this.piezas.mapa.alto(x, z); if (!fx.enCuadro(x, y, z, 0.05)) return; const l = R() < 0.5 ? 1 : -1, X = x + ux * 2.4 - uz * l * 1.3, Z = z + uz * 2.4 + ux * l * 1.3;
    fx.humo.pon(fx.t, X, y + 0.4, Z, -uz * l * 2 + az(-0.4, 0.4), az(0.8, 1.8), ux * l * 2 + az(-0.4, 0.4), az(0.8, 1.3), 0.4, az(1.4, 2), 3, 0.3, C.polvo + ((R() * 2) | 0), 0, POLVO, 0.5); fx.pedazos?.pon(fx.t, X, y + 0.5, Z, -uz * l * az(1, 3), az(2, 4), ux * l * az(1, 3), 0.7, az(0.12, 0.24), 1.2, 0, [0.2, 0.14, 0.08]);
  }

  /** A qué se puede trepar, mientras se elige; y la trinchera como va a quedar, con la que se borraría en ámbar. */
  fantasma(o, no) {
    if (!o) return false; const P = this.P, p = this.piezas, b = this.b;
    if (o.v === 'trinchera') { const L = raya(o); if (hypot(L.x2 - L.x, L.z2 - L.z) < 1) return false; p.camino([[L.x, L.z], [L.x2, L.z2]], { ancho: HOJA.ancho, color: no ? 'suyo' : 'mio', lleno: true }); const Z = zanjas(P, b); if (Z.length >= HOJA.zanjas) p.camino([[Z[0].x, Z[0].z], [Z[0].x2, Z[0].z2]], { ancho: HOJA.ancho, color: 'ambar', a: 0.7 }); return true; }
    if (o.v !== 'trepar') return false; const L = []; for (let a = 0; a < P.cuantas[1 - b]; a++) { const m = P.lista[1 - b][a]; if (m !== o.blanco && !noSeTrepa(P, b, m)) L.push(m); } for (const m of L.sort((i, j) => hypot(P.x[i] - o.x, P.z[i] - o.z) - hypot(P.x[j] - o.x, P.z[j] - o.z)).slice(0, 12)) { const [x, z] = p.donde(m); p.marca(x, z, F.radio[P.tipo[m]] + 1.4, { color: 'ambar', a: 0.7 }); }
    if (o.blanco >= 0 && P.vivo[o.blanco]) p.aro(o.blanco, { color: no ? 'suyo' : 'mio' }); else p.circulo(o.x, o.z, 1.6, { color: 'suyo', grosor: 0.2 }); return true;
  }
  radar(r) { const P = this.P; for (const q of zanjas(P, this.b)) r.linea([[q.x, q.z], [q.x2, q.z2]], { color: this.color }); for (const m of this.senala) if (P.bando[m] !== this.b) r.punto(P.x[m], P.z[m], { color: 'ambar', r: 4 }); }
  suelta() { for (const o of [this.tierra, this.puntos]) if (o) { this.motor.escena.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } this.tierra = this.puntos = null; }
}
/** El alto del techo de una máquina, en el mundo. */
const p3 = (V, m) => (V.unidades?.y?.[m] ?? V.piezas.mapa.alto(V.P.x[m], V.P.z[m])) + V.piezas.techo(m) * 0.9;
