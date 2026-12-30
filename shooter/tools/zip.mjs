import { mkdir, readdir, readFile, writeFile, rm, cp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { transform } from 'esbuild';
/**
 * Arma Magallanes-2100.zip con lo que hay en dist/: una carpeta que se juega abriendo un archivo, sin servidor.
 * El navegador no deja leer archivos sueltos desde file://, pero sí cargar scripts: cada modelo y cada textura va en uno.
 *   node tools/build.mjs && node tools/zip.mjs [carpeta de salida]
 */
const root = new URL('..', import.meta.url).pathname, sal = (process.argv[2] ?? root + 'dist').replace(/\/$/, ''), N = 'Magallanes 2100', D = `${sal}/${N}/`, J = D + 'juego/', Z = `${sal}/Magallanes-2100.zip`;
await rm(D, { recursive: true, force: true }); await rm(Z, { force: true }); await mkdir(J + 'modelos', { recursive: true });
await cp(root + 'dist/arte', J + 'arte', { recursive: true }); await cp(root + 'dist/style.css', J + 'style.css'); await cp(root + 'LICENSE-claude-of-duty', J + 'LICENSE-claude-of-duty');

/** Lo que el juego pide con fetch('modelos/…') sale de estos scripts. */
const lector = `(() => {
  const L = {}, pide = window.fetch.bind(window);
  window.__pone = (n, b) => { L[n]?.(b); };
  window.fetch = (u, o) => { const m = /^modelos\\/([^/]+)$/.exec(u); if (!m) return pide(u, o); const n = m[1];
    return new Promise((ok, mal) => { const s = document.createElement('script'), fin = () => { delete L[n]; s.remove(); };
      L[n] = (b) => { const t = atob(b), z = new Uint8Array(t.length); for (let i = 0; i < z.length; i++) z[i] = t.charCodeAt(i); fin(); ok(new Response(z)); };
      s.onerror = () => { fin(); mal(new Error('Falta el archivo juego/modelos/' + n + '.js. Descomprimí el zip entero.')); }; s.src = 'juego/modelos/' + n + '.js'; document.head.append(s); }); };
})();
`;
const arte = (s) => s.replace(/(["'\`(])arte\//g, '$1juego/arte/');
const js = await readFile(root + 'dist/game.js', 'utf8');
await writeFile(J + 'game.js', lector + (await transform(arte(js), { format: 'iife', minify: true, target: 'es2022', legalComments: 'eof' })).code);
for (const f of await readdir(root + 'dist/modelos')) await writeFile(`${J}modelos/${f}.js`, `__pone(${JSON.stringify(f)},"${(await readFile(root + 'dist/modelos/' + f)).toString('base64')}")`);
const html = arte(await readFile(root + 'dist/index.html', 'utf8')).replace('href="style.css"', 'href="juego/style.css"').replace('<script type="module" src="game.js">', '<script src="juego/game.js">');
await writeFile(`${D}${N}.html`, html);
await writeFile(D + 'LEEME.txt', ['MAGALLANES 2100', '', '1. Descomprimí el zip entero en una carpeta. No lo abras desde adentro del zip.', '2. Hacé doble clic en "Magallanes 2100.html". Se abre en el navegador.', '3. Elegí la calidad de los gráficos y apretá "Cargar el juego".', '', 'Anda sin internet y no hay que instalar nada. Conviene Chrome o Edge en una computadora,', 'con la aceleración por hardware prendida.', '', 'Si va lento: la primera pantalla dice qué placa de video usa el navegador. Si avisa que no usa', 'ninguna, prendé la aceleración de gráficos en la configuración del navegador y reinicialo.', 'En Opciones se pueden bajar los gráficos a Mínimos. Con F3 se ven los cuadros por segundo.', '', 'No muevas ni renombres la carpeta "juego": ahí están los modelos y las texturas.', 'Las partidas se guardan en el navegador, así que las de la versión en línea no aparecen acá.', ''].join('\r\n'));
execFileSync('zip', ['-r', '-q', '-6', Z, N], { cwd: sal }); console.log(Z);
