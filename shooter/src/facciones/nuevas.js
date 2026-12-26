import { clamp01 } from '../battle/noise.js';
import { ASC } from './ASC.js';
import { derivar, refuerza } from './derivar.js';
import { EFE } from './EFE.js';
import { NRE } from './NRE.js';

/**
 * Las siete facciones que todavía pelean con modelos prestados, y las anarquías.
 * tinte: a pinta el color principal del modelo base (verde, rojo o blanco), b los detalles, c multiplica lo neutro.
 */

export const FCU = derivar(EFE, {
  id: 'FCU', name: 'Unión Libre Corporativa', short: 'FCU', pais: 'la Unión', gente: 'Los contratistas de la Unión', lema: 'Cada punto tomado paga dividendos. Cuando la caja se llena, llegan refuerzos contratados.',
  color: '#4d69cf', hud: '#8ea6ff', claro: '#a9bbff', oscuro: '#25409c', fondo: '#1c2750', acento: '#6f8bf0', boton: ['#4d69cf', '#fff'], luz: 0x7fb0ff,
  dibujo: '<path d="M12 30V20M18 30v-6M24 30V17M30 30V12M11 15l7 2 6-6 6-1"/>', insignia: { galon: 'barra', pieza: 'engranaje' },
  tinte: { a: 0x2a3550, b: 0x8e959f, c: 0xe9eefc }, base: 'contenedores', caja: ['dark', 'glowW'], marca: 'white', helipuerto: 'glowW', voz: 5,
  trato: 'Ctta. ', nombres: ['Rourke', 'Halvorsen', 'Price', 'Osei', 'Navarro', 'Whitaker', 'Boone', 'Delgado', 'Mercer', 'Quill', 'Hayes', 'Stroud', 'Kessler', 'Ortega', 'Doyle', 'Vance', 'Tully', 'Marsh', 'Coyle', 'Pruitt', 'Lang'],
  vehiculos: ['Dividendo', 'Cobrador', 'Bono', 'Mercado Negro', 'Ametralladora Cláusula', 'Antiaéreo Póliza', 'Obús Embargo'],
  armas: ['Meridian M4', 'Acreedor', 'Pasante', 'Viático', 'Desalojo', 'Contrato', 'Anticipo', 'Monopolio', 'Auditor', 'Balance', 'Obsidiana', 'Quiebra', 'Multa', 'Blue Chip', 'Propina', 'Soborno', 'Comisión'],
  rangos: ['A prueba', 'Contratista', 'Contratista fijo', 'Agente', 'Agente principal', 'Supervisor', 'Supervisor de zona', 'Coordinador', 'Gerente de turno', 'Gerente', 'Gerente regional', 'Director', 'Director general', 'Vicepresidente', 'Presidente', 'Accionista mayoritario'],
  radio: { sigue: ['Te sigo. Va a la factura.', 'Con vos, jefe.'], punto: ['Vamos a {x}.', 'Adquirimos {x}.'], defiende: ['{x} es un activo. Se cuida.', 'Aguantamos {x}.'], ataca: ['Blanco presupuestado.', 'Fuego sobre {x}.'], abatido: ['Cuenta cerrada.', 'Uno menos.'], gracias: ['Te debo una. Por escrito.', 'Gracias.'], libre: ['Trabajo por mi cuenta.'] },
  /** Dividendos: cada punto paga; con la caja llena, refuerzos. */
  sistema: (war, t) => ({
    value: war.ejer ? 0 : 20, pagos: 0, marcas: [],
    paso(dt) {
      this.value += (0.3 + 0.4 * war.held[t]) * dt; if (this.value < 100) return;
      this.value -= 100; this.pagos++; refuerza(war, t, 6); war.brilla(t, 2, 2, 2);
      if (war.sab) { this.value = 0; return; } war.anuncia(t, 'Refuerzos contratados', war.me.team === t ? 'Los dividendos pagaron 6 refuerzos más' : 'La Unión pagó 6 refuerzos más. Sacale puntos y se queda sin caja');
    },
    barra() { return { texto: `Dividendos ${Math.floor(this.value)} %`, k: this.value / 100 }; },
    pista: (f, d) => (d === t ? 'Suma dividendos para la Unión' : null),
  }),
});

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

export const NAS = derivar(NRE, {
  id: 'NAS', name: 'Reino Celeste Neoandino', short: 'NAS', pais: 'el Reino', gente: 'La tropa del Reino Celeste', lema: 'Junta Inti-Soma, luz guardada. Al llenarse empieza la ceremonia: medio minuto de puntería y aguante.',
  color: '#e2b83a', hud: '#ffd75a', claro: '#ffe07f', oscuro: '#765700', fondo: '#443610', acento: '#e2b83a', boton: ['#e2b83a', '#181204'], luz: 0xffdf70,
  dibujo: '<circle cx="21" cy="21" r="6"/><path d="M21 8v4M21 30v4M8 21h4M30 21h4M12 12l3 3M27 27l3 3M30 12l-3 3M15 27l-3 3"/>', insignia: { galon: 'v', pieza: 'aguila' },
  tinte: { a: 0xb07a1e, b: 0x2c9c92, c: 0xfff0d2 }, base: 'castro', caja: ['bronce', 'glowW'], marca: 'bronce', helipuerto: 'glowW', voz: 1,
  trato: 'Runa ', nombres: ['Quispe', 'Huamán', 'Condori', 'Ccori', 'Mamani', 'Huallpa', 'Choque', 'Yupanqui', 'Sisa', 'Apaza', 'Ticona', 'Cusi', 'Inquil', 'Poma', 'Rimachi', 'Tupa', 'Chura', 'Illa', 'Ñahui', 'Waman', 'Rumi'],
  vehiculos: ['Rumi Ñahui', 'Chasqui', 'Kuntur', 'Relámpago Illapa', 'Ametralladora Waraka', 'Antiaéreo Wayra', 'Obús Pachakutik'],
  armas: ['Inti', 'Huayna', 'Chaski', 'Amaru', 'Puma', 'Huaico', 'Quena', 'Apu', 'Halcón', 'Kuntur', 'Ausangate', 'Illapa', 'Warak’a', 'Quilla', 'Tumi', 'Champi', 'Colibrí'],
  rangos: ['Wawa', 'Runa', 'Runa mayor', 'Chunka kamayuq', 'Pichqa chunka', 'Pachak kamayuq', 'Pichqa pachak', 'Waranqa', 'Waranqa mayor', 'Hunu kamayuq', 'Orejón', 'Orejón mayor', 'Apusquispay', 'Tukuy rikuq', 'Apu del suyu', 'Hijo del Sol'],
  radio: { sigue: ['Con vos, por el camino.', 'Detrás tuyo.'], punto: ['Bajamos a {x}.', 'El Sol va por {x}.'], defiende: ['{x} es piedra. No se mueve.', 'Aguantamos {x}.'], aca: ['Nos hacemos cerro.', 'Posición tomada.'], libre: ['Cada uno por su sendero.'], abatido: ['Se le apagó el día.', 'Cayó.'], cae: ['¡Me dieron!', '¡Caí!'], voy: ['¡Aguantá, hermano, voy!'], arriba: ['Arriba, que hay luz.'], gracias: ['Te debo una chicha.', 'Gracias, hermano.'], muerto: ['{x} volvió a la montaña.'], vuelve: ['Vuelvo con el Sol.', 'Presente.'] },
  /** Inti-Soma: se carga sola y con cada punto; llena, ceremonia de 25 segundos. */
  sistema: (war, t) => ({
    value: 0, hasta: -1, marcas: [], get fiesta() { return this.hasta > war.time; },
    dano() { return this.fiesta ? 0.8 : 1; }, danoVeh() { return this.fiesta ? 0.88 : 1; }, get pulso() { return this.fiesta ? 0.8 : 1; }, get dispersion() { return this.fiesta ? 0.75 : 1; }, get captura() { return this.fiesta ? 1.2 : 1; },
    paso(dt) {
      const f = this.fiesta; if (f !== this.era) { this.era = f; war.brilla(t, f ? 4 : 1.6, f ? 4 : 1.6, f ? 3.2 : 1.6); } if (f) return;
      this.value += (0.75 + 0.2 * war.held[t]) * dt; if (this.value < 100) return;
      this.value = 0; this.hasta = war.time + 25; war.anuncia(t, 'Ceremonia del Sol', war.me.team === t ? '25 segundos con mejor puntería y menos daño. ¡Ahora!' : 'El Reino gasta su luz: 25 segundos en los que aguanta y apunta mejor');
    },
    barra() { return this.fiesta ? { texto: `Ceremonia ${Math.ceil(this.hasta - war.time)} s`, k: (this.hasta - war.time) / 25 } : { texto: `Inti-Soma ${Math.floor(this.value)} %`, k: this.value / 100 }; },
    pista: (f, d) => (d === t ? 'Más luz para el Reino' : null),
    insignia(s) { return this.fiesta ? 'Ceremonia, −20 % de daño' : null; },
  }),
});

export const SHD = derivar(ASC, {
  id: 'SHD', name: 'Directorio Sino-Armónico', short: 'SHD', pais: 'el Directorio', gente: 'Los autómatas del Directorio', lema: 'Tres caudales: puntos, orden y tropa en pie. Con los tres parejos rinde más; si uno se vacía, falla todo.',
  color: '#6cc3a2', hud: '#86e0bd', claro: '#a0ebcd', oscuro: '#1d6249', fondo: '#1b4437', acento: '#6cc3a2', boton: ['#4fae8b', '#04140d'], luz: 0x7affd0,
  dibujo: '<path d="M10 16q5.5-5 11 0t11 0M10 22q5.5-5 11 0t11 0M10 28q5.5-5 11 0t11 0"/>', insignia: { galon: 'barra', pieza: 'engranaje' },
  tinte: { a: 0x2f9470, b: 0xd2b25a, c: 0xd6f2e6 }, base: 'contenedores', caja: ['white', 'glowG'], marca: 'green', helipuerto: 'glowG',
  trato: 'Caudal ', nombres: null,
  vehiculos: ['Represa', 'Compuerta', 'Grulla', 'Garza', 'Ametralladora Goteo', 'Antiaéreo Llovizna', 'Obús Crecida'],
  armas: ['Cauce', 'Presa', 'Arroyo', 'Afluente', 'Esclusa', 'Corriente', 'Acequia', 'Catarata', 'Nivel', 'Plomo Quieto', 'Fondo del Río', 'Marea Alta', 'Vertedero', 'Meandro', 'Gota', 'Cántaro', 'Rocío'],
  rangos: ['Unidad sin asignar', 'Unidad', 'Unidad regulada', 'Unidad ejemplar', 'Enlace', 'Enlace mayor', 'Regulador', 'Regulador de sección', 'Ingeniero de campo', 'Ingeniero', 'Ingeniero mayor', 'Intendente', 'Intendente de cuenca', 'Comisario', 'Comisario del Yangtsé', 'Armonía Perfecta'],
  radio: { sigue: ['Caudal alineado.', 'Unidad en cauce.'], punto: ['Flujo hacia {x}.', 'Corriente a {x}.'], defiende: ['{x} es dique.', 'Contención en {x}.'], abatido: ['Desborde corregido.', 'Blanco eliminado.'], libre: ['Cauce libre.'], muerto: ['Se secó {x}.'] },
  /** Tres Caudales: puntos, orden (bajas recientes) y tropa en pie. Manda el más bajo. */
  sistema: (war, t) => ({
    orden: 1, a: 0.5, b: 1, c: 1, marcas: [0.3, 0.65], T: 0, get k() { return Math.min(this.a, this.b, this.c); },
    get pulso() { return 0.92 - 0.12 * clamp01((this.k - 0.45) / 0.35); }, get dispersion() { return this.k > 0.65 ? 0.88 : 1; }, get error() { return this.k < 0.3 ? 0.3 : 0; }, dano() { return this.k > 0.65 ? 0.9 : 1; },
    baja(m) { if (m.team === t) this.orden = Math.max(0, this.orden - 1.5 / war.size); },
    paso(dt) {
      this.orden = Math.min(1, this.orden + 0.022 * dt); if ((this.T -= dt) > 0) return; this.T = 0.5; let v = 0, n = 0; for (const s of war.soldiers) if (s.team === t) { n++; v += s.alive; }
      this.a = clamp01(0.35 + 0.17 * war.held[t]); this.b = this.orden; this.c = clamp01((v / (n || 1)) * 1.15); const z = this.k < 0.3 ? 0 : this.k > 0.65 ? 2 : 1;
      if (z !== this.z) { this.z = z; war.brilla(t, [0.6, 1.6, 3.2][z], [0.6, 1.6, 3.2][z], [0.8, 1.6, 3][z]); if (z === 0 && war.time - (this.av ?? -99) > 60) { this.av = war.time; war.anuncia(t, 'Desborde', war.me.team === t ? 'Se vació un caudal: apuntamos peor hasta recuperarlo' : 'El Directorio se desbordó: sus autómatas apuntan peor'); } }
    },
    barra() { const q = this.k, cual = q === this.a ? 'puntos' : q === this.b ? 'orden' : 'tropa'; return { texto: `Caudales ${Math.round(q * 100)} %${q < 0.65 ? ' · falta ' + cual : ''}`, k: q, alerta: q < 0.3 }; },
    pista: (f, d, a) => (d === t ? 'Sube el caudal del Directorio' : a === t ? 'Baja el caudal del Directorio' : null),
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

export const ZJP = derivar(ASC, {
  id: 'ZJP', name: 'Shogunato de los Astilleros', short: 'ZJP', pais: 'el Shogunato', gente: 'Los samuráis de acero del Shogunato', lema: 'Giri: las Casas prestan tropa cada tanto. Tomá un punto a tiempo y la deuda queda saldada; si no, se la cobran.',
  color: '#b8385a', hud: '#ff6f95', claro: '#ff93af', oscuro: '#86183a', fondo: '#47142a', acento: '#d64a71', boton: ['#b8385a', '#fff'], luz: 0xff5a86,
  dibujo: '<path d="M9 13q12 4 24 0M12 19h18M15 14v19M27 14v19"/>', insignia: { galon: 'barra', pieza: 'aguila' },
  tinte: { a: 0xa52f4e, b: 0xc9a24a, c: 0x7d7788 }, base: 'contenedores', caja: ['dark', 'glowR'], marca: 'red', helipuerto: 'glowR',
  trato: 'Ronin ', nombres: ['Mori', 'Kanemura', 'Sakaguchi', 'Akabane', 'Amano', 'Minase', 'Tachibana', 'Shimizu', 'Kuroda', 'Hayashi', 'Oda', 'Nagai', 'Uesugi', 'Ishida', 'Murata', 'Okita', 'Saitō', 'Honda', 'Date', 'Fujii', 'Endō'],
  vehiculos: ['Kabuto', 'Kitsune', 'Tonbo', 'Hayabusa', 'Ametralladora Hachi', 'Antiaéreo Tsuru', 'Obús Raijin'],
  armas: ['Katana-4', 'Nodachi', 'Tantō', 'Shuriken', 'Oni', 'Taiko', 'Shamisen', 'Daibutsu', 'Yumi', 'Kyūdō', 'Fuji', 'Raiden', 'Kunai', 'Kamikaze', 'Hanko', 'Kabuki', 'Semi'],
  rangos: ['Ashigaru', 'Ronin', 'Kenin', 'Gokenin', 'Samurái', 'Samurái mayor', 'Hatamoto', 'Hatamoto mayor', 'Karō', 'Taishō menor', 'Taishō', 'Daimyō menor', 'Daimyō', 'Gran Daimyō', 'Shikken', 'Brazo de la Shōgun'],
  radio: { sigue: ['A su lado.', 'Lo sigo.'], punto: ['Marcha a {x}.', 'Por {x} y por la Casa.'], defiende: ['{x} se guarda con la vida.', 'Defensa de {x}.'], ataca: ['Será cortado.', 'Prioridad: {x}.'], abatido: ['Un corte.', 'Honor cumplido.'], cae: ['Armadura rota.', 'Caí de pie.'], gracias: ['Queda en deuda mi Casa.'], libre: ['Sin señor, sin rumbo.'], muerto: ['{x} saldó su deuda.'], voy: ['Voy a su lado.', 'Resista.'], arriba: ['De pie, guerrero.'], vuelve: ['Vuelvo a las filas.'] },
  /** Giri: cada 80 s una Casa presta 9 refuerzos. Con un punto tomado en 70 s queda saldado; si no, cobra 11. */
  sistema: (war, t) => ({
    T: 45, vence: -1, marcas: [], casa: 0, get debe() { return this.vence > 0; }, get pulso() { return this.debe ? 0.84 : 0.9; }, get dispersion() { return this.debe ? 0.88 : 1; },
    punto(f, d) { if (d === t && this.debe) { this.vence = -1; this.T = 60; war.brilla(t, 1, 1, 2.4); war.anuncia(t, 'Deuda saldada', war.me.team === t ? `${f.name} vale lo que debíamos` : 'El Shogunato pagó su favor con un punto'); } },
    paso(dt) {
      if (war.sab) return; this.T -= dt; if (this.T > 0) return;
      if (this.debe) { this.vence = -1; this.T = 60; refuerza(war, t, -11); war.brilla(t, 1, 1, 2.4); war.anuncia(t, 'Se cobran la deuda', war.me.team === t ? 'La Casa retira 11 refuerzos' : 'El Shogunato no cumplió: pierde 11 refuerzos'); return; }
      this.vence = 1; this.T = 70; refuerza(war, t, 9); war.brilla(t, 2.6, 2.6, 4); war.anuncia(t, `Favor de la Casa ${['Kanemura', 'Sakaguchi', 'Akabane'][this.casa++ % 3]}`, war.me.team === t ? '9 refuerzos prestados. Tomá un punto en 70 segundos o se los cobran con interés' : 'El Shogunato recibió 9 refuerzos prestados');
    },
    barra() { return this.debe ? { texto: `Deuda: ${Math.ceil(this.T)} s`, k: clamp01(this.T / 70), alerta: this.T < 20 } : { texto: `Próximo favor ${Math.ceil(Math.max(0, this.T))} s`, k: 1 - clamp01(this.T / 60) }; },
    pista(f, d) { return d === t || !this.debe ? null : 'Tomarlo salda la deuda del Shogunato'; },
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
