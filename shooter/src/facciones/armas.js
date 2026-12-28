/**
 * ARMAS — cómo tira cada facción. Sale de las descripciones de armas del mod (arte/armas_descripciones.yaml): espinas que se clavan, pulsos de
 * sol, fusiles refrigerados por agua, cargadores encintados… Vale para las armas de mano del jugador y de los bots; no para el lanzacohetes ni
 * para lo montado. El presupuesto es parejo: lo que un arma tiene de más lo paga en `x`.
 *
 *   n, d      nombre y descripción corta (ficha de la armería) · c: una línea para la pantalla de carga
 *   x         por cuánto se multiplica lo común: damage, rpm, dropoff, muzzleVelocity, maxRange, reserve, recoil, reload, drawTime, spread, penetration
 *   luz       color de la trazadora y del fogonazo [r, g, b]; rayo: trazadora larga y muy rápida
 *   tono      timbre del disparo: por cuánto se multiplica cada parte del perfil común (audio/weapons.js)
 *
 * Rasgos
 *   veneno    { dano, dura } el que recibe sigue perdiendo vida; no se acumula, se renueva
 *   corrige   { paso, max } cada acierto seguido cierra la dispersión; y el que recibe queda marcado `marca` segundos
 *   clava     { k, dura } el que recibe camina a `k` de su velocidad
 *   atraviesa qué parte del daño le queda a la bala después de pasar a uno
 *   sol       { espera, llena } el cargador se llena solo, en `llena` segundos a pleno sol; el humo le come la fuerza al rayo
 *   caudal    { de, a, tiros } la cadencia va de una fracción a otra mientras no se suelta; `cierra`: cuánto junta la dispersión
 *   rebota    qué parte del daño le queda después de picar en una superficie dura
 *   cinta     dos cargadores encintados: una recarga de cada dos tarda esta fracción
 *   corte     { espera, k, lento } el primer tiro después de una pausa pega `k` y sale derecho (`lento`: k para rifles de precisión)
 *   rompe     { k, dura } el que recibe apunta peor; veh: contra chapa
 *   traba     probabilidad de trabarse por tiro · cerca: { m, k, lejos } daño según distancia · loca: [min, max] daño al azar
 *   mudo      a qué fracción de la distancia se oye · asusta: cuánto más agacha al que le pasa cerca
 */
export const ARMAS = {
  EFE: {
    n: 'Espinas', d: 'Tira espinas de Bioacero que se quedan clavadas: la savia sigue lastimando unos segundos. El impacto pega menos.',
    c: 'Las espinas del Imperio siguen lastimando después de entrar. Si te dan, salí de ahí: esconderse no alcanza.',
    x: { damage: 0.92, muzzleVelocity: 0.8 }, veneno: { dano: 11, dura: 2.8 }, mudo: 0.75, luz: [0.55, 1, 0.22],
    tono: { level: 0.86, bodyF: 1.1, crackF: 0.62, crackQ: 1.3, crackDecay: 0.8, tailDecay: 0.6, tailF: 0.7, mechLevel: 0.5, mechPartials: 0.6 },
  },
  ASC: {
    n: 'Tiro corregido', d: 'La mira corrige sola: cada acierto seguido cierra la dispersión, y el que lo recibe queda marcado para todos. Pega un poco menos.',
    c: 'Las armas de la Comuna aprenden de cada acierto. No les des tiempo: cortá la línea de tiro después del primero.',
    x: { damage: 0.93 }, corrige: { paso: 0.13, max: 5 }, marca: 2.2, luz: [1, 0.16, 0.12],
    tono: { bodyF: 1.15, crackF: 1.25, crackDecay: 0.7, midDecay: 0.7, tailDecay: 0.7, mechLevel: 0.8, mechPartials: 1.45 },
  },
  NRE: {
    n: 'Pilum', d: 'Balas pesadas que se clavan como un pilum: frenan al que las recibe. Pega más, tira más lento y patea.',
    c: 'El pilum de Roma frena: al que le dan camina a media marcha. No cruces a campo abierto delante de una centuria.',
    x: { damage: 1.07, rpm: 0.86, recoil: 1.15, muzzleVelocity: 0.92 }, clava: { k: 0.55, dura: 1.3 }, luz: [1, 0.62, 0.16],
    tono: { level: 1.05, bodyF: 0.8, bodyF2: 0.85, bodyDecay: 1.25, subDecay: 1.4, crackF: 0.88, tailDecay: 1.25, mechPartials: 0.85 },
  },
  FCU: {
    n: 'Arma de riel', d: 'El tiro llega derecho y en el acto, atraviesa paredes finas y al que tenga adelante, y le pega al de atrás. Cada tiro hace algo menos de daño.',
    c: 'El riel de la Unión atraviesa: ponerse uno detrás del otro contra ellos sale caro.',
    x: { damage: 0.98, muzzleVelocity: 1.9, penetration: 2.1, dropoff: 1.1 }, atraviesa: 0.65, recto: true, rayo: true, luz: [0.25, 0.85, 1],
    tono: { bodyF: 1.9, bodyDecay: 0.7, crackF: 1.65, crackQ: 2, crackDecay: 0.85, midF: 1.4, tailDecay: 0.8, mechLevel: 0.5, mechPartials: 1.5 },
  },
  NAS: {
    n: 'Pulsos de sol', d: 'Tira luz concentrada: casi no patea y no pierde fuerza con la distancia. Si dejás de tirar se carga sola, rápido de día y despacio de noche. El humo la apaga.',
    c: 'Los fusiles del Reino se cargan con el sol. De noche o bajo techo rinden menos, y el humo les corta el rayo.',
    x: { damage: 0.96, muzzleVelocity: 2.2, dropoff: 9, recoil: 0.6 }, sol: { espera: 1.1, llena: 5 }, recto: true, rayo: true, luz: [1, 0.86, 0.36],
    tono: { level: 0.9, bodyF: 2.4, bodyF2: 1.5, bodyDecay: 0.8, subDecay: 0.6, crackF: 1.8, crackQ: 1.7, crackDecay: 0.6, tailDecay: 0.55, mechLevel: 0.2, mechPartials: 1.8 },
  },
  SHD: {
    n: 'Caudal', d: 'Refrigerada por agua: mientras no soltás el gatillo tira cada vez más rápido y más junto. Los primeros tiros salen lentos.',
    c: 'Las armas del Directorio arrancan despacio y terminan como una canilla abierta. Atacalos cuando recién empiezan.',
    x: { damage: 0.98, recoil: 0.92 }, caudal: { de: 0.78, a: 1.38, tiros: 14, cierra: 0.3 }, luz: [0.3, 1, 0.68],
    tono: { bodyF: 0.92, crackF: 0.85, crackDecay: 1.2, midF: 0.8, midDecay: 1.4, tailDecay: 0.85, mechLevel: 1.35, mechPartials: 0.7 },
  },
  HSN: {
    n: 'Bala que pica', d: 'Munición de abordaje: pica en chapa, hormigón y piedra, y sigue hacia el enemigo que tenga cerca. Sirve para pegar a la vuelta de la esquina.',
    c: 'Las balas de Alta Mar pican en las paredes. Contra ellos no te pegues al hormigón: asomate desde el pasto o la tierra.',
    x: { damage: 0.98, muzzleVelocity: 0.95 }, rebota: 0.6, luz: [0.3, 0.95, 0.9],
    tono: { bodyF: 0.92, crackF: 0.9, tailDecay: 1.45, tailF: 0.85, mechLevel: 1.2, mechPartials: 1.15 },
  },
  APF: {
    n: 'Cargadores encintados', d: 'Dos cargadores unidos con cinta: una recarga de cada dos es dar vuelta la mano. Aguanta cualquier trato.',
    c: 'La Federación lleva los cargadores encintados de a dos: no cuentes con que estén recargando.',
    x: { damage: 1.05, reload: 0.95 }, cinta: 0.4, luz: [1, 0.72, 0.12],
    tono: { bodyF: 0.94, crackF: 0.84, crackDecay: 1.15, midF: 0.9, tailDecay: 1.1, mechLevel: 1.35, mechPartials: 0.88 },
  },
  ZJP: {
    n: 'Primer corte', d: 'El primer tiro después de una pausa sale derecho y pega mucho más. Los que siguen, un poco menos. Desenfunda enseguida.',
    c: 'El Shogunato pelea de un solo golpe: el primer tiro es el que mata. Si lo aguantaste, es tu turno.',
    x: { damage: 0.93, drawTime: 0.65, adsTime: 0.92 }, corte: { espera: 0.85, k: 1.58, lento: 1.22 }, luz: [1, 0.2, 0.32],
    tono: { crackF: 1.35, crackQ: 1.6, crackDecay: 0.75, bodyDecay: 0.85, tailDecay: 0.85, mechLevel: 1.5, mechPartials: 1.6 },
  },
  ZAL: {
    n: 'Remaches', d: 'Remaches hechos a martillo: al que le dan le rompen la mira y apunta mal por unos segundos. Contra máquinas y chapa liviana pegan el doble. Lenta.',
    c: 'Los remaches de Albión rompen miras: si te dan, tirá de cerca o esperá a que se te pase.',
    x: { damage: 1.15, rpm: 0.86, recoil: 1.1 }, rompe: { k: 1.45, dura: 2.4 }, veh: 2, luz: [1, 0.48, 0.14],
    tono: { level: 1.04, bodyF: 0.78, crackF: 0.75, crackDecay: 1.2, midF: 0.85, tailDecay: 1.3, mechLevel: 1.5, mechPartials: 0.72 },
  },
  /* ---- tierras libres: hechas con lo que hay. Cada tanto se traban */
  ZAN: {
    n: 'Caños y chatarra', d: 'Tira pedazos de fierro: de cerca hace un desastre y de lejos casi nada. Cada tanto se traba.',
    c: 'Las armas de las Tierras Sin Ley escupen chatarra. A veinte metros son temibles; a sesenta, ni cosquillas.',
    x: { damage: 1.06 }, cerca: { m: 14, k: 1.4, lejos: 0.78 }, traba: 0.008, luz: [1, 0.5, 0.2],
    tono: { bodyF: 0.88, crackF: 0.75, midF: 0.68, midDecay: 1.5, tailDecay: 1.1, mechLevel: 1.7, mechPartials: 0.62 },
  },
  ZWB: {
    n: 'Cañón envuelto', d: 'El caño va envuelto en goma: se oye recién de cerca y no larga trazadoras. Cada tanto se traba.',
    c: 'La gente del Coronel tira desde el monte y casi no se oye. Buscá el movimiento, no el ruido.',
    x: { damage: 1.12 }, mudo: 0.4, sinTraza: true, traba: 0.006, luz: [0.7, 0.8, 0.4],
    tono: { level: 0.62, crackF: 0.55, crackDecay: 0.7, tailDecay: 0.45, tailF: 0.5, mechLevel: 1.1, mechPartials: 0.8 },
  },
  ZWE: {
    n: 'Cartucho de depósito', d: 'Munición de hace cien años: hay tiros flojos y tiros que pegan como un cañón. Cada tanto se traba.',
    c: 'Con la munición vieja de los atamanes nunca se sabe: un tiro no hace nada y el siguiente te sienta.',
    x: { damage: 1.02, recoil: 1.1 }, loca: [0.6, 1.65], traba: 0.006, luz: [1, 0.42, 0.18],
    tono: { bodyF: 0.84, crackF: 0.86, crackDecay: 1.1, tailDecay: 1.35, mechLevel: 1.4, mechPartials: 0.8 },
  },
  ZWM: {
    n: 'Mira importada', d: 'Arma cara, comprada afuera: apunta mejor que ninguna. La munición también es cara y lleva menos.',
    c: 'En el Mar de Arena las armas son importadas: de lejos apuntan muy bien. Acercate.',
    x: { damage: 1.03, spread: 0.8, reserve: 0.7, dropoff: 1.15 }, luz: [1, 0.8, 0.3],
    tono: { crackF: 1.15, crackQ: 1.2, tailDecay: 0.9, mechLevel: 0.8, mechPartials: 1.2 },
  },
  ZWI: {
    n: 'Pólvora de fiesta', d: 'Cargada con pólvora de fuegos artificiales: el estruendo agacha a cualquiera. Cada tanto se traba.',
    c: 'Las armas del Raj hacen más ruido que daño, pero cuesta levantar la cabeza cuando tiran todos juntos.',
    x: { damage: 1.04 }, asusta: 2.4, traba: 0.008, traza: true, luz: [1, 0.35, 0.85],
    tono: { level: 1.12, bodyF: 0.95, bodyDecay: 1.3, crackDecay: 1.35, tailDecay: 1.6, mechLevel: 1.1 },
  },
};

const _a = {};
/** Cómo tira la gente de una facción. Siempre devuelve algo. */
export const armaDe = (t) => (_a[t] ??= { x: {}, ...ARMAS[t] });
/** Pasa lo de la facción a un arma ya armada (arsenal.js). El lanzacohetes no cambia. */
export function conRasgo(d, t) {
  const R = ARMAS[t]; if (!R || d.launch) return d;
  const x = R.x, r3 = (v) => Math.round(v * 1e4) / 1e4;
  d.rasgo = R; d.damage = r3(d.damage * (x.damage ?? 1)); d.rpm = Math.round(d.rpm * (x.rpm ?? 1)); d.muzzleVelocity *= x.muzzleVelocity ?? 1; d.penetration *= x.penetration ?? 1;
  d.dropoff = Math.min(1, d.dropoff * (x.dropoff ?? 1)); d.reserve = Math.round(d.reserve * (x.reserve ?? 1)); d.drawTime *= x.drawTime ?? 1; d.adsTime = r3(d.adsTime * (x.adsTime ?? 1));
  for (const k of ['reloadTac', 'reloadEmpty']) d[k] = r3(d[k] * (x.reload ?? 1));
  for (const k of ['spreadHip', 'spreadAds']) d[k] = r3(d[k] * (x.spread ?? 1));
  if (x.recoil) d.recoil = { ...d.recoil, pitch: d.recoil.pitch * x.recoil, yaw: d.recoil.yaw * x.recoil };
  if (R.rayo || R.traza) d.tracerEvery = R.traza ? 1 : Math.min(2, d.tracerEvery); if (R.sinTraza) d.tracerEvery = 1e9;
  return d;
}
/** Una línea por bando para la pantalla de carga. */
export const avisosArmas = (dos) => dos.map((t) => ARMAS[t]?.c).filter(Boolean);
