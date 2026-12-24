"""Superportaaviones del FCU, clase Horizonte: pista en ángulo, cuatro catapultas, isla chica a popa con el mástil en diamante, y los cazas
que despegan de verdad en la animación de ataque."""
from fcu_estilo import *

N = Casco([(30, .05, .5, 2.0, 1.5, 4.3), (25.5, 1.6, 2.5, 2.0, 3.4, 4.2), (17, 3.9, 4.7, 1.9, 5.0, 4.1), (5, 5.2, 5.8, 1.8, 6.0, 4.1), (-14, 5.2, 5.8, 1.8, 6.0, 4.1), (-30, 4.4, 5.2, 1.8, 5.6, 4.1)], 2.5, 40, lanza=1.4, tramo=8, bulbo=1.5)
ZD = 5.0
CUB = [(5.6, -31.5), (8.6, -27.5), (8.6, 8.5), (5.6, 15.5), (4.4, 31.5), (-4.4, 31.5), (-5.0, 20.5), (-9.8, 8.5), (-9.8, -16.5), (-6.4, -27.5), (-5.6, -31.5)]
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.5, 17.2, 4.25, -50, 1.1), ("B", -6.2, 20.8, 4.25, 50, 1.1), ("C", 7.7, -30.0, 4.25, -140, 1.1), ("D", -7.3, -29.6, 4.25, 140, 1.1)], (0, 0, .82), (0, .6, .82), amp=34)
ELEV = (9.95, .2)
AY, AX, GI = -30.0, 2.4, 12.0              # pista oblicua: arranque y giro
CAT = {"P": (-1.9, 8), "Q": (1.9, 60)}     # caza que despega: catapulta y cuadro
Y0, EC = 12.6, 1.14
IX = 6.75


def casco(o):
    N.modelar(o, "casco", "casco2", "casco", borde="casco2")
    N.filete(o, 1, .05, "oro")
    for y in np.linspace(17, -27, 14):
        N.placa(o, y, .5, .5, .16, "negro", e=.02)
    for y in (13.4, 9.6, -12.2, -25.6):
        N.placa(o, y, 1.42, 2.4, 1.2, "casco2", e=.05)
        for k in range(4):
            N.placa(o, y, 1.22 + .13 * k, 2.1, .1, "acero", e=.08)
    sello_banda(o, N, 20.2, 1.36, .8)
    N.placa(o, 26.4, 1.4, .8, .7, "negro", e=.03)


def plataforma(o, x, y, z):
    o.caja((x, y, z - .15), (2.7, 3.7, .26), "casco2"); o.caja((x, y, z - .012), (2.6, 3.6, .03), "vuelo")
    raya(o, x + 1.15, y, z + .012, .12, 3.4, "ambar")
    for d in (-1.7, 1.7):
        raya(o, x, y + d, z + .012, 2.2, .1, "ambar")


def cubierta(o):
    o.en("puente", "hull")
    matricula(o, N, 17.4, 1.24, "82", 1.35, m="marca")
    # vuelo de la cubierta sobre el casco, con chapas y nichos
    P = V(CUB)
    B = V([(math.copysign(min(abs(x), N.en(np.clip(y, -29.9, 28.6))[3] - .2), x), np.clip(y, -29.9, 28.8)) for x, y in P])
    b = Prisma(o, B, P * [.985, .995], 3.5, ZD - .5, "casco2")
    for i, n in ((0, 3), (1, 14), (2, 3), (3, 7), (5, 5), (6, 6), (7, 11), (8, 5), (9, 2)):
        panelear(b, i, np.linspace(.01, .99, n + 1), (.05, .95), ("casco", "casco2", "casco"), e=.05)
    d = Bloque(o, CUB, ZD - .5, ZD, 0., "casco2", "vuelo")
    o.malla([(x, y, ZD - .5) for x, y in CUB], [tuple(range(len(CUB) - 1, -1, -1))], "grafito")
    for i in range(d.n):
        d.placa(i, .5, .5, d.ancho(i) * .985, .2, "plata", e=.04)
    for s, tr in ((1, ((-22.4, -26.8), (8.0, 4.0))), (-1, ((7.6, 1.0), (-1.0, -8.0), (-10, -16)))):
        x0 = 8.8 if s > 0 else 10.0
        for y0, y1 in tr:
            o.caja((s * x0, (y0 + y1) / 2, ZD - .28), (.42, y0 - y1, .05), "acero")
            baranda(o, [(s * (x0 + .18), y0, ZD - .26), (s * (x0 + .18), y1, ZD - .26)], m="acero", h=.24, paso=1.3, r=.014, dos=False)
    z = ZD + .012
    # catapultas de proa
    def catapulta(x, y, L):
        o.caja((x, y, ZD + .01), (.32, L, .02), "acero"); raya(o, x, y, ZD + .024, .1, L - .2, "negro")
        for q in (-.42, .42):
            raya(o, x + q, y, z, .09, L, "ambar")
        o.chapa([(x - 1.1, y - L / 2 - .1, ZD + .02), (x + 1.1, y - L / 2 - .1, ZD + .02), (x + 1.1, y - L / 2 - .65, ZD + .8), (x - 1.1, y - L / 2 - .65, ZD + .8)], "casco2", e=.05, junta=0, ch=.02)
        for q in (-.7, 0, .7):
            o.tubo([(x + q, y - L / 2 - 1.3, ZD), (x + q, y - L / 2 - .7, ZD + .6)], .04, "acero", 4)
    for x in (-1.9, 1.9):
        catapulta(x, 21.0, 19.6)
    # pista oblicua con cables y las dos catapultas de la banda
    o.mover(mat(rot("z", GI), (AX, AY, 0)))
    for x in (-2.15, 2.15):
        raya(o, x, 20.0, z, .15, 39.0)
    for k in range(13):
        raya(o, 0, 1.4 + 3.0 * k, z, .17, 1.6, "ambar")
    for k in range(4):
        y = 7.5 + 2.2 * k
        o.tubo([(-2.3, y, ZD + .05), (2.3, y, ZD + .05)], .025, "acero", 4)
        for x in (-2.45, 2.45):
            o.caja((x, y, ZD + .06), (.3, .4, .12), "grafito")
    for k in range(5):
        raya(o, -1.6 + .8 * k, .9, z, .34, 1.1)
    o.volver()
    o.mover(mat(rot("z", 6.), (0, 0, 0)))
    for x, y in ((-7.4, 1.6), (-5.2, 2.6)):
        o.caja((x, y, ZD + .012), (.3, 15.0, .02), "acero"); raya(o, x, y, ZD + .026, .1, 14.8, "negro")
    o.volver()
    numero(o, (-.95, 28.6, ZD), X, Y, "82", 1.9, g=.014)
    for i in (2, 3, 5, 6, 9, 0):
        q, a = V([*CUB[i], z]), V([*CUB[(i + 1) % len(CUB)], z])
        t = unir(a - q); w = np.cross(Z, t)
        o.malla([q + w * .25 + t * .1, a + w * .25 - t * .1, a + w * .4 - t * .15, q + w * .4 + t * .15], [(0, 1, 2, 3)], "linea")
    for x, y in ((8.4, -26), (8.4, -14.6), (8.4, 7), (-9.6, -15), (-9.6, 6), (4.1, 31.2), (-4.1, 31.2), (5.3, -31.2), (-5.3, -31.2)):
        o.caja((x, y, ZD + .05), (.16, .16, .1), "luz")
    # hangares iluminados debajo de los ascensores
    for y in (4.6, ELEV[1], -19.2):
        o.caja((6.5, y, 3.35), (1.6, 3.5, 1.5), "negro")
        for q in (-1, 1):
            o.caja((6.85, y + q * 1.8, 3.35), (1.2, .16, 1.6), "jade"); o.caja((8.5, y + q * 1.86, 3.9), (.2, .14, 2.0), "grafito")
        o.caja((6.85, y, 4.2), (1.2, 3.7, .14), "jade"); o.caja((7.38, y, 4.0), (.03, 3.2, .07), "luz")
    plataforma(o, 9.95, 4.6, ZD); plataforma(o, 9.95, -19.2, ZD)
    for n_, x, y, z_, g, e in BAT.lista:
        s = 1 if x > 0 else -1
        Bloque(o, [(x + q * .95, y + r * 1.05) for q, r in ((-1.6 if s > 0 else -1, -1), (1 if s > 0 else 1.6, -1), (1 if s > 0 else 1.6, 1), (-1.6 if s > 0 else -1, 1))], 3.35, 4.25, -.25, "casco2", "cubierta")
    celdas(o, 7.7, -24.6, ZD, 3, 9, .34); celdas(o, -8.6, 7.0, ZD, 3, 6, .34)
    o.tubo([(0, -31.2, ZD), (0, -31.5, ZD + 1.2)], .03, "acero", 5)


def isla(o):
    o.en("puente", "hull")
    o.mover(mat(None, (IX, 0, 0)))
    a = caseta(o, 1.42, -5.6, -14.0, ZD, 2.1, .05, cols=6, vs=(.03, .5, .97), popa=.1, ch=.7)
    for i in a.par(1):
        a.placa(i, .24, .3, .8, .9, "grafito", e=.06); a.rejilla(i, .74, .6, 1.8, .7, 5)
    p = puente_mando(o, 1.5, -5.4, -11.0, 7.1, .8, ch=.7)
    b = caseta(o, 1.3, -6.0, -11.4, 7.9, 1.6, .12, cols=3, vs=(.04, .96), canto=False, ch=.7)
    for i in (0, 1, 2, 4, 5, 6):
        cara(b, i, .5, .5, b.ancho(i) * (.34 if i in (1, 5) else .7), 1.05)
    cornisa(b, .028)
    diamante(o, 0, -8.4, 9.5, 1.05, 4.6)
    c = caseta(o, .95, -12.0, -13.8, 7.1, 1.7, .1, cols=1, vs=(.04, .96), canto=False, ch=.4)
    for y in (-11.75,):
        o.caja((0, y, 7.35), (1.6, .3, .5), "grafito")
    for i in (1, 5):
        numero_isla(o, a, i)
    o.volver()
    for x, y, r in ((5.7, -13.4, .2), (7.75, -6.4, .22), (5.75, -6.4, .22)):
        domo(o, x, y, 7.1, r)
    antena(o, 7.7, -13.6, 7.1, 2.0, "acero", "acero")
    # grúa de cubierta y tractores
    o.cil((7.6, -16.0, ZD + .4), .36, .8, "casco2", "z", 12, b=.05); o.caja((7.6, -16.0, ZD + 1.1), (.7, .8, .6), "ambar", b=.05)
    celosia(o, (7.6, -16.4, ZD + 1.3), (7.2, -21.4, ZD + 2.8), .36, m="ambar", n=8, w2=.18)
    for x, y, g in ((4.6, -4.4, 20), (3.8, -15.6, 70), (4.9, 9.6, 0)):
        o.mover(mat(rot("z", g), (x, y, ZD))); o.caja((0, 0, .16), (.42, .72, .24), "ambar", b=.04); o.caja((0, -.12, .34), (.36, .24, .14), "vidrio", b=.02); o.volver()


def numero_isla(o, b, i):
    p, a, up, n = b.pared(i, .5, .8)
    numero(o, p + n * .06 - a * .55 - up * .3, a, up, "82", .72, "marca", g=.02)


def construir():
    o = Obra()
    casco(o); cubierta(o); isla(o); laser(o)
    o.en("elevador", "elevador"); plataforma(o, *ELEV, ZD)
    caza(o)
    L = [(7.2, 11.2 - 1.0, 62), (7.2, 7.6, 62), (5.6, 13.6, 62)] + [(4.3, 3.6 - 2.45 * k, 55) for k in range(3)] + [(6.9, -21.4 + 0 * k, 90) for k in range(1)] + \
        [(4.4, -17.6 - 2.45 * k, 60) for k in range(4)] + [(-3.0, 9.4, -30), (-.4, 8.6, -10), (2.6, 8.2, 20)] + [(-8.1, -13.4 + 2.5 * k, -65) for k in range(4)] + \
        [(-6.9, -21.6, -60), (-6.0, -24.4, -60), (9.95, 4.6, 90), (4.9, 18.0, 25)]
    o.copias["caza"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L]
    o.copias["caza"].append((mat(rot("z", 90) * EC, (*ELEV, ZD + .02)), lambda h: "elevador"))
    for n, (x, _) in CAT.items():
        o.copias["caza"].append((mat(np.eye(3) * EC, (x, Y0, ZD + .02)), lambda h, n=n: f"vuelo_{n}"))
    radar_isla(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.5, ZD + 1.2)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


RAD = (IX, -12.9, 8.8)


def radar_isla(o):
    radar(o, "puente", "radar", RAD, 1.7, .5)


ESCAPES = ()
DISPAROS = repetir(BAT.disparos(3, 6)) + ((8, "muzzle_cat_P"), (60, "muzzle_cat_Q"))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", RAD), "bandera": ("hull", (0, -31.5, ZD + 1.2)), "elevador": ("hull", (*ELEV, ZD))}
    for n, (x, _) in CAT.items():
        H[f"vuelo_{n}"] = ("hull", (x, Y0, ZD)); H[f"muzzle_cat_{n}"] = ("hull", (x, Y0 - 1.6, ZD + .4))
    BAT.huesos(H)
    return H


def despegue(t):
    """Carrera de catapulta, trepada y vuelta a la línea de salida. t en cuadros desde el disparo."""
    if t < 0 or t >= 48:
        return I3, (0, 0, 0), 1.
    if t < 38:
        d = 18.0 * (t / 16) ** 2 if t < 16 else 18.0 + 2.25 * (t - 16) + .02 * (t - 16) ** 2
        u = max(0, t - 15)
        return rot("x", min(16, 1.6 * u)), (0, d, .012 * u * u), 1. if t < 36 else .02
    return I3, (0, 0, 0), .02 if t < 41 else min(1., (t - 40) / 7)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.3)
    u = .5 - .5 * math.cos(w)
    p["elevador"] = (I3, (0, 0, -1.75 * u * u * (3 - 2 * u)))
    for n, (_, f0) in CAT.items():
        p[f"vuelo_{n}"] = despegue(f - f0) if a == "attack" else (I3, (0, 0, 0), 1.)
    return p
