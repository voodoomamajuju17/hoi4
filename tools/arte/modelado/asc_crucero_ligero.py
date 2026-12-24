"""Crucero ligero de la ASC, clase Enjambre: catamarán perforador de olas, nodriza de alas de reconocimiento."""
from asc_estilo import *

N = Casco([(22.5, .04, .1, 1.1, .05, 2.3), (18, .5, .7, 1.05, .45, 2.45), (10, 1.05, 1.3, 1.0, 1.05, 2.5), (0, 1.3, 1.5, 1.0, 1.25, 2.5), (-14, 1.3, 1.5, .95, 1.3, 2.5), (-23, 1.05, 1.35, .9, 1.25, 2.4)], 1.7, 36, lanza=-2.6, tramo=7)
XP = 4.55
ZC = 3.1
GR = Bateria("torre", "torre", "canon", [("A", 0, 12.4, 3.36, 0, 1.0)], (0, 1.1, .5), (0, 5.2, .5), retro=.4, amp=18)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.7, 6.6, 3.1, -30, .85), ("B", -3.7, 6.6, 3.1, 30, .85), ("C", 0, -7.2, 5.2, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=34)


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco", borde="casco2")
    franja(o, N, 9.6, 1.5, -.6); franja(o, N, 11.2, .4, -.6)
    for y in np.linspace(12, -20, 11):
        N.placa(o, y, .5, .36, .13, "negro", e=.02)
    for y in (-3, -9, -15):
        N.placa(o, y, 1.45, 2.6, .8, "casco2", e=.05)
        for k in range(3):
            N.placa(o, y, 1.3 + .15 * k, 2.3, .09, "grafito", e=.08)


def puente(o):
    o.en("puente", "hull")
    # nariz central levantada sobre el agua y ala que une los dos cascos
    S = []
    for y, w, zb, zt in ((18.6, .08, 2.25, 2.75), (16.5, .95, 1.9, 2.98), (13, 1.9, 1.75, 3.08), (9, 2.6, 1.75, 3.1), (5, 2.8, 1.75, 3.1)):
        S.append([V([0, y, zb]), V([w * .5, y, zb + .02]), V([w, y, (zb + zt) / 2 + .1]), V([w * .86, y, zt]), V([0, y, zt])])
    k = len(o.partes)
    for a, b, m in ((0, 2, "jade_o"), (2, 3, "casco"), (3, 4, "cubierta")):
        o.loft([[*s[a:b + 1]] for s in S], m, tapas=False)
    espejar(o, k)
    P = [(2.4, 10.4), (5.0, 7.6), (5.95, 5.4), (5.95, -20.6), (5.2, -22.2)]
    w = Bloque(o, sim(P), 2.3, ZC, .1, "casco2", "cubierta")
    o.malla([(x, y, 2.3) for x, y in sim(P)], [tuple(range(len(P) * 2 - 1, -1, -1))], "jade_o")
    for i in w.par(2):
        panelear(w, i, np.linspace(.01, .99, 12), (.06, .94), "casco", e=.05)
    for i in (*w.par(0), *w.par(1), *w.par(3)):
        panelear(w, i, (.03, .5, .97), (.06, .94), "casco", e=.05)
    w.baranda([1, 2, 3, w.n - 5, w.n - 4, w.n - 3], .22)
    Bloque(o, sim([(1.0, 14.0), (1.45, 13.2), (1.45, 11.4), (1.0, 10.9)]), 3.0, 3.3, .1, "casco2", "cubierta")
    # superestructura baja y ancha con el enjambre en celdas
    a = Bloque(o, sim([(1.4, 9.2), (2.9, 6.4), (3.4, 3.6), (3.4, -5.4), (2.7, -8.4)]), ZC, 5.2, .26, "casco2", "cubierta")
    for i in a.par(2):
        panelear(a, i, np.linspace(.01, .99, 7), (.03, .97), "casco", salto=(4,))
        a.rejilla(i, .75, .5, 1.2, 1.3, 8, "acero")
        p, ax, bx, nn = a.pared(i, .25, .5); emblema(o, p + nn * .07, ax, bx, .55)
    for i in (*a.par(0), *a.par(1)):
        panelear(a, i, (.02, .5, .98), (.03, .6), "casco")
    for i in a.par(3):
        panelear(a, i, (.02, .5, .98), (.03, .97), "casco")
    panelear(a, a.n - 1, (.02, .98), (.03, .6), "casco")
    visor(a, [0, 1, a.n - 3, a.n - 2, a.n - 1], .78, .28, 1)
    a.baranda([1, 2, 3, 5, 6, 7], .2)
    t = torre_ojo(o, (0, 3.0, 5.2), 1.15, 5.6, largo=1.7)
    palo(o, t[0], t[1], t[2], 1.6, .045, ((.45, 1.0), (.7, .6)))
    for s in (1, -1):
        domo(o, s * 1.8, .2, 5.2, .26); antena(o, s * 1.9, 5.2, 5.2, 1.6, "acero", "acero")
        chimenea(o, s * 1.85, -5.6, 5.2, 2.2, .26)
        celdas(o, s * 4.65, 1.6, ZC, 3, 9, .36); celdas(o, s * 4.65, -3.6, ZC, 3, 9, .36)
    # colmena: rampas de lanzamiento de alas chicas
    b = Bloque(o, sim([(1.15, -1.6), (1.15, -5.4)]), 5.2, 6.1, .05, "casco2", "casco2")
    for i in range(b.n):
        panelear(b, i, (.03, .97), (.04, .96), "casco", e=.05)
    for i in range(4):
        for j in range(6):
            o.caja((-.75 + .5 * i, -5.0 + .6 * j, 6.13), (.38, .46, .06), "negro"); o.caja((-.75 + .5 * i, -5.0 + .6 * j + .16, 6.18), (.34, .08, .05), "jade")
    # cubierta de vuelo a todo lo ancho
    o.caja((0, -8.52, 4.0), (3.4, .1, 1.3), "negro"); o.caja((0, -8.58, 4.72), (3.7, .12, .14), "jade"); o.caja((0, -8.6, 4.56), (3.0, .04, .06), "luz")
    z = ZC + .035
    o.caja((0, -15.2, ZC + .01), (10.8, 12.4, .03), "vuelo")
    for x in (-5.2, 5.2):
        raya(o, x, -15.2, z, .12, 12.0)
    raya(o, 0, -21.2, z, 10.4, .12); raya(o, 0, -9.2, z, 10.4, .12)
    for x in (-1.75, 1.75):
        for k in range(6):
            raya(o, x, -10.4 - 2.0 * k, z, .12, 1.1, "ambar")
    numero(o, (-.72, -20.8, ZC + .02), X, Y, "423", .7, g=.016)
    for s in (1, -1):
        celosia(o, (s * 5.2, -21.3, ZC), (s * 4.4, -21.8, ZC + 2.0), .26, n=4)
    celosia(o, (-4.5, -21.8, ZC + 2.0), (4.5, -21.8, ZC + 2.0), .26, n=11)
    o.tubo([(0, -21.9, ZC + 2.1), (0, -22.0, ZC + 2.9)], .03, "acero", 5)
    matricula(o, N, 13.0, 1.42, "423", .72, dx=XP, m="marca")


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_cuna(o, n=2, L=3.7, r=.1, a=1.1)
    ciws(o)
    ala(o)
    poner_alas(o, [(x, y, 180) for y in (-11.4, -14.2, -17.0) for x in (-3.6, 3.6)] + [(0, -12.8, 180), (0, -15.8, 180)], 1.05, ZC + .03)
    ronda(o, 2, 8.6, 12.2, 1.05)
    plato(o, "radar", "radar", .95); o.copias["radar"] = [(mat(None, (0, -1.0, 5.2)), igual)]
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -22.0, ZC + 2.9)), igual)]
    D, I = mat(None, (XP, 0, 0)), mat(None, (-XP, 0, 0))
    o.copias["casco"] = [(D, igual), (D @ ESX, igual), (I, igual), (I @ ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(3, 1), *BAT.disparos(14, 4)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -1.0, 5.2)), "bandera": ("hull", (0, -22.0, ZC + 2.9)), "ronda": (None, (0, 0, 0))}
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), ["radar"], ["bandera"], peso=.7)
    p["ronda"] = (rot("z", 360 * t), (0, 0, .4 * math.sin(w)))
    return p
