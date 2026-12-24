"""Portaaviones de la HSN, clase Monzón: un megacarguero con cubierta de vuelo encima. Los costados siguen abiertos y llenos de contenedores, la proa termina
en rampa y los cazas despegan por ahí en la animación de ataque."""
from hsn_estilo import *

N = Casco([(30, .05, .9, 2.4, 1.8, 4.7), (25, 2.0, 3.1, 2.3, 3.9, 4.4), (17, 4.1, 4.9, 2.1, 5.3, 4.2), (5, 5.3, 5.9, 2.0, 6.3, 4.1), (-16, 5.3, 5.9, 2.0, 6.3, 4.1), (-30.5, 4.6, 5.5, 2.1, 6.0, 4.1)], 2.7, 40, lanza=1.8, tramo=8, bulbo=1.8)
ZH, ZD = 4.12, 7.0                                              # cubierta de carga y cubierta de vuelo
YR, YP, HR = 21.0, 32.0, 1.75                                   # rampa: arranque, punta y alto
CUB = [(6.2, -31.5), (7.5, -28.5), (7.5, 9.0), (6.3, 15.5), (5.9, YR), (-5.9, YR), (-6.8, 14.0), (-9.6, 7.0), (-9.6, -14.5), (-7.5, -24.0), (-6.2, -31.5)]
BAT = Bateria("chica", "chica", "chica_canon", [("A", 7.9, 14.4, 5.3, -60, 1.1), ("B", -7.9, 16.6, 5.3, 60, 1.1), ("C", 8.3, -29.4, 5.3, -130, 1.1), ("D", -8.3, -28.2, 5.3, 130, 1.1)], (0, 0, .86), (0, 1.1, .86), amp=34)
ELEV = (8.75, -6.6)
AY, AX, GI = -30.4, 1.4, 9.5                                    # pista oblicua
SALEN = {"P": (-1.55, 10.4, 8), "Q": (2.35, 7.2, 60)}           # caza: x, y de arranque, cuadro
EC = 1.08
IX = 5.75


def zr(y):
    return ZD + (HR * ((y - YR) / (YP - YR)) ** 2 if y > YR else 0.)


def ancho_r(y):
    return float(np.interp(y, [YR, 26, YP], [5.9, 5.5, 4.4]))


def casco(o):
    modelar(o, N)
    ys = [16.5, 13, 9.5, 6, 2.5, -1, -4.5, -8, -11.5, -15, -18.5, -22, -25.5, -29]
    blindaje(o, N, ys, 1.08, 1.86, m=("casco", "jade_o", "casco"), e=.09, junta=.035)
    flejes(o, N, [22.4, 16.8, 9.5, 2.5, -4.5, -11.5, -18.5, -25.5], w=.26, e=.1)
    emblema_banda(o, N, 25.4, 1.34, .95)
    defensas(o, N, [7.4, -2.8, -13.2, -23.4], r=.22)
    ancla(o, N, 23.6, 1.4)


def bahia(o, s, y, k):
    """Un tramo abierto del costado: piso, fondo oscuro, columnas y contenedores."""
    o.caja((s * 6.35, y - 1.45, ZH + 1.24), (.34, .22, 2.4), "ocre"); o.caja((s * 5.5, y, ZH + .05), (1.6, 2.7, .1), "acero")
    o.caja((s * 6.3, y, ZH + 2.32), (.2, 2.9, .12), "casco2")


def cubierta(o):
    o.en("puente", "hull")
    matricula(o, N, 19.4, 1.26, "08", 1.35, m="marca")
    # alma oscura de la cubierta de carga
    o.caja((0, -6.6, ZH + 1.2), (9.6, 41.4, 2.4), "negro")
    # bloque de proa y de popa, cerrados
    p = Prisma(o, sim([(3.6, 26.6), (4.7, 21.6), (5.3, 14.3)]), sim([(4.9, 27.4), (5.7, 21.6), (6.1, 14.3)]), ZH - .1, ZD - .4, "casco2")
    for i in range(6):
        panelear(p, i, np.linspace(.01, .99, 5), (.04, .96), ("casco", "casco", "jade_o"), e=.06)
    q = Prisma(o, sim([(5.9, -26.9), (5.7, -30.4)]), sim([(6.9, -26.9), (6.0, -31.2)]), ZH - .1, ZD - .4, "casco2")
    for i in range(4):
        panelear(q, i, np.linspace(.01, .99, 5), (.04, .96), ("casco", "jade_o"), e=.06)
    o.caja((0, -31.0, ZH + 1.1), (7.0, .3, 1.7), "negro")
    for x in (-2.4, 0, 2.4):
        o.caja((x, -31.1, ZH + 1.1), (.2, .3, 1.8), "ocre")
    for k in range(14):
        y = 12.75 - 2.95 * k
        for s in (1, -1):
            bahia(o, s, y, k)
    # cubierta de vuelo
    d = Bloque(o, CUB, ZD - .55, ZD, 0., "casco2", "vuelo")
    o.malla([(x, y, ZD - .55) for x, y in CUB], [tuple(range(len(CUB) - 1, -1, -1))], "grafito")
    for i in range(d.n):
        if i != 4:
            d.placa(i, .5, .5, d.ancho(i) * .985, .22, "crema", e=.04)
    # rampa
    Y_ = np.linspace(YR, YP, 7)
    for a, b in zip(Y_, Y_[1:]):
        wa, wb, za, zb = ancho_r(a), ancho_r(b), zr(a), zr(b)
        o.malla([(-wa, a, za), (wa, a, za), (wb, b, zb), (-wb, b, zb)], [(0, 1, 2, 3)], "vuelo")
        o.malla([(-wa, a, za - .55), (wa, a, za - .55), (wb, b, zb - .55), (-wb, b, zb - .55)], [(3, 2, 1, 0)], "grafito")
        for s in (1, -1):
            o.malla([(s * wa, a, za - .55), (s * wb, b, zb - .55), (s * wb, b, zb), (s * wa, a, za)], [(0, 1, 2, 3)[::s]], "crema")
            o.malla([(s * (wa - .36), a, za + .012), (s * (wa - .22), a, za + .012), (s * (wb - .22), b, zb + .012), (s * (wb - .36), b, zb + .012)], [(0, 1, 2, 3)[::s]], "linea")
        for x in (SALEN["P"][0], SALEN["Q"][0]):
            for q_ in (-.62, .62, 0):
                h = .05 if q_ else .035
                o.malla([(x + q_ - h, a, za + .012), (x + q_ + h, a, za + .012), (x + q_ + h, b, zb + .012), (x + q_ - h, b, zb + .012)], [(0, 1, 2, 3)], "ambar" if q_ else "linea")
    wb, zb = ancho_r(YP), zr(YP)
    o.malla([(-wb, YP, zb - .55), (wb, YP, zb - .55), (wb, YP, zb), (-wb, YP, zb)], [(3, 2, 1, 0)], "oro")
    # puntales de la rampa
    for s in (1, -1):
        for y, w in ((24.6, 3.6), (28.6, 2.3)):
            o.tubo([(s * w, y - .8, ZH + .4), (s * (w + .5), y + .9, zr(y + .9) - .55)], .13, "casco2", 6)
    z = ZD + .012
    for x, y0, _ in SALEN.values():
        L = YR - y0 + 1.6
        for q_ in (-.62, .62, 0):
            raya(o, x + q_, (YR + y0 - 1.6) / 2, z, .1 if q_ else .07, L, "ambar" if q_ else "linea")
        o.chapa([(x - 1.1, y0 - 1.9, ZD + .02), (x + 1.1, y0 - 1.9, ZD + .02), (x + 1.1, y0 - 2.45, ZD + .8), (x - 1.1, y0 - 2.45, ZD + .8)], "casco2", e=.05, junta=0, ch=.02)
        for q_ in (-.7, .7):
            o.tubo([(x + q_, y0 - 3.1, ZD), (x + q_, y0 - 2.5, ZD + .6)], .04, "acero", 4)
    o.mover(mat(rot("z", GI), (AX, AY, 0)))
    for x in (-2.0, 2.0):
        raya(o, x, 19.2, z, .15, 36.0)
    for k in range(12):
        raya(o, 0, 2.6 + 3.0 * k, z, .17, 1.6, "ambar")
    for k in range(4):
        y = 7.5 + 2.1 * k
        o.tubo([(-2.2, y, ZD + .05), (2.2, y, ZD + .05)], .025, "acero", 4)
        for x in (-2.35, 2.35):
            o.caja((x, y, ZD + .06), (.3, .4, .12), "grafito")
    for k in range(5):
        raya(o, -1.5 + .75 * k, 1.9, z, .32, 1.0)
    o.volver()
    numero(o, (-5.2, 17.0, ZD), X, Y, "08", 1.7, g=.014)
    for i in (1, 2, 6, 7, 8, 9):
        a, b = V([*CUB[i], z]), V([*CUB[(i + 1) % len(CUB)], z])
        t = unir(b - a); w = np.cross(Z, t)
        o.malla([a + w * .25 + t * .1, b + w * .25 - t * .1, b + w * .4 - t * .15, a + w * .4 + t * .15], [(0, 1, 2, 3)], "linea")
    for x, y in ((7.3, -28.4), (7.3, -14), (7.3, 8.8), (-9.4, -14.4), (-9.4, 6.8), (6.0, -31.2), (-6.0, -31.2)):
        o.caja((x, y, ZD + .05), (.16, .16, .1), "luz")
    # ascensores y balcones de la defensa
    ascensor(o, 8.75, -19.0, ZD); ascensor(o, *ELEV, ZD, hueco=True)
    for n_, x, y, z_, g, e in BAT.lista:
        s = 1 if x > 0 else -1
        Bloque(o, [(x + a * .95, y + b * 1.1) for a, b in ((-2.6 if s > 0 else -1, -1), (1 if s > 0 else 2.6, -1), (1 if s > 0 else 2.6, 1), (-2.6 if s > 0 else -1, 1))], 4.5, 5.3, -.25, "casco2", "cubierta")
    o.tubo([(0, -31.2, ZD), (0, -31.6, ZD + 1.3)], .035, "oro", 5)


def ascensor(o, x, y, z, hueco=False):
    """Plataforma lateral; la que se mueve va en su propio hueso y acá queda solo el marco."""
    for q in (-1, 1):
        o.caja((7.75, y + q * 1.95, 5.6), (.3, .16, 2.9), "ocre")
    if not hueco:
        plataforma(o, x, y, z)


def plataforma(o, x, y, z):
    o.caja((x, y, z - .15), (2.4, 3.7, .26), "casco2"); o.caja((x, y, z - .012), (2.3, 3.6, .03), "vuelo")
    raya(o, x + 1.02, y, z + .012, .12, 3.4, "ambar")
    for d in (-1.7, 1.7):
        raya(o, x, y + d, z + .012, 2.0, .1, "ambar")


def islas(o):
    o.en("puente", "hull")
    o.mover(mat(None, (IX, 0, 0)))
    # isla de proa: navegación
    a = torreon(o, 1.35, 7.4, .6, ZD, 2.2, .04, cols=3, r=1.1, vs=(.03, .5, .97))
    c = puente_mando(o, 1.45, 7.3, 2.4, ZD + 2.2, .95, r=1.1)
    b = torreon(o, 1.15, 6.4, 1.2, ZD + 3.15, 1.0, .06, "crema", cols=2, r=.8, fleje=False)
    for i in (2, 4):
        cara(b, i, .5, .5, 1.6, .66)
    tridente(o, 2.5, ZD + 4.15, 1.2, 4.0, alto=1.45, r=.15, plumas=False)
    # isla de popa: vuelo y máquinas
    d = torreon(o, 1.3, -11.0, -16.6, ZD, 2.0, .04, cols=3, r=.9)
    for i in (2, 4):
        d.rejilla(i, .5, .55, 1.5, 1.0, 6)
    e = Bloque(o, sim([(1.0, -11.2), (1.35, -11.7), (1.35, -13.0), (1.0, -13.4)]), ZD + 2.0, ZD + 3.0, -.1, "crema", "casco2")
    e.ventanas(range(8), .55, .42, .3); cornisa(e, .025)
    for y in (-14.4, -15.9):
        chimenea(o, 0, y, ZD + 2.0, .55, .62, 2.0)
    antena(o, .7, -11.8, ZD + 3.0, 1.9, "acero", "oro"); domo(o, -.4, -12.2, ZD + 3.0, .3, "crema")
    for i in (2, 4):
        p, ax, up, n = a.pared(i, .5, .76)
        numero(o, p + n * .06 - ax * .5 - up * .3, ax, up, "08", .7, "marca", g=.02)
    o.volver()
    grua(o, 6.5, -21.6, ZD, 1.9, 5.2, giro=176, inc=12., r=.3)
    for x, y, g in ((3.6, -3.4, 20), (3.4, -18.6, 70), (4.2, 8.4, 0)):
        o.mover(mat(rot("z", g), (x, y, ZD))); o.caja((0, 0, .16), (.42, .72, .24), "ocre", b=.04); o.caja((0, -.12, .34), (.36, .24, .14), "vidrio", b=.02); o.volver()


def carga(o):
    g = np.random.default_rng(8)
    for m in COLS:
        contenedor(o, m)
    for k in range(14):
        y = 12.75 - 2.95 * k
        for s in (1, -1):
            if s > 0 and (abs(y - ELEV[1]) < 2.6 or abs(y + 19.0) < 2.6):
                continue                                         # boca de hangar
            for n in range(3 if g.random() < .8 else 2):
                o.copias[f"cont_{COLS[int(g.integers(0, 5))]}"].append((mat(np.diag([1.35, 1, 1.18]), (s * 5.65, y, ZH + .1 + CH * 1.18 * n)), igual))


def construir():
    o = Obra()
    casco(o); cubierta(o); islas(o); carga(o); ciws(o)
    o.en("elevador", "elevador"); plataforma(o, *ELEV, ZD)
    gaviota(o)
    L = [(5.9, 12.4 - 2.3 * k, 60) for k in range(2)] + [(5.9, -1.6, 60), (5.9, -3.9, 60), (4.4, -10.6, 55), (4.2, -13.0, 55), (4.0, -15.4, 55), (5.0, -25.0, 40), (3.2, -26.2, 25)] + \
        [(-8.2, -12.4 + 2.5 * k, -65) for k in range(5)] + [(-6.6, 9.6, -40), (-4.6, 11.6, -20), (3.4, 2.6, 30), (3.0, -.2, 30), (8.75, -19.0, 90)]
    o.copias["avion"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L]
    o.copias["avion"].append((mat(rot("z", 90) * EC, (*ELEV, ZD + .02)), lambda h: "elevador"))
    for n, (x, y, _) in SALEN.items():
        o.copias["avion"].append((mat(np.eye(3) * EC, (x, y, ZD + .02)), lambda h, n=n: f"vuelo_{n}"))
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.2, .7, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.6, ZD + 1.3)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(BAT.disparos(3, 6)) + tuple((c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items())
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -31.6, ZD + 1.3)), "elevador": ("hull", (*ELEV, ZD))}
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.5, ZD + .4))
    BAT.huesos(H)
    return H


def despegue(t, y0):
    """Carrera por la rampa, salto y trepada. t en cuadros desde el disparo."""
    if t < 0 or t >= 48:
        return I3, (0, 0, 0), 1.
    if t < 38:
        d = .062 * t * t if t < 20 else 24.8 + 2.48 * (t - 20)
        y = y0 + d
        if y <= YP:
            z, a = zr(y), math.degrees(math.atan(2 * HR * max(0, y - YR) / (YP - YR) ** 2))
        else:
            u = y - YP
            z, a = zr(YP) + u * .30, 17.6
        return rot("x", a), (0, d, z - ZD), 1. if t < 36 else .02
    return I3, (0, 0, 0), .02 if t < 41 else min(1., (t - 40) / 7)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), (), ["bandera"], peso=.3)
    u = .5 - .5 * math.cos(w)
    p["elevador"] = (I3, (0, 0, -2.6 * u * u * (3 - 2 * u)))
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = despegue(f - f0, y0) if a == "attack" else (I3, (0, 0, 0), 1.)
    return p
