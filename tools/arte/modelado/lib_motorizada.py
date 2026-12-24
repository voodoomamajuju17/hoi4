"""Motorizado del Liberculto, el Apóstol: la camioneta artillada de las Tierras Sin Ley, rehecha en fábrica. Seis ruedas eléctricas, una rotativa de seis
caños que tira por adentro de la barra antivuelco ojival, dos ametralladoras pesadas en los flancos y otra en la cola, y un dron de escolta."""
from lib_estilo import *

RR, RW, RX = 1.72, 1.25, 2.95
EJES = [6.3, -3.9, -7.7]
TOR, ZG = (0, -5.0, 3.62), 4.2                                  # anillo de la torre y altura del arma sobre él
LAT = (3.1, 1.2, 4.75)
COLA = (0, -10.1, 6.35)
ARCO_Y, ARCO_W, ARCO_Z, ARCO_H = -2.35, 2.5, 6.3, 4.3
CAMP = (0, ARCO_Y, ARCO_Z + ARCO_H - .55)
DRON = (3.4, -7.4, 10.4)
FLAG = (-2.45, -10.35, 11.2)
E1 = [(10.2, 1.5, 1.8, 1.6, 2.0, 2.7, 3.15), (9.3, 2.05, 2.4, 2.15, 1.7, 3.0, 3.85), (4.7, 2.1, 2.55, 2.4, 1.6, 3.4, 4.75), (2.2, 2.1, 2.55, 1.95, 1.6, 3.7, 6.75),
      (-.7, 2.1, 2.55, 2.0, 1.6, 3.7, 6.9), (-1.6, 2.1, 2.5, 2.05, 1.6, 3.7, 6.3)]


def cuerpo(o):
    o.en("cuerpo", "hull")
    pt = coraza(o, E1, "negro2", ["ambar", "negro_m", "negro_m", "negro_m", "violeta"], ["negro_m", "negro_m", "negro_m", "negro_m", "violeta"], e=.12, ch=.04, junta=.025,
                falda=["ambar", "negro_m", "violeta", "negro_m", "negro_m"])
    # el sol en el capó, desde la base del parabrisas
    a, b, c = pt(1, 4), pt(2, 4), pt(1, 3)
    up = unir(b - a)
    q0 = plano_q(a, -X, up, .145)
    q = lambda u, v, k=0.: q0(-u, v, k)
    L, w0, w1 = float(np.linalg.norm(b - a)), E1[1][3] - .08, E1[2][3] - .08
    rayos(o, q0, [(0, .07), (0, L - .07), (-w1, L - .07), (-w0, .07)], (0, L * .52), 24, .9, ancho=.5)
    # parabrisas: dos vidrios blindados metidos en chapa, y la tira de neón en la frente
    f = lambda u, v, k=.13: (pt(2, 4) * (1 - v) + pt(3, 4) * v) + (X * (E1[2][3] * (1 - v) + E1[3][3] * v)) * u + n * k
    n = unir(np.cross(pt(3, 4) - pt(2, 4), X))
    lamina(o, [f(.05, .24), f(.9, .24), f(.86, .76), (f(.05, .76))], n, "negro2", e=.08); o.chapa([f(.1, .3, .2), f(.1, .7, .2), f(.8, .7, .2), f(.84, .3, .2)], "vidrio", e=.03, junta=0, ch=.01)
    o.tubo([f(0, .9, .2), f(.93, .9, .2)], .075, "neon", 6); g = pt(3, 3)
    o.tubo([f(.93, .9, .2), V([E1[3][3] + .14, 1.6, 6.45]), V([E1[4][3] + .15, -.6, 6.55])], .06, "neon", 6)
    # ventanilla lateral con chapa y puerta
    s = lambda y, z: V([2.55 + (1.97 - 2.55) * (z - 3.7) / 3.1 + .13, y, z])
    lamina(o, [s(3.0, 4.6), s(-.4, 4.6), s(-.4, 6.2), s(2.1, 6.2)], unir(V([1, 0, .19])), "negro2", e=.05); o.chapa([s(-.15, 4.8) + X * .06, s(2.75, 4.8) + X * .06, s(1.95, 6.0) + X * .06, s(-.15, 6.0) + X * .06], "vidrio", e=.03, junta=0, ch=.01)
    for y in (3.05, -.62):
        o.tubo([(2.36, y, 1.8), (2.72, y, 3.7), (2.62, y, 4.5)], .03, "hueco", 4)
    o.caja((2.72, -.2, 4.1), (.1, .5, .12), "acero"); o.caja((2.9, 1.1, 1.75), (.8, 5.4, .16), "acero", b=.03); peligro(o, (3.31, 1.1, 1.75), Y, Z, 5.2, .15)
    # trompa: faros ojivales, tira de luz y paragolpes
    n = unir(np.cross(X, pt(0, 4) - pt(0, 0)))
    o.caja((1.02, 10.24, 2.86), (1.0, .14, .17), "luz", b=.02); o.caja((.5, 10.24, 2.4), (.92, .1, .5), "hueco")
    for k in range(6):
        o.caja((.1 + .16 * k, 10.3, 2.4), (.05, .1, .5), "acero")
    o.tubo([(0, 10.3, 3.1), (1.52, 10.3, 3.1), (2.13, 9.45, 3.72)], .055, "neon", 5)
    guardabarro(o, EJES[0], RR, RR, 2.2, 3.7)
    guardabarro(o, (EJES[1] + EJES[2]) / 2, RR, RR, 2.35, 3.7, largo=EJES[1] - EJES[2])
    # caja de carga: laterales, jaula y contratos
    for y0, y1, m in ((-2.0, -4.6, "violeta"), (-4.6, -7.4, "negro_m"), (-7.4, -10.4, "negro_m")):
        lamina(o, [(2.6, y0 - .03, 3.5), (2.6, y1 + .03, 3.5), (2.86, y1 + .03, 5.15), (2.86, y0 - .03, 5.15)], X, m, e=.1)
    o.tubo([(2.9, -2.0, 5.2), (2.9, -10.4, 5.2)], .08, "acero", 6)
    for z in (4.0, 4.4, 4.8, 5.55, 5.9):
        o.tubo([(3.32, -2.3, z), (3.32, -10.3, z)], .035, "acero", 4)
    for y in (-2.4, -4.4, -6.4, -8.4, -10.2):
        o.tubo([(2.8, y, 3.8), (3.32, y, 3.8), (3.32, y, 6.1)], .045, "acero", 4); o.tubo([(3.32, y, 5.7), (2.9, y, 5.2)], .035, "acero", 4)
    contrato(o, (3.36, -3.4, 5.95), .74, 2.5, X); contrato(o, (3.36, -5.5, 5.95), .62, 2.1, X, viento=.1); contrato(o, (3.36, -9.2, 5.95), .74, 2.4, X)
    # barra antivuelco ojival, con neón por adentro
    P = [(ARCO_W, 3.4), (ARCO_W, ARCO_Z), *[(x, ARCO_Z + z) for x, z in ojiva(ARCO_W, ARCO_H, 8)[1:]]]
    o.tubo([(x, ARCO_Y, z) for x, z in P], .15, "negro2", 7); o.tubo([(x * .93, ARCO_Y + .06, z - (.16 if x < ARCO_W else 0)) for x, z in P[1:]], .05, "neon", 5)
    o.tubo([(ARCO_W, ARCO_Y, ARCO_Z), (2.6, ARCO_Y - 3.0, 5.2)], .1, "negro2", 6)
    bocina(o, (2.62, ARCO_Y + .1, 7.1), (.35, 1, .05), .95); bocina(o, (2.35, ARCO_Y + .1, 8.2), (.2, 1, .12), .8)
    # flanco: soporte de la ametralladora
    x, y, z = LAT
    o.caja((x - .35, y - .3, z - .5), (.9, .7, .22), "acero", b=.04); o.tubo([(2.6, y - .3, z - 1.1), (x - .1, y - .3, z - .6)], .08, "acero", 5)


def chasis(o):
    o.en("chasis", "hull")
    o.caja((0, -.6, 1.95), (2.6, 19.4, .8), "negro2", b=.06); o.caja((0, -6.2, 3.4), (5.3, 8.6, .22), "negro2"); o.caja((0, -6.2, 3.53), (5.1, 8.4, .05), "acero")
    for y in EJES:
        o.cil((0, y, RR), .2, 5.2, "acero", "x", 8); o.caja((0, y, RR), (.9, .8, .7), "negro2", b=.08)
    o.caja((0, 10.75, 2.0), (4.6, .4, .8), "negro_m", b=.08); peligro(o, (0, 10.96, 2.02), -X, Z, 4.4, .5)
    for s in (1, -1):
        o.tubo([(s * 1.6, 10.7, 2.3), (s * 1.5, 10.9, 3.6), (0, 10.95, 3.7)], .08, "acero", 6); o.caja((s * 1.3, 11.05, 1.62), (.2, .5, .2), "ambar", b=.03)
        o.caja((s * 2.2, -10.62, 3.0), (.5, .1, .3), "neon"); o.caja((s * 1.0, 1.0, 7.08), (.1, 2.4, .1), "acero")
    lamina(o, [(2.6, -10.45, 3.5), (-2.6, -10.45, 3.5), (-2.75, -10.5, 4.9), (2.75, -10.5, 4.9)], -Y, "negro_m", e=.1); peligro(o, (0, -10.6, 4.55), X, Z, 5.0, .36)
    # emblema en el sol del capó
    a, b = V([0, 9.3, 3.85]), V([0, 4.7, 4.75])
    L = float(np.linalg.norm(b - a))
    emblema(o, plano_q(a + (b - a) * .52, -X, unir(b - a), .19), 1.12)
    # caja: tambores de munición, cajones, escalerita y cruz de Kiev de antenas
    for x, y in ((1.75, -8.6), (1.75, -9.6)):
        o.caja((x, y, 3.95), (1.2, .85, .8), "caja_m", b=.06); o.caja((x, y, 4.37), (1.24, .2, .06), "ambar")
    o.caja((-1.75, -2.9, 4.0), (1.3, 1.0, .9), "caja_m", b=.06)
    o.cil((-2.3, -10.2, 7.2), .07, 8.0, "acero", "z", 7); o.torno((-2.3, -10.2, 11.2), [(.12, 0), (.16, .16), (.02, .5)], "bronce", "z", 7)
    antena(o, 2.35, -1.2, 6.2, 4.4, "acero", "negro2")
    o.cil((-1.55, -.85, 7.05), .42, .2, "negro2", "z", 14); o.torno((-1.55, -.85, 7.15), [(.36, 0), (.36, .2), (.2, .42), (.02, .48)], "papel", "z", 12)      # inhibidor de drones
    o.cil((COLA[0], COLA[1], 4.85), .14, 2.6, "acero", "z", 8)


def torre(o):
    """Anillo con la rotativa, su escudo en ojiva y quien predica con ella. Origen en el anillo."""
    o.en("torre", "torre")
    o.cil((0, 0, .08), 1.75, .2, "acero", "z", 22, b=.04); o.cil((0, 0, .2), 1.62, .06, "negro2", "z", 22)
    o.cil((0, .55, 1.5), .22, 2.8, "negro2", "z", 10); o.caja((0, .55, 2.95), (1.3, .5, .3), "acero", b=.05)
    for s in (1, -1):
        o.caja((s * .62, .55, 3.4), (.14, .5, 1.0), "acero", b=.03)
        P = [(.5, 1.7), (1.9, 1.9), (1.9, 3.7), *[(.5 + (x - .0), z + 3.7) for x, z in ojiva(1.4, 2.0, 5)[1:]], ]
        lamina(o, [(s * x, 1.25 - .28 * (x - .5), z) for x, z in P], Y, "negro_m", e=.1)
        o.tubo([(s * x, 1.36 - .28 * (x - .5), z) for x, z in P[1:]], .06, "ambar", 5)
        o.caja((s * 1.2, .95, 2.4), (.12, .9, .12), "acero")
    q = plano_q((1.2, 1.17, 3.2), unir(V([-1, .28, 0])), Z, .02)
    creyente(o, "predicador", ((.42, .55, 4.35), (-.42, .55, 4.35)), p=(0, -1.35, .24))
    o.cil((1.15, -.35, 1.05), .7, 1.0, "ambar", "x", 16, b=.06); o.cil((1.15, -.35, 1.05), .3, 1.06, "negro2", "x", 10)
    for s in (1, -1):
        o.tubo([(s * .3, -.6, .2 + ZG - 3.55), (s * .3, -.6, .3)], .05, "acero", 4)
    o.copias["torre"] = [(mat(None, TOR), igual)]
    rotativa(o, "canon", "canon", "rotor", "rotor", L=5.4, R=.42, r=.13)
    o.en("canon", "canon")
    for s in (1, -1):
        o.tubo([(s * .2, -1.3, .1), (s * .42, -1.75, .2), (s * .42, -1.9, .25)], .06, "negro2", 5)
    cinta(o, [(.75, -.3, 0), (1.25, -.45, -.5), (1.35, -.75, -1.4), (1.2, -.9, -2.2)], .15)
    M = mat(None, (TOR[0], TOR[1] + .55, TOR[2] + ZG))
    o.copias["canon"] = o.copias["rotor"] = [(M, igual)]


def lados(o):
    pesada(o, "lateral", "lateral", L=3.6, r=.1)
    x, y, z = LAT
    o.copias["lateral"] = [(mat(None, (x, y, z)), suf("D")), (mat(None, (-x, y, z)) @ ESX, suf("I"))]
    pesada(o, "cola", "cola", L=3.2, r=.1, escudo=True)
    o.copias["cola"] = [(mat(rot("z", 180), COLA), igual)]
    o.en("cola", "cola"); creyente(o, "fusilero", ((.22, .55, 2.72), (-.22, .55, 2.72)), p=(0, -1.75, 3.56 - COLA[2]))
    for s in (1, -1):
        o.tubo([(s * .1, -1.1, -.02), (s * .2, -1.32, -.06)], .06, "negro2", 5)


def construir():
    o = Obra()
    cuerpo(o); chasis(o); torre(o); lados(o)
    ruedota(o, "rueda", "eje", RR, RW, llanta="ambar", cubo="negro2", tacos=14, lados=22)
    o.copias["rueda"] = [(mat(None, (RX, y, RR)) if s > 0 else ESX @ mat(None, (RX, y, RR)), suf(f"{'D' if s > 0 else 'I'}{i}")) for i, y in enumerate(EJES) for s in (1, -1)]
    campana(o, e=1.05); o.copias["campana"] = [(mat(None, CAMP), igual)]
    A = dron(o, e=1.15); o.copias["dron"] = [(mat(None, DRON), igual)]
    o.copias["aspa"] = [(mat(None, V(DRON) + V(p)), suf(str(i))) for i, p in enumerate(A)]
    estandarte(o, "bandera", "bandera", 3.5, 2.3)
    o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["cuerpo"] = [(np.eye(4), igual), (ESX, igual)]
    o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
DISPAROS = tuple((c, "muzzle_main") for c in range(3, 43, 3)) + tuple((c, f"muzzle_{n}") for i, n in enumerate("DIC") for c in range(5 + 2 * i, 43, 6))
ANIMS = CUADROS_T


def huesos():
    t, g = V(TOR), V([TOR[0], TOR[1] + .55, TOR[2] + ZG])
    H = {"hull": (None, (0, 0, 2)), "torre": ("hull", tuple(t)), "canon": ("torre", tuple(g)), "rotor": ("canon", tuple(g)), "muzzle_main": ("canon", tuple(g + V([0, 5.9, 0]))),
         "cola": ("hull", COLA), "muzzle_C": ("cola", tuple(V(COLA) - V([0, 3.6, 0]))), "campana": ("hull", CAMP), "bandera": ("hull", FLAG), "dron": (None, DRON)}
    x, y, z = LAT
    for s, n in ((1, "D"), (-1, "I")):
        H[f"lateral_{n}"] = ("hull", (s * x, y, z)); H[f"muzzle_{n}"] = (f"lateral_{n}", (s * x, y + 4.0, z))
        for i, yy in enumerate(EJES):
            H[f"eje_{n}{i}"] = (None, (s * RX, yy, RR))
    k = 1.15
    for i, (a, b) in enumerate([(s * k, t * k) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", (DRON[0] + a, DRON[1] + b, DRON[2] + .24 * k))
    return H


def pose(a, f):
    p, t, w = pose_tierra(a, f, [("torre", 9, .5), ("cola", 24, 1.4)])
    s = math.sin
    tira = a == "attack"
    p["canon"] = (rot("x", 2.5 * s(w)) if a == "idle" else I3, (0, -.05 * (f % 2) if tira else 0, 0))
    p["rotor"] = (rot("y", 25 * f % 360 if tira else 0), (0, 0, 0))                      # 48 cuadros x 25° = 20 vueltas de caño
    for k, n in enumerate("DI"):
        dis = tira and (f - 5 - 2 * k) % 3 == 0 and 5 <= f <= 41
        p[f"lateral_{n}"] = (I3, (0, -.14 if dis else 0, 0))
        for i in range(3):
            p[f"eje_{n}{i}"] = (rot("x", -(360 / 14) * 4 * t if a == "move" else 0), (0, 0, .05 * s(2 * w + i * 2 + k) if a == "move" else 0))
    p["campana"] = (rot("x", {"idle": 16, "move": 22, "attack": 9}[a] * s((2 if a != "attack" else 3) * w)), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    p["dron"] = (rot("x", -10 if a == "move" else 0) @ rot("y", 5 * s(w)), (.35 * s(w), .4 * s(w + 1.6), .4 * s(2 * w)))
    for i in range(4):
        p[f"dron_h_{i}"] = (rot("z", (1 if i in (0, 3) else -1) * 30 * f % 360), (0, 0, 0))
    return p
