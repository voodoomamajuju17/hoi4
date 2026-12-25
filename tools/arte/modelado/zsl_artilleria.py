"""Artillería de Nueva Seleucia, el Apamea: obús autopropulsado de ciento cincuenta y cinco. Torre deshabitada con cargador automático, tubo largo con camisa térmica
y dos rejas atrás que se clavan para tirar. Apamea era la ciudad donde los seléucidas criaban sus elefantes de guerra: queda el nombre y nada más."""
from zsl_estilo import *

ANIMS = FASES
OR = Oruga(1.12, 5, 21, 1.75)
XO = 3.62
_m = ((2.7, 2.95), (4.5, 3.05), (4.62, 3.55), (4.25, 4.25), (3.5, 4.45))
SEC = [(10.4, ((2.2, 2.3), (3.6, 2.4), (3.9, 2.65), (3.7, 2.85), (3.2, 2.95))), (6.9, ((2.7, 2.9), (4.5, 3.0), (4.62, 3.45), (4.2, 4.05), (3.5, 4.25))), (4.4, _m), (-2.0, _m), (-8.6, _m), (-9.9, ((2.5, 2.9), (4.2, 3.05), (4.35, 3.5), (4.0, 4.1), (3.3, 4.3)))]
TORRE, CANON = (0, -3.0, 4.5), (0, 4.3, 2.0)
ALZA = 9
REJA = (2.3, -10.0, 2.6)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", ("arena", "arena", "arena_c", "arena", "arena_o"), ("arena", "arena", "arena", "arena", "arena")], (None, "arena", "arena", "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    # faldones por tramos, con bisagras arriba
    for i, y in enumerate((6.9, 4.1, 1.3, -1.5, -4.3, -7.1)):
        F = Cara(o, (4.63, y, 2.45), Y, Z)
        if i == 1:
            F.sello(0, .05, 2.6, 1.45, .52, .22)
        else:
            F.panel(0, .05, 2.6, 1.45, ("arena_c", 0, "arena", "arena_c", "arena", "arena_o")[i], .2)
            if i in (2, 4):
                F.caja(0, .12, 1.7, .16, .05, "arena_o", .125, .02); F.caja(0, -.2, 1.7, .16, .05, "arena_o", .125, .02)
        [F.bisagra(d, .84, .4) for d in (-.75, .75)]
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(2, 3); F.panel(1.5, 0, 2.4, .56, "arena_o", .1); F.cierre(1.5, 0, .12); F.panel(-1.4, 0, 2.6, .56, "arena_c", .1); F.manija(-1.4, 0, .5)
    F = f(3, 3); F.rejilla(-1.6, 0, 2.4, .56, 4); F.panel(1.4, 0, 2.6, .56, "arena_o", .1); F.cierre(.6, 0, .12); F.cierre(2.2, 0, .12)
    faro(o, (2.9, 9.8, 3.35), .85); ancla_remolque(o, (1.6, 10.55, 2.1)); o.caja((3.9, -9.98, 3.6), (.5, .1, .24), "roja", b=.02);
    a, b = pt(2, 4), pt(4, 4); o.tubo([a + V([.03, 0, .03]), b + V([.03, 0, .03])], .05, "grafito", 5)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.2, z0), (2.7, z0 + .5), (2.7, 3.1), (-2.7, 3.1), (-2.7, z0 + .5), (-2.2, z0), (0, z0))] for y, z0 in ((9.6, 1.9), (8.2, 1.05), (-8.6, 1.05), (-9.7, 1.8))], "negro2")
    # glacis: chapas, escotilla, traba del tubo rebatida
    F = Cara.entre(o, (3.2, 10.4, 2.95), (-3.2, 10.4, 2.95), (-3.5, 6.9, 4.25), (3.5, 6.9, 4.25), .0); F.placa(0, 0, 6.5, 3.6, "arena", .06, .3); F.panel(0, -.95, 5.2, 1.2, "arena_c", .25, .1); herramientas(F.sobre(.12), 0, -.8, 2.8)
    F.escotilla(1.95, .75, .72, vision=3); F.rejilla(-1.6, .75, 2.4, 1.5, 6)
    o.tubo([F(.55, 1.5, .1), F(.42, .2, .16)], .1, "grafito", 6); o.tubo([F(-.0, 1.5, .1), F(.2, .2, .16)], .1, "grafito", 6); F.caja(.3, .1, .8, .3, .24, "grafito", .05, .05)
    T = Cara(o, (0, 0, 4.51), X, Y); T.rejilla(-2.2, 5.6, 2.0, 1.5, 6); T.escotilla(2.1, 5.5, .62); T.cil(0, TORRE[1], 3.25, .1, "grafito", -.04, 30, .02)
    F = Cara(o, (0, -9.93, 3.55), X, Z); F.panel(0, .1, 3.4, 1.2, "arena", .25); G = F.sobre(.125); G.puerta(0, .1, 2.2, .95, "arena_o", 4, .16)
    antena_l(o, (-3.2, -9.0, 4.4), 4.2)


def reja(o):
    """Pala de anclaje, mitad derecha: dos brazos, el cilindro y la hoja dentada. Origen en el perno."""
    o.en("reja", "reja")
    for d in (-.7, .7):
        o.losa([(.1, -.25), (.1, .25), (-1.5, 1.25), (-1.75, 1.0)], d - .08, d + .08, "grafito", ch=.02)
    F = Cara(o, (0, -1.62, 1.12), X, V([0, -.62, 1])); F.placa(0, .3, 2.5, 1.5, "arena_o", .14, .12); F.placa(0, .3, 1.9, 1.0, "grafito", .05, .1, .14); [F.caja((i - 2) * .52, 1.12, .3, .3, .12, "acero", .0, .03) for i in range(5)]
    o.tubo([(0, .1, .9), (0, -.75, 1.15)], .13, "negro2", 8); o.tubo([(0, -.7, 1.13), (0, -1.45, 1.4)], .08, "piston", 7)


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(5.3, 1.35, 1.6, 1.25, .5, 1.3, 2.7), (3.6, 3.0, 3.35, 2.45, .12, 1.2, 3.5), (-2.6, 3.5, 3.9, 2.95, .12, 1.3, 3.75), (-5.6, 3.4, 3.8, 2.9, .3, 1.35, 3.65), (-6.5, 2.9, 3.3, 2.5, .75, 1.45, 3.3)]
    pt = coraza(o, E, "arena_o", ["arena", "arena", "arena", "arena"], ["arena", "arena", "arena", "arena_o"], e=.07, ch=.03, junta=.016, falda=["arena_o"] * 4)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .07)
    F = f(1, 2); F.sello(1.55, .0, 2.6, 1.95, .74, .3); F.puerta(-1.35, 0, 2.7, 1.95, "arena_o", 5)
    F = f(2, 2); F.panel(0, .0, 2.4, 1.85, "arena_c", .26); F.sobre(.125).rejilla(0, .15, 1.6, 1.0, 5)
    F = f(0, 2); F.panel(0, -.05, 1.5, 1.0, "arena_c", .2)
    F = f(1, 1); F.fila(-2.8, 0, 2.8, 0, 9)
    lanzahumo(o, (1.9, 4.5, 3.05), -30, 4, False, .9)
    a, b = pt(1, 3), pt(3, 3); o.tubo([a + V([.03, 0, .05]), b + V([.03, 0, .05])], .05, "grafito", 5)
    espejar(o, k0)
    o.cil((0, 0, .06), 3.0, .2, "negro2", "z", 26)
    T = Cara(o, (0, 0, 3.82), X, Y); T.escotilla(-1.75, -.5, .74, vision=4); T.panel(1.6, -3.9, 2.0, 2.2, "arena_c", .26); T.manija(1.6, -3.9, .6); T.panel(-1.6, -3.9, 2.0, 2.2, "arena_c", .26); T.manija(-1.6, -3.9, .6); T.rejilla(0, -1.9, 1.2, 1.6, 5); T.fila(-2.2, 2.1, 2.2, 2.1, 9)
    T.cil(1.5, .0, 1.05, .06, "arena_o", -.02, 20, .02)
    F = Cara(o, (0, -6.54, 2.35), X, Z); F.panel(0, .0, 4.4, 1.7, "arena", .3); G = F.sobre(.125); G.puerta(0, 0, 2.4, 1.35, "arena_o", 4); [G.tapa(s * 1.75, .3, .2) for s in (1, -1)]
    canasto(o, (0, -7.05, 1.0), (5.4, 1.0, .85))
    visor(o, (-1.0, 2.7, 3.55), .85); antena_l(o, (2.3, -5.7, 3.7), 3.8)
    k = Cara(None, (0, -6.62, 3.05), X, Z); rotulo(o, k.q(-1.6, .0, .1), "ΣΛ 31", .3, "rotulo_o")
    # tubo: cuna, camisa por tramos, evacuador y freno de boca de tres cámaras
    o.en("canon", "canon")
    o.caja((0, .5, 0), (1.9, 1.5, 1.5), "arena_o", b=.2); o.caja((0, 1.35, 0), (1.45, .6, 1.2), "grafito", b=.12); [o.cil((x, 1.75, .42), .13, 1.5, "piston", "y", 9) for x in (-.42, .42)]
    o.caja((0, 1.9, .55), (.5, .7, .42), "arena_o", b=.06); o.cil((0, 2.27, .58), .14, .05, "lente", "y", 10)
    C = lambda y0, y1, r0, r1, m, n=16: o.torno((0, y0, 0), [(r0, 0), (r1, y1 - y0)], m, "y", n, tapas=False)
    C(1.6, 3.0, .56, .5, "grafito"); y = 3.0
    for i in range(4):
        C(y, y + 1.75, .42, .4, "arena_c" if i % 2 else "arena"); o.cil((0, y + 1.82, 0), .43, .16, "grafito", "y", 16, b=.03); y += 1.9
    o.torno((0, y, 0), [(.36, 0), (.52, .25), (.52, 1.25), (.36, 1.5)], "arena_o", "y", 16, tapas=False); C(y + 1.5, y + 4.4, .33, .3, "tubo"); y += 4.3
    for i in range(3):
        o.torno((0, y + i * .52, 0), [(.3, 0), (.45, .08), (.45, .34), (.3, .42), (.3, .52)], "grafito", "y", 14, tapas=False)
        for s in (1, -1):
            o.caja((s * .4, y + i * .52 + .21, 0), (.14, .2, .42), "hueco")
    o.torno((0, y + 1.56, 0), [(.44, 0), (.44, .16), (.24, .18)], "grafito", "y", 14, tapas=False); o.cil((0, y + 1.7, 0), .25, .06, "hueco", "y", 12)


LARGO = 3.0 + 7.6 + 4.3 + 1.75


def construir():
    o = Obra()
    casco(o); medio(o); reja(o); torre(o); tren(o, OR, XO)
    estacion(o, "arma", "arma", L=2.8, r=.085, humo=False)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(rot("x", ALZA), V(TORRE) + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * .85, V(TORRE) + V([1.5, 0, 3.86])), igual)]
    o.copias["reja"] = [(mat(None, REJA), igual), (ESX @ mat(None, REJA), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (22, 44)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    c = V(TORRE) + V(CANON); a = V(TORRE) + V([1.5, 0, 3.86])
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + rot("x", ALZA) @ V([0, LARGO, 0]))), "arma": ("torre", tuple(a)), "reja": ("hull", (0, REJA[1], REJA[2]))}
    huesos_tren(H, OR, XO)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .8, tiros=TIROS if a == "attack" else (), empuje=.12)
    p["torre"] = (rot("z", 5 * math.sin(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", -ALZA + 2 if a == "move" else 0), (0, 0, 0)); p["arma"] = (rot("z", 25 * math.sin(w + 1) - 25 * math.sin(1)) if a == "idle" else I3, (0, 0, 0)); p["reja"] = (I3, (0, 0, 0))
    if a == "attack":
        k = suave(f, 0, 14) - suave(f, 57, 71); R = rot("x", 24 * k); e = max(golpe(f, c, 1.4, 11) for c in TIROS)
        p["canon"] = (R, tuple(R @ rot("x", ALZA) @ V([0, -1.7 * e, 0]))); p["reja"] = (rot("x", 78 * k), (0, 0, 0))
    pose_tren(p, OR, a, t)
    return p
