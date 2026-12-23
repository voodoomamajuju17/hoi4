"""Fortaleza del Pozo (ZWM), según arte/referencias/fortaleza_ZWM.png."""
from comun import *

MATS = {"camo": dict(c=(196, 166, 116), c2=(126, 88, 52), cm=.42, cd=3., cu=.5, cb=.012, r=.62, g=.7, s=1.0, pan=1.5),
        "arena": dict(c=(178, 148, 102), r=.62, g=.7, s=1.1, pan=1.3), "negro3": dict(c=(26, 25, 25), r=.5, me=.2, g=.7, s=.7, fi=(120, 104, 74)),
        "oro": dict(c=(206, 148, 48), r=.3, me=.85, g=.35, s=.8, fi=(248, 208, 116)), "oro2": dict(c=(150, 104, 38), r=.36, me=.85, g=.5, s=.9, fi=(236, 196, 104)),
        "goma": dict(c=(82, 64, 48), r=.9, me=0., g=.45, s=1.3, fi=(140, 112, 82)), "telan": dict(c=(24, 23, 24), r=.95, g=0., s=.5), "telao": dict(c=(196, 142, 48), r=.9, g=0., s=.8),
        "fuego": dict(c=(255, 150, 30), r=.9, g=0., s=0.), "fuego2": dict(c=(255, 226, 120), r=.9, g=0., s=0.), "acero": dict(c=(58, 55, 50), r=.5, me=.6, g=.5, s=1.)}
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
R, W = 2.3, 2.1
EJES = {str(k): 12.6 - 4.72 * k for k in range(7)}
GR = Bateria("torre", "torre", "canon", [("A", 3.5, 9.6, 9.0, -6, 1.0), ("B", -3.5, 9.6, 9.0, 6, 1.0), ("C", 2.9, -14.9, 8.5, -165, .85), ("D", -2.9, -14.9, 8.5, 165, .85)], (0, 1.6, .95), (0, 8.2, .95), retro=.7, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.7, 6.9, 6.9, -28, .75), ("B", -6.7, 6.9, 6.9, 28, .75), ("C", 5.9, -9.6, 8.0, -100, .8), ("D", -5.9, -9.6, 8.0, 100, .8)], (0, 1, .54), (0, 4.2, .54))
BAL = {"1": mat(rot("z", -90), (4.5, -1.9, 8.0)), "2": mat(rot("z", 90), (-4.5, -4.6, 8.0)), "3": mat(rot("z", -90), (4.5, -12.0, 8.0))}


def ala(o, c, u, v, L, m="oro", e=.07, plumas=7):
    """Ala de águila en relieve: c = hombro, u = hacia donde se abre, v = arriba."""
    n = np.cross(u, v)
    n = n / np.linalg.norm(n)
    for k in range(plumas):
        a = math.radians(38 - 17 * k)
        l = L * (1 - .085 * k)
        d, s = math.cos(a) * u + math.sin(a) * v, -math.sin(a) * u + math.cos(a) * v
        o0 = c - v * L * .05 * k + n * .012 * k
        o.malla([o0, o0 + d * l * .55 - s * L * .075, o0 + d * l, o0 + d * l * .6 + s * L * .06, o0 + d * l * .5 + n * e], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m)
    o.malla([c + v * L * .16 - u * L * .12, c - v * L * .3 - u * L * .1, c - v * L * .12 + u * L * .2, c + v * L * .1 + u * L * .22, c + n * e * 1.8], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m)


def casco(o):
    o.en("casco", "hull")
    o.caja((1.7, -1.0, 3.6), (3.4, 32, 2.4), "acero", b=.2)
    for y in EJES.values():
        o.cil((2.2, y, R + .1), .4, 4.2, "acero", "x", 10)
        o.caja((3.7, y, 3.7), (.7, 1.0, 2.6), "arena", b=.15)
        o.cil((3.7, y + .8, 3.8), .2, 2.2, "oro", "z", 8)
    # casco alto: bandeja sobre ruedas y costado inclinado
    S = [(13.8, 5.6, 5.9, 5.0, 8.4), (-16.2, 5.6, 5.9, 5.0, 7.6), (-17.6, 4.8, 5.0, 5.3, 7.4)]
    o.loft([[(0, y, a), (w0, y, a), (w1, y, a + 1.2), (w1 - .4, y, b), (0, y, b)] for y, w0, w1, a, b in S], "acero")
    H = lambda y: 7.6 + .8 * (y + 16.2) / 30
    ys = [13.7, 11.6, 9.4, 5.4, 2.4, -.6, -3.8, -6.4, -8.6, -11.2, -13.6, -16.1]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        o.chapa([(5.62, b, 5.0), (5.62, a, 5.0), (5.92, a, 6.2), (5.92, b, 6.2)], "negro3" if i % 3 == 1 else "arena", e=.16)
        o.chapa([(5.92, b, 6.2), (5.92, a, 6.2), (5.52, a, H(a)), (5.52, b, H(b))], "camo" if i % 3 else "arena", e=.2)
        o.chapa([(5.5, a, H(a)), (3.0, a, H(a)), (3.0, b, H(b)), (5.5, b, H(b))], "camo" if i % 2 else "arena", e=.12)
        o.chapa([(2.95, a, H(a)), (.03, a, H(a)), (.03, b, H(b)), (2.95, b, H(b))], "arena" if i % 2 else "negro3", e=.12)
        o.caja((5.86, (a + b) / 2, 6.2), (.3, a - b - .1, .16), "oro", b=.04)
    # puntales dorados entre ruedas
    for y in (10.2, 5.5, .8, -4.0, -8.7, -13.4):
        o.caja((5.95, y, 5.5), (.55, .55, 1.5), "oro2", b=.1, afina=(.7, .7))
        o.tubo([(5.7, y, 5.0), (4.2, y, 3.2)], .16, "oro2", 6)
    # balcones con cajas camufladas
    for y, z, l in ((3.9, 6.9, 2.2), (-1.0, 6.5, 1.8), (-8.2, 6.5, 1.8)):
        o.caja((6.5, y, z), (1.5, l, 1.0), "camo", b=.14)
        o.caja((7.26, y, z), (.08, l * .7, .5), "negro3")
        o.caja((6.5, y, z - .6), (1.3, l * .8, .3), "oro2", b=.08)
        baranda(o, [(7.15, y - l / 2, z + .5), (7.15, y + l / 2, z + .5)], h=.6, paso=1.)
    # paños negros con el águila dorada
    for y, l, z in ((6.7, 3.9, 7.8), (-4.6, 4.0, 7.75), (-12.9, 3.0, 7.55)):
        colgante(o, (6.12, y, z), l, 2.9, X, "telan", "oro", jiron=.12, n=7)
        ala(o, V([6.42, y - .8, z - 1.5]), Y, Z, 1.9)
    baranda(o, [(5.4, 13.4, 8.5), (5.4, 5.0, 8.2)], h=.65, paso=1.8, dos=False)
    baranda(o, [(5.4, -6.0, 7.9), (5.4, -16.0, 7.7), (.2, -17.4, 7.5)], h=.65, paso=1.8, dos=False)
    for y in (1.8, -10.8):
        escalera(o, (6.2, y, 4.2), (6.0, y, 7.9), Y)
    # popa
    o.chapa([(.1, -17.6, 5.3), (4.8, -17.6, 5.3), (4.6, -17.6, 7.3), (.1, -17.6, 7.3)], "camo", e=.16)
    o.chapa([(4.8, -17.6, 5.3), (5.6, -16.2, 5.0), (5.9, -16.2, 6.2), (5.0, -17.6, 6.5)], "arena", e=.14)
    reja(o, (2.2, -17.85, 6.3), (2.8, .16, 1.2), 2, 5, "negro3", "oro2")
    # -- proa: espolón en cuña con flejes dorados y persianas negras
    A = [V(p, dtype=float) for p in ((0, 13.8, 2.6), (3.6, 13.8, 2.6), (5.9, 13.8, 6.2), (5.4, 13.8, 8.4), (0, 13.8, 8.4))]
    B = [V(p, dtype=float) for p in ((0, 16.6, 2.4), (3.2, 16.2, 2.4), (4.6, 15.6, 5.6), (3.4, 15.0, 8.2), (0, 15.4, 8.3))]
    o.loft([B, A], "acero")
    o.chapa([A[1], A[2], B[2], B[1]][::-1], "camo", e=.2)
    o.chapa([A[2], A[3], B[3], B[2]][::-1], "camo", e=.2)
    o.chapa([A[4], A[3], B[3], B[4]], "arena", e=.16)
    o.chapa([B[1], B[0], (0, 16.0, 5.7), B[2]], "negro3", e=.14)
    o.chapa([B[2], (0, 16.0, 5.7), B[4], B[3]], "camo", e=.18)
    # la pala: tres paños que bajan hacia adelante
    f = lambda x, h: V([x, 20.4 - .30 * x - (3.6 - .12 * x) * h, .9 + 3.9 * h])
    for x0, x1, m in ((.05, 1.5, "negro3"), (1.6, 3.2, "camo"), (3.3, 5.2, "camo")):
        o.chapa([f(x1, 0), f(x0, 0), f(x0, 1), f(x1, 1)], m, e=.26, ch=.1)
        o.tubo([f(x1, -.02) + V([0, .16, .1]), f(x1, 1.03) + V([0, .16, .1])], .13, "oro", 6)
        o.tubo([f(x0, 0) + V([0, .16, .1]), f(x1, 0) + V([0, .16, .1])], .15, "oro", 6)
    for k in range(5):
        o.caja((0, 0, 0), (1.2, .12, .4), "oro2", r=rot("x", 47), t=f(.75, .14 + k * .18) + V([0, .2, .2]))
    o.malla([f(0, 0), f(5.2, 0), f(5.2, 1), f(0, 1), (0, 16.0, 1.4), (4.9, 15.4, 1.4)], [(0, 1, 2, 3), (1, 0, 4, 5), (1, 5, 2), (3, 2, 5, 4)], "acero")
    o.caja((5.4, 13.9, 4.6), (1.0, 1.8, .4), "oro2", b=.1)
    o.caja((4.9, 15.0, 4.3), (.8, .8, 1.4), "arena", b=.12)
    o.caja((4.9, 15.45, 4.5), (.5, .08, .35), "luz")
    aguila(o)


ESPINA = [(20.9, 6.9, .1, .1, (.2, 1)), (20.95, 7.6, .36, .3, (.1, 1)), (20.6, 8.5, .66, .5, (-.35, 1)), (19.8, 9.35, .95, .78, (-.75, .8)), (18.7, 9.85, 1.25, 1.12, (-1, .25)),
          (17.3, 9.95, 1.45, 1.42, (-1, -.05)), (15.6, 9.6, 1.6, 1.75, (-1, -.2)), (13.8, 9.1, 1.6, 2.2, (-1, -.25)), (12.0, 8.75, 1.2, 2.6, (-1, -.15))]


def _sec(i, t):
    k = min(int(i), len(ESPINA) - 2)
    u = i - k
    y, z, h, w, _ = [a * (1 - u) + b * u for a, b in zip(ESPINA[k][:4], ESPINA[k + 1][:4])] + [0]
    d = V(ESPINA[k][4], dtype=float) * (1 - u) + V(ESPINA[k + 1][4], dtype=float) * u
    d /= np.linalg.norm(d)
    a = math.pi * (t - .5)
    c, s = math.cos(a), math.sin(a)
    c = abs(c) ** .8
    return V([w * c, y + d[1] * h * s, z - d[0] * h * s])


def aguila(o):
    n = 9
    sec = lambda i: [_sec(i, k / (n - 1)) * [1 if 0 < k < n - 1 else 0, 1, 1] for k in range(n)]
    o.loft([sec(i) for i in (0, .6, 1, 1.5, 2, 2.5, 3)], "oro")
    o.loft([sec(i) for i in (3, 3.5, 4, 4.5, 5, 6, 7, 8)], "oro2")
    # ceño, ojo, comisura y cera
    o.malla([(.55, 19.55, 10.25), (1.0, 18.9, 10.45), (1.25, 17.7, 10.55), (.8, 17.9, 11.05), (.4, 19.0, 10.95), (1.32, 18.6, 10.2)], [(0, 1, 4), (1, 3, 4), (1, 2, 3), (0, 5, 1), (5, 2, 1)], "oro")
    o.cil((1.0, 18.75, 10.02), .3, .3, "negro3", "x", 10)
    o.cil((1.12, 18.78, 10.02), .17, .16, "fuego2", "x", 8)
    o.tubo([_sec(1.7, .30) * 1.0 + V([.03, 0, 0]), _sec(2.4, .27) + V([.04, 0, 0]), _sec(3.2, .26) + V([.04, 0, 0]), _sec(4.3, .24) + V([.05, 0, 0])], .07, "negro3", 5)
    o.tubo([_sec(3, k / 8) + V([.02 if 0 < k < 8 else 0, 0, 0]) for k in range(9)], .1, "oro", 5)
    # plumas en hileras sobre la nuca y el cuello
    for f, i in enumerate(np.arange(4.35, 8.0, .42)):
        m = 6 + (f % 2)
        for k in range(m):
            t = .2 + .8 * (k + .5 * (f % 2)) / m
            if t > .99:
                continue
            p, q = _sec(i, t), _sec(min(i + .75, 7.99), t)
            s = _sec(i + .2, min(t + .075, 1)) - _sec(i + .2, max(t - .075, 0))
            nn = np.cross(q - p, s)
            nn /= np.linalg.norm(nn)
            nn = nn if nn @ (p - V([0, *ESPINA[min(int(i), 8)][:2]])) > 0 else -nn
            a, b = p + nn * .03, q + nn * .17
            md = p + (q - p) * .45 + nn * .1
            v = [a, md - s * .62, b, md + s * .62, md + nn * .14]
            fs = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
            w = np.cross(V(v[1]) - v[0], V(v[4]) - v[0])
            o.malla(v, fs if w @ nn > 0 else [c[::-1] for c in fs], "oro")
    # ala plegada sobre el costado de proa: plumas largas
    for k in range(8):
        a = V([2.2 + .28 * k, 16.4 - .05 * k, 9.3 - .42 * k])
        b = V([5.95 + .06 * k, 8.2 + .85 * k, 8.75 - .52 * k])
        d = b - a
        nn = V([.72, .35, .6])
        nn = nn - d * (nn @ d) / (d @ d)
        nn /= np.linalg.norm(nn)
        s = np.cross(nn, d)
        s = s / np.linalg.norm(s) * .42
        pt = lambda u, w, h: a + d * u + s * w + nn * (.28 + h + .5 * math.sin(math.pi * u))
        v = [pt(0, -.6, 0), pt(.5, -1, 0), pt(1, 0, .0), pt(.5, 1, 0), pt(0, .6, 0), pt(0, 0, .12), pt(.5, 0, .2)]
        o.malla(v + [p - nn * .12 for p in v[:5]], [(0, 1, 6, 5), (1, 2, 6), (2, 3, 6), (3, 4, 5, 6), (1, 0, 7, 8), (2, 1, 8, 9), (3, 2, 9, 10), (4, 3, 10, 11), (0, 5, 4, 11, 7)], "oro" if k % 2 else "oro2")


def tanque(o, x, y, z, r, h, m="arena"):
    o.torno((x, y, z), [(r * 1.08, 0), (r * 1.08, .25), (r, .25), (r, h * .34)], "oro2", "z", 18, tapas=False)
    o.torno((x, y, z), [(r, h * .34), (r, h * .68)], "negro3" if m != "negro3" else "arena", "z", 18, tapas=False)
    o.torno((x, y, z), [(r, h * .68), (r, h), (r * 1.05, h), (r * 1.05, h + .14), (r * .8, h + .42), (r * .4, h + .62), (r * .4, h + .8), (.05, h + .85)], m, "z", 18, tapas=False)
    baranda(o, [(x + r * 1.04 * math.cos(a), y + r * 1.04 * math.sin(a), z + h + .1) for a in np.linspace(0, 2 * math.pi, 9)], h=.55, paso=9, dos=False)


def chimenea(o, x, y, z, r, h, llama, m="negro3"):
    o.torno((x, y, z), [(r * 1.5, 0), (r * 1.5, h * .12), (r * 1.15, h * .2), (r, h * .5), (r * .85, h * .93), (r * 1.05, h * .94), (r * 1.05, h), (r * .75, h), (r * .7, h * .95)], m, "z", 14, tapas=False)
    for u in (.2, .42, .64, .82):
        o.torno((x, y, z + h * u), [(r * 1.2, 0), (r * 1.3, .05), (r * 1.3, .2), (r * 1.2, .25)], "oro", "z", 14, tapas=False)
    for u in (.44, .74):
        o.torno((x, y, z + h * u), [(r, 0), (r + .7, 0), (r + .7, .1), (r, .1)], "oro2", "z", 10, tapas=False)
        baranda(o, [(x + (r + .65) * math.cos(a), y + (r + .65) * math.sin(a), z + h * u + .1) for a in np.linspace(0, 2 * math.pi, 7)], h=.5, paso=9, dos=False)
    for s in (-1, 1):
        o.tubo([(x + s * r * 1.35, y + .1, z), (x + s * r * 1.35, y + .1, z + h * .8)], .1, "oro2", 5)
    o.cil((x, y, z + h - .1), r * .72, .1, "fuego", "z", 10)


CHIM = {"1": (1.5, -3.4, 9.0, .62, 12.5), "2": (-1.8, -7.6, 8.4, .5, 9.6), "3": (.9, -12.2, 8.0, .42, 6.6)}


def planta(o):
    o.en("planta", "hull")
    # basamento de la refinería
    o.caja((0, -5.6, 8.5), (6.6, 15.5, .9), "negro3", b=.15)
    o.caja((0, -5.6, 9.0), (6.3, 15.0, .16), "oro2")
    tanque(o, -2.0, -2.2, 9.0, 1.55, 3.4); tanque(o, 2.0, -7.0, 9.0, 1.65, 3.0, "camo"); tanque(o, -1.9, -11.4, 9.0, 1.35, 2.8, "camo"); tanque(o, 2.2, -10.4, 9.0, 1.2, 3.8)
    o.torno((-2.6, 1.0, 9.0), [(.8, 0), (.8, 3.4), (.5, 4.0), (.5, 4.6)], "arena", "z", 14)
    for k in CHIM.values():
        chimenea(o, *k, k)
    for x, y, h, r in ((2.4, -1.2, 6.4, .34), (3.0, -1.6, 5.2, .28), (-.2, -9.8, 6.0, .32)):
        o.torno((x, y, 9.0), [(r, 0), (r, h), (r * 1.25, h), (r * 1.25, h + .2), (r * .8, h + .2)], "negro3", "z", 10)
        o.cil((x, y, 9 + h * .6), r * 1.15, .2, "oro", "z", 10)
    # cañerías doradas
    for pts, r in (([(3.3, 2.4, 10.2), (3.3, -14.0, 10.2), (3.3, -14.3, 9.0)], .26), ([(3.75, 2.0, 9.5), (3.75, -13.4, 9.5), (3.75, -13.7, 8.4)], .2), ([(-3.4, 2.4, 10.4), (-3.4, -13.6, 10.4), (-3.4, -13.9, 9.0)], .26),
                   ([(-3.7, 1.0, 9.6), (-3.7, -12.6, 9.6)], .18), ([(0, -1.0, 9.2), (0, -1.0, 12.0), (.3, -1.3, 12.4), (1.4, -2.9, 12.4)], .24), ([(-1.8, -7.6, 11.5), (.2, -7.4, 11.7), (1.4, -7.2, 12.4)], .22),
                   ([(3.3, -4.6, 10.2), (3.2, -4.6, 12.6), (2.9, -4.5, 13.0), (1.6, -3.8, 13.0)], .2), ([(-3.4, -5.2, 10.4), (-3.2, -5.2, 13.4), (-2.8, -5.2, 13.8), (.9, -3.6, 13.8)], .22)):
        o.tubo(pts, r, "oro", 8)
        for p in pts[1:-1]:
            o.torno(tuple(p), [(r * 1.25, -.12), (r * 1.4, 0), (r * 1.25, .12)], "oro2", "y", 8)
    for y in np.arange(1.6, -13.5, -2.5):
        o.caja((3.5, y, 9.7), (.9, .2, 1.4), "negro3"); o.caja((-3.5, y, 9.7), (.8, .2, 1.4), "negro3")
    # -- torre de mando escalonada
    y0 = 5.0
    for x, y, z, w, l, h, m, a in ((0, 5.0, 9.5, 7.4, 5.4, 2.8, "camo", .94), (0, 4.8, 11.9, 5.6, 4.4, 2.4, "camo", .9), (.3, 4.6, 14.2, 4.4, 3.6, 2.2, "camo", 1.08), (-.6, 4.4, 16.3, 2.6, 2.6, 2.0, "arena", .9),
                                     (3.2, 5.4, 12.2, 1.7, 2.2, 1.6, "camo", .9), (-3.3, 5.2, 12.4, 1.6, 2.4, 1.8, "arena", .9), (2.2, 5.4, 15.8, 1.4, 1.6, 1.4, "camo", .9)):
        o.caja((x, y, z), (w, l, h), m, b=.22, afina=(a, a))
        o.caja((x, y, z + h / 2 + .02), (w * a + .5, l * a + .5, .14), "oro2", b=.04)
        o.caja((x, y + l * .5 * (1 + a) / 2 + .02, z + h * .12), (w * .7, .1, h * .22), "negro3")
        o.caja((x + w * .5 * (1 + a) / 2, y, z + h * .12), (.1, l * .6, h * .22), "negro3")
        o.caja((x - w * .5 * (1 + a) / 2, y, z + h * .12), (.1, l * .6, h * .22), "negro3")
        if w > 2.5:
            q = (w * a / 2 + .2, l * a / 2 + .2, z + h / 2 + .1)
            baranda(o, [(x + q[0], y - q[1], q[2]), (x + q[0], y + q[1], q[2]), (x - q[0], y + q[1], q[2]), (x - q[0], y - q[1], q[2])], h=.6, paso=1.8, dos=False)
    o.torno((-1.6, 4.2, 17.3), [(.7, 0), (.6, .5), (.95, .8), (1.15, 1.4), (1.0, 2.0), (.55, 2.4), (.05, 2.5)], "arena", "z", 14)
    o.cil((.4, 4.0, 18.4), .5, 1.9, "negro3", "z", 12, b=.08); o.cil((.4, 4.0, 18.9), .56, .2, "oro", "z", 12)
    # toldos dorados tendidos entre mástiles
    def toldo(a, b, c, m="telao"):
        a, b, c = (V(p, dtype=float) for p in (a, b, c))
        if np.cross(b - a, c - a)[2] < 0:
            b, c = c, b
        n = 5
        idx, v = {}, []
        for i in range(n + 1):
            for j in range(n + 1 - i):
                u, w = i / n, j / n
                idx[i, j] = len(v)
                v.append(a * (1 - u - w) + b * u + c * w + V([0, 0, -1.9 * (u * w + u * (1 - u - w) + w * (1 - u - w))]))
        f = []
        for i in range(n):
            for j in range(n - i):
                f.append((idx[i, j], idx[i + 1, j], idx[i, j + 1]))
                if i + j < n - 1:
                    f.append((idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
        v = V(v)
        o.malla(np.concatenate([v, v + [0, 0, .05]]), [t[::-1] for t in f] + [tuple(k + len(v) for k in t) for t in f], m)
        o.tubo([a, b], .04, "oro", 4); o.tubo([a, c], .04, "oro", 4)
    toldo((1.6, 5.0, 19.8), (6.2, 4.0, 15.6), (2.8, 8.6, 15.4)); toldo((-1.0, 6.0, 17.2), (-5.4, 4.6, 14.0), (-2.4, 8.8, 13.6))
    toldo((3.0, 7.4, 13.4), (6.4, 9.0, 10.6), (6.6, 4.6, 11.0)); toldo((-3.0, 7.4, 13.4), (-6.4, 9.0, 10.6), (-6.6, 4.6, 11.0))
    for a, b in (((6.2, 4.0, 8.0), (6.2, 4.0, 15.7)), ((6.5, 4.6, 7.4), (6.6, 4.6, 11.1)), ((-6.5, 4.6, 7.4), (-6.6, 4.6, 11.1)), ((1.6, 5.0, 16.4), (1.6, 5.0, 19.9)), ((-5.4, 4.6, 8.0), (-5.4, 4.6, 14.1)), ((6.4, 9.0, 8.0), (6.4, 9.0, 10.7)), ((-6.4, 9.0, 8.0), (-6.4, 9.0, 10.7))):
        o.tubo([a, b], .07, "oro2", 5)
    o.en("planta", "antena")
    antena(o, -.9, 5.3, 17.4, 3.4); antena(o, -.2, 3.4, 17.4, 4.2); antena(o, 1.9, 3.2, 15.2, 3.0)
    for k, (x, y, z, r, h) in CHIM.items():
        o.en("planta", f"llama_{k}")
        for q, m, e in ((1, "fuego", 1.), (.5, "fuego2", .6)):
            v = []
            pz = [(.55, 0), (.95, .5), (1.05, 1.1), (.75, 1.9), (.38, 2.7), (.04, 3.5)]
            for i, (a, b) in enumerate(pz):
                for s in range(7):
                    w = 2 * math.pi * s / 7 + i * .35
                    rr = a * r * 1.3 * q * (1 + .25 * math.sin(3 * w + i))
                    v.append((x + rr * math.cos(w), y + rr * math.sin(w) - .16 * b * b * r, z + h + b * r * 1.35 * e + (.12 if q < 1 else -.1)))
            o.malla(v, [(i * 7 + s, i * 7 + (s + 1) % 7, (i + 1) * 7 + (s + 1) % 7, (i + 1) * 7 + s) for i in range(5) for s in range(7)], m)


def balancin(o):
    """Cigüeña petrolera: pivote a 4 m de alto, cabeza dorada hacia +Y."""
    o.en("bomba", "hull")
    o.caja((0, -.3, .2), (1.3, 4.6, .4), "negro3", b=.08)
    for s in (-.5, .5):
        o.tubo([(s, .9, .3), (s * .5, 0, 4.0)], .13, "negro3", 5); o.tubo([(s, -.8, .3), (s * .5, 0, 4.0)], .13, "negro3", 5)
        o.caja((s * .82, 0, 1.6), (.12, 1.1, .14), "oro2")
    o.caja((0, -2.0, .9), (.9, .9, 1.1), "arena", b=.1)
    o.cil((0, -2.0, 1.5), .75, .25, "oro2", "x", 14)
    o.cil((0, 2.55, .7), .18, 1.0, "oro", "z", 8)
    o.en("bomba", "balancin")
    o.caja((0, -.1, 4.15), (.42, 4.6, .5), "negro3", b=.06)
    o.cil((0, 0, 4.05), .3, .9, "oro", "x", 10)
    o.losa([(1.9, 3.5), (2.3, 3.2), (2.75, 3.7), (2.85, 4.4), (2.5, 5.2), (2.0, 5.3)], -.26, .26, "oro", ch=.07)
    o.losa([(1.95, 3.5), (2.0, 5.3), (2.5, 5.2), (2.85, 4.4), (2.75, 3.7), (2.3, 3.2)], .26, -.27, "oro", ch=.01)
    o.caja((0, -2.3, 4.0), (.8, .7, .9), "arena", b=.1)
    o.tubo([(0, 2.72, 3.8), (0, 2.6, 1.6)], .035, "oruga", 4)
    for s in (-.36, .36):
        o.tubo([(s, -1.7, 4.0), (s, -1.75, 1.9)], .06, "oro2", 4)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(1.95, -.8), (1.95, .15), (1.7, .15), (1.7, .4), (1.0, .4)], "oro2", "z", 22, tapas=False)
    k0 = len(o.partes)
    T = [(1.9, .9, 1.1, .8, .45, .95, 1.5), (1.1, 1.55, 1.75, 1.35, .4, .95, 1.9), (-1.3, 1.6, 1.85, 1.4, .4, 1.0, 2.0), (-2.6, 1.2, 1.4, 1.0, .5, 1.0, 1.75)]
    coraza(o, T, "acero", ["camo", "camo", "camo"], ["arena", "camo", "arena"], e=.14, ch=.05, falda=["negro3", "camo", "negro3"])
    o.caja((1.72, -.3, 1.5), (.12, 1.4, .3), "oro", b=.03)
    espejar(o, k0)
    o.cil((.6, -.6, 2.15), .45, .3, "oro2", "z", 12, b=.06)
    o.caja((-.6, .2, 2.15), (.5, .6, .4), "negro3", b=.05)
    o.en("torre", "canon")
    o.caja((0, 1.9, .95), (1.5, .6, .8), "oro", b=.14)
    for x in (-.38, .38):
        canon(o, 2.1, .95, 6.2, .17, m="oro2", aro="oro", x=x, n=11, funda="oro")


def construir():
    o = Obra()
    ruedota(o, "rueda", "eje", R, W, llanta="oro", cubo="oro", tacos=10)
    casco(o); planta(o); balancin(o); torre(o)
    torreta(o, m1="camo", m2="arena", aro="oro", L=3.0, r=.1, dos=True)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["rueda"] = [(S @ mat(None, (5.25, y, R + .1)), suf(n)) for n, y in EJES.items() for S in (np.eye(4), ESX)]
    o.copias["bomba"] = [(M, lambda h, n=n: h if h == "hull" else f"{h}_{n}") for n, M in BAL.items()]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ("humo", "humo_2")
DISPAROS = (*GR.disparos(3, 4), *BAT.disparos(17, 2))
ANIMS = CUADROS


def huesos():
    H = {"hull": (None, (0, 0, 4)), "antena": ("hull", (0, 4, 17.4))}
    for k, (x, y, z, r, h) in CHIM.items():
        H[f"llama_{k}"] = ("hull", (x, y, z + h))
    for k, n in (("1", "humo"), ("2", "humo_2")):
        x, y, z, r, h = CHIM[k]
        H[n] = ("hull", (x, y - .6, z + h + 2.4))
    for n, y in EJES.items():
        H[f"eje_{n}"] = (None, (0, y, R + .1))
    for n, M in BAL.items():
        H[f"balancin_{n}"] = ("hull", tuple((M @ V([0, 0, 4.05, 1]))[:3]))
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_general(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(3, 4), *BAT.tiros(17, 2)], antenas=["antena"], peso=.7)
    s = math.sin
    v = 2 if a == "idle" else 1
    for k, (n, M) in enumerate(BAL.items()):
        eje = M[:3, 0]                       # eje del balancín (X propio) llevado al vehículo
        g = 13 * s(v * w + 2.1 * k)
        K = np.array([[0, -eje[2], eje[1]], [eje[2], 0, -eje[0]], [-eje[1], eje[0], 0]])
        q = math.radians(g)
        p[f"balancin_{n}"] = (np.eye(3) + math.sin(q) * K + (1 - math.cos(q)) * K @ K, (0, 0, 0))
    for k, n in enumerate(CHIM):
        c = 6 if a == "idle" else 3
        viento = 22 if a == "move" else 6
        p[f"llama_{n}"] = (rot("x", viento + 7 * s(c * w + k)) @ rot("y", 8 * s((c - 1) * w + 2 * k)) @ rot("z", 14 * s(c * w + 1)), (0, 0, .12 * s((c + 1) * w + k)))
    if a == "move":
        for k, n in enumerate(EJES):
            p[f"eje_{n}"] = (rot("x", -72 * t), (0, 0, .05 * (1 + s(w + k * 1.4))))
    return p
