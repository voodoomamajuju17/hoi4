/**
 * El panel del medio, abajo: qué hay elegido y qué se puede hacer con eso.
 *   obreros   -> los edificios que se pueden levantar
 *   edificio  -> lo que fabrica, su cola y sus mejoras; en el Centro, además, el trueque
 *   tropa     -> como en el arenero: retrato y números, o una tarjeta por tipo
 *   lugar     -> lo que se ocupa: quiénes están adentro, qué hacen ahí y cómo sacarlos
 *   lo ajeno  -> se mira y no se toca
 *   donde hay agua: el Astillero (un edificio más, con sus pesqueros al costado), los pesqueros (qué pescan y cuánto llevan) y un campo de mar (qué da, cuánto queda, quién lo trabaja)
 * Se arma de nuevo sólo si cambió lo elegido; si no, cada botón se compara con lo que ya dice y se toca lo mínimo: un botón que se rehace entero pierde el clic que le están dando.
 */
import { F } from '../nucleo/datos.js';
import { cubre } from '../nucleo/cobijo.js';
import { mudan } from '../nucleo/ordenes.js';
import { adentroDe } from '../nucleo/ocupa.js';
import { icono, recurso, dibujo, trazo, gris } from './iconos.js';
import { seEsconde } from '../nucleo/escondite.js';
import { POR, BANDO, LUGARES, RECURSO, COLA, PUEBLO, TRUEQUE, UNI, EDI, ETAPAS, TIPOS, tipoDe, esMejora, esBarco, cosaDe, fichaDe, nombre, propio, da, num, lista, plu, un, mmss, pc, JUNTA, MAR } from './fichas.js';
import { muelle, marEn } from '../nucleo/agua/pesca.js';
import { de as deEl } from '../facciones/index.js';
import { sacaDe, obrasDe, teclaEn, comoToma, abreEn, dicePueblo, dondeTapa, suyo } from './ley.js';
import { suFicha, veces, dicho, signo, recibe, entraSolo, faltaRegalo, PUESTO, peor } from './ventaja.js';
import { traba, frasea, faltan, espera, desarma, dura, minutos, enCalma, entero, suNo, suHuerta, CAMPO, haceBote, duraMar, pesca, cambian } from './razones.js';
import { solas } from './consejos.js';
import { di } from './dedos.js';
import { lugarEdi, lugarPropio, bajadas } from './fotos.js';
import { deUna, enLinea, esSobre, enQueAnda, brota, faltan as faltanDe, dice } from './unico.js';

export const retrato = (fac, foto) => `style="background-image:url(img/${fac}.webp);background-position:${(foto * 100) / (LUGARES - 1)}% 50%"`;
/** Un edificio como lo hace esa facción. El pueblo, que no es de ninguna, y el que todavía no tiene la foto, con el dibujo de siempre. */
const edificio = (k, fac) => { const n = lugarEdi(fac, k); return n < 0 ? dibujo(k) || gris(EDI[k] ? 1 : 0) : `<i class="foto edi" style="background-image:url(img/${fac}_e.webp);background-position:${(n * 100) / (LUGARES - 1)}% 50%"></i>`; };
/** La foto de un edificio (tira `p`) o de una unidad (`u`) que sólo tiene esa facción con sus reglas: el lugar `n` de los `de` de su tira. */
const suya = (fac, n, de, q) => `<i class="foto${q === 'u' ? '' : ' edi'}" style="background-image:url(img/${fac}_${q}.webp);background-size:${de * 100}% 100%;background-position:${de > 1 ? (n * 100) / (de - 1) : 0}% 50%"></i>`;
/** La figura de una cosa: el retrato de la tropa, la foto del edificio, o el dibujo de lo que no tiene. `suyas`: de qué facción son las reglas, si se juega con las de cada una; lo que no tiene ni dibujo va en gris. */
const delModo = (fac, k) => lugarPropio(fac, cosaDe(fac, k)?.foto ?? k);
export const figura = (k, fac, eco, suyas) => (suyas && delModo(suyas, k) ? suya(suyas, ...delModo(suyas, k)) : cosaDe(suyas, k)?.dibujo ? trazo(cosaDe(suyas, k).dibujo, 'dibujo') : POR[k]?.foto != null ? `<i class="foto" ${retrato(fac, POR[k].foto)}></i>` : k === 'etapa' ? dibujo('etapa' + Math.min(ETAPAS.length - 1, eco.et + 1)) : edificio(k, fac));
export const tono = (f) => (f > 0.55 ? 'var(--lit)' : f > 0.28 ? 'var(--ambar)' : 'var(--mal)');
/** Cambia el texto o un estilo sólo si es otro. */
export const pon = (e, k, v) => { if (e && e['_' + k] !== v) { e['_' + k] = v; if (k === 't') e.textContent = v; else if (k === 'h') e.innerHTML = v; else e.style.setProperty(k, v); } };
const RES = ['c', 'h', 'l'], seg = (t) => (t >= 100 ? mmss(t) : Math.ceil(t) + ' s');
/** Un número de la ficha. Si el de esa facción no es el de todas, con su marca: `x`, por cuánto. */
const cifra = (n, v, x) => `<span${x ? ` class="${x > 1 ? 'mejor' : 'peor'}" data-globo="t:${pc(Math.abs(x - 1))} ${x > 1 ? 'más' : 'menos'} que lo común"` : ''}>${n} <b>${v}</b>${x ? ` <i>${signo(x)}</i>` : ''}</span>`;

export class Panel {
  constructor(hud) { this.hud = hud; this.e = hud.$('.elegido'); this.cartas = new Map(); this.hecho = null; }
  get P() { return this.hud.P; }
  get b() { return Math.max(0, this.hud.sel.bando); }
  /** La facción, sólo si se juega con las reglas de cada una: es lo que cambia nombres y dibujos. */
  get suyas() { return this.P.conLey ? this.P.bandos[this.b].fac : undefined; }
  /** Lo mismo, de algo que es de `fac`: su ficha, con sus números, y su figura, con lo que esa facción le cambia. */
  _de(t, fac) { const b = this._deCual(fac); return b < 0 ? fichaDe(undefined, t) : suFicha(this.P, b, t); }
  _deCual(fac) { return this.P.conLey && fac ? this.hud.fac.indexOf(fac) : -1; }
  /** En qué es distinto lo de `fac`, dicho, o nada. `de`: ver `dicho`, en ventaja.js. */
  _suya(k, fac, de) { const b = this._deCual(fac), t = b < 0 ? '' : dicho(this.P, b, k, de); return t && `<p class="suya${peor(this.P, b, k, de) ? ' peor' : ''}">${t}</p>`; }
  _figura(k, fac) { return figura(k, fac, null, (this.P.conLey && fac) || undefined); }
  /** Cómo le dice su facción a ése: el nombre que tiene él solo, si sus reglas se lo ponen (`apodo`, en `propio.cosas`), o el de todos los de su clase. */
  _apodo(id, fac, k = TIPOS[this.P.tipo[id]]) { return cosaDe((this.P.conLey && fac) || undefined, k)?.apodo?.(this.P, id) || propio(fac, k); }
  /** Qué botones van. */
  _saca(id) { return sacaDe(this.P, this.b, id); }

  /** Qué se muestra. El texto que devuelve cambia cuando hay que armar el panel de nuevo. */
  _que() {
    const s = this.hud.sel, P = this.P, e = s.edificio, base = P.modo === 'base'; if (e >= 0) return s.n > 1 ? ['edificios', e] : [P.obra[e] < 1 ? 'obra' : F.lugar[P.tipo[e]] ? 'lugar' : TIPOS[P.tipo[e]] === 'pueblo' ? 'pueblo' : 'edificio', e];
    if (base && s.bando >= 0 && s.soloObreros) return ['obreros', [...s.ids][0]]; if (base && s.n > 1 && s.soloBarcos && s.pesqueros().length === s.n) return ['botes', [...s.ids][0]]; if (s.n > 1) return ['varios', -1]; const uno = s.n ? [...s.ids][0] : s.mira;
    if (uno < 0) return P.mares?.[s.mar] ? ['mar', -1] : ['nada', -1]; const t = P.tipo[uno]; return !F.edif[t] ? ['uno', uno] : F.lugar[t] ? ['lugar', uno] : [TIPOS[t] === 'pueblo' ? 'pueblo' : 'ajeno', uno];
  }
  pinta(todo) {
    const [que, id] = this._que(), P = this.P, s = this.hud.sel, fac = id >= 0 ? this.hud.fac[P.bando[id]] ?? '' : this.hud.fac[this.b], clave = `${que} ${id} ${id >= 0 ? P.bando[id] : ''} ${s.version} ${lugarEdi(fac, 'centro')}${P.conLey ? ` ${que === 'obreros' ? obrasDe(P, this.b) : que.startsWith('edificio') ? this._saca(id) : ''} ${id >= 0 ? this._apodo(id, fac) : ''} ${bajadas()}` : ''}`;   // si las fotos llegan con el panel abierto, se arma otra vez
    if (todo || clave !== this.hecho) { this.hecho = clave; this.cartas.clear(); this.e.dataset.n = que; if (s.n) this.hud.yaEligio = true; this.e.dataset.fac = fac; this.e.classList.toggle('ajena', id >= 0 && P.bando[id] !== s.bando); this['_arma_' + que](id, fac); }
    this['_pone_' + que]?.(id, fac);
  }

  /* ---------- botones con precio */
  _orden(k) { return this.hud.sel.edificio >= 0 ? { q: 'producir', k, edif: this._elMenosCargado(k) } : k === 'barricada' ? { q: k } : { q: 'construir', tipo: k }; }
  _elMenosCargado(k) { const P = this.P, v = this.hud.sel.edificios.filter((i) => !(P.obra[i] < 1)), L = k && esSobre(P, this.b, k) ? v.filter((i) => !P.cola[i].some((c) => c.k === k)) : v; if (L.length && L !== v) return L[0]; return v.length ? v.reduce((a, b) => (P.cola[b].length < P.cola[a].length ? b : a)) : this.hud.sel.edificio; }
  _botones(ks) { return ks.map((k) => `<button type="button" class="carta" data-k="${k}" data-globo="k:${k}"></button>`).join(''); }
  _pinta_cartas(fac) {
    const P = this.P, b = this.b, eco = P.eco[b], s = this.hud.sel, de = this.suyas, haciendo = new Map(), abren = abreEn(P, b, eco.et + 1); for (const i of s.edificios) for (const c of P.cola[i] ?? []) haciendo.set(c.k, (haciendo.get(c.k) ?? 0) + 1);
    for (const e of this.e.querySelectorAll('.carta')) {
      const k = e.dataset.k, o = this._orden(k), en = P.conLey && o.edif >= 0 ? { e: o.edif } : undefined, no = traba(P, b, o), n = haciendo.get(k), una = esMejora(k) || k === 'etapa' || deUna(P, b, k), falta = n && una && espera(P, b, k), fin = no?.clave === 'maximo', $ = P.cuesta(b, k, en), tecla = teclaEn(P, b, k) ?? '', nom = tecla.length > 1 && k === 'anti' ? 'Antiaérea' : nombre(k, eco, de), tres = $.c > 0 && $.h > 0 && $.l > 0, x = veces(P, b, k);
      const h = `${figura(k, fac, eco, de)}<span class="nom${nom.length > 12 || k === 'barricada' ? ' largo' : ''}">${nom}</span><kbd>${tecla}</kbd><span class="cos${tres ? ' tres' : ''}${x.$ < 1 ? ' mejor' : ''}">${fin ? '' : precio($, no?.falta) + `<span class="seg${x.t < 1 ? ' mejor' : ''}">${tres ? '' : icono('reloj')}${seg(P.tarda(b, k, en))}</span>`}</span><span class="por">${no ? no.corto : da(k, eco, de, abren).hace}</span>${n ? `<em>${una ? icono(falta ? 'reloj' : 'sigue') : n}</em>` : ''}`;
      pon(e, 'h', h); e.classList.toggle('ven', PUESTO.some((q) => x[q] > 1 || x[q]?.uno)); const d = no ? no.clave : ''; if (e.dataset.no !== d) { e.dataset.no = d; e.setAttribute('aria-disabled', String(!!no)); }
    }
  }
  /** Lo que explica el cartel de ayuda de un botón: el nombre entero, para qué sirve, por qué está apagado y cómo encargar varios. */
  ayuda(k) {
    const P = this.P, b = this.b, eco = P.eco[b], no = traba(P, b, this._orden(k)), d = da(k, eco, this.suyas, abreEn(P, b, eco.et + 1)), fac = this.hud.fac[b], ap = propio(fac, k), f = POR[k] && this._de(tipoDe(k), fac), obras = this.hud.sel.edificio < 0, x = veces(P, b, k);
    const cifras = f?.arma && k !== 'pueblo' ? `<p class="cifras">${cifra('Vida', num(f.hp), x.hp)}${cifra('Daño', f.dmg, x.dmg)}${cifra('Alcance', f.ran + ' m')}${UNI[k] ? cifra('Lugares', f.pob) : ''}</p>` : esBarco(k) ? `<p class="cifras"><span>Vida <b>${num(f.hp)}</b></span><span>Velocidad <b>${String(f.v).replace('.', ',')}</b></span><span>Lugares <b>${f.pob}</b></span></p>` : '';
    return `<h3>${nombre(k, eco, this.suyas)}${ap ? ` <em>${ap}</em>` : ''}</h3>${no ? `<p class="mal">${no.largo}</p>` : ''}<p>${k === 'etapa' ? d.mas : `${d.hace}. ${d.mas}`}</p>${cifras}${this._suya(k, this.P.conLey && fac)}${f?.gana ? `<p>Le gana a: ${f.gana}<br>Le teme a: ${f.pierde}</p>` : ''}<p class="tip">${k === 'barricada' ? 'Apretá y arrastrá: una línea de punta a punta. Cubre del lado de la flecha, y la misma tecla la da vuelta.' : obras && enLinea(P, b, k) ? 'Apretá y arrastrá: una línea de punta a punta. Un clic pone uno solo.' : esSobre(P, b, k) ? 'Se le hace a este edificio. Si cancelás, vuelve todo.' : obras ? 'Clic y elegís dónde. Con Mayús ponés varios seguidos.' : esMejora(k) || k === 'etapa' || deUna(P, b, k) ? 'Se paga al encargar. Si cancelás, vuelve todo.' : k === 'pesq' ? `Mayús + clic encarga varios. Clic derecho en un campo de mar: a dónde salen a pescar.` : esBarco(k) ? `Mayús + clic encarga cinco. ${this.P.reune?.[this.hud.sel.edificio] ? '' : 'Clic derecho en el agua: a dónde va lo que sale.'}` : `Mayús + clic encarga cinco. ${this.P.reune?.[this.hud.sel.edificio] ? '' : 'Clic derecho en el campo: a dónde va lo que sale.'}`}</p>`;
  }

  /* ---------- obreros */
  _arma_obreros() { this.e.innerHTML = `<p class="cab"><b></b><em></em><span></span></p><div class="cartas cinco${obrasDe(this.P, this.b).length > 10 ? ' seis' : ''}">${this._botones(obrasDe(this.P, this.b))}</div>`; }
  _pone_obreros(id, fac) {
    const P = this.P, v = [...this.hud.sel.ids], c = this.e.querySelector('.cab'); pon(c.firstChild, 't', v.length === 1 ? POR.obr.n : `${v.length} obreros`); pon(c.querySelector('em'), 't', v.length === 1 ? this._apodo(id, fac) : ''); pon(c.lastChild, 't', v.length === 1 ? `${apagado(P, id) || haceObrero(P, id)}. Vida ${Math.ceil(P.hp[id])} de ${P.hpMax[id]}` : resumen(P, v)); this._pinta_cartas(fac);
  }

  /* ---------- un edificio propio */
  _ficha(f, titulo = f.n, ap = '') { return `<div class="info">${this._figura(f.clave, this.e.dataset.fac)}<h2>${titulo}${ap && ` <em>${ap}</em>`}</h2><div class="vida"><i></i></div><p class="num"></p></div>`; }
  _vida(id, mas = '') { const P = this.P, f = P.hp[id] / P.hpMax[id], v = this.e.querySelector('.vida i'); pon(v, 'width', (f * 100).toFixed(1) + '%'); pon(v, '--v', P.bando[id] === this.hud.sel.bando ? tono(f) : P.bando[id] === 2 ? 'var(--dim)' : 'var(--mal)'); pon(this.e.querySelector('.num'), 'h', `<span${mas && ' class="con"'}>${deVida(P, id)}<span class="uni"> de vida</span>${mas && '. '}</span>${mas}`); }
  _arma_edificio(id, fac) {
    const f = this._de(this.P.tipo[id], fac), saca = this._saca(id), centro = f.clave === 'centro', adentro = F.entran[this.P.tipo[id]] ? this._gentes(f.entran, true) : '';
    const cola = saca.length ? `<div class="cola">${Array.from({ length: COLA }, (_, n) => `<button type="button" class="lugar" data-n="${n}" aria-label="Lugar ${n + 1} de la cola"></button>`).join('')}<p class="espera"></p></div>` : '';
    this.e.innerHTML = this._ficha(f, f.n, this._apodo(id, fac)) + (saca.length ? `<div class="hace">${F.muelle[this.P.tipo[id]] ? `<div class="alto">${cola}<div class="delmar"><p class="cuantos"></p><p class="nota"></p></div></div>` : cola}<div class="cartas${F.muelle[this.P.tipo[id]] ? ' cuatro' : ''}">${this._botones(saca)}</div></div>` : `<div class="texto"><p class="hacia"></p>${adentro}${f.clave === 'huerta' ? '<div class="vida queda"><i></i></div><p class="da"></p>' : ''}<p class="nota">${f.mas}</p>${this._suya(f.clave, fac, PUESTO)}</div>`) + (!centro ? '' : cambian(this.P, this.P.bando[id]) ? trueque(RES, recibe(this.P, this.b)) : '<p class="adentro"></p>') + (this.P.conLey ? '<div class="repone" hidden></div>' : '');
  }
  _pone_edificio(id, fac) {
    const P = this.P, k = TIPOS[P.tipo[id]], f = this._de(P.tipo[id], fac), saca = this._saca(id).length, rep = arreglo(P, id); this._vida(id, rep || (P.vira[id] > 0 ? `Girando: ${seg(P.vira[id])} sin tirar` : '') || apagado(P, id) || enQueAnda(P, id) || (P.hp[id] < P.hpMax[id] - 0.5 && !saca ? 'Se repara con obreros' : k === 'deposito' ? `${P.gente?.[id] ? plu(P.gente[id], 'obrero adentro', 'obreros adentro') : `Tira a ${f.ran} m`}` : ''));
    if (saca) { this._cola(id, fac); this._pinta_cartas(fac); } else if (k === 'huerta') this._huerta(id); else if (F.entran[P.tipo[id]]) this._pone_gentes(id, f, fac); else pon(this.e.querySelector('.hacia'), 't', f.hace);
    if (P.conLey) this._reponen({ e: id });
    if (F.muelle[P.tipo[id]]) this._delMar(id);
    if (k === 'centro') { for (const b of this.e.querySelectorAll('.trueque button')) { const de = b.dataset.de, no = P.eco[this.b].r[de] < TRUEQUE.da; if (b._no !== no) { b._no = no; b.setAttribute('aria-disabled', String(no)); } } const g = P.gente?.[id] ?? 0; pon(this.e.querySelector('.adentro'), 't', P.eco[this.b].campana || g ? `${plu(g, 'obrero adentro', 'obreros adentro')}` : solo(P, this.b)); }
  }
  /** Al costado del Astillero: cuántos pesqueros hay de los que se pueden tener, cuántos tiene guardados, a dónde salen a pescar y a quién está arreglando. */
  _delMar(id) {
    const P = this.P, b = P.bando[id], t = tipoDe('pesq'), r = P.reune?.[id], c = r ? P.mares[marEn(P, r.x, r.z)] : null, g = P.gente?.[id] ?? 0; let n = 0, rotos = 0;
    for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] === t) n++; if (esBarco(TIPOS[P.tipo[i]]) && P.hp[i] < P.hpMax[i] - 0.5 && !P.fuera[i] && P.marcha[i] === 0 && P.alBorde(id, P.x[i], P.z[i]) <= MAR.cerca) rotos++; }
    pon(this.e.querySelector('.cuantos'), 't', `${POR.pesq.pl}: ${n} de ${UNI.pesq.tope}${g ? `, ${g === 1 ? 'uno guardado' : `${g} guardados`}` : ''}`);
    pon(this.e.querySelector('.delmar .nota'), 't', `${c && c.q > 0 ? `Los que salen van a ${CAMPO[c.clase].en}`.replace(' a el ', ' al ') : 'Salen a pescar solos. Clic derecho en un campo de mar: elegirles cuál'}. ${rotos ? `Está arreglando ${rotos === 1 ? 'un barco' : `${rotos} barcos`}` : `Arregla al barco que se queda quieto a menos de ${MAR.cerca} m`}.`);
  }
  /* ---------- un lugar que se ocupa */
  _arma_lugar(id, fac) {
    const f = this._de(this.P.tipo[id], fac), mia = this.P.bando[id] === this.hud.sel.bando; this.e.innerHTML = `${this._ficha(f)}<div class="texto"><p class="hacia"></p>${this._gentes(f.entran, mia)}<p class="nota">${f.hace}. ${f.mas}</p></div>`;
  }
  _gentes(n, mia) { return `<div class="gentes">${`<${mia ? 'button type="button"' : 'span'} class="lugar"></${mia ? 'button' : 'span'}>`.repeat(n)}</div>`; }
  /** Quiénes están adentro de algo propio que se levantó y se ocupa: la casa parapetada, la torre, la trinchera. */
  _pone_gentes(id, f, fac) { const P = this.P, n = P.suben[id]; pon(this.e.querySelector('.hacia'), 't', `${n} de ${f.entran} adentro${!n ? `: ${di('clic derecho con gente de a pie', 'tocala con gente de a pie')}, y entran` : f.desde > n ? `. Para que tire hacen falta ${f.desde}` : ''}`); this._caras(adentroDe(P, id), P.bando[id] === this.hud.sel.bando, fac); }
  _pone_lugar(id) {
    const P = this.P, t = P.tipo[id], b = P.bando[id], yo = this.hud.sel.bando, n = P.suben[id], f = this._de(t), mia = b === yo, L = b < 2 ? adentroDe(P, id) : [], zanja = F.zanja[t] === 1, fac = this.hud.fac[b] ?? ''; if (zanja) { this.e.querySelector('.info .vida').hidden = true; pon(this.e.querySelector('.num'), 't', 'No se rompe'); } else this._vida(id);
    pon(this.e.querySelector('.hacia'), 't', b === 2 ? `De nadie: entran ${f.entran} de a pie` : `${mia ? 'Tenés' : `${BANDO[fac].el[0].toUpperCase()}${BANDO[fac].el.slice(1)} tiene`} ${n} de ${f.entran}${f.desde > n ? `. Para que tire hacen falta ${f.desde}` : ''}`);
    this._caras(L, mia, fac);
  }
  _caras(L, mia, fac) {
    const P = this.P; this.e.querySelectorAll('.gentes .lugar').forEach((e, k) => { const i = L[k]; pon(e, 'h', i === undefined ? '' : `${this._figura(TIPOS[P.tipo[i]], fac)}<u></u>`); if (i !== undefined) pon(e.querySelector('u'), 'width', ((P.hp[i] / P.hpMax[i]) * 100).toFixed(0) + '%'); const d = i === undefined || !mia ? '' : String(i); if ((e.dataset.sale ?? '') !== d) { e.dataset.sale = d; e.dataset.globo = d ? 't:Clic: sale sólo éste. Con <kbd>S</kbd>, salen todos.' : ''; } });
  }
  /** Una Huerta no es para siempre: cuánto le queda, para cuánto alcanza, y qué pasa cuando se acaba. Si está seca, qué falta para que vuelva. */
  _huerta(id) {
    const P = this.P, eco = P.eco[this.b], c = P.campos.find((x) => x.huerta === id); if (!c) return; const $ = (q) => this.e.querySelector(q), H = suHuerta(P, this.b), a = H.f ? 'a' : 'o', [sembrar, siembra, sembrando, , seca] = H.otra, falta = Math.ceil(H.vale - eco.r.h), t = dura(P, this.b, c), sin = !(c.baja[this.b] >= 0);
    pon($('.hacia'), 't', c.g ? `${c.g} de ${c.lug} obreros` : `Nadie l${a} trabaja: entran ${c.lug} obreros`); pon($('.queda i'), 'width', (c.seca ? 0 : (c.q / c.max) * 100).toFixed(0) + '%');
    pon($('.da'), 'h', c.seca ? `<span class="mal">Está ${seca}</span>` : `Le quedan ${recurso(c.k)}<b>${num(Math.ceil(c.q))}</b> de ${num(c.max)}${t < Infinity ? `, para ${minutos(t)}` : ''}`);
    pon($('.nota'), 't', sin ? `No tienen dónde descargar: hace falta un ${EDI.centro.n} o un ${EDI.deposito.n} a menos de ${JUNTA.baja} m.` : c.seca ? (falta > 0 ? `Para ${sembrar}l${a} de nuevo ${falta === 1 ? 'falta' : 'faltan'} ${falta} de ${RECURSO['h']}. Mientras tanto rinde apenas el ${pc(JUNTA.rastrojo)}.` : c.g ? `Se está ${sembrando} de nuevo.` : `Se ${siembra} sol${a} por ${H.vale} de ${RECURSO['h']} cuando haya alguien trabajándol${a}.`) : `Cuando se acaba se ${siembra} sol${a} otra vez, por ${H.vale} de ${RECURSO['h']}.${falta > 0 && !this.mira ? ` Hoy te ${falta === 1 ? 'falta' : 'faltan'} ${falta}.` : ''}`);
  }
  _cola(id, fac) {
    const P = this.P, C = P.cola[id] ?? [], q = C[0], eco = P.eco[this.b], L = this.e.querySelectorAll('.lugar'); L.forEach((e, n) => {
      const c = C[n]; pon(e, 'h', c ? `${figura(c.k, fac, eco, this.suyas)}<u></u>${n ? '' : '<span></span>'}` : ''); const d = c ? 'x' : ''; if (e.dataset.hay !== d) { e.dataset.hay = d; e.dataset.globo = c ? 'cola:' + n : ''; }
    });
    const parado = q && q.va === false; if (q) { pon(L[0].querySelector('u'), 'width', ((q.t / (q.T || 1)) * 100).toFixed(1) + '%'); pon(L[0].querySelector('span'), 't', parado ? '…' : seg(Math.max(0, q.T - q.t))); }
    pon(this.e.querySelector('.espera'), 't', parado ? (suNo(this.suyas, 'cupo', { eco }) ?? (eco.cupo >= eco.techo ? `Es el tope de gente: sale cuando haya lugar` : `No hay lugar, espera: levantá una ${EDI.vivienda.n}`)) : '');
  }

  /* ---------- varios iguales */
  _arma_edificios(id, fac) {
    const f = this._de(this.P.tipo[id], fac), v = this.hud.sel.edificios, saca = this._saca(id);
    this.e.innerHTML = `<p class="cab"><b>${v.length} ${f.pl.toLowerCase()}</b><span></span></p><div class="hace"><div class="cola">${v.slice(0, 9).map((i) => `<button type="button" class="lugar" data-edif="${i}" data-globo="t:Quedarse sólo con este"></button>`).join('')}</div>${saca.length ? `<div class="cartas">${this._botones(saca)}</div>` : ''}</div>`;
  }
  _pone_edificios(id, fac) {
    const P = this.P, eco = P.eco[this.b], v = this.hud.sel.edificios; let n = 0; for (const i of v) n += P.cola[i]?.length ?? 0;
    for (const e of this.e.querySelectorAll('.lugar')) { const i = +e.dataset.edif, c = P.cola[i]?.[0], m = P.cola[i]?.length ?? 0; pon(e, 'h', P.obra[i] < 1 ? icono('obra') + '<u></u>' : c ? `${figura(c.k, fac, eco, this.suyas)}<u></u>${m > 1 ? `<em>${m}</em>` : ''}` : edificio(TIPOS[P.tipo[i]], fac)); e.dataset.hay = c ? 'x' : ''; const f = P.obra[i] < 1 ? P.obra[i] : c ? c.t / (c.T || 1) : 0; pon(e.querySelector('u'), 'width', (f * 100).toFixed(1) + '%'); }
    pon(this.e.querySelector('.cab span'), 't', this._saca(id).length ? (n ? `${plu(n, 'encargo', 'encargos')} en marcha. Lo que pidas va al que tenga menos.` : 'Lo que pidas va al que tenga menos encargos.') : this._de(P.tipo[id], fac).hace); this._pinta_cartas(fac);
  }

  /* ---------- en obra */
  _arma_obra(id, fac) { const f = this._de(this.P.tipo[id], fac); this.e.innerHTML = this._ficha(f, f.n, propio(fac, f.clave)) + `<div class="texto"><p class="hacia"></p><div class="vida obra"><i></i></div><p class="nota"></p><button type="button" class="btn alt" data-q="demoler"></button></div>`; }
  _pone_obra(id) {
    const P = this.P, f = P.obra[id], n = manos(P, id); this._vida(id); pon(this.e.querySelector('.obra i'), 'width', (f * 100).toFixed(1) + '%'); pon(this.e.querySelector('.hacia'), 't', `En obra: ${Math.floor(f * 100)} %`);
    pon(this.e.querySelector('.nota'), 't', n ? `${plu(n, 'obrero lo levanta', 'obreros lo levantan')}. Con más, va más rápido.` : solas(P, P.bando[id]).includes(id) ? `Está parado: ${di('mandale obreros con clic derecho', 'elegí obreros y tocalo')}.` : 'Le toca cuando terminen la que están levantando. Si mandás a otro obrero, arranca ya.'); const d = desarma(P, id), b = this.e.querySelector('[data-q=demoler]'); pon(b, 't', d.corto); b.classList.toggle('ojo', d.ojo);
  }

  /* ---------- un pueblo, o un edificio del otro */
  _arma_pueblo(id) { const P = this.P, m = this.hud.mapa.pueblos[P.pueblos.indexOf(id)]; this.e.innerHTML = this._ficha(POR.pueblo, m?.n ?? 'Pueblo') + '<div class="texto"><p class="hacia"></p><div class="vida toma"><i></i></div><p class="da"></p><p class="nota"></p></div>'; }
  /** Lo que le da ese pueblo a ese bando, o que ahora no da nada. `con`: con el dibujo del recurso. */
  _da_pueblo(id, b) { const P = this.P, m = this.hud.mapa.pueblos[P.pueblos.indexOf(id)]; pon(this.e.querySelector('.da'), 'h', dicePueblo(P, b, m.da, id, (n, k) => `${recurso(k)}<b>${num(n)}</b> de ${RECURSO[k]}`)); }
  _pone_pueblo(id) {
    const P = this.P; this._da_pueblo(id, Math.max(0, this.hud.sel.bando)); const b = P.bando[id], yo = this.hud.sel.bando, t = P.toma[id] ?? 0, de = P.tomaDe[id], quien = (x) => (x === yo ? 'tuyo' : deEl(this.hud.fac[x])); this._vida(id);
    pon(this.e.querySelector('.hacia'), 't', b === 2 ? (t > 0 ? `De nadie. Lo está tomando ${de === yo ? suyo(P, yo).toma ?? 'tu tropa' : BANDO[this.hud.fac[de]].el}` : 'De nadie') : `Es ${quien(b)}`); const v = this.e.querySelector('.toma'); v.hidden = b !== 2; pon(v.firstChild, 'width', (t * 100).toFixed(0) + '%');
    pon(this.e.querySelector('.nota'), 't', b === yo ? suyo(P, yo).tuyo ?? 'Ahí también podés construir, y tu tropa se cura.' : `${comoToma(P, Math.max(0, yo), id)}.`);
  }
  _arma_ajeno(id, fac) { const f = this._de(this.P.tipo[id], fac); this.e.innerHTML = this._ficha(f, f.n, this._apodo(id, fac)) + `<div class="texto"><p class="hacia">Es ${fac ? deEl(fac) : 'de nadie'}</p><p class="nota">${f.arma ? `Daño ${f.dmg}, alcance ${f.ran} m. ` : ''}${f.clave === 'centro' ? 'Si se queda sin ninguno, ganás.' : f.hace && f.hace + '.'}</p>${this._suya(f.clave, fac, PUESTO)}</div>`; }
  _pone_ajeno(id) { this._vida(id, this.P.obra[id] < 1 ? 'En obra' : this.P.mano[id] > 0 ? 'Lo están reparando' : enQueAnda(this.P, id, true)); }

  /* ---------- tropa */
  _arma_uno(id, fac) {
    const P = this.P, f = this._de(P.tipo[id], fac), ap = this._apodo(id, fac), dice = f.arma && f.gana && !cosaDe(this._deCual(fac) < 0 ? undefined : fac, f.clave)?.mas ? `Le gana a: ${f.gana}<br>Le teme a: ${f.pierde}` : F.pesca[P.tipo[id]] ? ' ' : f.mas, b = this._deCual(fac), x = b < 0 ? {} : veces(P, b, f.clave);   // del Pesquero, lo que está haciendo: lo pone `_pone_uno`
    this.e.innerHTML = `${this._figura(f.clave, fac)}<div class="ficha"><h2>${f.n}${ap ? ` <em>${ap}</em>` : ''}</h2><div class="vida"><i></i></div><p class="num"></p>${f.arma ? `<p class="cifras">${x.hp ? cifra('Vida', num(f.hp), x.hp) : ''}${cifra('Daño', f.dmg, x.dmg)}${cifra('Alcance', f.ran + ' m')}${cifra('Velocidad', String(f.v).replace('.', ','), x.v)}</p>` : ''}${dice && `<p class="contra">${dice}</p>`}${this._suya(f.clave, fac, PUESTO)}</div>${this._muda()}${P.conLey ? '<div class="repone" hidden></div>' : ''}`;
  }
  _pone_uno(id) {
    const P = this.P; if (!P.vivo[id]) return; this._pone_muda(); if (P.conLey) this._reponen({ ids: [id] }); const f = P.hp[id] / P.hpMax[id], c = cubre(P, id), g = ['', ', veterano', ', de élite'][P.galon[id]] ?? '', v = this.e.querySelector('.vida i');
    if (F.pesca[P.tipo[id]]) pon(this.e.querySelector('.contra'), 't', faena(P, id, P.bando[id] === this.hud.sel.bando));
    const e = TIPOS[P.tipo[id]] === 'obr' ? haceObrero(P, id) : F.pesca[P.tipo[id]] ? haceBote(P, id) : P.muda[id] > 0 ? `Se vuelve antiaéreo: ${seg(P.muda[id])}` : P.encima[id] ? `Arriba de ${this.P.bando[P.tarea[id]] === P.bando[id] ? 'lo suyo' : 'uno del otro'}` : P.estado[id] === 2 ? 'Peleando' : P.estado[id] === 1 ? 'En marcha' : P.ord[id] === 4 ? 'De guardia' : seArregla(P, id) ? 'Se está arreglando' : 'Quieto', ap = apagado(P, id), oc = !seEsconde(P.tipo[id]) ? '' : P.oculto[id] ? ' · Escondido' : ' · Lo ven';
    pon(v, 'width', (f * 100).toFixed(1) + '%'); pon(v, '--v', tono(f)); pon(this.e.querySelector('.num'), 't', `${deVida(P, id)} de vida · ${ap || e}${oc}${g}${c.k > 0 ? ` · A cubierto ${dondeTapa(P, c.que)}: ${pc(c.k)} menos` : ''}`);
  }
  _arma_varios(id, fac) {
    const s = this.hud.sel, v = [...s.porTipo()].map(([t, ids]) => [t, ids, this._de(t, fac)]);
    this.e.innerHTML = `<div class="tarjetas">${v.map(([t, ids, f]) => `<button type="button" class="tarjeta" data-t="${t}" data-globo="t:Clic: quedarse sólo con ${f.pl.toLowerCase()}. Con Mayús: sacar${f.f ? 'las' : 'los'}.">${this._figura(f.clave, fac)}<b>${ids.length}</b><span>${ids.length === 1 ? f.n : f.pl}</span><canvas></canvas></button>`).join('')}</div><p class="total"><b>${s.n}</b> elegidos<span class="tapados"></span></p>${this._muda()}${this.P.conLey ? '<div class="repone" hidden></div>' : ''}`;
  }
  /** El botón de volver antiaéreos a los Antitanques elegidos. Va sólo si hay alguno, con el precio de todos. */
  _muda() { const P = this.P; return P.modo === 'base' && this.hud.sel.n && this.hud.sel.lista().some((i) => TIPOS[P.tipo[i]] === 'at') ? '<button type="button" class="muda" data-q="mejorar" data-globo="muda"></button>' : ''; }
  _pone_muda() {
    const e = this.e.querySelector('.muda'); if (!e) return; const P = this.P, b = this.b, ids = this.hud.sel.lista(), L = mudan(P, b, ids), van = ids.filter((i) => P.muda[i] > 0), $ = P.cuesta(b, 'aer'), n = L.length, no = n ? traba(P, b, { q: 'mejorar', ids }) : { corto: `Listos en ${seg(Math.max(0, ...van.map((i) => P.muda[i])))}` };
    pon(e, 'h', `<b>${!n ? (van.length > 1 ? 'Volviéndose antiaéreos' : 'Volviéndose antiaéreo') : n > 1 ? `Volver ${n} antiaéreos` : 'Volverlo antiaéreo'}</b><kbd>${teclaEn(P, b, 'aer')}</kbd><span class="cos">${n ? precio(Object.fromEntries(RES.map((k) => [k, ($[k] ?? 0) * n])), no?.falta) : ''}</span>${no ? `<span class="por">${no.corto}</span>` : ''}`); const v = String(!!no); if (e.getAttribute('aria-disabled') !== v) e.setAttribute('aria-disabled', v);
  }
  /** Los botones de reponer: uno por pelotón al que le falta gente, con lo que sale. En la tropa elegida y en el edificio de donde salieron, que es donde se reponen. */
  _reponen(q) {
    const c = this.e.querySelector('.repone'), P = this.P, b = this.b; if (!c) return; const L = P.bando[q.e ?? q.ids?.[0]] === this.hud.sel.bando && this.hud.sel.bando >= 0 ? faltanDe(P, b, q).slice(0, 3) : []; if (c.hidden !== !L.length) c.hidden = !L.length; while (c.children.length > L.length) c.lastChild.remove(); while (c.children.length < L.length) { const e = document.createElement('button'); e.type = 'button'; e.className = 'muda'; c.append(e); }
    L.forEach((o, n) => { const e = c.children[n], { t, d } = dice(o), no = P.puede(b, { q: 'reponer', blanco: o.i }), f = no ? frasea(no, { eco: P.eco[b], fac: this.suyas, falta: faltan(P.eco[b].r, o.r.$) }) : ''; pon(e, 'h', `<b>${t}</b><span class="cos">${precio(o.r.$, 'chl'.includes(no || '-') ? { [no]: 1 } : {})}</span><span class="por">${f || d}</span>`); if (e.dataset.repone !== String(o.i)) e.dataset.repone = o.i; const v = String(!!no); if (e.getAttribute('aria-disabled') !== v) e.setAttribute('aria-disabled', v); });
  }
  _pone_varios() {
    this._pone_muda(); if (this.P.conLey) this._reponen({ ids: this.hud.sel.lista() }); const P = this.P, t = this.hud.sel.lista().filter((i) => cubre(P, i).k > 0).length; pon(this.e.querySelector('.tapados'), 't', t ? `${t} a cubierto` : ''); const m = this.hud.sel.porTipo(); for (const b of this.e.querySelectorAll('.tarjeta')) censo(b.querySelector('canvas'), P, m.get(+b.dataset.t) ?? []);
  }
  /* ---------- el mar: varios pesqueros, y un campo */
  _arma_botes(id, fac) { this.e.innerHTML = `<p class="cab"><b></b><span></span></p><div class="cola">${this.hud.sel.lista().slice(0, 9).map((i) => `<button type="button" class="lugar" data-edif="${i}" data-globo="t:Quedarse sólo con este. La raya es lo que lleva cargado.">${this._figura('pesq', fac)}<u></u></button>`).join('')}</div>`; }
  _pone_botes() { const P = this.P, v = this.hud.sel.lista(), c = this.e.querySelector('.cab'); pon(c.firstChild, 't', `${v.length} ${POR.pesq.pl.toLowerCase()}`); pon(c.lastChild, 't', deBotes(P, v)); for (const e of this.e.querySelectorAll('.lugar')) pon(e.querySelector('u'), 'width', ((P.carga[+e.dataset.edif] / MAR.carga) * 100).toFixed(0) + '%'); }
  _arma_mar() { const c = this.P.mares[this.hud.sel.mar]; this.e.innerHTML = `<div class="info">${dibujo(c.clase)}<h2>${CAMPO[c.clase].n}</h2><div class="vida"><i></i></div><p class="num"></p></div><div class="texto"><p class="hacia"></p><p class="da"></p><p class="nota"></p></div>`; }
  /** Un campo de mar: qué da y cuánto le queda; quién lo trabaja; cuánto entra y para cuánto alcanza; y cómo se manda a alguien. Al que mira una repetición no se le dice qué hacer. */
  _pone_mar() {
    const P = this.P, s = this.hud.sel, c = P.mares[s.mar], b = this.b, mira = s.bando < 0 || !!this.mira, $ = (q) => this.e.querySelector(q), mios = c.quien.filter((i) => i >= 0 && P.bando[i] === b).length, otros = c.g - mios, e = muelle(P, b, c.x, c.z), r = pesca(P, b, c) * 60, t = duraMar(P, b, c), n = Math.ceil(c.q), hay = s._las((i) => F.pesca[P.tipo[i]] === 1).length;
    pon($('.vida i'), 'width', ((c.q / c.max) * 100).toFixed(1) + '%'); pon($('.vida i'), '--v', 'var(--lit)'); pon($('.num'), 'h', n > 0 ? `${recurso(c.k)}<b>${num(n)}</b> de ${num(c.max)} de ${RECURSO[c.k]}` : 'No queda nada');
    pon($('.hacia'), 't', !c.g ? `Nadie pesca acá: entran ${c.lug} ${POR.pesq.pl.toLowerCase()}` : `${lista([mios && (mira ? `${mios} ${deEl(this.hud.fac[b])}` : plu(mios, 'tuyo', 'tuyos')), otros && `${otros} ${deEl(this.hud.fac[1 - b])}`].filter(Boolean))}, de ${c.lug} que entran`);
    pon($('.da'), 'h', n <= 0 ? '' : e < 0 ? (mira ? '' : `<span class="mal">No tenés dónde descargar</span>`) : `${mios ? `Entran unos ${recurso(c.k)}<b>${num(r * mios)}</b> por minuto${t < Infinity ? `: alcanza para ${minutos(t)}` : ''}` : `Cada ${POR.pesq.n.toLowerCase()} trae unos ${recurso(c.k)}<b>${num(r)}</b> por minuto`}. Se descarga en ${F.muelle[P.tipo[e]] ? `el ${EDI.astillero.n}` : 'el faro'}`);
    pon($('.nota'), 't', mira ? '' : n <= 0 ? 'Se agotó. Los que pescaban acá van solos a otro campo.' : e < 0 ? `Hace falta un ${EDI.astillero.n} tuyo, o el faro.` : !hay ? `Lo trabajan los ${POR.pesq.pl.toLowerCase()}, que salen del ${EDI.astillero.n}.` : c.g >= c.lug ? 'Está completo.' : `Elegí ${POR.pesq.pl.toLowerCase()} y ${di('hacé clic derecho acá', 'tocalo')}.`);
  }
  _arma_nada() {
    const h = this.hud, mirar = h.modoJuego === 'mirar', tip = mirar ? 'Pelean dos computadoras. Tocá una unidad para ver cómo está.' : h.yaEligio ? '' : this.P.modo === 'base' ? di(`Tocá un obrero, o apretá <kbd>C</kbd> dos veces para ir a tu ${EDI.centro.n}.`, `Tocá un obrero, o tu ${EDI.centro.n}.`) : di('Arrastrá una caja sobre tu tropa, o apretá <kbd>Q</kbd> para elegirlos a todos.', 'Tocá a uno de los tuyos, o «Todos».');
    this.e.innerHTML = tip && `<p class="pista">${tip}</p>`;
  }
}

/* ---------- palabras */
export const precio = ($, falta = {}) => RES.filter((k) => $[k] > 0).map((k) => `<span class="${falta[k] ? 'falta' : ''}">${recurso(k)}${num($[k])}</span>`).join('');
/** Lo que las reglas de una facción le están haciendo a eso, en una palabra, o '': es lo mismo que en el campo va con el marco gris. */
function apagado(P, i) { if (!P.conLey) return ''; const suyo_ = P.bando[i] < 2 && suyo(P, P.bando[i]).como?.(P, i); if (suyo_) return suyo_; const q = P.parado[i]; return q & 1 ? 'Cerrado' : q & 2 ? 'Desalojado' : q & 4 ? 'Tapado' : F.edif[P.tipo[i]] ? '' : P.freno[i] < 0.01 ? 'No se mueve' : P.mudo[i] && F.arma[P.tipo[i]] ? 'No tira' : P.freno[i] < 0.35 ? 'Casi no se mueve' : ''; }
/** En qué anda un obrero. */
export function haceObrero(P, i) {
  const k = RECURSO[P.campos[P.campoDe_[i]]?.k ?? RES[P.cargaDe[i]]], n = Math.floor(P.carga[i]);   // lo que lleva encima puede no ser lo del campo que tiene asignado: si lo cambiaron de campo, primero descarga lo viejo
  if (P.oficio[i] === 1) return P.fase[i] === 2 ? `Lleva ${n} de ${RECURSO[RES[P.cargaDe[i]]]}` : P.fase[i] === 1 ? `Junta ${k}` : `Va a juntar ${k}`; if (P.oficio[i] === 3) return 'A resguardo'; if (P.oficio[i] === 4) return 'En lo suyo'; if (P.oficio[i] === 5) return 'Subido';
  if (P.oficio[i] === 2) { const e = P.tarea[i], c = e >= 0 && TIPOS[P.tipo[e]]; return c ? `${P.obra[e] < 1 ? 'Levanta' : enCalma(P, e) ? 'Espera para reparar' : 'Repara'} ${c === 'pueblo' ? 'un pueblo' : un(c)}` : 'Trabaja'; } return P.ord[i] ? 'En camino' : 'Sin trabajo';
}
/** Lo que hace un Pesquero, con el campo en el que anda. `mio`: se le puede mandar. */
function faena(P, i, mio) {
  const b = P.bando[i], c = P.oficio[i] === 6 ? P.mares[P.marDe[i]] : null, e = c ? muelle(P, b, c.x, c.z) : -1;
  if (c) return `${CAMPO[c.clase].n}: ${Math.ceil(c.q) === 1 ? 'queda' : 'quedan'} ${num(Math.ceil(c.q))} de ${RECURSO[c.k]}.${e >= 0 ? ` Descarga en ${F.muelle[P.tipo[e]] ? `el ${EDI.astillero.n}` : 'el faro'}.` : ''}`;
  return !mio ? 'No pelea.' : P.oficio[i] === 7 ? 'Sale solo cuando se vaya el enemigo.' : `${di('Clic derecho en', 'Tocá')} un campo de mar: pescar. Quieto al lado del ${EDI.astillero.n}, se arregla.`;
}
/** ¿Está quieto al lado de un Astillero suyo que lo está arreglando? */
const seArregla = (P, i) => esBarco(TIPOS[P.tipo[i]]) && P.hp[i] < P.hpMax[i] - 0.5 && P.edis[P.bando[i]].some((e) => F.muelle[P.tipo[e]] === 1 && P.obra[e] >= 1 && P.alBorde(e, P.x[i], P.z[i]) <= MAR.cerca);
/** Varios pesqueros: en qué campo anda cada uno, los que van a algún lado, los que no hacen nada, y lo que llevan entre todos. */
function deBotes(P, v) {
  const n = new Map(); let va = 0, nada = 0, lleva = 0; for (const i of v) { lleva += P.carga[i]; const c = P.oficio[i] === 6 ? P.mares[P.marDe[i]] : null; if (c) n.set(c.clase, (n.get(c.clase) ?? 0) + 1); else if (P.ord[i]) va++; else nada++; }
  return lista([...[...n].map(([k, q]) => `${q} en ${CAMPO[k].en}`), va && `${va} en camino`, nada && `${nada} sin trabajo`].filter(Boolean)) + (lleva >= 1 ? `. Llevan ${Math.floor(lleva)} encima` : '');
}
function resumen(P, v) {
  const n = { c: 0, h: 0, l: 0, obra: 0, suyo: 0, va: 0, nada: 0 }; for (const i of v) { const o = P.oficio[i]; n[o === 1 ? P.campos[P.campoDe_[i]]?.k ?? 'va' : o === 2 ? 'obra' : o === 4 ? 'suyo' : P.ord[i] ? 'va' : 'nada']++; }
  return lista([...RES.filter((k) => n[k]).map((k) => `${n[k]} con ${RECURSO[k]}`), n.obra && `${n.obra} levantando`, n.suyo && `${n.suyo} en lo suyo`, n.va && `${n.va} en camino`, n.nada && `${n.nada} sin trabajo`].filter(Boolean));
}
/** Cuántos obreros están levantando o reparando ese edificio. */
const manos = (P, id) => { let n = 0; for (let a = 0, b = P.bando[id], L = P.lista[b]; L && a < P.cuantas[b]; a++) if (P.oficio[L[a]] === 2 && P.tarea[L[a]] === id) n++; return n; };
/** Cómo va la reparación, dicho, o '' si nadie la hace: lo que falta con los que ya están pegándole al martillo, que cambia si se suma gente; o cuánto hay que esperar, que al Centro recién golpeado es un rato y sin decirlo parecen quedarse parados. */
const arreglo = (P, id) => (!(P.hp[id] < P.hpMax[id] - 0.5) || !manos(P, id) ? '' : P.mano[id] > 0 ? `Lo reparan: ${seg(entero(P, id, P.mano[id]))}` : enCalma(P, id) ? `A reparar en ${enCalma(P, id)} s` : 'Van a repararlo');
/** Lo que a ese bando le llega sin hacer nada, en un renglón de su Centro: la plata que entra sola, o cuánto falta para el obrero de regalo. */
const solo = (P, b) => { const n = RES.reduce((s, k) => s + entraSolo(P, b, k), 0), q = faltaRegalo(P, b); return n ? `Entran solos ${num(n)} por minuto` : q == null ? '' : q > 0 ? `Obrero de regalo en ${mmss(q)}` : 'Obrero de regalo: espera lugar'; };
/** «154 de 154»: con la vida de su facción quedan centésimos, y entero no puede decir uno de más. */
const deVida = (P, id) => { const m = Math.round(P.hpMax[id]); return `${num(Math.min(m, Math.ceil(P.hp[id])))} de ${num(m)}`; };
const trueque = (R, da = TRUEQUE.recibe) => `<div class="trueque"><h3>Trueque</h3><div>${R.flatMap((de) => R.filter((a) => a !== de).map((a) => `<button type="button" data-de="${de}" data-a2="${a}" data-globo="trueque:${de}${a}" aria-label="${TRUEQUE.da} de ${RECURSO[de]} por ${da} de ${RECURSO[a]}">${recurso(de)}${TRUEQUE.da}<i>→</i>${recurso(a)}${da}</button>`)).join('')}</div><p class="adentro"></p></div>`;

/** Una celda por unidad, pintada según la vida: se ve de un vistazo cuántas están por caer. */
export function censo(c, P, ids) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  const n = ids.length, h = Math.max(1, Math.round(1 * d)); let col = 1, f = 1; for (f = 1; f < 9; f++) { col = Math.ceil(n / f); if (W / col >= (H / f) * 0.62 || f === 8) break; } const w = Math.min(W / col, 14 * d), a = H / f, v = ids.map((i) => P.hp[i] / P.hpMax[i]).sort((x, y) => y - x);
  v.forEach((q, i) => { const x = Math.round((i % col) * w), y = Math.round(((i / col) | 0) * a), x1 = Math.round(((i % col) + 1) * w) - h, y1 = Math.round((((i / col) | 0) + 1) * a) - h, k = Math.max(1, Math.round((y1 - y) * q)); g.fillStyle = '#33402a'; g.fillRect(x, y, x1 - x, y1 - y); g.fillStyle = q > 0.55 ? '#8cff4a' : q > 0.28 ? '#ffc53d' : '#ff6a4d'; g.fillRect(x, y1 - k, x1 - x, k); });
}
