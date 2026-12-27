/** Dónde toca el piso un vehículo, del lado derecho: { oruga, x0, x1, z0, z1 }, o null si flota o camina. La malla liviana pierde la panza y las orugas de abajo; con esto se le pone un zócalo oscuro para que no parezca flotar. */
export function apoyo(M, partes) {
  let largo = [1e9, -1e9]; const Q = [];
  for (let i = 0; i < M.V; i++) { if (partes[M.H[i * 2]] > 1) continue; const x = M.P[i * 3], y = M.P[i * 3 + 1], z = M.P[i * 3 + 2]; largo = [Math.min(largo[0], z), Math.max(largo[1], z)]; if (y < 0.12) Q.push([Math.abs(x), z]); }
  if (!Q.length) return null; const paso = 0.25, L = largo[1] - largo[0], hay = new Set(Q.map(([, z]) => Math.floor(z / paso))), z0 = Math.min(...hay) * paso, z1 = (Math.max(...hay) + 1) * paso; if (z1 - z0 < L * 0.4) return null;
  const xs = Q.map(([x]) => x).sort((a, b) => a - b), r = (v) => +v.toFixed(3); return { oruga: hay.size * paso > (z1 - z0) * 0.72, x0: r(xs[(xs.length * 0.06) | 0]), x1: r(xs[(xs.length * 0.97) | 0]), z0: r(z0 + 0.1), z1: r(z1 - 0.1) };
}
