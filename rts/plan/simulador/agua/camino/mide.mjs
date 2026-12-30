import { arma, R } from './mapas.mjs';
const { Nav, LEJOS } = await import(R + '/src/nucleo/nav.js'); const { Partida } = await import(R + '/src/nucleo/partida.js');
const campo = (N, c, x, z) => { const f = N.toma(N.pide(c, N.celdaDe(x, z))); while (!f.listo) N.avanza(1e6); return f; };
const D = (N, f, x, z) => { const v = f.D[N.celdaDe(x, z)]; return v === LEJOS ? '--' : Math.round(v * .6); };
for (const nom of ['estrecho', 'canales']) {
  const S = arma(nom, { mojado: 2 }), W = arma(nom, { mojado: 0 }), n = S.n; let a = 0, t = 0; for (let k = 0; k < n * n; k++) { a += S.agua[k]; t += S.paso[k] === 0; }
  console.log(`== ${nom}: agua ${(100 * a / n / n).toFixed(1)} % del campo, suelo libre ${(100 * t / n / n).toFixed(1)} %`);
  // red de agua: agua corrida `m` celdas de la orilla
  for (const m of [1, 2]) { const p = new Uint8Array(n * n).fill(2); for (let j = m; j < n - m; j++) for (let i = m; i < n - m; i++) { let si = true; for (let u = -m; u <= m && si; u++) for (let v = -m; v <= m; v++) if (!S.agua[(j + u) * n + i + v]) { si = false; break; } if (si) p[j * n + i] = 0; } S['hondo' + m] = p; }
  const NA = new Nav({ ...S, paso: S.hondo1, campos: [], pueblos: [], bases: [] }), NT = new Nav(S), NW = new Nav(W);
  console.log('zonas de tierra (vehículos)', NT.tam[1].filter((v) => v > 60).join(' '), '| de agua corrida 1 celda', NA.tam[1].filter((v) => v > 20).join(' '), '| mojada', NW.tam[1].filter((v) => v > 60).join(' '));
  const B = S.bases, P = S.pueblos; const fT = campo(NT, 1, B[1].x, B[1].z), fW = campo(NW, 1, B[1].x, B[1].z);
  console.log('del Centro 1 a: ', [['Centro 0', B[0].x, B[0].z], ...P.map((p) => [p.n, p.x, p.z])].map(([q, x, z]) => `${q}: tierra ${D(NT, fT, x + 12, z + 9)} / derecho por agua ${D(NW, fW, x + 12, z + 9)}`).join(' · '));
  // lo más cerca que llega un barco de cada cosa
  const cerca = (x, z) => { let m = 1e9; for (let k = 0; k < n * n; k++) if (S.hondo1[k] === 0) m = Math.min(m, Math.hypot(-315 + (k % n + .5) * 3 - x, -315 + (((k / n) | 0) + .5) * 3 - z)); return Math.round(m); };
  console.log('barco más cerca de: Centro', cerca(240, 0), P.map((p) => p.n + ' ' + cerca(p.x, p.z)).join(' '), '| campos', S.campos.filter((c) => c.x > 0).map((c) => c.sitio + ':' + c.k + ' ' + cerca(c.x, c.z)).join(', '));
  // dónde entra el Astillero: 12 m de lado, todo en tierra, un costado contra agua
  const PP = new Partida({ mapa: S, semilla: 1, modo: 'base' }); PP.arranca(); let lug = 0; const ej = []; const C = 3; for (let x = 150; x < 312; x += 3) for (let z = -90; z < 200; z += 3) { if (PP.cabe(1, 'cuartel', x, z)) continue; let toca = 0; for (let q = -6; q < 6; q += 3) for (const [dx, dz] of [[q + 1.5, -7.5], [q + 1.5, 7.5], [-7.5, q + 1.5], [7.5, q + 1.5]]) { const i = Math.floor((x + dx + 315) / 3), j = Math.floor((z + dz + 315) / 3); if (S.agua[j * n + i]) toca++; } if (toca >= 4) { lug++; if (lug % 6 === 1) ej.push([x, z]); } }
  console.log('lugares para el Astillero al empezar:', lug, JSON.stringify(ej));
  const fr = (r) => { let k = 0, tot = 0; for (let q = 1; q < S.ruta.length; q++) tot += Math.hypot(S.ruta[q][0] - S.ruta[q - 1][0], S.ruta[q][1] - S.ruta[q - 1][1]); return tot; }; console.log('largo de la ruta del carguero', Math.round(fr()));
  // ancho del cruce: de la orilla de casa a cada isla
  for (const p of P) { let m = 1e9, q = null; for (let k = 0; k < n * n; k++) if (S.paso[k] === 0) { const x = -315 + (k % n + .5) * 3, z = -315 + (((k / n) | 0) + .5) * 3; if (NT.zona[1][k] === NT.zona[1][NT.celdaDe(B[1].x, B[1].z + 12)]) { const d = Math.hypot(x - p.x, z - p.z); if (d < m) { m = d; q = [x, z]; } } } console.log('  ', p.n, 'desde la orilla propia más cercana', Math.round(m), JSON.stringify(q)); }
}
// dibujo en letras
for (const nom of ['estrecho', 'canales']) { const S = arma(nom, { mojado: 2 }), n = S.n; console.log(nom); for (let j = 2; j < n; j += 7) { let l = ''; for (let i = 1; i < n; i += 3) { const x = -315 + (i + .5) * 3, z = -315 + (j + .5) * 3; let ch = S.agua[j * n + i] ? '~' : S.paso[j * n + i] === 2 ? '^' : '.'; for (const c of S.campos) if (Math.hypot(c.x - x, c.z - z) < 9) ch = c.k; for (const p of S.pueblos) if (Math.hypot(p.x - x, p.z - z) < 10) ch = 'P'; for (const b of S.bases) if (Math.hypot(b.x - x, b.z - z) < 11) ch = 'C'; for (const b of S.boyas) if (Math.hypot(b[0] - x, b[1] - z) < 9) ch = 'o'; l += ch; } console.log(l); } }
