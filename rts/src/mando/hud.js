/**
 * Todo lo que se ve encima del campo: inicio, barra de arriba, avisos, radar, panel de selección, botones, menú, prueba de rendimiento y final.
 *
 * Cómo lo usa main.js:
 *   const hud = new Hud(document.getElementById('hud'), { alEmpezar(op), alInicio(), alCalidad(c), alVolumen(v), sugiere() });
 *   //   alCalidad devuelve true si algo queda para la próxima batalla · sugiere: la calidad de la primera vez, según la placa
 *   hud.inicio();                                   // pantalla de inicio; el campo se puede ir viendo atrás
 *   // alEmpezar recibe { modo: 'partida'|'prueba'|'mirar', tamano, bando, rival, nivel (1 a 3), calidad, ejercito: {fus, at, exp, tan} }
 *   //   partida: el bando 1 lo maneja la computadora · prueba y mirar: los dos, y Seleccion va con { bando: -1 }
 *   hud.carga(0.4, 'Trayendo tanques');             // 0 a 1; hud.carga(null) la cierra
 *   hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada });   // con los ejércitos ya puestos
 *   // en cada cuadro, con dt de verdad:
 *   acumulado += dt * hud.factor;                   // 0 en pausa, 0,5, 1 o 2
 *   for (const e of P.eventos) hud.evento(e);       // antes de vaciarlos
 *   entrada.actualiza(dt); hud.actualiza(dt);       // el final lo descubre solo, por P.fin
 *   hud.desconecta();                               // antes de tirar la partida (alInicio o alEmpezar otra vez)
 * Opcional: hud.msNucleo = ms por paso, y sale en el texto de la prueba.
 */
import { icono, ESCUDO } from './iconos.js';
import { TIPOS } from '../nucleo/datos.js';
import { frase } from '../vista/son/frases.js';
import { FICHA, BANDO, LUGARES, reparto, TAMANOS } from './fichas.js';
import { Radar } from './radar.js';
import { Rendimiento } from './rendimiento.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const plu = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const guarda = { get(k, d) { try { return localStorage.getItem('mag2100.rts.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mag2100.rts.' + k, v); } catch { /* sin almacenamiento */ } } };
const VELOCIDAD = [0.5, 1, 2], CELULAR = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

const ORDENES = [
  ['avanzar', 'Avanzar', 'A', 'Va hasta donde hagas clic y le tira a lo que se cruce'], ['mover', 'Mover', 'M', 'Va sin frenar a pelear. Es lo mismo que el clic derecho'], ['parar', 'Parar', 'S', 'Frena y olvida las órdenes que tenía'], ['guardia', 'Guardia', 'G', 'Se queda en el lugar y tira a lo que se acerque'],
  ['dispersar', 'Dispersar', 'X', 'Se abre, para que una explosión no agarre a todos'], ['todas', 'Todos', 'Q', 'Elige toda la tropa de pelea'], ['aviso', 'Aviso', 'Espacio', 'Va al último aviso'], ['ejercito', 'Ejército', 'Inicio', 'Vuelve a tu tropa'],
];
const AVISO = {
  atacan: ['Atacan a tu tropa', 'aviso', 'mal'], nohaypaso: ['Por ahí no hay paso', 'nohaypaso', 'ambar'], galon: ['Subió de grado', 'galon', 'ambar'], elegi: ['Primero elegí tropa', 'todas', 'ambar'], perdida: ['', 'perdida', 'mal'],
};
const TECLAS = [
  ['Elegir', [['Clic', 'una unidad'], ['Arrastrar', 'una caja: toma sólo lo tuyo'], ['Doble clic|Ctrl + clic', 'todas las de ese tipo a la vista'], ['Mayús + clic', 'suma o saca'], ['Q', 'toda la tropa de pelea'], ['Ctrl + 1…9|Mayús + 1…9', 'guarda un grupo'], ['1…9', 'lo llama; dos veces, va hasta ahí']]],
  ['Mandar', [['Clic derecho', 'mover, o atacar si hay un enemigo'], ['Derecho y arrastrar', 'formar en línea'], ['A, después clic', 'avanzar tirando'], ['M, después clic', 'mover, sin botón derecho'], ['S', 'parar'], ['G', 'guardia en el lugar'], ['X', 'dispersarse'], ['Mayús', 'suma la orden a la cola y muestra el recorrido']]],
  ['Cámara', [['Flechas|Borde de pantalla', 'moverla'], ['Botón del medio|Alt + arrastrar', 'agarrar el campo'], ['Rueda|+ y −', 'acercar hacia el cursor'], ['Dos dedos|Pellizco', 'mover y acercar en un trackpad'], ['Espacio', 'ir al último aviso'], ['Inicio|H', 'volver a tu tropa']]],
  ['Partida', [['P', 'pausa: podés dar órdenes igual'], [', y .', 'más lento y más rápido'], ['Esc', 'soltar la orden, la selección, y al final el menú'], ['F1', 'esta ayuda']]],
];
const retrato = (fac, foto) => `style="background-image:url(img/${fac}.webp);background-position:${(foto * 100) / (LUGARES - 1)}% 50%"`;
const seg = (k, ops, v, rot) => `<div class="seg" role="radiogroup" aria-label="${rot}" data-op="${k}">${ops.map(([a, b]) => `<button type="button" role="radio" data-v="${a}" aria-checked="${String(a) === String(v)}">${b}</button>`).join('')}</div>`;

export class Hud {
  constructor(raiz, cb = {}) {
    this.raiz = raiz; this.cb = cb; this.vel = 1; this.pausada = false; this.lista = []; this.lugares = []; this.reloj = 0;
    this.op = { tamano: TAMANOS.includes(+guarda.get('tamano')) ? +guarda.get('tamano') : 16, bando: guarda.get('bando', 'EFE'), nivel: +guarda.get('nivel', 2), calidad: guarda.get('calidad') ?? cb.sugiere?.() ?? 'media' };
    this.aj = { borde: guarda.get('borde', 'si'), dedos: guarda.get('dedos', 'auto'), cps: guarda.get('cps', 'no'), volumen: +guarda.get('volumen', 0.7) };
    raiz.className = 'hud'; raiz.innerHTML = armazon(); this.$ = (s) => raiz.querySelector(s); this._botones();
    window.addEventListener('keydown', (e) => this._tecla(e)); document.addEventListener('visibilitychange', () => { if (document.hidden && this.P && this.modoJuego === 'partida' && !this.pausada) this.pausa(true); });
  }
  /** Lo que multiplica al reloj de la partida. */
  get factor() { return !this.P || this.pausada || this.enMenu || this.termino ? 0 : this.vel; }
  /** Hay una ventana encima: el campo no recibe teclas. */
  get abierto() { return this.raiz.dataset.ventana ? true : false; }
  ajuste(k) { return k === 'borde' && this.prueba ? 'no' : this.aj[k]; }

  /* ---------- pantallas */
  _ventana(n) { if (n) this.raiz.dataset.ventana = n; else delete this.raiz.dataset.ventana; for (const v of this.raiz.querySelectorAll('.velo')) v.hidden = v.dataset.v !== n; if (n) this.raiz.querySelector(`.velo[data-v="${n}"] .foco`)?.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
  inicio() { this.desconecta(); this.raiz.dataset.estado = 'inicio'; this.carga(null); this._opciones(); this._ventana(CELULAR() && !this.sinAviso ? 'celular' : 'inicio'); }
  carga(f, texto = '') {
    if (f == null) { if (this.raiz.dataset.ventana === 'carga') this._ventana(null); return; }
    if (this.raiz.dataset.ventana !== 'carga') this._ventana('carga'); this.$('.carga i').style.width = Math.round(f * 100) + '%'; if (texto) this.$('.carga p').textContent = texto;
  }
  /** Falló la carga: lo dice en la misma ventana y ofrece volver a intentar. */
  falla(texto) { this.carga(0, texto); const h = this.$('.carga'); h.querySelector('u').hidden = true; if (h.querySelector('.btn')) return; const b = el('<button type="button" class="btn foco">Volver a cargar</button>'); b.onclick = () => location.reload(); h.append(b); }
  _opciones() {
    const o = this.op, r = reparto(o.tamano);
    for (const s of this.raiz.querySelectorAll('[data-v=inicio] [data-op]')) for (const b of s.querySelectorAll('[data-v]')) b.setAttribute('aria-checked', String(b.dataset.v === String(o[s.dataset.op])));
    this.$('.tropa').innerHTML = [['fus', r.fus], ['at', r.at], ['exp', r.exp], ['tan', r.tan]].map(([k, n]) => { const f = FICHA.find((x) => x.clave === k); return `<span><i class="foto" ${retrato(o.bando, f.foto)}></i><b>${n}</b> ${(n === 1 ? f.n : f.pl).toLowerCase()}</span>`; }).join('');
  }
  _empieza(modo) {
    const o = this.op, prueba = modo === 'prueba'; this.ultima = modo; for (const k of ['tamano', 'bando', 'nivel', 'calidad']) guarda.set(k, o[k]);
    const tamano = prueba ? 100 : o.tamano; this.carga(0, 'Preparando el campo');
    this.cb.alEmpezar?.({ modo, tamano, bando: o.bando, rival: o.bando === 'EFE' ? 'ASC' : 'EFE', nivel: prueba ? 2 : o.nivel, calidad: o.calidad, ejercito: reparto(tamano) });
  }

  /* ---------- partida */
  conecta(j) {
    this.desconecta(); Object.assign(this, { P: j.P, mapa: j.mapa, camara: j.camara, sel: j.seleccion, motor: j.motor, sonido: j.sonido, entrada: j.entrada, marcas: j.marcas });
    this.modoJuego = this.ultima ?? 'partida'; this.vel = 1; this.pausada = this.enMenu = this.termino = false; this.vSel = this.vGr = -1; this.lista = []; this.lugares = []; this.perdidas = null; this.matadores = new Map(); this.reloj = this.tLento = this.tMedio = 0;
    this.fac = [0, 1].map((b) => this.P.bandos?.[b]?.fac ?? (b === 0 ? this.op.bando : this.op.bando === 'EFE' ? 'ASC' : 'EFE')); this.empezo = this._cuenta();
    this.raiz.dataset.estado = 'juego'; this.raiz.dataset.juego = this.modoJuego; this._ventana(null);
    [0, 1].forEach((b) => { const e = this.$(b ? '.suyo' : '.mio'); e.dataset.fac = this.fac[b]; e.querySelector('.esc').innerHTML = ESCUDO[this.fac[b]]; e.querySelector('small').textContent = BANDO[this.fac[b]].n; });
    this.$('.avisos').innerHTML = ''; this.$('.dice').textContent = ''; this.modo(null); this._velocidad(); this.volumen(this.aj.volumen);
    this.radar = new Radar(this.$('.radar canvas'), { P: this.P, mapa: this.mapa, camara: this.camara, seleccion: this.sel, entrada: this.entrada });
    this.prueba = this.modoJuego === 'prueba' ? new Rendimiento({ P: this.P, camara: this.camara, motor: this.motor }) : null; this._arriba(); this._panel(true);
  }
  desconecta() { this.radar?.suelta(); this.prueba?.suelta(); this.radar = this.P = this.prueba = null; clearTimeout(this.tFin); this.tEspera = false; }
  _cuenta() { const v = [FICHA.map(() => 0), FICHA.map(() => 0)], P = this.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && v[P.bando[i]]) v[P.bando[i]][P.tipo[i]]++; return v; }

  /** Un evento del núcleo. */
  evento(e) {
    if (!this.P) return; const yo = this.modoJuego === 'partida' ? 0 : -1;
    if (e.q === 'muere') {
      const tipo = typeof e.tipo === 'string' ? TIPOS.indexOf(e.tipo) : e.tipo; if (e.por >= 0) { const m = this.matadores.get(e.por); if (m) m.n++; else if (e.por < this.P.vivo.length) this.matadores.set(e.por, { n: 1, tipo: this.P.tipo[e.por], bando: this.P.bando[e.por] }); }
      if (e.bando === yo) { this.radar?.destello(e.x, e.z, '#ffc53d'); const p = (this.perdidas ??= { t: this.reloj, n: FICHA.map(() => 0), x: e.x, z: e.z }); p.n[tipo]++; p.x = e.x; p.z = e.z; } this.sel?.murio(e.id);
    } else if (e.q === 'aviso' && e.bando === yo) {
      if (e.clase === 'atacan') { this.radar?.destello(e.x, e.z); this.aviso('atacan', null, e.x, e.z); } else if (e.clase === 'nohaypaso') this.aviso('nohaypaso', null, e.x, e.z);
    } else if (e.q === 'galon' && this.P.bando[e.id] === yo) this.aviso('galon', `${FICHA[this.P.tipo[e.id]].n}: subió de grado`, this.P.x[e.id], this.P.z[e.id]);
  }
  /** Cartelito arriba al centro. Los repetidos no se apilan: renuevan el que está. */
  aviso(clase, texto, x, z) {
    const [t0, ic, tono] = AVISO[clase] ?? [clase, 'aviso', 'ambar'], t = texto ?? t0, caja = this.$('.avisos'), ya = performance.now(); if (x != null && clase !== 'galon') { const u = this.lugares[0]; if (!u || Math.hypot(u.x - x, u.z - z) > 45) this.lugares.unshift({ x, z }); else Object.assign(u, { x, z }); this.lugares.length = Math.min(4, this.lugares.length); this.turno = 0; }
    let a = this.lista.find((o) => o.clase === clase && (clase !== 'atacan' || Math.hypot(o.x - x, o.z - z) < 70));
    if (a) { a.t = ya; a.x = x; a.z = z; a.e.querySelector('span').textContent = t; if (clase !== 'elegi') return; a.e.classList.remove('late'); void a.e.offsetWidth; a.e.classList.add('late'); return; }
    a = { clase, x, z, t: ya, e: el(`<button type="button" class="aviso ${tono}">${icono(ic)}<span></span></button>`) }; a.e.querySelector('span').textContent = t; a.e.onclick = () => { if (a.x != null) this.camara.va(a.x, a.z); a.e.blur(); };
    this.lista.push(a); caja.append(a.e); while (this.lista.length > 3) this.lista.shift().e.remove(); if (clase === 'perdida') this.sonido?.ui?.('perdida');   // el resto de los avisos los hace sonar sonido.evento
  }
  /** Espacio: el último lugar; si se aprieta de nuevo enseguida, el anterior. */
  ultimoAviso() { if (!this.lugares.length) return null; const ya = performance.now(); this.turno = ya - (this.tAviso ?? -1e9) < 1600 ? ((this.turno ?? 0) + 1) % this.lugares.length : 0; this.tAviso = ya; return this.lugares[this.turno]; }

  /** Respuesta escrita de la tropa: habla el tipo que más hay. */
  dice(q, ids) {
    if (!ids?.length || !this.P) return; const [t, v] = [...this.sel.porTipo(ids)].sort((a, b) => b[1].length - a[1].length)[0], fac = this.fac[this.P.bando[v[0]]], f = FICHA[t], w = frase(fac, q, f.clave); if (!w) return;
    const e = this.$('.dice'); e.innerHTML = `<b>${BANDO[fac].apodo[f.clave] ?? f.n}</b> ${w}`; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va');
  }
  /** Orden que espera un clic en el campo (A o M), o null. */
  modo(q) { const m = this.$('.modo'); m.hidden = !q; m.dataset.q = q ?? ''; if (q) m.innerHTML = `<b>${q === 'mover' ? 'Mover' : 'Avanzar'}</b> Clic en el destino. Esc cancela.`; for (const b of this.raiz.querySelectorAll('.ordenes button')) b.setAttribute('aria-pressed', String(b.dataset.q === q)); }
  grupoGuardado() { this.vGr = -1; }

  /* ---------- reloj */
  pausa(si = !this.pausada) { if (!this.P || this.termino || this.prueba) return; this.pausada = si; this._velocidad(); this.sonido?.ui?.('boton'); }
  velocidad(d) { if (!this.P || this.prueba) return; const i = VELOCIDAD.indexOf(this.vel) + d; if (VELOCIDAD[i]) { this.vel = VELOCIDAD[i]; this._velocidad(); this.sonido?.ui?.('boton'); } }
  _velocidad() { this.raiz.classList.toggle('quieta', this.pausada); for (const b of this.raiz.querySelectorAll('.vel button')) b.setAttribute('aria-pressed', String(+b.dataset.v === this.vel)); const p = this.$('[data-a=pausa]'); p.innerHTML = icono(this.pausada ? 'sigue' : 'pausa'); p.setAttribute('aria-label', this.pausada ? 'Seguir' : 'Pausa'); p.setAttribute('aria-pressed', String(this.pausada)); }
  volumen(v) { this.aj.volumen = v; guarda.set('volumen', v); this.sonido?.volumen?.(v); this.cb.alVolumen?.(v); this.$('[data-a=sonido]').innerHTML = icono(v > 0 ? 'sonido' : 'mudo'); }
  menu() { if (!this.P || this.termino) return; if (this.prueba) return this._hace('inicio'); this.enMenu = true; this.$('[data-v=menu] .nota').hidden = true; this._ajustes(); this._ventana('menu'); }
  teclas() { this.antesTeclas = this.raiz.dataset.ventana; if (this.P) this.enMenu = true; this._ventana('teclas'); }
  _cierra() { const v = this.raiz.dataset.ventana; if (v === 'teclas' && this.antesTeclas) { this._ventana(this.antesTeclas); this.antesTeclas = null; return; } if (v === 'menu' || v === 'teclas') { this.enMenu = false; this._ventana(null); } }
  _ajustes() { const v = { ...this.aj, calidad: this.op.calidad }; for (const s of this.raiz.querySelectorAll('[data-v=menu] [data-op]')) for (const b of s.querySelectorAll('[data-v]')) b.setAttribute('aria-checked', String(b.dataset.v === String(v[s.dataset.op]))); this.$('.volumen').value = this.aj.volumen; }
  _tecla(e) { if (!this.abierto) return; if (e.key === 'Escape' || (e.key === 'F1' && this.raiz.dataset.ventana === 'teclas')) { e.preventDefault(); e.stopImmediatePropagation(); this._cierra(); } }

  _botones() {
    this.raiz.addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea')) e.preventDefault(); });
    this.raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; if (!this.abierto) b.blur();   // si queda con foco, Espacio lo volvería a apretar
      if (b.dataset.q) return this.entrada?.accion(b.dataset.q, e.shiftKey);
      if (b.dataset.g) return this.entrada?.llama(+b.dataset.g);
      if (b.dataset.t) return this._tarjeta(+b.dataset.t, e.shiftKey || e.ctrlKey || e.metaKey);
      const op = b.closest('[data-op]')?.dataset.op;
      if (op) {
        const v = b.dataset.v; this.sonido?.ui?.('boton'); if (op === 'vel') { this.vel = +v; if (this.pausada) this.pausada = false; return this._velocidad(); }
        if (op in this.aj) { this.aj[op] = v; guarda.set(op, v); return this._ajustes(); }
        this.op[op] = op === 'tamano' || op === 'nivel' ? +v : v; if (op === 'calidad') { guarda.set(op, v); this.$('[data-v=menu] .nota').hidden = !(this.cb.alCalidad?.(v) && this.P); } if (op === 'bando') this.cb.alBando?.(v); if (this.raiz.dataset.ventana === 'menu') this._ajustes(); else this._opciones(); return;
      }
      const a = b.dataset.a; if (a) this._hace(a);
    });
    this.$('.volumen').addEventListener('input', (e) => this.volumen(+e.target.value));
  }
  _hace(a) {
    if (a === 'partida' || a === 'prueba' || a === 'mirar') return this._empieza(a); if (a === 'otra') return this._empieza(this.ultima ?? 'partida');
    if (a === 'pausa') return this.pausa(); if (a === 'menu') return this.menu(); if (a === 'teclas') return this.teclas(); if (a === 'cierra') return this._cierra();
    if (a === 'sonido') return this.volumen(this.aj.volumen > 0 ? 0 : 0.7); if (a === 'pc') { this.sinAviso = true; return this._ventana('inicio'); }
    if (a === 'inicio') { this.cb.alInicio?.(); return this.inicio(); } if (a === 'copiar') return this._copia(); if (a === 'completa') return this._completa();
  }
  /** Adentro de un marco el navegador puede negarla: se avisa y se sigue. */
  async _completa() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { this.aviso('completa', 'Acá no se puede: probá con F11'); } }
  _tarjeta(t, saca) { const s = this.sel, v = s.porTipo().get(t) ?? []; if (saca) s.saca(v); else s.pon(v); this.sonido?.ui?.('elige'); }

  /* ---------- cada cuadro */
  actualiza(dt) {
    if (!this.P) return; this.reloj += dt; const P = this.P, s = this.sel;
    if (s.version !== this.vSel) { this.vSel = s.version; this._panel(true); } if ((this.tMedio -= dt) <= 0) { this.tMedio = 0.12; this._panel(false); }
    if ((this.tLento -= dt) <= 0) { this.tLento = 0.25; this._arriba(); this._vence(); } this.radar.actualiza(dt);
    if (this.perdidas && this.reloj - this.perdidas.t > 1.2) { const p = this.perdidas, q = p.n.map((n, t) => (n ? plu(n, FICHA[t].n.toLowerCase(), FICHA[t].pl.toLowerCase()) : 0)).filter(Boolean); this.perdidas = null; this.aviso('perdida', `Perdiste ${q.length > 1 ? q.slice(0, -1).join(', ') + ' y ' + q.at(-1) : q[0]}`, p.x, p.z); }
    if (this.prueba) { this.prueba.actualiza(); const f = this.prueba.falta; if (f !== this.fPrueba) { this.fPrueba = f; this.$('.probando b').textContent = this.prueba.t < 0 ? 'Calentando' : `Faltan ${f} s`; } if (this.prueba.listo) this._resultado(); return; }
    if (P.fin && !this.termino && !this.tEspera) { this.tEspera = true; this.tFin = setTimeout(() => { this.tEspera = false; if (this.P === P) this._final(); }, 1700); }
  }
  _vence() { const ya = performance.now(); for (const a of [...this.lista]) if (ya - a.t > (a.clase === 'elegi' ? 1800 : 5200)) { a.e.remove(); this.lista.splice(this.lista.indexOf(a), 1); } }
  _pon(e, k, v) { if (e['_' + k] !== v) { e['_' + k] = v; if (k === 't') e.textContent = v; else e.style.setProperty(k, v); } }
  _arriba() {
    const c = this._cuenta(); [0, 1].forEach((b) => { const n = c[b].reduce((a, x) => a + x, 0), t = this.empezo[b].reduce((a, x) => a + x, 0) || 1, e = this.$(b ? '.suyo' : '.mio'); this._pon(e.querySelector('b'), 't', String(n)); this._pon(e.querySelector('i'), 'width', Math.round((n / t) * 100) + '%'); });
    if (!this.termino) this._pon(this.$('.hora'), 't', mmss(this.P.t)); const f = this.$('.cps'); f.hidden = this.aj.cps !== 'si' && !this.prueba; if (!f.hidden) this._pon(f, 't', `${Math.round(this.motor?.medida?.fps ?? 0)} fps`);
  }

  /** Panel del medio. `todo`: cambió lo elegido y se rehace; si no, sólo se refrescan los números. */
  _panel(todo) {
    const P = this.P, s = this.sel, p = this.$('.elegido'), n = s.n; if (n) this.yaEligio = true; const uno = n === 1 ? [...s.ids][0] : n === 0 ? s.mira : -1;
    if (todo) {
      this._grupos(); p.dataset.n = uno >= 0 ? 'uno' : n ? 'varios' : 'nada';
      if (uno >= 0) {
        const f = FICHA[P.tipo[uno]], fac = this.fac[P.bando[uno]]; p.classList.toggle('ajena', P.bando[uno] !== 0);
        p.innerHTML = `<i class="foto" ${retrato(fac, f.foto)}></i><div class="ficha"><h2>${f.n}${BANDO[fac].apodo[f.clave] ? ` <em>${BANDO[fac].apodo[f.clave]}</em>` : ''}</h2><div class="vida"><i></i></div><p class="num"></p><p class="cifras"><span>Daño <b>${f.dmg}</b></span><span>Alcance <b>${f.ran} m</b></span><span>Velocidad <b>${String(f.v).replace('.', ',')}</b></span></p><p class="contra">Le gana a: ${f.gana}<br>Le teme a: ${f.pierde}</p></div>`;
      } else if (n) {
        p.classList.remove('ajena'); const v = [...s.porTipo()]; p.innerHTML = `<div class="tarjetas">${v.map(([t, ids]) => `<button type="button" class="tarjeta" data-t="${t}" title="Clic: quedarse sólo con ${FICHA[t].pl.toLowerCase()}. Con Mayús: sacarlos."><i class="foto" ${retrato(this.fac[Math.max(0, s.bando)], FICHA[t].foto)}></i><b>${ids.length}</b><span>${ids.length === 1 ? FICHA[t].n : FICHA[t].pl}</span><canvas></canvas></button>`).join('')}</div><p class="total"><b>${n}</b> elegidos</p>`;
      } else { p.classList.remove('ajena'); p.innerHTML = this.yaEligio && this.modoJuego !== 'mirar' ? '' : `<p class="pista">${this.modoJuego === 'mirar' ? 'Pelean dos computadoras. Tocá una unidad para ver cómo está.' : 'Arrastrá una caja sobre tu tropa, o apretá <kbd>Q</kbd> para elegirlos a todos.'}</p>`; }
    }
    if (uno >= 0 && P.vivo[uno]) { const f = P.hp[uno] / P.hpMax[uno], g = ['', ', veterano', ', de élite'][P.galon[uno]] ?? '', e = P.estado[uno] === 2 ? 'Peleando' : P.estado[uno] === 1 ? 'En marcha' : P.ord[uno] === 4 ? 'De guardia' : 'Quieto', v = p.querySelector('.vida i'); this._pon(v, 'width', (f * 100).toFixed(1) + '%'); this._pon(v, '--v', tono(f)); this._pon(p.querySelector('.num'), 't', `${Math.ceil(P.hp[uno])} de ${Math.round(P.hpMax[uno])} de vida · ${e}${g}`); } else if (n > 1) for (const b of p.querySelectorAll('.tarjeta')) censo(b.querySelector('canvas'), P, s.porTipo().get(+b.dataset.t) ?? []);
  }
  _grupos() { const s = this.sel, v = []; for (let k = 1; k <= 10; k++) { const n = k % 10, g = s.grupo(n); if (g.length) { const m = [...s.porTipo(g)].sort((a, b) => b[1].length - a[1].length)[0][0], ig = g.length === s.n && g.every((i) => s.ids.has(i)); v.push(`<button type="button" data-g="${n}" aria-pressed="${ig}"><kbd>${n}</kbd><i class="foto" ${retrato(this.fac[0], FICHA[m].foto)}></i>${g.length}</button>`); } } const h = v.join(''); if (h !== this.hGr) { this.hGr = h; this.$('.grupos').innerHTML = h; } }

  /* ---------- cierres */
  _final() {
    this.termino = true; const P = this.P, gana = P.fin?.gana, mirar = this.modoJuego === 'mirar', q = this._cuenta(), v = this.$('[data-v=final]'), suma = (a) => a.reduce((x, y) => x + y, 0);
    const bien = gana === 0; v.dataset.gana = mirar ? 'no' : bien ? 'si' : gana === 1 ? 'mal' : 'no'; v.querySelector('h1').textContent = mirar ? (gana == null || gana < 0 ? 'Empate' : `Ganó ${this.fac[gana] === 'EFE' ? 'el Imperio' : 'la Comuna'}`) : bien ? 'Victoria' : gana === 1 ? 'Derrota' : 'Empate';
    const [yo, el_] = this.empezo.map(suma), qy = suma(q[0]), qe = suma(q[1]); v.querySelector('.res').textContent = mirar ? `Duró ${mmss(P.t)}.` : bien ? (qy > yo * 0.8 ? `En ${mmss(P.t)} y casi sin despeinarte.` : qy > yo * 0.25 ? `Costó, pero la Estepa es tuya. ${mmss(P.t)}.` : `Por un pelo. ${mmss(P.t)}.`) : gana === 1 ? (qe < el_ * 0.3 ? `Se la hiciste difícil hasta el final. ${mmss(P.t)}.` : `Duró ${mmss(P.t)}. Probá avanzar con A y no mandar a la gente de a poco.`) : `Nadie quedó en pie. ${mmss(P.t)}.`;
    v.querySelector('table').innerHTML = `<thead><tr><th></th>${[0, 1].map((b) => `<th>${ESCUDO[this.fac[b]]}${BANDO[this.fac[b]].n}</th>`).join('')}</tr></thead><tbody>${FICHA.map((f, t) => (this.empezo[0][t] + this.empezo[1][t] ? `<tr><th>${f.pl}</th>${[0, 1].map((b) => `<td><b>${q[b][t]}</b> de ${this.empezo[b][t]}</td>`).join('')}</tr>` : '')).join('')}<tr class="tot"><th>En pie</th><td><b>${qy}</b> de ${yo}</td><td><b>${qe}</b> de ${el_}</td></tr></tbody>`;
    v.querySelector('.lema').textContent = mirar || (gana !== 0 && gana !== 1) ? '' : frase(this.fac[0], bien ? 'victoria' : 'derrota');
    let m = null; for (const x of this.matadores.values()) if ((mirar || x.bando === 0) && (!m || x.n > m.n)) m = x; const fm = m && FICHA[m.tipo]; v.querySelector('.brava').textContent = m ? `La unidad más brava: un ${fm.n.toLowerCase()}${BANDO[this.fac[m.bando]].apodo[fm.clave] ? ' ' + BANDO[this.fac[m.bando]].apodo[fm.clave] : ''}, con ${plu(m.n, 'baja', 'bajas')}.` : '';
    this._ventana('final'); this.sonido?.ui?.(mirar || bien ? 'gana' : 'pierde');
  }
  _resultado() {
    const r = this.prueba, c = r.cuentas(), v = this.$('[data-v=resultado]'), n = (x) => Math.round(x); this.termino = true; const cal = { baja: 'Baja', media: 'Media', alta: 'Alta' }[this.op.calidad];
    v.querySelector('.grande').innerHTML = `<div><b>${n(c.promedio)}</b>cuadros por segundo</div><div><b>${n(c.lento)}</b>en el 1 % más lento</div>`;
    v.querySelector('.res').textContent = c.lento >= 50 ? 'Va sobrada: podés subir la calidad.' : c.promedio >= 50 ? 'Anda fluida, con algún tironcito.' : c.promedio >= 30 ? 'Se puede jugar. Con menos calidad va a ir mejor.' : 'Va justa. Probá con calidad baja y ejércitos más chicos.';
    v.querySelector('textarea').value = r.texto({ calidad: cal, nucleo: this.msNucleo }); v.querySelector('[data-a=copiar]').textContent = 'Copiar'; this.$('.probando b').textContent = ''; this.prueba = null; this._ventana('resultado');
  }
  async _copia() {
    const t = this.$('[data-v=resultado] textarea'), b = this.$('[data-a=copiar]'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch { /* queda elegido para copiar a mano */ } }
    b.textContent = ok ? 'Copiado' : 'Ya está marcado: Ctrl + C';
  }
}

const tono = (f) => (f > 0.55 ? 'var(--lit)' : f > 0.28 ? 'var(--ambar)' : 'var(--mal)');
/** Una celda por unidad, pintada según la vida: se ve de un vistazo cuántas están por caer. */
function censo(c, P, ids) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  const n = ids.length, h = Math.max(1, Math.round(1 * d)); let col = 1, f = 1; for (f = 1; f < 9; f++) { col = Math.ceil(n / f); if (W / col >= (H / f) * 0.62 || f === 8) break; } const w = Math.min(W / col, 14 * d), a = H / f, v = ids.map((i) => P.hp[i] / P.hpMax[i]).sort((x, y) => y - x);
  v.forEach((q, i) => { const x = Math.round((i % col) * w), y = Math.round(((i / col) | 0) * a), x1 = Math.round(((i % col) + 1) * w) - h, y1 = Math.round((((i / col) | 0) + 1) * a) - h, k = Math.max(1, Math.round((y1 - y) * q)); g.fillStyle = '#33402a'; g.fillRect(x, y, x1 - x, y1 - y); g.fillStyle = q > 0.55 ? '#8cff4a' : q > 0.28 ? '#ffc53d' : '#ff6a4d'; g.fillRect(x, y1 - k, x1 - x, k); });
}

const tecla = (t) => t.split('|').map((x) => `<kbd>${x}</kbd>`).join(' o ');
const armazon = () => `
<div class="arriba">
  <div class="fuerza mio"><span class="esc"></span><div><small></small><u><i></i></u></div><b>0</b></div>
  <div class="hora" role="timer">0:00</div>
  <div class="fuerza suyo"><b>0</b><div><small></small><u><i></i></u></div><span class="esc"></span></div>
</div>
<div class="mandos"><span class="cps" hidden></span><div class="seg vel" data-op="vel" role="group" aria-label="Velocidad"><button type="button" data-v="0.5">×0,5</button><button type="button" data-v="1">×1</button><button type="button" data-v="2">×2</button></div><button type="button" class="ib" data-a="pausa" title="Pausa (P)"></button><button type="button" class="ib" data-a="sonido" aria-label="Sonido" title="Sonido"></button><button type="button" class="ib" data-a="completa" aria-label="Pantalla completa" title="Pantalla completa">${icono('completa')}</button><button type="button" class="ib" data-a="teclas" aria-label="Teclas" title="Teclas (F1)">${icono('teclas')}</button><button type="button" class="ib" data-a="menu" aria-label="Menú" title="Menú (Esc)">${icono('menu')}</button></div>
<div class="centro"><p class="enpausa"><b>En pausa</b> Podés mirar y dar órdenes. <kbd>P</kbd> sigue.</p><p class="probando"><span>Prueba de rendimiento</span> <b></b><button type="button" data-a="inicio">Cancelar</button></p><div class="avisos" role="status"></div></div>
<p class="modo" hidden></p>
<div class="abajo">
  <div class="pz radar"><canvas aria-label="Radar del campo"></canvas></div>
  <div class="medio"><p class="dice" aria-live="off"></p><div class="grupos"></div><div class="pz elegido"></div></div>
  <div class="pz ordenes">${ORDENES.map(([q, n, k, h]) => `<button type="button" data-q="${q}" title="${h}">${icono(q)}<span>${n}</span><kbd>${k}</kbd></button>`).join('')}</div>
</div>

<div class="velo lado" data-v="inicio" hidden><div class="hoja">
  <h1>Magallanes<span>desde arriba</span></h1>
  <p class="intro">Dos ejércitos en la Estepa. Sin base: sólo tropa, y lo que hagas con ella.</p>
  <div class="elige" role="radiogroup" aria-label="Tu bando" data-op="bando">${['EFE', 'ASC'].map((f) => `<button type="button" role="radio" data-v="${f}" data-fac="${f}"><i class="foto" ${retrato(f, 2)}></i>${ESCUDO[f]}<b>${BANDO[f].n}</b></button>`).join('')}</div>
  <dl><dt>Por bando</dt><dd>${seg('tamano', TAMANOS.map((n) => [n, n]), 16, 'Unidades por bando')}</dd></dl><div class="tropa"></div>
  <dl><dt>Computadora</dt><dd>${seg('nivel', [[1, 'Fácil'], [2, 'Normal'], [3, 'Difícil']], 2, 'Nivel de la computadora')}</dd><dt>Calidad</dt><dd>${seg('calidad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], 'media', 'Calidad del dibujo')}</dd></dl>
  <button type="button" class="btn foco" data-a="partida">A la batalla</button>
  <div class="fila"><button type="button" class="btn alt" data-a="teclas">Teclas</button><button type="button" class="btn alt" data-a="prueba">Prueba de rendimiento</button></div>
  <p class="nota">La prueba pone 200 unidades, más de las que va a tener una batalla, y mide tu PC durante 40 segundos.</p>
</div></div>

<div class="velo" data-v="celular" hidden><div class="hoja chica"><h2>Esto se juega en una PC</h2><p>Necesita mouse, teclado y una pantalla más grande. Desde acá podés mirar una batalla: un dedo mueve la cámara y dos la acercan.</p><button type="button" class="btn foco" data-a="mirar">Mirar una batalla</button><button type="button" class="btn alt" data-a="pc">Entrar igual</button></div></div>
<div class="velo" data-v="carga" hidden><div class="hoja chica carga"><h2>Magallanes desde arriba</h2><p>Preparando el campo</p><u><i></i></u></div></div>

<div class="velo" data-v="menu" hidden><div class="hoja chica"><h2>Menú</h2>
  <dl><dt>Calidad</dt><dd>${seg('calidad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], 'media', 'Calidad del dibujo')}</dd><dt>Volumen</dt><dd><input type="range" class="volumen" min="0" max="1" step="0.05" aria-label="Volumen"></dd><dt>Mover con el borde</dt><dd>${seg('borde', [['si', 'Sí'], ['no', 'No']], 'si', 'Mover la cámara con el borde de la pantalla')}</dd><dt>Dos dedos o rueda fina</dt><dd>${seg('dedos', [['auto', 'Mueve'], ['acerca', 'Acerca']], 'auto', 'Qué hacen dos dedos en el trackpad')}</dd><dt>Cuadros por segundo</dt><dd>${seg('cps', [['si', 'Ver'], ['no', 'No']], 'no', 'Mostrar cuadros por segundo')}</dd></dl><p class="nota" hidden>Los bordes suaves y las texturas del campo cambian en la próxima batalla.</p>
  <button type="button" class="btn foco" data-a="cierra">Seguir</button><div class="fila"><button type="button" class="btn alt" data-a="teclas">Teclas</button><button type="button" class="btn alt" data-a="inicio">Dejar la batalla</button></div></div></div>

<div class="velo" data-v="teclas" hidden><div class="hoja ancha"><h2>Teclas</h2><div class="cols">${TECLAS.map(([t, v]) => `<section><h3>${t}</h3><table>${v.map(([k, d]) => `<tr><td>${tecla(k)}</td><td>${d}</td></tr>`).join('')}</table></section>`).join('')}</div>
  <p class="nota">WASD no mueve la cámara a propósito: A es avanzar y S es parar, y una orden equivocada en plena pelea sale cara. Con las flechas o el borde de la pantalla la otra mano queda libre para mandar.</p><button type="button" class="btn foco" data-a="cierra">Listo</button></div></div>

<div class="velo" data-v="final" hidden><div class="hoja"><h1></h1><p class="lema"></p><p class="res"></p><table></table><p class="brava"></p><button type="button" class="btn foco" data-a="otra">Otra vez</button><div class="fila"><button type="button" class="btn alt" data-a="inicio">Cambiar ejércitos</button></div></div></div>
<div class="velo" data-v="resultado" hidden><div class="hoja media"><h2>Prueba de rendimiento</h2><div class="grande"></div><p class="res"></p><textarea readonly rows="12" aria-label="Resultado para copiar"></textarea><button type="button" class="btn foco" data-a="copiar">Copiar</button><div class="fila"><button type="button" class="btn alt" data-a="prueba">Repetir</button><button type="button" class="btn alt" data-a="inicio">Volver al inicio</button></div></div></div>
`;
