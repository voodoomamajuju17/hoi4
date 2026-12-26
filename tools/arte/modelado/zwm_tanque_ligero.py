"""Tanque ligero del Néyed, el Dhib (Lobo). Cuatro orugas triangulares en lugar de dos largas: cada una sube y baja sola, y en la duna floja no se entierra. Va adelante, de noche y en silencio
con las baterías. Cañón automático de 57 mm y dos pares de misiles."""
from zwm_tierra import *
from efe_estilo import Salva, misil

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, .4, 3.4), 86), "arriba": ((-26, 34, 50), (0, 0, 3), 78), "costado": ((62, 6, 10), (0, .4, 3.8), 90), "atras": ((36, -46, 24), (0, 0, 3.4), 84), "frente": ((-14, 60, 12), (0, 1, 3.6), 88)}
SITIO = {"A": (0, 4.9), "P": (0, -4.7)}
OR = Cadena([(0, 3.1, .92), (2.45, .86, .67), (-2.45, .86, .67)], n=30, ancho=1.75, ruedas=(-2.45, -.85, .85), R=.58, XO=3.75)
TR = Trenes(OR, SITIO, cubo="grafito", disco="rosa2")
TORRE, CANON, LARGO = (0, .2, 5.0), (0, 2.6, .95), 8.2
LP, INC, XP, YP, ZP = 3.4, 6., 2.75, -.4, 1.35


def casco(o):
    """Mitad derecha: guardabarros de cada oruga, caños entre las dos y cajones."""
    o.en("casco", "hull")
    for y in (4.9, -4.7):
        P = [(y + 3.2, 2.75), (y + 1.7, 4.3), (y - 1.7, 4.3), (y - 3.2, 2.75)]
        for (a, za), (b, zb) in zip(P, P[1:]):
            o.chapa([V([2.75, a, za]), V([2.75, b, zb]), V([4.75, b, zb]), V([4.75, a, za])], "arena" if za == zb else "rosa2", e=.12, ch=.04, junta=.02); o.chapa([V([2.75, a, za]), V([4.75, a, za]), V([4.75, b, zb]), V([2.75, b, zb])], "negro2", e=.04, ch=0, junta=.02)
        o.losa([(y - 1.75, 3.85), (y + 1.75, 3.85), (y + 1.55, 4.28), (y - 1.55, 4.28)], 4.6, 4.76, "arena_o", ch=.03); o.cil((2.7, y, 3.1), .5, 1.2, "grafito", "x", 14, b=.05)
    F = Cara(o, (3.0, .1, 2.55), Y, Z); F.placa(0, 0, 3.6, 1.7, "arena_o", .1, .08); caneria(F, 0, 0, 3.5, 1.75, 4, .45, ("cano_a", "cano", "cano_v", "cano"))
    F = Cara(o, (3.05, .1, 3.95), Y, V([-.35, 0, 1.])); F.panel(0, 0, 3.0, .85, "arena", .1, .1); faro(o, (3.6, 8.0, 3.55), .85); o.tubo([(2.6, 7.9, 3.3), (3.6, 7.9, 3.35)], .09, "grafito", 6)
    F = Cara(o, (2.0, -8.42, 3.45), X, Z); F.caja(.0, .16, .5, .24, .1, "roja", .0, .02); F.caja(.0, -.16, .5, .24, .1, "ambar", .0, .02)


def bastidor(o):
    """El armazón triangular que lleva las ruedas de cada oruga."""
    o.en("bastidor", "carro")
    for x in (-.5, .5):
        o.losa([(-2.2, .7), (2.2, .7), (2.2, 1.1), (.5, 3.2), (-.5, 3.2), (-2.2, 1.1)], x - .09, x + .09, "arena_o", ch=.03)
    o.cil((.62, 0, 1.75), .42, .16, "rosa2", "x", 14, b=.03); o.tubo([(.68, .2, 2.1), (.68, 1.5, 1.25)], .12, "acero", 7); o.tubo([(.68, -.2, 2.1), (.68, -1.5, 1.25)], .12, "acero", 7)
    o.copias["bastidor"] = [(mat(None, (l * OR.XO, y, 0)) @ (np.eye(4) if l > 0 else ESX), suf(n)) for n, (x, y) in SITIO.items() for l in (1, -1)]


def medio(o):
    o.en("medio", "hull"); S = lambda y, z0, w, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w * .7, z0), (w, zc), (wt, z1), (-wt, z1), (-w, zc), (-w * .7, z0), (0, z0))]
    o.loft([S(8.8, 2.2, 2.2, 2.6, 2.0, 2.9), S(7.4, 1.5, 2.7, 2.7, 2.2, 3.7), S(3.4, 1.35, 3.0, 3.3, 2.4, 4.75), S(-6.4, 1.35, 3.0, 3.3, 2.5, 4.75), S(-8.3, 2.0, 2.7, 3.2, 2.3, 4.3)], "arena_o")
    a, b = V([0, 7.4, 3.72]), V([0, 3.5, 4.76]); G = Cara(o, (a + b) / 2, -X, b - a); L = np.linalg.norm(b - a); G.panel(0, 0, 4.2, L - .15, "arena", .3, .12); arabe(o, G.q(0, .55, .17), "dhib", 1.15, "cal_p")
    a, b = V([0, 8.8, 2.92]), V([0, 7.42, 3.7]); G = Cara(o, (a + b) / 2, -X, b - a); G.placa(0, 0, 3.9, 1.35, "rosa2", .12, .1); F = Cara(o, (0, 8.82, 2.55), -X, Z); F.placa(0, 0, 2.8, .5, "grafito", .1, .06); [ancla_remolque(o, (x, 8.95, 2.45), .85) for x in (-1.0, 1.0)]
    tuberia(o, [(-2.7, 8.4, 3.2), (-1.7, 9.3, 2.55), (1.7, 9.3, 2.55), (2.7, 8.4, 3.2)], .2, "cano", ((1, .06), (1, .94)))
    T = Cara(o, (0, 0, 4.77), X, Y); T.escotilla(1.3, 2.9, .5, "arena_o", 2); o.cil((0, TORRE[1], 4.85), 2.1, .26, "grafito", "z", 26, b=.04); techo_solar(o, (0, -5.3, 4.7), 4.3, 3.2, .38, 3, 2, ((2, 1),), 0, True); barjil(o, (-1.55, -7.4, 4.3), 1.1, 1.7)
    F = Cara(o, (0, -8.36, 3.45), X, Z); furjat(F, 0, 0, 3.0, 1.1, paso=.46); antena_l(o, (1.9, -7.4, 4.5), 4.8); tuberia(o, [(-2.4, -8.7, 2.3), (2.4, -8.7, 2.3)], .2, "cano_a", ((0, .04), (0, .96)))


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.9, .7, .95, .6, .4, .75, 1.55), (1.5, 1.45, 1.75, 1.2, .2, .75, 1.9), (-1.6, 1.6, 1.9, 1.35, .2, .75, 2.0), (-3.3, 1.2, 1.5, 1.1, .45, .9, 1.8)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.12, ch=.04, junta=.025); espejar(o, k0); o.cil((0, 0, .1), 1.85, .24, "negro2", "z", 24)
    for s in (1, -1):
        o.caja((s * 2.1, YP, ZP - .1), (.7, 1.1, .45), "grafito", b=.05); o.mover(mat(rot("x", INC), (s * XP, YP, ZP))); o.caja((0, 0, 0), (1.3, LP * .82, .78), "arena" if s > 0 else "rosa2", b=.06)
        for x in (.3, -.3):
            o.torno((x, 0, 0), [(.23, LP * .38), (.29, LP * .4), (.29, LP * .5), (.23, LP * .5)], "arena_o", "y", 12, tapas=False); o.torno((x, 0, 0), [(.23, LP * .5), (.23, LP * .1)], "hueco", "y", 12, tapas=False); o.cil((x, -LP * .43, 0), .23, .06, "hueco", "y", 12)
        o.volver(); lanzahumo(o, (s * 1.5, -2.7, 1.5), -110 * s, 3, False, .75)
    visor(o, (-.75, .6, 1.95), .95, "arena_o"); T = Cara(o, (0, 0, 2.05), X, Y); T.escotilla(.55, -.5, .5, "arena_o", 0); F = Cara(o, (0, -3.36, 1.25), X, Z); furjat(F, 0, 0, 1.7, .6, paso=.36)


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.2, 0), (1.2, 1.2, .95), "arena_o", b=.1); o.torno((0, .3, 0), [(.42, 0), (.38, 1.0), (.3, 1.05)], "rosa2", "y", 14, tapas=False); o.torno((0, 1.3, 0), [(.27, 0), (.24, 2.2), (.2, 2.3)], "arena_o", "y", 12, tapas=False); o.torno((0, 3.4, 0), [(.16, 0), (.13, LARGO - 4.4)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.35, .14); o.cil((.45, .45, .2), .1, .4, "tubo", "y", 8)


def _pos(s, x):
    return tuple(V(TORRE) + V([s * XP, YP, ZP]) + rot("x", INC) @ V([x, .1, 0]))


SAL = Salva([("A", _pos(1, .3), INC, 0, 14, None, "x", 0), ("B", _pos(-1, -.3), INC, 0, 24, None, "x", 0), ("C", _pos(1, -.3), INC, 0, 34, None, "x", 0), ("D", _pos(-1, .3), INC, 0, 44, None, "x", 0)], rumbo_final=-2., vuelo=16, v0=.9, v1=4.2, fijo=True, giro=(6, 15), adentro=.8 * LP, padre="torre")
RAF = (18, 21, 28, 31, 38, 41, 49, 52, 55)
ESCAPES = ()
DISPAROS = tuple(sorted(list(SAL.disparos()) + [(c, "muzzle_canon") for c in RAF]))


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); TR.modelar(o); bastidor(o); T = V(TORRE); misil(o, LP, .2, aletas=False, adentro=True)
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)]}; SAL.colocar(o); return o


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0])))}; SAL.huesos(H); TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 30, .6)], 1.2, tiros=(), empuje=0); s = math.sin; p["canon"] = (rot("x", {"idle": 4 + 4 * s(w), "move": 2, "attack": 1}[a]), (0, 0, 0)); SAL.pose(p, a, f); TR.pose(p, a, t, 2)
    if a == "move":
        for i, n in enumerate(SITIO):                                    # cada oruga cabecea por su cuenta
            p[f"carro_{n}"] = (rot("x", 4 * s(w + i * 2.2)), (0, 0, .1 + .06 * s(2 * w + i * 2)))
    if a == "attack":
        p["torre"] = (I3, (0, 0, 0)); p["canon"] = (rot("x", 1), (0, rafaga(f, RAF, .35), 0)); p["hull"] = (I3, (0, rafaga(f, RAF, .05), 0))
    return p
