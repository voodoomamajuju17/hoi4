"""Bombardero del NAS: la planta es un tumi, media luna adelante y mango atrás. Un ala enorme y curva que se sostiene en el aire flaco de la cordillera,
forrada de celdas solares, con cuatro hélices empujando desde el borde de fuga y la bodega en la góndola del medio."""
from apf_estilo import celdas_solares
from nas_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(12.6, .06, -.25, -.05, 1.), (11.5, .8, -.85, .7, .86), (9.0, 1.4, -1.35, 1.6, .7), (4.5, 1.6, -1.45, 2.05, .62), (-.5, 1.45, -1.25, 1.95, .64), (-4.5, .9, -.45, 1.6, .74), (-8.5, .46, .15, 1.2, .9), (-15.2, .3, .4, 1.0, .96), (-16.4, .06, .6, .8, 1.)]
_l = lambda x: 9.0 - .0405 * x * x                                # la media luna: filo de adelante y de atrás
_t = lambda x: 1.0 - .0245 * x * x
ALA = [(x, _l(x), _t(x), .55 + .0042 * x * x, 1.75 * (1 - x / 23.5) + .02) for x in (1.2, 4, 7, 10, 13, 16, 18.6)] + [(20.4, _l(20.4) + .1, _t(20.4) + .15, 2.35, .12)]
DER = [(0, -11.8, -15.4, 0, .36), (3.2, -13.4, -16.0, 0, .26), (4.9, -14.9, -16.6, 0, .12), (5.3, -15.7, -16.8, 0, .05)]
MOT = [(5.0, 0), (10.6, 0)]
MOT = [(x, _t(x) - 1.7, float(np.interp(x, [s[0] for s in ALA], [s[3] for s in ALA])) + .15) for x, _ in MOT]
R = 2.55
BOM = Bombas([(f"{i}", (.36 * (-1) ** i, 4.4 - 1.1 * (i // 2), -.75), 14 + 8 * i) for i in range(6)], .85, 6.0, -.4, -1.4)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza")
    # filo de oro y tres paños de celdas siguiendo la curva
    o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .085, "oro", 5)
    for x0, x1, n in ((2.2, 6.6, 5), (7.2, 11.6, 5), (12.2, 15.4, 4)):
        celdas_solares(o, ALA, x0, x1, .14, .62, n, 3)
    for x0, x1 in ((6.6, 9.0), (12.4, 18.2)):
        alerones(o, ALA, x0, x1, .74)
    greca(o, lambda u, v, g: sobre(ALA, 16.1 + 1.5 * v, .05 + .62 * u, g), 4); pano(o, ALA, 18.0, 20.3, .03, 1., "t_turq", g=.035, nx=2)
    # carena de la raíz
    o.loft([[V([1.25, y, a]), V([w, y, (a + b) / 2]), V([1.1, y, b])] for y, w, a, b in ((8.6, 1.5, .4, 1.2), (5.4, 2.7, -.1, 1.85), (1.4, 2.6, .0, 1.75), (-2.2, 1.2, .4, 1.4))], "casco", tapas=False)
    # barquillas de los motores
    for x, y, z in MOT:
        yf = float(np.interp(x, [s[0] for s in ALA], [s[1] for s in ALA]))
        o.torno((x, 0, z), [(.5, y + .35), (.78, y + 1.3), (.86, y + 3.4), (.72, yf - .9)], "casco", "y", 16, tapas=False); o.torno((x, 0, z), [(.74, yf - .95), (.62, yf - .1), (.34, yf + .6), (.03, yf + .85)], "casco2", "y", 16, tapas=False)
        o.torno((x, 0, z), [(.52, y + .2), (.54, y + .35), (.6, y + .62)], "oro", "y", 16, tapas=False); o.torno((x, 0, z), [(.875, y + 2.4), (.89, y + 2.9)], "t_turq", "y", 16, tapas=False)
        o.caja((x, yf + .2, z - .42), (.5, .8, .3), "negro", b=.05)
    # cola en V con guarda
    en_v(o, DER, (.2, .75), 40, "casco", "turq", "oro")
    o.mover(mat(rot("y", -40), (.2, 0, .75))); greca(o, lambda u, v, g: sobre(DER, 1.6 + 1.1 * v, .04 + .92 * u, g), 3); o.tubo([sobre(DER, .6, .72, .02), sobre(DER, 4.6, .72, .02)], .03, "negro", 4); o.volver()
    # proa vidriada y blindaje
    cabina(o, [(11.7, .3, .62, .68), (10.8, .9, .85, 1.55), (9.6, 1.14, 1.2, 2.2), (8.2, 1.18, 1.5, 2.45), (6.8, .95, 1.72, 2.3)], (1, 2, 3), marco="casco2", r=.075)
    for y0, y1 in ((10.8, 9.3), (9.1, 7.6), (7.4, 5.9)):
        o.chapa([en_piel(F, y1, -24), en_piel(F, y0, -24), en_piel(F, y0, 16), en_piel(F, y1, 16)], "casco2", e=.08, junta=.03, ch=.03)
    for y0, y1, m in ((-6.0, -6.3, "t_turq"), (-8.4, -8.7, "t_turq")):
        faja(o, F, y0, y1, m, -90, 90)
    greca(o, lambda u, v, g: en_piel(F, -6.5 - 1.7 * v, -50 + 140 * u, g), 4)


def eje(o):
    o.en("medio", "hull")
    # el sol grande sobre la góndola, apoyado en una placa de pizarra
    o.loft([[V([-w, y, z - .25]), V([-w * .82, y, z]), V([w * .82, y, z]), V([w, y, z - .25])] for y, w, z in ((6.4, .5, 2.12), (4.6, 1.3, 2.28), (.4, 1.3, 2.2), (-1.4, .5, 1.95))][::-1], "casco2", tapas=False)
    inti(o, lambda x, y, g: V([.86 * x, 2.5 + .86 * y, 2.24 + .02 * (.86 * y) + g]), g=.05)
    bola_optica(o, (0, 9.6, -1.25), .44, .14); o.torno((0, 0, -.2), [(.02, 14.0), (.05, 12.4)], "acero", "y", 6, tapas=False)
    o.caja((0, -3.4, 1.85), (.1, 1.2, .7), "casco2", afina=(1, .5)); o.cil((0, -5.2, 1.52), .28, .24, "tapa", "z", 12, b=.07)
    # puesto de cola: dos cañones fijos hacia atrás
    o.mover(mat(rot("y", 90), (0, 0, .6))); plano(o, [(0, -12.4, -15.6, 0, .3), (2.0, -14.0, -16.2, 0, .16)], "casco2", "casco2"); o.volver()
    o.torno((0, 0, .7), [(.02, -17.0), (.1, -16.6), (.14, -16.2)], "luz", "y", 8, tapas=False)
    cifra(o, F, -10.6, "21", .62, -24, 24, g=.05)


def construir():
    o = Obra()
    celula(o); eje(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    helice(o, "helice", "helice", R, 5, c=.17, m="pala", punta="t_punta", cono=.5, buje=1.4, paso=(60, 24), alfanje=.45, mc="turq")
    G = rot("z", 180)
    o.copias["helice"] = [(mat(G, (s * x, y, z)), suf(f"{i}{n}")) for i, (x, y, z) in enumerate(MOT) for n, s in (("D", 1), ("I", -1))]
    bomba(o, 2.8, .34, aro="naranja")
    BOM.colocar(o, "panza")
    return o


MATS |= {"pala": dict(c=(46, 50, 56), r=.5, me=.15, g=.06, s=.9, ba=0.), "t_punta": dict(c=(196, 142, 54), r=.6, g=.3, s=.8, ba=0.)}
ESCAPES = ()
DISPAROS = ()


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for i, (x, y, z) in enumerate(MOT):
        for n, s in (("D", 1), ("I", -1)):
            H[f"helice_{i}{n}"] = ("hull", (s * x, y, z))
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, [f"helice_{i}{n}" for i in (0, 1) for n in "DI"], 5, peso=1.1)
    BOM.pose(p, a, f)
    return p
