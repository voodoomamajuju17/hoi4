import { derivar, enCasa, mio, pueblo, refuerza } from './derivar.js';
import { EFE } from './EFE.js';
import { other } from './index.js';

/** Eurasia de los Atamanes: gorros de piel, abrigos largos y tanques con un reactor atrás. Cada aldea es una fortaleza, y el puente se cobra. */
export const ZWE = derivar(EFE, pueblo({
  id: 'ZWE', name: 'Eurasia de los Atamanes', short: 'ZWE', pais: 'los Atamanes', gente: 'La hueste de los Atamanes', lema: 'En sus puntos aguantan más. Cada punto que les sacan se paga: es el peaje.',
  color: '#8fa0ad', hud: '#c2d2de', claro: '#d6e2eb', oscuro: '#3b4f5e', fondo: '#262f37', acento: '#a3b6c4', boton: ['#a3b6c4', '#0b1014'], luz: 0xffb46a,
  dibujo: '<path d="M9 33 33 12M33 33 9 12M25 11l-5 12 4-1-5 11"/>', insignia: { galon: 'v', pieza: 'engranaje' }, voz: 7,
  trato: 'Kozak ', nombres: ['Tkachenko', 'Sych', 'Bekov', 'Kozlova', 'Voronov', 'Sokolov', 'Kravets', 'Zaitseva', 'Melnyk', 'Orlov', 'Hrytsenko', 'Belov', 'Shevchuk', 'Lazareva', 'Bondar', 'Turov', 'Yakovenko', 'Rubin', 'Dovzhenko', 'Panin', 'Koval'],
  vehiculos: ['Reaktor', 'Orda 08', 'Baba Yagá', 'Sokol', 'Ametralladora del Molino', 'Antiaéreo Campanario', 'Obús Abuela'],
  armas: ['del Dniéper', 'del Atamán', 'de Jinete', 'del Metro', 'Lobera', 'de Tren', 'de Trineo', 'del Silo', 'de Enero', 'Tundra', 'Urales', 'Samovar', 'Cosaco', 'Halcón', 'Sable', 'Mamut', 'Abeja'],
  rangos: ['Recién venido', 'Mozo de cuadra', 'Kozak', 'Kozak viejo', 'Prikazny', 'Uriádnik', 'Uriádnik mayor', 'Vájmistr', 'Podjorunzhi', 'Jorunzhi', 'Sótnik', 'Podyesaúl', 'Yesaúl', 'Polkóvnik', 'Hetman', 'Atamán'],
  radio: {
    sigue: ['Con vos, y con el caballo.', 'Vamos detrás tuyo.', 'Te sigo hasta el Volga.'], punto: ['Vamos a {x}, a cobrar.', 'A {x}, hermanos.'], defiende: ['{x} es nuestra aldea.', 'Por {x} no pasa nadie gratis.'],
    aca: ['Acá se levanta el peaje.', 'De acá no nos corre ni enero.', 'Puesto tomado.'], ataca: ['Ese es mío.', 'A sablazos con ese.', 'Fuego sobre {x}.'], sube: ['Arriba, que arranca.', 'Hacé lugar.'], baja: ['Acá me bajo.', 'Pie a tierra.'], libre: ['Cada uno a su puente.', 'La estepa es ancha.'],
    abatido: ['Pagó.', 'Uno que no vuelve al sur.', 'Que lo tape la nieve.'], cae: ['¡Me dieron!', '¡Hermanos, caí!'], voy: ['¡Aguantá, voy!', '¡Ya llego, no te congeles!'], arriba: ['Arriba, que hace frío.', 'Listo, seguí.'], gracias: ['Te debo un trago.', 'Gracias, hermano.'], muerto: ['Perdimos a {x}. Una vela para él.'], vuelve: ['Volví a la hueste.', 'Presente.'], nadie: ['No llego, tiran de todos lados.'], artilleria: ['Canta la Abuela. Tápense los oídos.'],
  },
  soldado: { luz: 0xffb060, tono: [1.22, 1.2, 1.18], tejido: 1 }, aire: { luz: 0xffca8a }, avion: 'bombas', armonico: 0.6,
  piezas: {
    tanque: { casco: 'hull', resorte: [52, 7, 1.1], gira: ['arma', 0.7, 0.27], art: ['arma', 'arma', ['muzzle_arma'], ['arma', 0, 0.62, 0.62]], mira: ['canon', 0.55, 0.5, -0.4], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.3, 0.1, -1.2]], rueda: 't1_D' },
    explorador: { casco: 'hull', resorte: [80, 8, 1.4], ruedas: [['eje_D0', 1], ['eje_I0', 1], ['eje_D1', 0.6], ['eje_I1', 0.6], ['eje_D2', 0], ['eje_I2', 0], ['eje_D3', 0], ['eje_I3', 0], ['eje_D4', 0], ['eje_I4', 0]], mira: ['canon', 0, 0.42, 0.4], torre: 'torre', canon: 'canon', boca: ['muzzle_canon_a', 'muzzle_canon_b'], coax: ['muzzle_canon_a', 'muzzle_canon_b'], rueda: 'eje_D0' },
    nave: { mira: ['hull', 0, 0.75, -2.8], boca: ['boca'], pods: ['muzzle_misil_A', 'muzzle_misil_B', 'muzzle_misil_C', 'muzzle_misil_D'], misiles: ['misil_A', 'misil_B', 'misil_C', 'misil_D'], palas: ['rotor_a', 'rotor_b'], zancas: [['pata_D', 0.95], ['pata_I', 0.95]], vientre: 0.1 },
    avion: { mira: ['hull', 0, 1.1, -2.7], boca: ['boca'], pods: ['muzzle_misil_A', 'muzzle_misil_B', 'muzzle_misil_C', 'muzzle_misil_D'], misiles: ['misil_A', 'misil_B', 'misil_C', 'misil_D'], alto: 1.35, patas: [[0, -0.6, -2.8], [0.9, -0.6, 1.6], [-0.9, -0.6, 1.6]], punta: [3.6, 0.05, 1] },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.05], giros: { torre: [0.02, 1, 0.04], canon: [-0.12, 0, 0] }, cajas: [[0, 0, 3.4, 1.7, 6.5], [0, 0, 2.2, 2.4, 2.4]] },
    explorador: { y: -0.18, inclina: [0.03, 0.09], giros: { torre: [0.02, 2, 0.03], canon: [-0.2, 0, 0] }, cajas: [[0, 0, 2, 2, 5.8]] },
    nave: { y: 0.7, inclina: [-0.06, 0.2], giros: { rotor_a: [0.05, 0.4, 0.06] }, cajas: [[0, 0, 1.9, 1.8, 7.4]] },
  },
  /** El peaje: el que les toma un punto paga con refuerzos. */
  sistema: (war, t) => ({
    cobrado: 0, ult: -99, dano(s) { return enCasa(war, t, s.pos) ? 0.8 : 1; }, danoVeh(v) { return enCasa(war, t, v.pos, 24) ? 0.86 : 1; },
    punto(f, dueno, antes) { if (antes !== t || war.sab || war.over) return; const n = 4; this.cobrado += n; this.ult = war.time; refuerza(war, other(t), -n); war.anuncia(t, 'El peaje', war.me.team === t ? `Entrar en ${f.name} les costó ${n} refuerzos` : `Entrar en ${f.name} te costó ${n} refuerzos`); },
    barra() { const n = war.held[t] ?? 0; return { texto: this.cobrado ? `Peaje cobrado: ${this.cobrado}` : `Aldeas en pie: ${n}`, k: n / Math.max(1, war.flags.length), alerta: war.time - this.ult < 4 }; },
    pista(f, dueno) { return dueno === t ? `${mio(war, t)} aldea: adentro aguantan más` : null; },
  }),
}, { tela: 0x3d5a78 }));
