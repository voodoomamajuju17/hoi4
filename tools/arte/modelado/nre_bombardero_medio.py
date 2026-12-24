"""Bombardero de la NRE: ala en media luna, gruesa en la raíz, con seis motores adentro que respiran por una arcada de seis vanos en el borde de ataque.
Cola alta en T, bandas de lorica en el lomo, torre de popa y una bodega que se abre entera."""
from nre_estilo import *

MAR = True
PISO = -15.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(17.0, .1, -.3, .05, 1.), (15.9, .82, -.85, .75, .85), (13.2, 1.5, -1.35, 1.65, .7), (9, 1.85, -1.55, 2.25, .62), (2, 1.95, -1.55, 2.4, .58), (-5, 1.8, -1.3, 2.35, .6), (-10.5, 1.2, -.3, 2.1, .72), (-15.5, .6, .7, 1.75, .88), (-18.2, .34, 1.0, 1.55, 1.)]
ALA = [(1.6, 9.0, -4.6, .15, 2.3), (4.4, 5.4, -4.7, .18, 2.1), (7.1, 2.0, -4.9, .2, 1.6), (7.9, 1.3, -5.0, .2, 1.15), (13.0, -1.7, -6.2, .12, .7), (18.6, -4.3, -7.9, 0, .36), (20.4, -5.9, -8.5, -.04, .1)]
DER = [(0, -10.6, -17.2, 0, .62), (3.2, -13.8, -18.2, 0, .42), (6.0, -16.4, -19.6, 0, .34)]
EST = [(0, -15.4, -19.9, 0, .5), (3.2, -17.1, -20.3, .1, .36), (6.6, -19.2, -21.2, .2, .2), (7.3, -20.2, -21.5, .22, .08)]
ZE = 7.75
NAC = [(2.75, 6.95), (4.25, 5.1), (5.75, 3.25)]                  # x del eje e y de la boca de cada motor
BOM = Bombas([(f"{i}", (.42 * (-1) ** i, 3.4 - 1.15 * (i // 2), -.85), 14 + 7 * i) for i in range(8)], .95, 5.2, -2.2, -1.5)
TOR = (0, -17.6, 1.28)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "casco2", corte=3)
    plano(o, ALA, "casco", "panza")
    lorica(o, F, [7.4, 5.6, 3.8, 2.0, .2, -1.6, -3.4, -5.2, -7.0], t0=14)
    # la arcada: tres vanos escalonados siguiendo la flecha del ala
    r = .72
    for i, (x, y) in enumerate(NAC):
        yb = float(np.interp(x, [s[0] for s in ALA], [s[2] for s in ALA]))
        conducto(o, [(y, toma(x - r, x + r, -.75, 1.35)), (y - 2.6, toma(x - r, x + r, -.82, 1.5)), (yb + 3.2, toma(x - r, x + r, -.7, 1.32)), (yb + .3, toma(x - r * .85, x + r * .85, -.42, .95))], "casco", "oro", .1, .8)
        o.caja((x, y - .2, .25), (.08, .3, 1.9), "oro")
        solido(o, [[V([a, b, z]) for a, z in toma(x - r - .03, x + r + .03, -.85, 1.53)] for b in (y - 2.2, y - 2.9)], "sangre", tapas=False); solido(o, [[V([a, b, z]) for a, z in toma(x - r - .06, x + r + .06, -.82, 1.42)] for b in (y - .06, y - 1.1)], "trav", tapas=False)
        tobera(o, (x, yb + .5, .25), .6, 1.5, n=14, aro="oro")
        if i:                                                       # pilastra entre vano y vano
            o.caja((x - .75, y + .55, .2), (.22, 1.5, 2.1), "casco2", b=.05)
    # ala: canto, faja de la legión, águila, alerones
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[3:]], .09)
    pano(o, ALA, 16.2, 17.5, .04, 1., "sangre_p"); pano(o, ALA, 15.8, 16.05, .04, 1., "marca"); pano(o, ALA, 17.65, 17.9, .04, 1., "marca")
    alerones(o, ALA, 8.6, 12.4, .74); alerones(o, ALA, 12.8, 15.6, .72)
    p, a, b = marco_ala(ALA, 11.4, .44)
    aguila(o, p, a, b, 1.9, "sello", g=.13)
    o.torno((20.3, -6.6, -.02), [(.04, -2.6), (.2, -2.2), (.24, .6), (.04, 1.7)], "herraje", "y", 10, tapas=False)
    # timón de altura en media luna arriba de la deriva
    o.mover(mat(None, (0, 0, ZE))); plano(o, EST, "casco", "casco2")
    pano(o, EST, 4.6, 5.4, .05, 1., "sangre_p"); ribete(o, [(x, a + .02, z) for x, a, b, z, e in EST], .06); alerones(o, EST, .8, 4.4, .68); o.volver()
    # proa: chapas y vidriado del bombardero
    for y0, y1, m in ((14.6, 12.9, "sangre"), (12.7, 10.9, "casco"), (10.7, 8.9, "sangre")):
        o.chapa([en_piel(F, y1, -26), en_piel(F, y0, -26), en_piel(F, y0, 20), en_piel(F, y1, 20)], m, e=.1, junta=.03, ch=.04)
    cabina(o, [(14.5, .3, 1.2, 1.26), (13.6, .9, 1.4, 2.1), (12.5, 1.1, 1.62, 2.66), (11.0, 1.12, 1.95, 2.84), (9.4, .9, 2.15, 2.62)], (1, 2, 3), marco="casco2", r=.085)


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, -.1), [(.82, 15.85), (.6, 16.6), (.25, 17.3), (.03, 17.5)], "vidrio", "y", 14, tapas=False)
    for k in range(6):
        a = math.pi / 3 * k
        o.tubo([(q * math.cos(a), y, -.1 + q * math.sin(a)) for q, y in ((.83, 15.85), (.62, 16.6), (.27, 17.3))], .045, "oro", 4)
    o.torno((0, 0, -.1), [(.84, 15.75), (.9, 15.88), (.84, 16.0)], "oro", "y", 16, tapas=False)
    # deriva con el número de legión y su remate
    o.mover(mat(rot("y", -90), (0, 0, 1.7))); plano(o, DER, "casco", "casco")
    for s in (1, -1):
        for x0, x1, m in ((4.2, 4.4, "marca"), (4.45, 5.4, "sangre_p"), (5.45, 5.65, "marca")):
            q = [sobre(DER, x, f, .035) * V([1, 1, s]) for x in (x0, x1) for f in (.03, .3, .65, .99)]
            c = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
            o.malla(q, c if s > 0 else [k[::-1] for k in c], m)
    o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .08, "oro", 5); o.volver()
    o.torno((0, 0, ZE + .05), [(.05, -21.6), (.36, -20.4), (.46, -17.6), (.36, -15.2), (.05, -13.9)], "herraje", "y", 14)
    for s in (1, -1):
        texto(o, (s * .32, -15.3, 3.4), (0, s, 0), (0, 0, 1), "IX", 1.35, "marca", g=.05)
    # lomo: antena y toma de reabastecimiento; radar en la panza
    o.caja((0, 7.9, 2.35), (.4, 1.1, .3), "casco2", b=.08); o.cil((0, -8.6, 2.25), .34, .3, "tapa", "z", 12, b=.08); o.caja((0, -7.6, 2.3), (.1, .9, .7), "casco2", afina=(1, .5))
    o.loft([[V([-w, y, -1.2]), V([-w * .7, y, z]), V([w * .7, y, z]), V([w, y, -1.2])] for y, w, z in ((9.6, .2, -1.5), (8.4, .95, -2.05), (6.6, .95, -2.05), (5.7, .2, -1.5))], "antena", tapas=False)
    # torre de popa: casquete fijo
    o.cil((0, TOR[1] + .15, TOR[2]), .62, .5, "herraje", "y", 14, b=.08)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(.02, -.75), (.34, -.66), (.52, -.3), (.56, .1)], "sangre", "y", 14)
    for s in (1, -1):
        o.tubo([(s * .22, -.4, 0), (s * .22, -2.1, 0)], .075, "tubo", 8); o.cil((s * .22, -2.0, 0), .11, .35, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); torre(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    bomba(o, 3.0, .36, aro="rojo")
    BOM.colocar(o, "casco2")
    return o


MATS |= {"sangre_p": dict(c=(98, 24, 26), r=.55, g=0., s=1., ba=0., pin=True)}
ESCAPES = ()
DISPAROS = tuple((c, f"boca_{'DI'[i % 2]}") for i, c in enumerate((4, 8, 12, 78, 82, 86)))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR)}
    for n, s in (("D", 1), ("I", -1)):
        H[f"boca_{n}"] = ("torre", (s * .22, TOR[1] - 2.2, TOR[2]))
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=.7)
    p["torre"] = (rot("z", 24 * math.sin(w)) @ rot("x", 8 * math.sin(2 * w)), (0, 0, 0))
    BOM.pose(p, a, f)
    return p
