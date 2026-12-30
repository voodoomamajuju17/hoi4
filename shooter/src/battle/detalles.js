import * as THREE from 'three';
import { azar, huella } from './naturaleza.js';
import { sobrePista } from './pista.js';

/**
 * Terminaciones de los edificios. El kit arma muros, pisos y colisión; acá se
 * les agrega lo que los hace edificios: marcos, postigos, cornisas, tejas de
 * cumbrera, chimeneas, tanques, escombros.
 *
 * Dos capas: `lejos` (silueta: se ve siempre y hace sombra) y `cerca` (relieve:
 * se apaga por distancia, sin sombra ni prepaso). Usa su propio azar por
 * posición, así que no corre el del kit y los mapas quedan iguales.
 */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _l = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(0, 0, 0), _s = V(1, 1, 1), _n = new THREE.Matrix3();
const UNI = new THREE.BoxGeometry(1, 1, 1);
const CELDA = 55;
/** Lo fino de las fachadas (marcos, vidrios, rejas, puertas, zócalos): se ve de lejos, pero no hace sombra, y los marcos se apagan cuando ya miden menos de un píxel. */
const FINO = new Set(['marc', 'vid', 'vidL', 'reja', 'neg', 'puer', 'zoc', 'moldura', 'post', 'vidrio', 'corr']), LEJANO = new Set(['marc', 'reja']);

/** Mallas en construcción de un material y una celda. */
class Lote {
  constructor() { this.pos = []; this.nor = []; this.idx = []; }
  sumar(g, m) {
    const p = g.attributes.position, n = g.attributes.normal, b = this.pos.length / 3, e = m.elements;
    _n.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      this.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      _p.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(_n).normalize();
      this.nor.push(_p.x, _p.y, _p.z);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(b + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(b + i);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setIndex(this.idx);
    return g;
  }
}

const REVOQUES = new Set(['plaster', 'plasterR', 'plasterB', 'plasterY']);

export class Detalles {
  constructor(kit) { this.kit = kit; this.capas = { cerca: new Map(), lejos: new Map() }; this._g = {}; }

  pieza(capa, mat, g, m) {
    if (this.kit.veda && m.getMaxScaleOnAxis() < 14 && sobrePista(this.kit.veda, m.elements[12], m.elements[14])) return;
    const S = capa === 'lejos' ? this.kit.celda ?? 110 : CELDA, id = mat + '|' + Math.round(m.elements[12] / S) + '|' + Math.round(m.elements[14] / S), c = this.capas[capa];
    let l = c.get(id);
    if (!l) c.set(id, (l = new Lote()));
    l.sumar(g, m);
  }

  /** Dibuja en el marco `base` (Matrix4). Devuelve atajos con la capa ya puesta. */
  en(base) {
    const caja = (capa) => (mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
      _l.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(w, h, d));
      this.pieza(capa, mat, UNI, _w.multiplyMatrices(base, _l));
    };
    const forma = (capa) => (mat, g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => {
      _l.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, sy, sz));
      this.pieza(capa, mat, g, _w.multiplyMatrices(base, _l));
    };
    return { c: caja('cerca'), L: caja('lejos'), fc: forma('cerca'), fL: forma('lejos') };
  }
  cil(r0, r1, h, n = 10, abierto = false) { return (this._g[`${r0},${r1},${h},${n},${abierto}`] ??= new THREE.CylinderGeometry(r1, r0, h, n, 1, abierto)); }
  marco(x, y, z, yaw) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1)); }

  /** Colisión de algo dibujado (techos y ruinas): no entra en la navegación. */
  solido(base, x, y, z, w, h, d, sup = 'concrete') {
    this.kit.geo('concrete', UNI, new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(w, h, d))), { invisible: true, surface: sup });
  }

  /* ------------------------------------------------------------- casas */

  /** paredes: [{ k, f, ax, az, bx, bz, y, h, holes }] en coordenadas locales de la casa. */
  casa({ x, z, y, w, d, floors, h, yaw, mat, trim, roof, ruin, paredes }) {
    const r = azar((huella(x, z, 90) * 1e9) | 0), base = this.marco(x, 0, z, yaw), D = this.en(base), hw = w / 2, hd = d / 2, th = 0.28;
    const revoque = REVOQUES.has(mat), madera = mat === 'plank', chapa = mat.startsWith('corr'), piedra = mat === 'brick' || mat === 'rockwall';
    const mold = mat === 'adobe' ? 'adobe' : revoque ? 'moldura' : piedra ? 'moldura' : madera ? 'wood' : chapa ? 'zinc' : 'techo';
    const postigo = (revoque || madera || mat === 'rockwall') && r() < 0.75, colPost = ['green', 'red', 'wood', 'wood', 'corrB'][(r() * 5) | 0];
    const toldo = !madera && !chapa && r() < 0.6, balcon = floors > 1 && r() < 0.7 ? ['n', 's', 'e', 'w'][(r() * 4) | 0] : '';
    for (const P of paredes) {
      const len = Math.hypot(P.bx - P.ax, P.bz - P.az), ux = (P.bx - P.ax) / len, uz = (P.bz - P.az) / len;
      const M = new THREE.Matrix4().multiplyMatrices(base, this.marco(P.ax, P.y, P.az, Math.atan2(-uz, ux))), W = this.en(M), ext = -th / 2; // afuera es −z
      const huecos = [...P.holes].sort((a, b) => a.c - b.c), puerta = huecos.find((q) => q.y0 === 0);
      // tramos llenos a una altura dada
      const tramos = (y0, y1) => { const T = []; let a = 0; for (const q of huecos) if (q.y0 < y1 && q.y1 > y0) { if (q.c - q.w / 2 > a) T.push([a, q.c - q.w / 2]); a = q.c + q.w / 2; } if (a < len) T.push([a, len]); return T; };
      if (P.f === 0 && !madera) for (const [a, b] of tramos(0, 0.42)) W.c(piedra || chapa ? 'techo' : 'moldura', (a + b) / 2, 0.16, ext - 0.03, b - a, 0.52, 0.07);
      if (madera) {
        // tingladillo: tablas solapadas
        const paso = 0.27, n = Math.floor(P.h / paso);
        for (let i = 0; i < n; i++) for (const [a, b] of tramos(i * paso + 0.02, i * paso + paso - 0.02)) if (b - a > 0.1) W.c('plank', (a + b) / 2, i * paso + paso / 2, ext - 0.018, b - a, paso * 1.06, 0.022, 0.085);
      }
      if (chapa) for (let s = 0.02; s < len; s += 1.05) if (!huecos.some((q) => Math.abs(q.c - s) < q.w / 2 + 0.05)) W.c('zinc', s, P.h / 2, ext - 0.02, 0.05, P.h, 0.04);
      for (const q of huecos) {
        const alto = q.y1 - q.y0, cy = (q.y0 + q.y1) / 2, es = q.y0 === 0, fr = madera || revoque ? 'marco' : chapa ? 'black' : 'marco';
        for (const s of [-1, 1]) W.c(fr, q.c + s * (q.w / 2 + 0.035), cy, 0, 0.09, alto + 0.04, th + 0.1);
        if (es) {
          W.c('zinc', q.c, 0.015, 0, q.w, 0.03, th + 0.1);
          const lado = r() < 0.5 ? -1 : 1, ang = 0.12 + r() * 0.5;
          if (chapa) { // portón corredizo, corrido a un costado
            W.c('black', q.c + lado * q.w * 0.5, q.y1 + 0.2, ext - 0.12, q.w * 2.1, 0.09, 0.1);
            const px = q.c + lado * (q.w + 0.1); if (px > 0.9 && px < len - 0.9) { W.c('corrB', px, cy, ext - 0.1, q.w, alto + 0.12, 0.05); for (const yy of [0.12, alto / 2, alto - 0.05]) W.c('black', px, yy, ext - 0.14, q.w, 0.08, 0.04); }
          } else {
            // hoja abierta contra el muro, por afuera
            const a = lado * ang, bx = q.c + lado * (q.w / 2 + 0.03), cx = bx + lado * Math.cos(ang) * 0.5, cz = ext - 0.06 - Math.sin(ang) * 0.5;
            W.c(postigo ? colPost : 'wood', cx, 1.13, cz, 1, 2.22, 0.05, 0, a);
            for (const yy of [0.62, 1.62]) W.c('marco', cx, yy, cz, 0.74, 0.7, 0.068, 0, a);
            W.fc('zinc', this.cil(0.03, 0.03, 0.12, 6), bx + lado * Math.cos(ang) * 0.9, 1.05, ext - 0.12 - Math.sin(ang) * 0.9, Math.PI / 2);
            if (toldo) { W.L('techo', q.c, q.y1 + 0.24, ext - 0.5, q.w + 0.7, 0.1, 1); for (const s of [-1, 1]) W.c('black', q.c + s * (q.w / 2 + 0.15), q.y1 - 0.06, ext - 0.32, 0.04, 0.8, 0.04, -0.85); }
          }
          W.c('black', q.c + lado * -(q.w / 2 + 0.3), 2.1, ext - 0.1, 0.12, 0.2, 0.16); W.c('zinc', q.c + lado * -(q.w / 2 + 0.3), 2.24, ext - 0.12, 0.2, 0.03, 0.24, 0.3);
          continue;
        }
        // ventana: bastidor en cruz y restos de vidrio en las esquinas
        const z0 = 0.02, aw = q.w / 2;
        for (const [a, b, ww, hh] of [[0, q.y0 + 0.035, q.w, 0.07], [0, q.y1 - 0.035, q.w, 0.07], [0, cy, 0.05, alto], [0, q.y0 + alto * 0.62, q.w, 0.045]]) if (r() < 0.93) W.c(fr, q.c + a, b, z0, ww, hh, 0.07);
        for (const sx of [-1, 1]) for (const [y0, y1] of [[q.y0 + 0.07, q.y0 + alto * 0.62 - 0.02], [q.y0 + alto * 0.62 + 0.02, q.y1 - 0.07]]) {
          const x0 = q.c + (sx < 0 ? -aw + 0.01 : 0.025), x1 = x0 + aw - 0.035;
          for (let i = 0; i < 4; i++) {
            if (r() < 0.36) continue;
            const ex = i & 1 ? x1 : x0, ey = i & 2 ? y1 : y0, dx = (i & 1 ? -1 : 1) * (0.08 + r() * 0.42), dy = (i & 2 ? -1 : 1) * (0.08 + r() * (y1 - y0) * 0.7);
            this.pieza('cerca', 'vidrio', trian(ex, ey, ex + dx, ey, ex, ey + dy, z0), M);
          }
        }
        W.c('moldura', q.c, q.y0 - 0.04, ext - 0.07, q.w + 0.3, 0.07, 0.2);
        if (revoque || piedra) W.c('moldura', q.c, q.y1 + 0.09, ext - 0.03, q.w + 0.3, 0.16, 0.09);
        if (postigo) for (const s of [-1, 1]) if (r() < 0.86) {
          const a = s * (0.06 + r() * 0.4), px = q.c + s * (q.w / 2 + 0.08 + Math.cos(a) * 0.33), pz = ext - 0.05 - Math.abs(Math.sin(a)) * 0.33, cae = r() < 0.12 ? s * 0.22 : 0;
          if (px < 0.25 || px > len - 0.25) continue;
          W.c(colPost, px, cy, pz, 0.66, alto + 0.06, 0.04, 0, a, cae);
          for (let i = 0; i < 4; i++) W.c(colPost, px, q.y0 + alto * (0.14 + i * 0.24), pz, 0.52, 0.09, 0.07, 0, a, cae);
        }
        if (P.f > 0 && P.k === balcon) {
          const by = q.y0 - 0.75, bw = q.w + 0.7;
          W.L('techo', q.c, by, ext - 0.48, bw, 0.12, 0.96);
          for (const s of [-1, 1]) { W.c('black', q.c + (s * bw) / 2, by + 0.95, ext - 0.48, 0.05, 0.05, 0.94); W.c('moldura', q.c + s * bw * 0.36, by - 0.17, ext - 0.22, 0.12, 0.24, 0.42); }
          W.c('black', q.c, by + 0.95, ext - 0.93, bw, 0.05, 0.05); W.c('black', q.c, by + 0.12, ext - 0.93, bw, 0.03, 0.03);
          for (let i = 0; i <= 12; i++) W.c('black', q.c - bw / 2 + (bw * i) / 12, by + 0.5, ext - 0.93, 0.025, 0.9, 0.025);
        } else if (!chapa && !madera && r() < 0.16) { // aire acondicionado colgado
          W.c('zinc', q.c, q.y0 - 0.4, ext - 0.22, 0.78, 0.52, 0.32); W.fc('black', this.cil(0.2, 0.2, 0.03, 14), q.c + 0.1, q.y0 - 0.4, ext - 0.39, Math.PI / 2);
          W.c('black', q.c - 0.3, q.y0 - 0.95, ext - 0.03, 0.03, 0.8, 0.03);
        }
      }
      // esquinas
      if (!ruin) W.L(mold, 0, P.h / 2, 0, madera ? 0.36 : 0.4, P.h, madera ? 0.36 : 0.4);
      if (ruin) this.cresta(M, W, len, P.h, th, mat, r);
      else {
        if (P.f < floors - 1) W.L(mold, len / 2, P.h + 0.11, ext - 0.05, len + 0.4, 0.26, 0.12);
        if (!chapa && !madera && P.f === 0 && r() < 0.8) W.c('black', len - 0.35, P.h / 2, ext - 0.06, 0.08, P.h, 0.08);
      }
    }
    if (ruin) return this.ruina({ D, base, hw, hd, y, mat, r });
    const top = y + 0.12 + floors * h + (floors - 1) * 0.22, piso = top + 0.22;
    if (roof === 'gable') this.dosAguas({ D, w: w + 1, d: d + 1, y: top + 0.22, alto: 2.4, mat, r, chapa });
    else this.azotea({ D, base, hw, hd, piso, roof, r, mold, terraza: roof === 'terrace' });
    // adentro: viga, lámpara colgada, estantes contra la pared
    if (roof === 'gable') for (let i = 1; i < 4; i++) D.c('wood', 0, top - 0.1, -hd + (d * i) / 4, w - 0.3, 0.2, 0.16);
    for (let f = 0; f < floors; f++) {
      const fy = y + 0.12 + f * (h + 0.22);
      D.c('black', hw * 0.3, fy + h - 0.3, 0, 0.02, 0.6, 0.02); D.fc('zinc', this.cil(0.24, 0.06, 0.16, 12), hw * 0.3, fy + h - 0.62, 0);
      const lx = hw - th - 0.16; // estante en un paño ciego del este
      const e = paredes.find((q) => q.k === 'e' && q.f === f), s = d * (0.5 + 0.5 / Math.max(1, Math.floor(d / 3.4)));
      if (e && !e.holes.some((q) => Math.abs(q.c - s) < q.w / 2 + 0.7)) for (let i = 0; i < 4; i++) { D.c('plank', lx, fy + 0.3 + i * 0.5, s - hd, 0.3, 0.04, 1.2); for (let k = 0; k < 4; k++) if (r() < 0.6) D.c(['red', 'green', 'burlap', 'zinc'][(r() * 4) | 0], lx, fy + 0.42 + i * 0.5, s - hd - 0.45 + k * 0.3, 0.16 + r() * 0.08, 0.2, 0.14 + r() * 0.1, 0, r()); }
    }
  }

  dosAguas({ D, w, d, y, alto, r, mat, chapa }) {
    const a = Math.atan2(alto, w / 2), L = Math.hypot(w / 2, alto) + 0.15;
    for (const s of [-1, 1]) {
      const cx = (s * w) / 4, cy = y + alto / 2;
      // cenefas de los hastiales, canaleta, listones de la chapa
      for (const e of [-1, 1]) D.L(chapa ? 'zinc' : 'marco', cx, cy - 0.06, e * (d / 2 + 0.02), L, 0.24, 0.05, 0, 0, -s * a);
      D.L('zinc', s * (w / 2 + 0.1), y - 0.06, 0, 0.14, 0.12, d + 0.1);
      D.c('zinc', s * (w / 2 + 0.02), y - 1.6, d / 2 - 0.75, 0.08, 3.0, 0.08);
      for (let i = 0; i <= Math.floor(d / 0.95); i++) D.c('corrR', cx + s * Math.sin(a) * 0.065, cy + Math.cos(a) * 0.065, -d / 2 + 0.05 + i * 0.95, L, 0.035, 0.07, 0, 0, -s * a);
      // soleras a la vista bajo el alero
      for (let i = 0; i <= Math.floor(d / 1.6); i++) D.c('wood', s * (w / 2 - 0.3), y + 0.1, -d / 2 + 0.2 + i * 1.6, 0.8, 0.12, 0.08, 0, 0, -s * a);
    }
    D.L('zinc', 0, y + alto + 0.07, 0, 0.46, 0.07, d + 0.12); D.L('zinc', 0, y + alto + 0.13, 0, 0.16, 0.08, d + 0.12);
    const q = r();
    if (!chapa && q < 0.85) {
      const cx = w * 0.2 * (r() < 0.5 ? -1 : 1), cz = d * (r() * 0.5 - 0.25), ct = y + alto + 0.75;
      D.L(mat === 'plank' ? 'rockwall' : 'brick', cx, ct - 1.1, cz, 0.72, 2.2, 0.72); D.L('techo', cx, ct + 0.05, cz, 0.9, 0.12, 0.9);
      for (const k of [-0.17, 0.17]) D.fL('black', this.cil(0.11, 0.09, 0.36, 8), cx + k, ct + 0.28, cz);
    } else {
      for (const k of [-0.25, 0.25]) { D.fL('zinc', this.cil(0.22, 0.22, 0.5, 12), 0, y + alto + 0.3, d * k); D.fL('zinc', this.cil(0.38, 0.05, 0.22, 12), 0, y + alto + 0.66, d * k); }
    }
    if (r() < 0.5) this.antena(D, w * 0.12, y + alto * 0.8, d * 0.32, r);
  }

  antena(D, x, y, z, r) {
    const h = 1.7 + r();
    D.L('zinc', x, y + h / 2, z, 0.045, h, 0.045);
    for (let i = 0; i < 5; i++) D.c('zinc', x, y + h - 0.08 - i * 0.02, z - 0.5 + i * 0.25, 0.7 - i * 0.09, 0.02, 0.02);
    D.c('zinc', x, y + h - 0.12, z, 0.025, 0.025, 1.15);
  }

  azotea({ D, base, hw, hd, piso, r, mold, terraza }) {
    const w = hw * 2, d = hd * 2, p = piso + 0.75;
    // tapa y cornisa del pretil
    for (const s of [-1, 1]) {
      D.L('moldura', 0, p + 0.03, s * hd, w + 0.36, 0.08, 0.36); D.L('moldura', s * hw, p + 0.03, 0, 0.36, 0.08, d - 0.3);
      D.L(mold, 0, piso - 0.12, s * (hd + 0.2), w + 0.6, 0.16, 0.2); D.L(mold, s * (hw + 0.2), piso - 0.12, 0, 0.2, 0.16, d + 0.6);
    }
    // la escalera sale por la esquina (−x, −z): lo de arriba va del otro lado
    const cosas = ['tanque', 'aire', 'paneles', 'antena', 'claraboya'].filter(() => r() < 0.6);
    const lugar = [[hw - 1.3, hd - 1.3], [hw - 1.3, -hd + 1.3], [hw * 0.15, hd - 1.2]];
    for (const c of cosas.slice(0, 3)) {
      const [x, z] = lugar.shift();
      if (c === 'tanque') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) D.c('rust', x + sx * 0.5, piso + 0.35, z + sz * 0.5, 0.09, 0.7, 0.09);
        D.fL(r() < 0.5 ? 'zinc' : 'black', this.cil(0.78, 0.78, 1.35, 16), x, piso + 1.38, z); D.fL('zinc', this.cil(0.82, 0.18, 0.28, 16), x, piso + 2.18, z);
        for (const k of [0.95, 1.4, 1.85]) D.fc('rust', this.cil(0.8, 0.8, 0.05, 16), x, piso + k, z);
        D.c('zinc', x - 0.55, piso + 0.4, z, 0.06, 0.8, 0.06); this.solido(base, x, piso + 1.1, z, 1.35, 2.2, 1.35, 'metal');
      } else if (c === 'aire') {
        D.L('zinc', x, piso + 0.5, z, 1.5, 0.85, 1.05); D.c('black', x, piso + 0.05, z, 1.3, 0.1, 0.9);
        for (const s of [-0.37, 0.37]) { D.fc('black', this.cil(0.3, 0.3, 0.05, 16), x + s, piso + 0.95, z); D.fc('zinc', this.cil(0.08, 0.08, 0.08, 8), x + s, piso + 0.97, z); }
        for (let i = 0; i < 6; i++) D.c('black', x, piso + 0.25 + i * 0.1, z - 0.535, 1.3, 0.03, 0.02);
        this.solido(base, x, piso + 0.46, z, 1.5, 0.92, 1.05, 'metal');
      } else if (c === 'paneles') {
        for (let i = 0; i < 2; i++) { const zz = z - 0.55 + i * 1.1; D.L('panel', x, piso + 0.55, zz, 1.9, 0.05, 1.0, -0.6); for (let k = -2; k <= 2; k++) D.c('zinc', x + k * 0.475, piso + 0.58, zz, 0.025, 0.03, 1.0, -0.6); D.c('zinc', x, piso + 0.58, zz, 1.9, 0.03, 0.025, -0.6); for (const s of [-0.8, 0.8]) D.c('zinc', x + s, piso + 0.4, zz - 0.3, 0.05, 0.8, 0.05); }
        this.solido(base, x, piso + 0.4, z, 1.9, 0.8, 1.9, 'metal');
      } else if (c === 'antena') { this.antena(D, x + 0.8, piso, z, r); D.fL('moldura', new THREE.SphereGeometry(0.55, 14, 6, 0, 6.283, 0, 1), x + 0.85, piso + 1.05, z - 0.3, -1.1, 0.7, 0); D.c('zinc', x + 0.85, piso + 0.5, z - 0.3, 0.06, 1.0, 0.06); }
      else { D.L('techo', x, piso + 0.16, z, 1.5, 0.32, 1.2); D.c('vidrio', x, piso + 0.36, z, 1.3, 0.06, 1.0); for (const k of [-0.33, 0, 0.33]) D.c('black', x + k, piso + 0.38, z, 0.04, 0.06, 1.05); this.solido(base, x, piso + 0.2, z, 1.5, 0.4, 1.2); }
    }
    for (let i = 0; i < 2; i++) D.fc('zinc', this.cil(0.07, 0.07, 0.6, 8), hw - 0.5 - i * 0.35, piso + 0.3, 0.3);
    if (terraza) { // baranda del hueco de la escalera
      D.c('black', -hw + 1.68, piso + 0.95, -hd + 2.0, 0.05, 0.05, 3.4); for (let i = 0; i <= 5; i++) D.c('black', -hw + 1.68, piso + 0.47, -hd + 0.3 + i * 0.68, 0.035, 0.95, 0.035);
    }
  }

  /** Remate roto de un muro: perfil dentado con ladrillos sueltos y hierros. */
  cresta(M, W, len, h, th, mat, r) {
    const pts = [new THREE.Vector2(0, -0.02)], paso = mat === 'brick' ? 0.24 : 0.36;
    let a = 0.15 + r() * 0.45;
    for (let s = 0; s < len; ) {
      a = THREE.MathUtils.clamp(a + (r() - 0.5) * 0.42, 0.01, 0.8);
      const e = Math.min(len, s + paso * (0.6 + r()));
      pts.push(new THREE.Vector2(s, a), new THREE.Vector2(e, a + (mat === 'brick' ? 0 : (r() - 0.5) * 0.16)));
      s = e;
    }
    pts.push(new THREE.Vector2(len, -0.02));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: th - 0.02, bevelEnabled: false }).translate(0, h, -(th - 0.02) / 2);
    this.pieza('lejos', mat, g, M);
    this.kit.geo(mat, g, M, { invisible: true });
    for (let i = 0; i < len * 0.55; i++) { const s = r() * len, l = 0.3 + r() * 0.7; W.c('rust', s, h + 0.3 + l * 0.4, (r() - 0.5) * 0.14, 0.022, l, 0.022, (r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.9); }
    // revoque caído: manchones de ladrillo a la vista
    if (REVOQUES.has(mat)) for (let i = 0; i < 4; i++) { const s = 0.6 + r() * (len - 1.2), ww = 0.4 + r() * 0.8, hh = 0.25 + r() * 0.4, y = 0.2 + r() * Math.max(0.1, h - 0.8); for (const [dx, dy, a1, a2] of [[0, 0, 1, 1], [0.22, 0.2, 0.7, 0.8], [-0.25, -0.12, 0.8, 0.7]]) W.c('brick', s + dx * ww, y + dy, -th / 2 - 0.004 - (i % 2) * 0.003, ww * a1, hh * a2, 0.012); }
  }

  ruina({ D, hw, hd, y, mat, r }) {
    const pila = (x, z, n, R) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.pow(r(), 0.7) * R, s = 0.07 + Math.pow(r(), 2.5) * 0.4; D.fc(r() < 0.7 ? mat : 'techo', this.cascote((r() * 4) | 0), x + Math.cos(a) * q, y + 0.14 + (1 - q / R) * 0.34 * r(), z + Math.sin(a) * q, r() * 3, r() * 3, r() * 3, s, s * 0.7, s * 0.85); } };
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pila(sx * (hw - 0.7), sz * (hd - 0.7), 20, 1.7);
    pila(0, 0, 26, 3.4);
    for (let i = 0; i < 5; i++) { const l = 2 + r() * 2.6; D.c('wood', (r() - 0.5) * hw * 1.3, y + 0.32 + r() * 0.25, (r() - 0.5) * hd * 1.3, l, 0.16, 0.13, 0, r() * 3.14, (r() - 0.5) * 0.24); }
    // una viga que quedó apoyada del muro al piso
    const s = r() < 0.5 ? -1 : 1; D.c('wood', s * (hw - 1.1), y + 0.95, (r() - 0.5) * hd, 2.7, 0.18, 0.16, 0, 0, s * 0.62);
    if (r() < 0.6) D.c('corrR', (r() - 0.5) * hw, y + 0.24, (r() - 0.5) * hd, 2.4, 0.03, 1.3, 0.1, r() * 3, 0.07);
  }

  cascote(k) {
    return (this._g['cas' + k] ??= (() => {
      const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1).toNonIndexed(), p = g.attributes.position, j = new Map(), r = azar(50 + k);
      for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].join(); if (!j.has(id)) j.set(id, [r() - 0.5, r() - 0.5, r() - 0.5].map((v) => v * 0.34)); const q = j.get(id); p.setXYZ(i, p.getX(i) + q[0], p.getY(i) + q[1], p.getZ(i) + q[2]); }
      g.computeVertexNormals();
      return g;
    })());
  }

  /* --------------------------------------------------------- otras piezas */

  contenedor(x, y, z, yaw, mat) {
    const D = this.en(this.marco(x, y, z, yaw)), L = 6.1, H = 2.6, A = 2.44, r = azar((huella(x, z + y, 91) * 1e9) | 0);
    // chapa plegada de verdad: perfil trapecial extruido en alto
    const g = (this._g.chapa ??= (() => {
      const sh = [], n = 21, p = (L - 0.36) / n;
      for (let i = 0; i < n; i++) { const a = -(L - 0.36) / 2 + i * p; sh.push([a, 0], [a + p * 0.3, 0], [a + p * 0.45, 0.045], [a + p * 0.85, 0.045]); }
      sh.push([(L - 0.36) / 2, 0]);
      const pos = [], idx = [];
      sh.forEach(([u, v], i) => { pos.push(u, 0.14, v, u, H - 0.13, v); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
      let c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); c.setIndex(idx); c = c.toNonIndexed(); c.computeVertexNormals(); return c;
    })());
    D.fL(mat, g, 0, 0, A / 2 - 0.05); D.fL(mat, g, 0, 0, -A / 2 + 0.05, 0, Math.PI);
    D.L(mat, 0, H - 0.09, 0, L - 0.1, 0.1, A - 0.1); D.L('black', 0, 0.1, 0, L - 0.1, 0.12, A - 0.12);
    D.L(mat, -L / 2 + 0.05, H / 2, 0, 0.06, H - 0.2, A - 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { D.L(mat, sx * (L / 2 - 0.08), H / 2, sz * (A / 2 - 0.08), 0.16, H, 0.16); for (const yy of [0.06, H - 0.06]) D.c('zinc', sx * (L / 2 - 0.08), yy, sz * (A / 2 - 0.08), 0.19, 0.13, 0.19); }
    for (const sz of [-1, 1]) for (const yy of [0.07, H - 0.07]) D.L(mat, 0, yy, sz * (A / 2 - 0.06), L - 0.3, 0.13, 0.12);
    // tacos de apoyo: en pendiente tapan el aire de abajo
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) D.L('wood', sx * (L / 2 - 0.35), -0.42, sz * (A / 2 - 0.3), 0.5, 0.88, 0.5);
    // puertas con barras de cierre
    for (const s of [-1, 1]) {
      D.L(mat, L / 2 - 0.06, H / 2, s * 0.53, 0.07, H - 0.3, 1.03);
      for (const o of [0.28, 0.76]) { D.c('zinc', L / 2 + 0.005, H / 2, s * o, 0.045, H - 0.28, 0.045); D.c('zinc', L / 2 + 0.03, 1.12, s * o - 0.1, 0.03, 0.05, 0.3); for (const yy of [0.3, 0.9, 1.7, 2.3]) D.c('zinc', L / 2, yy, s * o, 0.04, 0.07, 0.12); }
      for (const yy of [0.35, 1, 1.65, 2.25]) D.c('black', L / 2, yy, s * 1.03, 0.05, 0.14, 0.1);
      D.c('moldura', L / 2 - 0.022, 2.05, s * 0.52, 0.012, 0.3, 0.22);
    }
    if (r() < 0.8) for (const s of [-1, 1]) D.c('moldura', -1.6 + r(), 1.9, s * (A / 2 - 0.002), 1.3, 0.34, 0.012);
  }

  datacenter(x, y, z, yaw, w, d, h) {
    const base = this.marco(x, y, z, yaw), D = this.en(base), hw = w / 2, hd = d / 2, th = 0.2, puertas = { x: [-6, 6], z: [0] };
    const libre = (eje, s) => !puertas[eje].some((p) => Math.abs((eje === 'x' ? s : s) - p) < 2.75);
    for (const s of [-1, 1]) {
      // paneles de fachada: juntas verticales, zócalo y pilares
      for (let a = -hw + 1; a < hw; a += 2) {
        if (libre('x', a)) D.c('black', a, h / 2, s * (hd + th + 0.01), 0.07, h - 0.2, 0.05);
        else D.c('black', a, (h + 3.9) / 2, s * (hd + th + 0.01), 0.07, h - 4.1, 0.05);
      }
      for (let a = -hd + 1.25; a < hd; a += 2) if (libre('z', a)) D.c('black', s * (hw + th + 0.01), h / 2, a, 0.05, h - 0.2, 0.07);
      for (const e of [-1, 1]) D.L('zinc', s * hw, h / 2, e * hd, 0.75, h, 0.75);
      D.L('zinc', 0, h + 0.42, s * (hd + 0.62), w + 1.5, 0.34, 0.12); D.L('zinc', s * (hw + 0.62), h + 0.42, 0, 0.12, 0.34, d + 1.4);
      for (const p of puertas.x) {
        // cajón de la cortina enrollable, guías y señal
        D.L('zinc', p, 3.98, s * (hd + 0.42), 5, 0.62, 0.5); D.c('corr', p, 3.45, s * (hd + 0.02), 4.4, 0.42, 0.08);
        for (const e of [-1, 1]) D.c('black', p + e * 2.27, 1.8, s * (hd + 0.24), 0.16, 3.6, 0.14);
        for (let i = 0; i < 8; i++) D.c(i & 1 ? 'black' : 'amarillo', p - 2.19 + i * 0.625, 3.72, s * (hd + 0.69), 0.55, 0.12, 0.02);
        for (const e of [-1, 1]) { D.fc('amarillo', this.cil(0.1, 0.1, 0.9, 10), p + e * 2.6, 0.4, s * (hd + 0.75)); D.fc('black', this.cil(0.105, 0.105, 0.14, 10), p + e * 2.6, 0.6, s * (hd + 0.75)); }
      }
      D.L('zinc', s * (hw + 0.42), 3.98, 0, 0.5, 0.62, 5); D.c('corr', s * (hw + 0.02), 3.45, 0, 0.08, 0.42, 4.4);
      for (const e of [-1, 1]) D.c('black', s * (hw + 0.24), 1.8, e * 2.27, 0.14, 3.6, 0.16);
      // rejillas y caños
      for (const e of [-1, 1]) { D.c('black', e * 11.2, 2.1, s * (hd + 0.24), 1.5, 1.7, 0.06); for (let i = 0; i < 8; i++) D.c('zinc', e * 11.2, 1.4 + i * 0.2, s * (hd + 0.29), 1.5, 0.05, 0.12, s * 0.5); }
      for (const o of [0, 0.22]) D.fL('zinc', this.cil(0.08, 0.08, h, 8), s * (hw - 1.4) + o, h / 2, s * (hd + 0.33));
    }
    // techo: ductos entre las torres de enfriamiento
    const t = h + 0.35;
    D.L('zinc', 0, t + 0.5, 3.6, w - 5, 0.55, 0.7); for (const a of [-9, -3, 3, 9]) { D.L('zinc', a, t + 0.5, 2.4, 0.5, 0.45, 2.2); D.fc('black', this.cil(1.5, 1.5, 0.12, 18), a, t + 1.25, 0); for (let i = 0; i < 3; i++) D.c('zinc', a, t + 1.99, 0, 2.3, 0.04, 0.26, 0, i * 1.047); }
    for (let i = 0; i < 6; i++) D.L('zinc', -8 + i * 3.2, t + 0.4, -5.2, 1.7, 0.7, 1.4);
    D.L('zinc', hw - 2.4, t + 2.6, -5.6, 0.12, 5.2, 0.12); D.fL('glowR', this.cil(0.1, 0.1, 0.16, 8), hw - 2.4, t + 5.3, -5.6);
    // adentro: bandejas de cables y cerchas
    for (const lx of [-8.6, -2.6, 2.6, 8.6]) { D.c('black', lx, 2.95, 0, 0.6, 0.06, 13); for (const e of [-0.3, 0.3]) D.c('zinc', lx + e, 3.02, 0, 0.03, 0.12, 13); for (let i = -3; i <= 3; i++) D.c('black', lx, 4.6, i * 2, 0.03, 3.3, 0.03); }
    for (let i = -3; i <= 3; i++) { D.c('zinc', i * 3.6, h - 0.25, 0, 0.16, 0.4, d - 0.5); }
    for (const lx of [-8.6, -2.6, 2.6, 8.6]) for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const lz = s * 3.31, X = lx + e * 0.485;
      for (let k = 0; k <= 4; k++) D.c('zinc', X, 1.17, lz - 1.64 + k * 0.82, 0.03, 2.3, 0.05);
      for (let k = 0; k < 9; k++) D.c('zinc', X, 0.16 + k * 0.26, lz, 0.02, 0.025, 3.3);
    }
  }

  faro(x, y, z) {
    const D = this.en(this.marco(x, y, z, 0)), r = (yy) => (yy < 7 ? 2.4 - yy * 0.1 : yy < 12 ? 1.7 - (yy - 7) * 0.05 : 1.45 - (yy - 12) * 0.05);
    D.fL('techo', this.cil(2.75, 2.6, 0.7, 24), 0, 0.3, 0);
    for (const yy of [7, 12]) D.fL('moldura', this.cil(r(yy) + 0.14, r(yy) + 0.14, 0.18, 24), 0, yy, 0);
    // puerta y ventanas en espiral
    D.c('wood', 0, 1.35, -2.33, 1.05, 2.1, 0.24); D.c('moldura', 0, 2.5, -2.28, 1.5, 0.2, 0.44); for (const s of [-1, 1]) D.c('moldura', s * 0.64, 1.35, -2.3, 0.2, 2.2, 0.36); D.c('techo', 0, 0.42, -2.9, 1.7, 0.2, 1.1);
    for (let i = 0; i < 5; i++) { const a = i * 1.35, yy = 4 + i * 2.1, q = r(yy), sx = Math.sin(a), cz = -Math.cos(a); D.c('black', sx * q, yy, cz * q, 0.5, 0.85, 0.14, 0, -a); for (const [oy, hh, ww] of [[0.49, 0.12, 0.78], [-0.49, 0.12, 0.78]]) D.c('moldura', sx * q, yy + oy, cz * q, ww, hh, 0.3, 0, -a); }
    // galería con baranda y ménsulas
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, sx = Math.sin(a), cz = Math.cos(a); D.L('black', sx * 2.02, 15.72, cz * 2.02, 0.05, 1, 0.05); D.c('black', sx * 1.62, 14.75, cz * 1.62, 0.1, 0.1, 0.95, 0.75, a); D.c('black', sx * 0.98, 16, cz * 0.98, 0.05, 1.5, 0.05); }
    for (const yy of [15.55, 15.88, 16.22]) D.fL('black', (this._g.aro ??= new THREE.TorusGeometry(2.02, 0.03, 5, 32).rotateX(Math.PI / 2)), 0, yy, 0);
    for (const yy of [15.35, 16.7]) D.fL('black', this.cil(1.05, 1.05, 0.1, 16), 0, yy, 0);
    D.fL('red', new THREE.SphereGeometry(0.26, 12, 8), 0, 18.1, 0); D.L('black', 0, 18.9, 0, 0.05, 1.4, 0.05); D.c('black', 0, 19.2, 0, 0.9, 0.04, 0.04);
  }

  /** Pesquero varado: casco de cuadernas, con la proa hacia +x. */
  barco(x, y, z, yaw, rz) {
    const base = this.marco(x, y, z, yaw).multiply(new THREE.Matrix4().makeRotationZ(rz)), D = this.en(base), n = 14, m = 6, pos = [], idx = [];
    const media = (t) => 2.1 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.2)), 0.7) * (0.82 + 0.18 * Math.min(1, t * 5));
    for (let i = 0; i <= n; i++) { const t = i / n, b = media(t), ar = 2.55 + Math.pow(Math.max(0, t - 0.4), 2) * 3.4; for (let k = -m; k <= m; k++) { const a = Math.abs(k) / m, q = Math.sin((a * Math.PI) / 2); pos.push(-6.4 + t * (12.4 + q * 0.4 + a * 1.0), Math.pow(a, 2.4) * ar + t * t * 0.3 * (1 - a), Math.sign(k) * b * Math.pow(q, 0.62)); } }
    const f = 2 * m + 1; for (let i = 0; i < n; i++) for (let k = 0; k < 2 * m; k++) { const a = i * f + k; idx.push(a, a + 1, a + f, a + 1, a + f + 1, a + f); }
    const lado = (mat, esc) => { const g = new THREE.BufferGeometry(), p = pos.slice(); if (esc < 1) for (let i = 2; i < p.length; i += 3) p[i] *= esc; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(esc < 1 ? idx : idx.slice().reverse()); g.computeVertexNormals(); this.pieza('lejos', mat, g, base); };
    lado('casco', 1); lado('rust', 0.94);
    // cubierta, espejo de popa, borda
    const cub = new THREE.Shape(); for (let i = 0; i <= n; i++) { const t = i / n; cub[i ? 'lineTo' : 'moveTo'](-6.35 + t * 12.9, media(t) * 0.95); } for (let i = n; i >= 0; i--) { const t = i / n; cub.lineTo(-6.35 + t * 12.9, -media(t) * 0.95); }
    this.pieza('lejos', 'plank', new THREE.ShapeGeometry(cub).rotateX(-Math.PI / 2).translate(0, 2.05, 0), base);
    { const e = new THREE.BufferGeometry(), I = []; for (let k = 1; k < 2 * m; k++) I.push(0, k, k + 1, 0, k + 1, k); e.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(0, f * 3), 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: f * 3 }, (_, i) => (i % 3 ? 0 : -1)), 3)); e.setIndex(I); this.pieza('lejos', 'casco', e, base); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = media(i / n), b = media((i + 1) / n), ar = 2.58 + Math.pow(Math.max(0, t - 0.4), 2) * 3.4, dx = 13.8 / n; for (const s of [-1, 1]) D.L('moldura', -6.4 + t * 13.8, ar, (s * (a + b)) / 2, Math.hypot(dx, a - b) + 0.03, 0.1, 0.16, 0, s * Math.atan2(a - b, dx)); }
    // puente
    const P = this.en(new THREE.Matrix4().multiplyMatrices(base, this.marco(-3.2, 2.05, 0, 0)));
    P.L('white', 0, 1.15, 0, 3.3, 2.3, 2.7); P.L('red', 0, 2.38, 0, 3.8, 0.14, 3.2);
    for (const k of [-0.85, 0, 0.85]) P.c('black', 1.66, 1.55, k, 0.05, 0.7, 0.66); for (const s of [-1, 1]) for (const k of [-0.8, 0.5]) P.c('black', k, 1.55, s * 1.36, 0.8, 0.62, 0.05); P.c('wood', -1.66, 1, 0.5, 0.05, 1.8, 0.8);
    P.fL('zinc', this.cil(0.22, 0.2, 1.3, 10), -1, 3, 0.7); P.L('black', 0.4, 4.2, 0, 0.08, 3.6, 0.08); P.c('black', 0.4, 5.1, 0, 0.05, 0.05, 1.9); P.fc('zinc', this.cil(0.5, 0.5, 0.16, 12), 0.4, 3.5, 0);
    // guinche, escotilla, tambores
    D.L('rust', 1.2, 2.35, 0, 1.7, 0.5, 1.5); D.fL('black', this.cil(0.36, 0.36, 1.3, 12), 3.3, 2.6, 0, Math.PI / 2); D.fL('corrB', this.cil(0.3, 0.3, 0.86, 12), -0.6, 2.48, -1.3); D.fL('red', this.cil(0.3, 0.3, 0.86, 12), -0.1, 2.48, 1.35);
  }

  turbina(x, y, z, h) {
    const D = this.en(this.marco(x, y, z, 0));
    D.fL('techo', this.cil(1.9, 1.7, 0.7, 20), 0, 0.1, 0); D.c('zinc', 0, 1.5, -0.98, 0.8, 1.9, 0.14); D.c('techo', 0, 0.35, -1.6, 1.1, 0.3, 1);
    for (const k of [0.33, 0.66]) D.fc('zinc', this.cil(1.03 - 0.5 * k, 1.03 - 0.5 * k, 0.1, 16), 0, h * k - 0.5, 0);
    D.fL('white', new THREE.SphereGeometry(0.75, 12, 8), 0, h, 1.95); D.fL('white', new THREE.SphereGeometry(0.72, 12, 8), 0, h, -2.4, 0, 0, 0, 1, 1, 0.7); D.L('zinc', 0, h + 0.85, -1.4, 0.05, 0.6, 0.05); D.fL('glowR', this.cil(0.09, 0.09, 0.16, 8), 0, h + 0.85, -0.6);
  }

  muelle(x, py, z0, n) {
    const D = this.en(this.marco(x, py, z0, 0));
    for (let i = 0; i < n; i++) { const z = i * 3, soga = i < n - 1;
      if (this.kit.y(x, z0 + z) > 1.3) continue;
      for (const s of [-1, 1]) { D.fL('wood', this.cil(0.13, 0.12, 1.15, 8), s * 2.35, 0.6, z); if (soga) { D.c('burlap', s * 2.35, 0.95, z + 1.5, 0.04, 0.04, 2.9, 0.03); D.c('burlap', s * 2.35, 0.6, z + 1.5, 0.04, 0.04, 2.9, -0.03); } if (i % 3 === 1) { D.fc('black', (this._g.goma ??= new THREE.TorusGeometry(0.34, 0.12, 6, 14)), s * 2.62, -0.05, z, 0, Math.PI / 2); } }
      D.c('wood', 0, -0.12, z, 5.1, 0.24, 0.26); for (let k = 0; k < 9; k++) if (huella(i, k, 5) > 0.1) D.c('wood', 0, 0.235, z - 1.32 + k * 0.33, 4.9 + huella(i, k) * 0.3, 0.035, 0.28, 0, (huella(i, k, 2) - 0.5) * 0.02);
    }
  }

  /** Refuerzo de caja: listones y cantoneras sobre un bloque de mobiliario ya puesto. */
  bulto(x, y, z, w, h, d, yaw) {
    const D = this.en(this.marco(x, y, z, yaw));
    for (const yy of [0.05, h - 0.05]) for (const s of [-1, 1]) { D.c('wood', 0, yy, s * (d / 2 + 0.012), w + 0.05, 0.1, 0.03); D.c('wood', s * (w / 2 + 0.012), yy, 0, 0.03, 0.1, d + 0.05); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) D.c('wood', sx * (w / 2 - 0.03), h / 2, sz * (d / 2 + 0.012), 0.1, h - 0.18, 0.03);
  }

  /** Vuelca las dos capas en `grupo`; devuelve las celdas que se apagan por distancia. */
  volcar(grupo, getMat) {
    const celdas = new Map();
    for (const [capa, lotes] of Object.entries(this.capas)) for (const [id, l] of lotes) {
      const [k, cx, cz] = id.split('|'), m = new THREE.Mesh(l.geo(), getMat(k));
      m.name = 'det-' + k;
      if (capa === 'cerca') {
        m.userData.owNoShadow = m.userData.owNoPrepass = true;
        const c = cx + '|' + cz;
        if (!celdas.has(c)) celdas.set(c, { x: cx * CELDA, z: cz * CELDA, mallas: [] });
        celdas.get(c).mallas.push(m);
      } else if (FINO.has(k)) {
        m.userData.owNoShadow = m.userData.owNoPrepass = true;
        if (LEJANO.has(k)) { const S = this.kit.celda ?? 110, c = 'f|' + cx + '|' + cz; if (!celdas.has(c)) celdas.set(c, { x: cx * S, z: cz * S, fino: S * 0.6, mallas: [] }); celdas.get(c).mallas.push(m); }
      } else if (k.startsWith('glow') || k === 'vidrio') m.userData.owNoShadow = true;
      grupo.add(m);
    }
    this.capas = null;
    return [...celdas.values()];
  }
}

function trian(ax, ay, bx, by, cx, cy, z) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([ax, ay, z, bx, by, z, cx, cy, z], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  return g;
}
