/**
 * Página de prueba del mando: un main.js mínimo. Sirve de ejemplo de cómo se conectan las piezas.
 * Con `juego: 'base'` arranca una partida con base; `J().estado('centro')` la deja como en uno de los casos de estados.js.
 * #cajas (de fábrica): unidades de cubos y suelo pintado, para las pruebas automáticas. #modelos: con el terreno y los modelos de verdad. `?mapa=estrecho`: en El Estrecho en vez de la Estepa (mar.mjs).
 */
import * as THREE from 'three';
import { estepa } from '../../src/nucleo/mapa.js';
import { arma } from '../../src/nucleo/mapas.js';
import { CURSOR } from '../../src/mando/cursores.js';
import { Partida, DT } from '../../src/nucleo/partida.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Marcas, TALLE } from '../../src/vista/marcas.js';
import { Seleccion } from '../../src/mando/seleccion.js';
import { Entrada } from '../../src/mando/entrada.js';
import { Hud } from '../../src/mando/hud.js';
import { TIPOS, LADO, F } from '../../src/nucleo/datos.js';
import { ESTADOS, vivida, pone } from './estados.js';

const REAL = location.hash.includes('modelos'), canvas = document.getElementById('campo'), mapa = /[?&]mapa=estrecho/.test(location.search) ? arma('estrecho', 1) : estepa(1), motor = new Motor(canvas, { calidad: 'media' }), camara = new Camara(motor, mapa, { x: -200, z: 0, giro: Math.PI });   // sin girar: así las pruebas piensan en ejes del mundo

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
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.oficio?.[i] !== 3) { const x = P.px[i] + (P.x[i] - P.px[i]) * alfa, z = P.pz[i] + (P.z[i] - P.pz[i]) * alfa, k = TALLE[P.tipo[i]]; o.position.set(x, mapa.alto(x, z), z); o.rotation.y = P.giro[i]; if (F.edif[P.tipo[i]]) { const l = LADO[TIPOS[P.tipo[i]]] * 3; o.rotation.y = 0; o.scale.set(l, Math.max(0.4, k.alto * (P.obra[i] ?? 1)), l); } else o.scale.set(k.r > 2 ? 3.4 : 1.1, k.alto * 0.8, k.r > 2 ? k.r * 1.8 : 0.8); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.m.setColorAt(n++, c.set(P.bando[i] === 2 ? '#7b7464' : P.bando[i] ? '#c9bcb4' : '#41522a')); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
  suelta() { this.m.removeFromParent(); }
}
/** Doble de vista/edificios.js: sólo el fantasma, una caja verde o roja. */
class Fantasma {
  constructor() { this.m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45 })); this.m.visible = false; motor.escena.add(this.m); }
  fantasma(o) { this.ult = o; this.m.visible = !!o; if (!o) return; const l = LADO[o.tipo] * 3; this.m.position.set(o.x, mapa.alto(o.x, o.z), o.z); this.m.scale.set(l, 5, l); this.m.material.color.set(o.no ? '#ff5136' : '#8cff4a'); }
  suelta() { this.m.removeFromParent(); }
}
/** Un disco de color por campo. */
function discos(P) { const g = new THREE.Group(), C = { c: '#d8b24a', h: '#a8643a', l: '#5ad0e6' }; for (const c of P.campos) { const m = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, 1.2, 28), new THREE.MeshLambertMaterial({ color: C[c.k] })); m.position.set(c.x, mapa.alto(c.x, c.z), c.z); g.add(m); } motor.escena.add(g); return g; }
class Mudo { constructor() { this.dichos = []; } ui(n) { this.dichos.push(n); } no(n) { this.dichos.push('no ' + n); } volumen() {} evento() {} }

let j = null, terreno = null, Uni = null, modelos = null, Edi = null, modelosEdi = null, Cam = null; const sonido = new Mudo();
if (REAL) { const [t, u, m] = await Promise.all([import('../../src/vista/terreno.js').catch(() => null), import('../../src/vista/unidades.js'), import('../../src/vista/modelos.js')]); if (t) terreno = new t.Terreno(motor, mapa); Uni = u.Unidades; modelos = await (u.Modelos ?? m.Modelos).traer(['EFE', 'ASC'], () => {}); }
if (REAL) try { const [a, b, c] = await Promise.all([import('../../src/vista/edificios.js'), import('../../src/vista/modelosedi.js'), import('../../src/vista/campos.js')]); modelosEdi = await b.ModelosEdi.traer(['EFE', 'ASC'], () => {}); Edi = a.Edificios; Cam = c.Campos; } catch (e) { console.warn('sin edificios de verdad:', e.message); }
if (!terreno) motor.escena.add(suelo());

const hud = new Hud(document.getElementById('hud'), { alEmpezar: empieza, alInicio: tira, alCalidad: (c) => motor.calidad(c) });
function tira() { if (!j) return; j.entrada.suelta(); j.edificios?.suelta(); j.campos?.suelta(); j.discos?.removeFromParent(); j.marcas.suelta(); (j.unidades.suelta ?? j.unidades.grupo?.removeFromParent)?.call(j.unidades); hud.desconecta(); j = null; }
function empieza(op) {
  tira(); const base = op.juego === 'base', P = new Partida({ mapa, semilla: 7, modo: base ? 'base' : 'arenero', bandos: [{ fac: op.bando }, { fac: op.rival }] }), lado = window.CERCA ? 34 : 0;
  if (base) P.arranca(); else for (const b of [0, 1]) { const c = mapa.bases[b], s = b ? -1 : 1, bx = lado ? (b ? -132 : -206) : c.x; let k = 0; for (const t of ['tan', 'exp', 'fus', 'at']) for (let i = 0; i < op.ejercito[t]; i++, k++) { const v = t === 'tan' || t === 'exp', col = v ? 9 : 2.6, por = v ? 5 : 14, q = i; P.crea(b, t, bx + s * ((v ? 6 : -10) - Math.floor(q / por) * col), c.z + ((q % por) - (por - 1) / 2) * col * (v ? 1 : 1) + (t === 'exp' ? 34 : t === 'at' ? 32 : 0), s * Math.PI / 2); } }
  const seleccion = new Seleccion(P, { bando: op.modo === 'partida' ? 0 : -1, tipos: TIPOS }), edificios = !base ? null : Edi ? new Edi(motor, modelosEdi, P, mapa) : new Fantasma(), campos = base && Cam ? new Cam(motor, P, mapa) : null, unidades = REAL ? new Uni(motor, modelos, P, mapa, { edificios: Edi && edificios }) : new Cubos(P), marcas = new Marcas(motor, P, unidades, mapa, { edificios: Edi && edificios });
  const orden = P.orden.bind(P), ordenes = []; P.orden = (b, o) => { ordenes.push({ b, ...o, t: performance.now() }); return orden(b, o); };
  if (op.modo !== 'partida') { P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); } else if (!window.QUIETOS) P.computadora(1, { nivel: op.nivel });
  const entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios }); j = { edificios, campos, discos: base && !REAL ? discos(P) : null, P, seleccion, unidades, marcas, entrada, ordenes, acu: 0, op };
  const yo = base ? mapa.bases[0] : seleccion.centro([...Array(P.tope).keys()].filter((i) => P.bando[i] === 0)); camara.va(yo.x + 8, yo.z, { ya: true, dist: 95 });
  hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada });
}
let antes = performance.now();
function cuadro(ya) {
  const dt = Math.min(0.1, (ya - antes) / 1000); antes = ya;
  if (j) {
    const { P, seleccion, unidades, marcas, entrada, edificios, campos } = j; j.acu = Math.min(j.acu + dt * hud.factor, 0.3); while (j.acu >= DT) { P.paso(); j.acu -= DT; }
    for (const e of P.eventos) { hud.evento(e); unidades.evento?.(e); edificios?.evento?.(e); } P.eventos.length = 0; const alfa = j.acu / DT;
    entrada.actualiza(dt); camara.actualiza(dt); terreno?.actualiza?.(P.t, camara); unidades.actualiza(alfa, dt * hud.factor, camara); edificios?.actualiza?.(alfa, dt * hud.factor, camara); campos?.actualiza?.(dt, camara); marcas.actualiza(alfa, seleccion, entrada.sobre); hud.actualiza(dt);
  } else { camara.actualiza(dt); terreno?.actualiza?.(ya / 1000, camara); }
  if (!window.CIEGO) motor.cuadro(); requestAnimationFrame(cuadro);   // CIEGO: para las pruebas que no miran el campo; el tablero se dibuja igual
}
hud.inicio(); requestAnimationFrame(cuadro);
window.J = () => ({ ...j, camara, motor, hud, sonido, mapa, THREE, vivida, ESTADOS,
  /** Deja la partida en un caso y elige lo que corresponde. */
  estado(k) { const v = ESTADOS[k](j.P), s = j.seleccion; if (Array.isArray(v)) s.pon(v); else s.pon([v.mira]); const c = v.mira ?? v[0]; if (c >= 0) camara.va(j.P.x[c], j.P.z[c], { ya: true }); return s.n; } });

/* para panel.mjs y mar.mjs */
window.TIPO = (i) => TIPOS[j.P.tipo[i]]; window.PONE = pone; window.CURSOR = CURSOR;
/** Lo que se sale de donde tiene que estar: texto cortado, placas encimadas o fuera de la pantalla. */
window.FUERA = () => {
  const v = [], R = (s) => { const e = typeof s === 'string' ? document.querySelector(s) : s; return e && e.offsetWidth ? e.getBoundingClientRect() : null; }, nom = (e) => (e.className.baseVal ?? e.className) + ':' + e.textContent.slice(0, 24);
  for (const s of ['.cuenta', '.arriba', '.mandos', '.elegido', '.ordenes', '.radar', '.dominio', '.costado', '.guia', '.consejo', '.mirando', '.grupos']) { const r = R(s); if (r && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) v.push('afuera ' + s); }
  const pisa = (a, b) => { const x = R(a), y = R(b); if (x && y && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) v.push(`${a} pisa ${b}`); }; pisa('.cuenta', '.arriba'); pisa('.arriba', '.mandos'); pisa('.elegido', '.ordenes'); pisa('.elegido', '.radar'); pisa('.dominio', '.guia'); pisa('.costado', '.radar'); pisa('.costado', '.elegido'); pisa('.guia', '.consejo');
  for (const e of document.querySelectorAll('.cos, .por, .nom, .trueque button, .etapa b, .ordenes span, .tarjeta span, .info .num, .cab, .total, .carta, .guia span, .consejo p, .consejo button, .grupos .mas')) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') v.push(`cortado ${nom(e)} ${e.scrollWidth}/${e.clientWidth}`);
  const el = R('.elegido'); if (el) for (const e of document.querySelectorAll('.elegido *')) { const r = e.offsetWidth ? e.getBoundingClientRect() : null; if (r && (r.right > el.right + 1 || r.bottom > el.bottom + 1 || r.left < el.left - 1)) { v.push('se sale del panel ' + nom(e)); break; } } return v;
};
