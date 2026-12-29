/**
 * La base de mentira (base.js), en capturas. Sin argumentos corre lo justo para saber que nada se rompe y que los dibujos entran en el límite.
 * Uso: NODE_PATH=$(npm root -g) node base.cjs [carpeta de salida] [escena…]
 * La escena `peso` (sólo en Linux) dice qué parte del cuadro se lleva el suelo, en milisegundos de procesador del proceso gráfico: sin placa de video es lo que hay para comparar un antes y un después en la misma máquina.
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process');
const sale = process.argv[2] || '/tmp/efectos', pide = process.argv.slice(3), rts = path.resolve(__dirname, '../..'), LIMITE = { dibujos: 150, triangulos: 1.3e6 };
/** Procesador que lleva gastado el proceso gráfico de ESTE navegador, en ms. */
let grafico = 0; const gasto = () => {
  if (!grafico) { const T = cp.execSync('ps -eo pid,ppid,args').toString().split('\n').map((l) => l.trim().split(/\s+/)), mio = new Set([String(process.pid)]); for (let k = 0; k < 5; k++) for (const m of T) if (mio.has(m[1])) mio.add(m[0]); grafico = T.find((m) => mio.has(m[0]) && m.includes('--type=gpu-process'))[0]; }
  const a = fs.readFileSync(`/proc/${grafico}/stat`, 'utf8').split(') ')[1].split(' '); return (+a[11] + +a[12]) * 10;
};
const ESCENAS = {
  peso: async (e) => {
    const mitad = (L) => L.sort((a, b) => a - b)[L.length >> 1]; await e('B.base(); B.corre(1)');
    for (const c of ['baja', 'media', 'alta']) for (const d of [140, 60]) { await e(`B.calidad('${c}'); B.mira(0, 0, ${d}); B.corre(.1); B.dibuja(2)`); const T = [], S = []; for (let k = 0; k < 5; k++) for (const [L, v] of [[T, true], [S, false]]) { await e(`B.dibuja(1, ${v})`); const a = gasto(); await e(`B.dibuja(2, ${v})`); L.push((gasto() - a) / 2); } await e('B.dibuja(1)'); const t = mitad(T), s = t - mitad(S); console.log(`  ${c} a ${d} m: ${t} ms el cuadro, ${s} el suelo (${Math.round((s / t) * 100)} %)`); }
    await e("B.calidad('media')");
  },
  obreros: async (e, c) => { await e('B.base(); B.mira(12, -4, 62); B.corre(6)'); await c(); await e('B.mira(18, -6, 38); B.corre(.3)'); await c(); await e('B.mira(8, -20, 95); B.corre(.2)'); await c(); },
  /** Un campo lejos de su Centro: la fila que va y la que vuelve, a la distancia de siempre. */
  fila: async (e, c) => { await e(`B.base(); { const p = B.P(), o = B.o; ['c', 'h', 'l'].forEach((k, j) => { const f = p.campo(k, B.X + 46, B.Z - 14 + j * 15, 4, 900, 10, ['trigal', 'fierros', 'veta'][j]); for (let i = 0; i < 10; i++) p.junta(0, f, o.centro, i, 10); }); B.siembra(); } B.mira(26, 0, 95, 0); B.corre(9)`); await c(); await e('B.mira(26, 0, 140, 0); B.corre(.3)'); await c(); },
  marcas: async (e, c) => {
    await e('B.base(); B.mira(0, 6, 85); B.sel.edificio = B.o.cuartel; B.marcas().campo(B.o.c); B.P().hp[B.o.nido] *= .5; B.sobre = B.o.nido; B.corre(2)'); await c();
    await e('B.sel.edificio = B.o.canon; B.marcas().campo(B.o.h); B.sobre = B.o.obra; B.P().gente[B.o.centro] = 4; B.mira(20, 0, 95); B.corre(.1)'); await c();
    await e(`B.sel.edificio = -1; B.sobre = -1; B.marcas().campo(-1); B.marcas().ubica({ tipo: 'nido', x: B.X + 45, z: B.Z + 9, no: '' }); B.P().toma[B.o.pueblo] = .6; B.P().tomaDe[B.o.pueblo] = 0; B.mira(40, -8, 130); B.marcas().orden('ayudar', 0, 0, B.o.obra); B.marcas().orden('juntar', B.X + 26, B.Z + 2); B.marcas().orden('reunion', B.X + 30, B.Z - 14); B.corre(.12)`); await c();
  },
  crece: async (e, c) => {
    await e(`B.base(); B.mira(4, -4, 80); B.corre(1); B.P().eventos.push({ q: 'etapa', bando: 0, et: 2 })`); for (const t of [0.4, 0.8, 1]) { await e(`B.corre(${t})`); await c(); }
    await e(`B.mira(14, -4, 70); B.corre(2); B.P().obra[B.o.obra] = 1; B.P().eventos.push({ q: 'levantado', id: B.o.obra, tipo: 'vivienda', bando: 0, x: B.X + 18, z: B.Z - 15 }, { q: 'cimientos', id: B.o.nido, tipo: 'cuartel', bando: 0, x: B.X + 12, z: B.Z + 15 })`); for (const t of [0.25, 0.4]) { await e(`B.corre(${t})`); await c(); }
    await e(`B.mira(60, -24, 70); B.corre(.1); B.P().bando[B.o.pueblo] = 0; B.P().eventos.push({ q: 'pueblo', id: B.o.pueblo, antes: 2, bando: 0, x: B.X + 60, z: B.Z - 24 })`); for (const t of [0.35, 0.9]) { await e(`B.corre(${t})`); await c(); }
  },
  tiros: async (e, c) => {
    await e(`B.base(); const p = B.P(); B.g = [['tan', 6], ['fus', 12], ['at', 18], ['exp', 24], ['bes', 36], ['nav', 46]].map(([k, x]) => p.crea(1, k, B.X + x - 6, B.Z + 52, Math.PI)); B.g.push(p.crea(1, 'art', B.X + 4, B.Z + 72, Math.PI)); B.mira(18, 34, 78, 2.6); B.corre(.5)`);
    await e('for (const i of B.g) B.P().tira(i, B.o.nido); B.P().tira(B.o.nido, B.g[1]); B.P().tira(B.o.canon, B.g[4]); B.P().tira(B.o.centro, B.g[0])'); for (const t of [0.05, 0.15, 0.25, 0.4, 0.8, 0.7]) { await e(`B.corre(${t}, 1 / 60)`); await c(); }
  },
  caen: async (e, c) => { await e('B.base(); B.mira(-2, 4, 95); B.corre(.5); B.P().mata(B.o.deposito); B.P().mata(B.o.fabrica); B.P().mata(B.o.nido)'); for (const t of [0.12, 0.4, 0.5, 1, 3]) { await e(`B.corre(${t})`); await c(); } },
  /** Edificios golpeados: con menos de la mitad humean; con menos de un cuarto, además, arden. Y uno ajeno, mirado y con el cursor encima. */
  heridos: async (e, c) => { await e(`B.base(); { const p = B.P(), o = B.o; p.hp[o.fabrica] *= .4; p.hp[o.cuartel] *= .2; p.hp[o.centro] *= .22; o.ajeno = p.crea(1, 'canon', B.X - 2, B.Z + 48); p.hp[o.ajeno] *= .6; B.sel.mira = o.ajeno; B.sel.edificio = o.centro; } B.mira(-8, 14, 100); B.corre(4)`); await c(); },
  /** Una nave que cae, y una bestia. */
  nave: async (e, c) => { await e(`B.base(); B.a = B.P().crea(1, 'nav', B.X + 6, B.Z + 44, 2); B.b = B.P().crea(1, 'bes', B.X + 30, B.Z + 52, 3); B.mira(16, 44, 75); B.corre(.5); B.P().mata(B.a)`); for (const t of [0.15, 0.6, 0.6, 0.4]) { await e(`B.corre(${t})`); await c(); } await e('B.P().mata(B.b)'); for (const t of [0.2, 0.8]) { await e(`B.corre(${t})`); await c(); } },
  centro: async (e, c) => { await e('B.base(); B.mira(4, 4, 110); B.corre(.5); B.P().mata(B.o.centro)'); for (const t of [0.5, 0.65, 0.2, 0.4, 1, 2, 3]) { await e(`B.corre(${t})`); await c(); } },
  /** Todas las facciones, de a dos: los ocho tipos (las que no tienen obrero ni bestia usan el reemplazo). */
  desfile: async (e, c) => { const { LISTA } = await import('../../src/facciones/index.js'); for (let i = 0; i < LISTA.length; i += 2) { const f = LISTA.slice(i, i + 2); await e(`B.trae(${JSON.stringify(f)}).then(() => { B.desfile(${JSON.stringify(f)}); B.mira(0, 4, 66, 0); B.corre(1.2); })`); await c(); } },
  ataque: async (e, c) => {
    await e(`B.base(); { const p = B.P(); 'tan tan tan fus fus fus fus fus fus at at at exp exp bes art art nav nav tan'.split(' ').forEach((k, i) => { const a = p.crea(1, k, B.X - 30 + (i % 10) * 8, B.Z + 74 + (i > 9 ? 14 : 0), Math.PI); p.vz[a] = B.Z + 46 + (i > 9 ? 12 : 0); }); 'tan fus fus fus at at exp'.split(' ').forEach((k, i) => p.crea(0, k, B.X - 10 + i * 6, B.Z + 36, 0)); p.pelea = true; p.dano = 1; } B.mira(8, 30, 100, .5); B.corre(9)`); await c(); await e('B.corre(6)'); await c();
  },
};
(async () => {
  fs.mkdirSync(sale, { recursive: true }); let mal = 0;
  await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(__dirname, 'base.js')], bundle: true, format: 'iife', outfile: path.join(sale, 'base.js'), logLevel: 'warning' });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  await p.route('http://banco/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:1440px;height:810px;display:block}</style><canvas></canvas><script src=/base.js></script>' }); const f = u === '/base.js' ? path.join(sale, 'base.js') : path.join(rts, path.normalize(u)); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|favicon|404/i.test(m.text())) { mal++; console.log('[' + m.type() + ']', m.text().slice(0, 700)); } }); p.on('pageerror', (e) => { mal++; console.log('[falla]', e.stack.slice(0, 600)); });
  try {
    await p.goto('http://banco/'); await p.waitForFunction('window.listo', null, { timeout: 60000 }); console.log('modelos', await p.evaluate('B.trae()'));
    for (const q of pide.length ? pide : ['obreros', 'marcas', 'ataque']) { let n = 0; const t = Date.now(); await ESCENAS[q]((x) => p.evaluate(x), async () => { await p.screenshot({ path: path.join(sale, `${q}_${n++}.png`) }); }); const m = await p.evaluate('B.cuenta()'), ok = m.dibujos <= LIMITE.dibujos && m.triangulos <= LIMITE.triangulos; if (!ok) mal++; console.log(ok ? 'bien' : 'MAL ', q, ((Date.now() - t) / 1000).toFixed(0) + ' s', JSON.stringify(m)); }
    { const q = await p.evaluate('B.suelo()'), C = Object.entries(q.clases), ok = C.length > 1 && C.every(([k, [n, s]]) => n > 0 && s > 0 && n <= (k === 'LEJOS' ? 4 : 2) && s <= 9) && q.ultimo; if (!ok) mal++; console.log(ok ? 'bien' : 'MAL ', 'suelo: lecturas por punto (propias, y las de sombra sumando las tres calidades)', JSON.stringify(q)); }
  } finally { await b.close(); }
  process.exit(mal ? 1 : 0);
})();
