"""Fortaleza de Nueva Seleucia, la Helépolis ("la que toma ciudades"): un crucero terrestre sobre cuatro trenes de orugas. Casco ancho de chapa inclinada, tres pisos de
superestructura que se van angostando, tres torres dobles pesadas, cuatro medias, celdas verticales y un mástil de radares. Escala: 1,5 unidades por metro."""
from zsl_estilo import *

ANIMS = FASES
OR = Oruga(2.0, 5, 8, 4.0)
CARROS = {n: (np.eye(4) if n[1] == "D" else ESX) @ mat(None, (8.1, y, 0)) for n, y in (("FD", 9.2), ("FI", 9.2), ("TD", -7.6), ("TI", -7.6))}
_h, _1, _2, _3 = ((6.2, 4.9), (10.8, 5.0), (11.2, 5.9), (10.1, 8.0), (9.1, 8.3)), ((9.0, 8.3), (9.1, 8.4), (9.2, 8.9), (8.4, 11.6), (7.7, 11.9)), ((4.9, 11.9), (5.1, 12.0), (5.2, 12.4), (4.5, 14.8), (3.9, 15.1)), ((3.3, 15.1), (3.4, 15.2), (3.5, 15.6), (2.9, 17.9), (2.4, 18.2))
CAS = [(21.2, ((5.4, 4.3), (8.0, 4.4), (8.3, 5.0), (7.8, 5.6), (7.0, 5.8))), (17.0, ((6.2, 4.9), (10.4, 5.0), (10.8, 5.9), (9.9, 7.7), (8.9, 8.0))), (13.5, _h), (6.5, _h), (-.5, _h), (-7.5, _h), (-14.5, _h), (-17.8, _h), (-19.4, ((5.8, 4.9), (10.0, 5.0), (10.3, 5.9), (9.4, 7.7), (8.5, 7.9)))]
P1 = [(10.2, ((6.0, 8.3), (7.4, 8.4), (7.5, 8.7), (7.2, 9.0), (6.6, 9.1))), (7.6, _1), (2.6, _1), (-2.4, _1), (-7.4, _1), (-11.0, _1), (-12.0, ((8.4, 8.3), (8.5, 8.4), (8.6, 8.9), (7.8, 11.2), (7.1, 11.4)))]
P2 = [(1.2, ((3.4, 11.9), (3.9, 12.0), (4.0, 12.3), (3.8, 12.6), (3.4, 12.7))), (-.4, _2), (-4.6, _2), (-8.0, _2), (-8.8, ((4.5, 11.9), (4.7, 12.0), (4.8, 12.4), (4.2, 14.4), (3.6, 14.7)))]
P3 = [(-1.0, ((2.4, 15.1), (2.8, 15.2), (2.9, 15.6), (2.6, 16.3), (2.2, 16.4))), (-2.0, _3), (-6.4, _3), (-7.0, ((3.0, 15.1), (3.1, 15.2), (3.2, 15.6), (2.7, 17.5), (2.2, 17.8)))]
GRANDES = {"A": (0, 14.9, 8.35, 0), "B": (0, 5.2, 11.95, 0), "C": (0, -15.6, 8.35, 180)}
CAN = (0, 2.7, 1.55)
CHICAS = Bateria("chica", "chica", "chica_canon", [("1", 6.5, .0, 11.98, -40, 1.12), ("2", -6.5, .0, 11.98, 40, 1.12), ("3", 6.5, -6.6, 11.98, -120, 1.12), ("4", -6.5, -6.6, 11.98, 120, 1.12)], (0, 1.05, .54), (0, 4.6, .54), .35, 16)
RADAR = (0, -4.2, 23.1)


def casco(o):
    o.en("casco", "hull")
    A, B = "arena", "arena_o"
    pt = carroceria(o, CAS, [B, B, (A, A, "arena_c", A, A, "arena_c", A, B), (A, A, A, B, A, A, A, B)], (None, A, A, A, A, A, A, B), base=B, e=.09, ch=.035, junta=.02)
    f = lambda q, i, j, k=.09: Cara.entre(o, q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), k)
    F = f(pt, 2, 3); F.sello(.2, 0, 4.2, 1.9, .78, .3); F.manija(-2.8, 0, .5, 90); F.panel(-2.8, 0, .7, 1.5, B, .1)
    F = f(pt, 3, 3); [F.panel(u, 0, 2.0, 1.75, m, .2) for u, m in ((2.3, "arena_c"), (0, A), (-2.3, "arena_c"))]; [F.caja(u, .1, 1.1, .4, .05, "grafito", .125, .02) for u in (2.3, -2.3)]
    F = f(pt, 4, 3); F.rejilla(1.7, 0, 3.0, 1.6, 9); F.puerta(-1.7, 0, 2.6, 1.7, B, 5)
    F = f(pt, 5, 3); [F.panel(u, 0, 2.0, 1.75, m, .2) for u, m in ((2.3, "arena_c"), (0, A), (-2.3, B))]; F.sobre(.125).rejilla(-2.3, 0, 1.4, 1.1, 5)
    F = f(pt, 6, 3); F.rejilla(0, 0, 2.4, 1.5, 7); F = f(pt, 1, 3); F.panel(0, 0, 2.3, 1.5, "arena_c", .2); F.manija(0, .4, .5)
    # faja baja: remaches y defensas de caucho
    for i in range(2, 7):
        F = f(pt, i, 2); F.fila(-3.0 if i < 6 else -1.3, 0, 3.0 if i < 6 else 1.3, 0, 9 if i < 6 else 4, 0, .05)
    # faldones de los trenes: paneles colgados entre las ruedas de punta
    for y0 in (9.2, -7.6):
        for k in range(4):
            F = Cara(o, (10.35, y0 + (k - 1.5) * 3.1, 3.85), Y, Z); F.panel(0, .1, 2.85, 2.0, ("arena_c", B, A, "arena_c")[k], .25, .12); F.bisagra(-.8, 1.12, .5); F.bisagra(.8, 1.12, .5)
            if k in (1, 2):
                [F.caja(0, v, 1.9, .16, .06, A if k == 1 else B, .155, .02) for v in (-.35, .05, .45)]
    escalera(o, (10.75, .8, 1.6), (10.95, .8, 5.6), (0, 1, 0), "grafito", .9, .45); o.caja((10.3, .8, 1.6), (1.2, 1.6, .12), "grafito", b=.03)
    # baranda de cubierta y pañoles
    for a, b in ((13.4, 10.6), (6.9, 1.0), (-.6, -7.2), (-13.2, -17.4)):
        baranda(o, [(9.3, a, 8.4), (9.3, b, 8.4)], "grafito", .75, 1.4, .03)
    # primer piso
    q = carroceria(o, P1, [None, B, (A, A, "arena_c", A, A, B), (A, A, A, A, A, A)], (None, A, A, A, A, B), base=B, e=.08, ch=.03, junta=.02)
    F = f(q, 1, 3, .08); F.panel(1.1, 0, 1.9, 2.1, B, .25); F.puerta(-1.1, -.1, 1.8, 2.0, B, 3)
    F = f(q, 2, 3, .08); [F.ventana(u, .5, .9, .5, .1, "arena_c") for u in (-1.6, -.4, .8)]; F.panel(-.4, -.6, 3.4, .9, "arena_c", .16); F.rejilla(1.95, .1, .7, 1.8, 7)
    F = f(q, 3, 3, .08); F.sello(.8, 0, 2.6, 2.1, .8, .3); F.panel(-1.5, 0, 1.5, 2.1, B, .2); F.sobre(.125).rejilla(-1.5, .2, 1.0, 1.2, 6)
    F = f(q, 4, 3, .08); F.puerta(.6, -.1, 1.7, 2.0, B, 3); F.ventana(-1.0, .5, .9, .5, .1, "arena_c")
    baranda(o, [(7.8, 7.2, 11.98), (7.8, 1.8, 11.98)], "grafito", .75, 1.4, .03); baranda(o, [(7.8, -2.0, 11.98), (7.8, -4.8, 11.98)], "grafito", .75, 1.4, .03); baranda(o, [(7.8, -8.4, 11.98), (7.8, -10.9, 11.98), (4.2, -11.2, 11.98)], "grafito", .75, 1.4, .03)
    lanzahumo(o, (7.2, 7.0, 12.0), -45, 5, True, .9)
    # segundo piso
    r = carroceria(o, P2, [None, B, (A, A, "arena_c", B), (A, A, A, A)], (None, A, A, B), base=B, e=.07, ch=.03, junta=.018)
    F = f(r, 1, 3, .07); F.panel(.9, 0, 1.8, 1.8, "arena_c", .22); F.puerta(-1.05, -.1, 1.5, 1.7, B, 3); F = f(r, 2, 3, .07); F.rejilla(0, .1, 2.4, 1.5, 8)
    baranda(o, [(4.0, -.4, 15.15), (4.0, -8.0, 15.15)], "grafito", .75, 1.4, .03)
    # puente: ranuras corridas
    s = carroceria(o, P3, [None, B, (A, A, B), (A, A, A)], (None, A, B), base=B, e=.06, ch=.025, junta=.015)
    F = f(s, 1, 3, .06); F.placa(0, .45, 4.0, .75, "arena_c", .08, .14); [F.sobre(.08).placa(u, .45, .82, .36, "vidrio", .03, .06) for u in (-1.44, -.48, .48, 1.44)]; F.panel(0, -.55, 2.6, .8, B, .14, .07)
    # chimeneas inclinadas atrás del segundo piso
    o.mover(mat(rot("x", 18), (2.1, -8.6, 14.4))); o.caja((0, 0, .9), (1.5, 1.5, 2.6), B, b=.14); [o.caja((0, -.77, .4 + .4 * k), (1.1, .06, .2), "hueco") for k in range(4)]; o.caja((0, 0, 2.26), (1.25, 1.25, .16), "grafito", b=.04); o.caja((0, 0, 2.36), (.95, .95, .04), "hueco"); o.volver()
    faro(o, (6.4, 21.3, 5.0), 1.0); ancla_remolque(o, (4.6, 21.35, 3.9), 1.0); o.caja((9.3, -19.55, 6.6), (.6, .14, .5), "roja", b=.03)
    canasto(o, (6.7, -14.6, 8.35), (2.0, 2.6, .9), False); [o.caja((6.7, -15.2 + 1.2 * k, 8.8), (1.5, .95, .8), m, b=.06) for k, m in ((0, "caja_m"), (1, B))]


def medio(o):
    o.en("medio", "hull")
    B, A = "arena_o", "arena"
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (4.4, z0), (5.9, z0 + 1.2), (5.9, 5.1), (-5.9, 5.1), (-5.9, z0 + 1.2), (-4.4, z0), (0, z0))] for y, z0 in ((20.2, 3.2), (17.0, 1.5), (-16.5, 1.5), (-19.0, 3.0))], "negro2")
    for y in (9.2, -7.6):
        [o.cil((0, y + d, 2.2), .55, 14.0, "grafito", "x", 12) for d in (-3.4, 3.4)]
    # proa
    F = Cara.entre(o, (7.0, 21.2, 5.8), (-7.0, 21.2, 5.8), (-8.9, 17.0, 8.0), (8.9, 17.0, 8.0), .0); F.placa(0, 0, 15.2, 4.5, A, .09, .6)
    for u, w in ((-5.0, 3.6), (0, 5.4), (5.0, 3.6)):
        F.panel(u, -.1, w, 2.9, "arena_c" if u else B, .35, .12)
    [F.sobre(.155).manija(u, .9, .6) for u in (-5, 5)]; F.sobre(.155).rejilla(0, .2, 3.6, 1.6, 8); [F.sobre(.155).cierre(s * 2.2, -1.0, 0) for s in (1, -1)]
    F = Cara(o, (0, 21.3, 5.05), -X, Z); F.panel(0, 0, 8.2, 1.1, A, .2, .1); rotulo(o, F.q(0, 0, .15), "ΕΛΕΠΟΛΙΣ", .62, "rotulo_o"); o.caja((0, 21.0, 3.9), (9.6, 1.0, .9), "grafito", b=.16); o.cil((0, 21.6, 3.9), .34, 1.6, "tubo", "x", 12)
    # cubiertas y barbetas
    T = Cara(o, (0, 0, 8.4), X, Y); T.cil(0, 14.9, 3.55, .16, "grafito", 0, 30, .03); T.cil(0, -15.6, 3.55, .16, "grafito", 0, 30, .03)
    for s in (1, -1):
        T.escotilla(s * 6.2, 15.6, .6); T.panel(s * 6.4, 12.4, 2.6, 1.8, "arena_c", .25); T.manija(s * 6.4, 12.4, .5); T.rejilla(s * 6.0, -12.9, 3.0, .9, 5)
        T.cil(s * 4.4, 18.0 - .5, .3, .2, "grafito", -.3, 10)
    F = Cara.entre(o, (6.6, 10.2, 9.1), (-6.6, 10.2, 9.1), (-7.7, 7.6, 11.9), (7.7, 7.6, 11.9), .0); F.placa(0, 0, 13.4, 3.6, A, .08, .5); [F.panel(u, -.1, 3.4, 2.4, m, .3) for u, m in ((-4.2, "arena_c"), (4.2, "arena_c"))]; F.panel(0, -.1, 4.2, 2.4, B, .3); F.fila(-6.0, 1.5, 6.0, 1.5, 16, .08)
    T = Cara(o, (0, 0, 11.98), X, Y); T.cil(0, 5.2, 3.5, .12, "grafito", 0, 30, .03)
    # celdas verticales detrás del segundo piso
    T.placa(0, -10.0, 6.6, 2.1, "grafito", .08, .12)
    for i in range(6):
        for j in range(2):
            T.placa((i - 2.5) * 1.05, -10.0 + (j - .5) * .96, .94, .84, "arena_c" if (i + j) % 2 else A, .08, .08, .08)
    F = Cara.entre(o, (3.4, 1.2, 12.7), (-3.4, 1.2, 12.7), (-3.9, -.4, 15.1), (3.9, -.4, 15.1), .0); F.placa(0, 0, 6.9, 2.75, A, .07, .35); F.panel(0, -.1, 4.4, 1.7, "arena_c", .28); F.sobre(.125).rejilla(0, 0, 2.6, 1.0, 5)
    T = Cara(o, (0, 0, 15.17), X, Y); [T.panel(s * 1.6, -7.75, 1.2, .8, B, .1) for s in (1, -1)]
    # puente: ventanal en ranura
    F = Cara.entre(o, (2.2, -1.0, 16.4), (-2.2, -1.0, 16.4), (-2.4, -2.0, 18.2), (2.4, -2.0, 18.2), .0); F.placa(0, 0, 4.5, 2.0, A, .06, .25); F.placa(0, .2, 4.1, .85, "arena_c", .08, .16, .06); [F.sobre(.14).placa(d, .2, .88, .44, "vidrio", .03, .08) for d in (-1.47, -.49, .49, 1.47)]
    # mástil de radares
    k = [(18.2, 1.0), (20.4, .78), (22.6, .46)]; o.loft([[V([x * e, -4.2 + y * e, z]) for x, y in ((1.7, -1.7), (1.7, 1.7), (-1.7, 1.7), (-1.7, -1.7), (1.7, -1.7))] for z, e in k], A)
    for g in range(4):
        R = rot("z", 90 * g); n = R @ V([0, 1, .17]); K = Cara(o, V([0, -4.2, 19.4]) + R @ V([0, 1.51, 0]), -(R @ X), np.cross(n, -(R @ X))); K.placa(0, 0, 2.1, 1.6, "grafito", .06, .2); K.placa(0, 0, 1.96, 1.46, B, .05, .17, .04); [K.caja((i - 2) * .36, 0, .03, 1.2, .012, "grafito", .09) for i in range(5)]; [K.caja(0, v, 1.7, .03, .012, "grafito", .09) for v in (-.35, .35)]
        K = Cara(o, V([0, -4.2, 21.5]) + R @ V([0, 1.06, 0]), -(R @ X), np.cross(n, -(R @ X))); [K.caja(0, v, 1.25, .1, .1, "grafito", 0, .02) for v in (-.42, -.14, .14, .42)]
    o.cil((0, -4.2, 22.75), .62, .34, "grafito", "z", 16, b=.05); [antena_l(o, (s * 2.0, y, 18.2), h) for s, y, h in ((1, -6.0, 5.2), (-1, -6.0, 5.2), (1, -2.6, 3.4))]; visor(o, (-1.7, -2.6, 18.2), .8)
    # popa
    F = Cara(o, (0, -19.5, 6.5), X, Z); F.panel(0, 0, 16.0, 2.2, A, .4, .1); G = F.sobre(.135); G.puerta(0, 0, 4.4, 1.7, B, 7); [G.rejilla(s * 5.0, 0, 3.6, 1.5, 7) for s in (1, -1)]
    # nombre en el costado del primer piso y en la faja
    for s in (1, -1):
        k = Cara(None, V([s * 11.13, -11.0, 5.5]), Y * s, V([s * .4, 0, .9])); rotulo(o, k.q(0, 0, .03), "ΣΛ 01", .6, "rotulo")


def grande(o):
    """Torre doble pesada: cara del frente en cuña, techo por paños y telémetro."""
    o.en("grande", "grande")
    k0 = len(o.partes)
    E = [(3.7, 1.5, 1.8, 1.45, .55, 1.1, 1.75), (2.5, 2.6, 3.0, 2.0, .2, 1.05, 2.75), (-2.3, 2.9, 3.35, 2.35, .2, 1.1, 3.0), (-3.7, 2.4, 2.8, 1.95, .55, 1.25, 2.6)]
    pt = coraza(o, E, "arena_o", ["arena_c", "arena", "arena"], ["arena", "arena", "arena"], e=.09, ch=.035, junta=.02, falda=["arena_o"] * 3)
    F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .09); F.panel(1.2, 0, 1.9, 1.45, "arena_o", .2); F.panel(-1.1, 0, 2.2, 1.45, "arena_c", .2); F.manija(-1.1, .3, .5); o.caja((3.1, -.8, 2.35), (1.1, .8, .7), "arena_o", b=.08); o.cil((3.4, -.38, 2.35), .2, .06, "lente", "y", 10)
    espejar(o, k0); o.cil((0, 0, .08), 3.0, .22, "negro2", "z", 28); T = Cara(o, (0, 0, 3.09), X, Y); T.escotilla(-1.2, -.9, .5); T.escotilla(1.2, -.9, .5); T.rejilla(0, -1.2, .9, 1.5, 5); T.fila(-1.7, 1.6, 1.7, 1.6, 8)
    F = Cara(o, (0, -3.8, 1.6), X, Z); F.puerta(0, 0, 2.6, 1.3, "arena_o", 4, .18)
    o.en("grande_canon", "grande_canon")
    for x in (-.95, .95):
        o.caja((x, .5, 0), (1.35, 1.4, 1.15), "arena_o", b=.16); o.torno((x, 1.1, 0), [(.56, 0), (.5, 1.5), (.4, 1.7)], "grafito", "y", 14, tapas=False)
        for i in range(3):
            o.torno((x, 2.7 + 1.35 * i, 0), [(.37, 0), (.35, 1.25)], "arena_c" if i % 2 else "arena", "y", 14, tapas=False); o.cil((x, 4.0 + 1.35 * i, 0), .38, .12, "grafito", "y", 14, b=.02)
        o.torno((x, 6.7, 0), [(.29, 0), (.26, 3.0)], "tubo", "y", 12, tapas=False); o.torno((x, 9.6, 0), [(.27, 0), (.42, .1), (.42, .95), (.3, 1.1), (.18, 1.1)], "grafito", "y", 12, tapas=False); o.cil((x, 10.62, 0), .2, .1, "hueco", "y", 10)


def radar(o):
    o.en("radar", "radar")
    o.cil((0, 0, .15), .45, .3, "grafito", "z", 14, b=.04); o.caja((0, -.1, .8), (3.9, .5, .95), "arena_o", b=.08); K = Cara(o, (0, .16, .8), -X, Z); K.placa(0, 0, 3.6, .8, "grafito", .05, .1); [K.caja((i - 5) * .31, (j - .5) * .34, .26, .28, .03, "negro2", .05, .01) for i in range(11) for j in range(2)]


def construir():
    o = Obra()
    Cara.remaches = False
    casco(o); medio(o); grande(o); radar(o)
    Cara.remaches = True
    torreta(o, "chica", "chica", "chica_canon", "arena", "arena_c", "grafito", dos=True, L=3.2, r=.1)
    estacion(o, "arma", "arma", L=3.0, r=.09, humo=False)
    OR.modelar(o, "oruga", "grafito")
    for n, P in CARROS.items():
        OR.colocar(o, n, P, comp=True)
    for g, s in (("f", 1), ("r", -1)):
        motriz(o, OR, f"motriz{g}", f"curva{g}", s * OR.recta / 2, OR.ancho / 2, "grafito", "arena_o", "arena_o"); o.copias[f"motriz{g}"] = [(P, suf(n)) for n, P in CARROS.items()]
    o.en("apoyos", "base")
    for y in np.linspace(-3.4, 3.4, 3):
        o.cil((.9, y, 1.85), 1.5, 1.4, "goma", "x", 16, b=.07); o.cil((.95, y, 1.85), 1.2, 1.4, "arena_o", "x", 14, b=.05); o.cil((1.7, y, 1.85), .5, .24, "grafito", "x", 12, b=.05)
        for k in range(6):
            t = math.pi / 3 * k; o.bulon((1.65, y + .85 * math.cos(t), 1.85 + .85 * math.sin(t)), (1, 0, 0), "grafito", .09, .06)
    o.caja((-.2, 0, 2.2), (1.4, 10.4, 1.7), "negro2", b=.12); o.copias["apoyos"] = [(P, igual) for P in CARROS.values()]
    o.copias["grande"] = [(mat(rot("z", g), (x, y, z)), suf(n)) for n, (x, y, z, g) in GRANDES.items()]; o.copias["grande_canon"] = [(mat(rot("z", g), (x, y, z)) @ mat(rot("x", 4 if n != "C" else 7), CAN), suf(n)) for n, (x, y, z, g) in GRANDES.items()]
    CHICAS.colocar(o, "chica"); o.copias["chica_canon"] = o.copias["chica"]
    o.copias["radar"] = [(mat(None, RADAR), igual)]; o.copias["arma"] = [(mat(I3 * .9, (3.1, -.95, 15.2)), suf("D")), (mat(I3 * .9, (-3.1, -.95, 15.2)), suf("I"))]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = {"A": 14, "B": 26, "C": 38}
DISPAROS = tuple(sorted([(c, f"muzzle_{n}{l}") for n, c in TIROS.items() for l in "di"] + [(c + 28, f"muzzle_{n}{l}") for n, c in (("A", 14), ("B", 26)) for l in "di"] + list(CHICAS.disparos(20, 7)) + list(CHICAS.disparos(48, 4))))


def huesos():
    H = {"hull": (None, (0, 0, 5)), "base": (None, (0, 0, 2)), "radar": ("hull", RADAR)}
    OR.huesos_comp(H, CARROS)
    for n, (x, y, z, g) in GRANDES.items():
        M = mat(rot("z", g), (x, y, z)); C = M @ mat(rot("x", 4 if n != "C" else 7), CAN); q = lambda K, p: tuple((K @ V([*p, 1]))[:3])
        H[f"grande_{n}"] = ("hull", (x, y, z)); H[f"grande_canon_{n}"] = (f"grande_{n}", q(C, (0, 0, 0)))
        for l, s in (("d", 1), ("i", -1)):
            H[f"muzzle_{n}{l}"] = (f"grande_canon_{n}", q(C, (s * .95, 10.9, 0)))
    CHICAS.huesos(H)
    for l in "DI":
        H[f"arma_{l}"] = ("hull", (lado(l) * 3.1, -.95, 15.2))
    return H


def pose(a, f):
    N = ANIMS[a]
    T = [(c, 1) for c in TIROS.values()] + [(42, 1), (54, 1)]
    p, t, w = pose_fac(a, f, ANIMS, [], .35, tiros=[c for c, _ in T] if a == "attack" else (), empuje=.05)
    p["base"] = (I3, (0, 0, 0)); p["radar"] = (rot("z", 360 * t), (0, 0, 0)); s = math.sin
    for i, (n, (x, y, z, g)) in enumerate(GRANDES.items()):
        p[f"grande_{n}"] = (rot("z", (6, -5, 7)[i] * (s(w + i) - s(i))) if a == "idle" else I3, (0, 0, 0)); p[f"grande_canon_{n}"] = (I3, (0, 0, 0))
        if a == "attack":
            p[f"grande_{n}"] = (rot("z", (14, -11, -16)[i] * (suave(f, 0, 11) - suave(f, 58, 71))), (0, 0, 0)); c = TIROS[n]; e = max(golpe(f, k, 1.4, 11) for k in ((c, c + 28) if n != "C" else (c,))); p[f"grande_canon_{n}"] = (I3, tuple(rot("z", g) @ V([0, -1.15 * e, 0])))
    for k, (h, amp, fase) in enumerate(CHICAS.torres()):
        p[h] = (rot("z", amp * (s(w + fase) - s(fase)) * (1 if a == "idle" else .5 if a == "attack" else 0)), (0, 0, 0))
    for h, d, m, f0 in CHICAS.tiros(20, 7):
        j = int(h[-1]) - 1; p[h] = (I3, tuple(V(d) * m * max(golpe(f, f0, 1., 6), golpe(f, 48 + 4 * j, 1., 6))) if a == "attack" else (0, 0, 0))
    for l in "DI":
        p[f"arma_{l}"] = (rot("z", 22 * lado(l) * s(w)) if a != "move" else I3, (0, 0, 0))
    OR.pose_comp(p, CARROS, t if a == "move" else .5, 2 if a == "move" else 0)
    return p
