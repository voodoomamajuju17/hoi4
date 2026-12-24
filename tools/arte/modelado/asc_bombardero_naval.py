"""Bombardero naval de la ASC: dos alas en tándem, flacas y largas, para quedarse dos días arriba del mar sin nadie que se canse. Radar de tabla en el lomo,
dos ventiladores en ducto a popa como los del cañonero, y cuatro torpedos que buscan solos."""
from asc_estilo import *
from aereo import *
from efe_estilo import Salva, misil

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MATS, "misil": dict(c=(146, 34, 32), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 110), r=.3, g=0., s=0., ba=0.), "pala": dict(c=(62, 65, 69), r=.5, me=.3, g=.06, s=.7, ba=0.),
        "panza": dict(c=(92, 95, 98), r=.55, me=.1, g=.5, s=1., ba=0., pan=.62, pl=.4, fi=(128, 130, 130))}
E = [(15.6, .2, .4, .2, .05, .25, .45), (12.6, .85, 1.25, .75, -.6, .15, .95), (6.0, 1.15, 1.6, 1.0, -.95, .1, 1.35), (-4.0, 1.15, 1.6, 1.0, -.95, .15, 1.4), (-10.0, .85, 1.2, .75, -.4, .35, 1.3), (-13.6, .45, .7, .4, .2, .6, 1.05)]
AL1 = [(1.2, 10.4, 6.6, -.35, .8), (6.0, 9.7, 6.4, -.2, .62), (12.0, 8.3, 5.9, .1, .38), (15.0, 7.2, 5.6, .25, .22), (15.6, 6.6, 5.6, .28, .08)]
AL2 = [(0.0, -4.6, -9.0, 3.1, .9), (5.0, -5.1, -9.1, 3.15, .8), (9.4, -5.8, -9.3, 3.2, .62), (15.4, -7.4, -9.9, 3.45, .34), (18.6, -8.7, -10.4, 3.65, .18), (19.2, -9.4, -10.5, 3.7, .07)]
DUC = (3.75, -11.6, 1.0)
RD, RE_, H2 = 2.0, 2.36, .8
PIL = {"A": (4.4, 7.6, -1.35), "B": (9.4, -7.2, 1.55)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .42), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 8), ("A", -1, 18), ("B", 1, 34), ("B", -1, 44)) for x, y, z in (PIL[n],)],
            rumbo_final=-11., vuelo=32, v0=.35, v1=2.9, caida=2.2, fijo=True, giro=(8, 22), adentro=.8 * 5.6)


def celula(o):
    o.en("casco", "hull")
    coraza(o, E, "grafito", ["casco2", "casco", "casco", "casco", "jade_o"], ["casco2", "casco", "casco", "casco", "casco2"], e=.1, ch=.04, junta=.035, falda="jade_o")
    P = lambda i, j: V([[E[i][1], E[i][0], E[i][4]], [E[i][2], E[i][0], E[i][5]], [E[i][3], E[i][0], E[i][6]]][j], dtype=float)
    a, b, c, d = P(1, 1), P(0, 1), P(0, 2), P(1, 2)
    m = lambda u, v: (a + (b - a) * u) * (1 - v) + (d + (c - d) * u) * v
    n = unir(np.cross(b - a, d - a))
    o.chapa([m(.08, .25) + n * .1, m(.94, .2) + n * .1, m(.94, .8) + n * .1, m(.08, .75) + n * .1], "antena", e=.05, junta=0, ch=.02)
    o.cil(tuple(m(.55, .5) + n * .17), .13, .12, "ojo", "x", 10)
    # franja carmesí del costado
    a, b, c, d = P(3, 1), P(2, 1), P(2, 2), P(3, 2)
    n = unir(np.cross(b - a, d - a)); q = lambda u, v, h=.11: a + (b - a) * u + (d - a) * v + n * h
    for u0, u1 in ((.62, .74), (.77, .8)):
        o.malla([q(u0, .06), q(u1, .06), q(u1 + .08, .95), q(u0 + .08, .95)], [(0, 1, 2, 3)], "franja")
    o.chapa([q(.2, .3), q(.44, .3), q(.44, .74), q(.2, .74)], "casco2", e=.05, junta=0, ch=.02)
    for k in range(5):
        o.malla([q(.23 + .042 * k, .36, .17), q(.25 + .042 * k, .36, .17), q(.25 + .042 * k, .68, .17), q(.23 + .042 * k, .68, .17)], [(0, 1, 2, 3)], "negro")
    # las dos alas
    plano(o, AL1, "casco", "panza"); plano(o, AL2, "casco", "panza")
    for A, x0, x1 in ((AL1, 10.6, 11.5), (AL2, 12.4, 13.6)):
        pano(o, A, x0, x1, .05, 1., "franja"); pano(o, A, x1 + .2, x1 + .4, .05, 1., "franja")
        o.tubo([(x, a_ + .02, z) for x, a_, b_, z, e in A[1:]], .055, "jade", 5)
    alerones(o, AL1, 2.2, 6.0, .72); alerones(o, AL1, 6.4, 10.2, .72); alerones(o, AL2, 5.4, 9.0, .74); alerones(o, AL2, 14.0, 18.4, .68)
    # derivas dobles en la segunda ala, para arriba y para abajo
    for g, S, z in ((84, [(0, -5.6, -9.6, 0, .34), (2.7, -7.6, -10.4, 0, .2), (3.2, -8.4, -10.6, 0, .08)], 3.4), (-84, [(0, -6.4, -9.5, 0, .3), (1.3, -7.3, -9.8, 0, .18)], 3.1)):
        o.mover(mat(rot("y", -g), (7.2, 0, z))); plano(o, S, "jade", "jade"); o.volver()
    # brazo del ducto y pilones
    plano(o, [(.8, -9.9, -12.6, .75, .7), (DUC[0] - RE_ - .1 + .3, -10.6, -12.5, .95, .5)], "casco2", "grafito", punta=False)
    o.tubo([(2.6, -8.4, 2.95), (3.2, -10.9, 3.2)], .12, "acero", 6)
    for (x, y, z), A in ((PIL["A"], AL1), (PIL["B"], AL2)):
        pilon(o, x, y, z + .06, float(np.interp(x, [s[0] for s in A], [s[3] for s in A])) - .05, 3.0, .24)
    # puntas: cápsulas de escucha
    for A in (AL1, AL2):
        x, a_, b_, z, _ = A[-2]
        o.torno((x + .5, (a_ + b_) / 2, z), [(.03, -1.9), (.15, -1.6), (.17, .7), (.03, 1.5)], "casco2", "y", 8, tapas=False)


def ducto(o):
    """Ventilador con ducto, eje a lo largo del avión; origen en el centro."""
    o.en("ducto", "hull")
    o.torno((0, 0, 0), [(RD + .05, -H2 * .95), (RE_ - .22, -H2), (RE_ - .04, -H2 * .4), (RE_, H2 * .45), (RE_ - .1, H2 * .85), (RE_ - .24, H2), (RD + .08, H2 * .85), (RD + .03, H2 * .3)], "casco", "y", 24, cerrado=True)
    o.torno((0, 0, 0), [(RE_ + .01, -.05), (RE_ + .05, .05), (RE_ + .05, .22), (RE_ + .01, .32)], "jade", "y", 24, tapas=False)
    for k in range(3):
        o.caja((0, -.5 + .02 * k, 0), (2 * RD + .1, .4, .13), "grafito", r=rot("y", 60 * k))
    o.cil((0, -.45, 0), .5, .9, "casco2", "y", 14, b=.1); o.cil((0, -.95, 0), .28, .14, "ojo", "y", 10)
    for k in range(6):
        g = 60 * k + 30
        o.caja((RE_ + .01, -.1, 0), (.14, 1.1, .34), "casco2", b=.03, r=rot("y", g))


def medio(o):
    o.en("medio", "hull")
    # la segunda ala va sobre un pilar que también guarda el equipo del radar
    o.loft([[V([-w, y, 1.2]), V([-w, y, 3.2]), V([w, y, 3.2]), V([w, y, 1.2])] for y, w in ((-4.4, .06), (-5.6, .42), (-8.0, .42), (-9.6, .06))][::-1], "casco2", tapas=False)
    # radar de tabla
    for y in (3.0, -1.6):
        o.caja((0, y, 1.75), (.2, .9, .9), "acero", afina=(.8, .7))
    o.caja((0, .7, 2.5), (.62, 8.6, .78), "casco", b=.12); o.caja((0, .7, 2.5), (.7, 7.9, .5), "antena"); o.caja((0, .7, 2.9), (.5, 7.0, .05), "jade")
    emblema(o, (0, 8.0, 1.4), X, unir(V([0, 1., -.06])), .8, fondo="franja", g=.1)
    o.torno((0, 9.6, -.75), [(.02, -.75), (.5, -.6), (.68, -.2), (.68, .1)], "antena", "z", 14, tapas=False)
    # bocas de sonoboyas en la popa y luz de cola
    for i in range(3):
        for s in (1, -1):
            o.cil((s * .3, -10.6 - .75 * i, 1.36 - .07 * i), .2, .1, "grafito", "z", 10); o.cil((s * .3, -10.6 - .75 * i, 1.42 - .07 * i), .13, .02, "negro", "z", 8)
    o.torno((0, 0, .62), [(.02, -15.6), (.13, -15.3), (.2, -13.6)], "casco2", "y", 10, tapas=False); o.cil((0, -15.55, .62), .09, .2, "ojo", "y", 8)
    o.tubo([(0, 15.5, .25), (0, 17.2, .25)], .05, "acero", 6)
    cifra_ala(o, AL2, 10.9, .44, "35", 1.35, "marca", g=.05)


def construir():
    o = Obra()
    celula(o); medio(o); ducto(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    M = [mat(None, DUC), ESX @ mat(None, DUC)]
    o.copias["ducto"] = [(m, igual) for m in M]
    helice(o, "fan", "fan", RD - .04, 7, c=.24, m="pala", punta=None, cono=.42, buje=.8, paso=(58, 30), alfanje=.35, mc="casco2")
    o.copias["fan"] = [(M[0], suf("D")), (M[1], suf("I"))]
    misil(o, 5.6, .36, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos())


def huesos():
    H = {"hull": (None, (0, 0, 0)), "fan_D": ("hull", DUC), "fan_I": ("hull", (-DUC[0], *DUC[1:]))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["fan_D", "fan_I"], 7, peso=1.1)
    SAL.pose(p, a, f)
    return p
