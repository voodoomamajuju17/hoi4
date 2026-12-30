import { FACCIONES, deLado } from '../facciones/index.js';

/**
 * El cuartel del que defiende. En una guerra con ejércitos, el dueño de casa siempre arranca con algo construido en uno de sus puntos:
 *   1, puesto: una caseta de mando entre bolsas de arena y una ametralladora;
 *   2, base: un cuartel cercado, con azotea, y dos ametralladoras;
 *   3, bastión: un cuartel de hormigón de dos pisos, tres ametralladoras y un obús.
 * Se ubica solo, en el terreno libre más parejo que haya cerca del punto. Lo fijo cambia de manos con el punto, como el resto.
 */
const OBRA = {
  1: { patio: [[6.5, 6]], casa: [5.4, 4.6, 1], mg: 1 },
  2: { patio: [[11, 9.5], [9, 8.5], [7.6, 7.6]], casa: [9.6, 6.6, 1], mg: 2 },
  3: { patio: [[13, 11], [11, 10], [9.5, 9], [8.4, 8.4]], casa: [10.4, 7.2, 2], mg: 3 },
};
const HECHO = { cabanas: ['plank', 'wood'], castro: ['plaster', 'purpura'], contenedores: ['white', 'dark'] };

/** Los tres puntos con los que arranca el que defiende, del más adelantado al de más atrás. */
const suyos = (map, t) => {
  const B = map.bases[t], E = map.bases[t === 'oeste' ? 'este' : 'oeste'], d = (f, q) => Math.hypot(f.x - q.x, f.z - q.z);
  return [...map.flags].sort((a, b) => d(a, B) - d(b, B)).slice(0, 3).sort((a, b) => d(a, E) - d(b, E));
};

export function cuartel(kit, map, terrain, U, fijas, t, nivel) {
  const O = OBRA[nivel]; if (!O) return null;
  const E = map.bases[t === 'oeste' ? 'este' : 'oeste'], mar = map.sea ?? -99, H = map.half - 14;
  const camino = (x, z, r) => map.paths.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * q, z - az - dz * q) < r + w * 0.5; });
  const B = map.bases[t], L0 = suyos(map, t).map((f, n) => [f, f.x, f.z, n]); L0.push(...L0.map(([f, , , n]) => [f, (f.x + B.x) / 2, (f.z + B.z) / 2, n + 3]));      // y si no, a mitad de camino de la base
  for (const [hx, hz] of O.patio) {
    let best = null, bs = 1e9;
    for (const [f, cx, cz, n] of L0) {
      const y0 = Math.atan2(-(E.x - f.x), -(E.z - f.z)), r0 = Math.max(hx, hz) + 3;
      for (let r = r0; r <= r0 + 46; r += 3) for (let i = 0, m = r < 26 ? 20 : 32; i < m; i++) for (const da of [0, 0.4, -0.4, 0.8, -0.8, Math.PI / 2, -Math.PI / 2]) {
        const a = (i / m) * 6.283, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, yaw = y0 + da; if (Math.max(Math.abs(x), Math.abs(z)) > H - hx) continue;
        const s0 = (r - r0) * 0.05 + Math.max(0, r - r0 - 26) * 0.06 + Math.abs(da) * 0.5 + n * 0.8; if (s0 >= bs) continue;
        const F = kit.frame(x, z, yaw); let lo = 1e9, hi = -1e9, su = 0, k = 0, mal = false;
        for (let p = -1; p <= 1.01 && !mal; p += 0.25) for (let q = -1; q <= 1.01; q += 0.25) {
          const [px, pz] = F(p * hx, q * hz), y = terrain.height(px, pz); lo = Math.min(lo, y); hi = Math.max(hi, y); su += y; k++;
          if (y < mar + 0.8 || hi - lo > 3.4 || camino(px, pz, 1) || !U.libre(px, pz, 1.7)) { mal = true; break; }
        }
        const s = s0 + (hi - lo) * 0.6; if (!mal && s < bs) { bs = s; best = { x, z, yaw, y: su / k, f }; }
      }
    }
    if (best) return arma(kit, terrain, U, fijas, t, nivel, O, hx, hz, best);
  }
  return nivel > 1 ? cuartel(kit, map, terrain, U, fijas, t, nivel - 1) : null;      // no entra: lo que entre
}

function arma(kit, terrain, U, fijas, t, nivel, O, hx, hz, { x, z, yaw, y, f }) {
  const FI = FACCIONES[deLado(t)], [mat, trim] = HECHO[FI.base] ?? HECHO.contenedores, F = kit.frame(x, z, yaw), [w, d, pisos] = O.casa, D = { nav: false, collide: false };
  terrain.nivelar(x, z, hx, hz, yaw, y, 5);
  kit.rects.push({ x, z, hx: hx + 1, hz: hz + 1, yaw }); for (let p = -1; p <= 1.01; p += 0.5) for (let q = -1; q <= 1.01; q += 0.5) { const [a, b] = F(p * hx, q * hz); U.fijo.push({ x: a, z: b, r: 3 }); }
  const fila = (a, b, l, g = 0, n = 4) => kit.sandbags(...F(a, b), l, yaw + g, n), nido = (a, b, g = 0) => {
    const [mx, mz] = F(a, b), G = kit.frame(mx, mz, yaw + g); fijas.push({ kind: 'mg', x: mx, z: mz, yaw: yaw + g, bando: t, clave: f.id }); kit.nav.push({ x: mx, z: mz, hx: 0.45, hz: 0.45, yaw, y0: y, y1: y + 1.3 });
    for (const [p, q, l, v, n] of [[0, -1.55, 2.6, 0, 4], [-1.65, -0.75, 1.7, 1.05, 3], [1.65, -0.75, 1.7, -1.05, 3]]) kit.sandbags(...G(p, q), l, yaw + g + v, n);
  };
  const cz = nivel === 1 ? 1.2 : hz - d / 2 - 1.8, [ax, az] = F(0, cz);
  kit.house({ x: ax, z: az, w, d, floors: pisos, h: nivel === 1 ? 2.7 : 3, yaw, mat: nivel === 3 ? 'concrete' : mat, trim: nivel === 3 ? FI.marca : trim, doors: nivel === 1 ? 'ns' : 'nsew', roof: nivel > 1 ? 'terrace' : FI.base === 'contenedores' ? 'flat' : 'gable' });
  if (nivel === 1) {
    nido(-3.6, -4.2); fila(1.4, -5, 3.2); fila(4.9, -3.4, 3, -0.9); fila(-5.6, 1, 3.4, Math.PI / 2, 3); fila(5.6, 1.6, 3.4, Math.PI / 2, 3);
    kit.crates(...F(4.3, 4.6), 3); kit.mast(...F(-4.4, 4.9), 9);
  } else {
    const c = nivel === 3 ? hx / 2 : 0, g = 2.3;        // las entradas del frente: una al medio, o dos
    nido(-hx + 1.9, -hz + 1.9, 0.25); nido(hx - 1.9, -hz + 1.9, -0.25);
    if (nivel === 3) { nido(0, -hz + 1.9); const l = c - g - 2; if (l > 0.8) for (const s of [-1, 1]) fila(s * (2 + l / 2), -hz + 0.4, l); }
    else { const l = hx - 3.8 - g; if (l > 0.8) for (const s of [-1, 1]) fila(s * (g + l / 2), -hz + 0.4, l); }
    // costados: placas de hormigón con una salida a mitad de camino; atrás queda abierto
    for (const s of [-1, 1]) for (const [b, n] of [[-hz + 5, nivel - 1], [hz - 2.4, 1]]) kit.jersey(...F(s * (hx - 0.3), b), yaw + Math.PI / 2, n);
    for (const s of [-1, 1]) { kit.lamp(...F(s * (hx - 0.9), -0.4), yaw + (s < 0 ? 0 : Math.PI)); if (kit.building) kit.estandarte(...F(s * (w / 2 + 1.1), cz - d / 2 - 0.7), yaw, FI.marca); }
    kit.crates(...F(-hx + 2.6, hz - 2), 4); if (nivel === 2) kit.crates(...F(hx - 2.6, hz - 2), 3);
    kit.mast(...F(w / 2 + 1.6, hz - 1), nivel === 3 ? 17 : 13);
    if (nivel === 3) {
      const [ox, oz] = F(hx - 2.8, 0.6); fijas.push({ kind: 'obus', x: ox, z: oz, yaw, bando: t, clave: f.id }); kit.nav.push({ x: ox, z: oz, hx: 1.35, hz: 1.35, yaw, y0: y, y1: y + 1.3 });
      for (const s of [-1, 1]) kit.sandbags(...kit.frame(ox, oz, yaw)(s * 1.3, -2.9), 2.2, yaw - s * 0.4, 3);
      for (const [a, b] of [[-hx * 0.8, -hz - 2.4], [-hx * 0.27, -hz - 3], [hx * 0.27, -hz - 3], [hx * 0.8, -hz - 2.4]]) { const [px, pz] = F(a, b); if (U.parejo(px, pz, 1)[0] < 0.7) kit.hedgehog(px, pz); }
    }
  }
  if (kit.building) for (const s of [-1, 1]) { const [a, b] = F(s * (w / 2 - 0.5), cz - d / 2 - 0.16); kit.box(FI.marca, a, y + 1.1, b, 0.5, 1.3, 0.03, yaw, D); }
  return { x, z, yaw, y, nivel, hx, hz, bando: t, punto: f.id };
}
