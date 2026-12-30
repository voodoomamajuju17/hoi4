// La fórmula del plan, una sola: la usan las tablas de GUERRA.md y la maqueta de pantalla.
export const RESTA = { base: 1.7, cas: .45, fab: .5, def: 1, pto: 0, cap: 0 };
export const suave = (x) => Math.abs(x) <= 4 ? x / 2 : Math.sign(x) * Math.sqrt(Math.abs(x));
export const chance = ({ a, ap = 0, bar = 0, q, dap = 0, dbar = 0, o = [] }) => { const A = a + .3 * ap + Math.min(a, 3 * bar), B = q + .3 * dap + Math.min(q, 3 * dbar); let p = suave(A - B) - RESTA.base; for (const k of o) p -= RESTA[k]; return 1 / (1 + Math.exp(-p)); };
export const pc = (x) => (100 * x < 1 ? 'menos de 1' : Math.round(100 * x)) + ' %';
