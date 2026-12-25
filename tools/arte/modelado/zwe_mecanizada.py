"""Mecanizada de Eurasia, la Teplushka: así se llamaba el vagón de carga con estufa que llevó a media Rusia de un frente al otro. Este sigue siendo un vagón, con sus topes y su puerta corrediza,
montado sobre dos bogies de orugas y forrado de acero y durmientes. Adentro la estufa está prendida; afuera, una torre sin gente con cañón de 30 mm."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .4, 4.4), 92), "arriba": ((-26, 34, 50), (0, .2, 3.4), 86), "costado": ((62, 8, 10), (0, .4, 4.6), 94), "atras": ((34, -48, 24), (0, -.4, 4.4), 90)}
R = .78
RU = (1.75, 0, -1.75)
OR = Cadena([(-3.45, 1.75, .85), (3.45, 1.75, .85), (RU[0], R + .24, R + .09), (RU[-1], R + .24, R + .09)], n=32, ancho=1.65, ruedas=RU, R=R, XO=2.85)
SITIO = {"F": (0, 5.6), "T": (0, -5.6)}
TR = Trenes(OR, SITIO, cubo="remiendo", disco="arena_o")
Y0, Y1, ZB, ZT, WB = 9.6, -10.2, 2.95, 7.7, 3.5
TORRE, CANON, LC = (0, 3.2, 8.55), (0, 1.2, 1.0), 7.4
FLAG = (-2.6, -9.4, 13.0)


def caja_(o):
    o.en("caja", "hull"); k0 = len(o.partes)
    techo = [(WB, ZT), (3.1, ZT + .55), (1.7, ZT + .85), (0, ZT + .92)]
    o.loft([[V([x, y, z]) for x, z in ((0, ZB - .5), (2.2, ZB - .5), (WB, ZB), *techo)] for y in (7.6, Y1)], "arena_o")
    o.loft([[V([x, y, z]) for x, z in P] for y, P in ((Y0, ((0, 2.6), (2.0, 2.6), (2.7, 3.0), (2.7, 5.0), (2.5, 5.6), (1.6, 6.0), (0, 6.1))), (7.6, ((0, ZB - .5), (2.2, ZB - .5), (WB, ZB), *techo)))], "arena_o")
    F = Cara(o, (WB, -1.3, 0), Y, Z); u = lambda y: y + 1.3; h = ZT - ZB
    # costado: tablones viejos entre los parantes de acero; puerta corrediza en el medio; durmientes abajo
    for a, b, k in ((7.55, 2.2, 1), (-3.4, -10.15, 2)):
        L = a - b; m = u((a + b) / 2); F.placa(m, ZB + h / 2, L, h - .08, "hollin", .07, 0); n = 7
        for i in range(n):
            F.caja(m, ZB + 1.75 + (h - 1.95) * (i + .5) / n, L - .1, (h - 1.95) / n * .9, .12, "tabla", .06, .02)
        for i in range(4):
            F.caja(u(a - .15 - (L - .3) * i / 3), ZB + h / 2, .26, h - .1, .3, "arena", .04, .04)
        durmientes(F, m, ZB + .78, L - .5, 1.4, 3, .3, k)
        [(F.caja(m + s * L / 6 * 2 * j, ZB + 3.55, 1.0, .62, .1, "grafito", .16, .03), F.caja(m + s * L / 6 * 2 * j, ZB + 3.6, .72, .13, .03, "brasa", .26), F.caja(m + s * L / 6 * 2 * j, ZB + 3.98, 1.05, .09, .3, "arena_o", .16, .02)) for s, j in ((1, 1), (-1, 1))]
    D = F.sobre(.12); y = u(-.6); D.placa(y, ZB + h / 2, 5.4, h - .1, "hollin", .06, 0); D.placa(y - .1, ZB + h / 2 - .05, 4.6, h - .5, "remiendo", .24, .15); [D.caja(y - .1 + s * 1.05, ZB + h / 2 - .05, .2, h - .7, .14, "hollin", .22, .03) for s in (1, -1)]
    [D.caja(y - .1, z, 4.4, .2, .14, "hollin", .22, .03) for z in (ZB + .75, ZT - .85)]; D.caja(y, ZT - .12, 6.6, .22, .34, "acero", 0, .03); D.caja(y, ZB + .1, 6.6, .18, .34, "acero", 0, .03); [D.cil(y - .1 + s * 1.8, ZT - .12, .24, .16, "grafito", .3, 12) for s in (1, -1)]; D.manija(y - 1.9, ZB + h / 2, .8, 90, .5)
    # techo de vagón: chapa y costillas
    for i in range(9):
        yy = 7.35 - 2.15 * i; o.tubo([(WB + .05, yy, ZT - .05), (3.13, yy, ZT + .58), (1.72, yy, ZT + .88), (0, yy, ZT + .95)], .09, "grafito", 5)
        if i < 8:
            for j, ((x0, z0), (x1, z1)) in enumerate(zip(techo, techo[1:])):
                a, b = yy - .12, yy - 2.03; o.chapa([(x0, b, z0), (x0, a, z0), (x1, a, z1), (x1, b, z1)], ("arena", "arena_c", "arena", "remiendo", "arena", "arena_o", "arena_c")[(i * 3 + j) % 7], e=.07, junta=.03, ch=.02)
    # cabina de proa: cuña con la mirilla del maquinista
    o.chapa([(WB, 7.6, ZB), (2.7, Y0, 3.0), (2.7, Y0, 5.0), (WB, 7.6, ZT)], "arena", e=.13, junta=.03); o.chapa([(WB, 7.6, ZT), (2.7, Y0, 5.0), (2.5, Y0, 5.6), (3.1, 7.6, ZT + .55)], "arena_c", e=.12, junta=.02)
    G = Cara.entre(o, (WB, 7.6, ZB), (2.7, Y0, 3.0), (2.7, Y0, 5.0), (WB, 7.6, ZT), .13); G.panel(0, -.9, 1.3, 1.1, "remiendo", .15); G.ventana(0, .75, 1.0, .62)
    o.chapa([(1.6, Y0, 6.0), (.02, Y0, 6.1), (.02, 7.6, ZT + .92), (1.7, 7.6, ZT + .85)], "arena", e=.12, junta=.02); o.chapa([(2.5, Y0, 5.6), (1.6, Y0, 6.0), (1.7, 7.6, ZT + .85), (3.1, 7.6, ZT + .55)], "arena", e=.12, junta=.02)
    # bogie: larguero y ballestas entre las orugas
    for s in SITIO.values():
        o.caja((1.55, s[1], 1.7), (.4, 4.4, .7), "grafito", b=.06); [o.caja((1.85, s[1], 1.35 + .14 * i), (.35, 2.6 - .5 * i, .11), "acero") for i in range(4)]
    espejar(o, k0)
    o.caja((0, -.3, 2.2), (2.6, 18.6, .7), "negro2", b=.06); [o.cil((0, s[1], 2.0), 1.1, .9, "grafito", "z", 16) for s in SITIO.values()]
    for s in (1, -1):                                                   # el nombre, a los dos lados de la puerta
        F = Cara(o, (s * (WB + .37), -.7, ZB + h / 2 - .05), Y * s, Z); icono(F, 0, .15, 1.55, 2.3, .0, False); H = Cara(o, (s * (WB + .28), 7.0, 0), Y * s, Z)
        o.cil((s * 2.75, .0, 2.0), .5, 3.4, "azufre", "y", 14, b=.05); trebol(Cara(o, (s * 3.27, .0, 2.0), Y * s, Z), 0, 0, .42)
    # proa: reja, topes, faro de locomotora
    F = Cara(o, (0, Y0, 0), -X, Z); F.placa(0, 4.1, 5.2, 2.1, "arena_c", .13, .15); F.placa(0, 5.5, 4.8, .8, "arena_o", .1, .1); [F.ventana(s * 1.25, 5.42, 1.9, .55) for s in (1, -1)]; farola(o, (0, Y0 + .6, 4.45), .66); trebol(F, 1.85, 4.25, .5, .14); rotulo(o, F.q(-1.85, 4.25, .14), "40", .75, "rotulo_o"); [faro(o, (s * 1.9, Y0 + .25, 3.3), .9) for s in (1, -1)]
    reja(o, Y0 - .1, 3.3, .5, 2.5, 1.2, 7, pico=.9); [tope(o, (s * 2.2, Y0 - .2, 2.75), 1, .5, .8) for s in (1, -1)]
    # popa: puerta de dos hojas, topes, leña y escalera
    F = Cara(o, (0, Y1, 0), X, Z); F.placa(0, 5.3, 6.6, 4.4, "arena_o", .08, .2); [F.puerta(s * 1.2, 5.0, 2.2, 3.5, "remiendo", 2) for s in (1, -1)]; rotulo(o, F.q(0, 7.35, .1), "ВОЛЬНАЯ ОРДА", .42); [tope(o, (s * 2.2, Y1, 2.75), -1, .5, .8) for s in (1, -1)]; gancho(o, (0, Y1, 2.5), -1); [o.caja((s * 3.0, Y1 - .15, 3.4), (.4, .1, .3), "roja", b=.02) for s in (1, -1)]; escalera(o, (2.95, Y1 - .25, 3.6), (2.95, Y1 - .25, 8.2), (1, 0, 0), "acero", .5, .5)
    # techo: estufa, leña y la escotilla
    z = ZT + .95; estufa(o, (1.9, -2.2, z - .1), 2.3, .27); T = Cara(o, (0, -1.2, z), X, Y); T.escotilla(-.6, .4, .8, "arena_c", 0)
    for i in range(3):
        for j in range(4 - i):
            o.cil(((j - (3 - i) / 2) * .62, -5.0, z + .3 + .52 * i), .29, 2.5, "tabla" if (i + j) % 3 else "durmiente", "y", 8, b=.03)
    [o.tubo([(-1.4, y, z - .1), (-.75, y, z + 1.3), (0, y, z + 1.75), (.75, y, z + 1.3), (1.4, y, z - .1)], .05, "grafito", 4) for y in (-4.3, -5.7)]; bidones(o, (-1.4, -7.9, z - .15), 3, 0, "y"); saco(o, (1.3, -7.8, z - .1), 1.4, 1.9, 1.0, "saco"); o.cil((0, TORRE[1], z - .1), 1.95, .4, "arena_o", "z", 24, b=.04)
    o.tubo([(FLAG[0], FLAG[1], 8.0), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6); antena_l(o, (2.7, -9.4, 8.2), 4.2)


def torre(o):
    """Torre chica, del último BMP que quedó: automática de 30 y dos misiles."""
    o.en("torre", "torre"); P = sim([(.75, 1.9), (1.65, .8), (1.75, -1.0), (1.2, -2.0)]); b = Bloque(o, P, .05, 1.5, [.35, .35, .3, .3, .3, .3, .35, .35], "arena", "arena_c")
    for i in range(b.n):
        F = cara_b(b, i)
        if abs(F.n[1]) < .85:
            F.placa(0, 0, F.w - .2, F.h - .2, ("arena_c", "remiendo", "arena", "arena_o")[i % 4], .1, .15)
    T = Cara(o, (0, 0, 1.5), X, Y); T.escotilla(-.45, -.6, .55, "arena_o", 0); visor(o, (.75, .1, 1.45), .75); [lanzahumo(o, (s * 1.45, 1.0, .95), -45 * s, 3, False, .7) for s in (1, -1)]
    for s in (1, -1):
        o.mover(mat(rot("x", 5), (s * 2.15, -.2, 1.35))); o.cil((0, 0, 0), .3, 3.2, "arena_o", "y", 12, b=.04); [o.cil((0, y, 0), .34, .14, "grafito", "y", 12) for y in (-1.1, 0, 1.1)]; o.cil((0, 1.62, 0), .24, .04, "remiendo", "y", 10); o.volver(); o.caja((s * 1.85, -.2, 1.05), (.5, .6, .4), "grafito", b=.04)


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.3, -.5), (.5, -.1), (.45, .4), (.28, .7)], "arena_o", "y", 14); o.cil((0, 1.4, 0), .24, 1.8, "arena", "y", 12); o.cil((0, .6 + LC / 2, 0), .13, LC - 1, "tubo", "y", 10); [o.torno((0, y, 0), [(.14, 0), (.2, .02), (.2, .12), (.14, .14)], "grafito", "y", 10, tapas=False) for y in (3.2, 4.2, 5.2)]
    o.torno((0, LC - .5, 0), [(.13, 0), (.26, .1), (.26, .75), (.1, .8), (.09, .4)], "hollin", "y", 12, tapas=False); o.cil((.38, 1.2, -.05), .08, 2.4, "tubo", "y", 8)


def construir():
    o = Obra(); caja_(o); torre(o); canon_(o); TR.modelar(o); T = V(TORRE); panio(o, "bandera", "bandera", 3.2, 2.0, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.2, 2.0))
    o.copias |= {"caja": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TIROS = (12, 15, 18, 21, 24, 44, 47, 50, 53, 56)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .6, 0]))), "bandera": ("hull", FLAG)}; TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 34, .6)], 1.3, TIROS, .05); s = math.sin; TR.pose(p, a, t, 2)
    p["canon"] = (rot("x", {"idle": 5 + 5 * s(w), "move": 0., "attack": 2.}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 10) - 40 * suave(f, 26, 42) + 24 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2.), (0, rafaga(f, TIROS, .35), 0))
    if a == "move":
        for i, n in enumerate(SITIO):                                   # cada bogie copia el terreno por su cuenta
            G = rot("x", 2.2 * s(w + i * 2.4)); c = V([0, 0, 1.9]); p[f"carro_{n}"] = (G, tuple(c - G @ c + Z * .06 * (1 + s(w + i * 2.4))))
    ondear(p, w); return p
