/**
 * Los verbos de cada facción, del lado del mouse y del teclado. Lo arma Entrada sólo si se juega con las reglas de cada una (`P.conLey`); si no, no existe.
 * Tres formas: `ya` sale al apretar · `punto` se apunta y sale con un clic · `linea` se aprieta, se arrastra y sale al soltar, en una sola orden.
 * Mientras se apunta, el fantasma, el cursor tachado y el motivo salen de `P.puede` con la misma orden que después se manda: no hay una cuenta para mirar y otra para hacer.
 * Esc, el clic derecho o apretar de nuevo lo mismo lo sueltan. Con Mayús queda en la mano para otro.
 * El que tiene de qué elegir (`opciones`) lleva en la mano una de ellas, y se acuerda de la última: se cambia con su número o tocando su tarjeta, sin soltarlo.
 * El que además se puede mantener apretado: si se apunta, queda en la mano al apretar y lo otro sale si se llena el anillo; si es `ya`, no se sabe cuál de los dos es hasta que lo sueltan.
 */
import { CURSOR } from './cursores.js';
import { frasea } from './razones.js';
import { verbos, suyo, sirven, pide, cuarto, DE_ENTRADA } from './ley.js';
import { enTregua, TREGUA, MOTIVOS } from '../nucleo/propio/reglas.js';
import { F } from '../nucleo/datos.js';

const TRAZO = 2;                                       // metros: con menos, no es un trazo y no manda nada

export class Verbos {
  /** `e`: la Entrada, que es la que sabe del mouse, de la cámara y de lo elegido. */
  constructor(e) { this.e = e; this.pasa = null; this.P = e.P; this.b = Math.max(0, e.mio); this.L = verbos(this.P, this.b); this.V = null; this.traza = null; this.aprieta = null; this.no = ''; this.cual = {}; this.clics = suyo(this.P, this.b).clic ?? []; }

  /** Qué hace una letra. undefined: nada de acá, vale lo de siempre. */
  tecla(w, mayus) { if (w === 'y') return mayus ? 'mejorar' : 'grupo'; const l = w.toUpperCase(), de = (t) => this.L.find((V) => V.tecla === t); return ((mayus && de(`Mayús+${l}`)) || de(l))?.q; }
  /** La tecla o el botón. El que se apunta no espera a que lo suelten: el clic puede venir antes. */
  toca(q) { const V = this.L.find((v) => v.q === q); if (!V) return this.e.sonido?.ui?.('error'); if (this.funda(V)) return this.e.construye(V.funda); if (V.mantiene) this.aprieta = { V, f: 0 }; if (!V.mantiene || V.forma !== 'ya') this._da(V); }
  alza() { const a = this.aprieta; this.aprieta = null; if (a?.V.forma === 'ya') this._da(a.V); }
  /** Esc o el clic derecho con algo apretado: ni lo uno ni lo otro. */
  corta() { const { V } = this.aprieta; this.olvida(); if (V.forma !== 'ya') this.e._modo(null); }
  /** Soltaron una letra: sólo cuenta la del que se está apretando. En un teclado sin letras latinas vale el lugar. */
  suelta(ev) { const l = this.aprieta?.V.tecla.at(-1); if (l && (ev.key.toUpperCase() === l || ev.code === `Key${l}`)) this.alza(); }
  _da(V) {
    const e = this.e, otra = this.V === V; e._modo(null); if (otra) return e.sonido?.ui?.('boton');
    if (!this.sirve(V)) return this._nadie(V);
    if (V.forma === 'ya') { if (!this._segura(V)) this.manda(V, this._pide(V)); return; } this.V = V; e._modo('propio'); e.sonido?.ui?.('boton'); this.fantasma();
  }
  /** El que pide dos veces lo mismo (`segura`): la primera dice qué se pierde. Vale para los mismos elegidos y por tres segundos y medio, como al demoler. */
  _segura(V) {
    const e = this.e, ids = e.seleccion.lista(), P = this.P, t = V.segura?.(P, this.b, this.elegidos(V)); if (!t || P.puede(this.b, this._pide(V))) return false; const de = `${V.q} ${ids.join()}`, ya = performance.now();
    if (e.segura?.de === de && ya - e.segura.t < 3500) { e.segura = null; return false; } e.segura = { de, t: ya }; e.sonido?.ui?.('boton'); e.hud?.aviso?.('no', t); return true;
  }
  _nadie(V) { return this.e._no('quienes', { ...this._d(V), en: 0, datos: null }); }
  _pide(V, mas, k = this.kDe(V)) { return pide(this.P, this.b, V.opciones ? { ...V, k } : V, { ids: this.e.seleccion.lista(), ...mas }); }
  /** Con cuál de sus opciones saldría: la última que se eligió, o la primera. */
  kDe(V) { const L = V?.opciones?.(this.P, this.b); return L?.length ? (L.find((o) => o.k === this.cual[V.q]) ?? L[0]).k : V?.k; }
  /** Elige una, por su clave. Lo que se toca en el campo tiene que saber cuál es: se lo dice a las piezas. */
  elige(V, k) { this.cual[V.q] = k; if (this.e.vistas?.piezas) this.e.vistas.piezas.elegido[V.v] = k; this.e.sonido?.ui?.('boton'); if (this.e.hud?.propio) this.e.hud.propio.t = 0; }
  /** Un número con el verbo en la mano: la tarjeta que lleva ese número. Si no hay de qué elegir, sigue siendo el grupo. */
  numero(n) { const o = this.V?.opciones?.(this.P, this.b)[n - 1]; if (o) this.elige(this.V, o.k); return !!this.V?.opciones; }
  /** Lo que hace falta para decir en palabras lo que el núcleo acaba de contestar. */
  _d(V = this.V) { const P = this.P; return { q: 'propio', k: V?.tipo, en: P.noEn, datos: P.noDatos, fac: P.bandos[this.b].fac, eco: P.eco[this.b] }; }
  /** Manda la orden, y acusa recibo en el campo, en el oído y en el texto. */
  manda(V, o) {
    const e = this.e, P = this.P; const va = P.orden(this.b, o), d = this._d(V); if (va === false) return e._no(P.no || 'nada', d); const luego = P.luego, i = o.blanco ?? -1, x = o.x2 ?? o.x ?? P.x[i], z = o.z2 ?? o.z ?? P.z[i];
    if (Number.isFinite(x)) e.marcas.orden('propio', x, z, i); e.sonido?.ui?.('propio'); e.hud?.propio?.mando(V, luego && frasea(luego, d), x, z); return true;
  }

  /* ---------- apuntando */
  /** La orden que saldría si se hiciera clic ahora, o null si el cursor no está en el campo: sobre un botón, sobre el radar o afuera de la ventana no se apunta a nada, ni a mitad de un trazo. */
  _apunta() {
    const e = this.e, V = this.V, t = this.traza, s = e.encima && e.adentro && !e.medio ? e.camara.suelo(e.px, e.py) : null; if (!s) return null;
    if (V.forma === 'linea') return this._pide(V, { x: t?.x ?? s.x, z: t?.z ?? s.z, x2: s.x, z2: s.z }); return this._pide(V, { x: s.x, z: s.z, blanco: e.bajo(e.px, e.py) });
  }
  _largo(o) { return Math.hypot(o.x2 - o.x, o.z2 - o.z); }
  /** En cada cuadro. Con una línea sin empezar no hay largo que preguntar: valen sólo los «no» que no dependen de dónde termina. */
  fantasma() {
    const e = this.e, P = this.P, V = this.V, o = this._apunta(); if (!o) return this._borra(); const corta = V.forma === 'linea' && this._largo(o) < TRAZO; let no = P.puede(this.b, o); const luego = P.luego, d = this._d();
    if (corta && no !== 'circulo' && !DE_ENTRADA.has(no)) no = ''; this.o = o; this.no = no; e.vistas?.fantasma(V, o, no, corta);
    const t = [(no || luego) && frasea(no || luego, d), V.dice?.(P, this.b, o, no)].filter(Boolean).join('. '); e.hud?.rotulo?.(t || null, e.px, e.py, no ? true : luego ? 'ojo' : 'bien');
  }
  _borra() { this.o = null; this.no = ''; this.e.vistas?.fantasma(null); this.e.hud?.rotulo?.(null); }
  /** Se soltó el modo, por lo que sea. */
  deja() { this.V = this.traza = null; this._borra(); }
  /** Perdió el foco: ni un trazo ni una tecla pueden quedar a medias. */
  olvida() { this.traza = this.aprieta = null; }
  /** El botón que, sin nadie elegido que sepa hacer lo suyo, levanta un edificio (`funda`). */
  funda(V) { return !!V.funda && !this.elegidos(V).length; }
  /** ¿Queda alguien elegido para esto? El que no manda a nadie no mira lo elegido, y al `solo` se lo busca su ley. */
  sirve(V = this.V) { return !V?.quien || !!V.solo || this.elegidos(V).length > 0; }
  elegidos(V) { return sirven(this.P, V, this.e.seleccion.lista()); }

  /* ---------- el mouse */
  baja(ev) {
    this.aprieta = null; const e = this.e, P = this.P; if (!this.sirve()) return e._modo(null); const o = this._apunta(); if (!o) return;   // cayó el último en este mismo momento: no hay a quién mandar ni nada que explicar
    if (this.V.forma === 'linea') { const no = P.puede(this.b, o); if (no === 'circulo' || DE_ENTRADA.has(no)) return e._no(no, this._d()); this.traza = { x: cuarto(o.x), z: cuarto(o.z), boton: ev.button }; return this.fantasma(); }
    if (this.manda(this.V, o) === true && !ev.shiftKey) e._modo(null);
  }
  /** Soltó: la segunda punta. Si soltó donde no hay campo, el trazo se pierde y no sale nada. Si no salió, queda en la mano para probar de nuevo. */
  sube(ev) {
    const e = this.e, V = this.V, t = this.traza; if (!t || t.boton !== ev.button) return; const o = document.elementFromPoint(ev.clientX, ev.clientY) === e.canvas ? this._apunta() : null; this.traza = null;
    if (!this.sirve()) return e._modo(null); if (o && this._largo(o) >= TRAZO && this.manda(V, o) === true && !ev.shiftKey) e._modo(null);
  }

  /** El clic derecho que es un verbo, si eso es lo que pide lo que hay abajo del cursor: { V, o } o null. */
  _clic(blanco, p = this.e.camara.suelo(this.e.px, this.e.py)) {
    const e = this.e, P = this.P, ids = e.seleccion.lista(); if (!this.clics.length || !ids.length || !p) return null;
    for (const V of this.clics) { const r = V.cuando(P, this.b, ids, blanco, p); if (r) return { V, o: { ...pide(P, this.b, { quien: 'todos', ...V }, { ids, x: p.x, z: p.z, blanco }), ...(typeof r === 'object' ? r : {}) } }; } return null;
  }
  clic() { return this._manda1(this._clic(this.e.bajo(this.e.px, this.e.py))); }
  /** El mismo, dado en el radar: vale el edificio o el pueblo que haya a menos de `R` metros. */
  clicEn(p, R) { const P = this.P; let m = -1, d = R * R; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && F.edif[P.tipo[i]]) { const q = (P.x[i] - p.x) ** 2 + (P.z[i] - p.z) ** 2; if (q < d) { d = q; m = i; } } return this._manda1(this._clic(m, m < 0 ? p : { x: P.x[m], z: P.z[m] })); }
  _manda1(c) { if (c) this.manda(c.V, c.o); return !!c; }
  /** Sin un verbo en la mano: si el clic derecho sería uno de los nuestros, si las reglas no van a dejar hacer lo de siempre o si las del otro tienen algo que decir de ese lugar, lo dice y contesta que sí. */
  mira() {
    const e = this.e, P = this.P; if (!e.encima || !e.adentro || e.medio || e.izq?.caja || e.hud?.abierto) return false; const c = e.modo ? null : this._clic(e.uno); if (!c) return this._comun();
    const no = P.puede(this.b, c.o), luego = P.luego, d = this._d(c.V); this.pasa = no ? CURSOR.nada : CURSOR.bandera; e.hud?.rotulo?.([(no || luego) && frasea(no || luego, d), c.V.dice?.(P, this.b, c.o, no)].filter(Boolean).join('. ') || null, e.px, e.py, no ? true : luego ? 'ojo' : 'bien'); return true;
  }
  /** Una orden de siempre a la tropa, preguntada antes de darla: por qué no se va a poder, o que queda para después. Los «no» de siempre los sigue mostrando el cursor de siempre. */
  _comun() {
    const e = this.e, P = this.P, s = e.seleccion, b = this.b, m = e.modo, ids = s.edificio < 0 ? s.lista().filter((i) => !s.obrera(i)) : []; if (!ids.length || (m && m !== 'mover' && m !== 'avanzar')) return false; const p = e.camara.suelo(e.px, e.py); if (!p) return false;
    const id = m === 'mover' ? -1 : e.uno, en = id >= 0 && P.bando[id] === 1 - b, l = en ? { x: P.x[id], z: P.z[id] } : { x: p.x, z: p.z }, no = P.puede(b, { q: en ? 'atacar' : m ?? 'mover', ids, ...l, blanco: en ? id : -1, cola: e.mayus });
    const dice = no ? (MOTIVOS.includes(no) || P.ley[b].motivos?.includes(no)) && no : P.luego, t = [dice && frasea(dice, this._d(null)), !no && suyo(P, 1 - b).ojo?.(P, 1 - b, ids, l.x, l.z)].filter(Boolean).join('. '); if (!t) return false; if (no) this.pasa = CURSOR.nada; e.hud?.rotulo?.(t, e.px, e.py, no ? true : 'ojo'); return true;
  }

  /* ---------- cada cuadro, y lo que muestra el botón */
  /** `quieta`: hay una ventana abierta (la ayuda, el menú). Lo que estaba a medias se suelta, y no se apunta a nada; el verbo queda en la mano. */
  actualiza(dt, quieta) {
    this.pasa = null; if (quieta) { this.olvida(); return void (this.V && this._borra()); } const a = this.aprieta;
    if (a && (a.f += dt / a.V.mantiene) >= 1) { this.aprieta = null; if (a.V.forma === 'ya') this.e._modo(null); if (!this.sirve(a.V)) this._nadie(a.V); else if (this.manda(a.V, this._pide(a.V, { largo: true })) === true) this.e._modo(null); } if (this.V) this.fantasma();
  }
  get cursor() { return this.no ? CURSOR.nada : this.V?.tipo ? CURSOR.obra : CURSOR.bandera; }
  /** Por qué ese botón está apagado, sin contar el lugar: { no, en, datos }. Se pregunta por el medio de lo que se está mirando. `k`: por una de sus opciones, y no por la elegida. */
  estado(V, k = this.kDe(V)) {
    const P = this.P; if (this.funda(V)) return { no: P.puede(this.b, { q: 'construir', tipo: V.funda }), en: 0, datos: P.noDatos }; if (!this.sirve(V)) return { no: 'quienes', en: 0 }; if (P.ley[this.b].hace[V.v].tregua && enTregua(P)) return { no: 'tregua', en: TREGUA - P.t };
    const { x, z } = this.e.camara.foco; let no = P.puede(this.b, this._pide(V, V.forma === 'ya' ? {} : V.forma === 'linea' ? { x, z, x2: x, z2: z } : { x, z }, k));
    if (no && V.mantiene && V.forma === 'ya') { const { noEn, noDatos } = P, otro = P.puede(this.b, this._pide(V, { largo: true }, k)); if (!otro || otro === 'espera') no = otro; else { P.noEn = noEn; P.noDatos = noDatos; } }   // el toque no hace nada, pero mantenerlo sí: el botón no va apagado, o dice cuánto falta para eso
    return { no: V.forma === 'ya' || DE_ENTRADA.has(no) || V.fijos?.includes(no) ? no : '', en: P.noEn, datos: P.noDatos };
  }
}
