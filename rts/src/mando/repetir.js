/**
 * Guardar la partida, seguirla otro día, pasarla en un texto y volver a verla. Lo que se graba y cómo se escribe está en nucleo/repeticion.js; acá, lo que se ve.
 *
 * Se agrega desde afuera: envuelve los métodos del Hud que hacen falta y mete sus botones donde ya hay botones, así hud.js y final.js no se enteran.
 *   const repite = new Repetir(hud, { listo, campo, mapa, camara, juego, arma, prepara, planta, foco });   // ver main.js. `prepara(facs)`: lo que haga falta tener antes de armar una partida de esa gente · `campo(k)`: que el campo sea ése, cambiándolo si hace falta
 *   repite.graba(P, op, semilla)   // con la partida recién armada y la computadora puesta, antes del primer paso
 *   repite.calcula                 // está rehaciendo un tramo: ni avanzar ni dibujar
 *   repite.apura(j)                // en cada cuadro, antes de los pasos de siempre: los que hacen falta de más a ×4 y ×8
 *
 * Guarda en la memoria del navegador, con el mismo prefijo que el Hud: `partidas` (los textos de las últimas, un renglón cada una), `curso` (la que quedó por la mitad) y `curso.vista` (dónde estaba la cámara, qué grupos había, por dónde iba la guía y qué consejos ya salieron).
 * Adentro de un marco esa memoria puede no andar, y además se llena y la comparten todas las pestañas: lo que no entra dura lo que dura la página, y la lista lo dice.
 * El texto que se pega puede venir de cualquiera: de lo que trae, a la pantalla no va nada como HTML.
 */
import { Cinta, Repite, lee, MINUTO } from '../nucleo/repeticion.js';
import { TIPOS } from '../nucleo/datos.js';
import { DT } from '../nucleo/partida.js';
import { Panel, pon } from './panel.js';
import { icono, ESCUDO } from './iconos.js';
import { BANDO, NIVELES, ETAPAS, POR, EDI, PUEBLO, deQue, mmss, num, plu, letras } from './fichas.js';
import { dominio, DOMINIO, suHuerta, deNadie, ociosos } from './razones.js';
import { dicePueblo, suyo } from './ley.js';
import { SEGUIBLE } from './final.js';
import { TONO } from '../vista/fx/bandos.js';
import { titulo, paraPasar, termino, final, hito, noSeLee, conoce, cual, elBando, delBando, dura, aHora, VIEJA, OTRA } from './relato.js';
import { LUGAR, lugarDe, lugarDeCab } from './mapas.js';

/** De qué versión de las reglas son las partidas que salen de acá: la pone tools/build.mjs. */
export const MARCA = typeof __MARCA__ === 'undefined' ? '' : __MARCA__;
const ULTIMAS = 8, CADA = 20, VELOCES = [1, 2, 4, 8], TANDA = 28, CUADRO = 13;   // cuántas se guardan · cada cuántos segundos se guarda sola · tandas de rehacer, en milisegundos: que la página conteste · lo que puede gastar un cuadro a ×8
const MIRANDO = 'Es una repetición: se mira, no se manda', ANTES = 100;           // al ir a una marca se cae cinco segundos antes, para ver cómo se llega
const CLAVE = [['etapa', 'etapa'], ['pueblo', 'pueblo'], ['centro', `${EDI.centro.n} caído`], ['pelea', 'pelea grande']], QUEDA = 3500;   // qué marca es cuál · cuánto sigue a la vista el nombre de la que se tocó, en milisegundos
const ANDAN = new Set(['todas', 'aviso', 'ejercito', 'escape', 'pausa', 'lento', 'rapido', 'teclas', 'obrero', 'centro', 'varios']);
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, suelta = () => new Promise((ok) => setTimeout(ok));
/** La memoria del navegador. `set` dice si quedó; lo que no entró se tiene en `sueltas`, y sólo eso: lo demás se lee siempre de allá, que otra pestaña lo puede haber cambiado. `anda`: si se la puede usar. */
const PRE = 'mag2100.rts.', sueltas = new Map(), guarda = {
  anda: true, get(k) { if (sueltas.has(k)) return sueltas.get(k); try { return localStorage.getItem(PRE + k) ?? ''; } catch { this.anda = false; return ''; } },
  set(k, v) { try { if (v) localStorage.setItem(PRE + k, v); else localStorage.removeItem(PRE + k); sueltas.delete(k); return true; } catch { sueltas.set(k, v); return false; } },
};
const N = Number.isFinite, ids = (g) => Array.isArray(g) && g.every((i) => Number.isInteger(i) && i >= 0);
/** Lo guardado de la vista, revisado parte por parte: sin la cámara no sirve (null: se mira la base) y lo demás que no tenga la forma que tiene que tener se deja afuera. Otra versión, otra pestaña o la memoria a medio escribir no pueden impedir seguir la partida. */
export function vistaDe(texto) {
  let v; try { v = JSON.parse(texto || 'null'); } catch { return null; } if (!v || ![v.x, v.z, v.dist, v.giro].every(N) || v.dist <= 0) return null;
  const d = (Array.isArray(v.dichos) ? v.dichos : []).filter((d) => Array.isArray(d) && typeof d[0] === 'string' && N(d[1]?.t) && N(d[1]?.n)); return { x: v.x, z: v.z, dist: v.dist, giro: v.giro, grupos: Array.isArray(v.grupos) ? v.grupos.slice(0, 10).map((g) => (ids(g) ? g : [])) : [], guia: Array.isArray(v.guia?.hechos) ? { hechos: v.guia.hechos.filter((k) => typeof k === 'string') } : null, dichos: d };
}
const cuando = (min) => { const d = new Date(min * 60000), h = new Date(), dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), hace = Math.round((dia(h) - dia(d)) / 864e5), hora = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return `${hace === 0 ? 'hoy' : hace === 1 ? 'ayer' : `${d.getDate()}/${d.getMonth() + 1}${d.getFullYear() === h.getFullYear() ? '' : '/' + d.getFullYear()}`} ${hora}`; };
let conPropio = false;                                 // la página se abrió con el modo escondido
/** ¿Se puede mirar y seguir acá? Las de las reglas de cada facción, sólo con ese modo abierto desde la dirección: un texto de cualquiera no lo puede abrir. En qué campo fue no importa: al abrirla se pone el suyo (`_abreEntera`), y recién ahí, con `mapa`, se mira que sea ése. */
const sirve = (d, mapa) => d.cab.marca === MARCA && (!d.cab.propio || conPropio) && !!lugarDeCab(d.cab) && (!mapa || (lugarDe(mapa).k === lugarDeCab(d.cab) && d.cab.mapa === mapa.semilla)), misma = (a, b) => a.cab.semilla === b.cab.semilla && a.cab.cuando === b.cab.cuando;   // dos textos son la misma partida si nacieron en el mismo minuto con la misma semilla
/** En qué campo fue, para la lista: «El Estrecho · ». De una que acá no se conoce, nada. */
const donde = (d) => { const k = lugarDeCab(d.cab); return k ? `${LUGAR[k].n} · ` : ''; };
/** Por qué no se puede: la de otras reglas que son de este mismo juego no es vieja, y tampoco hay que contar acá qué es. */
const porque = (d) => (d.cab.marca !== MARCA ? VIEJA : d.cab.propio && !conPropio ? OTRA : VIEJA);
/** Lee un texto para mostrarlo. Con las reglas de acá, lo que diga de gente o de niveles que no hay no salió de este juego. */
const lea = (t, sola) => { const d = lee(t, sola); if (d.cab.marca === MARCA && !conoce(d)) throw Object.assign(new Error('raro'), { que: 'raro' }); return d; };
/** Pisa un método en este objeto y en ninguno más. `f` recibe el de antes, ya atado, y lo que le pasaron. */
const envuelve = (o, k, f) => { const v = o[k].bind(o); o[k] = (...a) => f(v, ...a); };

/** El panel de abajo mientras se mira: los datos de cualquiera de los dos, sin un solo botón para mandar. */
class Vidrio extends Panel {
  get b() { const s = this.hud.sel, i = s.edificio >= 0 ? s.edificio : s.mira; return i >= 0 && this.P.bando[i] < 2 ? this.P.bando[i] : 0; }
  _que() { const [que, id] = super._que(), P = this.P; return que !== 'ajeno' ? [que, id] : [P.obra[id] < 1 ? 'obra' : 'edificio', id]; }
  get mira() { return true; }                                                    // nada de «te falta»: acá nadie es «vos»
  _botones() { return ''; }
  _pinta_cartas() {}
  _pone_obra(id) { super._pone_obra(id); const e = this.e.querySelector('.nota'); if (e.textContent.startsWith('Está parado')) e.textContent = 'Está parado: no hay nadie levantándolo.'; }
  _pone_pueblo(id) {
    const P = this.P, b = P.bando[id], t = P.toma[id] ?? 0, h = this.hud, v = this.e.querySelector('.toma'), e = this.e.querySelector('.hacia'), dice = b < 2 ? `Es ${delBando(h.repite.d, b)}` : t > 0 ? `De nadie. Lo está tomando ${BANDO[h.fac[P.tomaDe[id]]].el}` : 'De nadie';
    const de = b < 2 ? b : h.repite.ojo; this._da_pueblo(id, de, de === h.repite.ojo || ![0, 1].some((q) => suyo(P, q).caja));   // el dibujo es el del que se le miran los números: si las cajas son distintas, el del otro no va
    this._vida(id); if (e.textContent !== dice) e.textContent = dice; v.hidden = b !== 2; v.firstChild.style.width = (t * 100).toFixed(0) + '%';
  }
  /** Sin nada elegido hay lugar para decir qué son las marcas de la línea: las que haya en esta partida, dibujadas como están ahí abajo. */
  _arma_nada() {
    const { d } = this.hud.repite, hay = CLAVE.filter(([q]) => d.hitos.some((h) => h.q === q)), de = (b) => { const e = el(`<b data-b="${b}"></b>`); e.textContent = `${b ? 'Abajo' : 'Arriba'}, ${elBando(d, b)}`; return e; };
    this.e.innerHTML = '<p class="pista">Tocá lo que quieras, de cualquiera de los dos, para ver cómo está.</p>'; if (!hay.length) return; const c = el(`<p class="clave marcas">${hay.map(([q, n]) => `<span><s class="m-${q}"></s>${n}</span>`).join('')}</p>`); if (hay.some(([q]) => q !== 'pelea')) c.append(de(0), de(1)); this.e.append(c);
  }
}

export class Repetir {
  constructor(hud, main) {
    conPropio = !!main.propio; hud.repite = this; Object.assign(this, { hud, main, cinta: null, V: null, d: null, calcula: false, ojo: 0, turno: 0 }); this.panel = hud.panel; this._arma(); this._envuelve();
    setInterval(() => { if (hud.factor > 0) this.guardaCurso(); }, CADA * 1000); for (const [o, n] of [[document, 'visibilitychange'], [window, 'pagehide'], [window, 'beforeunload']]) o.addEventListener(n, () => { if (n !== 'visibilitychange' || document.hidden) this.guardaCurso(); });
  }

  /* ---------------------------------------------------------------- grabar y guardar */
  /** `V`: el `Repite` que rehizo la que se retoma. La que haya quedado por la mitad de antes pasa a la lista. */
  graba(P, op, semilla, V = null) {
    const previo = V?.d ?? null; this.sale(); if (!previo) this._archiva(); const cab = previo ? null : { semilla, nivel: op.nivel, modo: P.modo, mapa: P.mapa.semilla, marca: MARCA, cuando: Math.floor(Date.now() / 60000), ...(P.conLey ? { propio: 1 } : {}), ...(P.mapa.clave ? { cual: P.mapa.clave } : {}), ...(P.modo === 'base' ? {} : { ejercito: { ...op.ejercito }, tamano: op.tamano }) };
    this.cinta = new Cinta(P, cab, previo, V?.testigo, V?.bravos); this.cinta.alTerminar = () => { this.guardaCurso(); this._archiva(); };
  }
  /** Lo jugado hasta ahora, a la memoria. Barato: la cinta ya lo tiene casi todo escrito. */
  guardaCurso() {
    const c = this.cinta, P = c?.P; if (!c || c.guardada || P.n * DT < SEGUIBLE || !this._ponCurso(c.texto(), c)) return; if (c.ult) c.guardada = true;   // los primeros segundos no son una partida
    const m = this.main.camara(), s = this.hud.P === P ? this.hud.sel : null; if (m && s) guarda.set('curso.vista', JSON.stringify({ x: Math.round(m.foco.x), z: Math.round(m.foco.z), dist: Math.round(m.dist), giro: m.giro, grupos: s.grupos.map((g, n) => s.grupo(n)), guia: this.hud.guia ? { hechos: [...this.hud.guia.hechos] } : null, dichos: this.hud.consejos ? [...this.hud.consejos.dichos] : [] }));
  }
  /** El lugar de la que se está jugando es uno solo y las pestañas son varias: si hay otra partida que no puso ésta, pasa a la lista antes de pisarla. Y si no entra, se van yendo las más viejas de la lista, que valen menos que la que está en juego; si ni sin ellas entra, vuelven a su lugar: perderlas no habría servido.
   *  La misma partida también puede estar abierta en dos: la que quedó atrás no pisa a la que siguió. Devuelve false si por eso no la guardó. */
  _ponCurso(t, c) {
    const hay = guarda.get('curso'), otra = hay && hay !== this.puse ? this._abre(hay) : null; if (otra && !misma(otra, c)) this._pone(hay); if ([otra, ...this.guardadas().map((o) => o.d)].some((d) => d && misma(d, c) && (d.n > c.P.n || (d.fin && !c.ult)))) return false; this.puse = t;
    const lista = guarda.get('partidas'); while (!guarda.set('curso', t)) { const L = guarda.get('partidas').split('\n').filter(Boolean); if (!guarda.anda || sueltas.has('partidas')) return true; if (!L.length) { guarda.set('partidas', lista); return true; } L.pop(); guarda.set('partidas', L.join('\n')); } return true;
  }
  /** La que estaba por la mitad pasa a la lista de las últimas. Si no hay lugar para las dos, primero se suelta la otra copia, que es la misma; y si ni así, queda donde estaba. */
  _archiva() { const t = guarda.get('curso'); if (!t) return; const entra = this._pone(t); guarda.set('curso', ''); guarda.set('curso.vista', ''); if (!entra && !this._pone(t)) guarda.set('curso', t); }
  /** Adelante de todas, en lugar de la que ya estuviera de la misma partida. Si no entran, se van las más viejas. Devuelve si quedó guardada. */
  _pone(t) { const d = this._abre(t); if (!d) return true; const L = [t, ...this.guardadas().filter((o) => !misma(o.d, d)).map((o) => o.t)].slice(0, ULTIMAS); for (let n = L.length; n; n--) if (guarda.set('partidas', L.slice(0, n).join('\n'))) return true; sueltas.set('partidas', L.join('\n')); return false; }
  _abre(t, sola = true) { try { return lea(t, sola); } catch { return null; } }
  /** [{ t, d }], de la más nueva a la más vieja. Lo que no se pueda leer se saltea. */
  guardadas() { return guarda.get('partidas').split('\n').filter(Boolean).map((t) => ({ t, d: this._abre(t) })).filter((o) => o.d); }
  enCurso() { const t = guarda.get('curso'), d = t && this._abre(t); return d && !d.fin ? { t, d } : null; }

  /* ---------------------------------------------------------------- seguir y mirar */
  /** Rehace hasta el final sin dibujar, por tandas. Devuelve false si en el medio se pidió otra cosa. */
  async _rehace(V, dice) {
    const este = this.turno, n = V.d.n; this.calcula = true;                    // el campo de atrás del cartel no se dibuja: en un teléfono se llevaba más tiempo que rehacer
    try { while (!V.avanza(n, this._tanda())) { this.hud.carga(V.n / n, `${dice}: minuto ${Math.floor(V.n / MINUTO)} de ${Math.floor(n / MINUTO)}`); await suelta(); if (este !== this.turno) return false; } return true; } finally { if (este === this.turno) this.calcula = false; }
  }
  _tanda() { const t = performance.now(); return () => performance.now() - t < TANDA; }
  /** Lo que comparten seguir y mirar: que la partida se pueda leer acá y que esté cargado el campo, que es el de ella: si se estaba en otro, cambia solo. */
  async _abreEntera(t) {
    const h = this.hud; let d; try { d = lea(t); } catch (e) { this._dice('No se puede abrir', noSeLee(e)); return null; } if (!sirve(d)) { this._vieja(t, d); return null; }
    this.sale(); const este = this.turno; h.carga(0, 'Preparando el campo'); try { await this.main.listo(); if (este === this.turno) await this.main.campo(lugarDeCab(d.cab)); } catch { return null; } if (este !== this.turno) return null; if (!sirve(d, this.main.mapa())) { this._vieja(t, d); return null; }
    try { await this.main.prepara(d.cab.bandos.map((b) => b.fac)); } catch (e) { console.info('no se pudo preparar', e); if (este === this.turno) { this.main.inicio(); h.inicio(); this._dice('No se puede abrir', 'No bajó lo que hace falta para dibujarla. Revisá la conexión y probá otra vez.'); } return null; } return este === this.turno ? d : null;
  }
  /** El texto lo puede haber armado cualquiera: si con lo que dice no se puede armar un campo, se vuelve al inicio y se avisa, en vez de quedar en «Preparando el campo». */
  async _intenta(f) { try { await f(); } catch (e) { console.error(e); this.main.inicio(); this.hud.inicio(); this._dice('No se puede abrir', noSeLee({ que: 'raro' })); } }
  sigue(t) { return this._intenta(() => this._sigue(t)); }
  mira(t) { return this._intenta(() => this._mira(t)); }
  async _sigue(t) {
    const d = await this._abreEntera(t), h = this.hud, m = this.main; if (!d) return; const V = new Repite(d, { mapa: m.mapa(), planta: m.planta }); if (!(await this._rehace(V, 'Volviendo a donde quedó'))) return;
    if (V.desvio) return this._dice('No se puede seguir', 'Al rehacerla no dio lo mismo que aquella vez, y seguirla así sería otra partida. Queda en la lista, para verla hasta donde coincide o para copiarla.');
    const P = V.suelta(), c = d.cab, facs = c.bandos.map((b) => b.fac), op = { juego: c.modo, modo: 'partida', nivel: c.nivel, bando: facs[0], rival: facs[1], tamano: c.tamano, ejercito: c.ejercito, calidad: h.op.calidad, ...(c.propio ? { propio: 1 } : {}) }; const v = guarda.get('curso') === t ? vistaDe(guarda.get('curso.vista')) : null;   // sin eso se mira la base
    if (guarda.get('curso') !== t) { this._archiva(); guarda.set('curso', t); } guarda.set('partidas', this.guardadas().filter((o) => o.t !== t).map((o) => o.t).join('\n'));
    Object.assign(h.op, { juego: c.modo, bando: facs[0] }, 'rival' in h.op ? { rival: facs[1] } : {}, c.tamano ? { tamano: c.tamano } : {}, conPropio ? { propio: c.propio ? 1 : 0 } : {}); h.ultima = 'partida'; h.jugado = c.nivel; this.puse = t; this.graba(P, op, c.semilla, V); m.arma(P, v ?? m.foco(P), op); h.empezo = V.empezo;
    if (h.guia) { if (v?.guia) { h.guia.hechos = new Set(v.guia.hechos); } else { h.guia.cierra(); h.guia = null; } } if (h.consejos && v?.dichos) h.consejos.dichos = new Map(v.dichos);   // la guía sigue por donde iba, y si la había cerrado no vuelve; un consejo que ya salió tampoco
    v?.grupos?.forEach((g, n) => { h.sel.grupos[n] = new Set(g.filter((i) => h.sel.viva(i))); }); h.sel.version++; h.pausa(true);
  }
  async _mira(t) {
    const d = await this._abreEntera(t), h = this.hud, m = this.main; if (!d) return; this.cinta = null; const chico = matchMedia('(pointer: coarse)').matches;
    this.V = new Repite(d, { mapa: m.mapa(), planta: m.planta, mojones: chico ? 8 : 16, dice: MIRANDO }); this.V.alMandar = (o) => this._marca(o); this.d = d; this.texto = t; this.tope = this.dura = d.n; this.ojo = 0; this.antes = h.ultima; this.vel = 1; h.ultima = 'repite'; h.panel = new Vidrio(h);
    if (this.V.desvio) return this._seSepara(); this._linea(); this._escena(m.foco(this.V.P), false);
  }
  /** Arma la vista de cero sobre la partida que se está mirando: después de un salto lo de antes ya no sirve. */
  _escena(foco, quieta, avisada = false) {
    const h = this.hud, c = this.d.cab, V = this.V, v = h.raiz.dataset.ventana; this.main.arma(V.P, foco, { juego: c.modo, modo: 'repite', nivel: c.nivel }); const j = this.main.juego(), e = j.entrada; j.seleccion.bando = 0;   // lo del que jugó se elige como siempre, con caja y todo; lo del otro, de a uno
    envuelve(e, 'accion', (va, q, cola) => (q === 'escape' && !e.modo && !j.seleccion.n && j.seleccion.mira < 0 ? h.menu() : (q === 'centro' || q === 'obrero') && (this.ojo || (q === 'obrero' && !j.seleccion.libres().length)) ? this._busca(q) : ANDAN.has(q) ? va(q, cola) : e._no(MIRANDO))); e.construye = () => e._no(MIRANDO); if (e.propio) Object.assign(e.propio, { L: [], clics: [], mira: () => false });   // ni un verbo: mirando, la W vuelve a ser la del grupo
    h.vel = this.vel; h.pausada = quieta; h.empezo = V.empezo; h._velocidad(); h._panel(true); if (h.base) this.mirade(this.ojo); this.avisada = avisada; this._barra(true);
    if (['menu', 'teclas', 'copiar'].includes(v)) { h.enMenu = true; h._ventana(v); }   // lo que abrió mientras se rehacía, queda abierto
  }
  /** El botón de los obreros libres y el de la etapa, cuando los números son del otro. */
  _busca(q) { const P = this.V.P, L = []; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === this.ojo && (q === 'centro' ? TIPOS[P.tipo[i]] === 'centro' : TIPOS[P.tipo[i]] === 'obr' && !P.oficio[i] && !P.ord[i])) L.push(i); if (!L.length) return void (q === 'obrero' && this.hud.aviso('libres', `${BANDO[this.hud.fac[this.ojo]].n}: todos sus obreros están trabajando`)); const s = this.hud.sel, i = L[(L.indexOf(s.mira) + 1) % L.length]; s.pon([i]); this.hud.camara.va(P.x[i], P.z[i]); }
  /** Deja de mirar: el Hud vuelve a ser el de siempre. */
  sale() { this.turno++; this.calcula = false; if (!this.V) return; this.V = null; this.d = null; this.hud.panel = this.panel; this.panel.hecho = null; this.hud.ultima = this.antes; delete this.hud.raiz.dataset.juego; this.barra.hidden = this.ojos.hidden = this.espera.hidden = true; }

  /** Ir a un momento, para adelante o para atrás. Mientras se rehace no se dibuja: queda la última imagen, con un aviso que dice por dónde va. Si se pide otro antes de llegar, va a ése. */
  async salta(n) {
    this.pide = Math.max(0, Math.min(this.tope, Math.round(n))); if (this.calcula) return; const h = this.hud, V = this.V, cam = this.main.camara(), foco = { x: cam.foco.x, z: cam.foco.z, dist: cam.dist, giro: cam.giro }, quieta = h.pausada && !h.termino && !V.termino, este = this.turno; if (this.pide === V.n && !h.termino) return;
    this.calcula = true; this.corta = false; if (h.raiz.dataset.ventana) h._ventana(null); let va = -1, desde = 0, visto = 0;
    for (;;) {
      if (va !== this.pide) { va = this.pide; V.acerca(va); desde = V.n; } if (V.avanza(va, this._tanda()) || this.corta || (V.desvio && V.n >= V.desvio.n)) break;
      if (performance.now() - visto > 90) { visto = performance.now(); this.espera.hidden = false; this.espera.querySelector('b').textContent = `Yendo a ${aHora(va)}`; this.espera.querySelector('i').style.width = ((V.n - desde) / Math.max(1, va - desde)) * 100 + '%'; this._pinta(V.n, va); }   // sin placa, volver a mostrar la página cuesta tanto como rehacer
      await suelta(); if (este !== this.turno) return;
    }
    if (V.desvio) return this._seSepara(foco); this.espera.hidden = true; this.calcula = false; this._escena(foco, quieta);
  }
  /** A partir de un minuto no dio lo mismo que aquella vez: lo que sigue no pasó, así que no se muestra. Vale hasta la última huella que coincidió, y ahí se queda. */
  async _seSepara(foco) {
    const V = this.V, nada = V.desvio.n === 0, este = this.turno, c = this.main.camara(), f = foco ?? { x: c.foco.x, z: c.foco.z, dist: c.dist, giro: c.giro }; if (nada) { const t = this.texto; this.main.inicio(); this.hud.inicio(); return this._dice('No se puede ver', 'Acá no arranca igual que aquella vez, así que no se vería lo que pasó. Se puede copiar igual.', t); }
    this.calcula = true; this.tope = V.recorta(); V.acerca(this.tope); while (!V.avanza(this.tope, this._tanda())) { await suelta(); if (este !== this.turno) return; }
    this.espera.hidden = true; this.calcula = false; this._linea(); this._escena(f, true, true); this.hud.aviso('separa', `Se puede ver hasta ${aHora(this.tope)}: de ahí en más no sale igual que aquella vez`, null, null, null, 'ambar');
  }

  /* ---------------------------------------------------------------- en cada cuadro */
  apura(j) { if (!this.V || this.vel <= 2) return 0; let n = 0; const t = performance.now(); for (; j.acu >= 5 * DT && n < 40 && performance.now() - t < CUADRO; n++) { j.P.paso(); j.acu -= DT; } return n; }
  /** La barra. Los números van a diez por segundo; `ya`: ahora mismo. */
  _barra(ya) {
    const V = this.V, h = this.hud, t = performance.now(); if (V.desvio && !this.calcula) return void this._seSepara(); if (!ya && t - (this.tBarra ?? 0) < 100) return; this.tBarra = t; this.barra.hidden = false; this.ojos.hidden = !h.base; this._pinta(Math.min(V.n, this.tope));
    const p = this.$('[data-rep=pausa]'), quieta = h.pausada || V.termino, k = quieta ? 'sigue' : 'pausa'; if (p.dataset.dice !== k) { p.dataset.dice = k; p.innerHTML = icono(k); p.setAttribute('aria-label', quieta ? 'Seguir' : 'Pausa'); } for (const b of this.barra.querySelectorAll('[data-vel]')) b.setAttribute('aria-pressed', String(+b.dataset.vel === this.vel));
    if (V.n >= this.tope && !V.P.fin && !this.avisada) { this.avisada = true; h.pausada = true; h._velocidad(); h.aviso('hasta', this.tope < this.dura ? `Hasta acá se puede ver: ${aHora(this.tope)}` : 'Hasta acá se jugó', null, null, null, 'ambar'); }
  }
  _pinta(n, va = -1) { const T = this.dura || 1, f = (x) => (Math.min(1, x / T) * 100).toFixed(2) + '%', L = this.barra.querySelector('.via'); L.style.setProperty('--va', f(n)); L.style.setProperty('--pide', va < 0 ? f(n) : f(va)); this.barra.querySelector('.reloj').innerHTML = `<b>${aHora(n)}</b> / ${aHora(T)}`; L.setAttribute('aria-valuenow', Math.round(n * DT)); L.setAttribute('aria-valuetext', `${aHora(n)} de ${aHora(T)}`); }
  /** Lo que mandó la persona, marcado en el campo como lo vio al mandarlo. */
  _marca(o) { const j = this.main.juego(), P = this.V?.P; if (this.calcula || !j || j.P !== P || this.vel > 4) return; const b = o.blanco ?? -1, c = P.campos?.[o.campo], x = o.x ?? c?.x ?? P.x[b], z = o.z ?? c?.z ?? P.z[b]; if (Number.isFinite(x)) j.marcas.orden(o.q, x, z, b); if (o.q === 'propio' && this.hud.propio) this.hud.propio.dice(o, x, z); }
  /** Lo importante, mientras pasa. */
  _avisa(e) {
    const h = this.hud, P = this.V.P, El = (b) => { const s = BANDO[h.fac[b]].el; return s[0].toUpperCase() + s.slice(1); }, t = (b) => (b ? 'mal' : 'bien'), c = e.q === 'etapa' ? P.edis[e.bando].find((i) => TIPOS[P.tipo[i]] === 'centro') : -1;
    if (e.q === 'etapa') h.aviso('etapaajena', `${El(e.bando)} pasó a ${ETAPAS[e.et].n}`, null, null, () => c >= 0 && h.camara.va(P.x[c], P.z[c]), t(e.bando)); else if (e.q === 'pueblo' && e.bando > 1) h.aviso('pueblo', deNadie(P.mapa.pueblos[P.pueblos.indexOf(e.id)]?.n ?? 'Un pueblo'), e.x, e.z, null, 'ambar'); else if (e.q === 'pueblo') h.aviso('pueblo', `${El(e.bando)} tomó ${P.mapa.pueblos[P.pueblos.indexOf(e.id)]?.n ?? 'un pueblo'}`, e.x, e.z, null, t(e.bando));
    else if (e.q === 'sale' && e.tipo === 'bes') { const x = P.x[e.id], z = P.z[e.id]; h.radar?.destello(x, z, TONO.naranja, 6); h.aviso('bestia', `${El(e.bando)} sacó una ${POR.bes.n}`, x, z, null, t(e.bando)); }
    else if (e.q === 'siembra') { const H = suHuerta(P, e.bando); if (P.eco[e.bando].siembras === 1) h.aviso('siembra', `${El(e.bando)} ${H.otra[3]} de nuevo ${H.una}`, e.x, e.z, null, t(e.bando)); }   // la primera de cada uno; después pasa a cada rato
    else if (e.q === 'aviso' && e.clase === 'resembrar') { const H = suHuerta(P, e.bando), de = delBando(this.d, e.bando), $ = deQue(P.conLey ? P.bandos[e.bando].fac : undefined, 'h'); h.aviso('resembrar', H.f ? `Se secó una ${H.n} ${de}: no hay ${$} para ${H.otra[0]}la` : `Un ${H.n} ${de} quedó ${H.otra[4]}: no hay ${$} para ${H.otra[0]}lo`, e.x, e.z, null, t(1 - e.bando)); }
    else if (e.q === 'aviso' && e.clase === 'pueblosabren') { if (e.bando) return; for (const i of P.pueblos) if (P.bando[i] === 2) h.radar?.destello(P.x[i], P.z[i], TONO.claro, 6); h.aviso('pueblosabren', 'Se abrieron los pueblos: ya se pueden tomar'); }   // viene una vez por bando
    else if (e.q === 'aviso' && e.clase === 'propio') h.propio?.relata(e);
    else if (e.q === 'muere' && !e.propio && !e.seVa && e.bando < 2) { const f = h._de(typeof e.tipo === 'number' ? e.tipo : TIPOS.indexOf(e.tipo), e.bando); if (f?.edif) h.aviso('cayo', `Cayó ${f.f ? 'una' : 'un'} ${f.n} ${delBando(this.d, e.bando)}`, e.x, e.z, null, t(1 - e.bando)); }
  }

  /* ---------------------------------------------------------------- lo que se le cambia al Hud */
  _envuelve() {
    const h = this.hud, con = (f) => (va, ...a) => { if (!this.V) return va(...a); const { yo } = h, s = h.sel, b = s.bando; h.yo = this.ojo; s.bando = this.ojo; try { return f(va, ...a); } finally { h.yo = yo; s.bando = b; } };   // los números de arriba, con los ojos de otro
    envuelve(h, 'inicio', (va) => { this.sale(); if (this.cinta) { this.cinta.para(); this.guardaCurso(); this.cinta = null; } va(); this._ofrece(); }); envuelve(h, 'menu', (va) => { va(); this._menu(); });
    envuelve(h, '_deja', (va) => { if (this.V) { h.enMenu = false; h.cb.alInicio?.(); return h.inicio(); } this.cinta?.para(); this.guardaCurso(); va(); });
    envuelve(h, '_final', (va, dejo) => { this._alTerminar(() => (this.V ? this._termino(va) : va(dejo))); this._botones(); }); envuelve(h, 'apoya', (va, uno, ...a) => (this.V ? this._apoya(va, uno, a) : va(uno, ...a)));
    envuelve(h, 'velocidad', (va, d) => { if (!this.V) return va(d); const v = VELOCES[VELOCES.indexOf(this.vel) + d]; if (v) this.corre(v); });
    envuelve(h, 'evento', (va, e) => { va(e); if (this.V && h.P) this._avisa(e); }); envuelve(h, 'actualiza', (va, dt) => { va(dt); if (this.V && h.P) this._barra(); });
    envuelve(h, '_cuentas', con((va) => va())); envuelve(h, '_pueblos', (va, n) => { va(n); if (this.V) this._cinco(); }); envuelve(h, '_explica', con((va, q) => this._explica(q) ?? va(q)));
    h.raiz.addEventListener('click', (e) => { const b = e.target.closest('[data-rep],[data-vel],[data-ojo]'); if (!b) return; h.sonido?.ui?.('boton'); if (b.dataset.vel) return this.corre(+b.dataset.vel); if (b.dataset.ojo) return this.mirade(+b.dataset.ojo); this._hace(b.dataset.rep, b); });
    window.addEventListener('keydown', (e) => { const v = h.raiz.dataset.ventana; if (e.key === 'Escape' && ['guardadas', 'pegar', 'copiar', 'dice'].includes(v)) { e.preventDefault(); e.stopImmediatePropagation(); this._vuelve(); } }, true);
  }
  _explica(q) {
    const [que, v] = q.split(':'), P = this.hud.P, eco = P?.eco?.[this.ojo]; if (!eco) return undefined; const quien = BANDO[this.hud.fac[this.ojo]].n;
    if (que === 'libres') { const n = this.hud.sel.libres().length, nb = this.hud.sel.botesLibres().length; return `<p>${quien}: ${n ? ociosos(n - nb, nb) : 'todos sus obreros están trabajando'}.</p>`; } if (que === 'etapa') return `<h3>${ETAPAS[eco.et].n}</h3><p>Es la etapa ${delBando(this.d, this.ojo)}. ${BANDO[this.hud.fac[1 - this.ojo]].n}: ${ETAPAS[P.eco[1 - this.ojo].et].n}.</p>`;
    if (que === 'pueblo') { const m = P.mapa.pueblos[+v], de = P.bando[P.pueblos[+v]]; return `<h3>${m.n}</h3><p>${de === 2 ? 'De nadie' : `Es ${delBando(this.d, de)}`}. ${dicePueblo(P, de < 2 ? de : this.ojo, m.da, P.pueblos[+v])}.</p>`; } if (que === 'cola') return ''; return undefined;
  }
  /** Lo que dice al apoyarse: sin «tuyo» ni qué hacer con el clic derecho, que acá no se manda. */
  _apoya(va, uno, a) {
    const h = this.hud, P = h.P, s = h.sel;
    s.obreros = () => []; h._deQuien = (i) => (P.bando[i] < 2 ? `Es ${delBando(this.d, P.bando[i])}.` : 'De nadie.'); try { va(uno, ...a); } finally { delete s.obreros; delete h._deQuien; }
  }
  /** El cartel del final cuenta lo que había cuando terminó, y no lo que siguió ardiendo atrás: así dice lo mismo jugándola que mirándola, a la velocidad que sea y con los saltos que sean. */
  _alTerminar(va) {
    const h = this.hud, P = h.P, c = (this.V ?? this.cinta)?.cuentas, { eco } = P; if (!c) return va(); h._cuenta = () => c.hay; h.matadores = c.bravos; h.hitos = (this.V ? this.V.d.hitos : this.cinta.testigo.L).filter((x) => x.n <= P.n); if (P.fin) h.tFin = c.t; if (eco) P.eco = c.eco; try { va(); } finally { delete h._cuenta; delete h.hitos; if (eco) P.eco = eco; }
  }
  /** La cuenta de tener todos los pueblos, que en la partida le habla al que juega. */
  _cinco() { const h = this.hud, d = h.termino ? null : dominio(h.P), m = h.$('.dominio'); if (!d) return; const { el } = BANDO[h.fac[d.de]], El = el[0].toUpperCase() + el.slice(1); m.classList.toggle('mal', d.de !== 0); pon(m.querySelector('span'), 't', d.antes ? `${El} tiene los ${letras(d.son)} pueblos. Desde los ${mmss(DOMINIO.desde)}, si los aguanta ${mmss(DOMINIO.aguante)} seguidos, gana` : `${El} tiene los ${letras(d.son)} pueblos: gana en ${mmss(d.falta)}`); }
  corre(v) { this.vel = v; const h = this.hud; h.vel = v; if (h.pausada && !this.V.termino) h.pausada = false; h._velocidad(); this._barra(true); }
  /** De quién son los números de arriba. */
  mirade(b) { const h = this.hud; this.ojo = b; for (const e of this.ojos.querySelectorAll('[data-ojo]')) e.setAttribute('aria-checked', String(+e.dataset.ojo === b)); h.$('.etapa .esc').innerHTML = ESCUDO[h.fac[b]] ?? ''; h._cuentas(); }

  /* ---------------------------------------------------------------- pantallas */
  $(s) { return this.hud.raiz.querySelector(s); }
  _arma() {
    const r = this.hud.raiz, vel = VELOCES.map((v) => `<button type="button" data-vel="${v}">×${v}</button>`).join('');
    this.barra = el(`<div class="cinta" hidden><b class="es">Repetición</b><button type="button" class="ib" data-rep="pausa"></button><button type="button" class="ib un" data-rep="atras" data-globo="t:Un minuto para atrás" aria-label="Un minuto para atrás">−1<small>min</small></button><button type="button" class="ib un" data-rep="adelante" data-globo="t:Un minuto para adelante" aria-label="Un minuto para adelante">+1<small>min</small></button><span class="reloj"></span><div class="via" role="slider" aria-label="Momento de la partida" aria-valuemin="0"><u></u><div class="marcas"></div><i></i><em hidden></em></div><div class="seg" role="group" aria-label="Velocidad">${vel}</div><button type="button" class="deja" data-rep="deja">Dejar de mirar</button></div>`);
    this.ojos = el('<div class="ojos" role="radiogroup" aria-label="De quién son los números de arriba" hidden></div>'); this.espera = el('<div class="espere" role="status" hidden><p><b></b> <span>Rehaciendo la partida</span></p><u><i></i></u><button type="button" data-rep="corta">Parar acá</button></div>'); r.append(this.barra, this.ojos, this.espera);
    const hoja = (v, clase, h) => { const e = el(`<div class="velo" data-v="${v}" hidden><div class="hoja ${clase}">${h}</div></div>`); r.append(e); return e; };
    hoja('guardadas', 'media', '<h2>Partidas guardadas</h2><ul class="partidas"></ul><p class="nota"></p><div class="fila"><button type="button" class="btn alt" data-rep="pegar">Pegar una partida</button><button type="button" class="btn alt foco" data-rep="vuelve">Volver</button></div>');
    hoja('pegar', 'media', '<h2>Pegar una partida</h2><p>El texto que te pasaron, entero. Da igual si vino con algo más alrededor.</p><textarea rows="7" class="pega" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Texto de la partida"></textarea><p class="que" role="status"></p><button type="button" class="btn" data-rep="verla" disabled>Verla</button><div class="fila"><button type="button" class="btn alt" data-rep="trae">Pegar</button><button type="button" class="btn alt" data-rep="vuelve">Volver</button></div>');
    hoja('copiar', 'media', '<h2>Copiar la partida</h2><p class="que" role="status"></p><textarea rows="9" class="copia" readonly aria-label="Texto de la partida"></textarea><button type="button" class="btn foco" data-rep="vuelve">Listo</button>'); hoja('dice', 'chica', '<h2></h2><p></p><button type="button" class="btn alt" data-rep="copiaesta" hidden>Copiar la partida</button><button type="button" class="btn foco" data-rep="vuelve">Volver</button>');
    // en lo que ya hay: el inicio, el aviso del teléfono, el menú y los dos finales
    this.$('[data-v=inicio] [data-a=partida]').after(el('<button type="button" class="seguir" data-rep="seguir" hidden></button>'), el('<div class="fila"><button type="button" class="btn alt" data-rep="guardadas">Partidas guardadas</button><button type="button" class="btn alt" data-rep="pegar">Pegar una partida</button></div>'));
    this.$('[data-v=celular] .hoja').append(el('<button type="button" class="seguir" data-rep="seguir" hidden></button>'), el('<div class="fila"><button type="button" class="btn alt" data-rep="guardadas">Partidas guardadas</button><button type="button" class="btn alt" data-rep="pegar">Pegar una partida</button></div>'));
    this.$('[data-v=menu] .hoja').append(el('<button type="button" class="btn alt" data-rep="copiar">Copiar la partida</button>')); for (const h of r.querySelectorAll('[data-v=final] .hoja')) h.append(el('<div class="fila otra-vez"><button type="button" class="btn alt" data-rep="ver">Volver a verla</button><button type="button" class="btn alt" data-rep="copiar">Copiar la partida</button></div>'));
    this.$('.pega').addEventListener('input', () => this._lee()); this._dedo();
  }
  /** Los de siempre, según qué se esté haciendo. */
  _botones() { const V = !!this.V, hay = V || !!this.cinta; for (const f of this.hud.raiz.querySelectorAll('.otra-vez')) { f.hidden = !hay; f.querySelector('[data-rep=ver]').textContent = V ? 'Verla de nuevo' : 'Volver a verla'; } for (const b of this.hud.raiz.querySelectorAll('[data-v=final] [data-rep=copiar],[data-v=menu] [data-rep=copiar]')) { b.textContent = 'Copiar la partida'; b.hidden = !hay; } }
  _menu() { this._botones(); const b = this.$('[data-v=menu] [data-a=inicio]'); if (b) { this.dejaDice ??= b.textContent; b.textContent = this.V ? 'Dejar de mirar' : this.dejaDice; } }
  /** Lo que ofrece el inicio: seguir la que quedó, y la lista si hay algo en ella. */
  _ofrece() {
    const c = this.enCurso(), vale = c && sirve(c.d), n = this._todas(c).length; for (const b of this.hud.raiz.querySelectorAll('.seguir')) { b.hidden = !vale; if (vale) { b.innerHTML = `${icono('sigue')}<span><b>Seguir la partida</b><small><i></i> · <u></u></small></span>`; b.querySelector('i').textContent = titulo(c.d); b.querySelector('u').textContent = donde(c.d) + cuando(c.d.cab.cuando); } }
    for (const b of this.hud.raiz.querySelectorAll('[data-rep=guardadas]')) b.textContent = n ? `Partidas guardadas (${n})` : 'Partidas guardadas'; this._botones();
  }
  /** La que está por la mitad y las guardadas. Con dos pestañas, la primera puede estar también en la lista, de antes: vale la más nueva. */
  _todas(c = this.enCurso()) { return [...(c ? [c] : []), ...this.guardadas().filter((o) => !c || !misma(o.d, c.d))]; }
  _lista() {
    const L = this._todas(), u = this.$('.partidas'); this.L = L; u.replaceChildren(...L.map(({ d }, k) => {
      const va = sirve(d), e = el(`<li data-fin="${!d.fin ? 'no' : d.fin.gana === 0 ? 'si' : 'mal'}"${va ? '' : ' class="vieja"'}><div><b></b><p></p></div><div class="fila">${va && !d.fin ? `<button type="button" class="btn alt" data-rep="sigueesta" data-cual="${k}">Seguir</button>` : ''}${va ? `<button type="button" class="btn alt" data-rep="veresta" data-cual="${k}">Ver</button>` : ''}<button type="button" class="btn alt" data-rep="copiaesta" data-cual="${k}">Copiar</button></div></li>`);
      e.querySelector('b').textContent = `${cual(d, 0).n} contra ${cual(d, 1).n}${d.cab.modo === 'base' ? '' : ', pelea suelta'}, ${NIVELES[d.cab.nivel] ?? ''}`; e.querySelector('p').innerHTML = `<span class="como">${termino(d)}</span> · ${donde(d)}${d.fin ? 'duró' : 'va por'} ${dura(d)} · ${cuando(d.cab.cuando)}${va ? '' : `<br>${porque(d)}: no se puede ver, pero sí copiar.`}`; return e;   // el campo sale de la lista de acá, nunca de lo que diga el texto
    })); this.$('[data-v=guardadas] .nota').textContent = `${L.length ? `Quedan las últimas ${ULTIMAS}.` : 'Todavía no hay ninguna. Las partidas se guardan solas, las termines o no.'}${guarda.anda ? (sueltas.size ? ' No hay más lugar para guardar: lo último dura hasta que cierres la página. Si querés conservarla, copiala.' : '') : ' Acá el navegador no deja guardar nada: duran hasta que cierres la página. Si querés conservar una, copiala.'}`;
  }
  _ventana(v) { const h = this.hud, ya = h.raiz.dataset.ventana; if (!['guardadas', 'pegar', 'copiar', 'dice'].includes(ya)) this.de = ya === 'carga' || (!ya && !h.P) ? 'inicio' : ya; h._ventana(v); }   // adónde se vuelve
  _vuelve() { const v = this.hud.raiz.dataset.ventana, L = this.deLista && v !== 'guardadas'; if (L) { this.deLista = false; this._lista(); return this.hud._ventana('guardadas'); } this.deLista = false; if (!this.hud.P) this._ofrece(); this.hud._ventana(this.de ?? (this.hud.P ? null : 'inicio')); }
  _dice(t, p, texto = '') { const v = this.$('[data-v=dice]'), b = v.querySelector('[data-rep=copiaesta]'); v.querySelector('h2').textContent = t; v.querySelector('p').textContent = p; b.hidden = !texto; this.sobra = texto; this._ventana('dice'); }
  _vieja(t, d) { if (porque(d) !== VIEJA) return this._dice('No se puede ver acá', `${porque(d)}, pero se puede copiar: ${titulo(d)}. ${termino(d)}.`, t); this._dice('De otra versión', `${VIEJA}. Con las reglas de ahora las mismas órdenes darían otra cosa, así que no se puede ver: ${titulo(d)}. ${termino(d)}.`, t); }

  _hace(a, b) {
    const h = this.hud, k = b.dataset.cual, t = k == null ? this.sobra : this.L[+k]?.t;
    if (a === 'guardadas') { this._ventana('guardadas'); return this._lista(); } if (a === 'pegar') { this.deLista = h.raiz.dataset.ventana === 'guardadas'; this._ventana('pegar'); const p = this.$('.pega'); p.value = ''; this._lee(); p.focus(); return; } if (a === 'vuelve') return this._vuelve();
    if (a === 'seguir') { const c = this.enCurso(); return c && this.sigue(c.t); } if (a === 'sigueesta') return this.sigue(t); if (a === 'veresta') return this.mira(t); if (a === 'copiaesta') { this.deLista = h.raiz.dataset.ventana === 'guardadas'; return this.copia(t, b); }
    if (a === 'copiar') { const x = this.V ? this.texto : this.cinta?.texto(); return x && this.copia(x, b); } if (a === 'ver') return this.V ? this.salta(0) : this.mira(this.cinta.texto()); if (a === 'verla') return this.mira(this.$('.pega').value); if (a === 'trae') return this._trae();
    if (!this.V) return; if (a === 'corta') { this.corta = true; return; } if (a === 'deja') { this.main.inicio(); return h.inicio(); } if (a === 'atras' || a === 'adelante') return this.salta((this.calcula ? this.pide : this.V.n) + (a === 'atras' ? -MINUTO : MINUTO)); if (a === 'pausa') { if (this.V.termino && !this.V.P.fin) return this.salta(0).then(() => { h.pausada = false; h._velocidad(); }); return h.pausa(); }
  }

  /* ---------- copiar y pegar */
  /** Adentro de un marco el portapapeles puede estar prohibido: entonces se muestra el texto, ya elegido. */
  async copia(texto, b) {
    const t = paraPasar(this._abre(texto) ?? this.d, texto), antes = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Copiada'; setTimeout(() => { if (b.textContent === 'Copiada') b.textContent = antes; }, 2500); return true; } catch { /* a la vieja */ }
    this._ventana('copiar'); const a = this.$('.copia'), marca = () => { a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, t.length); }; a.value = t; marca(); a.scrollTop = 0; let ok = false; try { ok = document.execCommand('copy'); } catch { /* queda elegido */ }
    this.$('[data-v=copiar] .que').textContent = ok ? 'Copiada. Si al pegarla no aparece, copiala de acá: ya está todo elegido.' : matchMedia('(pointer: coarse)').matches ? 'Ya está todo elegido: tocalo y poné Copiar.' : 'Ya está todo elegido: Ctrl + C, o ⌘ + C en una Mac.'; return ok;
  }
  async _trae() { const p = this.$('.pega'); try { const t = await navigator.clipboard.readText(), falta = this.trunca && !/M\s*A\s*G\s*\d/.test(t); p.value = falta ? `${p.value}\n${t}` : t; this._lee(); } catch { p.focus(); this.$('[data-v=pegar] .que').textContent = matchMedia('(pointer: coarse)').matches ? 'Acá el navegador no deja leerlo solo: mantené apretado el recuadro y poné Pegar.' : 'Acá el navegador no deja leerlo solo: hacé clic en el recuadro y Ctrl + V.'; } }
  /** Apenas se pega se dice qué es, o qué le falta. `trunca`: hay un pedazo, y lo que se pegue después puede ser el resto. */
  _lee() { const t = this.$('.pega').value, q = this.$('[data-v=pegar] .que'), b = this.$('[data-rep=verla]'); let d = null, dice = ''; this.trunca = false; if (t.trim()) try { d = lea(t); dice = sirve(d) ? `${titulo(d)}, en ${LUGAR[lugarDeCab(d.cab)].el}. ${final(d)}.` : `${porque(d)}: no se puede ver acá. ${titulo(d)}.`; } catch (e) { dice = noSeLee(e); this.trunca = e.que === 'cortado'; } const va = !!d && sirve(d); q.textContent = dice; q.classList.toggle('mal', !!dice && !va); b.disabled = !va; }

  /* ---------- la línea de tiempo */
  _linea() {
    const d = this.d, T = Math.max(1, this.dura), m = this.main.mapa(), L = this.barra.querySelector('.via'); if (this.tope < T) L.style.setProperty('--tope', (this.tope / T) * 100 + '%'); else L.style.removeProperty('--tope'); L.setAttribute('aria-valuemax', Math.round(T * DT));
    this.H = d.hitos.filter((h) => h.n <= T).map((h) => ({ n: h.n, dice: hito(d, h, m) })); this.barra.querySelector('.marcas').innerHTML = d.hitos.map((h) => `<s class="m-${h.q}" data-b="${h.b}" style="left:${((h.n / T) * 100).toFixed(2)}%"></s>`).join('');
    this.ojos.innerHTML = `<span>Números de</span><div class="seg">${d.cab.bandos.map((b, k) => `<button type="button" role="radio" data-ojo="${k}" aria-checked="${k === this.ojo}"></button>`).join('')}</div>`; for (const b of this.ojos.querySelectorAll('[data-ojo]')) b.textContent = cual(d, +b.dataset.ojo).n;
  }
  /** Tocar la línea va a ese momento; arrastrar muestra a dónde. Cerca de una marca, se pega a ella. */
  _dedo() {
    const L = this.barra.querySelector('.via'), g = L.querySelector('em'), donde = (e) => { const r = L.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); let n = x * this.dura, c = null; for (const h of this.H) if (Math.abs(h.n / this.dura - x) * r.width < (e.pointerType === 'mouse' ? 5 : 11) && (!c || Math.abs(h.n - n) < Math.abs(c.n - n))) c = h; return { x: c ? c.n / this.dura : x, n: c ? Math.max(0, c.n - ANTES) : n, c }; };
    const muestra = (e) => { const p = donde(e); g.hidden = false; g.textContent = p.c ? `${aHora(p.c.n)} · ${p.c.dice}` : aHora(p.n); const r = L.getBoundingClientRect(), w = g.offsetWidth; g.style.left = Math.max(-r.left + 6, Math.min(innerWidth - r.left - w - 6, p.x * r.width - w / 2)) + 'px'; return p; };
    L.addEventListener('pointermove', (e) => { if (this.V) muestra(e); }); L.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') g.hidden = true; }); L.addEventListener('pointercancel', () => { g.hidden = true; this.baja = false; });
    L.addEventListener('pointerdown', (e) => { if (!this.V || e.button) return; this.baja = true; clearTimeout(this.tGlobo); try { L.setPointerCapture(e.pointerId); } catch { /* ya no está */ } muestra(e); }); L.addEventListener('pointerup', (e) => { if (!this.baja || !this.V) return; this.baja = false; const p = muestra(e), dedo = e.pointerType !== 'mouse'; clearTimeout(this.tGlobo); this.salta(p.n).then(() => { if (dedo) this.tGlobo = setTimeout(() => { g.hidden = true; }, QUEDA); }); });
  }

  /** El final de una repetición: las mismas cuentas, sin decirle «vos» a nadie. */
  _termino(va) {
    const h = this.hud, d = this.d; h.modoJuego = 'mirar'; try { va(); } finally { h.modoJuego = 'repite'; } this._botones(); const v = this.$('[data-v=final]'), x = (s) => v.querySelector(`.hoja:not([hidden]) ${s}`); v.dataset.gana = 'no'; if (!h.base) return;
    x('h1').textContent = d.fin?.gana === 0 || d.fin?.gana === 1 ? `Ganó ${elBando(d, d.fin.gana)}` : 'Empate'; x('.lema').textContent = ''; x('.res').textContent = `${final(d)}. ${dura(d)}.`; for (const s of v.querySelectorAll('.leyenda span')) if (s.lastChild.nodeType === 3) s.lastChild.textContent = s.lastChild.textContent.replace(' (vos)', '');
  }
}
