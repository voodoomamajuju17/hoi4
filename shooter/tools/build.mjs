import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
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
