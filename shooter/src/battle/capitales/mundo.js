import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { separar } from '../modelos.js';
import { azar } from '../naturaleza.js';

/** Lo que la ciudad pone en el mundo además del Kit: el monumento del mod (con choque y paso para los bots), el horizonte y los carteles. */

/** Le saca a una geometría lo que cae adentro de las cajas [x0,y0,z0,x1,y1,z1]; corta los triángulos en el borde. */
export function recortar(g, cajas) {
  if (!cajas.length) return g;
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index.array, out = [];
  const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const parte = (pol, eje, lim, s) => { const den = [], fue = []; for (let i = 0; i < pol.length; i++) { const a = pol[i], b = pol[(i + 1) % pol.length], da = s * (a[eje] - lim), db = s * (b[eje] - lim); (da >= 0 ? den : fue).push(a); if ((da >= 0) !== (db >= 0)) { const m = mezcla(a, b, da / (da - db)); den.push(m); fue.push(m); } } return [den, fue]; };
  const saca = (pol) => { for (let i = 1; i < pol.length - 1; i++) out.push(pol[0], pol[i], pol[i + 1]); };
  for (let i = 0; i < I.length; i += 3) {
    let L = [[0, 1, 2].map((k) => { const v = I[i + k]; return [P.getX(v), P.getY(v), P.getZ(v), N.getX(v), N.getY(v), N.getZ(v), U.getX(v), U.getY(v)]; })];
    for (const c of cajas) {
      const sig = []; for (const pol of L) {
        let q = pol; if ([0, 1, 2].some((e) => q.every((v) => v[e] <= c[e]) || q.every((v) => v[e] >= c[e + 3]))) { sig.push(pol); continue; }
        for (let e = 0; e < 3 && q.length > 2; e++) for (const [lim, s] of [[c[e], 1], [c[e + 3], -1]]) { if (q.length < 3) break; const [den, fue] = parte(q, e, lim, s); if (fue.length > 2) sig.push(fue); q = den; }
      } L = sig;
    }
    for (const pol of L) saca(pol);
  }
  const r = new THREE.BufferGeometry(), n = out.length, p = new Float32Array(n * 3), no = new Float32Array(n * 3), u = new Float32Array(n * 2);
  out.forEach((v, i) => { p.set(v.slice(0, 3), i * 3); no.set(v.slice(3, 6), i * 3); u.set(v.slice(6, 8), i * 2); });
  r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(no, 3)); r.setAttribute('uv', new THREE.BufferAttribute(u, 2)); r.setIndex(new THREE.BufferAttribute(new Uint32Array(n).map((_, i) => i), 1)); return r;
}

/** Monta el monumento: una malla por parte. Devuelve { g, partes, material, estatico } y deja en `kit.mallas` lo que frena a los bots. */
export function monumento(world, kit, phys) {
  const Q = kit.monumento, M = Q && world.modelos.m[Q.n]; if (!M) return null;
  const g = new THREE.Group(), partes = {}, S = separar(M), estatico = {}, mat = world.modelos.material(M.tex, { glow: { value: 1 }, variante: '-ciudad', fino: 1.2 }); g.name = 'monumento'; g.position.set(Q.x, Q.y, Q.z); g.rotation.y = Q.yaw;
  for (const k in S) {
    if (Q.fuera.includes(k)) continue; const o = new THREE.Mesh(k === 'fijo' ? recortar(S[k], Q.corta) : S[k], mat); o.name = 'monumento-' + k; partes[k] = o; g.add(o);
  }
  world.root.add(g); g.updateMatrixWorld(true);
  for (const k in partes) if (k !== 'agua' && k !== 'dirigible') { estatico[k] = phys.addStatic(partes[k], 'concrete'); world._statics.push(estatico[k]); (kit.mallas ??= []).push(partes[k]); }
  return { g, partes, mat, estatico, x: Q.x, y: Q.y, z: Q.z, piso: Q.y + Q.g };
}

/** Horizonte: las manzanas del mod, repetidas. */
export function horizonte(world, kit) {
  const L = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (const s of kit.siluetas ?? []) (L[s.n + '|' + s.v] ??= []).push(s);
  for (const k in L) {
    const [n, v] = k.split('|'), M = world.modelos.m[n]; if (!M) continue; M.partes ??= separar(M); if (!M.partes[v]) continue;
    const o = new THREE.InstancedMesh(M.partes[v], world.modelos.material(M.tex, { glow: { value: world.map.noche ? 1.6 : 0.7 }, variante: '-ciudad', fino: 0 }), L[k].length); o.userData.shared = true;
    L[k].forEach((s, i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.yaw, 0)), new THREE.Vector3(s.s, s.s, s.s)))); if (L[k][0].tinte) { const c = new THREE.Color(), T = L[k][0].tinte, r = azar(L[k].length + 3); L[k].forEach((_, i) => o.setColorAt(i, c.set(T[(r() * T.length) | 0]))); } o.name = 'horizonte'; o.userData.owNoShadow = true; o.computeBoundingSphere(); world.root.add(o);
  }
}

/** Carteles: un atlas de textos de la ciudad. `map.letreros` = { textos, vert, estilos: [[fondo, letra, borde]], letra, brillo }. */
export function letreros(world, kit) {
  const L = kit.letreros ?? [], C = world.map.letreros; if (!L.length || !C) return; const W = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), r = azar(world.map.seed), T = [...new Set([...C.textos, ...L.filter((l) => l.t).map((l) => l.t)])].slice(0, 40), V = (C.vert ?? C.textos).slice(0, 32), cel = {};
  const mugre = (x, y, w, h) => { g.globalAlpha = 0.14; for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.7 ? '#000' : '#fff'; g.fillRect(x + r() * w, y + r() * h, r() * 26, 1 + r() * 2); } g.globalAlpha = 1; };
  const uno = (t, x, y, w, h, v) => {
    const [f, l, b] = C.estilos[(r() * C.estilos.length) | 0]; g.fillStyle = f; g.fillRect(x, y, w, h); g.strokeStyle = b; g.lineWidth = 5; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.save(); g.fillStyle = l; g.textAlign = 'center'; g.textBaseline = 'middle'; const fu = (s) => `700 ${s}px ${C.letra ?? '"Saira Condensed","Arial Narrow",sans-serif'}`;
    if (v && /[^\u0000-\u024f]/.test(t)) { const cs = [...t], s = Math.min(w * 0.72, (h * 0.9) / cs.length); g.font = fu(s); cs.forEach((c, i) => g.fillText(c, x + w / 2, y + h / 2 + (i - (cs.length - 1) / 2) * s * 1.04)); }
    else { g.translate(x + w / 2, y + h / 2); let [a, c] = [w, h]; if (v) { g.rotate(-Math.PI / 2); [a, c] = [h, w]; } let s = c * 0.66; g.font = fu(s); const m = g.measureText(t).width; if (m > a * 0.86) { s *= (a * 0.86) / m; g.font = fu(s); } g.fillText(t, 0, s * 0.05); }
    g.restore(); mugre(x, y, w, h);
  };
  T.forEach((t, i) => { const x = (i % 8) * 256, y = ((i / 8) | 0) * 64; uno(t, x, y, 256, 64, false); (cel.h ??= []).push([x, y, 256, 64, t]); }); V.forEach((t, i) => { const x = i * 64, y = 384; uno(t, x, y, 64, 256, true); (cel.v ??= []).push([x, y, 64, 256, t]); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const G = L.map((l) => { const A = l.v ? cel.v : cel.h, c = l.t ? A.find((q) => q[4] === l.t) ?? A[0] : A[(r() * A.length) | 0], p = new THREE.PlaneGeometry(l.w, l.h).rotateY(Math.PI), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (c[0] + 1 + u.getX(k) * (c[2] - 2)) / W, 1 - (c[1] + 1 + (1 - u.getY(k)) * (c[3] - 2)) / H); return p.applyMatrix4(l.M); });
  const o = new THREE.Mesh(mergeGeometries(G), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: C.brillo ?? 0.12, roughness: 0.75 })); o.name = 'letreros'; o.userData.owNoShadow = true; world.root.add(o); (world._sueltos ??= []).push(tex, o.material);
}
