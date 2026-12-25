"""Fortaleza de la República Última, el Elevador: el elevador de granos de un pueblo puesto sobre cuatro trenes de orugas. Los silos son las torres del castillo, la galería de
arriba es el puente de mando y de su techo sale una torre de Wardenclyffe: la bobina más grande que se hizo. No persigue a nadie. Llega, clava la hoja, se entierra y desde ese día
el pueblo está ahí. Escala: 1,5 unidades por metro."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-66, 84, 36), (0, 1.6, 13.4), 104), "arriba": ((-50, 58, 84), (0, 1, 10), 98), "costado": ((112, 10, 20), (0, 1.6, 14), 100), "atras": ((62, -82, 42), (0, 0, 12.8), 102), "cerca": ((-40, 52, 24), (0, 6, 10), 120)}
OR = Oruga(2.0, 5, 8, 4.0)
CARROS = {n: (np.eye(4) if n[1] == "D" else ESX) @ mat(None, (8.1, y, 0)) for n, y in (("FD", 9.2), ("FI", 9.2), ("TD", -7.6), ("TI", -7.6))}
_h = ((6.2, 4.9), (10.8, 5.0), (11.2, 5.9), (10.1, 8.0), (9.1, 8.4))
CAS = [(21.2, ((6.0, 4.3), (9.0, 4.4), (9.3, 4.9), (8.8, 5.6), (8.0, 5.8))), (16.6, ((6.2, 4.9), (10.6, 5.0), (11.0, 5.9), (9.9, 7.8), (8.9, 8.2))), (11.6, _h), (5.8, _h), (0., _h), (-5.8, _h), (-11.6, _h), (-17.6, _h), (-19.4, ((5.8, 4.9), (10.2, 5.0), (10.5, 5.9), (9.6, 7.7), (8.7, 8.1)))]
CUB = 8.45                                                             # cubierta
RS, SILOS, ZS = 2.75, (1.6, -3.9, -9.4), 16.6                          # silos: radio, lugares, tope
GAL = (3.4, -11.2, 19.4)                                               # galería: de y a y, alto
TW = (0, -3.9, 20.2)                                                   # torre de Wardenclyffe
HT, RD = 6.6, 3.9
GRANDES = {"A": (0, 12.4, CUB, 0), "C": (0, -15.6, CUB, 180)}
CAN, ELEV = (0, 2.6, 1.75), 5
CHICAS = Bateria("chica", "chica", "chica_canon", [("1", 7.2, 6.4, CUB, -40, 1.15), ("2", -7.2, 6.4, CUB, 40, 1.15), ("3", 7.2, -11.4, CUB, -120, 1.15), ("4", -7.2, -11.4, CUB, 120, 1.15)], (0, 1.05, .54), (0, 4.6, .54), .35, 16)
BOBS = [(s * 7.0, 1.6, CUB) for s in (1, -1)]
FLAGS = {"1": (2.2, -11.0, 25.6), "2": (-2.2, 3.2, 24.6)}


def casco(o):
    rd = random.Random(3); o.en("casco", "hull")
    pt = carroceria(o, CAS, ["arena_o", "arena_o", "arena", "arena"], (None, "arena", *["arena"] * 6), base="arena_o", e=.12, ch=.05, junta=.025); f = lambda i, j, k=.12: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i in range(1, 7):
        F = f(i, 3); pixeles(o, F, 7, rd, .3); [tronera(F, u, .1) for u in ((-1.3, 1.3) if i in (2, 3, 5) else (0,))]
        if i in (4, 6):
            [F.rejilla(u, 0, 1.6, 1.3, 6, vert=True) for u in (-1.9, 1.9)]
    for y in (16.6, 11.6, 5.8, 0., -5.8, -11.6, -17.4):
        contrafuerte(o, y, ((10.9, 4.8), (12.0, 4.8), (11.9, 5.9), (10.35, 8.75), (9.0, 8.95)), .42)
    # losas colgadas sobre los trenes
    for y0 in (9.2, -7.6):
        for k in range(4):
            F = Cara(o, (10.4, y0 + (k - 1.5) * 3.1, 3.75), Y, Z); losa_en(F, 0, 0, 2.95, 2.5, ("arena", "arena_c", "arena", "arena_c")[k], .26, rd, 3, corte=.16)
        o.tubo([(10.55, y0 - 6.2, 4.95), (10.55, y0 + 6.2, 4.95)], .1, "grafito", 6)
    escalera(o, (10.9, .8, 1.4), (11.1, .8, 5.0), (0, 1, 0), "grafito", .9, .45); o.caja((10.4, .8, 1.4), (1.2, 1.6, .12), "grafito", b=.03)
    # alambrado con corriente en el borde de la cubierta
    alambrado(o, [(8.75, y, CUB) for y in (16.0, 13.1, 10.2, 8.6)], 1.3); alambrado(o, [(8.75, y, CUB) for y in (4.2, 1.4, -1.5, -4.4, -7.3, -9.3)], 1.3); alambrado(o, [(8.75, y, CUB) for y in (-13.6, -16.2, -18.6)] + [(4.6, -18.9, CUB)], 1.3)
    # silos: dos de hormigón y uno de chapa
    x = RS + .02
    for i, y in enumerate(SILOS):
        if i == 1:
            o.torno((x, y, CUB), ondas(RS, 0, ZS - CUB, 12, .07), "galva", "z", 32, tapas=False)
            for g in range(-3, 4):
                w = math.radians(g * 26); o.caja((0, 0, 0), (.16, .16, ZS - CUB), "grafito", r=rot("z", g * 26), t=(x + (RS + .08) * math.cos(w), y + (RS + .08) * math.sin(w), (CUB + ZS) / 2))
        else:
            o.torno((x, y, CUB), [(RS, 0), (RS, ZS - CUB)], "arena_c" if i else "arena", "z", 32, tapas=False); [o.torno((x, y, CUB + z), [(RS, 0), (RS + .1, .03), (RS + .1, .3), (RS, .33)], "arena_c", "z", 32, tapas=False) for z in (0, 2.6, 5.2)]
        o.torno((x, y, ZS - 1.15), [(RS + .06, 0), (RS + .13, .04), (RS + .13, .86), (RS + .06, .9)], "trigo", "z", 32, tapas=False); o.torno((x, y, ZS), [(RS + .22, -.1), (RS + .22, .2), (RS - .4, .45), (.01, .5)], "arena_o", "z", 32, tapas=False)
    W = .88                                                            # la columna, mirando adelante y afuera
    disco_ = lambda u, v, k=0.: V([x + (RS + .05 + k) * math.cos(W + u / RS), SILOS[0] + (RS + .05 + k) * math.sin(W + u / RS), CUB + 3.95 + v])
    columna(o, disco_, 1.75)
    # escalera de gato
    escalera(o, (x + RS + .26, SILOS[2], CUB + .1), (x + RS + .26, SILOS[2], ZS + .2), (0, 1, 0), "grafito", .7, .5)
    # caños de descarga del grano
    for y0, y1 in ((SILOS[0] - 2.75, 3.2), (SILOS[1] - 2.75, -7.2)):
        o.tubo([(2.4, y0, ZS + .7), (4.4, y0, ZS + .55), (6.2, y0 + (y1 - y0) * .3, CUB + 4.6), (6.7, y1, CUB + .2)], .34, "galva", 10); o.cil((6.7, y1, CUB + .3), .5, .5, "trigo", "z", 12, b=.05)
    # galería: paredes de chapa, ventanas
    y0, y1, zt = GAL; L = y0 - y1; F = Cara(o, (2.6, (y0 + y1) / 2, (ZS + .4 + zt) / 2), Y, Z); h = zt - ZS - .4; F.placa(0, 0, L, h, "arena", .14, .1)
    [F.ventana(s_ * 5.95, .1, 1.5, .9, .12, "arena_o") for s_ in (1, -1)]; F.placa(0, .32, 9.9, 1.3, "trigo", .1, .1, .14)
    # condensadores en la cubierta
    for i in range(4):
        silo(o, (7.6, -2.6 - 1.35 * i, CUB), .6, 2.3); aislador(o, (7.6, -2.6 - 1.35 * i, CUB + 2.5), .4, .18, 2)
    o.tubo([(7.6, -2.6 - 1.35 * i, CUB + 2.88) for i in range(4)], .07, "cobre", 5); o.tubo([(7.6, -2.6, CUB + 2.88), (7.4, -.6, CUB + 2.7), (7.1, .6, CUB + 1.7)], .07, "cobre", 5)
    for i in range(3):
        o.caja((6.0, 9.4 - 1.05 * i, CUB + .22), (1.3, .98, .44), "saco", b=.16)
    farol(o, (7.2, 21.45, 5.2), 1.1); ancla_remolque(o, (4.6, 21.5, 3.9), 1.0); o.caja((9.4, -19.6, 6.6), (.6, .14, .5), "roja", b=.03); lanzahumo(o, (8.2, 15.8, CUB), -45, 5, True, .9)
    # brazos de la hoja
    o.tubo([(5.4, 19.6, 3.6), (5.4, 23.0, 2.6)], .5, "arena_o", 8); o.tubo([(3.2, 20.4, 4.6), (3.6, 22.4, 4.2)], .34, "arena_o", 8); o.tubo([(3.5, 22.0, 4.28), (3.8, 23.2, 4.0)], .18, "acero", 8)


def medio(o):
    o.en("medio", "hull"); rd = random.Random(9)
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (4.4, z0), (5.9, z0 + 1.2), (5.9, 5.1), (-5.9, 5.1), (-5.9, z0 + 1.2), (-4.4, z0), (0, z0))] for y, z0 in ((20.2, 3.2), (17.0, 1.5), (-16.5, 1.5), (-19.0, 3.0))], "arena_o")
    for y in (9.2, -7.6):
        [o.cil((0, y + d, 2.2), .55, 14.0, "grafito", "x", 12) for d in (-3.4, 3.4)]
    # glacis con la columna, y la hoja de cavar
    F = Cara.entre(o, (8.0, 21.2, 5.8), (-8.0, 21.2, 5.8), (-8.9, 16.6, 8.2), (8.9, 16.6, 8.2), .0); F.placa(0, 0, 16.6, 5.0, "arena", .12, .5); G = F.sobre(.12); G.w, G.h = 16, 4.6; pixeles(o, G, 10, rd, .3); G.placa(0, 0, 5.4, 4.5, "arena_c", .08, .4); columna(o, G.q(0, 0, .1), 2.0); [G.rejilla(s * 5.2, .3, 3.0, 1.8, 8) for s in (1, -1)]
    F = Cara(o, (0, 21.3, 5.05), -X, Z); F.placa(0, 0, 16.0, 1.2, "arena_o", .1, .2); rotulo(o, F.q(0, 0, .12), "MN 47", .8, "blanco_p")
    S = [(23.0, .7), (22.75, 1.6), (22.7, 2.8), (22.95, 4.0), (23.4, 4.8)]
    for (ya, za), (yb, zb) in zip(S, S[1:]):
        lamina(o, [(-10.6, ya, za), (10.6, ya, za), (10.6, yb, zb), (-10.6, yb, zb)], V([0, zb - za, -(yb - ya)]), "arena_o", e=.24, ch=.02)
    peligro(o, (0, 23.45, 4.42), -X, V([0, .45, .8]), 20.6, .6); o.caja((0, 23.2, .62), (21.4, .5, .5), "acero", b=.05); [o.caja((u, 22.7, 2.7), (.3, .5, 3.9), "arena_c", b=.05) for u in (-10.5, -5.3, 0, 5.3, 10.5)]
    portal(o, (0, -19.62, 6.4), 13.0, 3.1, 4); o.caja((0, -20.1, 4.7), (12.4, 1.2, .24), "arena_o", b=.05); peligro(o, (0, -20.71, 4.7), X, Z, 12.0, .22)
    # cubierta
    o.caja((0, -1.2, CUB - .12), (18.2, 35.6, .2), "arena_o"); T = Cara(o, (0, 0, CUB), X, Y); T.cil(0, 12.4, 3.75, .2, "arena_c", 0, 30, .04); T.cil(0, -15.6, 3.75, .2, "arena_c", 0, 30, .04)
    for s in (1, -1):
        T.escotilla(s * 6.0, 13.4, .7); T.panel(s * 5.4, 16.6, 2.4, 1.2, "arena_c", .2); T.cil(s * 7.0, 1.6, 1.75, .3, "arena_c", 0, 22, .05); T.cil(s * 7.0, 1.6, 1.8, .12, "trigo", .08, 22)
    # relleno entre silos y frente del elevador
    o.caja((0, -3.9, (CUB + ZS) / 2), (3.0, 11.0, ZS - CUB), "arena_o"); [o.caja((s * 3.0, y, (CUB + ZS) / 2 - .3), (3.4, .9, ZS - CUB - .8), "arena_o") for s in (1, -1) for y in (-1.15, -6.65)]
    F = Cara(o, (0, 3.2, CUB + 1.6), -X, Z); F.puerta(0, 0, 2.6, 2.6, "arena_o", 4); peligro(o, (0, 3.3, CUB + 3.2), -X, Z, 3.0, .3)
    # galería: frentes, techo a dos aguas de chapa y nombre de la cooperativa
    y0, y1, zt = GAL; zb = ZS + .4; ym = (y0 + y1) / 2; o.caja((0, ym, (zb + zt) / 2), (5.2, y0 - y1, zt - zb), "arena_o")
    for y, n in ((y0, -X), (y1, X)):
        F = Cara(o, (0, y, (zb + zt) / 2), n, Z); F.placa(0, 0, 5.2, zt - zb, "arena", .14, .1); [F.ventana(u, .35, 1.3, .8, .12, "arena_o") for u in (-1.5, 0, 1.5)]
        e = 1 if n[0] < 0 else -1; P = [V([-2.75, y + e * .1, zt]), V([2.75, y + e * .1, zt]), V([0, y + e * .1, zt + 1.1])]; lamina(o, P, V([0, e, 0]), "arena_c", e=.1, dorso="arena_o")
    for s in (1, -1):
        a = V([s * 2.95, 0, zt - .08]); b = V([0, 0, zt + 1.1]); lamina(o, [a + Y * (y0 + .3), a + Y * (y1 - .3), b + Y * (y1 - .3), b + Y * (y0 + .3)], V([s * 1.18, 0, 2.95]), "galva", e=.08, dorso="arena_o")
        for i in range(21):
            y = y1 + (y0 - y1) * (i + .5) / 21; o.tubo([a + Y * y + Z * .06, b + Y * y + Z * .06], .07, "galva", 5)
        rotulo(o, Cara(None, (s * 2.86, ym, (zb + zt) / 2 + .32), Y * s, Z).q(0, 0, .0), "COOPERATIVA 47", .74, "verde_p", .2)
    # cabina de mando al frente de la galería
    o.caja((0, y0 + .7, zt - .3), (4.0, 1.6, 1.7), "arena", b=.16); F = Cara(o, (0, y0 + 1.5, zt - .2), -X, Z); [F.ventana(u, .1, 1.05, .8, .14, "arena_o") for u in (-1.2, 0, 1.2)]; visor(o, (0, y0 + .7, zt + .55), 1.2)
    [antena_l(o, (s * 1.6, y1 + .5, zt + .3), 6.0) for s in (1, -1)]
    # torre de Wardenclyffe: ocho patas, aros y cúpula de cobre
    x, y, z = TW; n = 4; r = lambda k: 2.35 - .8 * k / n; Q = [(math.cos(math.pi / 8 + g * math.pi / 4), math.sin(math.pi / 8 + g * math.pi / 4)) for g in range(8)]; zz = lambda k: z - .9 + (HT + .9) * k / n
    for c, d in Q:
        o.tubo([(c * r(0), y + d * r(0), zz(0)), (c * r(n), y + d * r(n), zz(n))], .15, "galva", 6)
    for k in range(n):
        for g in range(8):
            a, b = Q[g], Q[(g + 1) % 8]; a, b = (a, b) if (g + k) % 2 else (b, a); o.tubo([(a[0] * r(k), y + a[1] * r(k), zz(k)), (b[0] * r(k + 1), y + b[1] * r(k + 1), zz(k + 1))], .07, "galva", 4); o.tubo([(a[0] * r(k + 1), y + a[1] * r(k + 1), zz(k + 1)), (b[0] * r(k + 1), y + b[1] * r(k + 1), zz(k + 1))], .08, "galva", 4)
    m = 16; P = [(.86, 0)]; q = (HT - .2) / m
    for i in range(m):
        P += [(.8, q * i + .05), (.92, q * (i + .5))]
    o.torno((x, y, z - .3), P + [(.8, HT - .1)], "cobre", "z", 16, tapas=False)


def cupula(o):
    """El casquete de la torre: costillas de aluminio sobre cobre, con aisladores abajo."""
    o.en("cupula", "hull"); z = HT
    o.cil((0, 0, z), 2.1, .3, "arena_o", "z", 24, b=.05)
    for g in range(8):
        w = g * math.pi / 4; aislador(o, (1.7 * math.cos(w), 1.7 * math.sin(w), z + .1), 1.0, .28, 3)
    z += 1.1; o.torno((0, 0, z), [(RD - .5, -.25), (RD + .18, -.2), (RD + .32, 0), (RD + .18, .2), (RD - .1, .25)], "toro", "z", 32, tapas=False); o.torno((0, 0, z), [(.01, -.1), (RD - .4, -.2)][::1], "arena_o", "z", 24, tapas=False)
    o.torno((0, 0, z), [(RD * math.cos(t), .15 + RD * .72 * math.sin(t)) for t in np.linspace(0, math.radians(86), 8)], "cobre", "z", 32)
    for g in range(16):
        w = g * math.pi / 8; o.tubo([((RD + .05) * math.cos(t) * math.cos(w), (RD + .05) * math.cos(t) * math.sin(w), z + .15 + (RD * .72 + .05) * math.sin(t)) for t in np.linspace(.02, 1.45, 7)], .09, "toro", 5)
    zc = z + .15 + RD * .72; o.cil((0, 0, zc), .6, .3, "toro", "z", 16, b=.05); o.tubo([(0, 0, zc), (0, 0, zc + 2.6)], .1, "cobre", 7); o.torno((0, 0, zc + 2.6), [(.03, -.26), (.26, -.1), (.26, .1), (.03, .26)], "cobre", "z", 10)


def grande(o):
    """Torre pesada: un silo bajo con dos cañones de 203 mm."""
    o.en("grande", "grande"); r = 3.3; rd = random.Random(2)
    o.torno((0, 0, 0), [(r - .3, 0), (r + .16, .1), (r + .16, .5)], "arena_o", "z", 36, tapas=False); o.torno((0, 0, 0), ondas(r, .5, 1.4, 3), "galva", "z", 36, tapas=False); o.torno((0, 0, 0), [(r + .05, 1.4), (r + .12, 1.43), (r + .12, 1.95), (r + .05, 1.98)], "trigo", "z", 36, tapas=False); o.torno((0, 0, 0), ondas(r, 1.98, 2.75, 3), "galva", "z", 36, tapas=False); o.torno((0, 0, 0), [(r + .16, 2.75), (r + .16, 3.0), (r - .8, 3.4), (.01, 3.5)], "arena", "z", 32, tapas=False)
    for k in range(10):
        w = math.radians(150 + 24 * k - 18); n = V([math.cos(w), math.sin(w), 0]); estrella(o, lambda u, v, k=0., n=n: V([0, 0, 1.69]) + n * (r + .13 + k) + V([-n[1], n[0], 0]) * u + Z * v, (0, 0), .2, "blanco_p")
    F = Cara(o, (0, 3.0, 1.75), -X, Z); F.placa(0, 0, 4.4, 2.5, "arena_o", .3, .3)
    for s in (1, -1):
        F = Cara(o, (s * 2.55, 2.35, 1.75), rot("z", -s * 40) @ (-X), Z); F.placa(0, 0, 2.0, 2.6, "arena_c", .34, .24, .1); G = F.sobre(.44); G.w, G.h = 1.7, 2.3; pixeles(o, G, 3, rd, .24)
    o.caja((0, -3.5, 1.75), (4.4, 1.7, 2.3), "arena", b=.16); F = Cara(o, (0, -4.36, 1.75), X, Z); F.puerta(0, 0, 2.6, 1.6, "arena_o", 4); T = Cara(o, (0, 0, 3.5), X, Y); [T.escotilla(s * 1.3, -.6, .6, m="arena_o", vision=3 if s > 0 else 0) for s in (1, -1)]; visor(o, (0, 1.4, 3.35), 1.0); [lanzahumo(o, (s * 3.2, -1.7, 2.3), -s * 100, 4, True, .9) for s in (1, -1)]
    o.en("grande_canon", "grande_canon")
    for x in (-1.05, 1.05):
        o.caja((x, .6, 0), (1.5, 1.3, 1.5), "arena_c", b=.16); o.torno((x, 1.1, 0), [(.6, 0), (.66, .1), (.66, 2.2), (.5, 2.5)], "arena", "y", 18, tapas=False); o.torno((x, 1.9, 0), [(.66, 0), (.72, .02), (.72, .4), (.66, .42)], "trigo", "y", 18, tapas=False)
        o.torno((x, 3.4, 0), [(.42, 0), (.36, 6.0)], "tubo", "y", 16, tapas=False); [o.torno((x, y, 0), [(.4, 0), (.5, .02), (.5, .22), (.4, .24)], "canto", "y", 16, tapas=False) for y in (5.2, 7.0)]; o.torno((x, 9.2, 0), [(.36, 0), (.58, .06), (.58, .4), (.42, .46), (.42, .62), (.58, .68), (.58, 1.1), (.46, 1.2), (.25, 1.2), (.25, .5)], "tubo", "y", 16, tapas=False)


ZB = 4.0 + .46 * .9                                                    # toro de las bobinas de cubierta
ZC = HT + 1.1
RAYOS = {"cielo_a": 9, "cielo_b": 26}
CHISPAS = {"chispa_a": 3, "chispa_b": 14}


def construir():
    o = Obra(); Cara.remaches = False; casco(o); medio(o); cupula(o); grande(o); Cara.remaches = True
    torreta(o, "chica", "chica", "chica_canon", "arena", "arena_c", "trigo", dos=True, L=3.2, r=.1)
    o.en("bobina", "hull"); bobina(o, (0, 0, .3), 4.0, .8, toro=2.05, r=.46)
    OR.modelar(o, "oruga", "grafito")
    for n, P in CARROS.items():
        OR.colocar(o, n, P, comp=True)
    for g, s in (("f", 1), ("r", -1)):
        motriz(o, OR, f"motriz{g}", f"curva{g}", s * OR.recta / 2, OR.ancho / 2, "grafito", "trigo", "arena_o"); o.copias[f"motriz{g}"] = [(P, suf(n)) for n, P in CARROS.items()]
    o.en("apoyos", "base")
    for y in np.linspace(-3.4, 3.4, 3):
        o.cil((.9, y, 1.85), 1.5, 1.4, "goma", "x", 16, b=.07); o.cil((.95, y, 1.85), 1.2, 1.4, "arena_o", "x", 14, b=.05); o.cil((1.7, y, 1.85), .5, .24, "trigo", "x", 12, b=.05)
    o.caja((-.2, 0, 2.2), (1.4, 10.4, 1.7), "arena_o", b=.12); o.copias["apoyos"] = [(P, igual) for P in CARROS.values()]
    d = V(TW)
    for h, k in RAYOS.items():
        s = 1 if k < 20 else -1
        G = corona(RD + .2, 6.5, 6, k, .5) + [((0, RD * .3, 6.2), (s * 3.0, 6.0, 11.0)), ((s * 1.6, RD, 0), (s * 5.5, 15.5, -5.0))]; rayo(o, h, h, G, k, .16, 3); o.copias[h] = [(mat(None, d + Z * ZC), igual)]
    for h, k in CHISPAS.items():
        rayo(o, h, h, corona(1.75, 3.2, 5, k, .5), k, .09); o.copias[h] = [(mat(None, V(b) + Z * (.3 + ZB)) @ (np.eye(4) if b[0] > 0 else ESX), igual) for b in BOBS]
    panio(o, "bandera", "bandera", 4.4, 2.8, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, 1.24, disc=False)); o.copias["bandera"] = [(mat(None, p), suf(n)) for n, p in FLAGS.items()]
    o.en("asta", "hull"); o.cil((0, 0, -3.0), .08, 6.6, "acero", "z", 7); o.torno((0, 0, .3), [(.12, 0), (.2, .2), (.02, .6)], "trigo", "z", 8); o.copias["asta"] = [(mat(None, p), igual) for p in FLAGS.values()]
    o.copias["grande"] = [(mat(rot("z", g), (x, y, z)), suf(n)) for n, (x, y, z, g) in GRANDES.items()]; o.copias["grande_canon"] = [(mat(rot("z", g), (x, y, z)) @ mat(rot("x", ELEV), CAN), suf(n)) for n, (x, y, z, g) in GRANDES.items()]
    CHICAS.colocar(o, "chica"); o.copias["chica_canon"] = o.copias["chica"]
    o.copias["cupula"] = [(mat(None, TW), igual)]; o.copias["bobina"] = [(mat(None, b), igual) for b in BOBS]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]
    o.libres = {*RAYOS, *CHISPAS}
    return o


ESCAPES = ()
TIROS = {"A": (12, 44), "C": (22, 54)}
DISPAROS = tuple(sorted([(c, f"muzzle_{n}{l}") for n, L in TIROS.items() for c in L for l in "di"] + list(CHICAS.disparos(18, 6)) + list(CHICAS.disparos(48, 4))))
SALTA = {"attack": {"cielo_a": (28, 30, 32, 34, 60), "cielo_b": (29, 31, 33, 35, 61), "chispa_a": (6, 8, 40, 42), "chispa_b": (7, 9, 41, 43)}, "idle": {"cielo_a": (50, 52), "cielo_b": (51,), "chispa_a": (20, 22), "chispa_b": (21,)}, "move": {k: () for k in (*RAYOS, *CHISPAS)}}


def huesos():
    H = {"hull": (None, (0, 0, 5)), "base": (None, (0, 0, 2))}
    OR.huesos_comp(H, CARROS)
    for n, (x, y, z, g) in GRANDES.items():
        C = mat(rot("z", g), (x, y, z)) @ mat(rot("x", ELEV), CAN); q = lambda K, p: tuple((K @ V([*p, 1]))[:3])
        H[f"grande_{n}"] = ("hull", (x, y, z)); H[f"grande_canon_{n}"] = (f"grande_{n}", q(C, (0, 0, 0)))
        for l, s in (("d", 1), ("i", -1)):
            H[f"muzzle_{n}{l}"] = (f"grande_canon_{n}", q(C, (s * 1.05, 10.6, 0)))
    CHICAS.huesos(H)
    for h in RAYOS:
        H[h] = ("hull", tuple(V(TW) + Z * ZC))
    for h in CHISPAS:
        H[h] = ("hull", (0, BOBS[0][1], CUB + .3 + ZB))
    for n, p in FLAGS.items():
        H[f"bandera_{n}"] = ("hull", p)
    return H


def pose(a, f):
    T = sorted(c for L in TIROS.values() for c in L); p, t, w = pose_fac(a, f, ANIMS, [], .35, tiros=T if a == "attack" else (), empuje=.05); s = math.sin
    p["base"] = (I3, (0, 0, 0))
    for i, (n, (x, y, z, g)) in enumerate(GRANDES.items()):
        p[f"grande_{n}"] = (rot("z", (7, -6)[i] * (s(w + i) - s(i))) if a == "idle" else I3, (0, 0, 0)); p[f"grande_canon_{n}"] = (I3, (0, 0, 0))
        if a == "attack":
            G = rot("z", (13, -15)[i] * (suave(f, 0, 10) - suave(f, 60, 71))); p[f"grande_{n}"] = (G, (0, 0, 0)); e = max(golpe(f, k, 1.4, 11) for k in TIROS[n]); p[f"grande_canon_{n}"] = (I3, tuple(rot("z", g) @ V([0, -1.2 * e, 0])))
    for h, amp, fase in CHICAS.torres():
        p[h] = (rot("z", amp * (s(w + fase) - s(fase)) * (1 if a == "idle" else .5 if a == "attack" else 0)), (0, 0, 0))
    for h, d, m, f0 in CHICAS.tiros(18, 6):
        j = int(h[-1]) - 1; p[h] = (I3, tuple(V(d) * m * max(golpe(f, f0, 1., 6), golpe(f, 48 + 4 * j, 1., 6))) if a == "attack" else (0, 0, 0))
    for i, n in enumerate(FLAGS):
        p[f"bandera_{n}"] = (rot("z", 9 * s(w + i) + 4 * s(2 * w + 1 + i)) @ rot("x", 3 * s(w)), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); OR.pose_comp(p, CARROS, t if a == "move" else .5, 2 if a == "move" else 0)
    return p
