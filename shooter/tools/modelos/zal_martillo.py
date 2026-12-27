"""Brigada del Martillo (ZAL): la unidad única de Albión en el shooter. Son los mismos obreros de zal_obreros.py con coraza de caldera,
yelmo de fogonero cerrado, la caldera a la espalda y una maza de vapor de dos manos. No existe en el mod: sale de su foco «Las Brigadas del Martillo».
"""
import math
import numpy as np
from base import V
from asc_automata import piel, cascara, tor
from efe_infantes import punto, ribete, suave, TRONCO
from nas_yanakuna import torno, disco
from armas import octo
import cuerpo as C
from cuerpo import ESC, tramo, normal, HOMBRO, CANILLA, MUSLO
import zal_obreros as Z
from zal_obreros import MATS, engranaje, reloj

CLASE = "martillo"
C.CLASES, C.SITIO = (CLASE,), {CLASE: (3., 0., 0.)}


def coraza(o):
    """Peto y espaldar de chapa gruesa, remachados, con el engranaje al pecho y una gola alta."""
    o.en("coraza", "chest"); T = TRONCO; zs = (1.13, 1.18, 1.26, 1.34, 1.41, 1.455)
    for g in (90, 270): cascara(o, tramo(T, *zs, d=.03), "chapa", g - 74, g + 74, .011, 30, 2.5, labio=.004)
    for z in (1.15, 1.43): ribete(o, tramo(T, *zs, d=.043), z, 18, 162, .0062, "laton", .001, 2.5, 26); [o.bulon(punto(T, z + .018, g, .042, 2.5), normal(g), "laton", .0066, .005) for g in range(26, 160, 19)]
    for g in (8, 172): cascara(o, tramo(T, 1.2, 1.24, d=.03), "correa", g - 14, g + 14, .008, 8, 2.5); cascara(o, tramo(T, 1.33, 1.37, d=.03), "correa", g - 14, g + 14, .008, 8, 2.5)
    engranaje(o, lambda x, y, d: punto(T, 1.3 + y * .052, 90 + x * 24, .0425 + d, 2.5), 0., .0012, "laton", "k_rojo", fabrica="k_blanco")
    piel(o, [(1.44, 0, 0, .13, .115), (1.475, 0, 0, .118, .112), (1.52, 0, .004, .108, .114), (1.556, 0, .006, .11, .118)], "chapa", 30, 2.3); tor(o, (0, .006, 1.556), .11, .007, "laton", "z", 30, 8)


def refuerzos(o):
    """Hombreras de caldera y grebas: lo que lo hace el doble de ancho que un obrero."""
    H = HOMBRO; o.en("pala", "uaR")
    for z0, z1, d in ((1.33, 1.385, .03), (1.372, 1.43, .036), (1.42, 1.478, .04)): cascara(o, [(z, a + .012, b, c + d, e + d) for z, a, b, c, e in tramo(H, z0, (z0 + z1) / 2, z1)], "chapa", -100, 100, .009, 22, 2.4, labio=.003)
    piel(o, [(z, a + .012, b, c + .043, d + .043) for z, a, b, c, d in tramo(H, 1.462, 1.486)] + [(1.52, .17, 0, .055, .066), (1.536, .165, 0, .018, .022)], "chapa", 26, 2.4)
    [o.bulon((.21 + math.cos(a) * .108, math.sin(a) * .122, 1.352), (math.cos(a), math.sin(a), 0), "laton", .0068, .005) for a in np.linspace(-1.35, 1.35, 7)]
    o.en("greba", "shR"); S = CANILLA; cascara(o, tramo(S, .2, .28, .36, .435, d=.012), "chapa", 5, 175, .009, 20, 2.4, labio=.003); [o.bulon(punto(S, z, 90, .023, 2.4), normal(90), "laton", .0062, .004) for z in (.23, .4)]
    o.en("musleta", "thR"); cascara(o, tramo(MUSLO, .67, .74, .82, d=.014), "chapa", -10, 150, .009, 18, 2.4, labio=.003); [o.bulon(punto(MUSLO, .8, g, .025, 2.4), normal(g), "laton", .006, .004) for g in (20, 70, 120)]


def cab_martillo(o):
    """Yelmo cerrado: olla de caldera, ranura para ver, rejilla y cresta de latón."""
    H = [(-.045, 0, .004, .098, .112), (.0, 0, .004, .108, .124), (.06, 0, 0, .113, .132), (.115, 0, -.004, .112, .131), (.165, 0, -.008, .1, .117), (.205, 0, -.012, .074, .088), (.23, 0, -.014, .04, .048), (.238, 0, -.014, .01, .012)]
    piel(o, H, "chapa", 40, 2.2)
    for z in (-.036, .088, .15): ribete(o, H, z, 0, 360, .0058, "laton", .001, 2.2, 40)
    cascara(o, tramo(H, .052, .061, .07), "k_negro", 32, 148, .004, 22, 2.2, labio=.001); cascara(o, tramo(H, .056, .0645), "brasa", 38, 142, .0056, 20, 2.2, labio=.0005)
    for z in (.0465, .0755): cascara(o, tramo(H, z - .005, z + .005), "hierro", 28, 152, .0105, 22, 2.2, labio=.002)
    for i in range(7): g = 66 + i * 8; o.tubo([punto(H, z, g, .003, 2.2) for z in (-.02, .005, .03)], .0042, "hierro", 6)
    o.tubo([punto(H, z, g, .006, 2.2) for z, g in ((.09, 90), (.15, 90), (.2, 90), (.232, 90))] + [punto(H, z, 270, .006, 2.2) for z in (.232, .2, .15, .09)], .011, "laton", 8)
    [o.bulon(punto(H, z, g, .001, 2.2), normal(g), "laton", .0056, .0045) for z in (.103, -.02) for g in range(0, 360, 24) if z > 0 or not 55 < g < 125]
    for s in (1, -1): torno(o, (s * .112, .0, .03), [(.026, -s * .004), (.026, s * .008), (.019, s * .014), (.0005, s * .016)], "laton", "x", 20)


def moc_martillo(o): Z.moc_apoyo(o)


def arma_martillo(o):
    """Maza de vapor: asta de fresno zunchada, cabeza de yunque y un pistón que la empuja."""
    z = -.05; o.cil((0, .13, z), .0185, 1.16, "madera", "y", 16, b=.004); [o.torno((0, y, z), [(.019, -.02), (.0245, -.018), (.0245, .018), (.019, .02)], "laton", "y", 18) for y in (-.42, -.12, .2, .46)]
    o.torno((0, -.45, z), [(.0005, -.05), (.02, -.045), (.028, -.02), (.026, .01), (.019, .02)], "hierro", "y", 18); [tor(o, (0, y, z), .0195, .0034, "correa", "y", 14, 6) for y in np.arange(-.075, .11, .0125)]
    y = .7; o.caja((0, y, z), (.135, .15, .2), "hierro", b=.016)
    for s in (1, -1):
        o.caja((0, y, z + s * .125), (.118, .13, .06), "chapa", b=.01); o.caja((0, y, z + s * .172), (.158, .17, .05), "acero", b=.014); o.caja((0, y, z + s * .101), (.142, .157, .012), "laton", b=.003)
        engranaje(o, disco((s * .068, y, z), (0, s, 0), (0, 0, 1), .05), .0005, .001, "laton", "k_rojo", fabrica="k_blanco"); [o.bulon((s * .0675, y + a, z + b), (s, 0, 0), "laton", .0085, .006) for a in (.056, -.056) for b in (.076, -.076)]
        o.cil((s * .04, y - .2, z), .013, .26, "acero", "y", 14); torno(o, (s * .04, y - .28, z), [(.0195, -.07), (.021, -.066), (.021, .066), (.0195, .07)], "cobre", "y", 18)
    o.caja((0, y - .355, z), (.12, .024, .046), "hierro", b=.005); o.tubo(suave([(.04, y - .33, z + .02), (.075, y - .42, z + .03), (.06, y - .6, z - .01), (.024, y - .72, z - .02)], 5), .0085, "cuero2", 8); reloj(o, (0, y - .345, z + .034), .017, "z", 1)
    o.en("carg_" + CLASE, "carg@" + CLASE); o.caja((0, -.44, z), (.01, .01, .01), "hierro", b=.001)


def construir():
    comunes = (Z.ropa, Z.torso, Z.cadera, Z.faldones, Z.pierna, Z.brazo, coraza, refuerzos)
    return C.armar(globals(), comunes, ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo", "faldon_a", "faldon_p", "pala", "greba", "musleta"), ("faldon_a", "faldon_p"))
