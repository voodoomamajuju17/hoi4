/** Página de retrato.cjs: una unidad ya convertida, sola, con el sombreador del juego. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Modelos, materiales, COLORES } from '../../src/vista/modelos.js';

const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), E = new THREE.Scene(), S = new THREE.DirectionalLight(0xfff0d8, 3.4), C = new THREE.PerspectiveCamera(24, 1, 0.1, 900);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; E.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; E.environmentIntensity = 0.7; S.castShadow = true; S.shadow.mapSize.set(1024, 1024); E.add(S, S.target); document.body.append(R.domElement);

/** Pone una unidad. `cuadro`: de sus poses; `paño`: con el banderín o sin él. Devuelve sus medidas. */
let puesto = null; window.pone = async (fac, tipo, { cuadro = null, pano = false } = {}) => {
  if (puesto) { E.remove(puesto); puesto.geometry.dispose(); puesto.material.dispose(); }
  const M = await Modelos.traer([fac], null, { tipos: [tipo] }), m = M.m[`${fac}_${tipo}`], { mat } = materiales(m, M.tex[m.tex], COLORES[fac]), g = m.geos[0].clone(), H = g.attributes.aHueso; if (M.prestados[`${fac}_${tipo}`]) throw new Error(`no está ${fac}_${tipo}: convertilo primero`);
  if (!pano) { const I = []; for (let t = 0; t < g.index.count; t += 3) { const w = H.getW(g.index.getX(t)); if (w < 0.5 || w > 2.5) I.push(g.index.getX(t), g.index.getX(t + 1), g.index.getX(t + 2)); } g.setIndex(I); }
  const f = cuadro ?? (m.clase === 'infanteria' ? m.clips[tipo === 'obr' ? 'trabaja' : 'apunta']?.i ?? 0 : 0), da = (n, L) => g.setAttribute(n, new THREE.InstancedBufferAttribute(Float32Array.from(L), 4)); da('iA', [f, m.clase === 'infanteria' ? f : 0, 0, 0]); da('iB', [0, 0, 0, 0]); da('iC', [0, 0, 0, 0]);
  puesto = new THREE.InstancedMesh(g, mat, 1); puesto.setMatrixAt(0, new THREE.Matrix4()); puesto.frustumCulled = false; puesto.castShadow = puesto.receiveShadow = true; E.add(puesto);
  // la caja de verdad, con la pose puesta y sin lo que esté bajo tierra
  const P = g.attributes.position, lo = new THREE.Vector3(9e9, 9e9, 9e9), hi = lo.clone().negate(), v = new THREE.Vector3(), q = new THREE.Quaternion(), nube = []; for (let i = 0; i < P.count; i++) { if (H.getW(i) > 0.5) continue; const o = (f * m.huesos + H.getX(i)) * 8; v.fromBufferAttribute(P, i).applyQuaternion(q.fromArray(m.D, o)); v.x += m.D[o + 4]; v.y += m.D[o + 5]; v.z += m.D[o + 6]; if (v.y < -1) continue; lo.min(v); hi.max(v); nube.push(v.clone()); }
  window.caja = [lo, hi]; window.nube = nube; return { mide: hi.clone().sub(lo).toArray().map((n) => +n.toFixed(2)), alto: +hi.y.toFixed(2), triangulos: m.niveles.map((n) => n.t), huesos: m.huesos };
};
/** Saca la foto. giro y alza en radianes (0 mira el frente); `dist` en metros: un recorte de lo que se ve jugando en una pantalla de 768 de alto; si no está, encuadra solo. `medio`: qué parte se encuadra, [desde, hasta] en metros de alto, y lo demás queda afuera del cuadro. `piso`: color del suelo, o nada para el fondo transparente. */
window.saca = (w, h, { giro = 0.7, alza = 0.32, dist = 0, piso = null, zoom = 1, medio = null } = {}) => {
  R.setPixelRatio(1); R.setSize(w, h); const [lo, hi] = caja, ve = medio ? nube.filter((p) => p.y > medio[0] && p.y < medio[1]) : nube, c = lo.clone().add(hi).multiplyScalar(0.5), d = new THREE.Vector3(Math.sin(giro) * Math.cos(alza), Math.sin(alza), -Math.cos(giro) * Math.cos(alza)); C.aspect = w / h; C.fov = dist ? (Math.atan((Math.tan(Math.PI / 12) * h) / 768) * 360) / Math.PI : 20; C.updateProjectionMatrix();
  if (dist) { C.position.copy(c).addScaledVector(d, dist); C.lookAt(c); }
  else for (let k = 200, n = 0; n < 12; n++) { C.position.copy(c).addScaledVector(d, k); C.lookAt(c); C.updateMatrixWorld(); let a = 9, b = -9, y0 = 9, y1 = -9; for (const p of ve) { const v = p.clone().project(C); a = Math.min(a, v.x); b = Math.max(b, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } const alto = Math.tan((C.fov * Math.PI) / 360) * k; c.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(C.quaternion), ((a + b) / 2) * alto * C.aspect).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(C.quaternion), ((y0 + y1) / 2) * alto); k *= Math.max(b - a, y1 - y0) / (1.9 * zoom); }
  const r = hi.distanceTo(lo); S.position.copy(c).add(new THREE.Vector3(Math.sin(giro + 0.9) * r, r * 1.5, -Math.cos(giro + 0.9) * r)); S.target.position.copy(c); Object.assign(S.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 5 }); S.shadow.camera.updateProjectionMatrix(); S.shadow.normalBias = 0.03;
  E.background = null; let suelo = null; if (piso !== null) { suelo = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: piso, roughness: 1 })); suelo.receiveShadow = true; E.add(suelo); } R.setClearColor(0, 0); R.render(E, C); if (suelo) E.remove(suelo); return R.domElement.toDataURL('image/png');
};
window.listo = true;
