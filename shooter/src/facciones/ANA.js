import { derivar } from './derivar.js';
import { EFE } from './EFE.js';

/**
 * Las anarquías: no se eligen en el menú. En el mapa del mundo defienden lo suyo con una guarnición y no conquistan nada.
 * Son las únicas que pelean con modelos prestados, porque arman lo que encuentran.
 * tinte: a pinta el color principal del modelo base, b los detalles, c multiplica lo neutro.
 */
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
