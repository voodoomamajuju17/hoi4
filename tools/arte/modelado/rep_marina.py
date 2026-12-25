"""Marina de la República Última, la Barcaza: las chatas que bajaban el trigo por el Misisipi, con orugas que dan toda la vuelta al flotador. Adelante lleva dos botavaras con
electrodos, como las lanchas de pesca eléctrica: en el agua cierran un campo que nadie cruza nadando, y en la playa tiran de una punta a la otra. En el pozo de carga, donde iba
el grano, va la bobina; la milicia tira por las troneras y baja por el portón de popa."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 21), (0, 2.6, 4.2), 92), "arriba": ((-26, 34, 50), (0, 2.4, 3.6), 88), "costado": ((62, 8, 10), (0, 2.6, 4.6), 98), "atras": ((34, -48, 25), (0, .4, 4.2), 88)}
R = .62
RU = tuple(6.0 - 1.62 * i for i in range(9))
OR = Cadena([(-9.3, 3.5, 1.15), (8.4, 4.75, 1.1), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=62, ancho=1.75, ruedas=RU, R=R, XO=4.75)
_m = ((2.8, 1.4), (3.5, 1.7), (3.6, 3.5), (3.6, 5.6), (3.3, 6.0))
SEC = [(13.8, ((2.9, 4.4), (3.4, 4.5), (3.5, 4.8), (3.5, 5.5), (3.2, 5.7))), (9.2, ((2.8, 1.7), (3.5, 2.0), (3.6, 3.8), (3.6, 5.8), (3.3, 6.1))), (4.6, _m), (.4, _m), (-3.8, _m), (-7.6, _m), (-11.0, _m)]
CAB = [(6.0, ((1.8, 6.0), (2.3, 6.05), (2.4, 6.2), (2.3, 6.5), (2.0, 6.6))), (4.8, ((2.4, 6.0), (3.0, 6.05), (3.1, 6.4), (2.8, 8.2), (2.4, 8.5))), (2.2, ((2.4, 6.0), (3.0, 6.05), (3.1, 6.4), (2.8, 8.3), (2.4, 8.6))), (1.4, ((2.4, 6.0), (3.0, 6.05), (3.1, 6.4), (2.8, 7.9), (2.4, 8.2)))]
TORRE, CANON = (0, 9.6, 6.1), (0, 1.3, 1.0)
BOB, FLAG = (0, -3.4, 6.3), (-2.9, -10.6, 11.6)
PALO = ((2.7, 13.3, 5.7), (4.9, 17.6, 7.6))                          # botavara derecha: de dónde a dónde
LC = 5.4


def casco(o):
    rd = random.Random(8); o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena", "arena", "arena"], "arena", e=.14, ch=.05, junta=.02); f = lambda i, j, k=.14: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    pixeles(o, f(0, 3), 5, rd, .22)
    # flotador: hormigón y chapa de silo entre costillas, por dentro de la vuelta de la oruga
    o.losa([(-7.4, 1.6), (6.5, 1.6), (7.3, 2.6), (7.2, 5.35), (-7.7, 4.34), (-8.0, 3.6)], 3.55, 5.38, "arena_o", ch=.06)
    for y, h in ((6.6, 5.2), (2.3, 4.9), (-2.3, 4.6), (-6.9, 4.25)):
        contrafuerte(o, y, ((5.3, 1.75), (5.86, 1.75), (5.72, h), (5.3, h)), .26)
    F = Cara(o, (5.38, 4.45, 3.3), Y, Z); losa_en(F, 0, 0, 3.6, 2.9, "arena", .18, rd, 5, gancho=False); tronera(F, 0, .65, .18)
    F = Cara(o, (5.38, -4.6, 2.98), Y, Z); losa_en(F, 0, 0, 3.8, 2.3, "arena", .18, rd, 4, gancho=False); F.rejilla(0, .35, 2.2, .8, 8, vert=True)
    for i in range(7):
        o.tubo([(5.42, -1.95, 1.95 + .4 * i), (5.42, 1.95, 1.95 + .4 * i)], .17, "galva", 7)
    o.cil((5.62, 0, 3.2), 1.22, .14, "trigo", "x", 28, b=.04); columna(o, Cara(o, (5.7, 0, 3.2), Y, Z).q(0, 0, 0.), 1.05)
    # borda del pozo: losas inclinadas con troneras
    for i, (y0, y1) in enumerate(((1.2, -2.5), (-2.6, -6.3), (-6.4, -10.1))):
        P = [(3.45, y0, 5.95), (3.45, y1, 5.95), (3.75, y1, 7.5), (3.75, y0, 7.5)]; lamina(o, P, V([1, 0, -.19]), ("arena", "arena_c", "arena")[i], e=.2, ch=.05, dorso="arena_o"); F = Cara.entre(o, *[P[k] for k in (1, 0, 3, 2)], .2); pixeles(o, F, 3, rd, .2); tronera(F, 0, .15)
        o.tubo([(3.72, y0 - .1, 7.52), (3.72, y1 + .1, 7.52)], .09, "grafito", 6)
        for d in (.25, .75):
            o.tubo([(3.62, y0 + (y1 - y0) * d, 7.2), (2.9, y0 + (y1 - y0) * d, 6.05)], .07, "grafito", 5)
    q = carroceria(o, CAB, [None, "arena_o", "arena", "arena"], "arena", e=.1, ch=.04, junta=.02); F = Cara.entre(o, q(2, 3), q(1, 3), q(1, 4), q(2, 4), .1); F.ventana(.2, .35, 1.3, .62, .14, "arena_o"); pixeles(o, F, 2, rd, .16)
    for y in (4.75, 2.1):
        contrafuerte(o, y, ((3.05, 6.0), (3.45, 6.0), (3.05, 8.55), (2.4, 8.72)), .18)
    # tomas de aire: caño de silo hasta arriba, para vadear
    o.torno((2.35, .75, 6.1), ondas(.42, 0, 4.0, 11, .04), "galva", "z", 14, tapas=False); o.cil((2.35, .75, 10.15), .62, .16, "arena_o", "z", 14, b=.04); o.torno((2.35, .75, 9.0), [(.47, 0), (.5, .02), (.5, .5), (.47, .52)], "trigo", "z", 14, tapas=False)
    # defensas de proa y herrajes
    o.cil((3.62, 11.6, 5.0), .42, .5, "goma", "x", 16, b=.1); o.cil((3.62, 11.6, 5.0), .18, .56, "arena_o", "x", 10); farol(o, (2.4, 14.1, 6.1), .85); ancla_remolque(o, (2.0, 14.0, 5.0), .9)
    for y in (12.6, -8.6):
        o.caja((3.05, y, 6.18), (.2, .8, .18), "grafito", b=.04)
    # hélice entubada de popa
    o.torno((1.75, -11.35, 2.35), [(.78, -.55), (.95, -.5), (.98, .3), (.86, .42), (.78, .3)], "trigo", "y", 20, cerrado=True, tapas=False); o.cil((1.75, -11.4, 2.35), .2, .8, "grafito", "y", 10, b=.05); [o.caja((0, 0, .45), (.34, .1, .72), "acero", r=rot("y", g) @ rot("z", 28), t=(1.75, -11.4, 2.35)) for g in range(0, 360, 72)]; o.caja((1.75, -11.95, 2.35), (.1, .5, 1.7), "arena_o", b=.02)
    o.caja((3.2, -11.2, 5.3), (.5, .1, .3), "roja", b=.02)
    # botavara con su electrodo colgante
    a, b = V(PALO[0]), V(PALO[1]); d = b - a; o.cil(tuple(a + V([0, 0, .1])), .34, .9, "arena_o", "z", 12, b=.05); o.tubo([a + Z * .3, a + d * .55 + Z * .3], .17, "arena_o", 8); o.tubo([a + d * .5 + Z * .3, b + Z * .3], .1, "acero", 7); o.tubo([a + V([-.2, -.3, 1.7]), a + d * .62 + Z * .42], .035, "acero", 4); o.tubo([a + V([-.2, -.3, .3]), a + V([-.2, -.3, 1.8])], .09, "grafito", 6)
    aislador(o, tuple(b + Z * .22), .9, .24, 4, -Z); o.mover(mat(None, tuple(b - Z * .72))); aro(o, .82, .09, 0, "cobre", 18, 7); [o.caja((0, 0, 0), (1.6, .1, .08), "grafito", r=rot("z", g)) for g in (0, 90)]
    for k in range(6):
        w = k * math.pi / 3; c = V([.82 * math.cos(w), .82 * math.sin(w), 0]); o.tubo([c, c - Z * 1.7], .035, "cobre", 5); o.cil(tuple(c - Z * 1.95), .1, .55, "cobre", "z", 7, b=.04)
    o.volver(); o.tubo([a + V([0, .2, .5]), a + d * .4 + Z * .55, b + V([-.1, -.2, .35])], .045, "cobre", 5)


def medio(o):
    o.en("medio", "hull")
    # proa de chata: planchas y número
    F = Cara.entre(o, (3.3, 9.2, 1.75), (-3.3, 9.2, 1.75), (-3.3, 13.8, 4.45), (3.3, 13.8, 4.45), .0); F = Cara(o, F.c, F.ux, F.uy); F.placa(0, 0, 6.6, 5.2, "arena", .12, .2); [F.caja(u, 0, .34, 5.1, .3, "arena_c", .1, .06) for u in (-2.3, 0, 2.3)]
    F = Cara(o, (0, 13.86, 5.1), -X, Z); F.placa(0, 0, 6.5, 1.1, "arena", .12, .15); peligro(o, F(0, -.3, .13), F.ux, F.uy, 6.0, .3); rotulo(o, F.q(0, .2, .13), "MN 47", .5, "rotulo")
    o.cil((0, TORRE[1], 6.2), 2.3, .3, "arena_o", "z", 28, b=.04); T = Cara(o, (0, 12.8, 5.98), X, Y); T.escotilla(-1.1, 0, .55); T.panel(1.1, 0, 1.4, .9, "arena_c", .12)
    # frente de la cabina
    F = Cara.entre(o, (2.2, 6.0, 6.6), (-2.2, 6.0, 6.6), (-2.5, 4.8, 8.5), (2.5, 4.8, 8.5), .08); [F.caja(u, .3, 1.15, .62, .32, "arena_o", 0, .06) or F.caja(u, .28, .92, .3, .03, "lente", .32) for u in (-1.45, 0, 1.45)]; F.placa(0, -.62, 3.6, .5, "arena_c", .08, .1)
    T = Cara(o, (0, 3.4, 8.62), X, Y); T.escotilla(.9, 0, .6, m="arena_o", vision=4); visor(o, (-1.2, 4.0, 8.6), .85); antena_l(o, (-2.1, 2.2, 8.5), 5.0); antena_l(o, (2.1, 2.6, 8.5), 3.4)
    # pozo: piso, bancos, cajas, bolsas
    o.caja((0, -4.6, 6.02), (6.7, 11.4, .1), "arena_o"); T = Cara(o, (0, -4.6, 6.07), X, Y); T.rejilla(0, -4.2, 3.2, 2.0, 8, m="arena_c")
    o.cil((0, BOB[1], 6.2), 2.0, .34, "arena_c", "z", 24, b=.06); o.torno((0, BOB[1], 6.27), [(2.02, 0), (2.06, .02), (2.06, .14), (1.8, .17)], "trigo", "z", 24, tapas=False)
    for s in (1, -1):
        for y in (-.6, -2.0, -4.8, -6.2):
            silo(o, (s * 2.55, y, 6.05), .5, 1.7); aislador(o, (s * 2.55, y, 7.9), .34, .15, 2)
        o.tubo([(s * 2.55, y, 8.2) for y in (-.6, -2.0, -4.8, -6.2)], .06, "cobre", 5); o.tubo([(s * 2.55, -3.4, 8.2), (s * 1.8, -3.4, 8.3), (s * 1.15, -3.4, 7.4)], .06, "cobre", 5)
        [o.caja((s * 2.5, -8.0 - 1.0 * i, 6.3), (1.3, .92, .42), "saco", b=.16) for i in range(3)]; [o.caja((s * 2.5, -8.45 - 1.0 * i, 6.68), (1.25, .9, .4), "saco", b=.16) for i in range(2)]
    # popa: el portón y su umbral
    portal(o, (0, -11.14, 4.6), 5.4, 3.0); o.caja((0, -11.5, 3.0), (5.0, .9, .18), "arena_o", b=.04); peligro(o, (0, -11.96, 3.0), X, Z, 4.8, .16)
    o.cil((FLAG[0], FLAG[1], 8.7), .06, 5.9, "acero", "z", 7); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.1, 0), (.14, .14), (.02, .42)], "trigo", "z", 7)
    # salvavidas pintado de trigo
    for s in (1, -1):
        o.torno((s * 1.6, 1.28, 7.3), [(.62 + .16 * math.cos(t), .16 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)[:-1]], "trigo", "y", 18, cerrado=True)


def armas(o):
    o.en("torre", "torre"); r = 2.0
    o.torno((0, 0, 0), ondas(r, .2, .75, 2), "galva", "z", 30, tapas=False); o.torno((0, 0, 0), [(r + .04, .75), (r + .08, .77), (r + .08, 1.1), (r + .04, 1.12)], "trigo", "z", 30, tapas=False); o.torno((0, 0, 0), ondas(r, 1.12, 1.6, 2), "galva", "z", 30, tapas=False); o.torno((0, 0, 0), [(r + .1, 1.6), (r + .1, 1.76), (r - .5, 2.0), (.01, 2.08)], "arena", "z", 26, tapas=False)
    for s in (1, -1):
        F = Cara(o, (s * 1.35, 1.55, .98), rot("z", -s * 36) @ (-X), Z); F.placa(0, 0, 1.45, 1.55, "arena_c", .26, .18, .08)
    o.caja((0, -2.05, 1.0), (2.4, 1.0, 1.3), "arena", b=.1); T = Cara(o, (.7, -.4, 2.06), X, Y); T.escotilla(0, 0, .56, m="arena_o", vision=3); visor(o, (-.95, .5, 1.95), .75); lanzahumo(o, (1.95, -1.1, 1.3), -95, 3, True, .65); lanzahumo(o, (-1.95, -1.1, 1.3), 95, 3, True, .65)
    o.en("canon", "canon"); o.caja((0, .4, 0), (1.2, 1.1, 1.1), "arena_o", b=.12); o.torno((0, .9, 0), [(.3, 0), (.46, .06), (.46, 1.5), (.34, 1.7)], "arena", "y", 16, tapas=False); o.cil((0, 3.4, 0), .24, 3.6, "tubo", "y", 14); o.torno((0, LC - .9, 0), [(.24, 0), (.38, .05), (.38, .85), (.3, .92), (.17, .92), (.17, .4)], "tubo", "y", 14, tapas=False); o.torno((0, 3.2, 0), [(.24, 0), (.33, .01), (.33, .14), (.24, .15)], "canto", "y", 14, tapas=False)
    o.en("bobina", "hull"); bobina(o, (0, 0, 0), 3.7, .74, toro=2.15, r=.44)


ZT = 3.7 + .44 * .9
RAYOS = {"chispa_a": 5, "chispa_b": 12}
ARCOS = {"arco_a": 31, "arco_b": 47}


def construir():
    o = Obra(); casco(o); medio(o); armas(o); OR.modelar(o, cubo="trigo", disco="arena_o", agujeros=6)
    for h, k in RAYOS.items():
        rayo(o, h, h, corona(1.75, 3.0, 5, k, .5), k, .075); o.copias[h] = [(mat(None, V(BOB) + Z * ZT), igual)]
    b = V(PALO[1]) - Z * .8
    for h, k in ARCOS.items():
        rayo(o, h, h, [((-b[0] + .8, 0, 0), (b[0] - .8, 0, -.4 if k > 40 else .3)), ((b[0], .5, -1.6), (b[0] - .6, 3.2, -b[2] + .1)), ((-b[0], .5, -1.6), (-b[0] + 1.2, 2.4, -b[2] + .1))], k, .08, 3); o.copias[h] = [(mat(None, (0, b[1], b[2])), igual)]
    panio(o, "bandera", "bandera", 3.2, 2.05, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, .9, disc=False)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["bobina"] = [(mat(None, BOB), igual)]
    o.libres = {*RAYOS, *ARCOS}
    return o


ESCAPES = ()
TIROS = (12, 26, 56)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)
SALTA = {"attack": {"chispa_a": (34, 36, 46), "chispa_b": (35, 37, 47), "arco_a": (38, 40, 42, 44), "arco_b": (39, 41, 43, 45)}, "idle": {"chispa_a": (40, 42), "chispa_b": (41,), "arco_a": (), "arco_b": ()}, "move": {k: () for k in (*RAYOS, *ARCOS)}}


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .1, 0]))), "bandera": ("hull", FLAG)}
    for h in RAYOS:
        H[h] = ("hull", tuple(V(BOB) + Z * ZT))
    for h in ARCOS:
        H[h] = ("hull", (0, PALO[1][1], PALO[1][2] - .8))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .9, tiros=TIROS if a == "attack" else (), empuje=.09); s = math.sin
    p["torre"] = (rot("z", 30 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 3 + 3 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        G = rot("z", 16 * suave(f, 0, 9) - 30 * suave(f, 15, 24) + 14 * suave(f, 60, 71)); p["torre"] = (G, (0, 0, 0)); p["canon"] = (rot("x", 3 * (suave(f, 0, 9) - suave(f, 60, 71))), (0, -.7 * max(golpe(f, c, 1.2, 9) for c in TIROS), 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); OR.pose(p, a, t)
    return p
