"""Motorizada de Eurasia, el Tópol: el camión de diez ruedas que llevaba el último misil por los bosques. El misil ya no está. En el tubo viaja ahora la tropa, calefaccionada y sin ventanas,
y arriba le montaron un par de cañones antiaéreos. Las dos cabinas separadas son las de siempre: la punta del tubo asoma entre las dos."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .6, 4.2), 94), "arriba": ((-26, 34, 50), (0, .4, 3.2), 88), "costado": ((62, 8, 10), (0, .4, 4.6), 98), "atras": ((34, -48, 24), (0, -.6, 4.4), 92)}
RR, RW, RX = 1.55, 1.25, 2.85
EJES = (8.0, 4.4, -2.0, -5.5, -9.0)
RT, ZE, T0, T1 = 2.2, 6.15, 12.4, -11.4                                  # tubo: radio, alto del eje, punta y culata
TORRE, CAN = (0, -5.6, 8.45), (0, .2, 1.5)
LC, FLAG = 5.6, (-2.5, -10.7, 13.2)


def chasis(o):
    o.en("chasis", "hull"); k0 = len(o.partes)
    # cabina derecha: cuña angosta con dos vidrios; la izquierda es su espejo
    S = [(12.2, ((1.95, 2.3), (3.5, 2.4), (3.55, 4.1), (1.95, 4.2))), (11.4, ((1.95, 2.0), (3.65, 2.1), (3.7, 4.2), (1.95, 4.35))), (10.3, ((1.95, 3.3), (3.65, 3.3), (3.55, 6.6), (2.25, 6.75))), (6.5, ((1.95, 3.7), (3.65, 3.7), (3.55, 6.75), (2.25, 6.9)))]
    o.loft([[V([x, y, z]) for x, z in P] + [V([P[0][0], y, P[0][1]])] for y, P in S], "arena_o")
    q = lambda i, j: V([S[i][1][j][0], S[i][0], S[i][1][j][1]])
    for i, m in ((0, "arena"), (1, "arena"), (2, "arena_c")):
        o.chapa([q(i + 1, 1), q(i, 1), q(i, 2), q(i + 1, 2)], m, e=.1, junta=.03, ch=.04); o.chapa([q(i + 1, 2), q(i, 2), q(i, 3), q(i + 1, 3)], ("arena_c", "arena", "arena")[i], e=.1, junta=.03, ch=.04)
    W = Cara.entre(o, q(2, 2), q(1, 2), q(1, 3), q(2, 3), .1); W = Cara(o, W.c, -X, V([0, -1.1, 2.4])); W.ventana(0, .15, 1.15, 1.7); W.caja(0, 1.2, 1.4, .12, .4, "arena_o", 0, .02)
    G = Cara.entre(o, q(3, 1), q(2, 1), q(2, 2), q(3, 2), .1); G.panel(-.1, -.1, 2.7, 2.5, "arena", .2, marco="arena_o"); G.ventana(.25, .55, 1.4, .8); G.manija(-1.0, -.5, .5); trebol(G, -.95, .55, .36, .13)
    F = Cara(o, (2.75, 12.22, 3.25), -X, Z); F.rejilla(0, .1, 1.3, 1.0, 4, "remiendo"); o.caja((3.0, 12.15, 2.15), (1.7, .4, .6), "remiendo", b=.06); faro(o, (3.0, 12.4, 2.75), 1.0); ancla_remolque(o, (2.5, 12.4, 2.1)); T = Cara(o, (2.9, 8.2, 6.95), X, Y); T.escotilla(0, 0, .55, "arena_o", 0)
    o.tubo([(3.6, 11.0, 4.6), (4.25, 11.2, 4.9), (4.25, 11.2, 5.4)], .05, "grafito", 5); o.caja((4.28, 11.2, 5.8), (.3, .1, .9), "arena_o", b=.03)
    # guardabarros, cajones entre ejes, tanques
    guardabarro(o, 8.0, RR, RR, 2.1, 3.55, m="arena_o", canto="hollin"); guardabarro(o, 4.4, RR, RR, 2.1, 3.55, m="arena_o", canto="hollin"); guardabarro(o, -5.5, RR, RR, 2.1, 3.55, m="arena_o", canto="hollin", largo=7.0)
    o.caja((2.65, 1.25, 2.3), (1.5, 2.6, 1.7), "arena_o", b=.08); G = Cara(o, (3.42, 1.25, 2.3), Y, Z); [G.panel(d, 0, 1.15, 1.4, m, .12) for d, m in ((-.64, "remiendo"), (.64, "arena"))]
    F = Cara(o, (3.1, -1.6, 4.05), Y, Z); durmientes(F, 0, .1, 9.2, .95, 2, .15, 5)
    for y in EJES:
        o.caja((1.75, y, RR + .45), (.5, .8, 1.0), "grafito", b=.05); o.tubo([(1.7, y, RR + 1.2), (2.2, y, RR + .1)], .2, "acero", 7)
    # gato de apoyo atrás y al medio
    for y in (-11.6, 2.75):
        o.cil((2.75, y, 2.6), .34, 1.9, "grafito", "z", 12, b=.03); o.cil((2.75, y, 1.5), .22, .7, "acero", "z", 10); o.cil((2.75, y, 1.15), .55, .16, "grafito", "z", 12, b=.03)
    espejar(o, k0)
    o.caja((0, 0, 2.75), (3.0, 24.0, 1.0), "negro2", b=.08); [o.cil((0, y, RR), .24, 5.0, "acero", "x", 8) for y in EJES]; [o.caja((0, y, RR), (1.0, .9, .8), "negro2", b=.1) for y in EJES]
    for y in (9.6, 3.6, -2.4, -9.6):                                    # cunas del tubo
        o.losa([(y - .35, 3.0), (y + .35, 3.0), (y + .25, 4.9), (y - .25, 4.9)], -1.9, 1.9, "hollin", ch=.05)
    F = Cara(o, (0, 12.02, 2.8), -X, Z); F.placa(0, 0, 3.4, .95, "remiendo", .12, .1); rotulo(o, F.q(0, 0, .13), "ОРДА 08", .5); gancho(o, (0, 12.0, 2.05))
    F = Cara(o, (0, -12.1, 2.75), X, Z); F.caja(0, 0, 6.4, .7, .4, "remiendo", -.4, .05); peligro(o, F(0, 0, .02), X, Z, 4.6, .4); [F.caja(s * 2.85, 0, .4, .3, .06, "roja", .0) for s in (1, -1)]; gancho(o, (0, -12.1, 2.2), -1)


def tubo_(o):
    """El tubo del misil, hoy vagón de tropa: costillas, puertas, estufa y la tapa de la punta con el trébol."""
    o.en("tubo", "hull"); n = 20; o.torno((0, 0, ZE), [(RT, y) for y in np.linspace(T1 + .3, 9.9, 6)], "arena", "y", n, tapas=False)
    o.torno((0, 9.9, ZE), [(RT * 1.0, 0), (RT * 1.07, .05), (RT * 1.07, .4), (RT * .99, .5), (RT * .97, 1.5), (RT * .84, 2.05), (RT * .56, 2.4), (.01, 2.44)], "arena_o", "y", n, tapas=False); F = Cara(o, (0, 12.5, ZE), -X, Z); trebol(F, 0, 0, 1.12, -.13)
    [o.bulon((RT * 1.02 * math.cos(t), 10.42, ZE + RT * 1.02 * math.sin(t)), (0, 1, 0), "acero", .09, .1) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]
    for y in np.linspace(T1 + .6, 8.6, 9):
        o.torno((0, y, ZE), [(RT, 0), (RT * 1.07, .03), (RT * 1.07, .25), (RT, .28)], "hollin", "y", n, tapas=False)
    # chapas remendadas siguiendo la curva
    rd = random.Random(11); Yc = np.linspace(T1 + .6, 8.6, 9)
    for i in range(8):
        for t0 in range(-1, 9):
            if rd.random() < .42 and not (i in (0, 1, 6, 7) and 2 <= t0 <= 6) and not (i in (1, 4, 5) and t0 in (-1, 0, 7, 8)):
                a, b = math.radians(t0 * 20 + 1.5), math.radians(t0 * 20 + 18.5); lamina_curva(o, lambda u, v, g, a=a, b=b, i=i: V([(RT + g) * math.cos(a + (b - a) * (u + 1) / 2), Yc[i + 1] - .1 + (Yc[i] - Yc[i + 1] + .5) * v, ZE + (RT + g) * math.sin(a + (b - a) * (u + 1) / 2)]), rd.choice(("arena_c", "arena_o", "arena_c", "remiendo", "hollin")), False, 2, 1, .07)
    for s in (1, -1):                                                   # puerta de costado, ícono y mirillas selladas
        F = Cara(o, (s * RT * .98, 1.2, ZE + .1), Y * s, Z); F.puerta(0, -.1, 2.1, 2.7, "remiendo", 0); H = Cara(o, (s * (RT + .02), -7.6, ZE + .1), Y * s, Z); icono(H, 0, .1, 1.45, 1.9, .08, False)
        for y in (-3.9, -5.0, 4.4, 5.5):
            G = Cara(o, (s * RT, y, ZE + .35), Y * s, Z); G.cil(0, 0, .42, .2, "grafito", -.05, 14, .03); G.cil(0, 0, .26, .03, "brasa", .15, 12); G.caja(0, .0, .6, .1, .06, "grafito", .17)
        o.tubo([(s * 1.5, 8.3, ZE + 1.75), (s * 1.5, -10.4, ZE + 1.75)], .09, "galva", 6)
    rotulo(o, Cara(o, (0, 7.0, ZE + RT + .0), Y, -X).q(0, 0, .02), "ТОПОЛЬ", .8, "rotulo_o")
    # culata: portón redondo
    F = Cara(o, (0, T1 + .3, ZE), X, Z); F.cil(0, 0, RT * 1.06, .35, "hollin", -.05, n, .05); F.cil(0, 0, RT * .86, .16, "arena_o", .3, n, .04); F.sobre(.46).puerta(0, 0, 1.9, 2.5, "remiendo", 2); [F.bul([(RT * .96 * math.cos(t), RT * .96 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 15)[:-1]], .3, .08)]; escalera(o, (0, -12.0, 3.0), (0, -11.8, 4.6), (1, 0, 0), "acero", 1.0, .45)
    z = ZE + RT; T = Cara(o, (0, 0, z), X, Y); T.escotilla(0, -1.3, .75, "arena_c", 0); estufa(o, (0, -9.6, z - .05), 1.9, .25); o.cil((0, TORRE[1], z + .02), 1.55, .5, "arena_o", "z", 20, b=.04); rollo(o, (0, 2.6, z + .28), 2.4, .32); rollo(o, (0, 3.3, z + .28), 2.2, .3)
    o.tubo([(FLAG[0], FLAG[1], 3.4), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6); antena_l(o, (1.6, 6.0, 7.6), 4.6)


def torre(o):
    """Dos cañones de 23 con escudo y radar chico, a control remoto."""
    o.en("torre", "torre"); o.cil((0, 0, .12), 1.45, .24, "grafito", "z", 22, b=.04); o.cil((0, -.1, .45), 1.0, .5, "arena_o", "z", 16, b=.05)
    for s in (1, -1):
        o.losa([(-.9, .4), (.9, .4), (.45, 1.95), (-.35, 1.95)], s * .78 - (.18 if s > 0 else 0), s * .78 + (.18 if s < 0 else 0), "arena", ch=.03); o.cil((s * .88, .2, 1.5), .24, .14, "grafito", "x", 10, b=.02); o.caja((s * 1.35, -.35, 1.35), (.7, 1.4, 1.0), "arena_o" if s > 0 else "remiendo", b=.07); o.tubo([(s * 1.1, .1, 1.75), (s * .85, .3, 1.95), (s * .5, .3, 1.7)], .13, "bronce", 6)
    visor(o, (-.0, -.9, .7), .7); o.caja((0, -1.35, 1.2), (.4, .3, 2.0), "grafito", b=.04); F = Cara(o, (0, -1.15, 2.5), -X, Z); F.placa(0, 0, 1.7, .9, "arena_c", .12, .2); [F.franja(0, v, 1.4, .05, "rotulo_o", .13) for v in (-.24, -.08, .08, .24)]
    o.en("canon", "canon"); o.caja((0, -.3, 0), (1.15, 1.9, .6), "grafito", b=.07); o.caja((0, -.35, .34), (.9, 1.3, .12), "arena_o", b=.03)
    for x in (-.32, .32):
        o.cil((x, 1.3, 0), .19, 1.6, "arena_o", "y", 10); o.cil((x, .6 + LC / 2, 0), .11, LC, "tubo", "y", 9); o.torno((x, LC - .1, 0), [(.11, 0), (.24, .3), (.24, .8), (.08, .8), (.08, .3)], "hollin", "y", 10, tapas=False); o.torno((x, 2.1, 0), [(.15, 0), (.23, .03), (.23, .25), (.15, .28)], "remiendo", "y", 10, tapas=False)


def construir():
    o = Obra(); chasis(o); tubo_(o); torre(o); ruedota(o, "rueda", "eje", RR, RW, llanta="arena_o", cubo="remiendo", tacos=12, lados=18); o.copias["rueda"] = lugares(EJES, RX, RR); panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.0, 1.9))
    o.copias |= {j: [(np.eye(4), igual)] for j in ("chasis", "tubo")} | {"torre": [(mat(None, TORRE), igual)], "canon": [(mat(None, V(TORRE) + V(CAN)), igual)], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TIROS = (10, 13, 16, 19, 22, 25, 42, 45, 48, 51, 54, 57)
DISPAROS = tuple((c, f"muzzle_canon_{'ab'[i % 2]}") for i, c in enumerate(TIROS))


def huesos():
    c = V(TORRE) + V(CAN); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "bandera": ("hull", FLAG)}
    for n, x in (("a", .32), ("b", -.32)):
        H[f"muzzle_canon_{n}"] = ("canon", tuple(c + V([x, LC + .8, 0])))
    huesos_ruedas(H, EJES, RX, RR); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 40, .6)], 1.4, TIROS, .04); s = math.sin
    p["canon"] = (rot("x", {"idle": 20 + 10 * s(w), "move": 12., "attack": 10.}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 20 * suave(f, 0, 9) - 48 * suave(f, 26, 40) + 28 * suave(f, 59, 71)), (0, 0, 0)); p["canon"] = (rot("x", 10 + 6 * (suave(f, 26, 40) - suave(f, 59, 71))), (0, rafaga(f, TIROS, .3), 0))
    rodar(p, a, t, w, 5, 120, .05); ondear(p, w); return p
