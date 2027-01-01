import * as THREE from 'three';
import { TIPOS, F, LADO, CELDA } from '../nucleo/datos.js';
import { SOL } from './motor.js';
import { colorDe, materialesEdi } from './modelosedi.js';
import { marcaDe, deQuien } from './fx/bandos.js';
import { luce } from './etapas.js';
import { seLoVe } from '../nucleo/escondite.js';

/**
 * Dibuja los edificios, los pueblos y las obras en marcha. Lee la partida y no la toca. El humo, el fuego y la polvareda los pone efectos.js; acá está lo sólido:
 * la obra que sube entre andamios, el hollín del golpeado, la torreta que apunta, lo que se mueve cuando fabrica, el que se viene abajo y los escombros que deja.
 *
 *   const E = new Edificios(motor, modelosEdi, P, mapa, yo);   // yo: el bando de la persona; -1, el que sólo mira
 *   for (const e of P.eventos) E.evento(e);  E.actualiza(alfa, dt, camara);
 *
 * Todo sale en un dibujo más uno de sombra, por muchos edificios que haya: es una sola malla y cada edificio es un tramo (WEBGL_multi_draw; donde no está, three hace un dibujo por tramo).
 * Mientras se elige dónde poner uno (`fantasma`) hay dos dibujos más: el edificio transparente y sus celdas.
 * En un mapa con agua pide lo del mar (modelosedi.js, `conMar`) y, cuando llega, rehace la malla. El Astillero es un cuerpo común más el remate de su facción, mira al agua y lleva su muelle; lo que flota (`flota`, vista/barcos.js) va en este mismo dibujo.
 */
const { sin, cos, max, min, hypot, PI, exp, abs } = Math;
const vuelta = (a) => a - 2 * PI * Math.round(a / (2 * PI)), sujeta = (v, a, b) => min(b, max(a, v)), azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const LUGARES = 1024, ENTERO = 1e3, VELO = 0.55, HUERTA = TIPOS.indexOf('huerta'), PUEBLO = TIPOS.indexOf('pueblo'), CENTRO = TIPOS.indexOf('centro'), VALLA = TIPOS.indexOf('barricada'), ZANJA = TIPOS.indexOf('trinchera');
/** Cuánto se apaga el color de dueño cuando pinta un techo entero: en una barra finita va pleno, y acá encandila. */
const APAGA = 0.55;
/** Cuánto espera cada uno antes de venirse abajo (las explosiones de adentro van primero) y cuánto tarda en caer. Los segundos son los mismos que usa efectos.js. */
const CAIDA = (lado) => (lado === 6 ? [1.05, 1.3] : lado === 5 ? [0.45, 0.95] : [0.08, 0.7]);
/** Cuánto quedan los escombros, y cuánto tardan en hundirse al final. La Huerta no se cae: se quema y se achata en ARDE segundos. */
const QUEDAN = (lado) => (lado === 6 ? 75 : lado === 5 ? 45 : 28), SE_HUNDEN = 5, MAX_ESCOMBROS = 48, ARDE = 1.1;
const ESCOMBRO = { 2: ['escombro3', 0.72], 3: ['escombro3', 1.08], 4: ['escombro4', 1.02], 5: ['escombro6', 0.9], 6: ['escombro6', 1.1] };
/** El Astillero: a cuántos metros del medio le queda la grada (tools/edificios/mar.mjs), cuánto mide un tramo de muelle, y cuánto antes de donde se bota el barco termina. */
const GRADA = -3.6, TRAMO = 4, PUNTA = 3;
/** Nadie lo lleva. */
const SOLO = [0, 0, 0, -1];
const VERDE = new THREE.Color(0x6fe04a), ROJO = new THREE.Color(0xff3a22);

/** Muchos tramos de una misma malla en un solo dibujo. three ya sabe hacerlo con BatchedMesh; esto es lo mismo sin su contabilidad, y con una lista para el color y otra para la sombra. */
class Tramos extends THREE.Mesh {
  constructor(geo, mat, som, lugares) {
    super(geo, mat); const L = Math.ceil(Math.sqrt(lugares * 4) / 4) * 4, tex = (T, f, t) => { const x = new THREE.DataTexture(new T(L * L * (f === THREE.RGBAFormat ? 4 : 1)), L, L, f, t); return x; };
    this.isBatchedMesh = true; this._multiDrawInstances = null; this._colorsTexture = this.colorTexture = null; this._matricesTexture = tex(Float32Array, THREE.RGBAFormat, THREE.FloatType); this.datos = tex(Float32Array, THREE.RGBAFormat, THREE.FloatType);
    const lista = () => ({ desde: new Int32Array(lugares), n: new Int32Array(lugares), k: 0, cual: tex(Uint32Array, THREE.RedIntegerFormat, THREE.UnsignedIntType) }); this.luz = lista(); this.sombra = lista(); this.lugares = lugares; this.i = 0; this._pone(this.luz);
    this.frustumCulled = false; this.matrixAutoUpdate = false; this.receiveShadow = true; this.castShadow = !!som; if (som) this.customDepthMaterial = som;
  }
  _pone(l) { this._multiDrawStarts = l.desde; this._multiDrawCounts = l.n; this._multiDrawCount = l.k; this._indirectTexture = l.cual; }
  onBeforeShadow() { this._pone(this.sombra); }
  onAfterShadow() { this._pone(this.luz); }
  vacia() { this.i = this.luz.k = this.sombra.k = 0; }
  /** Un lugar más: devuelve desde dónde escribir en `mat` y `datos`, o -1. */
  suma(m, seVe, fino, da) {
    const i = this.i; if (i >= this.lugares) return -1; this.i++; const entra = (l, n) => { const k = l.k++; l.desde[k] = m.desde * 4; l.n[k] = n; l.cual.image.data[k] = i; }; if (seVe) entra(this.luz, fino ? m.n : m.grueso); if (da) entra(this.sombra, m.grueso); return i * 16;
  }
  sube() { this._pone(this.luz); this.visible = this.luz.k + this.sombra.k > 0; for (const t of [this._matricesTexture, this.datos, this.luz.cual, this.sombra.cual]) t.needsUpdate = true; }
  dispose() { for (const t of [this._matricesTexture, this.datos, this.luz.cual, this.sombra.cual]) t.dispose(); this.geometry.dispose(); }
}

/** Las celdas del que se está por poner. */
const CELDAS_V = 'attribute vec4 aC; attribute vec2 aQ; varying vec4 vC; varying vec2 vQ; void main() { vC = aC; vQ = aQ; vec4 mv = viewMatrix * vec4(position, 1.); mv.xyz *= 1. - min(.3, .5 / length(mv.xyz)); gl_Position = projectionMatrix * mv; }';
const CELDAS_F = 'varying vec4 vC; varying vec2 vQ; void main() { vec2 q = abs(vQ); float d = max(q.x, q.y), w = fwidth(d) + 1e-4, b = smoothstep(.86 - w, .86, d) * (1. - smoothstep(.97 - w, .97, d)); gl_FragColor = vec4(vC.rgb * (1. + b * .5), vC.a * (.2 + b * .7) * (1. - smoothstep(.97 - w, .97, d))); }';

export class Edificios {
  constructor(motor, modelos, P, mapa, yo = 0) {
    Object.assign(this, { motor, modelos, P, mapa, yo }); this.t = 0; this.uT = { value: 0 }; this.facs = [0, 1].map((b) => P.bandos?.[b]?.fac ?? modelos.facs[b] ?? modelos.facs[0]); this.color = [0, 1, 2].map((b) => colorDe(this.facs, b));
    /** Los pueblos son iguales para todos y cambian de mano: ahí la bandera dice de quién es, con el mismo verde y rojo del radar y de la barra de arriba, y no de qué facción. */
    this.colorPueblo = [0, 1, 2].map((b) => (deQuien(b, yo) === 'nadie' ? this.color[2] : new THREE.Color(marcaDe(b, yo)).multiplyScalar(APAGA)));   // los lugares que se ocupan, igual: ver _colorDe
    this.grupo = new THREE.Group(); this.grupo.name = 'edificios'; motor.escena.add(this.grupo); const u = { uT: this.uT, uInst: { value: null } }, { mat, som } = materialesEdi(modelos, u, { aniso: motor.opciones?.aniso ?? 4 });
    this.malla = new Tramos(modelos.geometria(), mat, som, LUGARES); this.malla.name = 'edificios'; u.uInst.value = this.malla.datos; this.grupo.add(this.malla); this.mat = mat; this.som = som;
    /** Los que llevan espejo o carga (MUEVE, en tools/edificios/casa.mjs): por id, [para dónde mira, cuánto está echado, carga 0-1, vuelta]. Lo escribe la vista de su facción (vista/propio); el que no está, quieto. */
    this.guia = new Map();
    /** Los que se quedaron sin luz, por id: cuánto, de 0 a 1. También lo escribe la vista de su facción. */
    this.oscuro = new Map();
    /** Las otras dos puertas de vista/propio. `otro`: por bando, con qué modelo se dibuja un tipo con sus reglas ({ arsenal: 'XXX_otro' }); sin eso, el de siempre. `suma(alfa, dt)`: se llama en cada cuadro después de los edificios, para agregar piezas sueltas con `pieza`. */
    this.otro = [{}, {}]; this.suma = null;
    /** Lo que flota (vista/barcos.js): se dibuja acá adentro, después de los edificios. Y lo del agua, que llega después: `ver` es la malla que se está dibujando. */
    this.flota = null; this.ver = modelos.version ?? 0; if (mapa.agua) modelos.conMar?.();
    /** Uno por edificio en pie: lo que la vista recuerda de él. */
    this.de = new Map(); this.caen = []; this.escombros = []; this.murio = new Set(); this.seFue = new Set(); this.fan = null; this.medida = { edificios: 0, tramos: 0, sombra: 0 };
    this._fr = new THREE.Frustum(); this._m = new THREE.Matrix4(); this._e = new THREE.Sphere(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._mano = new THREE.Quaternion(); this._eul = new THREE.Euler();
  }

  /** El modelo de un edificio: el de su facción o, si es igual para todas, el común. Los de una sola facción todavía no tienen con qué dibujarse: null, y los hace vista/propio/gris.js. */
  _modelo(tipo, bando) { const k = TIPOS[tipo] === 'caida' && this.mapa.agua ? 'encallado' : TIPOS[tipo], b = bando > 1 ? 0 : bando; return this.modelos.m[this.otro[b][k]] ?? this.modelos.m[k === 'pueblo' ? k : this.facs[b] + '_' + k] ?? this.modelos.m[k] ?? null; }
  /** Lo que cada facción le pone encima al cuerpo común (el Astillero): 'astillero_EFE'. null, casi siempre. */
  _remate(tipo, bando) { return (F.muelle?.[tipo] && this.modelos.m[TIPOS[tipo] + '_' + this.facs[bando > 1 ? 0 : bando]]) || null; }
  /** Llegó lo del agua: la malla es más larga, y la geometría se hace de nuevo. Los tramos de antes quedan donde estaban. */
  _rehace() { const g = this.modelos.geometria(), v = this.malla.geometry; this.malla.geometry = g; if (this.fMalla) this.fMalla.geometry = g; v.dispose(); this.ver = this.modelos.version; }
  /** Hacia dónde mira el que va en la orilla: de a cuartos, para el lado de la celda navegable más cercana, que es donde el núcleo bota los barcos (agua/pesca.js, `atraque`). Deja ese punto en `r.ax`, `r.az`. */
  _alMar(r) { const N = this.P.mar, k = N ? N.cercana(0, r.x, r.z, N.mayor[0]) : -1; if (k < 0) return 0; const dx = (r.ax = N.cx(k)) - r.x, dz = (r.az = N.cz(k)) - r.z; return abs(dx) > abs(dz) ? (dx > 0 ? PI / 2 : -PI / 2) : dz > 0 ? 0 : PI; }
  /** El muelle: tramos de tablones de la punta de la grada hasta donde se bota el barco, copiando la playa y después a 75 cm del agua. Se saca una vez. */
  _muelle(r) {
    const s = sin(r.giro), c = cos(r.giro), m = r.lado * CELDA / 2, x0 = r.x + c * GRADA + s * m, z0 = r.z - s * GRADA + c * m, dx = r.ax - x0, dz = r.az - z0, L = hypot(dx, dz), n = Math.floor((L - PUNTA) / TRAMO + 0.5), H = this.mapa.alto, nivel = this.mapa.agua?.nivel ?? -1e9, T = []; if (!(n > 0)) return T;
    const ux = dx / L, uz = dz / L, g = Math.atan2(ux, uz), y = (k) => (k ? max(H(x0 + ux * k * TRAMO, z0 + uz * k * TRAMO) + 0.3, nivel + 0.75) : r.y + 0.42); for (let k = 0; k < n; k++) T.push({ x: x0 + ux * k * TRAMO, y: y(k), z: z0 + uz * k * TRAMO, g, tx: -Math.atan2(y(k + 1) - y(k), TRAMO) }); return T;
  }
  _colorDe(tipo, bando) { return (tipo === PUEBLO || F.lugar[tipo] ? this.colorPueblo : this.color)[bando]; }
  /** Altura a la que se apoya: la del punto más alto de lo que pisa, para que la tierra no asome por el piso; del lado bajo queda la pared del cimiento. La Huerta, que se pisa, sigue la pendiente. */
  _apoya(r) {
    const H = this.mapa.alto, m = r.lado * CELDA / 2, { x, z } = r; r.suelo = H(x, z); if (r.tipo === VALLA) { const s = sin(r.giro), c = cos(r.giro); r.y = r.suelo; r.sz = (H(x + s, z + c) - H(x - s, z - c)) / 2; r.sx = (H(x + c * 3.5, z - s * 3.5) - H(x - c * 3.5, z + s * 3.5)) / 7; return; } let y = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) y = max(y, H(x + (i / 2) * m, z + (j / 2) * m)); r.y = y + 0.02; r.sx = r.sz = 0;
    if (F.pisa[r.tipo]) { const d = m * 0.7; r.sx = (H(x + d, z) - H(x - d, z)) / (2 * d); r.sz = (H(x, z + d) - H(x, z - d)) / (2 * d); let e = 0; for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) e = max(e, H(x + a * d, z + b * d) - r.suelo - r.sx * a * d - r.sz * b * d); r.y = r.suelo + e * 0.5 + 0.02; }
  }
  _nuevo(id) {
    const P = this.P, tipo = P.tipo[id], bando = P.bando[id], r = { id, gen: P.gen?.[id], tipo, bando, lado: LADO[TIPOS[tipo]], x: P.x[id], z: P.z[id], giro: tipo === VALLA ? P.giro[id] : tipo === ZANJA ? (P.x[id] > 0 ? PI : 0) : F.lugar[tipo] ? P.giro[id] : 0, m: this._modelo(tipo, bando), obra: P.obra?.[id] ?? 1, fab: 0, marcha: azar(id) * 9, ret: 0, golpe: 0, hp: P.hp[id], quema: 0, torre: P.torre?.[id] ?? 0, semilla: azar(id * 3.7 + 1), color: this._colorDe(tipo, bando).clone(), andamio: 0, et: P.eco?.[bando]?.et ?? 1, rem: null, tramos: null }; if (!r.m) return null; if (r.obra < 1) r.andamio = 0.01;
    this._apoya(r); if (F.muelle?.[tipo]) { r.rem = this._remate(tipo, bando); r.giro = this._alMar(r); if (r.ax !== undefined) r.tramos = this._muelle(r); } r.quema = this._quema(id); this.de.set(id, r); return r;
  }
  /** Hollín: empieza apenas pasada la mitad de la vida. */
  _quema(id) { const f = this.P.hp[id] / (this.P.hpMax[id] || 1); return (this.P.obra?.[id] ?? 1) < 1 ? 0 : sujeta((0.62 - f) / 0.55, 0, 1); }

  /** Avisos del núcleo. Con ellos el derrumbe distingue al que rompieron del que desarmaron, y el cañón retrocede. */
  evento(e) {
    if (e.q === 'tiro') { const r = this.de.get(e.de); if (r) r.ret = r.m.retro; }
    else if (e.q === 'muere') { if (F.edif[typeof e.tipo === 'number' ? e.tipo : TIPOS.indexOf(e.tipo)]) (e.seVa ? this.seFue : this.murio).add(e.id); }
    else if (e.q === 'cimientos') { const m = LADO[typeof e.tipo === 'number' ? TIPOS[e.tipo] : e.tipo] * CELDA / 2; for (const s of this.escombros) if (abs(s.x - e.x) < m + s.r && abs(s.z - e.z) < m + s.r) s.dura = min(s.dura, s.t + 1.2); }   // la obra nueva los barre
  }

  /** De dónde sale el tiro. Deja el punto en `v` y lo devuelve. El que no tiene cañón (el Depósito) tira desde la pared que mira al blanco: del medio, el fogonazo quedaba adentro y no se veía. */
  boca(id, v) { const P = this.P, r = this.de.get(id) ?? (P.vivo[id] && F.edif[P.tipo[id]] ? this._nuevo(id) : null); if (!r) return this.gris?.boca(id, v) ?? v; const b = r.m.bocas[0], e = r.m.eje; const s = sin(r.torre + r.giro), c = cos(r.torre + r.giro); if (!b || !e) { const k = (r.lado * CELDA / 2) / max(abs(s), abs(c)); return v.set(r.x + s * k, r.y + r.m.alto * 0.55, r.z + c * k); } const sg = sin(r.giro), cg = cos(r.giro), ex = cg * e[0] + sg * e[2], ez = cg * e[2] - sg * e[0]; return v.set(r.x + ex + c * b[0] + s * b[2], r.y + b[1], r.z + ez + c * b[2] - s * b[0]); }
  /** Por dónde asoma el que tira desde adentro de una casa ocupada: una ventana de la pared que mira al blanco, siempre la misma para el mismo hombre. */
  ventana(id, quien, x, z, v) { const r = this.de.get(id); if (!r) return null; const a = Math.atan2(x - r.x, z - r.z), s = sin(a), c = cos(a), k = (r.lado * CELDA * 0.42) / max(abs(s), abs(c)), q = (azar(quien * 1.7 + 3) - 0.5) * 2.6; return v.set(r.x + s * k + c * q, r.y + min(r.m.alto * 0.6, quien & 1 ? 1.7 : 4.3), r.z + c * k - s * q); }
  /** Metros del suelo al techo; si está en obra, hasta donde va. */
  alto(id) { const r = this.de.get(id); if (!r) return this.gris?.alto(id) ?? LADO[TIPOS[this.P.tipo?.[id]]] ?? 4; return r.y - r.suelo + (r.obra < 1 ? max(0.5, r.m.alto * r.obra) : r.m.alto); }

  /** Una pieza suelta, sin dibujo ni sombra de más: va en el mismo que los edificios. Sólo desde `suma`. `n`: su nombre entero, 'ZJP_sak'; lo demás, como en `_pon`, y si no dice color lleva el de su bando. `alza`: a cuántos metros del suelo va, para que su sombra se vea aunque ella quede fuera de cuadro. */
  pieza(n, bando, x, y, z, d = {}) { const m = this.modelos.m[n]; if (m) this._pon(m, x, y, z, { color: this.color[bando], ...d }); return !!m; }
  /** Escribe una instancia. `hunde`: metros bajo tierra; `tx`, `tz`: cuánto se tumba; `ve`: cuánto se lo ve, de 0 a 1 (va de a puntitos: no suma ningún dibujo). */
  _pon(m, x, y, z, { giro = 0, esc = 1, ey = 1, tx = 0, tz = 0, corte = ENTERO, quema = 0, torre = 0, marcha = 0, color, fab = 0, ret = 0, golpe = 0, semilla = 0, guia = SOLO, sombra = true, alza = 0, ve = 1 }) {
    const e = this._e, R = m.radio * esc; e.center.set(x, y + m.medio, z); e.radius = R; const entra = this._fr.intersectsSphere(e); let da = false;
    if (sombra) { da = entra; if (!da) { const l = (m.alto * esc + alza) / SOL.y; e.center.x -= SOL.x * l; e.center.z -= SOL.z * l; e.radius = R; da = this._fr.intersectsSphere(e); if (!da) { e.center.x += SOL.x * l * 0.5; e.center.z += SOL.z * l * 0.5; da = this._fr.intersectsSphere(e); } } } if (!entra && !da) return;
    const M = this.malla, d = hypot(x - this._ojo.x, y - this._ojo.y, z - this._ojo.z), o = M.suma(m, entra, d < this._fino, da); if (o < 0) return; if (ve < 1) corte = 2 * ENTERO + ve;
    this._mano.setFromEuler(this._eul.set(tx, giro, tz, 'YXZ')); this._m.compose(this._v.set(x, y, z), this._mano, this._s.set(esc, esc * ey, esc)); this._m.toArray(M._matricesTexture.image.data, o);
    const D = M.datos.image.data; D[o] = corte; D[o + 1] = quema; D[o + 2] = torre; D[o + 3] = marcha; D[o + 4] = color.r; D[o + 5] = color.g; D[o + 6] = color.b; D[o + 7] = fab; D[o + 8] = ret; D[o + 9] = golpe; D[o + 10] = semilla; D[o + 11] = m.fila; for (let k = 0; k < 4; k++) D[o + 12 + k] = guia[k];
  }

  /** `alfa`: entre el paso anterior y el último (0-1); `dt`: segundos de juego del cuadro. */
  actualiza(alfa, dt, camara) {
    const P = this.P, c = this.motor.camara; if (this.ver !== (this.modelos.version ?? 0)) this._rehace(); this.t += dt; this.uT.value = this.t; c.updateMatrixWorld(); this._fr.setFromProjectionMatrix(this._m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this._ojo = c.position; this._fino = this.motor.nivel === 'baja' ? 75 : 170; this.malla.vacia(); this.vistos = 0;
    // los que ya no están
    for (const [id, r] of this.de) if (!P.vivo[id] || (r.gen !== undefined && P.gen[id] !== r.gen) || P.tipo[id] !== r.tipo) { this.de.delete(id); this.oscuro.delete(id); if (P.vivo[id] && P.gen?.[id] === r.gen) continue; /* se volvió otro (una Vivienda que se parapeta): el viejo no se cae */ this._cae(r, this.murio.has(id), this.seFue.has(id)); } this.murio.clear(); this.seFue.clear();
    if (P.edis) for (const L of [...P.edis, ...(P.vallas ?? []), P.sitios ?? []]) for (const id of L) this._uno(id, alfa, dt); else for (let id = 0; id < P.tope; id++) if (P.vivo[id] && F.edif[P.tipo[id]]) this._uno(id, alfa, dt);
    this._muros(); this._cayendo(dt); this._restos(dt); this.suma?.(alfa, dt); this.flota?.dibuja(alfa, dt); this.malla.sube(); this.medida.edificios = this.de.size; this.medida.tramos = this.malla.luz.k; this.medida.sombra = this.malla.sombra.k; if (this.fan) this._fantasma();
  }

  _uno(id, alfa, dt) {
    const P = this.P, r = this.de.get(id) ?? this._nuevo(id); if (!r) return; if (P.escondidos && !seLoVe(P, this.yo, id)) return; const ve = P.escondidos && P.oculto[id] && r.obra >= 1 ? VELO : 1; const obra = P.obra?.[id] ?? 1, k = (v) => 1 - exp(-v * dt);
    if (r.bando !== P.bando[id]) { r.bando = P.bando[id]; if (r.tipo !== PUEBLO) { r.m = this._modelo(r.tipo, r.bando) ?? r.m; r.rem = this._remate(r.tipo, r.bando); } } r.color.lerp(this._colorDe(r.tipo, r.bando), k(2.2));
    r.obra += (obra - r.obra) * (obra >= 1 ? 1 : k(6)); const listo = r.obra >= 1, sirve = listo && (P.cola?.[id]?.length ?? 0) > 0 ? 1 : 0; r.fab += (sirve - r.fab) * k(1.6); if (r.fab < 0.01) r.fab = 0; r.marcha += dt * r.fab;
    const t = P.torre?.[id] ?? 0, t0 = P.ptorre?.[id] ?? t; r.torre = t0 + vuelta(t - t0) * alfa - r.giro; r.ret *= exp(-5.5 * dt); if (r.ret < 0.003) r.ret = 0; if (P.hp[id] < r.hp - 0.5) r.golpe = min(1, r.golpe + (r.hp - P.hp[id]) / P.hpMax[id] * 6 + 0.12); r.hp = P.hp[id]; r.golpe *= exp(-7 * dt); r.quema += (this._quema(id) - r.quema) * k(1.5);
    const corte = listo ? ENTERO : 0.1 + r.obra * (r.m.alto + 0.2); for (const m of r.rem ? [r.m, r.rem] : [r.m]) this._pon(m, r.x, r.y, r.z, { giro: r.giro, tx: -Math.atan(r.sz), tz: Math.atan(r.sx), corte, quema: r.quema, torre: r.torre, marcha: r.marcha, color: r.color, fab: -this.oscuro.get(id) || r.fab, ret: r.ret, golpe: r.golpe, semilla: r.semilla, ve, guia: (r.guia = this.guia.get(id) ?? r.guia) });
    if (r.tramos) { const M = this.modelos.m.muelle, n = Math.ceil(r.tramos.length * min(1, r.obra * 1.4)); if (M) for (let k = 0; k < n; k++) { const q = r.tramos[k]; this._pon(M, q.x, q.y, q.z, { giro: q.g, tx: q.tx, color: r.color, quema: r.quema * 0.5, semilla: r.semilla + k }); } }
    if (r.tipo === CENTRO && listo) { const et = P.eco?.[r.bando]?.et ?? 1; r.et = et < r.et ? et : min(et, r.et + dt * 0.7); this._luce(r, r.y, 0, 0); }
    // andamios y grúa: suben un poco por delante de la obra, y al terminar se bajan
    if (r.tipo === HUERTA || r.tipo === VALLA) return; r.andamio += ((listo ? 0 : 1) - r.andamio) * k(listo ? 7 : 5); if (r.andamio < 0.03) { r.andamio = 0; return; }
    const A = this.modelos.m['andamio' + r.lado * CELDA], h = min(r.m.alto + 0.6, max(1.4, 0.1 + min(1, r.obra) * r.m.alto + 1.7)) * r.andamio; if (A) this._pon(A, r.x, r.y - 0.3, r.z, { corte: h, quema: -1, color: r.color, semilla: r.semilla }); const G = this.modelos.m.grua, m = r.lado * CELDA / 2 - 1.1; if (G && r.lado > 3) this._pon(G, r.x + m, r.y - 0.2, r.z - m, { giro: r.semilla * 6, esc: r.lado === 4 ? 0.85 : 1, ey: r.andamio, color: r.color, semilla: r.semilla * 40 });
  }

  /** Los mástiles y reflectores de la etapa, en las esquinas del lote. Se caen con él. */
  _luce(r, y, tx, tz) { for (const q of luce(r.et)) this._pon(this.modelos.m[q.que], r.x + q.x, y - (1 - q.sube) * 12, r.z + q.z, { tx, tz, color: r.color, quema: r.quema * 0.6, semilla: r.semilla + q.x + q.z }); }

  /* ---------- venirse abajo ---------- */
  /** `seVa`: lo desarmó su dueño, por las reglas de su facción. Baja enseguida, sin humo y sin dejar escombros. */
  _cae(r, roto, seVa = false) { if (r.tipo === VALLA) { seVa = true; roto = false; } const [espera, dura] = CAIDA(r.lado), entero = r.obra >= 1 && !seVa; if (!roto && entero) roto = true; r.caeT = 0; r.espera = roto && entero ? espera : 0; r.caeEn = entero ? dura : 0.45; r.roto = roto; r.tx = (azar(r.id + this.t) - 0.5) * 0.22; r.tz = (azar(r.id * 2 + this.t) - 0.5) * 0.22; if (!seVa) r.quema = max(r.quema, 0.55); r.dejo = false; this.caen.push(r); }
  _cayendo(dt) {
    for (let i = this.caen.length - 1; i >= 0; i--) {
      const r = this.caen[i]; r.caeT += dt; const s = sujeta((r.caeT - r.espera) / r.caeEn, 0, 1), alto = r.obra < 1 ? r.m.alto * r.obra + 0.3 : r.m.alto, tiembla = r.caeT < r.espera ? 0.06 : 0.12 * (1 - s), b = r.caeT * 41 + r.semilla * 9; if (r.tipo === HUERTA) { this.caen.splice(i, 1); if (r.roto && r.obra >= 1) this._deja(r); continue; }
      if (r.roto && !r.dejo && s > 0.3) { r.dejo = true; this._deja(r); } if (s >= 1) { this.caen.splice(i, 1); continue; }
      r.quema = min(1, r.quema + dt * 0.8); for (const m of r.rem ? [r.m, r.rem] : [r.m]) this._pon(m, r.x + sin(b) * tiembla, r.y - alto * 1.08 * s * s, r.z + cos(b * 1.3) * tiembla, { giro: r.giro, tx: r.tx * s, tz: r.tz * s, corte: r.obra < 1 ? 0.1 + r.obra * (r.m.alto + 0.2) : ENTERO, quema: r.quema, torre: r.torre, marcha: r.marcha, color: r.color, semilla: r.semilla, guia: r.guia }); if (r.tipo === CENTRO && r.obra >= 1) this._luce(r, r.y - 12 * s * s, r.tx * 2.5 * s, r.tz * 2.5 * s);
    }
  }
  _deja(r) {
    const [k, e] = ESCOMBRO[r.lado], q = r.tipo === HUERTA; if (this.escombros.length >= MAX_ESCOMBROS) this.escombros.shift();
    this.escombros.push({ m: q ? r.m : this.modelos.m[k], x: r.x, z: r.z, y: q ? r.y : (r.y + r.suelo) / 2, r: r.lado * CELDA / 2, esc: q ? 1 : e * (r.obra < 1 ? 0.7 : 1), giro: q ? 0 : Math.floor(r.semilla * 4) * PI / 2, t: 0, dura: QUEDAN(r.lado) * (r.obra < 1 ? 0.4 : 1), color: r.color, quema: q ? r.quema : 0.35, corte: q ? r.m.alto + 0.2 : ENTERO, arde: q, sx: r.sx, sz: r.sz, semilla: r.semilla });
  }
  _restos(dt) {
    for (let i = this.escombros.length - 1; i >= 0; i--) { const s = this.escombros[i]; s.t += dt; if (s.t >= s.dura) { this.escombros.splice(i, 1); continue; } if (s.arde) { const a = min(1, dt / max(dt, ARDE - s.t + dt)); s.quema += (1 - s.quema) * a; s.corte += (0.55 - s.corte) * a; } const f = s.arde ? 1 : min(1, s.t / 0.55), b = sujeta((s.dura - s.t) / min(SE_HUNDEN, s.dura), 0, 1); this._pon(s.m, s.x, s.y - (1 - b) * 3.2, s.z, { giro: s.giro, esc: s.esc, ey: 0.15 + 0.85 * f * (2 - f), tx: -Math.atan(s.sz), tz: Math.atan(s.sx), corte: s.corte, quema: s.quema, color: s.color, semilla: s.semilla }); }
  }

  /** Los muros rotos y las hileras de piedras que ya estaban (`mapa.cobijo.muros`). Donde construyeron encima, no van. */
  _muros() {
    const P = this.P, H = this.mapa.alto, n = P.nav; for (const q of this.mapa.cobijo?.muros ?? []) {
      const s = sin(q.giro), c = cos(q.giro), d = q.largo * 0.4, { x, z } = q; if ([-1, 0, 1].some((k) => P.ocupa?.[n.celdaDe(x + c * d * k, z - s * d * k)] >= 0)) continue;
      this._pon(this.modelos.m[q.tipo ? 'piedras' : 'muro'], x, H(x, z) - 0.05, z, { giro: q.giro, tx: -Math.atan((H(x + s, z + c) - H(x - s, z - c)) / 2), tz: Math.atan((H(x + c * d, z - s * d) - H(x - c * d, z + s * d)) / (2 * d)), color: this.color[2], semilla: azar(x) });
    }
  }

  /* ---------- el que se está por poner ---------- */
  /** null, o { tipo, bando, x, z, no, mira }: transparente en su lugar, con cada celda en verde o en rojo. De la barricada, { tipo, bando, L }: los tramos de `planea`; los que no van, los marca marcas.js. `no`: lo que dijo P.cabe(). */
  fantasma(q) {
    if (!q) { this.fan = null; this.gris?.fantasma(null); if (this.fMalla) this.fMalla.visible = this.fCeldas.visible = false; return; } this._prepara(); if (q.L && q.tipo !== 'barricada') { const t = TIPOS.indexOf(q.tipo), c = this._modelo(t, q.bando); this.fan = c ? { L: q.L.filter((t) => !t.no), bando: q.bando, tipo: t } : null; this.fCeldas.visible = false; if (c) return this._fantasma(); this.fMalla.visible = false; return this.gris?.fantasma(null); } if (q.L) { this.fan = { L: q.L.filter((t) => !t.no), bando: q.bando, tipo: VALLA }; this.fCeldas.visible = false; return this._fantasma(); } const tipo = typeof q.tipo === 'number' ? TIPOS[q.tipo] : q.tipo, p = this.P.ajusta?.(tipo, q.x, q.z) ?? q;
    this.fan = { tipo: TIPOS.indexOf(tipo), lado: LADO[tipo], bando: q.bando ?? 0, x: p.x, z: p.z, no: q.no ?? '', mira: q.mira }; this.fan.giro = F.muelle?.[this.fan.tipo] ? this._alMar(this.fan) : 0; this._celdas(); this._fantasma(); this.gris?.fantasma({ ...this.fan, tipo });
  }
  _prepara() {
    if (this.fMalla) return; const u = { uT: this.uT, uInst: { value: null } }, { mat, tinte } = materialesEdi(this.modelos, u, { fantasma: true }); this.fTinte = tinte; this.fMalla = new Tramos(this.malla.geometry, mat, null, 16); this.fMalla.name = 'edificio-fantasma'; this.fMalla.renderOrder = 6; this.fMalla.receiveShadow = false; u.uInst.value = this.fMalla.datos;
    const n = 36 * 4, g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < 36; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => [-1, -1, -1, 1, 1, 1, 1, -1][i % 8]), 2)); g.setIndex(I);
    this.fCeldas = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: CELDAS_V, fragmentShader: CELDAS_F, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); this.fCeldas.frustumCulled = false; this.fCeldas.renderOrder = 7; this.fCeldas.name = 'edificio-celdas'; this.fCeldas.matrixAutoUpdate = false; this.grupo.add(this.fCeldas, this.fMalla);
  }
  /** Si se puede decir cuál celda es la que molesta, esa va en rojo y las demás en verde; si no, todas en rojo. */
  _celdas() {
    const f = this.fan, P = this.P, M = this.mapa, n = f.lado, x0 = f.x - n * CELDA / 2, z0 = f.z - n * CELDA / 2, g = this.fCeldas.geometry, V = g.attributes.position.array, C = g.attributes.aC.array, mal = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * CELDA, z = z0 + (j + 0.5) * CELDA; let q = false; if (f.no) { const k = Math.floor((z + M.medio) / CELDA) * M.n + Math.floor((x + M.medio) / CELDA); q = (P.ocupa?.[k] ?? -1) >= 0 || (M.paso?.[k] ?? 0) !== 0; if (!q && f.no === 'campo') q = (P.campos ?? []).some((c) => c.q > 0 && hypot(c.x - x, c.z - z) < c.r + CELDA * 0.6); } mal.push(q); }
    const alguna = mal.includes(true); let v = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const m = mal[j * n + i], c = f.no && (m || !alguna) ? ROJO : VERDE, a = m ? 1.6 : 0.85; for (const [p, q] of [[0, 0], [0, 1], [1, 1], [1, 0]]) { const x = x0 + (i + p) * CELDA, z = z0 + (j + q) * CELDA; V[v * 3] = x; V[v * 3 + 1] = M.alto(x, z) + 0.06; V[v * 3 + 2] = z; C[v * 4] = c.r; C[v * 4 + 1] = c.g; C[v * 4 + 2] = c.b; C[v * 4 + 3] = a; v++; } }
    g.setDrawRange(0, n * n * 6); g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; this.fCeldas.visible = true;
  }
  _fantasma() {
    const f = this.fan, m = this._modelo(f.tipo, f.bando), M = this.fMalla; if (!m) { M.visible = false; return; }
    if (f.L) {
      M.vacia(); const c = this.color[f.bando]; for (const t of f.L) { const g = t.giro ?? 0, r = { tipo: f.tipo, x: t.x, z: t.z, giro: g }, o = M.suma(m, true, true, false); if (o < 0) break; this._apoya(r); this._mano.setFromEuler(this._eul.set(-Math.atan(r.sz), g, Math.atan(r.sx), 'YXZ')); this._m.compose(this._v.set(r.x, r.y, r.z), this._mano, this._s.set(1, 1, 1)); this._m.toArray(M._matricesTexture.image.data, o); M.datos.image.data.set([ENTERO, 0, 0, 0, c.r, c.g, c.b, 0, 0, 0, 0, m.fila, ...SOLO], o); }
      this.fTinte.set(VERDE.r, VERDE.g, VERDE.b, 0.7 + 0.08 * sin(this.t * 4)); return M.sube();
    } this._apoya(f); M.vacia(); this._mano.setFromEuler(this._eul.set(-Math.atan(f.sz), f.giro, Math.atan(f.sx), 'YXZ')); this._m.compose(this._v.set(f.x, f.y, f.z), this._mano, this._s.set(1, 1, 1)); const c = this.color[f.bando], t = f.no ? ROJO : VERDE, rem = this._remate(f.tipo, f.bando);
    for (const q of rem ? [m, rem] : [m]) { const o = M.suma(q, true, true, false); this._m.toArray(M._matricesTexture.image.data, o); M.datos.image.data.set([ENTERO, 0, (f.mira ?? (f.x < 0 ? PI / 2 : -PI / 2)) - f.giro, 0, c.r, c.g, c.b, 0, 0, 0, 0, q.fila, ...SOLO], o); } this.fTinte.set(t.r, t.g, t.b, 0.66 + 0.08 * sin(this.t * 4)); M.sube();
  }

  suelta() { this.grupo.removeFromParent(); this.mat.dispose(); this.som.dispose(); this.malla.dispose(); if (this.fMalla) { this.fMalla.material.dispose(); this.fMalla.dispose(); this.fCeldas.geometry.dispose(); this.fCeldas.material.dispose(); } this.de.clear(); }
}
