/**
 * La batalla. Paso fijo de 1/20 de segundo, sin reloj ni azar de afuera: las mismas órdenes con la misma semilla dan lo mismo.
 * Todo el estado por unidad vive en arreglos con `id` como índice. Los que lee la vista están en ARQUITECTURA.md; el resto es de adentro.
 * Acá está la tropa y el orden del paso; la base se reparte entre edificios.js, obreros.js, economia.js, pueblos.js y ordenes.js.
 */
import { F, T, TIPOS, UNIDADES, GALON, CAJA, OBREROS, EDI } from './datos.js';
import { Azar } from './azar.js';
import { Nav, LEJOS } from './nav.js';
import { formar } from './formacion.js';
import { decide, rumbea, anda, revisa, separa, zafa, QUIETA, VIAJA, FAENA, NADA, MOVER, ATACAR, AVANZAR, GUARDIA, PARAR } from './marcha.js';
import { apunta, vuelan } from './combate.js';
import { Computadora } from './ia.js';
import { ajusta, cabe, funda, termina, cae, alBorde, enPunto } from './edificios.js';
import { trabaja, adentro, revisaObrero, olvida, retoma, asigna, elige, LEVANTAR } from './obreros.js';
import { cuentaNueva, cuesta, tarda, poblacion, pasaColas, segundo, miraFin, fuerza, valor } from './economia.js';
import { puede, HACE, afirma } from './ordenes.js';
import * as Cuentas from './cuentas.js';

export { TIPOS };
export const DT = 1 / 20, MAX = 1024;
const ORD = { mover: MOVER, atacar: ATACAR, avanzar: AVANZAR, guardia: GUARDIA, parar: PARAR, dispersar: MOVER };
const CUPO = 45000;                       // celdas de campo de flujo por paso: alcanza para un campo entero (unas 40 mil, 2 ms)
const DESCANSO = 10;                      // segundos antes de volver a usar el número de un muerto
const PI = Math.PI, TAU = 2 * PI, OBR = T.obr, VACIA = Object.freeze([]);

/** Unidades por cuadrado de 8 m, para encontrar rápido a los vecinos. */
class Rejilla {
  constructor(medio) { this.lado = 8; this.medio = medio; this.n = Math.ceil((2 * medio) / this.lado); this.ini = new Int32Array(this.n * this.n + 2); this.quien = new Int16Array(MAX); this.cel = new Int32Array(MAX); }
  col(v) { const c = ((v + this.medio) / this.lado) | 0; return c < 0 ? 0 : c >= this.n ? this.n - 1 : c; }
  arma(P) {
    const I = this.ini; I.fill(0); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !P.fuera[i]) I[(this.cel[i] = this.col(P.z[i]) * this.n + this.col(P.x[i])) + 2]++;
    for (let k = 2; k < I.length; k++) I[k] += I[k - 1]; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !P.fuera[i]) this.quien[I[this.cel[i] + 1]++] = i;
  }
}

export class Partida {
  /** `modo`: 'arenero', tropa contra tropa y gana el que queda; 'base', la partida, que empieza con `arranca()`. */
  constructor({ mapa, semilla = 1, bandos = [{ fac: 'EFE' }, { fac: 'ASC' }], modo = 'arenero' }) {
    this.modo = modo; this.mapa = mapa; this.bandos = bandos; this.azar = new Azar(semilla); this.nav = new Nav(mapa); this.rej = new Rejilla(mapa.medio);
    this.t = 0; this.n = 0; this.tope = 0; this.fin = null; this.eventos = [];
    const f = (...L) => L.forEach((k) => (this[k] = new Float32Array(MAX))), u = (...L) => L.forEach((k) => (this[k] = new Uint8Array(MAX)));
    f('x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd'); u('vivo', 'bando', 'tipo', 'estado', 'galon', 'ord'); this.blanco = new Int16Array(MAX).fill(-1);
    // de adentro: lugar de la orden (l), casa (h), meta de ahora (g), próximo punto (w), dirección (dd), velocidad con signo (v) y como vector (m), marcas de una vez por segundo (q)
    f('lx', 'lz', 'hx', 'hz', 'gx', 'gz', 'ga', 'gv', 'wx', 'wz', 'ddx', 'ddz', 'dv', 'v', 'mx', 'mz', 'sen', 'cos', 'qx', 'qz', 'cx', 'cz', 'ex', 'ez', 'resta', 'restaA', 'rumbo', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'dBlanco', 'asig', 'vuelo', 'merito', 'record', 'esqx', 'esqz', 'esqgx', 'esqgz', 'esqd', 'abre', 'miope');
    // de la base: lo que lee la vista está en ARQUITECTURA.md. `fuera`: no está en el campo (un edificio, o un obrero adentro de un Centro): ni choca ni se mueve
    f('obra', 'toma', 'carga', 'golpeT', 'tiroT', 'susto', 'zafaT'); u('fuera', 'oficio', 'fase', 'cargaDe', 'tomaDe', 'gente', 'firme', 'repara', 'puesto', 'puesto2', 'ofi0', 'mano');
    const h = (...L) => L.forEach((k) => (this[k] = new Int16Array(MAX).fill(-1))); h('campoDe_', 'tarea', 'tarea0', 'alLado'); this.zafa = new Int16Array(MAX); this.genTarea = new Uint16Array(MAX); this.genT0 = new Uint16Array(MAX); this.metaF = new Int32Array(MAX);
    const v = (...L) => L.forEach((k) => (this[k] = new Array(MAX).fill(null))); v('celdas', 'reune', 'flujo', 'pago'); this.cola = new Array(MAX).fill(VACIA);
    this.edis = [[], [], []]; this.tropa = [0, 0]; this.pueblos = []; this.eco = [cuentaNueva(), cuentaNueva()]; this.no = ''; this.ocupa = new Int16Array(mapa.n * mapa.n).fill(-1); this.arrancada = false; this._cayo = false;
    this.campos = (mapa.campos ?? []).map((c) => ({ ...c, max: c.q, rinde: 1, seca: 0, g: 0, baja: [-1, -1], huerta: -1, mal: [0, 0], quien: new Array(c.lug).fill(-1), lugar: [null, null], dicho: 0 }));
    u('marcha', 'sucio', 'nuevo', 'directo', 'atasco', 'enFila', 'filaT', 'sinRecord'); this.lado = new Int8Array(MAX); this.flanco = new Int8Array(MAX); this.tb = new Int8Array(MAX); this.gen = new Uint16Array(MAX); this.genBlanco = new Uint16Array(MAX);
    this.manda = new Array(MAX).fill(null); this.pendientes = Array.from({ length: MAX }, () => []); this.muertos = [];
    this.lista = [new Int16Array(MAX), new Int16Array(MAX)]; this.cuantas = [0, 0]; this.vino = [0, 0]; this.bajas = [0, 0];
    const M = 1024; this.nProy = 0; this.pDe = new Int16Array(M); this.pA = new Int16Array(M); this.pGenDe = new Uint16Array(M); this.pGenA = new Uint16Array(M); this.pT = new Float32Array(M); this.pDano = new Float32Array(M); this.pCuenta = new Float32Array(M); this.pTipo = new Uint8Array(M); this.pBando = new Uint8Array(M); this.pX = new Float32Array(M); this.pZ = new Float32Array(M);
    this.cupoAtajo = 0; this._tramo = new Int32Array(24); this.ias = []; this.grupos = []; this.avisos = [{}, {}]; this.serie = 0;
  }

  /* ---------------------------------------------------------------- unidades */
  crea(bando, tipo, x, z, giro = 0) {
    const t = T[tipo] ?? -1; if (t < 0) return -1; if (F.edif[t]) return funda(this, bando, tipo, x, z, true); const c = F.clase[t], p = this._hueco(c, F.radio[t] + F.eje[t], x, z); if (!p) return -1;
    const i = this._nueva(bando, t, p.x, p.z, giro); if (i < 0) return -1; this.vino[bando]++; this._listas(); this.rej.arma(this); return i;
  }
  /** Un número libre, con todo en cero. */
  _nueva(bando, t, x, z, giro) {
    let i = -1; if (this.muertos.length && this.muertos[0].t < this.t) i = this.muertos.shift().i; else if (this.tope < MAX) i = this.tope++; if (i < 0) return -1;
    this.gen[i]++; this.vivo[i] = 1; this.bando[i] = bando; this.tipo[i] = t; this.hp[i] = this.hpMax[i] = F.hp[t]; this.x[i] = this.px[i] = this.hx[i] = this.qx[i] = x; this.z[i] = this.pz[i] = this.hz[i] = this.qz[i] = z;
    this.giro[i] = this.pgiro[i] = this.torre[i] = this.ptorre[i] = giro; this.sen[i] = Cuentas.sin(giro); this.cos[i] = Cuentas.cos(giro); this.rumbo[i] = 9; this.blanco[i] = -1; this.tb[i] = i % 8; this.cd[i] = this.azar.num() * F.cd[t];
    for (const k of ['estado', 'galon', 'ord', 'vel', 'v', 'mx', 'mz', 'marcha', 'atasco', 'lado', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'asig', 'vuelo', 'merito', 'abre', 'miope', 'carga', 'susto', 'fuera', 'oficio', 'fase', 'cargaDe', 'firme', 'zafa']) this[k][i] = 0;
    this.manda[i] = null; this.pendientes[i].length = 0; this.campoDe_[i] = this.tarea[i] = -1; this.golpeT[i] = this.tiroT[i] = -99; this.obra[i] = 1; this.cola[i] = VACIA; this.reune[i] = this.celdas[i] = this.pago[i] = null; return i;
  }
  _hueco(c, r, x, z) {
    const N = this.nav, lim = N.borde - r, V = c === 1 ? 440 : 220;
    for (let v = 0; v < V; v++) {   // en espiral desde el punto pedido; el vehículo, primero donde pueda girar cómodo y, si no hay, donde entre
      const q = v % 220, a = q * 2.4, d = 1.1 * Math.sqrt(q) * Math.max(1, r * 0.6), px = Math.max(-lim, Math.min(lim, x + d * Cuentas.sin(a))), pz = Math.max(-lim, Math.min(lim, z + d * Cuentas.cos(a)));
      if (c < 2 && (N.zona[c][N.celdaDe(px, pz)] !== N.mayor[c] || (c && v < 220 && N.holg[1][N.celdaDe(px, pz)] < 2))) continue; let choca = false;
      for (let j = 0; j < this.tope && !choca; j++) if (this.vivo[j] && !this.fuera[j] && (F.clase[this.tipo[j]] === 2) === (c === 2)) { const s = r + F.radio[this.tipo[j]] + F.eje[this.tipo[j]] + 0.1; choca = Cuentas.cuad(this.x[j] - px) + Cuentas.cuad(this.z[j] - pz) < s * s; }
      if (!choca) return { x: px, z: pz };
    }
    return null;
  }
  /** Las unidades vivas de cada bando (sin edificios), y cuántas de esas pelean. */
  _listas() { this.cuantas[0] = this.cuantas[1] = this.tropa[0] = this.tropa[1] = 0; for (let i = 0; i < this.tope; i++) if (this.vivo[i] && this.tipo[i] < UNIDADES) { const b = this.bando[i]; this.lista[b][this.cuantas[b]++] = i; if (F.arma[this.tipo[i]]) this.tropa[b]++; } poblacion(this); }

  /** `por`: quién fue, si todavía está · `bd`: de qué bando. */
  mata(i, por = -1, bd = por >= 0 ? this.bando[por] : -1) {
    if (!this.vivo[i]) return; const b = this.bando[i], t = this.tipo[i], k = TIPOS[t]; if (t === OBR) { olvida(this, i); this.fuera[i] = 0; }
    this.vivo[i] = 0; this.hp[i] = 0; this.ord[i] = NADA; this.marcha[i] = QUIETA; this.vel[i] = 0; this.estado[i] = 0; this.blanco[i] = -1; this._deja(i); this._vacia(i); this.muertos.push({ i, t: this.t + DESCANSO }); this._sucias = true;
    if (F.edif[t]) { cae(this, i); if (t === T.centro) this._cayo = true; } else this.bajas[b]++; if (b < 2) this.eco[b].perdidas[k] = (this.eco[b].perdidas[k] ?? 0) + 1; if (bd >= 0 && bd < 2 && bd !== b) this.eco[bd].roto += F.precio[t];
    this.avisa({ q: 'muere', id: i, tipo: k, bando: b, x: this.x[i], z: this.z[i], giro: this.giro[i], por });
    if (por >= 0 && this.vivo[por] && this.bando[por] !== b && !F.edif[this.tipo[por]]) {
      this.merito[por] += F.precio[t]; const g = this.merito[por] / F.precio[this.tipo[por]], v = g >= GALON.dos ? 2 : g >= GALON.uno ? 1 : 0;
      if (v > this.galon[por]) { this.galon[por] = v; this.avisa({ q: 'galon', id: por }); }
    }
  }
  /** Tira abajo un edificio propio, o levanta los cimientos: no cuenta como perdido, y el evento va con `propio`. */
  desarma(e) { const S = this.eco[this.bando[e]].perdidas, k = TIPOS[this.tipo[e]], antes = S[k]; this.mata(e); this.eventos.at(-1).propio = true; if (antes) S[k] = antes; else delete S[k]; this._listas(); }
  levantado(e) { termina(this, e); }
  hechasEdi(b, k) { this.eco[b].hechas[k] = (this.eco[b].hechas[k] ?? 0) + 1; }
  /** Segundos que lleva levantarlo con un solo obrero. */
  durObra(e) { return EDI[TIPOS[this.tipo[e]]].t; }
  /** Un tanque pasó por encima de un soldado enemigo. */
  aplasta(i, j) { this.mata(j, i); }
  ponBlanco(i, e) { this.blanco[i] = e; if (e >= 0) this.genBlanco[i] = this.gen[e]; }

  /* ---------------------------------------------------------------- avisos */
  avisa(e) { if (this.eventos.length > 6000) this.eventos.splice(0, 3000); this.eventos.push(e); }
  /** «Nos atacan»: uno cada tanto, salvo que sea en otro lado. */
  alarma(bando, clase, x, z, mas) { if (bando > 1) return; const a = (this.avisos[bando][clase] ??= { t: -99, x: 0, z: 0 }), hace = this.t - a.t; if (hace < 6 || (hace < 25 && Cuentas.cuad(a.x - x) + Cuentas.cuad(a.z - z) < 90 * 90)) return; a.t = this.t; a.x = x; a.z = z; this.avisa({ q: 'aviso', bando, clase, x, z, ...mas }); }

  /* ---------------------------------------------------------------- órdenes */
  /** Devuelve true si alguien la tomó. Si no, `P.no` dice por qué, con las palabras de `puede`. */
  orden(bando, o) { this.no = Object.hasOwn(HACE, o.q) ? HACE[o.q](this, bando, o) : this._tropa(bando, o) ? '' : 'nada'; return !this.no; }
  puede(bando, o) { return puede(this, bando, o); }
  _tropa(bando, { q, ids, x, z, blanco = -1, cola = false }) {
    const quien = [], visto = new Set(); for (const i of ids?.[Symbol.iterator] ? ids : []) if (this.vivo[i] && this.bando[i] === bando && !F.edif[this.tipo[i]] && !visto.has(i) && !(q === 'atacar' && !F.arma[this.tipo[i]])) { visto.add(i); quien.push(i); } const tipo = Object.hasOwn(ORD, q) ? ORD[q] : 0; if (!quien.length || !tipo) return false; quien.sort((a, b) => a - b);
    if (q === 'atacar' && this.vivo[blanco] && this.bando[blanco] === 2) { const s = Math.sign(this.x[quien[0]] - this.x[blanco]) || 1; return this._tropa(bando, { q: 'avanzar', ids: quien, x: this.x[blanco] + s * (F.radio[this.tipo[blanco]] + 5), z: this.z[blanco], cola }); }   // un pueblo de nadie no se ataca: se va a tomarlo
    // parar frena y olvida; de ahí en más es como estar sin orden: se defiende, y va si le pegan a uno de al lado. Plantarse es guardia
    if (q === 'parar' || q === 'guardia') { const o = this._grupo(tipo, quien.length); for (const i of quien) { this._entrega(i, o, this.x[i], this.z[i], cola && tipo !== PARAR); if (tipo === PARAR) { this._deja(i); this.ord[i] = NADA; } } return true; }
    if (q === 'dispersar') return this._dispersa(quien);
    if (q === 'atacar') {
      if (!(blanco >= 0) || !this.vivo[blanco] || this.bando[blanco] === bando) return false;
      // el que no le hace nada (un tanque a una nave) no se queda abajo mirándola: va hasta ahí peleando con lo que se cruce
      const u = this.tipo[blanco], nada = quien.filter((i) => !F.contra[this.tipo[i]][u]); if (nada.length) { this._tropa(bando, { q: 'avanzar', ids: nada, x: this.x[blanco], z: this.z[blanco], cola }); if (nada.length === quien.length) return true; const no = new Set(nada); quien.splice(0, quien.length, ...quien.filter((i) => !no.has(i))); }
      const o = this._grupo(ATACAR, quien.length); o.blanco = blanco; o.gen = this.gen[blanco]; o.x = this.x[blanco]; o.z = this.z[blanco]; o.edif = F.edif[this.tipo[blanco]] === 1; this._campos(o, quien, false);
      for (const i of quien) this._entrega(i, o, o.x, o.z, cola); return true;
    }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false; const o = this._grupo(tipo, quien.length); o.x = x; o.z = z;
    // de dónde salen: del último punto que ya tenían encargado, si es para sumar a la cola
    let cx = 0, cz = 0; for (const i of quien) { const p = cola ? this.pendientes[i][this.pendientes[i].length - 1] ?? (this.manda[i] && this.marcha[i] === VIAJA ? { x: this.lx[i], z: this.lz[i] } : null) : null; cx += p ? p.x : this.x[i]; cz += p ? p.z : this.z[i]; } cx /= quien.length; cz /= quien.length;
    const metas = this._campos(o, quien, quien.length >= 10); let dx = x - cx, dz = z - cz; const l = Math.sqrt(dx * dx + dz * dz); if (l > 1) { dx /= l; dz /= l; } else { dx = this.sen[quien[0]]; dz = this.cos[quien[0]]; }
    const suyos = new Set(quien), parados = []; for (let j = 0; j < this.tope; j++) if (this.vivo[j] && !this.fuera[j] && !this.oficio[j] && !suyos.has(j) && this.bando[j] === bando) {
      const va = this.ord[j] === MOVER || this.ord[j] === AVANZAR, px = va ? this.lx[j] : this.hx[j], pz = va ? this.lz[j] : this.hz[j]; if (Cuentas.cuad(px - x) + Cuentas.cuad(pz - z) > 110 * 110) continue;   // donde está parado, o donde se va a parar
      const t = this.tipo[j], e = F.eje[t]; for (const s of e ? [e, -e] : [0]) parados.push({ x: px + (va ? dx : this.sen[j]) * s, z: pz + (va ? dz : this.cos[j]) * s, r: F.radio[t] });
    }
    const L = formar(this.nav, this, quien, metas, dx, dz, parados); o.radio = L.radio; o.rumbo = quien.length > 1 ? Cuentas.atan2(dx, dz) : 9; quien.forEach((i, k) => this._entrega(i, o, L.x[k], L.z[k], cola)); return true;
  }
  _grupo(tipo, n) { const o = { id: ++this.serie, tipo, x: 0, z: 0, blanco: -1, gen: 0, campo: [null, null], nuevos: [null, null], n, quedan: 0, llegaron: 0, avisado: false, radio: 0, rumbo: 9, vmin: 99, media: -1, suma: 0, cuenta: 0, tCampo: this.t }; this.grupos.push(o); return o; }
  /** Celda de destino y campo por clase. Si el punto pedido es imposible, va al alcanzable más cercano. */
  _campos(o, quien, grande) {
    const N = this.nav, metas = [null, null, { x: o.x, z: o.z, zona: 0 }]; let lejos = 0;
    for (let c = 0; c < 2; c++) {
      const cuenta = new Map(); for (const i of quien) if (F.clase[this.tipo[i]] === c) { const k = N.apoyo(c, this.x[i], this.z[i]); if (k >= 0) cuenta.set(N.zona[c][k], (cuenta.get(N.zona[c][k]) ?? 0) + 1); }
      if (!cuenta.size) continue; const zona = [...cuenta].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], k = o.edif ? N.celdaDe(o.x, o.z) : N.cercana(c, o.x, o.z, zona), adentro = N.celdaDe(o.x, o.z) === k; metas[c] = { x: adentro ? o.x : N.cx(k), z: adentro ? o.z : N.cz(k), zona };
      if (o.campo[c]) N.suelta(o.campo[c]); o.campo[c] = N.toma(N.pide(c, k, grande ? 1 : 0)); if (!adentro) lejos = Math.max(lejos, Math.sqrt(Cuentas.cuad(metas[c].x - o.x) + Cuentas.cuad(metas[c].z - o.z)));
    }
    if (lejos > 9 && o.tipo !== ATACAR) this.avisa({ q: 'aviso', bando: this.bando[quien[0]], clase: 'nohaypaso', x: o.x, z: o.z }); return metas;
  }
  _dispersa(quien) {
    let cx = 0, cz = 0; for (const i of quien) { cx += this.x[i] / quien.length; cz += this.z[i] / quien.length; } const o = this._grupo(MOVER, quien.length), N = this.nav; o.avisado = true;
    for (const i of quien) {
      const c = F.clase[this.tipo[i]], a0 = Cuentas.atan2(this.x[i] - cx, this.z[i] - cz) + this.azar.entre(-0.7, 0.7), r = this.azar.entre(5, 9) * (c ? 1.4 : 1); let x = this.x[i], z = this.z[i];
      for (let q = 0; q < 8; q++) { const a = a0 + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 0.7, nx = x + Cuentas.sin(a) * r, nz = z + Cuentas.cos(a) * r; if (Math.abs(nx) < N.borde && Math.abs(nz) < N.borde && (c === 2 || N.ve(c, x, z, nx, nz, c ? 1.3 : 0.5))) { x = nx; z = nz; break; } }
      this._entrega(i, o, x, z, false);
    }
    return true;
  }
  _entrega(i, o, x, z, cola) {
    o.quedan++; if (cola && (this.ord[i] === MOVER || this.ord[i] === ATACAR || this.ord[i] === AVANZAR || this.oficio[i] === LEVANTAR)) { this.pendientes[i].push({ o, x, z }); return; }
    this._vacia(i); this._deja(i); if (this.tipo[i] === OBR) { olvida(this, i); afirma(this, this.bando[i], i, x, z); } this._empieza(i, o, x, z);
  }
  /** Olvida lo que tenía en la cola. */
  _vacia(i) { for (const p of this.pendientes[i]) if (p.o) this._baja(p.o); this.pendientes[i].length = 0; }
  _empieza(i, o, x, z) {
    this.manda[i] = o; this.ord[i] = o.tipo; this.lx[i] = x; this.lz[i] = z; this.sucio[i] = this.nuevo[i] = 1; this.atasco[i] = 0; this.espera[i] = 0; this.cede[i] = 0; this.fant[i] = 0; this.abre[i] = 0; this.lado[i] = 0; this.enFila[i] = this.filaT[i] = this.sinRecord[i] = 0; this.record[i] = 1e9; this.esqgx[i] = 1e9; this.rumbo[i] = 9; this.restaA[i] = -1; this.qx[i] = this.x[i]; this.qz[i] = this.z[i]; this.tb[i] = Math.min(this.tb[i], 1 + (i & 1));
    this.resta[i] = Math.sqrt(Cuentas.cuad(x - this.x[i]) + Cuentas.cuad(z - this.z[i])); o.vmin = Math.min(o.vmin, F.v[this.tipo[i]]); if (o.tipo === ATACAR) this.ponBlanco(i, o.blanco); else if (o.tipo === MOVER && !F.anda[this.tipo[i]]) this.blanco[i] = -1;
    if (o.tipo === GUARDIA || o.tipo === PARAR) { this.hx[i] = this.x[i]; this.hz[i] = this.z[i]; this.marcha[i] = QUIETA; }
  }
  _baja(o) { if (--o.quedan <= 0) for (let c = 0; c < 2; c++) { this.nav.suelta(o.campo[c]); this.nav.suelta(o.nuevos[c]); o.campo[c] = o.nuevos[c] = null; } }
  _deja(i) { const o = this.manda[i]; if (!o) return; this.manda[i] = null; this._baja(o); }
  /** Terminó lo que tenía que hacer: sigue con lo próximo de la cola, o se queda ahí. */
  termina(i, aMedias = false) {
    const o = this.manda[i], q = this.ord[i];
    if (q === MOVER || q === AVANZAR) { this.rumbo[i] = o.rumbo; if (!o.avisado && ++o.llegaron >= o.n * 0.8) { o.avisado = true; this.avisa({ q: 'aviso', bando: this.bando[i], clase: 'llega', x: o.x, z: o.z }); } }
    this._deja(i); this.ord[i] = NADA; if (this.pendientes[i].length && retoma(this, i)) return;
    if (q === MOVER) this.alerta[i] = 0; const suyo = !aMedias && (q === MOVER || q === AVANZAR); this.hx[i] = suyo ? this.lx[i] : this.x[i]; this.hz[i] = suyo ? this.lz[i] : this.z[i]; this.marcha[i] = QUIETA; this.gv[i] = 0; this.atasco[i] = 0;
  }
  campoDe(i) { return this.manda[i]?.campo[F.clase[this.tipo[i]]] ?? null; }
  /** El campo de flujo del obrero que va a lo suyo. Se pide recién cuando no puede ir derecho, y se comparte con los que van al mismo lugar. */
  flujoDe(i) { let f = this.flujo[i]; if (!f || f.meta !== this.metaF[i]) { if (f) this.nav.suelta(f); f = this.flujo[i] = this.nav.toma(this.nav.pide(0, this.metaF[i])); } return f; }
  sueltaFlujo(i) { if (this.flujo[i]) { this.nav.suelta(this.flujo[i]); this.flujo[i] = null; } }

  /** Una vez cada tanto: el paso de los que avanzan juntos, y rehacer el camino si el blanco se corrió. */
  _grupos() {
    const n = this.tope; for (const o of this.grupos) { o.suma = 0; o.cuenta = 0; o.vmin = 99; }
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.marcha[i] === VIAJA) { const o = this.manda[i]; o.suma += this.resta[i]; o.cuenta++; o.vmin = Math.min(o.vmin, F.v[this.tipo[i]]); }
    for (const o of this.grupos) { o.media = o.cuenta ? o.suma / o.cuenta : -1; o.suma = o.cuenta = 0; }
    // sin contar a los que quedaron muy atrás: a esos no los espera nadie
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.marcha[i] === VIAJA) { const o = this.manda[i]; if (this.resta[i] < o.media + 30) { o.suma += this.resta[i]; o.cuenta++; } }
    let vivos = 0;
    for (const o of this.grupos) {
      if (o.cuenta) o.media = o.suma / o.cuenta; if (o.quedan <= 0) continue; this.grupos[vivos++] = o; if (o.tipo !== ATACAR || !this.vivo[o.blanco]) continue; const N = this.nav, e = o.blanco;
      for (let c = 0; c < 2; c++) if (o.nuevos[c]?.listo) { N.suelta(o.campo[c]); o.campo[c] = o.nuevos[c]; o.nuevos[c] = null; }
      if (this.t - o.tCampo > 1.5 && Cuentas.cuad(this.x[e] - o.x) + Cuentas.cuad(this.z[e] - o.z) > 81) { o.tCampo = this.t; o.x = this.x[e]; o.z = this.z[e]; for (let c = 0; c < 2; c++) if (o.campo[c] && !o.nuevos[c]) { const k0 = o.campo[c].meta, k = N.cercana(c, o.x, o.z, N.zona[c][k0]); if (k >= 0 && k !== k0) o.nuevos[c] = N.toma(N.pide(c, k)); } }
    }
    this.grupos.length = vivos;
  }

  /* ---------------------------------------------------------------- el paso */
  /** La computadora de la partida: una clase `(P, bando, { nivel, manera })` con `bando` y `paso()`, que se llama una vez por paso. La pone nucleo/estratega.js con `Partida.Estratega = …` al final, y el que juega en modo base lo importa; mientras no haya, ese bando no hace nada. */
  static Estratega = null;
  /** Ese bando lo maneja la máquina: en la partida, `Partida.Estratega`; en el arenero, nucleo/ia.js. */
  computadora(bando, { nivel = 2, manera } = {}) { this.ias = this.ias.filter((c) => c.bando !== bando); const E = Partida.Estratega, c = this.modo !== 'base' ? new Computadora(this, bando, nivel) : E ? new E(this, bando, { nivel, manera }) : { bando, nivel, paso() {} }; this.ias.push(c); return c; }
  paso() {
    const n = this.tope; this.n++; this.t = this.n * DT;
    for (let i = 0; i < n; i++) { if (this.giro[i] > PI) this.giro[i] -= TAU; else if (this.giro[i] < -PI) this.giro[i] += TAU; if (this.torre[i] > PI) this.torre[i] -= TAU; else if (this.torre[i] < -PI) this.torre[i] += TAU; }
    this.px.set(this.x); this.pz.set(this.z); this.pgiro.set(this.giro); this.ptorre.set(this.torre);
    for (const c of this.ias) c.paso(); this.nav.avanza(CUPO); if (this.n % 4 === 0) this._grupos();
    pasaColas(this); this.cupoAtajo = 6; apunta(this);
    for (let i = 0, n = this.tope; i < n; i++) {
      if (!this.vivo[i]) continue; const obr = this.tipo[i] === OBR; if (obr && (this.n + i) % 20 === 0) revisaObrero(this, i); if (this.fuera[i]) { if (obr) adentro(this, i); continue; }
      if (this.zafa[i]) zafa(this, i); else if (obr && (this.oficio[i] || this.susto[i] > this.t)) { trabaja(this, i); if (this.fuera[i]) continue; } else decide(this, i); const m = this.marcha[i];
      if (m === FAENA || m === VIAJA || m === 2 || m === 3) { const c = F.clase[this.tipo[i]], dx = this.wx[i] - this.x[i], dz = this.wz[i] - this.z[i], cerca = c ? 4 : 2; if (this.sucio[i] || (this.n + i) % 5 === 0 || (!this.directo[i] && dx * dx + dz * dz < cerca * cerca)) rumbea(this, i); }
      anda(this, i); if ((this.n + i) % 20 === 0 && m !== FAENA && !this.oficio[i]) revisa(this, i);
    }
    this.rej.arma(this); separa(this);
    for (let i = 0; i < n; i++) if (this.vivo[i] && !this.fuera[i]) {
      const a = (this.x[i] - this.px[i]) / DT, b = (this.z[i] - this.pz[i]) / DT, r = Math.sqrt(a * a + b * b), s = a * this.sen[i] + b * this.cos[i]; this.vel[i] = this.marcha[i] === QUIETA && r < 0.7 ? 0 : F.clase[this.tipo[i]] === 1 ? s : r;
    }
    vuelan(this); if (this._sucias) { this._sucias = false; this._listas(); } if (this.n % 20 === 0) segundo(this);
    if (this.modo === 'base') { if (this._cayo && this.arrancada) { this._cayo = false; miraFin(this); } } else if (!this.fin && this.vino[0] && this.vino[1] && (!this.cuantas[0] || !this.cuantas[1])) this.fin = { gana: this.cuantas[0] ? 0 : this.cuantas[1] ? 1 : -1 };   // -1: cayeron los dos en el mismo paso
  }

  /* ---------------------------------------------------------------- la base */
  /** Empieza la partida: un Centro, los obreros ya trabajando y la caja de cada uno, y los pueblos de nadie. */
  arranca({ caja = CAJA.suelta, obreros = OBREROS } = {}) {
    const M = this.mapa; for (const p of M.pueblos ?? []) this.pueblos.push(funda(this, 2, 'pueblo', p.x, p.z));
    for (const b of [0, 1]) { Object.assign(this.eco[b].r, caja); funda(this, b, 'centro', M.bases[b].x, M.bases[b].z); }
    for (const b of [0, 1]) {
      const { x, z } = M.bases[b], s = x < 0 ? 1 : -1; for (let j = 0; j < obreros; j++) { const i = this.crea(b, 'obr', x + s * 12.5, z + (j - (obreros - 1) / 2) * 2.4, (s * PI) / 2); if (i < 0) continue; const c = j % 5 < 3 ? 'c' : 'h'; let k = elige(this, b, this.x[i], this.z[i], c); if (k < 0) k = elige(this, b, this.x[i], this.z[i], null); if (k >= 0) asigna(this, i, k); }
    }
    this.arrancada = true; this._listas(); return this;
  }
  cabe(bando, tipo, x, z) { return cabe(this, bando, tipo, x, z); }
  ajusta(tipo, x, z) { return ajusta(this, tipo, x, z); }
  cuesta(bando, k) { return cuesta(this, bando, k); }
  tarda(bando, k) { return tarda(this, bando, k); }
  /** Metros de un punto a la pared de un edificio. */
  alBorde(e, x, z) { return alBorde(this, e, x, z); }
  /** El edificio que hay en un punto, o -1. */
  enPunto(x, z) { return enPunto(this, x, z); }
  /** Lo que vale la tropa de un bando a menos de `r` metros de un lugar; sin lugar, toda. */
  fuerza(bando, x, z, r) { return x === undefined ? valor(this, bando) : fuerza(this, bando, x, z, r); }
  /** El mejor campo de un recurso ('c', 'h', 'l' o null) para el que está en (x, z): con lugar, con dónde descargar y sin enemigos. Índice o -1. */
  mejorCampo(bando, x, z, k) { return elige(this, bando, x, z, k); }
  /** La persona se retira. */
  seRinde(bando) { if (!this.fin) this.fin = { gana: 1 - bando, por: 'rinde' }; }

  /**
   * Una batalla corta que nadie ve, para que el navegador ya tenga compilado el núcleo cuando empiece la de verdad: sin esto, los primeros segundos andan a los tirones.
   * Llamarla una vez mientras se carga (unos 0,3 s).
   */
  static calienta(mapa, pasos = 260) {
    const P = new Partida({ mapa, semilla: 9 }); for (const b of [0, 1]) { const ids = []; for (const k of ['fus', 'fus', 'at', 'exp', 'tan']) for (let i = 0; i < 16; i++) ids.push(P.crea(b, k, (b ? 45 : -45) + P.azar.entre(-20, 20), P.azar.entre(-40, 40), b ? -1.57 : 1.57)); for (const q of ['mover', 'avanzar']) P.orden(b, { q, ids: ids.filter((i) => i >= 0), x: b ? -120 : 120, z: 60 }); P.computadora(b, { nivel: 3 }); }
    while (P.n < pasos) P.paso(); P.huella();
  }

  /* ---------------------------------------------------------------- consultas */
  /** Unidades a menos de `r` metros: ni edificios ni los obreros que están adentro de un Centro. */
  cerca(x, z, r, bando = -1) { const L = []; for (let i = 0; i < this.tope; i++) if (this.vivo[i] && !this.fuera[i] && (bando < 0 || this.bando[i] === bando) && Cuentas.cuad(this.x[i] - x) + Cuentas.cuad(this.z[i] - z) <= r * r) L.push(i); return L; }
  /** Puntos que le faltan a la unidad, con la cola incluida: [{x, z}, ...]. Vacío si está quieta. */
  ruta(i) {
    const L = []; if (!this.vivo[i] || F.edif[this.tipo[i]]) return L; if (this.oficio[i] === LEVANTAR && this.vivo[this.tarea[i]]) L.push({ x: this.x[this.tarea[i]], z: this.z[this.tarea[i]] }); const q = this.ord[i], c = F.clase[this.tipo[i]], N = this.nav, w = c === 1 ? 1.3 : 0.5, e = q === ATACAR ? this.manda[i].blanco : -1;
    if (q === MOVER || q === AVANZAR || (e >= 0 && this.vivo[e] && this.dBlanco[i] > F.ran[this.tipo[i]])) {
      const f = this.campoDe(i), gx = e >= 0 ? this.x[e] : this.lx[i], gz = e >= 0 ? this.z[e] : this.lz[i]; let x = this.x[i], z = this.z[i];
      for (let v = 0; c < 2 && f?.listo && v < 40 && !N.ve(c, x, z, gx, gz, w); v++) {
        let k = N.apoyo(c, x, z), b = -1; if (k < 0 || f.D[k] === LEJOS) break; for (let s = 0; s < 60; s++) { const q = N.baja(f, k); if (q === k) break; k = q; if (N.ve(c, x, z, N.cx(k), N.cz(k), w)) b = k; else if (s > 2) break; else if (b < 0) b = k; }
        if (b < 0) break; x = N.cx(b); z = N.cz(b); L.push({ x, z });
      }
      L.push({ x: gx, z: gz });
    }
    for (const p of this.pendientes[i]) if (p.obra !== undefined) { if (this.vivo[p.obra] && this.gen[p.obra] === p.gen) L.push({ x: this.x[p.obra], z: this.z[p.obra] }); } else if (p.campo !== undefined) L.push({ x: this.campos[p.campo].x, z: this.campos[p.campo].z }); else L.push(p.o.tipo === ATACAR && this.vivo[p.o.blanco] ? { x: this.x[p.o.blanco], z: this.z[p.o.blanco] } : { x: p.x, z: p.z }); return L;
  }
  /** Resumen de todo el estado en un número: si algo cambió, por poco que sea, da otro. */
  huella() {
    let h = 2166136261; const mete = (v) => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }; mete(this.n); mete(this.azar.e); mete(this.tope); mete(this.nProy);
    const num = new Float32Array(1), bits = new Int32Array(num.buffer), pone = (v) => { num[0] = v; mete(bits[0]); };
    for (const k of ['x', 'z', 'giro', 'torre', 'hp', 'cd', 'v', 'obra', 'toma', 'carga', 'susto']) { const V = new Int32Array(this[k].buffer, 0, this.tope); for (let i = 0; i < this.tope; i++) if (this.vivo[i]) mete(V[i]); }
    for (const k of ['vivo', 'ord', 'marcha', 'blanco', 'galon', 'bando', 'oficio', 'fase', 'campoDe_', 'tarea', 'gente', 'tomaDe']) { const V = this[k]; for (let i = 0; i < this.tope; i++) mete(V[i] + 7); }
    for (const S of this.eco) { for (const k of ['c', 'h', 'l']) { pone(S.r[k]); pone(S.juntado[k]); } for (const v of [S.et, S.mej.herr, S.mej.armas, S.mej.serie, S.pob, S.cupo, S.siembras, S.dom, S.roto, S.flojo, S.campana ? 1 : 0]) mete(v); }
    for (const c of this.campos) { pone(c.q); mete(c.g); mete(c.seca); } for (let i = 0; i < this.tope; i++) if (this.vivo[i]) { mete(this.pendientes[i].length); const r = this.reune[i]; if (r) { pone(r.x); pone(r.z); mete(r.campo + 1); } } for (const L of this.edis) for (const e of L) for (const q of this.cola[e]) { pone(q.t); mete(q.k.length * 31 + q.k.charCodeAt(0)); mete(q.va ? 1 : 0); }
    return h >>> 0;
  }
}
