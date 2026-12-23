"""Fortaleza Kraken (HSN), según arte/referencias/fortaleza_HSN.png."""
from comun import *

MATS = {"petroleo": dict(c=(38, 66, 78), r=.44, me=.2, g=.8, s=1., pan=1.35, fi=(138, 146, 146)), "petroleo2": dict(c=(28, 48, 58), r=.46, me=.25, g=.7, s=1., fi=(120, 128, 130)),
        "oro": dict(c=(168, 130, 66), r=.38, me=.85, g=.5, s=1.1), "blanco": dict(c=(222, 224, 220), r=.5, g=.5, s=.6),
        "aviso": dict(c=(206, 146, 30), r=.5, g=.8, s=1.), "acero": dict(c=(56, 60, 64), r=.48, me=.7, g=.5, s=.9)}
OR = Oruga(2.05, 8, 10, 3.1)
E = en_esquinas(8.2, 10.6)
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])
GR = Bateria("torre", "torre", "canon", [("FR", 5.2, 10.2, 5.75, -3, 1.15), ("FL", -5.2, 10.2, 5.75, 3, 1.15), ("R", 0, -14.2, 7.95, 180, .8)], (0, 1.6, 1.75), (0, 9.2, 1.75), retro=.9, amp=9)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.6, -2.6, 9.05, -30, .8), ("B", -3.6, -2.6, 9.05, 30, .8)], (0, 1, .54), (0, 4.2, .54))


def carro(o):
    OR.apoyos(o, "carro", "carro")
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        OR.rueda(o, "carro", h, y, 1.55)
    o.en("carro", "carro")
    x, L = 1.66, OR.recta / 2
    # panel lateral acanalado, con flejes de bronce
    o.losa([(-L - .2, 1.15), (L - 1.3, 1.0), (L - .55, 1.9), (L - .55, 3.6), (L - 1.0, 4.1), (-L + .2, 4.1), (-L - .6, 3.3), (-L - .6, 1.7)], 1.4, x + .2, "petroleo2", ch=.08)
    for k in range(8):
        o.caja((x + .27, -.55, 1.45 + k * .32), (.2, 2 * L - 2.3, .17), "petroleo", b=.05)
    for y in (-L + .15, -.6, L - 1.25):
        o.caja((x + .34, y, 2.55), (.26, .34, 3.1), "oro", b=.07)
        for z in (1.25, 2.55, 3.85):
            o.bulon((x + .47, y, z), (1, 0, 0), "acero", .08, .06)
    # caja delantera con ganchos y faros (la "pezuña")
    for s in (1, -1):
        o.caja((-1.9, s * (L + .6), 2.0), (1.1, 2.6, 2.6), "petroleo", b=.25)
        o.torno((-1.9, s * (L + 2.02), 1.5), [(.42, -.1), (.42, .1), (.25, .1), (.25, -.1)], "oro", "y" if False else "x", 12, cerrado=True)
        o.caja((-1.9, s * (L + 1.95), 2.55), (.5, .1, .28), "luz", b=.03)
    o.caja((-1.9, 0, 2.4), (.9, 2 * L, 1.7), "petroleo2", b=.15)
    # cubierta del carro
    o.caja((0, 0, 4.62), (3.0, 2 * L - .2, .34), "acero", b=.08)
    for y0, y1, m in ((-L + .2, -L / 3, "petroleo"), (-L / 3, L / 3, "petroleo2"), (L / 3, L - .2, "petroleo")):
        o.chapa([(1.5, y0, 4.79), (1.5, y1, 4.79), (-1.5, y1, 4.79), (-1.5, y0, 4.79)], m, e=.16)
    for s in (1, -1):
        o.caja((0, s * (L + .7), 4.45), (2.9, 1.5, .95), "acero", b=.22)
        o.caja((.95, s * (L + 1.0), 4.55), (1.0, 1.1, 1.0), "oro", b=.12)
        o.caja((.95, s * (L + 1.58), 4.5), (.55, .1, .36), "luz", b=.03)
        o.caja((-.9, s * (L + 1.42), 4.45), (.8, .1, .5), "oruga", b=.03)
        o.torno((.95, s * (L + 1.0), 5.2), [(.26, -.08), (.26, .08), (.14, .08), (.14, -.08)], "oro", "x", 10, cerrado=True)
    # fuelle y perno al casco
    for k in range(4):
        o.cil((-2.35 - k * .22, 1.6, 3.5), .8 - .03 * (k % 2) * 4, .16, "oruga", "x", 14)
        o.cil((-2.35 - k * .22, -1.6, 3.5), .8 - .03 * (k % 2) * 4, .16, "oruga", "x", 14)
    for y in (1.6, -1.6):
        o.cil((-3.3, y, 3.5), .95, .3, "oro", "x", 14, b=.08)


def casco(o):
    o.en("casco", "hull")
    # plataforma baja
    S = [(17.0, 4.6, 2.4, 4.7), (16.0, 5.0, 1.8, 5.3), (-16.4, 5.0, 1.8, 5.3), (-17.2, 4.6, 2.4, 4.8)]
    o.loft([[(0, y, a), (w - .4, y, a), (w, y, a + .6), (w, y, b - .35), (w - .35, y, b), (0, y, b)] for y, w, a, b in S], "acero")
    # frente con persiana y ganchos
    placa(o, (1.55, 17.0, 3.6), -X, Z, 3.0, 2.0, "petroleo", e=.22, corte=.2)
    for k in range(5):
        o.caja((1.55, 17.27, 2.85 + k * .37), (2.6, .16, .2), "petroleo2", b=.05)
    placa(o, (3.75, 17.0, 3.6), -X, Z, 1.2, 2.2, "oro", e=.3, corte=.2)
    o.cil((3.75, 17.35, 3.4), .42, .3, "acero", "y", 12, b=.06)
    o.caja((2.2, 16.95, 5.15), (4.6, .8, .5), "petroleo", b=.12)
    for x_ in (.8, 3.9):
        o.caja((x_, 16.6, 5.5), (.6, .5, .5), "oro", b=.08)
        o.torno((x_, 16.6, 5.95), [(.34, -.09), (.34, .09), (.19, .09), (.19, -.09)], "oro", "x", 10, cerrado=True)
    # cubierta delantera, chapas a dos tonos, y borde
    ys = [16.2, 13.4, 10.6, 7.8, 5.2]
    for i, (p, q) in enumerate(zip(ys, ys[1:])):
        o.chapa([(4.7, p, 5.3), (2.4, p, 5.3), (2.4, q, 5.3), (4.7, q, 5.3)], "acero" if i % 2 else "petroleo2", e=.12)
        o.chapa([(2.35, p, 5.3), (.04, p, 5.3), (.04, q, 5.3), (2.35, q, 5.3)], "petroleo2" if i % 2 else "acero", e=.12)
    # barbeta y repisa de las torres (vuelan sobre el casco)
    o.cil((5.2, 10.2, 5.5), 2.75, .7, "acero", "z", 28, b=.1)
    o.cil((5.2, 10.2, 5.84), 2.5, .14, "oro", "z", 28)
    for x_, y, w, l, h in ((1.4, 12.2, 1.8, 1.3, .7), (1.5, 8.2, 2.2, 1.5, .9), (.8, 14.6, 1.2, .8, .4)):
        o.caja((x_, y, 5.4 + h / 2), (w, l, h), "petroleo", b=.12)
        for k in range(3):
            o.caja((x_ - w * .3 + k * w * .3, y, 5.44 + h), (w * .16, l * .6, .08), "oruga")
    o.tubo([(.5, 6.4, 5.5), (3.0, 6.6, 5.5), (3.6, 8.0, 5.5)], .12, "oro")
    # -- costado entre carros
    for y, w, m in ((3.4, 3.0, "petroleo"), (.0, 3.4, "petroleo2"), (-3.4, 3.0, "petroleo")):
        placa(o, (5.0, y, 3.5), Y, Z, w, 2.4, m, e=.24, corte=.12)
        for k in range(5):
            o.caja((5.28, y, 2.6 + k * .42), (.14, w * .72, .2), "petroleo2" if m == "petroleo" else "acero", b=.04)
    for y in (5.1, 1.75, -1.75, -5.1):
        o.caja((5.2, y, 3.5), (.5, .32, 2.7), "oro", b=.08)
    # -- superestructura: bloque largo de costados inclinados
    y0, y1 = 5.0, -12.4
    q = [(5.5, 5.3), (6.0, 6.3), (5.4, 8.6), (4.8, 9.0)]
    o.loft([[(0, y, 5.3), *[(x_ - d, y, z) for x_, z in q], (0, y, 9.0)] for y, d in ((y0, 0), (y1, 0))], "petroleo2")
    # frente inclinado
    o.loft([[(0, 6.6, 5.3), (4.6, 6.6, 5.3), (4.6, 6.6, 5.32), (4.6, 6.6, 5.34), (4.6, 6.6, 5.36), (0, 6.6, 5.36)], [(0, y0, 5.3), *[(x_, y0, z) for x_, z in q], (0, y0, 9.0)]], "petroleo2")
    o.chapa([(4.4, 6.6, 5.4), (.04, 6.6, 5.4), (.04, y0, 8.9), (4.6, y0, 8.9)], "petroleo", e=.2)
    ys = [5.0, 2.2, 1.5, -1.9, -2.6, -6.0, -6.7, -9.4, -12.4]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        L = lambda y, k: V([q[k][0], y, q[k][1]])
        if a - b < 1:
            for k in (1,):
                o.chapa([L(b, 1), L(a, 1), L(a, 2), L(b, 2)], "oro", e=.34, ch=.1)
            o.chapa([L(b, 2), L(a, 2), L(a, 3), L(b, 3)], "oro", e=.3, ch=.08)
            for z in (.2, .5, .8):
                o.bulon(L((a + b) / 2, 1) * (1 - z) + L((a + b) / 2, 2) * z + V([.33, 0, .06]), (1, 0, .26), "acero", .1, .07)
            continue
        o.chapa([L(b, 0), L(a, 0), L(a, 1), L(b, 1)], "acero", e=.12)
        o.chapa([L(b, 1), L(a, 1), L(a, 2), L(b, 2)], "petroleo", e=.18)
        o.chapa([L(b, 2), L(a, 2), L(a, 3), L(b, 3)], "petroleo", e=.18)
        n = V([.967, 0, .253])
        if i == 2:                               # estrella blanca de cuatro puntas
            c = (L((a + b) / 2, 1) + L((a + b) / 2, 2)) / 2 + n * .2
            up = np.cross(n, Y)
            up = up if up[2] > 0 else -up
            for k in range(4):
                d = Y * math.cos(k * math.pi / 2) + up * math.sin(k * math.pi / 2)
                e = Y * math.cos(k * math.pi / 2 + math.pi / 2) + up * math.sin(k * math.pi / 2 + math.pi / 2)
                o.malla([c, c + d * .32 - e * .2, c + d * 1.02, c + d * .32 + e * .2, c + n * .1], [(1, 2, 4), (2, 3, 4), (0, 1, 4), (3, 0, 4)], "blanco")
        else:
            for k in range(6):
                u = .12 + k * .15
                o.caja((0, 0, 0), (.16, (a - b) * .8, .2), "petroleo2", b=.05, r=rot("y", -14.6), t=(L((a + b) / 2, 1) * (1 - u) + L((a + b) / 2, 2) * u + n * .2))
    # techo
    ys = [4.9, .6, -4.0, -8.4, -12.3]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        o.chapa([(4.75, a, 9.0), (2.5, a, 9.0), (2.5, b, 9.0), (4.75, b, 9.0)], "petroleo" if i % 2 else "petroleo2", e=.12)
        o.chapa([(2.45, a, 9.0), (.03, a, 9.0), (.03, b, 9.0), (2.45, b, 9.0)], "petroleo2" if i % 2 else "petroleo", e=.12)
    # contenedores con flejes, motor, caja grande de atrás
    cajon(o, (3.2, -6.0, 9.65), (2.0, 2.6, 1.1), "petroleo2")
    cajon(o, (3.2, -9.6, 9.75), (2.4, 3.4, 1.3), "petroleo")
    reja(o, (1.1, -9.8, 9.25), (1.6, 3.0, .3), 1, 8, "oruga", "acero")
    # -- popa: plataforma de las grúas
    o.caja((6.0, -13.6, 5.9), (4.4, 6.0, 1.2), "petroleo", b=.2)
    o.caja((6.0, -13.6, 6.55), (4.2, 5.8, .2), "acero", b=.06)
    baranda(o, [(8.0, -10.9, 6.65), (8.0, -16.4, 6.65), (4.2, -16.4, 6.65)], h=.8)
    o.caja((1.9, -14.4, 6.6), (3.8, 4.4, 2.6), "petroleo2", b=.2)
    placa(o, (1.9, -16.6, 6.5), X, Z, 3.2, 1.9, "petroleo", e=.14, corte=.2)
    reja(o, (1.9, -16.8, 6.5), (2.6, .16, 1.4), 2, 6, "oruga")
    placa(o, (2.3, -17.2, 3.6), X, Z, 3.8, 1.8, "petroleo", e=.2, corte=.2)
    baranda(o, [(5.0, 4.6, 9.1), (5.0, -11.8, 9.1)], h=.7, paso=2.0, dos=False)
    baranda(o, [(4.7, 5.6, 5.4), (4.7, 7.2, 5.4)], h=.7)
    escalera(o, (5.95, 3.6, 5.5), (5.2, 3.6, 9.1), Y)
    for x_ in (2.5, 3.4):
        o.cil((x_, -13.2, 8.6), .34, 1.6, "acero", "z", 12, hueco=.25)
        o.cil((x_, -13.2, 8.5), .27, 1.4, "negro", "z", 8)


def puente(o):
    o.en("puente", "hull")
    c = (0, 1.4, 9.1)
    o.torno(c, [(1.9, 0), (1.9, .3), (1.6, .5), (1.5, 1.5), (1.7, 1.6), (1.7, 1.75)], "petroleo", "z", 20, tapas=False)
    o.torno((0, 1.4, 10.85), [(1.45, 0), (1.55, .75), (1.3, 1.0)], "vidrio", "z", 16, tapas=False)
    o.torno((0, 1.4, 11.6), [(1.66, 0), (1.66, .2), (1.2, .55), (.6, .7), (.5, 1.0), (.5, 1.5), (.62, 1.6), (.62, 1.75), (.3, 2.0)], "petroleo", "z", 18)
    o.torno((0, 1.4, 11.55), [(1.72, 0), (1.72, .1)], "oro", "z", 18, tapas=False)
    for k in range(8):
        a = math.radians(45 * k + 22)
        o.caja((0, 1.5, 0), (.12, .14, 1.0), "oro", r=rot("z", 45 * k), t=(0, 1.4, 11.3))
    o.torno((0, 1.4, 13.1), [(.66, 0), (.66, .12)], "oro", "z", 12)
    baranda(o, [(2.2 * math.cos(a), 1.4 + 2.2 * math.sin(a), 9.12) for a in np.linspace(0, 2 * math.pi, 13)], h=.7, paso=1.2)
    o.en("puente", "antena")
    antena(o, 1.2, -.3, 9.2, 4.6); antena(o, -1.2, -.4, 9.2, 3.4)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(2.15, 0), (2.15, .3), (1.9, .3), (1.9, .55), (1.2, .55)], "acero", "z", 28, tapas=False)
    for k in range(10):
        a = 2 * math.pi * k / 10
        o.bulon((2.02 * math.cos(a), 2.02 * math.sin(a), .3), (0, 0, 1), "oro", .1, .08)
    k0 = len(o.partes)
    # mejilla: placa alta triangular que abraza la cuna
    o.losa([(-1.9, .55), (1.3, .55), (1.75, 1.2), (.9, 2.5), (-.5, 3.1), (-1.4, 3.0), (-2.1, 1.8)], .75, 1.55, "petroleo", ch=.16)
    o.losa([(-1.2, .9), (.7, .9), (1.0, 1.3), (.4, 2.1), (-.6, 2.5), (-1.3, 1.9)], 1.5, 1.68, "petroleo2", ch=.05)
    o.caja((1.72, -1.5, 1.1), (.4, .5, 1.0), "oro", b=.08)
    o.cil((1.6, .5, 1.75), .5, .3, "oro", "x", 14, b=.06)
    for y, z in ((-1.7, 2.3), (-.6, 2.85), (1.3, 1.1), (.9, 2.1)):
        o.bulon((1.56, y, z), (1, 0, 0), "oro", .1, .08)
    o.caja((.4, -.9, 1.7), (.8, 2.1, 2.2), "acero", b=.12)
    o.caja((.35, -1.9, 1.5), (.9, .5, 1.3), "petroleo2", b=.1)
    o.tubo([(1.75, -1.0, 2.0), (2.0, .2, 1.6), (1.7, 1.3, .8)], .08, "oruga", 5)
    espejar(o, k0)
    o.caja((0, -.7, 3.05), (1.3, 1.5, .3), "petroleo", b=.1)
    o.caja((.2, -.6, 3.45), (.9, .5, .5), "petroleo", b=.08)
    o.cil((.2, -.3, 3.45), .17, .14, "vidrio", "y", 10)
    o.cil((-.45, -.6, 3.4), .12, .6, "oro", "z", 8)
    o.en("torre", "canon")
    o.torno((0, 1.0, 1.75), [(.62, -.6), (.62, .4), (.72, .45), (.72, .8), (.5, .95)], "oro", "y", 18, tapas=False)
    o.caja((0, 1.0, 2.35), (.7, 1.6, .3), "acero", b=.06)
    canon(o, 1.9, 1.75, 7.2, .25, m="tubo", aro="oro", funda="acero")


def grua(o):
    """Grúa de muelle (una copia por banda): base fija, brazo con hueso propio y gancho."""
    o.en("grua", "grua")
    o.cil((0, 0, .4), 1.15, .8, "acero", "z", 18, b=.1)
    o.cil((0, 0, .85), 1.0, .2, "oro", "z", 18)
    o.losa([(-1.0, .9), (.9, .9), (.7, 2.0), (-.2, 2.7), (-1.0, 2.2)], -.75, .75, "petroleo", ch=.1)
    o.cil((0, 0, 1.9), .5, 1.9, "oro", "x", 14, b=.06)
    # primer tramo, sube hacia atrás; segundo, vuelve hacia adelante
    r = rot("x", 24)
    for s in (-.5, .5):
        o.caja((s, 0, 2.6), (.26, .9, 5.4), "petroleo", b=.08, r=r, t=(0, 0, 1.9), afina=(1, .7))
    o.caja((0, -.1, 2.4), (.9, .4, 3.6), "acero", b=.06, r=r, t=(0, 0, 1.9))
    for s in (-.5, .5):
        o.caja((s * 1.25, 0, 3.6), (.1, .5, .9), "oro", b=.03, r=r, t=(0, 0, 1.9))
    o.tubo([(0, .9, 1.4), (0, .1, 4.4)], .16, "oro", 8)
    o.tubo([(0, .55, 2.7), (0, -.6, 5.2)], .1, "claro", 8)
    o.tubo([(.35, -.6, 2.0), (.5, -1.9, 4.0), (.3, -2.1, 6.0)], .07, "oruga", 5)
    q = r @ V([0, 0, 5.3]) + V([0, 0, 1.9])
    o.cil(tuple(q), .56, 1.5, "oro", "x", 14, b=.07)
    r2 = rot("x", -62)
    o.caja((0, 0, 1.6), (.62, .75, 3.4), "petroleo", b=.1, r=r2, t=q, afina=(.8, .6))
    o.caja((0, .3, 1.5), (.3, .3, 2.6), "acero", b=.05, r=r2, t=q)
    q2 = r2 @ V([0, 0, 3.4]) + q
    o.cil(tuple(q2), .4, .9, "oro", "x", 12, b=.06)
    o.en("grua", "gancho")
    gancho(o, (q2[0], q2[1] + .3, q2[2] - .1), 2.2, m="aviso")
    global PUNTA
    PUNTA = q2 + V([0, .3, -.1])


PUNTA = None
GRUAS = {"R": mat(rot("z", 28), (6.2, -13.4, 6.65)), "L": ESX @ mat(rot("z", 28), (6.2, -13.4, 6.65))}


def construir():
    o = Obra()
    OR.modelar(o); carro(o); casco(o); puente(o); torre(o); grua(o)
    torreta(o, m1="petroleo", m2="petroleo2", L=2.8, r=.1, dos=True)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)
    GR.colocar(o); BAT.colocar(o)
    o.copias["grua"] = [(M, suf(n)) for n, M in GRUAS.items()]
    return o


ESCAPES = ("left_exhaust", "right_exhaust")
DISPAROS = (*GR.disparos(3, 7), *BAT.disparos(14, 7))
ANIMS = CUADROS


def huesos():
    if PUNTA is None:
        construir()
    H = {"hull": (None, (0, 0, 4)), "antena": ("hull", (0, 0, 9.2)), "left_exhaust": ("hull", (-3, -13.2, 9.5)), "right_exhaust": ("hull", (3, -13.2, 9.5))}
    GR.huesos(H); BAT.huesos(H)
    for n, M in GRUAS.items():
        H[f"grua_{n}"] = ("hull", tuple(M[:3, 3]))
        H[f"gancho_{n}"] = (f"grua_{n}", tuple((M @ V([*PUNTA, 1]))[:3]))
    for n, P in E.items():
        OR.huesos(H, n, P)
    return H


def pose(a, f):
    p, t, w = pose_general(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(3, 7), *BAT.tiros(14, 7)], antenas=["antena"])
    s = math.sin
    for k, n in enumerate("RL"):
        if a == "idle":
            p[f"grua_{n}"] = (rot("z", (1 - 2 * k) * 12 * (.5 - .5 * math.cos(w))), (0, 0, 0))
        p[f"gancho_{n}"] = (rot("x", (3 if a == "idle" else 6) * s(w + k)) @ rot("y", 3 * s(w + 1)), (0, 0, 0))
    if a == "move":
        for k, n in enumerate(("FR", "RL", "FL", "RR")):
            OR.pose(p, n, t, k * 1.57)
    return p
