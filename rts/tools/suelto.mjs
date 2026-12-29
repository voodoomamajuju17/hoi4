/**
 * El juego entero en un solo .html, para abrirlo con doble clic, sin servidor ni red.
 *   node tools/build.mjs && node tools/suelto.mjs [salida.html] [--de carpeta]
 * Un archivo abierto a mano no puede leer a sus vecinos: por eso modelos e imágenes van adentro. Pesa un tercio más que dist/ y el código del juego es el mismo:
 * lo único que cambia es de dónde salen los archivos.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';

const raiz = new URL('..', import.meta.url).pathname, van = process.argv.slice(2), i = van.indexOf('--de'), DE = (i >= 0 ? van.splice(i, 2)[1] : raiz + 'dist').replace(/\/*$/, '/'), SALE = van[0] ?? raiz + 'magallanes.html';
const lee = (f, c) => readFile(DE + f, c), dato = async (f) => 'data:image/webp;base64,' + (await lee(f, 'base64'));

const todo = {}; let fotos = '';
for (const d of ['unidades', 'edificios']) for (const f of (await readdir(DE + d)).sort()) todo[`${d}/${f}`] = f.endsWith('.json') ? await lee(`${d}/${f}`, 'utf8') : await dato(`${d}/${f}`);
for (const f of await readdir(DE + 'img')) fotos += `--foto-${f.replace('.webp', '')}:url(${await dato('img/' + f)});`;

// lo que el juego pide por ruta relativa sale de acá; el resto sigue su camino. Las fotos que adelanta src/mando/fotos.js no se piden: ya están en la hoja de estilo, y sólo se avisa que están
const PUENTE = `(()=>{const A=JSON.parse(document.getElementById('archivos').textContent),pide=window.fetch,s=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
window.fetch=(u,o)=>typeof u==='string'&&!u.includes(':')&&/^(unidades|edificios)\\//.test(u)?Promise.resolve(u in A?new Response(A[u]):new Response('',{status:404})):pide(u,o);
Object.defineProperty(HTMLImageElement.prototype,'src',{...s,set(v){/^img\\//.test(v)?setTimeout(()=>this.dispatchEvent(new Event('load'))):s.set.call(this,A[v]??v)}})})()`;

const FOTO = /url\(img\/(\$\{\w+\}(?:_e)?)\.webp\)/g, cierra = (t) => t.replace(/<\/(script|style)/gi, '<\\/$1');
let js = await lee('juego.js', 'utf8'); if (!FOTO.test(js)) throw new Error('no encuentro por dónde pide los retratos'); js = js.replace(FOTO, 'var(--foto-$1)');
let html = await lee('index.html', 'utf8'); const pone = (que, con) => { if (!html.includes(que)) throw new Error('index.html ya no tiene ' + que); html = html.replace(que, () => con); };
pone('<link rel="stylesheet" href="estilo.css">', `<style>${cierra(await lee('estilo.css', 'utf8'))}\n:root{${fotos}}</style>`);
pone('<script defer src="juego.js"></script>', `<script type="application/json" id="archivos">${JSON.stringify(todo).replace(/</g, '\\u003c')}</script>\n<script>${PUENTE}</script>\n<script>${cierra(js)}</script>`);
await writeFile(SALE, html); console.log(`${SALE}: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB`);
