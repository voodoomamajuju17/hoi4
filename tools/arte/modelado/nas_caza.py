"""Caza del NAS: un delta de altura para salir de pistas cortas a cuatro mil metros. El borde de fuga baja en escalera, como los andenes y como la chakana;
canard turquesa pegado al ala, dos motores y guarda tejida en las derivas."""
from nas_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(15.6, .05, -.12, .06, 1.), (14.2, .5, -.48, .5, .94), (11.6, .95, -.85, 1.15, .8), (8, 1.22, -1.05, 1.75, .7), (2.5, 1.45, -1.08, 1.8, .58), (-4, 1.5, -1.0, 1.6, .54), (-8.8, 1.45, -.85, 1.3, .6), (-10.8, 1.36, -.72, 1.12, .66)]
_a = lambda x: 5.6 - 1.0 * x - .018 * x * x
ESC = [(1.2, -10.4), (3.6, -10.4), (3.63, -9.1), (5.9, -9.1), (5.93, -7.8), (8.0, -7.8), (8.03, -6.7), (9.4, -6.7), (9.75, -6.8)]
ALA = [(x, _a(x), b, .02 - .02 * x, 1.1 * (1 - x / 10.6) + .08) for x, b in ESC]
CAN_ = [(1.0, 9.6, 7.0, .62, .3), (3.6, 7.3, 6.0, .8, .18), (4.3, 6.4, 5.8, .84, .07)]
DER = [(0, -6.4, -10.6, 0, .36), (2.6, -8.7, -11.4, 0, .26), (4.4, -10.6, -12.2, 0, .14), (4.8, -11.4, -12.4, 0, .06)]
DP = (2.45, .3, 72)                                               # arranque y abertura de las derivas
PIL = {"A": (3.3, -2.2, -1.1), "B": (6.2, -4.6, -1.05)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .28), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 10), ("A", -1, 18), ("B", 1, 40), ("B", -1, 48)) for x, y, z in (PIL[n],)],
            rumbo_final=2., vuelo=30, v0=.6, v1=3.6, caida=1.1, fijo=True, giro=(8, 20), adentro=.8 * 4.2)
TIROS = (2, 5, 8, 28, 31, 34, 66, 69, 72, 75, 78)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza")
    plano(o, CAN_, "turq", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in CAN_], .045, "oro", 4)
    # los escalones, con canto de pizarra; el borde de ataque, de oro
    for i in (1, 3, 5):
        x0, x1 = ALA[i][0], ALA[i + 1][0]
        o.caja((x0 + .03, (ALA[i][2] + ALA[i + 1][2]) / 2, ALA[i][3] + .02), (.12, ALA[i + 1][2] - ALA[i][2], .16), "casco2")
    for i, (x0, x1) in enumerate(((1.6, 3.6), (3.75, 5.9), (6.05, 8.0), (8.15, 9.6))):
        f0 = 1 - 1.0 / (float(np.interp((x0 + x1) / 2, [s[0] for s in ALA], [s[1] - s[2] for s in ALA])))
        pano(o, ALA, x0, x1, f0, 1., "casco2", g=.035); o.tubo([sobre(ALA, x0, f0, .05), sobre(ALA, x1, f0, .05)], .03, "negro", 4)
    o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .07, "oro", 5)
    # sol en el ala y guarda en la punta
    p, a, b = marco_ala(ALA, 4.35, .52)
    n = np.cross(a, b)
    inti(o, lambda x, y, g: p + a * x * 1.12 + b * y * 1.12 + n * (g + .1))
    greca(o, lambda u, v, g: sobre(ALA, 7.95 - 1.15 * (1 - v), .05 + .78 * u, g), 4)
    # tomas de aire: rectangulares, separadas del fuselaje, labio de oro
    S = [(y, [(xa, z0), (xb, z0 + .15), (xb, z1 - .2), (xa, z1)]) for y, xa, xb, z0, z1 in ((7.2, 1.35, 2.5, -.95, .95), (3.6, 1.2, 2.75, -1.1, 1.15), (-2.5, 1.2, 2.6, -1.0, 1.1), (-9.6, .9, 1.7, -.75, .8))]
    conducto(o, S, "casco", "oro", .08, .8)
    o.caja((1.3, 6.4, 0), (.12, 1.6, 1.5), "casco2"); solido(o, [[V([x + (.03 if x > 2 else 0), y, z * 1.02]) for x, z in ((1.2, -1.1), (2.76, -.95), (2.76, .96), (1.2, 1.16))] for y in (3.4, 2.7)], "turq", tapas=False)
    # derivas con guarda
    en_v(o, DER, DP[:2], DP[2], "casco", "casco", "oro", .05)
    o.mover(mat(rot("y", -DP[2]), (DP[0], 0, DP[1]))); greca(o, lambda u, v, g: sobre(DER, 1.5 + 1.0 * v, .04 + .92 * u, g), 3)
    pano(o, DER, 3.6, 4.7, .03, 1., "t_turq", g=.035); o.tubo([sobre(DER, .7, .74, .02), sobre(DER, 4.2, .74, .02)], .03, "negro", 4); o.volver()
    tobera(o, (.74, -10.4, .2), .72, 1.7, n=14, aro="oro")
    # chapas de la proa, cabina, pilones
    for y0, y1 in ((12.9, 11.4), (11.2, 9.7)):
        o.chapa([en_piel(F, y1, -24), en_piel(F, y0, -24), en_piel(F, y0, 14), en_piel(F, y1, 14)], "casco2", e=.07, junta=.03, ch=.02)
    cabina(o, [(12.4, .2, .95, 1.0), (11.4, .66, 1.14, 1.85), (10.0, .84, 1.42, 2.42), (8.4, .84, 1.62, 2.52), (6.8, .66, 1.72, 2.26), (5.4, .3, 1.78, 1.92)], (1, 3), marco="casco2", r=.055)
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, -.12, 2.2, .16)


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, -.03), [(.52, 14.1), (.3, 14.8), (.1, 15.6)], "turq", "y", 14, tapas=False); o.tubo([(0, 15.5, -.03), (0, 17.2, -.03)], .045, "acero", 6)
    # lomo de pizarra con la guarda del linaje
    o.loft([[V([-w, y, z - .12]), V([-w * .7, y, z + .1]), V([w * .7, y, z + .1]), V([w, y, z - .12])] for y, w, z in ((5.2, .28, 1.82), (3.0, .62, 1.86), (-4.0, .62, 1.62), (-9.0, .35, 1.28))][::-1], "casco2", tapas=False)
    greca(o, lambda u, v, g: V([-.4 + .8 * v, 2.4 - 5.6 * u, 1.955 - .2 * u + g]), 6)
    bola_optica(o, (0, 11.0, -.8), .3, .1); o.caja((0, -5.6, 1.68), (.1, .9, .42), "casco2", afina=(1, .5)); o.caja((0, -10.6, .2), (.4, 1.6, 1.0), "casco2", b=.1)
    o.torno((0, 0, .2), [(.02, -13.2), (.12, -12.8), (.2, -11.2)], "casco2", "y", 8, tapas=False); o.cil((0, -13.15, .2), .07, .16, "luz", "y", 6)
    cifra_ala(o, ALA, 3.45, .2, "7", 1.15, "marca", g=.05)
    # cañón en la raíz izquierda
    o.caja((-1.02, 9.2, -.62), (.36, 2.0, .36), "grafito", b=.06); o.tubo([(-1.02, 10.0, -.62), (-1.02, 11.6, -.62)], .075, "tubo", 8)


def construir():
    o = Obra()
    celula(o); eje(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    misil(o, 4.2, .24, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "boca_canon": ("hull", (-1.02, 11.8, -.62))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.8)
    SAL.pose(p, a, f)
    return p
