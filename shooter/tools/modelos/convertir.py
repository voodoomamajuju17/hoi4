"""Unidades del mod 2100 Meganations -> modelos del shooter (public/modelos/*.json + *.webp).

Toma la malla, el esqueleto y las animaciones que ya usa el juego de estrategia (assets/modelos/<pieza>) y:
  - separa cada escuadrón en soldados sueltos, con nombres de hueso iguales para todos;
  - pasa los vehículos a metros, centrados y apoyados en el piso;
  - arma tres niveles de detalle (de cerca, media distancia y lejos) sobre los mismos vértices;
  - guarda color, normal, relieve de metal/rugosidad y emisión en WebP.

Los vehículos de la Comuna tienen en el .blend las piezas sin reducir. Si existe <volcado>/<pieza>/partes.npz
(lo escribe volcar_blend.py, que necesita el módulo bpy), se usan esas en lugar de la malla liviana.

    python3 convertir.py <raíz del mod> <carpeta de salida> [--volcado carpeta] [pieza ...]

Necesita numpy, Pillow y meshoptimizer.
"""
import base64, gzip, json, os, struct, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageEnhance
import ctypes as ct
import meshoptimizer as mo
import meshoptimizer.simplifier as _ms

# el envoltorio de Python declara un argumento de menos en esta función
_U, _F, _Z = ct.POINTER(ct.c_uint), ct.POINTER(ct.c_float), ct.c_size_t
_ms.lib.meshopt_simplifyWithAttributes.argtypes = [_U, _U, _Z, _F, _Z, _Z, _F, _Z, _F, _Z, ct.POINTER(ct.c_ubyte), _Z, ct.c_float, ct.c_uint, _F]
_ms.lib.meshopt_simplifyWithAttributes.restype = _Z

A = [a for a in sys.argv[1:] if a != '--volcado']
MOD, OUT = A[0], A[1]
VOL = A[2] if '--volcado' in sys.argv else None
SOLO = A[3:] if VOL else A[2:]
sys.path.insert(0, MOD)
from tools.gen import pdxbin  # noqa: E402

# el juego de estrategia mira a +Z con mano izquierda; acá se mira a -Z con mano derecha
MZ = np.diag([1., 1., -1., 1.])

# --- qué pieza y qué integrante del escuadrón es cada clase -------------------------------------
SOLDADOS, VEHICULOS, OBRAS, TEXTURAS = {}, {}, {}, {}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lista.py'), encoding='utf-8').read())

CANON = {
    'hips': 'hips pelvis', 'chest': 'spine chest', 'neck': 'neck', 'head': 'head', 'gun': 'weapon',
    'uaR': 'armR upper_arm_R upper_arm.R', 'laR': 'foreR forearm_R forearm.R', 'hdR': 'hand_R hand.R',
    'uaL': 'armL upper_arm_L upper_arm.L', 'laL': 'foreL forearm_L forearm.L', 'hdL': 'hand_L hand.L',
    'thR': 'thighR thigh_R thigh.R', 'shR': 'shinR shin_R shin.R', 'ftR': 'footR foot_R foot.R',
    'thL': 'thighL thigh_L thigh.L', 'shL': 'shinL shin_L shin.L', 'ftL': 'footL foot_L foot.L',
}
ALIAS = {a: k for k, v in CANON.items() for a in v.split()}


def q_mat(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def mat_q(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
        q = [0] * 4; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)


def trs(t, q, s=1.):
    m = np.eye(4); m[:3, :3] = q_mat(np.asarray(q, float)) * s; m[:3, 3] = t; return m


def ortonormal(m):
    """Rotación más cercana, sin escala."""
    u, _, v = np.linalg.svd(m[:3, :3]); r = u @ v
    o = np.eye(4); o[:3, :3] = r; o[:3, 3] = m[:3, 3]; return o


class Pieza:
    def __init__(self, nombre):
        base = f'{MOD}/assets/modelos/{nombre}/gfx/models/units/{nombre}/'
        self.nombre, self.base = nombre, base
        raiz = pdxbin.leer(open(base + nombre + '.mesh', 'rb').read())
        P, N, U, J, W, T, n0 = [], [], [], [], [], [], 0
        self.huesos, self.padre, self.bind = [], [], []
        for forma in raiz.hijo('object').hijos:
            esq = forma.hijo('skeleton')
            if esq and not self.huesos:
                for h in esq.hijos:
                    self.huesos.append(h.nombre); self.padre.append(h.get('pa', [-1])[0])
                    m = np.eye(4); m[:3, :4] = np.array(h.get('tx')).reshape(4, 3).T
                    self.bind.append(MZ @ np.linalg.inv(m) @ MZ)
            for me in (h for h in forma.hijos if h.nombre == 'mesh'):
                p = np.array(me.get('p'), float).reshape(-1, 3); k = len(p)
                P.append(p); N.append(np.array(me.get('n'), float).reshape(-1, 3)); U.append(np.array(me.get('u0'), float).reshape(-1, 2))
                T.append(np.array(me.get('tri')).reshape(-1, 3) + n0); n0 += k
                sk = me.hijo('skin'); b = sk.get('bones')[0]
                j = np.array(sk.get('ix')).reshape(k, -1)[:, :4]; w = np.array(sk.get('w'), float).reshape(k, -1)[:, :4]
                w = np.where(j < 0, 0, w); j = np.maximum(j, 0)
                J.append(j); W.append(w / np.maximum(w.sum(1, keepdims=True), 1e-9))
        self.p, self.n, self.u, self.j, self.w, self.t = (np.concatenate(x) for x in (P, N, U, J, W, T))
        self.p = self.p * [1, 1, -1]; self.n = self.n * [1, 1, -1]
        if VOL and os.path.exists(f'{VOL}/{nombre}/partes.npz'): self._detalle(f'{VOL}/{nombre}/partes.npz')
        self._mano()
        self.clips = {a: self._clip(f'{base}{nombre}_{a}.anim') for a in ('idle', 'move', 'attack', 'die') if os.path.exists(f'{base}{nombre}_{a}.anim')}

    def _detalle(self, f):
        z = np.load(f); objs = sorted({k.split('|')[0] for k in z.files}); altas = [o for o in objs if o != self.nombre]
        if not altas: return
        P, N, U, J, W = [], [], [], [], []
        for o in altas:
            g = [str(x) for x in z[o + '|g']]; m = np.array([self.huesos.index(x) if x in self.huesos else 0 for x in g])
            P.append(z[o + '|p'][:, [0, 2, 1]] * [1, 1, -1]); N.append(z[o + '|n'][:, [0, 2, 1]] * [1, 1, -1])
            U.append(np.stack([z[o + '|u'][:, 0], 1 - z[o + '|u'][:, 1]], 1)); J.append(m[z[o + '|j']]); W.append(z[o + '|w'])
        p, n, u, j, w = (np.concatenate(x) for x in (P, N, U, J, W))
        # el .blend puede estar girado respecto de la malla del mod (EFE_apoyo_cercano y ASC_caza miran para otro lado): los huesos son los del mod,
        # así que se queda con el cuarto de vuelta en el que lo que mueve cada hueso cae donde está ese hueso
        def centros(p, j, w):
            o = j[np.arange(len(j)), w.argmax(1)]; return {k: p[o == k].mean(0) for k in np.unique(o)}
        A = centros(self.p, self.j, self.w); giro = lambda v, k: v @ np.array([[np.cos(k * np.pi / 2), 0, -np.sin(k * np.pi / 2)], [0, 1, 0], [np.sin(k * np.pi / 2), 0, np.cos(k * np.pi / 2)]]).round()
        def lejos(k):
            q = giro(p, k); C = centros(q, j, w); return np.mean([np.linalg.norm(A[i] - C[i]) for i in A if i in C]) + np.abs(q.max(0) - self.p.max(0)).max() + np.abs(q.min(0) - self.p.min(0)).max()
        L = [lejos(k) for k in range(4)]; k = int(np.argmin(L))
        if k and L[k] < L[0] * .5: print(f'    .blend girado {k * 90}°: se endereza (desvío {L[0]:.2f} -> {L[k]:.2f})'); p, n = giro(p, k), giro(n, k)
        d = np.abs(p.max(0) - self.p.max(0)).max() + np.abs(p.min(0) - self.p.min(0)).max()
        d = max(d, np.abs(np.abs(p).mean(0) - np.abs(self.p).mean(0)).max() * 2)      # misma caja pero dada vuelta
        print(f'  {self.nombre}: piezas sin reducir, {len(p) // 3} triángulos (antes {len(self.t)}), diferencia de tamaño {d:.3f}')
        if d > .3 and len(p) // 3 < len(self.t) * 1.3: print('    .blend en otra posición y sin más detalle: se usa la malla del mod'); return
        clave = np.round(np.concatenate([p * 1e4, n * 400, u * 8192, j * (w > 0)], 1)).astype(np.int64)
        _, a, inv = np.unique(clave, axis=0, return_index=True, return_inverse=True)
        self.p, self.n, self.u, self.j, self.w, self.t = p[a], n[a], u[a], j[a], w[a] / np.maximum(w[a].sum(1, keepdims=True), 1e-9), inv.reshape(-1, 3)

    def _mano(self):
        a, b, c = (self.p[self.t[:, i]] for i in range(3))
        f = np.cross(b - a, c - a); s = np.sum(f * self.n[self.t].mean(1), 1)
        if (s < 0).sum() > (s > 0).sum(): self.t = self.t[:, ::-1]
        self.t = self.t[np.linalg.norm(f, axis=1) > 1e-10]

    def _clip(self, f):
        r = pdxbin.leer(open(f, 'rb').read()); i, s = r.hijo('info'), r.hijo('samples')
        nf = i.get('sa')[0]; por = {h.nombre: h for h in i.hijos}
        S = {k: np.array(s.get(k, []), float).reshape(nf, -1, {'t': 3, 'q': 4, 's': 1}[k]) if s and s.get(k) else None for k in 'tqs'}
        c = dict(t=0, q=0, s=0); M = np.tile(np.eye(4), (nf, len(self.huesos), 1, 1))
        pistas = {}
        for h in i.hijos:
            fl = h.get('sa')[0].decode().strip('\0'); v = {}
            for k in 'tqs':
                if k in fl: v[k] = S[k][:, c[k]]; c[k] += 1
                else: v[k] = np.tile(np.array(h.get(k), float), (nf, 1))
            pistas[h.nombre] = v
        for b, n in enumerate(self.huesos):
            v = pistas.get(n)
            for k in range(nf):
                if v is None:
                    p = self.padre[b]; L = np.linalg.inv(MZ @ self.bind[p] @ MZ) @ MZ @ self.bind[b] @ MZ if p >= 0 else MZ @ self.bind[b] @ MZ
                else: L = trs(v['t'][k], v['q'][k], float(np.ravel(v['s'][k])[0]))
                M[k, b] = M[k, self.padre[b]] @ L if self.padre[b] >= 0 else L
        return MZ @ M @ MZ


def piezas(P, t):
    """Número de pieza suelta (vértices en el mismo lugar = unidos) de cada triángulo."""
    _, w = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); T = w[t.reshape(-1, 3)]
    r = np.arange(w.max() + 1)
    while True:
        m = r[T].min(1); r2 = r.copy()
        for i in range(3): np.minimum.at(r2, T[:, i], m)
        r2 = r2[r2]
        if (r2 == r).all(): return r[T[:, 0]], len(r)
        r = r2


def tamano(P, t):
    """Diagonal de la caja de la pieza suelta de cada triángulo, y cuántos triángulos tiene esa pieza."""
    c, k = piezas(P, t); lo = np.full((k, 3), 1e9); hi = -lo; q = P[t.reshape(-1, 3)]
    np.minimum.at(lo, c, q.min(1)); np.maximum.at(hi, c, q.max(1))
    return np.linalg.norm(hi - lo, axis=1)[c], np.bincount(c, minlength=k)[c]


def sin_piezas(P, t, lado):
    """Saca las piezas sueltas cuya caja no llega a `lado` metros de diagonal (bulones, manijas, ganchos)."""
    return t.reshape(-1, 3)[tamano(P, t)[0] >= lado].ravel().copy()


def niveles(p, n, u, j, t, metas, error, poda=True, chico=None, fijo=None):
    """Índices reducidos sobre los mismos vértices. fijo: (hueso, metros): las piezas sueltas de ese hueso más chicas que eso quedan enteras en el
    primer nivel; son la cota, las cuentas y lo pintado de las máscaras, que la poda se llevaba porque cada una es menor que el error. Las planas
    se despegan 2,5 mm (cambia p): si no, la superficie de abajo, ya simplificada, las tapa."""
    t = t.astype(np.uint32).ravel(); fuera = [t]; suelto = np.zeros(0, bool)
    if fijo:
        T = t.reshape(-1, 3); c = (j[T][:, :, 0] == fijo[0]).all(1); d, k = tamano(p, T[c].ravel()); suelto = np.zeros(len(T), bool); suelto[np.flatnonzero(c)[d < fijo[1]]] = True
        i = np.unique(T[np.flatnonzero(c)[(d < fijo[1]) & (k <= 2)]]); p[i] += n[i] * .0025
    at = np.concatenate([n, u * 4, (j[:, :1] * 0.37) % 1.0 * 3], 1).astype(np.float32); w = np.array([.5, .5, .5, .35, .35, 1.], np.float32)
    P = p.astype(np.float32)
    for k_, (meta, e) in enumerate(zip(metas, error)):
        t = fuera[0].reshape(-1, 3)[~suelto].ravel().copy() if k_ == 0 and suelto.any() else t
        if chico: t = sin_piezas(P, t if k_ == 0 else fuera[0], chico[k_])
        op = 32 | (8 if poda else 0)       # permitir cruzar costuras; poda: sacar piezas sueltas chicas
        d = np.zeros_like(t); k = mo.simplify_with_attributes(d, t, P, at, w, target_index_count=int(meta * 3), target_error=e, options=op)
        if k > meta * 3 * 1.2:
            d2 = np.zeros_like(t); k2 = mo.simplify(d2, d[:k].copy(), P, target_index_count=int(meta * 3), target_error=e * 1.5, options=op)
            if k2 < k: d, k = d2, k2
        fuera.append(np.concatenate([d[:k], fuera[0].reshape(-1, 3)[suelto].ravel()]) if k_ == 0 and suelto.any() else d[:k].copy())
    res = []
    for i in fuera:
        d = np.zeros_like(i); mo.optimize_vertex_cache(d, i, vertex_count=len(p)); res.append(d)
    return res


def guardar(nombre, p, n, u, j, w, lods, huesos, padre, bind, clips, extra):
    """Cabecera JSON + bloques. Posición en 16 bits, normal en 8, hueso y peso en 8, giros en 16."""
    lo, hi = p.min(0), p.max(0); esc = np.maximum(hi - lo, 1e-6)
    b = bytearray(); mapa = {}
    def bloque(k, a):
        while len(b) % 4: b.append(0)
        mapa[k] = [len(b), a.size, a.dtype.name]; b.extend(a.tobytes())
    bloque('p', np.round((p - lo) / esc * 65535).astype(np.uint16))
    bloque('n', np.round(np.clip(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9), -1, 1) * 127).astype(np.int8))
    u0, ue = u.min(0), np.maximum(u.max(0) - u.min(0), 1e-6); bloque('u', np.round((u - u0) / ue * 65535).astype(np.uint16))
    rig = bool((np.sort(w, 1)[:, -1] > .999).all())
    if rig: bloque('j', j[np.arange(len(j)), w.argmax(1)].astype(np.uint8))
    else:
        o = np.argsort(-w, 1); j, w = np.take_along_axis(j, o, 1), np.take_along_axis(w, o, 1)
        q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); bloque('j', (j * (q > 0)).astype(np.uint8)); bloque('w', q.astype(np.uint8))
    for i, l in enumerate(lods): bloque(f'i{i}', l.astype(np.uint16 if len(p) < 65536 else np.uint32))
    rest = [np.linalg.inv(bind[padre[k]]) @ bind[k] if padre[k] >= 0 else bind[k] for k in range(len(huesos))]
    J = dict(nombre=nombre, v=len(p), lo=lo.round(5).tolist(), esc=esc.round(6).tolist(), uv=[*u0.round(6).tolist(), *ue.round(6).tolist()], rigido=rig, lods=[len(l) // 3 for l in lods],
             huesos=[dict(n=h, p=int(padre[k]), t=rest[k][:3, 3].round(5).tolist(), q=mat_q(rest[k][:3, :3]).round(6).tolist()) for k, h in enumerate(huesos)], clips={}, **extra)
    for c, M in clips.items():
        nf, nb = M.shape[:2]; Q = np.zeros((nf, nb, 4)); T = np.zeros((nf, nb, 3))
        for f in range(nf):
            for k in range(nb):
                L = np.linalg.inv(M[f, padre[k]]) @ M[f, k] if padre[k] >= 0 else M[f, k]
                q = mat_q(ortonormal(L)[:3, :3]); T[f, k] = L[:3, 3]
                Q[f, k] = -q if f and np.dot(q, Q[f - 1, k]) < 0 else q
        mq = [k for k in range(nb) if np.abs(Q[:, k] - Q[:1, k]).max() > 2e-4 or abs(np.dot(Q[0, k], mat_q(rest[k][:3, :3]))) < .99999]
        mt = [k for k in range(nb) if np.abs(T[:, k] - rest[k][:3, 3]).max() > 2e-3]
        J['clips'][c] = dict(f=nf, q=mq, t=mt)
        bloque(f'{c}.q', np.round(Q[:, mq] * 32767).astype(np.int16)); bloque(f'{c}.t', T[:, mt].astype(np.float32))
    J['bloques'] = mapa
    cab = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
    dat = b'MG21' + struct.pack('<I', len(cab)) + cab + bytes(b)
    dat = gzip.compress(dat, 9, mtime=0); open(f'{OUT}/{nombre}.json', 'w').write(json.dumps({'gzip': base64.b64encode(dat).decode()}))
    print(f'{nombre}: {len(p)} vértices, triángulos {J["lods"]}, {len(huesos)} huesos, {len(dat) // 1024} KB')


def soldado(nombre, pieza, pref, o):
    P = pieza; sep = [k for k, h in enumerate(P.huesos) if h.startswith(pref)]
    sirve = np.isin(P.j, sep) & (P.w > 0); vert = (sirve * P.w).sum(1) > .5
    quita = o.get('quita', ())
    if quita: vert &= ~np.isin(P.j[np.arange(len(P.j)), P.w.argmax(1)], [P.huesos.index(q) for q in quita])
    raices = [k for k in sep if P.huesos[k][len(pref):] == 'root']
    usa = [k for k in sep if k not in raices and P.huesos[k] not in quita]
    nuevo = {k: i for i, k in enumerate(usa)}; padre = [nuevo.get(P.padre[k], -1) for k in usa]
    nombres = [ALIAS.get(P.huesos[k][len(pref):], P.huesos[k][len(pref):]) for k in usa]
    t = P.t[vert[P.t].all(1)]; ids = np.unique(t); re = np.full(len(P.p), -1); re[ids] = np.arange(len(ids))
    p, n, u, j, w, t = P.p[ids].copy(), P.n[ids], P.u[ids], P.j[ids], P.w[ids], re[t]
    j = np.vectorize(lambda x: nuevo.get(x, 0))(j); w = np.where(np.isin(P.j[ids], usa), w, 0); w /= w.sum(1, keepdims=True)
    cad = usa[nombres.index('hips')]; c = P.bind[cad][:3, 3]
    alto = o.get('alto', 1.8); k = alto / (p[:, 1].max() - p[:, 1].min()) if o.get('escala') else 1.
    G = np.eye(4); G[:3, 3] = [-c[0], -p[:, 1].min(), -c[2]]; G = np.diag([k, k, k, 1.]) @ G
    p = p @ G[:3, :3].T + G[:3, 3]
    bind = [ortonormal(G @ P.bind[x]) for x in usa]
    clips = {a: np.stack([[ortonormal(G @ M[f, x]) for x in usa] for f in range(len(M))]) for a, M in P.clips.items()}
    guardar(nombre, p, n, u, j, w, niveles(p, n, u, j, t, *o.get('lod', ((2600, 900), (.02, .06)))), nombres, padre, bind, clips, dict(tex=o.get('tex', pieza.nombre), clase='soldado'))


def soldar(p, n, u, j, k=2e4):
    _, a, inv = np.unique(np.round(np.concatenate([p * k, n * 300, u * 16384, j[:, None]], 1)).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return p[a], n[a], u[a], j[a], inv.reshape(-1, 3)


# tela ("hueso~"): entre qué huesos se reparte y en qué franja de altura (z de abajo, z de arriba) pasa de uno a otro
TELA = {'torso~': [('hips', 1.03, 1.17), ('chest',)], 'pierna~': [('ft', .07, .13), ('sh', .45, .59), ('th', .87, 1.0), ('hips',)], 'brazo~': [('la', 1.08, 1.2), ('ua', 1.4, 1.5), ('chest',)],
        'capa~': [('fpL|fpR', .74, 1.02), ('hips', 1.0, 1.24), ('chest',)], 'fa': [('fa', .84, 1.03), ('hips',)], 'fp': [('fp', .84, 1.03), ('hips',)]}


def pesos(b, p, hs):
    """Pesos de los vértices de un trozo de tela según su altura."""
    lado = b[-1] if '~' in b[:-1] else b[-2:-1]; K = TELA.get(b if b in TELA else b[:-1] if b[:-1] in TELA else b[:2]); W = np.zeros((len(p), len(hs))); resto = np.ones(len(p))
    for h, *f in K:
        if '|' in h:           # una sola pieza para los dos lados: se reparte de izquierda a derecha
            t = np.clip((p[:, 0] + .13) / .26, 0, 1); t = t * t * (3 - 2 * t); a = resto * (1 - np.clip((p[:, 1] - f[0]) / (f[1] - f[0]), 0, 1) ** 2 * (3 - 2 * np.clip((p[:, 1] - f[0]) / (f[1] - f[0]), 0, 1)))
            for g, k in zip(h.split('|'), (1 - t, t)): W[:, hs.index(g)] += a * k
            resto = resto - a; continue
        q = hs.index(h if h in hs else h + lado); a = resto if not f else resto * (1 - np.clip((p[:, 1] - f[0]) / (f[1] - f[0]), 0, 1) ** 2 * (3 - 2 * np.clip((p[:, 1] - f[0]) / (f[1] - f[0]), 0, 1)))
        W[:, q] += a; resto = resto - a
    return W


def de_obra(nombre, d, clase, art, o):
    """Soldado hecho con el taller (hornear_shooter.py): cuerpo común + lo de su clase. art: hueso -> (padre, x, y, z) en metros."""
    z = np.load(f'{VOL}/{d}/obra.npz'); g = [str(x) for x in z['g']]; corre = json.loads(str(z['corre'])); hs = list(art); telas = []
    P, N, U, J = [], [], [], []
    for i, x in enumerate(g):
        b, _, c = x.partition('@')
        if c and c != clase or b not in art and '~' not in b: continue
        if '~' in b and b not in telas: telas.append(b)
        k = z['j'] == i; P.append(z['p'][k] + np.array(corre.get(x, [0, 0, 0]))); N.append(z['n'][k]); U.append(z['u'][k]); J.append(np.full(k.sum(), len(hs) + telas.index(b) if '~' in b else hs.index(b)))
    p, n, u, j = (np.concatenate(x) for x in (P, N, U, J)); u = np.stack([u[:, 0], 1 - u[:, 1]], 1)
    p, n = (q[:, [0, 2, 1]] * [1, 1, -1] for q in (p, n)); p, n, u, j, t = soldar(p, n, u, j)
    bind = [mat4(art[h][1:]) for h in hs]; padre = [hs.index(art[h][0]) if art[h][0] else -1 for h in hs]
    lods = niveles(p, n, u, j[:, None], t, *o.get('lod', ((6000, 2400, 900), (.01, .03, .08))), chico=o.get('chico'), fijo=(hs.index('head'), .032) if 'head' in hs else None)[o.get('desde', 0):]
    us = np.unique(np.concatenate(lods)); re = np.zeros(len(p), np.uint32); re[us] = np.arange(len(us))
    G = np.eye(len(hs) + len(telas))[j[us]][:, :len(hs)]
    for i, b in enumerate(telas): k = j[us] == len(hs) + i; G[k] = pesos(b, p[us][k], hs)
    J4 = np.argsort(-G, 1)[:, :4]; W = np.take_along_axis(G, J4, 1); W /= W.sum(1, keepdims=True)
    guardar(nombre, p[us], n[us], u[us], J4, W, [re[l] for l in lods], hs, padre, bind, {}, dict(tex=d, clase='soldado'))


def armas(nombre, d, o):
    """Armas y brazos en primera persona (armas.py): un hueso por pieza, cada una en su propio espacio."""
    z = np.load(f'{VOL}/{d}/obra.npz'); g = [str(x) for x in z['g']]; corre = json.loads(str(z['corre'])); C = np.array([corre[x] for x in g], 'f4')
    p, n, u, j = z['p'] + C[z['j']], z['n'], z['u'], z['j']; u = np.stack([u[:, 0], 1 - u[:, 1]], 1)
    p, n = (q[:, [0, 2, 1]] * [1, 1, -1] for q in (p, n)); p, n, u, j, t = soldar(p, n, u, j, 1e5)
    J4 = np.zeros((len(p), 4), int); J4[:, 0] = j; W = np.zeros((len(p), 4)); W[:, 0] = 1
    lods = [t.ravel()]
    if o.get('lod'):             # niveles por pieza: así ningún triángulo mezcla dos huesos
        fr, er = o['lod']; Q = [niveles(p, n, u, j[:, None], x, [max(60, len(x) * f) for f in fr], er) for x in (t[j[t[:, 0]] == k] for k in range(len(g)))]; lods = [np.concatenate([q[i] for q in Q]) for i in range(len(fr) + 1)]
    guardar(nombre, p, n, u, J4, W, lods, g, [-1] * len(g), [np.eye(4) for _ in g], {}, dict(tex=d, clase='armas'))


def mat4(t): m = np.eye(4); m[:3, 3] = t; return m


def aislar(P, solo):
    """Uno de los vehículos de una pieza que trae varios: solo los huesos de `solo` (los que cuelguen de uno que se va quedan sueltos)."""
    k = [i for i, x in enumerate(P.huesos) if x in solo]; re = np.full(len(P.huesos), -1); re[k] = np.arange(len(k)); Q = Pieza.__new__(Pieza)
    v = np.isin(P.j[np.arange(len(P.j)), P.w.argmax(1)], k); t = P.t[v[P.t].all(1)]; ids = np.unique(t); nv = np.full(len(P.p), -1); nv[ids] = np.arange(len(ids))
    j = re[P.j[ids]]; w = np.where(j < 0, 0, P.w[ids]); Q.nombre, Q.base = P.nombre, P.base; Q.p, Q.n, Q.u, Q.j, Q.w, Q.t = P.p[ids], P.n[ids], P.u[ids], np.maximum(j, 0), w / w.sum(1, keepdims=True), nv[t]
    Q.huesos = [P.huesos[i] for i in k]; Q.padre = [int(re[P.padre[i]]) if P.padre[i] >= 0 else -1 for i in k]; Q.bind = [P.bind[i] for i in k]; Q.clips = {a: M[:, k] for a, M in P.clips.items()}; return Q


def vehiculo(nombre, pieza, o):
    P = pieza; h = P.huesos
    if 'solo' in o: P = aislar(P, o['solo']); h = P.huesos
    casco = [k for k, x in enumerate(h) if x in o['casco']]
    dom = P.j[np.arange(len(P.j)), P.w.argmax(1)]
    q = P.p[np.isin(dom, casco)]
    k = o['largo'] / (q[:, 2].max() - q[:, 2].min())
    y0 = 0 if o.get('vuela') and not o.get('apoyo') else P.p[:, 1].min() + o.get('apoyo', 0) / k      # apoyo: vuela, pero está modelado parado sobre sus ruedas
    c = [(q[:, 0].max() + q[:, 0].min()) / 2, y0, (q[:, 2].max() + q[:, 2].min()) / 2]
    G = np.diag([k, k, k, 1.]) @ np.block([[np.eye(3), -np.array(c)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]])
    p = P.p @ G[:3, :3].T + G[:3, 3]
    bind = [ortonormal(G @ b) for b in P.bind]
    clips = {a: np.stack([[ortonormal(G @ M[f, x]) for x in range(len(h))] for f in range(len(M))]) for a, M in P.clips.items() if a in o.get('clips', ('move',))}
    if o.get('recto'):               # huesos girados en reposo (los exportados desde glTF): se enderezan para que torre y caño giren sobre los ejes del juego
        C = [np.block([[b[:3, :3].T, np.zeros((3, 1))], [np.zeros((1, 3)), np.ones((1, 1))]]) for b in bind]
        bind = [b @ c for b, c in zip(bind, C)]; clips = {a: np.stack([[x @ c for x, c in zip(F, C)] for F in M]) for a, M in clips.items()}
    guardar(nombre, p, P.n, P.u, P.j, P.w, niveles(p, P.n, P.u, P.j, P.t, *o.get('lod', ((9000, 2600), (.02, .06))), poda=False, chico=(.16, .42)), h, P.padre, bind, clips,
            dict(tex=P.nombre, clase='vehiculo', caja=[p.min(0).round(3).tolist(), p.max(0).round(3).tolist()]))


def texturas(nombre, o):
    """color, normal (OpenGL) y orm: R emisión, G rugosidad, B metal."""
    d = f'{VOL}/{nombre}' if VOL else ''; T = o.get('lado', 1024); im = lambda f: Image.open(f'{d}/{f}.png') if os.path.exists(f'{d}/{f}.png') else None
    col = im('color') or im('base')
    if col is not None:
        nor, orm = im('normal') or Image.new('RGB', (64, 64), (128, 128, 255)), im('orm')
        rug, met = (orm.convert('RGB').getchannel('G'), orm.convert('RGB').getchannel('B')) if orm else (im('roughness').convert('L'), im('metallic').convert('L'))
        emi = im('emissive') or im('emision') or im('emit') or im('luz') or (orm.convert('RGB').getchannel('R') if orm and o.get('em_en_orm') else None)
    else:
        b = f'{MOD}/assets/modelos/{nombre}/gfx/models/units/{nombre}/{nombre}_'
        dds = lambda *f: Image.open(next(b + x + '.dds' for x in f if os.path.exists(b + x + '.dds')))
        col = dds('diffuse', 'diff'); nn = dds('normal').convert('RGBA'); sp = dds('specular', 'spec').convert('RGBA')
        x = np.asarray(nn.getchannel('G'), float) / 127.5 - 1; y = -(np.asarray(nn.getchannel('A'), float) / 127.5 - 1)
        z = np.sqrt(np.maximum(0, 1 - x * x - y * y)); nor = Image.fromarray(np.round((np.stack([x, y, z], 2) + 1) * 127.5).astype(np.uint8))
        liso = np.clip((np.asarray(sp.getchannel('A'), float) - 10) / 120, 0, 1); bri = np.asarray(sp.getchannel('G'), float)
        met = Image.fromarray(np.clip((bri - 30 - liso * 70) / 75 * 255, 0, 255).astype(np.uint8)); rug = Image.fromarray(((1 - liso) * 255).astype(np.uint8)); emi = None
    col = col.convert('RGB')
    if 'sat' in o: col = ImageEnhance.Color(col).enhance(o['sat'])          # el juego levanta los colores: los muy puros se bajan acá
    e = Image.new('L', col.size, 0) if emi is None else ImageChops.lighter(ImageChops.lighter(*emi.convert('RGB').split()[:2]), emi.convert('RGB').split()[2])
    if o.get('vetas'):              # hilos dorados finos (vetas del bioacero, guardas): brillan con el nivel de Bioacero
        a = np.asarray(col, float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        oro = np.clip((r - b - 55) / 50, 0, 1) * np.clip((r - g - 12) / 25, 0, 1) * np.clip((r - 70) / 50, 0, 1) * np.clip((g - b - 18) / 25, 0, 1)
        bl = np.asarray(Image.fromarray((oro * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(col.size[0] / 1024 * o['vetas'])), float) / 255
        fino = Image.fromarray((oro * np.clip((.62 - bl) / .2, 0, 1) * 128).astype(np.uint8)); e = ImageChops.lighter(e.convert('L'), fino)
    R = lambda i: i.resize((T, T), Image.LANCZOS) if i.size != (T, T) else i
    R(col).save(f'{OUT}/{nombre}_c.webp', quality=o.get('q', 84), method=6)
    R(nor.convert('RGB')).save(f'{OUT}/{nombre}_n.webp', quality=o.get('q_n', 88), method=6)
    T = o.get('lado_m', T); Image.merge('RGB', (R(e), R(rug), R(met))).save(f'{OUT}/{nombre}_m.webp', quality=84, method=6)
    print(f'  texturas {nombre}: {sum(os.path.getsize(f"{OUT}/{nombre}_{s}.webp") for s in "cnm") // 1024} KB, emisión máx {np.asarray(e).max()}')


os.makedirs(OUT, exist_ok=True)
cache, hechas = {}, set()
def pieza(n):
    if n not in cache: cache[n] = Pieza(n)
    return cache[n]
for nom, (pz, pref, o) in SOLDADOS.items():
    if not SOLO or pz in SOLO: soldado(nom, pieza(pz), pref, o)
for nom, (pz, o) in VEHICULOS.items():
    if not SOLO or pz in SOLO: vehiculo(nom, pieza(pz), o)
for nom, (d, c, art, o) in OBRAS.items():
    if not SOLO or d in SOLO: de_obra(nom, d, c, art, o); hechas.add(d)
for nom, (d, o) in ARMAS.items():
    if not SOLO or d in SOLO: armas(nom, d, o); hechas.add(d)
for n in [*cache, *sorted(hechas)]: texturas(n, TEXTURAS.get(n, {}))
