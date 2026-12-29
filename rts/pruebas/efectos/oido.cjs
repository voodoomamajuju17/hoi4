/** Mide el sonido sin parlantes. Uso: NODE_PATH=$(npm root -g) node oido.cjs [carpeta de salida] [muestras] [todo] [timbres]: con `todo`, cada arma sola en 1, 20 y 200; con `timbres`, sólo los tiros y la radio de las diez facciones, comparados */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const sale = process.argv[2] || '/tmp/efectos', rts = path.resolve(__dirname, '../..');
(async () => {
  fs.mkdirSync(sale, { recursive: true });
  require(path.join(rts, 'node_modules/esbuild')).buildSync({ entryPoints: [path.join(__dirname, 'oido.js')], bundle: true, format: 'iife', outfile: path.join(sale, 'oido.js'), logLevel: 'warning' });
  fs.writeFileSync(path.join(sale, 'oido.html'), '<!doctype html><meta charset=utf-8><script src=oido.js></script>');
  const b = await chromium.launch(), p = await b.newPage(), graba = async (n) => fs.writeFileSync(path.join(sale, n + '.wav'), Buffer.from(await p.evaluate('S.wav()'), 'base64')); let mal = 0;
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); p.on('pageerror', (e) => { mal++; console.log('[falla]', e.stack); });
  try {
    await p.goto('file://' + path.join(sale, 'oido.html')); await p.waitForFunction('window.listo');
    if (process.argv.includes('timbres')) {   // ninguna facción puede sonar más fuerte ni más chillona que las otras: sería una ventaja, o un castigo
      const { r, queda } = await p.evaluate('S.timbres()'), F = Object.keys(r), ids = Object.keys(r[F[0]]); if (queda.length) { mal++; console.log('NO quedó algo de las anteriores:', queda.join(' | ')); }
      for (const id of ids) { const v = F.map((f) => r[f][id]?.fuerte ?? NaN), m = [...v].sort((a, b) => a - b)[v.length >> 1], lejos = F.filter((f, i) => !(Math.abs(v[i] - m) <= 6)); if (lejos.length) mal++; console.log(lejos.length ? 'NO' : '  ', id.padEnd(18), F.map((f, i) => `${f} ${v[i].toFixed(1)}/${r[f][id]?.agudo.toFixed(0)}%`).join('  '), lejos.length ? `<< a más de 6 dB del medio: ${lejos}` : ''); }
      console.log(mal ? `${mal} mal` : `${ids.length} sonidos de ${F.length} facciones, parejos (dB más fuertes en 400 ms / % arriba de 2,5 kHz)`); return;
    }
    // fabricar no puede trabar el dibujo: se mira cada tarea del hilo principal, contando sólo el procesador que gastó ella (el reloj de pared también cuenta lo que le sacan los demás programas)
    await b.startTracing(p, { categories: ['toplevel', 'blink.user_timing', 'cppgc'] }); const H = await p.evaluate('S.hornea()'), Z = JSON.parse((await b.stopTracing()).toString()).traceEvents, hilo = Z.find((e) => e.name === 'horno'), peor = Math.max(...Z.filter((e) => e.tid === hilo.tid && e.pid === hilo.pid && e.ph === 'X' && /RunTask/.test(e.name)).map((e) => (e.tdur ?? 0) / 1000));
    const { hecho, ...R } = H; console.log('fabricar', JSON.stringify({ ...R, peorTarea: +peor.toFixed(1) })); console.log('  primeras:', Object.entries(hecho).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${v}`).join(' · '));
    const exige = (si, que) => { if (!si) { mal++; console.log('NO', que); } }, antes = (a, b) => Math.max(...a.map((k) => hecho[k])) < Math.min(...b.map((k) => hecho[k]));
    exige(peor < 12, `una tarea de ${peor.toFixed(1)} ms por fabricar sonidos`); exige(!H.faltan.length, 'faltan ' + H.faltan); exige(H.desde >= 0 && H.desde < H.ms * 0.6, `recién a los ${H.desde} ms ningún disparo queda mudo`);
    exige(antes(['boton', 'error', 'orden', 'radio_EFE_elige_fus', 'radio_EFE_mover_fus', 'radio_ASC_mover_fus', 'radio_EFE_atacar_tan'], ['fusil_EFE', 'canon_EFE', 'r_batalla', 'centro']) && antes(['atacan', 'base', 'pala', 'martillo'], ['r_viento', 'centro', 'victoria']), 'lo que contesta al que juega no sale primero'); exige(antes(['campana'], ['orden', 'fusil_EFE']), 'lo que se pide no se adelanta');
    { const m = await p.evaluate('S.apurado()'); exige(!m, 'pidiendo el Centro antes de tiempo: ' + m); }
    { const m = await p.evaluate('S.mudos()'); exige(!m.length, 'quedan mudos: ' + m); }
    if (process.argv.includes('muestras')) console.log(JSON.stringify(await p.evaluate('S.muestras()'), null, 1));
    const G = await p.evaluate("S.golpes(['fusil_EFE','fusil_ASC','ametralla_EFE','ametralla_ASC','canon_EFE','canon_ASC','cohete','reviento','chapazo','terrazo','explota'])"), quiero = { fusil_EFE: 3, fusil_ASC: 3, ametralla_EFE: 2, ametralla_ASC: 2 };
    for (const q in G) { const bien = !quiero[q] || G[q].golpes === quiero[q]; if (!bien) mal++; console.log(bien ? '  ' : 'NO', q.padEnd(14), 'golpes', G[q].golpes, 'cae 20 dB en', G[q].cae20, 's', process.argv.includes('muestras') ? G[q].env : ''); }
    const U = await p.evaluate('S.uis()'), tabla = (T) => { for (const q in T) console.log('  ' + q.padEnd(22), 'pico', T[q].pico, ' fuerte', T[q].fuerte, ' agudo', T[q].agudo + ' %', ' dura', T[q].dura + ' s'); }; console.log('avisos'); tabla(U); await graba('interfaz');
    const B = await p.evaluate('S.base()'); console.log('la base'); tabla(B);
    const F = await p.evaluate('S.faena()'), F1 = await p.evaluate('S.faena(true)'); await graba('faena'); console.log('base tranquila, 20 obreros', JSON.stringify(F), '\n  sin el viento', JSON.stringify(F1));
    // lo que se repite toda la partida no puede ser fuerte ni agudo; las alarmas y el final, sí tienen que atravesar
    const pide = (si, que) => { if (!si) { mal++; console.log('NO', que); } };
    for (const q of ['pala', 'martillo', 'bulto']) { pide(B[q].fuerte < -38 && B[q].fuerte > -62, `${q}: se tiene que oír apenas`); pide(B[q].agudo < 6, `${q}: agudo`); } pide(F1.rms < -36, 'el trabajo de 20 obreros es demasiado fuerte'); pide(F1.agudo < 12, 'la base tranquila es aguda');
    for (const q of ['lista', 'levantado', 'llega', 'plata', 'cupo', 'edificio']) pide(U[q].agudo < 12 && U[q].fuerte < U.base.fuerte - 5, `${q}: suena de más al lado de una alarma`);
    pide(B['cae Centro'].fuerte > B['cae fábrica'].fuerte + 2 && B['cae fábrica'].fuerte > B['cae depósito'].fuerte, 'los derrumbes no crecen con el edificio'); pide(B['cae Centro'].dura > 4, 'el Centro se apaga muy rápido'); for (const T of [U, B]) for (const q in T) pide(T[q].pico < -0.1, `${q}: satura`);
    for (const t of process.argv.includes('todo') ? ['fus', 'exp', 'at', 'tan', null] : [null]) for (const n of [1, 20, 200]) { const r = await p.evaluate(([n, t]) => S.armas(n, t), [n, t]); console.log((t ?? 'mezcla').padEnd(7), String(n).padStart(3), 'armas', JSON.stringify(r)); if (r.pico > -0.1 || r.recortes) { mal++; console.log('  SATURA'); } if (!t) await graba('batalla' + n); }
    for (const d of [40, 160]) console.log('mezcla  200 armas a', d, 'm', JSON.stringify(await p.evaluate((d) => S.armas(200, null, { dist: d }), d)));
    console.log('guion', JSON.stringify(await p.evaluate('S.guion()'))); await graba('guion');
  } finally { await b.close(); }
  process.exit(mal ? 1 : 0);
})();
