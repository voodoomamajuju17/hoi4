"""Crucero pesado de la ASC, clase Decreto: toda la artillería a proa, un solo bloque a lo ancho del casco y la popa para las alas."""
from asc_estilo import *

N = Casco([(26, .05, .2, 1.4, .1, 3.5), (22, .95, 1.3, 1.4, .95, 3.35), (15, 2.4, 2.9, 1.35, 2.5, 3.0), (6, 3.35, 3.8, 1.3, 3.3, 2.8), (-6, 3.5, 3.95, 1.3, 3.4, 2.75),
           (-11.9, 3.4, 3.85, 1.3, 3.35, 2.75), (-12.1, 3.4, 3.85, 1.3, 3.5, 2.05), (-26, 2.8, 3.45, 1.2, 3.35, 2.05)], 1.9, 42, lanza=-1.4, tramo=7, bulbo=1.1)
ZC = 2.75
GR = Bateria("torre", "torre", "canon", [("A", 0, 16.0, 2.98, 0, 1.0), ("B", 0, 11.2, 3.85, 0, 1.0)], (0, 1.4, .6), (0, 6.4, .6), retro=.45, amp=11)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 7.4, 4.6, 0, .85), ("B", 2.3, -7.6, 5.05, -110, .85), ("C", -2.3, -7.6, 5.05, 110, .85)], (0, 0, .86), (0, 1.1, .86), amp=32)


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco2", borde="casco2")
    ys = [23.2, 21.2, 19, 16.6, 14.2, 11.8, 9.2, 6.6, 4.0, 1.4, -1.2, -3.8, -6.4, -9.0, -11.7]
    blindaje(o, N, ys, 1.06, 1.93, e=.08, salto=(8,))
    blindaje(o, N, [-12.3, -15, -17.8, -20.6, -23.2, -25.7], 1.08, 1.9, e=.07)
    franja(o, N, 17.9, 1.8, 1.0, us=(1.06, 1.35, 1.65, 1.93), g=.115); franja(o, N, 16.2, .45, 1.0, us=(1.06, 1.35, 1.65, 1.93), g=.115)
    N.placa(o, 2.7, 1.48, 2.3, .9, "negro", e=.02)
    for k in range(4):
        N.placa(o, 2.7, 1.2 + .19 * k, 2.2, .11, "jade", e=.06)
    for y in np.linspace(15, -24, 13):
        N.placa(o, y, .5, .4, .14, "negro", e=.02)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (24, 21, 18, 15, 12, 9)], m="acero", h=.24, paso=1.2, r=.014, dos=False)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-12.6, -17, -21, -25.6)], m="acero", h=.2, paso=1.2, r=.014, dos=False)
    for y in (22.4, 20.2):
        for d in (-.12, .12):
            o.cil((N.en(y)[3] - .4, y + d, N.cubierta(y) + .1), .055, .22, "grafito", "z", 7)


def puente(o):
    o.en("puente", "hull")
    Bloque(o, sim([(1.3, 13.0), (1.75, 12.0), (1.75, 9.0)]), ZC, 3.8, .1, "casco2", "cubierta")
    # bloque monolítico: sigue la pendiente del costado hasta arriba
    a = Bloque(o, sim([(1.6, 8.8), (2.9, 6.8), (3.3, 4.6), (3.3, -8.6), (2.7, -10.0)]), ZC, 5.0, .15, "casco2", "cubierta")
    for i in a.par(2):
        us = np.linspace(.01, .99, 9)
        panelear(a, i, us, (.03, .5, .97), "casco", salto=(4, 5, 12, 13))
        a.rejilla(i, (us[4] + us[6]) / 2, .5, 2.9, 1.7, 10, "acero")
        p, ax, bx, nn = a.pared(i, .2 if i == 2 else .8, .5); emblema(o, p + nn * .07, ax, bx, .62)
        for k in (2, 7):
            a.placa(i, us[k], .93, .9, .07, "luz", e=.075)
    for k in (0, 1):
        for i in a.par(k):
            panelear(a, i, (.02, .5, .98), (.03, .62), "casco")
    panelear(a, a.n - 1, (.02, .98), (.03, .62), "casco")
    visor(a, [0, 1, a.n - 3, a.n - 2, a.n - 1], .8, .3, 1)
    for i in a.par(3):
        panelear(a, i, (.02, .98), (.03, .97), "casco")
    a.baranda([1, 2, 3, 5, 6, 7])
    b = Bloque(o, sim([(1.1, 6.0), (2.0, 4.4), (2.0, -.6), (1.5, -1.6)]), 5.0, 6.3, .16, "casco2", "cubierta")
    for i in range(b.n):
        panelear(b, i, np.linspace(.02, .98, max(2, int(round(b.ancho(i) / 1.3)) + 1)), (.04, .96), "casco", e=.05)
    t = torre_ojo(o, (0, 2.2, 6.3), 1.75, 3.6, largo=1.75, remate=0)
    palo(o, t[0], t[1], t[2], 1.7, .045, ((.42, 1.1), (.66, .7)))
    for s in (1, -1):
        domo(o, s * 1.45, -.4, 6.3, .26); antena(o, s * 2.3, 4.6, 5.0, 1.8, "acero", "acero")
        chimenea(o, s * .62, -3.0, 5.0, 3.6, .3)
        radiador(o, s * 1.95, -2.9, 5.0, .9, 2.4, .55, 10)
        tubos(o, s * 2.3, -10.9, ZC, s * -90)
    celdas(o, 0, -6.0, 5.0, 8, 8, .36)
    # hangar abierto a la cubierta de vuelo
    o.caja((0, -12.1, 2.42), (5.6, .06, .62), "grafito")
    c = Bloque(o, sim([(2.0, -10.0), (2.0, -11.6), (1.7, -12.0)]), ZC, 4.3, .06, "casco2", "cubierta")
    o.caja((0, -12.0, 3.4), (3.1, .14, 1.1), "negro"); o.caja((0, -12.03, 4.05), (3.3, .14, .12), "jade"); o.caja((0, -12.08, 3.9), (2.6, .04, .06), "luz")
    for i in c.par(1):
        panelear(c, i, (.04, .96), (.03, .97), "casco")
    o.caja((0, -19.2, 2.06), (6.1, 13.2, .03), "vuelo")
    z = 2.085
    for x in (-2.8, 2.8):
        raya(o, x, -19.2, z, .1, 12.8)
    for k in range(6):
        raya(o, 0, -13.8 - 2.1 * k, z, .12, 1.1, "ambar")
    raya(o, 0, -25.5, z, 5.6, .1); numero(o, (-.72, -25.1, 2.07), X, Y, "412", .6, g=.014)
    for s in (1, -1):
        celosia(o, (s * 3.0, -25.4, 2.05), (s * 2.4, -25.8, 4.4), .26, n=4)
    celosia(o, (-2.5, -25.8, 4.4), (2.5, -25.8, 4.4), .26, n=7)
    o.tubo([(0, -25.9, 4.5), (0, -26.0, 5.3)], .03, "acero", 5)
    matricula(o, N, 12.1, 1.3, "412", .85, m="marca", g=.13)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_cuna(o, n=3, L=4.7, r=.105, a=1.4)
    ciws(o)
    ala(o); poner_alas(o, [(1.55, -15.2, 180), (-1.55, -15.2, 180), (1.55, -17.9, 180), (-1.55, -17.9, 180), (1.55, -20.6, 180), (-1.55, -20.6, 180)], 1.02, 2.09)
    plato(o, "radar", "radar", 1.0); o.copias["radar"] = [(mat(None, (0, -8.8, 5.0)), igual)]
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -26.0, 5.3)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(2, 10))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -8.8, 5.0)), "bandera": ("hull", (0, -26.0, 5.3))}
    GR.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(2, 10), ["radar"], ["bandera"], peso=.5)[0]
