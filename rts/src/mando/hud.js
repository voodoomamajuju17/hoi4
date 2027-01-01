/**
 * Todo lo que se ve encima del campo: inicio, barra de arriba, avisos, radar, botones, menú, prueba de rendimiento y final.
 * El panel del medio está en panel.js, la guía en guia.js, los consejos en consejos.js, los dibujos del final en final.js y las palabras de cada «no se puede» en razones.js.
 *
 * Cómo lo usa main.js:
 *   const hud = new Hud(document.getElementById('hud'), { alEmpezar(op), alInicio(), alCalidad(c), alVolumen(v), sugiere(), mapa, alMapa(k) });
 *   //   alCalidad devuelve true si algo queda para la próxima batalla · sugiere: la calidad de la primera vez, según la placa
 *   //   mapa: el campo que pidió la dirección, si pidió alguno: le gana al recordado · alMapa(k): se eligió otro en el inicio, y main.js rehace el terreno. `hud.op.mapa` es el elegido; `hud.campo(k, muda)` lo marca cuando lo cambia otro (una partida guardada), y con `muda` el renglón dice que se está armando
 *   hud.inicio();                                   // pantalla de inicio; el campo se puede ir viendo atrás
 *   // alEmpezar recibe { juego: 'base'|'arenero', modo: 'partida'|'prueba'|'mirar', tamano, bando, rival, nivel (1 a 3), calidad, ejercito: {fus, at, exp, tan} }
 *   //   juego 'base': juntar, crecer y pelear, sin ejército puesto; 'arenero': tropa contra tropa (la prueba y mirar siempre son esto)
 *   //   partida: el bando 1 lo maneja la computadora · prueba y mirar: los dos, y Seleccion va con { bando: -1 }
 *   hud.carga(0.4, 'Trayendo tanques');             // 0 a 1; hud.carga(null) la cierra
 *   hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada });   // con los ejércitos ya puestos
 *   // en cada cuadro, con dt de verdad:
 *   acumulado += dt * hud.factor;                   // 0 en pausa, 0,5, 1 o 2
 *   for (const e of P.eventos) hud.evento(e);       // antes de vaciarlos
 *   entrada.actualiza(dt); hud.actualiza(dt);       // el final lo descubre solo, por P.fin
 *   hud.desconecta();                               // antes de tirar la partida (alInicio o alEmpezar otra vez)
 * Con las reglas de cada facción (`P.conLey`) se suma `hud.propio` (propio.js): el botón grande, el contador, los malos momentos. En `cb.propio`, si la página se abrió con ese modo: recién ahí hay algo que elegir en el inicio.
 * Opcional: hud.msNucleo = ms por paso, y sale en el texto de la prueba.
 */
import { icono, recurso, ESCUDO } from './iconos.js';
import { TIPOS, T, F, UNI, OBREROS, CAJA, JUNTA, MAR, OCUPA, BARCO } from '../nucleo/datos.js';
import { muelle, recibe as descarga } from '../nucleo/agua/pesca.js';
import { pueden } from '../nucleo/ocupa.js';
import { frase } from '../vista/son/frases.js';
import { deUna, enLinea } from './unico.js';
import { teclaDe, FICHA, BANDO, NIVELES, POR, reparto, TAMANOS, RECURSO, PUEBLO, ETAPAS, EDI, TECHO, CENTROS, TRUEQUE, mmss, num, lista, letras, plu, fichaDe, cosaDe, nombre, tipoDe, quienHabla, conApodo, fuerzaDe, MEJORAS } from './fichas.js';
import { dominio, textoDominio, puebloDe, cualEs, deNadie, parados, hayCampo, masCampo, paraJuntar, sinObreros, suNo, suHuerta, cuantosObreros, refugio, enCalma, alTope, noAlcanza, flojos, dura, minutos, perdiste, abrenEn, montos, desarma, porSerie, pc, CAMPO, DOMINIO, duraMar, ociosos } from './razones.js';
import { Propio, opcion } from './propio.js';
import { comoToma, suyo, abreEn, dicePueblo, conMiedo, sacaDe, teclaEn } from './ley.js';
import { recibe, entraSolo, ventaja, lasDos } from './ventaja.js';
import { Panel, retrato, figura, pon } from './panel.js';
import { Guia } from './guia.js';
import { Consejos } from './consejos.js';
import { arma as armaFinal, atiende, porque, consejo } from './final.js';
import { Radar } from './radar.js';
import { Rendimiento, DURA as DURA_PRUEBA, TAMANO as TAMANO_PRUEBA } from './rendimiento.js';
import { conDedos, di } from './dedos.js';
import { TONO, deQuien } from '../vista/fx/bandos.js';
import { TONOS } from './iconos.js';
import { eleccion, elegidas, elige, pinta as pintaEleccion } from './eleccion.js';
import { El, de as deEl } from '../facciones/index.js';
import { LUGAR, LUGARES, DE_SIEMPRE, esLugar, lugarDe } from './mapas.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const AHORA = {}, guarda = { get(k, d) { try { return localStorage.getItem('mag2100.rts.' + k) ?? AHORA[k] ?? d; } catch { return AHORA[k] ?? d; } }, set(k, v) { AHORA[k] = String(v); try { localStorage.setItem('mag2100.rts.' + k, v); } catch { /* sin almacenamiento: dura lo que dura la página */ } } };
/** El nivel con el que se arranca: el que eligió la persona y, si nunca eligió, Fácil hasta que gane una. La clave no es la vieja (`nivel`), que se guardaba sola con el de fábrica. */
const nivelDeFabrica = () => { const n = +guarda.get('computadora', 0); return NIVELES[n] ? n : guarda.get('ganada') ? 2 : 1; };
/** El final: segundos que se mira cómo cae el último Centro antes del cartel (la grande es al segundo, lo que sigue reventando abajo termina a los cuatro y a los siete la columna de humo ya está arriba; ver vista/fx/base.js), los de cualquier otro final, y lo que tarda en hacer caso a un clic: el que estaba mandando tropa no se lo pierde por el clic que venía. */
const CAE = 7, CIERRA = 2.2, SORDO = 1.3;
const RECIEN = 600;                                   // milisegundos en que un segundo toque en el mismo lugar es para el botón que había, si el primero lo cambió
const VELOCIDAD = [0.5, 1, 2], TARDA = 6, DEMORA = 25;                      // segundos trayendo algo hasta que se ofrece volver, y hasta que se dice que no avanza

/** Los botones de la derecha: nombre, tecla y qué hacen. Cuáles se ven depende de lo elegido. */
const ORDEN = {
  avanzar: ['Avanzar', 'A', 'Va hasta donde hagas clic y le tira a lo que se cruce'], mover: ['Mover', 'M', 'Va sin frenar a pelear. Es lo mismo que el clic derecho'], parar: ['Parar', 'S', 'Frena y olvida las órdenes que tenía'], guardia: ['Guardia', 'G', 'Se queda en el lugar y tira a lo que se acerque'],
  dispersar: ['Dispersar', 'X', 'Se abre, para que una explosión no agarre a todos'], todas: ['Todos', 'Q', 'Elige toda la tropa de pelea. Los que dejaste de guardia se quedan; si lo repetís, van también'], aviso: ['Aviso', 'Espacio', 'Va al último aviso'], ejercito: ['Ejército', 'Inicio', 'Va a tu tropa: primero, a donde pelean. Otra vez, al grupo que sigue'], varios: ['Varios', '', 'Con el dedo, encerrá a los que quieras'], escape: ['Soltar', '', 'Deja lo elegido'],
  construir: ['Construir', 'B', 'Elige un obrero y muestra lo que se puede levantar'], obrero: ['Libres', 'O', 'Va al próximo obrero sin trabajo. Con Mayús, los elige a todos'], centro: [EDI.centro.n, 'C', `Elige tu ${EDI.centro.n}. Dos veces, va hasta ahí`], campana: ['Campana', 'Z', 'Manda a todos los obreros a resguardo. Otra vez, vuelven a lo suyo'],
  pescar: ['Pescar', 'E', 'Vuelven a pescar solos, cada uno a lo que le quede mejor. Para elegirles dónde, clic derecho en un campo de mar'],
  reunion: ['Reunión', 'M', 'Marca a dónde va lo que sale. Es lo mismo que el clic derecho', 'mover'], salir: ['Salir', 'S', 'Salen todos los de adentro, y quedan elegidos'], girar: ['Girar', 'G', `Elegís para dónde mira. Tarda ${OCUPA.gira} s, y mientras tanto no tira`], quitar: ['Quitar', 'S', 'Saca lo último de la cola y devuelve lo pagado'], demoler: ['Demoler', 'Supr', 'Lo tira abajo. No devuelve nada'], pausa: ['Pausa', 'P', 'Podés mirar y dar órdenes igual'],
};
const JUEGOS = {
  tropa: ['avanzar', 'mover', 'parar', 'guardia', 'dispersar', 'todas', 'aviso', 'ejercito'], obreros: ['mover', 'parar', 'obrero', 'campana', 'centro', 'todas', 'aviso', 'ejercito'],
  edificio: ['reunion', 'quitar', 'centro', 'demoler', 'campana', 'todas', 'aviso', 'ejercito'], torre: ['girar', 'quitar', 'centro', 'demoler', 'campana', 'todas', 'aviso', 'ejercito'], casa: ['salir', 'obrero', 'centro', 'demoler', 'campana', 'todas', 'aviso', 'ejercito'], lugar: ['salir', 'obrero', 'centro', 'pausa', 'campana', 'todas', 'aviso', 'ejercito'], nada: ['construir', 'obrero', 'centro', 'campana', 'todas', 'aviso', 'ejercito', 'pausa'],
  barcos: ['mover', 'parar', 'pescar', 'obrero', 'centro', 'todas', 'aviso', 'ejercito'],   // los pesqueros: no pelean, así que ni avanzar ni guardia
};
/** Con los dedos hay menos lugar y el toque ya mueve, junta y ataca: quedan los que no salen tocando el campo. Acá y arriba, «Quitar» y «Demoler» nunca van donde un momento antes estaba «Centro»: el segundo toque caía ahí. */
const DEDOS = { tropa: ['avanzar', 'parar', 'guardia', 'todas', 'varios', 'escape'], obreros: ['parar', 'obrero', 'campana', 'todas', 'varios', 'escape'], edificio: ['quitar', 'reunion', 'demoler', 'campana', 'todas', 'escape'], torre: ['girar', 'quitar', 'demoler', 'campana', 'todas', 'escape'], casa: ['salir', 'demoler', 'campana', 'todas', 'varios', 'escape'], lugar: ['salir', 'centro', 'campana', 'todas', 'varios', 'escape'], nada: ['obrero', 'centro', 'campana', 'todas', 'varios', 'ejercito'], barcos: ['parar', 'pescar', 'obrero', 'todas', 'varios', 'escape'] };
const DIBUJO = { obrero: 'libre', varios: 'completa', escape: 'cierra' };
const botonera = (k, saca) => (conDedos() ? DEDOS : JUEGOS)[k].filter((q) => q !== saca).map((q) => { const [n, t, h, hace = q] = ORDEN[q]; return `<button type="button" data-q="${hace}" data-globo="t:${h}">${icono(DIBUJO[q] ?? q)}<span>${n}</span>${t && `<kbd>${t}</kbd>`}</button>`; }).join('');
/** El borde punteado que se dibuja al ubicar es hasta dónde se puede construir: si no se dice, nadie sabe qué es. */
const CERCA = ', adentro del borde punteado';
const bajo = (t) => t[0].toLowerCase() + t.slice(1), volver = (H) => (H.otra[0] === 'sembrar' ? `Resembrar ${H.pl}` : `${H.otra[0][0].toUpperCase()}${H.otra[0].slice(1)} de nuevo ${H.pl}`);
const VECINOS = [0, 2, 4, 3, 1];                       // los pueblos de tu lado al del otro, como están en el campo
/** Texto de fábrica, ícono y tono. `CORTOS`: los que contestan a un clic, que se van enseguida y sacuden si se repiten. */
const CORTOS = new Set(['elegi', 'no', 'libres', 'campana', 'completa', 'grupo', 'velocidad']), LEVES = new Set(['levantado', 'mejora', 'cayo', 'siembra']);
const AVISO = {
  atacan: ['Atacan a tu tropa', 'aviso', 'mal'], nohaypaso: ['Por ahí no hay paso', 'nohaypaso', 'ambar'], galon: ['Subió de grado', 'galon', 'ambar'], elegi: ['Primero elegí tropa', 'todas', 'ambar'], perdida: ['', 'perdida', 'mal'],
  no: ['', 'nohaypaso', 'ambar'], libres: ['Todos tus obreros están trabajando', 'llega', 'bien'], base: ['', 'aviso', 'mal'], obreros: ['Atacan a tus obreros', 'aviso', 'mal'], cupo: [`Sin lugar: levantá una ${EDI.vivienda.n}`, 'gente', 'ambar'],
  agotado: ['', 'aviso', 'ambar'], sintrabajo: ['', 'libre', 'ambar'], dominio: ['', 'reunion', 'ambar'], levantado: ['', 'construir', 'bien'], etapa: ['', 'galon', 'bien'], etapaajena: ['', 'galon', 'ambar'], sobran: ['', 'libre', 'ambar'], sola: ['', 'obra', 'ambar'], grupo: ['', 'todas', 'bien'], velocidad: ['', 'sigue', 'ambar'], mejora: ['', 'galon', 'bien'], pueblo: ['', 'reunion', 'bien'], cayo: ['', 'demoler', 'bien'], campana: ['', 'campana', 'ambar'], completa: ['', 'aviso', 'ambar'],
  pesqueros: ['Atacan a tus pesqueros', 'aviso', 'mal'], barcos: ['Atacan a tus barcos', 'aviso', 'mal'], avista: ['', 'aviso', 'ambar'], sinpesca: ['', 'libre', 'ambar'], cruza: ['', 'llega', 'bien'],   // donde hay agua
  sinpegar: ['', 'nohaypaso', 'ambar'], muda: ['', 'galon', 'bien'], bestia: ['', 'aviso', 'mal'], resembrar: ['', 'aviso', 'ambar'], siembra: ['', 'llega', 'bien'], pueblosabren: ['', 'reunion', 'bien'], serie: ['', 'galon', 'bien'], aguanta: ['', 'guardia', 'ambar'], cae: ['', 'aviso', 'mal'], repara: ['', 'obra', 'ambar'], lugar: ['', 'ocupar', 'ambar'],
};
const TECLAS = [   // en tres columnas, para que entre entera en 1280 × 720
  [['Elegir', [['Clic', 'una unidad o un edificio'], ['Arrastrar', 'una caja: primero la tropa'], ['Doble clic|Ctrl + clic', 'todo lo de esa clase a la vista'], ['Mayús + clic', 'suma o saca'], ['Q', 'tu tropa, sin la de guardia'], ['W', 'hace un grupo con lo elegido'], ['1…9', 'elige ese grupo; dos veces, va'], ['Mayús + 1…9', 'le suma lo elegido'], ['Ctrl + 1…9', 'lo arma de nuevo con lo elegido']]],
   ['Cámara', [['Flechas|Borde de pantalla', 'moverla'], ['Botón del medio|Alt + arrastrar', 'agarrar el campo'], ['Rueda|+ y −', 'acercar hacia el cursor'], ['Dos dedos|Pellizco', 'mover y acercar'], ['Espacio', 'ir al último aviso'], ['Inicio|H', 'ir a tu tropa, por grupos']]]],
  [['Mandar', [['Clic derecho', 'mover, atacar, o entrar'], ['Derecho y arrastrar', 'formar en línea'], ['A, después clic', 'avanzar tirando'], ['M, después clic', 'mover, sin botón derecho'], ['S', 'parar; de una casa, salir'], ['G', 'guardia; a un Cañón, girarlo'], ['X', 'dispersarse'], ['Mayús + Y', `${POR.at.pl} a ${POR.aer.pl}`], ['Mayús', 'suma la orden a la cola y muestra el recorrido']]],
   ['Partida', [['P', 'pausa: podés dar órdenes igual'], ['F2|F3', 'más lento, más rápido'], ['Esc', 'soltar la orden, la selección, y al final el menú'], ['F1', 'esta ayuda']]],
   ['El mar', [['Clic derecho', 'en el agua: pescar o navegar'], ['Mayús + F', `levantar un ${EDI.astillero.n}, en la orilla`], [['pesq', 'esc', 'sub', 'cru'].map(teclaDe).join('|'), `del ${EDI.astillero.n}: ${['pesq', 'esc', 'sub', 'cru'].map((k) => POR[k].n).join(', ')}`]]]],   // sólo con mar (`data-agua`). Va en la del medio: abajo de «La base» se agrega lo propio de la facción
  [['La base', [['Clic derecho', 'con obreros: juntar, levantar o reparar'], ['O|.', 'el próximo obrero sin trabajo'], ['B', 'construir; la Barricada, arrastrando'], ['C', `tu ${EDI.centro.n}; dos veces, va hasta ahí`], ['Z', 'la campana: todos a resguardo, o de vuelta'], ['Mayús + clic', 'en un botón, encarga cinco; al ubicar, pone varios'], ['M', 'con un edificio, a dónde va lo que sale'], ['Retroceso|S', 'saca lo último de la cola'], ['Supr', 'demoler, si lo apretás dos veces']]]],
];
const seg = (k, ops, v, rot) => `<div class="seg" role="radiogroup" aria-label="${rot}" data-op="${k}">${ops.map(([a, b]) => `<button type="button" role="radio" data-v="${a}" aria-checked="${String(a) === String(v)}">${b}</button>`).join('')}</div>`;

export class Hud {
  constructor(raiz, cb = {}) {
    this.raiz = raiz; this.cb = cb; this.vel = 1; this.pausada = false; this.lista = []; this.lugares = []; this.reloj = 0;
    this.op = { juego: guarda.get('juego', 'base') === 'arenero' ? 'arenero' : 'base', tamano: TAMANOS.includes(+guarda.get('tamano')) ? +guarda.get('tamano') : 16, ...elegidas(guarda), nivel: nivelDeFabrica(), calidad: guarda.get('calidad') ?? cb.sugiere?.() ?? 'media', mapa: [cb.mapa, guarda.get('mapa')].find(esLugar) ?? DE_SIEMPRE, ...(cb.propio ? { propio: 1 } : {}) };
    this.aj = { borde: guarda.get('borde', 'si'), dedos: guarda.get('dedos', 'auto'), cps: guarda.get('cps', 'no'), guia: guarda.get('guia') === 'hecha' ? 'no' : 'si', consejos: guarda.get('consejos', 'si'), volumen: +guarda.get('volumen', 0.7) };
    raiz.className = 'hud'; raiz.innerHTML = armazon(); this.$ = (s) => raiz.querySelector(s); this.panel = new Panel(this); this._botones(); if (cb.propio) this.elige = opcion(this);
    window.addEventListener('keydown', (e) => this._tecla(e)); for (const n of ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup']) window.addEventListener(n, (e) => this._adelanta(e), { capture: true, passive: false }); document.addEventListener('visibilitychange', () => { if (document.hidden && this.P && this.modoJuego === 'partida' && !this.pausada) this.pausa(true); });
  }
  /** Lo que multiplica al reloj de la partida. */
  get factor() { return this.cierre ? 1 : !this.P || this.pausada || this.enMenu || this.termino ? 0 : this.vel; }
  /** Hay una ventana encima, o se está mirando el final: el campo no recibe teclas. */
  get abierto() { return !!(this.raiz.dataset.ventana || this.cierre); }
  ajuste(k) { return k === 'borde' && this.prueba ? 'no' : this.aj[k]; }

  /* ---------- pantallas */
  _ventana(n) { if (n) this.raiz.dataset.ventana = n; else delete this.raiz.dataset.ventana; for (const v of this.raiz.querySelectorAll('.velo')) v.hidden = v.dataset.v !== n; this._globo(null); this.rotulo(null); if (n) document.hasFocus() && this.raiz.querySelector(`.velo[data-v="${n}"] .hoja:not([hidden]) .foco`)?.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
  inicio() { this.desconecta(); this.op.nivel = nivelDeFabrica(); this.raiz.dataset.estado = 'inicio'; this.carga(null); this._opciones(); this.raiz.classList.toggle('tactil', conDedos()); this._ventana(conDedos() && guarda.get('gestos') !== 'ya' ? 'celular' : 'inicio'); }   // que es para PC se dice una sola vez
  /** `fija`: en este tramo no se puede cortar (se está armando otro motor), así que no se ofrece volver. */
  carga(f, texto = '', fija = false) {
    if (f == null) { clearInterval(this.tSale); if (this.raiz.dataset.ventana === 'carga') this._ventana(null); return; }
    if (this.raiz.dataset.ventana !== 'carga') { this._ventana('carga'); this.vaCarga = { desde: performance.now(), f: -1, avanzo: performance.now() }; clearInterval(this.tSale); this.tSale = setInterval(() => this._demora(), 500); }
    const c = this.vaCarga; if (f !== c.f) { c.f = f; c.avanzo = performance.now(); } c.fija = fija; this.$('.carga i').style.width = Math.round(f * 100) + '%'; if (texto) this.$('.carga p').textContent = texto; this._demora();
  }
  /** De una carga siempre se puede salir: si tarda, aparece «Volver»; y si hace rato que no avanza, se dice, en vez de dejar mirando una barra quieta. */
  _demora() { const c = this.vaCarga, ya = performance.now(), v = this.$('[data-v=carga]'); if (v.hidden) return clearInterval(this.tSale); v.querySelector('[data-a=inicio]').hidden = c.fija || c.cayo || ya - c.desde < TARDA * 1000; v.querySelector('.nota').hidden = c.fija || c.cayo || ya - c.avanzo < DEMORA * 1000; }
  /** Falló la carga: lo dice en la misma ventana y ofrece volver a intentar. */
  falla(texto) { this.carga(0, texto); this.vaCarga.cayo = true; this._demora(); const h = this.$('.carga'); h.querySelector('u').hidden = true; if (h.querySelector('.btn.foco')) return; const b = el('<button type="button" class="btn foco">Volver a cargar</button>'); b.onclick = () => location.reload(); h.append(b); }
  _opciones() {
    const o = this.op, r = reparto(o.tamano);
    for (const s of this.raiz.querySelectorAll('[data-v=inicio] [data-op]')) for (const b of s.querySelectorAll('[data-v]')) b.setAttribute('aria-checked', String(b.dataset.v === String(o[s.dataset.op])));
    pintaEleccion(this.$('.eligen'), o); this.elige?.(); pon(this.$('.donde'), 't', this.muda ? `Preparando ${LUGAR[o.mapa].el}…` : LUGAR[o.mapa].que);
    this.raiz.dataset.elige = o.juego; this.$('.tropa').innerHTML = [['fus', r.fus], ['at', r.at], ['exp', r.exp], ['tan', r.tan]].map(([k, n]) => { const f = FICHA.find((x) => x.clave === k); return `<span><i class="foto" ${retrato(o.bando, f.foto)}></i><b>${n}</b> ${(n === 1 ? f.n : f.pl).toLowerCase()}</span>`; }).join('');
  }
  /** El campo cambió sin pasar por el inicio (se abrió una partida guardada en otro): queda marcado ése. */
  campo(k, muda = false) { if (!esLugar(k) || (k === this.op.mapa && muda === !!this.muda)) return; this.op.mapa = k; this.muda = muda; if (this.raiz.dataset.estado === 'inicio') this._opciones(); }
  _empieza(modo) {
    const o = this.op, prueba = modo === 'prueba', juego = modo === 'partida' ? o.juego : 'arenero'; this.ultima = modo; this.jugado = o.nivel; for (const k of ['juego', 'tamano', 'bando', 'rival', 'calidad', 'mapa']) guarda.set(k, o[k]);
    const tamano = prueba ? TAMANO_PRUEBA : o.tamano; this.carga(0, 'Preparando el campo');
    this.cb.alEmpezar?.({ juego, modo, tamano, bando: o.bando, rival: o.rival, nivel: prueba ? 2 : o.nivel, calidad: o.calidad, ejercito: reparto(tamano), ...(o.propio ? { propio: 1 } : {}) });
  }

  /* ---------- partida */
  conecta(j) {
    this.desconecta(); Object.assign(this, { P: j.P, mapa: j.mapa, camara: j.camara, sel: j.seleccion, motor: j.motor, sonido: j.sonido, entrada: j.entrada, marcas: j.marcas, vistas: j.vistas ?? null }); this.raiz.dataset.agua = j.mapa.agua ? 'si' : 'no';
    this.modoJuego = this.ultima ?? 'partida'; this.base = this.P.modo === 'base'; this.yo = this.modoJuego === 'partida' ? 0 : -1; this.vel = 1; this.yaEligio = false; this.quiere = null; this.pausada = this.enMenu = this.termino = false; this.vSel = this.vGr = -1; this.lista = []; this.lugares = []; this.perdidas = null; this.sembro = this.P.eco?.[0].siembras > 0; this.matadores = new Map(); this.tirados = new Set(); this.reloj = this.tLento = this.tMedio = 0;
    this.fac = this.P.bandos.map((b) => b.fac); this.empezo = this._cuenta();
    this.raiz.dataset.estado = 'juego'; this.raiz.dataset.juego = this.modoJuego; this.raiz.dataset.modo = this.base ? 'base' : 'arenero'; this._ventana(null);
    [0, 1].forEach((b) => { const e = this.$(b ? '.suyo' : '.mio'); e.dataset.fac = this.fac[b]; e.querySelector('.esc').innerHTML = ESCUDO[this.fac[b]]; e.querySelector('small').textContent = BANDO[this.fac[b]].n; });
    this.$('.avisos').innerHTML = ''; this.$('.dice').textContent = ''; this.$('.dominio').hidden = true; this.rotulo(null); this._globo(null); this.modo(null); this._velocidad(); this.volumen(this.aj.volumen);
    this.radar = new Radar(this.$('.radar canvas'), { P: this.P, mapa: this.mapa, camara: this.camara, seleccion: this.sel, entrada: this.entrada, vistas: this.vistas }); const conLey = !!this.P.conLey;
    this.prueba = this.modoJuego === 'prueba' ? new Rendimiento({ P: this.P, camara: this.camara, motor: this.motor }) : null; this.guia = this.base && this.yo === 0 && this.aj.guia === 'si' ? new Guia(this, this.$('.guia'), () => { guarda.set('guia', 'hecha'); this.aj.guia = 'no'; }) : null; if (!this.guia) this.$('.guia').hidden = true;
    this.consejos = this.base && this.yo === 0 ? new Consejos(this, this.$('.consejo'), { sabe: guarda.get('sabe', '').split(' ').filter(Boolean), apagados: this.aj.consejos === 'no', alSaber: (k) => guarda.set('sabe', `${guarda.get('sabe', '')} ${k}`.trim()) }) : null; if (!this.consejos) this.$('.consejo').hidden = true;
    if (this.base) { this.$('.etapa .esc').innerHTML = ESCUDO[this.fac[Math.max(0, this.yo)]]; this._pueblos(true); } this.propio = conLey ? new Propio(this) : null; this._arriba(); this._panel(true);
  }
  desconecta() { this.radar?.suelta(); this.prueba?.suelta(); this.propio?.suelta(); this.propio = this.radar = this.P = this.prueba = this.guia = this.consejos = this.cierre = this.tFin = null; this.$('.mirando').hidden = true; }
  /** Sin partida, suelta también lo que le quedó de la última (su mapa, su cámara, su motor): lo llama main.js al cambiar de campo, para que del anterior no quede nada. Queda como recién abierta la página. */
  olvida() { if (!this.P) this.mapa = this.camara = this.motor = this.entrada = this.marcas = this.sel = this.vistas = undefined; }
  /** Lo que hay en el campo, por bando y por tipo. */
  _cuenta() { const v = [FICHA.map(() => 0), FICHA.map(() => 0)], P = this.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && v[P.bando[i]]) v[P.bando[i]][P.tipo[i]]++; return v; }

  /** Un evento del núcleo. */
  evento(e) {
    if (!this.P) return; const yo = this.yo, P = this.P;
    if (e.q === 'muere') {
      const tipo = typeof e.tipo === 'string' ? TIPOS.indexOf(e.tipo) : e.tipo; if (e.por >= 0) { const m = this.matadores.get(e.por); if (m) m.n++; else if (e.por < P.vivo.length) this.matadores.set(e.por, { n: 1, tipo: P.tipo[e.por], bando: P.bando[e.por] }); }
      if (F.linea[tipo]) { this.tirados.delete(e.id); if (e.bando === yo && !e.seVa) this.radar?.destello(e.x, e.z, TONO.ambar); }   // de una barricada no se avisa: se ve, y son para eso
      else if (e.bando === yo && this.tirados.delete(e.id)) ;   // lo tiró uno mismo: no es una pérdida
      else if (e.seVa || (e.propio && !F.edif[tipo])) ;                       // se fue sin morir, por las reglas de su facción
      else if (e.bando === yo) { this.radar?.destello(e.x, e.z, TONO.ambar); if (!suyo(P, yo).cosas?.[TIPOS[tipo]]?.calla) { const p = (this.perdidas ??= { t: this.reloj, n: FICHA.map(() => 0), x: e.x, z: e.z }); p.n[tipo]++; p.x = e.x; p.z = e.z; this.propio?.comenta(cosaDe(this.fac[yo], TIPOS[tipo])?.cae); } }
      else if (yo >= 0 && e.bando === 1 - yo && F.edif[tipo]) { const f = this._de(tipo, e.bando); this.aviso('cayo', `Cayó ${f.f ? 'una' : 'un'} ${f.n} ${deEl(this.fac[e.bando])}`, e.x, e.z); } this.sel?.murio(e.id);
    } else if (e.q === 'aviso' && e.bando === yo && !P.fin) this._avisa(e);   // ya terminada, a nadie le sirve saber que un obrero no tiene campo
    else if (e.q === 'galon' && P.bando[e.id] === yo) this.aviso('galon', `${this._de(P.tipo[e.id], yo).n}: subió de grado${ventaja(P, yo)?.grado[P.tipo[e.id]] ? ', antes que lo común' : ''}`, P.x[e.id], P.z[e.id]);
    else if (yo >= 0 && this.base) this._deBase(e);
  }
  /** La ficha de un tipo con los nombres que le pone la facción de ese bando, si se juega con las reglas de cada una. */
  _de(t, b) { return fichaDe(this.P.conLey ? this.fac[b] : undefined, t); }
  /** Avisos del núcleo: qué dicen y qué hacen si se los toca. */
  _avisa(e) {
    const P = this.P, m = this.mapa, c = e.clase; if (c === 'propio') return this.propio?.avisa(e); if (c === 'atacan' || c === 'base' || c === 'obreros') this.radar?.destello(e.x, e.z); if (e.visto) return;
    const bote = c === 'atacan' && this._esBote(e.x, e.z); if (bote) return this.aviso(bote, null, e.x, e.z);   // el núcleo avisa igual que con la tropa: acá se mira a quién le pegaron
    if (c === 'nohaypaso' && e.astillero) return this.aviso(c, `Para cruzar hace falta un ${EDI.astillero.n}`, e.x, e.z, this.yo === 0 ? () => this.entrada?.construye('astillero') : null);
    if (c === 'sinpesca') { const hay = P.mares.some((f) => f.q > 0), baja = P.edis[this.yo].some((i) => F.muelle[P.tipo[i]] && P.obra[i] >= 1) || muelle(P, this.yo, e.x, e.z) >= 0; return this.aviso(c, `Un ${POR.pesq.n.toLowerCase()} se quedó sin trabajo${!baja ? `: no tiene dónde descargar. Hace falta un ${EDI.astillero.n}` : !hay ? ': en el mar ya no queda nada' : ': no hay lugar donde pescar'}`, e.x, e.z, () => { this.camara.va(e.x, e.z); if (this.sel.propia(e.id)) this.sel.pon([e.id]); }); }
    if (c === 'agotado' && e.mar !== undefined) return this.aviso(c, `${CAMPO[P.mares[e.mar]?.clase]?.agoto ?? `Se agotó un campo de mar de ${RECURSO[e.k]}`}${P.mares.some((f) => f.q > 0 && f.g < f.lug) ? '. Tus pesqueros siguen solos en otro' : ': ya no queda dónde pescar'}`, e.x, e.z);
    if (c === 'atacan' || c === 'nohaypaso' || c === 'obreros') return this.aviso(c, null, e.x, e.z); if (c === 'base') return this.aviso(c, `Atacan ${cualEs(P, m, this.yo, e.x, e.z)}`, e.x, e.z);
    if (c === 'cupo') return this.aviso(c, (P.conLey && suNo(this.fac[this.yo], 'cupo', { eco: P.eco[this.yo] })) || (P.eco[this.yo].cupo >= P.eco[this.yo].techo ? alTope(P.eco[this.yo]) : null), e.x, e.z, () => this.entrada?.accion('construir'));
    if (c === 'agotado') return this.aviso(c, (CAMPO[P.campos[e.campo]?.clase]?.agoto ?? `Se agotó un campo de ${RECURSO[e.k]}`) + (e.k === 'c' && !P.campos.some((f) => RECURSO[f.k] === RECURSO['c'] && f.q > 0 && f.baja[this.yo] >= 0 && f.g < f.lug) ? `. Para seguir con ${RECURSO['c']}, levantá ${POR.huerta.pl}` : ''), e.x, e.z);
    if (c === 'resembrar') {                                                 // la Huerta que se cosechó entera sin chatarra para otra siembra
      const v = P.campos.filter((f) => f.seca && f.huerta >= 0 && P.bando[f.huerta] === this.yo); this.radar?.destello(e.x, e.z, TONO.ambar); this.sonido?.ui?.('plata');
      const H = suHuerta(P, this.yo), [, siembra, , , seca] = H.otra;
      return this.aviso(c, `${v.length > 1 ? `${v.length} ${H.pl} ${seca}s` : H.f ? `Se secó una ${H.n}` : `Un ${H.n} quedó ${seca}`}: con ${H.vale} de ${RECURSO['h']} se ${siembra} sol${H.f ? 'a' : 'o'}`, e.x, e.z, () => { this.camara.va(e.x, e.z); if (this.sel.propia(e.id)) this.sel.pon([e.id]); });
    }
    if (c === 'pueblosabren') {                                              // vale para todos los vacíos a la vez: titilan en el radar y arriba, y el clic lleva al más cercano
      const b = m.bases[this.yo], v = P.pueblos.filter((i) => P.bando[i] === 2).sort((i, j) => Math.hypot(P.x[i] - b.x, P.z[i] - b.z) - Math.hypot(P.x[j] - b.x, P.z[j] - b.z)); if (!v.length) return; for (const i of v) this.radar?.destello(P.x[i], P.z[i], TONO.claro, 6);
      const a = this.$('.pueblos'); a.classList.remove('late'); void a.offsetWidth; a.classList.add('late'); this.sonido?.ui?.('reunion');
      return this.aviso(c, suyo(P, this.yo).pueblo ? `Se abrieron los pueblos. ${comoToma(P, this.yo, v[0])}` : `Se abrieron los pueblos: ${this.sel.ejercito().some((i) => this.sel.pelea(i)) ? `mandá uno a ${puebloDe(P, m, v[0], true)} y de a dos a los del medio`.replace(' a el ', ' al ') : `con un ${POR.fus.n.toLowerCase()} al lado alcanza, y dos en los del medio`}`, P.x[v[0]], P.z[v[0]]);
    }
    if (c === 'sintrabajo') { this.propio?.comenta(c); const n = Math.max(1, this.sel.libres().length); return this.aviso(c, parados(n, masCampo(P, this.yo)), e.x, e.z, () => this.entrada?.accion('obrero', false)); }
    if (c === 'dominio') return this.aviso(c, e.corta ? (e.de === this.yo ? 'Perdiste un pueblo: se cortó tu cuenta' : `Se les cortó la cuenta de los ${letras(P.pueblos.length)} pueblos`) : e.de === this.yo ? `Con los ${letras(P.pueblos.length)} pueblos, faltan ${mmss(e.falta)} para ganar: cuidalos` : `${El(this.fac[e.de])} tiene los ${letras(P.pueblos.length)} pueblos. Faltan ${mmss(e.falta)}: recuperá uno`, e.x, e.z, null, e.corta ? (e.de === this.yo ? 'ambar' : 'bien') : e.de === this.yo ? 'bien' : 'mal');
  }
  /** ¿El golpe que avisa el núcleo en ese lugar fue a un barco de uno? Contesta qué aviso va: 'pesqueros', 'barcos', o nada. */
  _esBote(x, z) { const P = this.P, b = this.yo; if (b < 0 || !P.mares?.length) return false; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (F.red[P.tipo[i]] === BARCO && P.t - P.golpeT[i] < 0.6 && Math.abs(P.x[i] - x) < 6 && Math.abs(P.z[i] - z) < 6) return F.pesca[P.tipo[i]] ? 'pesqueros' : 'barcos'; } return ''; }
  /** Lo que pasa en las dos bases. */
  _deBase(e) {
    const P = this.P, yo = this.yo, mia = e.bando === yo, El_ = El(this.fac[1 - yo]);
    if (e.q === 'muda' && mia && (this.sel.ids.has(e.id) || this.sel.mira === e.id)) this.sel.version++;   // cambió de clase: el panel y las tarjetas se rehacen
    if (e.q === 'levantado' && F.linea[TIPOS.indexOf(e.tipo)] === 1) ; else if (e.q === 'levantado' && (e.pieza !== undefined || (this.P.conLey && enLinea(this.P, e.bando, e.tipo)))) ; else if (e.q === 'levantado' && mia) { const f = this._de(typeof e.tipo === 'string' ? TIPOS.indexOf(e.tipo) : e.tipo, yo); this.aviso('levantado', `${f.n}: ${f.f ? 'lista' : 'listo'}`, e.x, e.z, () => { this.camara.va(e.x, e.z); if (this.sel.propia(e.id)) this.sel.pon([e.id]); }); }
    else if (e.q === 'etapa') { if (mia) { this.aviso('etapa', `Llegaste a ${ETAPAS[e.et].n}${fuerzaDe(e.et) ? `: tu tropa pega y aguanta ${pc(fuerzaDe(e.et))} más que al principio` : ''}. Se abre: ${lista(abreEn(this.P, e.bando, e.et))}`); const c = this.$('.etapa'); c.classList.remove('late'); void c.offsetWidth; c.classList.add('late'); } else this.aviso('etapaajena', `${El_} pasó a ${ETAPAS[e.et].n}`); }
    else if (e.q === 'cruza') { if (mia) this.aviso('cruza', `Tu tropa ya cruza el agua sola: mandala del otro lado con ${di('clic derecho', 'un toque')}. A flote va despacio y no tira`); else this.aviso('cruza', `${El_} ya cruza el agua: cuidá la costa`, undefined, undefined, null, 'ambar'); }
    else if (e.q === 'siembra' && mia) { if (!this.sembro) { this.sembro = true; const H = suHuerta(P, Math.max(0, this.yo)); this.aviso('siembra', `Se ${H.otra[3]} de nuevo ${H.una}: costó ${H.vale} de ${RECURSO['h']}`, e.x, e.z); } }   // se dice la primera vez: después pasa a cada rato y lo que costó está en la chatarra
    else if (e.q === 'sale' && !mia && e.tipo === 'bes') { const x = P.x[e.id], z = P.z[e.id]; this.radar?.destello(x, z, TONO.naranja, 6); this.aviso('bestia', `${El_} sacó una ${POR.bes.n}${POR.bes.pierde ? `. Le teme a ${POR.bes.pierde}` : ''}`, x, z); }
    else if (e.q === 'avista' && !mia && e.si && P.vivo[e.id]) { const x = P.x[e.id], z = P.z[e.id], f = this._de(P.tipo[e.id], e.bando); this.radar?.destello(x, z, TONO.naranja, 4); this.aviso('avista', `${f.n} a la vista`, x, z); }   // se había escondido (nucleo/escondite.js) y ahora se le puede tirar
    else if (e.q === 'sale' && mia) this.propio?.habla(`sale_${e.tipo}`);
    else if (e.q === 'mejora' && mia && e.k === 'serie' && porSerie(P, yo)) { const s = porSerie(P, yo), f = P.edis[yo].find((i) => P.cola[i]?.some((q) => q.k === 'tan')); this.aviso('serie', `${MEJORAS.serie.n}: por ${s.n === 1 ? `el ${POR.tan.n.toLowerCase()}` : `los ${s.n} ${POR.tan.pl.toLowerCase()}`} en espera vuelven ${montos(s.$)}`, P.x[f], P.z[f], () => { this.camara.va(P.x[f], P.z[f]); if (this.sel.propia(f)) this.sel.pon([f]); }); }   // los que esperaban pasan a costar y tardar menos, y la diferencia vuelve: si no se dice, la caja sube sola
    else if (e.q === 'mejora' && mia) this.aviso('mejora', `Mejora lista: ${nombre(e.k, { mej: { [e.k]: e.nivel - 1 } }, P.conLey && deUna(P, yo, e.k) ? this.fac[yo] : undefined)}`);
    else if (e.q === 'convierte' && mia) { const f = this._de(TIPOS.indexOf(e.tipo), yo); this.aviso('levantado', `${f.n}: ${f.f ? 'lista' : 'listo'}`, e.x, e.z, () => { this.camara.va(e.x, e.z); if (this.sel.propia(e.id)) this.sel.pon([e.id]); }); if (this.sel.ids.has(e.id)) this.sel.version++; }
    else if (e.q === 'clona' && mia && !e.n) this.aviso('cupo', `Se perdió uno gratis: no hay lugar. Levantá una ${this._de(T.vivienda, yo).n}`, P.x[e.id], P.z[e.id], () => this.entrada?.accion('construir'));
    else if (e.q === 'aguanta') { if (!mia) this.aviso('aguanta', `${this._de(P.tipo[e.id], e.bando).n} ${deEl(this.fac[e.bando])}: por ${Math.round(e.hasta - P.t)} s no le entra nada`, e.x, e.z, null, 'ambar'); }
    else if (e.q === 'cae') { const mio = P.cerca(e.x, e.z, e.r + 2, Math.max(0, yo)).length || P.edis[yo].some((i) => P.alBorde(i, e.x, e.z) < e.r); if (!mia) { this.radar?.destello(e.x, e.z, undefined, Math.ceil(e.en)); if (mio) this.aviso('cae', `Cae un tiro enorme: corré a los tuyos del círculo`, e.x, e.z, null, 'mal'); } }
    else if (e.q === 'ocupa' || e.q === 'desocupa') this._ocuparon(e, mia, El_);
    else if (e.q === 'pueblo') { const n = puebloDe(P, this.mapa, e.id, true); if (e.bando > 1) this.aviso('pueblo', deNadie(n), e.x, e.z, null, 'ambar'); else if (mia) { this.aviso('pueblo', `Tomaste ${n}`, e.x, e.z); this.propio?.comenta('pueblo'); } else if (e.antes === yo) { this.radar?.destello(e.x, e.z); this.aviso('pueblo', `${El_} te sacó ${n}`, e.x, e.z, null, 'mal'); this.propio?.comenta('perdido'); } else this.aviso('pueblo', `${El_} tomó ${n}`, e.x, e.z, null, 'ambar'); }
  }
  /** Alguien se metió en un lugar, o lo dejó vacío. Las casas cambian a cada rato y se ven en el radar: se dice lo que cambia una pelea, que es la Fortaleza siempre, y lo demás sólo si el otro se te metió cerca de una casa o de un pueblo tuyos. */
  _ocuparon(e, mia, El_) {
    const P = this.P, f = POR[e.tipo], una = `${f.f ? 'una' : 'un'} ${f.n}`, la = `${f.f ? 'la' : 'el'} ${f.n}`, sola = e.tipo === 'fortin'; if (e.q === 'desocupa') { if (sola && !mia && P.vivo[e.id]) this.aviso('lugar', `${El_} dejó sola ${la}`, e.x, e.z, null, 'bien'); return; }
    if (mia) { if (sola) this.aviso('lugar', `Tenés ${la}: con ${f.desde} adentro empieza a tirar`, e.x, e.z, null, 'bien'); return; } const cerca = P.edis[this.yo].some((i) => (F.casa[P.tipo[i]] || TIPOS[P.tipo[i]] === 'pueblo') && Math.hypot(P.x[i] - e.x, P.z[i] - e.z) < 70); if (!sola && !cerca) return;
    this.radar?.destello(e.x, e.z, TONO.ambar); this.aviso('lugar', `${El_} se metió en ${sola ? la : una}${F.zanja[P.tipo[e.id]] ? '' : `: la ${POR.art.n} ${f.f ? 'la' : 'lo'} rompe`}`, e.x, e.z, null, sola ? 'mal' : 'ambar');
  }
  /** Cartelito arriba al centro. Los repetidos no se apilan: renuevan el que está. */
  aviso(clase, texto, x, z, alTocar, tono_) {
    const [t0, ic, tono0] = AVISO[clase] ?? ['', 'aviso', 'ambar'], t = texto ?? t0, caja = this.$('.avisos'), ya = performance.now(), corto = CORTOS.has(clase);
    if (x != null && clase !== 'galon' && !LEVES.has(clase)) this.marcaLugar(x, z);
    const lejos = (o) => Math.hypot(o.x - x, o.z - z) >= 70; let a = this.lista.find((o) => o.clase === clase && ((clase !== 'base' && clase !== 'pueblo') || o.texto === t || !lejos(o)));
    const tono = tono_ ?? tono0; if (a) { a.lados ||= clase === 'atacan' && lejos(a); Object.assign(a, { t: ya, x, z, alTocar, tono, texto: t }); a.e.className = `aviso ${tono}`; a.e.querySelector('span').textContent = a.lados ? `${t} en dos lados` : t; this._frente(); if (!corto) return; void a.e.offsetWidth; a.e.classList.add('late'); return; }
    a = { clase, x, z, t: ya, alTocar, tono, texto: t, e: el(`<button type="button" class="aviso ${tono}">${icono(this.P?.conLey && tono === 'bien' && ic === 'aviso' ? 'llega' : ic)}<span></span></button>`) }; a.e.querySelector('span').textContent = t; a.e.onclick = () => { if (a.alTocar) a.alTocar(); else if (a.x != null) this.camara.va(a.x, a.z); a.e.blur(); if (conDedos()) this._quita(a); };
    this.lista.push(a); caja.append(a.e); while (this.lista.length > 3) { const k = this.lista.findIndex((o) => LEVES.has(o.clase)); this.lista.splice(Math.max(0, k), 1)[0].e.remove(); } this._frente(); if (clase === 'perdida') this.sonido?.ui?.('perdida');   // si no entran, primero se van los que sólo cuentan algo. El resto los hace sonar sonido.evento
  }
  _quita(a) { const i = this.lista.indexOf(a); if (i >= 0) this.lista.splice(i, 1); a.e.remove(); this._frente(); }
  /** En un teléfono se ve uno solo (estilo.css): el más nuevo de los que avisan algo malo o, si no hay, el más nuevo. Dice cuántos hay atrás, y al tocarlo se va y aparece el que sigue. */
  _frente() { const L = this.lista, peor = L.filter((a) => a.tono === 'mal'), f = (peor.length ? peor : L).reduce((m, a) => (!m || a.t >= m.t ? a : m), null); for (const a of L) { a.e.classList.toggle('frente', a === f); a.e.dataset.mas = a === f && L.length > 1 ? `+${L.length - 1}` : ''; } }
  /** Un lugar para la tecla Espacio. */
  marcaLugar(x, z) { const u = this.lugares[0]; if (!u || Math.hypot(u.x - x, u.z - z) > 45) this.lugares.unshift({ x, z }); else Object.assign(u, { x, z }); this.lugares.length = Math.min(4, this.lugares.length); this.turno = 0; }
  /** Espacio: el último lugar; si se aprieta de nuevo enseguida, el anterior. */
  ultimoAviso() { if (!this.lugares.length) return null; const ya = performance.now(); this.turno = ya - (this.tAviso ?? -1e9) < 1600 ? ((this.turno ?? 0) + 1) % this.lugares.length : 0; this.tAviso = ya; return this.lugares[this.turno]; }

  /** Respuesta escrita de la tropa: habla el tipo que más hay. */
  dice(q, ids) {
    if (!ids?.length || !this.P) return; const [t, v] = [...this.sel.porTipo(ids)].sort((a, b) => b[1].length - a[1].length)[0], fac = this.fac[this.P.bando[v[0]]], f = FICHA[t], w = frase(fac, q, f.clave, this.P.conLey); if (!w) return;
    const e = this.$('.dice'); e.innerHTML = `<b>${quienHabla(fac, f.clave)}</b> ${w}`; e.style.setProperty('--dura', Math.max(2.6, 1 + w.length * 0.065).toFixed(1) + 's'); e.classList.remove('va'); void e.offsetWidth; e.classList.add('va');
  }
  /** Lo que espera un clic en el campo (A, M, un punto de reunión, un edificio por ubicar), o null. */
  modo(q, tipo) {
    const m = this.$('.modo'), arco = !!EDI[tipo]?.arco, D = (k) => this._de(TIPOS.indexOf(k), Math.max(0, this.yo)), raya = tipo && tipo !== 'barricada' && enLinea(this.P, Math.max(0, this.yo), tipo); m.hidden = !q; m.dataset.q = q ?? ''; this.quiere = tipo ?? null; if (q === 'girar') { m.innerHTML = `<b>Girar</b> ${di('Clic', 'Tocá')} hacia donde tiene que mirar. Tarda ${OCUPA.gira} s sin tirar. ${di('Esc cancela.', '<button type="button" data-q="escape">Cancelar</button>')}`; return this._aprieta(); } if (q === 'propio') { m.innerHTML = this.propio.instruccion(this.entrada.propio.V); return this._aprieta(); }
    if (q && conDedos()) m.innerHTML = `${tipo === 'barricada' ? `<span><b>${POR[tipo].n}</b> Apretá y arrastrá la línea. Las flechas miran al frente.</span>` : q === 'construir' ? `<span><b>${POR[tipo].n}</b> Tocá dónde va${CERCA}, o arrastrá y soltá. Con dos dedos movés el campo.</span>` : q === 'varios' ? '<b>Varios</b> Encerrá con el dedo a los que quieras, o tocalos de a uno.' : `<b>${q === 'mover' ? 'Mover' : q === 'reunion' ? 'Punto de reunión' : 'Avanzar'}</b> ${q === 'reunion' ? 'Tocá a dónde va lo que sale.' : 'Tocá el destino.'}`}<button type="button" data-q="${q === 'varios' ? q : 'escape'}">${q === 'varios' ? 'Listo' : 'Cancelar'}</button>`;
    else if (q) m.innerHTML = tipo === 'barricada' ? `<b>${POR[tipo].n}</b> Apretá y arrastrá la línea. Las flechas miran al frente: <kbd>${teclaEn(this.P, Math.max(0, this.yo), tipo)}</kbd> la da vuelta. Esc cancela.` : raya ? `<b>${D(tipo).n}</b> Apretá y arrastrá la línea; un clic pone ${D(tipo).f ? 'una sola' : 'uno solo'}. Esc cancela.` : q === 'construir' ? `<b>${D(tipo).n}</b> Clic para ubicar${POR[tipo].f ? 'la' : 'lo'}${EDI[tipo]?.mar ? ' en la orilla' : ''}${CERCA}. ${arco ? 'Si arrastrás antes de soltar, elegís para dónde mira. ' : ''}Con Mayús, vari${POR[tipo].f ? 'as' : 'os'} seguid${POR[tipo].f ? 'as' : 'os'}. Esc cancela.` : `<b>${q === 'mover' ? 'Mover' : q === 'reunion' ? 'Punto de reunión' : 'Avanzar'}</b> ${q === 'reunion' ? 'Clic a donde vaya lo que sale' : 'Clic en el destino'}. Esc cancela.`;
    this._aprieta();
  }
  _aprieta() { const q = this.entrada?.modo, m = q === 'reunion' ? 'mover' : q; for (const b of this.raiz.querySelectorAll('.ordenes button')) { const v = String(b.dataset.q === m || (b.dataset.q === 'campana' && !!this.P?.eco?.[0]?.campana)); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); } for (const b of this.raiz.querySelectorAll('.carta[data-k]')) b.classList.toggle('puesta', !!this.quiere && b.dataset.k === this.quiere); }
  /* lo que el teclado y el mouse le piden a la pantalla */
  /** Cartel pegado al cursor: por qué no entra ahí, o qué es lo que se está tocando. `arriba`: con el dedo va encima, que abajo lo tapa la mano. Nunca se mete detrás de la barra de arriba. */
  rotulo(texto, px, py, mal = false, arriba = false) { const e = this.$('.rotulo'); if (!texto) { if (!e.hidden) e.hidden = true; return; } pon(e, 't', texto); e.classList.toggle('mal', mal === true); e.classList.toggle('bien', mal === 'bien'); e.classList.toggle('ojo', mal === 'ojo'); e.hidden = false; const w = e.offsetWidth, h = e.offsetHeight, techo = this._techo() + 6; let x = Math.min(innerWidth - w - 6, arriba ? Math.max(6, px - w / 2) : px + 20), y = Math.max(techo, arriba ? py - h - 56 : py + 26 + h > innerHeight ? py - h - 14 : py + 26);
    const R = ['.enpausa', '.dominio', '.avisos', '.modo', ...(this.propio ? ['.verbo'] : [])].map((s) => this.$(s)?.getBoundingClientRect() ?? {}).filter((r) => r.height); for (let k = 0; k < 3; k++) { const r = R.find((r) => r.left < x + w && r.right > x && r.top < y + h && r.bottom > y); if (!r) break; y = r.top < innerHeight / 2 ? r.bottom + 4 : r.top - h - 4; }   // ni encima de la instrucción, de «En pausa», de la cuenta o de un aviso
    if (arriba && y + h > py - 24) { x = px + 48 + w < innerWidth ? px + 48 : Math.max(6, px - 48 - w); y = Math.max(techo, py - h / 2); }   // abajo del dedo no se lee: al costado
    e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
  /** Hasta dónde baja la barra de arriba. */
  _techo() { return Math.max(...['.cuenta', '.arriba'].map((s) => this.$(s).getBoundingClientRect().bottom)); }
  /** Lo que queda a la vista entre la barra de arriba y los paneles, en píxeles: { x0, x1, y0, y1 }. */
  _libre() {
    if (this.sel.version !== this.vSel) { this.vSel = this.sel.version; this._panel(true); }   // el panel de lo que se acaba de elegir
    const w = innerWidth, h = innerHeight, m = { x0: 0, x1: w, y0: this._techo(), y1: h }, de = (s) => { const r = this.$(s).getBoundingClientRect(); return r.width && r.height ? r : null; };
    for (const s of ['.radar', '.ordenes', '.costado']) { const r = de(s); if (!r || r.height < 0.3 * h || r.width > 0.45 * w) continue; if (r.left + r.right < w) m.x0 = Math.max(m.x0, r.right); else m.x1 = Math.min(m.x1, r.left); }
    for (const s of ['.elegido', '.grupos', '.modo']) { const r = de(s); if (r && r.top > h * 0.3 && r.left < m.x1 && r.right > m.x0) m.y1 = Math.min(m.y1, r.top); } return m.y1 - m.y0 > 60 && m.x1 - m.x0 > 120 ? m : { x0: 0, x1: w, y0: 0, y1: h };
  }
  /** Corre la cámara para que lo que está en (px, py) quede en el medio de lo que se ve. */
  _centra(px, py) { const c = this.camara, l = this._libre(); c.mueve((px - (l.x0 + l.x1) / 2) * c.metrosPorPixel, ((py - (l.y0 + l.y1) / 2) * c.metrosPorPixel) / Math.sin(c.inclinacion)); }
  /** Lleva la vista a un lugar, dejándolo donde no lo tapa ningún panel: en un teléfono, el medio de la pantalla queda abajo del de los obreros. */
  lleva(x, z) { this.camara.va(x, z); this._centra(innerWidth / 2, innerHeight / 2); }
  /** Para empezar, con los dedos: que entre todo en lo que queda libre, de lo más cerca que se pueda. `L`: [{ x, z, r }]. */
  encuadra(L) {
    const c = this.camara, l = this._libre(), g = c.giro, m = (k) => L.reduce((s, p) => s + p[k], 0) / L.length, d = { x: -Math.cos(g), z: Math.sin(g) }, a = { x: Math.sin(g), z: Math.cos(g) }; c.va(m('x'), m('z'), { ya: true });
    for (let dist = c.dist; ; dist += 6) {
      c.va(c.foco.x, c.foco.z, { ya: true, dist }); const b = () => { const v = L.flatMap((p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => { const x = p.x + (d.x * i + a.x * j) * p.r, z = p.z + (d.z * i + a.z * j) * p.r; return c.pantalla(x, this.mapa.alto(x, z), z); })); return { x0: Math.min(...v.map((p) => p.x)), x1: Math.max(...v.map((p) => p.x)), y0: Math.min(...v.map((p) => p.y)), y1: Math.max(...v.map((p) => p.y)) }; };
      let q = b(); for (let k = 0; k < 3; k++) { this._centra((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2); c.va(c._meta.x, c._meta.z, { ya: true }); q = b(); }
      if ((q.x0 >= l.x0 && q.x1 <= l.x1 && q.y0 >= l.y0 && q.y1 <= l.y1) || c.dist < dist) return;   // si ni de lo más lejos entra, queda en el medio
    }
  }
  /** Lo que se apoya un momento sobre un campo o un pueblo sin nada en la mano: qué es, cuánto le queda y qué se puede hacer. */
  apoya(uno, campo, px, py, dt, mar = -1, cruce = '') {
    const P = this.P, k = uno >= 0 ? 'u' + uno : campo >= 0 ? 'c' + campo : mar >= 0 ? 'm' + mar : cruce ? 'x' + cruce : ''; if (k !== this.apoyo) { this.apoyo = k; this.tApoyo = 0; if (k === 'xsi') this.vioCruce = (this.vioCruce ?? 0) + 1; } if (!k || (this.tApoyo += dt) < 0.4) return this.rotulo(null); let t = null; const obr = this.sel.obreros().length > 0;
    if (uno < 0 && campo < 0 && mar >= 0) return this.rotulo(this._delMar(mar), px, py);
    if (uno < 0 && campo < 0 && cruce) return this.rotulo(cruce === 'no' ? `Del otro lado del agua: hacé un ${EDI.astillero.n} y tu tropa cruza sola` : this.vioCruce > 3 ? null : `Cruzan a flote: van despacio, no tiran y reciben ${MAR.mitad === 0.5 ? 'la mitad' : pc(MAR.mitad)} del daño`, px, py, cruce === 'no' ? 'ojo' : false);   // lo de cruzar se dice las primeras veces: después es ruido
    if (campo >= 0) t = this._delCampo(campo, obr);
    else if (this.yo >= 0 && P.bando[uno] === 1 - this.yo && this.sel.edificio < 0 && this.sel.n) t = noAlcanza(P, this.sel.ids, uno) || flojos(P, this.sel.ids, uno) || null;
    else if (F.lugar[P.tipo[uno]] && P.bando[uno] === 1 - this.yo) t = `${POR[TIPOS[P.tipo[uno]]].n}: hay ${P.suben[uno]} de ${F.entran[P.tipo[uno]]} adentro. ${this._pegale(uno)}`;
    else if (F.lugar[P.tipo[uno]]) t = this._delLugar(uno);
    else if (TIPOS[P.tipo[uno]] === 'pueblo') { const da = this.mapa.pueblos[P.pueblos.indexOf(uno)]?.da; t = `${puebloDe(P, this.mapa, uno)}: ${bajo(dicePueblo(P, this.yo < 0 && P.bando[uno] < 2 ? P.bando[uno] : Math.max(0, this.yo), da, uno)).replace(':', ',')}. ${this._deQuien(uno)}${P.mares?.length && this.yo >= 0 && descarga(P, this.yo, uno) ? ` Recibe lo que pescan tus ${POR.pesq.pl.toLowerCase()}.` : ''}`; }
    else if (this.yo >= 0 && this.sel.soloBarcos && F.muelle[P.tipo[uno]] && descarga(P, this.yo, uno)) t = `${di('Clic derecho', 'Tocalo')}: van al muelle. Quietos ahí, el ${EDI.astillero.n} los arregla`;
    else if (F.edif[P.tipo[uno]] && P.bando[uno] === 0 && obr && (P.obra[uno] < 1 || P.hp[uno] < P.hpMax[uno] - 0.5)) t = `${di('Clic derecho', 'Tocalo')}: ${P.obra[uno] < 1 ? 'levantar' : `reparar${enCalma(P, uno) ? `. Se puede en ${enCalma(P, uno)} s, si no le pegan` : ''}`}`;
    this.rotulo(t, px, py, uno >= 0 && this.yo >= 0 && P.bando[uno] === 1 - this.yo && this.sel.n > 0 ? 'ojo' : false);
  }
  /** Un lugar vacío o propio: qué da y cuántos de los elegidos entran. */
  _delLugar(id) {
    const P = this.P, f = POR[TIPOS[P.tipo[id]]], n = P.suben[id], hay = f.entran - n, van = this.sel.edificio < 0 ? pueden(P, 0, this.sel.lista()).length : 0, no = f.entran === n ? `Está complet${f.f ? 'a' : 'o'}: ${n} adentro` : n ? `${hay > 1 ? `Quedan ${hay} lugares` : 'Queda un lugar'} de ${f.entran}` : `Vací${f.f ? 'a' : 'o'}: entran ${f.entran}`;
    return `${f.n}. ${no}. ${van && hay ? `${di('Clic derecho', 'Tocala')}: ${F.zanja[P.tipo[id]] ? 'se meten' : 'entran'} ${Math.min(van, hay)}.` : `${f.hace}.`}`;
  }
  _pegale(id) { return F.zanja[this.P.tipo[id]] ? 'Lo que explota los saca.' : `La ${POR.art.n} le pega ${pc(OCUPA.art - 1)} más.`; }
  /** De quién es un pueblo y qué se puede hacer con él. Mirando una repetición, sólo de quién es: ver `_apoya`, en repetir.js. */
  _deQuien(id) { const P = this.P; return P.bando[id] === 0 ? 'Es tuyo.' : comoToma(P, 0, id, this.sel.edificio < 0 && this.sel.lista().some((i) => this.sel.pelea(i))) + '.'; }
  /** Un campo: cuánto le queda, para cuánto tiempo, quién lo trabaja y qué se puede hacer. De la Huerta, además, si está seca o cuándo se vuelve a sembrar. Al que sólo mira se le cuentan las de los dos, y sin decirle qué hacer. */
  _delCampo(j, obr) {
    const P = this.P, c = P.campos[j], s = c.huerta >= 0, mira = this.yo < 0, b = !mira ? 0 : s ? P.bando[c.huerta] : c.baja?.[0] >= 0 ? 0 : 1, g = c.g ?? 0, sin = !(c.baja?.[b] >= 0), t = dura(P, b, c), H = s ? suHuerta(P, P.bando[c.huerta]) : null, que = s ? H.n + (mira ? ` ${deEl(this.fac[b])}` : '') : CAMPO[c.clase].n, gente = `${g} de ${c.lug} obreros`, sigue = g >= c.lug ? ` Está complet${(s ? H.f : c.clase === 'veta') ? 'a' : 'o'}.` : obr ? ` ${di('Clic derecho', 'Tocalo')}: juntar.` : '';
    if (s && P.bando[c.huerta] !== b) return `${H.n} ajen${H.f ? 'a' : 'o'}.`; if (s && c.seca) return `${que}${mira ? ',' : ''} ${H.otra[4]}: con ${H.vale} de ${RECURSO['h']} se ${H.otra[1]} sol${H.f ? 'a' : 'o'}. ${gente}.${sigue}`; const n = Math.ceil(c.q), queda = `queda${n === 1 ? '' : 'n'} ${num(n)} de ${RECURSO[c.k]}`;
    if (sin && mira) return `${que}: ${queda}. Nadie tiene dónde descargar cerca.`;
    if (sin) { if (this.sinDonde?.j !== j || P.t - this.sinDonde.t > 2) this.sinDonde = { j, t: P.t, w: paraJuntar(P, 0, c) }; return `${que}: ${queda}. ${this.sinDonde.w}.`; }   // probar dónde entra un Depósito no es gratis: no en cada cuadro
    return `${que}: ${queda}${s || t < 300 ? (t < Infinity ? `, para ${minutos(t)}` : '') : ''}. ${gente}.${sigue}`;
  }
  /** Un campo de mar: cuánto le queda, para cuánto, cuántos pesqueros tiene y qué se puede hacer. */
  _delMar(j) {
    const P = this.P, c = P.mares[j], mira = this.yo < 0, b = Math.max(0, this.yo), n = Math.ceil(c.q), que = CAMPO[c.clase].n; if (n <= 0) return `${que}: no queda nada.`; const t = duraMar(P, b, c), pes = this.sel.pesqueros().length > 0;
    return `${que}: queda${n === 1 ? '' : 'n'} ${num(n)} de ${RECURSO[c.k]}${t < 300 ? `, para ${minutos(t)}` : ''}. ${c.g} de ${c.lug} ${POR.pesq.pl.toLowerCase()}.${mira ? '' : muelle(P, b, c.x, c.z) < 0 ? ` Para pescar hace falta un ${EDI.astillero.n}.` : c.g >= c.lug ? ' Está completo.' : pes ? ` ${di('Clic derecho', 'Tocalo')}: pescar.` : ''}`;
  }
  marcaObras() { this._panel(false); const e = this.$('.elegido'); e.classList.remove('brilla'); void e.offsetWidth; e.classList.add('brilla'); }
  yaPanel() { if (this.P) this._panel(false); }
  campana(si) {
    const P = this.P, hay = si ? cuantosObreros(P, 0) : 0, van = si ? refugio(P, 0) : 0, depo = si && this.sel.deClase('deposito').length;
    this.aviso('campana', !si ? 'Los obreros vuelven a lo suyo' : hay > van ? `Todos a resguardo: entran ${van} de ${hay}, el resto se queda al lado` : `Todos los obreros al ${EDI.centro.n}${depo ? ` y a ${depo > 1 ? 'los' : 'tu'} ${depo > 1 ? POR.deposito.pl : EDI.deposito.n}` : ''}`); this._aprieta();
  }
  /** Titila arriba lo que no alcanzó. */
  falta(ks) { for (const k of ks) { const e = this.$(`.rec[data-r=${k}]`); if (!e) continue; e.classList.remove('late'); void e.offsetWidth; e.classList.add('late'); clearTimeout(e._tLate); e._tLate = setTimeout(() => e.classList.remove('late'), 1400); } }   // en rojo un momento y no para siempre: si no, con la caja llena sigue pareciendo que falta
  grupoGuardado() { this.vGr = -1; }

  /* ---------- reloj */
  pausa(si = !this.pausada) { if (!this.P || this.termino || this.cierre || this.prueba) return; this.pausada = si; this._velocidad(); this.sonido?.ui?.('boton'); }
  velocidad(d) { if (!this.P || this.prueba) return; const i = VELOCIDAD.indexOf(this.vel) + d; if (VELOCIDAD[i]) { this.vel = VELOCIDAD[i]; this._velocidad(); this.sonido?.ui?.('boton'); this.aviso('velocidad', `Velocidad ×${num(this.vel * 10) / 10}`.replace('.', ',')); } }
  _velocidad() { this.raiz.classList.toggle('quieta', this.pausada); for (const b of this.raiz.querySelectorAll('.vel button')) b.setAttribute('aria-pressed', String(+b.dataset.v === this.vel)); const p = this.$('[data-a=pausa]'); p.innerHTML = icono(this.pausada ? 'sigue' : 'pausa'); p.setAttribute('aria-label', this.pausada ? 'Seguir' : 'Pausa'); p.setAttribute('aria-pressed', String(this.pausada)); }
  volumen(v) { this.aj.volumen = v; guarda.set('volumen', v); this.sonido?.volumen?.(v); this.cb.alVolumen?.(v); this.$('[data-a=sonido]').innerHTML = icono(v > 0 ? 'sonido' : 'mudo'); }
  menu() { if (!this.P || this.termino || this.cierre) return; if (this.prueba) return this._hace('inicio'); this.enMenu = true; this.$('[data-v=menu] .nota').hidden = true; this._ajustes(); this._ventana('menu'); }
  teclas() { this.antesTeclas = this.raiz.dataset.ventana; if (this.P) this.enMenu = true; this._ventana('teclas'); }
  /** Dejar una partida con base muestra antes cómo venía cada uno. */
  _deja() { this.enMenu = false; this._final(true); }
  _cierra() { const v = this.raiz.dataset.ventana; if (v === 'teclas' && this.antesTeclas) { this._ventana(this.antesTeclas); this.antesTeclas = null; return; } if (v === 'menu' || v === 'teclas') { this.enMenu = false; this._ventana(null); } }
  _ajustes() { const v = { ...this.aj, calidad: this.op.calidad, vel: this.vel }; for (const s of this.raiz.querySelectorAll('[data-v=menu] [data-op]')) for (const b of s.querySelectorAll('[data-v]')) b.setAttribute('aria-checked', String(b.dataset.v === String(v[s.dataset.op]))); this.$('.volumen').value = this.aj.volumen; }
  _tecla(e) { if (!this.abierto) return; if (e.key === 'Escape' || (e.key === 'F1' && this.raiz.dataset.ventana === 'teclas')) { e.preventDefault(); e.stopImmediatePropagation(); this._cierra(); } }

  _botones() {
    this.raiz.addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea')) e.preventDefault(); });
    this.raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; if (!this.abierto) b.blur();   // si queda con foco, Espacio lo volvería a apretar
      if (b.dataset.q) { const antes = this._recien(b, e.timeStamp); return antes === undefined ? this.entrada?.accion(b.dataset.q, e.shiftKey) : antes === 'centro' || antes === 'obrero' ? this.entrada?.accion(antes, e.shiftKey) : undefined; }   // dos toques en «Centro» son dos veces «Centro», aunque el primero ya haya cambiado los botones
      if (b.dataset.sale) return this.entrada?.sale(+b.dataset.sale); if (b.classList.contains('lugar') && b.dataset.sale === '') return;
      if (b.dataset.repone) return this.entrada?.repone(+b.dataset.repone);
      if (b.dataset.k) return this.sel.edificio >= 0 ? this.entrada?.produce(b.dataset.k, e.shiftKey ? 5 : 1) : this.entrada?.construye(b.dataset.k);
      if (b.dataset.n) { if (b.dataset.hay) this.entrada?.cancela(this.sel.edificio, +b.dataset.n); return; } if (b.dataset.edif) return this.sel.pon([+b.dataset.edif]);
      if (b.dataset.a2) return this.entrada?.trueca(b.dataset.de, b.dataset.a2, e.shiftKey ? 5 : 1); if (b.dataset.paso) return this.guia?.va(b.dataset.paso);   // por a2 y no por `de`: los pueblos también llevan `de`, que es su dueño
      if (b.dataset.p) { const p = this.P.pueblos[+b.dataset.p]; return this.camara.va(this.P.x[p], this.P.z[p]); }
      if (b.dataset.g) return e.shiftKey ? this.entrada?.engrosa(+b.dataset.g) : this.entrada?.llama(+b.dataset.g);
      if (b.dataset.t) return this._tarjeta(+b.dataset.t, e.shiftKey || e.ctrlKey || e.metaKey);
      const op = b.closest('[data-op]')?.dataset.op;
      if (op) {
        const v = b.dataset.v; this.sonido?.ui?.('boton'); if (op === 'vel') { this.vel = +v; if (this.pausada && !this.enMenu) this.pausada = false; if (this.enMenu) this._ajustes(); return this._velocidad(); }
        if (op in this.aj) { this.aj[op] = v; guarda.set(op, v); if (op === 'consejos') this.consejos?.apaga(v === 'no'); return this._ajustes(); }
        if (op === 'bando' || op === 'rival') elige(this.op, op, v); else
        this.op[op] = op === 'tamano' || op === 'nivel' || op === 'propio' ? +v : v; if (op === 'nivel') guarda.set('computadora', v); if (op === 'calidad') { guarda.set(op, v); this.$('[data-v=menu] .nota').hidden = !(this.cb.alCalidad?.(v) && this.P); } if (op === 'bando') this.cb.alBando?.(v); if (op === 'mapa') this.cb.alMapa?.(v); if (this.raiz.dataset.ventana === 'menu') this._ajustes(); else this._opciones(); return;
      }
      const a = b.dataset.a; if (a) this._hace(a);
    });
    const de = (o) => o?.closest?.('[data-globo]') ?? null; this.raiz.addEventListener('mouseover', (e) => this._globo(de(e.target))); this.raiz.addEventListener('mouseout', (e) => { if (!de(e.relatedTarget)) this._globo(null); });
    this.$('.volumen').addEventListener('input', (e) => this.volumen(+e.target.value));
  }
  _hace(a) {
    if (this.raiz.dataset.ventana === 'celular') guarda.set('gestos', 'ya'); if (a === 'partida' || a === 'prueba' || a === 'mirar') return this._empieza(a); if (a === 'otra' || a === 'otronivel') { this.op.nivel = a === 'otra' ? this.jugado ?? this.op.nivel : this.ofrece; if (a === 'otronivel') guarda.set('computadora', this.ofrece); return this._empieza(this.ultima ?? 'partida'); }
    if (a === 'pausa') return this.pausa(); if (a === 'menu') return this.menu(); if (a === 'teclas') return this.teclas(); if (a === 'cierra') return this._cierra();
    if (a === 'sonido') return this.volumen(this.aj.volumen > 0 ? 0 : 0.7); if (a === 'pc') return this._ventana('inicio');
    if (a === 'guia') { this.guia?.cierra(); this.guia = null; return; } if (a === 'cierraconsejo') return this.consejos?.cierra(); if (a === 'hazconsejo') return this.consejos?.hace(); if (a === 'sinconsejos') { this.aj.consejos = 'no'; guarda.set('consejos', 'no'); return this.consejos?.apaga(true); }
    if (a === 'inicio' && this.base && this.P && !this.termino && this.enMenu) return this._deja(); if (a === 'inicio') { this.cb.alInicio?.(); return this.inicio(); } if (a === 'copiar') return this._copia(); if (a === 'completa') return this._completa();
  }
  /** Adentro de un marco el navegador puede negarla: se avisa y se sigue. */
  async _completa() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { this.aviso('completa', `Acá no se puede${di(': probá con F11', '')}`); } }
  _tarjeta(t, saca) { const s = this.sel, v = s.porTipo().get(t) ?? []; if (saca) s.saca(v); else s.pon(v); this.sonido?.ui?.('elige'); }

  /* ---------- cada cuadro */
  actualiza(dt) {
    if (!this.P) return; this.reloj += dt; const P = this.P, s = this.sel;
    if (s.version !== this.vSel) { this.vSel = s.version; this._panel(true); } if ((this.tMedio -= dt) <= 0) { this.tMedio = 0.12; this._panel(false); if (this.base) this._cuentas(); if (this.eGlobo) this._globo(this.eGlobo); }
    if ((this.tLento -= dt) <= 0) { this.tLento = 0.25; this._arriba(); this._vence(); if (this.base) this._pueblos(); } if (this.guia) { this.guia.actualiza(dt); if (this.guia.cerrada) this.guia = null; } if (!P.fin) this.consejos?.actualiza(dt); this.radar.actualiza(dt); this.propio?.actualiza(dt);
    if (this.perdidas && this.reloj - this.perdidas.t > 1.2) { const p = this.perdidas; this.perdidas = null; this.aviso('perdida', perdiste(p.n, this.P.conLey ? this.fac[this.yo] : undefined), p.x, p.z); this.propio?.comenta('perdida'); }
    if (this.prueba) { this.prueba.actualiza(); const f = this.prueba.falta; if (f !== this.fPrueba) { this.fPrueba = f; this.$('.probando b').textContent = this.prueba.t < 0 ? 'Calentando' : `Faltan ${f} s`; } if (this.prueba.listo) this._resultado(); return; }
    if (P.fin && !this.termino) this._cierre(dt);
  }
  /** Se terminó. El campo sigue andando para que se vea cómo cae lo último (main.js lleva la cámara) y recién después sale el cartel. Un clic o una tecla lo adelanta. */
  _cierre(dt) {
    if (!this.cierre) { this.cierre = { t: 0, dura: this.P.fin.por === 'centro' ? CAE : CIERRA }; this.tFin = this.P.t; pon(this.$('.hora'), 't', mmss(this.tFin)); this.pausada = false; this._velocidad(); this.entrada?.olvida?.(); this.entrada?._modo?.(null); this.rotulo(null); this._globo(null); this.consejos?._saca(); return; }
    const c = this.cierre; c.t += dt; this.$('.mirando').hidden = c.t < SORDO || c.dura < CAE; if (c.t >= c.dura || c.ya) this._final();
  }
  /** Mientras se mira el final, nada de lo que se toque llega a la partida ni al cartel: el clic entero (apretar, soltar y lo que el navegador saca de ahí) se queda acá, y lo mismo la tecla hasta que se suelta. */
  _adelanta(e) {
    const c = this.cierre, tecla = e.type.startsWith('key'); if (tecla && this.traga && e.code === this.traga) { if (e.type === 'keyup') this.traga = null; else if (!e.repeat) { this.traga = null; if (!c) return; } if (this.traga || e.type === 'keyup') { e.preventDefault(); e.stopImmediatePropagation(); return; } }
    if (!c) return; if (tecla && (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(e.key))) return;
    e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); if (c.t < SORDO) { if (e.type === 'keydown') this.traga = e.code; return; }
    if (e.type === 'keydown') { this.traga = e.code; c.ya = true; } else if (e.type === 'mousedown') c.baja = true; else if (e.type === 'mouseup' && c.baja) setTimeout(() => { c.ya = true; });   // después del clic que sale de este soltar
  }
  _vence() { const libre = this.base && this.yo >= 0 && this.lista.find((a) => a.clase === 'sintrabajo'); if (libre && !this.sel.libres().length) this._quita(libre);   // ya se los mandó a algo, quizás en pausa: el aviso no puede decir otra cosa que el número de arriba
    const ya = performance.now(), va = ya - (this.tV ?? ya); this.tV = ya; if (!this.factor) for (const a of this.lista) if (!CORTOS.has(a.clase)) a.t += va;   // en pausa, lo que pasó en el campo se queda a la vista
    for (const a of [...this.lista]) if (ya - a.t > (CORTOS.has(a.clase) ? 2400 : LEVES.has(a.clase) ? 3600 : a.clase === 'etapa' ? 9000 : Math.max(5200, a.e.textContent.length * 90))) this._quita(a); }
  _arriba() {
    if (!this.base) { const c = this._cuenta(); [0, 1].forEach((b) => { const n = c[b].reduce((a, x) => a + x, 0), t = this.empezo[b].reduce((a, x) => a + x, 0) || 1, e = this.$(b ? '.suyo' : '.mio'); pon(e.querySelector('b'), 't', String(n)); pon(e.querySelector('i'), 'width', Math.round((n / t) * 100) + '%'); }); }
    if (!this.termino && !this.cierre) { const h = this.$('.hora'), a = this.base && this.P.pueblos.length ? this.propio?.tregua() || abrenEn(this.P).replace('en', 'abren') : ''; pon(h, 't', mmss(this.P.t)); if ((h.dataset.abren ?? '') !== a) { if (a) h.dataset.abren = a; else delete h.dataset.abren; } }   // al lado de los pueblos, cuánto falta para que se puedan tomar
    const f = this.$('.cps'); f.hidden = this.aj.cps !== 'si' && !this.prueba; if (!f.hidden) pon(f, 't', `${Math.round(this.motor?.medida?.fps ?? 0)} fps`);
  }
  /** La barra de la base: lo que hay, quién lo junta, cuánta gente, la etapa y los que están de brazos cruzados. */
  _cuentas() {
    const P = this.P, b = Math.max(0, this.yo), eco = P.eco[b], q = { c: 0, h: 0, l: 0 }, m = { c: 0, h: 0, l: 0 }; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.oficio[i] === 1) { const k = P.campos[P.campoDe_[i]]?.k; if (k) q[k]++; } else if (P.oficio[i] === 6) { const k = P.mares[P.marDe[i]]?.k; if (k) { q[k]++; m[k]++; } } } this.juntan = q; this.pescan = m;   // el que pesca también junta: va en la misma cuenta, y aparte para decirlo
    for (const k of ['c', 'h', 'l']) { const e = this.$(`.rec[data-r=${k}]`); pon(e.querySelector('b'), 't', num(Math.floor(eco.r[k] + 1e-6))); pon(e.querySelector('small'), 't', String(q[k])); e.classList.toggle('nadie', !q[k]); }
    const g = this.$('.rec.gente'); pon(g.querySelector('b'), 't', `${eco.pob}/${eco.cupo}`); g.classList.toggle('lleno', eco.pob >= eco.cupo && eco.cupo < eco.techo);
    const n = this.sel.libres().length, l = this.$('.libres'); pon(l.querySelector('b'), 't', String(n)); l.classList.toggle('hay', n > 0); const nb = this.sel.botesLibres().length, dice = ociosos(n - nb, nb) || plu(0, '', 'obreros sin trabajo'); if (l.getAttribute('aria-label') !== dice) l.setAttribute('aria-label', dice);
    const e = this.$('.etapa'); pon(e.querySelector('small'), 't', `Etapa ${eco.et}`); pon(e.querySelector('b'), 't', ETAPAS[eco.et].n); let f = 0; for (const i of P.edis[b]) { const c = P.cola[i]?.[0]; if (c?.k === 'etapa') f = c.t / (c.T || 1); } pon(e.querySelector('i'), 'width', (f * 100).toFixed(1) + '%');
    const h = this.sel.n ? (this.sel.edificio >= 0 ? (F.lugar[P.tipo[this.sel.edificio]] ? 'lugar' : F.entran[P.tipo[this.sel.edificio]] ? 'casa' : F.arco[P.tipo[this.sel.edificio]] && !F.fijo[P.tipo[this.sel.edificio]] ? 'torre' : 'edificio') : this.sel.soloObreros ? 'obreros' : this.sel.soloBarcos && this.sel.pesqueros().length === this.sel.n ? 'barcos' : 'tropa') : 'nada'; if (h !== this.quienes || this.conDedos !== conDedos()) this._botonera(h); this._aprieta();
    if (h === 'edificio' || h === 'torre' || h === 'casa') { const i = this.sel.edificio, t = P.tipo[i], saca = P.obra[i] >= 1 && (P.conLey ? sacaDe(P, b, i).some((k) => UNI[k]) : FICHA.some((f) => f.de === TIPOS[t])), cola = this.sel.edificios.some((x) => P.cola[x]?.length); for (const [q_, si] of [['mover', saca], ['quitar', cola], ['demoler', TIPOS[t] !== 'pueblo']]) { const o = this.$(`.ordenes [data-q=${q_}]`), v = String(!si); if (o && o.getAttribute('aria-disabled') !== v) o.setAttribute('aria-disabled', v); }
      const o = this.$('.ordenes [data-q=demoler]'), obra = P.obra[i] < 1; if (o) { pon(o.querySelector('span'), 't', obra ? 'Desarmar' : ORDEN.demoler[0]); const g = `t:${obra ? desarma(P, i).largo : ORDEN.demoler[2]}`; if (o.dataset.globo !== g) o.dataset.globo = g; } }
  }
  _botonera(h) {
    const q = () => [...this.$('.ordenes').children].map((b) => b.dataset.q), antes = q(); this.quienes = h; this.conDedos = conDedos(); this.raiz.classList.toggle('tactil', this.conDedos); this.$('.ordenes').innerHTML = botonera(h, this.P && !conMiedo(this.P, Math.max(0, this.yo)) ? 'campana' : ''); this._aprieta();
    if (antes.length) this.cambio = { t: performance.now(), antes, ya: q() };
  }
  /** Si se toca seguido en el mismo lugar y en el medio cambió el botón, cuál era el de antes. `t`: cuándo fue el toque (el del suceso: en un teléfono lento se atiende tarde). */
  _recien(b, t) {
    const c = this.cambio, u = this.ultimo, k = b.parentElement === this.$('.ordenes') ? [...b.parentElement.children].indexOf(b) : -1; this.ultimo = { k, t };
    if (!c || k < 0 || u?.k !== k || t - u.t > RECIEN || c.t < u.t || c.antes[k] === c.ya[k]) return undefined; c.t = Math.max(t, performance.now()); return c.antes[k] ?? '';   // si sigue tocando ahí, sigue siendo para ése
  }
  /** Los pueblos con su dueño y, si alguien los tiene todos, la cuenta. */
  _pueblos(nuevo) {
    const P = this.P, c = this.$('.pueblos'); if (nuevo) c.innerHTML = VECINOS.map((p) => `<button type="button" data-p="${p}" data-globo="pueblo:${p}" aria-label="${this.mapa.pueblos[p]?.n ?? ''}"><i><u></u></i>${recurso(this.mapa.pueblos[p]?.da ?? 'c')}</button>`).join('');
    for (const e of c.children) { const i = P.pueblos[+e.dataset.p], b = P.bando[i], de = deQuien(b, this.yo), t = b === 2 ? P.toma[i] ?? 0 : 0; if (e.dataset.de !== de) e.dataset.de = de; const q = t > 0 ? deQuien(P.tomaDe[i], this.yo) : ''; if (e.dataset.toma !== q) e.dataset.toma = q; pon(e.querySelector('u'), 'height', Math.round(t * 100) + '%'); }
    const d = this.termino ? null : dominio(P), m = this.$('.dominio'); m.hidden = !d; if (!d) return; m.dataset.fac = this.fac[d.de]; m.classList.toggle('mal', d.de !== this.yo); pon(m.querySelector('span'), 't', textoDominio(d)); pon(m.querySelector('i'), 'width', d.antes ? '0%' : ((1 - d.falta / DOMINIO.aguante) * 100).toFixed(1) + '%');
  }

  /** El cartel que explica: arriba de lo que está abajo y al revés. Con los dedos no hay: el navegador cree que el mouse quedó donde se tocó, y se quedaba abierto tapando el campo. */
  _globo(e) {
    const g = this.$('.globo'); if (conDedos()) e = null; this.eGlobo = e?.isConnected && e.dataset.globo ? e : null; const t = this.eGlobo && this._explica(e.dataset.globo); if (!t) { g.hidden = true; return; } pon(g, 'h', t); g.hidden = false;
    const r = e.getBoundingClientRect(), w = g.offsetWidth, h = g.offsetHeight, x = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)), arr = r.top > innerHeight / 2, placa = arr ? Math.min(r.top, ...[...this.raiz.querySelectorAll('.abajo .pz')].map((p) => p.getBoundingClientRect()).filter((p) => p.width && p.top < r.bottom && p.left < x + w && p.right > x).map((p) => p.top)) : 0;   // arriba de las placas enteras que pise: si no, tapa la cola o los otros botones
    g.style.transform = `translate(${Math.round(x)}px,${Math.round(arr ? Math.max(6, placa - h - 8) : r.bottom + 8)}px)`;
  }
  _explica(q) {
    const i = q.indexOf(':'), que = i < 0 ? q : q.slice(0, i), v = q.slice(i + 1); if (que === 't') return `<p>${v}</p>`; const P = this.P; if (!P?.eco) return ''; const b = Math.max(0, this.yo), eco = P.eco[b];
    if (que === 'k') return this.panel.ayuda(v); if (que === 'cola') { const c = P.cola[this.sel.edificio]?.[+v]; return c ? `<p><b>${nombre(c.k, eco, this.panel.suyas)}</b>${c.va ? '' : `, tarda ${mmss(c.T)}`}. Clic: cancelar, y vuelven ${montos(c.$, this.panel.suyas)}.</p>` : ''; }
    if (que === 'r') { const n = this.juntan?.[v] ?? 0, lo = v === 'l' ? 'lo' : 'la'; const p = this.pescan?.[v] ?? 0, o = n - p; return `<h3>${RECURSO[v][0].toUpperCase() + RECURSO[v].slice(1)}</h3><p>Entran <b>${num(eco.entra[v])}</b> por minuto.<br>${o ? plu(o, `obrero ${lo} junta`, `obreros ${lo} juntan`) : p ? '' : `Nadie ${lo} junta`}${p ? `${o ? ', y ' : ''}${plu(p, `${o ? '' : 'Un '}pesquero ${lo} trae del mar`, `pesqueros ${lo} traen del mar`).replace(/^1 Un /, 'Un ')}` : ''}.${entraSolo(P, b, v) ? `<br><b>${num(entraSolo(P, b, v))}</b> por minuto entran solos.` : ''}${v === 'h' && eco.siembras ? `<br>${volver(suHuerta(P, b))} ya se llevó <b>${num(eco.siembras * suHuerta(P, b).vale)}</b>.` : ''}</p>`; }
    if (que === 'gente') return `<h3>Gente ${eco.pob} de ${eco.cupo}</h3><p>${eco.cupo >= eco.techo ? 'Es el tope' : `Cada ${EDI.vivienda.n} suma ${EDI.vivienda.pob} y cada ${EDI.centro.n} ${EDI.centro.pob}, hasta ${eco.techo}`}.${eco.techo < TECHO ? ` Con ${letras(CENTROS.tope)} ${POR.centro.pl} el tope sube a ${TECHO}.` : ''}${this.mapa?.agua ? ` Los ${POR.pesq.pl.toLowerCase()} no ocupan lugar, y van hasta ${letras(UNI.pesq.tope)}; los barcos de guerra, sí.` : ''}</p>`;
    if (que === 'muda') { const U = UNI.aer, n = this.sel.lista().filter((i) => TIPOS[P.tipo[i]] === 'at').length; return `<h3>${n > 1 ? `Volver ${n} antiaéreos` : 'Volverlo antiaéreo'}</h3><p>${montos(P.cuesta(b, 'aer'), this.panel.suyas)} por cada uno. Tarda ${U.t}\u00a0s, quieto y sin tirar, y no vuelve atrás.</p><p>Pasa a romper ${POR.nav.pl} desde ${U.ran}\u00a0m. A los de tierra casi no les hace nada.</p>`; }
    if (que === 'grupo') return `<p><b>Grupo ${v}</b>. Clic, o la tecla <kbd>${v}</kbd>: elegirlo. Dos veces: ir hasta ahí.</p><p>Con Mayús: sumarle lo elegido.</p>`;
    if (que === 'libres') return `<p>${this.sel.libres().length ? `${this.sel.botesLibres().length ? `${ociosos(this.sel.libres().length - this.sel.botesLibres().length, this.sel.botesLibres().length)}. ` : 'Están sin trabajo. '}Clic: el próximo. Con Mayús, todos juntos.` : `${sinObreros(P, b) || 'Todos tus obreros están trabajando'}.`} <kbd>O</kbd></p>`;
    if (que === 'etapa') { const otra = P.eco[1 - b].et, v2 = abreEn(P, b, eco.et + 1); return `<h3>${ETAPAS[eco.et].n}</h3><p>${eco.et < ETAPAS.length - 1 ? `Sigue ${ETAPAS[eco.et + 1].n}, y abre ${lista(v2)}.${fuerzaDe(eco.et + 1) ? ` Tu tropa pasa a pegar y aguantar ${pc(fuerzaDe(eco.et + 1))} más que al principio.` : ''} Se pasa en el ${EDI.centro.n}.` : `Es la última etapa${fuerzaDe(eco.et) ? `: tu tropa pega y aguanta ${pc(fuerzaDe(eco.et))} más que al principio` : ''}.`}</p><p>${BANDO[this.fac[1 - b]].n}: ${ETAPAS[otra].n}.</p>${lasDos(P, b)}`; }
    if (que === 'pueblo') { const m = this.mapa.pueblos[+v], de = P.bando[P.pueblos[+v]]; return `<h3>${m.n}</h3><p>${de === 2 ? 'De nadie' : de === b ? 'Es tuyo' : `Es ${deEl(this.fac[de])}`}. ${dicePueblo(P, b, m.da, P.pueblos[+v])}.</p><p>${de === b ? '' : comoToma(P, b, P.pueblos[+v]) + '. '}Desde los ${mmss(DOMINIO.desde)}, el que aguanta los ${letras(this.P.pueblos.length)} ${mmss(DOMINIO.aguante)} seguidos gana.</p>`; }
    if (que === 'trueque') return `<p>Das <b>${TRUEQUE.da}</b> de ${RECURSO[v[0]]} y recibís <b>${recibe(P, b)}</b> de ${RECURSO[v[1]]}.${eco.r[v[0]] < TRUEQUE.da ? ` <span class="mal">No te alcanza.</span>` : ' Con Mayús, cinco veces.'}</p>`; return '';
  }

  /** Panel del medio. `todo`: cambió lo elegido y se rehace; si no, sólo se refrescan los números. */
  _panel(todo) { if (todo) this._grupos(); this.panel.pinta(todo); if (todo && this.base) this._cuentas(); }
  _grupos() { const s = this.sel, P = this.P, v = []; for (let k = 1; k <= 10; k++) { const n = k % 10, g = s.grupo(n); if (g.length) { const m = [...s.porTipo(g)].sort((a, b) => b[1].length - a[1].length)[0][0], ig = g.length === s.n && g.every((i) => s.ids.has(i)); v.push(`<button type="button" data-g="${n}" data-globo="grupo:${n}" aria-pressed="${ig}"><kbd>${n}</kbd>${figura(FICHA[m].clave, this.fac[0], null, P.conLey ? this.fac[0] : undefined)}${g.length}</button>`); } } if ((s.n > 1 || s.pelea([...s.ids][0] ?? 0)) && s.n && s.bando >= 0 && s.cualGrupo() < 0 && s.numeroLibre() >= 0) v.push(`<button type="button" class="mas" data-q="grupo" data-globo="t:Hace un grupo con lo elegido. Después lo llama su número.">+ Grupo <kbd>${this.entrada?.propio?.tecla('w') ? 'Y' : 'W'}</kbd></button>`); const h = v.join(''); if (h !== this.hGr) { this.hGr = h; this.$('.grupos').innerHTML = h; } }

  /* ---------- cierres */
  _final(dejo = false) {
    const conBase = this.$('.hoja.fin'); this.$('.hoja.simple').hidden = this.base; conBase.hidden = !this.base; this.$('[data-v=final]').classList.toggle('grandota', this.base); this.cierre = null; this.$('.mirando').hidden = true; this._ofrece(dejo); if (this.base) return this._finalBase(dejo);
    this.termino = true; const P = this.P, gana = P.fin?.gana, mirar = this.modoJuego === 'mirar', dura = mmss(this.tFin ?? P.t), q = this._cuenta(), v = this.$('[data-v=final]'), suma = (a) => a.reduce((x, y) => x + y, 0);
    const bien = gana === 0; v.dataset.gana = mirar ? 'no' : bien ? 'si' : gana === 1 ? 'mal' : 'no'; v.querySelector('h1').textContent = mirar ? (gana == null || gana < 0 ? 'Empate' : `Ganó ${BANDO[this.fac[gana]].el}`) : bien ? 'Victoria' : gana === 1 ? 'Derrota' : 'Empate';
    const [yo, el_] = this.empezo.map(suma), qy = suma(q[0]), qe = suma(q[1]); v.querySelector('.res').textContent = mirar ? `Duró ${dura}.` : bien ? (qy > yo * 0.8 ? `En ${dura} y casi sin despeinarte.` : qy > yo * 0.25 ? `Costó, pero ${lugarDe(this.mapa).el} es tuy${lugarDe(this.mapa).f ? 'a' : 'o'}. ${dura}.` : `Por un pelo. ${dura}.`) : gana === 1 ? (qe < el_ * 0.3 ? `Se la hiciste difícil hasta el final. ${dura}.` : `Duró ${dura}. Probá avanzar con ${di('A', '«Avanzar»')} y no mandar a la gente de a poco.`) : `Nadie quedó en pie. ${dura}.`;
    v.querySelector('table').innerHTML = `<thead><tr><th></th>${[0, 1].map((b) => `<th>${ESCUDO[this.fac[b]]}${BANDO[this.fac[b]].n}</th>`).join('')}</tr></thead><tbody>${FICHA.map((f, t) => (this.empezo[0][t] + this.empezo[1][t] ? `<tr><th>${f.pl}</th>${[0, 1].map((b) => `<td><b>${q[b][t]}</b> de ${this.empezo[b][t]}</td>`).join('')}</tr>` : '')).join('')}<tr class="tot"><th>En pie</th><td><b>${qy}</b> de ${yo}</td><td><b>${qe}</b> de ${el_}</td></tr></tbody>`;
    v.querySelector('.lema').textContent = mirar || (gana !== 0 && gana !== 1) ? '' : frase(this.fac[0], bien ? 'victoria' : 'derrota', null, P.conLey);
    let m = null; for (const x of this.matadores.values()) if ((mirar || x.bando === 0) && (!m || x.n > m.n)) m = x; v.querySelector('.brava').textContent = m ? `La unidad más brava, con ${plu(m.n, 'baja', 'bajas')}: ${conApodo(this.fac[m.bando], FICHA[m.tipo].clave)}.` : '';
    this._ventana('final'); this.sonido?.ui?.(mirar || bien ? 'gana' : 'pierde');
  }
  /** En qué nivel se jugó, y cuál se ofrece: al que perdió, el de abajo, que es lo primero que hay que tener a mano; al que ganó, el de arriba. */
  _ofrece(dejo) {
    const n = this.jugado ?? this.op.nivel, mia = this.modoJuego === 'partida', gana = dejo ? null : this.P.fin?.gana, o = !mia ? 0 : gana === 1 ? n - 1 : gana === 0 ? n + 1 : 0, si = !!NIVELES[o], v = this.$('[data-v=final]'); this.ofrece = si ? o : null; if (gana === 0 && mia && this.base) guarda.set('ganada', Math.max(n, +guarda.get('ganada', 0)));
    for (const h of v.querySelectorAll('.hoja')) { const t = h.querySelector('.nivel'), b = h.querySelector('[data-a=otronivel]'), otra = h.querySelector('[data-a=otra]'), baja = si && gana === 1; t.hidden = !mia; t.innerHTML = `Computadora en <b>${NIVELES[n] ?? ''}</b>`; b.hidden = !si; b.textContent = si ? `${gana === 1 ? 'Probar' : 'Subir a'}${gana === 1 ? ' en' : ''} ${NIVELES[o]}` : ''; otra.textContent = mia && si ? `Otra vez en ${NIVELES[n]}` : 'Otra vez'; b.classList.toggle('foco', baja); b.classList.toggle('alt', !baja); otra.classList.toggle('foco', !baja); otra.classList.toggle('alt', baja); }
  }
  _finalBase(dejo) {
    this.termino = true; const P = this.P, gana = P.fin?.gana, v = this.$('[data-v=final]'), bien = !dejo && gana === 0, mal = !dejo && gana === 1, h = v.querySelector('.fin'), x = (c) => h.querySelector(c); v.dataset.gana = bien ? 'si' : mal ? 'mal' : 'no';
    x('h1').textContent = bien ? 'Victoria' : mal ? 'Derrota' : dejo ? 'Hasta acá' : 'Empate'; x('.lema').textContent = bien || mal ? frase(this.fac[0], bien ? 'victoria' : 'derrota', null, P.conLey) : ''; x('.res').textContent = [porque(P, this.fac, dejo, dejo ? P.t : this.tFin ?? P.t), consejo(P)].filter(Boolean).join(' ');
    x('.cuentas').innerHTML = armaFinal(P, this.fac, dejo, this.hitos); atiende(x('.cuentas'), P, this.fac); this.rotulo(null); this._globo(null); this.$('.dominio').hidden = true; this._ventana('final'); this.sonido?.ui?.(bien ? 'gana' : mal ? 'pierde' : 'boton');
  }
  _resultado() {
    const r = this.prueba, c = r.cuentas(), v = this.$('[data-v=resultado]'), n = (x) => Math.round(x); this.termino = true; const cal = { baja: 'Baja', media: 'Media', alta: 'Alta' }[this.op.calidad];
    v.querySelector('.grande').innerHTML = `<div><b>${n(c.promedio)}</b>cuadros por segundo</div><div><b>${n(c.lento)}</b>en el 1 % más lento</div>`;
    v.querySelector('.res').textContent = c.lento >= 50 ? 'Va sobrada: podés subir la calidad.' : c.promedio >= 50 ? 'Anda fluida, con algún tironcito.' : c.promedio >= 30 ? 'Se puede jugar. Con menos calidad va a ir mejor.' : 'Va justa. Probá con calidad baja y ejércitos más chicos.';
    v.querySelector('textarea').value = r.texto({ calidad: cal, nucleo: this.msNucleo }); v.querySelector('[data-a=copiar]').textContent = 'Copiar'; this.$('.probando b').textContent = ''; this.prueba = null; this._ventana('resultado');
  }
  async _copia() {
    const t = this.$('[data-v=resultado] textarea'), b = this.$('[data-a=copiar]'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch { /* queda elegido para copiar a mano */ } }
    b.textContent = ok ? 'Copiado' : `Ya está marcado: ${di('Ctrl + C', 'tocalo y poné Copiar')}`;
  }
}

const tecla = (t) => t.split('|').map((x) => `<kbd>${x}</kbd>`).join(' o ');
const armazon = () => `<style>${TONOS}</style>
<div class="cuenta">${['c', 'h', 'l'].map((k) => `<div class="rec" data-r="${k}" data-globo="r:${k}">${recurso(k)}<b>0</b><small>0</small></div>`).join('')}<div class="rec gente" data-globo="gente">${icono('gente')}<b>0/0</b></div><button type="button" class="libres" data-q="obrero" data-globo="libres">${icono('libre')}<b>0</b></button></div>
<div class="arriba">
  <button type="button" class="etapa" data-q="centro" data-globo="etapa"><span class="esc"></span><span><small></small><b></b></span><i></i></button>
  <div class="fuerza mio"><span class="esc"></span><div><small></small><u><i></i></u></div><b>0</b></div>
  <div class="hora" role="timer">0:00</div>
  <div class="fuerza suyo"><b>0</b><div><small></small><u><i></i></u></div><span class="esc"></span></div>
  <div class="pueblos"></div>
</div>
<div class="mandos"><span class="cps" hidden></span><div class="seg vel" data-op="vel" role="group" aria-label="Velocidad"><button type="button" data-v="0.5">×0,5</button><button type="button" data-v="1">×1</button><button type="button" data-v="2">×2</button></div><button type="button" class="ib" data-a="pausa" data-globo="t:Pausa: podés mirar y dar órdenes. <kbd>P</kbd>"></button><button type="button" class="ib" data-a="sonido" aria-label="Sonido" data-globo="t:Sonido"></button><button type="button" class="ib" data-a="completa" aria-label="Pantalla completa" data-globo="t:Pantalla completa">${icono('completa')}</button><button type="button" class="ib" data-a="teclas" aria-label="Teclas" data-globo="t:Todas las teclas. <kbd>F1</kbd>">${icono('teclas')}</button><button type="button" class="ib" data-a="menu" aria-label="Menú" data-globo="t:Menú. <kbd>Esc</kbd>">${icono('menu')}</button></div>
<div class="centro"><p class="enpausa"><b>En pausa</b> <span class="que">Podés mirar y dar órdenes.</span> <span class="pc"><kbd>P</kbd> sigue.</span><button type="button" class="dedo" data-a="pausa">Seguir</button></p><p class="probando"><span>Prueba de rendimiento</span> <b></b><button type="button" data-a="inicio">Cancelar</button></p><p class="dominio" hidden><span></span><i></i></p><div class="avisos" role="status"></div></div>
<p class="mirando" hidden><span class="pc">Un clic o una tecla</span><span class="dedo">Tocá la pantalla</span>: ver cómo le fue a cada uno</p>
<div class="costado"><aside class="guia" hidden></aside><aside class="consejo" role="status" hidden></aside></div>
<div class="abajo">
  <div class="pz radar"><canvas aria-label="Radar del campo"></canvas></div>
  <div class="medio"><p class="modo" hidden></p><p class="dice" aria-live="off"></p><div class="grupos"></div><div class="pz elegido"></div></div>
  <div class="pz ordenes">${botonera('tropa')}</div>
</div>
<div class="globo" role="tooltip" hidden></div><div class="rotulo" hidden></div>

<div class="velo" data-v="celular" hidden><div class="hoja chica"><h2>Es para PC, con mouse y teclado</h2><button type="button" class="btn foco" data-a="pc">Seguir igual</button><button type="button" class="btn alt" data-a="mirar">Mirar una batalla</button></div></div>
<div class="velo lado" data-v="inicio" hidden><div class="hoja con">
  <h1>Magallanes<span>desde arriba</span></h1>
  <div class="juegos" role="radiogroup" aria-label="A qué se juega" data-op="juego"><button type="button" role="radio" data-v="base"><b>Partida</b><span>Juntar, crecer y pelear</span></button><button type="button" role="radio" data-v="arenero"><b>Pelea suelta</b><span>Tropa contra tropa, sin base</span></button></div>
  ${eleccion()}
  <p class="reglas de-base">Los dos arrancan iguales: un ${EDI.centro.n}, ${OBREROS} obreros y ${CAJA.suelta.c} de comida${CAJA.suelta.c === CAJA.suelta.h ? ' y de chatarra' : ` y ${CAJA.suelta.h} de chatarra`}. Gana el que deja al otro sin ${POR.centro.pl}, o el que, desde los ${mmss(DOMINIO.desde)}, aguanta todos los pueblos ${Math.round(DOMINIO.aguante / 60)} minutos.</p>
  <div class="de-arenero"><dl><dt>Por bando</dt><dd>${seg('tamano', TAMANOS.map((n) => [n, n]), 16, 'Unidades por bando')}</dd></dl><div class="tropa"></div></div>
  <dl class="ops"><dt>Campo</dt><dd class="larga">${seg('mapa', LUGARES.map((k) => [k, LUGAR[k].n]), DE_SIEMPRE, 'En qué campo se juega')}</dd><dd class="larga donde" aria-live="polite"></dd><dt>Computadora</dt><dd>${seg('nivel', [1, 2, 3].map((n) => [n, NIVELES[n]]), 1, 'Nivel de la computadora')}</dd><dt>Calidad</dt><dd>${seg('calidad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], 'media', 'Calidad del dibujo')}</dd></dl>
  <button type="button" class="btn foco" data-a="partida">A la batalla</button>
  <div class="fila"><button type="button" class="btn alt" data-a="teclas" data-pc>Teclas</button><button type="button" class="btn alt dedo" data-a="mirar">Mirar una batalla</button><button type="button" class="btn alt" data-a="prueba">Prueba de rendimiento</button></div>
  <p class="nota">La prueba mide tu <span class="pc">PC</span><span class="dedo">teléfono</span>: ${DURA_PRUEBA} segundos con ${2 * TAMANO_PRUEBA} unidades, más de las que tiene una batalla.</p>
</div></div>

<div class="velo" data-v="carga" hidden><div class="hoja chica carga"><h2>Magallanes desde arriba</h2><p>Preparando el campo</p><u><i></i></u><p class="nota" hidden>Hace rato que no baja nada. Podés esperar, o volver y probar otra vez.</p><button type="button" class="btn alt" data-a="inicio" hidden>Volver</button></div></div>

<div class="velo" data-v="menu" hidden><div class="hoja chica"><h2>Menú</h2>
  <dl><dt>Calidad</dt><dd>${seg('calidad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], 'media', 'Calidad del dibujo')}</dd><dt class="dedo vel">Velocidad</dt><dd class="dedo vel">${seg('vel', VELOCIDAD.map((v) => [v, `×${String(v).replace('.', ',')}`]), 1, 'Velocidad de la partida')}</dd><dt>Volumen</dt><dd><input type="range" class="volumen" min="0" max="1" step="0.05" aria-label="Volumen"></dd><dt class="pc">Mover con el borde</dt><dd class="pc">${seg('borde', [['si', 'Sí'], ['no', 'No']], 'si', 'Mover la cámara con el borde de la pantalla')}</dd><dt class="pc">Dos dedos o rueda fina</dt><dd class="pc">${seg('dedos', [['auto', 'Mueve'], ['acerca', 'Acerca']], 'auto', 'Qué hacen dos dedos en el trackpad')}</dd><dt>Guía del principio</dt><dd>${seg('guia', [['si', 'Sí'], ['no', 'No']], 'si', 'Mostrar la guía al empezar una partida')}</dd><dt>Consejos</dt><dd>${seg('consejos', [['si', 'Sí'], ['no', 'No']], 'si', 'Mostrar consejos durante la partida')}</dd><dt>Cuadros por segundo</dt><dd>${seg('cps', [['si', 'Ver'], ['no', 'No']], 'no', 'Mostrar cuadros por segundo')}</dd></dl><p class="nota" hidden>Los bordes suaves y las texturas del campo cambian en la próxima batalla.</p>
  <button type="button" class="btn foco" data-a="cierra">Seguir</button><div class="fila"><button type="button" class="btn alt" data-a="teclas" data-pc>Teclas</button><button type="button" class="btn alt" data-a="inicio">Dejar la batalla</button></div></div></div>

<div class="velo" data-v="teclas" hidden><div class="hoja ancha"><h2>Teclas</h2><div class="cols">${TECLAS.map((c) => `<div>${c.map(([t, v]) => `<section${t === 'El mar' ? ' data-mar' : ''}><h3>${t}</h3><table>${v.map(([k, d]) => `<tr><td>${tecla(k)}</td><td>${d}</td></tr>`).join('')}</table></section>`).join('')}</div>`).join('')}</div>
  <p class="nota">WASD no mueve la cámara a propósito: A es avanzar y S es parar, y una orden equivocada en plena pelea sale cara. Con las flechas o el borde de la pantalla la otra mano queda libre para mandar.</p><button type="button" class="btn foco" data-a="cierra">Listo</button></div></div>

<div class="velo" data-v="final" hidden><div class="hoja simple"><h1></h1><p class="lema"></p><p class="res"></p><p class="nivel"></p><table></table><p class="brava"></p><button type="button" class="btn foco" data-a="otra">Otra vez</button><button type="button" class="btn" data-a="otronivel" hidden></button><div class="fila"><button type="button" class="btn alt" data-a="inicio">Cambiar ejércitos</button></div></div><div class="hoja fin" hidden><header><h1></h1><div><p class="lema"></p><p class="res"></p><p class="nivel"></p></div></header><div class="cuentas"></div><div class="fila"><button type="button" class="btn alt" data-a="inicio">Volver al inicio</button><button type="button" class="btn foco" data-a="otra">Otra vez</button><button type="button" class="btn" data-a="otronivel" hidden></button></div></div></div>
<div class="velo" data-v="resultado" hidden><div class="hoja media"><h2>Prueba de rendimiento</h2><div class="grande"></div><p class="res"></p><textarea readonly rows="12" aria-label="Resultado para copiar"></textarea><button type="button" class="btn foco" data-a="copiar">Copiar</button><div class="fila"><button type="button" class="btn alt" data-a="prueba">Repetir</button><button type="button" class="btn alt" data-a="inicio">Volver al inicio</button></div></div></div>
`;
