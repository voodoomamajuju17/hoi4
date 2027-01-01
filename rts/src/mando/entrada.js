/**
 * Mouse, trackpad, teclado y dedos: convierte lo que hace la persona en selección, cámara y órdenes.
 *
 *   const entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios });   // edificios: vista/edificios.js, para el fantasma; en el arenero no hace falta
 *   entrada.actualiza(dt)      // una vez por cuadro, antes de camara.actualiza(dt); dt es tiempo real, no el de la partida
 *   marcas.actualiza(alfa, seleccion, entrada.sobre)
 *   entrada.campo              // índice del campo que está bajo el cursor, o -1
 *   entrada.mar, entrada.cruce // donde hay agua: el campo de mar bajo el cursor (índice en P.mares, o -1) y si el clic derecho ahí haría cruzar el agua a lo elegido ('si'), o no puede porque falta el Astillero ('no'), o nada ('')
 *   entrada.suelta()           // al terminar
 *   entrada.propio             // los verbos de la facción (verbo.js), o null si se juega con las reglas de siempre. `vistas`: quién pinta lo que se apunta (vista/propio/todas.js)
 *
 * La orden sale en el mismo evento del mouse: P.orden, marca en el piso y sonido, todo antes del próximo cuadro. Nada espera al paso del núcleo.
 * Se usan eventos de mouse y no de puntero porque con dos botones apretados a la vez los de puntero no avisan el segundo.
 */
import { TALLE } from '../vista/marcas.js';
import { CURSOR } from './cursores.js';
import { di, conDedos } from './dedos.js';
import { F, TIPOS, COBIJO, BARRICADA, UNI, EDI } from '../nucleo/datos.js';
import { atraque, recibe } from '../nucleo/agua/pesca.js';
import { planea, deFrente, vallaEn, resguarda } from '../nucleo/cobijo.js';
import { mudan } from '../nucleo/ordenes.js';
import { libres, pueden, adentroDe, rumboA } from '../nucleo/ocupa.js';
import { deUna, enLinea } from './unico.js';
import { planeaLinea } from '../nucleo/propio/unico.js';
import { esMejora, fichaDe, POR, pc, plu, recursos } from './fichas.js';
import { Verbos } from './verbo.js';
import { sacaDe, obrasDe, teclaEn, conMiedo, comoToma, cuarto, alOtroLado, dondeTapa, cuantoTapa } from './ley.js';
import { frasea, faltan, traba, espera, sobraron, masCampo, paraJuntar, sinObreros, noLePegan, noAlcanza, flojos, lugar as lugarDe, enCalma, CAMPO } from './razones.js';

const MAC = /Mac|iP(hone|ad)/.test(globalThis.navigator?.platform ?? '');
const ARRASTRE = 5, TEMBLOR = 14, LINEA = 16, DOBLE = 340, BORDE = 14;      // píxeles, píxeles, píxeles, milisegundos, píxeles
const PISO = 12, YEMA = 24, DOBLE_TOQUE = 420, VUELTA = 5000, SUELTA = 10;   // a cuántos píxeles de una unidad vale el clic, y a cuántos el dedo, que tapa lo que toca · entre un toque y otro · hasta cuándo otro «Ejército» pasa al montón que sigue, en milisegundos · segundos que se deja tranquila la vista del que sólo mira después de moverla
const LETRA = { a: 'avanzar', m: 'mover', s: 'parar', g: 'guardia', x: 'dispersar', q: 'todas', p: 'pausa', w: 'grupo', y: 'mejorar' };
const DE_BASE = { o: 'obrero', '.': 'obrero', c: 'centro', b: 'construir', z: 'campana', Delete: 'demoler', Backspace: 'quitar' };   // sólo cuando hay base
const TECLA = { ' ': 'aviso', Home: 'ejercito', h: 'ejercito', Pause: 'pausa', F2: 'lento', F3: 'rapido', F1: 'teclas', '?': 'teclas', Escape: 'escape' };
const FLECHA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const EN_PUNTO = new Set(['avanzar', 'mover', 'atacar']), GESTO = 4;     // las que después piden un clic en el campo
const CON_LUGAR = new Set(['mover', 'atacar', 'avanzar', 'juntar', 'construir', 'ayudar']);

export class Entrada {
  constructor(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios, vistas = null }) {
    Object.assign(this, { canvas, P, camara, seleccion, marcas, sonido, hud, edificios, vistas, mapa: mapa ?? P.mapa ?? camara.mapa }); this.base = P.modo === 'base';
    this.px = this.py = this.hora = 0; this.adentro = false; this.encima = false;       // encima: el cursor está sobre el campo y no sobre la barra
    this.uno = this.campo = this.mar = -1; this.cruce = ''; this.previa = null;   // unidad (o edificio), campo y campo de mar bajo el cursor, y si lo elegido tendría que cruzar el agua para llegar ahí; las que tomaría la caja
    this.obra = null; this.tocada = false; this.segura = null;              // edificio que se está por ubicar; si sonó la campana; demolición a medio confirmar
    this.dedo = null; this.conDedo = false; this.dichoFlojo = new Set(); this.ultMonton = { i: -1, t: -1e9 };   // el dedo que está apoyado; si está ubicando un edificio; contra qué ya se dijo que esa tropa no sirve; el último montón que se fue a ver
    this.modo = null; this.izq = this.der = this.medio = null; this.teclas = new Set(); this.mayus = false;
    this.ultClic = { t: -1e9, tipo: -1, x: 0, y: 0 }; this.ultGrupo = { n: -1, t: -1e9 }; this.empuje = 0; this.rueda = { t: -1e9, dedos: false }; this.toques = new Map();
    this.propio = P.conLey ? new Verbos(this) : null; this.quita = []; this._ata();
  }
  get sobre() { return this.previa ?? this.uno; }
  get mio() { return this.seleccion.bando; }

  _ata() {
    const on = (o, e, f, op) => { const g = f.bind(this); o.addEventListener(e, g, op); this.quita.push(() => o.removeEventListener(e, g, op)); };
    on(this.canvas, 'mousedown', this._baja); on(window, 'mousemove', this._mueve); on(window, 'mouseup', this._sube);
    on(window, 'contextmenu', (e) => { if (!e.target.closest?.('textarea,input')) e.preventDefault(); });
    on(this.canvas, 'wheel', this._rueda, { passive: false });
    on(document.documentElement, 'mouseleave', () => { this.adentro = this.encima = false; });
    on(window, 'keydown', this._tecla); on(window, 'keyup', this._suelta);
    on(window, 'blur', this.olvida); on(document, 'visibilitychange', this.olvida);
    for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) on(this.canvas, n, this._dedos, { passive: false });
  }
  suelta() { this.quita.forEach((f) => f()); this.quita = []; this.olvida(); this.obra = null; this._sinFantasma(); this.marcas.campo?.(-1); this.canvas.style.cursor = ''; }

  /** Pérdida de foco: ninguna tecla ni botón puede quedar trabado. */
  olvida() {
    this.teclas.clear(); this._mayus(false); this.izq = this.der = this.medio = null; this.previa = null; this.adentro = false; this.empuje = 0; this.toques.clear();
    this.dedo = null; this.conDedo = false; this.marcas.caja(); this.marcas.formacion(null); this.propio?.olvida();
  }
  _mayus(si) { if (si !== this.mayus) { this.mayus = si; this.marcas.cola(si); } }
  _lugar(e) { this.hora = e.timeStamp; const r = this.canvas.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; this.ancho = r.width; this.alto = r.height; }

  /* ---------- qué hay abajo del cursor */
  /** Rumbos de la pantalla sobre el suelo (los de la cámara: medidos entre dos puntos del piso, una loma los tuerce) y píxeles por metro ahí en el medio. */
  _escala() {
    const w = this.ancho || this.canvas.clientWidth, h = this.alto || this.canvas.clientHeight, c = this.camara, a = c.suelo(w / 2 - 60, h / 2), b = c.suelo(w / 2 + 60, h / 2), g = c.giro; this.ancho = w; this.alto = h;
    if (a && b) this.ppm = 120 / (Math.hypot(b.x - a.x, b.z - a.z) || 1); this.ppm ||= 8;
    this.der_ = { x: -Math.cos(g), z: Math.sin(g) }; this.ade_ = { x: this.der_.z, z: -this.der_.x };   // adelante: derecha girada un cuarto de vuelta (visto desde arriba, con x a la izquierda cuando se mira a +z)
  }
  _pantalla(id, sube = 0.45) { const P = this.P, k = TALLE[P.tipo[id]], y = this.marcas._pies(id, P.x[id], P.z[id]); return this.camara.pantalla(P.x[id], y + k.alto * sube, P.z[id]); }
  /** A cuánto está ese punto de una unidad: hasta 1 es adentro de lo que ocupa en la pantalla, que nunca se cuenta más chica que `piso`. */
  _lejos(id, px, py, piso) { const c = this._pantalla(id), k = TALLE[this.P.tipo[id]], m = this.ppm; return Math.hypot((px - c.x) / Math.max(piso, k.r * 0.95 * m), (py - c.y) / Math.max(piso, (k.r * 0.55 + k.alto * 0.45) * m)); }
  /** Lo que hay bajo un punto, o -1: la unidad y, si no hay ninguna, el edificio. `quiere`: 'propia' o 'enemiga' gana cuando hay dos encimadas. */
  bajo(px, py, quiere) {
    const s = this.camara.suelo(px, py); if (!s) return -1; if (!this.ppm) this._escala();
    const P = this.P, m = this.ppm, piso = this.dedo ? YEMA : PISO; let mejor = -1, dm = 1.2;
    const cerca = P.cerca(s.x, s.z, 10 + 16 / m); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && F.clase[P.tipo[i]] === 2 && !cerca.includes(i)) cerca.push(i);   // lo que vuela se dibuja lejos del suelo que tiene abajo: se mide sólo en la pantalla
    for (const id of cerca) {
      if (!P.vivo[id] || F.edif[P.tipo[id]] || P.oficio?.[id] === 3 || P.oficio?.[id] === 5 || !this.seleccion.ve(id)) continue; const propia = P.bando[id] === this.mio;
      const d = this._lejos(id, px, py, piso) - (quiere && (quiere === 'propia') === propia ? 0.25 : 0);
      if (d < dm) { dm = d; mejor = id; }
    }
    return mejor >= 0 ? mejor : this.edificioEn(px, py, s);
  }
  /** El edificio bajo un punto, o -1. Se sigue al rayo del cursor desde arriba: vale tocar el techo o una pared, y si hay dos gana el que está adelante. */
  edificioEn(px, py, s = this.camara.suelo(px, py)) {
    const P = this.P, o = this.camara.cam?.position; if (!P.edis || !s || !o) return -1; let mejor = -1, ya = -1;
    for (const L of [...P.edis, P.sitios]) for (const id of L) {
      const t = P.tipo[id], h = F.radio[t]; if (!P.vivo[id] || (P.escondidos && !this.seleccion.ve(id)) || Math.abs(P.x[id] - s.x) > 40 || Math.abs(P.z[id] - s.z) > 40) continue; const al = Math.max(1, TALLE[t].alto * Math.max(0.2, P.obra?.[id] ?? 1));
      for (let y = al; y >= 0; y -= al / 8) { if (y <= ya) break; const k = y / (o.y - s.y), x = s.x + (o.x - s.x) * k, z = s.z + (o.z - s.z) * k; if (Math.abs(x - P.x[id]) <= h && Math.abs(z - P.z[id]) <= h) { mejor = id; ya = y; break; } }
    }
    for (let y = 1.6; mejor < 0 && y >= 0; y -= 0.4) { const k = y / (o.y - s.y); mejor = vallaEn(P, s.x + (o.x - s.x) * k, s.z + (o.z - s.z) * k, 0.5); }   // las barricadas van giradas, y son bajas
    return mejor;
  }
  /** El campo que está en ese lugar, o -1. Los agotados no cuentan, y las huertas se tocan por su edificio. */
  campoEn(x, z, margen = 1.5) { let m = -1, d = 0; (this.P.campos ?? []).forEach((c, j) => { const e = c.r + margen - Math.hypot(c.x - x, c.z - z); if (c.q > 0 && !(c.huerta >= 0) && e > d) { d = e; m = j; } }); return m; }
  /** Lo mismo en el mar: el campo de `P.mares` que está en ese lugar, o -1. Con `vacios`, también los que ya no tienen nada (para decir qué eran). */
  marEn(x, z, margen = 2, vacios = false) { let m = -1, d = 0; (this.P.mares ?? []).forEach((c, j) => { const e = c.r + margen - Math.hypot(c.x - x, c.z - z); if ((vacios || c.q > 0) && e > d) { d = e; m = j; } }); return m; }
  /** ¿Ahí navega un barco? Se mira la red del mar tal como está, sin pedirle un camino: un camino pedido desde la pantalla le cambiaría la partida al que después la vuelve a ver. */
  /** Para el radar, donde no se le acierta a un campo de mar: si hay barcos o un Astillero elegidos y el punto cae a `margen` metros de uno, el punto es el campo. */
  alMar(p, margen) { const s = this.seleccion; if (!this.P.mares?.length || !(s.soloBarcos || (s.edificio >= 0 && F.muelle[this.P.tipo[s.edificio]]))) return p; const j = this.marEn(p.x, p.z, margen); return j < 0 ? p : { x: this.P.mares[j].x, z: this.P.mares[j].z }; }
  _navega(x, z) { const N = this.P.mar; if (!N || Math.abs(x) >= N.borde || Math.abs(z) >= N.borde) return false; return N.zona[0][N.celdaDe(x, z)] === N.mayor[0]; }
  /**
   * Si para llegar a ese punto lo elegido tiene que cruzar el agua: '' no (o no hay agua, o es todo de volar), 'si' cruza, 'no' tendría que cruzar y su bando todavía no sabe (falta el Astillero).
   * Cruza si el punto es agua, o tierra de otra zona que la de donde está: por tierra, si se llega, va por tierra. Sale de las zonas de la red, que no cambian con preguntar.
   */
  _cruza(x, z) {
    const P = this.P, A = this.mapa?.agua, N = P.nav; if (!A || !P.anf || Math.abs(x) >= N.borde || Math.abs(z) >= N.borde) return ''; const i = this._deTierra(); if (i < 0 || F.anfibio[P.tipo[i]]) return '';
    const c = F.cr[P.tipo[i]], k = N.celdaDe(x, z), puede = P.cruza[this.mio] ? 'si' : 'no'; if (A.flota[k]) return puede; const zd = N.zona[c][k]; if (!zd || !P.pisa(c, k)) return '';   // una piedra, un bolsón: ahí no va nadie, cruce o no
    if (P.flota[i]) return puede; const q = N.apoyo(c, P.x[i], P.z[i]); return q < 0 || N.zona[c][q] === zd ? '' : puede;
  }
  /** Uno de lo elegido que va por tierra (ni vuela ni es barco), o -1. */
  _deTierra() { const P = this.P, s = this.seleccion; if (s.edificio >= 0) return -1; for (const o of s.ids) if (F.clase[P.tipo[o]] < 2 && !s.barco(o) && !F.anfibio[P.tipo[o]]) return o; return -1; }
  /** Propias dentro de un rectángulo de la pantalla (con la mitad del cuerpo alcanza). Edificios no: para esos está `aLaVista`. */
  dentro(x0, y0, x1, y1) {
    const P = this.P, v = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), m = this.ppm || 8;
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === this.mio && !F.edif[P.tipo[i]]) { const s = this._pantalla(i), h = TALLE[P.tipo[i]].r * 0.5 * m; if (s.z <= 1 && s.x > a - h && s.x < b + h && s.y > c - h && s.y < d + h) v.push(i); }
    return v;
  }
  /** Edificios propios con el medio adentro de la pantalla. */
  aLaVista() { const P = this.P, w = this.ancho, h = this.alto; return [...(P.edis?.[this.mio] ?? []), ...(P.vallas?.[this.mio] ?? []), ...(P.sitios ?? []).filter((i) => P.bando[i] === this.mio)].filter((i) => { const s = this.camara.pantalla(P.x[i], this.mapa.alto(P.x[i], P.z[i]), P.z[i]); return s.z <= 1 && s.x > 0 && s.x < w && s.y > 0 && s.y < h; }); }
  visibles() { return this.dentro(0, 0, this.ancho || this.canvas.clientWidth, this.alto || this.canvas.clientHeight); }
  _cerrado(x, z) { const m = this.mapa; if (!m?.paso) return false; const i = Math.floor((x + m.medio) / m.celda), j = Math.floor((z + m.medio) / m.celda); return i < 0 || j < 0 || i >= m.n || j >= m.n || m.paso[j * m.n + i] === 2; }

  /* ---------- órdenes */
  /** Orden al núcleo, marca y sonido, en ese orden y en el mismo cuadro. Lo que sobra en el pedido (campo, tipo) pasa derecho. */
  ordena(q, { x = 0, z = 0, blanco = -1, cola = false, ...mas } = {}, ids = this.seleccion.edificio < 0 ? this.seleccion.lista() : []) {
    if (!ids.length) { this.sonido?.ui?.('error'); this.hud?.aviso?.('elegi'); return false; }
    if (this.P.orden(this.mio, { q, ids, x, z, blanco, cola, ...mas }) === false && this.P.no) return this._no(this.P.no, { q, salida: q !== 'juntar' ? '' : this.P.no === 'ocupado' ? masCampo(this.P, this.mio) : paraJuntar(this.P, this.mio, this.P.campos[mas.campo]) });
    const c = CON_LUGAR.has(q) ? { x, z } : this.seleccion.centro(), luego = this.propio && this.P.luego ? frasea(this.P.luego, this.propio._d(null)) : '';
    this.marcas.orden(q, c.x, c.z, blanco); this.sonido?.ui?.(q); if (luego) { this.hud?.aviso?.('luego', luego, c.x, c.z, null, 'ambar'); return true; } this.hud?.dice?.(q, ids);   // la que queda para después no se contesta con un «voy»
    if (q === 'atacar' && blanco >= 0) { let no = noAlcanza(this.P, ids, blanco); const t = this.P.tipo[blanco]; if (!no && !this.dichoFlojo.has(t)) { no = flojos(this.P, ids, blanco); if (no) this.dichoFlojo.add(t); } if (no) this.hud?.aviso?.('sinpegar', no, x, z); } return true;   // la orden va igual: llegan y pelean con lo que haya; pero que se sepa
  }
  /** Van soldados a un pueblo vacío y su facción no los toma así: se dice una vez, que después está el rótulo. Lo sabe porque `propio.pueblo` contesta otra cosa si hay tropa. */
  _noToma(p) { const P = this.P, t = P.conLey ? comoToma(P, this.mio, p, true) : ''; if (!t || this.dichoFlojo.has('toma') || t === comoToma(P, this.mio, p)) return; this.dichoFlojo.add('toma'); this.hud?.aviso?.('sinpegar', t, P.x[p], P.z[p]); }
  /** No se pudo: suena y lo dice. `no` es una clave del núcleo o ya la frase. */
  _no(no, d = {}) { const s = this.sonido; if (s?.no) s.no(d.falta?.[0]?.[0] ?? d.clave ?? no); else s?.ui?.('error'); if (d.falta?.length) this.hud?.falta?.(d.falta.map((x) => x[0])); this.hud?.aviso?.('no', no.includes(' ') ? no : frasea(no, { eco: this.P.eco?.[this.mio], ...(this.propio ? { fac: this.P.bandos[this.propio.b].fac, en: this.P.noEn, datos: this.P.noDatos } : {}), ...d })); return false; }
  /**
   * Una orden dada con un clic, sobre el campo o el radar. `modo` null es el clic derecho común.
   * Con gente mezclada, cada uno hace lo suyo: la tropa ataca o se arrima, y los obreros juntan, levantan o reparan.
   */
  apunta(modo, x, z, blanco = -1, cola = false, campo = -1) {
    const P = this.P, s = this.seleccion; if (s.edificio >= 0) return this.reune(x, z, campo); if (s.soloBarcos) return this._barcos(modo, x, z, blanco, cola);
    const obr = s.obreros(), tropa = obr.length ? s.lista().filter((i) => !s.obrera(i)) : s.lista(), va = modo === 'avanzar' || modo === 'atacar' ? 'avanzar' : 'mover';
    if (blanco >= 0 && modo !== 'mover') {
      const de = P.bando[blanco], l = { x: P.x[blanco], z: P.z[blanco] };
      if (de !== this.mio && de !== 2) return tropa.length || !obr.length ? this.ordena('atacar', { ...l, blanco, cola }, tropa) : this._no('Los obreros no pelean');
      if (F.entran[P.tipo[blanco]] && (de === 2 || P.obra[blanco] >= 1)) {     // un lugar vacío o propio: la gente de a pie entra; las máquinas y los que no caben se arriman
        const van = pueden(P, this.mio, s.lista()); if (libres(P, blanco) < 1 && van.length) return this._no('lleno', { q: 'ocupar' }); return van.length ? this.ordena('ocupar', { ...l, blanco, cola }) : this.ordena(va, { ...this._alLado(blanco), cola });
      }
      if (F.edif[P.tipo[blanco]]) {                                          // un pueblo vacío se toma parándose al lado; lo propio se ayuda, se trabaja o se cuida
        const lado = this._alLado(blanco), huerta = P.campos?.findIndex((c) => c.huerta === blanco) ?? -1; let ok = false;
        if (obr.length) ok = de === 2 ? this.ordena('mover', { ...lado, cola }, obr) : P.obra[blanco] < 1 || P.hp[blanco] < P.hpMax[blanco] - 0.5 ? this._ayuda({ ...l, blanco, cola }, obr) : huerta >= 0 ? this._junta({ ...l, campo: huerta, cola }, obr) : this.ordena('mover', { ...lado, cola }, obr);
        if (tropa.length) { ok = this.ordena(va, { ...lado, cola }, tropa); if (ok && de === 2 && tropa.every((i) => s.pelea(i))) this._noToma(blanco); } return ok;
      }
    }
    if (campo >= 0 && obr.length && modo !== 'mover') { const ok = this._junta({ x, z, campo, cola }, obr); return tropa.length ? this.ordena(va, { x, z, cola }, tropa) : ok; }
    return this.ordena(va, { x, z, cola });
  }
  /**
   * Lo mismo con barcos. Sobre un campo de mar, los pesqueros van a pescar ahí; sobre un Astillero propio (o el faro), al muelle: ahí descargan, y quietos al lado del Astillero se arreglan. En el agua, navegan.
   * Un barco no sale del agua: el clic en tierra no manda nada y lo dice. El Pesquero no pelea.
   */
  _barcos(modo, x, z, blanco, cola) {
    const P = this.P, s = this.seleccion, pes = s.pesqueros(), arm = s.lista().filter((i) => s.pelea(i)), va = modo === 'avanzar' || modo === 'atacar' ? 'avanzar' : 'mover';
    if (blanco >= 0 && modo !== 'mover') {
      const de = P.bando[blanco]; if (de !== this.mio && de !== 2) return arm.length ? this.ordena('atacar', { x: P.x[blanco], z: P.z[blanco], blanco, cola }, arm) : this._no(`Los ${POR.pesq.pl.toLowerCase()} no pelean`);
      if (F.edif[P.tipo[blanco]] && recibe(P, this.mio, blanco)) {             // al muelle
        const N = P.mar, k = atraque(P, blanco), roto = F.muelle[P.tipo[blanco]] === 1 && s.lista().some((i) => P.hp[i] < P.hpMax[i] - 0.5); if (!this.ordena('mover', { x: N.cx(k), z: N.cz(k), cola })) return false;
        if (roto) this.hud?.aviso?.('repara', `Quietos al lado del ${EDI.astillero.n}, se arreglan solos`); return true;
      }
      x = P.x[blanco]; z = P.z[blanco];
    }
    const j = modo === 'mover' ? -1 : this.marEn(x, z); if (j >= 0 && pes.length) return this._pesca(j, pes, cola);
    if (!this._navega(x, z) && this.marEn(x, z, 2, true) < 0) return this._no('Un barco no sale del agua');   // el casco hundido de un pecio tampoco se navega, pero ahí se entiende: va hasta el borde
    return this.ordena(va, { x, z, cola });
  }
  /** A pescar a ese campo de mar. Los que no entran van solos a otro igual, o a cualquiera: se dice, que si no parece que no hicieron caso. */
  _pesca(j, pes, cola) {
    const P = this.P, c = P.mares[j]; if (P.orden(this.mio, { q: 'pescar', ids: pes, campo: j }) === false) return this._no(P.no || 'nada', { q: 'pescar' });
    this.marcas.orden('juntar', c.x, c.z); this.sonido?.ui?.('juntar'); this.hud?.dice?.('juntar', pes); const van = pes.filter((i) => P.marDe[i] === j).length; if (van < pes.length) this.hud?.aviso?.('sobran', van ? `${van === 1 ? 'Entró uno' : `Entraron ${van}`} en ${CAMPO[c.clase].en}: ${pes.length - van === 1 ? 'el otro va' : 'los otros van'} a pescar a otro lado` : `${CAMPO[c.clase].n}: no entra nadie más. Van a pescar a otro lado`, c.x, c.z); return true;
  }
  /** A levantar o a reparar. Al que acaban de golpear no se lo puede reparar enseguida: si no se dice, parecen quedarse parados al lado. */
  _ayuda(d, obr) { const P = this.P, s = P.obra[d.blanco] < 1 ? 0 : enCalma(P, d.blanco); if (!this.ordena('ayudar', d, obr)) return false; if (s > 0) this.hud?.aviso?.('repara', `Se puede reparar en ${s} s, si no le vuelven a pegar`); return true; }
  /** A juntar. Los que no entran en ese campo ni en otro igual siguen con lo suyo sin que el núcleo diga nada: se cuentan acá y se avisa. */
  _junta(d, obr) {
    const P = this.P, k = P.campos[d.campo].k; if (!this.ordena('juntar', d, obr)) return false; if (d.cola) return true;
    const van = obr.filter((i) => P.campoDe_[i] === d.campo).length, quedan = obr.filter((i) => P.campos[P.campoDe_[i]]?.k !== k).length; if (van && quedan) this.hud?.aviso?.('sobran', sobraron(van, quedan), P.campos[d.campo].x, P.campos[d.campo].z); return true;
  }
  /** El punto pegado a un edificio, del lado del que viene lo elegido. */
  _alLado(id) { const P = this.P; if (F.linea[P.tipo[id]]) return { x: P.x[id] - P.sen[id] * 1.9, z: P.z[id] - P.cos[id] * 1.9 }; const c = this.seleccion.centro() ?? { x: 0, z: 0 }, h = F.radio[P.tipo[id]] + 3.5, dx = c.x - P.x[id], dz = c.z - P.z[id], k = h / Math.max(0.01, Math.abs(dx), Math.abs(dz)); return Math.max(Math.abs(dx), Math.abs(dz)) < h + 6 ? { x: c.x, z: c.z } : { x: P.x[id] + dx * k, z: P.z[id] + dz * k }; }

  /* ---------- la base: levantar, encargar, reunir */
  /** Adónde va lo que sale de los edificios elegidos; sobre un campo, los obreros salen derecho a trabajar. */
  reune(x, z, campo = -1) {
    if (this.seleccion.edificios.some((e) => F.muelle[this.P.tipo[e]])) {   // del Astillero salen barcos: el punto va en el agua. El Pesquero sale a pescar solo, y lo único que se le elige es en qué campo
      const j = this.marEn(x, z), c = this.P.mares[j], armados = this.seleccion.edificios.some((e) => sacaDe(this.P, this.mio, e).some((k) => UNI[k]?.arma)); campo = -1;
      if (c) { x = c.x; z = c.z; } else if (!this._navega(x, z)) return this._no(`El punto de reunión del ${EDI.astillero.n} va en el agua`); else if (!armados) return this._no(`Los ${POR.pesq.pl.toLowerCase()} salen a pescar solos. Para elegirles dónde, marcá un campo de mar`);
    }
    let n = 0, no = ''; for (const edif of this.seleccion.edificios) if (this._saca(edif)) { if (this.P.orden(this.mio, { q: 'reunion', edif, x, z, campo }) !== false) n++; else no = this.P.no; }
    if (!n) return no ? this._no(no) : false; this.marcas.orden('reunion', x, z); this.sonido?.ui?.('reunion'); return true;
  }
  /** ¿De ahí sale gente? */
  _saca(edif) { return sacaDe(this.P, this.mio, edif).some((k) => UNI[k]); }
  /** El obrero que conviene sacar de lo suyo: uno sin trabajo o, si no hay, el que esté más cerca de lo que se mira. */
  _peon() {
    const P = this.P, s = this.seleccion, f = this.camara.foco, libre = new Set(s.libres()); let m = -1, d = Infinity;
    for (const i of s._las((i) => s.obrera(i))) { const e = Math.hypot(P.x[i] - f.x, P.z[i] - f.z) + (libre.has(i) ? 0 : 60) + (P.oficio[i] === 2 ? 200 : 0); if (e < d) { d = e; m = i; } } return m;
  }
  /** El obrero que eligió el juego y no la persona, y que ya está levantando algo: para otra obra va uno distinto. Si no, encargar dos cosas seguidas deja la primera por la mitad, sin nadie. */
  _ocupado() { const P = this.P, i = this.peon ?? -1, s = this.seleccion; return s.n === 1 && s.ids.has(i) && P.oficio[i] === 2 && P.obra[P.tarea[i]] < 1; }
  /** Elige al que va a construir. Con `ocupado`, sólo si aparece uno que no esté en otra obra. */
  _ponPeon(ocupado) { const i = this._peon(); if (i < 0) return this._no(sinObreros(this.P, this.mio) || 'No te quedan obreros'); if (!ocupado || this.P.oficio[i] !== 2) this.seleccion.pon([(this.peon = i)]); return true; }
  /** De los elegidos, los Antitanques se vuelven Antiaéreos, hasta donde alcance la plata. */
  mejora() {
    const P = this.P, ids = this.seleccion.lista(), n = mudan(P, this.mio, ids).length; if (!n) return this._no(ids.some((i) => P.muda[i] > 0) ? 'Ya se están volviendo antiaéreos' : `Elegí ${POR.at.pl}: ellos se vuelven ${POR.aer.pl}`);
    const no = traba(P, this.mio, { q: 'mejorar', ids }); if (no) return this._no(no.largo, { clave: no.clave, falta: no.clave === 'plata' ? Object.entries(no.falta) : null });
    if (P.orden(this.mio, { q: 'mejorar', ids }) === false) return this._no(P.no || 'nada', { k: 'aer' }); const van = n - mudan(P, this.mio, ids).length, c = this.seleccion.centro(); this.sonido?.ui?.('encarga'); this.hud?.yaPanel?.(); this.marcas.orden('guardia', c.x, c.z);
    this.hud?.aviso?.('muda', van < n ? `Alcanzó para ${van} de ${n}` : `${plu(van, 'Antitanque se vuelve antiaéreo', 'Antitanques se vuelven antiaéreos')}. No vuelven atrás`, c.x, c.z); return true;
  }
  /** Empieza a ubicar un edificio: el fantasma sigue al cursor hasta que se hace clic. */
  construye(tipo) {
    const P = this.P, s = this.seleccion; if (!this.base) return false; if (this.obra?.tipo === tipo) return this._modo(null);
    const ya = this._ocupado(); if ((ya || !s.obreros().length) && !this._ponPeon(ya)) return false;
    const t = traba(P, this.mio, tipo === 'barricada' ? { q: tipo } : enLinea(P, this.mio, tipo) ? { q: 'linea', tipo, ids: s.obreros() } : { q: 'construir', tipo, ids: s.obreros() }); if (t) { this._modo(null); return this._no(t.largo, { clave: t.clave, falta: t.clave === 'plata' ? Object.entries(t.falta) : null }); }
    this._modo(null); this.obra = { tipo, hechas: 0, x: NaN, z: NaN, t: -1e9, no: '', falta: [] }; this._modo('construir'); this.sonido?.ui?.('boton'); this._fantasma(true); return true;
  }
  /** El edificio por ubicar, pegado a la grilla. Que quepa se pregunta sólo al cambiar de celda, o cada tanto por si algo se corrió. */
  _fantasma(ya = false) {
    const o = this.obra, P = this.P; if (!o) return; const s = this.conDedo || (this.encima && this.adentro && !this.medio) ? this.camara.suelo(this.px, this.py) : null;
    if (!s) return this._sinFantasma(); if (o.tipo === 'barricada') return this._fantasmaValla(s, ya); if (enLinea(P, this.mio, o.tipo)) return this._fantasmaLinea(s, ya);
    const p = o.de ?? s, a = P.ajusta(o.tipo, p.x, p.z), t = performance.now();
    if (ya || a.x !== o.x || a.z !== o.z || t - o.t > 250) { Object.assign(o, a, { t }); const lugar = P.cabe(this.mio, o.tipo, a.x, a.z); o.falta = faltan(P.eco[this.mio].r, P.cuesta(this.mio, o.tipo)); o.no = lugar || (o.falta[0]?.[0] ?? ''); o.dato = o.no ? null : lugarDe(P, this.mio, o.tipo, a.x, a.z); }   // la plata puede acabarse con el fantasma en la mano
    const arco = F.arco[TIPOS.indexOf(o.tipo)] > 0; if (arco) { const c = this._apunta(o, s), h = P.mapa.bases[1 - this.mio]; Object.assign(o, c ? { x2: c.x, z2: c.z } : { x2: undefined, z2: undefined }); o.mira = rumboA(o.x, o.z, c?.x ?? h.x, c?.z ?? h.z); }
    const q = { tipo: o.tipo, bando: this.mio, x: o.x, z: o.z, no: o.no, mira: o.mira }; this.edificios?.fantasma?.(q); this.marcas.ubica?.(q); this.hud?.rotulo?.(o.no ? frasea(o.no, { k: o.tipo, falta: o.falta, ...(this.propio ? { fac: P.bandos[this.mio].fac, datos: P.noDatos } : {}) }) : o.dato?.t ?? null, this.px, this.py, o.no ? true : o.dato?.bien ? 'bien' : 'ojo', this.conDedo);
  }
  /** A dónde mira lo que se está poniendo, si ya se arrastró lo suficiente como para que se entienda; si no, null, y mira a la casa del otro. */
  _apunta(o, s) { return o.de && Math.hypot(s.x - o.de.x, s.z - o.de.z) > GESTO ? { x: cuarto(s.x), z: cuarto(s.z) } : null; }
  /** La barricada es una línea: de donde se apretó hasta el cursor, o un tramo solo ahí mismo. Mira para el lado del enemigo; `da`, la da vuelta. */
  _fantasmaValla(s, ya) {
    const o = this.obra, P = this.P, b = this.mio, e = P.mapa.bases[1 - b], a = o.de, t = performance.now(), M = BARRICADA.largo / 2; let l;
    if (a && Math.hypot(s.x - a.x, s.z - a.z) > 4) l = { x: a.x, z: a.z, x2: s.x, z2: s.z }; else { const c = a ?? s, d = Math.hypot(e.x - c.x, e.z - c.z) || 1, ux = ((e.z - c.z) / d) * M, uz = (-(e.x - c.x) / d) * M; l = { x: c.x - ux, z: c.z - uz, x2: c.x + ux, z2: c.z + uz }; }
    l = deFrente(l, e.x, e.z); if (o.da) l = { x: l.x2, z: l.z2, x2: l.x, z2: l.z }; for (const k in l) l[k] = cuarto(l[k]);
    if (ya || ['x', 'z', 'x2', 'z2'].some((k) => l[k] !== o[k]) || t - o.t > 250) { Object.assign(o, l, { t }); const q = (o.plan = planea(P, b, l)), mal = q.L.find((x) => x.no)?.no; o.no = q.no; o.falta = 'chl'.includes(q.no || '-') ? faltan(P.eco[b].r, P.cuesta(b, 'barricada')) : []; o.dato = q.no ? null : { t: `${mal ? `${q.n} de ${q.L.length} tramos` : plu(q.n, 'tramo', 'tramos')}: ${recursos(q.$, this.propio && P.bandos[b].fac)}${mal ? `. ${'chl'.includes(mal) ? 'No alcanza para más' : frasea(mal, { k: o.tipo })}` : ''}`, bien: !mal }; }
    this.edificios?.fantasma?.({ tipo: o.tipo, bando: b, L: o.plan.L }); this.marcas.ubica?.({ tipo: o.tipo, L: o.plan.L, no: o.no }); this.hud?.rotulo?.(o.no ? frasea(o.no, { k: o.tipo, falta: o.falta }) : o.dato.t, this.px, this.py, o.no ? true : o.dato.bien ? 'bien' : 'ojo', this.conDedo);
  }
  /** Lo de una facción que se pone arrastrando (`linea`, en su ley): van uno al lado del otro sobre la grilla, desde donde se apretó hasta el cursor. */
  _fantasmaLinea(s, ya) {
    const o = this.obra, P = this.P, b = this.mio, a = o.de ?? s, t = performance.now(), fac = this.propio && P.bandos[b].fac, l = { x: cuarto(a.x), z: cuarto(a.z), x2: cuarto(s.x), z2: cuarto(s.z) };
    if (ya || ['x', 'z', 'x2', 'z2'].some((k) => l[k] !== o[k]) || t - o.t > 250) { Object.assign(o, l, { t }); const q = (o.plan = planeaLinea(P, b, o.tipo, l)), mal = q.L.find((x) => x.no)?.no, f = fichaDe(fac, TIPOS.indexOf(o.tipo)); o.no = q.no; o.falta = 'chl'.includes(q.no || '-') ? faltan(P.eco[b].r, P.cuesta(b, o.tipo)) : []; o.dato = q.no ? null : { t: `${mal ? `${q.n} de ${q.L.length} ${f.pl.toLowerCase()}` : plu(q.n, f.n.toLowerCase(), f.pl.toLowerCase())}: ${recursos(q.$, fac)}${mal ? `. ${'chl'.includes(mal) ? 'No alcanza para más' : frasea(mal, { k: o.tipo, fac, datos: P.noDatos })}` : ''}`, bien: !mal }; }
    this.edificios?.fantasma?.({ tipo: o.tipo, bando: b, L: o.plan.L }); this.marcas.ubica?.({ tipo: o.tipo, L: o.plan.L, no: o.no }); this.hud?.rotulo?.(o.no ? frasea(o.no, { k: o.tipo, falta: o.falta, fac, datos: P.noDatos }) : o.dato.t, this.px, this.py, o.no ? true : o.dato.bien ? 'bien' : 'ojo', this.conDedo);
  }
  /** Con los dedos, hasta que se toca no hay fantasma, pero sí la zona donde se puede: de ella habla el cartel. */
  _sinFantasma() { this.edificios?.fantasma?.(null); this.marcas.ubica?.(this.obra && conDedos() ? { tipo: this.obra.tipo, no: '' } : null); this.hud?.rotulo?.(null); }
  _planta(mayus) {
    const o = this.obra, P = this.P, ids = this.seleccion.obreros(); if (!o || !ids.length) return this._modo(null); this._fantasma(true);
    if (o.no || Number.isNaN(o.x)) { o.de = null; return this._no(o.no || 'lejos', { k: o.tipo, falta: o.falta }); }
    // con Mayús la segunda espera a la primera; y si ya estaban levantando algo, también la primera. Sin Mayús, si todos los elegidos están en una obra, la terminan antes: nadie quiere dejarla pagada y por la mitad
    const cola = o.hechas > 0 || (mayus ? ids.some((i) => P.oficio[i] === 2) : ids.every((i) => P.oficio[i] === 2 && P.obra[P.tarea[i]] < 1)); if (P.orden(this.mio, o.plan && o.tipo !== 'barricada' ? { q: 'linea', tipo: o.tipo, ids, x: o.x, z: o.z, x2: o.x2, z2: o.z2, cola } : o.plan ? { q: 'barricada', ids, x: o.x, z: o.z, x2: o.x2, z2: o.z2, cola } : { q: 'construir', ids, tipo: o.tipo, x: o.x, z: o.z, ...(o.x2 === undefined ? {} : { x2: o.x2, z2: o.z2 }), cola }) === false) return this._no(P.no || 'nada', { k: o.tipo });
    o.hechas++; o.de = null; this.marcas.orden('construir', o.plan ? (o.x + o.x2) / 2 : o.x, o.plan ? (o.z + o.z2) / 2 : o.z); this.sonido?.ui?.('construir'); this.hud?.dice?.('construir', ids); if (!mayus) this._modo(null); else this._fantasma(true); return true;
  }
  /** Encarga `n` de `k` en lo elegido; con varios edificios iguales, cada una va al que tenga menos en la cola. */
  produce(k, n = 1) {
    const P = this.P, v = this.seleccion.edificios.filter((id) => !(P.obra[id] < 1)); if (!v.length) return false; let van = 0;
    if (esMejora(k) || k === 'etapa' || deUna(P, this.mio, k)) n = 1;
    for (; van < n; van++) { const edif = v.reduce((a, b) => ((P.cola[b]?.length ?? 0) < (P.cola[a]?.length ?? 0) ? b : a)); if (P.orden(this.mio, { q: 'producir', edif, k }) === false) break; }
    if (!van) return this._no(P.no || 'nada', { k, falta: faltan(P.eco[this.mio].r, P.cuesta(this.mio, k)), espera: P.no === 'ya' && espera(P, this.mio, k) }); this.sonido?.ui?.('encarga'); this.hud?.yaPanel?.(); return true;
  }
  /** Reponer a los caídos de un pelotón: `i`, cualquiera de los que quedan. */
  repone(i) { const P = this.P; if (P.orden(this.mio, { q: 'reponer', blanco: i }) === false) return this._no(P.no || 'nada', { q: 'reponer', falta: null }); this.sonido?.ui?.('encarga'); this.hud?.yaPanel?.(); return true; }
  /** Los de adentro salen y quedan elegidos: `uno`, sólo ése. */
  sale(uno = -1) {
    const P = this.P, s = this.seleccion, v = s.edificios.filter((e) => F.entran[P.tipo[e]] && P.suben[e]); if (!v.length) return this._no(s.edificios.some((e) => F.entran[P.tipo[e]]) ? 'vacio' : 'nada', { q: 'salir' });
    const van = uno >= 0 ? [uno] : v.flatMap((e) => adentroDe(P, e)); let ok = false; for (const edif of v) if (P.orden(this.mio, { q: 'salir', edif, ...(uno >= 0 ? { blanco: uno } : {}) }) !== false) ok = true; if (!ok) return this._no(P.no || 'nada', { q: 'salir' });
    this.sonido?.ui?.('salir'); if (uno < 0) { s.pon(van); if (s.n) this.hud?.dice?.('mover', van); } this.hud?.yaPanel?.(); return true;
  }
  /** Para dónde tiran los Cañones elegidos: hacia ese punto. */
  gira(x, z) {
    let n = 0; const P = this.P; for (const edif of this._giran()) if (P.orden(this.mio, { q: 'girar', edif, x: cuarto(x), z: cuarto(z) }) !== false) n++; if (!n) return this._no(P.no || 'nada', { q: 'girar' });
    this.marcas.orden('girar', x, z); this.sonido?.ui?.('girar'); this.hud?.yaPanel?.(); return true;
  }
  /** De lo elegido, lo que tira para un lado solo y se puede girar. */
  _giran() { const P = this.P; return this.seleccion.edificios.filter((e) => F.arco[P.tipo[e]] && !F.lugar[P.tipo[e]] && !F.fijo[P.tipo[e]]); }
  cancela(edif, n) { if (this.P.orden(this.mio, { q: 'cancelar', edif, n }) === false) return this._no(this.P.no || 'nada'); this.sonido?.ui?.('boton'); this.hud?.yaPanel?.(); return true; }
  trueca(de, a, n = 1) { const P = this.P; let van = 0; while (van < n && P.orden(this.mio, { q: 'trueque', de, a }) !== false) van++; if (!van) return this._no(P.no || 'nada', { q: 'trueque', falta: null }); this.sonido?.ui?.('trueque'); return true; }
  /** Tirar abajo pide dos veces lo mismo; lo que está a medio hacer se desarma y vuelve lo pagado. */
  demuele() {
    const P = this.P, id = this.seleccion.edificio, ya = performance.now(); if (id < 0 || P.tipo[id] === TIPOS.indexOf('pueblo')) return false; if (P.obra[id] < 1) return this.cancela(id, 0);
    if (this.segura?.id === id && ya - this.segura.t < 3500) { this.segura = null; const T = this.hud?.tirados; T?.add(id); if (P.orden(this.mio, { q: 'demoler', edif: id }) === false) { T?.delete(id); return this._no(P.no || 'nada', { q: 'demoler' }); } this.hud?.yaPanel?.(); return true; }   // entre un toque y el otro pudo caer el otro Centro: si no se tiró, después no se puede callar que lo tiraron
    const no = P.puede(this.mio, { q: 'demoler', edif: id }); if (no) return this._no(no, { q: 'demoler' });
    this.segura = { id, t: ya }; this.sonido?.ui?.('boton'); this.hud?.yaPanel?.(); this.hud?.aviso?.('no', `Otra vez y se cae: ${POR[TIPOS[P.tipo[id]]].n}. No devuelve nada`); return false;
  }

  /** Lo que hacen las teclas y los botones de la pantalla. */
  accion(q, cola = this.mayus) {
    const s = this.seleccion, hud = this.hud, edif = s.edificio; if (this.propio && q.startsWith('propio')) return this.propio.toca(q);
    if (EN_PUNTO.has(q)) {
      if (edif >= 0) { if (q !== 'mover' || !this._saca(edif)) return this.sonido?.ui?.('error'); q = 'reunion'; }   // con un edificio, M marca adónde va lo que sale
      if (!s.n) return this.ordena(q); this._modo(this.modo === q ? null : q); this.sonido?.ui?.('boton'); return;
    }
    if (edif >= 0 && q === 'parar') q = F.entran[this.P.tipo[edif]] ? 'salir' : 'quitar'; if (edif >= 0 && q === 'guardia') q = 'girar';   // con un edificio, las mismas letras: S saca a la gente, o lo último de la cola; G lo gira
    if (q === 'salir') { this._modo(null); return this.sale(); } if (q === 'girar') { if (!this._giran().length) return this.sonido?.ui?.('error'); this._modo(this.modo === q ? null : q); this.sonido?.ui?.('boton'); return; }
    if (q === 'parar' || q === 'guardia' || q === 'dispersar') { this._modo(null); return this.ordena(q, { cola: q !== 'parar' && cola }); }
    if (q === 'mejorar') { if (this.base && this.mio === 0) this.mejora(); return; }
    if (q === 'todas') { this._modo(null); s.todas(); return this._elegi(); }
    if (q === 'grupo') {                                                      // el que sigue, sin pensar en números ni en qué hace Ctrl en cada navegador
      if (!s.n) return this.ordena(q); const ya = s.cualGrupo(), n = ya < 0 ? s.numeroLibre() : -1; if (n < 0) { this.sonido?.ui?.('error'); return hud?.aviso?.('grupo', ya >= 0 ? `Ya es el grupo ${ya}` : 'Los diez grupos están ocupados'); }
      s.guarda(n); this.sonido?.ui?.('grupo'); hud?.grupoGuardado?.(n); return hud?.aviso?.('grupo', `Grupo ${n}: lo llama ${di(`la tecla ${n}`, 'su botón, abajo')}`);
    }
    if (q === 'aviso') { const a = hud?.ultimoAviso?.(); if (a) this.va(a.x, a.z); else this.sonido?.ui?.('error'); return; }
    if (q === 'ejercito') {                                                   // a la tropa elegida o, si lo elegido es otra cosa, a toda: primero el montón que pelea o el más grande, y cada vez que se repite, el que sigue
      const v = s.lista().filter((i) => s.pelea(i)), M = s.montones(v.length ? v : s.ejercito()); if (!M.length) return; const u = this.ultMonton, ya = performance.now(), k = ya - u.t < VUELTA ? M.findIndex((g) => g.includes(u.i)) : -1, c = s.centro(M[(k + 1) % M.length]); this.ultMonton = { i: c.id, t: ya }; return this.va(c.x, c.z);
    }
    if (q === 'varios') { this.sonido?.ui?.('boton'); return this._modo(this.modo === q ? null : q); }
    if (q === 'escape') { if (this.propio?.aprieta) return void this.propio.corta(); if (this.modo) return this._modo(null); if (s.n || s.mira >= 0 || s.mar >= 0) return s.limpia(); return hud?.menu?.(); }
    if (q === 'pausa') return hud?.pausa?.(); if (q === 'lento') return hud?.velocidad?.(-1); if (q === 'rapido') return hud?.velocidad?.(1); if (q === 'teclas') return hud?.teclas?.();
    if (this.base && this.mio === 0) return this._deBase(q, cola);
  }
  _deBase(q, mayus) {
    const P = this.P, s = this.seleccion; if (q !== 'construir') this._modo(null);
    if (q === 'obrero') {                                                     // de a uno, dando la vuelta; con Mayús, todos juntos
      const v = s.libres(); if (!v.length) { this.sonido?.ui?.('error'); return this.hud?.aviso?.('libres', sinObreros(P, this.mio) || null); } if (mayus) s.pon(v); else { const k = v.findIndex((i) => i > (this.ultLibre ?? -1)); this.ultLibre = v[Math.max(0, k)]; s.pon([this.ultLibre]); }
      const c = s.centro(); this.va(c.x, c.z); return this._elegi();
    }
    if (q === 'centro') { const v = s.casas(); if (!v.length) return this.sonido?.ui?.('error'); const k = v.indexOf(s.edificio), id = v[(k + 1) % v.length], c = v[Math.max(0, k)]; if (k >= 0 && !this._cerca(c)) return this.va(P.x[c], P.z[c]); s.pon([id]); if (k >= 0 && v.length > 1) this.va(P.x[id], P.z[id]); else if (conDedos() && !this._cerca(id)) this.va(P.x[id], P.z[id]); return this._elegi(); }   // una vez lo elige; otra, va. Con los dedos va de entrada: el que lo toca es porque no lo ve, y no tiene cómo saber que hay que tocar otra vez
    if (q === 'construir') { const ya = this._ocupado(); if (ya || !s.soloObreros) { if (!this._ponPeon(ya)) return; this._elegi(); } this.hud?.marcaObras?.(); return; }
    if (q === 'campana') { if (!conMiedo(P, this.mio)) return this._no('miedo'); this.tocada = !(P.eco[this.mio].campana ?? this.tocada); if (P.orden(this.mio, { q: 'campana', si: this.tocada }) === false) { this.tocada = false; return this._no(P.no || 'nada', { q }); } this.sonido?.ui?.('campana'); return this.hud?.campana?.(this.tocada); }
    if (q === 'demoler') return this.demuele();
    if (q === 'pescar') { const v = s.pesqueros(); if (!v.length) return this.sonido?.ui?.('error'); if (P.orden(this.mio, { q: 'pescar', ids: v }) === false) return this._no(P.no || 'nada', { q }); this.sonido?.ui?.('juntar'); return this.hud?.dice?.('juntar', v); }   // sin decir dónde: cada uno al que le quede mejor
    if (q === 'quitar') { const v = s.edificios.filter((i) => P.cola[i]?.length); if (!v.length) return this.sonido?.ui?.('error'); const id = v.reduce((a, b) => (P.cola[b].length > P.cola[a].length ? b : a)); return this.cancela(id, P.cola[id].length - 1); }
  }
  _cerca(id) { const f = this.camara.foco; return Math.hypot(this.P.x[id] - f.x, this.P.z[id] - f.z) < this.camara.dist * 0.35; }
  va(x, z) { this.camara.va(x, z); }
  _modo(q) { if (this.modo === q) return; if (this.modo === 'construir') { this.obra = null; this._sinFantasma(); } if (this.modo === 'girar') this.marcas.apuntando?.(null); if (this.modo === 'propio') this.propio.deja(); this.modo = q; this.hud?.modo?.(q, this.obra?.tipo); }
  _elegi() { if (!this.seleccion.n) return; if (this.seleccion.edificio >= 0) return this.sonido?.ui?.('edificio'); this.sonido?.ui?.('elige'); this.hud?.dice?.('elige', this.seleccion.lista()); }

  /* ---------- mouse */
  _baja(e) {
    window.focus(); document.activeElement?.blur?.(); e.preventDefault(); this._lugar(e); this.adentro = this.encima = true; this._mayus(e.shiftKey); this._escala();
    let b = e.button; if (MAC && b === 0 && e.ctrlKey) b = 2;                // en Mac, Ctrl+clic es el clic derecho
    if (b === 1 || (b === 0 && e.altKey)) { this.medio = { x: this.px, y: this.py, boton: e.button }; return; }
    if (b === 0) return this._bajaIzq(e); if (b === 2) return this._bajaDer(e);
  }
  _bajaIzq(e) {
    const s = this.camara.suelo(this.px, this.py);
    if (this.modo === 'construir') { const t = this.obra?.tipo; if (!enLinea(this.P, this.mio, t) && !F.arco[TIPOS.indexOf(t)]) return this._planta(e.shiftKey); if (s) { this.obra.de = { x: s.x, z: s.z, boton: e.button }; this._fantasma(true); } return; }   // la barricada es una línea, y al Cañón se le elige para dónde mira: se ponen al soltar
    if (this.modo === 'girar') { if (s) this.gira(s.x, s.z); if (!e.shiftKey) this._modo(null); return; } if (this.modo === 'propio') return this.propio.baja(e);
    if (this.modo === 'reunion') { if (s) this.reune(s.x, s.z, this.campoEn(s.x, s.z)); if (!e.shiftKey) this._modo(null); return; }
    if (this.modo && this.modo !== 'varios') {                                // A + clic: sale al apretar
      const q = this.modo, id = q === 'mover' ? -1 : this.bajo(this.px, this.py, 'enemiga'); if (s) this.apunta(q, s.x, s.z, id, e.shiftKey);
      if (!e.shiftKey) this._modo(null); return;
    }
    const todas = MAC ? e.metaKey : e.ctrlKey; this.izq = { x: this.px, y: this.py, s, mayus: e.shiftKey, todas, boton: e.button, caja: false };
    // sin teclas y sobre una propia, se elige ya mismo: no hace falta esperar a que suelte
    if (!e.shiftKey && !todas) { const id = this.bajo(this.px, this.py, 'propia'); if (this.seleccion.propia(id) && !this._esDoble(id)) { this.seleccion.pon([id]); this.izq.ya = id; this._elegi(); } }
  }
  /* los dobles se miden con la hora del evento: con la máquina ahogada, la de atenderlo llega tarde */
  _esDoble(id) { const u = this.ultClic; return this.hora - u.t < DOBLE && u.tipo === this.P.tipo[id] && Math.hypot(this.px - u.x, this.py - u.y) < 10; }
  _bajaDer(e) {
    if (this.propio?.aprieta) return this.propio.corta(); if (this.modo) return this._modo(null); if (this.izq) { this.izq = null; this.previa = null; this.marcas.caja(); return; }
    if (!this.seleccion.n || this.propio?.clic()) return; const s = this.camara.suelo(this.px, this.py); let id = this.bajo(this.px, this.py, 'enemiga');
    if (this.seleccion.edificio >= 0) { if (s) this.reune(s.x, s.z, this.campoEn(s.x, s.z)); return; }
    if (id >= 0 && this.P.bando[id] === this.mio && !F.edif[this.P.tipo[id]]) id = this.edificioEn(this.px, this.py, s);   // la gente propia no tapa a la obra en la que está
    if (id >= 0) return this.apunta(null, 0, 0, id, e.shiftKey);
    if (!s) return; const campo = this.campoEn(s.x, s.z); if (campo >= 0 && this.seleccion.obreros().length) return this.apunta(null, s.x, s.z, -1, e.shiftKey, campo); this.der = { x: this.px, y: this.py, s, mayus: e.shiftKey, boton: e.button, linea: null };
    if (!e.shiftKey) this.apunta(null, s.x, s.z);                             // con Mayús espera a que suelte, para no sumar dos veces a la cola
  }
  _mueve(e) {
    if (this.dedo) return; this._lugar(e); this.adentro = true; this.encima = e.target === this.canvas || !!(this.izq || this.der || this.medio); this._mayus(e.shiftKey);
    // si soltó afuera del marco, el navegador no avisó: se cierra acá
    const baja = (o) => o && !(e.buttons & (o.boton === 0 ? 1 : o.boton === 1 ? 4 : 2)); if (baja(this.medio)) this.medio = null; if (baja(this.izq)) this._finIzq(); if (baja(this.der)) this._finDer(); if (baja(this.propio?.traza)) this.propio.traza = null; if (baja(this.obra?.de)) this.obra.de = null;
    if (this.medio) return this._arrastra();
    const i = this.izq; if (i && !i.caja && Math.hypot(this.px - i.x, this.py - i.y) > ARRASTRE) i.caja = true;
    if (i?.caja) this._caja();
    const d = this.der; if (d && !d.linea && Math.hypot(this.px - d.x, this.py - d.y) > LINEA && this.seleccion.n > 1) d.linea = [];
    if (d?.linea) this._linea();
  }
  _sube(e) {
    this._lugar(e); const b = e.button; if (this.obra?.de?.boton === b) return this._planta(e.shiftKey);
    if (this.medio?.boton === b) this.medio = null; if (this.izq?.boton === b) this._finIzq(e.shiftKey); if (this.der?.boton === b) this._finDer(); this.propio?.sube(e);
  }
  /** La punta donde empezó la caja queda pegada al suelo: si la cámara se mueve por el borde, la caja crece. */
  _origen(i) { if (!i.s) return i; const p = this.camara.pantalla(i.s.x, i.s.y, i.s.z); return Number.isFinite(p.x) && p.z <= 1 ? p : i; }
  _caja() { const i = this.izq, o = this._origen(i); this.marcas.caja(o.x, o.y, this.px, this.py); this.previa = this.seleccion.filtraCaja(this.dentro(o.x, o.y, this.px, this.py)); }
  _finIzq(mayus) {
    const i = this.izq, s = this.seleccion; this.izq = null; this.marcas.caja(); this.previa = null; mayus = mayus ?? i.mayus;
    if (i.caja && Math.hypot(this.px - i.x, this.py - i.y) < TEMBLOR && this.bajo(i.x, i.y, 'propia') >= 0) { this.px = i.x; this.py = i.y; i.caja = false; }   // un clic con temblor no es una caja
    if (i.caja) { const o = this._origen(i), n = s.n; s.caja(this.dentro(o.x, o.y, this.px, this.py), mayus); if (s.n && (s.n !== n || !mayus)) this._elegi(); return; }
    const id = this.bajo(this.px, this.py, 'propia'); if (id < 0) { if (!mayus && i.ya == null && !this._miraMar()) s.limpia(); return; }
    if (!s.propia(id)) { if (!mayus) s.pon([id]); return; }                  // una enemiga: se la mira, no se la manda
    if (i.todas || this._esDoble(id)) { s.delTipo(id, s.edif(id) ? this.aLaVista() : this.visibles(), mayus); this.ultClic.t = i.todas ? -1e9 : this.hora; return this._elegi(); }   // el tercer clic de una seguidilla no deja una sola
    if (mayus) { if (s.alterna([id]) > 0) this._elegi(); } else if (i.ya !== id) { s.pon([id]); this._elegi(); }
    this.ultClic = { t: this.hora, tipo: this.P.tipo[id], x: this.px, y: this.py };
  }
  /** Un clic sobre un campo de mar, sin nada encima: se lo mira, como a un pueblo. `false` si ahí no hay ninguno. */
  _miraMar(p = this.camara.suelo(this.px, this.py)) { const j = p && this.base ? this.marEn(p.x, p.z, 2, true) : -1; if (j < 0) return false; this.seleccion.miraMar(j); this.sonido?.ui?.('edificio'); return true; }
  _finDer() {
    const d = this.der; this.der = null; this.marcas.formacion(null);
    if (d.linea?.length) return this._mandaLinea(d); if (d.mayus) this.apunta(null, d.s.x, d.s.z, -1, true);
  }
  _arrastra() {
    const m = this.medio, a = this.camara.suelo(m.x, m.y), b = this.camara.suelo(this.px, this.py); m.x = this.px; m.y = this.py; if (!a || !b) return;
    this._corre(a.x - b.x, a.z - b.z);
  }
  /** Corre la cámara en metros del mundo (`camara.mueve` va según la pantalla: derecha y abajo). */
  _corre(dx, dz) { const d = this.der_, a = this.ade_; this.camara.mueve(dx * d.x + dz * d.z, -(dx * a.x + dz * a.z)); }

  /* ---------- línea de formación (clic derecho arrastrando) */
  _linea() {
    const d = this.der, f = this.camara.suelo(this.px, this.py); if (!f) return; const L = Math.hypot(f.x - d.s.x, f.z - d.s.z);
    if (L < 8) { d.linea = []; this.marcas.formacion(null); return; }         // todavía es un clic movido
    // nunca más honda que ancha: un gesto corto dice hacia dónde, no que se pongan en fila india
    const ids = this.seleccion.lista(), veh = ids.filter((i) => TALLE[this.P.tipo[i]].r >= 1.5).length, ancho = (n, sep) => (Math.ceil(Math.sqrt(n * 1.5)) - 1) * sep, M = Math.max(L, ancho(veh, 8.5), ancho(ids.length - veh, 2.6)), k = M / L;
    d.linea = this._puestos(d.s, { x: d.s.x + (f.x - d.s.x) * k, z: d.s.z + (f.z - d.s.z) * k }, M); this.marcas.formacion(d.linea, d.giro);
  }
  /**
   * Reparte lo elegido en una línea de `a` a `b`, en las filas que hagan falta: vehículos adelante, infantería atrás.
   * El frente es el lado contrario al que viene la tropa. Cada uno va al puesto que le queda más derecho, para no cruzarse.
   */
  _puestos(a, b, L) {
    const P = this.P, ids = this.seleccion.lista(), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; let cx = 0, cz = 0; for (const i of ids) { cx += P.x[i]; cz += P.z[i]; } cx /= ids.length; cz /= ids.length;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; let fx = -uz, fz = ux; if ((mx - cx) * fx + (mz - cz) * fz < 0) { fx = -fx; fz = -fz; } this.der.giro = Math.atan2(fx, fz);
    const v = []; let atras = 0, nf = 0;
    for (const pie of [false, true]) {
      const g = ids.filter((i) => (TALLE[P.tipo[i]].r < 1.5) === pie); if (!g.length) continue; const sep = pie ? 2.6 : 8.5, por = Math.max(1, Math.floor(L / sep) + 1);
      g.sort((i, j) => (P.x[j] - P.x[i]) * fx + (P.z[j] - P.z[i]) * fz);
      for (let k = 0; k < g.length; k += por) {
        const fila = g.slice(k, k + por).sort((i, j) => (P.x[i] - P.x[j]) * ux + (P.z[i] - P.z[j]) * uz), n = fila.length, paso = n > 1 ? Math.min(sep * 1.6, L / (n - 1)) : 0;
        nf++; fila.forEach((id, c) => { const o = (c - (n - 1) / 2) * paso; v.push({ id, x: mx + ux * o - fx * atras, z: mz + uz * o - fz * atras, r: pie ? 0.9 : 2.6, fila: nf }); }); atras += pie ? 2.8 : 9.5;
      }
      if (!pie) atras -= 3.5;
    }
    return v;
  }
  /** Una orden por puesto; con mucha tropa, por tramos de vecinos, para no pedirle al núcleo un camino por cabeza. */
  _mandaLinea(d) {
    const v = d.linea, P = this.P, por = Math.max(1, Math.ceil(v.length / 28)); let k = 0, x = 0, z = 0, van = 0;
    while (k < v.length) {
      const g = [v[k++]]; while (g.length < por && k < v.length && v[k].fila === g[0].fila) g.push(v[k++]);
      if (P.orden(this.mio, { q: 'mover', ids: g.map((p) => p.id), x: g.reduce((s, p) => s + p.x, 0) / g.length, z: g.reduce((s, p) => s + p.z, 0) / g.length, cola: d.mayus }) !== false) van++;
    }
    if (!van) return this._no(P.no || 'nada'); for (const p of v) { x += p.x / v.length; z += p.z / v.length; } this.marcas.orden('mover', x, z); this.sonido?.ui?.('mover'); this.hud?.dice?.('mover', this.seleccion.lista());
  }

  /* ---------- rueda y dos dedos */
  _rueda(e) {
    e.preventDefault(); this._lugar(e); this._escala(); const u = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * u, dy = e.deltaY * u;
    if (e.ctrlKey) return this.camara.acerca(Math.exp(Math.max(-60, Math.min(60, dy)) * 0.011), this.px, this.py);   // pellizco
    const r = this.rueda, ya = e.timeStamp; if (ya - r.t > 300) r.dedos = false; r.t = ya; r.dedos ||= this._sonDedos(e);
    if (r.dedos && this.hud?.ajuste?.('dedos') !== 'acerca') return this.camara.mueve(dx / this.ppm, dy / this.ppm);
    this.camara.acerca(Math.exp(Math.max(-160, Math.min(160, dy)) * 0.0016), this.px, this.py);
  }
  /** Una rueda da saltos parejos y sólo en vertical; el trackpad, muchos pasos chicos y también de costado. */
  _sonDedos(e) {
    if (e.deltaMode !== 0) return false; const y = Math.abs(e.deltaY); if (e.deltaX !== 0 && !e.shiftKey) return true;
    if (y % 4.000244140625 === 0 || (e.wheelDeltaY && Math.abs(e.wheelDeltaY) % 120 === 0)) return false; return y < 40;
  }

  /* ---------- dedos en una pantalla: uno mueve la cámara y dos la acercan; un toque elige y, con gente elegida, manda */
  _dedos(e) {
    if (e.cancelable) e.preventDefault(); this.hora = e.timeStamp; const r = this.canvas.getBoundingClientRect(), v = [...e.touches].map((t) => ({ x: t.clientX - r.left, y: t.clientY - r.top })), c = v.length ? { x: v.reduce((s, p) => s + p.x, 0) / v.length, y: v.reduce((s, p) => s + p.y, 0) / v.length } : null;
    if ((this.izq && !this.izq.dedo) || this.der || this.medio) { this._sueltaDedo(); this.dedo = null; return; }   // el mouse está en el medio de algo: el dedo espera. Al revés, con un dedo apoyado el mouse no mueve nada (`_mueve`)
    const d = v.length > 1 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0, a = this.dedo, solo = v.length === 1 && (a?.max ?? 1) === 1; this.ancho = r.width; this.alto = r.height;
    if (e.type === 'touchcancel' || v.length > 1) this._sueltaDedo();           // otro dedo: deja de ubicar o de encerrar, y pasa a mover el campo
    if (solo) { this.px = c.x; this.py = c.y; if (e.type === 'touchstart') this._escala(); }
    if (solo && this.obra?.tipo === 'barricada' && e.type === 'touchstart') { const s = this.camara.suelo(c.x, c.y); this.obra.de = s && { x: s.x, z: s.z, boton: -1 }; }
    if (solo && this.modo === 'construir') { this.dedo = { n: 1, c, d, corrio: 0, max: 1 }; this.conDedo = true; return this._fantasma(true); }   // el edificio va pegado al dedo, y se pone al soltarlo
    if (solo && this.modo === 'varios') {
      if (e.type === 'touchstart') this.izq = { x: c.x, y: c.y, s: this.camara.suelo(c.x, c.y), mayus: false, todas: false, boton: -1, dedo: true, caja: false }; const i = this.izq; if (i && !i.caja && Math.hypot(c.x - i.x, c.y - i.y) > TEMBLOR) i.caja = true; if (i?.caja) this._caja();
      this.dedo = { n: 1, c, d, corrio: a?.corrio ?? 0, max: 1 }; return;
    }
    if (e.type === 'touchmove' && a && a.n === v.length && c) {
      const s = this.camara.suelo(a.c.x, a.c.y), f = this.camara.suelo(c.x, c.y); if (s && f) this._corre(s.x - f.x, s.z - f.z); if (d && a.d) this.camara.acerca(a.d / d, c.x, c.y);
      this.dedo = { ...a, c, d, corrio: a.corrio + Math.hypot(c.x - a.c.x, c.y - a.c.y) }; return;
    }
    if (e.type === 'touchend' && !v.length && a && a.max === 1) {
      if (this.modo === 'construir') { if (this.conDedo) this._planta(false); } else if (this.izq?.caja) { this._finIzq(false); this._modo(null); } else if (a.corrio < 10) this._toque();
    }
    if (!c) this._sueltaDedo(); this.dedo = c ? { n: v.length, c, d, corrio: a?.corrio ?? 0, max: Math.max(a?.max ?? 0, v.length) } : null;
  }
  _sueltaDedo() { if (this.conDedo) { this.conDedo = false; this._sinFantasma(); } if (this.izq?.dedo) { this.izq = null; this.previa = null; this.marcas.caja(); } }
  /**
   * Un toque hace lo de los dos botones del mouse. Lo propio se elige (dos veces, todos los de esa clase a la vista). Con gente elegida, lo demás es una orden: al suelo van, al enemigo le tiran, y los obreros juntan en un campo o ayudan en una obra.
   * El que sólo mira no manda: ahí tocar el suelo es soltar.
   */
  _toque() {
    const P = this.P, s = this.seleccion, px = this.px, py = this.py; this._escala(); if (this.modo && this.modo !== 'varios') return this._bajaIzq({ shiftKey: false, button: 0 });
    const manda = s.n > 0 && s.edificio < 0 && !this.hud?.repite?.V, p = this.camara.suelo(px, py), suma = this.modo === 'varios', falta = (e) => P.obra[e] < 1 || P.hp[e] < P.hpMax[e] - 0.5 || F.campo[P.tipo[e]] === 1; let id = this.bajo(px, py, manda ? 'enemiga' : 'propia');
    if (id >= 0 && s.propia(id) && !s.edif(id) && !suma) { const e = this.edificioEn(px, py, p); if (s.propia(e) && (manda && s.obreros().length && falta(e) ? true : e !== s.edificio && P.obra[e] >= 1 && this._lejos(id, px, py, PISO) > 1 && this._saca(e))) id = e; }   // el que está parado en la puerta no tapa al Cuartel: a él hay que tocarlo justo, sin la ayuda que le da el dedo, o tocar otra vez con el edificio ya elegido
    if (id >= 0 && s.propia(id)) {
      if (manda && s.edif(id) && s.obreros().length && falta(id)) return this.apunta(null, 0, 0, id);
      if (suma && !s.edif(id)) { if (s.alterna([id]) > 0) this._elegi(); return; }
      const u = this.ultClic, doble = this.hora - u.t < DOBLE_TOQUE && u.tipo === P.tipo[id] && Math.hypot(px - u.x, py - u.y) < YEMA; if (doble) s.delTipo(id, s.edif(id) ? this.aLaVista() : this.visibles()); else s.pon([id]);
      this.ultClic = { t: doble ? -1e9 : this.hora, tipo: P.tipo[id], x: px, y: py }; return this._elegi();
    }
    if (suma) this._modo(null); if (!manda) return id >= 0 ? void s.pon([id]) : void (this._miraMar(p) || s.limpia()); if (id >= 0) return this.apunta(null, 0, 0, id); if (p) this.apunta(null, p.x, p.z, -1, false, s.obreros().length ? this.campoEn(p.x, p.z, 3) : -1);
  }

  /* ---------- teclado */
  _tecla(e) {
    this.hora = e.timeStamp; if (e.target?.closest?.('textarea,input,select')) return; this._mayus(e.shiftKey); if (this.hud?.abierto) return;   // con un cartel abierto manda el cartel
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey, num = /^Digit(\d)$/.exec(e.code)?.[1];
    if (num != null) { e.preventDefault(); if (!e.repeat && !(this.modo === 'propio' && !ctrl && !e.shiftKey && this.propio.numero(+num))) this._grupo(+num, ctrl, e.shiftKey); return; }
    if (FLECHA[k]) { e.preventDefault(); this.teclas.add(k); return; }
    if (k === '+' || k === '=' || k === 'PageUp' || k === '-' || k === 'PageDown') { if (ctrl) return; e.preventDefault(); this._escala(); this.camara.acerca(k === '-' || k === 'PageDown' ? 1.16 : 1 / 1.16, this.ancho / 2, this.alto / 2); return; }
    if (ctrl) { if (k === 'a') { e.preventDefault(); this.accion('todas'); } else if ('sgxqm'.includes(k)) e.preventDefault(); return; }
    // por letra y no por lugar, para que coincida con lo que dice el botón; en teclados sin letras latinas vale el lugar
    const w = k.length === 1 && k > '\x7f' ? /^Key(\w)$/.exec(e.code)?.[1]?.toLowerCase() ?? k : k, l = this.propio?.tecla(w, e.shiftKey) ?? LETRA[w] ?? TECLA[w] ?? (this.base ? DE_BASE[w] : undefined);
    if (!l && this.base && w === 'e' && this.seleccion.pesqueros().length) { e.preventDefault(); if (!e.repeat) this.accion('pescar'); return; }   // con pesqueros elegidos no hay botones de panel: la E es «Pescar»
    if (!l) { if (this.base && w.length === 1 && this._botonera(w.toUpperCase(), e.shiftKey, e.repeat)) e.preventDefault(); return; }
    e.preventDefault(); if (e.repeat) return; this.accion(l, e.shiftKey);
  }
  /** Las letras de los botones del panel: qué hacen depende de lo elegido. */
  _botonera(l, mayus, repite) {
    const s = this.seleccion, e = s.edificio, P = this.P, b = this.mio, L = e >= 0 ? sacaDe(P, b, e) : s.soloObreros ? obrasDe(P, b) : [], k = (mayus && L.find((x) => teclaEn(P, b, x) === `Mayús+${l}`)) || L.find((x) => teclaEn(P, b, x) === l); if (!k) return false;
    if (k === 'barricada' && this.obra?.tipo === k) { if (!repite) { this.obra.da = !this.obra.da; this._fantasma(true); this.sonido?.ui?.('boton'); } return true; }   // la misma letra la da vuelta; la suelta Esc o el clic derecho
    if (!repite) { if (e >= 0) this.produce(k, mayus ? 5 : 1); else this.construye(k); } return true;
  }
  _suelta(e) { this._mayus(e.shiftKey); this.teclas.delete(e.key); this.propio?.suelta(e); if (e.key === 'Shift' && this.obra?.hechas) this._modo(null); }   // soltó Mayús: no quiere poner más
  /** Ctrl + número guarda y reemplaza; Mayús + número suma; el número solo llama; dos veces seguidas, además centra. En Chrome, con preventDefault, Ctrl + número no cambia de pestaña (probado con teclas de verdad y tres pestañas). */
  _grupo(n, ctrl, mayus) {
    const s = this.seleccion; if (ctrl || mayus) { if (s.n) return this.engrosa(n, !mayus); this.sonido?.ui?.('error'); return; }
    this.llama(n, this.hora);
  }
  /** Lo elegido pasa a estar en el grupo `n`, junto con lo que ya había o, si `reemplaza`, solo. */
  engrosa(n, reemplaza = false) { const s = this.seleccion; if (!s.n) return this.sonido?.ui?.('error'); if (!(reemplaza ? s.guarda(n) : s.engrosa(n))) return this._no(this.mapa?.agua ? 'Tropa, barcos y edificios van en grupos aparte' : 'Tropa y edificios van en grupos aparte'); this.sonido?.ui?.('grupo'); this.hud?.grupoGuardado?.(n); return true; }
  llama(n, ya = performance.now()) {
    const s = this.seleccion, doble = this.ultGrupo.n === n && ya - this.ultGrupo.t < 420; this.ultGrupo = { n, t: ya }; this._modo(null);
    if (!s.llama(n)) return this.sonido?.ui?.('error'); if (doble) { const c = s.centro(); this.va(c.x, c.z); } else this._elegi();
  }

  /* ---------- cada cuadro */
  /** El que sólo mira no manda ni busca: la vista va a donde pelean y, si se mueve el campo a mano, lo deja quieto un rato. */
  _sigue(dt) {
    const f = this.camara._meta, u = (this.sigo ??= { x: f.x, z: f.z, espera: 0 }), P = this.P; if (f.x !== u.x || f.z !== u.z) { u.x = f.x; u.z = f.z; u.espera = SUELTA; } if ((u.espera -= dt) > 0) return; u.espera = 1.5;
    const v = []; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && this.seleccion.pelea(i)) v.push(i); const g = this.seleccion.montones(v)[0]; if (!g || !g.some((i) => P.estado?.[i] === 2) && P.t < 1) return; const n = g.length; this.camara.va(g.reduce((s, i) => s + P.x[i], 0) / n, g.reduce((s, i) => s + P.z[i], 0) / n); u.x = f.x; u.z = f.z;
  }
  actualiza(dt) {
    dt = Math.min(dt, 0.1); this.seleccion.filtra(); if (this.modo && this.modo !== 'varios' && (this.modo === 'propio' ? !this.propio.sirve() : !this.seleccion.n || (this.modo === 'construir' && !this.seleccion.obreros().length) || (this.modo === 'girar' && !this._giran().length))) this._modo(null); this._escala();
    const quieta = this.hud?.abierto; let x = 0, y = 0; for (const k of this.teclas) { x += FLECHA[k][0]; y += FLECHA[k][1]; }
    let bx = 0, by = 0;
    if (this.adentro && !this.medio && !quieta && document.hasFocus() && this.hud?.ajuste?.('borde') !== 'no') {
      const m = this.encima ? BORDE : 3;                                      // sobre la barra sólo cuenta el filo de la pantalla
      bx = this.px < m ? -1 : this.px > this.ancho - m ? 1 : 0; by = this.py < m ? 1 : this.py > this.alto - m ? -1 : 0;
    }
    x = Math.sign(x || bx); y = Math.sign(y || by); if (quieta) x = y = 0;
    this.empuje = x || y ? Math.min(1, this.empuje + dt * 6) : 0;
    if (x || y) { const v = (this.camara.dist * 0.95 + 8) * (0.35 + 0.65 * this.empuje) * dt / Math.hypot(x, y); this.camara.mueve(x * v, -y * v); }
    if (this.izq?.caja) this._caja(); if (this.hud?.modoJuego === 'mirar') this._sigue(dt);
    this.uno = this.encima && this.adentro && !this.medio && !quieta && !this.izq?.caja && !this.der?.linea ? this.bajo(this.px, this.py, this.modo && this.modo !== 'propio' ? 'enemiga' : undefined) : -1;
    if (this.base) this._miraCampo(quieta);
    if (this.modo === 'girar') { const e = this._giran()[0], p = this.encima && this.adentro ? this.camara.suelo(this.px, this.py) : null; this.marcas.apuntando?.(e >= 0 && p ? { id: e, mira: rumboA(this.P.x[e], this.P.z[e], p.x, p.z, this.P.mira[e]) } : null); }
    this.propio?.actualiza(dt, quieta); if (this.obra) this._fantasma(); else if (this.modo === 'propio' || this.propio?.mira()) ; else if (this._abrigo(quieta)) ; else if (this.base) this.hud?.apoya?.(this.uno, this.campo, this.px, this.py, dt, this.mar, this.cruce);
    this._cursor(bx, by);
  }
  /** Con gente de a pie elegida y el cursor en un lugar que cubre: lo marca y dice cuánto. */
  _abrigo(quieta) {
    const P = this.P, s = this.seleccion, m = this.modo, suya = this.uno >= 0 && (F.linea[P.tipo[this.uno]] || F.zanja[P.tipo[this.uno]]) && P.bando[this.uno] === this.mio && P.obra[this.uno] >= 1, si = !quieta && s.n && s.edificio < 0 && P.mapa.cobijo && (this.uno < 0 || suya) && !(this.campo >= 0) && this.encima && this.adentro && !this.medio && !this.izq && !this.der && (!m || m === 'mover' || m === 'avanzar') && s.lista().some((i) => F.inf[P.tipo[i]] && F.arma[P.tipo[i]]), p = !si ? null : suya ? this._alLado(this.uno) : this.camara.suelo(this.px, this.py), que = p ? resguarda(P, this.mio, p.x, p.z) : '';
    this.marcas.abrigo?.(que ? { x: p.x, z: p.z, que, v: que === 'barricada' ? vallaEn(P, p.x, p.z, COBIJO.atras + 1) : -1 } : null); if (que) this.hud?.rotulo?.(`Cubre ${pc(cuantoTapa(P, p.x, p.z, que))}: ${dondeTapa(P, que)}`, this.px, this.py, 'bien'); else if (this.cubria && !this.base) this.hud?.rotulo?.(null); return (this.cubria = !!que);
  }
  /** El campo que hay bajo el cursor, o el de la Huerta si está sobre una. */
  _miraCampo(quieta) {
    const P = this.P, si = this.encima && this.adentro && !this.medio && !quieta && !this.izq?.caja && !this.obra && this.modo !== 'propio', p = si && this.uno < 0 ? this.camara.suelo(this.px, this.py) : null;
    this.campo = p ? this.campoEn(p.x, p.z) : si && this.uno >= 0 && F.campo[P.tipo[this.uno]] ? P.campos.findIndex((c) => c.huerta === this.uno) : -1; this.marcas.campo?.(this.campo);
    this.mar = p && this.campo < 0 && P.mares?.length ? this.marEn(p.x, p.z, 2, true) : -1; this.cruce = p && this.campo < 0 && this.mar < 0 && P.anf && this.seleccion.n && this.seleccion.edificio < 0 && !this.modo ? this._cruza(p.x, p.z) : '';
    const c = P.campos[this.campo]; this.lleno = !!c && !(c.baja?.[Math.max(0, this.mio)] >= 0) || !!c && c.g >= c.lug && P.mejorCampo(Math.max(0, this.mio), c.x, c.z, c.k) < 0 && !this.seleccion.obreros().some((i) => P.campoDe_[i] === this.campo);   // no hay dónde descargar, o no entra nadie más ni hay otro igual a donde ir
  }
  /** Nadie de lo elegido le puede hacer nada a eso (una nave, con tanques o artillería). */
  _enVano(id) { return !!noLePegan(this.P, this.seleccion.ids, id)?.todos; }
  _cursor(bx, by) {
    const P = this.P, s = this.seleccion, id = this.uno, de = id >= 0 ? P.bando[id] : -1, en = id >= 0 && de !== this.mio && de !== 2, nadie = de === 2, obr = this.base && s.obreros().length > 0; let c;
    if (this.medio) c = CURSOR.agarra; else if (this.izq?.caja) c = CURSOR.normal; else if (bx || by) c = CURSOR.borde(bx, -by);
    else if (this.modo === 'propio') c = this.propio.cursor; else if (this.propio?.pasa) c = this.propio.pasa;
    else if (this.modo === 'construir') c = this.obra?.no ? CURSOR.nada : CURSOR.obra; else if (this.modo === 'reunion') c = CURSOR.bandera; else if (this.modo === 'girar') c = CURSOR.gira;
    else if (this.modo) c = en && this.modo !== 'mover' ? (this._enVano(id) ? CURSOR.nada : CURSOR.atacar) : this.modo === 'mover' ? CURSOR.mover : CURSOR.avanzar;
    else if (!s.n || s.edificio >= 0) c = id >= 0 ? CURSOR.elige : CURSOR.normal;
    else if (s.soloBarcos) c = this._cursorBarcos(id, en);
    else if (nadie && this._deTierra() >= 0 && alOtroLado(P, this.mio, id) === true) c = CURSOR.nada;   // el faro, sin Astillero: lo que hay elegido no llega
    else if (en) c = (obr && s.soloObreros) || this._enVano(id) ? CURSOR.nada : CURSOR.atacar; else if (id >= 0 && F.entran[P.tipo[id]] && (nadie || P.obra[id] >= 1)) c = !pueden(P, this.mio, s.ids).length ? CURSOR.mover : libres(P, id) < 1 ? CURSOR.nada : CURSOR.entra; else if (nadie) c = s.soloObreros ? CURSOR.mover : CURSOR.bandera;
    else if (obr && id >= 0 && F.edif[P.tipo[id]] && (P.obra[id] < 1 || P.hp[id] < P.hpMax[id] - 0.5)) c = CURSOR.obra; else if (obr && this.campo >= 0) c = this.lleno ? CURSOR.nada : CURSOR.junta;
    else if (id >= 0 && !s.ids.has(id)) c = CURSOR.elige;
    else if (this.cruce) c = this.cruce === 'si' ? CURSOR.cruza : CURSOR.nada;
    else { const p = this.camara.suelo(this.px, this.py); c = p && (!this._cerrado(p.x, p.z) || this._vuelan(p)) ? CURSOR.mover : CURSOR.nada; }
    if (c !== this._c) this.canvas.style.cursor = this._c = c;
  }
  /** Donde hay agua, a lo que vuela no lo para nada: sobre el mar también es «mover». */
  _vuelan(p) { const P = this.P, A = this.mapa?.agua; if (!A || Math.abs(p.x) >= P.nav.borde || Math.abs(p.z) >= P.nav.borde || !A.hondo[P.nav.celdaDe(p.x, p.z)]) return false; for (const i of this.seleccion.ids) if (F.clase[P.tipo[i]] !== 2) return false; return true; }
  /** Con barcos elegidos: pescar sobre un campo de mar, amarrar en un muelle propio, navegar por el agua; en tierra o sobre un enemigo (con pesqueros solos), nada. */
  _cursorBarcos(id, en) {
    const P = this.P, s = this.seleccion; if (en) return s.lista().some((i) => s.pelea(i)) && !this._enVano(id) ? CURSOR.atacar : CURSOR.nada;
    if (id >= 0 && F.edif[P.tipo[id]] && P.bando[id] === this.mio) return recibe(P, this.mio, id) ? CURSOR.amarra : CURSOR.elige; if (id >= 0 && P.bando[id] === this.mio && !s.ids.has(id)) return CURSOR.elige;
    const p = this.camara.suelo(this.px, this.py); if (!p) return CURSOR.nada; if (this.mar >= 0) return P.mares[this.mar].q > 0 && s.pesqueros().length ? CURSOR.pesca : CURSOR.mover; return this._navega(p.x, p.z) ? CURSOR.mover : CURSOR.nada;
  }
}
