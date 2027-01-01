/** La Federación de los Pueblos Africanos: el obrero y la bestia. Qué es cada campo: ../obrero.mjs y ../injerto.mjs.
 *   node tools/modelos/convertir.mjs APF --tipos obr,bes --en /tmp/x      y para verlos: node tools/modelos/retrato.cjs APF obr --en /tmp/x */
import { leer } from '../leer.mjs';
import { liso, web } from '../obrero.mjs';
import { lugar } from '../solidos.mjs';
import { AFUSTE, afuste } from '../afuste.mjs';
const { min, max, sin, PI } = Math, LATERITA = web(0xa8502c), CREMA = web(0xf0e6cf), OSCURO = web(0x4a2418), ANIL = web(0x173f82), TERRACOTA = web(0xb05a34), NEGRO = web(0x1d2126), OCRE = web(0xc08a36), NARANJA = web(0xd9661a);
/** Obrero de obra comunitaria: casco de obra añil, de ala corta, con una guarda terracota y negra a la vuelta, y auriculares de radio con antena. Sobre el trigo, el azul es lo que más se despega. Sin crema: naranja, blanco y azul juntos eran otra cosa. */
export const OBRERO = {
  cuerpo: 'asalto', casco: ANIL, mas: [NEGRO, TERRACOTA], pantalon: web(0x6f6a5c), lona: web(0x5c6b41), tiras: OCRE,
  sombrero: (c) => {
    c.de(9).torno([[0.178, 0.045], [0.16, 0.12], [0.1, 0.18], [0, 0.198]], 12, { suave: 60 }); c.torno([[0.15, -0.04], [0.2, -0.03], [0.203, -0.008], [0.178, 0.004]], 12); c.tronco([[-0.115, -0.15], [0.115, -0.15], [0.085, -0.25], [-0.085, -0.25]], [[-0.04, 0], [-0.008, 0]], { sin: '' });
    for (let i = 0; i < 12; i++) c.de(i % 3 ? 11 : 10).torno([[0.182, 0], [0.18, 0.05]], 1, { arco: PI / 6, desde: (i * PI) / 6 });
    for (const s of [-1, 1]) c.de(10).en(lugar(s * 0.15, -0.085, 0.0, { gz: -s * PI / 2 }), (o) => o.torno([[0.07, -0.03], [0.065, 0.055], [0, 0.06]], 7)); c.barra([0.2, -0.05, 0.03], [0.21, 0.27, 0.06], 0.013, 3);
  },
};
/**
 * La guarda viene roja, amarilla y verde, que son colores de banderas y movimientos de hoy: acá va laterita, crema y barro oscuro (con añil quedaba otra bandera). Lo que no es de color fuerte queda como está,
 * y el naranja también, que es el de la facción: el amarillo se reconoce porque tiene más de la mitad de verde que de rojo, y el rojo porque casi no tiene. El amarillo va de a poco, según lo puro que sea:
 * con un corte seco, la chapa color arena quedaba salpicada de blanco. `dorada`: la pieza entera es de ese amarillo (el obús, la ametralladora), y ahí se deja.
 */
const suave = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tine = (c, dorada = false) => {
  const M = max(...c), m = min(...c), l = min(1, M * 1.6), q = m / M; if (c[1] > c[0] * 1.15 && c[1] > c[2] * 1.7) return { c: OSCURO.map((v) => v * (0.7 + l)) }; if (M < 0.03 || q > 0.3) return;
  if (c[1] < c[0] * 0.25) return { c: LATERITA.map((v) => v * (0.5 + l)) }; const w = dorada ? 0 : suave(0.09, 0.03, q) * suave(0.42, 0.5, c[1] / c[0]); if (w > 0) return { c: c.map((v, k) => v + (CREMA[k] * (0.4 + 0.6 * l) - v) * w) };
};
const todo = (p, n, c) => tine(c), dorado = (p, n, c) => tine(c, true);
export const RETOCA = { tan: todo, art: dorado, mg: dorado, nav: todo, at: todo };
/** El Guepardo traía un caño de juguete sobre la cabina, y el tiro salía a un metro de la punta: en su lugar va la doble que le cuelga el shooter, con el escudo naranja y el canto ocre. */
export const INJERTA = { exp: { arma: (K) => { K.modelo('APF_explorador', { sin: ['CabMount'], retoca: todo }); afuste(K, 'Carriage', [0, 2.03, -1.2], { chapa: NARANJA, filo: OCRE }); }, piezas: AFUSTE } };

/**
 * El Tembo: la fortaleza del mod, un cerco redondo que anda sobre ocho ruedas gemelas, con canto de bloques y la torre cónica al medio. El juego deja girar una sola torre: va la de adelante, más grande, en el eje.
 * El rojo de los bloques pasa a terracota y el amarillo a un ocre arenoso, que son los de sus edificios: rojo, amarillo y verde puros, juntos, son bandera de hoy.
 * La cubierta era casi negra y, con el cielo encima, tomaba manchones violetas: va de chapa pareja color arena, como sus otros carros, y de la pintura vieja quedan sólo las juntas. Los paños azules, a ocre.
 */
const CUBIERTA = web(0x8a7649), RAIZ = (p) => Math.hypot(p[0], p[2]);
const bloque = (p, n, c) => { const M = max(...c); if (n[1] > 0.6 && p[1] > 2.38 && p[1] < 2.95 && RAIZ(p) > 1.05 && M < 0.14) return { c: CUBIERTA.map((v) => v * (0.5 + 0.5 * suave(0.002, 0.016, M) + 0.12 * suave(0.02, 0.1, M))) }; if (c[2] > c[0] * 1.15 && M > 0.03) return { c: OCRE.map((v) => v * min(1, 0.35 + M * 2)) }; const claro = n[1] > 0.6 ? { c: c.map((q) => q * 1.45) } : undefined; if (M < 0.05 || c[0] < M) return claro; const v = c[1] / c[0], a = c[2] / c[0]; if (v < 0.34 && a < 0.42) { const l = min(1.25, 0.35 + M * 1.7); return { c: TERRACOTA.map((t) => t * l) }; } if (v > 0.38 && v < 0.8 && a < 0.3) { const l = min(1.1, 0.3 + M * 1.15); return { c: [0.56 * l, 0.35 * l, 0.14 * l] }; } return claro; };
export const BESTIA = {
  arma: (K) => {
    const e = 0.073, h = () => K.idx.hull;
    K.modelo('APF_fortaleza', { en: lugar(0, 0, 0, { e }), sin: ['torre_L', 'torre_R', /^chica/, 'antena', 'gancho'], retoca: bloque });
    K.modelo('APF_fortaleza', { en: K.sobre('APF_fortaleza', 'torre_L', [0, 2.65, -2.45], { e: 0.1 }), cuelga: 'hull', solo: ['torre_L'], pre: 'g_', gira: { torre_L: { gy: -0.2445 } }, retoca: bloque });
    K.mueve('radar', (k) => ({ gy: k * 2 * PI })); K.mueve('grua', (k) => ({ gy: 0.12 * sin(k * 2 * PI) }));
    // tapas donde estaban las torretas chicas
    for (const s of [-1, 1]) K.de(K.pinta(liso(web(0x4f5a3a), 0.75)), h()).en(lugar(s * 2.2, 2.66, -1.8), (o) => o.torno([[0.62, -0.1], [0.62, 0.1], [0.45, 0.2], [0, 0.22]], 10, { suave: 30 }));
  },
  // la boca va corrida: `gira` endereza el dibujo del caño, que en la fortaleza mira en diagonal, pero no mueve sus huesos
  piezas: { casco: 'hull', torre: 'g_torre_L', canon: 'g_canon_L', boca: [['g_muzzle_torre_L', 1.131, 0, -0.14]], rueda: 'eje_1', resorte: [60, 8, 0.7] },
};
/** El Kiboko: la bestia del shooter, achicada. Los campos, en ../convertir.mjs. */
export const UNICA = { k: 'kib', arma: () => leer('APF_bestia@6.6'), piezas: { casco: 'Body', torre: 'Turret', canon: 'Elevation', culata: 'Breech', boca: [['Breech', 0, 0, -1.6]], rueda: 'LWheel1' }, tex: 'exp', meta: [3000, 1500] };
