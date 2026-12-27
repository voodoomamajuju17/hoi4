/**
 * Marcas del mando sobre el campo: anillos de lo elegido, barras de vida, galones, destino de cada orden, líneas de la cola, línea de formación y caja.
 * Son tres dibujos en total, todos instanciados: `suelo` (todo lo apoyado en el piso), `carteles` (barras y galones) y `marco` (la caja, sólo mientras se arrastra).
 */
import * as THREE from 'three';

/** Tamaño de cada tipo para marcar y para acertarle con el mouse: r, radio en el suelo; alto, de los pies al techo; barra, ancho de la vida; celdas, en cuántas se parte. Mismo orden que TIPOS. */
export const TALLE = [
  { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 },   // fus: se dibujan agrandados
  { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 },   // at
  { r: 2.9, alto: 2.7, barra: 3.6, celdas: 6 },     // exp
  { r: 3.7, alto: 2.9, barra: 4.6, celdas: 8 },     // tan
  { r: 3.4, alto: 2.7, barra: 3.8, celdas: 5 },     // art
  { r: 4.2, alto: 2.4, barra: 5, celdas: 8 },       // nav
];
const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const VERDE = C('#8cff4a'), CLARO = C('#e9ffd6'), AMBAR = C('#ffc53d'), ROJO = C('#ff5136'), CELESTE = C('#7fe6ff'), NARANJA = C('#ff9a2e');
const COLOR = { mover: VERDE, atacar: ROJO, avanzar: NARANJA, guardia: CELESTE, parar: AMBAR, dispersar: AMBAR };
const ESTILO = { mover: 0, atacar: 1, avanzar: 2, guardia: 3, parar: 3, dispersar: 3 };
const MAX_SUELO = 2400, MAX_CARTEL = 1024, DURA = 0.75, HERIDA = 3.2;
const FS = 17, FC = 12;                              // números por instancia

const VS = /* glsl */`
attribute vec3 aP; attribute vec4 aF; attribute vec2 aS; attribute vec4 aC; attribute vec4 aK;
varying vec2 vP; varying vec2 vH; varying vec4 vC; varying vec4 vK;
void main(){
  vH = aF.zw; vP = position.xy * aF.zw; vC = aC; vK = aK;
  vec2 o = vec2(-aF.y, aF.x) * vP.x + aF.xy * vP.y;
  vec4 mv = viewMatrix * vec4(aP + vec3(o.x, dot(aS, o) + .06, o.y), 1.);
  // Se acerca a la cámara sólo en profundidad: no se clava en las lomas y las unidades lo siguen tapando.
  if (projectionMatrix[2][3] == 0.) mv.z += .5; else mv.xyz *= 1. - min(.4, .5 / length(mv.xyz));
  gl_Position = projectionMatrix * mv;
}`;
const FS_SUELO = /* glsl */`
uniform float uT; varying vec2 vP; varying vec2 vH; varying vec4 vC; varying vec4 vK;
float raya(float d, float g){ float w = fwidth(d) + 1e-5, m = max(g, w * 1.25) * .5; return 1. - smoothstep(m - w * .5, m + w * .7, abs(d)); }
void main(){
  float k = vK.x, a = 0., s = 0., d = length(vP); vec3 c = vC.rgb;
  if (k < .5) {                                      // elegida: aro fino, cuatro muescas y un velo que se apaga hacia adentro
    float r = vK.y; vec2 q = abs(vP); float e = min(q.x, q.y), m = 1. - smoothstep(-fwidth(e), fwidth(e), e - r * .02 - .02);
    a = raya(d - r, r * .025 + .06); s = raya(d - r, r * .06 + .2) * .5;
    a = max(a, m * (1. - smoothstep(r * 1.09, r * 1.11, d)) * step(r * .9, d));
    a += .13 * smoothstep(r * .35, r, d) * step(d, r);
    a *= 1. + vK.z * .6;
  } else if (k < 1.5) {                              // bajo el cursor: cuatro arcos
    float r = vK.y, g = abs(fract((atan(vP.y, vP.x) + .7854) / 1.5708) - .5);
    float m = 1. - smoothstep(.27, .30, g);
    a = raya(d - r, r * .07 + .07) * m; s = raya(d - r, r * .13 + .22) * m * .5;
  } else if (k < 2.5) {                              // destino de la orden
    float p = vK.y, R = vK.z, e = 1. - pow(1. - p, 3.), f = 1. - smoothstep(.55, 1., p);
    vec2 q = vP; if (vK.w > .5 && vK.w < 1.5) q = mat2(.7071, .7071, -.7071, .7071) * q;
    q = abs(q); if (q.x < q.y) q = q.yx;
    float x = mix(R, R * .3, e), g = R * .1;
    if (vK.w < .5 || (vK.w > 1.5 && vK.w < 2.5)) {   // mover y avanzar: puntas que se cierran sobre el lugar
      float l = step(q.y, R * .26);
      a = raya(q.x - x - q.y * .85, g) * l; s = raya(q.x - x - q.y * .85, g * 2.2) * l * .5;
      if (vK.w > 1.5) { a = max(a, raya(q.x - x - R * .24 - q.y * .85, g) * l); }
      a = max(a, raya(d - R * .2 * e, g * .8));
    } else if (vK.w < 1.5) {                         // atacar: mira que se cierra
      a = raya(q.y, g * .9) * step(x * .55, q.x) * step(q.x, x * 1.25); s = raya(q.y, g * 2.2) * step(x * .5, q.x) * step(q.x, x * 1.3) * .5;
      a = max(a, raya(d - x * .9, g * .8)); s = max(s, raya(d - x * .9, g * 1.9) * .5);
    } else { a = raya(d - R * mix(.2, .95, e), g * .9); s = raya(d - R * mix(.2, .95, e), g * 2.) * .5; }
    a *= f; s *= f;
  } else if (k < 3.5) {                              // tramo de la cola: rayitas que corren hacia el destino
    float v = vK.y + vP.y + vH.y, m = fract((v - uT * 7.) / 3.2);
    float r = smoothstep(.0, .06, m) * (1. - smoothstep(.56, .62, m));
    a = raya(vP.x, .2) * mix(.28, 1., r); s = raya(vP.x, .5) * .35;
  } else if (k < 4.5) {                              // puesto de la línea de formación: aro y punta hacia el frente
    float r = vK.y; a = raya(d - r, r * .1 + .04); s = raya(d - r, r * .2 + .16) * .5;
    float u = vP.y - r * 1.25 + abs(vP.x) * .9; a = max(a, raya(u, r * .16 + .04) * step(abs(vP.x), r * .5) * step(r * .7, vP.y));
  } else {                                           // parada de la cola: punto y aro
    float r = vK.y, w = fwidth(d); a = max(1. - smoothstep(r * .42 - w, r * .42 + w, d), raya(d - r, r * .16)); s = (1. - smoothstep(r, r * 1.3, d)) * .4;
  }
  a = min(a, 1.) * vC.a; s *= vC.a; float o = max(a, s); if (o < .01) discard;
  gl_FragColor = vec4(mix(vec3(.01, .025, .005), c, a / max(o, .001)), o);
  #include <colorspace_fragment>
}`;
const VS_CARTEL = /* glsl */`
attribute vec3 aP; attribute vec4 aV; attribute vec4 aC; attribute float aG;
uniform vec2 uRes; uniform float uPx; varying vec2 vQ; varying vec2 vT; varying vec4 vV; varying vec4 vC; varying float vG;
void main(){
  vec4 c = projectionMatrix * viewMatrix * vec4(aP, 1.);
  float ppm = projectionMatrix[1][1] * uRes.y * .5 / c.w;
  float an = floor(clamp(aV.z * ppm, 15. * uPx, 74. * uPx)), al = floor(clamp(ppm * .3, 4., 6.) * uPx + .5);
  float lado = 9. * uPx;                             // lugar para los galones, a la izquierda
  vT = vec2(an, al); vV = aV; vC = aC; vG = aG;
  vec2 mi = vec2(-lado - 2., -lado * .5 - 2.), ma = vec2(an + 2., al + lado * .7 + 2.);
  vQ = mix(mi, ma, position.xy * .5 + .5);
  vec2 s = floor((c.xy / c.w * .5 + .5) * uRes) + vQ - vec2(floor(an * .5), 0.);
  gl_Position = vec4(s / uRes * 2. - 1., 0., 1.);
}`;
const FS_CARTEL = /* glsl */`
uniform float uPx; uniform float uT; varying vec2 vQ; varying vec2 vT; varying vec4 vV; varying vec4 vC; varying float vG;
void main(){
  vec4 o = vec4(0.); vec2 q = vQ;
  if (vV.w > .5 && q.x > -1. && q.x < vT.x + 1. && q.y > -1. && q.y < vT.y + 1.) {
    float u = q.x / vT.x, cel = fract(u * vV.w), px = vV.w / vT.x;
    vec3 c = vec3(.012, .02, .008); float a = .78;
    bool d = q.x > 0. && q.x < vT.x && q.y > 0. && q.y < vT.y;
    if (d) {
      if (u < vV.x) c = vC.rgb * mix(.62, 1.12, q.y / vT.y); else if (u < vV.y) c = vec3(1., .93, .8); else { c = vec3(.05, .06, .045); }
      if (cel < px * max(1., uPx * .8) && u > px * .5) c *= .22;
      a = u < vV.y ? 1. : .8;
    }
    o = vec4(c, a * vC.a);
  }
  if (vG > .5) {                                     // galones: una o dos puntas ámbar
    vec2 g = vec2(q.x + 5.6 * uPx, q.y - vT.y * .5 + (vG > 1.5 ? 1.9 : 0.) * uPx) / uPx;
    float m = 9.; for (float i = 0.; i < 2.; i++) if (i < vG) m = min(m, abs(g.x) > 3.6 ? 9. : abs(g.y - i * 3.9 + abs(g.x) * .75 - 1.4));
    float t = 1. - smoothstep(.8, 1.3, m), b = 1. - smoothstep(1.7, 2.4, m);
    if (b > o.a || t > 0.) o = vec4(mix(vec3(.02, .015, 0.), vec3(1., .56, .05), t), max(b * .8, t));
  }
  if (o.a < .01) discard; gl_FragColor = o;
  #include <colorspace_fragment>
}`;
const VS_CAJA = /* glsl */`uniform vec4 uCaja; uniform vec2 uRes; varying vec2 vQ; varying vec2 vT;
void main(){ vec2 a = position.xy * .5 + .5; vT = uCaja.zw - uCaja.xy; vQ = a * vT; vec2 s = (uCaja.xy + a * vT) / uRes; gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.); }`;
const FS_CAJA = /* glsl */`uniform float uPx; varying vec2 vQ; varying vec2 vT;
void main(){
  vec2 m = min(vQ, vT - vQ); float b = min(m.x, m.y), l = max(m.x, m.y), a = .07; vec3 c = vec3(.26, 1., .07);
  if (b < 1.2 * uPx) a = .75; if (b < 2.6 * uPx && l < 13. * uPx) { a = 1.; c = vec3(.8, 1., .6); }
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/** Un quad de -1 a 1 repetido, con todos los datos de cada copia en un solo búfer. */
function tira(max, por, campos) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * por), por);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  b.setUsage(THREE.DynamicDrawUsage);
  let o = 0; for (const [n, t] of campos) { g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, t, o)); o += t; }
  g.instanceCount = 0; return { g, b, v: b.array, n: 0, max, por };
}
const sube = (t) => { t.g.instanceCount = t.n; if (!t.n) return; t.b.clearUpdateRanges(); t.b.addUpdateRange(0, t.n * t.por); t.b.needsUpdate = true; };

export class Marcas {
  constructor(motor, P, unidades, mapa) {
    Object.assign(this, { motor, P, unidades, mapa });
    this.t = 0; this.antes = performance.now(); this.conCola = false; this.puestos = null; this.destinos = []; this.toque = null;
    const max = P.vivo.length; this.hp = new Float32Array(max); this.ult = new Float32Array(max); this.golpe = new Float32Array(max).fill(-99); this.estaba = new Uint8Array(max);
    this.uT = { value: 0 }; this.uRes = { value: new THREE.Vector2(1, 1) }; this.uPx = { value: 1 }; this.uCaja = { value: new THREE.Vector4() };
    this.S = tira(MAX_SUELO, FS, [['aP', 3], ['aF', 4], ['aS', 2], ['aC', 4], ['aK', 4]]);
    this.B = tira(MAX_CARTEL, FC, [['aP', 3], ['aV', 4], ['aC', 4], ['aG', 1]]);
    const u = { uT: this.uT, uRes: this.uRes, uPx: this.uPx, uCaja: this.uCaja };
    const mat = (vertexShader, fragmentShader, depthTest) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide, toneMapped: false });
    const pone = (g, m, orden, name) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = orden; o.name = name; o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; motor.escena.add(o); return o; };
    this.suelo = pone(this.S.g, mat(VS, FS_SUELO, true), 40, 'marcas-suelo');
    this.carteles = pone(this.B.g, mat(VS_CARTEL, FS_CARTEL, false), 90, 'marcas-carteles');
    this.marco = pone(new THREE.PlaneGeometry(2, 2), mat(VS_CAJA, FS_CAJA, false), 95, 'marcas-caja'); this.marco.visible = false;
    this._v = new THREE.Vector2();
  }

  /* ---- lo que llama el mando */
  /** Acuse de recibo de una orden. Con `blanco`, la marca queda pegada a esa unidad y le titila el aro. */
  orden(q, x, z, blanco = -1) {
    if (this.destinos.length > 14) this.destinos.shift();
    this.destinos.push({ q, x, z, blanco, t: this.t }); if (q === 'atacar' && blanco >= 0) this.toque = { id: blanco, t: this.t };
  }
  /** Caja de selección en píxeles de la página, medidos desde la esquina del canvas; sin argumentos, se va. */
  caja(x0, y0, x1, y1) {
    this.marco.visible = x0 != null; if (x0 == null) return;
    this._mide(); const e = this.escala; this.uCaja.value.set(Math.round(Math.min(x0, x1) * e), Math.round(Math.min(y0, y1) * e), Math.round(Math.max(x0, x1) * e), Math.round(Math.max(y0, y1) * e));
  }
  /** Con Mayús apretada se ven los recorridos pendientes de lo elegido. */
  cola(si) { this.conCola = si; }
  /** Vista previa de la línea de formación: [{x, z, r}] y hacia dónde mira; null la saca. */
  formacion(puntos, giro = 0) { this.puestos = puntos && { puntos, giro }; }

  _mide() {
    const r = this.motor.renderer; r.getDrawingBufferSize(this._v); this.uRes.value.copy(this._v);
    const h = r.domElement.clientHeight || this._v.y; this.escala = this._v.y / h; this.uPx.value = Math.max(1, this.escala * Math.max(1, h / 1080));
  }

  /* ---- armado del cuadro */
  _piso(x, z, y, dx, dz, w, l, c, a, k0, k1 = 0, k2 = 0, k3 = 0, px = 0, pz = 0) {
    const S = this.S; if (S.n >= S.max) return; const v = S.v; let o = S.n++ * FS;
    v[o++] = x; v[o++] = y; v[o++] = z; v[o++] = dx; v[o++] = dz; v[o++] = w; v[o++] = l; v[o++] = px; v[o++] = pz;
    v[o++] = c[0]; v[o++] = c[1]; v[o++] = c[2]; v[o++] = a; v[o++] = k0; v[o++] = k1; v[o++] = k2; v[o] = k3;
  }
  /** Marca redonda apoyada sobre la pendiente del lugar. */
  _aro(x, z, r, c, a, k0, k1, k2, k3, dx = 0, dz = 1) {
    const m = this.mapa, e = Math.max(0.8, r * 0.7), px = (m.alto(x + e, z) - m.alto(x - e, z)) / (2 * e), pz = (m.alto(x, z + e) - m.alto(x, z - e)) / (2 * e);
    this._piso(x, z, m.alto(x, z), dx, dz, r, r, c, a, k0, k1, k2, k3, px, pz);
  }
  /** Línea de rayitas de un punto a otro, partida cada tanto para que siga el terreno. */
  _linea(x0, z0, x1, z1, c, a, s0 = 0) {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) return s0; const n = Math.min(40, Math.ceil(L / 9)), dx = (x1 - x0) / L, dz = (z1 - z0) / L, h = L / n / 2, m = this.mapa;
    let y0 = m.alto(x0, z0);
    for (let i = 0; i < n; i++) {
      const s = (i * 2 + 1) * h, y1 = m.alto(x0 + dx * (s + h), z0 + dz * (s + h)), p = (y1 - y0) / (2 * h);
      this._piso(x0 + dx * s, z0 + dz * s, (y0 + y1) / 2 + 0.12, dx, dz, 0.45, h, c, a, 3, s0 + s - h, 0, 0, p * dx, p * dz); y0 = y1;
    }
    return s0 + L;
  }
  _cartel(x, y, z, vida, cae, ancho, celdas, c, a, galon) {
    const B = this.B; if (B.n >= B.max) return; const v = B.v; let o = B.n++ * FC;
    v[o++] = x; v[o++] = y; v[o++] = z; v[o++] = vida; v[o++] = cae; v[o++] = ancho; v[o++] = celdas; v[o++] = c[0]; v[o++] = c[1]; v[o++] = c[2]; v[o++] = a; v[o] = galon;
  }

  /**
   * Se llama una vez por cuadro, después de `unidades.actualiza`.
   * `sobre`: la unidad que está bajo el cursor (o -1), o varias (las que tomaría la caja si se soltara ahora).
   */
  actualiza(alfa, seleccion, sobre = -1) {
    const ya = performance.now(), dt = Math.min(0.1, (ya - this.antes) / 1000); this.antes = ya; this.t += dt; this.uT.value = this.t % 1000; this._mide();
    const { P, S, B, mapa } = this, t = this.t, mio = seleccion?.bando ?? 0, ids = seleccion?.ids; S.n = B.n = 0;
    const uno = typeof sobre === 'number' ? sobre : -1, varios = typeof sobre === 'number' ? null : sobre instanceof Set ? sobre : new Set(sobre);
    const X = (i) => P.px[i] + (P.x[i] - P.px[i]) * alfa, Z = (i) => P.pz[i] + (P.z[i] - P.pz[i]) * alfa;
    const muchas = ids?.size > 30 ? 0.75 : 0.95; if (this.conCola && ids?.size) this._cola(ids, X, Z);

    for (let i = 0; i < P.tope; i++) {
      if (!P.vivo[i]) { this.estaba[i] = 0; continue; }
      const f = P.hp[i] / P.hpMax[i]; if (!this.estaba[i]) { this.estaba[i] = 1; this.hp[i] = this.ult[i] = f; this.golpe[i] = -99; }
      if (f < this.ult[i] - 1e-4) this.golpe[i] = t; this.ult[i] = f;
      this.hp[i] = f >= this.hp[i] ? f : t - this.golpe[i] < 0.25 ? this.hp[i] : Math.max(f, this.hp[i] - dt * 0.9);
      const eleg = ids?.has(i), en = i === uno || varios?.has(i), propia = P.bando[i] === mio, mira = seleccion?.mira === i, herida = f < 0.999 && (P.estado[i] === 2 || t - this.golpe[i] < HERIDA);
      const g = P.galon[i]; if (!eleg && !en && !mira && !herida && !g) continue;
      const k = TALLE[P.tipo[i]] ?? TALLE[0], x = X(i), z = Z(i);
      if (eleg) this._aro(x, z, k.r * 1.25, VERDE, muchas, 0, k.r, en ? 1 : 0, 0);
      else if (mira) this._aro(x, z, k.r * 1.25, ROJO, 0.9, 0, k.r, 0, 0);
      if (en && !eleg) this._aro(x, z, k.r * 1.45, propia ? CLARO : ROJO, 0.95, 1, k.r * 1.12, 0, 0);
      if (this.toque?.id === i && t - this.toque.t < 0.9 && ((t - this.toque.t) * 7 | 0) % 2 === 0) this._aro(x, z, k.r * 1.5, ROJO, 1, 0, k.r * 1.12, 1, 0);
      const ve = eleg || en || mira || herida, suyo = P.bandos[P.bando[i]].fac === 'ASC' ? ROJO : VERDE, c = !propia || f > 0.55 ? suyo : f > 0.28 ? AMBAR : NARANJA;
      this._cartel(x, this._pies(i, x, z) + Math.min(this.unidades?.alto?.(i) ?? k.alto, k.alto) + 0.25, z, ve ? f : 0, ve ? this.hp[i] : 0, k.barra, ve ? k.celdas : 0, c, en || (eleg && (muchas > 0.8 || f < 0.999)) ? 1 : eleg ? 0.5 : 0.88, g);
    }

    this.destinos = this.destinos.filter((d) => t - d.t < DURA);
    for (const d of this.destinos) {
      const v = d.blanco >= 0 && P.vivo[d.blanco], x = v ? X(d.blanco) : d.x, z = v ? Z(d.blanco) : d.z, R = d.blanco >= 0 && v ? (TALLE[P.tipo[d.blanco]] ?? TALLE[0]).r * 1.5 + 0.6 : this._radioMarca();
      this._aro(x, z, R * 1.5, COLOR[d.q] ?? VERDE, 1, 2, (t - d.t) / DURA, R, ESTILO[d.q] ?? 0);
    }
    if (this.puestos) {
      const { puntos, giro } = this.puestos, dx = Math.sin(giro), dz = Math.cos(giro);
      for (const p of puntos) this._aro(p.x, p.z, p.r * 1.7, VERDE, 0.95, 4, p.r * 0.8, 0, 0, dx, dz);
    }
    sube(S); sube(B); this.suelo.visible = S.n > 0; this.carteles.visible = B.n > 0;
  }
  /** La marca de una orden mide parecido en pantalla con la cámara cerca o lejos. */
  _radioMarca() { const c = this.motor.camara, y = c.position.y; return Math.min(6, Math.max(1.6, y * 0.045)); }
  /** Altura de los pies de la unidad (o de la panza, si vuela). */
  _pies(i, x, z) { const h = this.unidades?.altura?.(i); return Number.isFinite(h) ? h : this.mapa.alto(x, z); }

  /** Recorridos: uno por montón de tropa que sale del mismo lado y va al mismo lado, para que 40 unidades no sean 40 líneas encimadas. */
  _cola(ids, X, Z) {
    const P = this.P, v = [...ids], n = v.length, cerca = (x, z, a, b) => (x - a) ** 2 + (z - b) ** 2 < 50 * 50, montones = []; let cx = 0, cz = 0; for (const i of v) { cx += P.x[i] / n; cz += P.z[i] / n; }
    v.sort((a, b) => (P.x[a] - cx) ** 2 + (P.z[a] - cz) ** 2 - (P.x[b] - cx) ** 2 - (P.z[b] - cz) ** 2);   // el del medio habla por los demás
    for (const i of v) {
      if (!P.ord[i] || montones.length > 24) continue; const e = P.blanco[i], ataca = P.ord[i] === 2 && e >= 0 && P.vivo[e], lx = P.lx?.[i], lz = P.lz?.[i];
      if (lx !== undefined && montones.some((m) => m.ord === P.ord[i] && cerca(m.x, m.z, P.x[i], P.z[i]) && cerca(m.lx, m.lz, lx, lz) && m.cola === P.pendientes?.[i]?.length)) continue;   // atajo: no hace falta pedir el recorrido
      let r = P.ruta?.(i) ?? []; if (!r.length && ataca) r = [{ x: X(e), z: Z(e) }]; if (!r.length) continue; const f = r[r.length - 1];
      if (montones.some((m) => cerca(m.x, m.z, P.x[i], P.z[i]) && cerca(m.fx, m.fz, f.x, f.z))) continue;
      montones.push({ ord: P.ord[i], x: P.x[i], z: P.z[i], lx, lz, fx: f.x, fz: f.z, cola: P.pendientes?.[i]?.length }); const c = ataca ? ROJO : P.ord[i] === 3 ? NARANJA : VERDE; let x = X(i), z = Z(i), s = 0;
      for (const p of r) { s = this._linea(x, z, p.x, p.z, c, 0.9, s); x = p.x; z = p.z; } r.forEach((p, k) => this._aro(p.x, p.z, k === r.length - 1 ? 2.4 : 1.3, c, 1, 5, k === r.length - 1 ? 1.6 : 0.8, 0, 0));
    }
  }

  /** Suelta todo al terminar la partida. */
  suelta() { for (const o of [this.suelo, this.carteles, this.marco]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }
}
