"""Mecanizado del EFE, el Carpincho: hermano del Yaguareté, como el VCTP lo fue del TAM. Trompa alta y chata con el motor adelante, lomo que sube hacia atrás y lugar para una
escuadra entera, que baja por la rampa. Torre sin gente con dos cañones de 30 mm que tiran alternados. En el lomo viaja el Picabuey, un dron de cuatro rotores que despega
de su plato, mira qué hay detrás del monte y vuelve: como el pájaro que anda arriba del carpincho."""
from efe_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-36, 52, 20), (0, .4, 3.2), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 10), (0, .5, 3.6), 95), "atras": ((36, -46, 24), (0, 0, 3.2), 90), "frente": ((-14, 60, 9), (0, .8, 3.2), 95)}
R = 1.0
RUEDAS = tuple(6.7 - 2.5 * i for i in range(6))
OR = Cadena([(-8.6, 2.2, 1.0), (8.85, 2.25, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=62, ancho=1.7, ruedas=RUEDAS, R=R, XO=4.2)
TORRE, CANON, LARGO = (0, 2.3, 6.2), (0, 2.1, .95), 8.2
PLATO = V([0, -7.3, 7.04])
XC = .44


def _casco(w, z0, z1):
    return [(0, z0), (w * .7, z0), (w, z0), (w + .05, z0 + .3), (w - .1, z1 - 1.25), (w - .5, z1 - .3), (w - 1.35, z1), (0, z1 + .14)]


SEC = [(10.95, _casco(3.6, 2.75, 3.75)), (10.55, _casco(4.7, 2.7, 4.3)), (9.0, _casco(5.2, 2.8, 5.0)), (6.2, _casco(5.3, 2.95, 5.75)), (2.5, _casco(5.32, 3.05, 6.1)), (-1.3, _casco(5.32, 3.05, 6.15)), (-2.9, _casco(5.32, 3.05, 6.85)), (-9.7, _casco(5.25, 3.05, 6.95)), (-10.6, _casco(5.1, 3.12, 6.7))]


def _torre(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .62, z0), (w * .95, z0 + .1 * h), (w, z0 + .36 * h), (w * .88, z0 + .7 * h), (w * .56, z0 + .95 * h), (w * .2, z1), (0, z1)]


STO = [(2.75, _torre(1.35, .3, 1.35)), (2.2, _torre(2.0, .15, 1.6)), (.9, _torre(2.55, .08, 1.85)), (-1.2, _torre(2.65, .08, 1.95)), (-2.7, _torre(2.25, .2, 1.8)), (-3.2, _torre(1.8, .38, 1.6))]


def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (2, 2)); P.modelar("arena"); labio(o, P, 9.0)
    faldon(o, 5.4, [9.5, 7.4, 5.2, 3.0, .8, -1.4, -3.6, -5.8, -8.0, -9.8], 1.6, 3.55, caida=.12)
    o.caja((5.42, -.15, 3.62), (.16, 19.2, .1), "grafito", b=.03); o.caja((4.2, 9.75, 2.4), (1.6, .06, .9), "goma")
    # hombro de escamas grandes; atrás queda liso para el laurel y el nombre
    ys = [8.7, 6.4, 4.1, 1.8, -.5, -2.8]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        P.escama(a, b - .5, P.alto(a, 3.95), P.alto(a, 5.35 if i else 4.75), ("escama", "escama_o")[i % 2], .05, .2, .22)
    laurel_q(o, P.q(-4.25, P.alto(-4.25, 4.85), 1, .02), .66)
    F = P.cara(-9.35, P.alto(-9.35, 4.85)); F.rejilla(0, 0, 1.2, 1.3, 6)
    faro(o, (3.75, 10.45, 4.35), .85); o.tubo([(3.2, 10.3, 4.2), (3.2, 10.78, 4.66), (4.3, 10.78, 4.66), (4.3, 10.3, 4.1)], .05, "grafito", 5); ancla_remolque(o, (2.35, 10.2, 2.3), 1.)
    P.tapa(-3.6, -8.6, P.alto(-5, 6.1), P.alto(-5, 6.55), "arena_o")
    # popa: cajones a los costados de la rampa, luces y goma
    F = Cara(o, (4.05, -10.62, 4.85), X, Z); F.panel(0, .2, 1.5, 2.3, "arena_o", .2); F.cierre(0, .75, .11); F.cierre(0, -.5, .11); F.manija(0, .1, .6)
    F.caja(.25, -1.22, .5, .22, .1, "roja", 0, .02); F.caja(-.3, -1.22, .3, .22, .1, "ambar", 0, .02); o.caja((4.2, -10.4, 2.62), (1.6, .06, .9), "goma"); ancla_remolque(o, (2.7, -10.2, 2.3), 1.)


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (2, 2))
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.6, z0), (3.2, z0 + .55), (3.2, 3.2), (-3.2, 3.2), (-3.2, z0 + .55), (-2.6, z0), (0, z0))] for y, z0 in ((10.4, 2.7), (9.0, 1.35), (-9.0, 1.25), (-10.3, 2.1))], "arena")
    # trompa de escamas, en dos hileras
    for (a, b), n, d in (((10.6, 9.1), 4, 0), ((9.45, 7.75), 5, 1)):
        for i in range(n):
            w = 1.72; x0 = (i - n / 2) * w; P.escama_x(a, b, x0 + .02, x0 + w - .02, ("escama", "escama_o")[(i + d) % 2])
    F = Cara(o, (0, 10.96, 3.28), -X, Z); F.panel(0, 0, 5.4, .74, "arena_o", .2); [F.cierre(s * 2.2, 0, .125) for s in (1, -1)]; rotulo(o, F.q(0, 0, .14), "318", .42)
    # motor a la derecha, conductor a la izquierda
    F = P.techo(6.35, 2.2); F.panel(0, 0, 3.5, 2.3, "arena_o", .3, .08); F = F.sobre(.1); F.rejilla(-.7, 0, 1.75, 1.9, 8); F.rejilla(1.0, .4, 1.2, 1.05, 5); F.cierre(1.0, -.65, 0)
    P.techo(5.9, -2.3).escotilla(0, 0, .82, vision=3); o.cil((0, TORRE[1], 6.22), 2.55, .16, "grafito", "z", 28)
    # lomo: dos escotillas largas para la escuadra
    for s in (1, -1):
        T = P.techo(-3.95, s * 1.25); T.panel(0, 0, 2.1, 2.3, "arena_c", .3, .12); T.bisagra(s * 1.1, .6, .5, 90); T.bisagra(s * 1.1, -.6, .5, 90); T = T.sobre(.155); T.manija(-s * .7, 0, .5, 90); T.cierre(-s * .7, .75, 0); T.caja(.0, 0, .9, .16, .08, "arena_o", 0, .02)
        for y in (-3.4, -4.6):
            P.techo(y, s * 2.95).periscopio(0, 0, -s * 90)
    # plato del dron
    o.cil(PLATO + V([0, 0, .06]), 2.0, .12, "grafito", "z", 28, b=.03); o.cil(PLATO + V([0, 0, .125]), 1.8, .03, "negro2", "z", 28)
    for r0, r1 in ((1.62, 1.72),):
        o.torno(tuple(PLATO + V([0, 0, .145])), [(r0, 0), (r1, 0)], "rotulo", "z", 28, tapas=False)
    for i in range(4):
        t = math.pi / 4 + i * math.pi / 2; o.caja((0, 0, 0), (.3, .5, .3), "arena_o", b=.05, r=rot("z", math.degrees(t) - 90), t=tuple(PLATO + V([1.95 * math.cos(t), 1.95 * math.sin(t), .18])))
    red(o, (-3.3, -9.0, 6.86), (2.3, .9, .6), 90); [bidon(o, (3.3, y, 6.8), g=0) for y in (-9.6, -8.5)]
    antena_l(o, (3.7, -6.2, 6.75), 4.6); antena_l(o, (-3.7, -6.2, 6.75), 3.6)
    # popa: rampa con puerta
    F = Cara(o, (0, -10.62, 4.85), X, Z); F.panel(0, .05, 6.0, 3.3, "arena", .4, .12); G = F.sobre(.155); G.puerta(0, .0, 2.4, 2.6, "arena_o", 4); [F.bisagra(s * 2.1, -1.7, .9) for s in (1, -1)]
    [G.tapa(s * 2.1, -.7, .2) for s in (1, -1)]; [G.caja(s * 2.1, .75, .8, .34, .06, "lente", 0, .04) for s in (1, -1)]; rotulo(o, G.q(-2.1, .1, .02), "318", .44)
    for s in (1, -1):
        rotulo_c(o, P.q(-6.98, P.alto(-6.98, 4.85), s, .03), "CARPINCHO", .4)


def torre_lados(o):
    o.en("torre_l", "torre"); P = Piel(o, STO, (1, 2)); P.modelar("arena")
    for j, (b0, b1, ys) in enumerate(((.41, .56, (2.1, .7, -.8)), (.55, .7, (1.7, .2, -1.3)))):
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            P.escama(a, b - .4, b0, b1, ("escama", "escama_o")[(i + j) % 2], .04 + .04 * j, .16 + .04 * j, e=.08)
    lanzahumo(o, P(-2.2, .66, .02), -66, 3, True, .75)


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (1, 2)); o.cil((0, 0, .04), 2.35, .2, "negro2", "z", 28)
    visor(o, P.techo_p(.9, 1.2, -.05), .95); visor(o, P.techo_p(.9, -1.2, -.05), .82, "arena_o")
    T = P.techo(-.5, .1); T.panel(0, 0, 1.5, 1.8, "arena_o", .2); T.manija(0, .3, .5); T.cierre(0, -.4, .125)
    canasto(o, (0, -3.55, .5), (3.0, .85, .8)); antena_l(o, P.techo_p(-2.5, .7, -.05), 3.4)
    for s in (1, -1):
        rotulo_c(o, P.q(-2.25, .5, s, .04), "318", .42)


def canon_(o):
    """Cuna de los dos cañones; origen en los muñones, hacia +Y. Los caños van aparte: retroceden de a uno."""
    o.en("canon", "canon"); k0 = len(o.partes); r = lambda w, h: [(0, -h), (w * .8, -h), (w, -h * .3), (w * .85, h * .75), (w * .5, h), (0, h)]
    Q = Piel(o, [(1.7, r(.8, .3)), (1.35, r(.95, .42)), (.2, r(1.12, .56)), (-.8, r(1.12, .56))], (1, 2)); Q.modelar("arena_o"); espejar(o, k0)
    T = Cara(o, (0, .3, .56), X, Y); T.panel(0, 0, 1.0, .9, "arena_c", .14, .06); o.cil((0, 1.75, .02), .1, .3, "lente", "y", 12)
    o.en("cano", "cano"); o.torno((0, .6, 0), [(.2, 0), (.3, .04), (.3, 1.25), (.2, 1.3)], "grafito", "y", 14, tapas=False); camisa(o, 1.85, 2.6, 2, .23, r2=.19); o.torno((0, 4.4, 0), [(.13, 0), (.11, LARGO - 5.4)], "tubo", "y", 12, tapas=False)
    y = LARGO - 1.0; o.torno((0, y, 0), [(.11, 0), (.19, .04), (.19, .9), (.15, 1.0), (.07, 1.0), (.07, .7)], "tubo", "y", 12, tapas=False); o.torno((0, y - .02, 0), [(.16, 0), (.22, .02), (.22, .12), (.16, .14)], "canto", "y", 12, tapas=False)
    for i in range(3):
        [o.caja((s * .18, y + .28 + .22 * i, 0), (.04, .11, .16), "hueco") for s in (1, -1)]
    o.cil((0, y + .72, 0), .07, .04, "hueco", "y", 8)


BRAZO = 1.02


def dron(o):
    """El Picabuey. Origen en el centro del cuerpo; apoya a z = -.42."""
    o.en("dron", "dron"); o.caja((0, .05, 0), (.72, 1.25, .34), "arena_c", b=.12); o.caja((0, -.1, .2), (.46, .7, .12), "arena_o", b=.04); o.caja((0, -.72, .02), (.4, .3, .24), "grafito", b=.05)
    o.cil((0, .55, -.2), .2, .2, "grafito", "z", 12, b=.03); o.cil((0, .72, -.24), .13, .08, "lente", "y", 12); o.tubo([(0, -.5, .2), (0, -.62, .85)], .02, "negro2", 4)
    for sx in (1, -1):
        for sy in (1, -1):
            c = V([sx * BRAZO, sy * BRAZO, .08]); o.tubo([V([sx * .25, sy * .35, .04]), c - V([0, 0, .06])], .07, "grafito", 6); o.torno(tuple(c - V([0, 0, .1])), [(.66, 0), (.72, .02), (.72, .2), (.66, .22)], "arena_o", "z", 20, tapas=False); o.torno(tuple(c - V([0, 0, .1])), [(.66, .22), (.66, 0)], "arena_o", "z", 20, tapas=False)
            o.cil(tuple(c - V([0, 0, .02])), .11, .16, "grafito", "z", 10); o.tubo([V([sx * .32, sy * .42, -.1]), V([sx * .5, sy * .5, -.42])], .04, "grafito", 5)
        o.tubo([V([sx * .5, -.75, -.42]), V([sx * .5, .75, -.42])], .045, "goma", 5)
    o.en("helice", "helice")
    for k in range(3):
        o.caja((0, .32, 0), (.13, .6, .02), "negro2", r=rot("z", 120 * k) @ rot("y", 12), t=(0, 0, 0))
    o.cil((0, 0, .02), .09, .08, "canto", "z", 8)


HELICES = {f"helice_{i}": V([sx * BRAZO, sy * BRAZO, .2]) for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))}
REPOSO = PLATO + V([0, 0, .6])


def construir():
    o = Obra()
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); dron(o); OR.modelar(o); c = V(TORRE) + V(CANON)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE); o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, c), igual)]
    o.copias["cano"] = [(mat(None, c + V([s * XC, 0, 0])), suf(n)) for s, n in ((1, "D"), (-1, "I"))]
    o.copias["dron"] = [(mat(None, REPOSO), igual)]; o.copias["helice"] = [(mat(None, REPOSO + q), lambda h, n=n: n) for n, q in HELICES.items()]
    return o


ESCAPES = ()
TIROS_D, TIROS_I = (14, 20, 26, 46, 52, 58), (17, 23, 29, 49, 55, 61)
DISPAROS = tuple(sorted([(c, "muzzle_D") for c in TIROS_D] + [(c, "muzzle_I") for c in TIROS_I]))


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "dron": ("hull", tuple(REPOSO))}
    for s, n in ((1, "D"), (-1, "I")):
        H[f"cano_{n}"] = ("canon", tuple(c + V([s * XC, 0, 0]))); H[f"muzzle_{n}"] = (f"cano_{n}", tuple(c + V([s * XC, LARGO + .1, 0])))
    for n, q in HELICES.items():
        H[n] = ("dron", tuple(REPOSO + q))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS_D if a == "attack" else (), empuje=.03)
    s, N = math.sin, ANIMS[a]; p["canon"] = (rot("x", -.8 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 14 * s(w)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 18 * suave(f, 0, 11) - 34 * suave(f, 31, 43) + 16 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 3 * (suave(f, 0, 11) - suave(f, 62, 71))), (0, 0, 0))
    for n, T in (("D", TIROS_D), ("I", TIROS_I)):
        p[f"cano_{n}"] = (I3, (0, -.45 * max(golpe(f, c, .8, 3.6) for c in T) if a == "attack" else 0, 0))
    # el dron: en reposo despega, da una mirada y vuelve al plato; en combate queda arriba hasta el final; en marcha viaja apoyado
    v = 0. if a == "move" else suave(f, 8, 30) - suave(f, 70, 92) if a == "idle" else suave(f, 2, 16) - suave(f, 56, 70)
    g = (70 * s(w) if a == "idle" else -30 * s(w)) * v; p["dron"] = (rot("z", g) @ rot("x", 5 * v * s(2 * w)), (.5 * v * s(2 * w), .6 * v * s(w), 3.6 * v))
    for i, n in enumerate(HELICES):
        p[n] = (rot("z", (1 if i % 2 else -1) * 40 * f) if a != "move" else I3, (0, 0, 0))
    OR.pose(p, a, t)
    return p
