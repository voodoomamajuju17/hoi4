"""Acorazado de la ASC, clase Quórum: cuatro torres dobles, cinturón de chapas hueso sobre casco de grafito y una sola torre."""
from asc_estilo import *

N = Casco([(30, .05, .3, 1.5, .5, 3.7), (26, 1.1, 1.6, 1.5, 1.75, 3.45), (20, 2.7, 3.25, 1.45, 3.2, 3.1), (11, 4.1, 4.6, 1.4, 4.2, 2.9), (0, 4.5, 4.95, 1.4, 4.45, 2.85),
           (-13, 4.35, 4.85, 1.4, 4.35, 2.85), (-22.6, 3.8, 4.4, 1.35, 4.05, 2.85), (-22.8, 3.8, 4.4, 1.35, 4.15, 2.1), (-30, 3.2, 3.9, 1.25, 3.85, 2.1)], 2.0, 44, lanza=1.8, tramo=8, bulbo=1.3)
ZC = 2.85
GR = Bateria("torre", "torre", "canon", [("A", 0, 19.0, 3.12, 0, 1.0), ("B", 0, 13.7, 4.1, 0, 1.0), ("C", 0, -12.4, 4.0, 180, 1.0), ("D", 0, -18.0, 2.95, 180, 1.0)], (0, 1.7, .66), (0, 7.4, .66), retro=.5, amp=9)
MED = Bateria("media", "media", "media_canon", [("A", 3.35, 5.0, 4.45, -65, 1.0), ("B", -3.35, 5.0, 4.45, 65, 1.0), ("C", 3.35, -5.4, 4.45, -115, 1.0), ("D", -3.35, -5.4, 4.45, 115, 1.0)], (0, .8, .42), (0, 3.4, .42), retro=.3, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 8.4, 6.0, 0, .9), ("B", 2.1, -3.6, 6.0, -90, .8), ("C", -2.1, -3.6, 6.0, 90, .8), ("D", 0, -8.3, 6.0, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=30)
RAD = (0, -6.3, 9.3)


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco2", borde="casco2")
    ys = [26.4, 24.2, 22, 19.6, 17.2, 14.6, 12, 9.2, 6.4, 3.6, .8, -2, -4.8, -7.6, -10.4, -13.2, -16, -18.6, -21, -22.5]
    blindaje(o, N, ys, 1.06, 1.93, e=.09, salto=(9, 13))
    blindaje(o, N, ys[3:-1], .5, .95, m="casco2", e=.06, salto=(5, 11))
    blindaje(o, N, [-23, -25.2, -27.5, -29.8], 1.08, 1.9, e=.08)
    franja(o, N, 21.0, 2.0, 1.0, us=(1.06, 1.35, 1.65, 1.93), g=.125); franja(o, N, 19.0, .5, 1.0, us=(1.06, 1.35, 1.65, 1.93), g=.125)
    # dos portas de lanchas robot en el lugar de las chapas que faltan
    for y in (2.2, -9.0):
        N.placa(o, y, 1.48, 2.5, .95, "negro", e=.02)
        for k in range(4):
            N.placa(o, y, 1.2 + .19 * k, 2.4, .12, "jade", e=.06)
    for y in np.linspace(18, -28, 14):
        N.placa(o, y, .34, .42, .14, "negro", e=.02)
    N.placa(o, 27.2, 1.4, .8, .7, "negro", e=.03)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (28.4, 26, 23, 20, 17, 14, 11)], m="acero", h=.24, paso=1.2, r=.014, dos=False)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-23.2, -26.5, -29.6)], m="acero", h=.2, paso=1.2, r=.014, dos=False)
    celdas(o, 3.25, 9.6, ZC, 3, 9, .34); celdas(o, 3.3, -10.6, ZC, 3, 9, .34)
    for y in (25.6, 22.6, -21.4):
        for d in (-.13, .13):
            o.cil((N.en(y)[3] - .5, y + d, N.cubierta(y) + .1), .06, .22, "grafito", "z", 7)
    o.cil((.8, 24.6, 3.5), .2, .3, "acero", "z", 10); o.tubo([(.8, 24.8, 3.44), (.7, 27.0, 3.58)], .045, "grafito", 4)


def puente(o):
    o.en("puente", "hull")
    for t in (1, -1):
        o.chapa([(0, 23.0, 3.2), (t * 2.4, 21.9, 3.15), (t * 2.4, 21.8, 3.6), (0, 22.9, 3.75)][::t], "casco2", e=.06, junta=0, ch=.02)
    Bloque(o, sim([(1.5, 15.6), (2.0, 14.4), (2.0, 11.0)]), ZC, 4.05, .1, "casco2", "cubierta")
    Bloque(o, sim([(2.0, -9.6), (2.0, -13.4), (1.4, -14.3)]), ZC, 3.95, .1, "casco2", "cubierta")
    # ciudadela: grafito con chapas hueso y bancos de aletas metidos entre ellas
    a = Bloque(o, sim([(1.8, 11.0), (3.2, 8.6), (4.05, 6.2), (4.05, -6.6), (3.0, -8.8), (1.8, -9.8)]), ZC, 4.45, .12, "casco2", "cubierta")
    for i in a.par(2):
        us = np.linspace(.01, .99, 9)
        panelear(a, i, us, (.03, .97), "casco", salto=(2, 3, 5))
        for k in (2, 3, 5):
            a.rejilla(i, (us[k] + us[k + 1]) / 2, .5, 1.25, 1.2, 8, "acero")
        for k in (1, 6):
            a.placa(i, (us[k] + us[k + 1]) / 2, .8, .7, .12, "luz", e=.075)
    for k in (0, 1, 3, 4):
        for i in a.par(k):
            panelear(a, i, (.02, .5, .98), (.03, .97), "casco")
    a.baranda([*a.par(1), *a.par(2), *a.par(3)])
    # segundo nivel
    b = Bloque(o, sim([(1.3, 9.4), (2.5, 7.2), (2.7, 4.0), (2.7, -4.6), (1.8, -9.0)]), 4.45, 6.0, .14, "casco2", "cubierta")
    for i in b.par(2):
        panelear(b, i, np.linspace(.01, .99, 7), (.03, .97), "casco", salto=(3,))
        b.rejilla(i, .583, .5, 1.1, 1.0, 7, "acero")
        p, ax, bx, nn = b.pared(i, .16, .52); emblema(o, p + nn * .06, ax, bx, .42)
    for k in (0, 1, 3):
        for i in b.par(k):
            panelear(b, i, (.02, .98), (.03, .6), "casco")
    panelear(b, b.n - 1, (.02, .98), (.03, .6), "casco")
    visor(b, [0, 1, b.n - 3, b.n - 2, b.n - 1], .78, .24, 1)
    b.baranda([0, 1, 2, 6, 7, 8])
    # la torre
    t = torre_ojo(o, (0, 4.4, 6.0), 1.75, 7.4)
    palo(o, t[0], t[1], t[2], 1.9, .05, ((.4, 1.2), (.65, .7)))
    for s in (1, -1):
        domo(o, s * 1.9, 1.7, 6.0, .32); antena(o, s * 2.0, 6.7, 6.0, 1.7, "acero", "acero")
    # cuatro chimeneas flacas entre la torre y el plato
    for x, y, h in ((.62, .6, 4.2), (-.62, .6, 4.2), (.62, -1.1, 3.6), (-.62, -1.1, 3.6)):
        chimenea(o, x, y, 6.0, h, .3)
    radiador(o, 1.75, -.4, 6.0, 1.0, 2.2, .5, 9); radiador(o, -1.75, -.4, 6.0, 1.0, 2.2, .5, 9)
    c = Bloque(o, sim([(.9, -5.0), (1.2, -5.4), (1.2, -7.0), (.9, -7.4)]), 6.0, 9.2, .12, "casco2", "grafito")
    for i in range(c.n):
        panelear(c, i, (.04, .96), (.02, .34, .66, .98), ("casco", "casco2", "casco"), e=.05)
    # popa: plataforma de alas y pórtico de recuperación
    o.caja((0, -22.84, 2.48), (5.0, .06, .62), "grafito")
    for k in range(7):
        o.caja((-2.1 + .7 * k, -22.88, 2.48), (.06, .04, .62), "acero")
    o.caja((0, -26.4, 2.11), (7.0, 6.4, .03), "vuelo")
    helipuerto(o, 0, -26.2, 2.13, 5.6, 5.2)
    for s in (1, -1):
        celosia(o, (s * 3.3, -29.3, 2.1), (s * 2.6, -29.7, 4.7), .3, n=4)
    celosia(o, (-2.75, -29.7, 4.7), (2.75, -29.7, 4.7), .3, n=7)
    o.caja((0, -29.7, 4.42), (.5, .4, .3), "grafito", b=.04); o.tubo([(0, -29.7, 4.3), (0, -29.7, 3.5)], .02, "negro", 4)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_cuna(o, n=2, L=5.4, r=.15, a=1.6)
    torre_cuna(o, "media", "media", "media_canon", n=1, L=2.5, r=.08, a=.72)
    ciws(o)
    plato(o, "radar", "radar", 1.35); o.copias["radar"] = [(mat(None, RAD), igual)]
    ala(o); poner_alas(o, [(1.5, -25.0, 200), (-1.5, -25.0, 160)], 1.0, 2.13)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -30.0, 5.6)), igual)]
    o.en("puente", "hull"); o.tubo([(0, -29.85, 4.8), (0, -30.0, 5.6)], .03, "acero", 5)
    matricula(o, N, 14.9, 1.3, "401", .92, m="marca", g=.14)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); MED.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 4), *MED.disparos(19, 2)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", RAD), "bandera": ("hull", (0, -30.0, 5.6))}
    GR.huesos(H); MED.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *MED.torres(), *BAT.torres()], [*GR.tiros(2, 4), *MED.tiros(19, 2)], ["radar"], ["bandera"], peso=.4)[0]
