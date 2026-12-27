/**
 * Empaqueta el juego en dist/: index.html, juego.js, estilo.css, unidades/ e img/. Todo con rutas relativas y nada por red, así anda desde cualquier carpeta.
 * Uso: node tools/build.mjs [--chico no] — con «--chico no» el código queda legible, para depurar.
 */
import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';

const raiz = new URL('..', import.meta.url).pathname, sale = raiz + 'dist/', chico = !process.argv.includes('no');
const FACCIONES = ['EFE', 'ASC'], TIPOS = ['fus', 'at', 'inf', 'exp', 'tan'];   // lo que usa el arenero; «inf» es la textura que comparten los de a pie

await rm(sale, { recursive: true, force: true }); await mkdir(sale + 'unidades', { recursive: true });
await build({ entryPoints: [raiz + 'src/main.js'], outfile: sale + 'juego.js', bundle: true, format: 'iife', minify: chico, target: 'es2022', legalComments: 'eof', logLevel: 'warning' });
await build({ entryPoints: [raiz + 'src/mando/estilo.css'], outfile: sale + 'estilo.css', bundle: true, minify: chico, loader: { '.woff2': 'dataurl' }, logLevel: 'warning' });

const html = (await readFile(raiz + 'index.html', 'utf8')).replace('src/mando/estilo.css', 'estilo.css').replace('<script type="module" src="src/main.js">', '<script defer src="juego.js">');
if (html.includes('src/')) throw new Error('index.html todavía apunta a src/'); await writeFile(sale + 'index.html', html);

const van = new RegExp(`^(${FACCIONES.join('|')})_(${TIPOS.join('|')})(_[cmn])?\\.(json|webp)$`);
for (const f of await readdir(raiz + 'public/unidades')) if (van.test(f)) await cp(`${raiz}public/unidades/${f}`, `${sale}unidades/${f}`);
for (const d of ['img', 'campo']) await cp(raiz + 'public/' + d, sale + d, { recursive: true }).catch((e) => { if (e.code !== 'ENOENT') throw e; });   // el campo se genera al cargar: hoy no trae archivos

const pesa = async (d) => { let s = 0; for (const e of await readdir(d, { withFileTypes: true })) s += e.isDirectory() ? await pesa(`${d}/${e.name}`) : (await stat(`${d}/${e.name}`)).size; return s; };
const mb = (n) => (n / 1048576).toFixed(2) + ' MB'; console.log(`dist/ lista: ${mb(await pesa(sale))} en total, juego.js ${mb((await stat(sale + 'juego.js')).size)}, unidades ${mb(await pesa(sale + 'unidades'))}`);
