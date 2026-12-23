"""Fortaleza Monopoly (FCU), según arte/referencias/fortaleza_FCU.png."""
from comun import *

MATS = {"azul": dict(c=(24, 36, 70), r=.32, me=.25, g=.5, s=.55, pan=1.25), "plata": dict(c=(158, 163, 170), r=.32, me=.65, g=.5, s=.75, pan=1.6, fi=(214, 218, 222)),
        "vivo": dict(c=(18, 74, 178), r=.2, me=0., g=.1, s=.35), "cian": dict(c=(96, 232, 250), r=.2, g=0., s=0.),
        "ambar": dict(c=(74, 52, 32), c2=(132, 88, 42), cm=.35, cd=1., cu=.5, cb=.3, r=.08, me=.2, g=0., s=.15),
        "ambarluz": dict(c=(255, 196, 104), r=.2, g=0., s=0.), "oro": dict(c=(206, 160, 66), r=.26, me=.9, g=.3, s=.7, fi=(240, 206, 120)),
        "grafito": dict(c=(44, 47, 54), r=.4, me=.5, g=.4, s=.7, pan=1.)}
OR = Oruga(2.0, 8, 9, 3.0)
E = en_esquinas(6.3, 10.2)
BAT = Bateria("chica", "chica", "chica_canon", [("FR", 5.6, 11.6, 6.95, -8, .82), ("FL", -5.6, 11.6, 6.95, 8, .82), ("MR", 3.0, 3.6, 10.0, -20, .8),
              ("ML", -3.0, 3.6, 10.0, 20, .8), ("RR", 5.8, -9.5, 7.1, -160, .82), ("RL", -5.8, -9.5, 7.1, 160, .82)], (0, 1, .54), (0, 4.2, .54))
TORRE = (0, 12.6, 6.35)
X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])


def carro(o):
    o.en("carro", "carro")
    OR.apoyos(o, "carro", "carro", cubo="plata")
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        OR.rueda(o, "carro", h, y, 1.5, cubo="oro")
    o.en("carro", "carro")
    x, L = 1.62, OR.recta / 2
    # faldón: marco de plata en chaflán, paño azul, línea cian
    o.losa([(-L - 1.0, 1.3), (-L + .6, .75), (L - .9, .75), (L + .3, 2.0), (L + .9, 3.4), (L - .4, 4.55), (-L - .4, 4.55), (-L - 1.5, 3.2)], 1.5, x, "grafito", ch=.04)
    for a in ([(L - 1.6, .8), (L - .95, .8), (L + .22, 2.0), (L + .85, 3.4), (L - .4, 4.5), (L - 1.3, 4.5), (L - .35, 3.3)],
              ):
        o.losa(a[:3] + [(L - .5, 2.2)], x, x + .3, "plata", ch=.08)
        o.losa([(L - .5, 2.25), (L + .3, 2.05), (L + .85, 3.4), (L - .1, 3.4)], x, x + .3, "plata", ch=.08)
        o.losa([(L - .1, 3.45), (L + .85, 3.45), (L - .35, 4.5), (L - 1.3, 4.5)], x, x + .3, "plata", ch=.08)
    o.losa([(-L - 1.4, 3.2), (-L - .4, 3.0), (-L + .7, 4.5), (-L - .4, 4.5)], x, x + .3, "plata", ch=.08)
    o.losa([(-L - 1.0, 1.35), (-L + .6, .8), (-L + .8, 1.6), (-L - .4, 2.95), (-L - 1.4, 3.1)], x, x + .3, "plata", ch=.08)
    o.losa([(-L + .9, .85), (L - 1.75, .85), (L - .65, 2.25), (L - .25, 3.35), (L - 1.4, 4.45), (-L + .85, 4.45), (-L - .25, 3.0), (-L + .85, 1.7)], x, x + .16, "azul", ch=.05)
    o.losa([(-L + 1.6, 1.3), (L - 2.2, 1.3), (L - 1.4, 2.4), (-L + 1.6, 2.4)], x + .14, x + .3, "grafito", ch=.05)
    for k in range(6):
        o.caja((x + .32, -L + 2.1 + k * .55, 1.85), (.08, .22, .8), "acero")
    o.caja((x + .2, -.2, 2.75), (.12, L * 1.3, .13), "cian")
    o.caja((x + .2, -L + 1.0, 3.7), (.12, 1.1, .12), "cian")
    o.losa([(-.2, 3.1), (L - 1.2, 3.1), (L - 1.6, 4.2), (-.2, 4.2)], x + .14, x + .26, "azul", ch=.05)
    for y, z in ((-L + .3, 1.2), (L - .8, 1.3), (L + .3, 3.0), (-L - .7, 3.2), (L - .6, 4.2), (-L + .2, 4.2)):
        o.bulon((x + .3, y, z), (1, 0, 0), "oro", .08, .06)
    # guardabarros de adelante y atrás
    for s in (1, -1):
        o.chapa([V([-1.5, s * (L + .4), 4.6]), V([1.6, s * (L + .4), 4.6]), V([1.6, s * (L + 1.9), 3.7]), V([-1.5, s * (L + 1.9), 3.7])][::s], "plata" if s > 0 else "azul", e=.16, ch=.06)
    o.caja((-1.6, 0, 2.9), (1.4, 4.4, 1.5), "grafito", b=.2)


def luces(o, f, k):
    """Interior encendido detrás del vidrio: renglones de luces finas, distintos en cada ventana."""
    g = np.random.default_rng(k + 40)
    n = np.cross(f(1, 8) - f(0, 8), f(0, 9) - f(0, 8))
    n = n / np.linalg.norm(n)
    n = n * (1 if n[2] > 0 else -1) * .055
    for z in (7.78, 8.12, 8.46, 8.8):
        u = .12
        while u < .8:
            w = g.uniform(.1, .34)
            if g.random() < .72:
                o.tubo([f(u, z) + n, f(min(u + w, .88), z) + n], .026 if z != 8.12 else .04, "ambarluz", 4)
            u += w + g.uniform(.05, .14)


def casco(o):
    o.en("casco", "hull")
    # cuerpo bajo, entre las orugas
    o.loft([[(0, y, a), (4.2, y, a), (4.6, y, a + .5), (4.6, y, 4.6), (0, y, 4.6)] for y, a in ((17.0, 2.2), (15.5, 1.5), (-16.5, 1.5), (-17.5, 2.2))], "grafito")
    # cuerpo alto por secciones (y, media manga abajo, media manga arriba, z0, z hombro, z cubierta, media cubierta)
    S = [(17.4, 5.2, 5.0, 3.0, 4.5, 4.9, 4.2), (15.4, 6.6, 6.6, 3.6, 5.6, 6.2, 5.6), (8.6, 7.0, 7.0, 4.5, 6.4, 7.0, 6.2),
         (-15.6, 7.0, 7.0, 4.5, 6.4, 7.0, 6.2), (-17.4, 5.8, 5.8, 3.8, 6.0, 6.5, 5.2)]
    P = lambda i: [V(p, dtype=float) for p in ((0, S[i][0], S[i][3]), (S[i][1], S[i][0], S[i][3]), (S[i][2], S[i][0], S[i][4]), (S[i][6], S[i][0], S[i][5]), (0, S[i][0], S[i][5]))]
    o.loft([P(i) for i in range(5)], "grafito")
    # -- proa
    a, b = P(0), P(1)
    o.chapa([a[4] + X * .06, a[4] + X * 2.0, b[4] + X * 2.4, b[4] + X * .06][::-1], "azul", e=.2)
    o.chapa([a[4] + X * 2.1, a[3], b[3], b[4] + X * 2.5][::-1], "plata", e=.2)
    o.chapa([a[1], a[2], b[2], b[1]], "azul", e=.2)
    o.chapa([a[2], a[3], b[3], b[2]], "plata", e=.2)
    c = P(2)
    o.chapa([b[1], b[2], c[2], c[1]], "azul", e=.2)
    o.chapa([b[2], b[3], c[3], c[2]], "plata", e=.2)
    o.tablero(c[3], b[3], b[4], c[4], (0, .5, 1), "azul", e=.16)
    # frente: paño azul con triángulo, marcos de plata, ventanas ámbar, paragolpes
    placa(o, (1.35, 17.4, 3.85), -X, Z, 2.3, 1.3, "azul", e=.24, corte=.25)
    placa(o, (3.55, 17.4, 3.75), -X, Z, 1.5, 1.6, "plata", e=.34, corte=.3)
    placa(o, (3.55, 17.7, 3.75), -X, Z, .5, .9, "azul", e=.12, corte=.12)
    placa(o, (4.75, 17.4, 3.75), -X, Z, .6, 1.3, "azul", e=.24)
    o.caja((1.35, 17.68, 4.42), (1.9, .1, .12), "ambar")
    o.caja((3.55, 17.85, 3.75), (.14, .08, .6), "cian")
    for x in (1.0, 2.6, 4.0):
        o.caja((x, 17.3, 2.4), (1.2, .9, 1.0), "acero", b=.16)
        o.caja((x, 17.78, 2.4), (.7, .1, .5), "oruga", b=.04)
    o.caja((1.35, 17.66, 3.0), (2.2, .2, .22), "plata", b=.05)
    o.cil((4.55, 17.75, 2.9), .2, .16, "luz", "y", 10)
    # -- costado: pilares de plata, paneles azules, panel vivo con triángulos sobre cada carro
    x = 7.0
    for yc in (10.0, -10.6):
        an = 5.0
        placa(o, (x, yc, 5.45), Y, Z, an, 1.86, "plata", e=.2, corte=.42)
        placa(o, (x + .16, yc, 5.45), Y, Z, an - .5, 1.45, "azul", e=.12, corte=.32)
        placa(o, (x + .24, yc, 5.45), Y, Z, an - 1.0, 1.12, "vivo", e=.08, corte=.24)
        for dy, dz in ((-.33, -.2), (.33, -.2), (0, .37)):
            triangulo(o, (x + .3, yc + dy, 5.42 + dz), Y, Z, .6, "oro", e=.09)
        for s in (-1, 1):
            for k in range(2):
                o.tubo([(x + .33, yc + s * (1.05 + .35 * k), 5.0), (x + .33, yc + s * (1.4 + .35 * k), 5.45), (x + .33, yc + s * (1.05 + .35 * k), 5.9)], .035, "cian", 4)
        reja(o, (x + .12, yc - an / 2 - .55, 5.4), (.3, .7, 1.5), 2, 7, "oruga", "acero")
    for y, w, m in ((5.6, 1.6, "azul"), (3.9, 1.2, "plata"), (2.0, 2.2, "azul"), (-.4, 2.2, "azul"), (-2.4, 1.2, "plata"), (-4.4, 2.2, "azul"), (-6.6, .8, "plata"), (-15.2, 1.2, "azul")):
        placa(o, (x, y, 5.45), Y, Z, w, 1.8, m, e=.22 if m == "plata" else .15, corte=.16)
        if m == "azul" and w > 2:
            reja(o, (x + .2, y, 5.1), (.14, w * .75, .7), 2, 4, "oruga")
            o.caja((x + .19, y, 5.95), (.08, w * .7, .1), "cian")
        elif m == "plata" and w > 1:
            o.caja((x + .27, y, 5.45), (.12, .3, 1.1), "grafito", b=.04)
            o.caja((x + .34, y, 5.45), (.06, .1, .7), "cian")
    # hombro de plata y cubierta
    H = [V([7.0, 0, 6.4]), V([6.2, 0, 7.0])]
    ys = [8.4, 5.4, 3.0, .2, -2.6, -5.4, -8.2, -11.2, -13.4, -15.5]
    for i, (p, q) in enumerate(zip(ys, ys[1:])):
        o.chapa([H[0] + Y * q, H[0] + Y * p, H[1] + Y * p, H[1] + Y * q], "plata" if i % 3 != 1 else "azul", e=.16, ch=.06)
        o.chapa([(6.2, p, 7.0), (4.75, p, 7.0), (4.75, q, 7.0), (6.2, q, 7.0)], "azul" if i % 3 else "grafito", e=.14, ch=.05)
        if i % 2:
            o.caja((5.5, (p + q) / 2, 7.2), (.7, 1.2, .24), "plata", b=.05)
            o.caja((5.5, (p + q) / 2, 7.33), (.4, .8, .06), "cian" if i == 3 else "oruga")
    o.tubo([(4.95, 8, 7.25), (4.95, -13, 7.25)], .08, "oro", 5)
    # faldón bajo entre carros
    for y in (3.4, .6, -2.2, -4.6):
        placa(o, (4.6, y, 3.4), Y, Z, 2.4, 1.9, "azul" if y != .6 else "grafito", e=.3)
        o.caja((4.95, y, 2.75), (.1, 1.5, .12), "cian")
    reja(o, (4.75, .6, 3.6), (.5, 1.9, 1.2), 2, 6, "oruga")
    # -- popa
    a, b = P(4), P(3)
    o.chapa([b[1], a[1], a[2], b[2]], "azul", e=.18)
    o.chapa([b[2], a[2], a[3], b[3]], "plata", e=.18)
    o.chapa([b[4] + X * .05, b[3], a[3], a[4] + X * .05], "azul", e=.16)
    placa(o, (1.6, -17.4, 5.1), X, Z, 2.9, 1.9, "grafito", e=.2, corte=.2)
    reja(o, (1.6, -17.65, 5.1), (2.4, .2, 1.4), 2, 6, "oruga")
    placa(o, (4.3, -17.4, 5.0), X, Z, 2.0, 2.0, "plata", e=.24, corte=.3)
    o.caja((4.3, -17.68, 5.0), (1.2, .1, .14), "cian")
    for x_ in (3.4, 4.3):
        o.cil((x_, -16.4, 7.4), .34, 1.1, "acero", "z", 12, hueco=.24)
        o.cil((x_, -16.4, 7.4), .26, .9, "negro", "z", 10)
    # -- cabina larga con ventanales
    C = [(8.6, 3.7, 7.0), (6.0, 3.4, 9.7), (-12.6, 3.4, 9.7), (-13.6, 3.7, 7.0)]
    zv = (7.55, 9.0)
    w0, w1 = 4.75, 4.0
    fila = lambda y, z: V([w0 + (w1 - w0) * (z - 7.0) / 2.7, y, z])
    fr = lambda z: 8.8 - 2.9 * (z - 7.0) / 2.7
    o.loft([[(0, y, 7.0), fila(y, 7.0), fila(y, 7.02), (w1, y2, 9.7), (0, y2, 9.7)] for y, y2 in ((8.8, 5.9), (-13.6, -13.0))], "grafito")
    o.chapa([fila(-13.4, 7.0), fila(fr(7.0), 7.0), fila(fr(7.5), 7.5), fila(-13.4, 7.5)], "azul", e=.12)
    o.chapa([fila(-13.2, 9.1), fila(fr(9.1), 9.1), fila(fr(9.7), 9.7), fila(-13.2, 9.7)], "plata", e=.16)
    ys = list(np.linspace(fr(8.3), -11.5, 11))
    for i, (p, q) in enumerate(zip(ys, ys[1:])):
        if i in (3, 7):
            o.chapa([fila(q, 7.5), fila(p, 7.5), fila(p, 9.1), fila(q, 9.1)], "plata", e=.2)
            o.caja(fila((p + q) / 2, 8.3) + V([.22, 0, 0]), (.1, .2, 1.1), "cian")
            continue
        o.chapa([fila(q, 7.52), fila(p, 7.52), fila(p if i else fr(9.08), 9.08), fila(q, 9.08)], "ambar", e=.06, ch=.02, junta=.07)
        luces(o, lambda u, z: fila(p + (q - p) * u, z), i)
    o.chapa([fila(-13.3, 7.5), fila(-11.6, 7.5), fila(-11.6, 9.1), fila(-13.3, 9.1)], "azul", e=.16)
    # parabrisas
    F = lambda x_, z: V([x_ * (w0 + (w1 - w0) * (z - 7.0) / 2.7) / w0, fr(z), z])
    for x0, x1 in ((.06, 1.6), (1.7, 3.2), (3.3, 4.6)):
        o.chapa([F(x1, 7.45), F(x0, 7.45), F(x0, 9.05), F(x1, 9.05)], "ambar", e=.06, ch=.02, junta=.05)
        luces(o, lambda u, z: F(x1 + (x0 - x1) * u, z), int(x0 * 3))
    o.chapa([F(4.75, 7.0), F(0.03, 7.0), F(.03, 7.4), F(4.75, 7.4)], "azul", e=.12)
    o.chapa([F(4.75, 9.1), F(.03, 9.1), F(.03, 9.7), F(4.75, 9.7)], "plata", e=.16)
    # espalda de la cabina
    K = lambda x_, u: V([x_ * (1 - .16 * u), -13.6 + .6 * u, 7.0 + 2.7 * u])
    for x0, x1, m in ((.04, 1.5, "azul"), (1.55, 3.1, "ambar"), (3.15, 4.7, "azul")):
        o.chapa([K(x0, .02), K(x1, .02), K(x1, .7), K(x0, .7)], m, e=.12)
    o.chapa([K(.04, .72), K(4.7, .72), K(4.7, .98), K(.04, .98)], "plata", e=.14)
    # techo
    for p, q, m in ((5.8, 3.0, "plata"), (3.0, 1.6, "azul"), (-6.2, -8.4, "azul"), (-8.4, -12.9, "grafito")):
        o.chapa([(4.0, p, 9.7), (.04, p, 9.7), (.04, q, 9.7), (4.0, q, 9.7)], m, e=.14)
    o.chapa([(4.0, 1.5, 9.7), (.0, 1.5, 9.7), (0, -6.1, 9.7), (4.0, -6.1, 9.7)], "grafito", e=.18, junta=.0)
    for y in (1.0, .3, -4.8, -5.5):
        o.caja((3.4, y, 9.93), (.7, .34, .1), "oro")
    o.caja((3.85, -2.3, 9.95), (.12, 7.2, .16), "plata")
    reja(o, (2.6, -10.6, 9.95), (1.8, 3.4, .24), 1, 9, "oruga")
    # torre de mando atrás
    o.loft([[(0, -8.6, 9.7), (1.7, -8.6, 9.7), (1.4, -8.9, 13.0), (0, -8.9, 13.0)], [(0, -12.4, 9.7), (1.7, -12.4, 9.7), (1.4, -12.1, 13.0), (0, -12.1, 13.0)]], "grafito")
    o.chapa([(1.7, -12.4, 9.8), (1.7, -8.6, 9.8), (1.5, -8.8, 11.9), (1.5, -12.2, 11.9)], "azul", e=.16)
    o.chapa([(1.5, -12.2, 12.0), (1.5, -8.8, 12.0), (1.42, -8.88, 12.9), (1.42, -12.1, 12.9)], "plata", e=.18)
    o.chapa([(1.65, -8.6, 9.8), (.04, -8.6, 9.8), (.04, -8.8, 11.9), (1.5, -8.8, 11.9)], "azul", e=.16)
    o.chapa([(1.5, -8.8, 12.0), (.04, -8.8, 12.0), (.04, -8.88, 12.9), (1.42, -8.88, 12.9)], "ambar", e=.1)
    o.caja((1.72, -10.5, 11.5), (.1, 2.4, .16), "cian")
    o.caja((.7, -8.55, 11.3), (1.2, .1, .14), "cian")
    o.caja((.7, -10.5, 13.1), (1.6, 3.2, .3), "plata", b=.1)
    for y, h in ((-9.4, 1.6), (-11.4, 2.3)):
        o.cil((1.1, y, 13.2 + h / 2), .1, h, "oro", "z", 8, b=.03)


def centro(o):
    o.en("centro", "hull")
    o.torno((0, -2.3, 9.88), [(2.7, 0), (2.7, .06), (2.45, .06), (2.45, 0)], "oro", "z", 36, tapas=False)
    for s in (1, -1):
        o.caja((s * .6, -2.3, 9.92), (.3, 2.0, .06), "oro")
    o.caja((0, -2.3, 9.92), (1.0, .3, .06), "oro")
    for dx, dz in ((-.42, -.24), (.42, -.24), (0, .48)):
        triangulo(o, (dx, 16.45 - dz * .83, 5.65 + dz * .55), -X, V([0, -.83, .55]), .74, "oro", e=.3)
    o.torno((0, -10.5, 13.25), [(.7, 0), (.7, .3), (.3, .45), (.3, .8), (.75, .95), (.75, 1.15), (.2, 1.3)], "acero", "z", 14)
    o.en("centro", "antena")
    for x_, y, h in ((-.7, -9.5, 3.4), (.7, -11.6, 4.0), (0, -12.0, 2.4)):
        antena(o, x_, y, 13.1, h, base="oro")


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(2.5, -.4), (2.5, .1), (2.2, .1), (2.2, .4), (1.6, .4)], "acero", "z", 30, tapas=False)
    o.en("torre_m", "torre")
    T = [(3.0, 1.0, 1.15, .75, .5, .85, 1.25), (1.4, 1.9, 2.2, 1.35, .4, .9, 1.9), (-1.6, 2.1, 2.45, 1.6, .4, 1.0, 2.05), (-3.4, 1.5, 1.8, 1.2, .55, 1.05, 1.75)]
    coraza(o, T, "grafito", ["plata", "azul", "azul"], ["plata", "azul", "plata"], e=.18, ch=.07, falda=["azul", "plata", "azul"])
    o.caja((2.3, -.2, 1.62), (.12, 1.6, .14), "cian")
    o.caja((1.4, -2.2, 2.25), (.6, .9, .24), "grafito", b=.05)
    o.cil((1.5, .6, 2.15), .24, .6, "acero", "x", 10, b=.05)
    o.cil((1.78, .75, 2.15), .13, .1, "vidrio", "y", 8)
    o.en("torre", "torre")
    o.torno((-.6, -1.3, 2.15), [(.66, 0), (.66, .3), (.4, .46)], "plata", "z", 16)
    o.torno((-.6, -1.3, 2.45), [(.4, 0), (.4, .12), (.2, .2)], "oro", "z", 12)
    o.en("canon", "canon")
    o.torno((0, 2.9, .95), [(.72, -.4), (.72, .5), (.6, .65), (.6, 1.1), (.5, 1.2)], "plata", "y", 18, tapas=False)
    canon(o, 4.0, .95, 7.4, .3, m="acero", aro="plata", funda="azul")
    o.torno((0, 11.05, .95), [(.44, 0), (.5, .05), (.5, .55), (.42, .6), (.3, .6)], "oro", "y", 14, tapas=False)


def construir():
    o = Obra()
    OR.modelar(o); carro(o); casco(o); centro(o); torre(o)
    torreta(o, m1="azul", m2="plata", L=3.0, r=.11)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)
    BAT.colocar(o)
    T = mat(None, TORRE)
    o.copias["torre"], o.copias["torre_m"] = [(T, igual)], [(T, igual), (T @ ESX, igual)]
    o.copias["canon"] = [(T, igual)]
    return o


ESCAPES = ("left_exhaust", "right_exhaust")
DISPAROS = ((3, "muzzle_main"), *BAT.disparos(13, 3))


def huesos():
    H = {"hull": (None, (0, 0, 4)), "torre": ("hull", TORRE), "canon": ("torre", (0, TORRE[1] + 3, TORRE[2] + .95)),
         "muzzle_main": ("canon", (0, TORRE[1] + 11.8, TORRE[2] + .95)), "antena": ("hull", (0, -10.5, 13.2)),
         "left_exhaust": ("hull", (-3.8, -16.4, 8)), "right_exhaust": ("hull", (3.8, -16.4, 8))}
    BAT.huesos(H)
    for n, P in E.items():
        OR.huesos(H, n, P)
    return H


ANIMS = CUADROS


def pose(a, f):
    p, t, w = pose_general(a, f, [("torre", 9, .5), *BAT.torres()], [("canon", (0, -1, 0), 1.0, 3), *BAT.tiros(13, 3)], antenas=["antena"])
    if a == "move":
        for k, n in enumerate(("FR", "RL", "FL", "RR")):
            OR.pose(p, n, t, k * 1.57)
    return p
