/**
 * Los tres barcos de guerra en el mando (plan/AGUA.md, parte 3): las cartas y las teclas del Astillero, elegirlos, mandarlos, lo que dice el panel, y que el Submarino escondido del otro no se pueda ni elegir, ni apuntar, ni ver en el radar. Lo del Pesquero y cruzar está en mar.mjs.
 *   node pruebas/mando/flota.mjs [--rapida]        TOMAS=/una/carpeta: además deja capturas
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Partida } from '../../src/nucleo/partida.js';
import { arma as mapaDe } from '../../src/nucleo/mapas.js';
import '../../src/nucleo/estratega.js';
import { TIPOS, UNI, REC } from '../../src/nucleo/datos.js';
import { SACA, teclaDe, da, esBarco, POR } from '../../src/mando/fichas.js';
import { Seleccion } from '../../src/mando/seleccion.js';
import { CONSEJOS } from '../../src/mando/consejos.js';
import { LUGAR } from '../../src/mando/mapas.js';
import { arma as cartelFinal } from '../../src/mando/final.js';

let mal = 0, bien = 0; const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, igual = (que, a, b) => ve(que, JSON.stringify(a) === JSON.stringify(b), { salio: a, esperaba: b });
const M = mapaDe('estrecho', 1), nueva = () => { const P = new Partida({ mapa: M, semilla: 3, modo: 'base' }).arranca(); for (const k of REC) P.eco[0].r[k] += 5000; return P; }, sano = (t) => typeof t === 'string' && t.length > 8 && !/undefined|NaN|null|\[object/.test(t), K3 = ['esc', 'sub', 'cru'];

/* ------------------------------------------------ en node */
igual('las letras de los cuatro del Astillero no se pisan', SACA.astillero.map(teclaDe), ['R', 'E', 'T', 'F']);
for (const k of K3) { const P = nueva(); P.eco[0].et = 3; const a = P.crea(0, 'astillero', -266, -71); P._listas(); const f = da(k, P.eco[0], P.tipo[a]); ve(`${k}: es un barco, tiene nombre y la carta dice para qué sirve`, esBarco(k) && sano(f.hace) && sano(f.mas) && !!POR[k], f); ve(`${k}: y contra qué va y qué le gana`, sano(f.gana ?? f.mas), f); }
ve('la tarjeta del mapa cuenta que hay barcos de guerra', /barcos de guerra/.test(LUGAR.estrecho.que) && !/todav/.test(LUGAR.estrecho.que));
{ // con qué ojos se mira: el escondido del otro no se elige ni se mira; el propio sí; en una repetición, cualquiera
  const P = nueva(), mio = P.crea(0, 'sub', -230, -210), de = P.crea(1, 'sub', -200, -230); P._listas(); P.paso(); const S = new Seleccion(P, { bando: 0, tipos: TIPOS }), R = new Seleccion(P, { bando: -1, tipos: TIPOS });
  igual('el mío lo veo, el del otro no, y mirando se ven los dos', [S.ve(mio), S.ve(de), R.ve(mio), R.ve(de)], [true, false, true, true]); S.pon([de]); igual('no se puede elegir', S.lista(), []); S.pon([mio]); igual('el mío sí', S.lista(), [mio]);
}
{ // los consejos nuevos
  const c = (k) => CONSEJOS.find((q) => q.k === k), P = nueva(), v = P.crea(0, 'cru', -230, -210), s = P.crea(1, 'sub', -200, -220); P._listas(); P.paso(); igual('sin que pase nada, los de la flota se callan', ['escondido', 'crucero'].map((k) => c(k).mira(P, 0)), [null, null]);
  for (let k = 0; k < 20 * 20 && !(P.golpeT[v] > 0); k++) { P.paso(); P.eventos.length = 0; } P.oculto[s] = 1; const t = c('escondido').mira(P, 0); ve('te hunde uno que no se ve: el consejo dice con qué se lo encuentra', sano(t?.t ?? '') && /Escolta/.test(t.t), t);
}
{ const P = nueva(); P.eco[0].hechas.esc = 3; (P.eco[0].perdidas ??= {}).esc = 1; P.fin = { gana: 0, por: 'centro' }; const h = cartelFinal(P, ['EFE', 'ASC'], false); ve('el cartel del final cuenta los barcos de guerra, y los que se perdieron', /En el mar/.test(h) && /<b>3<\/b> barcos de guerra<small>perdió uno/.test(h)); }

/* ------------------------------------------------ pantalla */
let chromium; if (!process.argv.includes('--rapida')) try { chromium = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright').chromium; } catch { console.log('Sin Playwright: se saltean las pruebas de pantalla.'); }
if (chromium) {
  const { sirve } = await import('./servir.mjs'), web = await sirve({ puerto: 20000 + Math.floor(Math.random() * 40000), sale: (await import('node:os')).tmpdir() + '/rts-mando-flota' }), nav = await chromium.launch(), T = process.env.TOMAS;
  try {
    const p = await nav.newPage({ viewport: { width: 1280, height: 720 } }), errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    const e = (f, a) => p.evaluate(f, a), cuadros = (n = 2) => e((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), n), Mo = p.mouse, K = p.keyboard, toma = (n) => T && p.screenshot({ path: `${T}/flota-${n}.png` });
    const ult = (n = 1) => e((n) => J().ordenes.slice(-n).map(({ t, b, ids, ...o }) => ({ ...o, cuantos: ids?.length })), n), cuantas = () => e(() => J().ordenes.length), cursor = () => e(() => Object.keys(CURSOR).find((k) => CURSOR[k] === J().entrada._c) ?? ''), avisos = () => e(() => [...document.querySelectorAll('.avisos > *')].map((a) => a.textContent.trim()));
    const sobre = async (x, z) => { const q = await e(([x, z]) => { const { camara, mapa } = J(); camara.va(x, z, { ya: true, dist: 95 }); camara.actualiza(0); const q = camara.pantalla(x, mapa.alto(x, z), z); return [q.x, q.y]; }, [x, z]); await cuadros(2); await Mo.move(q[0] + 3, q[1] + 3); await Mo.move(q[0], q[1]); await cuadros(3); return q; }, clic = async (x, z, o) => { const q = await sobre(x, z); await Mo.click(q[0], q[1], o); await cuadros(2); }, texto = (s) => e((s) => document.querySelector(s)?.textContent ?? '', s);
    await p.goto(web.url + '?mapa=estrecho'); await p.waitForFunction(() => window.J); await e((ciego) => { window.CIEGO = ciego; window.QUIETOS = 1; J().motor.escalaAuto = false; J().motor.escala = 0.35; }, !T);
    await e(() => { const j = J(); j.hud.ultima = 'partida'; j.hud.aj.guia = 'no'; j.hud.aj.consejos = 'no'; j.hud.cb.alEmpezar({ juego: 'base', modo: 'partida', bando: 'EFE', rival: 'ASC', nivel: 2, ejercito: {} }); }); await p.waitForFunction(() => J().P); await cuadros(3);
    const A = await e(() => { const { P } = J(); Object.assign(P.eco[0].r, { c: 5000, h: 5000, l: 5000 }); const a = P.crea(0, 'astillero', -266, -71); P._listas(); P.eco[0].et = 3; P.eco[0].cupo = 60; for (let k = 0; k < 6; k++) P.paso(); P.eventos.length = 0; return { i: a, x: P.x[a], z: P.z[a] }; }); await cuadros(2);

    /* sacarlos */
    await clic(A.x, A.z); await cuadros(4); igual('el Astillero: cuatro cartas con su letra', await e(() => [...document.querySelectorAll('.elegido .carta')].map((c) => c.dataset.k + ' ' + c.querySelector('kbd').textContent)), ['pesq R', 'esc E', 'sub T', 'cru F']); igual('y todo entra', await e(() => FUERA()), []); await toma('astillero');
    for (const [t, k] of [['e', 'esc'], ['t', 'sub'], ['f', 'cru']]) { await K.press(t); await cuadros(1); const o = (await ult())[0]; igual(`${t.toUpperCase()} encarga ${k}`, [o.q, o.k], ['producir', k]); }

    /* elegirlos y mandarlos */
    const B = await e(() => { const { P } = J(), v = ['esc', 'sub', 'cru'].map((k, q) => P.crea(0, k, -245 + q * 14, -215)), c = P.crea(1, 'cru', -190, -240), s = P.crea(1, 'sub', -215, -170); P._listas(); for (const i of [...v, c, s]) { P.orden(P.bando[i], { q: 'guardia', ids: [i] }); P.cd[i] = 1e9; } P.paso(); P.eventos.length = 0; const l = (i) => ({ i, x: P.x[i], z: P.z[i], oc: P.oculto[i] }); return { v: v.map(l), c: l(c), s: l(s) }; }); await cuadros(2);
    for (const [q, k] of [[0, 'Escolta'], [1, 'Submarino'], [2, 'Crucero']]) { await K.press('Escape'); await clic(B.v[q].x, B.v[q].z); await cuadros(4); ve(`un clic elige ${k}, con su panel`, (await e(() => J().seleccion.lista())).join() === String(B.v[q].i) && (await texto('.elegido')).includes(k), [await e(() => J().seleccion.lista().map(TIPO)), await texto('.elegido')]); igual(`el panel de ${k} entra`, await e(() => FUERA()), []); await toma(k); if (q === 1) ve('el Submarino dice si está escondido', /Escondido/.test(await texto('.elegido')), await texto('.elegido')); }
    igual('tienen los verbos de pelear: avanzar, guardia y parar', await e(() => ['avanzar', 'guardia', 'parar'].map((q) => !!document.querySelector(`.ordenes [data-q="${q}"],.ordenes [data-a="${q}"]`))), [true, true, true]);
    await e((v) => J().seleccion.pon(v), B.v.map((q) => q.i)); await cuadros(3); await toma('tres'); await sobre(B.c.x, B.c.z); igual('sobre un Crucero del otro, el cursor de atacar', await cursor(), 'atacar'); await Mo.click(...(await sobre(B.c.x, B.c.z)), { button: 'right' }); await cuadros(2); igual('y el clic derecho lo ataca', await ult().then(([o]) => [o.q, o.blanco, o.cuantos]), ['atacar', B.c.i, 3]);

    /* el escondido del otro */
    igual('el Submarino del otro está escondido', B.s.oc, 1); await sobre(B.s.x, B.s.z); igual('pasar por encima no dice nada: el cursor es el del agua', [await cursor(), await e((i) => J().entrada.sobre === i, B.s.i)], ['mover', false]); await Mo.click(...(await sobre(B.s.x, B.s.z)), { button: 'right' }); await cuadros(2); igual('el clic derecho ahí navega, no ataca', (await ult())[0].q, 'mover');
    await K.press('Escape'); await clic(B.s.x, B.s.z); igual('y con un clic no se lo mira', await e((i) => [J().seleccion.n, J().seleccion.mira === i], B.s.i), [0, false]);
    await e((i) => { const { P } = J(); P.oculto[i] = 0; P.delata[i] = P.t + 6; }, B.s.i); await clic(B.s.x, B.s.z); ve('en cuanto queda a la vista, sí', await e((i) => J().seleccion.mira === i, B.s.i), await e((i) => { const { P, seleccion } = J(); return [seleccion.mira, seleccion.n, P.vivo[i], P.oculto[i], P.x[i], P.z[i]]; }, B.s.i)); await e((i) => { const { P } = J(); P.oculto[i] = 1; P.delata[i] = 0; }, B.s.i); await cuadros(6); ve('y si se vuelve a esconder, se deja de mirar', await e((i) => J().seleccion.mira !== i, B.s.i));

    /* avisos y ayuda */
    const dice = async (ev) => { await e((ev) => { const h = J().hud; for (const a of [...h.lista]) h._quita(a); h.evento(ev); }, ev); await cuadros(2); return (await avisos()).join(' | '); };
    igual('aviso: Submarino a la vista', await dice({ q: 'avista', id: B.s.i, bando: 1, si: 1 }), 'Submarino a la vista'); igual('del propio, o cuando se esconde, nada', [await dice({ q: 'avista', id: B.v[1].i, bando: 0, si: 1 }), await dice({ q: 'avista', id: B.s.i, bando: 1, si: 0 })], ['', '']);
    const g0 = await e((i) => { const { P } = J(); P.golpeT[i] = P.t; return [P.x[i], P.z[i]]; }, B.v[0].i); igual('aviso: atacan a tus barcos', await dice({ q: 'aviso', clase: 'atacan', bando: 0, x: g0[0], z: g0[1] }), 'Atacan a tus barcos');
    await K.press('F1'); await cuadros(3); ve('F1 trae «El mar», con las cuatro letras del Astillero', /El mar/.test(await e(() => document.body.innerText)) && await e(() => [...document.querySelectorAll('kbd')].map((k) => k.textContent).join(' ').includes('R E T F')), await e(() => [...document.querySelectorAll('h3,h4')].map((h) => h.textContent))); igual('y entra en la pantalla', await e(() => FUERA()), []); await toma('ayuda'); await K.press('Escape');
    igual('y la página no se quejó', errores, []);
  } finally { await nav.close(); web.cierra(); }
}
console.log(mal ? `\n  la flota en el mando: ${mal} mal, ${bien} bien` : `  la flota en el mando: ${bien} bien`); process.exitCode = mal ? 1 : 0;
