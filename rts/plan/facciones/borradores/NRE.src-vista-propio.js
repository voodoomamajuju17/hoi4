/**
 * Roma en el campo, con las piezas de todas: para dónde tapa cada legión, el número de cada una, cuánto falta para que una Famosa haga caso, y la tierra pelada. Todo lo de la legión lo ve también el otro: así sabe por dónde entrarle.
 * BORRADOR: no hay una pieza para un abanico ni para un águila. El abanico se arma con dos líneas y un arco; el águila es el número de la legión, que se prende.
 */
import { Vista } from './piezas.js';
import { HOJA, SUELTA, PLANTADA, ACAMPADA, comeAca, cubre, hilera } from '../../nucleo/propio/NRE.js';

const NUMERO = [1, 5, 12], ANCHO = Math.PI / 3, RADIO = 9, MARRON = [0.42, 0.27, 0.14], MANCHA = 5;

export default class Roma extends Vista {
  /** Los 120 grados que tapa, desde el medio de la legión. */
  abanico(x, z, giro, r, op) { const L = [[x, z]]; for (let k = -6; k <= 6; k++) { const a = giro + (k / 6) * ANCHO; L.push([x + r * Math.sin(a), z + r * Math.cos(a)]); } L.push([x, z]); this.piezas.camino(L, { ancho: 0, ...op }); }
  actualiza() {
    const P = this.P, X = P.propio[this.b], p = this.piezas, mia = this.b === this.yo, color = mia ? 'mio' : 'suyo'; if (!X.leg) return;
    X.leg.forEach((L, n) => {
      const ids = L.ids.filter((i) => P.vivo[i]); if (!ids.length) return; let x = 0, z = 0; for (const i of ids) { const [u, v] = p.donde(i); x += u / ids.length; z += v / ids.length; }
      if (L.estado >= PLANTADA) { const si = cubre(P, L); this.abanico(L.x, L.z, L.giro, RADIO, { color: si ? color : 'gris', a: si ? 0.9 : 0.5 }); }
      if (L.noVa > P.t) p.reloj(ids[0], L.noVa, { parte: 1 - (L.noVa - P.t) / HOJA.aguanta }); else p.numero(x, z, NUMERO[n], { color: L.nivel > 1 ? 'ambar' : L.nivel ? 'naranja' : 'claro', alto: 5.5 });   // los dos juntos se leían como un número solo
      if (mia && L.va) this.abanico(L.va.x, L.va.z, L.va.giro, RADIO * 0.7, { color: 'claro', a: 0.4 }); if (L.estado === SUELTA || L.estado === ACAMPADA) return; if (mia && P.t - Math.max(L.desde, L.tiro) < HOJA.acampa) p.circulo(L.x, L.z, 3, { color: 'claro', parte: Math.max(0, (P.t - Math.max(L.desde, L.tiro)) / HOJA.acampa) });   // lo que falta para acampar
    });
    if (mia) for (const t of X.tierra) p.circulo(t.x, t.z, MANCHA, { color: MARRON, parte: t.q / HOJA.hasta, grosor: 0.5 });
  }
  /** Adónde va cada una, para dónde tapa, y si ahí se come: verde sí, marrón no. */
  fantasma(o, no) {
    if (!o || o.v !== 'planta') return; const P = this.P, X = P.propio[this.b], p = this.piezas, { L, giro } = hilera(P, this.b, o); if (!L.length) return;
    for (const t of X.tierra) if (t.q >= HOJA.hasta) p.circulo(t.x, t.z, HOJA.pelada, { color: MARRON, raya: 4, grosor: 0.4 });
    for (const q of L) { const c = no ? 'suyo' : comeAca(P, this.b, q.x, q.z) ? 'mio' : MARRON; this.abanico(q.x, q.z, giro, RADIO, { color: c }); p.circulo(q.x, q.z, 3, { color: c }); } return true;
  }
}
