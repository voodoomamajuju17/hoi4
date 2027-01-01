/**
 * Para mirar una unidad recién convertida, y para pegar los retratos en la tira de su facción.
 *   NODE_PATH=$(npm root -g) node tools/modelos/retrato.cjs HSN bes[,obr] [--en carpeta] [--a salida.png] [--tira [carpeta]] [--suyas]
 * Por unidad sale una fila: el retrato, de atrás, desde arriba, y como se ve jugando a 110 m sobre trigo y sobre pasto (en una pantalla de 768 de alto; a los de a pie, además, agrandados tres veces).
 * `--en`: la carpeta de convertir.mjs --en; si no, public/unidades. `--tira`: además pega los retratos de todos los tipos pedidos, transparentes y de 184×138, cada uno en su lugar de public/img/<XXX>.webp (o de la copia que haya en esa carpeta).
 * `--suyas`: las que sólo tiene esa facción (`propio.unidades`): pega los retratos de los tipos pedidos, en ese orden, en una tira nueva, public/img/<XXX>_u.webp.
 * Los de a pie van de la cintura para arriba, que enteros son un palito en un botón de 48 puntos. Lo que da igual a lo que estaba no se toca.
 */
const { chromium } = require('playwright'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const arg = process.argv.slice(2), op = (n, d) => { const i = arg.indexOf('--' + n); return i < 0 ? d : arg[i + 1]; }, [fac, tipos] = arg, en = op('en'), sale = path.resolve(op('a', 'retrato.png')), rts = path.resolve(__dirname, '../..'), LUGAR = { fus: 0, at: 1, tan: 2, exp: 3, nav: 4, art: 6, bes: 8 };
const MEDIO = { giro: 0.45, alza: 0.18, medio: [0.95, 1.957] }, tira = arg.includes('--tira') && (op('tira') && !op('tira').startsWith('--') ? path.resolve(op('tira')) : path.join(rts, 'public/img')); if (tira) for (const t of tipos.split(',')) if (LUGAR[t] === undefined) throw new Error(t + ' no tiene lugar en la tira');
const PEGAR = `import sys, json, io
import numpy as np
from PIL import Image
sale, tira, lugares, *F = sys.argv[1:]
I = [Image.open(f).convert('RGBA') for f in F]; n = 7; filas = len(I) // n
o = Image.new('RGBA', (1290, 290 * filas), (52, 58, 44, 255))
for f in range(filas):
    x = 0
    for k, i in enumerate(I[f * n:f * n + n]):
        if i.width == 100: i = i.resize((i.width * 3, i.height * 3), Image.NEAREST)
        o.alpha_composite(i, ([0, 368, 660, 910, 1210, 910, 1210][k], f * 290 + [7, 7, 7, 0, 0, 145, 145][k]))
o.convert('RGB').save(sale)
if tira != '-':
    # cada retrato se compara ya comprimido con el que estaba, a un cuarto de tamaño para que no cuente el ruido de comprimir: si da lo mismo su lugar no se toca, y si dan todos lo mismo no se escribe el archivo.
    # Un .webp se guarda entero, así que a los lugares que no cambian volver a guardar algo les cuesta: se sube la calidad mientras se note y el archivo entre
    V = Image.open(tira).convert('RGBA'); L = json.loads(lugares); N = lambda i, k=1: np.asarray(Image.alpha_composite(Image.new('RGBA', i.size, (30, 42, 23, 255)), i).convert('RGB').reduce(k)).astype(float)
    def webp(i, q): b = io.BytesIO(); i.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
    def pega(T):
        i = V.copy()
        for t in T: k = list(L).index(t); x = L[t] * 184; i.paste((0, 0, 0, 0), (x, 0, x + 184, 138)); i.paste(I[k * n].resize((184, 138), Image.LANCZOS), (x, 0))
        return i
    def dif(b, k): return np.abs(N(Image.open(io.BytesIO(b)).convert('RGBA'), k) - N(V, k)).mean((0, 2)).reshape(-1, 184 // k).mean(1)
    d = dif(webp(pega(L), 88), 4); otros = [t for t in L if d[L[t]] > 1.5]; print('como estaban:', ', '.join(t for t in L if t not in otros) or 'ninguno')
    if otros:
        ajeno = [k for k in range(V.width // 184) if k not in [L[t] for t in otros]]; i = pega(otros); b = None
        for q in (88, 92, 95):
            c = webp(i, q)
            if b and len(c) > 95e3: break
            b = c; e = dif(b, 1)[ajeno].max() if ajeno else 0; de = q
            if e < 0.6: break
        open(tira, 'wb').write(b); print('nuevos:', ', '.join(otros), '(calidad %d, %d KB; lo que no cambia se corre %.1f de 255)' % (de, len(b) // 1024, e))
`;
const SUYAS = `import sys
from PIL import Image
sale, *F = sys.argv[1:]; o = Image.new('RGBA', (184 * len(F), 138))
for k, f in enumerate(F): o.paste(Image.open(f).convert('RGBA').resize((184, 138), Image.LANCZOS), (184 * k, 0))
o.save(sale, 'WEBP', quality=88, method=6)
`;
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'retrato-')); await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(__dirname, 'retrato.js')], bundle: true, format: 'iife', outfile: path.join(tmp, 'r.js'), logLevel: 'warning', nodePaths: [path.join(rts, 'node_modules')] });
  const b = await chromium.launch(), p = await b.newPage(), F = []; p.on('pageerror', (e) => console.log('[falla]', e.stack.slice(0, 600)));
  await p.route('http://banco/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><body><script src=/r.js></script>' }); const f = [u === '/r.js' ? path.join(tmp, 'r.js') : null, en && path.resolve(en, path.basename(u)), path.join(rts, 'public', path.normalize(u))].find((q) => q && fs.existsSync(q)); return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  try {
    await p.goto('http://banco/'); await p.waitForFunction('window.listo', null, { timeout: 60000 });
    for (const t of tipos.split(',')) {
      console.log(`${fac}_${t}`, JSON.stringify(await p.evaluate(([f, t]) => pone(f, t), [fac, t]))); const juega = { giro: 0.8, alza: 0.95, dist: 110 }, trigo = 0xb98f3c, pasto = 0x4f5a2c, PIE = ['fus', 'at', 'con'].includes(t), G = PIE || t === 'obr' ? [100, 48] : [300, 145];   // a los de a pie, que son de 22 puntos, se los agranda tres veces
      for (const [w, h, o] of [[368, 276, PIE ? MEDIO : {}], [292, 276, { giro: 3.6, alza: 0.45 }], [250, 276, { giro: 0, alza: 1.5 }], [...G, { ...juega, piso: trigo }], [80, 145, { ...juega, piso: trigo }], [...G, { ...juega, piso: pasto }], [80, 145, { ...juega, piso: pasto }]]) { const f = path.join(tmp, F.length + '.png'); fs.writeFileSync(f, Buffer.from((await p.evaluate(([w, h, o]) => saca(w, h, o), [w, h, o])).split(',')[1], 'base64')); F.push(f); }
    }
  } finally { await b.close(); }
  process.stdout.write(execFileSync('python3', ['-c', PEGAR, sale, tira ? path.join(tira, fac + '.webp') : '-', JSON.stringify(Object.fromEntries(tipos.split(',').map((t) => [t, LUGAR[t]]))), ...F])); if (arg.includes('--suyas')) { const f = path.join(rts, 'public/img', fac + '_u.webp'); execFileSync('python3', ['-c', SUYAS, f, ...F.filter((_, k) => k % 7 === 0)]); console.log(f); } fs.rmSync(tmp, { recursive: true }); console.log(sale);
})().catch((e) => { console.error(e); process.exit(1); });
