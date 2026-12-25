"""Motorizado de la República Última, el Granero: un camión de cosecha de Kansas con motores nuevos en las ruedas y, donde iba el grano, un tambor de silo
lleno de cohetes. Cada pueblo arma el suyo: chapa galvanizada, caños de riego, madera de la caja vieja y bolsas de trigo en vez de bolsas de arena.
2026-12-26: repintado con el gris de cuadraditos de los búnkeres (`rep_tierra.py`) y con su bobina contra drones sobre la cabina."""
from rep_tierra import *
from rep_tierra import MATS as _M
from fac_estilo import *

MATS = BASE | {k: _M[k] for k in ("trigo", "galva", "trigo_p", "verde_p", "saco", "tela_t", "px1", "px2", "px3", "cobre", "loza", "toro", "arco", "arco2", "arena", "arena_c", "arena_o", "uniforme", "pantalon", "casco_s", "grafito")} | {
    "od": _M["arena"] | dict(r=.75, g=.9, pan=.62, pl=.35), "od2": _M["arena_o"], "negro_m": _M["arena_o"], "amb_p": pintura((214, 164, 50)), "ambar": dict(c=(206, 158, 52), r=.6, g=1., s=1., ba=0.), "neon": dict(c=(150, 152, 146), r=.5, g=.4, s=.6, ba=0.),
}
ANIMS = {"idle": 96, "move": 24, "attack": 96}
RR, RW, RX = 1.75, 1.3, 2.95
EJES = [7.2, -5.0, -8.8]
TOR, ZG = (0, -7.2, 3.75), 3.35                                   # plato giratorio y altura del eje del tambor
R, Y0, Y1 = 2.3, -2.3, 4.5                                        # tambor: radio, culata y boca, desde el eje
C1 = [(10.4, 1.25, 1.42, 1.12, 2.7, 4.5, 5.0), (9.9, 1.4, 1.6, 1.3, 2.7, 4.75, 5.3), (5.0, 1.8, 2.0, 1.7, 2.7, 5.1, 6.0)]
C2 = [(5.0, 2.2, 2.4, 2.15, 2.3, 5.3, 6.0), (4.1, 2.35, 2.5, 2.05, 2.3, 5.3, 8.3), (.3, 2.35, 2.5, 2.05, 2.3, 5.3, 8.45), (-.2, 2.3, 2.45, 1.95, 2.3, 5.3, 8.2)]
TIR = (0, 2.2, 8.5)                                               # aro del techo
ARMA = 1.35                                                       # altura del arma sobre el aro
MX, MY = -1.75, 4.0                                                # mástil del ojo: adelante, fuera del camino de los cohetes
BOB, ZT = (1.55, 3.45, 8.5), 2.4 + .22
RAYOS = {"chispa_a": 4, "chispa_b": 11}
FLAG = (-2.75, -11.7, 12.2)
CANOS = [(0, 0)] + [(.92 * math.cos(math.pi / 3 * k), .92 * math.sin(math.pi / 3 * k)) for k in range(6)] + \
        [(1.76 * math.cos(math.pi / 6 * k + math.pi / 12), 1.76 * math.sin(math.pi / 6 * k + math.pi / 12)) for k in range(12)]
LC = 4.2
SALEN = [9, 11, 7, 12, 10, 8, 2, 3]                              # caños que tiran, en orden
SAL = Salva([(str(i), (CANOS[k][0], TOR[1] + Y1 + .45 - LC / 2, TOR[2] + ZG + CANOS[k][1]), 0, 0, 16 + 5 * i, None, "x", 0) for i, k in enumerate(SALEN)], rumbo_final=-5., vuelo=30, v0=.6, v1=3.4, fijo=True, giro=(9, 41), adentro=.8 * LC, padre="silo")


def cuerpo(o):
    o.en("cuerpo", "hull")
    a = coraza(o, C1, "negro2", "od", "od", e=.1, ch=.04, junta=.02); b = coraza(o, C2, "negro2", ["od", "od", "od2"], ["od2", "od", "od"], e=.12, ch=.05, junta=.02)
    # parabrisas partido, con las tapas blindadas levantadas
    f = lambda u, v, k=.13: b(0, 4) * (1 - v) + b(1, 4) * v + X * (C2[0][3] * (1 - v) + C2[1][3] * v) * u + n * k
    n = unir(np.cross(b(1, 4) - b(0, 4), X))
    lamina(o, [f(.05, .16), f(.94, .16), f(.94, .84), f(.05, .84)], n, "negro2", e=.07); o.chapa([f(.1, .23, .2), f(.1, .77, .2), f(.88, .77, .2), f(.88, .23, .2)], "vidrio", e=.03, junta=0, ch=.01)
    q = f(.5, .9, .1)
    lamina(o, [q + X * -.95, q + X * .95, q + X * .95 + V([0, 1.05, .42]), q + X * -.95 + V([0, 1.05, .42])], V([0, -.4, 1]), "od2", e=.08); o.caja(tuple(q + V([0, .55, .3])), (.8, .1, .04), "hueco", r=rot("x", 22))
    # puerta: ventanilla, sello de la columna, manija y estribo
    w = Pared((2.5, 0, 5.3), (2.05, 0, 8.4))
    ventanilla(o, w, 2.3, .46, 2.9, 1.9)
    l = Pared((2.35, 0, 2.3), (2.5, 0, 5.3))
    columna(o, l.q(2.25, .52, .03), 1.28)
    for y in (3.95, .5):
        o.tubo([l(y, .02, .02), l(y, .98, .02), w(y, .9, .02)], .03, "hueco", 4)
    o.caja(tuple(l(.95, .88, .06)), (.1, .5, .12), "acero"); o.caja((2.95, 1.6, 1.7), (1.0, 5.0, .16), "acero", b=.03)
    # cajones de baterías bajo el estribo, con su franja
    o.caja((2.45, 1.5, 1.35), (.8, 4.2, .5), "od2", b=.06)
    for y in (3.0, 1.5, 0):
        o.caja((2.88, y, 1.35), (.06, 1.1, .3), "trigo", b=.02)
    # trompa: persiana, faros con reja, guardabarros
    o.caja((.62, 10.44, 3.75), (1.24, .1, 1.8), "hueco"); o.caja((1.28, 10.5, 3.75), (.14, .16, 2.0), "od2"); o.caja((.65, 10.5, 4.72), (1.4, .16, .14), "od2")
    for k in range(5):
        o.caja((.12 + .24 * k, 10.5, 3.75), (.1, .12, 1.8), "acero")
    guardabarro(o, EJES[0], RR, RR, 1.75, 3.7, m="od", canto="trigo")
    c = (2.55, 9.0, 4.32)
    o.cil(c, .5, .62, "od2", "y", 14, b=.08); o.cil((c[0], c[1] + .3, c[2]), .4, .06, "luz", "y", 14)
    for d in (-.18, .18):
        o.tubo([(c[0] + d, c[1] + .42, c[2] - .5), (c[0] + d, c[1] + .42, c[2] + .5)], .03, "acero", 4)
    for k in range(4):                                             # branquias del capó
        o.caja((1.82 + .03 * k, 8.6 - .55 * k, 4.2), (.12, .3, .9), "od2", r=rot("z", -4))
    o.tubo([(1.9, 5.3, 6.0), (3.3, 6.2, 6.5), (3.3, 6.2, 5.6)], .05, "acero", 5); o.caja((3.3, 6.2, 6.5), (.5, .1, .9), "od2", b=.04)
    rd = random.Random(7)                                          # camuflaje de cuadraditos en el capó y la cabina
    for c, i, j, n in ((a, 1, 2, 4), (a, 1, 3, 2), (b, 2, 2, 0)):
        if n:
            F = Cara.entre(o, c(i + 1, j - 1), c(i, j - 1), c(i, j), c(i + 1, j), .1); pixeles(o, F, n, rd, .2)
    # torres de enfriamiento de las baterías, detrás de la cabina
    o.cil((2.15, -.75, 5.9), .27, 6.2, "acero", "z", 12); o.torno((2.15, -.75, 8.9), [(.27, 0), (.3, .1), (.44, .5), (.38, .5), (.2, .1)], "acero", "z", 12, tapas=False)
    for z in (4.6, 6.4):
        o.torno((2.15, -.75, z), [(.36, 0), (.36, .9)], "od2", "z", 10, tapas=False)
    # caja de madera: barandas de tablas con sus estacas y la franja de trigo
    for k, z in enumerate((4.05, 4.62)):
        o.caja((2.98, -6.6, z), (.1, 10.2, .5), "madera", b=.02)
    o.caja((3.0, -6.6, 5.08), (.14, 10.2, .3), "trigo", b=.03)
    for y in (-1.7, -4.1, -6.6, -9.1, -11.5):
        o.caja((3.1, y, 4.45), (.14, .26, 1.7), "acero", b=.02)
    guardabarro(o, (EJES[1] + EJES[2]) / 2, RR - .25, RR, 2.4, 3.65, m="od", canto="trigo", largo=EJES[1] - EJES[2])


def chasis(o):
    o.en("chasis", "hull")
    o.caja((0, -.8, 2.1), (2.2, 21.0, .9), "negro2", b=.06)
    for y in EJES:
        o.cil((0, y, RR), .22, 5.2, "acero", "x", 8); o.caja((0, y, RR), (1.0, .9, .8), "negro2", b=.1)
    # paragolpes de riel, malacate, número y ganchos
    o.caja((0, 11.1, 2.3), (6.6, .4, .95), "od2", b=.08); peligro(o, (0, 11.31, 2.3), -X, Z, 6.2, .6)
    o.caja((0, 11.0, 3.05), (2.6, .7, .5), "acero", b=.05); o.cil((0, 11.35, 3.1), .3, 1.6, "negro2", "x", 12); o.caja((0, 11.78, 2.55), (.2, .3, .5), "acero", b=.03)
    for s in (1, -1):
        o.torno((s * 2.3, 11.4, 2.3), [(.3, -.07), (.3, .07), (.17, .07), (.17, -.07)], "acero", "x", 9, cerrado=True)
        o.tubo([(s * 1.55, 11.05, 2.7), (s * 1.5, 11.1, 5.3), (s * .5, 11.1, 5.55)], .08, "acero", 6)
    o.tubo([(-1.5, 11.1, 4.2), (1.5, 11.1, 4.2)], .07, "acero", 6)
    # el sol de los pueblos en el capó: la columna y sus estrellas, para que se vea de arriba
    a, b = V([0, 9.9, 5.3]), V([0, 5.0, 6.0])
    columna(o, plano_q(a + (b - a) * .54, -X, unir(b - a), .13), 1.32)
    # techo de la cabina: bolsas de trigo alrededor del aro
    o.torno((0, TIR[1], TIR[2] - .02), [(1.35, 0), (1.35, .22), (1.12, .22), (1.12, 0)], "acero", "z", 20, cerrado=True)
    for k in range(9):
        w = math.radians(-42 + 264 / 8 * k)
        if abs(math.degrees(w) - 90) < 22:
            continue
        for j in (0, 1):
            w2 = w + .14 * j
            r = rot("z", math.degrees(w2) + 90)
            o.caja((0, 0, 0), (1.12, .52, .42), "saco", b=.16, r=r, t=(1.62 * math.cos(w2), TIR[1] + 1.62 * math.sin(w2) * .98, TIR[2] + .27 + .38 * j))
    # barra de luces y jaula antidrones sobre quien tira: lo único comprado, de segunda mano
    o.caja((0, 4.28, 8.62), (3.4, .3, .28), "od2", b=.05)
    for k in range(6):
        o.caja(((k - 2.5) * .54, 4.45, 8.62), (.4, .06, .16), "luz")
    A = [(x, y, 11.75 + .2 * (y < 0)) for x in (-1.75, 1.75) for y in (4.0, -.1)]
    for x, y, z in A:
        o.tubo([(x, y, 8.4), (x, y, z)], .06, "acero", 5)
    for x in np.linspace(-1.95, 1.95, 7):
        o.tubo([(x, 4.4, 11.74), (x, -.5, 11.98)], .035, "acero", 4)
    for k in range(6):
        y = 4.3 - .92 * k; o.tubo([(-2.05, y, 11.78 + .049 * (4.3 - y)), (2.05, y, 11.78 + .049 * (4.3 - y))], .035, "acero", 4)
    # atrás de la cabina: rueda de auxilio, bidones; mástil con ojo e inhibidor de drones
    o.torno((-1.0, -.95, 5.4), [(.8, -.4), (1.35, -.55), (1.66, -.4), (1.66, .4), (1.35, .55), (.8, .4)], "goma", "y", 18, cerrado=True); o.cil((-1.0, -.95, 5.4), .85, .5, "od2", "y", 12, b=.06); o.cil((-1.0, -1.25, 5.4), .3, .3, "trigo", "y", 10)
    for k in range(2):
        o.caja((1.0, -.75, 4.4 + 1.25 * k), (.95, .5, 1.1), "od2", b=.08); o.caja((1.0, -1.02, 4.4 + 1.25 * k), (.6, .04, .1), "trigo")
    o.cil((MX, MY, 10.8), .1, 4.6, "acero", "z", 8); o.caja((MX, MY, 13.2), (.8, .7, .7), "od2", b=.1); o.cil((MX, MY + .4, 13.22), .22, .12, "vidrio", "y", 12); o.torno((MX, MY, 13.6), [(.36, 0), (.36, .16), (.2, .4), (.02, .46)], "galva", "z", 12)
    for s in (1, -1):
        o.caja((MX + s * .46, MY, 13.2), (.08, .5, .5), "vidrio")
    for k in range(3):
        o.tubo([(MX - .7 + .12 * k, MY, 12.1 + .28 * k), (MX + .7 - .12 * k, MY, 12.1 + .28 * k)], .035, "acero", 4)
    o.cil((BOB[0], BOB[1], BOB[2] + .02), .85, .2, "trigo", "z", 18, b=.03); bobina(o, (BOB[0], BOB[1], BOB[2] + .1), 2.4, .38, toro=2.0, r=.24, punta=.3)
    # piso de la caja
    o.caja((0, -6.6, 3.3), (5.7, 10.3, .3), "od2")
    for k in range(7):
        o.caja(((k - 3) * .82, -6.6, 3.52), (.76, 10.3, .12), "madera", b=.02)
    o.caja((0, -11.75, 3.3), (6.2, .24, .5), "od2", b=.04); peligro(o, (0, -11.88, 3.3), X, Z, 5.8, .34)
    o.caja((-1.6, -10.95, 4.05), (2.2, .9, .95), "madera", b=.03); o.caja((-1.6, -10.95, 4.06), (2.26, .14, 1.0), "acero"); o.caja((1.5, -11.0, 3.95), (1.7, .8, .75), "caja_m", b=.05); o.caja((1.5, -11.0, 4.34), (1.74, .2, .06), "trigo")
    o.caja((-1.7, -10.95, 4.72), (1.5, .7, .4), "saco", b=.16)
    for s in (1, -1):
        o.caja((s * 2.6, -11.9, 3.75), (.5, .1, .28), "rojo")
    o.cil((FLAG[0], FLAG[1], 7.9), .07, 8.6, "acero", "z", 7); o.torno(FLAG, [(.12, 0), (.16, .16), (.02, .5)], "trigo", "z", 7)
    o.cil((0, TOR[1], TOR[2] - .08), 2.35, .2, "acero", "z", 26, b=.04)


def silo(o):
    """El tambor: origen en el eje de la cuna."""
    o.en("cuna", "torre")
    o.cil((0, 0, .16), 2.2, .26, "od2", "z", 24, b=.06)
    for s in (1, -1):
        P = [(-1.5, .25), (1.7, .25), (.65, ZG + .45), (-.65, ZG + .45)]
        lamina(o, [(s * 2.52, y, z) for y, z in P], X * s, "od", e=.22); o.cil((s * 2.72, 0, ZG), .5, .5, "acero", "x", 14, b=.06)
        lamina(o, [(s * 2.76, -.72, 1.0), (s * 2.76, .9, 1.0), (s * 2.76, .3, 2.5), (s * 2.76, -.3, 2.5)], X * s, "trigo", e=.05)
        o.caja((s * 2.2, .1, .5), (.7, 3.2, .5), "acero", b=.05); o.tubo([(s * 1.9, 1.5, .5), (s * 1.5, 2.6, ZG - R + .1)], .2, "acero", 8); o.tubo([(s * 1.9, 1.5, .5), (s * 1.7, 2.05, .85)], .3, "od2", 8)
    o.en("silo", "silo")
    P, n = [], 13                                                   # chapa corrugada
    for k in range(n):
        y = Y0 + (Y1 - Y0) * k / n; d = (Y1 - Y0) / n
        P += [(R - .12, y + d * .1), (R, y + d * .6)]
    o.torno((0, 0, 0), P, "galva", "y", 24, tapas=False)
    for y, m in ((Y0, "od2"), (-.05, "od2"), (Y1 - .1, "od2")):
        o.torno((0, 0, 0), [(R - .06, y - .16), (R + .1, y - .16), (R + .1, y + .16), (R - .06, y + .16)], m, "y", 26, cerrado=True)
    o.torno((0, 0, 0), [(R + .03, 1.3), (R + .03, 2.95)], "trigo", "y", 26, tapas=False)
    for s in (1, -1):
        columna(o, cilindrica((0, 2.12, 0), R + .05, lado=s), .82, 0, disc=False)
    # escalerita del silo y tapa de inspección, arriba
    for x in (-.3, .3):
        o.tubo([(x, Y0 + .3, R + .16), (x, Y1 - .5, R + .16)], .045, "acero", 5)
    for k in range(9):
        o.tubo([(-.3, Y0 + .6 + .62 * k, R + .16), (.3, Y0 + .6 + .62 * k, R + .16)], .035, "acero", 4)
    # boca y culata, con los caños de riego
    o.cil((0, Y1 - .05, 0), R - .05, .1, "negro2", "y", 26); o.cil((0, Y0 + .05, 0), R - .05, .1, "negro2", "y", 26)
    for k, (x, z) in enumerate(CANOS):
        o.torno((x, Y1, z), [(.43, -.05), (.43, .42), (.35, .42), (.35, .02)], "acero", "y", 10, tapas=False); o.cil((x, Y1 + .02, z), .35, .04, "negro", "y", 8)
        o.torno((x, Y0, z), [(.36, .05), (.36, -.24), (.27, -.24), (.24, -.02)], "acero", "y", 8, tapas=False)
        if k not in SALEN:
            o.torno((x, Y1, z), [(.3, .02), (.29, .22), (.17, .52), (.02, .66)], "misil", "y", 8, tapas=False); o.torno((x, Y1, z), [(.31, .08), (.305, .17)], "naranja", "y", 8, tapas=False)
    M = mat(None, TOR)
    o.copias["cuna"] = [(M, igual)]; o.copias["silo"] = [(M @ mat(None, (0, 0, ZG)), igual)]


def tirador(o):
    M = mat(None, V(TIR) + V([0, 0, ARMA]))
    pesada(o, "arma", "tirador", L=3.6, r=.11, escudo=True)
    o.cil((0, .3, -.8), .1, 1.2, "acero", "z", 8)
    persona(o, ((.22, .55, 4.0), (-.22, .55, 4.0)), ("uniforme", "pantalon", "casco_s", "casco_s"), "casco", piernas=False, p=(0, -1.72, -4.0))
    for s in (1, -1):
        o.tubo([(s * .1, -1.05, -.02), (s * .22, -1.25, -.02)], .06, "negro2", 5)
    o.copias["arma"] = [(M, igual)]


def construir():
    o = Obra()
    cuerpo(o); chasis(o); silo(o); tirador(o)
    ruedota(o, "rueda", "eje", RR, RW, llanta="od2", cubo="trigo", tacos=12, lados=20)
    o.copias["rueda"] = [(mat(None, (RX, y, RR)) if s > 0 else ESX @ mat(None, (RX, y, RR)), suf(f"{'D' if s > 0 else 'I'}{i}")) for i, y in enumerate(EJES) for s in (1, -1)]
    misil(o, LC, .3, aletas=False, adentro=True)
    o.en("misil", "misil")
    for g in (0, 90, 180, 270):
        r = rot("y", g); o.caja((0, 0, 0), (.04, .7, .2), "casco2", r=r, t=tuple(r @ V([0, 0, .32]) + V([0, -LC * .4, 0])))
    SAL.colocar(o)
    for h, k in RAYOS.items():
        G = [g for g in corona(.85, 2.3, 6, k) if g[1][0] > -.4]; rayo(o, h, h, G, k, .055); o.copias[h] = [(mat(None, V(BOB) + Z * (ZT + .1)), igual)]
    panio(o, "bandera", "bandera", 3.4, 2.2, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, .98, disc=False)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["cuerpo"] = [(np.eye(4), igual), (ESX, igual)]
    o.libres = {*getattr(o, "libres", ()), *RAYOS}
    return o


ESCAPES = ()
TIROS = tuple(it[4] for it in SAL.lista)
DISPAROS = SAL.disparos() + tuple((c, "muzzle_arma") for k in (6, 62, 78) for c in range(k, k + 10, 3))


SALTA = {"attack": {"chispa_a": (3, 5, 64, 66, 86), "chispa_b": (4, 65, 67, 87)}, "idle": {"chispa_a": (60, 62), "chispa_b": (61,)}, "move": {"chispa_a": (), "chispa_b": ()}}


def huesos():
    t, g = V(TOR), V(TIR) + V([0, 0, ARMA])
    H = {"hull": (None, (0, 0, 2)), "torre": ("hull", TOR), "silo": ("torre", tuple(t + V([0, 0, ZG]))), "tirador": ("hull", tuple(g)), "muzzle_arma": ("tirador", tuple(g + V([0, 4.1, 0]))), "bandera": ("hull", FLAG)}
    SAL.huesos(H)
    for h in RAYOS:
        H[h] = ("hull", tuple(V(BOB) + Z * (ZT + .1)))
    for s, n in ((1, "D"), (-1, "I")):
        for i, y in enumerate(EJES):
            H[f"eje_{n}{i}"] = (None, (s * RX, y, RR))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 7, .5), ("tirador", 26, 1.4)], tiros=TIROS, empuje=.07)
    s = math.sin
    p["silo"] = (rot("x", {"idle": 9 + 1.5 * s(w), "move": 5 + .5 * s(w), "attack": 9 + 32 * (suave(f, 0, 14) - suave(f, 78, 95))}[a]), (0, 0, 0))
    for k, n in enumerate("DI"):
        for i in range(3):
            p[f"eje_{n}{i}"] = (rot("x", -(360 / 12) * 4 * t if a == "move" else 0), (0, 0, .05 * s(2 * w + i * 2 + k) if a == "move" else 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    SAL.pose(p, a, f); chispas(p, f, SALTA[a], giro=0)
    return p
