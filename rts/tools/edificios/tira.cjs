/**
 * Las fotos de los edificios que van en los botones: public/img/XXX_e.webp, una tira por facción con sus diez, sacadas del modelo del juego y con su sombreador.
 *   NODE_PATH=$(npm root -g) node tools/edificios/tira.cjs [FCU,EFE] [--en carpeta] [--a carpeta] [--mira hoja.png]
 * Sin facciones, las diez. Las mismas medidas que los retratos de la tropa (184×138 cada una, en fila y en el orden de TIPOS), la misma cámara y la misma luz para todas (tira.js), menos los que su archivo pida mirar distinto (FOTO). Hay que
 * volver a sacarla cada vez que se convierte un edificio. La que sale igual a la que estaba no se toca.
 * La que tiene edificios que sólo salen con sus reglas (`propio.modelos`) lleva otra tira más, XXX_p.webp, con ésos en ese orden. El que pisa a uno de siempre se mira con FOTO.xxx_p, así la foto de siempre queda como está.
 * `--en`: edificios recién convertidos en otra carpeta (convertir.mjs --en), que tapan a los de public/. `--a`: deja las tiras ahí y no en public/img.
 * `--mira`: además, una hoja con todas sobre el color del botón, al tamaño de la tira, al de una computadora (46 puntos) y al de un teléfono (33).
 */
const { chromium } = require('playwright'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const arg = process.argv.slice(2), op = (n, d) => { const i = arg.indexOf('--' + n); return i < 0 ? d : arg[i + 1]; }, rts = path.resolve(__dirname, '../..'), en = op('en'), sale = path.resolve(op('a', path.join(rts, 'public/img'))), mira = op('mira');
/**
 * De 368×276 a la tira. Un punto más de luz y de color, porque sobre el botón oscuro se pierde lo pardo, y un filo claro alrededor, finito, para que se despegue la silueta. Igual para todas.
 * Si la tira que estaba ya es ésta, se deja como está.
 */
const PEGAR = `import sys, os, io
from PIL import Image, ImageFilter
import numpy as np
W, H = 184, 138; sale, *F = sys.argv[1:]
def pule(f):
    a = np.asarray(Image.open(f).convert('RGBA').resize((W, H), Image.LANCZOS)).astype(float) / 255; c = a[..., :3] ** 0.8; g = (c @ np.array([.2126, .7152, .0722]))[..., None]
    o = Image.fromarray((np.concatenate([np.clip(g + (c - g) * 1.12, 0, 1), a[..., 3:]], 2) * 255).round().astype('uint8'), 'RGBA')
    h = Image.new('RGBA', o.size, (233, 241, 224, 0)); h.putalpha(o.getchannel('A').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.7)).point(lambda v: int(v * .6))); h.alpha_composite(o); return h
t = Image.new('RGBA', (W * len(F), H))
for k, f in enumerate(F): t.paste(pule(f), (k * W, 0))
m = io.BytesIO(); t.save(m, 'WEBP', quality=86, method=6); de = lambda f: np.asarray(Image.open(f).convert('RGBA')).astype(float)
igual = os.path.exists(sale) and Image.open(sale).size == t.size and np.abs(de(sale) - de(m)).mean() < .4
if not igual: open(sale, 'wb').write(m.getvalue())
print('igual a la que estaba' if igual else 'nueva', f'{os.path.getsize(sale) / 1024:.0f} KB')
`;
const HOJA = `import sys
from PIL import Image
o = Image.new('RGBA', (1880, 182 * len(sys.argv[2:])), (30, 42, 23, 255))
for y, f in enumerate(sys.argv[2:]):
    t = Image.open(f).convert('RGBA')
    for k in range(10):
        i = t.crop((k * 184, 0, k * 184 + 184, 138)); o.alpha_composite(i, (k * 188, y * 182)); o.alpha_composite(i.resize((46, 35), Image.LANCZOS), (k * 188 + 24, y * 182 + 142)); o.alpha_composite(i.resize((33, 25), Image.LANCZOS), (k * 188 + 100, y * 182 + 147))
o.convert('RGB').save(sys.argv[1])
`;
(async () => {
  const { LISTA, FACCIONES } = await import(path.join(rts, 'src/facciones/index.js')), { TIPOS, UNIDADES } = await import(path.join(rts, 'src/nucleo/datos.js')), { PLANOS } = await import(path.join(rts, 'src/vista/modelosedi.js')), FACS = arg[0] && !arg[0].startsWith('--') ? arg[0].split(',') : LISTA, SON = TIPOS.slice(UNIDADES).filter((k) => PLANOS.includes(k));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tira-')); await require(path.join(rts, 'node_modules/esbuild')).build({ entryPoints: [path.join(__dirname, 'tira.js')], bundle: true, format: 'iife', outfile: path.join(tmp, 't.js'), logLevel: 'warning' }); fs.mkdirSync(sale, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('[falla]', e.stack.slice(0, 600)));
  await p.route('http://banco/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><body><script src=/t.js></script>' }); const f = [u === '/t.js' ? path.join(tmp, 't.js') : null, en && path.resolve(en, path.basename(u)), path.join(rts, 'public', path.normalize(u))].find((q) => q && fs.existsSync(q)); return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  try {
    await p.goto('http://banco/'); await p.waitForFunction('window.listo', null, { timeout: 60000 });
    for (const f of FACS) { const { FOTO } = await import(path.join(__dirname, `${f.toLowerCase()}.mjs`));
      const falta = await p.evaluate((f) => trae(f), f), F = []; if (falta.length) { console.log(`${f}: no tiene edificios propios (${falta.join(', ')}): se queda sin tira y van los dibujos`); continue; }
      for (const k of SON) { const u = await p.evaluate(([f, k, o]) => { pone(f, k); return saca(368, 276, o); }, [f, k, FOTO?.[k]]); F.push(path.join(tmp, `${f}_${k}.png`)); fs.writeFileSync(F.at(-1), Buffer.from(u.split(',')[1], 'base64')); }
      console.log(f + ':', execFileSync('python3', ['-c', PEGAR, path.join(sale, f + '_e.webp'), ...F], { encoding: 'utf8' }).trim());
      const suyos = FACCIONES[f].propio?.modelos ?? [], G = []; if (!suyos.length) continue; await p.evaluate((f) => trae(f, true), f);
      for (const k of suyos) { const u = await p.evaluate(([f, k, o]) => { pone(f, k, o); return saca(368, 276, o); }, [f, k, FOTO?.[`${k}_p`] ?? FOTO?.[k]]); G.push(path.join(tmp, `${f}_${k}.png`)); fs.writeFileSync(G.at(-1), Buffer.from(u.split(',')[1], 'base64')); }
      console.log(f + ', lo propio:', execFileSync('python3', ['-c', PEGAR, path.join(sale, f + '_p.webp'), ...G], { encoding: 'utf8' }).trim());
    }
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  if (mira) { execFileSync('python3', ['-c', HOJA, path.resolve(mira), ...FACS.map((f) => path.join(sale, f + '_e.webp')).filter((f) => fs.existsSync(f))]); console.log(path.resolve(mira)); }
})().catch((e) => { console.error(e); process.exit(1); });
