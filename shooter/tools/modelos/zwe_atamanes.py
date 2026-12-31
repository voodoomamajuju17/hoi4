"""Los Atamanes (ZWE), Eurasia: sobretodo verde gris cruzado, cartucheras cosidas al pecho, hombreras de chapa azul con la franja colorada, botas
altas y sable. Cada clase con su cabeza: papaja con copa roja, ushanka con antiparras, casco de tanquista con máscara de gas y capucha de piel.
Mismas ideas que ZWE_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from mascaras import *
MATS = {**G.MATS, "pano_g": tela((82, 90, 72), (70, 78, 62), (126, 134, 112)), "pano_g2": tela((56, 63, 51)), "camisa": tela((120, 128, 124)), "pantalon": tela((92, 106, 106), (78, 91, 91), ba=.16), "azul": dict(c=(38, 52, 78), c2=(30, 42, 64), cm=.5, cu=.5, cb=.15, r=.42, me=.4, g=.7, s=.9, ba=.05, fi=(120, 130, 146)),
        "rojo": tela((150, 34, 32)), "lana": dict(c=(34, 31, 30), c2=(24, 22, 21), cm=.3, cu=.5, cb=.2, r=.97, me=0., g=.3, s=1., ba=.05, fi=(78, 72, 68)), "lana2": dict(c=(118, 104, 86), c2=(96, 84, 68), cm=.3, cu=.5, cb=.2, r=.97, me=0., g=.3, s=1., ba=.08, fi=(172, 156, 132)),
        "pano": tela((150, 34, 32)), "pelo": dict(c=(92, 66, 42), r=.94, me=0., g=.15, s=.7, ba=0., fi=(140, 108, 74)), "hueso": dict(c=(204, 190, 158), c2=(182, 166, 132), cm=.4, cu=.5, cb=.15, r=.55, me=0., g=.5, s=.95, ba=.08, fi=(228, 218, 194)), "guante": dict(c=(64, 58, 48), c2=(52, 47, 39), cm=.8, cu=.5, cb=.15, r=.8, me=0., g=.4, s=.9, ba=.05, fi=(116, 106, 90))}
MATS["blanco"] = dict(c=(186, 186, 178), c2=(160, 160, 152), cm=.5, cu=.5, cb=.15, r=.6, me=.1, g=.7, s=.9, ba=.1, fi=(120, 116, 104))


def ropa(o): traje(o, "pano_g", "pano_g", "pantalon")
def torso(o):
    F = abrigo(o, "pano_g", "pano_g2", "laton", 0, "rojo"); cuello(o, "pano_g2"); o.en("pecho", "chest")
    for s in (1, -1):                       # cartucheras cosidas
        cascara(o, tramo(SOBRE, 1.285, 1.322), "cuero2", *sorted((90 - s * 34, 90 - s * 72)), .012, 10, 2.5, labio=.003)
        for i in range(7): a, b = V(punto(SOBRE, 1.27, 90 - s * (37 + i * 5.4), .019, 2.5)), V(punto(SOBRE, 1.345, 90 - s * (35.5 + i * 5.4), .017, 2.5)); o.tubo([a, b], .0068, "madera", 8); o.tubo([b, b + (b - a) * .13], .0072, "laton", 8)
    parche(o, F, .12, .2, .1, .16, "pano_g2"); parche(o, F, .6, .55, .09, .2, "pantalon")
    for s in (1, -1): o.tubo(suave([punto(SOBRE, 1.43, 90 - s * 36, .012, 2.5), (s * .11, .07, 1.482), (s * .114, .0, 1.5), (s * .108, -.066, 1.48), punto(SOBRE, 1.25, 268 - s * 26, .012, 2.5), punto(SOBRE, 1.08, 268 + s * 8, .012, 2.5)], 5), .009, "cuero2", 6)
def cadera(o): cintura(o, "cuero2", "laton", ((146, "cuero2"), (164, "cuero2"), (32, "cuero2"))); cantimplora(o, .07, "hierro", "pano_g2"); riñonera(o, "lona", -.05)
def faldas(o): faldones(o, "pano_g", "pano_g2", .56, dibujo=lambda o, H, k: parche(o, H, .4, .3, .24, .2, "pantalon" if k == 1 else "pano_g2"))
def pierna(o): musleras(o, "pantalon"); rodillera(o, "cuero", "cuero2", "hierro"); C.bota(o, "cuero2", "goma", None, "cuero", "correa", "laton"); polaina(o, "cuero2")
def brazo(o):
    hombrera(o, "azul", None, 3, 92, "laton"); o.en("hombro", "uaR"); B = [(z, a, b, c + .006, d + .006) for z, a, b, c, d in tramo(HOMBRO, 1.3, 1.322, 1.346)]; cascara(o, B, "rojo", 0, 359.9, .006, 30, 2.4, labio=.002); ribete(o, tramo(HOMBRO, 1.41, 1.45, d=.022), 1.43, -80, 80, .005, "k_rojo", .002, 2.4, 18)
    punos(o, "pano_g2"); guantelete(o, "cuero2"); C.mano(o, "guante", "cuero2", "pano_g2"); codera(o, "cuero2")
def unicos(o): sable(o)


def cab_asalto(o):
    """Papaja de copa roja, careta de acero de la estepa y la cota que cuelga alrededor del cuello."""
    tapada(o, "cuero2"); piel(o, PELO, "lana", 26, 2.1); gorro_piel(o, "lana", "rojo", .12, .008); o.torno((0, .134, .15), [(.019, -.006), (.02, .002), (.012, .005), (.0005, .006)], "laton", "y", 22); [caja(o, (0, .1405, .15), (.004, .002, .03), "k_rojo", r=rot("y", a)) for a in (45, -45)]
    K = ROSTRO[1:5] + [corte(ROSTRO, .104)]; placa(o, K, "acero", 16, 164, .0085, 32, 2.2, "laton", .0034); piel(o, [(.012, 0, .115, .014, .008), (.03, 0, .124, .013, .0135), (.06, 0, .124, .0095, .011), (.1, 0, .12, .0075, .006)], "acero", 14, 2.); mirilla(o, K, .073, 13, 46, .009, .0056, "negro", "laton", .007, 2.2)
    for s in (1, -1): [o.tubo([punto(K, z, 90 - s * g, .0088, 2.2) for z in (-.012 + .001 * g * .2, .026)], .0034, "negro", 5) for g in (12, 20, 28, 36, 44)]; o.tubo([punto(K, z, 90 - s * g, .0098, 2.2) for z, g in ((.05, 8), (.042, 22), (.038, 40), (.046, 62))], .0026, "laton", 6); [o.bulon(punto(K, z, 90 - s * g, .0085, 2.2), normal(90 - s * g), "laton", .0044, .003) for z, g in ((.096, 66), (.05, 68), (-.012, 62), (.096, 26))]
    M = [(-.116, 0, -.004, .132, .122), (-.07, 0, .004, .108, .112), (-.03, 0, .01, .088, .104), (.012, 0, .002, .09, .108)]; cota(o, M, -.112, -.024, 0, 359.9, "hierro", "laton", 8, 52, .001)
    cota(o, M, -.024, .012, 168, 372, "hierro", None, 8, 30, .001)


def cab_antitanque(o):
    """Ushanka con las orejas bajas, antiparras y el bashlyk colorado envuelto hasta la nariz."""
    tapada(o, "lana"); T = embozo(o, "rojo", .064, -.07, .006, "rojo"); [o.tubo([punto(T, z, g, .0035, 2.15) for g in range(0, 361, 12)], .0024, "k_oro", 5) for z in (.05, .043)]; [o.tubo([punto(T, z + .013 * math.cos(math.radians(g * 1.5 + f)), g, .003, 2.15) for g in range(-20, 201, 11)], .0058, "rojo", 6) for z, f in ((.012, 20), (-.016, 80), (-.042, 130))]
    gorro_piel(o, "lana2", "pano_g", .11, .0, True); antiojos(o, "ambar", "laton", .088)


def cab_apoyo(o):
    """Casco acolchado de tanquista y máscara de gas."""
    tapada(o, "cuero2"); S = [(.088, 0, -.006, .096, .114), (.13, 0, -.008, .099, .118), (.17, 0, -.012, .09, .108), (.2, 0, -.016, .066, .082), (.216, 0, -.018, .034, .044)]; piel(o, S, "cuero2", 34, 2.1); [o.tubo([punto(S, z, g, .0, 2.1) for z in (.1, .13, .16, .19, .21)], .0105, "cuero2", 8) for g in range(12, 360, 24)]; ribete(o, S, .094, 0, 360, .009, "cuero", .002, 2.1, 38)
    for s in (1, -1): cascara(o, [(-.03, 0, -.016, .086, .098), (.04, 0, -.01, .094, .108), (.096, 0, -.006, .097, .113)], "cuero2", *sorted((90 - s * 62, 90 - s * 128)), .009, 12, 2.1, labio=.003); torno(o, (s * .104, -.012, .05), [(.0005, s * .014), (.022, s * .013), (.027, s * .004), (.026, 0)], "cuero", "x", 18)
    mascara_gas(o, "goma", -1); torno(o, (0, .118, .16), [(.012, -.006), (.013, .002), (.0005, .004)], "k_rojo", "y", 5)
def cab_tirador(o):
    """Capucha de piel, embozo de paño y las antiparras de nieve: una tabla de hueso con dos ranuras finas, para no encandilarse."""
    tapada(o, "pano_g2"); embozo(o, "pano_g2", .06, -.066, .002); capucha(o, "pano_g", "lana2"); K = [(.056, 0, .008, .087, .1175), (.082, 0, .003, .0925, .1225), (.108, 0, -.003, .0915, .117)]; cascara(o, K, "hueso", 26, 154, .012, 30, 2.2, labio=.005); mirilla(o, K, .08, 9, 50, .0126, .0034, "negro", None, .003, 2.2)
    for s in (1, -1): [o.tubo([punto(K, z, 90 - s * g, .0122, 2.2) for g in np.linspace(14, 58, 8)], .0013, "k_negro", 4) for z in (.0665, .0965)]; [o.torno(punto(K, .0815, 90 - s * 58, .0122, 2.2), [(.0005, -.003), (.003, 0), (.0005, .003)], "k_rojo", "z", 8), o.tubo([punto(K, .082, 90 - s * g, .006, 2.2) for g in (62, 74, 88)], .005, "correa", 6)]
    piel(o, [(.05, 0, .124, .012, .008), (.066, 0, .13, .0105, .0095), (.09, 0, .13, .008, .006)], "hueso", 12, 2.)


def moc_asalto(o): mochila(o, .11, -.18, .06, .05, "lona"); rollo(o, (0, -.07, .105), .33, .052, "pano_g", "k_rojo"); o.cil((-.13, -.06, -.06), .009, .36, "madera", "z", 12); o.mover(mat(rot("z", 90), (-.13, -.06, -.24))); prisma(o, [(-.045, 0), (.045, 0), (.04, -.12), (0, -.155), (-.04, -.12)], .007, "hierro", .0015); o.volver()
def moc_antitanque(o): mochila(o, .12, -.2, .05, .045, "lona"); cohetes(o, ((-.07, -.07, .03), (.0, -.105, .05), (.07, -.07, .03)), cono="pano_g2")
def moc_apoyo(o):
    """Tanque de agua pesada con el trébol y la caja de cinta."""
    bidon(o, (0, -.09, -.02), "blanco", .098, .32, "k_rojo"); q = lambda x, y, d: V([math.sin(x * .55) * (.0985 + d), -.09 - math.cos(x * .55) * (.0985 + d), -.02 + y * .056]); o.malla([q(math.cos(a), math.sin(a), .0) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], [tuple(range(24))], "k_amarillo")
    for i in range(3): a = math.pi / 2 + i * 2.0944; o.malla([q(r * math.cos(a + b), r * math.sin(a + b), .0008) for r, b in ((.24, -.5), (.84, -.5), (.88, 0), (.84, .5), (.24, .5))], [(0, 1, 2, 3, 4)], "k_negro")
    o.malla([q(.15 * math.cos(a), .15 * math.sin(a), .0009) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], [tuple(range(10))], "k_negro"); caja_balas(o, (0, -.07, -.235), (.24, .11, .09), "pano_g2"); [o.tubo(suave([(s * .06, -.07, .14), (s * .13, -.03, .08), (s * .12, .02, -.1)], 5), .008, "goma", 7) for s in (1, -1)]
def moc_tirador(o): mochila(o, .1, -.18, .08, .048, "pano_g2"); rollo(o, (0, -.06, -.215), .3, .045, "lana2"); [o.tubo([(s * .05, -.115, .06), (s * .052, -.118, -.14)], .006, "correa", 6) for s in (1, -1)]
def construir(): return armar(globals(), (ropa, torso, cadera, faldas, pierna, brazo, unicos))
