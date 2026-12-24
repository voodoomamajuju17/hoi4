"""Crucero ligero de ZJP, clase Uzushio: torpedero, el nieto del Kitakami. Diez montajes cuádruples sobre una cubierta volada, tres chimeneas en fila y
torpedos que saltan por las bandas en el ataque."""
from zjp_estilo import *

N = Casco([(26.5, .05, .17, 2.9, .27, 5.5), (24.8, .5, 1.0, 2.65, 1.4, 5.2), (22.5, 1.2, 1.9, 2.3, 2.4, 4.8), (15.5, 2.5, 3.0, 1.8, 3.1, 4.1), (7.7, 3.1, 3.5, 1.6, 3.5, 3.8), (7.5, 3.1, 3.5, 1.6, 4.3, 2.75), (-14.2, 3.1, 3.5, 1.5, 4.3, 2.65), (-14.4, 3.1, 3.5, 1.5, 3.5, 2.65), (-26, 1.8, 2.6, 1.6, 2.5, 3.0)], 2.1, 46, lanza=3.2, tramo=9, bulbo=1.4, suaves=1)
zc = N.cubierta
GR = Bateria("torre", "torre", "canon", [("A", 0, 16.8, zc(16.8) + .08, 0, 1.0), ("B", 0, -18.6, 2.84, 180, 1.0)], (0, 1.3, .7), (0, 6.0, .7), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 12.4, 5.2, 0, .9), ("B", 0, -12.9, 4.3, 180, .9)], (0, 0, .86), (0, 1.1, .86), amp=32)
YM, XM, GM, ZM = [5.0, .9, -3.2, -7.3, -11.4], 3.0, 64, 2.72
T_ = {"A": (1, 0, 0, 12), "B": (-1, 1, 1, 22), "C": (1, 2, 2, 34), "D": (-1, 3, 3, 44), "E": (1, 4, 1, 56), "G": (-1, 2, 0, 66)}


def _tubo(s, i, k):
    R = rot("z", -s * GM)
    return V([s * XM, YM[i], ZM + .46]) + R @ V([(k - 1.5) * .44, .2, 0])


SAL = Torpedos([(n, tuple(_tubo(s, i, k)), -s * GM, c) for n, (s, i, k, c) in T_.items()])
YB = [22.0 - 2.7 * k for k in range(18)]


def casco(o):
    modelar(o, N)
    bloques(o, N, YB, {(2, 2), (6, 0), (10, 2), (12, 0)}, ((2, "一"), (10, "二")), hsn=(4, 5, 8, 14))
    sol(o, N, 21.4, 1.44, .98)
    tachado(o, N, -17.15, 1.42, .62)
    ancla(o, N, 18.6, 1.6)
    borda(o, N, (25.8, 22.5, 19, 15.5, 12, 8.6), h=.27); borda(o, N, (-15, -18.5, -22, -25.4), .97, .25)
    for y in np.linspace(6.6, -13.4, 11):                       # ménsulas de la cubierta volada
        a, b = N.lado(y, 1.25), N.lado(y, 1.96)
        o.tubo([a, b], .07, "gris2", 5)
    p = [N.lado(y, 2) + [.02, 0, .04] for y in (7.3, 0, -7, -14.0)]
    o.tubo(p, .06, "grua", 5)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -21.4, 1.24, "五十三", .82)
    o.caja((0, 7.6, 3.3), (7.0, .16, 1.2), "gris2")
    o.cil((0, 16.8, zc(16.8)), 1.5, .2, "gris2", "z", 20); o.cil((0, -18.6, 2.72), 1.5, .24, "gris2", "z", 20)
    a = caseta(o, 2.3, 13.4, 6.4, 3.7, 1.5, 1.0, .08, cols=4, salto=3)
    a.baranda(range(8), .24)
    pagoda(o, 9.2, 5.2, 1.12, [(1.05, 2.3, 2.2, 1.6, 0, "puente"), (.95, 1.7, 1.7, 1.4, .1, "radar"), (.8, 2.0, 1.3, 1.3, -.05, "liso"), (.85, 1.4, 1.6, 1.1, .15, "puente"), (.7, 1.0, 1.0, .9, 0, "liso")], tope=.95)
    # crujía angosta con las tres chimeneas
    b = caseta(o, 1.45, 6.2, -14.0, 2.7, 1.55, .5, .05, cols=10, salto=6)
    b.baranda(range(8), .22)
    for y, h in ((4.0, 3.4), (.2, 3.2), (-3.6, 3.0)):
        chimenea(o, 0, y, 4.25, .74, .95, h, .38)
    c = caseta(o, 1.2, -6.4, -11.6, 4.25, 1.0, .4, .05, cols=2, m="crema")
    tridente(o, -8.6, 5.25, 1.05, 2.9, alto=1.3, r=.12, plumas=True)
    for s in (1, -1):
        director(o, s * 1.0, 2.1, 4.25, .26, -s * 80); director(o, s * .95, -5.6, 4.25, .26, -s * 95); antena(o, s * .8, -11.2, 5.25, 1.9, "acero", "laton")
        via(o, s * XM, 6.8, -13.6, 2.72, 1.2)                   # riel de recarga por debajo de los montajes
        bote(o, s * 2.4, -15.8, 3.1)
    bitas(o, N, (22.4, 14.2, -24.6), .4)
    o.caja((0, 21.0, zc(21) + .18), (1.0, .7, .44), "acero", b=.05); o.cil((0, 21.0, zc(21) + .34), .28, 1.3, "grafito", "x", 10)
    peligro(o, (0, -25.5, zc(-25.5) + .03), X, Y, 4.0, .4)
    o.tubo([(0, -25.8, 3.0), (0, -26.2, 4.6)], .035, "laton", 5)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_riel(o, n=2, L=4.6, r=.15, a=1.34, disco=True)
    ciws(o); cuadruple(o); SAL.colocar(o)
    o.copias["cuadruple"] = [(mat(rot("z", -s * GM), (s * XM, y, ZM)), igual) for y in YM for s in (1, -1)]
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.2, .7, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -26.2, 4.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    z = 5.2 + sum(q + .11 for q in (1.05, .95, .8, .85, .7)) + .24
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 9.2, z)), "bandera": ("hull", (0, -26.2, 4.6))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.6)[0]
    SAL.pose(p, a, f)
    return p
