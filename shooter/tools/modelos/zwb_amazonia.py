"""La Amazonia del Coronel (ZWB): poncho encerado verde, bandolera de cartuchos rojos, casco naranja de obrador con la linterna, botas de goma y
machete. Llevan la selva encima: hojas atadas, cañas, pieles. Cada clase con su cabeza y su bulto.
Mismas ideas que ZWB_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from nre_legionarios import cara
MATS = {**G.MATS, "encerado": dict(c=(44, 84, 62), c2=(34, 68, 52), cm=.4, cu=.5, cb=.12, r=.46, me=0., g=.4, s=.95, ba=.12, fi=(104, 150, 124)), "encerado2": dict(c=(24, 56, 43), r=.4, me=0., g=.35, s=.95, ba=.1, fi=(84, 122, 100)), "camisa": tela((132, 118, 82), (118, 104, 72)), "pantalon": tela((84, 78, 62), (70, 66, 53), cm=.4, ba=.2),
        "naranja": dict(c=(216, 98, 34), c2=(196, 84, 28), cm=.8, cu=.5, cb=.15, r=.4, me=0., g=.8, s=.95, ba=.1, fi=(238, 178, 130)), "cartucho": dict(c=(176, 40, 32), r=.45, me=0., g=.3, s=.7, ba=0.), "hoja": dict(c=(64, 104, 42), c2=(48, 84, 34), cm=.12, cu=.5, cb=.03, r=.6, me=0., g=.2, s=.8, ba=0., fi=(142, 166, 88)), "hoja2": dict(c=(40, 78, 38), c2=(32, 64, 32), cm=.12, cu=.5, cb=.03, r=.55, me=0., g=.2, s=.8, ba=0., fi=(108, 142, 80)), "hoja3": dict(c=(122, 142, 74), r=.6, me=0., g=0., s=.5, ba=0.),
        "piel_o": dict(c=(196, 142, 72), c2=(182, 128, 62), cm=.3, cu=.5, cb=.15, r=.9, me=0., g=.2, s=.9, ba=.05, fi=(224, 184, 122)), "cana": dict(c=(168, 140, 78), c2=(146, 118, 62), cm=.2, cu=.5, cb=.06, r=.55, me=0., g=.3, s=.8, ba=.05, fi=(212, 188, 128)), "pano": tela((40, 92, 68)), "urucu": pinta((156, 34, 26)),
        "tez": dict(c=(152, 98, 68), r=.52, me=0., g=0., s=.35, ba=0.), "pelo": dict(c=(26, 22, 20), r=.94, me=0., g=.15, s=.7, ba=0., fi=(60, 52, 46)), "guante": dict(c=(122, 84, 48), c2=(100, 68, 39), cm=.8, cu=.5, cb=.15, r=.75, me=0., g=.4, s=.9, ba=.1, fi=(172, 132, 88))}


def ropa(o): traje(o, "camisa", "camisa", "pantalon")
def torso(o):
    poncho(o, "encerado", "encerado2", 1.13, .2, .03); C_ = lambda z, g, d: V(punto([(1.13, 0, .004, .208, .16), (1.24, 0, .008, .207, .154), (1.35, 0, .008, .199, .143), (1.42, 0, .0, .176, .118)], z, g, d + .009, 2.3))
    o.en("bandolera", "chest"); F = lambda u, v, e: tuple(C_(1.41 - .3 * u + .034 * (v - .5), 52 + 88 * u + 8 * (v - .5), .021 + e)); lienzo(o, lambda u, v, e: F(1 - v, 1 - u, e), "cuero", 2, 18, .005)
    for i in range(12): u = .05 + i * .075; a, b = V(F(u, .1, .008)), V(F(u, .92, .008)); o.tubo([a, a + (b - a) * .3], .0092, "laton", 9); o.tubo([a + (b - a) * .3, b], .0088, "cartucho", 9); o.tubo([F(u - .034, .55, .005), a + (b - a) * .55 + V([0, .0095, 0]), F(u + .034, .55, .005)], .0024, "correa", 4)
    p = C_(1.31, 118, .018); o.caja(p, (.05, .02, .078), "hierro", b=.005); torno(o, p + V([0, .01, .012]), [(.015, 0), (.015, .004), (.0005, .005)], "luz", "y", 16)
def cadera(o): cintura(o, "cuero2", "laton", ((148, "lona"), (166, "lona"), (32, "lona"))); cantimplora(o, .076, "hierro", "encerado2"); riñonera(o, "lona", -.03)
def faldas(o): faldones(o, "encerado", "encerado2", .84, (14, 78), (282, 354), roto=.05)
def pierna(o): polaina(o, "goma", None, .4); rodillera(o, "cuero", "cuero2", "laton"); C.bota(o, "goma", "goma", "encerado2", None, None, "laton"); musleras(o, "pantalon"); o.en("cana", "shR"); cascara(o, tramo(CANILLA, .385, .41), "encerado2", 0, 359.9, .01, 26, 2.4)
def brazo(o): o.en("codo", "laR"); vendas(o, CODO, "venda", .92, 1.04, 5); punos(o, "camisa", (1.11, 1.15)); C.mano(o, "guante", "cuero2")
def unicos(o): machete(o)


def pinturas(o):
    """Raya de urucú de oreja a oreja."""
    for z, h in ((.052, .011), (.034, .005)): cascara(o, [corte(CRANEO, z - h / 2), corte(CRANEO, z + h / 2)], "urucu", 24, 76, .0012, 14, 2.2, labio=.0002); cascara(o, [corte(CRANEO, z - h / 2), corte(CRANEO, z + h / 2)], "urucu", 104, 156, .0012, 14, 2.2, labio=.0002)
def cab_asalto(o): cara(o); pinturas(o); pelo(o); casco_obra(o, "naranja", True, "k_blanco")
def cab_antitanque(o): cara(o); barba(o); pelo(o); casco_obra(o, "naranja", False, "encerado2"); orejeras(o, "k_amarillo"); antiojos(o, "ambar", "grafito")
def cab_apoyo(o):
    """Soldador: la careta levantada sobre el casco."""
    cara(o); bigotes(o, "pelo", .036, .0066, .02); pelo(o); casco_obra(o, "naranja", False); o.mover(mat(rot("x", 62), (0, .058, .2))); M = [(-.1, 0, .0, .062, .05), (-.04, 0, .0, .092, .072), (.05, 0, .0, .1, .078), (.1, 0, -.004, .092, .07)]; cascara(o, M, "grafito", 4, 176, .006, 24, 2.6, labio=.003); o.caja((0, .078, .045), (.11, .014, .05), "hierro", b=.004); o.caja((0, .086, .045), (.094, .004, .036), "vidrio"); o.volver(); [torno(o, (s * .104, .004, .15), [(.0005, s * .014), (.018, s * .013), (.02, s * .002), (.018, 0)], "grafito", "x", 16) for s in (1, -1)]
def cab_tirador(o):
    """Onça: la cabeza del yaguareté de capucha y la cara pintada."""
    cara(o); pinturas(o); pelo(o); S = [(-.06, 0, -.034, .104, .094), (.0, 0, -.028, .1, .104), (.08, 0, -.012, .102, .118), (.13, 0, -.008, .104, .122), (.18, 0, -.014, .086, .106), (.212, 0, -.02, .05, .066)]; cascara(o, S, "piel_o", 150, 390, .008, 32, 2.1, labio=.003); piel(o, [(.118, 0, -.006, .102, .122), (.15, 0, -.006, .1, .124), (.186, 0, -.012, .084, .108), (.216, 0, -.02, .05, .068), (.226, 0, -.024, .018, .024)], "piel_o", 34, 2.1)
    piel(o, [(.05, .0, .154, .062, .036), (.1, 0, .15, .056, .034), (.148, 0, .138, .04, .022), (.166, 0, .132, .026, .012)], "piel_o", 22, 2.3, "y"); piel(o, [(.156, 0, .148, .018, .012), (.17, 0, .148, .02, .013), (.178, 0, .146, .012, .008)], "negro", 14, 2.3, "y")
    for s in (1, -1): torno(o, (s * .066, -.004, .212), [(.0005, -.014), (.028, -.01), (.03, .004), (.022, .01), (.0005, .002)], "piel_o", "y", 18); o.torno((s * .034, .108, .176), [(.0005, -.01), (.011, -.004), (.011, .004), (.0005, .01)], "ambar", "z", 12); [pua(o, (s * (.014 + .012 * i), .158 - .01 * i, .128), (0, .1, -1), .03 if i == 0 else .018, .0055, "k_blanco") for i in (0, 1)]
    import random; R = random.Random(5)
    for _ in range(46): z, g = R.uniform(-.045, .2), R.uniform(156, 384); a = R.uniform(.007, .012); q = [punto(S, z + math.sin(t) * a, g + math.cos(t) * a * 520, .0088, 2.1) for t in np.linspace(0, 2 * math.pi, 9)[:-1]]; o.malla(q, [tuple(range(8))], "negro")
    barbijo(o)


def moc_asalto(o): mochila(o, .115, -.18, .06, .05, "encerado2"); rollo(o, (0, -.07, .11), .34, .05, "lona", "encerado"); tor(o, (.09, -.118, -.06), .05, .009, "cana", "y", 22, 7); tor(o, (.09, -.13, -.06), .046, .008, "cana", "y", 22, 7)
def moc_antitanque(o):
    """Canasto de fibra con las granadas."""
    S = [(-.23, 0, -.085, .1, .068), (-.1, 0, -.085, .124, .082), (.06, 0, -.085, .134, .088)]; cascara(o, S, "cana", 0, 359.9, .006, 30, 2.6, labio=.004); piel(o, [(-.232, 0, -.085, .06, .04), (-.226, 0, -.085, .1, .068)], "cana", 26, 2.6); [ribete(o, S, z, 0, 360, .0038, "cana", .0055, 2.6, 32) for z in np.linspace(-.21, .05, 9)]; [o.tubo([punto(S, z, g, .0065, 2.6) for z in (-.22, -.1, .05)], .003, "cuero", 5) for g in range(0, 360, 20)]
    cohetes(o, ((-.07, -.08, .03), (.0, -.11, .06), (.07, -.07, .03)), cono="encerado")
def moc_apoyo(o): caja_balas(o, (0, -.08, -.12), (.28, .13, .19), "encerado2"); bidon(o, (-.07, -.08, .09), "naranja", .055, .2, "hierro"); rollo(o, (.07, -.08, .06), .13, .058, "lona", "encerado")
def moc_tirador(o):
    """La espalda cubierta de hojas."""
    S = mochila(o, .11, -.18, .07, .045, "lona", False); R = [(.12 + .76 * ((i * .618) % 1), .02 + .9 * ((i * .37) % 1), math.sin(i * 2.3) * .7, .13 + .05 * ((i * .29) % 1)) for i in range(30)]; hojas(o, lambda u, v, d: punto([(-.24, 0, -.05, .12, .06), (.0, 0, -.05, .14, .072), (.13, 0, -.04, .12, .06)], -.22 + .33 * v, 196 + 148 * u, d + .006, 2.6), R)
def construir(): return armar(globals(), (ropa, torso, cadera, faldas, pierna, brazo, unicos))
