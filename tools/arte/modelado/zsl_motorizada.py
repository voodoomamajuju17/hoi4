"""Motorizado de Nueva Seleucia, el Carro Falcado: "En Gaugamela no alcanzaron. Ahora doblan solos." Un camión de asalto para la estepa, de ruedas sueltas y brazos
largos, con la caja de la tropa cerrada y curva como la baranda de un carro de guerra. En los cubos giran las hoces: cortan alambre, minas de cable y drones de suelo."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.8, 1.25, 3.75
EJES = [7.1, -3.7, -7.9]
_c = ((2.3, 2.9), (2.95, 3.9), (2.95, 6.1), (2.5, 7.9), (2.05, 8.25))
CAB = [(11.2, ((1.1, 2.7), (1.5, 2.95), (1.5, 3.3), (1.25, 3.55), (1.05, 3.65))), (9.6, ((1.7, 2.2), (2.1, 2.8), (2.1, 3.7), (1.85, 4.15), (1.6, 4.3))), (5.3, ((1.8, 2.0), (2.25, 2.7), (2.25, 4.1), (2.0, 4.75), (1.75, 4.95))),
       (3.1, ((1.8, 2.0), (2.4, 2.7), (2.4, 4.4), (2.05, 6.5), (1.75, 6.75))), (1.5, ((1.8, 2.0), (2.4, 2.7), (2.4, 4.4), (2.05, 6.7), (1.75, 6.95)))]
CAJ = [(1.1, ((2.2, 3.3), (2.75, 4.1), (2.75, 6.0), (2.3, 7.5), (1.9, 7.8))), (-.3, _c), (-3.0, _c), (-5.6, ((2.3, 2.9), (2.95, 3.9), (2.95, 5.8), (2.5, 7.3), (2.05, 7.6))), (-8.0, ((2.3, 2.9), (2.95, 3.9), (2.95, 5.3), (2.5, 6.4), (2.05, 6.7))), (-9.8, ((2.1, 3.2), (2.7, 4.0), (2.7, 4.9), (2.3, 5.6), (1.9, 5.8)))]
ARMA = (0, -1.6, 8.4)
FLAG = (-2.2, -8.6, 12.0)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, CAB, ["arena2", ("arena", "arena", "violeta", "arena2"), "arena2", "arena"], ("arena", "arena", None, "arena2"))
    # parabrisas en dos paños blindados
    a, b = pt(2, 5), pt(3, 5); n = unir(np.cross(b - a, X))
    f = lambda u, v, k=.05: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n * k
    o.chapa([f(0.02, .02), f(.02, .98), f(.98, .98), f(.98, .02)], "arena2", e=.12, junta=0, ch=.04); o.chapa([f(.1, .3, .18), f(.1, .82, .18), f(.88, .82, .18), f(.88, .3, .18)], "vidrio", e=.04, junta=0, ch=.01)
    lamina(o, [f(0, .97, .1), f(1.05, .97, .1), f(1.05, .97, .1) + V([0, .9, .2]), f(0, .97, .1) + V([0, .9, .2])], V([0, -.2, 1]), "bronce", e=.08)
    w = Pared((2.4, 0, 4.4), (2.05, 0, 6.5)); ventanilla(o, w, 2.35, .5, 1.15, 1.1)
    # la caja de la tropa
    q = carroceria(o, CAJ, ["arena2", ("arena2", "arena", "arena", "arena", "arena2"), ("arena2", "arena", "arena", "arena", "arena2"), "arena2"], ("arena2", "arena", "arena", "arena", "arena2"))
    o.tubo([V([2.35, 1.35, 3.6]), V([2.75, 1.35, 5.0]), V([2.6, 1.2, 6.9]), q(1, 4) + V([.12, .2, .22]), q(2, 4) + V([.12, 0, .22]), q(3, 4) + V([.12, 0, .2]), q(4, 4) + V([.12, 0, .2]), q(5, 4) + V([.1, -.3, .1]), V([2.45, -10.7, 5.1]), V([2.4, -10.9, 4.6]), V([2.4, -10.5, 4.35])], .15, "bronce", 8)
    for y in (-.3, -3.0, -5.6, -8.0):
        i = [-.3, -3.0, -5.6, -8.0].index(y) + 1; o.tubo([q(i, 4) + V([-.1, 0, .05]), q(i, 4) + V([.12, 0, .2])], .1, "bronce", 6)
    w = Pared((2.95, 0, 3.9), (2.95, 0, 6.0))
    o.caja((3.02, -3.6, 4.05), (.16, 8.4, .5), "violeta", b=.03); meandro(o, (3.12, -3.6, 4.05), Y, Z, 8.0, .34)
    sello(o, w(-1.65, .62, .02), Y, Z, 2.1, 1.35, .6)
    for y in (-3.9, -5.0, -6.1):                                       # bocas de fuego: persianas cerradas y el caño que asoma
        w.placa(o, y, .62, .8, .62, "arena2", e=.1, corte=.1); o.caja((3.1, y, 5.2), (.1, .5, .16), "hueco"); o.cil((3.3, y, 5.2), .06, .5, "tubo", "x", 7)
    # alforjas de campaña
    for y in (-7.4, -8.7):
        o.caja((3.1, y, 4.75), (.5, 1.1, 1.0), "lona", b=.14); [o.caja((3.12, y + d, 4.75), (.54, .1, 1.05), "cuero", b=.02) for d in (-.28, .28)]
    # guardabarros sueltos y brazos de suspensión
    for y in EJES:
        guardabarro(o, y, RR + .15, RR, 2.7, 4.5, m="arena", t=.1, canto="bronce")
        for d in (-1.0, 1.0):
            o.tubo([(1.5, y + d, 2.5), (3.1, y + d * .25, RR + .15)], .13, "acero", 6); o.tubo([(1.5, y + d, 1.7), (3.1, y + d * .25, RR - .3)], .13, "acero", 6)
        o.tubo([(2.1, y + .5, 3.6), (2.95, y + .3, RR)], .2, "bronce", 8); o.tubo([(2.35, y + .44, 3.05), (2.95, y + .3, RR)], .12, "tubo", 7)
    # faros, estribo, bidones, espejo
    o.caja((1.75, 10.25, 3.35), (.6, .7, .55), "arena2", b=.08); o.cil((1.75, 10.64, 3.36), .2, .08, "luz", "y", 10)
    o.caja((2.65, 2.0, 2.3), (.8, 2.9, .12), "acero", b=.02); o.tubo([(2.3, 3.6, 5.6), (3.1, 4.1, 5.9), (3.1, 4.1, 5.2)], .05, "acero", 5); o.caja((3.1, 4.1, 5.4), (.4, .1, .8), "arena2", b=.04)
    for y in (.6, 1.45):
        o.caja((2.75, y, 3.3), (.5, .7, 1.2), "violeta", b=.08); o.caja((2.75, y, 3.95), (.2, .4, .14), "acero", b=.02)
    o.caja((2.0, -9.95, 5.0), (.4, .14, .5), "rojo", b=.03)


def medio(o):
    o.en("medio", "hull")
    o.caja((0, -.4, 2.2), (3.0, 20.0, .9), "negro2", b=.12)
    for y in EJES:
        o.caja((0, y, 2.0), (2.6, 1.5, 1.0), "negro2", b=.12)
    # yugo: la defensa del frente, con el timón de un carro
    o.tubo([(-2.1, 10.9, 2.3), (-1.9, 11.7, 2.7), (0, 12.1, 2.95), (1.9, 11.7, 2.7), (2.1, 10.9, 2.3)], .17, "bronce", 8); o.tubo([(-1.5, 11.0, 3.5), (0, 12.0, 3.75), (1.5, 11.0, 3.5)], .12, "bronce", 7)
    for x in (-1.0, 0, 1.0):
        o.tubo([(x, 11.95 - .12 * abs(x), 2.85), (x, 11.85 - .35 * abs(x), 3.7)], .09, "acero", 6)
    o.caja((0, 11.1, 2.5), (1.7, .8, .7), "acero", b=.08); o.cil((0, 11.55, 2.5), .26, 1.2, "tubo", "x", 10)
    a, b = V([0, 9.6, 4.3]), V([0, 5.3, 4.95]); u = unir(b - a); c = (a + b) / 2 + unir(np.cross(b - a, X)) * .12; sello(o, c, -X, u, 2.7, 2.2, .85)
    for s in (1, -1):
        for k in range(4):
            o.caja((s * 1.15, 6.1 + .28 * k, 4.93 - .042 * k), (.7, .12, .1), "hueco")
    # techo: aro del arma, escotilla, lonas y rueda de auxilio
    o.cil((0, ARMA[1], 8.32), 1.25, .22, "bronce", "z", 20, b=.04)
    for s in (1, -1):
        for k in range(3):
            o.cil((0, 0, 0), .14, .6, "acero", "y", 8, r=rot("z", -s * 38) @ rot("x", 34), t=(s * 1.75, .55 - .42 * k, 8.35))
    a, b = V([0, -3.0, 8.25]), V([0, -5.6, 7.6]); u = unir(b - a); n = unir(np.cross(b - a, X)); placa(o, (a + b) / 2 + n * .1, -X, u, 2.0, 1.8, "arena2", e=.14, corte=.2); o.caja(tuple((a + b) / 2 + n * .28), (.9, .12, .12), "acero")
    o.caja((0, -6.9, 7.45), (3.0, 1.5, .6), "lona", b=.2, r=I3); [o.caja((x, -6.9, 7.47), (.14, 1.56, .64), "cuero", b=.03) for x in (-.9, .9)]
    placa(o, (0, -9.86, 4.3), X, Z, 3.6, 2.2, "arena", e=.14, corte=.25)
    o.mover(mat(rot("z", 90), (0, -10.35, 4.55))); o.torno((0, 0, 0), [(.8, -.4), (1.35, -.5), (1.5, -.3), (1.5, .3), (1.35, .5), (.8, .4)], "goma", "x", 18, tapas=False); o.cil((0, 0, 0), .85, .6, "arena2", "x", 14, b=.08); o.cil((-.34, 0, 0), .3, .12, "bronce", "x", 9); o.volver()
    peligro(o, (0, -9.95, 3.0), X, Z, 3.4, .3)
    antena(o, 1.9, -6.2, 7.35, 4.4, "acero", "arena2"); antena(o, -1.5, 2.2, 6.9, 3.2, "acero", "arena2")


def hoces(o):
    """Tres hojas curvas por cubo, con el filo limpio. Origen en el centro de la rueda, hacia +X."""
    o.en("hoz", "eje")
    o.torno((0, 0, 0), [(.62, .55), (.55, .75), (.36, 1.0), (.3, 1.6), (.12, 1.85), (.02, 1.95)], "bronce", "x", 12, tapas=False)
    for g in (0, 120, 240):
        o.mover(mat(rot("x", g)))
        T = np.linspace(0, 1, 5)
        E = [V([.82 + 1.25 * t, 0, .3 + 1.15 * math.sin(1.45 * t)]) for t in T]; D = [V([1.12 + .95 * t, 0, .26 + .92 * math.sin(1.4 * t)]) for t in T]; D[-1] = E[-1] + V([.02, 0, -.03])
        for i in range(4):
            for s in (1, -1):
                q = [E[i] + V([0, .0, 0]), E[i + 1], D[i + 1] + V([0, .06 * s, 0]), D[i] + V([0, .06 * s, 0])]
                n = np.cross(q[1] - q[0], q[2] - q[0]); o.malla(q, [(0, 1, 2, 3) if n[1] * s > 0 else (3, 2, 1, 0)], "plata")
            q = [D[i] + V([0, -.06, 0]), D[i + 1] + V([0, -.06, 0]), D[i + 1] + V([0, .06, 0]), D[i] + V([0, .06, 0])]
            n = np.cross(q[1] - q[0], q[2] - q[0]); o.malla(q, [(0, 1, 2, 3) if n[2] < 0 else (3, 2, 1, 0)], "acero")
        o.volver()
    o.copias["hoz"] = lugares(EJES, RX, RR)


def construir():
    o = Obra()
    casco(o); medio(o); hoces(o); ruedas(o, EJES, RX, RR, RW)
    montaje(o, dos=True); o.copias["arma"] = [(mat(None, ARMA), igual)]
    pabellon(o, FLAG, 5.4); o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 30, 3)) + tuple(range(40, 58, 3))
DISPAROS = tuple((c, "muzzle_arma") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 3)), "arma": ("hull", ARMA), "muzzle_arma": ("arma", tuple(V(ARMA) + V([0, 3.9, 1.05]))), "bandera": ("hull", FLAG)}
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.3, tiros=(), empuje=0)
    if a == "attack":
        g = 34 * suave(f, 0, 9) - 62 * suave(f, 30, 39) + 28 * suave(f, 60, 71); R = rot("z", g)
        p["arma"] = (R, tuple(R @ V([0, rafaga(f, TIROS), 0])))
    else:
        p["arma"] = (rot("z", 16 * math.sin(w)) if a == "idle" else I3, (0, 0, 0))
    rodar(p, a, t, w, 3); flamear(p, w)
    return p
