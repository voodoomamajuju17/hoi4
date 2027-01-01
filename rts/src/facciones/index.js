import EFE from './EFE.js';
import ASC from './ASC.js';
import FCU from './FCU.js';
import ZJP from './ZJP.js';
import NRE from './NRE.js';
import ZAL from './ZAL.js';
import NAS from './NAS.js';
import SHD from './SHD.js';
import APF from './APF.js';
import HSN from './HSN.js';

/**
 * LAS FACCIONES — la única lista. Nadie más en src/, tools/ ni pruebas/ nombra una facción para decidir algo: preguntan acá. En el juego de siempre juegan todas con las mismas reglas
 * y cambia lo que se ve, se lee y se oye; con ?propio=1, además, cada una con las suyas (src/nucleo/propio/). No usa three ni la página, así lo leen igual el juego, las herramientas y las pruebas.
 *
 * Todo lo de una facción vive en archivos suyos:
 *   src/facciones/XXX.js              este: nombres, colores, escudo, timbre y frases
 *   tools/edificios/xxx.mjs           planos y pinturas de sus edificios  -> public/edificios/XXX.json, XXX_c.webp y XXX_m.webp
 *   tools/modelos/facciones/xxx.mjs   su obrero y su bestia               -> public/unidades/XXX_*
 *   public/img/XXX.webp               la tira de retratos, de donde sale también la foto del inicio
 *   public/img/XXX_e.webp             la de sus diez edificios, para los botones: la saca tools/edificios/tira.cjs
 * Lo que una no tiene hecho lo pone otra o una frase neutra (ver PRESTA), y `node pruebas/facciones.mjs` dice qué falta.
 *
 * Los campos:
 *   n, el, largo   «Unión» · «la Unión», con artículo si lleva y en singular, que los avisos dicen «{el} tomó…» · el nombre entero
 *   quienes        quiénes son, en una línea: se lee en el inicio (hasta 76 letras)
 *   color          0xRRGGBB: ropa, chapas y tapas de edificio. No es «mío» ni «ajeno», que son verde y rojo para todas (vista/fx/bandos.js)
 *   tinta          el color, aclarado para leerse sobre fondo oscuro · tonos: luz, cara y sombra de los dibujos del panel
 *   escudo         fondo, filo y dibujo: trazos de SVG en un lienzo de 42 × 42, adentro del hexágono, con línea de 2,6 (`trazo`: de qué color, si no es la tinta)
 *   apodo          cómo le dice a cada unidad, por su clave (hasta 22 letras); las que no figuran van con su nombre común, y `node pruebas/facciones.mjs` las nombra
 *   edificios      lo mismo para los edificios (hasta 32 letras): los que no figuran, o el campo entero si no está, van con su nombre común. Uno y otro salen siempre al lado del
 *                  nombre común y nunca en su lugar (`propio`, en mando/fichas.js): el que cambia de facción no tiene que aprender diez vocabularios
 *   automata       los que caen chispean y suenan a fierro
 *   timbre         radio: onda, nota (Hz), aire (0 máquina exacta, 1 radio vieja con soplo) y brillo (cuánto se oye la octava de arriba)
 *                  elige, mover, atacar: la melodía, [[segundo, por cuánto se multiplica la nota]…]; cuatro notas y un cuarto de segundo, como mucho
 *                  tiro: de ('sucio' o 'seco'), tono (0,8 grave a 1,2 agudo) y cola (0,8 corta a 1,3 larga)
 *   frases         lo que contesta la tropa, por orden y por aviso; `tipos`, lo propio de cada unidad. Las claves: vista/son/frases.js
 *
 * Los que sólo se miran con las reglas de cada una (`P.conLey`: ese modo está escondido, se abre con ?propio=1). Todos opcionales; la que no los tiene juega como siempre. Lo que hace la regla está en
 * nucleo/propio/XXX.js y lo que se pinta en el campo en vista/propio/XXX.js: acá van las palabras, y qué hay que apretar.
 *   tarjeta        tres líneas para el inicio: qué hace mejor (hasta 80 letras); su poder, qué se aprieta, o, si todavía no lo tiene, los números de su ventaja (hasta 210); a qué le teme (hasta 155). Los números son los de su ficha: lo mira pruebas/propio/base.mjs. La tercera también la lee el que juega contra ella, como «Contra Roma: …»: tiene que servirle a los dos
 *   unica          una línea más, abajo de esas tres: la unidad que no tiene nadie más y para qué es (hasta 90 letras)
 *   edificio       y otra para su edificio único: cómo se llama y para qué es (hasta 90 letras). Empieza con el nombre; «Desde Ciudad.» lo pone la pantalla
 *   lema           una frase, al pie de esas tres líneas en el inicio
 *   avisos         { clave: { mio, suyo, tono, va, frase } }: la clave es la que manda el núcleo con P.di o P.ponMal. `mio`, lo que lee el dueño; `suyo`, el otro; el que falta no se muestra. {n} es un dato del aviso, y {h}, cómo le dice a la chatarra el que lo lee.
 *                  tono: 'bien' 'ambar' 'mal', o dos, [el del dueño, el del otro] · va: false, si el cartel no lleva al lugar · frase: la clave de `frases` que dice la radio del dueño; un mal momento, si no dice otra, usa `mal`
 *                  Los malos momentos quedan en su franja, con reloj, mientras duran
 *   voz            quién habla por la radio: un nombre, o uno por clave de frase y `todas` para el resto
 *   frases         suma cuatro claves: arranca (al empezar), gesto (salió el verbo principal), propio (salió otro), mal (le empezó un mal momento), y las que nombre un aviso. Éstas, hasta 80 letras y no 64, y nunca dos de la misma en ocho segundos
 *                  gesto2: lo que dice si el verbo principal sale dos veces seguidas, sin que en el medio hable otra de las de `voz`: una vez sí y una no
 *   propio.verbo   el de la W y el botón grande: { v, n, forma, quien, elegi, ayuda, dibujo }
 *                  v: cómo se llama en `hace` de la ley · n: cómo se llama en el botón · forma: 'ya' sale al apretar, 'punto' con un clic, 'linea' apretando, arrastrando y soltando
 *                  quien: null si no manda a nadie, 'obreros', 'tropa', 'todos' o (P, i) => sí o no · elegi: qué dice el botón si no hay ninguno elegido («Elegí cargueros») · solo: 1, si sin nadie elegido sale igual, porque su ley busca a quién mandar
 *                  opta: 'tropa': con `quien` null, manda a los elegidos de esa clase si hay alguno, y si no hay sale igual, sin `ids` · funda: el edificio que se pone a ubicar el mismo botón si no hay elegido ninguno de `quien`; su nombre, entonces, lo dice `lee`
 *                  dibujo: un ícono de mando/iconos.js o trazos de SVG en 24 × 24
 *                  y si hacen falta: arma(P, yo, o) => lo que se le suma a la orden (k, n, blanco) · dice(P, yo, o, no) => qué va al lado del cursor · radio, ancho: metros de lo que se apunta
 *                  tipo: el edificio que pone, y el fantasma es ese edificio · mantiene, largo: segundos que hay que tenerlo apretado para lo otro, y qué es (la ayuda de F1 muestra hasta la primera coma); `arma` recibe o.largo. Un `ya` con mantiene y sin largo sale sólo apretado: el toque lo niega su ley, con un motivo que lo diga. El `ya` no va apagado si el toque no hace nada pero mantenerlo sí
 *                  como: qué hay que hacer con el mouse, si no alcanza con lo de su forma («Clic en el lugar»)
 *                  k: una palabra o un número fijo que va siempre en la orden: así dos botones son del mismo verbo · frase: la clave de `frases` que dice al salir, si no es `gesto` o `propio`
 *                  lee(P, yo, ids, k) => { n, dice, pie, reloj, de, tono, globo, largo }: el botón lleva su cuenta. ids: los elegidos que le sirven · k: la opción elegida, si tiene `opciones` · n y largo: su nombre y lo que hace apretado, si ahora son otros · dice: cómo va (hasta catorce letras) · reloj: hasta qué hora corre, y de: cuántos segundos eran, para la vela ·
 *                  pie: qué va abajo si no corre ningún reloj y se puede · tono: 'bien' 'mal' · globo: lo que dice con el mouse encima, en vez de `ayuda`. Con uno que lo tenga, los botones son todos iguales
 *                  consejo(P, yo) => cuándo conviene usarlo, dicho en una o dos frases, o null si ahora no: sale una vez por partida entre los consejos, también en plena pelea
 *                  segura(P, yo, ids) => qué se pierde, o '': si contesta algo, apretarlo una vez lo dice y recién a la segunda sale, como al demoler. Sólo en los 'ya'
 *                  dicho(o) => cómo se llama en una repetición esa orden, si el mismo botón hace dos cosas
 *                  circulo: el tipo por el que se mide el círculo de la casa del otro, si lo prohíbe la ley y no `circulo: 1` del verbo
 *                  opciones(P, yo) => [{ k, n, $, antes, dice, globo }]: si hay de qué elegir, hasta ocho. Con el verbo en la mano salen sus tarjetas en el lugar del panel, cada una con su número: se elige con el 1 al 8 o tocándola, y queda elegida para la próxima. `k` va en la orden, y la reciben `lee` (la cuarta) y `dice` (en `o.k`).
 *                  n: qué es, unas catorce letras · $: { c, h, l } · antes: una palabra adelante del precio («Firma») · et: desde qué etapa, si no es la de siempre · dice: el renglón de abajo, si se puede; si no, va el motivo · globo: lo que dice con el mouse encima
 *                  fijos: motivos suyos que apagan el botón y la tarjeta sin mirar dónde se apunta (los de siempre, en DE_ENTRADA de mando/ley.js)
 *   propio.otros   hasta tres más, iguales, al lado. Sin `tecla`, en orden: J, L, Mayús+W
 *   propio.modelos los edificios que sólo tiene con sus reglas y ya están dibujados, en el orden de su tira de fotos: salen de PROPIOS (tools/edificios/xxx.mjs) y bajan en edificios/XXX_p.json e img/XXX_p.webp, sólo con el modo. Los que faltan van en gris
 *   propio.unidades las unidades que sólo tiene ella y ya tienen modelo: ['kib'] baja public/unidades/XXX_kib.json (sus texturas son las que diga ese archivo: las del Tanque o las del Explorador de la facción ya vienen) y su retrato, img/XXX_u.webp, los de todas en ese orden (`retrato.cjs --suyas`). Mientras no esté, se dibuja con el Explorador o el Fusilero de ella, sin bajar nada
 *   propio.pisos   { que: { tapa } }: lo que tiende en el suelo (nucleo/propio/piso.js) y cubre: cómo se dice, en medio de una frase («en el monte»)
 *   propio.clic    [{ v, cuando(P, yo, ids, blanco, p), dice }]: el clic derecho que es un verbo. `cuando` contesta si ahora lo es, o lo que se le suma a la orden. En el radar vale lo mismo, con el edificio o el pueblo que haya a menos de nueve metros
 *   propio.cuenta  el contador, uno solo: { n, dibujo, dice, lee(P, b) => { v, de, reloj, tono, dice, parte, raya }, ajena, disco }. disco: `parte` y `raya` van en un disco que se prende dando la vuelta, en lugar del ícono y la tira. reloj: hasta qué hora · dice: en pocas, para qué alcanza; va cuando no hay reloj · parte: de 0 a 1, una tira llena hasta ahí, y raya: dónde lleva la marca · ajena: true si el otro también lo ve
 *                  gente: true si va en el lugar de la gente, porque cuenta eso mismo a su manera · y `lee` puede dar `globo`, lo que dice con el mouse encima, si cambia mientras se juega
 *   propio.filas   (P, b) => hasta tres tarjetas fijas a la izquierda: { n, dice, reloj, tono, ids, x, z }. n: un nombre corto · dice: cómo está, en pocas (hasta doce letras: en 1280×720 van una al lado de la otra) · tocarla elige a `ids` y lleva a x, z
 *   propio.ajenas  (P, b) => lo mismo, para lo que el OTRO tiene que ver; en un renglón solo. `dibujo`, en vez del nombre, y `globo`. También lo ven los dos en una repetición, que no tiene botones
 *   propio.cosas   { clave: { n, pl, f, dibujo, dice, mas, gana, pierde, tecla, apodo, calla } }: lo que se encarga y no es un tipo, o lo que le cambia a uno que sí. apodo: (P, e) => el nombre que tiene ese edificio solo, para el título de su ficha; calla: 1, que perderlo ya lo dice un aviso suyo, y el de siempre no va; el dibujo no se usa si está en `modelos`: va su foto; foto: la de cuál de `modelos`, si no se llama igual. gana y pierde: contra quién, si tira; sin eso, ese renglón no sale; `etapa: { mas }`, lo último que dice el cartel de pasar de etapa; cae: la clave de `frases` que dice la radio cuando le tiran uno
 *                  consejo(P, b) => cuándo conviene sacar esa unidad, dicho, o null si ahora no: sin eso, se dice sola una vez, cuando ya se puede, con su `mas` · contra: qué tiene que hacer EL OTRO la primera vez que la ve, en una o dos frases
 *                  boton: { n, dice, mas }: cómo lo dice el botón, si no es como se llama eso ya hecho: el pelotón entero («Guardia Verde») o un nombre más corto. Con «Mayús+E» arriba entra un renglón: hasta doce letras
 *                  Las mejoras de una sola vez de su edificio (`mejoras` de la ley) van acá por su clave, con n, dice y mas; `tecla`, si no es la que toca por orden (E, R, T, V)
 *                  El edificio único, los tramos, las piezas y lo que saca, igual que la unidad: n, pl, f, dice, mas, gana, pierde, contra. Lo que no diga sale de mando/fichas.js, que alcanza para que la pantalla ande
 *                  campo: { como, talle, cuerpo, radio, motor, tiro }: cómo se ve, se marca y suena en el campo la unidad que es sólo de ella (vista/suyas.js)
 *                  huerta: { otra }: si en lugar de la Huerta tiene otra cosa que no se siembra, cómo se dice: ['llenar', 'llena', 'llenando', 'llenó', 'vacío']
 *   propio.consejo { obreros, tropa }: lo que se le dice al final al que perdió por tener menos obreros, y al que le sobró plata, si lo de siempre nombra algo que no tiene
 *   propio.frases  las de `frases` que con sus reglas dicen otra cosa (victoria, derrota, una orden), las de su modo (`arranca`, `gesto`, `mal`, la `frase` de un aviso) si no van en `frases`, y `sale_XXX`, la que dice la radio cuando le sale una unidad de ese tipo. Las de `pueblo`, `perdido`, `perdida` y `sintrabajo`, si están acá, además se leen cuando pasan. Con el juego de siempre no se oyen
 *   propio.sonidos { clave: { db, dur, eco, toca: [[pieza, segundo, datos], …] } }: lo que suena con lo suyo, donde pasa y para los dos. Las piezas, en vista/son/recetas.js (soplo, nota, golpe, chapa); lo hace sonar su vista con `sonido.propio(fac, clave, x, z)`
 *   propio.junto   (P, i) => ids: a quién más se elige con uno
 *   propio.no      { motivo: texto }, { motivo: [entero, corto] } o { motivo: (eco) => cualquiera de los dos }, si depende de cómo viene (`eco`, el de `P.eco[b]`; puede no estar): cómo se dice un «no» suyo, o uno de los de todas con otras palabras. El corto va en los botones chicos (hasta doce letras). {n} son los segundos
 *                  que faltan; {lo que sea}, lo que la ley haya dejado en `P.noDatos`
 *   propio.pueblo  (P, b, p, tropa) => cómo se queda con ese pueblo, que no es suyo, en una frase sin punto final. `tropa`: hay soldados elegidos, y con el clic irían para ahí. Va si su ley los toma de otra manera o no los toma: si no, la pantalla dice cómo lo hacen todas
 *   propio.tuyo    lo que dice la ficha de un pueblo propio, si ahí la tropa no se cura como en todas · propio.da: qué le da, si no es un recurso por minuto («Da crédito») · propio.toma: quién lo está tomando, si no es «tu tropa»
 *   propio.como    (P, i) => cómo está esa unidad o ese edificio por sus reglas, en una palabra («Apagado»), o '': va en su ficha, en lugar de lo que diría la de todas
 *   propio.ojo     (P, b, ids, x, z) => lo que tiene que saber EL OTRO antes de mandar a `ids`, que son suyos, a ese lugar («Peaje: 84»), o ''. `b` es el bando de esta facción
 *   propio.final   (P, b) => [[nombre, valor], …]: hasta tres, que van juntos en el renglón «Lo suyo» de la hoja del final; el valor, un número o un texto corto
 */
export const FACCIONES = { EFE, ASC, FCU, ZJP, NRE, ZAL, NAS, SHD, APF, HSN };
/** Todas, en el orden del inicio. */
export const LISTA = Object.keys(FACCIONES);
/** De quién se toman los edificios que una facción todavía no tiene. */
export const PRESTA = LISTA[0];
/** Rival sin elegir: sale al empezar. */
export const AZAR = 'azar';

export const rivales = (f) => LISTA.filter((k) => k !== f);
/** Cualquiera menos `f`. `r`: de 0 a 1. */
export const sortea = (f, r = Math.random()) => { const L = rivales(f); return L[Math.min(L.length - 1, Math.floor(r * L.length))]; };
/** «La Unión», para empezar una frase, y «del Imperio», «de la Unión», «de Roma». */
export const El = (f) => FACCIONES[f].el[0].toUpperCase() + FACCIONES[f].el.slice(1);
export const de = (f) => { const e = FACCIONES[f].el; return e.startsWith('el ') ? 'd' + e : 'de ' + e; };
/** Un dato de todas, por facción: `cada((F) => F.color)`. */
export const cada = (dato) => Object.fromEntries(LISTA.map((f) => [f, dato(FACCIONES[f], f)]));
