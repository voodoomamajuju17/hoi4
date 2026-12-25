"""Mecanizado del Cono Sur, el Cruce: un transporte articulado de montaña, dos coches sobre cuatro orugas anchas que se doblan uno respecto del otro, para volver
a pasar los Andes por donde pasó San Martín en mula. Hojas de nieve adelante, esquíes a los costados, un obús de montaña arriba y, en la plataforma de atrás, la mula:
de cuatro patas y de acero. Guarda pampa en la cintura y el sol donde se lo ve desde el aire."""
from fac_estilo import *

MATS = BASE | {
    "andino": dict(c=(104, 114, 104), c2=(90, 100, 88), cm=.7, cu=.5, cb=.12, r=.68, me=.05, g=1.05, s=1.1, ba=.75, pan=.62, pl=.35, fi=(170, 172, 164)), "andino2": dict(c=(66, 74, 68), r=.66, g=.8, s=1., ba=.75, fi=(140, 144, 138)),
    "nieve": dict(c=(206, 206, 198), c2=(188, 188, 180), cm=.9, cu=.5, cb=.16, r=.66, g=1.1, s=1.2, ba=.7, pan=.62, pl=.3, fi=(96, 96, 92)), "celeste": dict(c=(112, 158, 194), c2=(98, 142, 178), cm=.9, cu=.5, cb=.16, r=.62, g=1.1, s=1.15, ba=.6, fi=(96, 96, 92)),
    "negro_m": dict(c=(66, 74, 68), r=.65, g=.8, s=.9, ba=.4), "ambar": dict(c=(196, 146, 58), r=.6, g=1., s=1., ba=0.), "neon": dict(c=(150, 152, 146), r=.5, g=.4, s=.6, ba=0.), "sol_p": pintura((222, 166, 48)), "tinta_s": pintura((132, 82, 30)), "amb_p": pintura((214, 164, 50)),
    "guarda_f": pintura((44, 34, 36)), "guarda_b": pintura((210, 202, 184)), "guarda_r": pintura((156, 44, 38)), "tela_c": tela((112, 164, 206)), "tela_b": tela((224, 220, 210)),
    "poncho1": tela((92, 104, 116), (82, 94, 106)), "poncho2": tela((206, 200, 184)), "camisa": tela((92, 96, 78)), "bombacha": tela((104, 98, 78)), "fieltro": tela((74, 54, 40)), "manta": tela((156, 48, 40), (136, 40, 34)),
    "esqui": dict(c=(202, 176, 124), r=.5, g=.6, s=.7, ba=.3), "acero2": dict(c=(128, 132, 134), r=.4, me=.6, g=.6, s=.9, ba=.3),
}
ANIMS = {"idle": 96, "move": 24, "attack": 48}
OR = Oruga(1.3, 6, 9, 2.3)
YF, YR = 6.05, -6.05
E = {"DF": mat(None, (2.6, YF, 0)), "IF": ESX @ mat(None, (2.6, YF, 0)), "DR": mat(None, (2.6, YR, 0)), "IR": ESX @ mat(None, (2.6, YR, 0))}
_m = ((3.3, 3.12), (3.85, 3.75), (3.8, 5.25), (3.35, 7.2), (2.9, 7.65))
SF = [(11.5, ((2.1, 3.3), (2.5, 3.8), (2.5, 4.6), (2.2, 4.95), (1.9, 5.05))), (10.7, ((3.0, 3.15), (3.55, 3.75), (3.5, 5.1), (3.05, 5.55), (2.75, 5.7))), (9.1, ((3.3, 3.12), (3.85, 3.75), (3.8, 5.25), (3.2, 7.5), (2.75, 7.85))),
      (6.6, _m), (3.8, _m), (1.7, _m), (1.0, ((3.0, 3.2), (3.5, 3.9), (3.45, 5.1), (3.05, 6.7), (2.6, 7.1)))]
SR = [(-1.0, ((3.0, 3.2), (3.5, 3.9), (3.45, 5.1), (3.05, 6.7), (2.6, 7.1))), (-1.7, _m), (-4.6, _m), (-7.6, _m), (-10.6, _m), (-11.4, ((3.0, 3.2), (3.5, 3.9), (3.45, 5.1), (3.05, 6.8), (2.6, 7.2)))]
TECHO = 7.78
TOR, CAN = (0, -5.2, TECHO), (0, 1.3, 1.15)                         # torre del obús y su muñón
TIR, ARMA = (0, 6.4, TECHO), 1.45                                  # aro del techo de adelante
BOCA = 5.9
FLAG = (2.45, -10.9, 13.2)
W = Pared((3.8, 0, 5.25), (3.35, 0, 7.2))                         # franja de las ventanas
B = Pared((3.85, 0, 3.75), (3.8, 0, 5.25))                        # cintura


def bandas(o, y0, y1):
    """La bandera, corrida por debajo del techo: celeste, blanco, celeste."""
    for v0, v1, m in ((.66, .76, "celeste"), (.76, .88, "nieve"), (.88, .98, "celeste")):
        o.chapa([W(y1, v0), W(y0, v0), W(y0, v1), W(y1, v1)], m, e=.035, junta=0, ch=.01)


def tronera(o, y):
    """Tronera de tropa: marco blindado, persiana y la boca del fusil."""
    W.placa(o, y, .34, 1.5, 1.05, "andino2", e=.16, corte=.2)
    for k in range(3):
        W.placa(o, y, .17 + .13 * k, 1.05, .15, "negro" if k == 0 else "acero", e=.2, ch=.02)
    c = W(y, .16, .18)
    o.cil((0, 0, 0), .09, .5, "tubo", "x", 7, t=tuple(c + V([.2, 0, 0])))


def antenita(o, p):
    """Radar plano de defensa cercana, contra los drones."""
    placa(o, p, Y, W.arr, .62, .95, "andino2", e=.2, ch=.04); placa(o, p + W.n * .2, Y, W.arr, .46, .76, "vidrio", e=.03, ch=.01)


def coche_f(o):
    o.en("frente", "frente")
    pt = carroceria(o, SF, ["andino2", "andino", ("andino", "andino", "andino", "andino", "andino", "andino2"), "andino2"], ("andino", None, "andino", "andino", "andino", "andino2"))
    # parabrisas de tres paños, muy tendido, con visera
    a, b = pt(1, 5), pt(2, 5)
    n = unir(np.cross(b - a, X))
    f = lambda u, v, k=.02: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n * k
    o.chapa([f(.0, 0), f(0, 1), f(1, 1), f(1, 0)], "negro2", e=.1, junta=0, ch=.03)
    o.chapa([f(0, .12, .12), f(0, .84, .12), f(.4, .84, .12), f(.4, .12, .12)], "vidrio", e=.03, junta=0, ch=.01); o.chapa([f(.48, .12, .12), f(.48, .84, .12), f(.93, .84, .12), f(.93, .12, .12)], "vidrio", e=.03, junta=0, ch=.01)
    lamina(o, [f(0, .97, .1), f(1.02, .97, .1), f(1.02, .97, .1) + V([0, .9, .28]), f(0, .97, .1) + V([0, .9, .28])], V([0, -.3, 1]), "andino2", e=.1)
    # ventanillas, puerta y bandas
    ventanilla(o, W, 8.0, .36, 1.7, 1.05)
    for y in (5.3, 2.9):
        tronera(o, y)
    antenita(o, W(6.75, .3, .02))
    bandas(o, 9.0, 1.75)
    for y in (6.5, 4.0):
        o.tubo([B(y, .06, .02), B(y, .96, .02), W(y, .64, .02)], .03, "hueco", 4)
    o.caja(tuple(B(4.4, .82, .06)), (.12, .5, .12), "acero"); o.caja((4.1, 5.3, 3.05), (.6, 2.3, .14), "acero", b=.03)
    guarda_pampa(o, B(5.25, .3), Y, B.arr, 7.0, .72)
    # ladrillos reactivos en la cintura baja
    for k in range(5):
        o.chapa([B(6.9 - .98 * k - .9, .5, 0), B(6.9 - .98 * k, .5, 0), B(6.9 - .98 * k, .94, 0), B(6.9 - .98 * k - .9, .94, 0)], "andino", e=.16, junta=.03, ch=.04)
    # faros, espejo, ganchos
    o.caja((1.45, 11.62, 4.2), (1.2, .16, .55), "negro2", b=.05)
    for x in (1.15, 1.72):
        o.cil((x, 11.72, 4.2), .2, .08, "luz", "y", 12)
    o.tubo([(3.2, 9.6, 6.9), (4.2, 10.3, 7.0), (4.2, 10.3, 6.2)], .06, "acero", 5); o.caja((4.2, 10.3, 6.4), (.5, .12, 1.0), "andino2", b=.05)
    # hoja de nieve en cuña
    P = [(12.95, .75), (13.3, 1.0), (13.0, 1.9), (13.35, 2.9)]
    for (y0, z0), (y1, z1), m in zip(P, P[1:], ("acero", "nieve", "nieve")):
        lamina(o, [(.03, y0, z0), (3.9, y0 - 1.5, z0), (3.9, y1 - 1.5, z1), (.03, y1, z1)], V([.36, 1, 0]), m, e=.1, dorso="andino2", ch=.02)
    o.tubo([(1.6, 12.0, 1.9), (1.5, 10.6, 2.2)], .16, "acero", 7); o.tubo([(2.6, 11.6, 2.5), (2.2, 11.0, 3.4)], .12, "andino2", 6)
    # techo: portaequipaje con ponchos arrollados y cajones
    baranda(o, [(2.6, 4.6, TECHO), (2.6, 1.9, TECHO)], m="acero", h=.6, paso=1.3, dos=False)
    o.caja((1.6, 2.2, TECHO + .32), (1.6, 1.0, .6), "madera", b=.04); o.caja((1.6, 2.2, TECHO + .33), (1.66, .14, .64), "acero")


def frente_eje(o):
    """Lo del coche de adelante que va en el medio o de un solo lado."""
    o.en("medio_f", "frente")
    o.caja((0, YF, 2.4), (2.6, 9.4, 1.5), "negro2", b=.12)
    for y in (YF + 2.4, YF - 2.4):
        o.cil((0, y, OR.zc), .4, 3.6, "acero", "x", 10)
    o.caja((0, 11.75, 3.75), (1.5, .5, .5), "acero", b=.06); o.cil((0, 12.05, 3.75), .26, 1.1, "negro2", "x", 12); o.tubo([(0, 12.3, 3.6), (0, 12.75, 2.9)], .05, "acero", 5)
    # el sol sobre la trompa
    a, b = V([0, 11.5, 5.05]), V([0, 10.7, 5.7])
    o.caja((0, 11.42, 2.75), (3.6, .2, .8), "andino2", b=.05); peligro(o, (0, 11.53, 2.75), -X, Z, 3.4, .44)
    o.torno((0, TIR[1], TIR[2] - .02), [(1.3, 0), (1.3, .24), (1.08, .24), (1.08, 0)], "acero", "z", 20, cerrado=True); lamina(o, [(-.95, TIR[1] - 1.35, TIR[2] + .1), (.95, TIR[1] - 1.35, TIR[2] + .1), (.95, TIR[1] - 1.6, TIR[2] + 1.6), (-.95, TIR[1] - 1.6, TIR[2] + 1.6)], Y, "andino2", e=.12)
    for k, (y, z, m) in enumerate(((3.9, .36, "poncho1"), (3.2, .36, "manta"), (3.55, .92, "poncho1"))):
        o.cil((-1.1, y, TECHO + z), .36, 2.6, m, "x", 11, b=.06)
        for x in (-1.9, -.3):
            o.cil((x, y, TECHO + z), .385, .14, "cuero", "x", 11)
        for x in (-1.5, -.7):
            o.cil((x, y, TECHO + z), .37, .16, "poncho2", "x", 11)
    antena(o, -2.3, 2.0, TECHO, 5.0, "acero", "andino2"); antena(o, 2.35, 8.0, TECHO, 3.4, "acero", "andino2")
    o.caja((-2.0, 8.2, TECHO + .32), (.8, .7, .6), "andino2", b=.08); o.cil((-2.0, 8.58, TECHO + .36), .2, .1, "vidrio", "y", 10)
    # soga de montaña en el flanco izquierdo
    o.torno((-4.0, 7.6, 4.75), [(.62, -.09), (.62, .09), (.42, .09), (.42, -.09)], "esqui", "x", 14, cerrado=True)


def coche_r(o):
    o.en("popa", "popa")
    pt = carroceria(o, SR, ["andino2", "andino", ("andino", "andino", "andino", "andino", "andino2"), "andino2"], ("andino2", "andino", "andino", "andino", "andino2"))
    bandas(o, -1.75, -10.55)
    guarda_pampa(o, B(-6.1, .3), Y, B.arr, 8.6, .72)
    for y in (-2.7, -9.4):
        tronera(o, y)
    # tres esquíes atados con cuero
    for k in range(3):
        v = .1 + .17 * k
        o.chapa([W(-9.75, v + .05, .02), W(-3.4, v - .05, .02), W(-3.4, v + .07, .02), W(-9.3, v + .07, .02), W(-9.75, v + .14, .02)], "esqui", e=.12, junta=0, ch=.03); o.tubo([W(-9.7, v + .1, .1), W(-10.0, v + .13, .22), W(-10.2, v + .2, .42)], .1, "esqui", 5)
    for y in (-4.2, -7.9):
        o.chapa([W(y - .13, .0, .1), W(y + .13, .0, .1), W(y + .13, .54, .1), W(y - .13, .54, .1)], "cuero", e=.12, junta=0, ch=.02)
    # cajones, palas y bidones contra la cintura
    for k in range(8):
        o.chapa([B(-2.2 - .98 * k - .9, .5, 0), B(-2.2 - .98 * k, .5, 0), B(-2.2 - .98 * k, .94, 0), B(-2.2 - .98 * k - .9, .94, 0)], "andino" if k % 3 else "andino2", e=.16, junta=.03, ch=.04)
    # techo: barandas y tachos
    baranda(o, [(2.6, -8.0, TECHO), (2.6, -10.5, TECHO)], m="acero", h=.6, paso=1.2, dos=False)
    o.caja((3.05, -11.5, 5.9), (.4, .14, .6), "rojo", b=.03); o.caja((1.75, -11.52, 4.2), (.14, .12, 2.6), "acero")


def popa_eje(o):
    o.en("medio_r", "popa")
    o.caja((0, YR, 2.4), (2.6, 9.4, 1.5), "negro2", b=.12)
    for y in (YR + 2.4, YR - 2.4):
        o.cil((0, y, OR.zc), .4, 3.6, "acero", "x", 10)
    # articulación: rótula, dos cilindros hidráulicos y el fuelle
    for k in range(5):
        o.caja((0, .62 - .31 * k, 5.0), (2.5 if k % 2 else 2.9, .3, 2.7 if k % 2 else 3.1), "goma", b=.2)
    o.cil((0, 0, 2.6), .5, 1.3, "acero", "z", 12, b=.06); o.caja((0, 0, 2.6), (.8, 3.4, .5), "acero2", b=.05)
    for s in (1, -1):
        o.tubo([(s * 1.9, -1.5, 3.1), (s * 1.9, .1, 3.1)], .24, "andino2", 8); o.tubo([(s * 1.9, .1, 3.1), (s * 1.9, 1.7, 3.1)], .14, "acero2", 7)
    o.cil((0, TOR[1], TECHO - .02), 2.1, .3, "acero", "z", 24, b=.05)
    # el sol de Mayo en el techo de popa, a la vista de los aviones propios
    placa(o, (0, -9.2, TECHO), X, Y, 3.7, 2.7, "nieve", e=.05, corte=.3); sol_mayo(o, plano_q((0, -9.2, TECHO + .05), X, Y, .015), 1.05)
    # portón de popa
    placa(o, (0, -11.42, 5.1), X, Z, 3.2, 3.3, "andino", e=.14, corte=.25); o.caja((0, -11.6, 5.1), (.07, .06, 3.0), "hueco"); placa(o, (.75, -11.55, 5.9), X, Z, .8, .6, "vidrio", e=.04); placa(o, (-.75, -11.55, 5.9), X, Z, .8, .6, "vidrio", e=.04)
    numero(o, (-.42, -11.57, 4.0), X, Z, "17", .8, m="guarda_b", g=.02)
    o.cil((FLAG[0], FLAG[1], 10.5), .07, 5.6, "acero", "z", 7); o.torno(FLAG, [(.12, 0), (.16, .16), (.02, .5)], "bronce", "z", 7)
    # plataforma de la mula
    o.caja((0, -12.75, 2.85), (5.6, 2.3, .18), "acero", b=.04); peligro(o, (0, -13.91, 2.85), X, Z, 5.2, .17)
    for s in (1, -1):
        o.tubo([(s * 2.2, -13.6, 2.9), (s * 2.0, -11.5, 4.6)], .05, "acero", 5); o.tubo([(s * 1.2, -11.3, 2.5), (s * 1.2, -13.4, 2.75)], .12, "andino2", 6)


def mula(o):
    """La mula: cuatro patas dobladas, cuerpo de cajón, sin cabeza; lleva alforjas, matra y leña. Mira a +X."""
    o.en("mula", "mula")
    o.caja((0, 0, 1.75), (3.2, 1.05, .95), "andino2", b=.14); o.caja((0, 0, 1.28), (2.6, .8, .3), "acero", b=.05)
    o.cil((1.75, 0, 1.85), .34, .5, "acero", "x", 12, b=.05); o.caja((2.05, 0, 1.95), (.34, .8, .5), "andino", b=.08)
    for y in (-.22, .22):
        o.cil((2.24, y, 1.98), .11, .08, "vidrio", "x", 10)
    for x in (1.15, -1.15):
        for s in (1, -1):
            o.cil((x, s * .66, 1.62), .3, .3, "acero2", "y", 12, b=.04)
            o.tubo([(x, s * .74, 1.62), (x - .5, s * .78, .92)], .14, "andino", 7); o.tubo([(x - .5, s * .78, .92), (x + .12, s * .78, .16)], .09, "acero", 6); o.cil((x - .5, s * .78, .92), .17, .2, "acero2", "y", 9); o.caja((x + .16, s * .78, .08), (.42, .26, .16), "goma", b=.04)
    o.caja((-.1, 0, 2.26), (1.9, 1.16, .08), "manta"); o.caja((-.1, 0, 2.31), (1.5, 1.18, .06), "poncho2")
    for s in (1, -1):
        o.caja((-.1, s * .72, 1.8), (1.3, .42, .85), "cuero", b=.1); o.caja((-.1, s * .95, 1.95), (.9, .06, .1), "bronce"); o.caja((-.1, s * .58, 2.1), (1.85, .08, .36), "manta")
    for k, (y, z) in enumerate(((-.3, 2.52), (.05, 2.52), (.38, 2.52), (-.12, 2.82), (.22, 2.82))):
        o.cil((-.1, y, z), .17, 1.7, "madera", "x", 7)
    o.copias["mula"] = [(mat(None, (0, -12.7, 2.94)), igual)]


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    S = [(1.75, .7, .95, .6, .15, .6, 1.2), (.9, 1.35, 1.65, 1.15, .15, .85, 2.0), (-1.4, 1.5, 1.8, 1.25, .15, .85, 2.1), (-2.4, 1.1, 1.3, .9, .3, .8, 1.7)]
    p = coraza(o, S, "negro2", ["andino", "andino", "andino2"], ["andino", "andino", "andino2"], e=.1, ch=.035, junta=.02)
    for k in range(3):                                             # lanzahumos
        o.cil((0, 0, 0), .13, .5, "acero", "y", 8, r=rot("x", 35) @ rot("z", -28), t=(1.75 - .1 * k, 1.0 - .3 * k, 1.2 + .02 * k))
    espejar(o, k0)
    for s in (1, -1):
        w = Pared((1.72, 0, .85), (1.2, 0, 2.05), .14); q = plano_q(w(-.2, .5) * [s, 1, 1], Y * s, w.arr * [s, 1, 1], .02); sol_mayo(o, q, .56)
    o.cil((.55, -.7, 2.2), .52, .2, "acero", "z", 14, b=.05); o.caja((-.65, .1, 2.35), (.6, .6, .5), "andino2", b=.08); o.caja((-.65, .42, 2.38), (.4, .06, .22), "vidrio")
    o.caja((0, -2.75, 1.0), (2.0, .7, .8), "lona", b=.18); o.cil((0, -2.75, 1.62), .28, 2.2, "poncho1", "x", 10, b=.05)
    for x in (-.6, .6):
        o.cil((x, -2.75, 1.62), .3, .16, "poncho2", "x", 10)
    # obús de montaña: caño corto y gordo, con su recuperador
    o.en("canon", "canon")
    o.caja((0, -.1, 0), (1.35, 1.3, 1.05), "andino2", b=.12); o.cil((0, .3, 0), .55, 1.5, "acero2", "x", 14, b=.05)
    canon(o, .5, 0, BOCA - .7, .3, m="tubo", aro="andino2", funda="andino")
    for s in (1, -1):
        o.cil((s * .3, 1.6, .42), .15, 2.4, "acero2", "y", 8, b=.03)
    o.cil((0, 1.4, -.45), .19, 2.0, "acero", "y", 8, b=.03)
    M = mat(None, TOR)
    o.copias["torre"] = [(M, igual)]; o.copias["canon"] = [(M @ mat(None, CAN), igual)]


def tirador(o):
    pesada(o, "arma", "tirador", L=3.9, r=.12, escudo=True)
    o.cil((0, .3, -.85), .1, 1.3, "acero", "z", 8)
    persona(o, ((.22, .55, 4.0), (-.22, .55, 4.0)), ("camisa", "bombacha", "cuero", "fieltro"), "chambergo", piernas=False, p=(0, -1.72, -4.0), poncho=("poncho1", "poncho2"), chaleco=False)
    for s in (1, -1):
        o.tubo([(s * .1, -1.05, -.02), (s * .22, -1.25, -.02)], .06, "negro2", 5)
    o.copias["arma"] = [(mat(None, V(TIR) + V([0, 0, ARMA])), igual)]


def orugas(o):
    OR.modelar(o, guias=False); OR.apoyos(o, "carro", "carro", n=5, cubo="ambar", r=.45)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        motriz(o, OR, "carro", h, y, 1.2, cubo="andino2")
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)


def construir():
    o = Obra()
    coche_f(o); frente_eje(o); coche_r(o); popa_eje(o); mula(o); torre(o); tirador(o); orugas(o)
    panio(o, "bandera", "bandera", 3.6, 2.3, [(0, 1, 0, 1 / 3, "tela_c"), (0, 1, 1 / 3, 2 / 3, "tela_b"), (0, 1, 2 / 3, 1, "tela_c")], lambda q: sol_mayo(o, q, .56, puntos=20)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    for j in ("frente", "popa"):
        o.copias[j] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (6, 30)
DISPAROS = tuple((c, "muzzle_main") for c in TIROS) + tuple((c, "muzzle_arma") for c in (12, 14, 16, 18, 20, 36, 38, 40, 42))


def huesos():
    g, a = V(TOR) + V(CAN), V(TIR) + V([0, 0, ARMA])
    H = {"hull": (None, (0, 0, 3)), "frente": ("hull", (0, 0, 2.6)), "popa": ("hull", (0, 0, 2.6)), "torre": ("popa", TOR), "canon": ("torre", tuple(g)), "muzzle_main": ("canon", tuple(g + V([0, BOCA, 0]))),
         "tirador": ("frente", tuple(a)), "muzzle_arma": ("tirador", tuple(a + V([0, 4.4, 0]))), "bandera": ("popa", FLAG), "mula": ("popa", (0, -12.7, 2.94))}
    for n, P in E.items():
        OR.huesos(H, n, P, "frente" if n[1] == "F" else "popa")
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 13, .5), ("tirador", 30, 1.6)], .3, tiros=TIROS, empuje=.16)
    s = math.sin
    if a == "move":                                                # se dobla en la articulación, como un tren de montaña
        p["frente"] = (rot("x", 1.9 * s(w)) @ rot("z", 1.2 * s(w + .4)) @ rot("y", .7 * s(w + 2)), (0, 0, 0)); p["popa"] = (rot("x", -1.7 * s(w - 1.1)) @ rot("z", 1.1 * s(w - .8)) @ rot("y", .7 * s(w + .8)), (0, 0, 0))
        for k, n in enumerate(E):
            OR.pose(p, n, t, k * 1.57, cabeceo=.4)
    else:
        p["frente"] = p["popa"] = (I3, (0, 0, 0))
    g = max(golpe(f + n, c, 1.2, 10) for c in TIROS for n in (0, 48)) if a == "attack" else 0
    R = rot("x", {"idle": 6 + 3 * s(w), "move": 3, "attack": 27}[a])
    if a == "attack":                                              # apunta por arriba del hombro izquierdo, no por la nuca del que va adelante
        p["torre"] = (rot("z", 25 + 2 * s(w)), (0, 0, 0))
    p["canon"] = (R, tuple(R @ V([0, -1.0 * g, 0])))
    p["mula"] = (rot("x", .8 * s(w)), (0, 0, .03 * s(2 * w))) if a == "move" else (I3, (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
