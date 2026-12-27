/** Saca capturas del banco. Uso: NODE_PATH=$(npm root -g) node captura.cjs [carpeta de salida] [escena…] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const sale = process.argv[2] || '/tmp/efectos', pide = process.argv.slice(3), rts = path.resolve(__dirname, '../..');
const ESCENAS = {
  duelos60: async (e, c) => { await e(`B.duelos();B.mira(-3,0,62);B.corre(.1,{pelea:false});B.tiro(0,1);B.tiro(2,3);B.tiro(4,5);B.tiro(6,7);`); for (const t of [0.05, 0.09, 0.14, 0.3, 0.4]) { await e(`B.corre(${t},{pelea:false})`); await c(); } },
  cerca: async (e, c) => { await e(`B.duelos();B.mira(24,0,45);B.corre(.1,{pelea:false});B.tiro(4,5);B.tiro(6,7);`); for (const t of [0.04, 0.08, 0.16, 0.3]) { await e(`B.corre(${t},{pelea:false})`); await c(); } },
  explota: async (e, c) => { await e(`B.duelos();B.mira(24,8,70);B.corre(.1,{pelea:false});B.mata(7);B.mata(4)`); for (const t of [0.05, 0.12, 0.3, 0.5, 1.2, 4]) { await e(`B.corre(${t},{pelea:false})`); await c(); } },
  marcha: async (e, c) => { await e(`B.marcha();B.mira(-5,5,75);B.corre(9)`); await c(); },
  batalla60: async (e, c) => { await e(`B.batalla(60);B.mira(0,0,65);B.corre(12)`); await c(); await e('B.corre(.3)'); await c(); },
  batalla200: async (e, c) => { await e(`B.batalla(200,150);B.mira(0,0,115);B.corre(11,{dano:.4})`); await c(); await e('B.corre(3,{dano:.6})'); await c(); await e('B.mira(20,0,60);B.corre(.05)'); await c(); },
  basura: async (e) => { console.log('  basura', JSON.stringify(await e('B.basura()'))); },
  todos: async (e, c) => { await e(`B.todos(200);B.mira(0,0,115,Math.PI);B.corre(4,{dano:0})`); await c(); console.log('  a 115 m', JSON.stringify(await e('B.cuenta()'))); await e('B.mira(10,0,62,2.6);B.corre(.6,{dano:0})'); await c(); await e('B.corre(.1,{dano:0})'); await c(); },
};
// el terreno de verdad, si ya está escrito
const SUELO = { name: 'suelo', setup(b) { b.onResolve({ filter: /^suelo$/ }, () => ({ path: 'suelo', namespace: 'suelo' })); b.onLoad({ filter: /.*/, namespace: 'suelo' }, () => ({ resolveDir: __dirname, contents: fs.existsSync(path.join(rts, 'src/vista/terreno.js')) && !process.env.PASTO ? "import { Terreno } from '../../src/vista/terreno.js'; export const suelo = (m, mapa) => new Terreno(m, mapa);" : "export { pasto as suelo } from './falso.js';" })); } };
(async () => {
  fs.mkdirSync(sale, { recursive: true });
  await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(__dirname, 'banco.js')], bundle: true, format: 'iife', outfile: path.join(sale, 'banco.js'), logLevel: 'warning', plugins: [SUELO] });
  fs.writeFileSync(path.join(sale, 'banco.html'), '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:1440px;height:810px;display:block}</style><canvas width=1440 height=810></canvas><script src=banco.js></script>');
  const b = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log('[falla]', e.stack));
  try {
    await p.goto('file://' + path.join(sale, 'banco.html')); await p.waitForFunction('window.listo', null, { timeout: 60000 });
    for (const q of pide.length ? pide : Object.keys(ESCENAS)) { let n = 0; await ESCENAS[q]((s) => p.evaluate(s), async () => { await p.screenshot({ path: path.join(sale, `${q}_${n++}.png`) }); }); console.log(q, JSON.stringify(await p.evaluate('B.cuenta()'))); }
  } finally { await b.close(); }
})();
