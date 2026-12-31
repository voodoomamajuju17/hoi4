/** node pruebas/clic.cjs [carpeta armada] [distancias...] [--cruce=NRE-ZAL] — el clic justo sobre lo dibujado, ¿lo agarra? Cada unidad y cada edificio, propio y enemigo, con la cámara a varias distancias. Necesita dist/ y Playwright (NODE_PATH=$(npm root -g)). Sin distancias prueba a 45, 85 y 140 m, y sin placa de video tarda unos minutos: conviene correr una por vez, a la par. */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const CRUCE = process.argv.find((a) => a.startsWith('--cruce='))?.slice(8).split('-'), LEJOS = process.argv.slice(2).map(Number).filter((n) => n > 0), DIST = path.resolve(process.argv.slice(2).find((a) => !(+a > 0) && !a.startsWith('--')) ?? path.join(__dirname, '../dist')), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const UNI = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'obr', 'bes', 'aer'];
(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(DIST, path.normalize(u === '/' ? '/index.html' : u)); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); }); }); await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const nav = await chromium.launch(); let mal = 0; const vale = (si, q) => { console.log(`${si ? '  bien ' : '  MAL  '} ${q}`); if (!si) mal++; };
  try {
    const p = await (await nav.newContext({ viewport: { width: 1366, height: 768 } })).newPage(), roto = []; p.setDefaultTimeout(180000); await p.addInitScript(() => { try { localStorage.setItem('mag2100.rts.calidad', 'baja'); } catch {} }); p.on('pageerror', (e) => roto.push(e.message));
    if (CRUCE) await p.addInitScript((c) => { try { ['bando', 'rival'].forEach((k, i) => localStorage.setItem('mag2100.rts.' + k, c[i])); } catch {} }, CRUCE);
    await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); await p.evaluate(() => arenero.lista); await p.click('[data-v=inicio] [data-op=juego] [data-v=base]'); await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto);
    // sin computadora y con todo quieto y en pausa: una fila propia y otra enemiga, separadas para que ninguna tape a la otra
    console.log('  ' + (await p.evaluate(() => arenero.j.P.bandos.map((b) => b.fac).join(' contra '))));
    const G = await p.evaluate((UNI) => {
      arenero.motor.escalaAuto = false; arenero.motor.escala = 0.25; arenero.motor._sucio = true; const P = arenero.j.P, B = arenero.mapa.bases[0], L = []; P.ias.length = 0;
      for (const b of [0, 1]) UNI.forEach((k, n) => { const i = P.crea(b, k, B.x + 60 + (n % 4) * 17, B.z - 30 + b * 44 + (n >> 2) * 19, 0.6); P.hp[i] = P.hpMax[i] = 1e6; P.cd[i] = 1e6; L.push({ id: i, k, b }); });
      P._listas(); for (const b of [0, 1]) P.orden(b, { q: 'guardia', ids: L.filter((u) => u.b === b).map((u) => u.id) }); arenero.corre(0.5); return L;
    }, UNI);
    if (!(await p.evaluate(() => arenero.hud.factor === 0))) await p.keyboard.press('p');
    const E = await p.evaluate(() => { const P = arenero.j.P; return [...P.edis[0], ...P.edis[1]].map((id) => ({ id, k: 'centro', b: P.bando[id], ed: 1 })); });
    const cuenta = new Map(); let n = 0;
    for (const dist of LEJOS.length ? LEJOS : [45, 85, 140]) for (const u of [...G, ...E]) for (const [ox, oz] of [[0, 0], [0.13 * dist, -0.08 * dist]]) {
      const c = await p.evaluate(([u, dist, ox, oz]) => { const a = arenero, P = a.j.P; a.camara.va(P.x[u.id] + ox, P.z[u.id] + oz, { ya: true, dist }); a.corre(0.05); const y = u.ed ? a.mapa.alto(P.x[u.id], P.z[u.id]) + 4 : a.j.unidades.altura(u.id) + 1, s = a.camara.pantalla(P.x[u.id], y, P.z[u.id]); a.j.seleccion.pon([]); a.j.seleccion.mira = -1; return [s.x, s.y, document.elementFromPoint(s.x, s.y)?.tagName]; }, [u, dist, ox, oz]);
      if (c[2] !== 'CANVAS' || c[0] < 30 || c[0] > 1336 || c[1] < 30 || c[1] > 738) continue;   // tapado por el tablero, o en el borde, donde la cámara se corre sola
      await p.mouse.move(c[0], c[1]); await p.mouse.click(c[0], c[1]); await p.waitForTimeout(330);   // que dos clics seguidos no sean uno doble
      const si = await p.evaluate((id) => { const s = arenero.j.seleccion; return s.ids.has(id) || s.mira === id || s.edif === id; }, u.id), k = `${u.k} ${u.b ? 'enemigo' : 'propio'}`, x = cuenta.get(k) ?? { bien: 0, de: 0, mal: [] }; x.de++; n++; if (si) x.bien++; else x.mal.push(dist); cuenta.set(k, x);
    }
    for (const [k, x] of cuenta) vale(x.bien === x.de && x.de >= 1, `${k}: ${x.bien} de ${x.de}${x.mal.length ? `, falla con la cámara a ${[...new Set(x.mal)].join(', ')} m` : ''}`);
    vale(cuenta.size === UNI.length * 2 + 2, `se probaron los ${UNI.length} tipos y el Centro, de los dos lados (${n} clics)`); vale(!roto.length, `la página no se quejó${roto.length ? ': ' + roto[0] : ''}`);
  } finally { await nav.close(); s.close(); }
  console.log(mal ? `clic: ${mal} mal` : 'clic: todo bien'); process.exitCode = mal ? 1 : 0;
})();
