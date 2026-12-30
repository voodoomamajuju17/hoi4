import * as THREE from 'three';
import { makeNoise, lerp } from '../../../../shooter/src/battle/noise.js';
import { NUBES } from './suelo.js';
import { COSTA } from './costa.js';                      // faro, muelle, botes y barcos hundidos: los mapas con agua

/**
 * Lo construido: la granja, el puesto, los caseríos, la vía con el tren parado, alambrados y postes.
 * Todo se funde en una malla por lugar y usa un solo material: el dibujo de cada pared (chapa, ladrillo, tabla, teja)
 * sale de una cuenta en el sombreador, en metros, y se borra solo cuando queda más chico que un píxel.
 */
export const LISO = 0, CHAPA = 1, LADRILLO = 2, TABLA = 3, TEJA = 4, VIDRIO = 5, LUZ = 6, SILO = 7;
const hex = (h) => new THREE.Color(h);
export const C = { rojo: hex(0x73312c), rojoViejo: hex(0x6b3d32), verde: hex(0x3f5138), chapa: hex(0x8d938f), zinc: hex(0xa9ada8), oxido: hex(0x5e4438), ladrillo: hex(0x8c5440), crema: hex(0xb8a882), celeste: hex(0x7f98a0), blanco: hex(0xc4c0b2), madera: hex(0x6e5238), maderaVieja: hex(0x857a6a), oscuro: hex(0x25272a), cemento: hex(0x8f8b80), cementoOscuro: hex(0x6a675f), negro: hex(0x17181a), vidrio: hex(0x2a3a44), goma: hex(0x1d1d1d), luz: hex(0xffc873), planta: hex(0x5f9a48), amarillo: hex(0xb58a2a), hierro: hex(0x4a4643) };

class Obra {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.M = new THREE.Matrix4(); this.N = new THREE.Matrix3(); this._v = new THREE.Vector3(); this.giros = []; }
  /** Todo lo que se agregue queda en el marco de un lugar: x, z locales y giro. */
  en(x, y, z, giro = 0, e = 1) { this.M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(e, e, e)); return this; }
  _p(x, y, z, nx, ny, nz, u, v, c, mat, s = 1) { const q = this._v.set(x, y, z).applyMatrix4(this.M); this.pos.push(q.x, q.y, q.z); q.set(nx, ny, nz).transformDirection(this.M); this.nor.push(q.x * 127, q.y * 127, q.z * 127, 0); this.uv.push(u, v, mat); this.col.push(c.r * s, c.g * s, c.b * s); return this.pos.length / 3 - 1; }
  /** Cara de cuatro puntos en orden antihorario; u y v en metros. `pie` oscurece los dos primeros. */
  cara(mat, c, A, B, D, E, pie = 1) {
    const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = E[0] - A[0], by = E[1] - A[1], bz = E[2] - A[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
    const w = Math.hypot(ax, ay, az), h = Math.hypot(bx, by, bz), w2 = Math.hypot(D[0] - E[0], D[1] - E[1], D[2] - E[2]);
    const a = this._p(...A, nx, ny, nz, 0, 0, c, mat, pie), b = this._p(...B, nx, ny, nz, w, 0, c, mat, pie), d = this._p(...D, nx, ny, nz, (w + w2) / 2, h, c, mat), e = this._p(...E, nx, ny, nz, (w - w2) / 2, h, c, mat); this.idx.push(a, b, d, a, d, e);
  }
  /** Caja apoyada en y, centrada en x, z. `caras` elige: t techo, f piso, y los cuatro lados. */
  caja(mat, c, x, y, z, w, h, d, { pie = 1, techo = mat, ct = c, sin = '' } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    this.cara(mat, c, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], pie); this.cara(mat, c, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], pie);
    this.cara(mat, c, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], pie); this.cara(mat, c, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], pie);
    if (!sin.includes('t')) this.cara(techo, ct, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  }
  /** Barra entre dos puntos, de sección cuadrada. */
  barra(c, a, b, e, mat = LISO) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A).normalize(), u = new THREE.Vector3(0.13, 0.97, 0.2).cross(t).normalize().multiplyScalar(e / 2), v = t.clone().cross(u.clone().normalize()).multiplyScalar(e / 2), q = (P, i, j) => { const o = P.clone().addScaledVector(u, i).addScaledVector(v, j); return [o.x, o.y, o.z]; };
    for (const [i, j, k, l] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) this.cara(mat, c, q(A, k, l), q(A, i, j), q(B, i, j), q(B, k, l));
  }
  /** Cilindro o cono de eje vertical. */
  cil(mat, c, x, y, z, r0, r1, h, seg = 16, { tapa = false, pie = 1, desde = 0, hasta = Math.PI * 2 } = {}) {
    const inc = (r0 - r1) / Math.hypot(h, r0 - r1), k = h / Math.hypot(h, r0 - r1), b = this.pos.length / 3;
    for (let i = 0; i <= seg; i++) { const a = desde + ((hasta - desde) * i) / seg, s = Math.sin(a), q = Math.cos(a), u = a * Math.max(r0, r1); this._p(x + s * r0, y, z + q * r0, s * k, inc, q * k, u, 0, c, mat, pie); this._p(x + s * r1, y + h, z + q * r1, s * k, inc, q * k, u, h, c, mat); if (i) { const e = b + i * 2; this.idx.push(e - 2, e, e + 1, e - 2, e + 1, e - 1); } }
    if (tapa) { const m = this._p(x, y + h, z, 0, 1, 0, 0, 0, c, LISO); const e = this.pos.length / 3; for (let i = 0; i <= seg; i++) { const a = (Math.PI * 2 * i) / seg; this._p(x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1, 0, 1, 0, 0, 0, c, LISO); if (i) this.idx.push(m, e + i - 1, e + i); } }
  }
  /** Cilindro acostado sobre z. */
  tubo(mat, c, x, y, z, r, L, seg = 14) {
    const b = this.pos.length / 3; for (let i = 0; i <= seg; i++) { const a = (Math.PI * 2 * i) / seg, s = Math.sin(a), q = Math.cos(a); for (const e of [-1, 1]) this._p(x + s * r, y + q * r, z + (e * L) / 2, s, q, 0, a * r, e * L / 2 + L, c, mat, lerp(0.7, 1, q * 0.5 + 0.5)); if (i) { const e = b + i * 2; this.idx.push(e - 2, e - 1, e, e, e - 1, e + 1); } }
    for (const e of [-1, 1]) { const m = this._p(x, y, z + (e * L) / 2, 0, 0, e, 0, 0, c, LISO), k = this.pos.length / 3; for (let i = 0; i <= seg; i++) { const a = (Math.PI * 2 * i) / seg; this._p(x + Math.sin(a) * r, y + Math.cos(a) * r, z + (e * L) / 2, 0, 0, e, 0, 0, c, LISO); if (i) e > 0 ? this.idx.push(m, k + i, k + i - 1) : this.idx.push(m, k + i - 1, k + i); } }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor), 4, true));
    g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.uv, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }

  /* ------------------------------------------------ partes de edificio */

  /** Techo a dos aguas con cumbrera sobre z, alero y los dos tímpanos. */
  dosAguas(c, w, d, y, sube, { alero = 0.45, timpano, ct, mat = TEJA } = {}) {
    const a = w / 2 + alero, b = d / 2 + alero, y0 = y - (sube * alero) / (w / 2), y1 = y + sube, e = 0.12;
    this.cara(mat, c, [a, y0, b], [a, y0, -b], [0, y1, -b], [0, y1, b]); this.cara(mat, c, [-a, y0, -b], [-a, y0, b], [0, y1, b], [0, y1, -b]);
    for (const s of [-1, 1]) { this.cara(LISO, C.blanco, [s * a, y0 - e, s * b], [s * a, y0 - e, -s * b], [s * a, y0, -s * b], [s * a, y0, s * b]); for (const q of [-1, 1]) { const A = [q * a, y0 - e, s * b], B = [0, y1 - e, s * b], D = [0, y1, s * b], E = [q * a, y0, s * b]; q * s < 0 ? this.cara(LISO, C.blanco, A, B, D, E) : this.cara(LISO, C.blanco, B, A, E, D); } }
    const m = timpano ?? TABLA, k = ct ?? c, h = sube - 0.02;
    for (const s of [-1, 1]) { const z = (s * d) / 2, p = [this._p(-s * w / 2, y, z, 0, 0, s, 0, 0, k, m), this._p(s * w / 2, y, z, 0, 0, s, w, 0, k, m), this._p(0, y + h, z, 0, 0, s, w / 2, h, k, m)]; this.idx.push(...p); }
    this.caja(LISO, C.zinc, 0, y1 - 0.03, 0, 0.36, 0.12, d + alero * 2);
  }
  /** Hueco pegado a una pared: lado 'n','s','e','o', a `u` del centro. */
  hueco(lado, w, d, u, y, an, al, { mat = VIDRIO, c = C.vidrio, marco = C.blanco } = {}) {
    const s = lado === 's' || lado === 'e' ? 1 : -1, eje = lado === 'n' || lado === 's', q = (eje ? d : w) / 2 + 0.03, f = (e, h, L, H, K, m, o) => { const p = q + o; const P = (k, v) => (eje ? [e + s * k * L / 2, h + v * H, s * p] : [s * p, h + v * H, e - s * k * L / 2]); this.cara(m, K, P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)); };
    f(u, y - 0.12, an + 0.26, al + 0.24, marco, LISO, 0); f(u, y, an, al, c, mat, 0.02);
    if (mat === VIDRIO && an > 0.8) f(u, y, 0.07, al, marco, LISO, 0.04);
  }
}

const EDIFICIOS = {
  galpon(o, { ancho: w, largo: d, alto }, i) {
    const h = alto - 2, c = i % 2 ? C.verde : C.rojo, t = i % 2 ? C.rojoViejo : C.zinc; o.caja(LISO, C.cemento, 0, -0.6, 0, w + 0.5, 0.75, d + 0.5); o.caja(CHAPA, c, 0, 0.1, 0, w, h, d, { pie: 0.62, sin: 't' }); o.dosAguas(t, w, d, h + 0.1, 2, { timpano: CHAPA, ct: c, alero: 0.6 });
    for (const s of ['s', 'n']) { o.hueco(s, w, d, 0, 0.12, w * 0.42, 3.4, { mat: TABLA, c: C.maderaVieja, marco: C.blanco }); o.hueco(s, w, d, 0, h + 0.55, 1.1, 0.8, { marco: C.blanco }); }
    for (let k = 0; k < 4; k++) for (const s of ['e', 'o']) o.hueco(s, w, d, (k - 1.5) * (d / 4.4), 1.9, 1.5, 0.9);
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) { const z = (k - 1) * d * 0.28, x = q * w * 0.25, y = h + 0.1 + 1 + 0.05, m = 2 / (w / 2); const A = [x + 0.7, y - 0.7 * m * q, z + 1], B = [x + 0.7, y - 0.7 * m * q, z - 1], D = [x - 0.7, y + 0.7 * m * q, z - 1], E = [x - 0.7, y + 0.7 * m * q, z + 1]; o.cara(LISO, C.blanco, A, B, D, E); }
    for (const z of [-d * 0.25, d * 0.25]) { o.cil(LISO, C.zinc, 0, alto - 0.1, z, 0.42, 0.42, 0.6, 10); o.cil(LISO, C.zinc, 0, alto + 0.5, z, 0.62, 0.05, 0.35, 10); }
  },
  casa(o, { ancho: w, largo: d, alto }, i) {
    const h = alto - 2.5, c = [C.crema, C.blanco, C.celeste, C.ladrillo][i % 4], m = i % 4 === 3 ? LADRILLO : i % 2 ? TABLA : LISO, t = [C.rojo, C.rojoViejo, C.rojo, C.verde][(i * 3) % 4];
    o.caja(LISO, C.cemento, 0, -0.7, 0, w + 0.5, 0.95, d + 0.5); o.caja(m, c, 0, 0.2, 0, w, h, d, { pie: 0.7, sin: 't' }); o.dosAguas(t, w, d, h + 0.2, 2.3, { timpano: TABLA, ct: C.madera, alero: 0.55 });
    o.hueco('e', w, d, 0.4, 0.26, 1.05, 2.15, { mat: TABLA, c: C.rojoViejo }); for (const u of [-d * 0.32, d * 0.36]) o.hueco('e', w, d, u, 1.15, 1.35, 1.15);
    for (const u of [-d * 0.3, 0, d * 0.3]) o.hueco('o', w, d, u, 1.15, 1.2, 1.1); for (const s of ['n', 's']) { for (const u of [-w * 0.26, w * 0.26]) o.hueco(s, w, d, u, 1.15, 1.25, 1.15); o.hueco(s, w, d, 0, h + 0.75, 0.8, 0.8); }
    // galería, chimenea y tanquecito
    o.caja(TABLA, C.maderaVieja, w / 2 + 1.1, -0.1, 0.4, 2.2, 0.32, 5); for (const z of [-1.9, 2.7]) o.caja(LISO, C.madera, w / 2 + 2, 0.2, z, 0.16, 2.3, 0.16); o.cara(CHAPA, C.zinc, [w / 2 + 2.4, 2.45, 3.1], [w / 2 + 2.4, 2.45, -2.3], [w / 2, 3, -2.3], [w / 2, 3, 3.1]);
    o.caja(LADRILLO, C.ladrillo, -w * 0.22, h + 0.9, -d * 0.24, 0.75, 2.3, 0.75); o.caja(LISO, C.cementoOscuro, -w * 0.22, h + 3.2, -d * 0.24, 0.95, 0.14, 0.95);
  },
  cobertizo(o, { ancho: w, largo: d, alto: h }) {
    o.caja(LISO, C.cemento, 0, -0.5, 0, w + 0.3, 0.62, d + 0.3); o.caja(CHAPA, C.oxido, -w * 0.05, 0.1, 0, w * 0.9, h - 1, d, { pie: 0.65, sin: 't' }); const a = w / 2 + 0.4, b = d / 2 + 0.4;
    o.cara(CHAPA, C.chapa, [a, h - 0.85, b], [a, h - 0.85, -b], [-a, h, -b], [-a, h, b]); o.cara(LISO, C.oxido, [-a, h - 0.1, -b], [-a, h - 0.1, b], [-a, h, b], [-a, h, -b]); o.cara(LISO, C.oxido, [a, h - 1, b], [a, h - 1, -b], [a, h - 0.85, -b], [a, h - 0.85, b]);
    for (const s of [-1, 1]) o.cara(CHAPA, C.oxido, [s < 0 ? w / 2 * 0.8 : -w / 2, h - 0.9, s * d / 2], [s < 0 ? -w / 2 : w / 2 * 0.8, h - 0.9, s * d / 2], s < 0 ? [-w / 2, h - 0.1, -d / 2] : [w / 2 * 0.8, h - 0.75, d / 2], s < 0 ? [w / 2 * 0.8, h - 0.75, -d / 2] : [-w / 2, h - 0.1, d / 2]);
    o.hueco('e', w * 0.8, d, 0, 0.12, d * 0.5, 2.1, { mat: LISO, c: C.negro, marco: C.madera }); o.caja(TABLA, C.madera, w / 2 + 1.2, 0, d * 0.3, 1.2, 1, 1.2); o.caja(TABLA, C.maderaVieja, w / 2 + 1.1, 0, d * 0.05, 1, 0.8, 1);
  },
  silo(o, { ancho, alto }, i) {
    const r = ancho / 2 - 0.1, h = alto - 1.7, c = i % 2 ? C.zinc : C.blanco; o.cil(LISO, C.cemento, 0, -0.8, 0, r + 0.5, r + 0.5, 1.1, 20, { tapa: true }); o.cil(SILO, c, 0, 0.25, 0, r, r, h, 24, { pie: 0.7 }); o.cil(CHAPA, C.zinc, 0, h + 0.25, 0, r + 0.18, 0.5, 1.35, 24); o.cil(LISO, C.rojo, 0, h + 1.55, 0, 0.55, 0.35, 0.4, 10, { tapa: true });
    for (const s of [-0.28, 0.28]) o.barra(C.hierro, [r + 0.22, 0.2, s], [r + 0.22, h + 0.4, s], 0.09); for (let y = 0.6; y < h; y += 0.8) o.barra(C.hierro, [r + 0.22, y, -0.28], [r + 0.22, y, 0.28], 0.07);
    o.hueco('s', 2, r * 2 - 0.1, 0, 0.35, 1.1, 1.9, { mat: LISO, c: C.verde, marco: C.hierro }); if (i > 0) o.barra(C.zinc, [0, h + 1.8, 0], [8, h + (i % 2 ? 0.6 : 2.9), -3], 0.42);
  },
  tanque(o, { ancho, alto }) {
    const e = ancho / 2 - 0.5, y = alto - 4.2; for (const a of [-1, 1]) for (const b of [-1, 1]) { o.barra(C.hierro, [a * e, -0.4, b * e], [a * e * 0.72, y, b * e * 0.72], 0.22); o.caja(LISO, C.cemento, a * e, -0.5, b * e, 0.8, 0.65, 0.8); }
    for (const k of [0.33, 0.72]) for (const s of [-1, 1]) { const q = e * lerp(1, 0.72, k); o.barra(C.hierro, [-q, y * k, s * q], [q, y * k, s * q], 0.12); o.barra(C.hierro, [s * q, y * k, -q], [s * q, y * k, q], 0.12); }
    for (const s of [-1, 1]) { o.barra(C.hierro, [-e, 0.2, s * e], [e * 0.8, y * 0.7, s * e * 0.8], 0.07); o.barra(C.hierro, [s * e, 0.2, e], [s * e * 0.8, y * 0.7, -e * 0.8], 0.07); }
    o.cil(LISO, C.madera, 0, y, 0, 2.35, 2.35, 0.2, 18, { tapa: true }); o.cil(TABLA, C.oxido, 0, y + 0.2, 0, 2.05, 2.05, 2.8, 20); o.cil(CHAPA, C.zinc, 0, y + 3, 0, 2.3, 0.1, 1.15, 20); o.barra(C.hierro, [0, 0, 0], [0, y, 0], 0.3);
  },
  molino(o, { alto: h }) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.barra(C.zinc, [a * 1.35, -0.3, b * 1.35], [a * 0.16, h, b * 0.16], 0.14);
    for (let k = 1; k < 6; k++) { const q = lerp(1.35, 0.16, k / 6), y = (h * k) / 6, q0 = lerp(1.35, 0.16, (k - 1) / 6), y0 = (h * (k - 1)) / 6; for (const s of [-1, 1]) { o.barra(C.zinc, [-q, y, s * q], [q, y, s * q], 0.08); o.barra(C.zinc, [s * q, y, -q], [s * q, y, q], 0.08); o.barra(C.zinc, [-q0, y0, s * q0], [q, y, s * q], 0.05); o.barra(C.zinc, [s * q0, y0, -q0], [s * q, y, q], 0.05); } }
    o.caja(LISO, C.hierro, 0, h - 0.1, -0.1, 0.42, 0.42, 0.9); o.barra(C.zinc, [0, h + 0.1, -0.4], [0, h + 0.1, -2.6], 0.09); for (const s of [1, -1]) o.cara(LISO, C.rojo, [0, h - 0.45, -2.2 + (s < 0 ? -1.5 : 0)], [0, h - 0.45, -2.2 + (s < 0 ? 0 : -1.5)], [0, h + 0.75, -2.2 + (s < 0 ? 0.0 : -1.8)], [0, h + 0.75, -2.2 + (s < 0 ? -1.8 : 0)]);
    o.cil(LISO, C.cemento, 3, -0.4, 0.5, 1.7, 1.7, 1, 16); o.cil(LISO, C.cementoOscuro, 3, 0.35, 0.5, 1.5, 1.5, 0.05, 16, { tapa: true }); o.giros.push({ p: new THREE.Vector3(0, h + 0.1, 0.45).applyMatrix4(o.M), giro: Math.atan2(o.M.elements[8], o.M.elements[10]) });
  },
  estacion(o, { ancho: w, largo: d, alto }) {
    const h = alto - 2.2; o.caja(LISO, C.cemento, -1.2, -0.7, 0, w + 5, 1.15, d + 6); o.caja(LADRILLO, C.ladrillo, 0, 0.45, 0, w, h, d, { pie: 0.75, sin: 't' }); o.dosAguas(C.rojo, w, d, h + 0.45, 2, { timpano: LADRILLO, ct: C.ladrillo, alero: 0.7 });
    for (const s of ['e', 'o']) { for (let k = 0; k < 4; k++) { const u = (k - 1.5) * (d / 4.3), p = k === 1; o.hueco(s, w, d, u, p ? 0.5 : 1.35, p ? 1.5 : 1.3, p ? 2.4 : 1.4, p ? { mat: TABLA, c: C.verde } : {}); } } for (const s of ['n', 's']) for (const u of [-2, 2]) o.hueco(s, w, d, u, 1.35, 1.2, 1.4);
    // alero del andén, del lado de la vía
    o.cara(CHAPA, C.zinc, [-w / 2, 3.5, d / 2 + 1], [-w / 2, 3.5, -d / 2 - 1], [-w / 2 - 3.2, 3.15, -d / 2 - 1], [-w / 2 - 3.2, 3.15, d / 2 + 1].slice()); o.cara(CHAPA, C.zinc, [-w / 2 - 3.2, 3.12, d / 2 + 1], [-w / 2 - 3.2, 3.12, -d / 2 - 1], [-w / 2, 3.47, -d / 2 - 1], [-w / 2, 3.47, d / 2 + 1]);
    for (let k = 0; k < 5; k++) o.caja(LISO, C.verde, -w / 2 - 2.9, 0.45, (k - 2) * (d / 4), 0.18, 2.75, 0.18); o.caja(LADRILLO, C.ladrillo, 1.5, h + 1.2, d * 0.3, 0.8, 2.1, 0.8);
  },
  vivero(o, { ancho: w, largo: d, alto: h }) {
    const N = 12, n = 9, a = (k) => (k / N) * Math.PI, P = (k, z, e = 1) => [-Math.cos(a(k)) * (w / 2) * e, 0.35 + Math.sin(a(k)) * (h - 0.5) * e, z]; o.caja(LISO, C.cementoOscuro, 0, -0.6, 0, w + 0.5, 0.95, d + 0.5);
    for (let i = 0; i <= n; i++) { const z = -d / 2 + (d * i) / n; for (let k = 0; k < N; k++) o.barra(C.hierro, P(k, z), P(k + 1, z), 0.15); } for (const k of [2, 4, 6, 8, 10]) o.barra(C.hierro, P(k, -d / 2), P(k, d / 2), 0.1);
    for (const s of [-1, 0, 1]) { o.caja(LISO, C.oscuro, s * w * 0.27, 0.35, 0, 1.7, 0.7, d - 3); for (let i = 0; i < 11; i++) { const z = -d / 2 + 2.2 + (i * (d - 4.4)) / 10; o.cil(LUZ, C.planta, s * w * 0.27 + (i % 2 ? 0.3 : -0.3), 1.05, z, 0.42, 0.12, 0.85 + (i % 3) * 0.25, 6); } }
    const v = (o.vidrios ??= new Obra()); v.M.copy(o.M); for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) if ((k * 7 + i * 3) % 23) v.cara(VIDRIO, C.vidrio, P(k + 1, -d / 2 + (d * i) / n, 0.99), P(k, -d / 2 + (d * i) / n, 0.99), P(k, -d / 2 + (d * (i + 1)) / n, 0.99), P(k + 1, -d / 2 + (d * (i + 1)) / n, 0.99));
  },
  _bogies(o, L, y) { for (const s of [-1, 1]) for (const e of [-0.95, 0.95]) for (const q of [-0.75, 0.75]) { const z = s * (L / 2 - 2.1) + e; o.cara(LISO, C.goma, [q + Math.sign(q) * 0.1, y, z - 0.42 * Math.sign(q) * -1], [q + Math.sign(q) * 0.1, y, z + 0.42 * Math.sign(q) * -1], [q + Math.sign(q) * 0.1, y + 0.86, z + 0.42 * Math.sign(q) * -1], [q + Math.sign(q) * 0.1, y + 0.86, z - 0.42 * Math.sign(q) * -1]); } for (const s of [-1, 1]) o.caja(LISO, C.negro, 0, y + 0.25, s * (L / 2 - 2.1), 2, 0.5, 2.7); o.caja(LISO, C.oscuro, 0, y + 0.8, 0, 2.7, 0.3, L); for (const s of [-1, 1]) o.caja(LISO, C.negro, 0, y + 0.65, s * (L / 2 + 0.3), 0.35, 0.35, 0.7); },
  vagon(o, { ancho: w, largo: L, alto: h }, i) { const y = 0.35, c = [C.rojoViejo, C.verde, C.oxido][i % 3]; EDIFICIOS._bogies(o, L, y); o.caja(CHAPA, c, 0, y + 1.1, 0, w, h - 1.35, L - 0.3, { pie: 0.75, techo: CHAPA, ct: C.chapa }); for (const s of ['e', 'o']) o.hueco(s, w, L, 0, y + 1.25, 2.6, h - 1.75, { mat: TABLA, c: c.clone().multiplyScalar(0.72), marco: C.hierro }); },
  tolva(o, { ancho: w, largo: L, alto: h }) { const y = 0.35; EDIFICIOS._bogies(o, L, y); const a = w / 2, b = L / 2 - 0.2, y0 = y + 1.1, y1 = y + h - 0.4, e = 0.55; for (const s of [-1, 1]) { o.cara(CHAPA, C.oxido, [s * a * e, y0, s * b * 0.8], [s * a * e, y0, -s * b * 0.8], [s * a, y1, -s * b], [s * a, y1, s * b], 0.7); o.cara(CHAPA, C.oxido, [-s * a * e, y0, s * b * 0.8], [s * a * e, y0, s * b * 0.8], [s * a, y1, s * b], [-s * a, y1, s * b], 0.7); } o.cara(LISO, C.negro, [-a, y1 - 0.35, b], [a, y1 - 0.35, b], [a, y1 - 0.35, -b], [-a, y1 - 0.35, -b]); for (const s of [-1, 1]) { o.barra(C.hierro, [s * a, y1, -b], [s * a, y1, b], 0.16); o.barra(C.hierro, [-a, y1, s * b], [a, y1, s * b], 0.16); } for (let k = -2; k < 3; k++) { const z = k * L * 0.17; o.cil(LISO, C.cementoOscuro, (k % 2) * 0.3, y1 - 0.4, z, 1.1, 0.1, 0.6, 8); } },
  cisterna(o, { ancho: w, largo: L, alto: h }) { const y = 0.35, r = Math.min(w / 2, (h - 1.2) / 2) - 0.05; EDIFICIOS._bogies(o, L, y); o.tubo(LISO, C.zinc, 0, y + 1.1 + r, 0, r, L - 0.9, 18); for (const z of [-L * 0.3, 0, L * 0.3]) o.tubo(LISO, C.hierro, 0, y + 1.1 + r, z, r + 0.04, 0.16, 18); o.cil(LISO, C.zinc, 0, y + 1 + r * 2, 0, 0.5, 0.5, 0.5, 12, { tapa: true }); o.caja(LISO, C.amarillo, 0, y + 1.1 + r - 0.25, 0, r * 2 + 0.06, 0.5, L * 0.5, { sin: 't' }); },
  locomotora(o, { ancho: w, largo: L, alto: h }) {
    const y = 0.35; EDIFICIOS._bogies(o, L, y); o.caja(LISO, C.verde, 0, y + 1.1, -1.2, w * 0.78, h - 1.5, L - 5.2, { pie: 0.75 }); o.caja(LISO, C.verde, 0, y + 1.1, L / 2 - 2.6, w, h - 1.1, 2.9, { pie: 0.75, ct: C.oscuro }); o.caja(LISO, C.verde, 0, y + 1.1, L / 2 - 0.6, w * 0.8, 1.3, 1.1); o.caja(LISO, C.amarillo, 0, y + 1.35, -1.2, w * 0.78 + 0.06, 0.28, L - 5.2, { sin: 't' });
    for (const s of [-1, 1]) { o.cara(VIDRIO, C.vidrio, ...(s > 0 ? [[w / 2 + 0.03, y + 2.5, L / 2 - 1.6], [w / 2 + 0.03, y + 2.5, L / 2 - 3.6], [w / 2 + 0.03, y + 3.4, L / 2 - 3.6], [w / 2 + 0.03, y + 3.4, L / 2 - 1.6]] : [[-w / 2 - 0.03, y + 2.5, L / 2 - 3.6], [-w / 2 - 0.03, y + 2.5, L / 2 - 1.6], [-w / 2 - 0.03, y + 3.4, L / 2 - 1.6], [-w / 2 - 0.03, y + 3.4, L / 2 - 3.6]])); } o.cara(VIDRIO, C.vidrio, [-1.2, y + 2.6, L / 2 - 1.12], [1.2, y + 2.6, L / 2 - 1.12], [1.2, y + 3.4, L / 2 - 1.12], [-1.2, y + 3.4, L / 2 - 1.12]);
    for (const z of [-4.4, -2.2, 0]) { o.cil(LISO, C.oscuro, 0, y + h - 0.4, z, 0.62, 0.62, 0.18, 12, { tapa: true }); } o.cil(LISO, C.negro, 0.5, y + h - 0.4, 1.2, 0.2, 0.2, 0.6, 8, { tapa: true });
  },
};

/** Vía: balasto pintado en el suelo, durmientes y dos rieles. */
function via(o, mapa, z0, z1) {
  const P = mapa.vias, at = (z) => { const k = Math.min(P.length - 2, Math.max(0, (z - P[0].z) / 5 | 0)), t = (z - P[k].z) / 5; return [lerp(P[k].x, P[k + 1].x, t), Math.atan2(P[k + 1].x - P[k].x, 5)]; }; o.en(0, 0, 0);
  for (let z = z0; z < z1; z += 0.82) { const [x, g] = at(z), s = Math.sin(g), c = Math.cos(g), y = mapa.alto(x, z) + 0.02, q = (u, v, h) => [x + u * c + v * s, y + h, z - u * s + v * c]; o.cara(LISO, C.madera, q(-1.35, 0.14, 0.16), q(1.35, 0.14, 0.16), q(1.35, -0.14, 0.16), q(-1.35, -0.14, 0.16)); o.cara(LISO, C.madera, q(-1.35, 0.14, 0), q(1.35, 0.14, 0), q(1.35, 0.14, 0.16), q(-1.35, 0.14, 0.16), 0.6); }
  for (const lado of [-0.75, 0.75]) for (let z = z0; z < z1; z += 5) { const e = Math.min(z1, z + 5), A = at(z), B = at(e); o.barra(C.hierro, [A[0] + lado, mapa.alto(A[0], z) + 0.26, z], [B[0] + lado, mapa.alto(B[0], e) + 0.26, e], 0.12); }
}
/** Alambrado: postes y dos hilos. */
function alambrado(o, mapa, A, B, c = C.maderaVieja) { o.en(0, 0, 0); const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 3.4)); let a = null; for (let i = 0; i <= n; i++) { const x = lerp(A[0], B[0], i / n), z = lerp(A[1], B[1], i / n), y = mapa.alto(x, z); o.caja(LISO, c, x, y - 0.3, z, 0.15, 1.5, 0.15); if (a) for (const h of [0.55, 1.05]) o.barra(c, [a[0], a[1] + h, a[2]], [x, y + h, z], 0.06); a = [x, y, z]; } }
/** Poste de luz de madera. */
function poste(o, mapa, x, z, g) { o.en(x, mapa.alto(x, z), z, g); o.caja(LISO, C.madera, 0, -0.4, 0, 0.24, 8.4, 0.24); o.caja(LISO, C.madera, 0, 7.2, 0, 2.3, 0.16, 0.16); for (const s of [-1, -0.45, 0.45, 1]) o.caja(LISO, C.blanco, s, 7.36, 0, 0.12, 0.2, 0.12); o.caja(LISO, C.hierro, 0.3, 6, 0, 0.5, 0.8, 0.5); }

function material(U, vidrio) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...(vidrio ? { transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false } : {}) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aUv; varying vec3 vU; varying vec3 vQ; ${NUBES}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aUv; vQ = position; vNube = nube( position.xz );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vU; varying vec3 vQ; varying float vNube; uniform sampler2D tDetalle; float brillo = 0.;
// raya de ancho a cada paso p, que se funde en su promedio cuando no entra en un píxel
float raya( float x, float p, float a ) { float q = x / p, w = fwidth( q ), f = abs( fract( q ) - .5 ) * 2.; return mix( smoothstep( 1. - a - w * 2., 1. - a + w * 2., f ), a, smoothstep( .25, .6, w ) ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float id = floor( vU.z + .5 ); vec2 u = vU.xy; vec3 k = vec3( 1. );
  float mugre = texture2D( tDetalle, u / 9. + id * .37 ).g, mancha = texture2D( tDetalle, u.yx / 37. + id * .19 ).g;
  if ( id == 1. ) { float w = fwidth( u.x ) / .3; k *= mix( .78 + .42 * ( .5 + .5 * sin( u.x * 20.94 ) ), 1., smoothstep( .2, .55, w ) ) * ( 1. - .28 * raya( u.y, 2.4, .03 ) ); }
  else if ( id == 2. ) { float f = floor( u.y / .19 ); k *= 1.1 - .42 * max( raya( u.y, .19, .16 ), raya( u.x + mod( f, 2. ) * .2, .4, .08 ) ); }
  else if ( id == 3. ) k *= 1.06 - .45 * raya( u.x, .32, .1 );
  else if ( id == 4. ) k *= 1.1 - .34 * raya( u.x, .62, .16 ) - .2 * raya( u.y, 1.5, .05 );
  else if ( id == 5. ) { k *= .8 + .9 * smoothstep( .2, .8, fract( u.y * .7 + u.x * .35 ) ); brillo = .06; }
  else if ( id == 6. ) brillo = 1.3;
  else if ( id == 7. ) k *= 1.08 - .36 * raya( u.y, .85, .12 ) - .16 * raya( u.x, 1.6, .05 );
  if ( id < 4.5 || id > 6.5 ) k *= .5 + .5 * mugre + .5 * mancha;
  diffuseColor.rgb *= k;
}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube; totalEmissiveRadiance += diffuseColor.rgb * brillo;');
  };
  m.customProgramCacheKey = () => 'rts-obras' + (vidrio ? 'v' : ''); return m;
}

export class Obras {
  constructor(motor, mapa, tDetalle, U) {
    const g = (this.grupo = new THREE.Group()); g.name = 'obras'; motor.escena.add(g); const un = { tDetalle, uT: U.uT, tNubes: U.tNubes }, mat = material(un, false), { rnd } = makeNoise(555 + mapa.semilla);
    const lugares = new Map(), lugar = (k) => { if (!lugares.has(k)) lugares.set(k, new Obra()); return lugares.get(k); }, tren = new Set(['vagon', 'tolva', 'cisterna', 'locomotora']);
    const donde = (x, z) => (Math.abs(x) < 60 ? 'via' + (z < 145 ? 0 : z < 235 ? 1 : 2) : (x < 0 ? 'o' : 'e') + (z < 0 ? 'n' : 's'));
    mapa.casas.forEach((c, i) => { const o = lugar(donde(c.x, c.z)); let y = mapa.alto(c.x, c.z); if (!tren.has(c.tipo)) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y = Math.max(y, mapa.alto(c.x + a * c.ancho * 0.4, c.z + b * c.largo * 0.4) - 0.25); o.en(c.x, y, c.z, c.giro); (EDIFICIOS[c.tipo] ?? COSTA[c.tipo])?.(o, c, i); });
    for (const [k, a, b] of [['via1', mapa.vias[0].z + 2, 235], ['via2', 235, 330], ['via3', 330, mapa.borde]]) via(lugar(k), mapa, a, b);
    // alambrados en dos lados de cada rastrojo, y la línea de postes que acompaña al camino grande
    for (const t of mapa.trigo) { const o = lugar(donde(t.x, t.z).replace(/^via./, t.z < 0 ? 'on' : 'os')), c = Math.cos(t.giro), s = Math.sin(t.giro), q = (u, v) => [t.x + u * c + v * s, t.z - u * s + v * c], a = t.ancho / 2 + 1.5, b = (t.largo / 2 + 1.5) * Math.sign(t.z), l = Math.sign(t.x); alambrado(o, mapa, q(-a, b), q(a, b)); alambrado(o, mapa, q(-l * a, b), q(-l * a, -b * 0.2)); }
    { let d = 0; const P = mapa.caminos[0]; for (let k = 1; k < P.length; k++) { const dx = P[k].x - P[k - 1].x, dz = P[k].z - P[k - 1].z, L = Math.hypot(dx, dz); d += L; if (d < 34 || Math.abs(P[k].x) > 188) continue; const x = P[k].x + (dz / L) * 6.5, z = P[k].z - (dx / L) * 6.5; if (mapa.llano(x, z)) continue; d = 0; poste(lugar(P[k].x < 0 ? 'lo' : 'le'), mapa, x, z, Math.atan2(dx, dz) + (rnd() - 0.5) * 0.08); } }
    this.giros = []; let vidrios = null;
    for (const [k, o] of lugares) { if (!o.pos.length) continue; const m = new THREE.Mesh(o.geo(), mat); m.name = 'obra-' + k; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); this.giros.push(...o.giros); if (o.vidrios) vidrios = o.vidrios; }
    if (vidrios) { const m = new THREE.Mesh(vidrios.geo(), material(un, true)); m.name = 'vidrios'; m.renderOrder = 2; m.matrixAutoUpdate = false; g.add(m); }
    // aspas de los molinos: lo único que gira
    if (this.giros.length) {
      const o = new Obra(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), q = (r, w, z) => [s * r + c * w, c * r - s * w, z]; o.cara(LISO, C.zinc, q(0.45, 0.07, 0.05), q(0.45, -0.07, -0.05), q(1.75, -0.27, -0.09), q(1.75, 0.27, 0.09)); o.cara(LISO, C.chapa, q(0.45, -0.07, -0.05), q(0.45, 0.07, 0.05), q(1.75, 0.27, 0.09), q(1.75, -0.27, -0.09)); }
      const gi = o.geo(); this.aspas = this.giros.map((e) => { const m = new THREE.Mesh(gi, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.copy(e.p); m.rotation.set(0, e.giro, 0); m.castShadow = true; g.add(m); return m; }); for (const m of this.aspas) m.material = this.aspas[0].material;
    }
  }
  actualiza(t) { for (const m of this.aspas ?? []) m.rotation.z = -t * 1.3; }
}
