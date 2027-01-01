/**
 * La computadora de la partida: junta, construye, pasa de etapa y pelea por los pueblos. Manda sólo con `P.orden`, igual que una persona, y mira lo mismo que ella
 * (todavía no hay niebla). No hace trampa: ni plata, ni tiempos, ni nada que la persona no pueda hacer con el mouse.
 * Lo único que hace sin una orden es retirarse (`P.seRinde`, la misma salida que tiene la persona), y sólo si la partida ya es muy larga y está arrinconada: ver PERDIDA. Desde cuándo y cuánto aguanta cambia con cada general, así no se retira siempre a la misma hora.
 *
 * Es la del simulador puesta en el juego de verdad. Allá todo era un punto y acá hay cuerpos, paredes y calles; por eso lo que se agrega es:
 * - dónde va cada edificio (`calles`, `entra`, `enBase`): las calles, las puertas y las sendas de los obreros quedan libres, y siempre se puede dar la vuelta alrededor de cada uno;
 * - obras que nadie levanta, obreros que se quedan sin nada (`cuida`, `reparte`);
 * - cómo se entra a una base (`espera`, `sitia`, `sangre`): juntarse antes, artillería desde afuera del alcance, y no meter tanques abajo de un Centro si la cuenta no da;
 * - entrar por dos lados a la vez (`dosLados`, `cuidaPunta`), sólo si la ley del otro lo pide (`trato.puntas`): el grueso se parte en dos cerca del blanco, se esperan y llegan juntas; si algo se cruza en el medio, vuelven a ser una;
 * - cómo se mueve un grupo (`meta`, `lleva`): el general decide a dónde va cada uno, y acá se le da la orden sólo al que todavía no la tiene o se quedó parado lejos.
 *
 * Con las leyes de cada facción (`P.conLey`) es la misma, y no sabe ninguna sigla. Qué tiene, qué sale de dónde y cuánto vale se lo pregunta a su ley (`sale`, `cosa`, `pesa`); lo que cambia de cabeza lo ponen, de la suya, `ia.manera` (qué quiere, en cada etapa),
 * `ia.gesto` (su verbo, una vez por segundo), `ia.sirve` (qué pueblos le sirven), `ia.aparte` (quiénes no son tropa del general), `ia.ordena` (a quiénes no se les dice), `ia.base` (cuándo ya puede ir a la base) e `ia.lugares` (qué cuida afuera, además de sus pueblos);
 * Su unidad única la pide el general con un renglón, `ia.unica`, y la maneja `ia.maneja` si la trae (si no, va con la tropa como una más): `quiereUnica` y `mandale`.
 * y de la del otro, `flanco` (por dónde le duele) y `trato` (cómo conviene jugarle). Con la común, todas dicen que nada: ver CONTRATO.md, parte 8.
 *
 * En un mapa con agua tiene además `this.mar` (agua/flota.js): el Astillero, los pesqueros y cruzar. En uno seco es null, y nada de eso corre.
 * `islas` son los pueblos adonde hoy no llega a pie: se vacía cuando su bando aprende a cruzar. `allende` son los del otro lado del agua, se llegue o no: ahí el grueso no se para, ni va a socorrer.
 */
import { F, T, TIPOS, REC, UNI, EDI, ETAPAS, MEJORAS, DEFENSAS, LADO, CELDA, PUEBLO, CRECE, COBIJO, BARRICADA, GENERAL, REFUGIO, JUNTA, CENTROS, POB, DOMINIO, TRUEQUE, BARCO } from './datos.js';
import { Azar } from './azar.js';
import { guardias, alBorde, seDescarga } from './edificios.js';
import { provecho, calma, SUBIDO } from './obreros.js';
import { Partida } from './partida.js';
import { enTregua, entre } from './propio/reglas.js';
import { tapadoCerca } from './propio/piso.js';
import { puesto, planea, deFrente } from './cobijo.js';
import { Flota } from './agua/flota.js';
import { enArco } from './ocupa.js';
import * as Guarda from './guarnicion.js';
import * as Cabeza from './propio/cabeza.js';
import * as Cuentas from './cuentas.js';

/**
 * Los tres niveles. No cambian ni un número del juego: sólo cuánto atiende y qué tan bien piensa.
 * cada: segundos entre decisiones de la base · atento: [a, b] segundos entre decisiones del general · ojo: [a, b] por cuánto le erra al medir la fuerza del otro
 */
export const NIVELES = {
  1: { cada: 3, atento: [9, 14], ojo: [0.7, 1.5] },
  2: { cada: 2, atento: [6, 13], ojo: [0.7, 1.35] },
  3: { cada: 1, atento: [4, 8], ojo: [0.8, 1.2] },
};
/**
 * Maneras de jugar. m: parte del gasto que va a la guerra en cada etapa · obr: obreros que quiere en cada etapa · et: con cuántos obreros pasa a la 2, la 3 y la 4 · etT: desde cuándo
 * centro2: desde cuándo quiere otro Centro · caza: ganas de cazar obreros (0 a 1) · base0 y base1: entre qué horas se anima a ir a la base aunque no tenga la mayoría de los pueblos
 * hue0: desde cuándo las Huertas, si no es la hora de siempre · cuar0: desde cuándo el Cuartel · dep0: desde cuándo los Depósitos pegados a los campos de casa · exp0: desde cuándo sale a ponerlos afuera · herr0: desde cuándo las herramientas, y herr1: con esto, antes que lo demás · gusta: con qué tropa se encariña
 */
export const MANERA = {
  normal: { m: [0.48, 0.54, 0.66, 0.75], obr: [16, 27, 30, 35], et: [13, 23, 28], etT: [200, 525, 980], centro2: 540, cuarteles: 1, caza: 0.5 },
  apurar: { m: [0.6, 0.6, 0.64, 0.75], obr: [14, 24, 29, 33], et: [12, 21, 26], etT: [225, 580, 1030], centro2: 780, cuarteles: 1, caza: 0.8, base0: 150, base1: 390, cuar0: 0, exp0: 330, herr0: 330, pideBase: 1, gusta: { fus: 1.2, at: 0.8, exp: 1.5, tan: 1.1, art: 0.7, nav: 1.2 } },
  crecer: { m: [0.36, 0.42, 0.6, 0.75], obr: [18, 30, 35, 38], et: [14, 25, 30], etT: [215, 580, 1000], centro2: 480, cuarteles: 1, caza: 0.4, cuar0: 38 },
  tecno: { m: [0.42, 0.48, 0.62, 0.75], obr: [15, 25, 31, 35], et: [12, 21, 26], etT: [190, 500, 900], centro2: 600, cuarteles: 1, caza: 0.4 },
};
/** Con qué mezcla de tropa sueña en cada etapa; `gusta` la corre según el general y `contra` según el enemigo. */
const MEZCLA = [null, { fus: 3.8, at: 1.2, exp: 3 }, { fus: 3, at: 2.2, exp: 1.2, tan: 3.6 }, { fus: 3, at: 2.6, exp: 0.8, tan: 4.4, art: 1.1, nav: 0.8 }, { fus: 2.8, at: 2.3, exp: 0.6, tan: 5.4, art: 1.3, nav: 0.9 }];
/** Lo que quiere que entre de cada cosa, en cada etapa, cuando no le falta nada en especial. */
const REPARTO = [null, { c: 230, h: 170, l: 0 }, { c: 190, h: 210, l: 60 }, { c: 165, h: 265, l: 60 }, { c: 140, h: 270, l: 80 }];
/** Lo que se paga de la parte de la guerra; lo demás es crecer. */
const DE_GUERRA = new Set(['fus', 'at', 'exp', 'tan', 'art', 'nav', 'bes', 'cuartel', 'fabrica', 'arsenal', 'pista', 'nido', 'canon', 'armas', 'serie', 'aer', 'anti', 'barricada', 'esc', 'sub', 'cru']);
const SACAN = ['cuartel', 'fabrica', 'pista'], ARMADAS = Object.keys(UNI).filter((k) => UNI[k].arma && !UNI[k].mar);   // la flota va aparte (agua/flota.js): ni es tropa ni el Astillero es una armería
/** A cuál de las de siempre se parece una unidad nueva, por lo que tira: de ahí sale contra qué sirve. */
const COMO = (u) => (u.arma === 'bala' ? (u.bl === 'inf' ? 'fus' : 'exp') : u.arma === 'cohete' ? (u.bl === 'aire' ? 'nav' : 'at') : u.arma === 'explosivo' || u.arma === 'naval' ? 'art' : u.arma === 'antiaereo' ? 'at' : 'tan');
/** El que tira para arriba, de a pie: es el que se manda contra unas naves. */
const ARRIBA = (t) => F.inf[t] === 1 && F.contra[t][T.nav] > 0;
/**
 * Contra las naves y con la gente a cubierto, según el nivel. aer: Antiaéreos que quiere por cada nave que ve · ve: segundos que tarda en empezar a mejorarlos · torre: segundos viéndolas hasta poner una Torre antiaérea · dos: con cuántas naves, otra
 * abrigo: hasta a cuántos metros del lugar donde espera busca dónde cubrirse · vallas: barricadas que quiere en su acceso y en un pueblo · valla0: desde cuándo · cada: segundos entre una línea y la otra
 */
const CUBRE = [null, { aer: 1, ve: 60, torre: 200, dos: 99, abrigo: 14, vallas: [1, 0], valla0: 540, cada: 240 }, { aer: 1.3, ve: 22, torre: 90, dos: 5, abrigo: 30, vallas: [2, 2], valla0: 330, cada: 150 }, { aer: 1.7, ve: 8, torre: 50, dos: 4, abrigo: 40, vallas: [3, 3], valla0: 270, cada: 100 }];
const AHI = 60;                              // con leyes: a menos de esto de un pueblo, un lugar suyo vale como tener el pueblo
const ESTORBO = { lejos: 120, sobra: 0.6 };  // con leyes: a cuántos metros de lo que cobra el paso se decide romperlo, y con qué parte de la fuerza propia tiene que alcanzar
const TERCO = 60, ABURRE = 120;               // con leyes: cuántos segundos se queda al lado de un pueblo que no avanza, y cuántos deja pasar para volver a elegirlo
const SUELTA = (t) => F.floja[t] === 1;       // la que no sirve contra edificios
const RINDE_OBRERO = 0.5;                    // lo que junta un obrero por segundo, contando el viaje, para calcular cuánto falta
const PEGA = 0.55;                           // cuánto más por segundo tiene que entrar para que pague poner un Depósito pegado a un campo: así vuelve lo que costó en cuatro minutos y medio
const APURA = 1.1;                           // con esto o más por segundo se paga en menos de dos minutos: va antes que la Fábrica y que el tanque. En la lista de crecer quedaba siempre para después, y con el viaje largo se atrasaba todo
const PIEZA = TIPOS.map((k, t) => t === T.art || (F.min[t] > 0 && F.ran[t] > F.ran[T.art] && F.red[t] !== BARCO));   // las que sitian: la Artillería y, si hay, la que llega todavía más lejos. Una sola de ésas alcanza
const OBR = T.obr, ART = T.art, CENTRO = T.centro, PUE = T.pueblo, MONTE = T.monte, SANOS = 0.85;   // el monte que planta una facción no se arregla ni se sale a cuidar, y no es la casa: se vuelve a plantar
const MOLESTA = 220;                         // lo que vale, como mucho, uno solo que anda molestando: por eso no se para la base ni vuelve la tropa, que con mandar un explorador a dar vueltas alcanzaba para frenar todo
const CASA = 1.3;                            // cuánto más que en el simulador cuesta entrar a una base: acá los refuerzos salen a tres pasos de la pelea y los que atacan llegan en fila
const VIEJA = [1500, 1200];                  // desde qué segundo la partida ya es larga, y en cuántos más lo es del todo: de a poco se animan los dos, así ninguna queda en un ida y vuelta sin fin
const PERDIDA = 0.75;                         // con menos de esta parte de la tropa del otro, a lo sumo un pueblo y no más obreros que él, ya no hay cómo volver; y pasada la hora `porfia`, aunque tenga más obreros. En 114 partidas guardadas, esa cuenta (todavía sin mirar los obreros) se cumplía en 42 durante los minutos que aguanta la computadora, y sólo una de ésas se dio vuelta
/**
 * Entrar por dos lados. gente y vale: con menos que eso no se parte · desde: a cuántas veces la distancia de espera se parte; antes van juntos · solos: con enemigos a menos de estos metros no se parte · cerca: a cuántos metros del blanco tienen que poder pasar las dos
 * abre: lo que separa a los dos lugares, en veinticuatroavos de vuelta: de 105 a 150 grados, porque al salir de ahí ya se cerraron 15 o 20 · llego y radio: llegó la mitad que tiene esta parte de lo que vale a menos de esos metros de su lugar · tolera: segundos que le pueden faltar a la otra para entrar igual
 * tiro: a cuántos metros del blanco empiezan los tiros: la más ligera sale después, para que las dos lleguen a ésos a la vez · aguarda: cuánto espera la que llegó primero · tarda: cuánto, desde que se partieron
 * choca: con qué parte de lo que vale una mitad enfrente, a 62 m, la pelea ya empezó · viene: lo mismo, pero el doble, para la tropa que se acerca de afuera del blanco · pegadas: a menos de estos metros una de otra, en vez de caerle por el costado se juntan
 */
const DOS = { gente: 8, vale: 900, desde: 1.5, solos: 75, cerca: 60, abre: [7, 10], llego: 0.75, radio: 22, tolera: 3, tiro: 60, aguarda: 30, tarda: 80, choca: 0.2, viene: 95, pegadas: 60 };
const PUESTO = 75;                           // con leyes: cada cuánto repone al que dejó cuidando un pueblo
const FILA = 26;   // metros entre una fila y la otra cuando se marcha abierto
const RECULA = Object.freeze({ lejos: 100, vale: 12 });   // con leyes: a cuántos metros se va el que recula, y hasta cuántos segundos después todavía vuelve
const REFLEJO = [0, 3, 1.5, 0.75];           // con leyes: segundos que tarda cada nivel en sacar a los suyos de una marca de la que hay que salir (`trato.sale`)
const PRIMERO = Object.freeze({ busca: 48, seg: 4, cada: 1.5 });   // con leyes, `trato.primero`: a cuántos metros de ése se mira quién le puede tirar, cuántos segundos de tiros juntos se le mandan, y cada cuánto se vuelve a mirar
const TAPA = Object.freeze({ r: 3, dura: 40 });   // con leyes, `trato.manda` con un punto: a cuántos metros ya está encima, y cuántos segundos se queda si no le dicen hasta cuándo
const lejos = (a, b, c, d) => Math.sqrt(Cuentas.cuad(a - c) + Cuentas.cuad(b - d));

/** Cada partida la maneja otro general: el normal corrido un poco hacia alguna de las otras maneras, con sus gustos; la mitad de las veces hacia `tecno`, que es la más pareja contra gente que juega distinto. El difícil juega una manera entera, salvo `apurar`, que va por la mitad: entera se quedaba con el mapa a los 16:00 y a uno que juega bien le ganaba 87 de 90. El fácil, a media máquina. */
function caracter(z, nivel, manera) {
  const V = GENERAL.varia, r = (a, b) => { const m = (a + b) / 2, d = ((b - a) / 2) * V; return m - d + 2 * d * z.num(); }, C = NIVELES[nivel], N = MANERA.normal, otras = Object.keys(MANERA), cual = MANERA[manera] ? manera : nivel === 3 ? otras[z.entero(4)] : ['tecno', 'tecno', 'apurar', 'crecer'][z.entero(4)], O = MANERA[cual], f = MANERA[manera] ? 1 : nivel === 3 ? (cual === 'apurar' ? 0.5 : 1) : r(0, 0.5), mez = (a, b) => a + (b - a) * f;
  const g = {
    m: N.m.map((a, j) => mez(a, O.m[j])), obr: N.obr.map((a, j) => Math.round(mez(a, O.obr[j]))), et: N.et.map((a, j) => Math.round(mez(a, O.et[j]))), etT: N.etT.map((a, j) => mez(a, O.etT[j]) * r(0.95, 1.1)), centro2: mez(N.centro2, O.centro2), cuarteles: N.cuarteles, caza: r(0.2, 0.8),
    gusta: { fus: r(0.7, 1.3), at: r(0.7, 1.3), exp: r(0.5, 1.5), tan: r(0.75, 1.25), art: r(0.5, 1.5), nav: r(0.3, 1.6) }, lee: r(0.6, 1.2), pide: r(1, 1.35), pideBase: r(1.1, 1.5), atento: r(...C.atento), ojo: r(...C.ojo), paciencia: r(60, 130), npar: 1 + z.entero(2), previsor: r(0.3, 0.7), sale: r(60, 140), nervio: r(60, 150),
    herr0: r(440, 640), tPon: r(1140, 1440), cadaDef: r(260, 420), defPueblo: 1 + z.entero(2), defCasa: z.entero(2), salva: r(0.25, 0.45), apuro: r(1140, 1500), flaco: 0.7, vuelve: 0.2, corre: 0.75, firme: 0.75, miedo: 1.1,
    // toma: a cuántos pueblos vacíos manda uno solo apenas se abren · lejos: desde qué parte del camino hacia el otro manda dos en vez de uno · corta: cada cuánto sale a molestar lo suelto del otro · harta y aguante: desde cuándo se retira si está perdida, y tras cuántos segundos; porfia: cuánto más sigue si tiene más obreros que el otro (la persona suele tener menos, y con sólo eso no se retiraba nunca) · otro: obreros de más con el segundo Centro, en cada etapa
    // sólo el Fácil: tropa y pueblos: hasta cuánto se permite en cada etapa · visita: cada cuánto sale con dos o tres, tenga la tropa que tenga, y visita0: desde cuándo · cansa: desde cuándo repone cada vez menos · cierra: desde cuándo va por los cinco pueblos
    // junta1: con qué parte de la comida para Villa deja de sacar obreros · urge1 y urge2: segundos después de `etT` en que la etapa pasa al frente de la lista (a Villa y a las otras) · armas0: con cuánta tropa se paga cada Armamento · herrW: con cuántos obreros, cada Herramienta
    // corre y firme: con menos de esta parte de lo que tiene enfrente se va de una pelea a campo abierto, y del asalto a una base (irse ahí a media pared es regalar lo que costó llegar)
    // flaco: con menos de esta parte de la tropa del otro se junta en casa, y sale de nuevo cuando pasa de eso más `vuelve`
    // aire: 1, contesta a las naves · quinto: con cuánta ventaja va por el pueblo que le falta para tenerlos todos (0: no mira eso) · espera: en cada etapa, por algo que se junta en menos de estos segundos se guarda; por lo que tarda más, se gasta en otra cosa mientras. Desde Ciudad entra tanto que guardar mucho rato es no tener tropa
    toma: 2, lejos: 0.42, corta: r(70, 130), harta: r(1500, 1800), aguante: r(150, 300), porfia: 600, otro: [0, 0, 4, 10], junta1: 0.3, urge1: r(0, 30), urge2: 100, armas0: [2600, 3800, 5200], herrW: [20, 25, 30], aire: 1, quinto: 0, espera: [100, 100, 45, 45],
  };
  if (f === 1) Object.assign(g, O, { etT: g.etT }); g.manera = cual;
  if (nivel === 2) { g.m = g.m.map((v, j) => v + [0, 0.03, 0.15, 0.07][j]); g.armas0 = [2000, 3800, 5200]; g.corre = 0.92; g.toma = 1 + z.entero(2); }   // en Villa crece y desde Ciudad se arma: al revés llegaba a los 20:00 con la plata de Meganación juntada y sin tropa. Y se va de una pelea un poco antes que el Fácil: con la cosecha lenta cada unidad perdida se nota (con 0,75 tenía dos menos a los 15:00 y a los 20:00, y ganaba lo mismo)
  if (nivel === 1) { g.obr = [10, 11, 12, 13]; g.et = [9, 10, 12]; g.pideBase = 2.4; g.etT = g.etT.map((v) => v * 1.7); g.centro2 = 1e9; g.caza = 0; g.npar = 0; g.lee = 0; g.sale = r(110, 170); g.salva = 0; g.defCasa = 0; g.tPon = 900; g.herr0 = 420; g.tropa = [3, 4, 5, 6]; g.pueblos = [2, 3, 3, 4]; g.parte = 0.75; g.toma = 0; g.corta = 1e9; g.otro = [0, 0, 0, 0]; g.aire = 0; g.visita = r(150, 210); g.visita0 = r(360, 450); g.cansa = r(1560, 1800); g.cierra = 2700; delete g.base0; }   // nunca se queda con todo el mapa, y manda una parte de lo poco que tiene. Con cuatro obreros y dos de tropa más, el que recién aprende y pone un solo Depósito le ganaba apenas 37 de cada 100
  if (nivel === 3) { g.caza = 0; g.npar = 0; g.lee = 1.2; g.toma = 4; g.corta = r(30, 60); g.otro = [0, 3, 5, 8]; g.armas0 = [1700, 3000, 4200]; g.herrW = [19, 25, 30]; g.herr0 = 440; g.urge2 = 20; g.quinto = 0.95; g.previsor = 0.6; g.salva = 0.5; g.corre = g.firme = 0.9; g.pide = 1.35; g.pideBase = 1.6; }
  return g;
}

/** Cómo conviene jugarle a uno que juega como siempre. */
const NADIE_MAS = Object.freeze({ puntas: 1, abierto: false, congente: 0, esperaHasta: 0, noEntrar: Object.freeze([]), recula: null, estorba: Object.freeze([]), sale: Object.freeze([]), deja: 0, manda: Object.freeze([]), primero: Object.freeze([]) });
/** Un grupo con una misión. `st`: 'aguanta' en un lugar, 'va' por algo (`T`) o 'huye'. */
const grupo = (n) => ({ n, st: 'aguanta', x: 0, z: 0, T: null, ids: [], cx: 0, cz: 0, v0: 0, t0: 0, dentro: false, cerca: false });

export class Estratega {
  constructor(P, bando, { nivel = 2, manera, gesto = 1, unica = 1 } = {}) {
    this.P = P; this.bando = bando; this.nivel = NIVELES[nivel] ? nivel : 2; this.c = NIVELES[this.nivel]; this.z = new Azar((P.azar.num() * 4294967296) | 0);   // con azar propio: así lo que decide uno no le cambia los sorteos al otro
    this.m = caracter(this.z, this.nivel, manera); this.manera = this.m.manera; this.cada = Math.round(this.c.cada * 20); this.prox = P.n + 4 + this.z.entero(16); this.proxG = this.prox + 7; this.listo = false;
    this.W = []; this.ej = []; this.n = {}; this.hay = {}; this.E = {}; this.obras = []; this.de = new Map(); this.quiere = {}; this.pide = { c: 0, h: 0, l: 0 }; this.falta = 'c'; this.dem = { c: 0, h: 0, l: 0 }; this.gM = this.gE = 0;
    this.main = grupo('grueso'); this.sqs = [this.main]; this.alarma = null; this.sale1 = false; this.flaco = false; this.tGen = this.tRef = this.tEsp = this.tNo = this.tCaza = this.tRep = this.tCorta = this.tVis = 0; this.tPon = null; this.perdida = 0; this.sinLugar = {}; this.solas = new Map(); this.firma = '';
    this.punta = null; this.hizo = { asaltos: 0, parte: 0, dos: 0, choque: 0, junta: 0, suelta: 0, rodea: 0, rompe: 0 };   // la segunda mitad del grueso, cuando entra por dos lados; y la cuenta de cómo le fue, para medir. `rodea` y `rompe`: lo que hizo con lo que estorba en el camino
    this.gesto = gesto; this.unica = unica; this.mias = []; this.dicho = new Map(); this.vistos = new Map();   // con leyes: si quiere la unidad única de su facción (0, como si no la tuviera), las que maneja su ley, lo último que se le dijo a cada una, y desde cuándo ve a cada uno de `trato.primero`
    this.sabe = new Map();                     // con leyes: los nidos escondidos del otro que ya vio (propio/cabeza.js)
    this.otros = []; this.suyo = {}; this.mezcla = this.reparto = null; this.deEt = 0; this.tr = NADIE_MAS; this.tercos = {}; this.puestos = {}; this.tAire = this.tValla = 0; this.abrigos = new Map(); this.guarda = new Map(); this.evita = new Map(); this.giros = new Map();   // las tres últimas, de guarnicion.js: quién ocupa qué lugar, cuáles dejó por un rato, y los Cañones que gira. Lo demás, con leyes. `suyo` es de la ley: acá no se toca
    this.mar = null; this.lejanas = null;   // sólo en un mapa con agua: lo arma `empieza`
  }
  /** Lo que no cambia en toda la partida: para dónde está el otro, qué se junta en cada lugar y por dónde pasan las calles. */
  empieza() {
    const P = this.P, M = P.mapa, B = (this.B = M.bases[this.bando]), O = M.bases[1 - this.bando], d = lejos(B.x, B.z, O.x, O.z) || 1; this.listo = true; this.ax = (O.x - B.x) / d; this.az = (O.z - B.z) / d; this.largo = d;
    this.plaza = { x: B.x + this.ax * 50, z: B.z + this.az * 50 };             // donde se junta la tropa que sale
    this.sitios = []; for (const [j, c] of P.campos.entries()) { if (c.huerta >= 0) continue; let s = this.sitios.find((q) => q.n === c.sitio); if (!s) this.sitios.push((s = { n: c.sitio, campos: [], x: 0, z: 0, pt: -1 })); s.campos.push(j); }
    for (const s of this.sitios) {
      for (const j of s.campos) { s.x += P.campos[j].x / s.campos.length; s.z += P.campos[j].z / s.campos.length; } let md = 60; for (const p of P.pueblos) { const q = lejos(P.x[p], P.z[p], s.x, s.z); if (q < md) { md = q; s.pt = p; } }
      if (s.pt >= 0) { s.x += (P.x[s.pt] - s.x) * 0.35; s.z += (P.z[s.pt] - s.z) * 0.35; } s.casa = s.pt < 0 && lejos(s.x, s.z, B.x, B.z) < 80; s.ajena = s.pt < 0 && !s.casa;
    }
    this.lado = this.sitios.filter((s) => s.pt >= 0).sort((a, b) => lejos(a.x, a.z, B.x, B.z) - lejos(b.x, b.z, B.x, B.z))[0] ?? null; this.calle = new Uint8Array(Cuentas.cuad(P.nav.n));
    for (const c of M.caminos ?? []) for (let k = 1; k < c.length; k++) this.pinta(c[k - 1].x, c[k - 1].z, c[k].x, c[k].z, (c.ancho ?? 4) / 2 + 2.2); this.pinta(B.x, B.z, B.x + this.ax * 95, B.z + this.az * 95, 5); this.pinta(this.plaza.x, this.plaza.z, this.plaza.x, this.plaza.z, 13);
    this.islas = new Set(M.agua ? P.pueblos.filter((p) => ![[12, 0], [-12, 0], [0, 12], [0, -12]].some(([x, z]) => this.pisable(P.x[p] + x, P.z[p] + z))) : []);   // los pueblos del otro lado del agua
    for (const e of P.pueblos) this.pinta(P.x[e], P.z[e], P.x[e] - this.ax * 30, P.z[e] - this.az * 30, 4); this.fijas = this.calle.slice(); this.calles(); this.acomoda();
    if (M.agua) { this.mar = new Flota(this); this.lejanas = this.mar.lejanas; }
  }
  paso() {
    const P = this.P; if (P.fin || !P.arrancada) return; if (P.conLey && this.listo && (P.n + 7 * this.bando) % 20 === 0) { const g = this.gesto ? this.ley.ia.gesto : null, m = this.unica ? this.ley.ia.maneja : null; if (g || m) this.mira(); if (g) g(this); if (m && this.mias.length) m(this, this.mias); }
    if (P.conLey && this.listo && (P.n + this.bando) % 5 === 0) { this.esquiva(); Cabeza.aparta(this); if (this.nivel > 1 && (P.n + this.bando) % 10 === 0) this.primero(); }
     if (P.n >= this.prox) { if (!this.listo) this.empieza(); this.prox = P.n + this.cada; this.mira(); this.piensa(this.cada / 20); } else if (P.n >= this.proxG && this.listo) { this.proxG = this.prox + 7; this.mira(); this.pelea(); }   // base y tropa en pasos distintos: así ninguno se hace largo
  }

  /* ------------------------------------------------------------ lo que le pregunta a su ley */
  get ley() { return this.P.ley[this.bando]; }
  /** Lo que su ley quiere distinto en esta etapa: pisa lo que haya en `m`. `mezcla` y `reparto`, si vienen, son los de esta etapa sola; lo demás, igual que en MANERA. */
  acomoda() { if (!this.P.conLey) return; this.deEt = this.P.eco[this.bando].et; const { mezcla = null, reparto = null, ...m } = this.ley.ia.manera?.(this) ?? {}; Object.assign(this.m, m); this.mezcla = mezcla; this.reparto = reparto; }
  /** ¿La tiene, aunque todavía no pueda? Lo que sólo sale con un verbo no se construye ni se encarga. */
  tiene(k) { if (!this.P.conLey) return true; const c = this.ley.cosa(this.P, this.bando, k); return !!c && !c.verbo; }
  /** ¿Y ya está en la etapa? `de`: en cuál. */
  abre(k, de = this.P.eco[this.bando].et) { if (!this.P.conLey) return de >= (UNI[k] ?? EDI[k]).et; const c = this.ley.cosa(this.P, this.bando, k); return !!c && !c.verbo && de >= c.et; }
  /** Los edificios terminados que hacen `k`: todos, o los que no tienen nada en la cola. */
  que(k, libres = true) { const P = this.P, L = this.ley; return P.edis[this.bando].filter((e) => P.obra[e] >= 1 && !(libres && P.cola[e].length) && L.sale(P, e, k) !== null); }
  hace(k) { const P = this.P, L = this.ley; return P.edis[this.bando].some((e) => P.obra[e] >= 1 && L.sale(P, e, k) !== null) && this.tiene(k); }
  /** ¿De ese edificio sale alguien que tire? */
  armeria(e) { const P = this.P, L = this.ley, S = P.conLey ? Cabeza.arman(L) : [], K = this.mezcla || S.length ? [...ARMADAS, ...Object.keys(this.mezcla ?? {}), ...S] : ARMADAS; return P.obra[e] >= 1 && K.some((k) => L.sale(P, e, k)?.some((u) => UNI[u].arma)); }
  /** Lo que hay que saber de algo que se encarga: cuánto vale, cuánto lugar ocupa, si lleva comida y quiénes salen. Una clave que no es un tipo (seis soldados de una) vale por lo que cuesta. */
  dato(k) {
    const P = this.P; let u = UNI[k]; if (!P.conLey) return { val: u.val, pob: u.pob, c: u.$.c, L: [k] }; const $ = P.cuesta(this.bando, k), S = this.ley.suyas[k]?.salen; let L = u ? [k] : null; if (Array.isArray(S)) { u = null; L = S; } if (!L) for (const e of P.edis[this.bando]) if ((L = this.ley.sale(P, e, k)?.length ? this.ley.sale(P, e, k) : null)) break; L ??= [];
    return { val: (u ? u.val : $.c + $.h + $.l) || 1, pob: L.reduce((s, q) => s + UNI[q].pob, 0) || 1, c: $.c, L };
  }
  /** Cuánto de eso ya hay, en plata. */
  tengo(k, d) { if (UNI[k]) return (this.n[k] ?? 0) * UNI[k].val; let v = 0; for (const u of new Set(d.L)) v += (this.n[u] ?? 0) * UNI[u].val; return v; }
  /** ¿Es de la parte de la guerra? */
  deGuerra(k) { return DE_GUERRA.has(k) || (this.P.conLey === 1 && this.dato(k).L.some((u) => UNI[u].arma)); }
  /** ¿Se puede quedar ahora con ese pueblo? Ni tapado ni desalojado, y que a su ley le sirva la tropa que tiene. Tampoco vuelve enseguida al que recién dejó por no poder (`terco`), ni entra donde el otro lo espera. */
  queda(p) { const P = this.P; if (this.islas.has(p) || (this.mar !== null && this.mar.vedado(p))) return false; if (!P.conLey) return true; const f = this.ley.ia.sirve; return !(P.parado[p] & 6) && P.visto[p] > 0 && !((this.tercos[p] ?? 0) > P.t) && !this.vedado(P.x[p], P.z[p]) && (!f || f(P, this.bando, p) === true); }
  /** Lo que su ley no quiere que se gaste ahora, sumado lo que haya de los tres recursos. */
  get apartado() { const f = this.P.conLey && this.gesto ? this.ley.ia.guarda : null; return f ? f(this) : 0; }
  /** Los lugares que su ley cuida afuera, `[{ x, z }]`, además de los pueblos. */
  get lugaresDeLey() { const f = this.P.conLey ? this.ley.ia.lugares : null; return f ? f(this) : []; }
  /** Los lugares propios de afuera: sus pueblos, y los que diga su ley. Hasta ahí llega el frente, ahí se da socorro y ahí se pone el segundo Centro. `aPie`: sin los del otro lado del agua, que la tropa no llega. */
  afuera(aPie = false) { const P = this.P; return [...P.pueblos.filter((p) => P.bando[p] === this.bando && !(aPie && this.allende(p))).map((p) => ({ x: P.x[p], z: P.z[p] })), ...this.lugaresDeLey]; }
  /** ¿Ese pueblo está del otro lado del agua? Aunque ya se sepa cruzar. */
  allende(p) { return this.islas.has(p) || (this.lejanas !== null && this.lejanas.has(p)); }
  /** ¿Puede ir el grueso por ese pueblo? Al del otro lado del agua va una partida (`mar.alFaro`), salvo en el nivel que no las manda. */
  alGrueso(p) { return this.queda(p) && !(this.lejanas !== null && this.lejanas.has(p) && this.m.faro); }
  /** ¿Ese pueblo es suyo, o tiene ahí un lugar que hace las veces? */
  tomado(p) { const P = this.P; return P.bando[p] === this.bando || this.lugaresDeLey.some((q) => lejos(q.x, q.z, P.x[p], P.z[p]) < AHI); }
  /** ¿Ya puede ir a la base del otro? Con más de la mitad de los pueblos, o cuando lo diga su ley: la que no los toma no llegaría nunca. */
  get mayoria() { const f = this.P.conLey ? this.ley.ia.base : null; return f ? f(this) === true : this.pueblosDe(this.bando) * 2 > this.P.pueblos.length; }
  /** Adentro de un lugar donde contra ésta no conviene meterse. */
  vedado(x, z) { return this.tr.noEntrar.some((v) => lejos(v.x, v.z, x, z) < v.r); }

  /* ------------------------------------------------------------ miradas */
  mira() {
    const P = this.P, b = this.bando, L = P.lista[b], aparte = P.conLey ? this.ley.ia.aparte : null, suya = P.conLey && this.unica && this.ley.ia.maneja && this.ley.ia.unica ? T[this.ley.ia.unica.k] : -1; if (this.mar !== null && this.islas.size && P.cruza[b]) this.islas.clear(); this.W.length = this.ej.length = this.otros.length = this.mias.length = this.obras.length = 0; this.n = {}; this.hay = {}; this.E = {};
    for (let a = 0; a < P.cuantas[b]; a++) { const i = L[a], t = P.tipo[i]; if (P.oficio[i] === SUBIDO) continue; if (t === OBR) { if (!(aparte && aparte(this, i))) this.W.push(i); } else { if (t === suya) this.mias.push(i); (F.arma[t] && t !== suya && F.red[t] !== BARCO && !(aparte && aparte(this, i)) ? this.ej : this.otros).push(i); this.n[TIPOS[t]] = (this.n[TIPOS[t]] ?? 0) + 1; } }
    for (const e of P.edis[b]) { const k = TIPOS[P.tipo[e]]; if (k === 'pueblo') continue; this.hay[k] = (this.hay[k] ?? 0) + 1; if (P.obra[e] < 1) { this.obras.push(e); continue; } (this.E[k] ??= []).push(e); for (const q of P.cola[e]) for (const k of q.sale) this.n[k] = (this.n[k] ?? 0) + 1; }
    if (P.conLey) Cabeza.aprende(this);
  }
  vale(i) { const P = this.P, b = P.bando[i]; return P.conLey ? P.ley[b].pesa(P, b, i) : (F.precio[P.tipo[i]] * P.hp[i]) / P.hpMax[i]; }
  suma(L) { let v = 0; for (const i of L) v += this.vale(i); return v; }
  /** Lo que pesan las defensas de un bando a menos de R metros, Centro incluido, y los lugares del mapa que tenga ocupados. */
  muro(b, x, z, R) { const P = this.P; let v = 0; for (const e of P.edis[b]) { const t = P.tipo[e]; if (F.peso[t] && P.obra[e] >= 1 && !P.mudo[e] && !F.entran[t] && (!P.escondidos || Cabeza.sabido(this, e)) && Cuentas.cuad(P.x[e] - x) + Cuentas.cuad(P.z[e] - z) < R * R) v += F.peso[t] * (t === CENTRO ? CRECE.peso[P.eco[b].et - 1] : 1) * (0.4 + (0.6 * P.hp[e]) / P.hpMax[e]); } return P.sitios.length || P.huecos.length ? v + Guarda.amenaza(P, b, x, z, R) : v; }
  /** Lo que valen las naves de un bando a menos de R metros. */
  aire(b, x, z, R) { const P = this.P; let v = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (F.clase[P.tipo[i]] === 2 && Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z) < R * R) v += this.vale(i); } return v; }
  /** Cuántos obreros tiene el otro. */
  get suyos() { const P = this.P, o = 1 - this.bando; let n = 0; for (let a = 0; a < P.cuantas[o]; a++) if (P.tipo[P.lista[o][a]] === OBR) n++; return n; }
  pueblosDe(b) { let n = 0; for (const p of this.P.pueblos) if (this.P.bando[p] === b) n++; return n; }
  enCasa(x, z) { return lejos(x, z, this.B.x, this.B.z) < 100; }
  /** Cuánto hay avanzado un punto desde la base propia hacia la del otro, en metros. */
  adel(x, z) { return (x - this.B.x) * this.ax + (z - this.B.z) * this.az; }
  /** Cuánta gente entra ahora, con los Centros que tiene. */
  get techo() { return this.P.eco[this.bando].techo; }
  /** 0 hasta que la partida se hace larga; 1 cuando ya hay que terminarla. Al Fácil no le corre el reloj: si no, le termina ganando al que juega distraído. */
  get vieja() { return this.nivel < 2 ? 0 : Math.max(0, Math.min(1, (this.P.t - VIEJA[0]) / VIEJA[1])); }
  /** El Fácil tiene un tope de tropa. Pasada la hora `cansa` le va bajando y repone cada vez menos: así el que juega distraído termina ganando. Y pasada la hora `cierra` lo recupera y va por los cinco pueblos: si a esa hora tiene los cuatro que se permite, el otro ya no puede, y la partida no terminaba nunca. */
  get tope() { const m = this.m, t = this.P.t, n = m.tropa?.[this.P.eco[this.bando].et - 1] ?? 99; return m.cansa && t < m.cierra ? Math.max(2, Math.round(n * (1 - Math.max(0, t - m.cansa) / 1200))) : n; }
  get topePueblos() { const m = this.m; return m.pueblos && !(this.P.t >= m.cierra) ? m.pueblos[this.P.eco[this.bando].et - 1] : 9; }

  /* ------------------------------------------------------------ dónde va cada edificio */
  /** Marca lo que no se construye. Fijo (`empieza`): los caminos del mapa, la salida hacia el frente, la plaza y el paso atrás de cada pueblo. Acá, lo que va cambiando: las sendas de los obreros y las puertas de lo que fabrica. */
  calles() {
    const P = this.P, b = this.bando; this.calle.set(this.fijas);
    for (const c of P.campos) { if (c.q <= 0) continue; const e = c.baja[b]; if (e >= 0) this.pinta(c.x, c.z, P.x[e], P.z[e], c.huerta >= 0 ? 2 : 4.5); }
    for (const e of P.edis[b]) if (P.conLey ? this.armeria(e) || this.ley.sale(P, e, 'obr') : [...SACAN, 'centro'].includes(TIPOS[P.tipo[e]])) { const p = this.puerta(P.tipo[e], P.x[e], P.z[e]); this.pinta(p.x, p.z, p.x, p.z, 7); }
  }
  pinta(x0, z0, x1, z1, w) {
    const N = this.P.nav, n = N.n, dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1, k0 = N.celdaDe(Math.min(x0, x1) - w, Math.min(z0, z1) - w), k1 = N.celdaDe(Math.max(x0, x1) + w, Math.max(z0, z1) + w);
    for (let j = (k0 / n) | 0; j <= ((k1 / n) | 0); j++) for (let i = k0 % n; i <= k1 % n; i++) { const k = j * n + i, x = N.cx(k), z = N.cz(k), t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2)); if (Cuentas.cuad(x - x0 - dx * t) + Cuentas.cuad(z - z0 - dz * t) <= w * w) this.calle[k] = 1; }
  }
  /** Por dónde sale lo que fabrica un edificio: del lado de la plaza. */
  puerta(t, x, z) { const a = this.plaza.x - x, b = this.plaza.z - z, l = Math.max(Math.abs(a), Math.abs(b)) || 1, h = F.radio[t] + 5; return { x: x + (a / l) * h, z: z + (b / l) * h }; }
  /** ¿Entra sin pisar una calle ni pegarse a otro? Alrededor quedan `aire` celdas sin edificios, y las de al lado, todas transitables: si se le puede dar la vuelta, no encierra a nadie. */
  entra(k, x, z, aire) {
    const P = this.P, N = P.nav, n = N.n, l = LADO[k], i0 = Math.round((x + N.medio) / CELDA - l / 2), j0 = Math.round((z + N.medio) / CELDA - l / 2), pie = k === 'deposito'; if (i0 - aire < 1 || j0 - aire < 1 || i0 + l + aire > n - 1 || j0 + l + aire > n - 1) return false;
    for (let j = -aire; j < l + aire; j++) for (let i = -aire; i < l + aire; i++) {
      const q = (j0 + j) * n + i0 + i; if (P.ocupa[q] >= 0) return false; const borde = Math.max(-i, -j, i - l + 1, j - l + 1); if (borde > 1) continue;
      if (borde === 1 ? !N.libre[pie ? 0 : 1][q] : !N.libre[1][q] || this.calle[q]) return false;
    }
    return true;
  }
  /** El mejor lugar para `k` a menos de R metros de un punto: el que tenga menos `nota`. null si no hay. */
  lugar(k, cx, cz, R, nota) {
    const P = this.P, N = P.nav, b = this.bando, c = P.ajusta(k, cx, cz), salto = R > 60 ? 2 : 1, m = Math.ceil(R / CELDA / salto), L = [], aire = F.pisa[T[k]] || k === 'deposito' ? 1 : 2, h = (LADO[k] * CELDA) / 2, de = P.edis[b].filter((e) => P.obra[e] >= 1 && F.alce[P.tipo[e]] > 0), cerca = P.campos.filter((f) => f.q > 0 && lejos(f.x, f.z, cx, cz) < R + 30), otros = k === 'deposito' ? P.edis[b].filter((e) => P.tipo[e] === T.deposito) : [];
    const llega = (x, z) => de.some((e) => alBorde(P, e, x, z) < F.alce[P.tipo[e]]), pisa = (x, z) => cerca.some((f) => Cuentas.cuad(Math.max(0, Math.abs(f.x - x) - h)) + Cuentas.cuad(Math.max(0, Math.abs(f.z - z) - h)) < f.r * f.r);
    // lo barato primero: a `cabe`, que mira el mapa entero, se le pregunta nomás por los mejores. En la base alcanza con probar de a dos celdas, y además queda más prolijo
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { if (i * i + j * j > m * m) continue; const x = c.x + i * CELDA * salto, z = c.z + j * CELDA * salto, q = N.celdaDe(x, z); if (this.calle[q] || P.ocupa[q] >= 0 || !this.entra(k, x, z, aire) || !llega(x, z) || pisa(x, z) || (k === 'huerta' && !seDescarga(P, b, x, z)) || otros.some((e) => lejos(P.x[e], P.z[e], x, z) < JUNTA.aparte)) continue; L.push({ x, z, v: nota(x, z), u: this.adel(x, z) }); }
    L.sort((a, b) => a.v - b.v || a.u - b.u || a.z - b.z); for (let a = 0; a < L.length && a < 6; a++) if (!P.cabe(b, k, L[a].x, L[a].z)) return L[a]; return null;
  }
  /** En la base: lo que fabrica, adelante y cerca de la plaza; las Viviendas y el Arsenal, atrás; las Huertas, pegadas a donde se descarga; las defensas, en abanico hacia el enemigo. */
  enBase(k) {
    const P = this.P, B = this.B, E = P.edis[this.bando].filter((e) => F.baja[P.tipo[e]]), pared = (x, z) => { let m = 1e9; for (const e of E) m = Math.min(m, alBorde(P, e, x, z)); return m; }, u = (x, z) => this.adel(x, z), v = (x, z) => Math.abs((x - B.x) * this.az - (z - B.z) * this.ax);
    if (k === 'huerta') return this.lugar(k, B.x, B.z, 57, (x, z) => pared(x, z) + Math.max(0, u(x, z)) * 0.05) ?? P.edis[this.bando].reduce((p, e) => p ?? (F.casa[P.tipo[e]] && P.obra[e] >= 1 && !this.enCasa(P.x[e], P.z[e]) && !P.pesa(1 - this.bando, P.x[e], P.z[e], 90) ? this.lugar(k, P.x[e], P.z[e], 40, pared) : null), null);   // sin lugar en casa, al lado del segundo Centro
    if (EDI[k].def) { const n = guardias(P, this.bando), a = (((n * 0.618) % 1) - 0.5) * 2, x0 = B.x + this.ax * 50 * Cuentas.cos(a) - this.az * 52 * Cuentas.sin(a), z0 = B.z + this.az * 50 * Cuentas.cos(a) + this.ax * 52 * Cuentas.sin(a); return this.lugar(k, x0, z0, 36, (x, z) => lejos(x, z, x0, z0)); }
    if (k === 'deposito') return this.pegado(0)?.p ?? null;
    const cerca = (x, z) => Math.max(0, 15 - pared(x, z)) * 2;                 // contra el Centro van las Huertas: que no les ganen el lugar
    if (k === 'cuartel' || k === 'fabrica') return this.lugar(k, B.x + this.ax * 14, B.z + this.az * 14, 62, (x, z) => Math.abs(u(x, z) - 26) + v(x, z) * 0.45 + cerca(x, z));
    return this.lugar(k, B.x, B.z, 68, (x, z) => lejos(x, z, B.x, B.z) * 0.5 + u(x, z) * 0.35 + cerca(x, z));
  }
  /** Dónde conviene más un Depósito pegado a un campo que ya se trabaja: `{ p: el lugar, gana: cuánto más entra por segundo }`, o null si en ninguno se gana más que `pide`. */
  pegado(pide = PEGA) {
    const P = this.P, b = this.bando, D = P.edis[b].filter((e) => P.tipo[e] === T.deposito), va = JUNTA.carga / JUNTA.ritmo, r = (d) => JUNTA.carga / (va + (2 * Math.max(0, d)) / UNI.obr.v); let m = null, w = pide;
    for (const c of P.campos) {
      const e = c.baja[b]; if (e < 0 || c.huerta >= 0 || c.q < 900 || c.mal[b] || D.some((d) => lejos(P.x[d], P.z[d], c.x, c.z) < c.r + 16)) continue; const g = Math.min(c.lug, c.g + 2) * provecho(P, b) * (r(4) - r(alBorde(P, e, c.x, c.z) - c.r * 0.5 - 1.9)); if (g > w) { w = g; m = c; }
    }
    const p = m && this.lugar('deposito', m.x, m.z, m.r + 15, (x, z) => lejos(x, z, m.x, m.z)); return p ? { p, gana: w } : null;
  }
  /** Un Depósito (o un Centro) al lado de lo que se quiere juntar: a mano de todos los campos de ese lugar. */
  enSitio(k, s, todos) { const P = this.P, L = s.campos.map((j) => P.campos[j]).filter((c) => c.q > 400 && (todos || c.baja[this.bando] < 0)); return L.length ? this.lugar(k, s.x, s.z, 57, (x, z) => { let v = 0; for (const c of L) v += Cuentas.pow(lejos(x, z, c.x, c.z), 1.5); return v / 8; }) : null; }
  /** Paga y manda a levantar: van los `cuantos` obreros más a mano que no estén en otra obra. */
  obra(k, cuantos, donde) {
    const P = this.P, b = this.bando, t = P.t; if (t < (this.sinLugar[k] ?? 0) || P.puede(b, { q: 'construir', tipo: k })) return false; const p = donde ? donde() : this.enBase(k); if (!p) { this.sinLugar[k] = t + 12; return false; }
    if (P.pesa(1 - b, p.x, p.z, REFUGIO.susto + 14) > MOLESTA) return false; const L = this.sirven().sort((a, c) => this.dista(a, p) - this.dista(c, p) || a - c); if (!L.length) return false; const g = F.arco[T[k]] ? Guarda.rumbo(this, p.x, p.z) : null;   // lo que apunta, hacia donde le van a venir
    if (!P.orden(b, { q: 'construir', ids: L.slice(0, cuantos), tipo: k, x: p.x, z: p.z, ...(g ? { x2: g.x, z2: g.z } : {}) })) return false; this.calles(); return true;
  }
  /** Los obreros a los que se les puede pedir algo: ni levantando, ni adentro del Centro, ni corriendo. */
  sirven() { const P = this.P; return this.W.filter((i) => P.oficio[i] < 2 && P.susto[i] <= P.t && !P.zafa[i] && P.freno[i] > 0); }
  dista(i, p) { const P = this.P; return Cuentas.cuad(P.x[i] - p.x) + Cuentas.cuad(P.z[i] - p.z); }

  /* ------------------------------------------------------------ la base */
  /** Lugares de trabajo que tiene a mano, cuántos quedan libres de cada recurso, cuántos hay en los que todavía van a durar un rato (`dura`; las Huertas, siempre) y cuántos obreros en cada uno. */
  lugares() {
    const P = this.P, b = this.bando, L = { total: 0, c: 0, h: 0, l: 0, dura: { c: 0, h: 0, l: 0 }, trabajan: { c: 0, h: 0, l: 0 } }; for (const c of P.campos) if (c.baja[b] >= 0 && (c.q > 60 || c.huerta >= 0) && c.q > 0 && !c.mal[b]) { L.total += c.lug; L[c.k] += c.lug - c.g; if (c.huerta >= 0 || c.q > c.lug * 45) L.dura[c.k] += c.lug; }
    for (const i of this.W) if (P.campoDe_[i] >= 0) L.trabajan[P.campos[P.campoDe_[i]].k]++; if (this.mar !== null) this.mar.suma(L); return L;
  }
  /** El próximo lugar para un Depósito: con campos sin usar, al lado de un pueblo propio, y tranquilo. */
  sitioNuevo(lug, nW) {
    const P = this.P, b = this.bando, S = P.eco[b]; if (lug.total > nW + 3 && !(S.et >= 2 && lug.l < 1 && lug.trabajan.l < 2) && !(lug[this.falta] < 1 && S.r[this.falta] < 300)) return null; let m = null, w = 0;
    for (const s of this.sitios) {
      if (s.ajena || (s.pt >= 0 && !this.tomado(s.pt)) || P.pesa(1 - b, s.x, s.z, 100) > 0.8 * P.pesa(b, s.x, s.z, 110) || this.obras.some((e) => lejos(P.x[e], P.z[e], s.x, s.z) < 45 && F.baja[P.tipo[e]])) continue;
      let v = 0; for (const j of s.campos) { const c = P.campos[j]; if (c.baja[b] < 0 && c.q > 600) v += c.k === 'l' ? (S.et >= 2 ? 2.5 : 0.4) : c.k === this.falta ? 1.4 : 1; } if (!v) continue; const d = Math.abs(this.adel(s.x, s.z)); v /= 1 + d / 250; if (v > w) { w = v; m = { s, mio: d < this.largo * 0.4 }; }
    }
    return m;
  }

  piensa(dt) {
    const P = this.P, b = this.bando, o = 1 - b, S = P.eco[b], t = P.t, m = this.m, n = this.n, hay = this.hay, E = this.E, W = this.W; if (P.conLey && S.et !== this.deEt) this.acomoda(); this.miraAlarma(); const f = P.campos.length + ':' + P.campos.map((c) => (c.q > 0 ? c.baja[b] : -9)).join(); if (f !== this.firma) { this.firma = f; this.calles(); }
    const fuerza = P.pesa(b), otra = P.pesa(o); if (t > m.harta) { this.perdida = Math.max(0, this.perdida + (this.afuera().length <= 1 && fuerza < PERDIDA * otra && (W.length <= this.suyos + 2 || t > m.harta + m.porfia) ? dt : -dt / 2)); if (this.perdida > m.aguante && !P.eco[o].dom) return void P.seRinde(b); }   // baja de a poco y no a cero: ganar una pelea suelta no lo saca del rincón
    const pasando = P.edis[b].some((e) => P.obra[e] >= 1 && P.cola[e].some((q) => q.k === 'etapa')), arma = this.tiene('cuartel') ? hay.cuartel : P.edis[b].some((e) => this.armeria(e));   // `arma`: hay de dónde sacar tropa
    const urge = [], crece = [], guerra = [], pon = (L, k, hace, espera = true, e = -1) => { if (!P.conLey || this.abre(k, S.et + (pasando ? 1 : 0))) L.push({ k, $: P.cuesta(b, k, e < 0 ? undefined : { e }), hace, espera }); }, haz = (L, e, k, espera) => pon(L, k, () => P.orden(b, { q: 'producir', edif: e, k }), espera, e), obra = (L, k, ob = 1, donde, espera) => pon(L, k, () => this.obra(k, ob, donde), espera), largo = (k) => (E[k] ?? []).length;
    /* cupo, antes de que falte. La primera Vivienda y el Cuartel van apenas arranca y separados: así las obras terminan entre un obrero y el otro, y en el primer minuto y medio siempre hay algo que mirar */
    const van = (n.obr ?? 0) + W.length, viv = this.obras.reduce((s, e) => s + F.cupo[P.tipo[e]], 0), activos = largo('cuartel') + (largo('fabrica') + largo('pista')) * 2 + largo('centro'); if ((S.pob + 2 + activos > S.cupo + viv || (!hay.vivienda && t > 5)) && S.cupo + viv < S.techo) obra(urge, 'vivienda');
    if (this.mar !== null) this.mar.base({ urge, crece, guerra, obra, haz });
    /* crecer: etapas, obreros, lugares nuevos, herramientas, huertas */
    const lug = this.lugares(), sobran = W.filter((i) => P.oficio[i] === 0 && P.ord[i] === 0 && P.freno[i] > 0).length, meta = sobran > 2 ? 0 : Math.min(m.obr[S.et - 1] + ((E.centro ?? []).length > 1 ? m.otro[S.et - 1] : 0), lug.total + 2), pide = ['', 'cuartel', 'fabrica', 'arsenal'][S.et], etapa = S.et < ETAPAS.length - 1 && !pasando && t >= m.etT[S.et - 1] && W.length >= (P.conLey ? Math.min(m.et[S.et - 1], m.obr[S.et - 1]) : m.et[S.et - 1]) && (this.tiene(pide) ? hay[pide] : arma) && this.tiene('etapa'), centros = this.que('obr'), dondeEtapa = etapa ? this.que('etapa') : [];   // la etapa pide su edificio sólo al que lo puede tener
    // el Centro no para nunca: los obreros van antes que todo lo demás, salvo cuando ya casi está la comida para pasar de etapa
    if (etapa && dondeEtapa.length) haz(t > m.etT[S.et - 1] + (S.et > 1 ? m.urge2 : m.urge1) && fuerza > 0.75 * otra ? urge : crece, dondeEtapa[0], 'etapa'); if (van < meta) for (const c of centros) if (!(etapa && centros.length < 2 && S.r.c > (S.et === 1 ? P.cuesta(b, 'etapa').c * m.junta1 : P.cuesta(b, 'etapa').c - 350))) haz(urge, c, 'obr');
    const enSitio = this.obras.some((e) => F.baja[P.tipo[e]] && !this.enCasa(P.x[e], P.z[e])), quiereOtro = S.et >= 2 && t > m.centro2 && (hay.centro ?? 0) < CENTROS.tope, otroYa = (S.et >= 3 || pasando) && fuerza > 0.75 * otra ? urge : crece, sit = t > (m.exp0 ?? 150) && !enSitio ? this.sitioNuevo(lug, W.length) : null;
    if (sit) { if (!(quiereOtro && sit.mio)) obra(crece, 'deposito', 1, () => this.enSitio('deposito', sit.s)); else obra(otroYa, 'centro', 3, () => this.enSitio('centro', sit.s, true)); }
    else if (quiereOtro && !enSitio && this.lado && this.tomado(this.lado.pt) && !P.pesa(o, this.lado.x, this.lado.z, 110) && this.lado.campos.some((j) => P.campos[j].q > 1500)) obra(otroYa, 'centro', 3, () => this.enSitio('centro', this.lado, true));
    const nh = S.mej.herr; if (nh < MEJORAS.herr.$.length && t > (m.herr0 ?? 0) && S.et >= MEJORAS.herr.et[nh] && W.length >= m.herrW[nh]) { const d = this.que('herr')[0]; if (d !== undefined) haz(m.herr1 ? urge : crece, d, 'herr'); }
    if (!sit && t > (m.dep0 ?? 110) && arma && !this.obras.some((e) => P.tipo[e] === T.deposito)) { const d = this.pegado(); if (d) obra(d.gana > APURA ? urge : crece, 'deposito', 1, () => d.p); }
    // la comida de casa se está acabando: Huertas, de a una, hasta que haya lugar para todos los que tienen que juntar comida
    // y con el mapa ya gastado, una para cada tres que se quedaron sin dónde juntar: un obrero parado no da nada
    const nada = sobran > 1 && (t > 600 || !sit), kh = P.ley[b].campo.huerta?.k ?? 'c'; if ((hay.huerta ?? 0) < (nada ? 14 : 9) && this.obras.filter((e) => P.tipo[e] === T.huerta).length < (sobran > 4 ? 2 : 1) && ((lug.dura[kh] < Math.min(this.pide[kh], W.length) && S.r[kh] < 700 && (t > (m.hue0 ?? 480) || lug.dura[kh] < 6)) || nada)) obra((nada && t > 600) || lug.dura[kh] < this.pide[kh] - 3 ? urge : crece, 'huerta');
    /* guerra */
    const G = this.contra(), idle = P.edis[b].filter((e) => !P.cola[e].length && this.armeria(e));
    if (!arma) { if (t >= (m.cuar0 ?? 30)) obra(guerra, 'cuartel'); }
    else {
      const duro = this.abre('tan') || !this.abre('nav') ? 'tan' : 'nav', taller = duro === 'tan' ? 'fabrica' : 'pista';   // lo primero de peso, y de dónde sale: el tanque, salvo que su ley traiga antes las naves
      if (S.et >= 2 && !hay[taller]) obra(m.base0 ? guerra : urge, taller, 2); else if (S.et === 1 && pasando) pon(guerra, 'fabrica', () => false);   // mientras pasa a la segunda etapa ya va juntando para la Fábrica
      if (S.et >= 2 && taller !== 'fabrica' && hay[taller] && !hay.fabrica) obra(guerra, 'fabrica', 2); const primero = S.et >= 2 && !(S.hechas[duro] > 0) && this.abre(duro) ? this.que(duro)[0] : undefined; if (primero !== undefined) haz(m.base0 ? guerra : urge, primero, duro);   // el primer tanque, antes que el resto
      this.defiende(guerra, obra, fuerza, otra); if (largo('fabrica') && !hay.arsenal && ((n.tan ?? 0) > 1 || t > 870)) obra(guerra, 'arsenal');   // recién llegado a Ciudad, primero tropa: Arsenal y producción en serie son 670 que no pelean
      if (primero === undefined) for (const k of ['serie', 'armas']) { const M = MEJORAS[k], l = S.mej[k], a = this.que(k)[0]; if (a !== undefined && l < M.$.length && S.et >= M.et[l] && (k === 'serie' ? (this.quiere.tan ?? 0) > 0.15 : fuerza > m.armas0[l])) { haz(guerra, a, k); break; } }
      if (this.abre('pista') && !hay.pista && (this.quiere.nav ?? 0) > 0.06 && hay.fabrica && fuerza > (S.et >= 3 ? 1800 : 900)) obra(guerra, 'pista');   // en Villa, la que puede: con la mitad de tropa (a ojo)
      const aparta = (S.et >= 4 || (S.et === 3 && pasando)) && this.hace('bes') && !n.bes && S.pob > POB * 0.6 ? UNI.bes.pob : 0;   // le guarda lugar a la bestia. Las tres cuentas de acá van contra el techo de un Centro solo: si no, el del segundo Centro se llenaba de fusileros que no hacían falta
      const rico = S.et >= 3 && S.pob > POB * 0.7 && S.r.c + S.r.h + S.r.l > 900, usado = new Set(), Y = this.ley, D = Object.entries(G).filter(([k]) => idle.some((e) => Y.sale(P, e, k) !== null) && !(rico && this.dato(k).val / this.dato(k).pob < 120 && (n.at ?? 0) + (n.fus ?? 0) > (this.gente > 0.45 ? 13 : 7)) && (G[k] > -12 || S.pob < POB * 0.6)).sort((x, y) => y[1] - x[1]);
      for (const [k] of D) { if (this.ej.length >= this.tope) break; const e = idle.find((q) => Y.sale(P, q, k) !== null && !usado.has(q)); if (e !== undefined && S.pob + this.dato(k).pob <= S.cupo - (k === 'bes' ? 0 : aparta)) { usado.add(e); haz(guerra, e, k, k !== 'bes' || S.r.l > 300); } }
      if ((hay.cuartel ?? 0) < (S.et === 1 ? m.cuarteles : 1)) obra(guerra, 'cuartel'); const r = S.r; const caja = r.c + r.h + r.l; if (caja > 900 && !this.obras.length && !idle.length) obra(guerra, S.et >= 2 && (hay.fabrica ?? 0) < (t > 600 ? 3 : 1) && r.l > 200 ? 'fabrica' : (hay.cuartel ?? 0) < 3 ? 'cuartel' : 'nido');
      else if (caja > 2500 && S.et >= 3 && S.pob >= S.techo - 8 && !this.obras.length && r.h > 800 && (hay.fabrica ?? 0) < 4) obra(guerra, 'fabrica');   // sin lugar para más tropa y con la caja llena: más de dónde sacarla, para reponer rápido lo que caiga
    }
    if (P.conLey) Cabeza.pide(this, { crece, guerra, haz, obra, fuerza, otra });
    if (COBIJO.ia) this.cubrete(guerra, fuerza, otra, sobran);
    this.paga(urge, crece, guerra, fuerza, otra, lug, dt); this.reparte(lug); this.cuida(); if (this.mar !== null) this.mar.pesca();
  }
  /** Primero lo urgente y después dos listas, crecer y guerra: va adelante la que quedó atrás de su parte. Lo que no alcanza se espera, hasta dos cosas. */
  paga(urge, crece, guerra, fuerza, otra, lug, dt) {
    const P = this.P, b = this.bando, S = P.eco[b], peligro = Math.max(0, Math.min(1, otra / (fuerza + 150) - 1.1)), mm = Math.min(0.9, this.m.m[S.et - 1] + 0.3 * peligro + (this.alarma?.p > MOLESTA ? 0.2 : 0)), va = this.gM / (this.gM + this.gE + 1), olvido = Cuentas.pow(0.9965, dt); this.gM *= olvido; this.gE *= olvido;   // la cuenta se olvida de a poco: pesa lo de los últimos minutos
    const lista = [...urge, ...(va < mm ? [...guerra, ...crece] : [...crece, ...guerra])], tengo = { ...S.r }, dem = (this.dem = { c: 0, h: 0, l: 0 }), caro = { c: 600, h: 600, l: 600 }, aparta = this.apartado, suma = ($) => $.c + $.h + $.l; let espera = 0, peso = 1;
    for (const x of lista) {
      let ok = true, seg = 0; for (const k of REC) { dem[k] += x.$[k] * peso; caro[k] = Math.max(caro[k], x.$[k]); if (tengo[k] < x.$[k]) { ok = false; const g = lug.trabajan[k] * RINDE_OBRERO; seg = Math.max(seg, g > 0 ? (x.$[k] - tengo[k]) / g : 1e9); } } peso *= 0.8;
      if (!ok && (x.k === 'fus' || x.k === 'at') && espera && tengo.c >= x.$.c && S.r.h >= x.$.h) ok = true;   // lo que se está juntando es chatarra para un tanque: con la comida que sobra se saca gente igual, que casi no lleva fierros
      if (aparta && suma(S.r) - suma(x.$) < aparta) continue;                  // con eso se paga otra cosa: ni se gasta ni se junta para ésta
      if (ok) { if (x.hace()) { const v = x.$.c + x.$.h + x.$.l; if (this.deGuerra(x.k)) this.gM += v; else this.gE += v; for (const k of REC) tengo[k] = Math.min(tengo[k] - x.$[k], S.r[k]); } } else if (x.espera && espera < 2 && seg < this.m.espera[S.et - 1]) { espera++; for (const k of REC) tengo[k] = Math.max(0, tengo[k] - x.$[k]); }
    }
    for (let j = 0; j < 3 && S.et >= 2; j++) {                                  // lo que sobra se cambia por lo que falta, hasta juntar para lo más caro de la lista: con un tope fijo, cuando se acaban los fierros no llegaba nunca a la Bestia y se quedaba con miles de comida
      let de = null, a = null, x = 0, y = 0; for (const k of REC) { const d = S.r[k] - dem[k]; if (d > Math.max(x, S.et >= 3 ? 300 : 450) && S.r[k] > 550) { x = d; de = k; } if (-d > y && S.r[k] < caro[k]) { y = -d; a = k; } }
      if (!a && S.et >= 3) { const Q = [...REC].sort((i, k) => S.r[i] - S.r[k]), p = Q[0], u = Q.at(-1); if (S.r[u] > 1500 && S.r[p] < 300) { de = u; a = p; } }   // y con miles de una cosa y nada de otra, aunque en este momento no pida nada: así, cuando pide, lo tiene
      if (!de || !a || (aparta && suma(S.r) - TRUEQUE.da + TRUEQUE.recibe < aparta) || !P.orden(b, { q: 'trueque', de, a })) break;
    }
  }
  /** Lo que contesta a las naves, desde que las ve y no antes: vuelve Antiaéreos a los Antitanques que hagan falta y, si las sigue viendo, una Torre donde más molestan. Y unas pocas barricadas: en su acceso, y adelante del pueblo propio que está más cerca del otro. */
  cubrete(guerra, fuerza, otra, sobran) {
    const P = this.P, b = this.bando, o = 1 - b, t = P.t, S = P.eco[b], K = CUBRE[this.nivel], N = P.lista[o].subarray(0, P.cuantas[o]).filter((i) => F.clase[P.tipo[i]] === 2 && F.arma[P.tipo[i]]), $a = P.cuesta(b, 'aer');
    if (!N.length) { this.tAire = 0; } else this.tAire ||= t;
    if (N.length && this.abre('aer') && t - this.tAire > K.ve) {
      const L = this.ej.concat(this.otros).filter((i) => P.tipo[i] === T.at), van = L.filter((i) => P.muda[i] > 0).length, faltan = Math.min(Math.ceil(N.length * K.aer) - (this.n.aer ?? 0) - van, L.length - van, 4), a = N[0];
      if (faltan > 0) { const ids = L.filter((i) => !(P.muda[i] > 0)).sort((i, j) => (P.blanco[i] >= 0) - (P.blanco[j] >= 0) || this.dista(i, { x: P.x[a], z: P.z[a] }) - this.dista(j, { x: P.x[a], z: P.z[a] }) || i - j).slice(0, faltan); guerra.unshift({ k: 'aer', $: $a, espera: false, hace: () => P.orden(b, { q: 'mejorar', ids }) }); }
    }
    if (N.length && this.abre('anti') && t - this.tAire > K.torre && (this.hay.anti ?? 0) < (N.length >= K.dos ? 2 : 1) && fuerza > 0.4 * otra) guerra.unshift({ k: 'anti', $: P.cuesta(b, 'anti'), espera: true, hace: () => this.obra('anti', 1) });
    if (t < Math.max(K.valla0, this.tValla) || S.r.h < 160 || !this.tiene('barricada') || this.alarma) return; const V = P.vallas[b], $ = P.cuesta(b, 'barricada'), B = this.B, L = this.sirven(); if (!L.length) return;
    let q = null, a = -1e9; for (const p of P.pueblos) if (P.bando[p] === b && !this.islas.has(p) && t - P.golpeT[p] > 30 && !P.pesa(o, P.x[p], P.z[p], 110) && this.adel(P.x[p], P.z[p]) > a) { a = this.adel(P.x[p], P.z[p]); q = { x: P.x[p], z: P.z[p] }; }
    for (const [k, c, d] of [[1, q, 22], [0, B, 72]]) {
      if (!c || !K.vallas[k] || V.filter((e) => lejos(P.x[e], P.z[e], c.x, c.z) < (k ? 45 : 100)).length >= K.vallas[k]) continue; const n = K.vallas[k] * BARRICADA.largo;
      for (const [mas, l] of [[0, 0], [5, 0], [0, 14], [0, -14], [9, 0], [5, 22], [5, -22]]) {
        const x = c.x + this.ax * (d + mas) - this.az * l, z = c.z + this.az * (d + mas) + this.ax * l, g = deFrente({ x: x - (this.az * n) / 2, z: z + (this.ax * n) / 2, x2: x + (this.az * n) / 2, z2: z - (this.ax * n) / 2 }, x + this.ax * 50, z + this.az * 50), p = planea(P, b, g); if (p.n < K.vallas[k]) continue;
        const i = L.sort((i, j) => this.dista(i, { x, z }) - this.dista(j, { x, z }) || i - j)[0]; if (this.dista(i, { x, z }) > 150 * 150) break;
        guerra.unshift({ k: 'barricada', $: p.$, espera: false, hace: () => { if (!P.orden(b, { q: 'barricada', ids: L.slice(0, k ? 1 : 2), ...g })) return false; this.tValla = t + K.cada; return true; } }); return;
      }
    }
  }
  /** Dónde se cubre la gente que espera en (x, z): atrás de una barricada propia o en un lugar del mapa donde entren unos cuantos. null: no hay nada a mano. Lo que se encontró vale medio minuto. */
  abrigo(x, z) {
    if (!COBIJO.ia) return null; const P = this.P, r = CUBRE[this.nivel].abrigo, zanja = P.sitios.length || P.fosos.length ? Guarda.zanjaCerca(P, this.bando, x, z, r) : null; if (zanja) return zanja; const k = `${Math.round(x / 8)}:${Math.round(z / 8)}`, u = this.abrigos.get(k); if (u && u.t > P.t) return u.p; let p = null, w = r;
    for (const e of P.vallas[this.bando]) { const d = lejos(P.x[e], P.z[e], x, z); if (P.obra[e] >= 1 && d < w) { w = d; p = { x: P.x[e] - 2 * P.sen[e], z: P.z[e] - 2 * P.cos[e] }; } }
    if (!p && COBIJO.natural > 0) { const V = P.mapa.cobijo.v, N = P.nav, n = N.n; p = puesto(P, x, z, r, (a, c) => { const k = N.celdaDe(a, c); let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (V[k + j * n + i]) s++; return s > 5; }); }
    if (P.pisos.size) p = tapadoCerca(P, this.bando, x, z, r) ?? p;            // lo que tendió su facción, antes que lo del mapa
    if (this.abrigos.size > 60) this.abrigos.clear(); this.abrigos.set(k, { t: P.t + 30, p }); return p;
  }
  /** Defensas: en casa, sólo si va perdiendo y con lo que sobra; al lado de los pueblos propios, primero el de más adelante. */
  defiende(guerra, obra, fuerza, otra) {
    const P = this.P, b = this.bando, o = 1 - b, S = P.eco[b], m = this.m, t = P.t, mal = this.pueblosDe(b) - this.pueblosDe(o), dd = guardias(P, b);
    if (dd < Math.min(DEFENSAS.casa, (m.defCasa ?? 0) + (this.flaco ? 1 : 0) + (mal <= -3 ? 1 : 0)) && t > (m.def0 ?? 600) && otra > fuerza * m.miedo) obra(guerra, S.et >= 2 && dd % 2 ? 'canon' : 'nido', 1, undefined, false);
    this.tPon ??= m.tPon; const lleno = S.pob >= S.techo - 6 && S.r.h > 700; if (lleno && this.tPon > t + 25) this.tPon = t + 25; if (t <= this.tPon || fuerza <= 0.75 * otra) return;   // sin lugar para más tropa, lo que sobra se va en defensas
    let p0 = -1, w = -1e9; for (const p of P.pueblos) if (P.bando[p] === b && !this.islas.has(p) && t - P.golpeT[p] > 30 && !P.pesa(o, P.x[p], P.z[p], 100)) { const n = guardias(P, b, p), a = this.adel(P.x[p], P.z[p]) - 90 * n; if (n < (lleno ? DEFENSAS.pueblo : m.defPueblo) && a > w) { w = a; p0 = p; } } if (p0 < 0) return;
    const k = S.et >= 2 && !P.edis[b].some((e) => P.tipo[e] === T.canon && P.alLado[e] === p0) ? 'canon' : 'nido'; if (!this.abre(k)) return; const s = guardias(P, b, p0) ? 1 : -1, x0 = P.x[p0] + this.ax * 13 - this.az * 9 * s, z0 = P.z[p0] + this.az * 13 + this.ax * 9 * s;
    guerra.push({ k, $: P.cuesta(b, k), espera: false, hace: () => { if (!this.obra(k, 1, () => this.lugar(k, x0, z0, 24, (x, z) => lejos(x, z, x0, z0)))) return false; this.tPon = t + m.cadaDef; return true; } });
  }

  /* ------------------------------------------------------------ obreros */
  /** A los que están sin nada, trabajo ya mismo; de los demás, uno por vez pasa de lo que sobra a lo que falta. */
  reparte(lug) {
    const P = this.P, b = this.bando, S = P.eco[b], R = this.reparto ?? REPARTO[S.et], q = {}, ya = lug.trabajan, L = this.sirven(); let s = 0; for (const k of REC) { q[k] = Math.max(S.r[k] > (k === 'l' ? 340 : 700) ? 0 : 30, R[k] * 0.9 + this.dem[k] * 0.7 - S.r[k] * 0.8); if ((k === 'l' && S.et < 2 && this.m.et[0] > this.W.length)) q[k] = 0; s += q[k]; }
    const N = this.W.filter((i) => P.oficio[i] !== 2).length + (lug.mar ?? 0); let mas = null, md = -1e9, menos = null, nd = -1e9; for (const k of REC) { this.pide[k] = (N * q[k]) / s; const d = this.pide[k] - ya[k]; if (d > md) { md = d; mas = k; } if (-d > nd && ya[k]) { nd = -d; menos = k; } } this.falta = mas;
    const da = (i, k) => { const j = P.mejorCampo(b, P.x[i], P.z[i], k), c = P.campos[j]; return j >= 0 && P.pesa(1 - b, c.x, c.z, REFUGIO.susto + 8) <= MOLESTA && P.orden(b, { q: 'juntar', ids: [i], campo: j }); }; let dados = 0;
    for (const i of L) if (P.oficio[i] === 0 && P.ord[i] === 0 && dados < 4 && (da(i, mas) || da(i, null))) dados++;
    if (!dados && P.t >= this.tRep && md >= 0.8 && nd >= 0.8 && mas !== menos && lug[mas] > 0) { this.tRep = P.t + 3; let m = -1, w = 1e9; for (const i of L) if (P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === menos && P.fase[i] !== 2 && P.carga[i] < 3 && P.carga[i] < w) { w = P.carga[i]; m = i; } if (m >= 0) da(m, mas); }
    // el que está por salir de un Centro va derecho a lo que falta
    for (const e of P.edis[b]) { const c = P.cola[e][0]; if (!c?.sale.includes('obr') || c.T - c.t > 1.5) continue; let j = P.mejorCampo(b, P.x[e], P.z[e], mas); if (j < 0) j = P.mejorCampo(b, P.x[e], P.z[e], null); if (j >= 0 && P.reune[e]?.campo !== j) P.orden(b, { q: 'reunion', edif: e, campo: j }); }
    for (const e of P.conLey ? P.edis[b].filter((e) => this.armeria(e)) : SACAN.flatMap((k) => this.E[k] ?? [])) if (!P.reune[e]) P.orden(b, { q: 'reunion', edif: e, ...this.plaza });
  }
  /** Obras sin nadie y edificios golpeados: va el obrero más a mano. La obra a la que no se puede llegar por mucho rato se levanta, que devuelve todo. */
  cuida() {
    const P = this.P, b = this.bando, o = 1 - b, t = P.t, L = this.sirven(), con = new Set(); let rep = 0; for (const i of this.W) if (P.oficio[i] === 2 || (P.oficio[i] === 3 && P.ofi0[i] === 2)) { const e = P.oficio[i] === 2 ? P.tarea[i] : P.tarea0[i]; con.add(e); if (P.obra[e] >= 1) rep++; }
    const va = (e, tope) => { let m = -1, w = tope * tope; for (const i of L) { const d = this.dista(i, { x: P.x[e], z: P.z[e] }); if (d < w) { w = d; m = i; } } if (m < 0 || !P.orden(b, { q: 'ayudar', ids: [m], blanco: e })) return false; L.splice(L.indexOf(m), 1); return true; };
    for (const e of this.obras) {
      if (con.has(e)) { this.solas.delete(e); continue; } const s = this.solas.get(e); if (!s || s.gen !== P.gen[e]) this.solas.set(e, { gen: P.gen[e], t }); const malo = P.pesa(o, P.x[e], P.z[e], 60);
      if (malo ? (P.hp[e] < P.hpMax[e] * 0.12 || (s && t - s.t > 25)) && t - P.golpeT[e] < 5 : s && t - s.t > 45) { if (P.orden(b, { q: 'cancelar', edif: e })) this.solas.delete(e); } else if (!malo) va(e, 1e4);
    }
    for (const e of P.vallas[b]) if (P.obra[e] < 1 && !con.has(e) && !P.pesa(o, P.x[e], P.z[e], 70)) va(e, 160);
    for (const e of P.edis[b]) if (rep < 2 && P.obra[e] >= 1 && P.tipo[e] !== PUE && P.tipo[e] !== MONTE && P.hp[e] < P.hpMax[e] * 0.9 && !con.has(e) && t - P.golpeT[e] >= calma(P.tipo[e]) && P.eco[b].r.h > 40 && !P.pesa(o, P.x[e], P.z[e], 60) && va(e, 90)) rep++;
  }

  /* ------------------------------------------------------------ qué tropa */
  /** Qué falta de cada unidad: la mezcla que quiere, corrida hacia lo que le gana a lo que tiene enfrente, menos lo que ya hay. */
  contra() {
    const P = this.P, b = this.bando, o = 1 - b, S = P.eco[b], n = this.n, m = this.m, v = { inf: 0.6, lig: 0.3, pes: 0.4, art: 0.1, aire: 0.05 }; let total = 1.45, muro = 0;
    for (let a = 0; a < P.cuantas[o]; a++) { const t = P.tipo[P.lista[o][a]]; if (!F.arma[t] || F.red[t] === BARCO) continue; const k = F.min[t] ? 'art' : UNI[TIPOS[t]].bl, x = F.precio[t] / 400; v[k] += x; total += x; } for (const k in v) v[k] /= total; this.gente = v.inf; for (const e of P.edis[o]) if (F.def[P.tipo[e]] && P.tipo[e] !== PUE) muro++; for (const e of P.sitios) if (P.bando[e] === o && Guarda.tira(P, e)) muro++; if (P.conLey) muro += Cabeza.duros(P, o);   // a lo ocupado se le gana con Artillería
    const f = { fus: 0.6 + 1.2 * v.inf + v.aire, at: 0.3 + 2.6 * v.pes + 2 * v.aire + 0.6 * v.lig, exp: 0.5 + 1.4 * v.inf + 2 * v.art, tan: 0.7 + 1.2 * v.lig + 0.6 * v.pes + v.art, art: 0.5 + 1.3 * v.inf + 0.22 * muro + (this.mayoria ? 0.9 : 0), nav: 0.5 + 1.4 * v.pes + 2 * v.art }, M = this.mezcla ?? MEZCLA[S.et], q = {}, r = {}, d = {}; let s = 0, tot = 200;
    const nada = F.contra[T.at][T.nav] > 0; if (!nada) { let k = 0; for (let a = 0; a < P.cuantas[o]; a++) if (P.tipo[P.lista[o][a]] === T.aer) k++; for (const e of P.edis[o]) if (P.tipo[e] === T.anti && P.obra[e] >= 1) k += 3; f.nav *= Math.max(0.15, 1 - 0.14 * k); f.at -= 1.4 * v.aire; }   // el Antitanque sirve para volverlo Antiaéreo, con pocos alcanza; y si el otro ya tiene con qué bajarlas, naves no
    const vuelan = m.aire && v.aire > 0.12; if (vuelan) { f.at += (nada ? 5 : 2) * v.aire; f.fus += 4 * v.aire; f.tan *= 1 - 0.6 * v.aire; f.art *= 1 - v.aire; }   // contra las naves sólo sirve lo que tira para arriba
    for (const k in M) { if (!this.tiene(k)) continue; d[k] = this.dato(k); q[k] = M[k] * (m.gusta?.[k] ?? 1) * (1 + (m.lee ?? 1) * ((f[k] ?? this.como(f, d[k])) - 1)); s += q[k]; } for (const k in n) if (UNI[k].arma && !UNI[k].mar) tot += n[k] * UNI[k].val; this.quiere = {};
    for (const k in q) { this.quiere[k] = q[k] / s; if (this.que(k, false).length) r[k] = ((q[k] / s) * tot - this.tengo(k, d[k])) / Math.sqrt(d[k].val) + (S.r.c > 500 && d[k].c ? 5 : 0); }
    if (this.tr.congente) { let pie = 0, rueda = 0; for (const k in n) if (UNI[k].arma && !UNI[k].mar) { if (UNI[k].bl === 'inf') pie += n[k]; else rueda += n[k]; } if (pie < this.tr.congente * rueda) for (const k in r) if (d[k].L.some((u) => UNI[u].bl === 'inf')) r[k] += 400; }   // contra ésta los vehículos no van sin gente
    if (this.abre('art') && (n.art ?? 0) < (this.nivel < 2 ? 1 : 4 + 2 * this.vieja) && this.hace('art') && this.mayoria && P.pesa(b) > P.pesa(o) && !vuelan) r.art = 900;   // va ganando: lo que sigue es un sitio, y eso lo hace la artillería
    const u = this.quiereUnica(); if (u && this.hace(u)) r[u] = 600;            // la suya, antes que la mezcla: cuánta quiere ya lo midió `quiereUnica`
    if (P.conLey) { for (const k of Cabeza.quiere(this)) r[k] = 590; if (!n.exp && this.hace('exp') && P.t > 300 && Cabeza.sospecha(this)) r.exp = Math.max(r.exp ?? 0, 500); }   // y contra el que esconde nidos, siempre uno que vaya adelante
    if (this.abre('bes') && !n.bes && this.hace('bes')) r.bes = 1e3; if (this.mar !== null) this.mar.contra(r); return r;
  }
  /**
   * La única de su ley (`ia.unica`): la clave, si ahora quiere otra, o null. `cuantas`: un número, uno por etapa, o `(E) => cuántas`, para «una cada tres Tanques» · `desde`: desde qué segundo · `parte`: que lo que valen las suyas, con ésta, no pase de esa parte de toda la tropa.
   * La que sale de una cola la encarga el general solo. La que sale con un verbo la pide `ia.gesto`, y pregunta acá si es hora; `ia.guarda` le junta la plata.
   */
  quiereUnica() {
    const P = this.P, U = P.conLey && this.unica ? this.ley.ia.unica : null; if (!U || P.t < (U.desde ?? 0)) return null; const et = P.eco[this.bando].et, c = this.ley.cosa(P, this.bando, U.k); if (!c || et < c.et) return null;
    const trae = this.ley.suyas[U.k].salen ?? 1, ya = (this.n[U.k] ?? 0) + trae, n = typeof U.cuantas === 'function' ? U.cuantas(this) : Array.isArray(U.cuantas) ? U.cuantas[et - 1] : U.cuantas, v = UNI[U.k].val; if (!(ya <= n)) return null;
    let tot = trae * v; for (const k in this.n) if (UNI[k].arma && !UNI[k].mar) tot += this.n[k] * UNI[k].val; return ya * v <= (U.parte ?? 1) * tot ? U.k : null;
  }
  /** Contra qué sirve lo que no está en la tabla: lo que sale, cada uno por lo que tira y según lo que vale. */
  como(f, { L }) { let v = 0, s = 0; for (const u of L) if (UNI[u].arma) { v += (f[u] ?? f[COMO(UNI[u])]) * UNI[u].val; s += UNI[u].val; } return s ? v / s : 1; }

  /* ------------------------------------------------------------ el general */
  /** Alguien se metió en la base: dónde, y si conviene salirle. */
  miraAlarma() {
    const P = this.P, b = this.bando, o = 1 - b; let al = -1, md = 80; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!F.arma[P.tipo[i]] || F.red[P.tipo[i]] === BARCO || lejos(P.x[i], P.z[i], this.B.x, this.B.z) > 190) continue; for (const e of P.edis[b]) { if (P.tipo[e] === PUE || P.tipo[e] === MONTE || !this.enCasa(P.x[e], P.z[e])) continue; const d = alBorde(P, e, P.x[i], P.z[i]); if (d < md) { md = d; al = i; } } }
    this.alarma = al < 0 ? null : { x: P.x[al], z: P.z[al], p: P.pesa(o, P.x[al], P.z[al], 85), aire: this.aire(o, P.x[al], P.z[al], 85) }; if (al < 0) return; const { x, z } = this.alarma; let r = this.muro(b, x, z, 45) * 0.7; for (const i of this.ej) if (!this.de.get(i)?.sq) r += this.vale(i); this.sale1 = r > 0.8 * P.pesa(o, x, z, 70);
  }
  pelea() {
    const P = this.P, b = this.bando; for (const [i, u] of this.de) if (!P.vivo[i] || P.gen[i] !== u.gen) this.de.delete(i); for (const i of this.ej) if (!this.de.has(i)) this.de.set(i, { gen: P.gen[i], sq: null, lleg: false, cura: -1, o: '', t: -99 });
    for (const q of this.sqs) this.junta(q); if (P.t >= this.tGen) { this.tGen = P.t + this.m.atento; this.general(); Guarda.reparte(this); for (const q of this.sqs) this.junta(q); }
    if (this.punta) this.cuidaPunta(); Guarda.cuida(this); Guarda.apunta(this); if (P.huecos.length) Cabeza.guarnece(this);
    for (const q of this.sqs) this.lleva(q); this.reserva(); if (this.mar !== null) this.mar.flota();
  }
  /** Quiénes son de un grupo y dónde está: el medio de los que ya llegaron. */
  junta(q) {
    const P = this.P; q.ids = this.ej.filter((i) => { const u = this.de.get(i); return u.sq === q && u.cura < 0; }); const C = q.ids.filter((i) => this.de.get(i).lleg), L = C.length ? C : q.ids; if (!L.length) return; q.cx = q.cz = 0; for (const i of L) { q.cx += P.x[i] / L.length; q.cz += P.z[i] / L.length; }
  }
  /** Cuánta plata de la tropa `L` se va, más o menos, si se mete abajo de los cañones a voltear el edificio `c`: lo que tarda en caer por lo que tiran él y las defensas de al lado. */
  sangre(L, c) {
    const P = this.P, u = P.tipo[c]; let pega = 0, vida = 0, plata = 0, tiran = 0; for (const i of L) { const t = P.tipo[i]; if (SUELTA(t)) continue; pega += (F.dmg[t] * F.contra[t][u]) / F.cd[t]; vida += P.hp[i]; plata += this.vale(i); } if (!pega) return 1e9;
    for (const e of Guarda.conLugares(P, 1 - this.bando, this)) { const t = P.tipo[e]; if (F.arma[t] && !F.alMar[t] && t !== PUE && P.obra[e] >= 1 && lejos(P.x[e], P.z[e], P.x[c], P.z[c]) < 55) tiran += (F.dmg[t] * F.contra[t][T.tan]) / F.cd[t]; } return ((P.hp[c] / pega) * tiran * plata) / vida;
  }
  /** Cuánto hace falta para ganar en un lugar: la tropa que hay, parte de la que puede llegar, y las defensas. Si el lugar queda del otro lado del agua y se llega cruzando, más (`mar.caro`). */
  hayQue(x, z, R = 90) { const P = this.P, o = 1 - this.bando, c = P.pesa(o, x, z, R), v = this.m.ojo * (c + (R === 90 ? this.m.previsor * Math.max(0, P.pesa(o, x, z, 200) - c) : 0) + this.muro(o, x, z, 70)); return R === 90 && this.mar !== null ? this.mar.caro(x, z, v) : v; }
  /** Con qué Centro del otro conviene empezar: el que tenga menos alrededor, y a mano. El de al lado del pueblo suele ser el más duro: lo cuidan el pueblo y sus defensas. */
  suCentro(x, z) { const P = this.P, o = 1 - this.bando; let m = null, w = 1e9; for (const e of P.edis[o]) if (F.casa[P.tipo[e]] && P.obra[e] >= 1 && !this.vedado(P.x[e], P.z[e])) { const muro = this.muro(o, P.x[e], P.z[e], 100), h = (muro + 0.5 * P.pesa(o, P.x[e], P.z[e], 100) + 500) * (0.4 + (0.6 * P.hp[e]) / P.hpMax[e]) * (1 + lejos(P.x[e], P.z[e], x, z) / 500); if (h < w) { w = h; m = { x: P.x[e], z: P.z[e], casa: 1, c: e, gen: P.gen[e], muro }; } } return m; }
  va(q, T, v) { if (!T.cuida && this.vedado(T.x, T.z)) return this.aguanta(q, q.cx, q.cz); q.st = 'va'; q.T = T; q.v0 = v; q.t0 = this.P.t; q.cerca = false; }
  aguanta(q, x, z) { q.st = 'aguanta'; q.T = null; q.x = x; q.z = z; }
  disuelve(j) { for (const i of this.sqs[j].ids) { const u = this.de.get(i); u.sq = this.main; u.lleg = false; u.o = ''; } this.sqs.splice(j, 1); }

  general() {
    const P = this.P, b = this.bando, o = 1 - b, t = P.t, m = this.m, M = this.main, S = P.eco[b], B = this.B, U = this.de, V = (L) => this.suma(L), OB = P.mapa.bases[o], casa = { x: B.x + this.ax * 42, z: B.z + this.az * 42 };
    if (P.conLey) { this.tr = { ...NADIE_MAS, ...P.ley[o].trato(P, o) }; const C = Cabeza.estorban(P, o); if (C.length) this.tr.estorba = [...this.tr.estorba, ...C];   // la ley puede decir sólo lo que cambia
      for (const q of this.sqs) this.terco(q); }
    // lo averiado se vuelve a curar, si hay dónde
    if (m.salva) for (const i of this.ej) { const u = U.get(i); if (u.cura >= 0 || F.precio[P.tipo[i]] < 100 || P.hp[i] >= P.hpMax[i] * m.salva) continue; let c = -1, w = 260 * 260; for (const e of P.edis[b]) if ((P.tipo[e] === PUE || P.tipo[e] === CENTRO) && P.obra[e] >= 1 && !(this.allende(e) && F.clase[P.tipo[i]] < 2 && (this.islas.has(e) || lejos(P.x[i], P.z[i], P.x[e], P.z[e]) > 60))) { const d = Cuentas.cuad(P.x[e] - P.x[i]) + Cuentas.cuad(P.z[e] - P.z[i]); if (d < w && !P.pesa(o, P.x[e], P.z[e], 70)) { w = d; c = e; } } if (c >= 0 && w > 900) { u.cura = c; u.sq = null; u.lleg = false; u.o = ''; } }
    for (const q of this.sqs) this.junta(q); const res = this.ej.filter((i) => { const u = U.get(i); return !u.sq && u.cura < 0; }), nucleo = (q) => { const C = q.ids.filter((i) => U.get(i).lleg); return C.length ? C : q.ids; };
    const mios = P.pueblos.filter((p) => P.bando[p] === b), fuera = this.afuera(true), adel = (p) => this.adel(P.x[p], P.z[p]), vG = V(nucleo(M)) + (this.punta ? V(this.punta.ids) : 0);
    // si el otro tiene mucho más, no se sale a perder de a uno: se espera al lado del Centro y se junta. Y si el otro casi no tiene tropa, se lo castiga
    const todo = V(this.ej), otra = P.pesa(o), apuro = P.eco[o].dom > m.nervio, flaco = (this.flaco = !apuro && todo < otra * (m.flaco * (1 - 0.5 * this.vieja) + (this.flaco ? m.vuelve : 0)) && otra > 500 && !(m.base0 && t < 600)), prisa = (m.base0 && t > m.base0 && t < (m.base1 ?? 510)) || (this.nivel > 1 && t > 270 && t < 900 && todo > GENERAL.castiga * otra && todo > 450);
    // los refuerzos salen de a tandas
    // contra naves en casa no vuelve el grueso: se queda (o vuelve) lo justo de lo que tira para arriba, y el resto sigue en lo suyo
    const vuela = this.alarma?.aire ?? 0; if (vuela) { const sirve = (i) => ARRIBA(P.tipo[i]); let v = V(res.filter(sirve)); for (const i of M.ids.filter(sirve).sort((x, y) => this.dista(x, this.alarma) - this.dista(y, this.alarma) || x - y)) { if (v > 1.2 * vuela) break; const u = U.get(i); u.sq = null; u.lleg = false; u.o = ''; v += this.vale(i); } for (let j = res.length - 1; j >= 0; j--) if (sirve(res[j])) res.splice(j, 1); }
    if (t >= m.sale && !(this.alarma && this.alarma.p - vuela > Math.max(MOLESTA, 0.3 * (vG + V(res)))) && res.length && !(m.parte && vG > m.parte * V(this.ej)) && (V(res) >= (S.et > 1 ? 560 : 240) || t > this.tRef)) { const sola = !M.ids.length; for (const i of res) { const u = U.get(i); u.sq = M; u.lleg = sola; u.o = ''; } if (sola && M.st !== 'huye') this.aguanta(M, casa.x, casa.z); res.length = 0; this.tRef = t + (S.et > 1 ? 75 : 40); this.junta(M); }
    const refugio = (de) => { let q = casa, a = -1e9; if (flaco) return casa; for (const p of fuera) { const d = this.adel(p.x, p.z); if ((de === undefined || d < de - 80) && d > a && P.pesa(o, p.x, p.z, 100) < 0.8 * (vG + 150)) { a = d; q = { x: p.x + this.ax * 14, z: p.z + this.az * 14 }; } } return q; };
    /* partidas: grupos chicos que toman lo flojo o cazan obreros */
    for (let j = this.sqs.length - 1; j > 0; j--) {
      const q = this.sqs[j], v = V(q.ids); if (q === this.punta) continue; if (!q.ids.length) { this.sqs.splice(j, 1); continue; } if (q.n === 'puesto') { if (!this.tr.deja || P.bando[q.pt] !== b) this.disuelve(j); continue; } if (q.n === 'pisa') { if (t >= q.hasta || this.hayQue(q.cx, q.cz, 45) > 1.2 * v || !this.tr.manda.some((m) => m.id === undefined && lejos(m.x, m.z, q.x, q.z) < 4)) this.disuelve(j); continue; } if (q.n === 'faro') { if (!this.mar.sigue(q)) this.disuelve(j); continue; } if (q.n === 'mar') { if (!this.mar.cazan(q)) this.disuelve(j); continue; } const malo = this.hayQue(q.cx, q.cz, 75);
      if (q.n === 'caza') { if (malo > v * 1.5 || t > q.t0 + 75) { this.disuelve(j); this.tCaza = t + 70; continue; } const T = this.presa(v, q); if (T) { q.T = T; q.st = 'va'; } else { this.disuelve(j); this.tCaza = t + 50; } continue; }
      if (malo > v * 1.6 || (q.T?.hasta && t > q.T.hasta) || (q.T?.cuida && (t > q.t0 + 70 || !this.aire(o, q.T.x, q.T.z, 100)))) { this.disuelve(j); continue; } if (q.T?.pt !== undefined && P.bando[q.T.pt] === b) { if (this.mar !== null && this.mar.guarda(q)) continue; const G = m.visita ? null : this.flojo(q.cx, q.cz, v); if (G && (q.ids.length > 1 || P.tipo[q.ids[0]] === T.exp || adel(G.pt) < m.lejos * this.largo)) this.va(q, G, v); else this.disuelve(j); }
    }
    this.junta(M); const L = M.ids, total = vG + V(res);
    if (flaco && M.st === 'va' && !M.T.cuida) this.huye(M, casa);
    if (m.caza && !this.punta && t > this.tCaza && t > 150 && M.st !== 'huye' && !(this.alarma?.p > MOLESTA) && !this.sqs.some((q) => q.n === 'caza')) {
      const C = L.filter((i) => (P.tipo[i] === T.exp || P.tipo[i] === T.nav) && U.get(i).lleg && P.hp[i] > P.hpMax[i] * 0.6).slice(0, 3), v = V(C); if (C.length && v < 0.5 * total) { const G = this.presa(v, null); if (G && this.z.num() < m.caza) this.aparte('caza', C, G, v); else this.tCaza = t + 15; }
    }
    if (P.conLey && !this.punta && M.st !== 'huye' && !(this.alarma?.p > MOLESTA)) this.reparos(L);
    if (!this.punta && this.sqs.filter((q) => q.n !== 'puesto' && q.n !== 'faro' && q.n !== 'mar').length - 1 < m.npar && L.length > 4 && M.st !== 'huye') {
      const G = this.flojo(M.cx, M.cz, total * 0.35); if (G && !(M.T?.pt === G.pt)) { const falta = Math.max(120, 1.4 * this.hayQue(G.x, G.z)), C = L.filter((i) => P.tipo[i] !== T.bes && P.tipo[i] !== T.art && U.get(i).sq === M).sort((x, y) => this.dista(x, G) / F.v[P.tipo[x]] - this.dista(y, G) / F.v[P.tipo[y]] || x - y), van = []; let v = 0; for (const i of C) { if (v >= falta) break; van.push(i); v += this.vale(i); } if (v >= falta && v < 0.45 * total) this.aparte('partida', van, G, v); }
    }
    // al abrirse los pueblos, uno solo por cada pueblo vacío de este lado: tomarlos no pide más, y el que manda a todos juntos a uno le regala los otros. A los que quedan a mitad de camino, de a dos: ahí va también el otro, y uno contra uno es tirar una moneda
    if (m.toma && t < 330 && !(this.alarma?.p > MOLESTA)) for (;;) {
      const van = new Set(this.sqs.map((q) => q.T?.pt).filter((p) => p !== undefined)); if (mios.length + [...van].filter((p) => P.bando[p] !== b).length >= m.toma) break; let g = -1, w = 1e9;
      for (const p of P.pueblos) if (P.bando[p] === 2 && !van.has(p) && this.queda(p) && P.pesa(o, P.x[p], P.z[p], 70) < 70) { const d = lejos(P.x[p], P.z[p], B.x, B.z); if (d < w) { w = d; g = p; } } if (g < 0) break;
      const C = this.ej.filter((i) => { const u = U.get(i); return (!u.sq || u.sq === M) && u.cura < 0 && P.tipo[i] !== T.tan; }).sort((x, y) => this.dista(x, this.aPueblo(g)) / Cuentas.cuad(F.v[P.tipo[x]]) - this.dista(y, this.aPueblo(g)) / Cuentas.cuad(F.v[P.tipo[y]]) || x - y), n = adel(g) > m.lejos * this.largo && P.tipo[C[0]] !== T.exp ? 2 : 1; if (C.length < n) break; this.aparte('partida', C.slice(0, n), this.aPueblo(g), V(C.slice(0, n)));
    }
    if (m.visita && t > Math.max(m.visita0, this.tVis) && this.sqs.length < 2 && !(this.alarma?.p > MOLESTA) && !this.vaDeVisita(mios)) this.tVis = t + 30;
    if (this.islas.size) this.vuelan(M); else if (this.mar !== null) this.mar.alFaro(M, total);
    this.junta(M); this.grueso({ vG, res, casa, refugio, flaco, prisa, apuro, mios, adel, OB, S });
  }
  /** El Fácil sale de a dos o tres cada tantos minutos, tenga la tropa que tenga: va por el pueblo que menos le cueste y, si no hay ninguno, por algo suelto del otro o a asomarse a su base. Antes, con menos tropa que el otro no salía más, y el que recién empieza se pasaba la partida sin ver a nadie. */
  vaDeVisita(mios) {
    const P = this.P, t = P.t, m = this.m, M = this.main, C = this.ej.filter((i) => { const u = this.de.get(i); return (!u.sq || u.sq === M) && u.cura < 0 && P.tipo[i] !== ART && P.tipo[i] !== T.bes && P.hp[i] > 0.6 * P.hpMax[i]; }), n = Math.min(3, Math.ceil(C.length * 0.6)); if (n < 2 || this.ej.length < this.tope - 1 || M.st === 'va') return false;
    const cerca = (G) => C.sort((x, y) => this.dista(x, G) - this.dista(y, G) || x - y).slice(0, n); let G = null, w = 0; if (mios.length < this.topePueblos) for (const p of P.pueblos) if (P.bando[p] !== this.bando && this.queda(p)) { const v = this.suma(cerca(this.aPueblo(p))), h = this.hayQue(P.x[p], P.z[p]), f = 1 / (1 + lejos(P.x[p], P.z[p], this.B.x, this.B.z) / 200) / (1 + h / 300); if (h < 1.5 * v && f > w) { w = f; G = this.aPueblo(p); } }
    if (!G) { const O = this.suCentro(this.B.x, this.B.z); if (!O) return false; const l = lejos(O.x, O.z, this.B.x, this.B.z) || 1; G = this.suelto(this.suma(cerca(O)), this.B.x, this.B.z) ?? { x: O.x + ((this.B.x - O.x) / l) * 85, z: O.z + ((this.B.z - O.z) / l) * 85 }; }
    const L = cerca(G); G.hasta = t + 130; this.aparte('partida', L, G, this.suma(L)); this.tVis = t + m.visita; return true;
  }
  /** Unas pocas naves sobre algo que está lejos de casa: van los justos de los que tiran para arriba, no el grueso entero. */
  arriba(x, z, vuela) {
    const M = this.main, L = []; if (this.sqs.some((q) => q.T?.cuida && q !== M)) return; let v = 0; for (const i of M.ids.filter((i) => ARRIBA(this.P.tipo[i])).sort((p, q) => this.dista(p, { x, z }) - this.dista(q, { x, z }) || p - q)) { if (v > 1.2 * vuela) break; L.push(i); v += this.vale(i); } if (v > 0.7 * vuela) { this.aparte('partida', L, { x, z, cuida: 1 }, v); this.junta(M); }
  }
  /** Lo que pide la ley del otro (`trato.deja` y `trato.manda`): uno a pie parado al lado de cada pueblo propio, y unos pocos atrás de lo que haya que correr ya. Salen del grueso, los que están más a mano. */
  reparos(L) {
    const P = this.P, t = P.t, sirven = (d, k) => L.filter((i) => { const u = this.de.get(i); return u.sq === this.main && u.cura < 0 && P.tipo[i] !== ART && P.tipo[i] !== T.bes && (!k || F.inf[P.tipo[i]]); }).sort((i, j) => this.dista(i, d) - this.dista(j, d) || i - j);
    if (this.tr.deja) for (const p of P.pueblos) if (P.bando[p] === this.bando && !this.islas.has(p) && !((this.puestos[p] ?? 0) > t) && this.sqs.filter((q) => q.pt === p).length < this.tr.deja) {
      const d = { x: P.x[p] + this.ax * 13, z: P.z[p] + this.az * 13 }, C = sirven(d, 1); if (C.length < 3) break; const q = grupo('puesto'); q.pt = p; Object.assign(this.de.get(C[0]), { sq: q, lleg: true, o: '' }); this.sqs.push(q); this.aguanta(q, d.x, d.z); this.puestos[p] = t + PUESTO;
    }
    for (const m of this.tr.manda) if (m.id === undefined) this.pisa(m, sirven);
    for (const { id, n } of this.tr.manda) { if (id === undefined || !P.vivo[id] || P.fuera[id] || this.sqs.some((q) => q.n === 'caza')) continue; const d = { x: P.x[id], z: P.z[id] }, C = sirven(d).slice(0, n), v = this.suma(C); if (C.length === n && this.hayQue(d.x, d.z, 55) < v) this.aparte('caza', C, { ...d, presa: id, gen: P.gen[id] }, v); }
  }
  /** `trato.manda` con un punto: van los que estén más a mano, si ahí no hay con quién perder, y se quedan encima hasta esa hora. Uno solo de estos grupos por punto. */
  pisa({ x, z, n = 1, con = '', r = TAPA.r, hasta = 0 }, sirven) {
    const P = this.P, t = P.t; if ((hasta && t >= hasta) || this.sqs.some((q) => q.n === 'pisa' && lejos(q.x, q.z, x, z) < r + 1)) return;
    const C = sirven({ x, z }, con === 'pie').filter((i) => con !== 'rueda' || (F.clase[P.tipo[i]] === 1 && P.tipo[i] !== T.bes)).slice(0, n); if (C.length < n || this.hayQue(x, z, 45) > 0.8 * this.suma(C)) return;
    const q = grupo('pisa'); q.hasta = hasta || t + TAPA.dura; for (const i of C) Object.assign(this.de.get(i), { sq: q, lleg: true, o: '' }); this.sqs.push(q); this.aguanta(q, x, z); this.junta(q); this.hizo.pisa = (this.hizo.pisa ?? 0) + 1;
  }
  /** A un pueblo al que no se llega caminando van las Naves del grueso, hasta tres y solas. El resto ni lo mira (`queda`): quedaba parado en la playa toda la partida. */
  vuelan(M) {
    const P = this.P, L = M.ids.filter((i) => P.tipo[i] === T.nav && P.hp[i] > 0.6 * P.hpMax[i]).slice(0, 3), v = this.suma(L); if (L.length < 2) return;
    for (const p of this.islas) if (P.bando[p] !== this.bando && !this.sqs.some((q) => q.T?.pt === p) && this.hayQue(P.x[p], P.z[p]) < 0.8 * v) { const G = this.aPueblo(p); G.hasta = P.t + 130; return this.aparte('partida', L, G, v); }
  }
  aparte(n, L, T, v) { const q = grupo(n); for (const i of L) { const u = this.de.get(i); u.sq = q; u.lleg = true; u.o = ''; } this.sqs.push(q); this.va(q, T, v); }
  /** Al lado de un pueblo que no avanza (ni se toma, ni pierde vida, ni hay con quién pelear) no se queda para siempre: lo deja y va por otro. */
  terco(q) {
    const P = this.P, p = q.T?.pt; if (q === this.punta) return; if (q.st !== 'va' || p === undefined || P.bando[p] === this.bando) { q.tq = 0; return; } const v = P.toma[p] + ':' + Math.ceil(P.hp[p]); if (q.vq !== v || !q.tq || lejos(q.cx, q.cz, P.x[p], P.z[p]) > 60 || P.pesa(1 - this.bando, P.x[p], P.z[p], 70) > MOLESTA) { q.vq = v; q.tq = P.t; return; }
    if (P.t - q.tq > TERCO) { this.tercos[p] = P.t + ABURRE; q.tq = 0; this.aguanta(q, q.cx, q.cz); }
  }
  /** El otro pega más por un rato (`trato.recula`): el grueso que está ahí se va para atrás, y a esa hora vuelve a lo que estaba haciendo o, si estaba parado, a la pelea. En su propia casa no se va a ningún lado. El Fácil no se da cuenta. */
  recula(M, refugio) {
    const P = this.P, t = P.t, R = this.tr.recula, q = this.vuelvo; if (q && t >= q.hasta) { this.vuelvo = null; if (t < q.hasta + RECULA.vale && M.st !== 'va') { this.va(M, q.T, this.suma(M.ids)); return true; } } if (!R || q || this.nivel < 2 || M.st === 'huye' || lejos(M.cx, M.cz, R.x, R.z) > R.r || this.enCasa(M.cx, M.cz)) return false;
    const a = refugio(), l = lejos(a.x, a.z, M.cx, M.cz) || 1, k = Math.min(1, RECULA.lejos / l); this.vuelvo = { T: M.T ?? { x: R.x, z: R.z }, hasta: R.hasta }; this.huye(M, { x: M.cx + (a.x - M.cx) * k, z: M.cz + (a.z - M.cz) * k }); this.tNo = Math.max(this.tNo, R.hasta); this.hizo.recula = (this.hizo.recula ?? 0) + 1; return true;
  }
  huye(q, a) { q.st = 'huye'; q.x = a.x; q.z = a.z; q.t0 = this.P.t; q.T = null; }

  /** Lo que hace el grueso: correr, defender la casa, terminar lo que empezó, ayudar a lo propio, ir a la base del otro o al pueblo que más conviene. */
  grueso({ vG, res, casa, refugio, flaco, prisa, apuro, mios, adel, OB, S }) {
    const P = this.P, b = this.bando, o = 1 - b, t = P.t, m = this.m, M = this.main, L = M.ids, V = (l) => this.suma(l); if (!L.length) return; const { cx, cz } = M, T5 = P.pueblos; let mal = this.hayQue(cx, cz, 85) - (M.sitia ? 0.8 * m.ojo * this.muro(o, cx, cz, 70) : 0); if (this.punta) mal = Math.max(mal, this.hayQue(this.punta.cx, this.punta.cz, 85));
    if (M.st === 'huye') { if (t > M.t0 + 28 || lejos(M.x, M.z, cx, cz) < 40) { this.aguanta(M, M.x, M.z); this.tEsp = t; } return; }
    if (this.recula(M, refugio)) return;
    if (this.alarma) {
      const { x, z, aire } = this.alarma, p = P.pesa(o, x, z, 85) - aire;
      if (p > 220 && p > V(res) * 0.8 && vG + V(res) + 0.6 * this.muro(b, x, z, 60) < 0.85 * p) { if (!(M.st === 'aguanta' && M.dentro)) { this.aguanta(M, this.B.x + this.ax * 16, this.B.z + this.az * 16); M.dentro = true; } return; } M.dentro = false;
      if (p > 220 && p > V(res) * 0.8 && !M.T?.cuida && !(M.T?.casa && vG > 1.5 * p)) return this.va(M, { x, z, cuida: 1 }, vG);
    }
    if (M.st === 'va') {
      const G = M.T; if (G.cuida) { if (!P.pesa(o, G.x, G.z, 90) || t > M.t0 + 55) { const r = refugio(); this.aguanta(M, r.x, r.z); this.tEsp = t; } return; }
      // cuanto menos le queda al Centro que están volteando, más aguantan: irse con la pared por caer es regalar lo que costó
      let firme = 1 - 0.4 * this.vieja; if (G.casa) for (const e of P.edis[o]) if (F.casa[P.tipo[e]] && lejos(P.x[e], P.z[e], cx, cz) < 85) firme *= 0.3 + (0.7 * P.hp[e]) / P.hpMax[e];
      if (vG < mal * firme * (G.prisa ? 0.5 : G.casa ? m.firme : m.corre) || (vG < M.v0 * 0.5 && vG < mal * firme * 0.85)) { this.huye(M, refugio(this.adel(cx, cz))); this.tNo = t + 60; return; }
      if (G.c !== undefined && !(P.vivo[G.c] && P.gen[G.c] === G.gen)) this.aguanta(M, cx, cz);   // cayó ese Centro: lo que sigue se decide de nuevo, con lo que quedó
      else if (G.pt !== undefined && P.bando[G.pt] === b) { this.aguanta(M, P.x[G.pt] + this.ax * 14, P.z[G.pt] + this.az * 14); this.tEsp = t; } else if (G.prisa && ((!prisa && !G.corta) || t > M.t0 + (G.corta ? 110 : 200) || !P.edis[o].some((e) => P.tipo[e] !== PUE && lejos(P.x[e], P.z[e], G.x, G.z) < 80))) this.aguanta(M, cx, cz); else return;
    }
    const Ce = this.suCentro(cx, cz) ?? { x: OB.x, z: OB.z, casa: 1, muro: 0 }, muro = Ce.muro, W = m.ojo * P.pesa(o); if (vG > GENERAL.remata * (W + CASA * muro) && vG > 0.6 * V(L) && !M.T) return this.va(M, Ce, vG);   // le sobra con qué: a terminar
    // algo propio en apuros y a tiro: ayudarlo
    let au = null, ap = 0; for (const { x, z } of [...P.edis[b].filter((e) => (P.tipo[e] === PUE || !this.enCasa(P.x[e], P.z[e])) && P.tipo[e] !== MONTE && !this.allende(e)).map((e) => ({ x: P.x[e], z: P.z[e] })), ...this.lugaresDeLey]) { if (flaco && this.adel(x, z) > 150) continue; const vuela = this.aire(o, x, z, 85), v = P.pesa(o, x, z, 85) - (vuela < 0.35 * vG ? vuela : 0); if (vuela && vuela < 0.35 * vG && v <= MOLESTA) this.arriba(x, z, vuela); if (v > MOLESTA && v > ap && vG + 0.7 * this.muro(b, x, z, 50) > (flaco ? 1.1 : 0.9) * this.hayQue(x, z)) { ap = v; au = { x, z, cuida: 1 }; } } if (au && lejos(au.x, au.z, cx, cz) > 55) return this.va(M, au, vG);
    M.dentro = false; const front = refugio(); if (lejos(front.x, front.z, M.x, M.z) > 30) { M.x = front.x; M.z = front.z; }
    if (apuro) { let g = -1, w = 1e9; for (const p of T5) { if (!this.queda(p)) continue; const h = (this.lejanas !== null && this.lejanas.has(p) ? this.mar.pide(p) : this.hayQue(P.x[p], P.z[p])) + lejos(P.x[p], P.z[p], cx, cz); if (h < w) { w = h; g = p; } } if (g >= 0) { const G = this.aPueblo(g); if (this.allende(g)) G.apuro = true; return this.va(M, G, vG); } }   // el otro tiene los cinco pueblos y se acaba el tiempo: al más flojo, con lo que haya
    if (t < this.tNo || flaco || t < this.tr.esperaHasta) return; const juntos = vG > 0.72 * V(L);        // no sale a lo grande hasta que llegaron casi todos
    if (prisa && juntos) {                                                     // apurar: a los obreros y a lo blando, primero al puesto de afuera y después a la base
      let g = null, br = m.pideBase ?? 1; const mira = (x, z, k) => { const r = (vG / (P.pesa(o, x, z, 110) * m.ojo + 0.8 * this.muro(o, x, z, 80) + 60)) * k; if (r > br) { br = r; g = { x, z, casa: 1, prisa: 1 }; } };
      for (const s of this.sitios) if (s.pt >= 0 && P.edis[o].some((e) => P.tipo[e] !== PUE && lejos(P.x[e], P.z[e], s.x, s.z) < 45)) mira(s.x, s.z, 1.3); mira(OB.x, OB.z, 1); if (g) return this.va(M, g, vG);
    }
    // a una base cuidada no se va sin artillería, si se la puede hacer: se espera, pero no para siempre
    const conArt = !this.abre('art') || Ce.muro < 700 || W < 0.25 * vG || L.filter((i) => P.tipo[i] === ART).length > 1; if (conArt) this.sinArt = t; const listos = conArt || t - (this.sinArt ??= t) > 150;
    // el que ya tiene cuatro de los cinco va por el que falta: con todos en la mano, cinco minutos de aguantar terminan la partida, y salen más baratos que voltear un Centro. Y mientras corre esa cuenta, el que tiene que venir es el otro
    if (m.quinto && t > DOMINIO.desde - 200) {
      if (P.eco[b].dom > 0 && vG < GENERAL.sobra * (W + CASA * muro)) return; if (mios.length === T5.length - 1) { const p = T5.find((q) => P.bando[q] !== b); if (this.queda(p) && vG / (this.hayQue(P.x[p], P.z[p]) + 80) > m.quinto && !(this.allende(p) && vG <= this.mar.pide(p))) return this.va(M, this.aPueblo(p), vG); }
    }
    // la base enemiga: con la mayoría de los pueblos y con qué, o cuando ya no queda más por juntar
    const lleno = S.pob >= S.techo - 5 - (S.et >= 4 && this.tiene('bes') ? UNI.bes.pob : 0);
    if (this.mayoria && juntos && listos) { const pide = m.pideBase * (1 - 0.35 * this.vieja) * (P.pesa(o, Ce.x, Ce.z, 240) * m.ojo + CASA * muro); if (vG > pide || vG > GENERAL.sobra * (W + CASA * muro) || (lleno && (t > m.apuro || S.r.c + S.r.h + S.r.l > 1400) && vG > (0.65 - 0.25 * this.vieja) * pide)) return this.va(M, Ce, vG); }
    // el pueblo que más conviene
    if (mios.length >= this.topePueblos) return; let bl = -1, mr = 0, w = 0; for (const p of T5) if (P.bando[p] !== b && this.alGrueso(p)) { const h = this.hayQue(P.x[p], P.z[p]), r = vG / (h + 80), f = (Math.min(r, 3) / (1 + lejos(P.x[p], P.z[p], cx, cz) / 200)) * (1 - (0.15 * Math.abs(adel(p) - this.largo / 2)) / 200); if (r > m.pide && f > w) { w = f; bl = p; } if (r > mr) mr = r; }
    // no hay pueblo que convenga: una salida corta contra lo que el otro tiene más suelto (un Depósito, unas Huertas, los obreros que andan por ahí). No hace falta tener la mayoría de los pueblos para ir a molestarlo
    if (bl < 0 && juntos && vG > 350 && t > 300 && t - Math.max(this.tEsp, this.tCorta) > m.corta) { this.tCorta = t; const G = this.suelto(vG, cx, cz); if (G) return this.va(M, G, vG); }
    if (bl < 0 && t - this.tEsp > m.paciencia && (lleno || mr > 0.8)) { for (const p of T5) if (P.bando[p] !== b && this.alGrueso(p) && vG / (this.hayQue(P.x[p], P.z[p]) + 80) >= mr * 0.999) bl = p; this.tEsp = t; }
    if (bl >= 0) this.va(M, this.aPueblo(bl), vG);
  }
  /** Lo del otro que está más lejos de sus cañones y de su tropa, contando lo que cuesta llegar. */
  suelto(v, x, z) {
    const P = this.P, o = 1 - this.bando; let m = null, w = 0; for (const e of P.edis[o]) { const t = P.tipo[e]; if (t === PUE || F.casa[t] || F.def[t] || (this.mar !== null && this.mar.isla(P.x[e], P.z[e]))) continue; const h = this.hayQue(P.x[e], P.z[e], 105); if (h * 1.3 > v) continue; const f = (t === T.deposito ? 1.4 : t === T.huerta ? 1.2 : 0.8) / (1 + lejos(P.x[e], P.z[e], x, z) / 250) / (1 + h / 400); if (f > w) { w = f; m = e; } }
    let x1 = P.x[m], z1 = P.z[m]; for (const d of this.duele(false)) { const h = this.hayQue(d.x, d.z, 105); if (h * 1.3 > v) continue; const f = d.vale / (1 + lejos(d.x, d.z, x, z) / 250) / (1 + h / 400); if (f > w) { w = f; m = d.id; x1 = d.x; z1 = d.z; } }
    return m === null ? null : { x: x1, z: z1, casa: 1, prisa: 1, corta: 1 };
  }
  /** Por dónde le duele al otro, según su propia ley: lo que se mueve (un carguero, para la caza) o lo que está quieto (para la salida corta). `vale`: 1, como un edificio cualquiera; 1,4, como un Depósito. */
  duele(anda) { const P = this.P, o = 1 - this.bando; return P.conLey ? P.ley[o].flanco(P, o).filter((d) => (d.id >= 0 && P.vivo[d.id] === 1 && !F.edif[P.tipo[d.id]]) === anda && !this.vedado(d.x, d.z)) : []; }
  aPueblo(p) { return { pt: p, x: this.P.x[p], z: this.P.z[p] }; }
  /** El pueblo ajeno que se puede tomar con poco. */
  flojo(x, z, v) { const P = this.P; let m = null, w = 0; for (const p of P.pueblos) if (P.bando[p] !== this.bando && this.alGrueso(p) && !this.sqs.some((q) => q.T?.pt === p)) { const h = this.hayQue(P.x[p], P.z[p], 105); if (h * 1.4 > v) continue; const f = 1 / (1 + lejos(P.x[p], P.z[p], x, z) / 150) / (1 + h / 250); if (f > w) { w = f; m = p; } } return m === null ? null : this.aPueblo(m); }
  /** Dónde hay obreros enemigos mal cuidados. */
  presa(v, q) { const P = this.P, o = 1 - this.bando; let m = -1, w = 0; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (P.tipo[i] !== OBR || P.fuera[i] || !P.visto[i] || (this.mar !== null && (P.flota[i] || this.mar.isla(P.x[i], P.z[i])))) continue; const h = this.hayQue(P.x[i], P.z[i], 55); if (h > v * 0.9) continue; const f = 1 / (1 + h / v) / (1 + (q ? lejos(P.x[i], P.z[i], q.cx, q.cz) / 100 : 0)); if (f > w) { w = f; m = i; } }
    for (const d of this.duele(true)) { const h = this.hayQue(d.x, d.z, 55); if (h > v * 0.9 || P.fuera[d.id] || !P.visto[d.id]) continue; const f = d.vale / (1 + h / v) / (1 + (q ? lejos(d.x, d.z, q.cx, q.cz) / 100 : 0)); if (f > w) { w = f; m = d.id; } } return m < 0 ? null : { x: P.x[m], z: P.z[m], presa: m, gen: P.gen[m] }; }

  /* ------------------------------------------------------------ por dónde ir */
  /** Lo que cuesta ir derecho de un punto a otro: los metros, más lo que castigan los edificios del otro que tiran al pasar (los que apuntan, sólo para su lado), y lo que la ley del otro hace pagar (`trato.estorba`). */
  tramo(x0, z0, x1, z1) { const P = this.P, l = lejos(x0, z0, x1, z1), n = Math.max(1, Math.ceil(l / 15)); let v = l; for (const e of Guarda.conLugares(P, 1 - this.bando, this)) { const t = P.tipo[e]; if (!F.arma[t] || P.obra[e] < 1) continue; const R = Cuentas.cuad(F.ran[t] + 12), ex = P.x[e], ez = P.z[e], w = F.peso[t] * 0.1; for (let k = 1; k <= n; k++) { const dx = x0 + ((x1 - x0) * k) / n - ex, dz = z0 + ((z1 - z0) * k) / n - ez; if (Cuentas.cuad(dx) + Cuentas.cuad(dz) < R && enArco(P, e, dx, dz)) v += w; } } for (const s of this.tr.estorba) if (entre(s.x, s.z, x0, z0, x1, z1) < s.r) v += s.cuesta; return v; }
  pisable(x, z) { const N = this.P.nav, m = N.medio - 12; if (Math.abs(x) > m || Math.abs(z) > m) return false; const k = N.celdaDe(x, z); return N.libre[1][k] && N.zona[1][k] === N.mayor[1]; }
  /** Derecho, o doblando en un lugar que ahorre pasar por debajo de los cañones. `{ v: lo que cuesta, via: dónde doblar, o null }` */
  ruta(x0, z0, x1, z1) {
    const B = this.B, m = { v: this.tramo(x0, z0, x1, z1), via: null }; if (m.v < lejos(x0, z0, x1, z1) + 60) return m;
    for (let u = 0.15; u < 0.9; u += 0.14) for (let w = -2; w <= 2; w++) { const x = B.x + this.ax * u * this.largo - this.az * w * 62, z = B.z + this.az * u * this.largo + this.ax * w * 62; if (!this.pisable(x, z)) continue; const v = this.tramo(x0, z0, x, z) + this.tramo(x, z, x1, z1) + 15; if (v < m.v * 0.9) { m.v = v; m.via = { x, z }; } } return m;
  }
  /** Por qué lado conviene llegarle a algo cuidado: a `d` metros, fuera del alcance de todo, y que no obligue a pasar por al lado de otra fortaleza. */
  entrada(x0, z0, x, z, d) { let m = null, w = 1e9; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, px = x + Cuentas.cos(a) * d, pz = z + Cuentas.sin(a) * d; if (!this.pisable(px, pz)) continue; const v = this.ruta(x0, z0, px, pz).v + this.tramo(px, pz, x, z) * 0.08; if (v < w) { w = v; m = { x: px, z: pz }; } } return m; }
  /** Pelea de campo: si hay tropa de ellos encima, el grupo entero le va, no los tres que quedaron adelante. Salvo que estén debajo de sus cañones y sean pocos: ahí no se los sigue. A los pocos que corren más que el grupo tampoco: no se los alcanza nunca, y sacan a pasear a la tropa entera. Y a las naves menos: los tanques no les tiran, y corriéndolas dejan atrás a los que sí. */
  encima(q, g) {
    const P = this.P, o = 1 - this.bando, t = P.t; if (q.st === 'huye' || q.T?.presa !== undefined || this.aguardan(q)) return g;
    if (t >= (q.tc ?? 0)) {
      q.tc = t + 2.5; q.firme = false; let v = 0, x = 0, z = 0, vuelan = 0, corren = 0, lejanos = 0; let paso = 0; for (const i of q.ids) paso += (F.v[P.tipo[i]] * 1.3) / q.ids.length; for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a]; if (!F.arma[P.tipo[i]] || F.red[P.tipo[i]] === BARCO || lejos(P.x[i], P.z[i], q.cx, q.cz) > 80) continue; const w = this.vale(i); v += w; x += P.x[i] * w; z += P.z[i] * w; if (P.tipo[i] === T.nav) vuelan += w; if (F.min[P.tipo[i]]) lejanos++; if (F.v[P.tipo[i]] > paso) corren += w; }
      const mio = this.suma(q.ids); if (v < 0.12 * mio || vuelan > 0.5 * v || (corren > 0.5 * v && v < 0.4 * mio) || (x /= v, z /= v, v < 0.6 * mio && this.muro(o, x, z, 50) > 0.15 * mio) || (this.mar !== null && this.mar.mojado(x, z))) q.foco = null; else if (!q.foco || lejos(q.foco.x, q.foco.z, x, z) > 14) q.foco = { x, z }; q.firme = !!q.foco && q.st === 'aguanta' && v > 0.6 * mio && !lejanos && !!this.abrigo(q.x, q.z) && lejos(q.cx, q.cz, q.x, q.z) < 40;   // esperando, y con dónde cubrirse, que vengan ellos
    }
    return q.foco && !q.firme ? { q: 'avanzar', ...q.foco, r: 24 } : g;
  }
  desvia(q, g) {
    if (g.q === 'atacar' || lejos(q.cx, q.cz, g.x, g.z) < 100) return g; const k = `${Math.round(g.x / 20)}:${Math.round(g.z / 20)}`; if (q.ruta !== k) { q.ruta = k; q.via = this.ruta(q.cx, q.cz, g.x, g.z).via; if (q.via && this.tr.estorba.some((s) => entre(s.x, s.z, q.cx, q.cz, g.x, g.z) < s.r)) this.hizo.rodea++; }
    if (q.via && lejos(q.cx, q.cz, q.via.x, q.via.z) > 36) return { q: g.q, r: g.r, x: q.via.x, z: q.via.z }; q.via = null; return this.rompe(q, g) ?? g;
  }
  /** No hay rodeo que valga: si lo que estorba en el camino se puede romper, y sobra con qué, primero eso. */
  rompe(q, g) {
    const P = this.P, o = 1 - this.bando; if (!this.tr.estorba.length || q.st !== 'va' || enTregua(P)) return null; let m = -1, w = ESTORBO.lejos;
    for (const { x, z, r, id } of this.tr.estorba) { if (!(id >= 0) || !P.vivo[id] || P.bando[id] !== o || P.fuera[id] || !(P.visto[id] > 0) || entre(x, z, q.cx, q.cz, g.x, g.z) >= r) continue; const d = lejos(P.x[id], P.z[id], q.cx, q.cz); if (d < w && this.hayQue(P.x[id], P.z[id], 55) < ESTORBO.sobra * this.suma(q.ids)) { w = d; m = id; } }
    if (m < 0) return null; if (q.quita !== m) { q.quita = m; this.hizo.rompe++; } return { q: 'atacar', blanco: m, x: P.x[m], z: P.z[m], r: 1e9 };
  }

  /* ------------------------------------------------------------ entrar por dos lados */
  /** Por cuántos lados conviene entrarle a éste: lo dice su ley (`trato.puntas`), salvo que el general ya venga con lo suyo (`m.puntas`). */
  get puntas() { return this.m.puntas ?? this.tr.puntas; }
  /**
   * El grueso va para algo cuidado: ¿ya es hora de partirse? Devuelve dónde tiene que estar la primera mitad, o null para seguir como siempre. Van juntos hasta cerca, ahí se esperan, y recién entonces se parten:
   * así andan separados lo menos posible. Con artillería para voltear lo que tira no se parte: eso es un sitio, y se hace de un solo lado y de lejos.
   */
  dosLados(q, x, z, d) {
    const P = this.P, G = q.T, o = 1 - this.bando; if (G.prisa) return null; if (lejos(q.cx, q.cz, x, z) > DOS.desde * d + 20 || P.pesa(o, q.cx, q.cz, DOS.solos) > DOS.choca * q.v0) return null;
    const L = q.ids.filter((i) => this.de.get(i).lleg && lejos(P.x[i], P.z[i], q.cx, q.cz) < 48), v = this.suma(L); if (v < 0.85 * this.suma(q.ids) && P.t - (G.tf ??= P.t) < 20) return (G.f ??= { x: q.cx, z: q.cz });
    G.una = true; if (L.length < DOS.gente || v < DOS.vale || (L.filter((i) => P.tipo[i] === ART).length > 1 && P.edis[o].some((e) => F.arma[P.tipo[e]] && P.tipo[e] !== PUE && P.obra[e] >= 1 && lejos(P.x[e], P.z[e], x, z) < 75))) return null;
    const p = this.dosPuntos(q.cx, q.cz, x, z, d, v); if (!p) return null; const van = this.mitad(L, p); if (!van) return null;
    const n = (this.punta = grupo('punta')); n.st = 'va'; n.con = G; n.t0 = G.td = P.t; n.v0 = this.suma(van); G.tj = undefined; G.p = p[0]; G.por = `${Math.round(x)}:${Math.round(z)}`; n.T = { ...G, de: undefined, p: p[1] }; for (const i of van) { const u = this.de.get(i); u.sq = n; u.o = ''; } this.sqs.push(n); this.junta(q); this.junta(n); this.hizo.parte++; return p[0];
  }
  /**
   * Los de la segunda mitad. Lo caro (los tanques) y la artillería van con la primera, hasta la mitad de lo que valen todos; lo demás, con la segunda: cada una anda a un solo paso, y al que se cubre mirando a lo que más vale, la infantería le entra por el costado.
   * De cada clase se parte por donde están, así no se cruzan. null: no hay cómo hacer dos parecidas.
   */
  mitad(L, [a, b]) {
    const P = this.P, w = (i) => P.x[i] * (a.x - b.x) + P.z[i] * (a.z - b.z), C = L.slice().sort((i, j) => (P.tipo[j] === ART) - (P.tipo[i] === ART) || F.precio[P.tipo[j]] - F.precio[P.tipo[i]] || P.tipo[i] - P.tipo[j] || w(j) - w(i) || i - j), todo = this.suma(L), van = []; let una = 0;
    for (const i of C) { const v = this.vale(i); if (P.tipo[i] === ART || una + 0.5 * v < 0.5 * todo) una += v; else van.push(i); } return van.length < 3 || una > 0.65 * todo ? null : van;
  }
  /** Los dos lugares donde se esperan, a `d` metros del blanco: con 105 a 150 grados entre medio, que las dos lleguen casi a la vez, y sin pasar por abajo de los cañones. Se mide caminando: lo que está del otro lado de un arroyo no queda cerca. null si no hay. */
  dosPuntos(cx, cz, x, z, d, v) {
    const P = this.P, N = P.nav, o = 1 - this.bando, D = lejos(cx, cz, x, z), a0 = Cuentas.atan2(cz - z, cx - x), k0 = N.cercana(1, x, z, N.mayor[1]), k1 = N.cercana(1, cx, cz, N.mayor[1]), tiran = P.edis[o].filter((e) => F.arma[P.tipo[e]] && P.obra[e] >= 1); let L = [];
    for (let k = 0; k < 24; k++) {
      const a = a0 + (k * Math.PI) / 12, c = Cuentas.cos(a), s = Cuentas.sin(a), px = x + c * d, pz = z + s * d; if (!this.pisable(px, pz) || !this.pisable(x + c * DOS.cerca, z + s * DOS.cerca) || this.vedado(px, pz)) continue;
      if (tiran.some((e) => lejos(P.x[e], P.z[e], px, pz) < F.ran[P.tipo[e]] + 8) || P.pesa(o, px, pz, 70) > 0.3 * v) continue; L.push({ x: px, z: pz, k, v: 0 });
    }
    N.mide(1, k0, 1.4 * d); L = L.filter((p) => N.medido(N.celdaDe(p.x, p.z)) < 1.4 * d); N.mide(1, k1, D + 1.6 * d); for (const p of L) p.v = N.medido(N.celdaDe(p.x, p.z)) + this.tramo(cx, cz, p.x, p.z) - lejos(cx, cz, p.x, p.z);
    let m = null, w = 1.3 * D + 0.9 * d; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const g = L[j].k - L[i].k, s = Math.min(g, 24 - g); if (s < DOS.abre[0] || s > DOS.abre[1]) continue; const c = Math.max(L[i].v, L[j].v) + 0.7 * Math.abs(L[i].v - L[j].v); if (c < w) { w = c; m = L[i].v <= L[j].v ? [L[i], L[j]] : [L[j], L[i]]; } }
    return m && m.map((p) => ({ x: p.x, z: p.z }));
  }
  /** Las dos mitades, hasta que vuelven a ser una. La segunda no decide nada sola: va adonde va el grueso, y huye cuando huye él. */
  cuidaPunta() {
    const N = this.punta, M = this.main, G = M.T, H = N.T, P = this.P, o = 1 - this.bando, t = P.t, K = this.hizo; if (M.st !== 'va' || N.con !== G || !M.ids.length || !N.ids.length) { if (!H.entra) K.suelta++; return this.une(true); }
    const Q = [M, N], V = Q.map((q) => this.suma(q.ids)), hay = Q.map((q) => P.pesa(o, q.cx, q.cz, 62)), junta = () => { K.junta++; this.vuelve(G); }, entran = () => { G.entra = H.entra = true; G.en = t; M.v0 = V[0] + V[1]; N.v0 = V[1]; K.asaltos++; };
    if (G.entra) {
      Q.forEach((q, k) => { if (hay[k] > DOS.choca * V[k]) q.T.sale = 0; }); const d = lejos(M.cx, M.cz, N.cx, N.cz), nadie = hay[0] < 0.1 * V[0] && hay[1] < 0.1 * V[1]; if (nadie) M.ayuda = N.ayuda = null;
      if (G.choco && nadie) { G.entra = false; return this.vuelve(G); }   // la pelea del camino terminó: a juntarse, y se sigue con lo que quedó
      if (V[1] < 0.3 * N.v0 || (d < 45 && (nadie || t - G.en > 45))) this.une(false); return;
    }
    // a una la agarraron en el camino, o se le viene encima la tropa de ellos: la otra no la espera, le cae de costado al que la agarró. Si recién se separaban, vuelven a ser una
    const gente = (q, r) => P.cerca(q.cx, q.cz, r, o).filter((i) => F.arma[P.tipo[i]] && !F.edif[P.tipo[i]] && F.red[P.tipo[i]] !== BARCO), viene = Q.map((q) => this.suma(gente(q, DOS.viene).filter((i) => lejos(P.x[i], P.z[i], G.x, G.z) > 62))), mal = Q.map((q, k) => Math.max(hay[k], viene[k] / 2) / V[k]), c = mal[0] > mal[1] ? 0 : 1;
    if (mal[c] > DOS.choca) {
      if (lejos(M.cx, M.cz, N.cx, N.cz) < DOS.pegadas) return junta(); let x = 0, z = 0, v = 0; for (const i of gente(Q[c], DOS.viene)) { const w = this.vale(i); x += P.x[i] * w; z += P.z[i] * w; v += w; }
      entran(); G.choco = true; K.choque++; if (v) Q[1 - c].ayuda = { x: x / v, z: z / v }; return;
    }
    // cuánto le falta a cada una para estar en su lugar, en segundos: 0, ya llegó
    const paso = Q.map((q) => { let v = 0; for (const i of q.ids) v += (F.v[P.tipo[i]] * P.freno[i]) / q.ids.length; return Math.max(0.5, v); }), falta = Q.map((q, k) => { const p = q.T.p; let v = 0; for (const i of q.ids) if (lejos(P.x[i], P.z[i], p.x, p.z) < DOS.radio) v += this.vale(i); return v > DOS.llego * V[k] ? 0 : 0.1 + Math.max(0, lejos(q.cx, q.cz, p.x, p.z) - 20) / paso[k]; });
    if (falta[0] && falta[1]) { if (t - G.td > DOS.tarda) junta(); return; } G.tj ??= t; if (Math.max(...falta) > DOS.tolera) { if (t - G.tj > DOS.aguarda || t - G.td > DOS.tarda) junta(); return; }
    entran(); K.dos++; const [a, b] = Q.map((q, k) => Math.max(0, lejos(q.cx, q.cz, G.x, G.z) - DOS.tiro) / paso[k]); G.sale = t + Math.max(0, b - a); H.sale = t + Math.max(0, a - b);
  }
  /** Ya no se entra por dos lados: se juntan, y se sigue por uno. */
  vuelve(G) { G.una = true; G.tj = undefined; this.une(false); }
  /** ¿Es una de las dos mitades, y le toca esperar en su lugar? */
  aguardan(q) { return !!this.punta && (q === this.punta || q === this.main) && !!q.T && (!q.T.entra || this.P.t < q.T.sale); }
  /** Vuelven a ser uno. `ya`: cambió lo que hay que hacer, y cada uno lo hace desde donde está; si no, los que quedaron lejos van primero a juntarse con el grueso. */
  une(ya) { const M = this.main, P = this.P; for (const i of this.punta.ids) { const u = this.de.get(i); u.sq = M; u.o = ''; u.lleg = ya || lejos(P.x[i], P.z[i], M.cx, M.cz) < 55; } this.sqs.splice(this.sqs.indexOf(this.punta), 1); this.punta = M.ayuda = null; this.junta(M); }

  /* ------------------------------------------------------------ órdenes a la tropa */
  /** Lo que tiene que estar haciendo un grupo ahora, como orden: `{ q, x, z, blanco, r }`; a menos de `r` metros de ahí ya está. */
  meta(q) {
    const P = this.P, o = 1 - this.bando, G = q.T, r = 14 + 2.6 * Math.sqrt(q.ids.length); if (q.ayuda) return { q: 'avanzar', ...q.ayuda, r }; if (q.st === 'huye') return { q: 'mover', x: q.x, z: q.z, r }; if (q.st === 'aguanta' || !G) { const m = (P.sitios.length || P.huecos.length) && q.st === 'aguanta' ? Guarda.paraArtilleria(P, this.bando, q.x, q.z) : -1; return { q: 'avanzar', x: q.x, z: q.z, r, ...(m < 0 ? {} : { art: { q: 'atacar', blanco: m, x: P.x[m], z: P.z[m], r: 1e9 } }) }; }   // el que espera, con algo ocupado a tiro, le tira con la Artillería
    // el lugar por donde se entra se elige una vez por blanco: si siguiera al grupo, la orden cambiaría a cada rato y la fila no se armaría nunca
    const hacia = (x, z, d) => { const k = `${Math.round(x)}:${Math.round(z)}:${d}`; if (G.de !== k) { const a = q.cx - x, c = q.cz - z, l = Math.sqrt(a * a + c * c) || 1, f = Math.min(1, d / l); G.de = k; G.px = x + a * f; G.pz = z + c * f; } return { x: G.px, z: G.pz }; };
    /** Lo cuidado se ataca entre todos: a `d` metros se espera a los que vienen atrás, hasta medio minuto. null: a entrar. */
    const espera = (x, z, d) => {
      if (this.aguardan(q)) return { q: 'avanzar', ...G.p, r };   // partido en dos: cada mitad, a su lugar. Cuándo entran lo dice `cuidaPunta`
      if (G.entra || lejos(q.cx, q.cz, x, z) < d * 0.8) return null; if (this.puntas > 1 && q === this.main && !G.una) { const p = this.dosLados(q, x, z, d); if (p) return { q: 'avanzar', ...p, r }; } const k = `${Math.round(x)}:${Math.round(z)}`; if (G.por !== k) { G.por = k; G.p = this.entrada(q.cx, q.cz, x, z, d) ?? hacia(x, z, d); } const p = G.p; if (lejos(q.cx, q.cz, p.x, p.z) < 32) { G.tj ??= P.t; let v = 0; for (const i of q.ids) if (lejos(P.x[i], P.z[i], q.cx, q.cz) < 42) v += this.vale(i); if (P.t - G.tj > 30 || (P.t - G.tj > 3 && v > 0.88 * this.suma(q.ids))) { G.entra = true; q.v0 = v; this.hizo.asaltos++; return null; } } return { q: 'avanzar', ...p, r };
    };
    /** Con artillería no hace falta meterse debajo de los cañones: ella tira de más lejos que cualquier defensa, y los demás la cuidan desde afuera de su alcance. El que quiera cortarlo tiene que salir. */
    const sitia = (x, z, R, v, c = -1) => {
      const L = q.ids.filter((i) => PIEZA[P.tipo[i]] && P.hp[i] > P.hpMax[i] * 0.3 && lejos(P.x[i], P.z[i], q.cx, q.cz) < 70); q.sitia = false; if ((L.length < 2 && !L.some((i) => P.tipo[i] !== ART)) || (G.ts && P.t - G.ts > 330 + 270 * this.vieja) || (G.ts && P.pesa(o) < 0.3 * v && c >= 0 && this.sangre(q.ids, c) < 0.3 * v)) return null;
      let d = -1, dd = 1e9; for (const e of Guarda.conLugares(P, o, this)) { const t = P.tipo[e]; if (!(F.arma[t] || F.alMar[t] || F.suyo[t]) || t === PUE || P.obra[e] < 1) continue; const l = lejos(P.x[e], P.z[e], q.cx, q.cz) - (e === q.def ? 15 : 0); if (l < dd && (l < 62 || lejos(P.x[e], P.z[e], x, z) < R)) { dd = l; d = e; } } if (d < 0) return null;
      if (d !== q.def || G.sx === undefined) { q.def = d; const a = q.cx - P.x[d], c = q.cz - P.z[d], l = Math.sqrt(a * a + c * c) || 1, f = F.min[P.tipo[d]] ? F.min[P.tipo[d]] - 8 : Guarda.llega(P, d) + 10; G.sx = P.x[d] + (a / l) * f; G.sz = P.z[d] + (c / l) * f; } G.ts ??= P.t; q.sitia = true; return { q: 'avanzar', x: G.sx, z: G.sz, r, art: { q: 'atacar', blanco: d, x: P.x[d], z: P.z[d], r: 1e9 } };
    };
    if (G.presa !== undefined) return P.vivo[G.presa] && P.gen[G.presa] === G.gen && !P.fuera[G.presa] ? { q: 'atacar', blanco: G.presa, x: P.x[G.presa], z: P.z[G.presa], r: 1e9 } : { q: 'avanzar', x: G.x, z: G.z, r };
    if (G.pt !== undefined) {
      if (P.bando[G.pt] !== o) return { q: 'avanzar', ...hacia(G.x, G.z, PUEBLO.cerca * 0.55), r };
      const guardan = this.muro(o, G.x, G.z, 45) - this.muro(o, G.x, G.z, 1), malos = P.pesa(o, G.x, G.z, 65) + guardan, e = guardan > 0 || malos > 0.3 * q.v0 ? espera(G.x, G.z, 95) ?? (guardan > 0 ? sitia(G.x, G.z, 45, this.suma(q.ids)) : null) : null; if (e) return e; q.cerca = lejos(q.cx, q.cz, G.x, G.z) < 60 && malos < (q.cerca ? 120 : 40); return q.cerca ? { q: 'atacar', blanco: G.pt, x: G.x, z: G.z, r: 1e9 } : { q: 'avanzar', ...hacia(G.x, G.z, 25), r };
    }
    if (G.casa) {
      let c = -1, w = 1e9; if (G.prisa) for (let a = 0; a < P.cuantas[o]; a++) { const i = P.lista[o][a], d = lejos(P.x[i], P.z[i], q.cx, q.cz); if (P.tipo[i] === OBR && !P.fuera[i] && lejos(P.x[i], P.z[i], G.x, G.z) < 80 && d < w) { w = d; c = i; } }
      if (c < 0 && G.prisa) for (const e of P.edis[o]) { if (P.tipo[e] === PUE || lejos(P.x[e], P.z[e], G.x, G.z) > 80) continue; const d = lejos(P.x[e], P.z[e], q.cx, q.cz) + (F.arma[P.tipo[e]] ? 300 : 0); if (d < w) { w = d; c = e; } }
      if (!G.prisa) { if (G.c === undefined || !P.vivo[G.c] || P.gen[G.c] !== G.gen) Object.assign(G, this.suCentro(q.cx, q.cz)); c = G.c ?? -1; } if (c < 0) return { q: 'avanzar', x: G.x, z: G.z, r };
      const x = P.x[c], z = P.z[c]; if (!F.edif[P.tipo[c]]) return { q: 'avanzar', ...hacia(x, z, 3), r };
      const j = espera(x, z, 125); if (j) return j;
      // con la tropa de ellos deshecha, todos a lo mismo: primero las defensas que tienen encima, después el Centro
      const v = this.suma(q.ids), h = sitia(x, z, 75, v, c); if (h) return h;
      // se quedó sin artillería y meterse saldría carísimo: se espera a la que viene, afuera del alcance, en vez de regalar los tanques contra la pared
      if (this.hace('art') && this.abre('art') && G.sx !== undefined && P.t - (G.te ??= P.t) < 120 && P.pesa(o, q.cx, q.cz, 80) < v && this.sangre(q.ids, c) > 0.5 * v) { q.sitia = true; return { q: 'avanzar', x: G.sx, z: G.sz, r }; } q.cerca = lejos(q.cx, q.cz, x, z) < 80 && P.pesa(o, q.cx, q.cz, 75) < (q.cerca ? 0.4 : 0.2) * v; if (!q.cerca) return { q: 'avanzar', ...hacia(x, z, F.radio[P.tipo[c]] + 16), r };
      let d = c, dd = 50; for (const e of P.edis[o]) if (F.def[P.tipo[e]] && P.tipo[e] !== PUE && P.obra[e] >= 1) { const l = lejos(P.x[e], P.z[e], q.cx, q.cz) - (e === q.def ? 12 : 0); if (l < dd) { dd = l; d = e; } } q.def = d;
      // la infantería no le hace nada a una pared y ahí abajo dura segundos: mira desde afuera del alcance y se ocupa del que salga
      const blindados = q.ids.filter((i) => !SUELTA(P.tipo[i])).length, a = q.cx - P.x[d], b = q.cz - P.z[d], l = Math.sqrt(a * a + b * b) || 1, f = F.ran[P.tipo[d]] + 9; return { q: 'atacar', blanco: d, x: P.x[d], z: P.z[d], r: 1e9, atras: blindados >= 3 ? (G.en === d ? G.at : ((G.en = d), (G.at = { q: 'avanzar', x: P.x[d] + (a / l) * f, z: P.z[d] + (b / l) * f, r }))) : undefined };
    }
    return { q: 'avanzar', x: G.x, z: G.z, r };
  }
  /** De una marca de la que hay que salir ya (`trato.sale`), los de adentro salen de costado, por el lado que les quede más cerca, y los demás siguen en lo suyo. Lo hace cuando lo vio, que en cada nivel tarda distinto; y si el que sale ya no puede tirar, no pierde nada. */
  esquiva() {
    const P = this.P, o = 1 - this.bando, Z = P.ley[o].trato(P, o).sale ?? [], M = P.mapa.bases[o]; if (!Z.length) { this.marcas = null; return; } this.marcas ??= P.t; if (P.t - this.marcas < REFLEJO[this.nivel]) return;
    for (const { x, z, r } of Z) for (const i of P.cerca(x, z, r, this.bando)) {
      const u = this.de.get(i); if (!u || u.gen !== P.gen[i] || u.sale > P.t || !P.mudo[i] || !(P.freno[i] > 0)) continue; const a = M.x - x, c = M.z - z, l = Math.sqrt(a * a + c * c) || 1, lado = (P.x[i] - x) * (c / l) - (P.z[i] - z) * (a / l) >= 0 ? 1 : -1, d = r + 5;
      const L = [lado, -lado].map((s) => ({ x: x + (c / l) * d * s, z: z - (a / l) * d * s })).filter((p) => this.pisable(p.x, p.z)); if (!L.length) continue; u.sale = P.t + 2.5; u.o = ''; this.ordena([i], { q: 'mover', ...L[0] });
    }
  }
  /**
   * `trato.primero`: a ésos se les tira antes que al que esté más a mano. Los que lo tienen a tiro y le hacen algo reciben la orden, hasta que lo que tiran entre todos en PRIMERO.seg alcance para voltearlo; los demás siguen. Cuando cae o se va, vuelven a lo suyo.
   * Es lo que hace una persona con el clic derecho, y tarda lo que tarda en verlo: REFLEJO. El Fácil no se da cuenta.
   */
  primero() {
    const P = this.P, b = this.bando, o = 1 - b, t = P.t, Z = [...(P.ley[o].trato(P, o).primero ?? []), ...Cabeza.primeros(P, o)]; if (!Z.length && !this.vistos.size) return; if (enTregua(P)) return;
    for (const id of [...this.vistos.keys()]) if (!Z.includes(id) || !P.vivo[id]) this.vistos.delete(id);
    for (const [i, u] of this.de) if (u.foco >= 0 && u.gen === P.gen[i] && P.vivo[i] && (!this.vistos.has(u.foco) || Cuentas.cuad(P.x[i] - P.x[u.foco]) + Cuentas.cuad(P.z[i] - P.z[u.foco]) > Cuentas.cuad(F.ran[P.tipo[i]] + 12))) { u.foco = -1; u.sale = t; u.o = ''; this.ordena([i], { q: 'avanzar', x: P.x[i], z: P.z[i] }); }
    for (const id of Z) {
      if (!(id >= 0) || !P.vivo[id] || P.bando[id] !== o || P.fuera[id] || !(P.visto[id] > 0)) continue; if (!this.vistos.has(id)) this.vistos.set(id, t); if (t - this.vistos.get(id) < REFLEJO[this.nivel]) continue;
      let falta = P.hp[id]; const L = [], u = P.tipo[id], tira = (i) => ((F.dmg[P.tipo[i]] * F.contra[P.tipo[i]][u]) / F.cd[P.tipo[i]]) * PRIMERO.seg;
      const D = (i) => lejos(P.x[i], P.z[i], P.x[id], P.z[id]);
      for (const i of P.cerca(P.x[id], P.z[id], PRIMERO.busca, b).sort((i, j) => D(i) - D(j) || i - j)) {
        const w = this.de.get(i), T0 = P.tipo[i]; if (!w || w.gen !== P.gen[i] || w.cura >= 0 || !F.arma[T0] || !(tira(i) > 0) || P.mudo[i] || P.fuera[i] || F.pasa[T0] || D(i) > Math.min(F.ran[T0] + F.radio[u], P.visto[id]) || D(i) < F.min[T0]) continue;
        if (falta <= 0) break; if (P.blanco[i] === id || w.foco === id) { falta -= tira(i); if (w.foco === id) w.sale = t + PRIMERO.cada; continue; } if (w.foco >= 0 || w.sale > t || w.sq?.st === 'huye') continue; falta -= tira(i); w.foco = id; w.sale = t + PRIMERO.cada; w.o = ''; L.push(i);
      }
      if (L.length) { this.ordena(L, { q: 'atacar', blanco: id, x: P.x[id], z: P.z[id] }); this.hizo.primero = (this.hizo.primero ?? 0) + 1; }
    }
  }
  /** Para `ia.maneja` y `ia.gesto`: una orden a unos pocos, dicha una sola vez. Sin `q`, es avanzar. Se repite si cambió, si el lugar se corrió más de `r` metros, o si hace `cada` segundos que se quedaron quietos lejos. Devuelve a cuántos se les dijo. */
  mandale(ids, g, r = 8, cada = 4) {
    g = { q: 'avanzar', ...g }; const P = this.P, t = P.t, L = ids.filter((i) => {
      const d = this.dicho.get(i), igual = d && d.gen === P.gen[i] && d.q === g.q && d.blanco === (g.blanco ?? -1) && (g.x === undefined || (Cuentas.cuad(d.x - g.x) + Cuentas.cuad(d.z - g.z) <= r * r)); if (igual && !(t - d.t > cada && P.ord[i] === 0 && g.x !== undefined && this.dista(i, g) > r * r)) return false;
      this.dicho.set(i, { gen: P.gen[i], q: g.q, x: g.x ?? 0, z: g.z ?? 0, blanco: g.blanco ?? -1, t }); return true;
    }); if (L.length) this.P.orden(this.bando, { ...g, ids: L }); return L.length;
  }
  /** El lugar atrás del grueso (del lado de casa si está quieto, de donde viene si va por algo): `atras` metros, y `lado` al costado. Sin grueso, la plaza. */
  detras(atras = 10, lado = 0) {
    const M = this.main; if (!M.ids.length) return { x: this.plaza.x, z: this.plaza.z }; const G = M.T, a = G && G.x !== undefined ? G.x - M.cx : this.ax, c = G && G.x !== undefined ? G.z - M.cz : this.az, l = Math.sqrt(a * a + c * c), ux = l > 1 ? a / l : this.ax, uz = l > 1 ? c / l : this.az;
    const x = M.cx - ux * atras + uz * lado, z = M.cz - uz * atras - ux * lado; return this.pisable(x, z) ? { x, z } : { x: M.cx, z: M.cz };
  }
  /** Que cada grupo haga lo suyo. La orden va sólo al que no la tiene y al que se quedó parado lejos: repetírsela a todos los haría rearmar la fila a cada rato. */
  lleva(q) {
    const P = this.P, t = P.t, atras = []; if (!q.ids.length) return; const g = this.encima(q, this.desvia(q, this.mar !== null ? this.mar.cruce(q, () => this.meta(q)) : this.meta(q))); q.abre = this.tr.abierto && q.st === 'va' && g.q === 'avanzar' && !g.art && !q.foco && lejos(q.cx, q.cz, g.x, g.z) > (q.abre ? 45 : 60);
    if (q.n === 'pisa') g.r = Math.min(g.r ?? 9, TAPA.r);
    const pie = q.st === 'aguanta' && q.n !== 'puesto' && q.n !== 'pisa' && g.q === 'avanzar' && (!q.foco || q.firme) ? this.abrigo(q.x, q.z) : null;   // la que espera, a cubierto; la que va por algo, no, y el que cuida un pueblo no se le aleja
    const van = [g, g.art ?? g, g.atras ?? g, ...(pie ? [{ ...g, ...pie }] : [])].map((g) => ({ g, L: [], firma: `${g.q}${g.blanco ?? ''}:${Math.round(g.x / 9)}:${Math.round(g.z / 9)}${q.abre ? ':abierto' : ''}` }));
    const punta = P.conLey && P.ley[1 - this.bando].suyas ? Cabeza.adelante(this, q, g) : -1;
    for (const i of q.ids) {
      const u = this.de.get(i); if (u.sale > t || i === punta) continue; if (!u.lleg && (lejos(P.x[i], P.z[i], q.cx, q.cz) < 55 || (q.st === 'aguanta' && lejos(P.x[i], P.z[i], q.x, q.z) < 55))) { u.lleg = true; u.o = ''; } if (!u.lleg) { atras.push(i); continue; }
      const { g, L, firma } = van[pie && F.inf[P.tipo[i]] ? 3 : PIEZA[P.tipo[i]] ? 1 : SUELTA(P.tipo[i]) ? 2 : 0]; if (u.o !== firma || (t - u.t > 6 && P.ord[i] === 0 && P.blanco[i] < 0 && (g.blanco !== undefined || lejos(P.x[i], P.z[i], g.x, g.z) > g.r))) { u.o = firma; u.t = t; L.push(i); }
    }
    if (!g.art && !g.atras) van[0].L.push(...van[1].L.splice(0), ...van[2].L.splice(0)); else if (!g.atras) van[0].L.push(...van[2].L.splice(0)); else if (!g.art) van[0].L.push(...van[1].L.splice(0));   // los que hacen lo mismo, en una sola orden: así van en la misma fila
    for (const { g, L } of van) if (L.length) { if (q.abre) this.filas(q, L, g); else this.ordena(L, g); } if (!atras.length) return;
    const x = q.st === 'aguanta' ? q.x : q.cx, z = q.st === 'aguanta' ? q.z : q.cz, tarde = atras.filter((i) => { const u = this.de.get(i); return u.o !== 'llega' || t - u.t > 8 || lejos(u.x, u.z, x, z) > 45; }); if (!tarde.length) return; for (const i of tarde) Object.assign(this.de.get(i), { o: 'llega', t, x, z }); const via = this.ruta(P.x[tarde[0]], P.z[tarde[0]], x, z).via; this.ordena(tarde, { q: 'avanzar', ...(via && lejos(P.x[tarde[0]], P.z[tarde[0]], via.x, via.z) > 30 ? via : { x, z }) });
  }
  /** Marchar abierto (`trato.abierto`): en tres filas, cada uno en la que le queda de su lado, para que un solo golpe no los agarre a todos. Al llegar se cierran, y para pelear también. */
  filas(q, L, g) {
    const P = this.P, a = g.x - q.cx, c = g.z - q.cz, l = Math.sqrt(a * a + c * c) || 1, lado = (i) => (P.x[i] - q.cx) * (c / l) - (P.z[i] - q.cz) * (a / l), C = q.ids.slice().sort((i, j) => lado(i) - lado(j) || i - j), F3 = [[], [], []]; for (const i of L) F3[Math.floor((3 * C.indexOf(i)) / C.length)].push(i);
    F3.forEach((K, k) => { if (!K.length) return; const x = g.x + (k - 1) * FILA * (c / l), z = g.z - (k - 1) * FILA * (a / l); this.ordena(K, this.pisable(x, z) ? { ...g, x, z } : g); });
  }
  /** Toda orden a la tropa sale por acá, también la de ir a curarse. Con leyes, la facción puede quedarse con algunos: `ia.ordena(E, ids, g)` devuelve a quiénes se les dice. */
  ordena(ids, g) { const f = this.P.conLey ? this.ley.ia.ordena : null; if (f && !(ids = f(this, ids, g)).length) return; if (this.mar !== null) g = this.mar.seco(g); this.P.orden(this.bando, { q: g.q, ids, x: g.x, z: g.z, blanco: g.blanco }); }
  /** Los que todavía no salieron, y los que se están curando. */
  reserva() {
    const P = this.P, b = this.bando, t = P.t, L = [], K = [], at = {}, al = this.alarma, p = al ? (this.sale1 ? al : { x: this.B.x + this.ax * 16, z: this.B.z + this.az * 16 }) : this.plaza;
    for (const i of this.ej) {
      const u = this.de.get(i); if (u.sq || u.sale > t) continue;
      if (u.cura >= 0) {
        const e = u.cura; if (!P.vivo[e] || P.bando[e] !== b || (P.hp[i] > P.hpMax[i] * SANOS && !(u.espera > t))) { u.cura = -1; u.o = ''; } else { const d = lejos(P.x[i], P.z[i], P.x[e], P.z[e]); if (u.o !== 'cura' || (P.ord[i] === 0 && d > 40 && t - u.t > 5)) { u.o = 'cura'; u.t = t; const k = (F.radio[P.tipo[e]] + 9) / (d || 1); this.ordena([i], { q: 'mover', x: P.x[e] + (P.x[i] - P.x[e]) * k, z: P.z[e] + (P.z[i] - P.z[e]) * k }); } continue; }
      }
      const { x, z } = (al ? null : F.inf[P.tipo[i]] && this.abrigo(p.x, p.z)) || p, d = lejos(P.x[i], P.z[i], x, z), M = x === p.x && z === p.z ? L : K; at.x = M === K ? x : at.x; at.z = M === K ? z : at.z;
      const f = al ? `a${Math.round(p.x / 15)}:${Math.round(p.z / 15)}` : 'plaza'; if (d < (al ? 12 : 34) ? u.o !== f && ((u.o = f), false) : u.o !== f || (t - u.t > 6 && P.ord[i] === 0 && P.blanco[i] < 0)) { u.o = f; u.t = t; M.push(i); }
    }
    if (K.length) this.ordena(K, { q: 'avanzar', ...at }); if (L.length) this.ordena(L, { q: 'avanzar', x: p.x, z: p.z });
  }
}
Partida.Estratega = Estratega;
