import * as THREE from 'three';
import { mat4 } from '../kit.js';
import { azar } from '../naturaleza.js';
import { vano, toldo, bloques, techoAnillos, farol, coche, una } from './piezas.js';

/**
 * URBE — arma una ciudad sobre el Kit: calles, veredas, manzanas de medianeras con patio, fachadas con relieve, techos, carteles, autos y
 * faroles. Todo sale de una ficha de estilo (`E`) y de nombres de material que cada ciudad define en `map.mats` (ver BASE).
 * El frente de un edificio es su lado −z local, como en `K.house`.
 */
const NADA = { nav: false, collide: false }, SIN = { nav: false };
export const Y0 = 4, PI2 = Math.PI / 2;

/** Materiales de cualquier ciudad: [material de la biblioteca, tinte, opciones] o { c, r, m, e, i, o } para uno liso. */
export const BASE = {
  calle: ['asphalt', 0x9a9a98], ace: ['concrete_floor', 0xb8b4ac], plaza: ['tile', 0xc9c0ae], pint: { c: 0xd8d6cc, r: 0.8 },
  m1: ['plaster', 0xd8cdb8], m2: ['plaster', 0xcbb490], m3: ['plaster', 0xb9b4a8], m4: ['brick', 0xffffff], m5: ['plaster', 0xa9b0ae],
  zoc: ['concrete', 0xb3ada0], corn: ['plaster', 0xe4ddcc], marc: { c: 0xd9d4c6, r: 0.6 }, post: ['wood', 0x4f6b52], made: ['wood', 0x6b4a30], puer: ['wood', 0x3f2c20], teja: ['corrugated', 0x9a4a2c], chap: { c: 0x8d9396, r: 0.5, m: 0.4 },
  vid: { c: 0x18232a, r: 0.12, m: 0.35 }, vidT: { c: 0x2a2f2e, r: 0.1, m: 0.2 }, vidC: { c: 0xcfc6ac, r: 0.8 }, vidL: { c: 0x2a1f12, r: 0.4, e: 0xffc070, i: 1.1 }, somb: { c: 0x15181a, r: 0.95 },
  reja: { c: 0x22262a, r: 0.55, m: 0.5 }, bron: { c: 0xa8843c, r: 0.35, m: 0.6 }, luzF: { c: 0x1c1710, r: 0.4, e: 0xffd9a0, i: 1.4 }, luzR: { c: 0x3a0c08, r: 0.7, e: 0xff5a30, i: 0.9 }, fueg: { c: 0x200800, e: 0xff8a2a, i: 5 },
  t1: { c: 0x8c2f28, r: 0.95 }, t2: { c: 0x2f5d50, r: 0.95 }, t3: { c: 0xd8cdb2, r: 0.95 }, a1: { c: 0x31424f, r: 0.35, m: 0.3 }, a2: { c: 0x8f8d86, r: 0.35, m: 0.3 }, a3: { c: 0x7b2c26, r: 0.35, m: 0.3 }, a4: { c: 0xd9d6cc, r: 0.35, m: 0.2 },
  verd: ['burlap', 0x5c8038], pano: { c: 0x3a6b3c, r: 0.95, doble: 1 }, fruta: { c: 0xc9772a, r: 0.9 }, agua: { c: 0x1f4a52, r: 0.08, m: 0.2 }, neg: { c: 0x1a1c1e, r: 0.7 }, dorado: { c: 0xd8a83c, r: 0.28, m: 0.7 }, marmol: { c: 0xe9e4d8, r: 0.35 }, tejaN: ['corrugated', 0x5a6268],
};

/** Ficha de estilo por defecto. Cada ciudad pisa lo que quiere. */
const FICHA = {
  muros: ['m1', 'm2', 'm3'], casa: ['plaster', 'plasterY'], trim: 'dark', pb: 3.9, piso: 3.2, pisos: [3, 5], paso: 3, vano: 'frances', w: 1.25, h: 2.2, sill: 0.35, tienda: 0.5, vidriera: ['vidriera'], toldo: 0.5, cornisa: true, linea: true, pilastra: 0, ciego: 0.04,
  techo: 'plano', tejado: 'teja', azotea: ['aire', 'antena'], casas: 0.24, frente: [8, 13], fondo: 11, luces: 0.06, cartel: 0.6, vertical: 0, hiedra: 0, escape: 0, bandera: 0.05, farol: 'gas',
};

export class Urbe {
  constructor(K, E = {}) { this.K = K; this.E = { ...FICHA, ...E }; this.r = azar(K.seed * 31 + 7); K.letreros ??= []; if (K.mode === 'pads') K.letreros = []; else K.letreros.length = 0; K.mallas = []; K.celda = 150; K.siluetas = []; this.y = Y0; this.G = 0; }
  get on() { return this.K.building; }
  el(L) { return L[(this.r() * L.length) | 0]; }
  en(a, b) { return a + (b - a) * this.r(); }
  marco(x, y, z, yaw) { return this.K.det.marco(x, y, z, yaw); }
  /** Pone una pieza de `piezas.js` en el marco `M`. */
  pon(M, L, cambia = null) { const D = this.K.det; for (const [m, g, capa = 'L'] of L) D.pieza(capa === 'c' ? 'cerca' : 'lejos', cambia?.[m] ?? m, g, M); }

  /* ------------------------------------------------------------- suelo */

  /** Paño de calle o de plaza. `alto` deja uno encima de otro sin que se peleen. */
  calzada(x, z, w, d, mat = 'calle', yaw = 0, alto = 0.05) {
    const K = this.K; K.slabs.push({ x, z, hx: w / 2, hz: d / 2, yaw, y: this.y + alto }); if (!this.on) return;
    K.geo(mat, new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 40)), Math.max(1, Math.round(d / 40))).rotateX(-PI2), mat4(x, this.y + alto, z, 0, yaw), { surface: 'concrete' });
  }
  vereda(x, z, w, d, yaw = 0, mat = 'ace') { this.K.slab(x, this.y, z, w, d, yaw, mat, 0.17); if (!this.on) return; const D = this.K.det.en(this.marco(x, this.y, z, yaw)); for (const s of [-1, 1]) { D.L('zoc', 0, 0.09, s * (d / 2 - 0.06), w + 0.04, 0.19, 0.18); D.L('zoc', s * (w / 2 - 0.06), 0.09, 0, 0.18, 0.19, d + 0.04); } }
  /** Línea punteada y sendas peatonales. */
  raya(x0, z0, x1, z1, { paso = 6, l = 3, w = 0.16, mat = 'pint' } = {}) {
    if (!this.on) return; const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.floor(L / paso);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; this.K.det.pieza('cerca', mat, una('raya' + l + w, () => bloques([[l, 0.012, w, 0, 0, 0]])), this.marco(x0 + (x1 - x0) * t, this.y + 0.062, z0 + (z1 - z0) * t, a)); }
  }
  cebra(x, z, largo, yaw = 0, ancho = 3) { if (!this.on) return; const n = Math.floor(largo / 1.1); const M = this.marco(x, this.y + 0.062, z, yaw), D = this.K.det.en(M); for (let i = 0; i < n; i++) D.c('pint', (i - (n - 1) / 2) * 1.1, 0, 0, 0.5, 0.012, ancho); }

  /** Todo el piso de la ciudad menos los `huecos` [x0, z0, x1, z1] (agua, lomas). */
  suelo(huecos = [], mat = 'calle', lim = 222) {
    const X = [...new Set([-lim, lim, ...huecos.flatMap((h) => [h[0], h[2]])])].filter((v) => Math.abs(v) <= lim).sort((a, b) => a - b), Z = [...new Set([-lim, lim, ...huecos.flatMap((h) => [h[1], h[3]])])].filter((v) => Math.abs(v) <= lim).sort((a, b) => a - b);
    for (let i = 0; i < X.length - 1; i++) { let z0 = null; for (let j = 0; j < Z.length; j++) { const cx = (X[i] + X[i + 1]) / 2, cz = j < Z.length - 1 ? (Z[j] + Z[j + 1]) / 2 : 0, agua = j === Z.length - 1 || huecos.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3]); if (!agua) z0 ??= Z[j]; else if (z0 != null) { this.calzada(cx, (z0 + Z[j]) / 2, X[i + 1] - X[i], Z[j] - z0, mat); z0 = null; } } }
  }
  /** Muelle de piedra entre dos puntos, con baranda. El agua queda a la izquierda de a→b. `pasos`: dónde se corta la baranda [distancia desde a, ancho, conEscalera]. */
  muelle(ax, az, bx, bz, pasos = [], { mat = 'zoc', baranda = 'reja' } = {}) {
    const K = this.K, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(-uz, ux), P = (d, e) => [ax + ux * d + uz * e, az + uz * d - ux * e], y = this.y, [cx, cz] = P(L / 2, 1.15);
    K.slabs.push({ x: cx, z: cz, hx: L / 2, hz: 1.5, yaw, y: y + 0.1, puente: true }); if (!this.on) return; K.box(mat, cx, y - 5, cz, L, 5.1, 2.9, yaw, SIN); const D = K.det.en(this.marco(cx, y, cz, yaw)); D.L('corn', 0, 0.06, -1.35, L, 0.16, 0.36);
    let d0 = 0; for (const [d, w, esc] of [...pasos, [L + 1, 2]].sort((a, b) => a[0] - b[0])) {
      const d1 = Math.min(L, d - w / 2), l = d1 - d0; if (l > 0.6) { const [x, z] = P(d0 + l / 2, 2.35), B = K.det.en(this.marco(x, y, z, yaw)); K.box(baranda, x, y + 0.1, z, l, 1.0, 0.16, yaw, { invisible: true }); for (const h of [0.55, 1.05]) B.L(baranda, 0, h, 0, l, 0.07, 0.09); const n = Math.max(1, Math.round(l / 2.2)); for (let i = 0; i <= n; i++) B.L(baranda, -l / 2 + (i * l) / n, 0.55, 0, 0.12, 1.05, 0.12); }
      if (esc) this.bajada(...P(d, 2.6), yaw, w - 0.4); d0 = d + w / 2;
    }
  }
  /** Rampa de piedra que baja del muelle al agua. (x, z): borde; baja hacia −z de su marco. */
  bajada(x, z, yaw, w = 2.4) {
    const K = this.K, F = K.frame(x, z, yaw), y = this.y, h = 2.5, l = 4.6, a = Math.atan2(h, l); for (let i = 0; i < 5; i++) { const [cx, cz] = F(0, -(i + 0.5) * (l / 5)); K.slabs.push({ x: cx, z: cz, hx: w / 2, hz: l / 10 + 0.1, yaw, y: y + 0.1 - ((i + 0.5) * h) / 5, puente: true }); }
    if (!this.on) return; const [cx, cz] = F(0, -l / 2); K.box('zoc', cx, y + 0.1 - h / 2 - 0.36, cz, w, 0.5, Math.hypot(l, h) + 0.3, yaw, { rx: -a, nav: false }); for (const s of [-1, 1]) { const [px, pz] = F(s * (w / 2 + 0.14), -l / 2); K.box('zoc', px, y - 4, pz, 0.28, 4.4, l, yaw, { collide: false, nav: false }); }
  }
  /** Puente a nivel de calle, de (x0, z0) a (x1, z1). */
  puente(x0, z0, x1, z1, ancho = 12, { mat = 'zoc', piso = 'calle', arcos = 2, baranda = 1.0 } = {}) {
    const K = this.K, L = Math.hypot(x1 - x0, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, yaw = Math.atan2(-(z1 - z0), x1 - x0), y = this.y; K.slabs.push({ x, z, hx: L / 2 + 0.6, hz: ancho / 2 - 0.3, yaw, y: y + 0.14, puente: true }); K.rects.push({ x, z, hx: L / 2, hz: ancho / 2, yaw, puente: true }); if (!this.on) return;
    K.box(mat, x, y - 0.75, z, L, 0.8, ancho, yaw, SIN); K.box(piso, x, y - 0.02, z, L + 0.6, 0.14, ancho - 0.8, yaw, SIN); const F = K.frame(x, z, yaw), D = K.det.en(this.marco(x, y, z, yaw)); for (const s of [-1, 1]) { K.box(mat, ...((q) => [q[0], y, q[1]])(F(0, s * (ancho / 2 - 0.2))), L, baranda, 0.4, yaw); D.L('corn', 0, baranda + 0.05, s * (ancho / 2 - 0.2), L + 0.1, 0.14, 0.56); D.L('corn', 0, -0.35, s * (ancho / 2 + 0.02), L, 0.2, 0.16); for (let i = 0; i <= 4; i++) D.L(mat, -L / 2 + (i * L) / 4, baranda * 0.6, s * (ancho / 2 - 0.2), 0.7, baranda * 1.35, 0.7); }
    for (let i = 1; i <= arcos; i++) K.box(mat, ...((q) => [q[0], y - 5, q[1]])(F(-L / 2 + (i * L) / (arcos + 1), 0)), 1.6, 4.5, ancho + 0.8, yaw, SIN);
  }
  /** Grilla de manzanas: `X` y `Z` son tramos [desde, hasta]; `f(i, j)` da las opciones de esa manzana o null para dejarla vacía. */
  grilla(X, Z, f, { vereda = 2.4, giro = 0 } = {}) { X.forEach(([x0, x1], i) => Z.forEach(([z0, z1], j) => { const o = f(i, j); if (!o) return; this.manzana((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - vereda * 2, z1 - z0 - vereda * 2, giro ? this.en(-giro, giro) : 0, { vereda, ...(o === true ? {} : o) }); })); }

  /* --------------------------------------------------------- fachadas */

  /**
   * Una cara de edificio. `M`: marco con el origen en la esquina de abajo, x a lo largo, afuera −z. `n0`: si es la primera de abajo.
   * `clase`: 'calle' (con comercio), 'patio' (ventanas simples) o 'lado'.
   */
  fachada(M, L, pisos, E, { clase = 'calle', planta = true, puerta = true, alto = 0 } = {}) {
    const D = this.K.det.en(M), r = this.r, patio = clase !== 'calle', y1 = planta ? E.pb : 0, n = Math.max(1, Math.round(L / E.paso)), b = L / n, m4_ = new THREE.Matrix4(), en = (x, y) => m4_.clone().makeTranslation(x, y, 0).premultiply(M);
    const tipo = patio ? E.vanoP ?? (E.vano === 'frances' ? 'guillotina' : E.vano) : E.vano, tipos = Array.isArray(tipo) ? tipo : [tipo], W = Math.min(E.w, b - 0.5), pinta = E.postigos ? { post: this.el(E.postigos) } : {};
    if (planta) {
      const ip = puerta && !patio ? (r() * n) | 0 : patio ? (r() * n * 1.6) | 0 : -1, com = !patio && r() < E.tienda, t = this.el(['t1', 't2', 't3']);
      if (!patio && E.zocalo !== false) D.L('zoc', L / 2, 0.36, -0.05, L, 0.72, 0.12);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * b; if (i === ip) { this.pon(en(x, 0.1), vano('puerta', 1.5, Math.min(2.7, E.pb - 0.9)), pinta); continue; }
        if (com) {
          const w = b - 0.5; this.pon(en(x, 0), vano(this.el(E.vidriera), w, E.pb - 1.0));
          if (r() < E.toldo) this.pon(en(x, E.pb - 0.62), [[t, toldo(w)]]);
          if (r() < E.cartel) this.letrero(M, x, E.pb - 0.42, -0.14, w, 0.62);
        } else if (r() > 0.12) { const h = Math.min(E.h, E.pb - 1.5); this.pon(en(x, 0.95), vano(patio ? 'chico' : tipos[0] === 'cortina' || tipos[0] === 'cinta' || tipos[0] === 'logia' ? 'moderno' : tipos[0], W, h), pinta); }
      }
      if (!patio && E.cornisa) D.L('corn', L / 2, E.pb - 0.02, -0.12, L + 0.1, 0.2, 0.34);
      if (com && E.vertical && r() < E.vertical) this.vertical(M, this.en(1, L - 1), E.pb + 0.6, Math.min(pisos * E.piso - 1, this.en(3, 6)));
    }
    const arriba = planta ? pisos - 1 : pisos;
    for (let f = 0; f < arriba; f++) {
      const y = y1 + f * E.piso, tp = tipos[f % tipos.length];
      if (tp === 'cinta') { D.L('vid', L / 2, y + 1.75, -0.03, L - 0.5, 1.7, 0.06); D.L('corn', L / 2, y + 0.8, -0.08, L, 0.2, 0.18); D.L('corn', L / 2, y + 2.68, -0.08, L, 0.16, 0.18); for (let i = 0; i <= n; i++) D.c('marc', Math.max(0.3, Math.min(L - 0.3, i * b)), y + 1.75, -0.08, 0.09, 1.7, 0.08); continue; }
      if (tp === 'cortina') { for (let i = 0; i < n; i++) this.pon(en((i + 0.5) * b, y), vano('cortina', b, E.piso), r() < E.luces ? { vid: 'vidL' } : null); continue; }
      for (let i = 0; i < n; i++) { if (r() < E.ciego * (patio ? 3 : 1)) continue; const cam = r() < E.luces ? { ...pinta, vid: 'vidL', vidC: 'vidL' } : pinta; this.pon(en((i + 0.5) * b, y + E.sill), vano(tp, W, Math.min(E.h, E.piso - E.sill - 0.45)), cam); if (E.clima && r() < E.clima) this.pon(en((i + 0.5) * b + W * 0.3, y + 0.05), [['chap', una('clima', () => bloques([[0.8, 0.5, 0.36, 0, 0.25, -0.2]]))], ['neg', una('climaR', () => bloques([[0.42, 0.4, 0.02, -0.1, 0.25, -0.39]])), 'c']]); }
      if (E.linea && !patio && f) D.L('corn', L / 2, y, -0.05, L, 0.12, 0.13);
    }
    const H = alto || y1 + arriba * E.piso;
    if (E.pilastra && !patio) for (let i = 0; i <= n; i += E.pilastra) { const x = Math.max(0.22, Math.min(L - 0.22, i * b)); D.L(E.pilar ?? 'corn', x, (H + y1) / 2, -0.09, 0.42, H - y1, 0.2); }
    if (E.hiedra && r() < E.hiedra) this.hiedra(M, L, H);
    if (E.escape && !patio && L > 7 && arriba > 1 && r() < E.escape) this.escape(M, L * this.en(0.35, 0.65), y1, arriba, E.piso);
    if (E.ropa && patio && arriba > 0 && r() < E.ropa) this.ropa(M, L, y1 + 1.6);
    if (!patio && r() < E.bandera && arriba > 0) { const x = this.el([b, L - b]); D.L('pano', x, y1 + 1.1 * E.piso, -0.42, 1.05, Math.min(5.4, E.piso * 1.7), 0.03); D.L('bron', x, y1 + 1.1 * E.piso + Math.min(2.8, E.piso * 0.87), -0.4, 1.3, 0.08, 0.08); }
  }
  hiedra(M, L, H) { const D = this.K.det, r = this.r, n = Math.round(L * 1.1); for (let i = 0; i < n; i++) { const x = this.en(0.4, L - 0.4), h = this.en(H * 0.25, H * 0.92), g = una('hoja' + (i % 3), () => bloques([...Array(9)].map((_, k) => [0.5 + ((k * 37) % 10) * 0.04, 0.16, 0.26, Math.sin(k * 2.4) * 0.3, -k * 0.34, -0.12 - ((k * 53) % 10) * 0.012, 0.5 + (k % 3) * 0.2, k * 0.7, k]))); D.pieza('lejos', 'verd', g, new THREE.Matrix4().makeTranslation(x, h, 0).premultiply(M)); if (r() < 0.3) D.pieza('lejos', 'verd', g, new THREE.Matrix4().makeTranslation(x + 0.3, H + 0.2, 0).premultiply(M)); } }
  escape(M, x, y0, n, p) { const D = this.K.det.en(M); for (let f = 0; f < n; f++) { const y = y0 + f * p; D.L('reja', x, y + 0.05, -0.62, 3.4, 0.07, 1.05); D.L('reja', x, y + 1.0, -1.12, 3.4, 0.05, 0.05); for (const s of [-1.7, 1.7]) { D.L('reja', x + s, y + 0.5, -1.12, 0.05, 1, 0.05); D.c('reja', x + s, y + 1, -0.6, 0.05, 0.05, 1); } for (let i = 1; i < 9; i++) D.c('reja', x - 1.7 + i * 0.38, y + 0.5, -1.12, 0.025, 0.95, 0.025); if (f < n - 1) for (const s of [-0.24, 0.24]) D.L('reja', x + (f % 2 ? -0.1 : 0.1), y + p / 2 + 0.05, -0.75 + s, 0.05, p * 1.16, 0.05, 0, 0, f % 2 ? 0.52 : -0.52); } }
  ropa(M, L, y) { const D = this.K.det.en(M); for (let f = 0; f < 2; f++) { D.c('reja', L / 2, y + f * 3, -0.9, L * 0.8, 0.015, 0.015); for (let i = 0; i < 6; i++) if (this.r() < 0.75) D.c(this.el(['t1', 't2', 't3', 'a4', 'a1']), L * (0.16 + i * 0.13), y + f * 3 - 0.4, -0.9, 0.55, 0.75, 0.03, this.en(-0.1, 0.1)); } }

  /** Cartel con texto sobre un muro: centro (x, y) en el marco `M`, que mira a −z. */
  letrero(M, x, y, z, w, h, texto = null) { this.K.letreros.push({ M: new THREE.Matrix4().makeTranslation(x, y, z).premultiply(M), w, h, t: texto }); this.K.det.en(M).L('neg', x, y, z + 0.06, w + 0.08, h + 0.08, 0.1); }
  /** Cartel vertical que sale del muro, con luz de los dos lados. */
  vertical(M, x, y, h) { const w = 0.95, D = this.K.det.en(M); D.L('neg', x, y + h / 2, -0.75, 0.2, h + 0.1, w + 0.1); D.L('reja', x, y + h * 0.85, -0.12, 0.08, 0.08, 0.3); for (const s of [-1, 1]) this.K.letreros.push({ M: new THREE.Matrix4().compose(new THREE.Vector3(x + s * 0.11, y + h / 2, -0.75), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -s * PI2, 0)), new THREE.Vector3(1, 1, 1)).premultiply(M), w, h, t: null, v: 1 }); }

  /* -------------------------------------------------------- edificios */

  /**
   * Cuerpo de edificio macizo. `caras`: { n, s, e, w } → 'calle' | 'patio' | null. `yb`: desde dónde arranca (los retirados van encima de otro).
   */
  edificio({ x, z, w, d, yaw = 0, pisos = 4, E = this.E, caras = { n: 'calle', s: 'patio' }, yb = 0, mat = null, techo = E.techo, esquina = false }) {
    const K = this.K, planta = yb === 0, H = (planta ? E.pb + (pisos - 1) * E.piso : pisos * E.piso) + 0.15, m = mat ?? this.el(E.muros), y = this.y + yb;
    if (planta) K.rects.push({ x, z, hx: w / 2, hz: d / 2, yaw }); if (!this.on) return H;
    K.box(m, x, y - (planta ? 0.3 : 0), z, w, H + (planta ? 0.3 : 0), d, yaw, planta ? {} : SIN);
    const B = this.marco(x, y, z, yaw), hw = w / 2, hd = d / 2, lado = { n: [-hw, -hd, 0, w], s: [hw, hd, Math.PI, w], e: [hw, -hd, -PI2, d], w: [-hw, hd, PI2, d] };
    for (const k in caras) if (caras[k]) { const [ax, az, a, L] = lado[k]; this.fachada(new THREE.Matrix4().multiplyMatrices(B, this.marco(ax, planta ? 0.17 : 0, az, a)), L, pisos, E, { clase: caras[k], planta, puerta: k === 'n' }); }
    this.techo(B, w, d, H, techo, E, m, esquina); return H;
  }

  techo(B, w, d, H, tipo, E, m, esquina) {
    const K = this.K, D = K.det, P = D.en(B), r = this.r, pone = (mat, g, y = H) => { const M = new THREE.Matrix4().makeTranslation(0, y, 0).premultiply(B); D.pieza('lejos', mat, g, M); K.geo(mat, g, M, { invisible: true, surface: 'concrete' }); };
    if (tipo === 'plano') {
      const p = E.pretil ?? 0.8; for (const s of [-1, 1]) { P.L(m, 0, H + p / 2, s * (d / 2 - 0.12), w, p, 0.24); P.L(m, s * (w / 2 - 0.12), H + p / 2, 0, 0.24, p, d); }
      if (E.cornisa) { P.L('corn', 0, H - 0.1, 0, w + 0.7, 0.34, d + 0.7); P.L('corn', 0, H + p + 0.05, 0, w + 0.12, 0.12, d + 0.12); } P.L('techo', 0, H + 0.04, 0, w - 0.3, 0.1, d - 0.3);
      for (const q of E.azotea) if (r() < 0.55) this.azotea(P, B, q, w, d, H + 0.08);
    } else if (tipo === 'mansarda') {
      P.L('corn', 0, H - 0.05, 0, w + 0.7, 0.36, d + 0.7); const h = Math.min(3.1, Math.min(w, d) * 0.4); pone(E.tejado, techoAnillos(w, d, [[0.05, 0.1], [-0.75, h * 0.86], [-1.3, h]]));
      const n = Math.max(1, Math.round(w / E.paso)); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const X = -w / 2 + ((i + 0.5) * w) / n; if (Math.abs(X) > w / 2 - 1) continue; P.L('corn', X, H + 1.1, s * (d / 2 - 0.42), 1.15, 1.75, 0.8); P.L(E.tejado, X, H + 2.06, s * (d / 2 - 0.45), 1.35, 0.16, 1.05); P.L('vid', X, H + 1.12, s * (d / 2 - 0.0), 0.78, 1.25, 0.05); }
      for (const s of [-1, 1]) if (r() < 0.7) { P.L(m, s * (w / 2 - 0.5), H + h * 0.7 + 0.3, 0, 0.6, h * 1.2, 1.5); for (const q of [-0.4, 0.1, 0.5]) P.c('teja', s * (w / 2 - 0.5), H + h * 1.35 + 0.3, q, 0.26, 0.4, 0.26); }
      if (esquina && E.cupula) this.cupula(B, (esquina === 'i' ? -1 : 1) * (w / 2 - 1.9), H, -d / 2 + 1.9, 2.1, E.tejado);
    } else if (tipo === 'cuatro' || tipo === 'dos') {
      const L = Math.min(w, d), h = L * (E.pendiente ?? 0.28), v = E.alero ?? 0.55; P.L('corn', 0, H + 0.02, 0, w + v * 1.5, 0.16, d + v * 1.5);
      if (tipo === 'cuatro') pone(E.tejado, techoAnillos(w, d, [[v, 0.08], [-L / 2, h]]));
      else { const q = d / 2 + v, g = una(`dos${w.toFixed(1)},${d.toFixed(1)},${h.toFixed(2)},${v}`, () => { const s = new THREE.Shape([[-q, 0], [q, 0], [q, 0.14], [0, h + 0.14], [-q, 0.14]].map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false }).translate(0, 0, -w / 2 - 0.15).rotateY(PI2); }); pone(E.tejado, g); }
      if (r() < 0.5) P.L(m, this.en(-0.3, 0.3) * w, H + h * 0.8, d * 0.18, 0.7, h * 1.1, 0.7);
      if (E.tejas !== false) { const n = Math.floor(w / 0.62); for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * (w / n), a = Math.atan2(h, d / 2 + v), l = Math.hypot(h, d / 2 + v) * (tipo === 'dos' ? 1 : Math.min(1, (w / 2 - Math.abs(X) + v) / (L / 2 + v))); if (l < 0.6) continue; for (const s of [-1, 1]) P.c(E.tejado, X, H + 0.16 + Math.sin(a) * l * 0.5, s * (d / 2 + v - Math.cos(a) * l * 0.5), 0.16, 0.09, l, s * a); } }
    } else if (tipo === 'pagoda') {
      const h = Math.min(w, d) * 0.26 + 0.6; P.L('made', 0, H + 0.1, 0, w + 0.7, 0.26, d + 0.7); pone(E.tejado, techoAnillos(w, d, [[1.25, 0.3, 0.75], [0.5, 0.42, 0.25], [-0.6, 0.95], [-Math.min(w, d) * 0.36, h + 0.2], [-Math.min(w, d) / 2 + 0.12, h + 0.95]]));
      const l = Math.max(0.6, Math.abs(w - d)); P.L('zoc', 0, H + h + 1.05, 0, w > d ? l + 0.5 : 0.4, 0.42, w > d ? 0.4 : l + 0.5); if (E.kawara !== false) for (const s of [-1, 1]) P.L('dorado', w > d ? s * (l / 2 + 0.3) : 0, H + h + 1.4, w > d ? 0 : s * (l / 2 + 0.3), 0.3, 0.6, 0.3);
      const n = Math.floor(w / 0.7); for (let i = 0; i < n; i++) for (const s of [-1, 1]) P.c('made', -w / 2 + ((i + 0.5) * w) / n, H + 0.28, s * (d / 2 + 0.55), 0.12, 0.14, 1.1);
    } else if (tipo === 'chapa') {
      pone(this.el(E.chapas ?? ['corr', 'corrR', 'corrB']), una(`chapa${w.toFixed(1)},${d.toFixed(1)}`, () => bloques([[w + 0.9, 0.08, d + 0.9, 0, 0.25, 0, 0.07, 0, 0.03]]))); for (const q of E.azotea) if (r() < 0.4) this.azotea(P, B, q, w * 0.8, d * 0.8, H + 0.35);
    } else if (tipo === 'sierra') {
      const n = Math.max(1, Math.round(w / 6)), l = w / n, g = una(`sierra${l.toFixed(2)},${d.toFixed(1)}`, () => { const s = new THREE.Shape([[-l / 2, 0], [l / 2, 0], [l / 2, 0.2], [-l / 2, l * 0.42]].map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); });
      for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * l; D.pieza('lejos', E.tejado, g, new THREE.Matrix4().makeTranslation(X, H, 0).premultiply(B)); P.L('vid', X - l / 2 - 0.02, H + l * 0.24, 0, 0.05, l * 0.3, d - 0.6); }
    } else if (tipo === 'retiro') { P.L('corn', 0, H, 0, w + 0.4, 0.3, d + 0.4); P.L('techo', 0, H + 0.1, 0, w - 0.2, 0.1, d - 0.2); }
  }
  cupula(B, x, y, z, R, mat) { const D = this.K.det, g = una('cupula' + R, () => new THREE.LatheGeometry([[R * 1.12, 0], [R * 1.12, 0.3], [R, 0.35], [R * 0.98, 1.0], [R * 0.86, 1.9], [R * 0.6, 2.8], [R * 0.24, 3.4], [R * 0.2, 4.1], [0.05, 4.4], [0.03, 5.6]].map(([a, b]) => new THREE.Vector2(a, b)), 16).deleteAttribute('uv')), t = una('tambor' + R, () => new THREE.CylinderGeometry(R, R, 2.4, 16).translate(0, 1.2, 0).deleteAttribute('uv')); const M = (h) => new THREE.Matrix4().makeTranslation(x, y + h, z).premultiply(B); D.pieza('lejos', 'corn', t, M(0)); D.pieza('lejos', mat, g, M(2.4)); }

  azotea(P, B, q, w, d, y) {
    const x = this.en(-0.3, 0.3) * w, z = this.en(-0.3, 0.3) * d, D = this.K.det, F = (g, m) => D.pieza('lejos', m, g, new THREE.Matrix4().makeTranslation(x, y, z).premultiply(B));
    if (q === 'tanque') { F(una('tanqueA', () => new THREE.CylinderGeometry(1.25, 1.3, 2.4, 14).translate(0, 3.6, 0).deleteAttribute('uv')), 'made'); F(una('tanqueT', () => new THREE.ConeGeometry(1.5, 1, 14).translate(0, 5.3, 0).deleteAttribute('uv')), 'neg'); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) P.L('reja', x + a, y + 1.2, z + b, 0.12, 2.4, 0.12); for (const k of [0, 1]) P.c('reja', x, y + 1.3, z + (k ? 0.8 : -0.8), 2, 0.08, 0.06, 0, 0, k ? 0.8 : -0.8); }
    else if (q === 'aire') { for (let i = 0; i < 2; i++) { P.L('chap', x + i * 1.9 - 0.9, y + 0.55, z, 1.5, 1.1, 1.3); P.c('neg', x + i * 1.9 - 0.9, y + 1.11, z, 1, 0.03, 1); } P.c('chap', x, y + 0.2, z + 1.4, 3.6, 0.3, 0.4); }
    else if (q === 'antena') { P.L('reja', x, y + 2.2, z, 0.07, 4.4, 0.07); for (const [h, l] of [[4.2, 1.1], [3.8, 1.4], [3.4, 1.7]]) P.c('reja', x, y + h, z, l, 0.03, 0.03, 0, 0.6); }
    else if (q === 'casilla') { P.L('m3', x, y + 1.3, z, 2.8, 2.6, 2.6); P.L('techo', x, y + 2.68, z, 3.1, 0.14, 2.9); P.c('puer', x, y + 1.1, z - 1.33, 0.95, 2.1, 0.05); }
    else if (q === 'solar') { for (let i = 0; i < 3; i++) { P.L('panel', x + (i - 1) * 2.1, y + 0.7, z, 1.9, 0.06, 1.3, 0.5); P.c('chap', x + (i - 1) * 2.1, y + 0.35, z + 0.3, 0.06, 0.7, 0.06); } }
    else if (q === 'huerta') { for (let i = 0; i < 3; i++) { P.L('made', x, y + 0.22, z + (i - 1) * 1.5, Math.min(5, w * 0.5), 0.44, 0.9); for (let k = 0; k < 6; k++) P.L('verd', x - 2 + k * 0.78, y + 0.62 + (k % 2) * 0.12, z + (i - 1) * 1.5, 0.6, 0.55, 0.66, 0.3, k, 0.2); } }
    else if (q === 'parabola') { P.L('chap', x, y + 0.5, z, 0.12, 1, 0.12); D.pieza('lejos', 'a4', una('parab', () => new THREE.SphereGeometry(0.7, 12, 5, 0, Math.PI * 2, 0, 1).applyMatrix4(mat4(0, 1.2, 0, 2.3, 0, 0)).deleteAttribute('uv')), new THREE.Matrix4().makeTranslation(x, y, z).premultiply(B)); }
    else if (q === 'barril') { for (let i = 0; i < 3; i++) F(una('barril' + i, () => new THREE.CylinderGeometry(0.55, 0.55, 1.2, 12).translate(i * 1.3 - 1.3, 0.6, (i % 2) * 0.4).deleteAttribute('uv')), i === 1 ? 'a1' : 'neg'); }
    else if (q === 'banda') { P.L('neg', x, y + 1.6, -d / 2 + 0.2, Math.min(w - 1, 8), 2.4, 0.2); this.letrero(B, x, y + 1.6, -d / 2 + 0.08, Math.min(w - 1.2, 7.8), 2.2); for (const s of [-1, 1]) P.c('reja', x + s * 2.4, y + 0.6, -d / 2 + 0.7, 0.08, 1.8, 0.08, -0.5); }
  }

  /** Torre con retiros: cuerpos cada vez más finos y un remate. */
  torre({ x, z, w, d, yaw = 0, pisos = 12, E = this.E, mat = null, cuerpos = 3, remate = 'aguja' }) {
    const m = mat ?? this.el(E.muros), todas = { n: 'calle', s: 'calle', e: 'calle', w: 'calle' }; let yb = 0, k = 1;
    for (let i = 0; i < cuerpos; i++) { const p = Math.max(2, Math.round((pisos * (i ? 0.62 ** i : 1)) / (cuerpos > 1 ? 1.9 : 1))); yb += this.edificio({ x, z, w: w * k, d: d * k, yaw, pisos: p, E, caras: todas, yb, mat: m, techo: i === cuerpos - 1 && remate === 'plano' ? 'plano' : 'retiro' }); k *= 0.78; }
    if (!this.on) return; const P = this.K.det.en(this.marco(x, this.y + yb, z, yaw)), l = w * k; k = Math.min(w, d) * k * 0.7;
    if (remate === 'aguja') { P.L('corn', 0, 1, 0, k, 2, k); P.L('corn', 0, 2.8, 0, k * 0.66, 1.8, k * 0.66); P.L('chap', 0, 5, 0, k * 0.36, 3, k * 0.36); P.fL('chap', this.K.det.cil(0.35, 0.03, 9, 8), 0, 10.6, 0); }
    else if (remate === 'corona') { for (let i = 0; i < 4; i++) P.L('luzF', 0, 0.6 + i * 1.1, 0, l * (1 - i * 0.18), 0.12, l * (1 - i * 0.18)); P.L('chap', 0, 2, 0, l * 0.5, 4, l * 0.5); }
  }

  /** Una casa donde se puede entrar, con el estilo del barrio. */
  casa(x, z, w, d, yaw, pisos, E = this.E, o = {}) { this.K.house({ x, z, w, d, yaw, floors: Math.min(3, pisos), h: 3.2, mat: this.el(E.casa), trim: E.trim, doors: 'ns', roof: E.casaTecho ?? 'terrace', ...o }); }

  /** Fila de medianeras con el frente hacia −z local. `esq`: qué puntas dan a otra calle. `pasaje`: deja un callejón, con arco arriba. */
  fila(cx, cz, L, yaw, { E = this.E, fondo = E.fondo, esq = [1, 1], pasaje = false, pisos = E.pisos, casas = E.casas, atras = 'patio' } = {}) {
    const F = this.K.frame(cx, cz, yaw), lotes = []; let q = L - (pasaje ? 4.6 : 0), n = Math.max(1, Math.round(q / this.en(...E.frente))); const pes = [...Array(n)].map(() => this.en(0.8, 1.25)), S = pes.reduce((a, b) => a + b, 0); for (const p of pes) lotes.push((p / S) * q);
    if (pasaje) lotes.splice(n < 2 ? (this.r() < 0.5 ? 0 : 1) : 1 + ((this.r() * (n - 1)) | 0), 0, -4.6);
    let at = -L / 2; lotes.forEach((l, i) => {
      const w = Math.abs(l), [x, z] = F(at + w / 2, 0), pri = i === 0, ult = i === lotes.length - 1; at += w; const p = Math.round(this.en(pisos[0] - 0.4, pisos[1] + 0.4)), al = lotes[i - 1] < 0, si = lotes[i + 1] < 0;
      if (l < 0) { if (this.on && E.arco !== false && this.r() < 0.7) { const M = this.marco(x, this.y, z, yaw), P = this.K.det.en(M), H = E.piso * 1.2; this.K.box(this.el(E.muros), x, this.y + 3.9, z, w + 0.1, H, fondo * 0.5, yaw, SIN); this.fachada(new THREE.Matrix4().multiplyMatrices(M, this.marco(-w / 2, 3.9, -fondo * 0.25, 0)), w, 1, { ...E, tienda: 0, bandera: 0, hiedra: 0, escape: 0 }, { planta: false }); P.L('corn', 0, 3.86, 0, w, 0.2, fondo * 0.5 + 0.2); this.techo(this.marco(x, this.y + 3.9, z, yaw), w, fondo * 0.5, H, E.techo === 'plano' ? 'plano' : 'dos', { ...E, azotea: [], tejas: false }, 'corn'); } return; }
      const e1 = (pri && esq[0]) || al, e2 = (ult && esq[1]) || si;
      if (w > 7.4 && p <= 5 && this.r() < casas) return this.casa(x, z, w - 0.35, fondo - 0.35, yaw, p, E);
      this.edificio({ x, z, w: w - 0.02, d: fondo + (this.r() < 0.3 ? 0 : 0), yaw, pisos: p + ((pri || ult) && E.esquinaAlta ? 1 : 0), E, caras: { n: 'calle', s: atras, w: e1 ? (al ? 'patio' : 'calle') : null, e: e2 ? (si ? 'patio' : 'calle') : null }, esquina: pri && esq[0] ? 'i' : ult && esq[1] ? 'd' : false });
    });
  }

  /** Manzana cerrada con patio al medio. `w`×`d` es lo edificado; la vereda va por afuera. `pasos`: por qué lados se entra al patio. */
  manzana(x, z, w, d, yaw = 0, { E = this.E, vereda = 2.6, pasos = 'ns', patio = 'arbol', ...o } = {}) {
    const F = this.K.frame(x, z, yaw), f = o.fondo ?? E.fondo; this.vereda(x, z, w + vereda * 2, d + vereda * 2, yaw);
    if (d < f * 2 + 5) { const h = d / 2; for (const [s, k] of [[-1, 0], [1, Math.PI]]) this.fila(...F(0, (s * h) / 2), w, yaw + k, { ...o, E, fondo: h, pasaje: false, atras: null }); return; }
    if (w < f * 2 + 5) { const h = w / 2; for (const [s, k] of [[-1, PI2], [1, -PI2]]) this.fila(...F((s * h) / 2, 0), d, yaw + k, { ...o, E, fondo: h, pasaje: false, atras: null }); return; }
    this.fila(...F(0, -d / 2 + f / 2), w, yaw, { ...o, E, pasaje: pasos.includes('n') }); this.fila(...F(0, d / 2 - f / 2), w, yaw + Math.PI, { ...o, E, pasaje: pasos.includes('s') });
    const m = d - 2 * f; if (m > 5) { this.fila(...F(w / 2 - f / 2, 0), m, yaw - PI2, { ...o, E, esq: [0, 0], pasaje: pasos.includes('e') && m > 10 }); this.fila(...F(-w / 2 + f / 2, 0), m, yaw + PI2, { ...o, E, esq: [0, 0], pasaje: pasos.includes('w') && m > 10 }); }
    if (patio && w - 2 * f > 6 && m > 6) { const a = w - 2 * f; if (patio === 'arbol') { this.K.tree(...F(this.en(-a, a) * 0.2, this.en(-m, m) * 0.2), this.en(0.55, 0.8), E.arbol ?? null); this.banco(...F(a * 0.25, -m * 0.25), yaw); } this.K.crates(...F(-a * 0.3, m * 0.26), 3); }
  }

  /* ------------------------------------------------------- mobiliario */

  farol(x, z, yaw = 0, tipo = this.E.farol) { if (!this.on) return; this.pon(this.marco(x, this.y + 0.1, z, yaw), farol(tipo)); this.K.box('neg', x, this.y, z, 0.24, 3, 0.24, 0, { invisible: true }); }
  farolas(x0, z0, x1, z1, paso = 18, tipo) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / paso)), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) this.farol(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, a, tipo); }
  arboles(x0, z0, x1, z1, paso = 9, tipo = this.E.arbol ?? null, s = [0.6, 0.85], cantero = true) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / paso)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; if (this.r() < 0.08) continue; this.K.tree(x, z, this.en(...s), tipo); if (this.on && cantero) { const P = this.K.det.en(this.marco(x, this.y, z, 0)); P.c('zoc', 0, 0.2, 0, 1.5, 0.12, 1.5); P.c('verd', 0, 0.26, 0, 1.2, 0.06, 1.2); } } }
  auto(x, z, yaw = 0, tipo = 'auto', chapa = null, quemado = false) {
    const c = coche(tipo, chapa ?? this.el(['a1', 'a2', 'a3', 'a4']), quemado); if (!this.on) return; const [cx, cz] = this.K.frame(x, z, yaw)((c.x0 + c.x1) / 2, 0), y = this.y + 0.05;
    this.pon(this.marco(x, y, z, yaw), c); this.K.box('metal', cx, y, cz, c.x1 - c.x0, c.h * (c.h < 1.6 ? 0.72 : 1), c.w, yaw, { invisible: true }); if (c.h < 1.6) { const [a, b] = this.K.frame(x, z, yaw)(0.2, 0); this.K.box('metal', a, y, b, 2.2, c.h, c.w * 0.9, yaw, { invisible: true, nav: false }); }
  }
  /** Autos estacionados contra el cordón. */
  autos(x0, z0, x1, z1, n, tipos = ['auto'], o = {}) { const a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + this.en(0.25, 0.75)) / n; this.auto(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, a + (this.r() < 0.5 ? Math.PI : 0) + this.en(-0.05, 0.05), this.el(tipos), o.chapa ? this.el(o.chapa) : null, this.r() < (o.quemados ?? 0.2)); } }
  banco(x, z, yaw = 0) { if (!this.on) return; const P = this.K.det.en(this.marco(x, this.y + 0.16, z, yaw)); for (const k of [-0.16, 0, 0.16]) P.L('made', 0, 0.45, k, 1.8, 0.05, 0.12); for (const k of [0.62, 0.8]) P.L('made', 0, k, 0.27, 1.8, 0.11, 0.04, 0.15); for (const s of [-0.75, 0.75]) P.L('reja', s, 0.24, 0.02, 0.07, 0.48, 0.5); this.K.box('wood', x, this.y, z, 1.8, 0.62, 0.5, yaw, { invisible: true }); }
  cantero(x, z, w, d, yaw = 0, alto = 0.55) { this.K.box('zoc', x, this.y - 0.1, z, w, alto + 0.1, d, yaw); if (!this.on) return; const P = this.K.det.en(this.marco(x, this.y + alto, z, yaw)), n = Math.round((w * d) / 1.3); P.L('verd', 0, 0.02, 0, w - 0.3, 0.12, d - 0.3); for (let i = 0; i < Math.min(60, n); i++) { const s = this.en(0.5, 0.95); P.L('verd', this.en(-0.5, 0.5) * (w - 0.8), 0.2, this.en(-0.5, 0.5) * (d - 0.8), s, s * 0.7, s, this.en(-0.5, 0.5), i, 0.3); } }
  puestoFeria(x, z, yaw = 0) {
    if (!this.on) return; const y = this.y, P = this.K.det.en(this.marco(x, y, z, yaw)), t = this.el(['t1', 't2', 't3']); for (const a of [-1.4, 1.4]) for (const b of [-0.9, 0.9]) P.L('made', a, 1.15, b, 0.08, 2.3, 0.08); P.L(t, 0, 2.42, -0.5, 3.2, 0.05, 1.3, -0.24); P.L(t, 0, 2.42, 0.5, 3.2, 0.05, 1.3, 0.24); P.L(t, 0, 2.12, -1.12, 3.2, 0.26, 0.03);
    P.L('made', 0, 0.45, -0.5, 2.8, 0.9, 0.8); for (let i = 0; i < 5; i++) { P.L('plank', -1.1 + i * 0.55, 0.98, -0.5, 0.5, 0.16, 0.72, 0.12); for (let k = 0; k < 4; k++) P.c(this.el(['fruta', 'verd', 't1', 'dorado']), -1.1 + i * 0.55 + (k % 2 ? 0.12 : -0.12), 1.1, -0.5 + (k < 2 ? -0.17 : 0.17), 0.2, 0.14, 0.24, 0.2, k); } this.K.box('wood', ...((q) => [q[0], y, q[1]])(this.K.frame(x, z, yaw)(0, -0.5)), 2.8, 1, 0.8, yaw, { invisible: true });
  }
  /** Montón de escombros con vigas. */
  escombro(x, z, r = 2.4, mat = 'm3') {
    if (!this.on) return; const y = this.y, D = this.K.det; for (let i = 0; i < 12 * r; i++) { const a = this.r() * 6.28, q = Math.sqrt(this.r()) * r, s = this.en(0.35, 1) * (1.2 - (q / r) * 0.7), h = (1 - q / r) * r * 0.34; D.pieza('lejos', this.r() < 0.7 ? mat : 'zoc', D.cascote(i % 4), mat4(x + Math.cos(a) * q, y + h * this.r(), z + Math.sin(a) * q, a, i, a * 2, s, s * 0.7, s)); }
    const P = D.en(this.marco(x, y, z, 0)); for (let i = 0; i < 4; i++) P.L(i % 2 ? 'reja' : 'made', this.en(-1, 1) * r * 0.5, r * 0.28, this.en(-1, 1) * r * 0.5, this.en(1.4, 3), 0.1, 0.14, 0, i * 1.7, this.en(-0.5, 0.5)); this.K.box('concrete', x, y - 0.1, z, r * 1.25, r * 0.42, r * 1.25, this.r() * 3, { invisible: true });
  }
  /** Retén: bolsas, erizos y un auto cruzado. */
  barricada(x, z, yaw = 0, ancho = 9) { const F = this.K.frame(x, z, yaw); for (const s of [-1, 1]) this.K.sandbags(...F(s * ancho * 0.32, 0), ancho * 0.3, yaw + s * 0.12, 4); this.K.hedgehog(...F(-ancho * 0.12, -2.4)); this.K.hedgehog(...F(ancho * 0.34, -2.8)); this.auto(...F(this.en(-0.2, 0.2) * ancho, 2.6), yaw + this.en(-0.35, 0.35), 'auto', null, true); }
  guirnalda(ax, az, bx, bz, y = 6.5, mats = ['t1', 't2', 't3'], pieza = [0.34, 0.42, 0.02]) { if (!this.on) return; const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.75), a = Math.atan2(-(bz - az), bx - ax); let p = null; for (let i = 0; i <= n; i++) { const t = i / n, h = y - Math.sin(t * Math.PI) * L * 0.055, q = new THREE.Vector3(ax + (bx - ax) * t, this.y + h, az + (bz - az) * t); if (p && i % 3 === 0) { this.K.beam('reja', p, q, 0.014, false); p = q; } p ??= q; if (i % 1 === 0 && i && i < n) this.K.det.pieza('cerca', mats[i % mats.length], una('gui' + pieza, () => bloques([[...pieza, 0, -pieza[1] / 2 - 0.03, 0]])), this.marco(q.x, q.y, q.z, a)); } }

  /* ------------------------------------------- monumento y horizonte */

  /** El monumento del mod. `g`: qué altura del modelo queda al ras del piso. `corta`: cajas que se le sacan [x0,y0,z0,x1,y1,z1] (del modelo). */
  monumento(n, x, z, { g = 0, corta = [], fuera = [], yaw = 0 } = {}) { this.K.monumento = { n, x, y: this.y - g, z, g, corta, fuera, yaw }; }
  /** Manzanas lejanas del mod alrededor de la ciudad. `hueco(x, z)`: dónde no van. `alto(x, z)`: 0..1, cuán altas. */
  horizonte(estilo, { tinte = null, r0 = 232, r1 = 620, hueco = () => false, alto = () => 0.3, y = null, s = 1 } = {}) {
    if (!this.on) return; const P = 104 * s, n = Math.ceil(r1 / P); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * P + (j % 2) * P * 0.3, z = j * P; if (Math.max(Math.abs(x), Math.abs(z)) < r0 + 50 * s || Math.hypot(x, z) > r1 || hueco(x, z)) continue; const a = alto(x, z) + this.en(-0.22, 0.22), nivel = a > 0.8 ? 4 : a > 0.5 ? 3 : a > 0.22 ? 2 : 1; this.K.siluetas.push({ n: 'manzana_' + estilo, v: `v${nivel}_${1 + ((this.r() * 2) | 0)}`, x, z, y: y ?? this.K.t.raw(x, z) - 0.6, yaw: ((this.r() * 4) | 0) * PI2, s: s * this.en(0.94, 1.0), tinte }); }
  }
}

/** Una columna con basa y capitel. */
export const columna = (K, x, y, z, h, r = 0.5, mat = 'marmol', o = {}) => { if (!K.building) return; const g = una(`col${h},${r}`, () => new THREE.LatheGeometry([[r * 1.5, 0], [r * 1.5, h * 0.03], [r * 1.2, h * 0.05], [r * 1.05, h * 0.07], [r, h * 0.35], [r * 0.86, h * 0.9], [r * 1.15, h * 0.93], [r * 1.1, h * 0.95], [r * 1.55, h * 0.985], [r * 1.55, h]].map(([a, b]) => new THREE.Vector2(a, b)), 16)); K.geo(mat, g, mat4(x, y, z), { surface: 'concrete' }); if (o.nav !== false) K.nav.push({ x, z, hx: r * 1.1, hz: r * 1.1, yaw: 0, y0: y, y1: y + h }); };
/** Arco de medio punto macizo, de cara a z local: ancho total, alto total, fondo y ancho de la luz. */
export const arco = (K, mat, x, y, z, yaw, W, H, F, luz, alto) => { if (!K.building) return; const g = una(`arc${W},${H},${F},${luz},${alto}`, () => { const s = new THREE.Shape([[-W / 2, 0], [-luz / 2, 0]].map(([a, b]) => new THREE.Vector2(a, b))); s.lineTo(-luz / 2, alto - luz / 2); s.absarc(0, alto - luz / 2, luz / 2, Math.PI, 0, true); s.lineTo(luz / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); return new THREE.ExtrudeGeometry(s, { depth: F, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -F / 2); }); K.geo(mat, g, mat4(x, y, z, 0, yaw), { surface: 'concrete' }); const p = (W - luz) / 2, L = K.frame(x, z, yaw); for (const s of [-1, 1]) { const [a, b] = L(s * (luz + p) * 0.5, 0); K.nav.push({ x: a, z: b, hx: p / 2, hz: F / 2, yaw, y0: y, y1: y + H }); } };
