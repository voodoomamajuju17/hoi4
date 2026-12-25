"""Antiaéreo de Nueva Seleucia, el Apolo: camión blindado de ocho ruedas con torre de defensa de punto: dos cañones de treinta y cinco a los lados, ocho misiles
cortos, un radar de búsqueda que gira y otro de tiro fijo al frente. Baja cuatro patas para tirar."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.62, 1.15, 3.45
EJES = [9.0, 5.0, -4.6, -8.6]
CAB = [(12.6, ((2.3, 3.0), (3.2, 3.2), (3.5, 4.2), (3.4, 5.1), (3.1, 5.3))), (11.2, ((2.6, 3.4), (3.75, 3.6), (3.95, 4.6), (3.45, 7.5), (2.8, 7.75))), (8.1, ((2.6, 3.4), (3.75, 3.6), (3.95, 4.6), (3.5, 7.8), (2.85, 8.05))), (7.0, ((2.6, 3.4), (3.7, 3.6), (3.9, 4.6), (3.5, 7.6), (2.85, 7.85)))]
TORRE, CANON = (0, -5.2, 5.0), (0, .3, 2.35)
RADAR = (0, -2.3, 3.55)
ALZA = 28
PATA = (3.6, None, 3.2)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, CAB, ["arena_o", ("arena_o", "arena", "arena_o"), ("arena", "arena", "arena_o"), ("arena", "arena", "arena_o")], (None, "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(1, 3); F.panel(0, -.75, 2.6, 1.35, "arena_c", .2); F.ventana(0, .78, 2.4, 1.2, .22, "arena"); F.cierre(-.95, -.55, .125); F.bisagra(1.35, -.4, .4, 90); F.bisagra(1.35, .6, .4, 90)
    F = f(1, 2); F.placa(0, 0, 2.5, .7, "arena_o", .05, .1); F.manija(0, 0, .5)
    F = f(0, 2); F.placa(0, 0, .9, .6, "arena_o", .05, .1)
    # grupo electrógeno y cajas de abajo
    F = Cara(o, (3.45, 4.2, 5.9), Y, Z); F.rejilla(.9, .2, 2.0, 2.0, 8); F.sello(-1.35, .2, 2.1, 2.0, .7, .26)
    for y, w, m in ((1.3, 2.1, "arena_c"), (-1.1, 2.1, "arena_o")):
        o.caja((3.2, y, 3.1), (1.7, w, 1.5), "arena_o", b=.08); F = Cara(o, (4.06, y, 3.1), Y, Z); F.panel(0, 0, w - .25, 1.25, m, .16); F.cierre(-.55, 0, .125); F.cierre(.55, 0, .125)
    # caja: larguero, barandal rebatido, patas
    F = Cara(o, (3.96, -4.4, 4.45), Y, Z); F.caja(0, 0, 14.4, .75, .06, "arena", 0, .02)
    for i in range(6):
        F.sobre(.06).panel(-6.0 + 2.4 * i, 0, 2.1, .56, ("arena_c", "arena", "arena_o")[i % 3], .1, .06)
    barreros(o, EJES[:2], RR, 2.4, 4.0, 3.55); barreros(o, EJES[2:], RR, 2.4, 4.0, 4.05); suspension(o, EJES, RX, RR, 2.6, 1.6)
    faro(o, (2.35, 12.72, 3.75), .95); ancla_remolque(o, (1.3, 12.75, 2.75)); o.tubo([(3.6, 11.0, 6.9), (4.5, 11.5, 6.9), (4.5, 11.5, 6.0)], .05, "grafito", 5); o.caja((4.5, 11.5, 6.1), (.45, .12, 1.0), "arena_o", b=.05)
    o.caja((3.4, -11.9, 4.45), (.5, .1, .26), "roja", b=.02); lanzahumo(o, (3.1, 7.7, 8.0), -42, 4, False, .9)


def medio(o):
    o.en("medio", "hull")
    [o.caja((s * 1.15, .2, 2.75), (.5, 23.4, .8), "negro2", b=.06) for s in (1, -1)]; [o.caja((0, y, 2.7), (2.4, .5, .6), "negro2", b=.05) for y in (10.8, 3.2, -1.2, -6.6, -10.6)]
    for y in EJES:
        o.cil((0, y, RR), .16, 6.0, "grafito", "x", 8); o.caja((0, y, RR + .1), (1.0, .9, .8), "grafito", b=.12)
    # frente de la cabina
    a, b, c, d = V([3.05, 12.55, 5.33]), V([-3.05, 12.55, 5.33]), V([-2.75, 11.25, 7.72]), V([2.75, 11.25, 7.72])
    F = Cara.entre(o, a, b, c, d, .0); F.placa(0, 0, 5.75, 2.7, "arena_c", .06, .22)
    for s in (1, -1):
        F.ventana(s * 1.36, .02, 2.55, 2.0, .26, "arena"); o.tubo([F(s * .8, -.9, .2), F(s * 1.6, -.1, .19)], .025, "negro2", 4)
    F = Cara(o, (0, 12.66, 4.15), -X, Z); F.panel(0, .3, 4.4, 1.1, "arena", .25); F.sobre(.125).rejilla(0, .3, 2.6, .8, 5); o.caja((0, 12.75, 2.95), (6.0, .5, .6), "grafito", b=.1); o.cil((0, 13.05, 2.95), .2, .8, "tubo", "x", 10)
    T = Cara(o, (0, 0, 8.05), X, Y); T.escotilla(1.2, 9.6, .7, vision=0); T.panel(-1.3, 9.6, 1.6, 1.6, "arena_c", .22); T.manija(-1.3, 9.6, .5); visor(o, (-1.5, 11.0, 7.75), .75)
    # generador detrás de la cabina
    o.caja((0, 4.2, 5.95), (6.8, 5.0, 3.5), "arena", b=.18); T = Cara(o, (0, 4.2, 7.7), X, Y)
    for x in (-1.7, 1.7):
        T.cil(x, .2, 1.15, .14, "grafito", 0, 18, .03); T.cil(x, .2, .95, .04, "hueco", .13, 18); [T.caja(x, .2, 1.9, .16, .06, "arena_o", .16, .01, g) for g in (0, 60, 120)]; T.cil(x, .2, .25, .08, "grafito", .18, 10)
    T.panel(0, -1.7, 3.0, .9, "arena_o", .16); T.manija(0, -1.7, .5); o.cil((0, 6.4, 8.1), .24, 1.1, "tubo", "z", 10); o.cil((0, 6.4, 8.68), .3, .12, "grafito", "z", 10)
    # plataforma
    o.caja((0, -4.9, 4.45), (7.8, 13.6, .7), "arena_o", b=.08); T = Cara(o, (0, -4.9, 4.8), X, Y); T.cil(0, TORRE[1] + 4.9, 2.75, .14, "grafito", 0, 28, .03)
    for s in (1, -1):
        for y in (-5.6, 5.4):
            T.panel(s * 2.6, y, 2.0, 1.4, "arena", .2); T.manija(s * 2.6, y, .5)
        baranda(o, [(s * 3.7, 1.5, 4.8), (s * 3.7, -2.2, 4.8)], "grafito", .9, 1.2, .03)
    F = Cara(o, (0, -11.73, 4.45), X, Z); F.panel(0, 0, 4.6, .55, "arena_c", .1); rotulo(o, F.q(0, 0, .14), "ΣΛ 24", .36, "rotulo_o"); antena_l(o, (3.0, 6.3, 7.65), 4.6); antena_l(o, (-3.0, 6.3, 7.65), 3.6)
    escalera(o, (1.9, -11.85, 2.4), (1.9, -11.85, 4.7), (1, 0, 0), "grafito", 1.0, .5)


def pata(o):
    """Apoyo hidráulico, mitad derecha."""
    o.en("viga", "hull")
    for y in (2.75, -11.1):
        o.caja((2.6, y, 3.55), (3.0, .5, .5), "grafito", b=.05); o.cil((4.25, y, 3.45), .3, 1.5, "arena_o", "z", 12, b=.04)
    o.en("pata", "pata")
    for y in (2.75, -11.1):
        o.cil((4.25, y, 1.75), .17, 3.2, "piston", "z", 10); o.torno((4.25, y, .02), [(.75, 0), (.75, .14), (.3, .34)], "grafito", "z", 12)


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(3.0, .9, 1.1, .8, .5, 1.2, 2.5), (1.9, 1.55, 1.75, 1.2, .2, 1.1, 3.2), (-1.6, 1.7, 1.9, 1.35, .2, 1.2, 3.4), (-3.1, 1.5, 1.7, 1.2, .5, 1.3, 3.0)]
    pt = coraza(o, E, "arena_o", ["arena_c", "arena", "arena"], ["arena_c", "arena", "arena"], e=.06, ch=.025, junta=.015, falda=["arena_o"] * 3)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(2, 2); F.panel(0, 0, 1.1, 1.3, "arena_o", .18); F.manija(0, .3, .4)
    o.cil((1.95, CANON[1], CANON[2]), .8, .5, "grafito", "x", 18, b=.06)
    espejar(o, k0)
    o.cil((0, 0, .1), 2.3, .24, "negro2", "z", 26)
    # radar de tiro: panel plano al frente
    F = Cara(o, (0, 2.72, 1.85), -X, V([0, -.42, 1])); F.placa(0, 0, 1.75, 1.75, "arena_o", .2, .36); F.placa(0, 0, 1.5, 1.5, "grafito", .04, .3, .2); [F.caja((i - 1.5) * .33, (j - 1.5) * .33, .27, .27, .03, "negro2", .24, .01) for i in range(4) for j in range(4) if not (i in (0, 3) and j in (0, 3))]
    visor(o, (-.72, 1.35, 3.2), .8); T = Cara(o, (0, 0, 3.42), X, Y); T.escotilla(.7, -.2, .46); F = Cara(o, (0, -3.13, 1.9), X, Z); F.puerta(0, 0, 2.0, 1.6, "arena_o", 4); o.cil((0, RADAR[1], 3.3), .5, .5, "grafito", "z", 14, b=.05)
    # canón: brazos con el treinta y cinco y cuatro misiles por lado; origen en los muñones
    o.en("canones", "canones")
    k0 = len(o.partes)
    o.caja((2.75, -.2, 0), (1.15, 3.4, 1.25), "arena", b=.16); F = Cara(o, (3.33, -.2, 0), Y, Z); F.panel(-.2, 0, 2.4, .95, "arena_c", .18); F.cierre(-.95, 0, .125); F.cierre(.55, 0, .125)
    o.caja((2.75, 1.7, 0), (.8, .7, .8), "grafito", b=.1); o.torno((2.75, 2.0, 0), [(.3, 0), (.3, 1.6), (.22, 1.9)], "acero", "y", 12, tapas=False); [o.cil((2.75, 2.35 + .32 * i, 0), .34, .1, "grafito", "y", 12) for i in range(4)]
    o.torno((2.75, 3.8, 0), [(.16, 0), (.135, 4.4)], "tubo", "y", 10, tapas=False); o.torno((2.75, 8.1, 0), [(.15, 0), (.27, .1), (.3, .8), (.22, .95), (.12, .95)], "grafito", "y", 12, tapas=False); o.cil((2.75, 9.0, 0), .13, .06, "hueco", "y", 8)
    tubos(o, (2.75, .1, 1.35), .27, 3.7, 2, 2, "arena_o", .6, "arena_c"); [o.caja((2.75, y, .72), (.8, .3, .3), "grafito") for y in (-1, 1)]
    espejar(o, k0)


def radar(o):
    """Radar de búsqueda: dos caras planas sobre un pedestal que gira."""
    o.en("radar", "radar")
    o.cil((0, 0, .2), .42, .4, "grafito", "z", 14, b=.05); o.caja((0, 0, .55), (.8, .8, .4), "arena_o", b=.08)
    for s in (1, -1):
        F = Cara(o, (0, s * .32, 1.35), -X * s, V([0, -.2 * s, 1])); F.placa(0, 0, 3.1, 1.3, "arena", .16, .22); F.placa(0, 0, 2.85, 1.05, "grafito", .04, .16, .16); [F.caja((i - 3.5) * .33, (j - 1) * .3, .27, .24, .03, "negro2", .2, .01) for i in range(8) for j in range(3)]
    o.caja((0, 0, 1.3), (2.7, .5, .9), "arena_o", b=.06); antena_l(o, (0, 0, 2.0), 1.2)


def construir():
    o = Obra()
    casco(o); medio(o); pata(o); torre(o); radar(o); llantas(o, EJES, RX, RR, RW)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canones"] = [(mat(rot("x", ALZA), V(TORRE) + V(CANON)), igual)]; o.copias["radar"] = [(mat(None, V(TORRE) + V(RADAR)), igual)]
    for j in ("casco", "viga", "pata"):
        o.copias[j] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 32, 2)) + tuple(range(42, 60, 2))
DISPAROS = tuple((c, "muzzle_" + "di"[i % 2]) for i, c in enumerate(TIROS))


def huesos():
    c = V(TORRE) + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canones": ("torre", tuple(c)), "radar": ("torre", tuple(V(TORRE) + V(RADAR))), "pata": ("hull", (0, -4, 3))}
    for n, s in (("d", 1), ("i", -1)):
        H[f"muzzle_{n}"] = ("canones", tuple(c + rot("x", ALZA) @ V([s * 2.75, 9.2, 0])))
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.0, tiros=(), empuje=0)
    p["torre"] = (rot("z", 20 * math.sin(w)) if a == "idle" else I3, (0, 0, 0)); p["radar"] = (rot("z", 360 * t), (0, 0, 0)); p["canones"] = (rot("x", 6 - ALZA if a == "move" else 0), (0, 0, 0)); p["pata"] = (I3, (0, 0, 1.15 if a == "move" else 0))
    if a == "attack":
        R = rot("x", 14 * suave(f, 0, 10) - 14 * suave(f, 60, 71)); p["torre"] = (rot("z", 40 * suave(f, 0, 10) - 75 * suave(f, 31, 42) + 35 * suave(f, 60, 71)), (0, 0, 0)); p["canones"] = (R, tuple(R @ rot("x", ALZA) @ V([0, rafaga(f, TIROS, .12), 0])))
    rodar(p, a, t, w, 4)
    return p
