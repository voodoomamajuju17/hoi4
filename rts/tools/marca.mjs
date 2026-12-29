/**
 * De qué versión de las reglas es una partida. Una repetición no guarda lo que pasó sino lo que se mandó, así que sólo vale con las mismas reglas: cambia un número de una tabla y la misma orden da otra pelea.
 * La marca son ocho letras sacadas de todo lo que decide una partida: src/nucleo entero, el despliegue de la pelea suelta y lo que ellos usan de afuera. Se saca del código ya achicado: tocar un comentario o un renglón no la cambia.
 * repeticion.js no cuenta: cómo se escribe una partida tiene su propio número (FORMATO).
 *   build.mjs la pone adentro del juego (__MARCA__) · repite.mjs la compara con la de estos archivos · node tools/marca.mjs la muestra
 */
import { build } from 'esbuild';
import { readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const raiz = new URL('..', import.meta.url).pathname;
export async function marca(de = raiz) {
  const L = (await readdir(de + 'src/nucleo')).filter((f) => f.endsWith('.js') && f !== 'repeticion.js').sort(), todo = [...L.map((f) => './src/nucleo/' + f), './src/despliegue.js'].map((f, k) => `export * as m${k} from '${f}';`).join('\n');
  const r = await build({ stdin: { contents: todo, resolveDir: de, loader: 'js' }, bundle: true, write: false, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', logLevel: 'error' });
  return BigInt('0x' + createHash('sha256').update(r.outputFiles[0].contents).digest('hex').slice(0, 14)).toString(36).padStart(8, '0').slice(-8);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(await marca());
