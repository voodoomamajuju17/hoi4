// Arma la maqueta de pantalla: una página sola, sin red. node arma.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { MAPA } from '../../../../../shooter/src/mundo/mapa.js';
import { estepa } from '../../../../src/nucleo/mapa.js';
import { FACCIONES as FAC } from '../../../../src/facciones/index.js';
import { icono, ESCUDO, dibujo, recurso } from '../../../../src/mando/iconos.js';
import { chance, pc } from './chance.mjs';
const A = new URL('../../../../../', import.meta.url).pathname, AQ = new URL('./', import.meta.url).pathname, b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`, img = (f) => b64(f, 'image/webp');
const M = Object.fromEntries(MAPA.map((m) => [m.id, m]));

/* ---------- la guerra que se muestra: turno 5 */
const CARGA = { fus: 1, at: 2, exp: 3, art: 8, nav: 9, tan: 12 }, NOM = { fus: ['Fusilero', 'Fusileros'], at: ['Antitanque', 'Antitanques'], exp: ['Explorador', 'Exploradores'], art: ['Artillería', 'Artillerías'], nav: ['Nave', 'Naves'], tan: ['Tanque', 'Tanques'] }, LUG = { fus: 0, at: 1, tan: 2, exp: 3, nav: 4, art: 6 };
const EDI = { centro: 0, vivienda: 1, huerta: 2, deposito: 3, cuartel: 4, fabrica: 5, arsenal: 6, pista: 7, nido: 8, canon: 9 };
const carga = (t) => Object.entries(t).reduce((s, [k, n]) => s + CARGA[k] * n, 0);
const MIL = { fus: 4, at: 2 }, suma = (...L) => { const r = {}; for (const t of L) for (const k in t) r[k] = (r[k] ?? 0) + t[k]; return r; };
const mio = { tan: 1, fus: 5, at: 3 }, apoyo = { exp: 2, at: 2, fus: 4 }, puestoMio = { fus: 2, at: 1 }, suyo = { exp: 1, fus: 3 }, suApoyo = { tan: 1, fus: 4 };
const G = {
  bue: { d: 'EFE', o: ['fab', 'def', 'pto', 'cas'], p: 6 }, stg: { d: 'EFE', o: ['def'], p: carga(puestoMio) }, pat: { d: 'EFE', o: [], p: 0 }, mag: { d: 'EFE', o: [], p: 0 }, gua: { d: 'EFE', o: [], p: 0 }, spa: { d: 'EFE', o: ['cas'], p: 0, mil: 5 },
  cus: { d: 'NAS', o: ['fab', 'def', 'pto'], p: 6 }, alt: { d: 'NAS', o: ['cas'], p: carga(suyo) }, bog: { d: 'NAS', o: ['pto'], p: 2 }, lla: { d: 'NAS', o: [], p: 0 }, ama: { d: 'ANA', o: [], p: 2 }, nor: { d: 'ANA', o: ['def'], p: 4 },
};
for (const m of MAPA) G[m.id] ??= { d: m.de ?? 'ANA', o: [], p: 0, lejos: 1 };
const guar = (k) => (G[k].mil ?? 8) + G[k].p, rinde = (k) => Math.max(1, Math.min(4, Math.round((M[k].g + M[k].i + M[k].c) / 3))) + G[k].o.filter((o) => o === 'cas' || o === 'pto').length + (k === 'bue' || k === 'cus' ? 4 : 0);
const entra = Object.keys(G).filter((k) => G[k].d === 'EFE').reduce((s, k) => s + rinde(k), 0), PLATA = 14;
const pAlt = { a: carga(mio), ap: carga(apoyo), q: guar('alt'), dap: carga(suApoyo), o: G.alt.o };
const cAlt = chance(pAlt), cAma = chance({ a: carga(mio), ap: carga(apoyo), q: guar('ama') }), cNor = chance({ a: carga(mio), ap: carga(apoyo), q: guar('nor'), o: ['def'] });
console.log({ entra, mio: carga(mio), apoyo: carga(apoyo), alt: guar('alt'), suApoyo: carga(suApoyo), cAlt, cAma, cNor, stg: guar('stg'), rindeAlt: rinde('alt') });

/* ---------- mapa */
const K = 7, CX = 778, CY = 474, X = (x) => CX + (x + 93.5) * K, Y = (y) => CY + (y - 37.5) * K, camino = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => `${X(+a).toFixed(1)} ${Y(+b).toFixed(1)}`);
const mez = (a, b, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const PISO = Object.fromEntries(Object.keys(FAC).map((f) => [f, mez(FAC[f].tonos[2], '#1a2016', .3)])); PISO.EFE = '#49712f'; PISO.NAS = '#7d6722'; PISO.ANA = '#4a4d42';
const FILO = Object.fromEntries(Object.keys(FAC).map((f) => [f, mez(FAC[f].escudo.filo, '#1a2016', .35)])); FILO.EFE = '#b5f27f'; FILO.NAS = '#f5d452'; FILO.ANA = '#878b7b';
const vista = MAPA.filter((m) => { const n = [...m.d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)], xs = n.map((q) => X(+q[1])), ys = n.map((q) => Y(+q[2])); return Math.max(...xs) > -40 && Math.min(...xs) < 1640 && Math.max(...ys) > -40 && Math.min(...ys) < 940; });
const orden = ['ANA', ...Object.keys(FAC).filter((f) => f !== 'EFE' && f !== 'NAS'), 'NAS', 'EFE'], TRAMA = { nieve: 'tSierra', selva: 'tSelva', estepa: 'tPasto', costa: 'tPasto', desierto: 'tArena', ciudad: 'tPasto', puerto: 'tPasto' };
const tierra = orden.map((f) => { const L = vista.filter((m) => G[m.id].d === f); return L.length ? `<g><g fill="none" stroke="${FILO[f]}" stroke-width="${f === 'EFE' || f === 'NAS' ? 4.4 : 2.4}" stroke-linejoin="round">${L.map((m) => `<path d="${camino(m.d)}"/>`).join('')}</g>${L.map((m) => `<path d="${camino(m.d)}" fill="${PISO[f]}" stroke="rgba(8,12,5,.62)" stroke-width="1.4" stroke-linejoin="round"/><path d="${camino(m.d)}" fill="url(#${TRAMA[m.t] ?? 'tPasto'})"/>`).join('')}</g>` : ''; }).join('');
const costa = vista.map((m) => `<path d="${camino(m.d)}"/>`).join('');
const grati = Array.from({ length: 16 }, (_, i) => `M${X(-220 + i * 20)} 0V900M0 ${Y(-60 + i * 20)}H1600`).join('');
const flecha = (p, clase, id) => `<path class="fl ${clase} caja" d="${p}"/><path class="fl ${clase}" d="${p}" marker-end="url(#p${id})"/>`;
const punta = (id, c) => `<marker id="p${id}" viewBox="0 0 10 10" refX="5.4" refY="5" markerWidth="3.1" markerHeight="3.1" orient="auto-start-reverse"><path d="M0 0.300L9.500 5 0 9.700 2.400 5z" fill="${c}"/></marker>`;

/* piezas sobre el mapa, en píxeles de 1600 × 900 */
const foto = (t, l, w, extra = '') => `<i class="foto ${t}" style="--l:${l};width:${w}px;${extra}"></i>`;
const en = (x, y, h, c = '') => `<div class="en ${c}" style="left:${x}px;top:${y}px">${h}</div>`;
const GUA = icono('guardia'), rot = (k, x, y, c = '') => en(x, y, `<b>${M[k].n}</b><span>${GUA}${guar(k)}</span>`, `rot ${G[k].d === 'EFE' ? 'mia' : G[k].d === 'NAS' ? 'suya' : ''} ${c}`);
const ejer = (x, y, t, l, n, de, c = '') => en(x, y, `${foto(t, l, 86)}<span class="ch"><i>${ESCUDO[de]}</i>${n}</span>`, `ejer ${c}`);
const flota = (x, y, f, n, txt, c = '') => en(x, y, `<img src="${img(AQ + `arte/${f}_mar.webp`)}" alt=""><span class="ch"><i>${ESCUDO[f]}</i>${n}</span>${txt ? `<small>${txt}</small>` : ''}`, `flota ${c}`);
const blanco = (x, y, p, c = '') => en(x, y, `${icono('atacar')}<b>${pc(p)}</b>`, `blanco ${c}`), marcha = (x, y) => en(x, y, icono('mover'), 'marcha');
const obraM = (x, y, t, k, w = 46) => en(x, y, foto(t, EDI[k], w), 'obraM');

const sobre = [
  // obras y capitales, dibujadas en su región
  obraM(846, 612, 'EFEe', 'centro', 76), obraM(890, 634, 'EFEe', 'fabrica', 46), obraM(806, 646, 'EFEe', 'canon', 40), obraM(900, 596, 'EFEe', 'vivienda', 38),
  obraM(716, 662, 'EFEe', 'canon', 42), obraM(962, 506, 'EFEe', 'vivienda', 42),
  obraM(622, 312, 'NASe', 'centro', 76), obraM(596, 344, 'NASe', 'canon', 40), obraM(666, 332, 'NASe', 'fabrica', 44), obraM(810, 432, 'NASe', 'vivienda', 42),
  // nombres y guarnición
  rot('bue', 858, 680), rot('stg', 604, 606), rot('pat', 792, 762), rot('mag', 800, 870), rot('gua', 860, 520), rot('spa', 976, 472),
  rot('cus', 604, 376), rot('alt', 724, 430, 'elegida'), rot('bog', 650, 158), rot('lla', 800, 118), rot('ama', 850, 236), rot('nor', 1000, 296),
  // ejércitos
  ejer(707, 576, 'EFEt', LUG.tan, carga(mio), 'EFE', 'elegido'), ejer(880, 440, 'EFEt', LUG.exp, carga(apoyo), 'EFE'), ejer(676, 236, 'NASt', LUG.tan, carga(suApoyo), 'NAS', 'suyo'),
  // a dónde
  blanco(738, 394, cAlt, 'este'), blanco(850, 270, cAma), blanco(1000, 330, cNor), marcha(772, 724), marcha(772, 828), marcha(862, 560), marcha(976, 434),
  // flotas
  flota(500, 500, 'EFE', 2, ''), flota(478, 296, 'NAS', 2, 'en puerto', 'suyo'), flota(1094, 648, 'APF', 2, '15 a bordo', 'suyo'),
  en(440, 640, 'Pacífico Sur', 'mar'), en(1130, 540, 'Atlántico Sur', 'mar'), en(430, 118, 'Caribe', 'mar nada'),
  en(820, 372, '6:00', 'hora2 mia'), en(744, 318, '6:00', 'hora2 suya'),
].join('');
const svgMapa = `<svg class="mapa" viewBox="0 0 1600 900" aria-label="Mapa"><defs>
<radialGradient id="agua" cx=".48" cy=".5" r=".75"><stop offset="0" stop-color="#1d3a40"/><stop offset=".6" stop-color="#12262a"/><stop offset="1" stop-color="#0a1517"/></radialGradient>
<pattern id="tSierra" width="26" height="20" patternUnits="userSpaceOnUse"><path d="M3 9l4-6 4 6M15 18l3.500-5 3.500 5" fill="none" stroke="#0c1206" stroke-opacity=".34" stroke-width="1.300"/><path d="M7 3l4 6M18.500 13l3.500 5" stroke="#fff" stroke-opacity=".13" stroke-width="1.300"/></pattern>
<pattern id="tSelva" width="22" height="18" patternUnits="userSpaceOnUse"><path d="M3 7a3 3 0 0 1 6 0M14 15a3 3 0 0 1 6 0M6 7v2.500M17 15v2.500" fill="none" stroke="#0c1206" stroke-opacity=".32" stroke-width="1.300"/></pattern>
<pattern id="tPasto" width="24" height="18" patternUnits="userSpaceOnUse"><path d="M4 6h5M15 14h5" stroke="#0c1206" stroke-opacity=".22" stroke-width="1.300"/></pattern>
<pattern id="tArena" width="20" height="16" patternUnits="userSpaceOnUse"><path d="M4 5h.01M14 12h.01" stroke="#0c1206" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></pattern>
${punta('Roja', '#ff6a4d')}${punta('Lima', '#8cff4a')}</defs>
<rect width="1600" height="900" fill="url(#agua)"/><path d="${grati}" stroke="#9fd0c4" stroke-opacity=".07" fill="none"/>
<g fill="none" stroke="#6fb3ad" stroke-linejoin="round"><g stroke-width="46" stroke-opacity=".05">${costa}</g><g stroke-width="26" stroke-opacity=".08">${costa}</g><g stroke-width="11" stroke-opacity=".16">${costa}</g></g>
${tierra}
<path d="${camino(M.alt.d)}" fill="rgba(255,90,60,.2)" stroke="#ff6a4d" stroke-width="3.600" stroke-linejoin="round"/><path d="${camino(M.stg.d)}" fill="rgba(190,255,140,.16)" stroke="#d3ffb5" stroke-width="3.200" stroke-linejoin="round"/>
${flecha('M716 545C729 522 733 500 731 463', 'lima gr', 'Lima')}${flecha('M852 414C838 398 818 392 796 394', 'lima ra', 'Lima')}${flecha('M692 292C706 312 714 334 720 362', 'roja ra', 'Roja')}
</svg>`;

/* ---------- radar del mundo */
const RW = 316, radar = `<svg viewBox="-268 -128 536 232" class="rmundo" aria-label="El mundo"><rect x="-268" y="-128" width="536" height="232" fill="#0d1c1f"/>${MAPA.map((m) => `<path d="${m.d}" fill="${G[m.id].d === 'EFE' ? '#8cff4a' : G[m.id].d === 'NAS' ? '#ff6a4d' : mez(PISO[G[m.id].d], '#ffffff', G[m.id].d === 'ANA' ? .02 : .14)}" stroke="#0a1206" stroke-width=".9"/>`).join('')}<rect x="${-93.5 - 778 / K}" y="${37.5 - 474 / K}" width="${1600 / K}" height="${900 / K}" fill="none" stroke="#eaffd8" stroke-width="1.6"/></svg>`;

/* ---------- fichas */
const cartas = (t, f, o = {}) => Object.entries(t).filter(([, n]) => n).map(([k, n]) => `<div class="uni"${o.mas ? ` data-u="${k}" data-c="${CARGA[k]}" data-max="${n}"` : ''}>${foto(f + 't', LUG[k], o.w ?? 66)}<b class="n">${n}</b><small>${NOM[k][n === 1 ? 0 : 1]}</small>${o.mas ? `<span class="pm"><button data-d="-1" aria-label="Uno menos"${CARGA[k] > 6 - G.stg.p ? ' disabled' : ''}>−</button><button data-d="1" aria-label="Uno más" disabled>+</button></span>` : ''}</div>`).join('');
const barra = (n, t, c = '') => `<u class="bar ${c}">${Array.from({ length: t }, (_, i) => `<i${i < n ? ' class="s"' : ''}></i>`).join('')}</u>`;
const MON = '<svg class="ic mon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l8.200 4.700v9.600L12 21.500l-8.200-4.700V7.200z" fill="#e9c65a"/><path d="M12 5.800l5.300 3v6.300L12 18.200l-5.300-3.100V8.800z" fill="#8a6a1e"/><path d="M12 8.200v7.600M9.500 10.200h5M9.500 13.800h5" stroke="#ffe9a3" stroke-width="1.600"/></svg>';
const PTO = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 10h8M4.500 13.500c0 4 3.500 6.500 7.500 6.500s7.500-2.500 7.500-6.500"/></svg>';
const cargaMia = carga(mio), nAlt = guar('alt');
const izq = `<aside class="izq">
<section class="pz tarj"><header><h2>Primer Ejército</h2><span class="gal" title="Dos batallas ganadas">${icono('galon')}</span></header>
<div class="cap"><span>Carga</span>${barra(cargaMia, 23)}<b>${cargaMia}<small> de 23</small></b></div>
<div class="unis">${cartas(mio, 'EFE')}</div>
<div class="ords"><button>${icono('mover')}Marchar</button><button class="on">${icono('atacar')}Atacar</button><button>${icono('gente')}Reponer</button><button>${PTO}Embarcar</button></div></section>
<section class="pz tarj"><header><h2>Chile</h2><span class="paga">${MON}+${rinde('stg')}</span></header>
<div class="cap"><span>Milicia</span>${barra(8, 8)}<b>8</b></div><div class="cap"><span>Puesto</span>${barra(G.stg.p, 6)}<b>${G.stg.p}<small> de 6</small></b></div>
<div class="unis">${cartas(suma(MIL, puestoMio), 'EFE')}<button class="mas">${MON}<b>2</b><small>Llenar el puesto</small></button></div>
<div class="obras cuatro"><div class="obra">${foto('EFEe', EDI.canon, 62)}<b>Defensas</b><small>2 Cañones</small></div><button class="obra va">${foto('EFEe', EDI.vivienda, 62)}<b>Casas</b><small>${MON}12</small></button><button class="obra va"><span class="pto">${PTO}</span><b>Puerto</b><small>${MON}12</small></button><button class="obra va">${foto('EFEe', EDI.fabrica, 62, 'filter:grayscale(1)')}<b>Fábrica</b><small class="no">${MON}16</small></button></div></section>
<div class="pz rad">${radar}</div></aside>`;
const der = `<aside class="der"><section class="pz tarj malo"><header><i class="esc">${ESCUDO.NAS}</i><h2>Altiplano<small>Reino Celeste</small></h2><span class="paga">${MON}+${rinde('alt')}</span></header>
<div class="cap"><span>Milicia</span>${barra(8, 8, 'ro')}<b>8</b></div><div class="cap"><span>Puesto</span>${barra(6, 6, 'ro')}<b>6</b></div>
<div class="unis">${cartas(suma(MIL, suyo), 'NAS')}</div>
<div class="obras"><div class="obra">${foto('NASe', EDI.cuartel, 74)}<b>Cuartel</b></div><div class="obra">${foto('NASe', EDI.nido, 74)}<b>2 Nidos</b></div><div class="obra">${foto('NASe', EDI.vivienda, 74)}<b>Casas</b></div></div>
<div class="lleg">${icono('reloj')}<b>6:00</b><span>Llega de Cusco</span>${foto('NASt', LUG.tan, 48)}<b class="r">${carga(suApoyo)}</b></div></section>
<section class="pz tarj ataque"><div class="dado"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="f"/><circle cx="50" cy="50" r="42" class="v" pathLength="100" stroke-dasharray="${(100 * cAlt).toFixed(0)} 100"/></svg><b>${Math.round(100 * cAlt)}<small>%</small></b></div>
<div class="quien"><p><b>${cargaMia}</b>Primer Ejército</p><p><b>${carga(apoyo)}</b>Segundo, a los 6:00</p><p class="r"><b>${nAlt}</b>Guarnición</p><p class="r"><b>${carga(suApoyo)}</b>De Cusco, a los 6:00</p></div>
<p class="si"><b>Si ganás</b>El Altiplano es tuyo, con sus Casas. Vuelve lo vivo y la mitad de lo que cayó.</p><p class="no"><b>Si perdés</b>Vuelve a Chile sólo lo vivo.</p>
<button class="btn" id="ataca">${icono('atacar')}Atacar el Altiplano</button></section><button class="btn alt fin">Terminar el turno</button></aside>`;
const arriba = `<div class="cuenta">${`<span class="plata">${MON}<b>${PLATA}</b><small>+${entra}</small></span><span>${icono('reunion')}<b>${Object.values(G).filter((g) => g.d === 'EFE').length}</b><small>regiones</small></span><span>${icono('gente')}<b>2</b><small>ejércitos</small></span><span>${PTO}<b>2</b><small>barcos</small></span>`}</div>
<div class="medio"><i class="esc">${ESCUDO.EFE}</i><b class="turno">Turno 5<small> de 24</small></b><span class="meta"><i class="esc">${ESCUDO.NAS}</i><span><small>Tu rival, el Reino Celeste</small><b>Tomá Cusco</b></span></span></div>
<div class="mandos"><button class="ib">${icono('sonido')}</button><button class="ib">${icono('menu')}</button></div>`;

/* ---------- segunda vista: la hoja de ataque */
const Q = estepa(1), QX = 1520 / 560, QY = QX * .42, FY = 171, fx = (x) => 760 + x * QX, fy = (z) => FY + z * QY, lin = (L, c = '') => 'M' + L.map((p) => `${fx(p.x).toFixed(1)} ${fy(p.z).toFixed(1)}`).join('L') + c, ALTO = 372;
const adentro = (p, m = 30) => fx(p.x) > -m && fx(p.x) < 1520 + m && fy(p.z) > -m && fy(p.z) < ALTO + m;
const HOJA = { lenga: ['#a8472a', '#c9702f', '#8d3a26'], alamo: ['#6f8a35', '#87993c', '#5b7430'], seca: ['#8b8468', '#7a745c', '#958d70'] };
const caminosQ = Q.caminos.map((c) => c.filter((p) => adentro(p, 200))).filter((c) => c.length > 2);
const trigo = Q.trigo.filter((t) => adentro(t)).map((t) => { const c = Math.cos(t.giro), s = Math.sin(t.giro), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * t.ancho / 2, v = b * t.largo / 2; return { x: t.x + u * c + v * s, z: t.z - u * s + v * c }; }); return `<path d="${lin(q, 'z')}" fill="#a8913f" fill-opacity=".55"/><path d="${lin(q, 'z')}" fill="url(#surco)"/>`; }).join('');
const arb = Q.arboles.filter((a) => adentro(a, 10) && !(Math.abs(Math.abs(a.x) - 240) < 42 && Math.abs(a.z) < 52)).sort((a, b) => a.z - b.z).map((a, i) => { const r = 4.6 + 3 * (a.esc ?? 1), x = fx(a.x), y = fy(a.z), c = HOJA[a.tipo] ?? HOJA.lenga, q = c[i % 3]; return `<ellipse cx="${(x + r * .7).toFixed(1)}" cy="${(y + r * .35).toFixed(1)}" rx="${(r * 1.25).toFixed(1)}" ry="${(r * .6).toFixed(1)}" fill="#0c1206" fill-opacity=".34"/><circle cx="${x.toFixed(1)}" cy="${(y - r).toFixed(1)}" r="${r.toFixed(1)}" fill="${mez(q, '#101a08', .3)}"/><circle cx="${(x - r * .25).toFixed(1)}" cy="${(y - r * 1.3).toFixed(1)}" r="${(r * .68).toFixed(1)}" fill="${q}"/>`; }).join('');
const VETA = { c: '#e3bd55', h: '#b06f45', l: '#8fe3f5' }, campos = Q.campos.filter((c) => adentro(c)).map((c) => Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + c.x, r = 3 + i * 1.5; return `<rect x="${(fx(c.x) + Math.cos(a) * r * 2 - 4).toFixed(1)}" y="${(fy(c.z) + Math.sin(a) * r - 4).toFixed(1)}" width="8" height="7" fill="${VETA[c.k]}" stroke="#141a0c" stroke-opacity=".5"/>`; }).join('')).join('');
const pueblos = Q.pueblos.map((p) => `<g transform="translate(${fx(p.x)} ${fy(p.z)})"><ellipse rx="42" ry="20" fill="#7d6a48" fill-opacity=".55"/><path d="M0 -19 19 0 0 19-19 0z" fill="rgba(20,28,14,.92)" stroke="#e9f1e0" stroke-width="2.400"/><path d="M0 -8 8 0 0 8-8 0z" fill="${VETA[p.da]}"/></g>`).join('');
const pone = (t, l, x, z, w, c = '') => ({ y: fy(z), h: `<i class="foto ${t} ${c}" style="--l:${l};width:${w}px;left:${(fx(x) - w / 2).toFixed(0)}px;top:${(fy(z) - w * .56).toFixed(0)}px"></i>` });
const dibu = (f, x, z, w) => ({ y: fy(z), h: `<i class="obr" data-fac="${f}" style="left:${(fx(x) - w / 2).toFixed(0)}px;top:${(fy(z) - w * .6).toFixed(0)}px;width:${w}px">${dibujo('obr')}</i>` });
const cam = [
  pone('EFEe', EDI.centro, -238, -6, 128), pone('EFEe', EDI.vivienda, -262, 44, 78), pone('EFEe', EDI.vivienda, -232, 58, 78),
  pone('EFEt', LUG.tan, -176, -8, 92), ...[[-196, 34], [-184, 41], [-172, 48], [-160, 41], [-172, 33]].map(([x, z]) => pone('EFEt', LUG.fus, x, z, 48)), ...[[-196, -46], [-184, -52], [-172, -46]].map(([x, z]) => pone('EFEt', LUG.at, x, z, 48)),
  pone('NASe', EDI.centro, 240, -6, 128), pone('NASe', EDI.vivienda, 266, 44, 78), pone('NASe', EDI.vivienda, 237, 58, 78), pone('NASe', EDI.vivienda, 208, 66, 78), pone('NASe', EDI.cuartel, 206, -50, 104), pone('NASe', EDI.nido, 176, -22, 76), pone('NASe', EDI.nido, 178, 46, 76),
  ...[[146, 0], [132, 8], [146, 17], [132, 25], [146, 34], [132, 42], [146, 51]].map(([x, z]) => pone('NASt', LUG.fus, x, z, 48, 'mira')), ...[[146, -20], [132, -12]].map(([x, z]) => pone('NASt', LUG.at, x, z, 48, 'mira')), pone('NASt', LUG.exp, 140, -50, 72, 'mira'),
].sort((a, b) => a.y - b.y).map((p) => p.h).join('');
const campo = `<div class="campo"><svg viewBox="0 0 1520 ${ALTO}"><defs><linearGradient id="pasto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d4a22"/><stop offset="1" stop-color="#56622d"/></linearGradient><pattern id="surco" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 4.500h9" stroke="#5c4a1d" stroke-opacity=".5" stroke-width="2"/></pattern><pattern id="mata" width="64" height="38" patternUnits="userSpaceOnUse"><path d="M8 10h9M40 26h11M52 6h5M20 32h7" stroke="#1d260e" stroke-opacity=".3" stroke-width="2"/><path d="M28 14h8M4 26h6" stroke="#a5ae5c" stroke-opacity=".2" stroke-width="2"/></pattern><radialGradient id="mia" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8cff4a" stop-opacity=".22"/><stop offset="1" stop-color="#8cff4a" stop-opacity="0"/></radialGradient><radialGradient id="suya" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff6a4d" stop-opacity=".22"/><stop offset="1" stop-color="#ff6a4d" stop-opacity="0"/></radialGradient></defs>
<rect width="1520" height="${ALTO}" fill="url(#pasto)"/><rect width="1520" height="${ALTO}" fill="url(#mata)"/>${trigo}
<path d="${lin(Q.arroyo)}" fill="none" stroke="#2a3a26" stroke-width="40"/><path d="${lin(Q.arroyo)}" fill="none" stroke="#3f7480" stroke-width="26"/><path d="${lin(Q.arroyo)}" fill="none" stroke="#7fb6bd" stroke-opacity=".5" stroke-width="4" stroke-dasharray="22 30"/>
${caminosQ.map((c) => `<path d="${lin(c)}" fill="none" stroke="#3a3218" stroke-width="23" stroke-linejoin="round"/>`).join('')}${caminosQ.map((c) => `<path d="${lin(c)}" fill="none" stroke="#8a7449" stroke-width="18" stroke-linejoin="round"/>`).join('')}
<ellipse cx="${fx(-215)}" cy="${fy(6)}" rx="250" ry="120" fill="url(#mia)"/><ellipse cx="${fx(205)}" cy="${fy(6)}" rx="260" ry="125" fill="url(#suya)"/>${campos}${pueblos}${arb}</svg>${cam}
<div class="borde mio2">${icono('reloj')}<b>6:00</b><span>Segundo Ejército</span></div><div class="borde suyo2"><span>De Cusco</span><b>6:00</b>${icono('reloj')}</div>
<div class="trae t1"><b>Centro, 2 Viviendas y 6 obreros</b>${recurso('c')}<i>330</i>${recurso('h')}<i>330</i></div><div class="trae t2"><b>Centro, Cuartel, 2 Nidos, 3 Viviendas y 7 obreros</b>${recurso('c')}<i>330</i>${recurso('h')}<i>330</i></div></div>`;
const reloj = [[0, '0:00', 'Arranca con lo de arriba'], [2.5, '2:30', 'Se abren los pueblos'], [6, '6:00', 'Llegan los apoyos'], [16, '16:00', 'Cuentan los cinco pueblos'], [45, '45:00', 'Se retira el que ataca']];
const LIBRE = 6 - G.stg.p;
const vista2 = `<div class="v2"><div class="velo"></div><header class="tit"><h1>Atacar el Altiplano</h1><span>Desde Chile</span></header>${campo}
<section class="lado pz mio3"><header><i class="esc">${ESCUDO.EFE}</i><h2>Primer Ejército</h2><b class="tot"><span id="va">${cargaMia}</span><small> de 23</small></b></header><div class="unis gr" id="elige">${cartas(mio, 'EFE', { mas: 1, w: 104 })}<div class="queda"><b><span id="q">0</span><small> de ${LIBRE}</small></b><small>quedan en Chile</small></div></div>
<label class="apoya"><i class="tic">${icono('llega')}</i><b>Segundo Ejército</b><span>apoya desde Tierra Guaraní</span>${foto('EFEt', LUG.exp, 50)}<b class="k">${carga(apoyo)}</b></label></section>
<section class="cen pz"><div class="dado gde"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="f"/><circle cx="50" cy="50" r="42" class="v" id="arco" pathLength="100" stroke-dasharray="${(100 * cAlt).toFixed(0)} 100"/></svg><b><span id="pct">${Math.round(100 * cAlt)}</span><small>%</small></b></div>
<ol>${`<li><b>0:00</b>Está todo lo de arriba</li><li><b>2:30</b>Se abren los pueblos</li><li><b>6:00</b>Llegan los dos apoyos</li><li><b>@@</b>Cuentan los cinco pueblos</li><li><b>45:00</b>Te retirás vos</li>`}</ol></section>
<section class="lado pz suyo3"><header><i class="esc">${ESCUDO.NAS}</i><h2>Guarnición del Altiplano</h2><b class="tot">${nAlt}</b></header><div class="unis gr">${cartas(suma(MIL, suyo), 'NAS', { w: 104 })}</div>
<div class="apoya"><b>Ejército del Reino</b><span>apoya desde Cusco</span>${foto('NASt', LUG.tan, 50)}<b class="k">${carga(suApoyo)}</b></div></section>
<footer><p class="si"><b>Si ganás</b>Vuelve lo vivo y la mitad de lo que cayó. Si la jugaste, te queda además una obra de las que levantes.</p><p class="no"><b>Si perdés</b>Vuelve a Chile sólo lo vivo. Retirarte a tiempo salva más.</p><button class="btn alt" id="vuelve">Volver</button><button class="btn alt">Que la resuelvan</button><button class="btn">Jugar la batalla</button></footer></div>`;

const css = `@font-face{font-family:"Saira";src:url(${b64(A + 'shooter/src/hud/fuentes/saira.woff2', 'font/woff2')}) format("woff2");font-weight:100 900;font-stretch:75% 100%}
:root{color-scheme:dark;--bg:#0b1008;--pan:#131b0f;--pan2:#1e2a17;--pan3:#2b3b21;--li:#3c5230;--lit:#8cff4a;--lit2:#d3ffb5;--ink:#e9f1e0;--dim:#a9ba9b;--ambar:#ffc53d;--mal:#ff6a4d;--rosa:#ff9a84;--f:"Saira","Segoe UI",system-ui,sans-serif;--c:9px}
*{box-sizing:border-box;margin:0;padding:0;min-width:0}html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--ink);font:500 15px/1.3 var(--f);-webkit-font-smoothing:antialiased}button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
h1,h2,.btn,.turno,.meta b,.cuenta b,.dado b,.uni .n,.cap b,.ch,.rot b,.rot span,.blanco b,.tot,.lleg b,.apoya b,.quien b,.hora2,.paga,.obra b,.queda b{font-family:var(--f);font-stretch:75%;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
#e{position:absolute;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0;overflow:hidden}.mapa{position:absolute;inset:0;width:1600px;height:900px}
.ic{width:20px;height:20px;display:block;flex:none}.escudo{display:block;width:100%;height:100%}.esc{display:block;width:34px;height:34px;flex:none}
.foto{display:block;aspect-ratio:4/3;background-size:1000% 100%;background-repeat:no-repeat;background-position:calc(var(--l)*100%/9) 0;flex:none}
.EFEt{background-image:url(${img(A + 'rts/public/img/EFE.webp')})}.EFEe{background-image:url(${img(A + 'rts/public/img/EFE_e.webp')})}.NASt{background-image:url(${img(A + 'rts/public/img/NAS.webp')})}.NASe{background-image:url(${img(A + 'rts/public/img/NAS_e.webp')})}
[data-fac=EFE]{--t1:${FAC.EFE.tonos[0]};--t2:${FAC.EFE.tonos[1]};--t3:${FAC.EFE.tonos[2]}}
.pz{position:relative;background:var(--li);clip-path:polygon(var(--c) 0,100% 0,100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,0 100%,0 var(--c))}.pz::before{content:"";position:absolute;inset:1px;background:var(--pan);clip-path:polygon(var(--c) 0,100% 0,100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,0 100%,0 var(--c))}.pz>*{position:relative}
.btn{font-size:23px;padding:14px 20px;background:var(--lit);color:#0f1a08;display:flex;align-items:center;justify-content:center;gap:9px;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}.btn.alt{background:var(--pan3);color:var(--ink)}.btn .ic{width:24px;height:24px}
/* sobre el mapa */
.fl{fill:none;stroke-width:7;stroke-linecap:butt}.fl.lima{stroke:var(--lit)}.fl.roja{stroke:var(--mal)}.fl.gr{stroke-width:9}.fl.ra{stroke-dasharray:9 5}.fl.caja{stroke:rgba(8,12,5,.72);stroke-width:12;stroke-dasharray:none}.fl.gr.caja{stroke-width:14}
.en{position:absolute;transform:translate(-50%,-50%);white-space:nowrap}.obraM .foto{filter:drop-shadow(0 3px 2px rgba(6,10,3,.55))}
.rot{display:flex;align-items:stretch;background:rgba(14,20,10,.9);font-size:16px;box-shadow:0 0 0 1px rgba(170,186,155,.4)}.rot b{font-weight:600;padding:5px 7px 5px 8px}.rot span{display:flex;align-items:center;gap:3px;padding:0 7px 0 5px;background:rgba(120,132,106,.35)}.rot .ic{width:14px;height:14px}
.rot.mia{box-shadow:0 0 0 1px #6fae45}.rot.mia span{background:#3f7a24;color:#eaffd8}.rot.suya{box-shadow:0 0 0 1px #b5523f}.rot.suya span{background:#8c2f22;color:#ffe9e2}.rot.elegida{box-shadow:0 0 0 2px var(--mal);font-size:18px}
.ch{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;font-size:20px;background:#3f7a24;color:#fff;padding:3px 9px 3px 4px;box-shadow:0 0 0 1.500px #a8ec74}.ch i{width:21px;height:21px;display:block}
.suyo .ch{background:#8c2f22;box-shadow:0 0 0 1.500px #ff9a84}.ejer .foto{filter:brightness(1.14) drop-shadow(0 4px 3px rgba(5,9,2,.7))}.ejer.elegido::before{content:"";position:absolute;left:50%;top:60%;width:104px;height:50px;transform:translate(-50%,-50%);border:3px solid var(--lit);border-radius:50%;background:rgba(140,255,74,.2)}.ejer.elegido>*{position:relative}.ejer.elegido .ch{position:absolute;background:var(--lit);color:#0f1a08}
.flota img{display:block;width:104px;filter:drop-shadow(0 5px 3px rgba(2,8,8,.6)) brightness(1.18)}.flota small{position:absolute;left:50%;top:calc(100% + 17px);transform:translateX(-50%);font-size:15px;font-weight:600;background:rgba(14,20,10,.88);padding:2px 8px}
.blanco{display:flex;align-items:center;gap:5px;background:#4a170e;color:#ffd9d0;padding:4px 9px 4px 6px;font-size:19px;box-shadow:0 0 0 1.500px var(--mal)}.blanco.este{background:var(--mal);color:#230a04;font-size:23px;box-shadow:0 0 0 2px #ffd9d0}
.marcha{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:rgba(14,20,10,.88);color:var(--lit);box-shadow:0 0 0 1.500px var(--lit)}
.mar{font:italic 500 19px/1 var(--f);letter-spacing:.12em;color:#8fc3bd;opacity:.8}.hora2{font-size:16px;padding:4px 7px;background:rgba(14,20,10,.92);color:var(--lit)}.hora2.suya{color:var(--rosa)}.nada{display:none}
/* cuadros */
.cuenta{position:absolute;left:0;top:0;height:46px;display:flex;background:var(--pan);padding:0 14px 0 8px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%)}.cuenta span{display:flex;align-items:center;gap:6px;padding:0 11px}.cuenta b{font-size:23px}.cuenta small{font-size:15px;color:var(--dim)}.cuenta .ic{color:var(--dim)}.cuenta .plata small{color:var(--lit);font-weight:600}.mon{width:23px;height:23px}
.medio{position:absolute;top:0;left:778px;transform:translateX(-50%);height:50px;display:flex;align-items:center;gap:10px;background:var(--pan);padding:0 22px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,11px 100%)}.turno{font-size:25px}.turno small{font-size:17px;color:var(--dim)}.meta{display:flex;align-items:center;gap:8px;margin-left:12px;padding-left:16px;box-shadow:-1px 0 0 var(--li)}.meta small{display:block;font-size:13.500px;line-height:1.1;color:var(--dim)}.meta b{font-size:20px;color:var(--rosa)}
.mandos{position:absolute;right:12px;top:9px;display:flex;gap:6px}.ib{width:36px;height:36px;display:grid;place-items:center;background:var(--pan)}
.izq{position:absolute;left:12px;top:58px;bottom:12px;width:322px;display:grid;gap:9px;align-content:start}.der{position:absolute;right:12px;top:58px;bottom:12px;width:330px;display:grid;gap:9px;align-content:start}.izq .rad{position:absolute;left:0;right:0;bottom:0}.der .fin{position:absolute;left:0;right:0;bottom:0}
.tarj{padding:13px 14px 14px;display:grid;gap:9px}.tarj header{display:flex;align-items:center;gap:9px}.tarj h2{font-size:27px;flex:1}.tarj h2 small{display:block;font-size:16px;font-weight:600;color:var(--dim);margin-top:3px}.gal{color:var(--ambar)}.gal .ic{width:25px;height:25px}.paga{display:flex;align-items:center;gap:4px;font-size:19px;color:var(--ink)}.paga .ic{width:19px;height:19px}.malo h2{color:var(--rosa)}.der .cap b{min-width:20px}
.cap{display:grid;grid-template-columns:50px 1fr auto;align-items:center;gap:8px}.cap span{font-size:14.500px;color:var(--dim);font-weight:600}.cap b{font-size:20px;min-width:62px;text-align:right}.cap small{font-size:15px;color:var(--dim)}.bar{display:flex;gap:2px;height:11px}.bar i{flex:1;background:var(--pan3)}.bar i.s{background:var(--lit)}.bar.ro i.s{background:var(--mal)}.cap:has(.bar) .bar{max-width:100%}
.unis{display:flex;gap:6px}.uni{position:relative;flex:1;background:var(--pan2);display:grid;justify-items:center;padding:4px 2px 5px;max-width:96px}.uni small{font-size:13.500px;color:var(--dim);font-weight:600;line-height:1.1}.uni .n{position:absolute;right:6px;top:5px;font-size:20px}
.ords{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.ords button{display:grid;justify-items:center;gap:4px;font-size:13.500px;font-weight:600;background:var(--pan2);padding:7px 0 6px}.ords .ic{color:var(--lit2)}.ords .on{background:var(--lit);color:#0f1a08}.ords .on .ic{color:#0f1a08}
.mas{flex:1;max-width:110px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;align-items:center;gap:3px 4px;border:1px dashed #6b8a55}.mas .ic{width:19px;height:19px}.mas b{font-size:19px;line-height:1;font-stretch:75%}.mas small{flex-basis:100%;font-size:13.500px;color:var(--dim);font-weight:600;line-height:1.1}
.obras{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.cuatro{grid-template-columns:repeat(4,1fr);gap:4px}.pto{height:46.500px;display:grid;place-items:center;color:var(--lit2)}.pto .ic{width:34px;height:34px;stroke-width:1.500}.obra{background:var(--pan2);display:grid;justify-items:center;align-content:start;padding:5px 2px 6px;gap:2px}.obra b{font-size:17px}.obra small{font-size:13.500px;color:var(--dim);font-weight:600;display:flex;align-items:center;gap:3px;line-height:1.15}.obra small .ic{width:16px;height:16px}.obra.va{background:none;border:1px dashed #6b8a55}.obra.va .foto{opacity:.8}.obra .no{opacity:.6}
.rad{padding:3px}.rmundo{display:block;width:100%}
.lleg{display:flex;align-items:center;gap:7px;background:var(--pan2);padding:3px 11px 3px 9px;color:var(--rosa);box-shadow:inset 3px 0 0 var(--mal)}.lleg b{font-size:19px}.lleg span{flex:1;font-size:15px;font-weight:600;color:var(--ink)}
.ataque{grid-template-columns:104px 1fr;align-items:center;gap:9px 12px}.dado{position:relative;width:104px;height:104px;display:grid;place-items:center}.dado svg{position:absolute;inset:0;transform:rotate(-90deg)}.dado circle{fill:none;stroke-width:10}.dado .f{stroke:#5a2418}.dado .v{stroke:var(--lit)}.dado b{font-size:38px;position:relative}.dado small{font-size:20px}
.quien p{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:600;line-height:1.55}.quien b{font-size:18px;color:var(--lit);width:22px;text-align:right}.quien .r b{color:var(--rosa)}
.si,.no{font-size:15px;line-height:1.3}.ataque .si,.ataque .no{grid-column:1/-1;padding-left:10px;box-shadow:inset 3px 0 0 var(--lit)}.ataque .no{box-shadow:inset 3px 0 0 var(--mal)}.si b{color:var(--lit);margin-right:6px}.no b{color:var(--rosa);margin-right:6px}.ataque .btn{grid-column:1/-1}.fin{font-size:21px;padding:13px}
/* la hoja */
.v2{position:absolute;inset:0;display:none}[data-v="2"] .v2{display:block}[data-v="2"] :is(.izq,.der,.sobre,.cuenta,.medio,.mandos){visibility:hidden}.velo{position:absolute;inset:0;background:rgba(9,14,7,.93)}
.tit{position:absolute;left:40px;top:20px;display:flex;align-items:baseline;gap:16px}.tit h1{font-size:42px;color:var(--lit)}.tit span{font-size:19px;color:var(--dim);font-weight:600}
.campo{position:absolute;left:40px;top:76px;width:1520px;height:${ALTO}px;overflow:hidden;box-shadow:0 0 0 1px var(--li)}.campo>svg{position:absolute;inset:0;width:100%;height:100%}.campo .foto{position:absolute;filter:drop-shadow(0 4px 2px rgba(8,12,3,.5))}.campo .mira{transform:scaleX(-1)}.obr{position:absolute}
.borde{position:absolute;top:14px;display:flex;align-items:center;gap:7px;background:rgba(14,20,10,.93);padding:7px 14px 7px 10px;color:var(--lit)}.borde b{font-stretch:75%;font-size:21px;line-height:1}.borde span{color:var(--ink);font-weight:600}.mio2{left:0;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,0 100%);padding-right:24px}.suyo2{right:0;color:var(--rosa);clip-path:polygon(12px 0,100% 0,100% 100%,12px 100%,0 50%);padding:7px 10px 7px 24px}
.trae{position:absolute;bottom:0;display:flex;align-items:center;gap:6px;background:rgba(14,20,10,.93);padding:8px 14px;font-size:16px}.trae b{font-weight:600;margin-right:8px}.trae i{font:700 19px/1 var(--f);font-stretch:75%;margin-right:6px}.t1{left:0;box-shadow:inset 0 -3px 0 var(--lit)}.t2{right:0;box-shadow:inset 0 -3px 0 var(--mal)}.lado{position:absolute;top:462px;width:560px;height:318px;padding:14px 16px;display:grid;align-content:space-between}.mio3{left:40px}.suyo3{right:40px}.lado header{display:flex;align-items:center;gap:10px}.lado h2{font-size:28px;flex:1}.suyo3 h2,.suyo3 .tot{color:var(--rosa)}.tot{font-size:32px;color:var(--lit)}.tot small{font-size:19px;color:var(--dim)}
.gr{gap:8px}.gr .uni{max-width:none;padding:6px 4px 8px}.gr .uni small{font-size:15.500px}.gr .n{font-size:28px;right:9px;top:6px}.pm{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:calc(100% - 12px);margin-top:7px}.pm button{background:var(--pan3);font:700 20px/1 var(--f);padding:4px 0 6px;color:var(--lit2)}.pm button:disabled{opacity:.35}
.queda{flex:.8;display:grid;align-content:center;justify-items:center;gap:5px;border:1px dashed #6b8a55}.queda b{font-size:30px}.queda b small{font-size:19px;padding:0}.queda small{text-align:center;padding:0 6px;font-size:14.500px;color:var(--dim);font-weight:600}
.apoya{display:flex;align-items:center;gap:9px;background:var(--pan2);padding:6px 14px 6px 12px;height:50px}.apoya b{font-size:20px}.apoya span{flex:1;font-size:15px;color:var(--dim);font-weight:600}.apoya .k{color:var(--lit);font-size:24px}.suyo3 .k{color:var(--rosa)}.tic{width:24px;height:24px;background:var(--lit);color:#0f1a08;display:grid;place-items:center}
.cen{position:absolute;left:612px;width:376px;top:462px;height:318px;padding:14px 22px;display:grid;justify-items:center;align-content:space-between}.gde{width:138px;height:138px}.gde b{font-size:52px}.gde small{font-size:26px}.cen ol{list-style:none;width:100%;display:grid;gap:3px}.cen li{display:grid;grid-template-columns:56px 1fr;gap:12px;font-size:16px;font-weight:600;align-items:baseline}.cen li b{font-stretch:75%;font-size:19px;text-align:right;color:var(--lit2);font-variant-numeric:tabular-nums;line-height:1.25}
.v2 footer{position:absolute;left:40px;right:40px;top:798px;display:flex;align-items:center;gap:12px}.v2 footer p{flex:1;font-size:16px;padding-left:12px}.v2 footer .si{box-shadow:inset 3px 0 0 var(--lit)}.v2 footer .no{box-shadow:inset 3px 0 0 var(--mal);flex:.8}.v2 footer p b{display:block;font-size:17px}.v2 footer .btn{padding:20px 26px;white-space:nowrap}`;
const js = `const e=document.getElementById('e'),$=(s)=>e.querySelector(s),mide=()=>{const k=Math.min(innerWidth/1600,innerHeight/900);e.style.transform='scale('+k+') translate(-50%,-50%)'};addEventListener('resize',mide);mide();
const ve=(v)=>{e.dataset.v=v};$('#ataca').onclick=()=>ve(2);$('#vuelve').onclick=()=>ve(1);if(location.hash==='#2')ve(2);
const D=${JSON.stringify({ ap: pAlt.ap, q: pAlt.q, dap: pAlt.dap, r: 1.7 + .45 })};
$('#elige').onclick=(ev)=>{const b=ev.target.closest('[data-d]');if(!b)return;const u=b.closest('.uni'),n=u.querySelector('.n');n.textContent=Math.max(0,Math.min(+u.dataset.max,+n.textContent+ +b.dataset.d));let a=0,q=0;for(const w of e.querySelectorAll('#elige .uni')){const k=+w.querySelector('.n').textContent;a+=k*w.dataset.c;q+=(w.dataset.max-k)*w.dataset.c;w.querySelector('[data-d="1"]').disabled=k>=w.dataset.max}for(const w of e.querySelectorAll('#elige .uni')){w.querySelector('[data-d="-1"]').disabled=! +w.querySelector('.n').textContent||q+ +w.dataset.c>${LIBRE}}
const d=a+.3*D.ap-D.q-.3*D.dap,p=100/(1+Math.exp(-((Math.abs(d)<=4?d/2:Math.sign(d)*Math.sqrt(Math.abs(d)))-D.r)));$('#va').textContent=a;$('#q').textContent=q;$('#pct').textContent=Math.round(p);$('#arco').setAttribute('stroke-dasharray',p.toFixed(0)+' 100')};`;
const CUENTAN = process.env.CINCO ?? '16:00';
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>La guerra en el mapa · maqueta</title><style>${css}</style></head><body><div id="e" data-v="1">${svgMapa}<div class="sobre">${sobre}</div>${arriba}${izq}${der}${vista2.replace('@@', CUENTAN)}</div><script>${js}</script></body></html>`;
writeFileSync(A + 'rts/plan/maqueta-guerra.html', html); console.log((html.length / 1024).toFixed(0) + ' KB');
