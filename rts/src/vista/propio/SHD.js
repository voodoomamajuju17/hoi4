/**
 * El Directorio en el campo: por dónde corre su gente, dónde está el barro y a quién mojó el Jiaolong. Lo ven los dos, menos lo que se está apuntando. Se lee sin cartel:
 *   el canal      una cinta de agua entre dos cordones de hormigón, pegada al relieve, con el agua que corre desde el Centro para afuera. Marcado y sin cavar, dos rayas cortadas en el suelo; mientras cavan, la zanja seca que avanza. Tapado, o sin agua porque se cortó antes: verde sucio y quieta
 *   la esclusa    dos machones con un sello de bronce arriba, donde nace del Centro y cada tres tramos. Las hojas, abiertas mientras corre; si no corre, se cierran
 *   el barro      la franja marrón encharcada, con su reloj; se seca de a poco antes de irse
 *   lo mojado     gotas que caen arriba de la cabeza · el chorro del Jiaolong, un arco de agua que empieza finito y se abre
 * Toda la red y el barro van en una sola malla y un solo dibujo (`Cinta`); el agua que vuela, en otros dos que sólo están si hay un Jiaolong (`Chorros`, `Gotas`). Las esclusas van en el dibujo de los edificios: son los PROPIOS de tools/edificios/shd.mjs.
 */
import * as THREE from 'three';
import { Vista, COLORES } from './piezas.js';
import { NUBES } from '../campo/suelo.js';
import { MARCA } from '../fx/capas.js';
import { C } from '../fx/texturas.js';
import { az, R, TIERRA, POLVO } from '../fx/paleta.js';
import { F, T } from '../../nucleo/datos.js';
import { HOJA, libro, hechos, mojada, engancha, losQueRompe } from '../../nucleo/propio/SHD.js';
import { apuntado } from '../../facciones/SHD.js';

const { sin, cos, max, min, abs, atan2, hypot, round, floor, PI } = Math, L_ = HOJA.tramo, LADO = HOJA.lado;
const COLS = [-4.7, -3.6, -3, -2.5, 0, 2.5, 3, 3.6, 4.7], COLB = [-12.8, -9, -4.5, 0, 4.5, 9, 12.8];     // metros del eje: dónde se quiebra el corte del canal, y el del barro
const LLENA = 1.4, GOTAS = 72, CHORROS = 24, VIDA = 0.72, BRONCE = new THREE.Color(0xb9762c), MATE = new THREE.Color(0x4d4334);   // segundos en llenarse un tramo · gotas y chorros a la vez · segundos que se ve un chorro
const ESPUMA = [0.62, 0.78, 0.76], BARRO = [0.16, 0.11, 0.065];
/** Metros del punto al tramo; y al rectángulo del barro, corridos para que su borde también quede en `LADO`. */
const alTramo = (t, x, z) => { const s = max(0, min(L_, (x - t.x) * t.ux + (z - t.z) * t.uz)); return hypot(x - t.x - t.ux * s, z - t.z - t.uz * s); }, alBarro = (t, x, z, ella) => { const s = (x - t.x) * t.ux + (z - t.z) * t.uz; return max(abs((x - t.x) * t.uz - (z - t.z) * t.ux), LADO + max(ella && t.ya ? -99 : -s, ella && t.yb ? -99 : s - L_)); };

/* ---------------------------------------------------------------- la cinta */
const VERTICE = `#include <common>
attribute vec4 aC, aE; varying vec4 vC, vE; varying vec3 vP; ${NUBES}`;
const FRAGMENTO = `#include <common>
varying vec4 vC, vE; varying vec3 vP; varying float vNube; uniform sampler2D tDetalle, tNubes; uniform float uT, uMar; uniform vec3 uDuenio; float brilla = 0., plano = 0.;
float raya( float x, float p, float a ) { float q = x / p, w = fwidth( q ), f = abs( fract( q ) - .5 ) * 2.; return mix( smoothstep( 1. - a - w * 2., 1. - a + w * 2., f ), a, smoothstep( .25, .6, w ) ); }`;
/* vC: metros del eje, con signo · metros por el canal desde el Centro · metros al eje del suyo · cuánto más lejos le queda el de al lado. vE: metros que faltan para que llegue la pala, con el signo cambiado · cuánta agua, de 0 a 1 · 1 si corre · qué es (0 canal, 1 barro) */
const COLOR = `
{
  if ( vC.w < -.3 ) discard; float u = vC.x, s = vC.y, d = min( vC.z, vC.z + vC.w ), a = 0.; vec3 c = vec3( 0. );
  vec4 g = texture2D( tDetalle, vP.xz / 7.3 ), f = texture2D( tDetalle, vP.xz / 2.1 );
  if ( vE.w > .5 ) {
    // el barro: marrón, mojado, con charcos de agua sucia donde pican las gotas; al final se seca y se va
    float b = ${LADO.toFixed(1)} - d, queda = vE.y, n = texture2D( tNubes, vP.xz / 31. ).r * .5 + g.g * .3 + f.b * .2; a = smoothstep( -.2, .9, b + ( n - .5 ) * 5. ) * smoothstep( 0., .22, queda );
    float ch = smoothstep( .53, .56, texture2D( tNubes, vP.xz / 23. + .37 ).r + ( g.g - .5 ) * .07 + ( queda - 1. ) * .2 ) * smoothstep( .6, 2.4, b ), seco = smoothstep( .42, .56, n );
    c = mix( vec3( .05, .03, .015 ), vec3( .15, .1, .055 ), seco ); vec2 ce = floor( vP.xz / 3.4 ), pi = fract( vP.xz / 3.4 ) - .5; float az = fract( sin( dot( ce, vec2( 12.99, 78.23 ) ) ) * 437.5 ), an = fract( uT * .7 + az ), o = smoothstep( .06, .0, abs( length( pi + ( az - .5 ) * .3 ) - an * .42 ) ) * ( 1. - an );
    c = mix( c, mix( vec3( .07, .062, .04 ), vec3( .165, .16, .12 ), smoothstep( .4, .54, texture2D( tNubes, vP.xz / 11. + uT * .012 ).r ) ) + o * .16, ch ); plano = ch; brilla = ch * .16;
    float w = fwidth( d ) + .16; float filo = smoothstep( w, 0., abs( b - .35 ) ) * raya( s, 3., .62 ) * queda; c = mix( c, uDuenio, filo ); a = max( a, filo ); brilla = max( brilla, filo * .55 );
  } else {
    float w = fwidth( d ), cava = smoothstep( -.4, .5, vE.x + ( g.g - .5 ) * 1.4 ), agua = smoothstep( 0., 1., vE.y * 1.5 - .25 - ( f.g - .5 ) * .3 );
    // lo que está marcado: dos rayas cortadas y el piso apenas teñido
    float m = smoothstep( .17 + w, .1, abs( d - 4.3 ) ) * step( .42, fract( s / 2.4 ) ) * step( vC.w, 1e3 ); vec3 cm = uDuenio; float am = max( m * .95, step( d, 4.3 ) * .13 );
    // la zanja: tierra amontonada, cordón de hormigón con su junta, pared en sombra y fondo
    float tierra = smoothstep( 4.65, 3.7, d + ( g.g - .5 ) * 1.6 ); c = mix( vec3( .15, .1, .055 ), vec3( .24, .17, .1 ), g.g );
    float h = smoothstep( 3.72 + w, 3.66, d ), k = .78 + .5 * g.b; vec3 cemento = vec3( .5, .55, .5 ) * k * ( 1. - .5 * raya( s, 3., .05 ) ); c = mix( c, cemento, h ); float filo = h * smoothstep( .1 + w, .04, abs( d - 3.32 ) ); c = mix( c, uDuenio * .9, filo * .9 * agua ); brilla = filo * agua * .22;
    float p = smoothstep( 2.98, 2.9 - w, d ); c = mix( c, vec3( .03, .036, .03 ), p ); vec3 fondo = mix( vec3( .06, .042, .024 ), vec3( .12, .085, .05 ), f.g );
    float q = smoothstep( 2.72, 2.6 - w, d ); c = mix( c, fondo, q );
    // el agua: verde jade, con hilos que corren para afuera y una crecida que pasa cada tanto; quieta, sucia y con manchas
    float va = uT * 5.2; vec2 e = vec2( u * .19, ( s - va ) * .035 ); float hilo = texture2D( tDetalle, e ).g * .55 + texture2D( tDetalle, vec2( u * .37 + .4, ( s - va * 1.35 ) * .06 ) ).b * .45, hondo = smoothstep( 2.6, .4, d );
    vec3 viva = mix( vec3( .05, .33, .27 ), vec3( .012, .17, .16 ), hondo ); float cresta = smoothstep( .5, .7, hilo ), pasa = fract( ( s - uT * 11. ) / 30. ); pasa = smoothstep( .62, .86, pasa ) * smoothstep( 1., .88, pasa );
    viva = mix( viva, vec3( .3, .78, .66 ), cresta * .7 ) + vec3( .1, .3, .26 ) * pasa; float orilla = smoothstep( 2., 2.6, d + ( hilo - .5 ) * 1.6 ); viva = mix( viva, vec3( .66, .85, .79 ), orilla * .55 );
    float nata = smoothstep( .47, .53, texture2D( tNubes, vec2( u, s ) / 17. + uT * .003 ).r + ( g.g - .5 ) * .12 ); vec3 muerta = mix( mix( vec3( .012, .026, .02 ), vec3( .03, .05, .036 ), orilla ), mix( vec3( .1, .12, .035 ), vec3( .16, .18, .06 ), f.g ), nata * .85 ); vec3 ag = mix( muerta, viva, vE.z );
    c = mix( c, ag, q * agua ); plano = q * agua; brilla = max( brilla, plano * vE.z * ( .12 + cresta * .34 + pasa * .3 ) );
    a = mix( am, max( tierra, h ), cava ); c = mix( cm, c, cava ); brilla = mix( m * .5, brilla, cava );
  }
  a *= smoothstep( uMar - .1, uMar + .3, vP.y ); if ( a < .01 ) discard; diffuseColor = vec4( c, a );
}`;
function tinta(U) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', VERTICE).replace('#include <begin_vertex>', `#include <begin_vertex>
{ float d = min( aC.z, aC.z + aC.w ), k = clamp( aE.x * .5 + .5, 0., 1. ); transformed.y += aE.w > .5 ? .05 : .05 + k * ( .02 + .3 * smoothstep( 2.5, 3., d ) * smoothstep( 4.7, 3.55, d ) ); }
vC = aC; vE = aE; vP = transformed; vNube = nube( position.xz );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAGMENTO).replace('#include <color_fragment>', COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif ( vE.w < .5 ) normal = normalize( mix( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), normal, max( plano, .35 ) ) );')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vNube; totalEmissiveRadiance += diffuseColor.rgb * brilla;');
  }; m.customProgramCacheKey = () => 'rts-canal'; return m;
}
/** Todos los tramos y el barro, en una malla. Se rehace cuando hay uno más o uno menos; lo que se cava, se llena o se tapa sólo cambia `aE`. */
class Cinta {
  constructor(motor, mapa, color) {
    const S = motor.U; this.motor = motor; this.mapa = mapa; this.U = { tDetalle: S.tDetalle, tNubes: S.tNubes, uT: S.uT, uMar: { value: mapa.agua ? mapa.agua.nivel : -1e3 }, uDuenio: { value: new THREE.Color(...color) } };
    this.m = new THREE.Mesh(new THREE.BufferGeometry(), tinta(this.U)); Object.assign(this.m, { name: 'shd-canal', frustumCulled: false, matrixAutoUpdate: false, receiveShadow: true, renderOrder: -4, visible: false }); motor.escena.add(this.m); this.de = [];
  }
  /** `L`: [{ x, z, x2, z2, s: metros desde el Centro hasta su punta, barro }] */
  rehace(L) {
    const pos = [], aC = [], I = [], H = this.mapa.alto, Q = L.map((t) => ({ ...t, ux: (t.x2 - t.x) / L_, uz: (t.z2 - t.z) / L_ })); this.de = [];
    for (const t of Q) if (t.barro) for (const o of Q) if (o !== t && o.barro && abs(o.ux * t.ux + o.uz * t.uz) > 0.995) { if (min(hypot(o.x - t.x, o.z - t.z), hypot(o.x2 - t.x, o.z2 - t.z)) < 0.4) t.ya = 1; if (min(hypot(o.x - t.x2, o.z - t.z2), hypot(o.x2 - t.x2, o.z2 - t.z2)) < 0.4) t.yb = 1; }   // donde sigue derecho no hay borde: así se mide el suyo, no el de los otros
    for (const t of Q) {
      const cerca = Q.filter((o) => o !== t && !o.barro === !t.barro && hypot(o.x + o.x2 - t.x - t.x2, o.z + o.z2 - t.z - t.z2) < 2 * (L_ + (t.barro ? 2 * LADO : 10))), sigue = (x, z) => cerca.some((o) => abs(o.ux * t.ux + o.uz * t.uz) > 0.995 && min(hypot(o.x - x, o.z - z), hypot(o.x2 - x, o.z2 - z)) < 0.4);
      const mide = t.barro ? alBarro : alTramo, U = t.barro ? COLB : COLS, A = [...(sigue(t.x, t.z) ? [] : t.barro ? [-1.6] : [-4.7, -2.8]), 0, 3, 6, 9, L_, ...(sigue(t.x2, t.z2) ? [] : t.barro ? [L_ + 1.6] : [L_ + 2.8, L_ + 4.7])], b = pos.length / 3; this.de.push({ b, n: A.length * U.length, a: A, w: U.length });
      A.forEach((a, j) => U.forEach((u, i) => {
        const x = t.x + t.ux * a - t.uz * u, z = t.z + t.uz * a + t.ux * u, d = mide(t, x, z, true), o = cerca.reduce((m, q) => min(m, mide(q, x, z)), 1e4); pos.push(x, H(x, z), z); aC.push(u, t.s - L_ + a, d, min(o - d, 50));
        if (i && j) { const k = b + j * U.length + i, w = k - U.length; I.push(w - 1, w, k - 1, w, k, k - 1); }
      }));
    }
    const g = this.m.geometry; g.dispose(); const n = (this.m.geometry = new THREE.BufferGeometry()), N = pos.length / 3; n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: N * 4 }, (_, q) => (q % 4 === 1 ? 127 : 0)), 4, true)); n.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 4)); n.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage)); n.setIndex(I); this.m.visible = N > 0; this.puesto = L.map(() => null);
  }
  /** Cómo está ése: metros cavados, cuánta agua, y cuánto corre. */
  pinta(k, cavado, agua, corre, barro) {
    const p = this.puesto[k], D = this.de[k]; if (p && abs(p[0] - cavado) < 0.02 && abs(p[1] - agua) < 0.004 && abs(p[2] - corre) < 0.004) return; this.puesto[k] = [cavado, agua, corre]; const E = this.m.geometry.attributes.aE;
    for (let q = 0; q < D.n; q++) { const a = max(0, min(L_, D.a[floor(q / D.w)])); E.setXYZW(D.b + q, cavado >= L_ ? 9 : cavado - a - 0.05, agua, corre, barro ? 1 : 0); } E.needsUpdate = true;
  }
  suelta() { this.motor.escena.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

/* ---------------------------------------------------------------- el agua que vuela */
const LUZ = 'vec3( 1.05, 1.08, 1.02 )';
/** Los chorros: cada uno es una tira en arco de la boca al que moja, de frente a la cámara. */
class Chorros {
  constructor(motor) {
    const g = new THREE.InstancedBufferGeometry(), n = 14, p = [], I = []; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I);
    for (const [k, w] of [['aA', 3], ['aB', 3], ['aN', 2]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(CHORROS * w).fill(-99), w).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = CHORROS; this.motor = motor; this.k = 0; this.quien = []; this.U = { uAhora: { value: 0 }, tDetalle: motor.U.tDetalle };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.U, vertexShader: `
      attribute vec3 aA, aB; attribute vec2 aN; uniform float uAhora; varying vec4 vQ; varying float vE;
      void main() {
        float e = uAhora - aN.x, k = position.x, L = distance( aA, aB ); if ( e < 0. || e > ${VIDA} ) { gl_Position = vec4( 2., 2., 2., 1. ); return; }
        vec3 d = aB - aA, p = aA + d * k; float alto = .1 * L + .3; p.y += alto * 4. * k * ( 1. - k ) - max( 0., e - .5 ) * 3. * k; vec3 t = normalize( d + vec3( 0., alto * 4. * ( 1. - 2. * k ), 0. ) ), l = normalize( cross( t, cameraPosition - p ) );
        p += l * position.y * mix( .13, .74, k * k * .6 + k * .4 ); vQ = vec4( k, position.y, L, aN.y ); vE = e; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. );
      }`, fragmentShader: `
      uniform sampler2D tDetalle; varying vec4 vQ; varying float vE;
      void main() {
        float k = vQ.x, v = vQ.y, l = k * vQ.z, frente = smoothstep( 0., .1, vE / .2 - k ), cola = smoothstep( ${VIDA}, ${VIDA} - .24, vE + ( 1. - k ) * .12 );
        float n = texture2D( tDetalle, vec2( ( l - vE * 26. ) * .045, v * .09 + vQ.w ) ).g * .6 + texture2D( tDetalle, vec2( ( l - vE * 31. ) * .13, v * .21 + vQ.w * 3. ) ).b * .4;
        float roto = smoothstep( .28, .52, n + .3 * ( 1. - k ) - abs( v ) * .22 ), a = smoothstep( 1., .55, abs( v ) ) * mix( 1., roto, .35 + k * .6 ) * frente * cola; if ( a < .01 ) discard;
        vec3 c = mix( vec3( .16, .5, .5 ), vec3( .84, .96, .95 ), smoothstep( .35, .68, n + .22 * ( 1. - abs( v ) ) ) ) * ${LUZ}; gl_FragColor = vec4( c, a * .92 ); #include <colorspace_fragment>
      }`.replace(' #include', '\n#include') })); Object.assign(this.m, { frustumCulled: false, matrixAutoUpdate: false, renderOrder: 6, name: 'shd-chorro', visible: false }); motor.escena.add(this.m); this.hasta = -1;
  }
  pon(t, A, B, de, a) { const { aA, aB, aN } = this.m.geometry.attributes, k = this.k++ % CHORROS; this.quien[k] = [t, de, a]; aA.setXYZ(k, ...A); aB.setXYZ(k, ...B); aN.setXY(k, t, R()); aA.needsUpdate = aB.needsUpdate = aN.needsUpdate = true; this.hasta = t + VIDA; }
  /** El que tira anda y el mojado también: mientras se ve, las puntas van con ellos. `boca(de)` y `pecho(a)`: dónde están ahora, o null. */
  actualiza(t, boca, pecho) {
    this.U.uAhora.value = t; this.m.visible = t < this.hasta; if (!this.m.visible) return; const { aA, aB } = this.m.geometry.attributes;
    for (let k = 0; k < CHORROS; k++) { const q = this.quien[k]; if (!q || t - q[0] > VIDA) continue; const A = boca(q[1]), B = pecho(q[2]); if (A) aA.setXYZ(k, A.x, A.y, A.z); if (B) aB.setXYZ(k, ...B); } aA.needsUpdate = aB.needsUpdate = true;
  }
  suelta() { this.motor.escena.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
/** Las gotas de los que están mojados: un cuadrito por cabeza, con tres que caen. */
class Gotas {
  constructor(motor) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(GOTAS * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; this.motor = motor; this.n = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uT: motor.U.uT }, vertexShader: `
      attribute vec4 aP; varying vec2 vQ; varying float vN;
      void main() { vec4 p = viewMatrix * vec4( aP.xyz, 1. ); float e = max( .95, -p.z * .0125 ); p.xy += position.xy * e; p.y += e * .7; vQ = position.xy; vN = aP.w; gl_Position = projectionMatrix * p; }`, fragmentShader: `
      uniform float uT; varying vec2 vQ; varying float vN;
      float gota( vec2 p, float r ) { p.y += r * .25; float w = r * clamp( 1. - max( p.y, 0. ) / ( r * 2.1 ), 0., 1. ); return p.y > 0. ? max( abs( p.x ) - w, p.y - r * 2.1 ) : length( p ) - r; }
      void main() {
        float d = 9.; for ( float i = 0.; i < 3.; i ++ ) { float k = fract( uT * 1.15 + vN + i / 3. ); d = min( d, gota( vQ - vec2( ( i - 1. ) * .56, .62 - k * 1.25 ), .2 * smoothstep( 0., .18, k ) * smoothstep( 1., .82, k ) + .02 ) ); }
        float w = fwidth( d ), a = smoothstep( w, -w, d - .085 ); if ( a < .02 ) discard; vec3 c = mix( vec3( .3, .82, .95 ), vec3( .01, .05, .07 ), smoothstep( -w, w, d ) ); gl_FragColor = vec4( c, a );
        #include <colorspace_fragment>
      }` })); Object.assign(this.m, { frustumCulled: false, matrixAutoUpdate: false, renderOrder: 89, name: 'shd-gotas', visible: false }); motor.escena.add(this.m);
  }
  empieza() { this.n = 0; }
  pon(x, y, z, i) { if (this.n < GOTAS) this.m.geometry.attributes.aP.setXYZW(this.n++, x, y, z, (i * 0.37) % 1); }
  termina() { const g = this.m.geometry; this.m.visible = this.n > 0; g.instanceCount = this.n; if (this.n) g.attributes.aP.needsUpdate = true; }
  suelta() { this.motor.escena.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

export default class Directorio extends Vista {
  constructor(d) { super(d); this.pisos = new Set(['canal', 'barro']); this.cinta = this.chorros = this.gotas = null; this.clave = ''; this.va = new Map(); this.oyo = new Map(); this.junta = 0; }
  get color() { return this.b === this.yo || this.yo < 0 && !this.b ? 'mio' : 'suyo'; }
  _suena(k, x, z) { this.sonido?.propio?.('SHD', k, x, z); }

  evento(e) {
    if (e.q === 'tiro') return void (this.P.bando[e.de] === this.b && this.P.tipo[e.de] === T.jia && this._chorro(e)); if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== this.b || e.bando !== this.yo) return;
    if (e.clave === 'canal') this._suena('corre', e.x, e.z); else if (e.clave === 'tapan') this._suena('tapa', e.x, e.z); else if (e.clave === 'compuerta') { this._suena('abre', e.x, e.z); this._rompe(); }
  }

  /* ---------- la cinta */
  /** La red como está ahora. Lo que recién se cavó se llena de a poco, y lo que se corta se apaga: `va` guarda por dónde anda cada tramo. */
  _red(dt) {
    const P = this.P, X = libro(P, this.b), W = X.barro > P.t ? P.pisos.get(X.lodo) : null, clave = `${X.red.map((t) => t.n).join()}|${W ? X.lodo : ''}`; if (!this.cinta) { if (clave === '|') return; this.cinta = new Cinta(this.motor, this.piezas.mapa, COLORES[this.color]); }
    if (clave !== this.clave) {
      this.clave = clave; this.cinta.rehace([...X.red.map((t) => ({ x: t.x, z: t.z, x2: t.x2, z2: t.z2, s: t.a })), ...(W ? W.mas.map((t, k) => ({ ...t, s: (k + 1) * L_, barro: 1 })) : [])]); const hay = new Set(X.red.map((t) => t.n)); for (const n of this.va.keys()) if (!hay.has(n)) this.va.delete(n);
      for (const t of X.red) if (!this.va.has(t.n)) { this.va.set(t.n, { agua: t.va >= 1 && dt === 0 ? 1 : 0, corre: t.corre }); for (let a = 1; a < L_; a += 3) this.terreno?.despeja(t.x + ((t.x2 - t.x) * a) / L_, t.z + ((t.z2 - t.z) * a) / L_, 5.4); }
    }
    X.red.forEach((t, k) => { const v = this.va.get(t.n), f = dt / LLENA; v.agua = min(1, v.agua + (t.va >= 1 ? f : 0)); v.corre += max(-f, min(f, (t.corre ? 1 : 0) - v.corre)); this.cinta.pinta(k, t.va * L_, v.agua, v.corre); });
    if (W) { const q = min(1, (X.barro - P.t) / 7) * min(1, (HOJA.barro - X.barro + P.t) / 0.5 + 0.15); W.mas.forEach((_, k) => this.cinta.pinta(X.red.length + k, L_, q, 0, true)); }
  }
  /** Las esclusas: donde sale del Centro y cada tres tramos. La hoja gira en su machón. */
  solidos(_a, dt) {
    const P = this.P, E = this.edificios; if (!E || !this.modelos?.m.SHD_pilar) return; const H = this.piezas.mapa.alto;
    for (const t of hechos(P, this.b)) {
      if (round(t.a / L_) % 3 !== 1) continue; const v = this.va.get(t.n)?.corre ?? t.corre, g = atan2(t.x2 - t.x, t.z2 - t.z), s = sin(g), c = cos(g), y = H(t.x, t.z), o = { giro: g, semilla: t.n }; E.pieza('SHD_pilar', this.b, t.x, y, t.z, o); E.pieza('SHD_sello', this.b, t.x, y, t.z, { ...o, color: v > 0.5 ? BRONCE : MATE, golpe: v * 0.25 });
      for (const q of [-1, 1]) { const x = q * 3.15, cerrada = q < 0 ? 0.3 : PI - 0.3, abierta = q < 0 ? -PI / 2 : 1.5 * PI; E.pieza('SHD_hoja', this.b, t.x + x * c, y, t.z - x * s, { giro: g + cerrada + (abierta - cerrada) * v, sombra: false }); }
    }
  }
  /** La pala: tierra que salta donde están cavando. */
  _cavan(dt) {
    const fx = this.fx, H = this.piezas.mapa.alto; for (const t of libro(this.P, this.b).red) { if (t.va >= 1) { this.oyo.delete(t.n); continue; } const antes = this.oyo.get(t.n) ?? t.va; this.oyo.set(t.n, t.va); if (t.va <= antes || !fx || !dt) continue;
      const x = t.x + (t.x2 - t.x) * t.va, z = t.z + (t.z2 - t.z) * t.va; if (R() > dt * 9 || !fx.enCuadro(x, H(x, z) + 1, z, 0.1)) continue; const u = az(-2.6, 2.6), X = x - ((t.z2 - t.z) / L_) * u, Z = z + ((t.x2 - t.x) / L_) * u, y = H(X, Z) + 0.2; fx.humo.pon(fx.t, X, y, Z, az(-1, 1), az(1.5, 3), az(-1, 1), az(0.7, 1.2), 0.35, az(1.1, 1.8), 2.4, -1.5, C.polvo + (R() * C.polvos | 0), 0, R() < 0.5 ? TIERRA : POLVO, 0.6); for (let k = 0; k < 2; k++) fx.pedazos.pon(fx.t, X, y, Z, az(-2.4, 2.4), az(2.5, 5), az(-2.4, 2.4), az(0.5, 0.9), az(0.08, 0.18), 1.6, 0, TIERRA); }
  }
  /** Se abrió: el agua que revienta a lo largo de los tres tramos, y tierra para los dos lados. */
  _rompe() {
    const P = this.P, fx = this.fx, W = P.pisos.get(libro(P, this.b).lodo); if (!W || !fx) return; const t = fx.t, H = this.piezas.mapa.alto;
    W.mas.forEach((m, k) => { for (let i = 0; i < 9; i++) {
      const a = R(), x = m.x + (m.x2 - m.x) * a, z = m.z + (m.z2 - m.z) * a, q = R() < 0.5 ? -1 : 1, nx = (-(m.z2 - m.z) / L_) * q, nz = ((m.x2 - m.x) / L_) * q, y = H(x, z) + 0.3, n = t + k * 0.09 + R() * 0.25; if (!fx.enCuadro(x, y, z, 0.3)) continue; const v = az(6, 13);
      fx.humo.pon(n, x, y, z, nx * v, az(4, 9), nz * v, az(0.8, 1.5), 0.8, az(2.6, 4.4), 1.7, -5, C.polvo + (R() * C.polvos | 0), 0, i % 3 ? ESPUMA : BARRO, 0.85); fx.pedazos.pon(n, x, y, z, nx * v, az(5, 9), nz * v, az(0.8, 1.3), az(0.1, 0.26), 2, 0, i % 2 ? TIERRA : ESPUMA);
    } this.terreno?.despeja((m.x + m.x2) / 2, (m.z + m.z2) / 2, 2 * LADO - 5); fx.suelo.pon(0, MARCA.aro, t + k * 0.09, (m.x + m.x2) / 2, (m.z + m.z2) / 2, 15, 15, R() * 6, 1.1, ESPUMA, 0.7); });
  }

  /* ---------- el Jiaolong */
  /** La punta del cañón, como se la ve ahora, o null si no está en el cuadro. */
  _boca(i) { const P = this.P, v = (this._v ??= new THREE.Vector3()).set(NaN, 0, 0); if (!P.vivo[i] || P.tipo[i] !== T.jia) return null; this.unidades?.boca?.(i, v); return abs(v.x - P.x[i]) + abs(v.z - P.z[i]) < 14 ? v : null; }
  _pecho(i) { if (!(i >= 0) || !this.P.vivo[i]) return null; const [x, z] = this.piezas.donde(i); return [x, this.piezas.mapa.alto(x, z) + min(2.4, this.piezas.techo(i) * 0.6), z]; }
  _chorro(e) {
    const fx = this.fx; if (!fx) return; const t = fx.t, H = this.piezas.mapa.alto; if (!fx.enCuadro(e.x0, H(e.x0, e.z0) + 1, e.z0) && !fx.enCuadro(e.x1, H(e.x1, e.z1) + 1, e.z1)) return; const v = this._boca(e.de) ?? { x: e.x0, y: H(e.x0, e.z0) + 1.6, z: e.z0 }, [x, y, z] = this._pecho(e.a) ?? [e.x1, H(e.x1, e.z1) + 0.2, e.z1];
    this.chorros ??= new Chorros(this.motor); this.chorros.pon(t, [v.x, v.y, v.z], [x, y, z], e.de, e.a); this.gotas ??= new Gotas(this.motor);
    if (t > (this.suena ?? 0)) { this.suena = t + 0.42; this._suena('moja', e.x0, e.z0); }
    // donde pega: rocío, gotas gordas y el redondel mojado, que es hasta donde frena
    for (let k = 0; k < 4; k++) { const w = R() * 6.28, q = az(1.5, 4.5); fx.humo.pon(t + 0.16 + k * 0.05, x, y, z, cos(w) * q, az(1.5, 4), sin(w) * q, az(0.5, 0.8), 0.4, az(1.3, 2.1), 2.4, -3, C.polvo + (R() * C.polvos | 0), 0, ESPUMA, 0.62); fx.pedazos.pon(t + 0.16, x, y, z, cos(w) * q * 1.6, az(2, 5), sin(w) * q * 1.6, az(0.5, 0.8), az(0.06, 0.13), 0.9, 0, ESPUMA); }
    if (t > (this.moja ?? 0)) { this.moja = t + 0.9; fx.suelo.pon(0, MARCA.aro, t + 0.16, x, z, HOJA.cerca, HOJA.cerca, R() * 6, 1, ESPUMA, 0.5); }
  }
  /** Arriba de cada mojado, sus gotas. */
  _mojados() {
    const P = this.P, G = this.gotas, M = P.propio[this.b].moja; if (!M?.size) { if (G?.n) { G.empieza(); G.termina(); } return; } this.gotas ??= new Gotas(this.motor); const g = this.gotas; g.empieza();
    for (const i of M.keys()) if (mojada(P, this.b, i) && P.vivo[i] && !P.fuera[i]) { const [x, z] = this.piezas.donde(i); g.pon(x, this.piezas.mapa.alto(x, z) + this.piezas.techo(i) + 0.35, z, i); } g.termina();
  }

  actualiza(_a, dt) {
    this._red(dt); this._cavan(dt); this.chorros?.actualiza(this.fx?.t ?? 0, (i) => this._boca(i), (i) => this._pecho(i)); this._mojados(); const P = this.P, X = libro(P, this.b), p = this.piezas, c = this.color, W = X.barro > P.t ? P.pisos.get(X.lodo) : null;
    if (W) p.cartel(W.x, W.z, `0:${String(Math.ceil(X.barro - P.t)).padStart(2, '0')}`, { color: c === 'mio' ? 'ambar' : 'suyo', alto: 3, talla: 1.4 });
    // lo que están tapando: el círculo que se llena; y tapado, el gris
    for (const t of X.red) if (t.va >= 1 && (t.tapado || t.pisa)) { const x = (t.x + t.x2) / 2, z = (t.z + t.z2) / 2; if (t.tapado) p.camino([[t.x, t.z], [t.x2, t.z2]], { ancho: 8.4, color: 'gris', a: 0.8 }); p.circulo(x, z, 4.2, { color: t.tapado ? 'gris' : c === 'mio' ? 'suyo' : 'mio', parte: t.tapado ? 1 : t.pisa / HOJA.tapa, grosor: 0.4 }); if (t.tapado) p.cartel(x, z, 'Tapado', { color: 'gris', alto: 2.4 }); }
  }

  /* ---------- lo que se está apuntando */
  fantasma(o, no) {
    if (!o) return; const P = this.P, b = this.b, p = this.piezas, H = (x, z) => ({ x, z });
    if (o.v === 'canal') {
      const largo = hypot(o.x2 - o.x, o.z2 - o.z), e = engancha(P, b, o.x, o.z, largo < 2 ? o.x + 1 : o.x2, largo < 2 ? o.z : o.z2); if (largo < 2) { p.circulo(e?.x ?? o.x, e?.z ?? o.z, HOJA.ancho / 2, { color: e ? 'mio' : 'suyo', grosor: 0.3 }); if (!e) this._bocas(); return true; } if (!e) { this._bocas(); return; }
      const { L } = apuntado(P, b, o), u = L.at(-1) ?? { x2: e.x, z2: e.z }, color = no ? 'suyo' : 'mio'; if (L.length) { const Q = [[L[0].x, L[0].z]]; L.forEach((t, k) => { const n = L[k + 1]; if (!n || abs((t.x2 - t.x) * (n.z2 - n.z) - (t.z2 - t.z) * (n.x2 - n.x)) > 1) Q.push([t.x2, t.z2]); }); p.camino(Q, { ancho: HOJA.ancho, color, lleno: true }); for (const t of L) p.marca(t.x2, t.z2, 1, { color }); }
      if (hypot(o.x2 - u.x2, o.z2 - u.z2) > 7) p.camino([[u.x2, u.z2], [o.x2, o.z2]], { color: 'suyo', a: 0.6 }); return true;
    }
    if (o.v === 'abre') { const L = losQueRompe(P, b, o.x, o.z); if (!L.length) return; for (const t of L) { p.camino([[t.x, t.z], [t.x2, t.z2]], { ancho: 2 * LADO, color: no ? 'gris' : 'ambar' }); p.camino([[t.x, t.z], [t.x2, t.z2]], { ancho: HOJA.ancho, color: 'suyo', lleno: true }); } const q = 1 - b; let n = 0; for (let a = 0; a < P.cuantas[q]; a++) { const i = P.lista[q][a]; if (F.clase[P.tipo[i]] < 2 && P.visto[i] > 0 && L.some((t) => alBarro({ ...t, ux: (t.x2 - t.x) / L_, uz: (t.z2 - t.z) / L_ }, P.x[i], P.z[i]) < LADO)) n++; } if (n) p.cartel(o.x, o.z, `${n} en el barro`.slice(0, 12), { color: 'claro', alto: 4 }); return true; }
  }
  /** De dónde se puede empezar: el Centro y las puntas de lo cavado. */
  _bocas() { const P = this.P, p = this.piezas; for (const e of P.edis[this.b]) if (P.tipo[e] === T.centro && P.obra[e] >= 1) p.circulo(P.x[e], P.z[e], F.radio[T.centro] * 1.35, { color: 'mio', grosor: 0.35, raya: 4 }); const L = libro(P, this.b).red; for (const t of L) if (!L.some((q) => q !== t && min(hypot(q.x - t.x2, q.z - t.z2), hypot(q.x2 - t.x2, q.z2 - t.z2)) < 2)) p.marca(t.x2, t.z2, 3, { color: 'mio' }); }

  radar(r) { const P = this.P, X = libro(P, this.b); for (const t of X.red) r.linea([[t.x, t.z], [t.x2, t.z2]], { color: t.va >= 1 && !t.corre ? 'gris' : this.color, raya: t.va < 1 }); if (X.barro > P.t) { const W = P.pisos.get(X.lodo); if (W) r.punto(W.x, W.z, { color: 'naranja', r: 4 }); } }
  suelta() { this.cinta?.suelta(); this.chorros?.suelta(); this.gotas?.suelta(); this.cinta = this.chorros = this.gotas = null; }
}
