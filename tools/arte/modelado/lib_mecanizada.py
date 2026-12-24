"""Mecanizado del Liberculto, el Tranvía: el coche en el que Lev Rand empezó a predicar, vuelto transporte blindado. Caja alta de tranvía de Kiev con su faro
único, cuatro orugas sueltas, bocas de fuego ojivales con ametralladoras pesadas, una torre con dos rotativas y el púlpito del predicador en el techo."""
from lib_estilo import *
from naval import numero

OR = Oruga(1.32, 6, 5, 2.0)
E = {f"{l}{i}": S @ mat(None, (2.95, y, 0)) for i, y in enumerate((5.6, -5.9)) for l, S in (("D", np.eye(4)), ("I", ESX))}
_m = ((3.6, 2.95), (4.1, 3.8), (4.0, 5.2), (3.35, 7.1), (2.7, 7.7))
SEC = [(10.7, ((1.5, 3.0), (1.95, 3.6), (1.95, 4.75), (1.6, 5.15), (1.3, 5.35))), (9.4, ((3.0, 2.95), (3.6, 3.7), (3.55, 5.0), (3.0, 5.7), (2.5, 5.95))),
       (7.3, _m), (3.7, _m), (.4, _m), (-2.9, _m), (-5.4, _m), (-8.6, _m), (-10.5, ((3.4, 3.2), (3.8, 3.9), (3.7, 5.2), (3.1, 6.8), (2.5, 7.3)))]
TECHO = 7.82
TOR = (0, 3.1, TECHO)
GUN = (2.55, .5, 1.12)                                              # muñón de cada rotativa, desde el centro de la torre
PUL = (0, -2.9, TECHO)
PAN = (0, -6.6, TECHO)
BOCAS = [(5.5, -48), (2.05, -72), (-1.25, -98)]                     # bocas de fuego de cada costado: y, hacia dónde apunta la ametralladora
PROA = (2.75, 9.95, 4.3)
ALT = 1.75
FLAG = (2.35, -9.6, 12.6)


def pt(i, j):
    y, P = SEC[i]
    if j == 0:
        return V([0, y, P[0][1]], dtype=float)
    if j == 6:
        return V([0, y, P[4][1]], dtype=float)
    return V([P[j - 1][0], y, P[j - 1][1]], dtype=float)


C, D = pt(3, 3), pt(3, 4)
ARR = unir(D - C)                                                  # hacia arriba, sobre la chapa de las ventanas
NOR = unir(np.cross(Y, ARR))


def pared(y, v, k=.12):
    """Punto de la chapa de las ventanas: v de 0 (cintura) a 1 (hombro)."""
    p = C + (D - C) * v + NOR * k
    return V([p[0], y, p[2]])


def caja(o):
    o.en("casco", "hull")
    n = len(SEC)
    o.loft([[pt(i, j) for j in range(7)] for i in range(n)], "negro2")
    M = [("ambar",) * 8, ("ambar",) * 8, ("negro_m", "negro_m", "negro_m", "negro_m", "negro_m", "violeta", "negro_m", "negro_m"), ("violeta", "violeta", "negro_m", "negro_m", "negro_m", "violeta", "negro_m", "negro_m")]
    M[0] = ("negro_m",) * 8
    for i in range(n - 1):
        for j in range(1, 5):
            o.chapa([pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1)], M[j - 1][i], e=.12, ch=.04, junta=.025)
        p, q = pt(i, 5), pt(i + 1, 5)
        o.chapa([(.02, p[1], p[2]), (.02, q[1], q[2]), q, p], "negro_m", e=.12, ch=.04, junta=.025)
    # filetes: neón en el hombro y bronce en la cintura, como la librea de un tranvía
    o.tubo([pt(i, 4) + V([.13, 0, .1]) for i in (1, 2, 7, 8)], .055, "neon", 5)
    o.tubo([pt(i, 3) + V([.13, .0, 0]) for i in (0, 1, 2, 7, 8)], .06, "bronce", 5)
    peligro(o, pt(2, 1) * [1, 0, 1] + V([.37, -.65, .42]), Y, unir(pt(2, 2) - pt(2, 1)), 15.6, .4, g=.05)
    # bocas de fuego ojivales
    for y, g in BOCAS:
        ventanal(o, pared(y, .08), Y, ARR, 1.7, 1.86, "hueco", "ambar", e=.12)
        c = pared(y, .5, .1)
        o.torno((0, 0, 0), [(.5, -.1), (.5, .14), (.34, .34), (.16, .4)], "acero", "x", 12, t=tuple(c))
    ventanal(o, pared(-7.4, .1), Y, ARR, 1.15, 1.6, "vidrio", "bronce", e=.12)
    # blindaje agregado: placas abulonadas sobre la cintura
    u = unir(pt(2, 3) - pt(2, 2))
    for y, L in ((5.5, 2.5), (2.05, 2.5), (-1.25, 2.5), (-7.2, 2.2)):
        a = pt(2, 2) * [1, 0, 1] + Y * y + X * .12
        b = [a + Y * d + u * h for d, h in ((-L / 2, .16), (L / 2, .16), (L / 2, .92), (L / 2 - .3, 1.24), (-L / 2 + .3, 1.24), (-L / 2, .92))]
        o.chapa(b, "negro_m", e=.13, junta=0, ch=.04)
        for d, h in ((-L / 2 + .18, .3), (L / 2 - .18, .3), (L / 2 - .3, 1.08), (-L / 2 + .3, 1.08)):
            o.bulon(a + Y * d + u * h + X * .13, (1, 0, 0), "acero", .08, .06)
    for y in (3.75, .4, -2.75, 7.0):
        contrato(o, pared(y, .97, .16), .74, 1.75 if y != .4 else 2.15, NOR, arr=ARR)
    # puerta de los fieles, ojival, con estribo y vidrio
    y = -5.0
    ventanal(o, pared(y, -.02), Y, ARR, 2.1, 2.05, "violeta", "bronce", e=.14); ventanal(o, pared(y, .28, .3), Y, ARR, .8, .95, "vidrio", "negro2", e=.05)
    o.caja((4.35, y, 2.75), (.9, 2.3, .14), "acero", b=.03); o.caja((4.2, y, 3.35), (.5, 2.1, .14), "acero", b=.03); peligro(o, (4.81, y, 2.75), Y, Z, 2.2, .13)
    for s in (1, -1):
        o.tubo([pared(y + s * 1.2, .0, .3), pared(y + s * 1.2, .7, .3)], .05, "bronce", 5)
    # parabrisas partido con persianas blindadas, neón en la frente
    a, b = pt(1, 5), pt(2, 5)
    n_ = unir(np.cross(b - a, X))
    f = lambda u, v, k: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n_ * k
    lamina(o, [f(.05, .1, .13), f(.93, .1, .13), f(.93, .72, .13), f(.05, .72, .13)], n_, "negro2", e=.07); o.chapa([f(.1, .16, .2), f(.1, .66, .2), f(.88, .66, .2), f(.88, .16, .2)], "vidrio", e=.03, junta=0, ch=.01)
    o.caja((0, 0, 0), (.12, .1, 1.5), "negro2", r=rot("x", 50), t=tuple(f(.5, .41, .28)))
    o.tubo([f(0, .86, .2), f(.95, .86, .2)], .08, "neon", 6)
    # faro chico, espejo y paragolpes de tranvía
    o.caja((1.75, 10.78, 3.35), (.5, .16, .2), "neon", b=.03)
    o.losa([(9.2, 1.7), (11.0, 1.7), (11.35, 2.2), (11.0, 2.95), (9.2, 2.95)], 0, 2.0, "negro_m", ch=.06); o.losa([(8.6, 1.9), (10.6, 1.9), (10.9, 2.3), (10.5, 2.9), (8.6, 2.9)], 2.0, 3.0, "negro_m", ch=.2)
    for x in (.45, 1.3):
        o.caja((x, 11.42, 2.0), (.24, .5, .3), "ambar", b=.04)
    o.tubo([(3.5, 8.6, 6.4), (4.2, 9.0, 6.5), (4.3, 9.0, 6.1)], .06, "acero", 5); o.caja((4.35, 8.95, 5.7), (.4, .12, .8), "negro2", b=.04)
    # ametralladora de proa: su bola
    o.torno((0, 0, 0), [(.5, -.35), (.5, .1), (.34, .3), (.16, .36)], "acero", "y", 12, r=rot("z", -12), t=PROA)
    # techo: barandas, rejillas y cajones
    baranda(o, [(2.62, .2, TECHO), (2.62, -8.4, TECHO)], m="acero", h=.6, paso=1.7, dos=False)
    o.caja((1.75, -.3, TECHO + .22), (1.3, 1.0, .44), "caja_m", b=.05); o.caja((1.6, -5.2, TECHO + .2), (1.4, 1.2, .4), "negro2", b=.05)
    for k in range(5):
        o.caja((1.6, -5.65 + .22 * k, TECHO + .43), (1.2, .08, .05), "acero")
    # popa: portón ojival, luces
    a, b = V([0, -10.62, 3.35]), Z
    o.caja((3.0, -10.6, 3.7), (.5, .14, .34), "neon"); o.tubo([(2.9, -10.75, 4.3), (3.0, -10.8, 6.4)], .06, "acero", 5)
    for k in range(4):
        o.caja((2.95, -10.78, 4.5 + .55 * k), (.6, .08, .08), "acero")


def centro(o):
    """Lo que va en el eje: no se espeja."""
    o.en("centro", "hull")
    o.caja((0, -.4, 2.1), (3.4, 18.4, 1.8), "negro2", b=.15)
    for n, P in E.items():
        x, y = P[0, 3], P[1, 3]
        o.cil((x * .55, y, OR.zc), .5, 1.6, "acero", "x", 10); o.caja((x, y, 2.98), (1.6, 3.4, .2), "negro2")
    # proa: el sol de la bandera con el faro único del tranvía en el centro
    F = [(-1.45, 3.12), (1.45, 3.12), (1.85, 3.62), (1.85, 4.72), (1.52, 5.06), (-1.52, 5.06), (-1.85, 4.72), (-1.85, 3.62)]
    q = lambda u, v, k=0.: V([-u, 10.74 + k, v])
    o.chapa([(-u, 10.7, v) for u, v in F], "negro_m", e=.08, junta=0, ch=.03)
    rayos(o, lambda u, v, k=0.: q(u, v, .06), [(u * .96, 4.1 + (v - 4.1) * .94) for u, v in F], (0, 4.1), 18, .74)
    o.torno((0, 10.76, 4.1), [(.82, 0), (.82, .2), (.7, .34), (.58, .3), (.56, .12)], "bronce", "y", 20, tapas=False); o.cil((0, 10.84, 4.1), .58, .12, "luz", "y", 18)
    o.torno((0, 10.76, 4.1), [(.94, .02), (.94, .07), (.84, .07)], "neon", "y", 20, tapas=False)
    peligro(o, (0, 11.2, 2.6), -X, unir(V([0, -.35, .75])), 3.6, .34, g=.12)
    # cartel de línea sobre el parabrisas
    o.caja((0, 7.15, 8.2), (2.3, .5, .85), "negro2", b=.06); numero(o, (.52, 7.41, 7.93), -X, Z, "33", .55, m="amb_p", g=.02)
    # portón de popa con el emblema
    a = V([0, -10.6, 3.3])
    ventanal(o, a, X, Z, 4.6, 3.7, "negro_m", "ambar", e=.14, hz=.45); o.caja((0, -10.82, 4.9), (.07, .06, 3.0), "hueco")
    emblema(o, plano_q((0, -10.78, 4.75), X, Z, .03), 1.05); peligro(o, (0, -10.7, 2.95), X, Z, 5.6, .36)
    for s in (1, -1):
        o.caja((s * 1.35, -10.85, 3.75), (.5, .12, .12), "acero")
    # torno, sogas y tacos a popa; drones en la rampa de lanzamiento
    o.caja((-1.35, -8.9, TECHO + .3), (2.2, 2.0, .3), "negro2", b=.05); peligro(o, (-1.35, -9.92, TECHO + .32), X, Z, 2.0, .22)
    antena(o, -2.3, .6, TECHO, 4.6, "acero", "negro2")
    o.cil((FLAG[0], FLAG[1], 10.0), .07, 5.4, "acero", "z", 7); o.torno(FLAG, [(.12, 0), (.16, .16), (.02, .5)], "bronce", "z", 7)
    o.cil((0, TOR[1], TECHO), 2.2, .34, "acero", "z", 24, b=.05)
    dron(o, "dron", "hull", 1.0, "dron", "hull")


def pulpito(o):
    """Origen en el techo. Antepecho ojival, predicador, aureola de rayos y el arco con la campana."""
    o.en("pulpito", "hull")
    R = 1.55
    for k in range(8):
        if k == 6:
            continue
        r = rot("z", 45 * k)
        w = 2 * R * math.tan(math.pi / 8)
        o.caja((0, R, .72), (w * 1.03, .16, 1.44), "negro_m", b=.03, r=r); o.caja((0, R, 1.5), (w * 1.16, .3, .14), "ambar", b=.03, r=r)
        q = plano_q(r @ V([0, R + .08, .16]), r @ -X, Z, 0)
        ventanal(o, r @ V([0, R + .08, .18]), r @ -X, Z, .78, 1.12, "violeta" if k % 2 else "ambar", "bronce", e=.05)
    # facistol con el Evangelio
    o.cil((0, 1.35, 1.7), .1, .7, "bronce", "z", 7); o.caja((0, 1.45, 2.1), (1.2, .7, .1), "negro2", r=None); o.caja((0, 1.42, 2.2), (.9, .6, .1), "papel", b=.02)
    contrato(o, (0, 1.82, 2.12), .8, 1.9, Y)
    # arco y aureola
    y, W, z0, H = -1.45, 2.1, 1.6, 4.0
    P = [(W, 0), (W, z0), *[(x, z0 + z) for x, z in ojiva(W, H, 8)[1:]]]
    for s in (1, -1):
        o.tubo([(s * x, y, z) for x, z in P], .15, "negro2", 7); o.tubo([(s * x * .92, y + .08, z - (.18 if x < W else 0)) for x, z in P[1:]], .05, "neon", 5)
        o.tubo([(s * W, y, z0), (s * 1.9, y - 1.7, 0)], .09, "negro2", 5)
        bocina(o, (s * (W + .12), y + .1, 1.35), (s * .5, 1, 0), .95); bocina(o, (s * (W - .1), y + .1, 2.75), (s * .3, 1, .1), .8)
    c = V([0, y + .12, 2.72])
    for k in range(20):
        t = 2 * math.pi * k / 20
        u, w = V([math.cos(t), 0, math.sin(t)]), V([-math.sin(t), 0, math.cos(t)])
        L = 1.42 if k % 2 else 1.12
        lamina(o, [c + u * .74 - w * .05, c + u * .74 + w * .05, c + u * L + w * .13, c + u * L - w * .13], Y, "bronce" if k % 2 else "ambar", e=.05, dorso="bronce", ch=.01)
    o.torno(tuple(c), [(.8, -.04), (.8, .08), (.7, .08), (.7, -.04)], "bronce", "y", 22, cerrado=True); o.torno(tuple(c), [(.7, .03), (.66, .06), (.62, .03)], "neon", "y", 22, tapas=False)
    o.en("predica", "predica")
    creyente(o, "predicador", ((.95, .95, 5.1), (-.55, 1.05, 3.6)), piernas=False, p=(0, 0, 0))
    o.caja((1.0, 1.0, 5.32), (.1, .1, .5), "bronce"); o.caja((1.0, 1.0, 5.42), (.34, .1, .1), "bronce")
    o.copias["pulpito"] = [(mat(None, PUL), igual)]
    o.copias["predica"] = [(mat(None, (PUL[0], PUL[1] - .1, PUL[2] - ALT)), igual)]


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    S = [(3.0, .7, .95, .6, .3, .62, .95), (2.0, 1.35, 1.6, 1.15, .3, .8, 1.55), (-1.2, 1.6, 1.85, 1.3, .3, .8, 1.75), (-2.3, 1.2, 1.35, .95, .35, .8, 1.5)]
    p = coraza(o, S, "negro2", ["ambar", "negro_m", "violeta"], ["negro_m", "negro_m", "negro_m"], e=.1, ch=.035, junta=.02)
    o.tubo([p(0, 2) + V([.1, .1, .04]), p(1, 2) + V([.15, 0, .04]), p(2, 2) + V([.14, 0, .04])], .05, "neon", 5)
    o.caja((2.0, .45, .95), (1.0, 1.1, .7), "acero", b=.08)
    o.caja((1.15, -2.55, .95), (1.1, .9, .9), "caja_m", b=.08); o.caja((1.15, -2.55, 1.42), (1.14, .2, .06), "ambar")
    bocina(o, (.75, 1.2, 1.95), (.1, 1, .1), .7)
    espejar(o, k0)
    # el sol en el techo de la torre, y el ojo que apunta
    a, b = p(2, 4), p(1, 4)
    q = plano_q(a, -X, unir(a - b), .115)
    L = float(np.linalg.norm(b - a))
    G = [(-1.22, -.06), (1.22, -.06), (1.08, -L + .06), (-1.08, -L + .06)]
    rayos(o, q, G[::-1], (0, -L / 2), 20, .8); emblema(o, lambda u, v, k=0.: q(u, v - L / 2, k), .98)
    o.cil((0, -1.75, 1.85), .5, .5, "acero", "z", 12, b=.06); o.caja((0, -1.75, 2.35), (.8, .8, .7), "negro_m", b=.1); o.caja((0, -1.33, 2.38), (.56, .06, .3), "vidrio"); o.caja((0, -1.32, 2.6), (.6, .06, .07), "neon")
    o.copias["torre"] = [(mat(None, TOR), igual)]
    # rotativas: dos, giran al revés una de otra
    M = mat(None, V(TOR) + V(GUN))
    MI = mat(None, (TOR[0] - GUN[0], TOR[1] + GUN[1], TOR[2] + GUN[2]))
    rotativa(o, "canon", "canon", "rotor", "rotor", L=5.6, R=.46, r=.14)
    cinta(o, [(.75, -.35, .1), (.7, -1.2, .35), (.1, -2.3, .35), (-.75, -3.0, .1)], .17)
    o.en("canon", "canon")
    lamina(o, [(-.7, 1.2, -.85), (.95, .9, -.85), (.95, .9, .5), (.5, 1.0, 1.05), (-.7, 1.2, 1.05)], Y, "negro_m", e=.1); lamina(o, [(.95, .9, -.85), (.95, -.8, -.7), (.95, -.8, .5), (.95, .9, .5)], X, "ambar", e=.08)
    o.copias["canon"] = [(M, igual), (MI @ ESX, igual)]
    o.copias["rotor"] = [(M, suf("D")), (MI, suf("I"))]


def armas():
    """Las seis de los costados y las dos de proa: nombre -> matriz."""
    R = {}
    for i, (y, g) in enumerate(BOCAS):
        M = mat(rot("z", g), pared(y, .5, .35))
        R[f"D{i}"], R[f"I{i}"] = M, ESX @ M
    M = mat(rot("z", -12), V(PROA) + V([.03, .2, 0]))
    R["DP"], R["IP"] = M, ESX @ M
    return R


ARM = armas()
LB = 2.5


def bajos(o):
    pesada(o, "arma", "arma", L=LB, r=.125, caja=0)
    o.copias["arma"] = [(M, suf(n)) for n, M in ARM.items()]
    # orugas sueltas, con faldón
    OR.modelar(o); OR.apoyos(o, "carro", "carro", n=4, cubo="bronce", r=.42)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        OR.rueda(o, "carro", h, y, 1.05, m="acero", cubo="ambar")
    o.en("carro", "carro")
    L = OR.recta / 2
    o.losa([(-L - .1, 1.35), (L + .1, 1.35), (L + .75, 2.1), (L + .3, 2.62), (-L - .3, 2.62), (-L - .75, 2.1)], .98, 1.12, "negro_m", ch=.04)
    o.losa([(-.9, 1.55), (.9, 1.55), (.5, 2.4), (-.5, 2.4)], 1.12, 1.2, "ambar", ch=.03); o.cil((1.18, 0, 1.95), .24, .16, "acero", "x", 8, b=.03)
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)


def pantografo(o):
    """Origen en la base: brazos en rombo y arco de contacto; hoy hace de antena, y en Kiev todavía carga las baterías."""
    o.en("centro", "hull")
    o.mover(mat(None, PAN))
    o.caja((0, 0, .16), (2.4, 1.8, .22), "acero", b=.04)
    for x in (.95, -.95):
        for y in (.7, -.7):
            o.cil((x, y, .02), .14, .5, "papel", "z", 8)
    o.volver()
    o.en("panto", "panto")
    for s in (1, -1):
        o.tubo([(s * .9, .5, .3), (s * .75, -1.6, 1.7), (s * .55, .3, 3.4)], .07, "ambar", 5); o.tubo([(s * .9, -.4, .3), (s * .75, 1.7, 1.7), (s * .55, -.1, 3.4)], .07, "ambar", 5)
    for y in (-1.6, 1.7):
        o.tubo([(-.78, y, 1.7), (.78, y, 1.7)], .06, "acero", 5)
    for y in (-.2, .4):
        o.tubo([(-1.9, y, 3.2), (-1.5, y, 3.5), (1.5, y, 3.5), (1.9, y, 3.2)], .06, "acero", 5)
    o.tubo([(-1.3, .1, 3.56), (1.3, .1, 3.56)], .05, "neon", 5)
    o.copias["panto"] = [(mat(None, PAN), igual)]


CAMP = (0, PUL[1] - 1.45, PUL[2] + 1.6 + 4.0 - .35)


def construir():
    o = Obra()
    caja(o); centro(o); torre(o); pulpito(o); pantografo(o); bajos(o)
    campana(o, e=.95); o.copias["campana"] = [(mat(None, CAMP), igual)]
    estandarte(o, "bandera", "bandera", 3.4, 2.2); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["dron"] = [(mat(None, (-1.35, -8.9, TECHO + 1.15)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
DISPAROS = tuple((c, f"muzzle_{'DI'[i % 2]}") for i, c in enumerate(range(3, 43, 2))) + tuple((c, f"boca_{n}") for i, n in enumerate(ARM) for c in range(5 + 3 * i % 8, 43, 8))
ANIMS = CUADROS_T


def huesos():
    t = V(TOR)
    g = t + V([0, GUN[1], GUN[2]])
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TOR), "canon": ("torre", tuple(g)), "campana": ("hull", CAMP), "bandera": ("hull", FLAG), "panto": ("hull", PAN), "predica": ("hull", (PUL[0], PUL[1] - .1, PUL[2] + 1.0))}
    for s, n in ((1, "D"), (-1, "I")):
        c = g + V([s * GUN[0], 0, 0])
        H[f"rotor_{n}"] = ("canon", tuple(c)); H[f"muzzle_{n}"] = ("canon", tuple(c + V([0, 6.1, 0])))
    for n, M in ARM.items():
        H[f"arma_{n}"] = ("hull", tuple(M[:3, 3])); H[f"boca_{n}"] = (f"arma_{n}", tuple((M @ V([0, LB + .3, 0, 1]))[:3]))
    for n, P in E.items():
        OR.huesos(H, n, P)
    return H


def pose(a, f):
    p, t, w = pose_tierra(a, f, [("torre", 11, .5)], .7)
    s = math.sin
    tira = a == "attack"
    p["canon"] = (rot("x", 2.0 * s(w)) if a == "idle" else I3, (0, -.05 * (f % 2) if tira else 0, 0))
    for k, n in enumerate("DI"):
        p[f"rotor_{n}"] = (rot("y", (1 - 2 * k) * 25 * f % 360 if tira else 0), (0, 0, 0))
    for k, n in enumerate(ARM):
        u = ARM[n][:3, 1]
        dis = tira and (f - 5 - 3 * k % 8) % 4 == 0 and 5 <= f <= 42
        gira = 9 * (s(w + k * 1.7) - s(k * 1.7)) if a == "idle" else 0
        p[f"arma_{n}"] = (rot("z", gira), tuple(-.16 * u) if dis else (0, 0, 0))
    p["campana"] = (rot("x", {"idle": 14, "move": 20, "attack": 9}[a] * s((2 if a != "attack" else 3) * w)), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    p["panto"] = (rot("x", 1.2 * s((3 if a == "move" else 1) * w)), (0, 0, 0))
    p["predica"] = (rot("z", {"idle": 14, "move": 5, "attack": 8}[a] * s(w)) @ rot("x", {"idle": 3, "move": 1.5, "attack": 4}[a] * s((3 if a != "move" else 1) * w + .6)), (0, 0, 0))
    if a == "move":
        for k, n in enumerate(E):
            OR.pose(p, n, t, k * 1.57)
    return p
