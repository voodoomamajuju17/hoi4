"""Tanque medio de la República Última, el Contrafuerte: un búnker con orugas y sin torre. Llega, cava su posición con la hoja y de ahí no lo sacan. El cañón de 140 mm
asoma por el frente en una rótula; arriba, la tapa de un silo con dos ametralladoras; atrás, una bobina que baja a los drones que se le acercan."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 1.4, 3.2), 88), "arriba": ((-26, 34, 50), (0, 0, 2.6), 82), "costado": ((62, 8, 10), (0, 1.2, 3.6), 92), "atras": ((34, -48, 24), (0, -.8, 3.4), 90)}
R = 1.0
RU = tuple(7.0 - 2.4 * i for i in range(7))
OR = Cadena([(-9.3, 2.2, 1.0), (9.3, 2.3, .95), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=64, ancho=1.8, ruedas=RU, R=R, XO=4.2)
CANON, LARGO = (0, 8.1, 4.75), 12.4
TAPA, BOB = (0, -1.9, 6.12), (0, -7.3, 5.55)
SEC = [(11.0, ((3.0, 2.3), (4.8, 2.4), (4.95, 2.7), (4.6, 3.0), (2.8, 3.1))), (3.6, ((3.2, 2.95), (5.0, 3.0), (5.2, 3.4), (4.2, 5.3), (2.6, 5.75))), (.6, ((3.2, 2.95), (5.0, 3.0), (5.2, 3.4), (4.2, 5.4), (2.6, 5.9))), (-2.4, ((3.2, 2.95), (5.0, 3.0), (5.2, 3.4), (4.2, 5.4), (2.6, 5.9))),
       (-5.4, ((3.2, 2.95), (5.0, 3.0), (5.2, 3.4), (4.2, 5.4), (2.6, 5.9))), (-10.4, ((3.2, 2.95), (5.0, 3.0), (5.1, 3.3), (4.5, 4.5), (2.8, 4.85)))]
SOP = BOB[2]


def casco(o):
    rd = random.Random(3); o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], "arena", e=.2, ch=.08, junta=.02)
    f = lambda i, j, k=.2: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i in range(5):
        pixeles(o, f(i, 3), 7 if i in (0, 4) else 4, rd)
        if i:
            pixeles(o, f(i, 4), 3, rd)
    for y in (3.6, .6, -2.4, -5.4):
        contrafuerte(o, y, ((4.6, 3.1), (5.62, 3.1), (5.56, 3.7), (4.5, 5.85), (3.9, 5.85)));
    for i in (1, 2, 3):
        tronera(f(i, 3), 0, .3)
    F = f(4, 3); F.rejilla(-.6, .1, 2.4, 1.0, 8, vert=True); F = f(0, 3); F.manija(-1.5, .1, .5)
    for i in range(6):
        F = Cara(o, (5.15, 8.2 - 3.0 * i, 2.45), Y, Z); losa_en(F, 0, 0, 2.9, 1.65, "arena" if i % 2 else "arena_c", .24, rd, 2)
        o.caja((5.2, 8.2 - 3.0 * i, 1.45), (.07, 2.9, .4), "goma")
    # brazos de la hoja, faros, anclas de atrás para clavarse
    o.tubo([(4.0, 9.4, 1.6), (4.0, 12.0, 1.5)], .3, "arena_o", 8); o.cil((4.0, 9.5, 1.6), .5, .5, "grafito", "x", 12, b=.05); o.tubo([(2.4, 10.2, 2.7), (2.4, 11.2, 2.52)], .24, "arena_o", 8); o.tubo([(2.4, 11.0, 2.55), (2.4, 12.1, 2.35)], .13, "acero", 8)
    farol(o, (3.7, 9.6, 3.95), .8); o.losa([(-12.0, .7), (-11.6, .9), (-10.3, 2.6), (-10.3, 3.4), (-10.8, 3.4)], 2.6, 3.6, "arena_o", ch=.05); o.tubo([(3.1, -10.4, 4.0), (3.1, -11.2, 2.6)], .13, "acero", 7)
    o.caja((4.5, -10.55, 3.7), (.5, .1, .22), "roja", b=.02)


def medio(o):
    rd = random.Random(8); o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.6, z0), (3.2, z0 + .5), (3.2, 3.2), (-3.2, 3.2), (-3.2, z0 + .5), (-2.6, z0), (0, z0))] for y, z0 in ((10.9, 2.3), (9.6, 1.35), (-9.4, 1.25), (-10.4, 2.0))], "arena_o")
    # la hoja: dos chapas, filo y raya
    H = [(12.0, .5), (12.35, .5), (12.75, 1.2), (12.6, 2.4), (12.9, 3.1), (12.5, 3.15), (12.2, 2.4), (12.3, 1.2)]
    o.losa(H, -5.7, 5.7, "arena_o", ch=.04); o.malla([V([-5.7, y, z]) for y, z in H], [(0, 7, 6, 1), (1, 6, 3, 2), (6, 5, 4, 3)], "arena_o"); o.caja((0, 12.45, .5), (11.4, .3, .3), "acero"); peligro(o, (0, 12.93, 2.95), -X, Z, 11.2, .3)
    for x in (-3.8, 0, 3.8):
        o.caja((x, 12.7, 1.8), (.22, .16, 1.7), "arena_c", b=.03)
    # sobretecho del cañón
    o.loft([[V([x, y, z]) for x, z in ((0, 3.8), (1.95, 3.8), (1.75, h - .4), (1.35, h), (-1.35, h), (-1.75, h - .4), (-1.95, 3.8), (0, 3.8))] for y, h in ((7.9, 5.6), (6.4, 6.2), (2.6, 6.2))], "arena_c")
    T = Cara(o, (0, 4.5, 6.2), X, Y); T.placa(0, 0, 2.6, 3.2, "arena_c", .07, .25); columna(o, T.q(0, 0, .09), 1.28)
    for s in (1, -1):
        T = Cara(o, (s * 1.95, 2.75, 5.98), X, Y); T.periscopio(0, 0, 0)
    # techo: las dos hojas por donde entra la munición
    T = Cara(o, (0, 1.6, 6.08), X, Y); [T.placa(u, .1, 1.95, 2.1, "arena_c", .1, .2) for u in (-1.05, 1.05)]; [T.caja(u, .1, .16, .7, .1, "grafito", .1, .03) for u in (-.4, .4)]; T.placa(0, -.75, 3.9, .3, "trigo", .05, .0, .1)
    o.cil((0, TAPA[1], 6.1), 2.15, .22, "arena_o", "z", 28, b=.05)
    # cubierta de atrás: zócalo de la bobina, rejillas, condensadores
    Q = Cara.entre(o, (-2.7, -10.4, 4.85), (2.7, -10.4, 4.85), (2.7, -5.4, 5.9), (-2.7, -5.4, 5.9), .2)
    o.cil((0, BOB[1], SOP - .25), 1.75, .9, "arena_c", "z", 20, b=.08); o.torno((0, BOB[1], SOP - .02), [(1.77, 0), (1.8, .02), (1.8, .16), (1.6, .2)], "trigo", "z", 20, tapas=False)
    for s in (1, -1):
        for y in (-6.1, -7.3, -8.5):
            z = 5.9 + (y + 5.4) * .21; o.torno((s * 2.35, y, z), ondas(.42, 0, 1.15, 4, .04), "galva", "z", 14, tapas=False); o.cil((s * 2.35, y, z + 1.18), .44, .1, "arena_o", "z", 14, b=.03); aislador(o, (s * 2.35, y, z + 1.2), .3, .13, 2)
        o.tubo([(s * 2.35, y, 5.9 + (y + 5.4) * .21 + 1.48) for y in (-6.1, -7.3, -8.5)], .05, "cobre", 5); o.tubo([(s * 2.35, -7.3, 6.98), (s * 1.7, -7.3, 7.0), (s * 1.1, -7.3, SOP + .75)], .05, "cobre", 5)
    Q.rejilla(0, -1.85, 3.4, 1.0, 5, m="arena_c")
    o.caja((0, -10.55, 3.6), (5.6, .12, 1.7), "arena_o"); F = Cara(o, (0, -10.62, 3.7), X, Z); F.rejilla(0, .2, 2.6, .9, 5); [F.panel(s * 2.0, .2, 1.0, 1.0, "arena_c", .1) for s in (1, -1)]
    antena_l(o, (-2.9, -4.4, 5.75), 5.2)


def armas(o):
    # la rótula y el cañón, con el origen en la rótula
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.5, -.7), (.95, -.3), (1.02, .1), (.9, .45), (.55, .7)], "arena_o", "y", 20); o.torno((0, .4, 0), [(.6, 0), (.84, .05), (.72, .6), (.5, .7)], "trigo", "y", 20, tapas=False)
    camisa(o, .9, LARGO * .36, 4, .47, m=("arena", "arena_o"), r2=.42); y = LARGO * .36 + .85; o.torno((0, y, 0), [(.32, 0), (.29, LARGO - y - 1.2)], "tubo", "y", 16, tapas=False)
    y = LARGO * .5; o.torno((0, y, 0), [(.3, 0), (.52, .25), (.52, 1.5), (.3, 1.75)], "arena_c", "y", 18, tapas=False); [o.torno((0, y + d, 0), [(.4, 0), (.56, .01), (.56, .14), (.4, .15)], "canto", "y", 18, tapas=False) for d in (.3, 1.3)]
    y = LARGO - 1.3; o.torno((0, y, 0), [(.3, 0), (.46, .08), (.46, 1.2), (.4, 1.3), (.18, 1.3), (.18, .4)], "tubo", "y", 16, tapas=False); o.cil((0, y + .6, 0), .18, .04, "hueco", "y", 12)
    for d in (.3, .75):
        [o.caja((s * .43, y + d, 0), (.1, .28, .4), "hueco") for s in (1, -1)]
    # la tapa del silo
    o.en("tapa", "tapa"); o.torno((0, 0, 0), ondas(1.8, .05, .85, 3, .06), "galva", "z", 26, tapas=False); o.torno((0, 0, 0), [(1.92, .85), (1.94, .95), (1.45, 1.35), (.7, 1.6), (.01, 1.66)], "galva", "z", 26, tapas=False); o.torno((0, 0, 0), [(1.88, .62), (1.92, .64), (1.92, .84), (1.88, .86)], "trigo", "z", 26, tapas=False)
    for g in range(12):
        w = math.radians(30 * g + 15); o.tubo([(1.92 * math.cos(w), 1.92 * math.sin(w), .97), (1.45 * math.cos(w), 1.45 * math.sin(w), 1.38), (.7 * math.cos(w), .7 * math.sin(w), 1.63)], .045, "arena_o", 5)
    for g in (55, 125, 180, 235, 305):
        r = rot("z", g - 90); o.caja((0, 1.86, .35), (.75, .14, .2), "hueco", r=r); o.caja((0, 1.92, .52), (.85, .22, .06), "arena_o", r=r)
    o.cil((.0, -.35, 1.62), .5, .14, "arena_o", "z", 14, b=.04); o.caja((0, 1.85, .55), (1.35, .6, .62), "arena_o", b=.08)
    for s in (1, -1):
        o.cil((s * .36, 2.75, .55), .14, 1.5, "grafito", "y", 9); o.cil((s * .36, 3.9, .55), .085, 1.4, "tubo", "y", 8); o.cil((s * .36, 4.55, .55), .125, .3, "tubo", "y", 8)
    o.en("bobina", "hull"); bobina(o, (0, 0, 0), 3.0, .62, toro=2.1)


ZT = 3.0 + .34 * .9
RAYOS = {"chispa_a": 5, "chispa_b": 9}


def construir():
    o = Obra(); casco(o); medio(o); armas(o); OR.modelar(o, cubo="trigo", disco="arena_o")
    for h, k in RAYOS.items():
        rayo(o, h, h, corona(1.55, 3.2, 5, k), k); o.copias[h] = [(mat(None, V(BOB) + Z * ZT), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["canon"] = [(mat(None, CANON), igual)]; o.copias["tapa"] = [(mat(None, TAPA), igual)]; o.copias["bobina"] = [(mat(None, V(BOB) + Z * .1), igual)]
    o.libres = set(RAYOS)
    return o


ESCAPES = ()
TIROS = (12, 50)
TIROS_A = (4, 7, 24, 27, 30, 40, 43, 62, 65)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "boca_tapa") for c in TIROS_A]))
SALTA = {"attack": {"chispa_a": (20, 21, 23, 33, 35, 58, 60), "chispa_b": (22, 24, 34, 36, 57, 59, 61)}, "idle": {"chispa_a": (40, 42), "chispa_b": (41, 84)}, "move": {"chispa_a": (), "chispa_b": ()}}


def huesos():
    H = {"hull": (None, (0, 0, 3)), "canon": ("hull", CANON), "muzzle_canon": ("canon", tuple(V(CANON) + V([0, LARGO + .1, 0]))), "tapa": ("hull", TAPA), "boca_tapa": ("tapa", tuple(V(TAPA) + V([0, 4.75, .55])))}
    for h in RAYOS:
        H[h] = ("hull", tuple(V(BOB) + Z * ZT))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .8, tiros=TIROS if a == "attack" else (), empuje=.16); s = math.sin
    p["canon"] = (rot("z", 4 * s(w)) @ rot("x", 1.5 + 1.5 * s(w - 1.57)) if a == "idle" else rot("x", -.5 * s(w)) if a == "move" else I3, (0, 0, 0)); p["tapa"] = (rot("z", 60 * s(w)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        g = 7 * suave(f, 0, 10) - 13 * suave(f, 22, 44) + 6 * suave(f, 60, 71); q = rot("z", g) @ rot("x", 2 * (suave(f, 0, 10) - suave(f, 60, 71))); p["canon"] = (q, tuple(q @ V([0, -.9 * max(golpe(f, c, 1.1, 9) for c in TIROS), 0])))
        p["tapa"] = (rot("z", 34 * suave(f, 0, 4) - 74 * suave(f, 10, 22) + 95 * suave(f, 32, 39) - 55 * suave(f, 46, 60)), (0, 0, 0))
    chispas(p, f, SALTA[a]); OR.pose(p, a, t)
    return p
