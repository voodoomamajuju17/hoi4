import { TIPOS, UNIDADES, COSA, COLA, ALCE, F as N, UNI, EDI, ETAPAS, MEJORAS, JUNTA, PUEBLO, POB, SUBE, TRUEQUE } from '../nucleo/datos.js';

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
const baja = (s) => s[0].toLowerCase() + s.slice(1), pc = (f) => Math.round(f * 100) + ' %';

/**
 * pl plural · f femenino · foto: lugar en la tira de retratos (si no está, se dibuja con iconos.js) · t: tecla del botón
 * gana y pierde: contra quién · hace: qué es, en una línea que entra en el botón · mas: el resto, para el cartel de ayuda
 * Las teclas no pisan ninguna de las de siempre (A M S G X Q P O C B Z H) ni otra del mismo grupo de botones.
 */
const MURO = Math.max(...Object.values(EDI).filter((e) => e.def && e.et < 9).map((e) => e.ran), EDI.centro.ran);   // lo más lejos que llega algo que no se mueve
/** Lo que `k` le saca por segundo a `a`, con las tablas de hoy: de acá sale contra qué sirve cada uno, así un cambio de números no deja a un texto mintiendo. */
export const pega = (k, a) => { const t = TIPOS.indexOf(k); return N.arma[t] ? (N.dmg[t] / N.cd[t]) * N.contra[t][TIPOS.indexOf(a)] : 0; };
const RINDE = (k, a) => pega(k, a) / N.pob[TIPOS.indexOf(k)], FLOJO = (k, a) => RINDE(k, a) < Math.max(RINDE('at', a), RINDE('tan', a)) * .35;   // por lugar que ocupa, que es lo que limita cuántos se mandan: el flojo casi no le hace nada
const D = {
  fus: { pl: 'Fusileros', foto: 0, t: 'F', gana: 'antitanque, explorador y nave', pierde: 'tanque y artillería', hace: 'Barato, tira a todo', mas: `Barre a los antitanques. Contra blindaje${FLOJO('fus', 'pueblo') ? ' y contra edificios' : ''} casi no hace nada.` },
  at: { pl: 'Antitanques', foto: 1, t: 'T', gana: 'tanque, explorador y nave', pierde: 'fusilero y artillería', hace: 'Rompe tanques', mas: 'A la infantería le hace poco. Un par solo no alcanza contra un tanque: juntá cuatro.' },
  exp: { pl: 'Exploradores', foto: 3, t: 'E', gana: 'obreros sin custodia', pierde: 'casi toda la tropa', hace: 'Rápido, caza obreros', mas: 'Llega primero a los pueblos y a los obreros del otro.' },
  tan: { pl: 'Tanques', foto: 2, t: 'T', gana: 'fusilero, explorador y artillería', pierde: 'antitanque y nave', hace: 'Caro, y se nota', mas: 'Aguanta y pega fuerte. Conviene que no vaya solo.' },
  art: { pl: 'Artillería', f: 1, foto: 6, t: 'R', gana: 'infantería, explorador y edificios', pierde: 'tanque y nave', hace: 'Voltea edificios', mas: `Tira a ${UNI.art.ran} m${UNI.art.ran > MURO ? ', más lejos que cualquier defensa' : ''}, pero no a menos de ${UNI.art.min}.` },
  nav: { pl: 'Naves', f: 1, foto: 4, t: 'N', gana: 'tanque, artillería y explorador', pierde: 'fusilero y antitanque', hace: 'Vuela por encima', mas: '' },
  obr: { pl: 'Obreros', t: 'R', hace: 'Junta y levanta', mas: 'También repara. No pelea. Sale y va derecho a donde marca el punto de reunión.' },
  bes: { pl: 'Bestias', f: 1, foto: 9, t: 'E', gana: 'tanques y edificios', pierde: 'muchos antitanques y naves juntos', hace: 'Una sola a la vez', mas: 'La que voltea bases.' },
  centro: { pl: 'Centros', t: 'T', hace: 'Otra vida, más obreros', mas: `Da ${EDI.centro.pob} de lugar, saca otra fila de obreros y se defiende. Perdés cuando te quedás sin ninguno.` },
  vivienda: { pl: 'Viviendas', f: 1, t: 'V', hace: `${EDI.vivienda.pob} lugares más`, mas: `Sin lugar no sale nadie. El tope es ${POB}.` },
  huerta: { pl: 'Huertas', f: 1, t: 'U', hace: 'Comida sin fin', mas: `Para ${JUNTA.huerta} obreros, un poco más lenta que un trigal. Va cerca de un Centro o de un Depósito.` },
  deposito: { pl: 'Depósitos', t: 'D', hace: 'Ahí descargan', mas: `Ponelo pegado a un campo: hasta ${JUNTA.baja} m sirve, y cuanto más cerca, menos caminan. Hace las Herramientas.` },
  cuartel: { pl: 'Cuarteles', t: 'E', hace: 'Tropa de a pie', mas: '' },
  fabrica: { pl: 'Fábricas', f: 1, t: 'F', hace: 'Tanques', mas: '' },
  arsenal: { pl: 'Arsenales', t: 'R', hace: 'Mejora la tropa', mas: '' },
  pista: { pl: 'Pistas', f: 1, t: 'I', hace: 'Naves', mas: '' },
  nido: { pl: 'Nidos', t: 'N', hace: 'Frena infantería', mas: `Tira a ${EDI.nido.ran} m, también a las naves. Contra tanques no alcanza.` },
  canon: { pl: 'Cañones', t: 'K', hace: 'Frena tanques', mas: `Tira a ${EDI.canon.ran} m. A las naves no les pega.` },
  pueblo: { pl: 'Pueblos', hace: '', mas: '' },
};
D.nav.mas = `Le tiran sólo ${lista([...Object.keys(UNI).filter((k) => UNI[k].aire), ...Object.keys(EDI).filter((k) => D[k] && EDI[k].aire)].map((k) => D[k].pl.toLowerCase()))}.`;
/** Por índice de tipo: { clave, n, pl, f, foto, tecla, hace, mas, ...números de las tablas } */
export const FICHA = TIPOS.map((k, t) => { const { t: tecla, ...d } = D[k]; return { clave: k, ...COSA[k], ...d, tecla, edif: t >= UNIDADES, dmg: Math.round(N.dmg[t]) }; });
/** Lo mismo, por clave, más las etapas y las mejoras. */
export const POR = Object.fromEntries(FICHA.map((f) => [f.clave, f]));
export const tipoDe = (k) => TIPOS.indexOf(k);
/** «un Cuartel», «una Vivienda» */
export const un = (k) => `${POR[k].f ? 'una' : 'un'} ${POR[k].n}`;

/** Lo que sale de cada edificio, en el orden en que van los botones. */
export const SACA = Object.fromEntries(Object.keys(EDI).map((k) => [k, [...Object.keys(UNI).filter((u) => UNI[u].de === k), ...(k === 'centro' ? ['etapa'] : []), ...Object.keys(MEJORAS).filter((m) => MEJORAS[m].de === k)]]));
/** Los edificios que levantan los obreros: arriba lo del principio, abajo lo que se abre después. */
export const OBRAS = ['vivienda', 'huerta', 'deposito', 'cuartel', 'nido', 'fabrica', 'arsenal', 'canon', 'centro', 'pista'];
const TECLA = { etapa: 'E', herr: 'E', armas: 'R', serie: 'I' };
export const teclaDe = (k) => TECLA[k] ?? POR[k]?.tecla;
export const esMejora = (k) => k in MEJORAS;

/** Todo lo que se abre al llegar a una etapa: edificios, unidades y niveles de mejora. */
export function abre(et) {
  const v = [...OBRAS.filter((k) => EDI[k].et === et).map((k) => EDI[k].n), ...Object.keys(UNI).filter((k) => UNI[k].et === et).map((k) => UNI[k].n)];
  for (const k in MEJORAS) MEJORAS[k].et.forEach((e, i) => { if (e === et) v.push(MEJORAS[k].n + (MEJORAS[k].et.length > 1 ? ' ' + (i + 1) : '')); }); return v;
}
/** Cómo se llama un botón para este bando ahora: las mejoras y las etapas, por el nivel que sigue. */
export function nombre(k, eco) {
  if (k === 'etapa') return ETAPAS[Math.min(ETAPAS.length - 1, eco.et + 1)].n; const m = MEJORAS[k]; if (!m) return POR[k].n;
  return m.et.length > 1 ? `${m.n} ${Math.min(m.et.length, eco.mej[k] + 1)}` : m.n;
}
/** Lo que da, en una línea que entra en el botón, y lo que lo explica en el cartel. */
export function da(k, eco) {
  if (k === 'etapa') { const v = abre(eco.et + 1); return { hace: `Abre ${v.length} cosas`, mas: v.length ? `Abre ${lista(v)}. Los obreros juntan ${pc(JUNTA.etapa)} más y el Centro pega más fuerte. Mientras tanto, ese Centro no saca obreros.` : '' }; }
  if (k === 'herr') return { hace: 'Juntan más por viaje', mas: 'Cada obrero junta más rápido y carga más. Vale para todos, y conviene temprano.' };
  if (k === 'armas') return { hace: `Pega y aguanta ${pc(SUBE.armas)} más`, mas: 'Para toda la tropa, también la que ya está en el campo.' };
  if (k === 'serie') return { hace: `Tanque ${pc(1 - SUBE.serie.precio)} más barato`, mas: `Y sale en ${Math.round(UNI.tan.t * SUBE.serie.t)} s en vez de ${UNI.tan.t}.` };
  const f = POR[k], s = SACA[k]?.filter((x) => UNI[x] && x !== 'obr') ?? []; let mas = f.mas; if (s.length) mas = `De acá sale: ${lista(s.map((x) => baja(UNI[x].n)))}.`; if (k === 'arsenal') mas = `Hace ${lista(SACA.arsenal.map((x) => MEJORAS[x].n))}.`; return { hace: f.hace, mas };
}
/** Con qué se rinde un pueblo ajeno: de lo que se puede tener en las dos primeras etapas, lo que le pega en serio; y los que no conviene mandar. */
export const RINDEN = Object.keys(UNI).filter((k) => UNI[k].et <= 2 && pega(k, 'pueblo') > 0 && !FLOJO(k, 'pueblo')).sort((a, b) => pega(b, 'pueblo') - pega(a, 'pueblo')), FLOJOS = Object.keys(UNI).filter((k) => UNI[k].et <= 2 && pega(k, 'pueblo') > 0 && FLOJO(k, 'pueblo'));
export { COLA, ALCE, ETAPAS, MEJORAS, PUEBLO, TRUEQUE, POB, UNI, EDI, UNIDADES, TIPOS };

export const BANDO = {
  EFE: { n: 'Imperio', el: 'el Imperio', largo: 'Imperio Ecofascista', tinta: '#a4dc72', apodo: { exp: 'Ñandú', tan: 'Yaguareté', nav: 'Cóndor', art: 'Volcán', bes: 'Gliptodonte' } },
  ASC: { n: 'Comuna', el: 'la Comuna', largo: 'Comuna Socialista Automatizada', tinta: '#ff8d84', apodo: { exp: 'Centinela', tan: 'T-90 Comunal', nav: 'Vector', art: 'Plan Quinquenal', bes: 'Centinela III' } },
};

/** Los niveles de la computadora, por número. El 0 no existe. */
export const NIVELES = ['', 'Fácil', 'Normal', 'Difícil'];

/** Cuántas de cada tipo hay en un ejército de `n`: la pantalla de inicio lo anuncia y main.js lo planta. */
export const TAMANOS = [8, 16, 30, 60];                // por bando, en la pelea suelta. El tanque es caro: pocos, y cada uno pesa
export function reparto(n) {
  const at = Math.round(n * 0.23), exp = Math.round(n * 0.13), tan = Math.round(n * 0.13);
  return { fus: n - at - exp - tan, at, exp, tan };
}
