// Retratos de cada facción para el menú y las pantallas de carga: un soldado del juego, recortado con transparencia.
//   node tools/arte/retratos.cjs salida EFE,ASC,...      (necesita dist/ armado y playwright)
// Deja dos fotos por facción, sobre negro y sobre blanco; tools/arte/recortar.py saca de la diferencia la transparencia.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.DIST || path.join(__dirname, '../../dist'), [, , out, lista = 'EFE', W = 900, H = 1300] = process.argv;
(async () => {
  const srv = http.createServer((r, s) => { const q = r.url.split('?')[0], p = path.join(root, q === '/' ? 'index.html' : q); fs.readFile(p, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(p)] ?? 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 600)));
  for (const t of lista.split(',')) {
    await p.goto(`http://localhost:${srv.address().port}/?auto=1&manual=1&prewarm=0&q=${process.env.Q || 'high'}&map=${process.env.MAPA || 'estrecho'}&bandos=${t},${t === 'ASC' ? 'EFE' : 'ASC'}`);
    await p.waitForFunction('window.__READY__===true||window.__ERROR__', null, { timeout: 200000 });
    console.log(t, await p.evaluate(async ([t, cls, ev]) => {
      const e = __ENGINE__, w = e.ctx.get('war'), h = e.ctx.get('hud'), cam = e.camera; h.noDrs = true; h.screen = null; w.flyover = () => {};
      document.querySelectorAll('body > *:not(#game)').forEach((x) => { x.style.visibility = 'hidden'; });
      w.start({ map: w.world.map.id, team: t, rival: t === 'ASC' ? 'EFE' : 'ASC', spectate: true, size: 6 }); w.paused = true;
      for (const s of w.soldiers) if (s.isBot) { s.view.mesh.visible = false; s.alive = false; } for (const v of w.vehicles) v.root.visible = false;
      const x = 0, z = 0, y0 = 120, s = w.soldiers.find((q) => q.team === t && q.isBot); s.cls = cls; s.view.setClass(cls); s.spawn(x, z, Math.PI + 0.5); s.alive = true; s.vel.set(0, 0, 0); s.pos.y = y0; s.view.mesh.visible = true;
      w.factory.ojo.set(x, y0 + 1.4, z + 3); for (let i = 0; i < 30; i++) { s.pos.y = y0; s.view.update(0.03, s); }
      w.world.root.visible = false; for (const o of w.group.children) if (o !== s.view.mesh && !o.isLight && !(o.children ?? []).includes(s.view.mesh)) o.visible = false;
      const F = h.constructor && w.modelos, C = (hex, k, px, py, pz) => { const L = new (e.ctx.scene.children.find((q) => q.isDirectionalLight)?.constructor ?? Object)(hex, k); L.position.set(px, py, pz); L.target.position.set(x, y0 + 1, z); e.ctx.scene.add(L, L.target); return L; };
      const R = e.ctx.get('render'); Object.assign(R.settings, { bloomStrength: 0.03, vignette: 0, adsVignette: 0, grain: 0, chromatic: 0, chromaticAberration: 0 }); window.EV = (v) => { R.exposure.setLimits(v, v); R.exposure.reset(); }; EV(ev); e.ctx.get('sky').setWeather({ fogDensity: 0 });
      C(0xfff0dc, 2.6, x - 3, y0 + 3.2, z + 4); C(window.__col ?? 0xffffff, 5, x + 3.4, y0 + 2.6, z - 3); C(0xbfd8ff, 2.4, x - 3.6, y0 + 2, z - 2.6);
      // telón
      const M = s.view.mesh, any = (() => { let r; M.traverse?.((q) => { if (!r && q.isMesh) r = q; }); return r; })(); const TH = h._thr = window.__THREE_PIEZAS__;
      h._armFondo(true); h._armF.material.map = null; h._armF.material.needsUpdate = true; h._armF.material.toneMapped = false; w.group.visible = true; w.world.root.visible = false;
      window.toma = (blanco) => { cam.position.set(x, y0 + 1.12, z + 4.6); cam.lookAt(x, y0 + 0.98, z); cam.fov = 26; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); h._armF.material.color.setScalar(blanco ? 1 : 0); h._armF.quaternion.copy(cam.quaternion); h._armF.position.set(0, 0, -9).applyQuaternion(cam.quaternion).add(cam.position); h._armF.scale.set(30, 30, 1); s.pos.y = y0; for (let i = 0; i < 5; i++) { e._clk = (e._clk ?? performance.now()) + 16; e.step(e._clk); } return document.getElementById('game').toDataURL('image/png'); };
      return [s.pos.y, M.visible, !!any];
    }, [t, process.env.CLASE || 'asalto', +(process.env.EV || 3.4)]));
    const guarda = async (n, k, v) => { const u = await p.evaluate(([k, v]) => { if (v) EV(v); return toma(k); }, [k, v]); fs.writeFileSync(`${out}/${t}_${n}.png`, Buffer.from(u.split(',')[1], 'base64')); };
    if (process.env.EVS) for (const v of process.env.EVS.split(',')) await guarda('ev' + v, 0, +v); else for (const k of [0, 1]) await guarda(k, k);
  }
  await b.close(); srv.close();
})();
