import * as THREE from 'three';
import { mat4 } from './kit.js';
import { FACCIONES, deLado } from '../facciones/index.js';

/**
 * Aeródromos: una pista por bando en todos los mapas abiertos y en las capitales. Los aviones salen de la cabecera, que es la punta más
 * cercana a la base, y vuelven a aterrizar en sentido contrario: así terminan solos otra vez en la cabecera, listos para salir.
 *
 * Los lugares se eligieron midiendo el mapa armado: terreno parejo, nada en el camino, lejos de los puntos y con la salida libre.
 * [x, z, rumbo de despegue, largo]
 */
const PI = Math.PI, M = PI / 2;
const LUGAR = {
  estrecho: [[-184, -85, 0, 84], [195, -77, 0, 84]], paso: [[-152, -31, -M, 66], [160, -42, M, 66]], punta: [[-139, -90, 0, 84], [141, -90, 0, 84]],
  desierto: [[-175, 77, PI, 84], [180, 80, PI, 84]], selva: [[-134, -64, 0, 72], [127, -43, 0, 84]], estepa: [[-176, -79, 0, 84], [160, -64, 0, 84]], puerto: [[-127, -85, 0, 84], [132, -91, 0, 84]],
  cap_EFE: [[-126, 56, PI, 66], [146, -65, PI, 66]], cap_NAS: [[-135, -64, 0, 66], [113, 139, PI, 66]], cap_FCU: [[-132.5, -66, 0, 66], [116, 143, PI, 66]], cap_HSN: [[-135, 44, -M, 66], [138, -80, -M, 66]],
  cap_ZJP: [[-132, 62, PI, 66], [128, 86, M, 66]], cap_SHD: [[-132, 62, PI, 66], [158, 67, 0, 66]], cap_APF: [[-132, 62, PI, 66], [125, -170, M, 66]], cap_NRE: [[-132, 62, PI, 66], [149, 62, 0, 66]],
  cap_LAX: [[-135, -71, 0, 66], [122, 170, M, 66]],
  cap_ASC: [[-135, -67, 0, 66], [131, 75, M, 66]], cap_ZAL: [[-132, 62, PI, 66], [129, -170, M, 66]],
};
/** De qué está hecha: asfalto, o lo que se consiga en el lugar. */
const PISO = { selva: 'corrG', desierto: 'concrete', paso: 'dark', estepa: 'dark' };
const ANCHO = 13, ALTO = 0.12;

const enCaja = (R, x, z, m) => { const dx = x - R.x, dz = z - R.z; return Math.abs(dx * R.c - dz * R.s) < R.hx + m && Math.abs(dx * R.s + dz * R.c) < R.hz + m; };

/** Primera pasada: aplana el terreno de las dos pistas. Va después del mapa, así manda sobre lo que haya abajo. */
export function reservarPistas(map, terrain) {
  const L = LUGAR[map.id]; if (!L || map.interior) return null;
  const R = {};
  ['oeste', 'este'].forEach((lado, i) => {
    const [x, z, yaw, largo] = L[i], c = Math.cos(yaw), s = Math.sin(yaw), hx = (map.capital ? 12 : ANCHO) / 2, hz = largo / 2, hs = [];
    for (let k = 0; k <= 10; k++) for (const a of [-hx, 0, hx]) { const b = -hz + k * hz / 5; hs.push(terrain.shaped(x + a * c + b * s, z - a * s + b * c)); }
    hs.sort((a, b) => a - b); const y = Math.max(hs[hs.length >> 1], (map.sea ?? -99) + 1.3);
    terrain.addPad(x, z, hx + 3.5, hz + 3.5, yaw, y, 9);
    R[lado] = { x, z, yaw, c, s, hx, hz, y: y + ALTO, base: y, dx: -s, dz: -c, x0: x + s * (hz - 7), z0: z + c * (hz - 7), piso: PISO[map.id] ?? 'asphalt', lado };
  });
  return R;
}

/** ¿Este punto cae sobre una pista? Lo usa el kit para no dejar nada en el medio. */
export const sobrePista = (P, x, z, m = 2.2) => !!P && (enCaja(P.oeste, x, z, m) || enCaja(P.este, x, z, m));

/** Saca de las listas del kit lo que quedó sobre la pista. */
export function despejar(kit, P) {
  const fuera = (o) => !(sobrePista(P, o.x, o.z) && (o.hx ?? 0) < 7 && (o.hz ?? 0) < 7);
  for (const k of ['nav', 'trees', 'rocks', 'wrecks', 'slabs', 'lights']) kit[k] = kit[k].filter(fuera);
}

/* ------------------------------------------------------------------ obra */

const N = { nav: false, collide: false }, S = { nav: false };
/** Un número pintado de siete trazos, con el pie hacia el que aterriza o despega. */
const TRAZOS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'], DONDE = { a: [0, -1, 1], g: [0, 0, 1], d: [0, 1, 1], f: [-1, -0.5, 0], b: [1, -0.5, 0], e: [-1, 0.5, 0], c: [1, 0.5, 0] };

export function armarPistas(kit, map, terrain, P) {
  if (!P || !kit.building) return;
  const cajas = kit.nav.filter((o) => o.y1 - o.y0 > 0.4);
  for (const lado of ['oeste', 'este']) { const R = P[lado]; pista(kit, R); kit.rects.push({ x: R.x, z: R.z, hx: R.hx + 0.4, hz: R.hz + 0.4, yaw: R.yaw, pista: true }); }
  for (const lado of ['oeste', 'este']) instalaciones(kit, map, terrain, P, P[lado], cajas);
  for (const lado of ['oeste', 'este']) { const R = P[lado]; terrain.nivelar(R.x, R.z, R.hx + 2, R.hz + 2, R.yaw, R.base, 0.6); }          // que ninguna obra le levante el borde
}

function pista(kit, R) {
  const { x, z, yaw, hx, hz, base, y } = R, F = kit.frame(x, z, yaw), pinta = (m, lx, lz, w, d) => { const [a, b] = F(lx, lz); kit.box(m, a, y - 0.03, b, w, 0.045, d, yaw, N); };
  kit.slab(x, base, z, hx * 2, hz * 2, yaw, R.piso + '^', ALTO);
  for (const s of [-1, 1]) pinta('white^^', s * (hx - 0.4), 0, 0.22, hz * 2 - 1);
  for (let l = -hz + 19; l <= hz - 17; l += 8) pinta('white^^', 0, l, 0.34, 3.6);
  const rumbo = Math.round((((-yaw * 180) / Math.PI + 720) % 360) / 10) || 36;
  for (const s of [1, -1]) {
    for (const a of [-4.6, -3.4, -2.2, 2.2, 3.4, 4.6]) pinta('white^^', a, s * (hz - 3.4), 0.62, 4.4);
    const n = String(s > 0 ? rumbo : (rumbo + 17) % 36 + 1).padStart(2, '0');
    [...n].forEach((d, i) => { for (const t of TRAZOS[+d]) { const [a, b, h] = DONDE[t]; pinta('white^^', s * ((i ? 1.15 : -1.15) + a * 0.65), s * (hz - 10.6 + b * 1.5), h ? 1.5 : 0.28, h ? 0.3 : 1.6); } });
    for (let a = -hx + 0.6; a <= hx - 0.5; a += 1.5) { const [px, pz] = F(a, s * (hz + 0.35)); kit.box(s > 0 ? 'glowG' : 'glowR', px, base, pz, 0.22, 0.24, 0.16, yaw, N); }
  }
  // balizas de los bordes
  for (let l = -hz + 1; l <= hz - 1; l += (hz * 2 - 2) / 9) for (const s of [-1, 1]) { const [a, b] = F(s * (hx + 0.55), l); kit.cyl('dark', a, base, b, 0.1, 0.08, 0.16, 8, N); kit.cyl('glowW', a, base + 0.16, b, 0.085, 0.05, 0.13, 8, N); }
}

/** Hangar, torre, manga de viento y lo que se usa para cargar los aviones, donde entre al costado de la pista. */
function instalaciones(kit, map, terrain, P, R, cajas) {
  const T = FACCIONES[deLado(R.lado)], F = kit.frame(R.x, R.z, R.yaw), puestos = [], mar = map.sea ?? -99;
  const libre = (lx, lz, hx, hz) => {                   // rectángulo derecho respecto de la pista
    const [x, z] = F(lx, lz), r = Math.hypot(hx, hz); let lo = 1e9, hi = -1e9;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [px, pz] = F(lx + a * hx, lz + b * hz); if (Math.max(Math.abs(px), Math.abs(pz)) > map.half - 4) return null; const h = terrain.height(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 2.4 || lo < mar + 0.6) return null;
    for (const o of cajas) { const d = Math.hypot(o.x - x, o.z - z), q = Math.hypot(o.hx, o.hz); if (d > r + q) continue; const c = Math.cos(o.yaw), s = Math.sin(o.yaw); for (let a = -hx; a <= hx + 0.01; a += hx / 3) for (let b = -hz; b <= hz + 0.01; b += hz / 3) { const [px, pz] = F(lx + a, lz + b), dx = px - o.x, dz = pz - o.z; if (Math.abs(dx * c - dz * s) < o.hx + 0.7 && Math.abs(dx * s + dz * c) < o.hz + 0.7) return null; } if (d < Math.min(hx, hz)) return null; }
    for (const p of puestos) if (Math.abs(p[0] - lx) < p[2] + hx + 0.8 && Math.abs(p[1] - lz) < p[3] + hz + 0.8) return null;
    for (const l of ['oeste', 'este']) { const B = map.bases[l]; if (Math.max(Math.abs(B.x - x), Math.abs(B.z - z)) < 24 + r * 0.6) return null; if (P[l] !== R && enCaja(P[l], x, z, r)) return null; }
    for (const f of map.flags) if (Math.hypot(f.x - x, f.z - z) < 24 + r) return null;
    for (const t of kit.trees) if (Math.hypot(t.x - x, t.z - z) < r + 0.6) return null;
    for (const [ax, az, bx, bz, w = 4] of map.paths ?? []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < w / 2 + Math.min(hx, hz)) return null; }
    return hi - lo;
  };
  /** Prueba lugares a los dos lados, del más cercano a la cabecera al más lejano. */
  const poner = (hx, hz, desde, l0, l1, haz) => {
    let best = null; for (const s of [-1, 1]) for (let l = l0; l >= l1; l -= 2) { const lx = s * (R.hx + desde + hx), e = libre(lx, l, hx, hz); if (e == null) continue; const q = e * 3 + Math.abs(l - l0) * 0.12; if (!best || q < best.q) best = { q, lx, lz: l, s }; }
    if (!best) return false; const [x, z] = F(best.lx, best.lz); let y = 0, n = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [px, pz] = F(best.lx + a * hx, best.lz + b * hz); y += terrain.height(px, pz); n++; } y /= n; if (best.s) y = Math.min(y, R.base + 1.4);
    terrain.nivelar(x, z, hx + 1.5, hz + 1.5, R.yaw, y, 3); puestos.push([best.lx, best.lz, hx, hz]); kit.rects.push({ x, z, hx, hz, yaw: R.yaw }); haz(x, y, z, R.yaw + (best.s < 0 ? -M : M), best.s); return true;
  };
  const H = R.hz, chapa = { contenedores: 'corr', castro: 'plaster', cabanas: 'corrG' }[T.base] ?? 'corr';
  // hangar abierto hacia la pista; si no entra el grande, uno chico
  const grande = (x, y, z, a) => hangar(kit, T, chapa, x, y, z, a, 13.4, 12);
  poner(6.2, 7.4, 4.6, H - 17, -H + 8, grande) || poner(6.2, 7.4, 2.4, H - 19, -H + 8, grande) || poner(4.4, 5.6, 1.6, H - 17, -H + 6, (x, y, z, a) => hangar(kit, T, chapa, x, y, z, a, 10.4, 8.4));
  poner(1.9, 1.9, 2.2, H - 26, -H + 6, (x, y, z, a) => torre(kit, T, x, y, z, a));
  poner(1, 1, 1.6, H - 3, -H + 3, (x, y, z) => manga(kit, x, y, z));
  poner(1.8, 1.6, 1.3, H - 5, -H + 4, (x, y, z, a) => carro(kit, x, y, z, a)); poner(1.5, 1.7, 1.3, H - 8, -H + 4, (x, y, z, a) => tambores(kit, T, x, y, z, a));
  for (const l of [H - 1.5, H - 14]) poner(0.5, 0.5, 1.2, l, l - 8, (x, y, z, a) => kit.estandarte(x, z, a, T.marca));
}

function hangar(kit, T, chapa, x, y, z, yaw, W, D) {
  const F = kit.frame(x, z, yaw), r = W / 2, alto = 0.86, marca = T.marca;        // el frente mira a −z local
  kit.slab(x, y - 0.03, z, W + 0.6, D + 1, yaw, 'dark', 0.1);
  for (const [k, q, m] of [[0, 0, chapa], [0.16, 0, chapa]]) { const g = new THREE.CylinderGeometry(r - k, r - k, D, 26, 1, true, M, Math.PI); if (k) { g.index.array.reverse(); const q = g.attributes.normal.array; for (let i = 0; i < q.length; i++) q[i] *= -1; } kit.geo(m, g.toNonIndexed(), mat4(x, y + 0.05 + q, z, PI / 2, yaw + PI, 0, 1, 1, alto), { surface: 'metal' }); }
  for (const s of [-1, 1]) { const [a, b] = F(s * (r - 0.1), 0); kit.nav.push({ x: a, z: b, hx: 0.5, hz: D / 2, yaw, y0: y, y1: y + 3 }); }
  // costillas, frente pintado y fondo con su puerta
  for (let i = 0; i <= 4; i++) { const [a, b] = F(0, -D / 2 + (i * D) / 4); kit.geo(i ? 'metal' : marca, new THREE.TorusGeometry(r - 0.06, i ? 0.07 : 0.2, 6, 30, PI), mat4(a, y + 0.05, b, 0, yaw, 0, 1, alto, 1), { collide: false }); }
  const sh = new THREE.Shape(); sh.absarc(0, 0, r - 0.1, 0, PI, false); const p = new THREE.Path([[-0.6, 0.02], [-0.6, 2.3], [0.6, 2.3], [0.6, 0.02]].map(([a, b]) => new THREE.Vector2(a, b))); sh.holes.push(p);
  { const [a, b] = F(0, D / 2 - 0.2); kit.geo(chapa, new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 20 }), mat4(a, y + 0.05, b, 0, yaw, 0, 1, alto, 1), { surface: 'metal' }); for (const s of [-1, 1]) { const [u, v] = F(s * (0.6 + (r - 0.6) / 2), D / 2 - 0.15); kit.nav.push({ x: u, z: v, hx: (r - 0.6) / 2, hz: 0.3, yaw, y0: y, y1: y + 3 }); } }
  const L = (m, lx, ly, lz, w, h, d, o = N) => { const [a, b] = F(lx, lz); kit.box(m, a, y + ly, b, w, h, d, yaw, o); };
  for (const l of [-D * 0.2, D * 0.2]) { L('dark', 0, (r - 0.7) * alto + 0.12, l, W * 0.5, 0.1, 0.24); L('glowW', 0, (r - 0.7) * alto + 0.04, l, W * 0.42, 0.06, 0.14); }
  // banco de trabajo, estantería y misiles en su bastidor
  L('plank', -r + 1.5, 0.95, D * 0.16, 1, 0.08, 3.2); for (const s of [-1, 1]) L('metal', -r + 1.5, 0.05, D * 0.16 + s * 1.4, 0.9, 0.9, 0.08); L(T.caja[0], -r + 1.4, 1.03, D * 0.16 - 0.8, 0.5, 0.3, 0.4); L('rust', -r + 1.6, 1.03, D * 0.16 + 0.7, 0.3, 0.16, 0.6);
  { const [a, b] = F(-r + 1.5, D * 0.16); kit.nav.push({ x: a, z: b, hx: 0.5, hz: 1.6, yaw, y0: y, y1: y + 1.05 }); }
  for (let i = 0; i < 3; i++) bomba(kit, ...F(r - 1.9, D * 0.05 + i * 0.62), y + 0.62, yaw + M, 0.95, i & 1 ? 'white' : 'green'); L('metal', r - 1.9, 0.05, D * 0.05 + 0.62, 0.1, 0.5, 1.7); { const [a, b] = F(r - 1.9, D * 0.05 + 0.6); kit.nav.push({ x: a, z: b, hx: 1, hz: 0.95, yaw, y0: y, y1: y + 0.95 }); }
}

/** Una bomba acostada, con sus aletas. */
function bomba(kit, x, z, y, yaw, k = 1, m = 'green') {
  const q = (g, dz) => kit.geo(g[1], g[0], mat4(x + Math.sin(yaw) * dz * k, y, z + Math.cos(yaw) * dz * k, PI / 2, yaw, 0, k, k, k), { collide: false });
  q([new THREE.CylinderGeometry(0.2, 0.2, 1.1, 12), m], 0); q([new THREE.ConeGeometry(0.2, 0.42, 12), 'dark'], 0.76); q([new THREE.CylinderGeometry(0.2, 0.09, 0.5, 12), m], -0.8);
  for (const a of [0, M]) kit.geo('dark', new THREE.BoxGeometry(0.52, 0.02, 0.32), mat4(x - Math.sin(yaw) * 0.92 * k, y, z - Math.cos(yaw) * 0.92 * k, 0, yaw, a, k, k, k), { collide: false });
}

function torre(kit, T, x, y, z, yaw) {
  const F = kit.frame(x, z, yaw), L = (m, lx, ly, lz, w, h, d, o = N) => { const [a, b] = F(lx, lz); kit.box(m, a, y + ly, b, w, h, d, yaw, o); };
  const cuerpo = { contenedores: 'white', castro: 'plaster', cabanas: 'plank' }[T.base] ?? 'white';
  L(cuerpo, 0, -0.4, 0, 2.8, 6.9, 2.8, {}); L(T.marca, 0, 5.2, 0, 2.86, 0.34, 2.86); L('dark', 0, 6.5, 0, 3.9, 0.22, 3.9, S);
  L('dark', 0, 6.72, 0, 3.1, 0.8, 3.1, S); L('vidrio', 0, 7.52, 0, 3, 1.25, 3); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) L('dark', a, 7.5, b, 0.12, 1.3, 0.12); L('dark', 0, 8.77, 0, 3.7, 0.2, 3.7, S);
  for (const s of [-1, 1]) { L('metal', s * 1.88, 7.35, 0, 0.05, 0.05, 3.8); L('metal', 0, 7.35, s * 1.88, 3.8, 0.05, 0.05); for (const t of [-1.88, 0, 1.88]) { L('metal', s * 1.88, 6.7, t, 0.05, 0.66, 0.05); L('metal', t, 6.7, s * 1.88, 0.05, 0.66, 0.05); } }
  L('dark', 0, 0, -1.42, 1, 2.1, 0.08); L('glowW', 0, 2.35, -1.5, 0.5, 0.1, 0.16);
  { const [a, b] = F(0.9, 0.9); kit.cyl('metal', a, y + 8.95, b, 0.05, 0.03, 3, 6, N); kit.cyl('glowR', a, y + 11.95, b, 0.09, 0.09, 0.16, 8, N); } { const [a, b] = F(-0.7, 0.3); kit.cyl('white', a, y + 8.95, b, 0.1, 0.1, 0.5, 8, N); kit.box('white', a, y + 9.4, b, 1.5, 0.34, 0.12, yaw + 0.7, N); }
}

/** Manga de viento: el mundo la hace flamear (world.mangas). */
function manga(kit, x, y, z) {
  kit.cyl('dark', x, y - 0.2, z, 0.3, 0.25, 0.4, 12, S); kit.cyl('white', x, y, z, 0.07, 0.05, 5.4, 8, S); (kit.mangas ??= []).push({ x, y: y + 5.25, z });
}

function carro(kit, x, y, z, yaw) {
  const F = kit.frame(x, z, yaw), L = (m, lx, ly, lz, w, h, d) => { const [a, b] = F(lx, lz); kit.box(m, a, y + ly, b, w, h, d, yaw, N); };
  L('amarillo', 0, 0.36, 0, 1.3, 0.1, 2.4); L('metal', 0, 0.4, -1.7, 0.07, 0.07, 1.1); for (const a of [-0.68, 0.68]) for (const b of [-0.85, 0.85]) { const [px, pz] = F(a, b); kit.geo('black', new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14), mat4(px, y + 0.24, pz, 0, yaw, M), { collide: false }); }
  for (const a of [-0.36, 0.36]) bomba(kit, ...F(a, 0.05), y + 0.66, yaw, 1, 'green'); bomba(kit, ...F(0, 0.05), y + 1.02, yaw, 1, 'green');
  kit.nav.push({ x, z, hx: 0.8, hz: 1.3, yaw, y0: y, y1: y + 1.2 }); kit.geo('dark', new THREE.BoxGeometry(1.4, 1, 2.5), mat4(x, y + 0.6, z, 0, yaw), { invisible: true, surface: 'metal' });
}

function tambores(kit, T, x, y, z, yaw) {
  const F = kit.frame(x, z, yaw); for (const [a, b, m] of [[-0.75, -0.8, T.marca], [0, -0.85, 'rust'], [0.72, -0.7, T.marca], [-0.4, -0.12, 'rust'], [0.4, -0.05, T.marca]]) { const [px, pz] = F(a, b); kit.cyl(m, px, y, pz, 0.31, 0.31, 0.92, 14); kit.cyl('dark', px, y + 0.92, pz, 0.28, 0.28, 0.02, 14, N); }
  const [a, b] = F(0.1, 1); kit.crates(a, b, 2);
}
