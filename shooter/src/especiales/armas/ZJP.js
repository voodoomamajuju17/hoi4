import * as THREE from 'three';
import { TILE, clamp, clamp01, damp } from '../ayuda.js';
import { FACCIONES } from '../../facciones/index.js';

/**
 * KATANA DE VIBRACIÓN — hoja vieja con motor en la empuñadura. Un toque es un tajo; mantener y soltar, una estocada de ocho metros que corta a todos los de
 * la línea. Con el botón de apuntar la hoja va al frente y para las balas. El primer corte después de una pausa es el que mata. Todo calienta: si se la
 * apura, el motor se traba y corta como un cuchillo.
 *
 * Los gestos se escriben como posturas (dónde va la mano, para dónde mira la punta, para dónde el filo) y de ahí salen la pose del arma y la estela.
 */
const N = 'Katana de Vibración', LARGO = 2.7, ESTOCADA = 8.5, V_EST = 42, T1 = 0.07, T2 = 0.1, T3 = 0.25, FAN = 18, r = () => (Math.random() - 0.5) * 2, ease = (x) => x * x * (3 - 2 * x);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _ARR = new THREE.Vector3(0, 1, 0);
const NOBALA = new Set(['Mina', 'Carga adhesiva', 'Granada', 'Cañón', 'Cohete', 'Explosión', 'Vehículo', 'Artillería', 'Andanada naval', 'Bomba', 'Misil', 'Atropello', 'Munición incendiaria', 'Lanzallamas Ceibo', 'Mazazo', 'Dona Fátima', 'Espina', 'Trampa de la selva', 'Defensa de la base', 'Nyati', 'Lanzaenjambre Asamblea', 'Fulminata', 'Ariete Pojia', 'Cañón del Desolador', 'Electroimán de Desguace', 'Motor del Espejismo']);
const CUERPO = new Set([N, 'Golpe']);      // esto lo para, pero no hay nada que devolver
const HOJA = { osc: [{ t: 'sine', f: 612, g: 0.1 }, { t: 'triangle', f: 1226, g: 0.05 }, { t: 'sawtooth', f: 153, g: 0.05 }], lp: 3200, ruido: { tipo: 'bandpass', f: 5300, q: 2.4, g: 0.12 }, am: { f: 92, k: 0.45 } };
const TRABADA = { ruido: [{ tipo: 'bandpass', f: 3600, q: 0.8, g: 0.2 }, { tipo: 'bandpass', f: 900, q: 1.6, g: 0.16 }], osc: [{ t: 'sawtooth', f: 74, g: 0.09 }], lp: 700, am: { f: 9, k: 0.7, t: 'square' } };

/* ------------------------------------------------------------ posturas */
/** Mano en `p`, punta hacia `t`, filo hacia `f` (ejes de la cámara, o del puño del soldado: X derecha, Y arriba, −Z al frente). */
const K = (px, py, pz, t, f) => { _y.fromArray(t).normalize(); _z.fromArray(f).addScaledVector(_y, -_z.dot(_y)).normalize().negate(); _x.crossVectors(_y, _z); return { p: new THREE.Vector3(px, py, pz), q: new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(_x, _y, _z)) }; };
const mezcla = (a, b, t, out) => { out.p.lerpVectors(a.p, b.p, t); out.q.slerpQuaternions(a.q, b.q, t); return out; };
const nueva = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() });
const M_ = [K(0.1, -0.24, -0.52, [0.0, 0.4, -0.92], [-1, -0.1, 0]), K(0.1, -0.24, -0.52, [-0.04, 0.4, -0.92], [1, -0.1, 0]), K(0.13, -0.24, -0.5, [-0.08, 0.42, -0.9], [-0.72, -0.64, -0.27])];
/** En primera persona. Cada tajo: atrás, al medio y del otro lado. */
const YO = {
  reposo: K(0.2, -0.28, -0.46, [-0.15, 0.76, -0.62], [-0.82, -0.05, -0.55]),
  guardia: K(0.27, -0.2, -0.5, [-0.9, 0.38, -0.24], [0.2, 0.72, -0.66]),
  carga: K(0.27, -0.12, -0.42, [0.32, 0.88, 0.05], [-0.62, 0.3, -0.7]),
  lanza: K(0.12, -0.23, -0.6, [-0.06, 0.3, -0.95], [-0.96, 0.1, 0.1]),
  tajo: [
    [K(0.33, -0.1, -0.36, [0.8, 0.5, 0.12], [-0.5, 0.3, -0.8]), M_[0], K(-0.24, -0.22, -0.42, [-0.94, -0.16, -0.28], [-0.3, -0.2, 0.9])],
    [K(-0.18, -0.1, -0.38, [-0.8, 0.46, 0.12], [0.45, 0.3, -0.82]), M_[1], K(0.33, -0.22, -0.4, [0.92, -0.14, -0.32], [0.3, -0.2, 0.9])],
    [K(0.24, -0.12, -0.42, [0.34, 0.93, 0.12], [-0.45, 0.3, -0.84]), M_[2], K(-0.05, -0.33, -0.46, [-0.62, -0.28, -0.74], [-0.45, -0.72, 0.52])],
  ],
};
/** El soldado: la hoja gira sobre el puño, el brazo lo pone su propio golpe. */
const EL = {
  reposo: K(0, 0, 0, [0.12, 0.9, -0.36], [-0.3, -0.2, -0.93]),
  guardia: K(0, 0, 0, [-0.78, 0.6, -0.26], [-0.1, -0.3, -0.95]),
  carga: K(0, 0, 0, [0.5, 0.72, 0.5], [-0.4, 0.4, -0.8]),
  lanza: K(0, 0, 0, [0.1, 0.05, -1], [-1, 0, -0.1]),
  tajo: [
    [K(0, 0, 0, [0.86, 0.45, 0.3], [-0.4, 0.3, -0.85]), K(0, 0, 0, [0.05, 0.05, -1], [-1, 0, 0]), K(0, 0, 0, [-0.94, -0.2, -0.2], [-0.2, -0.2, 0.95])],
    [K(0, 0, 0, [-0.8, 0.5, 0.3], [0.4, 0.3, -0.85]), K(0, 0, 0, [0, 0.05, -1], [1, 0, 0]), K(0, 0, 0, [0.94, -0.2, -0.2], [0.2, -0.2, 0.95])],
    [K(0, 0, 0, [0.1, 0.75, 0.65], [0, 0.65, -0.75]), K(0, 0, 0, [0, 0.2, -1], [0, -1, -0.2]), K(0, 0, 0, [0, -0.7, -0.7], [0, -0.7, 0.7])],
  ],
};
const HIP = YO.reposo, HIPR = new THREE.Euler().setFromQuaternion(HIP.q, 'XYZ'), CUELGA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, -0.25, 0.3));      // cómo cuelga la espada del puño del soldado (ver CUELGA en especiales/index.js)
/** Por dónde va el tajo `L` en `u` (0..1). */
const corte = (L, u, out) => (u < 0.5 ? mezcla(L[0], L[1], u * 2, out) : mezcla(L[1], L[2], u * 2 - 1, out));
/** Lleva la postura `k` a la pose del arma. */
function posa(E, k) {
  const g = E.pose; _q.copy(E.mio ? HIP.q : CUELGA).invert().multiply(k.q); _e.setFromQuaternion(_q, 'XYZ'); g.r[0] = _e.x; g.r[1] = _e.y; g.r[2] = _e.z; if (E.mio) { g.p[0] = k.p.x - HIP.p.x; g.p[1] = k.p.y - HIP.p.y; g.p[2] = k.p.z - HIP.p.z; } else g.p[0] = g.p[1] = g.p[2] = 0;
}

/* ------------------------------------------------------------ dibujo propio */
const VERT = 'attribute vec2 aL; varying vec2 vL; void main() { vL = aL; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
const FRAG = `uniform vec3 uC, uF; uniform float uK, uT; varying vec2 vL; float h(float n) { return fract(sin(n) * 43758.5453); }
void main() { float e = vL.x, v = vL.y, b = v * v * 1.7 + smoothstep(.86, .97, v) * 4.5, raya = .72 + .28 * h(floor(v * 46.) + floor(uT * 24.)), a = pow(1. - e, 1.25) * uK;
  gl_FragColor = vec4((mix(uC, vec3(1.), smoothstep(.9, 1., v) * .8) * b * raya + uF * v * v * v * 1.6) * a, clamp(b * a, 0., 1.)); }`;
/** El abanico de luz que deja el filo. */
function abanico(w) {
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(FAN * 12), 3).setUsage(THREE.DynamicDrawUsage), L = new Float32Array(FAN * 8), I = []; g.setAttribute('position', P);
  for (let i = 0; i < FAN; i++) { const e = 1 - i / (FAN - 1); for (let j = 0; j < 4; j++) { L[(i * 4 + j) * 2] = e; L[(i * 4 + j) * 2 + 1] = [0, 0.55, 0.9, 1][j]; } if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = i * 4 + j; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  g.setAttribute('aL', new THREE.BufferAttribute(L, 2)); g.setIndex(I);
  const u = { uC: { value: new THREE.Color() }, uF: { value: new THREE.Color() }, uK: { value: 1 }, uT: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.frustumCulled = false; m.visible = false; m.userData.owNoShadow = m.userData.owNoPrepass = true; m.renderOrder = 7; w.group.add(m); return { m, u, P };
}
/** Copia encendida de la línea del filo, pegada al arma: así brilla en la mano y en tercera persona. */
function brillo(E) {
  const o = E.piezas.filo?.[0]; if (!o?.parent) return null;
  const u = { uC: { value: new THREE.Color(0x7fdcff) }, uK: { value: 0 }, uG: { value: 0.0015 } }, m = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'uniform float uG; varying vec3 vP; void main() { vP = position; vec3 p = position + normal * uG; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec3 vP; void main() { gl_FragColor = vec4(uC * uK, uK); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.frustumCulled = false; m.userData.owNoShadow = m.userData.owNoPrepass = true; m.renderOrder = 3; o.add(m); return { m, u };
}
const _o = new THREE.Vector3(), _fq = new THREE.Quaternion(), LENTE = { k: 1 };
/** Prepara el marco de las posturas en el mundo: la cámara (con el lente del arma) o el puño del soldado. */
function marco(w, E) {
  if (E.mio) { const c = w.ctx.camera; _o.copy(c.position); _fq.copy(c.quaternion); LENTE.k = Math.tan((c.fov * Math.PI) / 360) / Math.tan((w.ctx.viewCamera.fov * Math.PI) / 360); return; }
  LENTE.k = 1; if (!E.g) { _o.copy(E.boca); _fq.identity(); return; } const { r: R } = E.pose; _o.copy(E.g.position); _fq.copy(E.g.quaternion).multiply(_q.setFromEuler(_e.set(R[0], R[1], R[2])).invert()).multiply(_q2.copy(CUELGA).invert());
}
/** Un punto del arma en la postura `k`, en el mundo (después de `marco`). */
const enMundo = (k, x, y, z, out) => { out.set(x, y, z).applyQuaternion(k.q).add(k.p); out.x *= LENTE.k; out.y *= LENTE.k; return out.applyQuaternion(_fq).add(_o); };
const FRIO = new THREE.Color(0x49c8ff), BLANCO = new THREE.Color(0xf4fbff), ROJO = new THREE.Color(0xff3a34), _c = new THREE.Color();
const tinte = (calor) => _c.copy(FRIO).lerp(BLANCO, clamp01(calor * 1.05));

/* ------------------------------------------------------------ a quién */
/** El punto de la chapa de `v` más cercano a (x, y, z) y para dónde mira ahí. Devuelve la distancia. */
function pegado(v, x, y, z, out, nor) {
  const D = v.def, c = Math.cos(v.yaw), s = Math.sin(v.yaw), cy = v.pos.y + (D.fly ? 0.15 : D.hy), px = x - v.pos.x, pz = z - v.pos.z, lx = px * c - pz * s, lz = px * s + pz * c, ly = y - cy;
  let a = clamp(lx, -D.hx, D.hx), b = clamp(lz, -D.hz, D.hz); const h = clamp(ly, -D.hy, D.hy), ex = D.hx - Math.abs(lx), ez = D.hz - Math.abs(lz), dentro = ex > 0 && ez > 0; if (dentro) { if (ex < ez) a = D.hx * Math.sign(lx || 1); else b = D.hz * Math.sign(lz || 1); }
  out.set(v.pos.x + a * c + b * s, cy + h, v.pos.z - a * s + b * c); const lado = Math.abs(a) > D.hx - 0.02 && !(Math.abs(b) > D.hz - 0.02 && ez < ex); nor?.set(lado ? Math.sign(a) * c : Math.sign(b) * s, 0.15, lado ? -Math.sign(a) * s : Math.sign(b) * c); return dentro ? Math.max(0, Math.abs(ly) - D.hy) : Math.hypot(out.x - x, out.y - y, out.z - z);
}
const aPie = (t) => !t.isVehicle || t.dron;
/** El fierro que está al alcance de la hoja. Deja en _p dónde y en _n hacia dónde. */
function fierro(w, E, alcance) {
  for (const v of w.vehicles) if (v.alive && v.team !== E.team && !v.fuera && !(v.def.fija && !v.driver) && Math.hypot(v.pos.x - E.ojo.x, v.pos.z - E.ojo.z) < v.def.hz + alcance + 1 && pegado(v, E.ojo.x + E.mira.x * alcance * 0.55, E.ojo.y - 0.3 + E.mira.y * alcance * 0.55, E.ojo.z + E.mira.z * alcance * 0.55, _p, _n) < alcance * 0.5) return v;
  return null;
}

/* ------------------------------------------------------------ golpes */
/** Le entra la hoja a `t`. `k`: daño a la gente, `kv`: a los vehículos. */
function entra(w, E, S, t, k, kv, primer, animate) {
  const sk = E.mio ? 1 : w.niveles[E.team].dmg, v = t.isVehicle && !t.dron, p = new THREE.Vector3(); if (v) p.copy(_p); else { w.medio(t, p); p.y += 0.1; }
  let murio = false;
  if (v) {
    murio = w.lastima(E.who, t, kv * sk, N, { ignora: true }); S.vn = S.vq === t && E.t - S.vt < 2.6 ? S.vn + 1 : 1; S.vq = t; S.vt = E.t;
    const D = t.def, que = D.fly ? 'motor' : 'oruga', sirve = t.alive && !D.fija && !t.sola && t.kind !== 'bestia'; if (sirve && S.vn >= 3 && !E.trabada) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); t._rompe(que, (p.x - t.pos.x) * c - (p.z - t.pos.z) * s >= 0 ? 1 : -1, E.who, p); S.vn = 0; w.suena('katana_abre', p, false, { maxDist: 120 }); }
    if (E.mio && sirve && !E.trabada) { S.marca.p.copy(p); S.marca.k = S.vn / 3; S.marca.n = que === 'motor' ? 'Motor' : t.P.ruedas ? 'Rueda' : 'Oruga'; S.marca.hasta = E.t + 1.6; }
  } else murio = w.lastima(E.who, t, t.dron ? t.max * 1.2 : k * sk * (t.isPlayer ? 0.7 : 1), N, { punto: E.ojo, dir: E.mira, ignora: !!t.dron });
  if (!v && t.isBot && t.alive) { t.aturT = Math.max(t.aturT ?? 0, w.time + 0.45); t.seenT = 0; }        // el que aguanta el tajo pierde un instante
  const vivo = !v && !t.dron && FACCIONES[t.team]?.vivo; w.suena(vivo ? 'katana_carne' : 'katana_chapa', p, false, { level: 1, maxDist: 70 }); if (primer) w.suena('katana_mata', p, false, { level: 1, maxDist: 110 });
  if (!animate || !w.seMira(p, 90)) return murio;
  S.lineas.push({ p, t: 0, dur: primer ? 0.26 : 0.17, l: S.lado ?? 0, primer, a: Math.random() * 0.5 - 0.25, d: E.mira.clone(), id: S.nl++ }); if (S.lineas.length > 8) S.lineas.shift();
  const dx = [-1, 1, 0][S.lado ?? 0]; _x.set(-E.mira.z, 0, E.mira.x).normalize().multiplyScalar(dx);        // para dónde iba la hoja
  if (vivo) { const q = _v.copy(p).addScaledVector(E.mira, -0.24); for (let i = 0; i < (primer ? 30 : 18); i++) { _w.copy(_x).multiplyScalar(1 + Math.random() * 5).addScaledVector(E.mira, Math.random() * 2); _w.x += r() * 1.4; _w.y += 0.4 + Math.random() * 2.6 - (dx ? 0 : 2); _w.z += r() * 1.4; w.nube(q, { vel: _w, c: [0.38, 0.026, 0.02], s: (0.026 + Math.random() * 0.045) * (E.mio ? 1 : 1.25), s1: 0.016, vida: 0.75, tile: TILE.DROPLET, estira: 0.6, freno: 0.8, cae: 15, alfa: 0.95, suave: 0.05 }); } for (let i = 0; i < (primer ? 9 : 6); i++) w.nube(q, { vel: _w.copy(_x).multiplyScalar(0.5 + i * 0.7).add(_n.set(r() * 0.7, 0.3 + Math.random(), r() * 0.7)), c: [0.44, 0.03, 0.024], s: 0.2, s1: primer ? 1 : 0.75, vida: 0.6, tile: TILE.MIST, freno: 4.5, cae: 3, alfa: 0.7, suave: 0.1 }); w.fx.bloodSpatterBehind?.(p, _v.copy(_x).multiplyScalar(0.6).addScaledVector(E.mira, 0.8).setY(-0.4).normalize()); }
  else { _w.copy(v ? _n : E.mira).multiplyScalar(v ? 0.8 : -0.5).addScaledVector(_x, 0.9); _w.y += 0.5; w._chispas(p, _w.normalize(), v ? 26 : 16, 13, 1.3); w._destello(p, v ? 0.55 : 0.4); w.luz(p, [1, 0.75, 0.42], v ? 11 : 18, 0.1, 8); }
  if (primer) { w.destello(p, { s: 0.3, s1: 1.7, vida: 0.12, k: 20, c: [0.75, 0.95, 1], tile: TILE.FLASH_CORE }); w.destello(p, { s: 0.3, s1: 1.4, vida: 0.22, k: 6, c: [1, 0.3, 0.26], tile: TILE.RING, gira: false }); w.luz(p, [0.6, 0.9, 1], v ? 6 : 13, 0.14, 8, 2); }
  return murio;
}
/** El tajo llega: en el medio del arco. */
function tajo(w, E, S, animate) {
  const primer = S.primer && !E.trabada, k = E.trabada ? 30 : 70 * (primer ? 1.9 : 1), v = fierro(w, E, LARGO); let n = 0, m = 0;
  for (const { t } of w.enCono(E.ojo, E.mira, LARGO, 48, E.team, { solo: aPie })) { if (n++ > 3) break; if (entra(w, E, S, t, k, 0, primer, animate)) m++; }
  if (v) { fierro(w, E, LARGO); entra(w, E, S, v, 0, E.trabada ? 30 : 130, primer, animate); n++; }
  if (E.mio) { const s = [-1, 1, 0][S.lado]; w.patea(E, { sube: S.lado === 2 ? -0.018 : 0.003, lado: -s * 0.012, rola: s * 0.028, golpe: n ? 0.7 : 0.2, sacude: m ? 0.2 : n ? 0.1 : 0 }); }
  if (n) S.pausa = primer ? 0.075 : 0.045;                     // la hoja se demora un instante en lo que corta
  else if (animate) { const T = w.toca(E.ojo, E.mira, 2.1, E.team); if (T.hit && !T.t && w.seMira(T.punto, 60)) { w.audio.play?.('impact', T.punto, { surface: T.sup, energy: 0.9 }); _p.copy(T.punto); w._chispas(_p, _n.copy(T.normal), 9, 9); } }
}
/** Hasta dónde llega la estocada sin comerse una pared. Deja en _v la dirección. */
function llega(w, E, S) {
  const s = E.who, l = Math.hypot(E.mira.x, E.mira.z) || 1, x = E.mira.x / l, z = E.mira.z / l; let L = ESTOCADA, choca = null; _v.set(x, 0, z);
  for (const [h, o] of [[0.45, 0], [1.15, 0.32], [1.15, -0.32]]) { _a.set(s.pos.x - z * o, s.pos.y + h, s.pos.z + x * o); const T = w.phys.raycast(_a, _v, ESTOCADA + 0.6, w.phys.MASK.WORLD); if (T.hit && (T.normal.y < 0.6 || h > 1)) L = Math.min(L, T.distance - 0.55); }
  if (!E.mio) while (L > 0.5 && !w.world.nav.clear(s.pos.x, s.pos.z, s.pos.x + x * L, s.pos.z + z * L)) L -= 0.5;
  for (const v of w.vehicles) if (v.alive && Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) < v.def.hz + L + 1) for (let d = 0.5; d < L; d += 0.5) if (pegado(v, s.pos.x + x * d, s.pos.y + 1, s.pos.z + z * d, _p) < 0.75) { L = d; choca = v; break; }
  S.choca = choca; return Math.max(0, L);
}
function estocada(w, E, S) {
  const L = llega(w, E, S); S.mov = 'estocada'; S.t = 0; S.lado = 0; S.dx = _v.x; S.dz = _v.z; S.largo = L; S.anduvo = 0; S.ax = E.who.pos.x; S.az = E.who.pos.z; S.dados.clear(); S.de.copy(E.who.pos).setY(E.who.pos.y + 1.05); S.ult = 0; S.primer = false; S.estela = 0.32;
  E.calor = Math.min(1, E.calor + 0.25); E.gasta(2); w.suena('katana_estocada', E.boca, E.mio, { maxDist: 100 }); w.seOye(E, 45); if (E.mio) w.patea(E, { sube: -0.01, rola: -0.04, golpe: 1.1, sacude: 0.16 });
}
/** Un paso del salto: lo mueve y corta a los que va pasando. */
function vuela(w, E, S, dt, animate) {
  const s = E.who, x0 = S.ax, z0 = S.az; S.anduvo += Math.max(0, (s.pos.x - x0) * S.dx + (s.pos.z - z0) * S.dz); S.ax = s.pos.x; S.az = s.pos.z; const falta = S.largo - S.anduvo, fin = falta < 0.35 || S.t > 0.34, v = fin ? 2.5 : Math.min(V_EST, (falta / Math.max(dt, 0.008)) * 0.55);
  if (E.mio) { const m = w.player.movement; m.velocity.x = S.dx * v; m.velocity.z = S.dz * v; } else { const e = (s.emp ??= { x: 0, y: 0, z: 0, h: 0 }); e.x = S.dx * v; e.z = S.dz * v; }
  w.porEnemigo(E.team, (t, p) => {
    if (S.dados.has(t) || !aPie(t) || Math.abs(p.y - s.pos.y - 1.1) > 1.9) return; const ex = p.x - x0, ez = p.z - z0, a = clamp(ex * S.dx + ez * S.dz, 0, Math.hypot(s.pos.x - x0, s.pos.z - z0) + 1.5), d = Math.hypot(ex - S.dx * a, ez - S.dz * a); if (d > 1.3) return;
    if (!w.seVen(_b.set(s.pos.x, s.pos.y + 1.2, s.pos.z), p)) return; S.dados.add(t); if (entra(w, E, S, t, E.trabada ? 30 : 95, 0, false, animate) && E.mio) w.patea(E, { golpe: 0.4, sacude: 0.12 });
  });
  if (!fin) return; if (S.choca?.alive && S.choca.team !== E.team) { pegado(S.choca, s.pos.x + S.dx, s.pos.y + 1, s.pos.z + S.dz, _p, _n); entra(w, E, S, S.choca, 0, 190, true, animate); if (E.mio) w.patea(E, { golpe: 1, sacude: 0.3 }); } S.mov = 'remate'; S.t = 0;
}

/** Para dónde correr hasta (x, z): derecho si se puede; si algo se interpone, por el costado que deje pasar. Deja el rumbo en `out`; false si no hay por dónde. */
function rumbo(w, S, s, x, z, out) {
  const N = w.world.nav, p = s.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; if (N.clear(p.x, p.z, x, z)) { S.vuelta = null; out.x = dx / d; out.z = dz / d; return true; }
  let V = S.vuelta; if (V && (Math.hypot(V.x - p.x, V.z - p.z) < 0.9 || !N.clear(p.x, p.z, V.x, V.z))) V = S.vuelta = null;
  if (!V && w.time > (S.miraT ?? 0)) { S.miraT = w.time + 0.35; let b = 1e9; for (const L of [4, 8, 14]) for (const a of [0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.7, -1.7]) { const c = Math.cos(a), n = Math.sin(a), ux = (dx * c - dz * n) / d, uz = (dx * n + dz * c) / d, qx = p.x + ux * L, qz = p.z + uz * L, t = L + Math.hypot(x - qx, z - qz); if (t < b && N.clear(p.x, p.z, qx, qz) && N.clear(qx, qz, x, z)) { b = t; V = S.vuelta = { x: qx, z: qz }; } } }
  if (!V) return false; const e = Math.hypot(V.x - p.x, V.z - p.z) || 1; out.x = (V.x - p.x) / e; out.z = (V.z - p.z) / e; return true;
}
/** El bot: corre con la hoja al frente, larga la estocada con aviso y de cerca corta. */
function piensa(w, E, S, dt) {
  const s = E.who; let T = E.usa && E.enMano ? E.blanco : null; S.bcd -= dt; S.bec -= dt; S.guardia = false; if (T) { S.presa = T; S.presaT = 0; } else if ((S.presaT += dt) < 4 && s.hp > 35 && !(s.target?.alive && s.target !== S.presa && s.lostT < 0.5)) T = S.presa;
  if (!T?.alive || (T.isVehicle && !E.usa) || w.time < (s.aturT ?? 0)) { S.hold = 0; return; }
  let tx = T.pos.x, tz = T.pos.z, planta = 2.1; s.golT = Math.max(s.golT ?? 0, 0.15); const v = T.isVehicle && !T.dron; if (v) { pegado(T, s.pos.x, s.pos.y + 1.1, s.pos.z, _p); tx = _p.x; tz = _p.z; planta = 1; }
  const x = tx - s.pos.x, z = tz - s.pos.z, d = Math.hypot(x, z) || 1, R = S.rumbo, frente = -(x * Math.sin(s.yaw) + z * Math.cos(s.yaw)) / d; if (S.mov === 'estocada') return;
  if (d < planta) R.x = R.z = 0; else { if (d < 4) { R.x = x / d; R.z = z / d; } else if (!rumbo(w, S, s, tx, tz, R)) { S.hold = 0; return; } const q = d > 9 && !S.vuelta ? Math.sin(w.time * 2.2 + s.stand * 40) * 0.35 : 0, k = S.hold > 0 ? 0.3 : 1, a = R.x; R.x = (R.x - R.z * q) * k; R.z = (R.z + a * q) * k; } s.salto = R; s.saltoT = 0.09;
  if (!E.usa) { S.guardia = E.enMano; return; }
  if (S.hold > 0) { S.hold += dt; if (S.hold > 0.56) { S.hold = 0; if (frente > 0.96 && d < 9 && !S.mov) estocada(w, E, S); S.bec = 2.8 + w.rnd() * 1.6; S.bcd = 0.8; } return; }
  S.guardia = !S.mov && d > 2.2; if (S.mov || S.bcd > 0) return; const alto = Math.abs(T.pos.y - s.pos.y) < 1.7 || v;
  if (d < (v ? 2 : 2.4) && alto && frente > 0.8) { S.pide = 'tajo'; S.pideT = 0.2; S.bcd = 0.5 + w.rnd() * 0.25 + E.calor * 0.3; }
  else if (S.bec <= 0 && d > 4 && d < 8 && alto && frente > 0.94 && E.calor < 0.62 && !E.trabada && w.world.nav.clear(s.pos.x, s.pos.z, T.pos.x, T.pos.z)) { S.hold = 0.001; w.suena('katana_carga', E.boca, false, { level: 1.1, maxDist: 60 }); }
}

export default {
  n: N, d: 'Corta gente y chapa, para las balas de frente y pega un salto que atraviesa a todos los de la línea.', como: 'Un toque corta. Mantené y soltá para la estocada. Apuntando, la hoja para las balas. Si la apurás, se calienta.', tiros: 40, unidad: 'cortes',
  def: { vel: 1, sinMira: true, hipPos: HIP.p.toArray(), hipRot: [HIPR.x, HIPR.y, HIPR.z], spreadHip: 1, drawTime: 0.7, recoil: { kickBack: 0.004, kickUp: 0.002, roll: 0.01, pitch: 0.001, freq: 9 } },
  mira: { tipo: 'filo', calor: true, carga: true, lejos: 12 },
  bot: {
    de: 0, a: 50, busca: 54, veh: 1, drones: false, error: 0.03, gatillo: () => false,       // el golpe lo decide `piensa`
    quiere: (w, E, T, d) => { const s = E.who; if (T.torreta) return false; if (T.isVehicle && Math.abs(T.speed ?? 0) > 5 && d > 7) return false; return d < 3.2 || (s.hp > 30 && rumbo(w, E.S, s, T.pos.x, T.pos.z, _v)); },
  },
  sonidos: {
    katana_saca: [{ ruido: 'white', f: 2400, f1: 6200, q: 2.2, n: 0.7, a: 0.02, d: 0.26 }, { golpe: [[2210, 60, 0.6, 0.5], [3370, 70, 0.4, 0.4], [5120, 80, 0.2, 0.3]], t: 0.2, n: 7 }, { onda: 'sine', f: 180, f1: 612, n: 0.3, a: 0.1, d: 0.5, t: 0.22 }],
    katana_tajo: [{ ruido: 'pink', f: 700, f1: 3800, q: 1.1, n: 1.2, a: 0.025, d: 0.11 }, { ruido: 'white', f: 5200, f1: 2400, q: 2.5, n: 0.45, a: 0.03, d: 0.14 }, { onda: 'triangle', f: 1900, f1: 1150, n: 0.13, a: 0.01, d: 0.18 }],
    katana_primero: [{ ruido: 'pink', f: 900, f1: 5600, q: 0.9, n: 1.5, a: 0.02, d: 0.12 }, { golpe: [[2637, 90, 0.7, 0.75], [3951, 100, 0.5, 0.6], [5919, 110, 0.3, 0.4]], n: 8, t: 0.03 }, { onda: 'sine', f: 150, f1: 48, n: 0.9, a: 0.002, d: 0.26, t: 0.03 }],
    katana_mata: { eco: 0.7, capas: [{ onda: 'sine', f: 96, f1: 34, n: 1, a: 0.002, d: 0.4 }, { golpe: [[1318, 90, 0.6, 1], [1975, 100, 0.45, 0.8], [2637, 110, 0.3, 0.7]], n: 9 }, { ruido: 'white', f: 7000, f1: 2800, q: 1.2, n: 0.6, a: 0.002, d: 0.3 }] },
    katana_carne: [{ ruido: 'brown', tipo: 'lowpass', f: 2200, f1: 400, n: 1.1, a: 0.001, d: 0.12 }, { ruido: 'pink', f: 3000, f1: 900, q: 0.9, n: 0.6, a: 0.002, d: 0.1 }],
    katana_chapa: [{ golpe: [[1240, 30, 0.7, 0.25], [2680, 40, 0.6, 0.2], [4310, 44, 0.4, 0.14]], n: 12 }, { ruido: 'white', f: 6200, f1: 3000, q: 1.6, n: 0.9, a: 0.001, d: 0.22 }, { onda: 'sawtooth', f: 2300, f1: 700, n: 0.12, a: 0.002, d: 0.16, lp: 4200 }],
    katana_abre: { eco: 0.5, capas: [{ golpe: [[230, 10, 1, 0.3], [610, 16, 0.7, 0.2], [1480, 20, 0.4, 0.12]], n: 16 }, { ruido: 'brown', tipo: 'lowpass', f: 1100, f1: 180, n: 1, a: 0.003, d: 0.3 }] },
    katana_para: [{ golpe: [[2093, 70, 0.8, 0.42], [3140, 80, 0.6, 0.3], [4698, 90, 0.35, 0.22]], n: 11, dur: 0.002 }, { ruido: 'white', f: 5000, f1: 2600, q: 1.4, n: 0.5, a: 0.001, d: 0.06 }],
    katana_carga: [{ onda: 'sine', f: 300, f1: 1180, n: 0.32, a: 0.12, d: 0.55 }, { onda: 'triangle', f: 602, f1: 2370, n: 0.13, a: 0.15, d: 0.55 }, { ruido: 'white', f: 1800, f1: 7000, q: 3, n: 0.3, a: 0.2, d: 0.5 }],
    katana_lista: [{ golpe: [[2637, 100, 0.6, 0.6], [5274, 110, 0.3, 0.4]], n: 6 }, { onda: 'sine', f: 1318, n: 0.18, a: 0.002, d: 0.2 }],
    katana_estocada: { eco: 0.5, capas: [{ ruido: 'pink', f: 400, f1: 5200, q: 0.7, n: 1.6, a: 0.02, d: 0.24 }, { onda: 'sawtooth', f: 1500, f1: 210, n: 0.2, a: 0.004, d: 0.32, lp: 3400 }, { onda: 'sine', f: 120, f1: 40, n: 0.9, a: 0.002, d: 0.28 }, { golpe: [[2349, 90, 0.5, 0.7], [3520, 100, 0.35, 0.5]], t: 0.16, n: 8 }] },
    katana_traba: [{ golpe: [[420, 12, 0.8, 0.12], [1130, 16, 0.5, 0.08]], n: 12 }, { onda: 'sawtooth', f: 610, f1: 70, n: 0.35, a: 0.004, d: 0.6, lp: 1600 }],
  },

  agarra(w, E) {
    Object.assign(E.S, { mov: null, t: 0, hold: 0, pide: null, pideT: 0, lado: 0, prox: 0, primer: true, ult: 9, pausa: 0, pego: false, guardia: false, listo: false, dados: new Set(), de: new THREE.Vector3(), lineas: [], nl: 0, vn: 0, vq: null, vt: -9, estela: 0, dx: 0, dz: 0, ax: 0, az: 0, largo: 0, anduvo: 0, bcd: 0, bec: 0.6, rumbo: { x: 0, z: 0 }, presa: null, presaT: 9, vuelta: null, k0: nueva(), k: nueva(), k1: nueva(), vib: 0, gu: 0, paT: 0, marca: { p: new THREE.Vector3(), k: 0, n: '', r: 28, hasta: -1 }, meta: { p: new THREE.Vector3(), chica: true, c: '#8fe6ff' } });
    const R = E.mio ? YO : EL; E.S.k.p.copy(R.reposo.p); E.S.k.q.copy(R.reposo.q); w.suena('katana_saca', E.who.pos, E.mio, { level: 0.9 });
  },
  guarda(w, E) { const S = E.S; for (const q of [S.fan, S.luz]) if (q) { q.m.removeFromParent(); q.m.material.dispose(); if (q === S.fan) q.m.geometry.dispose(); } S.fan = S.luz = null; for (const o of E.piezas.filo ?? []) o.position.x = o.userData.p0.x; E.marcas = null; E.carga = 0; },
  ocupada: (E) => !!E.S.mov,      // el último corte llega antes de que se tire la espada

  paso(w, E, dt, animate) {
    const S = E.S; if (!S.k) return; const bot = !E.mio; S.ult += dt; S.pideT -= dt; if (S.pideT <= 0) S.pide = null; if (bot) piensa(w, E, S, dt);
    E.calor = Math.max(0, E.calor - dt * (S.mov ? 0.08 : 0.3)); if (E.trabada && E.calor < 0.35) { E.trabada = false; w.suena('katana_lista', E.boca, E.mio, { level: 0.6 }); } E.aviso = E.mio && E.trabada ? 'Recalentada: dejala enfriar' : null;
    if (S.fan && (!E.enMano || (bot && !E.g?.visible))) S.fan.m.visible = false; if (!E.enMano) { S.mov = null; S.hold = 0; S.guardia = S.listo = false; E.carga = 0; E.marcas = null; return; }

    /* el gatillo: tocar es tajo, mantener carga la estocada */
    if (!bot) {
      if (E.aprieta) { S.hold = 0.0001; S.listo = false; } if (E.gatillo && S.hold > 0) S.hold += dt;
      if (S.hold > 0.2 && !E.trabada && !S.zumba) { S.zumba = true; w.suena('katana_carga', E.boca, true, { level: 0.7 }); } if (S.hold >= 0.45 && !S.listo && !E.trabada) { S.listo = true; w.suena('katana_lista', E.boca, true); }
      if (E.suelta) { if (w.ctx.input.fire) S.pide = null; else { S.pide = S.listo && !E.trabada ? 'estocada' : S.hold > 0 ? 'tajo' : null; S.pideT = 0.3; S.previo = Math.min(S.hold, T1); } S.hold = 0; S.listo = S.zumba = false; }
      S.guardia = E.dos && !S.mov && !(S.hold > 0) && !E.trabada; E.carga = S.hold > 0.12 && !E.trabada ? clamp01(S.hold / 0.45) : 0;
    }
    if (S.pide && (!S.mov || (S.mov === 'vuelta' && S.t > 0.07)) && E.tiros > 0) {
      const q = S.pide; S.pide = null; if (q === 'estocada') estocada(w, E, S);
      else { S.mov = 'tajo'; S.t = bot ? 0 : S.previo ?? 0; S.pego = false; S.primer = S.ult > 1.2; S.lado = S.prox; S.prox = (S.prox + 1) % 3; S.ult = 0; S.estela = 0.16; S.k0.p.copy(S.k.p); S.k0.q.copy(S.k.q); E.gasta(E.trabada ? 0.5 : 1); if (!E.trabada) E.calor += 0.13; w.seOye(E, 30); if (bot && animate) E.who.view?.culatazo(); w.suena(S.primer && !E.trabada ? 'katana_primero' : 'katana_tajo', E.boca, E.mio, { maxDist: 60 }); }
    }
    /* el movimiento en curso. Los soldados lo hacen un poco más lento: se tiene que ver venir */
    const len = bot ? 1.7 : 1; if (S.pausa > 0) S.pausa -= dt; else S.t += S.mov === 'tajo' ? dt / len : dt;
    if (S.mov === 'tajo') { if (!S.pego && S.t >= T1 + T2 * 0.45) { S.pego = true; tajo(w, E, S, animate); } if (S.t >= T1 + T2 && !(S.pausa > 0)) { S.mov = 'vuelta'; S.t = 0; } }
    else if (S.mov === 'estocada') vuela(w, E, S, dt, animate);
    else if (S.mov === 'remate') { if (S.t > 0.09) { S.mov = 'vuelta'; S.t = 0; } }
    else if (S.mov === 'vuelta' && S.t >= T3) S.mov = null;
    if (E.calor >= 1 && !E.trabada && S.mov !== 'estocada') { E.calor = 1; E.trabada = true; S.guardia = false; w.suena('katana_traba', E.boca, E.mio); w.suena('vapor', E.boca, E.mio, { level: 0.7 }); }
    if (!E.mio) return;
    if (S.listo) { const L = llega(w, E, S); S.meta.p.copy(E.who.pos).addScaledVector(_v, L); S.meta.p.y = w.world.floor(S.meta.p.x, S.meta.p.z) + 0.1; const M = [S.meta]; w.porEnemigo(E.team, (t, p) => { if (!aPie(t) || M.length > 6) return; const ex = p.x - E.who.pos.x, ez = p.z - E.who.pos.z, a = ex * _v.x + ez * _v.z; if (a > 0 && a < L + 1.5 && Math.abs(ex * _v.z - ez * _v.x) < 1.3) M.push({ t, k: 1 }); }); E.marcas = M; }
    else E.marcas = S.marca.hasta > E.t && S.marca.k > 0 && !E.trabada ? [S.marca] : null;
  },

  /** La hoja al frente para lo que viene de adelante; una de cada cuatro vuelve al que la tiró. */
  ampara(w, E, from, how) {
    const S = E.S; if (!from || !S.guardia || E.trabada || NOBALA.has(how)) return 1; const s = E.who, x = from.x - s.pos.x, z = from.z - s.pos.z, l = Math.hypot(x, z) || 1, m = Math.hypot(E.mira.x, E.mira.z) || 1; if ((x * E.mira.x + z * E.mira.z) / (l * m) < 0.64) return 1;
    E.calor += E.mio ? 0.035 : 0.02; S.paT = E.t; S.paL = r(); const by = s.lastByT === w.time ? s.lastBy : null;
    if (w.seMira(E.boca, 90) && E.t - (S.paS ?? -9) > 0.045) {
      S.paS = E.t; marco(w, E); const u = 0.25 + Math.random() * 0.5, p = enMundo(S.k, 0, 0.1 + 0.75 * u, 0.05 * u, _p); w._chispas(p, _w.set(x / l, 0.35 + Math.random() * 0.5, z / l).normalize(), 7, 9, 1.2); w.destello(p, { s: 0.1, s1: 0.3, vida: 0.07, k: 16, c: [0.8, 0.95, 1], tile: TILE.FLASH_CORE }); w.luz(p, [0.7, 0.9, 1], 30, 0.07, 7);
      w.suena('katana_para', E.boca, E.mio, { level: 0.8, maxDist: 90 }); if (E.mio) w.patea(E, { sube: 0.004, lado: r() * 0.006, rola: r() * 0.012, golpe: 0.3 });
    }
    if (by?.alive && !CUERPO.has(how) && w.rnd() < 0.25) { const p = w.medio(by, _a); if (w.seMira(p, 160)) { _v.copy(p).sub(E.boca); const L = _v.length(); w.destello(E.boca, { vel: _v.multiplyScalar(120 / L), s: 0.05, s1: 0.04, vida: L / 120, k: 26, c: [0.6, 0.9, 1], tile: TILE.STREAK, estira: 0.4, freno: 0, gira: false }); } w.lastima(s, by, 18, N, { punto: s.pos }); }
    return E.mio ? 0.08 : 0.35;
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.k) return; const R = E.mio ? YO : EL, pos = E.mio ? null : E.boca, len = E.mio ? 1 : 1.7, carga = E.trabada ? 0 : clamp01(S.hold / 0.45);

    /* la postura de este cuadro */
    const L = R.tajo[S.lado]; let k = S.k;
    if (S.mov === 'tajo') { const t = S.t; if (t < T1) mezcla(S.k0, L[0], ease(t / T1), k); else corte(L, clamp01((t - T1) / T2), k); }
    else if (S.mov === 'estocada') { k.p.lerp(R.lanza.p, 1 - Math.exp(-34 * dt)); k.q.slerp(R.lanza.q, 1 - Math.exp(-34 * dt)); }
    else if (S.mov === 'remate') corte(L, 0.5 + 0.5 * ease(clamp01(S.t / 0.09)), k);
    else { const meta = S.hold > 0.13 ? R.carga : S.hold > 0 ? R.tajo[S.prox][0] : S.guardia ? R.guardia : R.reposo, v = S.mov === 'vuelta' ? 11 : S.hold > 0 ? 20 : S.guardia ? 22 : 12, f = 1 - Math.exp(-v * dt); k.p.lerp(meta.p, f); k.q.slerp(meta.q, f); }
    S.vib = damp(S.vib, E.trabada ? 0 : 0.35 + 0.65 * Math.max(carga, E.calor, S.mov === 'tajo' || S.mov === 'estocada' ? 1 : 0), 14, dt); if (!E.enMano) return; marco(w, E); posa(E, k);
    const g = E.pose, tem = 0.0006 * S.vib + 0.004 * carga * carga, pa = Math.max(0, 1 - (E.t - S.paT) / 0.16); for (let i = 0; i < 3; i++) { if (E.mio) g.p[i] += r() * tem; g.r[i] += r() * tem * 3; } if (pa > 0) { g.r[2] += pa * 0.1 * (S.paL ?? 0); if (E.mio) g.p[2] += pa * 0.035; }

    /* zumbido */
    if (E.trabada) w.bucle(E.id, TRABADA, 0.6, pos, 0.9 + 0.3 * (1 - E.calor), 40); else w.bucle(E.id, HOJA, (E.mio ? 0.2 : 0.45) + 0.5 * S.vib * S.vib, pos, 0.82 + 0.22 * S.vib + 0.55 * carga, 40);

    /* el filo: tiembla de costado y se enciende */
    for (const o of P.filo ?? []) o.position.x = o.userData.p0.x + r() * 0.0016 * S.vib; S.luz ??= brillo(E); const enc = E.trabada ? 0.12 : 0.35 + 0.5 * E.calor + 1.6 * carga + (S.guardia ? 0.55 : 0) + (S.mov === 'tajo' || S.mov === 'estocada' ? 1.1 : 0) + pa;
    if (S.luz) { const u = S.luz.u; u.uC.value.copy(E.trabada ? ROJO : tinte(E.calor + carga * 0.4)); u.uK.value = enc * (0.8 + Math.random() * 0.4); u.uG.value = E.mio ? 0.0012 + 0.0022 * S.vib : 0.004 + 0.014 * carga; if (!E.mio) u.uK.value *= 1.6 + 2 * carga; }
    if (!w.seMira(E.boca, 90)) return;
    enMundo(k, 0, 0.12, -0.014, _a); enMundo(k, 0, 0.5, 0.012, _b); enMundo(k, 0, 0.85, 0.068, _w); const c0 = tinte(E.calor + carga * 0.4).getHex(); const an = E.mio ? 0.05 + 0.06 * carga : 0.05 + 0.15 * carga, kc = E.mio ? (enc - 0.4) * 0.45 : carga * 1.6; if (kc > 0.04) for (const [i, a, b] of [[0, _a, _b], [1, _b, _w]]) w.cinta(E.id + 'f' + i, a, b, { ancho: an, color: c0, brillo: E.mio ? 0.9 : 1.2 + carga, k: Math.min(1, kc) * (0.75 + Math.random() * 0.4), punta: i ? 0.5 : 1 });
    if (!E.mio && carga > 0.05 && E.tic(dt, 22, 'avi')) { w.destello(_w, { s: 0.25 + 0.5 * carga, s1: 0.06, vida: 0.09, k: 14 + 22 * carga, c: [0.55, 0.9, 1], tile: TILE.FLASH_CORE }); w.luz(_w, [0.45, 0.85, 1], 20 * carga, 0.07, 8); }      // el aviso: medio segundo de hoja encendida
    if (carga > 0.25) {      // la luz corre hacia la hoja
      if (E.tic(dt, 46 * carga, 'car')) { const p = enMundo(k, 0, 0.15 + Math.random() * 0.68, 0, _p); _n.set(r(), r(), r()).normalize(); w.destello(_v.copy(p).addScaledVector(_n, 0.32), { vel: _w.copy(_n).multiplyScalar(-1.9), s: 0.022, s1: 0.006, vida: 0.17, k: 12, c: [0.5, 0.88, 1], tile: TILE.STREAK, estira: 0.16, freno: 0, gira: false }); }
      w.luz(enMundo(k, 0, 0.55, 0, _p), [0.45, 0.85, 1], 9 * carga + (S.listo ? 8 : 0), 0.06, 6);
      if (carga >= 1 && !S.fogo) { S.fogo = true; for (const y of [0.3, 0.6, 0.85]) w.destello(enMundo(k, 0, y, 0.03, _p), { s: 0.1, s1: 0.42, vida: 0.13, k: 16, c: [0.7, 0.95, 1], tile: TILE.FLASH_CORE }); }
    } else S.fogo = false;
    if ((E.trabada || E.calor > 0.6) && Math.random() < dt * (E.trabada ? 26 : 10)) w.nube(enMundo(k, 0, 0.12 + Math.random() * 0.4, 0.03, _p), { vel: _w.set(r() * 0.15, 0.7, r() * 0.15), c: [0.8, 0.82, 0.85], s: 0.025, s1: 0.3, vida: 0.7, alfa: E.mio ? 0.16 : 0.3, cae: -0.4 });
    if (S.vib > 0.55 && Math.random() < dt * 16 * S.vib) w.destello(enMundo(k, 0, 0.12 + Math.random() * 0.7, 0, _p), { vel: _w.set(r() * 1.3, 0.6 + Math.random(), r() * 1.3), s: 0.02, s1: 0.008, vida: 0.3, k: 18, c: [1, 0.72, 0.4], cae: 8, estira: 0.05 });

    /* la estela */
    const F = (S.fan ??= abanico(w)); let u1 = -1, u0 = 0, kf = 1;
    if (S.mov === 'tajo' && S.t > T1) { u1 = clamp01((S.t - T1) / T2); u0 = Math.max(0, u1 - 0.85); } else if (S.mov === 'remate') { u1 = 0.5 + 0.5 * ease(clamp01(S.t / 0.09)); u0 = Math.max(0.3, u1 - 0.6); } else if (S.mov === 'vuelta' && S.t < 0.13 * len) { const q = S.t / (0.13 * len); u1 = 1; u0 = 0.15 + 0.8 * q; kf = 1 - q; }
    F.m.visible = u1 > 0.02 && u1 - u0 > 0.01;
    if (F.m.visible) {
      const A = F.P.array, K1 = S.k1;
      if (E.mio) {      // en la mano el plano del corte pasa por el ojo y no se vería: la estela es una cinta que mira a la cámara y cuelga del camino de la punta
        const cam = w.ctx.camera.position, u = (i) => u0 + ((u1 - u0) * i) / (FAN - 1); let sg = 0; corte(L, 0.5, K1); enMundo(K1, 0, 0.9, 0.075, _a); enMundo(K1, 0, 0.1, 0, _b); _y.subVectors(_b, _a); corte(L, 0.56, K1); enMundo(K1, 0, 0.9, 0.075, _b); _z.crossVectors(_x.subVectors(_a, cam), _b.sub(_a)); sg = Math.sign(_z.dot(_y)) || 1;
        for (let i = 0; i < FAN; i++) {
          const q = i / (FAN - 1), an = 0.5 * Math.sqrt(q) * (1 - 0.7 * q * q * q * q); corte(L, u(i), K1); enMundo(K1, 0, 0.9, 0.075, _a); corte(L, Math.min(1, u(i) + 0.03), K1); if (u(i) > 0.97) corte(L, u(i) - 0.03, K1); enMundo(K1, 0, 0.9, 0.075, _b); _y.subVectors(_b, _a); if (u(i) > 0.97) _y.negate(); _z.crossVectors(_x.subVectors(_a, cam), _y).normalize().multiplyScalar(sg * an);
          for (let j = 0; j < 4; j++) { const k = [1, 0.45, 0.1, 0][j], n = (i * 4 + j) * 3; A[n] = _a.x + _z.x * k; A[n + 1] = _a.y + _z.y * k; A[n + 2] = _a.z + _z.z * k; }
        }
      } else for (let i = 0; i < FAN; i++) { corte(L, u0 + ((u1 - u0) * i) / (FAN - 1), K1); for (let j = 0; j < 4; j++) { const y = [0.3, 0.6, 0.81, 0.87][j]; enMundo(K1, 0, y, -0.02 + (y - 0.1) * 0.11, _p); const n = (i * 4 + j) * 3; A[n] = _p.x; A[n + 1] = _p.y; A[n + 2] = _p.z; } }
      F.P.needsUpdate = true; F.u.uC.value.copy(E.trabada ? _c.set(0x8a8f94) : tinte(E.calor)).multiplyScalar(E.trabada ? 0.35 : S.primer ? 2.1 : 1.25); F.u.uF.value.copy(ROJO).multiplyScalar(S.primer && !E.trabada ? 2.2 : 0.25); F.u.uK.value = kf; F.u.uT.value = w.time % 60;
      if (S.mov !== 'vuelta' && !E.trabada) w.luz(enMundo(k, 0, 0.7, 0, _p), S.primer ? [0.8, 0.95, 1] : [0.4, 0.8, 1], S.primer ? 9 : 5, 0.05, 6);
    }
    /* la estocada: la hoja deja una raya de luz y el mundo pasa volando */
    if (S.mov === 'estocada' || S.estela > 0) {
      const s = E.who.pos; if (S.mov !== 'estocada') S.estela -= dt; else S.fin = (S.fin ??= new THREE.Vector3()).copy(s).setY(s.y + 1.05); if (S.fin && S.mov !== 'tajo') { const q = clamp01(S.estela / 0.32); for (const [i, h, a] of [[0, 0, 0.2], [1, 0.22, 0.05], [2, -0.3, 0.04]]) w.cinta(E.id + 'e' + i, _a.copy(S.de).setY(S.de.y + h - (E.mio ? 0.25 : 0)), _b.copy(S.fin).setY(S.fin.y + h - (E.mio ? 0.25 : 0)), { ancho: a * (0.4 + q), color: i ? 0xffffff : 0x59ccff, brillo: 1.3, k: q * (i ? 0.7 : 1) }); }
      if (S.mov === 'estocada' && E.mio) { const c = w.ctx.camera.position; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + w.time * 3, q = 0.55 + ((i * 7) % 5) * 0.16, x = Math.cos(a) * q, y = Math.sin(a) * q * 0.75; _a.set(c.x - S.dz * x + S.dx * 1.4, c.y + y, c.z + S.dx * x + S.dz * 1.4); _b.set(_a.x + S.dx * (4 + (i % 3) * 2), _a.y - y * 0.2, _a.z + S.dz * (4 + (i % 3) * 2)); w.cinta(E.id + 'v' + i, _a, _b, { ancho: 0.05, color: 0xbfe8ff, brillo: 1.4, k: 0.45 + Math.random() * 0.5 }); } }
      if (S.mov === 'estocada' && E.tic(dt, 60, 'pol')) { w.nube(_v.set(s.x + r() * 0.3, s.y + 0.12, s.z + r() * 0.3), { vel: _w.set(-S.dx * 2 + r(), 0.8, -S.dz * 2 + r()), c: [0.5, 0.47, 0.42], s: 0.2, s1: 1, vida: 0.6, alfa: 0.3, cae: 0.4 }); }
      if (S.estela <= 0) S.fin = null;
    }
    /* la raya que queda en lo que cortó */
    for (let i = S.lineas.length - 1; i >= 0; i--) {
      const l = S.lineas[i]; l.t += dt; const q = l.t / l.dur; if (q >= 1) { S.lineas.splice(i, 1); continue; } const h = l.primer ? 0.95 : 0.6, ab = Math.min(1, q * 6), x = l.l === 2 ? 0.12 : 1, y = l.l === 2 ? 1 : l.a; _n.set(-l.d.z, 0, l.d.x).normalize(); _a.copy(l.p).addScaledVector(_n, -x * h * ab).addScaledVector(_ARR, y * h * ab); _b.copy(l.p).addScaledVector(_n, x * h * ab).addScaledVector(_ARR, -y * h * ab);
      w.cinta(E.id + 'l' + l.id, _a, _b, { ancho: (l.primer ? 0.2 : 0.11) * (1 - q), color: l.primer ? 0xff5a50 : 0x8fe4ff, brillo: 1.5, k: 1 - q * q });
    }
  },
};
