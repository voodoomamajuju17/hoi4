/** Arma el banco y saca fotos: NODE_PATH=$(npm root -g) node tools/modelos/capturas.cjs <carpeta> [guion.cjs] — el guion exporta async (page, foto) => {} */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
const AQUI = __dirname, RTS = path.resolve(AQUI, '../..'), DEST = path.resolve(process.argv[2] ?? '/tmp/banco'), GUION = process.argv[3] ?? path.join(AQUI, 'guion.cjs');
(async () => {
  fs.mkdirSync(DEST, { recursive: true });
  await require(path.join(RTS, 'node_modules/esbuild')).build({ entryPoints: [path.join(AQUI, 'banco.js')], bundle: true, format: 'esm', outfile: path.join(DEST, 'banco.js'), nodePaths: [path.join(RTS, 'node_modules')], logLevel: 'warning' });
  const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/' ? path.join(AQUI, 'banco.html') : u.startsWith('/unidades/') ? path.join(RTS, 'public', u) : path.join(DEST, u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] ?? 'text/plain' }); r.end(d); }); });
  await new Promise((k) => s.listen(0, '127.0.0.1', k));
  const nav = await chromium.launch(); let mal = 0;
  try {
    const page = await nav.newPage({ viewport: { width: 1600, height: 900 } });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) console.log('  [' + m.type() + ']', m.text().slice(0, 1500)); }); page.on('pageerror', (e) => { mal++; console.log('  [pageerror]', e.stack ?? e.message); });
    await page.goto(`http://127.0.0.1:${s.address().port}/?mudo`); await page.waitForFunction(() => window.banco);
    const foto = async (n, clip) => { await page.screenshot({ path: path.join(DEST, n + '.png'), clip }); };
    await require(path.resolve(GUION))(page, foto);
  } finally { await nav.close(); s.close(); }
  process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
