/**
 * La ametralladora doble que el shooter cuelga en los exploradores que vienen sin arma: en su ficha, `monta`; la figura es la de afuste(), en ../shooter/src/battle/puestos.js, que tampoco está en el modelo.
 * Va por programa sobre el techo, con los caños más gruesos y las chapas volcadas para atrás: de canto y a cien metros no se veían.
 *   export const INJERTA = { exp: { arma: (K) => { K.modelo('NAS_explorador', { sin: ['Visor'] }); afuste(K, 'Chasis', [0, 2.09, 0], { chapa, filo }); }, piezas: AFUSTE } }
 * `cuelga`: el hueso del casco; `techo`: dónde apoya, en metros; `chapa` y `filo`: los colores del escudo y de su borde.
 */
import { liso, lugar, web } from './injerto.mjs';

const EJE = 0.5, CANO = 1.3;
/** Los huesos y las bocas que deja puestos: gira en `afuste`, cabecea en `cuna` y retrocede en `canos`, un par de centímetros por tiro. */
export const AFUSTE = { torre: 'afuste', canon: 'cuna', culata: 'canos', retro: 0.24, boca: [-1, 1].map((s) => ['canos', s * 0.15, 0, -CANO - 0.06]) };
export function afuste(K, cuelga, [x, y, z], { chapa, filo }) {
  K.eje('afuste', cuelga, [x, y, z]); K.eje('cuna', 'afuste', [x, y + EJE, z]); K.eje('canos', 'cuna', [x, y + EJE, z]);
  const T = K.idx.afuste, C = K.idx.cuna, R = K.idx.canos, acero = K.pinta(liso(web(0x3a3d42), 0.45)), claro = K.pinta(liso(web(0x6d7177), 0.4)), placa = K.pinta(liso(chapa, 0.6)), borde = K.pinta(liso(filo, 0.45));
  K.en(lugar(x, y, z), (k) => {
    // aro del techo, poste y los dos brazos de la horquilla
    k.de(claro, T).torno([[0.46, -0.03], [0.44, 0.07], [0.33, 0.1], [0, 0.1]], 12, { suave: 20 }); k.de(acero, T).cilindro(0.15, 0.08, EJE - 0.2, 8, { arriba: false }); k.caja(-0.31, EJE - 0.24, -0.17, 0.31, EJE - 0.15, 0.17, { sin: '' }); for (const s of [-1, 1]) k.caja(s * 0.29 - 0.035, EJE - 0.18, -0.17, s * 0.29 + 0.035, EJE + 0.09, 0.17, { sin: '' });
    // escudo: dos chapas en cuña, volcadas para atrás, con el canto de arriba de otro color
    for (const s of [-1, 1]) k.en(lugar(s * 0.41, EJE - 0.16, -0.4, { gy: -s * 0.42, gx: 0.5 }), (o) => { o.de(placa, T).caja(-0.23, 0, -0.03, 0.23, 0.44, 0.03, { sin: 'y+' }); o.de(borde, T).caja(-0.23, 0.44, -0.035, 0.23, 0.53, 0.035); });
  });
  K.en(lugar(x, y + EJE, z), (k) => { for (const s of [-1, 1]) {
    k.de(acero, C).caja(s * 0.15 - 0.085, -0.1, -0.3, s * 0.15 + 0.085, 0.11, 0.42, { sin: '' }); k.de(borde, C).caja(s * 0.15 - 0.06, 0.11, -0.05, s * 0.15 + 0.06, 0.16, 0.3);
    k.de(acero, R).barra([s * 0.15, 0, -0.28], [s * 0.15, 0, -CANO], 0.055, 7, { puntas: false }); k.de(claro, R).barra([s * 0.15, 0, -CANO + 0.24], [s * 0.15, 0, -CANO], 0.085, 7);
  } k.de(acero, C).barra([-0.33, 0, 0], [0.33, 0, 0], 0.05, 6); });
}
