"""Apoyo cercano del EFE: hidroavión artillado de río. No necesita pista porque el río es la pista: casco de bote con escalón, ala parasol lejos del
agua, dos hélices en tándem sobre el ala, y en los flotadores del costado una rotativa por lado y misiles."""
from efe_estilo import *
from lib_estilo import rotativa

MAR = True
PISO = -14.
MATS = {**MATS, "casco": {**MATS["casco"], "cm": .13}, "negro2": MATS["grafito"], "negro_m": MATS["casco2"], "neon": MATS["oro"], "pala": dict(c=(46, 50, 46), r=.5, me=.2, g=.06, s=.7, ba=0.), "punta": dict(c=(206, 150, 58), r=.6, g=.2, s=.7, ba=0.)}
ANIMS = {"idle": 96, "move": 48, "attack": 96}
# casco: y, media manga y alto del pantoque, alto de la quilla, media manga y alto del costado, media manga y alto del hombro, alto del lomo
Q = [(13.8, .08, .95, .8, .12, 1.15, .08, 1.35, 1.4), (12.6, .85, .45, -.15, .95, 1.1, .62, 1.75, 1.95), (10.2, 1.4, -.02, -.9, 1.52, 1.25, 1.05, 2.35, 2.6), (6.0, 1.65, -.3, -1.35, 1.75, 1.35, 1.2, 2.65, 2.95), (-1.4, 1.62, -.32, -1.45, 1.72, 1.4, 1.18, 2.7, 3.0),
     (-1.5, 1.5, -.12, -.95, 1.7, 1.4, 1.18, 2.7, 3.0), (-6.5, 1.12, .3, -.3, 1.25, 1.5, .85, 2.6, 2.85), (-11.5, .55, 1.15, .85, .62, 1.8, .45, 2.5, 2.7), (-14.6, .12, 1.85, 1.75, .16, 2.1, .12, 2.45, 2.5)]
ALA = [(.4, 3.6, -2.3, 5.25, .95), (6, 3.35, -2.2, 5.45, .86), (11.5, 2.45, -2.0, 5.6, .64), (15.4, 1.1, -1.7, 5.6, .42), (17.3, -.1, -1.6, 5.5, .22), (17.9, -1.1, -1.7, 5.45, .06)]
ALETA = [(0, -8.2, -14.2, 0, .52), (3.0, -10.5, -15.0, 0, .4), (5.5, -12.4, -15.8, 0, .26), (6.3, -13.6, -16.1, 0, .08)]
HZ, HY = 7.1, 5.15                                              # eje y distancia de las hélices
GUN = (4.55, 2.6, .35)
PIL = {"A": (7.2, .5, 3.55), "B": (10.4, .3, 3.7)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .35), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 12), ("A", -1, 20), ("B", 1, 40), ("B", -1, 48)) for x, y, z in (PIL[n],)],
            rumbo_final=-4., vuelo=32, v0=.5, v1=3.2, caida=1.6, fijo=True, giro=(8, 20), adentro=.8 * 4.6)


def costado(y, v):
    """Punto del costado derecho: v 0 en el pantoque, 1 en la arista, 2 en el hombro."""
    ys = [q[0] for q in Q][::-1]
    i = lambda k: float(np.interp(y, ys, [q[k] for q in Q][::-1]))
    P = [V([i(1), y, i(2)]), V([i(4), y, i(5)]), V([i(6), y, i(7)]), V([0, y, i(8)])]
    k = min(2, int(v))
    return P[k] + (P[k + 1] - P[k]) * (v - k)


def celula(o):
    o.en("casco", "hull")
    o.loft([[V([0, q[0], q[3]]), V([q[1] * .55, q[0], q[3] + (q[2] - q[3]) * .42]), V([q[1], q[0], q[2]])] for q in Q], "panza", tapas=False)
    o.loft([[V([q[1], q[0], q[2]]), V([q[4], q[0], q[5]]), V([q[6], q[0], q[7]]), V([0, q[0], q[8]])] for q in Q], "casco", tapas=False)
    ribete(o, [V([q[1] + .02, q[0], q[2]]) for q in Q], .07, "oro")
    # chapas en escama sobre el costado de la tripulación
    for i in range(7):
        y0, y1 = 10.4 - 1.2 * i, 9.2 - 1.2 * i
        o.chapa([costado(y1, .12), costado(y0, .12), costado(y0 + .25, .98), costado(y1 + .25, .98)], "escama", e=.09, junta=.03, ch=.03)
    # ala, canto de bronce, flaps y laurel
    plano(o, ALA, "casco", "panza")
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .07)
    alerones(o, ALA, 1.4, 9.0, .76); alerones(o, ALA, 9.4, 15.2, .76)
    laurel(o, en_ala(ALA, 12.6, .3, .05), X, Y, 1.2)
    # soportes del ala: cabaña al centro y tornapuntas desde los flotadores
    solido(o, [[(.72, 2.6, 2.6), (.95, .4, 2.6), (.72, -2.2, 2.6), (.5, .4, 2.6)], [(.62, 2.5, 5.3), (.85, .4, 5.4), (.62, -2.0, 5.3), (.4, .4, 5.4)]], "casco2")
    for y0, y1 in ((1.4, 1.5), (-1.7, -1.1)):
        a, b = V([4.3, y0, .75]), V([8.8, y1, 5.4])
        n = unir(np.cross(b - a, Y))
        solido(o, [[p + Y * .36, p + n * .1, p - Y * .42, p - n * .1] for p in (a, b)], "casco2")
    # flotadores del costado
    plano(o, [(1.2, 4.0, -3.4, .35, 1.0), (3.4, 3.4, -3.0, .3, .95)], "casco", "panza", punta=False)
    o.loft([[V([4.55 + w * x, y, .3 + h * z]) for x, z in ((0, -1), (.75, -.6), (1, .1), (.7, .8), (0, 1), (-.7, .8), (-1, .1), (-.75, -.6), (0, -1))] for y, w, h in ((3.9, .12, .1), (3.0, .62, .55), (.6, .82, .78), (-2.6, .7, .66), (-4.8, .1, .1))], "casco2", tapas=False)
    ribete(o, [(5.38, .6, .38), (5.1, 2.9, .36), (4.66, 3.85, .32)], .05); ribete(o, [(5.38, .6, .38), (5.24, -2.6, .37), (4.64, -4.7, .32)], .05)
    # flotador de punta, recogido contra el ala
    o.torno((15.0, -.4, 4.35), [(.04, -2.6), (.34, -1.9), (.46, -.4), (.42, 1.2), (.24, 2.2), (.03, 2.7)], "casco", "y", 12)
    o.caja((15.0, -.3, 4.95), (.2, 1.7, .9), "casco2", afina=(1, 1.2))
    # estabilizador a media deriva
    o.mover(mat(rot("y", -8), (0, 0, 5.2)))
    plano(o, [(0, -10.9, -14.4, 0, .34), (3.4, -11.9, -14.7, 0, .28), (6.0, -13.1, -15.1, 0, .16), (6.5, -13.9, -15.3, 0, .06)], "casco", "panza")
    ribete(o, [(0, -10.88, 0), (3.4, -11.88, 0), (6.0, -13.08, 0), (6.5, -13.88, 0)], .05); o.volver()
    # cabina para dos, lado a lado
    cabina(o, [(12.3, .3, 1.85, 1.9), (11.3, .92, 1.98, 2.75), (9.9, 1.12, 2.35, 3.5), (8.2, 1.12, 2.62, 3.72), (6.7, .85, 2.75, 3.35)], (1, 2, 3))
    # ventanillas
    for y in (-3.2, -4.6):
        c = costado(y, 1.3); o.cil(tuple(c), .3, .12, "oro", "x", 14); o.cil((c[0] + .04, c[1], c[2]), .23, .1, "vidrio", "x", 14)
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .1, 5.35, 2.7)
    o.caja((1.3, -7.6, 2.3), (.3, 1.3, .5), "grafito", b=.05)
    o.caja((17.55, -.8, 5.5), (.28, .5, .12), "luz", b=.03)


def eje(o):
    o.en("medio", "hull")
    # góndola de las dos hélices y su pilón
    o.torno((0, 0, HZ), [(.5, -HY + .35), (.78, -3.9), (1.02, -1.8), (1.05, 1.6), (.82, 3.9), (.5, HY - .35)], "casco", "y", 20)
    for y in (3.6, -3.6):
        o.torno((0, y, HZ), [(.89, -.08), (.93, 0), (.89, .08)], "oro", "y", 20, tapas=False)
    o.loft([[V([-w, y, 5.3]), V([-w * .7, y, HZ - .4]), V([w * .7, y, HZ - .4]), V([w, y, 5.3])] for y, w in ((2.9, .06), (1.8, .5), (-1.4, .55), (-2.9, .06))][::-1], "casco2", tapas=False)
    o.loft([[V([-w, y, a]), V([-w * .7, y, b]), V([w * .7, y, b]), V([w, y, a])] for y, w, a, b in ((3.9, .06, 5.2, 5.3), (2.9, .5, 5.15, 5.8), (-1.6, .5, 5.15, 5.75), (-2.6, .06, 5.2, 5.3))][::-1], "casco2", tapas=False)
    for s in (1, -1):                                           # tomas y escapes
        o.caja((s * .98, 1.9, HZ + .1), (.32, 1.2, .6), "grafito", b=.05); o.caja((s * 1.0, -1.6, HZ + .35), (.26, .9, .3), "negro", b=.04)
        o.tubo([(s * .55, 3.2, HZ + .74), (s * .55, -3.0, HZ + .74)], .05, "acero", 5)
    # deriva con el canto de bronce
    o.mover(mat(rot("y", -90), (0, 0, 2.35))); plano(o, ALETA, "casco", "casco"); ribete(o, [(x, a + .02, 0) for x, a, *_ in ALETA], .06); o.tubo([(.6, -12.2, .2), (5.2, -14.7, .08)], .03, "negro", 4); o.tubo([(.6, -12.2, -.12), (5.2, -14.7, -.05)], .03, "negro", 4); o.volver()
    # proa: argolla de amarre y sensores; lomo: antena y toma de reabastecimiento
    bola_optica(o, (0, 9.4, -.75), .4, .15); o.torno((0, 13.6, 1.18), [(.24, -.2), (.2, .15), (.02, .34)], "grafito", "y", 12)
    o.tubo([(0, 13.0, 1.9), (0, 13.15, 2.15), (0, 12.85, 2.15), (0, 12.7, 1.95)], .05, "acero", 5)
    o.caja((0, -6.6, 2.95), (.1, 1.3, .7), "casco2", afina=(1, .5)); o.cil((0, -4.2, 3.0), .36, .3, "tapa", "z", 12, b=.08)
    for s in (1, -1):
        p = costado(-7.6 if s > 0 else -6.3, .55) * V([s, 1, 1]) + V([s * .06, 0, 0])
        numero(o, p, (-.12, s, .04), (s * .1, 0, 1), "14", .95, g=.03)


def construir():
    o = Obra()
    celula(o); eje(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    helice(o, "helice", "helice", 3.25, 6, c=.17, m="pala", punta="punta", cono=.52, buje=1.5, mc="oro")
    o.copias["helice"] = [(mat(None, (0, HY, HZ)), suf("P")), (mat(rot("z", 180), (0, -HY, HZ)), suf("R"))]
    rotativa(o, "rota", "hull", "rotor", "rotor", L=3.6, R=.24, r=.075, carga=1)
    for j in ("rota", "rotor"):
        o.copias[j] = [(mat(None, GUN), suf("D")), (ESX @ mat(None, GUN), suf("I"))]
    o.copias["rota"] = [(mat(None, GUN), igual), (ESX @ mat(None, GUN), igual)]
    misil(o, 4.6, .32, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, f"boca_{'DI'[i % 2]}") for i, c in enumerate(range(3, 93, 5)))


def huesos():
    x, y, z = GUN
    H = {"hull": (None, (0, 0, 0)), "helice_P": ("hull", (0, HY, HZ)), "helice_R": ("hull", (0, -HY, HZ))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"rotor_{n}"] = ("hull", (s * x, y, z)); H[f"boca_{n}"] = ("hull", (s * x, y + 4.0, z))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["helice_P", "helice_R"], 5 if a != "move" else 3)
    for n, s in (("D", 1), ("I", -1)):
        p[f"rotor_{n}"] = (rot("y", s * 360 * (6 if a == "attack" else 0) * t), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
