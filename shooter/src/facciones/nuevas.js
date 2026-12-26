import { clamp01 } from '../battle/noise.js';
import { derivar, refuerza } from './derivar.js';
import { EFE } from './EFE.js';

/**
 * Las tres facciones que todavía pelean con modelos prestados, y las anarquías.
 * tinte: a pinta el color principal del modelo base (verde, rojo o blanco), b los detalles, c multiplica lo neutro.
 */


export const HSN = derivar(EFE, {
  id: 'HSN', name: 'Nación de Alta Mar', short: 'HSN', pais: 'Alta Mar', gente: 'La marinería de Alta Mar', lema: 'Vive de la red: con cada punto unido toma los siguientes más rápido, y con tres se repara sola.',
  color: '#17a0b3', hud: '#4fd3e4', claro: '#7be2ef', oscuro: '#0a5c68', fondo: '#0f3a42', acento: '#22b4c8', boton: ['#17a0b3', '#041416'], luz: 0x5ff0ff,
  dibujo: '<circle cx="21" cy="12" r="3"/><path d="M21 15v18M14 20h14M10 25c1 5 5 8 11 8s10-3 11-8"/>', insignia: { galon: 'v', pieza: 'aguila' },
  tinte: { a: 0x285560, b: 0xb0662f, c: 0xe2f4f6 }, base: 'contenedores', caja: ['white', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 2, avion: 'misiles',
  trato: 'Mno. ', nombres: ['Aldana', 'Tavake', 'Kealoha', 'Arriaga', 'Nguyen', 'Strand', 'Okoro', 'Lim', 'Santos', 'Rahman', 'Teo', 'Bakri', 'Moana', 'Duarte', 'Lau', 'Ferreira', 'Ocampo', 'Tan', 'Vaea', 'Silva', 'Cruz'],
  vehiculos: ['Rompeolas', 'Cangrejo', 'Albatros', 'Fragata', 'Ametralladora Arpón', 'Antiaéreo Gaviota', 'Obús Marejada'],
  armas: ['Bitácora', 'Mástil', 'Grumete', 'Garfio', 'Abordaje', 'Resaca', 'Oleaje', 'Tifón', 'Catalejo', 'Cormorán', 'Sextante', 'Corsario', 'Bichero', 'Estrella Polar', 'Cabo', 'Ancla', 'Remache'],
  rangos: ['Grumete', 'Marinero', 'Marinero primero', 'Cabo de mar', 'Contramaestre segundo', 'Contramaestre', 'Contramaestre mayor', 'Piloto', 'Oficial de cubierta', 'Alférez', 'Teniente de navío', 'Capitán de corbeta', 'Capitán de fragata', 'Capitán de navío', 'Almirante', 'Señor de los Estrechos'],
  radio: { sigue: ['En tu estela.', 'Con vos, capitán.'], punto: ['Rumbo a {x}.', 'Ponemos proa a {x}.'], defiende: ['Echamos ancla en {x}.', '{x} es puerto nuestro.'], aca: ['Anclados acá.', 'Posición tomada.'], abatido: ['Hombre al agua.', 'Hundido.'], libre: ['A la deriva, pero con ganas.'] },
  /** Red de Nodos: puntos seguidos en la mano. */
  sistema: (war, t) => ({
    n: 0, marcas: [0.333, 0.667], get captura() { return 1 + 0.13 * Math.min(4, this.n); }, get cura() { return this.n >= 3 ? 1 : 0; },
    paso() { const n = war.held[t]; if (n === this.n) return; const sube = n > this.n; this.n = n; war.brilla(t, 1 + n * 0.3, 1 + n * 0.3, 1 + n * 0.25); if (sube && n === 3 && !this.dijo) { this.dijo = 1; war.anuncia(t, 'Red completa', war.me.team === t ? 'Tres nodos unidos: la tropa se cura sola' : 'Alta Mar unió tres puntos y su tropa se cura sola'); } },
    barra() { return { texto: `Red: ${this.n} ${this.n === 1 ? 'nodo' : 'nodos'}`, k: clamp01(this.n / 3) }; },
    pista: (f, d, a) => (d === t ? 'Un nodo más para Alta Mar' : a === t ? 'Alta Mar pierde un nodo' : null),
  }),
});

export const APF = derivar(EFE, {
  id: 'APF', name: 'Pueblos Africanos', short: 'APF', pais: 'la Federación', gente: 'La milicia de la Federación', lema: 'Cada punto que toma suma un pueblo: llega gente nueva y se cuidan entre todos.',
  color: '#dd7f2f', hud: '#ffa75c', claro: '#ffbd83', oscuro: '#8a4406', fondo: '#4e2a0c', acento: '#ee9140', boton: ['#dd7f2f', '#1b0d02'], luz: 0xffc05a,
  dibujo: '<path d="M21 33V19M21 19c-7 0-11-2-12-6 5-2 9-2 12 1 3-3 7-3 12-1-1 4-5 6-12 6zM21 26l-6-3M21 28l6-3M15 34h12"/>', insignia: { galon: 'v', pieza: 'hoja' },
  tinte: { a: 0x7a4a2a, b: 0x5d6b38, c: 0xfff0dc }, base: 'cabanas', caja: ['green', 'glowW'], marca: 'bronce', helipuerto: 'glowW', voz: 4,
  trato: 'Cra. ', nombres: ['Nwosu', 'Diallo', 'Dube', 'Ba', 'Alemu', 'Keïta', 'Okafor', 'Mbeki', 'Traoré', 'Achieng', 'Kamau', 'Abebe', 'Ndlovu', 'Sow', 'Mutombo', 'Bekele', 'Adeyemi', 'Zulu', 'Mensah', 'Otieno', 'Cissé'],
  vehiculos: ['Kifaru', 'Duma', 'Tai', 'Mwewe', 'Ametralladora Ngoma', 'Antiaéreo Korongo', 'Obús Radi'],
  armas: ['Baobab', 'Iroko', 'Acacia', 'Suricata', 'Hiena', 'Tambor', 'Kora', 'Trueno', 'Serval', 'Secretario', 'Kilimanjaro', 'Rinoceronte', 'Warthog', 'Fish Eagle', 'Kudú', 'Búfalo', 'Avispa'],
  rangos: ['Vecino', 'Miliciano', 'Miliciano firme', 'Cabo de aldea', 'Cabo de consejo', 'Sargento', 'Sargento de consejo', 'Delegado', 'Delegado mayor', 'Vocero', 'Vocero de región', 'Capitán del pueblo', 'Comandante', 'Comandante de región', 'Mariscal del Congreso', 'León de la Federación'],
  radio: { sigue: ['Vamos juntos.', 'Con vos, hermana.', 'Con vos, hermano.'], punto: ['Caminamos a {x}.', '{x} nos espera.'], defiende: ['{x} es casa.', 'Aguantamos {x} entre todos.'], gracias: ['Soy porque somos.', 'Gracias.'], voy: ['¡Nadie sobra, voy!', '¡Ya llego!'], arriba: ['Arriba, que faltás.', 'Listo, seguí.'] },
  /** Integración: el primero que toma cada punto trae más gente. */
  sistema: (war, t) => ({
    vistos: new Set(), n: 0, marcas: [], get cura() { return war.held[t] >= 2 ? 1 : 0; }, get captura() { return 1.12; },
    punto(f, d) { if (d !== t) return; const k = f.id, nuevo = !this.vistos.has(k); this.vistos.add(k); refuerza(war, t, nuevo ? 7 : 2); this.n += nuevo ? 7 : 2; war.brilla(t, 2.4, 2.4, 2); if (nuevo && !war.sab) war.anuncia(t, 'Se sumó un pueblo', `${f.name} manda gente: 7 refuerzos más para la Federación`); },
    barra() { return { texto: `Pueblos sumados ${this.vistos.size} de ${war.flags.length}`, k: this.vistos.size / (war.flags.length || 1) }; },
    pista(f, d) { return d === t ? null : this.vistos.has(f.id) ? null : 'Ese pueblo todavía no se sumó a la Federación'; },
  }),
});

export const ZAL = derivar(EFE, {
  id: 'ZAL', name: 'República de Albión', short: 'ZAL', pais: 'Albión', gente: 'Los obreros de Albión', lema: 'Pega más fuerte a máquinas y vehículos. Cuando junta bronca, La Rotura las deja tartamudeando.',
  color: '#5b9bf0', hud: '#8fbeff', claro: '#a9cdff', oscuro: '#1c4f95', fondo: '#1c3558', acento: '#6ea8f5', boton: ['#5b9bf0', '#04101f'], luz: 0x9fd2ff,
  dibujo: '<path d="M13 32 26 14M21 10l9 7-3 4-9-7zM29 32 17 21"/>', insignia: { galon: 'v', pieza: 'engranaje' },
  tinte: { a: 0x6d5f3c, b: 0x3d5f94, c: 0xf4ecdc }, base: 'cabanas', caja: ['rust', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 6,
  trato: 'Ob. ', nombres: ['Ashworth', 'Cray', 'Pryce', 'Penderyn', 'Sutherland', 'Hughes', 'Fairclough', 'Murray', 'Byrne', 'Clough', 'Tate', 'MacLeod', 'Barlow', 'Rhys', 'Doyle', 'Hargreaves', 'Sykes', 'Nolan', 'Garrick', 'Thorne', 'Ludd'],
  vehiculos: ['Yunque', 'Carbonero', 'Cernícalo', 'Tormenta', 'Ametralladora Remachadora', 'Antiaéreo Chimenea', 'Obús Big Ned'],
  armas: ['Sheffield', 'Yorkshire', 'Tejedor', 'Deshollinador', 'Taberna', 'Telar', 'Lanzadera', 'Locomotora', 'Dover', 'Clyde', 'Highlands', 'Martillo de Ned', 'Tenaza', 'Faro', 'Bulón', 'Cizalla', 'Tranvía'],
  rangos: ['Aprendiz', 'Obrero', 'Oficial tornero', 'Maestro', 'Maestro mayor', 'Delegado', 'Delegado de fábrica', 'Capataz', 'Capataz mayor', 'Secretario', 'Secretario de rama', 'Capitán de brigada', 'Mayor de brigada', 'Coronel de brigada', 'General del Martillo', 'Mano de Ludd'],
  radio: { sigue: ['Con vos, compañero.', 'Te cubrimos.'], punto: ['A {x}, sin apuro y sin pausa.', 'Vamos a {x}.'], defiende: ['Barricada en {x}.', '{x} no se entrega.'], abatido: ['Chatarra.', 'Uno menos.'], libre: ['Cada uno a su puesto.'], gracias: ['Te debo una pinta.', 'Gracias.'] },
  /** La Rotura: se junta rompiendo cosas; al llenarse, 12 segundos en que las máquinas del rival fallan. */
  sistema: (war, t) => ({
    value: 0, hasta: -1, marcas: [], get rota() { return this.hasta > war.time; },
    pega(o) { return o.isVehicle || o.def ? (this.rota ? 1.4 : 1.15) : o.maquina ? (this.rota ? 1.3 : 1.12) : 1; }, estorba() { return this.rota ? 0.35 : 0; },
    baja(m, por) { if (por?.team === t) this.value += 26 / war.size; },
    paso(dt) {
      const r = this.rota; if (r !== this.era) { this.era = r; war.brilla(t, r ? 3.4 : 1, r ? 3.4 : 1, r ? 2.6 : 1.4); } if (r) return;
      this.value += 0.55 * dt; if (this.value < 100) return; this.value = 0; this.hasta = war.time + 12;
      war.anuncia(t, 'La Rotura', war.me.team === t ? '12 segundos: sus miras fallan y les pegamos más fuerte a los vehículos' : 'Albión corta los circuitos: por 12 segundos los nuestros apuntan peor');
    },
    barra() { return this.rota ? { texto: `La Rotura ${Math.ceil(this.hasta - war.time)} s`, k: (this.hasta - war.time) / 12 } : { texto: `Bronca ${Math.floor(this.value)} %`, k: this.value / 100 }; },
  }),
});


/** Las anarquías: no se eligen en el menú. En el mapa del mundo defienden lo suyo con una guarnición y no conquistan nada. */
export const ANA = derivar(EFE, {
  id: 'ANA', name: 'Anarquía', short: 'ANA', pais: 'las Anarquías', gente: 'La gente de las Anarquías', lema: 'No responden a nadie.',
  color: '#8d958c', hud: '#c3cabb', claro: '#d3d8cc', oscuro: '#4a5047', fondo: '#2f342e', acento: '#a9b0a2', boton: ['#8d958c', '#111'], luz: 0xffb070,
  dibujo: '<path d="M13 33V9M13 11q8-4 16 0v10q-8-4-16 0"/>', insignia: { galon: 'v', pieza: 'hoja' },
  tinte: { a: 0x5f5644, b: 0x8a4a36, c: 0xe8dfd0 }, base: 'cabanas', caja: ['rust', 'glowW'], marca: 'rust', helipuerto: 'glowW', voz: 1, libre: true,
  trato: '', nombres: ['Rojas', 'Petrov', 'Haddad', 'Singh', 'Costa', 'Ivanova', 'Diop', 'Reyes', 'Karimi', 'Walker', 'Sousa', 'Bose', 'Kaya', 'Melo', 'Farah', 'Nikitin', 'Torres', 'Rana', 'Blake', 'Aziz', 'Lobo'],
  vehiculos: ['Tanque remendado', 'Camioneta artillada', 'Nave rescatada', 'Fumigador', 'Ametralladora de granero', 'Antiaéreo de azotea', 'Obús de museo'],
  armas: ['de caza', 'viejo', 'recortada', 'casero', 'de corral', 'de camión', 'de trípode', 'de barco', 'con mira', 'de guardabosque', 'antimaterial', 'de caño', 'de feria', 'encontrado', 'del abuelo', 'pesada', 'soldada'],
  rangos: ['Recién llegado', 'Vecino', 'Vecino armado', 'Guardia', 'Guardia viejo', 'Cabecilla', 'Baqueano', 'Rastreador', 'Jefe de cuadra', 'Jefe de barrio', 'Caudillo', 'Caudillo mayor', 'Capitán de frontera', 'Señor de la ruta', 'Libertador', 'Leyenda'],
  sistema: () => ({ captura: 0.95 }),
});
