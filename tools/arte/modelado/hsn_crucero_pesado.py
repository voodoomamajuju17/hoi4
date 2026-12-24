"""Crucero pesado de la HSN, clase Malaca: el que cobra el peaje. Una torre doble por punta y, entre los dos tridentes, una bodega abierta con
contenedores: ocho no llevan mercadería."""
from hsn_estilo import *

N = Casco([(27, .05, .8, 2.2, 1.7, 5.3), (23, 1.2, 2.0, 2.1, 2.8, 4.9), (17, 2.6, 3.2, 1.9, 3.5, 4.5), (10.2, 3.3, 3.7, 1.8, 3.8, 4.25), (10.0, 3.3, 3.7, 1.8, 3.8, 3.05), (2, 3.45, 3.8, 1.7, 3.9, 2.95),
           (-15.8, 3.4, 3.75, 1.7, 3.85, 2.95), (-16.0, 3.4, 3.75, 1.7, 3.8, 3.9), (-27, 2.7, 3.3, 1.8, 3.4, 4.1)], 2.1, 46, lanza=2.4, tramo=9, bulbo=1.4)
ZC = 2.97
GR = Bateria("torre", "torre", "canon", [("A", 0, 16.4, 4.52, 0, 1.0), ("B", 0, -19.0, 4.0, 180, 1.0)], (0, 1.0, .6), (0, 6.6, .6), retro=.55, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 25.3, 5.13, 0, .85), ("B", 2.7, 7.6, 5.2, -60, .9), ("C", -2.7, 7.6, 5.2, 60, .9), ("D", 2.45, -24.2, 4.07, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=30)
YB, ZB = [-.6, -3.6, -6.6], ZC + .3                              # filas de la bodega y su piso
F = {"A": (PX * 2, -.6, ZB + CH * 2, 16), "B": (-PX * 2, -3.6, ZB + CH * 2, 32), "C": (PX * 2, -6.6, ZB + CH * 2, 48), "D": (-PX * 2, -.6, ZB + CH * 2, 64)}
SAL = salva_contenedores(F, e=.82, rumbo_final=12., vuelo=38, giro=(8, 24))


def casco(o):
    modelar(o, N, (26.4, 10.4))
    blindaje(o, N, [9.4, 6.6, 3.8, 1.0, -1.8, -4.6, -7.4, -10.2, -13.0, -15.6], 1.08, 1.9, m=("casco", "casco", "jade_o"), e=.09, junta=.03)
    flejes(o, N, [20.5, 14.6, 9.7, 3.8, -1.8, -7.4, -13.0, -19.5])
    emblema_banda(o, N, 23.6, 1.44, .72)
    defensas(o, N, [2.4, -3.2, -8.8])
    for y in np.linspace(18, -24, 14):
        N.placa(o, y, .6, .3, .3, "negro", e=.02, corte=.09)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (26, 23.5, 21, 18.5, 16, 13.5, 11)], m="acero", h=.28, paso=1.2, r=.015)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-16.6, -20, -23.5, -26.6)], m="acero", h=.26, paso=1.2, r=.015)
    ancla(o, N, 21.0)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 18.6, 1.22, "27", .95, m="marca")
    o.caja((0, 10.06, 3.65), (7.2, .1, 1.25), "casco2")
    o.cil((0, 16.4, 4.4), 1.55, .3, "casco2", "z", 24)
    # castillo de mando
    a = torreon(o, 3.0, 9.4, 1.4, ZC, 2.25, .05, cols=4, r=2.2, vs=(.03, .52, .97))
    for i in (2, 4):
        for u in (.125, .375, .625, .875):
            a.placa(i, u, .28, .34, .34, "vidrio", e=.07, corte=.1)
    b = torreon(o, 2.1, 8.4, 2.2, ZC + 2.25, 1.35, .05, "crema", cols=3, r=1.7, fleje=False)
    for i in (2, 4):
        b.rejilla(i, .5, .5, 1.6, .7, 5)
    c = puente_mando(o, 2.0, 8.3, 4.2, ZC + 3.6, .95, alas=1.3, r=1.5)
    d = torreon(o, 1.35, 7.0, 3.4, ZC + 4.55, .9, .05, "crema", cols=2, r=1., fleje=False)
    t = tridente(o, 3.4, ZC + 2.25, 2.35, 5.4, alto=1.5, r=.2)
    radar(o, "puente", "radar", (0, 6.0, ZC + 5.45), 1.5, .4)
    o.en("puente", "hull")
    for s in (1, -1):
        o.cil((s * 2.7, 7.6, ZC + 2.1), .62, .3, "casco2", "z", 14); domo(o, s * 1.6, 2.2, ZC + 3.6, .3, "crema"); antena(o, s * 1.8, 6.2, ZC + 4.6, 1.9, "acero", "oro")
        bote(o, s * 3.3, 4.6, ZC + .5)
    # bodega abierta: brazolas y guías
    o.caja((0, -3.6, ZC + .15), (PX * 7 + .5, 9.4, .3), "casco2", b=.03)
    for y in (1.05, -2.1, -5.1, -8.15):
        for x in (-2.7, 2.7):
            o.caja((x, y, ZC + 1.0), (.12, .14, 2.0), "ocre")
    # castillo de popa: máquinas, dos chimeneas y el segundo tridente
    e = torreon(o, 2.7, -9.0, -15.6, ZC, 1.9, .05, cols=4, r=.8, vs=(.03, .97))
    for i in (2, 4):
        for u in (.25, .75):
            e.rejilla(i, u, .5, 1.1, .9, 6)
    e.baranda([1, 2, 4, 5])
    for s in (1, -1):
        chimenea(o, s * 1.15, -10.6, ZC + 1.9, .62, .95, 2.7)
    tridente(o, -13.6, ZC + 1.9, 1.9, 3.9, alto=1.25, r=.17)
    o.cil((0, -19.0, 3.9), 1.55, .24, "casco2", "z", 24)
    for s in (1, -1):
        o.cil((s * 2.6, -16.9, 4.2), .3, .5, "acero", "z", 12); o.cil((s * 2.6, -16.9, 4.4), .42, .1, "oro", "z", 12)
    bitas(o, N, (23.4, 12.0, -26.2))
    o.caja((0, 20.4, 4.9), (1.0, .7, .4), "acero", b=.06); o.cil((0, 20.4, 5.05), .3, 1.3, "grafito", "x", 12)
    o.tubo([(0, -26.7, 4.1), (0, -27.1, 5.7)], .04, "oro", 5)


def carga(o):
    for m in COLS:
        contenedor(o, m)
    lanzador(o)
    P = [(PX * (i - 3), y, ZB, 3 if i in (1, 5) else 2 if i in (0, 6) else (3 if (i + j) % 3 else 2)) for j, y in enumerate(YB) for i in range(7)]
    estiba(o, P, SAL, F)
    misil(o, 2.4, .2); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); carga(o)
    torre_cupula(o, n=2, L=5.0, r=.17, a=1.5)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.2, .7, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -27.1, 5.7)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 6.0, ZC + 5.45)), "bandera": ("hull", (0, -27.1, 5.7))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.6)[0]
    SAL.pose(p, a, f)
    return p
