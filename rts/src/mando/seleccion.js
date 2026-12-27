/**
 * Lo que está elegido y los grupos. Sin DOM ni three: sólo lee los arreglos de la partida, así se prueba en node.
 *
 * `ids` es un Set con las unidades propias elegidas. `mira` es una enemiga (o -1) que se está mirando sin poder mandarla.
 * `version` cambia cada vez que cambia lo elegido o un grupo: el que dibuja compara el número y no rehace nada de más.
 */
const SIN_PELEA = new Set(['ing', 'cos']);           // etapas siguientes: ingeniero y cosechadora no entran en «todas las de pelea»

export class Seleccion {
  constructor(P, { bando = 0, tipos = [] } = {}) {
    this.P = P; this.bando = bando; this.tipos = tipos;
    this.ids = new Set(); this.mira = -1; this.version = 0;
    this.grupos = Array.from({ length: 10 }, () => new Set());
  }

  get n() { return this.ids.size; }
  propia(id) { return id >= 0 && this.P.vivo[id] === 1 && this.P.bando[id] === this.bando; }
  pelea(id) { return !SIN_PELEA.has(this.tipos[this.P.tipo[id]]); }

  /** Reemplaza lo elegido. Una sola enemiga queda como «mirada». Devuelve cuántas propias quedaron. */
  pon(lista) {
    const v = [...lista]; this.ids.clear(); this.mira = -1;
    for (const id of v) if (this.propia(id)) this.ids.add(id);
    if (!this.ids.size && v.length === 1 && this.P.vivo[v[0]]) this.mira = v[0];
    this.version++; return this.ids.size;
  }
  suma(lista) { let c = 0; for (const id of lista) if (this.propia(id) && !this.ids.has(id)) { this.ids.add(id); c++; } if (c) { this.mira = -1; this.version++; } return c; }
  saca(lista) { let c = 0; for (const id of lista) if (this.ids.delete(id)) c++; if (c) this.version++; return c; }
  limpia() { if (!this.ids.size && this.mira < 0) return; this.ids.clear(); this.mira = -1; this.version++; }

  /** Mayús: si ya estaban todas, las saca; si falta alguna, las suma. */
  alterna(lista) {
    const v = [...lista].filter((id) => this.propia(id)); if (!v.length) return 0;
    return v.every((id) => this.ids.has(id)) ? -this.saca(v) : this.suma(v);
  }

  /** De lo que cayó adentro de una caja, qué se elige: sólo propias y, si hay de pelea, sólo ésas. */
  filtraCaja(lista) {
    const v = [...lista].filter((id) => this.propia(id)), p = v.filter((id) => this.pelea(id));
    return p.length ? p : v;
  }
  /** Suelta una caja. Sin nada adentro y sin Mayús, se deselecciona. */
  caja(lista, mayus = false) { const v = this.filtraCaja(lista); return mayus ? this.alterna(v) : this.pon(v); }

  /** Todas las del tipo de `id` dentro de `visibles` (doble clic o Ctrl+clic). */
  delTipo(id, visibles, mayus = false) {
    const t = this.P.tipo[id], v = [...visibles].filter((o) => this.propia(o) && this.P.tipo[o] === t);
    return mayus ? this.suma(v) : this.pon(v);
  }
  /** Q: todas las unidades de pelea del bando. */
  todas() { const v = []; for (let i = 0; i < this.P.tope; i++) if (this.propia(i) && this.pelea(i)) v.push(i); return this.pon(v); }

  /* grupos */
  guarda(n) { this.grupos[n] = new Set(this.ids); this.version++; return this.ids.size; }
  grupo(n) { return [...this.grupos[n]].filter((id) => this.propia(id)); }
  llama(n, mayus = false) { const v = this.grupo(n); if (!v.length) return 0; if (mayus) this.suma(v); else this.pon(v); return v.length; }

  /** Saca las que murieron. Se llama una vez por cuadro; `murio` hace lo mismo apenas llega el aviso, por si el lugar se vuelve a usar. */
  filtra() {
    let c = false;
    for (const id of this.ids) if (!this.propia(id)) { this.ids.delete(id); c = true; }
    for (const g of this.grupos) for (const id of g) if (!this.propia(id)) { g.delete(id); c = true; }
    if (this.mira >= 0 && !this.P.vivo[this.mira]) { this.mira = -1; c = true; }
    if (c) this.version++; return c;
  }
  murio(id) {
    let c = this.ids.delete(id); for (const g of this.grupos) if (g.delete(id)) c = true;
    if (this.mira === id) { this.mira = -1; c = true; }
    if (c) this.version++;
  }

  lista() { return [...this.ids]; }
  /** Map tipo -> ids, ordenado por tipo. */
  porTipo(lista = this.ids) {
    const m = new Map();
    for (const id of lista) { const t = this.P.tipo[id]; if (!m.has(t)) m.set(t, []); m.get(t).push(id); }
    return new Map([...m].sort((a, b) => a[0] - b[0]));
  }
  /** Punto para centrar la cámara: la unidad más cercana al promedio, así nunca cae en un hueco entre dos grupos. */
  centro(lista = this.ids) {
    let x = 0, z = 0, n = 0; for (const id of lista) { x += this.P.x[id]; z += this.P.z[id]; n++; }
    if (!n) return null; x /= n; z /= n;
    let m = null, d = Infinity; for (const id of lista) { const e = (this.P.x[id] - x) ** 2 + (this.P.z[id] - z) ** 2; if (e < d) { d = e; m = id; } }
    return { x: this.P.x[m], z: this.P.z[m], id: m };
  }
  /** Todo el ejército propio (Inicio). */
  ejercito() { const v = []; for (let i = 0; i < this.P.tope; i++) if (this.propia(i)) v.push(i); return v; }
}
