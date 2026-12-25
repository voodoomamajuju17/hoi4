"""Blindado ligero de Nueva Seleucia, el Escorpión: explorador de seis ruedas. Casco bajo, sin ventanas, torre deshabitada con un cañón de cuarenta y dos misiles, y
atrás un mástil telescópico que asoma el radar por encima de la duna: de ahí el nombre."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.72, 1.2, 3.3
EJES = [6.0, .6, -4.8]
_m = ((2.4, 3.6), (3.75, 3.72), (3.95, 4.25), (3.4, 5.2), (2.75, 5.45))
SEC = [(9.6, ((1.3, 2.75), (1.9, 2.85), (2.05, 3.15), (1.95, 3.38), (1.75, 3.46))), (7.7, ((1.9, 2.95), (3.0, 3.2), (3.25, 3.75), (2.95, 4.25), (2.45, 4.4))), (4.0, ((2.4, 3.6), (3.7, 3.72), (3.9, 4.25), (3.35, 5.15), (2.7, 5.4))),
       (-3.2, _m), (-7.4, _m), (-8.8, ((2.2, 3.5), (3.45, 3.75), (3.65, 4.25), (3.2, 5.0), (2.6, 5.2)))]
TORRE, CANON = (0, .2, 5.5), (0, 1.7, 1.02)
MASTIL = (1.7, -6.6, 5.45)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", ("arena_o", "arena", "arena", "arena", "arena_o"), ("arena", "arena_c", "arena", "arena", "arena_o"), ("arena", "arena", "arena", "arena_o", "arena")], (None, "arena", "arena", "arena_o", "arena"), base="arena_o", e=.06, ch=.025, junta=.015)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(2, 3); F.panel(2.3, 0, 2.2, .86, "arena_c", .14); F.sello(-.15, 0, 2.3, .9, .33, .16); F.rejilla(-2.45, 0, 1.9, .82, 5); F.manija(2.3, 0, .5)
    F = f(3, 3); F.puerta(.1, 0, 2.9, .88, "arena_o", 5, .16)
    F = f(1, 3); F.panel(.1, 0, 2.6, .62, "arena_c", .12); F.manija(.1, 0, .5)
    F = f(0, 3); F.ventana(.05, .02, .9, .44, .1, "arena_o")
    F = f(2, 2); [F.caja(u, 0, 1.5, .3, .05, "arena_o", 0, .015) for u in (-2.4, 0, 2.4)]; F.fila(-3.4, 0, 3.4, 0, 9)
    barreros(o, EJES, RR, 2.45, 3.85, 3.7); suspension(o, EJES, RX, RR, 2.7, 1.7)
    F = Cara(o, (3.86, -2.05, 3.05), Y, Z); F.panel(0, .1, 1.5, 1.05, "arena_o", .16); F.cierre(0, .1, .125)
    faro(o, (1.75, 9.35, 3.72), .8); ancla_remolque(o, (1.1, 9.7, 2.75), .8); lanzahumo(o, (2.9, 4.6, 5.25), -34, 4, False, .8)
    o.caja((3.72, -7.9, 4.6), (.1, .3, .5), "roja", b=.02); o.caja((3.45, 6.9, 3.95), (.08, .36, .16), "ambar", b=.02)
    a, b = pt(2, 4), pt(4, 4); o.tubo([a + V([.05, 0, .03]), b + V([.05, 0, .03])], .05, "grafito", 5)
    rollo(o, (3.15, -5.3, 5.55), 2.6, .24, "y")


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (.9, z0), (2.0, 2.6), (2.35, 3.65), (-2.35, 3.65), (-2.0, 2.6), (-.9, z0), (0, z0))] for y, z0 in ((8.6, 2.3), (7.2, 1.45), (-7.4, 1.45), (-8.7, 2.1))], "negro2")
    for y in EJES:
        o.cil((0, y, RR), .16, 5.8, "grafito", "x", 8)
    # glacis: escotilla de quien maneja con periscopios, faja de blindaje y malacate
    F = Cara.entre(o, (2.45, 7.7, 4.4), (-2.45, 7.7, 4.4), (-2.7, 4.0, 5.4), (2.7, 4.0, 5.4), .06); F.escotilla(1.25, .1, .74, vision=3); F.rejilla(-1.2, .3, 1.9, 1.9, 7); F.manija(-1.2, -1.0, .5)
    G = Cara.entre(o, (1.75, 9.6, 3.46), (-1.75, 9.6, 3.46), (-2.45, 7.7, 4.4), (2.45, 7.7, 4.4), .0); G.placa(0, 0, 3.9, 1.95, "arena_c", .1, .3); G.sobre(.1).panel(0, -.05, 2.6, 1.2, "arena", .2); herramientas(G.sobre(.22), 0, .1, 2.0); G.fila(-1.6, .8, 1.6, .8, 7, .1)
    o.caja((0, 9.75, 2.75), (3.4, .4, .4), "grafito", b=.07); o.cil((0, 10.0, 2.75), .19, .7, "tubo", "x", 10)
    # techo atrás: motor, mástil, canasto
    T = Cara(o, (0, 0, 5.51), X, Y); T.rejilla(-1.0, -5.0, 2.6, 1.7, 7); T.rejilla(-1.0, -7.0, 2.6, 1.3, 5); T.panel(1.45, -4.6, 1.5, 1.5, "arena_o"); T.manija(1.45, -4.6, .5)
    o.cil((0, TORRE[1], 5.52), 2.35, .12, "grafito", "z", 26, b=.03)
    antena_l(o, (-2.35, -7.9, 5.35), 4.4)
    F = Cara(o, (0, -8.83, 4.35), X, Z); F.panel(0, 0, 5.0, 1.3, "arena", .3); G = F.sobre(.125); G.puerta(-1.1, 0, 1.8, 1.0, "arena_o", 3, .16); G.rejilla(1.1, 0, 1.8, .9, 5); [G.caja(s * 2.25, .2, .24, .42, .08, "roja", 0, .03) for s in (1, -1)]
    for s in (1, -1):
        ancla = (s * 1.6, -8.95, 3.4); o.caja(ancla, (.26, .3, .4), "grafito", b=.04); bidon(o, (s * 2.15, -9.25, 3.95), g=90) if s < 0 else None
        a, b = V([s * 3.75, 0, 3.72]), V([s * 3.95, 0, 4.25]); k = Cara(None, V([s * 3.92, -5.4, 3.98]), Y * s, b - a); rotulo(o, k.q(0, 0, .02), "ΣΛ 12", .36, "rotulo")
    # mástil: base fija
    o.caja((MASTIL[0], MASTIL[1], 5.62), (1.2, 1.2, .3), "grafito", b=.05); o.cil((MASTIL[0], MASTIL[1], 6.3), .34, 1.2, "arena_o", "z", 12, b=.03); [o.tubo([(MASTIL[0] + .5 * math.cos(t), MASTIL[1] + .5 * math.sin(t), 5.7), (MASTIL[0] + .28 * math.cos(t), MASTIL[1] + .28 * math.sin(t), 6.6)], .05, "grafito", 5) for t in (.8, 2.4, 4.0, 5.5)]


def mastil(o):
    """Tramo telescópico y cabeza: radar plano, óptica y enlace. Origen al pie del mástil."""
    o.en("mastil", "mastil")
    o.cil((0, 0, 1.75), .25, 2.2, "acero", "z", 12); o.cil((0, 0, 2.9), .3, .16, "grafito", "z", 12, b=.03); o.cil((0, 0, 3.5), .18, 1.2, "piston", "z", 10); o.tubo([(.22, -.3, .7), (.42, -.34, 1.8), (.3, -.3, 3.0), (.1, -.24, 4.0)], .05, "negro2", 5)
    o.en("cabeza", "cabeza")
    o.cil((0, 0, .1), .4, .24, "grafito", "z", 12, b=.04); o.caja((0, -.05, .62), (.9, .8, .85), "arena", b=.09)
    F = Cara(o, (0, .36, .95), -X, V([0, -.18, 1])); F.placa(0, .1, 1.7, 1.15, "arena_o", .22, .2); F.placa(0, .1, 1.5, .95, "grafito", .04, .14, .22); [F.caja((i - 2) * .27, .1 + j * .27, .22, .21, .03, "negro2", .25, .01) for i in range(5) for j in (-1, 0, 1)]
    o.caja((.62, .1, .55), (.42, .62, .56), "arena_o", b=.06); o.cil((.62, .43, .55), .16, .05, "lente", "y", 10); o.caja((-.62, .1, .55), (.42, .62, .56), "arena_o", b=.06); o.cil((-.62, .43, .55), .11, .05, "vidrio", "y", 10); antena_l(o, (.3, -.35, 1.0), 1.5)


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(2.7, .75, .95, .7, .28, .72, 1.1), (1.5, 1.75, 2.05, 1.35, .16, .7, 1.7), (-1.4, 1.95, 2.3, 1.55, .16, .75, 1.85), (-3.0, 1.75, 2.0, 1.4, .3, .8, 1.75), (-3.5, 1.4, 1.6, 1.15, .5, .85, 1.55)]
    pt = coraza(o, E, "arena_o", ["arena", "arena", "arena_c", "arena"], ["arena_c", "arena", "arena", "arena"], e=.06, ch=.025, junta=.015, falda=["arena_o"] * 4)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(1, 2); F.panel(.7, -.02, 1.1, .84, "arena_o", .14); F.panel(-.65, -.02, 1.25, .84, "arena", .14); F.manija(-.65, .12, .45)
    F = f(2, 2); F.rejilla(0, 0, 1.0, .7, 4)
    lanzahumo(o, (1.75, -2.4, 1.6), -70, 4, False, .8)
    espejar(o, k0)
    o.cil((0, 0, .08), 1.9, .16, "negro2", "z", 22)
    T = Cara(o, (0, 0, 1.9), X, Y); T.escotilla(-.75, -.9, .52); T.panel(.8, -1.9, .95, 1.2, "arena_o", .14); T.manija(.8, -1.9, .4); T.fila(-1.2, .9, 1.2, .9, 6)
    visor(o, (.75, -.35, 1.88), .95)
    # el par de misiles, en un cajón del costado izquierdo; munición y canasto atrás
    tubos(o, (-2.62, .1, 1.45), .3, 3.0, 1, 2, "arena", .66, "arena_o"); o.caja((-2.15, 0, 1.2), (.5, 1.0, .3), "grafito", b=.04)
    canasto(o, (0, -4.05, .55), (2.6, 1.0, .75))
    antena_l(o, (1.2, -2.9, 1.75), 3.2)
    # cañón de cuarenta con su camisa
    o.en("canon", "canon")
    o.caja((0, .55, 0), (1.15, 1.2, .8), "arena_c", b=.12); o.caja((0, 1.2, 0), (.78, .3, .62), "grafito", b=.06); canon(o, 1.3, 0, 6.4, .15, "tubo", "grafito", freno=True, n=12, funda="grafito"); o.cil((.38, 1.4, .14), .07, .7, "tubo", "y", 7)


def construir():
    o = Obra()
    casco(o); medio(o); mastil(o); torre(o); llantas(o, EJES, RX, RR, RW)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]
    o.copias["mastil"] = [(mat(None, MASTIL), igual)]; o.copias["cabeza"] = [(mat(None, V(MASTIL) + V([0, 0, 4.1])), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (14, 22, 30, 46, 54, 62)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    c = V(TORRE) + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, 7.8, 0]))), "mastil": ("hull", MASTIL), "cabeza": ("mastil", tuple(V(MASTIL) + V([0, 0, 4.1])))}
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, tiros=TIROS if a == "attack" else (), empuje=.03)
    p["canon"] = (I3, (0, 0, 0))
    if a == "attack":
        g = 24 * suave(f, 0, 10) - 44 * suave(f, 33, 43) + 20 * suave(f, 63, 71); p["torre"] = (rot("z", g), (0, 0, 0)); p["canon"] = (I3, (0, -.5 * max(golpe(f, c, 1., 5) for c in TIROS), 0))
    else:
        p["torre"] = (rot("z", 14 * math.sin(w)) if a == "idle" else I3, (0, 0, 0))
    p["mastil"] = (I3, (0, 0, -1.7 if a == "move" else 0)); p["cabeza"] = (rot("z", 40 * math.sin(w)) if a != "move" else I3, (0, 0, 0))
    rodar(p, a, t, w, 3)
    return p
