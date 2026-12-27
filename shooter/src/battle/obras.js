import * as THREE from 'three';
import { mat4 } from './kit.js';

/**
 * Construcciones de los terrenos nuevos: desierto, selva, estepa y puerto. Cada función recibe el Kit y arma, como él,
 * lo que se ve, lo que frena balas y lo que esquivan los bots. Usan `K.pad` donde hace falta piso parejo.
 */
const NADA = { nav: false, collide: false }, SIN = { nav: false };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Marco local con altura: devuelve una función que pone cajas en coordenadas de la obra. */
const taller = (K, x, y, z, yaw) => {
  const F = K.frame(x, z, yaw);
  return { F, c: (m, lx, ly, lz, w, h, d, o = SIN) => { const [a, b] = F(lx, lz); K.box(m, a, y + ly, b, w, h, d, yaw + (o.ry ?? 0), o); }, t: (m, lx, ly, lz, r0, r1, h, n = 14, o = SIN) => { const [a, b] = F(lx, lz); K.cyl(m, a, y + ly, b, r0, r1, h, n, o); },
    v: (m, a, b, r, col = false) => { const [ax, az] = F(a[0], a[2]), [bx, bz] = F(b[0], b[2]); K.beam(m, V(ax, y + a[1], az), V(bx, y + b[1], bz), r, col); } };
};

/* ------------------------------------------------------------- desierto */

/** Bomba de petróleo con su balancín. */
export function bombeo(K, x, z, yaw = 0, fase = 0) {
  const y = K.pad(x, z, 5, 3, yaw, null, 4); if (!K.building) return; const T = taller(K, x, y, z, yaw);
  T.c('concrete', -0.4, -0.3, 0, 9, 0.55, 2.4); for (const s of [-1, 1]) { T.v('grua2', [-1.2, 0.2, s * 0.9], [0, 4, s * 0.15], 0.11, true); T.v('grua2', [1.2, 0.2, s * 0.9], [0, 4, s * 0.15], 0.11, true); }
  T.c('black', -3.4, 0.25, 0, 1.7, 1.2, 1.5, {}); T.c('red', -3.4, 1.45, 0, 1.2, 0.35, 1.1); T.t('rust', 3.6, 0.2, 0, 0.32, 0.26, 1.1, 12, {}); T.c('red', 3.6, 0.9, 0, 0.9, 0.1, 0.1); T.v('rust', [3.6, 0.6, 0.2], [3.6, 0.6, 3], 0.09);
  K.nav.push({ x, z, hx: 1.4, hz: 1, yaw, y0: y, y1: y + 2 });
  (K.vaiven ??= []).push({ x, y: y + 4.15, z, yaw, fase });
}

/** Tanque de combustible con escalera, zunchos y techo cónico. */
export function tanque(K, x, z, r = 4.5, h = 6, mat = 'white', franja = 'red') {
  const y = K.pad(x, z, r + 1, r + 1, 0, null, 4); if (!K.building) return; const T = taller(K, x, y, z, 0);
  T.t('concrete', 0, -0.4, 0, r + 0.5, r + 0.4, 0.55, 28); T.t(mat, 0, 0.1, 0, r, r, h, 28, {}); T.t(mat, 0, h + 0.1, 0, r + 0.08, 0.5, 0.8, 28);
  for (const k of [0.33, 0.66]) T.t('zinc', 0, h * k, 0, r + 0.05, r + 0.05, 0.12, 28, NADA); T.t(franja, 0, h * 0.82, 0, r + 0.04, r + 0.04, 0.7, 28, NADA);
  // escalera en espiral y baranda de arriba
  const n = Math.round(h / 0.32); for (let i = 0; i < n; i++) { const a = 0.6 + i * (0.95 / r), q = r + 0.45; K.box('zinc', x + Math.cos(a) * q, y + 0.3 + i * 0.32, z + Math.sin(a) * q, 0.85, 0.06, 0.34, -a, NADA); if (i % 3 === 0) K.box('zinc', x + Math.cos(a) * (q + 0.4), y + 0.3 + i * 0.32, z + Math.sin(a) * (q + 0.4), 0.04, 1, 0.04, -a, NADA); }
  for (let i = 0; i < 18; i++) { const a = i * 0.349; K.box('zinc', x + Math.cos(a) * (r - 0.1), y + h + 0.1, z + Math.sin(a) * (r - 0.1), 0.05, 0.95, 0.05, 0, NADA); }
  K.geo('zinc', new THREE.TorusGeometry(r - 0.1, 0.035, 5, 36), mat4(x, y + h + 1.05, z, Math.PI / 2), { collide: false });
}

/** Caño apoyado en caballetes, de punto a punto. Agachado se pasa por abajo; frena balas. */
export function cano(K, ax, az, bx, bz, alto = 0.9, r = 0.32, mat = 'zinc') {
  if (!K.building) return; const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 7)), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) {
    const p = [i / n, (i + 1) / n].map((t) => [ax + (bx - ax) * t, az + (bz - az) * t]), [a, b] = p.map(([x, z]) => V(x, K.y(x, z) + alto, z));
    K.beam(mat, a, b, r); K.beam('rust', a.clone().lerp(b, 0.985), b, r * 1.28, false); K.box('rust', a.x, a.y - alto - 0.3, a.z, 0.3, alto + 0.1, r * 2.6, yaw, NADA);
    K.nav.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hx: L / n / 2, hz: r + 0.1, yaw, y0: Math.min(a.y, b.y) - 0.7, y1: Math.max(a.y, b.y) + 0.3 });
  }
}

/** Campo solar: mesas inclinadas en filas, con pasillos para cruzarlo a cubierto. */
export function solar(K, x, z, filas = 4, cols = 5, yaw = 0) {
  const F = K.frame(x, z, yaw), px = 8.6, pz = 6.4;
  for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
    const q = K.rnd(), [cx, cz] = F((i - (cols - 1) / 2) * px, (j - (filas - 1) / 2) * pz); if (q < 0.1 || !K.building) continue;
    const y = K.y(cx, cz), T = taller(K, cx, y, cz, yaw), roto = q > 0.86, rx = roto ? 0.75 : 0.42, h = 1.25;
    for (const s of [-2.6, 2.6]) { T.c('zinc', s, -0.3, 0.75, 0.14, h + 0.15, 0.14); T.c('zinc', s, -0.3, -0.75, 0.14, h + 0.85, 0.14); }
    T.c('panel', 0, h + 0.1, 0, 7.4, 0.07, 3.5, { rx, nav: false }); T.c('zinc', 0, h + 0.02, 0, 7.5, 0.05, 3.6, { rx, ...NADA });
    for (let k = -3; k <= 3; k++) T.c('zinc', k * 1.22, h + 0.14, 0, 0.05, 0.06, 3.5, { rx, ...NADA });
    K.nav.push({ x: cx, z: cz, hx: 3.6, hz: 1.35, yaw, y0: y, y1: y + 1.6 });
  }
}

/** Tapia de adobe con el borde gastado. */
export function tapia(K, x, z, len, yaw = 0, h = 2.1, mat = 'adobe') {
  if (!K.building) return; const F = K.frame(x, z, yaw), n = Math.max(1, Math.round(len / 2.4)), w = len / n;
  for (let i = 0; i < n; i++) { const [a, b] = F(-len / 2 + (i + 0.5) * w, 0), hh = h * K.r(0.72, 1.04) * (K.rnd() < 0.12 ? 0.42 : 1), y = K.y(a, b); K.box(mat, a, y - 0.5, b, w + 0.06, hh + 0.5, 0.5, yaw); K.box(mat, a, y + hh - 0.06, b, w * 0.8, 0.14, 0.62, yaw + K.r(-0.04, 0.04), NADA); K.box(mat, a, y - 0.3, b, w + 0.02, 0.6, 0.72, yaw, NADA); }
}

/** Casa de adobe: la del kit más vigas a la vista y pretil redondeado. */
export function adobe(K, x, z, w, d, yaw = 0, o = {}) {
  K.house({ x, z, w, d, yaw, mat: 'adobe', trim: 'adobe', roof: 'terrace', h: 3, doors: 'nsew', ...o }); if (!K.building) return;
  const y = K.y(x, z), T = taller(K, x, y, z, yaw), top = 0.12 + (o.floors ?? 1) * 3 + ((o.floors ?? 1) - 1) * 0.22;
  if (!o.ruin) { for (let i = 0; i < Math.floor(w / 1.1); i++) for (const s of [-1, 1]) T.v('wood', [-w / 2 + 0.7 + i * 1.1, top - 0.18, s * (d / 2 - 0.1)], [-w / 2 + 0.7 + i * 1.1, top - 0.18, s * (d / 2 + 0.55)], 0.075); for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.c('adobe', (sx * w) / 2, top + 0.2, (sz * d) / 2, 0.6, 1.25, 0.6, NADA); }
}

/** Caravasar: patio cerrado con torres en las esquinas y un portón por lado. */
export function caravasar(K, x, z, yaw = 0, L = 30) {
  const y = K.pad(x, z, L / 2 + 2, L / 2 + 2, yaw, null, 7); if (!K.building) return; const F = K.frame(x, z, yaw), hw = L / 2, T = taller(K, x, y, z, yaw), P = [{ c: hw, w: 5.4, y0: 0, y1: 3.9 }], P2 = [...P, { c: 5, w: 1.1, y0: 1.1, y1: 2 }, { c: L - 5, w: 1.1, y0: 1.1, y1: 2 }];
  for (const [ax, az, bx, bz] of [[-hw, -hw, hw, -hw], [hw, hw, -hw, hw], [hw, -hw, hw, hw], [-hw, hw, -hw, -hw]]) K.wall('adobe', F, yaw, ax, az, bx, bz, y - 0.3, 5, 0.8, P2.map((q) => ({ ...q, y0: q.y0 ? q.y0 + 0.3 : 0, y1: q.y1 + 0.3 })));
  for (const [a, b, r] of [[0, -1, 0], [0, 1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) { // portales más altos que el muro
    for (const s of [-1, 1]) { const lx = a * hw + (a ? 0 : s * 3.5), lz = b * hw + (b ? 0 : s * 3.5); T.c('adobe', lx, -0.3, lz, 1.5, 6.6, 1.5, {}); T.c('moldura', lx, 6.2, lz, 1.7, 0.2, 1.7, NADA); }
    T.c('adobe', a * hw, 4.7, b * hw, 6, 1.3, 1.1, { ...SIN, ry: r }); T.c('plasterB', a * (hw + 0.42), 5, b * (hw + 0.42), 4.6, 0.5, 0.4, { ...NADA, ry: r });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { T.t('adobe', sx * hw, -0.4, sz * hw, 2.5, 2.1, 7, 14, {}); T.t('adobe', sx * hw, 6.6, sz * hw, 2.45, 2.45, 0.4, 14); for (let i = 0; i < 8; i++) { const an = i * 0.785; T.c('adobe', sx * hw + Math.cos(an) * 2.05, 7, sz * hw + Math.sin(an) * 2.05, 0.7, 0.8, 0.6, NADA); } }
  // almenas y galería con postes adentro
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) if (Math.abs(i) > 1) { T.c('adobe', i * 2.5, 4.7, s * hw, 1.1, 0.7, 0.8, NADA); T.c('adobe', s * hw, 4.7, i * 2.5, 0.8, 0.7, 1.1, NADA); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const cx = e * (hw * 0.62), cz = s * (hw - 2); T.c('plank', cx, 2.9, cz, hw * 0.62, 0.14, 3.4); for (const k of [-1, 0, 1]) T.c('wood', cx + k * hw * 0.28, 0, cz - s * 1.5, 0.22, 2.9, 0.22, {}); for (let k = -4; k <= 4; k++) T.c('wood', cx + k * 1.05, 3.02, cz, 0.12, 0.12, 3.8, NADA); }
  // aljibe en el centro
  T.t('piedra', 0, -0.2, 0, 1.7, 1.6, 1.1, 16, {}); T.t('black', 0, 0.86, 0, 1.25, 1.25, 0.06, 16, NADA); for (const s of [-1, 1]) T.c('wood', s * 1.4, 0.8, 0, 0.16, 1.7, 0.16); T.c('wood', 0, 2.45, 0, 3.2, 0.16, 0.18);
}

/** Torre de agua sobre patas. */
export function torreAgua(K, x, z, h = 9, mat = 'corr') {
  const y = K.pad(x, z, 2.6, 2.6, 0, null, 3); if (!K.building) return; const T = taller(K, x, y, z, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { T.v('rust', [sx * 2, -0.2, sz * 2], [sx * 1.4, h, sz * 1.4], 0.13, true); const [a, b] = [x + sx * 2, z + sz * 2]; K.nav.push({ x: a, z: b, hx: 0.2, hz: 0.2, yaw: 0, y0: y, y1: y + 3 }); }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const y0 = (h * k) / 3, y1 = (h * (k + 1)) / 3, q = (t) => 2 - 0.6 * (t / h), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], a = c[i], b = c[(i + 1) % 4]; T.v('rust', [a[0] * q(y0), y0, a[1] * q(y0)], [b[0] * q(y1), y1, b[1] * q(y1)], 0.05); T.v('rust', [a[0] * q(y1), y1, a[1] * q(y1)], [b[0] * q(y1), y1, b[1] * q(y1)], 0.06); }
  T.t('plank', 0, h, 0, 2.7, 2.7, 0.18, 18); T.t(mat, 0, h + 0.18, 0, 2.3, 2.3, 3.2, 20); T.t('rust', 0, h + 3.38, 0, 2.55, 0.15, 1.2, 20); for (const k of [0.8, 1.8, 2.8]) T.t('zinc', 0, h + k, 0, 2.34, 2.34, 0.1, 20, NADA);
  T.v('zinc', [0, 0, 0], [0, h, 0], 0.12); for (let i = 0; i < h / 0.4; i++) T.c('zinc', 2.05 - 0.6 * (i * 0.4 / h), 0.3 + i * 0.4, 0, 0.05, 0.05, 0.5, NADA);
}

/** Puesto de feria: cuatro palos, una lona y un mostrador. */
export function puesto(K, x, z, yaw = 0, lona = 'plasterR') {
  if (!K.building) return; const y = K.y(x, z), T = taller(K, x, y, z, yaw);
  for (const sx of [-1.6, 1.6]) for (const sz of [-1.1, 1.1]) T.c('wood', sx, -0.3, sz, 0.1, sz < 0 ? 2.6 : 2.9, 0.1, NADA);
  for (let i = 0; i < 6; i++) T.c(i % 2 ? lona : 'burlap', -1.6 + i * 0.64, 2.42, 0, 0.62, 0.04, 2.8, { ...NADA, rx: -0.13 }); T.c('plank', 0, -0.2, -0.8, 3, 1.1, 0.7, {}); for (let i = 0; i < 4; i++) T.c(['burlap', 'red', 'green', 'wood'][i], -1.1 + i * 0.72, 0.9, -0.8, 0.5, 0.22, 0.5, NADA);
}

/* ---------------------------------------------------------------- selva */

/** Puente recto de `x0` a `x1` (o por z si `eje` es 'z'). El tablero queda a `y` y se camina y se maneja encima. */
export function puente(K, c, a0, a1, y, { ancho = 8, mat = 'plank', eje = 'x', arcos = false } = {}) {
  const L = a1 - a0, m = (a0 + a1) / 2, x = eje === 'x' ? m : c, z = eje === 'x' ? c : m, yaw = eje === 'x' ? 0 : -Math.PI / 2;
  for (const a of [a0, a1]) { const s = a === a0 ? -1 : 1, q = a + s * 4; K.pad(eje === 'x' ? q : c, eje === 'x' ? c : q, eje === 'x' ? 4.5 : ancho / 2 + 0.6, eje === 'x' ? ancho / 2 + 0.6 : 4.5, 0, y, 8); }
  K.slabs.push({ x, z, hx: L / 2 + 0.5, hz: ancho / 2 - 0.15, yaw, y, puente: true }); K.rects.push({ x, z, hx: L / 2, hz: ancho / 2, yaw, puente: true });
  if (!K.building) return; const T = taller(K, x, y, z, yaw), n = Math.round(L / 3), p = L / n;
  for (let i = 0; i < n; i++) T.c(mat, -L / 2 + (i + 0.5) * p, -0.28, 0, p + 0.02, 0.28, ancho);
  if (arcos) { // de piedra: pretiles gruesos y pilares con tajamar
    for (const s of [-1, 1]) { T.c(mat, 0, -0.9, s * (ancho / 2 - 0.1), L + 1, 1.7, 0.45); for (let i = 0; i <= 4; i++) T.c(mat, -L / 2 + (i * L) / 4, -0.9, s * (ancho / 2 - 0.1), 0.9, 2.05, 0.75); }
    for (let i = 1; i < 4; i++) { const lx = -L / 2 + (i * L) / 4; T.c(mat, lx, -6, 0, 1.8, 5.8, ancho - 0.6); for (const s of [-1, 1]) T.t(mat, lx, -6, s * (ancho / 2 - 0.2), 0.95, 0.9, 5.2, 8); }
  } else {
    for (const s of [-1, 1]) { T.c('wood', 0, -0.62, s * (ancho / 2 - 0.5), L + 0.6, 0.36, 0.3); T.c('wood', 0, 0.62, s * (ancho / 2 - 0.12), L, 0.12, 0.12); T.c('wood', 0, 0.25, s * (ancho / 2 - 0.12), L, 0.1, 0.08, NADA); for (let i = 0; i <= n; i++) T.c('wood', -L / 2 + i * p, -0.3, s * (ancho / 2 - 0.12), 0.18, 1.12, 0.18, NADA); }
    for (let i = 1; i < n; i += 2) for (const s of [-1, 1]) { T.t('bark', -L / 2 + i * p, -7, s * (ancho / 2 - 0.7), 0.26, 0.22, 6.8, 9); if (s > 0) T.v('wood', [-L / 2 + i * p, -2.6, -ancho / 2 + 0.7], [-L / 2 + i * p, -0.5, ancho / 2 - 0.7], 0.09); }
  }
}

/** Choza sobre pilotes bajos: piso de tablas, media pared de caña y techo de palma a cuatro aguas. */
export function choza(K, x, z, w = 7.4, d = 6, yaw = 0, alto = 0.5) {
  const y = K.pad(x, z, w / 2 + 0.8, d / 2 + 0.8, yaw, null, 4); K.slabs.push({ x, z, hx: w / 2, hz: d / 2, yaw, y: y + alto }); if (!K.building) return;
  const F = K.frame(x, z, yaw), T = taller(K, x, y, z, yaw), hw = w / 2, hd = d / 2, h = 2.5;
  T.c('plank', 0, alto - 0.14, 0, w, 0.14, d); T.c('wood', 0, -0.4, 0, w - 0.4, alto + 0.26, d - 0.4); // falda cerrada: abajo no se entra
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) T.c('plank', 0, -0.05 + (i * alto) / 2, s * (hd + 0.75 - i * 0.38), 2, alto / 2 + 0.05, 0.4);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) if (sx) { T.t('wood', sx * (hw - 0.1), -0.3, sz * (hd - 0.1), 0.13, 0.11, alto + h + 0.4, 8); }
  const pared = (ax, az, bx, bz, hu) => { K.wall('palma', F, yaw, ax, az, bx, bz, y + alto, h * 0.92, 0.14, hu); };
  pared(-hw, -hd, hw, -hd, [{ c: hw, w: 2, y0: 0, y1: 2.2 }, { c: 1.2, w: 1.1, y0: 1, y1: 1.9 }]); pared(hw, hd, -hw, hd, [{ c: hw, w: 2, y0: 0, y1: 2.2 }, { c: w - 1.2, w: 1.1, y0: 1, y1: 1.9 }]); pared(hw, -hd, hw, hd, [{ c: hd, w: 2.4, y0: 0.95, y1: 1.95 }]); pared(-hw, hd, -hw, -hd, [{ c: hd, w: 2.4, y0: 0.95, y1: 1.95 }]);
  for (const s of [-1, 1]) { for (let i = 0; i < Math.floor(w / 0.36); i++) { const lx = -hw + 0.18 + i * 0.36; if (Math.abs(lx) > 1.05) T.c('wood', lx, alto, s * (hd + 0.09), 0.045, h * 0.9, 0.03, NADA); } }
  // techo: cuatro faldones en tres capas de palma
  for (let k = 0; k < 3; k++) { const e = 1.05 - k * 0.34, r0 = 1 - k * 0.3, yy = alto + h - 0.35 + k * 0.72; const g = new THREE.CylinderGeometry((0.72 * (1 - k * 0.32) - 0.02) * Math.SQRT1_2 * 1.02, r0 * Math.SQRT1_2, 0.95, 4, 1, false).rotateY(Math.PI / 4); K.geo('palma', g, mat4(x, y + yy + 0.47, z, 0, yaw, 0, w + 1.6, 1, d + 1.6), { collide: k === 0 || k === 2 }); }
  T.c('wood', 0, alto + h + 1.98, 0, w * 0.34, 0.16, 0.2, NADA);
  for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, l = i % 4 < 2, q = K.r(-1, 1); T.c('palma', l ? q * (hw + 0.7) : s * (hw + 0.74), alto + h - 0.56, l ? s * (hd + 0.74) : q * (hd + 0.7), l ? 0.42 : 0.05, K.r(0.24, 0.42), l ? 0.05 : 0.42, NADA); }
}

/** Pirámide escalonada con escalinata en los cuatro lados y templete. Se sube a pie. */
export function piramide(K, x, z, yaw = 0, L = 26, pisos = 5) {
  const y = K.pad(x, z, L / 2 + 2, L / 2 + 2, yaw, null, 6); if (!K.building) return; const T = taller(K, x, y, z, yaw), h = 1.75, an = (i) => L * (1 - (i / pisos) * 0.72);
  for (let i = 0; i < pisos; i++) { const w = an(i); T.c('piedra', 0, i * h - (i ? 0 : 0.5), 0, w, h + (i ? 0 : 0.5), w); T.c('piedra', 0, i * h + h - 0.28, 0, w + 0.35, 0.28, w + 0.35, NADA); T.c('piedra', 0, i * h - 0.05, 0, w + 0.3, 0.32, w + 0.3, NADA); }
  // piedras corridas: rompen la silueta perfecta
  for (let i = 0; i < 46; i++) { const p = (K.rnd() * pisos) | 0, w = an(p) / 2, s = K.rnd() < 0.5 ? -1 : 1, t = K.r(-w, w); if (Math.abs(t) < 3) continue; const e = K.rnd() < 0.5, lx = e ? t : s * (w - 0.3), lz = e ? s * (w - 0.3) : t; T.c('piedra', lx, (p + 1) * h, lz, K.r(0.6, 1.4), K.r(0.2, 0.55), K.r(0.6, 1.3), { ry: K.r(0, 3), ...SIN }); }
  const top = pisos * h, sal = an(pisos - 1) / 2, n = Math.ceil(top / 0.25), corre = L / 2 + 1.6 - sal;
  for (let q = 0; q < 4; q++) { const c = Math.cos(q * Math.PI / 2), s = Math.sin(q * Math.PI / 2);
    for (let i = 0; i < n; i++) { const d = L / 2 + 1.6 - ((i + 0.5) * corre) / n, hh = ((i + 1) * top) / n; T.c('piedra', s * d, Math.max(0, hh - 1.2), c * d, 3.8, Math.min(hh, 1.2), corre / n + 0.03, { ry: q * Math.PI / 2, ...SIN }); }
    for (const k of [-2.15, 2.15]) for (let i = 0; i < 9; i++) { const d = L / 2 + 1.6 - ((i + 0.5) * corre) / 9; T.c('piedra', s * d + c * k, Math.max(-0.3, ((i + 0.2) * top) / 9 - 0.6), c * d - s * k, 0.55, 1.75, corre / 9 + 0.05, { ry: q * Math.PI / 2, ...SIN }); } }
  // templete
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.c('piedra', sx * 2.4, top, sz * 2.4, 1.2, 2.5, 1.2); T.c('piedra', 0, top + 2.5, 0, 6.6, 0.6, 6.6); T.c('piedra', 0, top + 3.1, 0, 5, 0.7, 5); T.c('piedra', 0, top + 3.8, 0, 3.2, 0.9, 1); T.c('piedra', 0, top, 0, 1.6, 0.8, 1.6);
  K.nav.push({ x, z, hx: L / 2 + 0.4, hz: L / 2 + 0.4, yaw, y0: y - 1, y1: y + top });
}

/** Columnas y muros caídos de una ciudad vieja. */
export function ruinas(K, x, z, yaw = 0, n = 5, mat = 'piedra') {
  const q = []; for (let i = 0; i < n * 2; i++) q.push([K.rnd(), K.rnd(), K.rnd()]); if (!K.building) return; const T = taller(K, x, 0, z, yaw), F = K.frame(x, z, yaw);
  for (let i = 0; i < n * 2; i++) { const s = i % 2 ? 1 : -1, lx = ((i >> 1) - (n - 1) / 2) * 3.4, [a, b] = F(lx, s * 4), y = K.y(a, b), [u, v, w] = q[i];
    if (u < 0.22) { const [c, d] = F(lx + 0.6, s * 5.4); K.geo(mat, new THREE.CylinderGeometry(0.42, 0.46, 2.6, 10), mat4(c, K.y(c, d) + 0.36, d, 0, v * 3, Math.PI / 2), {}); K.nav.push({ x: c, z: d, hx: 1.3, hz: 0.45, yaw: v * 3, y0: y, y1: y + 0.9 }); }
    else { const h = 1.2 + w * 2.8; K.cyl(mat, a, y - 0.4, b, 0.52, 0.42, h + 0.4, 10); K.box(mat, a, y - 0.3, b, 1.3, 0.5, 1.3, yaw, NADA); if (h > 3.2) K.box(mat, a, y + h, b, 1.15, 0.35, 1.15, yaw, SIN); } }
  void T;
}

/** Canoa varada. */
export function canoa(K, x, z, yaw = 0) { if (!K.building) return; const y = K.y(x, z), g = new THREE.CylinderGeometry(0.42, 0.42, 4.6, 8, 3, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.abs(p.getX(i)) / 2.3; p.setZ(i, p.getZ(i) * (1 - t * t * 0.85)); p.setY(i, p.getY(i) + t * t * 0.3); } const g2 = g.clone(); g2.setIndex([...g.index.array].reverse()); for (const q of [g, g2]) { q.computeVertexNormals(); K.geo('wood', q, mat4(x, y + 0.4, z, 0, yaw, 0.04), { surface: 'wood' }); } K.nav.push({ x, z, hx: 2.2, hz: 0.45, yaw, y0: y, y1: y + 0.7 }); }

/* --------------------------------------------------------------- estepa */

/** Silo de chapa con techo cónico y escalera. */
export function silo(K, x, z, r = 3.4, h = 12, mat = 'corr') {
  const y = K.pad(x, z, r + 1, r + 1, 0, null, 4); if (!K.building) return; const T = taller(K, x, y, z, 0);
  T.t('concrete', 0, -0.5, 0, r + 0.5, r + 0.4, 0.8, 24); T.t(mat, 0, 0.3, 0, r, r, h, 24, {}); T.t('zinc', 0, h + 0.3, 0, r + 0.15, 0.5, r * 0.55, 24); T.t('zinc', 0, h + 0.3 + r * 0.55, 0, 0.5, 0.5, 0.5, 12);
  for (let k = 1; k < h / 1.5; k++) T.t('zinc', 0, 0.3 + k * 1.5, 0, r + 0.05, r + 0.05, 0.09, 24, NADA); for (let i = 0; i < h / 0.45; i++) T.c('zinc', 0, 0.8 + i * 0.45, r + 0.22, 0.5, 0.05, 0.05, NADA); for (const s of [-1, 1]) T.c('zinc', s * 0.27, 0.6, r + 0.22, 0.05, h + 0.6, 0.05, NADA);
}
/** Vía de tren: terraplén, durmientes y rieles entre dos puntos. */
export function via(K, ax, az, bx, bz) {
  if (!K.building) return; const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.8), yaw = Math.atan2(-(bz - az), bx - ax), at = (t) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x, K.y(x, z), z]; };
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); K.box('wood', x, y - 0.1, z, 0.26, 0.24, 2.5, yaw, NADA); }
  const m = Math.round(L / 5), nx = Math.sin(yaw), nz = Math.cos(yaw); for (let i = 0; i < m; i++) { const a = at(i / m), b = at((i + 1) / m); for (const s of [-0.72, 0.72]) { const A = V(a[0] + nx * s, a[1] + 0.21, a[2] + nz * s), B = V(b[0] + nx * s, b[1] + 0.21, b[2] + nz * s), l = A.distanceTo(B); K.geo('rust', new THREE.BoxGeometry(l + 0.02, 0.15, 0.08), mat4((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, 0, yaw, Math.asin((B.y - A.y) / l)), { collide: false }); } }
}
/** Vagón de carga sobre la vía: 'caja', 'tolva', 'plano' o 'cisterna'. */
export function vagon(K, x, z, yaw = 0, tipo = 'caja', mat = 'corrR') {
  if (!K.building) return; const y = K.y(x, z), T = taller(K, x, y, z, yaw), L = 12;
  for (const s of [-1, 1]) { for (const e of [-0.9, 0.9]) for (const k of [-0.72, 0.72]) K.geo('black', (K._rueda ??= new THREE.CylinderGeometry(0.46, 0.46, 0.14, 16).rotateX(Math.PI / 2)), mat4(...(([a, b]) => [a, y + 0.72, b])(T.F(s * 4 + e, k)), 0, yaw, 0), { collide: false }); T.c('black', s * 4, 0.6, 0, 2.6, 0.35, 1.7, NADA); T.c('rust', s * (L / 2 + 0.35), 0.95, 0, 0.7, 0.2, 0.25, NADA); }
  T.c('dark', 0, 1.05, 0, L, 0.28, 2.8);
  if (tipo === 'caja') { T.c(mat, 0, 1.33, 0, L - 0.1, 2.7, 2.8); T.c('zinc', 0, 4.03, 0, L, 0.14, 2.95); for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) if (Math.abs(i) > 1) T.c('rust', i * 1.1, 1.33, s * 1.43, 0.1, 2.7, 0.07, NADA); for (const s of [-1, 1]) { T.c('rust', 0.5, 1.45, s * 1.45, 2.4, 2.4, 0.08, NADA); T.c('black', 0, 3.9, s * 1.5, 5, 0.1, 0.1, NADA); } }
  else if (tipo === 'tolva') { for (const s of [-1, 1]) { T.c(mat, 0, 1.33, s * 1.35, L - 0.2, 1.7, 0.14); T.c(mat, s * (L / 2 - 0.2), 1.33, 0, 0.14, 1.7, 2.7); for (let i = -4; i <= 4; i++) T.c('rust', i * 1.3, 1.33, s * 1.46, 0.12, 1.7, 0.12, NADA); } T.c('black', 0, 1.33, 0, L - 0.6, 1.1, 2.5); }
  else if (tipo === 'cisterna') { const [a, b] = [x, z]; K.geo(mat, new THREE.CylinderGeometry(1.42, 1.42, L - 0.6, 22).rotateZ(Math.PI / 2), mat4(a, y + 2.75, b, 0, yaw, 0)); T.t('zinc', 0, 4.1, 0, 0.5, 0.45, 0.4, 14, NADA); for (const k of [-4, 0, 4]) K.geo('zinc', new THREE.TorusGeometry(1.44, 0.05, 5, 26).rotateY(Math.PI / 2), mat4(...(([p, q]) => [p, y + 2.75, q])(T.F(k, 0)), 0, yaw, 0), { collide: false }); }
  else for (const k of [-3.4, 0.4, 3.8]) T.c('plank', k, 1.33, 0, 2.2, 1.1, 2, NADA);
  K.nav.push({ x, z, hx: L / 2 + 0.3, hz: 1.4, yaw, y0: y, y1: y + 3 });
}
/** Rollo de pasto o fardos: cobertura de campo. */
export function rollo(K, x, z, yaw = 0) { if (!K.building) return; const y = K.y(x, z); K.geo('palma', (K._rollo ??= new THREE.CylinderGeometry(0.82, 0.82, 1.35, 18).rotateX(Math.PI / 2)), mat4(x, y + 0.76, z, 0, yaw, 0), { surface: 'sand' }); for (const s of [-1, 1]) K.geo('burlap', new THREE.TorusGeometry(0.45, 0.05, 4, 16), mat4(x + Math.sin(yaw) * s * 0.68, y + 0.76, z + Math.cos(yaw) * s * 0.68, 0, yaw, 0), { collide: false }); K.nav.push({ x, z, hx: 0.75, hz: 0.7, yaw, y0: y, y1: y + 1.55 }); }
/** Cerco de postes y dos alambres. No frena a nadie. */
export function cerco(K, ax, az, bx, bz) { if (!K.building) return; const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 3); let p = null; for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = K.y(x, z); K.box('wood', x, y - 0.3, z, 0.13, 1.5, 0.13, K.r(0, 1), NADA); const q = V(x, y, z); if (p && K.rnd() > 0.12) for (const h of [0.55, 1.02]) K.beam('rust', p.clone().setY(p.y + h), q.clone().setY(q.y + h), 0.012, false); p = q; } }
/** Línea de alta tensión: torres en celosía con los cables colgando. */
export function tension(K, puntos, h = 22) {
  if (!K.building) return; const T = puntos.map(([x, z]) => V(x, K.y(x, z), z)); const yaw = Math.atan2(-(T[1].z - T[0].z), T[1].x - T[0].x), nx = Math.sin(yaw), nz = Math.cos(yaw);
  for (const p of T) { const q = (t) => 2.1 * (1 - t) + 0.45 * t, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of C) { K.beam('zinc', V(p.x + a * 2.1, p.y - 0.4, p.z + b * 2.1), V(p.x + a * 0.45, p.y + h, p.z + b * 0.45), 0.1); K.nav.push({ x: p.x + a * 2.1, z: p.z + b * 2.1, hx: 0.25, hz: 0.25, yaw: 0, y0: p.y, y1: p.y + 3 }); }
    for (let k = 0; k < 7; k++) for (let i = 0; i < 4; i++) { const t0 = k / 7, t1 = (k + 1) / 7, a = C[i], b = C[(i + 1) % 4]; K.beam('zinc', V(p.x + a[0] * q(t0), p.y + h * t0, p.z + a[1] * q(t0)), V(p.x + b[0] * q(t1), p.y + h * t1, p.z + b[1] * q(t1)), 0.045, false); }
    for (const k of [0.78, 0.96]) { K.beam('zinc', V(p.x - nx * 4.2, p.y + h * k, p.z - nz * 4.2), V(p.x + nx * 4.2, p.y + h * k, p.z + nz * 4.2), 0.09, false); for (const s of [-4, 4]) K.box('white', p.x + nx * s, p.y + h * k - 0.9, p.z + nz * s, 0.16, 0.9, 0.16, 0, NADA); } }
  for (let i = 1; i < T.length; i++) for (const k of [0.78, 0.96]) for (const s of [-4, 4]) { let p = null; for (let j = 0; j <= 10; j++) { const t = j / 10, q = V().lerpVectors(T[i - 1], T[i], t); q.x += nx * s; q.z += nz * s; q.y += h * k - 0.95 - 4 * 3.2 * t * (1 - t); if (p) K.beam('black', p, q, 0.03, false); p = q; } }
}

/* --------------------------------------------------------------- puerto */

/** Grúa pórtico de muelle: cuatro patas, pluma sobre el agua y un contenedor colgando. Se pasa por abajo. */
export function grua(K, x, z, yaw = 0, mat = 'grua', carga = 'corrR') {
  if (!K.building) return; const y = K.y(x, z), T = taller(K, x, y, z, yaw), h = 26, a = 8, b = 9;
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) { T.c('black', sx * a, -0.1, sz * b, 2.6, 0.9, 1.3, {}); T.c(mat, sx * a, 0.8, sz * b, 1.1, h, 1.1, {}); } T.c(mat, sx * a, 5.4, 0, 0.9, 1.2, b * 2); T.c(mat, sx * a, h - 0.4, 0, 1, 1.4, b * 2 + 1); T.v(mat, [sx * a, 6, -b], [sx * a, h - 1, b], 0.28); }
  for (const sz of [-1, 1]) { T.c(mat, 0, h - 0.4, sz * b, a * 2, 1.4, 1); T.v(mat, [-a, 6, sz * b], [a, h - 1, sz * b], 0.2); }
  // pluma hacia +z (el agua) y contrapluma
  for (const s of [-1.6, 1.6]) { T.c(mat, s, h + 1.2, 12, 0.6, 1.4, 58, NADA); } for (let i = 0; i < 15; i++) T.c(mat, 0, h + 1.3, -14 + i * 3.8, 3.4, 0.3, 0.3, NADA);
  for (const sx of [-1, 1]) T.v(mat, [sx * 1.6, h + 1, -b], [sx * 0.8, h + 13, 2], 0.3); T.v('black', [0, h + 13, 2], [0, h + 2.4, 36], 0.08); T.v('black', [0, h + 13, 2], [0, h + 2.4, 20], 0.08); T.v('black', [0, h + 13, 2], [0, h + 2.4, -15], 0.08); T.c(mat, 0, h + 12.6, 2, 2.6, 0.7, 0.7, NADA);
  T.c('white', 0, h + 2.6, -12, 5, 3.2, 6, NADA); T.c('white', 2.9, h - 1.4, 20, 1.8, 2, 2, NADA); T.c('vidrio', 2.9, h - 1.2, 21.05, 1.6, 1.2, 0.1, NADA); T.c('red', 0, h + 13.6, 2, 0.3, 0.3, 0.3, NADA); T.c('glowR', 0, h + 13.9, 2, 0.3, 0.3, 0.3, NADA);
  const cy = 11; for (const sx of [-1.4, 1.4]) for (const s of [-0.7, 0.7]) T.v('black', [sx, h + 1, 22 + s], [sx * 1.6, cy + 3.2, 22 + s], 0.035); T.c('grua2', 0, cy + 2.75, 22, 6, 0.4, 2.2, NADA); { const [cx, cz] = T.F(0, 22); K.det.contenedor(cx, y + cy, cz, yaw, carga); }
  for (let i = 0; i < 24; i++) T.c('zinc', -a + 0.8, 1 + i, -b + 0.8, 0.6, 0.06, 0.4, NADA);
}
/** Pila de contenedores: `alturas` por columna, a lo largo de su eje corto. */
export function pila(K, x, z, yaw, alturas, mats = ['corrR', 'corrB', 'corrG', 'corr', 'white', 'corrB']) { const F = K.frame(x, z, yaw); alturas.forEach((n, i) => { const [a, b] = F(0, (i - (alturas.length - 1) / 2) * 2.62); for (let k = 0; k < n; k++) K.container(a, b, yaw + (K.rnd() - 0.5) * 0.03, mats[(K.rnd() * mats.length) | 0], k); }); }
/** Carguero amarrado: casco, cubierta con contenedores y castillo a popa. La proa mira a +x del marco. */
export function carguero(K, x, z, yaw = 0, y = 0) {
  if (!K.building) return; const L = 104, W = 17, H = 8.5, T = taller(K, x, y, z, yaw), hw = W / 2;
  const S = (e) => { const s = new THREE.Shape(); s.moveTo(-L / 2, -hw * 0.9 * e); s.lineTo(-L / 2 + 5, -hw * e); s.lineTo(L / 2 - 20, -hw * e); s.quadraticCurveTo(L / 2 - 5, -hw * 0.8 * e, L / 2, 0); s.quadraticCurveTo(L / 2 - 5, hw * 0.8 * e, L / 2 - 20, hw * e); s.lineTo(-L / 2 + 5, hw * e); s.lineTo(-L / 2, hw * 0.9 * e); return s; };
  const ex = (m, e, y0, alto, o) => K.geo(m, new THREE.ExtrudeGeometry(S(e), { depth: alto, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), mat4(x, y + y0, z, 0, yaw, 0), o);
  ex('rust', 0.985, -4, 5, { surface: 'metal' }); ex('naval', 1, 1, H - 1, { surface: 'metal' }); ex('white', 1.004, H - 1.3, 0.35, { collide: false }); ex('rust', 0.97, H - 0.05, 0.1, { surface: 'metal' });
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const lx = -L / 2 + 6 + i * 3; T.c('white', lx, H, s * (hw - 0.3), 0.07, 1.1, 0.07, NADA); if (i < 25) for (const k of [0.55, 1.05]) T.c('white', lx + 1.5, H + k, s * (hw - 0.3), 3, 0.05, 0.05, NADA); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const n = (K.rnd() * 4) | 0; for (let k = 0; k < n; k++) { const [a, b] = T.F(-22 + i * 6.7, (j - 2) * 2.7); K.det.contenedor(a, y + H + 0.1 + k * 2.6, b, yaw, ['corrR', 'corrB', 'corrG', 'corr', 'white'][(K.rnd() * 5) | 0]); if (!k) T.c('corr', -22 + i * 6.7, H + 0.1, (j - 2) * 2.7, 6.1, 2.6 * n, 2.44, { invisible: true, nav: false }); } }
  // castillo
  T.c('white', -40, H, 0, 13, 11, W - 1.5); T.c('white', -39, H + 11, 0, 9, 3, W + 1); for (let k = 0; k < 4; k++) for (let i = -3; i <= 3; i++) for (const e of [-46.55, -33.45]) T.c('black', e, H + 1.2 + k * 2.6, i * 2, 0.08, 0.9, 1.1, NADA); T.c('vidrio', -34.4, H + 11.7, 0, 0.1, 1.5, W, NADA); T.c('black', -34.45, H + 11.7, 0, 0.05, 1.5, W - 0.2, NADA);
  T.c('grua2', -43, H + 11, 0, 4, 6, 4.5); T.c('red', -43, H + 14, 0, 4.1, 1.2, 4.6, NADA); T.v('white', [-37, H + 14, 0], [-37, H + 20, 0], 0.14); T.c('white', -37, H + 18, 0, 0.12, 0.12, 4, NADA); for (const lx of [44, 40]) T.v('white', [lx, H, 0], [lx, H + 9, 0], 0.16);
  K.nav.push({ x, z, hx: L / 2, hz: hw, yaw, y0: y - 5, y1: y + H });
}
/** Bolardos y defensas a lo largo del borde del muelle (eje x). */
export function borde(K, x0, x1, z, y) { if (!K.building) return; K.box('concrete', (x0 + x1) / 2, y - 6, z, x1 - x0, 6.22, 1.4, 0, SIN); K.box('amarillo', (x0 + x1) / 2, y + 0.22, z + 0.35, x1 - x0, 0.03, 0.5, 0, NADA); for (let x = x0 + 5; x < x1; x += 11) { K.cyl('black', x, y + 0.2, z, 0.34, 0.24, 0.6, 12, SIN); K.cyl('black', x, y + 0.75, z, 0.42, 0.42, 0.18, 12, SIN); for (const s of [0, 1.4]) K.geo('black', (K._goma ??= new THREE.TorusGeometry(0.75, 0.28, 8, 18)), mat4(x + 4 + s, y - 0.9, z + 0.85), { collide: false }); } }
/** Torre de luz del patio. */
export function torreLuz(K, x, z, h = 17) { const y = K.y(x, z); K.cyl('concrete', x, y - 0.3, z, 0.8, 0.7, 1.1, 12); K.cyl('zinc', x, y + 0.8, z, 0.3, 0.16, h, 10, SIN); if (!K.building) return; K.geo('zinc', new THREE.TorusGeometry(1.1, 0.07, 5, 18).rotateX(Math.PI / 2), mat4(x, y + h + 0.5, z), { collide: false }); for (let i = 0; i < 6; i++) { const a = i * 1.047; K.box('black', x + Math.cos(a) * 1.2, y + h + 0.1, z + Math.sin(a) * 1.2, 0.5, 0.45, 0.3, -a + 1.57, NADA); K.box('glowW', x + Math.cos(a) * 1.35, y + h + 0.12, z + Math.sin(a) * 1.35, 0.42, 0.3, 0.05, -a + 1.57, NADA); } }
