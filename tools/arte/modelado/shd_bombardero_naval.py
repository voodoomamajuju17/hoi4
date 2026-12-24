"""Bombardero naval del SHD: flecha supersónica de cuello largo. En crucero baja las puntas del ala y vuela montado sobre su propia onda de choque; sobre el
lomo, entre las dos derivas, lleva un planeador hipersónico contra portaaviones que suelta hacia arriba."""
from naval import *
from aereo import *
from efe_estilo import Salva
from shd_apoyo_cercano import MATS as MB, compuerta

MAR = True
PISO = -14.
TEXTURAS = (2048, 1024, 1024)
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MB, "casco": {**MB["casco"], "c": (62, 78, 82), "c2": (50, 64, 68)}, "ceram": dict(c=(28, 30, 32), r=.6, me=.1, g=.3, s=.7, ba=0.)}
F = [(23.6, .04, .5, .62, 1.), (22.0, .46, .1, .98, .95), (19.4, .84, -.22, 1.46, .86), (16, 1.05, -.4, 1.72, .8), (10, 1.16, -.46, 1.7, .78), (4, 1.3, -.5, 1.62, .74), (-4, 1.5, -.5, 1.5, .66), (-11, 1.5, -.4, 1.3, .6), (-14.0, 1.2, -.2, 1.1, .66)]
ALA = [(1.0, 9.6, -13.4, .2, 1.15), (3.4, 5.0, -13.4, .2, 1.05), (6.2, -.3, -13.3, .18, .84), (7.7, -3.1, -13.2, .16, .66)]
PIV = (7.76, -8.2, .16)
PUN = [(0, 4.95, -5.0, 0, .64), (2.4, .4, -4.9, 0, .42), (4.6, -3.7, -4.9, 0, .18), (5.0, -4.5, -5.1, 0, .06)]                # punta que se baja, desde la bisagra
CNR = [(.8, 17.6, 14.4, 1.0, .4), (3.4, 15.4, 13.8, 1.06, .26), (4.9, 14.1, 13.4, 1.1, .1)]
DER = [(0, -7.2, -13.4, 0, .5), (2.8, -10.0, -14.0, 0, .34), (4.6, -12.0, -14.6, 0, .16), (5.0, -12.8, -14.8, 0, .06)]
BAJA = {"idle": 14., "move": 62., "attack": 30.}
PLA = (0, -3.6, 2.72)
SAL = Salva([("P", PLA, 0, 0, 14, None, "x", 0)], rumbo_final=10., vuelo=40, v0=.3, v1=3.4, caida=-2.6, fijo=True, giro=(8, 26))
TOR = (0, 8.6, -.46)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, ALA, "casco", "panza"); plano(o, CNR, "jade", "panza")
    en_v(o, DER, (4.6, .6), 78, "jade", "jade_o", "acero", .05)
    # borde caliente de cerámica, líneas de agua, compuerta y mandos
    pano(o, ALA, 1.5, 7.65, .0, .07, "ceram", nx=3, g=.02); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .08, "ceram", 5); o.tubo([(x, a + .02, z) for x, a, b, z, e in CNR], .05, "ceram", 4)
    compuerta(o, lambda x, y, g: en_ala(ALA, 5.6 + 1.3 * x, -4.7 + 1.3 * y, g))
    pano(o, ALA, 1.9, 7.6, .5, .52, "marca", nx=3); pano(o, ALA, 1.9, 7.6, .54, .56, "marca", nx=3); pano(o, ALA, 1.9, 7.6, .58, .6, "marca", nx=3)
    alerones(o, ALA, 1.9, 4.3, .87); alerones(o, ALA, 5.0, 7.5, .85)
    o.caja((7.72, -8.2, .22), (.12, 9.6, .5), "grafito", b=.03)
    for k in range(5):
        o.cil((7.74, -4.6 - 1.8 * k, .5 - .02 * k), .13, .9, "acero", "y", 8)
    # cajón de motores bajo el ala: dos tomas con cuña y tres toberas por lado
    S = [(y, [(.12, z0), (xb - .3, z0), (xb, z0 + .4), (xb, z1), (.12, z1)]) for y, xb, z0, z1 in ((4.2, 2.6, -1.9, -.1), (1.0, 3.0, -2.15, 0.), (-7.0, 3.3, -2.05, .0), (-13.2, 3.3, -1.5, .1))]
    conducto(o, S, "casco2", "jade", .08, 1.0)
    o.loft([[V([.1, y, -.2]), V([.1, y, -1.8]), V([w, y, -1.7]), V([w, y, -.2])] for y, w in ((6.0, .12), (4.0, .5), (2.4, .7))][::-1], "ceram", tapas=False)
    for x in (.62, 1.72, 2.82):
        tobera(o, (x, -13.1, -.68), .52, 1.5, n=14, aro="ceram")
    for y in (-2.6, -4.2, -5.8):
        o.chapa([(.6, y - .6, -2.12), (.6, y + .6, -2.13), (2.5, y + .6, -2.13), (2.5, y - .6, -2.12)], "casco2", e=.05, junta=.03, ch=.02)
    # proa y cabina hundida en el cuello, con visera
    faja(o, F, 23.3, 21.2, "ceram", -90, 90, g=.02, ny=3)
    cabina(o, [(20.8, .3, 1.16, 1.2), (19.9, .66, 1.3, 1.92), (18.6, .78, 1.52, 2.28), (17.0, .74, 1.66, 2.26), (15.4, .4, 1.72, 1.9)], (1, 2, 3), marco="casco2", r=.055)
    for y0, y1 in ((19.6, 18.0), (17.8, 16.2)):
        o.chapa([en_piel(F, y1, -22), en_piel(F, y0, -22), en_piel(F, y0, 12), en_piel(F, y1, 12)], "casco2", e=.06, junta=.03, ch=.03)
    for k in range(3):
        faja(o, F, 12.6 - .55 * k, 12.35 - .55 * k, "marca", -70, 90)
    faja(o, F, 10.6, 7.6, "jade_p", -24, 90, ny=3)


def punta(o):
    """Punta del ala que se baja en crucero; origen en la bisagra."""
    o.en("punta", "punta")
    plano(o, PUN, "jade", "jade_o")
    o.malla([sobre(PUN, 0, f) for f in (0, .06, .3, .65, 1.)] + [(0, -5.0, -.03), (0, -.02, -.21), (0, 3.95, -.19)], [tuple(range(8)), tuple(range(8))[::-1]], "grafito")
    o.tubo([(x, a + .02, z) for x, a, b, z, e in PUN], .07, "ceram", 5)
    for k in range(3):
        pano(o, PUN, 1.1 + .5 * k, 1.34 + .5 * k, .05, 1., "marca")
    for k in range(4):
        o.cil((-.02, 3.6 - 1.8 * k - 1.0, .32), .13, .8, "acero", "y", 8)
    o.caja((4.86, -4.8, 0), (.12, .5, .1), "luz")


def eje(o):
    o.en("medio", "hull")
    o.tubo([(0, 23.4, .56), (0, 25.6, .56)], .045, "acero", 6)
    # espina del lomo y cuna del planeador
    o.loft([[V([-w, y, z - .25]), V([-w * .7, y, z + .1]), V([w * .7, y, z + .1]), V([w, y, z - .25])] for y, w, z in ((15.6, .3, 1.74), (12, .56, 1.78), (4.0, .56, 1.7), (1.6, .3, 1.6))][::-1], "casco2", tapas=False)
    o.caja((0, 11.4, 1.94), (.5, 2.4, .1), "antena", b=.03); o.caja((0, 7.2, 2.0), (.09, 1.0, .5), "casco2", afina=(1, .5)); o.cil((0, 5.2, 1.88), .3, .24, "linea", "z", 12, b=.07)
    for y in (-.6, -6.4):
        for s in (1, -1):
            o.tubo([(s * .95, y - .3, 1.35), (s * .55, y, 2.4)], .09, "acero", 6)
        o.caja((0, y, 2.34), (1.4, .5, .16), "grafito", b=.04)
    o.caja((0, -3.5, 1.52), (1.5, 8.4, .1), "ceram", b=.03)
    o.caja((0, -13.9, .55), (1.6, .8, .8), "casco2", b=.12)
    cifra(o, F, 14.3, "49", .8, -20, 20, g=.06)


def planeador(o):
    """Planeador hipersónico: cuña chata de cerámica con dos aletas; 8,6 de largo, origen en el centro."""
    o.en("misil", "misil")
    k = len(o.partes)
    L = [(4.3, .03, 0., .03), (2.2, .55, -.12, .34), (-.8, 1.12, -.2, .62), (-3.4, 1.55, -.24, .7), (-4.2, 1.55, -.2, .6)]
    o.loft([[V([0, y, c]), V([w * .5, y, a + (c - a) * .72]), V([w, y, 0])] for y, w, a, c in L][::-1], "misil", tapas=False)
    o.loft([[V([w, y, 0]), V([w * .6, y, a]), V([0, y, a])] for y, w, a, c in L][::-1], "ceram", tapas=False)
    o.tubo([V([w, y, 0]) for y, w, a, c in L], .06, "ceram", 4)
    o.malla([V([0, -4.2, .6]), V([.775, -4.2, .376]), V([1.55, -4.2, 0]), V([.93, -4.2, -.2]), V([0, -4.2, -.2])], [(0, 1, 2, 3, 4)], "grafito")
    en_v(o, [(0, -2.0, -4.0, 0, .16), (1.15, -3.4, -4.5, 0, .06)], (1.0, .28), 64, "misil", "misil")
    o.loft([[V([0, y, z]), V([w, y, z - .02]), V([w, y, z - .3])] for y, w, z in ((1.6, .1, .47), (.8, .22, .62), (-2.6, .24, .82), (-3.8, .12, .72))][::-1], "casco2", tapas=False)
    o.caja((.45, -4.25, .12), (.6, .12, .3), "negro")
    o.loft([[V([0, y, c + .035]), V([w * .5, y, c * .72 + .035]), V([w, y, .035])] for y, w, c in ((1.5, .69, .4), (1.2, .74, .43))][::-1], "naranja", tapas=False)
    espejar(o, k)
    o.en("llama", "llama")
    o.torno((0, 0, .1), [(.02, -7.4), (.22, -6.2), (.34, -5.0), (.24, -4.3)], "llama", "y", 8)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, -.1), .5, .24, "grafito", "z", 16)
    o.en("torre", "canon")
    o.torno((0, 0, -.4), [(.02, -.5), (.34, -.38), (.46, 0), (.34, .38), (.02, .5)], "casco2", "y", 12)
    for s in (.14, -.14):
        o.tubo([(s, .3, -.4), (s, 2.2, -.4)], .065, "tubo", 8); o.cil((s, 2.1, -.4), .095, .34, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); punta(o); planeador(o); torre(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["punta"] = [(mat(None, PIV), suf("D")), (ESX @ mat(None, PIV), suf("I"))]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 8, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in (3, 6, 40, 43, 46, 49, 74, 77, 80, 83))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "punta_D": ("hull", PIV), "punta_I": ("hull", (-PIV[0], *PIV[1:])), "torre": ("hull", TOR), "canon": ("torre", (0, TOR[1], TOR[2] - .4)), "boca_canon": ("canon", (0, TOR[1] + 2.4, TOR[2] - .4))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.)
    s = math.sin
    g = BAJA[a] + (2.5 * s(w) if a != "move" else 1.2 * s(w))
    p["punta_D"], p["punta_I"] = (rot("y", g), (0, 0, 0)), (rot("y", -g), (0, 0, 0))
    p["torre"] = (rot("z", {"idle": 30, "move": 6, "attack": 12}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -8, "move": 0, "attack": -14}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
