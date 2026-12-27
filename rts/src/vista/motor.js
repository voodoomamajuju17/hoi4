import * as THREE from 'three';

/**
 * Dibujo liviano: una pasada directa al canvas, una sola sombra que sigue a lo que se ve, y nada de posproceso.
 * El tono de película, el filtro de la sombra y el contraste van adentro de los sombreadores de cada cosa.
 *
 *   const motor = new Motor(canvas, { calidad: 'media' });   // tira Error('SIN_WEBGL2') si no se puede, con el cartel ya puesto
 *   motor.escena.add(...); motor.cuadro();                    // una vez por cuadro, después de mover la cámara
 */
export const CALIDADES = {
  baja: { puntos: 1, sombra: 1024, muestras: 4, cadaSombra: 2, reflejos: false, antialias: false, aniso: 2, mezcla: 512 },
  media: { puntos: 1.5, sombra: 2048, muestras: 9, cadaSombra: 1, reflejos: true, antialias: true, aniso: 4, mezcla: 1024 },
  alta: { puntos: 2, sombra: 4096, muestras: 16, cadaSombra: 1, reflejos: true, antialias: true, aniso: 8, mezcla: 1024 },
};
/** Hacia dónde está el sol: atardecer, alto lo justo para que las sombras se estiren sin tapar todo. */
export const SOL = new THREE.Vector3(0.66, 0.6, 0.36).normalize();
const PISO = 0.6;                                       // hasta dónde puede bajar la resolución
const BRUMA = [0.62, 0.6, 0.53];                        // color de la niebla, ya en valores de pantalla

/** Placas integradas y dibujo por programa: con ellas se arranca en baja, que igual se puede cambiar. Las Arc son Intel pero sobradas. */
const FLOJAS = /Intel(?!.*Arc)|Radeon\(TM\) (Vega \d+ )?Graphics|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i;
/** Qué calidad le conviene a esta máquina, por el nombre de la placa. Si el navegador no lo dice, media: la resolución se acomoda sola. */
export function sugiere() {
  try {
    const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext(); return FLOJAS.test(n) ? 'baja' : 'media';
  } catch { return 'media'; }
}

let parchado = false;
/** Cambia dos trozos de three para todo lo que se dibuje: el tono y el filtro de la sombra. */
function parcha() {
  if (parchado) return; parchado = true;
  const C = THREE.ShaderChunk;
  // AgX con más contraste y color: el AgX pelado queda lavado visto desde arriba
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  color = AgXToneMapping( color );
  float l = dot( color, vec3( .2126, .7152, .0722 ) );
  color = max( mix( vec3( l ), color, 1.14 ), 0. );
  return clamp( pow( color, vec3( 1.3 ) ) * 1.2, 0., 1. );
}`);
  // PCF propio con bordes suaves: 4, 9 o 16 lecturas según la calidad (el de three gasta 17 siempre)
  const a = C.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
      vec2 tx = 1. / shadowMapSize, st = shadowCoord.xy * shadowMapSize - .5, f = fract( st ), o = ( floor( st ) + .5 ) * tx;
      #define SM(i,j) texture2DCompare( shadowMap, o + vec2( i, j ) * tx, shadowCoord.z )
      if ( shadowRadius < 1.5 ) {
        shadow = mix( mix( SM(0,0), SM(1,0), f.x ), mix( SM(0,1), SM(1,1), f.x ), f.y );
      } else if ( shadowRadius < 2.5 ) {
        // tienda de 3 x 3: promedio de 4 lecturas bilineales corridas, juntando las repetidas
        f = fract( st + .5 ); o = ( floor( st + .5 ) + .5 ) * tx;
        vec3 wx = vec3( .5 * ( 1. - f.x ) * ( 1. - f.x ), .5 + f.x - f.x * f.x, .5 * f.x * f.x ), wy = vec3( .5 * ( 1. - f.y ) * ( 1. - f.y ), .5 + f.y - f.y * f.y, .5 * f.y * f.y );
        shadow = wy.x * ( wx.x * SM(-1,-1) + wx.y * SM(0,-1) + wx.z * SM(1,-1) ) + wy.y * ( wx.x * SM(-1,0) + wx.y * SM(0,0) + wx.z * SM(1,0) ) + wy.z * ( wx.x * SM(-1,1) + wx.y * SM(0,1) + wx.z * SM(1,1) );
      } else {
        vec4 wx = vec4( 1. - f.x, 1., 1., f.x ), wy = vec4( 1. - f.y, 1., 1., f.y ); shadow = 0.;
        for ( int j = 0; j < 4; j ++ ) shadow += wy[ j ] * ( wx.x * SM(-1,j-1) + SM(0,j-1) + SM(1,j-1) + wx.w * SM(2,j-1) );
        shadow /= 9.;
      }
    ` + C.shadowmap_pars_fragment.slice(b);
}

/** Cartel sobre el canvas, para cuando no hay cómo dibujar. Devuelve el elemento. */
export function cartel(canvas, titulo, texto, boton) {
  const d = document.createElement('div'); d.className = 'cartel-video'; d.setAttribute('role', 'alert');
  d.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#14170f;color:#e9e4d2;font:16px/1.5 system-ui,sans-serif;z-index:1000';
  const h = document.createElement('strong'), p = document.createElement('span'); h.textContent = titulo; p.textContent = texto; h.style.cssText = 'font-size:22px'; p.style.cssText = 'max-width:46ch;opacity:.85'; d.append(h, p);
  if (boton) { const b = document.createElement('button'); b.textContent = boton[0]; b.onclick = boton[1]; b.style.cssText = 'font:inherit;padding:8px 18px;border:1px solid #b9a45c;background:#3b3a22;color:inherit;cursor:pointer;border-radius:3px'; d.append(b); }
  const padre = canvas.parentElement ?? document.body; if (padre !== document.body && getComputedStyle(padre).position === 'static') padre.style.position = 'relative';
  padre.append(d); return d;
}

export class Motor {
  constructor(canvas, { calidad = 'media', escalaAuto = true } = {}) {
    parcha();
    this.canvas = canvas; this.nivel = this.nacio = CALIDADES[calidad] ? calidad : 'media';
    const q = CALIDADES[this.nivel], op = { antialias: q.antialias, alpha: false, stencil: false, depth: true, powerPreference: 'high-performance' };
    const gl = canvas.getContext('webgl2', op);
    if (!gl) {
      cartel(canvas, 'No se puede dibujar el campo', 'Este navegador no tiene WebGL 2, o la placa de video está bloqueada. Probá con Chrome, Edge o Firefox al día, y con la aceleración por hardware prendida.');
      throw new Error('SIN_WEBGL2');
    }
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, ...op }));
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.info.autoReset = false; r.setClearColor(new THREE.Color().setRGB(...BRUMA, THREE.SRGBColorSpace), 1);

    this.escena = new THREE.Scene();
    // three mezcla la niebla después del tono: el color va en valores de pantalla
    this.escena.fog = new THREE.Fog(0, 200, 900); this.escena.fog.color.setRGB(...BRUMA);
    this.camara = new THREE.PerspectiveCamera(30, 1, 2, 900); this.camara.position.set(0, 90, 90); this.camara.lookAt(0, 0, 0);

    const sol = (this.sol = new THREE.DirectionalLight(0xffe7c8, 4.7)); sol.castShadow = true;
    sol.shadow.bias = -0.0006; sol.shadow.camera.near = 1; sol.shadow.camera.far = 460;
    this.escena.add(sol, sol.target);
    this.cielo = new THREE.HemisphereLight(0xbec4cd, 0x6b6250, 1.6); this.escena.add(this.cielo);
    // ejes de la luz: los mismos que arma three con lookAt
    const d = SOL, x = new THREE.Vector3(0, 1, 0).cross(d).normalize(); this._luz = { x, y: d.clone().cross(x), w: 0, h: 0 };

    /** Uniformes compartidos: `uT` son los segundos de juego (viento, nubes). */
    this.U = { uT: { value: 0 } };
    /** Altura del suelo en lo que se mira; la pone la cámara. */
    this.piso = 6;
    this.medida = { dibujos: 0, triangulos: 0, ms: 0, fps: 0 };
    this.escala = 1; this.escalaAuto = escalaAuto; this._auto = { suma: 0, n: 0, bien: 0, espera: 3, subio: 0, bajo: 0, partio: 0, tregua: 0, calma: 15 };
    this._cuadros = 0; this._antes = 0; this._perdido = false;
    this._rayo = new THREE.Vector3(); this._quad = [0, 1, 2, 3].map(() => ({ x: 0, z: 0 }));

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this._suelto) return; this._perdido = true; this._cartel ??= cartel(canvas, 'Se cortó el video', 'La placa de video dejó de responder. La batalla quedó en pausa: esperá unos segundos o volvé a cargar la página.', ['Volver a cargar', () => location.reload()]); this.alPerder?.(true); });
    canvas.addEventListener('webglcontextrestored', () => { this._perdido = false; this._cartel?.remove(); this._cartel = null; this._reflejos(); this._sucio = true; this.alPerder?.(false); });
    this.calidad(this.nivel);
    this._mira = new ResizeObserver(() => { this._sucio = true; }); this._mira.observe(canvas);
  }

  get perdido() { return this._perdido; }
  get opciones() { return CALIDADES[this.nivel]; }

  /** Cambia en caliente lo que se puede: sombra, reflejos y resolución. El antialias y las texturas del campo quedan como en `nacio`; para eso hay que armar otro motor. */
  calidad(c = this.nivel) {
    if (!CALIDADES[c]) return this.nivel;
    this.nivel = c; const q = this.opciones, s = this.sol.shadow;
    if (s.mapSize.x !== q.sombra) { s.mapSize.set(q.sombra, q.sombra); s.map?.dispose(); s.map = null; }
    s.radius = { 4: 1, 9: 2, 16: 3 }[q.muestras]; this._luz.w = 0;
    this._reflejos(); this._sucio = true; this.escala = 1; this.alCalidad?.(c);
    return c;
  }

  /** Cielo chico para que el metal tenga qué reflejar. Sólo lo usan los materiales Standard. */
  _reflejos() {
    if (!this.opciones.reflejos) { this.escena.environment = null; return; }
    if (!this._cielito) {
      const g = new THREE.SphereGeometry(50, 32, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(), v = new THREE.Vector3();
      const alto = new THREE.Color(0.2, 0.32, 0.62), bajo = new THREE.Color(1.25, 0.9, 0.55), piso = new THREE.Color(0.16, 0.14, 0.08);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); if (v.y < 0) a.copy(piso); else a.copy(bajo).lerp(alto, Math.min(1, v.y * 1.8)); a.multiplyScalar(1 + 14 * Math.max(0, v.dot(SOL)) ** 40); a.toArray(c, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      this._cielito = new THREE.Scene(); this._cielito.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
    }
    const pm = new THREE.PMREMGenerator(this.renderer); this._env?.dispose(); this._env = pm.fromScene(this._cielito, 0.02); pm.dispose();
    this.escena.environment = this._env.texture; this.escena.environmentIntensity = 0.42;
  }

  /** Vuelve a medir el canvas y acomoda la resolución. Se llama sola al cambiar el tamaño. */
  tamano() {
    const w = Math.max(1, this.canvas.clientWidth || this.canvas.width), h = Math.max(1, this.canvas.clientHeight || this.canvas.height);
    this.ancho = w; this.alto = h; this._sucio = false;
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, this.opciones.puntos) * this.escala);
    this.renderer.setSize(w, h, false);
    if (this.camara.aspect !== w / h) { this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); this._luz.w = 0; }
    return { ancho: w, alto: h };
  }

  /** Las cuatro esquinas de lo que se ve, sobre el plano y = `y`: arriba izq., arriba der., abajo der., abajo izq. */
  esquinas(y = this.piso, sale = this._quad) {
    const c = this.camara, r = this._rayo;
    for (let i = 0; i < 4; i++) {
      r.set(i === 1 || i === 2 ? 1 : -1, i < 2 ? 1 : -1, 0.5).unproject(c).sub(c.position);
      const t = Math.min(700, r.y < -1e-4 ? ((y - c.position.y) / r.y) * r.length() : 700) / r.length();
      sale[i].x = c.position.x + r.x * t; sale[i].z = c.position.z + r.z * t;
    }
    return sale;
  }

  /** Ajusta la sombra al suelo visible. Se mueve de a texeles enteros y no cambia de tamaño por nada: así no tiembla. */
  _sombra() {
    const { x, y } = this._luz, L = this._luz, M = 9, q = this.esquinas(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of q) for (const h of [this.piso - 4, this.piso + 8]) {
      const a = p.x * x.x + p.z * x.z, b = p.x * y.x + h * y.y + p.z * y.z;
      x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
    }
    const w = x1 - x0 + M * 2, h = y1 - y0 + M * 2;
    if (w > L.w || w < L.w * 0.78) L.w = w * 1.06; if (h > L.h || h < L.h * 0.78) L.h = h * 1.06;
    const n = this.opciones.sombra, tx = L.w / n, ty = L.h / n, cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / ty) * ty;
    // el centro sobre el eje de la luz, a la altura del piso
    const s = this.sol, c = s.shadow.camera;
    s.target.position.set(x.x * cx + y.x * cy, y.y * cy, x.z * cx + y.z * cy).addScaledVector(SOL, (this.piso - y.y * cy) / SOL.y);
    s.position.copy(s.target.position).addScaledVector(SOL, 220); s.target.updateMatrixWorld(); s.updateMatrixWorld();
    if (c.right !== L.w / 2 || c.top !== L.h / 2) { c.left = -L.w / 2; c.right = L.w / 2; c.top = L.h / 2; c.bottom = -L.h / 2; c.updateProjectionMatrix(); }
    s.shadow.normalBias = Math.max(tx, ty) * 1.4;
  }

  /**
   * Baja la resolución si no llega y la vuelve a subir de a poco; si al subir se ahoga, tarda cada vez más en probar.
   * Si después de dos bajadas no se ganó nada, lo que frena no son los píxeles (el procesador, o una pantalla a 30 o 40 cuadros): se vuelve a la nitidez entera y se lo deja en paz medio minuto, y cada vez más.
   */
  _acomoda(dt) {
    const a = this._auto; if (dt > 250) { a.suma = a.n = 0; return; }        // la pestaña estuvo dormida
    a.suma += dt; a.n++; if (a.suma < 800) return;
    const ms = a.suma / a.n; a.tregua -= a.suma / 1000; a.suma = a.n = 0; if (!this.escalaAuto || a.tregua > 0) return;
    if (ms > 21.5) {
      a.bien = 0; if (!a.bajo) a.partio = ms;
      if (a.bajo >= 2 && ms > a.partio * 0.92) { a.bajo = 0; a.tregua = a.calma = Math.min(300, a.calma * 2); this.escala = 1; this._sucio = true; return; }
      if (this.escala <= PISO) return;
      if (a.subio > 0) { a.espera = Math.min(60, a.espera * 2); a.subio = 0; }
      a.bajo++; this.escala = Math.max(PISO, this.escala * (ms > 32 ? 0.8 : 0.9)); this._sucio = true; return;
    }
    a.bajo = 0;
    a.subio--;
    if (ms < 18 && this.escala < 1 && ++a.bien >= a.espera) { a.bien = 0; a.subio = 5; this.escala = Math.min(1, this.escala * 1.1); this._sucio = true; }
  }

  cuadro() {
    const t0 = performance.now(), m = this.medida;
    if (this._antes) { const dt = t0 - this._antes; if (dt > 0 && dt < 1000) { m.intervalo = m.intervalo ? m.intervalo + (dt - m.intervalo) * 0.06 : dt; m.fps = 1000 / m.intervalo; } this._acomoda(dt); }
    this._antes = t0; if (this._perdido) return;
    if (this._sucio !== false) this.tamano();
    this.camara.updateMatrixWorld();
    // en baja la sombra va cuadro por medio, salvo que la cámara haya saltado: si no, un cuadro sale sin sombras
    const c = this.camara.position, salto = !this._ojo || this._ojo.distanceToSquared(c) > 16; (this._ojo ??= new THREE.Vector3(1e9, 0, 0));
    if (this._cuadros++ % this.opciones.cadaSombra === 0 || this._luz.w === 0 || salto) { this._sombra(); this._ojo.copy(c); this.renderer.shadowMap.needsUpdate = true; }
    // three da por subidas las instancias que pasaron por la sombra del cuadro anterior; sin esto, en baja quedaban un cuadro atrás
    this.renderer.info.render.frame++;
    this.renderer.info.reset(); this.renderer.render(this.escena, this.camara);
    const i = this.renderer.info.render; m.dibujos = i.calls; m.triangulos = i.triangles; m.escala = this.escala;
    const ms = performance.now() - t0; m.ms = m.ms ? m.ms + (ms - m.ms) * 0.08 : ms;
  }

  /** Suelta también la memoria de la placa, sin esperar al recolector. Después de esto el canvas ya no sirve. */
  suelta() { this._suelto = true; this._mira.disconnect(); this.sol.shadow.map?.dispose(); this._env?.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this._cartel?.remove(); }
}
