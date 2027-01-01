/**
 * Marcas del mando sobre el campo: anillos de lo elegido, barras de vida, galones, destino de cada orden, líneas de la cola, línea de formación y caja.
 * De la base: el marco cuadrado del edificio elegido con sus barras (vida, obra, lo que fabrica), el punto de reunión, el alcance de las defensas, la toma de los pueblos, los campos y las Huertas secas.
 * Son tres dibujos en total, todos instanciados: `suelo` (todo lo apoyado en el piso), `carteles` (barras, galones, banderita y números) y `marco` (la caja, sólo mientras se arrastra).
 *
 * Además de lo que lee de la partida y de la selección, el mando le dice dos cosas: `campo(j)`, el campo que está bajo el cursor (o -1), `ubica({ tipo, x, z, no, mira })`, el edificio que se está por poner (o null), y `apuntando({ id, mira })`, para dónde quedaría mirando el Cañón que se está por girar.
 */
import * as THREE from 'three';
import { T, TIPOS, LADO, CELDA, ALCE, F } from '../nucleo/datos.js';
import { PUEBLO, JUNTA, DEFENSAS, COBIJO, BARRICADA, OCUPA } from '../nucleo/tablas.js';
import { seLoVe } from '../nucleo/escondite.js';
import { cubre, deQue } from '../nucleo/cobijo.js';
import { cifras, CIFRAS } from './fx/texturas.js';
import { REC_COLOR, colorDe } from './fx/colores.js';
import { FILO, MARCA, TONO, deQuien } from './fx/bandos.js';
import { conSuyas } from './suyas.js';

/** Alto de los edificios si edificios.js no lo dice, y en cuántas celdas se parte su barra de vida. */
const PORTE = { centro: [13, 16], vivienda: [6, 5], huerta: [2, 4], deposito: [6, 6], cuartel: [6, 8], fabrica: [8, 10], arsenal: [7, 8], pista: [6, 8], nido: [4, 6], canon: [5, 8], anti: [7, 6], barricada: [1.6, 3], pueblo: [8, 8], monte: [5, 4], cuba: [9, 6], campamento: [3, 6], colonia: [5, 6], templo: [8, 6], andamio: [4, 4], aldea: [7, 10], astillero: [8, 8], casona: [8.4, 6], bunker: [3.4, 6], trinchera: [1.7, 4], caida: [5.2, 6], fortin: [9.4, 10] };
/** Las unidades que vinieron después (el Antiaéreo) y las de una sola facción: a ojo, por el cuerpo que tienen en el núcleo. */
const DE_UNA = { aer: { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 }, age: { r: 2.4, alto: 2.4, barra: 2.8, celdas: 4 }, car: { r: 3.4, alto: 3, barra: 4, celdas: 6 }, bar: { r: 4.2, alto: 3.2, barra: 5, celdas: 6 }, arp: { r: 4.2, alto: 3.4, barra: 5, celdas: 6 }, pesq: { r: 3.4, alto: 3, barra: 4, celdas: 5 }, exp: { r: 2.9, alto: 2.7, barra: 3.6, celdas: 6 }, fus: { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 }, esc: { r: 5, alto: 3.6, barra: 5, celdas: 6 }, sub: { r: 4.4, alto: 2, barra: 4.6, celdas: 5 }, cru: { r: 6.8, alto: 4.6, barra: 7.5, celdas: 10 } };
conSuyas(DE_UNA, 'talle', (d) => ({ ...DE_UNA.exp, ...d }));   // y lo que diga cada una de la suya (suyas.js)
/** Tamaño de cada tipo para marcar y para acertarle con el mouse: r, radio en el suelo (medio lado, si es un edificio); alto, de los pies al techo; barra, ancho de la vida; celdas, en cuántas se parte; lado, sólo en los edificios. Mismo orden que TIPOS. */
export const TALLE = [
  { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 },   // fus: se dibujan agrandados
  { r: 1.15, alto: 2.9, barra: 1.9, celdas: 4 },   // at
  { r: 2.9, alto: 2.7, barra: 3.6, celdas: 6 },     // exp
  { r: 3.7, alto: 2.9, barra: 4.6, celdas: 8 },     // tan
  { r: 3.4, alto: 2.7, barra: 3.8, celdas: 5 },     // art
  { r: 4.2, alto: 2.4, barra: 5, celdas: 8 },       // nav
  { r: 1.15, alto: 2.9, barra: 1.7, celdas: 3 },    // obr
  { r: 5.2, alto: 4.6, barra: 7, celdas: 14 },      // bes
  ...TIPOS.slice(8).map((k) => DE_UNA[k] ?? ({ r: LADO[k] * 1.5, alto: PORTE[k]?.[0] ?? 6, barra: Math.max(5.5, LADO[k] * 2.5), celdas: PORTE[k]?.[1] ?? 6, lado: LADO[k] * 3 })),
];
const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const VERDE = C(MARCA.propio), ROJO = C(MARCA.ajeno), CLARO = C(TONO.claro), AMBAR = C(TONO.ambar), CELESTE = C(TONO.celeste), NARANJA = C(TONO.naranja), CREMA = C(FILO), FILOS = CREMA.map((v) => v.toFixed(3)).join();
/** En lugar de cuántas celdas tiene una barra: es de otro. Va entera y con filo claro (ver fx/bandos.js). */
const AJENA = -1;
const COLOR = { mover: VERDE, atacar: ROJO, avanzar: NARANJA, guardia: CELESTE, parar: AMBAR, dispersar: AMBAR, juntar: CLARO, construir: AMBAR, ayudar: CELESTE, reunion: VERDE, propio: AMBAR, ocupar: VERDE, girar: AMBAR };
const ESTILO = { mover: 0, atacar: 1, avanzar: 2, guardia: 3, parar: 3, dispersar: 3, juntar: 0, construir: 3, ayudar: 0, reunion: 3, propio: 3, ocupar: 0, girar: 3 };
const MAX_SUELO = 2400, MAX_CARTEL = 1024, DURA = 0.75, HERIDA = 3.2;
const BANDERA = 10, NUMERO = 20;                     // carteles que no son barra. NUMERO + 1: el mismo, más grande, para los relojes
const ESCUDO = 30, CIELO = 40;                       // las dos señas chicas de un soldado: a cubierto (medio escudo o entero) y Antiaéreo
const FS = 17, FC = 13;                              // números por instancia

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
  if (k < .5) {                                      // elegida: aro fino, cuatro muescas y un velo que se apaga hacia adentro. La ajena (vK.w), como una mira: cortada en las diagonales y con las muescas largas
    float r = vK.y; vec2 q = abs(vP); float e = min(q.x, q.y), m = 1. - smoothstep(-fwidth(e), fwidth(e), e - r * .02 - .02 - vK.w * r * .02), g = mix(1., smoothstep(.26, .34, abs(q.x - q.y) / r), vK.w);
    a = raya(d - r, r * .025 + .06 + vK.w * r * .03) * g; s = raya(d - r, r * .06 + .2 + vK.w * r * .03) * .5 * g;
    a = max(a, m * (1. - smoothstep(r * 1.09, r * 1.11, d)) * step(r * mix(.9, .62, vK.w), d));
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
  } else if (k > 5.5) {                              // tramo de marco o de alcance: vK.y grosor, vK.z metros ya recorridos, vK.w cada cuánto se corta (0, liso)
    float m = 1.; if (vK.w > 0.) { float u = (vK.z + vP.y + vH.y) / vK.w, w = fwidth(u) + 1e-4, f = fract(u); m = smoothstep(0., w, f) * (1. - smoothstep(.6, .6 + w, f)); }
    a = raya(vP.x, vK.y) * m; s = raya(vP.x, vK.y * 2.2 + .16) * m * .45;
  } else {                                           // parada de la cola: punto y aro
    float r = vK.y, w = fwidth(d); a = max(1. - smoothstep(r * .42 - w, r * .42 + w, d), raya(d - r, r * .16)); s = (1. - smoothstep(r, r * 1.3, d)) * .4;
  }
  a = min(a, 1.) * vC.a; s *= vC.a; float o = max(a, s); if (o < .01) discard;
  gl_FragColor = vec4(mix(vec3(.01, .025, .005), c, a / max(o, .001)), o);
  #include <colorspace_fragment>
}`;
const VS_CARTEL = /* glsl */`
attribute vec3 aP; attribute vec4 aV; attribute vec4 aC; attribute vec2 aG;
uniform vec2 uRes; uniform float uPx; varying vec2 vQ; varying vec2 vT; varying vec4 vV; varying vec4 vC; varying float vG;
void main(){
  vec4 c = projectionMatrix * viewMatrix * vec4(aP, 1.);
  float ppm = projectionMatrix[1][1] * uRes.y * .5 / c.w; vec2 mi, ma, corre;
  vV = aV; vC = aC; vG = aG.x;
  if (aG.x > 29.5) {                                 // una seña: aV.x, cuánto se llena; aV.y, a cuántos puntos de costado; aG.y, a cuántos para arriba
    vT = floor(vec2(10., 12.) * uPx * clamp(ppm / 11., .85, 1.5)); mi = vec2(-1.); ma = vT + 1.; corre = floor(vec2(aV.y * uPx - vT.x * .5, aG.y * uPx));
  } else if (aG.x > 19.5) {                          // un número: aV.x cuánto, aV.y con cuántas cifras; aG.y, a cuántos puntos del lugar
    vT = vec2(aV.y * 8., 13.) * uPx; if (aG.x > 20.5) vT = floor(vT * 1.7); mi = vec2(-1.); ma = vT + 1.; corre = vec2(-floor(vT.x * .5), floor(aG.y * uPx));
  } else if (aG.x > 9.5) {                           // banderita: clavada en el lugar
    vT = vec2(17., 29.) * uPx * clamp(ppm / 11., .8, 1.35); mi = vec2(-4., -2.) * uPx; ma = vT + 2.; corre = vec2(0.);
  } else {
    // las barras de los edificios pueden ser más largas; aG.y es el renglón, contando desde el techo para arriba
    float an = floor(clamp(aV.z * ppm, 15. * uPx, (aV.z > 5.2 ? 112. : 74.) * uPx)), al = floor(clamp(ppm * .3, 4., 6.) * uPx + .5), lado = 9. * uPx;   // lado: lugar para los galones, a la izquierda
    vT = vec2(an, al); mi = vec2(-lado - 2., -lado * .5 - 2.); ma = vec2(an + 2. * uPx, al + lado * .7 + 2.); corre = vec2(-floor(an * .5), aG.y * (al + floor(3. * uPx)));
  }
  vQ = mix(mi, ma, position.xy * .5 + .5);
  vec2 s = floor((c.xy / c.w * .5 + .5) * uRes) + vQ + corre;
  gl_Position = vec4(s / uRes * 2. - 1., 0., 1.);
}`;
const FS_CARTEL = /* glsl */`
uniform float uPx; uniform float uT; uniform sampler2D uCifras; varying vec2 vQ; varying vec2 vT; varying vec4 vV; varying vec4 vC; varying float vG;
void main(){
  vec4 o = vec4(0.); vec2 q = vQ;
  if (vG > 29.5) {
    vec2 p = q / vT; float x = abs(p.x - .5) * 2., w = 1.6 / vT.x, d, lleno = 1.;
    if (vG > 39.5) { float y = p.y + x * .42, a = abs(y - .92), b = abs(y - .5); d = max(min(a, b) - .13, x - .96); }   // dos puntas para arriba
    else { d = max(x - .94 * sqrt(clamp(p.y / .55, 0., 1.)), max(p.y - .97, .02 - p.y)); lleno = vV.x > .75 ? 1. : step(p.x, .5); if (d > -2.4 * w) lleno = 1.; }
    float a = 1. - smoothstep(-w, 0., d), b = 1. - smoothstep(0., w * 1.6, d - w * .4); o = vec4(mix(vec3(.01, .02, .005), lleno > .5 ? vC.rgb : vC.rgb * .16, a), max(a * (lleno > .5 ? 1. : .8), b * .8) * vC.a);
  } else if (vG > 19.5) {
    float u = q.x / vT.x * vV.y, i = clamp(floor(u), 0., vV.y - 1.), v = floor(mod(floor(vV.x / pow(10., vV.y - 1. - i) + .001), 10.));
    vec4 x = textureGrad(uCifras, vec2((v + clamp(u - i, .02, .98)) / ${CIFRAS}., q.y / vT.y), vec2(dFdx(q.x) / vT.x * vV.y / ${CIFRAS}., 0.), vec2(0., dFdy(q.y) / vT.y)); o = vec4(mix(vec3(.01, .015, .005), vC.rgb, x.r), max(x.g * .85, x.r) * vC.a);
  } else if (vG > 9.5) {
    vec2 p = q / vT; float asta = step(abs(q.x), max(.8 * uPx, 1.)) * step(p.y, 1.), borde = step(abs(q.x), 2. * uPx) * step(p.y, 1.);
    float on = sin(p.x * 5. - uT * 5.) * .05 * p.x, y = p.y - on, t = step(0., p.x) * step(p.x, .95) * step(.52 + p.x * .22, y) * step(y, .98 - p.x * .22), b = step(-.05, p.x) * step(p.x, 1.03) * step(.46 + p.x * .22, y) * step(y, 1.04 - p.x * .22);
    float pie = length((q - vec2(0., 1.)) / vec2(3.4, 2.) / uPx); o = vec4(vec3(.01, .02, .005), max(max(borde, b) * .85, step(pie, 1.) * .7)); if (t > 0.) o = vec4(vC.rgb * (.75 + .4 * cos(p.x * 5. - uT * 5.)), 1.); if (asta > 0.) o = vec4(.9, .93, .85, 1.); o.a *= vC.a;
  } else {
  float filo = vV.w < 0. ? max(1., floor(uPx + .5)) : 1.;   // la de otro: sin celdas y con filo claro
  if (abs(vV.w) > .5 && q.x > -filo && q.x < vT.x + filo && q.y > -filo && q.y < vT.y + filo) {
    float u = q.x / vT.x, cel = fract(u * vV.w), px = vV.w / vT.x;
    vec3 c = vV.w < 0. ? vec3(${FILOS}) : vec3(.012, .02, .008); float a = vV.w < 0. ? .95 : .78;
    bool d = q.x > 0. && q.x < vT.x && q.y > 0. && q.y < vT.y;
    if (d) {
      if (u < vV.x) c = vC.rgb * mix(.62, 1.12, q.y / vT.y); else if (u < vV.y) c = vec3(1., .93, .8); else { c = vec3(.05, .06, .045); }
      if (vV.w > 0. && cel < px * max(1., uPx * .8) && u > px * .5) c *= .22;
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
  constructor(motor, P, unidades, mapa, { edificios = null } = {}) {
    Object.assign(this, { motor, P, unidades, mapa, edificios }); this.elCampo = -1; this.puesto = null; this.rondas = new Map();
    this.t = 0; this.antes = performance.now(); this.conCola = false; this.puestos = null; this.destinos = []; this.toque = null;
    const max = P.vivo.length; this.hp = new Float32Array(max); this.ult = new Float32Array(max); this.golpe = new Float32Array(max).fill(-99); this.estaba = new Uint8Array(max); this.tapa = new Float32Array(max); this.cuadro = 0; this.lugar = null;
    this.uT = { value: 0 }; this.uRes = { value: new THREE.Vector2(1, 1) }; this.uPx = { value: 1 }; this.uCaja = { value: new THREE.Vector4() };
    this.S = tira(MAX_SUELO, FS, [['aP', 3], ['aF', 4], ['aS', 2], ['aC', 4], ['aK', 4]]);
    this.B = tira(MAX_CARTEL, FC, [['aP', 3], ['aV', 4], ['aC', 4], ['aG', 2]]);
    const u = { uT: this.uT, uRes: this.uRes, uPx: this.uPx, uCaja: this.uCaja, uCifras: { value: cifras() } };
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
    this.destinos.push({ q, x, z, blanco, t: this.t }); if (blanco >= 0 && (q === 'atacar' || F.edif[this.P.tipo[blanco]])) this.toque = { id: blanco, t: this.t, c: COLOR[q] ?? VERDE };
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

  /** El campo que está bajo el cursor (índice en P.campos): su marco y cuánto le queda. -1, ninguno. */
  campo(j = -1) { this.elCampo = j ?? -1; }
  /** El edificio que se está por poner: hasta dónde se puede construir y, si tira, hasta dónde alcanza. `no`: lo que dijo P.cabe(). null lo saca. */
  ubica(q = null) { this.puesto = q; }

  /** El Cañón que se está por girar: { id, mira }. null lo saca. */
  apuntando(q = null) { this.giro = q; }

  /** El lugar que cubre, bajo el cursor: { x, z, v }, la barricada o -1 si es natural. null, ninguno. */
  abrigo(q = null) { this.lugar = q; }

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
  /** Tramo derecho de marco: sigue el terreno partiéndose cada 6 m. `raya`: cada cuántos metros se corta; 0, entero. */
  _tramo(x0, z0, x1, z1, g, c, a, raya = 0) {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) return; const n = Math.ceil(L / 6), dx = (x1 - x0) / L, dz = (z1 - z0) / L, h = L / n / 2, m = this.mapa; let y0 = m.alto(x0, z0);
    for (let i = 0; i < n; i++) { const s = (i * 2 + 1) * h, y1 = m.alto(x0 + dx * (s + h), z0 + dz * (s + h)), p = (y1 - y0) / (2 * h); this._piso(x0 + dx * s, z0 + dz * s, (y0 + y1) / 2 + 0.1, dx, dz, g * 1.3 + 0.3, h, c, a, 6, g, s - h, raya, p * dx, p * dz); y0 = y1; }
  }
  /** Marco cuadrado de medio lado `m`: cuatro esquinas gordas y los lados finitos. `raya`: los lados van cortados, que es la señal de lo ajeno. */
  _marco(x, z, m, c, a, lados = 0.4, raya = 0) {
    const e = Math.min(m * 0.55, 3); for (const s of [1, -1]) for (const q of [1, -1]) { const X = x + s * m, Z = z + q * m; this._tramo(X + s * 0.16, Z, X - s * e, Z, 0.32, c, a); this._tramo(X, Z + q * 0.16, X, Z - q * e, 0.32, c, a); }
    if (lados) for (const s of [1, -1]) { this._tramo(x - m + e, z + s * m, x + m - e, z + s * m, raya ? 0.2 : 0.1, c, a * lados, raya); this._tramo(x + s * m, z - m + e, x + s * m, z + m - e, raya ? 0.2 : 0.1, c, a * lados, raya); }
  }
  /**
   * Borde grande apoyado en el terreno, de tramos cortos: un círculo o, con `caja`, todo lo que queda a `r` metros de un cuadrado de ese medio lado (así mide el núcleo).
   * `parte`: hasta dónde va en color pleno (0 a 1, desde el norte); lo que sigue queda apagado. `fuera(x, z)`: dónde no se dibuja. Los puntos se guardan: lo que marcan casi nunca se mueve.
   */
  _ronda(x, z, r, g, c, a, raya = 0, parte = 1, fuera = null, caja = 0) {
    const n = Math.max(20, Math.min(110, Math.ceil(((r + caja) * 6.283) / 3.4))), k = `${x.toFixed(1)},${z.toFixed(1)},${r.toFixed(1)},${caja}`, m = this.mapa; let H = this.rondas.get(k);
    if (!H) {
      H = new Float32Array(n * 4 + 4); let s = 0;                             // x, z, alto y metros recorridos
      for (let i = 0; i <= n; i++) {
        const w = (i / n) * 6.28319, u = Math.sin(w), v = -Math.cos(w), p = Math.max(Math.abs(u), Math.abs(v)), q = Math.min(Math.abs(u), Math.abs(v)); let R = (caja + r) / p; if (q * R > caja) { const h = caja * (p + q); R = h + Math.sqrt(h * h - 2 * caja * caja + r * r); }
        const X = x + u * R, Z = z + v * R, o = i * 4; if (i) s += Math.hypot(X - H[o - 4], Z - H[o - 3]); H[o] = X; H[o + 1] = Z; H[o + 2] = m.alto(X, Z); H[o + 3] = s;
      }
      if (this.rondas.size > 60) this.rondas.clear(); this.rondas.set(k, H);
    }
    const largo = H[n * 4 + 3], paso = raya ? largo / Math.max(1, Math.round(largo / raya)) : 0;   // la raya entra justa: el borde no se corta donde cierra
    for (let i = 0; i < n; i++) {
      const o = i * 4, X = (H[o] + H[o + 4]) / 2, Z = (H[o + 1] + H[o + 5]) / 2; if (fuera?.(X, Z)) continue; const L = H[o + 7] - H[o + 3], dx = (H[o + 4] - H[o]) / L, dz = (H[o + 5] - H[o + 1]) / L, p = (H[o + 6] - H[o + 2]) / L, b = (i + 0.5) / n < parte;
      this._piso(X, Z, (H[o + 2] + H[o + 6]) / 2 + 0.1, dx, dz, g * 1.3 + 0.3, L / 2, c, b ? a : a * 0.28, 6, b ? g : g * 0.6, H[o + 3], paso, p * dx, p * dz);
    }
  }
  /** Lo que tira para un lado solo: el arco hasta donde llega, los dos costados y dos puntas hacia el frente. `medio`: cuánto se abre de cada costado (rad). */
  _abanico(x, z, r, mira, medio, g, c, a, raya = 0, desde = 3) {
    const n = Math.max(8, Math.round(r * medio * 2 / 6)), p = (q, w) => [x + Math.sin(w) * q, z + Math.cos(w) * q], arco = (q, g, a, raya) => { for (let i = 0; i < n; i++) this._tramo(...p(q, mira - medio + (2 * medio * i) / n), ...p(q, mira - medio + (2 * medio * (i + 1)) / n), g, c, a, raya); };
    arco(r, g, a, raya); arco(r * 0.55, g * 0.5, a * 0.4, raya); for (const s of [-1, 1]) this._tramo(...p(desde, mira + s * medio), ...p(r, mira + s * medio), g, c, a, raya); for (const q of [desde + 3, desde + 5]) for (const s of [-1, 1]) { const [X, Z] = p(q, mira), [u, v] = [Math.sin(mira), Math.cos(mira)]; this._tramo(X + v * s * 1.8 - u * 1.6, Z - u * s * 1.8 - v * 1.6, X, Z, g * 1.3, c, a); }
  }
  _cartel(x, y, z, vida, cae, ancho, celdas, c, a, galon, renglon = 0) {
    const B = this.B; if (B.n >= B.max) return; const v = B.v; let o = B.n++ * FC;
    v[o++] = x; v[o++] = y; v[o++] = z; v[o++] = vida; v[o++] = cae; v[o++] = ancho; v[o++] = celdas; v[o++] = c[0]; v[o++] = c[1]; v[o++] = c[2]; v[o++] = a; v[o++] = galon; v[o] = renglon;
  }

  /**
   * Se llama una vez por cuadro, después de `unidades.actualiza`.
   * `sobre`: la unidad que está bajo el cursor (o -1), o varias (las que tomaría la caja si se soltara ahora). `mas()`: pinta lo propio de cada facción (vista/propio/todas.js), antes de mandar todo a la placa.
   */
  actualiza(alfa, seleccion, sobre = -1, mas = null) {
    const ya = performance.now(), dt = Math.min(0.1, (ya - this.antes) / 1000); this.antes = ya; this.t += dt; this.uT.value = this.t % 1000; this._mide();
    const { P, S, B, mapa } = this, t = this.t, mio = (this.mio = Math.max(0, seleccion?.bando ?? 0)), ids = (this.elegidas = seleccion?.ids); S.n = B.n = 0;
    const uno = typeof sobre === 'number' ? sobre : -1, varios = typeof sobre === 'number' ? null : sobre instanceof Set ? sobre : new Set(sobre);
    const X = (i) => P.px[i] + (P.x[i] - P.px[i]) * alfa, Z = (i) => P.pz[i] + (P.z[i] - P.pz[i]) * alfa;
    const muchas = ids?.size > 30 ? 0.75 : 0.95; if (this.conCola && ids?.size) this._cola(ids, X, Z);

    this.cuadro++; if (this.lugar) this._cubierto(this.lugar); if (this.puesto) this._ubicado(mio); if (this.giro && P.vivo[this.giro.id]) { const e = this.giro.id, t = P.tipo[e]; this._abanico(P.x[e], P.z[e], F.ran[t], this.giro.mira, F.arco[t], 0.26, AMBAR, 0.95, 3, TALLE[t].r); } if (this.elCampo >= 0) this._campo(this.elCampo); this._tomas();

    for (let i = 0; i < P.tope; i++) {
      if (!P.vivo[i]) { this.estaba[i] = 0; continue; }
      const f = P.hp[i] / P.hpMax[i]; if (!this.estaba[i]) { this.estaba[i] = 1; this.hp[i] = this.ult[i] = f; this.golpe[i] = -99; }
      if (f < this.ult[i] - 1e-4) this.golpe[i] = t; this.ult[i] = f;
      this.hp[i] = f >= this.hp[i] ? f : t - this.golpe[i] < 0.25 ? this.hp[i] : Math.max(f, this.hp[i] - dt * 0.9);
      if (P.escondidos && !seLoVe(P, seleccion?.ojo ?? 0, i)) continue;
      if (F.edif[P.tipo[i]]) { this._edificio(i, f, mio, seleccion, i === uno || !!varios?.has(i)); continue; }
      if ((P.oficio?.[i] === 3 && P.tipo[i] === 6) || (P.oficio?.[i] === 5 && !P.encima?.[i])) continue;   // un obrero adentro del Centro, o uno subido a algo
      const eleg = ids?.has(i), en = i === uno || varios?.has(i), propia = P.bando[i] === mio, mira = seleccion?.mira === i, herida = f < 0.999 && (P.estado[i] === 2 || t - this.golpe[i] < HERIDA);
      if (F.inf[P.tipo[i]] && F.arma[P.tipo[i]]) this._senas(i, X(i), Z(i), propia, eleg || en || mira || herida);
      const g = P.galon[i]; if (!eleg && !en && !mira && !herida && !g) continue;
      const k = TALLE[P.tipo[i]] ?? TALLE[0], x = X(i), z = Z(i);
      if (eleg) this._aro(x, z, k.r * 1.25, VERDE, muchas, 0, k.r, en ? 1 : 0, 0);
      else if (mira) this._aro(x, z, k.r * 1.25, ROJO, 0.9, 0, k.r, 0, 1);
      if (en && !eleg) this._aro(x, z, k.r * 1.45, propia ? CLARO : ROJO, 0.95, 1, k.r * 1.12, 0, 0);
      if (this.toque?.id === i && t - this.toque.t < 0.9 && ((t - this.toque.t) * 7 | 0) % 2 === 0) this._aro(x, z, k.r * 1.5, this.toque.c, 1, 0, k.r * 1.12, 1, 0);
      const ve = eleg || en || mira || herida;
      this._cartel(x, this._pies(i, x, z) + Math.min(this.unidades?.alto?.(i) ?? k.alto, k.alto) + 0.25, z, ve ? f : 0, ve ? this.hp[i] : 0, k.barra, !ve ? 0 : propia ? k.celdas : AJENA, this._vida(P.bando[i], f), en || (eleg && (muchas > 0.8 || f < 0.999)) ? 1 : eleg ? 0.5 : 0.88, g);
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
    mas?.(); sube(S); sube(B); this.suelo.visible = S.n > 0; this.carteles.visible = B.n > 0;
  }
  /** Color de una barra de vida: la propia vira a ámbar y a naranja cuando baja; la ajena va siempre en rojo y la de nadie en arena. */
  _vida(b, f) { return b !== this.mio || f > 0.55 ? colorDe(b, this.mio) : f > 0.28 ? AMBAR : NARANJA; }

  /* ---- la base */
  _edificio(i, f, mio, sel, en) {
    const P = this.P, t = this.t, k = TALLE[P.tipo[i]], x = P.x[i], z = P.z[i], b = P.bando[i], propio = b === mio, obra = P.obra?.[i] ?? 1, eleg = sel?.edificio === i, mira = sel?.mira === i, c = P.cola?.[i]?.[0], pega = t - this.golpe[i] < HERIDA, m = k.r + 0.7, raya = deQuien(b, mio) === 'ajeno' ? 1.3 : 0; if (F.linea[P.tipo[i]]) return this._valla(i, f, propio, eleg, mira, en, obra, pega, k, raya);
    if (eleg) this._marco(x, z, m, VERDE, 1); else if (mira) this._marco(x, z, m, b === 2 ? CLARO : ROJO, 0.95, raya ? 0.8 : 0.4, raya);
    if (en && !eleg) this._marco(x, z, m + 0.5, propio ? CLARO : b === 2 ? CLARO : ROJO, 0.9, 0);
    if (this.toque?.id === i && t - this.toque.t < 0.9 && ((t - this.toque.t) * 7 | 0) % 2 === 0) this._marco(x, z, m + 1, this.toque.c, 1);
    const R = F.ran[P.tipo[i]]; if (R > 0 && F.arma[P.tipo[i]] && obra >= 1 && (eleg || mira)) { const u = P.vira?.[i] > 0; if (F.arco[P.tipo[i]]) this._abanico(x, z, R, P.mira[i], F.arco[P.tipo[i]], 0.22, u ? AMBAR : propio ? CLARO : b === 2 ? CREMA : ROJO, 0.75, u ? 1.6 : 4, k.r); else this._ronda(x, z, R, 0.2, propio ? CLARO : b === 2 ? CREMA : ROJO, 0.65, 4); }
    if (eleg && propio) this._reunion(i, x, z, k);
    if (propio && obra >= 1 && TIPOS[P.tipo[i]] === 'huerta') this._huerta(i, x, z, m, eleg);
    // de abajo para arriba: vida, después lo que lleva la obra o la fabricación, después los que están adentro
    const toma = P.tipo[i] === T.pueblo ? P.toma?.[i] ?? 0 : 0, entran = F.entran[P.tipo[i]], gente = entran ? P.suben[i] : propio ? P.gente?.[i] ?? 0 : 0, gira = propio ? P.vira?.[i] ?? 0 : 0, ve = eleg || en || mira || pega; if (!ve && obra >= 1 && !c && !(toma > 0.01) && !gente && !(gira > 0)) return;
    const y = this.mapa.alto(x, z) + (this.edificios?.alto?.(i) ?? k.alto) + 0.6; let n = 0;
    if (ve && (obra >= 1 || pega) && !F.zanja[P.tipo[i]]) this._cartel(x, y, z, f, this.hp[i], k.barra, raya ? AJENA : k.celdas, this._vida(b, f), 1, 0, n++);
    if (obra < 1 && (propio || en || mira)) this._cartel(x, y, z, obra, obra, k.barra, 1, AMBAR, 1, 0, n++);
    else if (c && propio) this._cartel(x, y, z, Math.min(1, c.t / (c.T || 1)), 0, k.barra, 1, CELESTE, ve ? 1 : 0.8, 0, n++);
    if (toma > 0.01) this._cartel(x, y, z, toma, toma, k.barra, deQuien(P.tomaDe[i], mio) === 'ajeno' ? AJENA : 1, colorDe(P.tomaDe[i], mio), 1, 0, n++);
    if (gente) { const caben = entran || F.caben[P.tipo[i]] || 1; this._cartel(x, y, z, gente / caben, 0, k.barra * (entran ? 0.8 : 0.6), caben, propio ? CLARO : colorDe(b, mio), ve || entran ? 1 : 0.8, 0, n++); }   // del lugar que ocupó el otro también se ve cuántos son: en rojo
    if (gira > 0) this._cartel(x, y, z, 1 - gira / OCUPA.gira, 0, k.barra, 1, AMBAR, 1, 0, n++);
  }
  /** Un rectángulo girado, en metros desde (x, z): `a`, a lo ancho; `b`, hacia el frente. */
  _rect(x, z, giro, a0, a1, b0, b1, g, c, a, raya = 0) { const s = Math.sin(giro), k = Math.cos(giro), p = (u, v) => [x + k * u + s * v, z - s * u + k * v], L = [p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1)]; for (let i = 0; i < 4; i++) this._tramo(...L[i], ...L[(i + 1) % 4], g, c, a, raya); }
  /** Para dónde mira una barricada: dos puntas hacia el frente. */
  _frente(x, z, giro, c, a) { const s = Math.sin(giro), k = Math.cos(giro), p = (u, v) => [x + k * u + s * v, z - s * u + k * v]; for (const b of [2.9, 4.1]) { this._tramo(...p(-1.5, b), ...p(0, b + 1.2), 0.3, c, a); this._tramo(...p(1.5, b), ...p(0, b + 1.2), 0.3, c, a); } }
  _valla(i, f, propio, eleg, mira, en, obra, pega, k, raya) {
    const P = this.P, x = P.x[i], z = P.z[i], g = P.giro[i], M = BARRICADA.largo / 2, c = propio ? (eleg ? VERDE : CLARO) : ROJO; if (eleg || mira || en) this._rect(x, z, g, -M - 0.3, M + 0.3, -1, 2.3, 0.2, c, 0.95, raya); if (eleg || mira) this._frente(x, z, g, c, 0.9);
    if (!(eleg || mira || en || pega) && (obra >= 1 || !propio)) return; const y = this.mapa.alto(x, z) + 2; if (obra >= 1 || pega) this._cartel(x, y, z, f, this.hp[i], k.barra, raya ? AJENA : k.celdas, this._vida(P.bando[i], f), 1, 0, 0); if (obra < 1 && propio) this._cartel(x, y, z, obra, obra, k.barra, 1, AMBAR, 1, 0, 1);
  }
  /** Las señas de un soldado: medio escudo si lo cubre algo natural, entero si es una barricada (o algo que cubra tanto), y dos puntas para arriba si es Antiaéreo. Al que está en `conSena`, su facción ya le puso otra en lugar del escudo (vista/propio). */
  _senas(i, x, z, propia, barra) {
    const P = this.P; if ((this.cuadro + i) % 6 === 0) this.tapa[i] = cubre(P, i).k; const k = this.tapa[i], aer = P.tipo[i] === T.aer; if (!k && !aer) return; const suya = this.conSena?.has(i);
    const y = this._pies(i, x, z) + 3.1, c = propia ? CREMA : ROJO, h = barra ? 9 : 2; if (k && !suya) this._cartel(x, y, z, k >= 0.3 ? 1 : 0.5, aer ? 7 : 0, 0, 0, c, 0.95, ESCUDO, h); if (aer) this._cartel(x, y, z, 1, k ? -7 : 0, 0, 0, propia ? CELESTE : ROJO, 0.95, CIELO, h);
  }
  /** Lo que cubre alrededor del cursor: la franja de atrás de la barricada, o el borde de las celdas de esa mancha. */
  _cubierto({ x, z, v }) {
    const P = this.P, M = BARRICADA.largo / 2; if (v >= 0) return this._rect(P.x[v], P.z[v], P.giro[v], -M, M, -COBIJO.atras, -0.7, 0.24, VERDE, 0.95);
    const N = P.nav, C = N.celda, n = N.n, k0 = N.celdaDe(x, z), i0 = k0 % n, j0 = (k0 - i0) / n, R = 4, hay = (i, j) => i >= 0 && j >= 0 && i < n && j < n && Math.abs(i - i0) <= R && Math.abs(j - j0) <= R && deQue(P, N.cx(j * n + i), N.cz(j * n + i)) > 0, va = new Set([k0]);
    for (const k of va) { const i = k % n, j = (k - i) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hay(i + a, j + b)) va.add((j + b) * n + i + a); }
    for (const k of va) { const i = k % n, j = (k - i) / n, X = N.cx(k), Z = N.cz(k), h = C / 2; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!va.has((j + b) * n + i + a)) this._tramo(X + a * h - b * h, Z + b * h - a * h, X + a * h + b * h, Z + b * h + a * h, 0.26, VERDE, 0.9); }
  }
  /** La Huerta elegida muestra cuánto le queda, igual que un campo. La que quedó seca por falta de chatarra late en ámbar, sin elegirla: rinde la tercera parte y nadie va a mirar una por una. */
  _huerta(i, x, z, m, eleg) {
    const j = this.P.campos.findIndex((c) => c.huerta === i), c = this.P.campos[j]; if (!c) return; if (c.seca) this._marco(x, z, m, AMBAR, 0.62 + 0.33 * Math.sin(this.t * 4), 0.7, 1.7); if (eleg && j !== this.elCampo) this._campo(j);
  }
  /** Banderita donde se junta lo que sale, con su línea desde la pared. Si es un campo, además se le marca el borde. */
  _reunion(i, x, z, k) {
    const q = this.P.reune?.[i]; if (!q) return; const c = q.campo >= 0 ? this.P.campos?.[q.campo] : null, X = c?.x ?? q.x, Z = c?.z ?? q.z, d = Math.max(Math.abs(X - x), Math.abs(Z - z)), s = d > k.r ? k.r / d : 1;
    if (d > k.r + 1) this._linea(x + (X - x) * s, z + (Z - z) * s, X, Z, VERDE, 0.8); this._aro(X, Z, 2.2, VERDE, 0.9, 5, 1.5, 0, 0); if (c) this._ronda(X, Z, c.r, 0.16, VERDE, 0.6, 2.4);
    this._cartel(X, this.mapa.alto(X, Z), Z, 0, 0, 0, 0, VERDE, 1, BANDERA);
  }
  /**
   * Lo que se está por poner: la zona donde se puede, juntando las de los Centros y los pueblos propios, y el alcance si tira. Las defensas van más cerca que lo demás.
   * Del Depósito, además, los campos a los que les serviría puesto ahí (el que está bien cerca, pleno) y, si es lo que molesta, hasta dónde llega el lugar del otro. De la Huerta que quedó lejos de donde descargar, hasta dónde sí.
   */
  _ubicado(mio) {
    const { P, puesto: q } = this, t = TIPOS.indexOf(q.tipo), L = [], def = F.def?.[t] ?? false, hasta = def ? { centro: DEFENSAS.lejosCasa, pueblo: DEFENSAS.lejosPueblo } : ALCE; if (t < 0) return;
    if (q.L && q.tipo !== 'barricada') { const h = (LADO[q.tipo] * CELDA) / 2 - 0.3; for (const { x, z, no } of q.L) this._rect(x, z, 0, -h, h, -h, h, 0.22, no ? ROJO : VERDE, 0.95); }
    else if (q.L) { const M = BARRICADA.largo / 2; for (const { x, z, giro, no } of q.L) { this._rect(x, z, giro, -M + 0.1, M - 0.1, -1, 2.2, 0.22, no ? ROJO : VERDE, 0.95); if (!no) this._rect(x, z, giro, -M + 0.3, M - 0.3, -COBIJO.atras, -1.2, 0.12, VERDE, 0.7, 1.2); this._frente(x, z, giro, no ? ROJO : CREMA, 0.95); } return; } if (q.tipo === 'barricada') return;
    for (const i of P.edis?.[mio] ?? []) { const k = TIPOS[P.tipo[i]]; if ((k === 'centro' || k === 'pueblo') && (P.obra?.[i] ?? 1) >= 1) L.push([P.x[i], P.z[i], hasta[k], TALLE[P.tipo[i]].r]); }
    L.forEach(([x, z, r, m], j) => this._ronda(x, z, r, 0.16, CLARO, 0.45, 3, 1, (a, b) => L.some(([u, v, s, w], h) => h !== j && Math.hypot(Math.max(0, Math.abs(a - u) - w), Math.max(0, Math.abs(b - v) - w)) < s - 0.4), m));
    if (q.x == null) return;   // con los dedos, antes de tocar
    if (F.arco[t]) this._abanico(q.x, q.z, F.ran[t], q.mira ?? 0, F.arco[t], 0.26, q.no ? ROJO : CLARO, 0.95, 4, TALLE[t].r); else if (F.ran[t] > 0 && F.arma[t]) this._ronda(q.x, q.z, F.ran[t], 0.24, q.no ? ROJO : CLARO, q.tipo === 'deposito' ? 0.5 : 0.85, 4);
    if (q.no === 'sindescarga') for (const i of P.edis?.[mio] ?? []) if (['centro', 'deposito'].includes(TIPOS[P.tipo[i]])) this._ronda(P.x[i], P.z[i], JUNTA.baja, 0.2, VERDE, 0.8, 3, 1, null, TALLE[P.tipo[i]].r);
    if (q.tipo !== 'deposito') return; const h = TALLE[t].r;
    for (const c of P.campos ?? []) { if (!(c.q > 0) || c.huerta >= 0) continue; const d = Math.hypot(Math.max(0, Math.abs(c.x - q.x) - h), Math.max(0, Math.abs(c.z - q.z) - h)); if (d < JUNTA.baja) this._ronda(c.x, c.z, c.r + 0.8, 0.3, REC_COLOR[c.k] ?? CLARO, d - c.r < 7 ? 1 : 0.5, d - c.r < 7 ? 0 : 3); }
    if (q.no === 'aparte') for (const i of P.edis?.[mio] ?? []) if (P.tipo[i] === t) this._ronda(P.x[i], P.z[i], JUNTA.aparte, 0.2, ROJO, 0.8, 3);
  }
  /** El borde del campo, cuánto le queda y cuántos obreros tiene de los que entran. Las Huertas también se acaban; la seca muestra cero, en ámbar (el puñado que le deja el núcleo no es cosecha). */
  _campo(j) {
    const c = this.P.campos?.[j]; if (!c || !(c.q > 0)) return; const col = REC_COLOR[c.k] ?? CLARO, y = this.mapa.alto(c.x, c.z) + (c.huerta >= 0 ? 6 : c.clase === 'ruinas' ? 6 : 3.4), queda = c.seca ? 0 : Math.ceil(c.q); this._ronda(c.x, c.z, c.r + 0.8, 0.24, c.seca ? AMBAR : col, 0.95, 3);
    this._cartel(c.x, y, c.z, (c.g ?? 0) / c.lug, 0, 4.4, c.lug, VERDE, 1, 0, 0); if (!Number.isFinite(c.q)) return;
    this._cartel(c.x, y, c.z, queda / (c.max || c.q), 0, 7, 1, col, 1, 0, 1); this._cartel(c.x, y, c.z, queda, String(queda).length, 0, 0, c.seca ? AMBAR : CLARO, 1, NUMERO, 21);
  }
  /** Un pueblo que alguien está tomando: el lugar donde hay que pararse, y cuánto lleva. Verde y entero si lo tomás vos; rojo, cortado y con filo claro (el rojo solo se pierde en el pasto para quien no lo distingue) si es el otro. */
  _tomas() {
    const P = this.P; for (const i of P.pueblos ?? []) {
      const v = P.toma?.[i] ?? 0; if (!(v > 0.005) || !P.vivo[i]) continue; const x = P.x[i], z = P.z[i], R = PUEBLO.cerca, otro = deQuien(P.tomaDe[i], this.mio) === 'ajeno';
      this._ronda(x, z, R, 0.5, colorDe(P.tomaDe[i], this.mio), 0.95, otro ? 2.2 : 0, v); if (otro) this._ronda(x, z, R + 0.5, 0.26, CREMA, 0.95, 2.2, v);
    }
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
