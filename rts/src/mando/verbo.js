/**
 * Los verbos de cada facción, del lado del mouse y del teclado. Lo arma Entrada sólo si se juega con las reglas de cada una (`P.conLey`); si no, no existe.
 * Tres formas: `ya` sale al apretar · `punto` se apunta y sale con un clic · `linea` se aprieta, se arrastra y sale al soltar, en una sola orden.
 * Mientras se apunta, el fantasma, el cursor tachado y el motivo salen de `P.puede` con la misma orden que después se manda: no hay una cuenta para mirar y otra para hacer.
 * Esc, el clic derecho o apretar de nuevo lo mismo lo sueltan. Con Mayús queda en la mano para otro.
 */
import { CURSOR } from './cursores.js';
import { frasea } from './razones.js';
import { verbos, suyo, sirven, pide, cuarto, DE_ENTRADA } from './ley.js';
import { enTregua, TREGUA } from '../nucleo/propio/reglas.js';

const TRAZO = 2;                                       // metros: con menos, no es un trazo y no manda nada

export class Verbos {
  /** `e`: la Entrada, que es la que sabe del mouse, de la cámara y de lo elegido. */
  constructor(e) { this.e = e; this.P = e.P; this.b = Math.max(0, e.mio); this.L = verbos(this.P, this.b); this.V = null; this.traza = null; this.aprieta = null; this.no = ''; this.clics = suyo(this.P, this.b).clic ?? []; }

  /** Qué hace una letra. undefined: nada de acá, vale lo de siempre. */
  tecla(w, mayus) { if (w === 'y') return 'grupo'; const l = w.toUpperCase(), de = (t) => this.L.find((V) => V.tecla === t); return ((mayus && de(`Mayús+${l}`)) || de(l))?.q; }
  /** La tecla o el botón. El que además se puede mantener apretado espera a que lo suelten o a que se llene el anillo. */
  toca(q) { const V = this.L.find((v) => v.q === q); if (!V) return this.e.sonido?.ui?.('error'); if (V.mantiene) this.aprieta = { V, f: 0 }; else this._da(V); }
  alza() { const a = this.aprieta; this.aprieta = null; if (a) this._da(a.V); }
  /** Soltaron una letra: sólo cuenta la del que se está apretando. En un teclado sin letras latinas vale el lugar. */
  suelta(ev) { const l = this.aprieta?.V.tecla.at(-1); if (l && (ev.key.toUpperCase() === l || ev.code === `Key${l}`)) this.alza(); }
  _da(V) {
    const e = this.e, otra = this.V === V; e._modo(null); if (otra) return e.sonido?.ui?.('boton');
    if (V.quien && !sirven(this.P, V, e.seleccion.lista()).length) return e._no('quienes', this._d());
    if (V.forma === 'ya') return this.manda(V, this._pide(V)); this.V = V; e._modo('propio'); e.sonido?.ui?.('boton'); this.fantasma();
  }
  _pide(V, mas) { return pide(this.P, this.b, V, { ids: this.e.seleccion.lista(), ...mas }); }
  /** Lo que hace falta para decir un «no» en palabras. */
  _d(en = 0, V = this.V) { const P = this.P; return { q: 'propio', k: V?.tipo, en, fac: P.bandos[this.b].fac, eco: P.eco[this.b] }; }
  /** Manda la orden, y acusa recibo en el campo, en el oído y en el texto. */
  manda(V, o) {
    const e = this.e, P = this.P; if (P.orden(this.b, o) === false) return e._no(P.no || 'nada', this._d(P.noEn, V)); const luego = P.luego, i = o.blanco ?? -1, x = o.x2 ?? o.x ?? P.x[i], z = o.z2 ?? o.z ?? P.z[i];
    if (Number.isFinite(x)) e.marcas.orden('propio', x, z, i); e.sonido?.ui?.('propio'); e.hud?.propio?.mando(V, luego && frasea(luego, this._d()), x, z); return true;
  }

  /* ---------- apuntando */
  /** La orden que saldría si se hiciera clic ahora, o null si el cursor no está en el campo. */
  _apunta() {
    const e = this.e, V = this.V, t = this.traza, s = t || (e.encima && e.adentro && !e.medio) ? e.camara.suelo(e.px, e.py) : null; if (!s) return null;
    if (V.forma === 'linea') return this._pide(V, { x: t?.x ?? s.x, z: t?.z ?? s.z, x2: s.x, z2: s.z }); return this._pide(V, { x: s.x, z: s.z, blanco: e.bajo(e.px, e.py) });
  }
  _largo(o) { return Math.hypot(o.x2 - o.x, o.z2 - o.z); }
  /** En cada cuadro. Con una línea sin empezar no hay largo que preguntar: valen sólo los «no» que no dependen de dónde termina. */
  fantasma() {
    const e = this.e, P = this.P, V = this.V, o = this._apunta(); if (!o) return this._borra(); const corta = V.forma === 'linea' && this._largo(o) < TRAZO; let no = P.puede(this.b, o); const en = P.noEn, luego = P.luego;
    if (corta && no !== 'circulo' && !DE_ENTRADA.has(no)) no = ''; this.o = o; this.no = no; e.vistas?.fantasma(V, o, no, corta);
    const t = [no ? frasea(no, this._d(en)) : luego && frasea(luego, this._d()), V.dice?.(P, this.b, o, no)].filter(Boolean).join('. '); e.hud?.rotulo?.(t || null, e.px, e.py, no ? true : luego ? 'ojo' : 'bien');
  }
  _borra() { this.o = null; this.no = ''; this.e.vistas?.fantasma(null); this.e.hud?.rotulo?.(null); }
  /** Se soltó el modo, por lo que sea. */
  deja() { this.V = this.traza = null; this._borra(); }
  /** Perdió el foco: ni un trazo ni una tecla pueden quedar a medias. */
  olvida() { this.traza = this.aprieta = null; }
  /** ¿Queda alguien elegido para esto? El que no manda a nadie no mira lo elegido. */
  sirve() { return !this.V?.quien || sirven(this.P, this.V, this.e.seleccion.lista()).length > 0; }

  /* ---------- el mouse */
  baja(ev) {
    const e = this.e, P = this.P, o = this._apunta(); if (!o) return;
    if (this.V.forma === 'linea') { const no = P.puede(this.b, o); if (no === 'circulo' || DE_ENTRADA.has(no)) return e._no(no, this._d(P.noEn)); this.traza = { x: cuarto(o.x), z: cuarto(o.z), boton: ev.button }; return this.fantasma(); }
    if (this.manda(this.V, o) === true && !ev.shiftKey) e._modo(null);
  }
  /** Soltó: la segunda punta. Si no salió, queda en la mano para probar de nuevo. */
  sube(ev) { const t = this.traza; if (!t || t.boton !== ev.button) return; const o = this._apunta(), V = this.V; this.traza = null; if (o && this._largo(o) >= TRAZO && this.manda(V, o) === true && !ev.shiftKey) this.e._modo(null); }

  /** El clic derecho que es un verbo, si eso es lo que pide lo que hay abajo del cursor: { V, o } o null. */
  _clic(blanco) {
    const e = this.e, P = this.P, ids = e.seleccion.lista(); if (!this.clics.length || !ids.length) return null; const p = e.camara.suelo(e.px, e.py); if (!p) return null;
    for (const V of this.clics) { const r = V.cuando(P, this.b, ids, blanco, p); if (r) return { V, o: { ...pide(P, this.b, { quien: 'todos', ...V }, { ids, x: p.x, z: p.z, blanco }), ...(typeof r === 'object' ? r : {}) } }; } return null;
  }
  clic() { const c = this._clic(this.e.bajo(this.e.px, this.e.py)); if (!c) return false; this.manda(c.V, c.o); return true; }
  /** Sin nada en la mano: si el clic derecho sería uno de los nuestros, lo dice y contesta que sí. */
  mira() { const e = this.e, P = this.P; this.pasa = null; if (!this.clics.length || !e.encima || !e.adentro || e.medio || e.izq?.caja) return false; const c = this._clic(e.uno); if (!c) return false; const no = P.puede(this.b, c.o), en = P.noEn; this.pasa = no ? CURSOR.nada : CURSOR.bandera; e.hud?.rotulo?.([no && frasea(no, this._d(en)), c.V.dice?.(P, this.b, c.o, no)].filter(Boolean).join('. ') || null, e.px, e.py, no ? true : 'bien'); return true; }

  /* ---------- cada cuadro, y lo que muestra el botón */
  actualiza(dt, quieta) { const a = this.aprieta; if (quieta) this.aprieta = null; else if (a && (a.f += dt / a.V.mantiene) >= 1) { this.aprieta = null; this.e._modo(null); this.manda(a.V, this._pide(a.V, { largo: true })); } if (this.V) this.fantasma(); }
  get cursor() { return this.no ? CURSOR.nada : this.V?.tipo ? CURSOR.obra : CURSOR.bandera; }
  /** Por qué ese botón está apagado, sin contar el lugar: { no, en }. Se pregunta por el medio de lo que se está mirando. */
  estado(V) {
    const P = this.P; if (V.quien && !sirven(P, V, this.e.seleccion.lista()).length) return { no: 'quienes', en: 0 }; if (P.ley[this.b].hace[V.v].tregua && enTregua(P)) return { no: 'tregua', en: TREGUA - P.t };
    const { x, z } = this.e.camara.foco, no = P.puede(this.b, this._pide(V, V.forma === 'ya' ? {} : V.forma === 'linea' ? { x, z, x2: x, z2: z } : { x, z })); return V.forma === 'ya' ? { no, en: P.noEn } : { no: DE_ENTRADA.has(no) ? no : '', en: P.noEn };
  }
}
