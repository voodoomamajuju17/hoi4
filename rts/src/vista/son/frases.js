/**
 * Lo que contesta la tropa. Texto para el mando; el sonido pone sólo el tono de radio.
 * Las claves son las mismas órdenes de `P.orden` más `elige` y los avisos. `tipos` suma frases propias de cada unidad.
 */
export const FRASES = {
  EFE: {
    elige: ['¿Qué hacemos?', 'Decime.', 'Con vos.', 'La Guardia está acá.', 'Te escucho.'],
    mover: ['Vamos para allá.', 'Salimos.', 'Dale, movemos.', 'Ahí vamos.', 'En marcha.'],
    atacar: ['A ese.', 'Lo tengo.', 'Dejámelo a mí.', 'Que no quede en pie.', 'Fuego, y sin apuro.'],
    avanzar: ['Avanzamos tirando.', 'Al frente, juntos.', 'Limpiamos el paso.'],
    parar: ['Alto.', 'Quietos todos.', 'Frenamos acá.'],
    guardia: ['Nos quedamos.', 'De acá no nos mueve nadie.', 'Cubrimos esto.'],
    dispersar: ['¡Abran, abran!', 'Cada uno por su lado.'],
    atacan: ['¡Nos están dando!', '¡Fuego enemigo!'],
    perdida: ['Perdimos a uno.', 'Cayó uno de los nuestros.'],
    llega: ['Llegamos.', 'Ya estamos.'],
    nohaypaso: ['Por ahí no se pasa.', 'No hay camino.'],
    victoria: ['El campo es nuestro. Que vuelva a crecer el pasto.'],
    derrota: ['Nos vamos. Esto no terminó.'],
    tipos: {
      fus: { elige: ['Fusil cargado.', 'Guardia presente.'], atacar: ['Apunten bien.'] },
      at: { elige: ['Tubo al hombro.', 'Traeme un tanque.'], atacar: ['Ese fierro se abre.'] },
      exp: { elige: ['El Ñandú no se cansa.', 'Motor en marcha.'], mover: ['Voy y vengo.', 'Pisalo.'] },
      tan: { elige: ['Yaguareté despierto.', 'Blindaje entero.'], mover: ['Pesado, pero llega.'], atacar: ['Cañón al blanco.'] },
    },
  },
  ASC: {
    elige: ['Turno iniciado.', 'Unidad a la espera.', 'Instrucción.', 'Línea disponible.', 'Operativa.'],
    mover: ['Traslado en curso.', 'Ruta asignada.', 'Trayecto cargado.', 'Se cumple.'],
    atacar: ['Blanco en planilla.', 'Se procede.', 'Cuota de fuego habilitada.', 'Objetivo asignado.'],
    avanzar: ['Avance por etapas.', 'Barrido en curso.'],
    parar: ['Línea detenida.', 'Pausa.'],
    guardia: ['Puesto fijo.', 'Custodia iniciada.'],
    dispersar: ['Separación reglamentaria.'],
    atacan: ['Se recibe fuego.', 'Daño en la línea.'],
    perdida: ['Baja registrada.', 'Una unidad menos en planilla.'],
    llega: ['Trayecto cumplido.'],
    nohaypaso: ['Ruta inexistente.'],
    victoria: ['Plan cumplido. Fin del turno.'],
    derrota: ['Meta no alcanzada. Se reprograma.'],
    tipos: {
      fus: { elige: ['Fusil calibrado.', 'Operario de tiro.'] },
      at: { elige: ['Carga montada.', 'Martillo listo.'], atacar: ['Se remacha.'] },
      exp: { elige: ['Centinela en línea.', 'Sensores activos.'], mover: ['Recorrido en curso.'] },
      tan: { elige: ['Tractor en temperatura.', 'Presión nominal.'], atacar: ['Prensa en marcha.'] },
    },
  },
};

const ultima = {};
/** Una frase que no repite la anterior. `frase('EFE', 'mover', 'tan')`; '' si no hay. */
export function frase(fac, clave, tipo) {
  if (clave === 'seleccionar') clave = 'elige';
  const F = FRASES[fac] ?? FRASES.EFE, l = [...(F[clave] ?? []), ...(F.tipos[tipo]?.[clave] ?? [])]; if (!l.length) return '';
  const k = fac + clave; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && l[i] === ultima[k]) i = (i + 1) % l.length;
  return (ultima[k] = l[i]);
}
