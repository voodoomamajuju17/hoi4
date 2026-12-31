/**
 * Lugares al llegar: uno por unidad, repartidos alrededor del punto pedido. Vehículos adelante en filas, infantería alrededor y atrás.
 * Ningún lugar cae en algo cerrado, en otra zona, ni encima de un propio que ya está parado ahí.
 */
import { F, COBIJO, BARCO } from './datos.js';
import * as Cuentas from './cuentas.js';

const SEP = { inf: 2.3, lado: 5.8, fila: 9.4, aire: 8.5 };
/** Red de triángulos de lado 1, ordenada del centro hacia afuera: para buscarle lugar al que no entró en la fila. */
const RED = (() => { const L = []; for (let j = -34; j <= 34; j++) for (let i = -34; i <= 34; i++) { const v = i + (j & 1) / 2, u = j * 0.866; L.push({ u, v, d: Math.sqrt(u * u + v * v) }); } return L.sort((a, b) => a.d - b.d || a.u - b.u || a.v - b.v); })();

/** Cuánto se le puede errar al lugar que cubre: el punto, y a tres metros para cada lado. Cuánto se le deja para que no quede con un pie afuera. Y a cuánto se ponen uno del otro: más juntos que en campo abierto, y más todavía si así entran todos. */
const AL_LADO = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]], ADENTRO = [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]], JUNTOS = [1.75, 1.5, 1.25];

/** Filas centradas, el doble de anchas que de hondas. `u` hacia adelante, `v` hacia el costado. `en`: en cuántas, si ya viene dicho. */
function filas(n, lado, fila, aspecto, en = 0) {
  const L = [], c = Math.max(1, Math.min(n, en ? Math.ceil(n / en) : Math.round(Math.sqrt(n * aspecto)))), r = Math.ceil(n / c);
  for (let j = 0, q = 0; j < r; j++) { const m = Math.min(c, n - q); for (let i = 0; i < m; i++, q++) L.push({ u: ((r - 1) / 2 - j) * fila, v: (i - (m - 1) / 2) * lado }); }
  return L;
}

/**
 * nav, unidades P, ids, metas por clase [{x,z,zona}] (pie, vehículo, aire), rumbo (dx,dz) y los `parados` ajenos al grupo [{x,z,r}].
 * `enFilas`: en cuántas filas va la gente de a pie, cuando va sola. `cubre(x, z)`: si ese lugar tapa al que se pare ahí; cuando el punto pedido cae en uno, o al lado, la gente de a pie se reparte primero por los que cubren. Devuelve { x, z, radio } con los lugares en el mismo orden que ids.
 * `mar`: la red de los barcos, si hay; su meta es la cuarta (`metas[3]`, con `cl`, la clase en esa red). En la red que cruza el agua nadie queda parado del otro lado de la orilla que el punto pedido.
 */
export function formar(nav, P, ids, metas, dx, dz, parados, enFilas, cubre = null, mar = null) {
  const n = ids.length, X = new Float32Array(n), Z = new Float32Array(n), porClase = [[], [], [], []]; let radio = 0;
  for (let q = 0; q < n; q++) porClase[F.red[P.tipo[ids[q]]] === BARCO ? 3 : F.clase[P.tipo[ids[q]]]].push(q);
  const [pie, veh, aire, barcos] = porClase, lx = dz, lz = -dx, tomados = parados.slice();   // l: hacia el costado
  const punto = (m, s) => ({ x: m.x + dx * s.u + lx * s.v, z: m.z + dz * s.u + lz * s.v, u: s.u, v: s.v });
  const sirve = (c, m, p, r, aparte, nav, nc) => {
    if (Math.abs(p.x) > nav.borde || Math.abs(p.z) > nav.borde) return false;
    for (const e of c === 1 ? [1.75, -1.75] : [0]) for (const t of tomados) { const a = p.x + dx * e - t.x, b = p.z + dz * e - t.z, s = r + t.r + aparte; if (a * a + b * b < s * s) return false; }
    if (c === 2) return true; if (nav.zona[nc][nav.celdaDe(p.x, p.z)] !== m.zona || (nav.moja !== null && nav.moja[nav.celdaDe(p.x, p.z)] !== nav.moja[nav.celdaDe(m.x, m.z)])) return false;
    if (c === 1) for (const s of [2.6, -2.6]) if (!nav.libre[nc][nav.celdaDe(p.x + dx * s, p.z + dz * s)]) return false;
    return nav.medido(nav.celdaDe(p.x, p.z)) < 1.5 * Math.sqrt(Cuentas.cuad(p.x - m.x) + Cuentas.cuad(p.z - m.z)) + 9;   // que quede cerca caminando, no del otro lado de un muro
  };
  const ocupa = (c, p, r) => { for (const e of c === 1 ? [1.75, -1.75] : [0]) tomados.push({ x: p.x + dx * e, z: p.z + dz * e, r }); };
  const llena = (c, m, quienes, primero, r, sep, aparte, N = nav, nc = c) => {
    const L = []; if (c < 2) N.mide(nc, N.celdaDe(m.x, m.z), 45 + 9 * Math.sqrt(n));
    if (c === 0 && cubre && COBIJO.busca > 0 && AL_LADO.some(([a, b]) => cubre(m.x + a, m.z + b))) {
      const antes = tomados.length; for (const j of JUNTOS) {
        L.length = 0; tomados.length = antes;
        for (const s of RED) { if (L.length === quienes.length || s.d * j > COBIJO.busca) break; const p = punto(m, { u: s.u * j, v: s.v * j }); if (ADENTRO.every(([a, b]) => cubre(p.x + a, p.z + b)) && sirve(c, m, p, r, j - 2 * r - 0.02, N, nc)) { L.push(p); ocupa(c, p, r); } }
        if (L.length === quienes.length) break;
      }
    }
    for (const s of primero) { if (L.length === quienes.length) break; const p = punto(m, s); if (sirve(c, m, p, r, aparte, N, nc)) { L.push(p); ocupa(c, p, r); } }
    for (const s of RED) { if (L.length === quienes.length) break; const p = punto(m, { u: s.u * sep, v: s.v * sep }); if (sirve(c, m, p, r, aparte, N, nc)) { L.push(p); ocupa(c, p, r); } }
    while (L.length < quienes.length) L.push(punto(m, { u: 0, v: 0 }));   // no hay lugar para tantos: que se acomoden al llegar
    return L;
  };
  const reparte = (quienes, L, m) => {
    if (!quienes.length) return; const cual = quienes.slice();
    // el más pesado adelante; después se cambian de a dos mientras se crucen menos
    if (L.length && F.clase[P.tipo[ids[cual[0]]]] === 1) { cual.sort((a, b) => F.fila[P.tipo[ids[a]]] - F.fila[P.tipo[ids[b]]] || a - b); L.sort((a, b) => b.u - a.u || a.v - b.v); }
    for (let v = 0, cambio = true; v < 6 && cambio; v++) {
      cambio = false;
      for (let a = 0; a < cual.length; a++) for (let b = a + 1; b < cual.length; b++) {
        const i = ids[cual[a]], j = ids[cual[b]]; if (F.clase[P.tipo[i]] === 1 && P.tipo[i] !== P.tipo[j]) continue;
        if ((P.x[i] - P.x[j]) * (L[a].x - L[b].x) + (P.z[i] - P.z[j]) * (L[a].z - L[b].z) < -1e-3) { const t = cual[a]; cual[a] = cual[b]; cual[b] = t; cambio = true; }
      }
    }
    for (let a = 0; a < cual.length; a++) { X[cual[a]] = L[a].x; Z[cual[a]] = L[a].z; radio = Math.max(radio, Math.sqrt(Cuentas.cuad(L[a].x - m.x) + Cuentas.cuad(L[a].z - m.z))); }
  };

  if (aire.length) reparte(aire, llena(2, metas[2], aire, filas(aire.length, SEP.aire, SEP.aire, 2.5), 2.4, SEP.aire, 2.5), metas[2]);
  if (barcos.length && mar && metas[3]) reparte(barcos, llena(1, metas[3], barcos, filas(barcos.length, SEP.lado, SEP.fila, 2.6), 1.9, 6.4, 1.6, mar, metas[3].cl), metas[3]);   // los barcos, como vehículos, en su agua
  const FV = filas(veh.length, SEP.lado, SEP.fila, 2.6);
  // con los dos juntos, el bloque de tanques se adelanta para que el punto pedido quede en el medio de todos
  const atras = pie.length && veh.length ? Math.min(14, (pie.length * SEP.inf * SEP.inf) / (Math.max(1, ...FV.map((s) => s.v)) * 2 + 14) / 2) : 0; for (const s of FV) s.u += atras;
  if (veh.length) reparte(veh, llena(1, metas[1], veh, FV, 1.9, 6.4, 1.6), metas[1]);
  if (pie.length) {
    let L = filas(pie.length, SEP.inf, SEP.inf, 2.4, enFilas);
    if (veh.length) {
      let u0 = 1e9, u1 = -1e9, v0 = 0; for (const s of FV) { u0 = Math.min(u0, s.u - 3.6); u1 = Math.max(u1, s.u + 3.6); v0 = Math.max(v0, Math.abs(s.v) + 1.8); }
      const costo = (s) => { const u = s.u * SEP.inf, v = Math.abs(s.v * SEP.inf), a = Math.max(0, u - u1) * 2.4, b = Math.max(0, u0 - u), l = Math.max(0, v - v0) * 1.15; return Math.sqrt(Cuentas.cuad(a + b) + l * l); };
      L = RED.map((s) => ({ u: s.u * SEP.inf, v: s.v * SEP.inf, c: costo(s) + s.d * 0.02 })).filter((s) => s.c < 60).sort((a, b) => a.c - b.c);
    }
    reparte(pie, llena(0, metas[0], pie, L, 0.6, SEP.inf, 0.9), metas[0]);
  }
  return { x: X, z: Z, radio };
}
