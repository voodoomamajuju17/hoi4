"""Fortaleza Stonehenge (ZAL), según arte/referencias/fortaleza_ZAL.png."""
from comun import *

MATS = {"verde": dict(c=(80, 88, 62), c2=(70, 76, 84), cm=.5, cu=.35, cb=.12, r=.55, me=.2, g=.7, s=1.3, pan=1.15, ox=.5), "verde2": dict(c=(54, 60, 46), r=.56, me=.2, g=.6, s=1.3, pan=1.15, ox=.55),
        "sangre": dict(c=(104, 30, 28), r=.55, me=.1, g=.7, s=1.2, pan=1.15, ox=.25), "oro": dict(c=(158, 116, 54), r=.38, me=.8, g=.45, s=1.3, fi=(220, 180, 104)),
        "telar": dict(c=(142, 26, 28), r=.95, g=0., s=.8), "blanco": dict(c=(214, 204, 184), r=.7, g=.2, s=.8), "lona": dict(c=(108, 102, 74), r=.95, g=0., s=1.3),
        "goma": dict(c=(62, 54, 48), r=.6, me=.5, g=.5, s=1.3, ox=.4, fi=(128, 116, 102)), "acero": dict(c=(58, 56, 52), r=.55, me=.6, g=.6, s=1.2, ox=.4)}
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
OR = Oruga(2.35, 7, 26, 3.2)
XC = 6.7
E = {"R": mat(None, (XC, 0, 0)), "L": ESX @ mat(None, (XC, 0, 0))}
TT = [("FR", 5.4, 9.6, -4, 1.0), ("FL", -5.4, 9.6, 4, 1.0), ("MR", 5.8, -.6, -58, 1.04), ("ML", -5.8, -.6, 58, 1.04), ("RR", 5.4, -10.6, -128, .92), ("RL", -5.4, -10.6, 128, .92)]
GR = Bateria("cabeza", "torre", "canon", [(n, x, y, 9.0 + 6.4 * e, g, e) for n, x, y, g, e in TT], (0, 1.7, .95), (0, 8.6, .95), retro=.8, amp=10)


def roseton(o, c, n, r):
    """Escarapela blanca y roja con el borde festoneado."""
    c, n = V(c, dtype=float), V(n, dtype=float)
    u = np.cross(Z, n); u /= np.linalg.norm(u)
    v = np.cross(n, u)
    def disco(R, e, m, k, fest=0.):
        P = [c + n * e + (R * (1 - fest * (i % 2))) * (math.cos(2 * math.pi * i / k) * u + math.sin(2 * math.pi * i / k) * v) for i in range(k)]
        Q = [p - n * .07 for p in P]
        o.malla([c + n * (e + .02), *P, *Q], [(0, 1 + i, 1 + (i + 1) % k) for i in range(k)] + [(1 + k + i, 1 + k + (i + 1) % k, 1 + (i + 1) % k, 1 + i) for i in range(k)], m)
    disco(r, .07, "blanco", 20, .16); disco(r * .62, .12, "telar", 12); disco(r * .26, .16, "blanco", 8)


def pendon(o, c, n, w, h, ros=True):
    c, n = V(c, dtype=float), V(n, dtype=float)
    colgante(o, c, w, h, n, "telar", "oro", jiron=.12, n=4)
    if ros:
        roseton(o, c + n * .2 - Z * h * .34, n, w * .4)


def garita(o, x, y, z, r=.62, h=1.5):
    o.torno((x, y, z), [(r * .6, -.7), (r, -.1), (r, h), (r * 1.18, h), (r * 1.18, h + .14), (r * .95, h + .2)], "verde", "z", 12, tapas=False)
    o.torno((x, y, z + h + .18), [(r * 1.02, 0), (r * .95, .3), (r * .62, .62), (r * .22, .78), (r * .2, 1.0), (.03, 1.35)], "oro", "z", 12, tapas=False)
    for k in range(6):
        a = 2 * math.pi * k / 6 + .3
        o.caja((r * .98, 0, h * .62), (.08, .16, .5), "negro", r=rot("z", math.degrees(a)), t=(x, y, z))
    o.torno((x, y, z + h * .2), [(r * 1.06, 0), (r * 1.06, .1)], "oro", "z", 12, tapas=False)


def carro(o):
    OR.apoyos(o, "carro", "carro", cubo="acero", n=17, r=.5)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        OR.rueda(o, "carro", h, y, 1.5, cubo="oro")
    o.en("carro", "carro")
    L = OR.recta / 2
    x = 1.72
    # costado interior y exterior: largos paneles remachados, rebaje para rodillos
    o.losa([(-L - 1.5, 1.5), (L + .3, 1.35), (L + 1.5, 2.3), (L + .6, 4.3), (-L - .6, 4.3), (-L - 1.7, 3.0)], 1.45, x, "acero", ch=.05)
    ys = np.linspace(-L - .4, L - .9, 9)
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        o.chapa([(x, a, 1.5), (x, b, 1.5), (x, b, 2.9), (x, a, 2.9)], "verde" if i % 3 else "verde2", e=.14)
        o.chapa([(x, a, 2.95), (x, b, 2.95), (x, b, 4.25), (x, a, 4.25)], "verde2" if i % 4 == 2 else "verde", e=.2)
        for yy in np.linspace(a + .3, b - .3, 4):
            o.bulon((x + .2, yy, 4.05), (1, 0, 0), "acero", .07, .06); o.bulon((x + .14, yy, 1.68), (1, 0, 0), "acero", .07, .06)
    for y0, l in ((-5.2, 6.5), (5.4, 5.0)):
        for z in (3.05, 3.3):
            o.tubo([(x + .34, y0 - l / 2, z), (x + .34, y0 + l / 2, z)], .1, "acero" if z < 3.2 else "oro", 6)
    for y in (9.6, 1.4, -9.0):
        o.caja((x + .28, y, 2.4), (.3, 1.2, .8), "verde2", b=.08)
    roseton(o, (x + .15, 6.9, 2.25), X, .42); roseton(o, (x + .21, -10.6, 3.6), X, .4)
    # techo de la oruga (deja ver el frente)
    o.caja((.05, -1.7, 5.05), (3.6, 2 * L - 2.4, .34), "verde2", b=.08)
    for i, (a, b) in enumerate(zip(ys[:-1], ys[1:])):
        o.chapa([(1.8, a, 5.2), (1.8, b, 5.2), (-1.6, b, 5.2), (-1.6, a, 5.2)], "verde" if i % 2 else "verde2", e=.1)


def casco(o):
    o.en("casco", "hull")
    L = OR.recta / 2
    o.loft([[(0, y, a), (4.6, y, a), (4.9, y, a + .6), (4.9, y, 5.2), (0, y, 5.2)] for y, a in ((15.2, 2.6), (14.0, 1.4), (-14.6, 1.4), (-15.6, 2.4))], "acero")
    # frente bajo: cajas remachadas, compuerta, lonas y escarapela
    o.loft([[(0, 16.6, 1.9), (3.2, 16.6, 1.9), (3.6, 16.5, 3.2), (3.2, 15.9, 4.4), (0, 15.9, 4.4)], [(0, 14.9, 1.4), (4.4, 14.9, 1.4), (4.7, 14.9, 3.4), (4.4, 14.8, 5.4), (0, 14.8, 5.4)]], "acero")
    F = lambda x, z: V([x, 16.6 - max(0, z - 2.8) * .42, z])
    o.chapa([F(1.5, 1.95), F(.04, 1.95), F(.04, 2.8), F(1.5, 2.8)], "verde2", e=.2); o.chapa([F(3.15, 1.95), F(1.55, 1.95), F(1.55, 2.8), F(3.3, 2.8)], "verde", e=.18)
    o.chapa([F(1.5, 2.85), F(.04, 2.85), F(.04, 4.35), F(1.4, 4.35)], "verde", e=.2); o.chapa([F(3.3, 2.85), F(1.55, 2.85), F(1.45, 4.35), F(3.1, 4.35)], "verde2", e=.18)
    roseton(o, (2.35, 16.45, 3.5), V([0, .92, .39]), .42)
    o.chapa([(3.2, 15.9, 4.4), (0.04, 15.9, 4.4), (0.04, 14.8, 5.4), (4.4, 14.8, 5.4)], "verde", e=.18)
    for x in (.7, 2.5):
        o.caja((x, 16.95, 2.3), (.5, .4, .5), "acero", b=.08)
        o.torno((x, 17.25, 2.2), [(.3, -.08), (.3, .08), (.17, .08), (.17, -.08)], "acero", "x", 10, cerrado=True)
    # -- primer piso
    def piso(y0, y1, w, z0, z1, n, mats, t=.2):
        o.loft([[(0, y, z0), (w, y, z0), (w - t, y, z1), (0, y, z1)] for y in (y1, y0)], "acero")
        ys = np.linspace(y0, y1, n + 1)
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            o.chapa([(w, a, z0), (w, b, z0), (w - t, b, z1), (w - t, a, z1)], mats[i % len(mats)], e=.16)
            o.chapa([(w - t, a, z1), (w - t, b, z1), (.03, b, z1), (.03, a, z1)], "verde2", e=.1)
            o.caja((w + .1, a, (z0 + z1) / 2), (.3, .22, z1 - z0), "acero", b=.05)
            for yy in (a + .35, (a + b) / 2, b - .35):
                o.bulon((w - t * .85 + .17, yy, z1 - .2), (1, 0, .05), "oro", .07, .06)
        k = max(2, int(w / 2.2))
        for y, s in ((y1, 1), (y0, -1)):
            for i in range(k):
                a, b = w * i / k, (w - .02) * (i + 1) / k
                q = [(a + .03, y, z0), (b, y, z0), (b * (w - t) / w, y, z1), (a + .03, y, z1)]
                o.chapa(q if s < 0 else q[::-1], mats[(i + 1) % len(mats)], e=.16)
        o.caja((w - t, (y0 + y1) / 2, z1 + .04), (.5, y1 - y0 + .4, .22), "oro", b=.05)
        o.caja((w / 2, y1, z1 + .04), (w, .5, .22), "oro", b=.05)
    piso(-15.0, 13.6, 8.0, 5.2, 7.4, 10, ["verde", "sangre", "verde", "verde2"])
    piso(-14.0, 12.8, 7.6, 7.4, 9.0, 9, ["verde", "verde2", "sangre", "verde"])
    piso(-8.4, 7.4, 4.4, 9.0, 11.2, 5, ["verde2", "verde"])
    piso(-6.4, 5.0, 3.6, 11.2, 12.8, 4, ["verde", "verde2"])
    # rejas y puertas
    for y in (4.6, -5.6):
        reja(o, (8.05, y, 6.2), (.24, 1.5, 1.2), 1, 6, "oruga", "acero")
    baranda(o, [(7.6, 12.9, 9.1), (7.6, -14.0, 9.1), (.2, -14.1, 9.1)], h=.7, paso=1.9)
    baranda(o, [(7.6, 12.9, 9.1), (.2, 12.9, 9.1)], h=.7, paso=1.9)
    baranda(o, [(8.3, 13.6, 7.5), (8.3, -15.0, 7.5)], h=.6, paso=2.4, dos=False)
    baranda(o, [(4.3, 7.4, 11.3), (4.3, -8.4, 11.3)], h=.6, paso=2.2, dos=False)
    # garitas de cúpula dorada
    for x, y, z in ((8.2, 13.4, 7.0), (8.5, 4.4, 7.0), (8.5, -5.6, 7.0), (8.1, -14.8, 7.0), (7.3, 12.6, 9.4), (4.2, 7.2, 11.4), (4.2, -8.2, 11.4)):
        garita(o, x, y, z)
    garita(o, 6.0, 15.0, 5.6, .9, 1.0)
    # pendones con escarapela
    for y, z, w, h, r in ((9.2, 7.3, 1.2, 2.2, 1), (1.9, 7.3, 1.3, 2.4, 1), (-3.4, 7.3, 1.1, 2.0, 0), (-8.0, 7.3, 1.3, 2.4, 1), (-12.4, 7.3, 1.1, 2.0, 1), (11.6, 7.3, 1.0, 1.9, 0)):
        pendon(o, (8.22, y, z), X, w, h, r)
    pendon(o, (2.6, 13.82, 7.3), Y, 1.2, 1.9); pendon(o, (6.4, 13.82, 7.3), Y, 1.0, 1.8, False)
    # lonas tendidas sobre los bordes
    for y, l, x, z, h in ((6.6, 2.6, 8.3, 7.55, 1.4), (-1.0, 2.8, 8.3, 7.55, 1.6), (-10.4, 2.0, 8.3, 7.55, 1.3), (3.0, 3.2, 4.45, 11.3, 1.5), (-4.4, 2.6, 4.45, 11.3, 1.3)):
        colgante(o, (x, y, z), l, h, X, "lona", "lona", jiron=.35, n=6)
        o.caja((x - .5, y, z + .05), (1.3, l, .16), "lona", b=.05)
    colgante(o, (2.6, 14.95, 5.45), 2.6, 1.3, Y, "lona", "lona", jiron=.4, n=6)
    # caños de costado
    o.tubo([(8.35, 12.0, 5.6), (8.35, 3.4, 5.6), (8.35, 3.0, 5.2)], .13, "oro", 6); o.tubo([(8.35, -1.8, 5.6), (8.35, -13.0, 5.6)], .13, "acero", 6)
    for y in (7.6, -11.0):
        escalera(o, (8.35, y, 5.3), (8.0, y, 9.2), Y)
    # popa
    o.chapa([(.04, -15.6, 2.5), (4.6, -15.6, 2.5), (4.6, -15.6, 5.1), (.04, -15.6, 5.1)], "verde", e=.18)
    reja(o, (2.2, -15.9, 3.8), (2.8, .2, 1.6), 2, 6, "oruga", "acero")
    for y, z in ((-9.6, 9.6), (-11.4, 9.5)):
        cajon(o, (1.6, y, z), (2.2, 1.3, 1.0), "verde2")


def torreon(o):
    """Fuste octogonal de las torres (fijo al casco) y corona giratoria con los cañones gemelos."""
    o.en("fuste", "hull")
    r0, r1, h = 2.75, 2.0, 6.4
    o.torno((0, 0, 0), [(r0 + .25, 0), (r0 + .25, .5), (r0, .6), (r1, h)], "acero", "z", 8, tapas=False)
    pt = lambda k, z: V([(r0 + (r1 - r0) * z / h) * math.cos(math.pi * (k + .5) / 4), (r0 + (r1 - r0) * z / h) * math.sin(math.pi * (k + .5) / 4), z])
    for k in range(8):
        for i, (a, b) in enumerate(((.65, 2.5), (2.5, 4.4), (4.4, h))):
            o.chapa([pt(k, a), pt(k + 1, a), pt(k + 1, b), pt(k, b)], ("verde", "verde2", "verde")[(i + k) % 3], e=.13, ch=.04, junta=.03)
            for u in (.15, .85):
                p = (pt(k, b) * (1 - u) + pt(k + 1, b) * u)
                n = V([math.cos(math.pi * (k + 1) / 4), math.sin(math.pi * (k + 1) / 4), .12])
                o.bulon(p + n * .12 - Z * .18, n, "oro", .07, .06)
        o.tubo([pt(k, .6) * V([1.05, 1.05, 1]), pt(k, h) * V([1.07, 1.07, 1])], .08, "acero", 4)
    for g in (0, 90, 180, 270):
        n = rot("z", g) @ X
        d = (r0 - (r0 - r1) * 4.6 / h) * math.cos(math.pi / 8) + .16
        if g in (0, 180):
            pendon(o, n * d + Z * 4.5, n, 1.0, 2.4)
        else:
            o.caja((0, 0, 0), (.1, .5, .8), "negro", r=rot("z", g), t=n * (d + .1) + Z * 3.4)
    colgante(o, V([math.cos(math.pi / 4), math.sin(math.pi / 4), 0]) * 2.25 + Z * 5.9, 1.3, 3.6, V([math.cos(math.pi / 4), math.sin(math.pi / 4), 0]), "lona", "oro", jiron=.4)
    o.en("cabeza", "torre")
    o.torno((0, 0, 0), [(2.2, -.1), (2.25, .12), (1.95, .15), (1.75, 2.0), (2.05, 2.05), (2.05, 2.3), (1.5, 2.3)], "verde", "z", 8, tapas=False)
    o.torno((0, 0, 0), [(2.32, -.12), (2.32, .1)], "oro", "z", 16, tapas=False)
    o.torno((0, 0, 0), [(1.72, 2.28), (1.6, 2.9), (1.75, 2.95), (1.75, 3.1), (1.1, 3.25), (.5, 3.4), (.45, 3.8)], "oro", "z", 14)
    for k in range(10):
        a = 2 * math.pi * k / 10
        o.caja((1.68, 0, 2.6), (.1, .3, .42), "negro", r=rot("z", math.degrees(a)))
    o.torno((.0, -.1, 3.7), [(.14, 0), (.14, .8), (.24, .85), (.24, 1.05), (.04, 1.5)], "oro", "z", 8)
    baranda(o, [(1.98 * math.cos(a), 1.98 * math.sin(a), 2.3) for a in np.linspace(math.pi / 8, 2 * math.pi + math.pi / 8, 9)], h=.55, paso=9)
    o.caja((0, 1.75, .95), (1.9, .7, 1.3), "acero", b=.15)
    o.caja((0, 2.0, 1.75), (1.6, .3, .25), "oro", b=.06)
    o.en("cabeza", "canon")
    for x in (-.45, .45):
        o.torno((x, 2.0, .95), [(.44, -.2), (.44, .35), (.36, .5)], "oro", "y", 12)
        canon(o, 2.3, .95, 6.3, .2, m="acero", aro="oro", x=x, n=11)


def centro(o):
    o.en("centro", "hull")
    c = (0, .2, 12.8)
    o.torno(c, [(3.35, 0), (3.35, .3), (3.1, .4), (3.0, 2.0), (3.4, 2.1), (3.4, 2.4), (3.0, 2.45)], "verde", "z", 20, tapas=False)
    o.torno(c, [(3.05, 2.4), (2.95, 3.4), (3.2, 3.45), (3.2, 3.65)], "verde2", "z", 20, tapas=False)
    o.torno(c, [(3.42, 2.1), (3.42, 2.3)], "oro", "z", 20, tapas=False)
    domo = [(3.0, 3.65), (2.92, 4.4), (2.6, 5.3), (2.0, 6.1), (1.2, 6.6), (.7, 6.75)]
    o.torno(c, domo, "verde", "z", 20, tapas=False)
    o.torno(c, [(3.22, 3.45), (3.22, 3.7)], "oro", "z", 20, tapas=False)
    for k in range(20):
        a = 2 * math.pi * k / 20
        rz = rot("z", math.degrees(a))
        o.caja((3.0, 0, 2.95), (.14, .42, .7), "vidrio", r=rz, t=c)
        if k % 2 == 0:
            o.tubo([V(c) + V([(q + .04) * math.cos(a), (q + .04) * math.sin(a), z]) for q, z in domo], .09, "oro", 4)
            o.caja((3.05, 0, 1.2), (.16, .55, 1.0), "negro", r=rz, t=c)
    for z, q in ((4.4, 2.96), (5.3, 2.64), (6.1, 2.04)):
        o.torno(c, [(q + .04, z - .06), (q + .07, z), (q, z + .07)], "oro", "z", 20, tapas=False)
    o.torno(c, [(.85, 6.7), (.85, 7.3), (1.0, 7.35), (1.0, 7.5), (.6, 7.8), (.2, 8.1), (.16, 8.6), (.03, 9.2)], "oro", "z", 12)
    # chimeneas
    for x, y, h, r in ((1.5, -5.0, 8.8, .6), (-1.6, -5.6, 7.8, .6), (.1, -7.2, 6.8, .5), (-3.0, 5.2, 4.6, .5)):
        z = 12.8 if y > -6.4 else 11.2
        z = 11.2 if y > 5 else z
        o.torno((x, y, z), [(r * 1.4, 0), (r * 1.4, .6), (r * 1.1, .8), (r, h), (r * 1.2, h), (r * 1.2, h + .35), (r * .85, h + .35), (r * .8, h - .5)], "acero", "z", 14, tapas=False)
        o.cil((x, y, z + h - .2), r * .82, .1, "negro", "z", 12)
        for u in (.3, .62, .9):
            o.torno((x, y, z + h * u), [(r * 1.12, 0), (r * 1.18, .1), (r * 1.12, .2)], "oro", "z", 14, tapas=False)
    garita(o, 2.6, 4.2, 13.2, .7, 1.6); garita(o, -2.6, 4.2, 13.2, .7, 1.6); garita(o, 3.0, -4.4, 13.2); garita(o, -3.0, -4.0, 13.2)
    o.caja((0, 5.6, 11.8), (3.0, 1.4, 1.2), "verde", b=.15)
    for x in (-.8, 0, .8):
        o.caja((x, 6.32, 11.9), (.45, .08, .6), "vidrio")
    pendon(o, (0, 7.6, 10.9), Y, 1.4, 1.8)


def construir():
    o = Obra()
    OR.modelar(o); carro(o); casco(o); torreon(o); centro(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    o.copias["fuste"] = [(mat(rot("z", 0) * e, (x, y, 9.0)) if x > 0 else ESX @ mat(rot("z", 0) * e, (-x, y, 9.0)), igual) for n, x, y, g, e in TT]
    for n, P in E.items():
        OR.colocar(o, n, P)
    GR.colocar(o)
    return o


ESCAPES = ("humo", "humo_2", "humo_3")
DISPAROS = GR.disparos(3, 4)
ANIMS = CUADROS


def huesos():
    H = {"hull": (None, (0, 0, 4)), "humo": ("hull", (1.5, -5.0, 22.1)), "humo_2": ("hull", (-1.6, -5.6, 21.1)), "humo_3": ("hull", (.1, -7.2, 18.5))}
    GR.huesos(H)
    for n, P in E.items():
        OR.huesos(H, n, P)
    return H


def pose(a, f):
    p, t, w = pose_general(a, f, GR.torres(), GR.tiros(3, 4), peso=.6)
    if a == "move":
        for k, n in enumerate(E):
            OR.pose(p, n, t, k * 1.57, cabeceo=.15)
    return p
