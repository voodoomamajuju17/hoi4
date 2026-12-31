/**
 * Una facción de mentira, ESC: la común con un escudo que sólo sirve de frente, como la legión de Roma (plan/facciones/FACCIONES.md, hoja NRE, regla 2). No está en `src/` y no se juega nunca: es la vara para saber si la computadora aprendió a entrar por dos lados.
 * De frente, en 120 grados, a su tropa parada le entran dos tercios de las balas, los cohetes y los cañonazos; de costado y de atrás, y lo que explota, todo. Mira hacia el que más vale a menos de 60 m, y girar más de 45 grados la deja tres segundos sin escudo.
 * `ESC` pide que le entren por dos lados (`trato.puntas`: 2); `ESF` es la misma, y no avisa: así el otro va de frente.
 * `duelo` es una pelea armada a mano: la computadora tiene que entrarle a un pueblo ajeno con gente plantada adentro. Entera, con su economía y todo, se mide con tools/cruces.mjs --con pruebas/propio/escudo.mjs.
 *   node pruebas/propio/escudo.mjs 90 1.1        90 duelos contra la común y contra la del escudo, por uno y por dos lados; adentro del pueblo hay 1,1 veces lo que tiene el que ataca
 */
import { LEYES } from '../../src/nucleo/propio/index.js'; import { COMUN, congela } from '../../src/nucleo/propio/comun.js'; import { quieta } from '../../src/nucleo/propio/reglas.js'; import { F } from '../../src/nucleo/datos.js'; import * as Cuentas from '../../src/nucleo/cuentas.js';
import { Partida } from '../../src/nucleo/partida.js'; import { estepa } from '../../src/nucleo/mapa.js'; import '../../src/nucleo/estratega.js'; import { fileURLToPath } from 'node:url';
export const ESCUDO = { entra: 2 / 3, medio: Math.PI / 3, mira: 60, gira: Math.PI / 4, abre: 3 };
const TAPA = new Set(['bala', 'cohete', 'perforante']), vuelta = (a) => { const v = Math.abs(a) % (2 * Math.PI); return v > Math.PI ? 2 * Math.PI - v : v; };
const lleva = (P, i) => F.arma[P.tipo[i]] && F.clase[P.tipo[i]] < 2;
const escudo = (clave, puntas) => congela({
  ...COMUN, clave,
  arranca(P, b, vez, con) { if (!vez) Object.assign(P.propio[b], { frente: new Float32Array(1024), desde: new Float32Array(1024), quien: new Uint16Array(1024) }); COMUN.arranca(P, b, vez, con); },
  /** Para dónde mira cada uno. */
  segundo(P, b) {
    COMUN.segundo(P, b); const X = P.propio[b], o = 1 - b; for (let a = 0; a < P.cuantas[b]; a++) {
      const i = P.lista[b][a]; if (!lleva(P, i)) continue; let m = -1, w = 0; for (let k = 0; k < P.cuantas[o]; k++) { const e = P.lista[o][k]; if (P.fuera[e] || !F.arma[P.tipo[e]]) continue; const d2 = Cuentas.cuad(P.x[e] - P.x[i]) + Cuentas.cuad(P.z[e] - P.z[i]); if (d2 > ESCUDO.mira * ESCUDO.mira) continue; const v = F.precio[P.tipo[e]] + 1 / (1 + d2); if (v > w) { w = v; m = e; } }
      const f = m < 0 ? P.giro[i] : Cuentas.atan2(P.x[m] - P.x[i], P.z[m] - P.z[i]); if (X.quien[i] !== P.gen[i]) { X.quien[i] = P.gen[i]; X.desde[i] = 0; } else if (vuelta(f - X.frente[i]) > ESCUDO.gira) X.desde[i] = P.t + ESCUDO.abre; X.frente[i] = f;
    }
  },
  golpe(P, b, v, g) { const i = g.e, X = P.propio[b]; if (P.bando[i] !== b || !TAPA.has(g.arma) || !lleva(P, i) || !quieta(P, i) || X.quien[i] !== P.gen[i] || X.desde[i] > P.t) return v; return vuelta(Cuentas.atan2(g.x0 - P.x[i], g.z0 - P.z[i]) - X.frente[i]) < ESCUDO.medio ? v * ESCUDO.entra : v; },
  trato() { return { puntas, abierto: false, congente: 0, esperaHasta: 0, noEntrar: [] }; },
});
LEYES.ESC = escudo('ESC', 2); LEYES.ESF = escudo('ESF', 1);

const TROPAS = [{ fus: 8, at: 5, exp: 4, tan: 3 }, { fus: 12, at: 4, exp: 2, tan: 4 }, { fus: 6, at: 6, exp: 6, tan: 2 }], mapas = [];
/** `ley`: la del que está adentro · `puntas`: por cuántos lados entra el que ataca · `mas`: cuánta gente hay adentro por cada uno que ataca · `ataca`: su tropa, si no es una de las tres de siempre · `mira(P, E)`: una vez por paso. Nadie se retira: se cuenta lo que queda de cada uno, de 0 a 1. */
export function duelo(ley, puntas, s, { mas = 1.1, max = 170, ataca = TROPAS[(s % 7) % 3], arma = null, mira = null } = {}) {
  const P = new Partida({ mapa: (mapas[s % 3] ??= Object.assign(estepa(1 + (s % 3)), { lugares: [] })), semilla: s * 31 + 7, bandos: [{ fac: 'XXX' }, { fac: ley }], modo: 'base', propio: 1 }).arranca({ obreros: 0, caja: { c: 0, h: 0, l: 0 } }); P.n = 12000; P.t = 600; const p = P.pueblos[Math.floor(s / 3) % 5], x = P.x[p], z = P.z[p], B = P.mapa.bases[0], l = Math.hypot(B.x - x, B.z - z), u = Math.min(1, 220 / l), N = P.nav;
  const junto = (b, tropa, cuanto, x, z, abre) => { const L = []; for (const k in tropa) for (let n = Math.round(tropa[k] * cuanto); n > 0; n--) for (let v = 0; v < 40; v++) { const a = x + P.azar.entre(-abre, abre), c = z + P.azar.entre(-abre, abre), q = N.celdaDe(a, c); if (N.libre[1][q] && N.zona[1][q] === N.mayor[1]) { L.push(P.crea(b, k, a, c, 0)); break; } } return L; };
  P.cambiaPueblo(p, 1); const E = P.computadora(0, { nivel: 2 }); Object.assign(E.m, { puntas, flaco: 0, vuelve: 0, salva: 0 }); const D = junto(1, TROPAS[(s % 7) % 3], mas, x, z, 14), A = junto(0, ataca, 1, x + (B.x - x) * u, z + (B.z - z) * u, 20); P.orden(1, { q: 'guardia', ids: D });
  const val = (L) => L.reduce((v, i) => v + (P.vivo[i] ? (F.precio[P.tipo[i]] * P.hp[i]) / P.hpMax[i] : 0), 0), a = val(A), d = val(D); let va = false; E.grueso = function () { if (!va) { va = true; this.va(this.main, this.aPueblo(p), this.suma(this.main.ids)); } }; arma?.(P, E);
  while (P.t < 600 + max && !P.fin) { P.paso(); P.eventos.length = 0; if (mira?.(P, E)) break; if (val(A) < 0.05 * a || val(D) < 0.05 * d) break; } return { mio: val(A) / a, suyo: val(D) / d, t: P.t - 600, hizo: E.hizo };
}
/** Los mismos duelos, por uno y por dos lados: cuántos gana cada vez, y cuánto mejor sale por dos, de a pares, con su error. */
export function compara(ley, n, con) {
  const [U, D] = [1, 2].map((puntas) => Array.from({ length: n }, (_, s) => duelo(ley, puntas, s + 1, con))), dif = D.map((r, k) => r.mio - r.suyo - (U[k].mio - U[k].suyo)), m = dif.reduce((a, b) => a + b, 0) / n, e = 1.96 * Math.sqrt(dif.reduce((a, b) => a + (b - m) * (b - m), 0) / n / n), gana = (L) => L.filter((r) => r.mio > r.suyo).length;
  return { n, uno: gana(U), dos: gana(D), mejor: m, error: e, juntas: D.reduce((a, r) => a + r.hizo.dos, 0) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const ley of ['COMUN', 'ESF']) { const n = +(process.argv[2] ?? 60), mas = +(process.argv[3] ?? 1.1), c = compara(ley === 'COMUN' ? 'XXX' : ley, n, { mas }); console.log(`${ley === 'COMUN' ? 'sin escudo' : 'con escudo'}, adentro hay ${mas}: por un lado gana ${c.uno} de ${n}; por dos, ${c.dos}; en lo que queda, ${(100 * c.mejor).toFixed(1)} puntos a favor de entrar por dos (± ${(100 * c.error).toFixed(1)}). Entraron juntas ${c.juntas} veces`); }
