"""Tanque ligero de Eurasia, la Drezina: el cazador de trenes. Anda por la nieve con las orugas y, cuando encuentra una vía, baja cuatro ruedas de acero y corre por ella sin hacer ruido.
Casco bajo de chapa inclinada, reja quitanieves, topes de vagón y un cañón largo que perfora una locomotora de punta a punta. La torre es automática: adentro solo va quien maneja."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 1.4, 2.8), 84), "arriba": ((-26, 34, 50), (0, .8, 2.0), 80), "costado": ((62, 8, 10), (0, 1.4, 3.2), 90), "atras": ((34, -48, 24), (0, -.6, 3.0), 86)}
R = 1.12
RU = tuple(4.7 - 2.45 * i for i in range(5))
OR = Cadena([(-7.6, 2.05, .85), (7.2, 2.1, .85), (RU[0], R + .26, R + .09), (RU[-1], R + .26, R + .09)], n=54, ancho=1.55, ruedas=RU, R=R, XO=3.55)
SEC = [(9.6, ((2.3, 2.3), (2.6, 2.35), (2.7, 2.55), (2.6, 2.8), (1.7, 2.95))), (5.6, ((2.6, 1.2), (2.7, 2.9), (4.45, 3.0), (4.35, 3.3), (2.7, 4.1))), (.6, ((2.6, 1.15), (2.7, 2.95), (4.55, 3.05), (4.4, 3.4), (3.0, 4.25))), (-4.6, ((2.6, 1.15), (2.7, 2.95), (4.55, 3.05), (4.4, 3.45), (3.0, 4.35))), (-8.6, ((2.4, 1.9), (2.6, 2.95), (4.4, 3.05), (4.2, 3.45), (2.9, 4.2)))]
TORRE, CANON, LC = (0, -1.6, 4.35), (0, .9, 1.35), 14.0
RIEL = {"F": (8.6, 2.75), "T": (-8.7, 2.75)}                            # perno del brazo de las ruedas de vía
RV, XV = .78, 2.28                                                      # radio y trocha
FLAG = (2.5, -7.8, 8.6)


def casco(o):
    o.en("casco", "hull"); pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], ["arena", "arena_c", "arena", "arena"], e=.14, ch=.05, junta=.02); f = lambda i, j, k=.14: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    remiendos(f(1, 4), 4.0, .9, 4, 1.4, u=-.4); remiendos(f(2, 4), 4.8, .95, 9, 1.4); F = f(3, 4); F.rejilla(0, 0, F.w * .82, F.h * .7, 9, vert=True)
    # faldones: durmientes sobre las orugas
    for y, L, k in ((3.2, 4.7, 1), (-1.9, 4.9, 2), (-6.5, 3.7, 3)):
        F = Cara(o, (4.52, y, 2.55), Y, Z); F.placa(0, 0, L, 1.0, "hollin", .06, .08); durmientes(F, 0, 0, L - .1, .92, 2, .05, k); o.caja((4.5, y, 1.85), (.07, L, .4), "goma")
    # brazo del perno, cajón y luces
    for y, z in RIEL.values():
        o.cil((2.5, y, z), .42, .7, "grafito", "x", 12, b=.04)
    ancla_remolque(o, (1.9, 9.6, 2.75)); o.caja((3.6, -8.7, 3.4), (.5, .16, .26), "roja", b=.02); f(1, 4).caja(2.9, 0, 1.6, .8, .45, "arena_o", .1, .06); bomba_a(o, (3.7, -7.3, 3.4), 1.3, .38)


def medio(o):
    o.en("medio", "hull"); o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.5, z0), (2.6, 2.9), (-2.6, 2.9), (-2.5, z0), (0, z0))] for y, z0 in ((9.4, 2.3), (6.6, 1.15), (-7.4, 1.1), (-8.6, 1.9))], "arena_o")
    reja(o, 9.35, 3.3, .75, 2.75, 1.25, 7, pico=.9)
    P = Cara.entre(o, (1.7, 9.6, 2.95), (-1.7, 9.6, 2.95), (-2.7, 5.6, 4.1), (2.7, 5.6, 4.1), .17); P = Cara(o, P.c, -P.ux if P.n[2] < 0 else P.ux, P.uy)
    P.escotilla(0, .75, .8, "arena_c", 5); bandera_z(o, P.q(0, -.95, .02), 2.5, 1.5); farola(o, (1.75, 7.9, 4.1), .6); faro(o, (-1.8, 8.0, 3.8), .95)
    [tope(o, (s * 2.05, -8.7, 2.6), -1, .5, .9) for s in (1, -1)]; gancho(o, (0, -8.75, 2.5), -1); F = Cara(o, (0, -8.72, 3.55), X, Z); F.placa(0, 0, 4.8, .9, "remiendo", .1, .12); rotulo(o, F.q(0, 0, .12), "ДРЕЗИНА 17", .5)
    o.cil((0, TORRE[1], TORRE[2] - .02), 2.45, .24, "grafito", "z", 28)
    T = Cara(o, (0, -6.4, 4.42), X, Y); [T.rejilla(s * 1.35, 0, 2.2, 2.2, 7) for s in (1, -1)]; estufa(o, (-2.0, -8.0, 4.2), 1.5, .2); rollo(o, (.4, -8.2, 4.6), 2.6, .3)
    o.tubo([(FLAG[0], FLAG[1], 4.2), (FLAG[0], FLAG[1], FLAG[2] + .1)], .055, "acero", 6)


def torre(o):
    """Torre baja sin gente: una cuña con el cargador atrás y dos misiles por lado."""
    o.en("torre", "torre"); P = sim([(1.35, 3.0), (1.9, 1.7), (2.35, -.8), (2.15, -3.6)]); b = Bloque(o, P, .1, 2.05, [.3, .3, .25, .2, .2, .2, .25, .3], "arena", "arena_c")
    for i in range(b.n):
        F = cara_b(b, i)
        if F.n[1] < -.8:
            F.puerta(0, 0, F.w * .7, F.h * .75, "remiendo", 0)
        elif F.n[1] < .8:
            remiendos(F, F.w - .15, F.h - .18, 20 + i, 1.3)
    T = Cara(o, (0, -1.6, 2.05), X, Y); T.placa(0, -.5, 2.6, 2.4, "arena_o", .1, .2); T.rejilla(0, -.6, 1.5, 1.2, 5); visor(o, (-1.05, .5, 2.0), .95); antena_l(o, (1.5, -3.2, 2.0), 4.6)
    for s in (1, -1):
        o.mover(mat(rot("x", 4), (s * 2.75, -.6, 1.4))); tubos(o, (0, 0, 0), .34, 3.9, 1, 2, "arena_o", .8, "remiendo"); o.volver(); o.caja((s * 2.3, -.6, 1.3), (.5, 1.2, .5), "grafito", b=.05); lanzahumo(o, (s * 1.7, 1.9, 1.35), -40 * s, 3, False, .75)


def canon_(o):
    """Tubo largo con el freno de boca de pimentero."""
    o.en("canon", "canon"); o.caja((0, .5, 0), (1.5, 2.2, 1.0), "arena_o", b=.12); o.caja((0, 1.3, .5), (1.0, 1.6, .26), "arena", b=.06); o.torno((0, 1.5, 0), [(.6, 0), (.56, .5), (.36, .7)], "grafito", "y", 14, tapas=False)
    o.torno((0, 0, 0), [(.33, 2.0), (.3, 7.0), (.24, 7.1), (.21, LC - 1.8)], "arena", "y", 14, tapas=False); [o.torno((0, y, 0), [(.3, 0), (.38, .03), (.38, .22), (.3, .25)], "grafito", "y", 14, tapas=False) for y in (3.6, 5.3, 6.9)]
    o.torno((0, LC - 1.9, 0), [(.21, 0), (.36, .1), (.36, 1.8), (.3, 1.9), (.17, 1.9), (.16, 1.2)], "hollin", "y", 14, tapas=False)
    for i in range(4):
        for g in range(0, 360, 60):
            t = math.radians(g + 30 * (i % 2)); o.bulon((.355 * math.cos(t), LC - 1.55 + .38 * i, .355 * math.sin(t)), (math.cos(t), 0, math.sin(t)), "hueco", .09, .02)
    for s in (1, -1):
        o.cil((s * .55, 2.4, .3), .17, 2.6, "acero", "y", 10)
    o.caja((0, 8.6, -.02), (.62, .22, .62), "remiendo", b=.04)


def riel(o):
    """Eje con ruedas de vía: brazo desde el perno, dos ruedas con pestaña. Origen en el perno, colgando hacia afuera (+Y)."""
    o.en("riel", "riel")
    for s in (1, -1):
        o.losa([(-.3, -.3), (.3, -.3), (1.75, -.32), (1.75, .28), (0, .34)], s * 1.55 - .16, s * 1.55 + .16, "remiendo", ch=.04)
    o.cil((0, 1.5, 0), .17, 4.4, "acero", "x", 10); o.cil((0, 0, 0), .24, 4.6, "grafito", "x", 10); o.cil((0, .8, .5), .15, 1.4, "acero", "y", 8)
    for s in (1, -1):
        o.torno((s * XV, 1.5, 0), [(RV * .84, -.2 * s), (RV * 1.14, -.17 * s), (RV * 1.14, -.08 * s), (RV, -.04 * s), (RV * .97, .24 * s), (RV * .8, .26 * s)][::s], "acero", "x", 22, tapas=False); o.torno((s * (XV + .1), 1.5, 0), [(RV * .84, 0), (RV * .3, -.06 * s), (RV * .3, .16 * s), (.01, .18 * s)][::s], "hollin", "x", 16, tapas=False)
        o.cil((s * (XV - .1), 1.5, 0), RV * .86, .1, "hollin", "x", 16)
    o.copias["riel"] = [(mat(None, (0, *RIEL["F"])), suf("F")), (mat(rot("z", 180), (0, *RIEL["T"])), suf("T"))]


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); riel(o); OR.modelar(o, cubo="remiendo", disco="arena_o"); T = V(TORRE)
    panio(o, "bandera", "bandera", 2.6, 1.7, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 2.6, 1.7))
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]
    return o


ESCAPES = ()
TIROS = (12, 32, 54)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T, c = V(TORRE), V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .4, 0]))), "bandera": ("hull", FLAG)} | {f"riel_{n}": ("hull", (0, *q)) for n, q in RIEL.items()}
    OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.3, TIROS, .24); s = math.sin; OR.pose(p, a, t)
    p["torre"] = (rot("z", 22 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 2 + 2 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 18 * suave(f, 0, 9) - 36 * suave(f, 20, 30) + 18 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2.5 * (suave(f, 0, 9) - suave(f, 60, 71))), (0, -1.1 * max(golpe(f, c, 1, 12) for c in TIROS), 0))
    for n, k in (("F", 1), ("T", -1)):                                  # las ruedas de vía viajan levantadas; quieto, las prueba
        p[f"riel_{n}"] = (rot("x", k * (14 - (12 * (suave(t, .3, .45) - suave(t, .6, .75)) if a == "idle" else 0))), (0, 0, 0))
    ondear(p, w); return p
