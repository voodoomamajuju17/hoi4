/**
 * Planta un ejército en su meseta, formado y mirando al enemigo: tanques adelante, exploradores a los costados, infantería por secciones atrás.
 * Por el medio queda libre el camino. Puro: sirve igual en node.
 */

const PELOTON = { ancho: 5, fondo: 4, sep: 2.5 };
/** Cuántos tanques por fila, según cuántos hay: el bloque sale más ancho que hondo sin irse de la meseta. */
const porFila = (n) => (n <= 3 ? n : n <= 12 ? 4 : n <= 28 ? 6 : 8);

/** Devuelve los ids que entraron. `ejercito`: { fus, at, exp, tan }. */
export function despliega(P, bando, ejercito) {
  const { mapa } = P, base = mapa.bases[bando], s = base.x < 0 ? 1 : -1, giro = (s * Math.PI) / 2, ids = [];
  // u: metros hacia el enemigo; v: hacia el costado
  const pon = (t, u, v) => { const i = P.crea(bando, t, base.x + s * u, base.z + v, giro); if (i >= 0) ids.push(i); };
  const cerrado = (u, v) => { const x = base.x + s * u, z = base.z + v, i = Math.floor((x + mapa.medio) / mapa.celda), j = Math.floor((z + mapa.medio) / mapa.celda); return i < 1 || j < 1 || i >= mapa.n - 1 || j >= mapa.n - 1 || mapa.paso[j * mapa.n + i] !== 0; };
  const costado = (k, n, sep, calle) => { const v = (k - (n - 1) / 2) * sep; return v + Math.sign(v) * calle; };

  const { tan = 0, exp = 0, fus = 0, at = 0 } = ejercito, f = porFila(tan), filas = tan ? Math.ceil(tan / f) : 0, frente = 16 + Math.min(14, filas * 3);
  for (let i = 0; i < tan; i++) { const fila = Math.floor(i / f), n = Math.min(f, tan - fila * f); pon('tan', frente - fila * 9.4, costado(i % f, n, 7.8, 2.4)); }

  const ala = (tan ? ((f - 1) / 2) * 7.8 + 2.4 : 0) + 8.4, porLado = Math.ceil(exp / 2), col = porLado > 6 ? 2 : 1;
  for (let i = 0; i < exp; i++) { const k = i >> 1, lado = i & 1 ? 1 : -1; pon('exp', frente + 2 - Math.floor(k / col) * 8.5, lado * (ala + (k % col) * 6.2)); }

  // secciones de hasta veinte, cada una en el primer lugar despejado
  const cabe = PELOTON.ancho * PELOTON.fondo, trozos = (t, n) => { const k = Math.ceil(n / cabe); return Array.from({ length: k }, (_, i) => [t, Math.floor(n / k) + (i < n % k ? 1 : 0)]); };
  const secciones = [...trozos('fus', fus), ...trozos('at', at)], lugares = [];
  for (let r = 0; r < 5; r++) for (const v of [-9.5, 9.5, -24, 24, -38.5, 38.5]) lugares.push([frente - filas * 9.4 - 2 - r * 12.5, v]);
  const libre = ([u, v]) => { for (let a = -1; a <= 1; a++) for (let c = 0; c <= 2; c++) if (cerrado(u - c * 4.5, v + a * 6)) return false; return true; };
  for (const [t, n] of secciones) {
    let k = lugares.findIndex(libre); if (k < 0) k = 0; const [u, v] = lugares.splice(k, 1)[0] ?? [-20, 0], an = Math.min(PELOTON.ancho, n);
    for (let i = 0; i < n; i++) { const fila = Math.floor(i / an), m = Math.min(an, n - fila * an); pon(t, u - fila * PELOTON.sep, v + ((i % an) - (m - 1) / 2) * PELOTON.sep); }
  }
  return ids;
}

/** Desde dónde mirar un ejército recién plantado: el medio de lo que ocupa y cuánto hay que alejarse para verlo. */
export function encuadre(P, ids) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of ids) { x0 = Math.min(x0, P.x[i] - 3); x1 = Math.max(x1, P.x[i] + 3); z0 = Math.min(z0, P.z[i] - 3); z1 = Math.max(z1, P.z[i] + 3); }
  if (!ids.length) return { x: 0, z: 0, dist: 95 };
  // el campo visible mide unos 0,95 × dist de ancho y 0,7 × dist de fondo; abajo lo tapa la barra
  const dist = Math.min(160, Math.max(58, Math.max((x1 - x0) / 0.72, (z1 - z0) / 0.56)));
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 + dist * 0.05, dist };
}
/** Por dónde empieza a mirar una partida con base: el Centro con sus tres campos a la vista, que es de lo que se trata el primer minuto. */
export function primera(P, bando = 0) {
  const b = P.mapa.bases[bando], C = P.mapa.campos.filter((c) => c.sitio === 'casa' + bando), n = C.length + 1, m = (k) => (b[k] + C.reduce((a, c) => a + c[k], 0)) / n; return { x: m('x') - 11, z: m('z') + 8, dist: 114 };   // corrido: abajo tapa el panel de lo elegido, y a la izquierda la guía del principio
}
