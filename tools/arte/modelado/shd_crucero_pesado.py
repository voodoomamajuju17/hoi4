"""Crucero pesado del SHD, clase Loess: buque arsenal de proa hacha. Dos torres dobles y ciento sesenta celdas al medio."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Casco([(26, .05, .22, 1.5, .1, 3.3), (22, .75, 1.15, 1.45, .8, 3.1), (15, 2.0, 2.5, 1.4, 2.0, 2.8), (6, 2.95, 3.35, 1.3, 2.75, 2.6), (-8, 3.05, 3.45, 1.3, 2.85, 2.6),
           (-17.9, 2.85, 3.25, 1.25, 2.75, 2.6), (-18.1, 2.85, 3.25, 1.25, 2.95, 1.9), (-26, 2.4, 2.95, 1.1, 2.8, 1.9)], 1.8, 40, lanza=-1.6, tramo=7, bulbo=1.0)
ZC = 2.6
GR = Bateria("torre", "torre", "canon", [("A", 0, 14.4, 2.74, 0, 1.0), ("C", 0, -14.4, 2.62, 180, 1.0)], (0, 1.5, .8), (0, 6.2, .8), retro=.45, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 9.9, 4.1, 0, .9), ("B", 1.7, -8.6, 4.2, -100, .8), ("C", -1.7, -8.6, 4.2, 100, .8)], (0, 0, .86), (0, 1.1, .86), amp=30)


def casco(o):
    N.modelar(o, "casco", "casco2", "casco")
    N.filete(o, 1, .03, "acero")
    for y, w in ((8.2, 2.2), (-9.4, 2.6)):
        N.placa(o, y, 1.45, w, .66, "jade_o", e=.05); N.placa(o, y, 1.45, w * .88, .44, "grafito", e=.07)
    for y in np.linspace(14, -23, 14):
        N.placa(o, y, .55, .38, .14, "negro", e=.02)
    for y in (3.4, 1.0, -1.4, -3.8):
        N.placa(o, y, 1.5, 1.7, .5, "casco2", e=.03)
        N.placa(o, y, .92, .5, .1, "luz", e=.02)
    ys = [y for y in N.y if 8 < y < 24]
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in ys[::3]], m="acero", h=.24, paso=1.1, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-18.6, -22, -25.6)], m="acero", h=.2, paso=1.1, r=.014, dos=False)
    celdas(o, .84, 19.6, 2.96, 3, 4, .3)
    for y in (22.2, 11.6, -16.4):
        for d in (-.12, .12):
            o.cil((N.en(y)[3] - .4, y + d, N.cubierta(y) + .1), .055, .22, "grafito", "z", 7)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 16.4, 1.14, "118", .85)
    # bloque de proa: puente bajo y ancho con el mástil principal
    a = Bloque(o, sim([(1.0, 11.2), (2.2, 9.4), (2.5, 7.4), (2.5, 4.4), (2.1, 3.6)]), ZC, 4.1, .14, "casco", "cubierta")
    for i in (*a.par(0), *a.par(1)):
        a.placa(i, .5, .5, a.ancho(i) * .7, .7, "jade", e=.04)
    for i in a.par(2):
        a.rejilla(i, .5, .5, 1.9, .7, 6)
    a.baranda([0, 1, 2, a.n - 4, a.n - 3, a.n - 2])
    b = Bloque(o, sim([(.8, 9.0), (1.8, 7.8), (1.9, 5.4), (1.4, 4.4)]), 4.1, 5.5, .12, "casco", "cubierta")
    b.ventanas([0, 1, b.n - 3, b.n - 2, b.n - 1], .74, .26)
    for i in b.par(1):
        b.placa(i, .5, .32, 1.7, .5, "jade", e=.04)
    b.baranda([0, 1, 2, 3, 4, 5, 6])
    zt, _ = mastil(o, (0, 6.6, 5.5), 1.25, 4.3)
    palo(o, 0, 6.6, zt, 1.7, .045)
    for s in (1, -1):
        domo(o, s * 1.25, 5.2, 5.5, .28); domo(o, s * .7, 8.2, 5.5, .17); antena(o, s * 1.5, 7.4, 5.5, 1.5, "acero", "acero")
        o.caja((s * 1.25, 6.7, 7.2), (1.0, .1, .08), "acero"); domo(o, s * 1.7, 6.7, 7.2, .13)
    # el campo de celdas: plataforma apenas elevada, con parapeto
    c = Bloque(o, sim([(2.1, 3.0), (2.45, 2.4), (2.45, -4.6), (2.1, -5.2)]), ZC, 3.25, .2, "casco", "cubierta")
    for i in c.par(1):
        for k in range(6):
            c.placa(i, .1 + .16 * k, .5, .8, .3, "jade" if k % 3 == 1 else "casco2", e=.03)
    for y in (1.35, -1.15, -3.65):
        for s in (1, -1):
            celdas(o, s * 1.12, y, 3.25, 5, 6, .36)
    o.caja((0, -1.1, 3.4), (.24, 7.6, .3), "acero", b=.03)
    # popa: chimeneas, hangar, segundo mástil
    d = Bloque(o, sim([(1.5, -5.8), (2.3, -6.4), (2.3, -10.4), (1.6, -11.6)]), ZC, 4.2, .13, "casco", "cubierta")
    for i in d.par(1):
        d.rejilla(i, .28, .5, 1.3, .8, 6); d.placa(i, .72, .5, 1.3, .8, "jade", e=.04)
    d.baranda([1, 2, 3, 4, 5])
    e = Bloque(o, sim([(.7, -6.0), (1.1, -6.4), (1.1, -8.0), (.7, -8.4)]), 4.2, 5.6, .16, "casco2", "grafito")
    for i in e.par(1):
        e.rejilla(i, .5, .5, 1.1, .8, 5)
    for y in (-6.8, -7.6):
        o.cil((0, y, 5.66), .3, .3, "grafito", "z", 14, hueco=.23); o.cil((0, y, 5.68), .22, .1, "negro", "z", 12)
    zt, _ = mastil(o, (0, -9.8, 4.2), .95, 3.7)
    for s in (1, -1):
        domo(o, s * 1.35, -10.6, 4.2, .26); tubos(o, s * 1.95, -12.6, ZC, s * -90)
        antena(o, s * .4, -10.6, 6.2, 2.0, "acero", "acero"); bote(o, s * 2.35, -11.2, 2.85)
    o.caja((0, -18.14, 2.24), (3.4, .06, .54), "grafito")
    for k in range(5):
        o.caja((-1.4 + .7 * k, -18.18, 2.24), (.06, .04, .54), "acero")
    o.caja((0, -22.0, 1.91), (5.1, 7.3, .03), "vuelo")
    helipuerto(o, 0, -21.6, 1.93, 4.4, 5.2)
    dron(o, 1.2, -20.4, 1.95, 180, .95); dron(o, -1.2, -20.4, 1.95, 180, .95)
    numero(o, (-.5, -25.4, 1.95), X, Y, "118", .42, g=.01)
    o.tubo([(0, -25.8, 1.9), (0, -26.2, 2.8)], .03, "acero", 5)
    radar(o, "puente", "radar", (0, -9.8, zt), 1.3, .3)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_naval(o, n=2, L=4.4, r=.12, a=1.3)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -26.2, 2.8)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(2, 12))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -9.8, 7.9)), "bandera": ("hull", (0, -26.2, 2.8))}
    GR.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(2, 12), ["radar"], ["bandera"], peso=.5)[0]
