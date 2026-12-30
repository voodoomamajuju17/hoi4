import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeNoise } from './noise.js';

/**
 * Árboles, matas y rocas. Todo por código:
 *   - las ramas crecen recursivas y las hojas son ramitas recortadas por textura
 *     (la sombra y el prepaso las recortan igual: ver render/recorte.js);
 *   - las rocas son un elipsoide con ruido, partido por planos;
 *   - `Manto` reparte todo en InstancedMesh por variante y nivel de detalle.
 * Lo visual no toca la colisión ni la navegación, salvo `rocaBase`, que es la
 * forma gruesa que comparten la roca que se ve y la que frena balas.
 */
export function azar(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Número fijo 0..1 para un punto del mapa: decide detalles sin gastar el azar del kit. */
export const huella = (x, z, k = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ------------------------------------------------------------------ hojas */

const UMBRAL = 0.42;

/** Atlas de 4 celdas: ramita suelta, mata tupida, fronda de palmera o helecho, y la última partida en hoja ancha y espigas. Mipmaps propios para que de lejos no se pelen. */
function texturaHojas() {
  const W = 1024, H = 256, Q = 4, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true }), r = azar(41);
  const hoja = (x, y, a, l) => {
    const v = 150 + r() * 95, w = l * (0.36 + r() * 0.1);
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0);
    // borde festoneado, como la lenga
    const N = 7, pt = (k, s) => { const t = k / N, q = Math.sin(Math.PI * Math.pow(t, 0.8)) * w * (k % 1 ? 0.9 : 1.06); return [s * q, -t * l]; };
    for (let k = 0.5; k <= N; k += 0.5) c.lineTo(...pt(k, 1));
    for (let k = N - 0.5; k > 0; k -= 0.5) c.lineTo(...pt(k, -1));
    c.closePath();
    c.fillStyle = `rgb(${v},${v * (0.93 + r() * 0.07)},${v * 0.86})`; c.fill();
    c.strokeStyle = `rgba(70,60,40,.35)`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * 0.92);
    for (let k = 1; k < 5; k++) { const y1 = (-l * k) / 6; c.moveTo(0, y1); c.lineTo(w * 0.7, y1 - l * 0.13); c.moveTo(0, y1); c.lineTo(-w * 0.7, y1 - l * 0.13); }
    c.stroke(); c.restore();
  };
  const tallo = (x0, y0, x1, y1, w) => { c.strokeStyle = 'rgb(74,58,46)'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  // ramita: eje y laterales alternos
  c.save(); c.beginPath(); c.rect(2, 2, 252, 252); c.clip();
  tallo(128, 256, 128, 34, 3.4);
  for (let k = 0; k < 9; k++) {
    const y = 226 - k * 22, s = k % 2 ? 1 : -1, l = (92 - Math.abs(k - 3) * 9) * (0.85 + r() * 0.25), a = s * (0.95 + r() * 0.25);
    const ex = 128 + Math.sin(a) * l, ey = y - Math.cos(a) * l;
    tallo(128, y, ex, ey, 1.8);
    for (let i = 0; i < 6; i++) { const t = (i + 1) / 6; hoja(128 + (ex - 128) * t, y + (ey - y) * t, a + (i % 2 ? 0.95 : -0.95) * (1 - t * 0.7), 25 + r() * 10); }
    hoja(ex, ey, a, 28);
  }
  for (let i = 0; i < 4; i++) hoja(128, 44 + i * 6, (i - 1.5) * 0.6, 32);
  c.restore();
  // mata: hojas chicas amontonadas en un disco irregular
  c.save(); c.beginPath(); c.rect(258, 2, 252, 252); c.clip();
  for (let i = 0; i < 420; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()), R = 104 * (0.78 + 0.22 * Math.sin(a * 3 + 1) * Math.sin(a * 5));
    hoja(384 + Math.cos(a) * q * R, 132 + Math.sin(a) * q * R, r() * 6.283, 13 + r() * 9);
  }
  c.restore();
  // fronda: nervio y foliolos largos a los dos lados
  c.save(); c.beginPath(); c.rect(514, 2, 252, 252); c.clip();
  for (const s of [-1, 1]) for (let k = 0; k < 44; k++) {
    const t = k / 44, y = 250 - t * 236, l = 118 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.88)) * (0.9 + r() * 0.14) + 8, a = 0.5 + t * 0.35 + r() * 0.08, v = 150 + r() * 80;
    const ex = 640 + s * Math.cos(a) * l, ey = y - Math.sin(a) * l * 0.62, w = 4.6 - t * 1.6;
    c.fillStyle = `rgb(${v},${v},${v * 0.86})`; c.beginPath(); c.moveTo(640, y - w); c.quadraticCurveTo(640 + s * l * 0.5, y - l * 0.3 - w, ex, ey); c.quadraticCurveTo(640 + s * l * 0.5, y - l * 0.24 + w, 640, y + w); c.fill();
  }
  c.strokeStyle = 'rgb(150,140,96)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(640, 256); c.lineTo(640, 12); c.stroke();
  c.restore();
  // hoja ancha (banano): lámina entera con rajaduras hasta el nervio
  c.save(); c.beginPath(); c.rect(770, 2, 124, 252); c.clip();
  { const an = (t) => 58 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.07 + t * 0.93)), 0.55); c.fillStyle = 'rgb(205,205,176)'; c.beginPath(); c.moveTo(832, 254);
    for (let k = 0; k <= 40; k++) c.lineTo(832 + an(k / 40) * (0.94 + r() * 0.08), 252 - k * 6.2); for (let k = 40; k >= 0; k--) c.lineTo(832 - an(k / 40) * (0.94 + r() * 0.08), 252 - k * 6.2); c.closePath(); c.fill();
    for (const s of [-1, 1]) for (let k = 0; k < 46; k++) { const y = 246 - k * 5.3, v = 120 + r() * 120; c.strokeStyle = `rgba(${v},${v},${v * 0.8},.5)`; c.lineWidth = 2; c.beginPath(); c.moveTo(832, y); c.lineTo(832 + s * 62, y - 16); c.stroke(); }
    c.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const y = 226 - k * 27 - r() * 10, w = 2 + r() * 5; c.beginPath(); c.moveTo(832 + s * (6 + r() * 14), y); c.lineTo(832 + s * 64, y - 17 - w); c.lineTo(832 + s * 64, y - 17 + w); c.fill(); } c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgb(232,228,170)'; c.lineWidth = 4; c.beginPath(); c.moveTo(832, 254); c.lineTo(832, 14); c.stroke(); }
  c.restore();
  // espigas de trigo
  c.save(); c.beginPath(); c.rect(898, 2, 124, 252); c.clip();
  for (let k = 0; k < 26; k++) {
    const x = 902 + r() * 116, x1 = x + (r() - 0.5) * 22, y1 = 16 + r() * 62, v = 165 + r() * 70;
    c.strokeStyle = `rgb(${v * 0.82},${v * 0.8},${v * 0.62})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x, 130, x1, y1 + 30); c.stroke();
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { c.save(); c.translate(x1, y1 + 32 - i * 5); c.rotate(s * 0.42); c.fillStyle = `rgb(${v},${v * 0.95},${v * 0.78})`; c.beginPath(); c.ellipse(0, -4, 2.5, 6, 0, 0, 7); c.fill(); c.restore(); }
    if (k % 3 === 0) { c.strokeStyle = `rgb(${v * 0.75},${v * 0.75},${v * 0.55})`; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 200); c.quadraticCurveTo(x + 10, 150, x + (r() < 0.5 ? -1 : 1) * 26, 160); c.stroke(); }
  }
  c.restore();
  const base = c.getImageData(0, 0, W, H).data, cel = (x, w) => Math.min(Q - 1, ((x * Q) / w) | 0);
  let n0 = new Float32Array(W * H * 4), mr = [0, 0, 0, 0], mg = [0, 0, 0, 0], mb = [0, 0, 0, 0], cnt = [0, 0, 0, 0];
  for (let i = 0; i < W * H; i++) { const k = cel(i % W, W); if (base[i * 4 + 3] > 200) { mr[k] += base[i * 4]; mg[k] += base[i * 4 + 1]; mb[k] += base[i * 4 + 2]; cnt[k]++; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, k = cel(x, W), a = base[i + 3] / 255;
    // el hueco lleva el color medio: si no, los mips mezclan con negro
    n0[o] = base[i] * a + (mr[k] / cnt[k]) * (1 - a); n0[o + 1] = base[i + 1] * a + (mg[k] / cnt[k]) * (1 - a); n0[o + 2] = base[i + 2] * a + (mb[k] / cnt[k]) * (1 - a); n0[o + 3] = a;
  }
  const cubre = (d, w, h, k, esc) => { let n = 0; for (let y = 0; y < h; y++) for (let x = (k * w) / Q; x < ((k + 1) * w) / Q; x++) if (d[(y * w + x) * 4 + 3] * esc > UMBRAL) n++; return n / ((w * h) / Q); };
  const meta = [0, 1, 2, 3].map((k) => cubre(n0, W, H, k, 1));
  const mips = [];
  for (let w = W, h = H, d = n0; ; ) {
    const esc = [1, 1, 1, 1];
    if (w < W && w >= 16) for (const k of [0, 1, 2, 3]) { let a = 0.5, b = 4; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (cubre(d, w, h, k, m) < meta[k]) a = m; else b = m; } esc[k] = b; }
    const u = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { const e = esc[cel(i % w, w)]; u[i * 4] = d[i * 4]; u[i * 4 + 1] = d[i * 4 + 1]; u[i * 4 + 2] = d[i * 4 + 2]; u[i * 4 + 3] = Math.min(255, d[i * 4 + 3] * e * 255); }
    mips.push({ data: u, width: w, height: h });
    if (w === 1 && h === 1) break;
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), s = new Float32Array(w2 * h2 * 4);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let k = 0; k < 4; k++) {
      const x1 = Math.min(w - 1, x * 2 + 1), y1 = Math.min(h - 1, y * 2 + 1), g = (X, Y) => d[(Y * w + X) * 4 + k];
      s[(y * w2 + x) * 4 + k] = (g(x * 2, y * 2 < h ? y * 2 : 0) + g(x1, y * 2 < h ? y * 2 : 0) + g(x * 2, y1) + g(x1, y1)) / 4;
    }
    w = w2; h = h2; d = s;
  }
  const t = new THREE.DataTexture(mips[0].data, W, H, THREE.RGBAFormat);
  t.mipmaps = mips; t.generateMipmaps = false;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Material de hoja + sus trozos para sombra y prepaso. `U` = { uT, uV (viento), uN (nieve) }. */
function materialHojas(U) {
  const tex = texturaHojas();
  const VIENTO = `
  { vec4 owI = instanceMatrix[3]; float f = owI.x*.37 + owI.z*.53, w = clamp(transformed.y*.18, 0., 1.);
    float g = sin(uT*1.1+f*.3)*.6 + sin(uT*2.3+f)*.4;
    transformed.x += (g*.045+.03)*uV*w;
    transformed += (vec3(sin(uT*4.3+position.x*5.+f), sin(uT*5.1+position.z*6.+f)*.8, cos(uT*3.7+position.y*5.+f)))*.018*uV*w; }`;
  const m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, alphaTest: UMBRAL });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uV; varying float vArriba;').replace('#include <begin_vertex>', '#include <begin_vertex>' + VIENTO + '\nvArriba = (mat3(instanceMatrix)*objectNormal).y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN; varying float vArriba;')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5,.54,.58), uN*smoothstep(.25,.85,vArriba+(diffuseColor.g-.1)*.8)*.85);`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;')
      // la hoja deja pasar luz: a contraluz se enciende
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Hoja(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r) {
  RE_Direct_Physical(l, p, n, v, cn, m, r);
  float tras = max(0., dot(-v, l.direction));
  r.directDiffuse += l.color*m.diffuseColor*vec3(1.1,1.05,.6)*RECIPROCAL_PI*(.22+.9*tras*tras*tras);
}
#undef RE_Direct
#define RE_Direct RE_Hoja`);
  };
  m.customProgramCacheKey = () => 'magallanes-hojas';
  const recorte = {
    uniforms: { ...U, tHoja: { value: tex } },
    pars: 'uniform float uT, uV; varying vec2 vHoja;', vertice: 'vHoja = uv;' + VIENTO,
    parsF: 'uniform sampler2D tHoja; varying vec2 vHoja;', fragmento: `if (texture2D(tHoja, vHoja).a < ${UMBRAL}) discard;`,
  };
  return { m, recorte };
}

/* ---------------------------------------------------------------- árboles */

/** Tubo que se afina siguiendo puntos. */
function tubo(P, R, lados, out) {
  const base = out.pos.length / 3, t = V(), a = V(), b = V(), n = V(), up = V(0.31, 0.2, 0.93);
  P.forEach((p, i) => {
    t.subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    a.crossVectors(t, up).normalize(); b.crossVectors(t, a);
    for (let k = 0; k <= lados; k++) {
      const q = (k / lados) * Math.PI * 2;
      n.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q));
      out.pos.push(p.x + n.x * R[i], p.y + n.y * R[i], p.z + n.z * R[i]); out.nor.push(n.x, n.y, n.z);
    }
    if (i) for (let k = 0; k < lados; k++) { const q = base + i * (lados + 1) + k, w = q - lados - 1; out.idx.push(w, w + 1, q, q, w + 1, q + 1); }
  });
}
const geoDe = (o) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
  if (o.uv) { g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3)); }
  g.setIndex(o.idx);
  return g;
};

/** Porte de las especies nuevas: alto, radio, ramas, desde dónde, largo, cuánto suben (`sube`) y tamaño de hoja. */
const PORTE = {
  ceiba: { alto: 10.5, radio: 0.34, hijos: 10, desde: 0.6, largo: 4.4, cae: 0.2, sube: 0.55, hoja: 1.75, raices: true },
  acacia: { alto: 3.5, radio: 0.17, hijos: 9, desde: 0.5, largo: 3.1, cae: 0.5, sube: 0.7, hoja: 0.95, plana: true },
  cerezo: { alto: 3.4, radio: 0.2, hijos: 11, desde: 0.36, largo: 2.6, cae: 0.35, sube: 0.95, hoja: 0.95 },
  pino: { alto: 8.6, radio: 0.21, hijos: 13, desde: 0.74, largo: 3.5, cae: 0.25, sube: 0.42, hoja: 1.25 },
  cipres: { alto: 9.8, radio: 0.15, hijos: 30, desde: 0.05, largo: 0.95, cae: 0.7, sube: 2.4, hoja: 0.8 },
  jacaranda: { alto: 4.6, radio: 0.23, hijos: 12, desde: 0.4, largo: 3.1, cae: 0.35, sube: 0.95, hoja: 1.15 },
  alamo: { alto: 9.4, radio: 0.19, hijos: 24, desde: 0.14, largo: 1.9, cae: 0.75, sube: 1.9, hoja: 1.1 },
};
/** Hace crecer un árbol y devuelve sus ramas; las mallas de cada nivel salen todas del mismo esqueleto. */
function esqueleto(tipo, seed) {
  const r = azar(seed), ramas = [], d = V();
  const E = PORTE[tipo];
  const viento = tipo === 'bandera' ? 0.42 : tipo === 'seca' ? 0.24 : 0.05;
  const crece = (p, dir, largo, radio, nivel) => {
    const n = nivel === 0 ? 8 : nivel === 1 ? 5 : 3, P = [p.clone()], R = [radio], q = p.clone();
    d.copy(dir);
    const local = d.clone();
    for (let i = 1; i <= n; i++) {
      const t = i / n, w = nivel === 0 ? viento * Math.pow(t, 1.3) * 0.95 : viento * 0.45;
      local.x += w * 0.9 + (r() - 0.5) * (nivel ? 0.42 : 0.2); local.z += (r() - 0.5) * (nivel ? 0.42 : 0.2);
      local.y += nivel === 0 ? 0.05 : nivel === 1 ? (0.1 - local.y) * 0.24 + 0.05 : (r() - 0.4) * 0.3;
      if (E?.plana && nivel) local.y *= 0.35; if (tipo === 'alamo' && nivel === 1) local.y += 0.32;
      local.normalize();
      q.addScaledVector(local, largo / n);
      P.push(q.clone()); R.push(radio * (1 - t * (nivel === 0 ? 0.74 : 0.8)));
    }
    ramas.push({ P, R, nivel });
    const hijos = nivel === 0 ? E?.hijos ?? (tipo === 'alta' ? 15 : tipo === 'seca' ? 9 : 12) : nivel === 1 ? 5 : tipo === 'seca' && nivel === 2 ? 2 : 0;
    const desde = nivel === 0 ? E?.desde ?? (tipo === 'alta' ? 0.3 : 0.36) : 0.25;
    for (let i = 0; i < hijos; i++) {
      const t = desde + (1 - desde) * ((i + r() * 0.7) / hijos), k = Math.min(n - 1, Math.floor(t * n)), f = t * n - k;
      const o = P[k].clone().lerp(P[k + 1], f), eje = P[k + 1].clone().sub(P[k]).normalize();
      const az = i * 2.4 + r() * 0.9, h = V(Math.cos(az), nivel ? 0.15 : E?.sube ?? 0.35, Math.sin(az));
      // árbol bandera: del lado del viento casi no quedan ramas
      if (tipo === 'bandera' && nivel === 0) { h.x = h.x * 0.55 + 0.62; }
      h.addScaledVector(eje, nivel ? 0.9 : 0.35).normalize();
      const L = nivel === 0 ? E ? E.largo * (1.1 - t * E.cae) : (tipo === 'alta' ? 2.5 * (1.12 - t * 0.85) : 2.15 * (1.15 - t * 0.55)) : largo * (0.6 - t * 0.2);
      crece(o, h, L * (0.8 + r() * 0.4), Math.max(0.012, (R[k] * (1 - f) + R[k + 1] * f) * (nivel ? 0.6 : 0.52)), nivel + 1);
    }
  };
  const alto = E?.alto ?? { bandera: 4.7, alta: 6.2, seca: 4.9 }[tipo];
  crece(V(0, -0.1, 0), V(tipo === 'bandera' ? 0.06 : 0, 1, 0), alto, E?.radio ?? { bandera: 0.21, alta: 0.2, seca: 0.19 }[tipo], 0);
  if (E?.raices) for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * 0.5, c = Math.cos(a), s = Math.sin(a); ramas.push({ P: [V(c * 0.18, 1.9, s * 0.18), V(c * 0.42, 0.85, s * 0.42), V(c * 0.95, 0.2, s * 0.95), V(c * 1.5, -0.15, s * 1.5)], R: [0.05, 0.13, 0.12, 0.05], nivel: 1, raiz: true }); }
  return ramas;
}

function mallaTronco(ramas, lod) {
  const o = { pos: [], nor: [], idx: [] }, lados = [[8, 4, 3, 3], [6, 3, 3, 0], [4, 3, 0, 0]][lod];
  for (const b of ramas) {
    const l = lados[b.nivel];
    if (!l || (lod === 2 && b.nivel === 1 && b.R[0] < 0.035)) continue;
    let { P, R } = b;
    if (lod || b.nivel > 1) { const paso = b.nivel ? P.length - 1 : lod + 1; const I = P.map((_, i) => i).filter((i) => i % paso === 0 || i === P.length - 1); P = I.map((i) => P[i]); R = I.map((i) => R[i]); }
    if (b.nivel === 0) { R = [R[0] * 1.55, ...R.slice(1)]; }
    tubo(P, R, l, o);
  }
  return geoDe(o);
}

/** Hojas: tarjetas prendidas de las ramas finas, casi horizontales, que es como se arma la copa de la lenga. */
function mallaHojas(ramas, lod, seed, talla = 1) {
  const r = azar(seed + lod * 91), o = { pos: [], nor: [], uv: [], col: [], idx: [] };
  const finas = ramas.filter((b) => b.nivel === 2), centro = V(), box = new THREE.Box3();
  for (const b of finas) box.expandByPoint(b.P.at(-1));
  box.getCenter(centro);
  const tam = box.getSize(V()), a = V(), l = V(), n = V(), N = V(), p = V();
  const [porRama, esc] = [[5, 1], [1.7, 1.75], [0.42, 3.1]][lod];
  let resto = 0;
  for (const b of finas) {
    resto += porRama;
    for (; resto >= 1; resto--) {
      const t = 0.15 + r() * 0.85, k = Math.min(b.P.length - 2, Math.floor(t * (b.P.length - 1))), f = t * (b.P.length - 1) - k;
      p.copy(b.P[k]).lerp(b.P[k + 1], f);
      a.subVectors(b.P[k + 1], b.P[k]).normalize().add(V((r() - 0.5) * 1.5, (r() - 0.45) * 0.7, (r() - 0.5) * 1.5)).normalize();
      n.set((r() - 0.5) * 1.5, 1, (r() - 0.5) * 1.5); l.crossVectors(a, n).normalize(); n.crossVectors(l, a).normalize();
      if (n.y < 0) n.negate();
      const L = (0.62 + r() * 0.3) * esc * talla, W = L * (0.46 + r() * 0.06), mata = lod > 0 || r() < 0.3;
      N.subVectors(p, centro).divide(tam).multiplyScalar(2); const borde = Math.min(1, N.length() / 1.25);
      N.normalize().multiplyScalar(0.9).addScaledVector(n, 0.55).add(V(0, 0.35, 0)).normalize();
      const s = (0.42 + 0.5 * borde + 0.16 * THREE.MathUtils.clamp((p.y - centro.y) / tam.y + 0.5, 0, 1)) * (0.86 + r() * 0.28);
      const filas = lod === 0 ? 2 : 1, i0 = o.pos.length / 3, atras = mata ? 0.5 : 0.06;
      for (let j = 0; j <= filas; j++) {
        const v = j / filas, cae = -0.16 * L * v * v * (lod === 0 ? 1 : 0);
        for (const u of [-1, 1]) {
          o.pos.push(p.x + a.x * L * (v - atras) + l.x * W * u + n.x * cae, p.y + a.y * L * (v - atras) + l.y * W * u + n.y * cae, p.z + a.z * L * (v - atras) + l.z * W * u + n.z * cae);
          o.nor.push(N.x, N.y, N.z); o.col.push(s, s, s);
          o.uv.push(((mata ? 1 : 0) + 0.01 + 0.98 * (u * 0.5 + 0.5)) / 4, 0.005 + 0.99 * v);
        }
        if (j) { const q = i0 + j * 2; o.idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
      }
    }
  }
  return geoDe(o);
}

/** Palmera: tronco anillado que se arquea y corona de frondas que caen; las de abajo, secas. */
function palmera(seed, lod) {
  const r = azar(seed), H = 6.4 + r() * 2.2, dx = 0.5 + r() * 1.1, P = [], R = [], n = [14, 6, 3][lod];
  for (let i = 0; i <= n; i++) { const t = i / n; P.push(V(dx * t * t, -0.15 + t * H, Math.sin(t * 2) * 0.2)); R.push((0.21 - 0.09 * t + 0.16 * Math.pow(1 - t, 9)) * (lod === 0 && i % 2 ? 0.88 : 1)); }
  const o = { pos: [], nor: [], idx: [] }; tubo(P, R, [9, 6, 4][lod], o);
  const top = P.at(-1), h = { pos: [], nor: [], uv: [], col: [], idx: [] }, N = [22, 15, 9][lod];
  for (let i = 0; i < N; i++) { const t = i / N, seca = t > 0.8; fronda(h, top, i * 2.4 + r() * 0.4, seca ? -1.0 - r() * 0.25 : 1.15 - t * 1.35, (seca ? 1.5 : 2.6 + r() * 0.5) * (lod === 2 ? 1.1 : 1), (seca ? 0.34 : 0.52) * [1, 1.15, 1.6][lod], [5, 3, 2][lod], seca ? 0.5 : 1.15, 2, seca ? [1.25, 0.8, 0.42] : [0.7 + 0.3 * r(), 0.7 + 0.3 * r(), 0.7]); }
  return { tronco: geoDe(o), hojas: geoDe(h) };
}
/** Hoja larga en tira: sale de `p` hacia el rumbo `az` con elevación `el` y se dobla `cae` hacia el piso. `cel` es la celda del atlas (2 fronda, 3 hoja ancha). */
function fronda(o, p, az, el, L, W, S, cae, cel, col) {
  const c = Math.cos(az), s = Math.sin(az), i0 = o.pos.length / 3, q = p.clone(), u0 = cel === 3 ? 0.75 : cel / 4, uw = cel === 3 ? 0.125 : 0.25;
  for (let i = 0; i <= S; i++) {
    const t = i / S, e = el - cae * t * t * 1.5, ce = Math.cos(e), se = Math.sin(e);
    if (i) { q.x += c * ce * (L / S); q.y += se * (L / S); q.z += s * ce * (L / S); }
    for (const u of [-1, 0, 1]) {
      const y = u ? -0.28 * W : 0, k = 0.55 + 0.45 * t;
      o.pos.push(q.x - s * u * W - c * se * -y, q.y + y * ce, q.z + c * u * W - s * se * -y);
      const n = V(-c * se - s * u * 0.35, Math.abs(ce) + 0.35, -s * se + c * u * 0.35).normalize(); o.nor.push(n.x, n.y, n.z);
      o.col.push(col[0] * k, col[1] * k, col[2] * k); o.uv.push(u0 + uw * (0.5 + u * 0.485), 0.008 + 0.984 * t);
    }
    if (i) for (const j of [0, 1]) { const b = i0 + i * 3 + j; o.idx.push(b - 3, b - 2, b, b, b - 2, b + 1); }
  }
}
/** Plantas del sotobosque: helecho y banano. */
function planta(tipo, seed, lod) {
  const r = azar(seed), o = { pos: [], nor: [], uv: [], col: [], idx: [] }, he = tipo === 'helecho', n = (he ? [15, 9, 5] : [11, 8, 5])[lod];
  for (let i = 0; i < n; i++) {
    const az = i * 2.4 + r() * 0.5, k = 0.6 + r() * 0.4, c = [k, k, k * 0.9];
    if (he) fronda(o, V(Math.cos(az) * 0.05, 0.02, Math.sin(az) * 0.05), az, 0.75 + r() * 0.5, 1.05 + r() * 0.45, [0.24, 0.3, 0.42][lod], [4, 2, 2][lod], 0.95, 2, c);
    else { const b = 0.25 + r() * 1.1, a2 = az + 1; fronda(o, V(Math.cos(a2) * 0.12, b, Math.sin(a2) * 0.12), az, 1.0 + r() * 0.35, 1.5 + r() * 0.7, [0.27, 0.32, 0.42][lod], [5, 3, 2][lod], 1.0, 3, c); }
  }
  return geoDe(o);
}
/** Manojo de trigo: tarjetas cruzadas. */
function trigo(seed, lod) {
  const r = azar(seed), o = { pos: [], nor: [], uv: [], col: [], idx: [] };
  for (let i = 0; i < [5, 2][lod]; i++) {
    const a = (i * Math.PI) / [5, 2][lod] + r() * 0.3, c = Math.cos(a), s = Math.sin(a), w = 0.72, h = 1.02 + r() * 0.2, dx = (r() - 0.5) * 0.4, dz = (r() - 0.5) * 0.4, i0 = o.pos.length / 3;
    for (const v of [0, 1]) for (const u of [-1, 1]) { o.pos.push(dx + c * w * u, v * h - 0.04, dz + s * w * u); o.nor.push(0, 1, 0); const k = 0.5 + 0.5 * v; o.col.push(k, k, k); o.uv.push(0.875 + 0.125 * (0.5 + u * 0.48), 0.01 + 0.98 * v); }
    o.idx.push(i0, i0 + 1, i0 + 2, i0 + 2, i0 + 1, i0 + 3);
  }
  return geoDe(o);
}

/** Mata baja de calafate / mata negra. */
function mata(seed, lod) {
  const r = azar(seed), o = { pos: [], nor: [], uv: [], col: [], idx: [] };
  const n = [46, 16, 6][lod], esc = [1, 1.55, 2.3][lod];
  for (let i = 0; i < n; i++) {
    const az = r() * 6.283, q = Math.sqrt(r()), h = Math.sqrt(1 - q * q * 0.9) * (0.35 + r() * 0.65);
    const p = V(Math.cos(az) * q * 0.62, h * 0.52, Math.sin(az) * q * 0.62), N = V(p.x, p.y * 1.3 + 0.12, p.z).normalize();
    const a = V(N.x + (r() - 0.5), N.y * 0.8 + 0.3, N.z + (r() - 0.5)).normalize(), l = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(a).normalize();
    const L = (0.32 + r() * 0.2) * esc, s = (0.35 + h * 0.8) * (0.85 + r() * 0.3), i0 = o.pos.length / 3, u0 = lod === 0 && r() < 0.5 ? 0 : 1;
    for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      const c = v - 0.5;
      o.pos.push(p.x + a.x * L * c + l.x * L * 0.5 * u, Math.max(-0.05, p.y + a.y * L * c + l.y * L * 0.5 * u), p.z + a.z * L * c + l.z * L * 0.5 * u);
      o.nor.push(N.x, N.y, N.z); o.col.push(s, s, s); o.uv.push((u0 + 0.01 + 0.98 * (u * 0.5 + 0.5)) / 4, 0.005 + 0.99 * v);
    }
    o.idx.push(i0, i0 + 1, i0 + 2, i0 + 2, i0 + 1, i0 + 3);
  }
  return geoDe(o);
}

/** Tronco caído (tumbado sobre +x) y tocón. */
function tronco(seed, caido) {
  const r = azar(seed), o = { pos: [], nor: [], idx: [] };
  if (caido) {
    const P = [], R = [];
    for (let i = 0; i <= 7; i++) { P.push(V(-1.7 + i * 0.5, 0.07 + Math.sin(i) * 0.02, (r() - 0.5) * 0.08)); R.push(0.17 * (1 - i * 0.07)); }
    tubo([P[0].clone().add(V(0.12, 0, 0)), ...P, P.at(-1).clone().add(V(-0.05, 0, 0))], [0.02, ...R, 0.02], 9, o);
    for (let i = 0; i < 5; i++) { const b = P[2 + i % 5].clone(), f = V(0.4 + r() * 0.4, r() * 0.7, r() - 0.5).normalize(); tubo([b, b.clone().addScaledVector(f, 0.35), b.clone().addScaledVector(f, 0.55 + r() * 0.3).add(V(0, 0.05, 0))], [0.05, 0.035, 0.01], 4, o); }
  } else {
    const h = 0.34;
    tubo([V(0, -0.1, 0), V(0, 0.05, 0), V(0.01, h, 0), V(0.02, h - 0.03, 0)], [0.36, 0.24, 0.2, 0.01], 10, o);
    for (let i = 0; i < 5; i++) { const a = i * 1.256 + r(), f = V(Math.cos(a), 0, Math.sin(a)); tubo([f.clone().multiplyScalar(0.12).setY(0.12), f.clone().multiplyScalar(0.4).setY(0.02), f.clone().multiplyScalar(0.72).setY(-0.08)], [0.09, 0.06, 0.02], 5, o); }
    // astillas del corte
    for (let i = 0; i < 7; i++) { const a = r() * 6.28, q = 0.1 + r() * 0.08; tubo([V(Math.cos(a) * q, h - 0.05, Math.sin(a) * q), V(Math.cos(a) * q * 1.05, h + 0.05 + r() * 0.12, Math.sin(a) * q * 1.05)], [0.035, 0.004], 3, o); }
  }
  return geoDe(o);
}

/* ------------------------------------------------------------------ rocas */

const RUIDO = makeNoise(77);
const n3 = (x, y, z) => (RUIDO.n2(x + z * 0.37, y - z * 0.61) + RUIDO.n2(y + 17.3, z + x * 0.43) + RUIDO.n2(z - 9.1, x + y * 0.29)) / 3;

/** Forma gruesa de la roca k: ruido suave y cortes planos. */
function rocaBase(k) {
  const r = azar(900 + k * 37), cortes = [];
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + r(), y = r() * 1.5 - 0.45, q = V(Math.cos(a), y, Math.sin(a)).normalize(); cortes.push([q, 0.66 + r() * 0.24]); }
  const e = V(1.18, 0.86, 1.02);
  return (p) => {
    const f = 1 + n3(p.x * 1.1 + k * 9, p.y * 1.1, p.z * 1.1 + k * 4) * 0.55;
    p.multiply(e).multiplyScalar(f);
    for (const [n, d] of cortes) { const s = p.dot(n) - d * (0.94 + 0.12 * f); if (s > 0) p.addScaledVector(n, -s * 0.88); }
    return p;
  };
}
/** Colisión de la roca: la forma gruesa con pocos triángulos. */
export function rocaColision(k) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, S = rocaBase(k), v = V();
  for (let i = 0; i < p.count; i++) { S(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}
function rocaVista(k, detalle) {
  let g = new THREE.IcosahedronGeometry(1, detalle);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, S = rocaBase(k), v = V(), d = V();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i); S(v.copy(d));
    // estratos inclinados, lomos y picaduras
    const est = v.y * 5.2 + v.x * 1.7 + n3(v.x * 2, v.y * 2, v.z * 2) * 1.6, esc = Math.abs((est - Math.floor(est)) * 2 - 1);
    const lomo = 1 - Math.abs(n3(v.x * 2.6 + k, v.y * 2.6, v.z * 2.6)) * 3.2;
    const f = (Math.min(1, esc * 2.2) - 0.8) * 0.085 + lomo * 0.05 + n3(v.x * 6, v.y * 6, v.z * 6 + k) * 0.12 + n3(v.x * 14, v.y * 14, v.z * 14) * 0.05;
    v.addScaledVector(d, f);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ manto */

/**
 * Reparte cosas repetidas por el mapa. Cada variante tiene niveles de detalle y
 * cada nivel, partes que comparten la misma matriz por instancia. Cada tanto se
 * reasigna qué instancia va en qué nivel según la distancia (y el zoom).
 */
class Manto {
  constructor(raiz) { this.raiz = raiz; this.grupos = []; }

  /** niveles: [{ hasta, partes: [{ g, m, recorte, sombra }] }] · cosas: [{ x, z, m: Matrix4, c: [Color por parte] }] */
  poner(nombre, niveles, cosas) {
    if (!cosas.length) return;
    const n = cosas.length, xz = new Float32Array(n * 2), mat = new Float32Array(n * 16);
    const partes = niveles[0].partes.length, cols = Array.from({ length: partes }, () => new Float32Array(n * 3));
    cosas.forEach((t, i) => {
      xz[i * 2] = t.x; xz[i * 2 + 1] = t.z; t.m.toArray(mat, i * 16);
      for (let k = 0; k < partes; k++) t.c[k].toArray(cols[k], i * 3);
    });
    const nivel = new Int8Array(n).fill(-1);
    const N = niveles.map((l) => {
      const im = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage);
      const mallas = l.partes.map((p) => {
        const o = new THREE.InstancedMesh(p.g, p.m, 0);
        o.instanceMatrix = im;
        o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
        o.name = nombre; o.frustumCulled = false; o.visible = false; o.count = 0;
        o.userData.shared = true;
        if (p.recorte) o.userData.owRecorte = p.recorte;
        if (p.liviana) o.userData.owGeoSombra = p.liviana;
        if (p.sombra === false) o.userData.owNoShadow = true;
        this.raiz.add(o);
        return o;
      });
      return { hasta: l.hasta, im, mallas };
    });
    this.grupos.push({ n, xz, mat, cols, nivel, N });
  }

  actualizar(cam, zoom) {
    for (const g of this.grupos) {
      let cambia = false;
      for (let i = 0; i < g.n; i++) {
        const d = Math.hypot(g.xz[i * 2] - cam.x, g.xz[i * 2 + 1] - cam.z) * zoom, antes = g.nivel[i];
        let l = 0;
        // margen de 4 %: en el borde no parpadea entre dos niveles
        while (l < g.N.length && d > g.N[l].hasta * (antes >= 0 && antes <= l ? 1.04 : 1)) l++;
        if (l !== antes) { g.nivel[i] = l; cambia = true; }
      }
      if (!cambia) continue;
      g.N.forEach((L, l) => {
        let c = 0;
        for (let i = 0; i < g.n; i++) if (g.nivel[i] === l) {
          for (let k = 0; k < 16; k++) L.im.array[c * 16 + k] = g.mat[i * 16 + k];
          L.mallas.forEach((o, p) => { const a = o.instanceColor.array, s = g.cols[p]; a[c * 3] = s[i * 3]; a[c * 3 + 1] = s[i * 3 + 1]; a[c * 3 + 2] = s[i * 3 + 2]; });
          c++;
        }
        L.im.needsUpdate = true;
        for (const o of L.mallas) { o.count = c; o.visible = c > 0; o.instanceColor.needsUpdate = true; }
      });
    }
  }
}

/* -------------------------------------------------------------- por mapa */

/** Color de las especies nuevas: hoja [tono, saturación, luz, cuánto varía] y tronco. */
const VERDE = { palmera: [0.215, 0.42, 0.2, 0.1, [0.08, 0.14, 0.62]], ceiba: [0.27, 0.46, 0.13, 0.1, [0.1, 0.08, 0.72]], acacia: [0.19, 0.3, 0.2, 0.08, [0.07, 0.14, 0.5]], alamo: [0.2, 0.42, 0.2, 0.1, [0.13, 0.06, 0.85]], cerezo: [0.95, 0.62, 0.66, 0.08, [0.04, 0.2, 0.42]], pino: [0.27, 0.4, 0.15, 0.07, [0.05, 0.22, 0.6]], cipres: [0.3, 0.36, 0.12, 0.05, [0.07, 0.15, 0.5]], jacaranda: [0.735, 0.4, 0.5, 0.1, [0.07, 0.1, 0.45]] };
const DIST = { min: [9, 28, 45], low: [13, 40, 60], medium: [18, 50, 75], high: [30, 90, 110], ultra: [44, 130, 140] };

export class Naturaleza {
  constructor() {
    this.U = { uT: { value: 0 }, uV: { value: 1 }, uN: { value: 0 } };
    this.hoja = materialHojas(this.U);
    const arbol = (tipo, seed) => {
      const e = esqueleto(tipo, seed);
      return [0, 1, 2].map((l) => ({ tronco: mallaTronco(e, l), hojas: tipo === 'seca' ? null : mallaHojas(e, l, seed) }));
    };
    this._arbol = arbol; this._hecho = {};
    this.arboles = { bandera: [11, 23, 58].map((s) => arbol('bandera', s)), alta: [31, 47].map((s) => arbol('alta', s)), seca: [71, 83].map((s) => arbol('seca', s)) };
    this.matas = [5, 6].map((s) => [0, 1, 2].map((l) => mata(s, l)));
    this.caidos = [tronco(3, true), tronco(8, true)];
    this.tocon = tronco(4, false);
    this.rocas = [0, 1, 2, 3, 4].map((k) => [13, 6, 2].map((d) => rocaVista(k, d)));
  }

  /** Las especies de los mapas nuevos se arman la primera vez que hacen falta. */
  _especie(tipo) {
    return (this.arboles[tipo] ??= tipo === 'palmera' ? [17, 29, 43, 61].map((s) => [0, 1, 2].map((l) => palmera(s, l))) : [19, 37].map((s) => { const e = esqueleto(tipo, s); return [0, 1, 2].map((l) => ({ tronco: mallaTronco(e, l), hojas: mallaHojas(e, l, s, PORTE[tipo].hoja) })); }));
  }
  _planta(tipo) { return (this._hecho[tipo] ??= tipo === 'trigo' ? [5, 9].map((s) => [0, 1].map((l) => trigo(s, l))) : [7, 13].map((s) => [0, 1, 2].map((l) => planta(tipo, s, l)))); }

  /** @param {object} o { raiz, kit, terreno, mapa, calidad, mat } */
  armar({ raiz, kit, terreno, mapa, calidad, mat }) {
    const M = (this.manto = new Manto(raiz)), D = DIST[calidad] ?? DIST.medium, nieve = !!mapa.nevado, FL = mapa.flora ?? {}, otono = !!FL.otono, mar = mapa.sea ?? -99; this.tupido = new Set();
    this._t = -1e9;
    this.U.uV.value = mapa.wind ?? 1; this.U.uN.value = nieve ? 1 : 0;
    const matriz = (x, y, z, yaw, s, sy = s, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), V(s, sy, s));
    const corteza = mat('bark'), { m: hoja, recorte } = this.hoja;

    const listas = new Map(), a = (k, v) => { let l = listas.get(k); if (!l) listas.set(k, (l = [])); l.push(v); };
    for (const t of kit.trees) {
      const q = huella(t.x, t.z), q2 = huella(t.x, t.z, 1), q3 = huella(t.x, t.z, 2);
      const tipo = t.tipo ?? (FL.arboles ?? []).find((e) => q < e[1])?.[0] ?? 'seca', nv = this._especie(tipo).length, V2 = VERDE[tipo];
      const h = new THREE.Color(), tr = new THREE.Color();
      if (V2) h.setHSL(V2[0] + (q3 - 0.5) * 0.04, V2[1], V2[2] + t.tone * V2[3]);
      else if (nieve) h.setHSL(0.24 + q3 * 0.05, 0.3, 0.17 + t.tone * 0.1);
      else if (otono && t.tone > 0.4) { const k = (t.tone - 0.4) / 0.6; h.setHSL(0.012 + k * k * 0.1 + q3 * 0.02, 0.8 - k * 0.1, 0.24 + k * 0.13); }
      else h.setHSL(0.21 + q3 * 0.05, 0.5, 0.17 + t.tone * 0.12);
      if (tipo === 'seca') tr.setHSL(0.09, 0.05, 0.8 + q3 * 0.2); else if (V2) tr.setHSL(...V2[4]); else tr.setHSL(0.07, 0.1, 0.62 + q3 * 0.3);
      a(tipo + ((q2 * nv) | 0), { x: t.x, z: t.z, m: matriz(t.x, t.y + 0.05, t.z, tipo === 'bandera' ? t.yaw : q3 * 6.283, t.s, t.s * (0.92 + q2 * 0.16)), c: [tr, h] });
    }
    for (const [k, cosas] of listas) {
      const v = this.arboles[k.slice(0, -1)][+k.slice(-1)];
      M.poner('arbol-' + k, v.map((l, i) => ({ hasta: i === 2 ? 1e9 : D[i], partes: [{ g: l.tronco, m: corteza, sombra: i < 2, liviana: i ? null : v[1].tronco }, ...(l.hojas ? [{ g: l.hojas, m: hoja, recorte, sombra: i < 2, liviana: i ? null : v[1].hojas }] : [])] })), cosas);
    }

    // rocas del kit + piedritas alrededor
    const roca = mat('rock'), porK = [[], [], [], [], []], chicas = [];
    const tono = (x, z) => new THREE.Color().setHSL(0.08, 0.05 + huella(x, z, 3) * 0.08, 0.74 + huella(x, z, 4) * 0.26);
    const suelta = (x, z, s) => {
      const y = terreno.height(x, z);
      if (kit.taken(x, z, 0.4) || y < mar - 0.6) return;
      chicas.push({ x, z, m: matriz(x, y + s * 0.15, z, huella(x, z, 5) * 6.283, s, s * 0.75, huella(x, z, 6) - 0.5, huella(x, z, 7) - 0.5), c: [tono(x, z)], k: (huella(x, z, 8) * 5) | 0 });
    };
    for (const k of kit.rocks) {
      porK[k.k].push({ x: k.x, z: k.z, m: k.m, c: [tono(k.x, k.z)] });
      const n = 2 + ((huella(k.x, k.z, 9) * 6) | 0);
      for (let i = 0; i < n; i++) { const an = huella(k.x, k.z, 20 + i) * 6.283, d = k.s * (1.05 + huella(k.x, k.z, 40 + i) * 1.1); suelta(k.x + Math.cos(an) * d, k.z + Math.sin(an) * d, 0.09 + Math.pow(huella(k.x, k.z, 60 + i), 2) * 0.28 * Math.min(1.4, k.s)); }
    }
    porK.forEach((l, k) => M.poner('roca-' + k, this.rocas[k].map((g, i) => ({ hasta: [D[0] * 0.8, D[1], 1e9][i], partes: [{ g, m: roca, sombra: i < 2 }] })), l));
    for (let k = 0; k < 5; k++) M.poner('piedra-' + k, [{ hasta: D[2] * 0.6, partes: [{ g: this.rocas[k][2], m: roca, sombra: false }] }], chicas.filter((c) => c.k === k));

    // sotobosque: matas donde hay pasto, troncos y tocones cerca de los árboles
    const r = azar(mapa.seed * 31 + 5), matas = [[], []], caidos = [[], []], tocones = [];
    const libre = (x, z) => !kit.taken(x, z, 1.2) && !mapa.paths.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) < w * 0.5 + 1.2; });
    const total = FL.matas ?? 0, H = mapa.half - 6, CM = FL.mata;
    for (let i = 0, k = 0; i < total && k < total * 9; k++) {
      const x = (r() * 2 - 1) * H, z = (r() * 2 - 1) * H, y = terreno.height(x, z);
      if (y < mar + 1.2 || y > 42 || terreno.noise.fbm(x * 0.03 + 9, z * 0.03, 3) < 0.02 || !libre(x, z)) continue;
      i++;
      const c = new THREE.Color(), s = 0.6 + r() * 0.75;
      if (nieve) c.setHSL(0.2, 0.2, 0.17 + r() * 0.08); else if (CM) c.setHSL(CM[0] + (r() - 0.5) * 0.04, CM[1], CM[2] + r() * CM[3]); else c.setHSL(0.17 + r() * 0.09, 0.34 + r() * 0.15, 0.13 + r() * 0.1);
      matas[r() < 0.5 ? 0 : 1].push({ x, z, m: matriz(x, y - 0.03, z, r() * 6.283, s, s * (0.75 + r() * 0.35)), c: [c] });
    }
    // follaje alto: helechos y bananos en manchones; tapan al que se agacha
    for (const [tipo, n, esc, hsl, umbral] of FL.plantas ?? []) {
      const L = [[], []];
      for (let i = 0, k = 0; i < n && k < n * 9; k++) {
        const x = (r() * 2 - 1) * (mapa.half + 14), z = (r() * 2 - 1) * (mapa.half + 14), y = terreno.height(x, z);
        if (y < mar + 0.45 || y > 60 || terreno.noise.fbm(x * 0.045 + (tipo === 'helecho' ? 3 : 21), z * 0.045, 2) < umbral || !libre(x, z)) continue;
        i++; const s = esc * (0.75 + r() * 0.5); L[r() < 0.5 ? 0 : 1].push({ x, z, m: matriz(x, y - 0.04, z, r() * 6.283, s), c: [new THREE.Color().setHSL(hsl[0] + (r() - 0.5) * 0.03, hsl[1], hsl[2] + r() * hsl[3])] });
        this.tupido.add(Math.floor(x / 2) * 4096 + Math.floor(z / 2));
      }
      L.forEach((l, k) => M.poner(tipo + k, this._planta(tipo)[k].map((g, i) => ({ hasta: [D[0] * 0.75, D[1] * 0.8, D[2] * 1.5][i], partes: [{ g, m: hoja, recorte, sombra: i < 2 ? undefined : false }] })), l));
    }
    // sembrados
    if (mapa.cultivos) {
      const L = [[], []], paso = 0.95;
      for (const c of mapa.cultivos) {
        const co = Math.cos(c.yaw ?? 0), si = Math.sin(c.yaw ?? 0);
        for (let a = -c.hx + 0.5; a < c.hx; a += paso) for (let b = -c.hz + 0.5; b < c.hz; b += paso) {
          const u = a + (r() - 0.5) * 0.4, v = b + (r() - 0.5) * 0.4, x = c.x + u * co + v * si, z = c.z - u * si + v * co; if (kit.taken(x, z, 0.5) || !libre(x, z)) continue;
          const s = 0.85 + r() * 0.3; L[r() < 0.5 ? 0 : 1].push({ x, z, m: matriz(x, terreno.height(x, z), z, r() * 6.283, s, s * (0.9 + r() * 0.2)), c: [new THREE.Color().setHSL(0.115 + r() * 0.015, 0.5, 0.3 + r() * 0.08)] });
          this.tupido.add(Math.floor(x / 2) * 4096 + Math.floor(z / 2));
        }
      }
      L.forEach((l, k) => M.poner('trigo' + k, this._planta('trigo')[k].map((g, i) => ({ hasta: [D[0], D[2]][i], partes: [{ g, m: hoja, recorte, sombra: false }] })), l));
    }
    for (const t of kit.trees) {
      const q = huella(t.x, t.z, 11);
      if (q > 0.24 || t.tipo || FL.caidos === false) continue;
      const an = huella(t.x, t.z, 12) * 6.283, d = 1.6 + huella(t.x, t.z, 13) * 2.4, x = t.x + Math.cos(an) * d, z = t.z + Math.sin(an) * d, yaw = huella(t.x, t.z, 14) * 6.283;
      if (!libre(x, z)) continue;
      const y = terreno.height(x, z), c = [new THREE.Color().setHSL(0.08, 0.08, 0.5 + q)];
      if (q < 0.13) {
        // el tronco se acuesta sobre la pendiente
        const cx = Math.cos(yaw) * 1.5, cz = -Math.sin(yaw) * 1.5, dy = terreno.height(x + cx, z + cz) - terreno.height(x - cx, z - cz);
        if (Math.abs(dy) < 1.4) caidos[q < 0.065 ? 0 : 1].push({ x, z, m: matriz(x, y, z, yaw, 0.95, 0.95, 0, Math.atan2(dy, 3)), c });
      } else tocones.push({ x, z, m: matriz(x, y, z, yaw, 0.8 + q), c });
    }
    matas.forEach((l, k) => M.poner('mata-' + k, this.matas[k].map((g, i) => ({ hasta: [D[0] * 0.7, D[1] * 0.7, D[2] * 1.3][i], partes: [{ g, m: hoja, recorte, sombra: i < 2 ? undefined : false }] })), l));
    caidos.forEach((l, k) => M.poner('caido-' + k, [{ hasta: D[2], partes: [{ g: this.caidos[k], m: corteza }] }], l));
    M.poner('tocon', [{ hasta: D[2], partes: [{ g: this.tocon, m: corteza }] }], tocones);
  }

  actualizar(t, camara) {
    this.U.uT.value = t;
    if (t - this._t < 0.25) return;
    this._t = t;
    this.manto?.actualizar(camara.position, Math.tan((camara.fov * Math.PI) / 360) / 0.7);
  }
}
