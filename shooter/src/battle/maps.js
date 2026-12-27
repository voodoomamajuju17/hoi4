import * as THREE from 'three';
import { smooth, clamp01, lerp } from './noise.js';
import { FORTALEZA } from './fortaleza.js';
import { TERRENOS, nearFlag, nearPath } from './terrenos.js';

const C = (h) => new THREE.Color(h);
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

/**
 * Tres frentes de la guerra por Magallanes, los cuatro terrenos del resto del mundo (terrenos.js) y la fortaleza. El choque EFE–ASC y los nombres de
 * los puntos son propuesta de este juego, no canon del spec (ver README).
 */
export const MAPS = [
  {
    id: 'estrecho', name: 'Estrecho de Magallanes', blurb: 'Costa, bosque de lengas y un datacenter en medio del llano. Mapa abierto: el mejor para tanque y nave.',
    seed: 1520, compBase: 0.95, bioRate: 0.8, half: 210, sea: 0, hour: 8.1, tanques: true, sombraRoca: 2.6, flora: { arboles: [['bandera', 0.6], ['alta', 0.93], ['seca', 1]], otono: true, matas: 420 }, luz: { groundFill: 0.09, bounceFill: 0.12, skyFill: 0.9 },
    weather: { cloudCoverage: 0.42, cloudDensity: 1.7, turbidity: 1.7, fogDensity: 0.9 },
    particles: null, wind: 1,
    palette: { a: C(0x8a7f4a), b: C(0x5f6b38), dirt: C(0x6b5a43), rock: C(0x6d6a66), beach: C(0x86807a), path: C(0x74654f), snow: C(0xe6ebef) },
    paths: [[-185, 0, -95, 18, 5], [-95, 18, 5, -8, 5], [5, -8, 95, 30, 5], [95, 30, 185, 5, 5], [5, -8, 55, -88, 4], [-95, 18, -80, -85, 4]],
    snowLine: 105,
    height(x, z, N) {
      const shore = 122 + 26 * Math.sin(x * 0.017 + 0.6) + N.fbm(x * 0.02, 3, 3) * 26 - 34 * gauss(x, 0, 105, 0, 42);
      const t = shore - z;
      let h;
      if (t < 0) h = Math.max(-14, t * 0.13);
      else h = 7.5 * smooth(0, 85, t) + N.fbm(x * 0.013, z * 0.013, 4) * 17 * smooth(18, 100, t) + N.fbm(x * 0.05, z * 0.05, 3) * 1.8 * smooth(5, 40, t);
      h += 19 * gauss(x, z, 62, -112, 46);
      if (t > 0) h = Math.max(h, Math.min(t * 0.08, 1.1));
      h += N.ridge(x * 0.0033 + 5, z * 0.0033) * 260 * smooth(230, 760, -z + N.fbm(x * 0.004, 0, 2) * 120);
      h += (N.ridge(x * 0.0028, z * 0.0028 + 9) * 270 - 30) * smooth(560, 900, z);
      return h;
    },
    bases: { oeste: { x: -186, z: 0, yaw: -Math.PI / 2 }, este: { x: 186, z: 5, yaw: Math.PI / 2 } },
    flags: [
      { id: 'A', name: 'Faro San Isidro', x: -92, z: 62 },
      { id: 'B', name: 'Vivero de bioacero', x: -78, z: -84, kind: 'vivero' },
      { id: 'C', name: 'Datacenter Austral', x: 4, z: -4, kind: 'datacenter' },
      { id: 'D', name: 'Muelle Hambre', x: 98, z: 64 },
      { id: 'E', name: 'Repetidora', x: 62, z: -110 },
    ],
    build(K) {
      K.datacenter(4, -4, 0.12);
      K.vivero(-78, -84, 0.35);
      // faro
      const [fx, fz] = [-92, 80];
      const fy = K.pad(fx, fz, 4, 4);
      K.cyl('white', fx, fy, fz, 2.4, 1.7, 7, 20); K.cyl('red', fx, fy + 7, fz, 1.7, 1.45, 5, 20, { nav: false }); K.cyl('white', fx, fy + 12, fz, 1.45, 1.3, 3, 20, { nav: false });
      K.cyl('black', fx, fy + 15, fz, 2.1, 2.1, 0.25, 20, { nav: false }); K.cyl('glowW', fx, fy + 15.25, fz, 0.8, 0.8, 1.5, 12, { nav: false }); K.cyl('red', fx, fy + 16.75, fz, 1.5, 0.1, 1.3, 20, { nav: false });
      if (K.building) K.det.faro(fx, fy, fz);
      K.house({ x: -107, z: 60, w: 9, d: 7, yaw: 0.2, mat: 'plaster', roof: 'gable', doors: 'nse' });
      K.house({ x: -78, z: 52, w: 8, d: 6.5, yaw: -0.3, mat: 'plank', trim: 'wood', roof: 'gable', doors: 'nsw' });
      // muelle: galpones y contenedores
      K.house({ x: 82, z: 52, w: 15, d: 10, yaw: 0, mat: 'corr', trim: 'black', roof: 'gable', h: 4.2, doors: 'nsew' });
      K.house({ x: 118, z: 46, w: 9, d: 8, yaw: 0.1, mat: 'brick', floors: 2, roof: 'terrace', doors: 'nw' });
      for (const [x, z, a, m, l] of [[104, 58, 0.1, 'corrR', 0], [104, 61, 0.1, 'corrB', 0], [104.4, 59.4, 0.1, 'corrG', 1], [92, 72, 1.5, 'corrB', 0], [111, 70, 0.7, 'corrR', 0], [78, 68, 0.2, 'corrG', 0]]) K.container(x, z, a, m, l);
      if (K.building) {
        const py = 1.5;
        for (let i = 0; i < 16; i++) {
          const z = 78 + i * 3;
          if (K.y(98, z) > 1.3) continue;
          K.box('plank', 98, py, z, 5, 0.22, 2.94, 0, { nav: false });
          for (const s of [-2.2, 2.2]) K.cyl('wood', 98 + s, -9, z, 0.2, 0.2, 11.4, 7, { nav: false });
        }
        K.det.muelle(98, py, 78, 16);
        K.crates(97, 100, 3); K.box('red', 98, py + 0.2, 118, 1.2, 1, 1.2, 0.3);
        // pesquero varado
        const m = (a, b, c, w, h, d, k) => K.box(k, a, b, c, w, h, d, 0.5, { rz: 0.12, invisible: true });
        const by = K.y(62, 96);
        m(62, by - 0.4, 96, 13, 2.6, 4.2, 'rust'); m(59, by + 2, 97.6, 3.6, 2.6, 3, 'white'); K.det.barco(62, by - 0.4, 96, 0.5, 0.12);
      }
      // repetidora en la loma
      K.mast(62, -116, 26); K.house({ x: 73, z: -106, w: 8, d: 7, yaw: 0.3, mat: 'concrete', roof: 'terrace', doors: 'ws' });
      K.sandbags(52, -102, 6, 0.6); K.sandbags(65, -96, 6, -0.2);
      // hidrógeno verde: molinos en el viento
      [[-140, -120, 0], [-108, -152, 1.3], [110, -165, 2.2], [150, -120, 0.7]].forEach(([x, z, p]) => K.turbine(x, z, 36, p));
      K.base('oeste', -186, 0, -Math.PI / 2); K.base('este', 186, 5, Math.PI / 2);
      for (const [x, z, a, n] of [[-20, 14, 0.2, 2], [24, 18, 1.2, 2], [-52, 6, 1.3, 2], [52, 14, 1.8, 2], [6, -40, 0, 2], [140, 24, 1.5, 2], [-140, 14, 1.6, 2]]) K.jersey(x, z, a, n);
      for (const [x, z, a] of [[-86, 44, 0.1], [-60, -70, 1.1], [-94, -66, -0.4], [88, 38, 0], [118, 62, 1.4], [-14, -22, 0.4], [24, -24, -0.3]]) K.sandbags(x, z, 5.4, a);
      for (const [x, z] of [[-36, 24], [-30, 28], [42, 30], [48, 26], [60, -20], [-50, -30]]) K.hedgehog(x, z);
      for (const [x, z, a, u] of [[-60, 20, 0.4], [66, 12, 2], [-8, -58, 1, 'nave'], [130, -10, 0.2]]) K.wreck(x, z, a, u);
      for (const [x, z] of [[-88, 56], [100, 50], [-66, -96], [14, 14]]) K.crates(x, z, 4);
      const forest = (x, z) => K.t.noise.fbm(x * 0.012 + 3, z * 0.012, 3) + gauss(x, z, -80, -110, 60) * 0.5;
      K.scatter(330, 208, (x, z, y) => y > 2.5 && z < 70 && forest(x, z) > 0.12 && !nearPath(this, x, z, 6) && !nearFlag(this, x, z, 12), (x, z) => K.tree(x, z, K.r(0.8, 1.6)));
      K.scatter(95, 205, (x, z, y) => y > -1 && !nearPath(this, x, z, 5), (x, z) => K.rock(x, z, K.r(0.35, 2.1)));
    },
  },
  {
    id: 'paso', name: 'Paso del Viento', blurb: 'Valle nevado al pie de las Torres. Laguna congelada en el medio: cruzarla es rápido y te ven todos.',
    seed: 2100, compBase: 0.77, half: 200, sea: -1.2, ice: true, nevado: true, ve: 0.85, hour: 10.2, flora: { arboles: [['bandera', 0.42], ['alta', 0.8], ['seca', 1]], matas: 260 }, exposure: -0.35, luz: { groundFill: 0.25, bounceFill: 0.3, skyFill: 0.95 },
    weather: { cloudCoverage: 0.4, cloudDensity: 1.3, turbidity: 1.9, fogDensity: 1.5 },
    particles: 'snow', wind: 1.4,
    palette: { a: C(0x7d7760), b: C(0x6d6a55), dirt: C(0x5d5347), rock: C(0x5c5f66), beach: C(0xb9c4cc), path: C(0x8a8478), snow: C(0xdfe7ee) },
    snowLine: 4,
    paths: [[-180, 10, -90, 40, 5], [-90, 40, 0, 62, 4], [0, 62, 90, 40, 4], [90, 40, 180, -10, 5], [-180, 10, -80, -50, 4], [-80, -50, 0, -66, 4], [0, -66, 84, -52, 4], [84, -52, 180, -10, 4]],
    height(x, z, N) {
      const lake = Math.hypot(x / 62, z / 34);
      let h = 5 + N.fbm(x * 0.011, z * 0.011, 4) * 14 + N.fbm(x * 0.045, z * 0.045, 3) * 2;
      h = lerp(-2.4, h, smooth(0.82, 1.55, lake));
      const wall = Math.abs(z + N.fbm(x * 0.008, 1, 3) * 40);
      h += smooth(118, 215, wall) * 46 + N.ridge(x * 0.006, z * 0.006) * 190 * smooth(150, 520, wall);
      h += N.ridge(x * 0.005 + 4, z * 0.005) * 160 * smooth(280, 620, Math.abs(x));
      // Las Torres
      for (const [tx, tz, a, r] of [[-120, -600, 300, 62], [10, -640, 390, 70], [130, -610, 280, 56]]) {
        const d = Math.hypot(x - tx, (z - tz) * 1.15) / r + N.fbm(x * 0.03, z * 0.03, 3) * 0.42;
        h += a * Math.pow(clamp01(1.45 - d), 0.55) * (1 + N.fbm(x * 0.06, z * 0.06, 2) * 0.1);
      }
      return h;
    },
    bases: { oeste: { x: -178, z: 6, yaw: -Math.PI / 2 }, este: { x: 178, z: -8, yaw: Math.PI / 2 } },
    flags: [
      { id: 'A', name: 'Refugio Las Torres', x: -86, z: 42 },
      { id: 'B', name: 'Vivero de altura', x: -78, z: -54, kind: 'vivero' },
      { id: 'C', name: 'Puente de hielo', x: 0, z: 60 },
      { id: 'D', name: 'Datacenter Glaciar', x: 80, z: -54, kind: 'datacenter' },
      { id: 'E', name: 'Mina vieja', x: 90, z: 42 },
    ],
    build(K) {
      K.vivero(-78, -54, -0.2); K.datacenter(80, -54, 0.15);
      K.house({ x: -98, z: 48, w: 11, d: 8, yaw: 0.3, mat: 'plank', trim: 'wood', roof: 'gable', doors: 'nsew' });
      K.house({ x: -74, z: 34, w: 8, d: 7, yaw: -0.2, mat: 'plank', trim: 'wood', roof: 'gable', doors: 'nse' });
      K.house({ x: -84, z: 60, w: 8, d: 6.5, yaw: 0.05, mat: 'rockwall', trim: 'wood', roof: 'gable', doors: 'nw' });
      K.house({ x: 100, z: 50, w: 12, d: 9, yaw: 0, mat: 'corr', trim: 'rust', roof: 'gable', h: 4.4, doors: 'nsew' });
      K.house({ x: 78, z: 36, w: 9, d: 8, yaw: 0.2, mat: 'concrete', floors: 2, roof: 'terrace', doors: 'es' });
      K.mast(108, 34, 20); K.house({ x: -14, z: 68, w: 7, d: 7, yaw: 0.1, mat: 'concrete', roof: 'terrace', doors: 'es' }); K.house({ x: 15, z: 66, w: 7, d: 7, yaw: -0.1, mat: 'concrete', roof: 'terrace', doors: 'ws' });
      if (K.building) for (let i = 0; i < 9; i++) K.box('rust', 96 - i * 4, K.y(96 - i * 4, 62) - 0.1, 62, 4, 0.16, 1.6, 0, { nav: false });
      for (const [x, z, a, m, l] of [[90, 58, 0.4, 'corrB', 0], [84, 50, 1.4, 'corrR', 0], [-60, -40, 0.3, 'corrG', 0], [62, -38, 1.2, 'corrR', 0], [98, -40, 0.2, 'corr', 0]]) K.container(x, z, a, m, l);
      K.base('oeste', -178, 6, -Math.PI / 2); K.base('este', 178, -8, Math.PI / 2);
      for (const [x, z, a, n] of [[-40, 56, 1.5, 2], [40, 54, 1.6, 2], [-36, -62, 1.5, 2], [34, -62, 1.6, 2], [-128, 22, 1.4, 2], [130, 16, 1.7, 2], [0, 48, 0, 3]]) K.jersey(x, z, a, n);
      for (const [x, z, a] of [[-6, 74, 0.2], [8, 50, 0], [-70, 48, 1.2], [-92, -38, 0.2], [64, -66, 1.4], [92, 28, 0], [-62, -66, 1.2]]) K.sandbags(x, z, 5.4, a);
      for (const [x, z] of [[-20, -56], [18, -58], [50, 44], [-52, 50]]) K.hedgehog(x, z);
      K.wreck(-46, 40, 0.4); K.wreck(52, -50, 1.8); K.wreck(4, 4, 0.9, 'nave');
      for (const [x, z] of [[-90, 38], [94, 44], [-70, -50], [70, -46]]) K.crates(x, z, 4);
      K.scatter(180, 195, (x, z, y) => y > 1.5 && y < 40 && K.t.noise.fbm(x * 0.014, z * 0.014 + 8, 3) > 0.05 && !nearPath(this, x, z, 6) && !nearFlag(this, x, z, 12), (x, z) => K.tree(x, z, K.r(0.7, 1.35)));
      K.scatter(170, 198, (x, z, y) => y > -1 && !nearPath(this, x, z, 5), (x, z) => K.rock(x, z, K.r(0.4, 2.8)));
      for (const [x, z, s] of [[-24, 14, 3], [26, -12, 3.4], [-4, -20, 2.4], [30, 18, 2.2]]) K.rock(x, z, s);
    },
  },
  {
    id: 'punta', name: 'Punta Arenas', blurb: 'La ciudad en ruinas, medio tapada por el mar. Combate casa por casa: la infantería manda.',
    seed: 1848, compBase: 0.92, bioRate: 0.85, half: 170, sea: 0, hour: 18.85, sombraRoca: 1.7, flora: { arboles: [['bandera', 0.45], ['alta', 0.62], ['seca', 1]], matas: 190 },
    weather: { cloudCoverage: 0.36, cloudDensity: 1.6, turbidity: 2.6, fogDensity: 1.0 },
    particles: 'ash', wind: 0.7,
    palette: { a: C(0x6a6a4e), b: C(0x4c5638), dirt: C(0x57493c), rock: C(0x5c5c5e), beach: C(0x6c6862), path: C(0x3d3e40), snow: C(0xe6ebef) },
    paths: [...[-102, -68, -34, 0, 34, 68, 102].map((x) => [x, -108, x, 74, 4.6]), ...[-98, -64, -30, 38].map((z) => [-124, z, 124, z, 4.6]), [-124, 4, -14, 4, 4.6], [14, 4, 124, 4, 4.6]],
    snowLine: 95,
    height(x, z, N) {
      let h = 2.6 + N.fbm(x * 0.02, z * 0.02, 3) * 1.3;
      h -= 3.1 * smooth(58, 82, z) * (1 - smooth(-20, 60, Math.abs(x) - 60) * 0.0);
      h -= 7 * smooth(104, 170, z);
      h += N.ridge(x * 0.004, z * 0.004) * 200 * smooth(230, 700, -z) + 22 * smooth(150, 300, -z);
      h += N.ridge(x * 0.003 + 7, z * 0.003) * 210 * smooth(620, 950, z);
      return h;
    },
    bases: { oeste: { x: -144, z: -14, yaw: -Math.PI / 2 }, este: { x: 144, z: -14, yaw: Math.PI / 2 } },
    flags: [
      { id: 'A', name: 'Zona Franca', x: -72, z: -58 },
      { id: 'B', name: 'Costanera inundada', x: -62, z: 58 },
      { id: 'C', name: 'Plaza de Armas', x: 0, z: -4 },
      { id: 'D', name: 'Aduana', x: 66, z: 54 },
      { id: 'E', name: 'Datacenter Sur', x: 74, z: -60, kind: 'datacenter' },
    ],
    build(K) {
      const G = 34; // manzana + calle
      K.datacenter(74, -64, 0);
      for (let i = -4; i <= 3; i++) for (let j = -3; j <= 2; j++) {
        const cx = i * G + G / 2, cz = j * G + 4;
        if (Math.abs(cx) > 122) continue;
        if (Math.hypot(cx, cz + 4) < 20 || (cx > 48 && cz < -40 && cx < 100) || nearFlag(this, cx, cz, 12)) continue;
        for (const [ox, oz] of [[-6.6, -7], [6.6, -7], [-6.6, 7.5], [6.6, 7.5]]) {
          const q = K.rnd();
          const x = cx + ox, z = cz + oz;
          if (nearFlag(this, x, z, 11) || q < 0.14) { if (q < 0.07) K.crates(x, z, 4); continue; }
          const mat = ['plaster', 'brick', 'concrete', 'plasterR', 'plasterB', 'plasterY'][(K.rnd() * 6) | 0];
          if (q < 0.42) K.house({ x, z, w: 10.6, d: 10.2, mat, floors: 1, ruin: 0.85, doors: 'nsew', furnish: false });
          else if (q < 0.7) K.house({ x, z, w: 10.6, d: 10.2, mat, floors: 2, roof: 'terrace', doors: 'nsew' });
          else if (q < 0.86) K.house({ x, z, w: 10.6, d: 10.2, mat, floors: 1, roof: 'gable', doors: 'nsew' });
          else K.house({ x, z, w: 10.6, d: 10.2, mat, floors: 3, roof: 'terrace', doors: 'nsew' });
        }
      }
      // monumento de la plaza
      const py = K.pad(0, -4, 11, 11);
      if (K.building) {
        K.cyl('concrete', 0, py - 0.3, -4, 5, 5, 0.75, 8, { nav: false }); K.cyl('concrete', 0, py + 0.4, -4, 2.3, 1.8, 2.6, 8); K.cyl('dark', 0, py + 3, -4, 0.9, 0.7, 2.2, 8, { nav: false });
        K.cyl('green', 0, py + 5.2, -4, 0.5, 0.35, 1.9, 8, { nav: false }); K.geo('green', new THREE.SphereGeometry(0.33, 10, 8), new THREE.Matrix4().makeTranslation(0, py + 7.3, -4), { collide: false });
        for (const [x, z, a] of [[-7, -4, 1.57], [7, -4, 1.57], [0, 4, 0], [0, -12, 0]]) K.sandbags(x, z, 4.6, a);
      }
      K.house({ x: -84, z: -64, w: 14, d: 11, mat: 'corrB', trim: 'black', roof: 'gable', h: 4.4, doors: 'nsew' });
      K.house({ x: 76, z: 62, w: 13, d: 10, mat: 'plasterY', floors: 2, roof: 'terrace', doors: 'nsew' });
      for (const [x, z, a, m, l] of [[-62, -66, 0.1, 'corrR', 0], [-62, -63, 0.1, 'corrG', 0], [-62, -64.4, 0.1, 'corrB', 1], [-74, -46, 1.5, 'corrR', 0], [54, 62, 0.4, 'corrB', 0], [60, 46, 1.4, 'corrR', 0]]) K.container(x, z, a, m, l);
      K.base('oeste', -144, -14, -Math.PI / 2); K.base('este', 144, -14, Math.PI / 2);
      for (const x of [-68, -34, 34, 68]) for (const z of [-84, -30, 20]) K.lamp(x + 4.6, z, Math.PI);
      for (const [x, z, a, u] of [[-34, -12, 1.5], [34, 6, 0.2], [2, 44, 1.6], [-4, -56, 1.4], [68, 14, 0.4], [-68, 6, 2.6, 'nave'], [30, -72, 0.1], [-36, 62, 1]]) K.wreck(x, z, a, u);
      for (const [x, z, a, n] of [[-34, 30, 0, 2], [34, -36, 0, 2], [0, 26, 0, 2], [0, -34, 0, 2], [-68, -20, 0, 2], [68, 26, 0, 2], [-102, 14, 0, 2], [102, 10, 0, 2]]) K.jersey(x + 1, z, a, n);
      for (const [x, z] of [[-31, 0], [37, -10], [-3, 60], [-65, 30], [65, -20]]) K.hedgehog(x, z);
      for (const [x, z, a] of [[-62, 48, 0], [-54, 64, 1.4], [-66, -46, 0], [58, 40, 0.1], [84, -46, 0]]) K.sandbags(x, z, 5, a);
      K.scatter(40, 165, (x, z, y) => y > 1.4 && Math.abs(((x + 17 + 340) % 34) - 17) > 5 && !nearFlag(this, x, z, 12), (x, z) => K.tree(x, z, K.r(0.6, 1.1)));
      K.scatter(46, 168, (x, z) => Math.abs(((x + 340 + 17) % 34) - 17) > 6, (x, z) => K.rock(x, z, K.r(0.3, 1)));
    },
  },
  ...TERRENOS,
  FORTALEZA,
];
