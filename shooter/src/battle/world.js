import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAPS } from './maps.js';
import { Terrain, buildWater, CELL } from './terrain.js';
import { Kit, flushKit, mat4 } from './kit.js';
import { OXIDADO } from './modelos.js';
import { NavMap } from './nav.js';

/**
 * WORLD — carga y descarga mapas de Magallanes.
 *   world.load(id)            reconstruye todo
 *   world.map / terrain / nav datos del mapa activo
 *   world.height(x,z)         terreno; world.floor(x,z) terreno o losa
 */
export class WorldSystem {
  static id = 'world';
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
    const b = this.map.bases.EFE;
    return { position: new THREE.Vector3(b.x, this.floor(b.x, b.z), b.z), yaw: b.yaw };
  }

  height(x, z) { return this.terrain.height(x, z); }
  floor(x, z) { return this.nav.floorAt(x, z); }

  load(id) {
    const { ctx } = this;
    const t0 = performance.now();
    const map = MAPS.find((m) => m.id === id) ?? MAPS[0];
    this.unload();
    this.map = map;
    const phys = ctx.get('physics'), materials = ctx.get('materials');
    const terrain = (this.terrain = new Terrain(map));
    const kit = (this.kit = new Kit(terrain, map.seed));
    map.build(kit);
    terrain.bake();
    kit.reset('build');
    map.build(kit);

    this.root = new THREE.Group();
    this.root.name = 'world';
    const { mesh, farMesh } = terrain.build(materials);
    mesh.userData.owNoShadow = farMesh.userData.owNoShadow = true;
    this.root.add(mesh, farMesh);
    mesh.updateMatrixWorld(true);
    this._statics.push(phys.addStatic(mesh, map.snowLine != null && map.snowLine < 20 ? 'sand' : 'dirt'));
    this._statics.push(...flushKit(kit, this.root, (k) => this.mat(k), phys));
    this.water = null;
    if (map.sea != null) {
      this.water = buildWater(terrain, map.sea, map.ice ? { ice: true, color: 0x6f94a6 } : {});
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
    this._trees(kit);
    this._rotors(kit);
    this._restos(kit);
    this._grass(terrain, map);
    this._weather(map);
    this._lights(kit);
    ctx.scene.add(this.root);
    phys.rebuildStatic();
    this.nav = new NavMap(this, kit);

    const sky = ctx.get('sky');
    Object.assign(sky.celestial.site, { latitudeDeg: -53, dayOfYear: 330 }); // Magallanes, fin de primavera: el sol va por el norte
    sky.setWeather({ cirrusCoverage: 0.3, cirrusOpacity: 0.35, ...map.weather });
    sky.setTimeOfDay(map.hour);
    materials.setGroundLevel?.(-50);
    ctx.get('render').setExposureBias?.(map.exposure ?? 0);
    ctx.get('render').taa?.reset?.();
    ctx.get('render').exposure?.reset?.();
    console.info(`[world] ${map.id} en ${(performance.now() - t0).toFixed(0)} ms · ${phys.triangleCount} tris de colisión · ${kit.trees.length} árboles`);
    ctx.events.emit('world:loaded', { map });
  }

  unload() {
    if (!this.root) return;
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

  mat(k) {
    if (this._mats[k]) return this._mats[k];
    const M = this.ctx.get('materials');
    const paintM = (tint) => ['metal_painted', { tint, vertexMasks: false }];
    const T = {
      concrete: ['concrete', { tint: 0xb9b6b0, vertexMasks: false }], dark: ['concrete', { tint: 0x5e6064, vertexMasks: false }],
      plaster: ['plaster', { tint: 0xc9c2b4, vertexMasks: false }], plasterR: ['plaster', { tint: 0xb06a55, vertexMasks: false }],
      plasterB: ['plaster', { tint: 0x7591a3, vertexMasks: false }], plasterY: ['plaster', { tint: 0xc2a35c, vertexMasks: false }],
      brick: ['brick', { vertexMasks: false }], rockwall: ['brick', { tint: 0x8d9094, vertexMasks: false }],
      metal: ['metal_brushed', { vertexMasks: false }], rust: ['metal_rust', { vertexMasks: false }],
      corr: ['corrugated', { vertexMasks: false }], corrR: ['corrugated', { tint: 0xa8503e, vertexMasks: false }],
      corrB: ['corrugated', { tint: 0x4d7288, vertexMasks: false }], corrG: ['corrugated', { tint: 0x5f7a52, vertexMasks: false }],
      white: ['plaster', { tint: 0xdedcd6, vertexMasks: false }], red: paintM(0xc23a30), green: paintM(0x3f6b3c), black: ['rubber', { tint: 0x55585c, vertexMasks: false }],
      wood: ['wood', { tint: 0x8a6b4d, vertexMasks: false }], plank: ['wood', { vertexMasks: false }], bark: ['wood', { tint: 0x6d5a4a, vertexMasks: false }],
      burlap: ['burlap', { vertexMasks: false }], rock: ['concrete', { tint: 0x8c8a87, scale: 4.5, vertexMasks: false }], asphalt: ['asphalt', { vertexMasks: false }],
    };
    let m;
    const glow = { glowR: [0xff3a24, 5], glowG: [0x7dff48, 3.2], glowW: [0xffe2b8, 5] }[k];
    if (glow) m = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: glow[0], emissiveIntensity: glow[1], roughness: 0.4 });
    else if (k === 'pane') m = new THREE.MeshStandardMaterial({ color: 0x9fc4a8, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    else m = M.get(...(T[k] ?? T.concrete));
    return (this._mats[k] = m);
  }

  /* --------------------------------------------------------- vegetación */

  _buildShared() {
    this._mats = {};
    // Lenga "árbol bandera": tronco y copa peinados por el viento del oeste.
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.1, 1.2, 0.05], [0.45, 2.3, 0], [1.15, 3.3, -0.05], [2.1, 3.9, 0]].map((p) => new THREE.Vector3(...p)));
    const parts = [new THREE.TubeGeometry(curve, 9, 0.17, 6)];
    { const p = parts[0].attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1.25 - y * 0.24; const c = curve.getPoint(Math.min(1, Math.max(0, y / 3.95))); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, y, c.z + (p.getZ(i) - c.z) * k); } }
    for (const [t, dx, dy, dz] of [[0.5, 1.3, 1.1, 0.8], [0.62, 1.5, 0.8, -0.9], [0.72, 1.0, 1.0, 0.5], [0.4, 0.8, 0.9, -0.7]]) {
      const a = curve.getPoint(t), b = a.clone().add(new THREE.Vector3(dx, dy, dz));
      parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.06, 5));
    }
    this._trunk = mergeGeometries(parts.map((g) => g.toNonIndexed()));
    this._leaf = this._leaves(46, 1, rnd);
    this._leafFar = this._leaves(9, 2.1, rnd);
    this._leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide });
    this._trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b4038, roughness: 0.95 });
  }

  /** Copa de lenga: rombos orientados hacia afuera de cada mata. */
  _leaves(density, scale, rnd) {
    const pos = [], nor = [], col = [];
    const clumps = [[1.1, 3.6, 0.1, 1.0], [2.0, 4.1, 0.6, 1.0], [2.1, 3.9, -0.7, 0.95], [3.0, 4.2, 0, 0.9], [1.7, 4.7, 0, 0.8], [2.6, 3.5, 0.9, 0.7], [2.7, 3.4, -0.9, 0.65], [0.5, 3.1, 0.7, 0.55], [3.7, 4.0, 0.3, 0.55]];
    const v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const [cx, cy, cz, r] of clumps) {
      const count = Math.round(density * r);
      for (let i = 0; i < count; i++) {
        const u = rnd() * 2 - 1, th = rnd() * 6.283, q = Math.sqrt(1 - u * u);
        n.set(q * Math.cos(th), u, q * Math.sin(th));
        const rr = r * (0.62 + rnd() * 0.42);
        v.set(cx + n.x * rr * 1.25, cy + n.y * rr * 0.5, cz + n.z * rr);
        const sz = (0.2 + rnd() * 0.22) * scale;
        a.set(rnd() - 0.2, rnd() * 0.5 - 0.25, rnd() - 0.5).normalize().multiplyScalar(sz * 1.6);
        b.crossVectors(a, n).normalize().multiplyScalar(sz * 0.72);
        const N = n.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.55, 0)).normalize();
        const shade = 0.55 + 0.45 * (n.y * 0.5 + 0.5) + rnd() * 0.18 - 0.06;
        const P = [v.clone().sub(a), v.clone().add(b), v.clone().add(a), v.clone().sub(b)];
        for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(P[k].x, P[k].y, P[k].z); nor.push(N.x, N.y, N.z); col.push(shade, shade, shade); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  _trees(kit) {
    this.groves = [];
    const cells = new Map(), S = 62;
    for (const t of kit.trees) {
      const id = Math.floor(t.x / S) + ',' + Math.floor(t.z / S);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push(t);
    }
    const autumn = this.map.id === 'estrecho', snow = this.map.id === 'paso', c = new THREE.Color();
    for (const list of cells.values()) {
      const n = list.length;
      const trunks = new THREE.InstancedMesh(this._trunk, this._trunkMat, n);
      const near = new THREE.InstancedMesh(this._leaf, this._leafMat, n), far = new THREE.InstancedMesh(this._leafFar, this._leafMat, n);
      let cx = 0, cz = 0;
      list.forEach((t, i) => {
        cx += t.x / n; cz += t.z / n;
        const m = mat4(t.x, t.y, t.z, 0, t.yaw, 0, t.s, t.s, t.s);
        for (const q of [trunks, near, far]) q.setMatrixAt(i, m);
        if (snow) c.setHSL(0.27, 0.12, 0.2 + t.tone * 0.14);
        else if (autumn && t.tone > 0.45) c.setHSL(0.015 + (t.tone - 0.45) * 0.13, 0.72, 0.22 + t.tone * 0.1);
        else c.setHSL(0.24 - t.tone * 0.05, 0.42, 0.17 + t.tone * 0.08);
        near.setColorAt(i, c); far.setColorAt(i, c);
      });
      for (const m of [trunks, near, far]) { m.userData.shared = true; m.computeBoundingSphere(); this.root.add(m); }
      near.name = far.name = 'foliage';
      far.visible = false;
      this.groves.push({ cx, cz, near, far });
    }
  }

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

  /** Coirón: matas que se reciclan alrededor de la cámara leyendo la altura. */
  _grass(terrain, map) {
    const q = this.ctx.config.quality;
    const count = { low: 2600, medium: 7000, high: 12000, ultra: 18000 }[q] ?? 7000;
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
    const ca = map.palette.a.clone().lerp(new THREE.Color(0xd2bd7a), 0.35), cb = map.palette.b;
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
  transformed.x += gust*aTip; transformed *= sc; transformed += vec3(w.x, gy-.02, w.y);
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

  _weather(map) {
    this._wx = null;
    if (!map.particles) return;
    const snow = map.particles === 'snow';
    const n = snow ? 5200 : 900, R = 24;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = Math.random() * R * 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const U = (this._wx = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uCol: { value: new THREE.Color(snow ? 0.75 : 0.5, snow ? 0.8 : 0.17, snow ? 0.86 : 0.05) } });
    const m = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uCam; uniform float uTime; varying float vA;
void main(){ float R=${R.toFixed(1)}; vec3 v=vec3(${snow ? '7.5,-3.1,1.2' : '1.6,.35,.5'});
 vec3 q=position+v*uTime+vec3(sin(uTime*1.3+position.y),0.,cos(uTime*1.1+position.x))*.5;
 q=mod(q-uCam,2.*R)-R+uCam; vec4 mv=viewMatrix*vec4(q,1.); float d=length(mv.xyz);
 vA=(1.-smoothstep(R*.6,R,d))*smoothstep(.5,2.,d); gl_PointSize=clamp(${snow ? '34.' : '16.'}/d,1.2,7.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.15,d)*vA*${snow ? '.8' : '.6'}; if(a<.01) discard; gl_FragColor=vec4(uCol*${snow ? '.55' : '1.4'},a); }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    pts.renderOrder = 5;
    this.root.add(pts);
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
    const t = this._time, cam = ctx.camera.position;
    if (this.water) this.water.userData.uTime.value = this.map.ice ? 0 : t;
    if (this._grassU) { this._grassU.uCam.value.copy(cam); this._grassU.uTime.value = t; }
    if (this._wx) { this._wx.uCam.value.copy(cam); this._wx.uTime.value = t; }
    if ((this._lodT = (this._lodT ?? 0) - dt) <= 0) {
      this._lodT = 0.3;
      const R = { low: 55, medium: 80 }[ctx.config.quality] ?? 120;
      for (const g of this.groves ?? []) { const f = Math.hypot(g.cx - cam.x, g.cz - cam.z) > R; g.near.visible = !f; g.far.visible = f; }
    }
    for (const r of this.rotors ?? []) r.rotation.z += dt * 0.9 * (this.map.wind ?? 1);
  }

  async prewarmMaterials() {}
  dispose() { this.unload(); }
}
