/**
 * La Federación en el campo. Lo ven los dos, menos los rumbos y a qué hora sale cada uno, que son del que llamó. Se lee sin cartel:
 *   la radio      donde se juntan, un banderín grande clavado, el círculo que se llena, los anillos que se cierran sobre él y los segundos que faltan. Los que contestan llevan el mismo banderín a la espalda: derecho, espera su hora; volcado para atrás, corre y no tira
 *   el Kiboko     los que lleva van parados en la caja, con su propio cuerpo, y arriba dice cuántos. Al bajarlos, el círculo donde van a quedar
 *   la Aldea      un edificio más (tools/edificios/apf.mjs). Al ubicarla se ven los ochenta metros que hay que dejar
 * Los banderines van en el dibujo de los edificios; los que van en la caja, en el de la tropa (`unidades.sueltas`). No hay luces ni dibujos de más.
 */
import { Vista } from './piezas.js';
import { F, T } from '../../nucleo/datos.js';
import { HOJA, abriendo, aldeas, contestan, corriendo, esKiboko, faltan, llamadas, llamado } from '../../nucleo/propio/APF.js';

const { sin, cos, max, min, hypot, PI } = Math, GRANDE = 3.1, SUBE = 0.7, JUNTO = 14;   // cuántas veces más grande es el que se clava · segundos en subirlo y en bajarlo · hasta cuántos metros son el mismo montón
/** Dónde va la vara de cada uno, en su cuerpo: metros para atrás, de alto, y de qué tamaño. */
const LLEVA = { fus: [0.2, 0.75, 1], at: [0.2, 0.75, 1], exp: [2.1, 1.5, 1.15], tan: [2.3, 1.5, 1.25], art: [1.9, 1.1, 1.2], bes: [3, 2.6, 1.5], kib: [2.9, 1.7, 1.15] }, POR = Object.fromEntries(Object.entries(LLEVA).map(([k, v]) => [T[k], v]));
/** Los seis lugares de la caja, en el cuerpo del Kiboko: al costado y para atrás, en metros; y a qué alto pisan, hundidos hasta la rodilla en el banco. */
const LUGAR = [[-0.45, 1.25], [0.45, 1.25], [-0.45, 2.05], [0.45, 2.05], [-0.45, 2.85], [0.45, 2.85]], PISO = 1.1;

export default class Federacion extends Vista {
  constructor(d) { super(d); this.t = 0; this.senala = new Set(); this.clavados = []; this.cajas = new Map(); this.abren = new Set(); }
  get color() { return this.b === this.yo || this.yo < 0 && !this.b ? 'mio' : 'suyo'; }
  _suena(k, x, z) { this.sonido?.propio?.('APF', k, x, z); }
  evento(e) { if (e.q === 'aviso' && e.clase === 'propio' && e.de === this.b && e.clave === 'radio' && e.bando === max(0, this.yo)) this._suena('radio', e.x, e.z); }

  /* ---------- lo sólido */
  solidos(alfa, dt) { this.t += dt; if (this.unidades) this.unidades.sueltas[this.b].length = 0; if (this.modelos?.m?.APF_banderin) { this._clavados(dt); this._llamados(); } this._cajas(); }
  /** El banderín grande sube al llamar y baja cuando llegaron. */
  _clavados(dt) {
    const L = llamadas(this.P, this.b); for (const c of L) if (!this.clavados.some((q) => q.n === c.n)) this.clavados.push({ n: c.n, x: c.x, z: c.z, k: 0 });
    this.clavados = this.clavados.filter((q) => { const va = L.some((c) => c.n === q.n); q.k = max(0, min(1, q.k + (va ? dt : -dt) / SUBE)); return va || q.k > 0; });
    for (const q of this.clavados) { const k = q.k * (2.2 - 1.2 * q.k); this.edificios.pieza('APF_banderin', this.b, q.x, this.piezas.mapa.alto(q.x, q.z) - (1 - k) * 3, q.z, { giro: 0.7 + 0.25 * sin(this.t * 0.8 + q.n), esc: GRANDE, golpe: 0.25, tx: 0.03 * sin(this.t * 1.1) }); }
  }
  /** El chico, a la espalda de cada uno: así se ve quién viene y quién ya salió. */
  _llamados() {
    const P = this.P, L = P.lista[this.b], U = this.unidades; this.senala.clear();
    for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = L[a]; if (!llamado(P, i)) continue; this.senala.add(i); if (!U?.esta[i]) continue; const [atras, alto, esc] = POR[P.tipo[i]] ?? LLEVA.tan, g = U.g[i], va = corriendo(P, i), v = va ? min(1, U.v[i] / 4) : 0;
      this.edificios.pieza('APF_banderin', this.b, U.x[i] - sin(g) * atras, U.y[i] + alto, U.z[i] - cos(g) * atras, { giro: g, esc, tx: -0.42 * v - 0.05 * sin(this.t * (va ? 11 : 2) + i), tz: 0.07 * sin(this.t * 1.7 + i), semilla: i, golpe: 0.2, sombra: false });
    }
  }
  /** Los que van en la caja: cada uno con su cuerpo, mirando para afuera. */
  _cajas() {
    const P = this.P, U = this.unidades; if (!U || !P.conLey) return; for (const m of this.cajas.keys()) if (!P.vivo[m] || !P.suben[m]) this.cajas.delete(m);
    for (let a = 0; a < P.cuantas[this.b]; a++) {
      const i = P.lista[this.b][a]; if (!esKiboko(P, i) || !P.suben[i] || !U.esta[i]) continue; let q = this.cajas.get(i); if (!q || q.n !== P.suben[i] || q.gen !== P.gen[i]) this.cajas.set(i, (q = { n: P.suben[i], gen: P.gen[i], L: P.abordo(i).map((j) => P.tipo[j]) }));
      const g = U.g[i], s = sin(g), c = cos(g), ip = U.ip[i], ir = U.ir[i]; q.L.forEach((t, n) => { const [x, z] = LUGAR[n], w = (n & 1 ? 1 : -1) * 0.5; U.sueltas[this.b].push({ t, x: U.x[i] + c * x - s * z, z: U.z[i] - s * x - c * z, y: U.y[i] + PISO + sin(ip) * z - sin(ir) * x + 0.02 * sin(this.t * 7 + n) * min(1, U.v[i]), g: g + w, ip: ip * cos(w), ir }); });
    }
  }

  /* ---------- lo que se pinta en el suelo y se lee */
  actualiza() {
    const P = this.P, b = this.b, p = this.piezas, color = this.color;
    for (const c of llamadas(P, b)) {
      const falta = max(0, c.llegan - P.t), va = P.t - c.t; p.circulo(c.x, c.z, 6, { color, grosor: 0.35, parte: min(1, va / (va + falta + 0.01)) }); p.circulo(c.x, c.z, 6, { color, grosor: 0.12, a: 0.6 });
      for (let k = 0; k < 3; k++) { const f = (this.t * 0.32 + k / 3) % 1; p.circulo(c.x, c.z, 7 + 24 * (1 - f), { color, grosor: 0.2, a: 0.85 * min(1, f * 4) * min(1, (1 - f) * 5) }); } p.numero(c.x, c.z, falta, { color, alto: 11 });
      if (b === this.yo) this._rumbos(P.lista[b].slice(0, P.cuantas[b]).filter((i) => P.lazo[i] === c.n && llamado(P, i)), c.x, c.z, falta);
    }
    for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a]; if (!esKiboko(P, i) || P.fuera[i]) continue; const [x, z] = p.donde(i); if (P.suben[i]) p.numero(x, z, P.suben[i], { color, alto: 4.6, de: HOJA.lleva });
      if (abriendo(P, i)) { p.circulo(x, z, HOJA.ronda + 1, { color, parte: 1 - (P.vence[i] - P.t) / HOJA.abre }); if (!this.abren.has(i)) { this.abren.add(i); this._suena('puertas', x, z); } } else this.abren.delete(i);
    }
  }
  /** De cada montón, una línea al punto; y si todavía esperan, en cuántos segundos salen. */
  _rumbos(L, x, z, falta = 0, reloj = true) {
    const P = this.P, p = this.piezas, M = []; for (const i of L) { const [a, c] = p.donde(i), m = M.find((q) => hypot(q.x - a, q.z - c) < JUNTO); if (m) { m.L.push(i); m.d = min(m.d, hypot(a - x, c - z)); } else M.push({ x: a, z: c, L: [i], d: hypot(a - x, c - z) }); }
    for (const m of M) { const d = hypot(m.x - x, m.z - z); if (d < 10) continue; const f = 1 - 7 / d; p.camino([[m.x, m.z], [m.x + (x - m.x) * f, m.z + (z - m.z) * f]], { color: 'mio', a: 0.7 }); const Q = reloj ? m.L.filter((i) => !corriendo(P, i)) : []; if (Q.length) p.numero(m.x, m.z, max(1, falta - max(...Q.map((i) => faltan(P, i)))), { color: 'claro', alto: 5.4 }); }
  }
  /** Mientras se apunta: a quiénes les toca y por dónde vienen; o dónde van a quedar los que baja el Kiboko. */
  fantasma(o, no) {
    if (!o) return; const P = this.P, p = this.piezas, color = no ? 'suyo' : 'mio';
    if (o.v === 'radio') { p.circulo(o.x, o.z, 6, { color, grosor: 0.35 }); if (no) return true; const { L } = contestan(P, this.b, o.ids, o.x, o.z); for (const i of L) { const [x, z] = p.donde(i); p.circulo(x, z, F.radio[P.tipo[i]] + F.eje[P.tipo[i]] + 0.7, { color, grosor: 0.2 }); } this._rumbos(L, o.x, o.z, 0, false); return true; }
    if (o.v !== 'baja') return; p.circulo(o.x, o.z, HOJA.ronda + 1, { color, grosor: 0.2, raya: 1.4 }); for (const i of o.ids ?? []) { if (!esKiboko(P, i)) continue; const [x, z] = p.donde(i); p.camino([[x, z], [o.x, o.z]], { color, a: 0.7 }); for (let k = 0; k < P.suben[i]; k++) { const a = (k * PI * 2) / HOJA.lleva; p.circulo(o.x + sin(a) * HOJA.ronda, o.z + cos(a) * HOJA.ronda, 0.7, { color, grosor: 0.2 }); } } return true;
  }
  /** Al ubicar una Aldea: hasta dónde no se puede, por el Centro y por las otras. */
  obra(o) { if (o.tipo !== 'aldea') return; const P = this.P, p = this.piezas; for (const e of [...P.edis[this.b].filter((e) => F.casa[P.tipo[e]]), ...aldeas(P, this.b)]) p.circulo(P.x[e], P.z[e], HOJA.aldea, { color: o.no === 'cercaaldea' ? 'suyo' : 'claro', grosor: 0.3, raya: 5, a: 0.8 }); }
  /** En el radar, el punto donde llegan y, si lleva gente, el Kiboko. */
  radar(r) { const P = this.P, b = this.b; for (const c of llamadas(P, b)) { const k = (this.t * 0.9) % 1; r.punto(c.x, c.z, { color: this.color, r: 3 }); r.punto(c.x, c.z, { color: 'ambar', r: 4 + 5 * (1 - k) }); } for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (esKiboko(P, i) && P.suben[i]) r.punto(P.x[i], P.z[i], { color: this.color, r: 3 }); } }
  suelta() { if (this.unidades) this.unidades.sueltas[this.b].length = 0; }
}
