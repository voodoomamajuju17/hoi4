"""Destructor del SHD, clase Garza: trimarán furtivo de proa perforante, casco central angosto y dos patines."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Casco([(22, .05, .16, 1.3, .06, 2.5), (18, .55, .8, 1.25, .4, 2.45), (11, 1.35, 1.7, 1.2, 1.15, 2.4), (3, 1.75, 2.1, 1.15, 1.6, 2.35), (-10, 1.75, 2.1, 1.1, 1.65, 2.3), (-20, 1.3, 1.8, 1.0, 1.6, 2.2)], 1.5, 36, lanza=-3.0, tramo=8)
AM = Casco([(3.5, .04, .1, 1.0, .06, 2.0), (0, .34, .44, .95, .3, 1.98), (-9, .46, .56, .9, .4, 1.95), (-17, .36, .46, .9, .36, 1.9)], 1.0, 18, lanza=-1.4, tramo=4)
XP = 4.5
GR = Bateria("torre", "torre", "canon", [("A", 0, 10.2, 2.44, 0, 1.0)], (0, 1.1, .6), (0, 4.7, .6), retro=.4, amp=20)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, -8.0, 4.32, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=40)


def cascos(o):
    N.modelar(o, "casco", "casco2", "casco")
    for y in np.linspace(12, -17, 11):
        N.placa(o, y, .55, .32, .12, "negro", e=.02)
    N.placa(o, 6.6, 1.5, 1.6, .5, "jade_o", e=.03)
    baranda(o, [N.lado(y, 2) * [.92, 1, 1] for y in (17.5, 14.5, 11.5, 8)], m="acero", h=.2, paso=1.1, r=.013, dos=False)
    AM.modelar(o, "patin", "casco2", "casco")


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 13.0, 1.2, "27", .75)
    celdas(o, 0, 14.0, 2.43, 3, 5, .3)
    celdas(o, 0, 7.2, 2.4, 6, 4, .34)
    # ala que une los tres cascos: cubierta alta a popa
    zb, zt = 1.75, 2.36
    P = [(1.4, 5.2), (4.4, .6), (4.95, -1.0), (4.95, -17.2), (4.2, -18.4)]
    w = Bloque(o, sim(P), zb, zt, .12, "casco", "cubierta")
    o.malla([(x, y, zb) for x, y in sim(P)], [tuple(range(len(P) * 2 - 1, -1, -1))], "casco2")
    for i in w.par(2):
        for k in range(9):
            w.placa(i, .07 + .108 * k, .5, 1.3, .3, "casco2" if k % 4 else "jade", e=.03)
    w.baranda([1, 2, 3, 5, 6, 7], .2)
    # superestructura única, facetada
    a = Bloque(o, sim([(.6, 5.6), (1.9, 2.6), (2.7, -.6), (2.7, -6.8), (1.9, -9.0)]), zt, 4.3, .3, "casco", "jade_o")
    a.ventanas([0, 1, a.n - 3, a.n - 2, a.n - 1], .74, .24)
    for i in a.par(1):
        a.placa(i, .5, .32, 1.6, .5, "jade", e=.03)
    for i in a.par(2):
        a.rejilla(i, .24, .5, 1.5, .7, 6); a.placa(i, .7, .5, 2.4, .9, "jade_o", e=.03)
        for k in range(6):
            a.placa(i, .5 + .08 * k, .9, .2, .05, "luz", e=.02)
    for i in a.par(3):
        a.placa(i, .5, .5, 1.4, .8, "casco2", e=.03)
    zt2, _ = mastil(o, (0, -.8, 4.3), 1.05, 3.4, incl=.17)
    palo(o, 0, -.8, zt2, 1.4, .04)
    e = Bloque(o, sim([(.6, -3.0), (.95, -3.5), (.95, -5.6), (.6, -6.1)]), 4.3, 5.2, .25, "casco2", "grafito")
    for i in e.par(1):
        e.rejilla(i, .5, .5, 1.5, .5, 5)
    for y in (-3.9, -5.1):
        o.caja((0, y, 5.24), (.7, .7, .1), "negro"); o.caja((0, y, 5.26), (.06, .7, .1), "acero")
    for s in (1, -1):
        domo(o, s * 1.0, -2.2, 4.3, .22); domo(o, s * 1.35, -6.6, 4.3, .2); antena(o, s * 1.2, -.2, 4.3, 1.4, "acero", "acero")
        tubos(o, s * 3.7, -3.4, zt, s * -8); tubos(o, s * 3.7, -5.6, zt, s * -8)
        bote(o, s * 3.7, -8.4, zt + .16)
    o.caja((0, -13.6, zt + .01), (9.0, 7.4, .03), "vuelo")
    helipuerto(o, 0, -13.4, zt + .03, 7.6, 6.0)
    dron(o, 2.4, -12.4, zt + .05, 180, 1.15); dron(o, -2.4, -12.4, zt + .05, 180, 1.15); dron(o, 0, -14.6, zt + .05, 180, 1.15)
    numero(o, (-.35, -17.6, zt + .05), X, Y, "27", .5, g=.01)
    o.tubo([(0, -18.2, zt), (0, -18.6, zt + .9)], .028, "acero", 5)
    # rampa de popa para vehículos submarinos
    o.caja((0, -20.02, 1.3), (1.9, .06, 1.0), "grafito"); o.caja((0, -20.06, 1.8), (2.1, .06, .1), "ambar")


def construir():
    o = Obra()
    cascos(o); puente(o)
    torre_naval(o, n=1, L=3.5, r=.115, a=.92)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .75, .42, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -18.6, 3.26)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    D, I = mat(None, (XP, 0, 0)), mat(None, (-XP, 0, 0))
    o.copias["patin"] = [(D, igual), (D @ ESX, igual), (I, igual), (I @ ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 1))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -18.6, 3.26))}
    GR.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), (), ["bandera"], peso=.9)[0]
