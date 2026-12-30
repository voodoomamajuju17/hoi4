/** El mar en el radar: se tiñe sobre la foto ya hecha del campo, por hondura, con la orilla marcada en claro. `im`: la imagen de L x L puntos · `m`: hasta qué coordenada llega. */
export function tineMar(im, L, m, mapa) {
  const a = mapa.agua, k = (2 * m) / L; if (!a) return;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const x = (i + 0.5) * k - m, z = (j + 0.5) * k - m, s = a.orilla(x, z); if (s < -7) continue; const q = (j * L + i) * 4, d = im.data;
    if (s <= 0) { const v = Math.max(0, 1 + s / 7) * 0.6; d[q] += (150 - d[q]) * v; d[q + 1] += (136 - d[q + 1]) * v; d[q + 2] += (96 - d[q + 2]) * v; continue; }   // la playa
    const h = Math.min(1, (a.nivel - a.fondo(x, z)) / 6), o = Math.max(0, 1 - s / 3.4); d[q] = 44 - 28 * h + 110 * o; d[q + 1] = 92 - 44 * h + 90 * o; d[q + 2] = 98 - 30 * h + 74 * o;
  }
}
