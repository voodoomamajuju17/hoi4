/**
 * node pruebas/facciones.mjs [FCU ZJP …] [--terminada] — recorre las diez facciones, de src/facciones a lo que baja el jugador, y mide todas con la misma vara. No necesita navegador.
 * Falla lo que está mal; lo que todavía no está hecho lo dice al final sin fallar, porque el juego anda igual con cosas prestadas. Con --terminada, lo que falta también es falla:
 * así se sabe que una facción está completa.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { El, FACCIONES, LISTA, PRESTA, de, rivales, sortea } from '../src/facciones/index.js';
import { TIPOS as ORDEN, UNIDADES, EDIFICIOS_UNICOS } from '../src/nucleo/datos.js';
import { LEYES } from '../src/nucleo/propio/index.js';
import { TIPOS } from '../src/vista/modelos.js';
import { PLANOS } from '../src/vista/modelosedi.js';
import { ORDENES, VOCES, recetasDe, propiasDe } from '../src/vista/son/recetas.js';
import { NEUTRAS } from '../src/vista/son/frases.js';
import { EDI, LUGARES } from '../src/mando/fichas.js';
import { ESCUDO, TONOS } from '../src/mando/iconos.js';
import { MUEVE } from '../tools/edificios/casa.mjs';
import { TOPE, quejas } from '../tools/edificios/reglas.mjs';
import { abre } from '../tools/modelos/medir.mjs';

const RTS = fileURLToPath(new URL('..', import.meta.url)), en = (...p) => path.join(RTS, ...p), arg = process.argv.slice(2), quiero = arg.filter((a) => LISTA.includes(a)), VAN = quiero.length ? quiero : LISTA, terminada = arg.includes('--terminada'); let mal = 0, n = 0; const FALTA = {};
const pide = (si, dice, detalle = '') => { n++; if (!si) mal++; console.log(`  ${si ? 'bien' : 'MAL '}  ${dice}${si || !detalle ? '' : `: ${detalle}`}`); }, junta = (f) => { const L = []; for (const k of VAN) f(k, FACCIONES[k], (q) => L.push(`${k} ${q}`)); return L; };
const revisa = (dice, f) => { const L = junta(f); pide(!L.length, dice, L.slice(0, 8).join(' | ')); }, falta = (k, que) => (FALTA[k] ??= []).push(que), hay = (...p) => fs.existsSync(en(...p)), peso = (...p) => fs.statSync(en(...p)).size;
/** Ancho y alto de un webp, por su cabecera. */
const lados = (f) => { const b = fs.readFileSync(f), t = b.toString('latin1', 12, 16); return t === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : t === 'VP8L' ? [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
const luz = (h) => [16, 8, 0].map((s) => ((h >> s) & 255) / 255), texto = (v) => typeof v === 'string' && v.trim().length > 0;

/* ------------------------------------------------------------------ su archivo */
pide(LISTA.length === 10 && new Set(LISTA).size === 10, 'son diez');
revisa('nombre, artículo, una línea de quiénes son y apodos', (k, F, no) => {
  if (!texto(F.n) || !texto(F.largo)) no('sin nombre'); if (!(F.el === F.n || /^(el|la|los|las) /.test(F.el))) no(`artículo raro: «${F.el}»`); if (!El(k).startsWith(F.el[0].toUpperCase()) || !/^(del|de) /.test(de(k))) no('mal dicho'); if (!texto(F.quienes) || F.quienes.length > 76) no(`quienes: ${F.quienes?.length} letras (hasta 76)`);
  for (const t of ['tan', 'bes']) if (!texto(F.apodo?.[t])) no(`sin apodo de ${t}`); for (const [t, a] of Object.entries(F.apodo ?? {})) if (!TIPOS.includes(t) || !texto(a) || a.length > 22) no(`apodo de ${t}: ${a?.length} letras (hasta 22)`); if (new Set(Object.values(F.apodo ?? {})).size !== Object.keys(F.apodo ?? {}).length) no('dos con el mismo apodo');
  for (const [t, a] of Object.entries(F.edificios ?? {})) if (!EDI[t] || t === 'pueblo' || !texto(a) || a.length > 32) no(`edificio ${t}: ${a?.length} letras (hasta 32)`);
});
revisa('escudo, tinta y tonos', (k, F, no) => { if (!/^#[0-9a-f]{6}$/i.test(F.tinta) || F.tonos?.length !== 3 || !F.tonos.every((t) => /^#[0-9a-f]{6}$/i.test(t))) no('colores'); if (!texto(F.escudo?.dibujo) || !ESCUDO[k].includes(F.escudo.dibujo) || !TONOS.includes(`[data-fac=${k}]`)) no('escudo'); });
{ const c = LISTA.flatMap((a, i) => LISTA.slice(i + 1).map((b) => [Math.hypot(...luz(FACCIONES[a].color).map((v, q) => v - luz(FACCIONES[b].color)[q])), a, b])).sort((p, q) => p[0] - q[0])[0]; pide(c[0] > 0.2, `ningún color de facción se confunde con otro (los más parecidos, ${c[1]} y ${c[2]}, a ${c[0].toFixed(2)})`); }
{ const L = VAN.filter((f) => rivales(f).includes(f) || rivales(f).length !== LISTA.length - 1 || Array.from({ length: 101 }, (_, i) => sortea(f, i / 100)).some((r) => r === f || !LISTA.includes(r))); pide(!L.length, 'nadie pelea contra sí mismo, y «Al azar» sale siempre otra', L.join()); }
{ const claves = (f) => Object.keys(recetasDe(f)).map((s) => s.replace(f, 'XXX')).sort().join(), ref = claves(PRESTA); revisa(`timbre: los mismos ${ref.split(',').length} sonidos que las demás, con números en su lugar`, (k, F, no) => {
  const R = F.timbre?.radio, T = F.timbre?.tiro; if (!R || !['sine', 'triangle', 'square', 'sawtooth'].includes(R.onda) || !(R.nota >= 200 && R.nota <= 1200) || !(R.aire >= 0 && R.aire <= 1) || !(R.brillo >= 0 && R.brillo <= 1)) no('radio'); if (!T || !['sucio', 'seco'].includes(T.de) || !(T.tono >= 0.7 && T.tono <= 1.4) || !(T.cola >= 0.5 && T.cola <= 1.6)) no('tiro');
  for (const o of ORDENES) if (!Array.isArray(F.timbre?.[o]) || !F.timbre[o].every(([t, m]) => t >= 0 && t < 0.6 && m >= 0.4 && m <= 3.2)) no(o); if (claves(k) !== ref) no('no fabrica lo mismo'); }); }
{ const junto = new Map(); for (const f of LISTA) { const { radio: r, tiro: t, elige, mover, atacar } = FACCIONES[f].timbre, c = JSON.stringify([r, t, elige, mover, atacar]); junto.set(c, [...(junto.get(c) ?? []), f]); } const L = [...junto.values()].filter((v) => v.length > 1); pide(!L.length, 'no hay dos que suenen igual', L.join(' | ')); }
/* con las reglas de cada una hay claves de más, y alguien las tiene que decir: las cuatro del modo, si tiene tarjeta, y las que nombra un aviso o un verbo suyo. Los tipos, cualquiera del núcleo o de los que inventa */
const DEL_MODO = ['arranca', 'gesto', 'gesto2', 'propio', 'mal'], suyas = (F) => (F.tarjeta ? [...DEL_MODO, ...Object.values(F.avisos ?? {}).map((a) => a.frase), ...[F.propio?.verbo, ...(F.propio?.otros ?? [])].map((V) => V?.frase)] : []), hasta = (F, c) => (suyas(F).includes(c) ? 80 : 64);
{ const todas = new Set([...Object.keys(NEUTRAS), ...LISTA.slice(0, 2).flatMap((f) => Object.keys(FACCIONES[f].frases).filter((c) => !suyas(FACCIONES[f]).includes(c)))]); todas.delete('tipos');
  revisa('la tarjeta de sus reglas, si la tiene: tres líneas que entran en el inicio', (k, F, no) => { if (!F.tarjeta) return; if (F.tarjeta.length !== 3 || !F.tarjeta.every(texto)) no('no son tres'); [80, 210, 155].forEach((m, q) => { if (F.tarjeta[q]?.length > m) no(`la ${q + 1}: ${F.tarjeta[q].length} letras (hasta ${m})`); }); });
  revisa('y una línea más para la unidad que no tiene nadie más, con su nombre', (k, F, no) => { if (!F.tarjeta) return; if (!texto(F.unica) || F.unica.length > 90) no(`${F.unica?.length} letras (hasta 90)`); if (!Object.values(F.propio?.cosas ?? {}).some((c) => c.contra && (F.unica.startsWith(c.n) || F.unica.startsWith(c.pl)))) no('no la nombra, o le falta su `contra`'); });
  revisa('y otra para su edificio único, si su ley ya lo trae: con su nombre, y qué tiene que hacer el otro', (k, F, no) => { const e = EDIFICIOS_UNICOS.find((e) => LEYES[k]?.suyas?.[e]), c = F.propio?.cosas?.[e]; if (!e) return; if (!texto(F.edificio) || F.edificio.length > 90) no(`${F.edificio?.length} letras (hasta 90)`); if (!c?.contra || !(F.edificio.startsWith(c.n) || F.edificio.startsWith(c.pl))) no('no lo nombra, o le falta su `contra`'); for (const q of [...Object.keys(LEYES[k].mejoras ?? {}), ...Object.keys(LEYES[k].suyas)]) { const b = F.propio.cosas[q]?.boton?.n; if (b?.length > 14) no(`el botón «${b}» no entra`); if (LEYES[k].mejoras?.[q] && !(F.propio.cosas[q]?.n && F.propio.cosas[q].dice)) no(`la mejora «${q}» no tiene palabras`); } });
  revisa('frases de radio: cortas, con claves que el juego usa', (k, F, no) => { for (const [c, L] of Object.entries(F.frases)) { if (c === 'tipos') { for (const [t, S] of Object.entries(L)) if (!TIPOS.includes(t) && !(F.tarjeta && (ORDEN.includes(t) || Object.hasOwn(F.propio?.cosas ?? {}, t)))) no(`tipos.${t}`); else for (const [q, l] of Object.entries(S)) if (!Array.isArray(l) || !l.every(texto)) no(`tipos.${t}.${q}`); continue; } if (!todas.has(c) && !suyas(F).includes(c)) no(`«${c}» no la dice nadie`); else if (!Array.isArray(L) || !L.length || !L.every((s) => texto(s) && s.length <= hasta(F, c))) no(`${c}: vacía o de más de ${hasta(F, c)} letras`); }
    const no_ = [...todas].filter((c) => !F.frases[c]); if (no_.length) falta(k, `${no_.length} frases de radio (${no_.slice(0, 5).join(', ')}${no_.length > 5 ? '…' : ''})`); if (!Object.keys(F.frases.tipos ?? {}).length) falta(k, 'frases por tipo de tropa'); }); }

{ const dichas = new Map(), L = [], una = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim(); for (const f of LISTA) { const { tipos = {}, ...F } = FACCIONES[f].frases, van = [...Object.entries(F), ...Object.entries(tipos).flatMap(([t, S]) => Object.entries(S).map(([q, l]) => [`${t}.${q}`, l]))]; for (const [c, l] of van) for (const s of l) { const ya = dichas.get(una(s)), aca = `${f} ${c}`; if (s.length > hasta(FACCIONES[f], c)) L.push(`${aca}: ${s.length} letras`); if (ya) L.push(`«${s}» en ${ya} y ${aca}`); else dichas.set(una(s), aca); } }
  pide(!L.length, `ninguna de las ${dichas.size} frases se repite, ni entre facciones ni adentro de una, ni pasa de 64 letras (80 las de su modo)`, L.slice(0, 8).join(' | ')); }

/* ------------------------------------------------------------------ lo que se ve */
revisa(`retratos: una tira de ${184 * LUGARES}×138`, (k, F, no) => { const f = en('public/img', k + '.webp'); if (!fs.existsSync(f)) return no('no tiene tira'); const [w, h] = lados(f); if (w !== 184 * LUGARES || h !== 138) no(`mide ${w}×${h}`); if (peso('public/img', k + '.webp') > 1e5) no('pesa más de 100 KB'); });
// la saca tools/edificios/tira.cjs. A la que todavía no tiene edificios propios le van los dibujos de iconos.js, que lo que le falta ya se dice abajo
revisa(`fotos de los edificios: otra tira de ${184 * LUGARES}×138, sin fondo, para la que tiene los suyos`, (k, F, no) => { const a = k + '_e.webp', f = en('public/img', a); if (!fs.existsSync(f)) return hay('public/edificios', k + '.json') && no('no tiene tira de edificios'); const [w, h] = lados(f), b = fs.readFileSync(f); if (w !== 184 * LUGARES || h !== 138) no(`mide ${w}×${h}`); if (b.toString('latin1', 12, 16) !== 'VP8X' || !(b[20] & 16)) no('no es transparente'); if (peso('public/img', a) > 1e5) no('pesa más de 100 KB'); });
pide(PLANOS.join() === ORDEN.slice(UNIDADES, UNIDADES + LUGARES).join(), 'y sus fotos van en el orden en que las busca el panel', PLANOS.join(' '));
// de medir las que ya estaban. En las naves manda la del Shogunato, que vino convertida con 4951; las demás andan por 4700
const UNI = { fus: 1500, at: 1500, exp: 5800, tan: 6200, art: 4400, nav: 5000, obr: 2050, bes: 6200 };
revisa('unidades: sus tres texturas, con el gasto de siempre, y los que tiran saben de dónde', (k, F, no) => { for (const t of TIPOS) {
  if (!hay('public/unidades', `${k}_${t}.json`)) { falta(k, { obr: 'obrero', bes: 'bestia' }[t] ?? t); continue; } const m = abre(en('public/unidades'), `${k}_${t}`), g = m.niveles[0].t; if (g > UNI[t]) no(`${t}: ${g} triángulos (tope ${UNI[t]})`);
  for (const s of 'cnm') if (!hay('public/unidades', `${m.tex}_${s}.webp`)) no(`${t}: falta ${m.tex}_${s}.webp`); if (t !== 'obr' && m.clase !== 'infanteria' && !m.bocas?.length) no(`${t}: sin boca`); if (t === 'obr' && m.cosas?.length !== 5) no('obr: sin sus cinco cosas');
  if (t === 'bes') { const [x, y, z] = m.caja[1].map((v, q) => v - m.caja[0][q]); if (x > 8.8 || x < 2.8 || y > 8 || y < 2.6 || z > 14.5 || z < 4) no(`bes: ${x.toFixed(1)} × ${z.toFixed(1)} × ${y.toFixed(1)} m (ancho 2,8 a 8,8; largo con caño 4 a 14,5; alto 2,6 a 8)`); if (!m.gira) no('bes: no gira la torreta'); if (m.clips.marcha.n < 8) no('bes: no se le mueve nada al andar'); }
} });
revisa('edificios: cada uno con su planta, su alto, lo que se le mueve y su gasto', (k, F, no) => {
  const f = `${k}.json`; if (!hay('public/edificios', f)) return falta(k, 'los diez edificios'); const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(en('public/edificios', f))).gzip, 'base64')), q = b.readUInt32LE(4), J = JSON.parse(b.subarray(8, 8 + q)), de_ = (p) => J.modelos[p] ?? J.modelos[`${k}_${p}`], son = PLANOS.filter(de_), no_ = PLANOS.filter((p) => !de_(p));
  for (const p of son) { const m = de_(p), L = quejas(p, { tris: m.i / 3, alto: m.caja[1][1], lo: m.caja[0], hi: m.caja[1], clases: m.partes.map((e) => MUEVE[e.k]), bocas: m.bocas.length }); if (L.length) no(`${p}: ${L.join(', ')}`); }
  for (const s of 'cm') if (!hay('public/edificios', `${k}_${s}.webp`)) no(`falta ${k}_${s}.webp`); if (hay('public/edificios', `${k}_c.webp`) && peso('public/edificios', `${k}_c.webp`) > TOPE.color * 1024) no(`las pinturas pesan más de ${TOPE.color} KB`); if (peso('public/edificios', f) > TOPE.mallas * 1024 * 1.05) no(`las mallas pesan más de ${TOPE.mallas} KB`); if (no_.length) falta(k, `${no_.length === 1 ? 'edificio' : 'edificios'}: ${no_.join(', ')}`);
});

// lo que baja sólo con el modo de las reglas propias (`propio.modelos`, `propio.frases` y `propio.sonidos` en su archivo). La que todavía no lo tiene va con cajas grises, y ahí no falla nada
revisa('lo que sólo tiene con sus reglas: modelos medidos, con foto, y que no se lleven puesto lo de siempre', (k, F, no) => {
  const L = F.propio?.modelos, f = `${k}_p.json`; if (!L) return hay('public/edificios', f) && no(`sobra ${f}: no lo nombra propio.modelos`); if (!hay('public/edificios', f)) return no(`falta ${f}`); const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(en('public/edificios', f))).gzip, 'base64')), J = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)));
  for (const p of L) { const m = J.modelos[p] ?? J.modelos[`${k}_${p}`]; if (!m) { no(`${p}: sin modelo`); continue; } const q = quejas(p, { tris: m.i / 3, alto: m.caja[1][1], lo: m.caja[0], hi: m.caja[1], clases: m.partes.map((e) => MUEVE[e.k]), bocas: m.bocas.length }); if (q.length) no(`${p}: ${q.join(', ')}`); if (!ORDEN.includes(p) && !Object.values(F.propio.cosas ?? {}).some((c) => c.foto === p)) no(`${p}: ni lo conoce el núcleo ni es la foto de nada`); }
  const t = en('public/img', `${k}_p.webp`); if (!fs.existsSync(t)) { if (L.length) return no('no tiene su tira de fotos'); } else { const [w, h] = lados(t); if (w !== 184 * L.length || h !== 138) no(`la tira mide ${w}×${h}`); } if (peso('public/edificios', f) > TOPE.propios * 1024 * 1.05) no(`${f} pesa más de ${TOPE.propios} KB`);
});
/* `propio.frases` va en lugar de la lista de siempre, así que puede quedarse con una de las suyas; con una de otra, no. Ahí también valen las claves de su modo: mando/propio.js las busca primero ahí */
revisa('sus frases y sus sonidos: hasta 80 letras, sin repetir lo que dice otra ni una dos veces, y con piezas que existen', (k, F, no) => {
  const una = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim(), ya = new Set(LISTA.filter((f) => f !== k).flatMap((f) => { const { tipos = {}, ...R } = FACCIONES[f].frases; return [...Object.values(R), ...Object.values(tipos).flatMap((S) => Object.values(S))].flat().map(una); }));
  for (const [c, l] of Object.entries(F.propio?.frases ?? {})) { if (!(c in NEUTRAS) && !suyas(F).includes(c) && !(c.startsWith('sale_') && ORDEN.includes(c.slice(5)))) no(`${c}: nadie la dice`); for (const s of l) { if (s.length > 80) no(`${c}: ${s.length} letras`); if (ya.has(una(s))) no(`«${s}» ya está dicha`); ya.add(una(s)); } }
  for (const [c, s] of Object.entries(F.propio?.sonidos ?? {})) if (!(s.dur > 0 && s.dur <= 4) || !(s.db <= -6 && s.db >= -30) || !s.toca?.length || !s.toca.every(([q, t, d]) => ['soplo', 'nota', 'golpe', 'chapa'].includes(q) && t >= 0 && t < s.dur && d) || !propiasDe(k)[`propia_${k}_${c}`]) no(`sonido ${c}`);
});

/* ------------------------------------------------------------------ que siga siendo un archivo por facción */
revisa('un archivo por facción para edificios, y otro para obrero y bestia', (k, F, no) => { for (const c of ['tools/edificios', 'tools/modelos/facciones']) if (!hay(c, k.toLowerCase() + '.mjs')) no(`falta ${c}/${k.toLowerCase()}.mjs`); });
{ const L = [], mira = (c) => { for (const e of fs.readdirSync(en(c), { withFileTypes: true })) { const f = path.join(c, e.name); if (e.isDirectory()) { if (!['src/nucleo', 'src/facciones', 'src/vista/propio', 'tools/modelos/facciones'].includes(f)) mira(f); continue; } if (!/\.(m?js|cjs|css|html)$/.test(e.name) || LISTA.some((k) => e.name === k.toLowerCase() + '.mjs')) continue;
    const t = fs.readFileSync(en(f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, ' ')).replace(/(^|\s)\/\/.*$/gm, ''); t.split('\n').forEach((l, i) => { const m = l.match(new RegExp(`\\b(${LISTA.join('|')})\\b`)); if (m) L.push(`${f}:${i + 1} (${m[1]})`); }); } }; for (const c of ['src', 'tools']) mira(c); pide(!L.length, 'fuera de sus archivos, el código no nombra a ninguna', L.join(', ')); }

{ const sin = VAN.flatMap((f) => { const L = TIPOS.filter((t) => t !== 'obr' && !FACCIONES[f].apodo[t]); return L.length ? [`${f} ${L.join(', ')}`] : []; }), comun = VAN.filter((f) => !FACCIONES[f].edificios); if (sin.length) console.log(`  van con el nombre común, sin apodo: ${sin.join(' · ')}`); if (comun.length) console.log(`  sin nombres propios de edificios: ${comun.join(', ')}`); }
const kb = (f) => { let s = 0; for (const c of ['public/unidades', 'public/edificios', 'public/img']) for (const a of fs.readdirSync(en(c))) if (a.startsWith(f)) s += peso(c, a); return s / 1048576; }; console.log(`  pesan ${VAN.map((f) => `${f} ${kb(f).toFixed(2)}`).join(' · ')} MB`);
const quedan = VAN.filter((f) => FALTA[f]); if (quedan.length) { console.log(`  Falta hacer (mientras, va prestado o con la frase neutra):`); for (const f of quedan) console.log(`        ${f}  ${FALTA[f].join(' · ')}`); if (terminada) mal += quedan.length; } else console.log('  no falta nada');
console.log(mal ? `${mal} mal de ${n} controles` : `${n} controles bien`); process.exit(mal ? 1 : 0);
