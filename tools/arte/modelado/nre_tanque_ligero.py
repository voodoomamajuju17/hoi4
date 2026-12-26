"""Tanque ligero de la NRE, el Vélite. Los vélites salían adelante de la línea, tiraban la jabalina y se volvían: esto es lo mismo con motor. Cuatro ruedas grandes por lado, la oruga
al aire y un casco bajo que arma el lomo con bandas encimadas; la torre es angosta y no lleva a nadie. A cada lado le cuelga un par de misiles, los pila, y al medio tiene un cañón de 60 mm."""
from nre_tierra import *

VISTAS = {"tres_cuartos": ((-36, 54, 20), (0, .6, 2.6), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 9), (0, .5, 3), 95), "atras": ((36, -46, 22), (0, 0, 2.6), 90), "frente": ((-14, 60, 9), (0, .6, 2.6), 95)}
R = 1.38
RUEDAS = (5.1, 1.7, -1.7, -5.1)
OR = Cadena([(-7.5, 2.5, .92), (7.4, 2.55, .88), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=54, ancho=1.45, ruedas=RUEDAS, R=R, XO=3.45)
TORRE, CANON, LARGO = (0, -1.9, 5.05), (0, 2.4, .98), 9.2
LP, INC = 3.9, 7.
PILA = {"A": (2.72, .35), "B": (-2.72, .35), "C": (2.72, -.35), "D": (-2.72, -.35)}                  # x, y alto dentro del par
YP, ZP = -.5, 1.25


def _s(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .8, z0), (w, z0 + .25 * h), (w, z0 + .6 * h), (w * .68, z0 + .95 * h), (0, z1)]


SEC = [(10.0, _s(1.75, 1.95, 2.75)), (8.6, _s(2.45, 1.55, 3.85)), (6.6, _s(2.62, 1.4, 4.7)), (3.6, _s(2.62, 1.35, 5.1)), (-5.0, _s(2.62, 1.35, 5.1)), (-7.8, _s(2.62, 1.5, 4.8)), (-9.0, _s(2.45, 2.2, 4.4))]


def _t(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .72, z0), (w, z0 + .34 * h), (w * .66, z0 + .86 * h), (w * .3, z1), (0, z1)]


STO = [(3.0, _t(.75, .5, 1.45)), (1.7, _t(1.65, .2, 1.72)), (-.4, _t(1.95, .15, 1.95)), (-2.4, _t(1.8, .25, 1.95)), (-3.5, _t(1.2, .6, 1.7))]


def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (0, 0))
    # guardabarros con cajones, goma y luces
    o.losa([(-8.75, 3.42), (6.9, 3.42), (6.5, 3.8), (2.2, 4.1), (1.7, 4.55), (-7.9, 4.55), (-8.75, 4.1)], 2.5, 4.3, "arena_o", ch=.1); o.caja((4.24, -.9, 3.42), (.24, 15.6, .12), "grafito", b=.03)
    lamina(o, [(2.75, 6.85, 3.5), (4.2, 6.85, 3.5), (4.2, 8.3, 3.05), (2.75, 8.3, 3.05)], (0, .4, 1), "arena_o", e=.08); o.caja((3.48, 8.32, 2.72), (1.4, .06, .7), "goma"); faro(o, (3.45, 6.2, 3.95), .75)
    for a, b in ((6.7, 3.6), (3.6, .5), (.5, -2.6), (-2.6, -5.7), (-5.7, -8.6)):                        # medio faldón: tapa la vuelta de arriba y deja ver las ruedas
        chapa_curva(o, 4.24, a - .05, b + .05, 2.62, 3.42, "arena2", panza=.08, caida=.05)
    T = Cara(o, (3.42, -3.1, 4.55), X, Y); [T.panel(0, v, 1.35, 2.7, "arena_o", .14) for v in (2.9, 0, -2.9)]; [T.manija(0, v, .5, 90) for v in (2.9, 0, -2.9)]
    F = Cara(o, (4.3, 0, 4.02), Y, Z); F.rejilla(-6.6, .02, 1.8, .7, 6, vert=True); F.panel(-4.2, .02, 1.9, .7, "arena_o", .12); F.cierre(-4.2, .1, .1)
    cable(o, [(2.75, 6.1, 4.02), (2.8, 5.0, 4.12), (2.8, 3.0, 4.2)])
    F = Cara(o, (2.9, -9.06, 3.9), X, Z); F.caja(0, 0, .3, .34, .1, "roja", 0, .02); F.caja(-.4, 0, .3, .34, .1, "ambar", 0, .02); o.caja((3.45, -8.75, 2.85), (1.4, .06, .8), "goma"); ancla_remolque(o, (1.35, 9.75, 1.75), .9)


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0)
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (1.9, z0), (2.5, z0 + .55), (2.5, 3.5), (-2.5, 3.5), (-2.5, z0 + .55), (-1.9, z0), (0, z0))] for y, z0 in ((6.9, 1.65), (6.2, 1.5), (-7.6, 1.45), (-8.6, 2.3))], "negro2")
    # el lomo: cinco bandas, de la nariz al aro de la torre
    Y_ = [9.95, 8.6, 6.6, 5.1, 3.6, 2.1]
    for i, (a, b) in enumerate(zip(Y_, Y_[1:])):
        banda(o, P, a, b, .44, ("arena_c", "arena", "arena2", "arena", "arena2")[i], .03, .19)
    g = lambda y, k: P(y, 1., k); F = Cara(o, (g(5.1, .03) + g(3.6, .2)) / 2 + V([0, 0, .03]), X, g(3.6, .2) - g(5.1, .03)); F.escotilla(-.9, 0, .58, "arena_o", 3); insignia(F, .85, .1, .55, .03)
    o.cil((0, TORRE[1], 5.12), 2.0, .2, "grafito", "z", 28); o.cil((0, TORRE[1], 5.12), 2.12, .1, "canto", "z", 28)
    # motor atrás
    a, b = P(-5.6, 1.), P(-8.0, 1.); T = Cara(o, (a + b) / 2, X, a - b); T.placa(0, 0, 3.7, 2.5, "arena_o", .1, .4); U = T.sobre(.1); [U.rejilla(s * .9, 0, 1.55, 2.0, 7) for s in (1, -1)]
    F = Cara(o, (0, -9.03, 3.9), X, Z); o.caja((0, -8.85, 3.3), (4.2, .4, 1.5), "arena_o", b=.05); G = Cara(o, (0, -9.07, 2.62), X, Z); [reja_arco(G, s * 1.05, 0, 1.6, 1.3, 5, "arena_o") for s in (1, -1)]
    rollo(o, (0, -8.5, 5.0), 3.4, .24)
    for F, s in zip(lados(o, (4.3, 0, 3.5), (4.3, 0, 4.54), .0), (1, -1)):
        capital(F, s * -1.2, .02, "LEG·XII", .56, k=.02)
    for s in (1, -1):
        o.mover(mat(rot("z", 180), (s * 1.5, -8.95, 2.4))); ancla_remolque(o, (0, 0, 0), .9); o.volver()


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0); o.cil((0, 0, .06), 1.75, .3, "negro2", "z", 24)
    for i, (a, b) in enumerate(((2.8, 1.7), (1.7, -.4), (-.4, -1.4), (-1.4, -2.4))):
        banda(o, P, a, b, .3, ("arena_o", "arena_c", "arena_c", "arena")[i], .04, .2)
    visor(o, (.62, .7, 1.95), .92, "arena_o"); T = Cara(o, (0, -1.6, 2.1), X, Y); T.escotilla(-.05, 0, .5, "arena_o", 0); antena_l(o, (-.75, -3.1, 1.65), 4.4); canasto(o, (0, -3.95, .75), (2.0, .85, .7))
    # los pila: un par por lado, en su cuna
    for s in (1, -1):
        o.caja((s * 2.05, YP - .1, ZP - .15), (.9, 1.1, .5), "grafito", b=.06); o.cil((s * 2.3, YP - .1, ZP - .1), .34, .3, "arena_o", "x", 12, b=.04)
        o.mover(mat(rot("x", INC), (s * 2.72, YP, ZP)))
        for d in (.35, -.35):
            o.torno((0, 0, d), [(.27, -LP * .5), (.33, -LP * .5), (.33, LP * .36), (.27, LP * .36)][::1], "arena_o", "y", 12, tapas=False); o.torno((0, 0, d), [(.27, -LP * .5 + .1), (.27, LP * .36)][::-1], "hueco", "y", 12, tapas=False); o.cil((0, -LP * .5 + .08, d), .27, .03, "hueco", "y", 12)
        for y in (-1.6, -.2, 1.15):
            o.caja((0, y, 0), (.8, .16, 1.46), "arena" if y == -.2 else "grafito", b=.05)
        o.caja((0, -.2, .74), (.55, 2.6, .06), "arena_c", b=.01); o.volver()


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.2, -.6), (.62, -.45), (.74, 0), (.62, .55), (.4, .8)], "arena_o", "y", 16); o.caja((.62, .75, .05), (.3, .7, .3), "grafito", b=.05); o.cil((.62, 1.14, .05), .11, .05, "lente", "y", 10)
    flejes(o, .7, 3.0, 3, .36, .29, ("arena_o", "arena")); o.torno((0, 3.6, 0), [(.2, 0), (.16, LARGO - 4.7)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.36, .19)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); OR.modelar(o, "arena2", "arena_o"); T = V(TORRE); misil(o, LP, .22, aletas=False, adentro=True)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; SAL.colocar(o)
    return o


def _pos(n):
    x, d = PILA[n]; return tuple(V(TORRE) + V([x, YP, ZP]) + rot("x", INC) @ V([0, .12, d]))


ESCAPES = ()
from efe_estilo import Salva, misil
SAL = Salva([(n, _pos(n), INC, 0, c, None, "x", 0) for n, c in (("A", 4), ("D", 14))], rumbo_final=-3., vuelo=30, v0=.7, v1=3.6, fijo=True, giro=(8, 28), adentro=.8 * LP, padre="torre")
RAF = (34, 37, 40, 43, 54, 57, 60, 63)
DISPAROS = tuple(sorted(list(SAL.disparos()) + [(c, "muzzle_canon") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0])))}
    SAL.huesos(H); OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.3, tiros=(), empuje=0); s = math.sin
    p["torre"] = (rot("z", 14 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 1.2 - .8 * s(w)) if a == "move" else I3, (0, 0, 0)); SAL.pose(p, a, f)
    if a == "attack":
        p["canon"] = (rot("x", 1.5 * suave(f, 26, 33) - 1.5 * suave(f, 64, 71)), (0, rafaga(f, RAF, .35), 0)); p["hull"] = (I3, (0, rafaga(f, RAF, .05), 0))
    OR.pose(p, a, t, 3)
    return p
