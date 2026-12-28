/**
 * Graba las poses de la infantería: corre SIN CONEXIÓN el soldado procedural del shooter (src/battle/soldiers.js) y anota el giro y el
 * corrimiento de cada hueso, cuadro por cuadro. Lo empaqueta convertir.mjs con esbuild, porque el código del shooter pide `three` por nombre.
 */
import fs from 'node:fs';
import * as THREE from 'three';
import { Modelos } from '../../../shooter/src/battle/modelos.js';
import { SoldierFactory } from '../../../shooter/src/battle/soldiers.js';

let semilla = 1;
Math.random = () => { semilla = (semilla + 0x6d2b79f5) >>> 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const V3 = THREE.Vector3, _m = new THREE.Matrix4(), _p = new V3(), _q = new THREE.Quaternion(), _s = new V3();

/** `carpeta`: public/modelos del shooter. Devuelve { huesos, cuadros, datos: Float32Array(cuadros × huesos × 7), clips, boca }. */
export async function grabar(carpeta, fac, cls) {
  globalThis.fetch = async (f) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(f)) });
  const M = new Modelos(carpeta + '/'); M._img = async () => null; M.material = () => new THREE.MeshBasicMaterial();
  await M.cargar([fac + '_' + cls]);
  const F = new SoldierFactory(M), nb = M.m[fac + '_' + cls].huesos.length, datos = [], clips = {}, pesado = cls === 'antitanque';
  let v, s;
  const nuevo = (sem, o = {}) => {
    semilla = sem; v = F.make(fac, cls); v.fase = 0; v.ojoT = 99; v.ojoY = 0;
    s = { pos: new V3(), yaw: 0, vel: new V3(), alive: true, sprinting: false, crouched: false, aimPitch: 0, reloadT: 0, target: null, lostT: 0, ...o };
  };
  const corre = (t, dt = 1 / 60) => { for (let i = 0; i < Math.round(t / dt); i++) v.update(dt, s); };
  /** Giro y corrimiento que llevan un punto de la malla en reposo a la pose. */
  const foto = () => {
    v.mesh.updateMatrixWorld(true); const r = new Float32Array(nb * 7), I = v.mesh.skeleton.boneInverses;
    v.rig.bones.forEach((b, i) => {
      _m.multiplyMatrices(b.matrixWorld, I[i]).decompose(_p, _q, _s);
      if (_s.x < 0.5) { const w = v.rig.bones[Math.max(0, M.m[fac + '_' + cls].huesos[i].p)]; _m.multiplyMatrices(w.matrixWorld, I[M.m[fac + '_' + cls].huesos[i].p]).decompose(_p, _q, _s); }
      r.set([_q.x, _q.y, _q.z, _q.w, _p.x, _p.y, _p.z], i * 7);
    });
    return r;
  };
  /** Une el final con el principio: los `k` cuadros que sobran se funden sobre los primeros. */
  const cerrar = (L, k) => {
    const n = L.length - k;
    for (let i = 0; i < k; i++) { const a = L[n + i], b = L[i], u = (i + 1) / (k + 1); for (let h = 0; h < nb; h++) { const o = h * 7; let d = 0; for (let c = 0; c < 4; c++) d += a[o + c] * b[o + c]; const g = d < 0 ? -1 : 1; for (let c = 0; c < 7; c++) b[o + c] = a[o + c] * (1 - u) + b[o + c] * u * (c < 4 ? g : 1); } }
    return L.slice(0, n);
  };
  const guarda = (nombre, L, fps, ciclo, mas = {}) => {
    // giros vecinos del mismo lado, así el sombreador los puede mezclar en línea recta
    for (let f = 0; f < L.length; f++) for (let h = 0; h < nb; h++) { const o = h * 7, q = L[f], a = f ? L[f - 1] : [0, 0, 0, 1], oa = f ? o : 0; let d = 0, l = 0; for (let c = 0; c < 4; c++) { d += q[o + c] * a[oa + c]; l += q[o + c] ** 2; } l = (d < 0 ? -1 : 1) / Math.sqrt(l); for (let c = 0; c < 4; c++) q[o + c] *= l; }
    clips[nombre] = { i: datos.length, n: L.length, fps, ciclo, ...mas }; datos.push(...L);
  };
  const cinta = (n, dt, cada = null) => { const L = []; for (let i = 0; i < n; i++) { cada?.(i, i * dt); const k = Math.max(1, Math.round(dt / (1 / 90))); L.push(foto()); for (let j = 0; j < k; j++) { v.update(dt / k, s); s.reloadT = Math.max(0, s.reloadT - dt / k); } } return L; };

  // quieto: respira y mira para los costados
  nuevo(11); corre(4); { const n = 40, k = 6, giros = [0, 0.7, 0.7, -0.15, -0.8, -0.8, 0, 0]; guarda('quieto', cerrar(cinta(n + k, 1 / 7, (i) => { v.ojoT = 99; v.ojoY = giros[Math.floor((i / n) * giros.length) % giros.length] * (v.vivo ? 1 : 0.8); }), k), 7, true); }
  nuevo(12, { target: {} }); corre(4); { const T = (2 * Math.PI) / 1.7; guarda('apunta', cerrar(cinta(18, T / 16), 2), 16 / T, true); }
  nuevo(13, { target: {}, crouched: true }); corre(4); guarda('rodilla', cerrar(cinta(18, (2 * Math.PI) / 1.7 / 16), 2), (16 * 1.7) / (2 * Math.PI), true);
  // marchas: un ciclo entero de zancada; `avance` es lo que recorre el cuerpo en ese ciclo
  for (const [nombre, sp, apunta] of [['camina', 1.5, 0], ['corre', 2.9, 0], ['avanza', 2.6, 1]]) {
    nuevo(14, { target: apunta ? {} : null, vel: new V3(0, 0, -sp) }); v.vivo = false; corre(5);
    const T = 1 / (0.85 + sp * 0.15), n = 24, k = 2;
    guarda(nombre, cerrar(cinta(n + k, T / n), k), n / T, true, { avance: sp * T });
  }
  // tiros: la ráfaga del fusil, o el cohetazo y la recarga
  for (const [nombre, agachado] of [['tira', false], ['tirarod', true]]) {
    nuevo(15, { target: {}, crouched: agachado }); corre(4);
    if (pesado) { const dt = 1 / 14; guarda(nombre, cinta(36, dt, (i, t) => { if (!i) v.kick = 1; if (t >= 0.45 && t < 0.45 + dt) s.reloadT = 1.8; }), 14, false); }
    else guarda(nombre, cinta(16, 1 / 24, (i) => { if (i === 0 || i === 3 || i === 6) v.kick = 1; }), 24, false);
  }
  // caídas: de un tiro, para atrás; y volando de una explosión
  for (const [nombre, sem, d] of [['muere', 31, [0.15, 1, false, false]], ['vuela', 47, [0.35, 0.95, true, false]]]) {
    nuevo(sem, { target: {} }); corre(3); v.morir(...d); s.alive = false; v.update(1e-4, s);
    const L = cinta(38, 1 / 20); corre(5); L.push(foto()); guarda(nombre, L, 20, false);
  }
  const R = v.R, D = new Float32Array(datos.length * nb * 7); datos.forEach((d, i) => D.set(d, i * nb * 7));
  const W = M.m[fac + '_' + cls].mundo[M.m[fac + '_' + cls].idx.gun].t;
  return { huesos: nb, cuadros: datos.length, datos: D, clips, boca: [W.x + R.boca.x, W.y + R.boca.y, W.z + R.boca.z] };
}

/* ------------------------------------------------------------------ el obrero */
const suave = (u) => u * u * (3 - 2 * u), mezcla = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);
/** Lee una lista de momentos [[u, { ... }], ...] que da la vuelta: `u` de 0 a 1. */
const momento = (L, u) => { u -= Math.floor(u); let i = L.length - 1; while (i > 0 && L[i][0] > u) i--; const a = L[i], b = L[(i + 1) % L.length], fin = i + 1 < L.length ? b[0] : 1 + L[0][0], k = suave(Math.min(1, Math.max(0, (u - a[0]) / (fin - a[0])))), r = {}; for (const q in a[1]) r[q] = mezcla(a[1][q], b[1][q], k); return r; };
/**
 * Las piernas y la cadera salen del soldado; el torso y los brazos se mandan acá: cada mano va a buscar su lugar en la herramienta.
 * `reposo`: dónde quedó modelada cada cosa (ver obrero.mjs). Devuelve lo mismo que `grabar`, con cinco huesos de herramientas: dos en el lugar del arma y tres al final.
 */
export async function grabarObrero(carpeta, fac, cls, reposo) {
  globalThis.fetch = async (f) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(f)) });
  const M = new Modelos(carpeta + '/'); M._img = async () => null; M.material = () => new THREE.MeshBasicMaterial(); await M.cargar([fac + '_' + cls]);
  const F = new SoldierFactory(M), mod = M.m[fac + '_' + cls], n0 = mod.huesos.length, nb = n0 + 3, donde = [mod.idx.gun, mod.idx.carg, n0, n0 + 1, n0 + 2], datos = [], clips = {};
  let v, s; const nuevo = (sem, o = {}) => { semilla = sem; v = F.make(fac, cls); v.fase = 0; v.ojoT = 99; v.ojoY = 0; s = { pos: new V3(), yaw: 0, vel: new V3(), alive: true, sprinting: false, crouched: false, aimPitch: 0, reloadT: 0, target: null, lostT: 0, ...o }; };
  const _qc = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _t = new V3(), _e = new THREE.Euler(), inv = new THREE.Matrix4();
  /** Posición de una herramienta: `p` es el punto (0,0,0) de la pieza, `eje` para dónde va su +y y `frente` para dónde mira su -z. */
  const marco = (p, eje, frente) => { const y = new V3(...eje).normalize(), z = new V3(...frente).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new V3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p); };
  /** Pone el torso y los brazos según `o` = { torso: [cabeceo, giro, ladeo], cabeza, cosa, m (marco), pecho: el marco va pegado al pecho, D, I: lugar de cada mano (sobre la cosa: un número a lo largo del mango; o un punto) } y saca la foto. */
  const foto = (o) => {
    const b = v.rig.b, R = v.R, cad = b.hips.quaternion; if (o.torso) { giro(_qc, ...o.torso); b.chest.quaternion.copy(cad).invert().multiply(_qc); giro(_qh, ...(o.cabeza ?? [o.torso[0] * 0.35, o.torso[1] * 0.3, 0])); b.head.quaternion.copy(_qc).invert().multiply(_qh); }
    v.mesh.updateMatrixWorld(true); const P = b.chest.matrixWorld, W = o.m && (o.pecho ? P.clone().multiply(o.m) : o.m); inv.copy(P).invert();
    for (const [k, l, q, h] of [['D', 'R', 1, R.hR], ['I', 'L', -1, R.hL]]) { const a = o[k]; if (a === undefined) continue; if (typeof a === 'number') _t.set(0, a, 0).applyMatrix4(W).applyMatrix4(inv); else _t.fromArray(a); v._arm(l, h, _t, q); }
    v.mesh.updateMatrixWorld(true); const r = new Float32Array(nb * 7), I = v.mesh.skeleton.boneInverses;
    v.rig.bones.forEach((q, i) => { _m.multiplyMatrices(q.matrixWorld, I[i]).decompose(_p, _q, _s); r.set([_q.x, _q.y, _q.z, _q.w, _p.x, _p.y, _p.z], i * 7); });
    donde.forEach((h, i) => { if (i === o.cosa) { W.decompose(_p, _q, _s); _t.fromArray(reposo[i]).applyQuaternion(_q); _p.sub(_t); } else { _q.identity(); _p.fromArray(reposo[i]).negate(); _p.y -= 3; } r.set([_q.x, _q.y, _q.z, _q.w, _p.x, _p.y, _p.z], h * 7); });
    return r;
  };
  const giro = (q, x, y, z) => q.setFromEuler(_e.set(x, y, z, 'YXZ')), pasa = (t) => { const k = Math.max(1, Math.round(t * 90)); for (let i = 0; i < k; i++) v.update(t / k, s); };
  const guarda = (nombre, L, fps, ciclo, mas = {}) => { for (let f = 0; f < L.length; f++) for (let h = 0; h < nb; h++) { const o = h * 7, q = L[f], a = f ? L[f - 1] : null; let d = 0, l = 0; for (let c = 0; c < 4; c++) { d += a ? q[o + c] * a[o + c] : c === 3 ? q[o + 3] : 0; l += q[o + c] ** 2; } l = (d < 0 ? -1 : 1) / Math.sqrt(l); for (let c = 0; c < 4; c++) q[o + c] *= l; } clips[nombre] = { i: datos.length, n: L.length, fps, ciclo, ...mas }; datos.push(...L); };
  const [PALA, MAZO, BOLSA, FIERROS, CAJON] = [0, 1, 2, 3, 4];

  // quieto: apoyado en la pala, mira para los costados
  nuevo(11); pasa(4); { const n = 24, L = []; for (let i = 0; i < n; i++) { const u = (i / n) * 2 * Math.PI, mira = Math.sin(u) * 0.55; L.push(foto({ torso: [-0.06 + Math.sin(u * 2) * 0.012, 0.05 + mira * 0.15, 0], cabeza: [-0.02, mira, 0], cosa: PALA, m: marco([0.38, 0.95, -0.2], [-0.06, 1, 0.06], [0, 0, -1]), D: 0.36, I: [-0.29, -0.2, -0.07] })); pasa(0.02); } guarda('quieto', L, 5, true); }
  // marchas: cada una con lo suyo al hombro
  const HOMBRO = [0.17, 0.44, 0.02], marcha = (nombre, sp, n, arma) => {
    nuevo(14, { vel: new V3(0, 0, -sp) }); v.vivo = false; pasa(6); const T = 1 / (0.85 + sp * 0.15); v.fase = 0; const L = [];
    for (let i = 0; i < n; i++) { const w = Math.sin((i / n) * 2 * Math.PI); L.push(foto(arma(w, sp))); for (let j = 0; j < 4; j++) v.update(T / n / 4, s); v.fase = (i + 1) / n; } guarda(nombre, L, n / T, true, { avance: sp * T });
  };
  const zurda = (w) => [-0.25, -0.05 - Math.abs(w) * 0.05, -0.1 + w * 0.24];
  const conPala = (w, sp) => ({ torso: [-0.07 - sp * 0.045, w * -0.07, w * 0.02], cosa: PALA, pecho: true, m: marco(HOMBRO.map((q, k) => q + [0, 0.02, 0][k]), [-0.05, -0.42, -1], [0, 1, 0]), D: 0.36, I: zurda(w) });
  marcha('camina', 1.5, 22, conPala); marcha('corre', 2.9, 20, conPala);
  marcha('carga_c', 2.2, 20, (w) => ({ torso: [-0.3, w * -0.05, w * 0.03], cabeza: [-0.02, 0, 0], cosa: BOLSA, pecho: true, m: marco([0, 0.62, 0.16], [0, 1, 0.1], [0, 0, -1]), D: [0.33, 0.5, -0.02], I: [-0.33, 0.5, -0.02] }));
  marcha('carga_h', 2.2, 20, (w) => ({ torso: [-0.2, w * -0.05, -0.05 + w * 0.03], cabeza: [0, 0.05, 0], cosa: FIERROS, pecho: true, m: marco([0.24, 0.5, 0], [0, 1, 0.12], [0.03, 0.1, -1]), D: [0.25, 0.42, -0.3], I: zurda(w) }));
  marcha('carga_l', 2.2, 20, (w) => ({ torso: [0.06, w * -0.04, w * 0.02], cabeza: [-0.05, 0, 0], cosa: CAJON, pecho: true, m: marco([0, 0.13, -0.42], [0, 1, 0.05], [0, 0, -1]), D: [0.27, 0.02, -0.36], I: [-0.27, 0.02, -0.36] }));
  /** Entre dos puntas: `a` la del mango y `b` la que trabaja, que está a `l` del origen de la pieza. */
  const entre = (a, b, l, frente) => { const e = new V3(...a).sub(_t.fromArray(b)).normalize(); return marco([b[0] + e.x * l, b[1] + e.y * l, b[2] + e.z * l], e.toArray(), frente); };
  // palear: clava, levanta y tira al costado
  nuevo(16); pasa(4); { const n = 28, T = 1.4, L = [], K = [[0, { t: [-0.32, 0.12, 0], a: [0.2, 1.22, -0.2], b: [0.02, 0.35, -0.72], g: 0.18 }], [0.2, { t: [-0.66, 0.05, 0], a: [0.16, 0.95, -0.42], b: [-0.02, -0.02, -0.92], g: 0.45 }], [0.34, { t: [-0.68, 0.05, 0], a: [0.16, 0.82, -0.3], b: [-0.02, 0.06, -1.05], g: 0.5 }], [0.56, { t: [-0.3, -0.35, 0], a: [0.22, 0.98, -0.12], b: [0.42, 0.85, -0.95], g: 0.15 }], [0.72, { t: [-0.16, -0.8, 0.05], a: [0.12, 1.02, -0.2], b: [1.02, 1.02, -0.42], g: 0.05 }]];
    for (let i = 0; i < n; i++) { const o = momento(K, i / n); v.crouch = o.g; v.alto = null; v.update(1e-4, s); L.push(foto({ torso: o.t, cabeza: [o.t[0] * 0.7, o.t[1] * 0.7, 0], cosa: PALA, m: entre(o.a, o.b, 0.96, [0, 1, -0.4]), D: 0.4, I: -0.12 })); } guarda('trabaja', L, n / T, true, { golpe: 0.2 * T }); }
  // martillar: el mazo sube por encima del hombro y cae adelante. Se manda el ángulo del mango y no dónde está la punta: entre dos lugares, la punta cortaba camino por la mano y el mazo daba media vuelta de un cuadro al otro
  nuevo(17); pasa(4); { const n = 20, T = 1, L = [], K = [[0, { t: [-0.3, 0.02, 0], a: [0.14, 0.92, -0.3], w: -0.24, l: -0.12, g: 0.24 }], [0.12, { t: [-0.24, 0.02, 0], a: [0.16, 0.98, -0.3], w: -0.04, l: -0.12, g: 0.2 }], [0.52, { t: [0.1, -0.22, 0], a: [0.16, 1.42, -0.32], w: 2.35, l: 0.2, g: 0.02 }], [0.72, { t: [0.12, -0.24, 0], a: [0.16, 1.44, -0.32], w: 2.5, l: 0.22, g: 0 }]];
    for (let i = 0; i < n; i++) { const o = momento(K, i / n), sw = Math.sin(o.w), cw = Math.cos(o.w), b = [o.a[0] + o.l, o.a[1] + sw * 0.84, o.a[2] - cw * 0.84]; v.crouch = o.g; v.alto = null; v.update(1e-4, s); L.push(foto({ torso: o.t, cosa: MAZO, m: entre(o.a, b, 0.53, [0, cw, sw]), D: -0.02, I: 0.3 })); } guarda('martilla', L, n / T, true, { golpe: 0 }); }
  // caídas: como las de los soldados, y la pala queda tirada al lado
  for (const [nombre, sem, d] of [['muere', 31, [0.15, 1, false, false]], ['vuela', 47, [0.35, 0.95, true, false]]]) {
    nuevo(sem, { target: {} }); for (let i = 0; i < 270; i++) v.update(1 / 90, s); v.morir(...d); s.alive = false; v.update(1e-4, s); const L = [], cae = (i) => { const k = Math.min(1, i / 9); return marco([0.38 + k * 0.42, 0.95 * (1 - k * k) + 0.06, -0.25 - k * 0.1], [0.5 * k, 1 - k, 0.85 * k + 0.02], [0, k, -1 + k]); };
    for (let i = 0; i < 38; i++) { L.push(foto({ cosa: PALA, m: cae(i) })); pasa(0.05); } pasa(5); L.push(foto({ cosa: PALA, m: cae(38) })); guarda(nombre, L, 20, false);
  }
  // por si alguien lo trata como a un soldado
  for (const k of ['apunta', 'rodilla', 'tira', 'tirarod']) clips[k] = { ...clips.quieto }; clips.avanza = { ...clips.camina };
  const D = new Float32Array(datos.length * nb * 7); datos.forEach((d, i) => D.set(d, i * nb * 7)); return { huesos: nb, cuadros: datos.length, datos: D, clips, boca: [0.1, 1.2, -0.5] };
}
