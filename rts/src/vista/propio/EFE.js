/**
 * El Imperio en el campo. Lo ven los dos, porque el otro tiene que saber qué pisar y contra qué no tirar de lejos. Se lee sin cartel:
 *   el plantín     tierra removida y dieciséis arbolitos en hilera, claros y ralos, adentro de un cuadrado cortado del color de quien lo plantó, con el reloj de lo que le falta: es lo que se pisa
 *   el monte       de golpe, un manchón cerrado y oscuro, distinto del monte del mapa, que es suelto y de colores. Con el borde fino de su dueño. Cuando lo voltean, los árboles se acuestan
 *   el tapado      una hoja arriba de cada uno que está tirando desde adentro: a ése, de lejos, le entra la mitad
 *   la cuadrilla   el lugar que está cavando cada uno, que se va llenando, y un capataz parado al lado, que mira
 *   el Carpincho   la manguera puesta de su tanque a la máquina que arregla, con el agua que corre, y en la máquina, vapor
 * Los árboles son los mismos del campo (vista/campo/plantas.js: la forma y la pintura se toman de los que ya están en la escena), en otro color y repetidos de a uno por forma. No se baja nada y no hay luces.
 */
import * as THREE from 'three';
import { Vista, COLORES } from './piezas.js';
import { F, T, LADO, CELDA } from '../../nucleo/datos.js';
import { HOJA, CAVA, VA, montes, cuadrilla, tapado, tanda } from '../../nucleo/propio/EFE.js';
import { PLANTIN, CRECIDO } from '../../nucleo/propio/reglas.js';
import { C } from '../fx/texturas.js';
import { az, R } from '../fx/paleta.js';

const { sin, cos, min, max, hypot, atan2, PI } = Math, azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const MEDIO = (LADO.monte * CELDA) / 2, FILA = 4, SALTO = 1.1, CAE = 1.4, HOJAS = 160, GRANDE = 34, TRAMOS = 14, MANGUERAS = 8, VERDE = [[0.33, 0.5, 0.115], [0.3, 0.46, 0.13], [0.36, 0.42, 0.1]], BROTE = [0.27, 0.62, 0.34], TIERRA = 0x574230;   // árboles por lado · segundos que tarda en cerrarse y en caerse · cuántas hojas, de qué alto, en puntos de una pantalla de 1080, y cuántos tramos de manguera, como mucho · los verdes del monte, oscuros a propósito (tono, cuánto y luz), y el del plantín
const FORMAS = ['lenga0', 'lenga1', 'lenga2', 'mata0'], SOBRA = 1.28;      // cuánto se pasa del cuadrado: entre dos montes pegados no se ve la calle
const EU = new THREE.Euler(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), K = new THREE.Color(), FR = new THREE.Frustum(), BOLA = new THREE.Sphere(new THREE.Vector3(), 26);   // los metros de un monte, con lo que se asoman las copas y lo que se estira la sombra

/** La hoja, de un metro de alto y parada: el borde y la nervadura, oscuros, y lo de adentro del color que lleve. */
function hoja() {
  const P = [], C = [], pinta = (L, c) => { for (const g of THREE.ShapeUtils.triangulateShape(L, [])) for (const k of g) { P.push(L[k].x, L[k].y, 0); C.push(c, c, c); } }, borde = (k, m = 0) => { const L = []; for (let i = 0; i < 24; i++) { const t = i / 24, u = t < 0.5 ? t * 2 : 2 - t * 2, w = sin(PI * u ** 0.8) * 0.3 * (1 + 0.12 * sin(u * 25)); L.push(new THREE.Vector2((t < 0.5 ? 1 : -1) * (w * k + m), (u - 0.5) * k * 0.9 + 0.05)); } return L; };
  pinta(borde(1, 0.07), 0.03); pinta(borde(0.9), 1); const tira = (x0, y0, x1, y1, g) => { const d = hypot(x1 - x0, y1 - y0), a = ((y1 - y0) / d) * g, b = (-(x1 - x0) / d) * g; pinta([new THREE.Vector2(x0 + a, y0 + b), new THREE.Vector2(x1, y1), new THREE.Vector2(x0 - a, y0 - b)], 0.06); }; tira(0, -0.62, 0, 0.36, 0.055); for (const [y, l] of [[-0.18, 0.2], [0.04, 0.2]]) for (const s of [1, -1]) tira(0, y, s * l, y + 0.15, 0.03);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

export default class Imperio extends Vista {
  constructor(d) {
    super(d); Object.assign(this, { t: 0, senala: new Set(), dibuja: new Set([T.monte]), pisos: new Set(['monte']), de: new Map(), caen: [], tapan: [] }); const g = (this.grupo = new THREE.Group()); g.name = 'efe'; d.motor.escena.add(g); const campo = d.motor.escena.getObjectByName('plantas'); this.lotes = [];
    const pone = (geo, mat, n, sombra, nombre) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, K.set(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; m.count = 0; m.visible = false; m.name = nombre; g.add(m); return m; };
    FORMAS.forEach((k) => { const o = campo?.getObjectByName(k); if (!o) return; const m = pone(o.geometry, o.material, 30 * FILA * FILA, true, `efe-${k}`), u = o.geometry.userData.sombra; if (o.geometry.index && u < o.geometry.index.count) { m.onBeforeShadow = () => o.geometry.setDrawRange(0, u); m.onAfterShadow = () => o.geometry.setDrawRange(0, Infinity); } this.lotes.push(m); });
    const redondel = new THREE.CircleGeometry(1.2, 14).rotateX(-PI / 2); this.tierra = pone(redondel, new THREE.MeshLambertMaterial({ color: TIERRA, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 12 * FILA * FILA, false, 'efe-tierra');
    this.hojas = pone(hoja(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, toneMapped: false, fog: false, side: THREE.DoubleSide }), HOJAS, false, 'efe-hojas'); this.hojas.renderOrder = 88; this.hojas.receiveShadow = false;
    this.goma = pone(new THREE.CylinderGeometry(0.13, 0.13, 1, 6).rotateX(PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.75 }), MANGUERAS * TRAMOS, true, 'efe-manguera');
  }
  get color() { return this.b === this.yo || (this.yo < 0 && !this.b) ? 'mio' : 'suyo'; }
  _pon(m, x, y, z, q, sx, sy, sz, c) { if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count, M4.compose(V.set(x, y, z), q, S.set(sx, sy, sz))); m.setColorAt(m.count++, c); }

  /** ¿Se ve desde donde está la cámara, él o su sombra? Con treinta montes en pie, casi todos están afuera de la pantalla, y repetidos de a uno por forma la placa los dibujaría igual. */
  _mira() { const c = this.motor.camara; c.updateMatrixWorld(); FR.setFromProjectionMatrix(M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem); }
  _seVe(x, z) { BOLA.center.set(x, this.piezas.mapa.alto(x, z) + 3, z); return FR.intersectsSphere(BOLA); }
  /** Los árboles de un monte: siempre los mismos en el mismo lugar. `crece`: de 0 a 1, el plantín; `alto`: de 0 a 1, cuánto se cerró · `cae`: de 0 a 1, cuánto se acostó. */
  _arboles(e, x, z, crece, alto, cae = 0, giro = 0) {
    const L = this.lotes, n = L.length; if (!n) return; const H = this.piezas.mapa, paso = ((2 * MEDIO) / FILA) * (1 + (SOBRA - 1) * alto), brote = 1 - alto;
    for (let k = 0; k < FILA * FILA; k++) {
      const s = e * 31 + k * 7, i = (k % FILA) - (FILA - 1) / 2, j = Math.floor(k / FILA) - (FILA - 1) / 2, X = x + i * paso + (azar(s) - 0.5) * 1.7 * alto, Z = z + j * paso + (azar(s + 3) - 0.5) * 1.7 * alto, y = H.alto(X, Z), esc = brote * (0.13 + 0.17 * crece + 0.05 * azar(s + 5)) + alto * (0.82 + 0.3 * azar(s + 9)); K.setHSL(...(alto > 0.5 ? VERDE[(s + k) % 3] : BROTE)); if (alto > 0.5) K.multiplyScalar(0.85 + 0.35 * azar(s + 1));
      Q.setFromEuler(EU.set(0, azar(s + 2) * 6.283, 0)); if (cae) { W.set(cos(giro), 0, -sin(giro)); Q.premultiply(Q2.setFromAxisAngle(W, cae * 1.5 * (0.85 + 0.3 * azar(s + 4)))); } this._pon(L[(s + k * 3) % min(3, n)], X, y - 0.05 - (cae > 0.8 ? (cae - 0.8) * 4 : 0), Z, Q, esc, esc * (1 + 0.12 * azar(s + 6)), esc, K);
      if (alto > 0.6 && !cae && k % 2 && L[3]) { K.setHSL(0.3, 0.45, 0.1); this._pon(L[3], X + paso * 0.45, H.alto(X + paso * 0.45, Z + paso * 0.4), Z + paso * 0.4, Q, 1.9, 1.7, 1.9, K); }
      if (!alto && !cae) { K.set(0xffffff); this._pon(this.tierra, X, y + 0.05, Z, Q.setFromEuler(EU.set((H.alto(X, Z + 1) - H.alto(X, Z - 1)) / 2, 0, -(H.alto(X + 1, Z) - H.alto(X - 1, Z)) / 2)), 1, 1, 1, K); }
    }
  }

  solidos(_alfa, dt) {
    const P = this.P, b = this.b, U = this.unidades; this.t += dt; this.senala.clear(); if (U) U.sueltas[b].length = 0; const todos = [...this.lotes, this.tierra, this.hojas, this.goma]; for (const m of todos) m.count = 0; this._mira();
    const van = new Set(); for (const e of montes(P, b)) {
      van.add(e); let r = this.de.get(e); if (!r || r.gen !== P.gen[e]) { r = { gen: P.gen[e], x: P.x[e], z: P.z[e], alto: P.marca[e] === CRECIDO && this.t > 0.5 ? 1 : 0, crece: 0 }; this.de.set(e, r); }
      if (P.marca[e] === CRECIDO) { if (r.alto < 1) { if (!r.alto) this._suena('crece', r.x, r.z); r.alto = min(1, r.alto + dt / SALTO); } } else r.crece = min(1, max(0, 1 - (P.vence[e] - P.t) / HOJA.crece)); if (!this._seVe(r.x, r.z)) continue; const a = r.alto; this._arboles(e, r.x, r.z, r.crece, a ? 1 - (1 - a) ** 3 + 0.08 * sin(a * PI) : 0);
    }
    for (const [e, r] of this.de) if (!van.has(e)) { this.de.delete(e); if (this.t > 0.5) { this.caen.push({ ...r, e, k: 0 }); if (this.caen.length > 8) this.caen.shift(); if (r.alto) this._suena('cae', r.x, r.z); this._polvo(r.x, r.z); } }
    this.caen = this.caen.filter((r) => (r.k += dt / CAE) < 1.4); for (const r of this.caen) this._arboles(r.e, r.x, r.z, r.crece, r.alto, min(1, r.k * r.k), azar(r.e) * 6.28);
    this._cuadrillas(U); this._tapados(); this._mangueras(dt); for (const m of todos) { m.visible = m.count > 0; if (!m.count) continue; for (const a of [m.instanceMatrix, m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } }
  }
  _polvo(x, z) { const f = this.fx; if (!f?.humo) return; for (let k = 0; k < 10; k++) f.humo.pon(f.t, x + az(-MEDIO, MEDIO), this.piezas.mapa.alto(x, z) + 0.6, z + az(-MEDIO, MEDIO), az(-1, 1), az(0.8, 2), az(-1, 1), az(0.9, 1.6), 0.8, az(2.2, 3.4), 1.2, 1.2, C.humo + (R() * C.humos | 0), 0, [0.55, 0.47, 0.34], 0.5); }
  _suena(k, x, z) { this.sonido?.propio?.('EFE', k, x, z); }
  /** El capataz: parado al lado, mirando a los que cavan, con el arma baja. */
  _cuadrillas(U) {
    const P = this.P, b = this.b; if (!U) return; for (const r of P.propio[b].rumbos ?? []) { const L = cuadrilla(P, b, r.n).filter((i) => !P.fuera[i]); if (!L.length) continue; const i = L.reduce((m, j) => (j < m ? j : m)), x = U.x[i], z = U.z[i], B = P.mapa.bases[1 - b], l = hypot(B.x - x, B.z - z) || 1, X = x - ((B.x - x) / l) * 3.4, Z = z - ((B.z - z) / l) * 3.4, v = (this.cap ??= new Map()).get(r.n) ?? { x: X, z: Z, paso: 0 }; if (!U.esta[i]) continue;
      const dx = X - v.x, dz = Z - v.z, d = hypot(dx, dz), k = d > 30 ? 1 : d > 0.6 ? min(1, (F.v[T.obr] * 1.15 * this.dt) / d) : 0; v.x += dx * k; v.z += dz * k; v.paso = k ? (v.paso || 0.01) + d * k : 0; this.cap.set(r.n, v); U.sueltas[b].push({ t: T.fus, x: v.x, y: this.piezas.mapa.alto(v.x, v.z), z: v.z, g: k ? atan2(dx, dz) : atan2(x - v.x, z - v.z), ip: 0, ir: 0, paso: v.paso || undefined }); }
  }
  /** Una hoja arriba de cada tapado, siempre del mismo tamaño en la pantalla, en lugar del escudo de los que están a cubierto (`conSena`, vista/marcas.js). */
  _tapados() {
    const P = this.P, b = this.b, c = this.motor.camara, L = P.lista[b], p = this.piezas, S = (p.m.conSena ??= new Set()); for (const i of this.tapan) S.delete(i); this.tapan.length = 0; if (!P.enPiso.size) return; const f = (2 * Math.tan((c.fov * PI) / 360)) / 1080; K.setRGB(...COLORES[this.color]);
    for (let a = 0; a < P.cuantas[b]; a++) { const i = L[a]; if (!tapado(P, i)) continue; this.tapan.push(i); S.add(i); const [x, z] = p.donde(i), y = p.mapa.alto(x, z) + 4.4, s = f * hypot(c.position.x - x, c.position.y - y, c.position.z - z) * GRANDE; Q.copy(c.quaternion).multiply(Q2.setFromEuler(EU.set(0, 0, -0.5 + 0.06 * sin(this.t * 1.9 + i)))); this._pon(this.hojas, x, y, z, Q, s, s, s, K); }
  }
  /** La manguera, del carretel del Carpincho a la máquina, colgada y con el agua que la infla al pasar. */
  _mangueras(dt) {
    const P = this.P, U = this.unidades, fx = this.fx, H = this.piezas.mapa; if (!U) return; for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = P.lista[this.b][a], j = P.lazo[i] - 1; if (P.tipo[i] !== T.cpi || j < 0) continue; this.senala.add(i); if (!P.vivo[j] || !U.esta[i]) continue; const g = U.g[i], dx = U.x[j] - U.x[i], dz = U.z[j] - U.z[i], l = hypot(dx, dz) || 1, lado = dx * cos(g) - dz * sin(g) >= 0 ? 1 : -1;
      const x0 = U.x[i] + cos(g) * lado * 1.35 - sin(g) * 2.4, z0 = U.z[i] - sin(g) * lado * 1.35 - cos(g) * 2.4, y0 = (U.y?.[i] ?? H.alto(x0, z0)) + 2, r = F.radio[P.tipo[j]] * 0.55, x1 = U.x[j] - (dx / l) * r, z1 = U.z[j] - (dz / l) * r, y1 = H.alto(x1, z1) + 1.7, ox = (-dz / l) * lado * 1.2, oz = (dx / l) * lado * 1.2;
      const en = (u) => { const c = sin(u * PI), X = x0 + (x1 - x0) * u + ox * sin(u * 2 * PI) * 0.8 + ox * c, Z = z0 + (z1 - z0) * u + oz * sin(u * 2 * PI) * 0.8 + oz * c; return [X, max(H.alto(X, Z) + 0.18, y0 + (y1 - y0) * u - 2.3 * c), Z]; }; let p = en(0);
      for (let k = 1; k <= TRAMOS; k++) { const q = en(k / TRAMOS), d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); W.set((q[0] - p[0]) / d, (q[1] - p[1]) / d, (q[2] - p[2]) / d); Q.setFromUnitVectors(Z1, W); const o = max(0, sin(k * 1.35 - this.t * 9)) ** 4, e = 1.15 + 0.75 * o; K.setRGB(0.72 + 0.1 * o, 0.2 + 0.32 * o, 0.05 + 0.5 * o); this._pon(this.goma, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Q, e, e, d * 1.06, K); p = q; }
      if (fx?.humo && dt > 0 && R() < dt * 9) fx.humo.pon(fx.t, x1 + az(-0.8, 0.8), y1 + 0.2, z1 + az(-0.8, 0.8), az(-0.5, 0.5), az(1.2, 2.2), az(-0.5, 0.5), az(0.7, 1.2), 0.3, az(1.2, 1.9), 1.2, 1.2, C.humo + (R() * C.humos | 0), 0, [0.86, 0.93, 0.98], 0.5);
    }
  }

  /* ---------- lo que se pinta en el suelo, los relojes y el radar */
  actualiza(_a, dt) {
    this.dt = dt; const P = this.P, b = this.b, p = this.piezas, c = this.color; for (const e of montes(P, b)) { const x = P.x[e], z = P.z[e]; if (P.marca[e] === PLANTIN) { this._borde(x, z, c, 0.85, 2); p.reloj(e, P.vence[e], { color: b === this.yo ? 'claro' : 'ambar', parte: 1 - (P.vence[e] - P.t) / HOJA.crece }); } else this._borde(x, z, c, 0.5, 0, 1.2); }
    for (const r of P.propio[b].rumbos ?? []) {
      const L = cuadrilla(P, b, r.n); for (const i of L) if (P.fase[i] >= VA && !P.fuera[i]) { const v = P.fase[i] === CAVA ? P.espera[i] / HOJA.cava : 0; this._borde(P.lx[i], P.lz[i], c, 0.5, 1); if (v) p.circulo(P.lx[i], P.lz[i], 3, { color: c, parte: v, grosor: 0.5 }); } if (b !== this.yo || !L.length) continue; const [x, z] = p.donde(L[0]); if (hypot(x - r.x, z - r.z) > HOJA.llega) { p.camino([[x, z], [r.x, r.z]], { color: 'mio', a: 0.35 }); p.marca(r.x, r.z, 3, { color: 'mio', a: 0.7 }); }
    }
  }
  _borde(x, z, c, a, raya, mas = 0) { const h = MEDIO + mas; for (const [q, w, e, r] of [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]]) this.piezas.m._tramo(x + q, z + w, x + e, z + r, 0.22, COLORES[c], a, raya); }
  /** Al apuntar: dónde caería la primera tanda y por dónde sigue. */
  fantasma(o, no) {
    if (!o || o.v !== 'bosque' || o.x === undefined) return; const P = this.P, p = this.piezas, n = max(1, min(HOJA.cuadrilla, (o.ids ?? []).filter((i) => P.vivo[i] && P.tipo[i] === T.obr).length)), k = `${o.x}:${o.z}:${n}:${Math.floor(P.t)}`; if (k !== this.clave) { this.clave = k; this.va = no && no !== 'c' ? [] : tanda(P, this.b, o.x, o.z, n); }
    const c = no ? 'suyo' : 'mio'; p.circulo(o.x, o.z, HOJA.llega, { color: c, grosor: 0.35, raya: 2 }); for (const v of this.va) this._borde(v.x, v.z, c, 0.95, 0); if (this.va.length) { const v = this.va[0]; if (v.d > HOJA.llega) p.camino([[v.x, v.z], [o.x, o.z]], { color: c, a: 0.6 }); } return true;
  }
  radar(r) { const P = this.P; for (const e of montes(P, this.b)) r.punto(P.x[e], P.z[e], { color: P.marca[e] === CRECIDO ? this.color : 'ambar', r: P.marca[e] === CRECIDO ? 4 : 3 }); }
  suelta() { this.motor.escena.remove(this.grupo); for (const i of this.tapan) this.piezas.m.conSena?.delete(i); for (const m of [...this.lotes, this.tierra, this.hojas, this.goma]) m.dispose(); for (const m of [this.tierra, this.hojas, this.goma]) { m.geometry.dispose(); m.material.dispose(); } if (this.unidades) this.unidades.sueltas[this.b].length = 0; }
}
const Q2 = new THREE.Quaternion(), Z1 = new THREE.Vector3(0, 0, 1);
