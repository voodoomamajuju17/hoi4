/** Portada: el Estrecho al amanecer, dibujado en canvas 2D. */
export function drawArt(cv) {
  const draw = () => {
    const w = (cv.width = innerWidth * Math.min(2, devicePixelRatio)), h = (cv.height = innerHeight * Math.min(2, devicePixelRatio));
    const g = cv.getContext('2d');
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const hz = h * 0.56;
    let gr = g.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#22383f'); gr.addColorStop(0.55, '#6f7f77'); gr.addColorStop(0.86, '#d79a5b'); gr.addColorStop(1, '#f2c27a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sx = w * 0.72;
    gr = g.createRadialGradient(sx, hz, 0, sx, hz, w * 0.42);
    gr.addColorStop(0, 'rgba(255,232,180,.95)'); gr.addColorStop(0.08, 'rgba(255,214,150,.6)'); gr.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, hz);
    // nubes estiradas por el viento
    for (let i = 0; i < 46; i++) { const y = hz * (0.12 + rnd() * 0.72), L = w * (0.1 + rnd() * 0.4); g.fillStyle = `rgba(${rnd() < 0.5 ? '40,58,62' : '248,206,150'},${0.05 + rnd() * 0.1})`; g.beginPath(); g.ellipse(rnd() * w, y, L, h * (0.004 + rnd() * 0.012), -0.03, 0, 7); g.fill(); }
    const ridge = (base, amp, f, col, ph) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 260) { const u = (x / w) * f + ph; let y = 0, a = 1, q = 1; for (let k = 0; k < 5; k++) { y += Math.abs(Math.sin(u * q * 1.7 + k * 2.1)) * a; a *= 0.48; q *= 2.13; } g.lineTo(x, base - y * amp); }
      g.lineTo(w, h); g.fill();
    };
    ridge(hz + 2, h * 0.1, 3.1, '#5d6b69', 0.4); ridge(hz + 2, h * 0.055, 5.2, '#3d4d4e', 2.2);
    // mar
    gr = g.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, '#c99a66'); gr.addColorStop(0.12, '#587070'); gr.addColorStop(1, '#16262b');
    g.fillStyle = gr; g.fillRect(0, hz, w, h - hz);
    for (let i = 0; i < 520; i++) { const t = rnd() ** 1.8, y = hz + t * (h - hz), d = Math.abs(rnd() - 0.5) * 2; g.fillStyle = `rgba(255,214,150,${0.4 * (1 - t) * (1 - d)})`; g.fillRect(sx + (rnd() - 0.5) * w * (0.1 + t * 0.5) * (0.3 + d), y, w * (0.01 + rnd() * 0.03), Math.max(1, h * 0.0016 * (1 + t * 2))); }
    // costa con molinos
    g.fillStyle = '#131c1d'; g.beginPath(); g.moveTo(w, h); g.lineTo(w, hz * 1.07);
    for (let x = w; x >= w * 0.3; x -= w / 120) { const u = (x / w - 0.3) / 0.7; g.lineTo(x, h - (h - hz * 1.07) * Math.pow(u, 0.62) * (0.97 + 0.03 * Math.sin(u * 40))); }
    g.lineTo(w * 0.2, h); g.fill();
    const mill = (x, y, r, a) => { g.strokeStyle = g.fillStyle = '#131c1d'; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - r * 2); g.stroke(); for (let k = 0; k < 3; k++) { const b = a + k * 2.094; g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x + Math.cos(b - 0.09) * r * 0.3, y - r * 2 + Math.sin(b - 0.09) * r * 0.3); g.lineTo(x + Math.cos(b) * r, y - r * 2 + Math.sin(b) * r); g.fill(); } };
    const S = Math.min(w, h * 1.5);
    mill(w * 0.93, hz * 1.12, S * 0.1, 0.4); mill(w * 0.82, hz * 1.17, S * 0.075, 1.3); mill(w * 0.62, hz * 1.33, S * 0.05, 2);
    // tanque y tropa en la loma
    const tx = w * 0.7, ty = hz * 1.262, u = S * 0.0165; g.fillStyle = '#0b1112';
    g.beginPath(); g.moveTo(tx - 5 * u, ty); g.lineTo(tx - 5.6 * u, ty - 1.4 * u); g.lineTo(tx - 4.4 * u, ty - 2.2 * u); g.lineTo(tx + 4.6 * u, ty - 2.2 * u); g.lineTo(tx + 5.4 * u, ty - 1.2 * u); g.lineTo(tx + 4.7 * u, ty + u); g.lineTo(tx - 4.6 * u, ty + u); g.fill();
    g.fillRect(tx - 2.2 * u, ty - 3.8 * u, 4.8 * u, 1.7 * u); g.save(); g.translate(tx - 2 * u, ty - 3.1 * u); g.rotate(0.07); g.fillRect(-6 * u, -0.22 * u, 6 * u, 0.45 * u); g.restore();
    for (const [i, x] of [w * 0.775, w * 0.8, w * 0.838, w * 0.872].entries()) { const y = hz * (1.232 - i * 0.022), r = u * 0.95; g.beginPath(); g.arc(x, y - 4.1 * r, 0.55 * r, 0, 7); g.fill(); g.fillRect(x - 0.62 * r, y - 3.6 * r, 1.25 * r, 1.9 * r); g.fillRect(x - 0.62 * r, y - 1.8 * r, 0.5 * r, 2.6 * r); g.fillRect(x + 0.1 * r, y - 1.8 * r, 0.5 * r, 2.6 * r); g.fillRect(x - 2.3 * r, y - 3.1 * r, 2.4 * r, 0.26 * r); }
    gr = g.createLinearGradient(0, h, w * 0.7, h * 0.3); gr.addColorStop(0, 'rgba(12,18,20,.85)'); gr.addColorStop(1, 'rgba(12,18,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  draw();
  addEventListener('resize', () => cv.offsetParent !== null && draw());
}
