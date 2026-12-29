// La página que dibuja la hoja de un arma especial y su dron (ver especial.cjs). FORMA y T los pone el empaquetado.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Modelos, separar } from '../../src/battle/modelos.js';
import { FACCIONES } from '../../src/facciones/index.js';
import FORMA from 'forma';
const T = window.T, W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.append(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
const PLANT = { fusil: { r: [0.0251, 0.06, 0.1223], l: [-0.1, 0.0734, -0.2098], hip: [0.118, -0.185, -0.3], rot: [-0.05, 0.081, -0.135] }, lanzador: { r: [0.024, 0.028, 0.064], l: [-0.056, 0.015, -0.153], hip: [0.15, -0.2, -0.3], rot: [-0.05, 0.081, -0.1] }, espada: { r: [0.026, 0.02, 0.1], l: [-0.026, -0.09, 0.1], hip: [0.14, -0.2, -0.42], rot: [0.5, 0.2, 0.55] } };
window.hoja = async (nombre, nivel) => {
  const M = new Modelos('m/'); await M.cargar([nombre]); const X = M.m[nombre], F = FACCIONES[T], mat = M.material(X.tex, { de: T, glow: M.brillo[T], luz: F.luzArmas, variante: '-' + T });
  const N = X.geos.map((g) => separar({ huesos: X.huesos, geos: [g] })), inf = {}; for (const k in N[0]) inf[k] = N.map((q) => q[k].index.count / 3);
  const armar = (de, l = nivel, sueltas = []) => {          // el cuerpo con sus partes puestas donde dice la forma
    const G = new THREE.Group(), D = FORMA[de], P = N[l]; const pon = (k, e = [0, 0, 0], esp = false) => { const q = new THREE.Mesh(P[de + '.' + k], mat); if (!P[de + '.' + k]) throw new Error('falta la pieza ' + de + '.' + k); q.position.set(e[0], e[1], e[2]); if (e.length > 3) q.rotation.set(e[3], e[4], e[5]); if (esp) q.scale.x = -1; G.add(q); };
    pon('cuerpo'); for (const k in D.movil ?? {}) for (const e of D.movil[k].en) { pon(k, e); if (D.movil[k].espejo) pon(k, [-e[0], e[1], e[2], e[3] ?? 0, -(e[4] ?? 0), -(e[5] ?? 0)], true); }
    return G;
  };
  const bola = (p, c, R = 0.012) => { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthTest: false })); m.position.fromArray(p); m.renderOrder = 9; return m; };
  const A = FORMA.arma, PL = PLANT[A.plantilla], cols = 4, filas = 3, w = W / cols, h = H / filas; let i = 0;
  const cuadro = (hacer) => {
    const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.75; const sol = new THREE.DirectionalLight(0xffffff, 3); sol.position.set(-2, 4, -3); s.add(sol);
    const cam = new THREE.PerspectiveCamera(30, w / h, 0.01, 90); hacer(s, cam); const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h; i++; cam.updateProjectionMatrix();
    r.setScissorTest(true); r.setClearColor(0x8a9296); r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(s, cam);
  };
  const girar = (g, az, el) => (s, cam) => { s.add(g); const B = new THREE.Box3().setFromObject(g), c = B.getCenter(new THREE.Vector3()), R = B.getSize(new THREE.Vector3()).length() * 1.75; cam.position.set(c.x + Math.sin(az) * Math.cos(el) * R, c.y + Math.sin(el) * R, c.z - Math.cos(az) * Math.cos(el) * R); cam.lookAt(c); };
  const P2 = Math.PI / 2, conPuntos = () => { const g = armar('arma'); g.add(bola(A.boca, 0xff2020), bola(A.nodos?.gripR?.pos ?? PL.r, 0x2060ff), bola(A.nodos?.gripL?.pos ?? PL.l, 0x20ff60)); return g; };
  cuadro(girar(conPuntos(), P2, 0)); cuadro(girar(armar('arma'), -P2, 0.12)); cuadro(girar(armar('arma'), 0.75, 0.35)); cuadro(girar(armar('arma'), 2.5, 0.45));
  cuadro((s, cam) => { const g = armar('arma'); g.position.fromArray(A.hip ?? PL.hip); g.rotation.fromArray(A.hipRot ?? PL.rot); s.add(g); cam.fov = 60; });                                  // como se ve en la mano (sin los brazos)
  cuadro((s, cam) => { const g = armar('arma'), o = A.ojo ?? [0, 0.15]; g.position.set(-o[0], -o[1], -0.2); s.add(g); cam.fov = 48; });                                                    // apuntando
  cuadro((s, cam) => { const g = armar('arma'), m = N[nivel]['arma.mochila'], hombre = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 1.3, 6, 14), new THREE.MeshStandardMaterial({ color: 0x5d6664, roughness: 1 })); hombre.position.y = 0.87; s.add(hombre); g.position.set(0.24, 1.12, -0.32); s.add(g); if (m) { const q = new THREE.Mesh(m, mat); q.position.set(0, 1.25, 0.19); s.add(q); } cam.position.set(3.4, 1.7, 2.2); cam.lookAt(0, 0.95, -0.1); });
  { const g = new THREE.Group(); let x = 0; for (const k in N[nivel]) { if (k.endsWith('.cuerpo')) continue; const q = new THREE.Mesh(N[nivel][k], mat), B = new THREE.Box3().setFromObject(q), z = B.getSize(new THREE.Vector3()), c = B.getCenter(new THREE.Vector3()); q.position.set(x + z.x / 2 - c.x, -c.y, -c.z); x += z.x + 0.05; g.add(q); } if (g.children.length) cuadro(girar(g, 0.5, 0.45)); else i++; }
  cuadro(girar(armar('dron'), 0.7, 0.4)); cuadro(girar(armar('dron'), 0, 0.05)); cuadro(girar(armar('dron'), 2.4, -0.45));
  cuadro((s, cam) => { r.setClearColor(0xa9bccb); for (const [x, y, l, a] of [[-1.6, 0.5, 1, 0.8], [1.4, 1.2, 2, 2.2], [0.2, -1, 2, 0]]) { const g = armar('dron', l); g.position.set(x, y, -11); g.rotation.y = a; s.add(g); } cam.fov = 24; });                                   // tres a la distancia de verlos en el campo
  const caja = (de) => new THREE.Box3().setFromObject(armar(de)); const f = (v) => v.toArray().map((q) => +q.toFixed(3));
  return JSON.stringify({ triangulos: inf, total: X.geos.map((g) => g.index.count / 3), arma: [f(caja('arma').min), f(caja('arma').max)], dron: [f(caja('dron').min), f(caja('dron').max)] });
};
