/**
 * TIERRAS LIBRES — de qué pueblo es cada una de las 16 y quién la defiende. Los nombres, los retratos y las frases salen del mod.
 *   p: pueblo · n: como lo nombran en la batalla · t: con su título · q: quién es · c: lo que dijo, si dijo algo · cls: con qué pelea
 *   da: lo que les da a los que tiene cerca mientras vive (ver DONES)
 */
export const DONES = {
  firme: { n: 'Aguantan más', d: 'los que pelean cerca aguantan más' },
  punteria: { n: 'Tiran mejor', d: 'los que pelean cerca tiran mejor' },
  corre: { n: 'Corren más', d: 'los que pelean cerca corren más' },
  cura: { n: 'Se curan', d: 'los que pelean cerca se van curando' },
};
export const TIERRAS = {
  kie: { p: 'ZWE', n: 'Grigorenko', t: 'Atamán Oleksandr Grigorenko', q: 'Controla los silos de grano entre Kiev y el Volga y cobra peaje en cada puente que sigue en pie.', c: 'El tren lleva doce vagones de grano y uno de munición. El día que sea al revés, preocúpense.', cls: 'apoyo', da: 'firme' },
  mos: { p: 'ZWE', n: 'Bulava', t: 'Hetman Stepan Bulava', q: 'Era sargento de la última guarnición rusa de Smolensk. Cuando se fue el último oficial, los soldados lo eligieron a los gritos y desde entonces nadie se animó a desdecirse.', cls: 'asalto', da: 'corre' },
  vol: { p: 'ZWE', n: 'Zarubina', t: 'General Olena Zarubina', q: 'Hace la guerra en enero. Deja que el enemigo avance por la nieve y le corta la retirada cuando se le congela el combustible.', cls: 'tirador', da: 'punteria' },
  ind: { p: 'ZWI', n: 'La Rani', t: 'Rani Devika Rathore', q: 'Heredera de una casa de Rajputana que volvió a armar milicias cuando cayó Delhi. Negocia agua con el Directorio y arroz con la Alta Mar.', c: 'Jaipur les paga a sus soldados el primer lunes de cada mes. Por eso Jaipur todavía existe.', cls: 'apoyo', da: 'firme' },
  gan: { p: 'ZWI', n: 'Iyer', t: 'General Meenakshi Iyer', q: 'Espera la lluvia para atacar. Su gente cruza a nado los ríos crecidos mientras los tanques del enemigo se hunden en el barro.', cls: 'asalto', da: 'corre' },
  dec: { p: 'ZWI', n: 'Deshmukh', t: 'General Anjali Deshmukh', q: 'Convierte templos en fuertes sin romper una sola estatua. Los sacerdotes la bendicen; los ingenieros del Directorio la odian.', cls: 'antitanque', da: 'firme' },
  ara: { p: 'ZWM', n: 'El Emir', t: 'Emir Khalid al-Rashid', q: 'Señor de los pozos muertos. Cuando se acabó el petróleo le quedó el desierto, los camiones y los hombres que sabían usarlos.', c: 'Mi padre le vendía petróleo a Europa. Yo le compro agua desalinizada a mi primo, y me sale más cara.', cls: 'asalto', da: 'firme' },
  mes: { p: 'ZWM', n: 'Al-Obeidi', t: 'Caída Nour al-Obeidi', q: 'Ataca con la tormenta de arena a la espalda. Su gente pelea con la cara tapada y los ojos cerrados la mitad del tiempo.', cls: 'tirador', da: 'punteria' },
  per: { p: 'ZWM', n: 'Kamali', t: 'Sardar Dariush Kamali', q: 'Pinta tanques en las dunas con espejos y lona. Una vez una división del Imperio bombardeó un día entero a un ejército que no existía.', cls: 'antitanque', da: 'corre' },
  sah: { p: 'ZWM', n: 'Sangaré', t: 'General Ousmane Sangaré', q: 'Hace la guerra en el Sahel desde los catorce años. Firmó la paz con todos los ejércitos que pasaron, y con todos la rompió.', cls: 'apoyo', da: 'corre' },
  ama: { p: 'ZWB', n: 'El Coronel', t: 'Coronel Tiago Barbosa', q: 'Coronel de un ejército que ya no existe. Gobierna los ríos del Amazonas desde una cañonera y le vende madera a quien pague, incluido el Imperio que dice odiar.', c: 'Disponemos de cuatro mil hombres, ochenta lanchas y ningún mapa actualizado desde 2061.', cls: 'apoyo', da: 'firme' },
  nor: { p: 'ZWB', n: 'Silveira', t: 'General Socorro Silveira', q: 'Fue maestra rural. Ahora cada pueblo que visitó tiene una milicia y una escuela, en ese orden.', cls: 'asalto', da: 'cura' },
  spa: { p: 'ZWB', n: 'Onça', t: 'Mariscal Sebastião «Onça» Arruda', q: 'Cazador de yaguaretés antes del Gran Desarme, cazador de hombres después. El Coronel Barbosa le deja la guerra; él le deja el río.', cls: 'tirador', da: 'punteria' },
  yuk: { p: 'ZAN', n: 'Kuptana', t: 'General Sila Kuptana', q: 'Patrulla el norte en trineo motorizado. Sabe dónde se quiebra el hielo en marzo y deja que el enemigo lo aprenda solo.', cls: 'tirador', da: 'punteria' },
  lln: { p: 'ZAN', n: 'Ozyman', t: 'Prefecto Ozyman', q: 'Cultivaba maíz en Nebraska hasta que la Unión dejó de comprarlo. Entonces levantó una muralla alrededor de su pueblo, después alrededor del siguiente, y nunca perdió uno.', c: 'Peaje: un litro de combustible por eje o dos kilos de harina. No se aceptan créditos.', cls: 'apoyo', da: 'firme' },
  son: { p: 'ZAN', n: 'Valenzuela', t: 'General Rosario Valenzuela', q: 'Fue contrabandista de agua en el desierto de Sonora. Conoce cada pozo entre Tijuana y Hermosillo.', cls: 'antitanque', da: 'cura' },
};
/** Las tierras de un pueblo, en orden: la primera es la del que manda. */
export const tierrasDe = (p) => Object.keys(TIERRAS).filter((k) => TIERRAS[k].p === p);
