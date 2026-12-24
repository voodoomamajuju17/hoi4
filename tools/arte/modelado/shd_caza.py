"""Caza del SHD: hoja de ginkgo. Sin cola: un ala en dos quiebres que se abre hacia atrás, tres motores uno al lado del otro y toda la punta del ala que
gira entera para gobernar. Es grande para ser un caza porque lleva los misiles adentro y manda a los drones que vuelan con él."""
from naval import *
from aereo import *
from efe_estilo import Salva, misil
from shd_apoyo_cercano import MATS as MB, compuerta

MAR = True
PISO = -14.
TEXTURAS = (2048, 1024, 1024)
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MB, "casco": {**MB["casco"], "c": (74, 86, 87), "c2": (60, 71, 73)}, "panza": {**MB["panza"], "c": (126, 135, 134)},
        "vidrio": dict(c=(78, 60, 30), r=.12, me=.6, g=0., s=.1, ba=0.), "vena": dict(c=(46, 66, 62), r=.6, g=.1, s=.8, ba=0., pin=True)}
F = [(16.4, .05, .06, .2, 1.), (15.0, .56, -.34, .66, .95), (12.4, 1.08, -.7, 1.24, .8), (9.0, 1.42, -.92, 1.86, .66), (4.5, 2.1, -1.0, 2.12, .52), (-1.0, 2.6, -.96, 1.98, .46), (-5.4, 2.5, -.74, 1.56, .46), (-8.2, 2.25, -.5, 1.12, .5)]
ALA = [(1.0, 11.2, -7.9, .3, .8), (2.3, 7.4, -8.3, .3, .95), (4.2, 2.4, -11.0, .28, .92), (6.8, -1.4, -12.6, .24, .68), (9.4, -4.2, -12.3, .2, .44)]          # la hoja: el motor queda en la muesca
PIV = (9.48, -8.2, .2)
PUN = [(0, 3.9, -3.9, 0, .42), (2.4, 1.7, -2.6, .02, .27), (4.4, -.4, -1.7, .04, .13), (5.0, -1.4, -1.9, .05, .04)]       # punta móvil, medida desde el pivote
BAY = {"A": (.72, 3.4, -.72), "B": (1.62, .2, -.7)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z), 0, 0, c, (s * (x + .4), y, -1.0 if n == "A" else -.98), "y", -100 * s) for n, s, c in (("A", 1, 10), ("A", -1, 18), ("B", 1, 44), ("B", -1, 52)) for x, y, z in (BAY[n],)],
            rumbo_final=2., vuelo=30, v0=.5, v1=3.6, caida=1.5, giro=(8, 20))
TIROS = (2, 5, 28, 31, 34, 37, 70, 73, 76, 79)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza")
    # borde de jade, nervaduras de la hoja y la compuerta
    pano(o, ALA, 2.5, 9.35, .0, .11, "jade_p", nx=5); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .06, "jade", 5)
    for x0, f0, x1 in ((2.85, .4, 3.7), (3.3, .28, 5.0), (4.2, .19, 6.5), (5.4, .16, 8.0), (7.0, .15, 9.1)):
        o.tubo([sobre(ALA, x0 + (x1 - x0) * t, f0 + (.74 - f0) * t, .012) for t in (0, .33, .66, 1)], .028, "negro", 3)
    pano(o, ALA, 2.75, 9.2, .8, .83, "vena", nx=3)
    compuerta(o, lambda x, y, g: en_ala(ALA, 7.0 + 1.45 * x, -6.6 + 1.45 * y, g))
    alerones(o, ALA, 3.2, 6.1, .87); alerones(o, ALA, 6.4, 9.1, .85)
    # tomas bajo el borde del ala, a los lados de la cabina
    S = [(y, [(xa, z0), (xb - .25, z0), (xb, z0 + .5), (xb - .1, z1), (xa, z1)]) for y, xa, xb, z0, z1 in ((8.6, 1.3, 2.6, -1.02, .5), (5.0, 1.2, 2.85, -1.16, .5), (-1.0, 1.2, 2.9, -1.1, .4), (-6.0, 1.0, 2.3, -.76, .3))]
    conducto(o, S, "casco2", "jade", .08, .8)
    # proa: radar, chapas y cabina de una pieza con marco fino
    faja(o, F, 15.9, 14.6, "antena", -30, 90, g=.02, ny=3)
    for y0, y1 in ((13.9, 12.5), (12.3, 10.9), (10.7, 9.3)):
        o.chapa([en_piel(F, y1, -20), en_piel(F, y0, -20), en_piel(F, y0, 18), en_piel(F, y1, 18)], "casco2", e=.07, junta=.03, ch=.03)
    cabina(o, [(13.6, .2, .98, 1.02), (12.6, .62, 1.08, 1.78), (11.2, .8, 1.3, 2.4), (9.6, .82, 1.62, 2.58), (8.0, .7, 1.84, 2.42), (6.6, .4, 1.98, 2.2)], (1, 4), marco="casco2", r=.06)
    # bodegas: brocal de las dos tapas de cada lado
    for x, y, z in BAY.values():
        o.caja((x, y, -1.0), (.86, 4.3, .06), "grafito")
    # toberas chatas: media del centro y una entera a cada lado
    tobera_plana(o, 1.55, -7.9, .32, 1.3, .62, 1.9, "acero", "grafito")
    o.caja((.42, -8.8, .84), (.84, 1.9, .1), "acero"); o.caja((.42, -8.8, .06), (.84, 1.9, .1), "acero"); o.caja((.4, -9.0, .45), (.8, .05, .7), "negro"); o.caja((.84, -8.7, .45), (.1, 1.6, .72), "acero")
    for k in range(3):
        faja(o, F, -5.7 - .5 * k, -5.92 - .5 * k, "marca", 30, 66)
    # riel del pivote
    o.caja((9.43, -8.2, .2), (.1, 7.8, .36), "grafito", b=.03)


def punta(o):
    """Punta de ala que gira entera; origen en el eje."""
    o.en("punta", "punta")
    plano(o, PUN, "jade", "jade_o")
    o.malla([sobre(PUN, 0, f) for f in (0, .06, .3, .65, 1.)] + [(0, -3.9, -.03), (0, 0, -.14), (0, 3.12, -.126)], [tuple(range(8)), tuple(range(8))[::-1]], "grafito")
    for k in range(3):
        pano(o, PUN, .8 + .55 * k, 1.07 + .55 * k, .04, 1., "marca")
    o.cil((.02, 0, 0), .2, .34, "acero", "x", 12); o.caja((4.86, -1.5, .05), (.12, .5, .1), "luz")


def eje(o):
    o.en("medio", "hull")
    o.tubo([(0, 16.2, .13), (0, 17.8, .13)], .045, "acero", 6)
    # tercera toma, sobre el lomo, y la espina que la sigue
    S = [(y, [(-w, z0), (w, z0), (w * .92, z0 + (z1 - z0) * .6), (w * .55, z1), (-w * .55, z1), (-w * .92, z0 + (z1 - z0) * .6)]) for y, w, z0, z1 in ((5.6, .92, 1.75, 2.86), (3.4, 1.02, 1.7, 3.0), (-1.6, .95, 1.6, 2.7), (-5.4, .7, 1.2, 1.95), (-8.0, .5, .8, 1.25))]
    conducto(o, S, "casco2", "jade", .07, .7); o.caja((0, 5.3, 2.3), (.08, .5, 1.0), "jade")
    o.caja((0, 1.2, 2.94), (.5, 2.6, .1), "antena", b=.03); o.caja((0, -3.2, 2.62), (.09, 1.0, .5), "casco2", afina=(1, .5))
    for s in (1, -1):
        for k in range(4):
            o.caja((s * 1.7, -2.2 - .55 * k, 1.86 - .04 * k), (.8, .16, .1), "negro")
        o.caja((s * 1.7, 2.6, 2.02), (.5, 1.2, .12), "antena", b=.03)
    bola_optica(o, (0, 12.6, -.62), .32, .1)
    cifra_ala(o, ALA, 4.5, .66, "27", 1.35, "marca", g=.05)
    # cañón en la raíz del ala izquierda
    o.caja((-2.0, 7.7, .72), (.4, 2.6, .36), "grafito", b=.08); o.tubo([(-2.0, 8.8, .72), (-2.0, 10.6, .72)], .085, "tubo", 8); o.cil((-2.0, 10.5, .72), .12, .4, "tubo", "y", 8)


def tapa(o):
    """Compuerta de bodega; bisagra en el origen, la hoja va hacia adentro (-X)."""
    o.en("tapa", "tapa")
    o.caja((-.4, 0, -.05), (.78, 4.2, .09), "panza", b=.02); o.caja((-.4, 0, .02), (.6, 3.8, .05), "grafito")


def construir():
    o = Obra()
    celula(o); eje(o); punta(o); tapa(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["punta"] = [(mat(None, PIV), suf("D")), (ESX @ mat(None, PIV), suf("I"))]
    o.copias["tapa"] = [((np.eye(4) if it[0][-1] == "D" else np.eye(4)) @ mat(None, it[5]) @ (np.eye(4) if it[0][-1] == "D" else ESX), SAL.tapa(it[0])) for it in SAL.lista]
    misil(o, 3.9, .22)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "punta_D": ("hull", PIV), "punta_I": ("hull", (-PIV[0], *PIV[1:])), "boca_canon": ("hull", (-2.0, 10.8, .72))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=2.)
    k, n = {"idle": (5, 1), "move": (4, 2), "attack": (10, 2)}[a]
    for h, s in (("punta_D", 1), ("punta_I", -1)):
        p[h] = (rot("x", s * k * math.sin(n * w) + .4 * k * math.sin(w + .9)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
