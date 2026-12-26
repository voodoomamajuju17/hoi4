import * as THREE from 'three';
import { makeNoise, clamp, clamp01, smooth, lerp } from './noise.js';

/**
 * Terreno: un heightfield analítico (función del mapa) aplanado bajo los
 * edificios, muestreado en una grilla jugable fina y un anillo lejano grueso.
 *
 * height(x,z) es la verdad para bots y vehículos; la malla fina es la que ve el
 * BVH, así que ambos interpolan EXACTAMENTE la misma grilla triangulada.
 */
export const CELL = 2.5;

export class Terrain {
  constructor(map) {
    this.map = map;
    this.noise = makeNoise(map.seed);
    this.half = Math.ceil((map.half + 45) / CELL) * CELL;
    this.n = Math.round((this.half * 2) / CELL) + 1;
    this.pads = [];
    this.h = null;
  }

  raw(x, z) {
    return this.map.height(x, z, this.noise);
  }

  /** Rectángulo rotado que el terreno respeta como plataforma nivelada. */
  addPad(x, z, hx, hz, yaw = 0, y = null, blend = 5) {
    const py = y ?? this.raw(x, z);
    this.pads.push({ x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y: py, blend });
    return py;
  }

  shaped(x, z) {
    let h = this.raw(x, z);
    for (const p of this.pads) {
      const dx = x - p.x, dz = z - p.z;
      if (Math.abs(dx) + Math.abs(dz) > (p.hx + p.hz + p.blend) * 1.5) continue;
      const lx = Math.abs(dx * p.c - dz * p.s) - p.hx;
      const lz = Math.abs(dx * p.s + dz * p.c) - p.hz;
      const d = Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
      if (d < p.blend) h = lerp(p.y, h, smooth(0, 1, d / p.blend));
    }
    return h;
  }

  bake() {
    const { n, half } = this;
    this.h = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) this.h[j * n + i] = this.shaped(i * CELL - half, j * CELL - half);
  }

  height(x, z) {
    const { n, half, h } = this;
    const fx = clamp((x + half) / CELL, 0, n - 1.001);
    const fz = clamp((z + half) / CELL, 0, n - 1.001);
    const i = fx | 0, j = fz | 0;
    const u = fx - i, v = fz - j;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    // misma diagonal que PlaneGeometry triangula abajo: (b)-(c)
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  normal(x, z, out) {
    const e = 1.2;
    const dx = this.height(x + e, z) - this.height(x - e, z);
    const dz = this.height(x, z + e) - this.height(x, z - e);
    return out.set(-dx, 2 * e, -dz).normalize();
  }

  /* ------------------------------------------------------------------ mallas */

  _paint(x, z, y, slope, out) {
    const N = this.noise;
    const P = this.map.palette;
    const n1 = N.fbm(x * 0.03, z * 0.03, 3) + 0.5;
    const n2 = N.fbm(x * 0.11 + 40, z * 0.11, 3) + 0.5;
    out.color.copy(P.a).lerp(P.b, clamp01(n1 * 1.5 - 0.25));
    out.color.lerp(P.dirt, smooth(0.55, 0.8, n2) * 0.75);
    let rock = smooth(0.62, 0.86, slope + (n2 - 0.5) * 0.18);
    let grass = (1 - smooth(0.55, 0.8, n2)) * (1 - smooth(0.25, 0.5, slope));
    if (this.map.sea != null) {
      const beach = 1 - smooth(0.7, 2.3, y - this.map.sea + (n2 - 0.5) * 1.2);
      out.color.lerp(P.beach, beach);
      grass *= 1 - smooth(0.2, 0.7, beach);
    }
    for (const r of this.map.paths ?? []) {
      const d = segDist(x, z, r) + (n2 - 0.5) * 2.2;
      const k = 1 - smooth(r[4] * 0.5, r[4] * 0.5 + 2.4, d);
      if (k > 0) {
        out.color.lerp(P.path, k * 0.9);
        grass *= 1 - k;
        rock *= 1 - k * 0.7;
      }
    }
    out.color.lerp(P.rock, rock);
    if (this.map.snowLine != null) {
      const s = smooth(this.map.snowLine - 9, this.map.snowLine + 9, y + (n1 - 0.5) * 16) * (1 - smooth(0.7, 1.0, slope));
      out.color.lerp(P.snow, s);
      rock *= 1 - s;
      grass *= 1 - s * 0.9;
      out.snow = s;
    } else out.snow = 0;
    for (const p of this.pads) {
      const dx = x - p.x, dz = z - p.z;
      if (Math.abs(dx) > p.hx + p.hz + 4 || Math.abs(dz) > p.hx + p.hz + 4) continue;
      const lx = Math.abs(dx * p.c - dz * p.s) - p.hx, lz = Math.abs(dx * p.s + dz * p.c) - p.hz;
      const k = 1 - smooth(-0.5, 2.8, Math.max(lx, lz) + (n2 - 0.5) * 2);
      if (k > 0) {
        out.color.lerp(P.path, k * 0.75);
        grass *= 1 - k;
      }
    }
    out.rock = rock;
    out.grass = clamp01(grass);
  }

  _grid(x0, z0, step, nx, nz, hFn, skip) {
    const pos = new Float32Array(nx * nz * 3);
    const col = new Float32Array(nx * nz * 3);
    const mix = new Float32Array(nx * nz * 2);
    const nor = new Float32Array(nx * nz * 3);
    const o = { color: new THREE.Color(), rock: 0, grass: 0, snow: 0 };
    const grassMap = new Float32Array(nx * nz);
    for (let j = 0, k = 0; j < nz; j++)
      for (let i = 0; i < nx; i++, k++) {
        const x = x0 + i * step, z = z0 + j * step;
        const y = hFn(x, z);
        const dx = hFn(x + step, z) - hFn(x - step, z), dz = hFn(x, z + step) - hFn(x, z - step);
        const len = Math.hypot(dx, 2 * step, dz);
        const slope = Math.hypot(dx, dz) / (2 * step);
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
        nor[k * 3] = -dx / len; nor[k * 3 + 1] = (2 * step) / len; nor[k * 3 + 2] = -dz / len;
        this._paint(x, z, y, slope, o);
        col[k * 3] = o.color.r; col[k * 3 + 1] = o.color.g; col[k * 3 + 2] = o.color.b;
        mix[k * 2] = o.rock; mix[k * 2 + 1] = o.snow;
        grassMap[k] = o.grass;
      }
    const idx = [];
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        if (skip && skip(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step)) continue;
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return { g, grassMap };
  }

  build(materials) {
    const { half, n } = this;
    const mat = terrainMaterial(materials);
    const near = this._grid(-half, -half, CELL, n, n, (x, z) => (Math.abs(x) <= half && Math.abs(z) <= half ? this.height(x, z) : this.shaped(x, z)));
    this.grass = near.grassMap;
    const mesh = new THREE.Mesh(near.g, mat);
    mesh.name = 'terrain';
    const R = 1125, step = 18;
    const N = Math.round((R * 2) / step) + 1;
    const lim = half - step * 0.6;
    const far = this._grid(-R, -R, step, N, N, (x, z) => {
      const inside = Math.abs(x) < half + step && Math.abs(z) < half + step;
      return this.raw(x, z) - (inside ? 1.6 : 0);
    }, (x, z) => Math.abs(x) < lim && Math.abs(z) < lim);
    const farMesh = new THREE.Mesh(far.g, mat);
    farMesh.name = 'terrain-far';
    farMesh.userData.owNoShadow = true;
    return { mesh, farMesh, mat };
  }

  /** Textura R=altura G=densidad de pasto para el pasto que sigue a la cámara. */
  heightTexture() {
    const { n, h } = this;
    const d = new Float32Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      d[i * 4] = h[i];
      d[i * 4 + 1] = this.grass[i];
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
}

function segDist(x, z, r) {
  const [ax, az, bx, bz] = r;
  const dx = bx - ax, dz = bz - az;
  const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

let _terrainMat = null;
function terrainMaterial(materials) {
  if (_terrainMat) return _terrainMat;
  const dirt = materials.getTextureSet('dirt');
  const rock = materials.getTextureSet('concrete');
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, dithering: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tDirt = { value: dirt.albedo };
    sh.uniforms.tDirtN = { value: dirt.normal };
    sh.uniforms.tRock = { value: rock.albedo };
    sh.uniforms.tRockN = { value: rock.normal };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aMix; varying vec2 vMix; varying vec3 vWp; varying vec3 vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix = aMix; vWp = (modelMatrix * vec4(position,1.0)).xyz; vWn = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tDirt, tDirtN, tRock, tRockN; varying vec2 vMix; varying vec3 vWp; varying vec3 vWn;
vec3 tDet(sampler2D t, vec2 uv){ return texture2D(t, uv).rgb / max(texture2D(t, uv, 11.0).rgb, vec3(0.015)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 an = abs(vWn);
  vec2 ruv = an.x > an.z ? vWp.zy : vWp.xy;
  if (an.y > 0.82) ruv = vWp.xz;
  vec3 d = tDet(tDirt, vWp.xz / 2.1) * 0.62 + tDet(tDirt, vWp.zx / 11.0) * 0.38;
  vec3 r = tDet(tRock, ruv / 3.4) * 0.5 + tDet(tRock, ruv / 17.0) * 0.5;
  vec3 det = mix(d, r * r, vMix.x);
  det = mix(det, vec3(1.0) + (d - 1.0) * 0.22, vMix.y);
  diffuseColor.rgb *= clamp(det, 0.25, 2.2);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, vMix.y);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec2 a = texture2D(tDirtN, vWp.xz / 2.1).xy * 2.0 - 1.0;
  vec2 b = texture2D(tRockN, vWp.xz / 7.0).xy * 2.0 - 1.0;
  vec2 t = mix(a * 0.75, b * 1.5, vMix.x) * (1.0 - vMix.y * 0.7);
  normal = normalize(normal + (viewMatrix * vec4(t.x, 0.0, t.y, 0.0)).xyz);
}`);
  };
  m.customProgramCacheKey = () => 'magallanes-terrain';
  _terrainMat = m;
  return m;
}

/* ---------------------------------------------------------------- agua */

export function buildWater(terrain, sea, opts = {}) {
  const R = 1120, N = 150;
  const pos = [], dep = [], idx = [];
  // grilla con paso creciente: fina donde se juega, gruesa hacia el horizonte
  const ax = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    ax.push(Math.sign(t) * (Math.abs(t) * 0.42 + 0.58 * Math.abs(t) ** 4) * R);
  }
  const hi = terrain.half - 1;
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const x = ax[i], z = ax[j];
      pos.push(x, sea, z);
      const h = Math.abs(x) < hi && Math.abs(z) < hi ? terrain.height(x, z) : terrain.raw(x, z);
      dep.push(clamp(sea - h, -3, 12));
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      if (dep[a] < -2 && dep[b] < -2 && dep[c] < -2 && dep[d] < -2) continue;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(dep, 1));
  g.setIndex(idx);
  const uTime = { value: 0 };
  const m = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0x0d2a30, roughness: opts.ice ? 0.32 : 0.1, metalness: 0,
    transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.15,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth; varying float vDep; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDep = aDepth; vWp = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTime; varying float vDep; varying vec3 vWp;
float wh(vec2 p){ float t=uTime;
  return sin(p.x*.35+p.y*.21+t*1.1)*.5+sin(p.x*-.27+p.y*.62+t*1.5)*.32+sin(p.x*1.3+p.y*.9-t*2.1)*.13+sin(p.x*-2.1+p.y*1.7+t*2.7)*.07+sin(p.x*3.9+p.y*3.1+t*3.6)*.035; }
float hs(vec2 p){ return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float foam = smoothstep(.55,.0,vDep + sin(uTime*.8+vWp.x*.12)*.22) * smoothstep(-.6,.1,vDep);
  foam *= .35 + .65*vn(vWp.xz*1.7+uTime*.4);
  float crest = smoothstep(.72,.98, wh(vWp.xz)*.5+.5) * vn(vWp.xz*2.3) * ${opts.ice ? '0.0' : '0.5'};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.68,.68), clamp(foam+crest,0.,1.));
  diffuseColor.a = clamp(smoothstep(-.25,2.2,vDep)*.95 + foam*.6, 0., .97);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float dist = length(vViewPosition); float k = ${opts.ice ? '0.05' : '0.55'} / (1.0 + dist*.012);
  float e=.12; float h0=wh(vWp.xz);
  vec3 wn = normalize(vec3(-(wh(vWp.xz+vec2(e,0.))-h0)/e*k, 1., -(wh(vWp.xz+vec2(0.,e))-h0)/e*k));
  normal = normalize((viewMatrix*vec4(wn,0.)).xyz);
}`);
  };
  m.customProgramCacheKey = () => 'magallanes-water' + (opts.ice ? 'ice' : '');
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'water';
  mesh.renderOrder = 1;
  mesh.userData.uTime = uTime;
  return mesh;
}
