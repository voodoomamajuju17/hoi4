/** Dónde va el color del bando, según el lugar que ocupa cada punto en el modelo en reposo (el frente es -z). Devuelve (punto, normal, hueso) -> 0-1. */
const rampa = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), franja = (a, b, x, s = 0.02) => rampa(a - s, a + s, x) * (1 - rampa(b - s, b + s, x));

export function marca(tipo, M, partes, caja, P) {
  if (tipo === 'obr') { const { uaR, uaL } = M.idx, ho = M.mundo[uaR].t[1]; return (p, n, h) => (h === uaR || h === uaL ? rampa(ho - 0.05, ho - 0.04, p[1]) : 0); }      // el chaleco lo pinta obrero.mjs; el casco va amarillo
  if (tipo === 'fus' || tipo === 'at') {
    // copa del casco y hombreras
    const { head, uaR, uaL } = M.idx, ho = M.mundo[uaR].t[1]; let alto = 0, bajo = 9;
    for (let i = 0; i < M.V; i++) if (M.H[i * 2] === head) { const y = M.P[i * 3 + 1]; bajo = Math.min(bajo, y); if (Math.abs(M.P[i * 3]) < 0.1 && M.N[i * 3 + 1] > 0.6) alto = Math.max(alto, y); }
    const corte = alto - Math.min(0.12, (alto - bajo) * 0.36); return (p, n, h) => (h === head ? rampa(corte, corte + 0.01, p[1]) : h === uaR || h === uaL ? rampa(ho - 0.07, ho - 0.06, p[1]) : 0);
  }
  // vehículos: paño de reconocimiento aéreo, una franja a lo ancho del techo de la torreta y otra atrás del casco
  const T = P.torre ? M.mundo[M.idx[P.torre]].t : null, atras = caja[1][2]; let t0 = 1e9, t1 = -1e9; for (let i = 0; i < M.V; i++) if (partes[M.H[i * 2]] === 2) { t0 = Math.min(t0, M.P[i * 3 + 2]); t1 = Math.max(t1, M.P[i * 3 + 2]); }
  return (p, n, h) => { if (n[1] < 0.35) return 0; const q = partes[h]; if (q === 1) return franja(atras * 0.62, atras * 0.62 + 0.55, p[2]); if (q === 2 && T && t1 - t0 > 1.2) return franja(T[2] + (t1 - T[2]) * 0.35, T[2] + (t1 - T[2]) * 0.35 + 0.42, p[2]); return 0; };
}
