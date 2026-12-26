"""Mecanizado de la NRE, el Testudo. La testudo era la formación que cerraba el paso a las flechas encimando una pieza sobre otra: esto es lo mismo con acero. Todo el casco va cubierto por
chapas curvas trabadas como tejas, separadas un palmo del blindaje de abajo; a la que revienta la cambian a mano y sigue. Cañón de 40 mm en una torreta sin dotación, cuatro misiles y un portal atrás."""
from nre_tierra import *
from efe_estilo import Salva, misil

VISTAS = {"tres_cuartos": ((-36, 52, 21), (0, .2, 4.4), 90), "arriba": ((-26, 34, 50), (0, 0, 3), 78), "costado": ((62, 6, 10), (0, 0, 4.6), 90), "atras": ((36, -46, 24), (0, 0, 4), 86), "frente": ((-14, 60, 12), (0, .6, 4.6), 90)}
R = 1.08
RUEDAS = tuple(7.0 - 2.62 * i for i in range(6))
OR = Cadena([(-9.0, 2.35, 1.0), (9.1, 2.3, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=66, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.35)
TORRE, CANON, LARGO = (0, -2.2, 8.08), (0, 2.1, .95), 8.4
LP, INC, XP, YP, ZP = 3.6, 6., 2.55, -.6, 1.2
Y0, Y1, N = 5.6, -8.6, 5


def _h(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .86, z0), (w, z0 + .14 * h), (w, z0 + .5 * h), (w * .8, z0 + .87 * h), (w * .42, z1), (0, z1)]


SEC = [(10.9, _h(4.35, 3.0, 4.35)), (8.7, _h(5.1, 3.35, 6.3)), (Y0, _h(5.3, 3.5, 7.95)), (Y1, _h(5.3, 3.5, 7.95)), (-10.5, _h(4.95, 3.7, 7.1))]


def _t(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .8, z0), (w, z0 + .3 * h), (w * .7, z0 + .88 * h), (w * .3, z1), (0, z1)]


STO = [(2.7, _t(.9, .4, 1.4)), (1.5, _t(1.75, .15, 1.7)), (-1.6, _t(1.8, .15, 1.8)), (-2.9, _t(1.2, .5, 1.55))]


def casco(o):
    o.en("casco", "hull")
    # faldón: chapas curvas corridas medio paso respecto de las de arriba
    ys = [9.0, 6.6, 4.18, 1.34, -1.5, -4.34, -7.18, -10.4]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        chapa_curva(o, 5.42, a - .04, b + .04, 1.75, 3.75, ("arena2", "arena")[i % 2], sale=.05)
    lamina(o, [(3.5, 9.3, 3.4), (5.2, 9.3, 3.4), (5.2, 10.5, 2.85), (3.5, 10.5, 2.85)], (0, .5, 1), "arena_o", e=.1); o.caja((4.35, 10.52, 2.5), (1.65, .06, .75), "goma"); o.caja((4.3, -.3, 3.42), (1.9, 20.0, .12), "negro2")
    ancla_remolque(o, (2.2, 11.2, 2.0), 1.)
    F = Cara(o, (4.0, -10.62, 4.6), X, Z); F.panel(0, 0, 1.3, 1.1, "arena_o", .14); F.caja(.2, .2, .5, .3, .1, "roja", .1, .02); F.caja(.2, -.2, .5, .3, .1, "ambar", .1, .02); o.caja((4.4, -10.5, 2.75), (1.7, .06, .95), "goma")



def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (0, 0)); k0 = len(o.partes); P.modelar("arena_o")
    for q in o.partes[k0:]:
        q["f"] = partir(q["v"], q["f"])
    espejar(o, k0); o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.4, z0), (3.3, z0 + .6), (3.3, 3.8), (-3.3, 3.8), (-3.3, z0 + .6), (-2.4, z0), (0, z0))] for y, z0 in ((10.9, 2.4), (9.4, 1.4), (7.0, 1.2), (-9.4, 1.2), (-10.6, 2.0))], "negro2")
    M = P.B[2]; L = (Y0 - Y1) / N; enteras = [Y0 - L * i for i in range(N + 1)]; corridas = [Y0, *[Y0 - L * (i + .5) for i in range(N)], Y1]
    # la caparazón, de abajo hacia arriba: cada hilera monta sobre la anterior y va corrida medio paso
    for i, (a, b) in enumerate(zip(enteras, enteras[1:])):
        F = banda(o, P, a, b, M[2], ("arena", "arena2")[i % 2], .03, .17, b1=M[3])
        if i == 2:
            [capital(F(0, s), 0, .0, "TESTVDO", .5, "marca", .012) for s in (1, -1)]
    for i, (a, b) in enumerate(zip(corridas, corridas[1:])):
        F = banda(o, P, a, b, M[3] - .018, ("arena2", "arena", "arena_c", "arena", "arena2", "arena")[i], .12, .27, b1=M[4])
        if i == 2:
            [capital(F(0, s), 0, 0, "XII", .7, "marca_o", .012) for s in (1, -1)]
    for i, (a, b) in enumerate(zip(enteras, enteras[1:])):
        banda(o, P, a, b, M[4] - .018, ("arena_o", "arena", "arena_o", "arena_o", "arena2")[i], .3, .42, b1=1.)
    # frente: travertino abajo, y arriba la chapa con las rendijas
    banda(o, P, 10.8, 8.75, M[2], "arena_c", .03, .2); banda(o, P, 8.65, 5.7, M[2], "arena", .04, .22)
    a, b = P(8.4, 1., .1), P(6.0, 1., .24); T = Cara(o, (a + b) / 2, -X, b - a)
    for s in (1, -1):
        T.placa(s * 1.0, .1, 1.7, 1.15, "arena_o", .1, .16); U = T.sobre(.1); U.placa(s * 1.0, -.08, 1.35, .42, "vidrio", .04, .08); U.caja(s * 1.0, .4, 1.6, .32, .12, "arena2", 0, .03)
    a, b = P(10.6, 1., .1), P(9.0, 1., .24); insignia(Cara(o, (a + b) / 2 + V([0, 0, .03]), -X, b - a), 0, 0, .62)
    F = Cara(o, (0, 11.0, 3.35), -X, Z); F.rejilla(0, 0, 3.4, .7, 7, vert=True); [F.cil(s * u, .02, .22, .12, "luz", 0, 12) for s in (1, -1) for u in (2.15, 2.65)]; [F.cil(s * u, .02, .27, .08, "grafito", 0, 12) for s in (1, -1) for u in (2.15, 2.65)]; o.caja((0, 11.1, 2.5), (5.6, .5, .5), "arena_o", b=.1); o.caja((0, 11.37, 2.5), (1.5, .1, .36), "canto", b=.02)
    # techo: motor adelante a un lado, escotillas de la tropa atrás
    z = 8.4; T = Cara(o, (0, 0, z), X, Y); T.placa(0, 3.6, 3.2, 2.3, "grafito", .08, .2, k=-.06); T.rejilla(0, 3.6, 2.9, 2.0, 7); T.placa(0, -6.75, 3.6, 2.4, "arena_o", .14, .3, k=-.06); [T.sobre(.08).escotilla(s * .9, -6.75, .72, "arena_o", 0) for s in (1, -1)]
    o.cil((0, TORRE[1], 8.3), 2.05, .3, "grafito", "z", 28); o.cil((0, TORRE[1], 8.38), 2.16, .12, "canto", "z", 28); antena_l(o, (-1.9, -8.2, 8.0), 5.0); antena_l(o, (1.9, -8.2, 8.0), 3.4)
    # popa: el portal con su rampa
    o.caja((0, -10.35, 4.3), (5.0, .9, 4.5), "arena_o", b=.08); F = Cara(o, (0, -10.82, 2.15), X, Z); o.malla([F(u, v, .04) for u, v in ((-1.75, 0), (1.75, 0), (1.75, 3.6), (-1.75, 3.6))], [(0, 1, 2, 3)], "arena"); vano(o, F(0, 0), F.ux, F.uy, camino(1.5, 1.85, 2.1, 3.9, k=8), .22, "arena_c", "negro2", canto=True)
    F.caja(0, 1.6, .06, 3.2, .04, "hueco", .04); [F.caja(s * .74, v, 1.3, .12, .06, "arena_o", .04, .02) for s in (1, -1) for v in (.6, 1.6)]; [F.manija(s * .3, 1.1, .5, 90) for s in (1, -1)]; [F.ventana(s * .64, 2.3, .55, .4, .08, "arena_o") for s in (1, -1)]
    o.caja((0, -11.0, 1.95), (3.8, .5, .14), "grafito", b=.03)
    for s in (1, -1):
        o.mover(mat(rot("z", 180), (s * 2.6, -10.7, 1.9))); ancla_remolque(o, (0, 0, 0), .9); o.volver()


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0); o.cil((0, 0, .3), 1.75, .3, "negro2", "z", 24)
    for i, (a, b) in enumerate(((2.55, 1.5), (1.5, -.05), (-.05, -1.6))):
        banda(o, P, a, b, .3, ("arena", "arena_c", "arena")[i], .04, .2)
    visor(o, (.75, .5, 1.75), .95, "arena_o"); T = Cara(o, (0, -1.9, 1.86), X, Y); T.escotilla(-.5, .2, .5, "arena_o", 0)
    for s in (1, -1):
        lanzahumo(o, P(1.0, .4, .16) * V([s, 1, 1]), -55 * s, 3, False, .75); o.caja((s * 1.9, YP, ZP - .1), (.9, 1.0, .5), "grafito", b=.06); o.mover(mat(rot("x", INC), (s * XP, YP, ZP)))
        for d in (.32, -.32):
            o.torno((s * .0, 0, d), [(.24, -LP * .5), (.3, -LP * .5), (.3, LP * .38), (.24, LP * .38)], "arena_o", "y", 12, tapas=False); o.torno((0, 0, d), [(.24, -LP * .5 + .1), (.24, LP * .38)][::-1], "hueco", "y", 12, tapas=False); o.cil((0, -LP * .5 + .08, d), .24, .03, "hueco", "y", 12)
        [o.caja((0, y, 0), (.74, .16, 1.36), m, b=.05) for y, m in ((-1.4, "grafito"), (-.1, "arena"), (1.15, "grafito"))]; o.volver()


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.2, -.6), (.58, -.45), (.7, 0), (.58, .55), (.36, .8)], "arena_o", "y", 16); o.caja((.58, .7, .05), (.3, .7, .3), "grafito", b=.05); o.cil((.58, 1.08, .05), .11, .05, "lente", "y", 10)
    flejes(o, .7, 2.4, 3, .32, .25, ("arena_o", "arena")); o.torno((0, 3.0, 0), [(.16, 0), (.13, LARGO - 4.1)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.36, .16)


def _pos(s, d):
    return tuple(V(TORRE) + V([s * XP, YP, ZP]) + rot("x", INC) @ V([0, .1, d]))


SAL = Salva([("A", _pos(1, .32), INC, 0, 6, None, "x", 0), ("B", _pos(-1, .32), INC, 0, 15, None, "x", 0), ("C", _pos(1, -.32), INC, 0, 24, None, "x", 0), ("D", _pos(-1, -.32), INC, 0, 33, None, "x", 0)], rumbo_final=-3., vuelo=24, v0=.7, v1=3.8, fijo=True, giro=(8, 22), adentro=.8 * LP, padre="torre")
RAF = (42, 45, 48, 51, 58, 61, 64)
ESCAPES = ()
DISPAROS = tuple(sorted(list(SAL.disparos()) + [(c, "muzzle_canon") for c in RAF]))


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); OR.modelar(o, "canto", "arena_o"); T = V(TORRE); misil(o, LP, .2, aletas=False, adentro=True)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; SAL.colocar(o)
    return o


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0])))}
    SAL.huesos(H); OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, tiros=(), empuje=0); s = math.sin
    p["torre"] = (rot("z", 16 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 1.2 - .8 * s(w)) if a == "move" else I3, (0, 0, 0)); SAL.pose(p, a, f)
    if a == "attack":
        p["canon"] = (rot("x", 1.5 * suave(f, 36, 41) - 1.5 * suave(f, 65, 71)), (0, rafaga(f, RAF, .35), 0)); p["hull"] = (I3, (0, rafaga(f, RAF, .05), 0))
    OR.pose(p, a, t)
    return p
