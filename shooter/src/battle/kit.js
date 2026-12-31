import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rocaColision } from './naturaleza.js';
import { Detalles } from './detalles.js';
import { bunker } from './fortificaciones.js';
import { sobrePista } from './pista.js';
import { FACCIONES, deLado, modelo } from '../facciones/index.js';

/**
 * Kit de construcción. Los mapas llaman a estos métodos y cada pieza aporta a
 * la vez: geometría visual (fusionada por material), triángulos de colisión
 * (por superficie física) y obstáculos de navegación para bots.
 *
 * Se corre dos veces con la misma semilla: 'pads' solo junta las plataformas a
 * nivelar; 'build' construye sobre el terreno ya aplanado.
 */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

const SURF = {
  concrete: 'concrete', dark: 'concrete', plaster: 'plaster', brick: 'concrete', metal: 'metal', rust: 'metal', corr: 'metal', corrR: 'metal', corrB: 'metal',
  corrG: 'metal', white: 'metal', red: 'metal', green: 'metal', black: 'metal', wood: 'wood', plank: 'wood', burlap: 'sand', rock: 'concrete', asphalt: 'concrete', glass: 'glass', ice: 'glass', bark: 'wood',
  adobe: 'plaster', palma: 'wood', piedra: 'concrete', grua: 'metal', grua2: 'metal', naval: 'metal', naranja: 'metal', panel: 'glass', purpura: 'metal', bronce: 'metal', chapaB: 'metal', chapaR: 'metal', chapaG: 'metal', piso: 'metal', pisoO: 'metal', negro: 'metal',
};

/** Unidades destruidas del mapa, de las dos facciones que pelean. */
const RESTOS_TIERRA = [['este', 'tanque'], ['oeste', 'explorador'], ['oeste', 'tanque'], ['este', 'explorador']];

export class Kit {
  constructor(terrain, seed) {
    this.t = terrain;
    this.seed = seed;
    this.reset('pads');
  }

  reset(mode) {
    this.mode = mode;
    let s = (this.seed * 7919) >>> 0;
    this.rnd = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    this.vis = new Map();
    this.col = new Map();
    this.nav = []; // {x,z,hx,hz,yaw,y0,y1}
    this.slabs = []; // pisos transitables a nivel
    this.trees = [];
    this.rocks = [];
    this.spin = []; // rotores animados
    this.lights = [];
    this.wrecks = [];
    this.det = new Detalles(this);
    this.rects = []; // huellas para minimapa y exclusión de árboles
  }

  get building() { return this.mode === 'build'; }
  r(a, b) { return a + (b - a) * this.rnd(); }
  y(x, z) { return this.building ? this.t.height(x, z) : this.t.raw(x, z); }

  pad(x, z, hx, hz, yaw = 0, y = null, blend = 5) {
    if (this.mode === 'pads') this.t.addPad(x, z, hx, hz, yaw, y, blend);
    this.rects.push({ x, z, hx, hz, yaw });
    return this.building ? this.t.height(x, z) : (y ?? this.t.raw(x, z));
  }

  geo(mat, g, m, o = {}) {
    if (!this.building || (this.veda && this._vedado(g, m))) return;
    const c = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k);
    if (!c.attributes.uv) c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2));
    if (m) c.applyMatrix4(m);
    if (!o.invisible) {
      let l = this.vis.get(mat);
      if (!l) this.vis.set(mat, (l = []));
      l.push(c);
    }
    if (o.collide !== false) {
      const sf = o.surface ?? SURF[typeof mat === 'string' ? mat.replace(/\^+$/, '') : mat] ?? 'concrete';
      let cl = this.col.get(sf);
      if (!cl) this.col.set(sf, (cl = []));
      cl.push(c);
    }
  }

  /** Lo chico que cae sobre una pista de aviones no se pone (`veda` la carga el mundo); lo grande es piso y queda abajo. */
  _vedado(g, m) {
    g.boundingSphere ?? g.computeBoundingSphere(); const c = _p.copy(g.boundingSphere.center); let r = g.boundingSphere.radius; if (m) { c.applyMatrix4(m); r *= m.getMaxScaleOnAxis(); }
    return r < 9 && sobrePista(this.veda, c.x, c.z);
  }

  /** Caja centrada en x,z y apoyada en y. */
  box(mat, x, y, z, w, h, d, yaw = 0, o = {}) {
    if (!this.building) return;
    const S = this.seg, n = (l) => (S ? Math.max(1, Math.round(l / S)) : 1); // caras muy grandes: partidas
    this.geo(mat, new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), mat4(x, y + h / 2, z, o.rx ?? 0, yaw, o.rz ?? 0), o);
    if (o.nav !== false && o.collide !== false) this.nav.push({ x, z, hx: w / 2, hz: d / 2, yaw, y0: y, y1: y + h });
  }

  cyl(mat, x, y, z, r0, r1, h, seg = 12, o = {}) {
    if (!this.building) return;
    this.geo(mat, new THREE.CylinderGeometry(r1, r0, h, seg, 1, !!o.open), mat4(x, y + h / 2, z, o.rx ?? 0, o.yaw ?? 0, o.rz ?? 0), o);
    if (o.nav !== false && o.collide !== false) this.nav.push({ x, z, hx: r0 * 0.9, hz: r0 * 0.9, yaw: 0, y0: y, y1: y + h });
  }

  /** Marco local: coordenadas (lx,lz) de una estructura con yaw. */
  frame(x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  }

  /** Muro recto con aberturas [{c, w, y0, y1}] medidas a lo largo desde el extremo A. */
  wall(mat, F, yaw, ax, az, bx, bz, y, h, th, holes = [], o = {}) {
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    const wy = yaw + Math.atan2(-uz, ux);
    const piece = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.04 || y1 - y0 < 0.04) return;
      const m = (s0 + s1) / 2;
      const [x, z] = F(ax + ux * m, az + uz * m);
      this.box(mat, x, y + y0, z, s1 - s0, y1 - y0, th, wy, o);
    };
    let at = 0;
    for (const k of [...holes].sort((p, q) => p.c - q.c)) {
      const s0 = Math.max(at, k.c - k.w / 2), s1 = Math.min(len, k.c + k.w / 2);
      piece(at, s0, 0, h);
      piece(s0, s1, 0, k.y0);
      piece(s0, s1, k.y1, h);
      if (k.frame && this.building) {
        const [x, z] = F(ax + ux * k.c, az + uz * k.c);
        const fo = { nav: false, collide: false };
        this.box(k.frame, x, y + k.y0 - 0.08, z, k.w + 0.2, 0.08, th + 0.12, wy, fo);
        this.box(k.frame, x, y + k.y1, z, k.w + 0.2, 0.1, th + 0.12, wy, fo);
      }
      at = s1;
    }
    piece(at, len, 0, h);
  }

  /**
   * Edificio transitable: planta baja con puertas, ventanas, y opcionalmente
   * pisos superiores con escalera. `ruin` 0..1 baja la altura de los muros.
   */
  house({ x, z, w, d, floors = 1, h = 3.2, yaw = 0, mat = 'plaster', trim = 'dark', doors = 'ns', roof = 'flat', ruin = 0, furnish = true }) {
    const y = this.pad(x, z, w / 2 + 0.6, d / 2 + 0.6, yaw);
    const F = this.frame(x, z, yaw);
    const hw = w / 2, hd = d / 2, th = 0.28;
    const stairs = floors > 1 || roof === 'terrace';
    this.slab(x, y, z, w + 0.3, d + 0.3, yaw, 'concrete');
    const paredes = [];
    for (let f = 0; f < floors; f++) {
      const fy = y + 0.12 + f * (h + 0.22);
      const sides = [
        ['n', -hw, -hd, hw, -hd, w], ['s', hw, hd, -hw, hd, w],
        ['e', hw, -hd, hw, hd, d], ['w', -hw, hd, -hw, -hd, d],
      ];
      for (const [k, ax, az, bx, bz, len] of sides) {
        const holes = [];
        const door = f === 0 && doors.includes(k);
        const slots = Math.max(1, Math.floor(len / 3.4));
        for (let i = 0; i < slots; i++) {
          const c = (len * (i + 0.5)) / slots;
          if (door && i === slots >> 1) holes.push({ c, w: 2.1, y0: 0, y1: 2.35, frame: trim });
          else if (this.rnd() < 0.78) holes.push({ c, w: 1.35, y0: 0.95, y1: 2.2, frame: trim });
        }
        const hh = ruin ? h * (1 - ruin * this.r(0.1, 0.95)) : h;
        const alto = ruin ? Math.max(1.0, hh) : h, abiertos = holes.filter((q) => !ruin || q.y1 < hh);
        this.wall(mat, F, yaw, ax, az, bx, bz, fy, alto, th, abiertos);
        paredes.push({ k, f, ax, az, bx, bz, y: fy, h: alto, holes: abiertos });
      }
      const top = fy + h;
      const last = f === floors - 1;
      if (ruin && last) {
        for (let i = 0; i < 9; i++) {
          const [rx, rz] = F(this.r(-hw, hw), this.r(-hd, hd));
          const bw = this.r(0.5, 1.8), bh = this.r(0.3, 0.8), bd = this.r(0.4, 1.4), by = this.r(0, 3), brx = this.r(-0.3, 0.3);
          this.box(mat, rx, y - 0.1, rz, bw, bh, bd, by, { rx: brx, invisible: true });
          if (this.building) this.det.pieza('lejos', mat, this.det.cascote(i % 4), mat4(rx, y - 0.1 + bh / 2, rz, brx, by, 0, bw * 1.05, bh * 1.15, bd * 1.05));
        }
        break;
      }
      const hole = stairs && !(last && roof !== 'terrace');
      const so = { nav: false };
      if (hole) {
        // escalera pegada a la esquina noroeste, corre hacia +z
        const run = 0.3, n = Math.ceil((h + 0.22) / 0.27), L = n * run;
        const sw = 1.25;
        for (let i = 0; i < n; i++) {
          const [sx, sz] = F(-hw + 0.2 + sw / 2, -hd + 0.5 + run * (i + 0.5));
          const sh = ((h + 0.22) / n) * (i + 1);
          this.box('concrete', sx, fy + sh - 0.28, sz, sw, 0.28, run + 0.02, yaw, { nav: f === 0 });
        }
        const hx0 = 0.2 + sw + 0.1, hz1 = L + 0.55;
        let [px, pz] = F(hx0 / 2, 0);
        const losa = last ? 'techo' : 'concrete';
        this.box(losa, px, top, pz, w - hx0, 0.22, d, yaw, so);
        [px, pz] = F(-hw + hx0 / 2, hz1 / 2);
        this.box(losa, px, top, pz, hx0, 0.22, d - hz1, yaw, so);
      } else {
        const [px, pz] = F(0, 0);
        this.box(roof === 'gable' ? 'plank' : last ? 'techo' : 'concrete', px, top, pz, w + (last ? 0.5 : 0), 0.22, d + (last ? 0.5 : 0), yaw, so);
      }
      if (last && roof !== 'gable') {
        for (const [, ax, az, bx, bz] of sides) this.wall(trim, F, yaw, ax, az, bx, bz, top + 0.22, 0.75, 0.22, [], { nav: false });
      }
      if (last && roof === 'gable') this.gable(F, yaw, y + 0.12 + floors * h + (floors - 1) * 0.22 + 0.22, w + 1, d + 1, 2.4);
      if (furnish && f === 0) {
        const n = Math.floor((w * d) / 28);
        for (let i = 0; i < n; i++) {
          const [cx, cz] = F(this.r(-hw * 0.35, hw * 0.75), (this.rnd() < 0.5 ? -1 : 1) * hd * this.r(0.5, 0.75));
          const bw = this.r(0.7, 1.3), bh = this.r(0.6, 1.1), bd = this.r(0.6, 1), by = yaw + this.r(-0.3, 0.3);
          this.box('plank', cx, fy, cz, bw, bh, bd, by);
          if (this.building) this.det.bulto(cx, fy, cz, bw, bh, bd, by);
        }
      }
    }
    if (this.building) this.det.casa({ x, z, y, w, d, floors, h, yaw, mat, trim, roof, ruin, paredes });
  }

  slab(x, y, z, w, d, yaw, mat = 'concrete', h = 0.12) {
    this.box(mat, x, y - 0.6, z, w, 0.6 + h, d, yaw, { nav: false });
    this.slabs.push({ x, z, hx: w / 2, hz: d / 2, yaw, y: y + h });
  }

  gable(F, yaw, y, w, d, rise, mat = 'corrR') {
    if (!this.building) return;
    const L = Math.hypot(w / 2, rise), a = Math.atan2(rise, w / 2);
    for (const s of [-1, 1]) {
      const [x, z] = F((s * w) / 4, 0);
      this.geo(mat, new THREE.BoxGeometry(L + 0.15, 0.1, d), mat4(x, y + rise / 2, z, 0, yaw, -s * a));
    }
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape([new THREE.Vector2(-w / 2 + 0.4, 0), new THREE.Vector2(w / 2 - 0.4, 0), new THREE.Vector2(0, rise - 0.12)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false });
      const [x, z] = F(0, s * (d / 2 - 0.7));
      this.geo('plank', g, mat4(x, y, z, 0, yaw, 0), { collide: false });
    }
  }

  container(x, z, yaw = 0, mat = 'corrR', lvl = 0) {
    const y = this.y(x, z) + lvl * 2.6 - 0.05;
    this.box(mat, x, y, z, 6.1, 2.6, 2.44, yaw, { invisible: true });
    if (this.building) this.det.contenedor(x, y, z, yaw, mat);
  }

  crates(x, z, n = 4) {
    for (let i = 0; i < n; i++) {
      const s = this.r(0.8, 1.25);
      const px = x + this.r(-1.5, 1.5), pz = z + this.r(-1.5, 1.5), yw = this.r(0, 1.6);
      const y = this.y(px, pz) - 0.05;
      this.box('plank', px, y, pz, s, s, s, yw);
      if (this.building) for (const k of [0.06, 0.88]) this.box('wood', px, y + s * k, pz, s * 1.04, s * 0.1, s * 1.04, yw, { nav: false, collide: false });
    }
  }

  bunker(x, z, yaw, team) { bunker(this, x, z, yaw, team); }

  /** Una bolsa de arena suelta, sin colisión. */
  saco(x, y, z, yaw) {
    if (!this.building) return;
    this._bag ??= new THREE.CapsuleGeometry(0.17, 0.42, 3, 7).rotateZ(Math.PI / 2).scale(1, 0.82, 1.25);
    this.geo('burlap', this._bag, mat4(x, y, z, this.r(-0.06, 0.06), yaw, this.r(-0.05, 0.05)), { collide: false });
  }

  sandbags(x, z, len, yaw = 0, rows = 4) {
    if (!this.building) return;
    const F = this.frame(x, z, yaw);
    const g = (this._bag ??= new THREE.CapsuleGeometry(0.17, 0.42, 3, 7).rotateZ(Math.PI / 2).scale(1, 0.82, 1.25));
    const n = Math.floor(len / 0.68);
    const base = this.y(x, z);
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < n - (r & 1); i++) {
        const [px, pz] = F(-len / 2 + 0.34 + i * 0.68 + (r & 1) * 0.34, 0);
        this.geo('burlap', g, mat4(px, this.y(px, pz) + 0.12 + r * 0.24, pz, this.r(-0.06, 0.06), yaw + this.r(-0.09, 0.09), this.r(-0.04, 0.04)), { collide: false });
      }
    this.box('burlap', x, base - 0.3, z, len, rows * 0.24 + 0.32, 0.42, yaw, { invisible: true });
  }

  jersey(x, z, yaw = 0, n = 1) {
    if (!this.building) return;
    const F = this.frame(x, z, yaw);
    if (!this._jer) {
      const sh = new THREE.Shape([[-0.32, 0], [0.32, 0], [0.32, 0.12], [0.15, 0.38], [0.1, 1], [-0.1, 1], [-0.15, 0.38], [-0.32, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)));
      this._jer = new THREE.ExtrudeGeometry(sh, { depth: 2.9, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0, -1.45).rotateY(Math.PI / 2);
    }
    for (let i = 0; i < n; i++) {
      const [px, pz] = F((i - (n - 1) / 2) * 3.05, 0);
      const y = this.y(px, pz) - 0.06, yw = yaw + this.r(-0.05, 0.05);
      this.geo('concrete', this._jer, mat4(px, y, pz, 0, yw, 0));
      this.nav.push({ x: px, z: pz, hx: 1.45, hz: 0.3, yaw: yw, y0: y, y1: y + 1 });
    }
  }

  hedgehog(x, z) {
    if (!this.building) return;
    const y = this.y(x, z), a = this.r(0, 3);
    for (const [rx, rz] of [[0.75, 0], [-0.75, 0.6], [0.3, -0.85]])
      this.geo('rust', new THREE.BoxGeometry(0.16, 2.3, 0.16), mat4(x, y + 0.62, z, rx, a, rz));
    this.nav.push({ x, z, hx: 0.7, hz: 0.7, yaw: 0, y0: y, y1: y + 1.2 });
  }

  /** Resto quemado de una unidad: la malla la pone World con el modelo del mod, acá va la colisión. */
  wreck(x, z, yaw = 0, unidad = null) {
    if (!this.building) return;
    const [lado, pieza] = unidad ? ['oeste', unidad] : RESTOS_TIERRA[this.wrecks.length % RESTOS_TIERRA.length], t = deLado(lado), R = { ...FACCIONES[t].restos[pieza], modelo: modelo(t, pieza) }, y = this.y(x, z) + R.y;
    this.wrecks.push({ R, x, y, z, yaw });
    for (const [lx, lz, w, h, d] of R.cajas) { const [cx, cz] = this.frame(x, z, yaw)(lx, lz); this.box('rust', cx, y, cz, w, h, d, yaw, { invisible: true }); }
  }

  /** Vexillum: asta, travesaño con el paño colgando y remate de bronce. */
  estandarte(x, z, yaw, pano) {
    const y = this.y(x, z), F = this.frame(x, z, yaw), O = { collide: false, nav: false };
    this.cyl('dark', x, y - 0.2, z, 0.28, 0.24, 0.5, 14, { nav: false });
    this.cyl('wood', x, y, z, 0.05, 0.045, 5.2, 10, { nav: false });
    this.box('bronce', x, y + 4.55, z, 1.5, 0.07, 0.07, yaw, O);
    const [px, pz] = F(0, -0.05); this.box(pano, px, y + 2.5, pz, 1.25, 2.05, 0.03, yaw, O); this.box('bronce', px, y + 2.42, pz, 1.25, 0.09, 0.04, yaw, O);
    this.geo('bronce', new THREE.SphereGeometry(0.13, 12, 8), mat4(x, y + 5.3, z), { collide: false });
    for (const s of [-1, 1]) this.geo('bronce', new THREE.BoxGeometry(0.55, 0.2, 0.04), mat4(...((q) => [q[0], y + 5.5, q[1]])(F(s * 0.3, 0)), 0, yaw, s * 0.45), { collide: false });
  }

  mast(x, z, h = 22) {
    if (!this.building) return;
    const y = this.y(x, z), b = 1.1;
    for (const [sx, sz] of [[-1, -1], [1, -1], [0, 1]]) {
      const top = new THREE.Vector3(x + sx * 0.25, y + h, z + sz * 0.25), bot = new THREE.Vector3(x + sx * b, y - 0.3, z + sz * b);
      this.beam('red', bot, top, 0.09, true);
    }
    for (let k = 1; k < h / 1.6; k++) {
      const yy = y + k * 1.6, t = (k * 1.6) / h, r = b * (1 - t) + 0.25 * t;
      const P = [[-1, -1], [1, -1], [0, 1]].map(([sx, sz]) => new THREE.Vector3(x + sx * r, yy, z + sz * r));
      for (let i = 0; i < 3; i++) this.beam(k % 4 < 2 ? 'red' : 'white', P[i], P[(i + 1) % 3].clone().setY(yy + (k & 1 ? 1.2 : 0)), 0.045, false);
    }
    this.geo('white', new THREE.SphereGeometry(1.1, 14, 7, 0, 6.3, 0, 1.2), mat4(x + 0.5, y + h * 0.72, z, 0, 0.6, -1.4), { collide: false });
    this.geo('glowR', new THREE.SphereGeometry(0.16, 8, 6), mat4(x, y + h + 0.2, z), { collide: false });
    this.nav.push({ x, z, hx: 1.2, hz: 1.2, yaw: 0, y0: y, y1: y + 4 });
  }

  beam(mat, a, b, r, collide = true) {
    if (!this.building) return;
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    _q.setFromUnitVectors(_p.set(0, 1, 0), d.normalize());
    const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), _q, _s);
    this.geo(mat, new THREE.CylinderGeometry(r, r, L, 6), m, { collide });
  }

  turbine(x, z, h = 34, phase = 0) {
    const y = this.y(x, z);
    this.cyl('white', x, y - 0.5, z, 1.0, 0.5, h, 14);
    if (!this.building) return;
    this.geo('white', new THREE.BoxGeometry(1.5, 1.5, 4.2), mat4(x, y + h, z - 0.4), { collide: false });
    this.det.turbina(x, y, z, h);
    this.spin.push({ x, y: y + h, z: z + 2.0, phase, r: h * 0.52 });
  }

  lamp(x, z, yaw = 0) {
    const y = this.y(x, z);
    this.cyl('black', x, y - 0.2, z, 0.09, 0.07, 5.6, 8);
    const F = this.frame(x, z, yaw);
    const [ax, az] = F(0.7, 0);
    this.box('black', ax, y + 5.3, az, 1.5, 0.08, 0.1, yaw, { nav: false, collide: false });
    const [bx, bz] = F(1.35, 0);
    this.box('glowW', bx, y + 5.2, bz, 0.6, 0.08, 0.24, yaw, { nav: false, collide: false });
  }

  tree(x, z, s = 1, tipo = null) {
    if (!this.building) return;
    this.trees.push({ x, z, y: this.t.height(x, z) - 0.15, s, yaw: this.r(-0.35, 0.35), tone: this.rnd(), tipo });
    const y = this.t.height(x, z), g = tipo === 'ceiba' ? 1.9 : 1;
    this.geo('bark', new THREE.CylinderGeometry(0.16 * s * g, 0.24 * s * g, 4, 6), mat4(x, y + 1.9, z), { invisible: true, surface: 'wood' });
    this.nav.push({ x, z, hx: 0.22 * s * g, hz: 0.22 * s * g, yaw: 0, y0: y, y1: y + 3, tree: true });
  }

  rock(x, z, s = 1.5) {
    if (!this.building) return;
    // la elección gasta un número del azar; la vista la pone naturaleza.js con la misma matriz
    const k = (this.rnd() * 5) | 0, g = ((this._rk ??= [])[k] ??= rocaColision(k));
    const y = this.t.height(x, z), m = mat4(x, y + s * 0.18, z, this.r(-0.3, 0.3), this.r(0, 6), this.r(-0.3, 0.3), s, s * this.r(0.7, 1.1), s);
    this.geo('rock', g, m, { invisible: true });
    this.rocks.push({ x, z, s, k, m });
    if (s > 0.6) this.nav.push({ x, z, hx: s * 0.95, hz: s * 0.95, yaw: 0.7, y0: y, y1: y + s });
  }

  /** ¿Cae dentro de una huella ya reservada? */
  taken(x, z, m = 2) {
    for (const r of this.rects) {
      const dx = x - r.x, dz = z - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
      if (Math.abs(dx * c - dz * s) < r.hx + m && Math.abs(dx * s + dz * c) < r.hz + m) return true;
    }
    return false;
  }

  scatter(n, half, test, fn) {
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
      const x = this.r(-half, half), z = this.r(-half, half);
      if (this.taken(x, z, 3) || !test(x, z, this.y(x, z))) continue;
      fn(x, z);
      i++;
    }
  }

  /* ---------------------------------------------- estructuras de facción */

  /** Datacenter de la ASC: nave industrial con racks encendidos adentro. */
  datacenter(x, z, yaw = 0) {
    const w = 26, d = 17, h = 6.4;
    const y = this.pad(x, z, w / 2 + 3, d / 2 + 3, yaw);
    this.slab(x, y, z, w + 1, d + 1, yaw, 'dark');
    if (!this.building) return;
    const F = this.frame(x, z, yaw), hw = w / 2, hd = d / 2, fy = y + 0.12;
    const gate = (c) => ({ c, w: 4.4, y0: 0, y1: 3.6, frame: 'red' });
    const slit = (c) => ({ c, w: 2.6, y0: 3.9, y1: 4.7, frame: 'black' });
    this.wall('white', F, yaw, -hw, -hd, hw, -hd, fy, h, 0.4, [gate(7), slit(12.9), gate(19)]);
    this.wall('white', F, yaw, hw, hd, -hw, hd, fy, h, 0.4, [gate(7), slit(12.9), gate(19)]);
    this.wall('white', F, yaw, hw, -hd, hw, hd, fy, h, 0.4, [gate(8.5)]);
    this.wall('white', F, yaw, -hw, hd, -hw, -hd, fy, h, 0.4, [gate(8.5)]);
    let [px, pz] = F(0, 0);
    this.box('techo', px, fy + h, pz, w + 1.4, 0.35, d + 1.4, yaw, { nav: false });
    this.det.datacenter(x, fy, z, yaw, w, d, h);
    for (const lx of [-8.6, -2.6, 2.6, 8.6]) for (const lz of [-4.6, 4.6]) {
      if (Math.abs(lx) > 5 && Math.abs(lz) < 2) continue;
      const [rx, rz] = F(lx, lz * 0.72);
      this.box('black', rx, fy, rz, 0.95, 2.35, 3.4, yaw);
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        const [gx, gz] = F(lx + s * 0.49, lz * 0.72 - 1.3 + k * 0.65);
        this.box(k % 3 ? 'glowR' : 'glowW', gx, fy + 0.35 + (k * 0.37) % 1.6, gz, 0.03, 0.07, 0.42, yaw, { nav: false, collide: false });
        this.box('glowR', gx, fy + 1.1 + (k * 0.53) % 1.1, gz, 0.03, 0.05, 0.3, yaw, { nav: false, collide: false });
      }
    }
    for (const lx of [-9, -3, 3, 9]) {
      const [cx, cz] = F(lx, 0);
      this.cyl('corr', cx, fy + h + 0.35, cz, 1.7, 1.45, 1.9, 18, { nav: false });
      this.geo('black', new THREE.CylinderGeometry(1.25, 1.25, 0.1, 18), mat4(cx, fy + h + 2.27, cz), { collide: false });
    }
    for (const s of [-1, 1]) {
      const [sx, sz] = F(s * (hw + 0.24), 0);
      this.box('red', sx, fy + 4.4, sz, 0.12, 1.2, d * 0.8, yaw, { nav: false, collide: false });
      const [tx, tz] = F(0, s * (hd + 0.24));
      this.box('glowR', tx, fy + 5.5, tz, w * 0.7, 0.16, 0.1, yaw, { nav: false, collide: false });
    }
    this.lights.push({ x: px, y: fy + 4.6, z: pz, color: 0xff5a48, i: 26, range: 22 });
  }

  /** Vivero de bioacero del EFE: invernadero abierto con cubas incandescentes. */
  vivero(x, z, yaw = 0) {
    const L = 24, W = 13;
    const y = this.pad(x, z, L / 2 + 3, W / 2 + 3, yaw);
    this.slab(x, y, z, L + 1, W + 1, yaw, 'plank');
    if (!this.building) return;
    const F = this.frame(x, z, yaw), fy = y + 0.12;
    for (let i = 0; i <= 8; i++) {
      const lx = -L / 2 + (i * L) / 8;
      const g = new THREE.TorusGeometry(W / 2, 0.14, 6, 20, Math.PI);
      const [px, pz] = F(lx, 0);
      this.geo('green', g, mat4(px, fy, pz, 0, yaw + Math.PI / 2, 0, 1, 0.95, 1), { surface: 'metal' });
    }
    for (let k = 1; k < 8; k++) {
      const a = (k / 8) * Math.PI;
      const [px, pz] = F(0, Math.cos(a) * (W / 2));
      this.box('green', px, fy + Math.sin(a) * (W / 2) * 0.95 - 0.05, pz, L, 0.1, 0.1, yaw, { nav: false, collide: false });
    }
    for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) {
      if (this.rnd() < 0.34 || k === 0 || k === 6) { if (this.rnd() < 0.75) continue; }
      const a = ((k + 0.5) / 7) * Math.PI;
      const [px, pz] = F(-L / 2 + (i + 0.5) * (L / 8), Math.cos(a) * (W / 2 + 0.05));
      this.geo('pane', new THREE.BoxGeometry(L / 8 - 0.2, 0.03, 2.6), mat4(px, fy + Math.sin(a) * (W / 2) * 0.95, pz, Math.PI / 2 - a, yaw, 0), { collide: false });
    }
    for (const lx of [-7.5, -2.5, 2.5, 7.5]) for (const lz of [-3.4, 3.4]) {
      const [px, pz] = F(lx, lz);
      this.cyl('black', px, fy, pz, 1.05, 1.05, 0.55, 14);
      this.cyl('glowG', px, fy + 0.55, pz, 0.82, 0.82, 1.35, 14, { nav: false });
      this.cyl('green', px, fy + 1.9, pz, 1.05, 0.7, 0.35, 14, { nav: false });
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + lx;
        this.beam('bark', new THREE.Vector3(px + Math.cos(a), fy, pz + Math.sin(a)), new THREE.Vector3(px + Math.cos(a + 0.6) * 0.5, fy + this.r(2.6, 3.8), pz + Math.sin(a + 0.6) * 0.5), 0.08, false);
      }
    }
    const [cx, cz] = F(0, 0);
    this.lights.push({ x: cx, y: fy + 3.4, z: cz, color: 0x8dff5a, i: 24, range: 22 });
  }

  base(lado, x, z, yaw) {
    const team = FACCIONES[deLado(lado)];
    const F = this.frame(x, z, yaw);
    this.pad(x, z, 24, 24, yaw, null, 14);
    const P = (lx, lz) => { const [a, b] = F(lx, lz); return [a, b]; };
    const y = this.y(x, z);
    if (this.building) {
      const [hx, hz] = P(0, 19);
      this.cyl('dark', hx, y - 0.5, hz, 7.2, 7, 0.65, 28, { nav: false });
      this.geo(team.helipuerto, new THREE.TorusGeometry(5.4, 0.1, 5, 40), mat4(hx, y + 0.17, hz, Math.PI / 2), { collide: false });
      this.slabs.push({ x: hx, z: hz, hx: 5, hz: 5, yaw: 0, y: y + 0.15 });
    }
    if (team.base === 'cabanas') {
      const [ax, az] = P(-17, 2);
      this.house({ x: ax, z: az, w: 11, d: 8, yaw: yaw + Math.PI / 2, mat: 'plank', trim: 'wood', roof: 'gable', doors: 'nsew' });
      const [bx, bz] = P(17, 4);
      this.house({ x: bx, z: bz, w: 9, d: 7, yaw: yaw + Math.PI / 2, mat: 'plank', trim: 'wood', roof: 'gable', doors: 'nsew' });
    } else if (team.base === 'castro') {
      // cuarteles de legión: revoque claro, techo de tejas y estandartes a los lados del camino
      for (const [lx, lz, w, d] of [[-17, 2, 11, 8], [17, 4, 9, 7]]) { const [a, b] = P(lx, lz); this.house({ x: a, z: b, w, d, yaw: yaw + Math.PI / 2, mat: 'plaster', trim: 'purpura', roof: 'gable', doors: 'nsew' }); }
      if (this.building) for (const lx of [-9.5, 9.5]) for (const lz of [-19, -11]) this.estandarte(...P(lx, lz), yaw, team.marca);
    } else {
      for (const [lx, lz, l, m] of [[-18, 8, 0, 'white'], [-18, 4.9, 0, 'corrR'], [-18, 6.4, 1, 'corrR'], [18, 9, 0, 'white'], [18, 5.9, 0, 'corrR'], [18, 0, 0, 'corr']]) {
        const [cx, cz] = P(lx, lz);
        this.container(cx, cz, yaw, m, l);
      }
      const [mx, mz] = P(-20, 14);
      this.mast(mx, mz, 17);
    }
    for (const lx of [-13, 13]) {
      const [sx, sz] = P(lx, -21);
      this.jersey(sx, sz, yaw, 3);
    }
    for (const lx of [-6.5, 6.5]) {
      const [sx, sz] = P(lx, -23);
      this.sandbags(sx, sz, 4.8, yaw);
    }
    for (const [lx, lz] of [[-22, -12], [22, -12]]) {
      const [sx, sz] = P(lx, lz);
      this.lamp(sx, sz, yaw + (lx < 0 ? 0 : Math.PI));
    }
  }
}

const HONDO = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }); HONDO.name = 'hondo';
/**
 * Las pasadas de profundidad (sombras y prepaso) dibujan todo con un solo material: ahí cuarenta materiales no tienen por qué
 * ser cuarenta dibujos. Por cada sector se arma una malla con la forma de todo lo opaco, que solo se dibuja en esas pasadas,
 * y las mallas de cada material quedan para la pasada que sí usa su material. Lo que frena en un navegador es la cantidad de
 * dibujos, no los triángulos.
 */
export function hondos(group, S) {
  const C = new Map();
  for (const m of group.children) {
    const ud = m.userData, mat = m.material, g = m.geometry;
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !/^(kit|det)-/.test(m.name) || ud.owNoPrepass || ud.owNoShadow || ud.owRecorte || ud.owGeoSombra) continue;
    if (!mat || Array.isArray(mat) || mat.transparent || !g?.attributes.position || !g.attributes.normal) continue;
    if (m.position.lengthSq() || m.quaternion.w !== 1 || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const c = g.boundingSphere.center, id = Math.round(c.x / S) + ',' + Math.round(c.z / S);
    let l = C.get(id); if (!l) C.set(id, (l = []));
    l.push(m);
  }
  for (const l of C.values()) {
    if (l.length < 2) continue;
    const G = l.map((m) => { const g = m.geometry, q = new THREE.BufferGeometry(), n = g.attributes.position.count; q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); if (g.index) q.setIndex(g.index); else { const I = new Uint32Array(n); for (let i = 0; i < n; i++) I[i] = i; q.setIndex(new THREE.BufferAttribute(I, 1)); } return q; });
    const u = mergeGeometries(G, false); if (!u) continue;
    const h = new THREE.Mesh(u, HONDO); h.name = 'hondo'; h.userData.owSoloHondo = true;
    group.add(h);
    for (const m of l) m.userData.owNoPrepass = true;
  }
}

/**
 * Después de repartir por sectores quedan materiales con cuatro triángulos en cada uno. Los que en todo el mapa suman poco van
 * en una sola malla: dibujar de más unos miles de triángulos que quedan a la espalda sale mucho menos que diez dibujos.
 * No toca las que se apagan por distancia (`celdas`).
 */
export function juntas(group, celdas, tope = 24000) {
  const aparte = new Set(); for (const c of celdas ?? []) for (const m of c.mallas) aparte.add(m);
  const C = new Map(), tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  for (const m of group.children) {
    const ud = m.userData; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || aparte.has(m) || ud.owSoloHondo || !/^(kit|det)-/.test(m.name) || ud.owRecorte || ud.owGeoSombra || Array.isArray(m.material) || m.material.transparent) continue;
    if (m.position.lengthSq() || m.quaternion.w !== 1 || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1 || m.children.length) continue;
    const id = [m.material.id, !!ud.owNoShadow, !!ud.owNoPrepass, !!m.geometry.index, Object.keys(m.geometry.attributes).sort().join()].join('|');
    let l = C.get(id); if (!l) C.set(id, (l = [])); l.push(m);
  }
  for (const l of C.values()) {
    if (l.length < 2 || l.reduce((n, m) => n + tris(m.geometry), 0) > tope) continue;
    const g = mergeGeometries(l.map((m) => m.geometry), false); if (!g) continue;
    const u = new THREE.Mesh(g, l[0].material); u.name = l[0].name; Object.assign(u.userData, l[0].userData);
    for (const m of l) { group.remove(m); m.geometry.dispose(); }
    group.add(u);
  }
}

/** Fusiona lo acumulado en mallas y registra la colisión. */
export function flushKit(kit, group, getMat, physics) {
  const ids = [];
  kit.celdas = kit.det.volcar(group, getMat);
  // una malla por material y sector: así lo que queda a la espalda no se dibuja
  const S = kit.celda ?? 110;
  for (const [k, list] of kit.vis) {
    const cells = new Map();
    for (const g of list) {
      const p = g.attributes.position.array, id = Math.round(p[0] / S) + ',' + Math.round(p[2] / S);
      let l = cells.get(id);
      if (!l) cells.set(id, (l = []));
      l.push(g);
    }
    for (const l of cells.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(l, false), getMat(k));
      mesh.name = 'kit-' + k;
      if (k === 'pane' || k.startsWith('glow')) mesh.userData.owNoShadow = true;
      group.add(mesh);
    }
  }
  hondos(group, S);
  juntas(group, kit.celdas);
  for (const [s, list] of kit.col) {
    const g = mergeGeometries(list.map((c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', c.attributes.position); return q; }), false);
    const mesh = new THREE.Mesh(g);
    mesh.updateMatrixWorld(true);
    ids.push(physics.addStatic(mesh, s));
    g.userData.collisionOnly = true;
  }
  return ids;
}
