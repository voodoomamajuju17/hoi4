/**
 * Foto de una base entera, con el dibujo del juego y a la distancia de jugar: los diez edificios arriba y la tropa adelante. Para mirarse, y para comparar varias juntas.
 *   NODE_PATH=$(npm root -g) node tools/edificios/foto.cjs FCU,EFE [--a salida.png] [--en carpeta] [--dist 105] [--mira x,z] [--giro 2.62]
 * Con varias facciones sale una sola imagen, una debajo de la otra. `--en`: edificios y unidades recién convertidos en otra carpeta (convertir.mjs --en), que tapan a los de public/.
 * `--giro`: hacia dónde mira la cámara, en radianes: 2,62 es como arranca el juego; 3,14, de frente; 0,5, de atrás.
 * `--mira`: a dónde apunta, en metros desde el medio; el Centro está en -12,-15, la Fábrica en -36,-15, la Pista en 13,-15, el Cuartel en 34,-15 y adelante, de izquierda a derecha, Arsenal, Huerta, Depósito, Vivienda, Nido y Cañón (z 10).
 */
const { chromium } = require('playwright'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const arg = process.argv.slice(2), op = (n, d) => { const i = arg.indexOf('--' + n); return i < 0 ? d : arg[i + 1]; }, FACS = arg[0].split(','), en = op('en'), sale = path.resolve(op('a', 'foto.png')), dist = +op('dist', 105), [mx, mz] = op('mira', '-1,3').split(',').map(Number), giro = +op('giro', 2.62), rts = path.resolve(__dirname, '../..'), W = 1200, H = 675;
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'foto-')); await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(rts, 'pruebas/efectos/base.js')], bundle: true, format: 'iife', outfile: path.join(tmp, 'base.js'), logLevel: 'warning' });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), fotos = [];
  await p.route('http://banco/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{width:${W}px;height:${H}px;display:block}</style><canvas></canvas><script src=/base.js></script>` }); const f = [u === '/base.js' ? path.join(tmp, 'base.js') : null, en && /\/(edificios|unidades)\//.test(u) ? path.resolve(en, path.basename(u)) : null, path.join(rts, path.normalize(u))].find((q) => q && fs.existsSync(q)); return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  p.on('pageerror', (e) => console.log('[falla]', e.stack.slice(0, 600)));
  try {
    await p.goto('http://banco/'); await p.waitForFunction('window.listo', null, { timeout: 90000 });
    for (const f of FACS) { const falta = await p.evaluate(`B.trae(['${f}']).then(() => { B.muestrario('${f}'); B.mira(${mx}, ${mz}, ${dist}, ${giro}); B.corre(1.5); return B.prestados(); })`); fotos.push(path.join(tmp, f + '.png')); await p.screenshot({ path: fotos.at(-1) }); console.log(f + ':', JSON.stringify(await p.evaluate('B.cuenta()')), falta.length ? 'prestado: ' + falta.join(', ') : 'todo propio'); }
  } finally { await b.close(); }
  if (fotos.length === 1) fs.copyFileSync(fotos[0], sale); else execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nI=[Image.open(f).convert("RGB") for f in sys.argv[2:]]\no=Image.new("RGB",(I[0].width,sum(i.height for i in I)))\ny=0\nfor i in I: o.paste(i,(0,y)); y+=i.height\no.save(sys.argv[1])', sale, ...fotos]);
  fs.rmSync(tmp, { recursive: true }); console.log(sale);
})().catch((e) => { console.error(e); process.exit(1); });
