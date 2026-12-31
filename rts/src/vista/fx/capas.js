/**
 * Las capas de los efectos: siete dibujos en total (el de los números, sólo cuando hay alguno a la vista). Cada partícula se escribe una sola vez, al nacer, en un anillo de
 * memoria; de ahí en más la mueve la placa de video con una fórmula. Lo viejo se pisa: nunca crece ni crea basura.
 */
import * as THREE from 'three';
import { CIFRAS } from './texturas.js';

const NUNCA = -1e4;

/** Un tramo de anillo dentro de un buffer: sabe qué pedazo cambió desde el último cuadro. */
class Anillo {
  constructor(capa, base, cap) { this.capa = capa; this.base = base; this.cap = cap; this.i = 0; this.usado = 0; this.nuevos = 0; this.debe = 0; this.r0 = { start: 0, count: 0 }; this.r1 = { start: 0, count: 0 }; }
  toma(fin) {
    const k = this.base + this.i; this.i = (this.i + 1) % this.cap; if (this.usado < this.cap) this.usado++; this.nuevos++;
    if (fin > this.capa.fin) this.capa.fin = fin;
    return k * this.capa.paso;
  }
  sube(rangos) {
    this.debe = Math.min(this.debe + this.nuevos, this.cap); this.nuevos = 0; if (!this.debe) return false;
    const p = this.capa.paso, n = this.debe, a = (this.i - n + this.cap) % this.cap, uno = Math.min(n, this.cap - a);
    this.r0.start = (this.base + a) * p; this.r0.count = uno * p; rangos.push(this.r0);
    if (n > uno) { this.r1.start = this.base * p; this.r1.count = (n - uno) * p; rangos.push(this.r1); }
    return true;
  }
}

/** Una malla con instancias, un buffer entrelazado de vec4 y uno o más anillos adentro. */
class Capa {
  constructor(escena, geo, vecs, tramos, material, orden) {
    this.paso = vecs * 4; this.fin = NUNCA;
    let n = 0; this.anillos = tramos.map((c) => { const a = new Anillo(this, n, c); n += c; return a; });
    this.a = new Float32Array(n * this.paso); this.buf = new THREE.InstancedInterleavedBuffer(this.a, this.paso, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const q in geo.attributes) g.setAttribute(q, geo.attributes[q]);
    for (let i = 0; i < vecs; i++) g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4));
    g.instanceCount = 0; this.geo = g;
    this.malla = new THREE.Mesh(g, material); this.malla.frustumCulled = false; this.malla.renderOrder = orden; this.malla.visible = false; this.malla.matrixAutoUpdate = false; this.malla.castShadow = this.malla.receiveShadow = false;
    escena.add(this.malla);
  }
  sube(t) {
    const R = this.buf.updateRanges; let algo = false;
    // three vacía la lista cuando sube; si quedó algo es que ese cuadro no se dibujó, y se le sigue debiendo a la placa
    if (!R.length) for (const a of this.anillos) a.debe = 0; R.length = 0;
    for (const a of this.anillos) algo = a.sube(R) || algo;
    if (algo) this.buf.needsUpdate = true;
    const u = this.anillos.at(-1); this.geo.instanceCount = u.usado ? u.base + u.usado : this.anillos[0].usado;
    this.malla.visible = t < this.fin;
    if (!this.malla.visible) { for (const a of this.anillos) a.i = a.usado = a.debe = 0; R.length = 0; }   // campo limpio: vuelve a empezar de cero
  }
  suelta() { this.malla.removeFromParent(); this.malla.geometry.dispose(); this.malla.material.dispose(); }
  vivos(t, nace, vida) { let n = 0; for (let k = 0; k < this.a.length; k += this.paso) if (this.a[k + vida] > 0 && t - this.a[k + nace] < this.a[k + vida]) n++; return n; }
}

const cuadrado = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PREMULT = { transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false };
const AFUERA = 'gl_Position = vec4(2., 2., 2., 1.); return;';
/** Los colores se eligen como se ven en pantalla: de lineal a la salida, niebla igual que el resto de la escena, y recién ahí se multiplican por la opacidad. */
const SALIDA = (c, suma, a) => `gl_FragColor = vec4(${c}, 1.);
  #include <colorspace_fragment>
  { float br = smoothstep(uBruma.x, uBruma.y, 1. / gl_FragCoord.w), op = ${a}; gl_FragColor = vec4(gl_FragColor.rgb * (${suma}) * (1. - br) + uBrumaC * br * op, op); }`;
const BR = 'uniform vec2 uBruma; uniform vec3 uBrumaC;';
/** Acerca la profundidad a la cámara para que el piso no corte los copos. */
const ARRIMA = (m) => `{ float l = -mv.z; vec4 c = projectionMatrix * vec4(mv.xyz * (1. - min((${m}) / l, .5)), 1.); gl_Position.z = c.z / c.w * gl_Position.w; }`;

/* ---------- humo y polvo: copos con luz propia de volumen que pueden nacer prendidos ---------- */
export class Humo extends Capa {
  constructor(escena, U, cap) {
    super(escena, cuadrado(), 5, [cap], new THREE.ShaderMaterial({ ...PREMULT, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2, i3, i4; uniform float uT; uniform vec3 uViento;
      varying vec2 vUv, vGiro; varying vec4 vCol; varying vec3 vK;
      void main() {
        float e = uT - i0.w, k = e / i1.w; if (e < 0. || k >= 1.) { ${AFUERA} }
        float d = max(i2.z, .01), f = (1. - exp(-d * e)) / d; vec3 w = uViento * (d / (d + 1.2));
        vec3 p = i0.xyz + w * e + (i1.xyz - w) * f; p.y += i2.w * e;
        float s = mix(i2.x, i2.y, 1. - pow(1. - k, 2.4)), an = i3.y + i3.z * f; vec2 g = vec2(cos(an), sin(an)), q = position.xy;
        vec4 mv = viewMatrix * vec4(p, 1.); vec2 co = vec2(g.x * q.x - g.y * q.y, g.y * q.x + g.x * q.y) * s; mv.xy += co;
        gl_Position = projectionMatrix * mv; ${ARRIMA('max(-co.y, 0.) * .95 + .05')}
        vUv = (vec2(mod(i3.x, 4.), floor(i3.x / 4.)) + q * .49 + .5) / 4.; vGiro = g; vCol = vec4(i4.rgb, i4.a * smoothstep(0., .07, k)); vK = vec3(k, i3.w, e);
      }`, fragmentShader: BR + `
      uniform sampler2D uAtlas; uniform vec3 uSolV, uSolC, uCieloC; varying vec2 vUv, vGiro; varying vec4 vCol; varying vec3 vK;
      void main() {
        vec4 x = texture2D(uAtlas, vUv); float k = vK.x, come = k * k * 1.15 - .12;
        float a = x.a * smoothstep(come, come + .3, x.b * .75 + x.a * .25) * vCol.a * (1. - smoothstep(.7, 1., k)); if (a < .004) discard;
        vec2 n = x.rg * 2. - 1.; n = vec2(vGiro.x * n.x - vGiro.y * n.y, vGiro.y * n.x + vGiro.x * n.y); vec3 N = vec3(n, sqrt(max(0., 1. - dot(n, n))));
        float l = dot(N, uSolV) * .5 + .5; vec3 c = vCol.rgb * (uCieloC + uSolC * l * l);
        float h = vK.y * (x.b * .8 + .55) * (1. - smoothstep(.05, .55, k));
        vec3 fuego = vec3(smoothstep(.1, .75, h) * 1.3, smoothstep(.16, 1.3, h) * .62, smoothstep(1., 2.3, h) * .3) * (.72 + .45 * x.b); c = mix(c, fuego, smoothstep(.16, .5, h));
        ${SALIDA('c', 'a', 'a')}
      }` }), 3);
  }
  /** sube: m/s de ascenso propio; calor: 0 humo frío, 1,5 bola de fuego recién abierta. */
  pon(nace, x, y, z, vx, vy, vz, vida, s0, s1, freno, sube, celda, calor, col, alfa) {
    const o = this.anillos[0].toma(nace + vida), a = this.a;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = nace; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = vida;
    a[o + 8] = s0; a[o + 9] = s1; a[o + 10] = freno; a[o + 11] = sube; a[o + 12] = celda; a[o + 13] = Math.random() * 6.283; a[o + 14] = (Math.random() - 0.5) * 0.9; a[o + 15] = calor;
    a[o + 16] = col[0]; a[o + 17] = col[1]; a[o + 18] = col[2]; a[o + 19] = alfa;
  }
}

/* ---------- fuego: fogonazos, brillos, chispas ---------- */
export class Fuego extends Capa {
  constructor(escena, U, cap) {
    super(escena, cuadrado(), 5, [cap], new THREE.ShaderMaterial({ ...PREMULT, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2, i3, i4; uniform float uT, uPx; varying vec2 vUv; varying vec4 vCol;
      void main() {
        float e = uT - i0.w, k = e / i1.w; if (e < 0. || k >= 1.) { ${AFUERA} }
        float d = max(i2.z, .01), f = (1. - exp(-d * e)) / d; vec3 p = i0.xyz + i1.xyz * f; p.y -= .5 * i2.w * e * e;
        vec4 mv = viewMatrix * vec4(p, 1.); float s = max(mix(i2.x, i2.y, k), uPx * -mv.z * 1.1); vec2 q = position.xy, r;
        if (i3.z > 0.) {                                  // estirada a lo largo de su velocidad, o de la dirección que trae
          vec3 v = i1.xyz * exp(-d * e); v.y -= i2.w * e; vec2 u = (viewMatrix * vec4(v, 0.)).xy; float n = length(u); u = n > 1e-4 ? u / n : vec2(1., 0.);
          float largo = s * mix(1., i3.z, clamp(n / max(length(v), 1e-3), .15, 1.)); q.x += i3.w; r = u * q.x * largo + vec2(-u.y, u.x) * q.y * s;
        } else { float c = cos(i3.y), g = sin(i3.y); r = vec2(c * q.x - g * q.y, g * q.x + c * q.y) * s; }
        mv.xy += r; gl_Position = projectionMatrix * mv; ${ARRIMA('s * 1.2 + .5')}
        vUv = (vec2(mod(i3.x, 4.), floor(i3.x / 4.)) + position.xy * .49 + .5) / 4.; vCol = vec4(i4.rgb, i4.a * (1. - k * k));
      }`, fragmentShader: BR + `
      uniform sampler2D uAtlas; varying vec2 vUv; varying vec4 vCol;
      void main() { float a = texture2D(uAtlas, vUv).a * vCol.a; if (a < .004) discard; vec3 c = vCol.rgb * (1. + a * .5) + vec3(.55, .42, .2) * a * a * a;
        ${SALIDA('c', 'min(a, 1.)', 'min(a, 1.) * .35')} }` }), 5);
  }
  /** largo > 0 la estira en la dirección de (vx, vy, vz); corre = 1 la apoya de cola en su lugar. */
  pon(nace, x, y, z, vx, vy, vz, vida, s0, s1, freno, cae, celda, largo, corre, col, alfa) {
    const o = this.anillos[0].toma(nace + vida), a = this.a;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = nace; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = vida;
    a[o + 8] = s0; a[o + 9] = s1; a[o + 10] = freno; a[o + 11] = cae; a[o + 12] = celda; a[o + 13] = Math.random() * 6.283; a[o + 14] = largo; a[o + 15] = corre;
    a[o + 16] = col[0]; a[o + 17] = col[1]; a[o + 18] = col[2]; a[o + 19] = alfa;
  }
}

/* ---------- trazadoras: rayas que viajan, con un ancho mínimo en pantalla para que se lean de lejos ---------- */
export class Trazas extends Capa {
  constructor(escena, U, cap) {
    super(escena, cuadrado(), 4, [cap], new THREE.ShaderMaterial({ ...PREMULT, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2, i3; uniform float uT, uPx, uAspecto; varying vec2 vQ; varying vec4 vCol;
      void main() {
        float e = uT - i0.w; vec3 r = i1.xyz - i0.xyz; float D = length(r), s = e * i1.w; if (e < 0. || s - i3.x >= D) { ${AFUERA} }
        vec3 u = r / max(D, 1e-3); vec4 A = viewMatrix * vec4(i0.xyz + u * max(s - i3.x, 0.), 1.), B = viewMatrix * vec4(i0.xyz + u * min(s, D), 1.);
        vec4 a = projectionMatrix * A, b = projectionMatrix * B; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(uAspecto, 1.); float n = length(d); d = n > 1e-5 ? d / n : vec2(1., 0.);
        float f = position.x * .5 + .5; vec4 mv = mix(A, B, f); float an = max(i2.w, uPx * -mv.z * i3.y); mv.xy += (vec2(-d.y, d.x) * position.y + d * position.x * .8) * an;
        gl_Position = projectionMatrix * mv; ${ARRIMA('.5')} vQ = vec2(f, position.y); vCol = vec4(i2.rgb, i3.z);
      }`, fragmentShader: BR + `
      varying vec2 vQ; varying vec4 vCol;
      void main() { float v = vQ.y * vQ.y, h = exp(-v * 3.2) * (1. - v), n = exp(-v * 16.), u = smoothstep(0., .85, vQ.x) * smoothstep(1., .94, vQ.x), a = h * u * vCol.a;
        vec3 c = vCol.rgb + n * u * .8;
        ${SALIDA('c', 'min(a, 1.)', 'min(a, 1.) * .6')} }` }), 6);
  }
  /** ancho en metros, px: medio ancho mínimo en puntos de pantalla. */
  pon(nace, x0, y0, z0, x1, y1, z1, vel, largo, ancho, px, col, alfa) {
    const D = Math.hypot(x1 - x0, y1 - y0, z1 - z0), o = this.anillos[0].toma(nace + (D + largo) / vel), a = this.a;
    a[o] = x0; a[o + 1] = y0; a[o + 2] = z0; a[o + 3] = nace; a[o + 4] = x1; a[o + 5] = y1; a[o + 6] = z1; a[o + 7] = vel;
    a[o + 8] = col[0]; a[o + 9] = col[1]; a[o + 10] = col[2]; a[o + 11] = ancho; a[o + 12] = largo; a[o + 13] = px; a[o + 14] = alfa; a[o + 15] = (D + largo) / vel;
    return D / vel;
  }
}

/* ---------- estelas: una tira por cohete o pedazo prendido, que se dibuja sola detrás y se deshace ---------- */
const TRAMOS = 16;
const tira = () => {
  const p = [], ix = []; for (let i = 0; i <= TRAMOS; i++) p.push(i / TRAMOS, -1, 0, i / TRAMOS, 1, 0);
  for (let i = 0; i < TRAMOS; i++) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g;
};
export class Estelas extends Capa {
  constructor(escena, U, cap) {
    super(escena, tira(), 4, [cap], new THREE.ShaderMaterial({ ...PREMULT, side: THREE.DoubleSide, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2, i3; uniform float uT, uPx; uniform vec3 uViento; varying vec3 vQ; varying vec4 vCol; varying float vE;
      vec3 en(float s) { vec3 p = mix(i0.xyz, i1.xyz, s); p.y += 4. * i2.x * s * (1. - s); return p; }
      void main() {
        float e = uT - i0.w, T = i1.w; if (e < 0. || e > T + i2.w) { ${AFUERA} }
        float s = position.x * min(e / T, 1.), edad = e - s * T, k = clamp(edad / i2.w, 0., 1.);
        vec3 p = en(s), q = en(s + .02); float an = mix(i2.y, i2.z, sqrt(k)), m = i0.w * 7. + s * 9.;
        p += uViento * edad * .5; p.y += edad * .35; p += vec3(sin(m), cos(m * 1.3), cos(m * .8)) * k * i2.z * .28;
        vec4 mv = viewMatrix * vec4(p, 1.); vec2 d = (viewMatrix * vec4(q - en(s), 0.)).xy; float n = length(d); d = n > 1e-5 ? d / n : vec2(1., 0.);
        an = max(an, uPx * -mv.z * 1.2); mv.xy += vec2(-d.y, d.x) * position.y * an; gl_Position = projectionMatrix * mv; ${ARRIMA('.4')}
        vQ = vec3(s * length(i1.xyz - i0.xyz), position.y, k); vCol = i3; vE = edad;
      }`, fragmentShader: BR + `
      uniform sampler2D uRuido; uniform vec3 uSolC, uCieloC; varying vec3 vQ; varying vec4 vCol; varying float vE;
      void main() { float v = vQ.y * vQ.y, k = vQ.z, n = texture2D(uRuido, vec2(vQ.x * .11 - vE * .05, vQ.y * .16 + vCol.r)).g;
        float a = (1. - v) * smoothstep(k * 1.1 - .15, k * 1.1 + .3, n * .7 + .3 * (1. - v)) * vCol.a * (1. - k) * smoothstep(0., .02, vE); if (a < .004) discard;
        float brasa = smoothstep(.11, 0., vE) * (1. - v); vec3 c = mix(vCol.rgb * (uCieloC + uSolC * (.35 + .3 * vQ.y)), vec3(1.2, .55, .14), brasa);
        ${SALIDA('c', 'a', 'a')} }` }), 4);
  }
  pon(nace, x0, y0, z0, x1, y1, z1, dura, arco, an0, an1, vida, col, alfa) {
    const o = this.anillos[0].toma(nace + dura + vida), a = this.a;
    a[o] = x0; a[o + 1] = y0; a[o + 2] = z0; a[o + 3] = nace; a[o + 4] = x1; a[o + 5] = y1; a[o + 6] = z1; a[o + 7] = dura;
    a[o + 8] = arco; a[o + 9] = an0; a[o + 10] = an1; a[o + 11] = vida; a[o + 12] = col[0]; a[o + 13] = col[1]; a[o + 14] = col[2]; a[o + 15] = alfa;
  }
}

/* ---------- pedazos: chapas y terrones que vuelan, pican una vez y quedan un rato ---------- */
export class Pedazos extends Capa {
  constructor(escena, U, cap) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position; g.deleteAttribute('uv');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 0.22; p.setXYZ(i, x * (1 + s), y * (0.8 - s), z * (1 + s * 0.6)); }
    g.computeVertexNormals();
    super(escena, g, 5, [cap], new THREE.ShaderMaterial({ uniforms: U, toneMapped: false, vertexShader: `
      attribute vec4 i0, i1, i2, i3, i4; uniform float uT; varying vec3 vN, vCol; varying float vH;
      vec3 rota(vec3 v, vec3 a, float g) { float c = cos(g), s = sin(g); return v * c + cross(a, v) * s + a * dot(a, v) * (1. - c); }
      void main() {
        float e = uT - i0.w; if (e < 0. || e >= i3.w) { ${AFUERA} }
        float t = min(e, i1.w), r = clamp((e - i1.w) / .34, 0., 1.); vec3 p = i0.xyz + i1.xyz * t; p.y -= 7. * t * t;
        p.xz += i1.xz * .1 * r; p.y += r * (1. - r) * length(i1.xz) * .22; float g = i2.w * (t + r * .12); vec3 ej = normalize(i2.xyz);
        vec3 s = vec3(1., .35 + .3 * fract(i2.x * 7.), .6 + .5 * fract(i2.z * 5.)) * i3.z * (1. - smoothstep(i3.w - 1.2, i3.w, e));
        p += rota(position * s, ej, g); vN = rota(normal, ej, g); vCol = i4.rgb; vH = i3.x * exp(-e * 2.2); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`, fragmentShader: BR + `
      uniform vec3 uSol, uSolC, uCieloC; varying vec3 vN, vCol; varying float vH;
      void main() { vec3 c = vCol * (uCieloC + uSolC * max(dot(normalize(vN), uSol), 0.)) + vec3(.9, .2, .02) * vH * (.45 + .55 * max(normalize(vN).y, 0.)); ${SALIDA('c', '1.', '1.')} }` }), 0);
  }
  pon(nace, x, y, z, vx, vy, vz, cae, tam, vida, calor, col) {
    const o = this.anillos[0].toma(nace + vida), a = this.a;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = nace; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = cae;
    a[o + 8] = Math.random() - 0.5; a[o + 9] = Math.random() - 0.5; a[o + 10] = Math.random() + 0.01; a[o + 11] = 5 + Math.random() * 14;
    a[o + 12] = calor; a[o + 13] = 0; a[o + 14] = tam; a[o + 15] = vida; a[o + 16] = col[0]; a[o + 17] = col[1]; a[o + 18] = col[2];
  }
}

/* ---------- suelo: quemaduras, huellas, resplandores, aros de polvo, ondas de luz y estelas, apoyados en el relieve por las cuatro puntas ---------- */
/** La estela es un tramo de la V que deja lo que va por el agua: nace del ancho del casco (un cuarto de `ma`) y se abre con los segundos; la punta de atrás es más vieja que la de adelante en `corrida` vidas, para que empalme con el tramo anterior. Cada tramo se pisa medio largo con el de al lado (`PISA`) y se apaga en las puntas, así en una curva no se le ven los cortes. */
export const PISA = 1.5;
export const MARCA = { quemadura: 0, oruga: 1, rueda: 2, luz: 3, aro: 4, onda: 5, estela: 6 };
export class Suelo extends Capa {
  constructor(escena, U, marcas, huellas, alto) {
    super(escena, cuadrado(), 4, [marcas, huellas], new THREE.ShaderMaterial({ ...PREMULT, side: THREE.DoubleSide, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2, i3; uniform float uT; varying vec2 vQ, vW; varying vec4 vCol; varying vec3 vK;
      void main() {
        float e = uT - i2.y, k = e / i2.z; if (e < 0. || k >= 1.) { ${AFUERA} }
        float tipo = floor(i2.w); vec2 q = position.xy, cr = vec2(tipo > 3.5 ? mix(.25, 1., 1. - pow(1. - k, 3.)) : 1.); if (tipo > 5.5) { k = min(k + (1. - q.y) * .5 * fract(i2.w), 1.); cr = vec2(mix(.25, 1., k), 1.); }
        vec2 m = (q * cr) * .5 + .5; float s = sin(i2.x), c = cos(i2.x);
        vec2 o = vec2(q.x * i0.z, q.y * i0.w) * cr; vec3 p = vec3(i0.x + c * o.x + s * o.y, mix(mix(i1.x, i1.y, m.x), mix(i1.z, i1.w, m.x), m.y) + .04, i0.y - s * o.x + c * o.y);
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; ${ARRIMA('.2 + min(i0.z * (tipo > 3.5 ? .16 : tipo > 2.5 ? .42 : .05), 4.5)')}
        vQ = q; vW = p.xz; vCol = i3; vK = vec3(k, tipo, tipo > 5.5 ? cr.x * 4. : o.y + fract(i2.w) * 8.);
      }`, fragmentShader: BR + `
      uniform sampler2D uRuido; uniform vec3 uSolC, uCieloC; varying vec2 vQ, vW; varying vec4 vCol; varying vec3 vK;
      void main() {
        float k = vK.x, a = 0., suma = 1., tapa = 1.; vec3 c = vCol.rgb; vec4 n = texture2D(uRuido, vW * .055), n2 = texture2D(uRuido, vW * .21);
        if (vK.y < .5) { float r = length(vQ) + (n.g - .5) * .55 + (n2.r - .5) * .3; a = smoothstep(.95, .3, r) * (.6 + .4 * n2.g); c = mix(c * 2.2, c, smoothstep(.75, .3, r)) + (n2.b - .5) * .012; a *= 1. - smoothstep(.6, 1., k); }
        else if (vK.y < 2.5) {
          float u = abs(vQ.x), an = fwidth(vK.z); 
          if (vK.y < 1.5) { a = smoothstep(.56, .64, u) * smoothstep(1., .92, u); float d = smoothstep(.75, .25, abs(fract(vK.z * 2.6) - .5) * 2.); a *= mix(.8, .62 + .42 * d, smoothstep(.3, .08, an)); }
          else { a = smoothstep(.66, .76, u) * smoothstep(1., .9, u) * .8; }
          a *= (.55 + .6 * n.r) * (.75 + .5 * n2.g) * (1. - smoothstep(.35, 1., k)) * clamp((1. - abs(vQ.y)) / .165, 0., 1.);
        }
        else if (vK.y < 3.5) { float r = length(vQ); a = pow(max(1. - r, 0.), 1.7) * (1. - k) * (1. - k); tapa = .12; }
        else if (vK.y > 5.5) {                               // estela: la espuma de los dos bordes de la V, rota por el ruido, y el agua revuelta del medio, que se va enseguida
          vec4 n3 = texture2D(uRuido, vW * .47); float u = abs(vQ.x), w = u * vK.z, f = 1. - k;
          vec4 n4 = texture2D(uRuido, vW * .8 + n3.rg * .2); float roto = smoothstep(.3, .7, n4.r * .6 + n3.b * .55), fuera = smoothstep(1., .72, u + (n4.g - .5) * .22);   // la espuma, en copos; el borde, comido por el ruido para que no se vea la costura de un tramo con otro
          a = (smoothstep(.5, .86, u + (n3.g - .5) * .3) * f * sqrt(f) * (.2 + 1.2 * roto) + f * f * .34 * roto * (.3 + n2.r) + smoothstep(1.1, .2, w + (n3.g - .5) * .6) * smoothstep(.32, 0., k) * (.25 + .8 * roto)) * fuera * clamp((1. - abs(vQ.y)) * ${PISA.toFixed(1)}, 0., 1.); c *= uCieloC + uSolC * .7; }
        else if (vK.y > 4.5) { float r = length(vQ); a = (smoothstep(.72, .97, r) * .55 + smoothstep(.9, .965, r)) * smoothstep(1., .985, r) * pow(1. - k, 1.4); tapa = .25; }
        else { float r = length(vQ); a = smoothstep(.45, .85, r + (n.g - .5) * .3) * smoothstep(1., .82, r + (n2.g - .5) * .2) * (1. - k) * (1. - k) * (.5 + n2.r); c *= uCieloC + uSolC * .7; }
        a *= vCol.a; if (a < .004) discard;
        ${SALIDA('c', 'min(a, 1.)', 'min(a, 1.) * tapa')}
      }` }), 1);
    this.alto = alto;
  }
  /** anillo 0: marcas; 1: huellas. (ma, ml) medio ancho y medio largo; giro como en las unidades. */
  pon(anillo, tipo, nace, x, z, ma, ml, giro, vida, col, alfa, corrida = 0) {
    const o = this.anillos[anillo].toma(nace + vida), a = this.a, s = Math.sin(giro), c = Math.cos(giro), H = this.alto;
    a[o] = x; a[o + 1] = z; a[o + 2] = ma; a[o + 3] = ml;
    a[o + 4] = H(x - c * ma - s * ml, z + s * ma - c * ml); a[o + 5] = H(x + c * ma - s * ml, z - s * ma - c * ml); a[o + 6] = H(x - c * ma + s * ml, z + s * ma + c * ml); a[o + 7] = H(x + c * ma + s * ml, z - s * ma + c * ml);
    a[o + 8] = giro; a[o + 9] = nace; a[o + 10] = vida; a[o + 11] = tipo + corrida; a[o + 12] = col[0]; a[o + 13] = col[1]; a[o + 14] = col[2]; a[o + 15] = alfa;
  }
}

/* ---------- números que suben: lo que se acaba de descargar ---------- */
export class Numeros extends Capa {
  constructor(escena, U, cap) {
    super(escena, cuadrado(), 3, [cap], new THREE.ShaderMaterial({ ...PREMULT, depthTest: false, uniforms: U, vertexShader: `
      attribute vec4 i0, i1, i2; uniform float uT; uniform vec3 uPantalla; varying vec2 vQ; varying vec4 vCol; varying vec3 vN;
      void main() {
        float e = uT - i0.w, k = e / i1.w; if (e < 0. || k >= 1.) { ${AFUERA} }
        vec4 c = projectionMatrix * viewMatrix * vec4(i0.xyz, 1.); float px = uPantalla.z, n = i1.y + 1.; vec2 t = vec2(n * .6, 1.) * i1.z * px;
        vec2 s = (c.xy / c.w * .5 + .5) * uPantalla.xy + position.xy * t * .5 + vec2(0., (1. - pow(1. - k, 2.)) * i1.z * 1.5 * px);
        gl_Position = vec4(s / uPantalla.xy * 2. - 1., 0., 1.); vQ = position.xy * .5 + .5; vN = vec3(i1.x, i1.y, n); vCol = vec4(i2.rgb, i2.a * smoothstep(0., .08, k) * (1. - smoothstep(.6, 1., k)));
      }`, fragmentShader: `
      uniform sampler2D uCifras; varying vec2 vQ; varying vec4 vCol; varying vec3 vN;
      void main() {
        float u = vQ.x * vN.z, i = clamp(floor(u), 0., vN.z - 1.), v = i < .5 ? 10. : floor(mod(floor(vN.x / pow(10., vN.y - i) + .001), 10.));
        vec4 x = textureGrad(uCifras, vec2((v + clamp(u - i, .02, .98)) / ${CIFRAS}., vQ.y), vec2(dFdx(vQ.x) * vN.z / ${CIFRAS}., 0.), vec2(0., dFdy(vQ.y)));
        float a = max(x.r, x.g * .7) * vCol.a; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.01, .015, .005), vCol.rgb, x.r), 1.);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` }), 60);
  }
  /** `alto`: de la letra, en puntos de pantalla. */
  pon(nace, x, y, z, valor, alto, vida, col, alfa) {
    const o = this.anillos[0].toma(nace + vida), a = this.a, v = Math.max(0, Math.round(valor)); a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = nace; a[o + 4] = v; a[o + 5] = String(v).length; a[o + 6] = alto; a[o + 7] = vida; a[o + 8] = col[0]; a[o + 9] = col[1]; a[o + 10] = col[2]; a[o + 11] = alfa;
  }
}
