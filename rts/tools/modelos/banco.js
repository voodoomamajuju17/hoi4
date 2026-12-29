/**
 * Banco de pruebas de las unidades, fuera del juego: un núcleo de mentira mueve tropa en línea recta y la hace tirar.
 *   node tools/modelos/capturas.cjs            (arma la página, la abre y saca fotos)
 * Escenas: ?escena=batalla (400 unidades) · ?escena=real (400, con el núcleo de verdad; &campo=1 con el terreno) · ?escena=muestra&facs=EFE,ASC
 */
import * as THREE from 'three';
import { LISTA } from '../../src/facciones/index.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Modelos, TIPOS, ARENERO } from '../../src/vista/modelos.js';
import { Unidades } from '../../src/vista/unidades.js';

const q = new URLSearchParams(location.search), DT = 1 / 20, MAX = 1024;
const V = { fus: 4.2, at: 3.8, exp: 11, tan: 6, art: 4.5, nav: 16 }, CD = { fus: 1, at: 3, exp: 0.25, tan: 2, art: 5, nav: 1.6 }, HP = { fus: 90, at: 90, exp: 300, tan: 450, art: 180, nav: 550 };

/** Núcleo de mentira: los mismos arreglos que nucleo/partida.js. */
class Mentira {
  constructor(facs) {
    const F = () => new Float32Array(MAX); this.bandos = facs.map((fac) => ({ fac })); this.tope = 0; this.t = 0; this.n = 0; this.eventos = []; this.fin = null;
    for (const k of ['x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd', 'vmax']) this[k] = F();
    this.vivo = new Uint8Array(MAX); this.bando = new Uint8Array(MAX); this.tipo = new Uint8Array(MAX); this.estado = new Uint8Array(MAX); this.blanco = new Int32Array(MAX).fill(-1); this.meta = new Array(MAX).fill(null);
  }
  crea(b, t, x, z, giro = 0) { const i = this.tope++; this.vivo[i] = 1; this.bando[i] = b; this.tipo[i] = TIPOS.indexOf(t); this.x[i] = this.px[i] = x; this.z[i] = this.pz[i] = z; this.giro[i] = this.pgiro[i] = this.torre[i] = this.ptorre[i] = giro; this.hp[i] = this.hpMax[i] = HP[t]; this.cd[i] = Math.abs(Math.sin(i * 9.7)) * CD[t]; return i; }
  paso() {
    this.t += DT; this.n++;
    for (let i = 0; i < this.tope; i++) {
      if (!this.vivo[i]) continue; const t = TIPOS[this.tipo[i]], m = this.meta[i]; this.px[i] = this.x[i]; this.pz[i] = this.z[i]; this.pgiro[i] = this.giro[i]; this.ptorre[i] = this.torre[i];
      const vuelta = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), va = (a, b, w) => a + Math.max(-w, Math.min(w, vuelta(b - a)));
      let v = 0; if (m) { const dx = m.x - this.x[i], dz = m.z - this.z[i], d = Math.hypot(dx, dz); if (d < 1.5) this.meta[i] = null; else { this.giro[i] = va(this.giro[i], Math.atan2(dx, dz), 0.12); v = Math.min(V[t], this.vel[i] + 0.5); if (d < 6) v = Math.min(v, d); } }
      this.vel[i] = v; this.x[i] += Math.sin(this.giro[i]) * v * DT; this.z[i] += Math.cos(this.giro[i]) * v * DT;
      const a = this.blanco[i]; let ang = this.giro[i]; const hay = a >= 0 && this.vivo[a]; if (hay) ang = Math.atan2(this.x[a] - this.x[i], this.z[a] - this.z[i]); this.torre[i] = va(this.torre[i], ang, 0.16);
      this.estado[i] = hay && !m ? 2 : v > 0 ? 1 : 0; this.cd[i] = Math.max(0, this.cd[i] - DT);
      if (hay && this.cd[i] === 0 && Math.abs(vuelta(ang - this.torre[i])) < 0.1) { this.cd[i] = CD[t]; this.eventos.push({ q: 'tiro', de: i, a, x0: this.x[i], z0: this.z[i], x1: this.x[a], z1: this.z[a] }); if (this.dano) { this.hp[a] -= this.dano; if (this.hp[a] <= 0) this.mata(a, i); } }
    }
  }
  mata(i, por = -1) { this.vivo[i] = 0; this.eventos.push({ q: 'muere', id: i, tipo: this.tipo[i], bando: this.bando[i], x: this.x[i], z: this.z[i], giro: this.giro[i], por }); }
}

const B = (window.banco = { listo: false, THREE });
B.arma = async (o = {}) => {
  const escena = o.escena ?? q.get('escena') ?? 'batalla', facs = (o.facs ?? q.get('facs') ?? LISTA.slice(0, 2).join()).split(','), tipos = escena === 'batalla' ? ARENERO : (o.tipos ?? TIPOS);
  let mapa; try { mapa = (await import('../../src/nucleo/mapa.js')).estepa(1); } catch (e) { console.warn('sin mapa', e.message); }
  const campo = (o.campo ?? q.has('campo')) && mapa ? await import('../../src/vista/terreno.js').catch((e) => console.warn('sin terreno', e.message)) : null;
  if (!mapa || o.llano) mapa = { ...mapa, medio: 315, alto: () => 0 };
  const motor = (B.motor ??= new Motor(document.getElementById('c'), { calidad: o.calidad ?? q.get('calidad') ?? 'media', escalaAuto: false }));
  for (const c of [...motor.escena.children]) if (c.userData.banco) motor.escena.remove(c);
  B.U?.suelta(); const g = new THREE.PlaneGeometry(420, 420, 140, 140).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { p.setY(i, mapa.alto(p.getX(i), p.getZ(i))); const k = 0.85 + 0.15 * Math.sin(p.getX(i) * 0.31 + Math.sin(p.getZ(i) * 0.17) * 2); col.set([0.135 * k, 0.135 * k, 0.05 * k], i * 3); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const piso = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); piso.receiveShadow = true; piso.userData.banco = 1; if (campo) B.campo ??= new campo.Terreno(motor, mapa); else motor.escena.add(piso);
  const modelos = await Modelos.traer(facs, null, { tipos, normales: o.normales ?? true }), dos = facs.length > 1 ? facs.slice(0, 2) : [facs[0], facs[0]], P = (B.P = escena === 'real' ? new (await import('../../src/nucleo/partida.js')).Partida({ mapa, semilla: 7, bandos: dos.map((fac) => ({ fac })) }) : new Mentira(dos)); B.modelos = modelos; B.mapa = mapa;
  if (escena === 'batalla') {
    // 200 por bando: 150 de a pie y 50 vehículos, en dos frentes que se acercan y se tiran
    for (const b of [0, 1]) { const s = b ? -1 : 1, g0 = b ? Math.PI : 0, ids = []; let k = 0; const pon = (t, x, z) => { const i = P.crea(b, t, x, -s * z, g0); ids.push(i); P.meta[i] = { x, z: -s * (z - 26) }; k++; };
      for (let f = 0; f < 5; f++) for (let c = 0; c < 30; c++) pon(c % 4 === 3 ? 'at' : 'fus', (c - 14.5) * 3.1 + (f % 2) * 1.4, 40 + f * 3.2);
      for (let c = 0; c < 14; c++) pon('tan', (c - 6.5) * 7, 61); for (let c = 0; c < 14; c++) pon('tan', (c - 6.5) * 7 + 3, 72); for (let c = 0; c < 22; c++) pon('exp', (c - 10.5) * 5, 83); }
    for (let i = 0; i < P.tope; i++) P.blanco[i] = (i + 200) % 400;
  } else if (escena === 'real') {
    // el núcleo de verdad: 200 por bando que avanzan uno contra otro por el medio del mapa
    for (const b of [0, 1]) { const s = b ? 1 : -1, ids = []; for (const [t, n, f, a] of [['fus', 110, 0, 22], ['at', 40, 18, 20], ['tan', 28, 30, 14], ['exp', 22, 46, 11]]) for (let k = 0; k < n; k++) ids.push(P.crea(b, t, ((k % a) - (a - 1) / 2) * (t === 'tan' ? 7 : t === 'exp' ? 6 : 3), s * (46 + f + Math.floor(k / a) * (t === 'tan' ? 9 : 3.4)), b ? Math.PI : 0)); P.orden(b, { q: 'avanzar', ids: ids.filter((i) => i >= 0), x: 0, z: -s * 30 }); }
  } else if (escena === 'muestra') {
    // una fila por tipo y una columna por facción; la segunda facción a la derecha
    tipos.forEach((t, f) => [0, 1].forEach((b) => { for (let k = 0; k < (f < 2 ? 5 : 2); k++) P.crea(b, t, (b ? 1 : -1) * (f < 2 ? 4 + k * 3.2 : 6 + k * 11), -10 + (f < 2 ? f * 5 : 4 + (f - 1) * 10), o.giro ?? 0.6 + k * (f < 2 ? 0 : 1.9)); }));
  }
  B.U = new Unidades(motor, modelos, P, mapa); B.cam = new Camara(motor, mapa, { dist: o.dist ?? 95 }); 
  B.reloj = 0; B.listo = true; B.avanza(0.05); return { cuantas: P.tope };
};
/** Corre `s` segundos en cuadros de 1/60 y dibuja el último. */
B.avanza = (s, cada = null) => {
  const n = Math.max(1, Math.round(s * 60)); let sim = 0;
  for (let i = 0; i < n; i++) { B.reloj += 1 / 60; while (B.reloj >= DT) { B.reloj -= DT; const t = performance.now(); B.P.paso(); sim += performance.now() - t; } for (const e of B.P.eventos) B.U.evento(e); B.P.eventos.length = 0; cada?.(i); const t = performance.now(); B.U.actualiza(B.reloj / DT, 1 / 60, B.cam); (B.tiempos ??= []).push(performance.now() - t); }
  B.cam.actualiza(1 / 60); B.campo?.actualiza((B.tt = (B.tt ?? 0) + s)); B.U.actualiza(B.reloj / DT, 1e-4, B.cam); B.motor.cuadro(); return B.dato();
};
B.dato = () => { const m = B.motor.medida, T = (B.tiempos ?? []).splice(0).sort((a, b) => a - b); return { ms: T.length ? +T[T.length >> 1].toFixed(2) : 0, dibujos: m.dibujos, triangulos: m.triangulos, unidades: { ...B.U.medida } }; };
B.mira = (x, z, dist, giro = Math.PI) => { const c = B.cam; c.va(x, z, { ya: true, dist }); c.dist = dist; c._meta.dist = dist; c.giro = c._meta.giro = giro; c.y = c._relieve(x, z); c._pone(); };
if (!q.has('mudo')) B.arma().then(() => { let a = performance.now(); const L = (t) => { const dt = Math.min(0.1, (t - a) / 1000); a = t; B.reloj += dt; while (B.reloj >= DT) { B.reloj -= DT; B.P.paso(); } for (const e of B.P.eventos) B.U.evento(e); B.P.eventos.length = 0; B.cam.actualiza(dt); B.U.actualiza(B.reloj / DT, dt, B.cam); B.motor.cuadro(); document.getElementById('dato').textContent = JSON.stringify(B.dato()); requestAnimationFrame(L); }; requestAnimationFrame(L); });
