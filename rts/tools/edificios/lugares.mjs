/**
 * Los cinco lugares del mapa que ocupa cualquiera (src/nucleo/ocupa.js), y el barco encallado, que en El Estrecho hace de nave caída. Son de los de antes: revoque caído, chapa con óxido, hormigón manchado.
 * El frente es +z, para donde miran. El color del dueño va en telas y banderas: de nadie quedan color arena, y cuando entra alguien se tiñen.
 */
import { arbol, azar, cajon, lugar, mastil, parapeto, poli, ronda, tambor, techo } from './muebles.mjs';
const { sin, cos, PI } = Math;

/** Cascotes sueltos alrededor. */
const cascotes = (p, R, L, capa = 'escombro') => { p.fino(() => { p.pone(capa); for (const [x, z, e] of L) p.en(lugar(x, 0, z, { gy: R() * 6, e: [e, e * 0.75, e * 0.8] }), (o) => o.torno([[1.2, -0.35], [0.85, 0.3], [0, 0.62]], 6)); }); };
/** Lanzacohetes de cuatro tubos sobre su pie: lo que se usa en la nave y en el barco. El pie va quieto y lo demás gira. */
function lanza(p, x, y, z) {
  p.pone('viga', { tono: 1.5 }).en(lugar(x, y, z), (o) => o.torno([[1, -0.4], [0.95, 0.22], [0.5, 0.35], [0.42, 0.8], [0, 0.8]], 10)); const e = [x, y + 0.8, z];
  p.parte('torre', e, () => { p.pone('zinc', { tono: 0.75 }).caja(x - 0.75, y + 0.7, z - 0.5, x + 0.75, y + 0.95, z + 0.5, { bisel: 0.05 }); for (const s of [-1, 1]) p.caja(x + s * 0.72 - 0.08, y + 0.9, z - 0.35, x + s * 0.72 + 0.08, y + 1.9, z + 0.35); p.pone('bando').caja(x - 1.15, y + 0.95, z + 0.45, x - 0.85, y + 1.95, z + 0.6); p.caja(x + 0.85, y + 0.95, z + 0.45, x + 1.15, y + 1.95, z + 0.6); });
  p.parte('canon', e, () => p.en(lugar(x, y + 1.55, z, { gx: -0.16 }), (o) => { o.pone('bando').caja(-0.62, -0.5, -0.9, 0.62, 0.5, 1.25, { bisel: 0.06 }); for (const a of [-0.3, 0.3]) for (const b of [-0.24, 0.24]) { o.pone('zinc', { tono: 0.8 }).barra([a, b, -1.35], [a, b, 1.75], 0.21, 8); o.pone('viga', { tono: 0.45 }).barra([a, b, 1.7], [a, b, 1.79], 0.16, 8); } }));
  p.boca(0, y + 1.85, 1.9);
}

export const LUGARES = {
  /** Casa de dos pisos, vacía hace años: revoque caído, un ala sin techo, postigos, tablas y bolsas en las ventanas. */
  casona(p) {
    const R = azar(8), v = { ajusta: true }; p.pone('tierra', { tono: 1.25 }).losa(8.6, 8.6, 0.1, { n: 4, hondo: 2.2, bisel: 0.25, chaflan: 0.8 });
    // el cuerpo, de dos pisos, y el ala de un piso, con el techo caído
    p.pone('postigo', v).caja(-3.6, 0.1, -3.3, 1.4, 2.95, 2.4, { sin: 'y-y+' }); p.pone('revoque').caja(-3.72, 2.95, -3.42, 1.52, 3.15, 2.52); p.pone('postigo', v).caja(-3.6, 3.15, -3.3, 1.4, 5.8, 2.4, { sin: 'y-y+' }); techo(p, -3.6, 1.4, -3.3, 2.4, 5.8, 1.7, { capa: 'colonial', timpano: 'revoque', alero: 0.5, filo: 'colonial' });
    p.pone('ladrillo').caja(-2.9, 6.2, -1.7, -2.1, 8.2, -0.9); p.pone('obra').caja(-3, 8.2, -1.8, -2, 8.4, -0.8);
    const muro = (L, g, x, z) => p.en(lugar(x, 0, z, { gy: g }), (o) => o.pone('ladrillo').perfil(L, -0.16, 0.16, { cerrado: true, suave: 0 })); muro([[0, 0], [2.7, 0], [2.7, 1.5], [2.2, 1.7], [1.9, 2.5], [1.1, 2.6], [0.8, 2.2], [0, 2.9]], 0, 1.4, 2.1); muro([[0, 0], [2.7, 0], [2.7, 2.3], [1.7, 2.4], [1.5, 2.9], [0, 2.9]], 0, 1.4, -2.9); muro([[-2.1, 0], [2.9, 0], [2.9, 2.2], [1.7, 2.3], [1.3, 1.1], [0.1, 0.9], [-0.4, 1.6], [-2.1, 1.5]], PI / 2, 4.05, 0);
    p.pone('viga', { tono: 1.7 }); for (const [z, a] of [[-1.9, 2.7], [-0.6, 0.5], [0.8, 2.5]]) p.barra([1.5, 2.8, z], [4.1, a, z + 0.2], 0.1, 4); cascotes(p, R, [[2.6, -0.6, 0.9], [3.2, 0.9, 0.7], [2.2, 1.2, 0.6], [4.6, 2.9, 0.6], [4.5, -1.7, 0.5]]);
    // la puerta, con toldo y bolsas; el balcón, con la tela del dueño
    p.pone('tablon', { tono: 0.6 }).caja(-1.6, 0.1, 2.35, -0.5, 2.3, 2.5); p.pone('obra').caja(-3.1, 3.05, 2.4, 0.9, 3.22, 3.6); p.pone('bando').caja(-3.1, 3.3, 3.5, 0.9, 4.1, 3.62, { sin: '' }); p.pone('viga', { tono: 1.5 }); for (const x of [-3, 0.8]) { p.barra([x, 3.2, 3.55], [x, 4.25, 3.55], 0.06, 4); p.barra([x, 2.2, 2.4], [x, 3.05, 3.4], 0.07, 4); }
    p.pone('bando'); for (const z of [-2.2, 1.2]) p.caja(-3.74, 3.2, z - 0.55, -3.62, 4.05, z + 0.55, { sin: '' }); p.caja(-2.6, 3.2, -3.44, 0.4, 3.95, -3.32, { sin: '' }); p.caja(1.42, 4.6, -1.9, 1.54, 5.5, 0.9, { sin: '' });   // paños colgados de los cuatro lados: de cualquier parte se ve de quién es
    parapeto(p, [[-3.6, 3.9], [-2.2, 4.1]], 0, 0.95, 0.6, { cerrado: false }); parapeto(p, [[0.1, 4.1], [1.6, 3.9]], 0, 0.95, 0.6, { cerrado: false });
    p.fino(() => { p.pone('tablon'); for (const [x, y] of [[-2.7, 4.5], [0.5, 1.6]]) for (const s of [-0.3, 0.15]) p.en(lugar(x, y + s, 2.52, { gz: s * 0.5 }), (o) => o.caja(-0.65, -0.1, -0.04, 0.65, 0.1, 0.05)); p.pone('bolsa'); for (const [x, y, z, g] of [[-3.68, 4.15, -0.5, 1], [1.48, 4.15, -0.9, 1], [-1.1, 4.15, -3.38, 0]]) p.en(lugar(x, y, z, { gy: g * PI / 2 }), (o) => o.caja(-0.6, -0.22, -0.16, 0.6, 0.1, 0.16)); });
    mastil(p, 0.9, 6.9, -0.45, 3, { ancho: 2.1, caida: 1.3, palo: 'viga' }); cajon(p, 2.2, 0.1, 3.4, 0.8, 0.5); tambor(p, -4, 0.1, 1.4, 'zinc', 0.35, 0.95); arbol(p, -4.1, 0, -3.9, 0.8, 3);
  },

  /** Búnker: hormigón bajo y grueso, medio enterrado, con una tronera ancha adelante por donde asoma la ametralladora. */
  bunker(p) {
    const R = azar(4), pl = [[-3.9, -2.9], [-2.7, -4], [2.7, -4], [3.9, -2.9], [3.9, 0.9], [2.1, 3.4], [-2.1, 3.4], [-3.9, 0.9]];
    p.pone('tierra', { tono: 1.1 }).tronco(pl.map(([x, z]) => [x * 1.13, z * 1.1]), [[-2.2, -0.4], [0.35, 0.2], [0.9, 0.75]], { sin: 'y-' }); p.pone('obra').tronco(pl, [[0, 0.1], [1.55, 0.3]], { sin: 'y-y+' }); p.pone('viga', { tono: 0.4 }).tronco(pl, [[1.5, 0.85], [2.15, 0.85]], { sin: 'y-y+' });
    // la tronera va de costado a costado del frente; atrás, pared. Arriba, la losa con visera
    p.pone('obra').tronco([[-3.9, -2.9], [-2.7, -4], [2.7, -4], [3.9, -2.9], [3.9, -0.4], [-3.9, -0.4]], [[1.5, 0.3], [2.2, 0.36]], { sin: 'y-y+' }); for (const [x, z] of [[-2.85, 1.8], [2.85, 1.8]]) p.caja(x - 0.3, 1.5, z - 0.3, x + 0.3, 2.2, z + 0.3);
    p.pone('obra', { tono: 1.08 }).tronco(pl.map(([x, z]) => [x * 1.03, z * 1.05]), [[2.15, 0.15], [2.35, 0], [2.75, 0.1], [3.1, 0.75]], { sin: '' }); p.pone('bando').tronco([[-1.7, -2.4], [1.7, -2.4], [1.7, 1.2], [-1.7, 1.2]], [[3.08, 0], [3.17, 0.05]], { sin: 'y-' });
    const e = [0, 1.75, 1.7]; p.parte('torre', e, () => p.pone('viga', { tono: 1.5 }).en(lugar(0, 1.55, 1.7), (o) => o.torno([[0.45, 0], [0.3, 0.2], [0, 0.2]], 8))); p.parte('canon', e, () => { p.pone('zinc', { tono: 0.7 }).caja(-0.2, 1.68, 1.4, 0.2, 2, 2.6, { bisel: 0.05 }); p.pone('viga', { tono: 1.4 }).barra([0, 1.86, 2.5], [0, 1.86, 4.6], 0.1, 6); p.barra([0, 1.86, 4.3], [0, 1.86, 4.75], 0.16, 6); }); p.boca(0, 1.86, 3.1);
    p.pone('tablon', { tono: 0.6 }).caja(-0.7, 0, -4.05, 0.7, 1.9, -3.8); parapeto(p, [[-1.6, -4.9], [-1.5, -4]], 0, 1, 0.55, { cerrado: false }); parapeto(p, [[1.6, -4.9], [1.5, -4]], 0, 1, 0.55, { cerrado: false }); mastil(p, -2.4, 2.7, -2.6, 3.4, { ancho: 2, caida: 1.25, palo: 'viga' });
    p.fino(() => { p.pone('hojas'); for (const [x, z, r] of [[-3.6, -3.4, 0.7], [3.9, -1.7, 0.6], [2.5, -3.1, 0.45], [-4.1, 1.7, 0.5]]) p.en(lugar(x, x > 2 && z < -3 ? 3 : 0.7, z, { e: [r, r * 0.6, r] }), (o) => o.torno([[0.9, -0.6], [1, 0], [0.6, 0.7], [0, 0.9]], 6, { suave: 60 })); for (const s of [-1, 1]) p.pone('viga', { tono: 1.5 }).barra([s * 1.9, 3, -1.8], [s * 1.9, 3.55, -1.8], 0.14, 6); }); cascotes(p, R, [[-3, 4.1, 0.5], [3.3, 3.9, 0.6]]);
  },

  /** Trinchera: dos taludes de tierra con bolsas, piso de tablas en zigzag y la tierra removida alrededor. Se pisa: va siguiendo la pendiente, y los de adentro quedan tapados hasta el pecho. */
  trinchera(p) {
    const R = azar(6), Z = [-5.6, -3.3, -0.9, 1.4, 3.6, 5.6], X = [0.35, -0.35, 0.35, -0.35, 0.35, -0.1];
    p.pone('tierra', { tono: 0.8 }); for (let i = 0; i < 5; i++) p.en(lugar((X[i] + X[i + 1]) / 2, 0, (Z[i] + Z[i + 1]) / 2), (o) => o.caja(-3, -1.2, -1.25, 3, 0.03 + (i & 1) * 0.015, 1.25, { sin: 'y-' }));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const a = [X[i] + s * 3.35, Z[i]], b = [X[i + 1] + s * 3.35, Z[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) / 2 + 0.18; p.en(lugar((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, { gy: Math.atan2(dx, dz) }), (o) => { o.pone('tierra', { tono: 1.15 }).perfil([[-s * 0.75, -1.2], [-s * 0.6, 0.85], [s * 0.3, 1.02], [s * 1.2, 0.55], [s * 2.3, 0.02], [s * 2.4, -1.2]], -l, l, { cerrado: true, suave: 40 }); o.pone('tablon', { tono: 0.85 }).caja(-s * 0.74 - 0.05, -0.2, -l, -s * 0.74 + 0.05, 0.86, l); });
      parapeto(p, [[a[0] + s * 0.1, a[1]], [b[0] + s * 0.1, b[1]]], 0.85, 0.5 + R() * 0.12, 0.62, { cerrado: false });
    }
    p.fino(() => { p.pone('tablon', { tono: 0.9 }); for (let k = 0; k < 11; k++) { const z = -5 + k, x = 0.35 * cos((z + 5.6) * 1.35); p.en(lugar(x, 0.05, z, { gy: (R() - 0.5) * 0.2 }), (o) => o.caja(-1.1, 0, -0.32, 1.1, 0.08, 0.32)); } p.pone('viga', { tono: 1.5 }); for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) p.barra([X[i] + s * 2.55, 0, Z[i]], [X[i] + s * 2.6, 1.25, Z[i]], 0.08, 4); });
    p.pone('bando'); for (const [s, i] of [[-1, 1], [1, 3]]) p.en(lugar((X[i] + X[i + 1]) / 2 + s * 4.1, 0.9, (Z[i] + Z[i + 1]) / 2, { gz: -s * 0.5 }), (o) => o.caja(-0.85, 0, -1, 0.85, 0.07, 1)); mastil(p, 3.7, 0.9, -4.6, 3, { ancho: 1.9, caida: 1.2, palo: 'viga' }); cajon(p, -1.6, 0.03, -4.9, 0.7, 0.4); cajon(p, 1.7, 0.03, 4.7, 0.6, 1);
  },

  /** Nave caída: un carguero de los grandes, de panza en el surco que abrió, con un ala quebrada; en el lomo sigue andando su lanzacohetes. */
  caida(p) {
    const R = azar(9); p.pone('tierra', { tono: 0.75 }).en(lugar(0, 0, -0.5), (o) => o.tronco(poli(9, 5.7, 0.2, 5), [[-2, 0], [0.1, 0.3], [0.32, 1.6]], { sin: 'y-' })); p.pone('tierra', { tono: 1.1 }); for (const [x, z, g, l] of [[-3.1, 1, 0.12, 3.6], [3.2, 0.4, -0.15, 3.2]]) p.en(lugar(x, 0, z, { gy: g }), (o) => o.perfil([[-1.1, -1], [-0.9, 0.2], [0, 0.95], [1, 0.15], [1.1, -1]], -l, l, { cerrado: true, suave: 40 }));
    // el cuerpo, clavado de trompa y volcado un poco
    p.en(lugar(0, 1.35, -0.3, { gx: 0.075, gz: 0.1 }), (o) => {
      const sec = (r, e = 0.86) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return [sin(a) * r, cos(a) * r * e]; }); const E = [[-5.9, 1], [-4.4, 1.55], [-2, 1.95], [2, 1.95], [3.9, 1.6], [5.3, 0.9], [5.9, 0.25]];
      for (let k = 0; k + 1 < E.length; k++) { o.pone(k === 2 ? 'zinc' : k === 5 ? 'viga' : 'zinc', { tono: k & 1 ? 0.95 : 1.15 }); const a = sec(E[k][1]).map(([x, y]) => o.v([x, y, E[k][0]])), b = sec(E[k + 1][1]).map(([x, y]) => o.v([x, y, E[k + 1][0]])); for (let i = 0; i < 12; i++) { const j = (i + 1) % 12; o.q(a[j], b[j], b[i], a[i], 45); } }
      o.pone('viga', { tono: 0.5 }).tapa(sec(1).map(([x, y]) => [x, y, -5.9])); o.pone('bando').caja(-1.99, -0.35, -1.6, 1.99, 0.35, -0.7, { sin: '' }); o.pone('foco', { tono: 0.35 }).en(lugar(0, 0.72, 4.15, { gx: 0.5 }), (q) => q.caja(-0.85, -0.12, -0.5, 0.85, 0.32, 0.6, { bisel: 0.12 }));
      // cola, ala entera, ala quebrada y motores
      o.pone('zinc', { tono: 0.9 }).en(lugar(0, 1, -5), (q) => q.perfil([[-0.12, 0], [-0.12, 2.3], [0.12, 2.3], [0.12, 0]], -0.8, 0.9, { cerrado: true, suave: 0 })); o.pone('bando').caja(-0.15, 2.4, -5.75, 0.15, 3.35, -4.15); o.pone('zinc').caja(-2.4, 0.75, -5.7, 2.4, 0.92, -4.7);
      o.en(lugar(-1.7, 0.55, -0.6, { gz: 0.2, gy: 0.18 }), (q) => { q.pone('zinc', { tono: 1.05 }).caja(-3.9, -0.12, -0.95, 0.2, 0.14, 0.95, { bisel: 0.08 }); q.pone('zinc', { tono: 0.7 }).barra([-2.2, -0.35, -1.1], [-2.2, -0.35, 1.4], 0.5, 9); q.pone('viga', { tono: 0.5 }).barra([-2.2, -0.35, 1.35], [-2.2, -0.35, 1.46], 0.4, 9); });
      o.en(lugar(1.7, 0.5, -0.6, { gz: -0.1 }), (q) => q.pone('zinc', { tono: 1.05 }).perfil([[-0.2, -0.14], [1.5, -0.12], [1.9, 0], [1.4, 0.14], [-0.2, 0.14]], -0.95, 0.95, { cerrado: true, suave: 0 }));
      o.fino(() => { o.pone('viga', { tono: 1.5 }); for (const y of [-0.5, 0, 0.5]) o.barra([-1.93, y, -3.4], [-1.97, y, 2], 0.05, 3); for (const z of [-3.2, -2.2, 1, 2]) o.en(lugar(0, 0, z), (q) => ronda(8, (a) => q.barra([sin(a) * 1.9, cos(a) * 1.64, 0], [sin(a + PI / 4) * 1.9, cos(a + PI / 4) * 1.64, 0], 0.07, 3, { puntas: false }))); });
    });
    p.pone('zinc', { tono: 1.05 }).en(lugar(4.5, 0.35, 1.8, { gy: 0.7, gz: 0.35, gx: 0.12 }), (o) => { o.caja(-1.6, -0.1, -0.85, 1.4, 0.14, 0.85, { bisel: 0.06 }); o.pone('bando').caja(0.2, 0.13, -0.86, 0.9, 0.18, 0.86); }); lanza(p, 0, 3.15, -1.2); cascotes(p, R, [[4.8, -2.6, 0.5], [-4.9, 3.3, 0.55], [2.2, 5.2, 0.6], [-1.9, 5.4, 0.5]], 'tierra'); mastil(p, -0.9, 3, -4, 2.8, { ancho: 1.9, caida: 1.2, palo: 'viga' });
    parapeto(p, [[-1.9, -5.5], [-0.7, -5.9]], 0, 0.8, 0.55, { cerrado: false }); tambor(p, 4.2, 0, -4.2, 'viga', 0.36, 0.95); cajon(p, 3.4, 0, -4.7, 0.8, 0.8);
  },

  /** Barco encallado: una lancha de patrulla de costado en la playa, con el casco picado y su lanzacohetes en la proa. */
  encallado(p) {
    const R = azar(14); p.pone('tierra', { tono: 1.5 }).tronco(poli(10, 5.6, 0.1, 6), [[-2, 0], [0.05, 0.4], [0.4, 2.1]], { sin: 'y-' });
    p.en(lugar(0, 0.75, 0, { gz: 0.13, gx: -0.045 }), (o) => {
      const E = [[-5.8, 1.75, 0], [-3, 2.05, -0.05], [1, 2.05, 0], [3.6, 1.5, 0.25], [5.5, 0.55, 0.55], [6.3, 0.06, 0.75]], sec = ([z, w, y]) => [[-w, 1.75 + y, z], [-w * 0.94, 0.75 + y, z], [-w * 0.6, -0.2 + y * 1.3, z], [0, -0.75 + y * 1.7, z], [w * 0.6, -0.2 + y * 1.3, z], [w * 0.94, 0.75 + y, z], [w, 1.75 + y, z]];
      for (let k = 0; k + 1 < E.length; k++) { const a = sec(E[k]).map((q) => o.v(q)), b = sec(E[k + 1]).map((q) => o.v(q)); for (let i = 0; i < 6; i++) { o.pone(i === 0 || i === 5 ? 'zinc' : 'viga', { tono: i === 0 || i === 5 ? 1.1 : 1.5 }); o.q(a[i], a[i + 1], b[i + 1], b[i], 40); } const c = [E[k], E[k + 1]]; o.pone('tablon', { tono: 0.8 }); o.q(o.v([-c[0][1] * 0.98, 1.6 + c[0][2], c[0][0]]), o.v([-c[1][1] * 0.98, 1.6 + c[1][2], c[1][0]]), o.v([c[1][1] * 0.98, 1.6 + c[1][2], c[1][0]]), o.v([c[0][1] * 0.98, 1.6 + c[0][2], c[0][0]]), 0); }
      o.pone('viga', { tono: 1.4 }).tapa(sec(E[0])); o.pone('bando'); for (const s of [-1, 1]) o.caja(s * 2.06 - 0.05, 1, -2.6, s * 2.06 + 0.05, 1.5, 0.6);
      // la cabina, con vidrios, el palo con la bandera y la chimenea
      o.pone('zinc', { tono: 1.25 }).caja(-1.35, 1.55, -3.4, 1.35, 3.3, 0.2, { bisel: 0.12, sin: 'y-' }); o.pone('viga', { tono: 0.6 }).caja(-1.37, 2.4, -2.9, 1.37, 2.95, 0.24, { sin: '' }); o.pone('zinc', { tono: 1.1 }).caja(-1.55, 3.3, -3.6, 1.55, 3.45, 0.55, { bisel: 0.05 }); o.pone('bando').caja(-0.45, 3.45, -3.1, 0.45, 4.35, -2.2, { bisel: 0.08 }); o.pone('viga').caja(-0.47, 4.3, -3.12, 0.47, 4.5, -2.18);
      o.pone('viga', { tono: 1.5 }).barra([0.7, 3.4, -0.9], [0.7, 5.6, -0.9], 0.07, 4); o.fino(() => { o.barra([-0.1, 4.8, -0.9], [1.5, 4.8, -0.9], 0.05, 3); for (const s of [-1, 1]) { for (const z of [-5.5, -4.6, 0.9, 1.9, 2.9]) o.barra([s * (z > 2 ? 1.68 : 1.95), 1.6, z], [s * (z > 2 ? 1.7 : 1.97), 2.35, z], 0.045, 3); o.barra([s * 1.95, 2.35, -5.5], [s * 1.95, 2.35, -4.6], 0.04, 3); o.barra([s * 1.96, 2.35, 0.9], [s * 1.7, 2.37, 2.9], 0.04, 3); } o.pone('viga', { tono: 0.4 }).caja(-1.99, 0.25, 1.2, -1.7, 0.95, 2.1); });
    });
    lanza(p, 0.1, 2.6, 2.4); mastil(p, -0.7, 4.1, -3.3, 2.6, { ancho: 1.9, caida: 1.2, palo: 'viga' }); p.fino(() => { p.pone('viga', { tono: 1.4 }).barra([3.1, 0.2, 4.6], [4.3, 0.35, 3.4], 0.09, 4); p.barra([3.3, 0.25, 3.6], [4.1, 0.3, 4.4], 0.07, 4); p.pone('cano', { tono: 0.5 }).barra([0.6, 2, 5.6], [3.6, 0.25, 4], 0.05, 3); }); cascotes(p, R, [[-3.6, 3.7, 0.6], [-4.4, -1, 0.5], [3.9, -3.2, 0.55]], 'tierra'); tambor(p, -3.8, 0, -3.9, 'cano', 0.36, 0.95); cajon(p, 3.5, 0, -1.2, 0.8, 0.6); cajon(p, 4.2, 0, -0.6, 0.6, 0.1);
  },

  /** Fortaleza vieja: zócalo de piedra en ocho lados, muralla de ladrillo con troneras, cuatro bastiones y, en la torre del medio, un cañón enorme que da toda la vuelta. Un costado está venido abajo. */
  fortin(p) {
    const R = azar(21); p.pone('tierra', { tono: 1.2 }).losa(17.2, 17.2, 0.15, { n: 6, hondo: 3, bisel: 0.4, chaflan: 4 }); const pl = poli(8, 7.6);
    p.pone('obra').tronco(pl, [[0.1, 0], [1.5, 0.35]], { sin: 'y-y+' }); p.pone('ladrillo').tronco(pl, [[1.5, 0.45], [3.9, 0.6]], { sin: 'y-y+' }); p.pone('obra', { tono: 1.1 }).tronco(pl, [[3.85, 0.4], [4.2, 0.35], [4.2, 1.5]], { sin: 'y-y+' }); p.pone('tierra', { tono: 1.3 }).tronco(poli(8, 6.2), [[4.0, 0], [4.05, 0.1]], { sin: 'y-' });
    // almenas, menos donde se cayó
    p.pone('ladrillo', { tono: 1.05 }); ronda(16, (a, i) => { if (i === 5 || i === 6 || i === 7) return; const r = 6.75 * (i & 1 ? 0.975 : 1); p.en(lugar(sin(a) * r, 4.15, cos(a) * r, { gy: a }), (o) => o.caja(-0.75, 0, -0.4, 0.75, 0.85, 0.4)); }, PI / 16);
    // bastiones en las cuatro esquinas
    for (const [s, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const x = s * 5.7, z = q * 5.7, roto = s > 0 && q < 0; p.en(lugar(x, 0, z), (o) => { o.pone('obra').torno([[2.15, 0], [1.95, 1.4]], 10); o.pone('ladrillo').torno(roto ? [[1.95, 1.4], [1.8, 2.7], [1.3, 2.6]] : [[1.95, 1.4], [1.8, 4.8]], 10); if (roto) { o.pone('escombro').torno([[1.4, 2.4], [0.9, 3], [0, 3.1]], 7); return; } o.pone('obra', { tono: 1.1 }).torno([[2, 4.75], [2.1, 5.05], [2.1, 5.7], [1.7, 5.7], [1.7, 5.1], [0, 5.1]], 10); o.pone('viga', { tono: 0.4 }).en(lugar(0, 0, 0, { gy: Math.atan2(s, q) }), (w) => w.caja(-0.2, 2.6, 1.6, 0.2, 3.7, 1.92)); o.pone('bando').en(lugar(0, 0, 0, { gy: Math.atan2(s, q) }), (w) => w.caja(-0.65, 3.95, 1.75, 0.65, 4.75, 2.02)); }); }
    // la torre del medio y el cañón
    p.pone('obra').torno([[4.1, 4], [3.8, 5.6], [4.15, 5.8], [4.15, 6.4], [3.5, 6.5]], 14, { suave: 25 }); p.pone('bando').torno([[3.93, 4.75], [3.9, 5.35]], 14, { suave: 25 }); const e = [0, 6.4, 0]; p.pone('viga', { tono: 1.2 }).en(lugar(0, 6.3, 0), (o) => o.torno([[3.6, 0], [3.5, 0.25], [0, 0.25]], 14));
    p.parte('torre', e, () => { p.pone('zinc', { tono: 0.72 }).tronco([[-2.5, -2.3], [-1.7, -3], [1.7, -3], [2.5, -2.3], [2.5, 1.2], [1.5, 2.6], [-1.5, 2.6], [-2.5, 1.2]], [[6.55, 0], [7.5, 0.05], [8.7, 0.75]], { sin: 'y-' }); p.pone('bando').tronco([[-1.2, -1.9], [1.2, -1.9], [1.2, 0.8], [-1.2, 0.8]], [[8.68, 0], [8.8, 0.08]], { sin: 'y-' }); p.pone('viga', { tono: 1.3 }).en(lugar(-1.1, 8.65, -1.3), (o) => o.torno([[0.5, 0], [0.45, 0.45], [0, 0.5]], 8)); p.fino(() => { p.pone('viga', { tono: 1.5 }); for (const s of [-1, 1]) for (const z of [-1.6, -0.6, 0.4]) p.barra([s * 2.42, 7.3, z], [s * 2.55, 7.3, z], 0.12, 5); }); });
    p.parte('canon', e, () => { p.pone('zinc', { tono: 0.6 }).caja(-0.75, 7.05, 1.9, 0.75, 8.25, 3.1, { bisel: 0.15 }); p.en(lugar(0, 7.65, 2.6, { gx: -0.07 }), (o) => { o.pone('viga', { tono: 1.35 }).barra([0, 0, 0], [0, 0, 6.2], 0.34, 9); o.pone('bando').barra([0, 0, 1.2], [0, 0, 1.9], 0.41, 9); o.pone('viga', { tono: 0.9 }).barra([0, 0, 5.5], [0, 0, 6.6], 0.48, 9); }); }); p.boca(0, 8.1, 9.3);
    // el costado caído, la puerta con su escalera, y la bandera
    p.pone('escombro').en(lugar(5.9, 0, -1.9, { gy: 0.4 }), (o) => o.torno([[3, -0.3], [2.2, 1], [1, 2.4], [0, 2.8]], 9)); cascotes(p, R, [[7.9, 1.2, 0.9], [8, -4.7, 0.8], [6.3, 2.6, 0.6], [3.6, -7.9, 0.8], [-7.9, -2.2, 0.6]]); p.pone('tablon', { tono: 0.55 }).caja(-1.1, 0.1, -7.35, 1.1, 2.9, -6.7); p.pone('obra', { tono: 1.1 }).caja(-1.5, 2.9, -7.5, 1.5, 3.3, -6.6);
    parapeto(p, [[-3, -8.2], [-1.6, -8.3]], 0.1, 1, 0.65, { cerrado: false }); parapeto(p, [[1.6, -8.3], [3, -8.2]], 0.1, 1, 0.65, { cerrado: false }); mastil(p, -3.4, 4.1, -4.2, 7.6, { ancho: 3.4, caida: 2.1, palo: 'viga', r: 0.11 }); tambor(p, 3.7, 4.1, 4, 'viga', 0.36, 0.95); cajon(p, -4.1, 4.1, 3.3, 0.9, 0.5); cajon(p, -3.3, 4.1, 4, 0.7, 1);
  },
};
