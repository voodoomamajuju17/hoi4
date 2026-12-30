import { derivar, pueblo, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

/** Amazonia del Coronel: ponchos de hojas, un tanque con dientes y senderos que muerden. Cuanto más dura la pelea, más pelea la selva por ellos. */
const NIVEL = [90, 210, 360], ROMANO = ['I', 'II', 'III', 'IV'];
export const ZWB = derivar(EFE, pueblo({
  id: 'ZWB', name: 'Amazonia del Coronel', short: 'ZWB', pais: 'la Amazonia', gente: 'La milicia del río', lema: 'Sus puntos están llenos de trampas, y cuanto más dura la batalla, más muerde la selva.',
  color: '#3f8f6b', hud: '#76cfa4', claro: '#9adfbd', oscuro: '#175238', fondo: '#1b3528', acento: '#55ab83', boton: ['#e39a3c', '#170d02'], luz: 0xffa850,
  dibujo: '<path d="M10 33 32 13M21 9l8 13-6-1 5 9H14l5-9-6 1z"/>', insignia: { galon: 'v', pieza: 'hoja' }, voz: 10,
  trato: '', nombres: ['Arruda', 'Tapajós', 'Moraes', 'Munduruku', 'Bastos', 'Silveira', 'Tikuna', 'Barbosa', 'Ribeiro', 'Xavante', 'Souza', 'Kayapó', 'Lima', 'Nogueira', 'Yawanawá', 'Pantoja', 'Cardoso', 'Baniwa', 'Teles', 'Macuxi', 'Rocha'],
  vehiculos: ['Mapinguari', 'Bugre', 'Gavilán comprado', 'Arara comprada', 'Ametralladora de Palafito', 'Antiaéreo Dosel', 'Obús Sumaúma'],
  armas: ['del Seringal', 'del Coronel', 'de Canoa', 'de Manaos', 'Onza', 'de Lancha', 'de Balsa', 'Tapir', 'del Dosel', 'Yaguareté', 'Anaconda', 'Zarabatana', 'Curare', 'Harpía', 'Piraña', 'Yacaré', 'Tucán'],
  rangos: ['Remero', 'Hachero', 'Baqueano', 'Rastreador', 'Rastreador viejo', 'Cabo de lancha', 'Sargento de río', 'Patrón de balsa', 'Práctico', 'Teniente de selva', 'Capitán de cañonera', 'Capitán de río', 'Mayor', 'Capitán general', 'Mariscal del Dosel', 'Muro Verde'],
  radio: {
    sigue: ['Piso donde vos pisás.', 'Detrás tuyo, despacito.', 'Te seguimos.'], punto: ['A {x}, por el sendero viejo.', 'Vamos a {x}.'], defiende: ['{x} está sembrado. Que vengan.', 'Aguantamos {x}.'],
    aca: ['Nos hacemos árbol.', 'Acá nos quedamos.', 'Quietos, que no nos vieron.'], ataca: ['Ese ya pisó la rama.', 'Lo tengo.', 'Todos sobre {x}.'], sube: ['Arriba, que hay barro.', 'Subimos.'], baja: ['Bajamos.', 'Sigo por el monte.'], libre: ['Cada uno a su árbol.', 'La selva sabe.'],
    abatido: ['Se lo llevó la selva.', 'Uno menos.', 'Abono.'], cae: ['¡Me dieron!', '¡Compadre, caí!'], voy: ['¡Aguantá, voy!', '¡Ya llego, compadre!'], arriba: ['Arriba, compadre.', 'Con esa hierba se te pasa.'], gracias: ['Te debo un pescado.', 'Gracias, compadre.'], muerto: ['El río se llevó a {x}.'], vuelve: ['Volví por el río.', 'Presente.'], nadie: ['No llego, está todo batido.'], artilleria: ['Ruge la Sumaúma. Abajo.'],
  },
  soldado: { luz: 0xffb060, tono: [1.24, 1.2, 1.16], tejido: 1 }, aire: { luz: 0xffcf90 }, avion: 'bombas', armonico: 0.55,
  piezas: {
    tanque: { casco: 'hull', resorte: [52, 7, 1.1], gira: ['mg', 0.7, 0.31], art: ['mg', 'mg', ['muzzle_mg'], ['mg', 0, 0.62, 0.62]], mira: ['canon', 0.6, 0.55, -0.2], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.3, 0.1, -0.8]], rueda: 'rueda_D0' },
    explorador: { casco: 'auto_A', resorte: [60, 6, 1.9], ruedas: [['rueda_Ad', 1], ['rueda_At', 0]], mira: ['arma_A', 0, 0.72, 0.75], torre: 'arma_A', canon: 'arma_A', boca: ['muzzle_A'], coax: ['muzzle_A'], rueda: 'rueda_Ad' },
  },
  restos: {
    tanque: { y: -0.16, inclina: [0.02, -0.05], giros: { torre: [0.02, 1, 0.04], canon: [-0.12, 0, 0] }, cajas: [[0, 0, 3.3, 1.6, 6.3], [0, 0, 2.1, 2.5, 2.4]] },
    explorador: { y: -0.3, inclina: [0.05, 0.14], giros: { arma_A: [-0.3, 1.6, 0], rueda_Ad: [0, 0.4, 0] }, cajas: [[0, 0, 2.6, 2, 3.9]] },
    nave: { y: 0.55, inclina: [-0.08, 0.2], giros: {}, cajas: [[0, 0, 1.9, 1.4, 7.4]] },
  },
  /** La selva resiste: trampas en los puntos propios. Suben de nivel con los minutos, y con cada nivel baja gente por el río. */
  sistema: (war, t) => ({
    n: 0, saltaron: 0, llego: 0, cd: 0, tapa: () => 0.14,
    paso(dt) {
      const n = NIVEL.filter((x) => war.time > x).length; if (n > this.n) { this.n = n; if (!war.over && !war.sab) { const r = Math.max(3, Math.round(war.size * 0.4)); this.llego += r; refuerza(war, t, r); war.anuncia(t, `La selva resiste ${ROMANO[n]}`, war.me.team === t ? `Bajan ${r} refuerzos por el río, y las trampas pegan más` : `Les llegan ${r} refuerzos por el río, y sus trampas pegan más`); } }
      if (war.sab || (this.cd -= dt) > 0) return; this.cd = 0.4;
      for (const s of war.soldiers) {
        if (!s.alive || s.team === t || s.vehicle || (s.trampaT ?? 0) > war.time || Math.hypot(s.vel.x, s.vel.z) < 1.5) continue; const f = war.flags.find((q) => q.owner === t && Math.hypot(q.x - s.pos.x, q.z - s.pos.z) < 22); if (!f) continue;
        if (war.rnd() > 0.035 + 0.012 * this.n) continue; s.trampaT = war.time + 14; this.saltaron++; war.trampa(s, 26 + 6 * this.n, t);
      }
    },
    barra() { const a = NIVEL[this.n - 1] ?? 0, b = NIVEL[this.n]; return { texto: `La selva resiste ${ROMANO[this.n]}`, k: b ? (war.time - a) / (b - a) : 1 }; },
    pista(f, dueno) { return dueno === t && war.me.team !== t ? 'Ojo dónde pisás: lo llenan de trampas' : null; },
  }),
}, { tela: 0xc9641f, chapa: 0xb9d3a2 }));
