"""Fortaleza del Kongo, el Mokele-Mbembe: la excavadora de rodete que abrió el último pozo de Kolwezi. Dicen que en el pantano de Likouala vive un bicho de cuello largo que frena los
ríos; a esta le quedó el nombre. El cuello sube, la cabeza es una rueda de diez cangilones con dientes de cobre y come lo mismo una colina que un búnker; lo que traga sale molido por
la cola. En el lomo lleva cuatro torres dobles, el consejo y los pantógrafos con los que se cuelga de las líneas de Inga. Escala: 1,5 unidades por metro."""
from naval import Bloque, sim
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-66, 84, 36), (0, 2.2, 10.6), 110), "arriba": ((-50, 58, 84), (0, 1.6, 7), 104), "costado": ((112, 10, 20), (0, 2.0, 11.4), 112), "atras": ((62, -82, 42), (0, 1.4, 10), 110), "cerca": ((-40, 52, 24), (0, 14, 13), 70)}
OR = Oruga(1.7, 5, 5, 3.6)
CARROS = {n: (np.eye(4) if n[1] == "D" else ESX) @ mat(None, (6.4, y, 0)) for n, y in (("AD", 9.4), ("AI", 9.4), ("MD", 0.), ("MI", 0.), ("TD", -9.4), ("TI", -9.4))}
_h = ((4.2, 4.2), (8.2, 4.4), (8.9, 5.2), (8.2, 8.8), (7.0, 9.6))
SEC = [(14.6, ((3.0, 4.8), (6.0, 5.0), (6.5, 5.6), (6.1, 7.6), (5.2, 8.3))), (11.0, ((4.2, 4.3), (7.8, 4.5), (8.5, 5.3), (7.9, 8.6), (6.7, 9.4))), (5.2, _h), (0., _h), (-5.2, _h), (-10.6, _h), (-13.8, ((3.0, 4.8), (6.6, 5.0), (7.2, 5.6), (6.8, 8.2), (5.8, 9.0)))]
CUB = 9.75
HOM, AN, LN = (0, 8.4, 11.6), 46., 11.4                                 # hombro, ángulo y largo del cuello
CODO = (0, HOM[1] + LN * math.cos(math.radians(AN)), HOM[2] + LN * math.sin(math.radians(AN)))
AC, LC = -24., 7.6                                                     # cabeza
EJE = (0, CODO[1] + LC * math.cos(math.radians(AC)), CODO[2] + LC * math.sin(math.radians(AC)))
RN, NC = 3.3, 10                                                       # rodete
RABO, AT, LT = (0, -11.0, 11.0), 13., 12.6
MAS = (0, -.6, 22.4)                                                   # punta del mástil
GRANDES = {"AD": (4.7, 7.6, CUB, 0), "AI": (-4.7, 7.6, CUB, 0), "TD": (4.8, -8.0, CUB, -152), "TI": (-4.8, -8.0, CUB, 152)}
CAN, ELEV = (0, 1.5, 1.35), 7
CHICAS = Bateria("chica", "chica", "chica_canon", [("1", 5.5, 2.4, CUB, -48, 1.05), ("2", -5.5, 2.4, CUB, 48, 1.05), ("3", 5.5, -3.2, CUB, -112, 1.05), ("4", -5.5, -3.2, CUB, 112, 1.05)], (0, 1.05, .54), (0, 4.6, .54), .35, 16)
FLAGS = {"1": (3.0, -4.7, 24.0), "2": (-3.0, -4.7, 23.0)}


def viga(o, L, a, b, n, placas=(), fondo="arena_o", r=.2):
    """Reticulado que corre por +Y local, de sección a=(medio ancho, medio alto) a b, con cinta adentro. placas: tramos forrados."""
    P = lambda i, sx, sz: V([sx * (a[0] + (b[0] - a[0]) * i / n), L * i / n, sz * (a[1] + (b[1] - a[1]) * i / n)])
    for sx in (1, -1):
        for sz in (1, -1):
            o.tubo([P(0, sx, sz), P(n, sx, sz)], r, "arena", 6)
        for i in range(n + 1):
            o.tubo([P(i, sx, -1), P(i, sx, 1)], r * .7, "arena_o", 5)
        for i in range(n):
            if i in placas:
                continue
            o.tubo([P(i, sx, -1 if i % 2 else 1), P(i + 1, sx, 1 if i % 2 else -1)], r * .6, "arena_o", 5)
    for i in range(n + 1):
        for sz in (1, -1):
            o.tubo([P(i, -1, sz), P(i, 1, sz)], r * .65, "arena_o", 5)
    for i in range(n):                                                  # cinta con mineral
        c = (P(i, 1, 0) + P(i, -1, 0) + P(i + 1, 1, 0) + P(i + 1, -1, 0)) / 4; o.caja(tuple(c), (1.7 * a[0] - .3, L / n * 1.02, .18), "goma", b=.02)
    for i in placas:
        for s in (1, -1):
            q = [P(i, s, -1), P(i + 1, s, -1), P(i + 1, s, 1), P(i, s, 1)]; q = [v + X * s * r * .8 for v in q]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; o.chapa(q, "arena_c" if i % 2 else "arena", e=.14, junta=.1, ch=.05); F = Cara.entre(o, *q, .14); yield i, s, F


def mineral(o, L, n, w, semilla):
    rd = random.Random(semilla)
    for i in range(n):
        d = rd.uniform(.45, .8); o.caja((0, 0, 0), (d, d, d * .8), rd.choice(("cobre", "cobre", "clavo", "grafito")), r=rot("z", rd.uniform(0, 90)) @ rot("x", rd.uniform(0, 50)), t=(rd.uniform(-w, w), L * (i + .5) / n, .32))


def casco(o):
    rd = random.Random(3); o.en("casco", "hull"); pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], (None, "arena_o", "arena_o", "arena_o", "arena_o", "arena_o"), base="arena_o", e=.14, ch=.05, junta=.025); f = lambda i, j, k=.14: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(1, 3); F.placa(0, 0, 5.0, 2.7, "arena_c", .16, .4); nkondi(F, 0, 0, 4.6, 2.3, .62, .95, 11, k=.16)
    for i, k in ((2, 5), (4, 9)):
        F = f(i, 3); kuba(o, F.q(0, .55, .02), F.w - .3, 1.5, .75, k); F.placa(0, -1.0, F.w - .3, .7, "azul", .1, .06)
    F = f(3, 3); F.placa(0, 0, 4.9, 3.0, "arena_o", .14, .4); F.cil(0, 0, 1.6, .12, "arena_c", .14, 28); cruceta(F, 0, 0, 1.3, k=.26, e=.24)
    F = f(5, 3); F.rejilla(0, .1, 2.2, 2.0, 8)
    for i in range(1, 5):
        F = f(i, 4); [F.caja(u, 0, 1.2, .3, .08, "hueco") or F.caja(u, .26, 1.5, .14, .24, "arena_c") for u in (-1.3, 1.3)]
    # pasarela sobre las orugas, faldón y escalera
    for y in (9.4, 0, -9.4):
        for k in range(3):
            F = Cara(o, (8.35, y + (k - 1) * 2.9, 3.7), Y, Z); F.placa(0, 0, 2.75, 1.5, ("arena", "arena_c", "arena")[k], .16, .22); F.fila(-1.1, -.6, 1.1, -.6, 5, .16, .07)
    escalera(o, (9.0, 4.7, .9), (9.25, 4.7, 5.0), (0, 1, 0), "grafito", .9, .5)
    # baranda
    ys = [10.6, 8.0, 5.4, 2.8, .2, -2.4, -5.0, -7.6, -10.2]
    for h in (.55, 1.05):
        o.tubo([(6.95, y, CUB + h) for y in ys], .06, "acero", 5)
    [o.tubo([(6.95, y, CUB - .1), (6.95, y, CUB + 1.05)], .06, "acero", 5) for y in ys]
    casco_minero(o, (5.0, 14.75, 7.5), Y, 1.9); casco_minero(o, (3.6, 14.85, 6.3), Y, 1.5); ancla_remolque(o, (4.4, 14.7, 5.2), 1.2); o.caja((5.4, -13.95, 7.4), (.7, .14, .5), "roja", b=.03)
    # hombros del cuello y ménsulas de la cola
    o.losa([(4.6, CUB - .3), (12.4, CUB - .7), (10.2, 11.9), (9.3, 12.7), (7.6, 12.7), (6.4, 11.4)], 1.95, 2.65, "arena", ch=.1); o.cil((2.75, HOM[1], HOM[2]), 1.05, .4, "cobre", "x", 20, b=.08); o.cil((3.0, HOM[1], HOM[2]), .5, .3, "arena_o", "x", 14, b=.05)
    o.losa([(-7.6, CUB - .3), (-13.4, CUB - 1.2), (-12.2, 11.5), (-11.4, 12.0), (-10.2, 11.8)], 1.75, 2.35, "arena", ch=.08); o.cil((2.45, RABO[1], RABO[2]), .8, .34, "cobre", "x", 18, b=.06)
    # carga de cubierta
    for i in range(4):
        [o.caja((5.7, -12.2 + .0 * i, 9.3 + .34 * i), (1.5, .9, .3), "canto", b=.05)]
    [saco(o, (6.3, y, CUB + .02), 1.5, 1.2, .8, m, 90) for y, m in ((10.3, "saco"), (-5.4, "bulto"), (-.4, "lona"))]


def medio(o):
    o.en("medio", "hull"); o.loft([[V([x, y, z]) for x, z in ((0, 1.5), (3.6, 1.5), (4.3, 2.2), (4.3, 5.0), (-4.3, 5.0), (-4.3, 2.2), (-3.6, 1.5), (0, 1.5))] for y in (13.0, -12.6)], "arena_o"); [o.cil((0, y, 1.95), .6, 12.4, "grafito", "x", 12) for y in (9.4, 0, -9.4)]
    F = Cara(o, (0, 14.7, 6.3), -X, Z); F.placa(0, 0, 6.6, 1.7, "arena", .16, .3); peligro(o, F(0, -.6, .17), -X, Z, 6.2, .4); rotulo(o, F.q(0, .22, .17), "MOKELE", .95)
    T = Cara.entre(o, (5.2, 14.6, 8.32), (-5.2, 14.6, 8.32), (-6.7, 11.0, 9.42), (6.7, 11.0, 9.42), .0); T.placa(0, 0, 10.4, 3.4, "arena", .14, .3); G = T.sobre(.14); [G.panel(s * 3.4, 0, 2.6, 2.4, "arena_c") for s in (1, -1)]; bandera_q(o, G.q(0, 0, .03), 3.6, 2.4)
    F = Cara(o, (0, -13.95, 6.9), X, Z); F.puerta(0, -.5, 4.6, 2.5, "arena_o", 4); rotulo(o, Cara(o, (0, -13.95, 8.7), X, Z).q(0, 0, .02), "KOLWEZI", .62)
    o.caja((0, HOM[1] - .2, 10.4), (3.9, 5.0, 1.9), "arena_o", b=.12); o.caja((0, RABO[1] + .6, 10.1), (3.4, 2.6, 1.4), "arena_o", b=.1)
    # el consejo: tres pisos en escalera
    b1 = Bloque(o, sim([(2.2, 4.3), (3.6, 3.1), (3.8, -4.6), (2.8, -5.8)]), CUB - .1, 13.2, .08, "arena", "arena_o"); b2 = Bloque(o, sim([(1.8, 3.2), (3.0, 2.2), (3.1, -3.8), (2.2, -4.8)]), 13.2, 16.0, .08, "arena", "arena_o"); b3 = Bloque(o, sim([(1.6, 2.4), (2.5, 1.5), (2.5, -2.0), (1.8, -2.8)]), 16.0, 18.3, -.06, "arena", "arena_c")
    for i in range(b1.n):
        F = cara_b(b1, i)
        if abs(F.n[0]) > .9:
            kuba(o, F.q(0, .85, .02), F.w - .3, 1.3, .65, 40 + i); F.placa(-1.6, -.8, 2.6, 1.3, "arena_c", .14, .2); nkondi(F, -1.6, -.8, 2.3, 1.0, .5, .7, 41 + i, k=.14); F.puerta(1.8, -.7, 1.3, 1.9, "arena_o", 3)
        elif F.n[1] > .3 or F.n[1] < -.3:
            F.placa(0, 0, F.w - .3, F.h - .5, "arena_c", .12, .2)
            if F.n[1] < -.9:
                F.rejilla(0, 0, F.w - 1.2, 1.8, 8)
    for i in range(b2.n):
        F = cara_b(b2, i)
        if F.n[1] > .9:                                                  # el ojo del nkisi, por encima del cuello
            F.placa(0, 0, F.w - .1, F.h - .3, "arena_c", .14, .2); nkisi(F, 0, 0, 1.0, .14)
        elif F.n[1] < -.9:
            F.puerta(0, -.2, 1.5, 1.9, "arena_o", 2)
        else:
            [F.ventana(u, .3, .85, .75, .12, "arena_o") for u in np.linspace(-F.w / 2 + .8, F.w / 2 - .8, max(1, int(F.w / 1.35)))]; F.franja(0, -.75, F.w - .3, .4, "rafia_p", .02)
    for i in range(b3.n):
        F = cara_b(b3, i); m = max(1, int(F.w / 1.15)); [F.ventana(u, .25, .9, .95, .14, "arena_o") for u in ((np.arange(m) - (m - 1) / 2) * 1.1)]
    T = Cara(o, (0, -.3, 18.32), X, Y); [casco_minero(o, (s * 1.5, 2.0, 18.7), Y, 1.5) for s in (1, -1)]; visor(o, (0, 2.0, 18.4), 1.1)
    for s in (1, -1):                                                    # lokole de guardia, bidones, chimeneas
        lokole(o, (s * 2.6, -4.6, 16.45), 90, 1.6, .4); o.torno((s * 1.7, -5.0, 12.8), [(.55, 0), (.55, 5.4), (.72, 5.5), (.72, 6.1), (.5, 6.2), (.4, 5.6)], "arena_o", "z", 14, tapas=False); [o.torno((s * 1.7, -5.0, z), [(.57, 0), (.63, .03), (.63, .4), (.57, .43)], "cobre", "z", 14, tapas=False) for z in (15.2, 17.0)]
        antena_l(o, (s * 2.2, -2.0, 18.3), 5.0)
    bidones(o, (0, 2.75, 16.0), 3)
    # mástil en A del que cuelgan el cuello y la cola
    y, z = MAS[1], MAS[2]
    for s in (1, -1):
        for d in (2.4, -3.4):
            o.tubo([(s * 3.3, y + d, 13.0), (s * .75, y + (.3 if d > 0 else -.3), z)], .24, "arena", 7)
        for k in (.3, .55, .8):
            q = lambda d: V([s * 3.3, y + d, 13.0]) * (1 - k) + V([s * .75, y + (.3 if d > 0 else -.3), z]) * k; o.tubo([q(2.4), q(-3.4)], .13, "arena_o", 5)
    [o.tubo([V([3.3 * (1 - k) + .75 * k, y + d * (1 - k), 13 * (1 - k) + z * k]) * V([s, 1, 1]) for s in (1, -1)], .13, "arena_o", 5) for k in (.68, .85) for d in (2.4, -3.4)]
    o.cil((0, y, z), .7, 2.0, "cobre", "x", 18, b=.08); [o.cil((s * 1.05, y, z), .95, .16, "arena_o", "x", 18) for s in (1, 0, -1)]; o.cil((0, y, z + 1.6), .07, 2.2, "acero", "z", 6); o.caja((0, y, z + 1.0), (.4, .4, .3), "roja", b=.05)


def cuello(o):
    M = mat(rot("x", AN), HOM); o.en("cuello", "cuello"); o.mover(M)
    o.cil((0, 0, 0), 1.25, 3.8, "arena_o", "x", 20, b=.08)
    for i, s, F in viga(o, LN, (1.7, 1.45), (1.15, 1.0), 6, (0, 2, 4)):
        nkondi(F, 0, 0, F.w - .6, F.h - .7, .55, .75, 90 + i + s, k=.02) if i != 2 else kuba(o, F.q(0, 0, .02), F.w - .35, F.h - .6, .7, 17)
    mineral(o, LN, 9, .8, 3); o.cil((0, LN, 0), 1.05, 2.9, "arena_o", "x", 18, b=.08); [o.cil((s * 1.5, LN, 0), .62, .3, "cobre", "x", 16, b=.05) for s in (1, -1)]; [o.tubo([(s * .9, LN * .96, 1.0), (s * .55, LN - .4, 2.3)], .16, "arena", 6) for s in (1, -1)]; o.cil((0, LN - .4, 2.3), .45, 1.5, "cobre", "x", 14, b=.05)
    o.volver()


def cabeza(o):
    M = mat(rot("x", AC), CODO); o.en("cabeza", "cabeza"); o.mover(M)
    for i, s, F in viga(o, LC - 1.6, (1.0, .95), (.95, 1.15), 3, (0, 1, 2)):
        if i == 1:                                                       # el ojo
            nkisi(F, 0, .1, .68, .02)
        else:
            F.placa(0, 0, F.w - .5, F.h - .6, "arena_o", .08, .16)
    # horquilla del rodete, cabina del maquinista y quijada
    for s in (1, -1):
        o.losa([(LC - 2.4, -.9), (LC + .3, -.55), (LC + .5, 0), (LC + .3, .55), (LC - 2.4, .95)], s * 1.3 - .2, s * 1.3 + .2, "arena", ch=.06); o.cil((s * 1.62, LC, 0), .7, .5, "cobre", "x", 18, b=.07); o.cil((s * 1.95, LC, 0), .34, .2, "arena_o", "x", 12, b=.04)
        o.tubo([(s * 1.3, LC - 2.2, -.9), (s * .9, 1.2, -1.0)], .13, "acero", 6)
    o.caja((0, 1.7, 1.85), (1.9, 2.4, 1.5), "arena", b=.16); F = Cara(o, (0, 2.93, 1.95), -X, Z); [F.ventana(u, 0, .72, .8, .12, "arena_o") for u in (-.42, .42)]; [Cara(o, (s * .96, 1.7, 1.95), Y * s, Z).ventana(0, 0, 1.4, .8, .12, "arena_o") for s in (1, -1)]; [casco_minero(o, (s * .8, 2.8, 2.85), Y, 1.2) for s in (1, -1)]
    o.volver()


def rodete(o):
    o.en("rodete", "rodete"); r = RN - .75; o.cil((0, 0, 0), .8, 1.7, "arena_o", "x", 18, b=.08)
    for s in (1, -1):
        o.torno((s * .62, 0, 0), [(r - .5, -.1), (r, -.1), (r, .1), (r - .5, .1)], "arena", "x", 30, cerrado=True)
    o.torno((0, 0, 0), [(r - .12, -.6), (r - .12, .6)], "clavo", "x", 30, tapas=False)
    for k in range(NC):
        R = rot("x", 360 / NC * k); o.mover(mat(R))
        [o.caja((s * .62, 0, (r + .5) / 2), (.16, .3, r - .7), "arena_c") for s in (1, -1)]
        # cangilón: labio hacia +Y, dientes de cobre
        L = [(-.55, r - .05), (.62, r - .05), (.95, r + .9), (.5, r + .82), (-.35, r + .55)]; o.losa(L, -.95, .95, "arena_o", ch=.05); o.caja((0, 0, 0), (1.5, .1, .55), "hueco", r=rot("x", -18), t=(0, .86, r + .42)); o.caja((0, .8, r + .92), (2.0, .4, .16), "canto"); [o.caja((x, 1.08, r + 1.0), (.26, .5, .2), "cobre", afina=(.6, .6)) for x in (-.8, -.27, .27, .8)]
        o.volver()


def cola(o):
    M = mat(rot("z", 180) @ rot("x", AT), RABO); o.en("cola", "cola"); o.mover(M); o.cil((0, 0, 0), 1.0, 3.4, "arena_o", "x", 18, b=.07)
    for i, s, F in viga(o, LT, (1.4, 1.05), (.75, .5), 7, (0, 1, 3)):
        if i == 3:
            kuba(o, F.q(0, 0, .02), F.w - .3, F.h - .3, .55, 23)
        else:
            F.placa(0, 0, F.w - .5, F.h - .5, "arena_o", .08, .16)
    mineral(o, LT, 12, .5, 8); o.cil((0, LT, 0), .6, 1.7, "cobre", "x", 16, b=.05); o.caja((0, LT + .3, -.7), (1.7, 1.2, 1.1), "arena_o", b=.08); [o.tubo([(s * .7, LT * .62, .7), (s * .5, LT * .62, 1.6)], .13, "arena", 5) for s in (1, -1)]; o.cil((0, LT * .62, 1.6), .32, 1.3, "cobre", "x", 12, b=.04)
    # contrapeso
    o.caja((0, 1.6, -1.6), (3.4, 2.2, 1.5), "arena_o", b=.14); o.volver()


def grande(o):
    o.en("grande", "grande"); H = 2.7; b = Bloque(o, sim([(1.2, 2.5), (2.1, 1.3), (2.2, -1.4), (1.5, -2.4)]), .15, H, .2, "arena", "arena"); o.cil((0, 0, .1), 2.4, .3, "grafito", "z", 26)
    for i in range(b.n):
        F = cara_b(b, i)
        if F.n[1] > .9:
            F.placa(0, 0, F.w - .1, F.h - .1, "arena_o", .08, .1)
        elif F.n[1] > .15:
            F.placa(0, 0, F.w - .12, F.h - .2, "arena_c", .16, .2); nkondi(F, 0, 0, F.w - .4, F.h - .5, .6, .85, 60 + i, k=.16)
        elif abs(F.n[0]) > .7:
            kuba(o, F.q(0, .35, .02), F.w - .3, 1.1, .6, 70 + i)
        else:
            F.rejilla(0, 0, F.w * .6, F.h * .5, 5)
    T = Cara(o, (0, 0, H), X, Y); T.escotilla(-.6, -.6, .55, "arena_c", 5); o.caja((.8, .5, H + .35), (.9, .9, .7), "arena_o", b=.06); T.cil(.8, .5, .3, .1, "cobre", .7, 12)
    o.en("grande_canon", "grande_canon"); o.cil((0, 0, 0), .55, 2.0, "arena_o", "x", 14, b=.05)
    for x in (-.55, .55):
        o.cil((x, .9, 0), .42, 1.6, "arena_c", "y", 14, b=.05); o.cil((x, 3.4, 0), .23, 4.2, "tubo", "y", 12); [o.torno((x, y, 0), [(.24, 0), (.34, .03), (.34, .24), (.24, .27)], "cobre", "y", 12, tapas=False) for y in (2.0, 3.3)]; o.torno((x, 5.0, 0), [(.24, 0), (.38, .05), (.38, .8), (.3, .88), (.17, .88), (.17, .4)], "grafito", "y", 12, tapas=False)


E_C = V(CODO) + rot("x", AN) @ V([0, -.4, 2.3]); E_R = V(RABO) + rot("z", 180) @ rot("x", AT) @ V([0, LT * .62, 1.6])


def cables(o):
    for h, E in (("cable_c", E_C), ("cable_r", E_R)):
        o.en(h, h); d = E - V(MAS); [o.tubo([V([x, 0, 0]), V([x, *d[1:]])], .075, "acero", 5) for x in (-.55, -.2, .2, .55)]; o.copias[h] = [(mat(None, MAS), igual)]


def construir():
    o = Obra(); Cara.remaches = False; casco(o); medio(o); cuello(o); cabeza(o); rodete(o); cola(o); grande(o); cables(o); Cara.remaches = True
    torreta(o, "chica", "chica", "chica_canon", "arena", "arena_c", "cobre", dos=True, L=3.2, r=.1); CHICAS.colocar(o, "chica"); o.copias["chica_canon"] = o.copias["chica"]
    OR.modelar(o, "oruga", "grafito", guias=False)
    for n, P in CARROS.items():
        OR.colocar(o, n, P, comp=True)
    for g, s in (("f", 1), ("r", -1)):
        motriz(o, OR, f"motriz{g}", f"curva{g}", s * OR.recta / 2, OR.ancho / 2, "grafito", "cobre", "arena_o"); o.copias[f"motriz{g}"] = [(P, suf(n)) for n, P in CARROS.items()]
    o.en("apoyos", "base"); [o.cil((.9, y, 1.25), 1.0, 1.3, "goma", "x", 12) or o.cil((.98, y, 1.25), .72, 1.3, "arena_o", "x", 10) for y in (-1.5, 1.5)]; o.caja((-.2, 0, 2.1), (1.3, 6.4, 1.3), "arena_o", b=.1); o.copias["apoyos"] = [(P, igual) for P in CARROS.values()]
    for h, M in (("cuello", None), ("cabeza", None), ("cola", None)):
        o.copias[h] = [(np.eye(4), igual)]
    o.copias["rodete"] = [(mat(None, EJE), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]
    o.copias["grande"] = [(mat(rot("z", g), (x, y, z)), suf(n)) for n, (x, y, z, g) in GRANDES.items()]; o.copias["grande_canon"] = [(mat(rot("z", g), (x, y, z)) @ mat(rot("x", ELEV), CAN), suf(n)) for n, (x, y, z, g) in GRANDES.items()]
    panio(o, "bandera", "bandera", 4.0, 2.5, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 4.0, 2.5)); o.copias["bandera"] = [(mat(None, p), suf(n)) for n, p in FLAGS.items()]
    o.en("asta", "hull"); o.cil((0, 0, -4.0), .08, 8.6, "acero", "z", 7); o.torno((0, 0, .3), [(.12, 0), (.2, .2), (.02, .6)], "cobre", "z", 8); o.copias["asta"] = [(mat(None, p), igual) for p in FLAGS.values()]
    return o


ESCAPES = ()
TIROS = {"AD": (10, 40), "AI": (16, 46), "TD": (13, 43), "TI": (19, 49)}
DISPAROS = tuple(sorted([(c, f"muzzle_{n}") for n, L in TIROS.items() for c in L] + list(CHICAS.disparos(24, 4)) + list(CHICAS.disparos(54, 3))))


def huesos():
    H = {"hull": (None, (0, 0, 5)), "base": (None, (0, 0, 2)), "cuello": ("hull", HOM), "cabeza": ("cuello", CODO), "rodete": ("cabeza", EJE), "cola": ("hull", RABO), "cable_c": ("hull", MAS), "cable_r": ("hull", MAS)}; OR.huesos_comp(H, CARROS)
    for n, (x, y, z, g) in GRANDES.items():
        C = mat(rot("z", g), (x, y, z)) @ mat(rot("x", ELEV), CAN); q = lambda K, p: tuple((K @ V([*p, 1]))[:3]); H[f"grande_{n}"] = ("hull", (x, y, z)); H[f"grande_canon_{n}"] = (f"grande_{n}", q(C, (0, 0, 0)))
        H[f"muzzle_{n}"] = (f"grande_canon_{n}", q(C, (0, 6.0, 0)))
    CHICAS.huesos(H)
    for n, p in FLAGS.items():
        H[f"bandera_{n}"] = ("hull", p)
    return H


def tensar(E, C, g):
    """Giro y estirón de un cable que va del mástil a E cuando la viga gira g grados alrededor de C."""
    C, M = V(C), V(MAS); a = V(E) - M; b = C + rot("x", g) @ (V(E) - C) - M; w = math.degrees(math.atan2(b[2], b[1]) - math.atan2(a[2], a[1])); return rot("x", w), (0, 0, 0), float(np.linalg.norm(b) / np.linalg.norm(a))


def pose(a, f):
    T = sorted(c for L in TIROS.values() for c in L); p, t, w = pose_fac(a, f, ANIMS, [], .35, tiros=T if a == "attack" else (), empuje=.04); s = math.sin; p["base"] = (I3, (0, 0, 0))
    for i, (n, (x, y, z, g)) in enumerate(GRANDES.items()):
        l = 1 if n[1] == "D" else -1; p[f"grande_{n}"] = (rot("z", l * 7 * (s(w + i) - s(i))) if a == "idle" else I3, (0, 0, 0)); p[f"grande_canon_{n}"] = (I3, (0, 0, 0))
        if a == "attack":
            p[f"grande_{n}"] = (rot("z", -l * (16 if n[0] == "A" else -14) * (suave(f, 0, 9) - suave(f, 60, 71))), (0, 0, 0)); e = max(golpe(f, k, 1.2, 10) for k in TIROS[n]); p[f"grande_canon_{n}"] = (I3, tuple(rot("z", g) @ V([0, -.8 * e, 0])))
    for h, amp, fase in CHICAS.torres():
        p[h] = (rot("z", amp * (s(w + fase) - s(fase)) * (1 if a == "idle" else .5 if a == "attack" else 0)), (0, 0, 0))
    for h, d, m, f0 in CHICAS.tiros(24, 4):
        j = int(h[-1]) - 1; p[h] = (I3, tuple(V(d) * m * max(golpe(f, f0, 1., 6), golpe(f, 54 + 3 * j, 1., 6))) if a == "attack" else (0, 0, 0))
    # el cuello: respira quieto, se balancea al andar y baja a morder cuando ataca
    e = suave(f, 4, 24) - suave(f, 52, 71) if a == "attack" else 0.; g = {"idle": 2.2 * s(w), "move": 1.6 * s(2 * w), "attack": -19 * e + 1.2 * e * s(6 * w)}[a]; c = {"idle": -3 * s(w - .8), "move": -1.6 * s(2 * w - .6), "attack": -24 * e}[a]; k = {"idle": 1.6 * s(w + 1) - 1.6 * s(1), "move": 1.5 * s(2 * w + 2) - 1.5 * s(2), "attack": -4 * e}[a]
    p["cuello"] = (rot("x", g), (0, 0, 0)); p["cabeza"] = (rot("z", 5 * s(w) if a == "idle" else 0) @ rot("x", c), (0, 0, 0)); p["cola"] = (rot("x", k), (0, 0, 0)); p["rodete"] = (rot("x", -360 / NC * {"idle": 2, "move": 1, "attack": 12}[a] * t), (0, 0, 0))
    p["cable_c"] = tensar(E_C, HOM, g); p["cable_r"] = tensar(E_R, RABO, k)
    for i, n in enumerate(FLAGS):
        p[f"bandera_{n}"] = (rot("z", 9 * s(w + i) + 4 * s(2 * w + 1 + i)) @ rot("x", 3 * s(w)), (0, 0, 0))
    OR.pose_comp(p, CARROS, t if a == "move" else .5, 2 if a == "move" else 0); return p
