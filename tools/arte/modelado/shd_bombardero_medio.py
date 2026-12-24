"""Bombardero del SHD: alas unidas. La de adelante va en flecha hacia atrás, la de la cola en flecha hacia adelante, y se juntan en la punta: vistas desde
arriba dibujan un rombo hueco. Una sostiene a la otra, así que son largas, finas y llegan lejos. Adelante, la proa de vidrio de los viejos bombarderos."""
from naval import *
from aereo import *
from shd_apoyo_cercano import MATS as MB, compuerta

MAR = True
PISO = -14.
TEXTURAS = (2048, 1024, 1024)
ANIMS = {"idle": 96, "move": 48, "attack": 96}
MATS = {**MB, "casco": {**MB["casco"], "c": (104, 114, 112), "c2": (88, 99, 98)}}
F = [(17.2, .3, -.5, .36, .95), (16.4, .82, -.98, .84, .9), (14.8, 1.24, -1.34, 1.3, .84), (11.5, 1.52, -1.56, 1.86, .78), (5, 1.66, -1.62, 1.98, .72), (-3, 1.64, -1.5, 1.98, .72), (-9, 1.36, -.8, 1.86, .78), (-14, .86, .1, 1.6, .9), (-16.4, .5, .56, 1.36, 1.)]
DEL = [(1.2, 7.6, 1.6, -.5, 1.35), (4.0, 5.9, .9, -.28, 1.1), (9.0, 2.6, -1.0, .16, .74), (14.0, -1.0, -3.6, .7, .46), (17.6, -3.7, -5.6, 1.12, .3)]
TRA = [(.1, -11.6, -16.0, 5.0, .62), (4.0, -9.6, -13.2, 4.2, .52), (9.0, -7.0, -10.0, 3.12, .4), (14.0, -4.5, -6.9, 2.06, .3), (17.6, -2.7, -4.7, 1.3, .22)]
DER = [(0, -5.0, -15.4, 0, .75), (1.8, -8.0, -15.8, 0, .58), (3.6, -10.8, -16.4, 0, .42)]
MOT = (3.3, -5.4, 1.75)
BOM = Bombas([(f"{i}", (.42 * (-1) ** i, 4.4 - 1.15 * (i // 2), -.85), 12 + 8 * i) for i in range(8)], .95, 6.2, -1.6, -1.56)
TOR = (0, -15.9, .96)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, DEL, "casco", "panza"); plano(o, TRA, "jade", "jade_o")
    # nudo de la punta: un huso que abrocha las dos alas
    o.torno((17.7, -4.1, 1.2), [(.03, -3.6), (.22, -2.8), (.36, -1.0), (.36, .9), (.2, 2.4), (.03, 3.1)], "casco2", "y", 12)
    for y in (.5, -.7):
        o.torno((17.7, -4.1, 1.2), [(.375, y), (.375, y - .2)], "marca", "y", 12, tapas=False)
    o.caja((17.7, -.9, 1.2), (.14, .3, .14), "luz")
    # ala de adelante: borde de jade, líneas de agua, compuerta, alerones
    o.tubo([(x, a + .02, z) for x, a, b, z, e in DEL], .055, "jade", 5)
    pano(o, DEL, 2.4, 5.8, .14, .7, "jade_p", nx=3)
    for k in range(3):
        pano(o, DEL, 13.2 + .55 * k, 13.45 + .55 * k, .06, 1., "marca")
    compuerta(o, lambda x, y, g: en_ala(DEL, 8.4 + 1.12 * x, 1.05 + 1.12 * y, g))
    alerones(o, DEL, 2.2, 6.6, .78); alerones(o, DEL, 6.9, 12.6, .8); alerones(o, TRA, 1.2, 7.0, .7); alerones(o, TRA, 7.4, 13.2, .68)
    for x in (4.6, 11.4):
        s = sobre(DEL, x, .9); o.caja((x, s[1], s[2] - .42), (.16, 1.8, .26), "casco2", b=.04)
    pano(o, TRA, 13.6, 13.85, .05, 1., "marca"); pano(o, TRA, 14.15, 14.4, .05, 1., "marca")
    # carenado de la raíz del ala
    o.loft([[V([1.2, y, -.95 * k]), V([1.75 * k + .3, y, -.6]), V([1.6 * k + .3, y, .2 * k]), V([1.2, y, .7 * k])] for y, k in ((8.8, .7), (6.4, 1.), (2.0, 1.), (-.8, .7))], "casco", tapas=False)
    # brazos de los motores
    x, y, z = MOT
    o.loft([[V([.7, y + a, z - .5]), V([x - .9, y + a * .9, z - .3]), V([x - .9, y + a * .9, z + .1]), V([.7, y + a, z + .1])] for a in (1.7, .8, -1.2, -2.2)][::-1], "casco2", tapas=True)
    # cabina de mando arriba, proa de vidrio con cuadernas abajo
    cabina(o, [(15.0, .3, 1.16, 1.2), (14.2, .86, 1.24, 2.02), (12.9, 1.02, 1.4, 2.46), (11.4, .98, 1.66, 2.5), (10.0, .6, 1.84, 2.2)], (1, 2, 3), marco="casco2", r=.07)
    ys = (17.12, 16.62, 15.9, 15.1)
    for y0, y1 in zip(ys, ys[1:]):
        for t0, t1 in ((-87, -50), (-45, -9), (-4, 32)):
            faja(o, F, y0 - .04, y1 + .04, "vidrio", t0, t1, g=.05, ny=2, nt=4)
    for y in ys:                                                   # cuadernas de la proa
        o.tubo([en_piel(F, y, t, .04) for t in range(-90, 41, 10)], .045, "casco2", 4)
    for t in (-47.5, -6.5, 34):
        o.tubo([en_piel(F, y, t, .04) for y in ys], .045, "casco2", 4)
    for k in range(6):                                             # ventanillas de la tripulación
        q = en_piel(F, 8.6 - 1.5 * k, 12); o.cil((q[0] - .02, q[1], q[2]), .19, .16, "vidrio", "x", 10); o.cil((q[0] - .05, q[1], q[2]), .25, .14, "acero", "x", 10)
    for k in range(3):
        faja(o, F, -11.3 - .6 * k, -11.6 - .6 * k, "marca", -70, 90)
    faja(o, F, 8.9, 8.6, "jade_p", -60, 90)


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, -.07), [(.3, 17.18), (.2, 17.4), (.02, 17.5)], "vidrio", "y", 12, tapas=False); o.tubo([(0, 16.0, 1.1), (0, 18.4, 1.16)], .045, "acero", 6)
    # deriva: nace en el lomo y sostiene el ala de atrás
    o.mover(mat(rot("y", -90), (0, 0, 1.5))); plano(o, DER, "casco", "casco", punta=False); o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .07, "jade", 5)
    o.tubo([(.9, -13.6, .24), (3.2, -14.9, .16)], .03, "negro", 4); o.tubo([(.9, -13.6, -.24), (3.2, -14.9, -.16)], .03, "negro", 4)
    o.volver()
    o.torno((0, 0, 5.1), [(.03, -17.2), (.24, -16.6), (.4, -14.6), (.36, -12.2), (.03, -10.4)], "casco2", "y", 12); o.caja((0, -17.05, 5.1), (.12, .3, .12), "luz")
    cifra_deriva(o, .33, -11.7, 2.7, "14", 1.35, "marca", g=.05)
    # lomo: radar, domo de satélite, toma de reabastecimiento
    o.loft([[V([-w, y, z - .2]), V([-w * .7, y, z + .14]), V([w * .7, y, z + .14]), V([w, y, z - .2])] for y, w, z in ((8.8, .3, 2.0), (6.6, .7, 2.12), (1.0, .7, 2.12), (-2.6, .3, 1.98))][::-1], "casco2", tapas=False)
    o.caja((0, 4.4, 2.3), (.8, 2.0, .1), "antena", b=.03); o.cil((0, 1.4, 2.34), .4, .3, "linea", "z", 14, b=.09); o.caja((0, -1.6, 2.35), (.09, 1.1, .6), "casco2", afina=(1, .5))
    # radar de bombardeo, bajo la proa
    o.torno((0, 12.6, -1.5), [(.02, -.62), (.56, -.5), (.82, -.2), (.86, .1)], "antena", "z", 16, tapas=False)
    bola_optica(o, (0, 9.6, -1.5), .4, .12)


def torre(o):
    """Cola: dos cañones a control remoto."""
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(.5, .5), (.52, 0), (.42, -.4), (.2, -.6), (.02, -.64)], "casco2", "y", 14)
    for s in (.2, -.2):
        o.tubo([(s, -.3, 0), (s, -2.2, 0)], .07, "tubo", 8); o.cil((s, -2.1, 0), .1, .34, "tubo", "y", 8)
    o.cil((0, -.55, .24), .13, .2, "vidrio", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); torre(o)
    barquilla(o, 1.34, 6.6, m="casco", labio="jade")
    P = {"D": MOT, "I": (-MOT[0], *MOT[1:])}
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["motor"] = [(mat(None, p), igual) for p in P.values()]; o.copias["fan"] = [(mat(None, p), suf(k)) for k, p in P.items()]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    bomba(o, 3.0, .36, aro="naranja")
    BOM.colocar(o, "panza")
    return o


ESCAPES = ()
DISPAROS = tuple((c, "boca_cola") for c in (4, 7, 10, 34, 37, 40, 78, 81, 84, 87))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "fan_D": ("hull", MOT), "fan_I": ("hull", (-MOT[0], *MOT[1:])), "torre": ("hull", TOR), "boca_cola": ("torre", (0, TOR[1] - 2.4, TOR[2]))}
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["fan_D", "fan_I"], 5, peso=.9)
    s = math.sin
    p["torre"] = (rot("z", {"idle": 16, "move": 6, "attack": 20}[a] * s(w)) @ rot("x", {"idle": 6, "move": 3, "attack": 9}[a] * s(2 * w)), (0, 0, 0))
    BOM.pose(p, a, f)
    return p
