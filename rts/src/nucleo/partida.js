/**
 * La batalla. Paso fijo de 1/20 de segundo, sin reloj ni azar de afuera: las mismas órdenes con la misma semilla dan lo mismo.
 * Todo el estado por unidad vive en arreglos con `id` como índice. Los que lee la vista están en ARQUITECTURA.md; el resto es de adentro.
 * Acá está la tropa y el orden del paso; la base se reparte entre edificios.js, obreros.js, economia.js, pueblos.js y ordenes.js.
 */
import { F, T, TIPOS, REC, GALON, CAJA, OBREROS, EDI, ETAPAS, BARCO } from './datos.js';
import { Azar } from './azar.js';
import { Nav, LEJOS } from './nav.js';
import { formar } from './formacion.js';
import { decide, rumbea, anda, revisa, separa, zafa, QUIETA, VIAJA, FAENA, NADA, MOVER, ATACAR, AVANZAR, GUARDIA, PARAR } from './marcha.js';
import { apunta, vuelan, embisten } from './combate.js';
import { Computadora } from './ia.js';
import { ajusta, cabe, funda, termina, cae, alBorde, enPunto } from './edificios.js';
import { trabaja, adentro, revisaObrero, olvida, retoma, asigna, elige, sueltaCampo, ADENTRO, LEVANTAR, PROPIA, SUBIDO, LIBRE } from './obreros.js';
import { cuentaNueva, cuesta, tarda, poblacion, pasaColas, segundo, miraFin, fuerza, valor, falta, paga } from './economia.js';
import { puede, HACE, afirma, libera, manda as encarga } from './ordenes.js';
import { cambia } from './pueblos.js';
import { COMUN } from './propio/comun.js';
import { leyDe } from './propio/index.js';
import { manda, rehace, ponMal, recorre, enTregua, RESTOS } from './propio/reglas.js';
import { tiende, destiende, apaga } from './propio/piso.js';
import { cayoDe, caen, huella as laDelUnico } from './propio/unico.js';
import { otraTierra } from './agua/orilla.js';
import { cobijo, clava, cruzan, resguarda } from './cobijo.js';
import { red as redDelMar } from './agua/red.js';
import { anfibia, flotan, enAgua, alAlcance } from './agua/cruce.js';
import { nacio, esconde } from './escondite.js';
import { mares, pesca, guardado, revisaBote, sueltaPesca, GUARDADO } from './agua/pesca.js';
import { planta, pasa, cae as rompen, echa, entraAl, huella as laDeOcupa } from './ocupa.js';
import * as Cuentas from './cuentas.js';

export { TIPOS };
export const DT = 1 / 20, MAX = 1024;
const ORD = { mover: MOVER, atacar: ATACAR, avanzar: AVANZAR, guardia: GUARDIA, parar: PARAR, dispersar: MOVER };
const CUPO = 45000;                       // celdas de campo de flujo por paso: alcanza para un campo entero (unas 40 mil, 2 ms)
const CUPO_MAR = 15000;                   // con agua hay dos redes más (la que cruza y la de los barcos): gastan lo que sobre de la de tierra, y nunca menos que esto cada una
const DESCANSO = 10;                      // segundos antes de volver a usar el número de un muerto
const PI = Math.PI, TAU = 2 * PI, OBR = T.obr, VACIA = Object.freeze([]), LISO = Object.freeze({});

/** Unidades por cuadrado de 8 m, para encontrar rápido a los vecinos. */
class Rejilla {
  constructor(medio) { this.lado = 8; this.medio = medio; this.n = Math.ceil((2 * medio) / this.lado); this.ini = new Int32Array(this.n * this.n + 2); this.quien = new Int16Array(MAX); this.cel = new Int32Array(MAX); }
  col(v) { const c = ((v + this.medio) / this.lado) | 0; return c < 0 ? 0 : c >= this.n ? this.n - 1 : c; }
  arma(P) {
    const I = this.ini; I.fill(0); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !P.fuera[i] && !P.encima[i]) I[(this.cel[i] = this.col(P.z[i]) * this.n + this.col(P.x[i])) + 2]++;
    for (let k = 2; k < I.length; k++) I[k] += I[k - 1]; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !P.fuera[i] && !P.encima[i]) this.quien[I[this.cel[i] + 1]++] = i;
  }
}

export class Partida {
  /** `modo`: 'arenero', tropa contra tropa y gana el que queda; 'base', la partida, que empieza con `arranca()`. `propio: 1`, con las reglas de cada facción (sólo en la partida): prende `conLey`, que es la única llave de todo eso. Sin ella nada de lo nuevo cambia un número. */
  constructor({ mapa, semilla = 1, bandos = [{ fac: 'EFE' }, { fac: 'ASC' }], modo = 'arenero', propio = 0 }) {
    this.modo = modo; this.mapa = mapa; this.bandos = bandos; this.azar = new Azar(semilla); this.nav = new Nav(mapa); this.rej = new Rejilla(mapa.medio);
    // el agua (agua/cruce.js, agua/pesca.js): la red del que ya sabe cruzar, la de los barcos, quién tiene el permiso y los campos de mar. En un mapa seco, null, null y vacío: no corre nada
    this.anf = anfibia(mapa); this.mar = redDelMar(mapa); this.cruza = [0, 0]; this.mares = mares(mapa);
    this.can = [null, null];                                                 // la red del bando que tiene por dónde le conviene ir (`conviene`): la suya de siempre, con esas celdas más baratas. null, todavía no hizo ninguna
    this.t = 0; this.n = 0; this.tope = 0; this.fin = null; this.eventos = []; this.conLey = modo === 'base' && propio === 1 ? 1 : 0; this.ley = this.conLey ? bandos.map((b) => leyDe(b.fac)) : [COMUN, COMUN];
    const f = (...L) => L.forEach((k) => (this[k] = new Float32Array(MAX))), u = (...L) => L.forEach((k) => (this[k] = new Uint8Array(MAX)));
    f('x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd'); u('vivo', 'bando', 'tipo', 'estado', 'galon', 'ord'); this.blanco = new Int16Array(MAX).fill(-1);
    // de adentro: lugar de la orden (l), casa (h), meta de ahora (g), próximo punto (w), dirección (dd), velocidad con signo (v) y como vector (m), marcas de una vez por segundo (q)
    f('lx', 'lz', 'hx', 'hz', 'gx', 'gz', 'ga', 'gv', 'wx', 'wz', 'ddx', 'ddz', 'dv', 'v', 'mx', 'mz', 'sen', 'cos', 'qx', 'qz', 'cx', 'cz', 'ex', 'ez', 'resta', 'restaA', 'rumbo', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'dBlanco', 'asig', 'vuelo', 'merito', 'record', 'esqx', 'esqz', 'esqgx', 'esqgz', 'esqd', 'abre', 'miope');
    // de la base: lo que lee la vista está en ARQUITECTURA.md. `fuera`: no está en el campo (un edificio, o un obrero adentro de un Centro): ni choca ni se mueve
    f('obra', 'toma', 'carga', 'golpeT', 'tiroT', 'susto', 'zafaT'); u('fuera', 'oficio', 'fase', 'cargaDe', 'tomaDe', 'gente', 'firme', 'repara', 'puesto', 'puesto2', 'ofi0', 'mano');
    const h = (...L) => L.forEach((k) => (this[k] = new Int16Array(MAX).fill(-1))); h('campoDe_', 'tarea', 'tarea0', 'alLado', 'marDe'); u('flota', 'bote'); this.zafa = new Int16Array(MAX); this.genTarea = new Uint16Array(MAX); this.genT0 = new Uint16Array(MAX); this.metaF = new Int32Array(MAX);   // `flota`: 1, va a flote · `bote`: pasos que le quedan quieto, subiendo al gomón o bajando · `marDe`: el campo de mar de un Pesquero
    const v = (...L) => L.forEach((k) => (this[k] = new Array(MAX).fill(null))); v('celdas', 'reune', 'flujo', 'pago'); this.cola = new Array(MAX).fill(VACIA);
    // de las leyes (CONTRATO.md, parte 2.3): `marca`, `vence` (hora) y `lazo` son de cada una; `freno`, `mudo`, `visto` y `parado`, los efectos, se rehacen cada cuatro pasos (propio/reglas.js), y sin leyes quedan siempre en su neutro. `suben`: cuántos lleva subidos
    f('freno', 'vence', 'visto'); u('marca', 'mudo', 'parado', 'mudoA', 'paradoA', 'suben'); h('lazo'); this.freno.fill(1); this.visto.fill(Infinity); this.propio = [{}, {}]; this.restos = []; this.mal = [[], []]; this.suelo = null; this.noEn = 0; this.noDatos = null; this.luego = ''; this.perdio = [0, 0]; this.seVan = []; this.bajan = []; this._vuela = false;
    // de las que tienen más de una facción (CONTRATO.md, parte 21): `lerdo` y `apuro`, el que más frena y el que más apura de todo lo que lo toca, que se rehacen con los efectos · `encima`: está subido arriba de una máquina, a la vista · `trepan`: cuántos tiene arriba · `pisos`, `enPiso`: lo que hay tendido en el suelo (propio/piso.js) · `pasan`: si alguna vez hubo uno que embiste
    f('lerdo', 'apuro'); this.lerdo.fill(1); this.apuro.fill(1); u('encima', 'trepan'); this.pisos = new Map(); this.enPiso = new Map(); this.nPiso = 0; this.pasan = 0;
    // del edificio único y lo que sale de ahí: qué es cada uno está en propio/unico.js. `fosos`: las trincheras que levantó una facción, que sí están en `edis`; `huecos`: todo lo suyo que se ocupa, trincheras incluidas
    this.tiene = [{}, {}]; this.pelotones = []; this.nPelo = 0; h('pelo'); f('brota', 'aguT'); this.colgado = new Map(); this.fosos = []; this.huecos = []; this.caen = [];
    // las barricadas de cada bando, que no están en `edis` (cobijo.js); `muda`: segundos que le faltan al Antitanque que se está volviendo Antiaéreo; `traba`: lo que frena una barricada ajena; `frenan`: si hay alguno frenado
    f('muda', 'traba', 'abx', 'abz'); this.abx.fill(NaN); this.traba.fill(1); this.vallas = [[], [], []]; this.frenan = 0; cobijo(mapa);
    // ocupar y apuntar (ocupa.js). `sitios`: los lugares del mapa, que no están en `edis` · `mira`: para dónde apunta el que tiene arco · `vira`: segundos que le faltan para terminar de girar · `zanja`: en qué trinchera está parado, o -1
    f('mira', 'vira'); h('zanja'); this.sitios = [];
    f('delata'); u('oculto'); this.escondidos = 0;                             // los que se esconden (escondite.js): a quién no ve el otro, hasta qué hora quedó a la vista, y si alguna vez hubo alguno
    this.edis = [[], [], []]; this.tropa = [0, 0]; this.pueblos = []; this.eco = [cuentaNueva(), cuentaNueva()]; this.no = ''; this.ocupa = new Int16Array(mapa.n * mapa.n).fill(-1); this.arrancada = false; this._cayo = false;
    this.campos = (mapa.campos ?? []).map((c) => ({ ...c, max: c.q, rinde: 1, seca: 0, gasta: [1, 1], g: 0, baja: [-1, -1], huerta: -1, mal: [0, 0], quien: new Array(c.lug).fill(-1), lugar: [null, null], dicho: 0 }));
    u('marcha', 'sucio', 'nuevo', 'directo', 'atasco', 'enFila', 'filaT', 'sinRecord'); this.lado = new Int8Array(MAX); this.flanco = new Int8Array(MAX); this.tb = new Int8Array(MAX); this.gen = new Uint16Array(MAX); this.genBlanco = new Uint16Array(MAX);
    this.manda = new Array(MAX).fill(null); this.pendientes = Array.from({ length: MAX }, () => []); this.muertos = [];
    this.lista = [new Int16Array(MAX), new Int16Array(MAX)]; this.cuantas = [0, 0]; this.vino = [0, 0]; this.bajas = [0, 0];
    const M = 1024; this.nProy = 0; this.pDe = new Int16Array(M); this.pA = new Int16Array(M); this.pGenDe = new Uint16Array(M); this.pGenA = new Uint16Array(M); this.pT = new Float32Array(M); this.pDano = new Float32Array(M); this.pCuenta = new Float32Array(M); this.pTipo = new Uint8Array(M); this.pBando = new Uint8Array(M); this.pX = new Float32Array(M); this.pZ = new Float32Array(M); this.pOx = new Float32Array(M); this.pOz = new Float32Array(M);   // pO: de dónde salió
    this.cupoAtajo = 0; this._tramo = new Int32Array(24); this.ias = []; this.grupos = []; this.avisos = [{}, {}]; this.serie = 0;
  }

  /* ---------------------------------------------------------------- unidades */
  crea(bando, tipo, x, z, giro = 0) {
    const t = T[tipo] ?? -1; if (t < 0) return -1; if (F.linea[t]) return clava(this, bando, { x, z, giro }); if (F.edif[t]) return funda(this, bando, tipo, x, z, true); const p = this._hueco(t, x, z); if (!p) return -1;
    const i = this._nueva(bando, t, p.x, p.z, giro); if (i < 0) return -1; this.vino[bando]++; this._listas(); this.rej.arma(this); return i;
  }
  /** Un número libre, con todo en cero. */
  _nueva(bando, t, x, z, giro) {
    let i = -1; if (this.muertos.length && this.muertos[0].t < this.t) i = this.muertos.shift().i; else if (this.tope < MAX) i = this.tope++; if (i < 0) return -1;
    this.gen[i]++; this.vivo[i] = 1; this.bando[i] = bando; this.tipo[i] = t; this.hp[i] = this.hpMax[i] = F.hp[t] * (this.ley[bando]?.ventaja?.vida[t] ?? 1); this.x[i] = this.px[i] = this.hx[i] = this.qx[i] = x; this.z[i] = this.pz[i] = this.hz[i] = this.qz[i] = z;
    this.giro[i] = this.pgiro[i] = this.torre[i] = this.ptorre[i] = giro; this.sen[i] = Cuentas.sin(giro); this.cos[i] = Cuentas.cos(giro); this.rumbo[i] = 9; this.blanco[i] = -1; this.tb[i] = i % 8; this.cd[i] = this.azar.num() * F.cd[t];
    for (const k of ['estado', 'galon', 'ord', 'vel', 'v', 'mx', 'mz', 'marcha', 'atasco', 'lado', 'cede', 'fant', 'espera', 'alerta', 'libreDe', 'asig', 'vuelo', 'merito', 'abre', 'miope', 'carga', 'susto', 'fuera', 'oficio', 'fase', 'cargaDe', 'firme', 'zafa', 'flota', 'bote']) this[k][i] = 0;
    this.marca[i] = this.vence[i] = this.mudo[i] = this.parado[i] = this.mudoA[i] = this.paradoA[i] = this.suben[i] = this.muda[i] = this.encima[i] = this.trepan[i] = 0; this.lerdo[i] = this.apuro[i] = 1; if (F.pasa[t]) this.pasan = 1; this.abx[i] = NaN; this.freno[i] = this.traba[i] = 1; this.mira[i] = this.vira[i] = 0; this.zanja[i] = -1; this.visto[i] = Infinity; this.lazo[i] = this.pelo[i] = this.aguT[i] = -1; this.brota[i] = 0; if (this.conLey) this.gente[i] = 0;   // el número puede haber sido de un edificio que cayó con gente adentro
    this.manda[i] = null; this.pendientes[i].length = 0; this.campoDe_[i] = this.tarea[i] = this.marDe[i] = -1; this.golpeT[i] = this.tiroT[i] = -99; this.obra[i] = 1; this.cola[i] = VACIA; this.reune[i] = this.celdas[i] = this.pago[i] = null; nacio(this, i); return i;
  }
  /** Varias de una vez, o ninguna: primero se busca el lugar de cada una, contando los que ya se eligieron, y que haya números; recién después nacen, en orden. Devuelve los ids, o `null`. */
  creaTodos(bando, L, x, z, giro = 0) {
    let libres = MAX - this.tope; for (let k = 0; k < this.muertos.length && libres < L.length && this.muertos[k].t < this.t; k++) libres++; if (libres < L.length) return null;
    const ya = []; for (const k of L) { const t = T[k]; if (t === undefined || F.edif[t]) return null; const p = this._hueco(t, x, z, ya); if (!p) return null; ya.push({ t, x: p.x, z: p.z }); }
    const ids = ya.map((p) => this._nueva(bando, p.t, p.x, p.z, giro)); this.vino[bando] += ids.length; this._listas(); this.rej.arma(this); return ids;
  }
  /** Un lugar libre para uno del tipo `t`: la gente y los vehículos, en tierra (nunca nacen en el agua); el barco, en el mar. `ya`: lugares que se acaban de dar y todavía no tienen a nadie, [{ t, x, z }]. `agua`: se queda a flote ahí mismo; sólo si su bando ya sabe cruzar. */
  _hueco(t, x, z, ya = VACIA, agua = false) {
    const c = F.clase[t], r = F.radio[t] + F.eje[t], mar = F.red[t] === BARCO || agua, N = agua ? this.anf : mar ? this.mar : this.nav, nc = F.cr[t]; if (!N) return null; const lim = N.borde - r, V = c === 1 ? 440 : 220;
    if (this.anf && c < 2 && (mar ? N.zona[nc][N.celdaDe(x, z)] !== N.mayor[nc] : this.anf.moja[N.celdaDe(x, z)] === 1)) { const k = N.cercana(nc, x, z, N.mayor[nc]); if (k >= 0) { x = N.cx(k); z = N.cz(k); } }   // el barco pedido en tierra, o la gente pedida en el agua: desde lo suyo más cercano
    for (let v = 0; v < V; v++) {   // en espiral desde el punto pedido; el vehículo, primero donde pueda girar cómodo y, si no hay, donde entre
      const q = v % 220, a = q * 2.4, d = 1.1 * Math.sqrt(q) * Math.max(1, r * 0.6), px = Math.max(-lim, Math.min(lim, x + d * Cuentas.sin(a))), pz = Math.max(-lim, Math.min(lim, z + d * Cuentas.cos(a))), k = N.celdaDe(px, pz);
      if (c < 2 && (!(mar ? N.zona[nc][k] === N.mayor[nc] : this.pisa(c, k)) || (c && v < 220 && N.holg[nc][k] < 2))) continue; let choca = false;
      for (let j = 0; j < this.tope && !choca; j++) if (this.vivo[j] && !this.fuera[j] && (F.clase[this.tipo[j]] === 2) === (c === 2)) { const s = r + F.radio[this.tipo[j]] + F.eje[this.tipo[j]] + 0.1; choca = Cuentas.cuad(this.x[j] - px) + Cuentas.cuad(this.z[j] - pz) < s * s; }
      for (let j = 0; j < ya.length && !choca; j++) if ((F.clase[ya[j].t] === 2) === (c === 2)) { const s = r + F.radio[ya[j].t] + F.eje[ya[j].t] + 0.1; choca = Cuentas.cuad(ya[j].x - px) + Cuentas.cuad(ya[j].z - pz) < s * s; }
      if (!choca) return { x: px, z: pz };
    }
    return null;
  }
  /** Las unidades vivas de cada bando (sin edificios), y cuántas de esas pelean. */
  _listas() { this.cuantas[0] = this.cuantas[1] = this.tropa[0] = this.tropa[1] = 0; for (let i = 0; i < this.tope; i++) if (this.vivo[i] && !F.edif[this.tipo[i]]) { const b = this.bando[i]; this.lista[b][this.cuantas[b]++] = i; if (F.arma[this.tipo[i]]) this.tropa[b]++; } poblacion(this); }

  /** `por`: quién fue, si todavía está · `bd`: de qué bando · `propio`: lo sacó su dueño: no cuenta como perdido y el evento lo dice · `seVa`: un edificio que se levanta y se va, sin derrumbe. */
  mata(i, por = -1, bd = por >= 0 ? this.bando[por] : -1, propio = false, seVa = false) {
    if (!this.vivo[i]) return; const b = this.bando[i], t = this.tipo[i], k = TIPOS[t]; if (this.oficio[i] === SUBIDO) this._salta(i); if (t === OBR) { olvida(this, i); this.fuera[i] = 0; } else if (F.pesca[t]) { sueltaPesca(this, i); this.fuera[i] = 0; }
    this.vivo[i] = 0; this.hp[i] = 0; this.ord[i] = NADA; this.marcha[i] = QUIETA; this.vel[i] = 0; this.estado[i] = 0; this.blanco[i] = -1; this._deja(i); this._vacia(i); this.muertos.push({ i, t: this.t + DESCANSO }); this._sucias = true;
    if (this.suben[i] && F.entran[t] && !F.lugar[t]) echa(this, i); if (this.conLey && this.pelo[i] >= 0) cayoDe(this, i);
    if (F.lugar[t]) { rompen(this, i); if (b < 2 && bd === 1 - b) this.eco[bd].roto += F.precio[t]; this.avisa({ q: 'muere', id: i, tipo: k, bando: b, x: this.x[i], z: this.z[i], giro: this.giro[i], por }); return; }   // un lugar del mapa no es de nadie: no se cuenta como perdido, y vacío no vale nada
    if (F.edif[t]) { cae(this, i); if (F.casa[t]) this._cayo = true; } else if (!propio) this.bajas[b]++; if (b < 2 && !propio) this.eco[b].perdidas[k] = (this.eco[b].perdidas[k] ?? 0) + 1; if (bd >= 0 && bd < 2 && bd !== b) this.eco[bd].roto += F.precio[t];
    const e = { q: 'muere', id: i, tipo: k, bando: b, x: this.x[i], z: this.z[i], giro: this.giro[i], por }; if (propio) e.propio = true; if (seVa) e.seVa = true; this.avisa(e); if (this.conLey && this._cae(i, por, bd, propio)) return;
    if (por >= 0 && this.vivo[por] && this.bando[por] !== b && !F.edif[this.tipo[por]]) {
      this.merito[por] += F.precio[t]; const g = this.merito[por] / F.precio[this.tipo[por]], de = this.ley[this.bando[por]].ventaja?.grado[this.tipo[por]] ?? GALON, v = g >= de.dos ? 2 : g >= de.uno ? 1 : 0;
      if (v > this.galon[por]) { this.galon[por] = v; this.avisa({ q: 'galon', id: por }); }
    }
  }
  /** Tira abajo un edificio propio, o levanta los cimientos: no cuenta como perdido, y el evento va con `propio`. `seVa`: no lo tiraron, se levantó solo; en la pantalla no se derrumba ni se avisa que cayó. */
  desarma(e, seVa = false) { this.mata(e, -1, -1, true, seVa); this._listas(); }
  levantado(e) { termina(this, e); }
  hechasEdi(b, k) { this.eco[b].hechas[k] = (this.eco[b].hechas[k] ?? 0) + 1; }
  /** Segundos que lleva levantarlo con un solo obrero. */
  durObra(e) { const k = TIPOS[this.tipo[e]]; return (this.conLey ? this.ley[this.bando[e]]?.cosa(this, this.bando[e], k, { e })?.t : 0) || EDI[k].t; }
  /** Un tanque pasó por encima de un soldado enemigo. */
  aplasta(i, j) { if (enTregua(this)) return false; this.mata(j, i); return true; }                  // `false`: en la tregua no se pisa a nadie, se lo empuja
  /** El Antitanque termina de volverse Antiaéreo: es el mismo, con el mismo número, así que sigue en su grupo y elegido. Queda con la misma parte de vida y el mismo galón. */
  _muda(i) {
    const t = T.aer, k = this.hp[i] / this.hpMax[i]; this.muda[i] = 0; this.merito[i] *= F.precio[t] / F.precio[this.tipo[i]]; this.tipo[i] = t; this.hpMax[i] = F.hp[t] * (this.ley[this.bando[i]]?.ventaja?.vida[t] ?? 1); this.hp[i] = this.hpMax[i] * k; this.cd[i] = 0.5; if (this.ord[i] !== ATACAR) this.blanco[i] = -1; this.tb[i] = 1; this.avisa({ q: 'muda', id: i, bando: this.bando[i] });
  }
  ponBlanco(i, e) { if (this.blanco[i] !== e) this.abx[i] = NaN; this.blanco[i] = e; if (e >= 0) this.genBlanco[i] = this.gen[e]; }

  /* ---------------------------------------------------------------- avisos */
  avisa(e) { if (this.eventos.length > 6000) this.eventos.splice(0, 3000); this.eventos.push(e); }
  /** «Nos atacan»: uno cada tanto, salvo que sea en otro lado. */
  alarma(bando, clase, x, z, mas) { if (bando > 1) return; const a = (this.avisos[bando][clase] ??= { t: -99, x: 0, z: 0 }), hace = this.t - a.t; if (hace < 6 || (hace < 25 && Cuentas.cuad(a.x - x) + Cuentas.cuad(a.z - z) < 90 * 90)) return; a.t = this.t; a.x = x; a.z = z; this.avisa({ q: 'aviso', bando, clase, x, z, ...mas }); }

  /* ---------------------------------------------------------------- órdenes */
  /** Devuelve true si alguien la tomó. Si no, `P.no` dice por qué, con las palabras de `puede`. */
  orden(bando, o) { this.no = this.conLey ? manda(this, bando, o, true, (q) => this._hace(bando, q), (q) => puede(this, bando, q)) : this._hace(bando, o); return !this.no; }
  _hace(bando, o) { return Object.hasOwn(HACE, o.q) ? HACE[o.q](this, bando, o) : this._tropa(bando, o) ? '' : 'nada'; }
  /** Sin cambiar nada: '' o por qué no. Con leyes, además, deja en `P.luego` que quedaría para después y por qué, y en `P.noEn` en cuántos segundos se va a poder. */
  puede(bando, o) { return this.conLey ? manda(this, bando, o, false, (q) => puede(this, bando, q), (q) => puede(this, bando, q)) : puede(this, bando, o); }
  /** `como`, sólo desde una ley: `rumbo`, para dónde quedan mirando al llegar · `filas`, en cuántas se para la gente de a pie · `callada`, sin el «llegaron». Va aparte de la orden, así nadie lo pide desde afuera. */
  _tropa(bando, { q, ids, x, z, blanco = -1, cola = false }, como = LISO) {
    const quien = [], visto = new Set(); for (const i of ids?.[Symbol.iterator] ? ids : []) if (this.vivo[i] && this.bando[i] === bando && !F.edif[this.tipo[i]] && this.oficio[i] !== SUBIDO && !visto.has(i) && !(q === 'atacar' && !F.arma[this.tipo[i]])) { visto.add(i); quien.push(i); } const tipo = Object.hasOwn(ORD, q) ? ORD[q] : 0; if (!quien.length || !tipo) return false; quien.sort((a, b) => a - b);
    if (this.anf && this.conLey && !this.cruza[bando] && (q === 'mover' || q === 'avanzar' || q === 'atacar')) { const A = quien.filter((i) => F.anfibio[this.tipo[i]]); if (A.length && A.length < quien.length) { const s = new Set(A), a = this._tropa(bando, { q, ids: A, x, z, blanco, cola }, como), c = this._tropa(bando, { q, ids: quien.filter((i) => !s.has(i)), x, z, blanco, cola }, como); return a || c; } }   // los que cruzan solos van por su lado: con el resto se quedaban en la orilla
    if (q === 'atacar' && this.vivo[blanco] && this.bando[blanco] === 2 && (!F.lugar[this.tipo[blanco]] || F.zanja[this.tipo[blanco]])) { const s = Math.sign(this.x[quien[0]] - this.x[blanco]) || 1; return this._tropa(bando, { q: 'avanzar', ids: quien, x: this.x[blanco] + s * (F.radio[this.tipo[blanco]] + 5), z: this.z[blanco], cola }, como); }   // un pueblo de nadie no se ataca: se va a tomarlo. A un lugar vacío sí se le puede tirar, para que no lo use el otro; a la trinchera, no: no se rompe
    // parar frena y olvida; de ahí en más es como estar sin orden: se defiende, y va si le pegan a uno de al lado. Plantarse es guardia
    if (q === 'parar' || q === 'guardia') { const o = this._grupo(tipo, quien.length); for (const i of quien) { this._entrega(i, o, this.x[i], this.z[i], cola && tipo !== PARAR); if (tipo === PARAR) { this._deja(i); this.ord[i] = NADA; } } return true; }
    if (q === 'dispersar') return this._dispersa(quien);
    if (q === 'atacar') {
      if (!(blanco >= 0) || !this.vivo[blanco] || this.bando[blanco] === bando || this.visto[blanco] <= 0) return false; if (F.zanja[this.tipo[blanco]] && F.lugar[this.tipo[blanco]]) return this._tropa(bando, { q: 'avanzar', ids: quien, x: this.x[blanco], z: this.z[blanco], cola }, como);
      // el que no le hace nada (un tanque a una nave, un torpedo a lo que está en tierra) no se queda abajo mirándola: va hasta ahí peleando con lo que se cruce. Y la artillería contra uno tapado, que no le puede tirar ni de lejos ni de cerca
      const u = this.tipo[blanco], ve = this.visto[blanco], nada = quien.filter((i) => !F.contra[this.tipo[i]][u] || (F.alMar[this.tipo[i]] && !alAlcance(this, blanco)) || F.min[this.tipo[i]] >= ve); if (nada.length) { this._tropa(bando, { q: 'avanzar', ids: nada, x: this.x[blanco], z: this.z[blanco], cola }, como); if (nada.length === quien.length) return true; const no = new Set(nada); quien.splice(0, quien.length, ...quien.filter((i) => !no.has(i))); }
      const o = this._grupo(ATACAR, quien.length); o.blanco = blanco; o.gen = this.gen[blanco]; o.x = this.x[blanco]; o.z = this.z[blanco]; o.edif = F.edif[this.tipo[blanco]] === 1; this._campos(o, quien, false);
      for (const i of quien) this._entrega(i, o, o.x, o.z, cola); return true;
    }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false; const o = this._grupo(tipo, quien.length), gira = como.rumbo !== undefined; o.x = x; o.z = z; if (como.callada) o.avisado = true;
    // de dónde salen: del último punto que ya tenían encargado, si es para sumar a la cola
    let cx = 0, cz = 0; for (const i of quien) { const p = cola ? this.pendientes[i][this.pendientes[i].length - 1] ?? (this.manda[i] && this.marcha[i] === VIAJA ? { x: this.lx[i], z: this.lz[i] } : null) : null; cx += p ? p.x : this.x[i]; cz += p ? p.z : this.z[i]; } cx /= quien.length; cz /= quien.length;
    const metas = this._campos(o, quien, quien.length >= 10); let dx = x - cx, dz = z - cz; const l = Math.sqrt(dx * dx + dz * dz); if (l > 1) { dx /= l; dz /= l; } else { dx = this.sen[quien[0]]; dz = this.cos[quien[0]]; } if (gira) { dx = Cuentas.sin(como.rumbo); dz = Cuentas.cos(como.rumbo); }
    const suyos = new Set(quien), parados = []; for (let j = 0; j < this.tope; j++) if (this.vivo[j] && !this.fuera[j] && !this.oficio[j] && !suyos.has(j) && this.bando[j] === bando) {
      const va = this.ord[j] === MOVER || this.ord[j] === AVANZAR, px = va ? this.lx[j] : this.hx[j], pz = va ? this.lz[j] : this.hz[j]; if (Cuentas.cuad(px - x) + Cuentas.cuad(pz - z) > 110 * 110) continue;   // donde está parado, o donde se va a parar
      const t = this.tipo[j], e = F.eje[t]; for (const s of e ? [e, -e] : [0]) parados.push({ x: px + (va ? dx : this.sen[j]) * s, z: pz + (va ? dz : this.cos[j]) * s, r: F.radio[t] });
    }
    const L = formar(this._red(bando, this._cruzaria(bando, quien)), this, quien, metas, dx, dz, parados, como.filas, (a, c) => resguarda(this, bando, a, c), this.mar); o.radio = L.radio; o.rumbo = gira ? como.rumbo : quien.length > 1 ? Cuentas.atan2(dx, dz) : 9; quien.forEach((i, k) => this._entrega(i, o, L.x[k], L.z[k], cola)); return true;
  }
  _grupo(tipo, n) { const o = { id: ++this.serie, tipo, x: 0, z: 0, blanco: -1, gen: 0, campo: [null, null], nuevos: [null, null], n, quedan: 0, llegaron: 0, avisado: false, radio: 0, rumbo: 9, vmin: 99, media: -1, suma: 0, cuenta: 0, tCampo: this.t }; this.grupos.push(o); return o; }
  /**
   * Celda de destino y campo por surco (`F.surco`: 0 a pie, 1 vehículo, 3 y 4 los barcos; lo que vuela no pide). Si el punto pedido es imposible, va al alcanzable más cercano.
   * `o.cruza`: la orden se hizo con la red que cruza el agua (el bando ya sabe, y no es para tirarle a algo que está en el agua: a eso se le tira desde la orilla). Las metas son `[pie, vehículo, aire, barcos]`.
   */
  _campos(o, quien, grande) {
    const b = this.bando[quien[0]], metas = [null, null, { x: o.x, z: o.z, zona: 0 }, null]; let lejos = 0; o.bando = b; o.cruza = this._cruzaria(b, quien) && !(o.tipo === ATACAR && enAgua(this, o.blanco)) ? 1 : 0;
    for (let s = 0, S = this.mar ? 5 : 2; s < S; s++) {
      if (s === 2) continue; const c = s > 2 ? s - 3 : s, N = s > 2 ? this.mar : this._red(b, o.cruza), cuenta = new Map(); for (const i of quien) if (F.surco[this.tipo[i]] === s) { const k = N.apoyo(c, this.x[i], this.z[i]); if (k >= 0) cuenta.set(N.zona[c][k], (cuenta.get(N.zona[c][k]) ?? 0) + 1); }
      if (!cuenta.size) continue; const zona = [...cuenta].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], otra = o.edif && s < 2 && this.mapa.agua && !o.cruza ? otraTierra(this, quien.find((i) => F.surco[this.tipo[i]] === s), o.blanco) : null, k = otra ? N.celdaDe(otra.x, otra.z) : o.edif && s < 2 ? N.celdaDe(o.x, o.z) : N.cercana(c, o.x, o.z, zona), adentro = N.celdaDe(o.x, o.z) === k, m = { x: adentro ? o.x : N.cx(k), z: adentro ? o.z : N.cz(k), zona, cl: c }; if (s < 2) metas[s] = m; else metas[3] = m;   // con barcos de los dos calados, la formación se arma donde entran los grandes
      if (o.campo[s]) N.suelta(o.campo[s]); o.campo[s] = N.toma(N.pide(c, k, grande ? 1 : 0)); if (!adentro) lejos = Math.max(lejos, Math.sqrt(Cuentas.cuad(m.x - o.x) + Cuentas.cuad(m.z - o.z)));
    }
    if (lejos > (o.tipo !== ATACAR ? 9 : this.mapa.agua ? 9 + Math.max(...quien.map((i) => F.ran[this.tipo[i]])) : Infinity)) { const e = { q: 'aviso', bando: b, clase: 'nohaypaso', x: o.x, z: o.z }; if (this.anf && !this.cruza[b] && this._cruzando(o.x, o.z)) e.astillero = true; this.avisa(e); } return metas;   // `astillero`: se llega cruzando, y este bando todavía no sabe
  }
  /** ¿A ese punto se llega cruzando el agua? */
  _cruzando(x, z) { const N = this.anf, k = N.apoyo(0, x, z); return k >= 0 && N.zona[0][k] === N.mayor[0]; }
  /** La red por la que anda `i`: la tierra de siempre; con el permiso de cruzar, la que además tiene el agua; un barco, la del mar. Y si su bando tiene por dónde le conviene ir, ésa misma con esas celdas más baratas. Su clase ahí es `F.cr[tipo]`. */
  red(i) { if (this.anf && F.red[this.tipo[i]] === BARCO) return this.mar; const b = this.bando[i]; return b > 1 ? this.nav : this.anf && F.anfibio[this.tipo[i]] ? this._red(b, 1) : this._red(b); }
  /** La de un bando. `cruza`: 0, la de tierra aunque ya sepa cruzar (para tirarle desde la orilla a lo que está en el agua). */
  _cruzaria(b, L) { return this.cruza[b] || (this.anf && F.anfibio[this.tipo[L[0]]]) ? 1 : 0; }   // ésos pueden cruzar el agua: el bando ya sabe, o ellos van solos (en un grupo van todos iguales: ver `_tropa`)
  _red(b, cruza = this.cruza[b]) { const C = this.can[b]; return C !== null && (C.moja !== null ? 1 : 0) === cruza ? C : cruza ? this.anf : this.nav; }
  /** Por esas celdas a los de `b` les conviene ir (`si`), o ya no: la orden de ir las toma sola si así llega antes. La primera vez arma la red de ese bando (`can`), que desde ahí se entera de todo lo que se cierra y se abre. Cuánto más rápido andan es otra cosa: eso es `apura` (propio/piso.js). */
  conviene(b, celdas, si = true) { if (!this.can[b]) { if (!si) return false; this.can[b] = this._copiaRed(b); } return this.can[b].conviene(celdas, si); }
  _copiaRed(b, barata = null) { const N = this._red(b), M = this.mapa, C = new Nav({ n: N.n, celda: N.celda, medio: N.medio, paso: N.paso, puesto: N.puesto, barata, bases: M.bases, pueblos: M.pueblos, campos: M.campos, moja: N.moja, ribera: N.ribera, flote: N.flote }); for (const e of this.edis[b]) if (F.porton[this.tipo[e]] && this.celdas[e]) C.cambia(this.celdas[e], false); return C; }
  /** Esas celdas se cierran o se vuelven a abrir, en todas las redes de tierra. Es la única puerta: el que ocupa celdas llama a ésta. `salvo`: un bando para el que siguen abiertas, el del portón; su red se arma la primera vez, y desde ahí sus caminos salen de ella. */
  cierra(celdas, si, salvo = -1) { if (salvo >= 0 && !this.can[salvo]) this.can[salvo] = this._copiaRed(salvo); this.nav.cambia(celdas, si); if (this.anf) this.anf.cambia(celdas, si); for (const b of [0, 1]) if (this.can[b] && b !== salvo) this.can[b].cambia(celdas, si); }
  /** ¿En esa celda se puede parar uno de tierra? En seco, la tierra grande de siempre. Con agua, cualquier tierra que no sea un bolsón: las islas también se pisan, y cómo se llega es otra pregunta. */
  pisa(c, k) { const N = this.nav, z = N.zona[c][k]; return z === N.mayor[c] || (this.anf !== null && z > 0 && N.tam[c][z] > 60); }
  _dispersa(quien) {
    let cx = 0, cz = 0; for (const i of quien) { cx += this.x[i] / quien.length; cz += this.z[i] / quien.length; } const o = this._grupo(MOVER, quien.length); o.avisado = true;
    for (const i of quien) {
      const c = F.clase[this.tipo[i]], N = this.red(i), nc = F.cr[this.tipo[i]], a0 = Cuentas.atan2(this.x[i] - cx, this.z[i] - cz) + this.azar.entre(-0.7, 0.7), r = this.azar.entre(5, 9) * (c ? 1.4 : 1); let x = this.x[i], z = this.z[i];
      for (let q = 0; q < 8; q++) { const a = a0 + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 0.7, nx = x + Cuentas.sin(a) * r, nz = z + Cuentas.cos(a) * r; if (Math.abs(nx) < N.borde && Math.abs(nz) < N.borde && (c === 2 || N.ve(nc, x, z, nx, nz, c ? 1.3 : 0.5))) { x = nx; z = nz; break; } }
      this._entrega(i, o, x, z, false);
    }
    return true;
  }
  _entrega(i, o, x, z, cola) {
    o.quedan++; if (cola && (this.ord[i] === MOVER || this.ord[i] === ATACAR || this.ord[i] === AVANZAR || this.oficio[i] === LEVANTAR || this.oficio[i] === PROPIA)) { this.pendientes[i].push({ o, x, z }); return; }
    this._vacia(i); this._deja(i); if (this.tipo[i] === OBR) { olvida(this, i); afirma(this, this.bando[i], i, x, z); } else if (F.pesca[this.tipo[i]]) { sueltaPesca(this, i); this.firme[i] = 1; } this._empieza(i, o, x, z);   // como el obrero: la orden de la persona se cumple aunque haya enemigo cerca, hasta que se despeje
  }
  /** Olvida lo que tenía en la cola. */
  _vacia(i) { for (const p of this.pendientes[i]) if (p.o) this._baja(p.o); this.pendientes[i].length = 0; }
  _empieza(i, o, x, z) {
    this.manda[i] = o; this.ord[i] = o.tipo; this.lx[i] = x; this.lz[i] = z; this.sucio[i] = this.nuevo[i] = 1; this.atasco[i] = 0; this.espera[i] = 0; this.cede[i] = 0; this.fant[i] = 0; this.abre[i] = 0; this.lado[i] = 0; this.enFila[i] = this.filaT[i] = this.sinRecord[i] = 0; this.record[i] = 1e9; this.esqgx[i] = 1e9; this.rumbo[i] = 9; this.restaA[i] = -1; this.qx[i] = this.x[i]; this.qz[i] = this.z[i]; this.tb[i] = Math.min(this.tb[i], 1 + (i & 1));
    this.resta[i] = Math.sqrt(Cuentas.cuad(x - this.x[i]) + Cuentas.cuad(z - this.z[i])); if (this.freno[i]) o.vmin = Math.min(o.vmin, (F.v[this.tipo[i]] * this.freno[i]) / this.corrida(i)); if (o.tipo === ATACAR) this.ponBlanco(i, o.blanco); else if (o.tipo === MOVER && !F.anda[this.tipo[i]]) this.blanco[i] = -1;
    if (o.tipo === GUARDIA || o.tipo === PARAR) { this.hx[i] = this.x[i]; this.hz[i] = this.z[i]; this.marcha[i] = QUIETA; }
  }
  _baja(o) { if (--o.quedan <= 0) for (let c = 0; c < o.campo.length; c++) { this.nav.suelta(o.campo[c]); this.nav.suelta(o.nuevos[c]); o.campo[c] = o.nuevos[c] = null; } }   // `suelta` es de cualquier red: sólo descuenta
  _deja(i) { const o = this.manda[i]; if (!o) return; this.manda[i] = null; this._baja(o); }
  /** Terminó lo que tenía que hacer: sigue con lo próximo de la cola, o se queda ahí. */
  termina(i, aMedias = false) {
    const o = this.manda[i], q = this.ord[i]; if (o?.entra >= 0 && entraAl(this, i, o)) return;
    if (q === MOVER || q === AVANZAR) { this.rumbo[i] = o.rumbo; if (!o.avisado && ++o.llegaron >= o.n * 0.8) { o.avisado = true; this.avisa({ q: 'aviso', bando: this.bando[i], clase: 'llega', x: o.x, z: o.z }); } }
    this._deja(i); this.ord[i] = NADA; if (this.pendientes[i].length && retoma(this, i)) return;
    if (q === MOVER) this.alerta[i] = 0; const suyo = !aMedias && (q === MOVER || q === AVANZAR); this.hx[i] = suyo ? this.lx[i] : this.x[i]; this.hz[i] = suyo ? this.lz[i] : this.z[i]; this.marcha[i] = QUIETA; this.gv[i] = 0; this.atasco[i] = 0;
  }
  campoDe(i) { return this.manda[i]?.campo[F.surco[this.tipo[i]]] ?? null; }
  /** El campo de flujo del obrero que va a lo suyo. Se pide recién cuando no puede ir derecho, y se comparte con los que van al mismo lugar. */
  flujoDe(i) { let f = this.flujo[i]; if (!f || f.meta !== this.metaF[i]) { const N = this.red(i); if (f) N.suelta(f); f = this.flujo[i] = N.toma(N.pide(F.cr[this.tipo[i]], this.metaF[i])); } return f; }
  sueltaFlujo(i) { if (this.flujo[i]) { this.nav.suelta(this.flujo[i]); this.flujo[i] = null; } }

  /** Una vez cada tanto: el paso de los que avanzan juntos, y rehacer el camino si el blanco se corrió. */
  _grupos() {
    const n = this.tope; for (const o of this.grupos) { o.suma = 0; o.cuenta = 0; o.vmin = 99; }
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.marcha[i] === VIAJA && this.freno[i]) { const o = this.manda[i]; o.suma += this.resta[i]; o.cuenta++; o.vmin = Math.min(o.vmin, (F.v[this.tipo[i]] * this.freno[i]) / this.corrida(i)); }
    for (const o of this.grupos) { o.media = o.cuenta ? o.suma / o.cuenta : -1; o.suma = o.cuenta = 0; }
    // sin contar a los que quedaron muy atrás: a esos no los espera nadie
    for (let i = 0; i < n; i++) if (this.vivo[i] && this.ord[i] === AVANZAR && this.marcha[i] === VIAJA && this.freno[i]) { const o = this.manda[i]; if (this.resta[i] < o.media + 30) { o.suma += this.resta[i]; o.cuenta++; } }
    let vivos = 0;
    for (const o of this.grupos) {
      if (o.cuenta) o.media = o.suma / o.cuenta; if (o.quedan <= 0) continue; this.grupos[vivos++] = o; if (o.tipo !== ATACAR || !this.vivo[o.blanco]) continue; const e = o.blanco, S = o.campo.length;
      for (let c = 0; c < S; c++) if (o.nuevos[c]?.listo) { this.nav.suelta(o.campo[c]); o.campo[c] = o.nuevos[c]; o.nuevos[c] = null; }
      if (this.t - o.tCampo > 1.5 && Cuentas.cuad(this.x[e] - o.x) + Cuentas.cuad(this.z[e] - o.z) > 81) { o.tCampo = this.t; o.x = this.x[e]; o.z = this.z[e]; for (let c = 0; c < S; c++) if (o.campo[c] && !o.nuevos[c]) { const N = c > 2 ? this.mar : this._red(o.bando, o.cruza), nc = c > 2 ? c - 3 : c, k0 = o.campo[c].meta, k = N.cercana(nc, o.x, o.z, N.zona[nc][k0]); if (k >= 0 && k !== k0) o.nuevos[c] = N.toma(N.pide(nc, k)); } }
    }
    this.grupos.length = vivos;
  }

  /* ---------------------------------------------------------------- el paso */
  /** La computadora de la partida: una clase `(P, bando, { nivel, manera, gesto })` con `bando` y `paso()`, que se llama una vez por paso. La pone nucleo/estratega.js con `Partida.Estratega = …` al final, y el que juega en modo base lo importa; mientras no haya, ese bando no hace nada. */
  static Estratega = null;
  /** Ese bando lo maneja la máquina: en la partida, `Partida.Estratega`; en el arenero, nucleo/ia.js. */
  computadora(bando, { nivel = 2, manera, gesto = 1, unica = 1 } = {}) { this.ias = this.ias.filter((c) => c.bando !== bando); const E = Partida.Estratega, c = this.modo !== 'base' ? new Computadora(this, bando, nivel) : E ? new E(this, bando, { nivel, manera, gesto, unica }) : { bando, nivel, paso() {} }; this.ias.push(c); return c; }
  paso() {
    const n = this.tope; this.n++; this.t = this.n * DT;
    for (let i = 0; i < n; i++) { if (this.giro[i] > PI) this.giro[i] -= TAU; else if (this.giro[i] < -PI) this.giro[i] += TAU; if (this.torre[i] > PI) this.torre[i] -= TAU; else if (this.torre[i] < -PI) this.torre[i] += TAU; }
    this.px.set(this.x); this.pz.set(this.z); this.pgiro.set(this.giro); this.ptorre.set(this.torre);
    for (const c of this.ias) c.paso(); const sobra = this.nav.avanza(CUPO); if (this.anf) this.mar.avanza(Math.max(CUPO_MAR, this.anf.avanza(Math.max(CUPO_MAR, sobra)))); for (const N of this.can) if (N) N.avanza(Math.max(CUPO_MAR, sobra)); if (this.n % 4 === 0) { if (this.conLey && this.arrancada) rehace(this); this._grupos(); cruzan(this); pasa(this); }
    if (this.anf) flotan(this);                                                // después de las leyes: lo de ir a flote se escribe encima de lo que ellas dejaron
    if (this.escondidos) esconde(this);
    pasaColas(this); this.cupoAtajo = 6; for (let i = 0; i < n; i++) if (this.muda[i] > 0 && this.vivo[i] && (this.muda[i] -= DT) <= 1e-4) this._muda(i); apunta(this);
    for (let i = 0, n = this.tope; i < n; i++) {
      if (!this.vivo[i]) continue; const obr = this.tipo[i] === OBR, bote = F.pesca[this.tipo[i]] === 1, suelta = this.freno[i] > 0; if (obr && suelta && this.oficio[i] !== SUBIDO && (this.n + i) % 20 === 0) revisaObrero(this, i); else if (bote && suelta && (this.n + i) % 20 === 0) revisaBote(this, i);
      if (this.fuera[i]) { if (this.oficio[i] === ADENTRO) adentro(this, i); else if (this.oficio[i] === GUARDADO) guardado(this, i); continue; }
      if (this.encima[i]) { this._monta(i); continue; }
      if (this.zafa[i]) zafa(this, i); else if (!suelta) { this.marcha[i] = QUIETA; this.gv[i] = 0; } else if (obr && (this.oficio[i] || this.susto[i] > this.t)) { trabaja(this, i); if (this.fuera[i]) continue; } else if (bote && (this.oficio[i] || this.susto[i] > this.t) && pesca(this, i)) { if (this.fuera[i]) continue; } else decide(this, i); const m = this.marcha[i];
      if (m === FAENA || m === VIAJA || m === 2 || m === 3) { const c = F.clase[this.tipo[i]], dx = this.wx[i] - this.x[i], dz = this.wz[i] - this.z[i], cerca = c ? 4 : 2; if (this.sucio[i] || (this.n + i) % 5 === 0 || (!this.directo[i] && dx * dx + dz * dz < cerca * cerca)) rumbea(this, i); }
      anda(this, i); if ((this.n + i) % 20 === 0 && m !== FAENA && !this.oficio[i] && suelta) revisa(this, i);
    }
    this.rej.arma(this); this._vuela = true; separa(this);
    for (let i = 0; i < n; i++) if (this.vivo[i] && !this.fuera[i]) {
      const a = (this.x[i] - this.px[i]) / DT, b = (this.z[i] - this.pz[i]) / DT, r = Math.sqrt(a * a + b * b), s = a * this.sen[i] + b * this.cos[i]; this.vel[i] = (this.marcha[i] === QUIETA && r < 0.7) || this.encima[i] ? 0 : F.clase[this.tipo[i]] === 1 ? s : r;
    }
    if (this.pasan) embisten(this); vuelan(this); if (this.caen.length) caen(this); this._vuela = false; if (this.bajan.length) this._bajan(); if (this._sucias) { this._sucias = false; this._listas(); } if (this.n % 20 === 0) segundo(this); if (this.seVan.length) this._seVan();
    if (this.modo === 'base') { if (this._cayo && this.arrancada) { this._cayo = false; miraFin(this); } } else if (!this.fin && this.vino[0] && this.vino[1] && (!this.cuantas[0] || !this.cuantas[1])) this.fin = { gana: this.cuantas[0] ? 0 : this.cuantas[1] ? 1 : -1 };   // -1: cayeron los dos en el mismo paso
  }

  /* ---------------------------------------------------------------- la base */
  /** Empieza la partida: un Centro, los obreros ya trabajando y la caja de cada uno, y los pueblos de nadie. */
  arranca({ caja = CAJA.suelta, obreros = OBREROS } = {}) {
    const M = this.mapa; for (const p of M.pueblos ?? []) this.pueblos.push(funda(this, 2, 'pueblo', p.x, p.z)); planta(this);
    if (this.conLey) for (const b of [0, 1]) this.propio[b] = this.ley[b].anota(this, b);   // antes de fundar nada: la primera pregunta (`cupo`) ya encuentra su cuaderno
    const con = { caja, obreros }; for (const vuelta of [0, 1]) for (const b of [0, 1]) this.ley[b].arranca(this, b, vuelta, con);   // primero lo quieto de los dos y después la gente de los dos: cada cosa que nace gasta un número del azar
    this.arrancada = true; this._listas(); return this;
  }
  /** `salvo`: un edificio que se hace de cuenta que no está, para poner algo en su lugar. */
  cabe(bando, tipo, x, z, salvo = -1) { return cabe(this, bando, tipo, x, z, salvo); }
  ajusta(tipo, x, z) { return ajusta(this, tipo, x, z); }
  /** `en`: nada, `{ e }` (el edificio donde se encarga, o el que está en obra) o `{ x, z }` (donde se quiere poner). */
  cuesta(bando, k, en) { return cuesta(this, bando, k, en); }
  tarda(bando, k, en) { return tarda(this, bando, k, en); }
  /** Metros de un punto a la pared de un edificio. */
  alBorde(e, x, z) { return alBorde(this, e, x, z); }
  /** El edificio que hay en un punto, o -1. */
  enPunto(x, z) { return enPunto(this, x, z); }
  /** Lo que vale la tropa de un bando a menos de `r` metros de un lugar; sin lugar, toda. */
  fuerza(bando, x, z, r) { return x === undefined ? valor(this, bando) : fuerza(this, bando, x, z, r); }
  /** El mejor campo de un recurso ('c', 'h', 'l' o null) para el que está en (x, z): con lugar, con dónde descargar y sin enemigos. Índice o -1. */
  mejorCampo(bando, x, z, k) { return elige(this, bando, x, z, k); }
  /* ---------------------------------------------------------------- lo que usan las leyes (CONTRATO.md, parte 2.3) */
  /** Todo lo que entra a una caja pasa por acá, menos lo que se devuelve. Devuelve lo que sumó. */
  entra(b, k, n) { if (b > 1) return 0; const S = this.eco[b]; S.r[k] += n; S.juntado[k] += n; return n; }
  /** Le saca hasta `n` a la caja de `de`, del recurso que más tenga, y nunca lo deja abajo de cero. Va a la de `a`; con -1, a ninguna. Devuelve lo que sacó. */
  cobra(de, a, n) { const r = this.eco[de].r; let k = 'c'; for (const q of REC) if (r[q] > r[k]) k = q; n = Math.min(n, r[k]); if (!(n > 0)) return 0; r[k] -= n; if (a === 0 || a === 1) this.entra(a, k, n); return n; }
  /** Cobra justo ese precio, o dice qué falta y no cobra nada. */
  paga(b, $) { const no = falta(this, b, $); if (!no) paga(this, b, $); return no; }
  /** Una unidad se va: no es una baja de nadie, ni llama a `cayo`. Los que llevaba bajan ahí. El que recorre una lista de ids y puede sacar a alguno, recorre una copia. */
  saca(i) { if (!this.vivo[i] || F.edif[this.tipo[i]]) return false; this.mata(i, -1, -1, true); this._listas(); return true; }
  /** Se mete en una máquina o en un edificio suyo, o en un pueblo de nadie: sale del campo y sigue ocupando su lugar de gente. Si ese pueblo cambia de mano, el núcleo baja a los que no son del que se lo queda. */
  sube(i, m) {
    if (!this.vivo[i] || !this.vivo[m] || i === m || F.edif[this.tipo[i]] || (this.bando[i] !== this.bando[m] && !(this.bando[m] === 2 && F.edif[this.tipo[m]])) || this.oficio[i] === SUBIDO || this.suben[i] || (this.fuera[m] && !F.edif[this.tipo[m]])) return false;
    this._vacia(i); this._deja(i); this.ord[i] = NADA; if (this.tipo[i] === OBR) olvida(this, i); this.oficio[i] = SUBIDO; this.tarea[i] = m; this.genTarea[i] = this.gen[m]; this.fuera[i] = 1; this.suben[m]++;
    this.blanco[i] = -1; this.v[i] = this.mx[i] = this.mz[i] = this.vel[i] = this.gv[i] = this.susto[i] = this.cede[i] = 0; this.zafa[i] = this.estado[i] = 0; this.marcha[i] = QUIETA; return true;
  }
  /** Baja en el lugar libre más cercano a ese punto, sin orden. `vida`: con cuánta queda; 0, la que tenía. Si se lo llama mientras caen los tiros de este paso, sale recién al final: la explosión que rompió el tanque no lo alcanza. En el agua, si su bando ya sabe cruzar, queda a flote. */
  apea(i, x, z, vida = 0) {
    if (!this.vivo[i] || this.oficio[i] !== SUBIDO) return false; if (this._vuela) { if (!this.bajan.some((q) => q.i === i)) this.bajan.push({ i, x, z, vida }); return true; }
    const N = this.nav, t = this.tipo[i], c = F.clase[t], agua = c < 2 && this.anf !== null && (this.cruza[this.bando[i]] === 1 || F.anfibio[t] === 1) && this.anf.moja[N.celdaDe(x, z)] === 1; let p = this._hueco(t, x, z, VACIA, agua); if (!p && c === 2) { const m = N.borde - F.radio[t]; p = { x: Math.max(-m, Math.min(m, x)), z: Math.max(-m, Math.min(m, z)) }; } if (!p) { const k = N.cercana(c, x, z, N.mayor[c]); p = { x: N.cx(k), z: N.cz(k) }; }
    this._salta(i); this.x[i] = this.px[i] = this.hx[i] = this.qx[i] = this.lx[i] = p.x; this.z[i] = this.pz[i] = this.hz[i] = this.qz[i] = this.lz[i] = p.z; this.marcha[i] = QUIETA; this.gv[i] = 0; if (vida > 0) this.hp[i] = Math.min(this.hpMax[i], vida); return true;
  }
  _salta(i) { const m = this.tarea[i], C = this.encima[i] ? this.trepan : this.suben; if (m >= 0 && this.gen[m] === this.genTarea[i] && C[m]) C[m]--; this.encima[i] = 0; this.oficio[i] = LIBRE; this.tarea[i] = -1; this.fuera[i] = 0; }
  _bajan() { const L = this.bajan; this.bajan = []; for (const { i, x, z, vida } of L) this.apea(i, x, z, vida); }
  /**
   * Se trepa arriba de una máquina, propia o ajena, y queda ahí a la vista: le pueden tirar, va con ella, no choca con nadie y no camina. Cada uno agarra un lugar (`P.fase[i]`). La máquina no le puede tirar al que tiene encima. Qué le hace eso a la máquina lo dice la ley (`P.trepan[m]`: cuántos tiene).
   * Baja con `apea(i, x, z)`, y solo si la máquina se rompe o se va. No a lo que vuela, a un barco, a lo que está a flote ni a un edificio.
   */
  trepa(i, m) {
    const u = this.tipo[m]; if (!this.vivo[i] || !this.vivo[m] || i === m || F.clase[this.tipo[i]] !== 0 || F.clase[u] !== 1 || F.edif[u] || F.red[u] === BARCO || this.fuera[m] || this.flota[m] || this.flota[i] || this.oficio[i] === SUBIDO) return false;
    const ya = this.arribaDe(m).map((j) => this.fase[j]); this._vacia(i); this._deja(i); this.ord[i] = NADA; if (this.tipo[i] === OBR) olvida(this, i); this.oficio[i] = SUBIDO; this.tarea[i] = m; this.genTarea[i] = this.gen[m]; this.encima[i] = 1; this.trepan[m]++; if (this.blanco[m] === i) this.ponBlanco(m, -1);
    let s = 0; while (ya.includes(s)) s++; this.fase[i] = s; this.blanco[i] = -1; this.v[i] = this.mx[i] = this.mz[i] = this.vel[i] = this.gv[i] = this.susto[i] = this.cede[i] = 0; this.zafa[i] = this.estado[i] = 0; this.marcha[i] = QUIETA; this._monta(i); return true;
  }
  /** El que está arriba va con la máquina: de a dos por fila, de adelante para atrás, mirando para afuera. */
  _monta(i) { const m = this.tarea[i]; if (!this.vivo[m] || this.gen[m] !== this.genTarea[i]) return; const s = this.fase[i], l = s & 1 ? 1 : -1, a = (((s >> 1) % 3) - 1) * 0.8 * (F.eje[this.tipo[m]] + 0.4), b = l * 0.6 * F.radio[this.tipo[m]], S = this.sen[m], C = this.cos[m]; this.x[i] = this.hx[i] = this.x[m] + S * a + C * b; this.z[i] = this.hz[i] = this.z[m] + C * a - S * b; this.giro[i] = this.torre[i] = this.giro[m] - l * 0.9; this.sen[i] = Cuentas.sin(this.giro[i]); this.cos[i] = Cuentas.cos(this.giro[i]); }
  /** Los que tiene encima, por número. */
  arribaDe(m) { const L = []; if (this.trepan[m]) for (let i = 0; i < this.tope; i++) if (this.vivo[i] && this.encima[i] && this.tarea[i] === m && this.genTarea[i] === this.gen[m]) L.push(i); return L; }
  /** Este efecto frena a una unidad (`k`, por cuánto se multiplica su paso), o la apura. Sólo desde el `paso` de una ley, y es como se frena al AJENO: dos frenos no se suman, manda el que más frena, contando el piso y la barricada. Lo de la gente propia puede seguir yendo derecho a `P.freno`. */
  frena(i, k) { if (k < this.lerdo[i]) this.lerdo[i] = k; }
  apura(i, k) { if (k > this.apuro[i]) this.apuro[i] = k; }
  /** Cuánto lo apura el canal, 1 si no va por uno: el que va con su grupo lleva el paso de los demás, y esto va aparte (`viaja`, marcha.js); si no, el que corre por ahí se queda esperando al que todavía no entró, y el canal no sirve de nada. Sólo para el bando que tiene canales. */
  corrida(i) { return this.can[this.bando[i]] ? this.apuro[i] : 1; }
  /** Algo tendido en el suelo, por celdas: frena, apura o tapa. Ver propio/piso.js. Devuelve el número de la pieza. */
  tiende(b, o) { return tiende(this, b, o); }
  destiende(id) { return destiende(this, id); }
  apagaPiso(id, no = true) { return apaga(this, id, no); }
  /** Los que lleva subidos adentro, por número. */
  abordo(m) { const L = []; if (this.suben[m]) for (let i = 0; i < this.tope; i++) if (this.vivo[i] && this.oficio[i] === SUBIDO && !this.encima[i] && this.tarea[i] === m && this.genTarea[i] === this.gen[m]) L.push(i); return L; }
  /** La que está parada gira hasta mirar para ese lado. */
  encara(i, a) { if (this.marcha[i] !== QUIETA) return false; this.rumbo[i] = a; return true; }
  /** Un obrero pasa a una faena de su ley (oficio 4), y se le guarda su lugar en el campo. `tarea`: lo que la ley quiera, de -1 a 32.767; si es el número de algo, `genTarea` dice si sigue siendo el mismo. `sigue`: es la continuación de la que tenía, no una orden nueva: no olvida lo que hay en la cola. */
  tomaFaena(i, tarea, x, z, sigue = false) {
    if (!this.vivo[i] || this.tipo[i] !== OBR || this.oficio[i] === SUBIDO) return false; if (!sigue) { libera(this, i); afirma(this, this.bando[i], i, x, z); }
    this.oficio[i] = PROPIA; this.fase[i] = 0; this.tarea[i] = tarea; this.genTarea[i] = tarea >= 0 && tarea < MAX ? this.gen[tarea] : 0; this.lx[i] = x; this.lz[i] = z; this.espera[i] = 0; this.atasco[i] = 0; this.marcha[i] = QUIETA; this.gv[i] = 0; return true;
  }
  /** A juntar a ese campo; si no se puede, al mejor de los iguales; si no hay, a cualquiera. */
  aJuntar(i, campo = -1) {
    if (!this.vivo[i] || this.tipo[i] !== OBR || this.oficio[i] === SUBIDO) return false; const b = this.bando[i], c = this.campos[campo], x = this.x[i], z = this.z[i]; let j = c && c.q > 0 && c.g < c.lug && c.baja[b] >= 0 ? campo : elige(this, b, x, z, c?.k ?? null, campo);
    if (j < 0) j = elige(this, b, x, z, null); if (j < 0) return false; libera(this, i); return asigna(this, i, j);
  }
  /** Deja libre su lugar en el campo, y dice cuál era, para `aJuntar` cuando vuelva. */
  sueltaPuesto(i) { const j = this.campoDe_[i]; sueltaCampo(this, i); if (this.oficio[i] === 1) { this.oficio[i] = LIBRE; this.fase[i] = 0; this.marcha[i] = QUIETA; this.gv[i] = 0; this.hx[i] = this.x[i]; this.hz[i] = this.z[i]; } return j; }
  /** Cuántos pueden trabajar en ese campo: es la única puerta para cambiar `c.lug`. Nunca menos de los que ya están. */
  ponLug(c, n) {
    n = Math.max(c.g, Math.min(200, Math.round(n))); if (n === c.lug) return; const Q = c.quien; for (let s = n; s < Q.length; s++) if (Q[s] >= 0) { let k = 0; while (Q[k] >= 0) k++; Q[k] = Q[s]; this.puesto[Q[s]] = k; }
    Q.length = Math.min(Q.length, n); while (Q.length < n) Q.push(-1); c.lug = n; c.lugar = [null, null];
  }
  /** Funda, cobra `$` (que se devuelve si se cancela) y manda a los obreros. No mira si se puede: para eso está `cabe`. Devuelve el id, o -1 si no hay más números, y no cobra. */
  levanta(b, k, x, z, ids, $, cola = false) { const e = funda(this, b, k, x, z, false); if (e < 0) return -1; paga(this, b, $); this.pago[e] = $; encarga(this, b, ids ?? [], e, cola); return e; }
  /** El pueblo cambia de mano. `b`: 0, 1 o 2, de nadie. */
  cambiaPueblo(p, b) { cambia(this, p, b); }
  pasaEtapa(b) { const S = this.eco[b]; if (S.et >= ETAPAS.length - 1) return false; S.et++; this.avisa({ q: 'etapa', bando: b, et: S.et }); return true; }
  /** Ese bando perdió, tenga lo que tenga en pie. Se resuelve al final del paso: si perdieron los dos, no gana nadie. */
  pierde(b) { this.perdio[b] = 1; this._cayo = true; }
  /** El mal momento de un bando: se les avisa a los dos. `hasta`: la hora; 0, hasta `quitaMal`. */
  ponMal(b, clave, hasta, x, z) { return ponMal(this, b, clave, hasta, x, z); }
  quitaMal(b, clave) { const L = this.mal[b], k = L.findIndex((m) => m.clave === clave); if (k < 0) return false; L.splice(k, 1); return true; }
  /** Un aviso de la ley de `de`: el texto lo pone la pantalla. `para`: 0, 1 o 2, los dos. */
  di(para, clave, de, x, z, mas) { for (const b of para > 1 ? [0, 1] : [para]) this.avisa({ q: 'aviso', bando: b, clase: 'propio', clave, de, x, z, ...mas }); }
  /** ¿Hay alguien de ese bando con arma y en el campo a menos de `r`? */
  armado(b, x, z, r) { const L = this.lista[b]; for (let a = 0; a < this.cuantas[b]; a++) { const i = L[a]; if (F.arma[this.tipo[i]] && !this.fuera[i] && !this.flota[i] && Cuentas.cuad(this.x[i] - x) + Cuentas.cuad(this.z[i] - z) < r * r) return true; } return false; }
  /** Lo que pesa un bando según su ley: como `fuerza`, y sin lugar suma lo que vale fuera de su tropa. */
  pesa(b, x, z, r) {
    if (!this.conLey) return this.fuerza(b, x, z, r); const L = this.lista[b], Y = this.ley[b], todo = x === undefined; let v = 0; for (let a = 0; a < this.cuantas[b]; a++) { const i = L[a]; if (F.red[this.tipo[i]] === BARCO) continue; if (todo || (!this.fuera[i] && !this.flota[i] && Cuentas.cuad(this.x[i] - x) + Cuentas.cuad(this.z[i] - z) < r * r)) v += Y.pesa(this, b, i); } return todo ? v + Y.pesa(this, b, -1) : v;   // como `fuerza`: ni los barcos, ni lo que va a flote
  }
  /** Una marca por celda, la misma lista para los dos. Bit 1: acá hay algo que no es un edificio y no se tapa. */
  pideSuelo() { return (this.suelo ??= new Uint8Array(this.mapa.n * this.mapa.n)); }
  /** Cayó algo: se enteran las dos leyes, y a los que llevaba y nadie bajó los baja el núcleo. Devuelve si la ley del que le pegó ya contó ese mérito a su manera. */
  _cae(i, por, bd, propio) {
    const t = this.tipo[i], x = this.x[i], z = this.z[i]; let ya = false; if (!propio && F.clase[t] === 1 && !F.edif[t] && (this.ley[0].restos || this.ley[1].restos)) this.restos.push({ tipo: TIPOS[t], x, z, vence: this.t + RESTOS, usado: 0 });
    if (!propio || F.edif[t]) for (const b of [0, 1]) if (this.ley[b].cayo(this, b, i, por, bd, bd) === true && b === bd) ya = true; if (this.suben[i]) for (const j of this.abordo(i)) this.apea(j, x, z); if (this.trepan[i]) for (const j of this.arribaDe(i)) this.apea(j, this.x[j], this.z[j]); return ya;
  }
  /** Los edificios que se van solos porque se les acabó el campo: al final del paso, no en el medio de lo que está haciendo un obrero. */
  _seVan() { const L = this.seVan; this.seVan = []; for (const { e, gen } of L) if (this.vivo[e] && this.gen[e] === gen) this.desarma(e, true); }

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
    const L = []; if (!this.vivo[i] || F.edif[this.tipo[i]]) return L; if (this.oficio[i] === LEVANTAR && this.vivo[this.tarea[i]]) L.push({ x: this.x[this.tarea[i]], z: this.z[this.tarea[i]] }); else if (this.oficio[i] === PROPIA) L.push({ x: this.lx[i], z: this.lz[i] }); const q = this.ord[i], c = F.clase[this.tipo[i]], nc = F.cr[this.tipo[i]], N = this.red(i), w = c === 1 ? 1.3 : 0.5, e = q === ATACAR ? this.manda[i].blanco : -1;
    if (q === MOVER || q === AVANZAR || (e >= 0 && this.vivo[e] && this.dBlanco[i] > F.ran[this.tipo[i]])) {
      const f = this.campoDe(i), gx = e >= 0 ? this.x[e] : this.lx[i], gz = e >= 0 ? this.z[e] : this.lz[i]; let x = this.x[i], z = this.z[i];
      for (let v = 0; c < 2 && f?.listo && v < 40 && !N.ve(nc, x, z, gx, gz, w); v++) {
        let k = N.apoyo(nc, x, z), b = -1; if (k < 0 || f.D[k] === LEJOS) break; for (let s = 0; s < 60; s++) { const q = N.baja(f, k); if (q === k) break; k = q; if (N.ve(nc, x, z, N.cx(k), N.cz(k), w)) b = k; else if (s > 2) break; else if (b < 0) b = k; }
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
    for (const L of this.vallas) for (const v of L) { mete(v + 11); pone(this.giro[v]); } for (let i = 0; i < this.tope; i++) if (this.vivo[i] && (this.muda[i] > 0 || this.tipo[i] === T.aer)) { mete(i + 13); pone(this.muda[i]); } laDeOcupa(this, mete, pone);
    if (this.conLey) {   // lo nuevo va atrás y sólo con leyes: la huella de una partida común es la de siempre
      for (const k of ['tipo', 'marca', 'lazo', 'mudo', 'parado', 'mudoA', 'paradoA', 'suben']) { const V = this[k]; for (let i = 0; i < this.tope; i++) mete(V[i] + 7); }
      for (const k of ['vence', 'freno', 'visto']) { const V = new Int32Array(this[k].buffer, 0, this.tope); for (let i = 0; i < this.tope; i++) if (this.vivo[i]) mete(V[i]); } for (let k = 0; k < this.nProy; k++) { pone(this.pOx[k]); pone(this.pOz[k]); }
      for (const L of this.edis) for (const e of L) for (const q of this.cola[e]) recorre(q.k, mete); for (const c of this.campos) { mete(c.huerta + 7); mete(c.lug); mete(c.gasta[0] * 2 + c.gasta[1]); pone(c.rinde); }
      for (const v of [this.restos, this.mal, this.propio[0], this.propio[1], this.suelo]) recorre(v, mete); if (this.nPiso) recorre(this.pisos, mete); laDelUnico(this, mete, recorre);
    }
    if (this.anf) {   // lo del agua, atrás de todo y sólo donde hay: en la Estepa la huella es la de siempre
      mete(this.cruza[0] * 2 + this.cruza[1]); for (const k of ['flota', 'bote', 'marDe', 'tipo']) { const V = this[k]; for (let i = 0; i < this.tope; i++) mete(V[i] + 7); } for (const c of this.mares) { pone(c.q); mete(c.g); }
    }
    if (this.escondidos) for (let i = 0; i < this.tope; i++) if (this.vivo[i]) { mete(this.oculto[i] + 17); pone(this.delata[i]); }
    return h >>> 0;
  }
}
