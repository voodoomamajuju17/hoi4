/**
 * Mesa de armar de los edificios. Es la Pieza de tools/modelos/solidos.mjs más tres cosas: a cada cara le pone sola la coordenada de su pintura (en metros, derecha
 * y sin estirar), sabe qué partes se mueven, y qué es detalle fino, de lo que se prescinde de lejos y en la sombra.
 */
import { Pieza } from '../modelos/solidos.mjs';
import { Arbol } from '../modelos/hornear.mjs';

const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], por = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norma = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/**
 * Qué hace cada parte que se mueve. El mismo orden lo lee src/vista/modelosedi.js. Las dos últimas no se mueven solas: las lleva la vista de su facción (`edificios.guia`), y sin eso quedan en su lugar.
 *   espejo   apunta. Con `eje` 1 es la horquilla, que sólo gira; con 0 es el disco, que además se alza: se arma acostado, mirando para arriba. `v`: cuánto está echado cuando nadie lo lleva (rad)
 *   carga    se prende de abajo para arriba hasta donde esté cargado. `p` es el pie y `v` lo que mide de alto (m)
 */
export const MUEVE = ['quieta', 'torre', 'canon', 'gira', 'trabaja', 'vaiven', 'bandera', 'baliza', 'espejo', 'carga'];

export class Casa extends Pieza {
  /** capas: nombre de pintura -> { i: número de capa, tam: metros que mide }. */
  constructor(capas) { super(); this.capas = capas; this.local = []; this.dada = []; this.uvt = []; this.capat = []; this.finot = []; this.tonot = []; this.fina = 0; this.luz = 1; this.ajusta = false; this.partes = [{ k: 0, p: [0, 0, 0] }]; this.bocas = []; this.pone('obra'); }

  /** Pintura de lo que sigue. `tono`: más clara o más oscura; `ajusta`: entra un número justo de veces en cada cara (ventanas, tejas). */
  pone(nombre, { tono = 1, ajusta = false } = {}) { const c = this.capas[nombre]; if (!c) throw new Error('no hay pintura ' + nombre); this.capa = c; this.luz = tono; this.ajusta = ajusta || c.tam === 1; return this; }
  /** Lo de adentro de `f` es detalle: de lejos no está. */
  fino(f) { const a = this.fina; this.fina = 1; f(this); this.fina = a; return this; }
  /**
   * Lo de adentro de `f` se mueve alrededor de `p` (metros, en el lugar de todo el edificio). clase, de MUEVE; `eje`: 0 x, 1 y, 2 z; `v`: vueltas (rad/s) o, en el vaivén, cuánto va y viene (m).
   * Las torretas y los cañones se arman mirando a +z.
   */
  parte(clase, p, f, { eje = 1, v = 1 } = {}) { const a = this.hueso; this.partes.push({ k: MUEVE.indexOf(clase), p, eje, v }); this.hueso = this.partes.length - 1; f(this); this.hueso = a; return this; }
  /** De dónde sale el tiro, con la torreta mirando a +z. */
  boca(x, y, z) { this.bocas.push([x, y, z]); return this; }

  v(p, u) { const i = super.v(p); this.local[i] = p; this.dada[i] = u; return i; }
  t(a, b, c, suave = 30) {
    super.t(a, b, c, suave); const id = this.I.slice(-3), k = 1 / this.capa.tam; let q = this.caja_;
    if (!q && this.dada[id[0]] && this.dada[id[1]] && this.dada[id[2]]) { this.uvt.push(...id.flatMap((i) => this.dada[i].map((v) => v * k))); }
    else {
      q ??= this._plano(this.local[a], this.local[b], this.local[c]); const P = id.map((i) => this.local[i]);
      this.uvt.push(...P.flatMap((p) => (q.cu ? [(por(p, q.t) - q.u0) * q.cu, (por(p, q.b) - q.v0) * -q.cv] : [por(p, q.t) * k, -por(p, q.b) * k])));
    }
    this.capat.push(this.capa.i); this.finot.push(this.fina); this.tonot.push(this.luz);
  }
  /** Ejes de la pintura sobre una cara: a lo ancho, horizontal; para arriba, por la pendiente. */
  _plano(a, b, c) { const n = norma(cruz(res(b, a), res(c, a))); if (Math.abs(n[1]) > 0.985) return { t: [1, 0, 0], b: [0, 0, -1] }; const t = norma(cruz([0, 1, 0], n)); return { t, b: cruz(n, t) }; }
  /** Cara de cuatro puntos: si la pintura va justa, se estira hasta que entre entera. */
  q(a, b, c, d, s) {
    if (this.ajusta && !this.dada[a]) {
      const P = [a, b, c, d].map((i) => this.local[i]), n = cruz(res(P[1], P[0]), res(P[2], P[0])), q = this._plano(P[0], P[1], Math.hypot(...n) > 1e-9 ? P[2] : P[3]), U = P.map((p) => por(p, q.t)), V = P.map((p) => por(p, q.b)), w = Math.max(...U) - Math.min(...U), h = Math.max(...V) - Math.min(...V), T = this.capa.tam;
      const veces = (m) => (T === 1 ? 1 : Math.max(1, Math.round(m / T))); this.caja_ = { ...q, u0: Math.min(...U), v0: Math.min(...V), cu: veces(w) / (w || 1), cv: veces(h) / (h || 1) };
    }
    super.q(a, b, c, d, s); this.caja_ = null;
  }
  /** Igual que el de Pieza, pero la pintura da la vuelta sin estirarse. */
  torno(perfil, n = 16, { arco = Math.PI * 2, desde = 0, suave = 50, veces = 0 } = {}) {
    const R = Math.max(...perfil.map((p) => p[0])), T = this.capa.tam, vuelta = R * arco, entra = (veces || Math.max(1, Math.round(vuelta / T))) * T, U = (i) => (i / n) * entra; let h = 0; const V = perfil.map((p, k) => (h -= k ? Math.hypot(p[0] - perfil[k - 1][0], p[1] - perfil[k - 1][1]) : 0));
    const pto = (k, i, u = i) => { const a = desde + (i / n) * arco; return this.v([Math.cos(a) * perfil[k][0], perfil[k][1], Math.sin(a) * perfil[k][0]], [-U(u), V[k]]); }, A = perfil.map(([r], k) => (r < 1e-5 ? null : Array.from({ length: n + 1 }, (_, i) => pto(k, i))));
    for (let k = 0; k + 1 < perfil.length; k++) for (let i = 0; i < n; i++) {
      const a = A[k], b = A[k + 1], chato = Math.abs(perfil[k][1] - perfil[k + 1][1]) < 1e-4 * R; if (!a && !b) continue;
      if (chato && !this.ajusta) { const c = (q, j) => { const p = this.local[q ? q[j] : pto(q === a ? k : k + 1, i)]; return this.v(p); }, o = [a ? c(a, i) : this.v([0, perfil[k][1], 0]), b ? c(b, i) : this.v([0, perfil[k + 1][1], 0]), b ? c(b, i + 1) : 0, a ? c(a, i + 1) : 0]; if (!a) this.t(o[0], o[1], o[2], suave); else if (!b) this.t(o[0], o[1], o[3], suave); else super.q(o[0], o[1], o[2], o[3], suave); continue; }
      if (!a) this.t(pto(k, i, i + 0.5), b[i], b[i + 1], suave); else if (!b) this.t(a[i], pto(k + 1, i, i + 0.5), a[i + 1], suave); else super.q(a[i], b[i], b[i + 1], a[i + 1], suave);
    }
    return this;
  }
  /** Igual que el de Pieza, pero la pintura corre a lo largo (x) y sube por el perfil (y) sin cortarse en cada quiebre. */
  perfil(L, z0, z1, { tapas = true, cerrado = false, suave = 30 } = {}) {
    if (this.ajusta) return super.perfil(L, z0, z1, { tapas, cerrado, suave }); if (cerrado || tapas) { let A = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) L = [...L].reverse(); }
    let s = 0; const n = L.length, V = [0], m = cerrado ? n + 1 : n; for (let i = 1; i < m; i++) V.push((s += Math.hypot(L[i % n][0] - L[i - 1][0], L[i % n][1] - L[i - 1][1]))); const p = (i, z) => this.v([L[i % n][0], L[i % n][1], z], [z, -V[i]]), a = V.map((_, i) => p(i, z0)), b = V.map((_, i) => p(i, z1));
    for (let i = 0; i + 1 < m; i++) super.q(a[i], b[i], b[i + 1], a[i + 1], suave); if (tapas) { this.tapa(L.map(([x, y]) => [x, y, z1]).reverse()); this.tapa(L.map(([x, y]) => [x, y, z0])); } return this;
  }
  /** Cartel: cuatro puntos, desde abajo a la izquierda y en contra del reloj, con la pintura justa. `doble`: se ve de los dos lados. */
  cartel(a, b, c, d, { doble = false, cortes = 1 } = {}) {
    const T = this.capa.tam, m = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    for (let i = 0; i < cortes; i++) { const u = i / cortes, w = (i + 1) / cortes, L = [[m(a, b, u), [u, 1]], [m(a, b, w), [w, 1]], [m(d, c, w), [w, 0]], [m(d, c, u), [u, 0]]].map(([p, q]) => this.v(p, q.map((v) => v * T))); super.q(L[0], L[1], L[2], L[3], 30); if (doble) { const O = L.map((j) => this.v(this.local[j], this.dada[j])); super.q(O[0], O[3], O[2], O[1], 30); } }
    return this;
  }
  /** Piso partido en cuadros, para que la sombra de lo que tiene encima se note en el medio y no sólo en las puntas. Pollera hacia abajo hasta `hondo`. */
  losa(w, d, alto, { n = 6, hondo = 3.6, bisel = 0.12, chaflan = 0, borde = null } = {}) {
    const x = w / 2, z = d / 2, c = chaflan, pl = c ? [[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]] : [[-x, -z], [x, -z], [x, z], [-x, z]], capa = this.capa; if (borde) this.pone(borde);
    this.tronco(pl, [[-hondo, 0], [alto - bisel, 0], [alto, bisel]], { sin: 'y-y+' }); this.capa = capa; const a = x - bisel, b = z - bisel, k = c ? c + bisel * 0.4 : 0, X = (i) => -a + (2 * a * i) / n, Z = (i) => -b + (2 * b * i) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const P = [[X(i), Z(j)], [X(i), Z(j + 1)], [X(i + 1), Z(j + 1)], [X(i + 1), Z(j)]]; let L = P; if (k) for (const [s, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L = corta(L, s, q, a + b - k); if (L.length < 3) continue; const id = L.map(([u, v]) => this.v([u, alto, v])); for (let e = 1; e + 1 < id.length; e++) this.t(id[0], id[e], id[e + 1], 0);
    }
    return this;
  }

  /** Malla final, con la luz de rincón de cada vértice ya calculada. Las caras finas van al final del índice. */
  arma({ rincon = 4.5, rayos = 28 } = {}) {
    const T = this.tris, k3 = (i) => Math.round(this.P[i * 3] * 400) + ',' + Math.round(this.P[i * 3 + 1] * 400) + ',' + Math.round(this.P[i * 3 + 2] * 400) + ',' + this.H[i], cara = [], junto = new Map();
    for (let t = 0; t < T; t++) { const [a, b, c] = [0, 1, 2].map((e) => { const i = this.I[t * 3 + e]; return this.P.slice(i * 3, i * 3 + 3); }), f = cruz(res(b, a), res(c, a)), l = Math.hypot(...f); cara.push({ f, n: f.map((v) => v / (l || 1)), l, m: [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3) }); for (let e = 0; e < 3; e++) { const k = k3(this.I[t * 3 + e]); if (!junto.has(k)) junto.set(k, []); junto.get(k).push(t); } }
    const orden = [...Array(T).keys()].filter((t) => cara[t].l > 1e-9).sort((a, b) => this.finot[a] - this.finot[b] || a - b), V = { P: [], N: [], U: [], D: [], S: [], M: [] }, ya = new Map(), I = []; let ng = 0;
    for (const t of orden) {
      if (!this.finot[t]) ng += 3;
      for (let e = 0; e < 3; e++) {
        const i = this.I[t * 3 + e], s = this.pide[t], cs = Math.cos((s * Math.PI) / 180) - 1e-6; let n = [0, 0, 0];
        if (s < 0) n = this.N.slice(i * 3, i * 3 + 3); else for (const o of junto.get(k3(i))) if (o === t || (s > 0 && this.pide[o] > 0 && por(cara[o].n, cara[t].n) >= cs)) for (let k = 0; k < 3; k++) n[k] += cara[o].f[k]; n = norma(n);
        const u = this.uvt[t * 6 + e * 2], v = this.uvt[t * 6 + e * 2 + 1], clave = [k3(i), ...n.map((q) => Math.round(q * 60)), Math.round(u * 512), Math.round(v * 512), this.capat[t], Math.round(this.tonot[t] * 50), this.finot[t]].join(); let j = ya.get(clave);
        if (j === undefined) { j = V.P.length / 3; ya.set(clave, j); V.P.push(...this.P.slice(i * 3, i * 3 + 3)); V.N.push(...n); V.U.push(u, v); V.D.push(this.capat[t], 0, this.H[i], 0); V.S.push(this.tonot[t]); V.M.push([0, 0, 0, 0]); }
        const m = V.M[j]; for (let k = 0; k < 3; k++) m[k] += cara[t].m[k]; m[3]++; I.push(j);
      }
    }
    // luz de rincón: cuánto cielo ve cada punta, mirando desde un poco adentro de su cara. Lo que se mueve no le hace sombra a lo quieto
    const quieto = [], suyo = new Map(); for (let t = 0; t < I.length; t += 3) { const h = V.D[I[t] * 4 + 2]; if (this.partes[h].k === 6) continue; if (!suyo.has(h)) suyo.set(h, []); (h ? suyo.get(h) : quieto).push(I[t], I[t + 1], I[t + 2]); }
    const P = Float32Array.from(V.P), arbol = (L) => (L.length ? new Arbol(P, Uint32Array.from(L)) : null), A0 = arbol(quieto), de = new Map([...suyo].map(([h, L]) => [h, h ? arbol(L) : A0]));
    for (let i = 0; i < V.S.length; i++) {
      const h = V.D[i * 4 + 2], n = V.N.slice(i * 3, i * 3 + 3), p = V.P.slice(i * 3, i * 3 + 3), m = V.M[i], c = [0, 1, 2].map((k) => m[k] / m[3] - p[k]), l = Math.hypot(...c) || 1, d = Math.min(0.35, l * 0.25) / l, o = p.map((v, k) => v + c[k] * d + n[k] * 0.05), a = norma(Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]]), b = cruz(n, a); let luz = 0;
      for (let r = 0; r < rayos; r++) { const q = Math.sqrt((r + 0.5) / rayos), g = r * 2.39996 + i, x = q * Math.cos(g), y = q * Math.sin(g), z = Math.sqrt(1 - q * q), D = [0, 1, 2].map((k) => a[k] * x + b[k] * y + n[k] * z); let v = D[1] < 0 && o[1] >= 0 && o[1] / -D[1] < rincon ? 0.45 : 1; for (const T of h ? [A0, de.get(h)] : [A0]) if (T && T.rayo(...o, ...D.map((s) => s || 1e-9), rincon, null) >= 0) v = Math.min(v, (T.t / rincon) ** 1.5 * 0.9); luz += v; }
      V.D[i * 4 + 1] = Math.round(Math.max(0, Math.min(1, V.S[i] * 0.72 * (0.3 + 0.7 * (luz / rayos)))) * 255);
    }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) if (P[i] === P[i]) { const k = i % 3; if (k === 1 && P[i] < 0) continue; lo[k] = Math.min(lo[k], P[i]); hi[k] = Math.max(hi[k], P[i]); } lo[1] = 0;
    for (let i = 0; i < P.length / 3; i++) { const q = this.partes[V.D[i * 4 + 2]]; if (MUEVE[q.k] !== 'espejo' || q.eje) continue; const l = Math.hypot(P[i * 3] - q.p[0], P[i * 3 + 1] - q.p[1], P[i * 3 + 2] - q.p[2]); for (let k = 0; k < 3; k++) { hi[k] = Math.max(hi[k], q.p[k] + l); if (k !== 1) lo[k] = Math.min(lo[k], q.p[k] - l); } }   // el que apunta ocupa toda la vuelta
    return { P, N: Float32Array.from(V.N), U: Float32Array.from(V.U), D: Uint8Array.from(V.D), I: Uint32Array.from(I), grueso: ng, lo, hi, partes: this.partes, bocas: this.bocas };
  }
}
/** Recorta un polígono [x, z] dejando lo que cumple s·x + q·z <= m. */
function corta(L, s, q, m) { const r = []; L.forEach((p, i) => { const o = L[(i + 1) % L.length], a = m - s * p[0] - q * p[1], b = m - s * o[0] - q * o[1]; if (a >= 0) r.push(p); if (a * b < 0) { const k = a / (a - b); r.push([p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k]); } }); return r; }
