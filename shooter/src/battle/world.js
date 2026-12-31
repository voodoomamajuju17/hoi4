import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAPS } from './maps.js';
import { CAPITALES } from './capitales/index.js';
import { monumento, horizonte, letreros } from './capitales/mundo.js';
import { PISO } from './fortaleza.js';
import { Terrain, buildWater, CELL } from './terrain.js';
import { Kit, flushKit } from './kit.js';
import { OXIDADO, SUELO } from './modelos.js';
import { NavMap } from './nav.js';
import { Naturaleza } from './naturaleza.js';
import { ubicar } from './fijas.js';
import { reservarPistas, despejar, armarPistas } from './pista.js';
import { Interior } from './interior.js';
import { SALAR, Salar } from './salar.js';
import { bandos, deLado } from '../facciones/index.js';
import { cieloPara } from './cielos.js';

const _arr = new THREE.Vector3(), _sube = new THREE.Vector3(0, 1, 0);
/** Materiales que en la nieve quedan tapados por arriba. */
/** Lo que cada facción pinta de lo suyo en su fortaleza. */
const TENIDOS = new Set(['chapaB', 'chapaR', 'chapaG', 'glowR', 'pantallaR', 'tela']);
const NEVADOS = new Set(['rock', 'bark', 'corr', 'corrR', 'corrB', 'corrG', 'burlap', 'black', 'red', 'rust', 'techo', 'moldura', 'casco']);

/** Lo que flota en el aire: cantidad, color, velocidad (m/s), tamaño y forma de cada mota. */
const CAIDA = {
  snow: { n: 5200, col: [0.4125, 0.44, 0.473], v: '7.5,-3.1,1.2', tam: '34.', alfa: '.8' },
  ventisca: { n: 9500, col: [0.4, 0.43, 0.47], v: '15.,-4.2,3.', tam: '36.', alfa: '.85' },
  ash: { n: 900, col: [0.7, 0.238, 0.07], v: '1.6,.35,.5', tam: '16.', alfa: '.6' },
  rain: { n: 6500, R: 20, col: [0.42, 0.47, 0.52], v: '1.8,-19.,.7', baila: '.05', tam: '210.', min: '3.', max: '46.', alfa: '.5', forma: 'c.x+=c.y*.09; float a=smoothstep(.035,.0,abs(c.x))*smoothstep(.5,.1,abs(c.y));' },
  arena: { n: 7000, col: [0.52, 0.36, 0.2], v: '17.,-.5,5.', tam: '60.', max: '16.', alfa: '.55', forma: 'float a=smoothstep(.09,.0,abs(c.y))*smoothstep(.5,.1,abs(c.x));' },
  polvo: { n: 700, col: [0.5, 0.38, 0.24], v: '2.6,.12,.9', tam: '12.', alfa: '.5' },
  luci: { n: 260, col: [0.9, 1.5, 0.35], v: '.15,.0,.1', baila: '1.6', sube: true, late: true, tam: '26.', alfa: '.9' },
};

/**
 * WORLD — carga y descarga mapas de Magallanes.
 *   world.load(id)            reconstruye todo
 *   world.map / terrain / nav datos del mapa activo
 *   world.height(x,z)         terreno; world.floor(x,z) terreno o losa
 */
export class WorldSystem {
  static id = 'world';
  static cieloPara = cieloPara;
  static deps = ['render', 'materials', 'physics', 'sky'];

  constructor() {
    this.root = null;
    this._statics = [];
    this._time = 0;
  }

  async init(ctx) {
    this.ctx = ctx;
    this.modelos = await ctx.config.modelos;
    this._buildShared();
    this.load(ctx.config.map ?? 'estrecho');
  }

  spawn() {
    const b = this.map.bases.oeste;
    return { position: new THREE.Vector3(b.x, this.floor(b.x, b.z), b.z), yaw: b.yaw };
  }

  height(x, z) { return this.map.interior && this.nav && !this._cargando ? this.nav.floorAt(x, z) : this.terrain.height(x, z); }
  floor(x, z) { return this.salar?.rampa(x, z) ?? this.nav.floorAt(x, z); }
  /** ¿Hay trigo alto o follaje tupido acá? Agachado adentro no te ven de lejos. */
  esconde(x, z) { return this.naturaleza.tupido?.has(Math.floor(x / 2) * 4096 + Math.floor(z / 2)) ?? false; }

  /** Arma el mapa para los dos bandos que se enfrentan, con las obras de `plan` (ver _ejerPlan) o las de siempre, bajo `cielo` (ver cielos.js). Si ya está así, no hace nada. */
  load(id, plan = null, cielo = null, paisaje = null) {
    const { ctx } = this;
    const t0 = performance.now();
    const map = MAPS.find((m) => m.id === id) ?? CAPITALES.find((m) => m.id === id) ?? (id === SALAR.id ? SALAR : MAPS[0]), dos = bandos().join() + JSON.stringify(plan) + (cielo?.id ?? '') + (paisaje ?? '');
    if (this.root && this.map === map && this._dos === dos) return;
    this._dos = dos; const { oeste, este } = map.bases, [O, E] = bandos(); map.bases = { oeste, este, [O]: oeste, [E]: este }; map.paisaje = paisaje; map.viste?.(E);
    this.unload(); this._cargando = true;
    this.map = map;
    const phys = ctx.get('physics'), materials = ctx.get('materials');
    const terrain = (this.terrain = new Terrain(map));
    const kit = (this.kit = new Kit(terrain, map.seed));
    map.build(kit);
    const pistas = reservarPistas(map, terrain);
    terrain.bake();
    kit.reset('build');
    kit.veda = pistas; map.build(kit); kit.veda = null;
    if (pistas) { despejar(kit, pistas); armarPistas(kit, map, terrain, pistas); }
    if (map.interior) {
      this.fijas = map.fijas; this.fortines = null;
      for (const f of map.fijas) kit.nav.push({ x: f.x, z: f.z, hx: 0.45, hz: 0.45, yaw: f.yaw, y0: PISO, y1: PISO + 5.8 });
    } else if (map.salar) { this.fijas = []; this.fortines = null; }
    else Object.assign(this, ubicar(kit, map, terrain, plan, pistas));   // this.fijas
    // el mapa habla de oeste y este; la batalla, de facciones
    this.fijas = this.fijas.map((f) => ({ ...f, bando: deLado(f.bando), clave: deLado(f.clave) }));
    this.pistas = pistas && { [O]: pistas.oeste, [E]: pistas.este };

    this.root = new THREE.Group();
    this.root.name = 'world';
    const { mesh, farMesh, fina } = terrain.build(materials);
    mesh.userData.owNoShadow = farMesh.userData.owNoShadow = true;
    this.root.add(mesh, farMesh);
    mesh.updateMatrixWorld(true);
    this._statics.push(phys.addStatic(mesh, map.snowLine != null && map.snowLine < 20 ? 'sand' : map.suelo ?? 'dirt'));
    if (fina) { this.root.add(fina); fina.userData.owNoShadow = true; fina.updateMatrixWorld(true); this._statics.push(phys.addStatic(fina, map.snowLine != null && map.snowLine < 20 ? 'sand' : map.suelo ?? 'dirt')); }
    const casa = map.interior ? new THREE.Group() : this.root;
    this._statics.push(...flushKit(kit, casa, (k) => this.matMapa(k), phys));
    this.monumento = map.capital ? monumento(this, kit, phys) : null; if (map.capital) { horizonte(this, kit); letreros(this, kit); }
    this.water = null;
    if (map.sea != null) {
      this.water = buildWater(terrain, map.sea, map.ice ? { ice: true, color: 0x6f94a6 } : map.agua ?? {});
      this.root.add(this.water);
      if (map.ice) {
        // la laguna congelada se camina
        const g = new THREE.PlaneGeometry(150, 90).rotateX(-Math.PI / 2).translate(0, map.sea, 0);
        const ice = new THREE.Mesh(g);
        ice.updateMatrixWorld(true);
        this._statics.push(phys.addStatic(ice, 'glass'));
        kit.slabs.push({ x: 0, z: 0, hx: 75, hz: 45, yaw: 0, y: map.sea, soft: true });
      }
    }
    this.naturaleza.armar({ raiz: this.root, kit, terreno: terrain, mapa: map, calidad: ctx.config.quality, mat: (k) => this.matMapa(k) });
    this._rotors(kit); this._balancines(kit); this._mangas(kit);
    this._restos(kit);
    if (map.interior || map.capital || map.salar) this._grassU = null; else this._grass(terrain, map);
    this._weather(cielo?.particles ?? map.particles, map, cielo?.id === 'noche'); terrain.uMojado.value = cielo?.mojado ?? map.mojado ?? 0; this.lluvia = this.tipoWx === 'rain' ? 1 : 0; this.cielo = cielo;
    this._lights(kit);
    ctx.scene.add(this.root);
    if (map.salar) { mesh.visible = false; if (fina) fina.visible = false; this.salar = new Salar(this); } this.fondo = null; if (paisaje === 'salar') { mesh.visible = false; if (fina) fina.visible = false; this.fondo = new Salar(this, map.fort?.suelo ?? 0); }
    phys.rebuildStatic();
    this.nav = new NavMap(this, kit); this._cargando = false;
    this.interior = map.interior ? new Interior(this, kit) : null; this.interior?.armar([...casa.children]);

    const sky = ctx.get('sky');
    Object.assign(sky.celestial.site, { latitudeDeg: -53, dayOfYear: 330, ...map.sol }); // Magallanes, fin de primavera: el sol va por el norte
    sky.setWeather({ cirrusCoverage: 0.3, cirrusOpacity: 0.35, fogHeight: 18, cubierto: 0, manto: [0.86, 0.94, 1], ...map.weather, ...cielo?.weather });
    sky.setTimeOfDay(cielo?.hour ?? map.hour);
    materials.setGroundLevel?.(-50);
    // la nieve y el suelo claro devuelven luz a lo que está en sombra
    Object.assign(ctx.get('render').settings, { groundFill: 0.06, bounceFill: 0.09, skyFill: 0.85, ...map.luz, ...cielo?.luz });
    // barro (o nieve) que se les pega a las unidades y polvareda que levantan
    const nevado = !!map.nevado, c = map.palette.dirt;
    if (nevado) SUELO.barro.value.setRGB(0.42, 0.45, 0.5); else SUELO.barro.value.copy(c).multiplyScalar(0.62);
    SUELO.nieve.value = nevado ? 0.6 : 0;
    this.sombraRoca.value = map.sombraRoca ?? 1.25;
    this.polvo = nevado ? new THREE.Color(0.62, 0.68, 0.76) : c.clone().multiplyScalar(1.25);
    ctx.get('render').setExposureBias?.((map.exposure ?? 0) + (cielo?.exposure ?? 0));
    ctx.get('render').taa?.reset?.();
    ctx.get('render').exposure?.reset?.();
    console.info(`[world] ${map.id} en ${(performance.now() - t0).toFixed(0)} ms · ${phys.triangleCount} tris de colisión · ${kit.trees.length} árboles`);
    ctx.events.emit('world:loaded', { map });
  }

  unload() {
    if (!this.root) return;
    this.interior?.soltar(); this.interior = null; this.salar?.suelta(); this.fondo?.suelta(); this.salar = this.fondo = null; for (const q of this._sueltos ?? []) q.dispose(); this._sueltos = null; this.monumento = null;
    const phys = this.ctx.get('physics');
    for (const id of this._statics) phys.removeStatic(id);
    this._statics.length = 0;
    const render = this.ctx.get('render');
    for (const l of this._lamps ?? []) { render.removeLight(l); }
    this.ctx.scene.remove(this.root);
    this._grassU?.tH.value.dispose();
    this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.userData.shared) o.geometry.dispose(); });
    this.root = null;
  }

  /** `asphalt^`, `white^^`: el mismo material, corrido hacia la cámara para que la pista y su pintura no parpadeen contra el piso de abajo. */
  mat(pedido) {
    const k = pedido.replace(/\^+$/, ''), sube = pedido.length - k.length;
    const propio = this.map?.mats?.[k];
    const suyo = propio ?? (this.map?.interior ? this.map.estilo?.mats?.[k] : null), de = !propio && (suyo || (this.map?.interior && this.map.de !== 'ASC' && TENIDOS.has(k))) ? this.map.fort : null, id = (propio ? `${k}@${this.map.id}` : this.map?.nevado ? k + '~' : de ? `${k}@${this.map.de}` : k) + '^'.repeat(sube); // el Paso usa tintes más claros; las fortalezas, los colores de su dueña
    if (this._mats[id]) return this._mats[id];
    const M = this.ctx.get('materials');
    const chapa = (tint) => ['metal_painted', { tint, vertexMasks: false, bake: { tintA: 0xd2cfc8, tintB: 0xa19d95, seed: 62 } }]; // esmalte claro de la ASC
    const paintM = (tint) => ['metal_painted', { tint, vertexMasks: false }];
    const T = {
      concrete: ['concrete', { tint: 0xb9b6b0, vertexMasks: false }], dark: ['concrete', { tint: 0x5e6064, vertexMasks: false }],
      plaster: ['plaster', { tint: 0xc9c2b4, vertexMasks: false }], plasterR: ['plaster', { tint: 0xb06a55, vertexMasks: false }],
      plasterB: ['plaster', { tint: 0x7591a3, vertexMasks: false }], plasterY: ['plaster', { tint: 0xc2a35c, vertexMasks: false }],
      brick: ['brick', { vertexMasks: false }], rockwall: ['brick', { tint: 0xc4c6c8, vertexMasks: false }],
      metal: ['metal_brushed', { vertexMasks: false }], rust: ['metal_rust', { vertexMasks: false }],
      corr: ['corrugated', { vertexMasks: false }], corrR: ['corrugated', { tint: 0xa8503e, vertexMasks: false }],
      corrB: ['corrugated', { tint: 0x4d7288, vertexMasks: false }], corrG: ['corrugated', { tint: 0x5f7a52, vertexMasks: false }],
      white: ['plaster', { tint: 0xdedcd6, vertexMasks: false }], red: paintM(0xc23a30), purpura: paintM(0x7a3aa0), bronce: ['metal_painted', { tint: 0xb98a3c, vertexMasks: false }], green: paintM(0x3f6b3c), black: ['rubber', { tint: 0x55585c, vertexMasks: false }],
      wood: ['wood', { tint: 0x8a6b4d, vertexMasks: false }], plank: ['wood', { vertexMasks: false }], bark: ['bark', { vertexMasks: false }],
      techo: ['concrete', { tint: 0xbdbbb6, vertexMasks: false }], moldura: ['plaster', { tint: 0xe2ddd0, vertexMasks: false }], marco: ['wood', { tint: 0xe6dfd0, vertexMasks: false }],
      adobe: ['plaster', { tint: 0xb39f82, vertexMasks: false }], palma: ['burlap', { tint: 0xb5ad92, vertexMasks: false }], piedra: ['concrete', { tint: 0xe2dfc6, vertexMasks: false }],
      grua: paintM(0x2f6fa3), grua2: paintM(0xd98a1e), naval: paintM(0x23303d), naranja: paintM(0xc4581e),
      casco: ['plaster', { tint: 0x4f86ad, vertexMasks: false }],
      chapaB: chapa(de?.col[0] ?? 0xeceae4), chapaR: chapa(de?.col[1] ?? 0xc42a20), chapaG: chapa(de?.col[2] ?? 0x53575c), negro: ['rubber', { tint: 0x3a3d40, vertexMasks: false }],
      piso: chapa(0x73777c), pisoO: chapa(0x5a5e63),
      burlap: ['burlap', { vertexMasks: false }], rock: ['rock', { vertexMasks: false }], asphalt: ['asphalt', { vertexMasks: false }],
    };
    // estas bases salen muy oscuras a la sombra: se aclaran por tinte
    const claro = { corrugated: 2.6, wood: 1.5, brick: 1.35, plaster: 1.12 };
    // los estilos de las fortalezas viven a la luz de las lámparas: necesitan bases más claras
    if (propio) Object.assign(claro, { plaster: 1.55, concrete: 1.5, concrete_floor: 1.3, metal_painted: 1.7, brick: 1.25, wood: 1.5, rock: 1.4, corrugated: 1.35 });
    if (suyo && !propio) Object.assign(claro, { concrete: 1.9, rock: 1.6, wood: 2.1, brick: 1.8, plaster: 1.25, metal_painted: 1.5, bark: 1.9, tile: 1.35, burlap: 1.35 });
    let m;
    const glow = { glowR: [de?.luz ?? 0xff3a24, 5], glowG: [0x7dff48, 3.2], glowW: [0xffe2b8, 5], glowF: [0xdfeaff, 6], glowC: [0xffd49a, 6], pantallaR: [de?.luz ?? 0xff4a34, 1.4], pantallaB: [0xffd9c4, 1.1] }[k];
    if (suyo && !Array.isArray(suyo)) m = new THREE.MeshStandardMaterial({ color: suyo.c, roughness: suyo.r ?? 0.6, metalness: suyo.m ?? 0, ...(suyo.e ? { emissive: suyo.e, emissiveIntensity: suyo.i ?? 1 } : null), ...(suyo.doble ? { side: THREE.DoubleSide } : null), ...(suyo.o ? { transparent: true, opacity: suyo.o, depthWrite: false } : null) });
    else if (glow) m = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: glow[0], emissiveIntensity: glow[1], roughness: 0.4 });
    else if (k === 'vidrio') m = new THREE.MeshStandardMaterial({ color: 0xa9c2cc, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    else if (k === 'tela') m = new THREE.MeshStandardMaterial({ color: de?.col[3] ?? 0xa81c16, roughness: 0.92 });
    else if (k === 'surco') m = new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: 0.85 });
    else if (k === 'zinc') m = new THREE.MeshStandardMaterial({ color: 0x8f9698, roughness: 0.55, metalness: 0.25 });
    else if (k === 'amarillo' || k === 'filo') m = new THREE.MeshStandardMaterial({ color: 0xd8a01c, roughness: 0.6 });
    else if (k === 'panel') m = new THREE.MeshStandardMaterial({ color: 0x0d1a38, roughness: 0.18, metalness: 0.35 });
    else if (k === 'pane') m = new THREE.MeshStandardMaterial({ color: 0x9fc4a8, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    else {
      const nieve = k.endsWith('*'), [n, op] = suyo?.[0] === 'esmalte' ? chapa(suyo[1]) : suyo ? [suyo[0], { tint: suyo[1], vertexMasks: false, ...suyo[2] }] : T[nieve ? k.slice(0, -1) : k] ?? T.concrete, o = { ...op, clave: id }; // la clave distingue tintes que superan el blanco
      if (claro[n] && suyo?.[0] !== 'esmalte') o.tint = new THREE.Color(o.tint ?? 0xffffff).multiplyScalar(claro[n] * (this.map.nevado ? 1.25 : 1));
      if (nieve) {
        // el tinte se aplica después del polvo: la nieve va dividida para que salga blanca
        const c = new THREE.Color(0xd3dbe2), t = new THREE.Color(o.tint ?? 0xffffff);
        m = M.get(n, { ...o, dustColor: c.setRGB(c.r / t.r, c.g / t.g, c.b / t.b), weather: [2.4, 0.35, 0, 0.35] });
      } else m = M.get(n, o);
      if ((n === 'rock' || n === 'bark') && !m.userData.sombraClara) {
        // la cara en sombra de rocas y troncos toma más rebote del suelo, y más neutro que el azul del cielo
        const antes = m.onBeforeCompile, clave = m.customProgramCacheKey.bind(m), u = this.sombraRoca;
        m.userData.sombraClara = true;
        m.onBeforeCompile = (sh, r) => {
          antes.call(m, sh, r); sh.uniforms.uSombraRoca = u;
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSombraRoca;')
            .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 i = reflectedLight.indirectDiffuse; float l = dot(i, vec3(.3, .5, .2)); reflectedLight.indirectDiffuse = mix(i, l * vec3(1.1, 1., .88) * normalize(diffuseColor.rgb + .001) * 1.732, .5) * uSombraRoca; }');
        };
        m.customProgramCacheKey = () => clave() + '|roca';
      }
    }
    const pega = sube ? 3 + sube * 2 : propio && { calle: 1, ace: 2, plaza: 2, pint: 4 }[k]; if (pega) { m.polygonOffset = true; m.polygonOffsetFactor = -pega; m.polygonOffsetUnits = -pega * 3; }   // el piso de la ciudad va encima del terreno sin parpadear de lejos
    return (this._mats[id] = m);
  }

  /* --------------------------------------------------------- vegetación */

  _buildShared() {
    this._mats = {}; this.sombraRoca = { value: 1 };
    this.naturaleza = new Naturaleza();
  }

  /** En la nieve, lo que está a la intemperie usa la versión nevada del material. */
  matMapa(k) { return this.mat(this.map.nevado && NEVADOS.has(k) ? k + '*' : k); }

  /** Vehículos quemados: el modelo del mod en pose fija, con versión lejana. */
  _restos(kit) {
    const T = this.terrain, n = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const { R, x, y, z, yaw } of kit.wrecks) {
      const l = new THREE.LOD(), mat = this.modelos.material(this.modelos.m[R.modelo].tex, OXIDADO);
      for (const [lod, d] of [[0, 0], [1, 18], [2, 50]]) { const m = new THREE.Mesh(this.modelos.quieta(R.modelo, lod, R.giros), mat); m.userData.shared = true; l.addLevel(m, d); }
      l.position.set(x, y, z);
      // acostado sobre la pendiente, más la inclinación propia
      n.set(T.height(x - 1.6, z) - T.height(x + 1.6, z), 3.2, T.height(x, z - 1.6) - T.height(x, z + 1.6)).normalize();
      l.quaternion.setFromUnitVectors(Y, n).multiply(q.setFromEuler(e.set(R.inclina[0], yaw, R.inclina[1], 'YXZ')));
      l.name = 'resto-' + R.modelo;
      this.root.add(l);
    }
  }

  /** Mangas de viento de los aeródromos: cinco tramos que caen y flamean según el viento del mapa. */
  _mangas(kit) {
    this.mangas = (kit.mangas ?? []).map((q, n) => {
      const g = new THREE.Group(); g.position.set(q.x, q.y, q.z); g.rotation.y = 2.3; g.userData.fase = n * 1.7; let p = g;
      for (let i = 0; i < 5; i++) { const r = 0.34 - i * 0.045, k = new THREE.Group(); k.position.z = i ? 0.5 : 0.08; k.add(new THREE.Mesh(new THREE.CylinderGeometry(r - 0.045, r, 0.5, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.25), this._telaManga(i & 1))); p.add(k); p = k; }
      this.root.add(g); return g;
    });
  }
  _telaManga(b) { return ((this._tm ??= {})[+b] ??= new THREE.MeshStandardMaterial({ color: b ? 0xe8e4da : 0xe0601e, roughness: 0.9, side: THREE.DoubleSide })); }

  _rotors(kit) {
    this.rotors = kit.spin.map((s) => {
      const blades = [0, 1, 2].map((i) => new THREE.CylinderGeometry(0.12, 0.75, s.r, 6).scale(1, 1, 0.22).translate(0, s.r / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ((i * Math.PI * 2) / 3)));
      const m = new THREE.Mesh(mergeGeometries(blades), this.mat('white'));
      m.position.set(s.x, s.y, s.z);
      m.rotation.z = s.phase;
      this.root.add(m);
      return m;
    });
  }

  /** Bombas de petróleo: el balancín sube y baja. */
  _balancines(kit) {
    this.vaiven = (kit.vaiven ?? []).map((b) => {
      const g = new THREE.Group(), caja = (k, x, y, z, w, h, d, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(k)); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); };
      caja('grua2', 0, 0, 0, 6.6, 0.46, 0.4); caja('grua2', 3.35, -0.35, 0, 0.7, 1.7, 0.5); caja('rust', 3.62, -2.4, 0, 0.07, 3.2, 0.07); caja('black', -3, -0.2, 0, 0.9, 0.9, 0.7);
      g.position.set(b.x, b.y, b.z); g.rotation.order = 'YXZ'; g.rotation.y = b.yaw; g.userData.fase = b.fase; this.root.add(g); return g;
    });
  }

  /** Coirón: matas que se reciclan alrededor de la cámara leyendo la altura. */
  _grass(terrain, map) {
    const q = this.ctx.config.quality;
    const count = { min: 900, low: 2600, medium: 7000, high: 12000, ultra: 18000 }[q] ?? 7000;
    const pos = [], nor = [], tip = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28, lean = 0.16 + (i % 3) * 0.07, w = 0.026, h = 0.42 + (i % 2) * 0.16;
      const cx = Math.cos(a), cz = Math.sin(a);
      const p = [[-cz * w, 0, cx * w], [cz * w, 0, -cx * w], [cx * lean, h, cz * lean]];
      p.forEach((v, k) => { pos.push(v[0] + cx * 0.05, v[1], v[2] + cz * 0.05); nor.push(cx * 0.3, 0.95, cz * 0.3); tip.push(k === 2 ? 1 : 0); });
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
    const off = new Float32Array(count * 4), R = 46;
    for (let i = 0; i < count; i++) {
      off[i * 4] = Math.random() * R * 2; off[i * 4 + 1] = Math.random() * R * 2;
      off[i * 4 + 2] = Math.random(); off[i * 4 + 3] = Math.random();
    }
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
    g.instanceCount = count;
    const U = (this._grassU = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, tH: { value: terrain.heightTexture() }, uW: { value: map.wind ?? 1 } });
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide });
    const P = map.pasto ?? {}, ca = P.a ?? map.palette.a.clone().lerp(new THREE.Color(0xd2bd7a), 0.35), cb = P.b ?? map.palette.b;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute vec4 aOff; attribute float aTip; uniform vec3 uCam; uniform float uTime,uW; uniform sampler2D tH; varying vec3 vGc;`)
        .replace('#include <begin_vertex>', `
  float R=${R.toFixed(1)};
  vec2 w = mod(aOff.xy - uCam.xz, 2.*R) - R + uCam.xz;
  vec2 tuv = (w + ${terrain.half.toFixed(1)}) / ${CELL.toFixed(2)};
  ivec2 ti = clamp(ivec2(tuv), ivec2(0), ivec2(${terrain.n - 2})); vec2 f = fract(tuv);
  vec4 ha = texelFetch(tH, ti, 0), hb = texelFetch(tH, ti+ivec2(1,0), 0), hc = texelFetch(tH, ti+ivec2(0,1), 0), hd = texelFetch(tH, ti+ivec2(1,1), 0);
  float gy = f.x+f.y<=1. ? ha.r+(hb.r-ha.r)*f.x+(hc.r-ha.r)*f.y : hd.r+(hc.r-hd.r)*(1.-f.x)+(hb.r-hd.r)*(1.-f.y);
  float den = mix(mix(ha.g,hb.g,f.x),mix(hc.g,hd.g,f.x),f.y);
  float dd = length(w-uCam.xz);
  float sc = step(aOff.z*.9+.06, den) * (0.65+aOff.w*.9) * (1.-smoothstep(R*.62,R,dd));
  float an = aOff.w*6.283; mat2 ro = mat2(cos(an),-sin(an),sin(an),cos(an));
  vec3 transformed = position; transformed.xz = ro*transformed.xz;
  float gust = (sin(uTime*2.1+w.x*.21+w.y*.13)+sin(uTime*3.7+w.x*.5))*.07*uW + .12*uW;
  transformed.x += gust*aTip;${P.alto ? ` transformed.y *= ${P.alto.toFixed(2)}; transformed.xz *= ${(P.ancho ?? 1.2).toFixed(2)};` : ''} transformed *= sc; transformed += vec3(w.x, gy-.02, w.y);
  vGc = mix(vec3(${cb.r.toFixed(3)},${cb.g.toFixed(3)},${cb.b.toFixed(3)})*.6, vec3(${ca.r.toFixed(3)},${ca.g.toFixed(3)},${ca.b.toFixed(3)})*1.25, aTip*(.5+aOff.z*.5));`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGc;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vGc;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz + normal*.25);');
    };
    m.customProgramCacheKey = () => 'magallanes-grass-' + map.id;
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'grass';
    mesh.frustumCulled = false;
    mesh.userData.owNoPrepass = true;
    mesh.userData.owNoShadow = true;
    this.root.add(mesh);
  }

  /** Lo que cae o vuela alrededor de la cámara. Bajo techo se corre hacia afuera (uCub). */
  _weather(tipo, map, noche) {
    if (noche && map.luci && !tipo) tipo = 'luci'; this.tipoWx = tipo; this._tor = null; this._wx = CAIDA[tipo] ? this._caida(tipo, noche).U : null;
  }
  _caida(tipo, noche = false) {
    const T = CAIDA[tipo], low = this.ctx.config.floja && T.n > 6000 ? 0.7 : 1, n = Math.round(T.n * low), R = T.R ?? 24;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = Math.random() * R * 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const U = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uCub: { value: 0 }, uK: { value: 1 }, uCol: { value: new THREE.Color(...T.col) } };
    if (T.dia && !noche) U.uCol.value.multiplyScalar(T.dia);
    const m = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uCam; uniform float uTime,uCub; varying float vA;
void main(){ float R=${R.toFixed(1)}; vec3 v=vec3(${T.v});
 vec3 q=position+v*uTime+vec3(sin(uTime*1.3+position.y),${T.sube ? 'sin(uTime*.7+position.x*3.)*2.' : '0.'},cos(uTime*1.1+position.x))*${T.baila ?? '.5'};
 q=mod(q-uCam,2.*R)-R+uCam; vec4 mv=viewMatrix*vec4(q,1.); float d=length(mv.xyz);
 vA=(1.-smoothstep(R*.6,R,d))*smoothstep(.5+uCub,2.+uCub*1.4,d)${T.late ? '*(.5+.5*sin(uTime*3.+position.z*40.))' : ''}; gl_PointSize=clamp(${T.tam}/d,${T.min ?? '1.2'},${T.max ?? '7.'}); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uK; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; ${T.forma ?? 'float a=smoothstep(.5,.15,length(c));'} a*=vA*uK*${T.alfa}; if(a<.01) discard; gl_FragColor=vec4(uCol,a); }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    pts.renderOrder = 5;
    this.root.add(pts); return { U, pts };
  }
  /** Tormenta de arena en plena batalla (la levanta el Néyed): `k` de 0 a 1. Espesa la niebla de siempre y suma arena volando. */
  tormentaArena(k) {
    if (!this.root || (!k && !this._tor)) return; const sky = this.ctx.get('sky'), F = sky.fog;
    this._tor ??= { ...this._caida('arena'), k: 0, s: F.scatter, e: F.extinction, h: F.heightScale }; const Q = this._tor; Q.k = k; Q.U.uK.value = k; Q.pts.visible = k > 0.02;
    F.scatter = Q.s + 0.03 * k; F.extinction = Q.e + 0.0125 * k; F.heightScale = Q.h + (42 - Q.h) * Math.max(0, k); sky._applyFog(); const A = this.ctx.get('audio'); if (Math.abs(k - (Q.a ?? 0)) > 0.2 || (!k && Q.a)) { Q.a = k; A.ambience?.lugar?.({ ...A._lugar, arena: Math.max(k * 1.4, A._lugar?.arena ?? 0) }); }
    if (!k) { F.scatter = Q.s; F.extinction = Q.e; F.heightScale = Q.h; sky._applyFog(); }
  }

  _lights(kit) {
    const render = this.ctx.get('render');
    this._lamps = [];
    // cantidad fija de luces: la cuenta es parte de la clave de los shaders
    for (let i = 0; i < 3; i++) {
      const s = kit.lights[i];
      const l = new THREE.PointLight(s?.color ?? 0xffffff, s ? s.i : 0, s ? s.range : 10, 1.8);
      l.position.set(s?.x ?? 0, s?.y ?? -100, s?.z ?? 0);
      this.root.add(l);
      this._lamps.push(l);
    }
  }

  /** El cullido de luces cambiaría la permutación: se mantienen siempre visibles. */
  update(dt, ctx) {
    this._time += dt;
    const t = this._time, cam = ctx.camera.position; this.fondo?.avanza(dt * 19.5);
    if (this.water) this.water.userData.uTime.value = this.map.ice ? 0 : t;
    if (this._grassU) { this._grassU.uCam.value.copy(cam); this._grassU.uTime.value = t; }
    if (this._wx) {
      this._wx.uCam.value.copy(cam); this._wx.uTime.value = t;
      if ((this._cubT = (this._cubT ?? 0) - dt) <= 0) { this._cubT = 0.25; const P = ctx.get('physics'); this._cub = P.raycastAny(_arr.copy(cam), _sube, 14, P.MASK.WORLD) ? 1 : 0; }
      this._wx.uCub.value += ((this._cub ? 4.5 : 0) - this._wx.uCub.value) * Math.min(1, dt * 5);
    }
    if (this._tor?.k) { this._tor.U.uCam.value.copy(cam); this._tor.U.uTime.value = t; }
    if (this.root && (this._detT = (this._detT ?? 0) - dt) <= 0) {
      this._detT = 0.3;
      const R = { min: 20, low: 28, medium: 50, high: 80 }[ctx.config.quality] ?? 120, k = Math.tan((ctx.camera.fov * Math.PI) / 360) / 0.7;
      for (const c of this.kit.celdas) { const v = Math.hypot(c.x - cam.x, c.z - cam.z) * k < (c.fino ? R * 1.9 + c.fino : R + 28); for (const m of c.mallas) m.visible = v; }
    }
    if (this.root) this.naturaleza.actualizar(t, ctx.camera);
    if (this.interior && !this._cargando) this.interior.update(dt, cam);
    for (const g of this.vaiven ?? []) g.rotation.z = Math.sin(t * 1.1 + g.userData.fase) * 0.24;
    for (const g of this.mangas ?? []) { const v = Math.min(1.6, this.map.wind ?? 1), f = g.userData.fase; g.rotation.y = 2.3 + Math.sin(t * 0.31 + f) * 0.35; let p = g.children[0], i = 0; while (p) { p.rotation.x = (i ? 0.11 : 0.3) * (1.7 - v) + Math.sin(t * 5.2 - i * 0.9 + f) * 0.07 * v; p.rotation.y = Math.sin(t * 3.7 - i * 0.8 + f) * 0.09 * v; p = p.children[1]; i++; } }
    for (const r of this.rotors ?? []) r.rotation.z += dt * 0.9 * (this.map.wind ?? 1);
  }

  async prewarmMaterials() {}
  dispose() { this.unload(); }
}
