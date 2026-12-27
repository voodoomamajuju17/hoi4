import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp } from './noise.js';
import { PISO, FORTALEZA } from './fortaleza.js';
import { FACCIONES, deLado, modelo } from '../facciones/index.js';

/**
 * Lo que hace andar un mapa de interior: luz de las lámparas horneada en un volumen 3D, puertas automáticas, carteles,
 * reactor, holograma, vapores y la fortaleza vista por afuera.
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();
const VOL = { x0: -63, y0: PISO - 0.6, z0: -39, paso: 1.6, nx: 77, ny: 11, nz: 49 };
/** Cajas techadas [x0, z0, x1, z1, y0, y1]: ahí no llega la luz del cielo. */
const TECHADO = [[-58, -22.2, -25, 22.2, -1, 13.2], [-26.2, -38.2, 12.1, -13, -1, 9.2], [-26.2, 13, 58.2, 38.2, -1, 9.2], [-27, -14.2, 17, 14.2, -1, 12.7], [15, -13.9, 47, 14.2, -1, 16.2], [45, -13.9, 58.2, 14.2, -1, 6.3]];

export class Interior {
  constructor(world, kit) {
    this.w = world; this.ctx = world.ctx; this.kit = kit; this.t = 0; this.alarma = 0; this.falla = 0; this.temblor = 0; this.afuera = null; this.obusT = 16; this.vapT = 0;
    this.U = this.ctx.get('render').patcher.uniforms;
    this.grupo = new THREE.Group(); this.grupo.name = 'interior'; this.fueraG = new THREE.Group(); this.fueraG.name = 'fortaleza-afuera';
    world.root.add(this.grupo, this.fueraG);
  }

  armar(dentro) {
    for (const o of dentro) this.grupo.add(o);
    this._puertas(); this._carteles(); this._reactor(); this._holo(); this._adornos(); this._exterior(); this._luz();
  }

  /* --------------------------------------------------------- luz horneada */

  _luz() {
    const P = this.ctx.get('physics'), { x0, y0, z0, paso: s, nx, ny, nz } = VOL, N = nx * ny * nz, E = new Float32Array(N * 3), D = new Float32Array(N * 3), en = new Uint8Array(N);
    const id = (i, j, k) => (k * ny + j) * nx + i;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * s, y = y0 + (j + 0.5) * s - PISO, z = z0 + (k + 0.5) * s;
      en[id(i, j, k)] = TECHADO.some((q) => x > q[0] - 0.8 && x < q[2] + 0.8 && z > q[1] - 0.8 && z < q[3] + 0.8 && y > q[4] && y < q[5]) ? 1 : 0;
    }
    const c = new THREE.Color();
    for (const L of this.kit.lamparas) {
      c.set(L.color); const R = L.rango, a = (v, o) => Math.max(0, Math.floor((v - R - o) / s)), b = (v, o, n) => Math.min(n - 1, Math.ceil((v + R - o) / s));
      for (let k = a(L.z, z0); k <= b(L.z, z0, nz); k++) for (let j = a(L.y, y0); j <= b(L.y, y0, ny); j++) for (let i = a(L.x, x0); i <= b(L.x, x0, nx); i++) {
        const q = id(i, j, k);
        const dx = L.x - (x0 + (i + 0.5) * s), dy = L.y - (y0 + (j + 0.5) * s), dz = L.z - (z0 + (k + 0.5) * s), d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-3; if (d > R) continue;
        let e = (L.i / (d2 + 1.2)) * (1 - (d / R) ** 4) ** 2; if (L.abajo) e *= dy > 0 ? 0.35 + 0.65 * (dy / d) : 0.12; if (L.afuera) e *= clamp(-dx / d, 0, 1);
        if (e < 0.004 || P.raycastAny(L.x, L.y, L.z, -dx, -dy, -dz, d - 0.05, P.MASK.WORLD)) continue;
        const l = 0.35 * c.r + 0.45 * c.g + 0.2 * c.b;
        E[q * 3] += e * c.r; E[q * 3 + 1] += e * c.g; E[q * 3 + 2] += e * c.b; D[q * 3] += (e * l * dx) / d; D[q * 3 + 1] += (e * l * dy) / d; D[q * 3 + 2] += (e * l * dz) / d;
      }
    }
    // dirección media ponderada por luminancia, antes de sumar el rebote
    const lum = (A, q) => 0.35 * A[q * 3] + 0.45 * A[q * 3 + 1] + 0.2 * A[q * 3 + 2], Dir = new Float32Array(N * 3);
    const base = Float32Array.from(E);
    // rebote: la luz se reparte a las celdas vecinas, también tapa las que cayeron dentro de una pared
    let A = E, B = new Float32Array(N * 3);
    for (let v = 0; v < 4; v++) {
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const q = id(i, j, k); let r = 0, g = 0, b = 0, n = 0;
        const suma = (u, p) => { r += A[u * 3] * p; g += A[u * 3 + 1] * p; b += A[u * 3 + 2] * p; n += p; };
        suma(q, 1); if (i) suma(q - 1, 1); if (i < nx - 1) suma(q + 1, 1); if (j) suma(q - nx, 1); if (j < ny - 1) suma(q + nx, 1); if (k) suma(q - nx * ny, 1); if (k < nz - 1) suma(q + nx * ny, 1);
        B[q * 3] = r / n; B[q * 3 + 1] = g / n; B[q * 3 + 2] = b / n;
      }
      [A, B] = [B, A === E ? new Float32Array(N * 3) : A];
    }
    const ha = new Uint16Array(N * 4), hb = new Uint16Array(N * 4), H = THREE.DataUtils.toHalfFloat, tope = (x) => H(Math.min(x, 60000));
    for (let q = 0; q < N; q++) {
      const l0 = lum(base, q), l1 = lum(A, q), k = l0 / (l0 + 0.6 * l1 + 1e-4), dentro = l0 > 0.002 ? 1 : 0;
      for (let n = 0; n < 3; n++) { ha[q * 4 + n] = tope(0.25 * (base[q * 3 + n] + (dentro ? 0.6 : 0.95) * A[q * 3 + n]) + 0.012 * en[q]); hb[q * 4 + n] = H(clamp(l0 > 0 ? (2 * D[q * 3 + n] / l0) * k : 0, -1.6, 1.6)); }
      ha[q * 4 + 3] = H(en[q]);
    }
    const tex = (d) => { const t = new THREE.Data3DTexture(d, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    this.texA = tex(ha); this.texB = tex(hb);
    const U = this.U; U.owVolA.value = this.texA; U.owVolB.value = this.texB; U.owVolMin.value.set(x0, y0, z0); U.owVolInv.value.set(1 / (nx * s), 1 / (ny * s), 1 / (nz * s));
    TECHADO.forEach((q, i) => { U.owRooms.value[i].set((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2); U.owRoomsY.value[i].set(PISO + q[4], PISO + q[5], 0, 0); });
    U.owRoomXf.value.set(1, 0, 0, 0);
  }

  /* ------------------------------------------------------------- puertas */

  _puertas() {
    const w = this.w, P = this.ctx.get('physics'), G = new Map(); this.puertas = [];
    for (const p of this.kit.puertas) {
      if (!p.hoja) continue;
      const k = p.w + '|' + p.h; let g = G.get(k);
      if (!g) {
        const a = p.w / 2, cajas = (l) => mergeGeometries(l.map(([x, y, z, sx, sy, sz]) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z)));
        g = { chapa: cajas([[0, p.h / 2, 0, a, p.h, 0.16]]), rojo: cajas([[0, p.h * 0.62, 0, a, 0.3, 0.2], [0, 0.12, 0, a, 0.24, 0.2]]), negro: cajas([[a / 2 - 0.03, p.h / 2, 0, 0.06, p.h, 0.19], [0, p.h * 0.62, 0, 0.5, 0.12, 0.215]]) }; G.set(k, g);
      }
      const grupo = new THREE.Group(); grupo.position.set(p.x, p.y, p.z); grupo.rotation.y = p.eje === 'x' ? Math.PI / 2 : 0; const hojas = [];
      for (const s of [-1, 1]) { const h = new THREE.Group(); h.add(new THREE.Mesh(g.chapa, w.mat('chapaB')), new THREE.Mesh(g.rojo, w.mat('chapaR')), new THREE.Mesh(g.negro, w.mat('negro'))); if (s > 0) h.rotation.y = Math.PI; grupo.add(h); hojas.push(h); }
      this.grupo.add(grupo);
      const col = P.addCollider({ shape: 'box', layer: P.LAYER.STATIC, surface: 'metal', hx: p.w / 2, hy: p.h / 2, hz: 0.1 }); col.shape = 'box';
      grupo.updateMatrixWorld(true); col.setMatrix(_m.copy(grupo.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, p.h / 2, 0)));
      this.puertas.push({ p, hojas, col, k: 0, abre: false, quieta: 0 });
    }
  }
  _moverPuertas(dt) {
    const war = this.ctx.peek('war'); this.puT = (this.puT ?? 0) - dt;
    if (this.puT <= 0 && war) {
      this.puT = 0.1;
      for (const q of this.puertas) {
        const { p } = q; let a = false;
        for (const s of war.soldiers) if (s.alive && Math.abs(s.pos.x - p.x) < 3.6 && Math.abs(s.pos.z - p.z) < 3.6 && Math.abs(s.pos.y - p.y) < 2.4 && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 3.6) { a = true; break; }
        if (a !== q.abre) { q.abre = a; if (war.ctx.camera.position.distanceToSquared(_v.set(p.x, p.y + 1.5, p.z)) < 900) war.sound(a ? 'puerta' : 'puertaC', _v, false); }
      }
    }
    for (const q of this.puertas) {
      const f = q.abre ? 1 : 0; if (q.k === f) continue;
      q.k = f > q.k ? Math.min(1, q.k + dt * 4.2) : Math.max(0, q.k - dt * 2.6); const e = q.k * q.k * (3 - 2 * q.k), a = q.p.w / 4 + e * (q.p.w / 2 - 0.12);
      q.hojas[0].position.x = -a; q.hojas[1].position.x = a; q.col.enabled = q.k < 0.45;
    }
  }
  /** ¿Una puerta cerrada tapa el segmento? */
  tapa(a, b) {
    for (const q of this.puertas) {
      if (!q.col.enabled) continue; const { p } = q, ex = p.eje === 'x', da = ex ? a.x - p.x : a.z - p.z, db = ex ? b.x - p.x : b.z - p.z; if (da * db >= 0) continue;
      const t = da / (da - db), l = ex ? a.z + (b.z - a.z) * t - p.z : a.x + (b.x - a.x) * t - p.x, y = a.y + (b.y - a.y) * t - p.y;
      if (Math.abs(l) < p.w / 2 && y > 0 && y < p.h) return true;
    }
    return false;
  }

  /* ------------------------------------------------------------ carteles */

  _carteles() {
    const L = this.kit.carteles, W = 2048, cv = document.createElement('canvas'), esc = 70, lugar = []; let x = 4, y = 4, alto = 0;
    const orden = L.map((c, i) => ({ c, i, w: Math.min(1000, Math.round(c.w * esc)), h: Math.round(c.h * esc) })).sort((a, b) => b.h - a.h);
    const hechos = new Map();
    for (const o of orden) { const k = o.c.texto + o.c.estilo + o.w; if (hechos.has(k)) { lugar[o.i] = hechos.get(k); continue; } if (x + o.w + 4 > W) { x = 4; y += alto + 6; alto = 0; } lugar[o.i] = { x, y, w: o.w, h: o.h, c: o.c }; hechos.set(k, lugar[o.i]); x += o.w + 6; alto = Math.max(alto, o.h); }
    const H = 2 ** Math.ceil(Math.log2(y + alto + 4)); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    for (const q of new Set(lugar)) {
      const CF = FORTALEZA.fort.cartel, E = { rojo: CF, blanco: ['#24282c', '#f4f1e8', CF[2] === '#7c130d' ? '#d0342a' : CF[2]], amarillo: ['#e2a51d', '#15130c', '#15130c'] }[q.c.estilo];
      g.fillStyle = E[0]; g.fillRect(q.x, q.y, q.w, q.h); g.fillStyle = E[2]; const b = Math.max(2, q.h * 0.06); if (q.c.estilo === 'blanco') g.fillRect(q.x, q.y, b * 3, q.h); else { g.fillRect(q.x, q.y, q.w, b); g.fillRect(q.x, q.y + q.h - b, q.w, b); }
      let f = q.h * 0.7; g.font = `700 ${f}px "Saira Condensed","Arial Narrow",sans-serif`; const m = g.measureText(q.c.texto).width; if (m > q.w * 0.9) { f *= (q.w * 0.9) / m; g.font = `700 ${f}px "Saira Condensed","Arial Narrow",sans-serif`; }
      g.fillStyle = E[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.c.texto, q.x + q.w / 2 + (q.c.estilo === 'blanco' ? b : 0), q.y + q.h * 0.54);
      g.globalAlpha = 0.13; for (let i = 0; i < q.w / 9; i++) { g.fillStyle = Math.random() < 0.6 ? '#000' : '#fff'; g.fillRect(q.x + Math.random() * q.w, q.y + Math.random() * q.h, Math.random() * 14 + 1, Math.random() * 2 + 0.6); } g.globalAlpha = 1;
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.texC = t;
    const G = L.map((c, i) => { const q = lugar[i], p = new THREE.PlaneGeometry(c.w, c.h), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (q.x + u.getX(k) * q.w) / W, 1 - (q.y + (1 - u.getY(k)) * q.h) / H); return p.applyMatrix4(_m.makeRotationY(c.yaw).setPosition(c.x + Math.sin(c.yaw) * 0.04, c.y, c.z + Math.cos(c.yaw) * 0.04)); });
    const m = new THREE.Mesh(mergeGeometries(G), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })); m.name = 'carteles'; m.userData.owNoShadow = true; this.grupo.add(m); this.matC = m.material;
  }

  /* ------------------------------------------------- reactor y holograma */

  _reactor() {
    const u = (this.uP = { uT: { value: 0 }, uF: { value: 1 } }), vs = 'varying vec2 vU; varying vec3 vN, vV; void main() { vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }';
    const ruido = 'float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); } ';
    const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 7.9, 28, 1, true), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `uniform float uT, uF; varying vec2 vU; varying vec3 vN, vV; ${ruido}
      void main() { vec2 q = vec2(vU.x * 12., vU.y * 7.); float a = n(q + vec2(uT * .9, -uT * 3.1)), b = n(q * 2.3 + vec2(-uT * 1.7, -uT * 5.)); float k = pow(a * .65 + b * .5, 2.2); float c = pow(abs(dot(vN, vV)), .7);
      vec3 col = mix(vec3(2.4, .32, .06), vec3(9., 3.4, 1.3), k) * (.5 + c) * uF; gl_FragColor = vec4(col, 1.); }` }));
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 7.9, 28, 1, true), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs, fragmentShader: `uniform float uT, uF; varying vec2 vU; varying vec3 vN, vV; ${ruido}
      void main() { float c = pow(abs(dot(vN, vV)), 2.2), a = n(vec2(vU.x * 9. + uT, vU.y * 4. - uT * 1.4)); gl_FragColor = vec4(vec3(1.3, .34, .1) * c * (.35 + a) * uF, 1.); }` }));
    for (const m of [nucleo, halo]) { m.position.set(34, PISO + 6.5, 0); m.userData.owNoShadow = true; m.name = 'reactor'; this.grupo.add(m); } halo.userData.owNoPrepass = true;
    const an = new THREE.TorusGeometry(2.55, 0.13, 8, 40).rotateX(Math.PI / 2), dientes = [...Array(6)].map((_, i) => new THREE.BoxGeometry(0.5, 0.42, 0.36).translate(2.55, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY((i * Math.PI) / 3)).toNonIndexed()), aro = mergeGeometries([an.toNonIndexed(), ...dientes]);
    this.aros = [3.9, 6.5, 9.1].map((y, i) => { const m = new THREE.Mesh(aro, this.w.mat(i === 1 ? 'chapaR' : 'chapaG')); m.position.set(34, PISO + y, 0); m.userData.owNoShadow = true; this.grupo.add(m); return m; });
  }
  _holo() {
    this.uH = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color(FORTALEZA.fort.patas ? 0xff9476 : FORTALEZA.fort.luz) } }; this.holo = new THREE.Group(); this.holo.position.set(0, PISO + 4.5 + 1.15, 0); this.grupo.add(this.holo);
    this.matH = new THREE.ShaderMaterial({ uniforms: this.uH, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 vN, vV; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vY = position.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uT, uA; uniform vec3 uC; varying vec3 vN, vV; varying float vY; void main() { float f = pow(1. - abs(dot(vN, vV)), 2.), l = .55 + .45 * sin(vY * 3.6 - uT * 5.), b = smoothstep(.96, 1., fract(vY * .012 - uT * .22)); gl_FragColor = vec4(mix(uC, vec3(1., .08, .03), uA) * (f * .9 + .05) * l + (uC * .8 + .35) * b * .3, 1.); }' });
  }

  _adornos() {
    const M = this.w.modelos;
    for (const a of this.kit.adornos) {
      const [lado, pieza] = a.modelo.split('_'), t = deLado(lado), n = modelo(t, pieza), l = new THREE.LOD(), mat = M.material(M.m[n].tex, { glow: { value: 1 }, variante: '-parado', de: t, luz: FACCIONES[t].aire.luz });
      for (const [lod, d] of [[0, 0], [1, 20], [2, 55]]) { const m = new THREE.Mesh(M.quieta(n, lod, {}), mat); m.userData.shared = true; l.addLevel(m, d); }
      const b = l.levels[0].object.geometry; b.computeBoundingBox(); l.position.set(a.x, a.y - b.boundingBox.min.y, a.z); l.rotation.y = a.yaw; this.grupo.add(l);
    }

  }

  /* ----------------------------------------------- la fortaleza por fuera */

  _exterior() {
    const M = this.w.modelos, G = this.fueraG;
    const F = (this.F = FORTALEZA.fort), id = FORTALEZA.de + '_fortaleza'; this.baseY = this.w.terrain.height(0, 0) - 0.6; this.alto = F.alto;
    M.cargar([id]).then(() => {
      if (!G.parent) return;                         // ya se cambió de mapa
      const mat = M.material(id, { glow: { value: 1.2 }, luz: F.patas ? 0xff5a48 : F.luz, fino: 0.6 }), pata = (h) => /^(coxa|tibia|tarsus)/.test(h), y = this.baseY;
      const pon = (filtro) => { const m = new THREE.Mesh(M.quieta(id, 0, {}, filtro), mat); m.rotation.y = Math.PI / 2; m.position.y = y; m.userData.shared = true; G.add(m); return m; };
      if (F.patas) this.patas = pon(pata); this.casco = pon(F.patas ? (h) => !pata(h) : undefined); this.casco.visible = this.afuera !== false;
      const e = 1 / 46, h = new THREE.Mesh(M.quieta(id, 2, {}), this.matH); h.scale.setScalar(e); h.rotation.y = Math.PI / 2; h.userData.owNoShadow = h.userData.owNoPrepass = h.userData.shared = true; this.holo.add(h);
    }).catch((e) => console.warn('[interior] sin el modelo de afuera:', e.message));
  }

  /** Cambia entre la vista de adentro (salas) y la de afuera (casco). */
  _vista(cam) {
    const f = Math.abs(cam.x + 2) > 63 || Math.abs(cam.z) > 41 || cam.y < PISO - 5 || (!this.F.patas && cam.y > PISO + 22) || cam.y > PISO + 34;
    if (f === this.afuera) return; this.afuera = f;
    this.grupo.visible = !f; if (this.casco) this.casco.visible = f; const war = this.ctx.peek('war'); if (war?.group) war.group.visible = !f;
    this.U.owIndirect.value.z = f ? 0 : TECHADO.length; this.ctx.get('render').taa?.reset?.();
  }

  /* -------------------------------------------------------------- cuadro */

  update(dt, cam) {
    this.t += dt; this._vista(cam); this._moverPuertas(dt);
    const t = this.t, war = this.ctx.peek('war'), U = this.U, on = !this.afuera;
    if (this.casco && !this.casco.visible && this.afuera) this.casco.visible = true;
    this.uP.uT.value = this.uH.uT.value = t; this.uH.uA.value = this.alarma; this.uP.uF.value = 1 + 0.12 * Math.sin(t * 2.3) + this.alarma * 0.35 * Math.sin(t * 9) + this.falla * (Math.random() - 0.3);
    this.aros[0].rotation.y = t * 0.6; this.aros[1].rotation.y = -t * 0.95; this.aros[2].rotation.y = t * 0.75; this.holo.rotation.y = t * 0.22;
    // luz general: late en rojo con la alarma y titila con cada cañonazo
    this.falla = Math.max(0, this.falla - dt * 1.1); const tit = this.falla > 0.02 ? 1 - this.falla * (0.35 + 0.5 * Math.random()) : 1, a = this.alarma, lat = 0.5 + 0.5 * Math.sin(t * 5.2);
    const lz = 1.4 * tit; U.owVolTint.value.set(lz * (1 + a * (0.5 + 0.5 * lat)), lz * (1 - a * (0.1 + 0.3 * lat)), lz * (1 - a * (0.18 + 0.3 * lat)), on ? 1 : 0); if (this.matC) this.matC.emissiveIntensity = 0.35 * tit;
    const L = this.w._lamps?.[0]; if (L) L.intensity = 60 * this.uP.uF.value * tit;
    if (!war || war.paused) return;
    if ((this.vapT -= dt) < 0) { this.vapT = 0.16; for (const [x, y, z, k] of this.kit.vapores) { if (k !== 'humo' && Math.sin(t * 0.7 + x) < 0.35) continue; if (this.afuera && k !== 'humo') continue; war.humo?.(_v.set(x, PISO + y, z), k === 'humo' ? 2.6 : 0.5, { vel: _w.set(k === 'humo' ? 1.6 : 0, k === 'humo' ? 4.5 : 1.8, 0.3), gris: k === 'humo' ? 0.3 : 0.75, vida: k === 'humo' ? 5 : 1.3, alfa: k === 'humo' ? 0.34 : 0.13, freno: 0.5 }); } }
    // la artillería del techo sigue tirando: tiembla todo
    if (war.running && !war.over && (this.obusT -= dt) < 0) { this.obusT = 15 + Math.random() * 16; this.canonazo(war); }
    if (this.temblor > 0) { this.temblor -= dt; if (on && Math.random() < dt * 9) { const c = this.ctx.camera.position; war.humo?.(_v.set(c.x + (Math.random() - 0.5) * 9, c.y + 1.6, c.z + (Math.random() - 0.5) * 9), 0.35, { vel: _w.set(0, -1.4, 0), gris: 0.5, vida: 1.4, alfa: 0.16, sube: -0.6 }); } }
  }
  canonazo(war) {
    this.falla = Math.max(this.falla, 0.55); this.temblor = 1.4; if (war.me.alive) this.ctx.get('player').addTrauma?.(0.24);
    const T = this.kit.torreta; if (T) { _v.set(T.x, T.y, T.z); war.boca('obus', _v, _w.set(-0.93, 0.25, -0.2).normalize()); }
    war.sound('retumbo', null);
  }

  /** Derrumbe del final: k de 0 (en pie) a 1 (vencida, con las patas hundidas). */
  caer(k) {
    const g = k * k;
    if (!this.F?.patas) { this.fueraG.position.y = -4.5 * g; this.fueraG.rotation.set(0.035 * g, 0, 0.055 * g); return; }     // las de oruga se hunden de un lado
    this.fueraG.position.y = -7 * g; this.fueraG.rotation.set(0.04 * k, 0, 0.07 * g);
    if (this.casco) { this.casco.position.y = this.baseY - 29 * g; this.casco.rotation.set(0.05 * g, Math.PI / 2, 0.06 * g, 'YXZ'); }     // el casco se desploma entre las patas
    if (this.patas) this.patas.scale.set(1 + 0.12 * g, 1 - 0.18 * g, 1 + 0.12 * g);
  }

  soltar() {
    const P = this.ctx.get('physics'), U = this.U; for (const q of this.puertas) P.removeCollider(q.col);
    U.owVolTint.value.set(1, 1, 1, 0); U.owIndirect.value.z = 0; this.texA?.dispose(); this.texB?.dispose(); this.texC?.dispose();
    const war = this.ctx.peek('war'); if (war?.group) war.group.visible = true;
  }
}
