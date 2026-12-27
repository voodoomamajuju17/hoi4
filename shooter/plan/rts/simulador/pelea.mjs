/** Una batalla entera, máquina contra máquina: base, cosecha, convoy, olas, superarma, retirada. Sin nada de node: la usa también la página. */
import { Partida, TIPOS, azar } from './motor.mjs'; import { BATALLON, CONVOY, CAJA, SUPER, RELOJ_CAPITAL, MANDO, MANDO_ANARQUIA, LITIO, FUGA, LIMITE, BESTIA_DESDE, RINDE } from './datos.mjs';
const ORDEN = ['tan', 'inf', 'mot', 'art', 'avi', 'uni'];
/** El convoy que arma la máquina: alterna para no traer todo lo mismo junto; la bestia nunca antes del minuto 4. */
export function convoy(E) { const q = { ...E }, L = []; for (let g = 0; g < 12; g++) for (const k of ORDEN) if (q[k] > 0 && k !== 'uni') { q[k]--; L.push(k); } const C = L.map((u, i) => ({ u, t: i < CONVOY.ya ? 0 : (i - CONVOY.ya + 1) * CONVOY.cada })); if (E.uni) C.push({ u: 'uni', t: Math.max(BESTIA_DESDE, L.length ? C.at(-1).t : 0) }); return C.sort((a, b) => a.t - b.t); }
const PLAN = { a: ['usina', 'refi', 'cuartel', 'fabrica', 'refi', 'radar', 'nido', 'canon', 'lab', 'super', 'fabrica', 'pista'], d: ['usina', 'refi', 'cuartel', 'fabrica', 'canon', 'refi', 'nido', 'radar', 'canon', 'lab', 'super', 'fabrica'] };
/** La batalla, de a un segundo por vez: así la página la puede jugar sin trabarse. */
export function* segundos(E, D, o = {}) {
  // cada semilla es otro general y otro lugar: cuándo sale, con cuánto, qué le gusta fabricar, cuánto tarda en decidir
  const z = azar((o.s ?? 1) * 7919), en = (a, b) => a + (b - a) * z(), P = new Partida({ semilla: o.s ?? 1, largo: o.largo ?? en(440, 560) }), i = o.i ?? Math.floor(en(0, 5));
  const gen = () => ({ gusta: { tan: en(2, 4), exp: en(.5, 2), art: en(.4, 1.6) }, gInf: { fus: en(3, 6), at: en(2, 4) }, demora: en(3, 9) }), cambia = (L) => { const M = [...L]; if (z() < .4) { const a = M.indexOf('radar'), b = M.lastIndexOf('refi'); if (a > 0 && b > 0) [M[a], M[b]] = [M[b], M[a]]; } if (z() < .3) M.splice(M.indexOf('lab'), 0, 'canon'); return M; };
  const A = P.bando(0, { ...gen(), plan: cambia(PLAN.a), tOla: en(170, 300), umbral: en(3500, 7000), apura: true, pide: en(.95, 1.25), tope0: en(420, 540), caja: CAJA.ataca, ...o.A }), B = P.bando(1, { ...gen(), plan: cambia(PLAN.d), tOla: en(240, 420), umbral: en(4500, 8000), caja: D.cap ? CAJA.capital : CAJA.defiende, contra: true, ...o.B });
  const nE = TIPOS.reduce((s, k) => s + (E[k] ?? 0), 0), nB = TIPOS.reduce((s, k) => s + (D[k] ?? 0), 0); if (o.A?.tope == null) A.tope = MANDO.base + MANDO.por * nE; if (o.B?.tope == null) B.tope = MANDO.base + MANDO.por * nB; B.obras = 2 * (D.bun ?? 0) + (D.aa ?? 0) + (D.cap ? 1 : 0); if (D.ana) { B.sinInd = true; B.quieto = true; B.$ = CAJA.anarquia; B.tope = MANDO_ANARQUIA + MANDO.por * nB; B.plan = ['usina', 'refi', 'cuartel', 'nido', 'nido']; }
  A.sale = { x: A.base.x - 45, y: 0 }; B.sale = { x: B.base.x + 45, y: 0 };
  if (!o.sinPatio) P.edif(0, 'patio', true, A.base.x, 0); A.convoy = convoy(E); if (A.convoy.length) A.tOla = Math.max(A.tOla, A.convoy.at(-1).t + 15); if (o.sinPatio) { A.$ = 0; A.convoy.forEach((c) => (c.t = 0)); }
  for (const k of ['patio', 'usina', 'refi', 'cuartel']) P.edif(1, k);
  const fabrica = D.fab && P.edif(1, 'fabrica');       // la fábrica del territorio ya está en pie (y se captura)
  if (D.cap) { P.edif(1, 'usina'); P.edif(1, 'usina'); P.edif(1, 'radar'); P.edif(1, 'super'); if (!D.sinFuerte) P.edif(1, 'fuerte', true, B.base.x - 40, 0); B.carga = SUPER.carga - RELOJ_CAPITAL; }
  const deMapa = []; for (let j = 0; j < (D.bun ?? 0); j++) deMapa.push([P.edif(1, 'canon'), P.edif(1, 'nido')]); if (D.bun) P.edif(1, 'usina'); const antis = []; for (let j = 0; j < (D.aa ?? 0); j++) antis.push(P.edif(1, 'anti'));
  for (const k of TIPOS) for (let j = 0; j < (D[k] ?? 0); j++) for (const u in BATALLON[k]) for (let m = 0; m < BATALLON[k][u]; m++) P.une(1, u, B.base.x - 45 + P.rnd() * 20, (P.rnd() - .5) * 80, true);
  for (const S of [A, B]) { P.campo(S.base.x - S.sx * 45, 40, LITIO.casa); P.campo(S.base.x - S.sx * 25, -100, LITIO.casa); } const med0 = LITIO.medio + LITIO.porIndustria * i; P.campo(0, -70, med0, i >= 3 ? 2 : 1); P.campo(0, 70, med0, 1);
  let gana = null, foto = {}, pico = 0;
  while (P.t < LIMITE + FUGA + 5) {
    P.paso(); const n = P.t * 4 % 4; if (n) continue; yield; pico = Math.max(pico, P.U.length); for (const m of [300, 600, 900]) if (P.t === m) foto[m] = [0, 1].map((j) => P.U.filter((u) => u.i === j && u.d.arma).length);
    const pa = P.produce(0) || A.convoy.length || (o.sinPatio && P.valor(0) > 0), pb = P.produce(1);
    for (const S of [A, B]) if (!S.fuga) { const v = P.valor(S.i), w = P.valor(1 - S.i), muro = RINDE.muro * P.B.reduce((s, b) => s + (b.i !== S.i && b.def ? b.E.$ : 0), 0); if (!(S.i ? pb : pa) || (!S.convoy.length && (S === A ? S.fallo && v < (w + muro) * RINDE.ataca : !o.sinRinde && P.t > RINDE.desde && w > RINDE.con && v < w * RINDE.defiende))) { S.fuga = true; S.tf = P.t; S.cola = { edi: null, def: null, inf: null, veh: null, air: null }; } }
    if (P.t >= Math.min(o.ret ?? LIMITE, LIMITE) && !A.fuga && !B.fuga) { A.fuga = true; A.tf = P.t; A.cola = { edi: null, def: null, inf: null, veh: null, air: null }; }
    const f = A.fuga ? A : B.fuga ? B : null; if (f && (P.t - f.tf > FUGA || !P.U.some((u) => u.i === f.i && u.tr))) { gana = 1 - f.i; break; }
  }
  if (gana == null) gana = 1;
  const cta = (S, E, g) => { const r = {}; for (const k of TIPOS) { const n = E[k] ?? 0; if (!n) { r[k] = 0; continue; } let v = 0, t = 0; for (const u in BATALLON[k]) { const N = BATALLON[k][u] * n; const viv = g ? P.U.filter((x) => x.i === S.i && x.tr && x.k === u).length : (S.vuelven?.[u] ?? 0) + (S.fuga ? P.U.filter((x) => x.i === S.i && x.tr && x.k === u && Math.abs(x.x - S.sale.x) < 60).length : 0); t += N; v += g ? viv + (N - viv) / 2 : viv; } r[k] = Math.min(n, Math.ceil(n * v / t - .5 + (g && S === B ? 1e-9 : -1e-9))); } if (g && !TIPOS.some((k) => r[k]) && TIPOS.some((k) => E[k])) r.inf = 1; return r; };
  const noVino = {}; for (const c of A.convoy) noVino[c.u] = (noVino[c.u] ?? 0) + 1; const EV = {}; for (const k of TIPOS) EV[k] = (E[k] ?? 0) - (noVino[k] ?? 0); const qa = cta(A, EV, gana === 0); for (const k in noVino) qa[k] += noVino[k];
  const sum = (x) => TIPOS.reduce((s, k) => s + (x[k] ?? 0), 0);
  const pie = (b) => b.hp > 0, obras = { bun: deMapa.filter((x) => x.every(pie)).length, aa: antis.filter(pie).length, fab: fabrica && pie(fabrica) ? 1 : 0 };   // lo que vino del mapa y sigue entero; un búnker se pierde si cae su cañón o su nido
  return { obras, patio: P.tiene(1, 'patio'), gana: gana === 0, t: P.t, limite: P.t >= LIMITE, nA: sum(E), nD: sum(D), qA: sum(qa), qD: sum(cta(B, D, gana === 1)), hechasA: A.nhechas, hechasD: B.nhechas, traidoA: A.valorTraido, hechoA: A.valorHecho, traidoD: B.valorTraido, hechoD: B.valorHecho, foto, pico, tiroA: A.t1.tiro ?? null, tiroD: B.t1.tiro ?? null, tanqueA: A.t1.tan, olas: A.olas, oleada: A.t1.ola ?? null, fuga: A.fuga ? 1 : B.fuga ? 2 : 0, cosA: A.cosechado, cosD: B.cosechado, medio: P.campos.slice(4).reduce((s, c) => s + 1 - c.q / c.max, 0) / 2, casa: P.campos.slice(0, 2).reduce((s, c) => s + 1 - c.q / c.max, 0) / 2, porA: qa, porD: cta(B, D, gana === 1), topeA: A.tope, lleno: A.lleno ?? null };
}
export function pelea(E, D, o) { const g = segundos(E, D, o); let r; while (!(r = g.next()).done); return r.value; }
