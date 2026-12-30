// Comprobaciones sueltas de los tres campos: boyas a tiro de tierra, camino corto a tiro de barco, anchos, y el Delta con puentes.
import { arma, R, E1, FORMAS } from './mapas.mjs';
const { Nav, LEJOS } = await import(R + '/src/nucleo/nav.js'); const { Partida } = await import(R + '/src/nucleo/partida.js');
const hyp = Math.hypot, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PZ = [-108, 4, 114]; FORMAS.delta = { cauce: (z) => 82 + 10 * Math.sin(z * .014), agua: (x, z) => { const u = Math.abs(x), a = FORMAS.delta.cauce(z), m = 20 + 10 * sm(200, 315, Math.abs(z)); return Math.abs(u - a) < m && !PZ.some((p) => Math.abs(z - p) < 6); }, cerro: () => false, vetaNorte: 26, boyas: [[-82, 60], [82, 60]], ruta: [] };
const boya = { estrecho: [145, -75], canales: [136, 0], delta: [88, 60] };
for (const nom of ['estrecho', 'canales', 'delta']) {
  const S = arma(nom, { mojado: 2 }), n = S.n, P = new Partida({ mapa: S, semilla: 1, modo: 'base' }); P.arranca(); const cx = (k) => -315 + (k % n + .5) * 3, cz = (k) => -315 + (((k / n) | 0) + .5) * 3, [bx, bz] = boya[nom];
  let ori = 1e9, can = 1e9, pc = null, ag = 0; for (let k = 0; k < n * n; k++) { ag += S.agua[k]; if (!S.agua[k] && S.paso[k] < 2) ori = Math.min(ori, hyp(cx(k) - bx, cz(k) - bz)); }
  for (let x = 90; x < 300; x += 3) for (let z = -110; z < 200; z += 3) if (!P.cabe(1, 'nido', x, z)) { const d = hyp(x - bx, z - bz); if (d < can) { can = d; pc = [x, z]; } }
  // el camino corto: cada punto del camino real, a cuánto de donde anda un barco
  const cam = E1.caminos[0].filter((p) => Math.abs(p.x) < 235); const hondo = []; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let si = true; for (let u = -1; u <= 1 && si; u++) for (let v = -1; v <= 1; v++) if (!S.agua[(j + u) * n + i + v]) { si = false; break; } if (si) hondo.push(j * n + i); }
  const dm = cam.map((p) => { let m = 1e9; for (const k of hondo) m = Math.min(m, hyp(cx(k) - p.x, cz(k) - p.z)); return m; }); const a = (r) => Math.round(100 * dm.filter((d) => d <= r).length / dm.length);
  console.log(`${nom}: agua ${(100 * ag / n / n).toFixed(1)} % · boya (${bx}, ${bz}): a ${Math.round(ori)} m de la orilla; la defensa de la base que más se le arrima queda a ${Math.round(can)} m, en ${pc} · camino real a tiro de Lancha (30) ${a(30)} %, Fragata (38) ${a(38)} %, Cañonera (54) ${a(54)} %`);
  const N = new Nav(S), f = N.toma(N.pide(1, N.celdaDe(240, 0))); while (!f.listo) N.avanza(1e6); const D = (x, z) => { const v = f.D[N.celdaDe(x, z)]; return v === LEJOS ? '--' : Math.round(v * .6); };
  console.log('   por tierra desde el Centro 1: al otro Centro', D(-228, 9), S.pueblos.map((p) => `${p.n} ${D(p.x + 12, p.z + 9)}`).join(' · '), '| zonas', N.tam[1].filter((v) => v > 60).join(' '));
  const mb = (x, z) => { let m = 1e9; for (const k of hondo) m = Math.min(m, hyp(cx(k) - x, cz(k) - z)); return Math.round(m); }; console.log('   barco a Centro', mb(240, 0), S.pueblos.map((p) => p.n + ' ' + mb(p.x, p.z)).join(' '), 'fierros de casa', mb(236, -33), 'trigal de casa', mb(234, 34));
}
