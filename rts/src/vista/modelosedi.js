import * as THREE from 'three';
import { COLORES } from './modelos.js';
import { FACCIONES, PRESTA } from '../facciones/index.js';
import { insignias } from './etapas.js';

/**
 * Mallas y pinturas de los edificios (las arma tools/edificios/convertir.mjs). Todos los edificios de todos los bandos van en una sola malla larga y todas las pinturas
 * en una sola textura de capas: así una base entera sale en un dibujo, y otro para la sombra. Cada edificio es un tramo del índice; qué tramos se dibujan lo decide edificios.js.
 *
 *   const M = await ModelosEdi.traer(['EFE', 'ASC'], alProgresar);  M.m.EFE_centro → { desde, n, grueso, caja, alto, fila, partes, bocas, retro }
 * Con `propias` baja además XXX_p.json, los que esa facción sólo tiene con sus reglas, si dice que los hay (`propio.modelos`): se suman a los suyos y tapan al que se llame igual. Sin eso no se pide nada de más.
 * Lo del agua (public/campo/mar.json, de tools/edificios/mar.mjs) no baja acá: lo pide `conMar()` la vista de un mapa con agua, y se suma al final de la misma malla. En la Estepa no se pide nada.
 * Los que una facción todavía no tiene se dibujan con los de PRESTA (con el color propio) y quedan anotados en `M.prestados`: { FCU_centro: 'EFE_centro' }. Mientras falten, baja un juego de más.
 */
/** Los que cada facción hace a su manera; el pueblo, la obra, la grúa y los escombros son comunes. */
const CAPA = { obra: 0, bandera: 11, zinc: 13, viga: 14, foco: 15, cano: 5, bando: 17 };   // el lugar en la hoja común de las pinturas que usa etapas.js: el orden de COMUN en tools/edificios/pintura.mjs
export const PLANOS = ['centro', 'vivienda', 'huerta', 'deposito', 'cuartel', 'fabrica', 'arsenal', 'pista', 'nido', 'canon'];
const PEDAZO = 256, COLUMNAS = 2, PARTES = 16, DE_MAS = 24;    // puntos por pintura; pinturas por fila de la hoja; partes móviles como mucho en un edificio; filas de la tabla de partes que quedan libres para lo que se sume después (lo del agua)
const ARREGLOS = [Uint16Array, Int8Array, Uint16Array, Uint8Array, Uint16Array], POR = [3, 3, 2, 4, 1];
/** De nadie: gris arena. Y el que juega contra su misma facción va en amarillo, como su tropa. */
export const NADIE = 0xa39c8a, GEMELO = 0xffd23c;
export const colorDe = (facs, b) => new THREE.Color(b > 1 ? NADIE : b === 1 && facs[0] === facs[1] ? GEMELO : COLORES[facs[b]] ?? 0xffffff);

/** null: ese juego todavía no existe. */
async function malla(url) {
  const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error('no se pudo bajar ' + url); const b = atob((await r.json()).gzip), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i);
  const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x3145474d) throw new Error('edificios dañados: ' + url);
  const n = dv.getUint32(4, true); return { J: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), buf, desde: 8 + n };
}
/** Lo del agua, una vez por página: lo comparten todas las partidas. */
let DEL_MAR = null;
async function imagen(url) { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = url; await i.decode(); return i; }
/** Corta la hoja en pedazos y los apila en `D` a partir de la capa `c0`. */
function apila(img, D, lado, c0, capas) {
  const c = document.createElement('canvas'), W = (c.width = lado * COLUMNAS), H = (c.height = lado * Math.ceil(capas / COLUMNAS)), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); const P = g.getImageData(0, 0, W, H).data, f = lado * 4;
  for (let k = 0; k < capas; k++) { const x = (k % COLUMNAS) * f, y = Math.floor(k / COLUMNAS) * lado; for (let j = 0; j < lado; j++) D.set(P.subarray((y + j) * W * 4 + x, (y + j) * W * 4 + x + f), ((c0 + k) * lado + j) * f); }
}
function textura(D, lado, capas, srgb) { const t = new THREE.DataArrayTexture(D, lado, lado, capas); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }

export class ModelosEdi {
  constructor() { this.facs = []; this.m = {}; this.prestados = {}; this.crudo = {}; this.version = 0; }

  /** Baja lo común y lo de esas facciones. `alProgresar(0-1)`. `ya`: otros ModelosEdi, para no bajar de nuevo lo que comparten; la malla y la hoja de capas se arman enteras igual, porque van juntas. */
  static async traer(facs, alProgresar, { base = 'edificios/', ya = null, propias = false } = {}) {
    const M = new ModelosEdi(), juegos = ['comun', ...new Set(facs)], suyos = propias ? juegos.filter((f) => FACCIONES[f]?.propio?.modelos) : []; M.facs = [...facs]; let k = 0; const uno = (v) => { alProgresar?.(Math.min(1, ++k / (juegos.length * 3 + suyos.length))); return v; };
    const junta = (l) => Promise.all(l.map(async (j) => (M.crudo[j] = ya?.crudo[j] ?? await (async () => { const [a, c, m] = await Promise.all([malla(`${base}${j}.json`).then(uno), ...['c', 'm'].map((q) => imagen(`${base}${j}_${q}.webp`).then(uno, (e) => e))]); if (a && !(c.width && m.width)) throw new Error('no se pudieron bajar las pinturas de ' + j); return a && { j, ...a, c, m }; })())));
    await Promise.all([junta(juegos), ...suyos.map(async (f) => { const p = f + '_p', a = ya?.crudo[p] ?? await malla(`${base}${p}.json`).then(uno); M.crudo[p] = a && { ...a, j: f }; })]); const falta = juegos.slice(1).flatMap((f) => PLANOS.filter((p) => !M.crudo[f]?.J.modelos[p]).map((p) => [f, p])); if (falta.length && !M.crudo[PRESTA]) await junta([PRESTA]);
    const L = [...juegos, ...(juegos.includes(PRESTA) || !falta.length ? [] : [PRESTA])].map((j) => M.crudo[j]).filter(Boolean).map((l) => ({ ...l })); if (!M.crudo.comun) throw new Error('no se pudieron bajar los edificios');
    const van = [...L]; let nv = 0, ni = 0, nf = 0, nc = 0; for (const l of L) { l.capa = nc; nc += l.J.capas; for (const m of Object.values(l.J.modelos)) { nv += m.v; ni += m.i; nf++; } } for (const f of suyos) { const p = M.crudo[f + '_p'], l = L.find((q) => q.j === f); if (!p || !l) continue; van.push({ ...p, capa: l.capa }); for (const m of Object.values(p.J.modelos)) { nv += m.v; ni += m.i; nf++; } } const suyas = insignias(CAPA); for (const m of suyas) { nv += m.v; ni += m.i; nf++; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2), D = new Uint8Array(nv * 4), I = new Uint32Array(ni), F = new Float32Array(PARTES * 2 * (nf + DE_MAS) * 4), comunes = L[0].J.capas; let v0 = 0, i0 = 0, fila = 0;
    for (const l of van) for (const [nombre, m] of Object.entries(l.J.modelos)) {
      const B = m.bloques.map((o, q) => { const T = ARREGLOS[q], n = POR[q] * (q === 4 ? m.i : m.v); return new T(l.buf.slice(l.desde + o, l.desde + o + n * T.BYTES_PER_ELEMENT)); }), corre = l.capa ? l.capa - comunes : 0;
      for (let i = 0; i < m.v; i++) { const a = v0 + i; for (let q = 0; q < 3; q++) { P[a * 3 + q] = m.lo[q] + (B[0][i * 3 + q] / 65535) * m.e[q]; N[a * 4 + q] = B[1][i * 3 + q]; D[a * 4 + q] = B[3][i * 4 + q]; } if (D[a * 4] >= comunes) D[a * 4] += corre; for (let q = 0; q < 2; q++) U[a * 2 + q] = m.uv[q] + (B[2][i * 2 + q] / 65535) * m.uv[2 + q]; }
      for (let i = 0; i < m.i; i++) I[i0 + i] = B[4][i] + v0;
      if (m.partes.length > PARTES) throw new Error(nombre + ': demasiadas partes'); m.partes.forEach((q, i) => F.set([...q.p, q.k, q.eje ?? 1, q.v ?? 0, 0, 0], (fila * PARTES + i) * 8));
      const [a, b] = m.caja, r = Math.hypot(Math.max(-a[0], b[0]), Math.max(-a[2], b[2])); M.m[l.capa ? l.j + '_' + nombre : nombre] = { nombre, desde: i0, n: m.i, grueso: m.grueso, caja: m.caja, alto: b[1], medio: b[1] / 2, radio: Math.hypot(r, b[1] / 2), fila, partes: m.partes, bocas: m.bocas, retro: m.retro, eje: m.partes.find((q) => q.k === 1)?.p ?? null };
      v0 += m.v; i0 += m.i; fila++;
    }
    for (const m of suyas) {
      P.set(m.P, v0 * 3); N.set(m.N, v0 * 4); U.set(m.U, v0 * 2); D.set(m.D, v0 * 4); m.I.forEach((q, i) => { I[i0 + i] = q + v0; }); m.partes.forEach((q, i) => F.set([...q.p, q.k, q.eje ?? 1, q.v ?? 0, 0, 0], (fila * PARTES + i) * 8));
      const [a, b] = m.caja, r = Math.hypot(Math.max(-a[0], b[0]), Math.max(-a[2], b[2])); M.m[m.nombre] = { nombre: m.nombre, desde: i0, n: m.i, grueso: m.i, caja: m.caja, alto: b[1], medio: b[1] / 2, radio: Math.hypot(r, b[1] / 2), fila, partes: m.partes, bocas: [], retro: 0, eje: null }; v0 += m.v; i0 += m.i; fila++;
    }
    for (const [f, p] of falta) { M.m[f + '_' + p] = M.m[PRESTA + '_' + p]; M.prestados[f + '_' + p] = PRESTA + '_' + p; }
    M.D = { P, N, U, D, I }; M.partes = new THREE.DataTexture(F, PARTES * 2, nf + DE_MAS, THREE.RGBAFormat, THREE.FloatType); M.partes.needsUpdate = true; M.capas = nc; M.filas = nf; M.comunes = comunes; M.capaDe = Object.fromEntries(L.map((l) => [l.j, l.capa]));
    const C = new Uint8Array(PEDAZO * PEDAZO * 4 * nc), E = new Uint8Array((PEDAZO / 2) ** 2 * 4 * nc); for (const l of L) { apila(l.c, C, PEDAZO, l.capa, l.J.capas); apila(l.m, E, PEDAZO / 2, l.capa, l.J.capas); await new Promise((ok) => setTimeout(ok)); }
    M.color = textura(C, PEDAZO, nc, true); M.datos = textura(E, PEDAZO / 2, nc, false); return M;
  }

  /**
   * Suma lo del agua: el Astillero, el Pesquero, con qué cruza la tropa y lo que se junta en el mar. Baja una sola vez (81 KB) y se agrega al final de la malla, sin mover nada de lo que había:
   * quien ya tenga una geometría la rehace cuando `version` cambia (edificios.js lo mira en cada cuadro). Los remates del Astillero traen las pinturas de su facción: entran sólo los de las que están.
   * Devuelve una promesa: true si quedaron.
   */
  conMar(base = 'campo/') {
    return (this._mar ??= (DEL_MAR ??= malla(base + 'mar.json')).then((l) => {
      if (!l || !this.D) return false; const van = Object.entries(l.J.modelos).filter(([, m]) => !m.de || this.capaDe[m.de] !== undefined); let nv = 0, ni = 0; for (const [, m] of van) { nv += m.v; ni += m.i; }
      const A = this.D, v1 = A.P.length / 3, i1 = A.I.length, crece = (T, a, n) => { const b = new T(a.length + n); b.set(a); return b; }, P = crece(Float32Array, A.P, nv * 3), N = crece(Int8Array, A.N, nv * 4), U = crece(Float32Array, A.U, nv * 2), D = crece(Uint8Array, A.D, nv * 4), I = crece(Uint32Array, A.I, ni), F = this.partes.image.data; let v0 = v1, i0 = i1;
      for (const [nombre, m] of van) {
        if (this.filas >= this.partes.image.height || m.partes.length > PARTES) break; const B = m.bloques.map((o, q) => { const T = ARREGLOS[q], n = POR[q] * (q === 4 ? m.i : m.v); return new T(l.buf.slice(l.desde + o, l.desde + o + n * T.BYTES_PER_ELEMENT)); }), corre = m.de ? this.capaDe[m.de] - this.comunes : 0, fila = this.filas++;
        for (let i = 0; i < m.v; i++) { const a = v0 + i; for (let q = 0; q < 3; q++) { P[a * 3 + q] = m.lo[q] + (B[0][i * 3 + q] / 65535) * m.e[q]; N[a * 4 + q] = B[1][i * 3 + q]; D[a * 4 + q] = B[3][i * 4 + q]; } if (D[a * 4] >= this.comunes) D[a * 4] += corre; for (let q = 0; q < 2; q++) U[a * 2 + q] = m.uv[q] + (B[2][i * 2 + q] / 65535) * m.uv[2 + q]; }
        for (let i = 0; i < m.i; i++) I[i0 + i] = B[4][i] + v0; m.partes.forEach((q, i) => F.set([...q.p, q.k, q.eje ?? 1, q.v ?? 0, 0, 0], (fila * PARTES + i) * 8));
        const [a, b] = m.caja, r = Math.hypot(Math.max(-a[0], b[0]), Math.max(-a[2], b[2])); this.m[nombre] = { nombre, desde: i0, n: m.i, grueso: m.grueso, caja: m.caja, alto: b[1], medio: b[1] / 2, radio: Math.hypot(r, b[1] / 2), fila, partes: m.partes, bocas: m.bocas, retro: m.retro, eje: m.partes.find((q) => q.k === 1)?.p ?? null };
        v0 += m.v; i0 += m.i;
      }
      this.D = { P, N, U, D, I }; this.partes.needsUpdate = true; this.version++; return true;
    }).catch(() => false));
  }

  /** Una malla nueva por partida: el recorte lo cambia cada una a su gusto, los arreglos son los mismos. */
  geometria() {
    const g = new THREE.BufferGeometry(), { P, N, U, D, I } = this.D; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aDato', new THREE.BufferAttribute(D, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); return g;
  }
  soltar() { this.color?.dispose(); this.datos?.dispose(); this.partes?.dispose(); this.m = {}; this.D = null; this.crudo = {}; }
}

/* ------------------------------------------------------------------ sombreador */
/**
 * Datos por edificio, de a cuatro puntos en `uInst` (los mismos lugares que usa three para las matrices):
 *   0: a qué altura se corta (obra en marcha; de 2000 para arriba no corta: es cuánto se lo ve, 2000 a 2001), quemado 0-1 (-1: andamio, que no lleva tapa), giro de la torreta, marcha (segundos trabajados)   1: color del bando y cuánto está trabajando 0-1 (bajo cero, cuánto está a oscuras: ni ventanas, ni balizas, ni aspas)
 *   2: retroceso del cañón (m), golpe 0-1 (por debajo de cero, cuánto color perdió), semilla, fila en la tabla de partes
 *   3: para dónde mira el espejo, cuánto está echado (0, mirando arriba), carga 0-1 (la misma bajo cero, al rojo), cuánto lleva girado el disco sobre sí mismo (-1: nadie lo lleva, y queda como dice su tabla)
 * El corte no borra lo de arriba: lo aplasta contra el plano, y así la obra siempre está tapada y crece sola.
 */
const VERTICE = /* glsl */`
attribute vec4 aDato; uniform highp sampler2D uInst, uPartes; uniform float uT;
varying vec4 vEdi, vEst; varying vec3 vBando, vLoc; varying float vCorte;
void giraEje(inout vec3 v, float e, float a) { float s = sin(a), c = cos(a); if (e < .5) v.yz = vec2(c * v.y - s * v.z, s * v.y + c * v.z); else if (e < 1.5) v.xz = vec2(c * v.x + s * v.z, c * v.z - s * v.x); else v.xy = vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void edificio(int i, inout vec3 p, inout vec3 n) {
  int L = textureSize(uInst, 0).x, o = i * 4; ivec2 q = ivec2(o % L, o / L); vec4 a = texelFetch(uInst, q, 0), b = texelFetch(uInst, q + ivec2(1, 0), 0), c = texelFetch(uInst, q + ivec2(2, 0), 0);
  int h = int(aDato.z); float luz = 0.;
  if (h > 0) {
    vec4 r = texelFetch(uPartes, ivec2(h * 2, int(c.w)), 0), s = texelFetch(uPartes, ivec2(h * 2 + 1, int(c.w)), 0);
    if (r.w > 7.5) {
      vec4 g = texelFetch(uInst, q + ivec2(3, 0), 0); bool solo = g.w < -.5;
      if (r.w > 8.5) { float ll = solo ? 1. : abs(g.z); luz = -mix(.02, 3.6, step(.004, ll) * smoothstep(-.04, .04, ll * s.y - p.y + r.y)) - (!solo && g.z < 0. ? 8. : 0.); }
      else { p -= r.xyz; if (s.x < .5) { float e = solo ? s.y : g.y; if (!solo) { giraEje(p, 1., g.w); giraEje(n, 1., g.w); } giraEje(p, 0., e); giraEje(n, 0., e); } if (!solo) { giraEje(p, 1., g.x); giraEje(n, 1., g.x); } p += r.xyz; }
    }
    else if (r.w > 5.5 && r.w < 6.5) { vec2 d = p.xz - r.xz; float l = length(d), f = uT * 6.5 - l * 3. + c.z; vec2 lado = vec2(-d.y, d.x) / max(l, .01); float k = sin(f) * .13 * l; p.xz += lado * k; p.y += cos(f * .8) * .04 * l; n = normalize(n + vec3(lado.x, 0., lado.y) * cos(f) * .4 + vec3(0., .55, 0.)); }
    else if (r.w > 6.5) luz = b.w > .02 ? step(.35, fract(uT * 1.1 + r.x * .37 + r.z * .21)) * 2.6 : b.w < 0. ? .02 : .25;
    else if (r.w > 4.5) { float k = sin(a.w * .55) * s.y; if (s.x < .5) p.x += k; else if (s.x < 1.5) p.y += k; else p.z += k; }
    else { p -= r.xyz; if (r.w < 2.5) { if (r.w > 1.5) p.z -= c.x; giraEje(p, 1., a.z); giraEje(n, 1., a.z); } else { float g = (r.w < 3.5 ? (b.w < 0. ? 0. : uT) + c.z : a.w) * s.y; giraEje(p, s.x, g); giraEje(n, s.x, g); } p += r.xyz; }
    if (a.x < 900.) { p = vec3(r.x, 0., r.z); }                // lo que se mueve se monta al final
  }
  vCorte = a.x; vEdi = vec4(aDato.x, aDato.y / 255. / .72, b.w, luz); vEst = vec4(a.y, c.y, c.z, float(h)); vBando = b.rgb; vLoc = p; if (p.y > a.x) { p.y = a.x; vLoc.y = a.x + .001; }
}`;
const FRAGMENTO = /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uColor, uDatos; uniform float uT; uniform vec4 uTinte; varying vec4 vEdi, vEst; varying vec3 vBando, vLoc; varying float vCorte; varying vec2 vPint; vec4 dato; float brasa, techoObra, lumbre, oscuro;
float azar3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float nube(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(azar3(i), azar3(i + e.yxx), f.x), mix(azar3(i + e.xyx), azar3(i + e.yyx), f.x), f.y), mix(mix(azar3(i + e.xxy), azar3(i + e.yxy), f.x), mix(azar3(i + e.xyy), azar3(i + 1.), f.x), f.y), f.z); }`;

const enchufa = (sh, u) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <batching_pars_vertex>', '#include <batching_pars_vertex>\n' + VERTICE); };
/** Material de los edificios y su par para la sombra. `u`: { uInst } y lo que se comparta. `fantasma`: el que está por ponerse, teñido y transparente. */
export function materialesEdi(M, u, { fantasma = false, aniso = 4 } = {}) {
  M.color.anisotropy = aniso; const U = { uPartes: { value: M.partes }, uColor: { value: M.color }, uDatos: { value: M.datos }, uTinte: { value: new THREE.Vector4(0, 0, 0, 0) }, ...u };
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: fantasma, shadowSide: THREE.DoubleSide }); mat.name = fantasma ? 'edificio-fantasma' : 'edificios';
  mat.onBeforeCompile = (sh) => {
    enchufa(sh, U);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vPint;\nvoid main() {').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal), pose0 = vec3(position); vPint = uv; edificio(int(getIndirectIndex(gl_DrawID)), pose0, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = pose0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAGMENTO)
      .replace('#include <map_fragment>', `
{ vec3 lugar = vec3(vPint, floor(vEdi.x + .5)); vec3 c = texture(uColor, lugar).rgb; dato = texture(uDatos, lugar); c = mix(c, vBando * (.12 + .95 * c), dato.g);
  if (vCorte > 1500.) { ivec2 k = ivec2(gl_FragCoord.xy) & 3; if ((float((k.x ^ k.y) & 1) * 8. + float(k.y & 1) * 4. + float(((k.x ^ k.y) >> 1) & 1) * 2. + float((k.y >> 1) & 1) + .5) / 16. > vCorte - 2000.) discard; }   // a medias: el Submarino escondido
  float luz = vEdi.y * mix(.62, 1., smoothstep(0., 1.5, vLoc.y));
  // la obra: contra el corte, hormigón crudo y hierros
  techoObra = smoothstep(vCorte - .06, vCorte - .02, vLoc.y); if (vEst.x < -.5) { if (techoObra > .5) discard; techoObra = 0.; } float crudo = smoothstep(vCorte - 1.6, vCorte, vLoc.y) * .75 * step(-.5, vEst.x); if (crudo > 0.) { vec3 o = texture(uColor, vec3(vLoc.xz * .25, 0.)).rgb; c = mix(c, o, max(crudo, techoObra)); luz = mix(luz, 1., techoObra); dato = mix(dato, vec4(.95, 0., 0., 0.), max(crudo, techoObra)); }
  // golpeado: hollín a manchones que crece con el daño, más arriba que abajo; y al final, brasas en los huecos
  float q = vEst.x; brasa = 0.; if (q > .01) { vec3 w = vLoc + vEst.z * 40.; float n = nube(w * .42) * .55 + nube(w * 1.3) * .3 + nube(w * 4.1) * .15 + vLoc.y * .012, t = .74 - q * .5, s = smoothstep(t, t + .13, n); c = mix(c * (1. - q * .3), vec3(.012, .010, .009) + c * .1, s * .93); brasa = smoothstep(.6, .9, q) * smoothstep(t + .06, t + .14, n) * smoothstep(.93, .985, 1. - abs(nube(w * 1.7 + 7.) - .5) * 1.6) * smoothstep(.5, .68, nube(w * .8 + 3.)); dato.b *= 1. - smoothstep(.4, .75, q); dato.r = mix(dato.r, .97, s); }
  lumbre = vEdi.w < -7.9 ? -vEdi.w - 8. : -vEdi.w; if (vEst.y < 0.) c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * .7, -vEst.y);   // sin color: ahora no da nada
  if (vEdi.w < 0.) c *= mix(vec3(.3, .5, .6), vec3(1.), smoothstep(.1, 2., lumbre)); if (vEdi.w < -7.9) c *= mix(vec3(1.), vec3(1., .2, .03), smoothstep(.1, 2., lumbre));   // batería vacía: vidrio oscuro; al rojo, hierro caliente
  oscuro = max(0., -vEdi.z); if (oscuro > 0.) c = mix(c, dot(c, vec3(.2126, .7152, .0722)) * vec3(.17, .19, .23), oscuro * .92);   // el mismo gris de la tropa sin luz
  diffuseColor.rgb = c * luz; ${fantasma ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uTinte.rgb * (.35 + .9 * dot(diffuseColor.rgb, vec3(.33))), .62); diffuseColor.a = uTinte.a;' : ''} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = dato.r;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (techoObra > .5) normal = normalize(viewMatrix[1].xyz);')
      .replace('#include <emissivemap_fragment>', `{ float e = smoothstep(.45, .7, dato.b), late = max(0., vEdi.z) * (.75 + .25 * sin(uT * 3. + floor(vPint.x) * 2.1 + vEst.z)); totalEmissiveRadiance += diffuseColor.rgb * e * (1. - oscuro) * (vEdi.w < -7.9 ? lumbre * vec3(2.5) * (.82 + .18 * sin(uT * 5. + vLoc.z * 1.4 + vEst.z * 9.)) : vEdi.w < 0. ? lumbre * vec3(1.6, 1.06, .34) : vEst.w > .5 && vEdi.w > 0. ? vEdi.w * vec3(1.9, .95, .3) : (.3 + 1.7 * late) * mix(vec3(1.), vec3(1.7, 1., .42), min(1., late * 1.3))); if (vEdi.w < -7.9) totalEmissiveRadiance += vec3(.42, .035, .004) * (1. - e) * smoothstep(.3, 3., lumbre) * (.8 + .2 * sin(uT * 2.3 + vEst.z * 9.)); totalEmissiveRadiance += vec3(1.3, .3, .03) * brasa * (.7 + .3 * sin(uT * 7. + vLoc.x * 3. + vLoc.z * 2.)); totalEmissiveRadiance += (diffuseColor.rgb * .7 + vec3(.07, .035, .012)) * max(vEst.y, 0.);${fantasma ? ' totalEmissiveRadiance += uTinte.rgb * .22;' : ''} }`);
  };
  mat.customProgramCacheKey = () => 'edificio' + (fantasma ? '-fantasma' : '');
  if (fantasma) return { mat, tinte: U.uTinte.value };
  const som = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  som.onBeforeCompile = (sh) => { enchufa(sh, U); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEst; varying vec3 vLoc; varying float vCorte;').replace('void main() {', 'void main() { if (vEst.x < -.5 && vLoc.y > vCorte - .03) discard;'); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position), nada = vec3(0., 1., 0.); edificio(int(getIndirectIndex(gl_DrawID)), transformed, nada);'); }; som.customProgramCacheKey = () => 'edificio-sombra';
  return { mat, som };
}
