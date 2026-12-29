/** Alta Mar en el campo: las rutas, según cuánto se perdió ahí; los cinco pasos, y el redondel de la que cobra. Mira la ley por las mismas preguntas que la pantalla (nucleo/propio/HSN.js) y no guarda nada. */
import { T } from '../../nucleo/datos.js';
import { Vista } from './piezas.js';
import { casa, cuantosVan, perdido, aduana, REDONDEL, POR_PUEBLO, ALPASO } from '../../nucleo/propio/HSN.js';

export class AltaMar extends Vista {
  actualiza() {
    const { P, b, piezas: p } = this, mio = b === this.yo, color = mio ? 'mio' : 'suyo', c = casa(P, b), pasos = P.mapa.pasos;
    // las rutas las ve el dueño: el otro ve los cargueros
    if (mio && c >= 0) for (const q of P.pueblos) { const n = cuantosVan(P, b, q); if (!n) continue; const v = perdido(P, b, q); p.camino([[P.x[c], P.z[c]], [P.x[q], P.z[q]]], { color: this.tinta(v), a: 0.6 }); p.numero(P.x[q], P.z[q], n, { alto: 9, de: POR_PUEBLO }); }
    pasos.forEach((q, k) => {
      const i = aduana(P, b, k); if (i < 0) { if (mio) p.circulo(q.x, q.z, ALPASO, { color: 'gris', a: 0.5, raya: 4, grosor: 0.2 }); return; }
      p.circulo(q.x, q.z, REDONDEL, { color, grosor: 0.55, raya: 5 }); p.cartel(q.x, q.z + 24, 'PEAJE', { color, alto: 3 });
    });
    for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], t = P.tipo[i]; if ((t === T.bar || t === T.arp) && !P.fuera[i] && P.vence[i] > P.t) p.reloj(i, P.vence[i], { color, parte: 1 - (P.vence[i] - P.t) / 2 }); }
  }
  /** Una ruta: celeste, tranquila; ámbar, ya perdió ahí; naranja, más de un carguero con su carga en dos minutos. */
  tinta(v) { return v > 200 ? 'naranja' : v ? 'ambar' : 'celeste'; }
  /** En el radar: las rutas, para el dueño; los pasos que cobran, para los dos. */
  radar(r) {
    const { P, b } = this, mio = b === this.yo, color = mio ? 'mio' : 'suyo', c = casa(P, b); if (mio && c >= 0) for (const q of P.pueblos) if (cuantosVan(P, b, q)) r.linea([[P.x[c], P.z[c]], [P.x[q], P.z[q]]], { color: this.tinta(perdido(P, b, q)) });
    P.mapa.pasos.forEach((q, k) => { if (aduana(P, b, k) >= 0) r.punto(q.x, q.z, { color, r: 5 }); });
  }
  /** Mientras se apunta: la ruta entera de punta a punta, o el redondel que va a cobrar. */
  fantasma(o, no) {
    if (!o) return false; const { P, b, piezas: p } = this, color = no ? 'suyo' : 'mio';
    if (o.v === 'ruta') { const c = casa(P, b), q = o.blanco; if (c < 0 || !P.pueblos.includes(q)) { for (const k of P.pueblos) p.marca(P.x[k], P.z[k], 9, { color: cuantosVan(P, b, k) < POR_PUEBLO ? 'claro' : 'gris' }); return true; } p.camino([[P.x[c], P.z[c]], [P.x[q], P.z[q]]], { ancho: 5, color }); p.marca(P.x[q], P.z[q], 9, { color }); return true; }
    const q = P.mapa.pasos[o.n]; if (!q) { for (const k of P.mapa.pasos) p.marca(k.x, k.z, 9, { color: 'claro' }); return true; } p.circulo(q.x, q.z, REDONDEL, { color, grosor: 0.55, raya: 5 }); p.marca(q.x, q.z, 9, { color }); return true;
  }
}
