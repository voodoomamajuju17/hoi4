/**
 * Una base de mentira que cumple el contrato (ARQUITECTURA.md): edificios, obreros que van y vienen, campos, pueblos, colas y todos los eventos. Sirve para mirar unidades, marcas,
 * efectos y sonido sin depender de que el núcleo ande. No hay balance: los tiempos y las cantidades son de utilería. Lo maneja base.cjs.
 */
import { TIPOS, UNIDADES, F, T } from '../../src/nucleo/datos.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Terreno } from '../../src/vista/terreno.js';
import { Unidades } from '../../src/vista/unidades.js';
import { Modelos } from '../../src/vista/modelos.js';
import { Efectos } from '../../src/vista/efectos.js';
import { Marcas } from '../../src/vista/marcas.js';
import { Edificios } from '../../src/vista/edificios.js';
import { ModelosEdi } from '../../src/vista/modelosedi.js';
import { Campos } from '../../src/vista/campos.js';
import { LISTA, rivales } from '../../src/facciones/index.js';
import { Bloques } from './bloques.js';

const PASO = 0.05, MAX = 1024, { sin, cos, hypot, atan2 } = Math; let s = 12345; const az = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 1) / 2147483648; };
export class Base {
  constructor(facs = LISTA.slice(0, 2)) {
    this.modo = 'base'; this.bandos = facs.map((fac) => ({ fac })); this.t = 0; this.tope = 0; this.eventos = []; this.campos = []; this.pueblos = []; this.edis = [[], [], []]; this.lista = [[], []]; this.fin = null; this.MAX = MAX;
    for (const q of ['vivo', 'bando', 'tipo', 'estado', 'galon', 'ord', 'oficio', 'fase', 'cargaDe', 'gente', 'tomaDe', 'fuera']) this[q] = new Uint8Array(MAX);
    for (const q of ['x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd', 'obra', 'carga', 'toma', 'reloj', 'vx', 'vz']) this[q] = new Float32Array(MAX);
    this.blanco = new Int32Array(MAX).fill(-1); this.campoDe_ = new Int32Array(MAX).fill(-1); this.tarea = new Int32Array(MAX).fill(-1); this.cola = Array.from({ length: MAX }, () => []); this.reune = Array(MAX).fill(null); this.eco = [0, 1].map(() => ({ r: { c: 200, h: 150, l: 0 }, et: 1, mej: {} }));
  }
  ordenes() { return []; }
  crea(bando, k, x, z, giro = 0) {
    const i = this.tope++, t = T[k]; this.vivo[i] = 1; this.bando[i] = bando; this.tipo[i] = t; this.x[i] = this.px[i] = this.vx[i] = x; this.z[i] = this.pz[i] = this.vz[i] = z; this.giro[i] = this.pgiro[i] = this.torre[i] = this.ptorre[i] = giro; this.hp[i] = this.hpMax[i] = F.hp[t]; this.obra[i] = 1;
    if (t >= UNIDADES) this.edis[bando].push(i); else this.lista[bando].push(i); return i;
  }
  get cuantas() { return this.lista.map((v) => v.length); }
  campo(k, x, z, r, q, lug, clase, mas) { return this.campos.push({ x, z, k, q, max: q * 1.3, lug, r, clase, sitio: 'casa', g: 0, baja: [-1, -1], huerta: -1, ...mas }) - 1; }
  /** Un obrero que junta en el campo `j` y descarga en `centro`, arrancando a `f` (0 a 1) del recorrido. */
  junta(bando, j, centro, n, tot) { const c = this.campos[j], i = this.crea(bando, 'obr', this.x[centro], this.z[centro]), a = (n / c.lug) * 6.283; this.oficio[i] = 1; this.campoDe_[i] = j; this.tarea[i] = centro; this.vx[i] = c.x + sin(a) * (c.r + 0.7); this.vz[i] = c.z + cos(a) * (c.r + 0.7); this.reloj[i] = (n / tot) * 30; this._viaje(i, 0); this.px[i] = this.x[i]; this.pz[i] = this.z[i]; return i; }
  _viaje(i, dt) {
    const e = this.tarea[i], c = this.campos[this.campoDe_[i]], h = F.radio[this.tipo[e]] + 0.8, dx = this.vx[i] - this.x[e], dz = this.vz[i] - this.z[e], m = Math.max(Math.abs(dx), Math.abs(dz)), x0 = this.x[e] + dx / m * h, z0 = this.z[e] + dz / m * h, D = hypot(this.vx[i] - x0, this.vz[i] - z0), ida = D / 2.7, junta = 9;
    const antes = this.reloj[i], r = (this.reloj[i] = (antes + dt) % (ida * 2 + junta)), f = r < ida ? 0 : r < ida + junta ? 1 : 2; if (r < antes) this.eventos.push({ q: 'descarga', id: i, k: c.k, n: 20, x: this.x[i], z: this.z[i], bando: this.bando[i] });
    if (f !== this.fase[i]) { if (f === 1) c.g++; if (f === 2) { c.g--; this.carga[i] = 20; this.cargaDe[i] = 'chl'.indexOf(c.k); c.q -= 20; } if (f === 0) this.carga[i] = 0; this.fase[i] = f; } if (f === 1 && ((r - ida) | 0) !== ((r - ida - dt) | 0)) this.eventos.push({ q: 'golpea', id: i, x: this.x[i], z: this.z[i] });
    const k = f === 0 ? r / ida : f === 1 ? 1 : 1 - (r - ida - junta) / ida; this.x[i] = x0 + (this.vx[i] - x0) * k; this.z[i] = z0 + (this.vz[i] - z0) * k; this.vel[i] = f === 1 ? 0 : 2.7; this.giro[i] = f === 1 ? atan2(c.x - this.x[i], c.z - this.z[i]) : atan2(this.vx[i] - x0, this.vz[i] - z0) + (f === 2 ? Math.PI : 0);
  }
  /** Un obrero levantando `e`. */
  levanta(bando, e, u) { const h = F.radio[this.tipo[e]] + 0.8, i = this.crea(bando, 'obr', this.x[e] + (u - 0.5) * 1.6 * h, this.z[e] - h); this.oficio[i] = 2; this.tarea[i] = e; this.reloj[i] = u; return i; }
  tira(i, j) { const t = this.tipo[i], d = hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]), a = this.torre[i] = atan2(this.x[j] - this.x[i], this.z[j] - this.z[i]); this.blanco[i] = j; if (F.clase[t] === 0) this.giro[i] = a; this.cd[i] = F.cd[t]; this.eventos.push({ q: 'tiro', de: i, a: j, x0: this.x[i], z0: this.z[i], x1: this.x[j], z1: this.z[j], arma: F.arma[t], vuela: d / F.vproy[t] }); }
  mata(i) { if (!this.vivo[i]) return; const t = this.tipo[i], b = this.bando[i], L = t >= UNIDADES ? this.edis[b] : this.lista[b]; this.vivo[i] = 0; L.splice(L.indexOf(i), 1); this.eventos.push({ q: 'muere', id: i, tipo: TIPOS[t], bando: b, x: this.x[i], z: this.z[i], giro: this.giro[i], por: -1 }); }
  paso(dt = PASO) {
    this.t += dt;
    for (let i = 0; i < this.tope; i++) if (this.vivo[i]) {
      this.px[i] = this.x[i]; this.pz[i] = this.z[i]; this.pgiro[i] = this.giro[i]; this.ptorre[i] = this.torre[i]; if (this.cd[i] > 0) this.cd[i] -= dt;
      if (this.tipo[i] === T.obr) { if (this.oficio[i] === 1) this._viaje(i, dt); else if (this.oficio[i] === 2) { const a = this.reloj[i]; this.reloj[i] += dt; if ((a | 0) !== (this.reloj[i] | 0)) this.eventos.push({ q: 'golpea', id: i, x: this.x[i], z: this.z[i] }); } continue; }
      if (this.tipo[i] >= UNIDADES) { if (this.pelea && F.arma[this.tipo[i]] && this.obra[i] >= 1 && this.bando[i] < 2) this._busca(i); const c = this.cola[i][0]; if (c && (c.t += dt) > c.T) c.t = 0; continue; }
      const dx = this.vx[i] - this.x[i], dz = this.vz[i] - this.z[i], d = hypot(dx, dz), v = F.v[this.tipo[i]]; if (d > 0.5) { this.vel[i] = v; this.giro[i] = atan2(dx, dz); if (F.clase[this.tipo[i]] < 1) this.torre[i] = this.giro[i]; this.x[i] += dx / d * v * dt; this.z[i] += dz / d * v * dt; } else this.vel[i] = 0;
      if (this.pelea) this._busca(i);
    }
  }
  _busca(i) { if (this.cd[i] > 0) return; const t = this.tipo[i]; let m = -1, md = F.ran[t]; for (let j = 0; j < this.tope; j++) if (this.vivo[j] && this.bando[j] === 1 - this.bando[i] && F.contra[t][this.tipo[j]] > 0) { const d = hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]) - (this.tipo[j] >= UNIDADES ? F.radio[this.tipo[j]] : 0) + az() * 6; if (d < md && d > F.min[t]) { md = d; m = j; } } if (m < 0) { this.cd[i] = 0.4; return; } this.tira(i, m); if (this.dano) { this.hp[m] -= F.dmg[t] * F.contra[t][this.tipo[m]] * this.dano; if (this.hp[m] <= 0) this.mata(m); } }
}

const mapa = estepa(1), motor = new Motor(document.querySelector('canvas'), { calidad: 'media', escalaAuto: false }), camara = new Camara(motor, mapa), sel = { ids: new Set(), mira: -1, edificio: -1, version: 0 };
let P, uni, edi, fx, marcas, matas, terreno, modelos, medi = null, junta = 0, reloj = 0, ms = []; const X = -48, Z = 0;
function monta(p) { for (const o of [uni, edi, fx, marcas, matas]) o?.suelta(); P = p; edi = medi ? new Edificios(motor, medi, P, mapa) : new Bloques(motor, P, mapa); uni = new Unidades(motor, modelos, P, mapa, { edificios: edi }); fx = new Efectos(motor, P, uni, mapa, { edificios: edi, bando: 0 }); marcas = new Marcas(motor, P, uni, mapa, { edificios: edi }); sel.ids.clear(); sel.mira = sel.edificio = -1; ms.length = 0; }
/** Lecturas de textura que se hacen por punto: se aparta lo que la placa no compila (#if, #ifdef) y se sigue desde `main` lo que se llega a llamar, también adentro de los #define con parámetros. */
function lecturas(src, desde) {
  const D = new Map(), F = {}, pila = [], sale = [], vivo = () => pila.every((q) => q.va);
  const vale = (e) => { e = e.replace(/\/\/.*/, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, k) => (D.has(k) ? '1' : '0')); for (let i = 0; i < 4; i++) e = e.replace(/[A-Za-z_]\w*/g, (k) => (D.has(k) ? D.get(k) || '1' : '0')); try { return !!Function('return (' + e + ')')(); } catch { return false; } };
  for (const l of src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const m = l.match(/^\s*#\s*(\w+)\s*(.*)$/); if (!m) { if (vivo()) sale.push(l.replace(/\/\/.*/, '')); continue; } const [, k, r] = m;
    if (k === 'ifdef' || k === 'ifndef' || k === 'if') { const si = vivo() && (k === 'if' ? vale(r) : D.has(r.trim().split(/\W/)[0]) === (k === 'ifdef')); pila.push({ va: si, hubo: si }); }
    else if (k === 'elif' || k === 'else') { const q = pila.pop(), si = vivo() && !q.hubo && (k === 'else' || vale(r)); pila.push({ va: si, hubo: q.hubo || si }); } else if (k === 'endif') pila.pop();
    else if (k === 'define' && vivo()) { const q = r.match(/^(\w+)(\([^)]*\))?\s*(.*)$/); if (q?.[2]) F[q[1]] = q[3]; else if (q) D.set(q[1], q[3].trim()); }
  }
  const t = sale.join('\n'); for (const m of t.matchAll(/^[ \t]*\w+\s+(\w+)\s*\(([^)]*)\)\s*\{/gm)) { const a = m.index + m[0].length; let i = a, n = 1; for (; n && i < t.length; i++) n += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0; F[m[1]] = t.slice(a, i); }
  const lee = (k, h = 0) => { let n = 0; if (h < 9) for (const m of (F[k] ?? '').matchAll(/\b(\w+)\s*\(/g)) n += /^texture/.test(m[1]) ? 1 : F[m[1]] !== undefined && m[1] !== k && m[1] !== 'getShadow' ? lee(m[1], h + 1) : 0; return n; }; return lee(desde);
}
window.B = {
  /** Lo que cuesta pintar el suelo, contado: lecturas propias y de sombra de cada clase (el suelo es media pantalla: cada lectura de más se paga entera), y si va después de todo lo que lo tapa. */
  suelo() {
    motor.cuadro(); const R = motor.renderer, gl = R.getContext(), o = { clases: {}, ultimo: true }; let orden = 1e9, tapan = -1e9;
    motor.escena.traverse((m) => { if (!m.isMesh || !m.visible || !m.material || m.material.transparent) return; if (m.name !== 'suelo') { if (m.material.depthWrite) tapan = Math.max(tapan, m.renderOrder); return; } orden = Math.min(orden, m.renderOrder); const p = R.properties.get(m.material).currentProgram; if (!p) return; const s = gl.getShaderSource(p.fragmentShader), k = ['LLANO', 'LLENO', 'LEJOS'].find((q) => q in (m.material.defines ?? {})) ?? '?'; o.clases[k] = [lecturas(s, 'main'), lecturas(s, 'getShadow')]; });
    o.ultimo = orden > tapan; return o;
  },
  dibuja(n, suelo = true) { const gl = motor.renderer.getContext(), px = new Uint8Array(4); motor.escena.traverse((m) => { if (m.name === 'suelo' && !m.isMesh) m.visible = suelo; }); for (let i = 0; i < n; i++) { motor.cuadro(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } },
  calidad: (c) => motor.calidad(c),
  X, Z, sel, P: () => P, fx: () => fx, uni: () => uni, marcas: () => marcas, T, F,
  async trae(facs = LISTA.slice(0, 2)) { medi = await ModelosEdi.traer(facs, null, { base: '/public/edificios/' }).catch(() => null); modelos = await Modelos.traer(facs, null, { base: '/public/unidades/' }); terreno ??= new Terreno(motor, mapa); return Object.keys(modelos.m).length; },
  /** Lo que se dibuja con cosas de otra (o de otro tipo) porque todavía no está hecho. */
  prestados: () => [...Object.keys(medi?.prestados ?? {}), ...Object.keys(modelos.prestados)],
  /** Una base andando: tres campos con su fila de obreros, una obra, defensas, una fábrica trabajando y un pueblo al costado. */
  base(facs) {
    const p = new Base(facs); monta(p); const o = (this.o = {}); o.centro = p.crea(0, 'centro', X, Z); o.cuartel = p.crea(0, 'cuartel', X - 24, Z + 18); o.fabrica = p.crea(0, 'fabrica', X - 27, Z - 9); o.nido = p.crea(0, 'nido', X + 21, Z + 27); o.canon = p.crea(0, 'canon', X + 33, Z + 15); o.deposito = p.crea(0, 'deposito', X + 6, Z - 30); o.huerta = p.crea(0, 'huerta', X - 3, Z + 27); o.pueblo = p.crea(2, 'pueblo', X + 60, Z - 24); p.pueblos.push(o.pueblo); o.obra = p.crea(0, 'vivienda', X + 18, Z - 15); p.obra[o.obra] = 0.4;
    const c = p.campo('c', X + 26, Z + 2, 5, 640, 8, 'trigal'), h = p.campo('h', X + 24, Z - 40, 5, 900, 8, 'ruinas'), l = p.campo('l', X - 14, Z - 34, 4, 300, 6, 'veta'); o.c = c; o.h = h; o.l = l; for (let i = 0; i < 8; i++) p.junta(0, c, o.centro, i, 8); for (let i = 0; i < 6; i++) p.junta(0, h, o.deposito, i, 6); for (let i = 0; i < 5; i++) p.junta(0, l, o.deposito, i, 5); for (let i = 0; i < 3; i++) p.levanta(0, o.obra, i / 2);
    p.cola[o.fabrica].push({ k: 'tan', t: 6, T: 20 }); p.cola[o.cuartel].push({ k: 'fus', t: 2, T: 8 }); p.reune[o.cuartel] = { x: X - 6, z: Z + 40, campo: -1 }; p.reune[o.centro] = { x: 0, z: 0, campo: c }; this.siembra(); return o;
  },
  /** Dibuja los campos que tenga la partida: Campos los toma del mapa, y acá los pone el banco. */
  siembra() { matas?.suelta(); matas = new Campos(motor, P, Object.create(mapa, { campos: { value: P.campos } })); },
  /** Todos los tipos en fila, de los dos bandos, andando: para mirar modelos. */
  desfile(facs) { const p = new Base(facs); monta(p); for (const b of [0, 1]) TIPOS.slice(0, UNIDADES).forEach((k, i) => { const a = p.crea(b, k, X - 34 + i * 9 + (i > 5 ? 2 : 0), Z - 12 + b * 20, 0); p.vz[a] += 14; }); },
  /** Los diez edificios de una facción y su tropa, en dos filas y como se ven jugando: para tools/edificios/foto.cjs. */
  muestrario(fac, trabaja = true) {
    const p = new Base([fac, rivales(fac)[0]]); monta(p); const pone = (z, L) => { for (const [k, x] of L) { const e = p.crea(0, k, X + x, Z + z); if (trabaja && 'cuartel fabrica pista'.includes(k)) p.cola[e].push({ k: 'fus', t: 2, T: 99 }); } };
    pone(-15, [['fabrica', -36], ['centro', -12], ['pista', 13], ['cuartel', 34]]); pone(10, [['arsenal', -38], ['huerta', -22], ['deposito', -8], ['vivienda', 4], ['nido', 15], ['canon', 25]]); pone(21, [['fus', -14], ['fus', -12.3], ['at', -9.5], ['obr', -6], ['obr', -3.5], ['exp', 2], ['tan', 9], ['art', 17], ['bes', 28]]); pone(-2, [['nav', 41]]);
  },
  mira(x, z, dist, giro = 0.55) { camara._meta.giro = camara.giro = giro; camara.va(X + x, Z + z, { ya: true, dist }); },
  corre(seg, dt = 1 / 30) {
    for (let k = Math.max(1, Math.round(seg / dt)); k--;) { junta += dt; reloj += dt; while (junta >= PASO) { junta -= PASO; P.paso(); } camara.actualiza(dt); const a = performance.now(); for (const e of P.eventos) { uni.evento(e); edi.evento(e); fx.evento(e); } P.eventos.length = 0; uni.actualiza(junta / PASO, dt, camara); edi.actualiza(junta / PASO, dt, camara); matas?.actualiza?.(); fx.actualiza(dt, camara); marcas.actualiza(junta / PASO, sel, B.sobre ?? -1); ms.push(performance.now() - a); }
    terreno.actualiza(reloj, camara); motor.cuadro();
  },
  cuenta() { motor.cuadro(); const m = [...ms].sort((a, b) => a - b); return { dibujos: motor.medida.dibujos, triangulos: motor.medida.triangulos, ms: +(m[m.length >> 1] ?? 0).toFixed(2), ...fx.medida() }; },
};
window.listo = true;
