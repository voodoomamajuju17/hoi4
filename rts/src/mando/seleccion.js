/**
 * Lo que está elegido y los grupos. Sin DOM ni three: sólo lee los arreglos de la partida, así se prueba en node.
 *
 * `ids` es un Set con lo propio elegido: gente de tierra, o barcos, o edificios de una misma clase; nunca mezclados. `edificio`: el primero de ellos, o -1.
 * Los barcos (los `UNI` con `mar`) van aparte porque una orden no sirve para los dos: lo que es tierra para uno es pared para el otro. En un mapa seco no hay ninguno y nada cambia.
 * `ojo`: con los ojos de quién se mira, que no cambia nunca: en -1 (mirar, o una repetición) se ve hasta lo escondido.
 * `mira` es algo ajeno (o -1) que se está mirando sin poder mandarlo: una enemiga, un edificio del otro, un pueblo. `mar`, lo mismo con un campo de mar (su índice en `P.mares`, o -1), que no es de nadie.
 * `version` cambia cada vez que cambia lo elegido o un grupo: el que dibuja compara el número y no rehace nada de más.
 */
import { EDI, UNI } from '../nucleo/datos.js';
import { seLoVe } from '../nucleo/escondite.js';
const DE_GUARDIA = 4, JUNTOS = 32;                   // P.ord del que se quedó de guardia · metros: hasta dónde uno está con el otro
const CASA = new Set(['centro']);                    // con lo que hay que quedarse para no perder: la misma lista que F.casa, que acá no sirve porque los tipos los trae quien la usa

export class Seleccion {
  constructor(P, { bando = 0, tipos = [] } = {}) {
    this.P = P; this.bando = this.ojo = bando; this.tipos = tipos; this.esEdi = tipos.map((k) => k in EDI); this.tira = tipos.map((k) => !!UNI[k]?.arma); this.esCasa = tipos.map((k) => CASA.has(k)); this.esBarco = tipos.map((k) => !!UNI[k]?.mar);
    this.junto = null;                               // (P, id) => ids: a quién más se elige con ése, si la facción lo pide (una legión). Ver mando/ley.js
    this.ids = new Set(); this.mira = this.mar = -1; this.version = 0;
    this.grupos = Array.from({ length: 10 }, () => new Set());
  }

  get n() { return this.ids.size; }
  edif(id) { return !!this.esEdi[this.P.tipo[id]]; }
  viva(id) { return id >= 0 && this.P.vivo[id] === 1 && this.P.bando[id] === this.bando; }
  /** Se puede elegir: propia, viva y no metida adentro del Centro, ni subida a una máquina, ni guardada en el Astillero. */
  propia(id) { const o = this.P.oficio?.[id]; return this.viva(id) && o !== 3 && o !== 5 && o !== 7; }
  /** Entra en «toda la tropa»: tiene con qué tirar. */
  pelea(id) { return this.tira[this.P.tipo[id]]; }
  barco(id) { return this.esBarco[this.P.tipo[id]]; }
  /** ¿El que manda lo ve? Al que está escondido (nucleo/escondite.js) no se lo toca ni se lo mira; el que mira una repetición ve a todos. */
  ve(id) { return seLoVe(this.P, this.ojo, id); }
  /** De qué clase es, para no mezclar: 0 gente de tierra (y lo que vuela), 1 barcos, 2 edificios. */
  clase(id) { return this.edif(id) ? 2 : this.barco(id) ? 1 : 0; }
  obrera(id) { return this.tipos[this.P.tipo[id]] === 'obr'; }

  /** El edificio elegido (el primero, si hay varios iguales), o -1. */
  get edificio() { for (const id of this.ids) return this.edif(id) ? id : -1; return -1; }
  get edificios() { return this.edificio < 0 ? [] : [...this.ids]; }
  obreros() { return [...this.ids].filter((id) => this.obrera(id)); }
  get soloObreros() { if (!this.ids.size) return false; for (const id of this.ids) if (!this.obrera(id)) return false; return true; }
  /** Lo elegido son barcos: por cómo se arma `ids`, alcanza con mirar el primero. */
  get soloBarcos() { for (const id of this.ids) return this.barco(id); return false; }
  /** Los de lo elegido que pescan. */
  pesqueros() { return [...this.ids].filter((id) => this.tipos[this.P.tipo[id]] === 'pesq'); }

  /** Gente por un lado, barcos por otro y edificios por otro: si vienen mezclados manda la gente de tierra, después los barcos, y de los edificios quedan los que son como el primero. */
  _pura(lista) {
    const v = this._con([...lista].filter((id) => this.propia(id))), u = v.filter((id) => this.clase(id) === 0); if (u.length || !v.length) return u;
    const m = v.filter((id) => this.clase(id) === 1); if (m.length) return m; const t = this.P.tipo[v[0]]; return v.filter((id) => this.P.tipo[id] === t);
  }
  /** Con los que van siempre juntos. */
  _con(v) { if (!this.junto || !v.length) return v; const s = new Set(v); for (const id of v) for (const o of this.junto(this.P, id) ?? []) if (this.propia(o)) s.add(o); return [...s]; }
  /** ¿Se puede sumar a lo que ya está? */
  _pega(id) { const e = this.edificio; if (!this.ids.size) return true; if (e >= 0) return this.P.tipo[id] === this.P.tipo[e]; for (const o of this.ids) return this.clase(o) === this.clase(id); }

  /** Reemplaza lo elegido. Una sola ajena queda como «mirada». Devuelve cuántas propias quedaron. */
  pon(lista) {
    const v = [...lista]; this.ids.clear(); this.mira = this.mar = -1;
    for (const id of this._pura(v)) this.ids.add(id);
    if (!this.ids.size && v.length === 1 && this.P.vivo[v[0]] && !this.viva(v[0]) && this.ve(v[0])) this.mira = v[0];
    this.version++; return this.ids.size;
  }
  suma(lista) { const v = this._pura(lista); if (v.length && !this._pega(v[0])) return this.pon(v); let c = 0; for (const id of v) if (!this.ids.has(id)) { this.ids.add(id); c++; } if (c) { this.mira = this.mar = -1; this.version++; } return c; }
  saca(lista) { let c = 0; for (const id of lista) if (this.ids.delete(id)) c++; if (c) this.version++; return c; }
  limpia() { if (!this.ids.size && this.mira < 0 && this.mar < 0) return; this.ids.clear(); this.mira = this.mar = -1; this.version++; }
  /** Mirar un campo de mar: suelta lo demás. */
  miraMar(j) { if (this.mar === j && !this.ids.size && this.mira < 0) return; this.ids.clear(); this.mira = -1; this.mar = j; this.version++; }

  /** Mayús: si ya estaban todas, las saca; si falta alguna, las suma. */
  alterna(lista) {
    const v = this._con([...lista].filter((id) => this.propia(id))); if (!v.length) return 0;
    return v.every((id) => this.ids.has(id)) ? -this.saca(v) : this.suma(v);
  }

  /** De lo que cayó adentro de una caja, qué se elige: la tropa; si no hay, los obreros; si tampoco, los barcos. Los edificios no se toman con caja. */
  filtraCaja(lista) {
    const v = [...lista].filter((id) => this.propia(id) && !this.edif(id)), t = v.filter((id) => !this.barco(id)), p = t.filter((id) => this.pelea(id));
    return p.length ? p : t.length ? t : v;
  }
  /** Suelta una caja. Sin nada adentro y sin Mayús, se deselecciona. */
  caja(lista, mayus = false) { const v = this.filtraCaja(lista); return mayus ? this.alterna(v) : this.pon(v); }

  /** Todas las del tipo de `id` dentro de `visibles` (doble clic o Ctrl+clic). */
  delTipo(id, visibles, mayus = false) {
    const t = this.P.tipo[id], v = [...visibles].filter((o) => this.propia(o) && this.P.tipo[o] === t);
    return mayus ? this.suma(v) : this.pon(v);
  }
  /** Q: todas las unidades de pelea del bando, menos las que se dejaron de guardia (una en cada pueblo, por ejemplo), que ahí tienen que quedarse. Si no hay otras, o si esas otras ya están elegidas y se pide de nuevo, van también. */
  todas() { const v = this._las((i) => this.pelea(i) && !this.barco(i)), s = v.filter((i) => this.P.ord?.[i] !== DE_GUARDIA), ya = s.length === this.n && s.every((i) => this.ids.has(i)); return this.pon(s.length && !ya ? s : v); }
  _las(si) { const v = []; for (let i = 0; i < this.P.tope; i++) if (this.propia(i) && si(i)) v.push(i); return v; }
  /** Los que no están haciendo nada, ni oficio ni orden: los obreros y, atrás, los pesqueros que se quedaron sin dónde pescar. Con leyes, el que está callado no está libre: no hace caso. */
  libres() { const P = this.P; if (!P.oficio) return []; const v = this._las((i) => this.obrera(i) && P.oficio[i] === 0 && !P.ord[i] && !P.mudo?.[i]), m = this.botesLibres(); return m.length ? [...v, ...m] : v; }
  botesLibres() { const P = this.P, t = this.tipos.indexOf('pesq'); return P.mares?.length ? this._las((i) => P.tipo[i] === t && P.oficio[i] === 0 && !P.ord[i]) : []; }
  /** Los edificios propios de una clase, terminados. */
  deClase(k) { const t = this.tipos.indexOf(k); return this._las((i) => this.P.tipo[i] === t && !(this.P.obra?.[i] < 1)); }

  /** Lo que hay que cuidar: los Centros y lo que valga lo mismo, terminados. */
  casas() { return this._las((i) => this.esCasa[this.P.tipo[i]] && !(this.P.obra?.[i] < 1)); }

  /* grupos */
  guarda(n) { this.grupos[n] = new Set(this.ids); this.version++; return this.ids.size; }
  /** Suma lo elegido a un grupo que ya existe. Gente con gente, barcos con barcos y edificios de una misma clase: si no pegan contesta 0 y el grupo queda como estaba. */
  engrosa(n) { const g = this.grupo(n), t = g[0], v = this.lista(); if (!v.length) return 0; if (g.length && (this.clase(t) !== this.clase(v[0]) || (this.edif(t) && this.P.tipo[t] !== this.P.tipo[v[0]]))) return 0; this.grupos[n] = new Set([...g, ...v]); this.version++; return this.grupos[n].size; }
  /** El primer número sin usar, del 1 al 9 y al final el 0; -1 si están los diez. Y el número del grupo que es exactamente lo elegido, o -1. */
  numeroLibre() { for (let k = 1; k <= 10; k++) if (!this.grupo(k % 10).length) return k % 10; return -1; }
  cualGrupo() { for (let k = 1; k <= 10; k++) { const g = this.grupo(k % 10); if (g.length && g.length === this.n && g.every((i) => this.ids.has(i))) return k % 10; } return -1; }
  grupo(n) { return [...this.grupos[n]].filter((id) => this.propia(id)); }
  llama(n, mayus = false) { const v = this.grupo(n); if (!v.length) return 0; if (mayus) this.suma(v); else this.pon(v); return v.length; }

  /** Saca las que murieron. Se llama una vez por cuadro; `murio` hace lo mismo apenas llega el aviso, por si el lugar se vuelve a usar. El obrero que se metió en el Centro deja de estar elegido, pero sigue en su grupo. */
  filtra() {
    let c = false;
    for (const id of this.ids) if (!this.propia(id)) { this.ids.delete(id); c = true; }
    for (const g of this.grupos) for (const id of g) if (!this.viva(id)) { g.delete(id); c = true; }
    if (this.mira >= 0 && (!this.P.vivo[this.mira] || !this.ve(this.mira))) { this.mira = -1; c = true; }
    if (this.mira >= 0 && this.viva(this.mira)) { this.pon([this.mira]); c = true; }   // el pueblo que se estaba mirando pasó a ser propio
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
  /** Los montones en que está repartida esa gente, por dónde conviene mirar primero: el que está peleando y, si no, el más grande. Cada uno, una lista de ids. */
  montones(lista) {
    const P = this.P, faltan = new Set(lista), v = []; while (faltan.size) { const [a] = faltan, g = [a]; faltan.delete(a); for (let k = 0; k < g.length; k++) for (const o of faltan) if ((P.x[o] - P.x[g[k]]) ** 2 + (P.z[o] - P.z[g[k]]) ** 2 < JUNTOS * JUNTOS) { faltan.delete(o); g.push(o); } v.push(g); }
    const pelean = (g) => g.filter((i) => P.estado?.[i] === 2).length; return v.map((g) => ({ g, p: pelean(g) })).sort((a, b) => b.p - a.p || b.g.length - a.g.length || a.g[0] - b.g[0]).map((x) => x.g);
  }
  /** Todo el ejército propio (Inicio). Sin tropa, los Centros: es a donde se quiere volver al principio. */
  ejercito() { const v = this._las((i) => this.pelea(i) && !this.barco(i)); return v.length ? v : this.casas(); }
}
