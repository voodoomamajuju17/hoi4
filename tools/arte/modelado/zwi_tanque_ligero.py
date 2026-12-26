"""Tanque ligero del Indostán, el Nag (Cobra). Espera echado detrás de un muro o entre la caña, con el lomo a un metro y medio del piso. Cuando hay blanco levanta la torre entera sobre un
cuello telescópico, tira por arriba y vuelve a bajar. La capucha es blindaje: chapas encimadas y separadas de la torre, que paran a los drones que caen desde arriba."""
from zwi_tierra import *
from efe_estilo import Salva, misil

VISTAS = {"tres_cuartos": ((-36, 52, 24), (0, .4, 3.6), 88), "arriba": ((-26, 34, 50), (0, 0, 3), 78), "costado": ((62, 6, 10), (0, 0, 4), 92), "atras": ((36, -46, 24), (0, 0, 3.6), 86), "alta": ((-30, 46, 12), (0, 0, 5.5), 100)}
R = .98
RUEDAS = tuple(5.6 - 2.45 * i for i in range(5))
OR = Cadena([(-6.9, 1.95, .9), (7.4, 1.9, .85), (RUEDAS[0], R + .26, R + .09), (RUEDAS[-1], R + .26, R + .09)], n=54, ancho=1.6, ruedas=RUEDAS, R=R, XO=3.7)
TORRE, CANON, LARGO = (0, -1.2, 4.55), (0, 2.5, .75), 8.6
SUBE = 4.4
LP, INC, XP, YP, ZP = 3.4, 4., 2.05, .3, .45


HY = np.linspace(-5.6, 3.4, 40)
HW = [1.05 + 2.75 * math.sin(math.pi * ((y + 5.6) / 9.0) ** .92) ** 1.25 for y in HY]


def hw(y):
    """Media manga de la capucha según y (en la torre)."""
    return float(np.interp(y, HY, HW))


def hz(x, y):
    u = x / 3.6; return 1.95 + .55 * math.sin((3.3 - y) / 8.7 * math.pi * .62) - 1.5 * abs(u) ** 1.9


def casco(o):
    o.en("casco", "hull")
    for i, (a, b) in enumerate(((7.2, 4.4), (4.4, 1.6))):
        F = Cara(o, (4.56, (a + b) / 2, 2.45), Y, Z); F.panel(0, 0, a - b - .08, 1.5, ("arena", "rosa2")[i], .12, .1); filete(F, 0, 0, a - b - .45, 1.1, .135, .05); loto(o, F.q(0, 0, .15), .46) if i else dhal(F, 0, 0, .46, .13)
    F = Cara(o, (4.48, -3.1, 2.45), Y, Z); jali(F, 0, 0, 9.1, 1.45, .12, .58, patas=False); o.caja((3.75, -.2, 3.25), (1.75, 15.9, .13), "arena_o", b=.03); lamina(o, [(2.9, 7.7, 3.28), (4.6, 7.7, 3.28), (4.6, 8.6, 2.6), (2.9, 8.6, 2.6)], (0, .7, 1), "escama", e=.1); o.caja((3.75, 8.6, 2.2), (1.6, .06, .7), "goma"); o.caja((3.75, -8.2, 2.7), (1.6, .06, 1.0), "goma")
    faro(o, (3.7, 7.6, 3.6), .85)
    for y, m in ((3.2, "violeta"), (-5.6, "arena")):
        F = Cara(o, (4.3, y, 3.75), Y, Z); o.caja((3.7, y, 3.7), (1.2, 2.4, .85), "arena_o", b=.06); F.panel(0, 0, 2.1, .62, m, .08, .05, None); filete(F, 0, 0, 1.9, .46, .05, .04)
    F = Cara(o, (3.0, -8.32, 3.35), X, Z); F.panel(0, 0, 1.0, .75, "arena_o", .1); F.caja(.18, .12, .4, .2, .1, "roja", .1, .02); F.caja(.18, -.14, .4, .2, .1, "ambar", .1, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, z0, w, z1: [V([x, y, z]) for x, z in ((0, z0), (2.1, z0), (2.75, z0 + .6), (2.75, 3.1), (w, z1), (-w, z1), (-2.75, 3.1), (-2.75, z0 + .6), (-2.1, z0), (0, z0))]
    o.loft([S(8.9, 1.6, 2.6, 3.12), S(7.7, 1.15, 2.55, 3.5), S(3.6, 1.0, 2.35, 4.3), S(-7.6, 1.0, 2.35, 4.3), S(-8.3, 1.9, 2.4, 3.9)], "arena_o")
    a, b = V([0, 7.6, 3.52]), V([0, 3.7, 4.28]); G = Cara(o, (a + b) / 2, -X, b - a); L = np.linalg.norm(b - a); G.panel(0, 0, 4.5, L - .15, "arena", .3, .1); z = .135; filete(G, 0, 0, 4.0, L - .6, z, .06); hindi(o, G.q(0, -.35, z + .012), "nag", 1.25, "cal_p", "rubia_p"); guarda(G, 0, L / 2 - .75, 3.6, .4, z)
    G = Cara(o, (0, 8.3, 3.31), -X, V([0, -1.2, .38])); G.placa(0, 0, 4.9, 1.05, "escama", .1, .1); F = Cara(o, (0, 8.92, 2.45), -X, Z); F.placa(0, 0, 4.6, 1.0, "grafito", .1, .1); [ancla_remolque(o, (x, 9.1, 2.0), .9) for x in (-1.3, 1.3)]; cadenas(o, (2.4, 9.08, 2.95), (-2.4, 9.08, 2.95), 6, .2, .5)
    T = Cara(o, (0, 0, 4.31), X, Y); T.escotilla(1.35, 2.7, .5, "arena_o", 0); o.cil((0, TORRE[1], 4.4), 1.75, .26, "grafito", "z", 26, b=.04); o.cil((0, TORRE[1], 4.54), 1.5, .04, "hueco", "z", 24); [T.rejilla(x, -5.9, 2.0, 2.6, 7) for x in (-1.15, 1.15)]
    F = Cara(o, (0, -8.05, 3.1), X, Z); F = Cara(o, (0, -8.4, 2.95), X, Z); F.placa(0, 0, 4.8, .75, "escama", .12, .08); horn_ok(F, 0, 0, .36, .12); limon(o, (2.1, -8.65, 2.55)); cadenas(o, (-2.3, -8.6, 2.5), (1.8, -8.6, 2.5), 4, .2, .45); antena_l(o, (-1.9, -7.4, 4.2), 5.)


def cuello(o):
    """Los dos tramos del cuello: el primero sube la mitad; el otro, con la torre."""
    for j, r in (("tramo", 1.42), ("fuste", 1.18)):
        o.en(j, "tramo" if j == "tramo" else "torre"); o.torno((0, 0, 0), [(r * .9, -3.2), (r, -3.15), (r, 0), (r * .8, .02)], "acero", "z", 20); [o.torno((0, 0, z), [(r, -.09), (r * 1.045, -.05), (r * 1.045, .05), (r, .09)], "bronce", "z", 20, tapas=False) for z in (-.2, -.75, -1.3, -1.85, -2.4)]


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.7, .7, .8, .55, .3, .7, 1.4), (1.2, 1.15, 1.3, .9, .12, .75, 1.75), (-2.8, 1.15, 1.3, .9, .12, .75, 1.9), (-4.8, .8, .95, .6, .4, .85, 1.9)], "arena_o", ["escama", "arena", "rosa2"], ["arena_o", "arena_o", "arena_o"], e=.08, ch=.03, junta=.02); espejar(o, k0); o.cil((0, 0, .08), 1.62, .2, "grafito", "z", 24)
    # la capucha: cinco hileras de chapas encimadas, de atrás para adelante
    ys = [3.2, 1.75, .3, -1.35, -3.1, -4.7]; M = (("arena_o", "arena_o"), ("arena", "rosa2"), ("rosa2", "arena"), ("arena", "rosa2"), ("rosa2", "arena_o"))
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        for s in (1, -1):
            for c, (u0, u1) in enumerate(((.02, .52), (.48, 1.))):
                def P(u, v, g, a=a, b=b, s=s, u0=u0, u1=u1, c=c):
                    y = a + (b - .25 - a) * v; t = u0 + (u1 - u0) * ((1 - u) / 2 if s > 0 else (1 + u) / 2); x = s * t * hw(y); return V([x, y, hz(x, y) + g + .07 * (1 - v) + (0 if c else .03)])
                lamina_curva(o, P, M[i][c], True, 5, 3, .07)
    N = 14; YY = np.linspace(3.1, -4.9, N); [o.malla([V([s * hw(y) * k, y, hz(hw(y) * k, y) - .12]) for y in YY for k in (0, .5, .97)], [((3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3))[::s] for i in range(N - 1) for j in (0, 1)], "negro2") for s in (1, -1)]
    # lomo de víbora: rombos de cal con el centro índigo, cada vez más chicos hacia las puntas
    q = lambda x, y, k=0.: V([x, y, hz(x, y) + .2 + k])
    for y, r in ((1.75, .62), (.45, .82), (-1.15, .98), (-2.85, .82), (-4.2, .6)):
        for e, m, k in ((1., "cal_p", 0.), (.74, "indigo_p", .006), (.34, "azafran_p", .012)):
            for sx in (1, -1):
                for sy in (1, -1):
                    P = [(0, y), (sx * r * 1.5 * e, y), (0, y + sy * r * .8 * e)]; o.malla([q(*a, k) for a in (P if sx * sy > 0 else P[::-1])], [(0, 1, 2)], m)
    # lanzadores debajo de la capucha
    for s in (1, -1):
        o.caja((s * 1.55, YP, ZP), (.8, 1.2, .4), "grafito", b=.05); o.mover(mat(rot("x", INC), (s * XP, YP, ZP)))
        for x in (.3, -.3):
            o.torno((x, 0, 0), [(.23, -LP * .5), (.28, -LP * .5), (.28, LP * .38), (.23, LP * .38)], "arena_o", "y", 12, tapas=False); o.torno((x, 0, 0), [(.23, LP * .38), (.23, -LP * .5 + .1)], "hueco", "y", 12, tapas=False); o.cil((x, -LP * .5 + .08, 0), .23, .03, "hueco", "y", 12)
        [o.caja((0, y, 0), (1.26, .15, .7), "bronce", b=.04) for y in (-1.2, 1.0)]; o.volver()
    visor(o, (0, 2.0, 2.05), .75, "arena_o"); [lanzahumo(o, (s * 1.35, -3.6, 1.2), -100 * s, 3, False, .75) for s in (1, -1)]


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.2, -.6), (.6, -.45), (.7, 0), (.58, .5), (.36, .8)], "arena_o", "y", 16); [o.torno((0, .75 + .75 * i, 0), [(.36 - .03 * i, 0), (.36 - .03 * i, .6), (.4 - .03 * i, .62), (.4 - .03 * i, .73)], ("escama", "arena_c")[i % 2], "y", 12, tapas=False) for i in range(4)]; o.torno((0, 3.7, 0), [(.18, 0), (.145, LARGO - 4.8)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.4, .165); o.cil((.5, .6, -.1), .11, .6, "grafito", "y", 8)


def _pos(s, x):
    return tuple(V(TORRE) + V([s * XP, YP, ZP]) + rot("x", INC) @ V([x, .1, 0]))


SAL = Salva([("A", _pos(1, .3), INC, 0, 16, None, "x", 0), ("B", _pos(-1, -.3), INC, 0, 26, None, "x", 0), ("C", _pos(1, -.3), INC, 0, 36, None, "x", 0), ("D", _pos(-1, .3), INC, 0, 44, None, "x", 0)], rumbo_final=-3., vuelo=16, v0=.9, v1=4.2, fijo=True, giro=(6, 15), adentro=.8 * LP, padre="torre")
RAF = (20, 23, 30, 33, 40, 43, 48, 51, 54)
ESCAPES = ()
DISPAROS = tuple(sorted(list(SAL.disparos()) + [(c, "muzzle_canon") for c in RAF]))


def construir():
    o = Obra(); casco(o); medio(o); cuello(o); torre(o); canon_(o); OR.modelar(o, "bronce", "arena_o"); T = V(TORRE); misil(o, LP, .2, aletas=False, adentro=True)
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "tramo": [(mat(None, T), igual)], "fuste": [(mat(None, T), igual)]}; SAL.colocar(o)
    return o


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "tramo": ("hull", TORRE), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0])))}
    SAL.huesos(H); OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, tiros=(), empuje=0); s = math.sin; h = {"idle": .5 - .5 * math.cos(w), "move": 0., "attack": suave(f, 0, 12) - suave(f, 60, 71)}[a] * SUBE
    p["torre"] = (rot("z", 20 * s(2 * w) * h / SUBE) if a == "idle" else I3, (0, 0, h)); p["tramo"] = (I3, (0, 0, h / 2)); p["canon"] = (rot("x", -1.5 * h / SUBE), (0, 0, 0)); SAL.pose(p, a, f)
    if a == "attack":
        p["canon"] = (rot("x", -1.5 * h / SUBE), (0, rafaga(f, RAF, .35), 0)); p["hull"] = (I3, (0, rafaga(f, RAF, .05), 0))
    OR.pose(p, a, t); return p
