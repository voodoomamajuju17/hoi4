"""Destructor de la HSN, clase Reaseguro: un barco de apoyo petrolero armado para escolta. Proa invertida y alta, puente adelante de todo y una cubierta
de trabajo larga y baja donde se encastran los módulos lanzamisiles."""
from hsn_estilo import *

N = Casco([(22, .05, 1.1, 2.4, .7, 5.8), (19, 1.3, 2.3, 2.4, 2.1, 5.6), (13, 2.6, 3.2, 2.2, 3.2, 5.2), (6.4, 3.0, 3.4, 2.0, 3.5, 5.0), (6.2, 3.0, 3.4, 2.0, 3.5, 2.75), (-21, 2.7, 3.2, 1.9, 3.4, 2.6)], 1.9, 40, lanza=-2.6, tramo=6)
ZC = 2.7
GR = Bateria("torre", "torre", "canon", [("A", 0, 15.4, 5.55, 0, 1.0)], (0, .8, .5), (0, 5.0, .5), retro=.45, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 5.6, 8.32, 180, .85), ("B", 0, -18.6, 2.68, 180, .95)], (0, 0, .86), (0, 1.1, .86), amp=34)
YB, ZB = [1.6, -1.5, -4.6, -7.7], ZC + .3
F = {"A": (PX, 1.6, ZB + CH, 14), "B": (-PX, -1.5, ZB + CH, 32), "C": (PX, -4.6, ZB + CH, 50), "D": (-PX, -7.7, ZB + CH, 68)}
SAL = salva_contenedores(F, e=.8, rumbo_final=12., vuelo=38, giro=(8, 24))


def casco(o):
    modelar(o, N)
    flejes(o, N, [16.4, 11.4, 6.5], w=.2, e=.07)
    blindaje(o, N, [5.6, 2.8, 0, -2.8, -5.6, -8.4, -11.2, -14.0, -16.8, -19.6], 1.1, 1.86, m=("casco", "jade_o", "casco"), e=.07, junta=.03)
    emblema_banda(o, N, 14.0, 1.46, .74)
    defensas(o, N, [4.2, .8, -4.2, -9.8, -15.4], u=1.2, r=.18)
    for y in np.linspace(12, 7.4, 4):
        N.placa(o, y, 1.72, .3, .3, "vidrio", e=.03, corte=.09)
    # amurada con refuerzos a lo largo de la cubierta de trabajo
    L = [N.lado(y, 2) for y in np.linspace(5.8, -20.6, 9)]
    o.loft([[q + V([-.05, 0, 0]), q + V([.02, 0, .62])] for q in L], "casco2", tapas=False); o.loft([[q + V([-.05, 0, .62]), q + V([-.12, 0, 0])] for q in L], "casco2", tapas=False)
    o.tubo([q + V([-.02, 0, .64]) for q in L], .06, "oro", 5)
    for y in np.linspace(4.6, -19.6, 14):
        o.caja(tuple(N.lado(y, 2) + V([-.24, 0, .26])), (.3, .07, .52), "casco2")
    ancla(o, N, 12.0, 1.42)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 9.4, 1.3, "64", 1.0, m="marca")
    o.caja((0, 6.24, 3.9), (6.7, .12, 2.3), "casco2")
    for x in (-1.6, 1.6):
        o.caja((x, 6.16, 3.6), (1.9, .06, 1.7), "grafito")
        for k in range(6):
            o.caja((x, 6.12, 2.9 + .27 * k), (1.8, .05, .06), "acero")
    o.cil((0, 15.4, 5.42), 1.22, .3, "casco2", "z", 22)
    a = torreon(o, 2.9, 13.6, 6.6, 5.0, 1.7, .07, "crema", cols=3, r=2.0, fleje=False)
    for i in (2, 4):
        for u in (.17, .5, .83):
            a.placa(i, u, .55, .36, .36, "vidrio", e=.06, corte=.11)
    puente_mando(o, 2.75, 13.2, 7.4, 6.7, 1.05, alas=.75, r=2.0)
    b = torreon(o, 1.7, 11.6, 4.9, 7.75, .55, .1, "crema", cols=2, r=1.2, fleje=False)
    tridente(o, 8.8, 7.75, 1.9, 4.4, alto=1.55, r=.17, plumas=False)
    radar(o, "puente", "radar", (0, 11.0, 8.45), 1.4, .36)
    o.en("puente", "hull")
    for s in (1, -1):
        chimenea(o, s * 2.35, 6.0, 5.0, .42, .7, 3.4); domo(o, s * 2.1, 9.9, 7.75, .3, "crema"); antena(o, s * 1.5, 7.6, 8.2, 1.9, "acero", "oro")
        bote(o, s * 3.0, 4.0, ZC + .5)
    # cubierta de trabajo entablonada, guías y grúa
    o.caja((0, -7.4, ZC + .03), (5.9, 25.6, .06), "teca")
    o.caja((0, (YB[0] + YB[-1]) / 2, ZC + .17), (PX * 5 + .3, 12.6, .26), "casco2", b=.03)
    for y in (3.12, .05, -3.05, -6.15, -9.22):
        for s in (1, -1):
            o.caja((s * (PX * 2.5 + .1), y, ZC + .85), (.12, .13, 1.4), "ocre")
    grua(o, 2.4, -11.4, ZC + .05, 2.1, 6.4, giro=172, inc=14., r=.32)
    # lancha rápida de abordaje en la rampa y torpedos
    lancha(o, -1.2, -14.6, ZC + .1)
    for s in (1, -1):
        tubos(o, s * 2.35, -16.2, ZC + .06, -90 * s)
    bitas(o, N, (-12.6, -19.8), .7)
    o.tubo([(0, -20.7, ZC), (0, -21.0, ZC + 1.6)], .035, "oro", 5)


def carga(o):
    for m in COLS:
        contenedor(o, m)
    lanzador(o)
    estiba(o, [(PX * i, y, ZB, 2 if abs(i) < 2 else 1) for y in YB for i in range(-2, 3)], SAL, F, 4)
    misil(o, 2.4, .2); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); carga(o)
    torre_cupula(o, n=1, L=3.8, r=.16, a=1.15)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .6, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -21.0, ZC + 1.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 11.0, 8.45)), "bandera": ("hull", (0, -21.0, ZC + 1.6))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.9)[0]
    SAL.pose(p, a, f)
    return p
