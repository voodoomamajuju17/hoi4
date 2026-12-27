/** Mide el sonido sin parlantes. Uso: NODE_PATH=$(npm root -g) node oido.cjs [carpeta de salida] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const sale = process.argv[2] || '/tmp/efectos', rts = path.resolve(__dirname, '../..');
(async () => {
  fs.mkdirSync(sale, { recursive: true });
  require(path.join(rts, 'node_modules/esbuild')).buildSync({ entryPoints: [path.join(__dirname, 'oido.js')], bundle: true, format: 'iife', outfile: path.join(sale, 'oido.js'), logLevel: 'warning' });
  fs.writeFileSync(path.join(sale, 'oido.html'), '<!doctype html><meta charset=utf-8><script src=oido.js></script>');
  const b = await chromium.launch(), p = await b.newPage(), graba = async (n) => fs.writeFileSync(path.join(sale, n + '.wav'), Buffer.from(await p.evaluate('S.wav()'), 'base64')); let mal = 0;
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); p.on('pageerror', (e) => { mal++; console.log('[falla]', e.stack); });
  try {
    await p.goto('file://' + path.join(sale, 'oido.html')); await p.waitForFunction('window.listo');
    console.log('fabricar', JSON.stringify(await p.evaluate('S.hornea()')));
    if (process.argv.includes('muestras')) console.log(JSON.stringify(await p.evaluate('S.muestras()'), null, 1));
    const G = await p.evaluate("S.golpes(['fusil_EFE','fusil_ASC','ametralla_EFE','ametralla_ASC','canon_EFE','canon_ASC','cohete','reviento','chapazo','terrazo','explota'])"), quiero = { fusil_EFE: 3, fusil_ASC: 3, ametralla_EFE: 2, ametralla_ASC: 2 };
    for (const q in G) { const bien = !quiero[q] || G[q].golpes === quiero[q]; if (!bien) mal++; console.log(bien ? '  ' : 'NO', q.padEnd(14), 'golpes', G[q].golpes, 'cae 20 dB en', G[q].cae20, 's', process.argv.includes('muestras') ? G[q].env : ''); }
    console.log('interfaz (pico dB)', JSON.stringify(await p.evaluate('S.uis()'))); await graba('interfaz');
    for (const t of ['fus', 'exp', 'at', 'tan', null]) for (const n of [1, 20, 200]) { const r = await p.evaluate(([n, t]) => S.armas(n, t), [n, t]); console.log((t ?? 'mezcla').padEnd(7), String(n).padStart(3), 'armas', JSON.stringify(r)); if (r.pico > -0.1 || r.recortes) { mal++; console.log('  SATURA'); } if (!t) await graba('batalla' + n); }
    for (const d of [40, 160]) console.log('mezcla  200 armas a', d, 'm', JSON.stringify(await p.evaluate((d) => S.armas(200, null, { dist: d }), d)));
    console.log('guion', JSON.stringify(await p.evaluate('S.guion()'))); await graba('guion');
  } finally { await b.close(); }
  process.exit(mal ? 1 : 0);
})();
