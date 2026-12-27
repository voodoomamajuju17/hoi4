/**
 * Página de prueba del mando: un main.js mínimo. Sirve de ejemplo de cómo se conectan las piezas.
 * #cajas (de fábrica): unidades de cubos y suelo pintado, para las pruebas automáticas. #modelos: con el terreno y los modelos de verdad.
 */
import * as THREE from 'three';
import { estepa } from '../../src/nucleo/mapa.js';
import { Partida, DT } from '../../src/nucleo/partida.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Marcas, TALLE } from '../../src/vista/marcas.js';
import { Seleccion } from '../../src/mando/seleccion.js';
import { Entrada } from '../../src/mando/entrada.js';
import { Hud } from '../../src/mando/hud.js';
import { TIPOS } from '../../src/nucleo/datos.js';

const REAL = location.hash.includes('modelos'), canvas = document.getElementById('campo'), mapa = estepa(1), motor = new Motor(canvas, { calidad: 'media' }), camara = new Camara(motor, mapa, { x: -200, z: 0, giro: Math.PI });   // sin girar: así las pruebas piensan en ejes del mundo

/** Suelo de vértices pintados. */
function suelo() {
  const n = 180, g = new THREE.PlaneGeometry(860, 860, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, mapa.alto(x, z)); const v = 0.8 + 0.2 * Math.sin(x * 0.4) * Math.sin(z * 0.37); c.set([0.16 * v, 0.17 * v, 0.055 * v], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; return m;
}
/** Doble de vista/unidades.js: un cubo por unidad. */
class Cubos {
  constructor(P) { this.P = P; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial(), 1024); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; motor.escena.add(this.m); }
  altura(i) { return mapa.alto(this.P.x[i], this.P.z[i]); }
  alto(i) { return TALLE[this.P.tipo[i]].alto; }
  actualiza(alfa) {
    const P = this.P, o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
    for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { const x = P.px[i] + (P.x[i] - P.px[i]) * alfa, z = P.pz[i] + (P.z[i] - P.pz[i]) * alfa, k = TALLE[P.tipo[i]]; o.position.set(x, mapa.alto(x, z), z); o.rotation.y = P.giro[i]; o.scale.set(k.r > 2 ? 3.4 : 1.1, k.alto * 0.8, k.r > 2 ? k.r * 1.8 : 0.8); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.m.setColorAt(n++, c.set(P.bando[i] ? '#c9bcb4' : '#41522a')); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
  suelta() { this.m.removeFromParent(); }
}
class Mudo { constructor() { this.dichos = []; } ui(n) { this.dichos.push(n); } volumen() {} evento() {} }

let j = null, terreno = null, Uni = null, modelos = null; const sonido = new Mudo();
if (REAL) { const [t, u, m] = await Promise.all([import('../../src/vista/terreno.js').catch(() => null), import('../../src/vista/unidades.js'), import('../../src/vista/modelos.js')]); if (t) terreno = new t.Terreno(motor, mapa); Uni = u.Unidades; modelos = await (u.Modelos ?? m.Modelos).traer(['EFE', 'ASC'], () => {}); }
if (!terreno) motor.escena.add(suelo());

const hud = new Hud(document.getElementById('hud'), { alEmpezar: empieza, alInicio: tira, alCalidad: (c) => motor.calidad(c) });
function tira() { if (!j) return; j.entrada.suelta(); j.marcas.suelta(); (j.unidades.suelta ?? j.unidades.grupo?.removeFromParent)?.call(j.unidades); hud.desconecta(); j = null; }
function empieza(op) {
  tira(); const P = new Partida({ mapa, semilla: 7, bandos: [{ fac: op.bando }, { fac: op.rival }] }), lado = window.CERCA ? 34 : 0;
  for (const b of [0, 1]) { const c = mapa.bases[b], s = b ? -1 : 1, bx = lado ? (b ? -132 : -206) : c.x; let k = 0; for (const t of ['tan', 'exp', 'fus', 'at']) for (let i = 0; i < op.ejercito[t]; i++, k++) { const v = t === 'tan' || t === 'exp', col = v ? 9 : 2.6, por = v ? 5 : 14, q = i; P.crea(b, t, bx + s * ((v ? 6 : -10) - Math.floor(q / por) * col), c.z + ((q % por) - (por - 1) / 2) * col * (v ? 1 : 1) + (t === 'exp' ? 34 : t === 'at' ? 32 : 0), s * Math.PI / 2); } }
  const seleccion = new Seleccion(P, { bando: op.modo === 'partida' ? 0 : -1, tipos: TIPOS }), unidades = REAL ? new Uni(motor, modelos, P, mapa) : new Cubos(P), marcas = new Marcas(motor, P, unidades, mapa);
  const orden = P.orden.bind(P), ordenes = []; P.orden = (b, o) => { ordenes.push({ b, ...o, t: performance.now() }); return orden(b, o); };
  if (op.modo !== 'partida') { P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); } else if (!window.QUIETOS) P.computadora(1, { nivel: op.nivel });
  const entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud }); j = { P, seleccion, unidades, marcas, entrada, ordenes, acu: 0, op };
  const yo = seleccion.centro([...Array(P.tope).keys()].filter((i) => P.bando[i] === 0)); camara.va(yo.x + 8, yo.z, { ya: true, dist: 95 });
  hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada });
}
let antes = performance.now();
function cuadro(ya) {
  const dt = Math.min(0.1, (ya - antes) / 1000); antes = ya;
  if (j) {
    const { P, seleccion, unidades, marcas, entrada } = j; j.acu = Math.min(j.acu + dt * hud.factor, 0.3); while (j.acu >= DT) { P.paso(); j.acu -= DT; }
    for (const e of P.eventos) { hud.evento(e); unidades.evento?.(e); } P.eventos.length = 0; const alfa = j.acu / DT;
    entrada.actualiza(dt); camara.actualiza(dt); terreno?.actualiza?.(P.t, camara); unidades.actualiza(alfa, dt * hud.factor, camara); marcas.actualiza(alfa, seleccion, entrada.sobre); hud.actualiza(dt);
  } else { camara.actualiza(dt); terreno?.actualiza?.(ya / 1000, camara); }
  motor.cuadro(); requestAnimationFrame(cuadro);
}
hud.inicio(); requestAnimationFrame(cuadro);
window.J = () => ({ ...j, camara, motor, hud, sonido, mapa, THREE });
