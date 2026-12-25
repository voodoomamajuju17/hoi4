"""Mecanizado de la República Última, el Portón: el búnker que lleva a la milicia. Oruga alta de topadora, troneras para tirar desde adentro, un alambrado con corriente
alrededor del techo y atrás el portón del pueblo. El peine de cosechadora de adelante gira y levanta las minas del camino."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 21), (0, 1.2, 3.8), 84), "arriba": ((-26, 34, 50), (0, 1, 3), 80), "costado": ((62, 8, 10), (0, 1.4, 4.2), 88), "atras": ((34, -48, 24), (0, 0, 4), 84)}
R = 1.05
RU = tuple(6.1 - 2.45 * i for i in range(6))
OR = Cadena([(-5.6, 4.35, 1.15), (8.0, 2.5, .95), (RU[0], R + .28, R + .09), (-8.9, 1.42, 1.2)], n=60, ancho=1.75, ruedas=RU, R=R, XO=4.35)
_m = ((2.6, 1.9), (3.2, 2.3), (3.28, 4.2), (3.05, 6.1), (2.3, 6.5))
SEC = [(9.3, ((2.2, 2.0), (3.1, 2.1), (3.2, 2.6), (3.1, 3.1), (2.3, 3.3))), (5.4, ((2.6, 1.7), (3.2, 2.1), (3.28, 3.8), (3.05, 5.6), (2.3, 6.0))), (3.6, _m), (.4, _m), (-2.8, _m), (-6.4, _m), (-10.0, _m)]
TORRE, CANON, PEINE = (0, 2.0, 6.62), (0, 1.1, .82), (0, 11.4, 1.6)
BOB, FLAG = (0, -7.5, 6.75), (-2.5, -10.35, 10.6)
LC, LPE = 6.2, 11.0


def casco(o):
    rd = random.Random(6); o.en("casco", "hull")
    pt = carroceria(o, SEC, [None, "arena", "arena", "arena"], "arena", e=.16, ch=.06, junta=.02); f = lambda i, j, k=.16: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i in range(6):
        pixeles(o, f(i, 3), 5 if i != 1 else 2, rd, .22); pixeles(o, f(i, 4), 1, rd, .15) if i > 1 else None
    for y in (3.6, .4, -2.8, -6.4, -9.8):
        contrafuerte(o, y, ((3.2, 3.6), (3.72, 3.6), (3.45, 6.45), (3.1, 6.72), (2.5, 6.72)), .26)
    tronera(f(2, 3), 0, .42); tronera(f(3, 3), 0, .42); tronera(f(4, 3), 0, .42); f(5, 3).rejilla(0, .2, 2.2, .9, 8, vert=True)
    F = f(1, 3); F.manija(0, 0, .5)
    # guardabarro de adelante y chapa sobre la rueda motriz
    o.losa([(6.7, 3.95), (9.2, 3.35), (9.2, 3.5), (6.7, 4.1)], 3.35, 5.35, "arena", ch=.04); o.caja((4.35, 9.2, 3.2), (2.0, .08, .6), "goma")
    o.caja((4.35, -5.7, 5.85), (2.0, 3.7, .16), "arena", b=.05); o.caja((4.35, -3.82, 5.6), (2.0, .14, .6), "arena", b=.03); [o.tubo([(3.2, -5.7 + d, 4.9), (3.45, -5.7 + d, 5.8)], .1, "grafito", 6) for d in (-1.4, 1.4)]
    for i in range(3):
        o.caja((4.35, -6.75 + 1.05 * i, 6.12), (1.35, .98, .42), "saco", b=.16)
    o.caja((4.3, -5.7, 6.45), (1.3, .95, .4), "saco", b=.16)
    o.cil((5.28, -5.6, 4.35), .98, .14, "trigo", "x", 24, b=.04); columna(o, Cara(o, (5.36, -5.6, 4.35), Y, Z).q(0, 0, 0.), .84)
    # brazos del peine
    o.tubo([(2.6, 8.7, 2.3), (2.6, 11.2, 1.8)], .28, "arena_o", 8); o.tubo([(2.0, 8.6, 3.0), (2.3, 9.8, 2.75)], .22, "arena_o", 8); o.tubo([(2.3, 9.7, 2.77), (2.6, 10.9, 2.5)], .12, "acero", 8)
    o.losa([(10.3, .95), (12.4, .95), (12.4, 1.75), (11.7, 2.65), (10.5, 2.65)], 5.7, 5.92, "trigo", ch=.05); o.cil((5.98, PEINE[1], PEINE[2]), .4, .14, "grafito", "x", 12, b=.03)
    farol(o, (2.45, 9.0, 3.7), .8); o.caja((2.9, -10.2, 5.6), (.34, .1, .24), "roja", b=.02)


def medio(o):
    rd = random.Random(9); o.en("medio", "hull")
    o.caja((0, -.4, 1.9), (5.4, 17.2, 1.2), "arena_o", b=.1)
    o.losa([(11.9, 2.6), (12.0, 2.8), (10.5, 2.92), (10.3, 2.6)], -5.75, 5.75, "arena", ch=.03); peligro(o, (0, 12.03, 2.7), -X, Z, 11.2, .2)
    F = Cara.entre(o, (2.3, 9.3, 3.3), (-2.3, 9.3, 3.3), (-2.3, 5.4, 6.0), (2.3, 5.4, 6.0), .16); F.placa(0, -.45, 3.7, 3.3, "arena_c", .1, .25); columna(o, F.q(0, -.45, .12), 1.5)
    for u in (-1.2, 0, 1.2):                                              # visores de quien maneja
        F.caja(u, 1.75, .9, .42, .3, "arena_o", 0, .06); F.caja(u, 1.75, .66, .2, .03, "lente", .3)
    # el portón: dos hojas de chapa acanalada con marco de trigo, y el umbral
    F = Cara(o, (0, -10.16, 4.2), X, Z); F.placa(0, .1, 5.0, 4.4, "arena_o", .14, .1)
    for s in (1, -1):
        for i in range(9):
            o.tubo([F(s * 1.12 - .92, -1.65 + .42 * i, .16), F(s * 1.12 + .92, -1.65 + .42 * i, .16)], .16, "galva", 8)
        for a, b, c, d in ((s * 1.12, 2.0, 2.1, .22), (s * 1.12, -1.95, 2.1, .22)):
            F.caja(a, b, c, d, .26, "trigo", .12, .03)
        F.caja(s * 2.15, .02, .2, 4.1, .26, "trigo", .12, .03); F.caja(s * .1, .02, .16, 4.1, .26, "trigo", .12, .03); [F.cil(s * 2.32, v, .13, .5, "grafito", .2, 8) for v in (-1.3, 0, 1.3)]; F.caja(s * .45, .1, .12, .8, .16, "grafito", .3, .03)
    F.caja(0, .7, 4.0, .2, .14, "arena_o", .38, .03); o.caja((0, -10.75, 1.7), (4.6, 1.2, .2), "arena_o", b=.04); peligro(o, (0, -11.36, 1.7), X, Z, 4.4, .16)
    # techo: alambrado, escotillas
    P = [(x, y, 6.6) for x, y in ((2.35, 3.0), (2.35, -.8), (2.35, -4.6), (2.35, -8.4), (2.35, -9.7), (-2.35, -9.7), (-2.35, -8.4), (-2.35, -4.6), (-2.35, -.8), (-2.35, 3.0))]
    alambrado(o, P[:5], 1.5); alambrado(o, P[5:], 1.5); [o.tubo([V(P[4]) + Z * (1.5 * (.35 + .3 * i)), V(P[5]) + Z * (1.5 * (.35 + .3 * i))], .03, "acero", 4) for i in range(3)]
    T = Cara(o, (0, -1.9, 6.66), X, Y); [T.placa(s * .85, 0, 1.55, 2.6, "arena_c", .12, .12) for s in (1, -1)]; peligro(o, T(0, -1.5, .02), X, Y, 3.2, .24)
    o.cil((0, TORRE[1], 6.64), 1.75, .16, "arena_o", "z", 26, b=.04); o.cil((0, BOB[1], 6.72), 1.25, .3, "arena_c", "z", 20, b=.05); o.torno((0, BOB[1], 6.8), [(1.27, 0), (1.3, .02), (1.3, .12), (1.1, .15)], "trigo", "z", 20, tapas=False)
    for s in (1, -1):
        y = -5.2; o.torno((s * 1.1, y, 6.6), ondas(.4, 0, 1.0, 4, .04), "galva", "z", 14, tapas=False); o.cil((s * 1.1, y, 7.62), .42, .1, "arena_o", "z", 14, b=.03); aislador(o, (s * 1.1, y, 7.65), .3, .13, 2); o.tubo([(s * 1.1, y, 7.92), (s * 1.0, -6.3, 7.85), (s * .6, BOB[1] + .6, 7.45)], .05, "cobre", 5)
        o.tubo([(s * .7, BOB[1], 7.5), (s * 1.6, BOB[1] - .5, 7.7), (s * 2.35, -8.4, 7.5)], .04, "cobre", 5)
    o.cil((FLAG[0], FLAG[1], 8.2), .06, 4.9, "acero", "z", 7); o.torno(FLAG, [(.1, 0), (.14, .14), (.02, .42)], "trigo", "z", 7); [o.caja((FLAG[0], -10.25, z), (.24, .34, .16), "grafito", b=.02) for z in (6.0, 6.45)]
    antena_l(o, (1.6, 5.0, 6.1), 4.4)


def armas(o):
    # torre chica de silo con el automático de 40 mm
    o.en("torre", "torre"); o.torno((0, 0, 0), ondas(1.5, .08, .8, 3, .055), "galva", "z", 26, tapas=False); o.torno((0, 0, 0), [(1.55, .8), (1.58, .82), (1.58, 1.08), (1.55, 1.1)], "trigo", "z", 26, tapas=False); o.torno((0, 0, 0), [(1.62, 1.1), (1.62, 1.22), (1.05, 1.45), (.01, 1.52)], "arena", "z", 24, tapas=False)
    T = Cara(o, (0, -.35, 1.48), X, Y); T.escotilla(0, 0, .55, m="arena_o", vision=4); visor(o, (.95, .75, 1.25), .7); o.caja((0, 1.3, .8), (1.5, .8, 1.1), "arena_c", b=.12); lanzahumo(o, (1.45, -.6, .9), -95, 3, True, .6); lanzahumo(o, (-1.45, -.6, .9), 95, 3, True, .6)
    o.en("canon", "canon"); o.caja((0, .5, 0), (.8, .9, .8), "arena_o", b=.1); o.torno((0, .9, 0), [(.2, 0), (.34, .05), (.34, 1.5), (.24, 1.7)], "arena", "y", 14, tapas=False); o.cil((0, 3.6, 0), .16, 4.0, "tubo", "y", 12); o.torno((0, LC - .9, 0), [(.16, 0), (.27, .05), (.27, .85), (.2, .9), (.1, .9), (.1, .3)], "tubo", "y", 12, tapas=False); [o.torno((0, y, 0), [(.16, 0), (.25, .01), (.25, .12), (.16, .13)], "canto", "y", 14, tapas=False) for y in (2.7, 4.4)]
    # el peine: cilindro con dientes en hélice; gira
    o.en("peine", "peine"); o.cil((0, 0, 0), .42, LPE, "grafito", "x", 14)
    for i in range(28):
        x = -LPE / 2 + .2 + i * (LPE - .4) / 27
        for g in (0, 120, 240):
            o.caja((0, 0, .72), (.14, .2, .75), "acero", afina=(.7, .4), r=rot("x", g + i * 18), t=(x, 0, 0))
    o.en("bobina", "hull"); bobina(o, (0, 0, 0), 2.3, .5, toro=2.1, r=.3)


ZT = 2.3 + .27
RAYOS = {"chispa_a": 3, "chispa_b": 14}


def construir():
    o = Obra(); casco(o); medio(o); armas(o); OR.modelar(o, cubo="trigo", disco="arena_o")
    for h, k in RAYOS.items():
        G = corona(1.2, 2.4, 4, k) + [((s * 1.0, .4, 0), (s * 2.4, 2.9 - 3.8 * i, -1.3)) for i, s in ((0, 1), (0, -1))]; rayo(o, h, h, G, k, .06); o.copias[h] = [(mat(None, V(BOB) + Z * (ZT + .1)), igual)]
    panio(o, "bandera", "bandera", 3.0, 1.95, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, .86, disc=False)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["peine"] = [(mat(None, PEINE), igual)]; o.copias["bobina"] = [(mat(None, V(BOB) + Z * .1), igual)]
    o.libres = set(RAYOS)
    return o


ESCAPES = ()
TIROS = (10, 14, 18, 22, 44, 48, 52, 56)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)
SALTA = {"attack": {"chispa_a": (28, 30, 32, 60, 62), "chispa_b": (29, 31, 33, 61, 63)}, "idle": {"chispa_a": (30, 32), "chispa_b": (31, 76)}, "move": {"chispa_a": (), "chispa_b": ()}}


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .1, 0]))), "peine": ("hull", PEINE), "bandera": ("hull", FLAG)}
    for h in RAYOS:
        H[h] = ("hull", tuple(V(BOB) + Z * (ZT + .1)))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .9); s = math.sin
    p["torre"] = (rot("z", 34 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 3 + 3 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0)); p["peine"] = (rot("x", -120 * t) if a == "move" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 18 * suave(f, 0, 9) - 40 * suave(f, 24, 42) + 22 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2 * (suave(f, 0, 9) - suave(f, 60, 71))), (0, rafaga(f, TIROS, .4), 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); OR.pose(p, a, t)
    return p
