import { P, D } from './atlas.js';
import { resetSpawn } from './particles.js';
import { V, V2, cone, discOn } from './util.js';

/**
 * Explosiones. Cada tipo mezcla distinto las mismas capas, y el piso decide qué salta: tierra, nieve, agua o cascote.
 *   0       núcleo blanco y luz de verdad, 60 ms
 *   0-0,5 s bola de fuego que se frena, sube y se apaga desde los bordes
 *   0-0,3 s onda de choque: anillo de refracción que le gana al fuego
 *   0-1,2 s chorros de tierra verticales y pedazos que caen dejando estela
 *   0,1-8 s hongo de humo, polvareda al ras y, si hay qué queme, fuego en el piso
 */
const TAU = Math.PI * 2;
/** fuego: bola · negro: humo oscuro · tierra: chorros · trozos: pedazos con estela · col: [duración, vida] de la columna · onda · queda: segundos de fuego */
const TIPOS = {
  granada: { fuego: 0.55, negro: 0.6, tierra: 0.8, trozos: 5, chispas: 1.5, col: [0.5, 2], onda: 0.8, k: 0.62 },
  cohete: { fuego: 1.1, negro: 0.9, tierra: 0.7, trozos: 7, chispas: 1.6, col: [1, 2.8], onda: 1, k: 0.95 },
  obus: { fuego: 0.9, negro: 0.9, tierra: 1.2, trozos: 9, chispas: 1.2, col: [1.3, 3.4], onda: 1.1, k: 0.9 },
  artilleria: { fuego: 0.65, negro: 1.1, tierra: 2.1, trozos: 14, chispas: 1, col: [2.2, 5], onda: 1.5, k: 0.85 },
  bomba: { fuego: 1.25, negro: 1.4, tierra: 1.9, trozos: 16, chispas: 1.5, col: [3.2, 6.5], onda: 1.8, queda: 3, k: 1 },
  vehiculo: { fuego: 1.5, negro: 1.6, tierra: 0.4, trozos: 12, chispas: 2.2, col: [2.5, 5], onda: 1.1, metal: 1, hongo: 1, k: 1 },
  avion: { fuego: 1.8, negro: 1.6, tierra: 1.1, trozos: 16, chispas: 2.2, col: [4, 6], onda: 1.3, metal: 1, queda: 5, hongo: 1, k: 1 },
  aire: { fuego: 1.5, negro: 1.3, tierra: 0, trozos: 12, chispas: 2, col: [0.8, 3], onda: 1, metal: 1, k: 1 },
};
/** Color de lo que salta; agua: columna blanca en vez de tierra. */
const SUELOS = {
  tierra: { a: [0.17, 0.125, 0.085], b: [0.38, 0.3, 0.22] }, nieve: { a: [1.9, 2, 2.15], b: [2, 2.1, 2.25] }, agua: { a: [1.3, 1.42, 1.48], b: [1.1, 1.22, 1.3], agua: 1 },
  piedra: { a: [0.3, 0.29, 0.28], b: [0.46, 0.45, 0.43] }, metal: { a: [0.24, 0.23, 0.22], b: [0.4, 0.38, 0.36] }, madera: { a: [0.25, 0.18, 0.11], b: [0.4, 0.33, 0.25] }, aire: { a: [0.2, 0.19, 0.18], b: [0.3, 0.3, 0.3] },
};

export function explode(fx, o) {
  const rng = fx.rng, q = fx.pScale, p = o.position ?? o, T = TIPOS[o.tipo] ?? TIPOS.obus, G = SUELOS[o.suelo] ?? SUELOS.tierra;
  const R = Math.max(0.6, o.radius ?? 5) * T.k, x = p.x, y = p.y, z = p.z, piso = o.suelo === 'aire' ? y - R : (o.piso ?? y), agua = !!G.agua, vuela = o.suelo === 'aire';
  const c = fx._camPos.setFromMatrixPosition(fx.ctx.camera.matrixWorld), lejos = Math.hypot(c.x - x, c.y - y, c.z - z), n = (k) => Math.round(k * q * (lejos > 140 ? 0.45 : lejos > 70 ? 0.7 : 1)) + 2;
  const up = vuela ? 3.1 : 1.45, F = T.fuego * (agua ? 0.35 : 1);
  let s;
  const en = (a, b, d) => { s.x = a; s.y = b; s.z = d; }, vel = (a, b, d) => { s.vx = a; s.vy = b; s.vz = d; };
  const col = (a, b, k0 = 1, k1 = 1) => { s.r0 = a[0] * k0; s.g0 = a[1] * k0; s.b0 = a[2] * k0; s.r1 = b[0] * k1; s.g1 = b[1] * k1; s.b1 = b[2] * k1; };
  const humo = () => { s.tile = rng.float() < 0.5 ? P.SMOKE_A : P.SMOKE_B; s.rot = rng.float() * TAU; s.spin = rng.signed() * 0.7; s.seed = rng.float(); s.soft = 0.6; };

  /* núcleo */
  s = resetSpawn(); en(x, y, z); s.tile = P.FLASH_CORE; s.size0 = R * 0.4; s.size1 = R * 1.7 * Math.min(1.2, 0.5 + F * 0.6); s.sizeCurve = 0.3; s.life = 0.1; s.drag = 5;
  s.r0 = 1; s.g0 = 0.93; s.b0 = 0.8; s.i0 = 90 * (agua ? 0.4 : 1); s.r1 = 1; s.g1 = 0.42; s.b1 = 0.1; s.i1 = 0; s.alphaCurve = 0.5; s.soft = 0.5; s.seed = rng.float(); s.rot = rng.float() * TAU; fx.emitAdd(s);

  /* bola de fuego: lóbulos grandes que se frenan y otros chicos y tardíos que le rompen el borde */
  for (let i = 0, N = n(18 * F); i < N; i++) {
    cone(V, rng, 0, 1, 0, up, 0.6); const v = rng.range(1.5, 6) * (R / 4);
    s = resetSpawn(); discOn(V2, rng, 0, 1, 0, R * 0.16); en(x + V2.x, y + V2.y + R * 0.06, z + V2.z); vel(V.x * v, V.y * v + 1.6, V.z * v);
    s.tile = P.FIRE; const g = i % 2 === 1; s.size0 = R * rng.range(0.16, 0.3) * (g ? 0.6 : 1); s.size1 = R * rng.range(0.62, 1.05) * (g ? 0.42 : 1) * Math.min(1.25, 0.6 + F * 0.4); s.sizeCurve = 0.34;
    s.life = rng.range(0.3, 0.62) * (g ? 0.9 : 1) * (0.7 + F * 0.35); s.delay = g ? rng.range(0.05, 0.26) : rng.range(0, 0.05); s.drag = rng.range(2.6, 4.2); s.gravity = 2.8; s.rot = rng.float() * TAU; s.spin = rng.signed() * 2.2;
    s.r0 = 1; s.g0 = rng.range(0.66, 0.88); s.b0 = rng.range(0.34, 0.55); s.i0 = rng.range(7, 16); s.r1 = 1; s.g1 = 0.2; s.b1 = 0.03; s.i1 = 0.25;
    s.alphaCurve = 0.55; s.soft = 0.6; s.turb = R * 0.06; s.turbFreq = 2.4; s.seed = rng.float(); fx.emitAdd(s);
  }
  /* humo negro que hierve encima del fuego */
  for (let i = 0, N = n(17 * T.negro * (agua ? 0.25 : 1)); i < N; i++) {
    cone(V, rng, 0, 1, 0, up, 0.7); const v = rng.range(1.2, 4.6) * (R / 4);
    s = resetSpawn(); en(x + V.x * R * 0.14, y + R * 0.1, z + V.z * R * 0.14); vel(V.x * v, V.y * v + 1.4, V.z * v); humo();
    s.size0 = R * rng.range(0.3, 0.5); s.size1 = R * rng.range(1.1, 1.9); s.sizeCurve = 0.45; s.life = rng.range(1.7, 3.6); s.delay = rng.range(0.05, 0.24); s.drag = 1.9; s.gravity = 1.1;
    const k = rng.range(0.05, 0.11); col([k, k * 0.95, k * 0.9], [0.17, 0.165, 0.16]); s.alpha = 1; s.alphaCurve = 0.85; s.turb = R * 0.07; s.turbFreq = 1.1; fx.emitLit(s);
  }
  /* hongo: la bola de fuego se despega y sube */
  if (T.hongo) for (let i = 0, N = n(16); i < N; i++) {
    const a = rng.float() * TAU, r = R * rng.range(0, 0.3), f = i % 3 === 0;
    s = resetSpawn(); en(x + Math.cos(a) * r, y + R * 0.3, z + Math.sin(a) * r); vel(Math.cos(a) * 1.6, R * rng.range(0.9, 1.35), Math.sin(a) * 1.6); humo();
    s.size0 = R * 0.35; s.size1 = R * (f ? rng.range(0.7, 1.1) : rng.range(1.2, 1.8)); s.sizeCurve = 0.55; s.life = f ? rng.range(0.5, 0.85) : rng.range(2, 3.4); s.delay = rng.range(0.04, 0.22); s.drag = 1.1; s.gravity = 0.4; s.turb = R * 0.08; s.turbFreq = 0.9;
    if (f) { s.tile = P.FIRE; s.r0 = 1; s.g0 = 0.55; s.b0 = 0.2; s.i0 = 8; s.r1 = 1; s.g1 = 0.16; s.b1 = 0.02; s.i1 = 0.2; s.alphaCurve = 0.7; fx.emitAdd(s); } else { col([0.05, 0.048, 0.045], [0.16, 0.155, 0.15]); s.alpha = 1; s.alphaCurve = 0.8; fx.emitLit(s); }
  }

  /* onda de choque */
  fx.hazeRing(x, y, z, R * 0.25, 9 * T.onda, 0.34, 2.4 * T.onda);
  s = resetSpawn(); en(x, y, z); s.tile = P.RING; s.size0 = R * 0.35; s.size1 = R * 2.6 * T.onda; s.sizeCurve = 0.42; s.life = 0.18; s.drag = 6; s.r0 = 1; s.g0 = 0.9; s.b0 = 0.78; s.i0 = 2.6; s.r1 = 1; s.g1 = 0.6; s.b1 = 0.3; s.i1 = 0; s.alphaCurve = 1.1; s.soft = 1.2; s.seed = rng.float(); fx.emitAdd(s);

  if (!vuela) {
    /* chorros de tierra, nieve o agua: agujas que suben, se abren y caen por su peso */
    const K = T.tierra * (agua ? 1.7 : 1), alto = Math.sqrt(R) * (agua ? 7.4 : 6.1) * Math.sqrt(0.45 + K * 0.5);
    for (let j = 0, J = Math.round((agua ? 5 : 7) * Math.min(1.5, 0.6 + K * 0.4)); j < J && K > 0; j++) {
      const a = (j / J) * TAU + rng.signed() * 0.5, inc = j === 0 ? 0.04 : rng.range(0.14, agua ? 0.4 : 0.72), f = alto * (j === 0 ? 1.1 : rng.range(0.55, 0.95)), dx = Math.cos(a) * Math.sin(inc), dz = Math.sin(a) * Math.sin(inc), dy = Math.cos(inc);
      for (let i = 0, N = n(11 * Math.min(1.4, 0.6 + K * 0.4)); i < N; i++) {
        const u = i / N, v = f * (0.3 + 0.8 * u);
        s = resetSpawn(); en(x + dx * R * 0.2, piso + 0.1, z + dz * R * 0.2); vel(dx * v + rng.signed() * 0.7, dy * v, dz * v + rng.signed() * 0.7);
        s.tile = agua ? (i % 2 ? P.SPLASH : P.SMOKE_B) : i % 3 === 0 ? P.DUST : i % 3 === 1 ? P.SMOKE_B : P.SMOKE_A; s.rot = rng.float() * TAU; s.spin = rng.signed() * 1.4; s.seed = rng.float();
        s.size0 = R * rng.range(0.1, 0.18); s.size1 = R * rng.range(0.5, 0.85) * (1.2 - u * 0.6); s.sizeCurve = 0.55; s.life = rng.range(1, 1.7) * (0.7 + 0.12 * Math.sqrt(R) * 1.4); s.drag = 0.75; s.gravity = agua ? -11 : -9.5;
        const k = rng.range(0.7, 1.12); col(G.a, G.b, k, k); s.alpha = 1; s.alphaCurve = 0.6; s.soft = 0.3; s.turb = 0.1; fx.emitLit(s);
      }
    }
    /* polvareda al ras, que se abre en anillo y queda flotando */
    for (let i = 0, N = n(agua ? 16 : 24); i < N; i++) {
      const a = (i / N) * TAU + rng.range(-0.2, 0.2), dx = Math.cos(a), dz = Math.sin(a), v = rng.range(4, 11) * (R / 4) * T.onda;
      s = resetSpawn(); en(x + dx * R * 0.2, piso + 0.25, z + dz * R * 0.2); vel(dx * v, rng.range(0.4, 1.6), dz * v); humo(); if (i % 3) s.tile = P.DUST;
      s.size0 = R * rng.range(0.18, 0.3); s.size1 = R * rng.range(0.8, 1.4); s.sizeCurve = 0.45; s.life = rng.range(1.4, 3.2) * (agua ? 0.6 : 1); s.drag = rng.range(2.2, 3.4); s.gravity = -0.35;
      col(G.b, G.b, 0.95, 1.05); s.alpha = rng.range(0.55, 0.85); s.alphaCurve = 1; s.soft = 0.6; s.turb = 0.14; s.turbFreq = 1.2; fx.emitLit(s);
    }
  }

  /* cascotes sueltos */
  if (!agua) for (let i = 0, N = n(26 + T.trozos); i < N; i++) {
    cone(V, rng, 0, 1, 0, up * 0.92, 0.8); const v = rng.range(6, 20) * (0.6 + R / 9);
    s = resetSpawn(); en(x, y + 0.05, z); vel(V.x * v, V.y * v, V.z * v); s.tile = rng.float() < 0.3 ? P.SPLINTER : P.CHIP; s.size0 = s.size1 = rng.range(0.02, 0.09) * (0.7 + R / 12); s.life = rng.range(0.8, 2.2); s.drag = 0.35; s.gravity = -17; s.rot = rng.float() * TAU; s.spin = rng.signed() * 24;
    if (T.metal) col([0.08, 0.08, 0.08], [0.12, 0.12, 0.12]); else col(G.a, G.a, 0.9, 0.8); s.alphaCurve = 0.3; s.soft = 0.06; s.seed = rng.float(); fx.emitLit(s);
  }
  /* pedazos grandes: cada uno arrastra su hilo de humo por la misma parábola */
  const gT = -13, dT = 0.32;
  for (let j = 0, J = agua ? 0 : Math.round(T.trozos * Math.min(1, q) * (lejos > 90 ? 0.5 : 1)); j < J; j++) {
    cone(V, rng, 0, 1, 0, up * 0.8, 0.7); const v = rng.range(8, 19) * (0.55 + R / 11), arde = T.metal ? rng.float() < 0.7 : rng.float() < 0.4 * F, vida = rng.range(0.9, 1.7), sz = rng.range(0.08, 0.2) * (0.7 + R / 14);
    s = resetSpawn(); en(x, y + 0.1, z); vel(V.x * v, V.y * v, V.z * v); s.tile = P.CHIP; s.size0 = s.size1 = sz; s.life = vida + 0.35; s.drag = dT; s.gravity = gT; s.rot = rng.float() * TAU; s.spin = rng.signed() * 14; s.alphaCurve = 0.25; s.soft = 0.08; s.seed = rng.float();
    if (T.metal) col([0.05, 0.05, 0.05], [0.09, 0.09, 0.09]); else col(G.a, G.a, 0.75, 0.75); fx.emitLit(s);
    for (let i = 0, N = lejos > 60 ? 5 : 8; i < N; i++) {
      const t = (i + 0.6) / N * vida * 0.8, e = Math.exp(-dT * t), a = (1 - e) / dT, gk = gT / dT;           // dónde va el pedazo en ese momento
      s = resetSpawn(); en(x + V.x * v * a, y + 0.1 + (V.y * v - gk) * a + gk * t, z + V.z * v * a); if (s.y < piso) break; vel(V.x * v * 0.12, 0.3, V.z * v * 0.12); humo();
      s.delay = t; s.size0 = sz * 1.6; s.size1 = sz * (7 - i * 0.4); s.life = rng.range(0.6, 1.3); s.drag = 2; s.gravity = 0.4;
      if (arde || T.metal) col([0.09, 0.085, 0.08], [0.2, 0.195, 0.19]); else col(G.b, G.b); s.alpha = 0.85 * (1 - i / N * 0.6); s.alphaCurve = 1; s.soft = 0.2; fx.emitLit(s);
      if (arde && i < N - 2) { s.tile = P.FIRE; s.life = 0.2; s.size0 = sz * 1.6; s.size1 = sz * 0.7; s.r0 = 1; s.g0 = 0.55; s.b0 = 0.2; s.i0 = 9; s.r1 = 1; s.g1 = 0.16; s.b1 = 0.02; s.i1 = 0; s.alpha = 1; fx.emitAdd(s); }
    }
  }
  /* chispas */
  for (let i = 0, N = n(14 * T.chispas * (agua ? 0.3 : 1)); i < N; i++) {
    cone(V, rng, 0, 1, 0, up, 0.9); const v = rng.range(5, 19) * (0.7 + R / 14);
    s = resetSpawn(); en(x, y + 0.05, z); vel(V.x * v, V.y * v, V.z * v); s.tile = P.STREAK; s.size0 = rng.range(0.014, 0.036); s.size1 = s.size0 * 0.4; s.stretch = 1.1; s.life = rng.range(0.4, 1.5); s.drag = 1.1; s.gravity = -12;
    s.r0 = 1; s.g0 = 0.6; s.b0 = 0.22; s.i0 = rng.range(8, 20); s.r1 = 1; s.g1 = 0.18; s.b1 = 0.03; s.i1 = 0.2; s.flags = 1; s.alphaCurve = 0.6; s.soft = 0.06; s.seed = rng.float(); fx.emitAdd(s);
  }

  /* columna que sigue subiendo cuando el fuego ya se apagó */
  if (!agua) fx.addSmokeColumn(x, y + R * 0.1, z, { radius: R * 0.36, duration: T.col[0], rate: lejos > 120 ? 5 : 9, rise: 1.9, dark: T.metal ? 0.07 : 0.13, life: T.col[1], growth: 5.5, alfa: 0.75, curva: 1 });
  /* fuego que queda en el piso */
  if (T.queda && !agua && !vuela) for (let i = 0, N = n(T.queda * 11); i < N; i++) {
    const a = rng.float() * TAU, r = R * Math.sqrt(rng.float()) * 0.5;
    s = resetSpawn(); en(x + Math.cos(a) * r, piso + 0.15, z + Math.sin(a) * r); vel(0, rng.range(0.8, 1.8), 0); s.tile = P.FIRE; s.size0 = rng.range(0.4, 0.8); s.size1 = 0.2; s.life = rng.range(0.4, 0.75); s.delay = (i / N) * T.queda; s.drag = 0.6; s.gravity = 1.5; s.rot = rng.float() * TAU; s.spin = rng.signed();
    const k = 1 - (i / N) * 0.6; s.size0 *= k; s.r0 = 1; s.g0 = 0.5; s.b0 = 0.16; s.i0 = 6 * k; s.r1 = 1; s.g1 = 0.18; s.b1 = 0.02; s.i1 = 0; s.alphaCurve = 0.8; s.soft = 0.4; s.turb = 0.15; s.turbFreq = 3; s.seed = rng.float(); fx.emitAdd(s);
  }

  if (fx.lights) fx.lights.flash(x, y + R * 0.15, z, 1, 0.7, 0.38, 420 * (R / 4) * Math.min(1.5, 0.5 + F * 0.55), 0.3 + F * 0.22, 7, R * 8, 4);
  if (!agua && !vuela) { fx.scorch(x, y, z, R); if (T.tierra > 1 && (o.suelo === 'tierra' || o.suelo === 'nieve')) fx.addDecal(fx._tmpA, fx._tmpB, { tile: D.IMPACT_DIRT, size: R * 0.42, life: 90, depth: 1 }); }
  return true;
}
