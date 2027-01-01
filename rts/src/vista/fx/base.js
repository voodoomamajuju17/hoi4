/**
 * Los efectos de la base: levantar, juntar, crecer y caerse. Son métodos de Efectos (se le agregan al prototipo): usan sus mismas capas y no suman dibujos.
 * Todo se escribe de una vez al llegar el evento, con las horas de cada cosa puestas a futuro: después no hay nada que acordarse, salvo los sacudones (`agenda`).
 */
import { TIPOS, LADO, F, T } from '../../nucleo/datos.js';
import { seLoVe } from '../../nucleo/escondite.js';
import { MEJORAS } from '../../nucleo/tablas.js';
import { C } from './texturas.js';
import { MARCA } from './capas.js';
import { REC_COLOR, colorDe } from './colores.js';
import { AMARILLO, az, BLANCA, brilla, CAL, CHAPA, CHISPA, CLARO, HERRUMBRE, HIELO, HOLLIN, LLAMA, NARANJA, NEGRO, PAJA, POLVAREDA, POLVO, POLVO2, QUEMADO, R, REVOQUE, TIERRA } from './paleta.js';

const { sin, cos, abs, min, max, sign, hypot, PI } = Math, TAU = 2 * PI, humo = () => C.humo + (R() * 4 | 0), polvo = () => C.polvo + (R() * 2 | 0);
/** Punto a `u` (0 a 1) del borde de un cuadrado de medio lado `m`, y hacia dónde mira esa cara. */
const borde = (u, m) => { const q = (u % 1) * 4, k = q | 0, s = (q - k) * 2 - 1; return k === 0 ? [s * m, m, 0, 1] : k === 1 ? [m, -s * m, 1, 0] : k === 2 ? [-s * m, -m, 0, -1] : [-m, s * m, -1, 0]; };

/** Los carteles de lo que se descarga: a cuántos metros es el mismo lugar, y cada cuántos segundos sale uno ahí. */
export const JUNTOS = { cerca: 14, cada: 3 };

export const BASE = {
  /** Lo que se le pide a la base. Devuelve false si el evento no era de acá. */
  _base(e) {
    const t = this.t, H = this.mapa.alto;
    if (e.id >= 0 && (e.q === 'levantado' || e.q === 'golpea') && this.P.escondidos && !seLoVe(this.P, this.ojo, e.id)) return true;   // lo del otro que no se ve
    if (e.q === 'golpea') this._golpea(t, e); else if (e.q === 'descarga') this._descarga(t, e);
    else if (e.q === 'cimientos') { if (this.enCuadro(e.x, H(e.x, e.z), e.z, 0.3)) this._cimientos(t, e.x, e.z, this._medio(e.tipo)); }
    else if (e.q === 'levantado') { if (this.enCuadro(e.x, H(e.x, e.z), e.z, 0.3)) this._levantado(t, e); }
    else if (e.q === 'etapa') this._etapa(t, e.bando, e.et); else if (e.q === 'mejora') this._mejora(t, e); else if (e.q === 'pueblo') this._pueblo(t, e);
    else if (e.q === 'sale') { if (F.clase[this._indice(e.tipo)] === 1 && this.P?.x) this._sale(t, this.P.x[e.id], this.P.z[e.id]); }
    else return false; return true;
  },
  _indice(tipo) { return typeof tipo === 'number' ? tipo : TIPOS.indexOf(tipo); },
  /** Medio lado, en metros. */
  _medio(tipo) { return (LADO[TIPOS[this._indice(tipo)]] ?? 3) * 1.5; },

  /* ---------- juntar y levantar ---------- */
  /** Una palada o un martillazo: hasta cuarenta por segundo en toda la partida, así que son dos o tres motas y sólo de cerca. */
  _golpea(t, e) {
    if (this.lejos > 125) return; const P = this.P, i = e.id, sube = P?.encima?.[i], l = sube ? 0.6 : 1.3, g = this.unidades?.g?.[i] ?? P?.giro?.[i] ?? 0, x = (P?.x?.[i] ?? e.x) + sin(g) * l, z = (P?.z?.[i] ?? e.z) + cos(g) * l, y = sube ? (this.unidades?.y?.[i] ?? 0) - 1.2 : this.mapa.alto(x, z); if (!this.enCuadro(x, y, z, 0.05)) return;
    if (sube || P?.oficio?.[i] === 2) {
      this.fuego.pon(t, x, y + 1.5, z, 0, 0, 0, 0.07, 0.34, 0.12, 0, 0, C.estrella, 0, 0, CHISPA, 0.8);
      for (let k = 0; k < 3; k++) this.fuego.pon(t, x, y + 1.5, z, az(-2.6, 2.6), az(1, 3.6), az(-2.6, 2.6), az(0.18, 0.36), 0.05, 0.02, 1, 12, C.chispa, 4, 0, CHISPA, 0.9);
      if (R() < 0.4) this.humo.pon(t, x, y + 0.4, z, az(-0.5, 0.5), 0.5, az(-0.5, 0.5), az(0.7, 1.1), 0.25, 0.9, 3, 0.2, polvo(), 0, POLVO, 0.32); return;
    }
    const k = P?.campos?.[P.campoDe_?.[i]]?.k ?? 'c', col = k === 'c' ? PAJA : k === 'h' ? HERRUMBRE : CAL;
    this.humo.pon(t, x, y + 0.25, z, az(-0.6, 0.6), az(0.5, 1), az(-0.6, 0.6), az(0.6, 1), 0.22, az(0.7, 0.95), 3.5, 0.2, polvo(), 0, k === 'c' ? POLVO : col, 0.36);
    if (k === 'c') { if (R() < 0.7) this.pedazos.pon(t, x, y + 0.3, z, az(-1.5, 1.5), az(2.4, 3.6), az(-1.5, 1.5), 0.5, az(0.07, 0.11), 1.2, 0, PAJA); }
    else for (let n = 0; n < 2; n++) this.fuego.pon(t, x, y + 0.4, z, az(-2, 2), az(1.2, 3.4), az(-2, 2), az(0.16, 0.34), 0.05, 0.02, 1, 12, C.chispa, 4, 0, k === 'l' ? HIELO : CHISPA, 0.85);
  },
  /** El «+24»: chico, del color de lo que trajo, y sólo lo propio. Los obreros cargan poco y vuelven seguido: el primero se dice en el momento, y lo que dejen los demás en el mismo lugar se junta y sale en uno solo cada `JUNTOS.cada`. */
  _descarga(t, e) {
    if (e.bando !== this.bando || !(e.n > 0)) return; let m = this.monton.find((m) => m.k === e.k && hypot(m.x - e.x, m.z - e.z) < JUNTOS.cerca); if (!m) this.monton.push((m = { k: e.k, x: e.x, z: e.z, n: 0, sale: t }));
    m.n += e.n; m.x += (e.x - m.x) * 0.3; m.z += (e.z - m.z) * 0.3; if (t >= m.sale && m.n >= 0.5) this._cartel(t, m);
  },
  /** En cada cuadro: larga lo que se fue juntando, y se olvida del lugar donde ya no descarga nadie. */
  _montones(t) { for (let i = this.monton.length - 1; i >= 0; i--) { const m = this.monton[i]; if (t < m.sale) continue; if (m.n >= 0.5) this._cartel(t, m); else this.monton.splice(i, 1); } },
  _cartel(t, m) {
    const n = m.n, y = this.mapa.alto(m.x, m.z); m.n = 0; m.sale = t + JUNTOS.cada; if (this.lejos > 140 || !this.enCuadro(m.x, y, m.z, 0)) return;
    this.numeros.pon(t, m.x + az(-0.7, 0.7), y + 3, m.z, n, 14, 1.4, REC_COLOR[m.k] ?? CLARO, 0.92);
  },
  /** Estacas y zanja: un golpe de tierra detrás del otro, dando la vuelta. */
  _cimientos(t, x, z, m) {
    const n = Math.round(m * 2.4), H = this.mapa.alto;
    for (let i = 0; i < n; i++) {
      const [a, b] = borde((i + 0.5) / n, m), ti = t + (i / n) * 0.55, X = x + a, Z = z + b, y = H(X, Z);
      this.humo.pon(ti, X, y + 0.2, Z, az(-0.8, 0.8), az(1, 2), az(-0.8, 0.8), az(0.8, 1.3), 0.35, az(1.2, 1.7), 3.5, 0.2, polvo(), 0, POLVO, 0.5); if (i % 2) this._vuela(ti, X, y + 0.2, Z, 1.6, 4, az(0.1, 0.18), 0, TIERRA, 1.6);
    }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a * m, Z = z + b * m, y = H(X, Z), ti = t + az(0, 0.12); this.fuego.pon(ti, X, y + 0.4, Z, 0, 1, 0, 0.16, 0.4, 1, 0, 0, C.tierra, 0, 0, TIERRA, 0.8); for (let k = 0; k < 2; k++) this.humo.pon(ti, X, y + 0.2, Z, az(-1.8, 1.8), az(1, 2.2), az(-1.8, 1.8), az(0.9, 1.4), 0.5, 1.9, 3.5, 0.2, polvo(), 0, POLVAREDA, 0.55); }
  },
  /** Obra terminada: se sacude el polvo y un brillo corto la recorre, verde si es tuya y rojo si no. */
  _levantado(t, e) {
    const m = this._medio(e.tipo), y = this.mapa.alto(e.x, e.z), alto = this._alto(e.id, m), n = Math.round(m * 2), col = brilla(colorDe(e.bando, this.bando), 1.1);
    for (let i = 0; i < n; i++) { const [a, b, nx, nz] = borde((i + R()) / n, m), v = az(2, 5); this.humo.pon(t + az(0, 0.12), e.x + a, y + 0.4, e.z + b, nx * v, az(0.4, 1), nz * v, az(1, 1.7), 0.6, az(1.7, 2.5), 3, 0.25, polvo(), 0, POLVAREDA, 0.5); }
    this.suelo.pon(0, MARCA.onda, t, e.x, e.z, m * 2.1, m * 2.1, 0, 0.8, col, 0.8);
    for (let i = 0; i < 10; i++) { const [a, b] = borde(R(), m * 0.7); this.fuego.pon(t + az(0, 0.45), e.x + a, y + alto * az(0.5, 1), e.z + b, az(-0.8, 0.8), az(0.8, 2.4), az(-0.8, 0.8), az(0.3, 0.6), 0.32, 0.05, 1, 0, C.estrella, 0, 0, R() < 0.5 ? BLANCA : col, 0.85); }
  },
  _sale(t, x, z) { const y = this.mapa.alto(x, z); if (this.enCuadro(x, y, z, 0.1)) for (let i = 0; i < 6; i++) this.humo.pon(t, x + az(-1.5, 1.5), y + 0.4, z + az(-1.5, 1.5), az(-2, 2), az(0.4, 1), az(-2, 2), az(1, 1.6), 0.6, az(1.8, 2.5), 3, 0.3, polvo(), 0, POLVAREDA, 0.38); },

  /* ---------- crecer ---------- */
  /** Bengala: sube con estela, se abre en el color de quien la tira (tuya o ajena) y cae despacio. */
  _bengala(t, x, y, z, col, h, S = 1) {
    const T = az(0.65, 0.85), X = x + az(-5, 5) * S, Z = z + az(-5, 5) * S, Y = y + h, F = this.fuego, claro = col.map((v) => v * 0.6 + 0.55);
    this.estelas.pon(t, x, y, z, X, Y, Z, T, 1.5, 0.1, 0.45, 0.8, CLARO, 0.55); F.pon(t, x, y, z, (X - x) / T, h / T + 6, (Z - z) / T, T, 0.5, 0.4, 0, 12 / T, C.brillo, 0, 0, claro, 1.2);
    const b = t + T; F.pon(b, X, Y, Z, 0, 0, 0, 0.5, 5 * S, 3 * S, 0, 0, C.brillo, 0, 0, col, 1.1); F.pon(b, X, Y, Z, 0, 0, 0, 0.12, 2.6 * S, 1.6 * S, 0, 0, C.estrella, 0, 0, claro, 1.2);
    for (let i = 0; i < 20; i++) { const a = R() * TAU, u = az(-0.8, 1), c = Math.sqrt(1 - u * u), v = az(8, 12) * S; F.pon(b, X, Y, Z, cos(a) * c * v, u * v + 2, sin(a) * c * v, az(0.8, 1.35), 0.2 * S, 0.07, 1.7, 5, C.chispa, 5, 0, i % 3 ? col : claro, 1.2); }
    for (let i = 0; i < 2; i++) this.humo.pon(b, X, Y, Z, az(-1.5, 1.5), 0.5, az(-1.5, 1.5), az(1.4, 2), 0.8, 2.6 * S, 2.5, 0.4, humo(), 0, CLARO, 0.3);
    this.suelo.pon(0, MARCA.luz, b, X, Z, 13 * S, 13 * S, 0, 0.8, col, 0.35);
  },
  /** Etapa nueva: una onda de luz sale de cada Centro y barre la base, y suben bengalas. Dura unos tres segundos; con cada etapa hay más. */
  _etapa(t, bando, et = 2) {
    const col = brilla(colorDe(bando, this.bando), 1.3);
    for (const i of this._suyos(bando, 'centro')) {
      const x = this.P.x[i], z = this.P.z[i], y = this.mapa.alto(x, z), m = this._medio('centro'), alto = this._alto(i, m); if (!this.enCuadro(x, y + 8, z, 0.8)) continue;
      this.suelo.pon(0, MARCA.luz, t, x, z, 30, 30, 0, 1.4, col, 0.7); for (let k = 0; k < 2; k++) this.suelo.pon(0, MARCA.onda, t + k * 0.35, x, z, 52 - k * 14, 52 - k * 14, 0, 1.7, k ? BLANCA : col, 0.95 - k * 0.35);
      this.fuego.pon(t, x, y + alto * 0.8, z, 0, 0, 0, 0.7, 12, 5, 0, 0, C.brillo, 0, 0, col, 0.7);
      for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; this.humo.pon(t + 0.05, x + cos(a) * m, y + 0.4, z + sin(a) * m, cos(a) * az(9, 14), 0.4, sin(a) * az(9, 14), az(1.1, 1.8), 0.7, az(1.8, 2.6), 2.4, 0.3, polvo(), 0, POLVAREDA, 0.4 * this.q); }
      for (let k = 0, n = 3 + et * 2; k < n; k++) { const [a, b] = borde((k + 0.5) / n, m * 0.75); this._bengala(t + 0.15 + k * 0.2 + az(0, 0.1), x + a, y + alto * 0.55, z + b, k % 3 === 2 ? BLANCA : col, az(8, 14), 1.1); }
    }
  },
  /** Mejora lista: un par de brillos sobre los edificios donde se hace. */
  _mejora(t, e) {
    const col = brilla(colorDe(e.bando, this.bando), 1.1); for (const i of this._suyos(e.bando, MEJORAS[e.k]?.de)) { const x = this.P.x[i], z = this.P.z[i], y = this.mapa.alto(x, z), m = this._medio(this.P.tipo[i]), alto = this._alto(i, m); if (!this.enCuadro(x, y, z)) continue; this.suelo.pon(0, MARCA.onda, t, x, z, m * 2, m * 2, 0, 0.9, col, 0.7); for (let k = 0; k < 8; k++) this.fuego.pon(t + k * 0.05, x + az(-m, m) * 0.7, y + alto * az(0.4, 1), z + az(-m, m) * 0.7, 0, az(1.5, 3), 0, az(0.4, 0.8), 0.36, 0.05, 1, 0, C.estrella, 0, 0, k % 2 ? BLANCA : col, 0.9); }
  },
  /** Un pueblo cambió de mano. */
  _pueblo(t, e) {
    const y = this.mapa.alto(e.x, e.z); if (!this.enCuadro(e.x, y, e.z, 0.4)) return; const m = this._medio('pueblo'), alto = this._alto(e.id, m), nadie = e.bando > 1, col = nadie ? CLARO : brilla(colorDe(e.bando, this.bando), 1.3);
    this.suelo.pon(0, MARCA.onda, t, e.x, e.z, 26, 26, 0, 1.3, col, 0.95); this.suelo.pon(0, MARCA.luz, t, e.x, e.z, 17, 17, 0, 1, col, 0.6);
    for (let k = 0; k < 14; k++) { const [a, b, nx, nz] = borde(R(), m), v = az(3, 7); this.humo.pon(t, e.x + a, y + 0.4, e.z + b, nx * v, az(0.4, 1.2), nz * v, az(1, 1.7), 0.7, az(1.8, 2.6), 3, 0.3, polvo(), 0, POLVAREDA, 0.45); }
    if (!nadie) for (let k = 0; k < 3; k++) this._bengala(t + 0.1 + k * 0.22, e.x + az(-3, 3), y + alto * 0.7, e.z + az(-3, 3), k === 1 ? BLANCA : col, az(8, 12), 0.9);
  },
  /** Ids de los edificios terminados de una clase. */
  _suyos(bando, clave) {
    const P = this.P, t = T[clave], L = []; if (t === undefined || !P?.tipo) return L; const v = P.edis?.[bando];
    if (v) { for (const i of v) if (P.tipo[i] === t && (P.obra?.[i] ?? 1) >= 1) L.push(i); } else for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.tipo[i] === t && P.bando[i] === bando) L.push(i); return L;
  },
  _alto(id, m) { return this.edificios?.alto?.(id) ?? this.unidades?.edificios?.alto?.(id) ?? m * 1.2; },

  /* ---------- pegarle a un edificio ---------- */
  /** Dónde pega el que tira desde (x0, z0): en la cara que mira para ahí, nunca en el medio. Desde arriba o desde adentro, en el techo. */
  _pared(id, x0, z0) {
    const P = this.P, m = this._medio(P.tipo[id]) * 0.8, cx = P.x[id], cz = P.z[id], X = cx + az(-0.75, 0.75) * m, Z = cz + az(-0.75, 0.75) * m, dx = X - x0, dz = Z - z0, afuera = max(abs(x0 - cx), abs(z0 - cz)) > m;
    const tx = abs(x0 - cx) > m ? (cx - sign(dx) * m - x0) / dx : -1, tz = abs(z0 - cz) > m ? (cz - sign(dz) * m - z0) / dz : -1, k = afuera ? max(tx, tz) : 1, enX = tx > tz;
    return { edif: 1, x: x0 + dx * k, z: z0 + dz * k, nx: afuera && enX ? -sign(dx) : 0, nz: afuera && !enX ? -sign(dz) : 0, alto: this._alto(id, m), k };
  },
  /** Bala en la pared: se descascara. Nada de tierra ni de sangre. */
  _descascara(t, x, y, z, b, k) {
    this.humo.pon(t, x, y, z, b.nx * 2.4 + az(-0.6, 0.6), az(0.1, 0.9), b.nz * 2.4 + az(-0.6, 0.6), az(0.5, 0.85), 0.18 * k, 0.8 * k, 4, -0.3, polvo(), 0, CAL, 0.55 * this.fino);
    if (R() < 0.35) this.fuego.pon(t, x, y, z, 0, 0, 0, 0.06, 0.42 * k, 0.15, 0, 0, C.estrella, 0, 0, CHISPA, 0.8); if (R() < 0.3) this._vuela(t, x, y, z, 1.8, 2, az(0.1, 0.18), 0, REVOQUE, 1.4);
  },
  /** Algo que explota contra la pared: chorro de cal hacia afuera, cascotes que caen al pie y una nube que baja pegada al muro. */
  _rompe(t, x, y, z, b, S) {
    const F = this.fuego, H = this.humo, n = max(3, Math.round(6 * S * this.fino)), px = b.nx * 0.6, pz = b.nz * 0.6;
    F.pon(t, x + px, y, z + pz, 0, 0, 0, 0.12, 2.1 * S, 1.1 * S, 0, 0, C.brillo, 0, 0, NARANJA, 1.2); F.pon(t, x + px, y, z + pz, 0, 0, 0, 0.08, 1.4 * S, 0.8 * S, 0, 0, C.estrella, 0, 0, AMARILLO, 1);
    for (let i = 0; i < n; i++) { const v = az(3, 9) * S; H.pon(t, x + px, y, z + pz, b.nx * v + az(-2, 2), az(-0.5, 3), b.nz * v + az(-2, 2), az(0.9, 1.6), 0.4 * S, az(1.3, 2) * S, 3.6, -0.5, i < 2 ? humo() : polvo(), i < 2 ? 1.1 : 0, i < 2 ? HOLLIN : i % 2 ? CAL : REVOQUE, 0.8); }
    for (let i = 0; i < 3 * S; i++) H.pon(t + 0.1, x + px, y - 0.6, z + pz, b.nx * az(0.5, 2) + az(-1, 1), -1.5, b.nz * az(0.5, 2) + az(-1, 1), az(1.4, 2.2), 0.6 * S, 1.9 * S, 2, -0.8, polvo(), 0, CAL, 0.5 * this.fino);
    for (let i = 0; i < 5 * S; i++) this._vuela(t, x + px, y, z + pz, 5 * S, 4.5 * S, az(0.16, 0.34) * S, 0, i % 3 ? REVOQUE : CAL, 4);
    for (let i = 0; i < 4; i++) F.pon(t, x + px, y, z + pz, b.nx * az(2, 9) + az(-5, 5), az(1, 7), b.nz * az(2, 9) + az(-5, 5), az(0.18, 0.4), 0.08, 0.03, 1.5, 16, C.chispa, 6, 0, CHISPA, 1);
  },
  /** Humo de un edificio golpeado: sale del techo, y por debajo de un cuarto de vida además hay llamas. */
  _herido(i, dt) {
    const P = this.P, f = P.hp[i] / P.hpMax[i]; if (f >= 0.5 || (P.obra?.[i] ?? 1) < 1) return; const m = this._medio(P.tipo[i]), x = P.x[i], z = P.z[i], y = this.mapa.alto(x, z); if (!this.enCuadro(x, y + 4, z, 0.2)) return;
    this.dano[i] += dt * (f < 0.25 ? 9 : 5) * this.q * min(1.5, m / 6);
    while (this.dano[i] > 1) {
      // siempre de los mismos dos o tres lugares: un foco de incendio, no una niebla
      this.dano[i]--; const n = f < 0.25 ? 3 : 2, k = (R() * n | 0) + i * 7, X = x + sin(k * 2.4 + 1) * m * 0.55, Z = z + cos(k * 3.7) * m * 0.55, Y = y + this._alto(i, m) * 0.85, s = 0.6 + m / 10;
      this.humo.pon(this.t, X + az(-0.4, 0.4), Y, Z + az(-0.4, 0.4), az(-0.3, 0.3), az(1, 2), az(-0.3, 0.3), az(1.8, 2.8), 0.5 * s, az(1.5, 2.2) * s * this.copoT, 1.4, az(1.8, 2.6), humo(), 0, f < 0.25 ? NEGRO : HOLLIN, (f < 0.25 ? 0.6 : 0.42) * this.copoA);
      if (f < 0.25) for (let q = 0; q < 3; q++) this.fuego.pon(this.t + q * 0.05, X + az(-0.7, 0.7), Y - 0.2, Z + az(-0.7, 0.7), az(-0.1, 0.8), 2, az(-0.2, 0.4), az(0.3, 0.6), az(0.8, 1.3) * s, 0.3, 0.5, -1, C.lengua, 1.3, 0.8, LLAMA, 0.6);
    }
  },

  /* ---------- caerse ---------- */
  /** Una detonación adentro del edificio. */
  _detona(t, x, y, z, S) {
    const F = this.fuego; F.pon(t, x, y, z, 0, 0, 0, 0.16, 6 * S, 3 * S, 0, 0, C.brillo, 0, 0, NARANJA, 1.25); F.pon(t, x, y, z, 0, 0, 0, 0.09, 3.6 * S, 2.2 * S, 0, 0, C.estrella, 0, 0, AMARILLO, 1.1); this.suelo.pon(0, MARCA.luz, t, x, z, 12 * S, 12 * S, 0, 0.4, NARANJA, 0.6);
    for (let i = 0, n = Math.round(5 * this.q) + 2; i < n; i++) this.humo.pon(t, x, y, z, az(-5, 5) * S, az(3, 11) * S, az(-5, 5) * S, az(1.1, 1.8), 0.8 * S, az(1.9, 2.9) * S, 3, 1.8, humo(), 1.7, NEGRO, 0.95);
    for (let i = 0; i < 6; i++) F.pon(t, x, y, z, az(-14, 14), az(4, 14), az(-14, 14), az(0.3, 0.7), 0.13, 0.05, 1.2, 15, C.chispa, 6, 0, CHISPA, 1.1);
    for (let i = 0; i < 3; i++) this._vuela(t, x, y, z, 8 * S, 10 * S, az(0.2, 0.45) * S, 0.9, i ? REVOQUE : CHAPA, az(4, 6));
  },
  /** La nube que corre por el piso cuando se viene abajo, y lo que cae alrededor. */
  _nube(t, x, y, z, m, S) {
    const n = Math.round(m * 3.2 * (0.5 + this.q * 0.5)), H = this.humo;
    for (let i = 0; i < n; i++) { const [a, b, nx, nz] = borde((i + R()) / n, m * 0.9), v = az(6, 13) * S; H.pon(t + az(0, 0.12), x + a, y + 0.7, z + b, nx * v + az(-2.5, 2.5), az(0.4, 1.8), nz * v + az(-2.5, 2.5), az(1.8, 3), 1.1 * S, az(2.8, 4) * S, 2.6, 0.35, polvo(), 0, i % 3 ? CAL : POLVO2, 0.62); }
    for (let i = 0; i < n * 0.45; i++) H.pon(t + az(0, 0.3), x + az(-m, m) * 0.7, y + az(1, 4) * S, z + az(-m, m) * 0.7, az(-1.5, 1.5), az(2.5, 6.5) * S, az(-1.5, 1.5), az(2, 3.4), 1.3 * S, az(2.8, 4.2) * S, 2, 0.5, i % 3 ? polvo() : humo(), 0, i % 2 ? REVOQUE : CAL, 0.66);
    for (let i = 0; i < m * 1.6; i++) this._vuela(t, x + az(-m, m) * 0.7, y + az(1, 5), z + az(-m, m) * 0.7, 7 * S, 8 * S, az(0.25, 0.6) * S, 0, i % 3 ? REVOQUE : CAL, 5);
  },
  /** Se cayó un edificio. El chico hace una polvareda; el grande revienta por adentro antes de venirse abajo; el Centro es otra cosa. */
  _derrumbe(e) {
    const k = TIPOS[this._indice(e.tipo)], m = this._medio(e.tipo), t = this.t, { x, z } = e, y = this.mapa.alto(x, z), ve = this.enCuadro(x, y + 4, z, 0.6), grande = LADO[k] >= 5, S = 0.55 + m / 11, def = F.arma[this._indice(e.tipo)] || k === 'arsenal';
    this._resto(x, z, k === 'centro' ? 75 : grande ? 45 : 28, k === 'centro' ? 3 : grande ? 1.7 : def ? 1 : 0.65, ve); this.suelo.pon(0, MARCA.quemadura, t, x, z, m * 1.7, m * 1.7, R() * 6, 220, QUEMADO, 0.8); if (k === 'centro') return this._centro(t, x, y, z, ve);
    if (!ve) return; const n = grande ? 6 : def ? 3 : 1, alto = min(9, this._alto(e.id, m));
    for (let i = 0; i < n; i++) { const [a, b] = borde(R(), m * az(0.2, 0.75)); this._detona(t + (i ? i * (grande ? 0.17 : 0.12) + az(0, 0.08) : 0), x + a, y + alto * az(0.25, 0.7), z + b, S * az(0.55, 0.8) * (def || grande ? 1 : 0.5)); if (grande) this.agenda.push([t + i * 0.17, 0.2]); }
    this._nube(t + (grande ? 0.45 : 0.08), x, y, z, m, S); if (grande) this.suelo.pon(0, MARCA.aro, t + 0.45, x, z, m * 3.4, m * 3.4, 0, 1.4, POLVO, 0.6); this.agenda.push([t + (grande ? 0.5 : 0.05), grande ? 0.42 : 0.16]);
  },
  /**
   * El Centro: con el último se termina la batalla. Primero revienta por partes, después todo junto, una onda barre la base y queda una columna de humo
   * que se ve desde cualquier lado. Unos nueve segundos en total.
   */
  _centro(t, x, y, z, ve) {
    const F = this.fuego, H = this.humo, m = this._medio('centro'), q = 0.45 + this.q * 0.55, b = t + 1.05; this.agenda.push([b, ve ? 1 : 0.3, 1]); if (!ve) return;
    for (let i = 0; i < 7; i++) { const [a, c] = borde(i * 0.37 + R() * 0.1, m * az(0.35, 0.8)), ti = t + i * 0.145; this._detona(ti, x + a, y + az(2, 8), z + c, az(0.8, 1.15)); this.agenda.push([ti, 0.24]); }
    // la grande
    F.pon(b, x, y + 7, z, 0, 0, 0, 0.34, 40, 22, 0, 0, C.brillo, 0, 0, AMARILLO, 1.15); F.pon(b, x, y + 7, z, 0, 0, 0, 0.9, 30, 12, 0, 0, C.brillo, 0, 0, NARANJA, 1.2); F.pon(b, x, y + 6, z, 0, 0, 0, 0.14, 24, 17, 0, 0, C.estrella, 0, 0, BLANCA, 1.3);
    this.suelo.pon(0, MARCA.luz, b, x, z, 80, 80, 0, 1.5, NARANJA, 0.75); this.suelo.pon(0, MARCA.onda, b, x, z, 72, 72, 0, 1.5, BLANCA, 0.7); this.suelo.pon(0, MARCA.aro, b, x, z, 56, 56, 0, 2.6, POLVO, 0.85);
    for (let i = 0, n = 30 * q; i < n; i++) { const a = R() * TAU, v = az(3, 15); H.pon(b, x + cos(a) * 3, y + az(2, 7), z + sin(a) * 3, cos(a) * v, az(3, 22), sin(a) * v, az(1.8, 3.1), 3, az(5.5, 8.5), 2.2, 2.4, humo(), az(1.6, 2.1), NEGRO, 0.97); }
    for (let i = 0, n = 44 * q; i < n; i++) { const a = (i / n) * TAU + R() * 0.1, v = az(24, 38); H.pon(b + 0.04, x + cos(a) * m, y + 0.8, z + sin(a) * m, cos(a) * v, az(0.5, 2), sin(a) * v, az(2.4, 3.8), 1.8, az(4.5, 6.5), 1.7, 0.4, polvo(), 0, i % 2 ? POLVO2 : CAL, 0.68); }
    this._nube(b + 0.1, x, y, z, m, 1.5);
    for (let i = 0; i < 46; i++) F.pon(b, x, y + 5, z, az(-34, 34), az(8, 34), az(-34, 34), az(0.7, 1.7), 0.24, 0.08, 0.9, 13, C.chispa, 7, 0, i % 3 ? CHISPA : BLANCA, 1.25);
    for (let i = 0; i < 34; i++) { const c = this._vuela(b, x + az(-4, 4), y + az(3, 8), z + az(-4, 4), 24, 25, i < 8 ? az(1, 1.7) : az(0.35, 0.9), i < 16 ? 1.3 : 0.3, i % 3 ? REVOQUE : CHAPA, 5); if (i < 12) this.estelas.pon(b, x, y + 5, z, this.px, this.py, this.pz, c, this.arco, 0.35, 1.3, az(1.2, 1.9), HOLLIN, 0.8); if (i % 4 === 0 && c < 4) for (let k = 0; k < 3; k++) H.pon(b + c, this.px, this.py + 0.3, this.pz, az(-3, 3), az(1, 3), az(-3, 3), az(0.9, 1.5), 0.5, 2, 3, 0.3, polvo(), 0, POLVO, 0.6); }
    // el hongo sube y se demora; abajo sigue reventando
    for (let i = 0, n = 48 * q; i < n; i++) { const u = i / n, ti = b + 0.25 + u * 8; H.pon(ti, x + az(-3.5, 3.5), y + az(3, 7), z + az(-3.5, 3.5), az(-1, 1), az(7, 12) * (1 - u * 0.5), az(-1, 1), az(3.6, 5), 2.6, az(6, 8) * (1 - u * 0.35), 0.8, 2.6, humo(), u < 0.35 ? 1.2 * (1 - u * 2) : 0, u < 0.5 ? NEGRO : HOLLIN, 0.8 - u * 0.25); }
    for (let i = 0; i < 6; i++) { const [a, c] = borde(R(), m * az(0.3, 1)), ti = b + 0.6 + i * 0.42 + az(0, 0.2); this._detona(ti, x + a, y + az(0.5, 3), z + c, az(0.5, 0.85)); this.agenda.push([ti, 0.14]); }
    this.suelo.pon(0, MARCA.quemadura, b, x, z, m * 2.6, m * 2.6, R() * 6, 400, QUEMADO, 0.95);
  },
};
