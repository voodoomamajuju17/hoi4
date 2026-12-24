"""Apoyo cercano del FCU: ala cerrada en rombo, la misma figura que los mástiles de la flota. El ala de adelante va en flecha hacia atrás, la de arriba
hacia adelante, y se juntan en la punta: mucha sustentación con poca envergadura. Vuela alrededor de un solo cañón de riel de quince metros."""
from asc_estilo import canon_rieles
from fcu_estilo import *

MAR = True
PISO = -14.
MATS = {**MATS, "casco": {**MATS["casco"], "c2": (70, 80, 98), "cm": .13, "cu": .45, "cb": .02}}
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(15.2, .04, .12, .2, 1.), (13.8, .62, -.28, .72, .88), (11.4, 1.28, -.72, 1.36, .68), (8, 1.75, -1.0, 1.86, .56), (3.5, 2.1, -1.1, 2.3, .5), (-2, 2.25, -1.1, 2.5, .48), (-7, 2.05, -.8, 2.4, .5), (-11, 1.65, -.15, 2.0, .5), (-13.6, 1.3, .25, 1.6, .45)]
ALA = [(1.5, 7.2, 1.9, -.3, .85), (6, 4.6, .9, .1, .64), (11, 1.7, -.9, .75, .44), (15.6, -1.1, -2.8, 1.42, .27), (17.4, -2.3, -3.7, 1.75, .15)]
ALT = [(0, -9.4, -13.4, 6.35, .5), (5, -7.5, -10.9, 5.2, .46), (11, -5.1, -7.8, 3.78, .36), (15.6, -3.3, -5.4, 2.62, .25), (17.4, -2.7, -4.7, 2.12, .14)]
DER = [(0, -6.0, -12.9, 0, .62), (2.2, -7.9, -13.2, 0, .54), (4.35, -9.5, -13.6, 0, .44)]
PIL = {"A": (5.3, 2.0, -1.15), "B": (8.1, .4, -.85)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .3), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 14), ("A", -1, 20), ("B", 1, 26), ("B", -1, 32)) for x, y, z in (PIL[n],)],
            rumbo_final=-4., vuelo=32, v0=.5, v1=3.4, caida=1.3, fijo=True, giro=(8, 20), adentro=.8 * 4.2)
CAN = (0, 2.0, -1.62)
LAS = (0, 1.6, 2.42)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, ALA, "casco", "panza"); plano(o, ALT, "casco", "panza")
    # la punta que cierra el rombo
    o.torno((17.55, -3.6, 1.95), [(.03, -2.6), (.26, -1.9), (.36, -.4), (.34, 1.0), (.16, 2.1), (.02, 2.6)], "casco2", "y", 12)
    o.caja((17.55, -.95, 1.98), (.22, .3, .16), "cian")
    # cantos de oro y zonas de marino en las puntas
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA], .045); ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALT], .045)
    pano(o, ALA, 11.8, 16.4, .06, 1., "navy", nx=3); pano(o, ALT, 11.0, 16.4, .06, 1., "navy", nx=3)
    pano(o, ALA, 11.3, 11.55, .06, 1., "marca"); pano(o, ALT, 10.5, 10.75, .06, 1., "marca")
    alerones(o, ALA, 3.0, 10.4, .74); alerones(o, ALT, 2.0, 10.0, .72)
    p, a, b = marco_ala(ALA, 7.6, .45)
    sello(o, p, a, b, 1.15, g=.05)
    # tomas de aire: cuñas a los costados con la boca negra
    S = [(4.3, 1.95, 3.05, .05, 1.75), (1.0, 1.95, 3.15, -.15, 2.05), (-4.0, 1.9, 2.95, -.1, 2.1), (-9.0, 1.5, 2.2, .1, 1.95), (-12.6, 1.1, 1.65, .3, 1.6)]
    o.loft([[V([x0, y, z0]), V([x1 - .15, y, z0]), V([x1, y, z0 + .4]), V([x1 - .1, y, z1 - .35]), V([x0 + .2, y, z1])] for y, x0, x1, z0, z1 in S], "casco2", tapas=False)
    y, x0, x1, z0, z1 = S[0]
    q = lambda f, h: V([x0 + (x1 - x0) * f, y + .02, z0 + (z1 - z0) * h])
    o.malla([q(0, 0), q(.88, 0), q(1, .25), q(.93, .82), q(.2, 1)], [(0, 4, 3, 2, 1)], "negro")
    ribete(o, [q(0, 0), q(.88, 0), q(1, .25), q(.93, .82), q(.2, 1)], .07, "plata")
    # toberas chatas
    o.caja((.85, -13.6, .92), (1.2, 1.5, .92), "grafito", b=.08); o.caja((.85, -14.37, .92), (1.02, .04, .7), "negro"); o.caja((.85, -14.4, .92), (.8, .03, .1), "cian")
    for z in (1.42, .42):
        o.caja((.85, -13.9, z), (1.24, 1.5, .1), "acero", b=.03)
    for k in range(3):
        o.caja((.5 + .35 * k, -14.42, .92), (.05, .09, .66), "acero")
    # blindaje de la cabina, luces de formación y la línea de oro que separa plata de marino
    for y0, y1 in ((11.2, 9.4), (9.3, 7.5), (7.4, 5.6)):
        o.chapa([en_piel(F, y1, -30), en_piel(F, y0, -30), en_piel(F, y0, 2), en_piel(F, y1, 2)], "casco2", e=.09, junta=.03, ch=.03)
    faja(o, F, 12.2, 10.4, "cian", 22, 27, g=.03, ny=2, nt=1); faja(o, F, 12.4, 12.33, "plata", -60, 90, g=.03, ny=1)
    # cabina de una pieza
    cabina(o, [(12.7, .22, 1.02, 1.05), (11.5, .72, 1.18, 1.86), (9.8, .96, 1.5, 2.44), (8.0, .92, 1.75, 2.62), (6.2, .5, 2.02, 2.5)], (3,), marco="oro", r=.035)
    # pilones, rejillas y líneas de chapa en el lomo
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, z + .85, 2.4)
    for y in (4.6, -1.6, -4.4):
        faja(o, F, y, y - .07, "negro", -10, 84, g=.015, ny=1)
    o.caja((1.05, -4.6, 2.36), (.7, 1.6, .16), "grafito", b=.03)
    faja(o, F, 13.9, 12.4, "navy", 20, 90, g=.02, ny=3)


def eje(o):
    o.en("medio", "hull")
    o.mover(mat(rot("y", -90), (0, 0, 2.05))); plano(o, DER, "casco2", "casco2", punta=False); ribete(o, [(x, a + .02, 0) for x, a, *_ in DER], .045)
    for s in (1, -1):                                           # código de barras del activo en la deriva
        o.mover(np.diag([1., 1, s, 1]))
        for i, w in enumerate((.1, .05, .16, .05, .08, .2, .05, .12, .05, .1, .18)):
            y0 = .3 + .0575 * i
            f = lambda x, u: sobre(DER, x, u, .035)
            L = [f(1.3, y0), f(1.3, y0 + w * .22), f(2.5, y0 + w * .22), f(2.5, y0)]
            o.malla(L, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], "marca")
        o.volver()
    o.volver()
    o.torno((0, -11.4, 6.42), [(.03, -3.0), (.22, -2.2), (.34, -.4), (.3, 1.4), (.03, 2.8)], "casco2", "y", 12)
    # quilla del cañón: funda, capacitores y barquilla de puntería
    o.loft([[V([-w, y, -.9]), V([-w, y, z + .3]), V([-w * .6, y, z]), V([w * .6, y, z]), V([w, y, z + .3]), V([w, y, -.9])] for y, w, z in ((5.6, .2, -1.3), (4.4, .72, -2.05), (-3.6, .8, -2.15), (-6.2, .2, -1.1))], "casco2", tapas=False)
    for k in range(4):
        for s in (1, -1):
            o.cil((s * .82, 2.4 - 1.5 * k, -1.5), .3, .22, "plata", "x", 12)
    bola_optica(o, (0, 11.2, -.75), .4, .14, m="casco2")
    o.tubo([(0, 14.9, .16), (0, 17.0, .2)], .05, "acero", 6)
    o.caja((0, -3.4, 2.62), (.5, 1.2, .1), "ambar2", b=.02); o.caja((0, -5.2, 2.7), (.09, 1.1, .7), "casco2", afina=(1, .5))
    cifra(o, F, 6.7, "31", .85, 5, 38, g=.09)


def canon_(o):
    o.en("canon", "canon")
    canon_rieles(o, 0, 0, 0, 15.6, .3)
    o.caja((0, 12.2, 0), (.8, .5, .78), "oro2", b=.1)


def construir():
    o = Obra()
    celula(o); eje(o); canon_(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["canon"] = [(mat(None, CAN), igual)]
    laser(o)
    for j in ("chica",):
        o.copias[j] = [(mat(np.eye(3) * 1.25, LAS), igual)]
    misil(o, 4.2, .28, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"navy": dict(c=(26, 36, 64), r=.42, me=.2, g=.3, s=.8, ba=0., pin=True), "oro2": dict(c=(170, 130, 58), r=.34, me=.8, g=.4, s=.8, ba=0.), "ambar2": dict(c=(206, 154, 52), r=.6, g=.2, s=.7, ba=0.)}
ESCAPES = ()
TIROS = (4, 52, 76)
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "canon": ("hull", CAN), "boca_canon": ("canon", (0, CAN[1] + 15.7, CAN[2])), "chica": ("hull", LAS), "chica_canon": ("chica", (0, LAS[1], LAS[2] + .82 * 1.25))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS)
    s = math.sin
    c = max(golpe(f, k, 1.2, 14) for k in TIROS) if a == "attack" else 0.
    r, d = p["hull"]
    p["hull"] = (r @ rot("x", .9 * c), tuple(V(d) + V([0, -.22 * c, 0])))
    p["canon"] = (np.eye(3), (0, -1.3 * c, 0))
    p["chica"] = (rot("z", {"idle": 70, "move": 25, "attack": 40}[a] * s(w)), (0, 0, 0))
    p["chica_canon"] = (rot("x", {"idle": 10, "move": 0, "attack": -8}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
