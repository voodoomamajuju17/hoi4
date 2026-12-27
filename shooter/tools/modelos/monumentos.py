"""Los monumentos de las capitales y las manzanas de ciudad del mod -> modelos del shooter.

Salen de assets/mundo_2100/ del mod: `monumentos/<FAC>_monumento` (uno por capital) y `manzanas/mundo_manzana_<estilo>_<nivel>_<variante>`.
  - Un monumento queda en metros, con el frente mirando al oeste (−X, por donde llega el que ataca) y sin la baldosa de abajo; lo que en la
    batalla se mueve o desaparece va en un hueso aparte (el agua, el disco, los barcos, el mecha, el dirigible).
  - Las ocho variantes de cada estilo de manzana van en un solo modelo, un hueso por variante, con las texturas juntas en una lámina de 4 × 2.

    python monumentos.py <raíz del mod> <carpeta de salida> [pieza ...]        (pip install bpy numpy Pillow meshoptimizer)
"""
import os, sys, tempfile
import bpy, numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); MOD, OUT, SOLO = sys.argv[1], sys.argv[2], sys.argv[3:]
__file__ = os.path.join(AQUI, 'convertir.py')          # de acá salen guardar() y niveles()
sys.argv = [__file__, MOD, OUT]; exec(open(__file__, encoding='utf-8').read().split('\nos.makedirs(OUT')[0])

en = lambda v, a, b: a <= v <= b
celeste = lambda k: k[2] > 165 and k[2] > k[0] + 24
# pieza: escala, hacia dónde mira en el .blend, y a qué hueso va cada parte suelta: f(mín, máx, color, grupo) -> nombre o None
MONUMENTOS = {
    'EFE': (.46, '-y', lambda a, b, k, g: 'agua' if celeste(k) else 'corona' if g.startswith('Corona') else None),
    'NAS': (.42, '+y', lambda a, b, k, g: 'disco' if a[2] > 84.5 and not (a[2] < 86 and b[2] < 100 and b[0] < -4 and a[0] > -12) else None),
    'FCU': (.46, '-y', lambda a, b, k, g: 'agua' if b[2] - a[2] < 1 and b[0] - a[0] > 80 and en(a[2], 3.4, 4.6) else None),
    'HSN': (.5, '-y', lambda a, b, k, g: f'barco{int(((np.degrees(np.arctan2((a[1] + b[1]) / 2, (a[0] + b[0]) / 2)) + 360) % 360) // 45)}' if np.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > 57 and b[0] - a[0] < 75 else None),
    'ZJP': (.46, '-y', lambda a, b, k, g: 'mecha' if a[0] > -27 and b[0] < 27 and a[1] > -19 and b[1] < 17 and b[2] > 4 and b[2] < 110 and b[2] - a[2] > 1 else None),
    'SHD': (.5, '+y', lambda a, b, k, g: 'agua' if k[2] > 170 and k[2] > k[0] + 24 and b[0] - a[0] < 6 else None),
    'APF': (.44, '-y', lambda a, b, k, g: None),
    'NRE': (.42, '+y', lambda a, b, k, g: None),
    'ASC': (.46, '-y', lambda a, b, k, g: 'nucleo' if k[0] > 170 and k[1] < 90 and a[2] > 18 and en(a[0], -20, 20) and en(b[0], -20, 20) else None),
    'ZAL': (.46, '+y', lambda a, b, k, g: 'dirigible' if a[2] > 116 and a[0] > 48 and not (a[0] > 96 and b[0] < 101 and b[2] - a[2] > 12 and b[0] - a[0] < 3) else None),
}
ESTILOS = ('asiatica', 'francesa', 'occidental', 'periferia'); VARIANTES = [f'{n}_{v}' for n in (1, 2, 3, 4) for v in (1, 2)]
GIRO = {'-y': np.array([[0, -1.], [1, 0]]), '+y': np.array([[0, 1.], [-1, 0]])}      # (x, z) del juego: el frente termina en −X


def abrir(d, n):
    """Triángulos sueltos de la malla (con el espesor y los modificadores ya aplicados) y las cuatro texturas."""
    bpy.ops.wm.open_mainfile(filepath=f'{MOD}/assets/mundo_2100/{d}/{n}/{n}.blend', load_ui=False, use_scripts=False)
    o = bpy.data.objects[n]; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); W = np.array(o.matrix_world)
    def lista(col, campo, k, tipo='f4'): a = np.empty(len(col) * k, tipo); col.foreach_get(campo, a); return a.reshape(-1, k) if k > 1 else a
    P = lista(me.vertices, 'co', 3) @ W[:3, :3].T + W[:3, 3]; V = lista(me.loops, 'vertex_index', 1, 'i4'); N = lista(me.corner_normals, 'vector', 3) @ np.linalg.inv(W[:3, :3])
    U = lista(me.uv_layers.active.data, 'uv', 2); T = lista(me.loop_triangles, 'loops', 3, 'i4').ravel(); nom = [g.name for g in o.vertex_groups]
    G = np.array([max(v.groups, key=lambda e: e.weight).group if len(v.groups) else -1 for v in me.vertices])
    tmp = tempfile.mkdtemp(); im = {}
    for i in bpy.data.images:
        if i.size[0] > 1:
            f = f'{tmp}/{i.name}'; i.filepath_raw = f; i.file_format = 'PNG'; i.save(); im[i.name[len(n) + 1:-4]] = Image.open(f).convert('RGB').copy()
    return P[V][T], N[T], U[T], G[V][T], nom, im


def sueltas(p):
    """Número de parte suelta de cada triángulo."""
    _, w = np.unique(np.round(p * 50).astype(np.int64), axis=0, return_inverse=True); T = w.ravel().reshape(-1, 3); r = np.arange(T.max() + 1)
    while True:
        m = r[T].min(1); r2 = r.copy()
        for i in range(3): np.minimum.at(r2, T[:, i], m)
        r2 = r2[r2]
        if (r2 == r).all(): return r[T[:, 0]]
        r = r2


def sacar(nombre, p, n, u, j, huesos, tex, clase, **mas):
    p, n = (q[:, [0, 2, 1]] * [1, 1, -1] for q in (p, n)); u = np.stack([u[:, 0], 1 - u[:, 1]], 1)
    if 'giro' in mas:
        R = mas.pop('giro')
        for q in (p, n): q[:, [0, 2]] = q[:, [0, 2]] @ R.T
    p, n, u, j, t = soldar(p, n, u, j, 2e3); a, b, c = (p[t[:, i]] for i in range(3)); t = t[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-8]
    J = np.zeros((len(p), 4), int); J[:, 0] = j; W = np.zeros((len(p), 4)); W[:, 0] = 1
    guardar(nombre, p, n, u, J, W, [t.ravel()], huesos, [-1] * len(huesos), [np.eye(4)] * len(huesos), {}, dict(tex=tex, clase=clase, **mas))


def laminas(nombre, im, q=88):
    im['color'].save(f'{OUT}/{nombre}_c.webp', quality=q, method=6); im['normal'].save(f'{OUT}/{nombre}_n.webp', quality=88, method=6)
    g = lambda k: im[k].getchannel(0); Image.merge('RGB', (Image.new('L', im['color'].size, 0), g('roughness'), g('metallic'))).save(f'{OUT}/{nombre}_m.webp', quality=84, method=6)
    print(f'  texturas {nombre}: {sum(os.path.getsize(f"{OUT}/{nombre}_{s}.webp") for s in "cnm") // 1024} KB')


os.makedirs(OUT, exist_ok=True)
for F, (k, frente, parte) in MONUMENTOS.items():
    if SOLO and F not in SOLO: continue
    n = f'{F}_monumento'; p, nn, u, g, nom, im = abrir('monumentos', n); c = sueltas(p); q = p.reshape(-1, 3, 3); uc = u.reshape(-1, 3, 2).mean(1)
    px = np.asarray(im['color'], float); H, L = px.shape[:2]; col = px[np.clip(((1 - uc[:, 1]) * H).astype(int), 0, H - 1), np.clip((uc[:, 0] * L).astype(int), 0, L - 1)]
    huesos, j, queda = ['fijo'], np.zeros(len(q), int), np.ones(len(q), bool); gt = g[::3]
    for i in np.unique(c):
        m = c == i; a, b = q[m].reshape(-1, 3).min(0), q[m].reshape(-1, 3).max(0)
        if b[0] - a[0] > 299 and b[1] - a[1] > 299 and m.sum() < 14: queda[m] = False; continue                # la baldosa del suelo
        h = parte(a, b, col[m].mean(0), nom[np.bincount(gt[m]).argmax()])
        if h:
            if h not in huesos: huesos.append(h)
            j[m] = huesos.index(h)
    r = np.repeat(queda, 3); print(F, {h: int(((j == i) & queda).sum()) for i, h in enumerate(huesos)})
    sacar(n, p[r] * k, nn[r], u[r], np.repeat(j, 3)[r], huesos, n, 'monumento', giro=GIRO[frente]); laminas(n, im)
for e in ESTILOS:
    if SOLO and e not in SOLO: continue
    X, L = [], {}
    for i, v in enumerate(VARIANTES):
        p, nn, u, g, nom, im = abrir('manzanas', f'mundo_manzana_{e}_{v}'); a, b = i % 4, i // 4; T = im['color'].size[0]
        X.append((p, nn, np.stack([(u[:, 0] + a) / 4, (u[:, 1] + 1 - b) / 2], 1), np.full(len(p), i)))
        for k in ('color', 'normal', 'roughness', 'metallic'): L.setdefault(k, Image.new('RGB', (T * 4, T * 2))).paste(im[k].resize((T, T)), (a * T, b * T))
    p, nn, u, j = (np.concatenate(x) for x in zip(*X)); sacar(f'manzana_{e}', p, nn, u, j, ['v' + v for v in VARIANTES], f'manzana_{e}', 'manzana'); laminas(f'manzana_{e}', L, 90)
