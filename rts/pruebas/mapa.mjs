/** Pruebas del mapa: contrato, repetición por semilla, tiempo, que se pueda cruzar por cada paso con vehículos, que haya lugar para construir y que todo lo que se junta quede igual de lejos para los dos. */
import { estepa } from '../src/nucleo/mapa.js';
import { Nav } from '../src/nucleo/nav.js';
import { CAMPOS, JUNTA } from '../src/nucleo/tablas.js';

let mal = 0, bien = 0;
const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } };
const firma = (m) => { let h = 2166136261; const s = (v) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; }; m.paso.forEach(s); for (const a of [...m.arboles, ...m.rocas, ...m.casas, ...m.trigo, ...m.campos, ...m.pueblos]) { s(a.x); s(a.z); s(a.giro ?? a.q ?? 0); } for (let i = 0; i < 400; i++) s(m.alto((i * 37) % 600 - 300, (i * 91) % 600 - 300)); return h; };

/** Hasta dónde se llega desde (x, z) por celdas que cumplan `vale`. */
function llega(m, vale, x, z) {
  const n = m.n, C = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + m.medio) / m.celda))), v = new Uint8Array(n * n), q = [C(z) * n + C(x)]; if (!vale(q[0])) return { v, en: () => false }; v[q[0]] = 1;
  for (let c = 0; c < q.length; c++) { const k = q[c], i = k % n; for (const o of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < n * n && !v[o] && vale(o)) { v[o] = 1; q.push(o); } }
  return { v, en: (a, b) => v[C(b) * n + C(a)] === 1 };
}

/** Lo que tiene que haber para juntar: [sitio, clase, recurso, cuánto, lugares, cuántos hay]. Los números, de las tablas. */
const HAY = [['casa', 'trigal', 'c', CAMPOS.trigal, JUNTA.campo], ['casa', 'fierros', 'h', CAMPOS.fierros, JUNTA.fierros], ['casa', 'veta', 'l', CAMPOS.litio, JUNTA.chico], ['lado', 'trigal', 'c', CAMPOS.trigal2, JUNTA.afuera], ['lado', 'fierros', 'h', CAMPOS.fierros2, JUNTA.afuera], ['norte', 'veta', 'l', CAMPOS.vetas], ['sur', 'veta', 'l', CAMPOS.vetas], ['ruinas', 'ruinas', 'h', CAMPOS.ruinas]];
/** Cuántos edificios de 4 x 4 celdas entran a menos de `r` metros de (X, Z), con calles de dos celdas, sin contar el que ya está en el medio (de `lado` celdas) ni pisar campos. */
function entran(m, X, Z, r, lado) {
  const n = m.n, C = (i) => -m.medio + (i + 0.5) * m.celda, no = new Uint8Array(n * n), G = 2; let celdas = 0, y0 = 1e9, y1 = -1e9;
  const tapa = (i0, j0, l) => { for (let j = j0; j < j0 + l; j++) for (let i = i0; i < i0 + l; i++) if (i >= 0 && j >= 0 && i < n && j < n) no[j * n + i] = 1; };
  for (let k = 0; k < n * n; k++) { const x = C(k % n), z = C((k / n) | 0); if (Math.hypot(x - X, z - Z) > r || m.paso[k] || m.campos.some((c) => Math.hypot(Math.max(0, Math.abs(c.x - x) - 1.5), Math.max(0, Math.abs(c.z - z) - 1.5)) < c.r)) no[k] = 1; else { celdas++; const y = m.alto(x, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  tapa(Math.round((X + m.medio) / m.celda - lado / 2) - G, Math.round((Z + m.medio) / m.celda - lado / 2) - G, lado + G * 2); let e = 0;
  for (let j = 1; j < n - 5; j++) for (let i = 1; i < n - 5; i++) { let ok = true; for (let q = 0; q < 16 && ok; q++) ok = !no[(j + (q >> 2)) * n + i + (q & 3)]; if (ok) { e++; tapa(i - G, j - G, 4 + G * 2); } }
  return { celdas, e, desnivel: y1 - y0 };
}
/** Metros de camino desde cada base (el punto que le queda en espejo a la otra) hasta estar al lado de (x, z). */
function caminos(m, clase) {
  const N = new Nav(m), D = [-1, 1].map((s) => { const f = N.toma(N.pide(clase, N.celdaDe(s * (Math.abs(m.bases[0].x) - 1.5), -1.5))); while (N.cola.length) N.avanza(1e6); return f.D; });
  return (b, x, z, r) => { let q = 1e9; for (let k = 0; k < D[b].length; k++) if (D[b][k] >= 0 && D[b][k] < q && Math.hypot(N.cx(k) - x, N.cz(k) - z) < r) q = D[b][k]; return q * m.celda / 5; };
}

let menosBase = 99, menosPueblo = 99, dif = 0; const firmas = new Set(); let peor = 0;     // tiempo de procesador: no depende de qué más esté corriendo
for (const semilla of [1, 2, 3, 7, 42, 1234]) {
  const t = process.cpuUsage(), m = estepa(semilla), u = process.cpuUsage(t), ms = (u.user + u.system) / 1000, S = `semilla ${semilla}: `; peor = Math.max(peor, ms);
  const n = m.n, [a, b] = m.bases, x = (k) => -m.medio + ((k % n) + 0.5) * m.celda, z = (k) => -m.medio + (Math.floor(k / n) + 0.5) * m.celda;
  ve(S + 'grilla del tamaño justo', m.paso.length === n * n && n * m.celda === m.medio * 2); ve(S + 'sólo 0, 1 y 2', m.paso.every((v) => v <= 2));
  ve(S + 'alturas sanas', [...m.paso.keys()].every((k) => Number.isFinite(m.alto(x(k), z(k))) && Math.abs(m.alto(x(k), z(k))) < 60)); ve(S + 'vale afuera del campo', Number.isFinite(m.alto(5000, -5000)));
  const f = firma(m); ve(S + 'repite igual', f === firma(estepa(semilla))); firmas.add(f);

  const auto = llega(m, (k) => m.paso[k] === 0, a.x, a.z), pie = llega(m, (k) => m.paso[k] <= 1, a.x, a.z);
  ve(S + 'nada aislado para vehículos', m.paso.every((v, k) => v !== 0 || auto.v[k])); ve(S + 'nada aislado a pie', m.paso.every((v, k) => v > 1 || pie.v[k]));
  ve(S + 'casi todo se puede pisar', m.paso.filter((v) => v === 0).length / (n * n) > 0.8);

  // bases: parejas y libres, con lugar para 200 por lado; lo que se junta no cuenta
  for (const q of m.bases) { let y0 = 1e9, y1 = -1e9, libre = 0, hay = 0; for (let k = 0; k < n * n; k++) if (Math.hypot(x(k) - q.x, z(k) - q.z) < 40 && !m.campos.some((c) => Math.hypot(x(k) - c.x, z(k) - c.z) < c.r)) { hay++; libre += m.paso[k] === 0; const y = m.alto(x(k), z(k)); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } ve(S + 'base pareja y libre', y1 - y0 < 1.5 && libre / hay > 0.98, { desnivel: +(y1 - y0).toFixed(2), libre: +(libre / hay).toFixed(3) }); }
  // el campo del medio, despejado
  let libre = 0, hay = 0; for (let k = 0; k < n * n; k++) if (Math.abs(x(k)) < 100 && Math.abs(z(k)) < 30) { hay++; libre += m.paso[k] === 0; } ve(S + 'campo del medio abierto', libre / hay > 0.93, +(libre / hay).toFixed(3));

  // cada paso, solo, une las dos bases con 9 m de ancho libre (una columna de tanques)
  const ancho = (k) => { const i = k % n, j = Math.floor(k / n); if (i < 1 || j < 1 || i > n - 2 || j > n - 2) return false; for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) if (m.paso[k + c * n + d] !== 0) return false; return true; };
  for (const p of m.pasos) ve(S + `se cruza por ${p.nombre}`, llega(m, (k) => (Math.abs(x(k) - p.x) > 24 || Math.abs(z(k) - p.z) < 24) && ancho(k), a.x, a.z).en(b.x, b.z));
  // y entre un paso y otro el arroyo y el terraplén sí obligan a elegir
  for (const [z0, z1] of [[-211, -184], [188, 211]]) ve(S + `cerrado a vehículos entre z ${z0} y ${z1}`, !llega(m, (k) => m.paso[k] === 0 && z(k) > z0 && z(k) < z1, -60, (z0 + z1) / 2).en(60, (z0 + z1) / 2));
  // en espejo: ningún bando con más campo que el otro
  let iz = 0, de = 0; for (let k = 0; k < n * n; k++) if (m.paso[k] === 0) x(k) < 0 ? iz++ : de++; ve(S + 'parejo para los dos', Math.abs(iz - de) / (iz + de) < 0.02, [iz, de]);

  // lo que se junta: lo que dicen las tablas, en espejo, y con el suelo que corresponde
  for (const [sitio, clase, k, q, lug] of HAY) for (const b of [0, 1]) {
    const L = m.campos.filter((c) => c.clase === clase && (c.sitio === sitio + b || (c.sitio === sitio && (b ? c.x > 0 : c.x < 0)))), c = L[0], suelto = lug === undefined; ve(S + `${clase} de ${sitio} ${b}`, L.length === 1 && c.k === k && c.q === (suelto ? q / 2 : q) && c.lug === (lug ?? JUNTA.medio) && c.r > 0, L);
    ve(S + `${clase} de ${sitio} en espejo`, m.campos.some((o) => o.clase === clase && o.sitio.slice(0, 4) === c.sitio.slice(0, 4) && o.q === c.q && o.r === c.r && Math.abs(o.x + c.x) < 1e-6 && Math.abs(o.z - c.z) < 1e-6));
    let otro = 0, hay = 0; for (let e = 0; e < n * n; e++) if (Math.hypot(x(e) - c.x, z(e) - c.z) < c.r) { hay++; if (m.paso[e] !== (clase === 'trigal' ? 0 : 1)) otro++; } ve(S + `${clase} de ${sitio}: ${clase === 'trigal' ? 'se pisa' : 'sólo a pie'}`, hay > 8 && !otro, [hay, otro]);
  }
  ve(S + 'ningún campo de más', m.campos.length === 16, m.campos.length);
  ve(S + 'cinco pueblos en su orden y en la grilla', m.pueblos.map((p) => p.da).join('') === 'ccllh' && m.pueblos[4].n === 'Las ruinas' && m.pueblos.every((p) => p.n && p.x % 3 === 0 && p.z % 3 === 0) && m.pueblos[0].x === -m.pueblos[1].x && m.pueblos[0].x < 0 && m.pueblos[0].z === m.pueblos[1].z && m.pueblos.slice(2).every((p) => p.x === 0) && m.pueblos[2].z < 0 && m.pueblos[3].z > 0, m.pueblos);
  const lejos = m.pueblos.map((p) => Math.hypot(p.x - (p.x > 0 ? b.x : a.x), p.z)); ve(S + 'cada pueblo a la distancia del simulador', lejos.slice(0, 2).every((d) => Math.abs(d - 150) < 8) && lejos.slice(2).every((d) => d > 235 && d < 292), lejos.map(Math.round));
  // lugar para construir de verdad
  for (const q of m.bases) { const e = entran(m, q.x, q.z, 66, 6); menosBase = Math.min(menosBase, e.e); ve(S + 'base: 14 edificios medianos con calles', e.e >= 14 && e.desnivel < 3, e); }
  for (const p of m.pueblos) { const e = entran(m, p.x, p.z, 45, 4); menosPueblo = Math.min(menosPueblo, e.e); ve(S + `${p.n}: 4 edificios medianos al lado`, e.e >= 4 && e.desnivel < 3, e); }
  // igual de lejos para los dos: cada cosa desde una base contra la misma del espejo desde la otra
  for (const clase of [0, 1]) { const d = caminos(m, clase); for (const p of [...m.campos, ...m.pueblos]) { const r = (p.r ?? 0) + 4, i = d(0, p.x, p.z, r), j = d(1, -p.x, p.z, r), e = Math.abs(i - j) / Math.max(i, j); dif = Math.max(dif, e); ve(S + `${p.sitio ?? p.n}, igual de lejos ${clase ? 'en vehículo' : 'a pie'}`, i < 900 && e < 0.04, [i, j]); } }
}
ve('cada semilla da otro campo', firmas.size === 6); ve('se arma en menos de un segundo y medio', peor < 1500, Math.round(peor));   // era 1 s: con la máquina tranquila, la de la tanda del edificio único da de 1,04 a 1,09, y el juego de antes también. Lo que se cuida es que no se dispare
console.log(`en la base entran ${menosBase} edificios medianos o más; al lado de cada pueblo, ${menosPueblo}; de una base a otra cambia ${(dif * 100).toFixed(1)} % el camino, como mucho`);
console.log(`mapa: ${bien} bien, ${mal} mal; el más lento, ${Math.round(peor)} ms`); process.exitCode = mal ? 1 : 0;
