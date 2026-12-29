import * as THREE from 'three';
import { FACCIONES, bandos, other } from '../facciones/index.js';
import { DONES, TIERRAS, tierrasDe } from '../facciones/caudillos.js';
import { refuerza } from '../facciones/derivar.js';
import { mapaDe } from '../mundo/reglas.js';
import { GENERALES } from '../facciones/generales.js';

/**
 * CAUDILLOS — cada pueblo libre pelea con el suyo en el campo. Es un soldado con nombre, estandarte y mucho aguante, que se queda cuidando los puntos propios.
 * Mientras vive, los que tiene cerca pelean mejor (su don). Si cae no vuelve: los suyos pierden refuerzos y por un rato apuntan peor.
 * Los generales de las diez facciones usan lo mismo, con su uniforme de oficial en vez del estandarte, y además dan órdenes (ver generales.js).
 */
const CERCA = 24, DURA = 0.36, DUDA = 18;
const _v = new THREE.Vector3();

/** Estandarte a la espalda, con los colores del pueblo: se lo ve de lejos. */
function estandarte(war, t) {
  const g = new THREE.Group(), F = FACCIONES[t], palo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.7, 8).translate(0, 0.85, 0), war.vfactory.fierro), vara = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 6).rotateZ(Math.PI / 2).translate(0.24, 1.66, 0), war.vfactory.fierro);
  const geo = new THREE.PlaneGeometry(0.5, 0.92, 4, 8).translate(0.27, 1.18, 0), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide, map: war._banderaDe(t) }), tela = new THREE.Mesh(geo, mat);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 8).translate(0, 1.77, 0), new THREE.MeshStandardMaterial({ color: F.hex, roughness: 0.4, metalness: 0.7 }));
  g.add(palo, vara, tela, punta); g.userData = { tela, base: geo.attributes.position.array.slice() }; for (const m of g.children) m.castShadow = true; return g;
}

export const CAUDILLOS = {
  /** Paño vertical con el dibujo del escudo, pintado una vez por pueblo. */
  _banderaDe(t) {
    this._banderas ??= {}; if (this._banderas[t]) return this._banderas[t];
    const c = document.createElement('canvas'), F = FACCIONES[t]; c.width = 128; c.height = 236; const g = c.getContext('2d'), tela = '#' + (F.tinte.GEN.tela).toString(16).padStart(6, '0');
    g.fillStyle = tela; g.fillRect(0, 0, 128, 236); g.fillStyle = F.color; g.fillRect(0, 0, 128, 26); g.fillRect(0, 196, 128, 12);
    g.save(); g.translate(64 - 21 * 2.5, 112 - 21 * 2.5); g.scale(2.5, 2.5); g.strokeStyle = F.claro; g.lineWidth = 2.8; g.lineCap = g.lineJoin = 'round';
    for (const m of F.icono.matchAll(/<path d="([^"]+)"/g)) g.stroke(new Path2D(m[1])); for (const m of F.icono.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/g)) { g.beginPath(); g.arc(+m[1], +m[2], +m[3], 0, 7); g.stroke(); } g.restore();
    let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.globalAlpha = 0.1; for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.6 ? '#000' : '#fff'; g.fillRect(r() * 128, r() * 236, 1 + r() * 9, 1 + r() * 2); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < 128; x += 8) g.fillRect(x, 236 - r() * 14, 8, 20);
    const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; return (this._banderas[t] = T);
  },

  _cauInicio(K) {
    this._cauSuelta(); this.caudillos = {}; if (this.sab || !this.soldiers.length) return; this._genInicio();
    for (const t of bandos()) {
      const gen = this.ejer?.[t]?.gen ?? null; if (!gen && (!FACCIONES[t].libre || K?.sinCaudillo)) continue;
      const L = gen ? null : tierrasDe(t), k = gen?.id ?? K?.caudillo ?? L.find((q) => mapaDe(q) === this.world.map.id) ?? L[0], C = gen ? GENERALES[k] : TIERRAS[k];
      // va con el último escuadrón de su bando: el primero puede ser el del jugador
      const sq = this.squads.filter((q) => q.team === t && !q.mia && !q.unico && q.members.some((m) => m.isBot)).pop(); if (!sq) continue;
      const b = sq.members.find((m) => m.cls === C.cls) ?? sq.members[0]; if (b.cls !== C.cls) { b.cls = C.cls; b.view.setClass?.(C.cls); }
      const E = (this.caudillos[t] = { t, k, C, b, sq, gen, vivo: true, salio: false, nombre: b.name, vet: b.vet, G: gen ? null : estandarte(this, t), por: null, dura: DURA, cerca: CERCA }); if (gen) this._genFicha(E); b.caudillo = E; b.name = C.n; b.dura = E.dura; b.vet = 3; b.respawnT = 0; sq.cau = E; if (gen) { if (this.factory.modelo(t, 'general')) b.view.setClass('general'); } else { E.hueso = b.view.rig.b.chest ?? b.view.rig.b.spine; E.G.visible = false; this.group.add(E.G); }
    }
  },
  _cauSuelta() { for (const t in this.caudillos ?? {}) this._cauGuarda(this.caudillos[t]); this.caudillos = null; this._genSuelta(); },
  _cauGuarda(E) { const G = E.G; if (!G) return; G.removeFromParent(); G.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== this.vfactory.fierro) o.material.dispose(); } }); E.G = null; },

  _cauPaso(dt, animate) {
    const Q = this.caudillos; if (!Q) return;
    this._cauT = (this._cauT ?? 0) - dt; const toca = this._cauT < 0; if (toca) this._cauT = 0.4;
    for (const t in Q) {
      const E = Q[t], b = E.b;
      if (E.G) {
        const ve = E.vivo && b.alive && !b.vehicle && b.view.mesh.visible; E.G.visible = ve;
        if (ve && animate) {
          const h = b.pos.distanceToSquared(this.ctx.camera.position) < 14400 ? E.hueso : null, y = b.yaw, s = Math.sin(y), c = Math.cos(y); if (h) { h.updateWorldMatrix(true, false); _v.setFromMatrixPosition(h.matrixWorld); } else _v.copy(b.pos).setY(b.pos.y + 1.25);
          E.G.position.set(_v.x + s * 0.24, _v.y - 0.3, _v.z + c * 0.24); E.G.rotation.set(-0.08, y, -0.03, 'YXZ');
          const p = E.G.userData.tela.geometry.attributes.position, B = E.G.userData.base; for (let i = 0; i < p.count; i++) { const q = 1.64 - B[i * 3 + 1]; p.array[i * 3 + 2] = Math.sin(q * 5 - this.time * 5 + B[i * 3] * 3) * 0.07 * q; } p.needsUpdate = true;
        }
      }
      if (!E.salio && b.alive && this.time > 2.5) { E.salio = true; this._cauAvisa(E, 'sale'); }
      if (!toca) continue;
      const da = E.vivo && b.alive ? E.C.da : null;
      for (const s of this.soldiers) if (s.team === t) { s.aura = da && s !== b && s.alive && Math.hypot(s.pos.x - b.pos.x, s.pos.z - b.pos.z) < E.cerca ? da : null; if (s.aura === 'cura') { if (s.isBot) { if (s.regenT > 1.5) s.hp = Math.min(100, s.hp + 2.6); } else if (this.time - (s.golpeT ?? -9) > 1.5) { const h = this.player.health; if (!h.dead && h.value < h.max) h.value = Math.min(h.max, h.value + 2.6); } } }
    }
  },
  /** Cuánto peor apunta un bando desde que se quedó sin jefe. */
  cauError(t) { const E = this.caudillos?.[t]; return E && !E.vivo && this.time - E.cayo < DUDA ? 0.24 * (1 - (this.time - E.cayo) / DUDA) : 0; },
  _cauCae(b, por) {
    const E = b.caudillo; if (!E?.vivo) return; E.vivo = false; E.cayo = this.time; this._cmdCae(E.t); E.por = por ?? null; E.x = b.pos.x; E.z = b.pos.z; const t = E.t, n = Math.max(3, Math.round(this.tickets[t] * 0.1)); E.pierde = n; refuerza(this, t, -n); this._cauGuarda(E);
    b.caudillo = null; b.dura = undefined; b.vet = E.vet; E.sq.cau = null; for (const s of this.soldiers) if (s.team === t) s.aura = null;
    if (por && por.team !== t) { por.score += 300; if (por.isPlayer) this.note(E.gen ? 'General abatido' : 'Caudillo abatido', '+300', E.C.n); } this._cauAvisa(E, 'cae');
  },
  /** El soldado que era el caudillo vuelve como uno más. */
  _cauReemplazo(b) { for (const t in this.caudillos ?? {}) { const E = this.caudillos[t]; if (E.b === b && !E.vivo && b.name === E.C.n) { b.name = E.nombre; if (E.gen) b.view.setClass(b.cls); } } },
  _cauAvisa(E, que) { this.ctx.events.emit('war:caudillo', { que, E, don: DONES[E.C.da] }); },
  /** En qué punto está, para decirlo en pantalla. */
  cauDonde(E) { let m = null, d = 1e9; for (const f of this.flags) { const q = Math.hypot(f.x - E.b.pos.x, f.z - E.b.pos.z); if (q < d) { d = q; m = f; } } return m; },
  /** Trampa de la selva: lastima, frena y avisa. */
  trampa(s, dmg, t) {
    _v.copy(s.pos); this.polvo?.(_v.setY(s.pos.y + 0.15), s.vel, 0.6); this.audio.play?.('impact', s.pos.clone(), { surface: 'wood', energy: 0.9 }); s.frenaT = this.time + 1.1;
    if (s.isPlayer) this.ctx.events.emit('war:sistema', { team: t, titulo: 'Una trampa', texto: 'Los senderos cerca de sus puntos están sembrados' }); this.hurt(s, dmg, null, 'Trampa de la selva', false, s.pos);
  },
  /** Cuánto corre alguien por su caudillo o por una trampa. */
  paso(s) { return (s.frenaT > this.time ? 0.35 : 1) * this._pasoArma(s) * (s.aura === 'corre' ? 1.14 : 1) * this.genPaso(s) * this.pisa(s) * (this.cap ? this._capVel(s) : 1); },
};
