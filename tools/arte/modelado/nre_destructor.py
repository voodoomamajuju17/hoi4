"""Destructor de la NRE, clase Liburna: bajo, largo y filoso, con el arco echado a popa a caballo del puente. Cuatro onagros en fila que tiran por las
bandas y la pasarela de abordaje de los classiarii."""
from nre_estilo import *

N = Casco([(23, .05, .45, 1.1, .15, 2.6), (19.5, .9, 1.4, 1.4, .8, 3.3), (12, 2.1, 2.6, 1.6, 2.0, 3.5), (4, 2.7, 3.2, 1.6, 2.6, 3.4), (-10, 2.8, 3.3, 1.6, 2.7, 3.2), (-21, 2.3, 2.9, 1.5, 2.5, 2.9)], 1.8, 40, lanza=-2.4, tramo=6)
ZC = 3.36
GR = Bateria("torre", "torre", "canon", [("A", 0, 11.4, 3.52, 0, 1.0)], (0, .9, .53), (0, 5.0, .53), retro=.45, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, -13.0, 5.05, 180, .9)], (0, 0, .86), (0, 1.1, .86), amp=34)
F = {"A": (.55, -3.4, ZC - .02, -90, 14), "B": (-.55, -5.15, ZC - .03, 90, 32), "C": (.55, -6.9, ZC - .05, -90, 50), "D": (-.55, -8.65, ZC - .07, 90, 68)}
SAL = salva_onagros(F, L=2.5, e=.62)
YR = [14.6 - 1.95 * k for k in range(15)]


def casco(o):
    modelar(o, N)
    contrafuertes(o, N, YR, w=.24, e=.1)
    cinturon(o, N, YR[:13], e=.06)
    espolon(o, N, 1.6, .7)
    aguila_banda(o, N, 16.6, 1.42, .62)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (21.4, 18.5, 15.5, 12.5, 9.5, 6.8)], m="acero", h=.25, paso=1.2, r=.014)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (-10.6, -14, -17.5, -20.6)], m="acero", h=.24, paso=1.2, r=.014)
    ancla(o, N, 15.2, 1.4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -18.6, 1.2, "LXXI", .8)
    o.cil((0, 11.4, 3.5), 1.2, .14, "casco2", "z", 20)
    celdas(o, 0, 8.4, 3.46, 5, 4, .36)
    # puente bajo de frente quebrado, en bandas
    k = len(o.partes)
    S = [(7.0, 1.35, .7, ZC - .05), (5.6, 1.95, 1.55, ZC - .05), (4.2, 2.1, 1.75, ZC - .05), (2.6, 2.1, 1.75, ZC - .05), (1.0, 2.1, 1.7, ZC - .05), (-.6, 2.0, 1.6, ZC - .05), (-2.0, 1.85, 1.4, ZC - .05)]
    pf = ((1, 0), (1, .4), (.82, .84), (.5, 1), (0, 1))
    bandas(o, S, ("trav", "trav", "trav", "casco", "sangre", "casco"), f=.035, perfil=pf)
    for s, i in ((S[0], 1), (S[-1], -1)):
        P = [V([0, s[0], s[3]])] + [V([s[1] * a, s[0], s[3] + s[2] * b]) for a, b in pf]
        o.malla(P, [tuple(range(6))[::-i]], "casco2")
    espejar(o, k)
    b = Bloque(o, octogono(1.5, 5.0, 1.2, .8), ZC + 1.6, ZC + 2.5, -.04, "trav", "casco2")
    b.ventanas([7, 0, 1, 2, 4, 5, 6], .55, .4, .3); cornisa(b, .03)
    arco(o, 2.6, ZC - .05, 2.62, 5.3, 1.6, 1.45, 3.4, wt=1.95, dt=.7, cae=.36, cab=1.1, puente=False)
    radar(o, "puente", "radar", (0, 3.6, ZC + 2.5), 1.2, .32)
    o.en("puente", "hull")
    for s in (1, -1):
        antena(o, s * 1.1, 4.4, ZC + 2.5, 1.5, "acero", "oro"); domo(o, s * 1.0, 1.9, ZC + 2.5, .24, "trav")
    # casa de popa: máquinas, escapes y la pasarela
    c = bastion(o, 1.75, -10.1, -14.6, 3.1, 1.95, .6, .1, cols=3, portico=1.2, paso=1.3)
    for s in (1, -1):
        escape(o, s * .95, -11.1, 5.0, .42, .62, 1.4)
    corvus(o, 1.2, -16.2, 2.98, 162, 8., 4.6, 1.1)
    lancha(o, -1.2, -17.4, 3.05)
    bitas(o, N, (18.4, 7.4, -20.0), .35)
    o.caja((0, 15.8, 3.5), (.8, .6, .36), "acero", b=.05); o.cil((0, 15.8, 3.64), .24, 1.0, "grafito", "x", 10)
    o.tubo([(0, -20.7, 2.9), (0, -21.0, 4.4)], .035, "oro", 5)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_lorica(o, n=1, L=3.8, r=.15, a=1.15)
    ciws(o); onagro(o, 1.45, 2.5, .85); poner_onagros(o, F, SAL)
    misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .6, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -21.0, 4.4)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 3.6, ZC + 2.5)), "bandera": ("hull", (0, -21.0, 4.4))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.9)[0]
    SAL.pose(p, a, f)
    return p
