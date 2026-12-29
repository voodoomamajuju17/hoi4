/**
 * Pasa un núcleo a las cuentas de src/nucleo/cuentas.js, que dan lo mismo en cualquier navegador: `Math.sin(a)` queda `Cuentas.sin(a)`, `(a - b) ** 2` queda `Cuentas.cuad(a - b)`,
 * y se agrega el import que haga falta. No toca nada más, y volver a pasarlo no cambia nada.
 *   node tools/cuentas.mjs [carpeta]           # por defecto, src/nucleo. Escribe los archivos y dice cuántas cambió en cada uno. Si en esa carpeta no está cuentas.js, lo copia
 *   node tools/cuentas.mjs --mira [carpeta]    # no escribe: dice qué falta cambiar, y sale con error si falta algo
 */
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)), SUYO = 'cuentas.js', LINEA = "import * as Cuentas from './cuentas.js';";
/** Las que el lenguaje deja a gusto de cada navegador. Las demás de Math (abs, floor, round, sqrt, imul, fround, max, min, sign, trunc...) dan igual en todos. */
export const FLOJAS = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'hypot', 'cbrt'];
const HAY = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log2', 'log10', 'pow', 'hypot', 'cbrt']);   // las que cuentas.js tiene
const PALABRA = new Set('return typeof case in of do else void delete new await yield throw instanceof let const var if while for default'.split(' '));

/** Los pedazos del código, sin comentarios ni espacios. Alcanza para saber dónde empieza y termina cada operando. */
export function pedazos(s) {
  const L = [], llaves = []; let i = 0; const n = s.length, pon = (t, j) => { L.push({ t, v: s.slice(i, j), i, j }); i = j; };
  const plantilla = () => { let j = i + 1; for (; j < n; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === '`') { pon('texto', j + 1); return; } if (s[j] === '$' && s[j + 1] === '{') { pon('texto', j + 2); llaves.push('`'); return; } } throw new Error('texto sin cerrar'); };
  while (i < n) {
    const c = s[i], d = s[i + 1]; if (/\s/.test(c)) { i++; continue; } if (c === '/' && d === '/') { while (i < n && s[i] !== '\n') i++; continue; } if (c === '/' && d === '*') { i = s.indexOf('*/', i + 2) + 2; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (s[j] !== c) j += s[j] === '\\' ? 2 : 1; pon('texto', j + 1); continue; } if (c === '`') { plantilla(); continue; }
    if (c === '{') { llaves.push('{'); pon('{', i + 1); continue; } if (c === '}') { if (llaves.pop() === '`') { plantilla(); continue; } pon('}', i + 1); continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(d))) { pon('numero', i + /^(0[xXbBoO][\da-fA-F_]+|(\d[\d_]*\.?[\d_]*|\.\d[\d_]*)([eE][+-]?\d+)?)n?/.exec(s.slice(i, i + 400))[0].length); continue; } if (/[\p{L}_$#]/u.test(c)) { pon('nombre', i + /^[\p{L}\p{N}_$#]+/u.exec(s.slice(i, i + 400))[0].length); continue; }
    if (c === '/') { const p = L.at(-1), divide = p && (p.t === 'numero' || p.t === 'texto' || p.v === ')' || p.v === ']' || p.v === '}' || (p.t === 'nombre' && !PALABRA.has(p.v))); if (!divide) { let j = i + 1, clase = false; for (; s[j] !== '/' || clase; j++) { if (s[j] === '\\') j++; else if (s[j] === '[') clase = true; else if (s[j] === ']') clase = false; } j++; while (/[a-z]/.test(s[j] ?? '')) j++; pon('texto', j); continue; } }
    pon('signo', i + /^(\*\*=|\*\*|=>|\?\.(?!\d)|\.\.\.|\+\+|--|[^])/.exec(s.slice(i, i + 3))[0].length);
  }
  return L;
}
const ABRE = { ')': '(', ']': '[', '}': '{' }, CIERRA = { '(': ')', '[': ']' };
const atras = (L, k) => { const c = L[k].v, a = ABRE[c]; let n = 0; for (; k >= 0; k--) { if (L[k].v === c) n++; else if (L[k].v === a && --n === 0) return k; } throw new Error(`falta un ${a}`); };
const adelante = (L, k) => { const a = L[k].v, c = CIERRA[a]; let n = 0; for (; k < L.length; k++) { if (L[k].v === a) n++; else if (L[k].v === c && --n === 0) return k; } throw new Error(`falta un ${c}`); };
/** El primer pedazo de lo que se eleva, que termina en `k`: un nombre, un número, un paréntesis, y todo lo que lleve pegado con puntos, corchetes y llamadas. */
function desde(L, k) {
  for (;;) {
    const p = L[k]; if (p.v === ')' || p.v === ']') { k = atras(L, k); const q = L[k - 1]; if (q && ((q.t === 'nombre' && !PALABRA.has(q.v)) || q.v === ')' || q.v === ']')) { k--; continue; } return k; }
    const q = L[k - 1]; if (q && (q.v === '.' || q.v === '?.')) { k -= 2; continue; } return k;
  }
}
/** Y el último del exponente, que empieza en `k`. */
function hasta(L, k) {
  while (['-', '+', '~', '!'].includes(L[k].v)) k++; if (L[k].v === '(') k = adelante(L, k);
  for (;;) { const q = L[k + 1]; if (!q) return k; if (q.v === '.' || q.v === '?.') k += L[k + 2].v === '(' || L[k + 2].v === '[' ? 1 : 2; else if (q.v === '(' || q.v === '[') k = adelante(L, k + 1); else if (q.v === '**') return hasta(L, k + 2); else return k; }
}
/** El texto de un operando, sin los paréntesis de afuera si ya no hacen falta. */
function suelto(s, L, a, b) { if (L[a].v === '(' && adelante(L, a) === b) { let n = 0, coma = false; for (let k = a; k <= b; k++) { if ('([{'.includes(L[k].v)) n++; else if (')]}'.includes(L[k].v)) n--; else if (L[k].v === ',' && n === 1) coma = true; } if (!coma) return s.slice(L[a].i + 1, L[b].j - 1).trim(); } return s.slice(L[a].i, L[b].j); }

/** Las que quedan por cambiar en un texto: [{ linea, que }]. */
export function flojas(s) {
  const L = pedazos(s), v = [], linea = (i) => s.slice(0, i).split('\n').length;
  L.forEach((p, k) => { if (p.v === '**' || p.v === '**=') v.push({ linea: linea(p.i), que: p.v }); if (p.v !== 'Math' || L[k - 1]?.v === '.' || L[k - 1]?.v === '?.') return; const q = L[k + 2]?.v; if (L[k + 1]?.v !== '.') v.push({ linea: linea(p.i), que: 'Math suelto' }); else if (FLOJAS.includes(q)) v.push({ linea: linea(p.i), que: 'Math.' + q }); }); return v;
}
/** El mismo código con las cuentas propias: { s, n }. `n`: cuántas cambió. */
export function cambia(s) {
  let n = 0; for (;;) {                                                       // la última primero: la potencia se agrupa de derecha a izquierda, y así cada cambio encuentra el resto como estaba
    const L = pedazos(s); if (L.some((p) => p.v === '**=')) throw new Error('hay un «**=»: escribilo entero y volvé a pasarlo'); const k = L.findLastIndex((p) => p.v === '**'); if (k < 0) break;
    const a = desde(L, k - 1), b = hasta(L, k + 1), x = suelto(s, L, a, k - 1), y = suelto(s, L, k + 1, b); s = s.slice(0, L[a].i) + (y === '2' ? `Cuentas.cuad(${x})` : `Cuentas.pow(${x}, ${y})`) + s.slice(L[b].j); n++;
  }
  const L = pedazos(s); for (let k = L.length - 1; k >= 0; k--) { const p = L[k]; if (p.v !== 'Math' || L[k - 1]?.v === '.' || L[k - 1]?.v === '?.') continue; const q = L[k + 2]?.v; if (L[k + 1]?.v !== '.') throw new Error('hay un «Math» que no va seguido de un punto: no sé qué usa'); if (!FLOJAS.includes(q)) continue; if (!HAY.has(q)) throw new Error(`cuentas.js no tiene «${q}»: agregala`); s = s.slice(0, p.i) + 'Cuentas' + s.slice(p.j); n++; }
  if (n && !s.includes(LINEA)) {
    let fin = -1; const L = pedazos(s); for (let k = 0; k < L.length; k++) if (L[k].v === 'import' && L[k].t === 'nombre' && !['(', '.'].includes(L[k + 1].v) && (k === 0 || s.slice(0, L[k].i).endsWith('\n'))) fin = s.indexOf('\n', L.slice(k).find((p) => p.t === 'texto').j) + 1;
    if (fin < 0) fin = /^\s*\/\*[^]*?\*\/[^\n]*\n/.exec(s)?.[0].length ?? 0; s = s.slice(0, fin) + LINEA + '\n' + s.slice(fin);   // sin otros imports, abajo del comentario del principio
  }
  return { s, n };
}

export const archivos = (dir) => readdirSync(dir, { recursive: true }).map(String).filter((a) => /\.m?js$/.test(a) && basename(a) !== SUYO).sort();
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mira = process.argv.includes('--mira'), dir = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(RAIZ, 'src/nucleo')); let total = 0;
  for (const a of archivos(dir)) {
    const s = readFileSync(join(dir, a), 'utf8'); if (mira) { for (const q of flojas(s)) { console.log(`${a}:${q.linea}  ${q.que}`); total++; } continue; }
    let r; try { r = cambia(s); } catch (e) { console.error(`${a}: ${e.message}`); process.exit(1); } if (a.includes('/')) r.s = r.s.replace(LINEA, LINEA.replace('./', '../'.repeat(a.split('/').length - 1))); if (r.n) { writeFileSync(join(dir, a), r.s); console.log(`${a}: ${r.n}`); total += r.n; }
  }
  if (!mira && !existsSync(join(dir, SUYO))) { copyFileSync(join(RAIZ, 'src/nucleo', SUYO), join(dir, SUYO)); console.log(`${SUYO}: copiado`); }
  console.log(mira ? (total ? `${total} por cambiar: node tools/cuentas.mjs` : 'Todas las cuentas del núcleo dan igual en cualquier navegador') : total ? `${total} cambiadas` : 'No había nada que cambiar'); if (mira && total) process.exitCode = 1;
}
