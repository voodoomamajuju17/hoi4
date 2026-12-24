"""Bombardero naval del EFE, clase Fragata (el ave): ala de gaviota larga y quebrada, turbinas sobre el ala lejos de la espuma, cola en V
y cuatro misiles antibuque pesados colgados."""
from efe_estilo import *

MAR = True
PISO = -14.
MATS = {**MATS, "casco": {**MATS["casco"], "cm": .13}, "alerta": dict(c=(186, 116, 44), r=.6, g=.1, s=.7, ba=0.)}
F = [(15.6, .05, .25, .4, 1.), (14.4, .62, -.3, .95, .9), (12.4, 1.15, -.75, 1.75, .85), (9.6, 1.55, -1.05, 2.15, .8), (6.0, 1.78, -1.2, 2.35, .75), (0, 1.85, -1.2, 2.4, .72), (-5, 1.6, -1.0, 2.3, .75), (-9.5, 1.05, -.3, 2.05, .8), (-13.2, .42, .65, 1.6, .9), (-14.4, .12, .95, 1.35, 1.)]
ALA = [(1.2, 5.6, -3.4, 1.55, 1.15), (3.6, 4.7, -3.0, 2.35, 1.05), (6.4, 3.4, -2.7, 3.05, .85), (9.5, 1.4, -3.0, 2.85, .62), (13.5, -1.6, -4.4, 2.2, .42), (16.8, -4.6, -6.3, 1.55, .26), (18.4, -6.6, -7.4, 1.2, .1)]
PIL = {"A": (5.4, 1.2, 1.55), "B": (8.4, .2, 1.65)}               # x, y del centro, z del misil
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .35), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 8), ("A", -1, 14), ("B", 1, 30), ("B", -1, 36)) for x, y, z in (PIL[n],)],
            rumbo_final=-3., vuelo=34, v0=.5, v1=3.2, caida=1.6, fijo=True, giro=(8, 20), adentro=.8 * 5.4)
MX, MY, MZ = 4.55, .9, 4.35                                       # turbinas
ANIMS = {"idle": 96, "move": 48, "attack": 96}


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, ALA, "casco", "panza")
    # carena entre el ala y el fuselaje
    o.loft([[V([1.3, y, a]), V([w, y, (a + b) / 2]), V([1.2, y, b])] for y, w, a, b in ((6.6, 1.5, 1.2, 1.7), (4.0, 2.5, 1.0, 2.35), (0, 2.6, 1.0, 2.5), (-3.6, 2.3, 1.1, 2.3), (-6.4, 1.4, 1.4, 2.0))], "casco", tapas=False)
    # canto de bronce, borde de fuga y alerones
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .07)
    for i in (3, 4):
        (x0, a0, b0, z0, e0), (x1, a1, b1, z1, e1) = ALA[i], ALA[i + 1]
        c0, c1 = (a0 - b0) * .24, (a1 - b1) * .24
        o.tubo([(x0 + .2, b0 + c0, z0 + .3 * e0), (x1 - .2, b1 + c1, z1 + .3 * e1)], .03, "negro", 4)
    # laurel sobre el ala
    P = lambda x, y: V([x, y, float(np.interp(x, [s[0] for s in ALA], [s[3] + .5 * s[4] for s in ALA])) + .06])
    c = P(11.2, -1.2)
    a = unir(P(12.2, -1.2) - P(10.2, -1.2))
    laurel(o, c, a, V([0, 1., 0]), 1.15)
    # cola en V
    o.mover(mat(rot("y", -52), (.55, 0, 1.55)))
    plano(o, [(0, -8.4, -12.6, 0, .5), (2.6, -9.9, -13.3, 0, .36), (5.2, -11.7, -14.3, 0, .22), (6.4, -13.0, -14.9, 0, .08)], "casco", "casco2")
    ribete(o, [(0, -8.38, 0), (2.6, -9.88, 0), (5.2, -11.68, 0), (6.4, -12.98, 0)], .06)
    o.tubo([(.8, -11.7, .16), (5.0, -13.6, .09)], .03, "negro", 4)
    o.volver()
    # cabina de dos tripulantes, lado a lado
    cabina(o, [(12.55, .3, 1.62, 1.66), (11.7, .86, 1.62, 2.25), (10.4, 1.06, 1.76, 2.75), (9.0, 1.05, 1.95, 2.8), (7.6, .8, 2.12, 2.52)], (1, 2, 3))
    # soportes de turbina y rejas
    o.loft([[V([MX - w, y, a]), V([MX - w, y, b])] for y, w, a, b in ((3.4, .02, 2.7, 3.7), (1.5, .28, 2.75, 3.7), (-1.6, .28, 2.5, 3.6), (-3.0, .02, 2.45, 3.5))][::-1], "casco2", tapas=False)
    o.loft([[V([MX + w, y, a]), V([MX + w, y, b])] for y, w, a, b in ((3.4, .02, 2.7, 3.7), (1.5, .28, 2.75, 3.7), (-1.6, .28, 2.5, 3.6), (-3.0, .02, 2.45, 3.5))], "casco2", tapas=False)
    # pilones y rieles de los misiles
    for x, y, z in PIL.values():
        o.caja((x, y + .1, z + .52), (.2, 2.6, .8), "casco2", afina=(1, .8)); o.caja((x, y + .1, z + .1), (.3, 3.2, .16), "grafito", b=.03)
    # punta de ala: cápsula de guerra electrónica
    o.torno((17.5, -5.9, 1.4), [(.04, -1.5), (.2, -1.2), (.24, .6), (.14, 1.3), (.02, 1.6)], "casco2", "y", 10, tapas=False)
    # tomas de refrigeración y paneles del fuselaje
    for y in (4.6, -4.2):
        o.caja((1.62 if y > 0 else 1.5, y, .3), (.3, 1.3, .5), "grafito", b=.05)


def fuselaje_medio(o):
    """Lo que va en el plano de simetría."""
    o.en("medio", "hull")
    # radar de búsqueda en la panza y torreta óptica
    o.loft([[V([s * w * a, y, -1.0 - h * b]) for s, a, b in ((-1, 1, 0), (-1, .8, .7), (0, 0, 1), (1, .8, .7), (1, 1, 0))] for y, w, h in ((5.4, .1, .05), (4.4, .75, .6), (2.6, 1.0, .85), (-.6, 1.0, .85), (-2.6, .7, .55), (-3.8, .1, .05))], "casco2", tapas=False)
    o.cil((0, 9.4, -1.2), .34, .3, "grafito", "z", 12); o.torno((0, 9.4, -1.5), [(.02, -.34), (.24, -.26), (.34, -.02), (.32, .2)], "vidrio", "z", 12, tapas=False)
    # lomo: antena, luces y toma de reabastecimiento
    o.caja((0, 3.4, 2.5), (.34, 5.4, .2), "casco2", b=.05, afina=(.7, .95)); o.caja((0, -5.4, 2.32), (.1, 1.3, .7), "casco2", afina=(1, .5))
    o.torno((0, -7.2, 2.3), [(.02, .5), (.26, .42), (.36, .16), (.38, -.1)][::-1], "tapa", "z", 12, tapas=False)
    o.caja((0, 6.6, 2.42), (.5, .9, .06), "alerta", b=.01)
    o.tubo([(.0, 14.2, .9), (.0, 16.6, 1.15)], .06, "acero", 6)
    for s in (1, -1):
        numero(o, (s * (1.75 if s > 0 else 1.66), 7.0 if s > 0 else 8.45, .3), (-.064, s, 0), (0, 0, 1), "27", 1.05, g=.02)


def construir():
    o = Obra()
    celula(o); fuselaje_medio(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    barquilla(o, 1.12, 7.4)
    P = {"D": (MX, MY, MZ), "I": (-MX, MY, MZ)}
    o.copias["motor"] = [(mat(None, p), igual) for p in P.values()]
    o.copias["fan"] = [(mat(None, p), suf(k)) for k, p in P.items()]
    misil(o, 5.4, .4, adentro=True)
    SAL.colocar(o)
    o.libres |= {"fan"}                                          # los álabes se hornean fuera del túnel, a la luz
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos())


def huesos():
    H = {"hull": (None, (0, 0, 0)), "fan_D": ("hull", (MX, MY, MZ)), "fan_I": ("hull", (-MX, MY, MZ))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p = pose_avion(a, f, ANIMS, ["fan_D", "fan_I"], 5)[0]
    SAL.pose(p, a, f)
    return p
