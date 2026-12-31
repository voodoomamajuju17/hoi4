/** Lo que comparten todas las pantallas: armar DOM, escapar texto y las opciones de a botones. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const may = (s) => s[0].toUpperCase() + s.slice(1);
export const plu = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export const pc = (p) => Math.round(p * 100) + ' %';
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Texto del campo de batalla que se lee sobre cualquier fondo: dos copias oscuras corridas. Sin shadowBlur, que obliga a desenfocar cada texto en cada cuadro. */
export const lee = (g, t, x, y) => { const c = g.fillStyle; g.fillStyle = '#000c'; g.fillText(t, x + 1, y + 1.2); g.fillText(t, x - 0.8, y + 0.6); g.fillStyle = c; g.fillText(t, x, y); };

export const store = {
  get(k, d) { try { return localStorage.getItem('mag2100.' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mag2100.' + k, v); } catch { /* sin almacenamiento */ } },
};

/** Las partidas guardadas, como texto JSON. */
export const guarda = { lee(k) { try { return JSON.parse(localStorage.getItem('mag2100.' + k)); } catch { return null; } }, pone(k, v) { try { v == null ? localStorage.removeItem('mag2100.' + k) : localStorage.setItem('mag2100.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };

/**
 * Muestra un <select> como una fila de botones, con todas las opciones a la vista. El select sigue siendo el dato: se lee y se escribe igual;
 * si se cambia por código hay que llamar a `s.ve()`.
 */
export function segmenta(s) {
  const b = el('<div class="seg" role="group"></div>'); s.hidden = true; s.after(b);
  s.ve = () => { const h = [...s.options].map((o) => `<button type="button" data-v="${esc(o.value)}" aria-pressed="${o.value === s.value}">${esc(o.text)}</button>`).join(''); if (b._h !== h) { b._h = h; b.innerHTML = h; } };
  b.onclick = (e) => { const v = e.target.closest('button')?.dataset.v; if (v == null || v === s.value) return; s.value = v; s.ve(); s.dispatchEvent(new Event('change')); };
  s.ve(); return b;
}

/**
 * Ayuda de teclas: «Clic: cañón. E: bajar. Se recalienta.» → teclas con su acción; lo que no es «tecla: acción» queda como texto.
 */
export const teclas = (t) => t.split(/\.\s+|\.$/).filter(Boolean).map((x) => { const i = x.indexOf(': '); return i > 0 && i < 16 ? `<span><kbd>${esc(x.slice(0, i))}</kbd>${esc(x.slice(i + 2))}</span>` : `<span>${esc(x)}</span>`; }).join('');

/** Un hexágono de punta para arriba: la forma de los puntos en la barra, en el mapa y en el campo. */
export function hexa(g, x, y, r) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }

/** Las guerras guardadas de cuando el tope era 16 por bando pasan a 20, una sola vez. Las que se armaron a propósito con 8 quedan como están. */
export const masGente = (G) => { if (!G.gente20) { G.gente20 = true; if (G.size >= 12) G.size = 20; } return G; };
