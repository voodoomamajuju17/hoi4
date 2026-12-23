"""Fortaleza Gran Zimbabue (APF), según arte/referencias/fortaleza_APF.png."""
from comun import *

MATS = {"oliva": dict(c=(84, 88, 58), r=.6, g=.8, s=1.2, pan=1.3), "oliva2": dict(c=(60, 64, 44), r=.62, g=.7, s=1.2, pan=1.3),
        "tierra": dict(c=(142, 50, 34), r=.58, g=.85, s=1.1, pan=1.3), "kente": dict(c=(214, 152, 34), r=.56, g=.75, s=.9, pan=2.),
        "goma": dict(c=(50, 44, 38), r=.85, me=0., g=.25, s=1.5, fi=(96, 80, 62)), "negro2": dict(c=(20, 18, 17), r=.6, g=.4, s=.4),
        "oro": dict(c=(150, 118, 62), r=.45, me=.7, g=.5, s=1.2), "solar": dict(c=(22, 40, 98), r=.12, me=.3, g=0., s=.3),
        "lona": dict(c=(110, 100, 68), r=.95, g=0., s=1.2), "madera": dict(c=(112, 80, 48), r=.85, g=.3, s=1.2), "acero": dict(c=(62, 62, 56), r=.55, me=.6, g=.5, s=1.1)}
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
RR, RW = 2.55, 2.5
EJES = {"1": (8.6, (2.35, 6.3)), "2": (2.95, (8.35,)), "3": (-2.95, (8.35,)), "4": (-8.6, (2.35, 6.3))}
RA, ZA, ZB = 11.0, 5.1, 7.0
GR = Bateria("torre", "torre", "canon", [("R", 6.1, 5.0, 7.35, -14, 1.1), ("L", -6.1, 5.0, 7.35, 14, 1.1)], (0, 1.9, .95), (0, 8.6, .95), retro=.8, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 10.0, -1.2, 7.25, -75, .62), ("B", -10.0, -1.2, 7.25, 75, .62), ("C", 7.6, -7.0, 7.25, -140, .62), ("D", -7.6, -7.0, 7.25, 140, .62)],
              (0, 1, .54), (0, 3.6, .54), amp=25, retro=.25)


def P(r, g, z):
    a = math.radians(g)
    return V([r * math.sin(a), r * math.cos(a), z])


def glifo(o, c, u, v, L):
    """Reloj de arena kente: dos triángulos negros enfrentados y dos rojos a los costados."""
    n = np.cross(u, v)
    for s in (1, -1):
        o.chapa([c + n * 0 + s * (-u * L * .5 + v * L * .62), c, c + s * (u * L * .5 + v * L * .62)][::-1], "negro2", e=.07, junta=.02, ch=.03)
        o.chapa([c + s * (u * L * .62 + v * L * .5), c + s * u * L * .1, c + s * (u * L * .62 - v * L * .5)][::-1], "tierra", e=.07, junta=.04, ch=.03)


def anillo(o):
    o.en("anillo", "hull")
    cols = ["oliva", "kente", "tierra", "oliva", "oliva2", "kente"]
    for k, m in enumerate(cols):
        a, b = k * 15 - 45, k * 15 - 30
        o.malla([P(RA, a, ZA), P(RA, b, ZA), P(RA, b, ZB), P(RA, a, ZB), P(RA - .9, a, ZB + .35), P(RA - .9, b, ZB + .35), P(RA - 1.6, a, ZA - .3), P(RA - 1.6, b, ZA - .3)],
                [(1, 0, 3, 2), (2, 3, 4, 5), (0, 1, 7, 6)], "acero")
        q = [P(RA, b, ZA), P(RA, a, ZA), P(RA, a, ZB), P(RA, b, ZB)]
        o.chapa(q, m, e=.28, ch=.12, junta=.04)
        o.chapa([P(RA, b, ZB), P(RA, a, ZB), P(RA - .9, a, ZB + .35), P(RA - .9, b, ZB + .35)], m if m != "kente" else "oliva2", e=.2, ch=.07, junta=.04)
        o.chapa([P(RA - 1.6, b, ZA - .3), P(RA - 1.6, a, ZA - .3), P(RA, a, ZA), P(RA, b, ZA)], "oliva2", e=.14, ch=.05)
        c = (q[0] + q[1] + q[2] + q[3]) / 4
        n = c * [1, 1, 0]
        n /= np.linalg.norm(n)
        u = np.cross(Z, n)
        if m == "kente":
            glifo(o, c + n * .28, u, Z, 1.15)
            for s in (1, -1):
                o.caja((0, 0, 0), (.12, .06, 1.7), "tierra", r=V([u, n, Z]).T, t=c + n * .3 + u * s * 1.12)
        else:
            for s in (1, -1):
                for w in (.7, -.7):
                    o.bulon(c + n * .28 + u * s * 1.1 + Z * w, n, "acero", .09, .07)
        if k in (0, 3):                       # argolla y faro
            o.torno((0, 0, 0), [(.4, -.09), (.4, .09), (.24, .09), (.24, -.09)], "acero", "x", 12, cerrado=True, r=V([u, n, Z]).T, t=c + n * .42 - Z * .85)
            o.caja((0, 0, 0), (.5, .3, .3), "acero", b=.05, r=V([u, n, Z]).T, t=c + n * .42 + Z * .1)
        if k in (2, 5):
            o.caja((0, 0, 0), (.9, .5, .4), "acero", b=.06, r=V([u, n, Z]).T, t=P(RA - .5, a + 4, ZA - .45))
            o.caja((0, .27, 0), (.6, .06, .2), "luz", r=V([u, n, Z]).T, t=P(RA - .5, a + 4, ZA - .45))
        # cubierta: dos coronas de chapas
        for r0, r1, mm in ((RA - .95, 7.6, "oliva2" if k % 2 else "acero"), (7.55, 4.2, "acero" if k % 2 else "oliva2")):
            o.chapa([P(r1, b, ZB + .28), P(r0, b, ZB + .28), P(r0, a, ZB + .28), P(r1, a, ZB + .28)], mm, e=.1, ch=.04)
    baranda(o, [P(RA - 1.2, g, ZB + .4) for g in (-28, -14, 0, 14, 28)], h=.75, paso=1.5, m="acero")


def base_(o):
    o.en("base", "hull")
    o.torno((0, 0, 0), [(RA - 1.7, ZB + .28), (RA - 1.7, ZA - .3), (6.4, 4.4), (6.2, 2.6), (5.4, 2.1)], "oliva2", "z", 16)
    # cajas blindadas del bajo, brazos de suspensión
    for x, y, w, l, h in ((0, 6.6, 2.6, 1.0, 2.4), (0, -6.6, 2.6, 1.0, 2.4)):
        o.caja((x, y, 3.6), (w, l, h), "oliva", b=.2)
        reja(o, (x, y + (.55 if y > 0 else -.55), 3.6), (1.6, .14, 1.3), 2, 5, "oruga")
    for s in (1, -1):
        for y in (0, 5.7, -5.7):
            o.caja((s * (6.6 if y == 0 else 5.6), y, 3.8), (1.4, 1.5 if y else 2.0, 2.4), "oliva", b=.22)
            o.caja((s * (7.35 if y == 0 else 6.35), y, 3.9), (.12, .9, 1.2), "oliva2", b=.04)
        o.caja((s * 6.9, 0, 5.0), (2.2, 1.6, .7), "tierra", b=.15)
    for y, xs in EJES.values():
        o.cil((0, y, RR + .1), .42, 2 * max(xs) - 2.0, "acero", "x", 10)
        for x in xs:
            for s in (1, -1):
                xi = s * (x - RW * .5 - .35)
                o.caja((xi, y, 3.9), (.5, .8, 2.6), "oliva2", b=.12)
                o.cil((xi, y + .75, 4.0), .2, 2.2, "claro", "z", 8)
                o.cil((xi, y + .75, 3.4), .3, 1.2, "acero", "z", 8, b=.04)
    # escaleras a los costados
    for s in (1, -1):
        escalera(o, (s * 11.32, .1, 1.3), (s * 11.32, .1, 7.3), Y, m="acero", w=.9, paso=.42)
        o.caja((s * 11.1, .1, 5.2), (.4, 1.2, .2), "acero")


def cupula(o):
    o.en("cupula", "hull")
    c = (0, -.6, ZB + .3)
    o.torno(c, [(4.0, 0), (3.9, .5), (3.55, 1.5)], "oliva", "z", 24, tapas=False)
    o.torno(c, [(3.62, 1.5), (3.3, 2.35)], "kente", "z", 24, tapas=False)
    o.torno(c, [(3.4, 2.35), (3.4, 2.5), (3.2, 2.5), (2.35, 4.3), (2.45, 4.35), (2.45, 4.5), (2.1, 4.5)], "oliva", "z", 24, tapas=False)
    o.torno(c, [(2.12, 4.5), (1.9, 5.4)], "acero", "z", 24, tapas=False)
    o.torno(c, [(2.2, 5.4), (2.2, 5.65), (1.7, 6.0), (1.0, 6.15), (1.0, 6.5), (.7, 6.6)], "oliva", "z", 24)
    for k in range(24):
        g = 15 * k
        rm = rot("z", -g)
        inc = math.degrees(math.atan2(.32, .85))
        o.malla([(-.4, 0, -.36), (.4, 0, -.36), (0, 0, .36), (0, .06, -.1)], [(1, 0, 3), (2, 1, 3), (0, 2, 3)], "tierra" if k % 2 else "negro2",
                r=rm @ rot("x", inc), t=V(c) + P(3.5, g, 1.93))
        if k % 2 == 0:
            o.caja((0, 0, 0), (.62, .14, .55), "vidrio", r=rm @ rot("x", 14), t=V(c) + P(2.06, g, 4.95))
            o.caja((0, 0, 0), (.16, .22, .95), "oliva2", r=rm @ rot("x", 14), t=V(c) + P(2.06, g + 15, 4.95))
    for k in range(6):
        o.caja((0, 0, 0), (.9, .5, .8), "oliva2", b=.1, r=rot("z", -60 * k - 30), t=V(c) + P(3.95, 60 * k + 30, .5))
    o.en("cupula", "radar")
    b = V(c) + [0, 0, 6.5]
    o.cil(tuple(b + [0, 0, .5]), .34, 1.2, "acero", "z", 10)
    o.caja(tuple(b + [0, 0, 1.2]), (1.8, .4, .3), "acero", b=.05)
    for x, h, m in ((-.55, 3.4, "acero"), (.45, 4.0, "kente")):
        o.caja(tuple(b + [x, .1, 1.2 + h / 2]), (.62, .3, h), "oruga")
        for k in range(int(h / .42)):
            o.caja(tuple(b + [x, .28, 1.5 + k * .42]), (.56, .12, .26), m)
    for x, h in ((-1.05, 3.2), (1.0, 2.4)):
        o.cil(tuple(b + [x, -.1, 1.0 + h / 2]), .11, h, "acero", "z", 7)
    o.en("cupula", "antena")
    antena(o, 2.6, -3.4, ZB + .4, 4.2, base="acero"); antena(o, -2.9, -3.0, ZB + .4, 3.4, base="acero")


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(2.0, -.1), (2.0, .2), (1.75, .2), (1.75, .45), (1.0, .45)], "acero", "z", 22, tapas=False)
    k0 = len(o.partes)
    T = [(2.0, .8, .95, .7, .5, .95, 1.4), (1.1, 1.45, 1.65, 1.25, .45, .95, 1.75), (-1.0, 1.5, 1.75, 1.3, .45, 1.0, 1.85), (-2.6, 1.3, 1.5, 1.1, .5, 1.0, 1.75)]
    coraza(o, T, "acero", ["oliva", "tierra", "oliva"], ["oliva", "oliva2", "oliva"], e=.14, ch=.05, falda=["oliva", "tierra", "oliva2"])
    placa(o, (1.68, .55, 1.05), Y, V([-.25, 0, .97]), .7, 1.0, "kente", e=.12)
    glifo(o, V([1.8, .55, 1.08]), Y, V([-.25, 0, .97]), .55)
    o.caja((1.75, -1.5, 1.2), (.5, 1.2, .8), "lona", b=.12)
    espejar(o, k0)
    o.caja((0, -3.0, 1.2), (2.2, .8, .9), "lona", b=.15)
    o.cil((.5, -.6, 2.0), .5, .3, "oliva2", "z", 14, b=.06)
    o.caja((.5, -.3, 2.4), (.7, .5, .45), "acero", b=.06)
    o.cil((.5, .35, 2.45), .07, 1.1, "oruga", "y", 7)
    o.caja((-.6, .3, 2.05), (.5, .5, .35), "acero", b=.05); o.caja((-.6, .56, 2.08), (.34, .04, .2), "vidrio")
    o.en("torre", "canon")
    o.caja((0, 2.0, .95), (1.5, .7, .8), "oliva", b=.14)
    for x in (-.36, .36):
        canon(o, 2.3, .95, 6.2, .19, m="oliva2", aro="acero", x=x, n=12)


def carga(o):
    o.en("carga", "hull")
    z = ZB + .38
    for x, y, w, l, h, m, g in ((4.6, -6.2, 2.0, 2.0, 1.7, "madera", 12), (4.6, -6.2, 1.5, 1.5, 2.8, "madera", 25), (7.4, -4.4, 1.8, 1.8, 1.9, "tierra", 30), (1.9, -7.6, 2.4, 1.6, 1.5, "oliva2", 0),
                                (-1.6, -7.6, 2.6, 1.8, 1.7, "lona", 5), (-4.6, -6.0, 2.4, 2.0, 1.6, "madera", -20), (-7.4, -3.8, 1.8, 2.4, 1.4, "oliva2", -8), (1.8, 7.8, 2.4, 1.7, 1.0, "madera", 0), (-1.4, 7.6, 2.8, 1.7, 1.1, "oliva2", 0),
                                (4.9, 1.0, 1.4, 1.4, .9, "madera", 10), (-4.9, .6, 1.4, 1.6, 1.0, "lona", -6)):
        o.mover(mat(rot("z", g), (x, y, z)))
        cajon(o, (0, 0, h / 2), (w, l, h), m, fleje="kente" if m == "tierra" else "acero")
        if m == "oliva2":
            reja(o, (0, l / 2 + .03, h / 2), (w * .7, .12, h * .6), 2, 5, "oruga")
        o.volver()
    for x, y, g in ((6.6, -.9, -50), (-6.6, -1.0, 50), (3.4, -4.4, -160), (-3.6, -4.0, 160)):
        o.mover(mat(rot("z", g), (x, y, z)))
        r = rot("x", 32)
        o.caja((0, 0, 0), (2.0, 1.5, .12), "acero", b=.03, r=r, t=(0, 0, .75))
        for i in range(4):
            for j in range(3):
                o.caja((-.72 + i * .48, -.46 + j * .46, .07), (.43, .41, .05), "solar", r=r, t=(0, 0, .75))
        for s in (-.7, .7):
            o.tubo([(s, -.4, 0), (s, -.4, .95)], .06, "acero", 4)
        o.volver()


GRUA = mat(rot("z", -118), (5.4, -8.0, ZB + .4))
PUNTA = None


def grua(o):
    global PUNTA
    o.en("grua", "grua")
    o.cil((0, 0, .5), 1.0, 1.0, "acero", "z", 16, b=.1)
    o.caja((0, -.2, 1.6), (1.5, 1.7, 1.4), "tierra", b=.2)
    o.caja((.95, .1, 1.7), (.7, 1.1, 1.2), "oliva", b=.1); o.caja((.95, .67, 1.85), (.5, .06, .6), "vidrio")
    r = rot("x", -62)
    b = V([0, -.3, 2.2])
    o.caja((0, 0, 2.6), (.8, .95, 5.2), "tierra", b=.1, r=r, t=b, afina=(.85, .8))
    o.caja((0, 0, 6.2), (.58, .68, 3.0), "tierra", b=.07, r=r, t=b, afina=(.9, .85))
    for k in (1.0, 2.4, 3.8, 5.15):
        o.caja((0, 0, k), (.92, 1.05, .16), "acero", r=r, t=b)
    q = r @ V([0, 0, 7.8]) + b
    o.cil(tuple(q), .42, .8, "acero", "x", 12, b=.06)
    o.tubo([(.0, .9, 1.5), tuple(r @ V([0, .3, 3.4]) + b)], .15, "claro", 8)
    PUNTA = q + V([0, .35, -.2])
    o.en("grua", "gancho")
    gancho(o, tuple(PUNTA), 1.8, m="kente")


def construir():
    o = Obra()
    ruedota(o, "rueda", "eje", RR, RW, llanta="oliva2", cubo="oliva", tacos=10)
    anillo(o); base_(o); cupula(o); torre(o); carga(o); grua(o)
    torreta(o, m1="oliva", m2="oliva2", aro="acero", L=2.2, r=.09, dos=True)
    o.copias["anillo"] = [(mat(rot("z", 90 * k)), igual) for k in range(4)]
    o.copias["rueda"] = [((np.eye(4) if s > 0 else ESX) @ mat(None, (x, y, RR + .1)), suf(n)) for n, (y, xs) in EJES.items() for x in xs for s in (1, -1)]
    GR.colocar(o); BAT.colocar(o)
    o.copias["grua"] = [(GRUA, igual)]
    return o


ESCAPES = ("left_exhaust", "right_exhaust")
DISPAROS = (*GR.disparos(3, 6), *BAT.disparos(14, 3))
ANIMS = CUADROS


def huesos():
    if PUNTA is None:
        construir()
    H = {"hull": (None, (0, 0, 4)), "antena": ("hull", (0, -3, 7.5)), "radar": ("hull", (0, -.6, 13.6)), "grua": ("hull", tuple(GRUA[:3, 3])),
         "gancho": ("grua", tuple((GRUA @ V([*PUNTA, 1]))[:3])), "left_exhaust": ("hull", (-3.2, -7, 9)), "right_exhaust": ("hull", (3.2, -7, 9))}
    for n, (y, _) in EJES.items():
        H[f"eje_{n}"] = (None, (0, y, RR + .1))
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_general(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(3, 6), *BAT.tiros(14, 3)], antenas=["antena"])
    s = math.sin
    p["radar"] = (rot("z", 360 * t if a == "idle" else 25 * s(w)), (0, 0, 0))
    if a == "idle":
        p["grua"] = (rot("z", 22 * (.5 - .5 * math.cos(w))), (0, 0, 0))
    p["gancho"] = (rot("x", 4 * s(w)) @ rot("y", 4 * s(w + 1)), (0, 0, 0))
    if a == "move":
        for k, n in enumerate(EJES):
            p[f"eje_{n}"] = (rot("x", -72 * t), (0, 0, .05 * (1 + s(w + k * 1.4))))
    return p
