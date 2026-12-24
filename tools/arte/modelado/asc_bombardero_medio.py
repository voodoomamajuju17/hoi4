"""Bombardero de la ASC: un arsenal volante. Ala en doble uve sin cola ni cabina, y en el lomo las mismas celdas verticales de los barcos: no hace falta
pasar por arriba de nadie, abre las tapas desde lejos y vacía doce misiles."""
from asc_estilo import *
from aereo import *
from efe_estilo import Salva, misil

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MATS, "misil": dict(c=(150, 34, 32), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 110), r=.3, g=0., s=0., ba=0.),
        "panza": dict(c=(92, 95, 98), r=.55, me=.1, g=.5, s=1., ba=0., pan=.62, pl=.4, fi=(128, 130, 130))}
E = [(12.2, .5, .9, .4, -.1, .15, .4), (8.6, 1.7, 2.7, 1.5, -.75, .2, 1.25), (3.4, 2.5, 3.6, 2.35, -1.1, .2, 1.75), (-4.4, 2.5, 3.6, 2.35, -1.1, .2, 1.75), (-8.0, 1.8, 2.6, 1.6, -.6, .25, 1.35), (-9.9, 1.0, 1.5, .8, -.1, .3, .95)]
ALA = [(3.0, 6.2, -6.6, .2, 1.7), (6.6, 2.6, -4.6, .22, 1.3), (11.5, -1.8, -6.6, .24, .85), (17.0, -6.7, -9.6, .28, .45), (20.2, -9.6, -11.4, .32, .22), (20.9, -10.6, -11.7, .33, .08)]
P_, X0, Y0, ZC = 1.12, 1.68, .55, 1.92                             # paso de las celdas, borde, centro, alto de las tapas
CEL = {f"{i}{j}": ((i - 1.5) * P_, Y0 + (1 - j) * P_ * 1.12, ZC) for i in range(4) for j in range(3)}
VIVAS = ("00", "32", "12", "20", "31", "11")
SAL = Salva([(k, V(CEL[k]) - V([0, 0, 1.3]), 86, 0, 8 + 8 * n, tuple(V(CEL[k]) + V([-P_ * .42 if k[0] in "01" else P_ * .42, 0, 0])), "y", -100 if k[0] in "01" else 100) for n, k in enumerate(VIVAS)],
            rumbo_final=6., vuelo=36, v0=.35, v1=3.2, giro=(5, 20))


def tapa(o):
    o.en("tapa", "tapa")
    o.caja((0, 0, 0), (P_ * .84, P_ * .94, .12), "casco", b=.03); o.caja((0, 0, .07), (P_ * .3, P_ * .5, .03), "jade")
    for s in (1, -1):
        o.caja((s * P_ * .4, 0, .02), (.08, P_ * .5, .12), "acero")


def celula(o):
    o.en("casco", "hull")
    coraza(o, E, "grafito", ["casco2", "casco", "casco", "casco", "casco2"], ["casco2", "casco", "casco", "casco", "casco2"], e=.12, ch=.05, junta=.04, falda="jade_o")
    plano(o, ALA, "casco", "panza")
    # visor negro en la proa
    P = lambda i, j: V([[E[i][1], E[i][0], E[i][4]], [E[i][2], E[i][0], E[i][5]], [E[i][3], E[i][0], E[i][6]]][j], dtype=float)
    a, b, c, d = P(1, 1), P(0, 1), P(0, 2), P(1, 2)
    m = lambda u, v: (a + (b - a) * u) * (1 - v) + (d + (c - d) * u) * v
    n = unir(np.cross(b - a, d - a))
    o.chapa([m(.08, .25) + n * .12, m(.96, .2) + n * .12, m(.96, .8) + n * .12, m(.08, .75) + n * .12], "antena", e=.05, junta=0, ch=.02)
    for u in (.3, .66):
        o.cil(tuple(m(u, .5) + n * .2), .13, .12, "ojo", "x", 10)
    # motores enterrados: toma trapecial en el lomo del ala y tobera chata
    S = [(y, [(xa, z0), (xb, z0), (xb - .3, z1), (xa + .3, z1)]) for y, xa, xb, z0, z1 in ((3.3, 4.3, 6.5, .75, 2.0), (.6, 4.2, 6.6, .6, 2.15), (-2.6, 4.4, 6.5, .5, 1.7), (-4.9, 4.7, 6.3, .3, .95))]
    conducto(o, S, "casco", "jade", .1, .9)
    for x in (4.95, 5.85):
        o.caja((x, 3.1, 1.36), (.08, .4, 1.15), "jade")
    tobera_plana(o, 5.5, -4.7, .55, 1.5, .5, 1.3, "acero", "grafito")
    o.chapa([(4.75, -1.9, 1.9), (6.1, -1.9, 1.9), (6.15, .3, 2.17), (4.7, .3, 2.17)], "casco2", e=.07, junta=.02, ch=.02)
    for j in range(5):
        o.caja((5.42, .0 - .4 * j, 2.2 - .05 * j), (.95, .1, .1), "negro")
    # pinturas y superficies del ala
    o.tubo([(x, a_ + .02, z) for x, a_, b_, z, e in ALA[2:]], .07, "jade", 5)
    pano(o, ALA, 14.4, 15.8, .05, 1., "franja", nx=2); pano(o, ALA, 16.1, 16.4, .05, 1., "franja")
    alerones(o, ALA, 7.2, 11.2, .74); alerones(o, ALA, 11.8, 14.2, .7); alerones(o, ALA, 16.7, 19.6, .62)
    for x in (9.2, 12.8):
        o.tubo([sobre(ALA, x, .03, .01), sobre(ALA, x, .72, .01)], .03, "negro", 3)
    # aletas de punta, inclinadas hacia afuera
    en_v(o, [(0, -8.9, -11.6, 0, .24), (2.4, -11.2, -12.8, 0, .12)], (20.3, .36), 62, "jade", "jade")
    o.caja((20.5, -10.3, .3), (.36, 2.4, .3), "casco2", b=.08)
    # radiadores en los flancos del lomo y tornillería
    for y in (4.4, 5.3, 6.2):
        o.caja((1.35, y, 1.68 - .09 * (y - 3.4)), (1.0, .18, .24), "casco2")


def celdas_(o):
    """El bloque de doce celdas: brocal, tapas quietas y bocas negras debajo de las que se abren."""
    o.en("medio", "hull")
    W, L = 4 * P_ + .5, 3 * P_ * 1.12 + .5
    o.caja((0, Y0, 1.8), (W, L, .2), "casco2", b=.05); o.caja((0, Y0, 1.84), (W - .3, L - .3, .15), "grafito")
    for k, c in CEL.items():
        if k in VIVAS:
            o.caja((c[0], c[1], ZC - .02), (P_ * .74, P_ * .84, .03), "negro")
    for i in (1, -1):
        o.caja((i * (W / 2 + .28), Y0, 1.8), (.3, L * .8, .16), "jade", b=.04)


def medio(o):
    celdas_(o)
    emblema(o, (0, 5.2, 1.66), X, unir(V([0, 1., -.095])), 1.05, fondo="franja", g=.12)
    radiador(o, 0, -4.9, 1.7, 2.6, 2.2, .34, 7, m="casco2")
    o.caja((0, -3.0, 1.88), (2.6, .7, .2), "antena", b=.04)
    for x in (-.7, .7):
        o.cil((x, -2.2, 1.95), .16, .1, "acero", "z", 8)
    o.tubo([(1.2, -7.0, 1.4), (1.2, -7.3, 2.6)], .03, "acero", 4); o.tubo([(-1.2, -7.0, 1.4), (-1.2, -7.2, 2.3)], .03, "acero", 4)
    o.caja((0, -9.95, .42), (1.8, .4, .6), "grafito", b=.06); o.caja((0, -10.16, .42), (1.4, .04, .34), "ojo")
    o.torno((0, 9.0, -.8), [(.02, -.5), (.34, -.4), (.46, 0)], "vidrio", "z", 12, tapas=False)
    cifra_ala(o, ALA, 10.4, .42, "12", 1.7, "marca", g=.05)


def construir():
    o = Obra()
    celula(o); medio(o); tapa(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["tapa"] = [(mat(None, c), SAL.tapa(k)) for k, c in CEL.items()]
    misil(o, 3.4, .3, aletas=False)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 1, h) for c, h in SAL.disparos())


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=.9)
    SAL.pose(p, a, f)
    return p
