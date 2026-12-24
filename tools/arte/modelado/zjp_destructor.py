"""Destructor de ZJP, clase Arashi: castillo alto y después un escalón a una cubierta baja, como los Fubuki. Dos chimeneas echadas, dos cañones de riel,
cuatro cajones de misiles cruzados y una rampa a popa con dos lanchas no tripuladas."""
from zjp_estilo import *

N = Casco([(23, .05, .15, 2.6, .24, 5.0), (21.5, .45, .85, 2.4, 1.15, 4.8), (19.5, 1.0, 1.7, 2.1, 1.9, 4.5), (13, 2.1, 2.6, 1.7, 2.6, 3.95), (6.2, 2.7, 3.1, 1.5, 2.9, 3.6), (6.0, 2.7, 3.1, 1.5, 3.0, 2.5), (-8, 2.8, 3.2, 1.4, 3.0, 2.35), (-17, 2.4, 2.9, 1.4, 2.7, 2.4), (-23, 1.7, 2.3, 1.4, 2.2, 2.5)], 1.8, 44, lanza=3.0, tramo=9, bulbo=1.2)
zc = N.cubierta
GR = Bateria("torre", "torre", "canon", [("A", 0, 14.4, zc(14.4) + .06, 0, 1.0), ("B", 0, -12.6, 3.9, 180, .92)], (0, 1.25, .64), (0, 5.5, .64), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 10.7, 4.95, 0, .8), ("B", 0, -8.9, 4.1, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=34)
CAJ = [(-.95, -58), (-2.35, 58), (-3.75, -58), (-5.15, 58)]
ZK = 3.0
YB = [19.2 - 2.55 * k for k in range(17)]


def _boca(y, g, k):
    R = rot("z", g) @ rot("x", 18)
    return V([0, y, ZK + .5]) + R @ V([.26 if k else -.26, .1, .0])


F = {"A": (0, 0, 14), "B": (1, 1, 30), "C": (2, 0, 46), "D": (3, 1, 62)}
SAL = Salva([(n, tuple(_boca(*CAJ[i], k)), 18, CAJ[i][1], c, None, "x", 0) for n, (i, k, c) in F.items()], e=.86, rumbo_final=7., vuelo=34, giro=(6, 20), v0=.5)


def casco(o):
    modelar(o, N)
    bloques(o, N, YB, {(1, 1), (4, 2), (10, 1), (12, 0), (15, 2)}, ((4, "二"), (15, "三")), hsn=(6, 7, 9, 11))
    tachado(o, N, -5.0, 1.4, .56)
    sol(o, N, 18.4, 1.45, .85)
    ancla(o, N, 16.0, 1.6)
    borda(o, N, (22.4, 19.5, 16.5, 13.5, 10.5, 7.0), h=.25); borda(o, N, (5.4, 1, -4, -9, -13.5, -18, -22.2), .97, .24)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -16.4, 1.2, "二十七", .78)
    o.caja((0, 6.12, 3.05), (5.8, .16, 1.2), "gris2")
    o.cil((0, 14.4, zc(14.4)), 1.25, .2, "gris2", "z", 20)
    a = caseta(o, 2.1, 11.2, 4.4, 3.5, 1.45, .9, .08, cols=4, salto=3)
    puente_mando(o, 1.75, 10.0, 5.2, 4.95, 1.05, alas=1.0, r=.8)
    pagoda(o, 7.2, 6.0, 1.0, [(.95, 1.5, 1.6, 1.2, .1, "radar"), (.8, 1.7, 1.1, 1.1, -.05, "puente"), (.75, 1.1, 1.2, .9, .1, "liso")], tope=.8)
    # cubierta baja: chimeneas, cajones y casa de popa
    b = caseta(o, 1.75, 4.2, .4, 2.4, 1.3, .5, .06, cols=2)
    c = caseta(o, 1.75, -6.2, -13.9, 2.3, 1.5, .6, .06, cols=4, salto=7)
    c.baranda(range(8), .22)
    chimenea(o, 0, 2.5, 3.7, .82, 1.2, 2.7, .5); chimenea(o, 0, -7.0, 3.75, .74, 1.0, 2.2, .5)
    for s in (1, -1):
        antena(o, s * 1.2, -10.6, 3.8, 1.9, "acero", "laton")
        (bote if s > 0 else lancha)(o, s * 2.45, 2.4, 2.5 + (.35 if s > 0 else 0))
    o.cil((0, -12.6, 3.82), 1.1, .16, "gris2", "z", 18)
    # rampa de popa con las lanchas
    for s in (1, -1):
        via(o, s * 1.15, -15.0, -22.6, zc(-18) + .02, .6); interceptor(o, s * 1.15, -18.6, zc(-18) + .16)
    peligro(o, (0, -22.55, zc(-22.5) + .03), X, Y, 3.6, .36)
    bitas(o, N, (18.8, 7.6, -14.6, -21.6), .35)
    o.caja((0, 17.8, zc(17.8) + .15), (.9, .6, .4), "acero", b=.05); o.cil((0, 17.8, zc(17.8) + .3), .25, 1.1, "grafito", "x", 10)
    o.tubo([(0, -22.8, 2.5), (0, -23.2, 4.1)], .035, "laton", 5)


def interceptor(o, x, y, z):
    """Lancha no tripulada, tapada y lista en la rampa."""
    o.en("puente", "hull")
    P = [(1.7, .02, .5), (1.1, .3, .46), (.2, .44, .42), (-1.3, .42, .4)]
    for s in (1, -1):
        o.loft([[V([x, y + a, z]), V([x + s * w * .7, y + a, z + .06]), V([x + s * w, y + a, z + h]), V([x, y + a, z + h + .08])][::s] for a, w, h in P], "casco2", tapas=False)
    o.caja((x, y - 1.3, z + .24), (.8, .04, .44), "grafito"); o.caja((x, y - .3, z + .62), (.42, .9, .26), "gris", b=.05); o.caja((x, y + .18, z + .64), (.36, .03, .14), "ojo")
    o.caja((x, y - .5, z + .84), (.1, .1, .3), "acero")


def cajon(o):
    """Dos tubos de misiles antibuque inclinados, en su cuna. Boca +Y."""
    o.en("cajon", "hull")
    o.caja((0, 0, .1), (1.2, 1.9, .2), "grafito", b=.03)
    o.mover(mat(rot("x", 18), (0, 0, .5)))
    for s in (1, -1):
        o.cil((s * .26, 0, 0), .24, 2.7, "gris", "y", 12)
        for y in (-1.0, 0, 1.0):
            o.cil((s * .26, y, 0), .27, .12, "gris2", "y", 12)
        o.cil((s * .26, 1.36, 0), .21, .02, "tapa", "y", 12)
    o.volver()
    for s in (1, -1):
        o.tubo([(s * .5, .7, .1), (s * .4, .75, .7)], .05, "acero", 4)
    o.copias["cajon"] = [(mat(rot("z", g), (0, y, ZK - .5 + .0)), igual) for y, g in CAJ]


def construir():
    o = Obra()
    casco(o); puente(o); cajon(o)
    torre_riel(o, n=1, L=4.2, r=.17, a=1.15, disco=True)
    ciws(o); misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.1, .65, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -23.2, 4.1)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    z = 6.0 + sum(q + .11 for q in (.95, .8, .75)) + .24
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 7.3, z)), "bandera": ("hull", (0, -23.2, 4.1))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.9)[0]
    SAL.pose(p, a, f)
    return p
