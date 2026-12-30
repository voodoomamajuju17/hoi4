import * as THREE from 'three';
import { FACCIONES, deLado } from '../facciones/index.js';

/**
 * Trincheras y búnkeres. Se ubican solos al construir el mapa, después de las armas fijas: buscan terreno parejo y libre
 * alrededor de cada punto, mirando hacia el lado por donde llega el enemigo.
 */
const YAW = (dx, dz) => Math.atan2(-dx, -dz);

export function fortificar(kit, map, terrain, U, fijas, plan = null) {
  const mar = map.sea ?? -99, H = map.half - 14, R = { trincheras: [], bunkeres: [] };
  const local = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (a, b) => [x + a * c + b * s, z - a * s + b * c]; };
  const camino = (x, z, r) => map.paths.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r + w * 0.5; });
  const medio = map.flags.reduce((a, f) => a + Math.abs(f.x), 0) / map.flags.length;
  const frentes = (f) => { const m = Math.abs(f.x) < medio * 0.4; return m ? ['oeste', 'este'] : [f.x < 0 ? 'oeste' : 'este']; };

  const bunker = (f, t) => {
    const E = map.bases[t === 'oeste' ? 'este' : 'oeste'], y0 = YAW(E.x - f.x, E.z - f.z); let best = null, bs = 1e9;
    for (let r = 9; r <= 30; r += 3) for (let i = 0; i < 24; i++) for (const da of [0, 0.35, -0.35]) {
      const a = i * 0.2618, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, yaw = y0 + da;
      if (Math.max(Math.abs(x), Math.abs(z)) > H || camino(x, z, 4.6)) continue;
      if (!U.libre(x, z, 5)) continue;
      const [e, lo] = U.parejo(x, z, 4); if (e > 1.15 || lo < mar + 0.7) continue;
      const [px, pz] = local(x, z, yaw)(0, 5.4); if (!U.libre(px, pz, 1.4) || Math.abs(terrain.height(px, pz) - lo - e * 0.5) > 0.8) continue;
      const s = e * 1.6 + U.campo(x, z, yaw, lo + e * 0.5, 1) * 2 + Math.abs(r - 17) * 0.05 + Math.abs(da) * 0.4 - Math.cos(YAW(x - f.x, z - f.z) - y0) * 0.7;
      if (s < bs) { bs = s; best = { x, z, yaw, y: lo + e * 0.55 }; }
    }
    if (!best) return false;
    const { x, z, yaw, y } = best;
    terrain.nivelar(x, z, 3.7, 3.4, yaw, y, 2.6);
    kit.rects.push({ x, z, hx: 3.4, hz: 2.8, yaw }); U.fijo.push({ x, z, r: 5.4 });
    kit.bunker(x, z, yaw, t);
    const [mx, mz] = local(x, z, yaw)(0, -1.05);
    kit.nav.push({ x: mx, z: mz, hx: 0.45, hz: 0.45, yaw, y0: y, y1: y + 1.3 });
    fijas.push({ kind: 'mg', x: mx, z: mz, yaw, bando: t, clave: f.id, extra: { arco: 0.72, pmin: -0.17, pmax: 0.26 } });
    R.bunkeres.push({ ...best, bando: t, punto: f.id });
    return true;
  };

  const trinchera = (f, t) => {
    const E = map.bases[t === 'oeste' ? 'este' : 'oeste'], y0 = YAW(E.x - f.x, E.z - f.z); let best = null, bs = 1e9;
    for (const largo of [22, 17, 12.5]) {
      for (let r = 11; r <= 34; r += 2.5) for (let i = -7; i <= 7; i++) for (const da of [0, 0.4, -0.4, 0.8, -0.8]) for (const sg of [1, -1]) {
        const a = y0 + i * 0.22, x = f.x - Math.sin(a) * r, z = f.z - Math.cos(a) * r, L = local(x, z, y0 + da), pts = [[-0.5, 0], [-0.17, 0.09], [0.17, -0.09], [0.5, 0]].map(([p, q]) => L(p * largo, q * largo * sg));
        let mal = 0, hi = -1e9, lo = 1e9;
        for (let k = 1; k < pts.length && !mal; k++) for (let q = 0; q <= 1; q += 0.2) {
          const px = pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * q, pz = pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * q, y = terrain.height(px, pz);
          hi = Math.max(hi, y); lo = Math.min(lo, y);
          if (Math.max(Math.abs(px), Math.abs(pz)) > H || y < mar + 1.9 || !U.libre(px, pz, 2.5) || camino(px, pz, 2.6) || U.parejo(px, pz, 2)[0] > 1.3) { mal = 1; break; }
        }
        if (mal || hi - lo > 2.4) continue;
        const s = (hi - lo) * 0.5 + Math.abs(r - 18) * 0.05 + Math.abs(i) * 0.12 + Math.abs(da) * 0.5;
        if (s < bs) { bs = s; best = { pts, yaw: y0 + da }; }
      }
      if (best) break;
    }
    if (!best) return false;
    const { pts, yaw } = best;
    terrain.cavar(pts, 1.1);
    for (let k = 1; k < pts.length; k++) {
      const [ax, az] = pts[k - 1], [bx, bz] = pts[k], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2.4), a = Math.atan2(-(bz - az), bx - ax);
      for (let i = 0; i <= n; i++) U.fijo.push({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, r: 2.6 });
      kit.rects.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + 0.6, hz: 1.5, yaw: a, zanja: true });
    }
    vestir(kit, terrain, pts, yaw);
    R.trincheras.push({ pts, yaw, bando: t, punto: f.id });
    return true;
  };

  if (plan) {
    if (!plan.def) { for (const f of map.flags) for (const t of frentes(f)) trinchera(f, t); return R; }        // un encuentro: pozos sí, hormigón no
    // las obras del que defiende, empezando por el punto más cercano al enemigo
    const t = plan.def, E = map.bases[t === 'oeste' ? 'este' : 'oeste'], P = map.flags.filter((f) => frentes(f).includes(t)).sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z)); let n = plan[t].bun;
    for (const f of P.slice(0, Math.max(n, plan[t].base - 1))) trinchera(f, t);
    for (let v = 0; v < 2 && n > 0; v++) for (const f of P) if (n > 0 && bunker(f, t)) n--;
    return R;
  }
  map.flags.forEach((f, i) => {
    const L = frentes(f);
    for (const t of L) trinchera(f, t);
    // un búnker punto por medio, y uno por bando en el del centro
    if (L.length === 2 || i % 2 === 0) for (const t of L) bunker(f, t);
  });
  // si algún bando se quedó sin búnker (mapa muy ocupado), prueba en los otros puntos propios
  for (const t of ['oeste', 'este']) if (!R.bunkeres.some((b) => b.bando === t)) for (const f of map.flags) if (frentes(f)[0] === t && bunker(f, t)) break;
  return R;
}

/** Tablas en las paredes, puntales, piso de listones y una hilera de bolsas del lado del enemigo. */
function vestir(kit, terrain, pts, yaw) {
  if (!kit.building) return;
  const O = { nav: false, collide: false }, Z = terrain.zanjas[terrain.zanjas.length - 1];
  let total = 0; for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  let s0 = 0;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, a = Math.atan2(-uz, ux);
    const frente = ux * Math.cos(yaw) - uz * Math.sin(yaw) >= 0 ? 1 : -1;      // de qué lado queda el enemigo
    const at = (s, d) => [ax + ux * s + uz * d, az + uz * s - ux * d];
    for (let s = 0.3; s < L - 0.15; s += 0.42) {
      const g = s0 + s; if (g < 2.6 || g > total - 2.6) continue;
      const [x, z] = at(s, kit.r(-0.05, 0.05)), y = terrain.height(x, z); kit.box('wood', x, y - 0.015, z, 0.26, 0.055, 1.15, a + kit.r(-0.05, 0.05), O);
    }
    for (const d of [-0.42, 0.42]) { const [x, z] = at(L / 2, d), y = terrain.height(x, z); if (k === 2) kit.box('wood', x, y - 0.05, z, L * 0.94, 0.06, 0.09, a, O); }
    for (const l of [-1, 1]) {
      const m = Math.max(2, Math.round(L / 1.25));
      for (let i = 0; i < m; i++) {
        const s = ((i + 0.5) * L) / m, g = s0 + s, [x, z] = at(s, l * 1.0), prof = terrain.enZanja(Z, x, z).prof; if (prof < 0.4) continue;
        const [fx, fz] = at(s, 0), y = terrain.height(fx, fz);
        for (let q = 0; q < 4; q++) { const h = 0.02 + q * 0.27; if (h + 0.2 > prof + 0.06) break; kit.box(q % 2 ? 'plank' : 'wood', x, y + h, z, L / m + kit.r(-0.05, 0.1), 0.235, 0.045, a + kit.r(-0.02, 0.02), { ...O, rx: l * 0.05 }); }
        const [px, pz] = at(s - L / m / 2, l * 0.94); kit.box('bark', px, y - 0.1, pz, 0.1, prof + 0.32, 0.1, a, O);
      }
    }
    // parapeto: una sola hilera, para poder tirar por arriba parado
    for (let s = 0.7; s < L - 0.4; s += 0.66) {
      const g = s0 + s; if (g < 3.4 || g > total - 3.4) continue;
      const [x, z] = at(s, frente * 1.62), y = terrain.height(x, z);
      kit.saco(x, y + 0.1, z, a + kit.r(-0.12, 0.12)); if (kit.rnd() < 0.3) { const [bx2, bz2] = at(s + 0.3, -frente * 1.7); kit.saco(bx2, terrain.height(bx2, bz2) + 0.1, bz2, a + kit.r(-0.3, 0.3)); }
    }
    s0 += L;
  }
}

/** Casamata de hormigón, medio enterrada: ranura ancha adelante, troneras a los costados y entrada por atrás. */
export function bunker(kit, x, z, yaw, team) {
  if (!kit.building) return;
  const F = kit.frame(x, z, yaw), y = kit.y(x, z), O = { nav: false, collide: false }, fy = y + 0.12, hw = 3, hd = 2.45, h = 2.3, th = 0.5;
  kit.slab(x, y, z, hw * 2, hd * 2, yaw, 'concrete');
  kit.wall('concrete', F, yaw, -hw, -hd, hw, -hd, fy, h, th, [{ c: hw, w: 4.4, y0: 0.88, y1: 1.86 }]);
  kit.wall('concrete', F, yaw, hw, hd, -hw, hd, fy, h, th, [{ c: hw, w: 2, y0: 0, y1: 2.02 }]);
  kit.wall('concrete', F, yaw, hw, -hd, hw, hd, fy, h, th, [{ c: 1.75, w: 1.2, y0: 1.05, y1: 1.62 }]);
  kit.wall('concrete', F, yaw, -hw, hd, -hw, -hd, fy, h, th, [{ c: hd * 2 - 1.75, w: 1.2, y0: 1.05, y1: 1.62 }]);
  const P = (a, b) => F(a, b);
  let [px, pz] = P(0, -0.15); kit.box('concrete', px, fy + h, pz, hw * 2 + 1.1, 0.42, hd * 2 + 1.3, yaw, { nav: false });
  [px, pz] = P(0, 0.05); kit.box('dark', px, fy + h + 0.42, pz, hw * 2 - 0.5, 0.2, hd * 2 - 0.4, yaw, { nav: false });
  // visera sobre la ranura, zócalo inclinado y marcos de las troneras
  [px, pz] = P(0, -hd - 0.42); kit.box('dark', px, fy + 1.9, pz, 5, 0.12, 0.62, yaw, { ...O });
  kit.geo('concrete', new THREE.BoxGeometry(hw * 2 + 0.5, 0.95, 0.5), new THREE.Matrix4().compose(new THREE.Vector3(...((q) => [q[0], fy + 0.24, q[1]])(P(0, -hd - 0.4))), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
  for (const s of [-1, 1]) { [px, pz] = P(s * (hw + 0.27), -hd + 1.75); kit.box('dark', px, fy + 1.66, pz, 0.12, 0.1, 1.5, yaw, O); kit.box('dark', px, fy + 0.95, pz, 0.12, 0.1, 1.5, yaw, O); }
  // vigas del techo, franja del bando y lámpara
  for (const b of [-1.4, 0, 1.4]) { [px, pz] = P(0, b); kit.box('wood', px, fy + h - 0.14, pz, hw * 2 - 0.5, 0.14, 0.16, yaw, O); }
  const FI = FACCIONES[deLado(team)]; for (const s of [-1, 1]) { [px, pz] = P(s * (hw - 0.15), -hd - 0.262); kit.box(FI.marca, px, fy + 1.0, pz, 0.34, 0.7, 0.02, yaw, O); }
  [px, pz] = P(2.2, hd - 0.3); kit.box(FI.helipuerto, px, fy + 1.95, pz, 0.3, 0.07, 0.07, yaw, O);
  // tierra y bolsas contra los costados; respiradero y antena arriba
  for (const s of [-1, 1]) {
    for (const [a, b, l, g] of [[hw + 0.62, 0.9, 2.7, Math.PI / 2], [hw + 0.35, -hd - 0.75, 1.4, s * 0.7]]) { const [sx, sz] = P(s * a, b); kit.sandbags(sx, sz, l, yaw + g, 3); }
    [px, pz] = P(s * 2.35, 1.6); kit.box('plank', px, fy, pz, 0.8, 0.6, 0.6, yaw + 0.1 * s, { nav: false }); 
  }
  [px, pz] = P(1.9, 0.9); kit.cyl('rust', px, fy + h + 0.6, pz, 0.16, 0.16, 0.5, 12, O); kit.cyl('rust', px, fy + h + 1.08, pz, 0.26, 0.2, 0.12, 12, O);
  [px, pz] = P(-2.2, 1.5); kit.cyl('black', px, fy + h + 0.6, pz, 0.03, 0.012, 2.6, 6, O);
  for (let i = 0; i < 9; i++) { const [sx, sz] = P(-2.6 + i * 0.66, -hd - 0.45 + kit.r(-0.06, 0.06)); kit.saco(sx, fy + h + 0.5, sz, yaw + kit.r(-0.15, 0.15)); }
}
