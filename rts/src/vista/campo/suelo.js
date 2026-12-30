import * as THREE from 'three';
import { makeNoise, clamp01, smooth, lerp } from '../../../../shooter/src/battle/noise.js';
import { aRecto } from '../../nucleo/mapa.js';
import { SOL } from '../motor.js';
import { conPlaya } from './playa.js';                 // los dos, sólo para los mapas con agua
import { seVe } from './agua.js';

/**
 * El suelo. Tres texturas hechas al cargar:
 *   detalle  un cuadrado de 11 m que se repite, un tipo de suelo por canal (pasto, tierra, grava, rastrojo), con el sol ya horneado;
 *   mezcla   qué hay en cada lugar del campo (tierra, camino, grava, sembrado);
 *   tinte    el color del pasto a lo grande, la hojarasca y la sombra de contacto.
 * Los bordes entre un suelo y otro los decide el detalle, así salen dentados y nítidos aunque la mezcla sea gruesa.
 *
 * Es lo que más puntos pinta, y por eso lo que más se cuida:
 *   - mezcla y tinte son tan gruesos como la grilla: van en los vértices y por punto quedan dos lecturas, el detalle y un canal suelto para el tamaño grande;
 *   - cada sector va en dos dibujos, `llano` (pasto y tierra, casi todo) y `lleno` (donde hay camino, sembrado, grava, sal o borde). Dan lo mismo: el llano sólo se saltea lo que ahí vale cero;
 *   - se dibuja después de todo lo opaco: lo que tapan edificios, árboles y tropa no se pinta.
 */
const TRAMO = 105;                                      // lado de cada sector
export const LADO = 11;                                 // metros que cubre el detalle

/** Ruido que cierra sobre sí mismo cada `n` celdas. */
function ruidoCerrado(rnd, n) {
  const g = Float32Array.from({ length: n * n }, () => rnd());
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (p, r) => g[(((r % n) + n) % n) * n + (((p % n) + n) % n)]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
}

export function texturaDetalle(T = 1024) {
  const { rnd } = makeNoise(4177), esc = T / 1024, cv = document.createElement('canvas'); cv.width = cv.height = T;
  const c = cv.getContext('2d', { willReadFrequently: true });
  /** Dibuja con las repeticiones del otro lado del borde. */
  const cerrado = (x, y, r, fn) => { for (const a of x < r ? [0, T] : x > T - r ? [0, -T] : [0]) for (const b of y < r ? [0, T] : y > T - r ? [0, -T] : [0]) fn(x + a, y + b); };
  const lee = () => { const d = c.getImageData(0, 0, T, T).data, o = new Float32Array(T * T); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o; };
  const gris = (v, a = 1) => `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},${a})`;

  // pasto: matitas de hebras que salen del centro, sobre un fondo de hebras sueltas
  c.fillStyle = gris(0.3); c.fillRect(0, 0, T, T); c.lineCap = 'round';
  const hebra = (x, y, a, l, v, w) => cerrado(x, y, l + 4, (X, Y) => { c.strokeStyle = gris(v, 0.75); c.lineWidth = w; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.6, X + Math.cos(a + 0.35) * l, Y + Math.sin(a + 0.35) * l); c.stroke(); });
  for (let i = 0; i < 9000; i++) hebra(rnd() * T, rnd() * T, rnd() * 6.283, (6 + rnd() * 11) * esc, 0.22 + rnd() * 0.42, 1.6 * esc);
  const matas = Array.from({ length: 1500 }, () => [rnd() * T, rnd() * T, 5 + rnd() ** 3 * 17]);
  for (const [x, y, r] of matas) { const n = Math.round(7 + r * 0.9); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = rnd() * r * 0.35; hebra(x + Math.cos(a) * q * esc, y + Math.sin(a) * q * esc, a, r * (0.35 + rnd() * 0.75) * esc, 0.42 + rnd() * 0.5, 1.7 * esc); } }
  const pasto = lee();

  // grava: cantos rodados de todos los tamaños
  c.fillStyle = gris(0.16); c.fillRect(0, 0, T, T);
  for (let i = 0; i < 6400; i++) {
    const r = (3 + (1 - i / 6400) ** 3 * 19 * rnd() + rnd() * 3) * esc, x = rnd() * T, y = rnd() * T, v = 0.42 + rnd() * 0.45, a = rnd() * 3.14, k = 0.62 + rnd() * 0.38;
    cerrado(x, y, r + 2, (X, Y) => { for (const [e, q] of [[1, 0.35], [0.86, 0.78], [0.5, 1]]) { c.fillStyle = gris(v * q); c.beginPath(); c.ellipse(X, Y, r * e, r * e * k, a, 0, 7); c.fill(); } });
  }
  const grava = lee();

  // rastrojo: surcos a lo largo con cañas cortadas
  c.fillStyle = gris(0.3); c.fillRect(0, 0, T, T); const surcos = 18;
  for (let i = 0; i < 9000; i++) { const s = Math.floor(rnd() * surcos), x = ((s + 0.5 + (rnd() - 0.5) * 0.62) * T) / surcos, y = rnd() * T; hebra(x, y, rnd() * 6.283, (4 + rnd() * 10) * esc, 0.4 + rnd() * 0.55, 1.8 * esc); }
  const rastrojo = lee();

  // tierra: terrones, grietas y piedritas
  const r8 = ruidoCerrado(rnd, 8), r23 = ruidoCerrado(rnd, 23), r64 = ruidoCerrado(rnd, 64), r190 = ruidoCerrado(rnd, 190), tierra = new Float32Array(T * T);
  c.fillStyle = gris(0); c.fillRect(0, 0, T, T);
  for (let i = 0; i < 900; i++) { const x = rnd() * T, y = rnd() * T, r = (1.5 + rnd() ** 3 * 6) * esc; cerrado(x, y, r + 1, (X, Y) => { c.fillStyle = gris(0.5 + rnd() * 0.5); c.beginPath(); c.ellipse(X, Y, r, r * 0.75, rnd() * 3, 0, 7); c.fill(); }); }
  const pied = lee();
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const u = i / T, v = j / T, k = j * T + i; tierra[k] = 0.18 * r8(u * 8, v * 8) + 0.3 * r23(u * 23, v * 23) + 0.26 * r64(u * 64, v * 64) + 0.26 * r190(u * 190, v * 190) + pied[k] * 0.35; }

  // hornea: relieve contra el sol + color propio, y la media queda en 0,5
  const out = new Uint8Array(T * T * 4), sx = SOL.x / SOL.y, sz = SOL.z / SOL.y;
  [[pasto, 5.2, 0.85], [tierra, 5.5, 0.5], [grava, 4.2, 0.75], [rastrojo, 4, 0.75]].forEach(([h, relieve, propio], q) => {
    const v = new Float32Array(T * T); let s = 0, s2 = 0;
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      const k = j * T + i, dx = h[j * T + ((i + 2) % T)] - h[j * T + ((i + T - 2) % T)], dz = h[((j + 2) % T) * T + i] - h[((j + T - 2) % T) * T + i];
      const luz = Math.max(0, 1 - (dx * sx + dz * sz) * relieve * 0.25) / Math.sqrt(1 + (dx * dx + dz * dz) * relieve * relieve * 0.06); v[k] = luz * (1 - propio + propio * 2 * h[k]); s += v[k];
    }
    s /= T * T; for (const x of v) s2 += (x - s) ** 2; s2 = Math.sqrt(s2 / (T * T));
    for (let k = 0; k < T * T; k++) out[k * 4 + q] = 255 * clamp01(0.5 + ((v[k] - s) / s2) * (q ? 0.17 : 0.2));
  });
  const t = new THREE.DataTexture(out, T, T, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/**
 * El canal de la tierra del detalle, solo y a 512: es lo que se lee a lo grande para romper la repetición. Son 8 cm por punto, lo que mide un píxel mirando de lejos: no hace falta la
 * pirámide de tamaños y sale en una lectura de las simples. Al achicarlo pierde contraste; se le devuelve para que los bordes queden igual de comidos.
 */
function texturaGruesa(det) {
  const { data, width: T } = det.image, n = 512, k = T / n, v = new Float32Array(n * n), d = new Uint8Array(n * n); let s0 = 0, s1 = 0;
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const x = data[(j * T + i) * 4 + 1] - 127.5; s0 += x * x; v[Math.floor(j / k) * n + Math.floor(i / k)] += x / (k * k); }
  for (const x of v) s1 += x * x; const g = Math.sqrt(s0 / (T * T) / (s1 / (n * n))); for (let q = 0; q < d.length; q++) d[q] = Math.min(255, Math.max(0, 128 + v[q] * g));
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** Distancia al centro de un trigal contada de modo que sus bordes sean casi rectos: la parcela es un cuadrado de puntas redondas, apenas girado. */
export const enTrigal = (c, x, z) => { const g = c.x < 0 ? 0.14 : -0.14, s = Math.sin(g), q = Math.cos(g), a = (x - c.x) * q - (z - c.z) * s, b = (x - c.x) * s + (z - c.z) * q; return (a ** 4 + b ** 4) ** 0.25; };

const datos = (d, n) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

/** Qué hay en cada lugar. Canales: tierra pelada · camino (1 en el eje, 2/3 en el borde) · grava · sembrado. */
function texturaMezcla(mapa, n) {
  const B = mapa.borde, paso = (B * 2) / n, d = new Uint8Array(n * n * 4), N = makeNoise(771 + mapa.semilla), I = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + B) / paso))), P = (i) => -B + (i + 0.5) * paso;
  const zona = (x0, x1, z0, z1, fn) => { for (let j = I(z0); j <= I(z1); j++) for (let i = I(x0); i <= I(x1); i++) fn((j * n + i) * 4, P(i), P(j)); };
  const pon = (k, v) => { v = v * 255; if (v > d[k]) d[k] = v; };
  const tramo = (L, r, fn) => { for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz || 1; zona(Math.min(a.x, b.x) - r, Math.max(a.x, b.x) + r, Math.min(a.z, b.z) - r, Math.max(a.z, b.z) + r, (i, x, z) => { const t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / q), e = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (e < r) fn(i, e, x, z); }); } };

  zona(-B, B, -B, B, (k, x, z) => {
    const m = N.fbm(x * 0.028, z * 0.028, 4) + N.n2(x * 0.16, z * 0.16) * 0.09, p = Math.abs(x) < 70 || mapa.agua ? mapa.pendiente(x, z, 1.2) : 0;    // barrancas hay sólo en el medio
    // peladares, y la tierra que asoma en ellas
    let t = smooth(0.1, 0.5, m) * 0.68 + smooth(0.3, 0.62, p) * 0.85;
    for (const b of mapa.bases) { const q = Math.hypot(x - b.x, (z - b.z) / 1.1); if (q < 90) t += (0.72 + m * 0.9) * (1 - smooth(20, 72, q)); }
    d[k] = 255 * clamp01(t);
  });
  for (const c of mapa.caminos) { const w = c.ancho / 2; tramo(c, w * 3, (k, e) => pon(k + 1, 1 - e / (w * 3))); }
  tramo(mapa.arroyo, 13, (k, e, x, z) => pon(k + 2, smooth(-157, -186, z + N.n2(x * 0.13, z * 0.13) * 16) * (1 - smooth(4, 10.5, e + N.n2(x * 0.11, z * 0.11) * 3))));
  tramo(mapa.vias, 9, (k, e, x, z) => pon(k + 2, 0.95 * (1 - smooth(2.6, 6, e + N.n2(x * 0.2, z * 0.2) * 1.4))));
  // rastrojo viejo: a medio tapar por el pasto, para que no se confunda con un trigal
  for (const t of mapa.trigo) { const r = Math.hypot(t.ancho, t.largo) / 2 + 12; zona(t.x - r, t.x + r, t.z - r, t.z + r, (k, x, z) => { const lado = Math.sign(t.x) || 1; const e = Math.min(aRecto(t, x, z), aRecto({ ...t, x: t.x + lado * 7, ancho: t.ancho + 2 }, x, z)); pon(k + 3, (0.43 + N.n2(x * 0.09, z * 0.09) * 0.2) * (1 - smooth(-1.5, 1.8, e + N.n2(x * 0.2, z * 0.2) * 1.2))); }); }
  // lo que queda cuando el campo se gasta: el rastrojo recién cortado, la tierra removida, el pedregullo
  for (const c of mapa.campos) zona(c.x - c.r - 8, c.x + c.r + 8, c.z - c.r - 8, c.z + c.r + 8, (k, x, z) => {
    if (c.clase === 'trigal') return pon(k + 3, 1 - smooth(-0.6, 0.9, enTrigal(c, x, z) - c.r)); const e = Math.hypot(x - c.x, z - c.z) + N.n2(x * 0.14, z * 0.14) * 3;
    pon(k, 0.95 * (1 - smooth(c.r - 1, c.r + 6, e))); if (c.clase === 'ruinas') pon(k + 2, 0.75 * (1 - smooth(c.r - 3, c.r + 3, e)));
  });
  for (const c of mapa.casas) { if (c.tipo === 'vagon' || c.tipo === 'tolva' || c.tipo === 'cisterna' || c.tipo === 'locomotora') continue; const r = Math.hypot(c.ancho, c.largo) / 2 + 8; zona(c.x - r, c.x + r, c.z - r, c.z + r, (k, x, z) => pon(k, 0.92 * (1 - smooth(0, 6.5, aRecto(c, x, z) + N.n2(x * 0.13, z * 0.13) * 3)))); }
  return datos(d, n);
}

const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const VERDE = col(0x5c6b39), SECO = col(0x868451), OCRE = col(0x7b6c49), OSCURO = col(0x445130), HOJA = col(0x7a5a38), SAL = [0.86, 0.86, 0.82];

/** Color grande del pasto (rgb, en raíz para no perder los oscuros) y sombra de contacto (a). */
function texturaTinte(mapa, n, hojas) {
  const B = mapa.borde, paso = (B * 2) / n, d = new Float32Array(n * n * 4), N = makeNoise(1913 + mapa.semilla);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -B + (i + 0.5) * paso, z = -B + (j + 0.5) * paso, k = (j * n + i) * 4;
    const a = N.fbm(x * 0.0085, z * 0.0085, 4) * 1.5 + 0.5, b = N.fbm(x * 0.033 + 50, z * 0.033, 4) * 1.25 + 0.5, h = clamp01((mapa.alto(x, z) - 5) / 9);
    const s = clamp01(a * 0.85 + (b - 0.5) * 0.75 + h * 0.3 - 0.08), o = smooth(0.62, 0.86, b) * 0.7, v = smooth(0.6, 0.2, b) * smooth(0.55, 0.2, a);
    for (let q = 0; q < 3; q++) { let c = lerp(VERDE[q], SECO[q], s); c = lerp(c, OCRE[q], o * s); c = lerp(c, OSCURO[q], v * 0.8); d[k + q] = c * (0.8 + 0.4 * b); }
    d[k + 3] = 1;
  }
  const I = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + B) / paso)));
  const mancha = (x, z, r, fn) => { for (let j = I(z - r); j <= I(z + r); j++) for (let i = I(x - r); i <= I(x + r); i++) { const px = -B + (i + 0.5) * paso, pz = -B + (j + 0.5) * paso, e = Math.hypot(px - x, pz - z) / r; if (e < 1) fn((j * n + i) * 4, 1 - e, px, pz); } };
  // hojarasca del color de cada árbol, y la copa que le quita cielo al suelo
  for (const { x, z, r, color } of hojas) mancha(x, z, r * 2.1, (k, e, px, pz) => { const q = clamp01(e * 1.25) * (0.55 + N.n2(px * 0.4, pz * 0.4) * 0.5); if (color) for (let c = 0; c < 3; c++) d[k + c] = lerp(d[k + c], color[c] * 0.36 + HOJA[c] * 0.5, q * 0.55); d[k + 3] = Math.min(d[k + 3], 1 - 0.42 * smooth(0.35, 0.95, e)); });
  // costra de sal alrededor de cada veta, y el salar entero donde muere el arroyo. En el sombreador, lo que tira a blanco es sal
  const sal = (x, z, a, b, corte) => mancha(x, z, Math.max(a, b) * 1.5, (k, e, px, pz) => { const q = Math.hypot((px - x) / a, (pz - z) / b) + N.fbm(px * 0.09 + 40, pz * 0.09, 4) * corte, m = 1 - smooth(0.8, 1.1, q); if (m > 0) for (let c = 0; c < 3; c++) d[k + c] = lerp(d[k + c], SAL[c], m); });
  for (const c of mapa.campos) if (c.clase === 'veta') sal(c.x, c.z, c.r + 3.5, c.r + 2.5, 0.7); if (mapa.arroyo.length) { const p = mapa.pueblos[2]; sal(p.x, p.z + 25, 36, 15, 0.75); sal(p.x - 6, p.z - 32, 25, 13, 0.9); }
  for (const r of mapa.rocas) if (r.esc > 0.6) mancha(r.x, r.z, r.esc * 1.9, (k, e) => { d[k + 3] = Math.min(d[k + 3], 1 - 0.5 * smooth(0.1, 0.6, e)); });
  for (const c of mapa.casas) { const r = Math.hypot(c.ancho, c.largo) / 2 + 3; mancha(c.x, c.z, r, (k, e, px, pz) => { d[k + 3] = Math.min(d[k + 3], 1 - 0.5 * (1 - smooth(-1, 2.6, aRecto(c, px, pz)))); }); }
  const u = new Uint8Array(n * n * 4); for (let k = 0; k < u.length; k++) u[k] = 255 * (k % 4 === 3 ? d[k] : Math.sqrt(clamp01(d[k])));
  return datos(u, n);
}

/** Sombras de nubes: manchas grandes que cruzan el campo despacio. Se leen por vértice, así no cuestan nada. */
export const NUBES = `
uniform sampler2D tNubes; uniform float uT; varying float vNube;
float nube( vec2 p ) { return mix( .66, 1., smoothstep( .36, .56, textureLod( tNubes, p / 430. + vec2( uT * .0052, uT * .0021 ), 0. ).r ) ); }`;
export function texturaNubes() {
  const n = 64, { rnd } = makeNoise(63), a = ruidoCerrado(rnd, 4), b = ruidoCerrado(rnd, 9), d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n; d.fill(255 * (a(u * 4, v * 4) * 0.68 + b(u * 9, v * 9) * 0.32), (j * n + i) * 4, (j * n + i) * 4 + 4); }
  const t = datos(d, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** `clase`: LLANO, LLENO o LEJOS. El marco de afuera (LEJOS) tiene la grilla cuatro veces más abierta y lee las texturas por punto. */
function material(U, clase) {
  const m = new THREE.MeshLambertMaterial(); m.defines = { [clase]: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vP; varying float vMancha; ${NUBES}
#ifndef LEJOS
attribute vec4 aTi, aMz; varying vec4 vTi, vMz;
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position.xz; vNube = nube( vP );
#ifndef LLANO
vMancha = textureLod( tNubes, vP / 61., 0. ).r;
#endif
#ifndef LEJOS
vTi = aTi; vMz = aMz;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vP; varying float vNube, vMancha; uniform sampler2D tDetalle, tGruesa; uniform vec2 uCampo;
#ifdef LEJOS
uniform sampler2D tMezcla, tTinte;
#else
varying vec4 vTi, vMz;
#endif`)
      .replace('#include <color_fragment>', `
{
#ifdef LEJOS
  vec2 g = vP / ( uCampo.y * 2. ) + .5; vec4 mz = texture2D( tMezcla, g ), ti = texture2D( tTinte, g );
#else
  vec4 mz = vMz, ti = vTi;
#endif
  vec3 pasto = ti.rgb * ti.rgb;
#ifndef LLANO
  // ningún pasto tiene tanto azul: ahí hay sal, y el pasto de la orilla va reseco
  float ms = clamp( ( ti.b - .36 ) * 2., 0., 1. ); pasto = mix( pasto, vec3( .19, .165, .09 ), smoothstep( 0., .4, ms ) );
#endif
  // el mismo detalle a dos tamaños y girado: la repetición no se llega a leer
  vec4 d = texture2D( tDetalle, vP / ${LADO.toFixed(1)} ); float e = texture2D( tGruesa, mat2( .803, .596, -.596, .803 ) * vP / 41.3 ).r - .5;
  vec4 q = clamp( d + e * .7, 0., 1. );
  vec3 c = pasto * mix( vec3( .4, .46, .42 ), vec3( 1.62, 1.54, 1.36 ), q.r );
  // tierra: entra por los huecos del pasto
  float w = smoothstep( -.16, .24, mz.r + e * .9 - .2 - q.r * .62 );
  vec3 tierra = mix( vec3( .122, .094, .068 ), vec3( .285, .228, .168 ), q.g );
  c = mix( c, tierra, w * .86 );
#ifndef LLANO
  // sembrado: rastrojo dorado en surcos
  float s = smoothstep( -.12, .12, mz.a - .3 - q.r * .4 );
  c = mix( c, mix( vec3( .2, .13, .055 ), vec3( .56, .4, .165 ), q.a ), s );
  // sal: costra blanca y cuarteada
  float sal = smoothstep( -.1, .1, ms - .62 + ( q.g - .5 ) * .45 + e * .5 );
  c = mix( c, mix( vec3( .3, .285, .25 ), vec3( .8, .79, .74 ), smoothstep( .2, .62, q.g ) ), sal * .92 );
  // camino: polvo claro, dos huellas hundidas y el lomo del medio con algo de pasto
  float t = ( 1. - mz.g ) * 3. + e * .5, k = 1. - smoothstep( .78, 1.22, t + ( q.r - .5 ) * .7 ), hu = ( t - .47 ) * 5.2;
  vec3 polvo = mix( vec3( .19, .148, .108 ), vec3( .4, .32, .235 ), q.g ) * ( 1. - exp( -hu * hu ) * .3 );
  polvo = mix( polvo, c, ( 1. - smoothstep( .06, .26, t ) ) * .5 * smoothstep( .35, .7, q.r ) );
  c = mix( c, polvo, k * .92 );
  // grava
  float r = smoothstep( -.1, .14, mz.b + e * .5 - .24 - q.r * .5 ), hondo = smoothstep( .72, 1., mz.b );
  vec3 piedras = mix( vec3( .08, .07, .057 ), vec3( .45, .4, .33 ), q.b ), arena = mix( vec3( .23, .185, .13 ), vec3( .46, .385, .285 ), q.g );
  // bancos de arena de un lado, lo húmedo y algún charco del otro
  float man = vMancha + e * .35, seco = step( vP.y, 0. ), charco = smoothstep( .6, .63, man ) * hondo * seco;
  piedras = mix( piedras * mix( 1.08, .7, hondo * smoothstep( .4, .6, man ) ), arena, smoothstep( .47, .36, man ) * .85 * seco );
  c = mix( c, mix( piedras, vec3( .045, .066, .072 ) + q.b * q.b * .05, charco * .9 ), r );
  // fuera de lo que se juega se apaga
  float f = smoothstep( -1., 15., max( abs( vP.x ), abs( vP.y ) ) - uCampo.x + e * 9. );
  c = mix( c, mix( c, vec3( dot( c, vec3( .3, .5, .2 ) ) ), .4 ) * vec3( .5, .52, .55 ), f );
#endif
  diffuseColor.rgb = c * ti.a;
}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube;'); if (U.uMar) conPlaya(sh);
  };
  m.customProgramCacheKey = () => 'rts-suelo-' + clase + (U.uMar ? '-mar' : '');
  return m;
}
/** ¿Alcanza el dibujo llano en un punto con esta mezcla y este tinte (0 a 255)? Los topes salen de las cuentas de arriba con el ruido en su peor valor: camino < 0,39, grava < 0,06, sembrado < 0,17 y azul del pasto hasta 0,36. */
const esLlano = (mz, ti, k) => mz[k + 1] < 99 && mz[k + 2] < 15 && mz[k + 3] < 43 && ti[k + 2] < 92;

export class Suelo {
  constructor(motor, mapa, { hojas = [] } = {}) {
    const q = motor.opciones, an = Math.min(q.aniso, motor.renderer.capabilities.getMaxAnisotropy());
    this.motor = motor; this.mapa = mapa; this.alto = mapa.fondo ?? mapa.alto; this.medio = mapa.medio; this.grupo = new THREE.Group(); this.grupo.name = 'suelo'; this.piezas = [];
    const det = texturaDetalle(motor.nivel === 'baja' ? 512 : 1024); det.anisotropy = an;
    this.U = { tDetalle: { value: det }, tGruesa: { value: texturaGruesa(det) }, tNubes: { value: texturaNubes() }, uT: motor.U.uT, tMezcla: { value: texturaMezcla(mapa, q.mezcla) }, tTinte: { value: texturaTinte(mapa, 512, hojas) }, uCampo: { value: new THREE.Vector2(mapa.medio, mapa.borde) }, ...(mapa.agua ? { uMar: { value: mapa.agua.nivel } } : {}) };
    this.mats = { llano: material(this.U, 'LLANO'), lleno: material(this.U, 'LLENO'), lejos: material(this.U, 'LEJOS') };
    const { fino, grueso } = mapa.grillas, k = Math.round(TRAMO / fino.paso), n = Math.round((fino.medio * 2) / TRAMO);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this._pieza(fino, i * k, j * k, k, k, true);
    // el marco: cuatro lados y cuatro esquinas de la grilla gruesa
    const a = Math.round((mapa.borde - mapa.medio) / grueso.paso), b = grueso.n - 1 - a * 2;
    for (const [i, j, w, h] of [[0, 0, a, a], [a, 0, b, a], [a + b, 0, a, a], [0, a, a, b], [a + b, a, a, b], [0, a + b, a, a], [a, a + b, b, a], [a + b, a + b, a, a]]) this._pieza(grueso, i, j, w, h, false);
    motor.escena.add(this.grupo);
  }

  /** Los cuadraditos de una pieza que cumplen `sirve(a, b, c, d)`, por número de vértice. */
  _indice(w, h, sirve) {
    const o = [], m = w + 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1; if (!sirve || sirve(a, b, c, d)) o.push(a, c, b, b, c, d); }
    return new THREE.BufferAttribute((w + 1) * (h + 1) > 65535 ? Uint32Array.from(o) : Uint16Array.from(o), 1);
  }

  /** Mezcla o tinte en un punto, como los leería la placa: entre los cuatro vecinos. */
  _lee(tex, x, z, sale, k) {
    const { data: D, width: n } = tex.image, B = this.U.uCampo.value.y, u = Math.min(n - 1, Math.max(0, ((x + B) / (B * 2)) * n - 0.5)), v = Math.min(n - 1, Math.max(0, ((z + B) / (B * 2)) * n - 0.5)), i = Math.min(n - 2, u | 0), j = Math.min(n - 2, v | 0), a = u - i, b = v - j;
    for (let q = 0, o = (j * n + i) * 4; q < 4; q++, o++) sale[k + q] = Math.round((D[o] * (1 - a) + D[o + 4] * a) * (1 - b) + (D[o + n * 4] * (1 - a) + D[o + n * 4 + 4] * a) * b);
  }

  _pieza(G, i0, j0, w, h, fina) {
    const V = (w + 1) * (h + 1), pos = new Float32Array(V * 3), nor = new Int8Array(V * 4), mz = new Uint8Array(V * 4), ti = new Uint8Array(V * 4), H = G.h, n = G.n, at = (i, j) => H[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))], llano = new Uint8Array(V);
    let y0 = 1e9, y1 = -1e9, v = 0;
    for (let j = j0; j <= j0 + h; j++) for (let i = i0; i <= i0 + w; i++, v++) {
      const x = i * G.paso - G.medio, z = j * G.paso - G.medio, y = at(i, j); let dx = (at(i + 1, j) - at(i - 1, j)) / (2 * G.paso), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * G.paso);
      // en la costura de las dos grillas, la misma cuenta de los dos lados: si no, se ve una raya de luz
      if (Math.abs(Math.max(Math.abs(x), Math.abs(z)) - this.medio) < 1) { dx = (this.alto(x + 6, z) - this.alto(x - 6, z)) / 12; dz = (this.alto(x, z + 6) - this.alto(x, z - 6)) / 12; }
      const L = 127 / Math.hypot(dx, 1, dz); pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 4] = -dx * L; nor[v * 4 + 1] = L; nor[v * 4 + 2] = -dz * L; y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (fina) { this._lee(this.U.tMezcla.value, x, z, mz, v * 4); this._lee(this.U.tTinte.value, x, z, ti, v * 4); llano[v] = esLlano(mz, ti, v * 4) && Math.max(Math.abs(x), Math.abs(z)) < this.medio - 6 ? 1 : 0; }
    }
    const A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true) }; if (fina) { A.aMz = new THREE.BufferAttribute(mz, 4, true); A.aTi = new THREE.BufferAttribute(ti, 4, true); }
    const x0 = i0 * G.paso - G.medio, z0 = j0 * G.paso - G.medio, x1 = x0 + w * G.paso, z1 = z0 + h * G.paso, caja = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), todo = (a, b, c, d) => llano[a] && llano[b] && llano[c] && llano[d], mar = this.mapa.agua, ve = (f) => (mar ? (...q) => f(...q) && q.some((v) => seVe(this.mapa, pos[v * 3 + 1])) : f), p = { x0, x1, z0, z1, m: [] };
    for (const [mat, sirve] of fina ? [['llano', ve(todo)], ['lleno', ve((...q) => !todo(...q))]] : [['lejos', mar ? ve(() => true) : null]]) {
      const g = new THREE.BufferGeometry(), I = this._indice(w, h, sirve); if (!I.count) continue; for (const k in A) g.setAttribute(k, A[k]); g.setIndex(I); g.boundingBox = caja; g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, this.mats[mat]); m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'suelo'; m.renderOrder = 1; m.castShadow = fina && ((x0 < 40 && x1 > -40 && Math.abs(z0 + z1) > 100) || (!!mar && y1 - Math.max(y0, mar.nivel) > 5.5)); this.grupo.add(m); p.m.push(m);
    }
    this.piezas.push(p);
  }

  /** `toca(x0, x1, z0, z1)` dice si un rectángulo entra en lo que se ve. */
  actualiza(toca) { for (const p of this.piezas) { const v = toca(p.x0, p.x1, p.z0, p.z1); for (const m of p.m) m.visible = v; } }
}
