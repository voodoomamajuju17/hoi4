/** Página de tira.cjs: un edificio terminado y solo, con el sombreador del juego. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TIPOS, LADO } from '../../src/nucleo/datos.js';
import { Edificios } from '../../src/vista/edificios.js';
import { ModelosEdi } from '../../src/vista/modelosedi.js';

const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), E = new THREE.Scene(), C = new THREE.PerspectiveCamera(16, 1, 1, 600), S = new THREE.DirectionalLight(0xfff0d8, 3.4), F = new THREE.DirectionalLight(0xbcd2ff, 0.6), L = document.createElement('canvas');
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.8; E.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; E.environmentIntensity = 0.45; S.castShadow = true; S.shadow.mapSize.set(2048, 2048); E.add(S, S.target, F, F.target); R.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02)]; document.body.append(R.domElement);   // el cimiento, que en el juego va bajo tierra, no se ve

/** La cámara y la luz, iguales para las diez. giro y alza en radianes (0 mira el frente); torre: hacia dónde apuntan los que tiran. */
const VISTA = { giro: 0.62, alza: 0.5, torre: -0.95 };
const motor = { escena: E, camara: C, nivel: 'alta', opciones: { aniso: 8 } }, llano = { alto: () => 0, medio: 315, n: 210, paso: [] }; let M = null, puesto = null;

window.trae = async (fac, propias = false) => { M = await ModelosEdi.traer([fac], null, { propias }); return Object.keys(M.prestados); };
/** Pone uno, terminado y trabajando, que es como tiene las luces prendidas. El que no es un edificio, o es otro dibujo de uno (`propio.modelos`), va en el lugar del Arsenal. `con`: las piezas sueltas que en el juego le pone la vista de su facción, [nombre, x, z, { giro, esc, … }]. */
window.pone = (fac, tipo, v = {}) => {
  const V = { ...VISTA, ...v }, n = LADO[tipo] ? TIPOS.indexOf(tipo) : -1, t = n < 0 ? TIPOS.indexOf('arsenal') : n, P = { bandos: [{ fac }, { fac }], tope: 1, vivo: [1], tipo: [t], bando: [0], obra: [1], x: [0], z: [0], hp: [1], hpMax: [1], torre: [V.torre], ptorre: [V.torre], gen: [1], cola: [[1]], edis: [[0], [], []], vallas: [[], [], []] }; puesto?.suelta(); C.position.set(0, 60, -200); C.lookAt(0, 0, 0); puesto = new Edificios(motor, M, P, llano); if (n < 0) puesto.otro[0].arsenal = `${fac}_${tipo}`; if (V.con) puesto.suma = () => { for (const [q, x, z, d] of V.con) puesto.pieza(`${fac}_${q}`, 0, x, 0, z, d); }; for (let i = 0; i < 40; i++) puesto.actualiza(1, 0.1, C); return M.m[`${fac}_${tipo}`].alto;
};
/** Saca la foto de w × h, encuadrada por lo que se ve: un mástil o una antena no achican al edificio, lo que asoma del cuadro se corta. `lleno`: cuánto del cuadro ocupa. `acerca` y `baja`: ya encuadrado, cuántas veces más cerca y qué parte del alto más abajo, para mostrar lo que lo distingue. */
window.saca = (w, h, { giro = VISTA.giro, alza = VISTA.alza, lleno = 0.97, poco = 0.035, acerca = 1, baja = 0 } = {}) => {
  const d = new THREE.Vector3(Math.sin(giro) * Math.cos(alza), Math.sin(alza), Math.cos(giro) * Math.cos(alza)), c = new THREE.Vector3(0, 3, 0), v = new THREE.Vector3(), m = 14; let k = 150;
  S.position.copy(c).add(new THREE.Vector3(Math.sin(giro + 1.05) * 40, 62, Math.cos(giro + 1.05) * 40)); S.target.position.copy(c); F.position.copy(c).add(new THREE.Vector3(Math.sin(giro - 0.8) * 60, 22, Math.cos(giro - 0.8) * 60)); F.target.position.copy(c); Object.assign(S.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 160 }); S.shadow.camera.updateProjectionMatrix(); S.shadow.normalBias = 0.05; S.shadow.radius = 3; R.setClearColor(0, 0); R.setPixelRatio(1);
  const cuadro = (W, H) => { R.setSize(W, H); C.aspect = W / H; C.updateProjectionMatrix(); C.position.copy(c).addScaledVector(d, k); C.lookAt(c); C.updateMatrixWorld(); puesto.actualiza(1, 0, C); R.render(E, C); };
  for (let n = 0; n < 5; n++) {
    const W = Math.round(w / 2), H = Math.round(h / 2); cuadro(W, H); L.width = W; L.height = H; const g = L.getContext('2d', { willReadFrequently: true }); g.drawImage(R.domElement, 0, 0); const A = g.getImageData(0, 0, W, H).data, col = new Float32Array(W), fil = new Float32Array(H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[(y * W + x) * 4 + 3] > 40) { col[x]++; fil[y]++; }
    const lado = (a, tope) => { const p = Math.max(...a) * tope; let i = 0, j = a.length - 1; while (i < j && a[i] <= p) i++; while (j > i && a[j] <= p) j--; return [i, j + 1]; }, [x0, x1] = lado(col, poco), [y0, y1] = lado(fil, poco), alto = Math.tan((C.fov * Math.PI) / 360) * k;
    c.addScaledVector(v.set(1, 0, 0).applyQuaternion(C.quaternion), ((x0 + x1) / W - 1) * alto * C.aspect).addScaledVector(v.set(0, 1, 0).applyQuaternion(C.quaternion), (1 - (y0 + y1) / H) * alto); k *= Math.max((x1 - x0) / W, (y1 - y0) / H) / lleno;
  }
  c.addScaledVector(v.set(0, 1, 0).applyQuaternion(C.quaternion), -baja * 2 * Math.tan((C.fov * Math.PI) / 360) * k); k /= acerca; cuadro(w, h); return R.domElement.toDataURL('image/png');
};
window.listo = true;
