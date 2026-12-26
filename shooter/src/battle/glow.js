import * as THREE from 'three';

/**
 * Material de unidades y vehículos: color por vértice + `aGlow` (emisión) +
 * `aMetal`. Un uniform por instancia de material modula la emisión, que es
 * como se ve subir el Bioacero o saturarse el Cómputo.
 */
export function glowMaterial(name, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.62, metalness: 0, dithering: true });
  const u = { value: opts.gain ?? 6 };
  m.userData.uGlow = u;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = u;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aGlow; varying vec2 vGl; varying vec3 vOp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl = aGlow; vOp = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uGlow; varying vec2 vGl; varying vec3 vOp;
float gh(vec3 p){ return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453); }
float gn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float g = gn(vOp*${(opts.grime ?? 9).toFixed(1)})*.6 + gn(vOp*${((opts.grime ?? 9) * 4.3).toFixed(1)})*.4;
  diffuseColor.rgb *= mix(.62, 1.22, g); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .34, vGl.y);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vGl.y * .85;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGl.x * uGlow;');
  };
  m.customProgramCacheKey = () => 'magallanes-glow' + (opts.grime ?? 9);
  m.name = name;
  return m;
}

const _c = new THREE.Color();
/** Pinta una geometría: color, emisión, metal y (opcional) hueso rígido. */
export function paint(g, color, { glow = 0, metal = 0, bone = null } = {}) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  _c.set(color);
  const col = new Float32Array(n * 3), gl = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
    gl[i * 2] = glow; gl[i * 2 + 1] = metal;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(gl, 2));
  if (bone !== null) {
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  return g;
}
