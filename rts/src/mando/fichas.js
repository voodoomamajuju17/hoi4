import { TIPOS, UNIDADES, COSA, COLA, ALCE, F as N, UNI, EDI, ETAPAS, MEJORAS, JUNTA, HERR, PUEBLO, POB, CENTROS, REFUGIO, REPARAR, SUBE, TRUEQUE, COBIJO, BARRICADA, MAR, OCUPA, ESCONDE } from '../nucleo/datos.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * Lo que la pantalla dice de cada cosa. Los números salen siempre de nucleo/datos.js (y él, de las tablas): acá sólo van nombres, dibujo, tecla y consejos.
 * Nada de esto importa el DOM: razones.js y las pruebas de node lo usan igual.
 */
export const LUGARES = 10;                           // retratos por tira
export const num = (n) => Math.round(n).toLocaleString('es-AR');
export const RECURSO = { c: 'comida', h: 'chatarra', l: 'litio' };
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** «comida, chatarra y litio» */
export const lista = (v) => (v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v.at(-1));
export const plu = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
/** Los números chicos, en palabras: «dos Centros». */
export const letras = (n) => ['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'][n] ?? String(n);
/** Hasta cuánta gente se llega con todos los Centros en pie. El techo de cada momento está en `P.eco[b].techo`, y es menor mientras falte uno. */
export const TECHO = POB + CENTROS.techo * (CENTROS.tope - 1);
const baja = (s) => s[0].toLowerCase() + s.slice(1);
export const pc = (f) => Math.round(f * 100) + '\u00a0%';   // el signo no queda solo en el otro renglón

/**
 * pl plural, el rótulo de su tarjeta · varias: el plural para contar, si no es ese («2 artillerías») · f femenino · foto: lugar en la tira de retratos (si no está, se dibuja con iconos.js) · t: tecla del botón
 * gana y pierde: contra quién · hace: qué es, en una línea que entra en el botón · mas: el resto, para el cartel de ayuda
 * Las teclas no pisan ninguna de las de siempre (A M S G X Q P O C B Z H) ni otra del mismo grupo de botones.
 */
const MURO = Math.max(...Object.values(EDI).filter((e) => e.def && e.et < 9).map((e) => e.ran), EDI.centro.ran);   // lo más lejos que llega algo que no se mueve
/** Lo que `k` le saca por segundo a `a`, con las tablas de hoy: de acá sale contra qué sirve cada uno, así un cambio de números no deja a un texto mintiendo. */
export const pega = (k, a) => { const t = TIPOS.indexOf(k); return N.arma[t] ? (N.dmg[t] / N.cd[t]) * N.contra[t][TIPOS.indexOf(a)] : 0; };
const RINDE = (k, a) => pega(k, a) / N.pob[TIPOS.indexOf(k)];
export const FLOJO = (k, a) => RINDE(k, a) < Math.max(RINDE('at', a), RINDE('tan', a)) * .35;   // por lugar que ocupa, que es lo que limita cuántos se mandan: el flojo casi no le hace nada
/** Una unidad que es de una sola facción (la única de cada una, y el Carguero): fuera de su ley no la nombra nadie, y no hay una común con la que compararla. */
export const esSuya = (k) => UNI[k]?.et === 9 && !UNI[k].mar;
const CLARA = `La ${UNI.art.n} le pega ${pc(OCUPA.art - 1)} más.`;
const D = {
  fus: { pl: 'Fusileros', foto: 0, t: 'F', gana: 'antitanque, explorador y antiaéreo', pierde: 'tanque y artillería', hace: 'Barato, tira a todo', mas: `Barre a los antitanques. Contra blindaje${FLOJO('fus', 'pueblo') ? ' y contra edificios' : ''} casi no hace nada. A cubierto aguanta más: ${pc(COBIJO.natural)} menos entre árboles, piedras o muros, y ${pc(COBIJO.barricada)} atrás de una barricada.` },
  at: { pl: 'Antitanques', foto: 1, t: 'T', gana: 'tanque y explorador', pierde: 'fusilero y artillería', hace: 'Rompe tanques', mas: `A la infantería le hace poco, y a las naves no les tira: para eso, elegilo y volvelo ${UNI.aer.n}. Un par solo no alcanza contra un tanque: juntá cuatro.` },
  exp: { pl: 'Exploradores', foto: 3, t: 'E', gana: 'obreros sin custodia', pierde: 'casi toda la tropa', hace: 'Rápido, caza obreros', mas: 'Llega primero a los pueblos y a los obreros del otro.' },
  tan: { pl: 'Tanques', foto: 2, t: 'T', gana: 'fusilero, explorador y artillería', pierde: 'antitanque y nave', hace: 'Caro, y se nota', mas: 'Aguanta y pega fuerte. Conviene que no vaya solo.' },
  art: { pl: 'Artillería', varias: 'artillerías', f: 1, foto: 6, t: 'R', gana: 'infantería, explorador y edificios', pierde: 'tanque y nave', hace: 'Voltea edificios', mas: `Tira a ${UNI.art.ran} m${UNI.art.ran > MURO ? ', más lejos que cualquier defensa' : ''}, pero no a menos de ${UNI.art.min}.` },
  nav: { pl: 'Naves', f: 1, foto: 4, t: 'N', gana: 'tanque, artillería y explorador', pierde: 'antiaéreo y torre antiaérea', hace: 'Vuela por encima', mas: '' },
  obr: { pl: 'Obreros', t: 'R', hace: 'Junta y levanta', mas: `También repara, a los ${REPARAR.calma} s de que dejen de pegarle al edificio; al ${EDI.centro.n}, a los ${REPARAR.centro.calma} y más despacio. No pelea. Sale y va derecho a donde marca el punto de reunión.` },
  bes: { pl: 'Bestias', f: 1, foto: 8, t: 'E', gana: 'tanques y edificios', pierde: 'muchos antitanques y naves juntos', hace: 'Una sola a la vez', mas: 'La que voltea bases.' },
  centro: { pl: 'Centros', t: 'T', hace: 'Otra vida, más obreros', mas: `Da ${EDI.centro.pob} de lugar, saca otra fila de obreros y se defiende. Con ${letras(CENTROS.tope)}, que es el máximo, el tope de gente sube a ${TECHO}. Perdés cuando te quedás sin ninguno.` },
  vivienda: { pl: 'Viviendas', f: 1, t: 'V', hace: `${EDI.vivienda.pob} lugares más`, mas: 'Sin lugar no sale nadie.' },
  huerta: { pl: 'Huertas', f: 1, t: 'U', hace: `Resembrar cuesta ${JUNTA.resiembra}`, mas: `Entran ${JUNTA.huerta} obreros y da ${JUNTA.siembra} de comida. Cuando se acaba se siembra sola otra vez, por ${JUNTA.resiembra} de chatarra; si no hay, rinde apenas el ${pc(JUNTA.rastrojo)}. Va a menos de ${JUNTA.baja} m de tu ${EDI.centro.n} o de un ${EDI.deposito.n}, que es donde descargan.` },
  deposito: { pl: 'Depósitos', t: 'D', hace: 'Ahí descargan', mas: `Ponelo pegado a un campo: hasta ${JUNTA.baja} m sirve, y cuanto más cerca, menos caminan. De otro Depósito, a ${JUNTA.aparte} m o más. Tira a lo que se acerque, esconde ${REFUGIO.depo} obreros y hace las Herramientas.` },
  cuartel: { pl: 'Cuarteles', t: 'E', hace: 'Tropa de a pie', mas: '' },
  fabrica: { pl: 'Fábricas', f: 1, t: 'F', hace: 'Tanques', mas: '' },
  arsenal: { pl: 'Arsenales', t: 'R', hace: 'Mejora la tropa', mas: '' },
  pista: { pl: 'Pistas', f: 1, t: 'I', hace: 'Naves', mas: '' },
  nido: { pl: 'Nidos', t: 'N', hace: 'Frena infantería', mas: `Tira a ${EDI.nido.ran} m, también a las naves. Contra tanques no alcanza.` },
  canon: { pl: 'Cañones', t: 'K', hace: 'Frena tanques', mas: `Tira a ${EDI.canon.ran} m${EDI.canon.arco ? ', pero para un solo lado: se elige arrastrando al ponerlo, y después se gira' : ''}. A las naves no les pega.` },
  aer: { pl: 'Antiaéreos', foto: 1, t: 'Y', gana: 'nave', pierde: 'todo lo que anda por tierra', hace: 'Voltea naves', mas: `Era un Antitanque: tira a ${UNI.aer.ran} m, casi sólo para arriba, y no vuelve atrás.` },
  anti: { pl: 'Torres antiaéreas', f: 1, t: 'L', hace: 'Sólo tira al aire', mas: `Tira a ${EDI.anti.ran} m, sólo a las naves. Lo que viene por tierra no lo ve.` },
  barricada: { pl: 'Barricadas', f: 1, t: 'J', hace: 'Cubre a la de a pie', mas: `Se marca arrastrando una línea: ${EDI.barricada.$.h} de chatarra cada tramo de ${BARRICADA.largo} m, hasta ${BARRICADA.tope}. A tu gente a pie pegada atrás le entra ${pc(COBIJO.barricada)} menos de lo que viene de frente. Lo que explota pasa igual, y un tanque la aplasta.` },
  pueblo: { pl: 'Pueblos', hace: '', mas: '' },
  // los lugares del mapa: no se levantan, se ocupan. `adentro`: qué hacen los que están ahí
  casona: { pl: 'Casas', f: 1, hace: 'Tiran desde las ventanas', mas: `Cada uno tira con lo suyo y no le pega nadie hasta que la rompen. ${CLARA}` },
  bunker: { pl: 'Búnkeres', hace: 'Una ametralladora y paredes gruesas', mas: `Alcanza con ${EDI.bunker.desde} adentro; con ${EDI.bunker.entran} tira el doble, y el segundo suma lo suyo. Barre a los de a pie, para un solo lado. ${CLARA}` },
  trinchera: { pl: 'Trincheras', f: 1, hace: `Le entra ${pc(OCUPA.cubre)} menos a cada uno`, mas: 'Cubre de cualquier lado y no se rompe. El que está ahí pelea igual que afuera.' },
  caida: { pl: 'Naves caídas', f: 1, hace: 'Todavía le anda el lanzacohetes', mas: `Rompe tanques y Naves, para un solo lado. Alcanza con ${EDI.caida.desde} adentro; con ${EDI.caida.entran} tira el doble, y el segundo suma lo suyo. ${CLARA}` },
  fortin: { pl: 'Fortalezas', f: 1, hace: `Un cañón que tira a ${EDI.fortin.ran} m`, mas: `Lo sirven ${EDI.fortin.desde}. Con más adentro tira más seguido, y los otros tiran con lo suyo desde la muralla. El cañón no llega a menos de ${EDI.fortin.min} m. ${CLARA}` },
  // los de una sola facción: sin tecla ni foto, y en el juego de siempre no los nombra nadie. El nombre de cada una sale de su `propio.cosas`
  // las que son unidades, hasta que tengan su retrato (`propio.unidades`) o su `dibujo`, van con el del Explorador o el del Fusilero de su facción
  age: { pl: 'Hard Assets', hace: '', mas: '' }, car: { pl: 'Cargueros', foto: 3, hace: '', mas: '' }, cpi: { pl: 'Carpinchos', foto: 3, hace: '', mas: '' }, vig: { pl: 'Vigías', f: 1, foto: 3, hace: '', mas: '' }, ash: { pl: 'Ashigaru', foto: 3, hace: '', mas: '' }, tes: { pl: 'Testudos', foto: 3, hace: '', mas: '' }, tej: { pl: 'Tejones', foto: 3, hace: '', mas: '' },
  con: { pl: 'Hijos del Cóndor', foto: 0, hace: '', mas: '' }, jia: { pl: 'Jiaolong', foto: 3, hace: '', mas: '' }, kib: { pl: 'Kibokos', foto: 3, hace: '', mas: '' }, ctn: { pl: 'Contenedores', foto: 3, hace: '', mas: '' },
  bar: { pl: 'Barcazas', f: 1, hace: '', mas: '' }, arp: { pl: 'Arponeras', f: 1, hace: '', mas: '' }, monte: { pl: 'Montes', hace: '', mas: '' }, cuba: { pl: 'Cubas', f: 1, hace: '', mas: '' },
  campamento: { pl: 'Campamentos', hace: '', mas: '' }, colonia: { pl: 'Colonias', f: 1, hace: '', mas: '' }, templo: { pl: 'Templos', hace: '', mas: '' }, andamio: { pl: 'Andamios', hace: '', mas: '' }, aldea: { pl: 'Aldeas', f: 1, hace: '', mas: '' },
  // los edificios únicos y lo que sacan (CONTRATO.md, parte 22). Acá, lo justo para que la pantalla ande: cómo lo dice cada facción va en su `propio.cosas`. Los diez van con la misma letra, que nunca hay dos juntos
  // `boton`: cómo lo dice el botón, que con «Mayús+E» arriba entra un renglón solo
  hangar: { pl: 'Hangares', boton: { n: 'Hangar' }, t: 'Mayús+E', hace: 'Saca drones, gratis', mas: '' }, guarida: { pl: 'Nidos escondidos', boton: { n: 'Escondido' }, t: 'Mayús+E', hace: 'No se ve hasta que tira', mas: '' }, academia: { pl: 'Academias', f: 1, boton: { n: 'Academia' }, t: 'Mayús+E', hace: 'Un pelotón que no tiene nadie', mas: '' }, mercado: { pl: 'Mercados', boton: { n: 'Mercado' }, t: 'Mayús+E', hace: 'Mejoras únicas, caras', mas: '' },
  muralla: { pl: 'Murallas', f: 1, boton: { n: 'Muralla' }, t: 'Mayús+E', hace: 'Abre los tramos y las torres', mas: '' }, tramo: { pl: 'Tramos', boton: { n: 'Tramo' }, t: 'Mayús+R', hace: 'Cierra el paso', mas: '' }, torreon: { pl: 'Torres de la muralla', f: 1, boton: { n: 'Torre' }, t: 'Mayús+T', hace: 'Va pegada a un tramo', mas: '' }, parapeto: { pl: 'Viviendas parapetadas', f: 1, boton: { n: 'Parapetar' }, t: 'E', hace: 'Entra uno y tira', mas: '' },
  escuela: { pl: 'Escuelas', f: 1, boton: { n: 'Escuela' }, t: 'Mayús+E', hace: 'Tres que van por agua y tierra', mas: '' }, horno: { pl: 'Hornos', t: 'Mayús+E', hace: 'Una pieza gigante', mas: '' }, foso: { pl: 'Trincheras', boton: { n: 'Trinchera' }, t: 'Mayús+E', hace: 'Cubre a los que están en ella', mas: '' }, casamata: { pl: 'Búnkeres', hace: 'Entra uno y tira', mas: '' }, erizo: { pl: 'Obstáculos', hace: 'Frena a las máquinas', mas: '' },
  clonera: { pl: 'Cubas de clones', f: 1, boton: { n: 'Clones' }, t: 'Mayús+E', hace: 'Cada soldado sale con otro, gratis', mas: '' },
  dro: { pl: 'Drones', foto: 4, hace: '', mas: '', gana: 'tropa a pie suelta y obreros', pierde: 'antiaéreo, fusilero y nave' }, gvf: { pl: 'Fusileros de la Guardia', boton: { n: 'Guardia Verde' }, foto: 0, hace: 'Cinco que van juntos', mas: '' }, gva: { pl: 'Antitanques de la Guardia', foto: 1, hace: '', mas: '' }, gvm: { pl: 'Mechas', foto: 3, hace: '', mas: '' }, maf: { pl: 'Marines', boton: { n: 'Pelotón' }, foto: 0, hace: 'Dos fusiles y un antitanque', mas: '' }, maa: { pl: 'Marines antitanque', foto: 1, hace: '', mas: '' },
  gig: { pl: 'Piezas gigantes', f: 1, foto: 6, t: 'E', hace: 'Un tiro que borra todo', mas: '', gana: 'edificios y tropa quieta', pierde: 'nave, tanque y todo lo que llegue cerca' }, atl: { pl: 'Artilleros', foto: 3, t: 'F', hace: 'Mecha con un cañón', mas: '', gana: 'infantería y edificios', pierde: 'antitanque y nave' }, sic: { pl: 'Sicarios', foto: 0, t: 'F', hace: 'No se lo ve, y mata de un tiro', mas: '', gana: 'tropa a pie, de a uno', pierde: 'explorador y nave, que lo ven' },
  // los del mar (plan/AGUA.md): sólo se ven en un mapa con agua. Sin foto: van con el dibujo de iconos.js. Las letras solas ya están todas repartidas: el Astillero va con Mayús+F, que tampoco usa ningún verbo de facción
  pesq: { pl: 'Pesqueros', t: 'R', hace: 'Junta en el mar', mas: `Va y viene solo entre un campo de mar y tu ${EDI.astillero.n} o tu faro, el que le quede más cerca. Trae ${MAR.carga} por viaje. No ocupa lugar, pero son ${letras(UNI.pesq.tope)} como mucho. No pelea: si le tiran se guarda en el ${EDI.astillero.n}, que además lo arregla.` },
  astillero: { pl: 'Astilleros', t: 'Mayús+F', gana: 'tropa a flote y barcos', pierde: 'lo que le tire desde tierra', hace: 'Para pescar y cruzar', mas: `Va en la orilla, pegado al agua. Con el primero, toda tu tropa cruza el agua sola: a flote va despacio, no tira y recibe ${MAR.mitad === .5 ? 'la mitad' : `el ${pc(MAR.mitad)}`} del daño. Saca pesqueros, recibe lo que pescan y arregla al barco que se queda quieto a menos de ${MAR.cerca} m. Al submarino lo ve a ${ESCONDE.sub.ven.astillero} m.` },
  esc: { pl: 'Escoltas', f: 1, t: 'E', gana: 'submarino, nave y tropa a flote', pierde: 'crucero, y tanques en la playa', hace: 'Rápida, cuida el mar', mas: `Es el único barco que le tira a lo que vuela, y el que ve al submarino, a ${ESCONDE.sub.ven.esc} m. Alcanza a los que cruzan antes de que lleguen.` },
  sub: { pl: 'Submarinos', t: 'T', gana: 'crucero, astillero y pesquero', pierde: 'escolta y nave', hace: 'Escondido, no lo ven', mas: `El otro no lo ve ni le puede tirar, salvo a menos de ${ESCONDE.sub.ven.esc} m de una escolta, una nave o un astillero, o de ${ESCONDE.sub.todos} m de cualquiera. Cada torpedo tiene ${pc(ESCONDE.sub.tira)} de dejarlo a la vista ${ESCONDE.sub.queda} s. A tierra sólo le tira al ${EDI.astillero.n}.` },
  cru: { pl: 'Cruceros', t: 'F', gana: 'escolta, y lo que esté cerca de la costa', pierde: 'submarino y nave', hace: 'Castiga la costa de lejos', mas: `Tira a ${UNI.cru.ran} m${UNI.cru.ran > MURO ? ', más lejos que cualquier defensa' : ''}, pero no a menos de ${UNI.cru.min}. Es lento y a lo que vuela no le tira: que vaya con una escolta.` },
};
D.nav.mas = `Le tiran sólo ${lista([...Object.keys(UNI).filter((k) => UNI[k].aire && !esSuya(k)), ...Object.keys(EDI).filter((k) => D[k] && EDI[k].aire)].map((k) => D[k].pl.toLowerCase()))}.`;
/** Por índice de tipo: { clave, n, pl, f, foto, tecla, hace, mas, ...números de las tablas } */
export const FICHA = TIPOS.map((k, t) => { const { t: tecla, ...d } = D[k]; return { clave: k, ...COSA[k], ...d, tecla, edif: N.edif[t] === 1, dmg: Math.round(N.dmg[t]) }; });
/** Lo mismo, por clave, más las etapas y las mejoras. */
export const POR = Object.fromEntries(FICHA.map((f) => [f.clave, f]));
export const tipoDe = (k) => TIPOS.indexOf(k);
/** «un Cuartel», «una Vivienda» */
export const un = (k) => `${POR[k].f ? 'una' : 'un'} ${POR[k].n}`;
/** Cómo se llaman `n` de una unidad, contadas y en medio de una frase: «fusilero», «artillerías». */
export const contadas = (k, n) => (n === 1 ? POR[k].n : POR[k].varias ?? POR[k].pl).toLowerCase();

/** Lo que sale de cada edificio, en el orden en que van los botones. */
export const SACA = Object.fromEntries(Object.keys(EDI).map((k) => [k, [...Object.keys(UNI).filter((u) => UNI[u].de === k), ...(k === 'centro' ? ['etapa'] : []), ...Object.keys(MEJORAS).filter((m) => MEJORAS[m].de === k)]]));
/** Los edificios que levantan los obreros: arriba lo del principio, abajo lo que se abre después. */
export const OBRAS = ['vivienda', 'huerta', 'deposito', 'cuartel', 'nido', 'barricada', 'fabrica', 'arsenal', 'canon', 'anti', 'centro', 'pista'];
/** Con qué se cubre, dicho: «entre los árboles». */
/** «60 de chatarra» · «20 de comida y 30 de chatarra» */
export const recursos = ($, fac) => lista(['c', 'h', 'l'].filter((k) => $[k] > 0).map((k) => `${num($[k])} de ${RECURSO[k]}`));
export const TAPA = { monte: 'entre los árboles', piedras: 'entre las piedras', casas: 'contra las casas', muro: 'atrás del muro', barricada: 'atrás de la barricada', trinchera: 'en la trinchera' };
/** Lo mismo donde hay agua (`mapa.agua`): se suma lo del mar. En un mapa seco no se nombra. Los barcos son los `UNI` con `mar`. */
export const OBRAS_MAR = [...OBRAS, ...Object.keys(EDI).filter((k) => EDI[k].mar)];
export const esBarco = (k) => !!UNI[k]?.mar;
const TECLA = { etapa: 'E', herr: 'E', armas: 'R', serie: 'I' };
export const teclaDe = (k) => TECLA[k] ?? POR[k]?.tecla;
export const esMejora = (k) => k in MEJORAS;

/** Todo lo que se abre al llegar a una etapa: edificios, unidades y niveles de mejora. `agua`: en un campo con mar, también lo de ahí. */
export function abre(et, agua = false) {
  const v = [...OBRAS.filter((k) => EDI[k].et === et).map((k) => EDI[k].n), ...Object.keys(UNI).filter((k) => UNI[k].et === et).map((k) => UNI[k].n), ...(agua ? [EDI, UNI].flatMap((D) => Object.values(D).filter((d) => d.mar === et).map((d) => d.n)) : [])];
  for (const k in MEJORAS) MEJORAS[k].et.forEach((e, i) => { if (e === et) v.push(MEJORAS[k].n + (MEJORAS[k].et.length > 1 ? ' ' + (i + 1) : '')); }); return v;
}
/** Lo que suma a la tropa llegar a esa etapa, contra la primera: 0 si nada. */
export const fuerzaDe = (et) => SUBE.etapa[et - 1] ?? 0;
/** Lo mismo en un renglón de botón: lo que hace querer la etapa (cuánto más fuerte queda la tropa, el primer edificio, la primera unidad), y cuántas cosas más. */
function abreCorto(et, v) {
  const f = fuerzaDe(et), dos = [EDI, UNI].map((D) => v.find((n) => Object.keys(D).some((k) => D[k].n === n))).filter(Boolean), L = [...dos, ...v.filter((n) => !dos.includes(n))].slice(0, f ? 1 : 2), mas = v.length - L.length;
  if (f && !dos.length && v.length > 1) return `Tropa +${pc(f)} y ${v.length} mejoras`; return !v.length ? '' : (f ? `Tropa +${pc(f)}. ` : '') + (mas ? `${L.join(', ')} y ${mas} más` : lista(L));
}
/** Lo que trae por minuto un obrero que descarga ahí nomás. */
const TRAE = (60 * JUNTA.carga) / (JUNTA.carga / JUNTA.ritmo + 1 + 4 / UNI.obr.v);
/** Con cuántos obreros conviene la Herramienta que sigue a tener `n`: cuando lo que cuesta vuelve en unos tres minutos la primera, y en un poco más las otras; de a cinco, que es una cuenta gruesa. Antes, esa plata rinde más en obreros. La computadora las hace con los mismos. */
export const conHerr = (n) => { const $ = MEJORAS.herr.$[Math.min(n, MEJORAS.herr.$.length - 1)]; return Math.round((($.c ?? 0) + ($.h ?? 0) + ($.l ?? 0)) / (TRAE * HERR * (3 + 1.2 * n)) / 5) * 5; };
/** Lo que esa facción encarga y no es de todas, o lo que le cambia de nombre: sale de su `propio.cosas`. `fac` se pasa sólo si se juega con las reglas de cada una. */
export const cosaDe = (fac, k) => FACCIONES[fac]?.propio?.cosas?.[k];
/** La ficha de un tipo como la dice esa facción: nombre, plural, para qué es, a quién le gana y a qué le teme, si los cambia ahí. Sin `fac`, la de siempre. */
export function fichaDe(fac, t) { const f = FICHA[t], c = cosaDe(fac, f?.clave); return c ? { ...f, n: c.n ?? f.n, pl: c.pl ?? f.pl, varias: c.pl ? undefined : f.varias, f: c.f ?? f.f, boton: c.boton ?? f.boton, hace: c.dice ?? f.hace, mas: c.mas ?? f.mas, gana: c.gana ?? f.gana, pierde: c.pierde ?? f.pierde } : f; }
/** Cómo se llama un botón para este bando ahora: las mejoras y las etapas, por el nivel que sigue. */
export function nombre(k, eco, fac) {
  const c = cosaDe(fac, k); if (c?.boton?.n ?? c?.n) return c.boton?.n ?? (c.n.length > 14 && POR[k]?.boton?.n ? POR[k].boton.n : c.n); if (k === 'etapa') return ETAPAS[Math.min(ETAPAS.length - 1, eco.et + 1)].n; const m = MEJORAS[k]; if (!m) return POR[k]?.boton?.n ?? POR[k]?.n ?? k;
  return m.et.length > 1 ? `${m.n} ${Math.min(m.et.length, eco.mej[k] + 1)}` : m.n;
}
/** Lo que da, en una línea que entra en el botón, y lo que lo explica en el cartel. `abren`: lo que se abre con la etapa que sigue, si no es lo de todas (`abreEn`, en ley.js). */
export function da(k, eco, fac, abren = abre(eco.et + 1)) {
  const c = cosaDe(fac, k); if (c?.boton?.dice ?? c?.dice) return { hace: c.boton?.dice ?? c.dice, mas: c.boton?.mas ?? c.mas ?? '' };
  if (k === 'etapa') { const v = abren; return { hace: abreCorto(eco.et + 1, v), mas: v.length ? `${fuerzaDe(eco.et + 1) ? `Toda tu tropa pasa a pegar y aguantar ${pc(fuerzaDe(eco.et + 1))} más que al principio. ` : ''}Abre ${lista(v)}. El ${EDI.centro.n} pega más fuerte.${c?.mas ?? ` Mientras tanto, ese ${EDI.centro.n} no saca obreros.`}` : '' }; }
  if (k === 'herr') return { hace: `Todos juntan ${pc(HERR)} más`, mas: `Cada obrero junta más rápido y carga más por viaje, también los que salgan después. Conviene desde unos ${conHerr(eco.mej?.herr ?? 0)} obreros: con menos, esa plata rinde más en gente.` };
  if (k === 'armas') return { hace: `Pega y aguanta ${pc(SUBE.armas)} más`, mas: 'Para toda la tropa, también la que ya está en el campo.' };
  if (k === 'serie') return { hace: `Tanque ${pc(1 - SUBE.serie.precio)} más barato`, mas: `Y sale en ${Math.round(UNI.tan.t * SUBE.serie.t)} s en vez de ${UNI.tan.t}. Vale también para los que ya esperan en la cola: vuelve la diferencia.` };
  const f = POR[k] && fichaDe(fac, tipoDe(k)), s = SACA[k]?.filter((x) => UNI[x] && x !== 'obr') ?? []; let mas = f?.mas ?? ''; if (s.length && !fac && !mas) mas = `De acá sale: ${lista(s.map((x) => baja(UNI[x].n)))}.`; if (k === 'vivienda' && eco.techo) mas += ` Tu tope es ${eco.techo}${eco.techo < TECHO ? `; con ${letras(CENTROS.tope)} ${D.centro.pl}, ${TECHO}` : ''}.`; if (k === 'arsenal') mas = `Hace ${lista(SACA.arsenal.map((x) => MEJORAS[x].n))}.`; return { hace: f?.hace ?? '', mas };
}
/** Con qué se voltea eso que no se mueve: de lo que se puede tener en las dos primeras etapas, lo que le pega en serio. */
export const voltean = (a) => Object.keys(UNI).filter((k) => UNI[k].et <= 2 && pega(k, a) > 0 && !FLOJO(k, a)).sort((x, y) => pega(y, a) - pega(x, a));
/** Un pueblo ajeno: con qué se rinde, y los que no conviene mandar. */
export const RINDEN = voltean('pueblo'), FLOJOS = Object.keys(UNI).filter((k) => UNI[k].et <= 2 && pega(k, 'pueblo') > 0 && FLOJO(k, 'pueblo'));
export { COLA, ALCE, ETAPAS, MEJORAS, PUEBLO, TRUEQUE, POB, CENTROS, JUNTA, REFUGIO, UNI, EDI, UNIDADES, TIPOS, MAR };

/** Cómo se llama cada bando: `n` a secas, `el` con artículo, `apodo` de cada unidad y nombre de sus `edificios`. Sale de src/facciones. */
export const BANDO = FACCIONES;
/** Cómo le dice esa facción a una unidad o a un edificio, o '' si no tiene nombre suyo. Va siempre al lado del común, que es el que dice el botón: «Fábrica», y al lado, chico, el de ellos. */
export const propio = (fac, k) => BANDO[fac]?.apodo?.[k] ?? BANDO[fac]?.edificios?.[k] ?? '';
/** A pie, el apodo es el del arma que lleva: el que habla es el fusilero, no el fusil. */
const ARMA = new Set(['fus', 'at', 'aer']);
export const quienHabla = (fac, k) => (!ARMA.has(k) && propio(fac, k)) || POR[k].n;
/** «un fusilero con Fusil Espina», «una nave Harpía», «un explorador» */
export const conApodo = (fac, k) => { const a = propio(fac, k); return un(k).toLowerCase() + (a && (ARMA.has(k) ? ' con ' : ' ') + a); };

/** Los niveles de la computadora, por número. El 0 no existe. */
export const NIVELES = ['', 'Fácil', 'Normal', 'Difícil'];

/** Cuántas de cada tipo hay en un ejército de `n`: la pantalla de inicio lo anuncia y main.js lo planta. */
export const TAMANOS = [8, 16, 30, 60];                // por bando, en la pelea suelta. El tanque es caro: pocos, y cada uno pesa
export function reparto(n) {
  const at = Math.round(n * 0.23), exp = Math.round(n * 0.13), tan = Math.round(n * 0.13);
  return { fus: n - at - exp - tan, at, exp, tan };
}
