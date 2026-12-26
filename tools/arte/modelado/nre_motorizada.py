"""Motorizado de la NRE, el Cursus: el correo de las vías imperiales, un ocho por ocho de cabina avanzada que corre calzadas. La caja de la tropa es un módulo blindado aparte: abajo una
arquería de ventanas de medio punto, porque el arco aguanta la onda de una mina mejor que una ventana cuadrada; arriba, el techo de bandas. Se baja por un portal con rampa, atrás. Nadie a la vista."""
from nre_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 19), (0, .2, 4.1), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 10), (0, 0, 4.4), 95), "atras": ((36, -46, 22), (0, 0, 4), 90), "frente": ((-14, 60, 9), (0, .6, 4), 95)}
RR, RW, RX = 1.72, 1.2, 3.45
EJES = [7.7, 3.35, -4.3, -8.4]
ARMA, VEX = V([0, .9, 8.62]), (3.0, -10.1, 11.2)
CAB = [(11.7, ((2.4, 3.3), (3.2, 3.45), (3.4, 3.85), (3.2, 4.4), (2.6, 4.6))), (10.5, ((3.0, 3.55), (3.95, 3.75), (4.1, 4.4), (3.8, 5.2), (3.0, 5.45))), (8.3, ((3.0, 3.8), (3.95, 3.8), (4.15, 4.6), (3.5, 7.35), (2.75, 7.8))), (5.9, ((3.0, 3.8), (3.95, 3.8), (4.15, 4.6), (3.5, 7.55), (2.75, 8.0))), (5.4, ((3.0, 3.8), (3.8, 3.8), (4.0, 4.6), (3.4, 7.4), (2.7, 7.8)))]


def _m(w, z0=3.8, z1=8.3):
    return [(0, z0), (w - .2, z0), (w, z0 + .75), (w - .22, 7.2), (w - 1.25, z1 - .1), (0, z1 + .15)]


MOD = [(5.0, _m(4.15)), (-10.6, _m(4.15)), (-11.1, _m(3.85, 3.95, 8.05))]
Y0, PASO, N = 4.55, 3.0, 5


def casco(o):
    o.en("casco", "hull")
    A = carroceria(o, CAB, ["negro2", ["arena_o", "arena_o", "arena_o", None], ["arena", "arena", "arena", "arena_o"], [None, None, "arena_o", None]], ["arena", None, "arena_o", None], e=.1, ch=.035, junta=.018); f = lambda i, j, k=.1: Cara.entre(o, A(i + 1, j), A(i, j), A(i, j + 1), A(i + 1, j + 1), k)
    # puerta y ventanilla de la cabina
    F = f(2, 3); F.panel(0, -.1, 2.05, 2.5, "arena", .22, .05); F.ventana(0, .62, 1.45, .85, .16, "arena_o"); F.manija(.55, -.45, .45); F.cierre(-.6, -.7, .06)
    F = f(1, 3); F.panel(-.2, -.15, 1.2, 1.1, "arena_o", .2); o.caja((3.75, 6.9, 3.35), (.7, 1.5, .1), "grafito", b=.03)
    # espejo, faros, gancho y goma
    o.tubo([(3.7, 8.6, 6.4), (4.65, 9.2, 6.7), (4.65, 9.2, 6.2)], .05, "grafito", 5); o.caja((4.68, 9.2, 6.35), (.42, .1, .95), "arena_o", b=.04); o.caja((4.68, 9.14, 6.35), (.34, .02, .82), "vidrio")
    F = Cara(o, (2.6, 11.76, 3.9), -X, Z); F.caja(0, 0, 1.1, .62, .14, "grafito", 0, .04); [F.cil(d, 0, .2, .1, "luz", .12, 12) for d in (-.24, .24)]; ancla_remolque(o, (1.7, 11.75, 2.75))
    lanzahumo(o, (2.7, 7.6, 8.0), -40, 3, False, .8)
    # módulo: zócalo de chapas curvas, y los cajones del medio
    for a, b, m in ((4.9, 1.9, "arena"), (1.9, -2.0, "arena2"), (-2.0, -5.9, "arena"), (-5.9, -10.55, "arena2")):
        chapa_curva(o, 4.17, a - .04, b + .04, 3.62, 4.5, m, panza=.07, caida=-.12)
    o.caja((3.3, -.5, 2.85), (1.3, 3.5, 1.5), "arena_o", b=.12); F = Cara(o, (3.95, -.5, 2.85), Y, Z); [F.panel(u, 0, 1.5, 1.15, "arena_o", .16) for u in (.85, -.85)]; [F.cierre(u, .25, .125) for u in (.85, -.85)]; [F.manija(u, -.2, .5) for u in (.85, -.85)]
    suspension(o, EJES, RX, RR, 2.9, 1.5); barreros(o, [EJES[0] + .1], RR, 2.8, 4.0, 3.8, "goma"); barreros(o, EJES[3:], RR, 2.8, 4.0, 3.8, "goma")
    F = Cara(o, (3.05, -11.16, 5.2), X, Z); F.caja(0, 1.2, .3, .5, .1, "roja", 0, .03); F.caja(0, .65, .3, .3, .1, "ambar", 0, .03); o.caja((3.4, -10.9, 3.1), (1.25, .06, 1.1), "goma")


def medio(o):
    o.en("medio", "hull"); P = Piel(o, MOD, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0)
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (.9, z0), (2.3, 2.9), (2.75, 3.95), (-2.75, 3.95), (-2.3, 2.9), (-.9, z0), (0, z0))] for y, z0 in ((11.0, 2.8), (9.6, 1.9), (-9.8, 1.9), (-10.9, 2.6))], "negro2"); o.caja((0, 5.2, 5.6), (5.8, .8, 3.8), "negro2", b=.05)
    for y in EJES:
        o.cil((0, y, RR), .17, 6.0, "grafito", "x", 8); o.cil((0, y, RR + .1), .48, 1.1, "grafito", "x", 12, b=.12)
    # techo del módulo: cinco bandas encimadas
    bE = P.b(0, 3.95, 7.15); L = (4.95 + 10.6) / N
    for i in range(N):
        banda(o, P, 4.95 - L * i, 4.95 - L * (i + 1), bE, ("arena", "arena2")[i % 2], .03, .2)
    # la arquería, de los dos lados
    for F, s in zip(lados(o, (4.15, 0, 4.55), (3.93, 0, 7.2), .01), (1, -1)):
        G = Cara(o, F(0, -F_H / 2), F.ux, F.uy)
        for i in range(N):
            y = 4.95 - L * (i + .5); arco_vidrio(G, s * y, .06, L - .06, F_H - .14, .13, "arena_c")
    # parabrisas partido y nariz
    o.en("medio", "hull"); a, b = V([0, 10.5, 5.45]), V([0, 8.3, 7.8]); T = Cara(o, (a + b) / 2, -X, b - a)
    T.placa(0, 0, 5.6, 3.1, "arena_o", .1, .4); U = T.sobre(.1); [U.placa(s * 1.32, .12, 2.35, 2.2, "grafito", .07, .25) for s in (1, -1)]; [U.placa(s * 1.32, .12, 2.05, 1.9, "vidrio", .04, .2, k=.07) for s in (1, -1)]; [U.caja(s * 1.1, -.6, .06, 1.3, .06, "negro2", .11, g=s * 24) for s in (1, -1)]
    a, b = V([0, 11.7, 4.6]), V([0, 10.5, 5.45]); T = Cara(o, (a + b) / 2, -X, b - a).sobre(.1); insignia(T, 0, 0, .5)
    F = Cara(o, (0, 11.74, 3.95), -X, Z); F.rejilla(0, 0, 3.6, .8, 6, vert=True); o.caja((0, 11.85, 2.95), (5.4, .5, .55), "arena_o", b=.1); o.caja((0, 12.12, 2.95), (1.5, .1, .4), "canto", b=.02)
    # techo de la cabina y estación
    T = Cara(o, (0, 7.1, 8.02), X, Y); T.escotilla(1.2, 0, .68, "arena_o", 3); T.panel(-1.2, 0, 1.6, 1.4, "arena_o", .2); visor(o, (-1.2, 7.3, 8.1), .8, "arena_o")
    o.cil((0, float(ARMA[1]), 8.6), 1.2, .2, "arena_o", "z", 24, b=.03); antena_l(o, (-2.8, 4.6, 7.9), 5.0); antena_l(o, (2.8, 4.6, 7.9), 3.6)
    canasto(o, (0, -8.6, 8.55), (4.6, 2.6, .8)); T = Cara(o, (0, -3.2, 8.62), X, Y); [T.escotilla(s * 1.15, 0, .7, "arena_o", 0) for s in (1, -1)]
    # popa: el portal con su rampa
    F = Cara(o, (0, -11.12, 4.1), X, Z); o.malla([F(u, v, .04) for u, v in ((-1.75, 0), (1.75, 0), (1.75, 3.5), (-1.75, 3.5))], [(0, 1, 2, 3)], "arena"); vano(o, F(0, 0), F.ux, F.uy, camino(1.45, 1.75, 2.1, 3.65, k=8), .22, "arena_c", "negro2", canto=True)
    F.caja(0, 1.5, .06, 3.0, .04, "hueco", .04); [F.caja(s * .72, v, 1.25, .12, .06, "arena_o", .04, .02) for s in (1, -1) for v in (.55, 1.5)]; [F.manija(s * .3, 1.0, .5, 90) for s in (1, -1)]; [F.ventana(s * .62, 2.15, .55, .4, .08, "arena_o") for s in (1, -1)]
    o.caja((0, -11.35, 3.5), (3.6, .6, .14), "grafito", b=.03); [o.tubo([(s * 1.6, -11.1, 4.1), (s * 1.6, -11.6, 3.5)], .05, "grafito", 5) for s in (1, -1)]
    # letras en la cabina
    for F, s in zip(lados(o, (3.95, 0, 3.82), (4.15, 0, 4.58), .12), (1, -1)):
        capital(F, s * 7.2, .02, "CVRSVS", .46, k=.03)
    o.tubo([(VEX[0], VEX[1] - .32, 7.6), (VEX[0], VEX[1] - .32, VEX[2] + .3)], .055, "canto", 6); o.torno((VEX[0], VEX[1] - .32, VEX[2] + .28), [(.05, 0), (.12, .1), (.02, .5)], "canto", "z", 8, tapas=False); o.tubo([(VEX[0], VEX[1] - .32, VEX[2]), (VEX[0], VEX[1], VEX[2])], .05, "canto", 5)


F_H = float(np.hypot(.22, 2.65))


def construir():
    o = Obra(); casco(o); medio(o); llantas(o, EJES, RX, RR, RW); estacion(o, L=3.3, humo=False); vexillum(o, "vexillum", 1.4, 1.6)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["arma"] = [(mat(I3 * .95, ARMA), igual)]; o.copias["vexillum"] = [(mat(None, VEX), igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 30, 3)) + tuple(range(40, 58, 3))
DISPAROS = tuple((c, "muzzle_arma") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 3.6)), "arma": ("hull", tuple(ARMA)), "muzzle_arma": ("arma", tuple(ARMA + V([0, 3.5, .95]))), "vexillum": ("hull", VEX)}
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.4, tiros=(), empuje=0); s = math.sin
    if a == "attack":
        g = 32 * suave(f, 0, 9) - 60 * suave(f, 30, 39) + 28 * suave(f, 60, 71); G = rot("z", g); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS, .1), 0])))
    else:
        p["arma"] = (rot("z", 18 * s(w)) if a == "idle" else I3, (0, 0, 0))
    ondear(p, w); rodar(p, a, t, w, 4, 120, .12)
    return p
