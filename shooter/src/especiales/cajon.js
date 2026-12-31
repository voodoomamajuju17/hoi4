import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * CAJONES — lo que cae del cielo con un arma especial (o un dron) adentro: caja con herrajes, tapa que se abre al tocar el piso, paracaídas de gajos
 * con los colores del bando y una columna de luz que se ve de lejos (ámbar: arma; celeste: dron).
 */
const caja = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).translate(x, y, z).toNonIndexed();
const junta = (L) => mergeGeometries(L);
const _geo = {};
function geos(k) {
  if (_geo[k]) return _geo[k]; const [w, h, d] = k === 'arma' ? [1.5, 0.4, 0.56] : [0.92, 0.5, 0.92], x = w / 2, z = d / 2, y0 = 0.09, e = 0.035, C = [], H = [], T = [], TH = [];
  C.push(caja(0, y0 + e / 2, 0, w, e, d)); for (const s of [-1, 1]) C.push(caja(0, y0 + h / 2, s * (z - e / 2), w, h, e), caja(s * (x - e / 2), y0 + h / 2, 0, e, h, d - e * 2));
  // costillas, cantoneras, patines y manijas
  for (const s of [-1, 1]) { for (const f of [-0.55, 0, 0.55]) H.push(caja(f * x, y0 + h / 2, s * (z + 0.012), 0.06, h - 0.03, 0.026)); H.push(caja(0, 0.045, s * z * 0.62, w * 0.96, 0.09, 0.09), caja(0, y0 + h - 0.02, s * (z + 0.008), w + 0.03, 0.045, 0.03), caja(s * (x + 0.008), y0 + h - 0.02, 0, 0.03, 0.045, d + 0.03)); for (const t of [-1, 1]) H.push(caja(s * (x + 0.006), y0 + h / 2, t * (z + 0.006), 0.075, h + 0.02, 0.075)); H.push(caja(s * (x + 0.05), y0 + h * 0.62, 0, 0.03, 0.03, 0.26), caja(s * (x + 0.026), y0 + h * 0.62, 0.115, 0.05, 0.03, 0.03), caja(s * (x + 0.026), y0 + h * 0.62, -0.115, 0.05, 0.03, 0.03)); }
  const F = [caja(0, y0 + 0.07, 0, w * 0.93, 0.07, d * 0.86)];                       // espuma donde apoya lo que trae
  // tapa: el origen es la bisagra, atrás
  T.push(caja(0, 0.03, z, w, 0.06, d)); for (const f of [-0.55, 0.55]) TH.push(caja(f * x, 0.066, z, 0.06, 0.02, d + 0.02)); TH.push(caja(0, 0.03, d + 0.006, w + 0.03, 0.05, 0.03)); for (const f of [-0.3, 0.3]) TH.push(caja(f * w, 0.0, d + 0.022, 0.07, 0.11, 0.03));
  return (_geo[k] = { cuerpo: junta(C), fierro: junta(H), fondo: junta(F), tapa: junta(T), tapaF: junta(TH), w, h: y0 + h, d });
}
let _luzMat = null, _hilo = null;
const COLOR = { arma: [1, 0.62, 0.2], dron: [0.25, 0.85, 1] };
/** Columna de luz que marca algo para agarrar. */
export function baliza(k, alto = 13) {
  _luzMat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'attribute vec3 aC; varying vec2 vU; varying vec3 vN, vV, vC; void main() { vU = uv; vC = aC; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uT; varying vec2 vU; varying vec3 vN, vV, vC; void main() { float c = abs(dot(normalize(vN), normalize(vV))), a = pow(1. - vU.y, 1.7) * pow(c, 1.6) * (.75 + .25 * sin(uT * 3.2 - vU.y * 14.)) * smoothstep(1.2, 5., length(vV)); gl_FragColor = vec4(vC * a * .95, a); }' });
  const g = (_geo['b' + k] ??= (() => { const q = new THREE.CylinderGeometry(0.34, 0.2, 1, 18, 8, true).translate(0, 0.5, 0), n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(COLOR[k], i * 3); q.setAttribute('aC', new THREE.BufferAttribute(c, 3)); return q; })());
  const m = new THREE.Mesh(g, _luzMat); m.scale.set(1, alto, 1); m.userData.owNoShadow = m.userData.owNoPrepass = true; m.renderOrder = 4; return m;
}
export const latido = (t) => { if (_luzMat) _luzMat.uniforms.uT.value = t % 1000; };

const _sello = {};
/** El escudo del bando pintado con plantilla. */
export function sello(t) {
  if (_sello[t]) return _sello[t]; const c = document.createElement('canvas'), F = FACCIONES[t]; c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = F.claro ?? '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 57, 0, 7); g.stroke(); g.translate(64 - 21 * 2, 64 - 21 * 2); g.scale(2, 2); g.lineWidth = 3;
  for (const m of (F.icono ?? '').matchAll(/<path d="([^"]+)"/g)) g.stroke(new Path2D(m[1])); for (const m of (F.icono ?? '').matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { g.beginPath(); g.arc(+m[1], +m[2], +m[3], 0, 7); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.globalAlpha = 0.5; for (let i = 0; i < 130; i++) g.fillRect(r() * 128, r() * 128, 1 + r() * 5, 1 + r() * 2);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; return (_sello[t] = new THREE.MeshStandardMaterial({ map: T, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
}

function campana(t) {
  const F = FACCIONES[t], g = new THREE.SphereGeometry(2.5, 24, 9, 0, Math.PI * 2, 0, 1.22), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(F.hex), b = new THREE.Color(0xd9d4c4), u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const an = u.getX(i) * 12, gajo = Math.floor(an - 1e-4) & 1, f = an - Math.floor(an), k = 1 - u.getY(i); const infla = 1 + 0.05 * Math.sin(Math.PI * f) * k; p.setX(i, p.getX(i) * infla); p.setZ(i, p.getZ(i) * infla); p.setY(i, (p.getY(i) - 0.86) * 0.82 + (f < 0.02 || f > 0.98 ? 0.03 : 0)); const q = gajo ? a : b, s = 0.55 + 0.45 * k; c[i * 3] = q.r * s; c[i * 3 + 1] = q.g * s; c[i * 3 + 2] = q.b * s; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const tela = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 })), H = []; tela.position.y = 4.6; tela.castShadow = true;
  for (let i = 0; i < 12; i++) { const an = (i / 12) * 6.2832; H.push(Math.cos(an) * 2.35, 4.6 + 0.0, Math.sin(an) * 2.35, Math.sign(Math.cos(an)) * 0.5, 0.55, Math.sign(Math.sin(an)) * 0.22); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(H, 3)); _hilo ??= new THREE.LineBasicMaterial({ color: 0x2a2a26 });
  const o = new THREE.Group(); o.add(tela, new THREE.LineSegments(hg, _hilo)); o.userData.tela = tela; return o;
}

const _banda = {};
/** Arma el cajón. `mat(clave)`: los materiales del mundo; `adentro`: lo que trae, ya armado. */
export function armarCajon(k, t, mat, adentro, conTela) {
  const G = geos(k), g = new THREE.Group(), cs = FACCIONES[t].caja, m = (q, ma) => { const o = new THREE.Mesh(q, ma); o.castShadow = o.receiveShadow = true; return o; };
  const fierro = mat('metal') ?? mat(cs[1]), tapa = new THREE.Group(); tapa.position.set(0, G.h, -G.d / 2); tapa.add(m(G.tapa, mat(cs[0])), m(G.tapaF, fierro));
  const s = new THREE.Mesh(_geo.sello ??= new THREE.PlaneGeometry(0.34, 0.34), sello(t)); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.0605, G.d / 2); tapa.add(s); const s2 = new THREE.Mesh(_geo.sello, sello(t)); s2.scale.setScalar(0.72); s2.position.set(G.w * 0.14, G.h * 0.56, G.d / 2 + 0.001); g.add(s2);
  const banda = m((_geo['f' + k] ??= junta([caja(0, G.h * 0.5, G.d / 2 + 0.0025, G.w * 0.9, 0.035, 0.004), caja(0, G.h * 0.5, -G.d / 2 - 0.0025, G.w * 0.9, 0.035, 0.004)])), (_banda[k] ??= new THREE.MeshStandardMaterial({ color: new THREE.Color(...COLOR[k]), roughness: 0.6, emissive: new THREE.Color(...COLOR[k]), emissiveIntensity: 0.35 })));
  g.add(m(G.cuerpo, mat(cs[0])), m(G.fierro, fierro), m(G.fondo, mat('dark') ?? fierro), tapa, banda); if (adentro) { adentro.position.y += G.h - 0.16; g.add(adentro); }
  const tela = conTela ? campana(t) : null; if (tela) g.add(tela); const luz = baliza(k); luz.position.y = 0.1; luz.visible = !conTela; g.add(luz);
  g.userData = { tapa, tela, luz, adentro, alto: G.h, k: conTela ? 0 : 1 }; return g;
}
/** La tapa se abre y la tela se desinfla. `t`: segundos desde que tocó el piso. */
export function abrirCajon(g, t) {
  const U = g.userData, k = Math.min(1, Math.max(0, (t - 0.25) / 0.7)), e = 1 - (1 - k) ** 3; U.tapa.rotation.x = -1.95 * (e + 0.12 * Math.sin(Math.min(1, k) * Math.PI) * (1 - k)); if (U.luz) U.luz.visible = true;
  if (U.tela) { const q = Math.min(1, t / 1.6); U.tela.scale.set(1 + q * 0.35, Math.max(0.03, 1 - q * 1.05), 1 + q * 0.35); U.tela.position.set(q * q * 2.6, 0.1 * (1 - q), q * 1.3); U.tela.rotation.z = -q * 0.5 * (1 - q); if (t > 7) { U.tela.scale.multiplyScalar(Math.max(0.01, 1 - (t - 7) / 1.2)); if (t > 8.2) { sueltaTela(g); } } }
}
export function sueltaTela(g) { const U = g.userData; if (!U.tela) return; U.tela.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } else if (o.isLineSegments) o.geometry.dispose(); }); U.tela.removeFromParent(); U.tela = null; }
