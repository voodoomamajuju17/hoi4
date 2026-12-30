import * as THREE from 'three';
import { makeNoise, smooth, lerp } from '../../../../shooter/src/battle/noise.js';
import { NUBES } from './suelo.js';
import { SOL } from '../motor.js';
import { aRecto, enRecto } from '../../nucleo/mapa.js';

/**
 * El mar. Una chapa sola a la altura del agua, por sectores como el suelo, con tres datos por vértice: metros hasta la orilla, hondura y metros hasta lo que asome del agua. De ahí sale todo:
 *   color     verde claro en la playa, azul de frío en lo hondo. En lo playo se ve el fondo, que es el suelo de siempre dibujado abajo;
 *   ola       dos lecturas cruzadas de una textura de olas que se repite; el oleaje viene del noroeste, con el viento;
 *   sol       chispas en las caras de las olas que miran al sol. El reflejo entero no llega nunca a esta cámara, que mira desde el sur con el sol de costado: esto es lo que se vería entrecerrando los ojos;
 *   espuma    una línea que lame la arena y dos o tres que vienen avanzando, rotas de a pedazos;
 *   vaivén    la chapa entera sube y baja unos centímetros: en una playa tendida la orilla camina casi un metro, y con ella la arena mojada (playa.js).
 *
 * Recibe sombras, niebla y nubes como todo lo demás. Va antes que las otras cosas transparentes, para que las marcas y el humo se vean encima. Los números de color y de movimiento son a ojo.
 */
const TRAMO = 105, PASO = 3, AFUERA = 6, BORDE = 60;     // lado de cada sector, grilla de adentro y de afuera, y cuánto sigue la chapa después de donde termina el suelo
const TAPA = 3.7, SOBRA = 2.8;                           // hondura desde la que ya no se ve el fondo. El suelo se deja de dibujar más abajo (`seVe`): la cámara mira de costado y por un punto playo se ve uno más hondo

/** Olas que se repiten. rg: cuánto se inclina la cara · b: altura · a: mancha para romper la espuma. */
function texturaOlas(T = 256) {
  const { rnd } = makeNoise(8221), O = [], H = new Float32Array(T * T), X = new Float32Array(T * T), Z = new Float32Array(T * T), d = new Uint8Array(T * T * 4);
  for (let i = 0; i < 30; i++) { const m = 2 + rnd() ** 1.6 * 19, a = 0.95 + (rnd() - 0.5) * 2.3, kx = Math.round(Math.cos(a) * m), kz = Math.round(Math.sin(a) * m), k = Math.hypot(kx, kz) || 1; O.push([kx, kz, 1 / k ** 1.25, rnd() * 6.283]); }
  const sen = Float32Array.from({ length: T }, (_, i) => Math.sin((i / T) * 6.28318)), s = (v) => sen[((v % T) + T) % T | 0];
  let mh = 0, mx = 0;
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const q = j * T + i; let h = 0, x = 0, z = 0; for (const [kx, kz, a, f] of O) { const p = kx * i + kz * j + (f * T) / 6.28318, c = s(p + T / 4) * a; h += s(p) * a; x += c * kx; z += c * kz; }
    H[q] = h; X[q] = x; Z[q] = z; mh = Math.max(mh, Math.abs(h)); mx = Math.max(mx, Math.abs(x), Math.abs(z));
  }
  const g = [7, 15, 33].map((n) => [n, Float32Array.from({ length: n * n }, () => rnd())]), v = (x, y) => g.reduce((t, [n, G], k) => { const a = x * n, b = y * n, i = a | 0, j = b | 0, u = smooth(0, 1, a - i), w = smooth(0, 1, b - j), I = (i + 1) % n, J = (j + 1) % n; return t + lerp(lerp(G[j * n + i], G[j * n + I], u), lerp(G[J * n + i], G[J * n + I], u), w) * [0.5, 0.3, 0.2][k]; }, 0);
  for (let q = 0; q < T * T; q++) { d[q * 4] = 127.5 + (X[q] / mx) * 127; d[q * 4 + 1] = 127.5 + (Z[q] / mx) * 127; d[q * 4 + 2] = 127.5 + (H[q] / mh) * 127; d[q * 4 + 3] = 255 * v((q % T) / T, ((q / T) | 0) / T); }
  const t = new THREE.DataTexture(d, T, T, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const n3 = (v) => v.toArray().map((x) => x.toFixed(4)).join(', ');
function material(U) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aMar; varying vec2 vP; varying vec3 vMar; varying vec3 vOjo; ${NUBES}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position.xz; vMar = aMar; vNube = nube( vP );
transformed.y += .075 * sin( uT * .62 + vP.x * .021 - vP.y * .034 ) + .03 * sin( uT * 1.1 + vP.x * .07 ); vOjo = cameraPosition - transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vP; varying vec3 vMar, vOjo; varying float vNube; uniform sampler2D tOlas; uniform float uT; uniform vec2 uCampo; vec3 cara; float espuma, chispa;`)
      .replace('#include <color_fragment>', `
{
  float s = vMar.x, h = max( vMar.y, 0. );
  // el oleaje: grande y lento, chico y cruzado, y una mancha enorme de viento que lo calma o lo levanta
  vec4 a = texture2D( tOlas, vP / 47. + uT * vec2( .0105, .0148 ) ), b = texture2D( tOlas, mat2( .83, .56, -.56, .83 ) * vP / 17.3 + uT * vec2( -.013, .031 ) );
  float viento = smoothstep( .34, .66, texture2D( tOlas, vP / 310. + uT * .0016 ).a );
  vec2 cae = ( ( a.rg - .5 ) * 1.25 + ( b.rg - .5 ) * .85 ) * ( .55 + .75 * viento ) * smoothstep( .0, 1.6, h + .35 );
  cara = normalize( vec3( -cae.x * .8, 1., -cae.y * .8 ) );
  // color: del verde de la arena al azul petróleo
  vec3 c = mix( vec3( .15, .265, .225 ), vec3( .042, .135, .15 ), smoothstep( .15, 2.6, h ) ); c = mix( c, vec3( .0165, .058, .083 ), smoothstep( 1.8, 7.2, h ) );
  c *= .86 + .3 * a.b + .16 * b.b; c = mix( c, c * vec3( 1.42, 1.38, 1.32 ), viento * .2 * smoothstep( 2., 6., h ) );
  // el rizado de cerca, que además rompe la espuma y las chispas; de lejos la textura se promedia sola y no molesta
  vec4 fino = texture2D( tOlas, mat2( .94, -.34, .34, .94 ) * vP / 3.7 + uT * vec2( .083, -.036 ) ); c *= 1. + ( fino.b - .5 ) * .34 * smoothstep( .2, 1.6, h );
  // espuma: la que lame la arena, las que vienen, y algún copete afuera cuando sopla
  float r = texture2D( tOlas, vP / 12.7 + uT * vec2( .006, .004 ) ).a * .72 + fino.a * .28, R = texture2D( tOlas, vP / 53. - uT * .002 ).a;
  float f = ( s + uT * .85 + ( R - .5 ) * 13. ) / 6.4, l = fract( f ), marcha = smoothstep( .0, .1, l ) * ( 1. - smoothstep( .1, .42, l ) );
  float viene = marcha * smoothstep( .4, .56, r + R * .35 - .12 + l * -.25 ) * ( 1. - smoothstep( 4., 15., s ) ) * ( .5 + .5 * smoothstep( .36, .6, fino.a ) );
  float lame = 1. - smoothstep( .05, .34 + .16 * sin( uT * .62 + vP.x * .09 ), h - ( r - .5 ) * .42 );
  float copete = smoothstep( .7, .82, a.b * .56 + b.b * .5 ) * smoothstep( .35, .8, viento ) * smoothstep( .42, .66, fino.a ) * smoothstep( 16., 40., s ) * .7;
  // y la que rompe contra las piedras, el muelle y los hierros
  float rompe = ( 1. - smoothstep( .1, .9 + .5 * sin( uT * 1.3 + vP.x * .4 + vP.y * .3 ), vMar.z - ( r - .4 ) * 3.4 ) ) * smoothstep( .3, .46, r ); viene = max( viene, rompe );
  espuma = clamp( max( max( viene * .85, lame * smoothstep( .2, .5, r + .12 ) ), copete * smoothstep( 3., 6., h ) ), 0., 1. );
  c = mix( c, vec3( .72, .76, .74 ), espuma );
  // afuera de lo que se juega se apaga, igual que el suelo
  float af = smoothstep( -1., 15., max( abs( vP.x ), abs( vP.y ) ) - uCampo.x + ( r - .5 ) * 9. ); c = mix( c, mix( c, vec3( dot( c, vec3( .3, .5, .2 ) ) ), .4 ) * vec3( .6, .62, .65 ), af );
  diffuseColor.rgb = c; diffuseColor.a = max( smoothstep( -.02, .16, h ) * ( .34 + .66 * smoothstep( .1, ${TAPA.toFixed(1)}, h ) ), espuma * .92 * smoothstep( -.12, .02, vMar.y ) );
  // chispas: caras empinadas de cara al sol. La inclinación va exagerada para que alguna llegue
  vec3 v = normalize( vOjo ), medio = normalize( v + vec3( ${n3(SOL)} ) ), n = normalize( vec3( -cae.x * 3.1, 1., -cae.y * 3.1 ) ), n1 = normalize( vec3( -cae.x * 1.6, 1., -cae.y * 1.6 ) );
  chispa = ( smoothstep( .93, .985, dot( n, medio ) ) * smoothstep( .56, .72, fino.b ) * smoothstep( .42, .68, fino.r ) * 1.9 + pow( max( 0., dot( n1, medio ) ), 9. ) * .09 ) * ( 1. - espuma ) * ( 1. - af * .7 ) * smoothstep( .1, 1.2, h );
  chispa *= mix( .6, .05, smoothstep( 70., 190., length( vOjo ) ) );   // de lejos cada chispa ocupa un punto y parece arroz: que no compita con la tropa
  // el cielo en las caras que se alejan
  float roza = pow( 1. - max( 0., dot( cara, v ) ), 4. ); c = mix( c, vec3( .3, .34, .37 ), roza * .5 * ( 1. - espuma ) ); diffuseColor.rgb = mix( diffuseColor.rgb, c, 1. - af );
}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( ( viewMatrix * vec4( cara, 0. ) ).xyz );')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.directDiffuse *= vNube;
totalEmissiveRadiance += vec3( 1., .86, .62 ) * chispa * dot( reflectedLight.directDiffuse, vec3( .333 ) ) / max( 1e-3, dot( diffuseColor.rgb, vec3( .333 ) ) );`);
  };
  m.customProgramCacheKey = () => 'rts-mar'; return m;
}

/** ¿Se ve el fondo con esta altura de suelo? Suelo lo pregunta para no dibujar lo que tapa el agua. */
export const seVe = (mapa, y) => y > mapa.agua.nivel - TAPA - SOBRA;

export class Mar {
  constructor(motor, mapa, U) {
    this.grupo = new THREE.Group(); this.grupo.name = 'mar'; this.piezas = []; const M = mapa.medio, B = mapa.borde;
    this.U = { tOlas: { value: texturaOlas(motor.nivel === 'baja' ? 128 : 256) }, tNubes: U.tNubes, uT: U.uT, uCampo: U.uCampo }; this.mat = material(this.U); this.mapa = mapa;
    this.U.tOlas.value.anisotropy = Math.min(motor.opciones.aniso, motor.renderer.capabilities.getMaxAnisotropy());
    // lo que asoma: piedras, muelle y hierros. `d`: metros hasta su borde
    this.cosas = [...mapa.rocas.filter((r) => r.esc > 0.9 && mapa.agua.orilla(r.x, r.z) > -0.5).map((r) => ({ x: r.x, z: r.z, r: r.esc, d: (x, z) => Math.hypot(x - r.x, z - r.z) - r.esc * 0.95 })), ...mapa.casas.filter((c) => c.tipo !== 'boya' && mapa.agua.orilla(c.x, c.z) > 1).map((c) => ({ x: c.x, z: c.z, r: Math.hypot(c.ancho, c.largo) / 2, d: c.tipo === 'muelle' ? (x, z) => aRecto(c, x, z) + 1.5 : (x, z) => { const [u, v] = enRecto(c, x, z), a = c.ancho * 0.44, b = c.largo * 0.46, e = (Math.hypot(u / a, v / b) - 1) * a; return c.tipo === 'pecio' ? Math.abs(e) + 0.25 : Math.max(e, -e - 0.8); } }))];   // en los hierros, sólo el contorno: adentro la chapa pasa por arriba de la cubierta
    for (let z = -M; z < M; z += TRAMO) for (let x = -M; x < M; x += TRAMO) this._pieza(x, z, TRAMO, TRAMO, PASO);
    const a = B - M, L = 2 * M; for (const [x, z, w, h] of [[-B, -B, a, a], [-M, -B, L, a], [M, -B, a, a], [-B, -M, a, L], [M, -M, a, L], [-B, M, a, a], [-M, M, L, a], [M, M, a, a]]) this._pieza(x, z, w, h, AFUERA);
    // más allá del suelo, sin mirar nada: hondo y ya
    const F = B + BORDE; for (const [x, z, w, h] of [[-F, -F, 2 * F, BORDE], [-F, -B, BORDE, 2 * B], [B, -B, BORDE, 2 * B]]) this._pieza(x, z, w, h, 30);
    // debajo de donde el suelo ya no se dibuja: una tapa del color del fondo, para que por un costado empinado no se vea el vacío
    const t = new THREE.Mesh(new THREE.PlaneGeometry(2 * B, B - 40).rotateX(-Math.PI / 2).translate(0, mapa.agua.nivel - TAPA - SOBRA - 0.4, -(B + 40) / 2), new THREE.MeshLambertMaterial({ color: new THREE.Color(0.055, 0.075, 0.055) })); t.name = 'tapa'; t.matrixAutoUpdate = false; this.grupo.add(t);
    motor.escena.add(this.grupo);
  }
  _pieza(x0, z0, w, h, p) {
    const { orilla, fondo, nivel } = this.mapa.agua, cosas = this.cosas.filter((c) => c.x + c.r > x0 - 9 && c.x - c.r < x0 + w + 9 && c.z + c.r > z0 - 9 && c.z - c.r < z0 + h + 9), B = this.mapa.borde, a = Math.round(w / p), b = Math.round(h / p), pos = [], mar = [], I = [], D = (v) => Math.min(B, Math.max(-B, v)); let hay = false;
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const x = x0 + i * p, z = z0 + j * p, s = orilla(D(x), D(z)); pos.push(x, nivel, z); mar.push(s, nivel - fondo(D(x), D(z)), cosas.reduce((m, c) => Math.min(m, c.d(x, z)), 9)); }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i, L = [k, k + 1, k + a + 1, k + a + 2]; if (L.every((q) => mar[q * 3 + 1] < -0.35)) continue; hay = true; I.push(L[0], L[2], L[1], L[1], L[2], L[3]); }
    if (!hay) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: (pos.length / 3) * 4 }, (_, q) => (q % 4 === 1 ? 127 : 0)), 4, true)); g.setAttribute('aMar', new THREE.Float32BufferAttribute(mar, 3)); g.setIndex(I);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + w / 2, nivel, z0 + h / 2), Math.hypot(w, h) / 2);
    const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -5; m.name = 'mar'; this.grupo.add(m); this.piezas.push({ x0, x1: x0 + w, z0, z1: z0 + h, m });
  }
  actualiza(toca) { for (const p of this.piezas) p.m.visible = toca(p.x0, p.x1, p.z0, p.z1); }
}
