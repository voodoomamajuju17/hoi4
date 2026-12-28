/** Edificios de cartón para los bancos: bloques del tamaño justo, con lo que promete ARQUITECTURA.md (alto, boca). Son para las facciones que todavía no tienen los suyos. */
import * as THREE from 'three';
import { TIPOS, UNIDADES, LADO } from '../../src/nucleo/datos.js';

const { sin, cos } = Math;
export class Bloques {
  constructor(m, P, mapa) { this.P = P; this.mapa = mapa; this.m = m; this.grupo = new THREE.Group(); m.escena.add(this.grupo); this.h = { centro: 13, vivienda: 6, huerta: 0.6, deposito: 6, cuartel: 6, fabrica: 8, arsenal: 7, pista: 3, nido: 3.5, canon: 4.5, pueblo: 7 }; this.v = new Map(); }
  evento() {}
  alto(i) { return this.h[TIPOS[this.P.tipo[i]]] * Math.max(0.12, this.P.obra[i]); }
  boca(i, v) { const P = this.P, a = P.torre[i], l = 2; return v.set(P.x[i] + sin(a) * l, this.mapa.alto(P.x[i], P.z[i]) + this.alto(i) * 0.9, P.z[i] + cos(a) * l); }
  actualiza() { const P = this.P; for (let i = 0; i < P.tope; i++) if (P.tipo[i] >= UNIDADES) { let o = this.v.get(i); if (!o) { const l = LADO[TIPOS[P.tipo[i]]] * 3 - 1.4; o = new THREE.Mesh(new THREE.BoxGeometry(l, 1, l).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: P.bando[i] === 0 ? 0x7b8468 : P.bando[i] === 1 ? 0x9a5a4c : 0x9b8c70, roughness: 0.9 })); o.castShadow = o.receiveShadow = true; this.grupo.add(o); this.v.set(i, o); } o.visible = !!P.vivo[i]; o.position.set(P.x[i], this.mapa.alto(P.x[i], P.z[i]) - 0.2, P.z[i]); o.scale.y = this.alto(i); } }
  suelta() { this.grupo.removeFromParent(); }
}
