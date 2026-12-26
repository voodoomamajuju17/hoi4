import { derivar } from './derivar.js';
import { EFE } from './EFE.js';

/**
 * La facción que todavía pelea con modelos prestados, y las anarquías.
 * tinte: a pinta el color principal del modelo base (verde, rojo o blanco), b los detalles, c multiplica lo neutro.
 */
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
