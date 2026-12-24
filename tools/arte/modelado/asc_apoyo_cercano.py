"""Apoyo cercano de la ASC: nadie va a bordo y no hay por qué parecer un avión. Un casco blindado con cuatro ventiladores en ducto, una torre de
riel colgada de la panza y dos cajones de misiles. Se queda quieto en el aire encima del frente. Mismo idioma que la flota: hueso, grafito y carmesí."""
from asc_estilo import *
from aereo import *
from efe_estilo import Salva, misil

MAR = True
PISO = -15.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MATS, "misil": dict(c=(150, 34, 32), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 110), r=.3, g=0., s=0., ba=0.), "pala": dict(c=(62, 65, 69), r=.5, me=.3, g=.3, s=.7, ba=0.), "tubo": dict(c=(56, 58, 62), r=.4, me=.6, g=.4, s=.7, ba=0.)}
E = [(11.4, .35, .6, .3, .35, .7, 1.05), (9.0, 1.2, 1.75, .95, -.25, .7, 1.85), (4.2, 1.8, 2.5, 1.55, -.5, .75, 2.5), (-3.0, 1.8, 2.5, 1.55, -.5, .75, 2.5), (-7.8, 1.45, 2.0, 1.15, -.2, .8, 2.15), (-10.6, .9, 1.25, .7, .3, .9, 1.65)]
R, RE, H2 = 3.55, 4.1, .95                                        # radio de la hélice, del ducto por afuera y medio alto
DUC = {"P": (8.6, 6.3, .95), "R": (8.6, -6.6, 1.35)}
TOR = (0, 3.4, -.5)
SAL = Salva([(f"{i}{'D' if s > 0 else 'I'}", (s * (4.05 + .82 * (i % 3)), .2, -1.74 + .78 * (i // 3)), 0, 0, 6 + 7 * k, None, "x", 0) for k, (i, s) in enumerate(((0, 1), (3, -1), (2, 1), (5, -1), (4, 1), (1, -1)))],
            rumbo_final=-7., vuelo=30, v0=.6, v1=3.4, fijo=True, giro=(5, 16), adentro=.8 * 3.6)


def casco_(o):
    o.en("casco", "hull")
    coraza(o, E, "grafito", ["casco2", "casco", "casco", "casco", "jade_o"], ["casco2", "casco", "jade_o", "casco", "casco2"], e=.13, ch=.04, junta=.04, falda="jade_o")
    P = lambda i, j: V([[E[i][1], E[i][0], E[i][4]], [E[i][2], E[i][0], E[i][5]], [E[i][3], E[i][0], E[i][6]]][j], dtype=float)
    # visor negro que da la vuelta a la proa, con una sola lente chica por lado
    a, b, c, d = (P(1, 1), P(0, 1), P(0, 2), P(1, 2))
    m = lambda u, v: (a + (b - a) * u) * (1 - v) + (d + (c - d) * u) * v
    n = unir(np.cross(b - a, d - a))
    o.chapa([m(.1, .3) + n * .12, m(.97, .24) + n * .12, m(.97, .8) + n * .12, m(.1, .74) + n * .12], "antena", e=.05, junta=0, ch=.02)
    o.cil(tuple(m(.62, .52) + n * .2), .12, .12, "ojo", "x", 10)
    # franja carmesí y juntas atornilladas en el costado
    a, b, c, d = P(3, 1), P(2, 1), P(2, 2), P(3, 2)
    n = unir(np.cross(b - a, d - a))
    q = lambda u, v, h=.14: a + (b - a) * u + (d - a) * v + n * h
    o.malla([q(.04, .06), q(.16, .06), q(.26, .95), q(.14, .95)], [(0, 1, 2, 3)], "franja"); o.malla([q(.19, .06), q(.22, .06), q(.32, .95), q(.29, .95)], [(0, 1, 2, 3)], "franja")
    for u in (.36, .5, .64, .78, .92):
        for v in (.12, .88):
            o.bulon(q(u, v, .13), n, "acero", .06, .04)
    o.chapa([q(.42, .3), q(.7, .3), q(.7, .72), q(.42, .72)], "casco2", e=.05, junta=0, ch=.02)
    for k in range(5):
        o.malla([q(.45 + .05 * k, .36, .2), q(.47 + .05 * k, .36, .2), q(.47 + .05 * k, .66, .2), q(.45 + .05 * k, .66, .2)], [(0, 1, 2, 3)], "negro")
    # brazos: viga carenada con el eje de basculación a la vista
    for x, y, z in DUC.values():
        zr = .8
        S = [(2.2, 2.0, -2.0, zr, .95), (x - RE - .25, 1.35, -1.35, z, .7)]
        o.mover(mat(None, (0, y * .82, 0))); plano(o, [(a_, b_, c_, d_, e_) for a_, b_, c_, d_, e_ in S], "casco2", "grafito"); o.volver()
        o.tubo([(2.5, y * .82 + 1.6, zr + .1), (x - RE + .1, y + .9, z + .1)], .1, "jade", 5)
        o.cil((x - RE - .1, y, z), .62, .9, "grafito", "x", 14, b=.08); o.cil((x - RE - .1, y, z), .68, .2, "jade", "x", 14)
    # cajón de seis misiles
    x0, y0, z0 = 4.87, .1, -1.35
    o.caja((x0, y0 - .15, z0), (2.7, 4.1, 1.85), "casco", b=.12); o.caja((x0, y0 + 1.86, z0), (2.5, .1, 1.66), "grafito", b=.02)
    o.caja((x0, y0 - 1.1, z0), (2.76, .5, 1.9), "jade", b=.12); o.caja((x0, y0 - 2.4, z0), (2.2, .6, 1.3), "grafito", b=.1)
    solido(o, [[(1.9, 1.5, -.1), (1.9, 1.5, .9), (1.9, -1.6, .9), (1.9, -1.6, -.1)], [(4.6, 1.2, -.75), (4.9, 1.2, -.35), (4.9, -1.4, -.35), (4.6, -1.4, -.75)]], "casco2")
    o.tubo([(2.3, 1.0, .75), (5.2, .9, -.45)], .1, "jade", 5)
    for i in range(6):
        c = (4.05 + .82 * (i % 3), y0 + 1.95, -1.74 + .78 * (i // 3))
        o.torno(c, [(.36, -.1), (.36, .06), (.29, .06), (.28, -.1)], "acero", "y", 12, tapas=False); o.cil((c[0], y0 + 1.9, c[2]), .28, .03, "negro", "y", 12)
    # patines de aterrizaje recogidos
    o.tubo([(1.5, 6.8, -.35), (2.05, 6.2, -1.15), (2.05, -5.4, -1.15), (1.5, -6.4, -.3)], .11, "acero", 6)


def ducto(o):
    """Un ventilador con su ducto; origen en el centro, eje Z. Lado derecho."""
    o.en("ducto", "ducto")
    o.torno((0, 0, 0), [(R + .06, -H2 * .9), (RE - .32, -H2), (RE - .05, -H2 * .4), (RE, H2 * .45), (RE - .12, H2 * .8), (RE - .3, H2), (R + .12, H2 * .86), (R + .03, H2 * .3)], "casco", "z", 28, cerrado=True)
    o.torno((0, 0, 0), [(RE + .02, -.12), (RE + .05, 0), (RE + .06, .18), (RE + .02, .3)], "jade", "z", 28, tapas=False)
    for k in range(8):                                          # refuerzos por afuera
        a = math.radians(22.5 + 45 * k)
        o.caja((0, 0, 0), (.16, .42, 1.3), "casco2", b=.03, r=rot("z", math.degrees(a)) @ np.eye(3), t=((RE + .02) * math.cos(a), (RE + .02) * math.sin(a), -.1))
    for k in range(3):                                          # estátor abajo de las palas
        r = rot("z", 60 * k)
        o.caja((0, 0, -.55 + .02 * k), (2 * R + .1, .16, .42), "grafito", r=r)
    o.cil((0, 0, -.45), .72, .8, "casco2", "z", 14, b=.1); o.cil((0, 0, -.9), .4, .14, "ojo", "z", 12)
    o.caja((0, RE - .08, .35), (.9, .24, .34), "antena", b=.05)
    o.en("ducto", "pala")
    o.torno((0, 0, 0), [(.74, .02), (.7, .3), (.42, .52), (.02, .58)], "casco2", "z", 14); o.torno((0, 0, 0), [(.725, .2), (.69, .32)], "jade", "z", 14, tapas=False)
    n = 7
    for k in range(n):
        w = 2 * math.pi * k / n
        N, T = V([math.cos(w), math.sin(w), 0]), V([-math.sin(w), math.cos(w), 0])
        S = []
        for r_, c, g, s in ((.66, .5, 40, 0), (1.5, .72, 30, .1), (2.6, .74, 21, 0), (R - .06, .62, 15, -.25)):
            b = math.radians(g)
            d, u = math.cos(b) * T + math.sin(b) * Z, -math.sin(b) * T + math.cos(b) * Z
            p = N * r_ + T * s
            S.append([p + d * c, p + d * c * .3 + u * .07, p - d * c, p + d * .1 - u * .04])
        solido(o, S, "pala")


def torre(o):
    """Torre de riel colgada: anillo, tambor y un solo cañón largo."""
    o.en("torre", "torre")
    o.cil((0, 0, -.1), 1.45, .3, "grafito", "z", 22); o.cil((0, 0, -.24), 1.52, .08, "jade", "z", 22)
    o.torno((0, 0, -.28), [(.75, -1.15), (1.15, -.95), (1.35, -.4), (1.35, 0)], "casco2", "z", 16)
    for s in (1, -1):
        o.caja((s * 1.16, -.1, -.85), (.34, 1.7, .8), "casco", b=.08)
    o.caja((0, -1.35, -.8), (1.1, .7, .7), "casco", b=.1)
    o.en("torre", "canon")
    canon_rieles(o, 0, .3, -.95, 8.6, .27)
    o.caja((0, .1, -.95), (.9, 1.6, .9), "jade_o", b=.08); o.caja((.62, 1.5, -.8), (.36, .9, .36), "antena", b=.05); o.cil((.62, 1.97, -.8), .12, .06, "ojo", "y", 10)


def medio(o):
    o.en("medio", "hull")
    ct = 2.63
    radiador(o, 0, -4.6, 2.35, 1.7, 3.2, .42, 9, m="casco2")
    torre_ojo(o, (0, 5.2, 2.35), .82, 1.75, largo=1.7)
    emblema(o, (0, .9, ct), X, Y, 1.05, fondo="franja", g=.02)
    o.caja((0, -1.7, ct), (1.6, .7, .22), "grafito", b=.04)
    for x in (-.5, 0, .5):
        o.cil((x, -1.7, ct + .12), .13, .08, "acero", "z", 8)
    o.caja((0, -10.75, 1.0), (1.7, .5, .7), "grafito", b=.06); o.caja((0, -11.02, 1.0), (1.3, .04, .4), "negro")
    # derivas bajas a popa, una sola pieza en V
    for s in (1, -1):
        o.mover(mat(rot("y", -s * 62), (s * .75, 0, 1.7)) @ np.diag([s, 1., 1, 1]))
        k = len(o.partes)
        plano(o, [(0, -6.6, -10.0, 0, .34), (2.7, -8.8, -10.8, 0, .2)], "jade", "jade")
        if s < 0:
            for p in o.partes[k:]:
                p["f"] = [f[::-1] for f in p["f"]]
        o.volver()
    o.tubo([(.5, -2.6, 2.5), (.5, -2.9, 4.0)], .03, "acero", 4); o.tubo([(-.5, -2.6, 2.5), (-.5, -2.8, 3.6)], .03, "acero", 4)


def construir():
    o = Obra()
    casco_(o); ducto(o); torre(o); medio(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["ducto"] = [(mat(None, p) if s > 0 else ESX @ mat(None, p), suf(f"{n}{'D' if s > 0 else 'I'}")) for n, p in DUC.items() for s in (1, -1)]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    misil(o, 3.6, .24, aletas=False, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
TIROS = (3, 27, 51, 75)
DISPAROS = tuple((c + 1, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR), "canon": ("torre", (0, TOR[1] + .1, TOR[2] - .95)), "boca_canon": ("canon", (0, TOR[1] + 9.0, TOR[2] - .95))}
    for n, (x, y, z) in DUC.items():
        for q, s in (("D", 1), ("I", -1)):
            H[f"ducto_{n}{q}"] = ("hull", (s * x, y, z)); H[f"pala_{n}{q}"] = (f"ducto_{n}{q}", (s * x, y, z))
    SAL.huesos(H)
    return H


def pose(a, f):
    N = ANIMS[a]
    t, w = f / N, 2 * math.pi * f / N
    s = math.sin
    c = max(golpe(f, k, 1.2, 12) for k in TIROS) if a == "attack" else 0.
    k = {"idle": 1., "move": .5, "attack": .35}[a]
    p = {"hull": (rot("x", {"idle": 0, "move": -9, "attack": -5}[a] + 1.1 * k * s(w) + .8 * c) @ rot("y", 1.6 * k * s(w + 1)), (0, -.12 * c, .3 * k * s(w + .5)))}
    for i, (n, q) in enumerate((n, q) for n in DUC for q in "DI"):
        p[f"ducto_{n}{q}"] = (rot("x", {"idle": 0, "move": -17, "attack": 3}[a] + 2.5 * k * s(w + 1.6 * i)), (0, 0, 0))
        p[f"pala_{n}{q}"] = (rot("z", (1 if q == "D" else -1) * (1 if n == "P" else -1) * 360 * (7 if a != "move" else 4) * t), (0, 0, 0))
    p["torre"] = (rot("z", {"idle": 30, "move": 6, "attack": 9}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -5, "move": 6, "attack": -4}[a]), (0, -.85 * c, 0))
    SAL.pose(p, a, f)
    return p
