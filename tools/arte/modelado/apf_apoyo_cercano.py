"""Apoyo cercano de la APF: avión de camino de tierra, de ala alta arriostrada, con ocho motores eléctricos chicos en vez de dos grandes.
Ninguno es imprescindible: si un consejo se queda sin repuestos, vuela con seis. Ruedas gordas a la vista, celdas en el ala, cohetes y misiles."""
from apf_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(13.4, .06, .42, .56, 1.), (12.6, .66, -.05, 1.1, .9), (11.0, 1.16, -.6, 1.6, .75), (8.5, 1.45, -.95, 1.95, .62), (4, 1.55, -1.05, 2.25, .58), (-1.5, 1.5, -1.0, 2.35, .58), (-5.5, 1.12, -.35, 2.3, .66), (-9.5, .72, .5, 2.2, .78), (-13.2, .44, 1.2, 2.2, .9), (-14.2, .1, 1.5, 1.9, 1.)]
ALA = [(.5, 2.8, -3.0, 2.5, .85), (5.5, 2.75, -2.95, 2.65, .8), (11, 2.5, -2.65, 2.85, .68), (15.8, 2.1, -2.05, 3.0, .48), (17.6, 1.4, -1.55, 3.08, .22), (18.1, .55, -1.15, 3.1, .06)]
MOT = [(x, float(np.interp(x, [s[0] for s in ALA], [s[1] for s in ALA])) + 1.75, 2.5 + .035 * x) for x in (3.85, 7.65, 11.45, 15.25)]
DER = [(0, -8.4, -13.7, 0, .46), (2.4, -9.9, -14.1, 0, .36), (4.75, -11.3, -14.7, 0, .28)]
PIL = {"A": (9.55, .3, 1.45), "B": (13.35, .3, 1.75)}
COH = (5.75, -.1, 1.25)
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .3), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 10), ("A", -1, 18), ("B", 1, 38), ("B", -1, 46)) for x, y, z in (PIL[n],)],
            rumbo_final=-4., vuelo=32, v0=.5, v1=3.2, caida=1.5, fijo=True, giro=(8, 20), adentro=.8 * 4.0)
TOR = (0, 10.4, -.62)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza")
    plano(o, [(0, -11.1, -14.6, 6.62, .36), (3.2, -11.8, -14.8, 6.7, .3), (6.2, -12.7, -15.0, 6.78, .16), (6.7, -13.5, -15.0, 6.8, .06)], "casco", "panza")
    # motores: góndola fina adelante del borde de ataque
    for x, y, z in MOT:
        o.torno((x, y, z), [(.16, -4.4), (.36, -3.4), (.46, -2.0), (.46, -.9), (.36, -.42)], "tierra", "y", 12)
        o.torno((x, y, z), [(.375, -.62), (.4, -.5), (.36, -.38)], "acero", "y", 12, tapas=False); o.caja((x, y - 1.3, z - .46), (.34, .9, .16), "grafito", b=.04)
    # flaps enormes y alerones
    alerones(o, ALA, 2.0, 9.4, .74); alerones(o, ALA, 9.7, 15.6, .76)
    for x in (4.6, 8.4, 12.4):
        o.caja((x, -2.1, sobre(ALA, x, .8)[2] - .62), (.14, 1.9, .3), "casco2", b=.04)
    # celdas solares, kente en la punta y la acacia
    celdas_solares(o, ALA, 5.7, 11.1, .17, .7, 9, 4)
    kente(o, lambda u, v, g: sobre(ALA, 15.35 + 1.15 * v, u, g), 7)
    acacia(o, lambda x, y, g: en_ala(ALA, 13.3 + 1.35 * x, .15 + 1.35 * y, g))
    # aletas (medio ala chica) con la rueda gorda en la punta, y los tornapuntas del ala
    plano(o, [(1.0, 3.2, -2.4, -.5, 1.0), (3.4, 2.7, -2.0, -.62, .8)], "casco", "panza", punta=False)
    o.torno((3.75, .3, -.62), [(.1, -3.4), (.42, -2.7), (.66, -1.4), (.7, .6), (.58, 1.9), (.34, 2.7), (.05, 3.0)], "casco", "y", 14)
    ruedota_chica(o, (3.75, .1, -1.12), .98, .62)
    for a, b in (((3.85, 1.1, -.3), (9.0, 1.0, 2.62)), ((3.85, -1.2, -.3), (9.0, -1.0, 2.62))):
        a, b = V(a), V(b)
        d = unir(b - a); n = unir(np.cross(d, Y))
        solido(o, [[p + Y * .34, p + n * .1, p - Y * .4, p - n * .1] for p in (a, b)], "casco2")
    o.tubo([(6.4, 1.06, 1.18), (6.4, -1.1, 1.18)], .07, "casco2", 6); o.tubo([(6.4, 0, 1.18), (6.1, 0, 2.6)], .07, "casco2", 6)
    # ametralladora pesada fija en cada carenado
    o.cil((3.75, 3.6, -.55), .13, 1.6, "tubo", "y", 8); o.cil((3.75, 4.35, -.55), .19, .34, "grafito", "y", 8); o.cil((3.75, 4.53, -.55), .1, .02, "negro", "y", 8)
    # cabina en tándem, el de atrás más alto
    cabina(o, [(10.75, .3, 1.5, 1.55), (9.85, .84, 1.5, 2.3), (8.5, .98, 1.66, 2.72), (7.1, .98, 1.82, 2.74), (6.5, 1.0, 1.9, 3.12), (5.0, 1.0, 2.05, 3.3), (3.7, .76, 2.2, 2.8)], (1, 2, 3, 4, 5))
    # blindaje abulonado alrededor de la tripulación
    faja(o, F, 10.3, 4.6, "tierra", -34, 8, g=.07, ny=6, nt=5)
    for y in (10.0, 9.0, 8.0, 7.0, 6.0, 5.0):
        for t in (-28, 3):
            o.bulon(en_piel(F, y, t, .08), en_piel(F, y, t, 1.) - en_piel(F, y, t), "acero", .06, .04)
    # tomas de refrigeración, escalera plegada y la tira de kente del fuselaje
    o.caja((1.45, -3.2, 1.35), (.3, 1.5, .62), "grafito", b=.05); o.caja((1.5, 2.6, 1.0), (.14, .9, 1.5), "casco2", b=.03)
    kente(o, lambda u, v, g: en_piel(F, -7.4 - 1.3 * v, -30 + 120 * u, g), 7)
    # pilones y coheteras
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .1, z + 1.0 + .03 * x, 2.4)
    x, y, z = COH
    pilon(o, x, y, z + .68, z + 1.3, 2.2)
    o.mover(mat(None, COH)); cohetera(o, .66, 3.4, "casco2"); o.volver()
    # luces y descargadores en la punta
    o.caja((17.7, .7, 3.12), (.3, .5, .12), "luz", b=.03)
    for x in (16.2, 16.8, 17.3):
        o.tubo([(x, -1.7, 3.02), (x, -2.4, 3.0)], .02, "grafito", 4)


def ruedota_chica(o, c, R, w):
    """Rueda balón con llanta, eje X, en el juego puesto."""
    o.torno(c, [(R * .5, -w * .5), (R * .86, -w * .5), (R, -w * .28), (R, w * .28), (R * .86, w * .5), (R * .5, w * .5)], "goma", "x", 18, tapas=False)
    for s in (1, -1):
        o.cil((c[0] + s * w * .36, c[1], c[2]), R * .52, w * .2, "acero", "x", 12); o.cil((c[0] + s * w * .5, c[1], c[2]), R * .18, w * .16, "oro", "x", 8)


def eje(o):
    """Lo que va en el plano de simetría."""
    o.en("medio", "hull")
    o.mover(mat(rot("y", -90), (0, 0, 1.9)))
    plano(o, DER, "casco", "casco", punta=False)
    o.volver()
    o.torno((0, -11.4, 6.72), [(.05, -3.6), (.3, -2.8), (.42, -.6), (.36, .8), (.05, 1.7)], "casco2", "y", 12)
    # kente a los dos lados de la deriva
    o.mover(mat(rot("y", -90), (0, 0, 1.9))); kente(o, lambda u, v, g: sobre(DER, 3.0 + 1.0 * v, u, g), 5); o.volver()
    o.mover(mat(rot("y", -90), (0, 0, 1.9)) @ np.diag([1., 1, -1, 1])); kente(o, lambda u, v, g: sobre(DER, 3.0 + 1.0 * v, 1 - u, g), 5); o.volver()
    # carena del ala, antenas, toma de aire del enfriador
    o.loft([[V([-w, y, a]), V([-w * .7, y, b]), V([w * .7, y, b]), V([w, y, a])] for y, w, a, b in ((3.3, .3, 2.25, 2.4), (2.4, 1.0, 2.25, 3.0), (-2.0, 1.0, 2.25, 3.0), (-3.6, .3, 2.2, 2.42))][::-1], "casco2", tapas=False)
    o.caja((0, -.2, 3.05), (.7, 1.6, .12), "grafito", b=.03); o.cil((0, -4.6, 2.5), .34, .3, "marca2", "z", 12, b=.08); o.tubo([(0, -6.4, 2.2), (0, -6.8, 3.4)], .035, "grafito", 4)
    # rueda de proa a media asta y bola óptica
    ruedota_chica(o, (0, 7.6, -1.02), .74, .5); o.caja((0, 7.2, -.8), (.8, 2.4, .5), "casco2", b=.08)
    bola_optica(o, (0, 12.0, -.1), .42, .2)
    cifra(o, F, -10.5, "417", .85, -22, 24, g=.08)


def torreta_proa(o):
    """Dos ametralladoras pesadas bajo la proa, detrás de la bola óptica."""
    o.en("torre", "torre")
    o.cil((0, 0, -.12), .6, .3, "grafito", "z", 16); o.torno((0, 0, -.3), [(.62, 0.), (.6, .12)], "acero", "z", 16, tapas=False)
    o.en("torre", "canon")
    o.torno((0, 0, -.42), [(.5 * math.sin(math.radians(q)), -.5 * math.cos(math.radians(q))) for q in (6, 35, 62, 90, 118, 145, 174)], "casco2", "x", 14)
    for x in (-.2, .2):
        o.cil((x, .8, -.5), .11, 1.0, "grafito", "y", 8); o.cil((x, 1.9, -.5), .07, 1.6, "tubo", "y", 8); o.cil((x, 2.62, -.5), .1, .26, "grafito", "y", 8); o.cil((x, 2.755, -.5), .05, .02, "negro", "y", 6)


def construir():
    o = Obra()
    celula(o); eje(o); torreta_proa(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    helice(o, "helice", "helice", 1.8, 5, c=.24, m="pala", punta="k_punta", cono=.36, buje=1.2, mc="tierra")
    o.copias["helice"] = [(mat(None, (s * x, y, z)), suf(f"{k}{'D' if s > 0 else 'I'}")) for k, (x, y, z) in enumerate(MOT) for s in (1, -1)]
    misil(o, 4.0, .27, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"pala": dict(c=(42, 41, 39), r=.5, me=.15, g=.06, s=.8, ba=0.), "k_punta": dict(c=(206, 150, 50), r=.6, g=.3, s=.7, ba=0.), "marca2": dict(c=(206, 198, 176), r=.55, g=.3, s=.8, ba=0.)}
ESCAPES = ()
TIROS = (4, 28, 34, 58, 64, 70, 76)
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS) + ((54, "boca_cohD"), (60, "boca_cohI"), (66, "boca_cohD"), (72, "boca_cohI"))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR), "canon": ("torre", (TOR[0], TOR[1], TOR[2] - .42)), "boca_canon": ("canon", (0, TOR[1] + 2.8, TOR[2] - .5))}
    for k, (x, y, z) in enumerate(MOT):
        H[f"helice_{k}D"], H[f"helice_{k}I"] = ("hull", (x, y, z)), ("hull", (-x, y, z))
    for n, s in (("D", 1), ("I", -1)):
        H[f"boca_coh{n}"] = ("hull", (s * COH[0], COH[1] + 1.8, COH[2]))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, [f"helice_{k}{n}" for k in range(4) for n in "DI"], 9 if a != "move" else 5)
    s = math.sin
    p["torre"] = (rot("z", {"idle": 26, "move": 8, "attack": 12}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -8, "move": 0, "attack": -10}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
