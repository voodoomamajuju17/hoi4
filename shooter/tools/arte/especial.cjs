/**
 * Hoja de un arma especial y su dron, sin abrir el juego:
 *   NODE_PATH=$(npm root -g) node tools/arte/especial.cjs <FAC> <salida.png> [carpeta de modelos] [nivel 0 a 2]
 * Arriba: el arma de los cuatro lados (rojo la boca, azul y verde las muñecas). Al medio: en la mano, apuntando, colgada de un soldado y las piezas
 * sueltas. Abajo: el dron de cerca, de frente, desde abajo y a la distancia. Usa src/especiales/formas/<FAC>.js.
 */
const { chromium } = require('playwright'), { build } = require(__dirname + '/../../node_modules/esbuild'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
(async () => {
  const [, , T, out, dir = R + '/public/modelos', nivel = '0'] = process.argv;
  const b0 = await build({ entryPoints: [__dirname + '/especial.page.js'], bundle: true, format: 'esm', write: false, alias: { forma: R + `/src/especiales/formas/${T}.js` }, logLevel: 'error' }), js = b0.outputFiles[0].contents;
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(`<body style="margin:0"><script>window.T='${T}'</script><script type=module src=/b.js></script>`); } if (u === '/b.js') { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end(js); } const f = path.join(dir, path.basename(u)); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200); fs.createReadStream(f).pipe(s); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 1800, height: 1200 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text().slice(0, 600)));
    await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction('window.hoja', null, { timeout: 60000 }); console.log(await p.evaluate(([n, l]) => hoja(n, l), [T + '_especial', +nivel])); await p.screenshot({ path: out });
  } finally { await b.close(); srv.close(); }
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
