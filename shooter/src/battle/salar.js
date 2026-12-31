import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth, clamp01, lerp } from './noise.js';
import { azar } from './naturaleza.js';
import { Rig } from './modelos.js';
import { Taller, materiales } from './transportes.js';

/**
 * EL SALAR — el lago seco del Mirage, en el Mojave, donde se corre a la fortaleza en marcha. Todo se cuenta desde la fortaleza: ella está
 * quieta en el origen, mirando a -x, y lo que corre para atrás es el mundo (el piso, los yuyos, los postes, el polvo). Así la batalla dura
 * los kilómetros que haga falta sin salirse del mapa.
 *
 *   PISOS      altura del suelo        PORTON  el portón de popa: bisagra, alto, y cuánto baja la rampa
 *   SITIOS     dónde van las torretas  Salar   lo que se ve y se mueve; `avanza(metros)` corre el mundo
 */
const { PI, cos, sin } = Math, C = (h) => new THREE.Color(h);
export const PISO_SAL = 4;
export const PORTON = { x: 70.7, y: 6.05, medio: 5.4, hoja: 8.6, larga: 14.8, baja: Math.asin(6.05 / 14.8) };
/** Plataformas de tiro: [clase, x, alto, z, rumbo]. Las de los costados van sobre las orugas; las de popa cuidan el portón. */
export const SITIOS = [];
for (const s of [-1, 1]) { const y = s > 0 ? PI : 0; SITIOS.push(['aa', -37, 16.1, s * 30.6, y], ['mg', 0, 13.4, s * 30.2, y], ['aa', 37, 16.1, s * 30.6, y]); }
for (const s of [-1, 1]) SITIOS.push(['mg', 68, 17.6, s * 13.6, -PI / 2]);
const TRAMO = 160, TRAMOS = 6, LARGO = TRAMO * TRAMOS, ATRAS = 420, VUELTA = 240;

export const SALAR = {
  id: 'salar', name: 'Lago seco del Mirage', blurb: 'Sal, viento y una fortaleza que no frena.', salar: true,
  seed: 5150, half: 260, sea: null, hour: 16.75, suelo: 'sand', sol: { latitudeDeg: 34.6, dayOfYear: 288 },
  luz: { groundFill: 0.15, bounceFill: 0.2, skyFill: 0.9 }, weather: { cloudCoverage: 0.3, cloudDensity: 1.3, turbidity: 3.2, fogDensity: 0.9 },
  particles: null, wind: 1.3, mini: [196, 186, 164],
  palette: { a: C(0xa8957a), b: C(0x97856a), dirt: C(0xa8987e), rock: C(0x7a5f4c), beach: C(0xb5a88e), path: C(0xa09076), snow: C(0xe6ebef) },
  pasto: { dens: 0, a: C(0xb8a268), b: C(0x7d7342) }, flora: { arboles: [], matas: 0, caidos: false }, paths: [],
  height(x, z, N) {
    const m = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z); if (m < 268) return PISO_SAL;
    const lejos = smooth(560, 1040, r), sierra = N.ridge(x * 0.0023 + 3, z * 0.0023) * 210 + N.ridge(x * 0.0061 + 9, z * 0.0061) * 46 + N.fbm(x * 0.02, z * 0.02, 3) * 10;
    return PISO_SAL - 2.5 * smooth(268, 330, m) + sierra * lejos * (0.55 + 0.45 * smooth(-0.3, 0.5, N.fbm(x * 0.0017 + 4, z * 0.0017, 2)));
  },
  bases: { oeste: { x: 215, z: 0, yaw: PI / 2 }, este: { x: -150, z: 0, yaw: PI / 2 } }, flags: [],
  build(K) {
    // por donde pisa no se puede pasar; por abajo, entre las orugas, sí
    for (const x of [-37.3, 37.3]) for (const z of [-23, 23]) K.nav.push({ x, z, hx: 22.6, hz: 7.6, yaw: 0, y0: PISO_SAL, y1: PISO_SAL + 15 });
  },
};

/* ------------------------------------------------------------------- piso */

/** La costra de sal: polígonos con el borde levantado. Se repite cada 16 m; las manchas grandes, cada 240. */
function sal() {
  const n = 1024, q = 8, r = azar(77), P = []; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) P.push([i + 0.12 + r() * 0.76, j + 0.12 + r() * 0.76, r()]);
  const G = Array.from({ length: 4096 }, () => r()), val = (x, y, m) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, s) => G[(((s + m) % m) * m + ((p + m) % m)) & 4095]; return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); };
  const H = new Float32Array(n * n), A = new Uint8Array(n * n * 4), N = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const w1 = val((x / n) * 32, (y / n) * 32, 32) - 0.5, w2 = val((x / n) * 32 + 7, (y / n) * 32 + 3, 32) - 0.5, u = (x / n) * q + w1 * 0.16, v = (y / n) * q + w2 * 0.16, ci = Math.floor(u), cj = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const I = ((ci + i) % q + q) % q, J = ((cj + j) % q + q) % q, p = P[J * q + I], dx = p[0] - I + ci + i - u, dy = p[1] - J + cj + j - v, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = p[2]; } else if (d < b) b = d; }
    const e = Math.sqrt(b) - Math.sqrt(a), f1 = val((x / n) * 64, (y / n) * 64, 64), f2 = G[(x * 7 + y * 131 + ((x * y) >> 3)) & 4095], cresta = smooth(0.13, 0.015, e) * (0.55 + 0.45 * f1);
    H[y * n + x] = cresta * 0.9 + f1 * 0.22 + f2 * 0.05 + smooth(0.5, 0.1, e) * 0.12;
    const k = 0.5 + (id - 0.5) * 0.07 + (f1 - 0.5) * 0.09 + (f2 - 0.5) * 0.05 + cresta * 0.2, o = (y * n + x) * 4; A[o] = clamp01(k * 1.12) * 255; A[o + 1] = clamp01(k * 1.06) * 255; A[o + 2] = clamp01(k * (0.94 + cresta * 0.08)) * 255; A[o + 3] = 255;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = (i, j) => H[((y + j + n) % n) * n + ((x + i + n) % n)], dx = (h(1, 0) - h(-1, 0)) * 1.7, dy = (h(0, 1) - h(0, -1)) * 1.7, L = Math.hypot(dx, dy, 1), o = (y * n + x) * 4; N[o] = (-dx / L * 0.5 + 0.5) * 255; N[o + 1] = (-dy / L * 0.5 + 0.5) * 255; N[o + 2] = (1 / L * 0.5 + 0.5) * 255; N[o + 3] = 255; }
  const m = 256, B = new Uint8Array(m * m * 4), fb = (x, y) => val(x * 4, y * 4, 4) * 0.5 + val(x * 8 + 3, y * 8, 8) * 0.28 + val(x * 16, y * 16 + 5, 16) * 0.14 + val(x * 32, y * 32, 32) * 0.08;
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const a = fb(x / m, y / m), b = fb(((x / m) * 1 + 0.37) % 1, ((y / m) + 0.61) % 1), barro = smooth(0.56, 0.72, a), k = 0.86 + 0.3 * b, o = (y * m + x) * 4; B[o] = clamp01(k * lerp(1, 0.78, barro) * 0.5) * 255; B[o + 1] = clamp01(k * lerp(1, 0.7, barro) * 0.5) * 255; B[o + 2] = clamp01(k * lerp(1, 0.58, barro) * 0.5) * 255; B[o + 3] = 255; }
  const T = (d, s, srgb) => { const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { c: T(A, n, true), n: T(N, n), g: T(B, m) };
}
/** La huella de las orugas: tacos, tierra removida y los bordes deshechos. Se repite cada 4 m. */
function huellas() {
  const n = 256, r = azar(9), D = new Uint8Array(n * n * 4), G = Array.from({ length: 1024 }, () => r());
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = y / n, borde = smooth(0, 0.09 + 0.05 * G[(x >> 3) & 31], v) * smooth(1, 0.91 - 0.05 * G[((x >> 3) & 31) + 40], v), taco = smooth(0.32, 0.4, Math.abs((((x / n) * 4) % 1) - 0.5)), g = G[(x * 13 + y * 57) & 1023], o = (y * n + x) * 4, k = 0.34 + 0.13 * taco + (g - 0.5) * 0.12; D[o] = k * 255; D[o + 1] = k * 0.86 * 255; D[o + 2] = k * 0.68 * 255; D[o + 3] = borde * (0.74 - 0.22 * taco + 0.1 * g) * 255; }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
let _mat = null;
function matSal() {
  if (_mat) return _mat; const T = sal(), m = new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n, roughness: 0.93, metalness: 0, dithering: true }); m.normalScale.set(0.85, 0.85);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uMancha = { value: T.g };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMancha;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 g = texture2D( uMancha, vMapUv / 15.0 ).rgb * 2.0, l = texture2D( map, vMapUv * 0.2 ).rgb; diffuseColor.rgb *= g * mix( vec3( 1.0 ), l * 3.6, 0.45 ); }`);
  };
  m.customProgramCacheKey = () => 'magallanes-sal'; return (_mat = { m, h: new THREE.MeshStandardMaterial({ map: huellas(), transparent: true, depthWrite: false, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) });
}

/* ------------------------------------------------------------- vegetación */

/** Árbol de Josué: brazos que se abren y en cada punta una pelota de hojas como cuchillos. */
function josue(seed) {
  const r = azar(seed), P = [], T = [], X = new THREE.Vector3(), col = (g, c, k = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), y = g.attributes.position; for (let i = 0; i < n; i++) { const q = 1 - k + k * clamp01(y.getY(i) / 4); a[i * 3] = c[0] * q; a[i * 3 + 1] = c[1] * q; a[i * 3 + 2] = c[2] * q; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const rama = (p, d, l, w, n) => {
    const q = p.clone().addScaledVector(d, l * 0.5).add(new THREE.Vector3(0, l * 0.05, 0)), f = p.clone().addScaledVector(d, l).add(new THREE.Vector3(0, l * 0.2, 0)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, q, f]), 5, w, 7); P.push(col(g, [0.3, 0.24, 0.17]));
    if (n > 0) { const k = 2 + (r() < 0.45 ? 1 : 0), a0 = r() * 6.28; for (let i = 0; i < k; i++) { const a = a0 + (i / k) * 6.28 + r(), e = 0.5 + r() * 0.5; rama(f, new THREE.Vector3(cos(a) * e, 0.75, sin(a) * e).normalize(), l * (0.62 + r() * 0.22), w * 0.8, n - 1); } if (r() < 0.6) return; }
    const c = f, v = [], k = 34; for (let i = 0; i < k; i++) { const a = i * 2.4, e = 1 - (i / k) * 1.55, s = Math.sqrt(Math.max(0, 1 - e * e)), D = X.set(cos(a) * s, e, sin(a) * s).clone(), L = 0.34 + r() * 0.12, t = new THREE.Vector3(-sin(a), 0, cos(a)).multiplyScalar(0.034), b = c.clone().addScaledVector(D, 0.07); v.push(...b.clone().add(t).toArray(), ...b.clone().sub(t).toArray(), ...b.clone().addScaledVector(D, L).toArray()); T.push([v.length, D]); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const nn = []; for (let i = 0; i < k; i++) { const a = i * 2.4, e = 1 - (i / k) * 1.55, s = Math.sqrt(Math.max(0, 1 - e * e)); for (let j = 0; j < 3; j++) nn.push(cos(a) * s * 0.7, e * 0.7 + 0.5, sin(a) * s * 0.7); } h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); const luz = 0.8 + r() * 0.4, cc = new Float32Array(k * 9); for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) { const q = (j === 2 ? 1.25 : 0.62) * luz * (i > k * 0.62 ? 0.7 : 1); cc.set(i > k * 0.62 ? [0.33 * q, 0.26 * q, 0.16 * q] : [0.2 * q, 0.25 * q, 0.13 * q], (i * 3 + j) * 3); } h.setAttribute('color', new THREE.BufferAttribute(cc, 3)); P.push(h);
  };
  rama(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3((r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2).normalize(), 1.7 + r() * 0.6, 0.17, 3); return mergeGeometries(P, false);
}
/** Gobernadora: un manojo de varas con puntas verdes. */
function yuyo(seed) {
  const r = azar(seed), v = [], n = [], c = []; for (let i = 0; i < 46; i++) { const a = r() * 6.28, e = 0.25 + r() * 0.65, L = 0.5 + r() * 0.6, x = cos(a) * e, z = sin(a) * e, y = Math.sqrt(Math.max(0.08, 1 - e * e)), w = 0.035 + r() * 0.05, t = [-sin(a) * w, cos(a) * w]; v.push(t[0], 0, t[1], -t[0], 0, -t[1], x * L, y * L, z * L); for (let j = 0; j < 3; j++) n.push(x * 0.6, 0.8, z * 0.6); const g = 0.7 + r() * 0.6; c.push(0.13 * g, 0.1 * g, 0.06 * g, 0.13 * g, 0.1 * g, 0.06 * g, 0.36 * g, 0.34 * g, 0.17 * g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function piedra(seed) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, r = azar(seed), D = Array.from({ length: 9 }, () => { const a = r() * 6.28, e = r() * 2 - 1, s = Math.sqrt(1 - e * e); return [cos(a) * s, e, sin(a) * s, 0.55 + r() * 0.35]; }); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const [a, b, c, d] of D) { const q = x * a + y * b + z * c; if (q > d) { x -= a * (q - d) * 0.92; y -= b * (q - d) * 0.92; z -= c * (q - d) * 0.92; } } p.setXYZ(i, x, y * 0.72, z); } g.computeVertexNormals(); return g; }

/* ---------------------------------------------------------- lo del camino */

function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); }
/** Roña de años: chorreaduras y manchas. */
function gastar(g, w, h, r, k = 1) { for (let i = 0; i < 60 * k; i++) { g.fillStyle = `rgba(${70 + r() * 50},${40 + r() * 30},20,${0.05 + r() * 0.16})`; const x = r() * w; g.fillRect(x, r() * h * 0.7, 2 + r() * 7, h * (0.1 + r() * 0.5)); } for (let i = 0; i < 26 * k; i++) { g.fillStyle = `rgba(190,170,130,${0.08 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 7); g.fill(); } }
const CARTELES = [
  ['#16336b', '#f2ecdc', 'ESTA RUTA ES DE LA UNIÓN', 'Peaje adelante. No aceptamos efectivo'], ['#c8a53a', '#26190c', 'ÚLTIMA AGUA', '90 km. Después, nada'], ['#8d2a1c', '#f3e6c6', 'BARSTOW 28   LOS ÁNGELES 170', 'Manejá con cuidado, vale plata'],
];
const mojon = {
  cartel(T, M, g, i) {
    const [f, l, a, b] = CARTELES[i % CARTELES.length], m = lienzo(1024, 384, (c, w, h) => { const r = azar(40 + i); c.fillStyle = f; c.fillRect(0, 0, w, h); c.strokeStyle = l; c.lineWidth = 10; c.strokeRect(22, 22, w - 44, h - 44); c.fillStyle = l; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 96; do { s -= 4; c.font = `700 ${s}px "Saira Condensed",Arial Narrow,sans-serif`; } while (c.measureText(a).width > w - 110); c.fillText(a, w / 2, h * 0.42); c.font = '500 46px Saira,Arial,sans-serif'; c.fillText(b, w / 2, h * 0.7); gastar(c, w, h, r); });
    for (const x of [-5, -1.7, 1.7, 5]) { T.caja('fierro', x, 3.4, 0.35, 0.28, 6.8, 0.28); T.caño('fierro', [x, 0, 2.4], [x, 4.6, 0.5], 0.08); } for (const y of [3.5, 5.4, 7.2]) T.caja('oxido', 0, y, 0.18, 12.2, 0.16, 0.12); T.caja('tabla', 0, 3.1, -0.35, 12.4, 0.08, 0.7);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), m); p.position.set(0, 5.4, -0.02); p.rotation.y = PI; p.castShadow = true; g.add(p); T.caja('oscuro', 0, 5.4, 0.04, 12.1, 4.6, 0.05);
  },
  // restos del cementerio de aviones de Mojave
  avion(T, M, g) {
    const m = lienzo(1024, 512, (c, w, h) => { const r = azar(5); c.fillStyle = '#d4d1c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#9c3b26'; c.fillRect(0, h * 0.4, w, 26); c.fillStyle = '#c9a13c'; c.fillRect(0, h * 0.4 + 30, w, 9); for (let q = 0; q < 2; q++) for (let i = 0; i < 40; i++) { c.fillStyle = '#14181b'; c.beginPath(); c.roundRect?.(20 + i * 25, h * (q ? 0.9 : 0.3), 11, 17, 5); c.fill(); } for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(40,38,34,.35)'; c.fillRect(i * 118, 0, 2, h); } gastar(c, w, h, r, 2); }); m.side = THREE.DoubleSide; m.metalness = 0.35; m.roughness = 0.5;
    const f = new THREE.Group(), tubo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 28, 1, true, 0, PI * 2).rotateZ(PI / 2), m), nariz = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 14, 0, PI * 2, 0, PI / 2).scale(1, 1.7, 1).rotateZ(PI / 2).translate(-13, 0, 0), m); f.add(tubo, nariz); for (const x of [-6, 0, 6, 12.9]) { const o = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.09, 6, 28).rotateY(PI / 2).translate(x, 0, 0), M.fierro); f.add(o); } f.position.y = 1.7; f.rotation.set(0.5, 0, 0.035); for (const o of f.children) o.castShadow = o.receiveShadow = true; g.add(f);
    T.perfil('crema', [[22, 0], [27, 9.5], [30, 9.5], [29.5, 0]], 0.5, 6, 0.08); T.caja('rojo', 6, 7.4, 28, 0.56, 1.5, 3.6, -0.3); T.caja('crema', 3, 0.7, 11, 17, 0.4, 5, 0.04, 0.3, 0.09); T.caja('fierro', -6, 0.5, 13, 5, 0.14, 2.6, 0.3, 0.7, 0.1); T.cil('oscuro', 9, 1.0, 8, 1.1, 0.9, 3.4, 20, PI / 2, 0.8); T.cil('fierro', 9, 1.0, 8, 0.8, 0.8, 3.5, 18, PI / 2, 0.8);
  },
  torre(T) { const H = 30, a = (y) => 3.2 * (1 - y / H) ** 1.2 + 0.55; let p = 0; for (const y of [5, 10, 14.5, 18.5, 22, 25, 27.6, 30]) { const r0 = a(p), r1 = a(y); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { T.caño('fierro', [i * r0, p, j * r0], [i * r1, y, j * r1], 0.1, 5); const [k, l] = [-j, i]; T.caño('fierro', [i * r0, p, j * r0], [k * r1, y, l * r1], 0.055, 4); T.caño('fierro', [i * r1, y, j * r1], [k * r1, y, l * r1], 0.055, 4); } p = y; } for (const y of [19, 23.5, 28]) { T.caño('fierro', [0, y + 1, -6.5], [0, y + 1, 6.5], 0.1, 5); for (const s of [-1, 1]) { T.caño('fierro', [0, y - 0.6, s], [0, y + 1, s * 6.5], 0.08, 5); T.cil('oscuro', 0, y + 0.2, s * 6.3, 0.14, 0.14, 1.5, 8); } } },
  surtidor(T, M, g) { for (const [x, z] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) T.cil('crema', x, 2.5, z, 0.2, 0.2, 5, 12); T.caja('rojo', 0, 5.3, 0, 13, 0.9, 8.6, 0.03, 0, 0.05); T.caja('crema', 0, 5.75, 0, 12.6, 0.1, 8.2, 0.03, 0, 0.05); for (const x of [-2.4, 2.4]) { T.caja('oscuro', x, 0.12, 0, 1.6, 0.25, 3); T.caja('ocre', x, 1.15, 0, 0.7, 1.8, 1); T.caja('vidrio', x, 1.55, -0.51, 0.5, 0.5, 0.03); T.curva('goma', [[x + 0.36, 1.4, 0.3], [x + 0.9, 0.7, 0.4], [x + 0.6, 0.3, 0.1]], 0.03); } T.caja('crema', 0, 1.9, 12, 12, 3.8, 6); T.caja('oxido', 0, 3.95, 12, 12.6, 0.3, 6.6, 0.02); T.caja('oscuro', -2, 1.3, 8.97, 1.4, 2.6, 0.06); for (const x of [1.5, 4]) T.caja('vidrio', x, 2, 8.97, 2, 1.4, 0.05); T.cil('fierro', 9, 4.5, -4, 0.14, 0.14, 9, 10); T.caja('rojo', 9, 8.4, -4, 0.3, 2.2, 3.4, 0, 0, 0.14); },
  colectivo(T) { T.caja('ocre', 0, 1.95, 0, 2.5, 1.9, 9.6); T.caja('ocre', 0, 1.2, -5.7, 2.2, 1.2, 1.9); T.perfil('ocre', [[-4.8, 2.9], [-4.6, 3.05], [4.6, 3.05], [4.8, 2.9]], 2.3); for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) T.caja(i % 3 ? 'negro' : 'vidrio', s * 1.255, 2.35, -3.9 + i * 1.1, 0.03, 0.62, 0.86); T.caja('oscuro', s * 1.27, 1.6, 0, 0.03, 0.1, 9.4); for (const z of [-4.2, 3.2]) T.cil('oxido', s * 1.02, 0.46, z, 0.46, 0.46, 0.36, 16, 0, 0, PI / 2); } T.caja('negro', 0, 2.3, -4.83, 2.1, 0.9, 0.04); },
  molino(T) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { T.caño('oxido', [i * 1.5, 0, j * 1.5], [i * 0.25, 11, j * 0.25], 0.07, 6); for (const y of [2.5, 5.5, 8.5]) { const k = (q) => 1.5 - 1.25 * (q / 11), a = k(y), b = k(y - 2.5); T.caño('oxido', [i * a, y, j * a], [-j * a, y, i * a], 0.04, 5); T.caño('oxido', [i * b, y - 2.5, j * b], [-j * a, y, i * a], 0.03, 5); } } for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; if (i % 5 === 3) continue; T.caja('fierro', cos(a) * 1.35, 11.5 + sin(a) * 1.35, -0.6, 0.38, 1.7, 0.03, 0.35, 0, a - PI / 2); } T.caja('oxido', 0, 11.5, 1.6, 0.04, 1, 1.5); T.caño('oxido', [0, 11.5, -0.7], [0, 11.5, 1.6], 0.06); T.cil('tabla', 4, 1.2, 1, 2, 2, 2.4, 22); T.cil('oxido', 4, 1.3, 1, 2.03, 2.03, 0.1, 22); },
};
const FILA = ['cartel', 'avion', 'torre', 'cartel', 'colectivo', 'surtidor', 'torre', 'cartel', 'molino', 'avion', 'colectivo', 'torre'];

/* ================================================================== salar */

export class Salar {
  /** `alto`: solo el paisaje, a esa altura y corriendo hacia −x: lo que se ve desde el hangar una vez que abordaste. */
  constructor(w, alto = null) {
    this.w = w; this.ctx = w.ctx; this.root = new THREE.Group(); this.root.name = 'salar'; this.metros = 0; this.desl = 0; this.fase = 0; this.abre = 0; this.casa = null; this.obst = []; this.vel = 0;
    const M = (this.M = { ...materiales(w) }), G = w.ctx.get('materials'), chapa = (clave, c, f) => G.get('metal_painted', { localSpace: true, vertexMasks: false, tint: C(c).multiplyScalar(f), clave: 'sal-' + clave, bake: { tintA: 0xd2cfc8, tintB: 0xa19d95, seed: 62 } });
    Object.assign(M, { azul: chapa('azul', 0x1d3a78, 1.9), blanco: chapa('blanco', 0xc9d0d8, 1.5), casco: chapa('casco', 0x2b3038, 1.7), oro: new THREE.MeshStandardMaterial({ color: 0xb8862c, roughness: 0.4, metalness: 0.7 }), cian: new THREE.MeshStandardMaterial({ color: 0x06181c, emissive: 0x7fe6f2, emissiveIntensity: 3.4 }), calida: new THREE.MeshStandardMaterial({ color: 0x1a1006, emissive: 0xffc98a, emissiveIntensity: 5 }), aviso: new THREE.MeshStandardMaterial({ color: 0xd8a01c, roughness: 0.6 }) });
    if (alto != null) { this.root.position.y = alto - PISO_SAL; this.root.rotation.y = PI; this._piso(); this._camino(); w.root.add(this.root); return; }
    this._piso(); this._camino(); this._casco(); this._porton(); this._choques();
    w.root.add(this.root);
  }
  _piso() {
    const S = matSal(), g = new THREE.PlaneGeometry(2000, 1500, 20, 15).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 16, p.getZ(i) / 16);
    this.piso = new THREE.Mesh(g, S.m); this.piso.position.y = PISO_SAL; this.piso.receiveShadow = true; this.piso.userData.owNoShadow = true; this.piso.name = 'terrain'; this.root.add(this.piso);
    const T = []; for (const z of [-23, 23]) { const q = new THREE.PlaneGeometry(760, 14.6, 40, 1).rotateX(-PI / 2).translate(410, 0, z), u = q.attributes.uv, a = q.attributes.position; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / 4, u.getY(i)); T.push(q); }
    this.huella = new THREE.Mesh(mergeGeometries(T, false), S.h); this.huella.position.y = PISO_SAL + 0.025; this.huella.receiveShadow = true; this.huella.userData.owNoShadow = this.huella.userData.owNoPrepass = true; this.root.add(this.huella);
  }
  /** Seis tramos de desierto que se van turnando: lo que sale por atrás vuelve a entrar por adelante. */
  _camino() {
    const M = this.M, r = azar(1903), yuca = [josue(3), josue(8), josue(21)], mata = [yuyo(4), yuyo(12)], roca = [piedra(2), piedra(6)], verde = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), mr = this.w.ctx.get('materials').get('rock', { localSpace: true, vertexMasks: false, tint: C(0xb79a82).multiplyScalar(1.4), clave: 'sal-roca' }), asf = this.w.ctx.get('materials').get('asphalt', { localSpace: true, vertexMasks: false, clave: 'sal-asfalto' }), raya = new THREE.MeshStandardMaterial({ color: 0xa88a35, roughness: 0.9 });
    this._geos = [...yuca, ...mata, ...roca]; this._mats = [verde, raya]; this.tramos = []; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (let t = 0; t < TRAMOS; t++) {
      const g = new THREE.Group(), T = new Taller(M), O = []; g.name = 'tramo'; g.userData.obst = O; const F = (z, n, d) => (n < 0 ? -1 : 1) * (d + z);
      const siembra = (geos, mat, n, f, sombra) => { const L = geos.map(() => []); for (let i = 0; i < n; i++) { const o = f(i); L[(r() * geos.length) | 0].push(o); } L.forEach((l, k) => { if (!l.length) return; const I = new THREE.InstancedMesh(geos[k], mat, l.length); l.forEach((o, i) => { I.setMatrixAt(i, m.compose(v.set(o.x, o.y ?? 0, o.z), q.setFromEuler(e.set(o.rx ?? 0, r() * 6.28, 0)), s.setScalar(o.s))); I.setColorAt(i, c.setScalar(0.8 + r() * 0.4)); }); I.castShadow = !!sombra; I.receiveShadow = true; if (!sombra) I.userData.owNoShadow = true; I.computeBoundingSphere(); g.add(I); }); };
      const lado = () => (r() < 0.5 ? -1 : 1);
      siembra(yuca, verde, 13, () => { const z = lado() * (92 + r() ** 1.4 * 260); return { x: r() * TRAMO, z, s: 0.9 + r() * 0.75 }; }, true); siembra(mata, verde, 130, () => ({ x: r() * TRAMO, z: lado() * (58 + r() ** 1.5 * 260), s: 0.7 + r() * 1.1 }));
      siembra(roca, mr, 9, () => { const S = 0.7 + r() ** 3 * 3.4, o = { x: r() * TRAMO, z: lado() * (74 + r() * 200), s: S, y: S * 0.2 }; if (Math.abs(o.z) < 172 && S > 0.9) O.push({ x: o.x, z: o.z, r: S * 0.85 }); return o; }, true); siembra(roca, mr, 26, () => ({ x: r() * TRAMO, z: lado() * (48 + r() * 160), s: 0.12 + r() * 0.24, y: 0.03 }));
      // la vieja ruta 395, con sus postes
      const rt = new THREE.Mesh(new THREE.BoxGeometry(TRAMO, 0.12, 8.4), asf); rt.position.set(TRAMO / 2, 0.02, -104); rt.receiveShadow = true; rt.userData.owNoShadow = true; g.add(rt); const R = []; for (let i = 0; i < 13; i++) R.push(new THREE.BoxGeometry(4.6, 0.02, 0.16).translate(3 + i * 12.3, 0.09, -104)); const rr = new THREE.Mesh(mergeGeometries(R, false), raya); rr.userData.owNoShadow = true; rr.receiveShadow = true; g.add(rr);
      for (let i = 0; i < 4; i++) { const x = 20 + i * 40, z = -96; T.cil('tabla', x, 4.2, z, 0.17, 0.12, 8.6, 9, (r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.08); T.caja('tabla', x, 7.7, z, 0.12, 0.14, 2.4); for (const k of [-1, -0.45, 0.45, 1]) T.cil('vidrio', x, 7.85, z + k, 0.05, 0.07, 0.16, 8); O.push({ x, z, r: 0.35, poste: 1 }); for (const k of [-1, 0.45]) T.curva('negro', [[x, 7.9, z + k], [x + 20, 6.8, z + k], [x + 40, 7.9, z + k]], 0.018, 4); }
      for (let k = 0; k < 2; k++) {
        const id = FILA[(t * 2 + k) % FILA.length], P = new Taller(M), h = new THREE.Group(); mojon[id](P, M, h, t + k * 3); h.add(P.grupo(id)); const z = id === 'torre' ? 196 : id === 'cartel' ? (k ? 88 : -84) : id === 'colectivo' ? (k ? 118 : 96) : k ? 150 : 138, x = k * 80 + 30 + r() * 26;
        h.position.set(x, 0, z); h.rotation.y = id === 'cartel' ? (z > 0 ? PI / 2 + 0.35 : PI / 2 - 0.35) : id === 'avion' ? 0.3 + k * 2.4 : id === 'surtidor' ? 0 : r() * 6.28; g.add(h); if (id !== 'torre') O.push({ x, z, r: id === 'avion' ? 13 : id === 'surtidor' ? 8 : id === 'cartel' ? 5.5 : 4 });
      }
      g.add(T.grupo('postes')); g.position.set(-LARGO + ATRAS + t * TRAMO, PISO_SAL, 0); this.root.add(g); this.tramos.push(g);
    }
  }

  /** El casco con las orugas que ruedan, y las plataformas de tiro que le soldaron. */
  _casco() {
    const F = (this.fort = new THREE.Group()), M = this.M; F.position.y = PISO_SAL; this.root.add(F); const W = this.w.modelos, id = 'FCU_fortaleza';
    this.lista = W.cargar([id]).then(() => { if (!this.root.parent) return; const m = (this.rig = new Rig(W.m[id], W.material(id, { glow: { value: 1.3 }, luz: 0x9fe6ff, fino: 0.6 }))); m.mesh.rotation.y = PI / 2; m.mesh.castShadow = m.mesh.receiveShadow = true; m.mesh.frustumCulled = false; m.mesh.name = 'monopoly'; F.add(m.mesh); this.avanza(0); }).catch((e) => console.warn('[salar] sin la fortaleza:', e.message));
    this.puestos = SITIOS.map(([k, x, y, z, yaw]) => {
      const T = new Taller(M), g = new THREE.Group(), a = k === 'aa' ? 3.1 : 2.5, b = 2.6; T.caja('casco', 0, -0.2, 0.5, a * 2, 0.4, b * 2 + 1); T.caja('blanco', 0, -0.2, -b - 0.06, a * 2 + 0.1, 0.5, 0.16); for (const s of [-1, 1]) T.caja('blanco', s * a, -0.2, 0.3, 0.16, 0.5, b * 2 + 0.6);
      for (let i = 0; i < 6; i++) T.caja('aviso', -a + 0.6 + i * ((a * 2 - 1.2) / 5), 0.012, -b + 0.24, 0.34, 0.03, 0.2); T.cil('oscuro', 0, 0.1, 0, k === 'aa' ? 1.7 : 1.1, k === 'aa' ? 1.6 : 1, 0.24, 28); T.cil('oro', 0, 0.06, 0, k === 'aa' ? 1.84 : 1.22, k === 'aa' ? 1.84 : 1.22, 0.1, 28);
      for (const s of [-1, 1]) { for (const q of [-b, -0.7, 1.2]) T.caño('fierro', [s * (a - 0.08), 0, q], [s * (a - 0.08), 1.02, q], 0.035, 7); for (const h of [0.55, 1.02]) T.caño('fierro', [s * (a - 0.08), h, -b], [s * (a - 0.08), h, 1.2], 0.03, 7); T.caño('casco', [s * (a - 0.5), -0.3, -b + 0.5], [s * (a - 0.5), -3.6, b + 0.7], 0.15, 8); T.caja('azul', s * (a - 0.5), -1.1, b + 0.2, 0.3, 2, 1.8); }
      for (const h of [0.55]) T.caño('fierro', [-a + 0.08, h, -b], [a - 0.08, h, -b], 0.03, 7); T.cil('roja', a - 0.25, 1.12, 1.5, 0.08, 0.08, 0.14, 10); T.par('cian', a + 0.09, -0.2, 0.2, 0.02, 0.09, b * 1.4); g.add(T.grupo('plataforma')); g.position.set(x, y, z); g.rotation.y = yaw; F.add(g); return g;
    });
  }

  /** La casilla de popa: marco, hangar corto con luz cálida y el portón que se tira abajo. */
  _porton() {
    const M = this.M, T = new Taller(M), P = PORTON, w = P.medio + 0.5, y0 = P.y - 0.5, h = P.hoja + 1.1, x0 = 64.6, L = P.x - x0; this.pop = new THREE.Group(); this.fort.add(this.pop);
    T.caja('casco', x0 + L / 2, y0 + 0.2, 0, L, 0.5, w * 2 + 1.6); T.caja('casco', x0 + L / 2, y0 + h + 0.3, 0, L + 0.3, 0.7, w * 2 + 1.8); for (const s of [-1, 1]) { T.caja('casco', x0 + L / 2, y0 + h / 2, s * (w + 0.35), L, h, 0.7); T.caja('blanco', P.x - 0.3, y0 + h / 2, s * (w + 0.42), 0.9, h + 0.9, 1.0); T.caja('cian', P.x + 0.17, y0 + h / 2, s * (w + 0.5), 0.05, h * 0.62, 0.16); T.caja('azul', x0 + L / 2 - 0.3, y0 + h * 0.62, s * (w + 0.74), L * 0.66, h * 0.4, 0.1); T.cil('roja', P.x + 0.1, y0 + h + 0.85, s * (w + 0.3), 0.16, 0.16, 0.26, 14); T.cil('fierro', P.x + 0.05, P.y + 0.02, s * (w - 0.25), 0.34, 0.34, 0.6, 18, PI / 2); }
    T.caja('blanco', P.x - 0.2, y0 + h + 0.42, 0, 0.8, 0.9, w * 2 + 2); for (let i = 0; i < 13; i++) T.caja(i % 2 ? 'negro' : 'aviso', P.x + 0.22, y0 + h + 0.42, -w + 0.3 + i * ((w * 2 - 0.6) / 12), 0.03, 0.3, 0.62, 0.5);
    // adentro: piso con guías, paredes con costillas, lámparas y otra puerta al fondo
    T.caja('oscuro', x0 + L / 2, P.y - 0.05, 0, L, 0.1, w * 2); for (const s of [-1, 1]) { T.caja('aviso', x0 + L / 2, P.y + 0.012, s * 3.1, L, 0.02, 0.22); for (let i = 0; i < 4; i++) T.caja('fierro', x0 + 0.6 + i * 1.5, y0 + h / 2, s * (w - 0.08), 0.24, h, 0.2); T.caja('calida', x0 + L / 2, y0 + h - 0.12, s * 2.8, L * 0.7, 0.06, 0.34); }
    T.caja('casco', x0 + 0.1, y0 + h / 2, 0, 0.2, h, w * 2); T.caja('blanco', x0 + 0.26, y0 + h * 0.46, 0, 0.12, h * 0.8, 7.4); for (let i = 0; i < 5; i++) T.caja('fierro', x0 + 0.36, y0 + 1.5 + i * 1.35, 0, 0.06, 0.14, 7); T.caja('calida', x0 + 0.4, y0 + h * 0.78, 0, 0.05, 0.35, 5.2);
    this.pop.add(T.grupo('casilla'));
    this.hoja = new THREE.Group(); this.hoja.position.set(P.x + 0.12, P.y, 0); const H = new Taller(M), m = P.medio;
    H.caja('casco', 0, P.hoja / 2, 0, 0.34, P.hoja, m * 2); for (let i = 0; i < 5; i++) H.caja('blanco', 0.2, 0.7 + i * 1.8, 0, 0.12, 0.3, m * 2 - 0.4); for (const s of [-1, 0, 1]) H.caja('azul', 0.2, P.hoja / 2, s * m * 0.93, 0.18, P.hoja - 0.3, 0.42); for (let i = 0; i < 10; i++) H.caja('fierro', -0.2, 0.6 + i * 0.86, 0, 0.08, 0.1, m * 2 - 0.8);
    for (const s of [-1, 1]) { H.cil('oro', 0.36, P.hoja - 0.6, s * 3.9, 0.36, 0.36, 0.3, 18, 0, 0, PI / 2); H.pon('oro', new THREE.TorusGeometry(0.4, 0.1, 8, 20), 0.62, P.hoja - 0.6, s * 3.9, 0, PI / 2, 0); } this.hoja.add(H.grupo('hoja'));
    const nom = lienzo(1024, 256, (c, W2, h2) => { c.fillStyle = '#1d3a78'; c.fillRect(0, 0, W2, h2); c.strokeStyle = '#d9e2ea'; c.lineWidth = 8; c.strokeRect(14, 14, W2 - 28, h2 - 28); c.fillStyle = '#e9eef2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 158px "Saira Condensed",Arial Narrow,sans-serif'; c.fillText('MONOPOLY', W2 / 2, h2 * 0.5); c.font = '600 32px Saira,Arial,sans-serif'; c.fillText('UNIÓN DE CORPORACIONES. CASCO 05', W2 / 2, h2 * 0.86); gastar(c, W2, h2, azar(3), 0.6); }), pl = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.1).rotateY(PI / 2), nom); pl.position.set(0.32, P.hoja * 0.52, 0); this.hoja.add(pl);
    this.hoja2 = new THREE.Group(); const H2 = new Taller(M); H2.caja('fierro', -0.06, 0, 0, 0.16, 7, m * 2 - 0.7); for (let i = 0; i < 8; i++) H2.caja('aviso', -0.16, -3.1 + i * 0.88, 0, 0.06, 0.12, m * 2 - 1); this.hoja2.add(H2.grupo('hoja2')); this.hoja2.position.y = P.hoja - 3.6; this.hoja.add(this.hoja2); this.pop.add(this.hoja);
  }
  /** k de 0 (cerrado) a 1 (la rampa en el piso). */
  pongaPorton(k) { this.abre = k; this.hoja.rotation.z = -(PI / 2 + PORTON.baja) * k; this.hoja2.position.y = PORTON.hoja - 3.6 + (PORTON.larga - PORTON.hoja) * smooth(0.55, 1, k); }
  /** Altura de la rampa abierta, o null si ahí no hay. */
  rampa(x, z) { if (this.abre < 1 || Math.abs(z) > PORTON.medio + 0.6) return null; const d = x - PORTON.x; if (d > PORTON.larga * cos(PORTON.baja) + 0.3 || d < -5.6) return null; return PISO_SAL + (d <= 0 ? PORTON.y : Math.max(0, PORTON.y - d * Math.tan(PORTON.baja))); }

  /** Cajas para que las balas y la cámara no atraviesen el casco. */
  _choques() {
    const L = [], b = (x, y, z, w, h, d) => L.push(new THREE.BoxGeometry(w, h, d).translate(x, PISO_SAL + y, z)); for (const x of [-37.3, 37.3]) for (const z of [-23, 23]) { b(x, 7.4, z, 36, 14.4, 14); b(x, 8.4, z, 43, 8, 13.6); }
    b(-1, 9.8, 0, 112, 7.6, 32); b(0, 20.4, 0, 124, 13, 52); b(5, 31, 0, 92, 9, 33); b(35, 46, 0, 18, 22, 11); for (const s of [-1, 1]) b(67.6, 10.5, s * (PORTON.medio + 0.9), 6, 11, 0.9); b(67.6, 15.6, 0, 6, 0.9, 12.6); for (const [k, x, y, z, yaw] of SITIOS) b(x, y - 0.25, z, yaw === -PI / 2 ? 5.4 : 6, 0.4, yaw === -PI / 2 ? 5.4 : 5.4);
    const m = new THREE.Mesh(mergeGeometries(L, false)); m.updateMatrixWorld(true); this.w._statics.push(this.ctx.get('physics').addStatic(m, 'metal'));
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.6, PORTON.hoja + 0.6, PORTON.medio * 2).translate(PORTON.x, PISO_SAL + PORTON.y + PORTON.hoja / 2, 0)); g.updateMatrixWorld(true); this._tapa = this.ctx.get('physics').addStatic(g, 'metal'); this.w._statics.push(this._tapa); m.geometry.dispose(); g.geometry.dispose();
  }
  destapa() { if (this._tapa == null) return; const P = this.ctx.get('physics'); P.removeStatic(this._tapa); this.w._statics = this.w._statics.filter((x) => x !== this._tapa); this._tapa = null; P.rebuildStatic(); }

  /** Al dar la vuelta, el salto no puede contar como movimiento: si no, el suavizado de imagen parpadea. */
  _corre(o, dx) { o.position.x += dx; const P = this.ctx.get('render').gbuffer?.prev; if (!P) return; o.traverse((m) => { const p = P.get(m.id); if (p) p.elements[12] += dx; }); }
  avanza(d) {
    this.metros += d; this.piso.position.x += d; if (this.piso.position.x > VUELTA) this._corre(this.piso, -VUELTA); this.huella.position.x += d; while (this.huella.position.x > 4) this.huella.position.x -= 4;
    for (const g of this.tramos) { g.position.x += d; if (g.position.x > ATRAS) this._corre(g, -LARGO); }
    if (this.rig) { this.fase += d / 0.2387; const cam = this.ctx.camera.position; this.rig.detalle(Math.hypot(cam.x, cam.z) < 260 ? 0 : 1); this.rig.clip('move', this.fase); }
  }
  /** Lo que se puede llevar puesto un auto cerca de (x, z): el obstáculo, o null. */
  choca(x, z, r) { for (const g of this.tramos) { const lx = x - g.position.x; if (lx < -20 || lx > TRAMO + 20) continue; for (const o of g.userData.obst) if (Math.abs(o.z - z) < o.r + r && Math.hypot(o.x - lx, o.z - z) < o.r + r) return o; } return null; }
  /** ¿Qué hay adelante, a menos de `d` metros, en este carril? Devuelve para qué lado correrse. */
  esquiva(x, z, d, r) { let b = null, bd = d; for (const g of this.tramos) for (const o of g.userData.obst) { const dx = x - (g.position.x + o.x); if (dx < -2 || dx > bd || Math.abs(o.z - z) > o.r + r) continue; bd = dx; b = o; } return b ? (z >= b.z ? 1 : -1) * (b.r + r + 1.5) + b.z : null; }

  suelta() { this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); for (const m of this._mats ?? []) m.dispose(); this.rig?.mesh.skeleton.dispose(); }
}
