/**
 * Mouse, trackpad, teclado y dedos: convierte lo que hace la persona en selección, cámara y órdenes.
 *
 *   const entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud });
 *   entrada.actualiza(dt)      // una vez por cuadro, antes de camara.actualiza(dt); dt es tiempo real, no el de la partida
 *   marcas.actualiza(alfa, seleccion, entrada.sobre)
 *   entrada.suelta()           // al terminar
 *
 * La orden sale en el mismo evento del mouse: P.orden, marca en el piso y sonido, todo antes del próximo cuadro. Nada espera al paso del núcleo.
 * Se usan eventos de mouse y no de puntero porque con dos botones apretados a la vez los de puntero no avisan el segundo.
 */
import { TALLE } from '../vista/marcas.js';
import { CURSOR } from './cursores.js';

const MAC = /Mac|iP(hone|ad)/.test(globalThis.navigator?.platform ?? '');
const ARRASTRE = 5, TEMBLOR = 14, LINEA = 16, DOBLE = 340, BORDE = 14;      // píxeles, píxeles, píxeles, milisegundos, píxeles
const LETRA = { a: 'avanzar', m: 'mover', s: 'parar', g: 'guardia', x: 'dispersar', q: 'todas', p: 'pausa' };
const TECLA = { ' ': 'aviso', Home: 'ejercito', h: 'ejercito', Pause: 'pausa', ',': 'lento', '.': 'rapido', F1: 'teclas', '?': 'teclas', Escape: 'escape' };
const FLECHA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const EN_PUNTO = new Set(['avanzar', 'mover', 'atacar']);     // las que después piden un clic en el campo

export class Entrada {
  constructor(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud }) {
    Object.assign(this, { canvas, P, camara, seleccion, marcas, sonido, hud, mapa: mapa ?? P.mapa ?? camara.mapa });
    this.px = this.py = this.hora = 0; this.adentro = false; this.encima = false;       // encima: el cursor está sobre el campo y no sobre la barra
    this.uno = -1; this.previa = null;                                      // unidad bajo el cursor; las que tomaría la caja
    this.modo = null; this.izq = this.der = this.medio = null; this.teclas = new Set(); this.mayus = false;
    this.ultClic = { t: -1e9, tipo: -1, x: 0, y: 0 }; this.ultGrupo = { n: -1, t: -1e9 }; this.empuje = 0; this.rueda = { t: -1e9, dedos: false }; this.toques = new Map();
    this.quita = []; this._ata();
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
  suelta() { this.quita.forEach((f) => f()); this.quita = []; this.olvida(); this.canvas.style.cursor = ''; }

  /** Pérdida de foco: ninguna tecla ni botón puede quedar trabado. */
  olvida() {
    this.teclas.clear(); this._mayus(false); this.izq = this.der = this.medio = null; this.previa = null; this.adentro = false; this.empuje = 0; this.toques.clear();
    this.marcas.caja(); this.marcas.formacion(null);
  }
  _mayus(si) { if (si !== this.mayus) { this.mayus = si; this.marcas.cola(si); } }
  _lugar(e) { this.hora = e.timeStamp; const r = this.canvas.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; this.ancho = r.width; this.alto = r.height; }

  /* ---------- qué hay abajo del cursor */
  /** Rumbos de la pantalla sobre el suelo y píxeles por metro, medidos con la cámara misma. */
  _escala() {
    const w = this.ancho || this.canvas.clientWidth, h = this.alto || this.canvas.clientHeight, c = this.camara, a = c.suelo(w / 2 - 60, h / 2), b = c.suelo(w / 2 + 60, h / 2); this.ancho = w; this.alto = h;
    if (a && b) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; this.der_ = { x: dx / l, z: dz / l }; this.ppm = 120 / l; }
    // adelante: derecha girada un cuarto de vuelta (visto desde arriba con x a la izquierda cuando se mira a +z)
    this.der_ ??= { x: -1, z: 0 }; this.ppm ||= 8; this.ade_ = { x: this.der_.z, z: -this.der_.x };
  }
  _pantalla(id, sube = 0.45) { const P = this.P, k = TALLE[P.tipo[id]] ?? TALLE[0], y = this.marcas._pies(id, P.x[id], P.z[id]); return this.camara.pantalla(P.x[id], y + k.alto * sube, P.z[id]); }
  /** La unidad bajo un punto, o -1. `quiere`: 'propia' o 'enemiga' gana cuando hay dos encimadas. */
  bajo(px, py, quiere) {
    const s = this.camara.suelo(px, py); if (!s) return -1; if (!this.ppm) this._escala();
    const P = this.P, m = this.ppm, piso = 12; let mejor = -1, dm = 1.2;
    for (const id of P.cerca(s.x, s.z, 10 + 16 / m)) {
      if (!P.vivo[id]) continue; const c = this._pantalla(id), k = TALLE[P.tipo[id]] ?? TALLE[0], propia = P.bando[id] === this.mio;
      const d = Math.hypot((px - c.x) / Math.max(piso, k.r * 0.95 * m), (py - c.y) / Math.max(piso, (k.r * 0.55 + k.alto * 0.45) * m)) - (quiere && (quiere === 'propia') === propia ? 0.25 : 0);
      if (d < dm) { dm = d; mejor = id; }
    }
    return mejor;
  }
  /** Propias dentro de un rectángulo de la pantalla (con la mitad del cuerpo alcanza). */
  dentro(x0, y0, x1, y1) {
    const P = this.P, v = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), m = this.ppm || 8;
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === this.mio) { const s = this._pantalla(i), h = (TALLE[P.tipo[i]] ?? TALLE[0]).r * 0.5 * m; if (s.z <= 1 && s.x > a - h && s.x < b + h && s.y > c - h && s.y < d + h) v.push(i); }
    return v;
  }
  visibles() { return this.dentro(0, 0, this.ancho || this.canvas.clientWidth, this.alto || this.canvas.clientHeight); }
  _cerrado(x, z) { const m = this.mapa; if (!m?.paso) return false; const i = Math.floor((x + m.medio) / m.celda), j = Math.floor((z + m.medio) / m.celda); return i < 0 || j < 0 || i >= m.n || j >= m.n || m.paso[j * m.n + i] === 2; }

  /* ---------- órdenes */
  /** Orden al núcleo, marca y sonido, en ese orden y en el mismo cuadro. */
  ordena(q, { x = 0, z = 0, blanco = -1, cola = false } = {}) {
    const ids = this.seleccion.lista(); if (!ids.length) { this.sonido?.ui?.('error'); this.hud?.aviso?.('elegi'); return false; }
    this.P.orden(this.mio, { q, ids, x, z, blanco, cola });
    const c = q === 'mover' || q === 'atacar' || q === 'avanzar' ? { x, z } : this.seleccion.centro();
    this.marcas.orden(q, c.x, c.z, blanco); this.sonido?.ui?.(q); this.hud?.dice?.(q, ids); return true;
  }
  /** Una orden dada con un clic, sobre el campo o el radar. `modo` null es el clic derecho común. */
  apunta(modo, x, z, blanco = -1, cola = false) {
    if (blanco >= 0 && this.P.bando[blanco] !== this.mio && modo !== 'mover') return this.ordena('atacar', { x: this.P.x[blanco], z: this.P.z[blanco], blanco, cola });
    return this.ordena(modo === 'avanzar' || modo === 'atacar' ? 'avanzar' : 'mover', { x, z, cola });
  }
  /** Lo que hacen las teclas y los botones de la pantalla. */
  accion(q, cola = this.mayus) {
    const s = this.seleccion, hud = this.hud;
    if (EN_PUNTO.has(q)) { if (!s.n) return this.ordena(q); this._modo(this.modo === q ? null : q); this.sonido?.ui?.('boton'); return; }
    if (q === 'parar' || q === 'guardia' || q === 'dispersar') { this._modo(null); return this.ordena(q, { cola: q !== 'parar' && cola }); }
    if (q === 'todas') { this._modo(null); s.todas(); return this._elegi(); }
    if (q === 'aviso') { const a = hud?.ultimoAviso?.(); if (a) this.va(a.x, a.z); else this.sonido?.ui?.('error'); return; }
    if (q === 'ejercito') { const c = s.centro(s.n ? s.ids : s.ejercito()); if (c) this.va(c.x, c.z); return; }
    if (q === 'escape') { if (this.modo) return this._modo(null); if (s.n || s.mira >= 0) return s.limpia(); return hud?.menu?.(); }
    if (q === 'pausa') return hud?.pausa?.(); if (q === 'lento') return hud?.velocidad?.(-1); if (q === 'rapido') return hud?.velocidad?.(1); if (q === 'teclas') return hud?.teclas?.();
  }
  va(x, z) { this.camara.va(x, z); }
  _modo(q) { if (this.modo === q) return; this.modo = q; this.hud?.modo?.(q); }
  _elegi() { if (!this.seleccion.n) return; this.sonido?.ui?.('elige'); this.hud?.dice?.('elige', this.seleccion.lista()); }

  /* ---------- mouse */
  _baja(e) {
    window.focus(); document.activeElement?.blur?.(); e.preventDefault(); this._lugar(e); this.adentro = this.encima = true; this._mayus(e.shiftKey); this._escala();
    let b = e.button; if (MAC && b === 0 && e.ctrlKey) b = 2;                // en Mac, Ctrl+clic es el clic derecho
    if (b === 1 || (b === 0 && e.altKey)) { this.medio = { x: this.px, y: this.py, boton: e.button }; return; }
    if (b === 0) return this._bajaIzq(e); if (b === 2) return this._bajaDer(e);
  }
  _bajaIzq(e) {
    const s = this.camara.suelo(this.px, this.py);
    if (this.modo) {                                                          // A + clic: sale al apretar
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
    if (this.modo) return this._modo(null); if (this.izq) { this.izq = null; this.previa = null; this.marcas.caja(); return; }
    if (!this.seleccion.n) return; const id = this.bajo(this.px, this.py, 'enemiga'), s = this.camara.suelo(this.px, this.py);
    if (id >= 0 && this.P.bando[id] !== this.mio) return this.apunta(null, 0, 0, id, e.shiftKey);
    if (!s) return; this.der = { x: this.px, y: this.py, s, mayus: e.shiftKey, boton: e.button, linea: null };
    if (!e.shiftKey) this.apunta(null, s.x, s.z);                             // con Mayús espera a que suelte, para no sumar dos veces a la cola
  }
  _mueve(e) {
    this._lugar(e); this.adentro = true; this.encima = e.target === this.canvas || !!(this.izq || this.der || this.medio); this._mayus(e.shiftKey);
    // si soltó afuera del marco, el navegador no avisó: se cierra acá
    const baja = (o) => o && !(e.buttons & (o.boton === 0 ? 1 : o.boton === 1 ? 4 : 2)); if (baja(this.medio)) this.medio = null; if (baja(this.izq)) this._finIzq(); if (baja(this.der)) this._finDer();
    if (this.medio) return this._arrastra();
    const i = this.izq; if (i && !i.caja && Math.hypot(this.px - i.x, this.py - i.y) > ARRASTRE) i.caja = true;
    if (i?.caja) this._caja();
    const d = this.der; if (d && !d.linea && Math.hypot(this.px - d.x, this.py - d.y) > LINEA && this.seleccion.n > 1) d.linea = [];
    if (d?.linea) this._linea();
  }
  _sube(e) {
    this._lugar(e); const b = e.button;
    if (this.medio?.boton === b) this.medio = null; if (this.izq?.boton === b) this._finIzq(e.shiftKey); if (this.der?.boton === b) this._finDer();
  }
  /** La punta donde empezó la caja queda pegada al suelo: si la cámara se mueve por el borde, la caja crece. */
  _origen(i) { if (!i.s) return i; const p = this.camara.pantalla(i.s.x, i.s.y, i.s.z); return Number.isFinite(p.x) && p.z <= 1 ? p : i; }
  _caja() { const i = this.izq, o = this._origen(i); this.marcas.caja(o.x, o.y, this.px, this.py); this.previa = this.seleccion.filtraCaja(this.dentro(o.x, o.y, this.px, this.py)); }
  _finIzq(mayus) {
    const i = this.izq, s = this.seleccion; this.izq = null; this.marcas.caja(); this.previa = null; mayus = mayus ?? i.mayus;
    if (i.caja && Math.hypot(this.px - i.x, this.py - i.y) < TEMBLOR && this.bajo(i.x, i.y, 'propia') >= 0) { this.px = i.x; this.py = i.y; i.caja = false; }   // un clic con temblor no es una caja
    if (i.caja) { const o = this._origen(i), n = s.n; s.caja(this.dentro(o.x, o.y, this.px, this.py), mayus); if (s.n && (s.n !== n || !mayus)) this._elegi(); return; }
    const id = this.bajo(this.px, this.py, 'propia'); if (id < 0) { if (!mayus && i.ya == null) s.limpia(); return; }
    if (!s.propia(id)) { if (!mayus) s.pon([id]); return; }                  // una enemiga: se la mira, no se la manda
    if (i.todas || this._esDoble(id)) { s.delTipo(id, this.visibles(), mayus); this.ultClic.t = i.todas ? -1e9 : this.hora; return this._elegi(); }   // el tercer clic de una seguidilla no deja una sola
    if (mayus) { if (s.alterna([id]) > 0) this._elegi(); } else if (i.ya !== id) { s.pon([id]); this._elegi(); }
    this.ultClic = { t: this.hora, tipo: this.P.tipo[id], x: this.px, y: this.py };
  }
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
    const v = d.linea, P = this.P, por = Math.max(1, Math.ceil(v.length / 28)); let k = 0, x = 0, z = 0;
    while (k < v.length) {
      const g = [v[k++]]; while (g.length < por && k < v.length && v[k].fila === g[0].fila) g.push(v[k++]);
      P.orden(this.mio, { q: 'mover', ids: g.map((p) => p.id), x: g.reduce((s, p) => s + p.x, 0) / g.length, z: g.reduce((s, p) => s + p.z, 0) / g.length, cola: d.mayus });
    }
    for (const p of v) { x += p.x / v.length; z += p.z / v.length; } this.marcas.orden('mover', x, z); this.sonido?.ui?.('mover'); this.hud?.dice?.('mover', this.seleccion.lista());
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

  /* ---------- dedos en una pantalla: uno mueve la cámara, dos acercan, un toque elige */
  _dedos(e) {
    e.preventDefault(); const r = this.canvas.getBoundingClientRect(), v = [...e.touches].map((t) => ({ x: t.clientX - r.left, y: t.clientY - r.top })), c = v.length ? { x: v.reduce((s, p) => s + p.x, 0) / v.length, y: v.reduce((s, p) => s + p.y, 0) / v.length } : null;
    const d = v.length > 1 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0, a = this.dedo;
    if (e.type === 'touchmove' && a && a.n === v.length && c) {
      const s = this.camara.suelo(a.c.x, a.c.y), f = this.camara.suelo(c.x, c.y); if (s && f) this._corre(s.x - f.x, s.z - f.z); if (d && a.d) this.camara.acerca(a.d / d, c.x, c.y);
      this.dedo = { ...a, c, d, corrio: a.corrio + Math.hypot(c.x - a.c.x, c.y - a.c.y) }; return;
    }
    if (e.type === 'touchend' && !v.length && a && a.corrio < 10 && a.max === 1) { this.px = a.c.x; this.py = a.c.y; this._escala(); const id = this.bajo(this.px, this.py, 'propia'); if (id >= 0) { this.seleccion.pon([id]); this._elegi(); } else this.seleccion.limpia(); }
    this.dedo = c ? { n: v.length, c, d, corrio: a?.corrio ?? 0, max: Math.max(a?.max ?? 0, v.length) } : null;
  }

  /* ---------- teclado */
  _tecla(e) {
    this.hora = e.timeStamp; if (e.target?.closest?.('textarea,input,select')) return; this._mayus(e.shiftKey); if (this.hud?.abierto) return;   // con un cartel abierto manda el cartel
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey, num = /^Digit(\d)$/.exec(e.code)?.[1];
    if (num != null) { e.preventDefault(); if (!e.repeat) this._grupo(+num, ctrl, e.shiftKey); return; }
    if (FLECHA[k]) { e.preventDefault(); this.teclas.add(k); return; }
    if (k === '+' || k === '=' || k === 'PageUp' || k === '-' || k === 'PageDown') { if (ctrl) return; e.preventDefault(); this._escala(); this.camara.acerca(k === '-' || k === 'PageDown' ? 1.16 : 1 / 1.16, this.ancho / 2, this.alto / 2); return; }
    if (ctrl) { if (k === 'a') { e.preventDefault(); this.accion('todas'); } else if ('sgxqm'.includes(k)) e.preventDefault(); return; }
    // por letra y no por lugar, para que coincida con lo que dice el botón; en teclados sin letras latinas vale el lugar
    const l = LETRA[k] ?? TECLA[k] ?? (k.length === 1 && k > '\x7f' ? LETRA[/^Key(\w)$/.exec(e.code)?.[1]?.toLowerCase()] : undefined); if (!l) return;
    e.preventDefault(); if (e.repeat) return; this.accion(l, e.shiftKey);
  }
  _suelta(e) { this._mayus(e.shiftKey); this.teclas.delete(e.key); }
  /** Ctrl o Mayús + número guarda; el número solo llama; dos veces seguidas, además centra. */
  _grupo(n, ctrl, mayus) {
    const s = this.seleccion; if (ctrl || mayus) { if (s.n) { s.guarda(n); this.sonido?.ui?.('grupo'); this.hud?.grupoGuardado?.(n); } else this.sonido?.ui?.('error'); return; }
    this.llama(n, this.hora);
  }
  llama(n, ya = performance.now()) {
    const s = this.seleccion, doble = this.ultGrupo.n === n && ya - this.ultGrupo.t < 420; this.ultGrupo = { n, t: ya }; this._modo(null);
    if (!s.llama(n)) return this.sonido?.ui?.('error'); if (doble) { const c = s.centro(); this.va(c.x, c.z); } else this._elegi();
  }

  /* ---------- cada cuadro */
  actualiza(dt) {
    dt = Math.min(dt, 0.1); this.seleccion.filtra(); if (!this.seleccion.n && this.modo) this._modo(null); this._escala();
    const quieta = this.hud?.abierto; let x = 0, y = 0; for (const k of this.teclas) { x += FLECHA[k][0]; y += FLECHA[k][1]; }
    let bx = 0, by = 0;
    if (this.adentro && !this.medio && !quieta && document.hasFocus() && this.hud?.ajuste?.('borde') !== 'no') {
      const m = this.encima ? BORDE : 3;                                      // sobre la barra sólo cuenta el filo de la pantalla
      bx = this.px < m ? -1 : this.px > this.ancho - m ? 1 : 0; by = this.py < m ? 1 : this.py > this.alto - m ? -1 : 0;
    }
    x = Math.sign(x || bx); y = Math.sign(y || by); if (quieta) x = y = 0;
    this.empuje = x || y ? Math.min(1, this.empuje + dt * 6) : 0;
    if (x || y) { const v = (this.camara.dist * 0.95 + 8) * (0.35 + 0.65 * this.empuje) * dt / Math.hypot(x, y); this.camara.mueve(x * v, -y * v); }
    if (this.izq?.caja) this._caja();
    this.uno = this.encima && this.adentro && !this.medio && !quieta && !this.izq?.caja && !this.der?.linea ? this.bajo(this.px, this.py, this.modo ? 'enemiga' : undefined) : -1;
    this._cursor(bx, by);
  }
  _cursor(bx, by) {
    const s = this.seleccion, id = this.uno, en = id >= 0 && this.P.bando[id] !== this.mio; let c;
    if (this.medio) c = CURSOR.agarra; else if (this.izq?.caja) c = CURSOR.normal; else if (bx || by) c = CURSOR.borde(bx, -by);
    else if (this.modo) c = en && this.modo !== 'mover' ? CURSOR.atacar : this.modo === 'mover' ? CURSOR.mover : CURSOR.avanzar;
    else if (!s.n) c = id >= 0 ? CURSOR.elige : CURSOR.normal;
    else if (en) c = CURSOR.atacar; else if (id >= 0 && !s.ids.has(id)) c = CURSOR.elige;
    else { const p = this.camara.suelo(this.px, this.py); c = p && !this._cerrado(p.x, p.z) ? CURSOR.mover : CURSOR.nada; }
    if (c !== this._c) this.canvas.style.cursor = this._c = c;
  }
}
