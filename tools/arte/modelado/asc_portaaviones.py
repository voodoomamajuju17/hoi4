"""Portaaviones de la ASC, clase Cuarenta y Uno: cubierta corrida para alas no tripuladas, dos islas chicas y nadie a bordo."""
from asc_estilo import *

N = Casco([(29.5, .05, .5, 2.0, 1.5, 4.3), (25, 1.5, 2.5, 2.0, 3.6, 4.2), (17, 3.8, 4.7, 1.9, 5.3, 4.1), (5, 5.2, 5.8, 1.8, 6.0, 4.1), (-14, 5.2, 5.8, 1.8, 6.0, 4.1), (-29, 4.4, 5.2, 1.8, 5.6, 4.1)], 2.5, 40, lanza=1.4, tramo=8, bulbo=1.5)
ZD = 5.0
CUB = [(6.4, -31), (8.4, -26.5), (8.4, 11), (6.4, 22), (3.9, 31), (-3.9, 31), (-6.4, 23), (-8.4, 13), (-8.4, -26.5), (-6.4, -31)]
BAT = Bateria("chica", "chica", "chica_canon", [("A", 7.0, 19.5, 4.1, -50, .95), ("B", -7.2, 19.5, 4.1, 50, .95), ("C", 7.6, -28.6, 4.1, -130, .95), ("D", -7.6, -28.6, 4.1, 130, .95)], (0, 0, .86), (0, 1.1, .86), amp=34)
ELEV = (-9.85, -4.0)
RAD = (6.6, -9.6, 9.4)


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco", borde="casco2")
    franja(o, N, 21.5, 2.2, 1.2, us=(.17, .6, .97, 1.03, 1.35, 1.7, 2.)); franja(o, N, 19.4, .5, 1.2)
    for y in np.linspace(15, -27, 13):
        N.placa(o, y, .5, .5, .16, "negro", e=.02)
    for y in (12.2, 9.6, -21.5, -24.1):
        N.placa(o, y, 1.4, 2.2, 1.1, "casco2", e=.05)
        for k in range(4):
            N.placa(o, y, 1.22 + .13 * k, 1.9, .1, "grafito", e=.08)
    N.placa(o, 26.2, 1.4, .8, .7, "negro", e=.03)
    N.filete(o, 1, .04, "casco2")


def boca(o, s, y, w):
    """Boca de hangar iluminada en la banda s, debajo de un ascensor."""
    x0 = 6.05
    o.caja((s * (x0 + .42), y, 3.35), (1.5, w, 1.5), "negro")
    for d in (-1, 1):
        o.caja((s * (x0 + .72), y + d * w / 2, 3.35), (1.0, .16, 1.6), "jade")
    o.caja((s * (x0 + .72), y, 4.2), (1.0, w + .16, .14), "jade")
    o.caja((s * (x0 + 1.18), y, 4.0), (.03, w * .9, .07), "luz")


def cubierta(o):
    o.en("puente", "hull")
    matricula(o, N, 12.9 + 2.2, 1.5, "41", 1.3, m="marca")
    # galería: el vuelo de la cubierta sobre el casco
    G = [(5.0, -30), (6.2, -26), (6.2, 10.5), (5.0, 19.5), (3.0, 28.4), (-3.0, 28.4), (-5.0, 20.5), (-6.2, 12.5), (-6.2, -26), (-5.0, -30)]
    k = (ZD - .55) - 3.6
    b = Bloque(o, G, 3.6, ZD - .55, -1.65 / k, "casco2")
    for i, n in ((1, 12), (7, 12), (2, 4), (6, 4), (3, 3), (5, 3)):
        us = np.linspace(.01, .99, n + 1)
        panelear(b, i, us, (.05, .95), ("casco", "casco2"), e=.05)
    # bandeja de cubierta con canto claro
    d = Bloque(o, CUB, ZD - .55, ZD, 0., "casco2", "vuelo")
    o.malla([(x, y, ZD - .55) for x, y in CUB], [tuple(range(len(CUB) - 1, -1, -1))], "grafito")
    for i in range(d.n):
        d.placa(i, .5, .5, d.ancho(i) * .985, .2, "casco", e=.04)
    # pasarelas y redes
    for s in (1, -1):
        for y0, y1 in ((8.5, 2.2), (-8.4, -13.0), (-19.5, -25.5)):
            o.caja((s * 8.62, (y0 + y1) / 2, ZD - .28), (.42, y0 - y1, .05), "acero")
            baranda(o, [(s * 8.8, y0, ZD - .26), (s * 8.8, y1, ZD - .26)], m="acero", h=.24, paso=1.2, r=.014, dos=False)
    # marcas: dos catapultas a proa, pista de recuperación a babor, número
    z = ZD + .012
    for x in (-2.0, 2.0):
        o.caja((x, 20.6, ZD + .01), (.34, 18.4, .02), "acero"); raya(o, x, 20.6, ZD + .024, .12, 18.2, "marca")
        for d_ in (-.42, .42):
            raya(o, x + d_, 20.6, z, .1, 18.4, "ambar")
        for k in range(9):
            raya(o, x - .9 if x < 0 else x + .9, 12.4 + 2.0 * k, z, .5, .1)
        o.chapa([(x - 1.1, 10.3, ZD + .02), (x + 1.1, 10.3, ZD + .02), (x + 1.1, 9.75, ZD + .8), (x - 1.1, 9.75, ZD + .8)], "casco2", e=.05, junta=0, ch=.02)
        for d_ in (-.7, 0, .7):
            o.tubo([(x + d_, 9.0, ZD), (x + d_, 9.7, ZD + .6)], .04, "acero", 4)
    for x in (-5.0, 1.2):
        raya(o, x, -10.8, z, .14, 38.0)
    for k in range(13):
        raya(o, -1.9, -28.6 + 3.0 * k, z, .16, 1.5, "ambar")
    for k in range(4):
        o.tubo([(-5.2, -21.0 + 2.2 * k, ZD + .05), (1.4, -21.0 + 2.2 * k, ZD + .05)], .025, "acero", 4)
        for x in (-5.4, 1.6):
            o.caja((x, -21.0 + 2.2 * k, ZD + .06), (.3, .4, .12), "grafito")
    for k in range(5):
        raya(o, -4.3 + 1.2 * k, -29.8, z, .5, 1.2)
    raya(o, 2.6, -29.8, z, .1, 1.2, "ambar")
    numero(o, (.62 - 1.3, 27.8, ZD), X, Y, "41", 1.7, g=.014)
    for q, a in ((CUB[3], CUB[4]), (CUB[4], CUB[5]), (CUB[5], CUB[6]), (CUB[2], CUB[3]), (CUB[6], CUB[7])):
        q, a = V([*q, z]), V([*a, z])
        t = unir(a - q); w = np.cross(Z, t)
        o.malla([q + w * .25 + t * .1, a + w * .25 - t * .1, a + w * .4 - t * .15, q + w * .4 + t * .15], [(0, 1, 2, 3)], "linea")
    for x, y in ((8.2, -24), (8.2, -14), (8.2, 6), (-8.2, -24), (-8.2, -12), (-8.2, 6), (3.6, 30.7), (-3.6, 30.7), (6.1, -30.7), (-6.1, -30.7)):
        o.caja((x, y, ZD + .05), (.16, .16, .1), "luz")
    # ascensores: dos fijos a ras y uno que trabaja (hueso propio)
    for x, y in ((9.85, 4.6), (9.85, -16.0)):
        plataforma(o, x, y, ZD)
        boca(o, 1, y, 3.4)
    boca(o, -1, ELEV[1], 3.4); boca(o, -1, -17.0, 3.4); plataforma(o, -9.85, -17.0, ZD)
    for s, y in ((1, 4.6), (1, -16.0), (-1, ELEV[1]), (-1, -17.0)):
        for d_ in (-1.75, 1.75):
            o.caja((s * 8.35, y + d_, 3.9), (.2, .14, 2.0), "grafito")
    # balcones de defensa
    for n_, x, y, z_, g, e in BAT.lista:
        s = 1 if x > 0 else -1
        Bloque(o, [(x + q * .85, y + r * 1.0) for q, r in ((-1.6 if s > 0 else -1, -1), (1 if s > 0 else 1.6, -1), (1 if s > 0 else 1.6, 1), (-1.6 if s > 0 else -1, 1))], 3.3, 4.1, -.25, "casco2", "cubierta")
    celdas(o, 7.5, -21.2, ZD, 4, 10, .34); celdas(o, -7.4, 9.4, ZD, 4, 8, .34)


def plataforma(o, x, y, z, m="vuelo"):
    o.caja((x, y, z - .14), (2.6, 3.3, .24), "casco2")
    o.caja((x, y, z - .012), (2.5, 3.2, .03), m)
    s = 1 if x > 0 else -1
    raya(o, x + s * 1.1, y, z + .012, .12, 3.0, "ambar")
    for d in (-1.5, 1.5):
        raya(o, x, y + d, z + .012, 2.1, .1, "ambar")


def isla(o):
    o.en("puente", "hull")
    # isla de proa: torre de sensores
    a = Bloque(o, [(5.6, -.4), (7.6, -.4), (8.2, .4), (8.2, 6.2), (7.4, 8.0), (5.8, 8.0), (5.0, 6.2), (5.0, .4)], ZD, 7.3, .08, "casco2", "cubierta")
    for i in range(a.n):
        k = max(1, int(round(a.ancho(i) / 1.5)))
        panelear(a, i, np.linspace(.02, .98, k + 1), (.03, .7), "casco", e=.05)
    visor(a, range(a.n), .85, .26, 1)
    for i in (2, 6):
        p, ax, bx, nn = a.pared(i, .5, .36); emblema(o, p + nn * .055, ax, bx, .56)
    a.baranda([0, 1, 2, 6, 7])
    t = torre_ojo(o, (6.6, 4.2, 7.3), 1.2, 5.4, largo=1.7)
    palo(o, t[0], t[1], t[2], 1.6, .045, ((.45, 1.0), (.7, .6)))
    for x, y, r in ((5.6, 1.0, .3), (7.6, 1.0, .3), (5.5, 7.0, .2)):
        domo(o, x, y, 7.3, r)
    antena(o, 7.7, 6.9, 7.3, 1.8, "acero", "acero")
    # isla de popa: energía, plato y grúa
    b = Bloque(o, [(5.7, -11.6), (7.5, -11.6), (8.1, -10.8), (8.1, -6.6), (7.5, -5.8), (5.7, -5.8), (5.1, -6.6), (5.1, -10.8)], ZD, 7.0, .08, "casco2", "cubierta")
    for i in range(b.n):
        k = max(1, int(round(b.ancho(i) / 1.4)))
        panelear(b, i, np.linspace(.02, .98, k + 1), (.03, .97), "casco", e=.05, salto=(1,) if i in (2, 6) else ())
    for i in (2, 6):
        b.rejilla(i, .5, .5, 1.2, 1.5, 9, "acero")
    b.baranda(range(b.n))
    c = Bloque(o, [(6.0, -10.2), (7.2, -10.2), (7.2, -9.0), (6.0, -9.0)], 7.0, 9.3, .1, "casco2", "grafito")
    for i in range(4):
        panelear(c, i, (.04, .96), (.02, .5, .98), "casco", e=.05)
    for y, h in ((-7.9, 3.6), (-7.0, 3.2)):
        chimenea(o, 6.6, y, 7.0, h, .3)
    # grúa de cubierta en celosía
    o.cil((6.9, -13.6, ZD + .5), .42, 1.0, "casco", "z", 12, b=.05); o.caja((6.9, -13.6, ZD + 1.35), (.8, .9, .7), "jade", b=.06)
    celosia(o, (6.9, -14.0, ZD + 1.6), (6.4, -19.6, ZD + 3.4), .42, n=9, w2=.2)
    o.tubo([(6.4, -19.6, ZD + 3.3), (6.4, -19.6, ZD + 1.9)], .02, "negro", 4); o.caja((6.4, -19.6, ZD + 1.8), (.16, .16, .24), "grafito")
    o.tubo([(0, -30.7, ZD), (0, -31.0, ZD + 1.1)], .03, "acero", 5)


def construir():
    o = Obra()
    casco(o); cubierta(o); isla(o); ciws(o)
    o.en("elevador", "elevador"); plataforma(o, *ELEV, ZD)
    plato(o, "radar", "radar", 1.25); o.copias["radar"] = [(mat(None, RAD), igual)]
    ala(o)
    L = [(-7.0, -24.6 + 2.35 * k, -62) for k in range(4)] + [(-7.0, -13.2 + 2.35 * k, -62) for k in range(3)] + [(-7.0, 1.4 + 2.35 * k, -62) for k in range(3)] + \
        [(-6.9, 13.4 + 2.3 * k, -40) for k in range(2)] + [(3.4, 1.0 + 2.3 * k, 40) for k in range(4)] + [(3.4, -8.4 + 2.3 * k, 40) for k in range(3)] + \
        [(4.2, -24.6 + 2.35 * k, 55) for k in range(4)] + [(-2.0, 12.6, 0), (2.0, 13.4, 0), (9.8, 4.6, 90)]
    poner_alas(o, L, 1.12, ZD + .02)
    o.copias["ala"].append((mat(rot("z", 90) * 1.12, (*ELEV, ZD + .02)), lambda h: "elevador"))
    ronda(o, 3, 11.5, 15.0, 1.12)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.0, ZD + 1.1)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(BAT.disparos(3, 6))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", RAD), "bandera": ("hull", (0, -31.0, ZD + 1.1)), "elevador": ("hull", (*ELEV, ZD)), "ronda": (None, (0, 0, 0))}
    BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.3)
    p["ronda"] = (rot("z", 360 * t), (0, 0, .5 * math.sin(w)))
    # el ascensor baja al hangar y vuelve, con pausa arriba y abajo
    u = .5 - .5 * math.cos(w)
    p["elevador"] = (I3, (0, 0, -1.75 * u * u * (3 - 2 * u)))
    return p
