/**
 * Mallas recortadas por textura en las pasadas de profundidad.
 *
 * El prepaso y las cascadas dibujan todo con un único material, que no sabe de
 * alfa: una hoja saldría como su rectángulo entero. Una malla con
 * `userData.owRecorte = { uniforms, pars, vertice, parsF, fragmento }` se dibuja ahí
 * con una copia de ese material más esos trozos de shader:
 *   pars / vertice      declaraciones y código tras <begin_vertex> (mueve `transformed`)
 *   parsF / fragmento   declaraciones y código al empezar main() (descarta)
 * `userData.owGeoSombra` es una geometría más liviana para dibujar solo en las cascadas.
 * El mismo objeto se comparte entre mallas: hay una copia por objeto, no por malla.
 */
export class Recortes {
  constructor(base) { this.base = base; this.copias = new Map(); this.mallas = []; this.previos = []; this.livianas = []; }

  _copia(d) {
    let m = this.copias.get(d);
    if (m) return m;
    const b = this.base;
    m = b.clone();
    m.uniforms = { ...b.uniforms, ...d.uniforms };
    m.vertexShader = b.vertexShader.replace('void main() {', d.pars + '\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + d.vertice);
    m.fragmentShader = b.fragmentShader.replace('void main() {', d.parsF + '\nvoid main() {\n' + d.fragmento)
      // las hojas llevan la normal de la copa: no se da vuelta en la cara de atrás
      .replace('if ( !gl_FrontFacing ) n = -n;', '');
    m.allowOverride = false;
    m.onBeforeRender = (...a) => { b.onBeforeRender?.(...a); m.uniformsNeedUpdate = true; };
    this.copias.set(d, m);
    return m;
  }

  poner(lista, n, sombra = false) {
    for (let i = 0; i < n; i++) {
      const o = lista[i], d = o.userData.owRecorte, g = o.userData.owGeoSombra;
      if (sombra && g !== undefined) { this.livianas.push(o, o.geometry); o.geometry = g; }
      if (d === undefined) continue;
      this.mallas.push(o); this.previos.push(o.material);
      o.material = this._copia(d);
    }
  }

  sacar() {
    for (let i = 0; i < this.mallas.length; i++) this.mallas[i].material = this.previos[i];
    for (let i = 0; i < this.livianas.length; i += 2) this.livianas[i].geometry = this.livianas[i + 1];
    this.livianas.length = this.mallas.length = this.previos.length = 0;
  }
}
