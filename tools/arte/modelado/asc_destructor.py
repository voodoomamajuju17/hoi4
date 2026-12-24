"""Destructor de la ASC, clase Umbral: casco angosto con los costados metidos hacia adentro, todo en un solo bloque bajo."""
from asc_estilo import *

N = Casco([(21, .05, .18, .55, .05, 2.5), (17, .8, .95, .55, .3, 2.5), (10, 1.7, 1.85, .55, .95, 2.45), (2, 2.15, 2.3, .55, 1.45, 2.4), (-10, 2.25, 2.4, .55, 1.6, 2.35), (-13.4, 2.2, 2.35, .55, 1.6, 2.35), (-13.6, 2.2, 2.35, .55, 1.85, 1.5), (-20.5, 1.9, 2.15, .55, 1.75, 1.5)], 1.6, 38, lanza=-3.4, tramo=8, bulbo=.0)
GR = Bateria("torre", "torre", "canon", [("A", 0, 10.4, 2.52, 0, 1.0)], (0, 1.0, .5), (0, 5.0, .5), retro=.4, amp=20)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, -9.6, 3.7, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=40)


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco", borde="casco2")
    ys = [15.8, 13.6, 11.2, 8.6, 6.0, 3.4, .8, -1.8, -4.4, -7.0, -9.6, -13.3]
    blindaje(o, N, ys, 1.05, 1.95, e=.06, junta=.03, salto=(5, 9))
    franja(o, N, 11.4, 1.5, 1.4, us=(1.05, 1.35, 1.65, 1.95), g=.085); franja(o, N, 9.9, .4, 1.4, us=(1.05, 1.35, 1.65, 1.95), g=.085)
    for y, w in ((2.1, 2.3), (-8.3, 2.3)):
        N.placa(o, y, 1.5, w, 1.3, "negro", e=.02)
        for k in range(5):
            N.placa(o, y, 1.16 + .17 * k, w, .13, "casco2", e=.06)
    for y in np.linspace(12, -18, 10):
        N.placa(o, y, .4, .32, .1, "negro", e=.02)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 3.92, 1.36, "434", .75, m="marca", g=.11)
    celdas(o, 0, 7.2, 2.42, 4, 5, .33)
    # bloque único: arranca casi del borde y sigue la inclinación del casco
    a = Bloque(o, sim([(.6, 6.0), (1.35, 3.0), (1.55, .4), (1.55, -8.8), (1.2, -10.8)]), 2.35, 3.7, [.3, .16, .14, .14, .3, .14, .14, .16, .3, .55], "casco2", "cubierta")
    for i in a.par(2):
        panelear(a, i, np.linspace(.01, .99, 7), (.03, .97), "casco", salto=(3,)); a.rejilla(i, .583, .5, 1.2, .95, 7, "acero")
        p, ax, bx, nn = a.pared(i, .25 if i == 2 else .75, .5); emblema(o, p + nn * .07, ax, bx, .4)
    for i in (*a.par(0), *a.par(1)):
        panelear(a, i, (.02, .98), (.03, .58), "casco")
    for i in a.par(3):
        panelear(a, i, (.03, .97), (.03, .97), "casco")
    visor(a, [0, 1, a.n - 3, a.n - 2, a.n - 1], .77, .24, 1)
    t = torre_ojo(o, (0, .9, 3.7), 1.0, 3.9, largo=1.8, remate=.24)
    palo(o, t[0], t[1], t[2], 1.4, .04, ((.45, .9), (.7, .55)))
    for s in (1, -1):
        domo(o, s * .8, -2.2, 3.7, .2); antena(o, s * 1.05, 3.4, 3.7, 1.3, "acero", "acero")
        chimenea(o, s * .42, -3.4, 3.7, 1.9, .24)
    # cajones de misiles cruzados
    for y, s in ((-5.4, 1), (-7.0, -1)):
        o.mover(mat(rot("z", 90 * s) @ rot("x", 18), (0, y, 4.0)))
        for i in (-1, 0, 1):
            o.caja((i * .42, 0, .1), (.38, 1.9, .38), "casco", b=.03); o.caja((i * .42, .96, .1), (.3, .03, .3), "jade")
        o.volver()
        o.caja((0, y, 3.82), (1.5, 1.0, .22), "grafito")
    # popa: rampa para lanchas robot, plataforma y pórtico
    o.caja((0, -13.62, 1.95), (2.6, .06, .66), "negro"); o.caja((0, -13.66, 2.3), (2.8, .08, .1), "jade")
    o.caja((0, -17.0, 1.51), (3.3, 6.4, .03), "vuelo")
    z = 1.535
    for x in (-1.5, 1.5):
        raya(o, x, -17.0, z, .08, 6.2)
    raya(o, 0, -14.4, z, 3.0, .08); raya(o, 0, -19.9, z, 3.0, .08)
    lancha(o, 0, -17.4, 1.72)
    for s in (1, -1):
        celosia(o, (s * 1.65, -19.9, 1.5), (s * 1.3, -20.3, 3.5), .2, n=4)
    celosia(o, (-1.4, -20.3, 3.5), (1.4, -20.3, 3.5), .2, n=5)
    o.tubo([(0, -20.3, 3.4), (0, -19.0, 2.4)], .02, "negro", 4); o.tubo([(0, -20.35, 3.6), (0, -20.45, 4.3)], .028, "acero", 5)


def lancha(o, x, y, z):
    """Lancha robot de superficie en su cuna."""
    o.mover(mat(None, (x, y, z)))
    S = [(1.9, .02, .28), (1.2, .4, .22), (0, .55, .18), (-1.6, .5, .18)]
    k = len(o.partes)
    o.loft([[V([0, yy, .0 if yy < 1.8 else .22]), V([w * .8, yy, b]), V([w, yy, .42]), V([w * .7, yy, .5]), V([0, yy, .52])] for yy, w, b in S], "casco")
    espejar(o, k)
    o.caja((0, -.3, .68), (.5, 1.3, .34), "casco2", b=.05, afina=(.75, .8)); o.caja((0, .32, .72), (.4, .05, .12), "ojo"); o.caja((0, -.9, 1.0), (.05, .05, .5), "acero")
    o.caja((0, 0, -.06), (.9, 2.4, .1), "grafito")
    o.volver()


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_cuna(o, n=1, L=3.7, r=.13, a=.92)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .7, .4, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -20.45, 4.3)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 1))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -20.45, 4.3))}
    GR.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), (), ["bandera"], peso=.9)[0]
