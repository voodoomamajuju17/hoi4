import * as THREE from 'three';
import { FACCIONES } from '../../facciones/index.js';

/**
 * El final de cada capital, lo que se ve: el aparato de cada sitio (válvula, espejo, amarra, terminal, consejo) y lo que le va pasando al monumento.
 * Las reglas están en `capital.js`; acá solo se dibuja según `k` (0 intacto, 1 hecho).
 */
const PI = Math.PI;

function pieza(world) {
  const g = new THREE.Group(), prop = [], M = {};
  const m = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, typeof mat === 'string' ? world.mat(mat) : mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const met = (c, r = 0.45, e = 0) => { const k = c + '|' + r + '|' + e; return (M[k] ??= (() => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.7, emissive: c, emissiveIntensity: e }); prop.push(q); return q; })()); };
  const luz = (c) => { const q = new THREE.MeshBasicMaterial({ color: c }); prop.push(q); return q; };
  return { g, m, met, luz, prop, cil: (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), caja: (a, b, c) => new THREE.BoxGeometry(a, b, c) };
}
/** Volante de válvula con sus rayos, mirando a +z. */
function volante(P, r, mat, y, z) { const v = new THREE.Group(); v.position.set(0, y, z); P.m(new THREE.TorusGeometry(r, r * 0.09, 10, 36), mat, 0, 0, 0, v); for (let i = 0; i < 5; i++) { const o = P.m(P.cil(r * 0.055, r * 0.055, r, 8), mat, 0, 0, 0, v); o.rotation.z = (i / 5) * PI * 2; o.position.set(Math.sin(-o.rotation.z) * r / 2, Math.cos(o.rotation.z) * r / 2, 0); } P.m(P.cil(r * 0.16, r * 0.16, r * 0.5, 14), mat, 0, 0, 0, v).rotation.x = PI / 2; P.g.add(v); return v; }

const SITIO = {
  /** Válvula grande sobre un caño que sale del piso. */
  valvula(P, F) {
    const b = P.met(F === 'EFE' ? 0x2f6f78 : F === 'ASC' ? 0xb23428 : 0x3f8f94, 0.5), h = P.met(0x5d6468, 0.55); P.m(P.cil(0.95, 1.05, 0.28, 28), 'concrete', 0, 0.14); P.m(P.cil(0.42, 0.42, 1.1, 24), b, 0, 0.8); for (const y of [0.42, 1.28]) P.m(P.cil(0.56, 0.56, 0.1, 24), h, 0, y); P.m(new THREE.SphereGeometry(0.52, 24, 16), b, 0, 1.3); P.m(P.cil(0.09, 0.09, 0.8, 12), h, 0, 1.3, 0.55).rotation.x = PI / 2;
    for (const s of [-1, 1]) { const c = P.m(P.cil(0.3, 0.3, 1.5, 20), b, s * 0.95, 0.75); c.rotation.z = PI / 2 * 0; P.m(P.cil(0.36, 0.36, 0.09, 20), h, s * 0.95, 0.46); } const v = volante(P, 0.62, P.met(0xd8b13a, 0.4), 1.3, 0.98), L = P.luz(0xffffff); P.m(new THREE.SphereGeometry(0.11, 14, 10), L, 0, 1.95);
    return (k) => { v.rotation.z = -k * PI * 6; L.color.setRGB(...(k >= 1 ? [0.2, 3.4, 0.5] : [4, 0.35 + k * 2, 0.1])); };
  },
  /** Espejo dorado: arranca mirando al disco y termina mirando al piso. */
  espejo(P) {
    const o = P.met(0xe0b040, 0.22), z = P.met(0x8a6a2a, 0.5); P.m(P.cil(1.2, 1.35, 0.3, 32), 'concrete', 0, 0.15); P.m(P.cil(0.16, 0.24, 1.5, 16), z, 0, 1.05); const h = new THREE.Group(); h.position.y = 2.1; P.g.add(h); const d = P.m(P.cil(1.25, 1.25, 0.08, 48), P.met(0xffdf90, 0.06), 0, 0, 0, h); d.rotation.x = PI / 2; P.m(new THREE.TorusGeometry(1.27, 0.09, 10, 48), o, 0, 0, 0, h);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, r = P.m(new THREE.ConeGeometry(0.1, 0.36, 5), o, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, h); r.rotation.z = a - PI / 2; } const L = P.luz(0xffffff); P.m(P.cil(0.34, 0.34, 0.03, 24), L, 0, 0, 0.05, h).rotation.x = PI / 2;
    return (k) => { const e = k * k * (3 - 2 * k); h.rotation.set(-0.55 + e * 1.95, e * 1.4, 0, 'YXZ'); L.color.setRGB(3.4 * (1 - k) + 0.1, 2.4 * (1 - k) + 0.08, 0.7 * (1 - k) + 0.05); };
  },
  /** Bita con el cabo tirante hasta el barco. */
  amarra(P, F, s) {
    const h = P.met(0x2b3338, 0.5), cu = new THREE.MeshStandardMaterial({ color: 0xc8a868, roughness: 0.95 }); P.prop.push(cu); P.m(P.cil(0.9, 1, 0.2, 24), h, 0, 0.1); for (const x of [-0.42, 0.42]) { P.m(P.cil(0.21, 0.24, 1, 18), h, x, 0.65); P.m(P.cil(0.31, 0.27, 0.16, 18), h, x, 1.2); } for (let i = 0; i < 4; i++) { const t = P.m(new THREE.TorusGeometry(0.62, 0.055, 8, 28), cu, 0, 0.38 + i * 0.13); t.rotation.x = PI / 2; t.scale.set(1, 0.55, 1); }
    const cabo = new THREE.Group(); P.g.add(cabo); const B = s.barco ?? { x: s.x, y: s.y + 4, z: s.z }, dx = B.x - s.x, dy = B.y - s.y - 0.8, dz = B.z - s.z, l = Math.hypot(dx, dy, dz) || 1; cabo.position.y = 0.8; cabo.lookAt(P.g.position.x + dx, P.g.position.y + 0.8 + dy, P.g.position.z + dz); P.m(P.cil(0.06, 0.06, l, 8), cu, 0, 0, l / 2, cabo).rotation.x = PI / 2; const L = P.luz(0xffffff); P.m(new THREE.SphereGeometry(0.1, 14, 10), L, 0, 1.42);
    return (k, dt) => { if (k >= 1) { cabo.userData.t = (cabo.userData.t ?? 0) + dt; cabo.rotation.x += dt * 1.6 * Math.max(0, 1 - cabo.userData.t); cabo.visible = cabo.userData.t < 0.9; } L.color.setRGB(...(k >= 1 ? [0.2, 3.4, 0.5] : [4, 1.2, 0.1])); };
  },
  /** Terminal de la Bolsa: pantalla con la cotización. */
  terminal(P, F, s) {
    const h = P.met(0x23282e, 0.4); P.m(P.caja(1.5, 0.16, 1), h, 0, 0.08); P.m(P.caja(0.9, 1, 0.5), h, 0, 0.6); const t = P.m(P.caja(1.3, 0.1, 0.62), h, 0, 1.12, 0.12); t.rotation.x = 0.3; const p = P.m(P.caja(1.7, 1.05, 0.08), h, 0, 1.95, -0.12); p.rotation.x = -0.12;
    const c = document.createElement('canvas'); c.width = 256; c.height = 156; const g = c.getContext('2d'), T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.MeshBasicMaterial({ map: T, color: new THREE.Color(1.7, 1.7, 1.7) }); P.prop.push(mt, T); const q = P.m(new THREE.PlaneGeometry(1.58, 0.94), mt, 0, 1.955, -0.075); q.rotation.x = -0.12; q.castShadow = false; const L = P.luz(0xffffff); P.m(P.cil(0.05, 0.05, 1.1, 8), h, 0.72, 3); P.m(new THREE.SphereGeometry(0.13, 14, 10), L, 0.72, 3.6);
    let an = ''; return (k, dt, d) => {
      const e = d ? 1 : 0, r = Math.round(k * 20), key = e + '|' + r + '|' + ((performance.now() / 900) | 0) % 4; L.color.set(d ? FACCIONES[d].hex : 0xffffff).multiplyScalar(3); if (key === an) return; an = key; g.fillStyle = d ? '#07140c' : '#0a0f1c'; g.fillRect(0, 0, 256, 156); g.strokeStyle = d ? '#4dff8a' : '#ff6a5a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 24; i++) { const y = 90 + Math.sin(i * 1.7 + s.x) * 12 + Math.sin(i * 0.6 + s.z) * 16 + (d ? -1 : 1) * (i - 12) * 2.4; i ? g.lineTo(10 + i * 9.8, y) : g.moveTo(10, y); } g.stroke();
      g.fillStyle = '#fff'; g.font = '700 22px "Saira Condensed",sans-serif'; g.fillText(d ? 'COMPRADO' : 'GRAN MANHATTAN', 10, 26); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(10, 136, 236, 10); g.fillStyle = '#ffd060'; g.fillRect(10, 136, 236 * k, 10); T.needsUpdate = true;
    };
  },
  /** Antena de la transmisión: el plato barre buscando y, cuando la señal es de uno, apunta al cielo. */
  antena(P) {
    const h = P.met(0x2a3036, 0.45), b = P.met(0xe6e4dc, 0.35); P.m(P.caja(1.7, 0.14, 1.7), h, 0, 0.07); P.m(P.cil(0.2, 0.34, 1.5, 18), h, 0, 0.85); P.m(P.caja(0.62, 0.95, 0.4), h, 0.72, 0.6, 0.5); const giro = new THREE.Group(); giro.position.y = 1.65; P.g.add(giro); P.m(P.caja(0.5, 0.42, 0.5), h, 0, 0, 0, giro); const pl = new THREE.Group(); pl.position.y = 0.2; giro.add(pl);
    const perfil = [...Array(10)].map((_, i) => new THREE.Vector2(0.05 + i * 0.155, (0.05 + i * 0.155) ** 2 * 0.24)), pm = b.clone(); pm.side = THREE.DoubleSide; P.prop.push(pm); P.m(new THREE.LatheGeometry(perfil, 40), pm, 0, 0.32, 0, pl); P.m(new THREE.TorusGeometry(1.44, 0.035, 8, 48).rotateX(PI / 2), h, 0, 0.82, 0, pl); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2, r = P.m(P.cil(0.02, 0.02, 1.62, 6), h, Math.cos(a) * 0.62, 1.12, Math.sin(a) * 0.62, pl); r.rotation.set(-Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9, 'YXZ'); } P.m(P.cil(0.09, 0.13, 0.24, 14), h, 0, 1.6, 0, pl);
    const L = P.luz(0xffffff), S = P.luz(0xffffff); P.m(new THREE.SphereGeometry(0.08, 14, 10), L, 0, 1.78, 0, pl); P.m(P.caja(0.44, 0.24, 0.03), S, 0.72, 0.84, 0.29); let t = 0, y = 0, inc = 0.9;
    return (k, dt, d) => { t += dt; const q = k > 0 && k < 1 ? k : 0, obj = d ? 0.35 + q : 1.05 + Math.sin(t * 0.7) * 0.12; inc += (obj - inc) * Math.min(1, dt * 2.5); y += dt * (q ? 1.6 : d ? 0 : 0.25); giro.rotation.y = y; pl.rotation.x = inc; const p = 0.5 + 0.5 * Math.sin(t * (d ? 6 : 2.4)); L.color.set(d ? FACCIONES[d].hex : 0xff3a20).multiplyScalar(1 + 4 * p); S.color.set(d ? FACCIONES[d].hex : 0xffffff).multiplyScalar(1.5); };
  },
  /** Ronda de consejo: estera, banquitos, tambor y el palo de la palabra con la bandera de quien ganó el voto. */
  consejo(P) {
    const te = new THREE.MeshStandardMaterial({ color: 0xb8442c, roughness: 0.95 }), ma = new THREE.MeshStandardMaterial({ color: 0x7a4a28, roughness: 0.8 }), cu = new THREE.MeshStandardMaterial({ color: 0xe8d2a0, roughness: 0.9 }), pa = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }); P.prop.push(te, ma, cu, pa);
    P.m(P.cil(2.3, 2.3, 0.05, 40), te, 0, 0.03); P.m(P.cil(1.7, 1.7, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0xe0a83a, roughness: 0.95 }), 0, 0.035); P.m(P.cil(1.2, 1.2, 0.07, 40), te, 0, 0.04); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; P.m(P.cil(0.26, 0.2, 0.4, 12), ma, Math.cos(a) * 2, 0.22, Math.sin(a) * 2); } P.m(P.cil(0.36, 0.24, 0.9, 20), ma, 0.75, 0.48, 0.2); P.m(P.cil(0.37, 0.37, 0.05, 20), cu, 0.75, 0.94, 0.2);
    P.m(P.cil(0.05, 0.06, 3.4, 10), ma, 0, 1.7); const b = P.m(new THREE.PlaneGeometry(1.2, 0.8, 8, 2).translate(0.62, 0, 0), pa, 0, 2.9), B = b.geometry.attributes.position.array.slice(); let t = 0;
    return (k, dt, d) => { t += dt; pa.color.set(d ? FACCIONES[d].hex : 0xffffff); b.position.y = 2.95 - Math.sin(Math.min(1, k) * PI) * 1.6; const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.array[i * 3 + 2] = Math.sin(B[i * 3] * 4 - t * 5) * 0.08 * B[i * 3]; p.needsUpdate = true; };
  },
};
const TIPO = { EFE: 'valvula', SHD: 'valvula', ASC: 'valvula', NAS: 'espejo', HSN: 'amarra', FCU: 'terminal', APF: 'consejo', LAX: 'antena' };

/** Aparato de un sitio, puesto en el mundo. `anima(k, dt, dueño)`. */
export function aparato(world, F, s, grupo) {
  const P = pieza(world); P.g.position.set(s.x, s.y, s.z); P.g.rotation.y = s.yaw ?? 0; const anima = SITIO[TIPO[F]]?.(P, F, s) ?? (() => {}); grupo.add(P.g);
  return { g: P.g, anima, suelta() { P.g.removeFromParent(); P.g.traverse((o) => o.isMesh && o.geometry.dispose()); for (const m of P.prop) m.dispose(); } };
}

/* ----------------------------------------------------------- monumento */

const sube = (k) => k * k * (3 - 2 * k);
/**
 * Lo que hace el monumento en cada cuadro. `e`: { k avance del final 0..1, hechos: cuántos sitios, t reloj, dt, cayo: la ciudad cayó, u: segundos desde que cayó }.
 * `w` es la guerra, para el humo y los ruidos.
 */
export const MONUMENTO = {
  EFE(M, e) { const { agua: a, corona: c } = M.partes; if (c) { c.position.y = Math.sin(e.t * 0.7) * 0.5 - (e.cayo ? Math.min(46, e.u * e.u * 2.4) : 0); c.visible = !(e.cayo && e.u > 4.4); } if (a) { a.position.y = -sube(e.k) * 5 - (e.cayo ? e.u * 3 : 0); a.scale.y = 1 - sube(e.k) * 0.55; a.visible = !(e.cayo && e.u > 5); } M.brillo = 1 - 0.5 * e.k; },
  NAS(M, e, w) { const d = M.partes.disco; if (d) { d.rotation.y = Math.sin(e.t * 0.12) * 0.08; if (e.cayo) d.position.y = -Math.min(16, e.u * e.u * 0.5); } M.brillo = (1 - 0.92 * sube(e.k)) * (1 + 0.6 * (e.carga ?? 0)); },
  FCU(M, e) { const a = M.partes.agua; if (a) a.position.y = Math.sin(e.t) * 0.03; M.brillo = e.cayo ? (Math.sin(e.u * 9) > 0 ? 1.4 : 0.5) : 1; },
  HSN(M, e) { for (let i = 0; i < 8; i++) { const b = M.partes['barco' + i]; if (!b) continue; const s = (M.suelto ??= {})[i]; if (s != null) { const q = e.t - s, g = b.geometry; if (!g.boundingBox) g.computeBoundingBox(); const c = g.boundingBox, x = (c.min.x + c.max.x) / 2, z = (c.min.z + c.max.z) / 2, l = Math.hypot(x, z), r = Math.min(7, q * 0.5); b.position.set((x / l) * r + (e.cayo ? e.u * e.u * 0.5 : 0), Math.sin(e.t * 0.8 + i) * 0.12, (z / l) * r); } else b.position.y = Math.sin(e.t * 0.8 + i) * 0.1; } M.brillo = 1 - 0.75 * (e.cayo ? Math.min(1, e.u / 3) : 0); },
  ZJP(M, e, w) {
    const o = M.partes.mecha; M.brillo = e.cayo ? Math.max(0.1, 1 - e.u / 4) : 1; if (!o || !e.cayo) return;
    // el mecha viejo del dique se viene abajo hacia la ciudad
    const u = Math.max(0, e.u - 1.6), a = Math.min(1.36, 0.02 * u + 0.055 * u * u * u); o.rotation.z = a; o.position.y = -a * 1.5; if (a >= 1.36 && !M.golpe) { M.golpe = true; w.sound('retumbo', null); w.sacude = 1; for (let i = 0; i < 26 && !w._silent; i++) w.humo(w._cv.set(M.x - 6 - i * 1.7, M.y + 1.4, M.z + (Math.random() - 0.5) * 12), 9 + Math.random() * 6, { vel: w._cw.set((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 16), gris: 0.6, vida: 6, alfa: 0.7, freno: 0.9 }); }
  },
  SHD(M, e, w) {
    const a = M.partes.agua; if (a) { a.position.y = -sube(e.k) * 6 - (e.cayo ? Math.min(30, e.u * 2) : 0); a.position.x = 0; } M.brillo = 1 - 0.8 * (e.cayo ? Math.min(1, e.u / 5) : 0);
    // el vertido: chorros blancos al pie, más con cada turbina
    const n = e.cayo ? 5 : e.hechos * 1.6; if (n && e.dt && !w._silent && (M.cho = (M.cho ?? 0) + e.dt * n * 9) > 1) { M.cho %= 1; const z = (Math.random() - 0.5) * (e.cayo ? 90 : 60); w.humo(w._cv.set(M.x - 30 + Math.random() * 3, M.y + (e.cayo ? 16 : 9), M.z + z), 4 + Math.random() * 4, { vel: w._cw.set(-14 - Math.random() * 12, -2, (Math.random() - 0.5) * 4), gris: 0.95, vida: 2.4, alfa: 0.5, freno: 0.5, sube: -4 }); }
  },
  APF(M, e) { M.brillo = 1 + 0.4 * Math.max(0, Math.sin(e.t * 3)) * e.k + (e.cayo ? 0.8 : 0); },
  NRE(M, e) { M.brillo = 1; },
  ASC(M, e, w) {
    const n = M.partes.nucleo; if (n) { const v = e.cayo ? Math.max(0, 1 - e.u / 3) : 1; M.giro = (M.giro ?? 0) + e.dt * (0.25 + e.k * 2.4) * v; n.rotation.y = M.giro; } M.brillo = e.cayo ? Math.max(0.04, 1.8 - e.u) : 1 + e.k * (0.9 + 0.5 * Math.sin(e.t * (3 + e.k * 9)));
    const c = e.cayo ? (e.u < 9 ? 3 : 0.6) : e.k * 1.6; if (c && !w._silent && (M.hu = (M.hu ?? 0) + e.dt * c * 6) > 1) { M.hu %= 1; const a = Math.random() * 6.28; w.humo(w._cv.set(M.x + Math.cos(a) * 16, M.y + 12 + Math.random() * 20, M.z + Math.sin(a) * 16), 5 + Math.random() * 5, { vel: w._cw.set(Math.cos(a) * 3, 6, Math.sin(a) * 3), gris: 0.92, vida: 4, alfa: 0.4, freno: 0.5 }); }
  },
  ZAL(M, e, w) {
    const d = M.partes.dirigible; M.brillo = 1; if (!d) return; if (!M.dir) { d.geometry.computeBoundingBox(); M.dir = d.geometry.boundingBox.getCenter(new THREE.Vector3()); M.dc = new THREE.Vector3(); }
    const c = M.dir;
    if (!e.cayo) { const a = e.t * 0.05, h = Math.atan2(Math.cos(a) * 72, -Math.sin(a) * 62); d.rotation.set(0, PI / 2 - h, 0); d.position.set(c.x, 0, c.z).applyEuler(d.rotation).multiplyScalar(-1); d.position.x += -84 + Math.cos(a) * 62; d.position.z += Math.sin(a) * 72; d.position.y = -8 + Math.sin(e.t * 0.3) * 0.8; return; }
    // se viene abajo prendido fuego, despacio
    d.position.y -= e.dt * Math.min(8, 0.6 + e.u * 0.9); M.dc.copy(c).applyEuler(d.rotation).add(d.position); M.dc.x += M.x; M.dc.y += M.y; M.dc.z += M.z; if (d.visible && M.dc.y < 11) { d.visible = false; w._boom(M.dc, 14, 'bomba'); w.sound('retumbo', null); }
    if (d.visible && e.dt && !w._silent && Math.random() < e.dt * 22) w.humo(w._cv.set(M.dc.x + (Math.random() - 0.5) * 12, M.dc.y + Math.random() * 6, M.dc.z + (Math.random() - 0.5) * 12), 9, { vel: w._cw.set(0, 6, 0), gris: 0.08, vida: 6, alfa: 0.6, freno: 0.3, fuego: 0.9 });
  },
};
/** Deja el monumento como estaba. */
export function repara(M) { if (!M) return; for (const k in M.partes) { const o = M.partes[k]; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.visible = true; } M.suelto = {}; M.golpe = false; M.brillo = 1; M.mat.userData.uGlow.value = 1; }
