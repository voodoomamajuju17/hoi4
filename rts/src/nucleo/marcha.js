/**
 * Cómo se mueven. Por unidad y por paso: `decide` (a dónde y a qué velocidad), `rumbea` (el próximo punto del camino),
 * `esquiva` (mirar adelante y abrirse antes de chocar), `anda` (girar y avanzar) y al final `separa` (empujón suave entre cuerpos y contra lo cerrado).
 */
import { F, BARCO, EMBISTE } from './datos.js';
import { LEJOS } from './nav.js';
import { alBorde } from './edificios.js';
import { otraTierra, desdeElAgua } from './agua/orilla.js';
import { alcanza, espera, arrimado } from './cobijo.js';
import { enAgua, orillaDe } from './agua/cruce.js';
import * as Cuentas from './cuentas.js';

const DT = 1 / 20, PI = Math.PI, TAU = 2 * PI;
export const QUIETA = 0, VIAJA = 1, SIGUE = 2, VUELVE = 3, CEDE = 4, FAENA = 5;       // P.marcha. FAENA: un obrero en lo suyo (obreros.js)
export const NADA = 0, MOVER = 1, ATACAR = 2, AVANZAR = 3, GUARDIA = 4, PARAR = 5;   // P.ord
const CORREA = [12, 0, 0, 0, 0, 0];                                          // cuánto se aleja de su lugar el que se defiende solo, por orden. De guardia, nada: es la orden de plantarse
const AYUDA = 110;                                                           // y con una pelea al lado: un ejército de cien ocupa eso, y con menos los del otro costado van y vuelven sin llegar a tirar
const SA = Cuentas.sin(0.75), CA = Cuentas.cos(0.75);                               // cuánto se abre el que no llega a tirar
export const giraA = (de, a) => { let d = (a - de) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
const ANG = [0, 0.4, -0.4, 0.85, -0.85, 1.35, -1.35, 1.95, -1.95], COS = ANG.map(Cuentas.cos), SEN = ANG.map(Cuentas.sin);
const punto = { x: 0, z: 0 }, CALLADA = Object.freeze({ callada: true });
const DISCOS = 24, dq = new Float32Array(DISCOS * 5);                         // cuerpos que tiene enfrente: x, z, suma de radios y velocidad

/** Pone la meta de la unidad. Si cambió mucho, vuelve a mirar el camino ya mismo. */
function meta(P, i, modo, x, z, alto, v) {
  const ax = x - P.gx[i], az = z - P.gz[i]; if (P.marcha[i] !== modo || ax * ax + az * az > 4) P.sucio[i] = 1;
  P.marcha[i] = modo; P.gx[i] = x; P.gz[i] = z; P.ga[i] = alto; P.gv[i] = v;
}
const quieta = (P, i) => { P.marcha[i] = QUIETA; P.gv[i] = 0; };

export function decide(P, i) {
  const t = P.tipo[i], q = P.ord[i], e = P.blanco[i], V = F.v[t] * P.freno[i] * P.traba[i];
  if (P.espera[i] > 0) { P.espera[i] -= DT; if (P.espera[i] > 0 && P.marcha[i] === QUIETA) return; }
  if (P.flota[i]) return aFlote(P, i, q, e, V);
  if (q === MOVER || (q === AVANZAR && e < 0)) return viaja(P, i, q, V);
  if (q === ATACAR && e < 0) return P.termina(i);
  if (F.pasa[t] && e >= 0 && embestida(P, i, q, e, V)) return;
  if (e >= 0) {
    // ya la tiene a tiro: se planta. El que venía siguiendo se mete un poco más adentro, para no quedar justo en el borde
    const d = P.dBlanco[i], R = Math.min(d > F.ran[t] ? F.ran[t] : alcanza(P, i, e, F.ran[t]), P.visto[e]), cerca = P.marcha[i] === SIGUE ? R - 2 : R;
    const va = q === NADA && F.inf[t] && !F.edif[P.tipo[e]] && P.abx[i] === P.abx[i];   // va a un puesto cubierto: no se queda a mitad de camino
    if (va && P.marcha[i] === SIGUE && d <= R && Cuentas.cuad(P.x[i] - P.abx[i]) + Cuentas.cuad(P.z[i] - P.abz[i]) > 1) return meta(P, i, SIGUE, P.abx[i], P.abz[i], 0.3, V);
    if (d <= cerca) { if (d < F.min[t] * 0.9 && q !== PARAR) return meta(P, i, SIGUE, 2 * P.x[i] - P.x[e], 2 * P.z[i] - P.z[e], 0, V); return P.cede[i] > 0 && F.clase[t] === 0 ? corre(P, i, V) : quieta(P, i); }
    const o = F.red[t] === BARCO ? desdeElAgua(P, i, e) : P.mapa.agua && !(q === ATACAR && (P.cruza[P.bando[i]] || F.anfibio[t]) && !enAgua(P, e)) ? otraTierra(P, i, e) : null;   // está del otro lado del agua, o en el agua. Con el permiso cruza el que tiene la orden de atacarlo; el que persigue no se mete solo, y a un barco nadie lo sigue
    if (o) { const no = alPie(P, i, o, R, V); if (no === undefined) return; if (no && q === AVANZAR) return viaja(P, i, q, V); }
    else if (q === ATACAR || q === AVANZAR) return persigue(P, i, e, R, V);
    if (q === NADA && F.inf[t] && !o && !F.edif[P.tipo[e]]) { if (espera(P, i, e)) return quieta(P, i); if (arrimado(P, i, e, R)) return meta(P, i, SIGUE, P.abx[i], P.abz[i], 0.3, V); }
    const largo = P.alerta[i] > 0 && q !== GUARDIA ? AYUDA : CORREA[q], a = P.x[e] - P.hx[i], b = P.z[e] - P.hz[i];
    if (!o && q !== PARAR && a * a + b * b < Cuentas.cuad(R + largo + (F.edif[P.tipo[e]] ? F.radio[P.tipo[e]] : 0))) return persigue(P, i, e, R, V);
  }
  // sin nada que hacer: en su lugar, y si alguien propio necesita pasar, se corre y después vuelve
  if (P.cede[i] > 0) return corre(P, i, V);
  const a = P.hx[i] - P.x[i], b = P.hz[i] - P.z[i], d2 = a * a + b * b, tol = P.marcha[i] === VUELVE ? 0.6 : 1.6;
  if (d2 > tol * tol && P.libreDe[i] <= 0) return meta(P, i, VUELVE, P.hx[i], P.hz[i], 0.5, V * (d2 > 64 ? 1 : 0.6));
  quieta(P, i);
}
/** Segundos que tarda en llegar a `D` metros el que arranca parado. */
const carrera = (t, V, D) => { const a = F.acel[t], corto = (V * V) / (2 * a); return D < corto ? Math.sqrt((2 * D) / a) : V / a + (D - corto) / V; };
/**
 * El que pega con el cuerpo (`F.pasa`). Mientras no puede volver a chocar se hace para atrás, a tomar carrera, y arranca de nuevo justo para llegar cuando ya puede; y contra su blanco no frena (`anda`) ni lo esquiva (`esquiva`). El golpe lo cobra combate.js.
 * El que está sin orden, o plantado, sólo sale contra lo que tiene a una carrera; si no es para él, contesta `false` y sigue lo de siempre.
 */
function embestida(P, i, q, e, V) {
  const t = P.tipo[i], u = P.tipo[e], edif = F.edif[u] === 1, x = P.x[i], z = P.z[i], dx = P.x[e] - x, dz = P.z[e] - z, d = Math.sqrt(dx * dx + dz * dz) || 1, D = Math.max(0, (edif ? alBorde(P, e, x, z) : d - F.radio[u] - F.eje[u]) - F.radio[t] - F.eje[t]), N = P.red(i), r = F.cr[t];
  if (q !== ATACAR && q !== AVANZAR && (q === PARAR || Cuentas.cuad(P.x[e] - P.hx[i]) + Cuentas.cuad(P.z[e] - P.hz[i]) > Cuentas.cuad((P.alerta[i] > 0 && q !== GUARDIA ? AYUDA : 2 * EMBISTE.lejos) + (edif ? F.radio[u] : 0)))) return false;
  if (P.cd[i] > carrera(t, V, D) * 0.95 - 0.2 && V > 0) {
    if (P.marcha[i] === CEDE && D < EMBISTE.lejos && P.atasco[i] === 0) { P.gv[i] = V; return true; }
    for (const k of [1, 0.6, 0.3]) { const m = (EMBISTE.lejos - D) * k, a = x - (dx / d) * m, b = z - (dz / d) * m; if (m < 1) break; if (!N.ve(r, x, z, a, b, 1.3)) continue; P.marcha[i] = CEDE; P.directo[i] = 1; P.gx[i] = P.wx[i] = a; P.gz[i] = P.wz[i] = b; P.ga[i] = 0; P.gv[i] = V; return true; }
    quieta(P, i); return true;
  }
  const s = Math.min(1.5, d / (V || 1)) * 0.7; if (edif) { const h = F.radio[u]; meta(P, i, SIGUE, Math.max(P.x[e] - h, Math.min(P.x[e] + h, x)), Math.max(P.z[e] - h, Math.min(P.z[e] + h, z)), 0, V); } else meta(P, i, SIGUE, P.x[e] + P.mx[e] * s, P.z[e] + P.mz[e] * s, 0, V); return true;
}
/**
 * A flote nadie se para a pelear, ni con orden de atacar: sigue hasta pisar tierra. El que se queda sin nada que hacer sale por la orilla más cercana (plan/AGUA.md, parte 5):
 * si no, se frena con el pueblo a tiro, no puede tirar y se queda ahí para siempre.
 */
function aFlote(P, i, q, e, V) {
  if (q === MOVER || q === AVANZAR) return viaja(P, i, q, V);
  if (q === ATACAR && e >= 0 && !enAgua(P, e)) { const h = F.edif[P.tipo[e]] ? F.radio[P.tipo[e]] + 1.5 : 0; return meta(P, i, SIGUE, Math.max(P.x[e] - h, Math.min(P.x[e] + h, P.x[i])), Math.max(P.z[e] - h, Math.min(P.z[e] + h, P.z[i])), 0, V); }
  const k = orillaDe(P, i), N = P.anf; if (k < 0 || !P._tropa(P.bando[i], { q: 'mover', ids: [i], x: N.cx(k), z: N.cz(k) }, CALLADA)) quieta(P, i);
}
/** Va hacia el blanco hasta tenerlo a tiro. Si los propios que ya están tirando le tapan el paso, se abre hacia un costado y entra por ahí: así el frente se ensancha solo. */
function persigue(P, i, e, R, V) {
  if (F.edif[P.tipo[e]]) return arrima(P, i, e, R, V);
  if (P.abre[i] <= 0) return meta(P, i, SIGUE, P.x[e], P.z[e], R - 3.5, V);
  P.abre[i] -= DT; const dx = P.x[i] - P.x[e], dz = P.z[i] - P.z[e], d = Math.sqrt(dx * dx + dz * dz) || 1, r = Math.min(d, R - 4) / d, s = P.flanco[i] * SA;
  return meta(P, i, SIGUE, P.x[e] + (dx * CA + dz * s) * r, P.z[e] + (dz * CA - dx * s) * r, 0, V);
}
/**
 * El blanco está del otro lado del agua, y `o` es el lugar de este lado que le queda más cerca. Si desde ahí le llega, va. Si no, y se lo mandaron atacar, se arrima y espera en la playa por si vuelve;
 * con cualquier otra orden contesta `true`: que siga con lo suyo, que ése no es para él.
 */
function alPie(P, i, o, R, V) {
  const q = P.ord[i], llega = o.d <= R - 2, a = o.x - P.x[i], b = o.z - P.z[i]; if (q !== ATACAR && (!llega || q === PARAR || q === GUARDIA || (q === NADA && a * a + b * b > 400))) return true;
  if (!llega && a * a + b * b < Cuentas.cuad(12 + 4 * Math.sqrt(P.manda[i]?.n ?? 1) + (P.marcha[i] === QUIETA ? 6 : 0))) return void quieta(P, i); return void meta(P, i, SIGUE, o.x, o.z, 0, V);
}
/** Va contra un edificio: al pedazo de pared que tiene más a mano, y se planta apenas llega a tiro. Como cada uno viene de su lado, lo rodean solos. Si los propios le tapan el paso, corre el punto a lo largo de la pared. */
function arrima(P, i, e, R, V) {
  const h = F.radio[P.tipo[e]] + 1.5, X = P.x[e], Z = P.z[e]; let x = P.x[i], z = P.z[i];
  if (P.abre[i] > 0) { P.abre[i] -= DT; const dx = x - X, dz = z - Z, s = P.flanco[i] * SA; x = X + dx * CA + dz * s; z = Z + dz * CA - dx * s; }
  meta(P, i, SIGUE, Math.max(X - h, Math.min(X + h, x)), Math.max(Z - h, Math.min(Z + h, z)), R - 5, V);
}
/** Le pusieron cimientos encima: sale por el lado más corto, a través de los propios. */
export function zafa(P, i) {
  const e = P.zafa[i] - 1, c = F.clase[P.tipo[i]], h = F.radio[P.tipo[e]]; P.zafaT[i] -= DT; if (!P.vivo[e] || P.zafaT[i] <= 0 || alBorde(P, e, P.x[i], P.z[i]) > (c ? 1.4 : 0.5)) { P.zafa[i] = 0; P.sucio[i] = 1; quieta(P, i); return; }
  const dx = P.x[i] - P.x[e], dz = P.z[i] - P.z[e], N = P.nav; let b = -1, bd = 1e9; const s = h + (c ? 2 : 1);
  for (let q = 0; q < 4; q++) { const x = q === 0 ? P.x[e] + s : q === 1 ? P.x[e] - s : P.x[i], z = q === 2 ? P.z[e] + s : q === 3 ? P.z[e] - s : P.z[i], d = q === 0 ? s - dx : q === 1 ? s + dx : q === 2 ? s - dz : s + dz; if (d < bd && P.pisa(c, N.celdaDe(x, z))) { bd = d; b = q; } }
  if (b < 0) b = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : dz > 0 ? 2 : 3;
  P.fant[i] = 0.5; P.marcha[i] = CEDE; P.ga[i] = 0; P.gv[i] = F.v[P.tipo[i]] * (P.freno[i] || 1); P.directo[i] = 1; P.gx[i] = P.wx[i] = b < 2 ? P.x[e] + (b ? -s : s) : P.x[i]; P.gz[i] = P.wz[i] = b > 1 ? P.z[e] + (b > 2 ? -s : s) : P.z[i];
  if (P.zafaT[i] < 3) { const k = 2 * DT; P.x[i] += Math.max(-k, Math.min(k, P.gx[i] - P.x[i])); P.z[i] += Math.max(-k, Math.min(k, P.gz[i] - P.z[i])); }   // lo que gira despacio no se queda adentro
}
/** De qué lado hay menos propios para entrar. */
function flanco(P, i) {
  const e = P.blanco[i]; if (e < 0) return; const dx = P.x[i] - P.x[e], dz = P.z[i] - P.z[e], d = Math.sqrt(dx * dx + dz * dz) || 1, r = Math.min(d, F.ran[P.tipo[i]] - 4 + (F.edif[P.tipo[e]] ? F.radio[P.tipo[e]] : 0)) / d, G = P.rej, b = P.bando[i], hay = [0, 0];
  for (let k = 0; k < 2; k++) {
    const s = k ? -SA : SA, x = P.x[e] + (dx * CA + dz * s) * r, z = P.z[e] + (dz * CA - dx * s) * r; if (topa(P.red(i), F.cr[P.tipo[i]], x, z)) hay[k] += 9;
    for (let gj = G.col(z - 8), j1 = G.col(z + 8); gj <= j1; gj++) for (let gi = G.col(x - 8), i1 = G.col(x + 8); gi <= i1; gi++) for (let q = G.ini[gj * G.n + gi], f = G.ini[gj * G.n + gi + 1]; q < f; q++) { const j = G.quien[q]; if (P.vivo[j] && P.bando[j] === b) hay[k] += F.masa[P.tipo[j]]; }
  }
  P.flanco[i] = hay[0] === hay[1] ? (i & 1 ? 1 : -1) : hay[0] < hay[1] ? 1 : -1; P.abre[i] = 2.5;
}
/** Deja pasar: un par de pasos al costado del que viene. */
function corre(P, i, V) {
  P.cede[i] -= DT; P.libreDe[i] = 1.2; const x = P.x[i] + P.cx[i] * 3, z = P.z[i] + P.cz[i] * 3;
  P.marcha[i] = CEDE; P.gx[i] = P.wx[i] = x; P.gz[i] = P.wz[i] = z; P.ga[i] = 0; P.gv[i] = V * 0.8;
}
function viaja(P, i, q, V) {
  const t = P.tipo[i], a = P.lx[i] - P.x[i], b = P.lz[i] - P.z[i], d2 = a * a + b * b, tol = F.clase[t] === 0 ? 0.45 : 1.3;
  if (d2 < tol * tol) return P.termina(i);
  let v = V;
  if (q === AVANZAR) {
    // van juntos: el paso lo pone el más lento, el que se adelantó afloja y el que quedó atrás apura. El que corre por un canal, todo eso y además lo que corre
    const o = P.manda[i], K = P.corrida(i), W = V / K; if (o.vmin < W && o.media >= 0) v = K * Math.max(o.vmin * 0.3, Math.min(W, o.vmin + (P.resta[i] - o.media) * 0.3)); else if (o.media >= 0 && P.resta[i] < o.media - 9) v = V * 0.6;
  }
  meta(P, i, VIAJA, P.lx[i], P.lz[i], 0, v);
}

/** Podría ir derecho, pero ¿el camino que pasa por un canal es más corto en tiempo? Lo dice el campo, que ya sabe lo que cuesta: las celdas del canal, tres quintos. Cerca del lugar, no: ahí va cada uno al suyo. */
function porElCanal(P, N, i, r, d) {
  if (P.marcha[i] !== VIAJA || d < 8 + P.manda[i].radio || (P.esqgx[i] === P.gx[i] && P.esqgz[i] === P.gz[i])) return false; const f = P.campoDe(i); if (!f?.listo) return false;
  const k = N.apoyo(r, P.x[i], P.z[i]); return k >= 0 && f.D[k] !== LEJOS && f.D[k] > 14 && f.D[k] * 0.6 < d * 0.92;
}
/** ¿La recta va toda por el canal? */
function todoCanal(N, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / 1.5); for (let a = 1; a < n; a++) if (!N.barata[N.celdaDe(x0 + (dx * a) / n, z0 + (dz * a) / n)]) return false; return true; }

/** Próximo punto del camino: el lugar mismo si se puede ir derecho; si no, lo más lejos que se ve bajando por el campo. */
export function rumbea(P, i) {
  const c = F.clase[P.tipo[i]], r = F.cr[P.tipo[i]], x = P.x[i], z = P.z[i], gx = P.gx[i], gz = P.gz[i], N = P.red(i), dx = gx - x, dz = gz - z, d = Math.sqrt(dx * dx + dz * dz), w = c ? 1.3 : 0.5;   // `c`, el cuerpo; `r`, su clase en la red por la que anda
  P.sucio[i] = 0; P.directo[i] = 1; P.wx[i] = gx; P.wz[i] = gz; P.resta[i] = d; if (c === 2) return;
  const B = N.barata; if (N.ve(r, x, z, gx, gz, w) && (B === null || !porElCanal(P, N, i, r, d))) return;
  const f = P.marcha[i] === FAENA ? P.flujoDe(i) : P.marcha[i] === VIAJA || (P.marcha[i] === SIGUE && P.ord[i] === ATACAR) ? P.campoDe(i) : null, k = N.apoyo(r, x, z); if (k < 0) return;
  P.directo[i] = 0; const ya = P.esqgx[i] === gx && P.esqgz[i] === gz, casi = ya || (P.marcha[i] === VIAJA && f) ? ya || d < 8 + P.manda[i].radio && f.D[k] * 0.6 < 16 + 1.5 * P.manda[i].radio : false;   // ya está entre los lugares de su grupo: directo al suyo
  if (f && f.D[k] !== LEJOS && f.D[k] > 14 && !casi) {
    const T = P._tramo; let m = k, n = 0; while (n < 18) { const s = N.baja(f, m); if (s === m) break; T[n++] = m = s; } let canal = false; if (B !== null) { let q = 0; while (q < n && B[T[q]] === B[k]) q++; canal = q < n || B[k] === 1; if (q < n) n = q + 1; }   // entra al canal y sale de él donde dice el camino, sin cortar en diagonal
    P.resta[i] = f.D[k] * 0.6 + Math.sqrt(Cuentas.cuad(gx - N.cx(f.meta)) + Cuentas.cuad(gz - N.cz(f.meta))) * 0.2;
    // van a lo ancho: cada uno corre el punto lo mismo que su lugar está corrido del centro, si entra
    const ox = Math.max(-16, Math.min(16, gx - N.cx(f.meta))), oz = Math.max(-16, Math.min(16, gz - N.cz(f.meta))), viaje = P.marcha[i] === VIAJA;
    for (let s = n - 1; s >= 0; s = s > 10 ? s - 3 : s > 4 ? s - 2 : s - 1) {
      const px = N.cx(T[s]), pz = N.cz(T[s]); if (!N.ve(r, x, z, px, pz, w) || (canal && s && B[k] && !todoCanal(N, x, z, px, pz))) continue;
      P.wx[i] = px; P.wz[i] = pz;
      const tope = f.D[k] - 0.6 * (f.D[k] - f.D[T[s]]);   // corrido, pero sin volver para atrás
      if (viaje && s > 2 && !canal && P.atasco[i] < 2) for (let u = 1; u > 0.2; u -= 0.35) if (Math.abs(px + ox * u) < N.borde && Math.abs(pz + oz * u) < N.borde && f.D[N.celdaDe(px + ox * u, pz + oz * u)] < tope && N.ve(r, px, pz, px + ox * u, pz + oz * u, w) && N.ve(r, x, z, px + ox * u, pz + oz * u, w)) { P.wx[i] = px + ox * u; P.wz[i] = pz + oz * u; break; }
      return;
    }
    if (n) { P.wx[i] = N.cx(T[0]); P.wz[i] = N.cz(T[0]); } return;
  }
  if (f && !f.listo) return;                                                  // el campo todavía se está calculando: mientras tanto, derecho
  // la esquina elegida se respeta hasta llegar a ella: entre dos rodeos parejos, si no, va y viene sin decidirse
  if (ya) { const ax = P.esqx[i] - x, az = P.esqz[i] - z, l = Math.sqrt(ax * ax + az * az); if (l > (c ? 3.5 : 1.2) && N.ve(r, x, z, P.esqx[i], P.esqz[i], w)) { P.wx[i] = P.esqx[i]; P.wz[i] = P.esqz[i]; P.resta[i] = P.esqd[i] + l; return; } }
  if (P.cupoAtajo-- <= 0) { P.sucio[i] = 1; return; }
  const l = N.atajo(r, x, z, gx, gz, w, punto); if (l < 0) { P.esqgx[i] = 1e9; return; }
  P.wx[i] = P.esqx[i] = punto.x; P.wz[i] = P.esqz[i] = punto.z; P.resta[i] = l; P.esqgx[i] = gx; P.esqgz[i] = gz; P.esqd[i] = Math.max(0, l - Math.sqrt(Cuentas.cuad(punto.x - x) + Cuentas.cuad(punto.z - z)));
}

const topa = (N, c, x, z) => !N.libre[c][N.celdaDe(x, z)];
/** Mira quién tiene adelante y elige hacia dónde abrirse. Deja la dirección en ddx, ddz y la velocidad en dv. */
export function esquiva(P, i, dx, dz, s) {
  const t = P.tipo[i], c = F.clase[t], r = F.radio[t], eje = F.eje[t], x = P.x[i], z = P.z[i], b = P.bando[i], T = c ? 1.5 : 1.1;
  const vx0 = P.ddx[i], vz0 = P.ddz[i]; P.ddx[i] = dx; P.ddz[i] = dz; P.dv[i] = s; if (s < 0.05 || P.flota[i]) return;   // a flote no se esquiva a nadie: no se empujan
  const alc = Math.min(15, r + eje + 1.2 + s * T), G = P.rej, i0 = G.col(x - alc - 3), i1 = G.col(x + alc + 3), j0 = G.col(z - alc - 3), j1 = G.col(z + alc + 3), fant = P.fant[i] > 0;
  // el que sólo vuelve a su lugar no molesta a nadie; y a los que están más allá del destino no hace falta pedirles nada
  const pide = P.marcha[i] === VIAJA || P.marcha[i] === SIGUE, llega = P.directo[i] ? P.resta[i] + 0.3 : 99, N = P.red(i), nc = F.cr[t], H = N.holg[nc], aca = N.celdaDe(x, z), faena = P.oficio[i] > 0; let n = 0, fila = 0;
  for (let gj = j0; gj <= j1; gj++) for (let gi = i0; gi <= i1; gi++) {
    const cel = gj * G.n + gi;
    for (let q = G.ini[cel], fin = G.ini[cel + 1]; q < fin; q++) {
      const j = G.quien[q]; if (j === i || !P.vivo[j] || P.flota[j] || (F.pasa[t] && j === P.blanco[i])) continue; const u = P.tipo[j], cj = F.clase[u]; if ((cj === 2) !== (c === 2)) continue;
      const rx = P.x[j] - x, rz = P.z[j] - z, ej = F.eje[u], al = rx * dx + rz * dz; if (al < -r - ej || al > alc + ej) continue;
      const suyo = P.bando[j] === b, lat = Math.abs(rx * dz - rz * dx); if (lat > r + F.radio[u] + ej + s * 0.8) continue;
      if (suyo && (P.oficio[j] || (faena && (cj === 0 || fant)))) continue;   // al que trabaja lo esquiva él mismo, si puede, y a la gente de a pie ni la mira
      if (suyo ? fant && (P.marcha[j] !== QUIETA || (P.ord[i] === ATACAR && P.marcha[i] === SIGUE && P.atasco[i] >= 4)) : F.aplasta[t] && F.inf[u]) continue;
      const jq = P.marcha[j] === QUIETA || P.marcha[j] === CEDE;
      if (suyo && jq && pide && al > 0 && al < llega && lat < r + F.radio[u] + 0.5 && al < r + eje + 2 + s * 0.9 && P.ord[j] !== PARAR && (P.estado[j] !== 2 || P.ord[i] === MOVER) && (cj === 0 || P.atasco[i])) {
        // está parado en el camino: se le pide que se corra. A un vehículo, sólo si de verdad no hay por dónde; y al que está tirando no se lo molesta, salvo para irse
        let sx = rx - dx * al, sz = rz - dz * al, l = Math.sqrt(sx * sx + sz * sz); if (l < 0.05) { const m = (i + j) & 1 ? 1 : -1; sx = dz * m; sz = -dx * m; l = 1; }
        P.cede[j] = 0.45; P.cx[j] = sx / l; P.cz[j] = sz / l; if (cj === 0 && (c === 1 || al > r + eje + 1.2)) continue;
      }
      // en la fila para pasar por un lugar angosto, el que está más cerca de la meta va primero: atrás se espera, no se empuja
      if (suyo && c && cj && pide && P.marcha[j] === VIAJA && al > 0 && P.resta[j] < P.resta[i] && al < r + eje + F.radio[u] + ej + 1.5 && P.ddx[j] * dx + P.ddz[j] * dz > -0.2) fila = 1;
      // de frente y en un paso donde no caben dos: se cruzan igual, uno a través del otro; peor es que se quede todo parado
      if (suyo && !jq && pide && al > 0 && lat < r + F.radio[u] && P.ddx[j] * dx + P.ddz[j] * dz < -0.4 && c < 2 && (H[aca] === 1 || H[N.celdaDe(P.x[j], P.z[j])] === 1) && al < r + eje + ej + 4) { P.fant[i] = Math.max(P.fant[i], c ? 1.5 : 0.8); continue; }
      const vx = jq ? 0 : P.mx[j], vz = jq ? 0 : P.mz[j], R = r + F.radio[u] + (c ? 0.3 : 0.12);
      for (let e = ej ? -1 : 0; e <= (ej ? 1 : 0) && n < DISCOS; e += 2) { const o = n++ * 5; dq[o] = rx + P.sen[j] * ej * e; dq[o + 1] = rz + P.cos[j] * ej * e; dq[o + 2] = R; dq[o + 3] = vx; dq[o + 4] = vz; }
    }
  }
  P.enFila[i] = fila; 
  let mejor = 1e9, me = 0, mt = T; const antes = P.lado[i], roza = c && P.atasco[i] >= 2 ? 0.25 : 0;   // trabado entre los suyos: tocarse de costado no lo frena, sólo lo que tiene enfrente
  for (let a = 0; a < 9; a++) {
    const ux = dx * COS[a] + dz * SEN[a], uz = dz * COS[a] - dx * SEN[a]; let tm = T;
    for (let q = 0, fin = n * 5; q < fin; q += 5) {
      const ox = dq[q] - ux * eje, oz = dq[q + 1] - uz * eje, R = dq[q + 2], wx = ux * s - dq[q + 3], wz = uz * s - dq[q + 4], h = ox * wx + oz * wz; if (h <= 0) continue;
      const cc = ox * ox + oz * oz - R * R, ww = wx * wx + wz * wz; if (cc <= 0) { if (h * h <= roza * ww * (cc + R * R)) continue; tm = 0; break; }
      const disc = h * h - ww * cc; if (disc <= 0) continue; const to = (h - Math.sqrt(disc)) / ww; if (to < tm) tm = to;
    }
    let k = Math.abs(ANG[a]) * 0.62 + (1.5 * (T - tm)) / T; if (a && c < 2 && (topa(N, nc, x + ux * (r + eje + 0.9), z + uz * (r + eje + 0.9)) || topa(N, nc, x + ux * (r + eje + 2.6), z + uz * (r + eje + 2.6)))) k += 2;
    if (ANG[a] > 0) k += 0.05; if (a !== antes) k += (a & 1) !== (antes & 1) || !a || !antes ? 0.13 : 0.06;   // de frente, cada uno por su derecha; y no arrepentirse a cada rato
    if (k < mejor) { mejor = k; me = a; mt = tm; } if (a === 0 && tm >= T) break;
  }
  P.lado[i] = me; let ux = dx * COS[me] + dz * SEN[me], uz = dz * COS[me] - dx * SEN[me];
  if (!P.nuevo[i]) { ux += vx0; uz += vz0; const l = Math.sqrt(ux * ux + uz * uz); if (l > 0.3) { ux /= l; uz /= l; } else { ux -= vx0; uz -= vz0; } }   // promedia con lo que venía haciendo: dobla, no cabecea
  P.ddx[i] = ux; P.ddz[i] = uz;
  const corto = c ? 0.8 : 0.45; P.dv[i] = mt < corto ? s * Math.max(c ? 0 : 0.12, mt / corto) : s;
}

/** Gira y avanza un paso. Nadie va de costado: se camina hacia donde se mira, y los vehículos toman la curva o dan marcha atrás. */
export function anda(P, i) {
  const t = P.tipo[i], c = F.clase[t], m = P.marcha[i]; let v = P.v[i], quiero = 0;
  if (m === QUIETA) {
    if (P.rumbo[i] < 9 && P.blanco[i] < 0) { const d = giraA(P.giro[i], P.rumbo[i]), g = F.gira[t] * DT * 0.6; if (d > 0.02 || d < -0.02) P.giro[i] += Math.max(-g, Math.min(g, d)); }
  } else {
    const ax = P.wx[i] - P.x[i], az = P.wz[i] - P.z[i], d = Math.sqrt(ax * ax + az * az), falta = P.directo[i] || m === CEDE ? d - P.ga[i] : 1e9;
    if (falta > 0.02 && d > 0.01) {
      const ux = ax / d, uz = az / d, V = P.gv[i]; let s = F.pasa[t] && m === SIGUE ? V : Math.min(V, Math.sqrt(2 * F.frena[t] * 0.45 * falta) + 0.25);
      if (c === 1 && falta < 9) { const a = Math.abs(giraA(P.giro[i], Cuentas.atan2(ax, az))); if (a > 0.9 && a < 2.2) s = Math.min(s, 1.5); }   // cerca y de costado: despacio, para no quedar dando vueltas alrededor
      if ((P.n + i) & 1 || P.nuevo[i]) { esquiva(P, i, ux, uz, s); P.nuevo[i] = 0; } else P.dv[i] = Math.min(P.dv[i], s);
      const da = giraA(P.giro[i], Cuentas.atan2(P.ddx[i], P.ddz[i])), g = F.gira[t] * DT;
      if (c === 1 && Math.abs(da) > 2.0 && (m === CEDE || (falta < 11 && P.directo[i]))) {   // marcha atrás
        const at = giraA(0, da + PI); P.giro[i] += Math.max(-g, Math.min(g, at)); quiero = Math.abs(at) < 0.5 ? -Math.min(P.dv[i], F.v[t] * P.freno[i] * 0.5) : 0;
      } else {
        const suave = da * (c === 0 ? 0.45 : 0.4); P.giro[i] += Math.max(-g, Math.min(g, suave)); const q = Math.abs(giraA(P.giro[i], Cuentas.atan2(P.ddx[i], P.ddz[i])));
        // cuanto más tiene que girar, más despacio: el auto dobla andando, el tanque pivotea si es mucho
        const k = c === 0 ? (q > 1.2 ? 0 : Cuentas.cos(q)) : c === 2 ? Math.max(0.3, Cuentas.cos(q)) : q > 1.3 ? (F.aplasta[t] ? 0 : 0.16) : Math.max(0.2, Cuentas.pow(Cuentas.cos(q), 1.5));
        quiero = P.dv[i] * k;
      }
    }
  }
  const sube = F.acel[t] * DT, baja = F.frena[t] * DT; v += Math.max(-(v > 0 ? baja : sube), Math.min(v < 0 ? baja : sube, quiero - v)); if (Math.abs(v) < 0.02 && !quiero) v = 0;
  P.v[i] = v; const S = (P.sen[i] = Cuentas.sin(P.giro[i])), C = (P.cos[i] = Cuentas.cos(P.giro[i])); P.mx[i] = S * v; P.mz[i] = C * v; P.x[i] += S * v * DT; P.z[i] += C * v * DT;
}

/** Una vez por segundo: ¿avanzó algo? El que no puede avanzar primero se cuela entre los propios, después busca otro camino, y si no hay caso se acomoda donde está. */
export function revisa(P, i) {
  const m = P.marcha[i], dx = P.x[i] - P.qx[i], dz = P.z[i] - P.qz[i], hizo = Math.sqrt(dx * dx + dz * dz); P.qx[i] = P.x[i]; P.qz[i] = P.z[i];
  const va = m === VIAJA || m === VUELVE, av = va && P.restaA[i] >= 0 ? Math.max(P.restaA[i] - P.resta[i], P.directo[i] ? 0 : hizo * 0.4) : hizo; P.restaA[i] = va ? P.resta[i] : -1;
  if (m === QUIETA || m === CEDE) { if (P.libreDe[i] <= 0) P.atasco[i] = 0; return; }
  if (m === VIAJA && (P.directo[i] || P.campoDe(i)?.listo)) {
    // puede ir y venir sin acercarse nunca: también eso es estar trabado
    if (P.resta[i] < P.record[i] - 1) { P.record[i] = P.resta[i]; P.sinRecord[i] = 0; } else if (++P.sinRecord[i] > 70 && !P.enFila[i]) return P.termina(i, true); else if (P.sinRecord[i] > 9 && !P.enFila[i]) { P.atasco[i] = Math.max(P.atasco[i], 3); P.fant[i] = 1.2; P.sucio[i] = 1; return; }
  }
  if (av > 0.22 * P.gv[i]) { if (P.atasco[i]) P.atasco[i]--; return; }
  if (P.enFila[i] && P.filaT[i]++ < 25) return; P.filaT[i] = 0;
  const a = ++P.atasco[i]; P.sucio[i] = 1; P.lado[i] = 0;
  if (m === VUELVE) { if (a > 4) { P.hx[i] = P.x[i]; P.hz[i] = P.z[i]; } else if (a > 1) { quieta(P, i); P.libreDe[i] = 1.5; } return; }
  if (m === SIGUE) { if (a === 1 || (a % 4 === 0 && F.edif[P.tipo[P.blanco[i]]])) flanco(P, i); else if (a >= 6 && P.ord[i] !== ATACAR) { P.miope[i] = 8; P.ponBlanco(i, -1); P.atasco[i] = 0; quieta(P, i); }   // no hay cómo llegarle: por un rato sólo mira lo que tiene a tiro, y sigue con lo suyo
    else if (a >= 3) { quieta(P, i); P.espera[i] = 0.8 + (i % 5) * 0.1; P.tb[i] = 0; P.fant[i] = a > 3 ? 2 : 0; } return; }
  const cerca = P.resta[i] < 4 + (P.manda[i]?.radio ?? 0) * 0.6;
  if ((cerca && a >= 2) || (P.resta[i] < 25 && a >= 6) || a >= 14) return P.termina(i, true);
  if (a >= (F.clase[P.tipo[i]] ? 3 : 2)) P.fant[i] = 2.5;
}

/** Empujón entre cuerpos que se tocan, y afuera de lo cerrado. Los que están parados y no pelean ceden más; los fantasmas pasan. */
export function separa(P) {
  const G = P.rej, n = G.n, TOPE = 0.24;
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    P.ex.fill(0, 0, P.tope); P.ez.fill(0, 0, P.tope);
    const I = G.ini; for (let gj = 0; gj < n; gj++) { if (I[gj * n] === I[gj * n + n]) continue; for (let gi = 0; gi < n; gi++) {
      const cel = gj * n + gi, a0 = I[cel], a1 = I[cel + 1]; if (a0 === a1) continue;
      for (let a = a0; a < a1; a++) {
        const i = G.quien[a];
        for (let b = a + 1; b < a1; b++) par(P, i, G.quien[b], vuelta);
        for (let h = 0; h < 4; h++) { const ni = gi + (h === 0 ? 1 : h - 2), nj = gj + (h ? 1 : 0); if (ni < 0 || ni >= n || nj >= n) continue; for (let b = G.ini[nj * n + ni], b1 = G.ini[nj * n + ni + 1]; b < b1; b++) par(P, i, G.quien[b], vuelta); }
      }
    } }
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && !P.fuera[i] && !P.encima[i]) {
      const ex = P.ex[i], ez = P.ez[i];
      if (ex || ez) { const l = Math.sqrt(ex * ex + ez * ez), k = l > TOPE ? TOPE / l : 1; P.x[i] += ex * k; P.z[i] += ez * k; }
      paredes(P, i);
    }
  }
}
function par(P, i, j, vuelta) {
  if (!P.vivo[i] || !P.vivo[j]) return; const dx = P.x[i] - P.x[j], dz = P.z[i] - P.z[j]; if (dx > 9 || dx < -9 || dz > 9 || dz < -9) return; if (P.flota[i] || P.flota[j] || P.bote[i] || P.bote[j]) return;   // a flote no se empujan, ni el que está subiendo o bajando
  const ti = P.tipo[i], tj = P.tipo[j], ri = F.radio[ti], rj = F.radio[tj], ei = F.eje[ti], ej = F.eje[tj], s = ri + rj + ei + ej; if (dx * dx + dz * dz >= s * s) return;
  if ((F.clase[ti] === 2) !== (F.clase[tj] === 2)) return;
  const suyos = P.bando[i] === P.bando[j], qi = P.marcha[i] === QUIETA, qj = P.marcha[j] === QUIETA; if (suyos && ((P.fant[i] > 0 && !qi) || (P.fant[j] > 0 && !qj)) && ri + rj < 9) return fantasma(P, i, j, dx, dz, s);
  const oi = suyos && P.oficio[i] > 0, oj = suyos && P.oficio[j] > 0; if ((oi || oj) && ((F.clase[ti] === 0 && F.clase[tj] === 0) || (F.pesca[ti] && F.pesca[tj]) || (oi && P.fant[i] > 0) || (oj && P.fant[j] > 0))) return;   // el obrero en lo suyo no empuja a nadie ni espera a nadie
  let R = ri + rj, px = 0, pz = 0, hondo = 0;
  for (let a = ei ? -1 : 0; a <= (ei ? 1 : 0); a += 2) for (let b = ej ? -1 : 0; b <= (ej ? 1 : 0); b += 2) {
    const ox = dx + P.sen[i] * ei * a - P.sen[j] * ej * b, oz = dz + P.cos[i] * ei * a - P.cos[j] * ej * b, d2 = ox * ox + oz * oz; if (d2 >= R * R) continue;
    const d = Math.sqrt(d2), f = R - d; if (f > hondo) { hondo = f; if (d > 0.01) { px = ox / d; pz = oz / d; } else { px = i & 1 ? 1 : -1; pz = 0.3; } }
  }
  if (hondo <= (qi && qj ? 0.12 : 0.02)) return;
  if (!suyos) {   // tanque contra infantería enemiga: si viene andando la pisa; si está parado, la que se corre es ella
    if (F.aplasta[ti] && F.inf[tj]) { if (vuelta === 0 && Math.abs(P.v[i]) > 1.2 && hondo > 0.35 && P.aplasta(i, j)) return; P.ex[j] -= px * hondo * 0.5; P.ez[j] -= pz * hondo * 0.5; return; }
    if (F.aplasta[tj] && F.inf[ti]) { if (vuelta === 0 && Math.abs(P.v[j]) > 1.2 && hondo > 0.35 && P.aplasta(j, i)) return; P.ex[i] += px * hondo * 0.5; P.ez[i] += pz * hondo * 0.5; return; }
  }
  if (oi) { P.ex[i] += px * hondo * 0.5; P.ez[i] += pz * hondo * 0.5; return; } if (oj) { P.ex[j] -= px * hondo * 0.5; P.ez[j] -= pz * hondo * 0.5; return; }
  // quién se corre: pesa la masa, el parado ocioso cede, el que está plantado tirando aguanta, y el de adelante no se deja empujar por el de atrás
  let mi = F.masa[ti] * (qi ? (P.blanco[i] >= 0 || P.ord[i] === PARAR ? 2 : 0.5) : 1), mj = F.masa[tj] * (qj ? (P.blanco[j] >= 0 || P.ord[j] === PARAR ? 2 : 0.5) : 1);
  if (suyos && !qi && !qj) { const ai = -(px * P.mx[i] + pz * P.mz[i]), aj = px * P.mx[j] + pz * P.mz[j]; if (ai > aj + 0.2) mj *= 2.5; else if (aj > ai + 0.2) mi *= 2.5; }
  const k = (hondo * 0.55) / (mi + mj); P.ex[i] += px * k * mj; P.ez[i] += pz * k * mj; P.ex[j] -= px * k * mi; P.ez[j] -= pz * k * mi;
}
/** El que se está colando apenas empuja: lo justo para que dos que van para el mismo lado no queden uno encima del otro. */
function fantasma(P, i, j, dx, dz, s) {
  if (P.mx[i] * P.mx[j] + P.mz[i] * P.mz[j] < 0) return;   // se cruzan de frente: si se empujaran quedarían los dos clavados
  const d = Math.sqrt(dx * dx + dz * dz), m = s * 0.35; if (d >= m) return; const k = ((m - d) * 0.1) / (d || 1), a = d ? dx * k : 0.03, b = d ? dz * k : 0.02; P.ex[i] += a; P.ez[i] += b; P.ex[j] -= a; P.ez[j] -= b;
}

/** ¿Está en un portón de su muralla, o pegado? En su red es paso y en la de tierra es pared. */
function enPorton(S, N, k) { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = k + a * S.n + b; if (S.puesto[q] && !N.puesto[q]) return true; } return false; }
function paredes(P, i) {
  const t = P.tipo[i], c = F.clase[t], r = F.cr[t], N = P.red(i), lim = N.borde - 0.5; if (P.x[i] > lim) P.x[i] = lim; else if (P.x[i] < -lim) P.x[i] = -lim; if (P.z[i] > lim) P.z[i] = lim; else if (P.z[i] < -lim) P.z[i] = -lim;
  if (c === 2 || P.zafa[i]) return; const eje = F.eje[t];
  // con el permiso de cruzar el agua no es pared, pero el que está en seco y no va para el agua no se cae adentro: si lo empujan, o dobla una punta de la costa, la orilla lo sostiene (por el centro: el que recién baja tiene la cola en el agua)
  if (N.moja !== null && !P.flota[i] && (P.marcha[i] === QUIETA || !N.moja[N.celdaDe(P.wx[i], P.wz[i])])) { const S = P.nav, k = S.celdaDe(P.x[i], P.z[i]); if (S.holg[0][k] <= 1 && !(P.can[P.bando[i]] && enPorton(S, N, k))) borde(P, S, 0, i, 0, 0.45); }
  if (N.holg[r][N.celdaDe(P.x[i], P.z[i])] > (eje ? 2 : 1)) return;
  const zafa = eje && P.atasco[i] >= 3;                                       // encajado en un recodo: mientras sale, contra la pared sólo cuenta el centro
  if (eje && !zafa) { borde(P, N, r, i, eje, 1.35); borde(P, N, r, i, -eje, 1.35); }
  borde(P, N, r, i, 0, eje && !zafa ? 1.35 : 0.45);
}
function borde(P, N, c, i, e, r) {
  const L = N.libre[c], n = N.n, ce = N.celda, x = P.x[i] + P.sen[i] * e, z = P.z[i] + P.cos[i] * e, k = N.celdaDe(x, z);
  if (!L[k]) { const a = N.apoyo(c, x, z); if (a < 0) return; const ox = N.cx(a) - x, oz = N.cz(a) - z, d = Math.sqrt(ox * ox + oz * oz) || 1, s = Math.min(d, 0.3) / d; P.x[i] += ox * s; P.z[i] += oz * s; return; }
  if (N.holg[c][k] > 1) return; const x0 = N.cx(k) - ce / 2, z0 = N.cz(k) - ce / 2, izq = x - x0 < r, der = x0 + ce - x < r, aba = z - z0 < r, arr = z0 + ce - z < r;
  let mx = 0, mz = 0; if (izq && !L[k - 1]) mx = r - (x - x0); else if (der && !L[k + 1]) mx = x0 + ce - x - r; if (aba && !L[k - n]) mz = r - (z - z0); else if (arr && !L[k + n]) mz = z0 + ce - z - r;
  if (!mx && !mz && (izq || der) && (aba || arr)) {   // esquina suelta
    const m = k + (izq ? -1 : 1) + (aba ? -n : n); if (!L[m]) { const ox = x - (izq ? x0 : x0 + ce), oz = z - (aba ? z0 : z0 + ce), d = Math.sqrt(ox * ox + oz * oz); if (d < r && d > 0.001) { mx = (ox / d) * (r - d); mz = (oz / d) * (r - d); } }
  }
  if (mx || mz) { P.x[i] += mx; P.z[i] += mz; }
}
