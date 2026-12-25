"""Tanque ligero de la República Última, el Relámpago: en vez de cañón lleva una bobina acostada. Un láser le abre el camino en el aire y la descarga lo sigue: quema motores,
radios y drones a la vez. Los condensadores van atrás, en dos hileras de silos chicos. Es bajo, anda rápido y se esconde detrás de los búnkeres mientras carga."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 2.2, 2.8), 78), "arriba": ((-26, 34, 50), (0, 1.4, 2.2), 76), "costado": ((62, 8, 10), (0, 1.6, 3.0), 84), "atras": ((34, -48, 24), (0, -.6, 2.8), 82)}
R = 1.08
RU = tuple(5.2 - 2.55 * i for i in range(5))
OR = Cadena([(-7.6, 2.05, .9), (7.6, 2.0, .85), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=58, ancho=1.5, ruedas=RU, R=R, XO=3.5)
_m = ((2.6, 2.7), (4.2, 2.75), (4.35, 3.05), (3.7, 3.95), (2.6, 4.15))
SEC = [(9.6, ((2.0, 2.1), (4.0, 2.2), (4.1, 2.45), (3.8, 2.65), (2.4, 2.75))), (4.4, _m), (1.2, _m), (-2.0, _m), (-5.2, _m), (-8.8, ((2.5, 2.75), (4.1, 2.8), (4.2, 3.05), (3.7, 3.65), (2.6, 3.8)))]
TORRE, ARMA = (0, .1, 4.2), (0, 1.9, 1.25)
RT, LB = 2.55, 5.8


def casco(o):
    rd = random.Random(12); o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], "arena", e=.15, ch=.06, junta=.02); f = lambda i, j, k=.15: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i in range(5):
        pixeles(o, f(i, 3), 4, rd, .2)
    pixeles(o, f(0, 4), 4, rd)
    for y in (4.4, 1.2, -2.0, -5.2):
        contrafuerte(o, y, ((3.9, 2.8), (4.72, 2.8), (4.68, 3.2), (3.85, 4.36), (3.4, 4.36)), .3)
    tronera(f(1, 3), 0, .1); f(2, 3).panel(0, 0, 1.9, .8, "arena_c", .1); f(3, 3).rejilla(0, 0, 2.0, .85, 7, vert=True)
    for i in range(5):                                                   # losas cortas: las ruedas quedan a la vista
        losa_en(Cara(o, (4.3, 6.1 - 3.05 * i, 2.5), Y, Z), 0, 0, 2.95, .92, "arena" if i % 2 else "arena_c", .18, rd, 1, gancho=False, corte=.1)
    farol(o, (3.2, 9.0, 3.05), .75); ancla_remolque(o, (1.5, 9.55, 1.95), .9); o.caja((3.5, 9.4, 1.85), (1.5, .06, .8), "goma"); o.caja((3.4, -8.95, 3.1), (.5, .1, .2), "roja", b=.02)
    # condensadores: silos chicos en hilera, puenteados con cobre
    for i, y in enumerate((-4.4, -5.75, -7.1)):
        z = 4.15 if y > -5.2 else 4.15 + (y + 5.2) * .097; o.torno((1.75, y, z), ondas(.56, 0, 1.5, 5, .045), "galva", "z", 16, tapas=False); o.torno((1.75, y, z), [(.61, .62), (.63, .64), (.63, .9), (.61, .92)], "trigo", "z", 16, tapas=False); o.torno((1.75, y, z + 1.5), [(.62, 0), (.62, .08), (.3, .26), (.01, .28)], "arena_o", "z", 16, tapas=False); aislador(o, (1.75, y, z + 1.76), .34, .15, 2)
    o.tubo([(1.75, -4.4, 6.26), (1.75, -5.75, 6.2), (1.75, -7.1, 6.08)], .055, "cobre", 5)


def medio(o):
    rd = random.Random(2); o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.1, z0), (2.6, z0 + .45), (2.6, 2.9), (-2.6, 2.9), (-2.6, z0 + .45), (-2.1, z0), (0, z0))] for y, z0 in ((9.5, 2.12), (8.0, 1.2), (-7.6, 1.15), (-8.8, 1.9))], "arena_o")
    F = Cara.entre(o, (2.4, 9.6, 2.75), (-2.4, 9.6, 2.75), (-2.6, 4.4, 4.15), (2.6, 4.4, 4.15), .15); F.placa(0, -.35, 3.9, 3.7, "arena_c", .1, .25); columna(o, F.q(0, -.35, .12), 1.62); peligro(o, F(0, -2.45, .02), F.ux, F.uy, 4.4, .34)
    T = Cara(o, (0, 3.75, 4.3), X, Y); [T.periscopio(u, .35, 0) for u in (-.7, 0, .7)]
    o.cil((0, TORRE[1], 4.2), RT + .25, .2, "arena_o", "z", 28, b=.04)
    # caballete con las barras que juntan las dos hileras
    o.caja((0, -5.75, 4.3), (1.9, 4.4, .3), "arena_o", b=.05); T = Cara(o, (0, -5.9, 4.45), X, Y); T.rejilla(0, 0, 1.6, 3.2, 9, m="arena_c")
    for y in (-4.4, -7.1):
        z = 6.26 if y > -5 else 6.08; o.tubo([(1.75, y, z), (.8, y, z + .32), (-.8, y, z + .32), (-1.75, y, z)], .055, "cobre", 5)
    o.cil((0, -4.4, 6.0), .06, 1.2, "cobre", "z", 6); aislador(o, (0, -4.4, 4.45), 1.0, .2, 4); o.tubo([(0, -4.4, 6.55), (0, -3.2, 6.7), (0, -2.4, 6.3)], .06, "cobre", 5)
    F = Cara(o, (0, -8.98, 3.15), X, Z); F.rejilla(0, 0, 2.2, .8, 5); [F.panel(s * 1.9, 0, 1.0, .8, "arena_c", .1) for s in (1, -1)]; o.caja((0, -8.9, 3.1), (5.2, .12, 1.4), "arena_o"); [ancla_remolque(o, (s * 1.7, -8.95, 2.2), .8) for s in (1, -1)]
    antena_l(o, (-3.2, -8.0, 3.85), 4.6)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(RT - .3, 0), (RT + .1, .08), (RT + .1, .3)], "arena_o", "z", 30, tapas=False); o.torno((0, 0, 0), ondas(RT, .3, .8, 2), "galva", "z", 34, tapas=False); o.torno((0, 0, 0), [(RT + .04, .8), (RT + .08, .82), (RT + .08, 1.24), (RT + .04, 1.26)], "trigo", "z", 30, tapas=False); o.torno((0, 0, 0), ondas(RT, 1.26, 1.76, 2), "galva", "z", 34, tapas=False)
    o.torno((0, 0, 0), [(RT + .1, 1.76), (RT + .1, 1.9), (RT - .55, 2.12), (.01, 2.2)], "arena", "z", 26, tapas=False)
    for k in range(12):
        w = 2 * math.pi * (k + .5) / 12; n = V([math.cos(w), math.sin(w), 0])
        if n[1] < .8:
            estrella(o, lambda u, v, k=0., n=n: V([0, 0, 1.03]) + n * (RT + .09 + k) + V([-n[1], n[0], 0]) * u + Z * v, (0, 0), .17, "blanco_p")
    # losas de hormigón a los lados de la boca y contrapeso atrás
    for s in (1, -1):
        F = Cara(o, (s * 1.75, 1.95, 1.0), rot("z", -s * 38) @ (-X), Z); F.placa(0, 0, 1.75, 1.7, "arena_c", .28, .2, .1); F.w, F.h = 1.4, 1.3; G = F.sobre(.38); G.w, G.h = 1.4, 1.3; pixeles(o, G, 2, random.Random(4 + s), .2)
    o.caja((0, -2.75, 1.05), (3.0, 1.3, 1.4), "arena", b=.12); F = Cara(o, (0, -3.42, 1.05), X, Z); F.panel(0, 0, 1.6, .9, "arena_o", .1); rotulo(o, F.q(0, 0, .14), "8", .6, "blanco_p")
    T = Cara(o, (-1.1, -.5, 2.2), X, Y); T.escotilla(0, 0, .68, m="arena_o", vision=4); visor(o, (1.35, .75, 2.05), .85)
    o.caja((1.2, -.95, 2.35), (.9, 1.2, .4), "arena_o", b=.07); T = Cara(o, (0, -1.9, 2.12), X, Y); T.manija(.0, 0, .5)
    lanzahumo(o, (2.35, -1.6, 1.4), -100, 3, True, .7); lanzahumo(o, (-2.35, -1.6, 1.4), 100, 3, True, .7)


def armas(o):
    """El cañón de arco. Origen en los muñones; la bobina va acostada hacia +Y, entre dos rieles con aisladores."""
    o.en("canon", "canon"); o.caja((0, .2, 0), (1.9, 1.5, 1.5), "arena_o", b=.14); o.caja((0, .95, 0), (1.6, .12, 1.25), "trigo", b=.03)
    bobina(o, (0, 1.0, 0), LB, .43, eje=Y, toro=2.0, r=.27, punta=1.0)
    for s in (1, -1):
        o.tubo([(s * .6, .9, -.62), (s * .78, 1.8, -.72), (s * .78, LB + .2, -.72)], .1, "arena_o", 7)
        for y in (2.4, 3.9, LB + .1):
            aislador(o, (s * .78, y, -.66), .42, .15, 2, V([-s * .5, 0, 1]))
    o.caja((0, 3.1, -.74), (1.5, .16, .12), "arena_o"); o.caja((0, LB + .2, -.72), (1.5, .16, .12), "arena_o")
    # el láser que abre el camino, y la ametralladora
    o.caja((0, .5, .98), (.62, 1.9, .5), "arena_c", b=.08); o.cil((0, 1.5, .98), .2, .2, "grafito", "y", 12); o.cil((0, 1.61, .98), .15, .02, "lente", "y", 12)
    o.cil((-.78, 1.4, .35), .13, 1.2, "grafito", "y", 8); o.cil((-.78, 2.5, .35), .075, 1.4, "tubo", "y", 8); o.cil((-.78, 3.2, .35), .11, .28, "tubo", "y", 8)


PUNTA = 1.0 + LB + .27 * 1.8 + 1.0
RAYOS = ("rayo_a", "rayo_b")


def construir():
    o = Obra(); casco(o); medio(o); torre(o); armas(o); OR.modelar(o, cubo="trigo", disco="arena_o"); c = V(TORRE) + V(ARMA)
    for i, h in enumerate(RAYOS):
        k = 1 if i else -1; rayo(o, h, h, [((0, 0, 0), (.9 * k, 9.5, .3)), ((0, 0, 0), (-1.4 * k, 6.2, .9)), ((.9 * k, -1.2, 0), (1.9 * k, 1.6, .7))], 21 + i, .1, 3); o.copias[h] = [(mat(None, c + Y * PUNTA), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, c), igual)]
    o.libres = {*RAYOS, "canon"}
    return o


ESCAPES = ()
TIROS_A = (4, 7, 30, 33, 36, 39, 64, 67)
DISPAROS = tuple(sorted((c, "boca_arma") for c in TIROS_A))
SALTA = {"attack": {"rayo_a": (12, 14, 16, 48, 50, 52), "rayo_b": (13, 15, 17, 49, 51, 53)}, "idle": {"rayo_a": (), "rayo_b": ()}, "move": {"rayo_a": (), "rayo_b": ()}}


def huesos():
    c = V(TORRE) + V(ARMA); H = {"hull": (None, (0, 0, 2.6)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "boca_arma": ("canon", tuple(c + V([-.78, 3.4, .35])))}
    for h in RAYOS:
        H[h] = ("canon", tuple(c + Y * PUNTA))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1); s = math.sin
    p["torre"] = (rot("z", 22 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 3 + 3 * s(w - 1.57)) if a == "idle" else rot("x", -.7 * s(w)) if a == "move" else I3, (0, 0, 0))
    if a == "attack":
        g = 14 * suave(f, 0, 10) - 30 * suave(f, 24, 44) + 16 * suave(f, 60, 71); p["torre"] = (rot("z", g), (0, 0, 0)); d = .07 * (f % 2) * any(f in c for c in SALTA[a].values()); p["canon"] = (rot("x", 3 * (suave(f, 0, 10) - suave(f, 60, 71))), (0, -d, 0))
    chispas(p, f, SALTA[a], "y"); OR.pose(p, a, t)
    return p
