/**
 * Caminos. Una grilla de 3 m con dos clases: 0 a pie, 1 vehículo (las aéreas no la usan).
 * - Campo de flujo: distancia de cada celda a una meta. Se hace una vez por orden y por clase, sirve para uno o para doscientos,
 *   se guarda y se reparte entre pasos (`avanza`).
 * - `ve`: ¿se puede ir derecho, con todo el ancho del cuerpo? Es lo que hace que no caminen en zigzag de celda en celda.
 * - `atajo`: búsqueda corta y suelta, para el que tiene que rodear algo chico y no hay campo que le sirva.
 *
 * El mapa cambia en plena batalla: un edificio cierra sus celdas y al caer las devuelve.
 * - `cambia(celdas, cierra)`: cierra (true) o devuelve lo que decía el mapa (false). Todo queda al día antes de volver, y sólo se toca lo de alrededor.
 *   Los campos de flujo ya hechos se zurcen ahí mismo (`_zurce`): siempre se puede bajar por ellos, así nadie se queda clavado contra una pared nueva.
 *   Después `avanza` los rehace enteros, de a poco, para que el camino vuelva a ser el mejor; mientras tanto sirven los zurcidos.
 * - `tapa(celdas)`: ¿cerrarlas deja sin salida un lugar que hoy la tiene? No cambia nada; se puede preguntar en cada cuadro.
 * - `version` sube con cada cambio.
 * - `conviene(celdas, si)`: por ahí se anda más rápido (los canales de una facción): el que pide camino lo toma si así llega antes. No abre ni cierra nada; `barata` dice cuáles son.
 * - Se puede pedir un campo hacia una celda cerrada (el medio de un edificio): lleva al borde que quede más a mano.
 */
import * as Cuentas from './cuentas.js';
export const LEJOS = 65535;
const DI = [1, 1, 0, -1, -1, -1, 0, 1], DJ = [0, 1, 1, 1, 0, -1, -1, -1];   // pares: rectas; impares: diagonales
const CUBETAS = 64;                                                        // tiene que ser mayor que el paso más caro
const GUARDADOS = 56;                                                      // campos que se conservan aunque nadie los use
const HOLGURA = 24;                                                        // hasta cuántas celdas se mide el lugar libre: también es hasta dónde llega lo que cambia un edificio
const RETOQUE = 15000;                                                     // celdas por paso para rehacer campos que ya sirven: no hay apuro
const REMIENDO = 1500, REMIENDOS = 9000;                                   // celdas que se zurcen por campo y por cambio. Con más que eso conviene rehacerlo
const LISA = 3, LISA_D = 5;                                                 // lo que cuesta una celda que conviene, contra 5 y 7 de una cualquiera: por ahí se corre la mitad más rápido
const BOLSON = 60;                                                         // un lugar encerrado más chico que esto no le importa a nadie

/** Lo menos que puede costar ir de una celda a otra. */
const falta = (k, n, bi, bj) => { const i = Math.abs((k % n) - bi), j = Math.abs(((k / n) | 0) - bj); return i > j ? 5 * i + 2 * j : 5 * j + 2 * i; };

export class Nav {
  constructor(mapa) {
    const { n, celda, medio, paso } = mapa;
    this.n = n; this.celda = celda; this.medio = medio; this.borde = medio - celda;
    this.salto = DI.map((d, q) => DJ[q] * n + d);
    this.paso = paso; this.puesto = mapa.puesto ? mapa.puesto.slice() : new Uint8Array(n * n); this.version = 0;   // lo que dice el mapa, y lo que tapan los edificios
    this.barata = mapa.barata ?? null;                                       // null mientras nadie haya pedido `conviene`: en ésas no corre nada
    /** Sólo en la red del que cruza el agua (agua/cruce.js): `moja[k]`, 1 donde se va a flote; `ribera[k]`, a cuántas celdas está la orilla (1, pegada); `flote`, lo que cuesta ese paso. En las demás es null, y nada de esto corre. */
    this.moja = mapa.moja ?? null; this.ribera = mapa.ribera ?? null; this.flote = mapa.flote ?? 0;
    /** Lo que no puede quedar encerrado. `campo`: todas sus celdas; lo demás (bases, pueblos), que se le pueda llegar a algún costado. */
    this.lugares = [...(mapa.bases ?? []).map((p) => ({ x: p.x, z: p.z, r: 0, campo: false })), ...(mapa.pueblos ?? []).map((p) => ({ x: p.x, z: p.z, r: 0, campo: false })), ...(mapa.campos ?? []).map((p) => ({ x: p.x, z: p.z, r: p.r, campo: true }))];
    const N = n * n, dos = (A) => [new A(N), new A(N)];
    this.libre = dos(Uint8Array); this.holg = dos(Uint8Array); this.vec = dos(Uint8Array); this.zona = dos(Int32Array); this.recta = [dos(Uint8Array), dos(Uint8Array)]; this.diag = [dos(Uint8Array), dos(Uint8Array)];
    this.mayor = [0, 0]; this.tam = [[0], [0]];                              // la zona más grande de cada clase, y cuántas celdas tiene cada una
    this._m = new Int32Array(N); this._nm = this._falta = 0; this._q = new Int32Array(N); this._k = new Int32Array(1024); this._anillo = new Int32Array(4096); this._partes = Array.from({ length: 64 }, () => ({ semilla: 0, zona: 0, sello: 0, tam: 0 }));
    for (let c = 0; c < 2; c++) this._clase(c);
    this.campos = []; this.cola = []; this.rehace = []; this.reloj = 0; this._f = null; this._otro = new Uint16Array(N);
    this.cub = Array.from({ length: CUBETAS }, () => new Int32Array(512)); this.cuantos = new Int32Array(CUBETAS); this.enCola = 0; this.dist = 0;
    this._g = new Int32Array(N); this._padre = new Int32Array(N); this._sello = new Int32Array(N); this._ns = 0;
    this._hk = new Int32Array(8192); this._hf = new Int32Array(8192); this._tramo = new Int32Array(512);
  }

  _clase(c) {
    const n = this.n, N = n * n, L = this.libre[c], Z = this.zona[c], T = this.tam[c];
    for (let k = 0; k < N; k++) L[k] = this._pisa(c, k);
    this._mideAlrededor(c, 0, n - 1, 0, n - 1);
    for (let k = 0; k < N; k++) if (L[k] && !Z[k]) { T.push(0); this._pinta(c, k, T.length - 1); }
    this._cualMayor(c);
  }
  _pisa(c, k) { const n = this.n, i = k % n, j = (k / n) | 0; return i && j && i < n - 1 && j < n - 1 && !this.puesto[k] && (c ? this.paso[k] === 0 : this.paso[k] < 2) ? 1 : 0; }
  /** Rehace holgura, vecinas y costos cuando cambió lo libre adentro de ese recuadro de celdas. Afuera de lo que alcanza el cambio, lo que hay ya vale y sirve de borde. */
  _mideAlrededor(c, i0, i1, j0, j1) {
    const n = this.n, L = this.libre[c], H = this.holg[c], V = this.vec[c], S = this.salto, R = this.recta[c], D = this.diag[c], W = this.moja, fl = this.flote, B = this.barata, de = (v, m) => Math.max(0, v - m), a = (v, m) => Math.min(n - 1, v + m);
    // holgura: a cuántas celdas está lo cerrado más próximo (1 = pegada). Dos barridos, uno para cada lado
    const x0 = de(i0, HOLGURA), x1 = a(i1, HOLGURA), z0 = de(j0, HOLGURA), z1 = a(j1, HOLGURA);
    for (let j = z0; j <= z1; j++) for (let k = j * n + x0, f = j * n + x1; k <= f; k++) H[k] = L[k] ? Math.min(HOLGURA, 1 + Math.min(H[k - 1], H[k - n], H[k - n - 1], H[k - n + 1])) : 0;
    for (let j = z1; j >= z0; j--) for (let k = j * n + x1, f = j * n + x0; k >= f; k--) if (L[k]) H[k] = Math.min(H[k], 1 + H[k + 1], 1 + H[k + n], 1 + H[k + n + 1], 1 + H[k + n - 1]);
    for (let j = de(j0, 1); j <= a(j1, 1); j++) for (let k = j * n + de(i0, 1), f = j * n + a(i1, 1); k <= f; k++) {
      let v = 0; if (L[k]) for (let q = 0; q < 8; q++) if (L[k + S[q]] && !(q & 1 && (!L[k + S[(q + 1) & 7]] || !L[k + S[q - 1]]))) v |= 1 << q;   // nadie corta una esquina
      if (W && v) for (let q = 1; q < 8; q += 2) if (v & (1 << q) && (W[k + S[q]] !== W[k] || W[k + S[(q + 1) & 7]] !== W[k] || W[k + S[q - 1]] !== W[k])) v &= ~(1 << q);   // ni la punta de una orilla: al agua se entra y se sale de frente
      V[k] = v;
    }
    // costo por celda. [0] para grupos chicos, [1] para grandes, que esquivan los pasos angostos si el rodeo es razonable
    for (let j = de(j0, 4); j <= a(j1, 4); j++) for (let k = j * n + de(i0, 4), f = j * n + a(i1, 4); k <= f; k++) {
      if (!L[k]) { R[0][k] = R[1][k] = D[0][k] = D[1][k] = 0; continue; } if (W && W[k]) { R[0][k] = R[1][k] = fl; D[0][k] = D[1][k] = Math.round(fl * 1.4); continue; } if (B && B[k]) { R[0][k] = R[1][k] = LISA; D[0][k] = D[1][k] = LISA_D; continue; } const h = H[k]; let p = h === 1 ? (c ? 8 : 6) : h === 2 && c ? 6 : 5, g = p;
      if (h === 1) { const w = Math.min(this._ancho(L, k, S[0]), this._ancho(L, k, S[1]), this._ancho(L, k, S[2]), this._ancho(L, k, S[3])); if (w === 1) g += c ? 24 : 8; else if (w === 2) g += c ? 10 : 2; }
      R[0][k] = p; D[0][k] = Math.round(p * 1.4); R[1][k] = g; D[1][k] = Math.round(g * 1.4);
    }
  }
  _ancho(L, k, s) { let a = 1; for (let m = k + s, r = 0; r < 3 && L[m]; r++, m += s) a++; for (let m = k - s, r = 0; r < 3 && L[m]; r++, m -= s) a++; return a; }

  /* ------------------------------------------------------------ zonas unidas entre sí */
  // Como nadie corta esquinas, dos celdas están unidas si se llega de una a la otra sin diagonales: alcanza con mirar cuatro vecinas.
  /** Pasa a la zona `z` la celda `s` y todo lo que esté unido a ella. */
  _pinta(c, s, z) {
    const L = this.libre[c], Z = this.zona[c], T = this.tam[c], Q = this._q, S = this.salto; let t = 0; Q[t++] = s; if (Z[s]) T[Z[s]]--; Z[s] = z; T[z]++;
    while (t) { const k = Q[--t]; for (let q = 0; q < 8; q += 2) { const m = k + S[q]; if (L[m] && Z[m] !== z) { if (Z[m]) T[Z[m]]--; Z[m] = z; T[z]++; Q[t++] = m; } } }
  }
  _cualMayor(c) { const T = this.tam[c]; let b = 0; for (let z = 1; z < T.length; z++) if (T[z] > T[b]) b = z; this.mayor[c] = b; }
  /**
   * En cuántas partes queda lo que rodea a las `m` celdas de `_k` si se sacan. Cada una sale en `_partes`: desde qué celda, de qué zona era y cuánto mide.
   * Se corta apenas se ve que sigue todo unido, que es casi siempre: un edificio suelto se rodea en cien celdas. Lo visitado queda en `_q`, una parte detrás de otra.
   */
  _separa(c, m) {
    const L = this.libre[c], Z = this.zona[c], M = this._m, Q = this._q, K = this._k, A = this._anillo, P = this._partes, S = this.salto, falta = (this._falta = this._nm + 1), fuera = falta + 1; this._nm = fuera + 2 * P.length;
    let na = 0, np = 0, t = 0; for (let a = 0; a < m; a++) M[K[a]] = fuera;
    for (let a = 0; a < m; a++) for (let q = 0; q < 8; q += 2) { const k = K[a] + S[q]; if (L[k] && M[k] < falta) { M[k] = falta; A[na++] = k; } }
    for (let a = 0; a < na && np < P.length; a++) {
      if (M[A[a]] !== falta) continue; const z = Z[A[a]], p = P[np++], sello = fuera + np, ini = t; let faltan = -1, cab = t; for (let b = a; b < na; b++) if (M[A[b]] === falta && Z[A[b]] === z) faltan++;
      Q[t++] = A[a]; M[A[a]] = sello;
      while (cab < t && faltan) { const k = Q[cab++]; for (let q = 0; q < 8; q += 2) { const h = k + S[q]; if (!L[h] || M[h] > falta) continue; if (M[h] === falta) faltan--; M[h] = sello; Q[t++] = h; } }
      p.semilla = A[a]; p.zona = z; p.sello = sello; p.tam = t - ini; if (cab === t) continue;
      let r = this.tam[c][z]; for (let b = 0; b < m; b++) if (Z[K[b]] === z) r--; for (let b = 0; b < np - 1; b++) if (P[b].zona === z) r -= P[b].tam; p.tam = r;   // la última de su zona no hace falta recorrerla: mide lo que sobra
    }
    return np;
  }
  /** La parte más grande de las que eran de la zona `z`. */
  _grande(np, z) { const P = this._partes; let g = -1; for (let a = 0; a < np; a++) if (P[a].zona === z && (g < 0 || P[a].tam > P[g].tam)) g = a; return g; }

  /* ------------------------------------------------------------ el mapa cambia */
  cambia(celdas, cierra) {
    const n = this.n, K = this._k, U = this.puesto, v = cierra ? 1 : 0; let i0 = n, i1 = -1, j0 = n, j1 = -1, gasto = REMIENDOS;
    for (let a = 0; a < celdas.length; a++) { const k = celdas[a]; if (!(k >= 0) || U[k] === v) continue; U[k] = v; const i = k % n, j = (k / n) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
    if (i1 < 0) return false; this.version++; if (this._f) { if (!this._f.listo) this._f.D.fill(LEJOS); this._corta(); }   // el que se estaba calculando sale del mapa de antes: se empieza de nuevo
    for (let c = 0; c < 2; c++) {
      const L = this.libre[c]; let m = 0; for (let a = 0; a < celdas.length; a++) { const k = celdas[a], l = k >= 0 ? this._pisa(c, k) : 0; if (k >= 0 && L[k] !== l) { L[k] = l; K[m++] = k; } } if (!m) continue;
      if (cierra) this._parte(c, m); else this._une(c, m);
      this._mideAlrededor(c, i0, i1, j0, j1);
      for (const f of this.campos) if (f.c === c && f.listo && f.meta >= 0) { const g = gasto > 0 ? this._zurce(f, m, cierra) : -1; if (g < 0) f.roto = true; else gasto -= g; }
    }
    for (const f of this.campos) if (f.listo) { if (f.refs) this._aRehacer(f); else if (f.roto && !f.enCola) f.meta = -1; }   // los que se usan se rehacen; los guardados, cuando alguien los pida. Uno roto y sin uso se tira
    return true;
  }
  /** Por esas celdas conviene ir, o dejó de convenir. No cambia por dónde se puede pasar: sólo lo que cuesta. Los caminos que alguien usa se rehacen de a poco, y mientras tanto sirven. */
  conviene(celdas, si) {
    const n = this.n, v = si ? 1 : 0; if (!this.barata) { if (!si) return false; this.barata = new Uint8Array(n * n); } const B = this.barata; let i0 = n, i1 = -1, j0 = n, j1 = -1;
    for (const k of celdas) { if (!(k >= 0) || B[k] === v) continue; B[k] = v; const i = k % n, j = (k / n) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
    if (i1 < 0) return false; this.version++; if (this._f) { if (!this._f.listo) this._f.D.fill(LEJOS); this._corta(); }
    for (let c = 0; c < 2; c++) this._mideAlrededor(c, i0, i1, j0, j1); for (const f of this.campos) if (f.listo && f.refs) this._aRehacer(f); return true;
  }
  /** Se cerraron las `m` celdas de `_k`: ¿quedó alguna zona partida? La parte más grande se queda con el número; las demás son zonas nuevas. */
  _parte(c, m) {
    const Z = this.zona[c], T = this.tam[c], K = this._k, P = this._partes, np = this._separa(c, m); for (let a = 0; a < m; a++) { T[Z[K[a]]]--; Z[K[a]] = 0; } if (np < 2) return;
    let partida = false; for (let a = 0; a < np; a++) if (a !== this._grande(np, P[a].zona)) { T.push(0); this._pinta(c, P[a].semilla, T.length - 1); partida = true; }
    if (partida) this._cualMayor(c);
  }
  /** Se abrieron: toman la zona más grande que tengan al lado, y con ella lo que ahora queda unido. */
  _une(c, m) {
    const L = this.libre[c], Z = this.zona[c], T = this.tam[c], K = this._k, S = this.salto;
    for (;;) {
      let s = -1, z = 0; for (let a = 0; a < m; a++) if (!Z[K[a]]) { if (s < 0) s = K[a]; for (let q = 0; q < 8; q += 2) { const k = K[a] + S[q]; if (L[k] && T[Z[k]] > T[z]) { z = Z[k]; s = K[a]; } } }
      if (s < 0) break; if (!z) { T.push(0); z = T.length - 1; } this._pinta(c, s, z);
    }
    this._cualMayor(c);
  }
  tapa(celdas) {
    const K = this._k, P = this._partes;
    for (let c = 0; c < 2; c++) {
      const L = this.libre[c], z = this.mayor[c]; let m = 0; for (let a = 0; a < celdas.length; a++) if (celdas[a] >= 0 && L[celdas[a]]) K[m++] = celdas[a]; if (!m) continue;
      const np = this._separa(c, m), g = this._grande(np, z); if (np < 2 || g < 0) continue;
      for (let a = 0; a < np; a++) if (a !== g && P[a].zona === z) { if (P[a].tam > BOLSON) return true; for (const l of this.lugares) if (this._encierra(c, l, P[a], z, P[g].sello)) return true; }
    }
    return false;
  }
  /** Ese pedazo chico que se separa, ¿se lleva un campo o deja sin entrada una base o un pueblo? */
  _encierra(c, l, p, z, afuera) {
    if (l.campo && c) return false;                                        // a los campos se va a pie
    const L = this.libre[c], M = this._m, A = this._anillo, S = this.salto, falta = this._falta, sello = p.sello + this._partes.length, r = l.campo ? l.r : 13; let t = 0, toca = false;
    if (M[p.semilla] !== sello) { A[t++] = p.semilla; M[p.semilla] = sello; for (let h = 0; h < t; h++) for (let q = 0; q < 8; q += 2) { const k = A[h] + S[q]; if (L[k] && (M[k] <= falta || M[k] === p.sello)) { M[k] = sello; A[t++] = k; } } p.tam = t; } else t = p.tam;
    for (let h = 0; h < t && !toca; h++) toca = Math.max(Math.abs(this.cx(A[h]) - l.x), Math.abs(this.cz(A[h]) - l.z)) <= r; if (!toca || l.campo) return toca;
    const n = this.n, k0 = this.celdaDe(l.x, l.z), i0 = k0 % n, j0 = (k0 / n) | 0;   // alcanza con que le quede un costado del lado de afuera
    for (let j = Math.max(0, j0 - 4); j <= Math.min(n - 1, j0 + 4); j++) for (let i = Math.max(0, i0 - 4); i <= Math.min(n - 1, i0 + 4); i++) { const k = j * n + i; if (this.zona[c][k] === z && (M[k] < falta || M[k] === afuera)) return false; }
    return true;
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
          const k = j * n + i, d = Cuentas.cuad(this.cx(k) - x) + Cuentas.cuad(this.cz(k) - z); if (d < bd) { bd = d; best = k; }
        }
      }
    }
    return best;
  }

  /** ¿Entra derecho un cuerpo de medio ancho `w` de un punto al otro? Donde hay lugar de sobra avanza de a saltos. */
  ve(c, x0, z0, x1, z1, w) {
    const L = this.libre[c], H = this.holg[c], n = this.n, m = this.medio, inv = 1 / this.celda, dx = x1 - x0, dz = z1 - z0, largo = Math.sqrt(dx * dx + dz * dz);
    if (largo < 0.01) return L[this.celdaDe(x0, z0)] === 1;
    const ux = dx / largo, uz = dz / largo, wx = uz * w, wz = -ux * w, W = this.moja, B = this.ribera, w0 = W ? W[this.celdaDe(x0, z0)] : 0;
    for (let t = 0; ;) {
      const x = x0 + ux * t, z = z0 + uz * t, k = (((z + m) * inv) | 0) * n + (((x + m) * inv) | 0); let h = H[k];
      if (!h) return false; if (W) { if (W[k] !== w0) return false; if (B[k] < h) h = B[k]; }   // derecho no se entra al agua ni se sale: eso lo decide el camino, que sabe lo que cuesta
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
    this.reloj++; let f = null;
    for (const g of this.campos) { if (g.meta === meta && g.c === c && g.grande === grande) { g.uso = this.reloj; if (g.listo) this._aRehacer(g); return g; } if (g.meta < 0) f = g; }
    if (!f && this.campos.length >= GUARDADOS) for (const g of this.campos) if (!g.refs && g.listo && !g.enCola && (!f || g.uso < f.uso)) f = g;
    if (!f) { f = { D: new Uint16Array(this.n * this.n) }; this.campos.push(f); }
    f.c = c; f.meta = meta; f.grande = grande; f.refs = 0; f.uso = this.reloj; f.listo = f.enCola = f.roto = false; f.version = -1; f.D.fill(LEJOS);
    this.cola.push(f); return f;
  }
  toma(f) { f.refs++; return f; }
  suelta(f) { if (f && f.refs > 0) f.refs--; }
  _aRehacer(f) { if (f.version !== this.version && !f.enCola) { f.enCola = true; this.rehace.push(f); } }

  /** Trabaja en los campos pedidos hasta recorrer `cupo` celdas. Primero los que todavía no sirven; con lo que sobra, rehace los que quedaron viejos: se calculan aparte y se cambian de una vez al terminar. Devuelve lo que no gastó. */
  avanza(cupo) {
    let retoque = Math.min(cupo, RETOQUE);
    while (cupo > 0) {
      let f = this._f; const c0 = cupo;
      if (!f) {
        if (this.cola.length) f = this.cola[0];
        else { while (this.rehace.length && !f) { let b = 0; for (let a = 0; a < this.rehace.length; a++) if (this.rehace[a].roto) { b = a; break; } f = this.rehace[b]; if (f.refs) break; f.enCola = false; if (f.roto) f.meta = -1; this.rehace.splice(b, 1); f = null; } if (!f) return cupo; }
        this._f = f;
      }
      if (!f.refs) {                                                       // lo pidieron y ya nadie lo quiere: clics seguidos. El que ya servía queda guardado
        this._corta(); f.enCola = false;
        if (f.listo) { this.rehace.splice(this.rehace.indexOf(f), 1); if (f.roto) f.meta = -1; } else { this.cola.shift(); this.campos.splice(this.campos.indexOf(f), 1); } continue;
      }
      const calma = f.listo && !f.roto && !this.cola.length; if (calma && retoque <= 0) return cupo;   // si hay uno nuevo esperando, éste termina de una vez
      const D = f.listo ? this._otro : f.D, V = this.vec[f.c], R = this.recta[f.c][f.grande], G = this.diag[f.c][f.grande], S = this.salto, hasta = calma ? cupo - retoque : 0;
      if (!this.enCola) { this.dist = 0; if (f.listo) D.fill(LEJOS); this._siembra(f, D); }
      { // lo mismo que antes, con todo a mano: el orden en que se visita cada celda no cambia
        const cub = this.cub, cuantos = this.cuantos, S0 = S[0], S1 = S[1], S2 = S[2], S3 = S[3], S4 = S[4], S5 = S[5], S6 = S[6], S7 = S[7]; let en = this.enCola | 0, dist = this.dist | 0, cu = cupo | 0;
        const pone = (nd, m) => { const bb = nd & 63, t = cuantos[bb]++; let a = cub[bb]; if (t === a.length) { const g = new Int32Array(t * 2); g.set(a); a = cub[bb] = g; } a[t] = m; };
        while (en > 0 && cu > hasta) {
          const b = dist & 63, nb = cuantos[b]; if (nb === 0) { dist++; continue; } const k = cub[b][nb - 1]; cuantos[b] = nb - 1; en--; if (D[k] !== dist) continue; cu--; const v = V[k]; let m, nd;
          if (v & 1) { m = k + S0; nd = dist + R[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } } if (v & 2) { m = k + S1; nd = dist + G[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } }
          if (v & 4) { m = k + S2; nd = dist + R[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } } if (v & 8) { m = k + S3; nd = dist + G[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } }
          if (v & 16) { m = k + S4; nd = dist + R[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } } if (v & 32) { m = k + S5; nd = dist + G[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } }
          if (v & 64) { m = k + S6; nd = dist + R[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } } if (v & 128) { m = k + S7; nd = dist + G[m]; if (nd < D[m]) { D[m] = nd; pone(nd, m); en++; } }
        }
        this.enCola = en; this.dist = dist; cupo = cu;
      }
      if (f.listo) retoque -= c0 - cupo; if (this.enCola) continue;
      this._f = null; f.version = this.version; f.roto = f.enCola = false;
      if (f.listo) { this._otro = f.D; f.D = D; this.rehace.splice(this.rehace.indexOf(f), 1); } else { f.listo = true; this.cola.shift(); }
    }
    return cupo;
  }
  _corta() { if (this.enCola) { this.cuantos.fill(0); this.enCola = 0; } this._f = null; }
  /** De dónde sale el campo: la meta o, si está cerrada, todo el borde de lo que la tapa. */
  _siembra(f, D) {
    const L = this.libre[f.c], S = this.salto; if (L[f.meta]) { D[f.meta] = 0; return this._mete(0, f.meta); }
    const M = this._m, Q = this._q, s = ++this._nm; let t = 0, hay = false; Q[t++] = f.meta; M[f.meta] = s;
    for (let h = 0; h < t && t < 150; h++) for (let q = 0; q < 8; q += 2) { const k = Q[h] + S[q]; if (k < 0 || k >= M.length || M[k] === s) continue; M[k] = s; if (!L[k]) Q[t++] = k; }
    if (t < 150) for (let h = 0; h < t; h++) for (let q = 0; q < 8; q += 2) { const k = Q[h] + S[q]; if (k >= 0 && k < M.length && L[k] && D[k]) { D[k] = 0; this._mete(0, k); hay = true; } }
    if (!hay) { const k = this.cercana(f.c, this.cx(f.meta), this.cz(f.meta), this.mayor[f.c]); if (k >= 0) { D[k] = 0; this._mete(0, k); } }
  }
  /**
   * Zurce un campo ya hecho después de un cambio, sin rehacerlo: sólo toca las celdas que se quedaron sin una vecina más cercana a la meta (las que hay detrás del edificio nuevo)
   * o las que se acaban de abrir. Así, desde cualquier lado se sigue bajando. Devuelve cuántas tocó, o -1 si son tantas que conviene rehacerlo.
   */
  _zurce(f, m, cierra) {
    const c = f.c, D = f.D, V = this.vec[c], R = this.recta[c][f.grande], G = this.diag[c][f.grande], S = this.salto, M = this._m, Q = this._q, K = this._k, s = ++this._nm; let t = 0;
    const cuelga = (k) => { if (M[k] === s || !D[k] || D[k] === LEJOS) return; const v = V[k], d = D[k]; for (let q = 0; q < 8; q++) if (v & (1 << q)) { const h = k + S[q]; if (D[h] < d && M[h] !== s) return; } M[k] = s; Q[t++] = k; };
    if (cierra) {
      for (let a = 0; a < m; a++) D[K[a]] = LEJOS; for (let a = 0; a < m; a++) for (let q = 0; q < 8; q++) cuelga(K[a] + S[q]);
      for (let h = 0; h < t; h++) { if (t > REMIENDO) return -1; const k = Q[h], v = V[k]; for (let q = 0; q < 8; q++) if (v & (1 << q) && D[k + S[q]] > D[k]) cuelga(k + S[q]); }
    } else for (let a = 0; a < m; a++) { M[K[a]] = s; Q[t++] = K[a]; }
    this._hn = 0; for (let h = 0; h < t; h++) { const k = Q[h], v = V[k]; let d = LEJOS; for (let q = 0; q < 8; q++) if (v & (1 << q)) { const o = k + S[q]; if (M[o] !== s && D[o] !== LEJOS) d = Math.min(d, D[o] + (q & 1 ? G[k] : R[k])); } D[k] = d; if (d !== LEJOS) this._sube(k, d); }
    while (this._hn) { const d = this._hf[0], k = this._saca(); if (d > D[k]) continue; const v = V[k]; for (let q = 0; q < 8; q++) if (v & (1 << q)) { const o = k + S[q], nd = d + (q & 1 ? G[o] : R[o]); if (M[o] === s && nd < D[o]) { D[o] = nd; if (this._hn < 8190) this._sube(o, nd); } } }
    return t;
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
  /** Celda pisable de la que partir: la propia o, si a uno lo empujaron adentro de una cerrada, la vecina más cercana. Si le pusieron un edificio encima, mira un poco más lejos. */
  apoyo(c, x, z) {
    const k = this.celdaDe(x, z); if (this.libre[c][k]) return k; const b = this._apoyo(c, x, z, k, 2); return b < 0 && this.puesto[k] ? this._apoyo(c, x, z, k, 4) : b;
  }
  _apoyo(c, x, z, k, r) {
    let b = -1, bd = 1e9; const n = this.n, i0 = k % n, j0 = (k / n) | 0;
    for (let j = Math.max(0, j0 - r); j <= Math.min(n - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(n - 1, i0 + r); i++) {
      const m = j * n + i; if (!this.libre[c][m]) continue; const d = Cuentas.cuad(this.cx(m) - x) + Cuentas.cuad(this.cz(m) - z); if (d < bd) { bd = d; b = m; }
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
