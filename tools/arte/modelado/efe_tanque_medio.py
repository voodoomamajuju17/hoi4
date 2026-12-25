"""Tanque medio del EFE, el Yaguareté: heredero del TAM argentino, con el motor adelante, la torre atrás y puerta en la popa. Casco y torre son de una sola pieza de bioacero,
lisos como los viejos tanques de fundición, y encima llevan escamas encimadas que se cambian de a una. Cañón de 140 mm con camisa térmica, estación de armas a distancia
y dos cajas de interceptores contra misiles."""
from efe_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-36, 54, 20), (0, 1.6, 2.6), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 9), (0, 1.5, 3), 95), "atras": ((36, -46, 22), (0, 0, 2.6), 90), "frente": ((-14, 60, 7), (0, 1.6, 2.6), 95)}
R = 1.0
RUEDAS = tuple(7.3 - 2.36 * i for i in range(7))
OR = Cadena([(-9.45, 2.25, 1.02), (9.35, 2.2, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=70, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.35)
TORRE, CANON = (0, -1.7, 4.98), (0, 3.1, 1.12)
ARMA, LARGO = (-1.75, -1.1, 2.42), 16.2


def _casco(w, z0, z1):
    return [(0, z0), (w * .7, z0), (w, z0), (w + .04, z0 + .3), (w - .22, z1 - .38), (w - .95, z1), (w * .4, z1 + .1), (0, z1 + .12)]


SEC = [(11.5, _casco(3.5, 2.8, 3.05)), (10.8, _casco(4.95, 2.85, 3.32)), (7.6, _casco(5.42, 3.0, 4.1)), (4.4, _casco(5.46, 3.05, 4.72)), (1.6, _casco(5.46, 3.05, 4.92)), (-6, _casco(5.46, 3.05, 4.95)), (-10.3, _casco(5.4, 3.05, 4.9)), (-11.1, _casco(5.3, 3.12, 4.75))]


def _torre(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .62, z0), (w * .95, z0 + .1 * h), (w, z0 + .36 * h), (w * .88, z0 + .7 * h), (w * .56, z0 + .95 * h), (w * .2, z1), (0, z1)]


STO = [(3.95, _torre(1.5, .42, 1.55)), (3.3, _torre(2.5, .2, 1.85)), (1.9, _torre(3.55, .1, 2.25)), (-.2, _torre(4.05, .1, 2.5)), (-2.6, _torre(3.95, .12, 2.6)), (-4.6, _torre(3.25, .4, 2.52)), (-5.9, _torre(2.5, .7, 2.3)), (-6.4, _torre(2.1, .85, 2.1))]


def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (2, 2)); P.modelar("arena"); labio(o, P, 9.0)
    faldon(o, 5.5, [9.95, 8.05, 5.8, 3.55, 1.3, -.95, -3.2, -5.45, -7.7, -10.2], 1.62, 3.5, caida=.12)
    o.caja((5.53, -.1, 3.56), (.16, 20.2, .1), "grafito", b=.03); o.caja((4.35, 10.35, 2.5), (1.7, .06, .9), "goma")
    # costado alto: cajones, manijas y el cable de remolque
    for y0, y1 in ((8.2, 6.3), (-3.2, -5.9), (-6.3, -9.0)):
        P.tapa(y0, y1, .575, .665, "arena")
    F = P.cara(4.1, .62); F.rejilla(0, 0, 3.0, .72, 9, vert=True)
    o.tubo([(5.36, 1.9, 4.2), (5.42, .9, 3.96), (5.42, -.6, 3.92), (5.42, -2.0, 3.96), (5.36, -2.8, 4.2)], .055, "acero", 6)
    faro(o, (3.95, 10.3, 3.72), .8); o.tubo([(3.4, 10.1, 3.6), (3.4, 10.62, 4.02), (4.5, 10.62, 4.02), (4.5, 10.1, 3.5)], .05, "grafito", 5); ancla_remolque(o, (2.35, 10.55, 2.35), 1.)
    # popa: luces, cajas y goma
    F = Cara(o, (3.75, -11.12, 3.95), X, Z); F.panel(0, .1, 2.2, 1.1, "arena_o", .14); F.cierre(-.6, .1, .11); F.cierre(.6, .1, .11); F.caja(1.0, -.62, .5, .2, .1, "roja", 0, .02); o.caja((4.35, -11.05, 2.62), (1.7, .06, .9), "goma")
    ancla_remolque(o, (2.6, -10.7, 2.3), 1.)


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (2, 2))
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.7, z0), (3.3, z0 + .55), (3.3, 3.2), (-3.3, 3.2), (-3.3, z0 + .55), (-2.7, z0), (0, z0))] for y, z0 in ((10.85, 2.78), (9.4, 1.35), (-9.7, 1.25), (-10.95, 2.1))], "arena")
    # frente de escamas
    for (a, b), n, d in (((10.75, 8.75), 4, 0), ((9.15, 7.2), 5, 1)):
        for i in range(n):
            w = 1.72; x0 = (i - n / 2) * w; P.escama_x(a, b, x0 + .02, x0 + w - .02, ("escama", "escama_o")[(i + d) % 2])
    # motor adelante a la derecha, conductor a la izquierda
    F = P.techo(5.3, 2.35); F.panel(0, 0, 4.0, 2.7, "arena_o", .3, .08); F = F.sobre(.1); F.rejilla(-.85, 0, 1.85, 2.2, 9); F.rejilla(1.05, .5, 1.45, 1.2, 5); F.cierre(1.05, -.75, 0); F.manija(.2, -1.12, .5)
    F = P.techo(4.6, -2.3); F.escotilla(0, 0, .82, vision=3); P.techo(6.3, -2.3).placa(0, 0, 2.6, .12, "arena_o", .2)
    T = P.techo(2.9, 0); T.fila(-1.0, 0, 1.0, 0, 5)
    o.cil((0, TORRE[1], 5.02), 3.5, .16, "grafito", "z", 32)
    # cubierta de atrás
    red(o, (-2.6, -9.6, 4.98), (3.2, 1.3, .66), 4); T = P.techo(-9.5, 2.5); T.panel(0, 0, 3.0, 1.9, "arena_c", .2); T.manija(-.8, 0, .5, 90); T.manija(.8, 0, .5, 90); T.tapa(0, 0, .3)
    antena_l(o, (4.4, -10.3, 4.85), 5.0); bidon(o, (.35, -10.0, 5.05), g=90); bidon(o, (.35, -9.35, 5.05), g=90)
    # popa: la puerta del TAM
    F = Cara(o, (0, -11.13, 3.72), X, Z); F.puerta(0, .1, 2.6, 1.75, n=4); F = Cara(o, (0, -10.35, 2.0), X, V([0, .55, 1])); F.panel(0, .1, 3.4, .9, "arena_o", .2); F.caja(0, .62, 2.2, .1, .5, "grafito", 0, .02)
    rotulo(o, Cara.entre(o, (2.7, 9.4, 1.35), (-2.7, 9.4, 1.35), (-2.7, 10.85, 2.78), (2.7, 10.85, 2.78)).q(0, .1, .02), "YAGUARETÉ", .42)


def torre_lados(o):
    """Media torre: se copia espejada."""
    o.en("torre_l", "torre"); P = Piel(o, STO, (1, 2)); P.modelar("arena")
    F = ((.405, .535, (3.15, 1.35, -.45, -2.2)), (.525, .655, (2.75, .95, -.85, -2.6)), (.645, .775, (2.35, .55, -1.25)))
    for j, (b0, b1, ys) in enumerate(F):
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            P.escama(a, b - .5, b0, b1, ("escama", "escama_o")[(i + j) % 2], .05 + .05 * j, .2 + .05 * j)
    laurel_q(o, P.q(-3.75, .5, 1, .02), .62)
    lanzahumo(o, P(-2.55, .72, .02), -66, 4, True, .8)
    P.cara(-5.1, .52).panel(0, 0, .9, .9, "antena", .1, .08)


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (1, 2))
    o.cil((0, 0, .06), 3.3, .3, "negro2", "z", 30)
    for s in (1, -1):
        rotulo(o, P.q(-3.75, .655, s, .03), "214", .5)
    T = P.techo(-2.0, 1.55); T.escotilla(0, 0, .8, vision=4); T = P.techo(-3.9, -.1); T.panel(0, 0, 2.2, 1.3, "arena_o", .2); T.manija(0, 0, .6); T.fila(-.8, .45, .8, .45, 5, .12)
    visor(o, P.techo_p(.55, 1.35, -.05), 1.05); T = P.techo(1.75, -.95); T.caja(0, 0, 1.0, 1.0, .42, "arena_o", -.05, .1); T.caja(0, .5, .74, .04, .24, "lente", .06)
    # interceptores: dos cajas de cuatro bocas mirando afuera
    for s in (1, -1):
        p = P.techo_p(-4.7, s * 1.9, 0); o.mover(mat(rot("z", -s * 62) @ rot("x", 12), p + V([0, 0, .1]))); o.cil((0, 0, 0), .5, .26, "grafito", "z", 14); tubos(o, (0, 0, .28), .15, 1.0, 3, 1, "arena_o", tapa="negro2"); o.volver()
    canasto(o, (0, -6.75, .95), (3.9, 1.0, .9)); rollo(o, (0, -6.7, 2.02), 3.2, .26); antena_l(o, P.techo_p(-5.4, -1.2, -.05), 4.4)


def canon_(o):
    """Origen en los muñones, hacia +Y."""
    o.en("canon", "canon")
    Q = Piel(o, [(1.35, [(0, -.42), (.38, -.42), (.52, 0), (.38, .42), (0, .42)]), (1.0, [(0, -.6), (.62, -.6), (.84, 0), (.62, .6), (0, .6)]), (.1, [(0, -.72), (.8, -.72), (1.08, 0), (.8, .72), (0, .72)]), (-.9, [(0, -.72), (.8, -.72), (1.08, 0), (.8, .72), (0, .72)])], (1, 2))
    k0 = len(o.partes); Q.modelar("arena_o"); espejar(o, k0); o.torno((0, 1.2, 0), [(.4, 0), (.64, .03), (.64, .2), (.4, .24)], "canto", "y", 20, tapas=False)
    o.cil((.72, .95, .18), .11, .5, "grafito", "y", 10); o.cil((.72, 1.25, .18), .06, .5, "tubo", "y", 8)
    camisa(o, 1.35, 6.4, 4, .47, r2=.4)
    o.torno((0, 7.6, 0), [(.3, 0), (.28, LARGO - 8.4)], "tubo", "y", 16, tapas=False); o.torno((0, 8.9, 0), [(.29, 0), (.47, .3), (.47, 1.7), (.29, 2.0)], "arena_c", "y", 18, tapas=False)
    [o.torno((0, 8.9 + d, 0), [(.4, 0), (.51, .01), (.51, .1), (.4, .11)], "grafito", "y", 18, tapas=False) for d in (.36, 1.52)]
    y = LARGO - .8; o.torno((0, y, 0), [(.28, 0), (.36, .06), (.36, .74), (.3, .8), (.17, .8), (.17, .3)], "tubo", "y", 16, tapas=False); o.torno((0, y + .08, 0), [(.3, 0), (.39, .02), (.39, .16), (.3, .18)], "canto", "y", 16, tapas=False)
    o.cil((0, y + .32, 0), .17, .04, "hueco", "y", 12); o.caja((0, y + .45, .38), (.18, .36, .16), "grafito", b=.03)


def construir():
    o = Obra()
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); OR.modelar(o); estacion(o, "arma", "arma", L=3.0, r=.09, humo=False)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * .74, V(TORRE) + V(ARMA)), igual)]
    return o


ESCAPES = ()
TIROS = (18, 46)
TIROS_A = (26, 29, 32, 35, 54, 57, 60)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_arma") for c in TIROS_A]))


def huesos():
    c, a = V(TORRE) + V(CANON), V(TORRE) + V(ARMA)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 2.6, .74])))}
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS if a == "attack" else (), empuje=.14)
    s = math.sin; p["canon"] = (rot("x", -.6 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 8 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 24 * s(w + .8) - 24 * s(.8)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 14 * suave(f, 0, 11) - 26 * suave(f, 28, 39) + 12 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1.8 * (suave(f, 0, 11) - suave(f, 60, 71))), (0, -1.0 * max(golpe(f, c, 1.1, 9) for c in TIROS), 0))
        G = rot("z", -20 * suave(f, 18, 25) + 45 * suave(f, 40, 52) - 25 * suave(f, 62, 71)); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .08), 0])))
    OR.pose(p, a, t)
    return p
