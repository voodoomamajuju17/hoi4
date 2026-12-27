/** Unidades, mapa y motor de mentira para probar efectos y sonido sin las otras piezas. Misma forma que promete ARQUITECTURA.md. */
import * as THREE from 'three';

const TIPOS = ['fus', 'at', 'exp', 'tan'], CD = [1, 3, 0.25, 2], RAN = [26, 36, 30, 36], VEL = [4.2, 3.8, 11, 6], HP = [90, 90, 300, 450], ARMA = ['bala', 'cohete', 'bala', 'perforante'];
let s = 12345; export const az = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 1) / 2147483648; };

export class Falsa {
  constructor() {
    const n = this.MAX = 1024; this.bandos = [{ fac: 'EFE' }, { fac: 'ASC' }]; this.eventos = []; this.t = 0; this.tope = 0;
    for (const q of ['vivo', 'bando', 'tipo', 'estado', 'galon', 'ord']) this[q] = new Uint8Array(n);
    for (const q of ['x', 'z', 'px', 'pz', 'giro', 'pgiro', 'torre', 'ptorre', 'vel', 'hp', 'hpMax', 'cd']) this[q] = new Float32Array(n);
    this.blanco = new Int32Array(n).fill(-1); this.va = new Float32Array(n * 2);
  }
  crea(bando, tipo, x, z, giro) { const i = this.tope++, k = TIPOS.indexOf(tipo); this.vivo[i] = 1; this.bando[i] = bando; this.tipo[i] = k; this.x[i] = this.px[i] = x; this.z[i] = this.pz[i] = z; this.giro[i] = this.torre[i] = giro; this.hp[i] = this.hpMax[i] = HP[k]; this.cd[i] = az() * CD[k]; this.va[i * 2] = x; this.va[i * 2 + 1] = z; return i; }
  mata(i, por = -1) { if (!this.vivo[i]) return; this.vivo[i] = 0; this.eventos.push({ q: 'muere', id: i, tipo: this.tipo[i], bando: this.bando[i], x: this.x[i], z: this.z[i], giro: this.giro[i], por }); }
  tira(i, j) { const k = this.tipo[i]; this.torre[i] = Math.atan2(this.x[j] - this.x[i], this.z[j] - this.z[i]); this.eventos.push({ q: 'tiro', de: i, a: j, x0: this.x[i], z0: this.z[i], x1: this.x[j], z1: this.z[j], arma: ARMA[k] }); }
  paso(dt = 0.05, dano = 1) {
    this.t += dt;
    for (let i = 0; i < this.tope; i++) if (this.vivo[i]) {
      const k = this.tipo[i]; this.px[i] = this.x[i]; this.pz[i] = this.z[i]; const dx = this.va[i * 2] - this.x[i], dz = this.va[i * 2 + 1] - this.z[i], d = Math.hypot(dx, dz);
      if (d > 0.5) { this.vel[i] = VEL[k]; this.giro[i] = Math.atan2(dx, dz); this.x[i] += dx / d * VEL[k] * dt; this.z[i] += dz / d * VEL[k] * dt; } else this.vel[i] = 0;
      if ((this.cd[i] -= dt) > 0) continue;
      let j = this.blanco[i]; if (j < 0 || !this.vivo[j] || Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]) > RAN[k]) { j = -1; let m = 1e9; for (let u = 0; u < this.tope; u++) if (this.vivo[u] && this.bando[u] !== this.bando[i]) { const q = Math.hypot(this.x[u] - this.x[i], this.z[u] - this.z[i]) + az() * 14; if (q < m && q < RAN[k]) { m = q; j = u; } } this.blanco[i] = j; }
      if (j < 0) { this.cd[i] = 0.2; continue; }
      this.cd[i] = CD[k]; this.tira(i, j); this.hp[j] -= dano * [11, 90, 12, 75][k] * (this.tipo[j] >= 2 && k !== 1 && k !== 3 ? 0.2 : 1); if (this.hp[j] <= 0) this.mata(j, i);
    }
  }
}

/** Un pasto cualquiera para el motor de verdad, mientras no haya terreno. */
export function pasto(m, mapa) {
  const g = new THREE.PlaneGeometry(630, 630, 252, 252).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, mapa.alto(x, z)); const n = Math.sin(x * 0.13 + Math.sin(z * 0.09) * 2) * Math.sin(z * 0.11 + 1) * 0.5 + 0.5, q = az() * 0.12; c[i * 3] = 0.13 + n * 0.06 + q * 0.3; c[i * 3 + 1] = 0.15 + n * 0.02 + q * 0.3; c[i * 3 + 2] = 0.05 + n * 0.015 + q * 0.12; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const piso = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); piso.receiveShadow = true; m.escena.add(piso);
}

export class Cajas {
  constructor(m, P, mapa) {
    this.P = P; this.mapa = mapa; const M = [[0.8, 2, 0.6], [0.9, 2, 0.8], [2.3, 1.7, 4.6], [3.5, 2, 6.4]]; this.o = new THREE.Object3D();
    this.m = M.map(([a, h, l]) => { const u = new THREE.InstancedMesh(new THREE.BoxGeometry(a, h, l).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 400); u.castShadow = true; u.frustumCulled = false; m.escena.add(u); return u; });
    this.t = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 3.6).translate(0, 1.9, 2.6), new THREE.MeshStandardMaterial({ color: 0x222222 }), 400); this.t.frustumCulled = false; m.escena.add(this.t); this.c = new THREE.Color();
  }
  altura() { return 2; }
  boca(i, v) { const P = this.P, k = P.tipo[i], l = [0.8, 0.8, 2.2, 4.4][k], a = P.torre[i]; v.set(P.x[i] + Math.sin(a) * l, this.mapa.alto(P.x[i], P.z[i]) + [1.4, 1.6, 1.8, 1.9][k], P.z[i] + Math.cos(a) * l); return v; }
  actualiza() {
    const P = this.P, n = [0, 0, 0, 0], o = this.o; let nt = 0;
    for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { const k = P.tipo[i]; o.position.set(P.x[i], this.mapa.alto(P.x[i], P.z[i]), P.z[i]); o.rotation.set(0, P.giro[i], 0); o.updateMatrix(); this.m[k].setMatrixAt(n[k], o.matrix); this.m[k].setColorAt(n[k]++, this.c.set(P.bando[i] ? 0xd8d4cc : 0x3d4a2a)); if (k === 3) { o.rotation.y = P.torre[i]; o.updateMatrix(); this.t.setMatrixAt(nt++, o.matrix); } }
    this.m.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); this.t.count = nt; this.t.instanceMatrix.needsUpdate = true;
  }
}
