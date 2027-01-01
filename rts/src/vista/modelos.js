import * as THREE from 'three';
import { FACCIONES, cada } from '../facciones/index.js';

/**
 * Modelos livianos de las unidades (los arma tools/modelos/convertir.mjs). Cada .json trae dos niveles de malla y una textura de poses:
 * por cuadro y por hueso, el giro y el corrimiento que lo llevan del reposo a la pose. El sombreador lee dos cuadros y los mezcla, así cada
 * instancia se anima sola sin costo de procesador.
 */
export const TIPOS = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'obr', 'bes'];   // mismo orden que las unidades de nucleo/datos.js
/** Las cuatro del arenero viejo: las usa el banco de tools/modelos. */
export const ARENERO = TIPOS.slice(0, 4);
/** Si a una facción todavía le falta un modelo, con cuál se la dibuja: el obrero como un fusilero que no tira, la bestia como un tanque. */
const SUPLE = { obr: 'fus', bes: 'tan' };

/** Color de bando: se pinta en cascos, hombros, torretas y banderines. */
export const COLORES = cada((F) => F.color);

const ARREGLO = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array };

/** De los bytes del .json (ya sin comprimir) a las mallas y las poses. Lo usan también las pruebas, así miden lo mismo que se dibuja. */
export function leer(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x3155474d) throw new Error('modelo dañado');
  const n = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), b0 = 8 + n;
  const B = (k) => { const [o, l, t] = J.bloques[k], T = ARREGLO[t]; return new T(buf.slice(b0 + o, b0 + o + l * T.BYTES_PER_ELEMENT)); };
  const radio = Math.hypot(...J.caja[0].map((v, k) => Math.max(Math.abs(v), Math.abs(J.caja[1][k])))), esfera = new THREE.Sphere(new THREE.Vector3(), radio);
  const asta = lugarDelBanderin(J, B); let sombra, piso;
  const geos = J.niveles.map(({ v }, i) => {
    const p = B('p' + i), u = B('u' + i), n3 = B('n' + i), h3 = B('h' + i), P = new Float32Array(v * 3), U = new Float32Array(v * 2), N = new Int8Array(v * 4), H = new Uint8Array(v * 4);
    for (let a = 0; a < v; a++) { for (let k = 0; k < 3; k++) { P[a * 3 + k] = J.lo[k] + (p[a * 3 + k] / 65535) * J.esc[k]; N[a * 4 + k] = n3[a * 3 + k]; H[a * 4 + k] = h3[a * 3 + k]; } for (let k = 0; k < 2; k++) U[a * 2 + k] = J.uv[k] + (u[a * 2 + k] / 65535) * J.uv[2 + k]; }
    const A = { P, U, N, H, I: B('i' + i) }; if (J.apoyo && !i) piso = pisada(A, J); if (asta) banderin(A, asta, i ? 2 : 5); if (piso) zocalo(A, J, piso); if (i === 1) sombra = agrupa(A, J.clase === 'infanteria' ? 0.13 : 0.3, (h) => J.partes[h] >= 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(A.P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(A.U, 2));
    g.setAttribute('normal', new THREE.BufferAttribute(A.N, 4, true)); g.setAttribute('aHueso', new THREE.BufferAttribute(A.H, 4));
    g.setIndex(new THREE.BufferAttribute(A.I, 1)); g.boundingSphere = esfera; g.boundingBox = new THREE.Box3(new THREE.Vector3(...J.caja[0]), new THREE.Vector3(...J.caja[1]));
    return g;
  });
  // poses: dos puntos por hueso (giro; corrimiento y a qué parte pertenece), una fila por cuadro
  const q = B('q'), t = B('t'), H = J.huesos, F = J.cuadros, D = new Float32Array(H * F * 8);
  for (let i = 0; i < H * F; i++) { for (let k = 0; k < 4; k++) D[i * 8 + k] = q[i * 4 + k] / 32767; for (let k = 0; k < 3; k++) D[i * 8 + 4 + k] = (t[i * 3 + k] / 32767) * J.mt; D[i * 8 + 7] = J.partes[i % H]; }
  const poses = new THREE.DataTexture(D, H * 2, F, THREE.RGBAFormat, THREE.FloatType); poses.needsUpdate = true;
  return { ...J, geos, poses, D, radio, sombra };
}
/**
 * Una versión más, sólo para tirar sombra: junta los vértices que caen en el mismo cubito y descarta los triángulos que quedaron en nada.
 * Va al final del mismo índice, así no ocupa vértices ni buffers. Devuelve [cuántos índices tiene la malla de siempre, cuántos ésta].
 * `flaco(hueso)`: el cañón, que es más fino que un cubito, va casi como está, con cubitos ocho veces más chicos; si no, el aro entero caía en uno solo y la sombra salía sin caño.
 */
function agrupa(A, paso, flaco) {
  const n = A.I.length, V = A.P.length / 3, casa = new Map(), de = new Int32Array(V).fill(-1), I = [], vistos = new Set();
  const clave = (v) => { const p = flaco(A.H[v * 4]) && !A.H[v * 4 + 3] ? paso / 8 : paso; let k = A.H[v * 4] * 4 + A.H[v * 4 + 3]; for (let q = 0; q < 3; q++) k = k * 512 + Math.round(A.P[v * 3 + q] / p) + 256; return k; };
  for (let v = 0; v < V; v++) { const k = clave(v), c = casa.get(k); if (c) { c.s++; for (let q = 0; q < 3; q++) c.m[q] += A.P[v * 3 + q]; } else casa.set(k, { s: 1, m: [A.P[v * 3], A.P[v * 3 + 1], A.P[v * 3 + 2]], d: 1e9, v }); }
  for (let v = 0; v < V; v++) { const c = casa.get(clave(v)), d = Math.hypot(...c.m.map((m, q) => m / c.s - A.P[v * 3 + q])); if (d < c.d) { c.d = d; c.v = v; } }   // queda el más cercano al medio
  for (let v = 0; v < V; v++) de[v] = casa.get(clave(v)).v;
  for (let t = 0; t < n; t += 3) { const T = [de[A.I[t]], de[A.I[t + 1]], de[A.I[t + 2]]]; if (T[0] === T[1] || T[1] === T[2] || T[0] === T[2]) continue; const k = Math.min(...T) * 2 ** 32 + Math.max(...T) * 65536 + T[0] + T[1] + T[2] - Math.min(...T) - Math.max(...T); if (vistos.has(k)) continue; vistos.add(k); I.push(...T); }
  const u = new Uint16Array(n + I.length); u.set(A.I); u.set(I, n); A.I = u; return [n, I.length];
}

/* ------------------------------------------------------------------ banderín */
/** Dónde se planta en un vehículo: atrás y a un costado del techo de la torreta, o del casco si la torreta es chica. */
function lugarDelBanderin(J, B) {
  if (J.clase !== 'vehiculo') return null;
  const p = B('p0'), h = B('h0'), n = p.length / 3, pos = (i, k) => J.lo[k] + (p[i * 3 + k] / 65535) * J.esc[k], largo = (q) => { let a = 1e9, b = -1e9, w = 0; for (let i = 0; i < n; i++) if (J.partes[h[i * 3]] === q) { a = Math.min(a, pos(i, 2)); b = Math.max(b, pos(i, 2)); w = Math.max(w, Math.abs(pos(i, 0))); } return [a, b, w]; };
  const t = largo(2), q = t[1] - t[0] > 1.6 ? 2 : 1, [a, b, w] = q === 2 ? t : largo(1); if (!(b > a)) return null;
  // desde arriba, el primer lugar cerca de esa esquina donde haya techo
  const I = B('i0'); let x, z, y = -1, hueso = 0;
  for (const [fx, fz] of [[0.62, 0.1], [0.55, 0.16], [0.45, 0.12], [0.62, 0.22], [0.4, 0.25], [0.2, 0.2], [0, 0.3]]) {
    x = w * fx; z = b - (b - a) * fz;
    for (let t = 0; t < I.length; t += 3) {
      const [i, j, k] = [I[t], I[t + 1], I[t + 2]]; if (J.partes[h[i * 3]] !== q) continue; const X = [i, j, k].map((v) => pos(v, 0) - x), Z = [i, j, k].map((v) => pos(v, 2) - z), d = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (Math.abs(d) < 1e-4) continue;
      const u = (X[2] * Z[0] - X[0] * Z[2]) / d, v = (X[0] * Z[1] - X[1] * Z[0]) / d; if (u < 0 || v < 0 || u + v > 1) continue; const alto = pos(i, 1) * (1 - u - v) + pos(j, 1) * u + pos(k, 1) * v; if (alto > y) { y = alto; hueso = h[i * 3]; }
    }
    if (y > 0) break;
  }
  if (y < 0) return null; const k = J.tipo === 'bes' ? 1.35 : J.tipo === 'tan' ? 1 : 0.85; return { x, y: y - 0.06, z, hueso, alto: 1.6 * k, ancho: 1.05 * k, caida: 0.62 * k };
}
/** Agrega asta y paño. En estos vértices las uv no son de textura: llevan qué tan lejos del asta está el punto, y aHueso.w dice qué es (1 paño, 2 asta, 3 zócalo). */
function banderin(A, { x, y, z, hueso, alto, ancho, caida }, n) {
  const P = [], U = [], N = [], H = [], I = [], v0 = A.P.length / 3, v = (a, b, c, u, w, q, nx, ny, nz) => { P.push(a, b, c); U.push(u, w); N.push(nx, ny, nz, 0); H.push(hueso, hueso, 0, q); return v0 + P.length / 3 - 1; };
  const r = 0.035, base = [0, 1, 2].map((k) => { const a = k * 2.094; return [v(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, 0, 2, Math.cos(a) * 127, 0, Math.sin(a) * 127), v(x + Math.cos(a) * r, y + alto, z + Math.sin(a) * r, 0, 1, 2, Math.cos(a) * 127, 0, Math.sin(a) * 127)]; });
  for (let k = 0; k < 3; k++) { const [a, b] = base[k], [c, d] = base[(k + 1) % 3]; I.push(a, b, c, c, b, d); }
  for (const lado of [1, -1]) {
    // las dos caras miran para arriba: así el paño queda siempre bien iluminado
    const f = Array.from({ length: n + 1 }, (_, k) => { const u = k / n, q = caida * (1 - 0.25 * u); return [v(x, y + alto, z + u * ancho, u * ancho, 1, 1, lado * 60, 105, 20), v(x, y + alto - q, z + u * ancho, u * ancho, 0, 1, lado * 60, 105, 20)]; });
    for (let k = 0; k < n; k++) { const [a, b] = f[k], [c, d] = f[k + 1]; if (lado > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, c, b, d); }
  }
  agrega(A, P, U, N, H, I);
}
function agrega(A, P, U, N, H, I) {
  const une = (T, a, b) => { const o = new T(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  A.P = une(Float32Array, A.P, P); A.U = une(Float32Array, A.U, U); A.N = une(Int8Array, A.N, N); A.H = une(Uint8Array, A.H, H); A.I = une(Uint16Array, A.I, I);
}
/**
 * Dónde va el zócalo. Un tanque es una oruga de punta a punta; una bestia puede andar en cuatro carros, tener adelante una pala que llega al piso o rodar sobre gomas, y ahí la caja corrida se veía como una losa.
 * De su malla de cerca, cada cuarto de metro a lo largo: `tramos` [desde, hasta] son los lugares donde hay oruga tocando el piso (lo que apoya menos de dos metros y medio es una goma y ya se ve entera), y `medio`, hasta qué ancho la tapa el casco desde arriba.
 */
function pisada(A, J) {
  const { x0, x1, z0, z1 } = J.apoyo; if (J.tipo !== 'bes') return { x0, x1, z0, z1, medio: x0, tramos: [[z0, z1]] };
  const q = 0.25, W = 64, toca = new Set(), cruza = new Set(), techo = new Set(), tramos = [], { floor, min, max, abs } = Math;
  for (let t = 0; t < A.I.length; t += 3) {
    const v = [A.I[t], A.I[t + 1], A.I[t + 2]], [X, Y, Z] = [0, 1, 2].map((k) => v.map((i) => A.P[i * 3 + k])); if (v.some((i) => J.partes[A.H[i * 4]] > 1)) continue;
    const a = floor(min(...Z) / q), b = floor((max(...Z) - 1e-4) / q);
    if (min(...Y) < 0.35) for (let k = a; k <= b; k++) (min(...X.map(abs)) < x0 - 0.5 ? cruza : toca).add(k);   // lo que cruza por el medio no es oruga: es una pala
    else { const d = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (abs(d) > 1e-4) for (let k = a; k <= b; k++) for (let c = floor(min(...X) / q); c <= floor(max(...X) / q); c++) { const x = (c + 0.5) * q, z = (k + 0.5) * q, u = ((X[2] - X[1]) * (z - Z[1]) - (Z[2] - Z[1]) * (x - X[1])) / d, w = ((X[0] - X[2]) * (z - Z[2]) - (Z[0] - Z[2]) * (x - X[2])) / d; if (u >= 0 && w >= 0 && u + w <= 1) techo.add(k * W + c); } }
  }
  const K = [...toca].filter((k) => !cruza.has(k)).sort((a, b) => a - b); for (let i = 0, j; i < K.length; i = j) { for (j = i + 1; K[j] === K[j - 1] + 1; j++); const a = K[i] * q, b = (K[j - 1] + 1) * q; if (b - a > 2.5) tramos.push([a < z0 ? z0 : a + 0.35, b > z1 ? z1 : b - 0.35]); }
  if (!tramos.length) return null; const a = tramos[0][0], b = tramos.at(-1)[1]; let medio = x0; for (let k = floor(a / q) + 1; k < floor(b / q); k++) for (let c = 0; (c + 1) * q <= medio; c++) if (!techo.has(k * W + c) || !techo.has(k * W - 1 - c)) medio = c * q;
  return { x0, x1, z0: a, z1: b, medio, tramos };
}
/** Las mallas livianas no traen la panza ni lo que queda detrás de los faldones: unas cajas negras ahí abajo tapan la luz y el vehículo se ve apoyado (aHueso.w = 3). */
function zocalo(A, J, { x0, x1, z0, z1, medio, tramos }) {
  const oruga = J.tipo === 'tan' || J.tipo === 'bes', b = Math.max(0, J.partes.indexOf(0)), P = [], N = [], I = [], v0 = A.P.length / 3;
  const caja = (a, c, y, h, z0, z1) => { for (const [n, u, v] of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) for (const s of [0, 1]) { const lo = [a, y, z0], hi = [c, h, z1], q = v0 + P.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = []; p[n] = s ? hi[n] : lo[n]; p[u] = i ? hi[u] : lo[u]; p[v] = j ? hi[v] : lo[v]; P.push(...p); const m = [0, 0, 0, 0]; m[n] = s ? 127 : -127; N.push(...m); } I.push(...(s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((k) => q + k)); } };
  if (oruga) { for (const s of [1, -1]) { const e = [s * (x0 + 0.03), s * (x1 - 0.06)].sort((p, q) => p - q); for (const [a, c] of tramos) caja(e[0], e[1], 0, 0.55, a, c); } if (medio > 0) caja(-medio, medio, 0.32, 0.6, z0, z1); } else caja(-x0 * 0.92, x0 * 0.92, 0.3, 0.65, z0 + 0.35, z1 - 0.35);
  const n = P.length / 3, U = []; for (let i = 0; i < n; i++) U.push(oruga ? P[i * 3 + 2] : 0, P[i * 3 + 1]);   // en vez de textura: lugar a lo largo y alto, para dibujar el rodado
  agrega(A, P, U, N, Array.from({ length: n }, () => [b, b, 0, 3]).flat(), I);
}

/* ------------------------------------------------------------------ sombreador */
/** Reloj de los paños; lo mueve Unidades. */
export const RELOJ = { value: 0 };
/**
 * Datos por instancia.
 *   infantería  iA: cuadro, otro cuadro, mezcla, torsión del torso
 *   vehículos   iA: cuadro de marcha, giro de la torreta, alza del cañón (rad), retroceso (m) · iC: torreta volada (corrimiento y tumbo)
 *   todos       iB: cabeceo adelante, de costado, quemado (0-1), golpe (0-1). En la infantería el primero es cuánto se echa atrás desde la cintura (el Antiaéreo, que apunta al cielo)
 *               el tercero, bajo cero, es el que se quedó sin luz (`apaga`, en unidades.js): de 0 a -1 se apaga y se le cae el cuerpo, en -1 duerme, y de -1 a -2 se levanta y parpadea hasta prenderse
 */
const VERTICE = /* glsl */`
attribute vec4 aHueso; attribute vec4 iA; attribute vec4 iB;
#ifndef INFANTERIA
attribute vec4 iC;
#endif
uniform highp sampler2D uPoses; uniform vec3 uTorre, uCanon, uCasco; uniform float uCuadros, uT, uCae;
varying vec4 vDato;
vec3 rota(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void hueso(int h, int f0, int f1, float k, vec3 p0, vec3 n0, out vec3 p, out vec3 n, out float parte) {
  vec4 q = texelFetch(uPoses, ivec2(h * 2, f0), 0), t = texelFetch(uPoses, ivec2(h * 2 + 1, f0), 0);
  if (k > 0.) { vec4 r = texelFetch(uPoses, ivec2(h * 2, f1), 0); if (dot(q, r) < 0.) r = -r; q = normalize(mix(q, r, k)); t = mix(t, texelFetch(uPoses, ivec2(h * 2 + 1, f1), 0), k); }
  p = rota(q, p0) + t.xyz; n = rota(q, n0); parte = t.w;
}
void ejeX(inout vec3 v, float a) { float s = sin(a), c = cos(a); v.yz = vec2(c * v.y - s * v.z, s * v.y + c * v.z); }
void ejeY(inout vec3 v, float a) { float s = sin(a), c = cos(a); v.xz = vec2(c * v.x + s * v.z, c * v.z - s * v.x); }
void ejeZ(inout vec3 v, float a) { float s = sin(a), c = cos(a); v.xy = vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void animar(inout vec3 p, inout vec3 n) {
#ifndef INFANTERIA
  if (aHueso.w > .5 && aHueso.w < 2.5) {
    if (iB.z > .25) { p = vec3(0.); return; }              // los restos no llevan banderín
    if (aHueso.w < 1.5) { float d = uv.x, f = uT * 7. - d * 4.2 + instanceMatrix[3].x + instanceMatrix[3].z; p.x += sin(f) * .16 * d; p.y += cos(f * .7) * .05 * d; n.x += cos(f) * .35; }
  }
#endif
  vec3 p0 = p, n0 = n; float parte, ap = iB.z < 0. ? 1. - abs(1. + iB.z) : 0., caido = ap * ap * (3. - 2. * ap);
#ifdef INFANTERIA
  int f0 = int(iA.x), f1 = int(iA.y); float k = iA.z;
#else
  int f0 = int(iA.x), f1 = f0 + 1 >= int(uCuadros) ? 0 : f0 + 1; float k = fract(iA.x);
#endif
  hueso(int(aHueso.x), f0, f1, k, p0, n0, p, n, parte);
  if (aHueso.z > 0.) { vec3 p2, n2; float b; hueso(int(aHueso.y), f0, f1, k, p0, n0, p2, n2, b); float w = aHueso.z / 255.; p = mix(p, p2, w); n = normalize(mix(n, n2, w)); parte = mix(parte, b, w); }
#ifdef INFANTERIA
  if (iB.x > 0. && parte > 0.) { p.y -= .95; ejeX(p, iB.x * parte); ejeX(n, iB.x * parte); p.y += .95; }
  if (parte > 0.) { ejeY(p, iA.w * parte); ejeY(n, iA.w * parte); }
  if (caido > 0. && parte > 0.) {                            // se dobla por la cintura hacia adelante, y la cabeza cae sobre el pecho
    float c = -.7 * caido * smoothstep(1.5, 1.58, p0.y) * step(abs(p0.x), .22), a = -.6 * caido * parte; if (c < 0.) { p.y -= 1.52; ejeX(p, c); ejeX(n, c); p.y += 1.52; }
    p.y -= .95; ejeX(p, a); ejeX(n, a); p.y += .95 - .06 * caido * parte;
  }
#else
  if (parte > 3.5) p.z += iA.w;
  if (parte > 2.5) { p -= uCanon; ejeX(p, iA.z); ejeX(n, iA.z); p += uCanon; }
  if (parte > 1.5) {
    p -= uTorre; ejeY(p, iA.y); ejeY(n, iA.y);
    if (iC.w != 0.) { ejeX(p, iC.w); ejeX(n, iC.w); ejeZ(p, iC.w * .6); ejeZ(n, iC.w * .6); }
    p += uTorre + iC.xyz;
  }
  if (caido > 0. && parte > .5) p.y -= uCae * caido;
  if (parte > .5) { p -= uCasco; ejeX(p, iB.x); ejeX(n, iB.x); ejeZ(p, iB.y); ejeZ(n, iB.y); p += uCasco; }
#endif
  // la luz se va antes que el cuerpo; al volver parpadea mientras se levanta, y queda recién al final
  float luz = iB.z > -1. ? 1. - smoothstep(0., .3, ap) : iB.z < -1.72 ? 1. : iB.z < -1.12 ? step(.62, fract(sin(floor(uT * 15.) * 12.99 + instanceMatrix[3].x) * 437.5)) : 0.;
  vDato = vec4(iB.z < 0. ? luz - 1. : iB.z, iB.w, p.y, aHueso.w);
}`;

const conPoses = (sh, u) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERTICE); };

/** Cuántos metros se le baja el casco a la que se queda sin luz: la que camina se sienta entre las patas, y la que vuela baja entera (unidades.js). */
const CAE = { bes: 0.9, nav: 0 };
/** Material de una unidad y su par para la sombra. `m`: modelo; `color`: el del bando; `T`: texturas. */
export function materiales(m, T, color) {
  const inf = m.clase === 'infanteria', v3 = (a) => ({ value: new THREE.Vector3(...(a ?? [0, 0, 0])) });
  const u = { uPoses: { value: m.poses }, uTorre: v3(m.torre), uCanon: v3(m.canon), uCasco: v3(m.casco), uCuadros: { value: m.cuadros }, uT: RELOJ, uBando: { value: new THREE.Color(color) }, uDatos: { value: T.m }, uBrillo: { value: 1 }, uCae: { value: CAE[m.tipo] ?? 0.12 }, uPie: { value: inf ? 0.75 : 1.1 } };
  const defines = inf ? { INFANTERIA: 1 } : {};
  const mat = new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n ?? null, roughness: 1, metalness: 0, shadowSide: THREE.DoubleSide });
  mat.defines = { ...mat.defines, ...defines }; mat.name = 'unidad-' + m.nombre;
  mat.onBeforeCompile = (sh) => {
    conPoses(sh, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal), pose0 = vec3(position); animar(pose0, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = pose0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDatos; uniform vec3 uBando; uniform float uBrillo, uPie; varying vec4 vDato; vec4 datos;\n/** Ruedas y oruga insinuadas en el zócalo. */\nvec3 rodado(vec2 p) { if (p.x == 0.) return vec3(.006); float d = length(vec2((fract(p.x * 1.12) - .5) / 1.12, p.y - .3)), o = step(p.y, .09); return mix(vec3(.007), vec3(.062, .05, .036), max(o, (1. - smoothstep(.23, .28, d)) * (.55 + .45 * step(.1, d)))); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
datos = texture2D(uDatos, vMapUv); float quema = max(0., vDato.x), duerme = max(0., -vDato.x);
if (vDato.w > .5) { datos = vec4(0., 1., 0., 0.); diffuseColor.rgb = vDato.w > 2.5 ? rodado(vMapUv) : vDato.w > 1.5 ? vec3(.02) : uBando * (vMapUv.y < .3 ? .35 : 1.); }
{ float l = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
#ifdef INFANTERIA
  diffuseColor.rgb = diffuseColor.rgb * (1. + 1.4 * (1. - smoothstep(0., .35, l))) + .03;   // la ropa oscura se pierde contra el pasto
  diffuseColor.rgb = mix(diffuseColor.rgb, uBando * (.95 + .5 * sqrt(l)), datos.b);
#else
  diffuseColor.rgb = mix(diffuseColor.rgb, uBando * (.45 + .45 * sqrt(l)), datos.b);
#endif
  diffuseColor.rgb *= mix(.5, 1., smoothstep(0., uPie, vDato.z));                       // contra el piso llega menos luz
  float h = texture2D(uDatos, vMapUv * 2.3).g;
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.012, .012, .013), vec3(.058, .046, .038), h * h * h) * (.55 + 1.5 * sqrt(l)), quema);
  if (duerme > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)) * vec3(.17, .19, .23), duerme * .92); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(datos.g, .95, quema);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * smoothstep(.55, .9, datos.r) * 2.2 * uBrillo * (1. - quema - duerme) + (diffuseColor.rgb * .9 + vec3(.09, .045, .015)) * vDato.y;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vDato.w > .5) normal = normalize(vNormal);')
      // filo del color del bando, sólo por arriba
      .replace('#include <opaque_fragment>', `{ float b = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), a = smoothstep(.0, .7, dot(normal, viewMatrix[1].xyz)); outgoingLight += uBando * b * b * a * ${inf ? '.9' : '.3'} * (1. - quema - duerme) * step(vDato.w, 2.5); }
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'unidad' + (inf ? '-inf' : '-veh') + (T.n ? '-n' : '');
  const som = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  som.defines = { ...som.defines, ...defines };
  som.onBeforeCompile = (sh) => {
    conPoses(sh, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position), nada = vec3(0., 1., 0.); animar(transformed, nada);')
      // la malla no tiene panza: se corre la sombra 25 cm hacia abajo para que no se manche sola
      .replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += .25 * abs(projectionMatrix[2][2]) * gl_Position.w;');
  };
  som.customProgramCacheKey = () => 'unidad-sombra' + (inf ? '-inf' : '-veh');
  return { mat, som, u };
}

/* ------------------------------------------------------------------ carga */
export class Modelos {
  /** `prestados`: lo que faltaba y con qué se dibuja, como { FCU_bes: 'FCU_tan' }. */
  constructor(base) { this.base = base; this.facs = []; this.m = {}; this.tex = {}; this.prestados = {}; }

  /**
   * Baja lo que hace falta para que peleen esas facciones. `alProgresar(0-1)`.
   * `propias`: además, las que sólo tiene con sus reglas y ya están hechas (`propio.unidades`); la que falle se dibuja con otra, ver suyas.js. `tipos`: qué unidades (por omisión, todas); `normales`: con relieve fino (en calidad baja se puede ahorrar); `ya`: otros Modelos, de los que se toma sin bajar lo que sirva.
   */
  static async traer(facs, alProgresar, { base = 'unidades/', tipos: piden = TIPOS, normales = true, ya = null, propias = false } = {}) {
    const tipos = piden.filter((t) => TIPOS.includes(t)), suyas = (f) => [...piden.filter((t) => !TIPOS.includes(t)), ...(propias ? FACCIONES[f]?.propio?.unidades ?? [] : [])];
    const M = new Modelos(base), hay = (f) => ya?.facs.includes(f); M.facs = [...facs]; for (const f of facs) if (hay(f)) for (const k of ['m', 'tex', 'prestados']) for (const n in ya[k]) if (n.startsWith(f + '_')) M[k][n] = ya[k][n];
    const F = [...new Set(facs)].filter((f) => !hay(f)), capas = normales ? ['c', 'm', 'n'] : ['c', 'm'], de = (f, t) => f + '_' + (t === 'fus' || t === 'at' ? 'inf' : t), pide = (j) => capas.map(async (c) => { (M.tex[j] ??= {})[c] = await imagen(base + j + '_' + c + '.webp', c === 'c'); uno(); });
    // las texturas se piden sin esperar a la malla, salvo las de los que pueden faltar
    const juegos = [...new Set(F.flatMap((f) => tipos.filter((t) => !SUPLE[t]).map((t) => de(f, t))))], falta = [], total = F.reduce((s, f) => s + suyas(f).length, 0) + F.length * tipos.length + (juegos.length + F.length * tipos.filter((t) => SUPLE[t]).length) * capas.length; let k = 0; const uno = (n = 1) => alProgresar?.(Math.min(1, (k += n) / total));
    const abre = async (r) => { const b = atob((await r.json()).gzip), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i); return leer(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
    await Promise.all([
      ...juegos.flatMap(pide),
      ...F.flatMap((f) => tipos.map(async (t) => {
        const n = f + '_' + t, r = await fetch(base + n + '.json'); if (r.status === 404 && SUPLE[t]) { falta.push([f, t]); return uno(1 + capas.length); } if (!r.ok) throw new Error('no se pudo bajar ' + n);
        M.m[n] = await abre(r); uno();
        if (SUPLE[t]) await Promise.all(pide(M.m[n].tex));
      })),
      // las texturas de las suyas son las que diga su modelo: casi siempre las del Tanque o las del Explorador, que ya vienen
      ...F.flatMap((f) => suyas(f).map(async (t) => { const n = f + '_' + t, r = await fetch(base + n + '.json'); if (!r.ok) { console.warn('falta el modelo ' + n); return uno(); } const m = await abre(r); if (!M.tex[m.tex] && !juegos.includes(m.tex)) await Promise.all(pide(m.tex)); M.m[n] = m; uno(); })),
    ]);
    for (const [f, t] of falta) if (M.m[f + '_' + SUPLE[t]]) { M.m[f + '_' + t] = M.m[f + '_' + SUPLE[t]]; M.prestados[f + '_' + t] = f + '_' + SUPLE[t]; }
    return M;
  }

  /** `salvo`: otros Modelos que se siguen usando; lo que comparten con éstos queda. */
  soltar(salvo = null) { const van = new Set(Object.values(this.m)), quedan = new Set(Object.values(salvo?.m ?? {})); for (const m of van) if (!quedan.has(m)) { for (const g of m.geos) g.dispose(); m.poses.dispose(); } for (const t in this.tex) if (salvo?.tex[t] !== this.tex[t]) for (const x of Object.values(this.tex[t])) x.dispose(); this.m = {}; this.tex = {}; }
}

async function imagen(url, srgb) {
  const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url;    // si los archivos vienen de otro servidor, sin crossOrigin la placa los rechaza
  await img.decode();                                                       // si no baja, falla acá y se avisa; y nadie sale sin textura
  const t = new THREE.Texture(img); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}
