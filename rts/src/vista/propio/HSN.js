/**
 * La Alta Mar en el campo. Lo ven los dos, menos lo que se cobra. Se lee sin cartel:
 *   el Carguero   camión de puerto, bajo y sin arma. Cargado lleva un contenedor del color de lo que trae (crema, comida; óxido, chatarra; petróleo, litio) y arriba cuánto: eso es lo que se queda el que lo rompe
 *   su camino     por donde anda de verdad, que se lo va anotando a medida que lo hace. El dueño lo ve desde que sale; el otro, desde la segunda vuelta
 *   el Contenedor el redondel de lo que asegura. Cuando paga se prende, y de lo roto le corre una línea con lo que volvió
 * Los modelos del Carguero y su carga son los de PROPIOS (tools/edificios/hsn.mjs) y van en el dibujo de los edificios: no hay luces ni dibujos de más.
 */
import { Vista } from './piezas.js';
import { T } from '../../nucleo/datos.js';
import { HOJA, casa, enRuta, rutaDe, cargueros, queDa } from '../../nucleo/propio/HSN.js';

const { sin, cos, min, max, atan2, hypot, exp } = Math, lim = (v, a, b) => min(b, max(a, v)), vuelta = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const QUEMA = 24, HUNDE = 3;               // segundos que quedan los restos, y en los que se hunden
const PASO = 5, SALTO = 25, SEGUNDA = 2;   // cada cuántos metros anota por dónde pasó · más que esto en un cuadro no es andar: volvió atrás o bajó en otro lado · desde cuántas puntas cobradas lo ve el otro
const VIA = 3.2, COBRA = 1.6, PAGA = 2.2, NACE = 0.45;   // metros de ancho del camino pintado · segundos que sube lo que cobró, y que queda la línea del seguro · lo que tarda la caja en aparecer arriba

export default class AltaMar extends Vista {
  constructor(d) { super(d); Object.assign(this, { t: 0, autos: new Map(), rotos: [], caminos: new Map(), suben: [], pagos: [], prende: 0 }); if (this.modelos?.m?.HSN_car) this.dibuja = new Set([T.car]); }
  get color() { return this.b === this.yo || (this.yo < 0 && !this.b) ? 'mio' : 'suyo'; }
  get mia() { return this.b === this.yo || this.yo < 0; }
  _suena(k, x, z) { this.sonido?.propio?.('HSN', k, x, z); }

  evento(e) {
    const P = this.P, b = this.b;
    if (e.q === 'flete' && e.bando === b) { if (this.mia) { this.suben.push({ x: e.x, z: e.z, n: e.n, t: 0, i: e.id }); this._suena('cobra', e.x, e.z); } return; }
    if (e.q === 'seguro' && e.bando === b) { this.pagos.push({ x: e.x, z: e.z, n: e.n, t: 0 }); this.prende = 1; this._suena('seguro', e.x, e.z); return; }
    if (e.q === 'muere' && e.bando === b) { const q = this.autos.get(e.id); if (q) { this.autos.delete(e.id); this.rotos.push({ ...q, t: 0, l: azar(e.id + this.t) - 0.5 }); } return; }
    if (e.q === 'aviso' && e.clase === 'propio' && e.de === b && e.clave === 'botin' && e.bando === 1 - b) { if (this.yo < 0 || this.yo === 1 - b) this.suben.push({ x: e.x, z: e.z, n: e.n, t: 0, roba: 1 }); this._suena('asalto', e.x, e.z); }
  }

  /* ---------- lo sólido */
  solidos(alfa, dt) {
    this.t += dt; if (!this.dibuja) return; const P = this.P, L = cargueros(P, this.b), ya = new Set(L); for (const i of this.autos.keys()) if (!ya.has(i)) this.autos.delete(i); for (const i of L) this._auto(i, alfa, dt); this._rotos(dt);
  }
  /** Uno: apoyado en la pendiente o meciéndose en el pontón, con la trompa que baja cuando frena, las ruedas que giran lo que anda y la caja de lo que lleva. */
  _auto(i, alfa, dt) {
    const P = this.P, E = this.edificios; if (P.fuera[i]) { this.autos.delete(i); return; } const H = this.piezas.mapa.alto, [x, z] = this.piezas.donde(i), g = P.pgiro[i] + vuelta(P.giro[i] - P.pgiro[i]) * alfa, s = sin(g), c = cos(g); let q = this.autos.get(i);
    if (!q || q.gen !== P.gen[i] || hypot(x - q.x, z - q.z) > SALTO) this.autos.set(i, (q = { id: i, gen: P.gen[i], x, z, g, tx: 0, tz: 0, hp: P.hp[i], golpe: 0, y: H(x, z), v: 0, sp: 0, vp: 0, marcha: 0, caja: 0, que: '', L: [], va: -1 }));
    const anda = (x - q.x) * s + (z - q.z) * c, v = dt > 0 ? q.v + (lim(anda / dt, -14, 14) - q.v) * (1 - exp(-14 * dt)) : q.v, ac = dt > 0 ? lim((v - q.v) / dt, -16, 16) : 0, h = min(dt, 0.05), k = dt ? 1 - exp(-10 * dt) : 1; q.v = v; q.marcha += anda; q.vp += ((-ac * 0.009 - q.sp) * 90 - q.vp * 9) * h; q.sp = lim(q.sp + q.vp * h, -0.1, 0.1);
    const ad = H(x + s * 2.4, z + c * 2.4), at = H(x - s * 2.4, z - c * 2.4), de = H(x + c, z - s), iz = H(x - c, z + s), B = this.unidades?.barcos, mo = B?.moja?.[i] ?? 0; let y = max((ad + at + de + iz) / 4, H(x, z) - 0.1), tx = atan2(at - ad, 4.8), tz = atan2(de - iz, 2);
    if (mo > 0) { const o = B.mece(i); y = max(y, B.nivel) + (B.pies(i) + o[0]) * mo; tx = tx * (1 - mo) + o[1] * mo; tz = tz * (1 - mo) + o[2] * mo; } q.tx += (tx - q.tx) * k; q.tz += (tz - q.tz) * k; q.y += (y - q.y) * (dt ? 1 - exp(-16 * dt) : 1);
    if (P.hp[i] < q.hp - 0.5) q.golpe = 0.7; q.hp = P.hp[i]; q.golpe *= exp(-7 * dt); const f = P.hp[i] / P.hpMax[i], d = { giro: g, tx: q.tx + q.sp, tz: q.tz, marcha: q.marcha, golpe: q.golpe, quema: lim((0.55 - f) / 0.7, 0, 1), semilla: i };
    q.x = x; q.z = z; q.g = g; E.pieza('HSN_car', this.b, x, q.y, z, d);
    const r = rutaDe(P, i), que = r?.n > 0 ? queDa(P, r, this.b) : ''; if (que && que !== q.que) { if (!q.que || q.va !== r.va) q.caja = 0; q.que = que; } q.lleva = r?.n > 0 ? r.n : 0; q.caja = lim(q.caja + (que ? dt : -dt) / NACE, 0, 1); if (!que && !q.caja) q.que = ''; if (q.que && q.caja > 0) E.pieza(`HSN_carga${q.que}`, this.b, x, q.y + (1 - q.caja) * 1.2, z, { ...d, esc: 0.55 + 0.45 * q.caja }); this._anota(q, r, x, z);
  }
  /** Por dónde pasó, de una punta a la otra. Cuando llega, ése es el camino de su ruta. */
  _anota(q, r, x, z) {
    if (!r) { q.L = []; q.va = -1; return; } if (r.huye) return; if (q.va !== r.va || q.p !== r.p) { if (q.p === r.p && q.entera && q.L.length > 2) this.caminos.set(r.p, limpia(q.va ? q.L : q.L.reverse())); q.entera = r.n > 0; q.L = [[x, z]]; q.va = r.va; q.p = r.p; return; }
    const u = q.L.at(-1); if (hypot(x - u[0], z - u[1]) > PASO) q.L.push([x, z]);
  }
  /** Lo que queda del que rompieron: quemado, torcido, con la caja volcada al lado, y al rato se hunde. */
  _rotos(dt) {
    this.rotos = this.rotos.filter((r) => (r.t += dt) < QUEMA + HUNDE); for (const r of this.rotos) { const b = max(0, r.t - QUEMA) * 0.8, k = min(1, r.t * 2.2), l = r.l < 0 ? -1 : 1, d = { quema: 1, golpe: max(0, 0.9 - r.t * 3), semilla: r.id }; this.edificios.pieza('HSN_car', this.b, r.x, r.y - min(0.2, r.t * 0.8) - b, r.z, { ...d, giro: r.g + r.l * 0.5, tx: r.tx + 0.05, tz: r.tz + r.l * 0.22, marcha: r.marcha });
      if (r.que && r.lleva) this.edificios.pieza(`HSN_carga${r.que}`, this.b, r.x + cos(r.g) * l * 3 * k, r.y - 0.9 * k * k + sin(k * 3) * 0.8 - b, r.z - sin(r.g) * l * 3 * k, { ...d, quema: 0.35, giro: r.g + l * 0.6 * k, tz: -l * 0.12 * k }); }
  }

  /* ---------- lo que se pinta en el suelo y se lee */
  /** El camino a ese pueblo, desde casa: el andado, o la recta hasta que alguien lo haga. */
  _camino(p) { const P = this.P, c = casa(P, this.b), L = this.caminos.get(p); if (L) return L; return c < 0 ? null : [[P.x[c], P.z[c]], [P.x[p], P.z[p]]]; }
  /** Las rutas que se ven: [{ p, L, n, mal }]. El otro, sólo las que ya van por la segunda vuelta. */
  _rutas() { const R = new Map(); for (const f of enRuta(this.P, this.b)) if (this.mia || f.v >= SEGUNDA) { const r = R.get(f.p) ?? { p: f.p, n: 0, mal: 0 }; r.n++; r.mal |= f.huye; R.set(f.p, r); } for (const r of R.values()) r.L = this._camino(r.p); return [...R.values()].filter((r) => r.L); }
  actualiza(_alfa, dt) {
    const P = this.P, b = this.b, p = this.piezas, color = this.color; if (!P.propio[b]) return;
    for (const r of this._rutas()) { p.camino(r.L, { ancho: VIA, color: r.mal ? 'ambar' : color, a: 0.55 }); p.marca(P.x[r.p], P.z[r.p], 9, { color: r.mal ? 'ambar' : color, a: 0.7 }); }
    for (const f of enRuta(P, b)) if (f.n > 0 && !P.fuera[f.i]) { const [x, z] = p.donde(f.i); p.numero(x, z, Math.round(f.n), { color, alto: 4.3 }); }
    this.prende = max(0, this.prende - dt / 1.2); for (const i of this._contenedores()) { const [x, z] = p.donde(i); p.circulo(x, z, HOJA.cubre, { color, grosor: 0.22 + 0.4 * this.prende, raya: this.prende > 0.05 ? 0 : 2.4, a: 0.55 + 0.4 * this.prende }); }
    this.suben = this.suben.filter((q) => (q.t += dt) < COBRA); for (const q of this.suben) p.cartel(q.x, q.z, `+${Math.round(q.n)}`, { color: q.roba ? 'ambar' : 'claro', alto: 5 + q.t * 4, talla: q.roba ? 1.25 : 1 });
    this.pagos = this.pagos.filter((q) => (q.t += dt) < PAGA); for (const q of this.pagos) { const i = this._quien(q); if (i >= 0) { const [x, z] = p.donde(i); p.camino([[q.x, q.z], [x, z]], { color, a: 0.95 * (1 - q.t / PAGA) }); } p.cartel(q.x, q.z, `+${Math.round(q.n)}`, { color: 'celeste', alto: 2.5 + q.t * 3 }); }
  }
  _contenedores() { const P = this.P, L = []; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (P.tipo[i] === T.ctn && !P.fuera[i]) L.push(i); } return L; }
  /** El Contenedor más cerca de lo que pagó. */
  _quien(q) { const P = this.P; let m = -1, w = 1e9; for (const i of this._contenedores()) { const d = hypot(P.x[i] - q.x, P.z[i] - q.z); if (d < w) { w = d; m = i; } } return m; }
  /** Con el Flete en la mano: los pueblos propios, marcados, y el camino al que se está apuntando. */
  fantasma(o, no) {
    if (o?.v !== 'flete' || this.b !== this.yo) return; const P = this.P, p = this.piezas; for (const e of P.pueblos) if (P.bando[e] === this.b) p.marca(P.x[e], P.z[e], 12, { color: e === o.blanco ? 'claro' : 'mio', a: 0.9 });
    if (o.blanco >= 0 && P.tipo[o.blanco] === T.pueblo && P.bando[o.blanco] === this.b && !no) { const L = this._camino(o.blanco); if (L) p.camino(L, { ancho: VIA, color: 'claro', a: 0.9 }); } return true;
  }
  /** En el radar, el camino y los Cargueros: el otro tiene que saber dónde cortarlos. */
  radar(r) { for (const q of this._rutas()) r.linea(q.L, { color: q.mal ? 'ambar' : this.color, raya: true }); for (const f of enRuta(this.P, this.b)) if ((this.mia || f.v >= SEGUNDA) && !this.P.fuera[f.i]) r.punto(this.P.x[f.i], this.P.z[f.i], { color: f.huye ? 'ambar' : this.color, r: f.n > 0 ? 2.6 : 1.8 }); }
}

/** Un rastro, sin los puntos que están en la recta de los de al lado: a ojo, medio metro. */
function limpia(L) { const S = [L[0]]; for (let k = 1; k < L.length - 1; k++) { const [ax, az] = S.at(-1), [bx, bz] = L[k + 1], [x, z] = L[k], d = hypot(bx - ax, bz - az) || 1; if (Math.abs((bx - ax) * (z - az) - (bz - az) * (x - ax)) / d > 0.5) S.push(L[k]); } S.push(L.at(-1)); return S; }
