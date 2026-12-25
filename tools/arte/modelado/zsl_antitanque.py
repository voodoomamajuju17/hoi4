"""Antitanque de Nueva Seleucia, la Sarisa: "Seis metros de pica y nadie llegaba a tocar al que la llevaba." Cañón de rieles sobre un chasis bajo de orugas: dos barras
de cobre de punta a punta, los anillos que las aprietan y, atrás, el banco de condensadores. El escudo redondo de los argiráspides le cubre la cara."""
from zsl_estilo import *

ANIMS = {"idle": 96, "move": 24, "attack": 84}
OR = Oruga(R=1.25, nr=8, ns=16, ancho=1.75)
CX, CY = 2.95, -.6
P0 = {"D": mat(None, (CX, CY, 0)), "I": ESX @ mat(None, (CX, CY, 0))}
MUN = (0, 1.3, 6.75)
LR = 13.6                                                           # largo de los rieles desde los muñones
FLAG = (-1.55, -7.3, 10.6)
SEC = [(7.7, ((1.0, 1.7), (1.6, 1.9), (1.6, 2.3), (1.2, 2.55), (.9, 2.6))), (4.6, ((1.6, 1.3), (1.95, 1.9), (2.0, 3.2), (1.7, 3.8), (1.35, 3.95))), (1.6, ((1.6, 1.3), (1.95, 1.9), (2.2, 3.5), (1.8, 4.15), (1.4, 4.3)))]
ATR = [(-1.2, ((2.0, 2.9), (2.5, 3.3), (2.5, 4.4), (2.1, 5.4), (1.6, 5.6))), (-3.0, ((2.0, 2.9), (2.55, 3.3), (2.55, 4.7), (2.1, 5.9), (1.6, 6.1))), (-6.0, ((2.0, 2.9), (2.55, 3.3), (2.55, 4.6), (2.1, 5.7), (1.6, 5.9))), (-7.7, ((1.7, 2.9), (2.2, 3.2), (2.2, 4.0), (1.8, 4.8), (1.35, 4.95)))]


def casco(o):
    o.en("casco", "hull")
    carroceria(o, SEC, ["arena2", ("arena", "violeta"), "arena", "arena2"], ("arena", None)); q = carroceria(o, ATR, ["arena2", ("arena2", "arena", "arena2"), ("arena", "arena", "arena"), "arena2"], ("arena", None, "arena"))
    # banco de condensadores: tres botellones por lado con sus aislantes
    for i, y in enumerate((-2.3, -4.0, -5.7)):
        o.cil((2.95, y, 4.95), .62, 1.5, "cobre", "z", 14, b=.08); o.torno((2.95, y, 5.68), [(.5, 0), (.56, .08), (.4, .2), (.5, .28), (.36, .4), (.44, .48), (.2, .62), (.01, .66)], "aislante", "z", 12)
        o.torno((2.95, y, 4.3), [(.66, 0), (.7, .06), (.7, .24), (.64, .3)], "bronce", "z", 14, tapas=False); o.torno((2.95, y, 5.3), [(.64, 0), (.68, .05), (.68, .16), (.64, .2)], "bronce", "z", 14, tapas=False)
        o.tubo([(2.95, y, 6.2), (2.7, y + .1, 6.75), (1.7, y + .35, 6.75), (.95, y + .6, 6.35)], .13, "cobre", 7)
    o.caja((2.95, -4.0, 4.02), (1.5, 5.4, .2), "acero", b=.03)
    # guardabarros y faldones
    o.caja((CX, CY + .1, 2.98), (1.95, 14.0, .14), "arena", b=.03)
    for y, g in ((6.95, -36), (-8.1, 36)):
        o.caja((0, 0, 0), (1.95, 1.2, .12), "arena", b=.03, r=rot("x", g), t=(CX, y, 2.66))
    for k in range(6):
        o.caja((CX + 1.0, 5.2 - 2.3 * k, 2.5), (.12, 2.16, 1.0), "arena" if k % 2 else "arena2", b=.04)
    o.caja((CX + 1.08, -.55, 2.2), (.05, 13.6, .1), "bronce")
    for y in (4.7, 2.9):
        cajon(o, (CX, y, 3.35), (1.3, 1.5, .6), "arena2", "bronce")
    o.caja((2.7, -4.6, 3.55), (.1, 5.0, .42), "violeta", b=.02); meandro(o, (2.765, -4.6, 3.55), Y, Z, 4.8, .32)
    o.caja((1.2, 7.75, 2.2), (.45, .3, .34), "arena2", b=.05); o.cil((1.2, 7.92, 2.2), .14, .07, "luz", "y", 9); o.caja((1.7, -7.85, 3.7), (.4, .14, .28), "rojo", b=.03)
    for s in (0,):
        o.tubo([(2.2, -7.0, 3.6), (2.5, -7.9, 3.7), (2.45, -8.5, 4.1)], .2, "quemado", 8)
    # visor del casco: periscopios y ranura
    for y in (2.2, 3.0):
        o.caja((1.72, y, 4.18 - .1 * (y - 2.2)), (.3, .5, .28), "negro2", b=.04); o.caja((1.88, y, 4.2 - .1 * (y - 2.2)), (.05, .36, .15), "vidrio")


def medio(o):
    o.en("medio", "hull")
    o.caja((0, -.4, 1.75), (3.6, 15.4, 1.1), "negro2", b=.14); o.caja((0, -4.4, 3.1), (4.6, 6.6, .5), "negro2", b=.05)
    a, b = V([0, 7.7, 2.6]), V([0, 4.6, 3.95]); u = unir(b - a); n = unir(np.cross(b - a, X)); sello(o, (a + b) / 2 + n * .12, -X, u, 1.7, 1.7, .66)
    o.cil((0, MUN[1], 4.25), 1.35, .3, "bronce", "z", 20, b=.04)
    placa(o, (0, -7.86, 4.0), X, Z, 2.6, 1.3, "arena2", e=.12, corte=.22); peligro(o, (0, -8.0, 4.0), X, Z, 1.8, .3)
    # radiador del banco
    reja(o, (0, -4.5, 6.2), (2.4, 2.6, .3), 1, 9, m="acero", marco="negro2")
    # espolones: dos rejas que se clavan
    antena(o, 1.3, -6.9, 5.4, 4.6, "acero", "bronce")


def rejas(o):
    o.en("reja", "reja_D")
    o.cil((0, 0, 0), .3, .5, "bronce", "x", 9, b=.04); o.tubo([(0, 0, 0), (.05, -1.1, .2), (.05, -1.9, -.3)], .2, "acero", 8)
    o.losa([(-1.7, .3), (-2.1, .2), (-2.45, -.9), (-2.0, -.9)], -.75, .85, "hierro", ch=.05)
    P = (1.35, -7.5, 2.0); o.copias["reja"] = [(mat(None, P), igual), (ESX @ mat(None, P), lambda h: "reja_I")]


def sarisa(o):
    """Origen en los muñones; los rieles hacia +Y."""
    o.en("sarisa", "arma")
    o.cil((0, 0, 0), .7, 2.3, "hierro2", "x", 14, b=.06); o.cil((0, 0, 0), .42, 2.45, "bronce", "x", 10, b=.04)
    for s in (1, -1):
        o.losa([(-1.1, -.85), (1.0, -.85), (.5, .55), (-.6, .55)], s * 1.3 - .14, s * 1.3 + .14, "arena", ch=.04)
    o.cil((0, 0, -1.45), 1.15, 1.7, "hierro2", "z", 16, b=.08); o.cil((0, 0, -.85), 1.5, .22, "bronce", "z", 18, b=.04)
    # el escudo: cuenco de plata con el sol, abierto al medio para la pica
    o.mover(mat(rot("z", 90) @ rot("y", 0), (0, 1.55, .2)))
    o.torno((0, 0, 0), [(2.6, -.25), (2.6, -.1), (2.3, .12), (1.6, .42), (.95, .56), (.75, .5), (.75, -.3)], "plata", "x", 30, tapas=False); o.torno((0, 0, 0), [(.75, -.45), (2.2, -.2), (2.6, -.3)][::-1], "hierro2", "x", 26, tapas=False)
    o.torno((0, 0, 0), [(2.52, -.34), (2.74, -.24), (2.74, -.02), (2.5, .04)], "bronce", "x", 30, tapas=False); o.torno((0, 0, 0), [(.98, .53), (.98, .66), (.72, .66), (.72, .4)], "bronce", "x", 20, tapas=False)
    o.volver()
    z = lambda r: 1.55 + .56 - .49 * ((r - .95) / 1.65) ** 1.7 + .05 if r > .95 else 2.2
    for i in range(16):                                               # rayos sobre el cuenco
        t, r1 = 2 * math.pi * i / 16, 2.28 if i % 2 == 0 else 1.75
        d = lambda r, a: V([r * math.cos(t + a), z(r), .2 + r * math.sin(t + a)])
        m = (1.1 + r1) / 2; P = [d(1.08, .15), d(m, .06), d(r1, 0), d(m, -.06), d(1.08, -.15)]
        o.malla(P, [(0, 1, 3, 4), (1, 2, 3)] if np.cross(P[1] - P[0], P[4] - P[0])[1] > 0 else [(4, 3, 1, 0), (3, 2, 1)], "oro_p")
    # rieles de cobre, lomos aislantes y anillos
    o.en("sarisa", "rieles")
    for s in (1, -1):
        o.loft([[V([s * (.13 + .17 * k) + x * .15 * k, y, zz * .34 * k]) for x, zz in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))] for y, k in ((-3.6, 1.), (LR - 2.2, .9), (LR, .5))], "cobre")
        o.loft([[V([x * .34 * k, y, s * (.42 * k) + zz * .12 * k]) for x, zz in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))] for y, k in ((-3.4, 1.), (LR - 2.6, .85))], "aislante")
    for i in range(11):
        y = -2.9 + 1.32 * i
        if 1.0 < y < 2.4:
            continue
        k = 1.12 - .022 * i; o.torno((0, y, 0), [(.6 * k, -.17), (.72 * k, -.12), (.72 * k, .12), (.6 * k, .17), (.52 * k, .1), (.52 * k, -.1)], "hierro" if i % 3 else "bronce", "y", 8, cerrado=True, tapas=False)
    o.caja((0, -2.6, 0), (1.5, 2.2, 1.35), "arena2", b=.12); o.caja((0, -2.6, .74), (1.0, 1.5, .14), "violeta", b=.03); o.caja((0, -3.9, 0), (1.0, .5, .9), "acero", b=.08)
    # moharra: las dos hojas de la boca
    for s in (1, -1):
        lamina(o, [(s * .2, LR - 1.2, 0), (s * .55, LR - 1.0, 0), (s * .42, LR + .2, 0), (s * .14, LR + .9, 0)], Z, "plata", e=.12, dorso="plata", ch=.02)
        lamina(o, [(s * .2, LR - 1.2, -.02), (s * .55, LR - 1.0, -.02), (s * .42, LR + .2, -.02), (s * .14, LR + .9, -.02)], -Z, "plata", e=.1, dorso="plata", ch=.02)
    # punteria
    o.en("sarisa", "arma")
    o.caja((1.6, .5, .75), (.6, 1.2, .7), "arena2", b=.08); o.cil((1.6, 1.15, .75), .2, .1, "lente", "y", 10)
    for s in (1, -1):
        o.tubo([(s * .5, -3.4, .3), (s * 1.0, -4.0, .2), (s * 1.0, -3.6, -.5), (s * .8, -2.6, -1.0)], .14, "cobre", 7)
    o.copias["sarisa"] = [(mat(None, MUN), igual)]
    # el arco entre los rieles: escondido hasta que tira
    o.en("arco", "arco"); o.torno((0, 0, 0), [(.02, 0), (.22, .4), (.13, 5.0), (.3, 7.4), (.16, 8.6), (.02, 11.0)], "plasma", "y", 8); o.copias["arco"] = [(mat(None, V(MUN) + V([0, 3.2, 0])), igual)]


MATS = MATS | {"plasma": dict(c=(214, 176, 255), r=1., g=0., s=0., ba=0.)}


def construir():
    o = Obra()
    casco(o); medio(o); rejas(o); sarisa(o)
    OR.modelar(o); OR.apoyos(o, "apoyos", "carro", cubo="bronce", r=.46)
    for g, h, y in (("motriz_f", "curvaf", OR.recta / 2), ("motriz_r", "curvar", -OR.recta / 2)):
        motriz(o, OR, g, h, y, OR.ancho / 2, llanta="arena2")
    for g in ("apoyos", "motriz_f", "motriz_r"):
        o.copias[g] = [(P, suf(n)) for n, P in P0.items()]
    for n, P in P0.items():
        OR.colocar(o, n, P)
    pabellon(o, FLAG, 4.9, 2.4, 1.6, .55)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.libres = {"arco"}
    return o


ESCAPES = ()
TIROS = (30, 58)
DISPAROS = tuple((c, "muzzle_sarisa") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 2.6)), "arma": ("hull", MUN), "rieles": ("arma", MUN), "arco": ("rieles", tuple(V(MUN) + V([0, 3.2, 0]))), "muzzle_sarisa": ("rieles", tuple(V(MUN) + V([0, LR + .6, 0]))), "bandera": ("hull", FLAG)}
    for l in "DI":
        H[f"reja_{l}"] = ("hull", (lado(l) * 1.35, -7.5, 2.0))
    for n, P in P0.items():
        OR.huesos(H, n, P, "hull")
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS, empuje=.34); s = math.sin
    k = suave(f, 0, 14) - suave(f, 70, 83) if a == "attack" else 0.
    g = max((golpe(f, c, 1.0, 13) for c in TIROS), default=0) if a == "attack" else 0
    giro = 7 * s(w) if a == "idle" else 6 * k * math.cos(2 * math.pi * f / 56) if a == "attack" else 0
    p["arma"] = (rot("z", giro) @ rot("x", 1 + s(w) if a == "idle" else 2.4 + .5 * s(2 * w) if a == "move" else 1 + 2 * k), (0, 0, 0))
    p["rieles"] = (I3, (0, -1.3 * g, 0))
    d = min((f - c for c in TIROS if f >= c), default=99) if a == "attack" else 99
    p["arco"] = (rot("y", 40 * f), (0, 0, 0), (1.2 if d == 0 else 1. if d == 1 else .6 if d == 2 else .02))
    for l in "DI":
        p[f"reja_{l}"] = (rot("x", 24 * k if a == "attack" else -14 if a == "move" else 0), (0, 0, 0))
    for n, i in (("D", 0), ("I", 1)):
        OR.pose(p, n, t if a == "move" else .5, i, 2, .4 if a == "move" else 0)
    flamear(p, w)
    return p
