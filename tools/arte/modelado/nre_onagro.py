"""El Onagro de la NRE, su lanzacohetes. Ciento veinte cohetes en nueve segundos: dos haces de sesenta tubos, atados con cinchas de acero como un haz de varas. Los tubos se ven, porque son
la estructura. Va sobre las orugas del Legionario, con la cabina adelante y ciega: dos rendijas y las persianas. Para tirar baja dos gatos atrás; igual patea, y de ahí le viene el nombre."""
from nre_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 21), (0, .2, 4.4), 90), "arriba": ((-26, 34, 50), (0, 0, 3), 78), "costado": ((62, 6, 10), (0, 0, 4.6), 90), "atras": ((36, -46, 24), (0, 0, 4), 86), "frente": ((-14, 60, 12), (0, .6, 4.6), 90)}
R = 1.08
RUEDAS = tuple(7.0 - 2.62 * i for i in range(6))
OR = Cadena([(-9.0, 2.35, 1.0), (9.1, 2.3, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=66, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.35)
PIV = V([0, -7.4, 7.25])                                             # muñones de la cuna
GIRO = (0, -5.0, 4.3)
D, RT, RH, XH, L0, L1 = .5, .215, 2.3, 2.42, -1.2, 10.6               # paso y radio de los tubos, radio del haz, distancia al medio, de culata a boca
ALTA, BAJA = 33., 5.                                                 # elevación para tirar y para andar
BP, AP, XP = V([0, -6.3, 4.75]), V([0, 5.2, -2.35]), 1.15             # pistón: base, y agarre en la cuna (desde los muñones)
ARMA = (2.5, 6.2, 7.62)
TUBOS = [(D * (q + r / 2), D * r * math.sqrt(3) / 2) for r in range(-4, 5) for q in range(-4, 5) if abs(q + r) <= 4 and (q, r) != (0, 0)]
assert len(TUBOS) == 60

CUBA = [(8.9, ((3.0, 3.35), (5.0, 3.35), (5.12, 3.45), (5.05, 3.6), (3.1, 3.65))), (5.4, ((3.0, 3.35), (5.3, 3.35), (5.42, 3.6), (5.05, 4.2), (3.1, 4.25))), (-.6, ((3.0, 3.35), (5.3, 3.35), (5.42, 3.6), (5.05, 4.2), (3.1, 4.25))), (-10.4, ((3.0, 3.35), (5.3, 3.35), (5.42, 3.6), (5.05, 4.2), (3.1, 4.25))), (-10.9, ((2.9, 3.4), (5.0, 3.4), (5.1, 3.6), (4.8, 4.0), (3.0, 4.05)))]


def _c(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .9, z0), (w, z0 + .2 * h), (w * .97, z0 + .52 * h), (w * .78, z0 + .95 * h), (0, z1)]


CAB = [(11.5, _c(3.3, 2.9, 4.15)), (10.7, _c(4.3, 3.05, 5.1)), (8.5, _c(4.95, 3.65, 7.55)), (5.2, _c(4.95, 3.65, 7.7)), (4.6, _c(4.65, 3.75, 7.4))]


def casco(o):
    o.en("casco", "hull")
    A = carroceria(o, CUBA, ["negro2", "arena_o", "arena_o", "arena_o"], ["arena_o", None, None, None], e=.08, ch=.035, junta=.018)
    ys = [8.75, 6.35, 3.95, 1.55, -.85, -3.25, -5.65, -8.05, -10.5]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        chapa_curva(o, 5.42, a - .04, b + .04, 1.7, 3.44, ("arena", "arena2")[i % 3 == 1], sale=.05)
    o.caja((5.5, -.9, 3.5), (.22, 19.4, .1), "grafito", b=.03)
    lamina(o, [(3.5, 9.0, 3.5), (5.2, 9.0, 3.5), (5.2, 10.4, 2.9), (3.5, 10.4, 2.9)], (0, .5, 1), "arena_o", e=.1); o.caja((4.35, 10.42, 2.55), (1.65, .06, .75), "goma")
    # cubierta de atrás: cajones a lo largo, extintor y cable
    T = Cara(o, (4.1, 0, 4.24), X, Y); [T.panel(0, v, 1.5, 2.3, "arena_o", .16) for v in (2.9, .4)]; [T.manija(0, v, .5, 90) for v in (2.9, .4)]
    o.caja((4.35, -9.6, 4.5), (1.3, 1.7, .6), "arena_o", b=.08); o.cil((3.45, 3.0, 4.55), .24, 1.5, "arena", "y", 12, b=.06); cable(o, [(4.95, 1.6, 4.3), (4.9, -.8, 4.34), (4.95, -4.0, 4.3), (4.9, -8.4, 4.34)])
    # frente: faros y grilletes; popa: luces y goma
    faro(o, (4.35, 9.7, 3.95), .85); ancla_remolque(o, (2.3, 11.6, 2.2), 1.)
    F = Cara(o, (4.0, -10.96, 3.72), X, Z); F.panel(0, 0, 1.5, .6, "arena_o", .12); F.caja(.45, 0, .32, .36, .1, "roja", .1, .02); F.caja(0, 0, .32, .36, .1, "ambar", .1, .02); o.caja((4.4, -10.95, 2.72), (1.7, .06, .9), "goma")
    # camisa del gato
    o.cil((2.75, -11.35, 3.1), .42, 1.7, "arena_o", "z", 14, b=.06); o.caja((2.75, -11.0, 3.1), (.7, .6, 1.2), "grafito", b=.05); o.torno((2.75, -11.35, 2.3), [(.43, 0), (.5, .02), (.5, .16), (.43, .18)], "canto", "z", 14, tapas=False)


def gato(o):
    o.en("gato", "gato"); o.cil((2.75, -11.35, 2.4), .27, 1.9, "acero", "z", 12); o.torno((2.75, -11.35, 1.3), [(.3, .3), (.75, .16), (.85, 0), (.01, 0)], "arena", "z", 14, tapas=False)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.4, z0), (3.3, z0 + .6), (3.3, 4.0), (-3.3, 4.0), (-3.3, z0 + .6), (-2.4, z0), (0, z0))] for y, z0 in ((11.3, 2.5), (9.6, 1.4), (7.0, 1.2), (-9.4, 1.2), (-10.8, 2.2))], "negro2"); o.caja((0, -3.1, 4.08), (6.5, 15.5, .3), "arena_o", b=.04)
    # la cabina, con su lomo de bandas
    P = Piel(o, CAB, (0, 0)); k0 = len(o.partes); P.modelar("arena_o")
    for q in o.partes[k0:]:                                          # las caras alabeadas se parten acá, igual de los dos lados
        q["f"] = [t for c in q["f"] for t in ([[c[0], c[1], c[2]], [c[0], c[2], c[3]]] if len(c) == 4 else [c])]
    espejar(o, k0)
    for i, (a, b) in enumerate(((11.42, 10.75), (8.5, 7.4), (7.4, 6.3), (6.3, 5.2))):
        banda(o, P, a, b, .34, ("arena_c", "arena", "arena2", "arena")[i], .03, .2)
    a, b = V([0, 10.55, 5.27]), V([0, 8.62, 7.45]); T = Cara(o, (a + b) / 2, -X, b - a); T.placa(0, -.05, 6.6, 2.7, "arena_o", .12, .5); U = T.sobre(.12)
    for s in (1, -1):                                                # rendijas, con la persiana levantada
        U.placa(s * 1.65, -.25, 2.5, .85, "grafito", .08, .18); U.placa(s * 1.65, -.25, 2.2, .5, "vidrio", .03, .1, k=.08); U.caja(s * 1.65, .42, 2.5, .8, .1, "arena", .06, .03); [U.bisagra(s * 1.65 + d, .84, .4) for d in (-.8, .8)]
    U.placa(0, -.3, .5, 1.3, "arena_c", .1, .1);
    F = Cara(o, (0, 11.62, 3.5), -X, Z); F.rejilla(0, 0, 3.8, .75, 7, vert=True); o.caja((0, 11.75, 2.55), (5.8, .5, .5), "arena_o", b=.1); o.caja((0, 12.02, 2.55), (1.5, .1, .36), "canto", b=.02)
    # techo de la cabina
    T = Cara(o, (0, 6.5, 7.86), X, Y); T.escotilla(-1.5, .2, .72, "arena_o", 3); visor(o, (.2, 6.9, 7.8), .95, "arena_o"); antena_l(o, (-3.2, 4.9, 7.2), 5.0); antena_l(o, (3.3, 4.9, 7.2), 3.4); o.cil((ARMA[0], ARMA[1], 7.62), .95, .3, "arena_o", "z", 20, b=.03)
    # puertas de los costados
    for F, s in zip(lados(o, (4.9, 0, 4.45), (4.82, 0, 5.75), .08), (1, -1)):
        F.panel(s * 7.4, .35, 1.7, 1.9, "arena", .2, .06); F.manija(s * 6.9, .1, .45); F.ventana(s * 7.4, .75, 1.1, .5, .1, "arena_o")
    # atrás de la cabina: grupo electrógeno y caños
    o.caja((0, 3.5, 4.95), (5.4, 1.7, 1.5), "arena_o", b=.12); T = Cara(o, (0, 3.5, 5.72), X, Y); [T.rejilla(s * 1.35, 0, 2.2, 1.2, 6) for s in (1, -1)]
    o.cil((0, GIRO[1], 4.36), 3.15, .22, "grafito", "z", 32); o.cil((0, GIRO[1], 4.3), 3.3, .1, "canto", "z", 32)
    # popa
    F = Cara(o, (0, -10.88, 2.75), X, Z); o.caja((0, -10.7, 3.45), (6.0, .4, 1.5), "arena_o", b=.05); [reja_arco(F, d * 1.3, 0, 1.2, 1.25, 4, "arena_c" if d == 0 else "arena_o") for d in (-1, 0, 1)]
    for F, s in zip(lados(o, (5.42, 0, 3.6), (5.05, 0, 4.2), .09), (1, -1)):
        capital(F, s * -7.4, 0, "LEG·XII·FVL", .46, k=.03); capital(F, s * 2.6, 0, "ONAGER", .46, k=.03)


def giro(o):
    """Plataforma: el plato, los dos brazos donde pivota la cuna y las bases de los pistones."""
    o.en("torre", "torre"); y, z = PIV[1], PIV[2]; o.cil((0, GIRO[1], 4.55), 2.9, .24, "arena_o", "z", 28, b=.04); o.caja((0, -6.3, 4.62), (9.4, 3.4, .3), "arena_o", b=.06)
    for s in (1, -1):
        o.losa([(y - 1.35, 4.7), (y + 2.6, 4.7), (y + .75, z + .3), (y + .3, z + .75), (y - .3, z + .75), (y - .75, z + .3)], s * 5.0 - .16, s * 5.0 + .16, "arena", ch=.05)
        o.cil((s * 5.02, y, z), .62, .5, "arena_o", "x", 18, b=.05); o.cil((s * 5.2, y, z), .3, .3, "canto", "x", 12, b=.04); [o.bulon((s * 5.27, y + .46 * math.cos(w), z + .46 * math.sin(w)), (s, 0, 0), "acero", .06, .05) for w in np.linspace(0, 2 * math.pi, 9)[:-1]]
        for d in (-.32, .32):
            o.losa([(BP[1] - .5, 4.7), (BP[1] + .5, 4.7), (BP[1] + .25, BP[2] + .35), (BP[1] - .25, BP[2] + .35)], s * XP + d - .07, s * XP + d + .07, "grafito", ch=.02)


def haz(o):
    """Un haz de sesenta tubos; el lugar del medio lo ocupa la barra que los aprieta. Origen en los muñones, boca +Y."""
    o.en("haz", "cuna"); L, ym = L1 - L0, (L1 + L0) / 2; r6 = lambda P, m: o.torno((0, 0, 0), P, m, "y", 6, tapas=False)
    for x, z in TUBOS:
        if np.hypot(x, z) > D * 3.3:                                 # solo los de afuera van enteros
            o.cil((x, ym, z), RT, L, "arena_o", "y", 10)
        else:
            o.torno((x, L1, z), [(RT, -.6), (RT, 0), (RT * .8, .01)], "arena_o", "y", 8, tapas=False)
        for y, k, d in ((L1 + .012, .84, 1), (L0 - .012, .74, -1)):
            o.malla([V([x + d * RT * k * math.cos(w), y, z - RT * k * math.sin(w)]) for w in np.linspace(0, 2 * math.pi, 9)[:-1]][::-1], [tuple(range(8))], "hueco")
        o.torno((x, L1 - .02, z), [(RT * .62, .0), (.01, .34)], "misil", "y", 6, tapas=False)
    o.cil((0, L1 - .1, 0), RT * .8, .7, "canto", "y", 8, b=.05); r6([(RH * .88, L0 + .3), (RH * .88, L1 - .3)], "negro2"); [r6([(RH * .9, y), (.01, y + d)][::k], "negro2") for y, d, k in ((L1 - .3, .001, 1), (L0 + .3, -.001, -1))]
    for i, (y, a, m) in enumerate(((-.55, .9, "arena"), (2.2, .9, "arena2"), (4.95, .9, "arena"), (7.7, .9, "arena2"), (10.0, .75, "arena_c"))):       # las cinchas
        r6([(RH * .97, y - a / 2), (RH + .1, y - a / 2), (RH + .16, y + a / 2), (RH * .97, y + a / 2)], m); [r6([(RH, y + d - .07), (RH + .2, y + d - .06), (RH + .2, y + d + .06), (RH, y + d + .07)], "canto") for d in ((-a / 2, a / 2) if m == "arena_c" else (a / 2,))]
        q = (RH + .13) * math.cos(math.pi / 6); o.caja((0, y, q + .06), (.7, a * .7, .2), "grafito", b=.04); o.cil((0, y, q + .2), .1, .9 * a, "acero", "y", 8)
    [o.caja((x, 3.6, RH * .866 + .06), (.1, 8.6, .1), "grafito", b=.02) for x in (-.7, .7)]


def cuna(o):
    o.en("cuna", "cuna")
    for x in (-2.42, 0, 2.42):
        o.caja((x, 4.0, -2.42), (.4, 10.2, .42), "arena_o", b=.05)
    for y in (-.55, 2.2, 4.95, 7.7):
        o.caja((0, y, -2.36), (7.4, .4, .3), "grafito", b=.04)
        for s in (1, -1):
            o.losa([(y - .2, -2.45), (y + .2, -2.45), (y + .2, -1.2), (y - .2, -1.2)], s * 4.1 - .1, s * 4.1 + .1, "grafito", ch=.02)
    o.caja((0, -.0, .0), (.5, 1.4, 2.6), "grafito", b=.05); [o.caja((s * 4.78, 0, 0), (.22, 1.3, 1.3), "arena_o", b=.05) for s in (1, -1)]
    for s in (1, -1):
        [o.losa([(AP[1] - .35, -2.6), (AP[1] + .35, -2.6), (AP[1] + .2, AP[2] - .3), (AP[1] - .2, AP[2] - .3)][::-1], s * XP + d - .06, s * XP + d + .06, "grafito", ch=.02) for d in (-.28, .28)]
    # cifra: ciento veinte
    q = math.cos(math.pi / 6) * (RH + .02)
    for s in (1, -1):
        C, E_ = V([XH + RH + .05, 0, .1]), V([XH + RH / 2 + .03, 0, q]); F = lados(o, C, E_, .12)[0 if s > 0 else 1]; F.placa(s * 3.58, 0, 1.6, 1.3, "arena_c", .05, .1); capital(F.sobre(.05), s * 3.58, 0, "CXX", .64, "marca_o", .012)


def _agarre(e):
    return PIV + rot("x", e) @ AP


def _angulo(e):
    d = _agarre(e) - BP; return math.degrees(math.atan2(d[2], d[1]))


def pistones(o):
    o.en("cilindro", "cilindro"); o.cil((0, 1.75, 0), .4, 3.5, "arena_o", "y", 16, b=.05); o.cil((0, 0, 0), .3, .5, "acero", "x", 12); o.torno((0, 3.3, 0), [(.4, 0), (.48, .02), (.48, .28), (.24, .3)], "canto", "y", 16, tapas=False)
    o.en("vastago", "vastago"); o.cil((0, -1.9, 0), .23, 3.8, "acero", "y", 12); o.cil((0, 0, 0), .3, .5, "grafito", "x", 12, b=.03)


N_C, PASO, C0, VUELO = 10, 2, 13, 20
TIROS = tuple((C0 + PASO * i, i % N_C, (i * 23 + 7) % 60, (1, -1)[i % 2]) for i in range(21))      # cuadro, hueso, tubo y haz


def _boca(tubo, s):
    x, z = TUBOS[tubo]; return PIV + rot("x", ALTA) @ V([s * XH + x, L1 - 1.7, z])


REP = [_boca(7 + 5 * i, 1) for i in range(N_C)]                         # reposo de cada cohete: escondido en un tubo distinto


def construir():
    o = Obra(); casco(o); gato(o); medio(o); giro(o); haz(o); cuna(o); pistones(o); OR.modelar(o, "canto", "arena_o"); estacion(o, "arma", "arma", L=3.0, r=.09, humo=False)
    misil(o, 3.2, RT * .8, False); I = np.eye(4)
    o.copias["casco"] = [(I, igual), (ESX, igual)]; o.copias["gato"] = [(I, igual), (ESX, igual)]; o.copias["haz"] = [(mat(None, PIV + V([s * XH, 0, 0])), igual) for s in (1, -1)]; o.copias["cuna"] = [(mat(None, PIV), igual)]; o.copias["arma"] = [(mat(I3 * .74, ARMA), igual)]
    G = rot("x", _angulo(0)); o.copias["cilindro"] = [(mat(G, BP + V([s * XP, 0, 0])), igual) for s in (1, -1)]; o.copias["vastago"] = [(mat(G, _agarre(0) + V([s * XP, 0, 0])), igual) for s in (1, -1)]
    o.copias["misil"] = o.copias["llama"] = [(mat(rot("x", ALTA), REP[i]), lambda h, i=i: f"misil_{i}") for i in range(N_C)]; o.libres = {"misil", "llama"}
    return o


ESCAPES = ()
TIROS_A = (57, 60, 63, 66)
DISPAROS = tuple(sorted([(c, "boca_" + "DI"[s < 0]) for c, _, _, s in TIROS] + [(c, "muzzle_arma") for c in TIROS_A]))


def huesos():
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", GIRO), "cuna": ("torre", tuple(PIV)), "cilindro": ("torre", tuple(BP)), "vastago": ("torre", tuple(_agarre(0))), "gato": ("hull", (0, -11.35, 2.4)),
                                  "arma": ("hull", ARMA), "muzzle_arma": ("arma", tuple(V(ARMA) + V([0, 2.6, .74])))}
    H |= {f"boca_{n}": ("cuna", tuple(PIV + V([s * XH, L1 + .2, 0]))) for n, s in (("D", 1), ("I", -1))}; H |= {f"misil_{i}": ("hull", tuple(REP[i])) for i in range(N_C)}; OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS); s = math.sin; e = BAJA + (.5 * s(2 * w) if a == "move" else 0); g = 0.
    if a == "attack":
        g = suave(f, 0, 10) - suave(f, 60, 71); e += (ALTA - BAJA) * g; k = sum(golpe(f, c, .8, 3) for c, *_ in TIROS); r, d = p["hull"]
        p["hull"] = (r @ rot("x", .9 * min(1., .55 * k) + .9 * golpe(f, C0, 1.2, 9)), (.03 * (f % 2) * (k > .3), -.12 * min(1.4, k), 0))
    p["cuna"] = (rot("x", e), (0, 0, 0)); G = rot("x", _angulo(e) - _angulo(0)); p["cilindro"] = (G, (0, 0, 0)); p["vastago"] = (G, tuple(_agarre(e) - _agarre(0))); p["gato"] = (I3, (0, 0, -1.2 * min(1., 1.6 * g)))
    p["torre"] = (rot("z", 3 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 24 * s(w + .8) - 24 * s(.8)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        G = rot("z", 26 * (suave(f, 44, 54) - suave(f, 66, 71))); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .08), 0])))
    for i in range(N_C):
        p[f"misil_{i}"] = (I3, (0, 0, 0), .02)
    if a == "attack":
        for c, i, tubo, l in TIROS:
            q = f - c
            if 0 <= q < VUELO:
                b = -.45 * max(0, q - 4); x = 1.1 * q + .16 * q * q; m = rot("x", b / 2 + ALTA) @ V([0, x, 0]); p[f"misil_{i}"] = (rot("x", b), tuple(_boca(tubo, l) - REP[i] + m), 1. if 0 < q < VUELO - 1 else .02)
    OR.pose(p, a, t)
    return p
