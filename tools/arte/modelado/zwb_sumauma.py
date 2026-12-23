"""Fortaleza Sumaúma (ZWB), según arte/referencias/fortaleza_ZWB.png."""
from comun import *

MATS = {"corteza": dict(c=(112, 84, 58), c2=(78, 58, 42), cm=.9, cu=.5, cb=.2, r=.9, g=.35, s=1.1, fi=(150, 120, 88), mu=.45), "corteza2": dict(c=(86, 64, 46), r=.92, g=.3, s=1.2, fi=(130, 104, 78), mu=.6),
        "amarillo": dict(c=(204, 140, 34), r=.55, me=.1, g=1., s=1.2, ox=.62, pan=1.4, mu=.22), "hierro": dict(c=(98, 66, 44), r=.7, me=.4, g=.8, s=1.2, ox=.8, pan=1.4, mu=.2),
        "acero": dict(c=(70, 58, 48), r=.6, me=.5, g=.6, s=1.2, ox=.6), "oro": dict(c=(150, 100, 44), r=.55, me=.4, g=.6, s=1.2, ox=.5),
        "madera": dict(c=(128, 88, 52), r=.9, g=.4, s=1.1, mu=.2), "techo": dict(c=(58, 78, 44), r=.95, g=.1, s=.9), "lona": dict(c=(66, 84, 48), r=.95, g=0., s=1.),
        "hoja": dict(c=(66, 92, 40), c2=(104, 120, 54), cm=1.4, cu=.4, cb=.15, r=.8, g=0., s=.35), "hoja2": dict(c=(44, 68, 32), c2=(74, 96, 42), cm=1.4, cu=.4, cb=.15, r=.85, g=0., s=.4),
        "liana": dict(c=(82, 104, 46), c2=(60, 74, 36), cm=1.2, cu=.5, cb=.2, r=.95, g=0., s=.4), "caucho": dict(c=(34, 32, 32), r=.6, g=.2, s=1.), "tierra": dict(c=(122, 86, 54), r=.98, g=0., s=.6),
        "goma": dict(c=(60, 50, 42), r=.65, me=.45, g=.5, s=1.4, ox=.45, fi=(120, 104, 86)), "tubo": dict(c=(60, 56, 50), r=.5, me=.6, g=.5, s=1., ox=.4)}
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
OR = Oruga(1.15, 5, 5, 1.5)
RP = 12.0
PATAS = {"FR": 34, "FL": -34, "MR": 92, "ML": -92, "RR": 148, "RL": -148}
_pie = lambda g: V([RP * math.sin(math.radians(g)), RP * math.cos(math.radians(g)), 0])
_giro = {k: -g * .22 if abs(g) < 90 else (-g * .12 if abs(g) < 100 else 0) for k, g in PATAS.items()}
PIE = {k: mat(rot("z", _giro[k]), _pie(g)) for k, g in PATAS.items()}
ORUGAS = {f"{k}{s}": PIE[k] @ mat(None, (1.25 if s == "a" else -1.25, -.9, 0)) for k in PATAS for s in "ab"}
RNG = np.random.default_rng(11)


def catmull(pts, n):
    P = V(pts, dtype=float)
    P = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    out = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n
            a, b, c, d = P[i - 1:i + 3]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return V([*out, P[-2]])


def rama(o, pts, r, m="corteza", n=9, div=3, surco=.13, sem=0):
    """Rama o raíz: puntos con radio (x, y, z, radio) suavizados, sección con surcos."""
    q = catmull([[*p, a] for p, a in zip(pts, r)], div)
    v, f = [], []
    ant = None
    for i, p in enumerate(q):
        d = q[min(i + 1, len(q) - 1)][:3] - q[max(i - 1, 0)][:3]
        d /= np.linalg.norm(d)
        a = np.cross(Z if ant is None and abs(d[2]) < .9 else X, d) if ant is None else ant - d * (ant @ d)
        a /= np.linalg.norm(a)
        ant = a
        b = np.cross(d, a)
        for k in range(n):
            w = 2 * math.pi * k / n
            rr = p[3] * (1 + surco * math.sin(3 * w + sem + i * .35) + surco * .7 * math.cos(5 * w + 2 * sem - i * .2) + surco * .5 * math.sin(i * 1.9 + k * 2.3 + sem))
            v.append(p[:3] + rr * (math.cos(w) * a + math.sin(w) * b))
    for i in range(len(q) - 1):
        for k in range(n):
            j = (k + 1) % n
            f.append((i * n + k, i * n + j, (i + 1) * n + j, (i + 1) * n + k))
    f.append(tuple((len(q) - 1) * n + k for k in range(n)))
    o.malla(v, f, m)
    return q


def copa(o, juego, hueso, hojas=82, sem=1):
    """Masa de follaje de radio 1 (aplastada): núcleo oscuro y hojas en racimo, de dos caras."""
    o.en(juego, hueso)
    g = np.random.default_rng(sem)
    o.torno((0, 0, 0), [(.3, -.36), (.72, -.2), (.82, .05), (.6, .32), (.2, .46)], "hoja2", "z", 9)
    for k in range(hojas):
        z = 1 - 1.55 * (k + .5) / hojas
        a = k * 2.39996
        r = math.sqrt(max(0, 1 - z * z))
        d = V([r * math.cos(a), r * math.sin(a), z])
        c = d * V([.86, .86, .5]) * g.uniform(.86, 1.08)
        n = d + g.normal(0, .3, 3)
        n /= np.linalg.norm(n)
        u = np.cross(n, g.normal(0, 1, 3)); u /= np.linalg.norm(u)
        w = np.cross(n, u)
        l, b = g.uniform(.2, .33), g.uniform(.1, .17)
        P = [c - u * l, c - w * b - n * .05, c + u * l, c + w * b - n * .05, c + n * .07]
        f = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
        o.malla(P, f, "hoja" if g.random() < .65 else "hoja2")
        o.malla([p - n * .02 for p in P], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)], "hoja2")


def fleco(o):
    """Cortina de musgo colgante (1 m de ancho, 1 de alto)."""
    o.en("fleco", "hull")
    g = np.random.default_rng(5)
    for k in range(5):
        x, L, w = -.42 + .21 * k, g.uniform(.45, 1.), g.uniform(.09, .14)
        y = g.uniform(-.1, .1)
        P = [(x - w, y, .06), (x + w, y, .06), (x + w * .8, y + .07, -L * .45), (x - w * .7, y + .07, -L * .4), (x + .02, y, -L)]
        o.malla(P, [(0, 3, 2, 1), (3, 4, 2)], "liana"); o.malla([V(p) - [0, .02, 0] for p in P], [(0, 1, 2, 3), (3, 2, 4)], "liana")


def pata(o):
    """Raíz blindada: sale del tronco (origen) hacia +Y y baja hasta el pie, a RP metros."""
    o.en("pata", "hull")
    pts = [(0, 1.0, 10.8), (.1, 3.6, 10.6), (.25, 6.2, 9.4), (.1, 8.6, 6.6), (0, 10.4, 3.9), (0, 11.6, 2.5)]
    rama(o, pts, [2.1, 1.75, 1.5, 1.3, 1.1, .9], n=10, sem=1)
    rama(o, [(-.9, 1.4, 8.6), (-1.5, 4.2, 8.2), (-1.3, 6.8, 6.2), (-.9, 8.8, 3.8), (-.7, 10.2, 2.2)], [1.0, .8, .62, .5, .3], "corteza2", n=7, sem=3)
    rama(o, [(1.0, 1.4, 8.2), (1.6, 4.0, 7.2), (1.4, 6.6, 5.0), (1.0, 8.8, 3.0), (.8, 10.0, 2.0)], [.9, .7, .55, .4, .28], "corteza2", n=7, sem=5)
    # chapas de topadora encima de la raíz
    c = catmull(pts, 6)
    for i, (a, b, w, m) in enumerate(((9, 13, 2.5, "hierro"), (13, 18, 2.7, "amarillo"), (18, 23, 2.6, "amarillo"), (23, 28, 2.5, "hierro"))):
        p, q = c[a], c[min(b, len(c) - 1)]
        d = (q - p) / np.linalg.norm(q - p)
        n = np.cross(X, d); n /= np.linalg.norm(n)
        n = n if n[2] > 0 else -n
        ha, hb = 1.55 - .12 * i, 1.45 - .12 * i
        q = q - d * .1
        A, B = p + n * ha, q + n * hb
        s = X * w * .3
        t = X * w * .56
        o.chapa([A - s, B - s, B + s, A + s] if np.cross(B - A, s) @ n < 0 else [A + s, B + s, B - s, A - s], m, e=.2, ch=.08, junta=.03)
        for k in (1, -1):
            Q = [A + s * k, B + s * k, B + t * k - n * .95, A + t * k - n * .95]
            nn = np.cross(Q[1] - Q[0], Q[3] - Q[0])
            o.chapa(Q if nn[0] * k > 0 else Q[::-1], "amarillo" if (i + (k > 0)) % 2 else "hierro", e=.16, ch=.06, junta=.03)
        for k in (-.8, .8):
            for u in (.12, .88):
                o.bulon(A * (1 - u) + B * u + s * k + n * .2, n, "acero", .11, .1)
    # pistones y mangueras
    for s in (-1, 1):
        o.tubo([(s * 1.2, 6.4, 9.6), (s * 1.35, 8.8, 6.2)], .26, "amarillo", 8); o.tubo([(s * 1.3, 8.6, 6.4), (s * 1.3, 10.9, 3.2)], .15, "claro", 7)
        o.cil((s * 1.2, 6.4, 9.6), .34, .5, "acero", "x", 9)
    o.tubo([(-1.7, 2.6, 9.8), (-2.2, 5.4, 7.6), (-2.0, 7.8, 5.6), (-1.7, 10.4, 2.8)], .2, "caucho", 7)
    o.tubo([(1.8, 2.6, 9.4), (2.4, 5.0, 6.4), (2.0, 7.4, 4.0), (1.5, 10.2, 2.4)], .16, "caucho", 7)


def pie(o):
    """Pie: caja con dos orugas chicas y hoja topadora dentada. Origen en el piso, frente +Y."""
    o.en("pie", "hull")
    o.caja((0, -.9, 2.0), (1.0, 3.8, 1.3), "acero", b=.15)
    for s in (-1, 1):
        o.caja((s * 1.25, -.9, 1.35), (.5, 3.0, .7), "acero", b=.1)
        for y in (-.9 - OR.recta / 2, -.9 + OR.recta / 2):
            o.cil((s * 1.25, y, OR.zc), OR.R - .2, 1.25, "acero", "x", 14, b=.08)
            o.cil((s * 1.92, y, OR.zc), .4, .14, "amarillo", "x", 10, b=.04)
        for y in (-2.1, -1.3, -.5, .3):
            o.cil((s * 1.62, y, .62), .36, .5, "acero", "x", 9, b=.05)
        o.caja((s * 1.25, -.9, 2.68), (1.7, 3.9, .16), "hierro", b=.05)
        o.caja((s * 2.1, .5, 1.5), (.3, 3.2, .55), "amarillo", b=.08)
        o.tubo([(s * .9, .1, 2.6), (s * .9, 1.9, 1.9)], .17, "claro", 7)
    o.caja((0, -.9, 3.0), (2.4, 2.6, .9), "amarillo", b=.25, afina=(.8, .75))
    # hoja curva
    perf = [(2.75, .12), (2.35, .5), (2.2, 1.1), (2.3, 1.75), (2.7, 2.35)]
    W = 2.75
    sec = lambda x, d: [V([x, y + d, z]) for y, z in perf]
    xs = np.linspace(-W, W, 5)
    for a, b, m in zip(xs, xs[1:], ("hierro", "acero", "hierro", "acero")):
        A, B, C, D = sec(a, .12), sec(b, .12), sec(a, -.1), sec(b, -.1)
        k = len(perf)
        o.malla(A + B + C + D, [(i, i + 1, k + i + 1, k + i)[::-1] for i in range(k - 1)] + [(2 * k + i, 3 * k + i, 3 * k + i + 1, 2 * k + i + 1)[::-1] for i in range(k - 1)] + [(k - 1, 2 * k - 1, 4 * k - 1, 3 * k - 1)[::-1]], "hierro")
        o.caja(((a + b) / 2, 2.1, 1.2), (.16, .3, 2.0), "acero")
    for s in (1, -1):
        p = [V([s * W, y + e, z]) for e in (.75,) for y, z in perf[1:4]]
        o.losa([(1.95, .15), (3.1, .1), (3.0, 1.2), (2.9, 2.3), (2.1, 2.3)], s * W - .08, s * W + .08, "amarillo", ch=.03)
    o.caja((0, 2.68, 2.42), (5.5, .3, .24), "amarillo", b=.05)
    for k in range(11):
        o.caja((-2.55 + k * .51, 2.98, .16), (.3, .62, .2), "acero", afina=(.7, .55))


def tronco(o):
    o.en("tronco", "hull")
    rama(o, [(0, 0, 4.6), (0, 0, 7.0), (.1, 0, 10.0), (0, -.1, 13.5), (-.1, -.1, 17.0), (0, 0, 20.4)], [2.6, 3.7, 3.5, 2.7, 2.2, 1.5], n=18, surco=.1)
    # tablas de raíz pegadas al tronco
    for k in range(9):
        a = 2 * math.pi * k / 9 + .2
        d = V([math.sin(a), math.cos(a), 0])
        rama(o, [d * 2.0 + Z * 14.5, d * 2.9 + Z * 11.0, d * 3.6 + Z * 8.0, d * 3.3 + Z * 5.2, d * 2.2 + Z * 3.4], [.3, .6, .75, .55, .15], "corteza2" if k % 2 else "corteza", n=6, div=2, sem=k)
    # chapas remendadas en el tronco
    def chapon(g, z, w, h, r0, r1, m, gris=4):
        a = math.radians(g)
        n = V([math.sin(a), math.cos(a), 0]); u = V([math.cos(a), -math.sin(a), 0]) * -1
        o.chapa([n * r0 + u * w / 2 + Z * z, n * r0 - u * w / 2 + Z * z, n * r1 - u * w / 2 * .92 + Z * (z + h), n * r1 + u * w / 2 * .92 + Z * (z + h)][::1] if np.cross(-u, Z) @ n > 0 else
                [n * r0 - u * w / 2 + Z * z, n * r0 + u * w / 2 + Z * z, n * r1 + u * w / 2 * .92 + Z * (z + h), n * r1 - u * w / 2 * .92 + Z * (z + h)], m, e=.22, ch=.07, junta=.02)
        for s in (-1, 1):
            for q, r in ((z + .2, r0), (z + h - .2, r1)):
                o.bulon(n * (r + .22) + u * s * w * .4 + Z * q, n, "acero", .1, .09)
    for g, z, w, h, r0, r1, m in ((0, 11.4, 2.3, 1.9, 3.55, 3.1, "amarillo"), (36, 11.0, 1.9, 2.2, 3.7, 3.15, "hierro"), (-36, 11.2, 1.9, 2.0, 3.65, 3.1, "amarillo"), (74, 11.4, 2.0, 1.8, 3.6, 3.1, "amarillo"), (-74, 10.8, 2.0, 2.3, 3.75, 3.15, "hierro"),
                                  (4, 13.5, 1.9, 1.8, 3.0, 2.65, "amarillo"), (44, 13.4, 1.7, 1.6, 3.0, 2.7, "amarillo"), (-40, 13.4, 1.6, 1.8, 3.0, 2.65, "hierro"), (120, 11.0, 2.0, 2.4, 3.7, 3.1, "amarillo"), (-120, 11.4, 2.0, 2.0, 3.6, 3.1, "hierro"), (165, 11.2, 2.2, 2.2, 3.7, 3.1, "amarillo"), (-160, 13.4, 1.8, 1.8, 3.0, 2.6, "amarillo")):
        chapon(g, z, w, h, r0, r1, m)
    # caldera del frente
    o.torno((0, 3.3, 6.0), [(1.0, -.6), (1.55, 0), (1.55, .3), (1.45, .35), (1.45, 1.8), (1.55, 1.85), (1.55, 2.1), (1.45, 2.15), (1.45, 3.6), (1.55, 3.65), (1.55, 3.95), (1.0, 4.3)], "hierro", "z", 18)
    o.torno((0, 3.3, 6.0), [(1.58, 3.7), (1.58, 3.9)], "amarillo", "z", 18, tapas=False)
    o.caja((0, 4.72, 7.0), (.95, .14, 1.7), "acero", b=.05); o.caja((0, 4.8, 7.4), (.5, .08, .35), "luz")
    escalera(o, (0, 4.7, 3.4), (0, 4.8, 5.9), X, "madera", w=.8)
    o.caja((0, 4.4, 5.6), (2.2, 1.0, .14), "madera"); baranda(o, [(-1.05, 4.0, 5.7), (-1.05, 4.9, 5.7), (1.05, 4.9, 5.7), (1.05, 4.0, 5.7)], "oro", h=.6, paso=1.)
    colgante(o, (-2.6, 3.0, 11.6), 1.6, 3.0, V([-.65, .76, 0]), "lona", "madera", jiron=.3)
    for x0, s in ((2.1, 1), (-2.3, -1)):
        o.tubo([(x0, 2.6, 12.4), (x0 + s * .9, 3.5, 10.6), (x0 + s * .4, 3.8, 8.0), (x0 + s * 1.0, 3.6, 6.0), (x0 + s * 2.4, 4.4, 5.0)], .24, "caucho", 7)
        o.tubo([(x0, -2.4, 13.0), (x0 + s * 1.2, -3.2, 10.0), (x0 + s * .8, -3.9, 7.0)], .2, "caucho", 6)
    o.torno((2.7, -2.7, 12.0), [(.35, 0), (.35, 5.0), (.45, 5.0), (.45, 5.3), (.3, 5.3)], "hierro", "z", 10); o.torno((1.9, -3.2, 12.0), [(.28, 0), (.28, 4.0), (.36, 4.0), (.36, 4.3), (.22, 4.3)], "hierro", "z", 10)


def plataforma(o, x, y, z, r, m="madera"):
    o.torno((x, y, z), [(r * .7, -.35), (r, -.12), (r, .08)], m, "z", 12)
    o.torno((x, y, z), [(r * 1.03, -.14), (r * 1.03, .1)], "oro", "z", 12, tapas=False)
    baranda(o, [(x + r * .97 * math.cos(a), y + r * .97 * math.sin(a), z + .08) for a in np.linspace(0, 2 * math.pi, 13)], "madera", h=.7, paso=2, r=.045)


def choza(o, x, y, z, w, l, h, g=0):
    o.mover(mat(rot("z", g), (x, y, z)))
    o.caja((0, 0, h / 2), (w, l, h), "madera", b=.05)
    for s in (1, -1):
        o.caja((0, s * l / 2, h * .62), (w * .6, .08, h * .32), "negro"); o.caja((s * w / 2, 0, h * .62), (.08, l * .55, h * .32), "negro")
    o.malla([(-w * .72, -l * .72, h * .92), (w * .72, -l * .72, h * .92), (w * .72, l * .72, h * .92), (-w * .72, l * .72, h * .92), (0, -l * .2, h * 1.55), (0, l * .2, h * 1.55)], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (3, 2, 1, 0)], "techo")
    o.volver()


# ramas: (hueso, puntos, radios, material)
RAMAS = [("rama_R", [(1.2, .3, 13.6), (4.4, 1.4, 15.6), (8.0, 2.8, 16.2), (11.2, 4.2, 17.2), (13.2, 5.0, 17.2)], [1.6, 1.2, .95, .75, .5]),
         ("rama_L", [(-1.2, .3, 13.4), (-4.6, 1.2, 15.0), (-8.0, 2.4, 16.0), (-11.0, 3.8, 16.9), (-13.0, 4.6, 16.9)], [1.6, 1.2, .95, .75, .5]),
         ("rama_A", [(.6, -1.0, 15.6), (2.6, -4.0, 17.8), (4.4, -7.4, 18.6), (5.8, -10.4, 19.4)], [1.4, 1.0, .75, .4]),
         ("rama_A", [(-.6, -1.0, 15.0), (-3.2, -4.0, 17.0), (-5.4, -7.0, 17.8), (-7.6, -9.4, 18.8)], [1.3, .95, .7, .4]),
         ("rama_A", [(.5, .4, 17.0), (3.0, .2, 19.8), (6.0, -.8, 21.2), (8.6, -1.6, 21.6)], [1.1, .8, .6, .35]), ("rama_A", [(-.5, .4, 17.4), (-3.0, .6, 20.0), (-5.8, .2, 21.4), (-8.4, -.6, 21.6)], [1.1, .8, .6, .35]),
         ("rama_A", [(0, -.6, 18.6), (.3, -3.0, 21.0), (.2, -5.6, 22.2)], [.9, .65, .4]),
         ("hull", [(2.0, 1.4, 10.4), (4.6, 3.0, 11.0), (6.4, 4.4, 11.6)], [.9, .75, .6]), ("hull", [(-2.0, 1.4, 10.4), (-4.6, 3.0, 11.0), (-6.4, 4.4, 11.6)], [.9, .75, .6]),
         ("hull", [(-2.4, -.4, 11.6), (-5.0, -.6, 12.8), (-6.6, -.8, 14.2)], [.8, .65, .5]), ("rama_R", [(7.0, 2.4, 16.1), (7.8, .4, 17.6), (9.0, -1.6, 18.6)], [.6, .5, .3]), ("rama_L", [(-7.0, 2.1, 15.8), (-7.8, 0, 17.0), (-9.4, -1.8, 17.6)], [.6, .5, .3])]
COPAS = [("rama_R", 9.0, -1.8, 19.2, 3.2, 20), ("rama_R", 10.6, 1.4, 18.6, 2.3, 80), ("rama_R", 6.4, 4.6, 17.5, 1.7, 140), ("rama_L", -9.6, -2.0, 18.3, 3.1, 50), ("rama_L", -10.4, 1.0, 18.0, 2.2, 200), ("rama_L", -6.4, 4.2, 17.0, 1.7, 10),
         ("rama_A", 6.0, -10.6, 20.0, 3.2, 90), ("rama_A", -7.8, -9.6, 19.4, 3.2, 130), ("rama_A", 8.8, -1.8, 22.3, 3.0, 170), ("rama_A", 5.4, -.4, 22.4, 2.7, 33), ("rama_A", -8.6, -.8, 22.3, 3.0, 220), ("rama_A", -5.2, .4, 22.5, 2.7, 65),
         ("rama_A", .2, -5.8, 23.2, 3.2, 110), ("rama_A", 3.4, -6.4, 20.0, 2.4, 250), ("rama_A", -3.6, -5.8, 19.4, 2.4, 300), ("rama_A", 3.2, -2.8, 23.2, 2.4, 15), ("rama_A", -3.4, -2.8, 23.2, 2.4, 75),
         ("hull", 7.0, -7.0, 8.8, 1.8, 40), ("hull", -7.0, -7.0, 8.8, 1.8, 95), ("hull", 7.4, 1.4, 9.8, 1.6, 140), ("hull", 4.4, 6.0, 9.9, 1.4, 180), ("hull", -4.4, 6.0, 9.9, 1.4, 260), ("hull", -7.0, -1.4, 14.4, 1.7, 5)]
GR = Bateria("torre", "torre", "canon", [("R", 12.0, 4.6, 18.45, -34, 1.0), ("L", -11.8, 4.2, 18.15, 34, 1.0)], (0, 1.6, .95), (0, 7.8, .95), retro=.6, amp=12, padre={"R": "rama_R", "L": "rama_L"})
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.6, 4.6, 12.5, -28, 1.05), ("B", -6.6, 4.6, 12.5, 28, 1.05), ("C", 0, 3.4, 10.4, 8, .95), ("D", 6.4, -1.4, 13.2, -95, .9)], (0, 1, .54), (0, 4.0, .54), amp=18)


def follaje(o):
    for i, (h, p, r) in enumerate(RAMAS):
        o.en("ramas", h)
        rama(o, p, r, "corteza" if i % 3 else "corteza2", n=9 if r[0] > 1 else 7, sem=i)
    copa(o, "copa", "@", sem=1); copa(o, "copa2", "@", sem=8)
    o.copias["copa"], o.copias["copa2"] = [], []
    for i, (h, x, y, z, e, g) in enumerate(COPAS):
        o.copias["copa2" if i % 2 else "copa"].append((mat(rot("z", g) @ np.diag([1.12, 1.12, .74]) * e, (x, y, z)), lambda _, h=h: h))
    fleco(o)
    o.copias["fleco"] = []
    g = np.random.default_rng(3)
    def cuelga(h, x, y, z, w, l):
        o.copias["fleco"].append((mat(rot("z", g.uniform(0, 180)) @ np.diag([w, w, l]), (x, y, z)), lambda _, h=h: h))
    for h, x, y, z, e, _ in COPAS:
        for k in range(4 if e > 2 else 2):
            a = g.uniform(0, 2 * math.pi)
            cuelga(h, x + .7 * e * math.cos(a), y + .7 * e * math.sin(a), z - .16 * e, g.uniform(.9, 1.5), g.uniform(1.4, 3.6))
    for h, p, r in RAMAS:
        q = catmull(p, 3)
        for k in range(2, len(q) - 1, 2):
            cuelga(h, *(q[k] - [0, 0, r[min(k // 3, len(r) - 1)] * .7]), g.uniform(.9, 1.4), g.uniform(1.4, 3.4))
    for k, a in PATAS.items():
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        for d, z in ((3.6, 9.0), (6.0, 7.9), (8.2, 5.8)):
            for lado in (-1.4, 1.4):
                cuelga("hull", d * s + lado * c, d * c - lado * s, z, g.uniform(1., 1.6), g.uniform(1.4, 3.0))
    for k in range(8):
        a = 2 * math.pi * k / 8
        cuelga("hull", 2.8 * math.cos(a), 2.8 * math.sin(a), 5.0, 1.6, g.uniform(1.4, 2.8))


def obras(o):
    """Plataformas, chozas, torre de vigía y cables."""
    for h, x, y, z, r in (("rama_R", 12.0, 4.6, 18.3, 2.3), ("rama_L", -11.8, 4.2, 18.0, 2.3), ("hull", 6.6, 4.6, 12.35, 1.6), ("hull", -6.6, 4.6, 12.35, 1.6), ("hull", 0, 3.4, 10.3, 1.7), ("rama_R", 6.2, 2.2, 17.2, 1.7), ("rama_L", -6.0, 1.9, 16.5, 1.7), ("hull", 6.4, -1.4, 13.0, 1.5)):
        o.en("obras", h)
        plataforma(o, x, y, z, r)
        if h == "hull" and r < 1.65 and z < 13:
            o.torno((x, y, z), [(.9, -1.6), (1.35, -.8), (1.4, -.3)], "hierro", "z", 12)
    o.en("obras", "rama_R"); choza(o, 6.2, 2.0, 17.3, 1.9, 1.6, 1.4, 20)
    o.en("obras", "rama_L"); choza(o, -6.0, 1.7, 16.6, 2.0, 1.7, 1.5, -20)
    o.en("obras", "hull")
    choza(o, -3.0, 2.4, 13.6, 2.0, 1.8, 1.5, 40); choza(o, 3.0, 2.2, 14.6, 1.8, 1.6, 1.4, -40)
    o.caja((-3.0, 2.4, 13.5), (3.0, 2.8, .16), "madera", r=None); o.caja((3.0, 2.2, 14.5), (2.8, 2.6, .16), "madera")
    # vigía
    o.torno((0, 0, 20.0), [(1.3, 0), (1.0, 2.8), (1.2, 3.2)], "corteza", "z", 10)
    for a in range(4):
        d = rot("z", 90 * a + 45) @ X
        o.tubo([d * .9 + Z * 21.0, d * 1.6 + Z * 23.4], .11, "madera", 5)
    o.caja((0, 0, 23.4), (3.6, 3.6, .2), "madera", b=.05)
    baranda(o, [(-1.7, -1.7, 23.5), (1.7, -1.7, 23.5), (1.7, 1.7, 23.5), (-1.7, 1.7, 23.5), (-1.7, -1.7, 23.5)], "madera", h=.75, paso=1.2, r=.05)
    choza(o, 0, 0, 23.5, 2.1, 2.1, 1.9)
    escalera(o, (0, 2.8, 14.6), (0, 1.25, 23.4), X, "madera", w=.8, paso=.45)
    for a, b, c in (((-1.4, 1.4, 23.2), (-6.6, 2.0, 18.8), 1.4), ((1.4, 1.4, 23.2), (6.8, 2.4, 19.2), 1.4), ((-6.0, 3.4, 16.8), (-2.2, 2.9, 14.0), .8), ((6.4, 3.6, 17.2), (2.4, 2.9, 15.0), .8), ((-6.0, 5.6, 12.6), (-1.2, 4.0, 11.0), .9), ((6.0, 5.6, 12.6), (1.2, 4.0, 11.0), .9)):
        a, b = V(a, dtype=float), V(b, dtype=float)
        o.tubo([a + (b - a) * u - Z * c * 4 * u * (1 - u) for u in np.linspace(0, 1, 6)], .05, "caucho", 4)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(1.8, -.1), (1.8, .2), (1.55, .2), (1.55, .45), (.9, .45)], "acero", "z", 18, tapas=False)
    k0 = len(o.partes)
    T = [(1.8, .7, .9, .7, .5, .95, 1.4), (1.0, 1.35, 1.55, 1.2, .4, .95, 1.85), (-1.1, 1.4, 1.6, 1.25, .4, 1.0, 1.95), (-2.1, 1.1, 1.25, .95, .5, 1.0, 1.7)]
    coraza(o, T, "acero", ["amarillo", "amarillo", "hierro"], ["hierro", "amarillo", "hierro"], e=.14, ch=.05, falda=["hierro", "amarillo", "hierro"])
    espejar(o, k0)
    o.cil((.4, -.5, 2.1), .42, .3, "hierro", "z", 12, b=.06); o.caja((-.5, .2, 2.05), (.5, .5, .35), "acero", b=.05)
    o.en("torre", "canon")
    o.caja((0, 1.8, .95), (1.4, .6, .8), "hierro", b=.12)
    for x in (-.36, .36):
        canon(o, 2.0, .95, 5.8, .18, m="tubo", aro="oro", x=x, n=11)


GRUA = mat(rot("z", 62), (-9.0, -3.2, 8.3))


def draga(o):
    """Draga lateral: cabina, mástil en A, pluma con balde que vuelca tierra. Frente propio +Y."""
    o.en("grua", "hull")
    rama(o, [(0, -5.4, 2.6), (0, -2.8, 1.4), (0, -.2, -.6)], [1.1, .95, .8], "corteza", n=8)
    o.en("grua", "grua")
    o.cil((0, 0, .0), 1.7, .5, "acero", "z", 16, b=.08)
    o.caja((0, 0, .35), (4.0, 4.4, .3), "hierro", b=.08)
    o.caja((-1.0, -.4, 1.4), (1.7, 2.2, 1.8), "amarillo", b=.12); o.caja((-1.0, .74, 1.7), (1.2, .08, .8), "vidrio"); o.caja((-1.88, -.3, 1.7), (.08, 1.3, .8), "vidrio")
    o.caja((1.0, -1.0, 1.1), (1.5, 1.9, 1.2), "hierro", b=.12)
    baranda(o, [(2.0, -2.1, .5), (2.0, 2.1, .5), (-2.0, 2.1, .5), (-2.0, -2.1, .5)], "oro", h=.7, paso=1.3)
    for s in (-1, 1):
        o.tubo([(s * 1.4, 1.2, .5), (s * .25, .2, 5.6)], .17, "amarillo", 6); o.tubo([(s * 1.4, -1.8, .5), (s * .25, .2, 5.6)], .15, "hierro", 6)
    o.cil((0, .2, 5.6), .4, .9, "acero", "x", 10)
    o.tubo([(0, 1.4, 1.0), (0, 6.8, .4)], .42, "hierro", 9)
    for y in (2.4, 4.2, 6.0):
        o.cil((0, y, 1.0 - (y - 1.4) * .11), .52, .25, "amarillo", "y", 10)
    for s in (-.4, .4):
        o.tubo([(s * .4, .3, 5.7), (s, 8.0, 1.0)], .045, "caucho", 4); o.tubo([(s * .4, .3, 5.7), (s, 4.6, 1.2)], .04, "caucho", 4)
    o.en("grua", "balde")
    o.loft([[(0, y, z0), (1.1, y, z0), (1.3, y, z1), (0, y, z1)] for y, z0, z1 in ((9.4, .2, .9), (8.6, -.7, .9), (7.0, -.7, .9), (6.4, .0, .9))], "amarillo")
    k0 = len(o.partes) - 1
    espejar(o, k0)
    o.caja((0, 7.9, .92), (2.2, 2.5, .3), "tierra", b=.2)
    for k in range(5):
        o.caja((-.96 + k * .48, 9.5, .3), (.26, .5, .2), "acero", afina=(.6, .5))
    g = np.random.default_rng(9)
    for k in range(9):
        x, y = g.uniform(-1.0, 1.0), g.uniform(8.8, 9.6)
        o.tubo([(x, y, .6), (x * 1.05, y + .25, -1.4), (x * 1.1, y + .3, -g.uniform(3.0, 5.6))], .11, "tierra", 4)


def construir():
    o = Obra()
    OR.modelar(o); pata(o); pie(o); tronco(o); follaje(o); obras(o); torre(o); draga(o)
    torreta(o, m1="amarillo", m2="hierro", aro="oro", L=2.8, r=.11)
    o.copias["pata"] = [(mat(rot("z", -g)) if g > 0 else ESX @ mat(rot("z", g)), igual) for g in PATAS.values()]
    o.copias["pie"] = [(P, igual) for P in PIE.values()]
    for n, P in ORUGAS.items():
        OR.colocar(o, n[:-1], P, comp=True)
    o.copias["grua"] = [(GRUA, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ("left_exhaust", "right_exhaust")
DISPAROS = (*GR.disparos(3, 6), *BAT.disparos(14, 3))
ANIMS = CUADROS


def huesos():
    H = {"hull": (None, (0, 0, 5)), "rama_R": ("hull", (1.2, .3, 13.6)), "rama_L": ("hull", (-1.2, .3, 13.4)), "rama_A": ("hull", (0, 0, 16)),
         "grua": ("hull", tuple(GRUA[:3, 3])), "balde": ("grua", tuple((GRUA @ V([0, 6.8, .4, 1]))[:3])), "left_exhaust": ("hull", (1.9, -3.2, 16.6)), "right_exhaust": ("hull", (2.7, -2.7, 17.6))}
    H["sube_T"] = H["baja_T"] = (None, (0, 0, OR.zc))
    GR.huesos(H); BAT.huesos(H)
    for k, P in PIE.items():
        for g, s in (("f", 1), ("r", -1)):
            H[f"curva{g}_{k}"] = (None, tuple((P @ V([0, -.9 + s * OR.recta / 2, OR.zc, 1]))[:3]))
    return H


def pose(a, f):
    p, t, w = pose_general(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(3, 6), *BAT.tiros(14, 3)], peso=.35)
    s = math.sin
    p["hull"] = (I3, (0, 0, 0)) if a != "attack" else p["hull"]
    e = {"idle": .7, "move": 1.2, "attack": .8}[a]
    for k, h in enumerate(("rama_R", "rama_L", "rama_A")):
        p[h] = (rot("x", e * s(w + k)) @ rot("y", e * s(w + 1.3 + 2 * k)), (0, 0, 0))
    if a == "idle":
        p["grua"] = (rot("z", 16 * (.5 - .5 * math.cos(w))), (0, 0, 0))
    p["balde"] = (rot("x", 0) if a == "move" else rot("x", 0), (0, 0, .12 * s(2 * w)))
    if a == "move":
        q = (-1 + 2 * t)
        p["sube_T"], p["baja_T"] = (I3, (0, q * OR.paso, 0)), (I3, (0, -q * OR.paso, 0))
        for k in PATAS:
            # los pies apuntan casi al frente: el giro usa el eje del pie
            G = PIE[k][:3, :3]
            for g in ("curvaf", "curvar"):
                p[f"{g}_{k}"] = (G @ rot("x", -q * 180 / OR.nr) @ G.T, (0, 0, 0))
    return p
