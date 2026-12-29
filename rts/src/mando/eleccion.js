/**
 * Con quién se juega y contra quién: las dos tarjetas del inicio. Arriba de cada una, la elegida con sus fotos, su escudo y quiénes son; abajo, las diez, siempre con nombre.
 * Nadie pelea contra sí mismo: la propia no está entre los rivales, y si elegís la que era rival, se cambian los lugares.
 *   elegidas(guarda) → { bando, rival } de la última vez · elige(op, 'bando' | 'rival', v) cambia `op` · eleccion() el armado · pinta(raiz, op)
 * Las fotos salen de la tira de retratos de la elegida, que en la partida hace falta igual: ver las diez no baja nada.
 */
import { FACCIONES, LISTA, AZAR } from '../facciones/index.js';
import { ESCUDO, icono } from './iconos.js';
import { POR, letras } from './fichas.js';
import { retrato } from './panel.js';

const LADOS = [['bando', 'Tu facción', LISTA], ['rival', 'Contra', [...LISTA, AZAR]]], DADO = icono('azar'), otra = (f) => LISTA.find((k) => k !== f);

export function elegidas(guarda) { const vale = (v) => (LISTA.includes(v) ? v : null), bando = vale(guarda.get('bando')) ?? LISTA[0], r = guarda.get('rival'), rival = r === AZAR ? r : vale(r); return { bando, rival: rival && rival !== bando ? rival : otra(bando) }; }
export function elige(op, lado, v) { if (lado === 'rival') { if (v !== op.bando) op.rival = v; return; } if (v === op.rival) op.rival = op.bando; op.bando = v; }

export const eleccion = () => `<div class="eligen">${LADOS.map(([k, t, L]) => `<section class="elige" data-lado="${k}"><div class="ella"></div><div class="diez" role="radiogroup" aria-label="${t}" data-op="${k}">${L.map((f) => `<button type="button" role="radio" data-v="${f}">${ESCUDO[f] ?? DADO}<b>${FACCIONES[f]?.n ?? 'Al azar'}</b></button>`).join('')}</div></section>`).join('')}</div>`;

/** `op`: { bando, rival }. Quién está marcado lo pone el inicio, como en el resto de las opciones. */
export function pinta(raiz, op) {
  for (const [k, t] of LADOS) {
    const e = raiz.querySelector(`[data-lado=${k}]`), f = op[k], F = FACCIONES[f]; if (k === 'rival') for (const b of e.querySelectorAll('.diez button')) b.hidden = b.dataset.v === op.bando;
    if (e.dataset.de === f) continue; e.dataset.de = f;
    e.firstChild.innerHTML = `<h2><small>${t}</small>${F?.n ?? 'Al azar'}</h2>${F ? ESCUDO[f] : DADO}<span class="fotos">${F ? ['tan', 'fus'].map((u) => `<i class="foto" ${retrato(f, POR[u].foto)}></i>`).join('') : ''}</span><p>${F?.quienes ?? `Se sortea al empezar, entre las otras ${letras(LISTA.length - 1)}.`}</p>`;
  }
}
