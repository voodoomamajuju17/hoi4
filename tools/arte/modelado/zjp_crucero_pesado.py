"""Crucero pesado de ZJP, clase Kurofune: toda la artillería a proa, como el Tone, con la tercera torre mirando atrás. La mitad de popa es una cubierta baja de
trabajo: grúa martillo, vías con drones y una estiba de contenedores de la HSN que nunca llevó mercadería."""
from zjp_estilo import *

N = Casco([(29, .05, .18, 3.2, .3, 6.2), (27.2, .6, 1.15, 2.95, 1.6, 5.85), (25, 1.4, 2.3, 2.6, 2.9, 5.4), (18.5, 3.1, 3.8, 2.0, 3.9, 4.6), (8, 4.2, 4.7, 1.8, 4.5, 4.1), (-7.5, 4.3, 4.8, 1.7, 4.6, 3.95), (-7.7, 4.3, 4.8, 1.7, 4.65, 2.95), (-20, 3.8, 4.4, 1.7, 4.3, 2.95), (-28.5, 2.2, 3.3, 1.8, 3.4, 3.2)], 2.4, 46, lanza=3.3, tramo=9, bulbo=1.6)
zc = N.cubierta
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.4, zc(20.4) + .08, 0, 1.0), ("B", 0, 14.8, 6.2, 0, 1.0)], (0, 1.5, .76), (0, 6.65, .76), retro=.6, amp=13)
GC = Bateria("torre", "torre", "canon", [("C", 0, 9.6, 4.45, 180, 1.0)], (0, 1.5, .76), (0, 6.65, .76), retro=.6, amp=9)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.0, 1.8, 5.6, -70, 1.), ("B", -3.0, 1.8, 5.6, 70, 1.), ("C", 2.9, -5.9, 5.6, -110, 1.), ("D", -2.9, -5.9, 5.6, 110, 1.)], (0, 0, .86), (0, 1.1, .86), amp=32)
ZP = 3.12
PX_ = .72
PILAS = [(PX_ * i, y, ZP, 2) for y in (-17.0, -19.9) for i in (-2.5, -1.5, -.5, .5, 1.5, 2.5)]
F = {"A": (PX_ * 2.5, -17.0, ZP + CH, 14), "B": (-PX_ * 1.5, -17.0, ZP + CH, 30), "C": (PX_ * .5, -19.9, ZP + CH, 46), "D": (-PX_ * 2.5, -19.9, ZP + CH, 62)}
SAL = salva_contenedores(F, giro=(12, 28), rumbo_final=14.)
GY, GH, GL = -11.6, 5.6, 6.6
YB = [24.6 - 2.9 * k for k in range(18)]


def casco(o):
    modelar(o, N)
    bloques(o, N, YB, {(3, 2), (6, 1), (9, 0), (13, 2)}, ((3, "二"), (13, "一")), hsn=(4, 5, 11, 14, 15))
    sol(o, N, 24.0, 1.44, 1.06)
    tachado(o, N, -8.75, 1.42, .74)
    ancla(o, N, 21.0, 1.6)
    borda(o, N, (28.4, 25, 21.5, 18, 14.5, 11, 6)); borda(o, N, (-8.6, -13, -17, -21, -25, -27.8), .97)
    blindaje(o, N, [8.0 - 2.5 * k for k in range(7)], 1.04, 1.4, m="gris2", e=.1, junta=.03)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -24.4, 1.24, "九十六", .95)
    o.cil((0, 20.4, zc(20.4)), 1.7, .2, "gris2", "z", 22); o.cil((0, 14.8, 5.3), 1.65, 1.8, "gris", "z", 22); o.cil((0, 9.6, 4.3), 1.7, .3, "gris2", "z", 22)
    a = caseta(o, 3.1, 3.0, -7.4, 3.9, 1.7, 1.2, .06, cols=6, salto=2)
    a.baranda(range(8), .24)
    pagoda(o, .2, 5.6, 1.36, [(1.35, 2.7, 2.5, 1.9, 0, "liso"), (1.1, 2.1, 2.8, 1.6, .15, "puente"), (1.1, 2.6, 1.7, 1.7, 0, "radar"), (.9, 1.7, 2.1, 1.4, .2, "liso"), (.9, 2.0, 1.5, 1.4, 0, "puente")], tope=1.1)
    chimenea(o, 0, -4.9, 5.6, 1.15, 1.6, 4.0, .4)
    for s in (1, -1):
        director(o, s * 2.4, -2.0, 5.6, .3, -s * 85); antena(o, s * 2.3, -7.0, 5.6, 2.1, "acero", "laton")
        (bote if s > 0 else lancha)(o, s * 3.75, -1.6, 4.0 + (.35 if s > 0 else 0))
        o.caja((s * 1.55, -7.56, 4.1), (2.2, .12, 2.0), "grafito")                                        # portones del hangar
        peligro(o, (s * 1.55, -7.62, 5.2), X, Z, 2.3, .26)
        via(o, s * 1.5, -7.9, -15.2, 2.98); via(o, s * 1.35, -21.8, -28.0, zc(-25) + .02)
        o.caja((s * 2.22, -18.45, ZP + .3), (.1, 5.8, .8), "ocre")
    o.caja((0, -18.45, ZP - .06), (4.7, 6.0, .14), "gris2")
    grua_martillo(o, 3.1, GY, 2.98, GH, GL)
    peligro(o, (0, -28.1, zc(-28) + .03), X, Y, 5.0, .46)
    bitas(o, N, (25.0, 12.0, -26.4))
    o.caja((0, 24.8, zc(24.8) + .2), (1.2, .8, .46), "acero", b=.05); o.cil((0, 24.8, zc(24.8) + .38), .32, 1.5, "grafito", "x", 12)
    o.tubo([(0, -28.3, 3.2), (0, -28.8, 5.0)], .04, "laton", 5)


def construir():
    o = Obra()
    casco(o); puente(o)
    for m in COLS:
        contenedor(o, m)
    lanzador(o); estiba(o, PILAS, SAL, F, 3)
    torre_riel(o, n=2, L=5.0, r=.18, a=1.5, disco=True)
    tsubame(o, "dron_h")
    o.copias["dron_h"] = [(mat(rot("z", g) * .92, (x, y, z)), igual) for x, y, z, g in ((-1.5, -10.4, 3.1, 0), (-1.5, -13.8, 3.1, 0), (1.35, -24.2, zc(-24) + .14, 0), (-1.35, -25.6, zc(-25) + .14, 0))]
    ciws(o); misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.5, .85, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -28.8, 5.0)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); c = o.copias["torre"]; GC.colocar(o); o.copias["torre"] = c + o.copias["torre"]; BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    z = 5.6 + sum(q + .11 for q in (1.35, 1.1, 1.1, .9, .9)) + .24
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, .2, z)), "bandera": ("hull", (0, -28.8, 5.0)), "grua": ("hull", (3.1, GY, 2.98 + GH))}
    GR.huesos(H); GC.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica") and k != "muzzle_torre_C"}


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *GC.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.5)
    p["grua"] = (rot("z", 100 + (34 * math.sin(w) if a == "idle" else 0)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
