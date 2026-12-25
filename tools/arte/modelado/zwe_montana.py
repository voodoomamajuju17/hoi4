"""Montaña de Eurasia, el Vítiaz: dos vagones con orugas unidos por una rótula, como los que abrieron el Ártico. Donde un tanque se empantana, este se dobla y pasa. El de adelante lleva la
cabina y el reactor; el de atrás, una Katiusha: ocho cohetes sobre rieles de tren de verdad, que tiran por encima del cerro sin asomarse."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .4, 4.6), 94), "arriba": ((-26, 34, 50), (0, .2, 3.6), 88), "costado": ((62, 8, 10), (0, .2, 5.0), 98), "atras": ((34, -48, 24), (0, -.8, 4.8), 92)}
R = .76
RU = (2.7, .9, -.9, -2.7)
OR = Cadena([(-4.3, 1.8, .85), (4.3, 1.9, .85), (RU[0], R + .24, R + .09), (RU[-1], R + .24, R + .09)], n=38, ancho=2.2, ruedas=RU, R=R, XO=2.7)
SITIO = {"F": (0, 6.4), "T": (0, -6.4)}
TR = Trenes(OR, SITIO, {"F": "hull", "T": "cola"}, cubo="remiendo", disco="arena_o")
ROT = (0, 0, 2.9)                                                       # rótula entre los dos vagones
SF = [(11.4, ((1.6, 2.6), (3.0, 2.8), (3.5, 3.2), (3.4, 5.0), (2.8, 5.2))), (10.7, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.6, 5.2), (3.0, 5.4))), (9.5, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.6, 5.3), (2.9, 7.7))), (6.6, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.6, 5.3), (3.0, 7.9))), (6.3, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.6, 4.9), (3.2, 5.1))), (1.6, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.6, 4.9), (3.2, 5.1)))]
SR = [(-1.7, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.7, 4.4), (3.3, 4.7))), (-6.6, ((1.6, 2.5), (3.0, 2.75), (3.7, 3.1), (3.7, 4.4), (3.3, 4.7))), (-11.4, ((1.6, 2.6), (3.0, 2.8), (3.7, 3.1), (3.7, 4.4), (3.3, 4.7)))]
PIV, LR, NR, PR = (0, -10.2, 6.0), 9.6, 8, .84                            # perno de la rampa, largo de los rieles, cuántos y separación
ZC = .85                                                                # alto del cohete sobre el perno
FLAG, ARM = (-2.8, 2.3, 11.6), (0, 8.2, 7.95)


def frente(o):
    o.en("frente", "hull"); k0 = len(o.partes); pt = carroceria(o, SF, ["arena_o", "arena_o", ["arena", "arena", "arena", None, "arena_c"], ["arena_c", None, "arena", None, "arena"]], ["arena", None, "arena_c", None, "arena_o"], base="arena_o", e=.13, ch=.045, junta=.02); f = lambda i, j, k=.13: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    o.chapa([pt(2, 4), pt(1, 4), pt(1, 5)], "arena_c", e=.1, junta=.01, ch=.02); o.chapa([pt(2, 4), pt(1, 5), pt(2, 5)], "arena_c", e=.1, junta=.01, ch=.02); F = f(2, 4); F.ventana(.45, .1, 1.3, .95); F.placa(-.75, 0, .8, 1.5, "remiendo", .1, .12); F = f(2, 3); F.panel(0, .1, 2.4, 1.7, "arena_c", .2, marco="arena_o"); F.manija(-.8, .3, .5); trebol(F, .55, .15, .42, .13); F = f(4, 3); durmientes(F, 0, .1, 4.3, 1.4, 3, 0, 6)
    o.caja((3.75, 8.05, 3.0), (.5, 2.2, .1), "grafito"); o.tubo([(3.4, 10.4, 5.2), (4.2, 10.6, 5.6), (4.2, 10.6, 6.0)], .05, "grafito", 5); o.caja((4.23, 10.6, 6.4), (.3, .1, .9), "arena_o", b=.03)
    W = Cara.entre(o, (3.0, 10.7, 5.4), (.05, 10.7, 5.4), (.05, 9.5, 7.7), (2.9, 9.5, 7.7), .0); W = Cara(o, W.c, -W.ux if W.ux[0] > 0 else W.ux, W.uy); W.placa(0, 0, 2.9, 2.5, "arena_o", .1, .1); W.ventana(.05, .15, 2.4, 1.5); W.caja(.05, 1.02, 2.7, .14, .75, "arena", .1, .02); [W.caja(.05 + d, .15, .07, 1.4, .1, "grafito", .15) for d in (-.6, 0, .6)]
    [faro(o, (2.6, 11.55, 4.45), 1.1), ancla_remolque(o, (2.4, 11.5, 3.1), 1)]
    espejar(o, k0)
    # malacate y ancla de hielo adelante, con el faro
    F = Cara(o, (0, 11.55, 3.95), -X, Z); F.placa(0, 0, 3.6, 1.5, "remiendo", .1, .15); rotulo(o, F.q(0, .38, .12), "ВИТЯЗЬ", .5); o.caja((0, 12.0, 3.1), (3.6, 1.0, .8), "arena_o", b=.08); o.cil((0, 12.3, 3.2), .45, 2.2, "acero", "x", 16); [o.cil((s * 1.2, 12.3, 3.2), .64, .14, "remiendo", "x", 16) for s in (1, -1)]
    o.tubo([(0, 12.7, 3.1), (0, 13.0, 2.6), (0, 13.0, 1.9)], .08, "acero", 5); [o.tubo([(0, 13.0, 1.95), (s * .5, 13.05, 1.4), (s * .75, 13.05, 1.75)], .1, "acero", 6) for s in (1, -1)]
    farola(o, (0, 9.9, 8.35), .55); T = Cara(o, (0, 7.9, 7.95), X, Y); T.placa(0, 0, 4.6, 2.2, "arena_c", .06, .3); rollo(o, (-2.1, 7.6, 8.25), 1.9, .28, "y"); antena_l(o, (2.5, 6.9, 7.9), 4.4)
    B = Cara(o, (0, 6.35, 6.6), X, Z); B.placa(0, 0, 5.0, 2.2, "arena", .1, .2); [B.rejilla(s * 1.3, .1, 1.7, 1.3, 5) for s in (1, -1)]
    # reactor cruzado, con su caño
    o.caja((0, 3.9, 5.2), (5.6, 3.2, .4), "arena_o", b=.08); reactor(o, (0, 4.1, 6.05), 5.2, .82); [o.tubo([(s * 1.9, 4.1, 6.8), (s * 1.9, 5.2, 7.2), (s * 1.9, 6.2, 7.0)], .16, "galva", 7) for s in (1, -1)]; estufa(o, (1.8, 2.3, 5.1), 2.6, .26); bomba_a(o, (.6, 2.2, 5.1), 1.4, .4); bomba_a(o, (-.4, 2.2, 5.1), 1.4, .4)
    o.tubo([(FLAG[0], FLAG[1], 5.0), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6)
    # media rótula
    o.losa([(1.7, 2.3), (1.7, 3.5), (.2, 3.25), (.2, 2.55)], -.9, .9, "grafito", ch=.05)
    for s in (1, -1):
        o.caja((s * 1.55, 6.4, 1.9), (.3, 7.0, .7), "negro2", b=.05)


def cola(o):
    o.en("cola", "cola"); k0 = len(o.partes); pt = carroceria(o, SR, ["arena_o", "arena_o", ["arena", "arena_c"], "arena"], "arena_o", e=.13, ch=.045, junta=.02); f = lambda i, j, k=.13: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(0, 3); remiendos(F, F.w - .3, F.h - .15, 21, 1.4); F = f(1, 3); [F.panel(u, 0, 1.4, F.h * .78, m, .12) for u, m in ((-1.55, "arena"), (0, "remiendo"), (1.55, "arena"))]
    # flancos: postes de la rampa y riel de repuesto
    o.losa([(PIV[1] - .8, 4.6), (PIV[1] + .8, 4.6), (PIV[1] + .35, PIV[2] + .35), (PIV[1] - .35, PIV[2] + .35)], 3.35, 3.7, "arena", ch=.05); o.cil((3.55, PIV[1], PIV[2]), .42, .7, "remiendo", "x", 14, b=.04)
    o.losa([(-2.9, 4.6), (-1.9, 4.6), (-2.2, 5.6), (-2.6, 5.6)], 2.9, 3.3, "hollin", ch=.04); o.cil((3.9, -6.3, 4.65), .14, 7.4, "acero", "y", 6); o.caja((4.0, -9.8, 3.6), (.6, 1.4, .9), "arena_o", b=.06)
    # patas de apoyo atrás
    o.losa([(-11.4, 3.0), (-11.4, 4.2), (-12.4, 3.4), (-12.6, 1.6), (-12.2, 1.6), (-12.0, 2.8)][::-1], 2.6, 3.1, "hollin", ch=.04); o.caja((2.85, -12.4, 1.25), (1.3, 1.1, .2), "acero", b=.04)
    espejar(o, k0)
    T = Cara(o, (0, -6.4, 4.75), X, Y); T.placa(0, .6, 5.6, 6.4, "arena_o", .06, .2); [T.rejilla(s * 1.5, 2.2, 2.0, 1.6, 6) for s in (1, -1)]; trebol(T, 0, -1.4, .9, .07)
    F = Cara(o, (0, -11.55, 3.7), X, Z); F.puerta(0, 0, 3.2, 1.7, "remiendo", 4); [o.caja((s * 2.9, -11.6, 4.1), (.5, .12, .28), "roja", b=.02) for s in (1, -1)]; gancho(o, (0, -11.6, 2.5), -1)
    o.losa([(-1.7, 2.3), (-.1, 2.55), (-.1, 3.25), (-1.7, 3.5)], -.55, .55, "remiendo", ch=.05); o.cil((0, 0, 2.9), .62, 1.7, "acero", "z", 16, b=.05)
    for s in (1, -1):                                                   # cilindros que doblan el tren
        o.cil((s * 1.7, 0, 3.4), .2, 3.6, "grafito", "y", 10); o.caja((s * 1.55, -6.4, 1.9), (.3, 7.0, .7), "negro2", b=.05)


def rampa(o):
    """Ocho rieles de vía sobre dos largueros. Origen en el perno, acostada hacia +Y."""
    o.en("rampa", "rampa"); o.cil((0, 0, 0), .3, 6.8, "acero", "x", 12)
    for s in (1, -1):
        o.caja((s * 2.5, LR / 2 - .6, .05), (.35, LR, .4), "arena", b=.04)
    for y in np.linspace(-.6, LR - 1.4, 6):
        o.caja((0, y, .2), (NR * PR + .3, .26, .2), "remiendo", b=.03)
    for i in range(NR):
        x = (i - (NR - 1) / 2) * PR; o.caja((x, LR / 2 - .7, .32), (.4, LR, .07), "acero"); o.caja((x, LR / 2 - .7, .42), (.1, LR, .16), "acero"); o.caja((x, LR / 2 - .7, .52), (.2, LR, .1), "acero", b=.02)
    [o.caja((0, y, .36), (NR * PR + .3, .3, .06), "durmiente") for y in np.linspace(.3, LR - 2.2, 5)]
    for s in (1, -1):
        P = [V([s * 3.55, -.9, .0]), V([s * 3.55, 1.7, .0]), V([s * 3.55, 1.7, 1.6]), V([s * 3.55, -.9, 1.6])]; o.caja((s * 3.6, .4, .75), (.12, 2.6, 1.7), "arena_o", b=.03); icono(Cara(o, (s * 3.66, .4, .78), Y * s, Z), 0, .02, 1.1, 1.4, .02, False)


def cohete(o):
    """El cohete de siempre: panzón adelante, fino atrás y cuatro aletas."""
    o.en("cohete", "cohete"); o.torno((0, 0, 0), [(.14, -3.3), (.2, -3.2), (.2, .3), (.33, .55), (.33, 2.2), (.24, 2.75), (.1, 3.2), (.01, 3.3)], "arena_o", "y", 12); o.torno((0, 0, 0), [(.335, 1.7), (.34, 1.72), (.34, 1.95), (.335, 1.97)], "remiendo", "y", 12, tapas=False); o.torno((0, 0, 0), [(.342, .8), (.345, .82), (.345, .95), (.342, .97)], "azufre", "y", 12, tapas=False)
    for g in (45, 135, 225, 315):
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g)); q = [V([c * a, b, s * a]) for a, b in ((.18, -2.0), (.46, -2.4), (.46, -3.1), (.18, -3.1))]; o.malla(q, [(0, 1, 2, 3), (3, 2, 1, 0)], "hollin")
    o.en("llama", "llama"); o.torno((0, 0, 0), [(.02, -7.2), (.2, -5.6), (.34, -4.2), (.2, -3.25)], "llama", "y", 8)


SITIOS = [((i - (NR - 1) / 2) * PR, LR / 2 - .6, ZC) for i in range(NR)]


def construir():
    o = Obra(); frente(o); cola(o); rampa(o); cohete(o); estacion(o, L=3.2, humo=True); TR.modelar(o); panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.0, 1.9)); I = np.eye(4)
    C = [(mat(None, V(PIV) + V(q)), suf(str(i))) for i, q in enumerate(SITIOS)]
    o.copias |= {"frente": [(I, igual)], "cola": [(I, igual)], "rampa": [(mat(None, PIV), igual)], "cohete": C, "llama": C, "arma": [(mat(None, ARM), igual)], "bandera": [(mat(None, FLAG), igual)]}; o.libres = {"cohete", "llama"}
    return o


ESCAPES = ()
TIROS = tuple(12 + 4 * k for k in range(8))
ORDEN = (0, 7, 2, 5, 1, 6, 3, 4)
DISPAROS = tuple((c, f"muzzle_{'I' if ORDEN[k] < 4 else 'D'}") for k, c in enumerate(TIROS))


def huesos():
    H = {"hull": (None, (0, 0, 3)), "cola": ("hull", ROT), "rampa": ("cola", PIV), "arma": ("hull", ARM), "bandera": ("hull", FLAG), "muzzle_I": ("rampa", tuple(V(PIV) + V([-1.7, .6, 1.0]))), "muzzle_D": ("rampa", tuple(V(PIV) + V([1.7, .6, 1.0])))}
    for i, q in enumerate(SITIOS):
        H[f"cohete_{i}"] = ("rampa", tuple(V(PIV) + V(q))); H[f"llama_{i}"] = (f"cohete_{i}", tuple(V(PIV) + V(q)))
    TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("arma", 40, .6)], 1., (), 0); s = math.sin; TR.pose(p, a, t, 2)
    p["cola"] = (I3, (0, 0, 0)); p["rampa"] = (rot("x", 34 + 5 * s(w) if a == "idle" else 3 if a == "move" else 34 + 8 * (suave(f, 2, 11) - suave(f, 56, 70)) - .7 * max(golpe(f, c, 1, 3) for c in TIROS)), (0, 0, 0))
    if a == "move":                                                     # cada vagón sube y baja por su lado
        p["cola"] = (rot("x", 3.2 * s(w + 2.2)) @ rot("y", 2 * s(w + 1.)), (0, 0, 0))
    if a == "attack":
        p["cola"] = (I3, (0, 0, -.06 * max(golpe(f, c, 1, 3) for c in TIROS)))
    for k, i in enumerate(ORDEN):
        u = f - TIROS[k]; vuela = a == "attack" and 0 <= u; d = .6 * u + .32 * u * u if vuela else 0.; e = 1.
        if vuela and u > 14:
            d, e = 0., max(.02, suave(f, 64, 71))
        p[f"cohete_{i}"] = (I3, (0, d, 0), e); p[f"llama_{i}"] = (I3, (0, 0, 0), 1. if vuela and u <= 14 else .02)
    ondear(p, w); return p
