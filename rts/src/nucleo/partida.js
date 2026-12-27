/**
 * La batalla. Paso fijo de 1/20 de segundo, sin reloj ni azar de afuera: las mismas órdenes con la misma semilla dan lo mismo.
 * Todo el estado por unidad vive en arreglos con `id` como índice. Los que lee la vista están en ARQUITECTURA.md; el resto es de adentro.
 */
import { F, TIPOS, GALON } from './datos.js';
import { Azar } from './azar.js';
import { Nav, LEJOS } from './nav.js';
import { formar } from './formacion.js';
import { decide, rumbea, anda, revisa, separa, QUIETA, VIAJA, NADA, MOVER, ATACAR, AVANZAR, GUARDIA, PARAR } from './marcha.js';
import { apunta, vuelan } from './combate.js';
import { Computadora } from './ia.js';

export { TIPOS };
export const DT = 1 / 20, MAX = 1024;
const ORD = { mover: MOVER, atacar: ATACAR, avanzar: AVANZAR, guardia: GUARDIA, parar: PARAR, dispersar: MOVER };
const CUPO = 45000;                       // celdas de campo de flujo por paso: alcanza para un campo entero (unas 40 mil, 2 ms)
const DESCANSO = 10;                      // segundos antes de volver a usar el número de un muerto
const PI = Math.PI, TAU = 2 * PI;

/** Unidades por cuadrado de 8 m, para encontrar rápido a los vecinos. */
class Rejilla {
  constructor(medio) { this.lado = 8; this.medio = medio; this.n = Math.ceil((2 * medio) / this.lado); this.ini = new Int32Array(this.n * this.n + 2); this.quien = new Int16Array(MAX); this.cel = new Int32Array(MAX); }
  col(v) { const c = ((v + this.medio) / this.lado) | 0; return c < 0 ? 0 : c >= this.n ? this.n - 1 : c; }
  arma(P) {
    const I = this.ini; I.fill(0); for (let i = 0; i < P.tope; i++) if (P.vivo[i]) I[(this.cel[i] = this.col(P.z[i]) * this.n + this.col(P.x[i])) + 2]++;
    for (let k = 2; k < I.length; k++) I[k] += I[k - 1]; for (let i = 0; i < P.tope; i++) if (P.vivo[i]) this.quien[I[this.cel[i] + 1]++] = i;
  }
}

export class Partida {
  constructor({ mapa, semilla = 1, bandos = [{ fac: 'EFE' }, { fac: 'ASC' }] }) {
    this.mapa = mapa; this.bandos = bandos; this.azar = new Azar(semilla); this.nav = new Nav(mapa); this.rej = new Rejilla(mapa.medio);
    this.t = 0; this.n = 0; this.tope = 0; this.fin = null; this.eventos = [];
    const f = (...L) => L.forEach((k) => (this[k] = new Float32Array(MAX))), u = (...L) => L.forEach((k) => (this[k] = new Uint8Array(MAX)));
    f('x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd'); u('vivo', 'bando', 'tipo', 'estado', 'galon', 'ord'); this.blanco = new Int16Array(MAX).fill(-1);
    // de adentro: lugar de la orden (l), casa (h), meta de ahora (g), próximo punto (w), dirección (dd), velocidad con signo (v) y como vector (m), marcas de una vez por segundo (q)
    f('lx', 'lz', 'hx', 'hz', 'gx', 'gz', 'ga', 'gv', 'wx', 'wz', 'ddx', 'ddz', 'dv', 'v', 'mx', 'mz', 'sen', 'cos', 'qx', 'qz', 'cx', 'cz', 'ex', 'ez', 'resta', 'restaA', 'rumbo', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'dBlanco', 'asig', 'vuelo', 'merito', 'record', 'esqx', 'esqz', 'esqgx', 'esqgz', 'esqd', 'abre');
    u('modo', 'sucio', 'nuevo', 'directo', 'atasco', 'enFila', 'filaT', 'sinRecord'); this.lado = new Int8Array(MAX); this.flanco = new Int8Array(MAX); this.tb = new Int8Array(MAX); this.gen = new Uint16Array(MAX); this.genBlanco = new Uint16Array(MAX);
    this.manda = new Array(MAX).fill(null); this.pendientes = Array.from({ length: MAX }, () => []); this.muertos = [];
    this.lista = [new Int16Array(MAX), new Int16Array(MAX)]; this.cuantas = [0, 0]; this.vino = [0, 0]; this.bajas = [0, 0];
    const M = 1024; this.nProy = 0; this.pDe = new Int16Array(M); this.pA = new Int16Array(M); this.pGenDe = new Uint16Array(M); this.pGenA = new Uint16Array(M); this.pT = new Float32Array(M); this.pDano = new Float32Array(M); this.pCuenta = new Float32Array(M); this.pTipo = new Uint8Array(M);
    this.cupoAtajo = 0; this._tramo = new Int32Array(24); this.ias = []; this.grupos = []; this.avisos = [{ t: -99, x: 0, z: 0 }, { t: -99, x: 0, z: 0 }]; this.serie = 0;
  }

  /* ---------------------------------------------------------------- unidades */
  crea(bando, tipo, x, z, giro = 0) {
    const t = TIPOS.indexOf(tipo); if (t < 0) return -1; const c = F.clase[t], p = this._hueco(c, F.radio[t] + F.eje[t], x, z); if (!p) return -1;
    let i = -1; if (this.muertos.length && this.muertos[0].t < this.t) i = this.muertos.shift().i; else if (this.tope < MAX) i = this.tope++; if (i < 0) return -1;
    this.gen[i]++; this.vivo[i] = 1; this.bando[i] = bando; this.tipo[i] = t; this.hp[i] = this.hpMax[i] = F.hp[t]; this.x[i] = this.px[i] = this.hx[i] = this.qx[i] = p.x; this.z[i] = this.pz[i] = this.hz[i] = this.qz[i] = p.z;
    this.giro[i] = this.pgiro[i] = this.torre[i] = this.ptorre[i] = giro; this.sen[i] = Math.sin(giro); this.cos[i] = Math.cos(giro); this.rumbo[i] = 9; this.blanco[i] = -1; this.tb[i] = i % 8; this.cd[i] = this.azar.num() * F.cd[t];
    for (const k of ['estado', 'galon', 'ord', 'vel', 'v', 'mx', 'mz', 'modo', 'atasco', 'lado', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'asig', 'vuelo', 'merito', 'abre']) this[k][i] = 0;
    this.manda[i] = null; this.pendientes[i].length = 0; this.vino[bando]++; this._listas(); this.rej.arma(this); return i;
  }
  _hueco(c, r, x, z) {
    const N = this.nav, lim = N.borde - r;
    for (let q = 0; q < 220; q++) {   // en espiral desde el punto pedido
      const a = q * 2.4, d = 1.1 * Math.sqrt(q) * Math.max(1, r * 0.6), px = Math.max(-lim, Math.min(lim, x + d * Math.sin(a))), pz = Math.max(-lim, Math.min(lim, z + d * Math.cos(a)));
      if (c < 2 && (N.zona[c][N.celdaDe(px, pz)] !== N.mayor[c] || (c && N.holg[1][N.celdaDe(px, pz)] < 2))) continue; let choca = false;
      for (let j = 0; j < this.tope && !choca; j++) if (this.vivo[j] && (F.clase[this.tipo[j]] === 2) === (c === 2)) { const s = r + F.radio[this.tipo[j]] + F.eje[this.tipo[j]] + 0.1; choca = (this.x[j] - px) ** 2 + (this.z[j] - pz) ** 2 < s * s; }
      if (!choca) return { x: px, z: pz };
    }
    return null;
  }
  _listas() { this.cuantas[0] = this.cuantas[1] = 0; for (let i = 0; i < this.tope; i++) if (this.vivo[i]) { const b = this.bando[i]; this.lista[b][this.cuantas[b]++] = i; } }

  mata(i, por = -1) {
    if (!this.vivo[i]) return; const b = this.bando[i]; this.vivo[i] = 0; this.hp[i] = 0; this.ord[i] = NADA; this.modo[i] = QUIETA; this.vel[i] = 0; this.estado[i] = 0; this.blanco[i] = -1; this._deja(i); this.pendientes[i].length = 0; this.muertos.push({ i, t: this.t + DESCANSO }); this.bajas[b]++; this._sucias = true;
    this.avisa({ q: 'muere', id: i, tipo: TIPOS[this.tipo[i]], bando: b, x: this.x[i], z: this.z[i], giro: this.giro[i], por });
    if (por >= 0 && this.vivo[por] && this.bando[por] !== b) {
      this.merito[por] += F.precio[this.tipo[i]]; const g = this.merito[por] / F.precio[this.tipo[por]], v = g >= GALON.dos ? 2 : g >= GALON.uno ? 1 : 0;
      if (v > this.galon[por]) { this.galon[por] = v; this.avisa({ q: 'galon', id: por }); }
    }
  }
  /** Un tanque pasó por encima de un soldado enemigo. */
  aplasta(i, j) { this.mata(j, i); }
  ponBlanco(i, e) { this.blanco[i] = e; if (e >= 0) this.genBlanco[i] = this.gen[e]; }

  /* ---------------------------------------------------------------- avisos */
  avisa(e) { if (this.eventos.length > 6000) this.eventos.splice(0, 3000); this.eventos.push(e); }
  /** «Nos atacan»: uno cada tanto, salvo que sea en otro lado. */
  alarma(bando, clase, x, z) { const a = this.avisos[bando], hace = this.t - a.t; if (hace < 6 || (hace < 25 && (a.x - x) ** 2 + (a.z - z) ** 2 < 90 * 90)) return; a.t = this.t; a.x = x; a.z = z; this.avisa({ q: 'aviso', bando, clase, x, z }); }

  /* ---------------------------------------------------------------- órdenes */
  /** Devuelve true si alguien la tomó. */
  orden(bando, { q, ids, x, z, blanco = -1, cola = false }) {
    const quien = [], visto = new Set(); for (const i of ids ?? []) if (this.vivo[i] && this.bando[i] === bando && !visto.has(i)) { visto.add(i); quien.push(i); } const tipo = ORD[q]; if (!quien.length || !tipo) return false; quien.sort((a, b) => a - b);
    // parar frena y olvida; de ahí en más es como estar sin orden: se defiende, y va si le pegan a uno de al lado. Plantarse es guardia
    if (q === 'parar' || q === 'guardia') { const o = this._grupo(tipo, quien.length); for (const i of quien) { this._entrega(i, o, this.x[i], this.z[i], cola); if (tipo === PARAR) { this._deja(i); this.ord[i] = NADA; } } return true; }
    if (q === 'dispersar') return this._dispersa(quien);
    if (q === 'atacar') {
      if (!(blanco >= 0) || !this.vivo[blanco] || this.bando[blanco] === bando) return false; const o = this._grupo(ATACAR, quien.length); o.blanco = blanco; o.gen = this.gen[blanco]; o.x = this.x[blanco]; o.z = this.z[blanco]; this._campos(o, quien, false);
      for (const i of quien) this._entrega(i, o, o.x, o.z, cola); return true;
    }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false; const o = this._grupo(tipo, quien.length); o.x = x; o.z = z;
    // de dónde salen: del último punto que ya tenían encargado, si es para sumar a la cola
    let cx = 0, cz = 0; for (const i of quien) { const p = cola ? this.pendientes[i][this.pendientes[i].length - 1] ?? (this.manda[i] && this.modo[i] === VIAJA ? { x: this.lx[i], z: this.lz[i] } : null) : null; cx += p ? p.x : this.x[i]; cz += p ? p.z : this.z[i]; } cx /= quien.length; cz /= quien.length;
    const metas = this._campos(o, quien, quien.length >= 10); let dx = x - cx, dz = z - cz; const l = Math.sqrt(dx * dx + dz * dz); if (l > 1) { dx /= l; dz /= l; } else { dx = this.sen[quien[0]]; dz = this.cos[quien[0]]; }
    const suyos = new Set(quien), parados = []; for (let j = 0; j < this.tope; j++) if (this.vivo[j] && !suyos.has(j) && this.bando[j] === bando) {
      const va = this.ord[j] === MOVER || this.ord[j] === AVANZAR, px = va ? this.lx[j] : this.hx[j], pz = va ? this.lz[j] : this.hz[j]; if ((px - x) ** 2 + (pz - z) ** 2 > 110 * 110) continue;   // donde está parado, o donde se va a parar
      const t = this.tipo[j], e = F.eje[t]; for (const s of e ? [e, -e] : [0]) parados.push({ x: px + (va ? dx : this.sen[j]) * s, z: pz + (va ? dz : this.cos[j]) * s, r: F.radio[t] });
    }
    const L = formar(this.nav, this, quien, metas, dx, dz, parados); o.radio = L.radio; o.rumbo = quien.length > 1 ? Math.atan2(dx, dz) : 9; quien.forEach((i, k) => this._entrega(i, o, L.x[k], L.z[k], cola)); return true;
  }
  _grupo(tipo, n) { const o = { id: ++this.serie, tipo, x: 0, z: 0, blanco: -1, gen: 0, campo: [null, null], nuevos: [null, null], n, quedan: 0, llegaron: 0, avisado: false, radio: 0, rumbo: 9, vmin: 99, media: -1, suma: 0, cuenta: 0, tCampo: this.t }; this.grupos.push(o); return o; }
  /** Celda de destino y campo por clase. Si el punto pedido es imposible, va al alcanzable más cercano. */
  _campos(o, quien, grande) {
    const N = this.nav, metas = [null, null, { x: o.x, z: o.z, zona: 0 }]; let lejos = 0;
    for (let c = 0; c < 2; c++) {
      const cuenta = new Map(); for (const i of quien) if (F.clase[this.tipo[i]] === c) { const k = N.apoyo(c, this.x[i], this.z[i]); if (k >= 0) cuenta.set(N.zona[c][k], (cuenta.get(N.zona[c][k]) ?? 0) + 1); }
      if (!cuenta.size) continue; const zona = [...cuenta].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], k = N.cercana(c, o.x, o.z, zona), adentro = N.celdaDe(o.x, o.z) === k; metas[c] = { x: adentro ? o.x : N.cx(k), z: adentro ? o.z : N.cz(k), zona };
      if (o.campo[c]) N.suelta(o.campo[c]); o.campo[c] = N.toma(N.pide(c, k, grande ? 1 : 0)); if (!adentro) lejos = Math.max(lejos, Math.sqrt((metas[c].x - o.x) ** 2 + (metas[c].z - o.z) ** 2));
    }
    if (lejos > 9 && o.tipo !== ATACAR) this.avisa({ q: 'aviso', bando: this.bando[quien[0]], clase: 'nohaypaso', x: o.x, z: o.z }); return metas;
  }
  _dispersa(quien) {
    let cx = 0, cz = 0; for (const i of quien) { cx += this.x[i] / quien.length; cz += this.z[i] / quien.length; } const o = this._grupo(MOVER, quien.length), N = this.nav; o.avisado = true;
    for (const i of quien) {
      const c = F.clase[this.tipo[i]], a0 = Math.atan2(this.x[i] - cx, this.z[i] - cz) + this.azar.entre(-0.7, 0.7), r = this.azar.entre(5, 9) * (c ? 1.4 : 1); let x = this.x[i], z = this.z[i];
      for (let q = 0; q < 8; q++) { const a = a0 + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 0.7, nx = x + Math.sin(a) * r, nz = z + Math.cos(a) * r; if (Math.abs(nx) < N.borde && Math.abs(nz) < N.borde && (c === 2 || N.ve(c, x, z, nx, nz, c ? 1.3 : 0.5))) { x = nx; z = nz; break; } }
      this._entrega(i, o, x, z, false);
    }
    return true;
  }
  _entrega(i, o, x, z, cola) {
    o.quedan++; if (cola && (this.ord[i] === MOVER || this.ord[i] === ATACAR || this.ord[i] === AVANZAR)) { this.pendientes[i].push({ o, x, z }); return; }
    for (const p of this.pendientes[i]) this._baja(p.o); this.pendientes[i].length = 0; this._deja(i); this._empieza(i, o, x, z);
  }
  _empieza(i, o, x, z) {
    this.manda[i] = o; this.ord[i] = o.tipo; this.lx[i] = x; this.lz[i] = z; this.sucio[i] = this.nuevo[i] = 1; this.atasco[i] = 0; this.espera[i] = 0; this.cede[i] = 0; this.fant[i] = 0; this.abre[i] = 0; this.lado[i] = 0; this.enFila[i] = this.filaT[i] = this.sinRecord[i] = 0; this.record[i] = 1e9; this.esqgx[i] = 1e9; this.rumbo[i] = 9; this.restaA[i] = -1; this.qx[i] = this.x[i]; this.qz[i] = this.z[i]; this.tb[i] = Math.min(this.tb[i], 1 + (i & 1));
    this.resta[i] = Math.sqrt((x - this.x[i]) ** 2 + (z - this.z[i]) ** 2); o.vmin = Math.min(o.vmin, F.v[this.tipo[i]]); if (o.tipo === ATACAR) this.ponBlanco(i, o.blanco); else if (o.tipo === MOVER && !F.anda[this.tipo[i]]) this.blanco[i] = -1;
    if (o.tipo === GUARDIA || o.tipo === PARAR) { this.hx[i] = this.x[i]; this.hz[i] = this.z[i]; this.modo[i] = QUIETA; }
  }
  _baja(o) { if (--o.quedan <= 0) for (let c = 0; c < 2; c++) { this.nav.suelta(o.campo[c]); this.nav.suelta(o.nuevos[c]); o.campo[c] = o.nuevos[c] = null; } }
  _deja(i) { const o = this.manda[i]; if (!o) return; this.manda[i] = null; this._baja(o); }
  /** Terminó lo que tenía que hacer: sigue con lo próximo de la cola, o se queda ahí. */
  termina(i, aMedias = false) {
    const o = this.manda[i], q = this.ord[i], p = this.pendientes[i].shift();
    if (q === MOVER || q === AVANZAR) { this.rumbo[i] = o.rumbo; if (!o.avisado && ++o.llegaron >= o.n * 0.8) { o.avisado = true; this.avisa({ q: 'aviso', bando: this.bando[i], clase: 'llega', x: o.x, z: o.z }); } }
    this._deja(i); if (p) return this._empieza(i, p.o, p.x, p.z);
    const suyo = !aMedias && (q === MOVER || q === AVANZAR); this.hx[i] = suyo ? this.lx[i] : this.x[i]; this.hz[i] = suyo ? this.lz[i] : this.z[i]; this.ord[i] = NADA; this.modo[i] = QUIETA; this.gv[i] = 0; this.atasco[i] = 0;
  }
  campoDe(i) { return this.manda[i]?.campo[F.clase[this.tipo[i]]] ?? null; }

  /** Una vez cada tanto: el paso de los que avanzan juntos, y rehacer el camino si el blanco se corrió. */
  _grupos() {
    const n = this.tope; for (const o of this.grupos) { o.suma = 0; o.cuenta = 0; o.vmin = 99; }
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.modo[i] === VIAJA) { const o = this.manda[i]; o.suma += this.resta[i]; o.cuenta++; o.vmin = Math.min(o.vmin, F.v[this.tipo[i]]); }
    for (const o of this.grupos) { o.media = o.cuenta ? o.suma / o.cuenta : -1; o.suma = o.cuenta = 0; }
    // sin contar a los que quedaron muy atrás: a esos no los espera nadie
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.modo[i] === VIAJA) { const o = this.manda[i]; if (this.resta[i] < o.media + 30) { o.suma += this.resta[i]; o.cuenta++; } }
    let vivos = 0;
    for (const o of this.grupos) {
      if (o.cuenta) o.media = o.suma / o.cuenta; if (o.quedan <= 0) continue; this.grupos[vivos++] = o; if (o.tipo !== ATACAR || !this.vivo[o.blanco]) continue; const N = this.nav, e = o.blanco;
      for (let c = 0; c < 2; c++) if (o.nuevos[c]?.listo) { N.suelta(o.campo[c]); o.campo[c] = o.nuevos[c]; o.nuevos[c] = null; }
      if (this.t - o.tCampo > 1.5 && (this.x[e] - o.x) ** 2 + (this.z[e] - o.z) ** 2 > 81) { o.tCampo = this.t; o.x = this.x[e]; o.z = this.z[e]; for (let c = 0; c < 2; c++) if (o.campo[c] && !o.nuevos[c]) { const k0 = o.campo[c].meta, k = N.cercana(c, o.x, o.z, N.zona[c][k0]); if (k >= 0 && k !== k0) o.nuevos[c] = N.toma(N.pide(c, k)); } }
    }
    this.grupos.length = vivos;
  }

  /* ---------------------------------------------------------------- el paso */
  computadora(bando, { nivel = 2 } = {}) { this.ias = this.ias.filter((c) => c.bando !== bando); const c = new Computadora(this, bando, nivel); this.ias.push(c); return c; }
  paso() {
    const n = this.tope; this.n++; this.t = this.n * DT;
    for (let i = 0; i < n; i++) { if (this.giro[i] > PI) this.giro[i] -= TAU; else if (this.giro[i] < -PI) this.giro[i] += TAU; if (this.torre[i] > PI) this.torre[i] -= TAU; else if (this.torre[i] < -PI) this.torre[i] += TAU; }
    this.px.set(this.x); this.pz.set(this.z); this.pgiro.set(this.giro); this.ptorre.set(this.torre);
    for (const c of this.ias) c.paso(); this.nav.avanza(CUPO); if (this.n % 4 === 0) this._grupos();
    this.cupoAtajo = 6; apunta(this);
    for (let i = 0; i < n; i++) {
      if (!this.vivo[i]) continue; decide(this, i); const m = this.modo[i];
      if (m === VIAJA || m === 2 || m === 3) { const c = F.clase[this.tipo[i]], dx = this.wx[i] - this.x[i], dz = this.wz[i] - this.z[i], cerca = c ? 4 : 2; if (this.sucio[i] || (this.n + i) % 5 === 0 || (!this.directo[i] && dx * dx + dz * dz < cerca * cerca)) rumbea(this, i); }
      anda(this, i); if ((this.n + i) % 20 === 0) revisa(this, i);
    }
    this.rej.arma(this); separa(this);
    for (let i = 0; i < n; i++) if (this.vivo[i]) {
      const a = (this.x[i] - this.px[i]) / DT, b = (this.z[i] - this.pz[i]) / DT, r = Math.sqrt(a * a + b * b), s = a * this.sen[i] + b * this.cos[i]; this.vel[i] = this.modo[i] === QUIETA && r < 0.7 ? 0 : F.clase[this.tipo[i]] === 1 ? s : r;
    }
    vuelan(this); if (this._sucias) { this._sucias = false; this._listas(); }
    if (!this.fin && this.vino[0] && this.vino[1] && (!this.cuantas[0] || !this.cuantas[1])) this.fin = { gana: this.cuantas[0] ? 0 : this.cuantas[1] ? 1 : -1 };   // -1: cayeron los dos en el mismo paso
  }

  /**
   * Una batalla corta que nadie ve, para que el navegador ya tenga compilado el núcleo cuando empiece la de verdad: sin esto, los primeros segundos andan a los tirones.
   * Llamarla una vez mientras se carga (unos 0,3 s).
   */
  static calienta(mapa, pasos = 260) {
    const P = new Partida({ mapa, semilla: 9 }); for (const b of [0, 1]) { const ids = []; for (const k of ['fus', 'fus', 'at', 'exp', 'tan']) for (let i = 0; i < 16; i++) ids.push(P.crea(b, k, (b ? 45 : -45) + P.azar.entre(-20, 20), P.azar.entre(-40, 40), b ? -1.57 : 1.57)); for (const q of ['mover', 'avanzar']) P.orden(b, { q, ids: ids.filter((i) => i >= 0), x: b ? -120 : 120, z: 60 }); P.computadora(b, { nivel: 3 }); }
    while (P.n < pasos) P.paso(); P.huella();
  }

  /* ---------------------------------------------------------------- consultas */
  cerca(x, z, r, bando = -1) { const L = []; for (let i = 0; i < this.tope; i++) if (this.vivo[i] && (bando < 0 || this.bando[i] === bando) && (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2 <= r * r) L.push(i); return L; }
  /** Puntos que le faltan a la unidad, con la cola incluida: [{x, z}, ...]. Vacío si está quieta. */
  ruta(i) {
    const L = []; if (!this.vivo[i]) return L; const q = this.ord[i], c = F.clase[this.tipo[i]], N = this.nav, w = c === 1 ? 1.3 : 0.5, e = q === ATACAR ? this.manda[i].blanco : -1;
    if (q === MOVER || q === AVANZAR || (e >= 0 && this.vivo[e] && this.dBlanco[i] > F.ran[this.tipo[i]])) {
      const f = this.campoDe(i), gx = e >= 0 ? this.x[e] : this.lx[i], gz = e >= 0 ? this.z[e] : this.lz[i]; let x = this.x[i], z = this.z[i];
      for (let v = 0; c < 2 && f?.listo && v < 40 && !N.ve(c, x, z, gx, gz, w); v++) {
        let k = N.apoyo(c, x, z), b = -1; if (k < 0 || f.D[k] === LEJOS) break; for (let s = 0; s < 60; s++) { const q = N.baja(f, k); if (q === k) break; k = q; if (N.ve(c, x, z, N.cx(k), N.cz(k), w)) b = k; else if (s > 2) break; else if (b < 0) b = k; }
        if (b < 0) break; x = N.cx(b); z = N.cz(b); L.push({ x, z });
      }
      L.push({ x: gx, z: gz });
    }
    for (const p of this.pendientes[i]) L.push(p.o.tipo === ATACAR && this.vivo[p.o.blanco] ? { x: this.x[p.o.blanco], z: this.z[p.o.blanco] } : { x: p.x, z: p.z }); return L;
  }
  /** Resumen de todo el estado en un número: si algo cambió, por poco que sea, da otro. */
  huella() {
    let h = 2166136261; const mete = (v) => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }; mete(this.n); mete(this.azar.e); mete(this.tope); mete(this.nProy);
    for (const k of ['x', 'z', 'giro', 'torre', 'hp', 'cd', 'v']) { const V = new Int32Array(this[k].buffer, 0, this.tope); for (let i = 0; i < this.tope; i++) if (this.vivo[i]) mete(V[i]); }
    for (const k of ['vivo', 'ord', 'modo', 'blanco', 'galon']) { const V = this[k]; for (let i = 0; i < this.tope; i++) mete(V[i] + 7); } return h >>> 0;
  }
}
