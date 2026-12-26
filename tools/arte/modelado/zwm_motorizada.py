"""Motorizado del Néyed, el Jamal (Camello): el camión de los campos de petróleo, el que llevaba las torres de perforación por la duna con ruedas globo de dos metros. Capot largo, cabina
blindada y, donde iban los caños, un cajón para doce personas. Lleva agua para una semana; el motor es lo de menos."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 21), (0, .4, 4.2), 100), "arriba": ((-26, 34, 50), (0, 0, 3.4), 92), "costado": ((62, 6, 10), (0, .2, 4.8), 104), "atras": ((36, -46, 23), (0, -.4, 4.2), 98), "frente": ((-14, 60, 13), (0, 1.4, 4.4), 96)}
RR, RW, RX = 1.75, 1.6, 3.35
EJES = (7.0, -4.0, -8.0)
ARMA = (0, -.2, 9.0)
FLAG = (2.9, -10.4, 13.4)


def casco(o):
    o.en("medio", "hull"); o.caja((0, -.6, 2.35), (2.2, 21.0, .7), "negro2", b=.08); k0 = len(o.partes)
    o.caja((1.25, -.6, 2.5), (.3, 21.4, .8), "arena_o", b=.05); [o.caja((1.6, y, RR), (1.8, .7, .6), "grafito", b=.08) for y in EJES]; [o.caja((1.95, y, 2.35), (.35, 3.0, .2), "acero", b=.03) for y in EJES]
    # capot: secciones rectas, con las chapas y el respiradero al costado
    C = lambda y, w, z0, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w, z0), (w, zc), (wt, z1), (0, z1))]; o.loft([C(10.6, 1.75, 2.7, 4.8, 1.3, 5.2), C(4.6, 2.1, 2.7, 5.3, 1.6, 5.9)], "arena_o")
    a, b = V([1.75, 10.5, 2.75]), V([2.1, 4.7, 2.75]); F = Cara.entre(o, b, a, V([1.75, 10.5, 4.75]), V([2.1, 4.7, 5.25]), 0); F.panel(0, .1, F.w - .15, F.h - .3, "arena", .12, .12); furjat(F, .9, .25, 2.6, 1.2, .15, .46); F.fila(-2.5, -.7, -2.5, .7, 4, .15, .05)
    F = Cara.entre(o, V([2.1, 4.7, 5.27]), V([1.75, 10.5, 4.77]), V([1.3, 10.5, 5.2]), V([1.6, 4.7, 5.9]), 0); F.placa(0, 0, F.w - .15, F.h - .08, "rosa2", .1, .06); o.chapa([V([.03, 10.5, 5.2]), V([.03, 4.7, 5.9]), V([1.55, 4.7, 5.9]), V([1.28, 10.5, 5.2])], "arena", e=.1, ch=.03, junta=.02)
    # guardabarros y estribo
    arco_rueda(o, 2.35, 4.25, EJES[0], RR + .38, .3, math.pi - .25, "rosa2", 9, borde="grafito", aro=RR); F = Cara(o, (3.6, 2.2, 2.2), Y, Z); o.caja((3.0, 2.2, 2.95), (1.4, 4.2, .16), "arena_o", b=.03); caneria(F, 0, 0, 4.1, 1.3, 3, .1, ("cano", "cano_a", "cano_v")); o.caja((2.6, 2.2, 2.2), (1.7, 3.9, 1.3), "rosa2", b=.08)
    # cabina
    o.loft([C(4.7, 2.7, 3.0, 5.7, 2.6, 5.9), C(3.9, 2.9, 3.0, 5.8, 2.45, 7.9), C(1.2, 2.9, 3.0, 5.8, 2.45, 8.1)], "arena_o")
    F = Cara(o, (2.92, 2.55, 4.4), Y, Z); F.puerta(0, 0, 2.3, 2.6, "arena", 0, .2); up = V([-.45, 0, 2.2]); F = Cara(o, V([2.9, 2.5, 5.8]) + up * .5, Y, up); F.panel(0, 0, 2.6, 2.05, "arena", .14, .1); F.ventana(.1, .1, 1.5, .8, .14, "arena_o"); G = Cara(o, V([1.25, 4.3, 6.9]), -X, V([0, -.8, 2.0])); G.panel(0, 0, 2.4, 2.0, "rosa2", .12, .1); G.ventana(0, .1, 1.8, .85, .14, "arena_o"); G.caja(0, .65, 2.0, .1, .4, "arena_o", .1, .02)
    o.tubo([(2.9, 4.0, 6.2), (3.8, 4.5, 6.3)], .05, "grafito", 5); o.caja((3.85, 4.52, 6.1), (.5, .1, 1.1), "arena_o", b=.03)
    # cajón de la tropa, con caños colgados
    B = lambda y, k=0.: [V([x, y, z]) for x, z in ((0, 3.4), (3.1 - k, 3.4), (3.3 - k, 4.4), (2.9 - k, 8.0 - k), (0, 8.0 - k))]; o.loft([B(.7, .15), B(.4), B(-10.2), B(-10.5, .15)], "arena_o"); up = V([-.4, 0, 3.6])
    for i in range(4):
        y = -.95 - 2.62 * i; F = Cara(o, V([3.3, y, 4.4]) + up * .5, Y, up); F.panel(0, 0, 2.5, 3.35, ("arena", "rosa2", "arena", "arena")[i], .15, .13); F.ventana(0, 1.05, 1.2, .5, .12, "arena_o"); F.cil(0, .3, .28, .12, "arena_o", .16, 12); F.cil(0, .3, .15, .04, "hueco", .28, 10)
    F = Cara(o, V([3.3, -4.9, 4.4]) + up * .17, Y, up); caneria(F, 0, -.05, 10.2, 1.35, 3, .5, ("cano_a", "cano", "cano_a"))
    for y in EJES[1:]:
        arco_rueda(o, 2.5, 4.25, y, RR + .3, .5, math.pi - .5, "arena_o", 7, borde="grafito", aro=RR)
    o.tubo([(2.35, 1.0, 3.4), (2.45, .95, 8.8), (2.45, .7, 9.4)], .2, "grafito", 9); o.mover(mat(base_z(unir(V([0, -.25, .6]))), (2.45, .7, 9.41))); o.cil((0, 0, 0), .16, .03, "hueco", "z", 9); o.volver(); o.torno((2.4, .97, 5.4), [(.26, 0), (.32, .05), (.32, 2.4), (.26, 2.45)], "arena_o", "z", 10, tapas=False); faro(o, (1.9, 10.85, 3.5), .95); F = Cara(o, (2.6, -10.55, 3.9), X, Z); F.caja(0, .2, .45, .3, .1, "roja", 0, .02); F.caja(0, -.2, .45, .3, .1, "ambar", 0, .02)
    espejar(o, k0)
    # radiador, paragolpes de caño con malacate
    F = Cara(o, (0, 10.62, 4.0), -X, Z); F.placa(0, 0, 3.3, 2.2, "rosa2", .12, .1); furjat(F, 0, .15, 2.7, 1.6, .12, .46); tuberia(o, [(-3.4, 10.9, 2.5), (-2.6, 11.7, 2.5), (2.6, 11.7, 2.5), (3.4, 10.9, 2.5)], .32, "cano", ((1, .04), (1, .96))); tuberia(o, [(-2.2, 11.75, 3.3), (2.2, 11.75, 3.3)], .16, "cano_a"); [o.tubo([(x, 11.75, 2.5), (x, 11.75, 3.3)], .1, "grafito", 6) for x in (-2.1, 2.1)]; [o.caja((x, 11.0, 2.45), (.4, 1.2, .5), "grafito", b=.05) for x in (-1.2, 1.2)]; o.cil((0, 11.2, 2.9), .34, 1.3, "acero", "x", 14, b=.04)
    F = Cara(o, (0, 7.7, 5.62), -X, V([0, -5.8, .7])); F.placa(0, 0, 1.6, 2.6, "rosa2", .08, .12, .06); arabe(o, F.q(0, .15, .15), "jamal", .95, "cal_p")
    # techo
    T = Cara(o, (0, 0, 8.0), X, Y); T.placa(0, -4.9, 5.4, 10.2, "rosa2", .1, .2); techo_solar(o, (0, -6.6, 8.08), 5.4, 5.6, .5, 4, 4, ((0, 0), (3, 2)), 0); barjil(o, (-1.6, -2.6, 8.08), 1.35, 2.2); o.cil((0, ARMA[1], 8.55), 1.0, .9, "arena_o", "z", 18, b=.05); bultos(o, (1.4, -2.6, 8.12), 2.2, 1.7, .9, 4); T = Cara(o, (0, 2.6, 8.06), X, Y); T.placa(0, 0, 4.5, 2.4, "arena", .1, .12); T.escotilla(1.0, 0, .55, "arena_o", 0); visor(o, (-1.1, .3 + 2.6, 8.16), .8, "arena_o", False)
    F = Cara(o, (0, -10.55, 5.7), X, Z); F.panel(0, .2, 4.4, 3.8, "arena", .22, .14); F.caja(0, .2, .07, 3.5, .05, "arena_o", .18); [F.manija(s * .4, .2, .5, 90, .3) for s in (1, -1)]; [F.ventana(s * 1.1, 1.2, .9, .45, .1, "arena_o") for s in (1, -1)]; [F.bisagra(s * 2.2, v, .5, 90) for s in (1, -1) for v in (-1.2, 1.4)]; arabe(o, F.q(1.15, -.5, .19), "8", .75, "cal_p"); tuberia(o, [(-3.0, -11.1, 2.5), (3.0, -11.1, 2.5)], .24, "cano_a", ((0, .04), (0, .96))); [o.caja((x, -10.9, 2.5), (.3, .7, .4), "grafito", b=.04) for x in (-1.5, 1.5)]
    global FLAG; FLAG = pabellon(o, (2.6, -10.3, 8.0), 5.6); antena_l(o, (-2.5, -10.0, 8.0), 4.6)


def arma(o):
    """Dos cañones de 23 mm con escudo."""
    o.en("arma", "arma"); o.cil((0, 0, .1), .95, .2, "grafito", "z", 20, b=.04); o.caja((0, -.1, .75), (1.0, 1.5, 1.1), "arena_o", b=.08)
    for s in (1, -1):
        o.caja((s * .75, -.1, 1.1), (.5, 1.2, .8), "rosa2", b=.06); P = [V(p) for p in ((s * .12, .95, .3), (s * 1.35, .55, .35), (s * 1.25, .45, 1.9), (s * .12, .75, 2.1))][::-s]; o.chapa(P, "arena", e=.1, ch=.03, junta=0); o.chapa(P[::-1], "arena_o", e=.04, ch=0, junta=0); o.cil((s * .3, 1.7, 1.15), .15, 1.9, "grafito", "y", 9); o.cil((s * .3, 3.3, 1.15), .08, 2.4, "tubo", "y", 8); o.torno((s * .3, 4.3, 1.15), [(.09, 0), (.17, .15), (.17, .6), (.08, .6)], "grafito", "y", 9, tapas=False)
    visor(o, (0, -.3, 1.3), .6, "arena_o", False)


def construir():
    o = Obra(); casco(o); arma(o); llanta_arena(o, "rueda", "eje", RR, RW); o.copias["rueda"] = lugares(EJES, RX, RR); o.copias |= {"medio": [(np.eye(4), igual)], "arma": [(mat(None, ARMA), igual)]}; return o


ESCAPES = ()
TIROS = (10, 12, 14, 16, 18, 20, 32, 34, 36, 38, 40, 42, 54, 56, 58, 60)
DISPAROS = tuple((c, f"muzzle_{'ab'[i % 2]}") for i, c in enumerate(TIROS))


def huesos():
    a = V(ARMA); H = {"hull": (None, (0, 0, 3)), "arma": ("hull", ARMA), "muzzle_a": ("arma", tuple(a + V([.3, 5.0, 1.15]))), "muzzle_b": ("arma", tuple(a + V([-.3, 5.0, 1.15]))), "bandera": ("hull", FLAG)}; huesos_ruedas(H, EJES, RX, RR); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("arma", 40, .6)], 1.5, TIROS, .02); s = math.sin
    if a == "attack":
        p["arma"] = (rot("z", 14 * suave(f, 0, 8) - 34 * suave(f, 21, 31) + 20 * suave(f, 43, 53)), (0, rafaga(f, TIROS, .12), 0))
    rodar(p, a, t, w, 3, 360 / 14 * 4, .07); ondear(p, w); return p
