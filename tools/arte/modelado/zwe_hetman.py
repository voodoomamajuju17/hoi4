"""Fortaleza Rodante del Hetman (ZWE), según arte/referencias/fortaleza_ZWE.png."""
from comun import *

_o = dict(ox=.72, pan=1.1, me=.35)
MATS = {"chapa": dict(c=(112, 106, 88), r=.6, g=.9, s=1.3, **_o), "chapa2": dict(c=(66, 62, 56), r=.62, g=.8, s=1.3, **_o), "verde": dict(c=(84, 82, 62), r=.62, g=.8, s=1.3, **_o),
        "rojo": dict(c=(112, 42, 32), r=.6, g=1.1, s=1.3, ox=.6, pan=1.1, me=.2), "acero": dict(c=(60, 54, 48), r=.6, me=.55, g=.7, s=1.3, ox=.7), "oruga": dict(c=(44, 40, 37), r=.62, me=.55, g=.6, s=1.2, ox=.5),
        "oro": dict(c=(128, 108, 66), r=.5, me=.6, g=.5, s=1.3, ox=.45), "cupula": dict(c=(136, 110, 52), r=.42, me=.75, g=.6, s=1.2, c2=(78, 88, 62), cm=.9, cu=.45, cb=.1, ox=.3),
        "tela": dict(c=(128, 26, 22), r=.95, g=0., s=.9), "crin": dict(c=(20, 17, 17), r=.95, g=0., s=.2), "tubo": dict(c=(76, 74, 60), r=.5, me=.5, g=.7, s=1., ox=.55), "goma": dict(c=(56, 48, 42), r=.65, me=.5, g=.5, s=1.3, ox=.5, fi=(120, 108, 94))}
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
OR = Oruga(1.95, 7, 6, 2.7)
CARROS = {f"{l}{i}": S @ mat(None, (4.75, y, 0)) for i, y in enumerate((9.6, -1.7, -13.0)) for l, S in (("R", np.eye(4)), ("L", ESX))}
TORRE = (0, 9.4, 9.3)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 5.3, 4.2, 9.5, -38, .95), ("B", -5.3, 4.2, 9.5, 38, .95), ("C", 4.4, -6.0, 11.0, -62, .95), ("D", -4.4, -6.0, 11.0, 62, .95), ("E", 0, -16.6, 9.1, 180, 1.1)], (0, 1, .54), (0, 4.4, .54), retro=.45, amp=16)


def bloque(o, y0, y1, w, z0, z1, mats, col=1.9, talud=.25, e=.14, filas=2):
    """Bloque de casco (mitad derecha) forrado de chapas remendadas al azar."""
    rng = np.random.default_rng(int(abs(y0 * 31 + z1 * 7 + w)))
    wt = w - talud
    o.loft([[(0, y, z0), (w, y, z0), (wt, y, z1), (0, y, z1)] for y in (y1, y0)], "acero")
    n = max(1, int(round((y1 - y0) / col)))
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        cortes = [0, *sorted(rng.uniform(.3, .7, filas - 1)), 1]
        for u, v in zip(cortes, cortes[1:]):
            q = lambda y, k: V([w + (wt - w) * k, y, z0 + (z1 - z0) * k])
            m = mats[rng.integers(len(mats))]
            o.chapa([q(a, u), q(b, u), q(b, v), q(a, v)], m, e=e * rng.uniform(.7, 1.5), ch=.05, junta=.025)
            if rng.random() < .7:
                for yy in (a + .2, b - .2):
                    for k in (u + .08, v - .08):
                        o.bulon(q(yy, k) + X * e * 1.05, (1, 0, .05), "acero", .08, .07)
        o.chapa([(wt, a, z1), (wt, b, z1), (wt * .5, b, z1), (wt * .5, a, z1)], mats[rng.integers(len(mats))], e=.1)
        o.chapa([(wt * .5, a, z1), (wt * .5, b, z1), (.02, b, z1), (.02, a, z1)], mats[rng.integers(len(mats))], e=.1)
    for y, s in ((y1, 1), (y0, -1)):
        k = max(1, int(round(w / 1.8)))
        for i in range(k):
            for u, v in ((0, .5), (.5, 1)):
                f = lambda x, h: V([x * (w + (wt - w) * h) / w, y, z0 + (z1 - z0) * h])
                a, b = w * i / k, w * (i + 1) / k
                q = [f(a, u), f(b, u), f(b, v), f(a, v)]
                o.chapa(q if s < 0 else q[::-1], mats[rng.integers(len(mats))], e=e)


def carro(o):
    OR.apoyos(o, "carro", "hull", cubo="acero", n=6)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        OR.rueda(o, "carro", h, y, 1.4, cubo="acero")
    o.en("carro", "hull")
    x, L = 1.42, OR.recta / 2
    o.losa([(-L - .2, 1.5), (L + .2, 1.5), (L + .8, 2.6), (L + .1, 3.7), (-L - .1, 3.7), (-L - .8, 2.6)], 1.25, x + .1, "acero", ch=.05)
    o.losa([(-L + .1, 1.7), (L - .5, 1.7), (L + .3, 2.7), (L - .2, 3.5), (-L + .1, 3.5)], x + .1, x + .28, "chapa", ch=.06)
    o.losa([(-L - .55, 2.6), (-L, 1.75), (-L, 3.45)], x + .1, x + .28, "rojo", ch=.05)
    o.caja((x + .34, .4, 2.7), (.2, 1.5, .5), "chapa2", b=.05)
    for y in np.linspace(-L + .3, L - .6, 6):
        for z in (1.85, 3.35):
            o.bulon((x + .28, y, z), (1, 0, 0), "acero", .08, .07)


def casco(o):
    o.en("casco", "hull")
    o.caja((1.6, -1.6, 2.9), (3.2, 31, 2.2), "acero", b=.2)
    # bandeja sobre las orugas
    o.caja((3.1, -1.6, 4.55), (6.4, 34.5, .4), "chapa2", b=.08)
    for y in np.arange(-18, 15.5, 2.4):
        o.caja((6.2, y, 4.5), (.35, .5, .8), "acero", b=.05)
    M = ["chapa", "chapa2", "verde", "chapa", "chapa2", "verde", "chapa", "chapa2", "chapa", "rojo", "verde"]
    bloque(o, 4.9, 15.2, 5.4, 4.75, 9.0, ["chapa", "verde", "chapa2", "chapa"], 2.05, .5)
    bloque(o, -8.4, 4.9, 5.9, 4.75, 8.6, M, 1.9, .2)
    bloque(o, -8.0, 4.4, 4.6, 8.6, 10.6, M, 2.05, .3, filas=1)
    bloque(o, -18.8, -8.4, 5.4, 4.75, 7.4, M, 1.75, .2)
    bloque(o, -14.4, -8.6, 4.2, 7.4, 9.6, M, 1.9, .3, filas=1)
    bloque(o, -18.4, -14.6, 3.2, 7.4, 8.9, M, 1.9, .2, filas=1)
    # contrafuertes
    for y, z, h, xw in ((4.7, 6.7, 4.0, 5.95), (-2.0, 6.7, 3.9, 6.1), (-8.3, 6.7, 4.0, 6.0), (-13.4, 6.1, 2.8, 5.6)):
        o.caja((xw, y, z), (.6, .7, h), "acero", b=.1, afina=(.7, .8))
    # -- frente de locomotora: cara inclinada, faros, reja y quitapiedras
    a, b = [(0, 15.2, 4.75), (5.4, 15.2, 4.75), (4.9, 15.2, 9.0), (0, 15.2, 9.0)], [(0, 17.0, 4.75), (4.6, 17.0, 4.75), (3.9, 16.2, 8.4), (0, 16.2, 8.4)]
    A, B = [V(p, dtype=float) for p in a], [V(p, dtype=float) for p in b]
    o.loft([[*B], [*A]], "acero")
    for x0, x1, m in ((.03, .34, "chapa2"), (.36, .68, "rojo"), (.7, 1, "chapa")):
        for u, v in ((0, .52), (.54, 1)):
            f = lambda x, h: (B[0] + (B[1] - B[0]) * x) * (1 - h) + (B[3] + (B[2] - B[3]) * x) * h
            o.chapa([f(x1, u), f(x0, u), f(x0, v), f(x1, v)], m if u else "chapa", e=.16)
    o.chapa([A[1], B[1], B[2], A[2]][::-1], "verde", e=.16)
    o.chapa([A[3], A[2], B[2], B[3]], "chapa", e=.16)
    o.torno((3.1, 16.65, 7.3), [(.62, -.5), (.62, .3), (.7, .32), (.7, .45), (.5, .45), (.44, .2)], "oro", "y", 16, tapas=False)
    o.cil((3.1, 16.9, 7.3), .5, .1, "luz", "y", 14)
    # quitapiedras: hojas verticales en cuña
    n = 6
    for i in range(n):
        x0, x1 = 5.7 * i / n, 5.7 * (i + 1) / n
        fa = lambda x: 19.9 - .16 * x
        ar = lambda x: 17.4 - .06 * x
        o.chapa([(x1, fa(x1), .45), (x0, fa(x0), .45), (x0 * .92, ar(x0), 4.9), (x1 * .92, ar(x1), 4.9)], "rojo" if i % 3 == 1 else "acero", e=.22, ch=.1, junta=.05)
    o.malla([(0, 19.8, .45), (5.7, 18.9, .45), (5.2, 17.0, 4.9), (0, 17.3, 4.9), (0, 17.0, .9), (5.6, 16.6, .9)], [(0, 1, 2, 3), (3, 2, 5, 4), (1, 0, 4, 5), (1, 5, 2)], "acero")
    o.caja((2.6, 17.3, 5.0), (5.4, .6, .5), "rojo", b=.08)
    for z in (1.6, 3.4):
        o.tubo([(5.2, 18.4 - (z - 1.6) * .5, z), (5.3, 15.2, z + .4)], .16, "acero", 6)
    for k in range(7):
        o.torno((4.6 + .05 * math.sin(k), 17.35, 6.6 - k * .3), [(.17, -.05), (.17, .05), (.09, .05), (.09, -.05)], "oruga", "x" if k % 2 else "y", 7, cerrado=True)
    baranda(o, [(5.9, 14.6, 4.8), (5.9, 10.0, 4.8)], m="acero", h=.9)
    # casamatas y cañones de costado (fijos)
    for y, z, x in ((7.3, 6.6, 5.2), (.6, 6.4, 5.9), (-10.8, 6.0, 5.4)):
        o.caja((x + .5, y, z), (1.4, 1.6, 1.3), "verde", b=.18)
        o.cil((x + 1.2, y + .3, z), .36, .5, "acero", "x", 10, b=.05)
        canon(o, 0, 0, 3.0, .13, x=0, aro="acero", n=8) if False else None
        r = rot("z", -58)
        o.torno((0, 0, 0), [(.2, 0), (.2, .8), (.13, .85), (.12, 2.6), (.18, 2.65), (.18, 3.0)], "tubo", "y", 9, r=r, t=(x + 1.1, y + .3, z))
    # estandartes
    for y, z, w, h, x in ((4.0, 9.9, 1.6, 2.7, 4.62), (-1.9, 8.2, 1.5, 2.6, 5.85), (-4.2, 10.4, 1.7, 2.8, 4.6), (9.0, 8.7, 1.4, 2.5, 5.15), (-12.0, 9.2, 1.5, 2.3, 4.2), (-16.4, 7.2, 1.4, 2.0, 5.4)):
        colgante(o, (x + .22, y, z), w, h, X, "tela", "acero", jiron=.45)
    for y in (2.4, -6.6):
        escalera(o, (6.1, y, 4.9), (5.95, y, 8.7), Y, m="acero")
    # chimeneas chicas, cajas, tubos y reflectores del techo
    for x, y, z, h, r in ((3.0, -10.6, 9.6, 2.0, .3), (3.8, -10.0, 9.6, 1.5, .24), (2.2, -13.6, 9.6, 1.6, .26), (3.6, -.4, 10.6, 1.8, .22)):
        o.cil((x, y, z + h / 2), r, h, "acero", "z", 10, b=.03)
        o.cil((x, y, z + h - .1), r * 1.3, .16, "chapa2", "z", 10)
    for x, y, z, d in ((3.0, 2.6, 11.0, (1.4, 1.6, .8)), (3.3, -4.6, 11.0, (1.2, 1.2, .8)), (3.4, -16.4, 7.8, (1.6, 1.8, .8)), (4.6, -1.6, 9.0, (.9, 2.2, .7))):
        cajon(o, (x, y, z), d, "verde", "acero")
    o.tubo([(4.9, 4.2, 8.8), (5.1, -.6, 8.8), (5.1, -.8, 9.6), (4.6, -1.2, 9.8)], .13, "acero", 6)
    baranda(o, [(5.2, -9.0, 7.5), (5.2, -18.4, 7.5), (3.4, -18.6, 7.5)], m="acero", h=.8, paso=1.8)
    baranda(o, [(4.2, -8.8, 10.7), (4.2, 3.8, 10.7)], m="acero", h=.6, paso=2.0, dos=False)
    # ametralladoras múltiples del frente
    for k in range(3):
        o.torno((0, 0, 0), [(.09, 0), (.07, 1.7)], "tubo", "y", 6, r=rot("z", -12) @ rot("x", 14), t=(4.0 + k * .28, 13.6, 9.6))
    o.caja((4.3, 13.2, 9.4), (1.1, .9, .7), "chapa2", b=.08)


def centro(o):
    o.en("centro", "hull")
    # gran chimenea (atrás) y torre octogonal con cúpula bulbo
    c = (0, -11.2, 9.6)
    o.torno(c, [(1.6, 0), (1.6, .5), (1.25, .7), (1.15, 4.6), (1.4, 4.7), (1.4, 5.2), (1.0, 5.2), (.95, 3.6)], "chapa2", "z", 18, tapas=False)
    o.torno(c, [(1.24, 1.6), (1.22, 2.9)], "rojo", "z", 18, tapas=False)
    o.cil((0, -11.2, 13.6), .96, .1, "negro", "z", 14)
    for k in range(12):
        a = 2 * math.pi * k / 12
        o.bulon((1.24 * math.cos(a), -11.2 + 1.24 * math.sin(a), 11.0), (math.cos(a), math.sin(a), 0), "acero", .1, .1)
    t = (0, 0, 10.6)
    o.torno(t, [(3.5, 0), (3.4, 3.0), (3.6, 3.1), (3.6, 3.4), (2.9, 3.4), (2.8, 5.0), (3.05, 5.1), (3.05, 5.35), (2.5, 5.35), (2.45, 5.8), (2.7, 5.9), (2.7, 6.1), (2.1, 6.1)], "chapa", "z", 8, fase=.5, tapas=False)
    for k in range(8):
        r = rot("z", 45 * k)
        o.caja((0, 3.25, 1.6), (1.7, .16, 2.5), ("verde", "chapa2", "chapa", "chapa2")[k % 4], b=.05, r=r, t=t)
        o.caja((0, 2.66, 4.2), (.55, .2, .9), "negro", r=r, t=t)
        o.caja((0, 2.72, 4.75), (.8, .2, .16), "oro", r=r, t=t)
        o.caja((1.24, 3.0, 1.6), (.3, .3, 2.9), "acero", r=rot("z", 45 * k), t=t)
        o.torno((0, 0, 0), [(.24, 0), (.3, .3), (.05, .9)], "cupula", "z", 6, r=r, t=tuple(V(t) + r @ V([1.35, 3.2, 3.4])))
    # bulbo con gajos
    b = (0, 0, 16.6)
    perf = [(2.1, 0), (2.75, .6), (3.0, 1.3), (2.85, 2.1), (2.2, 3.0), (1.3, 3.8), (.62, 4.6), (.3, 5.4), (.2, 5.9)]
    o.torno(b, perf, "cupula", "z", 24, tapas=False)
    for k in range(12):
        a = 2 * math.pi * k / 12
        o.tubo([(r * 1.012 * math.cos(a), r * 1.012 * math.sin(a), b[2] + z) for r, z in perf], .055, "oro", 4)
    o.torno((0, 0, 22.4), [(.2, 0), (.42, .2), (.42, .5), (.14, .7), (.09, 2.2), (.02, 2.6)], "oro", "z", 8)
    # estandartes de la torre
    for g in (0, 90, 270):
        d = rot("z", g) @ V([0, 1., 0])
        colgante(o, V([0, 0, 13.6]) + d * 3.5, 1.7, 2.9, d, "tela", "acero", jiron=.5)
    for x, y, z, h in ((4.2, 3.4, 10.6, 4.6), (-4.2, 3.4, 10.6, 4.6), (3.4, -8.2, 10.0, 4.4), (-3.4, -8.2, 10.0, 4.4), (0, -15.6, 9.0, 3.6)):
        o.cil((x, y, z + h / 2), .08, h, "acero", "z", 6)
        o.torno((x, y, z + h), [(.1, 0), (.14, .15), (.02, .5)], "oro", "z", 6)


FL = {"1": (4.2, 3.4, 15.0), "2": (-4.2, 3.4, 15.0), "3": (0, 0, 24.4), "4": (3.4, -8.2, 14.2), "5": (-3.4, -8.2, 14.2)}


def banderas(o):
    bandera(o, "bandera", "bandera", (0, -.08, 0), 1.7, 1.5, "tela", puntas=.5, caida=.35)
    bandera(o, "bandera", "bandera", (0, -.6, .1), 2.8, .7, "crin", ondas=1.1, puntas=.8, caida=.35, n=9)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(3.2, -.4), (3.2, .2), (2.8, .2), (2.8, .5), (2, .5)], "acero", "z", 28, tapas=False)
    k0 = len(o.partes)
    T = [(3.0, 1.5, 1.6, 1.4, .55, 1.3, 2.4), (2.2, 2.6, 2.75, 2.3, .5, 1.3, 2.7), (-1.6, 2.8, 2.95, 2.5, .5, 1.3, 2.8), (-3.6, 2.2, 2.4, 1.9, .6, 1.3, 2.6)]
    coraza(o, T, "acero", ["verde", "chapa", "chapa2"], ["chapa", "verde", "chapa2"], e=.2, ch=.06, falda=["chapa", "rojo", "verde"])
    o.caja((3.0, -1.0, 1.6), (.6, 1.8, 1.0), "chapa2", b=.1)
    for y in np.linspace(-1.2, 1.9, 5):
        for z, x in ((.75, 3.05), (2.45, 2.75)):
            o.bulon((x, y, z), (1, 0, .1), "acero", .1, .09)
    espejar(o, k0)
    o.cil((1.0, -1.2, 3.1), .7, .6, "chapa2", "z", 14, b=.08)
    o.caja((1.0, -.55, 3.2), (.6, .1, .2), "vidrio")
    for k in range(4):
        o.torno((0, 0, 0), [(.08, 0), (.06, 1.5)], "tubo", "y", 6, r=rot("x", 28), t=(-1.6 + k * .26, -1.0, 3.2))
    o.caja((-1.2, -1.4, 3.1), (1.4, .9, .6), "acero", b=.06)
    o.en("canon", "canon")
    o.torno((0, 2.7, 1.55), [(1.15, -.3), (1.15, .3), (.95, .5), (.95, 1.1), (.75, 1.3)], "acero", "y", 18, tapas=False)
    canon(o, 3.8, 1.55, 11.2, .42, m="tubo", aro="acero", n=16, funda="chapa2")


ALZA = mat(None, TORRE) @ mat(None, (0, 2.8, 1.55)) @ mat(rot("x", 9)) @ mat(None, (0, -2.8, -1.55))


def construir():
    o = Obra()
    OR.modelar(o); carro(o); casco(o); centro(o); torre(o); banderas(o)
    torreta(o, m1="verde", m2="chapa", aro="acero", L=3.2, r=.13)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["carro"] = [(P, lambda h, n=n: h if h == "hull" else f"{h}_{n}") for n, P in CARROS.items()]
    for n, P in CARROS.items():
        OR.colocar(o, n, P, comp=True)
    o.copias["torre"], o.copias["canon"] = [(mat(None, TORRE), igual)], [(ALZA, igual)]
    o.copias["bandera"] = [(mat(rot("z", {"2": 14, "3": -20}.get(n, 0)) * (1.25 if n == "3" else 1), p), suf(n)) for n, p in FL.items()]
    BAT.colocar(o)
    return o


ESCAPES = ("humo", "left_exhaust")
DISPAROS = ((3, "muzzle_main"), *BAT.disparos(14, 4))
ANIMS = CUADROS


def huesos():
    q = lambda y: tuple((ALZA @ V([0, y, 1.55, 1]))[:3])
    H = {"hull": (None, (0, 0, 4)), "torre": ("hull", TORRE), "canon": ("torre", q(2.8)), "muzzle_main": ("canon", q(15.2)), "humo": ("hull", (0, -11.2, 15)), "left_exhaust": ("hull", (-3, -10.6, 11.8))}
    for n, p in FL.items():
        H[f"bandera_{n}"] = ("hull", p)
    BAT.huesos(H)
    OR.huesos_comp(H, CARROS)
    return H


def pose(a, f):
    c, s = math.cos(math.radians(9)), math.sin(math.radians(9))
    p, t, w = pose_general(a, f, [("torre", 7, .5), *BAT.torres()], [("canon", (0, -c, -s), 1.5, 3), *BAT.tiros(14, 4)], banderas=[f"bandera_{n}" for n in FL], peso=.7)
    if a == "move":
        OR.pose_comp(p, CARROS, t)
    return p
