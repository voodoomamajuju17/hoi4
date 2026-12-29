import { ANA } from './ANA.js';
import { APF } from './APF.js';
import { EFE } from './EFE.js';
import { NRE } from './NRE.js';
import { ASC } from './ASC.js';
import { FCU } from './FCU.js';
import { NAS } from './NAS.js';
import { HSN } from './HSN.js';
import { SHD } from './SHD.js';
import { ZAL } from './ZAL.js';
import { ZJP } from './ZJP.js';
import { ZAN } from './ZAN.js';
import { ZWB } from './ZWB.js';
import { ZWE } from './ZWE.js';
import { ZWI } from './ZWI.js';
import { ZWM } from './ZWM.js';
import { BESTIAS } from './bestias.js';

/**
 * FACCIONES — una ficha por país; el resto del juego no sabe cuáles son. La etiqueta de la facción hace también de bando: en una batalla
 * pelean siempre dos distintas, así que `s.team` alcanza para saber de quién es cada uno y qué ficha mirar.
 *
 * Para sumar una facción: su ficha acá, sus modelos en public/modelos/ (los mismos nombres con otra etiqueta) y nada más.
 *   vivo      personas (respiran, sangran, se levantan) o máquinas (se reparan)
 *   avion     'bombas' o 'misiles'; helice: cómo suena y cómo se mueve
 *   piezas    qué hueso del modelo hace de torre, caño, rueda… (ver Vehicle)
 *   presta    qué modelos comparte y con qué etiqueta están guardados; tinte: de qué color los pinta (ver Modelos.material)
 *   sistema   lo propio de la facción durante la batalla (ver SISTEMA)
 *   bestia    su unidad única (ver bestias.js); los pueblos libres no tienen
 *   libre     pueblo de las tierras libres: tiene caudillos (ver caudillos.js), y en la guerra mundial defiende lo suyo y no conquista
 * ANA no pelea: es el nombre que tienen en el mapa todas las tierras libres juntas. Quién defiende cada una lo dice caudillos.js.
 */
export const FACCIONES = { EFE, NAS, FCU, APF, HSN, NRE, ZAL, ASC, SHD, ZJP, ZAN, ZWB, ZWE, ZWM, ZWI, ANA };
for (const t in BESTIAS) { const F = FACCIONES[t], B = (F.bestia = BESTIAS[t]); F.vehiculos.bestia = B.n; if (B.piezas) F.piezas.bestia = { luz: F.piezas.tanque.luz, ...B.piezas }; }
/** De oeste a este: la que está antes sale por la base oeste. */
export const ORDEN = Object.keys(FACCIONES).filter((t) => t !== 'ANA');
/** Las diez que juegan la guerra mundial, y los cinco pueblos libres, en el orden del menú. */
export const PRINCIPALES = ORDEN.filter((t) => !FACCIONES[t].libre), LIBRES = ORDEN.filter((t) => FACCIONES[t].libre);
export const TIPOS_VEHICULO = ['tanque', 'explorador', 'nave', 'avion', 'mg', 'aa', 'obus'];
export const CLASES_SOLDADO = ['asalto', 'antitanque', 'apoyo', 'tirador'];
/** Todos los modelos que hay que tener bajados para que una facción pelee. */
export const modelosDe = (t) => [...CLASES_SOLDADO, ...TIPOS_VEHICULO, 'armas', 'especial', ...(FACCIONES[t].bestia ? ['bestia'] : [])].map((k) => modelo(t, k));
/** El nombre del modelo de una facción: el suyo, o el que comparte con otros. */
export const modelo = (t, k) => (FACCIONES[t].presta?.[k] ?? t) + '_' + k;

/** Los dos bandos de la batalla: [oeste, este]. Hay una sola batalla a la vez. */
const frente = ['EFE', 'ASC'];
export const bandos = () => frente;
/** `vuelta` cambia de base a los dos: el mismo mapa peleado desde la otra punta. */
export function enfrentar(a, b, vuelta = false) {
  if (!FACCIONES[a] || !FACCIONES[b] || a === b) throw new Error(`no pueden pelear ${a} y ${b}`);
  if (ORDEN.indexOf(a) > ORDEN.indexOf(b) !== vuelta) [a, b] = [b, a];
  frente[0] = a; frente[1] = b; return frente;
}
export const other = (t) => (t === frente[0] ? frente[1] : frente[0]);
/** 'oeste' o 'este' a la facción que sale de ahí. Una etiqueta queda como está. */
export const deLado = (l) => (l === 'oeste' ? frente[0] : l === 'este' ? frente[1] : l);
/** Un contador por bando. */
export const porBando = (f) => ({ [frente[0]]: typeof f === 'function' ? f(frente[0]) : f, [frente[1]]: typeof f === 'function' ? f(frente[1]) : f });

/** «del Imperio», «de Roma» · «al Imperio», «a la Comuna» · «El Imperio». */
export const de = (t) => { const p = FACCIONES[t].pais; return p.startsWith('el ') ? 'd' + p : 'de ' + p; };
/** «el Imperio pierde», «las Anarquías pierden». */
export const plural = (t) => /^(las|los) /.test(FACCIONES[t].pais);
export const al = (t) => { const p = FACCIONES[t].pais; return p.startsWith('el ') ? 'a' + p.slice(1) : 'a ' + p; };
export const El = (t) => { const p = FACCIONES[t].pais; return p[0].toUpperCase() + p.slice(1); };

/**
 * Lo que puede tocar el sistema de una facción. Todo es opcional: se completa con estos valores, que no cambian nada.
 *   dano(s) / danoVeh(v)   por cuánto se multiplica lo que reciben       cura      0 a 3: cuánto se curan solos
 *   error                  0 a 0.7: cuánto peor apuntan los bots         pulso     por cuánto se multiplica su dispersión
 *   dispersion             la del arma del jugador                       captura   velocidad al tomar puntos
 *   paso(dt)               cada cuadro                                   punto(f, dueno, antes) · baja(muerto, por)   avisos
 *   pega(o)                por cuánto se multiplica el daño que hacen     estorba()  0 a 0.7: cuánto peor hacen apuntar al rival
 *   tapa()                 0 a 0.6: cuánto más cerca tiene que estar el rival para verlos
 *   demora()               por cuánto se multiplica lo que tardan en volver   roto(v, por)   cayó un vehículo de cualquiera de los dos
 *   barra()                { texto, k: 0 a 1, alerta }                   marcas    dónde van las rayitas de la barra
 *   pista(f, dueno, antes) qué cambia al tomar un punto (o nada)         insignia(s)  cartel corto para el jugador (o nada)
 */
const SISTEMA = { dano: () => 1, danoVeh: () => 1, cura: 0, error: 0, pulso: 1, dispersion: 1, captura: 1, pega: () => 1, estorba: () => 0, tapa: () => 0, demora: () => 1, marcas: [], paso() {}, punto() {}, baja() {}, roto() {}, barra: () => null, pista: () => null, insignia: () => null };
export function sistemaDe(t, war) {
  const S = FACCIONES[t].sistema(war, t);
  for (const k in SISTEMA) if (!(k in S)) S[k] = SISTEMA[k];
  return S;
}
