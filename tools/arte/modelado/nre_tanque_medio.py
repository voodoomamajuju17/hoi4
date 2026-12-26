"""Tanque medio de la NRE, el Legionario. Proa en cuña como la de los barcos: dos caras de travertino que se juntan en un filo de bronce. La torre no lleva a nadie, así que es baja y larga,
y su blindaje es una lorica: bandas de acero que montan una sobre otra. Cañón de 130 mm, ametralladora a distancia, dos cajas de interceptores y el vexillum de la legión atrás."""
from nre_tierra import *

VISTAS = {"tres_cuartos": ((-36, 54, 20), (0, 1.6, 2.6), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 9), (0, 1.5, 3), 95), "atras": ((36, -46, 22), (0, 0, 2.6), 90), "frente": ((-14, 60, 9), (0, 1.6, 2.6), 95)}
R = 1.08
RUEDAS = tuple(7.0 - 2.62 * i for i in range(6))
OR = Cadena([(-9.0, 2.35, 1.0), (9.1, 2.3, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=66, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.35)
TORRE, CANON = (0, -1.2, 4.82), (0, 3.7, 1.0)
ARMA, LARGO, VEX = (1.45, -1.9, 2.2), 14.6, (-1.75, -6.9, 6.4)

PROA = [(12.0, ((.02, 2.3), (.05, 2.36), (.08, 2.6), (.05, 2.84), (.02, 2.9))), (8.3, ((2.7, 1.35), (3.36, 1.95), (3.42, 3.0), (3.2, 3.55), (.35, 4.12))), (5.6, ((2.7, 1.25), (3.36, 1.8), (3.42, 3.1), (3.3, 4.3), (.6, 4.86)))]
CUBA = [(8.7, ((3.0, 3.1), (5.0, 3.1), (5.12, 3.25), (5.05, 3.42), (3.1, 3.5))), (5.8, ((3.0, 3.05), (5.3, 3.05), (5.42, 3.55), (4.75, 4.58), (3.3, 4.76))), (-.6, ((3.0, 3.05), (5.3, 3.05), (5.42, 3.55), (4.75, 4.6), (3.3, 4.8))), (-5.6, ((3.0, 3.05), (5.3, 3.05), (5.42, 3.55), (4.75, 4.6), (3.3, 4.8))), (-10.4, ((3.0, 3.05), (5.3, 3.05), (5.42, 3.55), (4.75, 4.5), (3.3, 4.7))), (-10.9, ((2.9, 3.2), (5.0, 3.2), (5.1, 3.55), (4.5, 4.2), (3.2, 4.4)))]


def _t(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .8, z0), (w, z0 + .3 * h), (w * .74, z0 + .82 * h), (w * .3, z1), (0, z1)]


STO = [(4.5, _t(1.35, .5, 1.5)), (2.9, _t(2.9, .16, 1.86)), (.8, _t(3.55, .1, 2.12)), (-2.6, _t(3.5, .1, 2.2)), (-5.2, _t(2.75, .45, 2.12)), (-6.5, _t(2.3, .75, 1.9))]


def casco(o):
    o.en("casco", "hull")
    A = carroceria(o, CUBA, ["negro2", "arena_o", ["arena_o", "arena_o", "arena_o", "arena_o", "arena_o"], ["arena_o", "arena_o", "arena_o", "arena_o", None]], ["arena_o", None, None, None, None], e=.1, ch=.035, junta=.018)
    f = lambda i, j, k=.1: Cara.entre(o, A(i + 1, j), A(i, j), A(i, j + 1), A(i + 1, j + 1), k)
    # faldón de chapas curvas: rojas, con una más oscura cada tanto
    ys = [8.75, 6.35, 3.95, 1.55, -.85, -3.25, -5.65, -8.05, -10.5]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        chapa_curva(o, 5.42, a - .04, b + .04, 1.7, 3.44, ("arena", "arena2")[i % 3 == 1], sale=.05)
    o.caja((5.5, -.9, 3.5), (.22, 19.4, .1), "grafito", b=.03)
    # guardabarros de adelante
    lamina(o, [(3.5, 8.7, 3.36), (5.3, 8.7, 3.36), (5.3, 10.0, 2.75), (3.5, 10.0, 2.75)], (0, .5, 1), "arena_o", e=.1); o.caja((4.4, 10.02, 2.42), (1.75, .06, .75), "goma"); faro(o, (4.3, 8.95, 3.78), .85)
    # costado alto: cajones, rejilla y cable
    F = f(1, 3); [F.panel(u, 0, 2.7, .85, "arena_o", .14) for u in (-1.5, 1.5)]; [F.cierre(u, .1, .1) for u in (-1.5, 1.5)]; F = f(2, 3); F.rejilla(-.9, 0, 2.5, .8, 8, vert=True); F.panel(1.4, 0, 1.6, .85, "arena_o", .14); F.manija(1.4, 0, .5)
    cable(o, [(4.9, 5.3, 4.72), (4.55, 4.2, 4.86), (4.5, 1.0, 4.92), (4.55, -1.2, 4.9)])
    # popa: luces, grillete y goma
    F = Cara(o, (4.0, -11.02, 3.72), X, Z); F.panel(0, 0, 1.5, .8, "arena_o", .12); F.caja(.45, 0, .32, .46, .1, "roja", .1, .02); F.caja(.0, 0, .32, .46, .1, "ambar", .1, .02); o.caja((4.4, -10.95, 2.62), (1.7, .06, .9), "goma"); ancla_remolque(o, (2.1, 9.55, 2.05), 1.)
    # proa: media cuña, dos chapas de travertino a cada lado
    B = carroceria(o, PROA, ["negro2", ["arena_o", None], "arena_o", None], [None, None], base="negro2", e=.12)
    p = lambda s, t: (V([.06, 11.85, 2.88]) * (1 - t) + V([.06, 5.7, 5.0]) * t) * (1 - s) + (V([.1, 11.9, 2.75]) * (1 - t) + V([3.45, 6.2, 4.15]) * t) * s                       # la cara de la cuña: s de adentro a afuera, t de proa a popa
    for t0, t1, cortes, M in ((.04, .5, (0, 1), ("arena_c",)), (.5, .98, (0, .5, 1), ("arena_c", "arena"))):
        for s0, s1, m in zip(cortes, cortes[1:], M):
            q = [p(s0, t0), p(s0, t1), p(s1, t1), p(s1, t0)]; q = q if np.cross(q[1] - q[0], q[3] - q[0])[2] > 0 else q[::-1]; o.chapa(q, m, e=.18, junta=.03, ch=.05)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.4, z0), (3.36, z0 + .6), (3.36, 3.2), (-3.36, 3.2), (-3.36, z0 + .6), (-2.4, z0), (0, z0))] for y, z0 in ((8.4, 1.4), (7.0, 1.2), (-9.4, 1.2), (-10.8, 2.2))], "negro2")
    o.tubo([(0, 12.05, 2.6), (0, 11.95, 2.95), (0, 5.75, 5.08)], .15, "canto", 6); o.tubo([(0, 12.05, 2.7), (0, 10.4, 2.0), (0, 8.5, 1.4)], .13, "canto", 6)          # el filo de la cuña
    # techo: motor adelante no, atrás: rejillas; delante, dos escotillas de la dotación
    T = Cara(o, (0, 0, 4.78), X, Y); [T.placa(s * 1.72, 4.45, 3.2, 2.1, "arena_o", .12, .3) for s in (1, -1)]; U = T.sobre(.12); [U.escotilla(s * 1.75, 4.45, .74, "arena_o", 3) for s in (1, -1)]
    o.cil((0, TORRE[1], 4.86), 3.35, .2, "grafito", "z", 32); o.cil((0, TORRE[1], 4.86), 3.5, .1, "canto", "z", 32)
    T.placa(0, -8.2, 8.6, 4.6, "arena_o", .1, .5); U = T.sobre(.1)
    for s in (1, -1):
        U.rejilla(s * 2.35, -7.75, 3.3, 2.9, 8); U.panel(s * 2.35, -9.85, 3.3, .85, "arena_o", .14); U.manija(s * 2.35, -9.85, .6)
    U.panel(0, -7.3, 1.1, 2.0, "arena_o", .2); U.tapa(0, -9.3, .36); rollo(o, (0, -10.35, 5.1), 4.4, .28)
    # popa: tres arcos de escape y el nombre
    F = Cara(o, (0, -10.92, 2.95), X, Z); o.caja((0, -10.7, 3.7), (6.0, .4, 1.7), "arena_o", b=.05); [reja_arco(F, d * 1.75, 0, 1.6, 1.35, 5, "arena_c" if d == 0 else "arena_o") for d in (-1, 0, 1)]
    F = Cara(o, (0, -10.2, 1.95), X, V([0, -.5, 1])); [ancla_remolque_atras(o, s) for s in (1, -1)]
    G = lados(o, (5.42, 0, 3.55), (4.75, 0, 4.58), .1)
    for F, s in zip(G, (1, -1)):
        capital(F, s * -8.0, 0, "LEG·XII·FVL", .56, k=.03)

def ancla_remolque_atras(o, s):
    o.mover(mat(rot("z", 180), (s * 1.9, -10.35, 2.05))); ancla_remolque(o, (0, 0, 0)); o.volver()


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0); o.cil((0, 0, .04), 3.15, .3, "negro2", "z", 28)
    Y_ = [4.3, 2.9, 1.85, .8, -.9, -2.6, -4.0]
    for i, (a, b) in enumerate(zip(Y_, Y_[1:])):
        F = banda(o, P, a, b, .3, ("arena", "arena2", "arena", "arena_c", "arena", "arena2")[i], .04, .24)
        for s in (1, -1) if i == 3 else ():
            capital(F(2, s), 0, 0, "XII", .66, "marca_o", .012)
    # techo: ópticas, escotilla de servicio y aro del arma
    T = Cara(o, (0, 0, 2.32), X, Y); visor(o, (-1.15, .55, 2.2), 1.05, "arena_o"); T.escotilla(-1.0, -1.95, .62, "arena_o", 0); o.cil((ARMA[0], ARMA[1], 2.24), .86, .24, "grafito", "z", 20)
    for s in (1, -1):
        p = P(-4.75, .6, 0) * V([s, 1, 1]); o.mover(mat(rot("z", -s * 64) @ rot("x", 14), p + V([0, 0, .25]))); o.cil((0, -.1, -.15), .5, .3, "grafito", "z", 14); tubos(o, (0, 0, .3), .16, 1.0, 3, 2, "arena_o", tapa="negro2"); o.volver()
        lanzahumo(o, P(2.35, .42, .2) * V([s, 1, 1]), -52 * s, 4, True, .8)
    canasto(o, (0, -7.15, .85), (4.2, 1.2, .95)); antena_l(o, (1.6, -6.2, 1.9), 4.6); o.caja((0, -6.52, 1.35), (3.2, .1, .7), "arena_o", b=.02)
    o.tubo([(VEX[0], VEX[1] - .32, 1.2), (VEX[0], VEX[1] - .32, VEX[2] + .32)], .055, "canto", 6); o.torno((VEX[0], VEX[1] - .32, VEX[2] + .3), [(.05, 0), (.12, .1), (.02, .5)], "canto", "z", 8, tapas=False); o.tubo([(VEX[0], VEX[1] - .32, VEX[2]), (VEX[0], VEX[1], VEX[2])], .05, "canto", 5)


def canon_(o):
    """Origen en los muñones, hacia +Y."""
    o.en("canon", "canon"); Q = Piel(o, [(1.5, [(0, -.45), (.5, -.45), (.62, 0), (.5, .45), (0, .45)]), (.9, [(0, -.66), (.85, -.66), (1.05, 0), (.85, .66), (0, .66)]), (-.9, [(0, -.72), (1.0, -.72), (1.2, 0), (1.0, .72), (0, .72)])], (0, 0))
    k0 = len(o.partes); Q.modelar("arena_o"); espejar(o, k0); o.caja((.72, 1.1, .1), (.3, .7, .3), "grafito", b=.05); o.cil((.72, 1.6, .1), .08, .5, "tubo", "y", 8); o.caja((-.72, 1.15, .1), (.34, .6, .36), "grafito", b=.05); o.cil((-.72, 1.46, .1), .13, .04, "lente", "y", 10)
    flejes(o, 1.4, 5.4, 4, .47, .39, ("arena_o", "arena")); o.torno((0, 6.7, 0), [(.3, 0), (.27, LARGO - 8.0)], "tubo", "y", 14, tapas=False); o.torno((0, 8.4, 0), [(.28, 0), (.46, .25), (.46, 1.5), (.28, 1.75)], "arena_o", "y", 16, tapas=False); [o.torno((0, 8.4 + d, 0), [(.42, 0), (.5, .01), (.5, .1), (.42, .11)], "canto", "y", 16, tapas=False) for d in (.3, 1.3)]
    freno(o, LARGO - 1.36, .28)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); OR.modelar(o, "canto", "arena_o"); estacion(o, "arma", "arma", L=3.0, r=.09, humo=False); vexillum(o, "vexillum", 1.5, 1.7); T = V(TORRE)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * .74, T + V(ARMA)), igual)]; o.copias["vexillum"] = [(mat(None, T + V(VEX)), igual)]
    return o


ESCAPES = ()
TIROS = (18, 46)
TIROS_A = (26, 29, 32, 35, 54, 57, 60)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_arma") for c in TIROS_A]))


def huesos():
    T = V(TORRE); c, a = T + V(CANON), T + V(ARMA)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 2.6, .74]))), "vexillum": ("torre", tuple(T + V(VEX)))}
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS if a == "attack" else (), empuje=.14)
    s = math.sin; p["canon"] = (rot("x", -.6 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 8 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 24 * s(w + .8) - 24 * s(.8)) if a == "idle" else I3, (0, 0, 0)); ondear(p, w)
    if a == "attack":
        p["torre"] = (rot("z", 14 * suave(f, 0, 11) - 26 * suave(f, 28, 39) + 12 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1.8 * (suave(f, 0, 11) - suave(f, 60, 71))), (0, -1.0 * max(golpe(f, c, 1.1, 9) for c in TIROS), 0))
        G = rot("z", -20 * suave(f, 18, 25) + 45 * suave(f, 40, 52) - 25 * suave(f, 62, 71)); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .08), 0])))
    OR.pose(p, a, t)
    return p
