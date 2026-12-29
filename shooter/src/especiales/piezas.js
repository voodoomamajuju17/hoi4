import { WEAPON_DEFS, VARIANT_DEFS } from '../weapons/defs.js';

/** Pone una pieza donde dice la forma: [x, y, z, rx, ry, rz]. Guarda el reposo en userData (p0, r0). */
export const ubica = (o, e, esp) => { o.position.set(e[0], e[1], e[2]); o.rotation.set(e[3] ?? 0, e[4] ?? 0, e[5] ?? 0); if (esp) o.scale.x = -1; o.userData.p0 = o.position.clone(); o.userData.r0 = o.rotation.clone(); };
/** Recorre las piezas de un arma o un dron. `N`: geometrías por hueso; fn(geometría, nombre, ubicación, espejada). */
export function armarPiezas(N, que, F, fn) {
  fn(N[que + '.cuerpo'], 'cuerpo', [0, 0, 0], false);
  for (const k in F.movil ?? {}) {
    const g = N[que + '.' + k]; if (!g || !g.index.count) { console.warn('[especiales] falta la pieza', que, k); continue; }
    for (const e of F.movil[k].en) { fn(g, k, e, false); if (F.movil[k].espejo) fn(g, k, [-e[0], e[1], e[2], e[3] ?? 0, -(e[4] ?? 0), -(e[5] ?? 0)], true); }
  }
}

const POSE = {
  fusil: { hipPos: [0.118, -0.185, -0.3], hipRot: [-0.05, 0.081, -0.135] },
  lanzador: { hipPos: [0.15, -0.2, -0.3], hipRot: [-0.05, 0.081, -0.1] },
  espada: { hipPos: [0.14, -0.2, -0.42], hipRot: [0.5, 0.2, 0.55], sprintPos: [0.2, -0.24, -0.36], sprintRot: [0.9, 0.5, 1.1], lowReadyPos: [0.16, -0.34, -0.36], lowReadyRot: [0.9, 0.3, 0.7] },
};
/** La ficha que usa el sistema de armas en mano: números de un arma pesada y lo que cada especial quiera cambiar en `def`. */
export function fichaEspecial(id, A, F) {
  const b = F.plantilla === 'fusil' ? VARIANT_DEFS.lmg : VARIANT_DEFS.launcher, D = A.def ?? {}, r = b.recoil;
  return {
    ...b, class: 'especial', bipode: false, rpm: 60, cycleTime: 1, modes: ['auto'], magSize: 1, reserve: 0, tracerEvery: 999, spreadHip: 1.4, spreadAds: 0.5, spreadPerShot: 0.4, spreadMax: 6, spreadDecay: 6, adsTime: 0.3, adsFov: 0.8, viewFov: 0.86, eyeRelief: 0.2, adsCant: [0, 0, 0],
    drawTime: 0.9, holsterTime: 0.42, empuje: 0, vel: 0.92, ...POSE[F.plantilla], ...(F.hip && { hipPos: F.hip }), ...(F.hipRot && { hipRot: F.hipRot }), ...D,
    recoil: { ...r, pitch: 0.01, yaw: 0.003, kickBack: 0.02, kickUp: 0.008, roll: 0.03, freq: 7, damping: 0.45, patternLength: 4, patternSeed: 7, ...D.recoil }, id, label: A.n, launch: false, scope: false, cerrojo: false, laser: false, muni: null, rasgo: null, forma: null, especial: true,
  };
}
