/**
 * Caminos. Una grilla de 3 m con dos clases: 0 a pie, 1 vehículo (las aéreas no la usan).
 * - Campo de flujo: distancia de cada celda a una meta. Se hace una vez por orden y por clase, sirve para uno o para doscientos,
 *   se guarda y se reparte entre pasos (`avanza`).
 * - `ve`: ¿se puede ir derecho, con todo el ancho del cuerpo? Es lo que hace que no caminen en zigzag de celda en celda.
 * - `atajo`: búsqueda corta y suelta, para el que tiene que rodear algo chico y no hay campo que le sirva.
 */
export const LEJOS = 65535;
const DI = [1, 1, 0, -1, -1, -1, 0, 1], DJ = [0, 1, 1, 1, 0, -1, -1, -1];   // pares: rectas; impares: diagonales
const CUBETAS = 64;                                                        // tiene que ser mayor que el paso más caro
const GUARDADOS = 56;                                                      // campos que se conservan aunque nadie los use

/** Lo menos que puede costar ir de una celda a otra. */
const falta = (k, n, bi, bj) => { const i = Math.abs((k % n) - bi), j = Math.abs(((k / n) | 0) - bj); return i > j ? 5 * i + 2 * j : 5 * j + 2 * i; };

export class Nav {
  constructor(mapa) {
    const { n, celda, medio, paso } = mapa;
    this.n = n; this.celda = celda; this.medio = medio; this.borde = medio - celda;
    this.salto = DI.map((d, q) => DJ[q] * n + d);
    this.libre = []; this.holg = []; this.vec = []; this.zona = []; this.recta = []; this.diag = []; this.mayor = [0, 0];
    for (let c = 0; c < 2; c++) this._clase(c, paso);
    this.campos = []; this.cola = []; this.reloj = 0;
    this.cub = Array.from({ length: CUBETAS }, () => new Int32Array(512)); this.cuantos = new Int32Array(CUBETAS); this.enCola = 0; this.dist = 0;
    this._g = new Int32Array(n * n); this._padre = new Int32Array(n * n); this._sello = new Int32Array(n * n); this._ns = 0;
    this._hk = new Int32Array(8192); this._hf = new Int32Array(8192); this._tramo = new Int32Array(512);
  }

  _clase(c, paso) {
    const n = this.n, N = n * n, L = new Uint8Array(N), H = new Uint8Array(N), V = new Uint8Array(N), Z = new Int32Array(N);
    for (let k = 0; k < N; k++) { const i = k % n, j = (k / n) | 0; L[k] = i && j && i < n - 1 && j < n - 1 && (c ? paso[k] === 0 : paso[k] < 2) ? 1 : 0; }
    // holgura: a cuántas celdas está lo cerrado más próximo (1 = pegada)
    for (let k = 0; k < N; k++) H[k] = L[k] ? Math.min(250, 1 + Math.min(H[k - 1], H[k - n], H[k - n - 1], H[k - n + 1])) : 0;
    for (let k = N - 1; k >= 0; k--) if (L[k]) H[k] = Math.min(H[k], 1 + H[k + 1], 1 + H[k + n], 1 + H[k + n + 1], 1 + H[k + n - 1]);
    for (let k = 0; k < N; k++) if (L[k]) for (let q = 0; q < 8; q++) {
      if (!L[k + this.salto[q]]) continue;
      if (q & 1 && (!L[k + this.salto[(q + 1) & 7]] || !L[k + this.salto[q - 1]])) continue;   // nadie corta una esquina
      V[k] |= 1 << q;
    }
    // zonas unidas entre sí; `mayor` es la más grande
    const pila = new Int32Array(N); let id = 0, best = 0;
    for (let s = 0; s < N; s++) {
      if (!L[s] || Z[s]) continue; let t = 0, tam = 0; pila[t++] = s; Z[s] = ++id;
      while (t) { const k = pila[--t]; tam++; for (let q = 0; q < 8; q++) if (V[k] & (1 << q)) { const m = k + this.salto[q]; if (!Z[m]) { Z[m] = id; pila[t++] = m; } } }
      if (tam > best) { best = tam; this.mayor[c] = id; }
    }
    // costo por celda. [0] para grupos chicos, [1] para grandes, que esquivan los pasos angostos si el rodeo es razonable
    const R = [new Uint8Array(N), new Uint8Array(N)], D = [new Uint8Array(N), new Uint8Array(N)];
    const ancho = (k, q) => { let a = 1; for (const s of [this.salto[q], -this.salto[q]]) for (let m = k + s, r = 0; r < 3 && L[m]; r++, m += s) a++; return a; };
    for (let k = 0; k < N; k++) {
      if (!L[k]) continue; const h = H[k]; let p = h === 1 ? (c ? 8 : 6) : h === 2 && c ? 6 : 5, g = p;
      if (h === 1) { const a = Math.min(ancho(k, 0), ancho(k, 1), ancho(k, 2), ancho(k, 3)); if (a === 1) g += c ? 24 : 8; else if (a === 2) g += c ? 10 : 2; }
      R[0][k] = p; D[0][k] = Math.round(p * 1.4); R[1][k] = g; D[1][k] = Math.round(g * 1.4);
    }
    this.libre[c] = L; this.holg[c] = H; this.vec[c] = V; this.zona[c] = Z; this.recta[c] = R; this.diag[c] = D;
  }

  celdaDe(x, z) {
    const n = this.n; let i = ((x + this.medio) / this.celda) | 0, j = ((z + this.medio) / this.celda) | 0;
    i = i < 0 ? 0 : i >= n ? n - 1 : i; j = j < 0 ? 0 : j >= n ? n - 1 : j; return j * n + i;
  }
  cx(k) { return -this.medio + ((k % this.n) + 0.5) * this.celda; }
  cz(k) { return -this.medio + (((k / this.n) | 0) + 0.5) * this.celda; }

  /** Celda de la zona pedida más cercana al punto; -1 si esa zona no existe. */
  cercana(c, x, z, zona) {
    const n = this.n, Z = this.zona[c], k0 = this.celdaDe(x, z); if (Z[k0] === zona) return k0;
    const i0 = k0 % n, j0 = (k0 / n) | 0; let best = -1, bd = Infinity;
    for (let r = 1; r < n; r++) {
      if (best >= 0 && (r - 1) * this.celda > Math.sqrt(bd)) break;
      for (let j = Math.max(0, j0 - r); j <= Math.min(n - 1, j0 + r); j++) {
        const lleno = j === j0 - r || j === j0 + r;
        for (let i = i0 - r; i <= i0 + r; i += lleno ? 1 : 2 * r) {
          if (i < 0 || i >= n || Z[j * n + i] !== zona) continue;
          const k = j * n + i, d = (this.cx(k) - x) ** 2 + (this.cz(k) - z) ** 2; if (d < bd) { bd = d; best = k; }
        }
      }
    }
    return best;
  }

  /** ¿Entra derecho un cuerpo de medio ancho `w` de un punto al otro? Donde hay lugar de sobra avanza de a saltos. */
  ve(c, x0, z0, x1, z1, w) {
    const L = this.libre[c], H = this.holg[c], n = this.n, m = this.medio, inv = 1 / this.celda, dx = x1 - x0, dz = z1 - z0, largo = Math.sqrt(dx * dx + dz * dz);
    if (largo < 0.01) return L[this.celdaDe(x0, z0)] === 1;
    const ux = dx / largo, uz = dz / largo, wx = uz * w, wz = -ux * w;
    for (let t = 0; ;) {
      const x = x0 + ux * t, z = z0 + uz * t, k = (((z + m) * inv) | 0) * n + (((x + m) * inv) | 0), h = H[k];
      if (!h) return false;
      let s = (h - 1) * this.celda - w;
      if (s < 1) {
        if (!L[(((z + wz + m) * inv) | 0) * n + (((x + wx + m) * inv) | 0)] || !L[(((z - wz + m) * inv) | 0) * n + (((x - wx + m) * inv) | 0)]) return false;
        s = 1;
      }
      if (t >= largo) return true;
      t = t + s > largo ? largo : t + s;
    }
  }

  /* ------------------------------------------------------------ campos de flujo */
  /** Pide el campo hacia una celda. Vuelve enseguida: el cálculo lo hace `avanza`. Con `toma`/`suelta` se avisa quién lo usa. */
  pide(c, meta, grande = 0) {
    this.reloj++;
    for (const f of this.campos) if (f.meta === meta && f.c === c && f.grande === grande) { f.uso = this.reloj; return f; }
    let f = null;
    if (this.campos.length >= GUARDADOS) for (const g of this.campos) if (!g.refs && g.listo && (!f || g.uso < f.uso)) f = g;
    if (!f) { f = { D: new Uint16Array(this.n * this.n) }; this.campos.push(f); }
    f.c = c; f.meta = meta; f.grande = grande; f.refs = 0; f.uso = this.reloj; f.listo = false; f.D.fill(LEJOS);
    this.cola.push(f); return f;
  }
  toma(f) { f.refs++; return f; }
  suelta(f) { if (f && f.refs > 0) f.refs--; }

  /** Trabaja en los campos pedidos hasta recorrer `cupo` celdas. */
  avanza(cupo) {
    while (cupo > 0 && this.cola.length) {
      const f = this.cola[0]; if (!f.refs) { if (this.enCola) { this.cuantos.fill(0); this.enCola = 0; } this.cola.shift(); this.campos.splice(this.campos.indexOf(f), 1); continue; }   // lo pidieron y ya nadie lo quiere: clics seguidos
      const D = f.D, V = this.vec[f.c], R = this.recta[f.c][f.grande], G = this.diag[f.c][f.grande], S = this.salto;
      if (!this.enCola) { this.dist = 0; D[f.meta] = 0; this._mete(0, f.meta); }
      while (this.enCola && cupo > 0) {
        const b = this.dist % CUBETAS; if (!this.cuantos[b]) { this.dist++; continue; }
        const k = this.cub[b][--this.cuantos[b]]; this.enCola--; if (D[k] !== this.dist) continue; cupo--;
        const v = V[k], d = this.dist;
        for (let q = 0; q < 8; q++) if (v & (1 << q)) { const m = k + S[q], nd = d + (q & 1 ? G[m] : R[m]); if (nd < D[m]) { D[m] = nd; this._mete(nd % CUBETAS, m); } }
      }
      if (!this.enCola) { f.listo = true; this.cola.shift(); }
    }
  }
  _mete(b, k) {
    let a = this.cub[b]; const t = this.cuantos[b]++; if (t === a.length) { const g = new Int32Array(t * 2); g.set(a); a = this.cub[b] = g; }
    a[t] = k; this.enCola++;
  }

  /** Celda siguiente bajando por el campo; la misma si ya está en la meta (o si todavía no se calculó). */
  baja(f, k) {
    const D = f.D, v = this.vec[f.c][k]; let b = k, bd = D[k];
    for (let q = 0; q < 8; q++) if (v & (1 << q)) { const m = k + this.salto[q]; if (D[m] < bd) { bd = D[m]; b = m; } }
    return b;
  }
  /** Celda pisable de la que partir: la propia o, si a uno lo empujaron adentro de una cerrada, la vecina más cercana. */
  apoyo(c, x, z) {
    const k = this.celdaDe(x, z); if (this.libre[c][k]) return k;
    let b = -1, bd = 1e9; const n = this.n, i0 = k % n, j0 = (k / n) | 0;
    for (let j = Math.max(0, j0 - 2); j <= Math.min(n - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(n - 1, i0 + 2); i++) {
      const m = j * n + i; if (!this.libre[c][m]) continue; const d = (this.cx(m) - x) ** 2 + (this.cz(m) - z) ** 2; if (d < bd) { bd = d; b = m; }
    }
    return b;
  }

  /* ------------------------------------------------------------ búsqueda corta */
  /**
   * A* corto (hasta `tope` celdas). Deja en `out` el punto más lejano del camino al que se puede ir derecho y devuelve el largo aproximado en metros, o -1.
   * Si no llega, lleva hasta lo más cerca que pudo.
   */
  atajo(c, x0, z0, x1, z1, w, out, tope = 500) {
    const a = this.apoyo(c, x0, z0), b0 = this.apoyo(c, x1, z1); if (a < 0) return -1; const b = b0 < 0 ? this.celdaDe(x1, z1) : b0;
    const n = this.n, V = this.vec[c], R = this.recta[c][0], Di = this.diag[c][0], G = this._g, P = this._padre, S = this._sello, s = ++this._ns, bi = b % n, bj = (b / n) | 0;
    this._hn = 0; G[a] = 0; P[a] = -1; S[a] = s; let fin = a, hf = falta(a, n, bi, bj), vistos = 0; this._sube(a, hf);
    while (this._hn && vistos++ < tope) {
      const f = this._hf[0], k = this._saca(); const hk = falta(k, n, bi, bj); if (f > G[k] + hk) continue;
      if (hk < hf) { hf = hk; fin = k; } if (k === b) { fin = b; break; }
      const v = V[k]; for (let q = 0; q < 8; q++) if (v & (1 << q)) { const m = k + this.salto[q], g = G[k] + (q & 1 ? Di[m] : R[m]); if (S[m] !== s || g < G[m]) { S[m] = s; G[m] = g; P[m] = k; if (this._hn < 8190) this._sube(m, g + falta(m, n, bi, bj)); } }
    }
    if (fin === a) return -1;
    const T = this._tramo; let t = 0; for (let k = fin; k >= 0 && t < 512; k = P[k]) T[t++] = k;
    let e = t - 2; for (let i = 0; i < t - 1; i++) if (this.ve(c, x0, z0, this.cx(T[i]), this.cz(T[i]), w)) { e = i; break; }
    out.x = this.cx(T[e]); out.z = this.cz(T[e]); return (G[fin] + hf) * this.celda / 5;
  }
  /** Mide cuánto se camina desde una celda a las de alrededor, hasta `metros`. Después se consulta con `medido` (vale hasta la próxima búsqueda). */
  mide(c, k0, metros) {
    const G = this._g, S = this._sello, s = ++this._ns, V = this.vec[c], tope = (metros * 5) / this.celda; this._hn = 0; G[k0] = 0; S[k0] = s; this._sube(k0, 0);
    while (this._hn) { const f = this._hf[0], k = this._saca(); if (f > G[k]) continue; const v = V[k]; for (let q = 0; q < 8; q++) if (v & (1 << q)) { const m = k + this.salto[q], g = f + (q & 1 ? 7 : 5); if (g <= tope && (S[m] !== s || g < G[m])) { S[m] = s; G[m] = g; if (this._hn < 8190) this._sube(m, g); } } }
  }
  medido(k) { return this._sello[k] === this._ns ? (this._g[k] * this.celda) / 5 : Infinity; }
  _sube(k, f) {
    const K = this._hk, F = this._hf; let i = this._hn++;
    while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; K[i] = K[p]; F[i] = F[p]; i = p; } K[i] = k; F[i] = f;
  }
  _saca() {
    const K = this._hk, F = this._hf, r = K[0], n = --this._hn, k = K[n], f = F[n]; let i = 0;
    for (;;) { let h = 2 * i + 1; if (h >= n) break; if (h + 1 < n && F[h + 1] < F[h]) h++; if (F[h] >= f) break; K[i] = K[h]; F[i] = F[h]; i = h; }
    K[i] = k; F[i] = f; return r;
  }
}
