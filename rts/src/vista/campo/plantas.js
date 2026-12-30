import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeNoise, clamp01, smooth, lerp } from '../../../../shooter/src/battle/noise.js';
import { NUBES, LADO } from './suelo.js';
import { pelado } from './playa.js';                    // en la arena y en el agua no crece nada

/**
 * Árboles, matas y piedras (y la mata de trigo que usa vista/campos.js): formas hechas por código y repetidas en instancias.
 * Una forma = un dibujo (y otro en la sombra) para todo el campo. `Siembra` le pasa a la placa sólo las que se ven,
 * de a cuadros de 15 m que ya están guardados uno detrás del otro.
 */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const azar = (s) => makeNoise(s).rnd;

/* --------------------------------------------------------------- textura de hojas */

/** Cuatro celdas: copa tupida, ramita con huecos, hebras (coirón y trigo) y corteza (llena). */
function texturaHojas() {
  const T = 512, Q = 256, r = azar(41), cv = document.createElement('canvas'); cv.width = cv.height = T;
  const c = cv.getContext('2d', { willReadFrequently: true });
  const celda = (i, j, fn) => { c.save(); c.translate(i * Q, j * Q); c.beginPath(); c.rect(3, 3, Q - 6, Q - 6); c.clip(); fn(); c.restore(); };
  const hoja = (x, y, a, l, v) => {
    c.save(); c.translate(x, y); c.rotate(a); const w = l * 0.36, k = 0.94 + r() * 0.08;
    c.fillStyle = `rgb(${v},${v * k},${v * (k - 0.06)})`; c.beginPath(); c.moveTo(0, -l * 0.5); c.quadraticCurveTo(w * 1.5, -l * 0.05, 0, l * 0.5); c.quadraticCurveTo(-w * 1.5, -l * 0.05, 0, -l * 0.5); c.fill();
    c.strokeStyle = 'rgba(40,30,20,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -l * 0.42); c.lineTo(0, l * 0.5); c.stroke(); c.restore();
  };
  const copa = (n, R, hueco) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()), borde = R * (0.76 + 0.24 * Math.sin(a * 3 + hueco * 5) * Math.cos(a * 2 + 1)), t = i / n; if (Math.sin(a * 5 + q * 4 + hueco * 9) > (hueco ? 0.6 : 0.86)) continue; hoja(128 + Math.cos(a) * q * borde, 128 + Math.sin(a) * q * borde, r() * 6.283, 30 + r() * 18, 105 + t * 95 + r() * 52); } };
  celda(0, 0, () => copa(210, 112, 0)); celda(1, 0, () => copa(150, 114, 0.6));
  celda(0, 1, () => {
    for (let i = 0; i < 60; i++) { const x = 10 + r() * 108, h = 120 + r() * 120, v = 120 + r() * 120, d = (r() - 0.5) * 60; c.strokeStyle = `rgb(${v},${v * 0.97},${v * 0.8})`; c.lineWidth = 2.2 + r() * 1.6; c.beginPath(); c.moveTo(x, 254); c.quadraticCurveTo(x, 254 - h * 0.6, x + d, 254 - h); c.stroke(); }
    for (let i = 0; i < 40; i++) {
      const x = 134 + r() * 116, h = 168 + r() * 62, v = 150 + r() * 90, x1 = x + (r() - 0.5) * 20, y1 = 254 - h; c.strokeStyle = `rgb(${v * 0.8},${v * 0.78},${v * 0.6})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, 254); c.quadraticCurveTo(x, 130, x1, y1 + 24); c.stroke();
      c.fillStyle = `rgb(${v},${v * 0.95},${v * 0.78})`; c.beginPath(); c.ellipse(x1, y1 + 20, 5.2, 21, (x1 - x) * 0.012, 0, 7); c.fill();
    }
  });
  c.fillStyle = 'rgb(225,225,225)'; c.fillRect(Q, Q, Q, Q);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 105; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.fillRect(Q + r() * Q, Q + r() * Q, 2 + r() * 3, 8 + r() * 26); }
  // el hueco lleva el color medio de su celda: si no, de lejos se mezcla con negro
  const im = c.getImageData(0, 0, T, T), d = im.data, s = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  const cual = (k) => ((k % T) >= Q ? 1 : 0) + (Math.floor(k / T) >= Q ? 2 : 0);
  for (let k = 0; k < T * T; k++) if (d[k * 4 + 3] > 200) { const q = s[cual(k)]; q[0] += d[k * 4]; q[1] += d[k * 4 + 1]; q[2] += d[k * 4 + 2]; q[3]++; }
  const o = new Uint8Array(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const k = y * T + x, z = ((T - 1 - y) * T + x) * 4, q = s[cual(k)], a = d[k * 4 + 3] / 255; for (let e = 0; e < 3; e++) o[z + e] = (a > 0.02 ? d[k * 4 + e] : 0) * a + (q[e] / q[3]) * (1 - a); o[z + 3] = d[k * 4 + 3]; }
  const t = new THREE.DataTexture(o, T, T, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
const CELDAS = { copa: [0, 0.5, 0.5, 1], rama: [0.5, 0.5, 1, 1], hebra: [0, 0, 0.25, 0.5], espiga: [0.25, 0, 0.5, 0.5], corteza: [0.6, 0.1, 0.9, 0.4] };

/** Un solo material para todo lo que tiene hojas. En `color` viaja (sombra propia, cuánto toma el color de la instancia, matiz). */
export function materialPlantas(U) {
  const m = new THREE.MeshLambertMaterial({ map: texturaHojas(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${NUBES}`)
      .replace('#include <color_vertex>', `
#ifdef USE_INSTANCING_COLOR
  vColor = mix( vec3( .2, .135, .09 ), instanceColor * ( 1. + ( color.z - .5 ) * vec3( .5, .62, .2 ) ), color.y ) * color.x;
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec4 pie = instanceMatrix[ 3 ]; float f = pie.x * .37 + pie.z * .53, w = min( transformed.y * .16, 1. );
  transformed.x += ( sin( uT * 1.1 + f * .3 ) * .6 + sin( uT * 2.3 + f ) * .4 + .5 ) * .11 * w;
  transformed.z += sin( uT * 1.7 + f + position.x ) * .06 * w; vNube = nube( pie.xz );
}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNube;')
      // de lejos el promedio se come las hojas: se compensa según el nivel de la textura
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 q = vMapUv * 512.; vec2 a = dFdx( q ), b = dFdy( q ); diffuseColor.a *= 1. + .26 * max( 0., .5 * log2( max( dot( a, a ), dot( b, b ) ) ) );
  if ( vMapUv.y > .5 ) diffuseColor.a *= smoothstep( .25, .6, abs( dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), normalize( vViewPosition ) ) ) ); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube;');
  };
  m.customProgramCacheKey = () => 'rts-plantas';
  return m;
}

/* ---------------------------------------------------------------------- formas */

class Forma {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  get n() { return this.pos.length / 3; }
  punto(p, n, u, v, c) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); this.col.push(...c); }
  /** Tubo que se afina siguiendo puntos. */
  tubo(P, R, lados, c = [0.9, 0, 0.5]) {
    const b0 = this.n, t = V(), a = V(), b = V(), n = V(), up = V(0.31, 0.2, 0.93), [u0, v0, u1, v1] = CELDAS.corteza;
    P.forEach((p, i) => {
      t.subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(t, a);
      for (let k = 0; k <= lados; k++) { const q = (k / lados) * Math.PI * 2; n.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); this.punto(p.clone().addScaledVector(n, R[i]), n, lerp(u0, u1, k / lados), lerp(v0, v1, i / P.length), c); }
      if (i) for (let k = 0; k < lados; k++) { const q = b0 + i * (lados + 1) + k, w = q - lados - 1; this.idx.push(w, w + 1, q, q, w + 1, q + 1); }
    });
  }
  /** Tarjeta de hojas centrada en p, con ejes a y l. */
  tarjeta(p, a, l, N, celda, c, c2 = c) {
    const b = this.n, [u0, v0, u1, v1] = CELDAS[celda], q = V(), n = V(), por = typeof N === 'function';
    for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.copy(p).addScaledVector(l, s).addScaledVector(a, t); this.punto(q, por ? N(n, q) : N, s < 0 ? u0 : u1, t < 0 ? v0 : v1, t < 0 ? c : c2); }
    this.idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  geo(sombra) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor.flatMap((v, i) => (i % 3 === 2 ? [v * 127, 0] : [v * 127]))), 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx);
    g.userData.sombra = Math.min(this.idx.length, sombra ?? this.idx.length); return g;
  }
}

/** Copa hecha de bochas de hojas: cada bocha tiene su lado claro y su lado oscuro, y entre una y otra queda aire. */
function copa(F, r, bochas, porBocha, talla, oscuro = 0.6) {
  const c = V(), box = new THREE.Box3(); for (const b of bochas) box.expandByPoint(b.p); box.getCenter(c); const alto = box.max.y - box.min.y + 2;
  const L = []; for (const b of bochas) for (let i = 0; i < porBocha; i++) L.push([b, i]);
  for (let i = L.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; }     // mezcladas: la sombra usa sólo las primeras
  for (const [b, i] of L) {
    const az = i * 2.4 + r() * 0.8, y = 1 - (2 * (i + 0.5)) / porBocha, q = Math.sqrt(1 - y * y), d = V(Math.cos(az) * q, y * 0.85, Math.sin(az) * q), p = b.p.clone().addScaledVector(d, b.r * (0.5 + r() * 0.42));
    const n = d.clone().add(V((r() - 0.5) * 0.9, 0.35 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.9)).normalize(), l = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(), a = V().crossVectors(n, l), t = talla * (0.8 + r() * 0.45);
    // la luz da vuelta a la bocha, no a cada tarjeta
    const N = (o, v) => o.copy(v).sub(b.p).normalize().multiplyScalar(0.9).addScaledVector(v.clone().sub(c), 0.17).add(V(0, 0.38, 0)).normalize();
    const s = lerp(oscuro, 1.08, clamp01((p.y - box.min.y + 1) / alto)) * lerp(0.66, 1.1, clamp01(d.y * 0.5 + 0.5)) * (0.86 + r() * 0.28);
    F.tarjeta(p, a.multiplyScalar(t), l.multiplyScalar(t), N, r() < 0.65 ? 'copa' : 'rama', [s, 1, clamp01(b.m + (r() - 0.5) * 0.7)]);
  }
}

/** Lenga: tronco torcido, copa ancha en pisos. */
function lenga(seed, rico) {
  const r = azar(seed), F = new Forma(), H = 4.6 + r() * 1.6, dx = (r() - 0.5) * 1.1, dz = (r() - 0.5) * 1.1, eje = (t) => V(dx * t * t + Math.sin(t * 5 + seed) * 0.12, t * H - 0.25, dz * t * t);
  F.tubo([0, 0.09, 0.35, 0.65, 1].map(eje), [0.34, 0.2, 0.16, 0.11, 0.04], 5);
  const n = 7 + ((r() * 3) | 0), bochas = [{ p: eje(1).add(V(0, 0.35, 0)), r: 1.15, m: 0.6 }];
  for (let i = 0; i < n; i++) {
    const t = 0.42 + 0.46 * (i / n), az = i * 2.4 + r() * 0.7, L = (1.95 - t * 0.9) * (0.75 + r() * 0.55), o = eje(t), p = o.clone().add(V(Math.cos(az) * L, L * 0.38 + r() * 0.3, Math.sin(az) * L));
    F.tubo([o, o.clone().lerp(p, 0.55).add(V(0, 0.12, 0)), p], [0.075, 0.05, 0.02], 3); bochas.push({ p, r: 0.95 + r() * 0.45, m: r() });
  }
  const tronco = F.idx.length, por = rico ? 22 : 8; copa(F, r, bochas, por, rico ? 0.46 : 0.8);
  return F.geo(tronco + Math.round(bochas.length * por * 0.55) * 6);
}
/** Álamo: una vela. */
function alamo(seed, rico) {
  const r = azar(seed), F = new Forma(), H = 9.4, bochas = [];
  F.tubo([V(0, -0.25, 0), V(0, 0.6, 0), V(0.05, H * 0.5, 0), V(0, H * 0.96, 0.05)], [0.3, 0.19, 0.12, 0.03], 5);
  for (let i = 0; i < 9; i++) { const t = i / 8, az = i * 2.4, q = 0.42 * (1 - t * 0.8); bochas.push({ p: V(Math.cos(az) * q, 1.9 + t * (H - 2.1), Math.sin(az) * q), r: lerp(1.3, 0.5, t ** 1.4) * (0.9 + r() * 0.2), m: r() }); }
  const tronco = F.idx.length, por = rico ? 24 : 9; copa(F, r, bochas, por, rico ? 0.46 : 0.7, 0.92); return F.geo(tronco + Math.round(9 * por * 0.5) * 6);
}
/** Árbol seco: puro palo. */
function seca(seed) {
  const r = azar(seed), F = new Forma(), H = 4.4, c = [0.95, 1, 0.5], eje = (t) => V(Math.sin(t * 3) * 0.35, t * H - 0.2, Math.cos(t * 4) * 0.18);
  F.tubo([0, 0.1, 0.4, 0.7, 1].map(eje), [0.3, 0.17, 0.13, 0.08, 0.015], 5, c);
  for (let i = 0; i < 9; i++) { const t = 0.35 + 0.6 * (i / 9), az = i * 2.4 + r(), L = (1.9 - t * 1.1) * (0.8 + r() * 0.5), o = eje(t), p = o.clone().add(V(Math.cos(az) * L, L * 0.75, Math.sin(az) * L)); F.tubo([o, o.clone().lerp(p, 0.5).add(V(0, -0.08, 0)), p], [0.06, 0.04, 0.008], 3, c); const q = o.clone().lerp(p, 0.55), w = q.clone().add(V((r() - 0.5) * 1.1, 0.5 + r() * 0.4, (r() - 0.5) * 1.1)); F.tubo([q, w], [0.03, 0.006], 3, c); }
  return F.geo();
}
/** Mata negra o calafate. */
function mata(seed, rico) { const r = azar(seed), F = new Forma(), b = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); b.push({ p: V(Math.cos(a) * 0.38 * (i ? 1 : 0), 0.32 + r() * 0.16, Math.sin(a) * 0.38 * (i ? 1 : 0)), r: 0.42 + r() * 0.12, m: r() }); } copa(F, r, b, rico ? 6 : 4, rico ? 0.36 : 0.44); return F.geo((rico ? 14 : 10) * 6); }
/** Coirón: penacho de pasto duro. */
function coiron(seed) { const r = azar(seed), F = new Forma(); for (let i = 0; i < 4; i++) { const a = i * 0.785 + r() * 0.4, l = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.52), n = V(-Math.sin(a), 0, Math.cos(a)), t = V(0, 0.36, 0).addScaledVector(n, (r() - 0.5) * 0.2); F.tarjeta(V(0, 0.31, 0).addScaledVector(n, (r() - 0.5) * 0.15), t, l, V(0, 1, 0), 'hebra', [0.55, 1, r()], [1.15, 1, r()]); } return F.geo(); }
/** Un cuadrado de 2,5 m de trigo: hileras cruzadas de tarjetas. */
export function trigo(seed) {
  const r = azar(seed), F = new Forma();
  for (let i = 0; i < 16; i++) { const a = i * 1.1 + r() * 0.5, h = 0.4 + r() * 0.16, l = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.36 + r() * 0.14), x = ((i % 4) - 1.5) * 0.5 + (r() - 0.5) * 0.4, z = (Math.floor(i / 4) - 1.5) * 0.5 + (r() - 0.5) * 0.4, m = 0.88 + r() * 0.24; F.tarjeta(V(x, h - 0.05, z), V((r() - 0.5) * 0.55, h, (r() - 0.5) * 0.55), l, V(0, 1, 0), 'espiga', [0.74 * m, 1, r()], [1.08 * m, 1, r()]); }
  return F.geo();
}

/** Piedra: un elipsoide con ruido y cortes planos, con las caras marcadas. */
function piedra(k) {
  const r = azar(900 + k * 37), N = makeNoise(77 + k), cortes = Array.from({ length: 10 }, (_, i) => { const a = i * 2.4 + r(), y = r() * 1.5 - 0.35; return [V(Math.cos(a), y, Math.sin(a)).normalize(), 0.56 + r() * 0.26]; });
  let g = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = V(), d = V();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i); const n3 = (f) => (N.n2(d.x * f + d.z * 0.7, d.y * f) + N.n2(d.z * f + 5, d.x * f + d.y * 0.6)) * 0.5;
    v.copy(d).multiply(V(1.2, 0.84, 1)).multiplyScalar(1 + n3(1.3) * 0.5); for (const [n, e] of cortes) { const s = v.dot(n) - e; if (s > 0) v.addScaledVector(n, -s * 0.92); }
    v.addScaledVector(d, n3(4) * 0.12); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); const suave = g.attributes.normal.clone(), idx = g.index.array; g = g.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, c = new Float32Array(n.count * 3), q = V();
  for (let i = 0; i < n.count; i++) { d.fromBufferAttribute(n, i); q.fromBufferAttribute(suave, idx[i]); d.multiplyScalar(0.8).addScaledVector(q, 0.2).normalize(); n.setXYZ(i, d.x, d.y, d.z); const s = lerp(0.6, 1.06, smooth(-0.5, 0.5, g.attributes.position.getY(i))); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = s; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.sombra = Infinity; return g;
}
/** Rollo de paja. */
function rollo() {
  const g = new THREE.CylinderGeometry(0.82, 0.82, 1.35, 18, 1).toNonIndexed(); g.rotateZ(Math.PI / 2); g.translate(0, 0.76, 0); g.deleteAttribute('uv');
  const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(lerp(0.55, 1.05, p.getY(i) / 1.6), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.sombra = Infinity; return g;
}

function materialPiedra(U) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ; varying float vArriba; ${NUBES}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvArriba = normalize( mat3( instanceMatrix ) * objectNormal ).y; vQ = ( instanceMatrix * vec4( position, 1. ) ).xyz; vNube = nube( instanceMatrix[ 3 ].xz );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying float vNube, vArriba; uniform sampler2D tDetalle;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 g = vec2( vQ.x + vQ.y * .6, vQ.z - vQ.y * .7 ); float a = texture2D( tDetalle, g / ${(LADO * 0.6).toFixed(2)} ).g, b = texture2D( tDetalle, g.yx / 19. ).g; diffuseColor.rgb *= .1 + a * 1.15 + ( b - .5 ) * 1.1; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .19, .17, .07 ), smoothstep( .5, .72, b + vArriba * .16 ) * smoothstep( .3, .8, vArriba ) * .55 ); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube;');
  };
  m.customProgramCacheKey = () => 'rts-piedra'; return m;
}

/* --------------------------------------------------------------------- siembra */

const CUADRO = 15, APAGADO = new THREE.Color(0.2, 0.21, 0.19), Q4 = new THREE.Quaternion(), EU = new THREE.Euler(), P4 = V(), S4 = V(), M4 = new THREE.Matrix4();

/** Una forma repetida por el campo. Las instancias van ordenadas por cuadro para copiarlas de a tandas. */
class Siembra {
  constructor(grupo, nombre, g, mat, cosas, borde, medio, sombra) {
    this.lado = Math.ceil((borde * 2) / CUADRO); this.borde = borde; const n = cosas.length, L = this.lado, cual = (c) => Math.min(L - 1, Math.max(0, Math.floor((c.z + borde) / CUADRO))) * L + Math.min(L - 1, Math.max(0, Math.floor((c.x + borde) / CUADRO)));
    cosas.sort((a, b) => cual(a) - cual(b)); this.cosas = cosas; this.mat = new Float32Array(n * 16); this.col = new Float32Array(n * 3); this.ini = new Uint32Array(L * L + 1);
    cosas.forEach((c, i) => { this.pone(i); if (Math.max(Math.abs(c.x), Math.abs(c.z)) > medio) c.c.lerp(APAGADO, 0.35).multiplyScalar(0.6); c.c.toArray(this.col, i * 3); this.ini[cual(c) + 1]++; }); for (let i = 0; i < L * L; i++) this.ini[i + 1] += this.ini[i];
    const m = (this.m = new THREE.InstancedMesh(g, mat, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = sombra; m.name = nombre; m.matrixAutoUpdate = false; grupo.add(m);
    // en la sombra alcanza con parte de las hojas
    if (sombra && g.index && g.userData.sombra < g.index.count) { m.onBeforeShadow = () => g.setDrawRange(0, g.userData.sombra); m.onAfterShadow = () => g.setDrawRange(0, Infinity); }
  }
  pone(i) { const c = this.cosas[i]; if (c.oculta) return void this.mat.fill(0, i * 16, i * 16 + 16); Q4.setFromEuler(EU.set(c.rx ?? 0, c.g, c.rz ?? 0, 'YXZ')); if (c.cae) Q4.premultiply(c.cae); M4.compose(P4.set(c.x, c.y, c.z), Q4, S4.set(c.s, c.sy ?? c.s, c.s)).toArray(this.mat, i * 16); }
  /** Copia a la placa las de los cuadros marcados como visibles. */
  llena(cuadros) {
    const M = this.m.instanceMatrix, C = this.m.instanceColor; let k = 0;
    for (let q = 0; q < cuadros.length; ) { let a = cuadros[q], b = a; while (q + 1 < cuadros.length && cuadros[q + 1] === b + 1) { q++; b++; } q++; const i = this.ini[a], j = this.ini[b + 1]; if (j > i) { M.array.set(this.mat.subarray(i * 16, j * 16), k * 16); C.array.set(this.col.subarray(i * 3, j * 3), k * 3); k += j - i; } }
    this.m.count = k; this.m.visible = k > 0; if (!k) return;
    M.clearUpdateRanges(); M.addUpdateRange(0, k * 16); M.needsUpdate = true; C.clearUpdateRanges(); C.addUpdateRange(0, k * 3); C.needsUpdate = true;
  }
}

/** Color de un árbol: familias de verde, amarillo, naranja y rojo que se juntan por manchones. */
export function colorArbol(a, c = new THREE.Color()) {
  const q = (Math.abs(Math.sin(a.x * 12.9 + a.z * 78.2)) * 43758.5) % 1, t = a.tono;
  if (a.tipo === 'seca') return c.setHSL(0.09, 0.09, 0.5 + q * 0.12);
  if (a.tipo === 'alamo') return t < 0.45 ? c.setHSL(0.19 + q * 0.03, 0.5, 0.31 + q * 0.05) : c.setHSL(0.125 + q * 0.02, 0.72, 0.43 + q * 0.06);
  if (t < 0.4) return c.setHSL(0.185 + q * 0.055, 0.42, 0.25 + t * 0.14);
  if (t < 0.52) return c.setHSL(0.115 + q * 0.02, 0.74, 0.42);
  if (t < 0.72) return c.setHSL(0.055 + q * 0.028, 0.8, 0.41);
  return c.setHSL(0.012 + q * 0.022, 0.72, 0.36);
}

export class Plantas {
  constructor(motor, mapa, tDetalle, U) {
    const rico = motor.nivel !== 'baja', alta = motor.nivel === 'alta', B = mapa.borde, N = makeNoise(313 + mapa.semilla), r = N.rnd, y = mapa.alto;
    const g = (this.grupo = new THREE.Group()); g.name = 'plantas'; motor.escena.add(g); this.motor = motor; this.lista = []; this.lado = Math.ceil((B * 2) / CUADRO); this.borde = B; this._cae = [];
    const hojas = materialPlantas({ uT: U.uT, tNubes: U.tNubes }), roca = materialPiedra({ uT: U.uT, tNubes: U.tNubes, tDetalle });
    const pon = (n, geo, m, cosas, sombra) => { if (cosas.length) this.lista.push(new Siembra(g, n, geo, m, cosas, B, mapa.medio, sombra)); };

    const porForma = new Map(), LENGAS = 3, cual = (a, i) => a.tipo === 'lenga' ? 'lenga' + (i % LENGAS) : a.tipo;
    mapa.arboles.forEach((a, i) => { const k = cual(a, i); if (!porForma.has(k)) porForma.set(k, []); porForma.get(k).push({ x: a.x, z: a.z, y: y(a.x, a.z), g: a.giro, s: a.esc * (a.tipo === 'alamo' ? 0.95 : 1.12), c: colorArbol(a), a }); });
    for (let k = 0; k < LENGAS; k++) pon('lenga' + k, lenga([31, 47, 58][k], rico), hojas, porForma.get('lenga' + k) ?? [], true);
    pon('alamo', alamo(19, rico), hojas, porForma.get('alamo') ?? [], true); pon('seca', seca(71), hojas, porForma.get('seca') ?? [], true);
    this.arboles = this.lista.slice();

    // lo que crece solo: matas y coirones, más donde el ruido dice
    const K = Math.ceil((B * 2) / 3), veda = new Uint8Array(K * K), I3 = (v) => Math.min(K - 1, Math.max(0, Math.floor((v + B) / 3)));     // 1 nada crece, 2 orilla
    const disco = (x, z, d, v) => { for (let j = I3(z - d); j <= I3(z + d); j++) for (let i = I3(x - d); i <= I3(x + d); i++) if (Math.hypot((i + 0.5) * 3 - B - x, (j + 0.5) * 3 - B - z) < d && veda[j * K + i] !== 1) veda[j * K + i] = v; };
    for (const p of mapa.arroyo) { disco(p.x, p.z, 15, 2); disco(p.x, p.z, 9, 1); } for (const p of mapa.vias) disco(p.x, p.z, 6.5, 1); for (const c of mapa.caminos) for (const p of c) disco(p.x, p.z, c.ancho / 2 + 2.6, 1);
    for (const c of mapa.casas) disco(c.x, c.z, (c.ancho + c.largo) / 3 + 1.5, 1); for (const b of mapa.bases) disco(b.x, b.z, 46, 1); for (const p of mapa.pueblos) disco(p.x, p.z, 13, 1); for (const q of mapa.campos) disco(q.x, q.z, q.r + 2.5, 1); for (const t of mapa.trigo) for (let u = -t.ancho / 2 - 3; u <= t.ancho / 2 + 3; u += 3) for (let v = -t.largo / 2 - 3; v <= t.largo / 2 + 3; v += 3) disco(t.x + u, t.z + v, 2.4, 1);
    if (mapa.agua) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) if (pelado(mapa, (i + 0.5) * 3 - B, (j + 0.5) * 3 - B)) veda[j * K + i] = 1;
    const que = (x, z) => veda[I3(z) * K + I3(x)];
    const matas = [[], []], co = [], Cc = () => new THREE.Color();
    for (let i = 0, n = 0; i < 40000 && n < (rico ? 4200 : 2400); i++) {
      const x = (r() * 2 - 1) * B, z = (r() * 2 - 1) * B, f = N.fbm(x * 0.022 + 9, z * 0.022, 3), q0 = que(x, z); if (q0 === 1 || (f < r() * 0.42 - 0.12 && q0 !== 2)) continue; n++;
      const s = 0.65 + r() ** 2 * 1.15, q = r(); matas[n % 2].push({ x, z, y: y(x, z) - 0.05, g: r() * 6.283, s, sy: s * (0.8 + r() * 0.3), c: q < 0.72 ? Cc().setHSL(0.17 + r() * 0.06, 0.36, 0.19 + r() * 0.08) : q < 0.9 ? Cc().setHSL(0.085 + r() * 0.03, 0.5, 0.29) : Cc().setHSL(0.03, 0.6, 0.27) });
    }
    for (let i = 0, n = 0; i < 90000 && n < (alta ? 30000 : rico ? 20000 : 7000); i++) {
      const x = (r() * 2 - 1) * B, z = (r() * 2 - 1) * B; if (que(x, z) === 1 || N.fbm(x * 0.05 + 70, z * 0.05, 2) < r() * 0.5 - 0.2) continue; n++;
      const s = 0.55 + r() ** 1.5 * 0.85; co.push({ x, z, y: y(x, z) - 0.03, g: r() * 6.283, s, c: Cc().setHSL(0.115 + r() * 0.045, 0.42, 0.34 + r() * 0.16) });
    }
    matas.forEach((l, k) => pon('mata' + k, mata([5, 6][k], rico), hojas, l, rico)); pon('coiron', coiron(9), hojas, co, false);

    const ro = [[], [], []], hundida = (e) => e * 0.22;
    for (const p of mapa.rocas) ro[p.tipo % 3].push({ x: p.x, z: p.z, y: y(p.x, p.z) + hundida(p.esc), g: p.giro, s: p.esc, sy: p.esc * (0.78 + (p.giro % 0.5)), rx: (p.giro % 0.4) - 0.2, c: Cc().setHSL(0.09, 0.08 + (p.giro % 1) * 0.08, 0.36 + (p.giro % 0.3) * 0.4) });
    ro.forEach((l, k) => pon('piedra' + k, piedra(k), roca, l, true));
    pon('rollo', rollo(), roca, mapa.rollos.map((p) => ({ x: p.x, z: p.z, y: y(p.x, p.z) - 0.05, g: p.giro, s: 1.1, c: Cc().setHSL(0.112, 0.55, 0.47) })), true);
    this._cuadros = []; this._clave = null;
  }

  /** Vehículo que pasa por (x, z) con rumbo (dx, dz): voltea los árboles sueltos que toca. Devuelve cuántos. */
  voltea(x, z, radio, dx, dz) {
    let n = 0; const L = this.lado, i0 = Math.floor((x + this.borde) / CUADRO), j0 = Math.floor((z + this.borde) / CUADRO), cerca = ((x + this.borde) % CUADRO) - CUADRO / 2, cercaZ = ((z + this.borde) % CUADRO) - CUADRO / 2;
    const I = [i0, Math.abs(cerca) > CUADRO / 2 - radio ? i0 + Math.sign(cerca) : -1], J = [j0, Math.abs(cercaZ) > CUADRO / 2 - radio ? j0 + Math.sign(cercaZ) : -1];
    for (const s of this.arboles) for (const j of J) for (const i of I) { if (i < 0 || j < 0 || i >= L || j >= L) continue; for (let k = s.ini[j * L + i]; k < s.ini[j * L + i + 1]; k++) { const c = s.cosas[k]; if (c.caido || c.a.monte || Math.hypot(c.x - x, c.z - z) > radio) continue; c.caido = true; const h = Math.hypot(dx, dz) || 1; this._cae.push({ s, k, t: 0, eje: V(dz / h, 0, -dx / h) }); n++; } }
    return n;
  }

  /** Limpia el cuadrado donde se levanta un edificio: se van las matas, los pastos, las piedritas y los árboles que asomarían por el piso. `m`: medio lado, en metros. */
  despeja(x, z, m) {
    const L = this.lado, I = (v) => Math.min(L - 1, Math.max(0, Math.floor((v + this.borde) / CUADRO))); let n = 0;
    for (const s of this.lista) for (let j = I(z - m); j <= I(z + m); j++) for (let i = I(x - m); i <= I(x + m); i++) for (let k = s.ini[j * L + i]; k < s.ini[j * L + i + 1]; k++) { const c = s.cosas[k]; if (c.oculta || Math.abs(c.x - x) > m || Math.abs(c.z - z) > m) continue; c.oculta = true; s.pone(k); n++; }
    if (n) this._clave = null; return n;
  }

  /** Partida nueva: los árboles que se cayeron vuelven a estar parados, y crece todo lo que se limpió. */
  levanta() { this._cae.length = 0; for (const s of this.lista) s.cosas.forEach((c, k) => { if (c.caido || c.oculta) { c.caido = c.oculta = false; c.cae = null; s.pone(k); } }); this._clave = null; }

  actualiza(dt, quad, toca, clave) {
    if (this._cae.length) { for (const e of this._cae) { e.t += dt; const a = Math.min(1, e.t / 0.85) ** 2.2 * 1.46 - (e.t > 0.85 ? Math.sin(Math.min(1, (e.t - 0.85) / 0.4) * Math.PI) * 0.09 : 0); e.s.cosas[e.k].cae = new THREE.Quaternion().setFromAxisAngle(e.eje, a); e.s.pone(e.k); } this._cae = this._cae.filter((e) => e.t < 1.25); this._clave = null; }
    if (clave === this._clave) return; this._clave = clave;
    const L = this.lado, B = this.borde, C = this._cuadros; C.length = 0; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of quad) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const M = 18, I = (v) => Math.min(L - 1, Math.max(0, Math.floor((v + B) / CUADRO)));
    for (let j = I(z0 - M); j <= I(z1 + M); j++) for (let i = I(x0 - M); i <= I(x1 + M); i++) { const x = i * CUADRO - B, z = j * CUADRO - B; if (toca(x, x + CUADRO, z, z + CUADRO)) C.push(j * L + i); }
    for (const s of this.lista) s.llena(C);
  }
}
