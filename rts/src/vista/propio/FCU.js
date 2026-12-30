/**
 * La Unión en el campo. Lo ven los dos, menos los precios, que son del que firma. Se lee sin cartel:
 *   el auto       blanco, bajo y sin arma, con las cinco barras en el techo. Frena, y levanta la marca de la empresa que está por firmar: el fusil de Meridian en campo abierto, la espiga de Halvorsen-Ito donde se compra, la gota tachada de Castellane donde cerró. El precio, arriba de la marca, y se toca ahí
 *   lo que cae    el círculo que se llena donde van a pisar, el avión de Obsidian con su sombra desde seis segundos antes, y los paracaídas. Los edificios bajan igual, hechos, y al tocar el suelo levantan polvo
 *   la válvula    el pueblo cerrado se queda sin color, con la gota tachada plantada adelante, y con cuánto falta para que esté en venta. Nunca se dibuja agua corriendo
 *   el que se va  baja el arma y se va caminando. Cuando no hay con qué pagarles la bajan diez segundos antes los que no están peleando, y después se van todos a la vez
 *   el alcance    mientras se apunta una tanda, hasta dónde llega: los redondeles del auto y de los Centros
 * Los modelos son los de PROPIOS (tools/edificios/fcu.mjs) y van en el dibujo de los edificios; la tropa que baja y la que se va, en el de la tropa (`unidades.sueltas`). No hay luces ni dibujos de más.
 */
import { Vista } from './piezas.js';
import { SOL } from '../motor.js';
import { F, T, LADO, TIPOS, CELDA } from '../../nucleo/datos.js';
import { DT } from '../../nucleo/partida.js';
import { quieta, enTregua, TREGUA } from '../../nucleo/propio/reglas.js';
import { HOJA, GENTE, auto, contratada, tanda, alLado, seCierra, precio, traba } from '../../nucleo/propio/FCU.js';
import { MARCA, deTanda } from '../../facciones/FCU.js';

const ANCHO = 4, DESDE = `Desde ${Math.floor(TREGUA / 60)}:${String(TREGUA % 60).padStart(2, '0')}`;                             // metros del lugar donde caen
const { sin, cos, tan, min, max, abs, atan, atan2, hypot, exp, PI } = Math, lim = (v, a, b) => min(b, max(a, v)), vuelta = (a) => a - 2 * PI * Math.round(a / (2 * PI)), azar = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ALTURA = 20, SALTA = 2.9, SUELTA = 4.4, VIENE = 3.1, SIGUE = 3.6, FRENA = 7.2, FILA = 1.7;   // el avión: metros del suelo · cuántos segundos antes de pisar salta la gente, y se suelta un edificio · cuántos tarda en llegar, casi parado sobre el lugar, y en irse · cuánto frena · a cuántos metros salta uno del otro
const RX = SOL.x / SOL.y, RZ = SOL.z / SOL.y;                                       // todo baja por el rayo del sol: así la sombra está desde el principio, y todo el tiempo, donde va a caer
const TECHO = 1.68, ATRAS = -0.52, MARCO = 1.6, QUEMA = 26, HUNDE = 3;             // de dónde sale la marca, en el auto, en metros · cuánto más grande que en su modelo · segundos que quedan los restos, y en los que se hunden
const HOMBROS = 2.35, IDA = 3.6, LONA = 1.5;                                        // a cuántos metros de los pies va atado el paracaídas · segundos que se lo ve irse al que echaron · y los que tarda en caer la tela

export default class Union extends Vista {
  constructor(d) {
    super(d); Object.assign(this, { t: 0, v: 0, sp: 0, vp: 0, marcha: 0, alza: 0, otra: 0, que: null, coche: null, rotos: [], lonas: [], vuelos: [], idos: [], tandas: new Map(), bajan: new Map(), grises: new Map() }); if (this.modelos?.m?.FCU_age) this.dibuja = new Set([T.age]);
    const B = this.P.mapa.bases, x = B[1 - this.b].x - B[this.b].x, z = B[1 - this.b].z - B[this.b].z, l = hypot(x, z) || 1; this.rumbo = [x / l, z / l];   // el avión viene siempre de su casa
  }
  get color() { return this.b === this.yo || this.yo < 0 && !this.b ? 'mio' : 'suyo'; }
  /** La hora de este cuadro, entre un paso del núcleo y el que sigue. */
  _hora() { return this.P.t + ((this.piezas.alfa ?? 1) - 1) * DT; }
  _suena(k, x, z) { this.sonido?.propio?.('FCU', k, x, z); }
  _polvo(x, z) { this.fx?._sale(this.fx.t, x, z); }

  evento(e) {
    const P = this.P, b = this.b;
    if (e.q === 'muere' && e.bando === b) {
      const c = this.coche; if (c && c.id === e.id) { this.coche = null; if (!e.propio) this.rotos.push({ ...c, t: 0, l: azar(e.id + this.t) - 0.5 }); return; }
      const t = typeof e.tipo === 'number' ? e.tipo : T[e.tipo]; if (e.propio && !F.edif[t] && this.unidades && F.clase[t] !== undefined) { const [ux, uz] = this.rumbo, g = atan2(-ux, -uz) + (azar(e.id) - 0.5) * 0.5; this.idos.push({ t, x: e.x, z: e.z, y: this.piezas.mapa.alto(e.x, e.z), g, g0: e.giro, va: 0, paso: 0.01 }); } return;
    }
    if (e.q !== 'aviso' || e.clase !== 'propio' || e.de !== b) return; if (e.clave === 'llegan') this._pisan(e);
    if (e.bando !== max(0, this.yo)) return; const mio = this.b === this.yo, q = { firma: mio && 'firma', cierra: 'cierra', abre: 'abre', venta: 'venta', firmo: mio && 'firma', compro: 'compra', nocompro: 'abre', sefueron: 'quiebra', sevan: 'echa' }[e.clave]; if (q) this._suena(q, e.x, e.z);
  }

  /* ---------- lo sólido */
  solidos(alfa, dt) {
    this.t += dt; if (this.unidades) this.unidades.sueltas[this.b].length = 0; if (!this.dibuja || !this.P.propio[this.b].auto) return; const t = this._hora();
    this._coche(alfa, dt); this._rotos(dt); this._caen(t, dt); this._bajan(t); this._vuelos(t); this._lonas(dt); this._idos(dt); this._sinplata(); this._cerrado(dt);
  }
  /** Qué empresa está por firmar ahí, o null: es la que lleva en el techo. */
  _empresa(i) {
    const P = this.P, b = this.b, X = P.propio[b]; if (X.compra.p >= 0) return 'espiga'; if (!quieta(P, i)) return null; const l = alLado(P, b);
    if (l >= 0 && seCierra(P, b, l)) return X.auto.p === l && X.auto.venta && !traba(P, b, l) ? 'espiga' : 'gota'; if (l >= 0) return traba(P, b, l) === 'nada' ? null : 'espiga';
    return enTregua(P) || P.puede(b, { q: 'propio', v: 'firma', ...this._aca(i) }) === 'circulo' ? null : 'fusil';
  }
  /** La tanda que sale si se toca la marca: al lado del auto, del lado de adelante. */
  _aca(i) { const P = this.P, b = this.b, x = P.x[i], z = P.z[i]; return { k: tanda(P, b, this.piezas.elegido.firma ?? GENTE[0]).k, x: Math.round((x + (P.mapa.bases[b].x < 0 ? 6 : -6)) * 4) / 4, z: Math.round(z * 4) / 4 }; }
  /** El auto: apoyado en la pendiente, con la trompa que baja cuando frena y las ruedas que giran lo que anda. */
  _coche(alfa, dt) {
    const P = this.P, E = this.edificios, i = auto(P, this.b); if (i < 0) { this.coche = null; return; } if (P.fuera[i]) return; const H = this.piezas.mapa.alto, [x, z] = this.piezas.donde(i), g = P.pgiro[i] + vuelta(P.giro[i] - P.pgiro[i]) * alfa, s = sin(g), c = cos(g); let q = this.coche;
    if (!q || q.id !== i || q.gen !== P.gen[i]) { q = this.coche = { id: i, gen: P.gen[i], x, z, tx: 0, tz: 0, hp: P.hp[i], golpe: 0, y: H(x, z) }; this.v = this.sp = this.vp = this.alza = 0; this.que = null; }
    const anda = (x - q.x) * s + (z - q.z) * c, v = dt > 0 ? this.v + (lim(anda / dt, -14, 14) - this.v) * (1 - exp(-14 * dt)) : this.v, ac = dt > 0 ? lim((v - this.v) / dt, -16, 16) : 0, h = min(dt, 0.05), k = 1 - exp(-10 * dt); this.v = v; this.marcha += anda; this.vp += ((-ac * 0.011 - this.sp) * 90 - this.vp * 9) * h; this.sp = lim(this.sp + this.vp * h, -0.12, 0.12);
    const ad = H(x + s * 1.6, z + c * 1.6), at = H(x - s * 1.6, z - c * 1.6), de = H(x + c * 0.9, z - s * 0.9), iz = H(x - c * 0.9, z + s * 0.9); q.tx += (atan2(at - ad, 3.2) - q.tx) * (dt ? k : 1); q.tz += (atan2(de - iz, 1.8) - q.tz) * (dt ? k : 1); q.y += (max((ad + at + de + iz) / 4, H(x, z) - 0.1) - q.y) * (dt ? 1 - exp(-16 * dt) : 1);
    if (P.hp[i] < q.hp - 0.5) q.golpe = 0.8; q.hp = P.hp[i]; q.golpe *= exp(-7 * dt); q.x = x; q.z = z; q.g = g; const f = P.hp[i] / P.hpMax[i], tx = q.tx + this.sp; E.pieza('FCU_age', this.b, x, q.y, z, { giro: g, tx, tz: q.tz, marcha: this.marcha, golpe: q.golpe, quema: lim((0.55 - f) / 0.7, 0, 1), semilla: i });
    const que = this._empresa(i); if (que === this.que) { this.otra = 0; if (que) this.alza = min(1, this.alza + dt * 3.2); } else if ((this.otra += dt) > 0.3 && (this.alza -= dt * 5) <= 0) { this.que = que; this.alza = 0; }   // un empujón no la baja
    this.punta = 3.4; if (this.que && this.alza > 0) this.punta = this._marca(this.que, x + s * ATRAS + sin(tx) * TECHO * s, q.y + TECHO, z + c * ATRAS + sin(tx) * TECHO * c, MARCO, this.alza) - H(x, z);
  }
  /** La de una empresa, de frente al que mira y echada para atrás, que desde arriba si no se ve de canto. Con la cámara lejos crece un poco. Devuelve dónde le queda la punta. */
  _marca(que, x, y, z, esc, sube) { const o = this.motor.camara.position, d = hypot(o.x - x, o.y - y, o.z - z), k = sube < 1 ? sube * (2.1 - 1.1 * sube) : 1, e = esc * lim(d / 95, 0.85, 1.5) * max(0.05, k); this.edificios.pieza(`FCU_${que}`, this.b, x, y, z, { giro: atan2(o.x - x, o.z - z) + (1 - sube) * 3, tx: -0.5, esc: e, golpe: 0.16 }); return y + 3.1 * e; }
  /** Lo que queda del que rompieron: quemado, torcido, y al rato se hunde. */
  _rotos(dt) { this.rotos = this.rotos.filter((r) => (r.t += dt) < QUEMA + HUNDE); for (const r of this.rotos) this.edificios.pieza('FCU_age', this.b, r.x, r.y - min(0.22, r.t * 0.8) - max(0, r.t - QUEMA) * 0.7, r.z, { giro: r.g + r.l * 0.5, tx: r.tx + 0.05, tz: r.tz + r.l * 0.24, quema: 1, golpe: max(0, 0.9 - r.t * 3), semilla: r.id, marcha: r.id }); }

  /** El avión que pasa por ahí a la hora `h`. */
  _pasa(x, z, h, esc) { this.vuelos.push({ x, z, h, esc }); }
  _vuelos(t) {
    const [ux, uz] = this.rumbo, H = this.piezas.mapa.alto, g = atan2(ux, uz); this.vuelos = this.vuelos.filter((v) => t < v.h + SIGUE && t > v.h - VIENE - 1);
    for (const v of this.vuelos) { const s = t - v.h, f = (s < 0 ? -FRENA * s * s : s * 3 + s * s * 9) * v.esc, x = v.x + ux * f, z = v.z + uz * f, y = ALTURA * v.esc + max(0, s - 0.6) ** 2 * 1.6 + sin(this.t * 1.3) * 0.3; this.edificios.pieza('FCU_ala', this.b, x + y * RX, H(v.x, v.z) + y, z + y * RZ, { giro: g, tx: s < 0 ? -0.16 * min(1, -s) : 0.13 * min(1, s), tz: 0.05 * sin(this.t * 0.9), esc: v.esc * lim((SIGUE - s) * 3, 0.02, 1), alza: y }); }
  }
  /** Los de una tanda. Salen del avión de a uno, se les abre el paracaídas y se juntan donde van a pisar. */
  _caen(t, dt) {
    const P = this.P, b = this.b, E = this.edificios, U = this.unidades, M = this.piezas.mapa, [ux, uz] = this.rumbo, van = P.propio[b].envios; for (const v of this.tandas.keys()) if (!van.includes(v)) this.tandas.delete(v);
    for (const v of van) {
      let q = this.tandas.get(v); if (!q) { this.tandas.set(v, (q = { L: null })); this._pasa(v.x, v.z, v.hora - SALTA, 1); this._suena('avion', v.x, v.z); }
      const falta = max(0, v.hora - t), tt = T[v.k], vuela = F.clase[tt] === 2, inf = F.inf[tt]; if (falta > SALTA) continue; q.L ??= this._lugares(v, tt);
      q.L.forEach((l, n) => {
        const o = n - (v.n - 1) / 2, s = max(0, o * 0.13), x0 = v.x + ux * o * FILA, z0 = v.z + uz * o * FILA, u = lim((SALTA - falta - s) / (SALTA - s), 0, 1); if (SALTA - falta < s) return; const junta = 1 - (1 - u) ** 2, baja = vuela ? (ALTURA - 13.5) * (1 - u) ** 2 : (ALTURA - 2) * (1 - u) ** 1.25, sx = x0 + (l.x - x0) * junta, sz = z0 + (l.z - z0) * junta, x = sx + baja * RX, z = sz + baja * RZ, piso = M.alto(sx, sz), alto = baja + (vuela ? 13 : 0);
        const abre = vuela ? 0 : lim((u - 0.06) / 0.2, 0, 1), hama = (1 - u) * sin(this.t * 2.1 + n * 2.4), g = l.g; U?.sueltas[b].push({ t: tt, x, y: piso + alto, z, g, ip: 0.09 * hama, ir: 0.12 * (1 - u) * cos(this.t * 1.8 + n) });
        if (abre) this._tela(l.L = this._telas(tt, inf), alto, x, piso + alto, z, abre * (1 + 0.12 * sin(abre * PI)), 0.1 * hama, n);
      });
    }
  }
  /** De qué tamaño y en qué lugar van los paracaídas de uno: el soldado, uno; el vehículo, tres. [atados a qué alto, tamaño, cuánto se abren, cuántos] */
  _telas(tt, inf) { return inf ? [HOMBROS, 1, 0, 1] : [tt === T.bes ? 4 : 1.9, tt === T.bes ? 2.4 : tt === T.exp ? 1.35 : 1.75, 0.42, 3]; }
  _tela([alto, esc, abre, n], alza, x, y, z, k, hama = 0, semilla = 0) { for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI + 0.5 + semilla; this.edificios.pieza('FCU_para', this.b, x, y + alto, z, { alza, giro: a, tx: abre + hama, tz: hama * 0.6, esc: esc * max(0.1, k), ey: 1.25 - 0.25 * k }); } }
  /** Dónde va a pisar cada uno, con la misma cuenta que hace el núcleo cuando llegan. */
  _lugares(v, tt) { const P = this.P, o = P.mapa.bases[1 - this.b], g = atan2(o.x - v.x, o.z - v.z), ya = []; for (let n = 0; n < v.n; n++) { const p = P._hueco(F.clase[tt], F.radio[tt] + F.eje[tt], v.x, v.z, ya) ?? v; ya.push({ t: tt, x: p.x, z: p.z }); } return ya.map((p) => ({ x: p.x, z: p.z, g })); }
  /** Pisaron: los de verdad ya están en el campo. Queda el polvo, y la tela que se cae. */
  _pisan(e) {
    let v = null; for (const q of this.tandas.keys()) if (abs(q.x - e.x) + abs(q.z - e.z) < 0.01 && q.hora < this.P.t + 0.5) v = q; if (!v) return; const L = this.tandas.get(v).L ?? []; this.tandas.delete(v); if (this.unidades) this.unidades.sueltas[this.b].length = 0; if (F.clase[T[v.k]] === 2) return;
    for (const [n, l] of L.entries()) { this._polvo(l.x, l.z); if (!F.inf[T[v.k]]) this._polvo(l.x + 1, l.z - 1); if (l.L) this.lonas.push({ x: l.x, z: l.z, L: l.L, t: 0, n }); } this._suena('caen', e.x, e.z);
  }
  /** La tela suelta: se la lleva el viento un par de metros y se desinfla. */
  _lonas(dt) { this.lonas = this.lonas.filter((l) => (l.t += dt) < LONA); for (const l of this.lonas) { const k = l.t / LONA, [alto, esc, abre, n] = l.L, s = 1 - (1 - k) ** 2; for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI + 0.5 + l.n; this.edificios.pieza('FCU_para', this.b, l.x + s * 2.4 * esc, this.piezas.mapa.alto(l.x, l.z) + alto * (1 - s) - s * 1.1 * esc * (k > 0.7 ? 1 : 0.6), l.z + s * 1.2 * esc, { giro: a, tx: abre, tz: -0.5 * s, esc: esc * (1 - 0.15 * s - (k > 0.75 ? (k - 0.75) * 2.6 : 0)), ey: 1 - 0.78 * s }); } } }

  /** Los edificios que caen. El núcleo los cuenta de a un segundo; acá se sabe cuándo cambió y se sigue parejo. */
  _bajan(t) {
    const P = this.P, b = this.b, E = this.edificios, M = this.piezas.mapa; for (const [e, q] of this.bajan) if (!P.vivo[e] || P.gen[e] !== q.gen || P.obra[e] >= 1) { this.bajan.delete(e); E.aire.delete(e); if (P.vivo[e] && P.gen[e] === q.gen) { this._suena('caen', q.x, q.z); for (const c of q.telas ?? []) this.lonas.push({ ...c, t: 0, n: c.a }); } }
    for (const e of P.edis[b]) if (P.obra[e] < 1) {
      let q = this.bajan.get(e); const x = P.x[e], z = P.z[e]; if (!q) this.bajan.set(e, (q = { gen: P.gen[e], obra: -1, x, z })); if (q.obra !== P.obra[e]) { q.obra = P.obra[e]; q.desde = P.t; } const falta = lim((1 - q.obra) * HOJA.cae - (t - q.desde), 0, HOJA.cae); q.falta = falta;
      if (!q.pasa && falta < SUELTA + VIENE) { q.pasa = 1; this._pasa(x, z, t + falta - SUELTA, 1.4); this._suena('avion', x, z); } const u = 1 - falta / SUELTA; if (u < 0) { E.aire.set(e, [-1, 1]); continue; }
      const alto = (ALTURA * 1.4 - 9) * (1 - u) ** 1.3, crece = lim(u * 9, 0.15, 1), m = E.de.get(e)?.m?.alto ?? 5, lado = LADO[TIPOS[P.tipo[e]]], abre = lim((u - 0.05) / 0.14, 0, 1), y = M.alto(x, z) + alto, esc = lado * 0.42; E.aire.set(e, [alto, crece, alto * RX, alto * RZ]); if (!abre) continue;
      q.telas = []; for (const [i, k] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const X = x + alto * RX + i * lado * CELDA * 0.26, Z = z + alto * RZ + k * lado * CELDA * 0.26, a = atan2(i, k), ata = m * 0.62; E.pieza('FCU_para', b, X, y + ata, Z, { alza: alto, giro: a, tx: 0.26 + 0.05 * sin(this.t * 1.7 + a), esc: esc * abre * (1 + 0.1 * sin(abre * PI)) }); q.telas.push({ x: X - alto * RX, z: Z - alto * RZ, a, L: [ata, esc, 0.26, 1] }); }
    }
  }

  /** Los que echaron, o los que no cobraron más: se dan vuelta, con el arma baja, y se van. */
  _idos(dt) {
    const M = this.piezas.mapa, L = this.unidades?.sueltas[this.b]; if (!L) return; this.idos = this.idos.filter((r) => { r.va += dt; if (r.va < IDA) return true; this._polvo(r.x, r.z); if (!F.inf[r.t]) this._polvo(r.x + 1.2, r.z); return false; });
    for (const r of this.idos) { const vuela = F.clase[r.t] === 2, v = (F.inf[r.t] ? 3.4 : 6.5) * min(1, r.va * 2), k = min(1, r.va * 2.6), g = r.g0 + vuelta(r.g - r.g0) * k; r.x += sin(g) * v * dt; r.z += cos(g) * v * dt; r.paso += v * dt * (F.inf[r.t] ? 0.8 : 1); r.y = M.alto(r.x, r.z) + (vuela ? 13 + r.va * r.va * 1.6 : 0); L.push({ t: r.t, x: r.x, y: r.y, z: r.z, g, paso: r.paso }); }
  }
  /** Sin con qué pagarles, faltan diez segundos para que se vayan: bajan el arma, menos el que está peleando, que hasta el final tira. */
  _sinplata() { const P = this.P, U = this.unidades, q = P.propio[this.b].quiebra > P.t ? 1 : 0; if (!U || (!q && !this.bajo)) return; this.bajo = q; for (let a = 0; a < P.cuantas[this.b]; a++) { const i = P.lista[this.b][a]; if (contratada(P, i)) U.baja[i] = q && P.estado[i] !== 2 ? 1 : 0; } }
  /** El pueblo cerrado: sin color, y con la gota tachada plantada adelante, del lado del que mira. */
  _cerrado(dt) {
    const P = this.P, E = this.edificios, p = P.propio[this.b].auto.p, c = this.motor.camara.matrixWorld.elements, l = hypot(c[8], c[10]) || 1; if (p >= 0 && !this.grises.has(p)) this.grises.set(p, 0);
    for (const [e, k0] of this.grises) { const k = lim(k0 + (e === p ? dt * 2 : -dt * 2), 0, 1); if (k <= 0 && e !== p) { this.grises.delete(e); E.apagados.delete(e); continue; } this.grises.set(e, k); E.apagados.set(e, k); if (k <= 0) continue; const r = F.radio[P.tipo[e]] * 1.5 / l, x = P.x[e] + c[8] * r, z = P.z[e] + c[10] * r, y = this.piezas.mapa.alto(x, z); this.poste = { e, x, z, alto: this._marca('gota', x, y - 0.1, z, 2, k) - y + 1.7 }; }
  }

  /* ---------- lo que se pinta en el suelo y se lee */
  actualiza() {
    const P = this.P, b = this.b, p = this.piezas, X = P.propio[b], color = this.color, t = this._hora(); if (!X.auto) return;
    for (const v of X.envios) { const f = max(0, v.hora - t); p.circulo(v.x, v.z, ANCHO, { color, grosor: 0.3, parte: min(1, 1 - f / HOJA.sombra) }); p.circulo(v.x, v.z, ANCHO, { color, grosor: 0.1, a: 0.5 }); p.numero(v.x, v.z, f, { color }); }
    for (const e of P.edis[b]) if (P.obra[e] < 1) { const f = this.bajan.get(e)?.falta ?? (1 - P.obra[e]) * HOJA.cae, r = LADO[TIPOS[P.tipo[e]]] * CELDA * 0.62; p.circulo(P.x[e], P.z[e], r, { color, grosor: 0.3, parte: 1 - f / HOJA.cae }); p.numero(P.x[e], P.z[e], f, { color, alto: 1 }); }
    this._pueblos(p, X, t); const i = auto(P, b); if (i >= 0 && !P.fuera[i]) this._auto(p, X, i, color);
  }
  /** Lo que le pasa al pueblo: se está firmando, está en venta, o cuánto falta. */
  _pueblos(p, X, t) {
    const P = this.P, c = X.compra.p, a = X.auto.p; if (c >= 0) { p.circulo(P.x[c], P.z[c], F.radio[P.tipo[c]] + 3, { color: this.color, parte: 1 - (X.compra.hasta - t) / HOJA.compra }); p.numero(P.x[c], P.z[c], X.compra.hasta - t, { color: this.color, alto: p.techo(c) + 1.5 }); return; }
    if (a < 0) return; const q = this.poste?.e === a ? this.poste : { x: P.x[a], z: P.z[a], alto: p.techo(a) + 1.5 }; if (P.tipo[a] !== T.pueblo || P.bando[a] === 2) p.cartel(q.x, q.z, 'Cerrado', { color: 'gris', alto: q.alto }); else if (X.auto.venta) p.cartel(q.x, q.z, 'En venta', { color: 'ambar', alto: q.alto }); else p.numero(q.x, q.z, X.auto.solo + HOJA.solo - t, { color: 'ambar', alto: q.alto });
  }
  /** La empresa que firma ahí: al que lo maneja, con su precio y para tocar; al otro, el nombre. */
  _auto(p, X, i, color) {
    const P = this.P, b = this.b, [x, z] = p.donde(i), l = alLado(P, b), cierra = l >= 0 && seCierra(P, b, l), casa = l >= 0 && P.tipo[l] === T.pueblo, que = this._empresa(i); p.marca(x, z, 2.6, { color }); const alto = (this.punta ?? 3.4) + 1.7;
    if (b !== this.yo) { if (cierra || X.compra.p >= 0) p.cartel(x, z, que === 'espiga' ? 'Halvorsen' : 'Castellane', { color, alto }); return; }
    if (X.compra.p >= 0 || !quieta(P, i)) return;
    if (casa) { const no = traba(P, b, l), falta = Math.ceil(X.auto.solo + HOJA.solo - P.t), $ = precio(P, b, l); if (no === 'nada') return; p.precio('auto', { x, z, alto, dibujo: que === 'gota' ? MARCA.castellane : MARCA.halvorsen, texto: no === 'cerrando' && X.auto.p === l && falta > 0 ? `En venta en ${falta} s` : no === 'guardia' ? 'Lo cuidan' : enTregua(P) ? DESDE : 'Comprar', $: { h: $ }, o: { v: 'compra', blanco: l }, no: no || (P.eco[b].r.h < $ ? 'h' : enTregua(P) ? 'tregua' : '') }); return; }
    if (cierra) { p.precio('auto', { x, z, alto, dibujo: MARCA.castellane, texto: 'Cerrada: +30', o: { v: 'compra', blanco: l }, no: 'nada' }); return; }
    if (enTregua(P)) return; const D = tanda(P, b, p.elegido.firma ?? GENTE[0]), o = { v: 'firma', k: D.k, x: Math.round((x + (P.mapa.bases[b].x < 0 ? 6 : -6)) * 4) / 4, z: Math.round(z * 4) / 4 }, no = P.puede(b, { q: 'propio', ...o }); if (no === 'circulo') return;
    p.precio('auto', { x, z, alto, dibujo: MARCA.meridian, texto: no === 'espera' ? `En ${Math.ceil(P.noEn)} s` : deTanda(D), $: { h: D.firma }, o, no });
  }
  /** Hasta dónde se puede tirar gente, mientras se apunta. */
  fantasma(o) { if (o?.v !== 'firma') return; const P = this.P, p = this.piezas, b = this.b, i = auto(P, b); if (i >= 0) { const [x, z] = p.donde(i); p.circulo(x, z, HOJA.cerca, { color: 'mio', grosor: 0.2, raya: 3, a: 0.7 }); } for (const e of P.edis[b]) if (F.casa[P.tipo[e]] && P.obra[e] >= 1) p.circulo(P.x[e], P.z[e], HOJA.cerca + F.radio[P.tipo[e]], { color: 'mio', grosor: 0.2, raya: 3, a: 0.7 }); }
  /** En el radar, el auto y lo que está por caer: el otro tiene que saber dónde anda. */
  radar(r) { const P = this.P, X = P.propio[this.b], i = auto(P, this.b); if (!X.auto) return; if (i >= 0) r.punto(P.x[i], P.z[i], { color: X.auto.p >= 0 || X.compra.p >= 0 ? 'ambar' : this.color, r: 4 }); for (const v of X.envios) r.punto(v.x, v.z, { color: this.color, r: 2.5 }); }
  suelta() { for (const e of this.bajan.keys()) this.edificios?.aire.delete(e); for (const e of this.grises.keys()) this.edificios?.apagados.delete(e); if (this.unidades) this.unidades.sueltas[this.b].length = 0; }
}
