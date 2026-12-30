/**
 * UNIDADES — en qué se aparta cada facción del vehículo y del soldado comunes. Sale de las doctrinas y las fichas técnicas del mod
 * (tomo Militaria). La regla es una sola: el presupuesto es parejo. Lo que una unidad tiene de más en algo lo paga en otra cosa.
 *
 * Vehículos
 *   n         una línea para la pantalla de carga: qué tiene de propio y qué hay que cuidar
 *   x         por cuánto se multiplica lo común: hp, speed, rev, accel, turn, turret, respawn, dobla
 *   canon     lo mismo para el arma principal: dano, onda, cd, vel, r · arma: para las ametralladoras: dano, rpm, calor
 *   coraza    por cuánto se multiplica el daño de cada cara (menos es más duro). `todo` toca las que no se nombran
 *   Rasgos    sana (vida por segundo si no le pegan) · marca (metros) · ceramica (cada cara absorbe el primer golpe fuerte) · anfibio
 *             trepa (no pierde velocidad en subida) · taller (cuánto tardan sus averías) · faldon (cuánto se le corta la oruga) · palancas (la
 *             torre no se traba) · arde (cuánto se le prende el motor) · revienta (onda al estallar) · humea (cortina cuando le pegan)
 *             parche (chapa que protege más de un lado: el derecho) · sigilo (a qué fracción de la distancia lo ven) · rueda (cuánto anda con una rota)
 *             embiste (daño a otro vehículo al chocarlo) · caza (avión: cuánto prefiere el piloto bot a otro avión como blanco; menos es más)
 *
 * Gente (los bots y el jugador)
 *   n · aguante (daño que recibe) · paso · pulso (dispersión) · reaccion · temple (cuánto la agacha el fuego enemigo) · vuelve (demora en
 *   volver) · numero (qué parte de las bajas no gasta refuerzos) · cuerpo (golpe) · recarga · agua (paso con el agua por la cintura) · trepa (paso cuesta arriba) · verde (a qué fracción de la
 *   distancia la ven en el follaje) · cohete { dano, cd, pulso } del antitanque
 */
export const UNIDADES = {
  EFE: {
    tanque: { n: 'El Yaguareté tiene el casco vivo: si no le pegan por seis segundos, el Bioacero cierra las heridas. Recarga más lento.', x: { hp: 1, speed: 1.05 }, canon: { cd: 1.07 }, sana: 7 },
    explorador: { n: 'El Ñandú es el más rápido del llano, y no aguanta mucho.', x: { hp: 0.93, speed: 1.12, accel: 1.15 } },
    nave: { x: { hp: 0.95 }, sana: 5 }, obus: { x: { hp: 1.1 } },
    gente: { n: 'La Guardia Verde se mimetiza: agachada en el follaje hay que tenerla encima para verla.', verde: 0.6, aguante: 0.84, pulso: 0.985 },
  },
  ASC: {
    tanque: { n: 'El T-90 Comunal carga solo: tira más seguido, con granadas más livianas. Marca para todos lo que tiene cerca.', x: { hp: 0.95, turret: 1.1 }, canon: { cd: 0.8, dano: 0.85, onda: 0.9 }, marca: 45 },
    explorador: { n: 'El Centinela lleva sensores: lo que se le acerca queda marcado para todos.', x: { speed: 0.95 }, marca: 60 },
    nave: { x: { hp: 0.92, accel: 1.2 } }, aa: { arma: { rpm: 1.15 } }, avion: { x: { hp: 0.95 } },
    gente: { n: 'Las unidades de la Comuna apuntan bien y no se agachan por más que les tiren. Cuando caen, tardan un poco más en volver.', pulso: 0.96, temple: 0.35, vuelve: 1.05, aguante: 0.97 },
  },
  FCU: {
    tanque: { n: 'El Dividendo tiene placas cerámicas: cada cara absorbe el primer golpe fuerte. Es caro y tarda en llegar otro.', x: { speed: 1.08, respawn: 1.3, hp: 0.98 }, canon: { dano: 1.05 }, ceramica: 0.3 },
    explorador: { n: 'El Cobrador lleva la ametralladora más pesada de su clase.', x: { hp: 1.05, respawn: 1.25, speed: 0.95 }, arma: { dano: 1.25 } },
    nave: { x: { hp: 1.06, respawn: 1.15 }, canon: { dano: 1.08 } }, avion: { x: { hp: 1.06, respawn: 1.15 } }, obus: { canon: { cd: 0.92 } },
    gente: { n: 'Los contratistas llevan el mejor equipo que se puede comprar. Cada baja se liquida, y el reemplazo demora.', aguante: 0.995, pulso: 0.97, recarga: 0.85, vuelve: 1.1 },
  },
  HSN: {
    tanque: { n: 'El Rompeolas flota: cruza por donde no hay puente. Es liviano, y el frente no es gran cosa.', x: { hp: 0.9, speed: 1.2, accel: 1.25, turret: 1.15, respawn: 0.92 }, coraza: { frente: 1.12, torre: 1.08 }, anfibio: true },
    explorador: { n: 'El Cangrejo entra al agua como si nada.', x: { hp: 1.1, speed: 0.95 }, anfibio: true },
    nave: { x: { speed: 1.05, hp: 1.03 } }, avion: { x: { hp: 1.05 } },
    gente: { n: 'La Infantería de Marina corre con el agua por la cintura como los demás en tierra.', agua: 1.6, paso: 1.02, reaccion: 0.9, aguante: 0.96 },
  },
  NAS: {
    tanque: { n: 'El Rumi Ñahui trepa sin perder velocidad y su tiro llega casi recto. Poca chapa: conviene pelear de lejos.', x: { hp: 0.88, speed: 1.12, accel: 1.15 }, canon: { vel: 1.3, dano: 1.1, cd: 0.94 }, trepa: true },
    explorador: { n: 'El Chasqui sube las cuestas a fondo.', x: { hp: 0.94, speed: 1.1, accel: 1.1 }, trepa: true },
    nave: { x: { speed: 1.1, accel: 1.15 } }, 
    avion: { n: 'El Relámpago Illapa es el mejor caza del mundo: corre, dobla y aguanta más que cualquiera, y sus pilotos salen primero a limpiar el cielo.', x: { speed: 1.12, dobla: 1.26, hp: 1.35, respawn: 0.8 }, canon: { dano: 1.12 }, arma: { dano: 1.3 }, caza: 0.3 },
    gente: { n: 'La tropa de montaña no afloja en subida, y se mueve más rápido que ninguna.', trepa: 1.35, paso: 1.04, pulso: 0.97, aguante: 1.025 },
  },
  SHD: {
    tanque: { n: 'La Represa tiene el frente más grueso de todos y camina como una represa. De atrás es otra historia.', x: { hp: 1.08, speed: 0.8, accel: 0.8, turn: 0.85, turret: 0.88 }, canon: { cd: 1.05, onda: 1.15, r: 1.1 }, coraza: { frente: 0.74, torre: 0.8, atras: 1.2, torreA: 1.15 } },
    explorador: { n: 'La Compuerta es un cajón blindado con ruedas: lenta y dura.', x: { hp: 1.3, speed: 0.82, accel: 0.85 } },
    nave: { x: { hp: 1.08, speed: 0.9 } }, avion: { x: { hp: 0.95, speed: 0.96 } }, obus: { canon: { cd: 0.82 } },
    gente: { n: 'El Mandato pelea con el número: cada uno vale un poco menos, vuelven antes, y una de cada veinte bajas no le cuesta refuerzos.', aguante: 1.045, pulso: 1.02, vuelve: 0.88, numero: 0.05 },
  },
  APF: {
    tanque: { n: 'El Kifaru sale barato y se arregla en el campo: vuelve pronto y las averías le duran la mitad. Embiste.', x: { hp: 0.95, respawn: 0.72, accel: 1.1, speed: 1.05 }, taller: 0.5, embiste: 26 },
    explorador: { n: 'El Duma es lo más rápido que hay sobre ruedas. Se rompe fácil y enseguida hay otro.', x: { hp: 0.84, speed: 1.22, accel: 1.3, respawn: 0.7 } },
    nave: { x: { hp: 0.92, respawn: 0.8 } }, avion: { x: { hp: 0.94, respawn: 0.8 } }, mg: { arma: { calor: 0.85 } },
    gente: { n: 'Las milicias saben cazar blindados: su antitanque recarga antes y apunta mejor.', cohete: { cd: 0.78, pulso: 0.7, dano: 1.05 }, aguante: 0.92, vuelve: 0.92 },
  },
  NRE: {
    tanque: { n: 'El Legionario lleva faldones de escudo: de costado aguanta casi como de frente, y cuesta cortarle la oruga. Es lento.', x: { speed: 0.9, accel: 0.9, turret: 0.95 }, canon: { cd: 1.06 }, coraza: { costado: 0.82, torreC: 0.86 }, faldon: 0.35 },
    explorador: { n: 'El Cursus corre sobre ruedas enormes: con una rota sigue andando.', x: { speed: 1.12, hp: 0.93 }, rueda: 0.85 },
    nave: { x: { hp: 1.08, speed: 0.95 } }, avion: { x: { speed: 0.97, hp: 1.05 } }, mg: { x: { hp: 1.3 } },
    gente: { n: 'La infantería pesada de Roma camina despacio y pega fuerte de cerca.', aguante: 0.985, paso: 0.95, cuerpo: 1.5, temple: 0.8 },
  },
  ZJP: {
    tanque: { n: 'El Kabuto casi no se perfora de frente y arranca como un auto. El motor, atrás, es de papel.', x: { hp: 0.94, speed: 1.1, accel: 1.4, turret: 1.2 }, canon: { vel: 1.2 }, coraza: { frente: 0.82, torre: 0.82, atras: 1.3, torreA: 1.2 }, arde: 1.4 },
    explorador: { n: 'El Kitsune es silencioso y bajo: lo ven recién cuando está cerca.', x: { hp: 0.92, speed: 1.08 }, sigilo: 0.6 },
    nave: { x: { accel: 1.15, hp: 0.95 } }, avion: { x: { dobla: 1.16, hp: 0.93 } },
    gente: { n: 'Las Casas buscan el cuerpo a cuerpo: van rápido y reaccionan antes que nadie.', paso: 1.04, reaccion: 0.86, cuerpo: 1.4 },
  },
  ZAL: {
    tanque: { n: 'El Yunque es fierro puro: pega más fuerte que ninguno y la torre, a palanca, no se traba nunca. Lento para todo lo demás.', x: { hp: 1.1, speed: 0.82, accel: 0.8, turret: 0.85 }, canon: { dano: 1.18, onda: 1.1, cd: 1.2 }, palancas: true },
    explorador: { n: 'El Carbonero es un camión de reparto con chapa: lleva gente y aguanta.', x: { hp: 1.22, speed: 0.88, accel: 0.9 } },
    nave: { x: { hp: 1.06, speed: 0.94 } }, avion: { x: { speed: 0.92, dobla: 1.18, hp: 1.1 } }, mg: { arma: { calor: 0.75 } },
    gente: { n: 'El Ejército Obrero no se apura ni se asusta: aguanta el fuego sin agacharse.', temple: 0.55, aguante: 0.945, paso: 0.99, cuerpo: 1.2 },
  },
  /* ---- tierras libres: chatarra, ingenio y poca plata */
  ZAN: {
    tanque: { n: 'El Tres en Uno está hecho con pedazos de tres: del lado derecho le soldaron todo lo que había. Pegale del izquierdo.', x: { hp: 0.96, respawn: 0.72, turret: 0.9 }, parche: true, arde: 1.3 },
    explorador: { n: 'La Technical es una camioneta con una ametralladora: rápida, y se hace otra en un rato.', x: { hp: 0.8, speed: 1.1, respawn: 0.6 }, arma: { dano: 1.1 } },
    gente: { n: 'Los de las Tierras Sin Ley no tienen repuesto de nada, pero conocen cada escombro.', aguante: 1.04, paso: 1.05, verde: 0.75, vuelve: 0.95 },
  },
  ZWB: {
    tanque: { n: 'El Mapinguari cruza ríos y dobla en un pañuelo.', x: { hp: 0.94, turn: 1.25, accel: 1.1 }, anfibio: true },
    explorador: { n: 'El Bugre va por el agua y por el monte.', x: { hp: 0.95 }, anfibio: true },
    gente: { n: 'La gente del Coronel desaparece en el follaje, y la selva esconde a los heridos: una de cada doce bajas no les cuesta refuerzos.', verde: 0.45, agua: 1.35, aguante: 0.77, numero: 0.085 },
  },
  ZWE: {
    tanque: { n: 'El Reaktor pega fuerte y corre. Si revienta, que no sea al lado tuyo.', x: { speed: 1.08, hp: 1.02 }, canon: { dano: 1.1 }, coraza: { atras: 1.25 }, revienta: 260 },
    explorador: { n: 'El Orda 08 tiene más chapa que motor.', x: { hp: 1.12, speed: 0.93 } },
    gente: { n: 'Los hombres de los atamanes reciben y siguen. Apuntar, apuntan más o menos.', aguante: 0.84, temple: 0.6, pulso: 1.05 },
  },
  ZWM: {
    tanque: { n: 'Al Pozo Negro le pegás y larga una cortina de humo de petróleo.', x: { speed: 0.96 }, humea: true, arde: 1.25 },
    explorador: { n: 'El Yamal aguanta frío, golpes y mal combustible.', x: { hp: 1.12, speed: 0.94 } },
    gente: { n: 'La gente del Néyed camina despacio y aguanta mucho.', aguante: 0.89, paso: 0.97 },
  },
  ZWI: {
    tanque: { n: 'El Hathi es enorme y la chapa es finita: hay mucho para romper.', x: { hp: 1.32, speed: 0.88, respawn: 0.95 }, coraza: { todo: 1.2 } },
    explorador: { n: 'El Mototaxi artillado dura un suspiro, y hay miles.', x: { hp: 0.66, speed: 1.15, turn: 1.3, accel: 1.25, respawn: 0.5 } },
    gente: { n: 'Los del Raj son muchos y vuelven enseguida: una de cada siete bajas no les cuesta refuerzos.', numero: 0.15, aguante: 1.1, vuelve: 0.86, paso: 1.03 },
  },
};

const COMUN = { aguante: 1, paso: 1, pulso: 1, reaccion: 1, temple: 1, vuelve: 1, numero: 0, cuerpo: 1, recarga: 1, agua: 1, trepa: 1, verde: 1, cohete: { dano: 1, cd: 1, pulso: 1 } };
const _g = {};
/** Cómo pelea la gente de una facción, completa. */
export const gente = (t) => (_g[t] ??= { ...COMUN, ...UNIDADES[t]?.gente, cohete: { ...COMUN.cohete, ...UNIDADES[t]?.gente?.cohete } });

const RASGOS = ['sana', 'marca', 'ceramica', 'anfibio', 'trepa', 'taller', 'faldon', 'palancas', 'arde', 'revienta', 'humea', 'parche', 'sigilo', 'rueda', 'embiste', 'caza'];
const _u = {};
/** La ficha de un vehículo ya con lo de su facción. `base` es la común, y `coraza` la de su clase. */
export function deFaccion(t, kind, base, coraza) {
  const U = UNIDADES[t]?.[kind]; if (!U) return base;
  if (_u[t + kind]?.base === base) return _u[t + kind].D;
  const D = { ...base }, por = (o, k, m) => { if (o[k] != null && m != null) o[k] *= m; };
  for (const k in U.x ?? {}) por(D, k, U.x[k]);
  D.hp = Math.round(D.hp);
  if (U.canon) { D.canon = U.canon; if (D.shell) { D.shell = { ...D.shell }; por(D.shell, 'dmg', U.canon.dano); por(D.shell, 'cd', U.canon.cd); por(D.shell, 'speed', U.canon.vel); por(D.shell, 'r', U.canon.r); } }
  if (U.arma && D.mg) { D.mg = { ...D.mg }; por(D.mg, 'dmg', U.arma.dano); por(D.mg, 'rpm', U.arma.rpm); por(D.mg, 'calor', U.arma.calor); }
  if (U.arma) D.artillero = U.arma;
  D.coraza = { ...coraza }; if (U.coraza) for (const k in D.coraza) D.coraza[k] *= U.coraza[k] ?? U.coraza.todo ?? 1;
  for (const k of RASGOS) if (U[k] != null) D[k] = U[k];
  _u[t + kind] = { base, D }; return D;
}
/** Lo que conviene saber de los que van a pelear, para la pantalla de carga. */
export const avisos = (dos, campo = null) => dos.flatMap((t) => ['tanque', 'explorador', 'avion', 'gente'].filter((k) => k === 'gente' || !campo || campo[t]?.[k] !== 0).map((k) => UNIDADES[t]?.[k]?.n)).filter(Boolean);
