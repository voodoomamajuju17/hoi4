/**
 * Consejos: lo que hay que saber después de la guía, dicho cuando hace falta. Uno por vez, cortos, a un costado, con un botón que hace el primer paso.
 * - Cada uno sale una sola vez por partida, y cuando se le hizo caso no sale nunca más en ninguna. Se apagan ahí mismo o en el menú.
 *   La excepción son los que tienen `vuelve`: lo que hay que hacer una y otra vez (lugar para la gente, en qué está cada obrero, en qué gastar). Con la economía lenta, olvidarse un rato de la Vivienda es perder la partida sin saber por qué. Vuelven si lo mismo sigue pasando, cada vez más espaciados.
 * - Nunca en plena pelea (que le tiren a un pueblo, o a uno que quedó cuidándolo, no lo es: eso dura toda la partida): si empieza una, el que estaba se retira y, si casi no se llegó a leer, vuelve después. La excepción es `ya`: lo que hace falta saber para esa pelea, como con qué se baja una Nave.
 * - Nunca se contradicen, ni con la guía: lo que uno pide y lo que otro da por bueno sale de la misma cuenta (`parado`, `tocaCentro`, `tocaHerr`, `faltaLugar`), y `enQue` pregunta por ellas en ese orden.
 * - Con las reglas de cada facción (`P.conLey`) los números y los nombres salen de su ley, y de lo que esa facción no tiene no se habla: antes de pedir algo se le pregunta (`tiene`, `dondeSale`, en ley.js).
 * - No repiten lo que la guía está diciendo, ni le hablan al que ya sabe (el que ya tiene dos pueblos sabe cómo se toman).
 * Lo de arriba (`CONSEJOS`, `solas`, `enPelea`) no toca el DOM: se prueba en node. `mira` contesta null, o { t: el texto, x, z: dónde, va: [lo que dice el botón, lo que hace] }.
 */
import { icono } from './iconos.js';
import { TIPOS, UNI, EDI, ETAPAS, MEJORAS, TRUEQUE, TECHO, CENTROS, POR, PUEBLO, RECURSO, num, plu, nombre, propio, lista, letras, pc, pega, FLOJO, COLA, conHerr, esSuya, teclaDe } from './fichas.js';
import { META, HASTA, ARRIMA, FIERROS, MAR0 } from './guia.js';
import { tiene, dondeSale, haceObreros, tomaIgual, daPueblo, abreEn, teclaEn, suyo, lo, una, otra, la, alOtroLado, dondeTapa, cuantoTapa } from './ley.js';
import { recibe, suVentaja, veces, PUESTO } from './ventaja.js';
import { traba, cuantosObreros, faltaLugar, deADos, hayCampo, conviene, puebloDe, paraDeposito, abreCampo, acorta, dura, minutos, dominio, muro, cambian, suHuerta, suNo, CAMPO, pesca } from './razones.js';
import { esSobre } from './unico.js';
import { F, JUNTA, HERR, COBIJO, OCUPA, ESCONDE, BARCO, EDIFICIOS_UNICOS, SACADAS } from '../nucleo/datos.js';
import { cubre, puesto, resguarda } from '../nucleo/cobijo.js';
import { TREGUA } from '../nucleo/propio/reglas.js';
import { muelle, atraque } from '../nucleo/agua/pesca.js';
import { alBorde } from '../nucleo/edificios.js';
import { enArco } from '../nucleo/ocupa.js';
import { di } from './dedos.js';
import { seLoVe } from '../nucleo/escondite.js';

const RES = ['c', 'h', 'l'], sirve = (E) => RES.filter((k) => k !== 'l' || E.et > 1), suma = (r) => r.c + r.h + r.l, de = (P, b, k, listo = true) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k && (!listo || P.obra[i] >= 1)), base = (P, b) => P.mapa.bases[b];
const gente = (P, b, si) => { const v = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (si(i)) v.push(i); } return v; }, obrera = (P, i) => TIPOS[P.tipo[i]] === 'obr', armada = (P, i) => !obrera(P, i) && !UNI[TIPOS[P.tipo[i]]]?.mar;   // un pesquero no es obrero ni es tropa
const elige = (id) => (h) => { h.sel.pon([id]); h.camara.va(h.P.x[id], h.P.z[id]); }, construir = ['Ver qué levantar', (h) => h.entrada.accion('construir')];
const cercaDe = (L, c) => L.reduce((m, f) => (!m || Math.hypot(f.x - c.x, f.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? f : m), null);

/** Hay pelea si varios de los propios están tirando o recibiendo, o si le pegan a un obrero o a la base. Cuatro o cinco a los tiros al lado de un pueblo es una escaramuza, y puede durar minutos. */
export function enPelea(P, b, hace = 8) {
  let n = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a], g = P.t - P.golpeT[i] < hace; if (g && obrera(P, i)) return true; if ((g || P.estado[i] === 2) && ++n > 5) return true; }
  return P.edis[b].some((i) => P.t - P.golpeT[i] < hace && P.obra[i] > 0 && TIPOS[P.tipo[i]] !== 'pueblo');
}
/** Las obras propias que nadie levanta ni tiene en su lista. */
export function solas(P, b) {
  const con = new Set(); for (const i of gente(P, b, (i) => obrera(P, i))) { if (P.oficio[i] === 2) con.add(P.tarea[i]); for (const p of P.pendientes[i]) if (p.obra !== undefined) con.add(p.obra); if (P.oficio[i] === 3 && P.ofi0[i] === 2) con.add(P.tarea0[i]); }   // el que se escondió vuelve solo a su obra
  return P.edis[b].filter((i) => P.obra[i] < 1 && !con.has(i));
}
/** Le están ganando y no tiene con qué pararlo: el otro tiene todos los pueblos, o más del doble de tropa cuando ya puede venir. Ahí nada vale más que gente que pelee. */
const contra = (P, b) => { const d = dominio(P); return !!d && d.de !== b; };
export const apurado = (P, b) => contra(P, b) || (P.t > 420 && P.fuerza(b) < 0.5 * P.fuerza(1 - b));
/** Con esta gente ya rinde la Herramienta que sigue. Antes, esa plata va a obreros. */
const tocaHerr = (P, b) => cuantosObreros(P, b) >= conHerr(P.eco[b].mej.herr);
/** El que llegó a la mitad del tope ya creció como para otro Centro. Va antes que pasar a la etapa que sigue: cuesta mucho menos y no frena a nadie. */
const tocaCentro = (P, b) => de(P, b, 'centro', false).length < CENTROS.tope && P.eco[b].pob >= 0.5 * P.eco[b].techo && !traba(P, b, { q: 'construir', tipo: 'centro' });
/** Pasar de etapa frena los obreros: a la Villa se va recién con los que pide la guía. */
const tocaEtapa = (P, b) => (P.eco[b].et > 1 || cuantosObreros(P, b) >= META) && !traba(P, b, { q: 'producir', k: 'etapa' });
/** En qué conviene gastar lo que sobra: lo primero que se pueda pagar ya, de lo que más cambia la partida a lo que menos. `otro`: ya hay, y es para tener uno más porque los que hay no dan abasto. */
export function enQue(P, b) {
  const E = P.eco[b], hay = (k) => P.edis[b].some((i) => TIPOS[P.tipo[i]] === k), si = (k, d) => !traba(P, b, d ? { q: 'producir', k } : { q: 'construir', tipo: k }), llenos = (k) => { const v = de(P, b, k, false); return v.length > 0 && v.every((i) => P.obra[i] >= 1 && P.cola[i].length >= COLA); };
  const tropa = () => { const u = ['bes', 'tan', 'art', 'nav', 'at', 'fus'].find((k) => si(k, 1)); return u ? { k: u, de: sale(u) } : null; }, sale = (k) => { const e = P.conLey ? dondeSale(P, b, k) : undefined; return e === undefined ? UNI[k]?.de ?? MEJORAS[k]?.de : TIPOS[P.tipo[e]]; }, otro = () => { const k = ['fabrica', 'cuartel'].find((k) => llenos(k) && si(k)); return k ? { k, otro: true } : null; };
  if (faltaLugar(P, b) && si('vivienda')) return { k: 'vivienda' };
  if (apurado(P, b)) return tropa() ?? otro() ?? (!hay('cuartel') && si('cuartel') ? { k: 'cuartel' } : null);   // ni etapa ni mejoras: lo que no pelea hoy no llega a pelear
  if (!hay('fabrica') && si('fabrica')) return { k: 'fabrica' };
  if (!hay('fabrica') && tiene(P, b, 'fabrica') && E.et >= 2 && E.r.h >= 0.6 * P.cuesta(b, 'fabrica').h) return null;   // le falta poco para la Fábrica: que no se lo gaste en otra cosa
  if (tocaCentro(P, b)) return { k: 'centro' }; if (tocaEtapa(P, b)) return { k: 'etapa', de: 'centro' }; const flaco = P.t > 420 && P.fuerza(b) < 0.8 * P.fuerza(1 - b) && tropa(); if (flaco) return flaco;
  const obra = ['cuartel', 'deposito', 'fabrica', 'arsenal', 'pista'].find((k) => !hay(k) && si(k) && (k !== 'deposito' || acorta(P, b) || paraDeposito(P, b))), mejora = Object.keys(MEJORAS).find((k) => si(k, 1) && (k !== 'herr' || tocaHerr(P, b)));
  if (obra) return { k: obra }; if (mejora) return { k: mejora, de: sale(mejora) }; return otro() ?? (si('centro') ? { k: 'centro' } : tropa());
}

/** Hay para dos obreros. */
const pagan = (P, b) => { const $ = P.cuesta(b, 'obr'); return RES.every((k) => P.eco[b].r[k] >= 2 * $[k]); };
/** El Centro que está de brazos cruzados con comida para dos obreros y lugar para la gente, o null. El que ya tiene los que pide la guía y está juntando para la Villa no está de brazos cruzados, ni el que puede pasar de etapa ahora mismo: ahí lo que toca es eso. Con `HASTA` ya no hace falta insistir, y al que le están ganando, tampoco: primero la tropa. */
function parado(P, b) {
  const C = de(P, b, 'centro'), E = P.eco[b]; return !C.length || !haceObreros(P, b) || C.some((i) => P.cola[i].length) || E.campana || cuantosObreros(P, b) >= HASTA || (E.et === 1 && cuantosObreros(P, b) >= META) || tocaEtapa(P, b) || apurado(P, b) || !pagan(P, b) || E.pob >= E.cupo ? null : C[0];
}

/** Hay comida de más y chatarra de menos: ahí no se habla de Huertas. */
const sobraComida = (P, b) => P.eco[b].r.c > 800 && P.eco[b].r.c > 2.2 * P.eco[b].r.h;
/** Los que juntan un recurso, y el campo con lugar más cercano a la base para mandar más. */
const juntando = (P, b, k) => gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === k), conLugar = (P, b, k, n) => cercaDe(P.campos.filter((c) => c.k === k && c.q > 0 && c.baja[b] >= 0 && !c.seca && !(c.huerta >= 0) && c.lug - c.g >= n), base(P, b));
/** Los pesqueros de un bando, y los pueblos que le quedan del otro lado del agua. */
const botes = (P, b) => gente(P, b, (i) => TIPOS[P.tipo[i]] === 'pesq'), enfrente = (P, b) => P.pueblos.filter((p) => alOtroLado(P, b, p) !== false);
const MAR_CERCA = 90;                                 // a cuántos metros de un campo de mar un pueblo de la costa «queda al lado» [a ojo: en El Estrecho el faro está a 85 del naufragio y a 68 de la salmuera]
/** El botón que ya deja elegidos a los que se cambian de campo, y muestra a cuál van. */
const pasa = (ids, c, cual) => [`Elegir ${ids.length} y ver ${cual}`, (h) => { h.sel.pon(ids.filter((i) => h.sel.propia(i))); ve(h, c); }];
/** Lleva la vista ahí, dejándolo en la parte que no tapan los paneles (hud.js, `lleva`). */
const ve = (h, c) => (h.lleva ? h.lleva(c.x, c.z) : h.camara.va(c.x, c.z));

const SUYA = 60;                                       // desde qué segundo se cuenta lo que esa facción hace mejor: antes hay que poner a todos a trabajar
const VOLTEA = 75;                                    // en cuántos segundos tiene que caer un Centro entero con lo que se manda. Mientras le tiran no lo pueden reparar, pero más lento que eso la tropa se queda ahí recibiendo, y al otro le siguen saliendo los que la echan
const NAVE = { aer: 2, fus: 8 };                       // con cuántos juntos se baja una Nave sin perder casi a nadie (medido, 8 peleas cada uno: con un antiaéreo o seis fusileros ya cae)
/** k clave · ya: sale aunque haya pelea y aunque haya otro a la vista · tras cuántos segundos seguidos hace falta que pase · vuelve a cuántos segundos de dicho puede salir otra vez · paso el de la guía que dice lo mismo · mira */
export const CONSEJOS = [
  /* lo que esa facción hace mejor: el que no lo sabe juega como con cualquiera. Una vez por partida, cuando ya encargó lo primero */
  { k: 'suya', tras: 5, mira(P, b) {
    if (!P.conLey || P.t < SUYA) return null; const v = suVentaja(P, b, true), u = Object.keys(UNI).filter((k) => F.arma[TIPOS.indexOf(k)] && !esSuya(k) && tiene(P, b, k) && PUESTO.some((q) => veces(P, b, k)[q])), k = u.length < 3 && u.every((k) => UNI[k].de === UNI[u[0]].de) && u[0], e = k && UNI[k].de, et = k && P.ley[b].cosa(P, b, k).et; if (!v.length) return null;
    return { cual: P.bandos[b].fac, t: `${v.join(' ')}${k && tiene(P, b, e) ? ` ${v.length > 1 ? `Tus ${lista(u.map((k) => lo(P, b, k).pl))} salen` : 'Salen'} de ${la(P, b, e)}${propio(P.bandos[b].fac, e) && ` (${propio(P.bandos[b].fac, e)})`}${et > P.eco[b].et ? `, desde ${ETAPAS[et].n}` : ''}.`.replace(' de el ', ' del ') : ''}` };
  } },
  /* su poder, la primera vez que viene bien: lo escribe cada facción, que es la que sabe cuándo (`propio.verbo.consejo`) */
  { k: 'poder', ya: true, tras: 1, mira(P, b) { const t = P.conLey && suyo(P, b).verbo?.consejo?.(P, b); return t ? { cual: P.bandos[b].fac, t } : null; } },
  /* la unidad que no tiene nadie más: que se puede sacar, apenas se puede; y del otro lado, qué hacer con ella la primera vez que se la ve. Los textos son de cada una (`consejo` y `contra`, en `propio.cosas`) */
  { k: 'unica', tras: 4, mira(P, b) {
    if (!P.conLey || P.t < TREGUA) return null; const C = suyo(P, b).cosas ?? {}, k = Object.keys(P.ley[b].suyas).find((k) => UNI[k] && C[k] && !SACADAS.includes(k) && !gente(P, b, (i) => TIPOS[P.tipo[i]] === k).length && (C[k].consejo || (tiene(P, b, k) && dondeSale(P, b, k) !== undefined && !traba(P, b, { q: 'producir', k, edif: dondeSale(P, b, k) })))); if (!k) return null;
    const suya = C[k].consejo?.(P, b); if (C[k].consejo) return suya ? { cual: k, t: suya } : null; const e = dondeSale(P, b, k), n = lo(P, b, k); return { cual: k, t: `Ya podés sacar ${una(P, b, k)}, que no ${n.f ? 'la' : 'lo'} tiene nadie más. ${n.mas}`, va: [`Elegir ${la(P, b, TIPOS[P.tipo[e]])}`, elige(e)], pista: `Después, ${di(`<kbd>${teclaEn(P, b, k)}</kbd> encarga ${n.f ? 'una' : 'uno'}`, `tocá «${n.n}»`)}` };
  } },
  /* el edificio que no tiene nadie más, apenas se puede levantar; y del otro lado, qué hacer con él la primera vez que se lo ve */
  { k: 'edificio', tras: 6, mira(P, b) {
    if (!P.conLey || apurado(P, b)) return null; const C = suyo(P, b).cosas ?? {}, k = EDIFICIOS_UNICOS.find((k) => C[k] && P.ley[b].suyas[k] && !P.edis[b].some((e) => TIPOS[P.tipo[e]] === k) && (C[k].consejo || !traba(P, b, esSobre(P, b, k) ? { q: 'producir', k, edif: dondeSale(P, b, k) } : { q: 'construir', tipo: k }))); if (!k) return null;
    const t = C[k].consejo ? C[k].consejo(P, b) : C[k].mas; if (!t) return null; const f = lo(P, b, k); return { cual: k, t: `Ya podés ${esSobre(P, b, k) ? 'hacer' : 'levantar'} ${f.f ? 'la' : 'el'} ${f.n}. ${t}`, va: esSobre(P, b, k) ? [`Elegir ${la(P, b, P.ley[b].suyas[k].sobre)}`, elige(dondeSale(P, b, k))] : construir, pista: esSobre(P, b, k) ? '' : di(`Con obreros elegidos, <kbd>${teclaEn(P, b, k)}</kbd>`, '') };
  } },
  { k: 'contraedificio', ya: true, tras: 2, mira(P, b) { if (!P.conLey) return null; const C = suyo(P, 1 - b).cosas ?? {}, e = P.edis[1 - b].find((e) => C[TIPOS[P.tipo[e]]]?.contra && P.obra[e] >= 1 && seLoVe(P, b, e)); return e === undefined ? null : { cual: TIPOS[P.tipo[e]], t: C[TIPOS[P.tipo[e]]].contra, x: P.x[e], z: P.z[e] }; } },
  /* lo que tira escondido en tierra: no se le puede tirar hasta que alguien de los que ven se acerque */
  { k: 'escondidos', ya: true, tras: 1, mira(P, b) {
    if (!P.conLey || !P.escondidos) return null; const no = (i) => !seLoVe(P, b, i) && F.red[P.tipo[i]] !== BARCO && P.t - P.tiroT[i] < 6, i = gente(P, 1 - b, no)[0] ?? P.edis[1 - b].find(no); if (i === undefined) return null; const f = lo(P, 1 - b, TIPOS[P.tipo[i]]), R = ESCONDE[TIPOS[P.tipo[i]]].ven, x = gente(P, b, (i) => R[TIPOS[P.tipo[i]]] > 0 && !obrera(P, i));
    return { cual: TIPOS[P.tipo[i]], t: `Te tira ${f.f ? 'una' : 'un'} ${f.n} y no ${f.f ? 'la' : 'lo'} ves. A ${R.exp} m ${f.f ? 'la' : 'lo'} descubre un ${POR.exp.n}, una ${POR.nav.n} o un obrero, y recién ahí se le puede tirar.`, va: x.length ? [`Elegir ${la(P, b, TIPOS[P.tipo[x[0]]])}`, elige(x[0])] : undefined };
  } },
  { k: 'contraunica', ya: true, tras: 2, mira(P, b) {
    if (!P.conLey) return null; const C = suyo(P, 1 - b).cosas ?? {}, k = Object.keys(P.ley[1 - b].suyas).find((k) => UNI[k] && C[k]?.contra && gente(P, 1 - b, (i) => TIPOS[P.tipo[i]] === k && !P.fuera[i]).length); return k ? { cual: k, t: C[k].contra } : null;
  } },
  /* lo primero que vuela da vuelta la partida si uno sigue sacando tanques, que ni la rozan */
  { k: 'nave', ya: true, tras: 1, mira(P, b) {
    const n = gente(P, 1 - b, (i) => TIPOS[P.tipo[i]] === 'nav').length; if (!n) return null; const son = (k) => gente(P, b, (i) => TIPOS[P.tipo[i]] === k), at = son('at'); if (son('aer').length / NAVE.aer + son('fus').length / NAVE.fus >= n) return null; const C = de(P, b, 'cuartel')[0], cu = tiene(P, b, 'cuartel'), no = Object.keys(UNI).filter((k) => UNI[k].de && k !== 'nav' && k !== 'obr' && k !== 'at' && !(F.contra[TIPOS.indexOf(k)][TIPOS.indexOf('nav')] > 0));
    return { t: `El otro tiene ${n > 1 ? `${n} ${POR.nav.pl}` : `una ${POR.nav.n}`}, y ${lista([...no.slice(0, 1), 'at'].map((k) => POR[k].pl.toLowerCase()))} no le pegan. ${n > 1 ? 'A cada una la bajan' : 'La bajan'} ${letras(NAVE.aer)} ${POR.aer.pl.toLowerCase()}, que son ${POR.at.pl.toLowerCase()} mejorados, ${/^o/.test(letras(NAVE.fus)) ? 'u' : 'o'} ${letras(NAVE.fus)} ${POR.fus.pl.toLowerCase()} juntos.${P.eco[b].et >= EDI.anti.et ? ` En la base, una ${EDI.anti.n}.` : tiene(P, b, 'nido') ? ` En la base, un ${EDI.nido.n} también le tira.` : ''}`,
      va: at.length ? [`Elegir ${at.length > 1 ? `${letras(Math.min(at.length, n * NAVE.aer))} ${POR.at.pl.toLowerCase()}` : `el ${POR.at.n}`}`, (h) => { const v = at.filter((i) => h.sel.propia(i)).slice(0, n * NAVE.aer); if (v.length) h.sel.pon(v); }] : !cu ? undefined : C === undefined ? construir : [`Elegir el ${EDI.cuartel.n}`, elige(C)], pista: at.length ? `Después, ${di(`<kbd>${teclaEn(P, b, 'aer')}</kbd> los vuelve ${POR.aer.pl.toLowerCase()}`, 'tocá «Volverlo antiaéreo»')}` : !cu ? undefined : C === undefined ? `Salen del ${EDI.cuartel.n}` : `Después, ${di(`<kbd>${teclaEn(P, b, 'at')}</kbd> encarga uno`, `tocá «${POR.at.n}»`)}` };
  } },
  /* en el mar pasa lo mismo que con la Nave: hay que saber qué sacar mientras pasa. Al que no se ve no se le puede tirar, y desde la playa al Crucero no lo alcanza casi nada */
  { k: 'escondido', ya: true, tras: 1, mira(P, b) {
    if (!P.escondidos) return null; const i = gente(P, 1 - b, (i) => !seLoVe(P, b, i)).map((i) => P.blanco[i]).find((e) => e >= 0 && P.vivo[e] && P.bando[e] === b && P.t - P.golpeT[e] < 6); if (i === undefined) return null; const ven = gente(P, b, (i) => ['esc', 'nav'].includes(TIPOS[P.tipo[i]])), A = de(P, b, 'astillero')[0];
    return { t: `Eso son torpedos: hay un ${POR.sub.n} y no lo ves. A ${ESCONDE.sub.ven.esc} m lo descubre una ${POR.esc.n}, una ${POR.nav.n} o un ${EDI.astillero.n}, y recién ahí se le puede tirar. ${ven.length ? 'Llevá una hasta ahí.' : `Llevate los barcos para el ${EDI.astillero.n}.`}`, x: P.x[i], z: P.z[i], va: ven.length ? [`Elegir ${POR[TIPOS[P.tipo[ven[0]]]].f ? 'la' : 'el'} ${POR[TIPOS[P.tipo[ven[0]]]].n}`, elige(ven[0])] : A !== undefined ? [`Elegir el ${EDI.astillero.n}`, elige(A)] : undefined };
  } },
  { k: 'crucero', ya: true, tras: 2, mira(P, b) {
    if (!P.mapa.agua) return null; const v = gente(P, 1 - b, (i) => TIPOS[P.tipo[i]] === 'cru' && P.blanco[i] >= 0 && P.bando[P.blanco[i]] === b && F.red[P.tipo[P.blanco[i]]] !== BARCO); if (!v.length || gente(P, b, (i) => ['sub', 'nav'].includes(TIPOS[P.tipo[i]])).length) return null; const c = v[0], A = de(P, b, 'astillero')[0];
    return { t: `Un ${POR.cru.n} te tira desde el agua a ${UNI.cru.ran} m: no lo alcanza ninguna defensa. Corré la tropa de la orilla. Lo hunden los ${POR.sub.pl} y las ${POR.nav.pl}; desde la playa, la ${POR.art.n}.`, x: P.x[c], z: P.z[c], va: A !== undefined && P.eco[b].et >= UNI.sub.mar ? [`Elegir el ${EDI.astillero.n}`, elige(A)] : ['Ver dónde está', (h) => ve(h, { x: P.x[c], z: P.z[c] })], pista: A !== undefined && P.eco[b].et >= UNI.sub.mar ? di(`<kbd>${teclaDe('sub')}</kbd> encarga un ${POR.sub.n}`, `Tocá «${POR.sub.n}»`) : '' };
  } },
  { k: 'cupo', tras: 4, vuelve: 60, paso: 'vivienda', mira(P, b) {
    const E = P.eco[b], q = faltaLugar(P, b), n = E.cupo - E.pob, suyo_ = P.conLey && suNo(P.bandos[b].fac, 'cupo', { eco: E }); if (!q) return null; if (suyo_) return q === 'justo' ? null : { t: `${suyo_}.`, va: construir }; if (q === 'justo') return traba(P, b, { q: 'construir', tipo: 'vivienda' }) ? null : { cual: 'justo', t: `${n === 1 ? 'Queda un lugar' : `Quedan ${n} lugares`} para gente. Levantá ya ${una(P, b, 'vivienda')}, que suma ${EDI.vivienda.pob}: si se llena, no sale nadie hasta que esté.`, va: construir };
    return { t: `${n > 0 ? `No entra el que sigue: hay lugar para ${n} más` : `No queda lugar para más gente: ${E.pob} de ${E.cupo}`}. Una ${lo(P, b, 'vivienda').n} suma ${EDI.vivienda.pob}. La próxima, levantala antes de llegar.`, va: construir };
  } },
  /* con lo de la base trabajando, lo que más rinde es que caminen menos */
  { k: 'deposito', tras: 20, paso: 'deposito', mira(P, b) {
    if (P.t < ARRIMA || de(P, b, 'deposito', false).length || !de(P, b, 'cuartel', false).length || traba(P, b, { q: 'construir', tipo: 'deposito' })) return null; const o = acorta(P, b); if (!o || o.gente < 3) return null;
    return { t: `Con cada carga, los ${o.gente} ${CAMPO[o.c.clase].del} caminan ${Math.round(o.d)} m. Un ${EDI.deposito.n} bien pegado los deja trabajando: juntan ${pc(o.mas)} más.`, x: o.x, z: o.z, va: ['Ver dónde', (h) => { h.entrada.accion('construir'); ve(h, o); }] };
  } },
  /* se hace en un edificio que uno levantó para otra cosa: si no se dice, se pasa la partida sin verla. Pero recién cuando hay bastante gente a la que le sirva */
  { k: 'herr', tras: 12, mira(P, b) {
    const D = dondeSale(P, b, 'herr'), eD = D !== undefined && lo(P, b, TIPOS[P.tipo[D]]).n; if (D === undefined || P.eco[b].mej.herr > 0 || !tocaHerr(P, b) || traba(P, b, { q: 'producir', k: 'herr' })) return null;
    return { t: `El ${eD} también hace las Herramientas: todos los obreros juntan ${pc(HERR)} más, de ahí en adelante. Con los ${cuantosObreros(P, b)} que tenés ya conviene.`, va: [`Elegir el ${eD}`, elige(D)], pista: `Después, ${di(`<kbd>${teclaEn(P, b, 'herr')}</kbd> las encarga`, `tocá «${nombre('herr', P.eco[b])}»`)}` };
  } },
  /* donde hay mar: el Astillero a la hora en que lo levanta la computadora, y los pesqueros que entran. En un mapa seco ninguno de éstos mira nada */
  { k: 'astillero', tras: 20, paso: 'astillero', mira(P, b) {
    if (!P.mares?.length || P.t < MAR0 || de(P, b, 'astillero', false).length || apurado(P, b) || traba(P, b, { q: 'construir', tipo: 'astillero' })) return null; const c = cercaDe(P.mares.filter((c) => c.q > 0), base(P, b)), f = enfrente(P, b).find((p) => P.bando[p] !== b); if (!c) return null;
    return { t: `En el mar también se junta, y sin ocupar lugar. Un ${EDI.astillero.n} en la orilla saca ${POR.pesq.pl.toLowerCase()} y, con él, tu tropa cruza el agua sola${f === undefined ? '' : `: así se llega a ${puebloDe(P, P.mapa, f, true)}`.replace(' a el ', ' al ')}.`, x: c.x, z: c.z, va: ['Ver dónde va', (h) => { ve(h, c); h.entrada.construye('astillero'); }], pista: 'Va pegado al agua' };
  } },
  { k: 'pesqueros', tras: 25, vuelve: 240, paso: 'pesqueros', mira(P, b) {
    if (!P.mares?.length || apurado(P, b)) return null; const A = de(P, b, 'astillero')[0], n = botes(P, b).length; if (A === undefined || n + P.cola[A].filter((q) => q.k === 'pesq').length >= UNI.pesq.tope || traba(P, b, { q: 'producir', edif: A, k: 'pesq' })) return null;
    const c = cercaDe(P.mares.filter((c) => c.q > 0 && c.g < c.lug && muelle(P, b, c.x, c.z) >= 0), { x: P.x[A], z: P.z[A] }); if (!c) return null;
    return { t: `${n ? `Tenés ${plu(n, 'pesquero', 'pesqueros')}` : `Tu ${EDI.astillero.n} no tiene ${POR.pesq.pl.toLowerCase()}`} y entran ${letras(UNI.pesq.tope)}. Cada uno trae unos ${num(pesca(P, b, c) * 60)} de ${RECURSO[c.k]} por minuto ${CAMPO[c.clase].del}, y no ocupa lugar.`, x: c.x, z: c.z, va: [`Elegir el ${EDI.astillero.n}`, elige(A)], pista: di(`<kbd>${teclaEn(P, b, 'pesq')}</kbd> encarga uno`, `Tocá «${POR.pesq.n}»`) };
  } },
  /* con dos pesqueros afuera y el otro también en el agua, el que no los cuida los pierde */
  { k: 'escolta', tras: 25, vuelve: 420, mira(P, b) {
    if (!P.mares?.length || P.eco[b].et < UNI.esc.mar || apurado(P, b)) return null; const A = de(P, b, 'astillero')[0], n = botes(P, b).length; if (A === undefined || n < 2 || gente(P, b, (i) => TIPOS[P.tipo[i]] === 'esc').length || P.cola[A].some((q) => q.k === 'esc') || !(gente(P, 1 - b, (i) => UNI[TIPOS[P.tipo[i]]]?.mar && seLoVe(P, b, i)).length || de(P, 1 - b, 'astillero').length) || traba(P, b, { q: 'producir', edif: A, k: 'esc' })) return null;
    return { t: `Tus ${n} ${POR.pesq.pl.toLowerCase()} andan solos, y el otro también salió al agua. Una ${POR.esc.n} los cuida: es rápida, baja ${POR.nav.pl} y descubre ${POR.sub.pl.toLowerCase()}.`, x: P.x[A], z: P.z[A], va: [`Elegir el ${EDI.astillero.n}`, elige(A)], pista: di(`<kbd>${teclaDe('esc')}</kbd> encarga una`, `Tocá «${POR.esc.n}»`) };
  } },
  /* juntar es lento: lo que decide es en qué está cada obrero, y todo lo que sale del Centro va solo al trigal */
  { k: 'reparto', tras: 15, vuelve: 120, mira(P, b) {
    const r = P.eco[b].r, [k, no] = r.c > r.h ? ['h', 'c'] : ['c', 'h'], van = juntando(P, b, no), hay = juntando(P, b, k).length;
    const cambia = (no, k) => {
      const C = de(P, b, 'centro')[0]; if (r[no] < 9 * TRUEQUE.da || r[k] * 3 > r[no] || C === undefined || traba(P, b, { q: 'trueque', de: no, a: k })) return null;
      return { cual: k === 'l' ? 'truequelitio' : 'trueque', t: `Sobra ${RECURSO[no]} (${num(r[no])}) y falta ${RECURSO[k]}. En el ${EDI.centro.n}, por cada ${TRUEQUE.da} de ${RECURSO[no]} te dan ${recibe(P, b)} de ${RECURSO[k]}.`, va: [`Elegir el ${EDI.centro.n}`, elige(C)], pista: 'Está en su panel, en «Trueque»' };
    };
    if (P.eco[b].et >= 2 && r.l < 100 && (juntando(P, b, 'l').length || !conLugar(P, b, 'l', 1))) { const l = cambia(no, 'l'); if (l) return l; }   // ya lo juntan, o no hay de dónde: con lo que sobra se consigue igual. Si hay veta y nadie en ella, eso lo dice «litio»
    if (r[no] < 300 || r[k] * 2.2 > r[no]) return null; const n = Math.max(2, Math.min(4, Math.ceil((van.length - hay) / 3)));
    if (van.length < hay + 3 && !(r[no] > 350 && r[k] * 3 < r[no] && van.length - n >= FIERROS && conLugar(P, b, k, n))) return cambia(no, k);   // repartidos están: lo que sobra es de antes, y para eso está el trueque. Pero si se sigue juntando sola una cosa y de la otra no queda nada, igual hay que pasar gente, sin bajar de los que pide la guía
    const c = conLugar(P, b, k, n); if (!c) return null; const en = CAMPO[c.clase].en;
    return { t: `Sobra ${RECURSO[no]} y falta ${RECURSO[k]}: juntan ${van.length} de un lado y ${hay || 'ninguno'} del otro. Pasá ${n} obreros a ${en}.`.replace(' a el ', ' al '), x: c.x, z: c.z, va: pasa(van.slice(0, n), c, en), pista: `Después, ${di('clic derecho en', 'tocá')} ${en}` };
  } },
  { k: 'litio', tras: 15, vuelve: 180, mira(P, b) {
    const E = P.eco[b]; if (E.et < 2 || E.r.l >= 100 || !de(P, b, 'fabrica', false).length || juntando(P, b, 'l').length || P.pueblos.some((i, n) => P.bando[i] === b && P.mapa.pueblos[n].da === 'l')) return null; const c = conLugar(P, b, 'l', 2), van = ['c', 'h'].map((k) => juntando(P, b, k)).sort((p, q) => q.length - p.length)[0]; if (!c || van.length < 4) return null;
    return { t: `Nadie junta litio, y lo piden ${tiene(P, b, 'tan') ? `los ${POR.tan.pl.toLowerCase()} y ` : ''}las mejoras. Para empezar, con dos obreros en la veta alcanza.`, x: c.x, z: c.z, va: pasa(van.slice(0, 2), c, 'la veta'), pista: `Después, ${di('clic derecho en', 'tocá')} la veta` };
  } },
  /* cuando se acaba un campo, los que no entran en otro del mismo recurso quedan parados, aunque haya lugar en lo demás */
  { k: 'libres', tras: 10, vuelve: 90, mira(P, b) {
    const v = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 0 && !P.ord[i]); if (!v.length) return null; const r = P.eco[b].r, K = sirve(P.eco[b]).sort((p, q) => r[p] - r[q]), entran = (n) => { for (const k of K) { const c = conLugar(P, b, k, n); if (c) return c; } return null; }, c = entran(v.length) ?? entran(1) ?? P.campos[conviene(P, b)]; if (!c) return null; const H = suHuerta(P, b), en = c.huerta >= 0 ? `${H.f ? 'la' : 'el'} ${H.n}` : CAMPO[c.clase].en;
    // sólo los que entran, los que están más cerca: si se eligen todos, los que sobran vuelven a quedar parados y parece que el consejo no sabía
    const n = Math.min(v.length, c.lug - c.g), van = v.sort((p, q) => Math.hypot(P.x[p] - c.x, P.z[p] - c.z) - Math.hypot(P.x[q] - c.x, P.z[q] - c.z)).slice(0, n), sobran = v.length - n, otro = sobran && K.map((k) => P.campos.find((f) => f !== c && f.k === k && f.q > 0 && f.baja[b] >= 0 && !f.seca && !(f.huerta >= 0) && f.lug > f.g)).find(Boolean);
    return { t: `${v.length === 1 ? 'Hay un obrero' : `Hay ${v.length} obreros`} sin hacer nada, y en ${en} ${!sobran ? 'queda lugar' : n === 1 ? 'entra uno' : `entran ${n}`}.${!sobran ? '' : otro ? ` En ${CAMPO[otro.clase].en} también queda lugar.` : sobraComida(P, b) && paraDeposito(P, b) ? ` Para ${sobran > 1 ? `los otros ${sobran}` : 'el otro'}, un ${EDI.deposito.n} al lado de otro campo.` : ` Para ${sobran > 1 ? `los otros ${sobran}` : 'el otro'}, ${H.pl}: entran ${JUNTA.huerta} en cada un${H.f ? 'a' : 'o'}.`}`, x: c.x, z: c.z, va: [`${v.length === 1 ? 'Elegirlo' : sobran ? `Elegir ${n === 1 ? 'uno' : n}` : 'Elegirlos'} y ver ${en}`, (h) => { h.sel.pon(van.filter((i) => h.sel.propia(i))); ve(h, c); }], pista: `Después, ${di('clic derecho en', 'tocá')} ${en}` };
  } },
  { k: 'campo', tras: 5, vuelve: 90, mira(P, b) {
    if (hayCampo(P, b)) return null; const v = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 0 && !P.ord[i]), C = parado(P, b); if (!v.length && C == null) return null;   // o hay gente de brazos cruzados, o el Centro está parado y el que salga no va a tener dónde
    const huerta = suHuerta(P, b), otro = paraDeposito(P, b) ? `Un ${EDI.deposito.n} al lado de otro campo da lugar en todo ese campo.` : abreCampo(P, b) ? 'Otro pueblo abre los campos que tiene al lado.' : '';
    return { t: `${v.length === 1 ? 'Hay un obrero' : v.length ? `Hay ${v.length} obreros` : 'Tus campos están completos: el próximo obrero queda'} sin ${v.length ? 'campo donde trabajar' : 'trabajo'}. ${otro && sobraComida(P, b) ? '' : `${huerta.f ? 'Una' : 'Un'} ${huerta.n} da ${RECURSO[huerta.k]} y lugar para ${JUNTA.huerta}. `}${otro}`.trim(), va: ['Ver qué levantar', (h) => { const o = v.filter((i) => h.sel.propia(i)).slice(0, 1); if (o.length) h.sel.pon(o); h.entrada.accion('construir'); }] };
  } },
  /* lo mismo con los pesqueros: el que se quedó sin campo no busca otro si no entra, y el que perdió el Astillero no tiene dónde bajar */
  { k: 'botes', tras: 10, vuelve: 120, mira(P, b) {
    if (!P.mares?.length) return null; const v = botes(P, b).filter((i) => P.oficio[i] === 0 && !P.ord[i]); if (!v.length) return null; const hay = v.length === 1 ? `Hay un ${POR.pesq.n.toLowerCase()}` : `Hay ${v.length} ${POR.pesq.pl.toLowerCase()}`;
    if (muelle(P, b, P.x[v[0]], P.z[v[0]]) < 0) return traba(P, b, { q: 'construir', tipo: 'astillero' }) ? null : { cual: 'sinmuelle', t: `${hay} sin dónde descargar lo que pesca. Hace falta un ${EDI.astillero.n} tuyo, o un pueblo tuyo en la costa.`, x: P.x[v[0]], z: P.z[v[0]], va: construir };
    const c = cercaDe(P.mares.filter((c) => c.q > 0 && c.g < c.lug && muelle(P, b, c.x, c.z) >= 0), { x: P.x[v[0]], z: P.z[v[0]] }); if (!c) return null; const n = Math.min(v.length, c.lug - c.g), en = CAMPO[c.clase].en;
    return { t: `${hay} sin hacer nada, y en ${en} ${n < v.length ? (n === 1 ? 'entra uno' : `entran ${n}`) : 'queda lugar'}.`, x: c.x, z: c.z, va: pasa(v.slice(0, n), c, en), pista: `Después, ${di('clic derecho', 'tocá')} ahí` };
  } },
  { k: 'parado', tras: 12, vuelve: 150, paso: 'obreros', mira(P, b) {
    const c = parado(P, b); if (c == null || !hayCampo(P, b)) return null; const $ = P.cuesta(b, 'obr'), q = RES.find((k) => $[k] > 0) ?? 'c';
    return { t: `El ${EDI.centro.n} está parado y hay ${num(P.eco[b].r[q])} de ${RECURSO[q]}. Cada obrero junta el resto de la partida: que no pare nunca.`, va: [`Elegir el ${EDI.centro.n}`, elige(c)], pista: `Después, ${di(`<kbd>${teclaEn(P, b, 'obr')}</kbd> encarga uno`, `tocá «${POR.obr.n}»`)}` };
  } },
  /* el trigal de la base se acaba, y lo que sigue son las Huertas: cada una es una obra y lleva a tres. Hay que empezar antes */
  { k: 'huertas', tras: 3, vuelve: 60, mira(P, b) {
    if (sobraComida(P, b)) return null;   // antes que más Huertas, esos obreros van a otra cosa («reparto»)
    for (const [j, c] of P.campos.entries()) {
      if (c.k !== 'c' || c.huerta >= 0 || c.baja[b] < 0 || !(c.q > 0)) continue; const n = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 1 && P.campoDe_[i] === j).length, s = dura(P, b, c); if (!n || s > 210 || s < 10) continue;
      const lugar = P.campos.filter((o) => o !== c && o.k === 'c' && o.q > 0 && o.baja[b] >= 0 && !(o.huerta >= 0 && P.bando[o.huerta] !== b)).reduce((m, o) => m + o.lug - o.g, 0) + de(P, b, 'huerta', false).filter((i) => P.obra[i] < 1).length * JUNTA.huerta, faltan = Math.ceil((n - lugar) / JUNTA.huerta); if (faltan < 1 || traba(P, b, { q: 'construir', tipo: 'huerta' })) return null;
      return { t: `Al trigal le queda comida para ${minutos(s)}. Andá levantando ${POR.huerta.pl}: entran ${JUNTA.huerta} en cada una, así que para esos ${n} ${faltan > 1 ? `hacen falta ${faltan}` : 'alcanza con una'}${lugar > 0 ? ' más' : ''}.`, va: construir, pista: `Cerca del ${EDI.centro.n} o de un ${EDI.deposito.n}, que caminen poco` };
    } return null;
  } },
  /* la Huerta que se quedó sin chatarra */
  { k: 'seca', tras: 4, vuelve: 120, mira(P, b) {
    const c = P.campos.find((c) => c.seca && c.huerta >= 0 && P.bando[c.huerta] === b), r = P.eco[b].r, H = suHuerta(P, b); if (!c || r.h >= H.vale || H.pl !== POR.huerta.pl) return null; const C = de(P, b, 'centro')[0], cambia = r.c >= TRUEQUE.da && C !== undefined && cambian(P, b), no = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 1 && P.campos[P.campoDe_[i]]?.k === 'h').length;
    return { t: `Una ${EDI.huerta.n} se vuelve a sembrar sola por ${H.vale} de chatarra, y no tenés. Mientras tanto rinde el ${pc(JUNTA.rastrojo)}. ${cambia ? `En el ${EDI.centro.n}, ${TRUEQUE.da} de comida son ${recibe(P, b)} de chatarra.` : no ? 'Poné más obreros en los fierros.' : 'Mandá obreros a los fierros.'}`, x: c.x, z: c.z, va: cambia ? [`Elegir el ${EDI.centro.n}`, elige(C)] : ['Ver la Huerta', (h) => h.camara.va(c.x, c.z)] };
  } },
  /* el que creció hasta acá ya tiene con qué: otra fila de obreros, más lugar y otra vida */
  { k: 'centro', tras: 15, vuelve: 240, mira(P, b) {
    const E = P.eco[b]; if (!tocaCentro(P, b) || apurado(P, b)) return null;
    return { t: `Ya te alcanza para un segundo ${EDI.centro.n}: ${haceObreros(P, b) ? 'saca otra fila de obreros, ' : ''}sube el tope de gente de ${E.techo} a ${TECHO} y es otra vida.`, va: construir, pista: `Se pierde al quedarse sin ninguno` };
  } },
  { k: 'agota', tras: 2, vuelve: 60, mira(P, b) {
    for (const [j, c] of P.campos.entries()) {
      if (c.k === 'c' || c.huerta >= 0 || c.baja[b] < 0) continue; const n = gente(P, b, (i) => obrera(P, i) && P.oficio[i] === 1 && P.campoDe_[i] === j).length; if (!n || c.q > n * JUNTA.ritmo * 90 || c.q < n * JUNTA.ritmo * 10) continue;   // le queda minuto y medio, o poco más; en los últimos segundos ya no hay tiempo de nada y lo dice «campo». La comida va aparte, en «huertas»
      if (P.campos.some((o) => o !== c && o.k === c.k && o.q > 0 && o.baja[b] >= 0 && o.lug - o.g >= n)) continue;   // tienen a dónde ir solos
      const otro = (f) => f.k === c.k && f.q > c.q * 2, o = paraDeposito(P, b, otro, c), pu = !o && abreCampo(P, b, otro); if (!o && !pu) return null;   // el que sigue tiene que ser uno al que se pueda llegar: con un Depósito, o tomando antes el pueblo de al lado
      const t = `${CAMPO[c.clase].queda} ${num(c.q)} de ${RECURSO[c.k]} y se termina${c.clase === 'fierros' || c.clase === 'ruinas' ? 'n' : ''}. `; if (!pu) return { t: `${t}Levantá ya un ${EDI.deposito.n} al lado de otro campo, así los ${n > 1 ? `${n} obreros` : 'obreros'} no paran.`, x: o.x, z: o.z, va: ['Ver el más cercano', (h) => h.camara.va(o.x, o.z)] };
      const x = P.x[pu.p], z = P.z[pu.p]; return { t: `${t}Hay más al lado ${`de ${puebloDe(P, P.mapa, pu.p, true)}`.replace(/^de el /, 'del ')}: con ese pueblo tuyo, ahí entra un ${EDI.deposito.n}.`, x, z, va: ['Ver el pueblo', (h) => h.camara.va(x, z)] };
    } return null;
  } },
  { k: 'pueblo', tras: 15, paso: 'pueblo', mira(P, b) {
    if (P.t < PUEBLO.abre || !tomaIgual(P, b)) return null;                                       // todavía no se pueden tomar
    const pelea = gente(P, b, (i) => armada(P, i)), quietos = pelea.filter((i) => P.estado[i] === 0 && (P.ord[i] === 0 || P.ord[i] === 4)); if (!quietos.length) return null;
    const van = (p) => pelea.some((i) => Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)); if (P.pueblos.filter((p) => P.bando[p] === b || (P.bando[p] === 2 && van(p))).length >= 2) return null;   // el que ya tiene dos, o los tiene en camino, sabe cómo es
    const v = P.pueblos.filter((p) => P.bando[p] === 2 && !alOtroLado(P, b, p) && !P.fuerza(1 - b, P.x[p], P.z[p], PUEBLO.cerca + 20) && !van(p)); if (!v.length) return null;   // al que quedó del otro lado del agua no se manda a nadie a pie: de ése habla «cruzar»
    const p = cercaDe(v.map((i) => ({ i, x: P.x[i], z: P.z[i] })), base(P, b)), n = deADos(P, b, p.i) ? Math.min(2, quietos.length) : 1, da = P.mapa.pueblos[P.pueblos.indexOf(p.i)].da;
    return { t: `Nadie tomó ${puebloDe(P, P.mapa, p.i, true)} todavía: son ${num(daPueblo(P, b))} de ${RECURSO[da]} por minuto. ${n > 1 ? 'Andá con dos: el otro también lo quiere.' : 'Mandá a uno solo, con uno alcanza.'}`, x: p.x, z: p.z, va: [`Elegir ${n > 1 ? 'dos' : 'uno'} y ver el pueblo`, (h) => { const v = quietos.filter((i) => h.sel.propia(i)).sort((a, c) => Math.hypot(P.x[a] - p.x, P.z[a] - p.z) - Math.hypot(P.x[c] - p.x, P.z[c] - p.z)).slice(0, n); if (v.length) h.sel.pon(v); ve(h, p); }], pista: `Después, ${di('clic derecho', 'tocá')} al lado` };
  } },
  /* ya se puede cruzar y el pueblo de enfrente sigue vacío: cómo se cruza, que es con la orden de siempre */
  { k: 'cruzar', tras: 15, paso: 'faro', mira(P, b) {
    if (!P.mares?.length || !P.cruza?.[b] || P.t < PUEBLO.abre) return null; const pelea = gente(P, b, (i) => armada(P, i)), quietos = pelea.filter((i) => P.estado[i] === 0 && (P.ord[i] === 0 || P.ord[i] === 4)); if (!quietos.length || pelea.some((i) => P.flota[i])) return null;
    const van = (p) => pelea.some((i) => Math.hypot(P.x[i] - P.x[p], P.z[i] - P.z[p]) < PUEBLO.cerca || (P.ord[i] && Math.hypot(P.lx[i] - P.x[p], P.lz[i] - P.z[p]) < PUEBLO.cerca + 6)), v = enfrente(P, b).filter((p) => P.bando[p] === 2 && !P.fuerza(1 - b, P.x[p], P.z[p], PUEBLO.cerca + 20) && !van(p)); if (!v.length) return null;
    const p = cercaDe(v.map((i) => ({ i, x: P.x[i], z: P.z[i] })), base(P, b)), n = Math.min(2, quietos.length), cual = puebloDe(P, P.mapa, p.i, true), da = P.mapa.pueblos[P.pueblos.indexOf(p.i)].da;
    return { t: `Tu tropa ya cruza el agua sola, y ${cual} sigue vacío: da ${num(PUEBLO.da * 60)} de ${RECURSO[da]} por minuto y recibe lo que pescan tus ${POR.pesq.pl.toLowerCase()}. A flote va despacio y no tira.`, x: p.x, z: p.z, va: [`Elegir ${n > 1 ? 'dos' : 'uno'} y ver ${cual}`, (h) => { const w = quietos.filter((i) => h.sel.propia(i)).sort((a, c) => Math.hypot(P.x[a] - p.x, P.z[a] - p.z) - Math.hypot(P.x[c] - p.x, P.z[c] - p.z)).slice(0, n); if (w.length) h.sel.pon(w); ve(h, p); }], pista: `Después, ${di('clic derecho', 'tocá')} al lado` };
  } },
  /* los pesqueros que van y vienen de lejos: con el pueblo de la costa, que también recibe la pesca, hacen la mitad del camino */
  { k: 'marlejos', tras: 20, vuelve: 240, mira(P, b) {
    if (!P.mares?.length) return null;
    for (const c of P.mares) {
      const n = c.quien.filter((i) => i >= 0 && P.bando[i] === b).length, e = n && c.q > 200 ? muelle(P, b, c.x, c.z) : -1; if (e < 0) continue; const p = cercaDe(P.pueblos.filter((p) => P.bando[p] !== b && alBorde(P, p, c.x, c.z) <= MAR_CERCA && atraque(P, p) >= 0).map((i) => ({ i, x: P.x[i], z: P.z[i] })), c); if (!p) continue;
      const mas = pesca(P, b, c, p.i) / pesca(P, b, c, e) - 1, cual = puebloDe(P, P.mapa, p.i, true), d = Math.round(alBorde(P, e, c.x, c.z)); if (mas < 0.25) continue;
      return { t: `${n === 1 ? `Tu ${POR.pesq.n.toLowerCase()}` : `Tus ${n} ${POR.pesq.pl.toLowerCase()}`} ${CAMPO[c.clase].del} ${n === 1 ? 'descarga' : 'descargan'} a ${d} m. Con ${cual} tuyo, que también recibe la pesca, ${n === 1 ? 'trae' : 'traen'} ${pc(mas)} más.${P.bando[p.i] === 2 ? (P.cruza?.[b] ? ' Tu tropa cruza sola.' : '') : ' Hoy es del otro.'}`, x: p.x, z: p.z, va: [`Ver ${cual}`, (h) => ve(h, p)] };
    } return null;
  } },
  /* con la economía lenta se puede estar creciendo quince minutos sin acordarse de cómo termina esto. Pero ganarle a su tropa no es ganarle a su base: el Centro y las defensas también tiran, y con fusileros no se cae. Al que no le da se lo manda a un pueblo, que es lo que sí puede */
  { k: 'gana', tras: 20, mira(P, b) {
    if (P.t < 480) return null; const o = 1 - b, v = gente(P, b, (i) => armada(P, i)), C = P.edis[o].filter((i) => TIPOS[P.tipo[i]] === 'centro'), yo = base(P, b), mia = P.fuerza(b), son = (L) => L.map((i) => ({ i, x: P.x[i], z: P.z[i] })), clase = (i) => TIPOS[P.tipo[i]]; if (v.length < 10 || !C.length || mia < 1.15 * P.fuerza(o) || v.some((i) => P.ord[i] && Math.hypot(P.lx[i] - yo.x, P.lz[i] - yo.z) > 200)) return null;   // el que ya está mandando gente lejos no necesita que se lo digan
    const c = cercaDe(son(C), yo), va = (que, p) => [`Elegir la tropa y ver ${que}`, (h) => { h.sel.pon(v.filter((i) => h.sel.propia(i))); h.camara.va(p.x, p.z); }], pista = `Después, ${di('<kbd>A</kbd> y clic', '«Avanzar» y tocá ahí')}: avanzan tirando`;
    if (mia >= 1.15 * (P.fuerza(o) + muro(P, o, c.x, c.z, 75)) && P.hpMax[c.i] < VOLTEA * v.reduce((s, i) => s + pega(clase(i), 'centro'), 0)) return { t: `Se gana dejando al otro sin ningún ${EDI.centro.n}, y tiene ${C.length > 1 ? C.length : 'uno'}. Hoy tu tropa puede más que la de él y que sus defensas: salí con los ${v.length} juntos, y de paso, los pueblos.`, x: c.x, z: c.z, va: va(`su ${EDI.centro.n}`, c), pista };
    const p = cercaDe(son(P.pueblos.filter((p) => P.bando[p] === o && alOtroLado(P, b, p) !== true && mia >= 1.15 * (P.fuerza(o, P.x[p], P.z[p], 110) + muro(P, o, P.x[p], P.z[p], 60)))), yo); if (!p || v.filter((i) => !FLOJO(clase(i), 'pueblo')).length < 3) return null; const cual = puebloDe(P, P.mapa, p.i, true);
    return { cual: 'pueblo', t: `Tu tropa puede más que la de él, pero para su ${EDI.centro.n} todavía falta: se defiende solo. Juntá ${POR.tan.pl.toLowerCase()} y ${POR.art.n.toLowerCase()}, y mientras tanto sacale ${cual} con los ${v.length} juntos.`, x: p.x, z: p.z, va: va(cual, p), pista };
  } },
  /* el que junta y junta, y no tiene con qué defenderlo */
  { k: 'tropa', tras: 15, vuelve: 120, mira(P, b) {
    const E = P.eco[b], C = de(P, b, 'cuartel'); if (P.t < 420 || !C.length || C.some((i) => P.cola[i].length) || E.cupo - E.pob < 3 || P.fuerza(b) > 0.7 * P.fuerza(1 - b) || traba(P, b, { q: 'producir', k: 'fus' })) return null; const c = P.cuesta(b, 'fus'), n = Math.min(E.cupo - E.pob, ...RES.filter((k) => c[k] > 0).map((k) => Math.floor(E.r[k] / c[k]))); if (n < 4) return null;
    const son = (b) => gente(P, b, (i) => armada(P, i)).length; return { t: `La tropa del otro puede más que la tuya: son ${son(1 - b)} contra ${son(b) || 'ninguno'}. Con lo que hay guardado salen ${n} ${POR.fus.pl.toLowerCase()}: que el ${EDI.cuartel.n} no pare.`, va: [`Elegir el ${EDI.cuartel.n}`, elige(C[0])], pista: `Después, ${di(`<kbd>${teclaEn(P, b, 'fus')}</kbd> encarga uno`, `tocá «${POR.fus.n}»`)}` };
  } },
  /* con tanques enfrente, esperar parado en el pasto o atrás de algo es otra pelea; y lo que cubre no se nota si nadie lo dice */
  { k: 'cubre', tras: 12, mira(P, b) {
    if (P.t < 300 || !gente(P, 1 - b, (i) => TIPOS[P.tipo[i]] === 'tan').length) return null; const v = gente(P, b, (i) => F.inf[P.tipo[i]] && F.arma[P.tipo[i]]); if (v.length < 5 || v.some((i) => cubre(P, i).k > 0)) return null; const Q = v.filter((i) => P.estado[i] === 0 && !P.fuera[i]), n = (i) => Q.filter((j) => Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j]) < 16);
    let g = []; for (const i of Q) { const m = n(i); if (m.length > g.length) g = m; } if (g.length < 5) return null; const x = g.reduce((s, i) => s + P.x[i], 0) / g.length, z = g.reduce((s, i) => s + P.z[i], 0) / g.length, p = puesto(P, x, z, 32), h = P.eco[b].r.h; if (!p && h < 120) return null;
    return { t: `El otro ya tiene ${POR.tan.pl}, y tu infantería espera a la intemperie. ${p ? `Quieta ${dondeTapa(P, resguarda(P, b, p.x, p.z))} le entra ${pc(cuantoTapa(P, p.x, p.z, resguarda(P, b, p.x, p.z)) || COBIJO.natural)} menos de cada tiro` : `Pegada atrás de una ${EDI.barricada.n} le entra ${pc(COBIJO.barricada)} menos de lo que viene de frente, y sale ${EDI.barricada.$.h} de ${RECURSO.h} el tramo`}.`,
      ...(p ? { x: p.x, z: p.z, va: [`Elegir los ${g.length} y ver dónde`, (h) => { h.sel.pon(g.filter((i) => h.sel.propia(i))); ve(h, p); }], pista: `Después, ${di('clic derecho', 'tocá')} ahí` } : { va: construir, pista: di(`<kbd>${teclaEn(P, b, 'barricada')}</kbd>, y arrastrar la línea`, 'Tocá «Barricada» y arrastrá la línea') }) };
  } },
  /* una casa vacía en el campo parece un adorno: que se entra, y para qué, no lo dice nadie. El que ya ocupó algo, lo sabe */
  { k: 'ocupar', tras: 8, mira(P, b) {
    if (P.t < 200 || P.sitios.some((m) => P.bando[m] === b)) return null; const v = gente(P, b, (i) => F.inf[P.tipo[i]] && F.arma[P.tipo[i]] && P.estado[i] === 0 && !P.fuera[i] && P.ord[i] !== 4); if (v.length < 3) return null;
    const L = P.sitios.filter((m) => P.bando[m] === 2 && ['casona', 'bunker', 'caida'].includes(TIPOS[P.tipo[m]]) && !P.fuerza(1 - b, P.x[m], P.z[m], 70)).map((m) => ({ m, x: P.x[m], z: P.z[m] })), g = { x: v.reduce((s, i) => s + P.x[i], 0) / v.length, z: v.reduce((s, i) => s + P.z[i], 0) / v.length }, c = cercaDe(L, g); if (!c || Math.hypot(c.x - g.x, c.z - g.z) > 130) return null;
    const f = POR[TIPOS[P.tipo[c.m]]], n = Math.min(f.entran, v.length), la = `${f.f ? 'la' : 'el'} ${f.n}`, van = v.sort((p, q) => Math.hypot(P.x[p] - c.x, P.z[p] - c.z) - Math.hypot(P.x[q] - c.x, P.z[q] - c.z)).slice(0, n);
    return { t: `Tu gente de a pie se puede meter en ${la} que hay cerca: entran ${f.entran}, tiran desde adentro y no le pega nadie hasta que ${f.f ? 'la' : 'lo'} rompen. Ojo con la ${POR.art.n}, que ${f.f ? 'la' : 'lo'} rompe rápido.`, x: c.x, z: c.z, va: [`Elegir ${letras(n)} y ver ${la}`, (h) => { h.sel.pon(van.filter((i) => h.sel.propia(i))); ve(h, c); }], pista: `Después, ${di(`clic derecho en ${la}. Con <kbd>S</kbd> salen`, `tocá ${la}`)}` };
  } },
  /* el Cañón tira para un lado solo: si vienen por el otro, se lo ve quieto y parece roto */
  { k: 'arco', ya: true, tras: 2, mira(P, b) {
    const C = de(P, b, 'canon').filter((e) => F.arco[P.tipo[e]] && !(P.vira[e] > 0) && P.blanco[e] < 0); for (const e of C) { const v = gente(P, 1 - b, (i) => !P.fuera[i] && F.contra[P.tipo[e]][P.tipo[i]] > 0 && Math.hypot(P.x[i] - P.x[e], P.z[i] - P.z[e]) < F.ran[P.tipo[e]]); if (v.length && !v.some((i) => enArco(P, e, P.x[i] - P.x[e], P.z[i] - P.z[e]))) return { t: `Le están entrando a un ${EDI.canon.n} por donde no mira: tira para un solo lado. Se lo puede girar, y tarda ${OCUPA.gira} s.`, x: P.x[e], z: P.z[e], va: [`Elegir el ${EDI.canon.n}`, elige(e)], pista: `Después, ${di('<kbd>G</kbd> y clic hacia donde vienen', 'tocá «Girar» y hacia donde vienen')}` }; } return null;
  } },
  /* uno por etapa, porque en cada una se abre otra cosa en qué gastar */
  ...[1, 2, 3, 4].map((et) => ({ k: 'plata' + et, tras: 20, vuelve: 75, paso: 'etapa', mira(P, b) {
    const E = P.eco[b]; if (E.et !== et) return null; const S = ETAPAS[Math.min(ETAPAS.length - 1, E.et + 1)].$; const taller = et >= 2 && tiene(P, b, 'fabrica') && !de(P, b, 'fabrica', false).length && !traba(P, b, { q: 'construir', tipo: 'fabrica' }); const mal = apurado(P, b); if (P.t < 120 || (!taller && suma(E.r) < (mal ? 250 : Math.min((et > 1 ? 1 : 1.6) * suma(S), 900)))) return null;   // después de la Villa lo que sigue es la Fábrica: apenas alcanza, se dice
    const q = taller && !mal && suma(E.r) < 900 ? { k: 'fabrica' } : enQue(P, b), fac = P.conLey ? P.bandos[b].fac : undefined, tengo = RES.filter((k) => E.r[k] >= 100).map((k) => `${num(E.r[k])} de ${RECURSO[k]}`); if (!tengo.length) return null;
    if (!q) { const [mas, , menos] = [...RES].sort((x, y) => E.r[y] - E.r[x]); if (E.r[mas] < 6 * TRUEQUE.da || !de(P, b, 'centro').length || !cambian(P, b)) return null; return { t: `Te sobra ${RECURSO[mas]} (${num(E.r[mas])}) y te falta ${RECURSO[menos]}. En el ${EDI.centro.n} se cambian ${TRUEQUE.da} de una cosa por ${recibe(P, b)} de otra.`, va: [`Elegir el ${EDI.centro.n}`, elige(de(P, b, 'centro')[0])] }; }
    const e = q.de && de(P, b, q.de)[0], f = POR[q.k] && lo(P, b, q.k), D = q.de && lo(P, b, q.de), que = q.k === 'etapa' ? `pasar a ${nombre('etapa', E)}, que abre ${lista(abreEn(P, b, E.et + 1).slice(0, 3))}` : MEJORAS[q.k] ? `${nombre(q.k, E)}, en ${la(P, b, q.de)}` : q.de ? `más tropa: ${una(P, b, q.k)}` : q.otro ? `${otra(P, b, q.k)}: lo que hay no da abasto, tiene la cola llena` : q.k === 'deposito' ? `un ${EDI.deposito.n}: pegado a otro campo, da lugar a más obreros` : `${una(P, b, q.k)}: ${f.hace[0].toLowerCase()}${f.hace.slice(1)}`;
    return { cual: UNI[q.k] ? 'tropa' : q.k, t: `${contra(P, b) ? `Tienen los ${letras(P.pueblos.length)} pueblos, y vos tenés` : 'Tenés'} ${lista(tengo)} sin usar. Alcanza para ${que}.`, va: e >= 0 ? [`Elegir ${D.f ? 'la' : 'el'} ${D.n}`, elige(e)] : construir };
  } })),
];
const OBRA = { k: 'obra', texto: (P, i) => `${lo(P, 0, TIPOS[P.tipo[i]]).f ? 'La' : 'El'} ${lo(P, 0, TIPOS[P.tipo[i]]).n} quedó por la mitad y nadie ${lo(P, 0, TIPOS[P.tipo[i]]).f ? 'la' : 'lo'} levanta. Elegí un obrero y ${di('hacé clic derecho en', 'tocá')} la obra.` };
const SOLA = 10, SALE = 16, LEE = 5, HUECO = 15, CALMA = 6, INSISTE = 30;   // segundos: que una obra lleve sola · que dura un consejo · que hay que verlo para darlo por dicho · entre uno y otro · de calma después de una pelea · de más que se espera con el que ya lo sabe

export class Consejos {
  /** `sabe`: las claves a las que ya se les hizo caso alguna vez; `alSaber(k)` las guarda. `apagados`: no sale ninguno, pero una obra sola se avisa igual. */
  constructor(hud, e, { sabe = [], apagados = false, alSaber = () => {} } = {}) { Object.assign(this, { hud, e, alSaber, apagados }); this.sabe = new Set(sabe); this.dichos = new Map(); this.desde = new Map(); this.obras = new Map(); this.ahora = this.ultimo = null; this.t = 0; this.hueco = 3; this.calma = 0; this._saca(); }
  apaga(si) { this.apagados = si; if (si) this._saca(); }
  _saca() { this.ahora = null; this.e.hidden = true; }
  /** Lo cerró la persona, o se pasó el tiempo. */
  cierra() { if (!this.ahora) return; this._dicho(this.ahora); this._saca(); this.hueco = HUECO; }
  _dicho({ k, cual = '' }) { this.dichos.set(k + cual, { t: this.hud.P.t, n: (this.dichos.get(k + cual)?.n ?? 0) + 1 }); }
  /** Ya se dijo, o ya lo sabe, y todavía no le toca volver. `cual`: el que cada vez pide otra cosa (antes la Fábrica, ahora pasar de etapa) lleva una cuenta por cada una, y la nueva no espera a la vieja. */
  _callado(k, cual = '') { const c = CONSEJOS.find((c) => c.k === k), d = this.dichos.get(k + cual); return d ? !(c?.vuelve && this.hud.P.t - d.t > c.vuelve * d.n) : this.sabe.has(k) && !c?.vuelve; }
  hace() { const a = this.ahora; if (!a) return; this.cierra(); a.va?.[1](this.hud); }
  _pon(k, d) {
    this.ahora = { ...d, k, texto: d.t, t: 0 }; this.ultimo = { k, t: 0 }; const e = this.e; e.dataset.k = k; e.innerHTML = `<header><b>Consejo</b><button type="button" class="x" data-a="cierraconsejo" aria-label="Cerrar el consejo">${icono('cierra')}</button></header><p></p>${d.va ? `<button type="button" class="hace" data-a="hazconsejo">${d.va[0]}</button>` : ''}${d.pista ? `<small>${d.pista}</small>` : ''}<button type="button" class="nunca" data-a="sinconsejos">Apagar los consejos</button>`; e.querySelector('p').textContent = d.t;
    e.hidden = false; if (d.x != null) this.hud.marcaLugar(d.x, d.z); this.hud.sonido?.ui?.('boton');
  }
  /** Una vez por segundo de partida. `dt`: segundos de verdad, que en pausa no corren para lo que se está leyendo. */
  actualiza(dt) {
    const h = this.hud, P = h.P; if (h.pausada || h.abierto) return; if (this.ahora) this.ahora.t += dt; if (this.ultimo) this.ultimo.t += dt; this.hueco -= dt; if ((this.t -= dt) > 0) return; const paso = 1; this.t = paso;
    const pelea = enPelea(P, 0); this.calma = pelea ? CALMA : this.calma - paso; if (pelea && this.ahora && !this.ahora.ya) { if (this.ahora.t >= LEE) this._dicho(this.ahora); this._saca(); }
    this._obras(); const u = this.ultimo, c = u && CONSEJOS.find((c) => c.k === u.k);
    if (u && c) { if (u.t < 60 && u.t > 1 && !c.mira(P, 0)) { this.ultimo = null; this._aprendio(u.k); if (this.ahora?.k === u.k) this.cierra(); } } if (this.ahora?.k === 'obra' && !solas(P, 0).includes(this.ahora.id)) { this._aprendio('obra'); this.cierra(); }
    if (this.ahora && this.ahora.t > SALE) this.cierra();
    for (const c of CONSEJOS) { const no = (c.paso && h.guia?.falta(c.paso)) || (!c.vuelve && this._callado(c.k)), m = no ? null : c.mira(P, 0), si = m && !this._callado(c.k, m.cual) ? m : null; if (!si) this.desde.delete(c.k); else { const t = (this.desde.get(c.k) ?? 0) + paso; this.desde.set(c.k, t); if (t >= c.tras + (this.sabe.has(c.k) ? INSISTE : 0) && (c.ya ? this._urge(c.k, si.cual) : this._puede(c.k, si.cual))) this._pon(c.k, c.ya ? { ...si, ya: true } : si); } }
  }
  _puede(k, cual) { return !this.apagados && !this.ahora && this.hueco <= 0 && this.calma <= 0 && !this._callado(k, cual); }
  /** El que no puede esperar corre al que esté. */
  _urge(k, cual) { if (this.apagados || this.ahora?.ya || this._callado(k, cual)) return false; this._saca(); return true; }
  _aprendio(k) { if (this.sabe.has(k)) return; this.sabe.add(k); this.alSaber(k); }
  /** Una obra que quedó sola: la primera vez se explica qué hacer; las demás, o con los consejos apagados, un aviso corto. Una vez por obra. */
  _obras() {
    const P = this.hud.P, v = solas(P, 0); for (const i of this.obras.keys()) if (!v.includes(i)) this.obras.delete(i);
    for (const i of v) { const o = this.obras.get(i) ?? { t: P.t, dicho: false }; this.obras.set(i, o); if (o.dicho || P.t - o.t < SOLA) continue; o.dicho = true; const d = { id: i, x: P.x[i], z: P.z[i] }; if (this._puede('obra')) this._pon('obra', { ...d, t: OBRA.texto(P, i), va: ['Elegir un obrero e ir', (h) => { h.entrada.accion('construir'); h.camara.va(d.x, d.z); }] }); else this.hud.aviso('sola', `Nadie levanta ${la(P, 0, TIPOS[P.tipo[i]])}`, d.x, d.z); }
  }
}
