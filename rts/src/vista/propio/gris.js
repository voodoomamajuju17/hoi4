/**
 * Lo que todavía no tiene modelo, en gris: una caja del tamaño que tiene en el núcleo y otra arriba del color del bando. Con esto una facción se juega antes de dibujarle nada; el día que hay modelo, la caja no sale más.
 * Los edificios crecen con la obra; los que se pisan son una losa fina que sigue la pendiente, así no tapa ni los aros ni lo que se pinta en el suelo. Las unidades llevan una punta adelante, para que se vea a dónde miran.
 */
import * as THREE from 'three';
import { F, LADO, CELDA, TIPOS } from '../../nucleo/datos.js';
import { TALLE } from '../marcas.js';
import { FACCIONES } from '../../facciones/index.js';
import { seLoVe } from '../../nucleo/escondite.js';
import { GRIS } from './piezas.js';

const LOSA = 0.05, BAJO = 0.4, MAX = 512;              // metros: lo que se dibuja de alto de lo que se pisa, y lo que cuenta para tocarlo y para su barra · cajas en total, contando las tapas
const COLOR = new THREE.Color(GRIS), OBRA = new THREE.Color('#6d7174'), GOLPE = new THREE.Color('#ffffff');

export class Gris {
  constructor({ motor, P, mapa, unidades, edificios }) {
    Object.assign(this, { motor, P, mapa, unidades, edificios }); this.color = P.bandos.map((b) => new THREE.Color(FACCIONES[b.fac].color));
    const pone = (mat, max) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.setColorAt(0, COLOR); motor.escena.add(m); return m; };
    this.malla = pone(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 }), MAX); this.malla.castShadow = this.malla.receiveShadow = true; this.malla.name = 'gris';
    this.mano = pone(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }), 1); this.mano.name = 'gris-fantasma'; this.fan = null;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._eje = new THREE.Vector3(0, 1, 0); this._cae = new THREE.Vector3(); this._inclina = new THREE.Quaternion(); if (edificios) edificios.gris = this; unidades.gris = this;
  }
  /** ¿Se dibuja con otra cosa? `suyas`: por bando, los tipos de unidad que pinta la vista de su facción con sus propias piezas (`dibuja`). */
  _tiene(i) { const P = this.P, t = P.tipo[i], b = P.bando[i]; if (this.suyas?.[b]?.has(t) || this.unidades.barcos?.pinta(t)) return true; return F.edif[t] ? !!this.edificios?._modelo(t, b) : !!this.unidades._lote(i); }
  _alto(t) { return F.pisa[t] ? BAJO : TALLE[t].alto; }
  /** De los pies al techo de algo que no tiene modelo. */
  alto(i) { const P = this.P, t = P.tipo[i]; return this._alto(t) * (F.edif[t] && P.obra[i] < 1 ? Math.max(0.12, P.obra[i]) : 1); }
  /** De dónde sale el tiro. */
  boca(i, v) { const P = this.P, t = P.tipo[i], r = F.radio[t]; return v.set(P.x[i] + Math.sin(P.giro[i]) * r, this.mapa.alto(P.x[i], P.z[i]) + this._alto(t) * 0.75, P.z[i] + Math.cos(P.giro[i]) * r); }
  /** Para dónde cae el suelo abajo de algo de lado `l`: lo que se pisa va acostado encima. */
  _pendiente(x, z, l) { const m = this.mapa, h = l / 2; return this._inclina.setFromUnitVectors(this._eje, this._cae.set((m.alto(x - h, z) - m.alto(x + h, z)) / l, 1, (m.alto(x, z - h) - m.alto(x, z + h)) / l).normalize()); }
  _caja(x, y, z, giro, an, al, la, c, cae = null) { const m = this.malla; if (m.count >= MAX) return; this._q.setFromAxisAngle(this._eje, giro); if (cae) this._q.premultiply(cae); m.setMatrixAt(m.count, this._m.compose(this._v.set(x, y, z), this._q, this._s.set(an, al, la))); m.setColorAt(m.count++, c); }

  actualiza(alfa) {
    const P = this.P, m = this.malla; m.count = 0;
    for (let i = 0; i < P.tope; i++) {
      const t = P.tipo[i]; if (!P.vivo[i] || P.bando[i] > 1 || (!F.edif[t] && P.fuera[i]) || (P.escondidos && !seLoVe(P, this.edificios?.yo ?? 0, i)) || this._tiene(i)) continue; const c = this.color[P.bando[i]], pega = P.t - P.golpeT[i] < 0.12 ? GOLPE : null;
      if (F.edif[t]) { const l = LADO[TIPOS[t]] * CELDA - 1, x = P.x[i], z = P.z[i], y = this.mapa.alto(x, z) - 0.6, al = (F.pisa[t] ? LOSA : this.alto(i)) + 0.6, cae = F.pisa[t] ? this._pendiente(x, z, l) : null; this._caja(x, y, z, 0, l, al, l, pega ?? (P.obra[i] < 1 ? OBRA : COLOR), cae); if (P.obra[i] >= 1) this._caja(x, y + al, z, 0, l * 0.62, F.pisa[t] ? 0.02 : 0.7, l * 0.62, c, cae); continue; }
      const x = P.px[i] + (P.x[i] - P.px[i]) * alfa, z = P.pz[i] + (P.z[i] - P.pz[i]) * alfa, g = P.giro[i], r = F.radio[t], h = (F.eje[t] || r * 0.7), al = this._alto(t), y = this.mapa.alto(x, z) + 0.15, la = (r + h) * 1.05, an = Math.max(1.2, Math.min(r, h * 1.6) * 1.35);   // el cuerpo es un círculo a cada lado del medio: ver F.eje
      this._caja(x, y, z, g, an, al * 0.7, la, pega ?? COLOR); this._caja(x - Math.sin(g) * la * 0.12, y + al * 0.7, z - Math.cos(g) * la * 0.12, g, an * 0.72, al * 0.3, la * 0.5, c); this._caja(x + Math.sin(g) * la * 0.56, y + al * 0.22, z + Math.cos(g) * la * 0.56, g, an * 0.3, al * 0.26, la * 0.24, c);
    }
    m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  /** El edificio que se está por poner, si no tiene modelo: { tipo, x, z, no }, ya en su lugar. null lo saca. */
  fantasma(q) {
    const g = this.mano, t = q ? TIPOS.indexOf(q.tipo) : -1; if (t < 0 || this.edificios?._modelo(t, q.bando ?? 0)) { g.count = 0; g.visible = false; return; }
    const l = LADO[q.tipo] * CELDA - 1; g.count = 1; g.visible = true; g.setMatrixAt(0, this._m.compose(this._v.set(q.x, this.mapa.alto(q.x, q.z), q.z), this._q.identity(), this._s.set(l, this._alto(t), l))); g.material.color.set(q.no ? '#ff5136' : '#8cff4a'); g.setColorAt(0, GOLPE); g.instanceMatrix.needsUpdate = true; g.instanceColor.needsUpdate = true;
  }
  suelta() { for (const m of [this.malla, this.mano]) { this.motor.escena.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}
