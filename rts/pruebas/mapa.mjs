/** Pruebas del mapa: contrato, repetición por semilla, tiempo y que se pueda cruzar por cada paso con vehículos. */
import { estepa } from '../src/nucleo/mapa.js';

let mal = 0, bien = 0;
const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } };
const firma = (m) => { let h = 2166136261; const s = (v) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; }; m.paso.forEach(s); for (const a of [...m.arboles, ...m.rocas, ...m.casas, ...m.trigo]) { s(a.x); s(a.z); s(a.giro); } for (let i = 0; i < 400; i++) s(m.alto((i * 37) % 600 - 300, (i * 91) % 600 - 300)); return h; };

/** Hasta dónde se llega desde (x, z) por celdas que cumplan `vale`. */
function llega(m, vale, x, z) {
  const n = m.n, C = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + m.medio) / m.celda))), v = new Uint8Array(n * n), q = [C(z) * n + C(x)]; if (!vale(q[0])) return { v, en: () => false }; v[q[0]] = 1;
  for (let c = 0; c < q.length; c++) { const k = q[c], i = k % n; for (const o of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < n * n && !v[o] && vale(o)) { v[o] = 1; q.push(o); } }
  return { v, en: (a, b) => v[C(b) * n + C(a)] === 1 };
}

const firmas = new Set(); let peor = 0;     // tiempo de procesador: no depende de qué más esté corriendo
for (const semilla of [1, 2, 3, 7, 42, 1234]) {
  const t = process.cpuUsage(), m = estepa(semilla), u = process.cpuUsage(t), ms = (u.user + u.system) / 1000, S = `semilla ${semilla}: `; peor = Math.max(peor, ms);
  const n = m.n, [a, b] = m.bases, x = (k) => -m.medio + ((k % n) + 0.5) * m.celda, z = (k) => -m.medio + (Math.floor(k / n) + 0.5) * m.celda;
  ve(S + 'grilla del tamaño justo', m.paso.length === n * n && n * m.celda === m.medio * 2); ve(S + 'sólo 0, 1 y 2', m.paso.every((v) => v <= 2));
  ve(S + 'alturas sanas', [...m.paso.keys()].every((k) => Number.isFinite(m.alto(x(k), z(k))) && Math.abs(m.alto(x(k), z(k))) < 60)); ve(S + 'vale afuera del campo', Number.isFinite(m.alto(5000, -5000)));
  const f = firma(m); ve(S + 'repite igual', f === firma(estepa(semilla))); firmas.add(f);

  const auto = llega(m, (k) => m.paso[k] === 0, a.x, a.z), pie = llega(m, (k) => m.paso[k] <= 1, a.x, a.z);
  ve(S + 'nada aislado para vehículos', m.paso.every((v, k) => v !== 0 || auto.v[k])); ve(S + 'nada aislado a pie', m.paso.every((v, k) => v > 1 || pie.v[k]));
  ve(S + 'casi todo se puede pisar', m.paso.filter((v) => v === 0).length / (n * n) > 0.8);

  // bases: parejas y libres, con lugar para 200 por lado
  for (const q of m.bases) { let y0 = 1e9, y1 = -1e9, libre = 0, hay = 0; for (let k = 0; k < n * n; k++) if (Math.hypot(x(k) - q.x, z(k) - q.z) < 40) { hay++; libre += m.paso[k] === 0; const y = m.alto(x(k), z(k)); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } ve(S + 'base pareja y libre', y1 - y0 < 1.5 && libre / hay > 0.98, { desnivel: +(y1 - y0).toFixed(2), libre: +(libre / hay).toFixed(3) }); }
  // el campo del medio, despejado
  let libre = 0, hay = 0; for (let k = 0; k < n * n; k++) if (Math.abs(x(k)) < 100 && Math.abs(z(k)) < 30) { hay++; libre += m.paso[k] === 0; } ve(S + 'campo del medio abierto', libre / hay > 0.93, +(libre / hay).toFixed(3));

  // cada paso, solo, une las dos bases con 9 m de ancho libre (una columna de tanques)
  const ancho = (k) => { const i = k % n, j = Math.floor(k / n); if (i < 1 || j < 1 || i > n - 2 || j > n - 2) return false; for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) if (m.paso[k + c * n + d] !== 0) return false; return true; };
  for (const p of m.pasos) ve(S + `se cruza por ${p.nombre}`, llega(m, (k) => (Math.abs(x(k) - p.x) > 24 || Math.abs(z(k) - p.z) < 24) && ancho(k), a.x, a.z).en(b.x, b.z));
  // y entre un paso y otro el arroyo y el terraplén sí obligan a elegir
  for (const [z0, z1] of [[-190, -150], [155, 195]]) ve(S + `cerrado a vehículos entre z ${z0} y ${z1}`, !llega(m, (k) => m.paso[k] === 0 && z(k) > z0 && z(k) < z1, -60, (z0 + z1) / 2).en(60, (z0 + z1) / 2));
  // en espejo: ningún bando con más campo que el otro
  let iz = 0, de = 0; for (let k = 0; k < n * n; k++) if (m.paso[k] === 0) x(k) < 0 ? iz++ : de++; ve(S + 'parejo para los dos', Math.abs(iz - de) / (iz + de) < 0.02, [iz, de]);
}
ve('cada semilla da otro campo', firmas.size === 6); ve('se arma en menos de un segundo', peor < 1000, Math.round(peor));
console.log(`mapa: ${bien} bien, ${mal} mal; el más lento, ${Math.round(peor)} ms`); process.exitCode = mal ? 1 : 0;
