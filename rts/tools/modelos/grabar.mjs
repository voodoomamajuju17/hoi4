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
