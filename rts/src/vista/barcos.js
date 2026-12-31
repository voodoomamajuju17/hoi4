/**
 * Lo que flota (plan/AGUA.md, partes 4, 5 y 11): los barcos, con qué cruza la tropa y lo que se junta en el mar. Lee la partida y no la toca.
 * No suma dibujos: todo son piezas de la malla de los edificios (edificios.js, `pieza`), que llegan con lo del agua (modelosedi.js, `conMar`). Sólo existe en un mapa con agua.
 *
 *   new Barcos({ P, mapa, edificios, unidades });   // lo crea Unidades; Edificios lo llama en cada cuadro, después de lo suyo (`dibuja`)
 *   barcos.moja[i]     0 a 1: cuánto está a flote la unidad i. Sube y baja en lo que el núcleo la tiene quieta en la orilla (MAR.sube), así nadie salta
 *   barcos.mece(i, o)  cuánto sube y cuánto se inclina ahora lo que flota con el número i: lo usan el gomón y el que va arriba, para moverse juntos
 *   barcos.pinta(t)    ¿a ese tipo lo dibuja éste? Para que nadie le ponga una caja gris
 *   barcos.boca(i, v), barcos.alto(i)   de dónde sale el tiro de un barco, y cuánto levanta del agua
 *   barcos.torpedo(e, T)   echa al agua el torpedo de ese aviso de tiro, que tarda T segundos (lo llama efectos.js)
 *
 * El escondido (nucleo/escondite.js) no se dibuja para el que no lo ve: ni él, ni su sombra, ni la salida de su torpedo. El dueño, y el que mira una repetición, lo ven hundido y a media transparencia, con el periscopio afuera.
 *
 * Los números son a ojo, salvo los que vienen del núcleo (MAR).
 */
import * as THREE from 'three';
import { F, TIPOS, T, MAR, BARCO, VEHICULO, AIRE } from '../nucleo/datos.js';
import { seLoVe } from '../nucleo/escondite.js';
import { REC_HEX } from './fx/colores.js';

const { sin, cos, min, max, abs, PI, hypot } = Math, TAU = PI * 2;
const vuelta = (a) => a - TAU * Math.round(a / TAU), azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, sujeta = (v, a, b) => min(b, max(a, v));
/** Con qué modelo va cada barco (tools/edificios/mar.mjs y flota.mjs). Con anotarlo acá ya se mece, se tizna y se hunde. */
const CASCO = { pesq: 'pesquero', esc: 'escolta', sub: 'submarino', cru: 'crucero' };
/** Cuánto se mece cada uno: el grande, casi nada. Y del Submarino: metros que baja escondido, cuánto se lo ve así (0 a 1), y cuánto asoma a flote; segundos que tarda en bajar o subir. */
const MECE = { esc: 0.8, sub: 0.5, cru: 0.45 }, HONDO = { baja: 0.38, seVe: 0.55, dura: 1.2 };
/** La torre de popa del Crucero no tira por arriba del castillo: con el blanco a menos de esto de la proa (rad), queda mirando atrás. Y a cuántos metros del final se le empieza a ver el torpedo al que no vio quién lo tiró. */
const CIEGA = 0.75; export const ASOMA = 16;
/** Segundos que tarda en inflarse el gomón (menos que MAR.sube: cuando arranca ya está a flote) · y los que tarda un barco en irse a pique. */
const SUBE = MAR.sube * 0.7, A_PIQUE = 5;
/** El pontón está hecho a la medida del tanque: medio largo del cuerpo del tanque en el núcleo (radio + eje). */
const TANQUE = 3.5;
/** Lo que se hunde el que va en gomón (el tubo le tapa hasta la rodilla) y lo que sube el que va en pontón (la cubierta), en metros. */
export const A_FLOTE = { pie: -0.3, cubierta: 0.4 };
/** Cuánto se agranda el pontón para ese tipo. */
const talla = (tp) => sujeta((F.radio[tp] + F.eje[tp]) / TANQUE, 0.62, 1.35);
const C = (h) => new THREE.Color(h), REC = Object.fromEntries(Object.entries(REC_HEX).map(([k, v]) => [k, C(v)]));
const PEZ = C(0x1b4656), PLATA = C(0xb9c6cc), BLANCA = C(0xf2f1ea), SAL = C(0xe9eef0), SALMUERA = C(0xa9dfe8), OXIDO = C(0x8d5636);
/** Cuánto hay de cada cosa en un campo de mar entero: rondas de peces, peces que saltan y gaviotas; rezagos que asoman; costras de sal. */
const LLENO = { cardumen: [3, 4, 4], pecio: 5, naufragio: 10, salmuera: 7 };

export class Barcos {
  constructor({ P, mapa, edificios, unidades }) {
    Object.assign(this, { P, mapa, edificios, unidades }); const n = P.vivo.length; this.t = 0; this.nivel = mapa.agua.nivel;
    this.moja = new Float32Array(n); this.vi = new Uint8Array(n); this.bx = new Float32Array(n); this.bz = new Float32Array(n); this.bg = new Float32Array(n); this.bq = new Float32Array(n); this.bb = new Uint8Array(n); this.hunden = []; this._o = [0, 0, 0]; this.torpedos = [];
    // de los de guerra: retroceso, la torre de popa, cuánto está hundido y cuánto se lo ve
    this.re = new Float32Array(n); this.cd = new Float32Array(n); this.po = new Float32Array(n).fill(PI); this.ho = new Float32Array(n); this.asoma = new Float32Array(n);
    // lo que queda en cada campo de mar se muestra suavizado; y cada casco hundido sabe para dónde está echado
    this.queda = (P.mares ?? []).map(() => 1); this.eje = (P.mares ?? []).map((c) => { const h = mapa.casas?.find((q) => q.tipo === c.clase && hypot(q.x - c.x, q.z - c.z) < 6); return h ? [h.giro ?? 0, h.ancho / 2, h.largo / 2] : [0, 2, 4]; });
    edificios.flota = this; unidades.barcos = this;
  }
  get listo() { return !!this.edificios.modelos.m.pesquero; }
  pinta(t) { return this.listo && !!CASCO[TIPOS[t]]; }
  /** A cuántos metros del agua van los pies (o las ruedas) de la unidad `i` cuando está del todo a flote. */
  pies(i) { const tp = this.P.tipo[i]; return F.red[tp] === VEHICULO ? A_FLOTE.cubierta * talla(tp) : A_FLOTE.pie; }
  /** Lo que el oleaje le hace ahora a lo que flota con el número `i`: [metros que sube, cabeceo, rolido]. */
  mece(i, o = this._o) { const t = this.t; o[0] = sin(t * 1.5 + i * 1.7) * 0.06; o[1] = sin(t * 1.15 + i * 2.3) * 0.04; o[2] = sin(t * 0.9 + i * 0.7) * 0.055; return o; }

  /** Dentro de `edificios.actualiza`: ahí valen `pieza` y el recorte de lo que no se ve. */
  dibuja(alfa, dt) {
    if (!this.listo) return; const P = this.P, E = this.edificios, N = P.tope, nivel = this.nivel, H = this.mapa.alto, U = this.unidades; this.t += dt;
    for (let i = 0; i < N; i++) {
      const tp = P.tipo[i], red = F.red[tp]; if (P.vivo[i] !== 1 || F.edif[tp] || P.bando[i] > 1) { if (this.vi[i]) this._pique(i); this.moja[i] = 0; continue; } if (red === AIRE) continue;
      const x = P.px[i] + (P.x[i] - P.px[i]) * alfa, z = P.pz[i] + (P.z[i] - P.pz[i]) * alfa, b = P.bando[i];
      if (red === BARCO) { if (this.vi[i] && this.vi[i] !== tp + 1) this._pique(i); this._barco(i, tp, b, x, z, P.pgiro[i] + vuelta(P.giro[i] - P.pgiro[i]) * alfa, alfa, dt); continue; }
      // la tropa: el gomón se infla mientras el núcleo la tiene quieta en la orilla, y se desinfla al salir
      const quiere = P.flota[i] === 1 && !P.fuera[i] && P.oficio?.[i] !== 5 ? 1 : 0, m = (this.moja[i] += sujeta(quiere - this.moja[i], -dt / SUBE, dt / SUBE)); if (m < 0.02) continue;
      const o = this.mece(i), g = U.esta?.[i] ? U.g[i] : P.giro[i], y = max(H(x, z), nivel) + o[0] * m, s = m * (2 - m);
      if (red === VEHICULO) E.pieza('ponton', b, x, y - (1 - s) * 0.5, z, { giro: g, esc: talla(tp) * (0.6 + 0.4 * s), tx: o[1] * m, tz: o[2] * m, semilla: azar(i) });
      else E.pieza('gomon', b, x, y - (1 - s) * 0.25, z, { giro: g, esc: 0.3 + 0.52 * s, tx: o[1] * m, tz: o[2] * m, semilla: azar(i) });
    }
    this._torpedos(dt); this._seHunden(dt); this._campos(dt);
  }

  /** Un barco: se mece, va más hundido cuanto más carga, se tizna con el daño y muestra lo que lleva. Guardado en el Astillero no se ve. */
  _barco(i, tp, b, x, z, g, alfa, dt) {
    const P = this.P, E = this.edificios, k = TIPOS[tp]; if (P.fuera[i]) { this.vi[i] = 0; return; } if (F.arma[tp]) return this._armado(i, tp, b, x, z, g, alfa, dt);
    const o = this.mece(i), carga = F.pesca[tp] ? sujeta(P.carga[i] / MAR.carga, 0, 1) : 0, pesca = P.oficio[i] === 6 && P.fase[i] === 1, f = P.hp[i] / (P.hpMax[i] || 1), quema = sujeta((0.7 - f) / 0.6, 0, 1), golpe = P.t - P.golpeT[i] < 0.12 ? 0.7 : 0;
    const y = this.nivel + o[0] - carga * 0.16 - (1 - f) * 0.1, tx = o[1] * (pesca ? 1.6 : 1), tz = o[2] * (pesca ? 1.8 : 1) + (f < 0.5 ? (0.5 - f) * 0.3 : 0), d = { giro: g, tx, tz, quema, golpe, semilla: azar(i) };
    this.vi[i] = tp + 1; this.bb[i] = b; this.bx[i] = x; this.bz[i] = z; this.bg[i] = g; this.bq[i] = quema; E.pieza(CASCO[k], b, x, y, z, d);
    if (carga > 0.03) E.pieza('pesca', b, x + sin(g) * 1.3, y + 0.6, z + cos(g) * 1.3, { giro: g, tx, tz, ey: 0.3 + 0.7 * carga, esc: 0.8, color: REC['chl'[P.cargaDe[i]] ?? 'c'], sombra: false });
    if (pesca) E.pieza('red', b, x, this.nivel + 0.02, z, { giro: g + (i & 1 ? 1.4 : -1.4), sombra: false });
  }
  /** Uno de guerra: las torres apuntan y retroceden, y el escondido va hundido y a medias, o no va. */
  _armado(i, tp, b, x, z, g, alfa, dt) {
    const P = this.P, E = this.edificios, k = TIPOS[tp], yo = E.yo, nace = this.vi[i] !== tp + 1; if (!seLoVe(P, yo, i)) { this.vi[i] = 0; this.asoma[i] = 0; return; }
    const sub = P.oculto[i] === 1; if (nace) { this.re[i] = 0; this.cd[i] = P.cd[i]; this.po[i] = PI; this.ho[i] = sub ? 1 : 0; this.asoma[i] = b === yo || yo < 0 || !P.oculto || tp !== T.sub ? 1 : 0.15; } this.ho[i] += sujeta((sub ? 1 : 0) - this.ho[i], -dt / HONDO.dura, dt / HONDO.dura); this.asoma[i] = min(1, this.asoma[i] + dt * 1.6);
    if (P.cd[i] > this.cd[i] + 0.04) this.re[i] = k === 'cru' ? 0.5 : 0.2; this.cd[i] = P.cd[i]; this.re[i] *= Math.exp(-5.5 * dt); if (this.re[i] < 0.003) this.re[i] = 0;
    const o = this.mece(i), q = MECE[k] ?? 1, h = this.ho[i], f = P.hp[i] / (P.hpMax[i] || 1), quema = sujeta((0.7 - f) / 0.6, 0, 1), golpe = P.t - P.golpeT[i] < 0.12 ? 0.7 : 0, nada = P.blanco[i] < 0 && P.estado[i] !== 2;
    const tor = vuelta(P.ptorre[i] + vuelta(P.torre[i] - P.ptorre[i]) * alfa - g), y = this.nivel + o[0] * q - (1 - f) * 0.12 - h * HONDO.baja, tx = o[1] * q * 0.8, tz = o[2] * q + (f < 0.5 ? (0.5 - f) * 0.25 : 0); let guia;
    if (k === 'cru') { const m = nada || abs(tor) < CIEGA ? PI : tor; this.po[i] = vuelta(this.po[i] + sujeta(vuelta(m - this.po[i]), -1.6 * dt, 1.6 * dt)); guia = [this.po[i], 0, 0, 0]; }
    this.vi[i] = tp + 1; this.bb[i] = b; this.bx[i] = x; this.bz[i] = z; this.bg[i] = g; this.bq[i] = quema; const ve = min(this.asoma[i], 1 - h * (1 - HONDO.seVe));
    E.pieza(CASCO[k], b, x, y, z, { giro: g, tx, tz, quema, golpe, torre: tor, ret: this.re[i], semilla: azar(i), sombra: ve > 0.98, ...(guia ? { guia } : {}), ...(ve < 0.98 ? { ve } : {}) });
    if (h > 0.02) E.pieza('periscopio', b, x + sin(g) * 0.35, this.nivel + o[0] - (1 - h), z + cos(g) * 0.35, { giro: g + sin(this.t * 0.45 + i) * 1.4, sombra: false });
  }
  boca(i, v) {
    const P = this.P, k = CASCO[TIPOS[P.tipo[i]]], m = this.edificios.modelos.m[k], q = m?.bocas[0]; if (!q) return v.set(P.x[i], this.nivel + 1.6, P.z[i]); const g = P.giro[i], s = sin(g), c = cos(g), a = m.eje ? P.torre[i] : g, sa = sin(a), ca = cos(a), e = m.eje ?? [0, 0, 0];
    return v.set(P.x[i] + c * e[0] + s * e[2] + ca * q[0] + sa * q[2], this.nivel + q[1], P.z[i] + c * e[2] - s * e[0] + ca * q[2] - sa * q[0]);
  }
  alto(i) { const m = this.edificios.modelos.m[CASCO[TIPOS[this.P.tipo[i]]]]; return (m?.alto ?? 3) * (F.pesca[this.P.tipo[i]] ? 1 : 0.8) - (this.ho[i] || 0) * HONDO.baja; }

  /** El torpedo: un palmo abajo del agua, derecho, desde la proa. El que no vio al que lo tiró sólo ve el final. */
  torpedo(e, dura) { const P = this.P, ve = e.de < 0 || seLoVe(P, this.edificios.yo, e.de), g = P.giro[e.de] ?? 0, l = ve ? 5 : 0, q = { x0: e.x0 + sin(g) * l, z0: e.z0 + cos(g) * l, x1: e.x1, z1: e.z1, a: e.a, t: 0, dura: max(0.1, dura), b: P.bando[e.de] ?? 0, ve, prox: 0, x: 0, z: 0, listo: false }; this.torpedos.push(q); if (this.torpedos.length > 40) this.torpedos.shift(); return q; }
  _torpedos(dt) {
    const E = this.edificios; let n = 0; for (const q of this.torpedos) {
      q.t += dt; const k = q.t / q.dura; if (k >= 1) continue; this.torpedos[n++] = q; const L = hypot(q.x1 - q.x0, q.z1 - q.z0); q.x = q.x0 + (q.x1 - q.x0) * k; q.z = q.z0 + (q.z1 - q.z0) * k; q.listo = q.ve || L * (1 - k) < ASOMA; if (!q.listo) continue;
      E.pieza('torpedo', q.b, q.x, this.nivel - 0.12, q.z, { giro: Math.atan2(q.x1 - q.x0, q.z1 - q.z0), tz: this.t * 5, sombra: false });
    } this.torpedos.length = n;
  }

  /** El que estaba y ya no está, se va a pique donde quedó. */
  _pique(i) { const k = TIPOS[this.vi[i] - 1]; this.vi[i] = 0; if (this.P.vivo[i] === 1 && this.P.fuera?.[i]) return; this.hunden.push({ m: CASCO[k], x: this.bx[i], z: this.bz[i], g: this.bg[i], color: this.edificios.color[this.bb[i]], t: 0, s: azar(i + this.t), q: this.bq[i] }); if (this.hunden.length > 24) this.hunden.shift(); }
  _seHunden(dt) {
    const E = this.edificios; let q = 0;
    for (const r of this.hunden) { r.t += dt; if (r.t >= A_PIQUE) continue; this.hunden[q++] = r; const k = r.t / A_PIQUE, lado = r.s < 0.5 ? 1 : -1; E.pieza(r.m, 0, r.x, this.nivel - k * k * 3.4 - 0.1, r.z, { giro: r.g, tx: lado * (0.12 + k * 0.75), tz: (r.s - 0.5) * 0.6 * min(1, k * 3), quema: max(0.75, r.q), color: r.color, semilla: r.s, sombra: k < 0.5 }); }
    this.hunden.length = q;
  }

  /** Lo que se junta en el mar. Cuánto queda se ve en cuánto hay: rondas de peces y gaviotas, chatarra que asoma del casco, costras de sal. Lo que se acaba se va hundiendo de a uno. */
  _campos(dt) {
    const P = this.P, E = this.edificios, t = this.t, y0 = this.nivel, M = P.mares; if (!M) return;
    for (let j = 0; j < M.length; j++) {
      const c = M[j], q = (this.queda[j] += (max(0, c.q) / (c.max || 1) - this.queda[j]) * min(1, dt * 1.5)), hay = c.q > 0, col = REC[c.k] ?? REC.c, s = j * 7.3, n = LLENO[c.clase];
      /** Cuánto se ve la cosa `k` de `n`: las últimas se van primero, y la primera queda hasta que no hay nada. */
      const ve = (k, n) => sujeta(q * n - k + (k ? 0 : 0.999), 0, 1) * (hay || q > 0.004 ? 1 : 0);
      if (c.clase === 'cardumen') {
        for (let k = 0; k < n[0]; k++) { const v = ve(k, n[0]); if (v > 0.02) E.pieza('cardumen', 0, c.x + sin(t * 0.21 + k * 2.1 + s) * 1.6, y0 + 0.13, c.z + cos(t * 0.17 + k * 1.3 + s) * 1.6, { giro: t * [0.55, -0.8, 0.36][k % 3] + k * 2 + s, esc: [1, 0.66, 1.3][k % 3] * (0.5 + 0.5 * v), color: PEZ, sombra: false }); }
        for (let k = 0; k < n[1]; k++) { const T = 2.6 + azar(s + k) * 2.2, u = ((t + azar(s + k * 3 + 1) * T) / T) % 1, salto = Math.floor((t + azar(s + k * 3 + 1) * T) / T), w = u / 0.3; if (w >= 1 || ve(k, n[1]) < 0.5) continue; const a = azar(salto * 3.1 + k + s) * TAU, r = 1 + azar(salto * 1.7 + k) * 3.4, g = a + 1.9, av = (w - 0.5) * 1.9; E.pieza('pez', 0, c.x + sin(a) * r + sin(g) * av, y0 - 0.15 + sin(w * PI) * 1.25, c.z + cos(a) * r + cos(g) * av, { giro: g, tx: (w - 0.5) * 2.2, esc: 1.25, color: PLATA, sombra: false }); }
        for (let k = 0; k < n[2]; k++) { const v = ve(k, n[2]); if (v < 0.02) continue; const w = (k & 1 ? -1 : 1) * (0.42 + azar(s + k) * 0.2), a = t * w + k * 1.7 + s, r = 4.2 + azar(s + k * 2) * 3.2, h = 5 + azar(s + k * 5) * 3 + sin(t * 0.7 + k) * 0.5 + (1 - v) * 14; E.pieza('gaviota', 0, c.x + sin(a) * r, y0 + h, c.z + cos(a) * r, { giro: a + (w > 0 ? PI / 2 : -PI / 2), tz: w > 0 ? -0.35 : 0.35, esc: 1.05, color: BLANCA, alza: h }); }
      } else if (c.clase === 'salmuera') {
        for (let k = 0; k < n; k++) { const v = ve(k, n); if (v < 0.02) continue; const a = k * 2.4 + s, r = k ? 1.8 + azar(s + k) * (c.r - 3.6) : 0; E.pieza('salina', 0, c.x + sin(a) * r, y0 + 0.02 + sin(t * 1.1 + k * 1.9) * 0.025 - (1 - v) * 0.5, c.z + cos(a) * r, { giro: azar(s + k * 3) * TAU, esc: (0.85 + azar(k + s) * 0.5) * (0.4 + 0.6 * v), color: k % 3 === 1 ? SALMUERA : SAL, sombra: false }); }
      } else {
        // la chatarra asoma a los dos costados del casco hundido, repartida a lo largo
        const [g, ma, ml] = this.eje[j], sg = sin(g), cg = cos(g);
        for (let k = 0; k < n; k++) { const v = ve(k, n); if (v < 0.02) continue; const lado = k & 1 ? 1 : -1, u = ((k + 0.5) / n - 0.5) * 2 * (ml * 0.8), w = lado * (ma * 0.75 + 0.9 + azar(s + k) * 1.3); E.pieza('rezago', 0, c.x + sg * u + cg * w, y0 + 0.1 + sin(t * 1.2 + k * 2.2) * 0.04 - (1 - v) * 1.9, c.z + cg * u - sg * w, { giro: azar(s + k * 5) * TAU, esc: (0.9 + azar(s + k * 2) * 0.5) * (n > 6 ? 1.6 : 1), tx: (azar(k + s) - 0.5) * 0.3, color: OXIDO, semilla: azar(k + s), quema: 0.25 }); }
      }
      // la boya del campo: el banderín del color de lo que da. Sin nada que sacar, no está
      if (q > 0.004 && c.q > 0) { const a = c.clase === 'cardumen' || c.clase === 'salmuera' ? null : this.eje[j], bx = a ? c.x + cos(a[0]) * (a[1] + 3.2) : c.x, bz = a ? c.z - sin(a[0]) * (a[1] + 3.2) : c.z; E.pieza('boyamar', 0, bx, y0 + sin(t * 1.4 + s) * 0.07, bz, { giro: s, tx: sin(t * 1.1 + s) * 0.09, tz: cos(t * 0.8 + s) * 0.1, color: col }); }
    }
  }
}
