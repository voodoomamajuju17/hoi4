/**
 * Cuánto tarda la placa, por etapa. Usa las consultas de tiempo de WebGL2 (EXT_disjoint_timer_query_webgl2): el resultado
 * llega unos cuadros después y no frena nada. Con `detalle` prendido (F3) mide cada etapa; si no, solo el cuadro entero y uno de cada cuatro.
 * `ms` queda en null si el navegador no ofrece la extensión.
 */
export class Medidor {
  constructor(gl) {
    this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.detalle = false; this.ms = null; this.partes = {}; this._libres = []; this._cola = []; this._q = null; this._cuadro = null; this._n = this.cuantos = 0;
  }

  /** Cambió la resolución: lo medido hasta acá ya no dice nada. */
  olvida() { this.ms = null; this.cuantos = 0; for (const C of this._cola) C.viejo = true; }

  empieza() {
    if (!this.ext) return; if (!this.detalle && this._n++ % 4) { this._cuadro = null; return; }
    this._junta();
    this._cuadro = this._cola.length < 6 ? { L: [], det: this.detalle } : null;       // si se atrasa, se saltea el cuadro
    if (this._cuadro) this._abre('resto');
  }

  /** Lo que sigue se anota en la etapa `n`. */
  tramo(n) { if (this._cuadro?.det) { this._corta(); this._abre(n); } }

  termina() { if (!this._cuadro) return; this._corta(); this._cola.push(this._cuadro); this._cuadro = null; }

  _abre(n) { const gl = this.gl, q = this._libres.pop() ?? gl.createQuery(); gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this._q = q; this._cuadro.L.push([n, q]); }
  _corta() { if (this._q) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this._q = null; } }

  _junta() {
    const gl = this.gl;
    while (this._cola.length) {
      const C = this._cola[0]; if (!gl.getQueryParameter(C.L.at(-1)[1], gl.QUERY_RESULT_AVAILABLE)) return;
      this._cola.shift(); const malo = gl.getParameter(this.ext.GPU_DISJOINT_EXT); let tot = 0; const P = {};
      for (const [n, q] of C.L) { const t = malo ? 0 : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; P[n] = (P[n] ?? 0) + t; tot += t; this._libres.push(q); }
      if (malo || C.viejo || !Number.isFinite(tot) || tot > 2000) continue;
      this.cuantos++; this.ms = this.ms === null ? tot : this.ms + (tot - this.ms) * (C.det ? 0.12 : 0.3);
      if (C.det) for (const n in P) this.partes[n] = this.partes[n] === undefined ? P[n] : this.partes[n] + (P[n] - this.partes[n]) * 0.12;
    }
  }

  soltar() { for (const C of this._cola) for (const [, q] of C.L) this.gl.deleteQuery(q); for (const q of this._libres) this.gl.deleteQuery(q); this._cola.length = this._libres.length = 0; }
}
