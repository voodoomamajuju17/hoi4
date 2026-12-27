import { build } from 'esbuild';
import { cp, mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
/** Empaqueta el juego en dist/: index.html + game.js + style.css + modelos/ + arte/, sin dependencias externas. */
const root = new URL('..', import.meta.url).pathname;
await rm(root + 'dist', { recursive: true, force: true });
await mkdir(root + 'dist', { recursive: true });
await build({ entryPoints: [root + 'src/main.js'], outfile: root + 'dist/game.js', bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'eof', define: { 'import.meta.hot': 'undefined' }, logLevel: 'info' });
await build({ entryPoints: [root + 'src/hud/style.css'], outfile: root + 'dist/style.css', bundle: true, minify: true, loader: { '.woff2': 'dataurl' }, logLevel: 'info' });
let html = await readFile(root + 'index.html', 'utf8');
html = html.replace('/src/hud/style.css', 'style.css').replace('/src/main.js', 'game.js');
await writeFile(root + 'dist/index.html', html);
for (const d of ['modelos', 'arte']) await cp(root + 'public/' + d, root + 'dist/' + d, { recursive: true });

/**
 * Junta las tres texturas de cada modelo en una: `X.webp` es la de color con la normal y el metal como dos bloques RIFF más
 * (`norm` y `metl`), que un lector de WebP saltea. El sitio donde vive el juego admite 512 archivos. Las lee `_trio` en modelos.js.
 */
const M = root + 'dist/modelos/', bloque = (k, b) => { const h = Buffer.alloc(8); h.write(k, 'latin1'); h.writeUInt32LE(b.length, 4); return Buffer.concat([h, b, Buffer.alloc(b.length & 1)]); };
await Promise.all((await readdir(M)).filter((f) => f.endsWith('_c.webp')).map(async (f) => {
  const t = M + f.slice(0, -7), [c, n, m] = await Promise.all(['c', 'n', 'm'].map((s) => readFile(`${t}_${s}.webp`)));
  const b = Buffer.concat([c, Buffer.alloc(c.length & 1), bloque('norm', n), bloque('metl', m)]); b.writeUInt32LE(b.length - 8, 4);
  await writeFile(t + '.webp', b); await Promise.all(['c', 'n', 'm'].map((s) => rm(`${t}_${s}.webp`)));
}));
