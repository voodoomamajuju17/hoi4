/**
 * La ventaja de cada facción (nucleo/propio/ventajas.js) en el campo: lo que llega sin que nadie lo pida se ve llegar. Lo ven los dos, y no hay que tocar nada para sumar una: sale de la ley.
 *   la plata que entra sola     cada tanto, arriba del Centro, lo que entró en ese rato: sube y se va
 *   el obrero de regalo         un aro que se cierra alrededor del Centro en los últimos segundos; al salir, va un rato con su cartel
 *   el grado que llega antes    un aro ámbar que se abre en el que acaba de subir
 * No hay luces ni mallas nuevas: es lo de piezas.js.
 */
import { F, REC } from '../../nucleo/datos.js';

const CADA = 5, SUBE = 1.6, AVISA = 10, VA = 5, ABRE = 1.3;   // segundos: entre una plata y otra, y lo que se ve · cuánto antes se anuncia el regalo, y cuánto lleva el cartel · lo que dura el aro del grado

export class Ventaja {
  constructor({ P, b, yo, piezas }) { Object.assign(this, { P, b, p: piezas, V: P.ley[b].ventaja, color: b === yo ? 'mio' : 'suyo' }); this.dan = []; this.suben = []; this.ultimo = -1; this.entra = CADA * (this.V?.entra ?? []).reduce((s, [k, n]) => s + (REC.includes(k) ? n : 0), 0); }
  evento(e) {
    if (!this.V) return; if (e.q === 'sale' && e.bando === this.b) this.ultimo = e.id; else if (e.q === 'aviso' && e.clave === 'regalo' && e.de === this.b) this.dan.push({ i: this.ultimo, t: 0 });
    else if (e.q === 'galon' && this.P.bando[e.id] === this.b && this.V.grado[this.P.tipo[e.id]]) this.suben.push({ i: e.id, t: 0 });
  }
  actualiza(dt) {
    const { P, V, p } = this; if (!V) return; const casa = this.entra || V.regala ? P.edis[this.b].find((e) => F.casa[P.tipo[e]] && P.obra[e] >= 1) : undefined;
    if (casa !== undefined) {
      const x = P.x[casa], z = P.z[casa], f = (P.t % CADA) / SUBE; if (this.entra && P.t > CADA && f < 1) p.cartel(x, z, `+${Math.round(this.entra)}`, { color: 'ambar', alto: p.techo(casa) + 0.5 + 4 * f });
      if (V.regala) { const falta = V.regala - (P.propio[this.b].regalo ?? 0) - (P.n % 20) / 20; if (falta < AVISA) p.circulo(x, z, F.radio[P.tipo[casa]] * 1.5, { color: this.color, grosor: 0.35, parte: Math.min(1, 1 - falta / AVISA) }); }
    }
    this.dan = this.dan.filter((q) => { q.t += dt; if (q.t > VA || !P.vivo[q.i]) return false; const [x, z] = p.donde(q.i); p.cartel(x, z, 'DE REGALO', { color: this.color, alto: p.techo(q.i) + 1.2 }); p.circulo(x, z, 1.8, { color: this.color, grosor: 0.2 }); return true; });
    this.suben = this.suben.filter((q) => { q.t += dt; if (q.t > ABRE || !P.vivo[q.i]) return false; const [x, z] = p.donde(q.i), f = q.t / ABRE; p.circulo(x, z, F.radio[P.tipo[q.i]] + 1 + 3 * f, { color: 'ambar', a: 1 - f, grosor: 0.35 }); return true; });
  }
}
