/**
 * Alguien pegó una partida: la vuelve a jugar acá, dice si da lo mismo que cuando se jugó y la cuenta minuto a minuto.
 *   node tools/repite.mjs partida.txt                 // o por la entrada: node tools/repite.mjs < partida.txt. El texto va como llegó, con lo que tenga alrededor
 *     --hasta 12:30       para ahí y muestra todo lo que hay en ese momento: cada cosa, dónde está, cuánta vida tiene y en qué anda
 *     --json archivo      además lo guarda entero en un archivo (con --hasta o, si no, al final)
 *     --corta             sin las órdenes, sólo un renglón por minuto
 *     --reglas carpeta    con el núcleo de otra copia del juego: para una partida de una versión vieja, un `git worktree` de aquel día
 *     --igual             la juega aunque las reglas no sean las mismas, y dice en qué minuto se separa
 * Sale con 0 si coincide, con 1 si no, con 2 si no se puede leer, es de otra versión o no se entiende lo que se pidió.
 * Para mirar con un programa: `const { V, P, d } = await abre(texto, { hasta: 750 })` deja la partida viva en ese segundo; V.avanza(n) la sigue.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { marca } from './marca.mjs';

const ACA = new URL('..', import.meta.url).pathname, pide = (dice) => Object.assign(new Error(dice), { dice }), seg = (s) => { const v = String(s).split(':').map(Number); if (!/^\d+(:\d+)*$/.test(s)) throw pide(`No entiendo «${s}»: va minutos:segundos, como 12:30`); return v.reduce((a, x) => a * 60 + x, 0); };
async function trae(de) { const [R, M, D, , V] = await Promise.all(['nucleo/repeticion.js', 'nucleo/mapa.js', 'despliegue.js', 'nucleo/estratega.js', 'nucleo/mapas.js'].map((f) => import(pathToFileURL(de + 'src/' + f).href).catch((e) => { if (f !== 'nucleo/mapas.js') throw e; return null; }))); return { ...R, mapa: (c) => (V ? V.arma(c.cual, c.mapa) : M.estepa(c.mapa)), despliega: D.despliega }; }   // las versiones de antes no tienen mapas.js: ahí es siempre la Estepa
/** `reglas`: la carpeta del juego con que se juega. */
export async function abre(texto, { hasta = Infinity, reglas = ACA } = {}) { const K = await trae(reglas), d = K.lee(texto), V = new K.Repite(d, { mapa: K.mapa(d.cab), planta: K.despliega }); if (hasta < Infinity) V.avanza(Math.round(hasta * 20)); return { V, d, get P() { return V.P; } }; }

async function cuenta(arg) {
  const val = (k) => { const i = arg.indexOf(k); return i < 0 ? null : arg[i + 1]; }, con = new Set(['--hasta', '--json', '--reglas']), arch = arg.find((a, i) => !a.startsWith('--') && !con.has(arg[i - 1])), reglas = val('--reglas') ? resolve(val('--reglas')) + '/' : ACA;
  for (const k of con) if (arg.includes(k) && (val(k) === undefined || val(k).startsWith('--'))) throw pide(`Después de ${k} falta algo: ${{ '--hasta': 'minutos:segundos, como 12:30', '--json': 'el archivo donde guardarlo', '--reglas': 'la carpeta de la otra copia del juego' }[k]}`);
  if (!existsSync(reglas + 'src/nucleo/repeticion.js')) throw pide(`En ${reglas} no hay un juego que guarde partidas`); if (val('--hasta')) seg(val('--hasta'));
  const { titulo, final, hito, orden, noSeLee, VIEJA, aHora, cual } = await import('../src/mando/relato.js'), { FICHA, RECURSO, num } = await import('../src/mando/fichas.js'), { haceObrero } = await import('../src/mando/panel.js'), K = await trae(reglas);
  let texto, d; try { texto = readFileSync(arch ?? 0, 'utf8'); } catch (e) { throw pide(`No se puede leer ${arch ?? 'la entrada'}: ${e.code === 'ENOENT' ? 'ese archivo no está' : e.code === 'EISDIR' ? 'es una carpeta' : e.message}`); } try { d = K.lee(texto); } catch (e) { if (!e.que) throw e; console.error(noSeLee(e)); return 2; }
  const aca = await marca(reglas), igual = d.cab.marca === aca, c = d.cab, tope = val('--hasta') ? Math.min(d.n, Math.round(seg(val('--hasta')) * 20)) : d.n;
  console.log(`${titulo(d)}. ${final(d)}.`); console.log(`Se jugó el ${new Date(c.cuando * 60000).toISOString().slice(0, 16).replace('T', ' a las ')} (UTC) · ${d.ordenes.length} órdenes de la persona · semilla ${c.semilla}, mapa ${c.mapa} · reglas ${c.marca || 'sin marca'}${igual ? ', las de acá' : `; acá son ${aca}`}`);
  if (!igual) { console.log(`${VIEJA}: con las reglas de acá las mismas órdenes dan otra cosa.`); if (!arg.includes('--igual')) { console.log('Con --reglas se le da la carpeta de aquella versión; con --igual se juega lo mismo con éstas, para ver en qué minuto se separa.'); return 2; } }
  const V = new K.Repite(d, { mapa: K.mapa(c), planta: K.despliega }), corta = arg.includes('--corta'), base = c.modo === 'base', M = [...d.hitos]; let k = 0, dicho = false;
  const dos = (f) => [0, 1].map(f).join(' / '), cuantos = (P, b) => { let o = 0, t = 0; for (let a = 0; a < P.cuantas[b]; a++) FICHA[P.tipo[P.lista[b][a]]].clave === 'obr' ? o++ : t++; return [o, t]; }, plata = (P, b) => ['c', 'h', 'l'].map((r) => Math.floor(P.eco[b].r[r] + 1e-6)).join('·');
  const huertas = (P, b) => { const L = P.campos.filter((q) => q.huerta >= 0 && P.vivo[q.huerta] && P.bando[q.huerta] === b), s = L.filter((q) => q.seca).length; return `${L.length}${s ? ` (${s} sin sembrar)` : ''}`; }, deHuerta = (P, i) => { const q = P.campos?.find((q) => q.huerta === i); return q ? `${q.seca ? 'seca, sin chatarra para sembrarla' : q.max < 1e6 ? `quedan ${Math.ceil(q.q)} de ${q.max}` : 'no se gasta'}, ${q.g} de ${q.lug} obreros` : ''; };
  const renglon = (P) => console.log(`\n${aHora(P.n).padStart(5)}  ${base ? `etapa ${dos((b) => P.eco[b].et)} · obreros ${dos((b) => cuantos(P, b)[0])} · ` : ''}tropa ${dos((b) => cuantos(P, b)[1])}${base ? ` · gente ${dos((b) => `${P.eco[b].pob} de ${P.eco[b].cupo}`)} · huertas ${dos((b) => huertas(P, b))} · pueblos ${dos((b) => P.pueblos.filter((p) => P.bando[p] === b).length)} · ${RECURSO.c}·${RECURSO.h}·${RECURSO.l} ${dos((b) => plata(P, b))}` : ''}`);
  console.log(`Cada cifra: ${cual(d, 0).n}, la persona / ${cual(d, 1).n}, la computadora.`); renglon(V.P);
  while (V.n < tope) {
    const P = V.P; if (!corta) for (; k < d.ordenes.length && d.ordenes[k].n <= P.n; k++) console.log(`       ${aHora(P.n).padStart(5)} ${orden(P, d.ordenes[k].o)}`);
    V.paso(); P.eventos.length = 0; while (M.length && M[0].n <= P.n) console.log(`     * ${aHora(M[0].n).padStart(5)} ${hito(d, M.shift(), P.mapa)}`);
    if (V.desvio && !dicho) { dicho = true; const v = V.desvio; console.log(`\n  !! Acá se separa de la que se jugó (${aHora(v.n)}): ${v.por === 'orden' ? `una orden que aquella vez se cumplió ahora no se puede (${v.no}): ${orden(P, v.o)}` : v.por === 'arranque' ? 'ya empieza distinta' : 'la huella de este minuto es otra'}. Lo que sigue no es lo que pasó.`); }
    if (P.n % K.MINUTO === 0) renglon(P);
  }
  const P = V.P; if (tope < d.n || val('--json')) {
    const E = [], gente = ['quieta', 'en marcha', 'peleando']; for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { const f = FICHA[P.tipo[i]]; E.push({ id: i, bando: P.bando[i], que: f.n, x: +P.x[i].toFixed(1), z: +P.z[i].toFixed(1), vida: `${Math.ceil(P.hp[i])}/${P.hpMax[i]}`, hace: f.edif ? (P.obra[i] < 1 ? `en obra, ${Math.floor(P.obra[i] * 100)} %` : f.clave === 'huerta' ? deHuerta(P, i) : (P.cola[i] ?? []).map((q) => `${q.k} ${Math.floor(q.t)}/${q.T} s${q.va === false ? ' (parado)' : ''}`).join(', ')) : f.clave === 'obr' ? haceObrero(P, i).toLowerCase() : gente[P.estado[i]] + (P.blanco[i] >= 0 && P.vivo[P.blanco[i]] ? ` a ${FICHA[P.tipo[P.blanco[i]]].n} ${P.blanco[i]}` : '') }); }
    if (tope < d.n) { console.log(`\nA los ${aHora(P.n)} (paso ${P.n}, huella ${P.huella()}):`); for (const b of [0, 1, 2]) { const L = E.filter((e) => e.bando === b); if (L.length) console.log(`\n${b < 2 ? cual(d, b).n : 'De nadie'}${b < 2 && base ? ` · ${JSON.stringify({ ...P.eco[b], historia: undefined, anillo: undefined })}` : ''}`); for (const e of L) console.log(`  ${String(e.id).padStart(4)} ${e.que.padEnd(12)} ${`(${e.x}, ${e.z})`.padEnd(18)} ${e.vida.padEnd(11)} ${e.hace}`); } }
    if (val('--json')) { writeFileSync(val('--json'), JSON.stringify({ partida: { ...d, ordenes: undefined }, paso: P.n, segundo: P.t, huella: P.huella(), cosas: E, cuentas: base ? P.eco.map((e) => ({ ...e, anillo: undefined })) : null, campos: P.campos?.map((q) => ({ q: q.q, max: q.max, k: q.k, clase: q.clase, g: q.g, lug: q.lug, seca: q.seca, huerta: q.huerta, baja: q.baja, x: q.x, z: q.z })), ordenes: d.ordenes.filter((o) => o.n <= P.n) }, null, 1)); console.log(`\nGuardado en ${val('--json')}`); }
  }
  console.log(V.desvio ? `\nNo coincide: se separó a los ${aHora(V.desvio.n)}.` : `\nCoincide con la que se jugó, ${tope < d.n ? 'hasta acá' : 'hasta la última cifra'}.`); return V.desvio ? 1 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = await cuenta(process.argv.slice(2)).catch((e) => { if (!e.dice) throw e; console.error(e.dice); return 2; });
