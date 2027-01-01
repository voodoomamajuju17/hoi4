/**
 * Grabar una partida, escribirla en un texto corto, leerla y volver a jugarla. Sin DOM ni reloj, como todo el núcleo.
 *
 * La partida se repite igual si arranca igual y recibe lo mismo en el mismo paso; por eso no se graba lo que pasó sino lo que mandó la persona. La computadora no se graba: se vuelve a calcular.
 *   new Cinta(P, cab)                engancha una partida recién armada, ya con la computadora puesta: de ahí en más anota sola cada orden aceptada, la huella de cada minuto y lo importante que pasa
 *   cinta.texto()                    la partida hasta este momento, en letras y números. Se va escribiendo a medida que se juega: pedirlo no tarda, y se puede hacer al cerrar la página
 *   lee(texto) => { cab, n, fin, huella, huellas, hitos, ordenes }, o un error con `que`: 'nada' 'formato' 'cortado' 'roto' · escribe(datos) es al revés
 *   cinta.cuentas y repite.cuentas   cómo estaba todo en el paso en que terminó, para el cartel del final: { t, eco, hay, bravos }
 *   new Repite(datos, { mapa, planta })   la vuelve a jugar: `P` es una partida como cualquiera, que la vista dibuja igual, pero no acepta órdenes de afuera
 *
 * `cab`: { semilla, bandos, nivel, modo, mapa (la semilla del mapa), marca (de qué versión de las reglas es: tools/marca.mjs), cuando (minutos desde 1970), ejercito (sólo en el arenero), propio: 1 (sólo si fue con las reglas de cada facción) }.
 * Las órdenes que vienen de afuera se acomodan ANTES de cumplirlas (`acomoda`): el lugar, a un cuarto de metro, y sin lo que el núcleo no mira. Lo que se graba es exactamente lo que se cumplió.
 * El texto lo puede haber armado cualquiera: `lee` no deja pasar nada que no haya podido salir de una partida, y lo que sale de ahí se puede mostrar (ver `cuerda`).
 * Si aparece una orden nueva, o una de las de siempre lleva algo más, no hay que tocar nada: va entera, en palabras, y ocupa un poco más. Para que ocupe poco se la agrega a `LLEVA`.
 */
import { DT, Partida } from './partida.js';
import { F, T, TIPOS, MEJORAS } from './datos.js';

export const FORMATO = 1, MINUTO = 1200;                                      // pasos por minuto: cada tantos va la huella
const METRO = 4, PLANO = 2 / 3;                                               // partes de metro en que se redondea un clic (más grueso, una línea de tropa quedaría dentada); y un edificio, a media celda de 3 m
const NACE = 'MAG';                                                           // con esto empieza el texto, y después el número del formato

/* ---------------------------------------------------------------- las órdenes */
/** Qué lleva cada una. i ids · p lugar · o lugar de un edificio · b blanco · c cola · j campo · t tipo · k qué encarga · e edificio · n lugar de la cola · s sí o no · d y a: qué se da y qué se recibe · y, la de una facción: el verbo y las partes que traiga. Las nuevas van al final: cada una se escribe por su número */
const LLEVA = { mover: 'ipc', avanzar: 'ipc', atacar: 'ibc', parar: 'ic', guardia: 'ic', dispersar: 'ic', juntar: 'ijc', construir: 'itoc', ayudar: 'ibc', producir: 'ek', cancelar: 'en', reunion: 'epj', trueque: 'da', campana: 's', demoler: 'e', rinde: '', propio: 'y', barricada: 'ipfc', mejorar: 'i', pescar: 'ij', ocupar: 'ibc', salir: 'eb', girar: 'ep', linea: 'ipftc', reponer: 'b' };
const CLAVES = Object.keys(LLEVA), RARA = 31, CAMPO = { i: ['ids'], p: ['x', 'z'], o: ['x', 'z'], b: ['blanco'], c: ['cola'], j: ['campo'], t: ['tipo'], k: ['k'], e: ['edif'], n: ['n'], s: ['si'], d: ['de'], a: ['a'], f: ['x2', 'z2'], y: ['v', 'ids', 'x', 'z', 'x2', 'z2', 'blanco', 'k', 'n'] };
const SUYOS = Object.fromEntries(CLAVES.map((q) => [q, new Set([...LLEVA[q]].flatMap((l) => CAMPO[l]))]));
/** Lo que la pantalla manda siempre, lo use la orden o no: el lugar donde se hizo clic y un blanco vacío. Si la orden no lo lleva, se tira. */
const SOBRA = new Set(['x', 'z', 'blanco', 'campo', 'cola']), VACIO = { blanco: -1, campo: -1, cola: false }, LUGAR = ['x', 'z', 'x2', 'z2'];

/** La misma orden, sin lo que sobra y con los números redondeados. `P`: para sacar de la lista a los que ya no están, que el núcleo no mira. */
export function acomoda(P, bando, o) {
  const L = Object.hasOwn(SUYOS, o.q) ? SUYOS[o.q] : null, r = { q: o.q }; for (const k in o) { const v = o[k]; if (k === 'q' || v === undefined || (L && SOBRA.has(k) && !L.has(k))) continue; r[k] = v; }
  if (r.cola) r.cola = true; if (r.ids) r.ids = [...new Set(r.ids[Symbol.iterator] ? r.ids : [])].filter((i) => P.vivo[i] && P.bando[i] === bando).sort((a, b) => a - b); if (L) for (const k in VACIO) if (r[k] === VACIO[k]) delete r[k];
  if (o.q === 'construir' && TIPOS.includes(o.tipo) && Number.isFinite(o.x) && Number.isFinite(o.z)) Object.assign(r, P.ajusta(o.tipo, o.x, o.z)); else for (const k of LUGAR) if (Number.isFinite(r[k])) r[k] = Math.round(r[k] * METRO) / METRO;
  for (const k of LUGAR) if (r[k] === 0) r[k] = 0; return r;                 // -0 y 0 se escriben igual y no son lo mismo: el rumbo de una da medio giro contra la otra
}

/* ---------------------------------------------------------------- lo que cuenta el final */
/** Cuántos hay de cada tipo, por bando. */
const cuantosHay = (P) => { const v = [0, 1].map(() => TIPOS.map(() => 0)); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && v[P.bando[i]]) v[P.bando[i]][P.tipo[i]]++; return v; };
/** A cuántos tiró cada uno, { n, tipo, bando } por id, sumando los eventos desde `e`. Se cuenta acá y no en la pantalla porque lo que pasa en un salto no lo ve nadie. */
const suma = (M, P, e) => { for (; e < P.eventos.length; e++) { const { q, por } = P.eventos[e]; if (q !== 'muere' || !(por >= 0 && por < P.vivo.length)) continue; const m = M.get(por); if (m) m.n++; else M.set(por, { n: 1, tipo: P.tipo[por], bando: P.bando[por] }); } };
/** En una lista aparte: lo que se siga contando de un lado no toca al otro. */
const cuales = (L) => new Map([...L].map(([i, m]) => [i, { ...m }]));
/** Las cuentas en este paso. El campo sigue ardiendo atrás del cartel del final, así que se toman cuando termina: si no, dirían otra cosa según cuánto tardó en salir y a qué velocidad se la miró. */
const cuenta = (P, bravos) => ({ t: P.t, eco: copia(P.eco, new Map(), null), hay: cuantosHay(P), bravos: cuales(bravos) });

/* ---------------------------------------------------------------- grabar */
const plega = (h) => (h ^ (h >>> 16)) & 65535;                               // la huella de cada minuto va en 16 bits: si se desvía, la diferencia queda, y que coincida de casualidad dos minutos seguidos es una en cuatro mil millones
const PELEA = { dura: 20, calma: 25, valen: 9 };                              // una pelea grande: tantos lugares de gente perdidos, entre los dos, adentro de tantos segundos. Termina cuando pasa la calma sin que caiga nadie

/** Mira los eventos de cada paso y anota lo que después se marca en la línea de tiempo: { n, q: 'etapa' | 'pueblo' | 'centro' | 'pelea', b, v }. `v`: la etapa, cuál de los pueblos o cuántos cayeron. */
class Testigo {
  constructor(hitos = []) { this.L = hitos; this.caen = []; this.pelea = null; }
  mira(P, desde) {
    for (let k = desde; k < P.eventos.length; k++) {
      const e = P.eventos[k]; if (e.q === 'etapa') this.L.push({ n: P.n, q: 'etapa', b: e.bando, v: e.et }); else if (e.q === 'pueblo') this.L.push({ n: P.n, q: 'pueblo', b: e.bando, v: P.pueblos.indexOf(e.id) });
      else if (e.q === 'muere' && !e.propio) { const t = TIPOS.indexOf(e.tipo); if (F.casa[t]) { if (P.obra[e.id] >= 1) this.L.push({ n: P.n, q: 'centro', b: e.bando, v: 0 }); } else if (t >= 0 && !F.edif[t] && F.arma[t]) this._cae(P.n, F.pob[t]); }
    }
  }
  _cae(n, v) {
    const p = this.pelea; if (p && n - p.ult <= PELEA.calma * 20) { p.ult = n; p.h.v++; return; } this.pelea = null;
    this.caen.push({ n, v }); this.caen = this.caen.filter((c) => n - c.n <= PELEA.dura * 20); if (this.caen.reduce((a, c) => a + c.v, 0) < PELEA.valen) return;
    const h = { n: this.caen[0].n, q: 'pelea', b: 2, v: this.caen.length }; let k = this.L.length; while (k && this.L[k - 1].n > h.n) k--; this.L.splice(k, 0, h); this.pelea = { h, ult: n }; this.caen = [];
  }
}

export class Cinta {
  /** `previo`: los datos de una partida que se retoma, con `P` ya llevada hasta donde quedó. `testigo` y `bravos`: los del `Repite` que la llevó, que sabe si quedó en medio de una pelea y quién tiró a quién. */
  constructor(P, cab, previo = null, testigo = null, bravos = []) {
    this.P = P; this.cab = { ...(previo?.cab ?? cab), bandos: P.bandos }; this.ordenes = previo?.ordenes.slice() ?? []; this.huellas = previo?.huellas.slice() ?? [plega(P.huella())]; this.testigo = testigo ?? new Testigo(previo?.hitos.slice()); this.bravos = cuales(bravos); this.adentro = false; this.cuentas = null;
    this.tira = new Tira(); for (const o of this.ordenes) this.tira.pone(o); this.alTerminar = null;
    const orden = P.orden, paso = P.paso, rinde = P.seRinde;                  // se enganchan en esta partida y en ninguna otra: el núcleo no se entera
    P.orden = (b, o) => { if (this.adentro) return orden.call(P, b, o); const n = P.n, r = acomoda(P, b, o), si = orden.call(P, b, r); if (si) this._anota({ n, b, o: r }); return si; };
    P.seRinde = (b) => { if (!this.adentro && !P.fin) this._anota({ n: P.n, b, o: { q: 'rinde' } }); rinde.call(P, b); };
    P.paso = () => { const k = P.eventos.length; this.adentro = true; try { paso.call(P); } finally { this.adentro = false; } if (this.ult) return; const e = Math.min(k, P.eventos.length); this.testigo.mira(P, e); suma(this.bravos, P, e); if (P.n % MINUTO === 0) this.huellas.push(plega(P.huella())); if (P.fin) { this.para(); this.alTerminar?.(); } };
  }
  _anota(o) { if (this.ult) return; this.ordenes.push(o); this.tira.pone(o); }
  /** Hasta acá: lo que siga (el campo ardiendo atrás del cartel del final, o de «Hasta acá») ya no es la partida. */
  para() { if (this.ult) return; const P = this.P; this.ult = { n: P.n, fin: P.fin ? { ...P.fin } : null, huella: P.huella() }; this.cuentas = cuenta(P, this.bravos); }
  /** Todo lo que hace falta para repetirla, hasta este momento. */
  datos() { const P = this.P, u = this.ult ?? { n: P.n, fin: P.fin ? { ...P.fin } : null, huella: P.huella() }; return { cab: this.cab, n: u.n, fin: u.fin, huella: u.huella, huellas: this.huellas.slice(), hitos: this.testigo.L.slice(), ordenes: this.ordenes.slice() }; }
  texto() { return escribe(this.datos(), this.tira); }
}

/* ---------------------------------------------------------------- volver a jugarla */
/**
 * Arma la partida como la armó main.js, en el mismo orden: si acá se cambia algo de lugar, el azar sale distinto. `planta(P, bando, ejercito)`: quien pone la tropa en el arenero (src/despliegue.js).
 */
export function nace({ semilla, bandos, nivel, modo, ejercito, propio = 0 }, { mapa, planta }) {
  const P = new Partida({ mapa, semilla, bandos: bandos.map((b) => ({ ...b })), modo, propio }); if (modo === 'base') P.arranca(); else for (const b of [0, 1]) planta(P, b, ejercito); P.computadora(1, { nivel }); return P;
}

export class Repite {
  /** `dice`: qué contesta P.no a quien quiera mandar · `alMandar(o)`: cada orden de la persona, cuando se cumple.
   *  `mojones`: cuántas copias guarda del estado, repartidas en lo que ya pasó, para poder volver atrás sin rehacer todo desde el principio. 0: ninguna, que es más rápido si sólo se va a ir para adelante. */
  constructor(datos, { mapa, planta, mojones = 0, dice = 'mirando' }) {
    this.d = datos; this.dice = dice; this.alMandar = null; this.con = { mapa, planta }; this.max = mojones; this.cada = MINUTO; this.mojones = []; this.iguales = new WeakMap(); this.quietos = quietos(mapa); this.testigo = mojones ? null : new Testigo(); this.cuentas = null;
    this.desvio = null; this._pone(nace(datos.cab, this.con), 0); this.empezo = cuantosHay(this.P); if (plega(this.P.huella()) !== datos.huellas[0]) this.desvio = { n: 0, por: 'arranque' };
  }
  get n() { return this.P.n; }
  get termino() { return this.P.n >= this.d.n; }
  /** Desde afuera no se manda; `P.paso()` la lleva por donde fue. */
  _pone(P, k, bravos = []) { this.P = P; this.k = k; this.bravos = cuales(bravos); this.adentro = false; const p = Object.getPrototypeOf(P); P.orden = (b, o) => (this.adentro ? p.orden.call(P, b, o) : ((P.no = this.dice), false)); P.seRinde = (b) => { if (this.adentro) p.seRinde.call(P, b); }; P.paso = () => this.paso(); }
  /** Las que se dieron en este paso, antes de que corra. */
  _ordena() {
    const P = this.P, L = this.d.ordenes; this.adentro = true; for (; this.k < L.length && L[this.k].n <= P.n; this.k++) { const { b, o } = L[this.k]; if (o.q === 'rinde') P.seRinde(b); else if (!this._cumple(b, o)) this.desvio ??= { n: P.n, por: 'orden', o, no: P.no }; this.alMandar?.(o); }
  }
  /** Una orden que hace fallar al núcleo no se cumplió aquella vez: es de un texto inventado, o de otras reglas. Vale como una que no se puede. */
  _cumple(b, o) { try { return this.P.orden(b, { ...o }); } catch (e) { this.P.no = `falla: ${e.message}`; return false; } }
  /** Un paso. Después de lo último que se grabó no hay nada y se queda ahí; pero si la partida terminó, el campo sigue ardiendo como siguió aquella vez. */
  paso() {
    const P = this.P, corre = Object.getPrototypeOf(P).paso; if (P.n >= this.d.n) { if (P.fin) { this.adentro = true; corre.call(P); this.adentro = false; } return false; } const e = P.eventos.length; this._ordena(); corre.call(P); this.adentro = false; const v = Math.min(e, P.eventos.length); this.testigo?.mira(P, v); suma(this.bravos, P, v);
    if (P.n % MINUTO === 0) { const h = this.d.huellas[P.n / MINUTO]; if (h !== undefined && h !== plega(P.huella())) this.desvio ??= { n: P.n, por: 'huella' }; if (this.max && P.n % this.cada === 0 && !this.mojones.some((m) => m.n === P.n)) this._mojon(); }
    if (P.n >= this.d.n) this._cierra(); return true;
  }
  /** Al llegar al final: lo que se mandó después del último paso, y si dio lo mismo hasta la última cifra. */
  _cierra() { this._ordena(); this.adentro = false; if (this.P.fin) this.cuentas ??= cuenta(this.P, this.bravos); if (this.d.huella !== null && this.P.huella() !== this.d.huella) this.desvio ??= { n: this.P.n, por: 'huella' }; }
  /** Se separó de la que se jugó: queda sólo lo que se sabe que pasó, hasta la última huella que coincidió. Devuelve ese paso; hay que volver ahí (`acerca` y `avanza`). */
  recorta() { const { n, por } = this.desvio, m = Math.max(0, por === 'orden' ? Math.floor(n / MINUTO) : Math.ceil(n / MINUTO) - 1) * MINUTO; this.d = { ...this.d, n: m, fin: null, huella: null }; this.mojones = this.mojones.filter((x) => x.n <= m); this.desvio = null; return m; }
  /** La partida, suelta: queda donde está y vuelve a aceptar órdenes. Para seguir jugándola. */
  suelta() { const P = this.P; delete P.orden; delete P.seRinde; delete P.paso; P.no = ''; return P; }
  /** Para adelante hasta el paso `n`, mientras `sigue()` diga que sí: así el que la llama puede soltar el hilo cada tanto. Devuelve si llegó. Lo que pasa en el camino no lo ve nadie, así que los eventos se tiran. */
  avanza(n, sigue = () => true) { n = Math.min(n, this.d.n); while (this.P.n < n && sigue()) { this.paso(); this.P.eventos.length = 0; } return this.P.n >= n; }
  /** Se pone lo más cerca que puede antes del paso `n`, sin jugar nada. Si devuelve true la partida es otra (`P`), y hay que volver a armar lo que la dibuja. */
  acerca(n) {
    let m = null; for (const x of this.mojones) if (x.n <= n && (!m || x.n > m.n)) m = x; if (n >= this.P.n && !(m && m.n > this.P.n)) return false;
    if (m) this._pone(copia(m.P, new Map(this.quietos), null), m.k, m.bravos); else this._pone(nace(this.d.cab, this.con), 0); return true;
  }
  _mojon() {
    if (this.mojones.length >= this.max) { this.cada *= 2; this.mojones = this.mojones.filter((m) => m.n % this.cada === 0); if (this.P.n % this.cada) return; }   // no entran más: queda uno de cada dos
    this.mojones.push({ n: this.P.n, k: this.k, bravos: [...cuales(this.bravos)], P: copia(this.P, new Map(this.quietos), this.iguales) });
  }
}

/* ---------------------------------------------------------------- copiar el estado entero */
/** Lo del mapa no cambia nunca: se comparte en vez de copiarse. */
function quietos(mapa) { const L = [[mapa, mapa]]; for (const k in mapa) { const v = mapa[k]; if (v === null || typeof v !== 'object') continue; L.push([v, v]); if (Array.isArray(v)) for (const x of v) if (x && typeof x === 'object') L.push([x, x]); } return L; }
/**
 * Una copia que no comparte nada que pueda cambiar. `ya`: lo que ya se copió, porque una unidad, su grupo y la computadora apuntan a los mismos objetos y tienen que seguir haciéndolo.
 * `iguales`: la última copia de cada arreglo grande; si no cambió desde entonces se usa la misma, que un camino son 88 mil bytes y casi todos quedan quietos un buen rato.
 */
function copia(v, ya, iguales) {
  if (v === null || typeof v !== 'object') return v; const hecha = ya.get(v); if (hecha) return hecha; if (Object.isFrozen(v)) return v;
  if (ArrayBuffer.isView(v)) { let c = v.length > 2048 && iguales ? iguales.get(v) : null; if (!c || !mismos(c, v)) { c = v.slice(); if (iguales && v.length > 2048) iguales.set(v, c); } ya.set(v, c); return c; }
  if (Array.isArray(v)) { const c = new Array(v.length); ya.set(v, c); for (let i = 0; i < v.length; i++) c[i] = copia(v[i], ya, iguales); return c; }
  if (v instanceof Map) { const c = new Map(); ya.set(v, c); for (const [k, x] of v) c.set(copia(k, ya, iguales), copia(x, ya, iguales)); return c; } if (v instanceof Set) { const c = new Set(); ya.set(v, c); for (const x of v) c.add(copia(x, ya, iguales)); return c; }
  const c = Object.create(Object.getPrototypeOf(v)); ya.set(v, c); for (const k of Object.keys(v)) if (typeof v[k] !== 'function') c[k] = copia(v[k], ya, iguales); return c;   // las funciones colgadas de una partida son las del que la mira
}
const mismos = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return a.length === b.length; };

/* ---------------------------------------------------------------- el texto */
/**
 * El que escribe y el que lee recorren lo mismo (`todo`), con la misma `Caja`: una guarda lo que le dan y la otra devuelve lo que encuentra. Así no se pueden desacomodar.
 * Cada dato se parte en sí o no, y la caja aprende sobre la marcha qué es lo más probable en cada lugar: lo esperable no ocupa casi nada. Sólo usa enteros, así que da lo mismo en todos lados.
 * Es propio y no el del navegador (CompressionStream) porque ése no está en todos, contesta recién después (y al cerrar la página no hay después) y en algo tan corto ocupa bastante más: lo mide pruebas/repeticion.mjs.
 */
const DOS = [1]; for (let k = 1; k < 53; k++) DOS.push(DOS[k - 1] * 2);
const APRENDE = Array.from({ length: 40 }, (_, n) => Math.floor(65536 / (n + 1.6)));   // cuánto corrige con cada caso: mucho al principio, menos cuando ya vio varios
class Caja {
  constructor(bytes) { this.lee = !!bytes; this.B = bytes ?? []; this.i = 0; this.a = 0; this.z = 0xffffffff; this.x = 0; this.T = new Map(); if (bytes) for (let k = 0; k < 4; k++) this.x = this.x * 256 + this._byte(); }
  /** Los ceros del final no se escriben, pero son unos pocos: si pide muchos más de los que hay, dice que trae más cosas de las que trae. */
  _byte() { const v = this.B[this.i++]; if (v === undefined && this.i > this.B.length + 64) throw falla('roto'); return v ?? 0; }
  /** Un sí o no, con `p` partes de 65536 de que sea sí: el tramo que queda se corta en esa proporción y se sigue con el pedazo que toca. */
  _parte(p, b) {
    const r = this.z - this.a, m = this.a + Math.floor(r / 65536) * p + Math.floor(((r % 65536) * p) / 65536); if (this.lee) b = this.x <= m ? 1 : 0; if (b) this.z = m; else this.a = m + 1;
    while (Math.floor(this.a / 16777216) === Math.floor(this.z / 16777216)) { if (this.lee) this.x = (this.x % 16777216) * 256 + this._byte(); else this.B.push(Math.floor(this.a / 16777216)); this.a = (this.a % 16777216) * 256; this.z = (this.z % 16777216) * 256 + 255; } return b;
  }
  /** Un sí o no que se espera según lo que ya pasó en el casillero `i` (de `n`) de la tabla `k`. */
  bit(k, i, n, b) { let t = this.T.get(k); if (!t) this.T.set(k, (t = { p: new Uint16Array(n).fill(32768), n: new Uint8Array(n) })); if (t.p.length !== n) throw new Error(`dos tablas con el mismo nombre: ${k}`); const p = t.p[i]; b = this._parte(p, b ? 1 : 0); t.p[i] = Math.max(48, Math.min(65488, p + Math.trunc((((b ? 65535 : 0) - p) * APRENDE[t.n[i]]) / 65536))); if (t.n[i] < 39) t.n[i]++; return b; }
  /** Un número de `n` bits, del más pesado al más liviano; cada uno se espera según los anteriores. */
  arbol(k, n, v) { let m = 1; for (let i = n - 1; i >= 0; i--) m = m * 2 + this.bit(k, m, 1 << n, (v >>> i) & 1); return m - (1 << n); }
  /** `n` bits sin esperar nada. */
  crudo(n, v) { let r = 0; for (let i = n - 1; i >= 0; i--) r = r * 2 + this._parte(32768, Math.floor(v / DOS[i]) % 2); return r; }
  /** Un entero de 0 en adelante, sin tope: primero cuántas cifras tiene, y de las cifras sólo se esperan las dos primeras. */
  largo(k, v) { let n = 0; if (!this.lee) while (DOS[n + 1] <= v + 1) n++; n = this.arbol(k, 5, n); let r = 1; for (let i = n - 1; i >= 0; i--) { const b = this.lee ? 0 : Math.floor((v + 1) / DOS[i]) % 2; r = r * 2 + (i >= n - 2 ? this.bit(k + '+', n * 4 + (i === n - 1 ? 0 : 1 + (r & 1)), 132, b) : this._parte(32768, b)); } return r - 1; }
  signo(k, v) { const m = this.largo(k, Math.abs(v)); return m && this.bit(k + '-', 0, 1, v < 0) ? -m : m; }
  letras(k, s = '', tope = TOPE.letras) { const n = this.largo(k + 'n', s.length); if (n > tope) throw falla('roto'); let r = ''; for (let i = 0; i < n; i++) { const c = this.arbol(k, 7, Math.min(127, s.charCodeAt(i) || 0)); r += String.fromCharCode(c < 127 ? c : this.crudo(16, s.charCodeAt(i) || 0)); } return r; }
  /** Lo que falta para que el que lee caiga adentro del último tramo: los menos bytes que alcancen. Los ceros del final no van, que el que lee los supone. */
  cierra() { for (let n = 1; n <= 4; n++) { const u = DOS[32 - 8 * n], v = Math.ceil(this.a / u) * u; if (v <= this.z) { for (let k = 0; k < n; k++) this.B.push(Math.floor(v / DOS[24 - 8 * k]) % 256); break; } } while (this.B.at(-1) === 0) this.B.pop(); return Uint8Array.from(this.B); }
}

const COSAS = [...TIPOS.slice(0, T.pueblo + 1), 'etapa', ...Object.keys(MEJORAS), ...TIPOS.slice(T.pueblo + 1)], REC = ['c', 'h', 'l'], POR = ['centro', 'pueblos', 'rinde'], HITO = ['etapa', 'pueblo', 'centro', 'pelea'];
const VERBO = /^[a-z]{1,12}$/, par = (a, b) => (a === undefined) === (b === undefined) && (a === undefined || (parte(a, METRO) && parte(b, METRO)));
const id = (v) => Number.isInteger(v) && v >= 0 && v < 1024, parte = (v, m) => Number.isFinite(v) && Number.isInteger(v * m) && Math.abs(v) < 1e5;
/**
 * Más que esto no hay partida que tenga: 24 horas, en todas diez órdenes por segundo, y en un solo paso (que puede ser una pausa larga) miles de órdenes o cientos de veces la tropa entera. Un texto que lo diga dejaría la página dando vueltas o sin memoria:
 * lo que se repite no ocupa casi nada, así que en mil letras entran millones. `rara`: las letras de una orden que va en palabras; la más larga que hay es la lista entera de elegidos.
 */
const TOPE = { pasos: MINUTO * 1440, hitos: 20000, letras: 100000, ordenes: 200000, ids: 4e6, junto: 3000, idsJunto: 60000, rara: 6000 }, hasta = (v, tope) => { if (v > tope) throw falla('roto'); return v; };
/** ¿Se puede escribir corta cada parte? Si no, la orden va en palabras. */
const SIRVE = { i: (o) => Array.isArray(o.ids) && o.ids.every((v, k, L) => id(v) && (!k || v > L[k - 1])), p: (o) => parte(o.x, METRO) && parte(o.z, METRO), o: (o) => parte(o.x, PLANO) && parte(o.z, PLANO) && Math.round(o.x * PLANO) / PLANO === o.x && Math.round(o.z * PLANO) / PLANO === o.z, b: (o) => id(o.blanco), c: (o) => o.cola === undefined || o.cola === true, j: (o) => o.campo === undefined || id(o.campo), t: (o) => typeof o.tipo === 'string', k: (o) => typeof o.k === 'string', e: (o) => o.edif === undefined || id(o.edif), n: (o) => o.n === undefined || id(o.n), s: (o) => typeof o.si === 'boolean', d: (o) => REC.includes(o.de), a: (o) => REC.includes(o.a), f: (o) => parte(o.x2, METRO) && parte(o.z2, METRO),
  y: (o) => VERBO.test(o.v) && (o.ids === undefined || SIRVE.i(o)) && par(o.x, o.z) && par(o.x2, o.z2) && (o.blanco === undefined || id(o.blanco)) && (o.k === undefined || (typeof o.k === 'string' ? VERBO.test(o.k) : id(o.k))) && (o.n === undefined || id(o.n)) };

/** ¿Entra en su forma corta? Con todo lo que lleva en su lugar y nada de más. */
const corta = (o) => !!SUYOS[o.q] && Object.keys(o).every((k) => k === 'q' || SUYOS[o.q].has(k)) && [...LLEVA[o.q]].every((l) => SIRVE[l](o));

/** Uno que se nombró hace poco (un edificio, un blanco) se dice por su lugar en la lista de los últimos. */
function uno(c, e, k, v) { const L = (e[k] ??= []); let i = c.lee ? 0 : L.indexOf(v); i = c.arbol(k, 4, i < 0 ? 15 : i); v = i === 15 ? c.arbol(k + 'x', 4, v >> 6) * 64 + c.crudo(6, v & 63) : L[i]; if (i < 15) L.splice(i, 1); L.unshift(v); if (L.length > 15) L.pop(); return v; }
/** Lo elegido casi siempre es lo mismo que hace un rato, o eso menos los que cayeron: se dice cuál de las últimas listas es y qué cambió. */
function elegidos(c, e, v) {
  const S = e.S; let i = c.lee ? 0 : S.findIndex((s) => s.ids.length === v.length && s.ids.every((x, k) => x === v[k])); const igual = c.bit('ig', e.igual, 2, i >= 0); e.igual = igual;
  if (igual) { i = c.arbol('cual', 4, i); const [s] = S.splice(i, 1); S.unshift(s); return (e.sel = s).ids; }   // la misma lista y no otra igual: nadie las cambia, y con cien mil órdenes iguales no entraban en la memoria
  const esta = new Set(v); i = 15; if (!c.lee) { let m = v.length * 7; S.forEach((s, k) => { let q = 0, en = 0, va = 1; for (const x of s.ids) { const t = esta.has(x) ? 1 : 0; en += t; if (t !== va) q += 4; va = t; } q += (v.length - en) * 7 + s.ids.length * 0.3 + 3; if (q < m) { m = q; i = k; } }); }
  i = c.arbol('de', 4, i); const B = i === 15 ? [] : S[i].ids, r = []; let va = 1; for (const x of B) { va = c.bit('va', va, 2, esta.has(x)); if (va) r.push(x); }
  const mas = c.lee ? [] : v.filter((x) => !B.includes(x)), n = c.largo('mas', mas.length); let a = -1; for (let k = 0; k < n; k++) { a += 1 + c.largo(k ? 'salto' : 'pri', mas[k] - a - 1); r.push(a); } r.sort((x, y) => x - y);
  S.unshift((e.sel = { ids: r, x: S[i]?.x, z: S[i]?.z })); if (S.length > 15) S.pop(); return r;
}
const cosa = (c, v) => { const i = c.arbol('cosa', 6, c.lee ? 0 : COSAS.includes(v) ? Math.min(63, COSAS.indexOf(v)) : 63); return i === 63 ? c.letras('raro', v) : COSAS[i]; };
/** Un lugar se dice por cuánto se corrió del último: de los mismos que se mandan, si ya se los había mandado, o de cualquiera. */
function lugar(c, e, k, o, de, m) { const u = de ?? e[k] ?? { x: 0, z: 0 }, x = Math.round(u.x * m), z = Math.round(u.z * m); o.x = (x + c.signo(k + 'x', Math.round(o.x * m) - x)) / m; o.z = (z + c.signo(k + 'z', Math.round(o.z * m) - z)) / m; e[k] = { x: o.x, z: o.z }; }
const talvez = (c, k, v) => (c.bit(k + '?', 0, 1, v !== undefined) ? c.largo(k, v) : undefined);
const DICE = {
  i: (c, e, o) => { o.ids = elegidos(c, e, o.ids); }, b: (c, e, o) => { o.blanco = uno(c, e, 'b', o.blanco); }, c: (c, e, o) => { if (c.bit('cola', 0, 1, o.cola)) o.cola = true; }, j: (c, e, o) => { const v = talvez(c, 'campo', o.campo); if (v !== undefined) o.campo = v; },
  p: (c, e, o) => { const s = o.ids ? e.sel : null; lugar(c, e, s ? 'p' : 'r', o, s && s.x !== undefined ? s : null, METRO); if (s) { s.x = o.x; s.z = o.z; } }, o: (c, e, o) => lugar(c, e, 'o', o, null, PLANO), f: (c, e, o) => { const p = { x: o.x2, z: o.z2 }; lugar(c, e, 'f', p, o, METRO); o.x2 = p.x; o.z2 = p.z; },
  t: (c, e, o) => { o.tipo = cosa(c, o.tipo); }, k: (c, e, o) => { o.k = cosa(c, o.k); }, e: (c, e, o) => { if (c.bit('e?', 0, 1, o.edif !== undefined)) o.edif = uno(c, e, 'e', o.edif); }, n: (c, e, o) => { const v = talvez(c, 'n', o.n); if (v !== undefined) o.n = v; }, s: (c, e, o) => { o.si = !!c.bit('si', 0, 1, o.si); },
  d: (c, e, o) => { o.de = REC[c.arbol('rec', 2, REC.indexOf(o.de))]; }, a: (c, e, o) => { o.a = REC[c.arbol('rec' + o.de, 2, REC.indexOf(o.a))]; },
  // el verbo, por su lugar entre los últimos que se usaron o con todas las letras; y de cada parte, si está, que se espera según cuál fue el verbo
  y: (c, e, o) => {
    const V = (e.V ??= []); let i = c.lee ? 0 : V.indexOf(o.v); i = c.arbol('yv', 4, i < 0 ? 15 : i); const v = i === 15 ? c.letras('verbo', o.v, 12) : V[i]; if (i < 15) V.splice(i, 1); V.unshift(v); if (V.length > 15) V.pop(); o.v = v; const hay = (k, w) => c.bit('y?' + k, i, 16, w !== undefined);
    if (hay('i', o.ids)) o.ids = elegidos(c, e, o.ids); if (hay('p', o.x)) lugar(c, e, 'y', o, null, METRO); if (hay('l', o.x2)) { const q = { x: o.x2, z: o.z2 }; lugar(c, e, 'y2', q, o.x === undefined ? null : { x: o.x, z: o.z }, METRO); o.x2 = q.x; o.z2 = q.z; }
    if (hay('b', o.blanco)) o.blanco = uno(c, e, 'b', o.blanco); if (hay('k', o.k)) o.k = c.bit('yk#', i, 16, typeof o.k === 'number') ? c.largo('yk', o.k) : cosa(c, o.k); if (hay('n', o.n)) o.n = c.largo('yn', o.n);
  },
};
function orden(c, e, r) {
  const dt = c.largo('t' + e.ritmo, r.n - e.n); e.ritmo = dt < 2 ? 0 : dt < 30 ? 1 : 2; e.n = r.n = e.n + dt; r.b = c.bit('bando', 0, 1, r.b);
  const q = c.arbol('q' + e.q, 5, c.lee ? 0 : corta(r.o) ? CLAVES.indexOf(r.o.q) : RARA); e.q = q; if (q === RARA) { const s = c.letras('raro', c.lee ? '' : JSON.stringify(r.o), TOPE.rara); if (c.lee) r.o = JSON.parse(s); } else { r.o.q = CLAVES[q]; const o = c.lee ? r.o : { ...r.o }; for (const l of LLEVA[o.q]) DICE[l](c, e, o); } return r;
}
/** Lo que se quiere saber sin volver a jugarla: quiénes, cuándo, cómo terminó, la huella de cada minuto y lo importante. Va adelante. */
function cabeza(c, d) {
  const h = (d.cab ??= {}), { bandos = [], semilla, nivel, modo, mapa, marca, cuando, ...mas } = h, sobra = c.lee ? '' : JSON.stringify([bandos.map(({ fac, ...b }) => b), mas]), nada = JSON.stringify([bandos.map(() => ({})), {}]);
  h.modo = c.bit('modo', 0, 1, modo === 'base') ? 'base' : 'arenero'; h.semilla = c.crudo(32, semilla); h.mapa = c.largo('mapa', mapa); h.nivel = c.largo('nivel', nivel); h.marca = c.letras('marca', marca); h.cuando = c.crudo(26, cuando);
  const facs = c.letras('fac', bandos.map((b) => b.fac).join(' ')).split(' '), [bm, m] = c.bit('sobra', 0, 1, sobra !== nada) ? JSON.parse(c.letras('raro', sobra)) : [];
  if (c.lee) { h.bandos = facs.map((fac, k) => ({ ...bm?.[k], fac })); for (const k of Object.keys(m ?? {})) if (!(k in h)) h[k] = m[k]; }   // lo que sobra se suma: no puede pisar lo que ya se leyó
  d.n = hasta(c.largo('pasos', d.n), TOPE.pasos); if (c.bit('fin', 0, 1, d.fin)) { const f = d.fin ?? {}; f.gana = c.arbol('gana', 2, f.gana + 1) - 1; const p = c.arbol('por', 2, POR.indexOf(f.por) + 1); if (p) f.por = POR[p - 1]; d.fin = f; } else d.fin = null; d.huella = c.crudo(32, d.huella);
  const nh = hasta(c.largo('hitos', d.hitos?.length), TOPE.hitos); d.hitos ??= []; let n = 0; for (let k = 0; k < nh; k++) { const x = d.hitos[k] ?? {}; x.n = n += c.largo('hn', x.n - n); x.q = HITO[c.arbol('hq', 2, HITO.indexOf(x.q))]; x.b = c.arbol('hb' + x.q, 2, x.b); x.v = c.largo('hv' + x.q, x.v); d.hitos[k] = x; }
  d.huellas ??= []; for (let k = 0; k <= Math.floor(d.n / MINUTO); k++) d.huellas[k] = c.crudo(16, d.huellas[k]); return hasta(c.largo('ordenes', d.ordenes?.length), TOPE.ordenes);
}
/**
 * ¿Pudo salir de una partida? El control dice que llegó como lo escribieron, no quién lo escribió: el texto es de cualquiera, y lo que traiga se muestra en la pantalla y arma un campo.
 * Las facciones y los niveles que existen los sabe la pantalla (`conoce`, en mando/relato.js); acá, que sean una palabra y un número, y que lo demás esté donde tiene que estar.
 */
const PALABRA = /^[A-Za-z0-9_-]{1,16}$/, entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
function cuerda({ cab: c, n, fin, hitos }) {
  const E = c.ejercito, suma = c.modo === 'base' ? 0 : Object.values(E ?? {}).reduce((a, v) => a + v, 0);
  return c.bandos.length === 2 && c.bandos.every((b) => PALABRA.test(b.fac)) && (c.marca === '' || PALABRA.test(c.marca)) && entero(c.nivel, 1, 9) && (!fin || entero(fin.gana, -1, 1)) && hitos.every((h) => h.n <= n && (h.q === 'pelea' ? h.b === 2 : h.b < (h.q === 'pueblo' && c.propio ? 3 : 2)))   // con leyes un pueblo también puede quedar de nadie
    && (c.propio === undefined || (c.propio === 1 && c.modo === 'base')) && (c.tamano === undefined || entero(c.tamano, 1, 512)) && (c.modo === 'base' || (!!E && typeof E === 'object' && Object.keys(E).every((k) => PALABRA.test(k) && entero(E[k], 0, 512)) && suma > 0 && suma <= 512));
}
/** Las órdenes, de a una. Guarda lo que hace falta para escribir la que sigue, así la partida se puede pedir a cada rato sin volver a empezar. */
class Tira {
  constructor(bytes) { this.c = new Caja(bytes); this.e = { n: 0, q: RARA, ritmo: 2, igual: 0, S: [], sel: null }; this.n = 0; }
  pone(o) { orden(this.c, this.e, o); this.n++; }
  saca() { return orden(this.c, this.e, { n: 0, b: 0, o: {} }); }
  bytes() { const c = Object.create(this.c); c.B = Array.from(this.c.B); return c.cierra(); }
}

const LETRAS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', VALE = new Map([...LETRAS].map((l, k) => [l, k])), JUNTA = 29, SALEN = 39;   // de a 29 bytes, 39 letras: casi todo lo que 62 letras pueden decir. Ni guiones, ni asteriscos, ni rayas: en un chat se vuelven otra cosa
const cuantas = (b) => Math.ceil((b * SALEN) / JUNTA), cuantos = (l) => Math.floor((l * JUNTA) / SALEN);
function aLetras(B) {
  let r = ''; for (let i = 0; i < B.length; i += JUNTA) { const v = Array.from(B.slice(i, i + JUNTA)), n = cuantas(v.length); let s = ''; for (let k = 0; k < n; k++) { let q = 0; for (let j = 0; j < v.length; j++) { q = q * 256 + v[j]; v[j] = Math.floor(q / 62); q %= 62; } s = LETRAS[q] + s; } r += s; } return r;
}
function aBytes(s) { const r = []; for (let i = 0; i < s.length; i += SALEN) { const t = s.slice(i, i + SALEN), v = new Array(cuantos(t.length)).fill(0); for (const l of t) { let q = VALE.get(l); for (let j = v.length - 1; j >= 0; j--) { q += v[j] * 62; v[j] = q % 256; q = Math.floor(q / 256); } if (q) return null; } r.push(...v); } return Uint8Array.from(r); }
/** Cambia con cualquier letra que cambie. */
function control(B) { let h = 2166136261; for (const v of B) { h = Math.imul(h ^ v, 16777619); h ^= h >>> 15; } return h >>> 0; }
const cuatro = (v) => { let s = ''; for (let k = 0; k < 4; k++) { s = LETRAS[v % 62] + s; v = Math.floor(v / 62); } return s; };

/** MAG, el formato, cuántas letras siguen (en cuatro) y las letras: el control, cuánto mide la cabeza, la cabeza y las órdenes. `tira`: las órdenes, si ya se fueron escribiendo. */
export function escribe(d, tira = null) {
  if (!tira) { tira = new Tira(); for (const o of d.ordenes) tira.pone(o); } const c = new Caja(); cabeza(c, d); const A = c.cierra(), B = [A.length >> 8, A.length & 255, ...A, ...tira.bytes()], h = control(B), s = aLetras([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255, ...B]); return NACE + FORMATO + cuatro(s.length) + s;
}
/** `que`: 'nada', no hay ninguna partida ahí · 'formato', es de un juego más nuevo · 'cortado', faltan letras (`hay` de `van`) · 'roto', están todas pero alguna cambió. */
const falla = (que, mas) => Object.assign(new Error(que), { que, ...mas });
/** Lo que dicen las cuatro letras del largo no pasa de acá (la primera es siempre un cero): si dicen más, son otra cosa, o una de ellas cambió. */
const LARGO = 62 * 62 * 62 - 1, CORTITA = 24, NADA_DE = /[^0-9A-Za-z]+/g;
/**
 * Lee un texto pegado de cualquier manera: con lo que venga antes y después, partido en renglones o con espacios en el medio. `sola`: sin las órdenes, que alcanza para la lista y vale aunque la partida sea de otra versión.
 * Puede haber más de un principio (la que llegó cortada y abajo la entera, o alguien que escribió «MAG 1»): vale el primero que cierre. Si no cierra ninguno, el error es el del que más cerca estuvo.
 */
export function lee(texto, sola = false) {
  const T = String(texto); let peor = falla('nada'), puntos = 0, k = 0; const anota = (e, p) => { if (p > puntos) { puntos = p; peor = e; } };
  for (const m of T.matchAll(/M[^0-9A-Za-z]*A[^0-9A-Za-z]*G[^0-9A-Za-z]*(\d)/g)) {
    if (++k > 60) break; if (+m[1] !== FORMATO) { anota(falla(+m[1] > FORMATO ? 'formato' : 'roto'), +m[1] > FORMATO ? 2 : 1); continue; }
    const cola = T.slice(m.index + m[0].length, m.index + m[0].length + 3 * LARGO), s = cola.replace(NADA_DE, ''), van = s.length < 4 ? 0 : [...s.slice(0, 4)].reduce((a, l) => a * 62 + VALE.get(l), 0); if (van > LARGO) { anota(falla('roto'), 1); continue; }
    for (const t of tiras(cola, s, van)) { const D = abre(t); if (D) return entiende(D, sola); }
    const corta = s.length - 4 < van || s.length < 4; anota(corta ? falla('cortado', { hay: Math.max(0, s.length - 4), van }) : falla('roto'), corta ? (van ? 4 : 2) : 3);
  }
  throw peor;
}
/** Las letras que pueden ser: las que siguen, que casi siempre son; si no, sin las palabras cortas del medio, que es lo que queda cuando vino en dos mensajes con quién y cuándo entre uno y otro. */
function* tiras(cola, s, van) {
  if (!van || s.length - 4 < van) return; yield s.slice(4, 4 + van);
  const P = cola.split(NADA_DE).filter(Boolean); let r = P[0], ult = 0; for (let k = 1; k < P.length && r.length - 4 < van; k++) if (P[k].length >= CORTITA) { r += P[k]; ult = k; } const falta = van + 4 - r.length; if (falta <= 0) yield r.slice(4, 4 + van); else for (let k = ult + 1; k < P.length && k < ult + 12; k++) if (P[k].length >= falta) yield (r + P[k]).slice(4, 4 + van);
}
/** De las letras a lo que llevan, si el control da bien. */
function abre(t) { const B = aBytes(t); if (!B || B.length < 7) return null; const D = B.slice(4); return control(D) === B[0] * 16777216 + B[1] * 65536 + B[2] * 256 + B[3] ? D : null; }
/** Una orden que pudo dar alguien: en su momento, de uno de los dos, y con números y palabras donde van. Si se podía cumplir lo dice el núcleo cuando le toca; las que no conoce no las cumple. */
const sana = ({ n, b, o }, tope) => n <= tope && (b === 0 || b === 1) && typeof o?.q === 'string' && (!SUYOS[o.q] || Object.values(o).every((v) => (typeof v === 'number' ? Math.abs(v) < 1e5 : typeof v === 'string' ? v.length <= 40 : Array.isArray(v) ? v.length <= 1024 && v.every((i) => Number.isInteger(i)) : typeof v === 'boolean')));
function entiende(D, sola) {
  try {
    const f = 2 + D[0] * 256 + D[1], d = {}, n = cabeza(new Caja(D.slice(2, f)), d); if (!cuerda(d)) throw falla('roto'); if (sola) return d;
    hasta(n, TOPE.junto + d.n / 2); const T = new Tira(D.slice(f)); d.ordenes = []; let ids = 0, paso = -1, va = 0, vaIds = 0;
    for (let k = 0; k < n; k++) { const r = T.saca(), m = Array.isArray(r.o?.ids) ? r.o.ids.length : 0; if (r.n !== paso) { paso = r.n; va = vaIds = 0; } hasta((ids += m), TOPE.ids); hasta(++va, TOPE.junto); hasta((vaIds += m), TOPE.idsJunto); if (!sana(r, d.n)) throw falla('roto'); d.ordenes.push(r); } return d;
  } catch (e) { throw e.que ? e : falla('roto'); }                             // con el control bien no debería fallar nunca: lo armó alguien a mano
}
