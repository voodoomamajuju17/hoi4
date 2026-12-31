import { Engine } from './core/engine.js';
import { createConfig } from './core/config.js';
import { RenderSystem } from './render/index.js';
import { MaterialSystem } from './materials/index.js';
import { SkySystem } from './sky/index.js';
import { PhysicsSystem } from './physics/index.js';
import { PlayerSystem } from './player/index.js';
import { WeaponSystem } from './weapons/index.js';
import { FxSystem } from './fx/index.js';
import { AudioSystem } from './audio/index.js';
import { prewarm } from './core/prewarm.js';
import { WorldSystem } from './battle/world.js';
import { WarSystem } from './battle/war.js';
import { Modelos } from './battle/modelos.js';
import { modelosCapital } from './battle/capitales/index.js';
import { FACCIONES, enfrentar } from './facciones/index.js';
import { duenaDe } from './facciones/capitales.js';
import { parLeido } from './hud/index.js';
import { HudSystem } from './hud/index.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
export const store = {
  get(k, d) { try { return localStorage.getItem('mag2100.' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mag2100.' + k, v); } catch { /* sin almacenamiento */ } },
};

/** Elige calidad por la placa: sin placa va en mínimos; las integradas y los celulares, en bajos. */
const placa = { n: '', no: false };
function guess() {
  const touch = matchMedia('(pointer:coarse)').matches;
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    const e = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { return null; }
  placa.n = (/^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,]*)/.exec(gpu)?.[1] ?? gpu).replace(/\(0x[^)]*\)|\((TM|R)\)|Direct3D.*|, or similar/gi, '').replace(/\s+/g, ' ').trim();
  placa.no = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  if (placa.no) return 'min';
  if (touch) return 'low';
  if (/RTX [345]|RX [679]\d{3}|Apple M\d (Pro|Max|Ultra)/i.test(gpu)) return 'high';
  if (/Intel(?!.*Arc.*[AB]\d{3})|UHD|Iris|(?<!RX )Vega \d+\b|Radeon(\(TM\))? (R\d )?Graphics|Radeon(\(TM\))? \d{3}M|MX\d|GT \d{3}\b|Mali|Adreno|PowerVR/i.test(gpu)) return 'low';
  return 'medium';
}

const g = guess(), NIVEL = ['min', 'low', 'medium', 'high', 'ultra'];
{
  // lo que quedó elegido antes de que hubiera un nivel para esta placa se baja una sola vez; después manda lo que se elija
  let q = store.get('q', g ?? 'low'); if (g && store.get('qv', '') !== '2') { if (NIVEL.indexOf(q) > NIVEL.indexOf(g)) q = g; }
  $('q').value = params.get('q') ?? q;
}
if (placa.no) { $('placa').className = 'mal'; $('placa').textContent = 'El navegador no está usando la placa de video, y así va a ir muy lento. Prendé la aceleración de gráficos en la configuración del navegador (en Chrome y Edge, sección Sistema), reinicialo y volvé a entrar.'; }
else if (placa.n) $('placa').textContent = 'Placa de video: ' + placa.n;
if (!g) { $('boot').disabled = true; $('barT').style.display = 'block'; $('barT').textContent = 'Este navegador no tiene WebGL 2, que el juego necesita. Probá con Chrome, Edge o Firefox actualizados.'; }

const tick = () => new Promise((r) => setTimeout(r, 30));
function progress(p, text) { $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; $('barT').textContent = text; }

let started = false;
export async function boot() {
  if (started) return;
  started = true;
  const quality = $('q').value;
  store.set('q', quality); store.set('qv', '2');
  $('gateRow').style.display = 'none';
  $('bar').style.display = $('barT').style.display = 'block';
  progress(0.04, 'Preparando el motor');
  await tick();
  // los modelos se bajan mientras se arma el resto
  const modelos = new Modelos(), par = parLeido(); if (params.get('map') === 'fortaleza' && !params.get('bandos') && par.team !== 'ASC') par.rival = 'ASC';
  let bajado = 0, espera = false;
  if (/^cap_/.test(params.get('map') ?? '') && !params.get('bandos')) { const d = duenaDe(params.get('map').slice(4)); if (par.team !== d) par.rival = d; }   // la capital la defiende su dueña
  let dos = enfrentar(par.team, par.rival); if (params.get('map') === 'fortaleza' && FACCIONES[dos[1]].libre) dos = enfrentar(par.team, par.rival, true);   // los pueblos libres no tienen fortaleza: la del mapa es la del otro
  const listo = modelos.traer(dos, (p) => { bajado = p; if (espera) progress(0.54 + p * 0.06, 'Bajando modelos'); }, modelosCapital(params.get('map'))).then(() => modelos);
  listo.catch(() => {});
  const config = createConfig({ quality, map: params.get('map') ?? 'estrecho', sensitivity: 0.0022 * +store.get('sens', 1) });
  config.fov = +store.get('fov', 72);
  config.modelos = listo; config.gpu = placa.n; config.sinPlaca = placa.no;
  const engine = new Engine({ canvas: $('game'), config });
  engine.add(RenderSystem).add(MaterialSystem).add(SkySystem).add(WorldSystem).add(PhysicsSystem).add(PlayerSystem).add(WeaponSystem).add(FxSystem).add(AudioSystem).add(WarSystem).add(HudSystem);
  const steps = { render: 'Preparando el motor', materials: 'Fundiendo materiales', sky: 'Levantando el viento', physics: 'Midiendo el terreno', world: 'Construyendo el Estrecho', player: 'Llamando a filas', weapons: 'Armando fusiles', fx: 'Cargando explosivos', war: 'Formando escuadrones' };
  try {
    // init paso a paso para que la barra se mueva
    const order = engine.registry.resolve();
    engine.registry.resolve = () => order;
    let i = 0;
    for (const s of order) {
      const init = s.init?.bind(s), id = s.constructor.id;
      if (init) s.init = async (ctx) => { progress(0.06 + (0.54 * i++) / order.length, steps[id] ?? 'Cargando'); if (id === 'war') { espera = true; progress(0.54 + bajado * 0.06, 'Bajando modelos'); } await tick(); return init(ctx); };
    }
    await engine.init();
    window.__ENGINE__ = engine;
    progress(0.62, 'Compilando sombreadores. La primera vez puede tardar.');
    await tick();
    engine.ctx.get('war').flyover(0.01);
    engine.camera.updateMatrixWorld();
    if (params.get('prewarm') !== '0') console.info('[boot] prewarm', await prewarm(engine, { onProgress: (p) => typeof p === 'number' && progress(0.62 + p * 0.36, 'Compilando sombreadores. La primera vez puede tardar.') }));
  } catch (err) {
    console.error('[boot]', err);
    $('barT').textContent = 'No se pudo iniciar: ' + (err.message ?? err) + '. Recargá la página y probá con gráficos bajos.';
    window.__ERROR__ = String(err.stack ?? err);
    return;
  }
  $('gate').classList.remove('on');
  engine.ctx.get('hud').show('menu');
  if (params.get('manual') !== '1') engine.start();
  window.__READY__ = true;
}
$('boot').addEventListener('click', boot);
if (params.get('auto') === '1') boot();
