import * as THREE from 'three';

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

/** Opciones de material de una unidad destruida: recién quemada, y la que lleva tiempo tirada. */
export const QUEMADO = { variante: '-quemado', glow: { value: 0 }, color: 0x171412, rug: 1.6 };
export const OXIDADO = { variante: '-oxidado', glow: { value: 0 }, oxido: true };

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
  constructor(base = 'modelos/') { this.base = base; this.m = {}; this.tex = {}; this.mat = {}; this.brillo = { EFE: { value: 1.4 }, ASC: { value: 3.2 } }; }

  async cargar(nombres, avance) {
    let k = 0;
    const falta = nombres.filter((n) => !this.m[n]);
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
    const T = [...new Set(falta.map((n) => this.m[n].tex))].filter((t) => !this.tex[t]);
    let q = 0;
    await Promise.all(T.map(async (t) => {
      const [c, n, m] = await Promise.all(['c', 'n', 'm'].map((s) => this._img(t + '_' + s + '.webp', s === 'c')));
      this.tex[t] = { c, n, m };
      avance?.(0.625 + (0.375 * ++q) / T.length);
    }));
  }

  async _img(f, srgb) {
    const img = new Image();
    img.src = this.base + f;
    await img.decode();
    const t = new THREE.Texture(img);
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  /**
   * Material por textura. El canal rojo de `_m` es la emisión: lámparas (alto) y vetas (medio).
   * `glow` es un uniform compartido por el bando; `luz` tiñe las vetas.
   */
  material(tex, { glow, luz = 0xffffff, variante = '', color = 0xffffff, rug = 1, oxido = false } = {}) {
    const clave = tex + variante;
    if (this.mat[clave]) return this.mat[clave];
    const T = this.tex[tex];
    const m = new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n, roughnessMap: T.m, metalnessMap: T.m, roughness: rug, metalness: 1, color, dithering: true });
    m.normalScale.set(1, -1);
    const u = glow ?? { value: 1 }, L = { value: new THREE.Color(luz) };
    m.userData.uGlow = u;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = u; sh.uniforms.uLuz = L;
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
    m.customProgramCacheKey = () => 'magallanes-unidad' + (oxido ? '-oxido' : '');
    m.name = 'unidad-' + clave;
    return (this.mat[clave] = m);
  }
}

/** Geometría sin esqueleto, con los huesos de `giros` (radianes XYZ) torcidos: para lo que no se mueve más. */
Modelos.prototype.quieta = function (nombre, lod, giros) {
  const clave = nombre + lod + JSON.stringify(giros);
  this.quietas ??= {};
  if (this.quietas[clave]) return this.quietas[clave];
  const r = new Rig(this.m[nombre], null), e = new THREE.Euler();
  r.detalle(lod);
  for (const h in giros) r.b[h].quaternion.multiply(_q.setFromEuler(e.fromArray(giros[h])));
  r.mesh.updateMatrixWorld(true); r.mesh.skeleton.update();
  const g = r.mesh.geometry, I = g.index.array, re = new Int32Array(g.attributes.position.count).fill(-1), P = [], N = [], U = [], idx = new Uint32Array(I.length), v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3();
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
