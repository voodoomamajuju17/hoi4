import * as THREE from 'three';
import { clamp } from './noise.js';
import { FACCIONES, modelosDe } from '../facciones/index.js';

/**
 * Unidades del mod 2100 Meganations (ver tools/modelos/convertir.py).
 * Un .json (binario comprimido y en base64: hay hosts que no sirven .bin) trae la malla en tres niveles de detalle, el esqueleto y los clips;
 * la textura va aparte porque la comparten los soldados de un escuadrón.
 */
const TIPOS = { uint16: Uint16Array, uint32: Uint32Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array, float32: Float32Array };

function leer(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x3132474d) throw new Error('modelo dañado');
  const n = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), b0 = 8 + n;
  const B = (k) => { const m = J.bloques[k]; if (!m) return null; const T = TIPOS[m[2]]; return new T(buf.slice(b0 + m[0], b0 + m[0] + m[1] * T.BYTES_PER_ELEMENT)); };
  const V = J.v, q = B('p'), p = new Float32Array(V * 3), nn = B('n'), nor = new Int8Array(V * 4);
  for (let i = 0; i < V; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = J.lo[k] + (q[i * 3 + k] / 65535) * J.esc[k]; nor[i * 4 + k] = nn[i * 3 + k]; }
  const j = B('j'), w = B('w'), si = new Uint8Array(V * 4), sw = new Uint8Array(V * 4);
  if (J.rigido) for (let i = 0; i < V; i++) { si[i * 4] = j[i]; sw[i * 4] = 255; } else { si.set(j); sw.set(w); }
  const u16 = B('u'), uv = new Float32Array(V * 2);
  for (let i = 0; i < uv.length; i++) uv[i] = J.uv[i & 1] + (u16[i] / 65535) * J.uv[2 + (i & 1)];
  const at = {
    position: new THREE.BufferAttribute(p, 3), normal: new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true),
    uv: new THREE.BufferAttribute(uv, 2), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true),
  };
  const lo = new THREE.Vector3(...J.lo), c = new THREE.Vector3(...J.esc).multiplyScalar(0.5), esfera = new THREE.Sphere(lo.clone().add(c), c.length());
  const geos = J.lods.map((_, i) => {
    const g = new THREE.BufferGeometry();
    for (const k in at) g.setAttribute(k, at[k]);
    g.setIndex(new THREE.BufferAttribute(B('i' + i), 1));
    g.boundingSphere = esfera;
    return g;
  });
  const clips = {};
  for (const k in J.clips) clips[k] = { ...J.clips[k], Q: B(k + '.q'), T: B(k + '.t') };
  const idx = {};
  J.huesos.forEach((h, i) => { idx[h.n] = i; });
  // giro de cada hueso en reposo, en el espacio del modelo
  const mundo = [];
  J.huesos.forEach((h, i) => { const q = new THREE.Quaternion(...h.q), t = new THREE.Vector3(...h.t); if (h.p >= 0) { const P = mundo[h.p]; t.applyQuaternion(P.q).add(P.t); q.premultiply(P.q); } mundo[i] = { q, t }; });
  return { ...J, geos, clips, idx, mundo, esfera };
}

/**
 * Grano fino que se suma a todos los modelos: RG = normal de una trama de tela, BA = normal de chapa pintada con rayitas.
 * Se arma por código una vez; el azar es fijo para que salga siempre igual.
 */
let _grano;
function grano() {
  if (_grano) return _grano;
  const N = 256, tela = new Float32Array(N * N), chapa = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  let s = 7; const az = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ruido = (n) => { const g = Array.from({ length: n * n }, az); return (x, y) => { const u = (x / N) * n, v = (y / N) * n, i = u | 0, j = v | 0, a = u - i, b = v - j, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), G = (p, q) => g[(q % n) * n + (p % n)]; return (G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h; }; };
  const r1 = ruido(32), r2 = ruido(100), r3 = ruido(16);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, w = (2 * Math.PI) / 8, cruz = ((x >> 2) + (y >> 2)) & 1;
    tela[i] = (cruz ? Math.abs(Math.sin(x * w * 0.5)) : Math.abs(Math.sin(y * w * 0.5))) * 0.8 + r1(x, y) * 1.1 + r3(x, y) * 1.4;
    chapa[i] = r2(x, y) * 0.5 + r1(x, y) * 0.5;
  }
  for (let k = 0; k < 90; k++) {                    // rayones
    let x = az() * N, y = az() * N; const a = az() * 6.28, L = 10 + az() * 46, h = 0.5 + az() * 1.1;
    for (let t = 0; t < L; t++) { chapa[(((y | 0) + N) % N) * N + (((x | 0) + N) % N)] -= h * Math.sin((Math.PI * t) / L); x += Math.cos(a); y += Math.sin(a); }
  }
  const G = (T, x, y) => T[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    [tela, chapa].forEach((T, k) => { d[o + k * 2] = 127.5 + clamp((G(T, x - 1, y) - G(T, x + 1, y)) * 60, -127, 127); d[o + k * 2 + 1] = 127.5 + clamp((G(T, x, y - 1) - G(T, x, y + 1)) * 60, -127, 127); });
  }
  _grano = new THREE.DataTexture(d, N, N);
  _grano.wrapS = _grano.wrapT = THREE.RepeatWrapping; _grano.magFilter = THREE.LinearFilter; _grano.minFilter = THREE.LinearMipmapLinearFilter; _grano.generateMipmaps = true; _grano.anisotropy = 4; _grano.needsUpdate = true;
  return _grano;
}

/** Lo que ensucia a las unidades en cada mapa: color del barro y cuánta nieve se les junta arriba. */
export const SUELO = { barro: { value: new THREE.Color(0.1, 0.075, 0.05) }, nieve: { value: 0 } };

/** Opciones de material de una unidad destruida: recién quemada, y la que lleva tiempo tirada. */
export const QUEMADO = { variante: '-quemado', glow: { value: 0 }, color: 0x171412, rug: 1.6 };
export const OXIDADO = { variante: '-oxidado', glow: { value: 0 }, oxido: true };

/**
 * Pintura para lo que comparten los pueblos libres. `tinte` de la ficha tiene una entrada por etiqueta de modelo: `tela` es el color de los trapos
 * (en el modelo son rojos) y `todo` multiplica el resto. El 4.º valor de uPa es la luz media de la tela; el de uPc dice si hay que pintar.
 */
const vec4 = (hex, w) => { const c = new THREE.Color(hex); return { value: new THREE.Vector4(c.r, c.g, c.b, w) }; };
const pintura = (Z) => ({ uPa: vec4(Z.tela ?? 0, Z.tela == null ? 0 : 0.05), uPc: vec4(Z.todo ?? 0xffffff, 1) });
const SIN_PINTURA = { uPa: vec4(0, 0), uPc: vec4(0, 0) };
const PINTAR = `#include <map_fragment>
if (uPc.a > 0.) { vec3 k = diffuseColor.rgb; float mx = max(k.r, max(k.g, k.b)) + 1e-4, l = dot(k, vec3(.2126, .7152, .0722));
  float r = uPa.a > 0. ? smoothstep(.62, .8, (k.r - max(k.g, k.b)) / mx) * smoothstep(.16, .06, (k.g - k.b) / mx) : 0.;
  diffuseColor.rgb = mix(k * uPc.rgb, uPa.rgb * min(l / max(uPa.a, .01), 2.6), r); }`;

/** Parte un modelo rígido en una geometría por hueso (armas en primera persona: { 'rifle.body': …, 'brazo.palma': … }). */
export function separar(M) {
  const g = M.geos[0], I = g.index.array, S = g.attributes.skinIndex.array, P = g.attributes.position.array, U = g.attributes.uv.array, N = g.attributes.normal.data.array;
  const lista = M.huesos.map(() => []);
  for (let i = 0; i < I.length; i += 3) lista[S[I[i] * 4]].push(I[i], I[i + 1], I[i + 2]);
  const nuevo = new Int32Array(P.length / 3).fill(-1), r = {};
  M.huesos.forEach((h, k) => {
    const L = lista[k], vs = [], idx = new Uint32Array(L.length);
    for (let i = 0; i < L.length; i++) { const v = L[i]; if (nuevo[v] < 0) { nuevo[v] = vs.length; vs.push(v); } idx[i] = nuevo[v]; }
    const p = new Float32Array(vs.length * 3), n = new Int8Array(vs.length * 4), u = new Float32Array(vs.length * 2);
    vs.forEach((v, i) => { for (let c = 0; c < 3; c++) { p[i * 3 + c] = P[v * 3 + c]; n[i * 4 + c] = N[v * 4 + c]; } u[i * 2] = U[v * 2]; u[i * 2 + 1] = U[v * 2 + 1]; nuevo[v] = -1; });
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    o.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(n, 4), 3, 0, true));
    o.setIndex(new THREE.BufferAttribute(vs.length < 65536 ? new Uint16Array(idx) : idx, 1));
    r[h.n] = o;
  });
  return r;
}

export class Modelos {
  constructor(base = 'modelos/') { this.base = base; this.m = {}; this.tex = {}; this.mat = {}; this.brillo = {}; for (const t in FACCIONES) this.brillo[t] = { value: FACCIONES[t].brillo.armas }; }

  /** Si ya está bajado todo lo de una facción. */
  tiene(t) { return modelosDe(t).every((n) => this.m[n] && this.tex[this.m[n].tex]); }

  /** Baja todo lo de las facciones pedidas, y los modelos sueltos de `mas` (lo propio de una capital). */
  async traer(ts, avance, mas = []) { this.van ??= {}; const k = ts.join() + mas.join(); try { await (this.van[k] ??= this.cargar([...new Set([...ts.flatMap(modelosDe), ...mas])], avance)); } finally { delete this.van[k]; } }
  tieneLos(L) { return L.every((n) => this.m[n] && this.tex[this.m[n].tex]); }

  /** Suelta mallas, texturas y materiales de las facciones que no están en `ts`: solo queda en memoria lo que pelea. */
  soltar(ts, mas = []) {
    const N = new Set([...ts.flatMap(modelosDe), ...mas]), T = new Set([...N].map((n) => this.m[n]?.tex)), fijo = (n) => n.endsWith('_fortaleza');
    const fuera = (n) => !N.has(n) && !fijo(n), sobra = (t) => !T.has(t) && !fijo(t); for (const n in this.m) if (fijo(n)) T.add(this.m[n].tex);
    for (const n in this.m) if (fuera(n)) { for (const g of this.m[n].geos) g.dispose(); delete this.m[n]; }
    for (const k in this.quietas) if (fuera(k.split('|')[0])) { this.quietas[k].dispose(); delete this.quietas[k]; }
    for (const k in this.mat) { const [t, de] = k.split(/[@-]/); if (sobra(t) || (k.includes('@') && !ts.includes(de))) { this.mat[k].dispose(); delete this.mat[k]; } }
    for (const t in this.tex) if (sobra(t)) { for (const x of Object.values(this.tex[t])) x.dispose(); delete this.tex[t]; }
  }

  async cargar(nombres, avance) {
    let k = 0;
    const falta = nombres.filter((n) => !this.m[n]), otros = nombres.filter((n) => this.m[n] && !this.tex[this.m[n].tex]);
    const una = async (n) => {
      const r = await fetch(this.base + n + '.json');
      if (!r.ok) throw new Error('no se pudo bajar el modelo ' + n);
      const t = atob((await r.json()).gzip), z = new Uint8Array(t.length);
      for (let i = 0; i < z.length; i++) z[i] = t.charCodeAt(i);
      const d = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      this.m[n] = leer(d);
      avance?.(++k / (falta.length * 1.6));
    };
    await Promise.all(falta.map(una));
    const T = [...new Set([...falta, ...otros].map((n) => this.m[n].tex))].filter((t) => !this.tex[t]);
    let q = 0;
    await Promise.all(T.map(async (t) => {
      this.tex[t] = await this._trio(t);
      avance?.(0.625 + (0.375 * ++q) / T.length);
    }));
  }

  /** Color, normal y metal de un modelo: van juntas en un solo WebP (las une tools/build.mjs) o, sin compilar, en tres. */
  async _trio(t) {
    const r = await fetch(this.base + t + '.webp'), F = { c: 0, n: 0, m: 0 };
    if (!r.ok) { for (const s in F) F[s] = this.base + t + '_' + s + '.webp'; }
    else {
      const b = await r.arrayBuffer(), v = new DataView(b), url = (...p) => URL.createObjectURL(new Blob([new Uint8Array(b, ...p)], { type: 'image/webp' })); F.c = url();
      for (let i = 12; i + 8 <= b.byteLength; ) { const k = v.getUint32(i), z = v.getUint32(i + 4, true); if (k === 0x6e6f726d) F.n = url(i + 8, z); else if (k === 0x6d65746c) F.m = url(i + 8, z); i += 8 + z + (z & 1); }
    }
    const [c, n, m] = await Promise.all([this._img(F.c, true), this._img(F.n), this._img(F.m)]);
    if (r.ok) for (const s in F) URL.revokeObjectURL(F[s]);
    return { c, n, m };
  }

  async _img(f, srgb) {
    const img = new Image();
    img.src = f;
    await img.decode();
    const t = new THREE.Texture(img);
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  /**
   * Material por textura. El canal rojo de `_m` es la emisión: lámparas (alto) y vetas (medio).
   * `glow` es un uniform compartido por el bando; `luz` tiñe las vetas. `barro`: hasta qué altura (m) trepa la suciedad;
   * `tejido`: cuánta trama de tela llevan las partes mates; `fino`: fuerza del grano.
   * `de`: la facción que lo usa; si el modelo es compartido, lo pinta con su `tinte`.
   */
  material(tex, { glow, luz = 0xffffff, variante = '', color = 0xffffff, rug = 1, oxido = false, tejido = 0, barro = 0, fino = 1, de = null } = {}) {
    const Z = de && FACCIONES[de].tinte?.[tex.split('_')[0]], clave = tex + (Z ? '@' + de : '') + variante;
    if (this.mat[clave]) return this.mat[clave];
    const T = this.tex[tex];
    const m = new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n, roughnessMap: T.m, metalnessMap: T.m, roughness: rug, metalness: 1, color, dithering: true });
    m.normalScale.set(1, -1);
    const u = glow ?? { value: 1 }, L = { value: new THREE.Color(luz) }, lado = T.c.image.width, K = { value: lado / 128 }, D = { value: new THREE.Vector4(tejido, barro, fino, 0) };
    m.userData.uGlow = u; const P = Z ? pintura(Z) : SIN_PINTURA;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = u; sh.uniforms.uLuz = L; Object.assign(sh.uniforms, P);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', PINTAR).replace('#include <common>', '#include <common>\nuniform vec4 uPa, uPc;');
      if (fino) {
        Object.assign(sh.uniforms, { uGrano: { value: grano() }, uGranoK: K, uDet: D, uBarro: SUELO.barro, uNieve: SUELO.nieve });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep = position;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vRep; uniform sampler2D uGrano; uniform float uGranoK; uniform vec4 uDet; uniform vec3 uBarro; uniform float uNieve; float mugre = 0.;')
          .replace('#include <map_fragment>', `#include <map_fragment>
{ float a = texture2D(uGrano, vRep.xz * .9 + vRep.y * .37).b + texture2D(uGrano, vRep.zy * 2.3).b - 1.;
  if (uDet.y > 0.) mugre = clamp(smoothstep(uDet.y, uDet.y * .12, vRep.y + a * uDet.y * 1.6) * (.62 + a), 0., .85);
  diffuseColor.rgb = mix(diffuseColor.rgb * (1. + a * .22), uBarro * (.8 + a), mugre); }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, mugre);')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - mugre;')
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec4 g = texture2D(uGrano, vNormalMapUv * uGranoK) * 2. - 1.; float t = smoothstep(.72, .88, roughnessFactor) * uDet.x;
  normal = normalize(normal + tbn * vec3(mix(g.ba * .16, g.rg * .34, t) * uDet.z, 0.));
  if (uNieve > 0.) { float n = smoothstep(.55, .9, inverseTransformDirection(normal, viewMatrix).y + g.b * .3) * uNieve; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .88), n); roughnessFactor = mix(roughnessFactor, .9, n); metalnessFactor *= 1. - n; } }`);
      }
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlow; uniform vec3 uLuz;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float em = texture2D(roughnessMap, vRoughnessMapUv).r;
  totalEmissiveRadiance += (diffuseColor.rgb * smoothstep(.6, .9, em) + uLuz * .3 * smoothstep(.12, .5, em) * (1. - smoothstep(.52, .7, em))) * uGlow; }`);
      // óxido y hollín por manchas; el dibujo de la chapa se sigue leyendo
      if (oxido) sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
{ float l = dot(diffuseColor.rgb, vec3(.35, .45, .2)), a = dot(texture2D(map, vMapUv * 2.7 + .31).rgb, vec3(.4)), b = texture2D(roughnessMap, vMapUv * 5.3).g, k = smoothstep(.12, .5, a * .7 + b * .45 - .1);
  diffuseColor.rgb = mix(vec3(.030, .027, .025), mix(vec3(.13, .055, .026), vec3(.27, .13, .06), b), k) * (.55 + 1.1 * sqrt(l)); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, .82);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= .3;');
    };
    m.customProgramCacheKey = () => 'magallanes-unidad' + (oxido ? '-oxido' : '') + (fino ? '-fino' : '');
    m.name = 'unidad-' + clave;
    return (this.mat[clave] = m);
  }
}

/** Geometría sin esqueleto, con los huesos de `giros` (radianes XYZ) torcidos: para lo que no se mueve más. */
/** `solo(hueso)`: quedarse con las partes que mueven esos huesos. */
Modelos.prototype.quieta = function (nombre, lod, giros, solo = null) {
  const clave = nombre + '|' + lod + JSON.stringify(giros) + (solo ?? '');
  this.quietas ??= {};
  if (this.quietas[clave]) return this.quietas[clave];
  const r = new Rig(this.m[nombre], null), e = new THREE.Euler();
  r.detalle(lod);
  for (const h in giros) r.b[h].quaternion.multiply(_q.setFromEuler(e.fromArray(giros[h])));
  r.mesh.updateMatrixWorld(true); r.mesh.skeleton.update();
  const g = r.mesh.geometry, W = g.attributes.skinIndex, si = solo && r.M.huesos.map((h) => solo(h.n)), I0 = g.index.array, I = solo ? I0.filter((_, i) => si[W.getX(I0[i - (i % 3)])]) : I0, re = new Int32Array(g.attributes.position.count).fill(-1), P = [], N = [], U = [], idx = new Uint32Array(I.length), v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < I.length; i++) {
    const a = I[i];
    if (re[a] < 0) {
      re[a] = k++;
      v.fromBufferAttribute(g.attributes.position, a); n.fromBufferAttribute(g.attributes.normal, a).add(v);
      r.mesh.applyBoneTransform(a, o.copy(v)); r.mesh.applyBoneTransform(a, n); n.sub(o).normalize();
      P.push(o.x, o.y, o.z); N.push(n.x, n.y, n.z); U.push(g.attributes.uv.getX(a), g.attributes.uv.getY(a));
    }
    idx[i] = re[a];
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  s.setIndex(new THREE.BufferAttribute(idx, 1));
  r.mesh.skeleton.dispose();
  return (this.quietas[clave] = s);
};

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _t = new THREE.Vector3();

/** Una unidad puesta en escena: malla con esqueleto propio y mezcla de clips. */
export class Rig {
  constructor(modelo, material) {
    this.bones = [];
    this.mesh = new THREE.SkinnedMesh(modelo.geos[0], material);
    this.poner(modelo);
  }

  poner(M) {
    this.M = M;
    for (const b of this.bones) b.removeFromParent();
    this.mesh.skeleton?.dispose();
    this.bones = M.huesos.map((h) => { const b = new THREE.Bone(); b.name = h.n; b.position.fromArray(h.t); b.quaternion.fromArray(h.q); return b; });
    M.huesos.forEach((h, i) => (h.p >= 0 ? this.bones[h.p] : this.mesh).add(this.bones[i]));
    this.b = {};
    for (const k in M.idx) this.b[k] = this.bones[M.idx[k]];
    this.lod = -1; this.detalle(0);
    const I = M.mundo.map((w) => new THREE.Matrix4().compose(w.t, w.q, new THREE.Vector3(1, 1, 1)).invert());
    this.mesh.bind(new THREE.Skeleton(this.bones, I), new THREE.Matrix4());
    this.mesh.boundingSphere = M.esfera.clone();
  }

  detalle(l) {
    l = Math.min(l, this.M.geos.length - 1);
    if (l === this.lod) return;
    this.lod = l; this.mesh.geometry = this.M.geos[l];
  }

  reposo() { this.M.huesos.forEach((h, i) => { this.bones[i].position.fromArray(h.t); this.bones[i].quaternion.fromArray(h.q); }); }

  /** Aplica un clip en `t` (cuadros). `peso` lo mezcla sobre lo que ya hay; `filtro` limita los huesos. */
  clip(nombre, t, peso = 1, filtro = null, ciclo = true) {
    const c = this.M.clips[nombre];
    if (!c) return;
    const n = c.f, f = ciclo ? ((t % (n - 1)) + (n - 1)) % (n - 1) : Math.min(Math.max(t, 0), n - 1.001);
    const a = Math.floor(f), k = f - a, W = c.q.length, S = c.t.length;
    for (let i = 0; i < W; i++) {
      const h = c.q[i];
      if (filtro && !filtro(h, this.M.huesos[h].n)) continue;
      const o = (a * W + i) * 4, p = o + W * 4, Q = c.Q;
      _q.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]).normalize().slerp(_q2.set(Q[p], Q[p + 1], Q[p + 2], Q[p + 3]).normalize(), k);
      if (peso >= 1) this.bones[h].quaternion.copy(_q); else this.bones[h].quaternion.slerp(_q, peso);
    }
    for (let i = 0; i < S; i++) {
      const h = c.t[i];
      if (filtro && !filtro(h, this.M.huesos[h].n)) continue;
      const o = (a * S + i) * 3, p = o + S * 3, T = c.T;
      _t.set(T[o] + (T[p] - T[o]) * k, T[o + 1] + (T[p + 1] - T[o + 1]) * k, T[o + 2] + (T[p + 2] - T[o + 2]) * k);
      if (peso >= 1) this.bones[h].position.copy(_t); else this.bones[h].position.lerp(_t, peso);
    }
  }
}
