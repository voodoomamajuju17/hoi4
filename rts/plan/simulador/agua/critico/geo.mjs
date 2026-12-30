import { POR, celdas, arma, N, M, CEL, centro, R, E1 } from '../plan/mapas.mjs';
const { Nav } = await import(R + '/src/nucleo/nav.js'); const { Partida } = await import(R + '/src/nucleo/partida.js'); const { F, T } = await import(R + '/src/nucleo/datos.js');
const h = Math.hypot;
for (const nom of ['estrecho', 'canales']) {
  const W = POR[nom], { agua, nave } = celdas(W), S = arma(nom, 2), P = new Partida({ mapa: S, semilla: 1, modo: 'base' }); P.arranca();
  // lugares de casa del bando 1 (x=+240)
  const ast = [], nid = [], can = [], at = [];
  for (let j = 3; j < N - 7; j++) for (let i = N / 2; i < N - 7; i++) {
    const x = -M + (i + 2) * CEL, z = -M + (j + 2) * CEL; let t = true, toca = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (agua[(j + b) * N + i + a]) t = false;
    if (t) for (let q = 0; q < 4; q++) for (const [a, b] of [[q, -1], [q, 4], [-1, q], [4, q], [q, -2], [q, 5], [-2, q], [5, q], [q, -3], [q, 6], [-3, q], [6, q]]) if (nave[(j + b) * N + i + a]) toca++;
    if (t && toca >= 3 && !P.cabe(1, 'cuartel', x, z)) ast.push({ x, z });
    const y = { x: -M + (i + 1) * CEL, z: -M + (j + 1) * CEL }; if (z < 0 && z > -100) { if (!P.cabe(1, 'nido', y.x, y.z)) nid.push(y); }
    const c = { x: centro(i), z: centro(j) }; if (z < 0 && z > -100 && x > 150 && !agua[j * N + i] && S.paso[j * N + i] < 2) at.push(c);
  }
  const zmin = (L) => L.length ? Math.min(...L.map((p) => p.z)) : null;
  console.log(`== ${W.n}: astilleros ${ast.length} z min ${zmin(ast)}, nidos ${nid.length} z min ${zmin(nid)}, tierra a pie z min ${zmin(at)}`);
  for (const c of W.mares.filter((c) => c.x > 200)) {
    // desde qué celdas navegables una Escolta (32) le tira a un Pesquero parado en el campo (en cualquier punto del borde hacia el muelle o en el medio)
    let tot = 0, fAst = 0, fNid = 0, fCan = 0, fAt = 0, fTodo = 0, libreTodo = [];
    for (let k = 0; k < N * N; k++) if (nave[k]) { const x = centro(k % N), z = centro((k / N) | 0); if (h(x - c.x, z - c.z) > 32) continue; tot++;
      const d = (L) => Math.min(...L.map((p) => h(p.x - x, p.z - z))); const a = d(ast), n = d(nid), t = d(at); if (a > 40) fAst++; if (n > 35) fNid++; if (n > 47) fCan++; if (t > 38) fAt++; if (a > 40 && n > 47 && t > 38) { fTodo++; libreTodo.push([Math.round(x), Math.round(z)]); } }
    console.log(c.n, c.x, c.z, 'celdas desde donde una Escolta le pega al Pesquero en el medio:', tot, '| fuera del Astillero mejor puesto', fAst, '| del Nido', fNid, '| del Cañón', fCan, '| de un Antitanque en la orilla', fAt, '| de los cuatro a la vez', fTodo, libreTodo.slice(0, 4).join(' '));
    const m = ast.map((p) => h(p.x - c.x, p.z - c.z)); console.log('   del Astillero mejor puesto al medio del campo', Math.min(...m).toFixed(0), 'm');
  }
  // cuántos Astilleros entran a la vez en casa (uno por fila, con una celda libre)
  let n = 0, ult = -1e9; for (const p of [...ast].sort((a, b) => a.x - b.x)) if (p.x - ult >= 15) { n++; ult = p.x; } console.log('Astilleros que entran a la vez:', n, 'x', [...new Set(ast.map((p) => p.x))].length, 'z', [...new Set(ast.map((p) => p.z))].join());
  for (const [x, z] of nom === 'estrecho' ? [[270, -205], [-270, -205]] : [[60, -298], [-60, -298]]) { const k = Math.floor((z + M) / CEL) * N + Math.floor((x + M) / CEL); let r = 0; const D = []; for (let q = 0; q < N * N; q++) if (!nave[q]) D.push(h(centro(q % N) - x, centro((q / N) | 0) - z)); console.log('fondeadero', x, z, 'agua', agua[k], 'navegable', nave[k], 'a lo cerrado más cerca', Math.min(...D).toFixed(0), 'al borde', M - Math.max(Math.abs(x), Math.abs(z))); }
}
