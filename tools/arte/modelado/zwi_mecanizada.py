"""Mecanizado del Indostán, el Rajput: un transporte de orugas con la fachada del Palacio de los Vientos. Los seis balcones de cada lado son cajas de blindaje separadas del casco, con la
celosía delante; la tropa mira para afuera y nadie la ve, que es para lo que se inventaron. Torreta de 30 mm sin dotación y almenas de blindaje reactivo todo alrededor del techo."""
from zwi_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 21), (0, .2, 4.8), 92), "arriba": ((-26, 34, 50), (0, 0, 3), 82), "costado": ((62, 6, 10), (0, 0, 5), 92), "atras": ((36, -46, 24), (0, 0, 4.4), 90), "frente": ((-14, 60, 12), (0, .6, 5), 92)}
R = 1.05
RUEDAS = tuple(6.8 - 2.6 * i for i in range(6))
OR = Cadena([(-8.8, 2.3, 1.0), (8.9, 2.3, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=64, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.2)
TORRE, CANON, LARGO = (0, .8, 8.6), (0, 1.75, .95), 7.6
MX, Z0, Z1 = 4.75, 3.75, 8.3                                             # media manga de la fachada, piso y techo
FLAG = (3.4, -9.3, 14.0)


def casco(o):
    o.en("casco", "hull")
    ys = np.linspace(8.7, -9.6, 7)
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        F = Cara(o, (5.15, (a + b) / 2, 2.85), Y, Z); F.panel(0, 0, a - b - .08, 1.5, ("rosa2", "arena")[i % 2], .1, .1); filete(F, 0, 0, a - b - .45, 1.1, .135, .05)
        dhal(F, 0, 0, .46, .13) if i % 2 else None
    o.caja((4.3, -.4, 3.62), (1.8, 19.4, .14), "arena_o", b=.03); lamina(o, [(3.3, 9.3, 3.65), (5.2, 9.3, 3.65), (5.2, 10.3, 3.0), (3.3, 10.3, 3.0)], (0, .6, 1), "escama", e=.1); o.caja((4.3, 10.3, 2.6), (1.7, .06, .75), "goma"); o.caja((4.3, -10.2, 3.0), (1.7, .06, 1.1), "goma")
    # fachada: seis balcones de arco, saledizos, con celosía y alero
    ys = [6.05 - 2.62 * i for i in range(6)]
    for i, y in enumerate(ys):
        w = 2.3; c = "violeta" if i % 2 else "escama"
        o.losa([(y - w / 2, Z0 + .35), (y + w / 2, Z0 + .35), (y + w / 2, Z1 - .75), (y - w / 2, Z1 - .75)], MX - .15, MX + .3, "arena", ch=.06); F = Cara(o, (MX + .3, y, (Z0 + Z1) / 2 - .2), Y, Z); h = Z1 - Z0 - 1.1
        arco_p(F, 0, -h / 2 + .32, w * .8, h * .86, "negro_p", 0., g=.12); F.placa(0, -h / 2 + .62, w * .86, .85, c, .1, .05); filete(F, 0, -h / 2 + .62, w * .8, .75, .1, .05); loto(o, F.q(0, -h / 2 + .62, .115), .32, "cal_p", "azafran_p", "rubia_p")
        G = Cara(o, (MX + .3, y, (Z0 + Z1) / 2 + .32), Y, Z); jali(G, 0, 0, w * .66, h * .47, .12, .42, patas=False, marco="arena_c")
        P = [(y - w / 2 - .12, Z1 - .8), (y + w / 2 + .12, Z1 - .8), (y + w / 2 - .1, Z1 - .52), (y + w * .18, Z1 - .3), (y, Z1 - .22), (y - w * .18, Z1 - .3), (y - w / 2 + .1, Z1 - .52)]; o.losa(P, MX - .1, MX + .72, "arena_c", ch=.04)    # alero de curva bengalí
        [o.caja((MX + .42, y + s * w * .42, Z0 + .22), (.34, .2, .34), "rosa2", b=.04, afina=(.5, 1)) for s in (1, -1)]
    # portón de proa y faros
    faro(o, (4.2, 9.75, 4.05), 1.0)
    F = Cara(o, (3.6, -10.02, 5.0), X, Z); F.panel(0, 0, 1.0, 1.3, "arena_o", .12); F.caja(.0, .3, .5, .34, .1, "roja", .1, .02); F.caja(.0, -.2, .5, .34, .1, "ambar", .1, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, z0, w, z1, wt: [V([x, y, z]) for x, z in ((0, z0), (2.4, z0), (3.2, z0 + .7), (3.2, 3.6), (w, 3.75), (wt, z1), (-wt, z1), (-w, 3.75), (-3.2, 3.6), (-3.2, z0 + .7), (-2.4, z0), (0, z0))]
    A = [S(10.4, 2.4, 3.6, 4.5, 3.3), S(8.6, 1.4, 4.4, 6.5, 3.7), S(7.5, 1.2, MX, Z1, 4.3), S(-9.6, 1.2, MX, Z1, 4.3), S(-10.0, 2.0, MX - .2, Z1 - .2, 4.1)]; o.loft(A, "arena_o")
    # proa
    G = Cara(o, ((0, 9.5, 5.5)), -X, V([0, -1.8, 2.0])); G.panel(0, 0, 6.4, 2.3, "arena", .25, .12); z = .155; filete(G, 0, 0, 5.9, 1.85, z, .07); hindi(o, G.q(0, -.05, z + .012), "rajput", 1.25, "cal_p", "rubia_p"); [loto(o, G.q(s * 2.5, 0, z + .012), .5) for s in (1, -1)]
    G = Cara(o, ((0, 8.05, 7.4)), -X, V([0, -1.1, 1.8])); G.placa(0, 0, 7.4, 1.75, "rosa2", .1, .2); [G.ventana(x, -.1, 1.5, .72, marco="arena_c") for x in (-2.4, 0, 2.4)]; guarda(G, 0, .62, 6.6, .32, .1)
    F = Cara(o, (0, 10.42, 3.4), -X, Z); F.placa(0, 0, 5.4, 1.5, "escama", .1, .1); F.rejilla(0, .1, 3.0, .9, 5); o.caja((0, 10.5, 2.35), (6.2, .5, .55), "arena_o", b=.1); [ancla_remolque(o, (x, 10.75, 2.2), 1.) for x in (-1.8, 1.8)]; cadenas(o, (3.0, 10.85, 2.65), (-3.0, 10.85, 2.65), 8, .2, .5); [o.cil((s * 2.2, 10.56, 3.5), .32, .12, "luz", "y", 14) for s in (1, -1)]; [o.torno((s * 2.2, 10.5, 3.5), [(.32, 0), (.4, .05), (.38, .18), (.31, .14)], "bronce", "y", 14, tapas=False) for s in (1, -1)]
    # techo y almenas
    T = Cara(o, (0, -1.0, Z1), X, Y); T.placa(0, 0, 8.2, 16.6, "rosa2", .1, .3); z = Z1 + .1
    for s in (1, -1):
        F = Cara(o, (s * 4.05, -1.1, z), Y * s, Z); merlones(F, 0, 0, 16.0, .98, 14)
    F = Cara(o, (0, -9.1, z), X, Z); merlones(F, 0, 0, 7.4, .98, 6)
    T = Cara(o, (0, 0, z), X, Y); [T.escotilla(s * 1.6, -5.9, .72, "arena_o", 0) for s in (1, -1)]; T.rejilla(-2.3, 4.9, 2.2, 2.6, 6); T.panel(2.2, 4.9, 2.2, 2.6, "violeta", .1, .08); loto(o, T.q(2.2, 4.9, .13), .85, "cal_p", "azafran_p", "rubia_p"); o.cil((0, TORRE[1], z + .15), 1.95, .36, "grafito", "z", 26); rollo(o, (0, -7.9, z + .36), 4.4, .34); bocinas(o, (0, 6.7, z), 1.0)
    # popa: rampa con arco, cartel, limón
    F = Cara(o, (0, -10.02, 4.9), X, Z); F.panel(0, .3, 4.6, 4.7, "arena", .3, .14); arco_p(F, 0, -1.8, 3.0, 3.9, "rubia_p", .18, g=.14); [F.caja(s * .75, .1, 1.2, .14, .08, "grafito", .18, .02) for s in (1, -1)]; F.caja(0, -.35, .07, 2.8, .05, "arena_o", .18); [F.manija(s * .35, -.2, .5, 90, .3) for s in (1, -1)]; [F.ventana(s * .7, .75, .7, .4) for s in (1, -1)]
    F.placa(0, 3.05, 6.0, .72, "escama", .12, .08); horn_ok(F, 0, 3.05, .4, .12); limon(o, (2.7, -10.3, 6.9)); o.caja((0, -10.3, 2.3), (6.0, .5, .5), "arena_o", b=.08); cadenas(o, (-2.9, -10.6, 2.45), (2.9, -10.6, 2.45), 8, .2, .5)
    o.tubo([(FLAG[0], FLAG[1], Z1), (FLAG[0], FLAG[1], FLAG[2] + .1)], .055, "cana", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .1), [(.03, 0), (.16, .08), (.2, .2), (.1, .34), (.01, .7)], "oro", "z", 10, tapas=False); antena_l(o, (-3.3, -8.6, z), 4.6)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.0, .8, 1.0, .7, .3, .8, 1.5), (.7, 1.6, 1.8, 1.2, .2, .85, 1.95), (-1.5, 1.6, 1.8, 1.2, .2, .85, 1.95), (-2.5, 1.2, 1.4, .9, .4, .9, 1.7)], "arena_o", ["arena", "arena", "rosa2"], ["arena_c", "arena", "rosa2"], e=.1, ch=.035, junta=.02); espejar(o, k0); o.cil((0, 0, .15), 1.7, .3, "negro2", "z", 24)
    visor(o, (.75, .5, 1.95), .95, "arena_o"); T = Cara(o, (0, -.5, 2.05), X, Y); T.escotilla(-.5, 0, .5, "arena_o", 0)
    for s in (1, -1):
        lanzahumo(o, (s * 1.55, 1.0, 1.4), -55 * s, 3, False, .8); o.caja((s * 2.0, -.6, 1.1), (.5, .9, .5), "grafito", b=.05); o.mover(mat(rot("x", 5), (s * 2.65, -.4, 1.3)))
        for z in (.36, -.36):
            o.torno((0, 0, z), [(.26, -1.9), (.32, -1.9), (.32, 1.7), (.26, 1.7)], "arena_o", "y", 12, tapas=False); o.cil((0, 1.6, z), .27, .05, "escama", "y", 12); o.cil((0, -1.8, z), .27, .05, "hueco", "y", 12)
        [o.caja((0, y, 0), (.8, .18, 1.48), "bronce" if y else "arena", b=.05) for y in (-1.3, 0, 1.2)]; o.volver()


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.2, -.6), (.6, -.45), (.72, 0), (.6, .5), (.36, .75)], "arena_o", "y", 16); [o.torno((0, .7 + .8 * i, 0), [(.34 - .03 * i, 0), (.34 - .03 * i, .66), (.38 - .03 * i, .67), (.38 - .03 * i, .78)], ("arena", "rosa2", "arena")[i], "y", 12, tapas=False) for i in range(3)]; o.torno((0, 3.0, 0), [(.17, 0), (.14, LARGO - 4.0)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.3, .15); o.cil((.58, .6, .05), .16, .5, "grafito", "y", 8)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); OR.modelar(o, "bronce", "arena_o"); panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_t")], lambda E: bandera_i(o, E, 3.0, 1.9)); T = V(TORRE)
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "bandera": [(mat(None, FLAG), igual)]}; return o


ESCAPES = ()
TIROS = (10, 13, 16, 19, 30, 33, 36, 39, 52, 55, 58, 61)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "bandera": ("hull", FLAG)}; OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 34, .6)], 1.2, TIROS, .04); s = math.sin
    p["canon"] = (rot("x", {"idle": 4 + 4 * s(w), "move": 2., "attack": 2.}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 8) - 30 * suave(f, 20, 29) + 14 * suave(f, 40, 50)), (0, 0, 0)); p["canon"] = (rot("x", 2), (0, rafaga(f, TIROS, .3), 0))
    OR.pose(p, a, t); ondear(p, w); return p
