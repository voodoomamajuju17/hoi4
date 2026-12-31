import * as THREE from 'three';
import { Pass, hdrTarget } from './pass.js';

/**
 * Lleva la oclusión y las sombras de contacto de media resolución a la entera, en una sola pasada y una sola textura:
 *   r = oclusión, g = contacto.
 * De los cuatro puntos vecinos pesan los que están a la misma hondura, así el borde de una pared no mancha lo de atrás.
 */
const SUBE = /* glsl */ `
precision highp float;
uniform sampler2D tDepth;
uniform sampler2D tAo;
uniform sampler2D tContacto;
uniform vec2 uMedia;     // tamaño de las dos de entrada
varying vec2 vUv;

void main() {
  float d = texture2D( tDepth, vUv ).r;
  if ( d <= 0.0 ) { gl_FragColor = vec4( 1.0 ); return; }
  vec2 p = vUv * uMedia - 0.5, b = floor( p ), f = p - b;
  vec3 s = vec3( 0.0 );
  for ( int i = 0; i < 4; i ++ ) {
    vec2 o = vec2( i == 1 || i == 3 ? 1.0 : 0.0, i > 1 ? 1.0 : 0.0 );
    vec2 uv = ( b + o + 0.5 ) / uMedia;
    vec2 a = texture2D( tAo, uv ).rg, c = texture2D( tContacto, uv ).rg;
    vec2 l = mix( 1.0 - f, f, o );
    float w = ( l.x * l.y + 0.02 ) * ( exp( -abs( a.g - d ) * 28.0 / max( 0.1, d ) ) + 1e-4 );
    s += vec3( a.r, c.r, 1.0 ) * w;
  }
  gl_FragColor = vec4( s.xy / s.z, 0.0, 1.0 );
}
`;

export class Subida {
  constructor() {
    this.pass = new Pass('ow-subida', SUBE, { tDepth: { value: null }, tAo: { value: null }, tContacto: { value: null }, uMedia: { value: new THREE.Vector2(1, 1) } });
    this.rt = null;
  }
  setSize(w, h) {
    this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    this.rt.texture.name = 'contactos'; this.pass.uniforms.uMedia.value.set(Math.ceil(w / 2), Math.ceil(h / 2));
  }
  render(renderer, gbuffer, ao, contacto) {
    const u = this.pass.uniforms; u.tDepth.value = gbuffer.depthTexture; u.tAo.value = ao; u.tContacto.value = contacto;
    this.pass.render(renderer, this.rt); return this.rt.texture;
  }
  dispose() { this.rt?.dispose(); this.pass.dispose(); }
}

/**
 * Copia la hondura del prepaso al búfer donde se pinta el mundo, corrida apenas para atrás. Sin esto se pintaba entero lo que
 * después tapaba otra cosa: adentro de una fortaleza, cada punto más de dos veces.
 */
const HONDO = /* glsl */ `
precision highp float;
uniform sampler2D tDepth;
uniform vec2 uP;         // projectionMatrix[2][2] y [3][2]
varying vec2 vUv;
void main() {
  float d = texture2D( tDepth, vUv ).r;
  if ( d <= 0.0 ) discard;
  d = d * 1.002 + 0.02;
  gl_FragColor = vec4( 0.0 );
  gl_FragDepth = clamp( 0.5 * ( -uP.x + uP.y / d ) + 0.5, 0.0, 1.0 );
}
`;

export class HonduraPrevia {
  constructor() {
    this.pass = new Pass('ow-hondura-previa', HONDO, { tDepth: { value: null }, uP: { value: new THREE.Vector2() } });
    Object.assign(this.pass.material, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, colorWrite: false });
  }
  render(renderer, gbuffer, camera, rt) {
    const u = this.pass.uniforms, e = camera.projectionMatrix.elements; u.tDepth.value = gbuffer.depthTexture; u.uP.value.set(e[10], e[14]); this.pass.render(renderer, rt);
  }
  dispose() { this.pass.dispose(); }
}
