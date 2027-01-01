/**
 * Los modelos que hacen falta ahora y ninguno más: los de las dos facciones que pelean o, en el inicio, los de la que se ve atrás.
 *   const S = new Surtido((modelos, edificios, facs) => …);            // avisa cada vez que cambian
 *   if (await S.trae(['FCU', 'NRE'], alProgresar)) { …armar la partida nueva y soltar la vieja…; S.limpia(); }
 * Con `new Surtido(f, true)`, el modo de las reglas de cada una, baja además lo que cada facción sólo tiene ahí.
 * `trae` contesta false si mientras bajaba se pidió otra cosa: el que hojea facciones rápido sólo ve la última. Si lo que hay alcanza, no baja nada; si hay que cambiar una, la otra
 * se queda. Lo reemplazado no se suelta hasta `limpia`, porque la escena de antes se sigue dibujando con eso. Nunca hay más de dos facciones guardadas, y tres sólo durante el cambio.
 */
import { Modelos } from './vista/modelos.js';
import { ModelosEdi } from './vista/modelosedi.js';
import { traeFotos } from './mando/fotos.js';

export class Surtido {
  constructor(alCambiar, propias = false) { this.alCambiar = alCambiar; this.propias = propias; this.facs = []; this.modelos = this.edificios = null; this.viejos = []; this._turno = 0; }
  tiene(facs) { return !!this.modelos && facs.every((f) => this.facs.includes(f)); }
  async trae(facs, alProgresar) {
    const este = ++this._turno; if (this.tiene(facs)) return true;
    let cayo = false; const van = [0, 0], suma = (k) => (f) => { van[k] = f; if (!cayo && este === this._turno) alProgresar?.(van[0] * 0.7 + van[1] * 0.3); }, ya = this.modelos, yaEdi = this.edificios;
    const vienen = [Modelos.traer(facs, suma(0), { ya, propias: this.propias }), ModelosEdi.traer(facs, suma(1), { ya: yaEdi, propias: this.propias })]; let a, b;
    // si uno falla, lo que el otro siga bajando no avisa más (taparía el cartel de la falla) y se suelta al llegar
    try { [a, b] = await Promise.all(vienen); } catch (e) { cayo = true; vienen.forEach((p, k) => p.then((m) => m.soltar(k ? undefined : ya), () => {})); throw e; }
    if (este !== this._turno) { a.soltar(this.modelos); b.soltar(); return false; }
    traeFotos(facs, this.propias);                                                   // los retratos y los edificios de los botones, para que estén cuando se abra el panel
    if (ya) this.viejos.push([ya, yaEdi]); this.modelos = a; this.edificios = b; this.facs = [...facs]; this.alCambiar?.(a, b, this.facs); return true;
  }
  /** Suelta lo que ya no dibuja nadie. */
  limpia() { for (const [a, b] of this.viejos.splice(0)) { a.soltar(this.modelos); b.soltar(); } }
}
