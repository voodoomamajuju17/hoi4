/**
 * Lo que se ve en la pantalla con las reglas de cada facción. Nada de esto existe en el juego de siempre: lo arma Hud.conecta sólo con `P.conLey`, y al terminar no queda ni un elemento.
 *   el botón grande de la W, siempre en el mismo lugar, y al lado los otros verbos, cada uno con su letra
 *     el verbo con `lee` lleva además su cuenta: cómo va, cuánto le queda y una vela que se achica
 *   arriba, la cuenta de la tregua, y al lado de la gente el contador de la facción (de la caja, si es una sola)
 *   a la izquierda, hasta tres tarjetas fijas si la facción las tiene, y una franja por cada mal momento, de los dos, con su reloj
 *   si junta todo en una sola caja, arriba queda ésa sola, con su dibujo, y con ese dibujo van todos los precios
 *   con un verbo en la mano que tiene de qué elegir, sus tarjetas en el lugar del panel, cada una con su número
 *   los avisos propios, las marcas con precio que se tocan en el campo, y lo que dice la radio
 * Los textos salen de src/facciones/XXX.js: el núcleo manda la clave y nada más.
 */
import { trazo } from './iconos.js';
import { frasea, llena, suNo } from './razones.js';
import { suyo, verbos, conMiedo } from './ley.js';
import { FACCIONES } from '../facciones/index.js';
import { precio, pon, figura } from './panel.js';
import { mmss, num, ETAPAS, deQue } from './fichas.js';
import { enTregua, TREGUA } from '../nucleo/propio/reglas.js';
import { TONO } from '../vista/fx/bandos.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const CALLA = 8000, SOLA = 90000, CADA = 0.12;         // milisegundos entre dos frases de la misma clave, y si la dice sin que nadie le mande nada · cada cuántos segundos se miran los números
const COMO = { ya: 'Sale al apretar', punto: 'Clic en el lugar', linea: 'Apretá en una punta, arrastrá y soltá en la otra' };
const aviso = (P, e) => FACCIONES[P.bandos[e.de]?.fac]?.avisos?.[e.clave];

/** En el inicio, y sólo si la página se abrió con el modo: con qué reglas se juega, la tarjeta de la propia y, de la del otro, la línea que dice a qué le teme. Devuelve lo que lo vuelve a pintar. */
export function opcion(hud) {
  const e = el(`<dl><dt class="de-base">Reglas</dt><dd class="de-base"><div class="seg" role="radiogroup" aria-label="Con qué reglas se juega" data-op="propio"><button type="button" role="radio" data-v="1">Las de cada una</button><button type="button" role="radio" data-v="0">Iguales para todas</button></div></dd></dl>`), t = el('<div class="tarjeta-fac de-base"></div>'), r = hud.$('[data-v=inicio] .reglas'); r.after(t); hud.$('[data-v=inicio] [data-op=nivel]').closest('dl').prepend(...e.children);
  return () => { const o = hud.op, si = +o.propio === 1, F = FACCIONES[o.bando]; r.hidden = si; t.hidden = !si; t.innerHTML = si && F.tarjeta ? `<ol>${F.tarjeta.map((x) => `<li>${x}</li>`).join('')}</ol>${F.unica ? `<p class="unica"><b>Nadie más lo tiene.</b> ${F.unica}</p>` : ''}${F.lema ? `<p class="suyo">«${F.lema}»</p>` : ''}` : ''; const R = FACCIONES[o.rival], teme = si && o.rival !== o.bando && R?.tarjeta?.[2]; if (teme) t.innerHTML += `<p class="contra"><b>Contra ${R.el}:</b> ${teme[0].toLowerCase()}${teme.slice(1)}</p>`; };
}

export class Propio {
  constructor(hud) {
    this.h = hud; this.P = hud.P; this.b = Math.max(0, hud.yo); this.L = hud.entrada?.propio?.L ?? verbos(this.P, this.b); this.t = 0; this.una = null; this.dicho = {}; this.quita = []; this.marcas = new Map(); this.males = new Map();
    const raiz = hud.raiz, manda = hud.yo >= 0; raiz.classList.add('conley'); const pone = (e, a, donde) => { a[donde](e); this.quita.push(() => e.remove()); return e; };
    if (this.L.length && manda) {                         // mirando una repetición no hay nada que apretar
      const [V, ...otros] = this.L[0].q === 'propio' ? this.L : [null, ...this.L]; this.caja = pone(el('<div class="verbo pz"></div>'), hud.$('.abajo'), 'append'); for (const v of [...otros].reverse()) this.caja.append(this._boton(v)); if (V) this.caja.append(this._boton(V, true)); this.caja.classList.toggle('cuatro', otros.length > 2); this.caja.classList.toggle('parejos', this.L.some((v) => v.lee)); this.caja.classList.toggle('solo', this.L.length === 1);
      this.caja.addEventListener('mousedown', (e) => { const b = e.target.closest('button'); e.preventDefault(); if (b && e.button === 0) this.h.entrada?.accion(b.dataset.verbo, e.shiftKey); });
      this.caja.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && e.detail === 0) { this.h.entrada?.accion(b.dataset.verbo, e.shiftKey); this.h.entrada?.propio?.alza(); } });   // con el teclado, sin mouse
      this.cartas = pone(el('<div class="pz opciones" hidden><div class="cartas cinco"></div></div>'), hud.$('.medio'), 'append'); this.cartas.addEventListener('mousedown', (e) => { const b = e.target.closest('button'), v = this.h.entrada?.propio; e.preventDefault(); if (b && e.button === 0 && v?.V) v.numero(+b.dataset.n); });
      const alza = (e) => { if (e.button === 0) this.h.entrada?.propio?.alza(); }; window.addEventListener('mouseup', alza); this.quita.push(() => window.removeEventListener('mouseup', alza));
    }
    // el mío, al lado de la gente; el del otro, si se ve, cuelga del costado con su nombre: en la barra de arriba no entran los dos
    this.cuentas = [0, 1].map((k) => { const b = k ? 1 - this.b : this.b, c = suyo(this.P, b).cuenta; if (!c?.lee || (k && !c.ajena)) return null; const n = FACCIONES[this.P.bandos[b].fac].n, e = pone(el(`<div class="${k ? 'delotro pz' : 'rec suya'}">${k ? `<span>${n}</span>` : ''}${c.disco ? '<i class="disco"></i>' : trazo(c.dibujo ?? 'galon')}<b></b><small></small></div>`), hud.$(k ? '.costado' : suyo(this.P, b).caja ? '.rec[data-r=h]' : '.rec.gente'), k ? 'prepend' : 'after'); e.dataset.globo = `t:${k ? `${n}: ` : ''}${c.n}${c.dice ? `. ${c.dice}` : ''}`; if (c.gente && !k) { const g = hud.$('.rec.gente'); g.hidden = true; this.quita.push(() => { g.hidden = false; }); } return { b, c, e, n: k ? `${n}: ` : '' }; });
    // las tarjetas: las mías, y las de la que deja ver las suyas. Mirando una repetición no están sus botones, así que se ven las de los dos
    this.filas = [0, 1].flatMap((k) => { const b = k ? 1 - this.b : this.b, p = suyo(this.P, b), lee = [!k && p.filas, (k || !manda) && p.ajenas]; return lee.map((f, a) => f && { b, lee: f, siempre: a, n: FACCIONES[this.P.bandos[b].fac].n, e: pone(el(`<div class="filas${a ? ` ajenas ${k ? 'suyas' : 'mias'}` : ''}"></div>`), hud.$('.costado'), 'prepend') }).filter(Boolean); }); this.franjas = pone(el('<div class="males" role="status"></div>'), hud.$('.costado'), 'append'); this.capa = pone(el('<div class="precios"></div>'), raiz, 'prepend'); if (manda) this._teclas();
    if (this.P.t < 1 && manda) { hud.aviso('tregua', `Tregua: hasta las ${mmss(TREGUA)} nadie le saca vida a nadie`, null, null, null, 'bien'); this.habla('arranca'); }
  }
  _boton(V, grande) { const e = el(`<button type="button" class="${grande ? 'grande' : 'otro'}${V.tecla.startsWith('Mayús+') ? ' doble' : ''}" data-verbo="${V.q}">${trazo(V.dibujo ?? 'galon')}<span>${V.n}</span><small></small><kbd>${V.tecla.replace('Mayús+', '⇧')}</kbd>${V.mantiene ? '<i class="anillo"></i>' : ''}${V.lee ? '<em></em><i class="vela"></i>' : ''}</button>`); e.dataset.globo = this._globo(V); return e; }
  /** Lo que dice el botón con el mouse encima. `mas`, y `n` y `largo`: lo que cambia mientras se juega, si su `lee` lo trae. `no`: ahora apretarlo no hace nada, así que no se dice cómo sale. */
  _globo(V, mas, no = false, { n = V.n, largo = V.largo } = {}) { const seg = String(V.mantiene).replace('.', ','); return `t:<b>${n}</b>${mas ?? V.ayuda ? `. ${mas ?? V.ayuda}` : ''}.${no || (V.mantiene && !largo) ? '' : ` ${V.como ?? COMO[V.forma]}.`}${V.mantiene && !largo ? (no ? '' : ` Dejalo apretado ${seg} s.`) : V.mantiene ? ` Si lo mantenés apretado ${seg} s: ${largo}.` : ''}`; }
  /** La ayuda de F1 dice lo que hay: la W es del verbo, y el grupo pasa a la Y. De lo que hace apretada, el nombre: lo que va antes de la primera coma de `largo`. */
  _teclas() {
    if (suyo(this.P, this.b).obra) for (const t of this.h.raiz.querySelectorAll('[data-v=teclas] td')) if (t.textContent.includes(', levantar o ')) { const viejo = t.textContent; t.textContent = viejo.replace(', levantar o ', ' o '); this.quita.push(() => { t.textContent = viejo; }); }   // lo suyo no lo levantan los obreros
    const kbd = [...this.h.raiz.querySelectorAll('[data-v=teclas] tr')].find((r) => r.querySelector('kbd')?.textContent === 'W'); if (!kbd || !this.L.length) return; if (this.L.some((V) => V.tecla === 'W')) { const viejo = kbd.innerHTML; kbd.querySelector('kbd').textContent = 'Y'; this.quita.push(() => { kbd.innerHTML = viejo; }); }
    if (!conMiedo(this.P, this.b)) { const z = [...this.h.raiz.querySelectorAll('[data-v=teclas] tr')].find((r) => r.querySelector('kbd')?.textContent === 'Z'); if (z) { z.hidden = true; this.quita.push(() => { z.hidden = false; }); } }
    const s = el(`<section><h3>${FACCIONES[this.P.bandos[this.b].fac].n}</h3><table><tbody>${this.L.map((V) => `<tr><td>${V.tecla.split('+').map((k) => `<kbd>${k}</kbd>`).join(' + ')}</td><td>${V.n}${V.ayuda ? `: ${V.ayuda[0].toLowerCase()}${V.ayuda.slice(1)}` : ''}${V.mantiene && V.forma === 'ya' ? `. Apretada ${String(V.mantiene).replace('.', ',')} s${V.largo ? `, ${V.largo.split(',')[0]}` : ''}` : ''}</td></tr>`).join('')}</tbody></table></section>`); this.h.raiz.querySelector('[data-v=teclas] .cols').lastElementChild.append(s); this.quita.push(() => s.remove());
  }
  suelta() { this.quita.forEach((f) => f()); this.h.raiz.classList.remove('conley', 'apunta', 'unacaja'); this.h.raiz.style.removeProperty('--moneda'); }

  /* ---------- textos */
  /** Lo que dice la franja de abajo mientras se apunta. */
  instruccion(V) { return `<b>${V.n}</b> ${V.como ?? COMO[V.forma]}. ${V.opciones ? `Con el 1 al ${V.opciones(this.P, this.b).length} elegís cuál. ` : ''}Con Mayús, queda para otro. Esc cancela.`; }
  /** Hasta cuándo no se tira, para el reloj de arriba; '' si ya se puede. Cuando se termina, lo dice una vez. */
  tregua() { const hay = enTregua(this.P); if (this.habia && !hay && this.h.yo >= 0) this.h.aviso('tregua', 'Se terminó la tregua: desde ahora se tira', null, null, null, 'ambar'); this.habia = hay; return hay ? `tregua ${mmss(Math.ceil(TREGUA - this.P.t))}` : ''; }
  /** Salió un verbo. `luego`: quedó para después, y por qué. */
  mando(V, luego, x, z) { if (luego) this.h.aviso('luego', luego, x, z, null, 'ambar'); this.habla(V.frase ?? (V.q === 'propio' ? 'gesto' : 'propio')); this.t = 0; }
  /** La radio, con quien la diría: `voz` es un nombre, o uno por clave de frase. Una frase por orden, y la misma clave no se repite enseguida. `d`: el aviso, si la frase lleva algún número suyo. Si el verbo principal sale dos veces seguidas, a la segunda dice la de `gesto2`. */
  habla(clave, d, calla = CALLA) {
    if (this.h.yo < 0) return; const F = FACCIONES[this.P.bandos[this.b].fac], de = F.voz?.[clave], ya = performance.now(); if (de) { this.van = this.antes === clave ? this.van + 1 : 0; this.antes = clave; } const L = (de && this.van % 2 && F.propio?.frases?.[`${clave}2`]) || (F.propio?.frases?.[clave] ?? F.frases[clave]); if (!L?.length || ya - (this.dicho[clave] ?? -1e9) < calla) return; this.dicho[clave] = this.hablo = ya; this.n = (this.n ?? 0) + 1;
    const e = this.h.$('.dice'), w = llena(L[this.n % L.length], d), v = F.voz, b = document.createElement('b'); b.textContent = (typeof v === 'string' ? v : v?.[clave] ?? v?.todas) ?? F.n; e.replaceChildren(b, ` ${w}`); e.style.setProperty('--dura', `${Math.max(2.6, 1 + w.length * 0.065).toFixed(1)}s`); e.classList.remove('va'); void e.offsetWidth; e.classList.add('va');
  }
  /** Lo que se dice de algo que pasó (un pueblo, una baja, un edificio que cayó): sólo si esa facción tiene escrita la suya en `propio.frases`, de vez en cuando y sin tapar a otra. */
  comenta(clave) { if (FACCIONES[this.P.bandos[this.b].fac].propio?.frases?.[clave] && performance.now() - (this.hablo ?? -1e9) > 3000) this.habla(clave, null, SOLA); }
  /** Los datos de un aviso para el que lo lee: `{h}` es cómo llama ése a la chatarra, si junta todo en una sola caja. */
  _datos(e, b) { return { h: deQue(this.P.bandos[b].fac, 'h'), ...e }; }
  /** Un aviso propio: a cada uno el suyo, y al que no tiene texto no se le dice nada. Los malos momentos van aparte, en su franja. */
  avisa(e) {
    const P = this.P, A = aviso(P, e), mio = e.de === this.b, voz = A?.frase ?? (e.mal ? 'mal' : ''), t = llena(mio ? A?.mio : A?.suyo, this._datos(e, this.b)), hay = Number.isFinite(e.x); if (hay && (t || e.mal)) this.h.radar?.destello(e.x, e.z, e.mal && mio ? undefined : TONO.claro, 5);
    if (e.mal) { this.h.marcaLugar(e.x, e.z); this.h.sonido?.ui?.(mio ? 'base' : 'pueblo'); } if (mio && voz) this.habla(voz, e); if (e.mal) return this._franjas(); if (!t) return; const va = hay && A.va !== false;
    this.h.aviso(`propio ${e.clave}`, t, va ? e.x : null, va ? e.z : null, null, (Array.isArray(A.tono) ? A.tono[mio ? 0 : 1] : A.tono) ?? (mio ? 'bien' : 'ambar'));
  }
  /** Lo mismo cuando se mira una repetición: una vez por aviso, y con las palabras del que lo ve de afuera. */
  relata(e) { const t = e.bando !== e.de && !e.mal && llena(aviso(this.P, e)?.suyo, this._datos(e, e.bando)); if (t) this.h.aviso(`propio ${e.clave}`, t, e.x, e.z, null, 'ambar'); }
  /** En una repetición, qué verbo fue: su nombre, un momento, donde lo mandó. */
  dice(o, x, z) { const V = this.L.find((v) => v.v === o.v && (v.k === undefined || v.k === o.k)); if (V) this.h.aviso(`propio ${o.v}`, V.dicho?.(o) ?? V.n, x, z, null, 'bien'); }

  /* ---------- cada cuadro */
  actualiza(dt) {
    this._precios(); const P = this.P, p = this.h.entrada?.propio, a = p?.aprieta; if (a) for (const b of this.caja?.querySelectorAll('.anillo') ?? []) pon(b, '--f', b.parentElement.dataset.verbo === a.V.q ? a.f.toFixed(3) : '0'); else if (this.apretaba) for (const b of this.caja?.querySelectorAll('.anillo') ?? []) pon(b, '--f', '0'); this.apretaba = !!a;
    this.h.raiz.classList.toggle('apunta', !!p?.V); if ((this.t -= dt) > 0) return; this.t = CADA;
    if (p && this.caja) for (const b of this.caja.children) {
      const V = this.L.find((v) => v.q === b.dataset.verbo), { no, en, datos } = p.estado(V), d = { q: 'propio', en, datos, fac: P.bandos[this.b].fac, eco: P.eco[this.b] }, puesta = String(p.V === V || (!!V.funda && this.h.entrada.obra?.tipo === V.funda)); if (b.getAttribute('aria-pressed') !== puesta) b.setAttribute('aria-pressed', puesta);
      const si = String(!!no); if (b.getAttribute('aria-disabled') !== si) b.setAttribute('aria-disabled', si); if (V.lee) { this._vela(b, V, V.lee(P, this.b, p.elegidos(V), p.kDe(V)) ?? {}, !no ? '' : no === 'espera' && en > 0 ? mmss(Math.ceil(en)) : corto(no, V, d)); continue; } const reloj = no === 'espera' && en > 0; b.classList.toggle('tarda', reloj); pon(b.querySelector('small'), 't', !no ? '' : reloj ? mmss(Math.ceil(en)) : corto(no, V, d, b.offsetWidth > 100));
    }
    this._opciones(p); this._caja();
    for (const c of this.cuentas) if (c) { c.e.hidden = c.b === this.b && !!this.h.repite?.V && this.h.repite.ojo === 1; if (c.c.gente && c.b === this.b) this.h.$('.rec.gente').hidden = !c.e.hidden;   // en una repetición, si se miran los números del otro, el mío no va
      const r = c.c.lee(P, c.b) ?? {}, falta = Number.isFinite(r.reloj) ? Math.max(0, Math.ceil(r.reloj - P.t)) : -1; const yasta = c.b === this.b && this.una; if (yasta && falta < 0 && !r.dice) c.e.hidden = true;   // el número ya es la caja: acá va sólo para cuánto alcanza
      pon(c.e.querySelector('b'), 't', r.v != null && !yasta ? `${num(r.v)}${r.de != null ? `/${num(r.de)}` : ''}` : ''); pon(c.e.querySelector('small'), 't', falta >= 0 ? mmss(falta) : r.dice ?? ''); c.e.classList.toggle('mal', r.tono === 'mal'); c.e.classList.toggle('corre', falta >= 0); if (r.globo) { const g = `t:${c.n}${c.c.n}${r.globo}`; if (c.e.dataset.globo !== g) c.e.dataset.globo = g; }
      if (r.parte != null) { const i = c.e.querySelector('.tira,.disco') ?? c.e.appendChild(el('<i class="tira"></i>')); if (c.c.disco) i.classList.toggle('pasa', r.raya > 0 && r.parte >= r.raya); pon(i, '--f', r.parte.toFixed(3)); pon(i, '--r', (r.raya ?? -1).toFixed(3)); }
    }
    this._filas(); this._franjas();
  }
  /** Las tarjetas de lo que se puede elegir, mientras el verbo está en la mano: la misma forma que las del panel, y en su lugar. */
  _opciones(p) {
    const D = this.cartas; if (!D) return; const V = p?.V, L = V?.opciones?.(this.P, this.b); if (D.hidden !== !L) D.hidden = !L; if (!L) return; const P = this.P, b = this.b, eco = P.eco[b], fac = P.bandos[b].fac, C = D.firstChild, esta = p.kDe(V); while (C.children.length > L.length) C.lastChild.remove(); while (C.children.length < L.length) C.append(el('<button type="button" class="carta"></button>'));
    L.forEach((o, n) => {
      const e = C.children[n], { no: q, en, datos } = p.estado(V, o.k), et = o.et ?? P.ley[b].cosa(P, b, o.k)?.et, no = q === 'espera' || q === 'tregua' ? (et > eco.et ? 'etapa' : '') : q, d = { q: 'propio', k: o.k, en, datos, fac, eco, et }; e.dataset.n = n + 1; e.classList.toggle('puesta', o.k === esta);   // el reloj es de todas: lo lleva el botón. Y no es `data-k`, que es lo que se encarga: tocarla no pide nada
      pon(e, 'h', `${figura(o.k, fac, eco, fac)}<span class="nom${o.n.length > 12 ? ' largo' : ''}">${o.n}</span><kbd>${n + 1}</kbd><span class="cos">${o.antes ? `<i>${o.antes}</i>` : ''}${precio(o.$, no === 'h' ? { h: 1 } : {})}</span><span class="por">${no === 'etapa' && d.et ? `Falta ${ETAPAS[d.et].n}` : no ? frasea(no, d) : o.dice ?? ''}</span>`); const si = String(!!no); if (e.getAttribute('aria-disabled') !== si) e.setAttribute('aria-disabled', si); const g = `t:${o.globo ?? ''}`; if (o.globo && e.dataset.globo !== g) e.dataset.globo = g;
    });
  }
  /** Una sola caja (`propio.caja`): los otros dos números no van, y el dibujo es el suyo, arriba y en cada precio. En una repetición, según de quién se miren los números. */
  _caja() {
    const b = this.h.repite?.V && this.h.repite.ojo === 1 ? 1 - this.b : this.b, C = suyo(this.P, b).caja ?? null; if (C === this.una) return; this.una = C; const R = this.h.raiz; R.classList.toggle('unacaja', !!C);
    if (C) R.style.setProperty('--moneda', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="2">${C.dibujo}</svg>`)}")`); else R.style.removeProperty('--moneda');
  }
  /** Lo que dice esa caja con el mouse encima, o '' si no la hay. */
  globoCaja() { const C = this.una, P = this.P, b = this.h.repite?.V && this.h.repite.ojo === 1 ? 1 - this.b : this.b; if (!C) return ''; const n = this.h.juntan?.h ?? 0; return `<h3>${C.n[0].toUpperCase()}${C.n.slice(1)}</h3><p>Entran <b>${num(P.eco[b].entra.h)}</b> por minuto, de lo que sea: ${n === 1 ? 'junta un obrero' : n ? `juntan ${n} obreros` : 'no junta nadie'}.${C.dice ? `<br>${C.dice(P, b)}` : ''}</p>`; }
  /** El botón que lleva su cuenta: qué da o cuánto va, abajo el reloj, o por qué no, y la vela, que es lo que queda. Mientras corre no va apagado, aunque apretarlo no haga nada. */
  _vela(b, V, r, no) {
    const P = this.P, falta = r.reloj > P.t ? r.reloj - P.t : 0; pon(b.querySelector('small'), 't', r.dice ?? ''); pon(b.querySelector('em'), 't', falta ? mmss(Math.ceil(falta)) : no || r.pie || ''); pon(b, '--f', falta && r.de ? Math.min(1, falta / r.de).toFixed(3) : '0');
    b.classList.toggle('corre', falta > 0); b.classList.toggle('mal', r.tono === 'mal'); b.classList.toggle('bien', r.tono === 'bien'); const g = this._globo(V, r.globo, !!no, r); pon(b.querySelector('span'), 't', r.n ?? V.n); if (b.dataset.globo !== g) b.dataset.globo = g;
  }
  /** Las tarjetas fijas (`propio.filas`, las del dueño; `propio.ajenas`, las que ve el otro), hasta tres por bando: cuál es, cómo está y su reloj. Tocarla elige a los suyos y lleva al lugar. */
  _filas() { for (const g of this.filas) this._tarjetas(g); }
  _tarjetas({ b: de, lee, siempre, n, e: F_ }) {
    const P = this.P; F_.hidden = !siempre && !!this.h.repite?.V && this.h.repite.ojo !== de; const L = (lee(P, de) ?? []).slice(0, 3); while (F_.children.length > L.length) F_.lastChild.remove();
    L.forEach((f, k) => {
      let e = F_.children[k]; if (!e) { e = el('<button type="button"><b></b><span></span><small></small></button>'); e.onclick = () => { const { ids, x, z } = e._f, s = this.h.sel, v = ids?.filter((i) => s.propia(i)) ?? []; e.blur(); if (v.length) s.pon(v); if (Number.isFinite(x)) this.h.camara.va(x, z); }; F_.append(e); }
      e._f = f; const [b, s, r] = e.children; if (!f.dibujo) pon(b, 't', f.n); else if (b.dataset.d !== f.n) { b.dataset.d = f.n; b.innerHTML = trazo(f.dibujo); e.dataset.globo = `t:<b>${n}: ${f.n}</b>${f.globo ? `. ${f.globo}` : ''}`; } pon(s, 't', f.dice ?? ''); pon(r, 't', f.reloj > P.t ? mmss(Math.ceil(f.reloj - P.t)) : ''); e.classList.toggle('mal', f.tono === 'mal'); e.classList.toggle('bien', f.tono === 'bien'); if (f.de) { const v = f.reloj > P.t ? Math.min(1, (f.reloj - P.t) / f.de) : 0; pon(e, '--f', v.toFixed(3)); e.classList.toggle('corre', v > 0); }
    });
  }
  /** Una franja por mal momento: primero los míos. */
  _franjas() {
    const P = this.P, hay = new Set(); for (const b of [this.b, 1 - this.b]) for (const m of P.mal[b]) {
      const k = `${b} ${m.clave}`, mio = b === this.b, A = aviso(P, { de: b, clave: m.clave }), t = llena(mio ? A?.mio : A?.suyo, m); if (!t) continue; hay.add(k); let e = this.males.get(k);
      if (!e) { e = el(`<button type="button" class="malo ${mio ? 'mio' : 'suyo'}"><span></span><b></b></button>`); e.onclick = () => { const q = P.mal[b].find((x) => x.clave === m.clave); if (q) this.h.camara.va(q.x, q.z); e.blur(); }; this.males.set(k, e); if (mio) { const s = this.franjas.querySelector('.suyo'); this.franjas.insertBefore(e, s); } else this.franjas.append(e); }
      pon(e.firstChild, 't', t); pon(e.lastChild, 't', m.hasta ? mmss(Math.max(0, Math.ceil(m.hasta - P.t))) : '');
    }
    for (const [k, e] of this.males) if (!hay.has(k)) { e.remove(); this.males.delete(k); }
  }
  /** Los cartelitos con precio que las facciones ponen en el campo: se piden en cada cuadro (vista/propio/piezas.js) y acá son botones de verdad. */
  _precios() {
    const L = (this.h.yo >= 0 && this.h.vistas?.piezas.precios) || new Map(), P = this.P, cam = this.h.camara; for (const [k, e] of this.marcas) if (!L.has(k)) { e.remove(); this.marcas.delete(k); }
    for (const [k, d] of L) {
      let e = this.marcas.get(k); if (!e) { e = el('<button type="button" class="precio"><i class="que"></i><span></span><span class="cos"></span></button>'); e.onclick = () => { const p = this.h.entrada?.propio, o = e._o; e.blur(); if (p && o) p.manda({ q: 'propio1', v: o.v }, { q: 'propio', ...o }); }; this.capa.append(e); this.marcas.set(k, e); }
      e._o = d.o; pon(e.firstChild, 'h', d.dibujo ? trazo(d.dibujo) : ''); pon(e.children[1], 't', d.texto ?? ''); pon(e.lastChild, 'h', d.$ ? precio(d.$, Object.fromEntries(['c', 'h', 'l'].filter((r) => (d.$[r] ?? 0) > P.eco[this.b].r[r]).map((r) => [r, 1]))) : ''); const no = String(!!d.no); if (e.getAttribute('aria-disabled') !== no) e.setAttribute('aria-disabled', no); if (d.no) e.title = frasea(d.no, { q: 'propio', fac: P.bandos[this.b].fac }); else if (e.title) e.title = '';
      const s = cam.pantalla(d.x, this.h.mapa.alto(d.x, d.z) + (d.alto ?? 3), d.z), ve = s.z <= 1 && s.x > 0 && s.y > 0 && s.x < innerWidth && s.y < innerHeight; e.hidden = !ve; if (ve) e.style.transform = `translate(${Math.round(s.x)}px,${Math.round(s.y)}px) translate(-50%,-100%)`;
    }
  }
}
/** El mismo «no», para un botón: entero si es ancho; si no, en dos palabras. Con una sola caja, lo que ella diga cuando no alcanza. Primero a quién hay que elegir, después el corto de la facción si lo tiene. */
const CORTO = { tregua: 'Tregua', tiros: 'Le tiran', manda: 'No hacen caso', c: 'Falta comida', h: 'Falta chatarra', l: 'Falta litio', etapa: 'Falta etapa', cupo: 'Sin lugar' }, ELEGI = { obreros: 'Elegí obreros', tropa: 'Elegí tropa' };
const corto = (no, V, d, ancho) => (no === 'quienes' && V.elegi) || ('chl'.includes(no) && FACCIONES[d.fac]?.propio?.caja?.corto) || suNo(d.fac, no, d, true) || (!suNo(d.fac, no, d) && no === 'quienes' ? ELEGI[V.quien] ?? 'Elegí quién' : ancho ? frasea(no, d) : CORTO[no] ?? 'Ahora no');
