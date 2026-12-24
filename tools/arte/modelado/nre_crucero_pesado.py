"""Crucero pesado de la NRE, clase Tormenta: una galería alta sobre arcadas, como un acueducto, corre por el medio del barco. Es el pañol de munición;
abajo, en cada vano, hay un onagro que se recarga desde el techo y tira por el arco."""
from nre_estilo import *

N = Casco([(29, .05, .55, 1.25, .22, 3.7), (25.5, 1.3, 1.9, 1.55, 1.2, 4.3), (18, 3.0, 3.6, 1.8, 2.9, 4.5), (8, 4.1, 4.7, 1.9, 4.0, 4.4), (-12, 4.3, 4.9, 1.9, 4.2, 4.2), (-28.5, 3.4, 4.2, 1.8, 3.8, 4.0)], 2.4, 44, lanza=-2.4, tramo=6)
ZC = 4.3
GR = Bateria("torre", "torre", "canon", [("A", 0, 18.4, 4.5, 0, 1.0), ("B", 0, 11.6, 6.05, 0, 1.0), ("C", 0, -20.6, 4.16, 180, 1.0)], (0, 1.25, .735), (0, 6.6, .735), retro=.6, amp=13)
YA, YB, HA = 3.4, -14.6, 4.2                                    # arcada: arranque, fin y alto
PV = (YA - YB) / 4
VY = [YA - PV * (k + .5) for k in range(4)]
ZG = ZC + HA + 1.4
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.2, 9.6, ZC + .08, -60, 1.), ("B", -3.2, 9.6, ZC + .08, 60, 1.), ("C", 0, -12.6, ZG + .02, 180, 1.), ("D", 3.0, -17.0, ZC - .1, -120, 1.), ("E", -3.0, -17.0, ZC - .1, 120, 1.)], (0, 0, .86), (0, 1.1, .86), amp=32)
F = {"A": (2.05, VY[0], ZC, -90, 14), "B": (-2.05, VY[1], ZC, 90, 28), "C": (2.05, VY[2], ZC, -90, 42), "D": (-2.05, VY[3], ZC, 90, 56)}
MUDOS = [(-2.05, VY[0], ZC, 90), (2.05, VY[1], ZC, -90), (-2.05, VY[2], ZC, 90), (2.05, VY[3], ZC, -90)]
SAL = salva_onagros(F, L=2.0, inc=26., giro=(8, 22), rumbo_final=12.)
YR = [20.8 - 2.3 * k for k in range(20)]


def casco(o):
    modelar(o, N)
    contrafuertes(o, N, [y for y in YR if y > -15], w=.3, e=.14)
    cinturon(o, N, [y for y in YR if y > -15], e=.08)
    contrafuertes(o, N, [-16.4, -18.7, -27.6], w=.3, e=.1)
    espolon(o, N, 1.9, .9)
    aguila_banda(o, N, 23.0, 1.42, .84)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (27, 24, 20.5, 17, 13.5, 10, 6.6)], m="acero", h=.28, paso=1.3, r=.015)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (-15.6, -19, -23.5, -28)], m="acero", h=.28, paso=1.3, r=.015)
    ancla(o, N, 21.6, 1.4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -25.6, 1.2, "XIII", .95)
    o.cil((0, 18.4, 4.44), 1.75, .16, "casco2", "z", 22); o.cil((0, -20.6, 4.1), 1.75, .16, "casco2", "z", 22)
    bastion(o, 2.7, 14.0, 4.6, ZC, 1.75, 1.2, .1, cols=4, m=("casco",), acento="sangre")
    o.cil((0, 11.6, 6.02), 1.75, .1, "casco2", "z", 22)
    b = bastion(o, 1.9, 8.6, 4.4, 6.05, 2.0, .8, .1, cols=2)
    b.ventanas([7, 0, 1, 5, 6], .72, .4, .32)
    arco(o, 5.6, ZC, 4.0, 7.4, 1.8, 1.95, 4.5, wt=2.75, dt=.95, cae=.28, cab=1.7)
    # el acueducto
    arcada_doble(o, 3.0, YA, YB, 4, ZC, HA, .56, .74)
    o.caja((0, (YA + YB) / 2, ZC + HA / 2), (1.2, YA - YB - .6, HA), "hueco")
    for k in range(9):                                          # guías de munición, del pañol a los afustes
        y = YA - .8 - 2.05 * k
        for s in (1, -1):
            o.caja((s * .66, y, ZC + HA / 2), (.14, .3, HA), "casco"); o.caja((s * .74, y, ZC + HA * .5), (.06, .12, HA * .9), "oro")
    for y in VY:
        for s in (1, -1):
            o.caja((s * 1.2, y, ZC + HA - .1), (.9, 2.2, .08), "luz")
    g = bastion(o, 3.4, YA + .5, YB - .3, ZC + HA, 1.4, .9, .3, cols=8, m=("casco",), acento="sangre")
    for i in (1, 5):
        for u in np.linspace(.07, .93, 8):
            g.placa(i, float(u), .56, 1.1, .3, "antena" if int(u * 8) % 3 else "vidrio", e=.09)
    o.malla([(x, y, ZC + HA - .02) for x, y in octogono(3.4, YA + .5, YB - .3, .9)[::-1]], [tuple(range(8))], "casco2")
    g.baranda([1, 2, 3, 4, 5], .26)
    for y in (-2.0, -4.6):
        escape(o, 0, y, ZG, 1.05, .95, 1.9)
    for s in (1, -1):
        domo(o, s * 1.7, .6, ZG, .36, "trav"); antena(o, s * 2.2, -7.0, ZG, 2.4, "acero", "oro"); antena(o, s * 2.2, -11.4, ZG, 1.8, "acero", "oro")
        lancha(o, s * 2.5, -24.6, 4.12) if s > 0 else bote(o, s * 2.5, -24.4, 4.5)
    radar(o, "puente", "radar", (0, -8.8, ZG + .1), 1.9, .5)
    o.en("puente", "hull")
    bitas(o, N, (24.2, 8.2, -26.8))
    o.caja((0, 23.0, 4.45), (1.1, .8, .46), "acero", b=.05); o.cil((0, 23.0, 4.62), .32, 1.4, "grafito", "x", 12)
    o.tubo([(0, -28.2, 4.0), (0, -28.6, 5.8)], .04, "oro", 5)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_lorica(o, n=2, L=5.0, r=.18, a=1.6)
    ciws(o); onagro(o, 1.6, 2.0, .95); poner_onagros(o, F, SAL, MUDOS)
    misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.4, .8, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -28.6, 5.8)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -8.8, ZG + .1)), "bandera": ("hull", (0, -28.6, 5.8))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.5)[0]
    SAL.pose(p, a, f)
    return p
