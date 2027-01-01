/** El Imperio: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs. */
import { liso, lugar, web } from '../injerto.mjs';
export const OBRERO = { cuerpo: 'tirador' };
/** El Gliptodonte del shooter, tal cual. */
export const BESTIA = null;
/**
 * El Carpincho, del mod, sin el dron que llevaba atrás: ahí va el tanque de agua, acostado y claro, que es lo que se ve de arriba, con sus dos zunchos y la tapa; y a cada lado, en la cola, el carretel con la manguera enrollada.
 * Por eso no se confunde con el Tatú ni con el Yaguareté: es el único que carga un tanque. La manguera que se estira mientras arregla la dibuja vista/propio/EFE.js. Los campos, en ../convertir.mjs.
 */
const { PI } = Math, TANQUE = web(0xd9d3b4), ZUNCHO = web(0x8a5a22), GOMA = web(0xb5531d), FIERRO = web(0x23261f);
export const UNICA = {
  k: 'cpi', tex: 'tan', meta: [2600, 900], bando: (p, n) => p[1] < 2.08 && p[1] > 1.6 && n[1] > 0.5 && p[2] > 0.2,   // el color, en la cubierta de atrás: el tanque queda claro
  arma: (K) => {
    K.modelo('mod:EFE_mecanizada@6.6', { sin: ['dron'] }); const h = K.idx.hull, L = (c, r) => K.pinta(liso(c, r)), m = { tanque: L(TANQUE, 0.5), zuncho: L(ZUNCHO, 0.4), goma: L(GOMA, 0.9), fierro: L(FIERRO, 0.7) };
    K.en(lugar(0, 2.32, 0.78, { gx: PI / 2 }), (o) => { o.de(m.tanque, h).torno([[0, 0], [0.42, 0.06], [0.6, 0.22], [0.6, 2.02], [0.42, 2.18], [0, 2.24]], 12, { suave: 40 }); o.de(m.zuncho, h); for (const y of [0.5, 1.62]) o.torno([[0.6, y - 0.09], [0.65, y - 0.07], [0.65, y + 0.07], [0.6, y + 0.09]], 12, { suave: 0 }); });
    K.de(m.fierro, h).caja(-0.7, 1.9, 0.95, 0.7, 2.06, 2.85); K.en(lugar(0, 2.9, 1.9), (o) => o.torno([[0.2, 0], [0.2, 0.12], [0, 0.14]], 8, { suave: 20 }));
    for (const s of [-1, 1]) K.en(lugar(s * 1.08, 2.02, 2.42, { gz: (-s * PI) / 2 }), (o) => { o.de(m.goma, h).torno([[0.2, -0.2], [0.44, -0.16], [0.5, 0], [0.44, 0.16], [0.2, 0.2]], 12, { suave: 30 }); o.de(m.fierro, h).torno([[0.2, -0.24], [0.2, 0.26], [0, 0.26]], 8, { suave: 0 }); });
  },
  piezas: { casco: 'hull', torre: 'torre', canon: 'canon', boca: [['canon', 0, 0, -2]], rueda: 'rueda_D0', retro: 0.1, resorte: [70, 7, 1.2] },
};
