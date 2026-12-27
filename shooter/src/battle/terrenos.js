import * as THREE from 'three';
import { smooth, clamp01, lerp } from './noise.js';
import { bombeo, tanque, cano, solar, tapia, adobe, caravasar, torreAgua, puesto, puente, choza, piramide, ruinas, canoa, silo, via, vagon, rollo, cerco, tension, grua, pila, carguero, borde, torreLuz } from './obras.js';

/**
 * Los terrenos del resto del mundo: desierto, selva, estepa y puerto. No llevan nombres de lugar porque cada uno
 * sirve para muchos territorios. Mismo formato que los mapas de Magallanes (ver maps.js).
 */
const C = (h) => new THREE.Color(h);
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
export function nearFlag(map, x, z, r) { return map.flags.some((f) => Math.hypot(f.x - x, f.z - z) < r); }
export function nearPath(map, x, z, r) {
  for (const [ax, az, bx, bz] of map.paths) {
    const dx = bx - ax, dz = bz - az;
    const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true;
  }
  return false;
}
const PI2 = Math.PI / 2;
/** Suelo parejo en las bases: los edificios de adentro nivelan cada uno a su altura y no pueden quedar en escalones. */
const enBase = (x, z, h, bx, bz, y) => lerp(y, h, smooth(25, 52, Math.hypot(Math.abs(x) - bx, z - bz)));

/** Eje del río de la selva y cuánto se aleja un punto de él. */
const rio = (z) => 13 * Math.sin(z * 0.021 + 0.4) + 6 * Math.sin(z * 0.047) - 5.06;
const VADO = 86, PUENTE_N = -92;

export const TERRENOS = [
  {
    id: 'desierto', name: 'Desierto', blurb: 'Dunas, un caravasar en el cruce y pozos que siguen bombeando. Hay poco donde taparse: mandan el tanque y el largo alcance.',
    seed: 3107, compBase: 0.92, bioRate: 0.85, half: 205, sea: 1.6, agua: { color: 0x1b3a34, calma: true }, hour: 16.6, suelo: 'sand', sombraRoca: 1.5, tanques: true, sol: { latitudeDeg: 24, dayOfYear: 60 },
    luz: { groundFill: 0.13, bounceFill: 0.17, skyFill: 0.85 }, weather: { cloudCoverage: 0.12, cloudDensity: 1.4, turbidity: 2.6, fogDensity: 1.5 },
    particles: 'polvo', wind: 1.1, mini: [196, 172, 126],
    palette: { a: C(0xaf9f80), b: C(0xa29071), dirt: C(0x93816a), rock: C(0x7d6b5a), beach: C(0x62633f), path: C(0x958672), snow: C(0xe6ebef) },
    pasto: { dens: 0.16, a: C(0xb8a268), b: C(0x7d7342) },
    flora: { arboles: [['acacia', 0.8], ['seca', 1]], matas: 230, mata: [0.14, 0.24, 0.24, 0.12], caidos: false },
    paths: [[-180, 0, -92, 44, 5], [-92, 44, 0, -6, 5], [0, -6, 84, 40, 5], [84, 40, 180, 0, 5], [-180, 0, -80, -66, 4], [-80, -66, 0, -6, 4], [0, -6, 86, -62, 4], [86, -62, 180, 0, 4]],
    height(x, z, N) {
      // dunas: lomo afilado, suben despacio del lado del viento y caen de golpe del otro
      const u = x * 0.021 + z * 0.009 + N.fbm(x * 0.006, z * 0.006, 3) * 2.4, f = u - Math.floor(u), duna = f < 0.72 ? smooth(0, 0.72, f) : 1 - smooth(0.72, 1, f);
      const llano = Math.max(gauss(x, z, 0, -6, 62), gauss(x, z, -92, 48, 40), gauss(x, z, -80, -70, 40), gauss(x, z, 88, -66, 46), gauss(x, z, 84, 52, 46));
      let h = 6 + N.fbm(x * 0.009, z * 0.009, 3) * 8 + duna * 6.2 * (1 - llano * 0.9) * (0.55 + 0.9 * clamp01(N.fbm(x * 0.007 + 5, z * 0.007, 2) + 0.4));
      // mesetas de roca en los bordes
      const m = N.fbm(x * 0.0062 + 11, z * 0.0062, 3) + smooth(120, 260, Math.hypot(x * 0.8, z)) * 0.34 - llano * 0.6; h += 17 * smooth(0.27, 0.335, m) + 13 * smooth(0.42, 0.47, m);
      h += N.ridge(x * 0.0026 + 3, z * 0.0026) * 210 * smooth(330, 900, Math.hypot(x, z));
      const o = Math.hypot((x - 92) / 1.25, z - 66); h = lerp(-0.4, h, smooth(5, 25, o)); if (o > 17) h = Math.max(h, 2.6);
      return enBase(x, z, h, 180, 0, 7);
    },
    bases: { oeste: { x: -180, z: 0, yaw: -PI2 }, este: { x: 180, z: 0, yaw: PI2 } },
    flags: [
      { id: 'A', name: 'Pozos', x: -92, z: 46 }, { id: 'B', name: 'Vivero', x: -80, z: -70, kind: 'vivero' }, { id: 'C', name: 'Caravasar', x: 0, z: -13 },
      { id: 'D', name: 'Datacenter', x: 86, z: -66, kind: 'datacenter' }, { id: 'E', name: 'Oasis', x: 70, z: 46 },
    ],
    build(K) {
      caravasar(K, 0, -6, 0, 32); K.vivero(-80, -70, 0.25); K.datacenter(86, -66, -0.12);
      // pueblo de adobe pegado al caravasar y alrededor del oasis
      for (const [x, z, w, d, a, o] of [[-30, 14, 10, 8, 0.1, { floors: 2 }], [-17, 32, 8, 7, -0.15], [4, 38, 11, 8, 0.05], [24, 27, 8, 8, 0.2, { floors: 2 }], [34, 6, 9, 7, -0.1, { ruin: 0.8, furnish: false }], [-36, -10, 8, 7, 0, { ruin: 0.85, furnish: false }], [-20, -42, 10, 8, 0.12], [10, -44, 8, 7, -0.1, { floors: 2 }], [30, -34, 9, 8, 0.15], [56, 60, 9, 7, 0.4], [70, 30, 8, 7, -0.2, { floors: 2 }], [104, 38, 9, 8, 0.1], [118, 60, 8, 7, 0.5, { ruin: 0.8, furnish: false }]]) adobe(K, x, z, w, d, a, o);
      // pozos: bombas, tanques y cañería
      [[-108, 60, 0.4, 0], [-84, 70, 2.6, 1.7], [-118, 34, 1.2, 3.1], [-70, 38, -0.5, 4.4], [-104, 84, 0.1, 5.2]].forEach((b) => bombeo(K, ...b));
      tanque(K, -128, 58, 5.2, 6.4, 'white', 'red'); tanque(K, -130, 74, 4.2, 5.4, 'white', 'red'); torreAgua(K, 46, -14, 9); torreAgua(K, -52, 70, 8);
      K.house({ x: -100, z: 28, w: 11, d: 7, yaw: 0.1, mat: 'corr', trim: 'rust', roof: 'gable', h: 3.8, doors: 'nsew' });
      K.base('oeste', -180, 0, -PI2); K.base('este', 180, 0, PI2);
      cano(K, -124, 52, -112, 40); cano(K, -112, 40, -78, 30); cano(K, -78, 30, -52, 22); cano(K, -112, 40, -122, 8);
      solar(K, 78, -106, 4, 6, 0.1); solar(K, 132, -78, 4, 3, 0.1);
      for (const [x, z, l, a] of [[-24, 22, 9, 1.6], [-8, 24, 10, 0.1], [14, 22, 8, 0.05], [22, 40, 9, 1.4], [-30, -28, 11, 0.1], [22, -24, 9, 1.5], [44, 22, 12, 0.3], [-44, 6, 10, 1.5], [60, 72, 10, 0.4], [98, 28, 9, 0], [-4, -54, 14, 0.05], [50, 44, 8, 1.2]]) tapia(K, x, z, l, a);
      for (const [x, z, a, c] of [[-10, 14.5, 0, 'plasterR'], [-4, 15, 0.1, 'plasterB'], [9, 14.5, -0.1, 'plasterY'], [-14, -28, 3.1, 'plasterY'], [8, -28.5, 3.2, 'plasterR'], [66, 38, 0.5, 'plasterB']]) puesto(K, x, z, a, c);
      for (const [x, z, a, u] of [[-52, -20, 0.6], [48, 14, 2.2], [-40, 52, 1.3], [54, -46, 0.3], [120, 14, 1.1, 'nave']]) K.wreck(x, z, a, u);
      for (const [x, z, a, n] of [[-34, 2, 1.5, 2], [38, -10, 1.6, 2], [-128, -18, 1.4, 2], [128, 18, 1.7, 2]]) K.jersey(x, z, a, n);
      for (const [x, z, a] of [[-86, 36, 0.2], [-98, 54, 1.3], [-68, -58, 0.9], [-92, -56, -0.3], [70, -54, 0.2], [98, -52, -0.3], [60, 40, 1.1], [78, 38, 0], [-20, -8, 1.57], [20, -4, 1.57], [0, 14, 0]]) K.sandbags(x, z, 5.4, a);
      for (const [x, z] of [[-26, -18], [26, 12], [-58, 30], [58, -28], [-60, -46]]) K.hedgehog(x, z);
      for (const [x, z] of [[-12, 4], [11, -15], [-90, 40], [-70, -76], [74, 52], [100, -60]]) K.crates(x, z, 4);
      for (let i = 0; i < 54; i++) { const a = K.rnd() * 6.283, r = 17 + Math.pow(K.rnd(), 1.4) * 20, x = 92 + Math.cos(a) * r * 1.25, z = 66 + Math.sin(a) * r, q = K.r(0.75, 1.2); if (K.building && K.t.height(x, z) > 2 && !K.taken(x, z, 1.4) && !nearFlag(this, x, z, 6)) K.tree(x, z, q, 'palmera'); }
      for (const [x, z] of [[-26, 24], [-6, 30], [15, 32], [30, 18], [-30, -36], [2, -50], [22, -44], [-12, 48], [-40, 22], [40, 34]]) if (!K.taken(x, z, 0.6)) K.tree(x, z, K.r(0.8, 1.1), 'palmera');
      K.scatter(46, 222, (x, z, y) => y > 3 && y < 26 && !nearPath(this, x, z, 7) && !nearFlag(this, x, z, 14), (x, z) => K.tree(x, z, K.r(0.7, 1.25)));
      K.scatter(130, 202, (x, z, y) => y > 3 && !nearPath(this, x, z, 6) && !nearFlag(this, x, z, 9), (x, z) => K.rock(x, z, K.r(0.35, 1) < 0.9 ? K.r(0.35, 1.5) : K.r(2, 3.6)));
    },
  },
  {
    id: 'selva', name: 'Selva', blurb: 'Un río marrón, dos puentes y un vado. El follaje te esconde si te agachás, y también al que te espera.',
    seed: 4409, compBase: 0.9, half: 185, sea: 0, agua: { color: 0x2b2a18, calma: true }, hour: 9.4, ve: 0.8, sombraRoca: 1.6, sol: { latitudeDeg: -4, dayOfYear: 80 }, luci: true,
    luz: { groundFill: 0.1, bounceFill: 0.12, skyFill: 0.95 }, weather: { cloudCoverage: 0.5, cloudDensity: 1.8, turbidity: 2.4, fogDensity: 4.2 },
    particles: null, wind: 0.45, mini: [104, 132, 84],
    palette: { a: C(0x4a5230), b: C(0x343f24), dirt: C(0x4a3a28), rock: C(0x5b5e50), beach: C(0x6a5338), path: C(0x6b5135), snow: C(0xe6ebef) },
    pasto: { dens: 1, alto: 1.25, ancho: 1.7, a: C(0x6f7f36), b: C(0x35491f) },
    flora: {
      arboles: [['ceiba', 0.62], ['palmera', 0.84], ['alta', 1]], matas: 260, mata: [0.25, 0.42, 0.11, 0.08], caidos: true,
      plantas: [['helecho', 2400, 1.3, [0.26, 0.42, 0.11, 0.08], -0.2], ['platano', 950, 1.25, [0.25, 0.42, 0.14, 0.09], -0.04]],
    },
    paths: [[-162, 0, -84, 54, 4], [-84, 54, -30, 4, 4], [-30, 0, 30, 0, 5], [30, 2, 84, 52, 4], [84, 52, 162, 0, 4], [-162, 0, -84, -62, 4], [-84, -62, -28, PUENTE_N, 4], [22, PUENTE_N, 84, -58, 4], [84, -58, 162, 0, 4], [-84, 54, -20, VADO, 3.5], [30, VADO, 84, 52, 3.5], [-84, -62, -30, 0, 3], [30, 0, 84, -58, 3]],
    height(x, z, N) {
      const d = Math.abs(x - rio(z)), ancho = 15 + N.fbm(z * 0.03, 7, 2) * 4;
      let h = 3.4 + N.fbm(x * 0.013, z * 0.013, 4) * 13 + N.fbm(x * 0.05, z * 0.05, 3) * 1.6; h = Math.max(h, 1.7 + N.fbm(x * 0.04, z * 0.04, 2));
      h = lerp(2.3, h, smooth(24, 60, d)); h = lerp(-3.4, h, smooth(ancho - 8, ancho + 7, d));
      const v = gauss(0, z, 0, VADO, 9); if (d < ancho + 9) h = Math.max(h, lerp(-9, -0.42, smooth(0.18, 0.8, v)));
      const b = Math.hypot(x, z * 1.05); h += smooth(175, 300, b) * 34 * (0.5 + clamp01(N.fbm(x * 0.007, z * 0.007 + 3, 3) + 0.45)) * smooth(20, 70, d);
      h += N.ridge(x * 0.0031 + 2, z * 0.0031 + 5) * 230 * smooth(380, 900, b) * smooth(40, 240, d);
      return enBase(x, z, h, 160, 0, 4.5);
    },
    bases: { oeste: { x: -160, z: 0, yaw: -PI2 }, este: { x: 160, z: 0, yaw: PI2 } },
    flags: [
      { id: 'A', name: 'Aldea', x: -84, z: 58 }, { id: 'B', name: 'Vivero', x: -84, z: -66, kind: 'vivero' }, { id: 'C', name: 'Puente viejo', x: 0, z: 0 },
      { id: 'D', name: 'Pirámide', x: 86, z: -44 }, { id: 'E', name: 'Datacenter', x: 86, z: 58, kind: 'datacenter' },
    ],
    build(K) {
      puente(K, 0, -25, 25, 2.9, { ancho: 11, mat: 'piedra', arcos: true }); puente(K, PUENTE_N, rio(PUENTE_N) - 24, rio(PUENTE_N) + 24, 2.8, { ancho: 8 });
      K.vivero(-84, -66, -0.3); K.datacenter(88, 62, 0.2); piramide(K, 92, -72, 0.12, 27, 5);
      for (const [x, z, w, d, a] of [[-98, 50, 8, 6, 0.3], [-72, 48, 7, 6, -0.4], [-96, 72, 8, 6.4, 0.1], [-74, 72, 7.4, 6, 0.6], [-110, 62, 7, 5.6, 1.4], [-58, 62, 7, 6, 1.2], [-84, 86, 8, 6, 0], [-34, 26, 7, 6, 0.2], [36, -22, 7.4, 6, -0.3], [-30, 98, 7, 5.6, 0.3], [44, 96, 7, 6, -0.5], [48, -100, 7.4, 6, 0.4]]) choza(K, x, z, w, d, a);
      K.house({ x: 62, z: 44, w: 9, d: 7, yaw: 0.2, mat: 'concrete', roof: 'terrace', doors: 'nsew' }); K.house({ x: -106, z: -52, w: 10, d: 7.4, yaw: 0.5, mat: 'corr', trim: 'rust', roof: 'gable', doors: 'nsew' }); torreAgua(K, -62, -86, 8);
      K.base('oeste', -160, 0, -PI2); K.base('este', 160, 0, PI2);
      ruinas(K, 64, -52, 0.12, 5); ruinas(K, 104, -36, 1.6, 4); ruinas(K, 34, 24, 0.5, 4); ruinas(K, -40, -20, 1.2, 3); K.mast(108, 74, 20);
      for (const [x, z, a] of [[-24, 66, 1.4], [22, 70, 1.8], [-27, -60, 1.2], [18, 44, 2]]) canoa(K, x + rio(z) * 0.4, z, a);
      for (const [x, z, a, u] of [[-52, 22, 0.5], [54, 20, 2.3], [-46, -78, 1.1, 'nave'], [52, -78, 0.4]]) K.wreck(x, z, a, u);
      for (const [x, z, a] of [[-29, 7, 1.57], [-29, -7, 1.57], [29, 7, 1.57], [29, -7, 1.57], [-90, 46, 0.2], [-70, 60, 1.4], [-72, -56, 0.8], [-98, -78, 0.2], [72, -48, 1.3], [94, -52, 0.1], [72, 50, 0.9], [104, 52, -0.4]]) K.sandbags(x, z, 5.4, a);
      for (const [x, z] of [[-36, 12], [37, -10], [-40, 84], [42, 80], [32, -84], [-34, -98]]) K.hedgehog(x, z);
      for (const [x, z] of [[-88, 62], [-80, -76], [80, -40], [78, 50], [-34, -8], [35, 8]]) K.crates(x, z, 4);
      for (const [x, z, a, m] of [[-68, -62, 0.4, 'corrG'], [66, 70, 1.3, 'corrG'], [100, 44, 0.2, 'corrR']]) K.container(x, z, a, m);
      const claro = (x, z, y, r) => y > 0.9 && Math.abs(x - rio(z)) > 15 && !nearPath(this, x, z, r) && !nearFlag(this, x, z, 13);
      K.scatter(680, 184, (x, z, y) => claro(x, z, y, 5) && K.t.noise.fbm(x * 0.018 + 6, z * 0.018, 3) > -0.2, (x, z) => { const s = K.r(0.8, 1.5), q = K.rnd(); K.tree(x, z, s, q < 0.6 ? 'ceiba' : q < 0.84 ? 'palmera' : 'alta'); });
      if (K.building) for (let i = 0; i < 420; i++) { const a = K.rnd() * 6.283, r = K.r(1.01, 1.24), q = K.r(1, 1.7), m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = (Math.cos(a) / m) * 185 * r, z = (Math.sin(a) / m) * 185 * r; if (Math.abs(x - rio(z)) > 18) K.tree(x, z, q); }
      K.scatter(80, 182, (x, z, y) => y > -0.6 && !nearPath(this, x, z, 5), (x, z) => K.rock(x, z, K.r(0.35, 1.7)));
    },
  },
  {
    id: 'estepa', name: 'Estepa', blurb: 'Llanura sin fin, trigo maduro y un tren parado que parte el mapa en dos. El trigo tapa la vista, no las balas.',
    seed: 5023, compBase: 0.92, half: 210, sea: null, hour: 17.4, tanques: true, sombraRoca: 1.6, sol: { latitudeDeg: 48, dayOfYear: 190 },
    luz: { groundFill: 0.1, bounceFill: 0.13, skyFill: 0.9 }, weather: { cloudCoverage: 0.38, cloudDensity: 1.7, turbidity: 1.8, fogDensity: 1 },
    particles: null, wind: 1.5, mini: [170, 158, 104],
    palette: { a: C(0x93875a), b: C(0x7a7648), dirt: C(0x5c4a34), rock: C(0x6d6a62), beach: C(0x6d6a62), path: C(0x6f5c43), snow: C(0xe6ebef), cultivo: C(0xa88d48) },
    pasto: { dens: 1.15, alto: 1.45, ancho: 1.2, a: C(0xb4a25a), b: C(0x6f7038) },
    cultivos: [{ x: -52, z: 34, hx: 21, hz: 15, yaw: 0.12 }, { x: 46, z: 30, hx: 18, hz: 17, yaw: -0.1 }, { x: -44, z: -58, hx: 17, hz: 14, yaw: 0.05 }, { x: 48, z: -52, hx: 16, hz: 15, yaw: 0.2 }, { x: -132, z: 52, hx: 16, hz: 14, yaw: 0 }, { x: 130, z: -40, hx: 16, hz: 14, yaw: 0.1 }],
    flora: { arboles: [['alamo', 0.7], ['alta', 0.92], ['seca', 1]], matas: 300, mata: [0.17, 0.3, 0.2, 0.1] },
    paths: [[-186, 0, -94, 66, 5], [-94, 66, -14, 6, 5], [14, -2, 94, 62, 5], [94, 62, 186, 0, 5], [-186, 0, -80, -74, 4], [-80, -74, -14, 2, 4], [14, 0, 86, -78, 4], [86, -78, 186, 0, 4], [-14, 2, 14, 2, 6]],
    height(x, z, N) {
      let h = 6 + N.fbm(x * 0.0065, z * 0.0065, 3) * 15 + N.fbm(x * 0.03, z * 0.03, 3) * 1.5;
      h = lerp(5.4, h, smooth(10, 46, Math.abs(x)));                                   // la vía corre por una franja pareja
      h += 11 * gauss(x, z, 88, -84, 24) + 7 * gauss(x, z, -120, -120, 30) + 6 * gauss(x, z, 130, 110, 34);   // kurganes
      const b = Math.hypot(x, z); h += N.fbm(x * 0.0022, z * 0.0022, 3) * 60 * smooth(240, 700, b) + N.ridge(x * 0.0023, z * 0.0023 + 4) * 120 * smooth(780, 1080, b);
      return enBase(x, z, h, 184, 0, 6.5);
    },
    bases: { oeste: { x: -184, z: 0, yaw: -PI2 }, este: { x: 184, z: 0, yaw: PI2 } },
    flags: [
      { id: 'A', name: 'Granja', x: -94, z: 62 }, { id: 'B', name: 'Vivero', x: -82, z: -76, kind: 'vivero' }, { id: 'C', name: 'Estación', x: 0, z: 2 },
      { id: 'D', name: 'Kurgán', x: 86, z: -80 }, { id: 'E', name: 'Datacenter', x: 92, z: 60, kind: 'datacenter' },
    ],
    build(K) {
      K.vivero(-82, -76, 0.3); K.datacenter(94, 62, -0.2);
      // granja: silos, galpones y casas de madera
      [[-116, 78], [-107.5, 80], [-99, 82]].forEach(([x, z], i) => silo(K, x, z, 3.5, 12 + i, i === 1 ? 'corr' : 'white')); silo(K, 26, -30, 4, 15, 'white'); silo(K, 35, -31, 4, 15, 'white');
      K.house({ x: -108, z: 60, w: 16, d: 10, yaw: 0.05, mat: 'corrR', trim: 'black', roof: 'gable', h: 4.6, doors: 'nsew' }); K.house({ x: -80, z: 74, w: 12, d: 9, yaw: 0.2, mat: 'plank', trim: 'wood', roof: 'gable', h: 4, doors: 'nsew' });
      K.house({ x: -82, z: 50, w: 9, d: 7, yaw: -0.1, mat: 'plasterB', roof: 'gable', doors: 'nsew' }); K.house({ x: -104, z: 42, w: 8, d: 7, yaw: 0.1, mat: 'plasterY', roof: 'gable', doors: 'nsew' }); torreAgua(K, -70, 60, 10);
      // estación: andenes a los dos lados de la vía
      K.house({ x: -15.5, z: 20, w: 8, d: 14, yaw: 0, mat: 'brick', floors: 2, roof: 'gable', doors: 'nsew' }); K.house({ x: 16, z: -14, w: 9, d: 13, yaw: 0, mat: 'corr', trim: 'rust', roof: 'gable', h: 4.4, doors: 'nsew' }); K.house({ x: 15, z: 26, w: 7, d: 7, yaw: 0, mat: 'plasterY', roof: 'gable', doors: 'nsew' }); torreAgua(K, -14, -20, 9, 'rust');
      for (const [x, z] of [[-5.5, 20], [6.5, -14]]) { K.pad(x, z, 1.8, 11, 0, null, 3); }
      K.base('oeste', -184, 0, -PI2); K.base('este', 184, 0, PI2);
      via(K, 0.4, -254, 0.4, 254); via(K, 4.6, -120, 4.6, 130);
      if (K.building) for (const [x, z] of [[-3.2, 22], [8, -16]]) K.box('concrete', x, K.y(x, z) - 0.4, z, 2.6, 0.95, 18, 0, { nav: false });
      // el tren: cortado en tramos para poder cruzar
      for (const [x, z, t, m] of [[0.4, -44, 'caja', 'corrR'], [0.4, -57, 'tolva', 'corrB'], [0.4, -70, 'cisterna', 'zinc'], [0.4, -96, 'caja', 'corrG'], [0.4, -109, 'plano', 'dark'], [0.4, 47, 'cisterna', 'black'], [0.4, 60, 'caja', 'corrB'], [0.4, 86, 'tolva', 'corrR'], [0.4, 99, 'caja', 'corrR'], [4.6, -24, 'caja', 'corrG'], [4.6, 26, 'plano', 'dark'], [4.6, 73, 'caja', 'corr'], [4.6, -84, 'tolva', 'corrG'], [0.4, 140, 'caja', 'corrG'], [0.4, 153, 'cisterna', 'zinc'], [0.4, -140, 'caja', 'corrB'], [0.4, -153, 'tolva', 'corrR']]) vagon(K, x, z, PI2, t, m);
      // kurgán: monolitos y una repetidora en la cima
      K.mast(94, -92, 22); if (K.building) for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, x = 86 + Math.cos(a) * 13, z = -80 + Math.sin(a) * 13; K.box('rock', x, K.y(x, z) - 0.6, z, 1.1, 2 + (i % 3) * 0.7, 0.8, a, { rx: 0.08 * ((i % 3) - 1) }); }
      tension(K, [[-150, -150], [-62, -138], [40, -128], [140, -122]]); [[-60, 150, 0.4], [30, 165, 1.6], [120, 158, 2.6], [165, 90, 0.9]].forEach(([x, z, p]) => K.turbine(x, z, 38, p));
      for (const [a, b, c, d] of [[-150, 34, -112, 34], [-74, 88, -40, 92], [70, 12, 70, 50], [30, 52, 64, 52], [-64, -40, -28, -40], [110, 30, 150, 34]]) cerco(K, a, b, c, d);
      for (const [x, z, a] of [[-30, 22, 0.2], [-34, 58, 1], [-68, 18, 0.4], [-76, 30, 1.8], [28, 52, 0.5], [66, 20, 0.2], [70, 38, 1.2], [24, 10, 0.8], [-28, -40, 0], [-22, -66, 0.9], [-62, -52, 1.4], [66, -40, 0.3], [30, -58, 1.1], [60, -72, 0.4], [-112, 48, 0.7], [112, -30, 0], [-58, -4, 0.3], [56, 2, 1.2], [-118, 12, 0.6], [120, 10, 1.4]]) rollo(K, x, z, a);
      for (const [x, z, a, u] of [[-40, 6, 0.4], [38, -6, 2], [-62, 84, 1.2], [70, -20, 0.6, 'nave'], [-116, -30, 0.2]]) K.wreck(x, z, a, u);
      for (const [x, z, a] of [[-10, 8, 1.57], [11, 6, 1.57], [-9, -8, 1.57], [-88, 50, 0], [-84, 68, 1.3], [-70, -66, 0.8], [-94, -64, 0], [78, -70, 0.6], [94, -72, -0.4], [78, 50, 0.3], [106, 50, 0]]) K.sandbags(x, z, 5.4, a);
      for (const [x, z, a, n] of [[-22, 6, 1.57, 2], [24, -4, 1.57, 2], [-130, 24, 1.3, 2], [132, 26, 1.8, 2]]) K.jersey(x, z, a, n);
      for (const [x, z] of [[-26, -8], [28, 14], [-56, -22], [60, -8]]) K.hedgehog(x, z);
      for (const [x, z] of [[-90, 68], [-8, -10], [10, 12], [-74, -84], [80, -88], [84, 50]]) K.crates(x, z, 4);
      // alamedas junto a los caminos
      for (const [ax, az, bx, bz] of [[-160, 26, -112, 58], [-74, 58, -34, 28], [34, 20, 72, 50], [116, 54, 160, 24], [-158, -26, -104, -62], [110, -66, 158, -28]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 6.5), nx = -(bz - az) / L, nz = (bx - ax) / L; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = ax + ((bx - ax) * i) / n + nx * s * 7, z = az + ((bz - az) * i) / n + nz * s * 7, q = K.rnd(); if (q > 0.14 && !K.taken(x, z, 2) && !nearFlag(this, x, z, 9)) K.tree(x, z, 0.8 + q * 0.4, 'alamo'); } }
      K.scatter(90, 222, (x, z) => Math.abs(x) > 14 && K.t.noise.fbm(x * 0.013 + 9, z * 0.013, 3) > 0.12 && !nearPath(this, x, z, 8) && !nearFlag(this, x, z, 14) && !this.cultivos.some((c) => Math.abs(x - c.x) < c.hx + 3 && Math.abs(z - c.z) < c.hz + 3), (x, z) => K.tree(x, z, K.r(0.7, 1.2)));
      K.scatter(48, 205, (x, z) => Math.abs(x) > 9 && !nearPath(this, x, z, 6), (x, z) => K.rock(x, z, K.r(0.35, 1.5)));
    },
  },
  {
    id: 'puerto', name: 'Puerto', blurb: 'Grúas, un carguero amarrado y calles entre contenedores. De cerca y a cada vuelta: infantería, granadas y cuidado con los techos.',
    seed: 6011, compBase: 0.92, bioRate: 0.85, half: 180, sea: 0, agua: { color: 0x0e2b2e }, hour: 7.6, duro: true, sol: { latitudeDeg: 14, dayOfYear: 90 },
    luz: { groundFill: 0.1, bounceFill: 0.13, skyFill: 0.9 }, weather: { cloudCoverage: 0.44, cloudDensity: 1.6, turbidity: 2.5, fogDensity: 1.6 },
    particles: null, wind: 0.9, mini: [150, 150, 148],
    palette: { a: C(0x6c6c55), b: C(0x555c3f), dirt: C(0x5c5044), rock: C(0x66655f), beach: C(0x5c5a54), path: C(0x4a4a48), snow: C(0xe6ebef) },
    flora: { arboles: [['palmera', 0.75], ['alta', 1]], matas: 120, mata: [0.2, 0.32, 0.16, 0.08], caidos: false },
    paths: [[-168, 14, 168, 14, 100], [-150, -72, 150, -72, 34], [-128, -128, 128, -128, 5]],
    height(x, z, N) {
      let h = 3 + smooth(-84, -170, z) * (2 + N.fbm(x * 0.018, z * 0.018, 3) * 7);
      h = lerp(h, -8, smooth(62.6, 65.2, z)); h += 11.5 * smooth(238, 246, z) * (1 - smooth(252, 262, z)) * smooth(40, 60, Math.abs(x + 30));       // escollera
      h += N.ridge(x * 0.0036 + 6, z * 0.0036) * 170 * smooth(260, 720, -z) + 18 * smooth(170, 330, -z); h += N.ridge(x * 0.003 + 1, z * 0.003 + 8) * 200 * smooth(620, 950, z);
      h += smooth(190, 420, Math.abs(x)) * 30 * smooth(70, 10, z) * clamp01(N.fbm(x * 0.008, z * 0.008, 3) + 0.6);
      return h;
    },
    bases: { oeste: { x: -150, z: -18, yaw: -PI2 }, este: { x: 150, z: -18, yaw: PI2 } },
    flags: [
      { id: 'A', name: 'Combustible', x: -76, z: -66 }, { id: 'B', name: 'Terminal', x: -74, z: 26 }, { id: 'C', name: 'Muelle', x: 0, z: 26 },
      { id: 'D', name: 'Aduana', x: 76, z: 28 }, { id: 'E', name: 'Datacenter', x: 76, z: -66, kind: 'datacenter' },
    ],
    build(K) {
      K.datacenter(78, -68, 0);
      // depósitos y playa de tanques
      for (const [x, z, r, h] of [[-96, -84, 6, 7], [-80, -86, 6, 7], [-64, -86, 6, 7], [-98, -66, 5, 6], [-54, -66, 4.4, 6.5]]) tanque(K, x, z, r, h, 'white', 'red');
      K.house({ x: -28, z: -44, w: 24, d: 13, mat: 'corrB', trim: 'black', roof: 'gable', h: 5, doors: 'nsew' }); K.house({ x: 26, z: -44, w: 24, d: 13, mat: 'corrR', trim: 'black', roof: 'gable', h: 5, doors: 'nsew' }); K.house({ x: 0, z: -76, w: 20, d: 12, mat: 'brick', trim: 'dark', roof: 'gable', h: 4.8, doors: 'nsew' });
      K.house({ x: 80, z: 42, w: 14, d: 11, mat: 'plasterY', floors: 2, roof: 'terrace', doors: 'nsew' }); K.house({ x: 96, z: 24, w: 10, d: 9, mat: 'plaster', floors: 2, roof: 'terrace', doors: 'nsew' }); K.house({ x: 58, z: 40, w: 9, d: 8, mat: 'plasterB', roof: 'gable', doors: 'nsew' }); K.house({ x: 62, z: 12, w: 11, d: 8, mat: 'brick', floors: 2, roof: 'terrace', doors: 'nsew' });
      K.house({ x: -36, z: -104, w: 11, d: 9, mat: 'plasterR', floors: 2, roof: 'terrace', doors: 'nsew' }); K.house({ x: 34, z: -106, w: 11, d: 9, mat: 'plaster', floors: 3, roof: 'terrace', doors: 'nsew' }); K.house({ x: 6, z: -108, w: 10, d: 9, mat: 'concrete', floors: 2, ruin: 0.7, doors: 'nsew', furnish: false });
      K.house({ x: 0, z: 2, w: 8, d: 7, mat: 'concrete', trim: 'red', floors: 2, roof: 'terrace', doors: 'nsew' });
      K.base('oeste', -150, -18, -PI2); K.base('este', 150, -18, PI2);
      borde(K, -178, 178, 63.2, 3); carguero(K, 14, 73.6, 0, 0); grua(K, -44, 51, 0, 'grua', 'corrR'); grua(K, 10, 51, 0, 'grua2', 'corrB'); grua(K, -106, 51, 0, 'grua', 'corrG');
      // patio de contenedores: calles de 6 m
      for (const [x, z, h] of [[-104, 30, [3, 4, 2, 1]], [-92, 30, [4, 3, 3, 2]], [-104, 6, [2, 3, 3]], [-92, 6, [3, 4, 1]], [-62, 36, [2, 3, 1]], [-52, 30, [3, 3, 4, 2]], [-62, 8, [3, 4, 3]], [-50, 8, [1, 2, 3]], [-34, 28, [2, 3, 3, 1]], [-34, 6, [3, 2]], [-22, 30, [1, 3, 2]], [-104, -16, [2, 3]], [-88, -14, [3, 2, 1]], [-62, -14, [2, 1, 3]], [-40, -16, [1, 3]], [30, 30, [2, 3, 1]], [36, 8, [3, 2, 2]], [20, 6, [1, 2]], [44, -14, [2, 3, 1]], [66, -18, [3, 1, 2]], [90, -16, [2, 3, 3]], [110, 8, [2, 1]]]) pila(K, x, z, 0, h);
      for (const [x, z, a, m] of [[-16, 14, 0.3, 'corrR'], [16, 40, 1.4, 'corrG'], [-18, -18, 1.2, 'corr'], [22, -18, 0.2, 'corrB'], [-70, -40, 0.1, 'corrG'], [58, -48, 1.5, 'corrR'], [100, -46, 0.4, 'corrB'], [46, 50, 0.1, 'corrG']]) K.container(x, z, a, m);
      cano(K, -98, -58, -98, -40, 0.9, 0.3); cano(K, -54, -58, -54, -40, 0.9, 0.3); tapia(K, -40, -72, 20, PI2, 2.4, 'concrete'); tapia(K, -112, -74, 26, PI2, 2.4, 'concrete');
      for (const [x, z] of [[-78, 48], [30, 48], [-16, -28], [50, -30], [-78, -44], [112, -34]]) torreLuz(K, x, z);
      for (const [x, z, a, u] of [[-8, -30, 0.3], [46, 24, 1.5], [-76, -2, 1.7], [4, 44, 0.1], [104, -4, 0.7, 'nave']]) K.wreck(x, z, a, u);
      for (const [x, z, a, n] of [[-10, 20, 1.57, 2], [12, 18, 1.57, 2], [-56, -30, 0, 2], [56, -4, 0, 2], [0, -58, 0, 3], [-122, 10, 1.57, 2], [124, 14, 1.57, 2]]) K.jersey(x, z, a, n);
      for (const [x, z, a] of [[-6, 34, 0], [7, 30, 1.2], [-80, 16, 0], [-72, 36, 1.4], [-86, -58, 0.2], [-66, -58, 0], [70, 18, 0], [86, 32, 1.3], [62, -58, 0.1], [92, -54, 0]]) K.sandbags(x, z, 5, a);
      for (const [x, z] of [[-24, 48], [26, 20], [-46, -34], [44, 2], [16, -60]]) K.hedgehog(x, z);
      for (const [x, z] of [[4, 20], [-70, 32], [-80, 20], [70, 34], [-70, -72], [66, -56], [-10, -44], [40, -40]]) K.crates(x, z, 5);
      // la ciudad detrás: torres que solo se ven
      if (K.building) for (let i = 0; i < 34; i++) { const x = -330 + i * 20 + K.r(-7, 7), z = -K.r(215, 330), w = K.r(12, 22), h = K.r(16, 62), y = K.t.raw(x, z) - 6, m = ['concrete', 'dark', 'plaster', 'plasterB', 'techo'][(K.rnd() * 5) | 0], O = { nav: false, collide: false }; K.box(m, x, y, z, w, h, w * 0.8, K.r(-0.2, 0.2), O); if (K.rnd() < 0.5) K.box(m, x, y + h, z, w * 0.55, h * 0.24, w * 0.45, 0, O); }
      for (let i = 0; i < 20; i++) { const x = -114 + i * 12, z = i % 2 ? -124 : -133; if (!K.taken(x, z, 1.5)) K.tree(x, z, K.r(0.8, 1.1), 'palmera'); }
      K.scatter(46, 176, (x, z, y) => z < -92 && y > 2 && !nearPath(this, x, z, 6), (x, z) => K.tree(x, z, K.r(0.7, 1.1)));
      K.scatter(26, 176, (x, z) => z < -92 && !nearPath(this, x, z, 5), (x, z) => K.rock(x, z, K.r(0.3, 1.1)));
    },
  },
];
