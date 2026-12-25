"""Apoyo cercano del Liberculto, el Sembrador: "salió el sembrador a sembrar". Un dron cañonero de doble larguero con la hélice atrás, la forma que Kiev viene mejorando hace
ochenta años. Lleva una rotativa pesada bajo la proa y ocho semillas colgadas del ala: drones de cuatro rotores que se sueltan, bajan un poco y salen a buscar solos dónde caer."""
from lib_aire import *

VISTAS = {"tres_cuartos": ((-27, 40, 17), (0, -1.2, .4), 74), "arriba": ((-14, 24, 48), (0, -1, 0), 74), "costado": ((52, 6, 7), (0, -1.6, .4), 80), "atras": ((26, -38, 17), (0, -2, .4), 74), "cerca": ((-16, 34, 3), (0, 0, 0), 84)}
F = [(10.2, .02, -.1, .02, 1), (10.05, .5, -.62, .46, .95), (9.4, .96, -1.1, .98, .88), (8.0, 1.3, -1.42, 1.4, .82), (5.6, 1.5, -1.55, 1.72, .78), (2.0, 1.56, -1.5, 1.95, .76), (-2.0, 1.5, -1.3, 1.9, .78), (-5.0, 1.2, -.9, 1.62, .84), (-7.2, .78, -.4, 1.15, .95)]
ALA = [(1.0, 2.7, -2.2, 1.25, 1.15), (4.0, 2.2, -2.1, 1.35, .95), (9.0, 1.1, -1.7, 1.75, .6), (13.4, -.2, -1.6, 2.25, .32), (14.2, -.75, -1.6, 2.36, .12)]
XB, ZL = 4.1, 1.3                                                     # largueros
COLA = [(0, -12.0, -14.6, 0, .34), (3.3, -12.7, -14.7, 0, .26), (5.5, -13.2, -14.8, 0, .16)]
VT = (XB, ZL + .2)                                                     # arranque de la V invertida: se juntan arriba, en ojiva
HEL = (0, -7.5, .4)
CAN = (0, 5.2, -2.05)
LG = 5.0
XS = (6.0, 7.75, 9.5, 11.25)
SEM = Salva([(f"{k}{n}", (s * x, .1 - .1 * k, .55 + .055 * k * (k + 1)), 0, -s * 3, 30 + 7 * k + (3 if s < 0 else 0), None, "x", 0) for k, x in enumerate(XS) for s, n in ((1, "D"), (-1, "I"))],
            rumbo_final=-9., vuelo=30, v0=.12, v1=2.6, caida=.42, fijo=True, giro=(7, 20))


def semilla(o):
    """Dron de un solo uso: carga hueca a lo largo, cuatro brazos y un ojo. Nariz +Y."""
    o.en("misil", "misil"); o.torno((0, 0, 0), [(.12, -.8), (.24, -.7), (.26, .3), (.2, .62), (.07, .86), (.01, .9)], "casco2", "y", 10); o.cil((0, .1, 0), .272, .16, "ambar", "y", 10); o.caja((0, -.2, .27), (.3, .7, .16), "papel", b=.04)
    for s in (1, -1):
        for t in (1, -1):
            o.tubo([(0, -.1 + .15 * t, .22), (s * .62, -.1 + .62 * t, .3)], .05, "grafito", 4); o.torno((s * .62, -.1 + .62 * t, .33), [(.4, -.04), (.44, 0), (.4, .04), (.36, 0)], "negro2", "z", 12, cerrado=True, tapas=False); o.caja((s * .62, -.1 + .62 * t, .34), (.7, .07, .02), "acero"); o.caja((s * .62, -.1 + .62 * t, .35), (.07, .7, .02), "acero")
    o.en("llama", "llama"); o.cil((0, .5, -.22), .08, .1, "neon", "z", 8)


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "casco", "casco2", 12, 4)
    for y in (7.0, 4.4, -.4, -3.6, -5.8):
        faja(o, F, y + .03, y - .03, "negro", -90, 90, .012, 1, 12)
    faja(o, F, 7.0, 6.86, "ambar", -90, 90, .03, 1, 12); faja(o, F, -5.8, -6.7, "malva", -90, 90, .02, 1, 12)
    for y, t, w, h, m in ((5.7, 8, 1.9, 1.1, "casco2"), (3.2, -22, 1.7, .9, "casco2"), (-4.6, 12, 1.5, .9, "casco2")):
        q = en_lado(F, y, t); C = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 - .2), (w / 2 - .2, h / 2), (-w / 2, h / 2)]; pegar(o, q, densa(C, .4), m, .04, 3); [o.bulon(tuple(q(a * w * .42, b * h * .36, .045)), unir_(q(0, 0, 1) - q(0, 0, 0)), "grafito", .05, .04) for a in (1, -1) for b in (1, -1)]
    # ala
    plano(o, ALA, "casco", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .06, "ambar", 5); alerones(o, ALA, 4.8, 8.6, .74); alerones(o, ALA, 9.2, 13.0, .7); pano(o, ALA, 12.2, 13.3, .02, 1., "malva"); pano(o, ALA, 11.9, 12.05, .02, 1., "aviso")
    for x in (2.6, 5.4, 8.9):
        o.tubo([sobre(ALA, x, .03, .012), sobre(ALA, x, .97, .012)], .025, "negro", 3)
    # soportes de las semillas y cohetes
    for k, x in enumerate(XS):
        z = float(np.interp(x, [s[0] for s in ALA], [s[3] for s in ALA])); pilon(o, x, .0, .98 + .055 * k * (k + 1), z, 1.7, .13)
    # larguero: del ala a la cola
    o.torno((XB, 0, ZL), [(.02, 3.6), (.3, 3.2), (.46, 2.2), (.5, 0), (.42, -5), (.32, -11), (.26, -14.4), (.05, -14.9)][::-1], "casco", "y", 14); [o.torno((XB, 0, ZL), [(r + .01, y - .05), (r + .03, y), (r + .01, y + .05)], "ambar", "y", 14, tapas=False) for r, y in ((.455, -3.0), (.33, -10.6))]; o.cil((XB, 3.45, ZL), .16, .3, "vidrio", "y", 10)
    o.losa([(-11.8, ZL - .1), (-14.4, ZL - .1), (-14.7, ZL - 1.9), (-13.7, ZL - 2.0)][::-1], XB - .07, XB + .07, "casco2", ch=.03)
    en_v(o, COLA, VT, 180 - 47, "casco", "casco", "ambar", .05)
    # toma ojival a cada lado del lomo
    S = [(y, [(x * k + 1.05 * (1 - k) + dx, z * k + 1.7 * (1 - k)) for x, z in boca_ojival(1.0, 1.35, 2.75, 1.05)]) for y, k, dx in ((-1.0, 1., .1), (-2.4, 1.02, .02), (-4.6, .75, -.25), (-6.4, .4, -.55))]; conducto(o, S, "casco", "ambar", .06, .6)


def eje(o):
    o.en("medio", "hull"); cruz_sensor(o, en_punta(F, 0, .0), 1.9, w=.13)
    o.tubo([(0, 10.1, -.1), (0, 11.6, -.1)], .04, "acero", 5)
    o.torno((0, .5, 0), [(1.16, 1.75), (1.16, 2.1), (1.08, 2.17), (.01, 2.17)], "casco2", "z", 28, tapas=False); emblema(o, lambda x, y, g=0.: V([x, .5 + y, 2.19 + g]), 1.02)
    bola_optica(o, (0, 8.0, -1.35), .5, .12); [antena_l(o, (x, y, 1.9), 1.5) for x, y in ((0, 2.9), (0, -3.6))]
    # montante de la rotativa y tambor de munición
    o.caja((0, 3.9, -1.75), (1.0, 3.2, .8), "casco2", b=.16); o.cil((0, 2.0, -1.95), .72, 1.6, "caja_m", "y", 16, b=.08); o.cil((0, 2.0, -1.95), .74, .2, "ambar", "y", 16)
    [o.caja((0, y, -2.05), (.9, .3, .9), "grafito", b=.05) for y in (4.6, 5.7)]
    # punta de la ojiva de cola
    o.losa([(-12.9, 5.3), (-14.8, 5.3), (-14.6, 6.1), (-13.6, 6.0)][::-1], -.16, .16, "malva", ch=.05); o.caja((0, -14.8, 5.7), (.2, .14, .2), "neon", b=.03)


def letras(o):
    """Los rótulos van en juego propio, sin espejar: se leen de los dos lados."""
    o.en("letras", "hull")
    leyenda(o, lambda u, v, g=0.: en_alas(ALA, 8.2 + u, .1 + v - .09 * u, .02 + g), "PROPIEDAD PRIVADA", .5); no_pisar(o, lambda u, v, g=0.: en_alas(ALA, -6.8 + u, -.45 + v + .08 * u, .02 + g), .36)
    q = lambda u, v, g=0.: V([-u, 3.9 - v, en_piel(F, 3.9 - v, 90)[2] - .17 * u * u + g]); leyenda(o, lambda u, v, g=0.: q(-u, -v, g), "§12", .8)


def construir():
    o = Obra(); celula(o); eje(o); letras(o); rotativa(o, "mini", "hull", "rotor", "rotor", L=LG, R=.4, r=.14); semilla(o); SEM.colocar(o)
    helice(o, "helice_a", "helice_a", 2.75, 5, .15, "grafito", "ambar", .42, .8); helice(o, "helice_b", "helice_b", 2.6, 5, .15, "grafito", "ambar", .36, .8, mano=-1)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["mini"] = o.copias["rotor"] = [(mat(None, CAN), igual)]
    o.copias["helice_a"] = [(mat(rot("z", 180), HEL), igual)]; o.copias["helice_b"] = [(mat(rot("z", 180), V(HEL) - Y * .85), igual)]
    o.copias["letras"] = [(np.eye(4), igual)]
    return o


ESCAPES = ()
RAF = tuple(range(6, 26)) + tuple(range(70, 86))
DISPAROS = tuple((c, "boca_canon") for c in RAF[::2])


def huesos():
    H = {"hull": (None, (0, 0, 0)), "rotor": ("hull", CAN), "boca_canon": ("hull", (0, CAN[1] + LG + .6, CAN[2])), "helice_a": ("hull", HEL), "helice_b": ("hull", (0, HEL[1] - .85, HEL[2]))}
    SEM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.7)
    for h, k in (("helice_a", 1), ("helice_b", -1)):
        p[h] = (rot("y", k * 72 * 13 * f if f else 0), (0, 0, 0))
    p["rotor"] = (rot("y", 1800 * suave(f, 2, 90)) if a == "attack" else np.eye(3), (0, 0, 0))
    if a == "attack":
        R, d = p["hull"][:2]; p["hull"] = (R @ rot("x", -5 * (suave(f, 0, 8) - suave(f, 86, 95))), (d[0], d[1] - .04 * (f % 2) * (f in RAF), d[2]))
    SEM.pose(p, a, f)
    return p
