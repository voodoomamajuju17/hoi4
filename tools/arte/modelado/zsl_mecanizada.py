"""Mecanizado de Nueva Seleucia, la Falange: blindado de infantería pesado, de orugas. De cada costado cuelgan seis módulos de blindaje separado que en combate se
abren hacia afuera, uno atrás del otro, para que la carga hueca reviente lejos del casco: la pared de escudos, resuelta por ingeniería. Torre deshabitada con un cañón
de cincuenta, diez celdas verticales de munición merodeadora en el techo y rampa atrás para la escuadra."""
from zsl_estilo import *

ANIMS = FASES
OR = Oruga(1.12, 5, 22, 1.75)
XO = 3.55
_m = ((2.65, 3.0), (4.35, 3.1), (4.55, 3.9), (4.0, 5.5), (3.3, 5.75))
SEC = [(10.7, ((2.1, 2.35), (3.6, 2.45), (3.9, 2.75), (3.6, 3.05), (3.0, 3.15))), (6.4, ((2.65, 3.0), (4.35, 3.1), (4.55, 3.8), (4.0, 5.05), (3.3, 5.3))), (4.4, _m), (-1.6, _m), (-7.8, _m), (-9.8, ((2.55, 3.0), (4.25, 3.1), (4.45, 3.9), (3.9, 5.25), (3.2, 5.45)))]
TORRE, CANON, ARMA = (0, 1.2, 5.8), (0, 2.6, 1.15), (0, -7.0, 5.82)
YE = [6.85 - 2.72 * i for i in range(6)]                            # los seis módulos por lado
XE, ZE, SESGO = 4.86, 4.2, 4.
ANCHO = 2.56


def escudo(o, juego, tono, sello=False):
    """Módulo de blindaje separado: cajón de tres caras colgado de dos bisagras. Origen en el eje de arriba; afuera es +X."""
    o.en(juego, "escudo")
    a, P = ANCHO / 2, [(-.12, -3.05), (.12, -3.05), (.4, -2.3), (.4, -.85), (.12, 0), (-.12, 0)]
    o.loft([[V([x, y, z]) for x, z in P + P[:1]] for y in (a, -a)], "arena_o")
    q = lambda i, y: V([P[i][0], y, P[i][1]]); C = [Cara.entre(o, q(i, -a), q(i, a), q(i + 1, a), q(i + 1, -a)) for i in (1, 2, 3)]
    C[0].placa(0, .02, ANCHO - .1, C[0].h - .08, "arena_o", .1, .12); C[2].placa(0, 0, ANCHO - .1, C[2].h - .08, "arena_o" if tono != "arena_o" else "arena", .1, .12)
    F = C[1]
    if sello:
        F.placa(0, 0, ANCHO - .1, F.h - .02, "violeta", .13, .12); ancla(o, F.q(0, 0, .14), .5, "oro_p"); F.bul([(i * 1.05, j * .55) for i in (1, -1) for j in (1, -1)], .13)
    else:
        F.placa(0, 0, ANCHO - .1, F.h - .02, tono, .13, .12); F.placa(0, 0, 1.75, .9, "arena" if tono != "arena" else "arena_c", .05, .14, .13); F.bul([(i * 1.05, j * .55) for i in (1, -1) for j in (1, -1)], .13); F.manija(0, .22, .5); F.aviso(-.35, -.12, .185, .22, .6)
    o.caja((0, 0, -3.12), (.2, ANCHO - .2, .16), "goma", b=.03)
    for d in (-.78, .78):
        o.cil((-.04, d, .0), .15, .46, "grafito", "y", 9); o.tubo([(-.1, d, -1.5), (-.55, d, -1.05)], .09, "piston", 6)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", ("arena", "arena_o", "arena_o", "arena_o", "arena_o"), ("arena", "arena", "arena_c", "arena", "arena_o"), "arena"], (None, "arena", "arena", "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    # franja alta, por arriba de los módulos
    F = f(2, 3); F.panel(1.75, .3, 2.1, .84, "arena_c", .16); F.manija(1.75, .3, .5); F.rejilla(-.95, .3, 2.6, .84, 5)
    F = f(3, 3); [F.panel(u, .3, 1.75, .84, m, .16) for u, m in ((2.0, "arena_o"), (-1.95, "arena_c"))]; F.cierre(1.45, .3, .125); F.cierre(2.55, .3, .125); F.panel(.02, .3, 1.75, .84, "arena", .16); F.caja(.02, .3, 1.0, .26, .05, "lente", .125, .03); F.caja(.02, .47, 1.2, .07, .16, "arena_o", .125, .02)
    F = f(4, 3); F.panel(0, .3, 1.3, .8, "arena_o", .14); F.cierre(0, .3, .125)
    F = f(1, 3); F.panel(0, .2, 1.3, .8, "arena_c", .14)
    F = f(0, 3); F.panel(-.6, 0, 2.3, .7, "arena_c", .14); F.fila(-1.9, -.42, 1.6, -.42, 7)
    # ménsulas de los módulos y cilindros que los empujan
    for y in YE:
        for d in (-.78, .78):
            o.caja((4.52, y + d, ZE + .02), (.56, .3, .3), "arena_o", b=.05)
        o.tubo([(4.3, y, 3.7), (4.75, y, 3.3)], .12, "negro2", 7)
    faro(o, (2.75, 10.1, 3.5), .85); ancla_remolque(o, (1.5, 10.8, 2.2)); lanzahumo(o, (3.35, 5.7, 5.3), -40, 4, True, .85)
    o.caja((4.1, -9.88, 4.5), (.42, .1, .5), "roja", b=.02); o.caja((3.95, 6.75, 4.95), (.08, .3, .16), "ambar", b=.02)
    a, b = pt(2, 4), pt(5, 4); o.tubo([a + V([.04, 0, .04]), pt(4, 4) + V([.04, 0, .04])], .05, "grafito", 5)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.1, z0), (2.6, z0 + .5), (2.6, 3.2), (-2.6, 3.2), (-2.6, z0 + .5), (-2.1, z0), (0, z0))] for y, z0 in ((10.0, 1.95), (8.6, 1.05), (-8.7, 1.05), (-9.7, 1.7))], "negro2")
    # glacis: dos hileras de blindaje, escotilla de quien maneja y toma de aire del motor
    F = Cara.entre(o, (3.0, 10.7, 3.15), (-3.0, 10.7, 3.15), (-3.3, 6.4, 5.3), (3.3, 6.4, 5.3), .0); F.placa(0, 0, 6.2, 4.7, "arena", .06, .35)
    for u, m in ((-1.95, "arena_c"), (0, "arena"), (1.95, "arena_c")):
        F.panel(u, -1.45, 1.8, 1.3, m, .22, .16); F.sobre(.195).manija(u, -1.2, .45)
    Cara(o, F.c, -F.ux, -F.uy).escotilla(-1.65, -.6, .76, vision=3); F.rejilla(-1.35, .75, 2.7, 1.9, 7); herramientas(F.sobre(.06), -1.3, -.45, 2.5)
    rotulo(o, F.q(1.65, 1.9, .07), "ΣΛ 16", .3, "rotulo_o")
    o.caja((0, 10.75, 2.35), (5.4, .5, .5), "grafito", b=.09)
    # techo: diez celdas de lanzamiento vertical detrás de la torre
    T = Cara(o, (0, 0, 5.81), X, Y); T.cil(0, TORRE[1], 2.5, .1, "grafito", -.03, 28, .02); T.placa(0, -4.15, 4.9, 2.1, "grafito", .07, .14)
    for i in range(5):
        for j in range(2):
            u, v = (i - 2) * .95, -4.15 + (j - .5) * .98; T.placa(u, v, .84, .86, "arena_c" if (i + j) % 2 else "arena", .12, .1, .07); T.caja(u, v, .3, .1, .05, "grafito", .19, .015); T.bisagra(u, v + (.46 if j else -.46), .34)
    T.cil(0, ARMA[1], 1.15, .06, "arena_o", -.02, 20, .02); [T.panel(s * 2.2, -6.75, 1.5, 1.6, "arena_o", .2) for s in (1, -1)]; [T.manija(s * 2.2, -6.75, .5) for s in (1, -1)]; T.fila(-2.7, 4.0, 2.7, 4.0, 10)
    # popa: rampa con puerta, luces y canastos
    F = Cara(o, (0, -9.86, 3.95), X, Z); F.panel(0, .1, 4.6, 2.5, "arena", .35, .12); G = F.sobre(.155); G.puerta(0, -.05, 2.3, 1.95, "arena_o", 4); [G.caja(s * 1.75, .55, .5, .3, .08, "lente", 0, .04) for s in (1, -1)]; [G.tapa(s * 1.75, -.55, .2) for s in (1, -1)]; [F.bisagra(s * 1.6, -1.25, .8) for s in (1, -1)]
    [canasto(o, (s * 3.3, -10.2, 3.0), (1.5, .75, 1.0), s > 0) for s in (1, -1)]; bidon(o, (-3.35, -10.2, 3.05), g=90)
    antena_l(o, (-2.8, -9.1, 5.55), 4.6); antena_l(o, (2.8, -9.1, 5.55), 3.4)
    for s in (1, -1):
        k = Cara(None, V([s * 4.31, -8.75, 4.8]), Y * s, V([-s * .55, 0, 1.6])); rotulo(o, k.q(0, -.46, .02), "ΣΛ 16", .28, "rotulo")


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(3.7, .8, 1.05, .8, .35, .85, 1.35), (2.0, 2.0, 2.4, 1.55, .14, .85, 2.0), (-1.4, 2.2, 2.65, 1.75, .14, .9, 2.2), (-3.0, 2.0, 2.4, 1.6, .3, .95, 2.1), (-3.6, 1.6, 1.9, 1.3, .55, 1.0, 1.85)]
    pt = coraza(o, E, "arena_o", ["arena_c", "arena", "arena", "arena_o"], ["arena_c", "arena", "arena", "arena_o"], e=.06, ch=.025, junta=.015, falda=["arena_o"] * 4)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(1, 2); F.panel(.75, 0, 1.55, 1.1, "arena_c", .18); F.manija(.75, .2, .45); F.panel(-.9, 0, 1.45, 1.1, "arena_o", .18); F.sobre(.125).rejilla(-.9, 0, 1.0, .7, 4)
    # protección activa: radar plano y tres tubos cortos
    F = f(2, 2); F.placa(.1, .1, 1.05, .8, "grafito", .1, .14); F.placa(.1, .1, .85, .6, "negro2", .03, .1, .1)
    o.mover(mat(rot("z", -62) @ rot("x", 22), (1.8, -2.75, 2.1))); [o.cil((d, .15, 0), .15, .7, "arena_o", "y", 10, b=.03) for d in (-.36, 0, .36)]; [o.cil((d, .51, 0), .11, .03, "hueco", "y", 8) for d in (-.36, 0, .36)]; o.caja((0, -.12, 0), (1.15, .22, .4), "grafito", b=.04); o.volver()
    espejar(o, k0)
    o.cil((0, 0, .08), 2.15, .18, "negro2", "z", 24)
    T = Cara(o, (0, 0, 2.23), X, Y); T.panel(-.75, -1.4, 1.2, 1.5, "arena_c", .18); T.manija(-.75, -1.4, .45); T.escotilla(.75, -1.5, .5); T.fila(-1.3, 1.0, 1.3, 1.0, 7)
    visor(o, (.95, .1, 2.18), 1.0); visor(o, (-1.45, 1.75, 1.75), .75); antena_l(o, (-1.3, -2.8, 2.05), 3.0)
    canasto(o, (0, -4.1, .6), (3.0, .9, .8))
    # cañón de cincuenta con mantelete cuadrado, ametralladora coaxil y camisa por tramos
    o.en("canon", "canon")
    o.caja((0, .55, 0), (1.5, 1.4, 1.0), "arena_o", b=.16); o.caja((0, 1.3, 0), (1.0, .35, .78), "grafito", b=.08); o.cil((.5, 1.75, .12), .075, 1.4, "tubo", "y", 8); o.cil((.5, 1.4, .12), .13, .5, "grafito", "y", 9, b=.02)
    o.torno((0, 1.4, 0), [(.33, 0), (.3, 1.3)], "grafito", "y", 14, tapas=False)
    for i in range(3):
        o.torno((0, 2.7 + 1.2 * i, 0), [(.26, 0), (.245, 1.1)], "arena_c" if i % 2 else "arena", "y", 14, tapas=False); o.cil((0, 3.85 + 1.2 * i, 0), .27, .1, "grafito", "y", 14, b=.02)
    o.torno((0, 6.3, 0), [(.18, 0), (.165, 2.3)], "tubo", "y", 12, tapas=False); o.torno((0, 8.5, 0), [(.17, 0), (.29, .1), (.29, .85), (.2, .95), (.12, .95)], "grafito", "y", 12, tapas=False); [o.caja((s * .27, 8.8 + .35 * i, 0), (.08, .16, .26), "hueco") for s in (1, -1) for i in range(2)]; o.cil((0, 9.4, 0), .13, .06, "hueco", "y", 10)


def construir():
    o = Obra()
    casco(o); medio(o); torre(o); tren(o, OR, XO)
    estacion(o, "arma", "arma", L=2.8, r=.085, humo=False)
    escudo(o, "escudo_a", "arena"); escudo(o, "escudo_c", "arena_c"); escudo(o, "escudo_v", "violeta", True)
    for j in ("a", "c", "v"):
        o.copias["escudo_" + j] = []
    for i, y in enumerate(YE):
        M = mat(rot("z", SESGO), (XE, y, ZE)); j = "v" if i == 1 else "ac"[i % 2]
        o.copias["escudo_" + j] += [(M, suf(f"D{i}")), (ESX @ M, suf(f"I{i}"))]
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * .85, ARMA), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (16, 22, 28, 42, 48, 54)
TIROS_A = (20, 24, 28, 44, 48, 52)
CELDAS = ((18, "celda_a"), (36, "celda_b"))
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_arma") for c in TIROS_A] + [(c, f"muzzle_{h}") for c, h in CELDAS]))


def huesos():
    c = V(TORRE) + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, 9.5, 0]))), "arma": ("hull", ARMA), "muzzle_arma": ("arma", tuple(V(ARMA) + V([0, 2.8, .85]))),
         "muzzle_celda_a": ("hull", (.95, -3.66, 6.1)), "muzzle_celda_b": ("hull", (-.95, -4.64, 6.1))}
    for l in "DI":
        for i, y in enumerate(YE):
            H[f"escudo_{l}{i}"] = ("hull", (lado(l) * XE, y, ZE))
    huesos_tren(H, OR, XO)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .9, tiros=TIROS if a == "attack" else (), empuje=.03)
    s = math.sin; p["canon"] = (I3, (0, 0, 0)); p["torre"] = (rot("z", 12 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 180 + 26 * s(w + 1) - 26 * s(1)) if a == "idle" else rot("z", 180) if a == "move" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 20 * suave(f, 0, 11) - 38 * suave(f, 30, 40) + 18 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2.5 * (suave(f, 0, 11) - suave(f, 60, 71))), (0, -.5 * max(golpe(f, c, 1., 5) for c in TIROS), 0))
        G = rot("z", 180 - 60 * suave(f, 0, 12) + 110 * suave(f, 32, 42) - 50 * suave(f, 58, 71)); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .1), 0])))
    for l in "DI":
        e = lado(l); B = rot("z", e * SESGO)
        for i in range(len(YE)):
            g = 15 * (suave(f, 1 + 2 * i, 9 + 2 * i) - suave(f, 50 + 2 * i, 60 + 2 * i)) if a == "attack" else .5 * s(2 * w + i * 1.1) if a == "move" else 0
            p[f"escudo_{l}{i}"] = (B @ rot("y", -e * g) @ B.T, (0, 0, 0))
    pose_tren(p, OR, a, t)
    return p
