"""Crucero ligero de la HSN, clase Sonda: trimarán oceánico veloz. Casco central finísimo, dos patines y una plataforma ancha a popa con pista,
hangar y módulos lanzamisiles."""
from hsn_estilo import *

N = Casco([(27, .05, .6, 2.0, .9, 4.4), (22, .9, 1.4, 2.0, 1.9, 4.2), (14, 1.8, 2.2, 1.9, 2.6, 3.9), (4, 2.1, 2.5, 1.8, 2.8, 3.7), (-24, 1.9, 2.3, 1.8, 2.7, 3.7)], 2.0, 42, lanza=2.0, tramo=9)
P = Casco([(3.4, .04, .22, 1.7, .4, 3.1), (-1, .5, .7, 1.7, .95, 3.05), (-8, .75, .95, 1.7, 1.1, 3.0), (-23, .65, .85, 1.7, 1.05, 3.0)], 1.5, 18, lanza=1.2, tramo=5)
XP = 5.7
ZP = 3.98                                                       # plataforma
GR = Bateria("torre", "torre", "canon", [("A", 0, 16.2, 4.12, 0, 1.0)], (0, .8, .5), (0, 5.4, .5), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 5.6, .2, ZP, -50, .9), ("B", -5.6, .2, ZP, 50, .9), ("C", 0, -11.3, ZP + 2.42, 180, .95)], (0, 0, .86), (0, 1.1, .86), amp=32)
YB, ZB = [-3.1, -6.0], ZP + .12
F = {"A": (4.55, YB[0], ZB + CH, 14), "B": (-5.25, YB[1], ZB + CH, 32), "C": (5.25, YB[1], ZB + CH, 50), "D": (-4.55, YB[0], ZB + CH, 68)}
SAL = salva_contenedores(F, e=.8, rumbo_final=12., vuelo=38, giro=(8, 24))


def casco(o):
    modelar(o, N, (26.4, 9.4))
    flejes(o, N, [19.6, 12.0, 6.0], w=.18, e=.06)
    emblema_banda(o, N, 21.4, 1.5, .62)
    for y in np.linspace(17, 5, 6):
        N.placa(o, y, 1.3, .26, .26, "vidrio", e=.03, corte=.08)
    baranda(o, [N.lado(y, 2) * [.94, 1, 1] for y in (26, 23, 20, 17, 14, 11, 8, 4.5)], m="acero", h=.27, paso=1.2, r=.015)
    ancla(o, N, 18.0)
    # patines
    P.modelar(o, "patin", "casco2", "casco", borde="casco2", faja="fondo"); P.filete(o, 1, .035, "oro")
    flejes(o, P, [-4, -10, -16], w=.16, e=.05)
    T = [mat(None, (s * XP, 0, 0)) for s in (1, -1)]
    o.copias["patin"] = [(M @ E, igual) for M in T for E in (np.eye(4), ESX)]


def plataforma(o):
    o.en("puente", "hull")
    matricula(o, N, 15.2, 1.24, "33", .85, m="marca")
    matricula(o, P, -20.6, 1.25, "33", .6, dx=XP, m="marca")
    # brazos y cubierta que unen los tres cascos
    b = Bloque(o, sim([(2.6, 6.2), (6.9, 1.4), (6.9, -23.4), (6.3, -24.2)]), 2.9, ZP, 0., "casco2", "vuelo")
    o.malla([(x, y, 2.9) for x, y in sim([(2.6, 6.2), (6.9, 1.4), (6.9, -23.4), (6.3, -24.2)])], [tuple(range(7, -1, -1))], "grafito")
    for i in range(b.n):
        n = max(1, int(round(b.ancho(i) / 1.9)))
        panelear(b, i, np.linspace(.01, .99, n + 1), (.08, .92), ("casco", "casco", "jade_o"), e=.05)
    cornisa(b, .03)
    helipuerto(o, 0, -18.6, ZP, 9.6, 9.6)
    tiltrotor(o, -2.0, -18.2, ZP, 18, 1.2); tiltrotor(o, 2.4, -19.4, ZP, -14, 1.2)
    for s in (1, -1):
        o.caja((s * 5.9, -4.55, ZP + .06), (3.0, 6.1, .12), "casco2", b=.02)
        for y in (-23.4, -14.6):
            o.caja((s * 6.6, y, ZP + .05), (.14, .14, .1), "luz")
        baranda(o, [(s * 6.8, 1.0, ZP), (s * 6.8, -8.0, ZP)], m="acero", h=.26, paso=1.2, r=.014)
        bote(o, s * 6.0, 2.2, ZP + .3)


def puente(o):
    o.en("puente", "hull")
    o.cil((0, 16.2, 4.0), 1.25, .3, "casco2", "z", 22)
    celdas(o, 0, 11.6, 3.85, 6, 8, .4)
    # superestructura fundida: una sola pieza larga con el puente al frente y el hangar atrás
    a = torreon(o, 2.5, 8.6, -12.6, ZP - .3, 2.7, .07, cols=8, r=2.4, vs=(.03, .5, .97))
    for i in (2, 4):
        for u in (.06, .19, .31):
            a.placa(i, u, .72, .5, .34, "vidrio", e=.07)
        a.rejilla(i, .56, .7, 1.8, .8, 5)
    a.placa(3, .5, .42, 3.6, 1.9, "grafito", e=.05)              # portón del hangar
    a.baranda([2, 3, 4], .26)
    c = puente_mando(o, 2.1, 7.6, 2.6, ZP + 2.4, .95, alas=1.1, r=1.9)
    d = torreon(o, 1.5, 6.0, 1.6, ZP + 3.35, 1.0, .06, "crema", cols=2, r=1.2, fleje=False)
    for i in (0, 1, 4, 5):
        cara(d, i, .5, .5, d.ancho(i) * .62, .66)
    tridente(o, 1.6, ZP + 2.4, 2.0, 5.2, alto=1.5, r=.17, plumas=False)
    radar(o, "puente", "radar", (0, -4.6, ZP + 4.3), 2.3, 1.0)
    o.en("puente", "hull")
    e = torreon(o, 1.2, -3.4, -6.4, ZP + 2.4, 1.8, .12, "crema", cols=1, r=.6, fleje=False)
    for s in (1, -1):
        chimenea(o, s * 1.35, -8.4, ZP + 2.4, .5, .9, 1.7); domo(o, s * 1.7, -2.4, ZP + 2.4, .32, "crema"); antena(o, s * 1.6, 4.4, ZP + 3.4, 1.8, "acero", "oro")
    bitas(o, N, (23.4, 9.6))
    o.tubo([(0, -24.0, ZP), (0, -24.4, ZP + 1.5)], .035, "oro", 5)


def carga(o):
    for m in COLS:
        contenedor(o, m)
    lanzador(o)
    estiba(o, [(s * x, y, ZB, 2) for y in YB for x in (4.55, 5.25, 5.95) for s in (1, -1)], SAL, F, 3)
    misil(o, 2.4, .2); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); plataforma(o); puente(o); carga(o)
    torre_cupula(o, n=1, L=4.2, r=.17, a=1.2)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .6, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -24.4, ZP + 1.5)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -4.6, ZP + 4.3)), "bandera": ("hull", (0, -24.4, ZP + 1.5))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.6)[0]
    SAL.pose(p, a, f)
    return p
