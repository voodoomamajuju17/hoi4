"""Mecanizado del Imperio de Oriente, el Sifón: fuego griego con motor. Arriba, un sifón de bronce que escupe lo que nadie fuera del palacio sabe de qué está
hecho; atrás, los tanques de presión, una cascada de cúpulas de plomo con el anillo de hornallas que mantiene caliente la mezcla. Los costados son las murallas de
Teodosio: tres líneas escalonadas de blindaje, con sus torres y sus hiladas de ladrillo entre la piedra."""
from fac_estilo import *

MATS = BASE | {
    "azul": dict(c=(46, 60, 98), c2=(38, 50, 84), cm=.8, cu=.5, cb=.12, r=.55, me=.15, g=1.05, s=1.05, ba=.8, pan=.62, pl=.4, fi=(134, 146, 176)), "azul2": dict(c=(30, 38, 62), r=.55, me=.2, g=.8, s=.9, ba=.8, fi=(110, 122, 152)),
    "ciruela": dict(c=(104, 44, 92), c2=(88, 36, 80), cm=.8, cu=.5, cb=.12, r=.58, me=.1, g=1.05, s=1.1, ba=.6, fi=(166, 120, 156)), "purpura": tela((112, 44, 96), (96, 36, 84)), "negro_m": dict(c=(30, 38, 62), r=.6, g=.8, s=.9, ba=.4),
    "piedra": dict(c=(196, 186, 164), c2=(176, 166, 146), cm=1., cu=.5, cb=.2, r=.8, g=1., s=1.3, ba=.8, pan=.5, pl=.4, fi=(120, 112, 98)), "ladrillo": dict(c=(150, 78, 56), c2=(132, 66, 48), cm=1.6, cu=.5, cb=.2, r=.85, g=.7, s=1.1, ba=.7, fi=(196, 150, 126)),
    "plomo": dict(c=(116, 124, 136), c2=(100, 108, 122), cm=.9, cu=.5, cb=.25, r=.42, me=.55, g=.6, s=1.2, ba=0., fi=(178, 186, 196)), "dorado": dict(c=(206, 158, 66), r=.3, me=.85, g=.5, s=.8, ba=0., fi=(246, 210, 130)), "quemado": dict(c=(82, 74, 78), c2=(110, 82, 64), cm=1.1, cu=.5, cb=.3, r=.42, me=.7, g=.6, s=1., ba=0., fi=(150, 140, 136)), "brasa": dict(c=(240, 128, 40), r=.4, g=0., s=0., ba=0.),
    "bronce": dict(c=(176, 118, 52), c2=(150, 98, 44), cm=1.2, cu=.5, cb=.25, r=.34, me=.85, g=.6, s=1., ba=0., fi=(232, 186, 112)), "ambar": dict(c=(206, 158, 66), r=.45, me=.6, g=.8, s=.9, ba=0.), "neon": dict(c=(206, 158, 66), r=.4, me=.6, g=0., s=0., ba=0.),
    "turquesa": dict(c=(40, 168, 172), c2=(34, 148, 154), cm=1., cu=.5, cb=.2, r=.6, g=1.1, s=1.1, ba=.5, fi=(150, 160, 160)), "tela_a": tela((36, 50, 104)), "tela_t": tela((44, 190, 194)), "tunica": tela((110, 46, 94)), "calza": tela((44, 46, 58)), "amb_p": pintura((214, 164, 50)), "oro_p": pintura((214, 168, 74)),
}
ANIMS = {"idle": 96, "move": 24, "attack": 96}
OR = Oruga(1.45, 6, 17, 2.1)
OX = 2.75
E = {"D": mat(None, (OX, 0, 0)), "I": ESX @ mat(None, (OX, 0, 0))}
_m = ((3.0, 3.2), (3.35, 4.75), (3.3, 5.1), (2.75, 6.7), (2.45, 7.0))
SEC = [(10.6, ((1.9, 2.4), (2.4, 3.1), (2.4, 3.6), (2.1, 3.95), (1.9, 4.1))), (9.2, ((2.7, 3.0), (3.1, 3.9), (3.05, 4.4), (2.6, 5.1), (2.3, 5.35))), (6.9, _m), (3.6, _m), (.4, _m), (-2.8, _m), (-6.0, _m), (-9.2, _m), (-10.8, ((2.7, 3.3), (3.0, 4.5), (2.95, 4.9), (2.5, 6.2), (2.2, 6.5)))]
TECHO = 7.12
TOR, CAN = (0, 3.5, TECHO), (0, 1.1, 1.55)
BOCA = 8.3                                                        # del muñón al labio del sifón
CUP = (0, -5.2, TECHO)
CHI = (2.55, 9.4, 4.75)                                           # sifones de mano, uno por esquina
LAB = (-2.2, -10.3, 13.6)
P3 = Pared((3.3, 0, 5.1), (2.75, 0, 6.7))
TORRES = [6.9, 3.7, .5, -2.7, -5.9, -9.1]


def murallas(o):
    """Mitad derecha: la caja y las tres líneas de blindaje."""
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["azul2", None, ("azul", "azul", "azul", "ciruela", "azul", "azul", "ciruela", "turquesa"), "azul2"], ("azul", "azul", "azul", "azul2", "azul", "azul", "azul", "azul2"))
    # primera línea: faldón de la oruga, con zócalo de bronce
    for a, b in zip(TORRES, TORRES[1:]):
        o.losa([(b + .03, 1.55), (a - .03, 1.55), (a - .03, 3.35), (b + .03, 3.35)], 3.85, 4.15, "azul", ch=.08); o.caja((4.1, (a + b) / 2, 1.5), (.22, a - b - .5, .16), "bronce", b=.03)
        # segunda línea: piedra con tres hiladas de ladrillo
        o.losa([(b + .03, 3.35), (a - .03, 3.35), (a - .03, 4.75), (b + .03, 4.75)], 3.3, 3.72, "piedra", ch=.06)
        for k in range(3):
            o.caja((3.73, (a + b) / 2, 3.66 + .4 * k), (.05, a - b - .1, .17), "ladrillo")
    o.losa([(6.9, 1.55), (7.7, 1.7), (8.5, 2.5), (8.4, 3.35), (6.9, 3.35)], 2.9, 4.12, "azul", ch=.08); o.losa([(-10.9, 2.7), (-10.2, 1.9), (-9.1, 1.55), (-9.1, 3.35), (-10.7, 3.35)], 2.9, 4.12, "azul", ch=.08); o.caja((4.13, -9.95, 2.55), (.05, 1.0, .9), "turquesa")
    # adarves: el paso entre una línea y la otra
    o.caja((3.55, -1.1, 3.36), (1.1, 16.0, .14), "acero", b=.03); o.caja((3.35, -1.1, 4.78), (.8, 16.2, .12), "bronce", b=.03)
    # las torres: cuadernas de cerámica con su tronera; atrás de cada una va el amortiguador del rodillo
    for y in TORRES:
        o.losa([(y - .42, 1.7), (y + .42, 1.7), (y + .42, 4.3), (y + .24, 4.95), (y - .24, 4.95), (y - .42, 4.3)], 3.6, 4.3, "piedra", ch=.13)
        for z in (2.3, 3.62):
            o.caja((4.31, y, z), (.05, .62, .15), "ladrillo", b=.0)
        o.caja((4.32, y, 2.96), (.1, .36, .7), "azul2", b=.03); o.caja((4.37, y, 2.96), (.05, .1, .5), "negro"); o.caja((4.28, y, 4.25), (.12, .5, .1), "bronce", b=.02)
    # tercera línea: la flor en los paños de ciruela
    for y in (-1.2, -7.6):
        flor(o, P3.q(y, .5, .04), .68)
    for y in (5.2, 2.0, -4.4):
        P3.placa(o, y, .5, 1.9, .5, "azul2", e=.1, corte=.12); P3.placa(o, y, .5, 1.5, .16, "negro", e=.13, ch=.01)
    o.tubo([pt(i, 4) + V([.1, 0, .06]) for i in (1, 2, 7, 8)], .07, "dorado", 5)
    # proa: visera corrida, faros
    a, b = pt(1, 5), pt(2, 5)
    n = unir(np.cross(b - a, X))
    f = lambda u, v, k=.12: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n * k
    o.chapa([f(.0, .4), f(0, .82), f(.95, .82), f(.95, .4)], "azul2", e=.14, junta=0, ch=.04); o.chapa([f(0, .5, .26), f(0, .7, .26), f(.86, .7, .26), f(.86, .5, .26)], "vidrio", e=.03, junta=0, ch=.01); o.tubo([f(0, .9, .22), f(.97, .9, .22), f(1.03, .5, .2)], .09, "dorado", 6)
    o.caja((1.5, 10.75, 3.35), (.9, .16, .3), "negro2", b=.04); o.caja((1.5, 10.84, 3.35), (.7, .05, .14), "luz")
    # techo: baranda, tapas y manómetros
    o.caja((1.75, .1, TECHO + .1), (1.0, 1.5, .2), "azul2", b=.05); o.caja((2.1, -9.4, TECHO - .05), (.7, 1.0, .5), "azul2", b=.06)
    for k in range(2):
        o.cil((1.55 + .5 * k, .5, TECHO + .28), .18, .1, "bronce", "z", 9)
    # caño de alimentación al sifón de la esquina
    o.tubo([(2.35, 5.2, TECHO + .1), (2.55, 6.7, TECHO + .05), (2.62, 8.2, 5.95), (CHI[0], CHI[1] - .9, CHI[2] + .1)], .11, "bronce", 6)


def cupulas(o):
    """Los tanques de presión: una cúpula grande y dos medias, como las de la Gran Iglesia, pero abulonadas."""
    o.en("medio", "hull")
    x, y, z = CUP
    o.caja((0, -.2, 2.2), (3.0, 19.0, 1.7), "negro2", b=.12)
    for s in (1, -1):
        for k in (1, -1):
            o.cil((s * 2.0, k * OR.recta / 2, OR.zc), .4, 1.5, "acero", "x", 10)
    o.caja((0, y - .5, z + .06), (4.7, 9.0, .22), "azul2", b=.06)
    def cupula(c, R, h, tambor, nv, costillas):
        o.cil((c[0], c[1], c[2] + tambor / 2), R * 1.04, tambor, "azul2", "z", 20, b=.03); o.torno(c, [(R * 1.1, 0), (R * 1.1, .14), (R * 1.0, .2)], "bronce", "z", 20, tapas=False); o.torno((c[0], c[1], c[2] + tambor), [(R * 1.03, -.02), (R * 1.09, .02), (R * 1.09, .14), (R * .98, .18)], "bronce", "z", 20, tapas=False)
        esfera(o, (c[0], c[1], c[2] + tambor + .1), R, "plomo", 20, 5, h)
        for k in range(nv):                                        # hornallas
            t = 2 * math.pi * (k + .5) / nv
            M = rot("z", math.degrees(t)); q = V(c) + V([0, 0, tambor * .55]) + M @ V([R * 1.03, 0, 0]); o.caja((0, 0, 0), (.1, .4, tambor * .62), "acero", b=.03, r=M, t=tuple(q)); o.caja((0, 0, 0), (.13, .17, tambor * .4), "brasa", b=0, r=M, t=tuple(q))
        for k in range(costillas):
            t = 2 * math.pi * k / costillas
            o.tubo([(c[0] + (R + .04) * math.cos(u) * math.cos(t), c[1] + (R + .04) * math.cos(u) * math.sin(t), c[2] + tambor + .1 + (R + .04) * h * math.sin(u)) for u in np.linspace(0, math.radians(84), 5)], .055, "bronce", 4)
    cupula((x, y, z + .1), 2.35, .7, .8, 12, 12); cupula((x, y + 3.15, z + .05), 1.5, .68, .5, 8, 8); cupula((x, y - 3.05, z + .05), 1.5, .68, .5, 8, 8)
    # válvula de alivio en la cima, y el caño maestro hasta el eje de la torre
    zt = z + .1 + .8 + .1 + 2.35 * .7
    o.cil((x, y, zt + .15), .34, .5, "bronce", "z", 10, b=.05); o.torno((x, y, zt + .5), [(.4, -.05), (.4, .05), (.3, .05), (.3, -.05)], "rojo", "z", 12, cerrado=True); o.caja((x, y, zt + .5), (.7, .07, .06), "rojo"); o.caja((x, y, zt + .5), (.07, .7, .06), "rojo")
    a = V([0, y + 3.15, z + 1.62]); b = V(TOR) + V([0, -.3, 2.55])
    o.cil(tuple(a), .34, .5, "bronce", "z", 10, b=.05); o.tubo([a, a + V([0, .1, .75]), a + V([0, 1.0, 1.35]), b + V([0, -1.0, .75]), b + V([0, -.15, .55]), b], .2, "bronce", 8)
    for k in range(3):
        q = a + V([0, .95 + 1.15 * k, 1.33]); o.torno(tuple(q), [(.27, -.08), (.27, .08)], "dorado", "y", 9)
    o.cil((0, TOR[1], TECHO - .02), 2.3, .34, "bronce", "z", 26, b=.05)
    # proa: espolón corto de empuje y la flor
    o.losa([(9.6, 1.5), (11.2, 1.5), (11.7, 2.1), (11.2, 2.9), (9.6, 2.9)], -1.7, 1.7, "azul2", ch=.12)
    for s in (1, -1):
        o.caja((s * 1.2, 11.6, 2.1), (.26, .5, .4), "bronce", b=.05)
    a, b = V([0, 10.6, 4.1]), V([0, 9.2, 5.35]); placa(o, a + (b - a) * .47 + unir(np.cross(b - a, X)) * .1, -X, unir(b - a), 2.3, 1.5, "ciruela", e=.1, corte=.3); flor(o, plano_q(a + (b - a) * .47 + unir(np.cross(b - a, X)) * .2, -X, unir(b - a), .02), .66)
    # popa: portón, luces y el lábaro
    placa(o, (0, -10.85, 4.9), X, Z, 3.6, 2.9, "azul", e=.14, corte=.3); o.caja((0, -11.02, 4.9), (.07, .06, 2.6), "hueco"); peligro(o, (0, -10.9, 3.15), X, Z, 4.4, .36)
    for s in (1, -1):
        flor(o, plano_q((s * .9, -10.99, 5.2), X, Z, .02), .55); o.caja((s * 2.45, -10.9, 5.3), (.4, .14, .6), "rojo", b=.03)
    o.cil((LAB[0], LAB[1], 10.4), .08, 7.0, "acero", "z", 7); o.torno((LAB[0], LAB[1], LAB[2] + .2), [(.1, 0), (.24, .2), (.16, .5), (.02, .62)], "dorado", "z", 9)
    antena(o, 2.2, -10.2, 6.6, 4.8, "acero", "azul2")


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    S = [(2.1, .85, 1.1, .8, .1, .6, 1.1), (1.2, 1.5, 1.8, 1.3, .1, .8, 1.9), (-1.0, 1.65, 1.95, 1.4, .1, .8, 2.1), (-1.9, 1.2, 1.4, 1.0, .2, .8, 1.7)]
    p = coraza(o, S, "negro2", ["azul", "ciruela", "azul2"], ["azul", "azul", "azul2"], e=.1, ch=.035, junta=.02)
    o.tubo([p(i, 2) + V([.12, .02, .05]) for i in range(4)], .06, "dorado", 5)
    lamina(o, [(.75, 1.9, 1.5), (1.5, 1.3, 1.5), (1.5, 1.15, 3.1), (1.2, 1.2, 3.6), (.75, 1.4, 3.6)], V([.5, 1, 0]), "azul", e=.12); o.tubo([(1.5, 1.33, 1.5), (1.5, 1.2, 3.1), (1.2, 1.26, 3.6), (.75, 1.46, 3.6)], .05, "dorado", 5)
    o.cil((1.75, -1.4, 1.5), .4, 1.4, "bronce", "z", 11, b=.1)
    espejar(o, k0)
    o.cil((0, -.3, 2.25), .42, .7, "bronce", "z", 12, b=.06)
    persona(o, ((.42, .6, 3.7), (-.42, .6, 3.7)), ("tunica", "calza", "azul", "dorado"), "cupula", piernas=False, p=(0, -1.35, .0), capa="purpura")
    # el sifón: caño de bronce con camisa, virolas y boca acampanada
    o.en("canon", "canon")
    o.caja((0, -.2, 0), (1.3, 1.5, 1.2), "azul2", b=.14); o.cil((0, .3, 0), .6, 1.7, "bronce", "x", 14, b=.06)
    o.torno((0, 0, 0), [(.6, .4), (.62, 1.5), (.52, 1.7), (.46, 3.4), (.4, 3.5), (.38, 5.0)], "bronce", "y", 16, tapas=False)
    o.torno((0, 0, 0), [(.4, 4.9), (.52, 5.0), (.52, 7.5), (.46, 7.6)], "quemado", "y", 14, tapas=False); o.torno((0, 0, 0), [(.42, 7.5), (.5, 7.75), (.62, BOCA), (.52, BOCA), (.36, 7.7), (.1, 7.4)], "bronce", "y", 14, tapas=False)
    for f in range(4):                                             # agujeros de la camisa, en tresbolillo
        for k in range(7):
            t = 2 * math.pi * (k + .5 * (f % 2)) / 7; o.caja((0, 0, 0), (.17, .34, .03), "negro", r=rot("y", math.degrees(t)), t=(.515 * math.sin(t), 5.45 + .54 * f, .515 * math.cos(t)))
    for y, r in ((1.6, .66), (3.42, .54), (4.4, .46), (5.0, .56), (7.5, .55)):
        o.torno((0, y, 0), [(r - .1, -.12), (r, -.09), (r, .09), (r - .1, .12)], "dorado", "y", 14, tapas=False)
    o.torno((0, 0, 0), [(.3, 7.45), (.02, 7.45)], "negro", "y", 10, tapas=False)
    for k in range(8):                                             # rejilla de la camisa
        t = 2 * math.pi * k / 8; o.caja((0, 0, 0), (.14, 1.1, .05), "negro", r=rot("y", math.degrees(t)), t=(.5 * math.sin(t), 2.55, .5 * math.cos(t)))
    o.tubo([(0, 1.0, -.72), (0, 6.6, -.62), (0, 7.7, -.8), (0, BOCA + .15, -.82)], .1, "acero", 6); o.cil((0, BOCA + .2, -.82), .16, .3, "negro2", "y", 9)
    o.tubo([(.42, 1.0, .5), (.42, 3.3, .42)], .09, "acero", 6); o.tubo([(-.42, 1.0, .5), (-.42, 3.3, .42)], .09, "acero", 6)
    M = mat(None, TOR); C = M @ mat(None, CAN)
    o.copias["torre"] = [(M, igual)]; o.copias["canon"] = [(C, igual)]
    # llamita del piloto, siempre prendida
    o.en("piloto", "piloto")
    o.torno((0, 0, 0), [(.08, 0), (.15, .16), (.1, .4), (.01, .75)], "fuego_n", "y", 7)
    o.copias["piloto"] = [(C @ mat(None, (0, BOCA + .3, -.82)), igual)]


def sifoncitos(o):
    o.en("mano", "mano")
    o.cil((0, 0, 0), .42, .5, "azul2", "z", 12, b=.06); o.torno((0, 0, 0), [(.26, -.9), (.3, -.2), (.24, .2), (.18, .4), (.16, 1.3), (.22, 1.4), (.23, 1.85), (.17, 1.85), (.06, 1.5)], "bronce", "y", 11, tapas=False); o.torno((0, 0, 0), [(.23, .75), (.23, .9)], "dorado", "y", 10, tapas=False)
    lamina(o, [(-.6, .2, -.3), (.6, .2, -.3), (.6, .1, .75), (-.6, .1, .75)], Y, "azul", e=.08)
    M = mat(rot("z", -14), CHI)
    o.copias["mano"] = [(M, suf("D")), (ESX @ M, suf("I"))]


L_FUEGO, L_CHICO = 15., 5.
GUARDA, GUARDA_C = 22., 9.                                       # el fuego se modela metido en el casco (el juego mide la malla en reposo) y la animación lo saca


def construir():
    o = Obra()
    murallas(o); cupulas(o); torre(o); sifoncitos(o)
    OR.modelar(o, guias=False); OR.apoyos(o, "carro", "carro", n=8, cubo="bronce", r=.5)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        motriz(o, OR, "carro", h, y, 1.05, cubo="bronce", llanta="azul2")
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)
    C = mat(None, V(TOR) + V(CAN) + V([0, BOCA - .5 - GUARDA, 0]))
    fuego(o, "fuego", "fuego", L_FUEGO, 1.8, 3); fuego(o, "chispa", "chispa", L_CHICO, .62, 1, 12)
    for i in range(3):
        o.copias[f"fuego{i}"] = [(C, igual)]
    M = mat(rot("z", -14), CHI) @ mat(None, (0, 1.6 - GUARDA_C, 0))
    o.copias["chispa0"] = [(M, lambda h: "chispa_D"), (ESX @ M, lambda h: "chispa_I")]
    o.libres = {"fuego0", "fuego1", "fuego2", "chispa0", "chispa"}
    labaro(o, "bandera", "bandera", 1.9, 2.5, "tela_a", lambda q: flor(o, q, .72)); o.copias["bandera"] = [(mat(None, LAB), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
CHORROS = ((10, 40), (52, 82))
DISPAROS = tuple((c, "muzzle_main") for c in (8, 50)) + tuple((c, f"muzzle_{n}") for i, n in enumerate("DI") for c in (24 + 10 * i, 66 + 8 * i))


def huesos():
    g = V(TOR) + V(CAN); b = g + V([0, BOCA - .5 - GUARDA, 0])
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TOR), "canon": ("torre", tuple(g)), "muzzle_main": ("canon", tuple(g + V([0, BOCA + .1, 0]))), "piloto": ("canon", tuple(g + V([0, BOCA + .3, -.82]))), "bandera": ("hull", LAB)}
    for i in range(3):
        H[f"fuego{i}"] = ("canon", tuple(b))
    M = mat(rot("z", -14), CHI)
    for n, s in (("D", 1), ("I", -1)):
        q = lambda y: tuple((M @ V([0, y, 0, 1]))[:3] * [s, 1, 1])
        H[f"mano_{n}"] = ("hull", q(0)); H[f"chispa_{n}"] = (f"mano_{n}", q(1.6 - GUARDA_C)); H[f"muzzle_{n}"] = (f"mano_{n}", q(2.0))
    for n, P in E.items():
        OR.huesos(H, n, P)
    return H


def _llama(f, a, b):
    """Cuánto sale el chorro en el cuadro f: arranca de golpe y se corta de atrás para adelante."""
    return suave(f, a, a + 5) * (1 - suave(f, b, b + 6))


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 10, .5), ("mano_D", 12, 1.), ("mano_I", 12, 2.6)], .5, tiros=(10, 52), empuje=.1)
    s = math.sin
    tira = a == "attack"
    if tira:                                                        # barre de lado a lado mientras escupe
        p["torre"] = (rot("z", 13 * s(2 * math.pi * f / 96)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": 5 + 3 * s(w), "move": 8, "attack": 3 + 2.5 * s(3 * w)}[a]), (0, 0, 0))
    for i in range(3):
        k = 0.
        if tira:
            for x, y in CHORROS:
                k = max(k, _llama(f, x + 1.5 * i, y + 1.5 * i))
        titila = 1 + .1 * s(2.3 * f + 2 * i) + .06 * s(4.1 * f + i)
        p[f"fuego{i}"] = (rot("y", 9 * math.sin(1.7 * f + i) if tira else 0), (0, GUARDA, 0), max(.02, k * titila))
    for i, n in enumerate("DI"):
        k = max(_llama(f, 24 + 10 * i, 32 + 10 * i), _llama(f, 66 + 8 * i, 74 + 8 * i)) if tira else 0
        p[f"chispa_{n}"] = (I3, tuple(rot("z", -14 if n == "D" else 14) @ V([0, GUARDA_C, 0])), max(.02, k * (1 + .14 * s(2.7 * f + i))))
    p["piloto"] = (I3, (0, 0, 0), 1 + .22 * s((5 if a != "move" else 3) * w) + .12 * s((11 if a != "move" else 7) * w))
    p["bandera"] = (rot("x", {"idle": 5, "move": 12, "attack": 5}[a] * (s(w) if a != "move" else 1 + .3 * s(w))) @ rot("z", 2 * s(w + 1)), (0, 0, 0))
    if a == "move":
        for k, n in enumerate(E):
            OR.pose(p, n, t, k * 1.57, cabeceo=.3)
    return p
