"""Apoyo cercano del SHD: nodriza de drones. Ala en flecha invertida, que aguanta vuelo lento sin caerse de costado, y a popa dos hélices que giran al
revés una de la otra: poco ruido y ningún par. Debajo del ala lleva seis gorriones, drones de ataque que salen y pelean solos."""
from naval import *
from aereo import *
from efe_estilo import Salva
from shd_estilo import MATS as MS

MAR = True
PISO = -14.
TEXTURAS = (2048, 1024, 1024)
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MS, "casco": {**MS["casco"], "c2": (70, 81, 82), "cm": .14, "cu": .45, "cb": .03, "pan": .8, "pl": .34}, "jade": {**MS["jade"], "pan": .8, "pl": .36},
        "panza": dict(c=(142, 150, 148), r=.55, me=.05, g=.4, s=.9, ba=0., pan=.8, pl=.3, fi=(170, 176, 172)), "pala": dict(c=(38, 46, 48), r=.45, me=.2, g=.06, s=.8, ba=0.),
        "tubo": dict(c=(54, 58, 60), r=.36, me=.65, g=.4, s=.7, ba=0.), "misil": dict(c=(178, 182, 174), r=.5, g=.3, s=.7, ba=0.), "llama": dict(c=(255, 200, 120), r=.3, g=0., s=0., ba=0.),
        "marca": dict(c=(210, 210, 198), r=.6, g=0., s=.8, ba=0., pin=True), "jade_p": dict(c=(28, 82, 66), r=.55, g=0., s=.9, ba=0., pin=True), "oro": dict(c=(150, 116, 60), r=.42, me=.7, g=.4, s=.8, ba=0.),
        "punta": dict(c=(200, 196, 178), r=.6, g=.2, s=.7, ba=0.)}
F = [(14.8, .04, .1, .18, 1.), (13.4, .62, -.32, .78, .9), (11, 1.16, -.78, 1.45, .74), (7.5, 1.52, -1.02, 1.95, .62), (2, 1.7, -1.08, 2.28, .56), (-3.5, 1.62, -.88, 2.32, .6), (-8, 1.28, -.3, 2.06, .72), (-11.4, .92, .2, 1.72, .9), (-12.7, .78, .34, 1.58, 1.)]
ALA = [(1.2, 1.4, -5.6, 1.25, 1.0), (5.5, 1.9, -3.5, 1.42, .82), (11, 3.3, -.5, 1.65, .54), (15.6, 4.9, 1.9, 1.86, .3), (16.9, 5.1, 2.9, 1.93, .13)]
CNR = [(.9, 10.9, 8.0, .85, .38), (4.3, 9.7, 7.7, 1.0, .27), (5.7, 8.8, 7.6, 1.08, .1)]
DV = [(0, -5.6, -11.2, 0, .46), (3.0, -8.0, -12.0, 0, .34), (4.9, -9.9, -12.6, 0, .2), (5.4, -10.8, -12.7, 0, .06)]
HEL = {"P": (0, -13.25, .96), "R": (0, -14.45, .96)}
GOR = {"A": (5.0, .1, -.05), "B": (8.4, 1.3, .1), "C": (11.8, 2.5, .3)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z), 0, 0, c, None, "x", 0) for n, s, c in (("C", 1, 6), ("C", -1, 11), ("B", 1, 16), ("B", -1, 21), ("A", 1, 26), ("A", -1, 31)) for x, y, z in (GOR[n],)],
            rumbo_final=7., vuelo=40, v0=.25, v1=2.4, caida=1.2, fijo=True, giro=(12, 30), adentro=.9)
TOR = (0, 9.4, -.95)


def compuerta(o, q, g=.03):
    """Escarapela: la represa de la bandera, blanca sobre jade. q(x, y, g): el círculo unidad llevado a la superficie."""
    n = 28
    for k, (R, m) in enumerate(((1., "marca"), (.88, "jade_p"))):
        o.malla([q(R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n), g + .004 * k) for i in range(n)], [tuple(range(n))], m)

    def r(L, k):
        o.malla([q(x * .62, y * .62, g + .008 + .002 * k) for x, y in L], [tuple(range(len(L)))], "marca")
    for s in (1, -1):
        for L in ([(s * .62, -.8), (s * 1.05, -.8), (s * .66, .8), (s * .42, .8)], [(s * .12, -.8), (s * .34, -.8), (s * .3, .3), (s * .12, .3)]):
            r(L if s > 0 else L[::-1], 0)
    r([(-.84, .22), (.84, .22), (.78, .42), (-.78, .42)], 1); r([(-.72, .62), (.72, .62), (.66, .82), (-.66, .82)], 1); r([(-.12, .4), (.12, .4), (.12, .98), (-.12, .98)], 2)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, ALA, "casco", "panza"); plano(o, CNR, "jade", "panza")
    en_v(o, DV, (.55, 1.55), 52, "jade", "jade_o")
    # borde de ataque de jade, tres líneas de agua y la compuerta
    pano(o, ALA, 1.9, 16.5, .0, .1, "jade_p", nx=6); pano(o, ALA, 2.2, 7.6, .16, .7, "jade_p", nx=3)
    for k in range(3):
        pano(o, ALA, 13.0 + .5 * k, 13.22 + .5 * k, .12, 1., "marca")
    compuerta(o, lambda x, y, g: en_ala(ALA, 9.8 + 1.35 * x, 1.0 + 1.35 * y, g))
    alerones(o, ALA, 2.2, 8.4, .76); alerones(o, ALA, 8.7, 15.0, .74)
    for x in (4.0, 7.0, 12.2):
        s = sobre(ALA, x, .86); o.caja((x, s[1], s[2] - .5), (.14, 1.7, .26), "casco2", b=.04)
    # tomas de aire sobre el lomo, a los lados de la joroba
    S = [(3.9, .5, 1.62, 1.6, 2.72), (2.6, .5, 1.72, 1.6, 2.95), (-2.6, .45, 1.6, 1.5, 2.9), (-7.5, .3, 1.1, 1.3, 2.3)]
    o.loft([[V([x1, y, z0]), V([x1, y, z0 + (z1 - z0) * .55]), V([x1 - .25, y, z1]), V([0, y, z1 + .06])] for y, x0, x1, z0, z1 in S], "casco2", tapas=False)
    y, x0, x1, z0, z1 = S[0]
    P = [V([.22, y + .01, z0 + .45]), V([x1, y + .01, z0 + .2]), V([x1, y + .01, z0 + (z1 - z0) * .55]), V([x1 - .25, y + .01, z1]), V([.22, y + .01, z1 + .04])]
    o.malla(P, [tuple(range(5))[::-1]], "negro"); o.tubo([*P, P[0]], .055, "acero", 4)
    for k in range(4):
        o.caja((1.52 - .02 * k, -1.0 - .62 * k, 2.1), (.12, .34, .7), "negro")
    # tres anillos claros en la cola, cabina en tándem y chapa de la tripulación
    for k in range(3):
        faja(o, F, -8.6 - .55 * k, -8.85 - .55 * k, "marca", -70, 90)
    cabina(o, [(12.2, .24, .98, 1.02), (11.1, .76, 1.14, 1.86), (9.5, .92, 1.42, 2.42), (8.2, .94, 1.62, 2.66), (6.6, .92, 1.82, 2.84), (4.6, .55, 2.12, 2.7)], (1, 2, 3, 4))
    for y0, y1 in ((11.2, 9.5), (9.4, 7.7), (7.6, 5.9)):
        o.chapa([en_piel(F, y1, -26), en_piel(F, y0, -26), en_piel(F, y0, 14), en_piel(F, y1, 14)], "casco2", e=.09, junta=.03, ch=.03)
    faja(o, F, 14.4, 12.9, "antena", 28, 90, g=.02, ny=3)
    # rieles de los gorriones y puntas de ala
    for x, y, z in GOR.values():
        pilon(o, x, y, z + .32, z + 1.35, 1.7)
    o.torno((17.0, 3.9, 1.95), [(.03, -1.9), (.18, -1.4), (.22, .6), (.14, 1.5), (.02, 1.9)], "casco2", "y", 10); o.caja((17.0, 5.55, 1.95), (.14, .3, .14), "luz")


def eje(o):
    o.en("medio", "hull")
    o.mover(mat(rot("y", 90), (0, 0, -.1))); plano(o, [(0, -6.2, -11.4, 0, .4), (2.3, -9.6, -12.4, 0, .24)], "jade", "jade"); o.volver()
    o.torno((0, 0, .96), [(.8, -12.9), (.82, -12.6), (.8, -12.4)], "acero", "y", 18, tapas=False)
    o.caja((0, -.6, 3.02), (.5, 2.4, .12), "antena", b=.03); o.caja((0, -5.4, 2.8), (.09, 1.1, .6), "casco2", afina=(1, .5)); o.cil((0, 1.9, 3.02), .3, .24, "linea", "z", 12, b=.07)
    o.tubo([(0, 14.5, .14), (0, 16.4, .16)], .045, "acero", 6); bola_optica(o, (0, 11.6, -.7), .4, .14)
    cifra(o, F, -7.0, "62", .95, -26, 14, g=.09)


def gorrion(o):
    """Dron de ataque: ala corta en flecha, turbina chica y carga adelante; 3,6 de largo, origen en el centro."""
    o.en("misil", "misil")
    k = len(o.partes)
    o.loft([[V([0, y, a]), V([w, y, a + (b - a) * .3]), V([w * .8, y, a + (b - a) * .75]), V([0, y, b])] for y, w, a, b in ((1.9, .02, -.04, .04), (1.3, .24, -.22, .2), (.3, .33, -.28, .28), (-1.0, .28, -.24, .28), (-1.7, .2, -.16, .2))], "misil", tapas=False)
    plano(o, [(.25, .5, -.7, 0, .12), (1.25, -.35, -.95, .03, .06)], "jade", "misil"); o.mover(mat(rot("y", -58), (.16, 0, .16))); plano(o, [(0, -1.0, -1.7, 0, .08), (.62, -1.45, -1.9, 0, .04)], "jade", "jade"); o.volver()
    espejar(o, k)
    o.torno((0, 0, .02), [(.02, -1.72), (.19, -1.72)], "negro", "y", 10); o.torno((0, 1.5, -.2), [(.02, -.2), (.13, -.1), (.13, .1), (.02, .2)], "vidrio", "y", 8); o.caja((0, .5, .3), (.2, .7, .1), "antena", b=.03)
    o.en("llama", "llama")
    o.torno((0, .85, .02), [(.02, -3.4), (.12, -2.9), (.15, -2.5), (.1, -2.3)], "llama", "y", 8)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, -.12), .56, .26, "grafito", "z", 16)
    for s in (1, -1):
        o.caja((s * .46, 0, -.46), (.16, .8, .56), "casco2", b=.05)
    o.en("torre", "canon")
    o.cil((0, 0, -.54), .32, .72, "acero", "x", 14); o.caja((0, .3, -.54), (.42, 1.0, .46), "casco", b=.06)
    canon_riel(o, 0, .7, -.54, 3.4, .1)


def construir():
    o = Obra()
    celula(o); eje(o); torre(o); gorrion(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    for n, mano, c in (("P", 1, .5), ("R", -1, 1.6)):
        helice(o, f"helice{n}", "helice", 3.15, 6, c=.2, m="pala", punta="punta", cono=.72, buje=.2 if n == "P" else 1.5, mano=mano, paso=(58, 26), alfanje=.6, mc="jade_o")
        o.copias[f"helice{n}"] = [(mat(rot("z", 180), HEL[n]), suf(n))]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 8, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in range(44, 92, 6))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR), "canon": ("torre", (TOR[0], TOR[1], TOR[2] - .54)), "boca_canon": ("canon", (0, TOR[1] + 4.2, TOR[2] - .54)), **{f"helice_{n}": ("hull", p) for n, p in HEL.items()}}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["helice_P", "helice_R"], 5 if a != "move" else 3)
    s = math.sin
    p["torre"] = (rot("z", {"idle": 34, "move": 8, "attack": 14}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -9, "move": 0, "attack": -9}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
