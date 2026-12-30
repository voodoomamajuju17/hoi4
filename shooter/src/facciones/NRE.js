import { clamp } from '../battle/noise.js';

const LUZ = 0xffc46a;
const FIJA = { torre: 'torre', canon: 'canon', culata: 'culata', luz: LUZ };
const COGNOMEN = ['Varrón', 'Longino', 'Cicuta', 'Serrano', 'Corvino', 'Galba', 'Bruno', 'Rufo', 'Silano', 'Marcelo', 'Nerva', 'Lentulo', 'Cota', 'Dolabela', 'Flaco', 'Murena', 'Pisón', 'Trebonio', 'Vatia', 'Aquila', 'Fabio'];

/**
 * Gloria: niveles a los 25, 50 y 75. Lo que ataja la formación (dura unos segundos
 * después de abrirse, para que valga en el tiroteo), cuánto afirma el pulso de toda la tropa y cuánto apura la toma de puntos. `merma` es la
 * parte de lo ganado que se va por segundo: para quedarse arriba hay que seguir ganando.
 */
export const GLORIA = { ataja: [0.23, 0.3, 0.37, 0.43], pulso: [0.9, 0.86, 0.81, 0.76], captura: [1, 1.1, 1.2, 1.3], junto: 12, hacen: 3, dura: 6, toma: 9, pierde: 9, baja: 11, merma: 0.005, techo: 0.26, juntoT: 7 };  // techo: bajo techo van siempre pegados, así que la formación cubre mucho menos y pide estar más cerca
const TITULOS = ['', 'Ovación', 'Triunfo', 'Gloria Eterna'];

export const NRE = {
  id: 'NRE', name: 'Neo Imperio Romano', short: 'NRE', pais: 'Roma', gente: 'La tropa de Roma', lema: 'Pelea en formación: tres legionarios juntos se cubren. Con la Gloria de cada victoria aguantan más y apuntan mejor.',
  color: '#8d4fb8', hex: 0x78309c, rgb: [141, 79, 184],
  hud: '#c08bee', claro: '#cfa6f5', oscuro: '#5f1f86', fondo: '#371c4c', acento: '#a868dc', boton: ['#8a45b8', '#fff'],
  icono: '<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="#c08bee" d="M21 3 36 12v18L21 39 6 30V12z" opacity=".25"/><path fill="none" stroke="#cfa6f5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M21 36V19M15 36h12M21 19c-3-1-4-3-3.4-6 1.8-.6 3.4 0 3.4 0s1.6-.6 3.4 0c.6 3-.4 5-3.4 6zM17 15C13 16 9 14 7.5 9.5M25 15c4 1 8-1 9.5-5.5M16.5 18.5C13.5 20 11 19.5 9 17M25.5 18.5c3 1.5 5.5 1 7.5-1.5M14.5 26h13"/></svg>',
  insignia: { galon: 'columna', pieza: 'aguila' },

  vivo: true, voz: 3,
  nombre: (i) => 'Leg. ' + COGNOMEN[i % COGNOMEN.length],
  soldado: { luz: 0xffb85a, tono: [1.12, 1.08, 1.08], tejido: 1 }, luzArmas: 0xffc46a,
  brillo: { soldado: 1.6, vehiculo: 1.6, armas: 1.6 },
  caja: ['red', 'glowW'], marca: 'purpura', helipuerto: 'glowW', base: 'castro', aire: { luz: 0xffd9a0 },
  prefiere: null,

  avion: 'misiles', helice: false, armonico: 0.75, panza: true,
  vehiculos: { tanque: 'Legionario', explorador: 'Cursus', nave: 'Aquila', avion: 'Fulmen', mg: 'Ametralladora Escorpión', aa: 'Antiaéreo Ícaro', obus: 'Obús Vulcano' },
  piezas: {
    tanque: { casco: 'hull', resorte: [55, 7, 1], gira: ['arma', 0.7, 0.29], art: ['arma', 'arma', ['muzzle_arma'], ['arma', 0, 0.62, 0.62]], mira: ['canon', 0.62, 0.5, -0.7], torre: 'torre', canon: 'canon', culata: 'canon', boca: ['muzzle_canon'], coax: [['canon', 0.32, 0.12, -1.6]], luz: LUZ, rueda: 'rueda_D0' },
    explorador: { casco: 'hull', resorte: [90, 8, 1.35], ruedas: [['eje_D0', 1], ['eje_I0', 1], ['eje_D1', 0.6], ['eje_I1', 0.6], ['eje_D2', 0], ['eje_I2', 0], ['eje_D3', 0], ['eje_I3', 0]], mira: ['arma', 0, 0.5, 0.25], torre: 'arma', canon: 'arma', boca: ['muzzle_arma'], coax: ['muzzle_arma'], luz: LUZ, rueda: 'eje_D0' },
    nave: { mira: ['hull', 0, 0.62, -2.3], boca: ['boca_D', 'boca_I'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], turbinas: [[1.22, 0.02, 0.35, 0.44], [-1.22, 0.02, 0.35, 0.44]], patas: [[0, -0.3, -2.1], [0.9, -0.2, 1.2], [-0.9, -0.2, 1.2]], luz: LUZ },
    avion: { mira: ['hull', 0, 0.55, -2.4], boca: ['boca_D', 'boca_I'], pods: ['muzzle_misil_AD', 'muzzle_misil_AI', 'muzzle_misil_BD', 'muzzle_misil_BI'], misiles: ['misil_AD', 'misil_AI', 'misil_BD', 'misil_BI'], alto: 1.15, patas: [[0, -0.35, -2.8], [1.2, -0.35, 1.6], [-1.2, -0.35, 1.6]], punta: [3, 0, 1.9], luz: LUZ },
    mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.14]], mira: ['canon', 0, 0.36, 0.86], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 1.0], manos: [['canon', 0.1, 0, 0.62], ['canon', -0.1, 0, 0.62]] },
    aa: { ...FIJA, retro: 0.16, boca: [['culata', 0.24, 0, -2.2], ['culata', -0.24, 0, -2.2]], mira: ['torre', 0, 1.86, 0.5], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.95], sentado: [0.98, 0.5, 0.44], manos: [['torre', 0.22, 1.12, 0.6], ['torre', -0.22, 1.12, 0.6]] },
    obus: { ...FIJA, retro: 0.68, boca: [['culata', 0, 0, -2.9]], mira: ['torre', -0.56, 1.76, 0.66], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.06, 0.2], ['torre', -0.56, 1.2, 0.18]] },
  },
  restos: {
    tanque: { y: -0.18, inclina: [0.02, -0.06], giros: { torre: [0.02, 1.1, 0.04], canon: [-0.14, 0, 0] }, cajas: [[0, 0, 3.4, 1.6, 6.4], [0, 0.5, 2, 2.4, 2.4]] },
    explorador: { y: -0.2, inclina: [0.03, 0.09], giros: { arma: [-0.3, 2, 0] }, cajas: [[0, 0, 2.1, 1.8, 4.8]] },
    nave: { y: 0.42, inclina: [-0.08, 0.16], giros: {}, cajas: [[0, 0, 1.8, 1.4, 6.8]] },
  },

  armas: {
    rifle: 'Fusil Pilum', rifle_pesado: 'Fusil Triario', rifle_corto: 'Carabina Vélite', smg: 'Subfusil Gladio', smg_escopeta: 'Escopeta Murmillo', lmg: 'Ametralladora Cohorte', lmg_ligera: 'Ametralladora Centuria', lmg_pesada: 'Ametralladora Legión',
    sniper: 'Rifle Sagitario', sniper_semi: 'Rifle Manípulo', sniper_pesado: 'Rifle Balista', launcher: 'Lanzacohetes Ariete', launcher_ligero: 'Lanzacohetes Honda', launcher_guiado: 'Lanzamisiles Mercurio', pistol: 'Pistola Pugio', pistol_pesada: 'Pistola Lictor', pistol_auto: 'Pistola Dardo',
  },
  rangos: ['Tirón', 'Legionario', 'Inmune', 'Tesserario', 'Optio', 'Signífero', 'Aquilífero', 'Decurión', 'Centurión', 'Centurión prior', 'Primus pilus', 'Prefecto de campo', 'Tribuno', 'Tribuno mayor', 'Legado', 'Corona de Gloria'],
  radio: {
    sigue: ['Con vos, hasta el final.', 'Cerramos filas.', 'Detrás tuyo.'], punto: ['Marchamos a {x}.', 'Roma va por {x}.', 'A {x}, paso ligero.'], defiende: ['{x} no se cede.', 'Formación en {x}.'],
    aca: ['Escudos acá.', 'Se aguanta la línea.', 'Posición tomada.'], ataca: ['A ese.', 'Lo tengo.', 'Fuego sobre {x}.'], sube: ['Subimos.', 'A bordo.'], baja: ['A tierra.'], libre: ['A discreción.', 'Rompemos filas.'],
    abatido: ['Cayó.', 'Uno menos para el triunfo.', 'Abatido.'], cae: ['¡Me dieron!', '¡Caí!'], voy: ['¡Aguantá, hermano!', '¡Nadie queda atrás, voy!'], arriba: ['De pie, legionario.', 'Arriba, falta gloria.'], gracias: ['Te debo un trago en Ostia.', 'Gracias, hermano.'], muerto: ['{x} ya cruzó el río.'], vuelve: ['Vuelvo a las filas.', 'Presente.'], nadie: ['No llego, hay demasiado fuego.'], artilleria: ['Júpiter contesta.'],
  },

  /**
   * Gloria: la dan los puntos tomados y las bajas, y se pierde con cada punto que cae. Sola no hace nada: lo que cubre es la
   * formación (tres o más de pie y a pocos metros), y cuanta más Gloria, más ataja. Un vehículo cuenta si lo acompañan a pie.
   */
  sistema: (war, t) => ({
    value: war.cond?.gloria ?? (war.ejer ? 16 : 20), tier: 0, n: 0, T: 0, marcas: [0.25, 0.5, 0.75], de: new Map(),        // de: hasta cuándo vale la formación de cada uno
    get pulso() { return GLORIA.pulso[this.tier]; }, get dispersion() { return GLORIA.pulso[this.tier]; },
    get captura() { return GLORIA.captura[this.tier]; },
    formado(s) { return (this.de.get(s) ?? -1) > war.time; },
    /** Cuánto ataja la formación acá: adentro de una fortaleza, un cuarto de lo que ataja afuera. */
    ataja(n = this.tier) { return GLORIA.ataja[n] * (war.world.map.interior ? GLORIA.techo : 1); },
    dano(s) { return this.formado(s) ? 1 - this.ataja() : 1; },
    danoVeh(v) { return this.formado(v) ? 1 - this.ataja() * 0.7 : 1; },
    suma(x) { this.value = clamp(this.value + x, 0, 100); },
    punto(f, d, antes) { if (d === t) this.suma(GLORIA.toma); else if (antes === t) this.suma(-GLORIA.pierde); },
    baja(m, por) { if (por?.team === t) this.suma(GLORIA.baja / war.size); },
    paso(dt) {
      this.suma((20 - this.value) * GLORIA.merma * dt);
      const n = this.value >= 75 ? 3 : this.value >= 50 ? 2 : this.value >= 25 ? 1 : 0;
      if (n !== this.tier) {
        const sube = n > this.tier; this.tier = n; war.brilla(t, [1.2, 2, 3, 4.5][n], [1.2, 2, 3, 4.5][n], [1.2, 1.8, 2.4, 3.2][n]);
        if (sube && (this.tope ?? 0) < n) { this.tope = n; war.anuncia(t, TITULOS[n], `${war.me.team === t ? 'Nuestra' : 'Su'} formación ataja ${Math.round(this.ataja(n) * 100)} % del daño y la tropa apunta mejor`); }
      }
      if ((this.T -= dt) > 0) return; this.T = 0.4;
      const L = war.soldiers.filter((s) => s.team === t && s.alive && !s.vehicle), R2 = (war.world.map.interior ? GLORIA.juntoT : GLORIA.junto) ** 2, hasta = war.time + GLORIA.dura; for (const [q] of this.de) if (!q.alive) this.de.delete(q);
      const junto = (a, y) => { let k = 0; for (const b of L) { const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z; if (dx * dx + dz * dz < R2 && Math.abs(a.pos.y - b.pos.y) < y) k++; } return k; };
      for (const s of L) if (junto(s, 2.5) >= GLORIA.hacen) this.de.set(s, hasta);                           // se cuenta a sí mismo
      for (const v of war.vehicles) if (v.alive && v.team === t && !v.def.fly && v.driver && junto(v, 4) + 1 >= GLORIA.hacen) this.de.set(v, hasta);
      this.n = L.reduce((a, s) => a + this.formado(s), 0);
    },
    barra() { return { texto: `Gloria ${Math.round(this.value)}${this.tier ? `, ${TITULOS[this.tier]}` : ''}`, k: this.value / 100 }; },
    pista: (f, d, antes) => (d === t ? 'Suma Gloria para Roma' : antes === t ? 'Roma pierde Gloria' : null),
    /** Paso de los bots en marcha: el que va adelante espera a los de su escuadra y el que quedó atrás apura. */
    marcha(s, vel) {
      const G = war.flagById[s.squad.goal]; if (!G || s.squad.mia) return vel;
      const mio = Math.hypot(G.x - s.pos.x, G.z - s.pos.z); let k = 0, atras = 0, adelante = 0;
      for (const q of s.squad.members) if (q !== s && q.alive && !q.vehicle && Math.hypot(q.pos.x - s.pos.x, q.pos.z - s.pos.z) < 45) { const d = Math.hypot(G.x - q.pos.x, G.z - q.pos.z) - mio; k++; if (d > 5) atras++; else if (d < -5) adelante++; }
      return !k ? vel : atras > adelante ? vel * 0.74 : adelante ? vel * 1.08 : vel;
    },
    insignia(s) { const c = this.formado(s.vehicle && !s.vehicle.def.fija ? s.vehicle : s); return c ? `En formación, −${Math.round(this.ataja() * (s.vehicle ? 70 : 100))} % de daño` : null; },
  }),
};
