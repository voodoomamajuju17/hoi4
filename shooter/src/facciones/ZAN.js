import { derivar, pueblo, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

/** Las Tierras Sin Ley: cuero, máscaras de gas y un tanque hecho con otros tres. Pegan primero, y con lo que rompen se arreglan. */
export const ZAN = derivar(EFE, pueblo({
  id: 'ZAN', name: 'Las Tierras Sin Ley', short: 'ZAN', corto: 'Sin Ley', pais: 'las Tierras Sin Ley', gente: 'Las bandas de la frontera', lema: 'El primer tiro pega más fuerte si no lo esperás. Con la chatarra de lo que se rompe arreglan sus máquinas.',
  color: '#a89a83', hud: '#d9c9ab', claro: '#e9dcc3', oscuro: '#54462f', fondo: '#322b22', acento: '#e0b93a', boton: ['#e0b93a', '#161103'], luz: 0xffa040,
  dibujo: '<path d="M8 28l7-10 5 6 5-8 9 12zM12 13h4v4M21 9h4v4M30 13h-4"/>', insignia: { galon: 'v', pieza: 'engranaje' }, voz: 11,
  trato: '', nombres: ['Larsen', 'Whitlock', 'Ybarra', 'Okafor', 'Dalloway', 'Obi', 'Tzul', 'Mercer', 'Rothbard', 'Kuptana', 'Reyes', 'Cobb', 'Hnatiuk', 'Sangre', 'Mises', 'Dos Dedos', 'Alambre', 'Valenzuela', 'Boone', 'Tuerca', 'Nadie'],
  vehiculos: ['Tres en Uno', 'Technical', 'Cuervo comprado', 'Lechuza comprada', 'Ametralladora de Granero', 'Antiaéreo de Azotea', 'Obús de Museo'],
  armas: ['del Rancho', 'del Sheriff', 'Recortada', 'de Garaje', 'del Granero', 'de Camión', 'de Techo', 'de Silo', 'de Venado', 'Guardabosque', 'Mataosos', 'de Caño', 'de Feria', 'Encontrado', 'del Abuelo', 'Seis Tiros', 'Soldada'],
  rangos: ['Recién llegado', 'Vecino', 'Vecino armado', 'Miliciano', 'Miliciano viejo', 'Rastreador', 'Alguacil', 'Jefe de cuadra', 'Jefe de pueblo', 'Capitán de frontera', 'Señor de la ruta', 'Comisario', 'Prefecto', 'Mariscal de la Frontera', 'Caudillo', 'Leyenda'],
  radio: {
    sigue: ['Voy con vos. Hoy.', 'Te cubro la espalda.', 'Dale, te sigo.'], punto: ['A {x}, que hay para juntar.', 'Vamos a {x}.'], defiende: ['{x} tiene dueño: nosotros.', 'Peaje en {x}.'],
    aca: ['Buen lugar para esperar.', 'Acá nos quedamos.', 'Que vengan.'], ataca: ['Ese tiene buenas botas.', 'Lo tengo.', 'Todos sobre {x}.'], sube: ['Arriba, si arranca.', 'Hacé lugar.'], baja: ['Me bajo acá.', 'A pie, entonces.'], libre: ['Cada uno por la suya.', 'Nadie me manda.'],
    abatido: ['Primero yo, después él.', 'Uno menos.', 'Quedaron las botas.'], cae: ['¡Me dieron!', '¡Eh, me caí!'], voy: ['¡Aguantá, voy!', '¡Ya llego!'], arriba: ['Arriba, y me debés dos balas.', 'Listo, seguí.'], gracias: ['Te debo dos balas.', 'Gracias.'], muerto: ['Perdimos a {x}. Las botas eran mías.'], vuelve: ['Volví. No me extrañen.', 'Acá estoy.'], nadie: ['No llego ni loco, está todo batido.'], artilleria: ['Tira el museo. Abajo todos.'],
  },
  soldado: { luz: 0xffa850, tono: [1.18, 1.15, 1.12], tejido: 1 }, aire: { luz: 0xffc98a }, avion: 'bombas', armonico: 0.5,
  piezas: {
    tanque: { casco: 'tank_hull', resorte: [50, 6, 1.2], techo: ['turret', 0.5, 0.86, 0.35], mira: ['cannon', 0.6, 0.5, 0.2], torre: 'turret', canon: 'cannon', culata: 'cannon', boca: [['cannon', 0, 0, -2.85]], coax: [['cannon', 0.3, 0.05, -0.6]], rueda: 'rollL2' },
    explorador: { casco: 'truck_hull', resorte: [70, 7, 1.6], ruedas: [['wheel_tL1', 1], ['wheel_tR1', 1], ['wheel_tL0', 0], ['wheel_tR0', 0]], mira: ['truck_gun', 0, 0.5, 0.5], torre: 'truck_gun', canon: 'truck_gun', boca: [['truck_gun', 0, 0.2, -1.25]], coax: [['truck_gun', 0, 0.2, -1.25]], rueda: 'wheel_tL1' },
  },
  restos: {
    tanque: { y: -0.14, inclina: [0.02, -0.05], giros: { turret: [0.02, 1, 0.04], cannon: [-0.12, 0, 0] }, cajas: [[0, 0, 3.4, 1.8, 6], [0, 0, 2.2, 2.8, 2.4]] },
    explorador: { y: -0.18, inclina: [0.03, 0.09], giros: { truck_gun: [-0.3, 1.6, 0] }, cajas: [[0, 0, 2.1, 1.8, 4.9]] },
    nave: { y: 0.55, inclina: [-0.08, 0.2], giros: {}, cajas: [[0, 0, 1.9, 1.4, 7.4]] },
  },
  /** Emboscada y chatarra. */
  sistema: (war, t) => ({
    value: 0, vueltas: 0,
    pega(o) { if (o.isVehicle || o.def) return 1; const quieto = o.isPlayer ? war.time - (o.golpeT ?? -9) : o.regenT ?? 9; return quieto > 7 ? 1.4 : 0.98; },
    baja(m, por) { if (por?.team === t) this._junta(110 / war.size); }, roto(v) { this._junta(v.pesado ? 34 : 22); },
    _junta(n) { if (war.sab || war.over) return; this.value += n; if (this.value < 100) return; this.value = 0; this.vueltas++; const r = Math.max(2, Math.round(war.size * 0.12)); refuerza(war, t, r); let a = 0; for (const v of war.vehicles) if (v.alive && v.team === t && !v.def.fija) { v.hp = Math.min(v.def.hp, v.hp + v.def.hp * 0.45); a++; } war.anuncia(t, 'Chatarra de sobra', war.me.team === t ? `${r} refuerzos más${a ? ', y las máquinas quedaron remendadas' : ''}` : `Remendaron sus máquinas y se les sumaron ${r}`); },
    barra() { return { texto: `Chatarra ${Math.floor(this.value)} %`, k: this.value / 100, alerta: this.value > 85 }; },
  }),
}, { tela: 0x8c2a22, chapa: 0xd9a884 }));
