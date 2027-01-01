/**
 * El Reino Celeste en el campo. Lo ven los dos: así se sabe de dónde viene la luz y qué conviene romper.
 *   el redondel     un pozo de luz pintado en el suelo, con los gajos del disco que lo refleja. Alumbrando, dorado y quieto; cegando, blanco y revuelto, con el borde alto. El aro de afuera dice de quién es, verde o rojo, y el fino, cuánta luz queda
 *   los hilos       uno desde cada espejo que está apuntando, por el aire. El Templo que no llega no tiene hilo y su disco sigue mirando al sol
 *   los espejos     juntando miran al sol y dan vueltas despacio; apuntando se ponen a mitad de camino entre el sol y el redondel, que es como refleja un espejo de verdad; las baterías suben y bajan con la luz guardada
 *   los encandilados un destello encima de cada uno, y cuántos son
 *   el Sol Hambriento los discos caen boca abajo, las baterías se apagan, donde estaba el redondel queda un manchón oscuro y a todo el campo se le va un poco de sol
 *   los Cóndores    en el punto, el círculo que se llena y los segundos; la Nave de siempre que llega de la Pista, se clava encima y larga cuatro sogas; por cada una baja uno. En el campo son Fusileros con una capa: hombros blancos, que se ven desde arriba
 * Nada de esto es una luz de verdad: son dos mallas chicas por bando, una en el suelo y otra en el aire.
 */
import * as THREE from 'three';
import { Vista, COLORES } from './piezas.js';
import { SOL } from '../motor.js';
import { T, F } from '../../nucleo/datos.js';
import { DT } from '../../nucleo/partida.js';
import { HOJA, ALUMBRA, CIEGA, FONDO, espejos, techoDe, adentro, aLaVista, llego, lomasDe, enLoma, SON, caen, ocupada } from '../../nucleo/propio/NAS.js';

const { sin, cos, atan2, acos, hypot, min, max, exp, PI } = Math, R = HOJA.radio, LEJOS = 4, vuelta = (a) => a - 2 * PI * Math.round(a / (2 * PI)), azar = (i) => { const s = sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };   // LEJOS: metros desde los que se marca adónde va
const AL_SOL = [atan2(SOL.x, SOL.z), acos(SOL.y)], CAIDO = 2.85, HILOS = 6, ORO = [1, 0.8, 0.36], BLANCO = [1, 0.97, 0.86];                       // para dónde mira el que junta · cuánto se vuelca el del Sol Hambriento (rad) · a lo sumo, cuántos hilos

const smooth = (f) => max(0, (f - 0.6) / 0.4), ALTURA = 13, BAJAN = 1.9, VUELVE = 3.2, RX = 0.5 * SOL.x / SOL.y, RZ = 0.5 * SOL.z / SOL.y, LADOS = [[1.5, 1.7], [-1.5, 1.7], [1.5, -1.7], [-1.5, -1.7]];   // la Nave de los Cóndores: a cuántos metros se clava · cuánto antes de pisar se largan · cuánto se la ve irse · se para a mitad de camino del rayo del sol: ni la Nave se va lejos ni su sombra se sale del círculo · de dónde cuelga cada soga
const CUELLO = [0, 1.62, 0.02];   // en el soldado parado, de dónde cuelga la capa

/* ---------------------------------------------------------------- las dos mallas */
const AROS = [0, 0.12, 0.26, 0.4, 0.55, 0.7, 0.84, 0.94, 1.02, 1.1, 1.22], GAJOS = 44, PARED = 40, QUADS = HILOS * 3 + PARED + 72 + 22;
// tapan de a poco (o nada, si `a` es cero) y suman luz a la vez: así la misma malla oscurece y alumbra
const TINTA = { transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const SUELO_V = 'attribute vec2 aP; varying vec2 vP; void main() { vP = aP; vec4 mv = viewMatrix * vec4(position, 1.); mv.xyz *= 1. - min(.3, .9 / length(mv.xyz)); gl_Position = projectionMatrix * mv; }';
const SUELO_F = `
uniform float uT, uAl, uCi, uOs, uQueda; uniform vec3 uDe[${HILOS}], uDuenio, uCuenta; varying vec2 vP;
float raya(float d, float w) { float f = fwidth(d) + 1e-4; return 1. - smoothstep(w - f, w + f, abs(d)); }
void main() {
  float r = length(vP), a = atan(vP.y, vP.x), s = 0.;
  // un óvalo por espejo, que tiembla apenas; donde se juntan, más claro
  for (int k = 0; k < ${HILOS}; k++) if (uDe[k].z > 0.) { vec2 d = uDe[k].xy, c = vP - .06 * vec2(sin(uT * .7 + float(k) * 2.1), cos(uT * .9 + float(k) * 1.3)); s += uDe[k].z * (1. - smoothstep(.84, 1.02, length(vec2(dot(c, d) * .95, dot(c, vec2(-d.y, d.x)) * 1.05)))); }
  float haz = 1. - exp(-s * .85), adentro = 1. - smoothstep(.985, 1.015, r);
  // los gajos del disco, que dan la vuelta con él
  float A = fract(a / 6.28318 + uT * .014) * 24., g = floor(A), u = abs(fract(A) - .5), junta = smoothstep(.5 - .035 / max(r, .12), .5 - .012 / max(r, .12), u) * step(.3, r), claro = .5 + .5 * sin(g * 2.4 + uT * .5), aro = max(raya(r - .3, .012), raya(r - .62, .009));
  float oro = haz * (.34 + .13 * claro * step(.3, r) + .16 * (1. - r)) * (1. - junta * .5) + haz * aro * .22;
  // cegando: el fondo casi blanco, olas que salen del medio y rayos finos que corren; el borde, filoso
  float ola = .5 + .5 * sin(r * 15. - uT * 8.), rayo = pow(abs(sin(a * 9. + uT * 1.7) * sin(a * 14. - uT * 2.6)), 3.), filo = smoothstep(.86, .985, r) * adentro;
  float luz = adentro * (.44 + .08 * ola * (1. - r) + .16 * smoothstep(.7, 0., r) + .24 * rayo * smoothstep(1., .25, r) + .62 * filo) * (1. - junta * .4) * (.97 + .03 * sin(uT * 11.)) + adentro * aro * .2;
  float sombra = smoothstep(1.21, 1.06, r) * smoothstep(.95, 1.03, r);
  vec3 c = vec3(${ORO}) * oro * uAl + vec3(1., .96, .82) * luz * uCi; float tapa = min(.9, uCi * adentro * .55 + sombra * (.34 * uCi + .2 * uAl));
  // a oscuras: tierra apagada, y del disco quedan las juntas
  float o = uOs * (1. - smoothstep(.72, 1.12, r)); c = c * (1. - o) + vec3(.045, .042, .055) * o * .7 + vec3(.2, .13, .06) * o * max(junta * .5, aro) * (.7 + .3 * sin(uT * 1.3 + g)); tapa = max(tapa, o * .7);
  // de quién es, y afuera, fino, cuánta luz queda: arranca al norte y se va acabando
  float ve = max(uAl, uCi), aroD = raya(r - 1.02, mix(.03, .045, uCi)) * ve, aroQ = raya(r - 1.13, .011) * ve * (fract(atan(vP.x, -vP.y) / 6.28318 + 1.) < uQueda ? 1. : .28); c = mix(mix(c, uDuenio, aroD), uCuenta, aroQ); tapa = max(tapa, max(aroD, aroQ));
  gl_FragColor = vec4(c, tapa);
}`;
const AIRE_V = 'attribute vec4 aQ, aC; varying vec4 vQ, vC; void main() { vQ = aQ; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
/** `aQ`: dónde del cuadro (u, v) · qué es: 0 hilo, 1 resplandor del borde, 2 destello, 3 mota · y, del hilo, los metros recorridos */
const AIRE_F = `
uniform float uT; varying vec4 vQ, vC;
void main() {
  float u = vQ.x, v = vQ.y, k;
  if (vQ.z < .5) { float polvo = .72 + .28 * sin(vQ.w * .33 - uT * 7.) * sin(vQ.w * .13 - uT * 3.1), abre = smoothstep(.5, 1., u); k = (exp(-v * v * 5.) * .34 * polvo + exp(-v * v * 60.) * .5 * (1. - abre)) * smoothstep(1., .72, abs(v)) * smoothstep(0., .02, u) * (1. - .55 * abre) * smoothstep(1., .9, u); }
  else if (vQ.z < 1.5) k = pow(1. - v, 2.4) * (.8 + .2 * sin(u * 3. + uT * 2.));
  else if (vQ.z < 2.5) { vec2 q = abs(vec2(u, v)); float r = length(q); k = (.055 / (q.x + .05) * pow(max(0., 1. - q.y), 3.) + .055 / (q.y + .05) * pow(max(0., 1. - q.x), 3.)) * .8 + exp(-r * r * 34.) * .8; k *= smoothstep(1., .6, r); }
  else k = exp(-dot(vec2(u, v), vec2(u, v)) * 5.);
  gl_FragColor = vec4(vC.rgb * k * vC.a, 0.);
}`;

class Luz {
  constructor(motor, mapa) {
    this.motor = motor; this.mapa = mapa; this.U = { uT: { value: 0 }, uAl: { value: 0 }, uCi: { value: 0 }, uOs: { value: 0 }, uQueda: { value: 1 }, uDuenio: { value: new THREE.Color() }, uCuenta: { value: new THREE.Color() }, uDe: { value: Array.from({ length: HILOS }, () => new THREE.Vector3()) } }; const F = (n, k) => new THREE.BufferAttribute(new Float32Array(n * k), k), n = AROS.length * (GAJOS + 1), g = new THREE.BufferGeometry(), I = [], w = GAJOS + 1;
    g.setAttribute('position', F(n, 3)); g.setAttribute('aP', F(n, 2)); AROS.forEach((r, j) => { for (let i = 0; i <= GAJOS; i++) { const a = (i / GAJOS) * 2 * PI; g.attributes.aP.setXY(j * w + i, cos(a) * r, sin(a) * r); if (j && i < GAJOS) { const o = (j - 1) * w + i; if (j > 1) I.push(o, o + w, o + 1); I.push(o + 1, o + w, o + w + 1); } } }); g.setIndex(I);
    this.suelo = this._malla(g, SUELO_V, SUELO_F, 'nas-redondel', 4); const h = new THREE.BufferGeometry(), J = []; for (let i = 0; i < QUADS; i++) J.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); for (const [k, m] of [['position', 3], ['aQ', 4], ['aC', 4]]) { const a = F(QUADS * 4, m); a.setUsage(THREE.DynamicDrawUsage); h.setAttribute(k, a); } h.setIndex(J); this.aire = this._malla(h, AIRE_V, AIRE_F, 'nas-hilos', 8); this.n = 0; this.en = null;
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._l = new THREE.Vector3(); this._m = new THREE.Vector3(); this._x = new THREE.Vector3(); this._y = new THREE.Vector3();
  }
  _malla(g, v, f, nombre, orden) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...TINTA, uniforms: this.U, vertexShader: v, fragmentShader: f })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = orden; m.name = nombre; m.visible = false; this.motor.escena.add(m); return m; }
  /** Apoya el redondel en el terreno; sólo si se corrió. */
  apoya(x, z) { if (this.en && this.en[0] === x && this.en[1] === z) return; this.en = [x, z]; const { position: p, aP } = this.suelo.geometry.attributes, H = this.mapa; for (let i = 0; i < p.count; i++) { const X = x + aP.getX(i) * R, Z = z + aP.getY(i) * R; p.setXYZ(i, X, H.alto(X, Z) + 0.08, Z); } p.needsUpdate = true; }
  empieza() { this.n = 0; const c = this.motor.camara; this._x.setFromMatrixColumn(c.matrixWorld, 0); this._y.setFromMatrixColumn(c.matrixWorld, 1); }
  /** Un cuadro de cuatro puntos: [x, y, z, u, v] cada uno. */
  _cuadro(P, que, c, a, s0 = 0, s1 = 0) { if (this.n >= QUADS || a <= 0.003) return; const { position: p, aQ, aC } = this.aire.geometry.attributes, o = this.n++ * 4; P.forEach((q, i) => { p.setXYZ(o + i, q[0], q[1], q[2]); aQ.setXYZW(o + i, q[3], q[4], que, i === 1 || i === 2 ? s1 : s0); aC.setXYZW(o + i, c[0], c[1], c[2], a); }); }
  /** Un hilo de A a B, de frente a la cámara: angosto todo el viaje; en los últimos metros se abre, se afloja y cubre el redondel. */
  hilo(A, B, w0, w1, c, a) {
    const ojo = this.motor.camara.position, d = this._l.subVectors(B, A), L = d.length(); if (L < 1) return; const la = this._a.copy(A).sub(ojo).cross(d).normalize(), lb = this._b.copy(B).sub(ojo).cross(d).normalize(), P = (q, l, w, u) => [-1, 1].map((v) => [q.x + l.x * w * v, q.y + l.y * w * v, q.z + l.z * w * v, u, v]), m = this._m.lerpVectors(A, B, 0.5), lm = la.clone().add(lb).normalize(), [a0, a1] = P(A, la, w0, 0), f = max(0.5, 1 - 13 / L), [m0, m1] = P(m.lerpVectors(A, B, f), lm, w0 + 0.7, 0.5), [b0, b1] = P(B, lb, w1, 1);
    this._cuadro([a0, m0, m1, a1], 0, c, a, 0, L * f); const [mc, bc] = [[m.x, m.y, m.z, 0.5, 0], [B.x, B.y, B.z, 1, 0]]; this._cuadro([m0, b0, bc, mc], 0, c, a, L * f, L); this._cuadro([mc, bc, b1, m1], 0, c, a, L * f, L);   // partido por el medio: si no, donde se abre parece que dobla
  }
  /** De frente a la cámara: un destello o una mota. */
  punto(x, y, z, r, que, c, a) { const X = this._x, Y = this._y; this._cuadro([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (X.x * u + Y.x * v) * r, y + (X.y * u + Y.y * v) * r, z + (X.z * u + Y.z * v) * r, u, v]), que, c, a); }
  /** El resplandor que sube del borde. */
  borde(x, z, alto, c, a) { const H = this.mapa, q = (i) => { const w = (i / PARED) * 2 * PI, X = x + cos(w) * R, Z = z + sin(w) * R; return [X, H.alto(X, Z) + 0.05, Z, w]; }; let p = q(0); for (let i = 1; i <= PARED; i++) { const s = q(i); this._cuadro([[p[0], p[1], p[2], p[3], 0], [s[0], s[1], s[2], s[3], 0], [s[0], s[1] + alto, s[2], s[3], 1], [p[0], p[1] + alto, p[2], p[3], 1]], 1, c, a); p = s; } }
  /** El aro: de qué color, y cuánto le queda al de afuera. Los colores son los de siempre, pasados a como los quiere la pantalla. */
  aro(duenio, cuenta, queda) { const U = this.U; U.uDuenio.value.setRGB(...COLORES[duenio]).convertLinearToSRGB(); U.uCuenta.value.setRGB(...COLORES[cuenta]).convertLinearToSRGB(); U.uQueda.value = queda; }
  termina(t, al, ci, os) { const U = this.U; U.uT.value = t; U.uAl.value = al; U.uCi.value = ci; U.uOs.value = os; this.suelo.visible = al + ci + os > 0.004; const g = this.aire.geometry; this.aire.visible = this.n > 0; g.setDrawRange(0, this.n * 6); if (this.n) for (const k of ['position', 'aQ', 'aC']) g.attributes[k].needsUpdate = true; }
  suelta() { for (const m of [this.suelo, this.aire]) { this.motor.escena.remove(m); m.geometry.dispose(); m.material.dispose(); } }
}

export default class ReinoCeleste extends Vista {
  constructor(d) { super(d); this.luz = new Luz(d.motor, d.mapa); this.esp = new Map(); this.t = 0; this.al = this.ci = this.os = 0; this.nubla = 0; this.modo = null; this.vuelos = []; this._o = new THREE.Vector3(); this._d = new THREE.Vector3(); }
  get color() { return this.b === this.yo ? 'mio' : 'suyo'; }
  /** Dónde se dibuja: en la partida se mueve de a cuatro pasos, y acá va parejo. */
  _sigue(dt) { const X = this.P.propio[this.b]; if (!this.en || hypot(X.x - this.en.x, X.z - this.en.z) > 20) this.en = { x: X.x, z: X.z }; const f = dt > 0 ? min(1, dt * 12) : 0; this.en.x += (X.x - this.en.x) * f; this.en.z += (X.z - this.en.z) * f; return this.en; }

  /** De dónde sale el hilo de ese espejo: del medio de su disco, o de lo alto de lo que no tiene uno (los pueblos). */
  _disco(e) { const P = this.P, x = P.x[e], z = P.z[e], m = P.tipo[e] === T.pueblo ? null : this.edificios?.de.get(e), q = m?.m.partes.find((s) => s.k === 8)?.p, y = this.mapa.alto(x, z); return q ? this._o.set(x + q[0], m.y + q[1], z + q[2]) : this._o.set(x, y + this.piezas.techo(e), z); }
  /** Los discos y las baterías. `apuntan`: los que tienen el redondel a tiro. */
  _espejos(dt, L, apuntan, hambre, parte) {
    const P = this.P, G = this.edificios?.guia; if (!G) return; const k = (v) => 1 - exp(-v * dt), van = new Set();
    for (const e of P.edis[this.b]) {
      const t = P.tipo[e]; if ((t !== T.templo && t !== T.centro) || P.obra[e] < 1) continue; van.add(e); let giro = AL_SOL[0] + 0.3 * sin(this.t * 0.22 + e), echa = AL_SOL[1] + 0.08 * sin(this.t * 0.31 + e * 2), carga = parte; const anda = L.some((s) => s.e === e);
      if (hambre) { giro = AL_SOL[0] + (azar(e) - 0.5) * 1.2; echa = CAIDO; carga = 0; } else if (!anda) { echa = 2.3; carga = 0; } else if (apuntan.has(e)) { const o = this._disco(e), d = this._d.set(this.en.x - o.x, this.mapa.alto(this.en.x, this.en.z) - o.y, this.en.z - o.z).normalize().add(SOL).normalize(); giro = atan2(d.x, d.z); echa = acos(max(-1, min(1, d.y))); }
      const s = this.esp.get(e) ?? { v: [giro, echa, carga, 0], w: 0 }; if (!this.esp.has(e)) this.esp.set(e, s); const f = k(hambre ? 1.5 : 3.6), v = s.v; v[0] += vuelta(giro - v[0]) * f; v[1] += (echa - v[1]) * f; v[2] += (carga - v[2]) * k(hambre ? 2 : 6); s.w += ((hambre || !anda ? 0 : apuntan.has(e) ? 0.12 : 0.45) - s.w) * k(1.6); v[3] = (v[3] + s.w * dt) % (2 * PI); G.set(e, v);
    }
    for (const e of this.esp.keys()) if (!van.has(e)) { this.esp.delete(e); G.delete(e); }
  }
  /* ---------- los Hijos del Cóndor */
  _hora() { return this.P.t + ((this.piezas.alfa ?? 1) - 1) * DT; }
  /** Dónde va a pisar cada uno, con la misma cuenta que hace el núcleo cuando llegan. */
  _lugares(v) { const P = this.P, ya = []; for (let n = 0; n < SON; n++) { const p = P._hueco(T.con, v.x, v.z, ya) ?? v; ya.push({ t: T.con, x: p.x, z: p.z }); } return ya; }
  /** La Nave y los que cuelgan. `solidos` corre antes de que se dibuje la tropa: van en el mismo dibujo que ella (`unidades.sueltas`), y las sogas, en el de los edificios. */
  _naves(t) {
    const P = this.P, b = this.b, U = this.unidades, S = U?.sueltas[b], E = this.edificios, H = this.mapa; if (!S) return; S.length = 0; const van = caen(P, b);
    for (const v of van) if (!this.vuelos.some((q) => q.v === v)) { const e = v.de, l = P.vivo[e] ? { x: P.x[e], z: P.z[e] } : P.mapa.bases[b]; let dx = v.x - l.x, dz = v.z - l.z; const d = hypot(dx, dz) || 1; this.vuelos.push({ v, x: v.x, z: v.z, hora: v.hora, l, d, g: atan2(dx, dz), ux: dx / d, uz: dz / d, L: null }); this.sonido?.propio?.(P.bandos[b].fac, 'nave', v.x, v.z); }
    this.vuelos = this.vuelos.filter((q) => t < q.hora + VUELVE + (van.includes(q.v) ? 9 : 0)); const o = P.mapa.bases[1 - b];
    for (const q of this.vuelos) {
      const falta = q.hora - t, llega = HOJA.cae - BAJAN - 0.3, f = min(1, max(0, (HOJA.cae - falta) / llega)), va = 1 - (1 - f) ** 2.2, s = max(0, -falta), lejos = q.d * (1 - va) - s * s * 7, piso = H.alto(q.x, q.z), y = ALTURA + 7 * (1 - va) + s * s * 1.4 + 0.25 * sin(t * 2.3), x = q.x - q.ux * lejos + y * RX, z = q.z - q.uz * lejos + y * RZ;
      S.push({ t: T.nav, x, y: piso + y, z, g: q.g, ip: f < 1 ? 0.2 * (1 - f) - 0.13 * smooth(f) : 0.16 * min(1, s), ir: 0.03 * sin(t * 1.7), paso: t * 1.2 }); if (falta > BAJAN + 0.2) continue;
      q.L ??= this._lugares(q); const c = cos(q.g), n = sin(q.g), g = atan2(o.x - q.x, o.z - q.z), sube = min(1, s * 1.6), tira = min(1, (BAJAN + 0.2 - falta) / 0.35);
      q.L.forEach((l, k) => {
        const [a, d] = LADOS[k], sx = x + a * c + d * n, sz = z - a * n + d * c, alto = y - 0.6, u = min(1, max(0, (BAJAN - 0.16 * k - falta) / (BAJAN - 0.16 * k))), baja = (alto - 2.4) * (1 - u) ** 1.3, hx = l.x + (sx - l.x) * (baja / alto), hz = l.z + (sz - l.z) * (baja / alto), suelo = H.alto(l.x, l.z);
        if (sube < 1) { const L = hypot(sx - l.x, alto, sz - l.z) * tira * (1 - sube); E?.pieza('NAS_soga', b, sx, piso + alto, sz, { giro: atan2(l.x - sx, l.z - sz), tx: -atan2(hypot(sx - l.x, sz - l.z), alto), ey: L, alza: 0, sombra: false }); }
        if (falta > 0 && u > 0) { S.push({ t: T.con, x: hx, y: suelo + baja, z: hz, g, ip: 0.1 * (1 - u) * sin(t * 3 + k), ir: 0.08 * sin(t * 2.4 + k * 2) }); this._capa(hx, suelo + baja, hz, g, 0, this._esc() * CUELLO[1], -0.9 * (1 - u) - 0.1, k); }
      });
    }
  }
  _esc() { return (this._lote ??= this.unidades?.lotes?.[this.b]?.[T.con])?.esc ?? 1.5; }
  /** La capa, colgada de ese lugar: `echa` es cuánto vuela para atrás. */
  _capa(x, y, z, g, dx, alto, echa, i, dz = 0) { const e = this._esc(), s = sin(g), c = cos(g); this.edificios?.pieza('NAS_capa', this.b, x + dx * c + dz * s, y + alto, z - dx * s + dz * c, { giro: g, tx: max(-1.3, echa) * -1 + 0.05 * sin(this.t * 5 + i * 2.1), tz: 0.04 * sin(this.t * 3.1 + i), esc: e }); }
  /** La de cada uno que anda por el campo. El modelo trae, por cuadro, el giro y el corrimiento de cada hueso: con el del pecho la capa va pegada al hombro aunque corra, se arrodille o apunte. */
  _capas() {
    const P = this.P, U = this.unidades, b = this.b; if (!U) return; let l = null;
    for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a]; if (P.tipo[i] !== T.con || P.fuera[i] || !U.esta[i]) continue; l ??= U.lotes[b]?.[U.con[b][T.con]]; if (!l?.m.D) return; const m = l.m, h = (m.pecho ??= max(0, m.partes.indexOf(1))), W = m.huesos * 8, de = (f) => { const o = f * W + h * 8, D = m.D, [x, y, z, w] = [D[o], D[o + 1], D[o + 2], D[o + 3]], [u, v, k] = CUELLO, p = y * k - z * v, q = z * u - x * k, r = x * v - y * u; return [u + 2 * (w * p + y * r - z * q) + D[o + 4], v + 2 * (w * q + z * p - x * r) + D[o + 5], k + 2 * (w * r + x * q - y * p) + D[o + 6]]; };
      const A = de(U.f0[i] | 0), B = de(U.f1[i] | 0), k = U.mez[i], e = l.esc, [px, py, pz] = [0, 1, 2].map((j) => (A[j] + (B[j] - A[j]) * k) * e), v = U.v[i]; this._capa(U.x[i], U.y[i], U.z[i], U.g[i] + U.tor[i] * 0.6, -px, py, -0.1 - min(0.85, v * 0.13), i, -pz);
    }
  }
  solidos() { this._naves(this._hora()); this._capas(); }
  evento(e) { if (e.q === 'aviso' && e.clase === 'propio' && e.de === this.b && e.clave === 'pisan' && this.fx) for (let k = 0; k < SON; k++) this.fx._sale(this.fx.t, e.x + LADOS[k][0], e.z + LADOS[k][1]); }
  /** Dónde caen y cuánto falta, para los dos; y a su dueño, hasta cuándo esa Pista no saca nada. */
  _cielo() {
    const P = this.P, b = this.b, p = this.piezas, c = this.color, t = this._hora(); for (const v of caen(P, b)) { const f = max(0, v.hora - t); p.circulo(v.x, v.z, 5, { color: c, grosor: 0.35, parte: min(1, 1 - f / HOJA.cae) }); p.circulo(v.x, v.z, 5, { color: c, grosor: 0.12, a: 0.5 }); p.marca(v.x, v.z, 1.6, { color: c }); p.numero(v.x, v.z, f, { color: c }); }
    if (P.propio[b].caen) for (const e of P.edis[b]) { const h = ocupada(P, e); if (h) p.reloj(e, h, { color: b === this.yo ? 'ambar' : 'gris', parte: 1 - (h - t) / HOJA.quieta }); }
  }

  /** Lo que se oye al cambiar: se prende, encandila, se corta o se vacía. */
  _suena(modo, x, z) { if (this.modo !== null && modo !== this.modo) { const q = modo === 9 ? 'hambre' : modo >= CIEGA ? (this.modo >= CIEGA ? '' : 'ciega') : modo ? 'prende' : this.modo === 9 ? '' : 'corta'; if (q) this.sonido?.propio?.(this.P.bandos[this.b].fac, q, x, z); } this.modo = modo; }

  actualiza(_a, dt) {
    this.ubica = false; this.t += dt; const P = this.P, b = this.b, X = P.propio[b], p = this.piezas, L = espejos(P, b), { x, z } = this._sigue(dt), c = this.color, luz = this.luz, techo = techoDe(P, b) || 1, hambre = X.hasta > P.t, ciega = X.modo >= CIEGA, encima = ciega && llego(X), k = (v) => 1 - exp(-v * dt);
    // apunta el que junta y llega; si no llega ninguno, el más cercano de los que sólo pasan la luz
    const llegan = L.filter((s) => hypot(s.x - x, s.z - z) <= s.r + 1), dan = llegan.filter((s) => s.guarda), salen = !X.modo ? [] : dan.length ? dan : llegan.sort((s, q) => hypot(s.x - x, s.z - z) - hypot(q.x - x, q.z - z)).slice(0, 1);
    this._suena(hambre ? 9 : ciega && !encima ? ALUMBRA : X.modo, x, z); this._espejos(dt, L, new Set(salen.map((s) => s.e)), hambre, X.luz / techo);
    this.al += ((X.modo && !encima ? 1 : 0) - this.al) * k(7); this.ci += ((encima ? 1 : 0) - this.ci) * k(9); this.os += ((hambre ? 1 : 0) - this.os) * k(hambre ? 2.2 : 1.2); this.nubla = this.os;
    // el pozo de luz, los hilos y lo que flota
    luz.empieza(); luz.apoya(x, z); const y = this.mapa.alto(x, z), da = max(this.al, this.ci), tono = [0, 1, 2].map((i) => ORO[i] + (BLANCO[i] - ORO[i]) * this.ci), U = luz.U.uDe.value, B = this._d2 ??= new THREE.Vector3();
    if (salen.length) this.salian = salen.map((s) => s.e); U.forEach((u) => { u.z = 0; });
    if (da > 0.01) {
      (this.salian ?? []).slice(0, HILOS).forEach((e, i) => { if (!P.vivo[e]) return; const A = this._disco(e), l = hypot(A.x - x, A.z - z) || 1; U[i].set((A.x - x) / l, (A.z - z) / l, 1); B.set(x, y + 0.4, z); luz.hilo(A, B, 0.9 + this.ci * 0.5, 4.2, tono, this.al * 0.62 + this.ci); this._brillo(e, A, tono); });
      luz.borde(x, z, 1.7 + this.ci * 2.6, tono, this.al * 0.26 + this.ci * 0.4);
      for (let i = 0; i < 22; i++) { const v = 0.1 + azar(i) * 0.09, f = (this.t * v + azar(i + 50)) % 1, n = Math.floor(this.t * v + azar(i + 50)), r = R * 0.92 * Math.sqrt(azar(i * 7 + n * 13)), a = azar(i * 3 + n * 5) * 2 * PI, u = x + cos(a) * r, w = z + sin(a) * r; luz.punto(u, this.mapa.alto(u, w) + 0.3 + f * 5.5, w, 0.24, 3, tono, this.al * sin(f * PI) * 0.85); }
    }
    this._cielo(); this._marcas(X, L, x, z, c, { hambre, ciega, encima, techo }); luz.termina(this.t, this.al, this.ci, this.os);
  }
  /** El destello del disco que refleja: entero si se le ve la cara; de atrás, sólo lo que asoma por el borde. */
  _brillo(e, A, tono) {
    const v = this.esp.get(e)?.v, o = this.luz.motor.camara.position, h = hypot(o.x - A.x, o.y - A.y, o.z - A.z), q = [(o.x - A.x) / h, (o.y - A.y) / h, (o.z - A.z) / h], cara = v ? q[0] * sin(v[1]) * sin(v[0]) + q[1] * cos(v[1]) + q[2] * sin(v[1]) * cos(v[0]) : 1, f = cara > 0 ? 3 : -2.2, a = (this.al * 0.55 + this.ci) * (0.88 + 0.12 * sin(this.t * 5 + e));
    this.luz.punto(A.x + q[0] * f, A.y + q[1] * f, A.z + q[2] * f, (cara > 0 ? 3 + 1.4 * cara : 4.6) + this.ci * 1.8, 2, tono, a * (cara > 0 ? 0.45 + 0.55 * cara : 1.3));
  }
  /** Lo que dice de quién es, adónde va, cuánto queda y a cuántos agarró. */
  _marcas(X, L, x, z, c, { hambre, ciega, encima, techo }) {
    const P = this.P, b = this.b, p = this.piezas; this.senala = null; if (hambre) { for (const s of L) if (s.guarda) p.reloj(s.e, X.hasta, { color: 'gris' }); p.circulo(x, z, R, { color: 'gris', a: 0.55, raya: 1.5 }); return; }
    if (!X.modo) { if (X.usada > 0) p.circulo(x, z, R, { color: 'gris', a: 0.55, raya: 2.5 }); if (X.campo >= 0) p.circulo(x, z, R - 1.2, { color: 'ambar', a: 0.75, parte: X.luz / techo, grosor: 0.24 }); return; }   // con el campo esperando, cuánto falta para que vuelva sola
    this.luz.aro(c, X.modo === FONDO ? 'naranja' : 'ambar', X.luz / techo);
    if (hypot(X.dx - x, X.dz - z) > LEJOS) { p.circulo(X.dx, X.dz, R, { color: c, a: 0.55, raya: 2 }); p.camino([[x, z], [X.dx, X.dz]], { color: c, a: 0.4 }); }
    if (!encima) return; const A = (b === this.yo ? aLaVista : adentro)(P, b, X.x, X.z); this.senala = new Set(A); if (A.length) p.cartel(x, z, String(A.length), { color: c, alto: 6.5, talla: 1.7 });
    for (const i of A) { const [u, w] = p.donde(i), f = this.t * 1.7 + azar(i) * 6; const y = this.mapa.alto(u, w) + min(p.techo(i), 9) * 0.8, o = this.luz.motor.camara.position, h = hypot(o.x - u, o.y - y, o.z - w), q = P.tipo[i] && F.radio[P.tipo[i]] > 1.5 ? 3.2 : 2.3; this.luz.punto(u + ((o.x - u) / h) * 2, y + ((o.y - y) / h) * 2, w + ((o.z - w) / h) * 2, q + 0.5 * sin(f * 2), 2, BLANCO, this.ci * (1.15 + 0.2 * sin(f * 3))); }
  }

  /** Al apuntar: hasta dónde llega cada espejo, el redondel que saldría y, si va a encandilar, los que quedan adentro. */
  fantasma(o, no) {
    if (o?.v === 'salto' && o.x !== undefined) { const p = this.piezas, c = no ? 'suyo' : 'mio'; p.circulo(o.x, o.z, 5, { color: c, grosor: 0.4 }); p.marca(o.x, o.z, 2, { color: c }); return true; }
    if (!o || o.v !== 'luz' || o.x === undefined) return; const P = this.P, b = this.b, p = this.piezas, L = espejos(P, b), lejos = no === 'alcance';
    for (const s of L) p.circulo(s.x, s.z, s.r, { color: lejos ? 'ambar' : 'claro', a: lejos ? 0.8 : 0.35, raya: 6, grosor: 0.4 }); const c = no ? 'suyo' : o.k === CIEGA ? 'naranja' : 'mio'; p.circulo(o.x, o.z, R, { color: c, grosor: 0.45 });
    if (!no && o.k === CIEGA) { p.marca(o.x, o.z, R * 0.62, { color: 'naranja' }); for (const i of aLaVista(P, b, o.x, o.z)) p.aro(i, { color: 'naranja' }); }
    if (!no && o.k === ALUMBRA) for (const s of L) if (s.guarda && hypot(s.x - o.x, s.z - o.z) <= s.r) p.camino([[s.x, s.z], [o.x, o.z]], { color: 'claro', a: 0.3 }); return true;
  }
  /** Al ubicar un Templo: las dos lomas donde también entra, y hasta dónde llegarían sus espejos desde ahí. */
  obra(o) { if (o.tipo !== 'templo') return; this.ubica = true; const P = this.P, b = this.b, p = this.piezas, alto = enLoma(P, b, o.x, o.z); for (const l of lomasDe(P, b)) p.circulo(l.x, l.z, l.r, { color: 'ambar', grosor: 0.5 }); p.circulo(o.x, o.z, alto ? HOJA.altura : HOJA.alcance, { color: alto ? 'ambar' : 'claro', a: 0.5, raya: 6, grosor: 0.4 }); }
  radar(r) {
    const P = this.P, X = P.propio[this.b]; for (const v of caen(P, this.b)) r.punto(v.x, v.z, { color: this.color, r: 4 }); if (this.ubica) for (const l of lomasDe(P, this.b)) r.punto(l.x, l.z, { color: 'ambar', r: 4 }); if (X.hasta > P.t || (!X.modo && !X.usada)) return; const L = [], c = X.modo ? this.color : 'gris'; for (let k = 0; k <= 16; k++) L.push([X.x + cos((k * PI) / 8) * R, X.z + sin((k * PI) / 8) * R]); r.linea(L, { color: c, raya: !X.modo }); if (X.modo >= CIEGA) r.punto(X.x, X.z, { color: c, r: 4 });
  }
  suelta() { if (this.unidades) this.unidades.sueltas[this.b].length = 0; for (const e of this.esp.keys()) this.edificios?.guia.delete(e); this.luz.suelta(); }
}
