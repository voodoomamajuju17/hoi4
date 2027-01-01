/**
 * Empaqueta el juego en dist/: index.html, juego.js, estilo.css, unidades/, edificios/ e img/. Todo con rutas relativas y nada por red, así anda desde cualquier carpeta.
 * Uso: node tools/build.mjs [--chico no] [--en carpeta] — con «--chico no» el código queda legible, para depurar; con «--en», sale en otro lado y dist/ no se toca.
 * Van las diez facciones, pero cada quien baja sólo las dos que pelean: el tope es a lo que baja una partida, la más pesada que se pueda armar. El total se dice igual, que es lo que ocupa el sitio.
 */
import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { TIPOS as TODOS } from '../src/vista/modelos.js';
import { FACCIONES, LISTA, PRESTA } from '../src/facciones/index.js';
import { marca } from './marca.mjs';

const raiz = new URL('..', import.meta.url).pathname, en = process.argv.indexOf('--en'), sale = en > 0 ? resolve(process.argv[en + 1]) + '/' : raiz + 'dist/', chico = !process.argv.includes('no'), TOPE = 9 * 1048576;
const TIPOS = [...TODOS, 'inf'];   // «inf» es la textura que comparten fusilero y antitanque

const habia = await readdir(sale).catch(() => []); if (en > 0 && habia.length && !habia.includes('juego.js')) throw new Error(sale + ' ya tiene otras cosas: no la vacío');
await rm(sale, { recursive: true, force: true }); await mkdir(sale + 'unidades', { recursive: true });
await build({
  define: { __MARCA__: JSON.stringify(await marca()) },   // de qué versión de las reglas son las partidas que se guarden: ver marca.mjs
  entryPoints: [raiz + 'src/main.js'], outfile: sale + 'juego.js', bundle: true, format: 'iife', minify: chico, target: 'es2022', legalComments: 'eof', logLevel: 'warning' });
await build({ entryPoints: [raiz + 'src/mando/estilo.css'], outfile: sale + 'estilo.css', bundle: true, minify: chico, loader: { '.woff2': 'dataurl' }, logLevel: 'warning' });

const html = (await readFile(raiz + 'index.html', 'utf8')).replace('src/mando/estilo.css', 'estilo.css').replace('<script type="module" src="src/main.js">', '<script defer src="juego.js">');
if (html.includes('src/')) throw new Error('index.html todavía apunta a src/'); await writeFile(sale + 'index.html', html);

const van = new RegExp(`^(${LISTA.join('|')})_(${TIPOS.join('|')})(_[cmn])?\\.(json|webp)$`), suyas = new RegExp(`^(${['0', ...LISTA.flatMap((f) => (FACCIONES[f].propio?.unidades ?? []).map((k) => `${f}_${k}`))].join('|')})(_[cmn])?\\.(json|webp)$`);   // las que sólo tiene una (`propio.unidades`)
for (const f of await readdir(raiz + 'public/unidades')) if (van.test(f) || suyas.test(f)) await cp(`${raiz}public/unidades/${f}`, `${sale}unidades/${f}`);
await mkdir(sale + 'edificios'); const hechos = await readdir(raiz + 'public/edificios'), JUEGOS = ['comun', ...LISTA].filter((j) => hechos.includes(j + '.json'));
for (const j of JUEGOS) for (const f of ['.json', '_c.webp', '_m.webp']) await cp(`${raiz}public/edificios/${j}${f}`, `${sale}edificios/${j}${f}`);
for (const j of JUEGOS) if (hechos.includes(j + '_p.json')) await cp(`${raiz}public/edificios/${j}_p.json`, `${sale}edificios/${j}_p.json`);   // lo que sólo baja con las reglas de cada una (?propio=1)
for (const d of ['img', 'campo']) await cp(raiz + 'public/' + d, sale + d, { recursive: true }).catch((e) => { if (e.code !== 'ENOENT') throw e; });   // el campo se genera al cargar: hoy no trae archivos

const pesa = async (d) => { let s = 0; for (const e of await readdir(d, { withFileTypes: true })) s += e.isDirectory() ? await pesa(`${d}/${e.name}`) : (await stat(`${d}/${e.name}`)).size; return s; };
const mb = (n) => (n / 1048576).toFixed(2) + ' MB', total = await pesa(sale), suma = async (d, re) => { let s = 0; for (const f of await readdir(sale + d)) if (re.test(f)) s += (await stat(`${sale}${d}/${f}`)).size; return s; };
// lo de una facción: sus unidades, sus edificios (o los prestados) y sus retratos. Lo común: todo lo demás
const edi = Object.fromEntries(await Promise.all(JUEGOS.map(async (j) => [j, await suma('edificios', new RegExp(`^${j}[._]`))]))), de = {}; for (const f of LISTA) de[f] = (await suma('unidades', new RegExp(`^${f}_`))) + (edi[f] ?? 0) + (await suma('img', new RegExp(`^${f}[._]`)));
const comun = total - LISTA.reduce((s, f) => s + de[f], 0), [a, b] = [...LISTA].sort((x, y) => de[y] - de[x]), sin = LISTA.filter((f) => !edi[f]), partida = comun + de[a] + de[b] + (sin.length ? edi[PRESTA] : 0);
console.log(`${en > 0 ? sale : 'dist/'} lista. Una partida baja hasta ${mb(partida)} (${a} contra ${b}, tope ${mb(TOPE)}): ${mb(comun)} de lo común y de ${mb(de[LISTA.reduce((x, y) => (de[y] < de[x] ? y : x))])} a ${mb(de[a])} por facción. El total del sitio, con las ${LISTA.length}: ${mb(total)}. juego.js ${mb((await stat(sale + 'juego.js')).size)}`);
// quien entra por primera vez ve atrás del inicio a la primera de la lista: si después elige otras dos, bajó tres
const tres = [...LISTA.slice(1)].sort((x, y) => de[y] - de[x]).slice(0, 2); console.log(`  La primera vez, si además no juega con ${LISTA[0]}, que es la que se ve atrás del inicio: hasta ${mb(comun + de[LISTA[0]] + de[tres[0]] + de[tres[1]])} (${tres.join(' contra ')}). Cada otra facción que mire un rato en el inicio suma la suya. Esto se informa, no tiene tope.\n  por facción: ${LISTA.map((f) => `${f} ${mb(de[f])}`).join(' · ')}`);
if (sin.length) console.log(`  sin edificios propios (van con los de ${PRESTA}): ${sin.join(', ')}`);
if (partida > TOPE) { console.error(`Una partida pasa de ${mb(TOPE)}`); process.exitCode = 1; }
