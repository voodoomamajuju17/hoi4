/**
 * Lo que contesta la tropa. Texto para el mando; el sonido pone sólo el tono de radio. Las frases de cada facción están en su archivo (src/facciones/XXX.js).
 * Las claves son las mismas órdenes de `P.orden` más `elige`, los avisos (`base`, `obreros`, `agotado`…) y los eventos de la base (`levantado`, `sale`, `etapa`, `mejora`; `pueblo` y `perdido`, el que se gana y el que se pierde).
 * `plata` y `cupo` son para cuando no alcanza. `tipos` suma frases propias de cada unidad.
 */
import { cada, FACCIONES } from '../../facciones/index.js';

export const FRASES = cada((F) => F.frases);
/** Lo que dice una facción cuando a la suya le falta esa clave: secas y sin color, para que ninguna hable con las palabras de otra. Con todas las propias escritas, no se oyen. */
export const NEUTRAS = {
  elige: ['Acá.'], mover: ['Vamos.'], atacar: ['A ese.'], avanzar: ['Avanzamos.'], parar: ['Alto.'], guardia: ['Nos quedamos acá.'], dispersar: ['Nos abrimos.'], atacan: ['¡Nos tiran!'], perdida: ['Perdimos a uno.'], llega: ['Llegamos.'], nohaypaso: ['Por ahí no hay paso.'],
  juntar: ['A juntar.'], construir: ['Se levanta.'], ayudar: ['Damos una mano.'], reunion: ['Nos juntamos ahí.'], producir: ['Encargado.'], campana: ['¡Todos adentro!'], trueque: ['Cambio hecho.'], levantado: ['Obra terminada.'], sale: ['Uno más.'], etapa: ['Etapa nueva.'], mejora: ['Mejora lista.'],
  plata: ['No alcanza.'], cupo: ['Falta lugar para la gente.'], base: ['¡Atacan la base!'], obreros: ['¡Atacan a los obreros!'], agotado: ['Acá no queda nada.'], sintrabajo: ['Hay obreros sin trabajo.'], pueblo: ['El pueblo es nuestro.'], perdido: ['Perdimos el pueblo.'], dominio: ['Los cinco pueblos. A aguantar.'], victoria: ['Ganamos.'], derrota: ['Perdimos.'],
};

const ultima = {};
/** Una frase que no repite la anterior. `frase('EFE', 'mover', 'tan')`; '' si no hay. `ley`: se juega con las reglas de cada una, y si ahí dice otra cosa (`propio.frases`), va ésa. */
export function frase(fac, clave, tipo, ley) {
  if (clave === 'seleccionar') clave = 'elige'; if (clave === 'c' || clave === 'h' || clave === 'l') clave = 'plata';
  const S = ley && FACCIONES[fac]?.propio?.frases, F = S ? { ...FRASES[fac], ...S } : FRASES[fac] ?? {}, l = [...(F[clave] ?? NEUTRAS[clave] ?? []), ...(F.tipos?.[tipo]?.[clave] ?? [])]; if (!l.length) return '';
  const k = fac + clave; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && l[i] === ultima[k]) i = (i + 1) % l.length;
  return (ultima[k] = l[i]);
}
