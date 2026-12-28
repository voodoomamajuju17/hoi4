/** Prueba con las piezas de verdad. Uso: NODE_PATH=$(npm root -g) node real.cjs [carpeta de salida] [columna | base | batalla] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const sale = process.argv[2] || '/tmp/efectos', rts = path.resolve(__dirname, '../..');
(async () => {
  fs.mkdirSync(sale, { recursive: true });
  await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(__dirname, 'real.js')], bundle: true, format: 'iife', outfile: path.join(sale, 'real.js'), logLevel: 'warning' });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 810 } }); let mal = 0;
  // sin servidor: los pedidos se contestan desde el disco
  await p.route('http://banco/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:1440px;height:810px;display:block}</style><canvas></canvas><script src=/real.js></script>' }); r.fulfill({ path: u === '/real.js' ? path.join(sale, 'real.js') : path.join(rts, path.normalize(u)) }); });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|favicon/i.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 700)); }); p.on('pageerror', (e) => { mal++; console.log('[falla]', e.stack); });
  const e = (s) => p.evaluate(s); let n = 0; const saca = async (q) => { await p.screenshot({ path: path.join(sale, `real_${q}.png`) }); n++; };
  try {
    await p.goto('http://banco/'); await p.waitForFunction('window.listo', null, { timeout: 60000 }); console.log('familias de sonido', await e('B.trae()')); await p.mouse.click(700, 400);
    const pide = process.argv[3];
    if (!pide || pide === 'base') {
      console.log('la base', JSON.stringify(await e('B.base(330)'))); await e('B.ve(6, 6, 100, .6); B.corre(3)'); await saca('base0'); await e('B.ve(8, 24, 55, .6); B.corre(1)'); await saca('base1'); await e('B.ve(0, 0, 150, .6); B.corre(.5)'); await saca('base2'); console.log(JSON.stringify(await e('B.cuenta()')));
      console.log('asaltan', await e('B.asalto()')); await e('B.ve(34, 0, 90, .6); B.corre(5)'); await saca('asalto0'); await e('B.corre(8)'); await saca('asalto1'); const m = await e('B.cuenta()'); console.log(JSON.stringify(m)); if (m.dibujosTotal > 150 || m.triangulos > 1.3e6) { mal++; console.log('NO: se pasa de dibujos o de triángulos'); } if (pide) return;
    }
    await e('B.columna();B.mira(0,-12,75);B.corre(7)'); await saca('columna'); if (pide !== 'batalla') return;
    console.log('60 por bando', await e('B.batalla(60)')); await e('B.mira(0,0,110);B.corre(6)'); await saca('a110'); await e('B.mira(0,0,62);B.corre(1.2)'); await saca('b62'); await e('B.corre(2)'); await saca('c62'); await e('B.corre(5);B.mira(0,0,85);B.corre(.1)'); await saca('d85'); console.log(JSON.stringify(await e('B.cuenta()')));
    console.log('en vivo', JSON.stringify(await e('B.vivo(4)')));
    console.log('200 por bando', await e('B.batalla(200,0,0,48,170)')); await e('B.mira(0,0,120);B.corre(8)'); await saca('e120'); await e('B.mira(10,0,60);B.corre(.6)'); await saca('f60'); await e('B.corre(9)'); await saca('g60'); await e('B.mira(0,0,120);B.corre(.1)'); await saca('h120'); console.log(JSON.stringify(await e('B.cuenta()')));
    console.log('en vivo', JSON.stringify(await e('B.vivo(4)')));
  } finally { await b.close(); }
  process.exit(mal ? 1 : 0);
})();
