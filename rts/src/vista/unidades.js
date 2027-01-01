import * as THREE from 'three';
import { TIPOS as TODOS, F as FT, LADO } from '../nucleo/datos.js';
import { FACCIONES } from '../facciones/index.js';
import { COLORES, RELOJ, TIPOS, materiales } from './modelos.js';
import { alAgua } from './fx/salpica.js';
import { prestado } from './suyas.js';
import { seLoVe } from '../nucleo/escondite.js';
import { Gris } from './propio/gris.js';
import { Barcos } from './barcos.js';

/**
 * Dibuja la tropa y los obreros. Lee los arreglos de la partida y no los toca. Los edificios también son unidades del núcleo, pero los dibuja
 * edificios.js: acá se saltean, y si alguien pregunta por la boca o el alto de uno se le pregunta a él (`{ edificios }` al crear, o la propiedad después).
 *
 * Por tipo y bando hay dos InstancedMesh, cerca y lejos. La de lejos lleva además, al final de su lista, a las que se ven de cerca y a las que
 * están fuera de cuadro pero tiran sombra adentro: en la pasada de sombra se dibujan todas y en la de color sólo las primeras. Así la
 * sombra sale siempre de la malla liviana y no gasta ni un dibujo de más.
 *
 * Los tiros y las muertes se notan solos (el arma que se recarga, el que deja de estar vivo); `evento(e)` es optativo y mejora la caída.
 */
export const ESCALA_INFANTERIA = 1.6;
const VUELO = 13;                                         // altura de las aéreas sobre el suelo (m)
const CERCA = 30, HISTERESIS = 0.86, TOPE_CERCA = 420e3;  // píxeles por metro para la malla de cerca, y triángulos que se le permiten
const QUEDA = { infanteria: 16, vehiculo: 26, aerea: 26 }, SE_HUNDE = 3, MAX_RESTOS = 260, AL_FONDO = 2.8;   // AL_FONDO: segundos que tarda en hundirse el que cayó a flote
/** En calidad baja los caídos se van antes: 200 contra 200 deja el campo lleno y cada uno se dibuja como si estuviera vivo. */
/** El que se va con el arma baja (`baja`) va igual de rápido que siempre pero caminando: el paso se estira esto, que si no parece una película apurada. */
const AL_PASO = 0.72;
const POCO = { infanteria: 7, max: 120 };
/** Lo que tarda en caerse el que se queda sin luz (`apaga`), y en volver a estar de pie, en segundos; y a cuánto del suelo baja la que vuela: anda sola, casi sin motor, y sigue siendo cosa del aire. */
const SE_APAGA = 0.55, SE_PRENDE = 2, AL_RAS = 4;
/** Con qué clip anda el obrero cargado, por `P.cargaDe`: el bulto y la herramienta son huesos del modelo y aparecen con cada clip. */
const CARGA = ['carga_c', 'carga_h', 'carga_l'], OBR = TIPOS.indexOf('obr'), AT = TIPOS.indexOf('at'), AER = TODOS.indexOf('aer');
/** Cuánto se echa atrás el Antiaéreo para que el tubo mire al cielo (rad): apuntando, quieto y caminando. */
const AL_CIELO = [0.72, 0.5, 0.22];
/** De éstos se vuela por el aire; de los demás se cae en el lugar. */
const FUERTE = new Set(['at', 'aer', 'anti', 'tan', 'art', 'nav', 'bes', 'centro', 'canon', 'pueblo']);
const { PI, sin, cos, tan, abs, min, max, hypot, atan2, floor, exp } = Math;
const sujeta = (v, a, b) => min(b, max(a, v)), vuelta = (a) => a - 2 * PI * Math.round(a / (2 * PI)), azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
const arrima = (a, b, k, dt) => b + (a - b) * exp(-k * dt);

/** Una clase de unidad de un bando: sus dos mallas y los datos por instancia. */
class Lote {
  constructor(m, T, color, motor) {
    this.m = m; this.inf = m.clase === 'infanteria'; this.esc = this.inf ? ESCALA_INFANTERIA : 1;
    const { mat, som, u } = materiales(m, T, color); this.mat = mat; this.som = som; this.u = u; this.cap = 0; this.grupo = new THREE.Group();
    this.mallas = m.geos.map((g, k) => {
      const geo = new THREE.BufferGeometry(); for (const a in g.attributes) geo.setAttribute(a, g.attributes[a]); geo.setIndex(g.index); geo.boundingSphere = g.boundingSphere; geo.boundingBox = g.boundingBox;
      const M = new THREE.InstancedMesh(geo, mat, 1); M.count = 0; M.frustumCulled = false; M.receiveShadow = true; M.castShadow = k === 1; M.name = 'unidades-' + m.nombre + (k ? '-lejos' : '-cerca'); M.matrixAutoUpdate = false;
      if (k === 1) { M.customDepthMaterial = som;         // la sombra sale de una malla todavía más liviana, que va en el mismo índice después de la otra. En baja la infantería no la tira: le alcanza la mancha del suelo
        const [n, s] = m.sombra; geo.setDrawRange(0, n);
        M.onBeforeShadow = () => { M.count = this.inf && motor.nivel === 'baja' ? 0 : this.nSombra; geo.setDrawRange(n, s); }; M.onAfterShadow = () => { M.count = this.nLejos; geo.setDrawRange(0, n); };
      }
      this.grupo.add(M); return M;
    });
    this.crece(64); this.n = [0, 0, 0]; this.nLejos = this.nSombra = 0;
  }
  /** Lugar para `n` instancias por malla. */
  crece(n) {
    if (n <= this.cap) return; n = Math.ceil(n / 64) * 64; this.cap = n;
    this.mallas.forEach((M) => {
      M.instanceMatrix.array.length && M.dispose();
      const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
      M.instanceMatrix = at(16); for (const a of this.inf ? ['iA', 'iB'] : ['iA', 'iB', 'iC']) M.geometry.setAttribute(a, at(4));
    });
    // borrador: tres listas (lejos, cerca, sólo sombra)
    const an = this.inf ? 24 : 28, viejo = this.lista; this.an = an; this.lista = [0, 1, 2].map((k) => { const a = new Float32Array(n * an); if (viejo) a.set(viejo[k]); return a; });
  }
  vacia() { this.n[0] = this.n[1] = this.n[2] = 0; }
  /** Lugar para una instancia más en la lista `k`; devuelve el arreglo y deja en `this.o` desde dónde escribir. */
  suma(k) { if (this.n[0] + this.n[1] + this.n[2] + 1 > this.cap) this.crece(this.cap * 2); this.o = this.n[k]++ * this.an; return this.lista[k]; }
  sube() {
    const [a, b, c] = this.n, [L, C] = [this.mallas[1], this.mallas[0]]; this.nLejos = a; this.nSombra = a + b + c;
    this._copia(L, [[this.lista[0], a], [this.lista[1], b], [this.lista[2], c]]); this._copia(C, [[this.lista[1], b]]);
    L.count = a; C.count = b; C.visible = b > 0; L.visible = this.nSombra > 0;
  }
  _copia(M, partes) {
    const A = [M.instanceMatrix, M.geometry.attributes.iA, M.geometry.attributes.iB, M.geometry.attributes.iC], an = this.an; let i = 0;
    for (const [D, n] of partes) for (let j = 0; j < n; j++, i++) {
      const o = j * an; for (let k = 0; k < 16; k++) A[0].array[i * 16 + k] = D[o + k];
      for (let q = 1; q < 4 && A[q]; q++) for (let k = 0; k < 4; k++) A[q].array[i * 4 + k] = D[o + 12 + q * 4 + k];
    }
    if (!i) return; for (const a of A) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, i * a.itemSize); a.needsUpdate = true; }
  }
  suelta() { this.grupo.removeFromParent(); this.mat.dispose(); this.som.dispose(); for (const M of this.mallas) { M.dispose(); M.geometry.dispose(); } }
}

/** La penumbra que cada una deja en el suelo justo debajo: sin eso parecen flotar. Un dibujo para todas, apoyado en la pendiente. */
const MANCHA_V = /* glsl */`
attribute vec3 aP; attribute vec4 aF; attribute vec3 aS; varying vec2 vQ; varying float vA;
void main() {
  vQ = position.xy; vA = aS.z; vec2 q = position.xy * aF.zw, o = vec2(-aF.y, aF.x) * q.x + aF.xy * q.y;
  vec4 mv = viewMatrix * vec4(aP + vec3(o.x, aS.x * q.y - aS.y * q.x + .05, o.y), 1.); mv.xyz *= 1. - min(.3, .22 / length(mv.xyz)); gl_Position = projectionMatrix * mv;
}`, MANCHA_F = /* glsl */`
varying vec2 vQ; varying float vA;
void main() { vec2 q = abs(vQ); float d = length(max(q - .42, 0.)) / .58; gl_FragColor = vec4(.012, .012, .004, vA * (1. - smoothstep(0., 1., d))); }`;
class Manchas {
  constructor(escena, max) {
    const g = new THREE.InstancedBufferGeometry(), b = (this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 10), 10).setUsage(THREE.DynamicDrawUsage)); this.v = b.array; this.max = max; this.n = 0;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); let o = 0; for (const [n, k] of [['aP', 3], ['aF', 4], ['aS', 3]]) { g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, k, o)); o += k; }
    const m = (this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: MANCHA_V, fragmentShader: MANCHA_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))); m.frustumCulled = false; m.renderOrder = 1; m.name = 'unidades-manchas'; m.matrixAutoUpdate = false; escena.add(m);
  }
  pon(x, y, z, giro, ancho, largo, sube, ladea, a) { if (this.n >= this.max) return; const v = this.v; let o = this.n++ * 10; v[o++] = x; v[o++] = y; v[o++] = z; v[o++] = sin(giro); v[o++] = cos(giro); v[o++] = ancho; v[o++] = largo; v[o++] = sube; v[o++] = ladea; v[o] = a; }
  sube() { this.m.geometry.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) { this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 10); this.b.needsUpdate = true; } this.n = 0; }
  suelta() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); }
}

export class Unidades {
  constructor(motor, modelos, P, mapa, { edificios = null } = {}) {
    this.motor = motor; this.modelos = modelos; this.P = P; this.mapa = mapa; this.edificios = edificios; this.t = 0;
    // lo que flota (barcos, gomones, pontones y lo que se junta en el mar) lo dibuja `barcos`, adentro del dibujo de los edificios. Las cajas grises quedan sólo por si lo del agua no llega a bajar: con modelos no sale ninguna
    this.barcos = mapa.agua && edificios ? new Barcos({ P, mapa, edificios, unidades: this }) : null;
    this.cajas = mapa.agua && !P.conLey && edificios && P.bandos?.length === 2 && P.bandos.every((b) => b?.fac) ? new Gris({ motor, P, mapa, unidades: this, edificios }) : null;
    this.grupo = new THREE.Group(); this.grupo.name = 'unidades'; motor.escena.add(this.grupo);
    this.lotes = [[], []]; const fac = [0, 1].map((b) => P.bandos?.[b]?.fac ?? modelos.facs[b] ?? modelos.facs[0]);
    for (const b of [0, 1]) for (const [i, t] of TIPOS.entries()) {
      const m = modelos.m[fac[b] + '_' + t]; if (!m) continue;
      // si pelean dos de la misma facción, el rival va con otro color
      const l = new Lote(m, modelos.tex[m.tex], b && fac[0] === fac[1] ? 0xffd23c : COLORES[fac[b]] ?? 0xffffff, motor); this.lotes[b][i] = l; this.grupo.add(l.grupo);
    }
    // las que sólo tiene esa facción: con su modelo, si ya llegó (`propio.unidades`); si no, con el del Explorador o el Fusilero de ella (suyas.js), sin un dibujo de más. La que pinta su vista con piezas de edificio (`propio.modelos`) acá no va
    this.con = [0, 1].map((b) => TODOS.map((k, t) => {
      if (t === AER) return AT; if (!P.conLey || !P.ley?.[b]?.suyas?.[k] || FT.edif[t]) return t; const p = FACCIONES[fac[b]]?.propio, m = modelos.m[fac[b] + '_' + k]; if (!m) return p?.modelos?.includes(k) ? t : prestado(k);
      const l = new Lote(m, modelos.tex[m.tex], b && fac[0] === fac[1] ? 0xffd23c : COLORES[fac[b]] ?? 0xffffff, motor); this.lotes[b][t] = l; this.grupo.add(l.grupo); return t;
    }));
    const N = P.vivo.length, F = (k = 1) => new Float32Array(N * k);
    this.N = N; this.esta = new Uint8Array(N); this.lote = new Array(N).fill(null); this.x = F(); this.y = F(); this.z = F(); this.g = F(); this.ip = F(); this.ir = F(); this.tg = F(); this.alza = F();
    this.fase = F(); this.clip = new Array(N).fill(null); this.tc = F(); this.f0 = F(); this.f1 = F(); this.mez = F(); this.fv = F(); this.tm = F(); this.dm = F(); this.tor = F();
    this.tiro = F().fill(99); this.quieta = F(); this.nt = new Uint16Array(N); this.pide = new Uint8Array(N); this.ret = F(); this.v = F(); this.sp = F(); this.sr = F(); this.vp = F(); this.vr = F(); this.dt0 = F(); this.ritmo = F(); this.ultGolpe = F();
    this.golpe = F(); this.cielo = F(); this.hp = F(); this.cd = F(); this.cerca = new Uint8Array(N); this.mata = new Array(N).fill(null);
    /** Los que se van con el arma baja: 1 si ahora anda así, y cuánto la bajó ya, de 0 a 1. Lo pone la vista de su facción (vista/propio) en cada cuadro: caminan derechos, no apuntan, y el blindado deja el caño al frente y abajo. */
    this.baja = new Uint8Array(N); this.bajo = F();
    /** Los que se quedaron sin luz: 1 si ahora duerme. También lo pone la vista de su facción, en cada cuadro. `llave` es por dónde va: 0 anda, 1 duerme, y de 1 a 2 se levanta. */
    this.apaga = new Uint8Array(N); this.llave = F();
    /** Los que se ven y no están en el campo, por bando: el que baja en paracaídas, el que ya se fue y todavía va caminando. [{ t, x, y, z, g, ip, ir, paso }]: el tipo, dónde tiene los pies, para dónde mira, cuánto se inclina y los metros que lleva andados, si anda. Los pone la vista de su facción (vista/propio) en cada cuadro; no llevan barra ni se tocan. */
    this.sueltas = [[], []];
    this.restos = []; this.umbral = CERCA; this.medida = { cerca: 0, lejos: 0, sombra: 0, triangulos: 0, restos: 0 };
    this.manchas = new Manchas(this.grupo, N);
    this._f = new THREE.Frustum(); this._m = new THREE.Matrix4(); this._pl = new Float32Array(24); this._mat = new Float32Array(16);
  }

  /** Avisos del núcleo: 'tiro', 'muere' y 'golpea'. No hace falta mandarlos, pero con ellos la caída sabe de dónde vino el golpe y la pala entra cuando saltan las chispas. */
  evento(e) {
    if (e.q === 'tiro') { if (e.de >= 0 && this.tiro[e.de] > 0.15) this.pide[e.de] = 1; }
    else if (e.q === 'golpea') this._acorde(e.id);
    else if (e.q === 'muere') {
      if (FT.edif[typeof e.tipo === 'number' ? e.tipo : TODOS.indexOf(e.tipo)]) return; if (e.propio) { this.esta[e.id] = 0; return; }   // la sacó su dueño: se va sin caerse
      const P = this.P, d = e.por >= 0 ? { x: P.x[e.por], z: P.z[e.por], fuerte: FUERTE.has(TODOS[P.tipo[e.por]]) } : { fuerte: azar(e.id) < 0.3 };
      if (this.esta[e.id]) this.mata[e.id] = d; else { const r = this.restos.findLast?.((q) => q.id === e.id); if (r && r.t < 0.12) this._cae(r, d); }
    }
  }

  actualiza(alfa, dt) {
    this.cajas?.actualiza(alfa); const P = this.P, N = P.tope ?? this.N; dt = min(dt, 0.1); this.t += dt; RELOJ.value = this.t;
    for (const e of P.eventos ?? []) if (e.q === 'muere' && this.esta[e.id] && !this.mata[e.id]) this.evento(e);
    this._mira(); for (const L of this.lotes) for (const l of L) l?.vacia();
    for (let i = 0; i < max(N, this.ultimo ?? 0); i++) {
      if (!P.vivo[i]) { if (this.esta[i]) this._muere(i); continue; }
      if (P.escondidos && !seLoVe(P, this.edificios?.yo ?? 0, i)) { this.esta[i] = 0; continue; }       // escondida, y el que mira no la ve
      const l = this._lote(i); if (!l) { if (this.esta[i]) this._muere(i); continue; }     // un edificio, o un número que pasó de una unidad a un edificio
      if ((P.tipo[i] === OBR && P.oficio?.[i] === 3) || (P.oficio?.[i] === 5 && !P.encima?.[i])) { this.esta[i] = 0; continue; }     // adentro del Centro, o adentro de algo (el que va arriba, a la vista, se dibuja): se va sin caerse, y al salir aparece de nuevo
      // el número se puede reusar: si de golpe es otra, la anterior cayó
      if (this.esta[i] && (this.lote[i] !== l || abs(P.px[i] - this.x[i]) + abs(P.pz[i] - this.z[i]) > 14)) this._muere(i);
      if (!this.esta[i]) this._nace(i, l);
      this._una(i, l, alfa, dt);
    }
    this.ultimo = N; this._restos(dt); this._sueltas(); this.manchas.sube();
    let c = 0, f = 0, s = 0, tri = 0, tc = 0;
    for (const L of this.lotes) for (const l of L) { if (!l) continue; l.sube(); const [a, b, d] = l.n, T = l.m.niveles; c += b; f += a; s += d; tc += b * T[0].t; tri += b * T[0].t + a * T[1].t + (a + b + d) * l.m.sombra[1] / 3; }
    // si hay demasiadas de cerca, se corre el límite; cuando afloja, vuelve
    this.umbral = tc > TOPE_CERCA ? this.umbral * 1.06 : max(CERCA, this.umbral * 0.995);
    const M = this.medida; M.cerca = c; M.lejos = f; M.sombra = s; M.triangulos = tri; M.restos = this.restos.length;
  }

  /* ------------------------------------------------------------------ una unidad */
  /** Con qué se dibuja: el Antiaéreo es el Antitanque con el tubo para arriba, así al cambiar no se cae ni se rehace nada; y la de una sola facción que no tiene modelo, otra de ella. */
  _lote(i) { const P = this.P, b = P.bando[i]; return this.lotes[b]?.[this.con[b][P.tipo[i]]]; }
  /** A qué altura tiene los pies el que va subido arriba de una máquina: sobre el lomo, que es a ojo tres cuartos de lo que mide. */
  _lomo(i) { const m = this.P.tarea[i]; return m >= 0 && this.P.vivo[m] ? this.altura(m) + this.alto(m) * 0.72 : this.mapa.alto(this.x[i], this.z[i]); }
  _nace(i, l) {
    const P = this.P; this.esta[i] = 1; this.lote[i] = l; this.x[i] = P.x[i]; this.z[i] = P.z[i]; this.g[i] = P.giro[i]; this.v[i] = 0;
    this.y[i] = this.mapa.alto(P.x[i], P.z[i]) + (l.m.clase === 'aerea' ? VUELO : 0); this.ip[i] = this.ir[i] = this.tg[i] = this.alza[i] = 0;
    this.fase[i] = azar(i) * 4; this.clip[i] = null; this.mez[i] = this.tm[i] = this.tor[i] = this.golpe[i] = this.cielo[i] = this.ret[i] = this.quieta[i] = 0; this.tiro[i] = 99; this.nt[i] = 0; this.pide[i] = 0; this.cerca[i] = 0; this.mata[i] = null;
    this.sp[i] = this.sr[i] = this.vp[i] = this.vr[i] = this.dt0[i] = this.ultGolpe[i] = this.baja[i] = this.bajo[i] = 0; this.llave[i] = this.apaga[i]; this.ritmo[i] = 1; this.hp[i] = P.hp[i]; this.cd[i] = P.cd[i]; if (!l.inf) this._apoya(i, l, 1e3);
  }

  /** Un paso de la llave: se cae rápido, se levanta despacio, y si cambia de idea a mitad de camino sigue desde donde estaba. */
  _gira(i, dt) { let c = this.llave[i]; if (this.apaga[i]) c = min(1, (c > 1 ? 2 - c : c) + dt / SE_APAGA); else if (c) { c = (c < 1 ? 2 - c : c) + dt / SE_PRENDE; if (c >= 2) c = 0; } this.llave[i] = c; }

  _una(i, l, alfa, dt) {
    if (this.apaga[i] || this.llave[i]) this._gira(i, dt);
    const P = this.P, x = P.px[i] + (P.x[i] - P.px[i]) * alfa, z = P.pz[i] + (P.z[i] - P.pz[i]) * alfa, giro = P.pgiro[i] + vuelta(P.giro[i] - P.pgiro[i]) * alfa, torre = P.ptorre[i] + vuelta(P.torre[i] - P.ptorre[i]) * alfa;
    const dx = x - this.x[i], dz = z - this.z[i]; this.x[i] = x; this.z[i] = z;
    this.tiro[i] += dt; const hubo = P.cd[i] > this.cd[i] + 0.04 && this.tiro[i] > 0.12; this.cd[i] = P.cd[i];
    const tira = hubo || (this.pide[i] && this.tiro[i] > 0.12); this.pide[i] = 0; if (tira) { this.tiro[i] = 0; this.nt[i]++; }
    const dano = this.hp[i] - P.hp[i]; if (dano > 0.5) this.golpe[i] = l.inf ? 0.8 : max(this.golpe[i], min(0.34, 0.05 + (dano / P.hpMax[i]) * 1.6)); this.hp[i] = P.hp[i]; this.golpe[i] = max(0, this.golpe[i] - dt * 7);
    if (P.tipo[i] === OBR) this._obrero(i, l, giro, dx, dz, dt); else if (l.inf) this._infante(i, l, giro, torre, dx, dz, tira, dt); else this._vehiculo(i, l, giro, torre, dx, dz, tira, dt);
    // a flote: los pies en el gomón o las ruedas en el pontón, meciéndose con él, y sin penumbra en el suelo
    const mo = this.barcos?.moja[i] ?? 0, y = mo > 0 ? this.y[i] + (this.barcos.pies(i) + this.barcos.mece(i)[0]) * mo : this.y[i];
    const k = this._donde(i, x, y, z, l); if (k < 0) return; if (k < 2 && mo < 0.95 && !P.encima?.[i]) this._mancha(l, x, y, z, this.g[i], this.ip[i], this.ir[i], 1 - mo);
    const D = l.suma(k), o = l.o; this._matriz(D, o, x, y, z, this.g[i], this.ip[i], this.ir[i], l.esc);
    if (l.inf) { D[o + 16] = this.f0[i]; D[o + 17] = this.f1[i]; D[o + 18] = this.mez[i]; D[o + 19] = this.tor[i]; D[o + 20] = this.cielo[i]; D[o + 21] = 0; }
    else { D[o + 16] = this.f0[i]; D[o + 17] = this.tg[i]; D[o + 18] = this.alza[i] + l.m.alza; D[o + 19] = this.ret[i]; D[o + 20] = this.sp[i]; D[o + 21] = this.sr[i]; D[o + 24] = D[o + 25] = D[o + 26] = D[o + 27] = 0; }
    D[o + 22] = -this.llave[i]; D[o + 23] = this.golpe[i];
  }

  _infante(i, l, giro, torre, dx, dz, tira, dt) {
    const P = this.P, C = l.m.clips, sube = P.encima?.[i], paso = sube ? 0 : hypot(dx, dz), v = (this.v[i] = arrima(this.v[i], dt > 0 ? min(paso / dt, 14) : 0, 14, dt)), anda = v > (this.quieta[i] > 0 ? 0.9 : 0.45), baja = this.baja[i], pelea = !baja && !this.llave[i] && (P.estado[i] === 2 || this.tiro[i] < 2.2);
    this.quieta[i] = anda ? 0 : this.quieta[i] + dt; this.y[i] = sube ? this._lomo(i) : this.mapa.alto(this.x[i], this.z[i]);
    this.fase[i] += paso * (baja ? AL_PASO : dx * sin(giro) + dz * cos(giro) < -paso * 0.4 ? -1 : 1);
    // el cuerpo mira para donde camina; parado y peleando, para donde apunta
    const meta = anda || !pelea ? giro : torre; this.g[i] += vuelta(meta - this.g[i]) * (1 - exp(-(anda ? 16 : 9) * dt));
    this.tor[i] = arrima(this.tor[i], pelea ? sujeta(vuelta(torre - this.g[i]), -1.25, 1.25) : 0, 12, dt);
    // en tierra se agachan casi la mitad, después de un momento quietos
    const abajo = azar(i * 3 + 1) < 0.45 && this.quieta[i] > 0.5 + azar(i) * 0.8, C1 = C[abajo ? 'tirarod' : 'tira'];
    this.cielo[i] = arrima(this.cielo[i], P.tipo[i] !== AER || baja ? 0 : AL_CIELO[anda ? 2 : pelea ? 0 : 1], 6, dt);
    let n; if (anda) n = pelea ? 'avanza' : baja || v / l.esc < 1.7 ? 'camina' : 'corre'; else if (pelea) n = this.tiro[i] < (C1.n - 1) / C1.fps ? (abajo ? 'tirarod' : 'tira') : abajo ? 'rodilla' : 'apunta'; else n = 'quieto';
    this._pose(i, l, n, tira, anda, dt);
  }
  /** Pone el cuadro que toca del clip `n` y funde con la pose anterior al cambiar. */
  _pose(i, l, n, tira, anda, dt) {
    const C = l.m.clips;
    // el disparo no espera a que termine la pose anterior
    if (this.clip[i] !== n || (tira && !C[n].ciclo)) { this.fv[i] = this.mez[i] < 0.5 ? this.f0[i] : this.f1[i]; this.tm[i] = this.dm[i] = this.clip[i] === null ? 0 : n.startsWith('tira') ? 0.06 : anda ? 0.14 : 0.22; this.clip[i] = n; this.tc[i] = C[n].ciclo ? azar(i * 7 + 2) * 6 : this.tiro[i]; }
    if (!this.llave[i]) this.tc[i] += dt * this.ritmo[i]; const c = C[n]; let f;
    if (c.avance) { f = (this.fase[i] / (c.avance * l.esc)) * c.n; f = ((f % c.n) + c.n) % c.n; } else if (c.ciclo) f = (this.tc[i] * c.fps) % c.n; else f = min(this.tiro[i] * c.fps, c.n - 1);
    if ((this.tm[i] = max(0, this.tm[i] - dt)) > 0) { this.f0[i] = this.fv[i]; this.f1[i] = c.i + (Math.round(f) % c.n); this.mez[i] = 1 - this.tm[i] / this.dm[i]; }
    else { const a = floor(f), b = c.ciclo ? (a + 1) % c.n : min(a + 1, c.n - 1); this.f0[i] = c.i + a; this.f1[i] = c.i + b; this.mez[i] = f - a; }
  }

  /** El obrero: va corriendo vacío, vuelve cargado, junta o martilla. Trabajando mira a lo que trabaja, aunque el núcleo lo haya dejado de costado. */
  _obrero(i, l, giro, dx, dz, dt) {
    const P = this.P, C = l.m.clips, sube = P.encima?.[i], paso = sube ? 0 : hypot(dx, dz), v = (this.v[i] = arrima(this.v[i], dt > 0 ? min(paso / dt, 14) : 0, 14, dt)), anda = v > (this.quieta[i] > 0 ? 0.9 : 0.45), baja = this.baja[i], oficio = P.oficio?.[i] ?? 0, lleva = (P.carga?.[i] ?? 0) > 0.5 ? CARGA[P.cargaDe?.[i] ?? 0] : null;
    this.quieta[i] = anda ? 0 : this.quieta[i] + dt; this.y[i] = sube ? this._lomo(i) : this.mapa.alto(this.x[i], this.z[i]); this.fase[i] += baja ? paso * AL_PASO : paso; this.tor[i] = 0; let n = lleva ?? 'quieto', meta = giro;
    if (anda) n = lleva ?? (baja || v / l.esc < 2.7 ? 'camina' : 'corre'); else if (this.llave[i]) ;       // sin luz, ni junta ni martilla
    else if (sube) { n = 'martilla'; const m = P.tarea[i]; meta = atan2(this.x[m] - this.x[i], this.z[m] - this.z[i]); }            // arriba de una máquina: le pega a la tapa, mirando para adentro
    else if (oficio === 1 && P.fase[i] === 1) { n = 'trabaja'; const c = P.campos?.[P.campoDe_[i]]; if (c && abs(c.x - this.x[i]) + abs(c.z - this.z[i]) > 1) meta = atan2(c.x - this.x[i], c.z - this.z[i]); }
    else if (oficio === 2 && P.tarea[i] >= 0) {
      const o = P.tarea[i], m = (LADO[TODOS[P.tipo[o]]] ?? 3) * 1.5, ox = P.x[o] - this.x[i], oz = P.z[o] - this.z[i], ex = max(0, abs(ox) - m) * Math.sign(ox), ez = max(0, abs(oz) - m) * Math.sign(oz);
      if (abs(ex) + abs(ez) < 5) { n = 'martilla'; meta = ex || ez ? atan2(ex, ez) : atan2(ox, oz); }                // de cara a la pared más cercana
    }
    if (!C[n]) n = anda ? 'camina' : 'quieto'; if (n !== 'trabaja' && n !== 'martilla') this.ritmo[i] = 1;
    this.g[i] += vuelta(meta - this.g[i]) * (1 - exp(-(anda ? 16 : 9) * dt)); this._pose(i, l, n, false, anda, dt);
  }
  /** Cayó un palazo o un martillazo: el gesto se acomoda para pegar justo ahí, y de paso toma el compás del núcleo. */
  _acorde(i) {
    const c = this.esta[i] && this.lote[i].m.clips[this.clip[i]]; if (!c || c.golpe === undefined) return;
    const T = c.n / c.fps, va = this.t - this.ultGolpe[i], falta = (((c.golpe - this.tc[i]) % T) + T) % T, d = falta > T / 2 ? falta - T : falta; this.ultGolpe[i] = this.t;
    if (va > T * 0.6 && va < T * 1.7) this.ritmo[i] += (T / va - this.ritmo[i]) * 0.5;
    if (abs(d) > T * 0.12) { this.fv[i] = this.mez[i] < 0.5 ? this.f0[i] : this.f1[i]; this.tm[i] = this.dm[i] = 0.1; } this.tc[i] += d;
  }

  _mancha(l, x, y, z, g, ip, ir, a) {
    if (l.inf) return this.manchas.pon(x, y, z, g, 0.95, 0.95, 0, 0, 0.5 * a); if (l.m.clase === 'aerea') return;
    // una pieza de artillería es puro caño y patas, y la bestia de la Comuna camina: por debajo se ve el piso y la mancha entera quedaría como un pozo
    const c = l.m.caja, q = l.m.tipo, aire = q === 'art' ? 0.4 : q === 'bes' ? 0.55 : 0.8; this.manchas.pon(x, y, z, g, c[1][0] + 0.75, min(-c[0][2], c[1][2]) + 0.8, tan(ip), tan(ir), aire * a);
  }
  /** Copia la inclinación del terreno con cuatro apoyos. */
  _apoya(i, l, dt) {
    const H = this.mapa.alto, c = l.m.caja, x = this.x[i], z = this.z[i], s = sin(this.g[i]), q = cos(this.g[i]), a = c[1][0] * 0.8, b = min(-c[0][2], c[1][2]) * 0.8;
    const ad = H(x + s * b, z + q * b), at = H(x - s * b, z - q * b), de = H(x - q * a, z + s * a), iz = H(x + q * a, z - s * a), y = max((ad + at + de + iz) / 4, H(x, z) - 0.15);
    const k = 1 - exp(-10 * dt); this.ip[i] += (atan2(ad - at, 2 * b) - this.ip[i]) * k; this.ir[i] += (atan2(de - iz, 2 * a) - this.ir[i]) * k; this.y[i] += (y - this.y[i]) * (1 - exp(-16 * dt));
  }

  _vehiculo(i, l, giro, torre, dx, dz, tira, dt) {
    const m = l.m, C = m.clips.marcha, vuela = m.clase === 'aerea', avanza = dx * sin(giro) + dz * cos(giro), dg = vuelta(giro - this.g[i]), va = this.v[i], h = min(dt, 0.05); this.g[i] = giro;
    const v = (this.v[i] = dt > 0 ? arrima(va, sujeta(avanza / dt, -30, 30), 18, dt) : va), ac = dt > 0 ? sujeta((v - va) / dt, -18, 18) : 0, wg = dt > 0 ? sujeta(dg / dt, -3, 3) : 0;
    if (tira) { const g = torre - giro, F = m.retro > 0.3 && l.m.tipo !== 'exp' ? 1 : 0.16; this.ret[i] = m.retro * (F < 1 ? 0.25 : 1.5); this.vp[i] += cos(g) * 1.15 * F; this.vr[i] -= sin(g) * 1.35 * F; }
    this.ret[i] = arrima(this.ret[i], 0, l.m.tipo === 'exp' ? 18 : 5.5, dt);
    // resorte de la suspensión: arranque, frenada, curva y culatazo
    const [k, c, inc] = m.resorte, tp = sujeta(ac * 0.0105 * inc, -0.11, 0.11) + (vuela ? -v * 0.012 : 0), tr = sujeta(-wg * v * 0.009 * inc, -0.13, 0.13) * (vuela ? 3 : 1);
    this.vp[i] += ((tp - this.sp[i]) * k - this.vp[i] * c) * h; this.vr[i] += ((tr - this.sr[i]) * k - this.vr[i] * c) * h; this.sp[i] = sujeta(this.sp[i] + this.vp[i] * h, -0.3, 0.16); this.sr[i] = sujeta(this.sr[i] + this.vr[i] * h, -0.2, 0.2);
    const anda = 1 - abs(this.llave[i] > 1 ? 2 - this.llave[i] : this.llave[i]);
    if (vuela) { this.y[i] = arrima(this.y[i], this.mapa.alto(this.x[i], this.z[i]) + (anda < 1 ? this._ras(i, anda) : VUELO) + sin(this.t * 1.1 + i) * 0.35, anda < 1 ? 1.6 : 3, dt); this.fase[i] += dt * C.fps * (0.12 + 0.88 * anda); }
    else { this._apoya(i, l, dt); this.fase[i] += ((avanza + abs(dg) * m.caja[1][0] * 0.5) / C.avance) * C.n; }
    this.f0[i] = ((this.fase[i] % C.n) + C.n) % C.n; this.bajo[i] = arrima(this.bajo[i], anda < 1 ? 1 - anda : this.baja[i], 2.5, dt); this.tg[i] = vuela && !m.gira ? 0 : vuelta(torre - giro) * (1 - this.bajo[i]);
    const P = this.P, a = P.blanco?.[i] ?? -1, d = a >= 0 && P.vivo[a] ? hypot(P.x[a] - this.x[i], P.z[a] - this.z[i]) : 0;
    const quiere = (m.tipo === 'art' ? (d ? 0.42 + d * 0.004 : 0.12) : d ? atan2(this.mapa.alto(P.x[a], P.z[a]) - this.y[i] + (this._lote(a)?.m.clase === 'aerea' ? VUELO : 0), d) - this.ip[i] * cos(this.tg[i]) : 0.02);
    this.alza[i] = arrima(this.alza[i], this.baja[i] || this.apaga[i] ? -0.12 : sujeta(quiere, -0.12, 0.9), 5, dt);
  }

  /** A cuánto del suelo queda la que vuela y se quedó sin luz: al ras, o arriba del techo que tenga abajo. */
  _ras(i, anda) { const P = this.P, e = P.ocupa?.[P.nav.celdaDe(this.x[i], this.z[i])] ?? -1, piso = AL_RAS + (e >= 0 ? this.edificios?.alto?.(e) ?? 6 : 0); return min(VUELO, piso + (VUELO - piso) * anda); }

  /* ------------------------------------------------------------------ caídos y restos */
  _muere(i) {
    const l = this.lote[i], m = l.m, P = this.P; this.esta[i] = this.apaga[i] = 0;
    const r = { id: i, l, x: this.x[i], y: this.y[i], z: this.z[i], g: this.g[i], ga: this.g[i], ip: this.ip[i], ir: this.ir[i], t: 0, fv: this.mez[i] < 0.5 ? this.f0[i] : this.f1[i], tg: this.tg[i], alza: this.alza[i], sp: this.sp[i], sr: this.sr[i], cerca: this.cerca[i], s: i * 13 + this.t * 7, mar: (this.barcos?.moja[i] ?? 0) > 0.5 ? 1 : 0 };
    this._cae(r, this.mata[i] ?? { fuerte: azar(r.s) < 0.3 }); this.mata[i] = null;
    if (!l.inf) {
      r.piso = this.mapa.alto(r.x, r.z); if (m.clase === 'aerea') { r.vx = sin(r.g) * this.v[i] * 0.8; r.vz = cos(r.g) * this.v[i] * 0.8; r.vy = 0; r.vg = (azar(r.s + 7) - 0.5) * 3; }
      const a = azar(r.s + 1) * 6.28, u = azar(r.s + 2);
      r.fp = (azar(r.s + 3) - 0.5) * 0.1; r.fr = (azar(r.s + 4) - 0.5) * 0.14; r.ftg = r.tg + (azar(r.s + 5) - 0.5) * 1.2;
      // la torreta del tanque a veces salta: cae torcida sobre el casco o al costado
      if (m.tipo === 'tan' && u < 0.6) { const lejos = u < 0.25, R = lejos ? 3.1 : 0.45; r.salto = { x: cos(a) * R, z: sin(a) * R, y: lejos ? 0.55 - m.torre[1] : 0.16, w: (azar(r.s + 6) < 0.5 ? -1 : 1) * (lejos ? 0.5 : 0.24), v: lejos ? 8.5 : 5 }; const q = r.salto; q.T = (q.v + Math.sqrt(q.v * q.v - 4 * 9 * q.y)) / 18; }
    }
    this.restos.push(r); while (this.restos.length > (this.motor.nivel === 'baja' ? POCO.max : MAX_RESTOS)) this.restos.shift();
  }
  /** Elige la caída: de un tiro, de espaldas al que tiró; de una explosión, por el aire. */
  _cae(r, d) {
    r.clip = d.fuerte ? 'vuela' : 'muere'; if (d.x === undefined) return;
    r.ga = atan2(d.x - r.x, d.z - r.z) + (azar(r.s + 8) - 0.5) * 0.9;
  }

  /** Un vehículo le pasa por encima: atravesado se ve como dos tanques fundidos, así que se hunde ya. */
  _pisado(r) {
    const P = this.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && FT.clase[P.tipo[i]] === 1 && abs(P.x[i] - r.x) < 3 && abs(P.z[i] - r.z) < 3) return true; return false;
  }
  _restos(dt) {
    let q = 0, n = 0; const vez = (this.vez = ((this.vez ?? 0) + 1) % 8);
    for (const r of this.restos) {
      r.t += dt; const l = r.l, m = l.m, dura = l.inf && this.motor.nivel === 'baja' ? POCO.infanteria : QUEDA[m.clase]; if (r.t > (r.mar ? AL_FONDO : dura + SE_HUNDE)) continue; this.restos[q++] = r;
      if (n++ % 8 === vez && !l.inf && r.t > 1.5 && r.t < dura && this._pisado(r)) { r.t = dura; this.alHundir?.(r.x, r.z); }
      const hunde = max(0, r.t - dura) / SE_HUNDE; let y, w = min(1, r.t / 0.3);
      if (l.inf) { r.g += vuelta(r.ga - r.g) * (1 - exp(-7 * dt)); y = r.y - hunde * 0.7; }
      else {
        // la nave cae girando para donde iba; cuando toca, Efectos la hace explotar otra vez
        if (m.clase === 'aerea' && !r.toco) { r.vy -= 14 * dt; r.x += r.vx * dt; r.z += r.vz * dt; r.g += r.vg * dt; r.piso = this.mapa.alto(r.x, r.z); const p = r.piso - m.caja[0][1] - 0.35; r.y = max(p, r.y + r.vy * dt); if (r.y <= p) { r.toco = 1; this.alCaer?.(r.x, r.z); if (this.mapa.agua) alAgua(this.mapa, r, dura); } } else if (m.clase !== 'aerea') r.hu = min(0.16, r.t * 0.6);
        const cae = m.clase === 'aerea' && !r.toco; y = r.y - (r.hu ?? 0) - hunde * 3.4; r.sp = arrima(r.sp, cae ? -0.55 : r.fp, cae ? 2 : 5, dt); r.sr = arrima(r.sr, cae ? r.fr * 8 : r.fr, cae ? 2 : 5, dt); r.alza = arrima(r.alza, -0.13, 4, dt); r.tg = arrima(r.tg, r.ftg, 2.5, dt);
      }
      if (r.mar) y -= (r.t / AL_FONDO) ** 2 * (l.inf ? 2.2 : 3.8);                                                    // cayó cruzando: se va al fondo, no queda flotando
      const k = this._donde(-1, r.x, y, r.z, l, r); if (k < 0) continue; if (k < 2 && !hunde && !l.inf && !r.mar) this._mancha(l, r.x, y, r.z, r.g, r.ip, r.ir, 1);
      const D = l.suma(k), o = l.o; this._matriz(D, o, r.x, y, r.z, r.g, r.ip, r.ir, l.esc);
      if (l.inf) {
        const c = m.clips[r.clip], f = min(r.t * c.fps, c.n - 1), a = floor(f);
        if (r.t < 0.09) { D[o + 16] = r.fv; D[o + 17] = c.i + Math.round(f); D[o + 18] = r.t / 0.09; } else { D[o + 16] = c.i + a; D[o + 17] = c.i + min(a + 1, c.n - 1); D[o + 18] = f - a; }
        D[o + 19] = 0; D[o + 20] = D[o + 21] = 0; D[o + 22] = r.clip === 'vuela' ? w * 0.55 : min(0.25, r.t * 0.02); D[o + 23] = max(0, 1 - r.t * 8);
      } else {
        D[o + 16] = floor(r.fv) % m.clips.marcha.n; D[o + 17] = r.tg; D[o + 18] = r.alza + m.alza; D[o + 19] = 0; D[o + 20] = r.sp; D[o + 21] = r.sr; D[o + 22] = w; D[o + 23] = max(0, 1 - r.t * 2.5);
        const s = r.salto; if (s) { const u = min(1, r.t / s.T), t = u * s.T; D[o + 24] = s.x * u; D[o + 25] = u < 1 ? s.v * t - 9 * t * t : s.y; D[o + 26] = s.z * u; D[o + 27] = s.w * u + (u < 1 ? sin(u * PI) * s.w * 2.2 : 0); } else D[o + 24] = D[o + 25] = D[o + 26] = D[o + 27] = 0;
      }
    }
    this.restos.length = q;
  }

  _sueltas() {
    for (const b of [0, 1]) for (const [n, r] of this.sueltas[b].entries()) {
      const l = this.lotes[b][r.t], k = l ? this._donde(-1, r.x, r.y, r.z, l, r) : -1; if (k < 0) continue; const C = l.m.clips, D = l.suma(k), o = l.o, y = this.mapa.alto(r.x, r.z); this._matriz(D, o, r.x, r.y, r.z, r.g, r.ip ?? 0, r.ir ?? 0, l.esc); if (k < 2 && r.y - y < 1) this._mancha(l, r.x, y, r.z, r.g, 0, 0, 1);
      if (l.inf) { const c = C[r.paso ? 'camina' : 'quieto'], f = (r.paso ? r.paso / (c.avance * l.esc) : ((this.t + n) * c.fps) / c.n) % 1 * c.n, a = floor(f); D[o + 16] = c.i + a; D[o + 17] = c.i + ((a + 1) % c.n); D[o + 18] = f - a; D[o + 19] = D[o + 20] = D[o + 21] = 0; }
      else { const c = C.marcha; D[o + 16] = (((r.paso ?? 0) / c.avance) % 1) * c.n; D[o + 17] = D[o + 19] = D[o + 20] = D[o + 21] = 0; D[o + 18] = l.m.alza - (r.paso ? 0.12 : 0); D[o + 24] = D[o + 25] = D[o + 26] = D[o + 27] = 0; } D[o + 22] = D[o + 23] = 0;
    }
  }

  /* ------------------------------------------------------------------ cámara */
  _mira() {
    const c = this.motor.camara; c.updateMatrixWorld?.(); this._m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this._f.setFromProjectionMatrix(this._m, c.coordinateSystem);
    this._f.planes.forEach((p, k) => this._pl.set([p.normal.x, p.normal.y, p.normal.z, p.constant], k * 4));
    const e = this.motor.renderer?.domElement; this._ojo = c.position; this._px = min(e?.height || 1000, 1200) / (2 * tan((c.fov * PI) / 360) / (c.zoom || 1));
  }
  /** Lista que le toca: 0 lejos, 1 cerca, 2 sólo su sombra, -1 nada. */
  _donde(i, x, y, z, l, r = null) {
    const R = l.m.radio * l.esc, p = this._pl; let d = 1e9;
    for (let k = 0; k < 20; k += 4) d = min(d, p[k] * x + p[k + 1] * (y + 1) + p[k + 2] * z + p[k + 3]);
    if (d < -R) return d < -R - (l.m.clase === 'aerea' ? 24 : 9) ? -1 : 2;
    const o = this._ojo, px = this._px / hypot(x - o.x, y - o.y, z - o.z), era = r ? r.cerca : this.cerca[i], es = px > this.umbral * (era ? HISTERESIS : 1) ? 1 : 0;
    if (r) r.cerca = es; else this.cerca[i] = es; return es;
  }
  /** Lugar, rumbo (0 mira a +z; los modelos miran a -z), inclinación y tamaño. */
  _matriz(D, o, x, y, z, g, p, r, e) {
    const a = g + PI, c1 = cos(a), s1 = sin(a), c2 = cos(p), s2 = sin(p), c3 = cos(r), s3 = sin(r);      // Y · X · Z
    D[o] = (c1 * c3 + s1 * s2 * s3) * e; D[o + 1] = c2 * s3 * e; D[o + 2] = (-s1 * c3 + c1 * s2 * s3) * e; D[o + 3] = 0;
    D[o + 4] = (-c1 * s3 + s1 * s2 * c3) * e; D[o + 5] = c2 * c3 * e; D[o + 6] = (s1 * s3 + c1 * s2 * c3) * e; D[o + 7] = 0;
    D[o + 8] = s1 * c2 * e; D[o + 9] = -s2 * e; D[o + 10] = c1 * c2 * e; D[o + 11] = 0; D[o + 12] = x; D[o + 13] = y; D[o + 14] = z; D[o + 15] = 1;
  }

  /* ------------------------------------------------------------------ para efectos y barras */
  /** Altura de los pies (o de la panza, si vuela), en el mundo. */
  altura(i) { if (FT.edif[this.P.tipo[i]]) return this.mapa.alto(this.P.x[i], this.P.z[i]); return this.esta[i] ? this.y[i] : this.mapa.alto(this.P.x[i], this.P.z[i]) + (TIPOS[this.P.tipo[i]] === 'nav' ? VUELO : 0); }
  /** Alto de lo que se dibuja, en metros: para poner la barra de vida encima. */
  alto(i) { if (FT.edif[this.P.tipo[i]]) return this.edificios?.alto?.(i) ?? 5; const l = this.lote[i] ?? this._lote(i); return l ? l.m.caja[1][1] * l.esc : this.barcos?.pinta(this.P.tipo[i]) ? this.barcos.alto(i) : this.gris?.alto(i) ?? 2; }

  /** Punta del arma, en el mundo. Vale también para el que acaba de caer. */
  boca(i, v) {
    const P = this.P; if (FT.edif[P.tipo[i]]) return this.edificios?.boca?.(i, v) ?? v.set(P.x[i], this.mapa.alto(P.x[i], P.z[i]) + this.alto(i) * 0.8, P.z[i]);
    if (this.barcos?.pinta(P.tipo[i])) return this.barcos.boca(i, v);
    if (!this.esta[i]) { const l = this._lote(i); if (!l) return this.gris?.boca(i, v) ?? v.set(P.x[i], this.mapa.alto(P.x[i], P.z[i]) + 1.8, P.z[i]); if (P.vivo[i]) this._nace(i, l); }
    const l = this.lote[i] ?? this._lote(i), m = l.m; let x, y, z; if (l.inf && !m.boca) return v.set(this.x[i], this.y[i] + 1.8, this.z[i]);
    if (l.inf) {
      const c = m.clips[azar(i * 3 + 1) < 0.45 && this.quieta[i] > 1.3 ? 'rodilla' : 'apunta'], D = m.D, o = (c.i * m.huesos + m.arma) * 8, [a, b, d] = m.boca, q0 = D[o], q1 = D[o + 1], q2 = D[o + 2], w = D[o + 3];
      const tx = 2 * (q1 * d - q2 * b), ty = 2 * (q2 * a - q0 * d), tz = 2 * (q0 * b - q1 * a); x = a + w * tx + q1 * tz - q2 * ty + D[o + 4]; y = b + w * ty + q2 * tx - q0 * tz + D[o + 5]; z = d + w * tz + q0 * ty - q1 * tx + D[o + 6]; if (this.cielo[i]) { const s = sin(this.cielo[i]), k = cos(this.cielo[i]), h = y - 0.95; y = 0.95 + k * h - s * z; z = s * h + k * z; }
      const t = vuelta(P.torre[i] - this.g[i]), s = sin(t), k = cos(t); [x, z] = [k * x + s * z, k * z - s * x];
    } else {
      const L = m.clase === 'aerea' && m.pods.length ? m.pods : m.bocas; [x, y, z] = L[this.nt[i] % L.length] ?? [0, 1.5, -2];
      const gira = (cx, cy, cz, a, b) => { x -= cx; y -= cy; z -= cz; if (b) { const s = sin(a), k = cos(a); [y, z] = [k * y - s * z, s * y + k * z]; } else { const s = sin(a), k = cos(a); [x, z] = [k * x + s * z, k * z - s * x]; } x += cx; y += cy; z += cz; };
      if (m.gira && m.clase !== 'aerea') { gira(...m.canon, this.alza[i] + m.alza, true); gira(...m.torre, this.tg[i], false); }
    }
    const D = this._mat; this._matriz(D, 0, this.x[i], this.y[i], this.z[i], this.g[i], this.ip[i], this.ir[i], l.esc);
    return v.set(D[0] * x + D[4] * y + D[8] * z + D[12], D[1] * x + D[5] * y + D[9] * z + D[13], D[2] * x + D[6] * y + D[10] * z + D[14]);
  }

  suelta() { this.cajas?.suelta(); for (const L of this.lotes) for (const l of L) l?.suelta(); this.manchas.suelta(); this.grupo.removeFromParent(); }
}
