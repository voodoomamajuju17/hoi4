/**
 * Los efectos de la batalla: traduce los eventos del núcleo y el andar de las unidades a partículas. Siete dibujos en
 * total, siempre los mismos, y ninguna cuenta por partícula después de nacer (ver fx/capas.js). Lo de la base (obras, recursos, etapas, derrumbes) está en fx/base.js.
 *
 *   const fx = new Efectos(motor, P, unidades, mapa, { edificios, bando });      // los dos últimos, si hay: dónde está la boca de un edificio, y de quién son los «+24»
 *   for (const e of P.eventos) fx.evento(e);  fx.actualiza(dt, camara);  motor.cuadro();
 *
 * `camara.actualiza` va antes que `fx.actualiza`: el recorte de lo que no se ve usa la cámara ya puesta.
 */
import * as THREE from 'three';
import { TIPOS, F, PROYECTIL, BARCO } from '../nucleo/datos.js';
import { seLoVe } from '../nucleo/escondite.js';
import { ASOMA } from './barcos.js';
import { atlas, ruido, cifras, C } from './fx/texturas.js';
import { Humo, Fuego, Trazas, Estelas, Pedazos, Suelo, Numeros, MARCA, PISA } from './fx/capas.js';
import { deQuien } from './fx/bandos.js';
import { AMARILLO, az, BLANCA, BRASA, brilla, CHAPA, CHISPA, CLARO, HOLLIN, HUELLA, LLAMA, NARANJA, NEGRO, POLVAREDA, POLVO, POLVO2, QUEMADO, R, TIERRA } from './fx/paleta.js';
import { BASE } from './fx/base.js';
import { salpica } from './fx/salpica.js';
import { encerrado } from '../nucleo/ocupa.js';
import { FACCIONES } from '../facciones/index.js';
import { conSuyas, suCampo } from './suyas.js';
import { lineal } from './fx/colores.js';

/** Trazadoras: lima las propias, rojas las ajenas, igual que las barras. El claro y el oscuro también las separan, sin depender del tono. */
const TRAZA = { propio: [0.55, 1.25, 0.12], ajeno: [1.4, 0.13, 0.05], nadie: [1.3, 0.75, 0.2] };

/** Lo que cada tipo deja al andar y al romperse. ma: medio ancho; ml: medio largo; tam: tamaño de la explosión; boca: alto de tiro si nadie lo dice. */
const CUERPO = {
  fus: { alto: 1.2, boca: 1.4 }, at: { alto: 1.2, boca: 1.6 },
  exp: { veh: 1, ma: 1.15, ml: 2.2, alto: 1.3, boca: 2, tam: 0.78, huella: MARCA.rueda },
  tan: { veh: 1, ma: 1.75, ml: 3.2, alto: 1.5, boca: 2, tam: 1, huella: MARCA.oruga },
  art: { veh: 1, ma: 1.6, ml: 3, alto: 1.5, boca: 2.4, tam: 0.9, huella: MARCA.oruga },
  nav: { veh: 1, aire: 1, ma: 2, ml: 3, alto: 1, boca: 0, tam: 0.95 },
  obr: { alto: 1.2, boca: 1.4 },
  bes: { veh: 1, ma: 2.6, ml: 4.4, alto: 2.6, boca: 3.2, tam: 1.7, huella: MARCA.oruga },
};
CUERPO.aer = { alto: 1.2, boca: 2.2 }; /** Los barcos: no dejan huella ni polvo sino estela, y al romperse se van a pique (el casco que se hunde lo dibuja barcos.js). A ojo, por el cuerpo que tienen en el núcleo. */
CUERPO.pesq = { veh: 1, barco: 1, ma: 1.25, ml: 3.2, alto: 1.3, boca: 1.6, tam: 0.7 };
CUERPO.esc = { veh: 1, barco: 1, ma: 1.5, ml: 5, alto: 2, boca: 2.4, tam: 0.95 }; CUERPO.sub = { veh: 1, barco: 1, ma: 1.2, ml: 4.4, alto: 0.7, boca: 0.3, tam: 0.85 }; CUERPO.cru = { veh: 1, barco: 1, ma: 2.4, ml: 7.2, alto: 2.6, boca: 3.2, tam: 1.6 };
const ESPUMA = lineal(0xdfe8e6), ROCIO = lineal(0xb4c6c6);
/** La estela, a ojo mirando capturas: cada cuántos metros se deja un tramo, cuántos segundos dura, hasta cuántos anchos del que la deja se abre, y a qué velocidad (m/s) llega a ser la entera: el que maniobra despacio casi no deja. */
const ESTELA = { barco: { paso: 2, dura: 4.5, abre: 3.2, alfa: 0.6, v: 5 }, flota: { paso: 1, dura: 5.5, abre: 2.2, alfa: 0.5, v: 1 } };
CUERPO.bar = CUERPO.arp = CUERPO.tan; conSuyas(CUERPO, 'cuerpo', (c) => ({ ...c, huella: c.oruga ? MARCA.oruga : c.huella }));   // los de una sola facción: lo que diga cada una (suyas.js), y lo demás, prestado
/** Un edificio que tira y nadie sabe de dónde: un poco más arriba de la mitad. */
const MURO = { edif: 1, veh: 1, ml: 1.2, alto: 4, boca: 4.5 };
const ARMA = { fus: 'fusil', exp: 'ametralla', at: 'cohete', aer: 'cohete', anti: 'ametralla', nav: 'cohete', tan: 'canon', art: 'obus', bes: 'demole', centro: 'obus', deposito: 'ametralla', nido: 'ametralla', canon: 'canon', pueblo: 'canon', bunker: 'ametralla', esc: 'ametralla', sub: 'torpedo', cru: 'obus' }, POR_BALA = { cubierta: 'ametralla', torpedo: 'torpedo', bala: 'fusil', cohete: 'cohete', perforante: 'canon', explosivo: 'obus', naval: 'obus', antiaereo: 'ametralla', demoledor: 'demole' }; conSuyas(ARMA, 'tiro');
const RESTOS = 48;
/** Cuánto humo según la calidad. Lo que se pisa en la pantalla es lo que más cuesta en una placa floja: menos copos, apenas más chicos y más tapados. Trazas, fogonazos y bolas de fuego no se tocan: son lo que se juega. */
const HUMO = { baja: 0.5, media: 0.8, alta: 1 };

export class Efectos {
  constructor(motor, P, unidades, mapa, { edificios = null, bando = 0 } = {}) {
    this.edificios = edificios; this.bando = bando; this.ojo = edificios?.yo ?? 0; this.agenda = []; this.monton = []; this.lejos = 90; this.fuerte = 0;
    this.motor = motor; this.P = P; this.unidades = unidades; this.mapa = mapa; this.t = 0; this.carga = 0; this.tiros = 0; this.fino = 1;
    const U = this.U = { uT: { value: 0 }, uPx: { value: 0.001 }, uAspecto: { value: 1 }, uViento: { value: new THREE.Vector3(1.5, 0, 0.7) }, uAtlas: { value: atlas() }, uRuido: { value: ruido() }, uCifras: { value: cifras() }, uPantalla: { value: new THREE.Vector3(1, 1, 1) }, uSol: { value: new THREE.Vector3(0.5, 0.8, 0.3) }, uSolV: { value: new THREE.Vector3(0, 1, 0) }, uSolC: { value: new THREE.Color(0.8, 0.66, 0.5) }, uCieloC: { value: new THREE.Color(0.36, 0.36, 0.37) }, uBruma: { value: new THREE.Vector2(1e6, 2e6) }, uBrumaC: { value: new THREE.Vector3() } };
    const E = motor.escena, alto = (x, z) => mapa.alto(x, z);
    this.suelo = new Suelo(E, U, 640, 5120, alto); this.pedazos = new Pedazos(E, U, 768); this.humo = new Humo(E, U, 5120); this.estelas = new Estelas(E, U, 320); this.fuego = new Fuego(E, U, 2560); this.trazas = new Trazas(E, U, 1024); this.numeros = new Numeros(E, U, 48);
    this.capas = [this.suelo, this.pedazos, this.humo, this.estelas, this.fuego, this.trazas, this.numeros];
    const n = P?.vivo?.length ?? 1024;
    this.hx = new Float32Array(n).fill(NaN); this.hz = new Float32Array(n); this.ht = new Float32Array(n); this.largo = new Float32Array(n); this.junta = new Float32Array(n); this.dano = new Float32Array(n);
    // restos que humean: x, z, nace, dura, tamaño, próximo copo
    this.restos = new Float32Array(RESTOS * 6); this.ardia = new Uint8Array(RESTOS); this.iResto = 0;
    this.VP = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.golpe = this.temblor = 0; this._cuanto(); if (unidades) { unidades.alHundir = (x, z) => this.apaga(x, z); unidades.alCaer = (x, z) => this._estrella(x, z); }
    if (mapa.agua) salpica(this);                       // lo que pega en el mar salpica
  }
  _cuanto() { const q = (this.q = HUMO[this.motor.nivel] ?? 1); this.copoT = q < 0.6 ? 0.88 : 1; this.copoA = q < 0.6 ? 1.3 : 1; }
  /** El resto que estaba ahí se hundió: deja de humear. */
  apaga(x, z) { const r = this.restos; for (let o = 0; o < r.length; o += 6) if (Math.abs(r[o] - x) < 2 && Math.abs(r[o + 1] - z) < 2) r[o + 3] = 0; }

  /** Dentro del cuadro, con un margen (0,2 = un quinto de pantalla de más). */
  enCuadro(x, y, z, m = 0.15) {
    const e = this.VP.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w <= 0) return false;
    const l = w * (1 + m); return Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < l && Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < l;
  }
  _tipo(id) { return TIPOS[this.P?.tipo?.[id]] ?? 'fus'; }
  _color(bando) { return TRAZA[deQuien(bando, this.bando)]; }

  evento(e) {
    if (e.q === 'tiro') this._tiro(e);
    else if (e.q === 'muere') this._muere(e);
    else if (e.q === 'flota') this._orilla(e);
    else if (e.q === 'avista') this._asoma(e);
    else if (e.q === 'golpe' && e.arma === 'embiste') this._choca(e);
    else this._base(e);
  }

  /** Una embestida: chispas y polvo donde tocó, más cuanto más rápido venía. */
  _choca(e) {
    const g = this.mapa.alto(e.x, e.z), S = Math.min(1.6, 0.5 + e.v / 8), t = this.t; if (!this.enCuadro(e.x, g + 1, e.z, 0.2)) return; const P = this.P, edif = F.edif[P.tipo[e.a]], b = edif ? this._pared(e.a, e.x, e.z) : CUERPO[this._tipo(e.a)];
    this._seco(t, edif ? b.x : e.x, g + 1.1, edif ? b.z : e.z, P.sen[e.de], P.cos[e.de], g, b, S); this._terron(t, e.x, g, e.z, S); this.suelo.pon(0, MARCA.aro, t, e.x, e.z, 5 * S, 5 * S, R() * 6, 0.6, POLVO, 0.5);
  }

  /* ---------- disparos ---------- */
  _tiro(e) {
    this.tiros++;
    const tipo = this._tipo(e.de); if (suCampo(tipo, 'tiro') === 'propio') return;   // lo dibuja la vista de su facción
    const arma = ARMA[tipo] ?? POR_BALA[e.arma] ?? 'fusil', cu = CUERPO[tipo] ?? MURO, H = this.mapa, v = this.v, t = this.t;
    const g0 = H.alto(e.x0, e.z0), g1 = H.alto(e.x1, e.z1), ve0 = this.enCuadro(e.x0, g0 + 1, e.z0), ve1 = this.enCuadro(e.x1, g1 + 1, e.z1);
    if (!ve0 && !ve1) return;
    v.set(NaN, 0, 0); if (this.P && encerrado(this.P, e.de)) this.edificios?.ventana(this.P.tarea[e.de], e.de, e.x1, e.z1, v); else this.unidades?.boca?.(e.de, v);
    if (!(Math.abs(v.x - e.x0) + Math.abs(v.z - e.z0) < 14)) { const d = Math.hypot(e.x1 - e.x0, e.z1 - e.z0) || 1, l = cu.veh ? cu.ml * 1.25 : 0.7; v.set(e.x0 + (e.x1 - e.x0) / d * l, g0 + cu.boca, e.z0 + (e.z1 - e.z0) / d * l); }
    const x0 = v.x, y0 = v.y, z0 = v.z, ta = e.a >= 0 ? this._tipo(e.a) : null; let blanco = ta ? CUERPO[ta] : null, X1 = e.x1, Z1 = e.z1, y1 = (blanco?.aire ? this.unidades?.altura?.(e.a) ?? g1 + 13 : g1) + (blanco ? blanco.alto * 0.75 : 0.1);
    // a un edificio se le pega en la pared que mira al que tira, y lo que cae en arco le entra por el techo
    if (ta && F.edif[this.P.tipo[e.a]]) { const curvo = arma === 'obus' && tipo !== 'centro', b = (blanco = this._pared(e.a, curvo ? this.P.x[e.a] : x0, curvo ? this.P.z[e.a] : z0)); X1 = b.x; Z1 = b.z; y1 = g1 + Math.min(b.alto * (b.nx || b.nz ? az(0.2, 0.6) : 0.75), 9); }
    const dx = X1 - x0, dy = y1 - y0, dz = Z1 - z0, D = Math.hypot(dx, dy, dz) || 1, ux = dx / D, uy = dy / D, uz = dz / D, col = this._color(this.P?.bando?.[e.de] ?? 0);
    // el golpe se ve cuando entra el daño: el núcleo cuenta el vuelo de centro a centro
    const T = e.vuela > 0 ? Math.max(0.03, e.vuela) : Math.max(0.03, Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / (PROYECTIL[e.arma]?.v ?? 200));
    if (arma === 'torpedo') return this._torpedo(e, X1, Z1, blanco, T, ve0, ve1);
    this[arma](t, x0, y0, z0, X1, y1, Z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T, tipo === 'canon' ? 1.35 : tipo === 'fortin' ? 2.1 : 1);
  }

  /** Dos o tres trazas finas por ráfaga; una se va de largo y pica en la tierra. */
  fusil(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T) {
    const n = this.fino > 0.6 ? 3 : 2, t0 = t + R() * 0.05;
    for (let i = 0; i < n; i++) {
      const ti = t0 + i * 0.075, pasa = i === 1 && !blanco?.edif && R() < 0.7 ? az(1.5, 5) : 0, ax = x1 + ux * pasa + az(-0.55, 0.55), az1 = z1 + uz * pasa + az(-0.55, 0.55), ay = pasa ? this.mapa.alto(ax, az1) + 0.05 : y1 + az(-0.5, 0.4);
      const v = this.trazas.pon(ti, x0, y0, z0, ax, ay, az1, D / T, 5.5, 0.075, 1.25, col, 0.95);
      if (ve0) this.fuego.pon(ti, x0 + ux * 0.25, y0 + uy * 0.2, z0 + uz * 0.25, 0, 0, 0, 0.05, az(0.42, 0.6), 0.3, 0, 0, C.estrella, 0, 0, AMARILLO, 0.95);
      if (ve1 && R() < this.fino) this._pica(ti + v, ax, ay, az1, pasa ? null : blanco, 0.75);
    }
  }
  /** Trazas largas y gordas, en pares apurados. */
  ametralla(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T) {
    const n = this.fino > 0.7 ? 2 : 1, t0 = t + R() * 0.05;
    for (let i = 0; i < n; i++) {
      const ti = t0 + i * 0.11, pasa = !blanco?.edif && R() < 0.35 ? az(1, 6) : 0, ax = x1 + ux * pasa + az(-0.7, 0.7), az1 = z1 + uz * pasa + az(-0.7, 0.7), ay = pasa ? this.mapa.alto(ax, az1) + 0.05 : y1 + az(-0.5, 0.5);
      const v = this.trazas.pon(ti, x0, y0, z0, ax, ay, az1, D / T, 9, 0.13, 1.7, col, 1.25);
      if (ve0) this.fuego.pon(ti, x0, y0, z0, ux, uy, uz, 0.055, az(0.34, 0.46), 0.26, 0, 0, C.lengua, 2.4, 0.9, AMARILLO, 1);
      if (ve1 && R() < this.fino) this._pica(ti + v, ax, ay, az1, pasa ? null : blanco, 1.1);
    }
  }
  /** Bala que llega: chispa en la chapa, terrón y polvo en la tierra. */
  _pica(t, x, y, z, blanco, k) {
    if (blanco?.edif) return this._descascara(t, x, y, z, blanco, k);
    if (blanco?.veh) {
      this.fuego.pon(t, x, y, z, 0, 0, 0, 0.07, 0.5 * k, 0.2, 0, 0, C.estrella, 0, 0, CHISPA, 0.9);
      for (let i = 0; i < 2; i++) this.fuego.pon(t, x, y, z, az(-5, 5), az(2, 6), az(-5, 5), az(0.14, 0.3), 0.07, 0.03, 1, 14, C.chispa, 5, 0, CHISPA, 1);
    } else {
      const g = blanco ? y - blanco.alto * 0.7 : y;
      this.humo.pon(t, x, g + 0.2, z, az(-0.8, 0.8), az(1.4, 2.6), az(-0.8, 0.8), az(0.45, 0.8), 0.22 * k, 0.95 * k, 4, 0.2, C.polvo + (R() * 2 | 0), 0, POLVO, 0.5 * this.fino);
      if (k > 1) this.fuego.pon(t, x, g + 0.3, z, 0, 1, 0, 0.12, 0.3, 0.75, 0, 0, C.tierra, 0, 0, TIERRA, 0.5);
    }
  }

  /** Lanzamiento con chorro hacia atrás, estela que queda y golpe naranja. */
  cohete(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T) {
    const arco = D * 0.035, F = this.fuego, H = this.humo;
    if (ve0) {
      F.pon(t, x0, y0, z0, 0, 0, 0, 0.09, 1.2, 0.7, 0, 0, C.brillo, 0, 0, NARANJA, 1);
      F.pon(t, x0 - ux * 0.8, y0, z0 - uz * 0.8, -ux, 0.05, -uz, 0.1, 0.5, 0.75, 0, 0, C.lengua, 2.6, 0.9, LLAMA, 1);
      for (let i = 0; i < 4; i++) { const s = az(3, 11); H.pon(t + 0.02, x0 - ux, y0 - 0.3, z0 - uz, -ux * s + az(-1, 1), az(-0.4, 0.8), -uz * s + az(-1, 1), az(0.7, 1.3), 0.35, az(1.1, 1.7), 4, 0.35, C.humo + (R() * 4 | 0), 0, CLARO, 0.42 * this.fino); }
    }
    this.estelas.pon(t, x0, y0, z0, x1, y1, z1, T, arco, 0.16, 0.85, az(1.15, 1.6), CLARO, 0.72);
    const vx = (x1 - x0) / T, vy = (y1 - y0 + 4 * arco) / T, vz = (z1 - z0) / T, g = 8 * arco / (T * T);
    F.pon(t, x0, y0, z0, vx, vy, vz, T, 0.62, 0.62, 0, g, C.brillo, 0, 0, NARANJA, 1.3);
    F.pon(t, x0, y0, z0, vx, vy, vz, T, 0.17, 0.17, 0, g, C.lengua, 5, -0.9, AMARILLO, 1.2);
    if (ve1) this._golpe(t + T, x1, y1, z1, g1, blanco, 1);
  }
  /** Golpe naranja del cohete. */
  _golpe(t, x, y, z, g, blanco, S) {
    if (blanco?.edif) return this._rompe(t, x, y, z, blanco, S);
    const F = this.fuego, H = this.humo, chapa = blanco?.veh, y0 = chapa ? y : g + 0.4;
    F.pon(t, x, y0, z, 0, 0, 0, 0.16, 2.6 * S, 1.3 * S, 0, 0, C.brillo, 0, 0, NARANJA, 1.35);
    F.pon(t, x, y0, z, 0, 0, 0, 0.08, 1.9 * S, 1.2 * S, 0, 0, C.estrella, 0, 0, AMARILLO, 1);
    this.suelo.pon(0, MARCA.luz, t, x, z, 6.5 * S, 6.5 * S, 0, 0.3, NARANJA, 0.75);
    for (let i = 0; i < 5; i++) H.pon(t, x, y0, z, az(-3.4, 3.4), az(0.6, 4.2), az(-3.4, 3.4), az(0.55, 1.05), 0.45 * S, az(1.1, 1.6) * S, 4.5, 1.2, C.humo + (R() * 4 | 0), 1.45, HOLLIN, 0.85);
    for (let i = 0; i < 2; i++) H.pon(t + 0.12, x, y0 + 0.4, z, az(-0.6, 0.6), 1.4, az(-0.6, 0.6), az(1.4, 2.1), 0.7 * S, 1.9 * S, 2, 1.1, C.humo + (R() * 4 | 0), 0, HOLLIN, 0.5 * this.fino);
    for (let i = 0; i < 7; i++) F.pon(t, x, y0, z, az(-11, 11), az(3, 11), az(-11, 11), az(0.22, 0.5), 0.1, 0.04, 1.5, 16, C.chispa, 6, 0, CHISPA, 1.1);
    if (!chapa) { this._terron(t, x, g, z, 0.8 * S); this.suelo.pon(0, MARCA.quemadura, t, x, z, 1.5 * S, 1.5 * S, R() * 6, 70, QUEMADO, 0.7); }
  }

  /** Fogonazo grande, polvo que se levanta bajo el caño, bala que se ve pasar y golpe seco. */
  canon(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T, S = 1) {
    const V = D / T; if (ve0) this._fogonazo(t, x0, y0, z0, ux, uy, uz, S);
    this.trazas.pon(t, x0, y0, z0, x1, y1, z1, V, 8 * S, 0.24 * S, 2.2, col, 1.5); this.estelas.pon(t, x0, y0, z0, x1, y1, z1, D / V, 0, 0.1, 0.42 * S, 0.5, CLARO, 0.4);
    if (ve1) this._seco(t + D / V, x1, y1, z1, ux, uz, g1, blanco, S);
  }
  /** La boca de un cañón: llamarada para adelante y a los costados, humo claro y el polvo que levanta en el piso. */
  _fogonazo(t, x0, y0, z0, ux, uy, uz, S) {
    const F = this.fuego, H = this.humo;
    F.pon(t, x0 - ux * 0.3, y0, z0 - uz * 0.3, ux, uy, uz, 0.1, 0.95 * S, 1.25 * S, 0, 0, C.lengua, 2.5, 0.92, LLAMA, 1.4);
    F.pon(t, x0, y0, z0, -uz, 0, ux, 0.075, 0.4 * S, 0.55 * S, 0, 0, C.lengua, 2.6, 0.92, NARANJA, 1); F.pon(t, x0, y0, z0, uz, 0, -ux, 0.075, 0.4 * S, 0.55 * S, 0, 0, C.lengua, 2.6, 0.92, NARANJA, 1);
    F.pon(t, x0 + ux * 0.6, y0, z0 + uz * 0.6, 0, 0, 0, 0.13, 2.5 * S, 1.5 * S, 0, 0, C.brillo, 0, 0, AMARILLO, 1.25);
    const gx = x0 + ux * 1.2, gz = z0 + uz * 1.2, g0 = this.mapa.alto(gx, gz); this.suelo.pon(0, MARCA.luz, t, gx, gz, 6.5 * S, 6.5 * S, 0, 0.16, AMARILLO, 0.7);
    for (let i = 0; i < 4; i++) { const s = 5 + i * 5; H.pon(t + 0.02, x0 + ux * 0.4, y0, z0 + uz * 0.4, ux * s + az(-0.8, 0.8), uy * s + az(0, 0.7), uz * s + az(-0.8, 0.8), az(0.8, 1.35), 0.5 * S, az(1.3, 1.9) * S, 5, 0.4, C.humo + (R() * 4 | 0), i < 2 ? 0.7 : 0, CLARO, 0.5); }
    if (y0 - g0 < 6) for (let i = 0; i < 6; i++) { const l = (i % 2 ? 1 : -1) * az(4, 8), s = az(1, 6); H.pon(t + 0.03, gx, g0 + 0.3, gz, -uz * l + ux * s, az(0.2, 0.9), ux * l + uz * s, az(0.9, 1.5), 0.6 * S, az(1.7, 2.4) * S, 4, 0.25, C.polvo + (R() * 2 | 0), 0, POLVO, 0.4 * this.fino); }
  }
  /** Golpe seco del cañón: blanco y corto en la chapa; columna de tierra en el suelo. */
  _seco(t, x, y, z, ux, uz, g, blanco, S = 1) {
    const F = this.fuego, H = this.humo; if (blanco?.edif) return this._rompe(t, x, y, z, blanco, 0.95 * S);
    if (blanco?.veh) {
      const px = x - ux * blanco.ma, pz = z - uz * blanco.ma;
      F.pon(t, px, y, pz, 0, 0, 0, 0.09, 1.7, 0.8, 0, 0, C.estrella, 0, 0, BLANCA, 1.3); F.pon(t, px, y, pz, 0, 0, 0, 0.12, 1.9, 1, 0, 0, C.brillo, 0, 0, AMARILLO, 1);
      for (let i = 0; i < 11; i++) F.pon(t, px, y, pz, -ux * az(0, 11) + az(-9, 9), az(2, 11), -uz * az(0, 11) + az(-9, 9), az(0.2, 0.45), 0.1, 0.04, 1.5, 16, C.chispa, 7, 0, CHISPA, 1.2);
      for (let i = 0; i < 3; i++) H.pon(t, px, y, pz, -ux * az(1, 4) + az(-1.5, 1.5), az(0.6, 2), -uz * az(1, 4) + az(-1.5, 1.5), az(0.7, 1.3), 0.35, az(1, 1.5), 4, 0.8, C.humo + (R() * 4 | 0), i ? 0 : 0.9, HOLLIN, 0.65);
      if (R() < 0.6) this.pedazos.pon(t, px, y, pz, az(-5, 5), az(4, 8), az(-5, 5), 0.9, az(0.16, 0.3), az(4, 7), 0.6, CHAPA);
    } else { this._terron(t, x, g, z, 1.15 * S); F.pon(t, x, g + 0.4, z, 0, 0, 0, 0.09, 1.6, 0.8, 0, 0, C.brillo, 0, 0, AMARILLO, 1); this.suelo.pon(0, MARCA.quemadura, t, x, z, 1.7, 1.7, R() * 6, 80, QUEMADO, 0.75); }
  }
  /** Columna de tierra con cascotes. */
  _terron(t, x, g, z, S) {
    const H = this.humo;
    this.fuego.pon(t, x, g + 0.6 * S, z, 0, 1.5, 0, 0.2, 0.8 * S, 2 * S, 0, 0, C.tierra, 0, 0, TIERRA, 0.9);
    for (let i = 0; i < 4; i++) H.pon(t, x, g + 0.2, z, az(-1.6, 1.6), az(3.5, 8) * S, az(-1.6, 1.6), az(0.7, 1.2), 0.4 * S, az(1, 1.5) * S, 3.2, -0.6, C.polvo + (R() * 2 | 0), 0, TIERRA, 0.85);
    for (let i = 0; i < 4; i++) { const a = R() * 6.283; H.pon(t, x, g + 0.3, z, Math.cos(a) * 5 * S, 0.5, Math.sin(a) * 5 * S, az(0.9, 1.5), 0.5 * S, 1.8 * S, 4, 0.25, C.polvo + (R() * 2 | 0), 0, POLVO, 0.42 * this.fino); }
    for (let i = 0; i < 5; i++) this._vuela(t, x, g + 0.2, z, 5 * S, 9 * S, az(0.12, 0.28), 0, TIERRA, 2.5);
  }
  /** Un pedazo al azar; calcula cuándo toca el suelo. Devuelve los segundos de vuelo. */
  _vuela(t, x, y, z, lado, arriba, tam, calor, col, vida) {
    tam *= 0.62; vida = Math.min(vida, 5);
    const a = R() * 6.283, s = lado * Math.sqrt(R()), vx = Math.cos(a) * s, vz = Math.sin(a) * s, vy = arriba * az(0.5, 1), aire = vy / 7, gy = this.mapa.alto(x + vx * aire, z + vz * aire) + tam * 0.25;
    const cae = (vy + Math.sqrt(Math.max(0, vy * vy + 28 * (y - gy)))) / 14; this.pedazos.pon(t, x, y, z, vx, vy, vz, cae, tam, cae + vida, calor, col);
    this.px = x + vx * cae; this.pz = z + vz * cae; this.py = gy; this.arco = 14 * cae * cae / 8; return cae;
  }

  /** Tiro curvo de artillería: la boca apunta para arriba, el proyectil hace su arco a la vista y donde cae abre la tierra. El Centro tira igual, más tendido. */
  obus(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T) {
    const F = this.fuego, h = Math.min(D * 0.28, 30), y2 = blanco?.edif ? y1 : g1, px = (x1 - x0) / T, py = (y2 - y0 + 4 * h) / T, pz = (z1 - z0) / T, L = Math.hypot(px, py, pz) || 1, g = 8 * h / (T * T);
    if (ve0) this._fogonazo(t, x0, y0, z0, px / L, py / L, pz / L, 1.1);
    this.estelas.pon(t, x0, y0, z0, x1, y2, z1, T, h, 0.16, 0.75, 0.9, CLARO, 0.55); F.pon(t, x0, y0, z0, px, py, pz, T, 0.75, 0.75, 0, g, C.brillo, 0, 0, col, 1.25); F.pon(t, x0, y0, z0, px, py, pz, T, 0.26, 0.26, 0, g, C.lengua, 3, -0.5, AMARILLO, 1.3);
    if (!ve1) return; const b = t + T; if (blanco?.edif) { this._rompe(b, x1, y2, z1, blanco, 1.35); return; }
    this._golpe(b, x1, g1 + 0.4, z1, g1, null, 1.5); this._terron(b, x1, g1, z1, 1.5); this.suelo.pon(0, MARCA.aro, b, x1, z1, 8, 8, R() * 6, 0.8, POLVO, 0.55);
  }
  /** La bestia tira dos caños a la vez, y lo que llega revienta: más grande que un tanque en todo. */
  demole(t, x0, y0, z0, x1, y1, z1, ux, uy, uz, D, col, blanco, g1, ve0, ve1, T) {
    const V = D / T; if (ve0) { this._fogonazo(t, x0, y0, z0, ux, uy, uz, 1.7); const gx = x0 - ux * 3, gz = z0 - uz * 3; this.suelo.pon(0, MARCA.aro, t, gx, gz, 8, 8, R() * 6, 0.7, POLVO, 0.5); }
    for (const l of [0.32, -0.32]) { this.trazas.pon(t, x0 - uz * l, y0, z0 + ux * l, x1 - uz * l, y1, z1 + ux * l, V, 11, 0.34, 2.4, col, 1.6); } this.estelas.pon(t, x0, y0, z0, x1, y1, z1, T, 0, 0.18, 0.75, 0.8, CLARO, 0.5);
    if (!ve1) return; const b = t + T; this._golpe(b, x1, y1, z1, g1, blanco, 1.45); if (blanco?.edif) return; if (blanco?.veh) this._seco(b, x1, y1, z1, ux, uz, g1, blanco); else this._terron(b, x1, g1, z1, 1.35); this.suelo.pon(0, MARCA.aro, b, x1, z1, 7, 7, R() * 6, 0.7, POLVO, 0.5);
  }

  /* ---------- muertes ---------- */
  /** El torpedo va por el agua (el bicho lo dibuja barcos.js): un resoplido en la proa del que lo tira, un hilo de espuma que se queda un rato marcando por dónde vino, y el chorro cuando pega. Al que no vio quién tiró, sólo se le muestra el final. */
  _torpedo(e, x1, z1, blanco, T, ve0, ve1) {
    const t = this.t, q = this.unidades?.barcos?.torpedo?.({ ...e, x1, z1 }, T), x0 = q?.x0 ?? e.x0, z0 = q?.z0 ?? e.z0, ve = q?.ve ?? true, g = this.mapa.agua?.nivel ?? this.mapa.alto(x1, z1), D = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / D, uz = (z1 - z0) / D, giro = Math.atan2(ux, uz), paso = 1.6;
    if (ve && ve0) { this.suelo.pon(0, MARCA.aro, t, x0, z0, 2, 2, R() * 6, 1.3, ESPUMA, 0.7); for (let i = 0; i < 4; i++) this.humo.pon(t, x0 + az(-0.4, 0.4), g + 0.1, z0 + az(-0.4, 0.4), ux * 2 + az(-0.8, 0.8), az(0.6, 1.5), uz * 2 + az(-0.8, 0.8), az(0.4, 0.8), 0.25, az(0.6, 0.9), 3, -2, C.polvo + (R() * 2 | 0), 0, ROCIO, 0.6); }
    for (let d = ve ? 0 : Math.max(0, D - ASOMA); d < D; d += paso) {
      const k = t + (d / D) * T, x = x0 + ux * (d + paso / 2), z = z0 + uz * (d + paso / 2); this.suelo.pon(1, MARCA.estela, k, x, z, 0.8, (paso / 2) * PISA, giro, 2.6, ESPUMA, 0.75);
      if (R() < 0.7 * this.fino && (ve0 || ve1)) this.humo.pon(k, x + az(-0.2, 0.2), g + 0.05, z + az(-0.2, 0.2), az(-0.3, 0.3), az(0.3, 0.7), az(-0.3, 0.3), az(0.4, 0.7), 0.12, az(0.3, 0.5), 3, -1.5, C.polvo + (R() * 2 | 0), 0, ESPUMA, 0.45);   // burbujas
    }
    if (!ve1) return; const b = t + T, y = this.mapa.alto(x1, z1); this._golpe(b, x1, y + 0.5, z1, y, blanco?.edif ? blanco : null, 1.35); this._terron(b + 0.03, x1 - ux * 0.8, y, z1 - uz * 0.8, 1.9); this.suelo.pon(0, MARCA.aro, b, x1, z1, 7, 7, R() * 6, 1.8, ESPUMA, 0.7);
  }
  /** El que estaba escondido queda a la vista, o se vuelve a hundir: el agua que se abre y se cierra. */
  _asoma(e) {
    const P = this.P, i = e.id; if (!P.vivo[i] || F.red[P.tipo[i]] !== BARCO || (!e.si && !seLoVe(P, this.ojo, i))) return; const x = P.x[i], z = P.z[i], g = this.mapa.agua?.nivel ?? 0, t = this.t; if (!this.enCuadro(x, g, z, 0.2)) return; const s = Math.sin(P.giro[i]), c = Math.cos(P.giro[i]);
    this.suelo.pon(0, MARCA.aro, t, x, z, 5, 5, R() * 6, 1.8, ESPUMA, 0.8); if (e.si) this.suelo.pon(0, MARCA.aro, t + 0.3, x, z, 7, 7, R() * 6, 2.2, ESPUMA, 0.45);
    for (let n = 0; n < 9; n++) { const l = az(-4, 4), m = az(-0.9, 0.9); this.humo.pon(t + R() * 0.3, x + s * l + c * m, g + 0.1, z + c * l - s * m, az(-0.8, 0.8), az(1, 2.4) * (e.si ? 1 : 0.5), az(-0.8, 0.8), az(0.5, 0.9), 0.25, az(0.7, 1.1), 3, -3, C.polvo + (R() * 2 | 0), 0, ESPUMA, 0.6); }
  }
  _muere(e) {
    const edif = F.edif[this._indice(e.tipo)]; if (e.seVa || (e.propio && !edif)) { this.hx[e.id] = NaN; return; } if (edif) { this.hx[e.id] = NaN; return this._derrumbe(e); }   // la sacó su dueño: ni explota, ni deja cuerpo, ni se derrumba
    const tipo = TIPOS[e.tipo] ?? e.tipo, cu = CUERPO[tipo] ?? CUERPO.fus, g = this.mapa.alto(e.x, e.z), ve = this.enCuadro(e.x, g + 1, e.z, 0.35); this.hx[e.id] = NaN;
    const mar = !cu.aire && !!this.mapa.agua && this.mapa.agua.nivel - this.mapa.agua.fondo(e.x, e.z) > 0.3;   // cayó cruzando, o era un barco: ni quemado ni resto que humee; un chapuzón, y al fondo
    if (!cu.veh) {
      if (!ve) return; if (mar) this.suelo.pon(0, MARCA.aro, this.t + 0.2, e.x, e.z, 2.2, 2.2, R() * 6, 1.5, ESPUMA, 0.6);
      for (let i = 0; i < 3; i++) this.humo.pon(this.t + 0.15, e.x + az(-0.4, 0.4), g + 0.25, e.z + az(-0.4, 0.4), az(-1.6, 1.6), az(0.3, 0.9), az(-1.6, 1.6), az(0.6, 1), 0.35, az(0.9, 1.3), 4, 0.2, C.polvo + (R() * 2 | 0), 0, POLVO, 0.42);
      if (FACCIONES[this.P?.bandos?.[e.bando]?.fac]?.automata) for (let i = 0; i < 5; i++) this.fuego.pon(this.t, e.x, g + 1, e.z, az(-5, 5), az(3, 7), az(-5, 5), az(0.2, 0.45), 0.08, 0.03, 1, 14, C.chispa, 5, 0, CHISPA, 1);   // los autómatas chispean
      return;
    }
    // la nave revienta arriba y cae: el piso se quema y humea recién cuando lo toca (`_estrella`)
    if (!cu.aire) this.suelo.pon(0, MARCA.quemadura, this.t, e.x, e.z, 4.6 * cu.tam, 4.6 * cu.tam, R() * 6, 150, QUEMADO, 0.88);
    if (!mar) this._resto(e.x, e.z, az(23, 28), cu.tam, ve, cu.aire ? 4 : 0.5); if (!ve) return; if (mar) { this._terron(this.t + 0.12, e.x, g, e.z, 1.5 * cu.tam); this.suelo.pon(0, MARCA.aro, this.t + 1.1, e.x, e.z, 7 * cu.tam, 7 * cu.tam, R() * 6, 2.6, ESPUMA, 0.5); }
    if (cu.aire) this._revienta(this.t, e.x, (this.unidades?.altura?.(e.id) ?? g + 12) - 1, e.z, 0.6, true); else this._revienta(this.t, e.x, g, e.z, cu.tam);
  }
  /** Algo que va a quedar humeando un rato. */
  _resto(x, z, dura, tam, ve, espera = 0.5) { const o = this.iResto * 6, r = this.restos; this.ardia[this.iResto] = ve ? 1 : 0; this.iResto = (this.iResto + 1) % RESTOS; r[o] = x; r[o + 1] = z; r[o + 2] = this.t; r[o + 3] = dura; r[o + 4] = tam; r[o + 5] = this.t + espera; }
  /** Una nave que llegó al suelo: ahí es la explosión de verdad. El resto que humea se muda con ella. */
  _estrella(x, z) {
    const g = this.mapa.alto(x, z), r = this.restos; let m = -1, md = 900; for (let o = 0; o < r.length; o += 6) { const d = (r[o] - x) ** 2 + (r[o + 1] - z) ** 2; if (d < md && this.t - r[o + 2] < 4) { md = d; m = o; } } if (m >= 0) { r[m] = x; r[m + 1] = z; r[m + 5] = this.t + 0.4; }
    this.suelo.pon(0, MARCA.quemadura, this.t, x, z, 4.4, 4.4, R() * 6, 150, QUEMADO, 0.88); if (this.enCuadro(x, g + 1, z, 0.35)) this._revienta(this.t, x, g, z, 0.95);
  }
  /** Vehículo que explota: bola de fuego que se vuelve humo negro, segunda detonación, aro de polvo y chapas con estela. */
  _revienta(t, x, g, z, S, aire = false) {
    const F = this.fuego, H = this.humo, y = g + 1.4 * S;
    F.pon(t, x, y, z, 0, 0, 0, 0.2, 9.5 * S, 5 * S, 0, 0, C.brillo, 0, 0, NARANJA, 1.35); F.pon(t, x, y, z, 0, 0, 0, 0.1, 6 * S, 4 * S, 0, 0, C.estrella, 0, 0, AMARILLO, 1.2);
    this.suelo.pon(0, MARCA.luz, t, x, z, 17 * S, 17 * S, 0, 0.6, NARANJA, 0.75); if (!aire) this.suelo.pon(0, MARCA.aro, t, x, z, 11.5 * S, 11.5 * S, R() * 6, 0.9, POLVO, 0.6);
    for (let i = 0; i < 12; i++) { const a = R() * 6.283, s = az(2.5, 10) * S; H.pon(t, x, y, z, Math.cos(a) * s, az(1, 11) * S, Math.sin(a) * s, az(1.1, 1.9), 1.2 * S, az(2.6, 3.8) * S, 3.3, 1.8, C.humo + (R() * 4 | 0), az(1.5, 2), NEGRO, 0.96); }
    const t2 = t + az(0.16, 0.32), bx = x + az(-1.6, 1.6), bz = z + az(-1.6, 1.6); F.pon(t2, bx, y, bz, 0, 0, 0, 0.15, 6 * S, 3.2 * S, 0, 0, C.brillo, 0, 0, NARANJA, 1.15);
    for (let i = 0; i < 5; i++) H.pon(t2, bx, y, bz, az(-4, 4), az(6, 13) * S, az(-4, 4), az(1.1, 1.8), 0.9 * S, az(2.2, 3.2) * S, 3, 2, C.humo + (R() * 4 | 0), 1.7, NEGRO, 0.96);
    for (let i = 0; i < 8; i++) H.pon(t + 0.15 + i * 0.13, x + az(-1.3, 1.3), y + 0.8, z + az(-1.3, 1.3), az(-0.8, 0.8), az(1.5, 3.5), az(-0.8, 0.8), az(2, 3), 1.2 * S, az(2.4, 3.4) * S, 1.6, az(2.4, 3.4), C.humo + (R() * 4 | 0), 0.3, NEGRO, 0.62);
    if (!aire) for (let i = 0; i < 10; i++) { const a = i * 0.628 + R() * 0.5; H.pon(t, x + Math.cos(a) * 1.5, g + 0.5, z + Math.sin(a) * 1.5, Math.cos(a) * 16 * S, 0.5, Math.sin(a) * 16 * S, az(1.1, 1.9), 1 * S, az(2.6, 3.5) * S, 3.4, 0.3, C.polvo + (R() * 2 | 0), 0, POLVO2, 0.5); }
    for (let i = 0; i < 16; i++) F.pon(t, x, y, z, az(-20, 20), az(6, 20), az(-20, 20), az(0.35, 0.85), 0.15, 0.06, 1.2, 15, C.chispa, 6, 0, CHISPA, 1.2);
    for (let i = 0; i < 9; i++) { const cae = this._vuela(t, x, y, z, 10 * S, 15 * S, (i < 2 ? az(0.5, 0.68) : az(0.16, 0.38)) * S, i < 5 ? 1.4 : 0.5, CHAPA, az(6, 11)); if (i < 4) this.estelas.pon(t, x, y, z, this.px, this.py, this.pz, cae, this.arco, 0.18, 0.75, az(0.7, 1.1), HOLLIN, 0.75); }
    if (this.enCuadro(x, y, z, 0)) this.golpe = Math.max(this.golpe, 0.34 * S);
  }

  /* ---------- lo que pasa cuadro a cuadro ---------- */
  actualiza(dt, camara) {
    const m = this.motor, cam = m.camara, U = this.U;
    this.t += dt; const t = this.t; U.uT.value = t; this._cuanto();
    // cuanto más tiroteo, menos polvo por tiro: se ve la batalla y no una sopa
    if (dt > 0) { this.carga += (this.tiros / dt - this.carga) * Math.min(1, dt * 3); this.tiros = 0; this.fino = Math.max(0.35, Math.min(1, 1.15 - this.carga / 700)); }
    // sacudón: poco, y con techo aunque explote media columna junta
    this.lejos = cam.position.y - this.mapa.alto(cam.position.x, cam.position.z);
    for (let i = this.agenda.length - 1; i >= 0; i--) if (this.agenda[i][0] <= t) { const [, f, fuerte] = this.agenda[i]; this.agenda.splice(i, 1); if (fuerte) this.fuerte = Math.max(this.fuerte, f); else this.golpe = Math.max(this.golpe, f); }
    if (this.fuerte) { camara?.sacude?.(this.fuerte); this.temblor = 0.5; this.fuerte = 0; }                     // sólo un Centro que vuela pasa el techo
    if (this.golpe > 0) { const f = Math.min(this.golpe, 0.5 - this.temblor); if (f > 0.02) { camara?.sacude?.(f); this.temblor += f; } this.golpe = 0; } this.temblor = Math.max(0, this.temblor - dt * 1.6);
    cam.updateMatrixWorld(); this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const el = m.renderer.domElement; U.uAspecto.value = cam.aspect ?? 1; U.uPx.value = 2 * Math.tan((cam.fov ?? 40) * Math.PI / 360) / Math.max(1, el.height) * (el.height / Math.max(1, el.clientHeight || el.height));
    { const pr = m.renderer.getPixelRatio?.() || 1; U.uPantalla.value.set(el.width, el.height, pr); }
    if (m.sol) { U.uSol.value.copy(m.sol.position); if (m.sol.target) U.uSol.value.sub(m.sol.target.position); U.uSol.value.normalize(); }
    const n = m.escena.fog; if (n) { U.uBruma.value.set(n.near, n.far); U.uBrumaC.value.set(n.color.r, n.color.g, n.color.b); }
    U.uSolV.value.copy(U.uSol.value).transformDirection(cam.matrixWorldInverse);
    if (dt > 0) { this._anda(dt); this._humean(); this._montones(t); }
    for (const c of this.capas) c.sube(t);
  }

  /** Huellas y polvo de los vehículos que andan; humo de los que vienen golpeados. */
  _anda(dt) {
    const P = this.P; if (!P?.vivo) return;
    const { vivo, tipo, x: X, z: Z, vel, giro, hp, hpMax } = P, t = this.t, n = P.tope ?? vivo.length;
    for (let i = 0; i < n; i++) {
      if (!vivo[i]) { this.hx[i] = NaN; continue; }
      if (this.P.oficio?.[i] === 5) { this.hx[i] = NaN; continue; }   // subido a algo
      if (F.edif[tipo[i]]) { if (hp && !this.edificios?.humea) this._herido(i, dt); continue; }
      const cu = CUERPO[TIPOS[tipo[i]]]; if (P.escondidos && !seLoVe(P, this.ojo, i)) { this.hx[i] = NaN; continue; } if (this.mapa.agua && !cu?.aire && (cu?.barco || P.flota?.[i] === 1)) { if (P.fuera?.[i]) this.hx[i] = NaN; else this._estela(i, cu, dt); continue; }   // por el agua: estela, y nada de huella ni polvo
      if (!cu?.veh || cu.aire) continue;
      const x = X[i], z = Z[i], dx = x - this.hx[i], dz = z - this.hz[i], d2 = dx * dx + dz * dz;
      if (!(d2 < 200)) { this.hx[i] = x; this.hz[i] = z; }                      // recién aparecida
      else if (d2 > 7.3) {
        const d = Math.sqrt(d2), co = this.largo[i]; this.largo[i] = (co + d / 8) % 1;
        if (cu.huella >= 0) this.suelo.pon(1, cu.huella, t, (x + this.hx[i]) / 2, (z + this.hz[i]) / 2, cu.ma, d / 2 + 0.12, Math.atan2(dx, dz), 60, HUELLA, cu.huella === MARCA.oruga ? 0.26 : 0.2, co * 0.99); this.hx[i] = x; this.hz[i] = z;
      }
      const v = Math.abs(vel[i]), herida = hp ? hp[i] / hpMax[i] : 1; if (v < 0.8 && herida > 0.5) continue;
      const y = this.mapa.alto(x, z); if (!this.enCuadro(x, y, z, 0.1)) continue;
      const s = Math.sin(giro[i]), c = Math.cos(giro[i]);
      if (v >= 0.8) {
        this.junta[i] += dt * (0.8 + v) * (cu.ma > 1.5 ? 1.15 : 0.62) * this.fino;
        while (this.junta[i] > 1) {
          this.junta[i]--; const l = (R() < 0.5 ? 1 : -1) * cu.ma * 0.8, a = -cu.ml * az(0.55, 1), f = Math.min(1, v / 6);
          this.humo.pon(t, x + c * l + s * a, y + 0.35, z - s * l + c * a, -s * v * 0.25 + az(-0.7, 0.7), az(0.3, 0.9), -c * v * 0.25 + az(-0.7, 0.7), az(1.3, 2.4), az(0.6, 0.9), az(2, 3.2), 1.8, 0.4, C.polvo + (R() * 2 | 0), 0, POLVAREDA, 0.36 * f + 0.05);
        }
      }
      if (herida < 0.5) {
        this.dano[i] += dt * (herida < 0.25 ? 6 : 3) * this.q;
        while (this.dano[i] > 1) { this.dano[i]--; this.humo.pon(t, x - s * cu.ml * 0.55, y + cu.alto * 1.1, z - c * cu.ml * 0.55, az(-0.3, 0.3), az(0.8, 1.6), az(-0.3, 0.3), az(1.1, 1.9), 0.35, az(1, 1.6) * this.copoT, 1.5, 1.7, C.humo + (R() * 4 | 0), herida < 0.25 && R() < 0.5 ? 1.2 : 0, herida < 0.25 ? NEGRO : HOLLIN, (herida < 0.25 ? 0.6 : 0.4) * this.copoA); }
      }
    }
  }

  /** Lo que va por el agua: la estela (un tramo de V por cada par de metros, que se abre y se va: MARCA.estela) y rocío en la proa. Los golpeados humean igual. */
  _estela(i, cu, dt) {
    const hondo = this.P.oculto?.[i] === 1;                                     // el escondido, que sólo ve su dueño: apenas el hilo del periscopio, y alguna burbuja
    const P = this.P, x = P.x[i], z = P.z[i], dx = x - this.hx[i], dz = z - this.hz[i], d2 = dx * dx + dz * dz, t = this.t, ma = cu?.veh ? cu.ma : 0.8, ml = cu?.veh ? cu.ml : 1.5, y = this.mapa.agua.nivel;
    if (!(d2 < 200)) { this.hx[i] = x; this.hz[i] = z; this.ht[i] = t; return; }
    const E = cu?.barco ? ESTELA.barco : ESTELA.flota;
    if (d2 > E.paso * E.paso) {
      const d = Math.sqrt(d2), ux = dx / d, uz = dz / d, g = Math.atan2(dx, dz); this.hx[i] = x; this.hz[i] = z; const px = x - ux * (ml * 0.7 + d / 2), pz = z - uz * (ml * 0.7 + d / 2), pasa = Math.max(t - this.ht[i], 0.02), anda = Math.min(Math.abs(P.vel[i]) / E.v, 1);   // la velocidad, la del núcleo: la de un tramo al otro salta con los cuadros y la estela quedaría a escalones
      this.suelo.pon(1, MARCA.estela, t, px, pz, (hondo ? 0.35 : ma) * (1 + (E.abre - 1) * anda), (d / 2) * PISA, g, E.dura, ESPUMA, (hondo ? 0.6 : 1) * E.alfa * (0.25 + 0.75 * anda), Math.min((PISA * pasa) / E.dura, 0.9)); this.ht[i] = t;
      if (hondo) { if (R() < 0.5 && this.enCuadro(x, y, z, 0.1)) this.suelo.pon(0, MARCA.aro, t, x - ux * az(0, 4), z - uz * az(0, 4), 0.5, 0.5, R() * 6, 1.1, ESPUMA, 0.7); return; }
      if (this.enCuadro(x, y, z, 0.1)) { if (cu?.barco || cu?.veh) for (const l of [-1, 1]) this.humo.pon(t, x + ux * ml * 0.8 - uz * l * ma * 0.5, y + 0.25, z + uz * ml * 0.8 + ux * l * ma * 0.5, -uz * l * 1.6 + ux, az(0.9, 1.6), ux * l * 1.6 + uz, az(0.5, 0.8), 0.3, az(0.8, 1.1), 3, -2.5, C.polvo + (R() * 2 | 0), 0, ROCIO, 0.4 * this.fino); }
    }
    const herida = P.hp ? P.hp[i] / P.hpMax[i] : 1; if (herida >= 0.5 || !cu?.veh || !this.enCuadro(x, y, z, 0.1)) return; this.dano[i] += dt * (herida < 0.25 ? 6 : 3) * this.q;
    while (this.dano[i] > 1) { this.dano[i]--; this.humo.pon(t, x + az(-0.4, 0.4), y + cu.alto * 1.2, z + az(-0.4, 0.4), az(-0.3, 0.3), az(0.8, 1.6), az(-0.3, 0.3), az(1.1, 1.9), 0.35, az(1, 1.6) * this.copoT, 1.5, 1.7, C.humo + (R() * 4 | 0), 0, herida < 0.25 ? NEGRO : HOLLIN, (herida < 0.25 ? 0.6 : 0.4) * this.copoA); }
  }
  /** Entra al agua o sale: el redondel donde toca, y un poco de rocío. */
  _orilla(e) {
    const P = this.P, x = P?.x?.[e.id], z = P?.z?.[e.id]; if (!(x === x) || !this.mapa.agua) return; const y = this.mapa.alto(x, z), t = this.t + (e.si ? 0.9 : 0.1); if (this.lejos > 150 || !this.enCuadro(x, y, z, 0.1)) return;
    this.suelo.pon(0, MARCA.aro, t, x, z, 2, 2, R() * 6, 1.4, ESPUMA, 0.5); for (let k = 0; k < 3; k++) this.humo.pon(t, x + az(-0.7, 0.7), y + 0.2, z + az(-0.7, 0.7), az(-1, 1), az(1, 2), az(-1, 1), az(0.5, 0.8), 0.25, az(0.7, 1), 3, -2.5, C.polvo + (R() * 2 | 0), 0, ROCIO, 0.4);
  }

  /** Restos: llamas al principio, después humo negro cada vez más ralo. */
  _humean() {
    const r = this.restos, t = this.t;
    for (let j = 0; j < RESTOS; j++) {
      const o = j * 6, edad = t - r[o + 2]; if (!(r[o + 3] > 0) || edad >= r[o + 3]) continue;
      const ve = this.enCuadro(r[o], this.mapa.alto(r[o], r[o + 1]) + 3, r[o + 1], 0.3), entra = ve && !this.ardia[j]; this.ardia[j] = ve;
      // recién entra en cuadro: la columna ya estaba, así que se la dibuja con los copos de hace un rato
      if (entra) for (let k = Math.min(3.4, edad - 0.5); k > 0; k -= 0.24) this._copo(o, t - k);
      if (t < r[o + 5]) continue; const k = edad / r[o + 3]; r[o + 5] = t + az(0.16, 0.26) * (r[o + 4] > 1.35 ? 0.6 : 1) * (1 + k * 1.5) / Math.max(0.6, this.fino) / this.q; if (ve && !this._tapado(j)) this._copo(o, t);
    }
  }
  /** Al lado hay otro resto más nuevo humeando: una columna alcanza para los dos. */
  _tapado(j) {
    const r = this.restos, o = j * 6, t = this.t; for (let a = 0; a < r.length; a += 6) if (a !== o && r[a + 2] > r[o + 2] && t - r[a + 2] < r[a + 3] && Math.abs(r[a] - r[o]) < 4 && Math.abs(r[a + 1] - r[o + 1]) < 4) return true; return false;
  }
  _copo(o, t) {
    const r = this.restos, k = (t - r[o + 2]) / r[o + 3], S = r[o + 4], x = r[o], z = r[o + 1], L = Math.min(S, 1.35), y = this.mapa.alto(x, z) + 1.1 * L, e = S > 1.35 ? S * 1.5 : 0.8 * S;     // lo grande no arde con una llama gigante: tiene varios focos
    this.humo.pon(t, x + az(-e, e) * 0.7, y, z + az(-e, e) * 0.7, az(-0.4, 0.4), az(1, 2) * (S > 1.35 ? 1.7 : 1), az(-0.4, 0.4), az(2.2, 3.2) * (S > 1.35 ? 1.35 : 1), 0.5 * S, az(1.4, 2.1) * S * this.copoT * (1 - k * 0.4), 1.3, az(2.2, 3), C.humo + (R() * 4 | 0), 0, NEGRO, 0.5 * this.copoA * (1 - k * 0.75));
    if (k > 0.5) return; const a = R() * 6.283, d = S > 1.35 ? e * Math.sqrt(R()) : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
    for (let i = 0; i < 6; i++) this.fuego.pon(t + i * 0.03, X + az(-0.8, 0.8) * L, y + az(0.2, 0.7) * L, Z + az(-0.9, 0.9) * L, az(-0.2, 0.9), 2, az(-0.2, 0.5), az(0.3, 0.6), az(0.8, 1.35) * L, 0.35 * L, 0.5, -1, C.lengua, az(1, 1.4), 0.8, i % 2 ? BRASA : LLAMA, 0.62 * (1.1 - k));
    this.humo.pon(t, X + az(-0.9, 0.9) * L, y - 0.2, Z + az(-1.2, 1.2) * L, 0, az(1.5, 2.5), 0, az(0.7, 1.1), 0.5 * L, 1.1 * L, 1.5, 1.8, C.humo + (R() * 4 | 0), 1.1 * (1 - k), NEGRO, 0.8); this.suelo.pon(0, MARCA.luz, t, X, Z, 4.5 * L, 4.5 * L, 0, 0.4, LLAMA, 0.2 * (1 - k));
  }

  /** Saca todo de la escena al terminar la partida. */
  suelta() { for (const c of this.capas) c.suelta(); }

  /** Para medir: partículas vivas por capa. */
  medida() { const t = this.t; return { suelo: this.suelo.vivos(t, 9, 10), pedazos: this.pedazos.vivos(t, 3, 15), humo: this.humo.vivos(t, 3, 7), estelas: this.estelas.vivos(t, 3, 11), fuego: this.fuego.vivos(t, 3, 7), trazas: this.trazas.vivos(t, 3, 15), carga: Math.round(this.carga), fino: +this.fino.toFixed(2) }; }
}
Object.assign(Efectos.prototype, BASE);
