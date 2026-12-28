/** Grupos: cruzar el campo entero, pasar por un hueco de 3 m, cruzarse de frente, y quedarse quietos al llegar. `node pruebas/cruce.mjs 3`: el triple de semillas (tarda minutos). */
import { Partida, estepa, pon, cuantos, andando, tiembla, vale, resumen, MEZCLA } from './base.mjs';
import { muro, revuelto, llano } from './campo.mjs';
import { Azar } from '../src/nucleo/azar.js';
import { despliega } from '../src/despliegue.js';
const N = Object.values(MEZCLA).reduce((a, b) => a + b), VECES = Math.max(1, +process.argv[2] || 1);
function cruza(nombre, mapa, semilla, q, A, B, tope) {
  const P = new Partida({ mapa, semilla }), ids = pon(P, 0, A.x, A.z, Math.atan2(B.x - A.x, B.z - A.z)); P.orden(0, { q, ids, x: B.x, z: B.z }); while (P.t < tope && andando(P, ids)) P.paso();
  const t = P.t, n = cuantos(P, ids, B.x, B.z, 34), m = (P.paso(), tiembla(P, ids, 6), tiembla(P, ids, 10)); return { n, t, m, ok: n >= N - 2 && t < tope && m < 1 };
}
function serie(nombre, corre, S = 3) {
  S *= VECES; let peor = N, t = 0, m = 0, ok = true; for (let s = 1; s <= S; s++) { const r = corre(s); peor = Math.min(peor, r.n); t = Math.max(t, r.t); m = Math.max(m, r.m); ok &&= r.ok; if (!r.ok) console.log(`       semilla ${s}: llegan ${r.n}, ${r.t.toFixed(0)} s, se mueve ${r.m.toFixed(2)} m`); }
  vale(ok, `${nombre}, ${S} semillas: llegan ${peor} o más de ${N}, la más lenta en ${t.toFixed(0)} s; ya quietos se mueven ${m.toFixed(2)} m en 10 s`);
}
serie('Estepa de punta a punta, mover', (s) => { const M = estepa(s); return cruza('', M, s, 'mover', M.bases[0], M.bases[1], 170); });
serie('Estepa de punta a punta, avanzar', (s) => { const M = estepa(s); return cruza('', M, s, 'avanzar', M.bases[0], M.bases[1], 190); });
serie('Estepa en diagonal, por bosques y casas', (s) => cruza('', estepa(s), s, 'mover', { x: -230, z: -250 }, { x: 230, z: 240 }, 230));
/** La Estepa con un solo paso abierto: se cierra todo lo demás a su altura, así el grupo entero tiene que ir por ahí. */
function soloPor(M, p) {
  const paso = M.paso.slice(); for (let k = 0; k < paso.length; k++) if (Math.abs(-M.medio + ((k % M.n) + 0.5) * M.celda - p.x) < 24 && Math.abs(-M.medio + (((k / M.n) | 0) + 0.5) * M.celda - p.z) >= 24) paso[k] = 2; return { ...M, paso };
}
for (const [i, nombre] of estepa(1).pasos.map((p, i) => [i, p.nombre]).slice(1)) serie(`Estepa, todos por ${nombre}`, (s) => { const M = estepa(s), p = M.pasos[i]; return cruza('', soloPor(M, p), s, s & 1 ? 'mover' : 'avanzar', { x: p.x - 110, z: p.z * 0.8 }, { x: p.x + 110, z: p.z * 0.8 }, 120); }, 2);
serie('Hueco de 3 m en un muro, mover', (s) => cruza('', muro(3), s, 'mover', { x: -90, z: 25 }, { x: 90, z: -20 }, 120));
serie('Hueco de 3 m en un muro, avanzar', (s) => cruza('', muro(3), s, 'avanzar', { x: -90, z: 25 }, { x: 90, z: -20 }, 120));
serie('Campo revuelto, avanzar', (s) => cruza('', revuelto(s), s, 'avanzar', { x: -250, z: 0 }, { x: 250, z: 20 }, 230));

function frente(mapa, semilla, d, tope) {
  const P = new Partida({ mapa, semilla }), A = pon(P, 0, -d, 0, Math.PI / 2), B = pon(P, 0, d, 0, -Math.PI / 2); P.orden(0, { q: 'mover', ids: A, x: d, z: 0 }); P.orden(0, { q: 'mover', ids: B, x: -d, z: 0 });
  const T = [...A, ...B]; while (P.t < tope && andando(P, T)) P.paso(); const t = P.t, n = Math.min(cuantos(P, A, d, 0, 48), cuantos(P, B, -d, 0, 48)); tiembla(P, T, 6); const m = tiembla(P, T, 10); return { n, t, m, ok: n >= N - 2 && t < tope && m < 1 };
}
serie('Dos grupos de frente, a campo abierto', (s) => frente(llano(), s, 90, 80));
serie('Dos grupos de frente, en la Estepa', (s) => frente(estepa(s), s, 110, 100));
serie('Dos grupos de frente por el mismo hueco de 3 m', (s) => frente(muro(3), s, 90, 90));
{ // ochenta vehículos de acá para allá por la Estepa: ninguno se queda clavado lejos de su lugar. Estas semillas son las que los trababan
  let viajes = 0, clavados = 0; for (const s of [2, 12, 14, 15].slice(0, VECES * 2)) {
    const A = new Azar(100 + s), P = new Partida({ mapa: estepa(1), semilla: s + 1 }), ids = despliega(P, 0, { tan: 50, exp: 30 });
    for (let v = 0; v < 6; v++) {
      P.orden(0, { q: v & 1 ? 'avanzar' : 'mover', ids, x: A.entre(-290, 290), z: A.entre(-290, 290) }); viajes += ids.length; const t0 = P.t, X = P.x.slice(), Z = P.z.slice(), T = new Float32Array(P.x.length).fill(P.t);
      while (P.t - t0 < 260 && andando(P, ids)) { P.paso(); P.eventos.length = 0; if (P.n % 10) continue; for (const i of ids) { if (!P.ord[i] || Math.hypot(P.x[i] - X[i], P.z[i] - Z[i]) > 2) { X[i] = P.x[i]; Z[i] = P.z[i]; T[i] = P.t; } else if (P.t - T[i] > 20 && Math.hypot(P.x[i] - P.lx[i], P.z[i] - P.lz[i]) > 40) { T[i] = 1e9; clavados++; } } }
    }
  }
  vale(clavados === 0, `80 vehículos por toda la Estepa, ${viajes} viajes: ${clavados} clavados más de 20 s`);
}
resumen('cruce');
