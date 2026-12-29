/** Empaqueta la página de prueba del mando en una carpeta temporal y la sirve. Uso suelto: node pruebas/mando/servir.mjs [puerto]. `pagina`: otra, como la de pruebas/propio */
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const raiz = new URL('../..', import.meta.url).pathname, TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
export async function sirve({ puerto = 0, sale = join(tmpdir(), 'rts-mando'), pagina = 'pruebas/mando/pagina.js' } = {}) {
  await mkdir(sale, { recursive: true });
  await build({ entryPoints: { juego: raiz + pagina }, outdir: sale, bundle: true, format: 'esm', target: 'es2022', splitting: true, logLevel: 'error' });
  await build({ entryPoints: { estilo: raiz + 'src/mando/estilo.css' }, outdir: sale, bundle: true, loader: { '.woff2': 'dataurl' }, logLevel: 'error' });
  const html = (await readFile(raiz + 'index.html', 'utf8')).replace('src/mando/estilo.css', 'estilo.css').replace('src/main.js', 'juego.js'); await writeFile(join(sale, 'index.html'), html);
  const s = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
    for (const d of [sale, raiz + 'public']) try { const b = await readFile(join(d, p)); r.writeHead(200, { 'content-type': TIPO[extname(p)] ?? 'application/octet-stream' }); return r.end(b); } catch { /* prueba en la otra carpeta */ }
    r.writeHead(404); r.end();
  });
  await new Promise((ok) => s.listen(puerto, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${s.address().port}/`, cierra: () => { s.closeAllConnections(); s.close(); } };
}
if (process.argv[1] === new URL(import.meta.url).pathname) console.log((await sirve({ puerto: +(process.argv[2] ?? 8123) })).url);
