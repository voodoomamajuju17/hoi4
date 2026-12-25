"""Portaaviones de la República Última, la Cosecha: desde arriba es un campo. La cubierta está pintada como los lotes de Kansas vistos desde un avión, con los círculos del riego, así que
desde un satélite parece un pedazo de tierra que se mueve. La isla es un elevador de granos (los silos llevan el combustible) y lo que despega son los fumigadores de siempre, sin nadie
arriba; los empuja una catapulta de rieles de cobre."""
from rep_mar import *

N = Casco([(32.5, .1, .5, 3.1, .8, 6.3), (29, 1.5, 2.5, 3.1, 2.8, 6.0), (22, 3.3, 4.3, 3.0, 4.3, 5.6), (12, 4.6, 5.5, 2.9, 5.3, 5.4), (-10, 4.8, 5.7, 2.9, 5.4, 5.4), (-26, 4.4, 5.1, 2.9, 5.0, 5.4), (-32, 3.7, 4.5, 2.9, 4.4, 5.4)], 2.9, 44, lanza=2.0, tramo=9)
ZB, ZD = 7.3, 7.9
W, L0, L1 = 7.2, 34.0, -34.0
XI, I0, I1 = 10.6, 9.4, -9.6                                           # plataforma de la isla
XP = -1.4                                                              # eje de la pista
SIL, RS, ZS = (3.4, .4, -2.6), 1.42, ZD + 5.2                           # silos de la isla
XS = 8.7
BOB, HB, RB = (XS, -7.0, ZD + 1.7), 3.6, .72
PUNTA = V(BOB) + Z * (HB + .9)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.6, 26.6, 6.7, -58, 1.1), ("B", -7.6, 23.0, 6.7, 62, 1.1), ("C", 6.9, -27.0, 6.7, -125, 1.1), ("D", -7.8, -25.0, 6.7, 118, 1.1)], ARC["eje"], ARC["boca"], amp=30)
ARX = Arcos(BAT, 9.)
SALEN = {"P": (XP, 9.0, 6), "Q": (XP, -2.0, 30), "R": (XP, -13.0, 54)}
ELEV, EC = (4.6, -17.6), 1.08


def casco(o):
    modelar(o, N); blindaje(o, N, [17.4 - 3.0 * k for k in range(15)], 1.06, 1.7, ("arena", "arena_c", "arena"), e=.07, junta=.035); ancla(o, N, 29.9, 1.4)
    n = 17
    for k in range(n):                                            # contrafuertes inclinados que llevan la cubierta, y entre ellos el hangar
        y = 21.8 - 3.0 * k; x = N.en(y)[3]
        o.loft([[V([a, yy, z]) for a, z in ((x - .3, 3.4), (N.en(y)[1] + .25, 3.4), (N.en(y)[1] + .4, 4.4), (W - .25, ZB + .02), (x - .3, ZB + .02))] for yy in (y + .24, y - .24)], "arena_c")
        if k < n - 1:
            ym = y - 1.5; xm = N.en(ym)[3] - .12; F = Cara(o, (xm, ym, 6.35), Y, Z); F.placa(0, 0, 2.56, 1.9, "arena", .1)
            if k % 3 == 1:
                F.placa(0, -.1, 2.0, 1.4, "arena_o", .06, .08, .1); [o.tubo([F(-.85, v, .2), F(.85, v, .2)], .11, "galva", 4) for v in (-.6, -.3, 0, .3)]
            else:
                tronera_m(F.sobre(.1), 0, .2, 1.1, .36, "vidrio" if k % 2 else "hueco")
    for y in (26.0, 29.0):
        o.tubo([(N.en(y)[3] - .4, y, N.cubierta(y)), (N.en(y)[3] + .6, y, ZB)], .16, "arena_c", 6)


def losa_c(o, P):
    b = Bloque(o, P, ZB, ZD, 0., "arena_o", "vuelo"); o.malla([(x, y, ZB) for x, y in P], [tuple(range(len(P) - 1, -1, -1))], "arena_o"); return b


def lotes(o, q0):
    """El camuflaje: lotes de media milla, círculos de riego y caminos, a los dos lados de la pista."""
    rd = random.Random(47); M = ("campo1", "campo2", "campo3", "campo4"); j = 0
    for x0, x1 in ((-6.9, -3.3), (.5, 3.65), (3.8, 6.95)):
        y = 25.4
        while y > -31:
            h = rd.choice((3.1, 3.1, 4.6)); m = rd.choice(M); xm, ym, w = (x0 + x1) / 2, y - h / 2, x1 - x0; j += 1
            if abs(xm - ELEV[0]) < 2.6 and abs(ym - ELEV[1]) < 4.2:
                y -= h; continue
            t = rd.random(); q = q0(xm, ym)
            if t < .42:                                           # riego: círculo con sus sectores
                R = min(w, h) / 2 - .12; disco(o, q, R, m, .0, 22); a = rd.uniform(0, 6.28); m2 = rd.choice([k for k in M if k != m]); poli(o, q, [(0, 0)] + [(R * math.cos(a + k * .3), R * math.sin(a + k * .3)) for k in range(5)], m2, .004)
            else:
                poli(o, q, [(-w / 2 + .06, -h / 2 + .06), (w / 2 - .06, -h / 2 + .06), (w / 2 - .06, h / 2 - .06), (-w / 2 + .06, h / 2 - .06)], m)
                if t > .7:                                        # surcos
                    m2 = rd.choice([k for k in M if k != m]); [poli(o, q, [(u - .13, -h / 2 + .2), (u + .13, -h / 2 + .2), (u + .13, h / 2 - .2), (u - .13, h / 2 - .2)], m2, .004) for u in np.linspace(-w / 2 + .5, w / 2 - .5, 4)]
            y -= h


def cubierta(o):
    o.en("puente", "hull"); z = ZD + .012; A = sim([(5.0, L0), (W, 28.6), (W, -31.0), (5.8, L1)]); d = losa_c(o, A); cornisa(d, .07, "trigo")
    for i in range(d.n):
        n = max(1, int(d.ancho(i) / 3.0)); [d.placa(i, (j + .5) / n, .5, d.ancho(i) / n * .95, .46, ("arena", "arena_c", "arena")[j % 3], e=.06) for j in range(n)]
    e = losa_c(o, [(W, I1), (XI - 1.2, I1), (XI, I1 + 1.6), (XI, I0 - 1.6), (XI - 1.2, I0), (W, I0)]); cornisa(e, .07, "trigo")
    for y in np.linspace(I1 + 1.2, I0 - 1.2, 6):                   # ménsulas de la isla
        o.loft([[V([a, yy, zz]) for a, zz in ((5.2, 3.8), (5.9, 3.8), (XI - .5, ZB + .02), (5.2, ZB + .02))] for yy in (y + .26, y - .26)], "arena_c")
    q0 = lambda x, y: piso_q(x, y, ZD); lotes(o, q0)
    # pista: franja lisa, eje, umbral y rieles de la catapulta
    for x in (XP - 1.75, XP + 1.75):
        raya(o, x, -2.0, z + .004, .14, 62.0, "blanco_p")
    for k in range(15):
        y = 26.5 - 3.9 * k
        if abs(y - 21.6) > 2.6:
            raya(o, XP, y, z + .004, .16, 1.8, "trigo_p")
    for x in (XP - .5, XP + .5):
        o.caja((x, 9.0, ZD + .03), (.12, 48.0, .06), "cobre")
    for k in range(12):
        o.caja((XP, 31.0 - 4.2 * k, ZD + .02), (1.3, .12, .04), "grafito")
    columna(o, lambda u, v, g=0.: piso_q(XP, 21.6, ZD)(u, v, .06 + g), 1.6); rotulo(o, piso_q(XP, -30.6, ZD + .01), "21", 1.7, "blanco_p"); peligro(o, (0, 33.2, ZD), X, Y, 9.2, .5); peligro(o, (0, -33.2, ZD), X, Y, 10.8, .5)
    for k in range(4):                                            # cables de frenado
        y = -21.0 - 1.8 * k; o.tubo([(XP - 1.8, y, ZD + .1), (XP + 1.8, y, ZD + .1)], .03, "acero", 3); [o.caja((x, y, ZD + .08), (.3, .4, .16), "trigo") for x in (XP - 1.95, XP + 1.95)]
    for n, x, y, zz, g, s in BAT.lista:
        b = 1 if x > 0 else -1; o.cil((x, y, zz - .16), .98, .32, "arena_c", "z", 14); o.tubo([(x - b * .3, y, zz - .3), (x - b * 1.9, y, zz - 1.9)], .16, "arena_o", 5)
    # número y nombre
    rotulo_banda(o, N, 25.7, 1.42, "MN 21", 1.25, "rotulo", .1); rotulo_banda(o, N, -29.4, 1.4, "LA COSECHA", .52, "rotulo", .1)
    p = (0, -32.03, 2.0); F = Cara(o, p, X, Z); F.placa(0, .4, 5.6, 2.6, "arena_o", .1, .2); [o.tubo([F(-2.4, v, .2), F(2.4, v, .2)], .14, "galva", 5) for v in (-.4, 0, .4, .8, 1.2)]; o.tubo([(0, -33.8, ZD), (0, -34.2, ZD + 2.6)], .05, "acero", 5)


def isla(o):
    """El elevador: tres silos, la galería con su techo de chapa, el puente adelante y la torre de reja con el casquete."""
    o.en("puente", "hull")
    for i, y in enumerate(SIL):
        silo_m(o, (XS, y, ZD), RS, ZS - ZD, "galva" if i == 1 else "arena", 22, 9, tapa=False)
    for y in (1.9, -1.1):
        o.caja((XS, y, (ZD + ZS) / 2), (1.5, 1.2, ZS - ZD - .1), "arena_o")
    y0, y1, z0, z1 = 5.0, -4.4, ZS, ZS + 1.5; b = bunker(o, sim([(1.25, y0), (1.25, y1)]) + V([XS, 0]), z0, z1, 0., ventana=None, nervios=99); techo_chapa(o, 1.25, y0, y1, z1, .75, XS, n=22)
    for s in (1, -1):
        F = Cara(o, (XS + s * 1.25, (y0 + y1) / 2, (z0 + z1) / 2), Y * s, Z); F.placa(0, .12, 7.4, .86, "trigo", .06, .06); rotulo(o, F.q(0, .12, .075), "COOPERATIVA 21", .56, "verde_p", .2); [F.ventana(u, .1, .6, .5, .06, "arena_o") for u in (-4.2, 4.2)]
    # puente de mando: búnker con ventanal, delante de los silos
    c = V([XS, 0]); bunker(o, sim([(1.0, 8.6), (1.6, 8.0), (1.6, 5.0)]) + c, ZD, ZD + 2.4, .03, ventana=.66, nervios=1.4); t = bunker(o, sim([(1.1, 8.7), (1.75, 8.0), (1.75, 5.2)]) + c, ZD + 2.4, ZD + 3.9, .0, nervios=99, techo="arena_o"); [t.placa(i, .5, .56, t.ancho(i) * .9, .66, "vidrio", e=.05) for i in range(t.n)]
    domo(o, XS + .8, 7.3, ZD + 3.9, .34, "arena_c"); domo(o, XS - .8, 6.3, ZD + 3.9, .28, "arena_c"); palo(o, XS, 5.9, ZD + 3.9, 2.6)
    # torre de Wardenclyffe sobre la galería
    yt = .4; zt = z1 + .7; reja(o, (XS, yt, zt - .5), .95, .5, 3.4, 4, 4, .07); o.torno((XS, yt, zt - .4), [(.26 + .04 * (i % 2), .27 * i) for i in range(13)], "cobre", "z", 10, tapas=False); o.cil((XS, yt, zt + 2.95), .7, .14, "arena_o", "z", 14); [o.torno((XS + .5 * math.cos(g), yt + .5 * math.sin(g), zt + 3.0), [(.08, 0), (.15, .1), (.08, .2), (.15, .3), (.08, .42)], "loza", "z", 6, tapas=False) for g in np.arange(4) * 1.571 + .78]; casquete(o, (XS, yt, zt + 3.5), 1.3, costillas_=10)
    # bobina de defensa en su zócalo
    bunker(o, sim([(1.4, -5.4), (1.4, -8.6)]) + c, ZD, ZD + 1.7, .04, nervios=1.4); o.caja((XS, -4.9, ZD + .6), (1.8, 1.0, 1.2), "arena", b=.05)
    o.tubo([(XS + 1.5, SIL[2], ZS - .4), (XS + 1.75, SIL[2] - .4, ZD + 2.6), (XS + 1.3, -5.2, ZD + 1.9)], .16, "galva", 7)
    escalera(o, (XS + RS + .16, SIL[0], ZD), (XS + RS + .16, SIL[0], ZS), (0, 1, 0), "grafito", .4, .4)
    for k in range(3):
        o.caja((XS - .3 + .5 * k, -9.05, ZD + .16), (.44, .6, .3), "saco", b=.08)


def plataforma(o):
    o.en("elevador", "elevador"); x, y = ELEV; o.caja((x, y, ZD - .02), (3.9, 4.0, .12), "arena_o"); o.caja((x, y, ZD + .045), (3.7, 3.8, .02), "vuelo"); [peligro(o, (x, y + s * 1.7, ZD + .056), X, Y, 3.6, .28, g=.01) for s in (1, -1)]


def construir():
    o = Obra(); casco(o); cubierta(o); isla(o); plataforma(o); fumigador(o); canon_arco(o); bandera_rep(o, 2.4, 1.5)
    o.en("bobina", "hull"); bobina_m(o, (0, 0, 0), HB, RB, 2.1, .38, punta=.5, gajos=14); o.copias["bobina"] = [(mat(None, BOB), igual)]
    L = [(5.4, 24.4 - 2.7 * k, 62) for k in range(4)] + [(5.2, -8.4, 62), (5.2, -11.2, 62), (5.4, -23.6, 62), (5.4, -26.4, 62)] + [(-5.3, y, -62) for y in (16.0, 13.2, 3.0, .2, -10.0, -12.8)]
    o.copias["avion"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L] + [(mat(np.eye(3) * EC, (*ELEV, ZD + .07)), lambda h: "elevador")] + [(mat(np.eye(3) * EC, (x, y, ZD + .07)), lambda h, n=n: f"vuelo_{n}") for n, (x, y, _) in SALEN.items()]
    o.libres = set(); ARX.colocar(o); cielo(o, "cielo_a", PUNTA, [(12, 5, -13.5), (8, -9, -13.5), (3, 4, 4)], 21, .1); cielo(o, "cielo_b", PUNTA, [(13, -4, -13.5), (9, 11, -13.5), (-1, -5, 4)], 41, .1)
    for h, k in (("riel_a", 3), ("riel_b", 8)):                    # la catapulta chispea entre los rieles
        rayo_m(o, h, [((.5 if j % 2 else -.5, j * 5.4, .1), (-.5 if j % 2 else .5, j * 5.4 + 5.0, .45)) for j in range(5)], k, .05, 1); o.copias[h] = [(mat(None, (XP, 5.0, ZD)), igual)]; o.libres |= {h}
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["bandera"] = [(mat(None, (0, -34.2, ZD + 2.6)), igual)]; BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items())
_r = [c + d for _, _, c in SALEN.values() for d in (1, 5, 9, 13)]
SALTA = {"attack": {"cielo_a": (26, 28, 30, 58, 60, 92, 94), "cielo_b": (27, 29, 31, 59, 61, 93, 95), "riel_a": tuple(_r), "riel_b": tuple(c + 2 for c in _r), **ARX.salta(16, 50, 84)}, "idle": {"cielo_a": (80, 82), "cielo_b": (81,)} | {k: () for k in ("riel_a", "riel_b", "arco_a", "arco_b")}, "move": {k: () for k in ("cielo_a", "cielo_b", "riel_a", "riel_b", "arco_a", "arco_b")}}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -34.2, ZD + 2.6)), "elevador": ("hull", (*ELEV, ZD)), "cielo_a": ("hull", tuple(PUNTA)), "cielo_b": ("hull", tuple(PUNTA)), "riel_a": ("hull", (XP, 5.0, ZD - .3)), "riel_b": ("hull", (XP, 5.0, ZD - .3))}
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.5, ZD + .5))
    BAT.huesos(H); ARX.huesos(H)
    return H


def despegue(t, y0):
    """Carrera por los rieles, salto y trepada. t en cuadros desde el disparo."""
    if t < 0 or t >= 52:
        return I3, (0, 0, 0), 1.
    if t < 40:
        d = .075 * t * t if t < 18 else 24.3 + 2.7 * (t - 18); u = max(0., y0 + d - L0); k = min(1., u / 14)
        return rot("x", 14 * k), (0, d, .27 * u * k), 1. if t < 38 else .02
    return I3, (0, 0, 0), .02 if t < 43 else min(1., (t - 42) / 7)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), [], ["bandera"], peso=.3)
    u = .5 - .5 * math.cos(w); p["elevador"] = (I3, (0, 0, -2.6 * u * u * (3 - 2 * u)))
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = despegue(f - f0, y0) if a == "attack" else (I3, (0, 0, 0), 1.)
    chispas(p, f, SALTA[a], giro=0)
    return p
