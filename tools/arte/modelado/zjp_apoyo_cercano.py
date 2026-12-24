"""Apoyo cercano de ZJP: lo que hace un astillero cuando le piden un avión. Un cañón de riel naval, de los que sobraban, y dos fuselajes iguales
armados alrededor para llevarlo. Las turbinas y un tramo del casco de babor son de la HSN; el resto, del dique, con sus argollas para la grúa."""
from zjp_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
XH = 5.1
F = [(12.8, .04, .34, .44, 1.), (11.7, .54, -.05, .98, .9), (9.5, .96, -.52, 1.52, .72), (6.5, 1.22, -.78, 1.92, .6), (2, 1.32, -.84, 2.12, .56), (-3, 1.2, -.62, 2.06, .62), (-8, .8, .05, 1.82, .76), (-12.4, .42, .62, 1.52, .9), (-13.8, .1, .9, 1.25, 1.)]
CEN = [(0, 3.5, -2.8, .55, 1.05), (4.4, 3.5, -2.8, .55, 1.05)]
ALA = [(5.9, 3.3, -2.5, .6, .95), (10, 2.6, -2.1, .9, .72), (14.5, 1.6, -1.6, 1.22, .46), (16.8, .7, -1.3, 1.4, .22), (17.4, -.1, -1.1, 1.45, .07)]
DER = [(0, -8.6, -13.4, 0, .42), (3.3, -10.6, -13.9, 0, .32)]
COL = [(0, -10.3, -13.7, 4.75, .36), (5.1, -10.3, -13.7, 4.75, .36), (7.2, -11.3, -14.0, 4.78, .2), (7.7, -12.3, -14.1, 4.8, .06)]
MO = (XH, -3.2, 3.35)
CAN = (0, .6, -.35)
PIL = {"A": (8.5, .5, -.75), "B": (11.8, .3, -.4)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .32), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 20), ("A", -1, 26), ("B", 1, 32), ("B", -1, 38)) for x, y, z in (PIL[n],)],
            rumbo_final=-4., vuelo=32, v0=.5, v1=3.2, caida=1.4, fijo=True, giro=(8, 20), adentro=.8 * 4.2)


def huso(o):
    """Medio fuselaje, con el centro en x = 0: se copia cuatro veces."""
    o.en("huso", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    cabina(o, [(10.6, .2, 1.18, 1.22), (9.6, .66, 1.32, 1.98), (8.2, .82, 1.56, 2.46), (6.8, .8, 1.76, 2.56), (5.3, .46, 1.94, 2.4)], (1, 2, 3))
    for y in (4.4, .4, -4.6):
        faja(o, F, y, y - .08, "laton", -60, 90, g=.03, ny=1)
    for y0, y1, m in ((9.6, 8.1, "gris"), (8.0, 6.5, "gris2"), (6.4, 4.7, "gris")):
        o.chapa([en_piel(F, y1, -26), en_piel(F, y0, -26), en_piel(F, y0, 14), en_piel(F, y1, 14)], m, e=.08, junta=.03, ch=.03)
    faja(o, F, 12.5, 11.3, "gris2", 20, 90, g=.025, ny=2)
    # argolla de izaje sobre el lomo
    for y in (4.0, -6.6):
        z = en_piel(F, y, 90)[2]
        o.tubo([(.16, y - .3, z - .05), (.16, y - .2, z + .32), (.16, y + .2, z + .32), (.16, y + .3, z - .05)], .07, "grua", 5)


def celula(o):
    o.en("casco", "hull")
    plano(o, CEN, "gris", "panza", punta=False); plano(o, ALA, "casco", "panza"); plano(o, COL, "casco", "gris2")
    plano(o, [(0, 8.3, 6.6, .25, .34), (4.3, 8.0, 6.3, .25, .34)], "gris", "gris2", punta=False)
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA], .05, "laton")
    # chapas de repuesto en antióxido, disco con la grúa y alerones
    pano(o, ALA, 6.9, 8.6, .3, .72, "minio_p"); pano(o, ALA, 14.0, 15.3, .06, .5, "minio_p"); pano(o, CEN, 1.6, 3.4, .12, .5, "minio_p")
    alerones(o, ALA, 6.9, 11.2, .76); alerones(o, ALA, 11.5, 15.8, .74); alerones(o, CEN, .6, 4.0, .76); alerones(o, COL, .4, 6.6, .74)
    # pilones
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, float(np.interp(x, [s[0] for s in ALA], [s[3] for s in ALA])) - .05, 2.4)
    # motor heredado: soporte
    o.loft([[V([XH - w, y, 1.8]), V([XH - w * .8, y, 2.7]), V([XH + w * .8, y, 2.7]), V([XH + w, y, 1.8])] for y, w in ((-.9, .04), (-1.8, .34), (-4.6, .34), (-5.8, .04))][::-1], "petroleo", tapas=False)
    # derivas, una por fuselaje, y larguero que une las dos
    o.mover(mat(rot("y", -90), (XH, 0, 1.5))); plano(o, DER, "casco", "casco", punta=False); o.volver()
    for s in (1, -1):
        o.tubo([(XH + s * .18, -11.9, 2.0), (XH + s * .16, -12.7, 4.5)], .03, "negro", 4)
    # tambores de capacitores entre los fuselajes y cables a la recámara
    for y in (-.3, -1.7):
        o.cil((2.35, y, -.55), .55, 1.9, "gris2", "x", 16, b=.08); o.cil((2.35, y, -.55), .58, .25, "laton", "x", 16); o.cil((2.9, y, -.55), .57, .12, "arco", "x", 16)
        o.tubo([(1.4, y, -.55), (.9, y - .1, -.5)], .12, "grafito", 6)
    o.caja((17.2, -.55, 1.5), (.24, .5, .12), "luz", b=.03)


def canon_naval(o):
    o.en("canon", "canon")
    riel(o, 0, 0, 0, 16.4, .42)
    o.caja((0, -1.2, 0), (1.5, 2.4, 1.3), "gris2", b=.18); o.caja((0, -2.6, 0), (.9, .6, .9), "grafito", b=.1)


def eje(o):
    o.en("medio", "hull")
    # cuna del cañón colgada del ala central y del plano de proa
    o.caja((0, .2, .3), (2.0, 4.6, .7), "gris2", b=.12); o.caja((0, 7.4, .0), (1.5, 1.3, .9), "gris2", b=.12)
    for s in (1, -1):
        o.caja((s * .98, 0, -.35), (.28, 3.6, 1.1), "gris", b=.06); o.caja((s * .72, 7.4, -.35), (.2, 1.1, .9), "gris", b=.05)
    peligro(o, (0, 2.55, .66), X, Y, 1.7, .3, g=.012)
    for s in (1, -1):
        p, a, b = marco_ala(ALA, 11.9, .45)
        e = V([s, 1, 1])
        sol_plano(o, p * e + V([0, 0, .06]), a if s > 0 else V([1., 0, -a[2]]), b, 1.35, g=.02, grua=True)
        for h in (1, -1):                                       # número en los cuatro costados
            q = en_piel(F, -6.4, 8)
            texto(o, V([s * XH + h * (q[0] + .02), -6.4, q[2]]) - Z * .3, (-.08 * 1, h, 0), (0, 0, 1), "七一" if h > 0 else "七一", .8, "marca", g=.03)
    # tramo de babor heredado de la HSN, con su fleje de bronce
    o.mover(mat(None, (-XH, 0, 0)))
    k = len(o.partes)
    faja(o, F, -.0, -4.3, "petroleo", -62, 90, g=.05, ny=5); faja(o, F, .1, -.12, "ocre", -62, 90, g=.075, ny=1); faja(o, F, -4.2, -4.42, "ocre", -62, 90, g=.075, ny=1)
    espejar(o, k)
    o.volver()


def construir():
    o = Obra()
    huso(o); celula(o); canon_naval(o); eje(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    D, I = mat(None, (XH, 0, 0)), mat(None, (-XH, 0, 0))
    o.copias["huso"] = [(D, igual), (D @ ESX, igual), (I, igual), (I @ ESX, igual)]
    o.copias["canon"] = [(mat(None, CAN), igual)]
    barquilla(o, 1.08, 6.2, m="petroleo", labio="laton")
    P = {"D": MO, "I": (-MO[0], MO[1], MO[2])}
    o.copias["motor"] = [(mat(None, p), igual) for p in P.values()]; o.copias["fan"] = [(mat(None, p), suf(k)) for k, p in P.items()]
    misil(o, 4.2, .29, adentro=True)
    SAL.colocar(o)
    o.libres |= {"fan"}
    return o


MATS |= {"minio_p": dict(c=(98, 40, 31), r=.75, g=0., s=1.2, ba=0., pin=True)}
ESCAPES = ()
TIROS = (4, 56, 78)
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "canon": ("hull", CAN), "boca_canon": ("canon", (0, CAN[1] + 16.7, CAN[2])), "fan_D": ("hull", MO), "fan_I": ("hull", (-MO[0], MO[1], MO[2]))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["fan_D", "fan_I"], 5)
    c = max(golpe(f, k, 1.2, 14) for k in TIROS) if a == "attack" else 0.
    r, d = p["hull"]
    p["hull"] = (r @ rot("x", 1.4 * c), tuple(V(d) + V([0, -.35 * c, 0])))
    p["canon"] = (np.eye(3), (0, -1.7 * c, 0))
    SAL.pose(p, a, f)
    return p
