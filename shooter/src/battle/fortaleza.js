import * as THREE from 'three';
import { PISO_SAL, SALAR } from './salar.js';
import { smooth } from './noise.js';
import { FORTALEZAS, sala, traduce } from '../facciones/fortalezas.js';
import { FACCIONES } from '../facciones/index.js';
import { ESTILOS } from './estilos/index.js';

/**
 * Adentro de una fortaleza terrestre. El plano es el de la «Dialéctica» de la ASC, y las otras nueve lo comparten: cambian colores,
 * nombres, lemas y casco (facciones/fortalezas.js, `FORTALEZA.viste`). El casco mide 118 × 77 m, igual que el modelo del mod
 * por fuera, y camina con el piso a 45 m del suelo. El frente (la boca del hangar) mira a −x.
 *
 *   z −38 ┌──────────────── Taller ───────────────┬──────── Cubierta exterior ────────┐
 *         │  hangar  ║ corredor ║  Asamblea  ║ paso ║   Reactor (galería y foso)   ║ sala │
 *   z +38 └──────────── Cápsulas ─────┬──── Cerebro central ────┬──── Depósito ─────┴ de armado ┘
 *
 * Dos niveles: 0 (talleres, foso, retaguardia) y 4,5 (balcón, Asamblea, galería, cubierta), unidos por rampas. Ningún
 * lugar transitable queda encima de otro: la navegación guarda un solo piso por celda.
 */
export const PISO = 45, ALTO = 4.5;
const P = PISO, A = ALTO;
const V = (x, y, z) => new THREE.Vector3(x, y + P, z);
const ID = (x, z) => [x, z];

/** Aberturas: eje 'x' = en un muro que corre a lo largo de z. `hoja`: tiene puerta automática. */
export const PUERTAS = [
  { eje: 'x', x: -26, z: -20, w: 3.4, h: 3, y: 0, hoja: true }, { eje: 'x', x: -26, z: 20, w: 3.4, h: 3, y: 0, hoja: true },
  { eje: 'x', x: -26, z: 0, w: 4, h: 3.2, y: A, hoja: true }, { eje: 'x', x: -12, z: 0, w: 4, h: 3.2, y: A },
  { eje: 'z', x: 5, z: -11, w: 4, h: 3.4, y: A }, { eje: 'z', x: 5, z: -14, w: 4, h: 6.6, y: 0 },
  { eje: 'z', x: 2, z: 11, w: 4, h: 3.4, y: A }, { eje: 'z', x: 2, z: 14, w: 4, h: 6.6, y: 0 },
  { eje: 'x', x: 12, z: 0, w: 4, h: 3.2, y: A, hoja: true }, { eje: 'x', x: 16, z: 0, w: 4, h: 3.2, y: A },
  { eje: 'x', x: 12, z: -34, w: 4, h: 3.2, y: A, hoja: true }, { eje: 'z', x: 24, z: -14, w: 3.4, h: 3, y: A, hoja: true },
  { eje: 'x', x: -4, z: 30, w: 4, h: 3.2, y: 0, hoja: true }, { eje: 'x', x: 26, z: 32, w: 4, h: 3.2, y: 0, hoja: true },
  { eje: 'z', x: 37, z: 14, w: 4, h: 3.2, y: 0, hoja: true }, { eje: 'x', x: 46, z: 30, w: 4, h: 3.2, y: 0 },
  { eje: 'x', x: 46, z: 3, w: 4, h: 3.2, y: 0, hoja: true }, { eje: 'z', x: 52, z: -14, w: 4, h: 3.4, y: 0 },
  { eje: 'z', x: -19, z: -14, w: 1.5, h: 1.5, y: 0, ducto: true }, { eje: 'z', x: -19, z: 14, w: 1.5, h: 1.5, y: 0, ducto: true },
];

/** [x0, z0, x1, z1, y desde, alto]: la abertura de cada muro sale de PUERTAS. */
export const MUROS = [
  [-58, -22, -26, -22, 0, 13], [-58, 22, -26, 22, 0, 13], [-26, -38, -26, 38, 0, 13],
  [-26, -38, 12, -38, 0, 9], [-26, 38, 58, 38, 0, 9], [58, -14, 58, 38, 0, 8],
  [-26, -14, 16, -14, 0, 9], [16, -14, 46, -14, 0, 16], [46, -14, 58, -14, 0, 8],
  [-26, 14, 16, 14, 0, 9], [16, 14, 46, 14, 0, 16],
  [12, -38, 12, -14, 0, 9], [-12, -11, -12, 11, 0, 12.5], [12, -11, 12, 11, 0, 12.5], [-12, -11, 12, -11, 0, 12.5], [-12, 11, 12, 11, 0, 12.5],
  [3, -14, 3, -11, 0, 9], [7, -14, 7, -11, 0, 9], [0, 11, 0, 14, 0, 9], [4, 11, 4, 14, 0, 9],
  [-26, -4, -12, -4, 1.75, 6.95], [-26, 4, -12, 4, 1.75, 6.95], [12, -2.5, 16, -2.5, 0, 8.7], [12, 2.5, 16, 2.5, 0, 8.7],
  [16, -14, 16, 14, 0, 16], [46, -14, 46, 14, 0, 16], [46, 14, 46, 38, 0, 9], [-4, 14, -4, 38, 0, 9], [26, 14, 26, 38, 0, 9],
];

export const SITIOS = [
  { id: 's1', letra: 'R', name: 'Reactor', en: 'el reactor', x: 27, z: 3, y: 0, mira: [34, 0] },
  { id: 's2', letra: 'M', name: 'Cerebro central', en: 'el cerebro central', x: 9, z: 27, y: 0, mira: [14, 27] },
];

export const FORTALEZA = {
  id: 'fortaleza', name: 'Fortaleza terrestre', modo: 'sabotaje', interior: true,
  blurb: 'Adentro de la fortaleza de una facción. Uno aborda por el hangar y tiene que volarla con una bomba; el otro lo evita.',
  /** De quién es: cambia el casco, los nombres de las salas y los sitios. Lo llama world.load antes de armar. */
  viste(t) {
    if (!FORTALEZAS[t]) t = 'ASC';
    const F = (this.fort = FORTALEZAS[t]), [A, B, C] = this.flags, [R, M] = this.sitios, may = (s) => s[0].toUpperCase() + s.slice(1); this.de = t; this.estilo = ESTILOS[t] ?? {};
    A.name = sala(F.A); B.name = sala(F.B); C.name = sala(F.C); C.uso = `los refuerzos ${FACCIONES[t].pais.startsWith('el ') ? 'd' + FACCIONES[t].pais : 'de ' + FACCIONES[t].pais} salen más lento`;
    M.name = may(sala(F.M)); M.en = F.M; R.name = may(sala(F.R)); R.en = F.R; this.hour = F.hora;
    // el paisaje de afuera: el de siempre, o el salar por el que la corriste
    this._propio ??= { weather: this.weather, palette: this.palette, sol: this.sol }; const S = this.paisaje === 'salar'; Object.assign(this, S ? { weather: SALAR.weather, palette: SALAR.palette, sol: SALAR.sol, hour: 17.1 } : this._propio);
  },
  seed: 2100, compBase: 1.35, bioRate: 1.6, half: 72, sea: null, hour: 19.35, exposure: 0, luz: { groundFill: 0.05, bounceFill: 0.07, skyFill: 0.9 },
  weather: { cloudCoverage: 0.5, cloudDensity: 1.5, turbidity: 2.6, fogDensity: 0.8 },
  particles: null, wind: 1.3,
  palette: { a: new THREE.Color(0x8a7f4a), b: new THREE.Color(0x6e6a3c), dirt: new THREE.Color(0x6b5a43), rock: new THREE.Color(0x6d6a66), beach: new THREE.Color(0x86807a), path: new THREE.Color(0x74654f), snow: new THREE.Color(0xe6ebef) },
  paths: [], snowLine: 120,
  height(x, z, N) {
    if (this.paisaje === 'salar') return SALAR.height(x, z, N) - PISO_SAL + (this.fort?.suelo ?? 0);
    const r = Math.hypot(x, z);
    let h = (this.fort?.suelo ?? 0) + N.fbm(x * 0.012, z * 0.012, 4) * 9 * smooth(60, 160, r) + N.fbm(x * 0.05, z * 0.05, 3) * 1.1;
    h += (N.ridge(x * 0.0028 + 3, z * 0.0028) * 280 - 30) * smooth(330, 900, r + N.fbm(x * 0.004, z * 0.004, 2) * 140);
    return h;
  },
  bases: { oeste: { x: -50, z: 0, yaw: -Math.PI / 2, r: 7 }, este: { x: 52, z: 18, yaw: Math.PI / 2, r: 9 } },
  flags: [
    { id: 'A', name: 'Taller', x: -8, z: -28, r: 8, uso: 'con esta sala la carga se arma en la mitad de tiempo' },
    { id: 'B', name: 'Asamblea', x: 0, z: 0, r: 8, uso: 'las cámaras muestran al enemigo cada tanto' },
    { id: 'C', name: 'Cápsulas', x: -15, z: 27, r: 8, uso: 'los refuerzos de la Comuna salen más lento' },
  ],
  sitios: SITIOS,
  /** Dónde aparece la carga y a dónde vuelve. */
  carga: { x: -46, z: 4 },
  fijas: [
    { kind: 'mg', x: -30.2, z: 0, yaw: Math.PI / 2, bando: 'este', clave: 'B' }, { kind: 'mg', x: 40, z: 4.5, yaw: Math.PI / 2, bando: 'este', clave: 's1' },
    { kind: 'mg', x: 21.5, z: 29.5, yaw: Math.PI / 2, bando: 'este', clave: 's2' }, { kind: 'mg', x: -41, z: -7, yaw: -Math.PI / 2, bando: 'oeste', clave: 'oeste' },
  ],
  /** Tomas de la cámara del menú: [desde, hacia]. Alturas desde el piso de la fortaleza. */
  tomas: [
    [[-54, 6.5, -15], [-28, 3.5, 4]], [[-24, 5.5, -35], [6, 1, -22]], [[-10, 9.6, 8.5], [6, 5, -4]], [[18, 9.5, -9], [35, 3, 2]],
    [[23, 6, 17], [10, 2, 30]], [[15, 9, -36], [44, 6, -20]], [[-24, 4, 36], [-8, 1.4, 22]],
  ],
  build(K) { new Obra(K).todo(); },
};

const LUCES = { fria: 0xdce8ff, calida: 0xffd7a2, roja: 0xff4a34, blanca: 0xfff2e0, naranja: 0xff8a3e, plasma: 0xff7a48, afuera: 0xffc79a }, LUZ = { ...LUCES };

/**
 * Levanta las salas. El plano, las aberturas y la cobertura son de todas; el `estilo` de la dueña (estilos/) puede dibujar a su manera cada
 * pieza: si tiene un método con el nombre de la pieza se usa ese, y si no, el de la Comuna, que es el que está escrito acá.
 */
class Obra {
  constructor(K) { this.K = K; this.E = FORTALEZA.estilo ?? {}; this.P = P; this.A = A; this.LUZ = LUZ; }

  todo() {
    const K = this.K; Object.assign(LUZ, LUCES, FORTALEZA.fort.patas ? null : { roja: FORTALEZA.fort.luz }, this.E.luces);
    K.celda = 40; K.seg = 7; K.lamparas = []; K.carteles = []; K.puertas = PUERTAS.map((p) => ({ ...p, y: p.y + P })); K.vapores = []; K.adornos = [];
    this.D = K.building ? K.det.en(K.det.marco(0, P, 0, 0)) : null;
    if (!K.building) { K.scatter(90, 150, (x, z) => Math.hypot(x, z) > 40, (x, z) => K.rock(x, z, K.r(0.6, 2.6))); return; }
    K.scatter(90, 150, (x, z) => Math.hypot(x, z) > 40, (x, z) => K.rock(x, z, K.r(0.6, 2.6)));
    for (const m of MUROS) this.muro(...m);
    this.bocaHangar();
    this.hangar(); this.corredores(); this.asamblea(); this.taller(); this.capsulas(); this.reactor(); this.cerebro(); this.deposito(); this.armado(); this.cubierta();
    this.vacios(); this.E.remate?.(this);
  }

  /* ------------------------------------------------ piezas de obra */

  caja(mat, x, y, z, w, h, d, yaw = 0, o = {}) { this.K.box(mat, x, P + y, z, w, h, d, yaw, o); }
  /** Lo que ocupa una pieza que dibuja el estilo: choca y desvía a los bots, pero no se ve. */
  choca(x, y, z, w, h, d, yaw = 0, o = {}) { this.K.box('metal', x, P + y, z, w, h, d, yaw, { invisible: true, surface: this.E.sup ?? 'metal', ...o }); }
  chocaCil(x, y, z, r, h, o = {}) { this.K.cyl('metal', x, P + y, z, r, r, h, 16, { invisible: true, surface: this.E.sup ?? 'metal', ...o }); }
  /** Caja que no choca ni bloquea el paso. */
  aire(mat, x, y, z, w, h, d, yaw = 0, o = {}) { this.K.box(mat, x, P + y, z, w, h, d, yaw, { nav: false, collide: false, ...o }); }

  piso(x0, z0, x1, z1, y = 0, mat = 'piso', grosor = 0.6) {
    const K = this.K, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    K.box(mat, x, P + y - grosor, z, x1 - x0, grosor, z1 - z0, 0, { nav: false });
    K.slabs.push({ x, z, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw: 0, y: P + y });
    if (this.E.junta) return this.E.junta(this, x0, z0, x1, z1, y, mat);
    // juntas de las planchas
    const D = this.D, n = 4;
    for (let a = Math.ceil((x0 + 0.5) / n) * n; a < x1 - 0.4; a += n) D.c('surco', a, y, z, 0.07, 0.02, z1 - z0);
    for (let b = Math.ceil((z0 + 0.5) / n) * n; b < z1 - 0.4; b += n) D.c('surco', x, y, b, x1 - x0, 0.02, 0.07);
  }
  techo(x0, z0, x1, z1, y, { vigas = 4, mat = 'chapaG' } = {}) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, D = this.D;
    this.caja(mat, x, y, z, x1 - x0 + 0.5, 0.5, z1 - z0 + 0.5, 0, { nav: false });
    const largo = x1 - x0 > z1 - z0;
    if (vigas && this.E.viga) { for (let a = (largo ? x0 : z0) + vigas / 2; a < (largo ? x1 : z1); a += vigas) { const b = a; this.E.viga(this, (t, h = 0) => (largo ? [b, y + h, z + t] : [x + t, y + h, b]), (largo ? z1 - z0 : x1 - x0) - 0.5, largo ? Math.PI / 2 : 0); } return; }
    if (vigas) for (let a = (largo ? x0 : z0) + vigas / 2; a < (largo ? x1 : z1); a += vigas) {
      if (largo) { D.L('chapaR', a, y - 0.24, z, 0.3, 0.46, z1 - z0 - 0.5); D.c('chapaR', a, y - 0.48, z, 0.62, 0.05, z1 - z0 - 0.5); } else { D.L('chapaR', x, y - 0.24, a, x1 - x0 - 0.5, 0.46, 0.3); D.c('chapaR', x, y - 0.48, a, x1 - x0 - 0.5, 0.05, 0.62); }
    }
  }
  /** Rampa de `ya` a `yb`: se camina lisa y se ve como escalera ancha. eje: hacia dónde corre. */
  rampa(x0, z0, x1, z1, ya, yb, eje, relleno = true) {
    const K = this.K, L = eje === 'x' ? x1 - x0 : z1 - z0, W = eje === 'x' ? z1 - z0 : x1 - x0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = Math.abs(yb - ya), hip = Math.hypot(L, h), an = Math.atan2(yb - ya, L);
    K.slabs.push({ x, z, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw: 0, y: P + (ya + yb) / 2, pend: { eje, a: eje === 'x' ? x0 : z0, L, ya: P + ya, yb: P + yb } });
    const e = new THREE.Euler(eje === 'x' ? 0 : -an, 0, eje === 'x' ? an : 0), q = new THREE.Quaternion().setFromEuler(e), n = new THREE.Vector3(0, -0.15, 0).applyQuaternion(q);
    K.geo('piso', eje === 'x' ? new THREE.BoxGeometry(hip, 0.3, W) : new THREE.BoxGeometry(W, 0.3, hip), new THREE.Matrix4().compose(V(x + n.x, (ya + yb) / 2 + n.y, z + n.z), q, new THREE.Vector3(1, 1, 1)), { invisible: true, surface: 'metal' });
    const N = Math.round(h / 0.225), y0 = Math.min(ya, yb);
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, c = (eje === 'x' ? x0 : z0) + L * t, y = ya + (yb - ya) * t, alto = relleno ? y - y0 + 0.1 : 0.22, l = L / N;
      if (eje === 'x') { this.aire('piso', c, y - alto + 0.02, z, l, alto, W); this.D.c('filo', c - Math.sign(yb - ya) * (l / 2 - 0.03), y + 0.021, z, 0.05, 0.01, W - 0.2); } else { this.aire('piso', x, y - alto + 0.02, c, W, alto, l); this.D.c('filo', x, y + 0.021, c - Math.sign(yb - ya) * (l / 2 - 0.03), W - 0.2, 0.01, 0.05); }
    }
    if (relleno) for (const s of [-1, 1]) {            // costados macizos de la rampa
      const g = new THREE.Shape([[0, 0], [L, 0], [L, yb - y0], [0, ya - y0]].map((p) => new THREE.Vector2(...p))), ge = new THREE.ExtrudeGeometry(g, { depth: 0.12, bevelEnabled: false });
      const m = new THREE.Matrix4(); if (eje === 'x') m.makeTranslation(x0, P + y0, z + s * (W / 2 - 0.06) - 0.06); else m.makeRotationY(-Math.PI / 2).setPosition(x + s * (W / 2 - 0.06) + 0.06, P + y0, z0);
      K.geo('chapaB', ge, m, { surface: 'metal' });
    }
  }
  /** Parapeto de chapa con pasamanos rojo: tapa agachado. */
  baranda(ax, az, bx, bz, y, h = 1.05) {
    const L = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, yaw = Math.atan2(-(bz - az), bx - ax), D = this.D;
    this.caja('chapaB', x, y, z, L, h, 0.12, yaw); this.aire('chapaR', x, y + h, z, L + 0.06, 0.09, 0.2, yaw);
    for (let i = 0, n = Math.max(1, Math.round(L / 2)); i <= n; i++) { const t = i / n; D.c('chapaG', ax + (bx - ax) * t, y + h / 2, az + (bz - az) * t, 0.12, h, 0.24, 0, yaw, 0); }
  }
  /** Parapeto inclinado al costado de una rampa. */
  barandaRampa(x0, z0, x1, z1, y0, y1, h = 1) {
    const K = this.K, a = V(x0, y0 + h, z0), b = V(x1, y1 + h, z1), L = a.distanceTo(b), n = Math.round(L / 1.5);
    K.beam('chapaR', a, b, 0.06, false);
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; this.aire('chapaG', x, y - 0.05, z, 0.07, h, 0.07); }
    const plano = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), an = Math.atan2(y1 - y0, plano);
    K.nav?.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: plano / 2, hz: 0.3, yaw, y0: P + Math.min(y0, y1), y1: P + Math.max(y0, y1) + h });   // los bots no pasan rozando la punta
    K.geo('chapaB', new THREE.BoxGeometry(L, 0.55, 0.06), new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2 + 0.52, (z0 + z1) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, an, 'YXZ')), new THREE.Vector3(1, 1, 1)), { surface: 'metal' });
  }

  muro(ax, az, bx, bz, y, h) {
    const K = this.K, enX = ax === bx, L = Math.hypot(bx - ax, bz - az), agujeros = [];
    for (const p of PUERTAS) {
      if ((p.eje === 'x') !== enX || Math.abs((enX ? p.x : p.z) - (enX ? ax : az)) > 0.01) continue;
      const c = (enX ? p.z : p.x) - (enX ? az : ax); if (c > 0 && c < L) agujeros.push({ c, w: p.w, y0: p.y - y, y1: p.y - y + p.h });
    }
    K.wall('chapaB', ID, 0, ax, az, bx, bz, P + y, h, 0.5, agujeros, { surface: 'metal' });
    // marcos de las aberturas
    for (const k of agujeros) {
      const x = enX ? ax : ax + k.c, z = enX ? az + k.c : az, yw = enX ? Math.PI / 2 : 0, D = this.D, F = (l) => (enX ? [x, z + l] : [x + l, z]);
      for (const s of [-1, 1]) { const [px, pz] = F(s * (k.w / 2 + 0.12)); D.L('chapaG', px, y + (k.y0 + k.y1) / 2, pz, 0.3, k.y1 - k.y0 + 0.3, 0.78, 0, yw, 0); }
      D.L('chapaG', x, y + k.y1 + 0.16, z, k.w + 0.54, 0.34, 0.78, 0, yw, 0);
      if (k.w > 2) for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { const [px, pz] = F(i * (k.w / 7)); D.c(i & 1 ? 'negro' : 'amarillo', px + (enX ? s * 0.4 : 0), y + k.y1 + 0.16, pz + (enX ? 0 : s * 0.4), k.w / 7, 0.16, 0.02, 0, yw, 0); }
    }
  }

  /** Terminación de una cara de muro, vista desde adentro. (nx, nz) apunta al interior de la sala. */
  cara(ax, az, bx, bz, nx, nz, y, h, { costilla = 4, banda = 'chapaR', bandeja = true, tono = 'gris', rejas = true } = {}) {
    const D = this.D, K = this.K, enX = ax === bx, L = Math.hypot(bx - ax, bz - az), yw = enX ? Math.PI / 2 : 0, o = 0.25;
    const libres = [[0, L]];
    for (const p of PUERTAS) {
      if ((p.eje === 'x') !== enX || Math.abs((enX ? p.x : p.z) - (enX ? ax : az)) > 0.01 || p.y > y + h || p.y + p.h < y) continue;
      const c = ((enX ? p.z : p.x) - (enX ? az : ax)) * Math.sign(enX ? bz - az : bx - ax), a = c - p.w / 2 - 0.3, b = c + p.w / 2 + 0.3;
      for (let i = libres.length - 1; i >= 0; i--) { const [s, e] = libres[i]; if (b <= s || a >= e) continue; libres.splice(i, 1); if (a - s > 0.3) libres.push([s, a]); if (e - b > 0.3) libres.push([b, e]); }
    }
    const ux = (bx - ax) / L, uz = (bz - az) / L, en = (t, d) => [ax + ux * t + nx * (o + d), az + uz * t + nz * (o + d)];
    if (this.E.pared || this.E.encima) {
      const fr = Math.atan2(nx, nz);                    // hacia dónde mira la pared
      for (const [s, e] of libres) (this.E.pared ?? this.E.encima)(this, { s, e, w: e - s, y, h, yw, fr, en, costilla, banda, bandeja, rejas, L,
        Q: (t, d = 0) => { const [x, z] = en(t, d); return this.piezas(x, y, z, fr); },
        tira: (mat, y0, alto, grueso, d = 0, capa = 'L') => { const [x, z] = en((s + e) / 2, d + grueso / 2); D[capa](mat, x, y + y0 + alto / 2, z, e - s, alto, grueso, 0, yw, 0); },
        cada: (paso, f) => { const n = Math.max(1, Math.round((e - s) / paso)); for (let i = 0; i < n; i++) f(s + ((i + 0.5) / n) * (e - s), i, (e - s) / n); },
      });
      if (this.E.pared) return;
    }
    for (const [s, e] of libres) {
      const [mx, mz] = en((s + e) / 2, 0.04), w = e - s;
      D.L('chapaG', mx, y + 0.22, mz, w, 0.44, 0.1, 0, yw, 0);
      if (banda) { const [qx, qz] = en((s + e) / 2, 0.02); D.L(banda, qx, y + Math.min(h - 0.5, 1.5), qz, w, 0.14, 0.05, 0, yw, 0); }
      for (let t = s + 0.1; t <= e - 0.05; t += Math.max(1.2, (w - 0.2) / Math.max(1, Math.round(w / costilla)))) { const [px, pz] = en(t, 0.07); D.L('chapaB', px, y + h / 2, pz, 0.26, h, 0.16, 0, yw, 0); D.c('surco', px + nx * 0.085, y + h / 2, pz + nz * 0.085, 0.05, h, 0.01, 0, yw, 0); }
      if (h > 3) { const [px, pz] = en((s + e) / 2, 0.01); D.c('surco', px, y + 2.7, pz, w, 0.04, 0.02, 0, yw, 0); }
    }
    if (bandeja && h > 4) { const [px, pz] = en(L / 2, 0.2); D.L('chapaG', px, y + h - 1.1, pz, L - 0.4, 0.08, 0.4, 0, yw, 0); for (const k of [0, 1, 2]) { const [qx, qz] = en(L / 2, 0.1 + k * 0.12); D.c(k === 1 ? 'chapaR' : 'negro', qx, y + h - 1.0, qz, L - 0.4, 0.08, 0.08, 0, yw, 0); } }
    if (rejas) for (const [s, e] of libres) for (let t = s + 2.2; t < e - 1.6; t += K.r(4.5, 8)) { // rejillas, tableros y cañitos sueltos
      const [px, pz] = en(t, 0.05), k = K.rnd();
      if (k < 0.35) { D.c('negro', px, y + 0.95, pz, 1.1, 0.6, 0.06, 0, yw, 0); for (let i = 0; i < 5; i++) { const [qx, qz] = en(t, 0.09); D.c('chapaG', qx, y + 0.72 + i * 0.115, qz, 1.1, 0.03, 0.05, 0.5, yw, 0); } }
      else if (k < 0.7) { D.c('chapaG', px, y + 1.95, pz, 0.7, 0.6, 0.14, 0, yw, 0); const [qx, qz] = en(t, 0.13); D.c('glowR', qx, y + 2.12, qz, 0.08, 0.05, 0.02, 0, yw, 0); D.c('glowW', qx, y + 2.0, qz, 0.3, 0.1, 0.02, 0, yw, 0); }
      else for (const q of [-0.12, 0, 0.12]) { const [qx, qz] = en(t + q, 0.08); D.c(q ? 'metal' : 'chapaR', qx, y + h / 2, qz, 0.07, h, 0.07, 0, yw, 0); }
    }
  }
  /** Las cuatro caras de una sala rectangular. */
  caras(x0, z0, x1, z1, y, h, o = {}) {
    const q = o.sin ?? '';
    if (!q.includes('n')) this.cara(x0, z0, x1, z0, 0, 1, y, h, o); if (!q.includes('s')) this.cara(x0, z1, x1, z1, 0, -1, y, h, o);
    if (!q.includes('o')) this.cara(x0, z0, x0, z1, 1, 0, y, h, o); if (!q.includes('e')) this.cara(x1, z0, x1, z1, -1, 0, y, h, o);
  }

  /** Tubo de luz en el techo. eje: 'x' o 'z'. */
  tubo(x, y, z, L, eje, color = LUZ.fria, i = 1, rango = 15) {
    const w = eje === 'x' ? L : 0.34, d = eje === 'x' ? 0.34 : L;
    if (this.E.lampara) this.E.lampara(this, x, y, z, L, eje, color === LUZ.roja ? 'glowR' : color === LUZ.calida ? 'glowC' : 'glowF');
    else this.D.L('chapaG', x, y + 0.09, z, w + 0.14, 0.14, d + 0.14), this.D.L(color === LUZ.roja ? 'glowR' : color === LUZ.calida ? 'glowC' : 'glowF', x, y, z, w, 0.05, d);
    this.luz(x, y - 0.25, z, color, i * L * 1.6, rango, true);
  }
  luz(x, y, z, color, i, rango = 14, abajo = false) { this.K.lamparas.push({ x, y: P + y, z, color, i: i * 5 * (this.E.brillo ?? 1), rango, abajo }); }
  /** Aplique de pared. */
  aplique(x, y, z, yaw, mat = 'glowR', color = LUZ.roja, i = 2) { if (this.E.aplique) this.E.aplique(this, x, y, z, yaw); else this.D.L('chapaG', x, y, z, 0.5, 0.26, 0.12, 0, yaw, 0), this.D.L(mat, x + Math.sin(yaw) * 0.07, y, z + Math.cos(yaw) * 0.07, 0.4, 0.14, 0.05, 0, yaw, 0); this.luz(x + Math.sin(yaw) * 0.5, y, z + Math.cos(yaw) * 0.5, color, i, 9); }
  /** Cartel. yaw: hacia dónde mira la cara (0 = +z). */
  cartel(x, y, z, yaw, w, h, texto, estilo = 'blanco') { this.K.carteles.push({ x, y: P + y, z, yaw, w, h, texto: traduce(FORTALEZA.fort, texto), estilo }); }
  /** Un dibujo de paneles.js pegado a la pared. */
  dibujo(x, y, z, yaw, w, h, cual) { this.K.carteles.push({ x, y: P + y, z, yaw, w, h, texto: cual, estilo: 'dibujo' }); }
  /** Árbol de verdad, con follaje, sobre un piso de la fortaleza. */
  arbol(x, y, z, s, tipo, tronco = 0.5) { this.K.trees.push({ x, z, y: P + y - 0.1, s, yaw: this.K.r(-0.35, 0.35), tone: this.K.rnd(), tipo }); if (tronco) this.choca(x, y, z, tronco, 3, tronco, 0, { surface: 'wood' }); }
  cano(a, b, r = 0.12, mat = 'metal') { this.K.beam(mat, V(...a), V(...b), r, false); }

  /* ------------------------------------------------ utilería */

  cajon(x, z, y = 0, s = 1.1, yaw = 0, mat = 'chapaB') {
    if (this.E.cajon) { this.choca(x, y, z, s, s * 0.85, s, yaw); return this.E.cajon(this, x, y, z, s, yaw, mat === 'chapaR'); }
    const D = this.D; this.caja(mat, x, y, z, s, s * 0.85, s, yaw); const c = Math.cos(yaw), n = Math.sin(yaw);
    for (const k of [0.08, 0.77]) D.c('chapaG', x, y + s * k + 0.03, z, s * 1.04, s * 0.09, s * 1.04, 0, yaw, 0);
    for (const q of [-1, 1]) D.c(mat === 'chapaR' ? 'chapaB' : 'chapaR', x + n * q * s * 0.505, y + s * 0.42, z + c * q * s * 0.505, s * 0.34, s * 0.2, 0.02, 0, yaw, 0);
  }
  pila(x, z, y = 0, yaw = 0) { this.cajon(x, z, y, 1.3, yaw); this.cajon(x + Math.cos(yaw) * 1.4, z - Math.sin(yaw) * 1.4, y, 1.2, yaw + 0.12, 'chapaR'); if (this.E.cajon) { this.choca(x, y + 1.1, z, 0.9, 0.75, 0.9, yaw + 0.3, { nav: false }); this.E.cajon(this, x, y + 1.1, z, 0.88, yaw + 0.3, false); } else this.caja('chapaB', x, y + 1.1, z, 0.9, 0.75, 0.9, yaw + 0.3, { nav: false }); }
  /** Contenedor de carga blindado: cobertura de cuerpo entero. */
  bulto(x, z, y = 0, yaw = 0, w = 3.2, h = 2.1, d = 1.7, mat = 'chapaB') {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    if (this.E.bulto) { this.choca(x, y, z, w, h, d, yaw); return this.E.bulto(this, x, y, z, w, h, d, yaw, F, mat === 'chapaR'); }
    this.caja(mat, x, y, z, w, h, d, yaw);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const [px, pz] = F(a * (w / 2 - 0.06), b * (d / 2 - 0.06)); D.L('chapaG', px, y + h / 2, pz, 0.2, h + 0.06, 0.2, 0, yaw, 0); }
    for (let i = 0; i < 5; i++) for (const b of [-1, 1]) { const [px, pz] = F(-w / 2 + w * (i + 1) / 6, b * (d / 2 + 0.03)); D.c(mat, px, y + h / 2, pz, 0.12, h * 0.86, 0.06, 0, yaw, 0); }
    for (const b of [-1, 1]) { const [px, pz] = F(0, b * (d / 2 + 0.05)); D.c(mat === 'chapaR' ? 'chapaB' : 'chapaR', px, y + h * 0.72, pz, w * 0.5, 0.22, 0.05, 0, yaw, 0); }
  }
  tambor(x, z, y = 0, mat = 'chapaR') { if (this.E.tambor) { this.chocaCil(x, y, z, 0.36, 1.05); return this.E.tambor(this, x, y, z); } const K = this.K, D = this.D; K.cyl(mat, x, P + y, z, 0.36, 0.36, 1.05, 14); for (const k of [0.02, 0.35, 0.7, 1.0]) D.fc('chapaG', K.det.cil(0.38, 0.38, 0.05, 14), x, y + k + 0.025, z); }
  consola(x, z, y, yaw, w = 1.8) {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    this.luz(...((p) => [p[0], y + 1.6, p[1]])(F(0, 0.4)), LUZ.roja, 0.7, 5);
    if (this.E.consola) { this.choca(x, y, z, w, 0.92, 0.7, yaw); return this.E.consola(this, x, y, z, yaw, w, F); }
    this.caja('chapaB', x, y, z, w, 0.92, 0.7, yaw); const [px, pz] = F(0, -0.05), [qx, qz] = F(0, -0.3);
    D.L('negro', px, y + 1.02, pz, w - 0.06, 0.07, 0.62, 0.38, yaw, 0); D.L('chapaG', qx, y + 1.35, qz, w - 0.1, 0.62, 0.08, -0.12, yaw, 0);
    for (let i = 0, n = Math.round(w / 0.62); i < n; i++) { const a = -w / 2 + w * (i + 0.5) / n, [ex, ez] = F(a, -0.25), [tx, tz] = F(a, 0.02); D.L(i % 2 ? 'pantallaR' : 'pantallaB', ex, y + 1.37, ez, w / n - 0.1, 0.46, 0.02, -0.12, yaw, 0); for (let k = 0; k < 4; k++) { const [bx, bz] = F(a - 0.18 + k * 0.12, 0.08); D.c(k % 3 ? 'glowW' : 'glowR', bx, y + 1.03, bz, 0.06, 0.03, 0.06, 0.38, yaw, 0); } D.c('chapaR', tx, y + 0.5, tz, 0.02, 0.6, 0.72, 0, yaw, 0); }
  }
  rack(x, z, y, L, yaw = 0, alto = 2.35) {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c], n = Math.round(L / 0.9);
    if (this.E.rack) { this.choca(x, y, z, L, alto, 0.95, yaw); return this.E.rack(this, x, y, z, L, yaw, alto, F, n); }
    this.caja('negro', x, y, z, L, alto, 0.95, yaw); D.L('chapaB', x, y + alto + 0.05, z, L + 0.1, 0.12, 1.05, 0, yaw, 0);
    for (let i = 0; i <= n; i++) for (const b of [-1, 1]) { const [px, pz] = F(-L / 2 + (L * i) / n, b * 0.49); D.c('chapaB', px, y + alto / 2, pz, 0.06, alto, 0.04, 0, yaw, 0); }
    for (let i = 0; i < n; i++) for (const b of [-1, 1]) for (let k = 0; k < 7; k++) { const t = this.K.rnd(), [px, pz] = F(-L / 2 + (L * (i + 0.5)) / n + (t - 0.5) * 0.3, b * 0.485); if (t < 0.82) D.c(t < 0.5 ? 'glowR' : t < 0.7 ? 'glowW' : 'chapaG', px, y + 0.25 + k * 0.29, pz, 0.12 + t * 0.4, 0.035, 0.03, 0, yaw, 0); }
  }
  /** Silueta de autómata quieto, para cápsulas y línea de armado. */
  automata(x, y, z, yaw, { ojos = true, partes = 5 } = {}) {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c], cil = (r0, r1, h) => this.K.det.cil(r0, r1, h, 8), pon = (m, g, p, rx = 0, rz = 0) => D.fc(m, g, ...F(...p), rx, yaw, rz);
    pon('chapaB', new THREE.BoxGeometry(0.44, 0.42, 0.26), [0, 1.28, 0]); pon('chapaR', new THREE.BoxGeometry(0.2, 0.2, 0.03), [0, 1.3, 0.145]); pon('negro', cil(0.12, 0.15, 0.2), [0, 1.0, 0]); pon('chapaB', new THREE.BoxGeometry(0.34, 0.2, 0.24), [0, 0.86, 0]);
    if (partes > 1) { pon('chapaB', new THREE.SphereGeometry(0.15, 10, 8), [0, 1.66, 0]); pon('negro', new THREE.BoxGeometry(0.2, 0.08, 0.06), [0, 1.67, 0.12]); if (ojos) pon('glowR', new THREE.BoxGeometry(0.14, 0.025, 0.02), [0, 1.67, 0.155]); }
    if (partes > 2) for (const k of [-1, 1]) { pon('chapaR', new THREE.SphereGeometry(0.11, 8, 6), [k * 0.3, 1.42, 0]); pon('chapaB', cil(0.05, 0.065, 0.34), [k * 0.32, 1.2, 0]); pon('chapaG', cil(0.04, 0.05, 0.34), [k * 0.32, 0.86, 0.05], -0.2); }
    if (partes > 4) for (const k of [-1, 1]) { pon('chapaB', cil(0.06, 0.08, 0.4), [k * 0.11, 0.6, 0]); pon('chapaG', cil(0.045, 0.06, 0.4), [k * 0.11, 0.22, 0]); pon('chapaR', new THREE.BoxGeometry(0.12, 0.07, 0.26), [k * 0.11, 0.035, 0.04]); }
  }
  capsula(x, z, y, yaw, ocupada = true) {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    if (this.E.cama) { this.choca(x, y, z, 1.34, this.E.camaAlto ?? 2.5, 1.1, yaw); return this.E.cama(this, x, y, z, yaw, F, ocupada); }
    const pared = (a, b, w, d) => { const [px, pz] = F(a, b); this.caja('chapaB', px, y, pz, w, 2.5, d, yaw, { nav: false }); };
    pared(0, -0.5, 1.3, 0.16); pared(-0.6, 0, 0.14, 1); pared(0.6, 0, 0.14, 1); this.caja('chapaB', x, y + 2.4, z, 1.34, 0.2, 1.1, yaw, { nav: false }); this.caja('chapaG', x, y, z, 1.34, 0.14, 1.1, yaw, { nav: false });
    this.K.nav.push({ x, z, hx: 0.68, hz: 0.55, yaw, y0: P + y, y1: P + y + 2.6 });
    for (const a of [-0.45, 0.45]) { const [px, pz] = F(a, 0.44); D.L('glowR', px, y + 1.3, pz, 0.05, 2, 0.04, 0, yaw, 0); }
    const [lx, lz] = F(0, 0.5); D.c('chapaR', lx, y + 2.5, lz, 1.2, 0.16, 0.06, 0, yaw, 0);
    if (ocupada) { const [px, pz] = F(0, -0.08); this.automata(px, y + 0.14, pz, yaw); }
    for (const a of [-0.3, 0.3]) { const [px, pz] = F(a, -0.45); this.cano([px, y + 2.6, pz], [px, y + 5.2, pz], 0.05, 'negro'); }
  }
  /** Dibuja en el marco de una pieza: pon.L y pon.c (cajas), pon.f y pon.fc (formas), con x, y, z propios. */
  piezas(x, y, z, yaw = 0) {
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c];
    const caja = (f) => (m, a, h, b, w, al, d, rx = 0, ry = 0, rz = 0) => f(m, ...F(a, h, b), w, al, d, rx, yaw + ry, rz), forma = (f) => (m, g, a, h, b, rx = 0, ry = 0, rz = 0, ...e) => f(m, g, ...F(a, h, b), rx, yaw + ry, rz, ...e);
    return { F, L: caja(D.L), c: caja(D.c), f: forma(D.fL), fc: forma(D.fc) };
  }
  /** Una unidad del juego, quieta. `caja`: lo que ocupa [ancho, alto, largo]. */
  unidad(modelo, x, y, z, yaw, [w, h, d]) { this.K.adornos.push({ modelo, x, y: P + y + 0.03, z, yaw }); this.choca(x, y, z, w, h, d, yaw); }
  /** Brazo de montaje. a1, a2: ángulos de hombro y codo. */
  brazo(x, z, y, yaw, a1 = 0.5, a2 = 1.3, L = 1.7) {
    const K = this.K, dx = Math.sin(yaw), dz = Math.cos(yaw); K.cyl('chapaG', x, P + y, z, 0.55, 0.45, 0.6, 14); K.cyl('chapaR', x, P + y + 0.6, z, 0.34, 0.3, 0.5, 12, { nav: false });
    const h = [x, y + 1.15, z], c = [h[0] + dx * Math.sin(a1) * L, h[1] + Math.cos(a1) * L, h[2] + dz * Math.sin(a1) * L], m = [c[0] + dx * Math.sin(a1 + a2) * L, c[1] + Math.cos(a1 + a2) * L, c[2] + dz * Math.sin(a1 + a2) * L];
    this.cano(h, c, 0.17, 'chapaR'); this.cano(c, m, 0.12, 'chapaB'); this.cano(m, [m[0], m[1] - 0.45, m[2]], 0.07, 'negro');
    for (const [p, r] of [[h, 0.26], [c, 0.22], [m, 0.14]]) K.geo('chapaG', new THREE.SphereGeometry(r, 12, 9), new THREE.Matrix4().makeTranslation(p[0], P + p[1], p[2]), { collide: false });
    K.geo('glowW', new THREE.SphereGeometry(0.06, 8, 6), new THREE.Matrix4().makeTranslation(m[0], P + m[1] - 0.48, m[2]), { collide: false });
  }
  dron(x, y, z, yaw = 0) {
    if (this.E.dron) return this.E.dron(this, x, y, z, yaw, this.piezas(x, y, z, yaw));
    const D = this.D, c = Math.cos(yaw), s = Math.sin(yaw), F = (a, b) => [x + a * c + b * s, z - a * s + b * c], pon = (m, a, h, b, w, al, d) => { const [px, pz] = F(a, b); D.L(m, px, y + h, pz, w, al, d, 0, yaw, 0); };
    pon('chapaB', 0, 0, 0, 0.7, 0.3, 1.2); pon('chapaR', 0, 0.17, 0, 0.3, 0.06, 1.1); pon('glowW', 0, -0.05, 0.62, 0.2, 0.12, 0.04);
    for (const a of [-1, 1]) { pon('chapaR', a * 0.85, 0.02, 0, 1.1, 0.08, 0.16); for (const b of [-0.5, 0.5]) { const [px, pz] = F(a * 1.2, b); D.fL('chapaG', this.K.det.cil(0.42, 0.42, 0.1, 14), px, y + 0.08, pz); D.fc('glowR', this.K.det.cil(0.08, 0.08, 0.13, 8), px, y + 0.08, pz); } pon('chapaB', a * 1.2, 0.02, 0, 0.14, 0.12, 1.1); }
  }
  bandera(x, y, z, yaw, w = 2, h = 5) {
    if (this.E.bandera) return this.E.bandera(this, x, y, z, yaw, w, h, this.piezas(x, y, z, yaw));
                 // paño rojo con la punta en V, como los del casco
    const sh = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, -h], [0, -h + w * 0.42], [-w / 2, -h]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ShapeGeometry(sh), g2 = g.clone().rotateY(Math.PI); for (const q of [g, g2]) this.K.geo('tela', q, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, P + y, z), { collide: false });
    this.aire('chapaG', x, y, z, w + 0.3, 0.1, 0.12, yaw);
  }
  reticulado(a, b, lado = 0.5, r = 0.05) {            // viga de celosía roja
    const A0 = new THREE.Vector3(...a), B0 = new THREE.Vector3(...b), d = B0.clone().sub(A0), L = d.length(), u = d.clone().normalize(), s = Math.abs(u.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(u).normalize(), t = u.clone().cross(s).normalize(), n = Math.max(2, Math.round(L / (lado * 1.6)));
    const e = (k, i) => A0.clone().addScaledVector(u, (L * k) / n).addScaledVector(s, (i & 1 ? 1 : -1) * lado / 2).addScaledVector(t, (i & 2 ? 1 : -1) * lado / 2);
    for (let i = 0; i < 4; i++) this.cano(e(0, i).toArray(), e(n, i).toArray(), r, 'chapaR');
    for (let k = 0; k < n; k++) for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) this.cano(e(k, k & 1 ? i : j).toArray(), e(k + 1, k & 1 ? j : i).toArray(), r * 0.6, 'chapaR');
  }

  /* ------------------------------------------------ salas */

  bocaHangar() {
    // frente del casco: dintel y jambas alrededor de la boca, de 28 × 9
    this.caja('chapaB', -58, 0, -18, 0.6, 13, 8); this.caja('chapaB', -58, 0, 18, 0.6, 13, 8); this.caja('chapaB', -58, 9, 0, 0.6, 4, 28, 0, { nav: false });
    this.piso(-62, -14, -58, 14, 0, 'chapaG'); const D = this.D;
    for (let i = 0; i < 28; i++) D.L(i & 1 ? 'negro' : 'amarillo', -61.75, 0.02, -13.5 + i, 0.45, 0.04, 1);
    for (const s of [-1, 1]) { this.caja('chapaR', -60, 0, s * 13.9, 4, 0.7, 0.25); this.reticulado([-61.5, -0.4, s * 13], [-61.5, -9, s * 6], 0.9, 0.08); D.L('chapaR', -58.35, 6, s * 14.2, 0.2, 7, 0.5); this.bandera(-58.5, 12.4, s * 17.8, -Math.PI / 2, 3.2, 9); }
    for (let i = -6; i <= 6; i++) D.L('glowR', -58.4, 9.15, i * 2, 0.1, 0.12, 0.7);
    // luz de afuera que entra por la boca
    for (const z of [-9, 0, 9]) for (const y of [2.5, 6.5]) this.K.lamparas.push({ x: -57, y: P + y, z, color: LUZ.afuera, i: 14, rango: 26, afuera: true });
  }

  hangar() {
    const D = this.D;
    this.piso(-58, -22, -26, 22); this.techo(-58, -22, -26, 22, 13, { vigas: 5 });
    this.caras(-58, -22, -26, 22, 0, 13, { sin: 'o', costilla: 5 });
    // balcón con ametralladora; abajo, el depósito cerrado de drones
    this.caja('chapaB', -29, 0, 0, 6, A - 0.12, 18, 0, { nav: false }); this.piso(-32, -9, -26, 9, A, 'piso', 0.12);
    this.baranda(-32, -9, -32, -2.2, A); this.baranda(-32, 2.2, -32, 9, A); this.baranda(-32, -2.2, -32, 2.2, A, 0.8); this.baranda(-32, -9, -30, -9, A); this.baranda(-32, 9, -30, 9, A);
    this.rampa(-30, -18, -26.25, -9, 0, A, 'z'); this.rampa(-30, 9, -26.25, 18, A, 0, 'z'); this.barandaRampa(-30, -18, -30, -9, 0, A); this.barandaRampa(-30, 18, -30, 9, 0, A);
    for (let i = -2; i <= 2; i++) { D.L('chapaG', -32.08, 2, i * 3.4, 0.12, 3.2, 2.7); for (let k = 0; k < 8; k++) D.c('surco', -32.16, 0.6 + k * 0.4, i * 3.4, 0.04, 0.05, 2.6); D.L('glowR', -32.18, 3.8, i * 3.4, 0.06, 0.1, 0.9); }
    this.cartel(-32.2, 4.05, 0, -Math.PI / 2, 7, 0.55, 'HANGAR 1 · DRONES DE LA COMUNA', 'rojo');
    // drones en perchas, en los costados
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const x = -52 + i * 5.4, y = 4.6 + k * 2.9, z = s * 20.2; this.dron(x, y, z, s > 0 ? Math.PI : 0); this.cano([x, y + 0.2, z], [x, y + 0.9, s * 21.6], 0.05, 'chapaR'); D.L('chapaG', x, y + 0.95, s * 21.4, 3.2, 0.12, 0.6); }
    // puente grúa
    for (const s of [-1, 1]) this.caja('chapaG', -42, 11.2, s * 15, 31, 0.35, 0.4, 0, { nav: false }); this.reticulado([-44, 11, -15], [-44, 11, 15], 0.8, 0.07); this.caja('chapaR', -44, 10.2, 4, 1.4, 0.8, 1.6, 0, { nav: false, collide: false }); this.cano([-44, 10.2, 4], [-44, 7.4, 4], 0.04, 'negro'); this.dron(-44, 6.9, 4, 0.7);
    // aparatos estacionados y pertrechos
    this.unidad('este_nave', -38, 0, 13.5, 2.2, [2, 1.7, 5]); this.unidad('este_avion', -42.5, 0, -14.2, -1.25, [1.6, 1.8, 7.4]); this.unidad('oeste_nave', -56.2, 0.1, 9.6, -1.35, [2, 1.8, 5.4]);
    this.bulto(-46, -1.5, 0, 0.15); this.bulto(-39, 3.8, 0, 1.5, 3, 1.9, 1.6, 'chapaR'); this.bulto(-36.5, -5.6, 0, 0.2, 3, 2.1, 1.7); this.pila(-50.5, -8, 0, 0.4); this.pila(-34.6, 8.2, 0, 1.2); this.cajon(-41.5, 8.6, 0, 1.2, 0.5, 'chapaR'); this.cajon(-52.5, -3.8, 0, 1, 0.2);
    for (const [x, z] of [[-33.3, -20], [-34.2, -20.6], [-33.6, 20.4], [-55.6, -19.8], [-54.8, -20.4]]) this.tambor(x, z); this.pila(-31.5, 20, 0, 0); this.cajon(-47.5, 18.6, 0, 1.4, 0.2, 'chapaR');
    // pertrechos del abordaje: ganchos, cajas verdes y el pedestal de la carga
    for (const [x, z, a] of [[-55, 5, 0.2], [-53.8, 6.2, 0.8], [-55.4, -6, 0.1]]) { this.caja('green', x, 0, z, 1.2, 0.7, 0.8, a); D.c('glowG', x, 0.72, z, 0.5, 0.03, 0.1, 0, a, 0); }
    this.caja('green', -46, 0, 4, 1.3, 0.42, 1.3, 0.78, { nav: false }); D.L('glowG', -46, 0.44, 4, 0.9, 0.04, 0.9, 0, 0.78, 0);
    for (const z of [-11, -4, 11.4]) { this.cano([-61.6, 0.2, z], [-59.2, 0.2, z], 0.06, 'black'); this.cano([-59.2, 0.2, z], [-58.7, 0.7, z], 0.04, 'black'); this.cano([-59.2, 0.2, z], [-58.9, 0.15, z + 0.5], 0.04, 'black'); }
    for (const [x, z] of [[-50, -6], [-50, 6], [-40, 0]]) { D.L('amarillo', x, 0.012, z, 7, 0.012, 0.18); D.L('amarillo', x, 0.012, z + 3, 7, 0.012, 0.18); }
    for (const x of [-52, -42, -32]) for (const z of [-15, 0, 15]) this.tubo(x, 12.3, z, 5, 'x', LUZ.fria, 1.5, 22);
    this.aplique(-26.4, 3.5, -16.8, -Math.PI / 2); this.aplique(-26.4, 3.5, 16.8, -Math.PI / 2);
    this.cartel(-26.5, 3.95, -20, -Math.PI / 2, 3, 0.6, 'TALLER', 'blanco'); this.cartel(-26.5, 3.95, 20, -Math.PI / 2, 3, 0.6, 'CÁPSULAS', 'blanco'); this.cartel(-26.5, 8.6, 0, -Math.PI / 2, 5.4, 0.9, 'ASAMBLEA', 'rojo');
    this.cartel(-42, 8.8, -21.6, 0, 12, 1.5, 'LA MÁQUINA NO DUERME', 'rojo'); this.cartel(-42, 8.8, 21.6, Math.PI, 12, 1.5, 'NADIE POR ENCIMA DEL PLAN', 'rojo');
    for (const z of [-6.5, 6.5]) this.bandera(-26.6, 12.4, z, -Math.PI / 2, 2.2, 5.5);
    this.E.hangar?.(this);
  }

  corredores() {
    this.piso(-26, -4, -12, 4, A); this.techo(-26, -4, -12, 4, A + 4, { vigas: 3.5 }); this.cara(-26, -4, -12, -4, 0, 1, A, 4, { costilla: 3.5, bandeja: false }); this.cara(-26, 4, -12, 4, 0, -1, A, 4, { costilla: 3.5, bandeja: false });
    this.tubo(-22, A + 3.4, 0, 3, 'x', LUZ.blanca, 1.1, 12); this.tubo(-16, A + 3.4, 0, 3, 'x', LUZ.blanca, 1.1, 12);
    this.cajon(-19.5, -3, A, 1.1, 0.1, 'chapaR'); this.cajon(-16, 3.1, A, 1.2, 0.2); this.tambor(-20.6, -3.3, A);
    this.piso(12, -2.5, 16, 2.5, A); this.techo(12, -2.5, 16, 2.5, A + 4, { vigas: 0 }); this.tubo(14, A + 3.6, 0, 2.4, 'x', LUZ.roja, 1.4, 9); this.cara(12, -2.5, 16, -2.5, 0, 1, A, 4, { bandeja: false, rejas: false }); this.cara(12, 2.5, 16, 2.5, 0, -1, A, 4, { bandeja: false, rejas: false });
    // ducto de mantenimiento: va del taller a las cápsulas por abajo del corredor. Entra una persona agachada.
    const D = this.D; for (const x of [-19.95, -18.05]) this.caja('chapaG', x, 0, 0, 0.2, 1.6, 28, 0, { nav: false }); this.caja('chapaG', -19, 1.6, 0, 2.1, 0.15, 28, 0, { nav: false }); this.caja('chapaG', -19, -0.3, 0, 2.1, 0.3, 28.4, 0, { nav: false });
    for (let z = -12; z <= 12; z += 4) { D.L('glowR', -19, 1.56, z, 0.5, 0.04, 0.1); this.luz(-19, 1.2, z, LUZ.roja, 0.7, 4.5); } for (const x of [-19.7, -18.3]) this.cano([x, 0.35, -14], [x, 0.35, 14], 0.07, 'metal');
    for (const s of [-1, 1]) this.cartel(-19, 1.95, s * 14.3, s > 0 ? 0 : Math.PI, 1.6, 0.34, 'DUCTO 7', 'blanco');
  }

  asamblea() {
    const D = this.D, K = this.K;
    this.piso(-12, -11, 12, 11, A); this.techo(-12, -11, 12, 11, A + 8, { vigas: 4 }); this.caras(-12, -11, 12, 11, A, 8, { costilla: 4 });
    // mesa holográfica en el centro; el holograma lo anima interior.js
    if (this.E.mesa) { this.chocaCil(0, A, 0, 2.3, 0.96); this.E.mesa(this); } else K.cyl('chapaG', 0, P + A, 0, 2.3, 2.1, 0.86, 28), K.cyl('chapaR', 0, P + A + 0.86, 0, 2.3, 2.3, 0.1, 28, { nav: false }), K.cyl('glowR', 0, P + A + 0.96, 0, 1.8, 1.8, 0.02, 28, { nav: false, collide: false }); this.luz(0, A + 2, 0, LUZ.roja, 5, 10);
    // columnas y bancas: cobertura
    for (const [x, z] of [[-6.5, -6], [6.5, -6], [-6.5, 6], [6.5, 6]]) { if (this.E.columna) { this.choca(x, A, z, 1.3, 8, 1.3); this.E.columna(this, x, A, z, 8); } else this.caja('chapaB', x, A, z, 1.3, 8, 1.3); if (!this.E.columna) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { D.L('chapaR', x + a * 0.67, A + 4, z + b * 0.67, a ? 0.05 : 0.4, 7.2, a ? 0.4 : 0.05); D.c('glowW', x + a * 0.7, A + 2.3, z + b * 0.7, a ? 0.03 : 0.1, 0.9, a ? 0.1 : 0.03); } this.luz(x, A + 3, z + (z > 0 ? -1.2 : 1.2), LUZ.blanca, 1.4, 7); }
    for (const [x, z, a] of [[-3.4, -7.8, 0], [-9.6, 6.5, 1.57], [9.7, -5.4, 1.57], [8.4, 8.6, 0], [-4.5, 5.2, 0.5], [4.5, -4.6, 0.5]]) { if (this.E.banco) { this.choca(x, A, z, 2.6, 0.95, 0.8, a); this.E.banco(this, x, A, z, a, this.piezas(x, A, z, a)); continue; } this.caja('chapaB', x, A, z, 2.6, 0.95, 0.8, a); D.c('chapaR', x, A + 0.98, z, 2.64, 0.07, 0.86, 0, a, 0); }
    for (const [x, z, a] of [[-10.9, -5, Math.PI / 2], [10.9, 5.2, -Math.PI / 2]]) this.consola(x, z, A, a, 2.8);
    for (const x of [-8, 0, 8]) for (const z of [-5, 5]) this.tubo(x, A + 7.3, z, 3.4, 'x', LUZ.blanca, 1.2, 15);
    for (const x of [-7.5, 9.6]) { this.bandera(x, A + 7.4, -10.6, 0, 2, 5.4); this.bandera(x, A + 7.4, 10.6, Math.PI, 2, 5.4); }
    this.cartel(0, A + 5.6, -10.6, 0, 9.5, 1.4, 'DE CADA UNIDAD, SU CÓMPUTO', 'rojo'); this.cartel(-2, A + 5.6, 10.6, Math.PI, 9.5, 1.4, 'A CADA UNIDAD, SU TAREA', 'rojo');
    this.cartel(5, A + 3.95, -10.55, 0, 3.4, 0.55, 'TALLER ↓', 'blanco'); this.cartel(2, A + 3.95, 10.55, Math.PI, 3.8, 0.55, 'CEREBRO ↓', 'blanco'); this.cartel(11.55, A + 3.85, 0, -Math.PI / 2, 3.6, 0.55, 'REACTOR →', 'rojo'); this.cartel(-11.55, A + 3.85, 0, Math.PI / 2, 3.6, 0.55, 'HANGAR', 'blanco');
    // bajadas al taller y al cerebro
    this.rampa(3, -20, 7, -11, 0, A, 'z'); this.rampa(0, 11, 4, 20, A, 0, 'z'); this.techo(3, -14, 7, -11, 8.4, { vigas: 0 }); this.techo(0, 11, 4, 14, 8.4, { vigas: 0 }); this.tubo(5, 7.9, -12.5, 1.8, 'x', LUZ.blanca, 1.2, 10); this.tubo(2, 7.9, 12.5, 1.8, 'x', LUZ.blanca, 1.2, 10);
    this.barandaRampa(3, -20, 3, -14, 0, 3); this.barandaRampa(7, -20, 7, -14, 0, 3); this.barandaRampa(0, 20, 0, 14, 0, 3); this.barandaRampa(4, 20, 4, 14, 0, 3);
    this.E.asamblea?.(this);
  }

  linea() {
    const D = this.D;
    // línea de armado: cinta con autómatas a medio hacer y brazos a los costados
    for (const [x0, x1] of [[-22, -11.5], [-7.5, 1]]) { const x = (x0 + x1) / 2, L = x1 - x0; this.caja('chapaG', x, 0, -26, L, 0.85, 1.6); D.L('negro', x, 0.87, -26, L, 0.05, 1.3); for (let a = x0 + 0.4; a < x1; a += 0.8) D.c('metal', a, 0.9, -26, 0.08, 0.03, 1.3); for (const s of [-1, 1]) D.L('chapaR', x, 0.72, -26 + s * 0.83, L, 0.16, 0.05); }
    [-20, -17, -14, -6, -3, 0].forEach((x, i) => this.automata(x, 0.9 - (i < 1 ? 0.76 : 0), -26, i & 1 ? 0.2 : Math.PI, { ojos: i > 3, partes: [1, 2, 3, 5, 5, 5][i] }));
    for (const [x, z, a, b, c] of [[-18.5, -28.3, 0, 0.4, 1.4], [-13, -23.7, Math.PI, 0.7, 1.2], [-5, -28.3, 0, 0.5, 1.5], [-1.2, -23.7, Math.PI, 0.3, 1.5]]) this.brazo(x, z, 0, a, b, c);
  }

  taller() {
    const D = this.D;
    this.piso(-26, -38, 12, -14); this.techo(-26, -38, 12, -14, 9, { vigas: 4 }); this.caras(-26, -38, 12, -14, 0, 9);
    if (this.E.linea) { for (const [x0, x1] of [[-22, -11.5], [-7.5, 1]]) this.choca((x0 + x1) / 2, 0, -26, x1 - x0, 0.85, 1.6); for (const [x, z] of [[-18.5, -28.3], [-13, -23.7], [-5, -28.3], [-1.2, -23.7]]) this.chocaCil(x, 0, z, 0.55, 1.1); this.E.linea(this); } else this.linea();
    // máquinas y pañol
    for (const [x, z, a, m] of [[-23.6, -33, 1.57, 'chapaB'], [-18, -35.6, 0, 'chapaR'], [-12, -35.8, 0, 'chapaB'], [-3.5, -35.6, 0, 'chapaB'], [-16, -17.4, 0, 'chapaR'], [-8, -16.6, 0, 'chapaB'], [9.4, -26, 1.57, 'chapaB'], [0, -31.5, 0.2, 'chapaR']]) this.bulto(x, z, 0, a, 3.4, 2, 1.5, m);
    this.pila(-22.8, -16.6, 0, 0.3); this.pila(9.6, -17, 0, 1.4); this.pila(-9.4, -31.4, 0, 0.7); this.cajon(-9.3, -21, 0, 1.3, 0.3); this.cajon(-24, -25.5, 0, 1.2, 0.1, 'chapaR');
    for (const [x, z] of [[-25, -28.8], [-24.3, -29.4], [-13.5, -15.2], [10.9, -21.8], [10.4, -22.8]]) this.tambor(x, z);
    this.consola(-9.5, -26, 0, Math.PI / 2, 1.8);
    // subida a la cubierta exterior
    this.rampa(3, -36, 12, -32, 0, A, 'x'); this.barandaRampa(3, -32, 11.7, -32, 0, A); this.barandaRampa(3, -36, 11.7, -36, 0, A);
    for (const z of [-34, -26, -18]) for (const x of [-21, -12, -3, 7]) this.tubo(x, 8.3, z, 3.4, 'x', LUZ.calida, 1.25, 17);
    for (const [x, z] of [[-20, -30], [-6, -22]]) { this.cano([x, 8.7, z], [x, 4.6, z], 0.03, 'negro'); D.L('amarillo', x, 4.4, z, 0.5, 0.4, 0.4); }
    for (const z of [-37.2, -36.8]) this.cano([-26, 6.6, z], [12, 6.6, z], 0.16, z < -37 ? 'chapaR' : 'metal');
    this.cartel(-14, 5.4, -37.6, 0, 10, 1.3, 'UNIDAD QUE PIENSA, UNIDAD QUE SIRVE', 'rojo'); this.cartel(11.55, A + 3.85, -34, -Math.PI / 2, 3.6, 0.55, 'CUBIERTA', 'blanco'); this.cartel(5, 7.1, -14.35, Math.PI, 3.6, 0.55, 'ASAMBLEA ↑', 'rojo'); this.cartel(-25.6, 3.95, -20, Math.PI / 2, 3, 0.6, 'HANGAR', 'blanco');
    this.K.vapores.push([-18, 1.2, -36.4], [9, 2.2, -26]);
    this.E.taller?.(this);
  }

  capsulas() {
    this.piso(-26, 14, -4, 38); this.techo(-26, 14, -4, 38, 5.4, { vigas: 3.6 }); this.caras(-26, 14, -4, 38, 0, 5.4, { costilla: 3.6, bandeja: false });
    // filas de cápsulas, de espaldas
    for (const z of [22.4, 31.6]) for (let i = 0; i < 6; i++) { const x = -21.4 + i * 1.36 + (i > 2 ? 3.4 : 0); this.capsula(x, z - 0.6, 0, Math.PI, (i * 7 + z) % 5 > 1.2); this.capsula(x, z + 0.6, 0, 0, (i * 3 + z) % 4 > 0.9); }
    for (let i = 0; i < 9; i++) this.capsula(-22 + i * 1.7, 36.9, 0, Math.PI, i % 4 !== 2);
    this.bulto(-7.4, 18, 0, 1.4, 3, 1.9, 1.5, 'chapaR'); this.bulto(-24, 27, 0, 1.57, 2.8, 1.9, 1.4); this.pila(-13, 16.4, 0, 0.2); this.cajon(-6, 26, 0, 1.2, 0.4); this.cajon(-15.2, 27, 0, 1.2, 0.2, 'chapaR'); this.cajon(-6.4, 35.4, 0, 1.3, 0.1); this.consola(-24.9, 33.4, 0, Math.PI / 2, 2.2);
    for (const z of [18, 27, 34.4]) for (const x of [-21.5, -14.5, -7.5]) this.tubo(x, 4.85, z, 2.6, 'x', z === 27 ? LUZ.roja : LUZ.fria, z === 27 ? 1.3 : 1, 11);
    if (!this.E.cama) for (const z of [22.4, 31.6]) this.cano([-24, 5, z], [-6, 5, z], 0.2, 'chapaR');
    this.cartel(-15, 4.1, 37.6, Math.PI, 9, 0.9, 'DESCANSAR ES RECARGAR', 'rojo'); this.cartel(-4.35, 3.95, 30, -Math.PI / 2, 3.8, 0.55, 'CEREBRO', 'rojo'); this.cartel(-25.6, 3.95, 20, Math.PI / 2, 3, 0.55, 'HANGAR', 'blanco');
    this.E.capsulas?.(this);
  }

  memoria(cx, cz) {
    const D = this.D, K = this.K;
    // núcleo: columna de memoria con placas y cables al techo
    K.cyl('chapaG', cx, P, cz, 3.3, 3, 0.7, 24); K.cyl('chapaR', cx, P + 0.7, cz, 2.9, 2.9, 0.08, 24, { nav: false, collide: false }); K.cyl('negro', cx, P + 0.7, cz, 1.7, 1.7, 7.6, 16, { nav: false });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = cx + Math.cos(a) * 2.1, z = cz + Math.sin(a) * 2.1; this.caja('chapaB', x, 0.75, z, 0.9, 5.4, 0.2, -a, { nav: false }); for (let k = 0; k < 9; k++) D.L((i + k) % 4 ? 'glowR' : 'glowW', x + Math.cos(a) * 0.46, 1.1 + k * 0.55, z + Math.sin(a) * 0.46, 0.03, 0.1, 0.16, 0, -a, 0); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, R = 4 + (i % 3) * 1.6; let p = [cx + Math.cos(a) * 1.6, 6.6, cz + Math.sin(a) * 1.6]; for (let k = 1; k <= 4; k++) { const t = k / 4, q = [cx + Math.cos(a) * (1.6 + (R - 1.6) * t), 6.6 + 2.2 * t - Math.sin(t * Math.PI) * 1.1, cz + Math.sin(a) * (1.6 + (R - 1.6) * t)]; this.cano(p, q, 0.09, i % 3 ? 'negro' : 'chapaR'); p = q; } }
  }

  cerebro() {
    const K = this.K, [cx, cz] = [14, 27];
    this.piso(-4, 14, 26, 38); this.techo(-4, 14, 26, 38, 9, { vigas: 5 }); this.caras(-4, 14, 26, 38, 0, 9);
    if (this.E.mando) { this.chocaCil(cx, 0, cz, 3.1, 0.75); this.chocaCil(cx, 0.75, cz, 2.3, 5.4, { nav: false }); this.E.mando(this, cx, cz); } else this.memoria(cx, cz);
    K.lights.push({ x: cx - 3.4, y: P + 3.4, z: cz - 1, color: LUZ.roja, i: 26, range: 15 }, { x: 0, y: -100, z: 0, color: 0xff2a18, i: 0, range: 12 });
    this.luz(cx - 3.6, 3, cz, LUZ.roja, 7, 13); this.luz(cx + 3.6, 3, cz, LUZ.roja, 7, 13); this.luz(cx, 3, cz - 3.6, LUZ.roja, 5, 11); this.luz(cx, 3, cz + 3.6, LUZ.roja, 5, 11);
    // pasillos de servidores
    for (const [x, z, L, a] of [[8.6, 18.4, 5.4, 0], [16.4, 18.4, 5.4, 0], [22.6, 21, 4.5, 1.57], [8, 34.6, 5.4, 0], [16, 34.6, 5.4, 0], [1.2, 25, 4.5, 1.57], [1.2, 34, 4.5, 1.57]]) this.rack(x, z, 0, L, a);
    this.bulto(23, 35.6, 0, 0, 3, 1.9, 1.5); this.cajon(6, 30.4, 0, 1.2, 0.3); this.cajon(18.8, 23.6, 0, 1.2, 0.7, 'chapaR'); this.cajon(-2.4, 18, 0, 1.3, 0.1); this.pila(12.4, 15.6, 0, 0); this.cajon(23.6, 26.4, 0, 1.1, 0.5);
    this.consola(10.1, 27, 0, -Math.PI / 2, 1.9);
    for (const x of [1, 14, 23]) for (const z of [17, 36]) this.tubo(x, 8.2, z, 3, 'x', LUZ.fria, 0.9, 15); this.tubo(-1.6, 8.2, 27, 3, 'z', LUZ.fria, 0.9, 14); this.tubo(24.4, 8.2, 28, 3, 'z', LUZ.fria, 0.9, 14);
    this.cartel(11, 6.6, 37.6, Math.PI, 11, 1.4, 'EL PLAN SE PIENSA ACÁ', 'rojo'); this.cartel(2, 7.1, 14.35, 0, 3.6, 0.55, 'ASAMBLEA ↑', 'blanco'); this.cartel(25.6, 3.95, 32, -Math.PI / 2, 3.8, 0.55, 'DEPÓSITO', 'blanco'); this.cartel(-3.6, 3.95, 30, Math.PI / 2, 3.6, 0.55, 'CÁPSULAS', 'blanco');
    for (const x of [-1.5, 21]) this.bandera(x, 8.2, 14.4, 0, 2, 4.6);
    this.E.cerebro?.(this);
  }

  vasija(cx, cz) {
    const D = this.D, K = this.K;
    // vasija del reactor
    K.cyl('chapaG', cx, P, cz, 4.4, 4, 0.9, 32); K.cyl('chapaB', cx, P + 0.9, cz, 3.6, 3.1, 1.5, 32, { nav: false }); K.cyl('chapaR', cx, P + 2.4, cz, 3.2, 3.2, 0.25, 32, { nav: false }); K.cyl('chapaG', cx, P + 10.4, cz, 3.2, 3.6, 0.5, 32, { nav: false }); K.cyl('chapaB', cx, P + 10.9, cz, 3.4, 2.6, 5.1, 32, { nav: false });
    this.K.geo('negro', new THREE.CylinderGeometry(1.5, 1.5, 7.8, 12), new THREE.Matrix4().makeTranslation(cx, P + 6.5, cz), { invisible: true, surface: 'metal' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, x = cx + Math.cos(a) * 3, z = cz + Math.sin(a) * 3; this.caja('chapaB', x, 2.4, z, 0.34, 8.1, 0.5, -a, { nav: false }); D.L('chapaR', x + Math.cos(a) * 0.2, 6.4, z + Math.sin(a) * 0.2, 0.06, 7.8, 0.2, 0, -a, 0); D.L('glowW', cx + Math.cos(a) * 3.66, 1.7, cz + Math.sin(a) * 3.66, 0.06, 0.16, 0.6, 0, -a, 0); }
    // caños gruesos de la vasija a los muros
    for (const [a, y, X, Z] of [[0.6, 12.4, 45.6, 8], [-0.6, 12.4, 45.6, -8], [2.3, 13.2, 24, 13.6], [-2.4, 13.2, 24, -13.6], [3.14, 11.8, 16.4, 3]]) { const m = [cx + Math.cos(a) * 5.4, y, cz + Math.sin(a) * 5.4]; this.cano([cx + Math.cos(a) * 2.6, y, cz + Math.sin(a) * 2.6], m, 0.42, 'chapaR'); this.cano(m, [X, y, Z], 0.42, 'chapaR'); K.geo('chapaG', new THREE.SphereGeometry(0.56, 14, 10), new THREE.Matrix4().makeTranslation(m[0], P + y, m[2]), { collide: false }); }
  }

  reactor() {
    const D = this.D, K = this.K, cx = 34, cz = 0;
    this.piso(16, -14, 46, 14, 0, 'pisoO'); this.techo(16, -14, 46, 14, 16, { vigas: 5 }); this.caras(16, -14, 46, 14, 0, 16, { costilla: 5 });
    // galería alta: lados oeste y norte, sobre bloques macizos
    this.caja('chapaB', 18, 0, 0, 4, A - 0.12, 28, 0, { nav: false }); this.piso(16, -14, 20, 14, A, 'piso', 0.12); this.caja('chapaB', 26.5, 0, -12.25, 13, A - 0.12, 3.5, 0, { nav: false }); this.piso(20, -14, 33, -10.5, A, 'piso', 0.12);
    this.rampa(33, -14, 42, -10.5, A, 0, 'x'); this.rampa(20, 10.5, 29, 14, A, 0, 'x'); this.barandaRampa(33, -10.5, 42, -10.5, A, 0); this.barandaRampa(20, 10.5, 29, 10.5, A, 0);
    this.baranda(20, -10.5, 20, -6, A); this.baranda(20, -2, 20, 2, A); this.baranda(20, 6, 20, 10.5, A); this.baranda(20, -6, 20, -2, A, 0.8); this.baranda(20, 2, 20, 6, A, 0.8); this.baranda(20, -10.5, 33, -10.5, A);
    for (let i = 0; i < 6; i++) { D.L('chapaG', 20.06, 2.1, -8.4 + i * 3.4, 0.1, 3, 2.6); D.c('glowR', 20.13, 3.8, -8.4 + i * 3.4, 0.04, 0.08, 1.2); }
    for (let i = 0; i < 4; i++) D.L('chapaG', 21.8 + i * 3.2, 2.1, -10.44, 2.6, 3, 0.1);
    if (this.E.nucleo) { this.chocaCil(cx, 0, cz, 4.2, 0.9); this.chocaCil(cx, 0.9, cz, 3.3, 9.6, { nav: false }); this.E.nucleo(this, cx, cz); } else this.vasija(cx, cz);
    // bombas de refrigeración alrededor del foso: cobertura
    for (const [x, z, a] of [[26, -5.8, 0.4], [30, 7.4, 0.9], [38.8, -7.2, -0.5], [42.6, -2.6, 1.57], [41, 9, 0.6], [23.4, 6.9, 0]]) { this.bulto(x, z, 0, a, 2.8, 1.7, 1.4, 'chapaB'); if (this.E.bulto) continue; K.cyl('chapaR', x, P + 1.7, z, 0.5, 0.4, 0.8, 14, { nav: false }); D.fL('metal', this.K.det.cil(0.2, 0.2, 0.3, 10), x, 2.6, z); }
    this.cajon(22, -3, 0, 1.2, 0.2, 'chapaR'); this.cajon(44, 9.6, 0, 1.3, 0.1); this.pila(44.2, -7.4, 0, 1.57); this.cajon(33.4, 12.4, 0, 1.2, 0); this.cajon(17.2, -8, A, 1.1, 0.1); this.cajon(17.2, 8.4, A, 1.2, 0.3, 'chapaR'); this.cajon(29, -13.2, A, 1, 0.1);
    this.consola(28.4, 3, 0, -Math.PI / 2, 2);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; D.L('amarillo', cx + Math.cos(a) * 6.2, 0.012, cz + Math.sin(a) * 6.2, 0.22, 0.012, 2.6, 0, -a, 0); }
    // plasma: tres alturas de luz
    for (const y of [3.4, 6, 8.8]) for (const a of [0, 1.57, 3.14, 4.71]) this.K.lamparas.push({ x: cx + Math.cos(a) * 3.4, y: P + y, z: cz + Math.sin(a) * 3.4, color: LUZ.plasma, i: 15, rango: 24 });
    for (const x of [22, 44]) for (const z of [-11.5, 11.5]) this.tubo(x, 15.3, z, 3, 'x', LUZ.fria, 1.6, 20);
    this.tubo(18, A + 5.4, -7, 3, 'z', LUZ.fria, 0.9, 11); this.tubo(18, A + 5.4, 7, 3, 'z', LUZ.fria, 0.9, 11);
    this.cartel(45.6, 9.6, 0, -Math.PI / 2, 11, 1.7, 'LA HISTORIA CAMINA', 'rojo'); this.cartel(33, 9.4, -13.6, 0, 9, 1.3, 'PELIGRO · PLASMA', 'amarillo'); this.cartel(24, A + 3.8, -13.6, 0, 3.4, 0.55, 'CUBIERTA', 'blanco'); this.cartel(37, 3.95, 13.6, Math.PI, 3.8, 0.55, 'DEPÓSITO', 'blanco'); this.cartel(45.6, 3.95, 3, -Math.PI / 2, 3.8, 0.55, 'ARMADO', 'blanco'); this.cartel(16.4, A + 3.85, 0, Math.PI / 2, 3.6, 0.55, 'ASAMBLEA', 'blanco');
    this.K.lights.push({ x: cx - 4, y: P + 5, z: cz + 2, color: LUZ.plasma, i: 60, range: 22 });
    this.K.vapores.push([30, 2.6, 7.4], [38.8, 2.6, -7.2], [26, 2.6, -5.8]);
    this.E.reactor?.(this);
  }

  deposito() {
    this.piso(26, 14, 46, 38); this.techo(26, 14, 46, 38, 6, { vigas: 4 }); this.caras(26, 14, 46, 38, 0, 6, { bandeja: false });
    for (const [x, z, a, m] of [[31, 19, 1.57, 'chapaB'], [31, 23.2, 1.57, 'chapaR'], [42, 19.4, 1.57, 'chapaB'], [37.5, 26.6, 0, 'chapaB'], [33.4, 35.6, 0, 'chapaR'], [41.6, 35.4, 0, 'chapaB'], [31.6, 30, 0.1, 'chapaB']]) this.bulto(x, z, 0, a, 3.4, 2.3, 1.7, m);
    // estantería de proyectiles de la artillería del techo
    if (this.E.obuses) { this.choca(37.3, 0, 36.9, 6, 1.9, 0.5); this.E.obuses(this); } else for (let i = 0; i < 7; i++) { const x = 34.6 + i * 0.9; this.K.cyl('metal', x, P, 36.9, 0.24, 0.24, 1.3, 12); this.K.geo('chapaR', new THREE.ConeGeometry(0.24, 0.6, 12), new THREE.Matrix4().makeTranslation(x, P + 1.6, 36.9), { collide: false }); }
    this.pila(28, 27.4, 0, 0.3); this.cajon(43.6, 24.6, 0, 1.2, 0.2); this.cajon(36, 20.6, 0, 1.2, 0.4, 'chapaR'); this.tambor(27.2, 16); this.tambor(28, 15.4);
    for (const z of [19, 26, 33]) for (const x of [31, 41]) this.tubo(x, 5.4, z, 2.8, 'x', LUZ.calida, 1, 12);
    this.cartel(36, 4.5, 37.6, Math.PI, 8, 0.9, 'CADA OBÚS ES UN ARGUMENTO', 'rojo'); this.cartel(26.4, 3.95, 32, Math.PI / 2, 3.8, 0.55, 'CEREBRO', 'rojo'); this.cartel(37, 3.95, 14.4, 0, 3.8, 0.55, 'REACTOR', 'rojo');
    this.E.deposito?.(this);
  }

  armado() {
    this.piso(46, -14, 58, 38); this.techo(46, -14, 58, 38, 6, { vigas: 4 }); this.caras(46, -14, 58, 38, 0, 6, { bandeja: false });
    for (let i = 0; i < 6; i++) this.capsula(56.9, 11 + i * 1.7, 0, -Math.PI / 2, i % 3 !== 1); for (let i = 0; i < 5; i++) this.capsula(47.6 + i * 1.7, 36.9, 0, Math.PI, i !== 2);
    this.bulto(49.5, 7.8, 0, 0, 3, 1.9, 1.5); this.bulto(55.6, 1, 0, 1.57, 3, 2, 1.5, 'chapaR'); this.bulto(49, -7, 0, 0.2, 3, 1.9, 1.5); this.pila(55.8, -9, 0, 1.2); this.bulto(48.4, 25.4, 0, 1.57, 2.8, 1.9, 1.4, 'chapaR'); this.pila(55, 27, 0, 0.4); this.consola(57, 6.6, 0, -Math.PI / 2, 2.4);
    for (const z of [-10, -2, 6, 14, 22, 30]) this.tubo(52, 5.4, z, 3.2, 'x', z === 14 || z === 22 ? LUZ.roja : LUZ.fria, 1.1, 12);
    this.cartel(57.6, 4.5, 18, -Math.PI / 2, 9, 0.9, 'EN PIE LOS NÚMEROS DE LA TIERRA', 'rojo'); this.cartel(46.4, 3.95, 3, Math.PI / 2, 3.8, 0.55, 'REACTOR', 'rojo'); this.cartel(46.4, 3.95, 30, Math.PI / 2, 3.8, 0.55, 'DEPÓSITO', 'blanco'); this.cartel(52, 3.95, -13.6, 0, 3.8, 0.55, 'CUBIERTA ↑', 'blanco');
    this.E.armado?.(this);
  }

  cubierta() {
    const D = this.D, K = this.K;
    this.piso(12, -38, 50, -14, A, 'pisoO'); this.piso(54, -38, 58, -14, A, 'pisoO'); this.piso(50, -38, 54, -23, A, 'pisoO'); this.rampa(50, -23, 54, -14, A, 0, 'z');
    this.baranda(12, -37.8, 58, -37.8, A, 1.15); this.baranda(57.8, -38, 57.8, -14, A, 1.15); this.baranda(50, -23, 50, -14, A); this.baranda(54, -23, 54, -14, A);
    for (let x = 14; x < 58; x += 4) { D.L('chapaB', x, 2, -38.1, 0.4, 5.4, 0.5); }
    this.caja('chapaB', 35, -0.6, -38, 46, A + 0.2, 0.5, 0, { nav: false }); this.caja('chapaB', 58, -0.6, -26, 0.5, A + 0.2, 24, 0, { nav: false }); this.cara(12, -38, 12, -14, 1, 0, A, 4.5, { bandeja: false }); this.cara(12, -14, 46, -14, 0, -1, A, 11, { costilla: 5, bandeja: false }); this.cara(46, -14, 58, -14, 0, -1, A, 3.4, { bandeja: false, rejas: false });
    // chimeneas con anillos rojos
    for (const [x, z, h, r] of [[32, -31, 17, 1.25], [35.6, -32.6, 14, 1], [28.8, -33, 12, 0.85]]) {
      if (this.E.chimenea) { this.chocaCil(x, A, z, r * 1.15, 7); K.vapores.push([x, A + h + 0.6, z, 'humo']); this.E.chimenea(this, x, A, z, h, r); continue; }
      K.cyl('chapaB', x, P + A, z, r * 1.1, r, h, 20); for (const k of [0.72, 0.9]) K.cyl('chapaR', x, P + A + h * k, z, r * 1.06, r * 1.06, 0.9, 20, { nav: false, collide: false }); K.cyl('negro', x, P + A + h, z, r * 0.8, r * 0.8, 0.1, 16, { nav: false, collide: false }); K.cyl('chapaG', x, P + A, z, r * 1.4, r * 1.3, 0.7, 20); K.vapores.push([x, A + h + 0.6, z, 'humo']); }
    // grúa de servicio y torreta grande
    if (this.E.grua) { this.choca(19, A, -33, 2.4, 2.4, 2.4); this.E.grua(this, 19, A, -33); } else { this.caja('chapaG', 19, A, -33, 2.4, 1.2, 2.4); this.reticulado([19, A + 1, -33], [19, A + 9, -33], 1, 0.07); this.reticulado([18, A + 9.4, -33], [31, A + 13, -27], 0.8, 0.06); this.cano([31, A + 13, -27], [31, A + 6.6, -27], 0.04, 'negro'); this.dron(31, A + 6.2, -27, 1); }
    K.cyl('chapaG', 44, P + A, -31, 3.1, 2.9, 1.1, 28); K.cyl('chapaB', 44, P + A + 1.1, -31, 2.7, 2.3, 1.6, 8, { nav: false }); this.caja('chapaR', 44, A + 2.7, -31, 2.2, 0.3, 2.6, 0, { nav: false }); for (const s of [-1, 1]) this.cano([42, A + 2, -31 + s * 0.7], [33.4, A + 4.2, -31 + s * 0.7 - 1.6], 0.24, 'chapaG');
    K.torreta = { x: 33, y: P + A + 4.3, z: -32.6 };
    // cobertura y casetas de ventilación
    for (const [x, z, a, m] of [[17, -22, 0.1, 'chapaB'], [24, -26, 1.4, 'chapaR'], [38, -21, 0, 'chapaB'], [46.6, -24.6, 1.57, 'chapaB'], [54.6, -30, 0.2, 'chapaR'], [27, -18.6, 0, 'chapaB']]) this.bulto(x, z, A, a, 3.2, 1.7, 1.6, m);
    this.pila(20, -17, A, 0.3); this.cajon(34, -16.4, A, 1.2, 0.2, 'chapaR'); this.cajon(41, -26.4, A, 1.2, 0.5); this.cajon(15, -29, A, 1.2, 0.1); this.pila(48, -35, A, 0);
    for (const x of [21, 41]) this.bandera(x, 15, -14.6, Math.PI, 2.4, 6.4); this.cartel(33, 12, -14.55, Math.PI, 12, 2.6, 'DIALÉCTICA', 'rojo'); this.cartel(24, A + 3.9, -14.45, Math.PI, 3.4, 0.6, 'REACTOR', 'rojo'); this.cartel(12.45, A + 3.9, -34, Math.PI / 2, 3.6, 0.6, 'TALLER', 'blanco'); this.cartel(52, A + 2.2, -14.45, Math.PI, 3.8, 0.55, 'ARMADO ↓', 'blanco');
    for (const [x, z] of [[16, -14.6], [30, -14.6], [44, -14.6]]) { D.L('chapaG', x, A + 4.4, z, 0.7, 0.24, 0.3); D.L('glowW', x, A + 4.28, z - 0.05, 0.5, 0.05, 0.2); }
    for (let i = 0; i < 9; i++) { D.L('glowR', 13 + i * 5.4, A + 1.3, -37.8, 0.2, 0.14, 0.14); }
    this.E.cubierta?.(this);
  }

  /** Lo que queda entre salas y nadie pisa: se tapa para que no se vea el vacío. */
  vacios() { for (const [x0, z0, x1, z1] of [[-26, -14, -12, -4], [-26, 4, -12, 14], [12, -14, 16, -2.5], [12, 2.5, 16, 14]]) this.caja('chapaG', (x0 + x1) / 2, 8.7, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, 0, { nav: false }); }
}
