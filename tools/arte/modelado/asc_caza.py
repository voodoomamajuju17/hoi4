"""Caza de la ASC: sin piloto da lo mismo volar derecho o invertido, así que no tiene arriba ni abajo. Cuerpo simétrico de chapas, ala en delta al medio,
cuatro derivas en equis, cuatro tomas de aire y una tobera cuadrada de paletas que lo tira para cualquier lado."""
from asc_estilo import *
from aereo import *
from efe_estilo import Salva, misil

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 240, "attack": 96}               # el vuelo es largo para que el tonel aparezca cada diez segundos
MATS = {**MATS, "misil": dict(c=(150, 34, 32), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 110), r=.3, g=0., s=0., ba=0.), "tubo": dict(c=(56, 58, 62), r=.4, me=.6, g=.4, s=.7, ba=0.),
        "panza": dict(c=(140, 138, 130), r=.55, me=.05, g=.5, s=1., ba=0., pan=.62, pl=.45, fi=(100, 100, 98))}
E = [(15.2, .12, .3, .12, -.1, 0, .1), (12.4, .8, 1.25, .8, -.62, 0, .62), (7.0, 1.25, 1.95, 1.25, -.95, 0, .95), (-1.5, 1.45, 2.3, 1.45, -1.1, 0, 1.1), (-8.0, 1.3, 2.05, 1.3, -1.0, 0, 1.0), (-11.4, 1.0, 1.45, 1.0, -.8, 0, .8)]
ALA = [(1.7, 5.2, -8.4, 0, 1.0), (4.2, 1.4, -8.0, 0, .74), (7.8, -3.4, -7.6, 0, .42), (9.6, -5.8, -7.5, 0, .22), (10.0, -6.5, -7.5, 0, .1)]
DER = [(0, -6.0, -10.6, 0, .34), (3.0, -8.8, -11.8, 0, .22), (4.2, -10.4, -12.4, 0, .1)]
CAN_ = [(0, 10.4, 8.2, 0, .24), (2.4, 8.8, 7.6, 0, .14), (2.9, 8.2, 7.5, 0, .06)]
PIL = {"A": (4.9, -2.4, -.92), "B": (10.15, -5.6, 0.)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z), 0, 0, c, None, "x", 0) for n, s, c in (("B", 1, 6), ("B", -1, 12), ("A", 1, 38), ("A", -1, 44)) for x, y, z in (PIL[n],)],
            rumbo_final=3., vuelo=30, v0=.7, v1=3.8, fijo=True, giro=(4, 16), adentro=.8 * 4.4)
TIROS = (2, 5, 26, 29, 32, 64, 67, 70, 73)


def cuadrante(o, s):
    """Lo que se repite arriba (s = 1) y abajo (s = -1): barquilla con su toma, deriva y canard."""
    k = len(o.partes)
    S = [(y, [(a, z0), (b, z0), (b + .12, (z0 + z1) / 2), (b - .1, z1), (a + .1, z1)]) for y, a, b, z0, z1 in ((6.4, .85, 1.85, .55, 1.3), (3.0, .8, 2.0, .5, 1.62), (-5.0, .8, 1.95, .5, 1.62), (-10.6, .55, 1.2, .4, 1.05))]
    conducto(o, S, "casco", "jade", .08, .6)
    o.caja((1.35, 6.2, .93), (.06, .3, .8), "jade")
    o.chapa([(.9, -3.6, 1.62), (1.82, -3.6, 1.62), (1.86, .4, 1.62), (.92, .4, 1.62)], "casco2", e=.07, junta=.02, ch=.02)
    for j in range(5):
        o.caja((1.37, -.2 - .62 * j, 1.7), (.62, .16, .04), "negro")
    en_v(o, DER, (1.45, .75), 52, "jade", "jade", "acero", .04)
    en_v(o, CAN_, (1.1, .4), 34, "casco2", "casco2")
    if s < 0:                                                      # se da vuelta contra el plano del ala
        for p in o.partes[k:]:
            p["v"] = p["v"] * V([1, 1, -1])
            p["f"] = [f[::-1] for f in p["f"]]


def celula(o):
    o.en("casco", "hull")
    coraza(o, E, "grafito", ["casco2", "casco", "casco", "casco", "jade_o"], ["casco2", "casco", "casco", "casco", "casco2"], e=.1, ch=.04, junta=.035, falda=["casco2", "casco", "casco", "casco", "jade_o"])
    # la panza lleva las mismas chapas que el lomo: de cualquier lado se ve igual
    for i in range(len(E) - 1):
        (y0, a0, *_, z0, _, _), (y1, a1, *_, z1, _, _) = E[i], E[i + 1]
        if min(a0, a1) > .15:
            o.chapa([(a0, y0, z0), (a1, y1, z1), (.02, y1, z1), (.02, y0, z0)], ("casco2", "casco", "casco", "casco", "casco2")[i], e=.1, ch=.04, junta=.035)
    plano(o, ALA, "casco", "casco")
    cuadrante(o, 1); cuadrante(o, -1)
    # visor de sensores alrededor de la proa: una franja negra por arriba y otra por abajo
    P = lambda i, j: V([[E[i][1], E[i][0], E[i][4]], [E[i][2], E[i][0], E[i][5]], [E[i][3], E[i][0], E[i][6]]][j], dtype=float)
    for s in (1, -1):
        a, b, c, d = (P(1, 1), P(0, 1), P(0, 2), P(1, 2)) if s > 0 else (P(1, 0), P(0, 0), P(0, 1), P(1, 1))
        m = lambda u, v: (a + (b - a) * u) * (1 - v) + (d + (c - d) * u) * v
        n = unir(np.cross(b - a, d - a))
        o.chapa([m(.06, .22) + n * .1, m(.8, .22) + n * .1, m(.8, .8) + n * .1, m(.06, .8) + n * .1], "antena", e=.05, junta=0, ch=.02)
        o.cil(tuple(m(.4, .5) + n * .17), .11, .1, "ojo", "x", 10)
    # ala: canto carmesí, franja doble, alerones y número de serie al borde
    o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .06, "jade", 5)
    pano(o, ALA, 7.0, 7.8, .05, 1., "franja"); pano(o, ALA, 8.0, 8.2, .05, 1., "franja")
    alerones(o, ALA, 2.6, 6.6, .8); alerones(o, ALA, 8.4, 9.5, .7)
    for x in (4.2, 6.1):
        o.tubo([sobre(ALA, x, .03, .01), sobre(ALA, x, .78, .01)], .025, "negro", 3)
    # pilón de abajo y riel de la punta
    x, y, z = PIL["A"]
    pilon(o, x, y, z + .3, -.05, 2.4, .16); o.caja((9.98, -5.7, 0), (.14, 3.0, .16), "grafito", b=.03)
    # tobera de paletas: cuarto derecho del marco
    for z in (.62, -.62):
        o.mover(mat(rot("x", 7 if z > 0 else -7), (.5, -12.1, z))); o.caja((0, 0, 0), (1.0, 2.0, .14), "acero"); o.volver()
    o.caja((.98, -12.0, 0), (.14, 1.9, 1.25), "acero"); o.caja((.5, -11.5, 0), (.98, .06, 1.2), "negro")
    for z in (.2, -.2):
        o.caja((.5, -11.8, z), (.96, .8, .05), "grafito")


def eje(o):
    o.en("medio", "hull")
    o.caja((0, 15.3, 0), (.34, .5, .26), "antena", b=.05); o.tubo([(0, 15.4, 0), (0, 16.9, 0)], .045, "acero", 6)
    emblema(o, (0, 3.4, 1.15), X, Y, .92, fondo="franja", g=.02); emblema(o, (0, 3.4, -1.15), -X, Y, .92, fondo="franja", g=.02)
    # lomo: láser defensivo y antenas al ras, arriba y abajo
    for s in (1, -1):
        o.caja((0, -2.6, s * 1.16), (1.0, 2.0, .16), "casco2", b=0); o.cil((0, -2.0, s * 1.32), .36, .24, "grafito", "z", 14); o.cil((0, -2.0, s * 1.45), .2, .05, "ojo", "z", 12)
        o.caja((0, -6.6, s * 1.12), (.7, 1.6, .12), "antena")
    cifra_ala(o, ALA, 5.15, .42, "56", 1.35, "marca", g=.05)
    # cañón de la proa
    o.caja((0, 11.6, -.72), (.5, 2.6, .34), "grafito", b=.06); o.tubo([(0, 12.6, -.74), (0, 14.4, -.74)], .09, "tubo", 8); o.cil((0, 14.3, -.74), .13, .4, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    misil(o, 4.4, .2, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 1, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "boca_canon": ("hull", (0, 14.6, -.74))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=2.6)
    if a == "move":                                                # el tonel: vuelta entera sobre sí mismo, y después sigue derecho
        u = min(1., max(0., (f - 96) / 54))
        u = u * u * (3 - 2 * u)
        q = 2 * math.pi * 5 * t
        p["hull"] = (rot("y", 360 * u + 3 * math.sin(q)) @ rot("x", -1.5 * math.sin(q + .8)), (.8 * math.sin(2 * math.pi * u), 0, .6 * (1 - math.cos(2 * math.pi * u)) + .15 * math.sin(q)))
    SAL.pose(p, a, f)
    return p
