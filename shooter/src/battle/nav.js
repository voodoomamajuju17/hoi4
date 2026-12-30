import { clamp } from './noise.js';
import { bandos } from '../facciones/index.js';

/** Altura de una rampa en un punto. */
const altura = (p, x, z) => p.ya + (p.yb - p.ya) * clamp(((p.eje === 'x' ? x : z) - p.a) / p.L, 0, 1);

/**
 * Navegación por campos de flujo. Una grilla de 1 m para infantería y otra de
 * 3 m para vehículos; por cada objetivo se precalcula la distancia caminable
 * (Dijkstra) y los bots solo bajan la pendiente: costo por bot ~0.
 */
export class NavMap {
  constructor(world, kit) {
    this.world = world;
    const { map, terrain } = world;
    this.half = map.half;
    this.n = map.half * 2;
    const n = this.n;
    this.walk = new Uint8Array(n * n); // 0 libre, 1 bloqueado
    this.cost = new Uint8Array(n * n).fill(1);
    this.fy = new Float32Array(n * n);
    const sea = map.sea;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = i + 0.5 - this.half, z = j + 0.5 - this.half, k = j * n + i;
        const y = terrain.height(x, z);
        this.fy[k] = y;
        const s = Math.hypot(terrain.height(x + 1, z) - terrain.height(x - 1, z), terrain.height(x, z + 1) - terrain.height(x, z - 1)) / 2;
        if (s > 0.95 || map.interior) this.walk[k] = 1; // adentro solo se pisan las losas
        if (sea != null && !map.ice && y < sea - 0.85) this.walk[k] = 1;
        if (sea != null && y < sea) this.cost[k] = 2;
        if (i < 2 || j < 2 || i > n - 3 || j > n - 3) this.walk[k] = 1;
      }
    this.base = Float32Array.from(this.fy); this.puente = new Uint8Array(n * n);
    if (map.interior) this._losas(kit);
    else for (const s of kit.slabs) this._raster(s, 0, (k) => { this.fy[k] = Math.max(this.fy[k], s.y); if (s.puente) { this.walk[k] = 0; this.cost[k] = 1; this.puente[k] = 1; } });
    for (const o of kit.nav) {
      this._raster(o, 0.3, (k) => {
        const f = this.fy[k];
        if (o.y1 > f + 0.55 && o.y0 < f + 1.6) this.walk[k] = 1;
      });
    }
    const malla = kit.mallas?.length ? this._mallas(kit.mallas) : null;
    if (map.interior) this._bordes();
    // trincheras: el fondo se camina, las paredes no; se entra y se sale por las rampas de las puntas
    this.enZanja = new Uint8Array(n * n);
    for (const Z of terrain.zanjas) this._porZanja(Z, 2.2, (k, d, prof) => {
      if (d < 1.02 && prof > 0.5) this.enZanja[k] = 1;
      if (prof > 0.5 && d > 1.02 && d < 1.75) this.walk[k] = 1;
      if (d < 1.02 && prof > 0.2 && this.walk[k] && !this._ocupa(kit, k)) this.walk[k] = 0;
    });
    this._cobertura(kit);
    if (map.interior) return this._camposInterior(map);
    // vehículos: celda 3 m, bloqueada si hay un obstáculo a menos de ~1.6 m
    const m = (this.vn = Math.floor(n / 3));
    this.vwalk = new Uint8Array(m * m);
    const near = new Uint8Array(n * n);
    for (const o of kit.nav) if (o.y1 - o.y0 > 0.5) this._raster(o, 1.5, (k) => { if (o.y1 > this.fy[k] + 0.5 && o.y0 < this.fy[k] + 2) near[k] = 1; });
    this.solid = new Uint8Array(n * n); // para choque de vehículos
    for (const o of kit.nav) this._raster(o, 0.15, (k) => { if (o.y1 > this.fy[k] + 0.7 && o.y0 < this.fy[k] + 2) this.solid[k] = 1; });
    if (malla) for (const k of malla) { this.solid[k] = 1; for (const q of [k, k - 1, k + 1, k - n, k + n]) near[q] = 1; }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < m; i++) {
        let bad = 0;
        for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) {
          const k = (j * 3 + b) * n + i * 3 + a;
          if (near[k] || (this.walk[k] && !this._treeOnly)) bad++;
        }
        const x = i * 3 + 1.5 - this.half, z = j * 3 + 1.5 - this.half;
        const s = Math.hypot(terrain.height(x + 2, z) - terrain.height(x - 2, z), terrain.height(x, z + 2) - terrain.height(x, z - 2)) / 4;
        const pu = this.puente[(j * 3 + 1) * n + i * 3 + 1];
        if (bad > 1 || (s > 0.6 && !pu) || (sea != null && !pu && !map.ice && terrain.height(x, z) < sea - 0.7)) this.vwalk[j * m + i] = 1;
      }
    for (const Z of terrain.zanjas) this._porZanja(Z, 2.4, (k) => { const i = k % n, j = (k / n) | 0, q = ((j / 3) | 0) * m + ((i / 3) | 0); if (i / 3 < m && j / 3 < m) this.vwalk[q] = 1; });
    // los vehículos prefieren no pasar pegados a las armas fijas
    const vc = new Uint8Array(m * m).fill(1);
    for (const f of this.world.fijas ?? []) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const d = Math.hypot(i * 3 + 1.5 - this.half - f.x, j * 3 + 1.5 - this.half - f.z); if (d < 6.5) vc[j * m + i] = Math.max(vc[j * m + i], d < 4.6 ? 9 : 3); }
    const goals = [...map.flags.map((f) => ({ key: f.id, x: f.x, z: f.z })), ...bandos().map((t) => ({ key: t, ...map.bases[t] }))];
    this.fields = {};
    this.vfields = {};
    // zona conectada con la base: un objetivo encerrado se corre a la celda alcanzable más cercana
    const B = map.bases.oeste;
    this._reach = null;
    const rw = this._flood(this.walk, n, 1, B.x, B.z, null), rv = this._flood(this.vwalk, m, 3, B.x, B.z, null); this._rw = rw; this._rv = rv; this._vc = vc;
    for (const g of goals) {
      this._reach = rw;
      this.fields[g.key] = this._flood(this.walk, n, 1, g.x, g.z, this.cost);
      // dos rodeos por punto, uno por cada lado: así los escuadrones no van todos por el mismo camino
      if (g.key.length === 1) for (const [r, sg] of [['n', -1], ['s', 1]]) {
        const c = Uint8Array.from(this.cost);
        for (let j = 0; j < n; j++) { const z = (j + 0.5 - this.half - g.z) * sg, q = z < 6 ? 2 : 0; if (q) for (let i = 0; i < n; i++) { const x = Math.abs(i + 0.5 - this.half - g.x); if (x > 16 && x < 95) c[j * n + i] *= q; } }
        this.fields[g.key + r] = this._flood(this.walk, n, 1, g.x, g.z, c);
      }
      this._reach = rv;
      this.vfields[g.key] = this._flood(this.vwalk, m, 3, g.x, g.z, vc);
    }
  }

  /** Mallas sueltas (el monumento de una capital): bloquea las celdas donde algún triángulo pasa a la altura del cuerpo. Devuelve las celdas. */
  _mallas(L) {
    const { n, half, fy, walk } = this, R = new Set(), A = [0, 1, 2].map(() => [0, 0, 0]), nivel = (k) => Math.round(fy[k] * 2) / 2, ij = (v) => Math.max(2, Math.min(n - 3, Math.floor(v + half)));
    let ny = 0; const marca = (x, z) => { const i = Math.floor(x + half), j = Math.floor(z + half); if (i > 1 && j > 1 && i < n - 2 && j < n - 2 && nivel(j * n + i) === ny) R.add(j * n + i); };
    const corta = (P, y0, s) => { const q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = s * (a[1] - y0), db = s * (b[1] - y0); if (da >= 0) q.push(a); if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); q.push([a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k]); q[q.length - 1][1] = y0; } } return q; };
    for (const o of L) {
      const g = o.geometry, p = g.attributes.position, I = g.index, e = o.matrixWorld.elements, V = (v, d) => { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); d[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; d[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; d[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      for (let t = 0; t < I.count; t += 3) {
        for (let c = 0; c < 3; c++) V(I.getX(t + c), A[c]); const y0 = Math.min(A[0][1], A[1][1], A[2][1]), y1 = Math.max(A[0][1], A[1][1], A[2][1]);
        // un triángulo grande puede pasar por encima de pisos distintos (un canal y su puente): se mira contra cada uno
        const x0 = ij(Math.min(A[0][0], A[1][0], A[2][0])), x1 = ij(Math.max(A[0][0], A[1][0], A[2][0])), z0 = ij(Math.min(A[0][2], A[1][2], A[2][2])), z1 = ij(Math.max(A[0][2], A[1][2], A[2][2])), N = new Set(); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) N.add(nivel(j * n + i));
        for (ny of N) {
          const lo = ny + 0.5, hi = ny + 1.7; if (y1 < lo || y0 > hi) continue; let P = corta(A.map((a) => [...a]), lo, 1); if (P.length) P = corta(P, hi, -1); if (!P.length) continue;
          for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], N = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.4) || 1; for (let q = 0; q <= N; q++) marca(a[0] + ((b[0] - a[0]) * q) / N, a[2] + ((b[2] - a[2]) * q) / N); }
          if (P.length > 2) { const xs = P.map((q) => q[0]), zs = P.map((q) => q[2]); for (let z = Math.floor(Math.min(...zs)) + 0.5; z < Math.max(...zs); z++) for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][2] > z !== P[j][2] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][2])) / (P[j][2] - P[i][2]) + P[i][0]) d = !d; if (d) marca(x, z); } }
        }
      }
    }
    for (const k of R) walk[k] = 1; return R;
  }

  /** Interiores: el piso sale de las losas y las rampas (`pend`). Todo lo demás es vacío. */
  _losas(kit) {
    const { n, half } = this; this.ramp = new Int16Array(n * n).fill(-1); this.pend = [];
    for (const s of kit.slabs) {
      const p = s.pend, ip = p ? this.pend.push(p) - 1 : -1;
      this._raster(s, 0, (k) => {
        const y = p ? altura(p, (k % n) + 0.5 - half, ((k / n) | 0) + 0.5 - half) : s.y;
        if (this.walk[k] === 1 || y > this.fy[k]) { this.fy[k] = y; this.ramp[k] = ip; }
        const i = k % n, j = (k / n) | 0; if (i > 1 && j > 1 && i < n - 2 && j < n - 2) this.walk[k] = 0;
      });
    }
  }
  /** Nadie camina pegado a un desnivel: se bloquean las celdas de los dos lados del escalón. */
  _bordes() {
    const { n, fy, walk } = this, cae = new Uint8Array(n * n), libre = Uint8Array.from(walk);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; for (const q of [k - 1, k + 1, k - n, k + n]) if (Math.abs(fy[q] - fy[k]) > 0.6) { cae[k] = 1; break; } }
    for (let k = 0; k < n * n; k++) if (cae[k] && !libre[k]) walk[k] = 1;
  }
  _camposInterior(map) {
    const { n } = this; this.vn = 1; this.vwalk = new Uint8Array(1).fill(1); this.solid = Uint8Array.from(this.walk); this.fields = {}; this.vfields = {}; this._reach = null;
    const B = map.bases.oeste; this._rw = this._flood(this.walk, n, 1, B.x, B.z, null);
    for (const g of [...map.flags.map((f) => ({ ...f, key: f.id })), ...(map.sitios ?? []).map((s) => ({ ...s, key: s.id })), ...bandos().map((t) => ({ key: t, ...map.bases[t] }))]) {
      this.campo(g.key, g.x, g.z);
      // tres caminos posibles hacia cada objetivo: el directo y uno que evita cada mitad
      if (g.name) for (const [r, sg] of [['n', -1], ['s', 1]]) {
        const c = Uint8Array.from(this.cost); for (let j = 0; j < n; j++) { const z = (j + 0.5 - this.half) * sg; if (z < 9) for (let i = 0; i < n; i++) { const x = i + 0.5 - this.half; if (Math.abs(x - g.x) > 8 && x > -26 && x < 46) c[j * n + i] *= 3; } }
        this._reach = this._rw; this.fields[g.key + r] = this._flood(this.walk, n, 1, g.x, g.z, c);
      }
    }
  }
  /** Calcula (o recalcula) el camino hacia un punto cualquiera. */
  campo(key, x, z) {
    if (this._rv) { this._reach = this._rv; this.vfields[key] = this._flood(this.vwalk, this.vn, 3, x, z, this._vc); }
    this._reach = this._rw; return (this.fields[key] = this._flood(this.walk, this.n, 1, x, z, this.cost));
  }

  /** Camino hacia un punto que se mueve, calculado solo hasta donde están los que lo van a usar. Devuelve cuántas celdas recorrió. */
  campoHasta(key, x, z, quienes, margen = 16, vehiculo = false) {
    const metas = [];
    for (const p of quienes) { let k = this.cell(p.x, p.z); if (k < 0) continue; if (this.walk[k] || this._rw[k] > 1e8) { let b = -1; for (const q of [1, -1, this.n, -this.n, this.n + 1, this.n - 1, 1 - this.n, -1 - this.n]) if (this._rw[k + q] < 1e8) { b = k + q; break; } if (b < 0) continue; k = b; } metas.push(k); }
    const fin = { metas, margen, D: this.fields[key] }; this._reach = this._rw; this.fields[key] = this._flood(this.walk, this.n, 1, x, z, this.cost, fin);
    if (vehiculo && this._rv) { this._reach = this._rv; this.vfields[key] = this._flood(this.vwalk, this.vn, 3, x, z, this._vc, { metas: [], margen: 1e9, D: this.vfields[key] }); }
    return fin.visto;
  }

  /** Recorre las celdas a menos de `r` de una trinchera: fn(celda, distancia al eje, profundidad ahí). */
  _porZanja(Z, r, fn) {
    const { n, half } = this;
    for (let j = Math.max(0, Math.floor(Z.z0 - r + half)); j <= Math.min(n - 1, Math.ceil(Z.z1 + r + half)); j++)
      for (let i = Math.max(0, Math.floor(Z.x0 - r + half)); i <= Math.min(n - 1, Math.ceil(Z.x1 + r + half)); i++) {
        const q = this.world.terrain.enZanja(Z, i + 0.5 - half, j + 0.5 - half);
        if (q.d < r) fn(j * n + i, q.d, q.prof);
      }
  }
  _ocupa(kit, k) {
    const x = (k % this.n) + 0.5 - this.half, z = ((k / this.n) | 0) + 0.5 - this.half;
    return kit.nav.some((o) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < o.hx + 0.3 && Math.abs(dx * s + dz * c) < o.hz + 0.3 && o.y1 > this.fy[k] + 0.55; });
  }

  /** De qué lados tapa cada celda libre a alguien agachado: un bit por cada uno de los 8 rumbos. */
  _cobertura(kit) {
    const { n, fy, walk } = this, tope = Float32Array.from(fy), C = (this.cub = new Uint8Array(n * n));
    for (const o of kit.nav) this._raster(o, 0.3, (k) => { if (o.y0 < fy[k] + 0.7) tope[k] = Math.max(tope[k], o.y1); });
    const D = NavMap.RUMBOS;
    for (let j = 3; j < n - 3; j++) for (let i = 3; i < n - 3; i++) {
      const k = j * n + i; if (walk[k]) continue;
      let m = 0;
      for (let d = 0; d < 8; d++) { const q = D[d][1] * n + D[d][0]; if (tope[k + q] - fy[k] > 0.85 || tope[k + q * 2] - fy[k] > 1.15) m |= 1 << d; }
      C[k] = m;
    }
  }
  /** ¿La celda de (x,z) tapa de lo que viene desde (tx,tz)? 0 nada, 1 de costado, 2 de frente. */
  cubre(x, z, tx, tz) {
    const k = this.cell(x, z); if (k < 0 || !this.cub[k]) return 0;
    const d = Math.round(Math.atan2(tz - z, tx - x) / 0.7854) & 7, m = this.cub[k];
    return m & (1 << d) ? 2 : m & ((1 << ((d + 1) & 7)) | (1 << ((d + 7) & 7))) ? 1 : 0;
  }
  /** Celda libre y alcanzable más cercana a un punto; false si no hay a menos de `r`. */
  libreCerca(key, x, z, r, out) {
    const { n, half } = this, ci = (x + half) | 0, cj = (z + half) | 0; let b = 1e9;
    for (let j = Math.max(0, cj - r); j <= Math.min(n - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(n - 1, ci + r); i++) {
      const k = j * n + i; if (this.walk[k] || this.fields[key][k] > 1e8) continue;
      const px = i + 0.5 - half, pz = j + 0.5 - half, d = (px - x) ** 2 + (pz - z) ** 2; if (d < b) { b = d; out.x = px; out.z = pz; }
    }
    return b < 1e9;
  }

  _raster(o, pad, fn) {
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw), hx = o.hx + pad, hz = o.hz + pad;
    const ex = Math.abs(hx * c) + Math.abs(hz * s), ez = Math.abs(hx * s) + Math.abs(hz * c);
    const { n, half } = this;
    const i0 = clamp(Math.floor(o.x - ex + half), 0, n - 1), i1 = clamp(Math.ceil(o.x + ex + half), 0, n - 1);
    const j0 = clamp(Math.floor(o.z - ez + half), 0, n - 1), j1 = clamp(Math.ceil(o.z + ez + half), 0, n - 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = i + 0.5 - half - o.x, dz = j + 0.5 - half - o.z;
        if (Math.abs(dx * c - dz * s) <= hx && Math.abs(dx * s + dz * c) <= hz) fn(j * n + i);
      }
  }

  /** `fin`: { metas, margen, D } corta cuando ya llegó a esas celdas (y un poco más) y reusa el arreglo. */
  _flood(block, n, cell, gx, gz, cost, fin = null) {
    const D = fin?.D?.length === n * n ? fin.D.fill(1e9) : new Float32Array(n * n).fill(1e9); let tope = Infinity, visto = 0;
    const half = this.half;
    // cola por cubetas (costos chicos): Dijkstra aproximado, ~lineal
    const buckets = [];
    const push = (k, d) => { const b = d | 0; (buckets[b] ??= []).push(k); };
    let gi = clamp(((gx + half) / cell) | 0, 0, n - 1), gj = clamp(((gz + half) / cell) | 0, 0, n - 1);
    for (let r = 0; r < 14; r++) { // celda libre más cercana al objetivo
      let ok = false;
      for (let b = -r; b <= r && !ok; b++) for (let a = -r; a <= r && !ok; a++) {
        const i = gi + a, j = gj + b;
        if (i >= 0 && j >= 0 && i < n && j < n && !block[j * n + i] && !(this._reach && this._reach[j * n + i] > 1e8)) { gi = i; gj = j; ok = true; }
      }
      if (ok) break;
    }
    D[gj * n + gi] = 0;
    push(gj * n + gi, 0);
    const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    for (let b = 0; b < buckets.length; b++) {
      if (fin && tope === Infinity && !(b & 3) && fin.metas.every((k) => D[k] <= b)) tope = b + fin.margen;
      if (b > tope) break;
      const q = buckets[b];
      if (!q) continue;
      visto += q.length;
      for (let h = 0; h < q.length; h++) {
        const k = q[h], d = D[k];
        if ((d | 0) !== b) continue;
        const i = k % n, j = (k / n) | 0;
        for (const [a, c, w] of N8) {
          const x = i + a, y = j + c;
          if (x < 0 || y < 0 || x >= n || y >= n) continue;
          const m = y * n + x;
          if (block[m]) continue;
          if (a && c && (block[j * n + x] || block[y * n + i])) continue;
          const nd = d + w * (cost ? cost[m] : 1);
          if (nd < D[m] - 1e-4) { D[m] = nd; push(m, nd); }
        }
      }
    }
    if (fin) fin.visto = visto;
    return D;
  }

  cell(x, z) {
    const i = (x + this.half) | 0, j = (z + this.half) | 0;
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i;
  }
  blocked(x, z) { const k = this.cell(x, z); return k < 0 || this.walk[k] === 1; }
  isSolid(x, z) { const k = this.cell(x, z); return k < 0 || this.solid[k] === 1; }
  floorAt(x, z) {
    const k = this.cell(x, z);
    if (this.ramp) { if (k < 0) return this.world.terrain.height(x, z); const p = this.pend[this.ramp[k]]; return p ? altura(p, x, z) : this.fy[k]; }
    const y = this.world.terrain.height(x, z);
    return k < 0 ? y : this.fy[k] > this.base[k] + 0.02 ? Math.max(y, this.fy[k]) : y;
  }
  dist(key, x, z) { const k = this.cell(x, z); return k < 0 ? 1e9 : this.fields[key]?.[k] ?? 1e9; }

  /** Punto unos pasos adelante bajando el campo; false si no hay camino. */
  ahead(key, x, z, steps, out, vehicle = false) {
    const F = vehicle ? this.vfields[key] : this.fields[key]; if (!F) return false;
    const n = vehicle ? this.vn : this.n, cell = vehicle ? 3 : 1;
    let i = clamp(((x + this.half) / cell) | 0, 0, n - 1), j = clamp(((z + this.half) / cell) | 0, 0, n - 1);
    let k = j * n + i;
    if (F[k] > 1e8) { // parado en celda bloqueada: ir a la vecina alcanzable
      let best = 1e9, bk = -1;
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
        const q = (j + b) * n + i + a;
        if (i + a < 0 || i + a >= n || j + b < 0 || j + b >= n) continue;
        if (F[q] < 1e8 && a * a + b * b < best) { best = a * a + b * b; bk = q; }
      }
      if (bk < 0) return false;
      k = bk;
    } else {
      for (let s = 0; s < steps; s++) {
        i = k % n; j = (k / n) | 0;
        let best = F[k], bk = k;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          const x2 = i + a, y2 = j + b;
          if (x2 < 0 || y2 < 0 || x2 >= n || y2 >= n) continue;
          const q = y2 * n + x2;
          if (F[q] < best) { best = F[q]; bk = q; }
        }
        if (bk === k) break;
        k = bk;
        (this._path ??= new Int32Array(16))[s] = k;
        this._pn = s + 1;
      }
      // el tramo recto tiene que estar libre: si corta una esquina, apunta más cerca
      if (this._pn > 1) {
        let s = Math.min(this._pn, steps) - 1;
        for (; s > 0; s--) if (this.clear(x, z, ((this._path[s] % n) + 0.5) * cell - this.half, (((this._path[s] / n) | 0) + 0.5) * cell - this.half, vehicle)) break;
        k = this._path[s];
      }
      this._pn = 0;
    }
    out.x = ((k % n) + 0.5) * cell - this.half;
    out.z = (((k / n) | 0) + 0.5) * cell - this.half;
    return true;
  }

  /** Línea recta caminable: recorre todas las celdas que toca, así no roza esquinas. */
  clear(x0, z0, x1, z1, vehicle = false) {
    const h = this.half, n = vehicle ? this.vn : this.n, W = vehicle ? this.vwalk : this.walk, e = vehicle ? 1 / 3 : 1;
    x0 = (x0 + h) * e; z0 = (z0 + h) * e; x1 = (x1 + h) * e; z1 = (z1 + h) * e;
    let i = Math.floor(x0), j = Math.floor(z0); const ie = Math.floor(x1), je = Math.floor(z1);
    if (Math.min(i, j, ie, je) < 0 || Math.max(i, j, ie, je) >= n) return false;
    const dx = x1 - x0, dz = z1 - z0, si = Math.sign(dx), sj = Math.sign(dz), ax = Math.abs(1 / (dx || 1e-9)), az = Math.abs(1 / (dz || 1e-9));
    let tx = (si > 0 ? i + 1 - x0 : x0 - i) * ax, tz = (sj > 0 ? j + 1 - z0 : z0 - j) * az;
    for (let q = 0; q < 200 && (i !== ie || j !== je); q++) {
      if (Math.abs(tx - tz) < 1e-6) { if (W[j * n + i + si] || W[(j + sj) * n + i]) return false; i += si; j += sj; tx += ax; tz += az; }
      else if (tx < tz) { i += si; tx += ax; } else { j += sj; tz += az; }
      if (i < 0 || j < 0 || i >= n || j >= n || W[j * n + i]) return false;
    }
    return true;
  }

  /** Posición libre al azar cerca de un punto, alcanzable desde ese objetivo. */
  randomNear(key, x, z, r, rnd, out) {
    for (let t = 0; t < 40; t++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r;
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!this.blocked(px, pz) && this.dist(key, px, pz) < r * 3 + 12) { out.x = px; out.z = pz; return true; }
    }
    out.x = x; out.z = z;
    return false;
  }
}
NavMap.RUMBOS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
