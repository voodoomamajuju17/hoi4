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
 * LAS FACCIONES — la única lista. Nadie más en src/, tools/ ni pruebas/ nombra una facción para decidir algo: preguntan acá. Por ahora juegan todas con las mismas reglas;
 * cambia lo que se ve, se lee y se oye. No usa three ni la página, así lo leen igual el juego, las herramientas y las pruebas.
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
