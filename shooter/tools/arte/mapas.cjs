// Fotos de los mapas para el menú y la pantalla de carga, sacadas del juego.
//   node tools/arte/mapas.cjs salida estrecho:0.6,paso:1.2 W H     (mapa:fase del vuelo; varias fases con +: puerto:0.2+0.9)
//   Las capitales van como cap_EFE. CIELO=atardecer para otro cielo. Necesita dist/ armado y playwright. Después: tools/arte/achicar.py
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.DIST || path.join(__dirname, '../../dist'), [, , out, lista = 'estrecho:0.6', W = 1280, H = 720] = process.argv;
(async () => {
  const srv = http.createServer((r, s) => { const q = r.url.split('?')[0], p = path.join(root, q === '/' ? 'index.html' : q); fs.readFile(p, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(p)] ?? 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 600)));
  for (const x of lista.split(',')) {
    const [m, f] = x.split(':');
    await p.goto(`http://localhost:${srv.address().port}/?auto=1&manual=1&prewarm=0&q=${process.env.Q || 'high'}&map=${m}${m.startsWith('cap_') ? `&bandos=${m === 'cap_EFE' ? 'ASC' : 'EFE'},${m === 'cap_LAX' ? 'FCU' : m.slice(4)}` : ''}`);
    await p.waitForFunction('window.__READY__===true||window.__ERROR__', null, { timeout: 200000 });
    await p.evaluate((ci) => {
      const e = __ENGINE__, w = e.ctx.get('war'), h = e.ctx.get('hud'), R = e.ctx.get('render'), real = R.render.bind(R); h.noDrs = true; h.screen = null; w.paused = true;
      if (ci) { const M = w.world, o = M.load.bind(M); M.load = (id, pl) => o(id, pl, M.constructor.cieloPara(ci, id)); w.start({ map: M.map.id, team: 'EFE', rival: 'ASC', spectate: true, size: 6 }); }
      const vuelo = w.flyover.bind(w); w.flyover = () => {};
      window.foto = (fo) => { let t = 0; for (let i = 0; i < 9; i++) { w._fo = fo; w._foy = null; if (w.cap) w.cap.vx = w.cap.vy = null; vuelo(0); w._toT = fo * 10; for (const F of [w.factory, w.vfactory]) F.ojo.copy(e.camera.position); R.render = i > 4 ? real : () => {}; e._clk = (e._clk ?? performance.now()) + 200; e.step(e._clk); t++; } return document.getElementById('game').toDataURL('image/png'); };
    }, process.env.CIELO);
    for (const k of f.split('+')) { const u = await p.evaluate((k) => foto(k), +k); fs.writeFileSync(`${out}/${m}_${k}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(m, k); }
  }
  await b.close(); srv.close();
})();
