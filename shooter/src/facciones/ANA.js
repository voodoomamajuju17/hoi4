import { derivar } from './derivar.js';
import { EFE } from './EFE.js';

/** Las tierras libres, todas juntas: así figuran en el mapa del mundo. En la batalla sale el pueblo de cada una (ver caudillos.js). */
export const ANA = derivar(EFE, {
  id: 'ANA', name: 'Tierras libres', short: 'ANA', pais: 'las Tierras Libres', gente: 'Los pueblos libres', lema: 'No responden a nadie.',
  color: '#8d958c', hud: '#c3cabb', claro: '#d3d8cc', oscuro: '#4a5047', fondo: '#2f342e', acento: '#a9b0a2', boton: ['#8d958c', '#111'], luz: 0xffb070,
  dibujo: '<path d="M13 33V9M13 11q8-4 16 0v10q-8-4-16 0"/>', insignia: { galon: 'v', pieza: 'hoja' },
  base: 'cabanas', caja: ['rust', 'glowW'], marca: 'rust', helipuerto: 'glowW', voz: 1, libre: true,
  trato: '', nombres: ['Rojas', 'Petrov', 'Haddad', 'Singh', 'Costa', 'Ivanova', 'Diop', 'Reyes', 'Karimi', 'Walker', 'Sousa', 'Bose', 'Kaya', 'Melo', 'Farah', 'Nikitin', 'Torres', 'Rana', 'Blake', 'Aziz', 'Lobo'],
  vehiculos: ['Tanque remendado', 'Camioneta artillada', 'Nave rescatada', 'Fumigador', 'Ametralladora de granero', 'Antiaéreo de azotea', 'Obús de museo'],
  armas: ['de caza', 'viejo', 'recortada', 'casero', 'de corral', 'de camión', 'de trípode', 'de barco', 'con mira', 'de guardabosque', 'antimaterial', 'de caño', 'de feria', 'encontrado', 'del abuelo', 'pesada', 'soldada'],
  rangos: ['Recién llegado', 'Vecino', 'Vecino armado', 'Guardia', 'Guardia viejo', 'Cabecilla', 'Baqueano', 'Rastreador', 'Jefe de cuadra', 'Jefe de barrio', 'Caudillo', 'Caudillo mayor', 'Capitán de frontera', 'Señor de la ruta', 'Libertador', 'Leyenda'],
  sistema: () => ({ captura: 0.95 }),
});
