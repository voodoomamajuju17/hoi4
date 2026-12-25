"""Antitanque de Nueva Seleucia, la Sarisa: cazacarros con cañón de rieles. Casco bajo de orugas, montaje partido sin tripulación, y atrás los condensadores con sus
radiadores. El nombre es el de la pica de la falange: seis metros de alcance antes de que el otro llegue."""
from zsl_estilo import *

ANIMS = FASES
OR = Oruga(1.05, 5, 19, 1.6)
XO = 3.3
_m = ((2.45, 2.75), (4.1, 2.85), (4.25, 3.3), (3.8, 3.9), (3.1, 4.05))
SEC = [(9.2, ((1.9, 2.1), (3.2, 2.2), (3.45, 2.4), (3.25, 2.55), (2.8, 2.62))), (5.4, ((2.45, 2.7), (4.1, 2.8), (4.25, 3.2), (3.8, 3.7), (3.1, 3.85))), (3.4, _m), (-2.2, _m), (-7.4, _m), (-8.6, ((2.2, 2.7), (3.8, 2.85), (3.95, 3.25), (3.6, 3.75), (2.9, 3.9)))]
TORRE, CANON = (0, .6, 4.1), (0, .3, 1.25)
LARGO = 12.6


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", ("arena", "arena", "arena_c", "arena", "arena_o"), "arena"], (None, "arena", "arena", "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    for i, y in enumerate((5.6, 2.9, .2, -2.5, -5.2)):
        F = Cara(o, (4.26, y, 2.25), Y, Z); m = ("arena_c", "arena", "arena_o", "arena", "arena_c")[i]
        if i == 1:
            F.sello(0, .05, 2.5, 1.4, .5, .22)
        else:
            F.panel(0, .05, 2.5, 1.4, m, .2)
            if i % 2 == 0:
                [F.caja(u, .05, .16, .95, .05, "arena_o" if m != "arena_o" else "arena", .125, .02) for u in (-.7, -.23, .23, .7)]
        [F.bisagra(d, .82, .4) for d in (-.7, .7)]
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(2, 3); F.panel(1.4, 0, 2.2, .5, "arena_o", .1); F.cierre(1.4, 0, .12); F.panel(-1.2, 0, 2.4, .5, "arena_c", .1); F.manija(-1.2, 0, .5)
    faro(o, (2.45, 8.7, 2.98), .8); ancla_remolque(o, (1.4, 9.3, 1.9), .9); lanzahumo(o, (3.2, 5.1, 3.95), -38, 4, True, .85); o.caja((3.55, -8.68, 3.35), (.5, .1, .22), "roja", b=.02)
    a, b = pt(2, 4), pt(4, 4); o.tubo([a + V([.03, 0, .03]), b + V([.03, 0, .03])], .05, "grafito", 5)
    # banco de condensadores: tres módulos con aletas de aluminio y cables gruesos
    for i, y in enumerate((-3.4, -5.1, -6.8)):
        o.caja((1.75, y, 4.75), (2.3, 1.5, 1.35), "arena_o", b=.12); o.caja((1.75, y, 5.46), (2.0, 1.2, .1), "grafito", b=.03)
        for k in range(7):
            o.caja((1.75 + (k - 3) * .27, y, 5.6), (.07, 1.1, .3), "acero")
        F = Cara(o, (2.9, y, 4.75), Y, Z); F.placa(0, 0, 1.15, .95, "arena_c", .06, .12); F.bul([(i_ * .45, j * .35) for i_ in (1, -1) for j in (1, -1)], .06, .04); F.franja(-.2, .1, .5, .12, "ambar", .06); F.aviso(.1, -.12, .06, .22, .6)
        o.tubo([(1.2, y + .75, 5.0), (.75, y + .85, 5.1), (.5, y + 1.3, 4.9), (.45, -1.7, 4.75), (.4, -.9, 4.9)], .13, "negro2", 7)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.0, z0), (2.45, z0 + .5), (2.45, 2.9), (-2.45, 2.9), (-2.45, z0 + .5), (-2.0, z0), (0, z0))] for y, z0 in ((8.6, 1.8), (7.3, 1.0), (-7.4, 1.0), (-8.5, 1.7))], "negro2")
    F = Cara.entre(o, (2.8, 9.2, 2.62), (-2.8, 9.2, 2.62), (-3.1, 5.4, 3.85), (3.1, 5.4, 3.85), .0); F.placa(0, 0, 5.7, 3.9, "arena", .06, .35)
    F.panel(0, -1.05, 4.6, 1.3, "arena_c", .28); F.escotilla(1.55, .85, .7, vision=3); F.panel(-1.4, .85, 2.0, 1.5, "arena_o", .22); F.manija(-1.4, .85, .5); herramientas(F.sobre(.125), 0, -.92, 2.6)
    T = Cara(o, (0, 0, 4.1), X, Y); T.cil(0, TORRE[1], 2.25, .1, "grafito", -.03, 26, .02); T.rejilla(0, -7.8, 3.4, .7, 3); T.fila(-2.4, 3.1, 2.4, 3.1, 9)
    F = Cara(o, (0, -8.63, 3.2), X, Z); F.panel(0, .05, 5.0, 1.15, "arena", .25); G = F.sobre(.125); G.rejilla(-1.2, .05, 2.1, .85, 5); G.puerta(1.2, .05, 2.0, .85, "arena_o", 3, .14)
    canasto(o, (0, -9.15, 2.7), (4.2, .95, .8))
    antena_l(o, (-2.6, -8.1, 4.0), 4.4); visor(o, (2.35, 1.9, 4.05), .8)


def torre(o):
    """Montaje partido: dos cachetes con la cuna en el medio."""
    o.en("torre", "torre")
    k0 = len(o.partes)
    P = lambda y, a, b, z0, z1, z2: [V([.62, y, z0]), V([a, y, z0]), V([a + .25, y, z1]), V([b, y, z2]), V([.62, y, z2])]
    SE = [P(3.3, 1.0, .9, .35, .8, 1.15), P(1.7, 1.75, 1.35, .12, .8, 1.95), P(-1.4, 1.95, 1.5, .12, .85, 2.2), P(-2.7, 1.6, 1.3, .35, .9, 1.9)]
    o.loft([q + [q[0]] for q in SE], "arena_o")
    for i in range(3):
        a, b = SE[i], SE[i + 1]; m = ("arena_c", "arena", "arena")[i]
        for j, mm in ((1, "arena_o"), (2, m), (3, m)):
            o.chapa([b[j], a[j], a[j + 1], b[j + 1]], mm, e=.06, ch=.025, junta=.015)
    F = Cara.entre(o, SE[2][2], SE[1][2], SE[1][3], SE[2][3], .06); F.panel(.0, 0, 2.2, .95, "arena_o", .18); F.manija(0, .15, .5)
    o.cil((.72, .3, 1.25), .5, .3, "grafito", "x", 14, b=.05)
    espejar(o, k0)
    o.cil((0, 0, .08), 1.95, .2, "negro2", "z", 24); o.caja((0, -.6, .42), (1.3, 3.4, .5), "grafito", b=.06)
    visor(o, (-1.05, -.6, 2.12), .85); antena_l(o, (1.1, -1.9, 2.05), 3.0); T = Cara(o, (0, 0, 2.2), X, Y); T.escotilla(1.02, -.45, .36)


def canon_(o):
    """Cañón de rieles: dos rieles de cobre encajados en una viga de material compuesto, con abrazaderas; la boca abierta. Origen en los muñones, hacia +Y."""
    o.en("canon", "canon")
    # recámara y bus de corriente
    o.caja((0, -1.3, 0), (1.1, 2.6, 1.1), "arena_o", b=.12); o.caja((0, -2.75, 0), (.9, .4, .85), "grafito", b=.08); [o.cil((x, -3.0, z), .16, .3, "cobre", "y", 9, b=.03) for x in (-.24, .24) for z in (-.2, .2)]
    [o.caja((s * .58, -1.3 + .5 * k, 0), (.08, .22, .7), "grafito") for s in (1, -1) for k in range(-2, 3)]
    for s in (1, -1):
        o.tubo([(s * .24, -3.1, -.2), (s * .28, -3.5, -.35), (s * .4, -3.3, -.75), (s * .42, -2.4, -.95)], .13, "negro2", 7)
    # viga superior e inferior, rieles a los costados del ánima
    L = LARGO
    for z in (.3, -.3):
        P4 = ((-.36, -.15), (-.36, .15), (.36, .15), (.36, -.15), (-.36, -.15))
        o.loft([[V([x * k, y, z + (zz * k if zz * z > 0 else zz)]) for x, zz in P4] for y, k in ((.0, 1.05), (L * .5, .95), (L - .2, .82))], "tubo")
        o.caja((0, L * .22, z * 1.62), (.62, L * .4, .1), "arena", b=.03)
    for s in (1, -1):
        o.caja((s * .235, L * .5, 0), (.16, L - .3, .3), "cobre"); o.caja((s * .32, L * .46, 0), (.05, L * .86, .16), "negro2")
    o.caja((0, L * .3, 0), (.3, L * .6, .28), "hueco")
    n = 9
    for i in range(n):
        y = .5 + (L - 1.6) * i / (n - 1); k = 1.02 - .16 * i / (n - 1)
        o.caja((0, y, .0), (.9 * k, .22, 1.06 * k), "arena_o" if i % 3 == 0 else "grafito", b=.05); [o.bulon((s * .45 * k, y, z * k), (s, 0, 0), "acero", .07, .05) for s in (1, -1) for z in (-.35, 0, .35)]
    # caño de refrigeración y sensor de boca
    o.tubo([(.34, .2, .62), (.32, L * .45, .56), (.28, L - 1.6, .48)], .05, "grafito", 6); o.caja((0, L - .75, .52), (.26, .4, .16), "grafito", b=.03)
    for z in (.3, -.3):                                              # puntas cortas, abiertas
        o.loft([[V([x, L - .2 + y, z + zz * c + d * (1 if z > 0 else -1)]) for x, zz in ((-.3, -.12), (-.3, .12), (.3, .12), (.3, -.12), (-.3, -.12))] for y, c, d in ((0, 1, 0), (.3, .55, .03))], "grafito")


def construir():
    o = Obra()
    casco(o); medio(o); torre(o); canon_(o); tren(o, OR, XO)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(rot("x", 2), V(TORRE) + V(CANON)), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (20, 46)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    c = V(TORRE) + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + rot("x", 2) @ V([0, LARGO + .2, 0])))}
    huesos_tren(H, OR, XO)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .9, tiros=TIROS if a == "attack" else (), empuje=.09)
    p["torre"] = (rot("z", 7 * math.sin(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 12 * suave(f, 0, 12) - 21 * suave(f, 28, 40) + 9 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2.2 * suave(f, 0, 12) - 2.2 * suave(f, 58, 71)), (0, -.95 * max(golpe(f, c, 1.2, 9) for c in TIROS), 0))
    pose_tren(p, OR, a, t)
    return p
