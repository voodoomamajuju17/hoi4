"""La Amazonia del Coronel (ZWB): poncho encerado verde, bandolera de cartuchos rojos, casco naranja de obrador con la linterna, botas de goma y
machete. Llevan la selva encima: hojas atadas, cañas, pieles. Cada clase con su cabeza y su bulto.
Mismas ideas que ZWB_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from mascaras import *
MATS = {**G.MATS, "encerado": dict(c=(44, 84, 62), c2=(34, 68, 52), cm=.4, cu=.5, cb=.12, r=.46, me=0., g=.4, s=.95, ba=.12, fi=(104, 150, 124)), "encerado2": dict(c=(24, 56, 43), r=.4, me=0., g=.35, s=.95, ba=.1, fi=(84, 122, 100)), "camisa": tela((132, 118, 82), (118, 104, 72)), "pantalon": tela((84, 78, 62), (70, 66, 53), cm=.4, ba=.2),
        "naranja": dict(c=(216, 98, 34), c2=(196, 84, 28), cm=.8, cu=.5, cb=.15, r=.4, me=0., g=.8, s=.95, ba=.1, fi=(238, 178, 130)), "cartucho": dict(c=(176, 40, 32), r=.45, me=0., g=.3, s=.7, ba=0.), "hoja": dict(c=(64, 104, 42), c2=(48, 84, 34), cm=.12, cu=.5, cb=.03, r=.6, me=0., g=.2, s=.8, ba=0., fi=(142, 166, 88)), "hoja2": dict(c=(40, 78, 38), c2=(32, 64, 32), cm=.12, cu=.5, cb=.03, r=.55, me=0., g=.2, s=.8, ba=0., fi=(108, 142, 80)), "hoja3": dict(c=(122, 142, 74), r=.6, me=0., g=0., s=.5, ba=0.),
        "piel_o": dict(c=(196, 142, 72), c2=(182, 128, 62), cm=.3, cu=.5, cb=.15, r=.9, me=0., g=.2, s=.9, ba=.05, fi=(224, 184, 122)), "cana": dict(c=(168, 140, 78), c2=(146, 118, 62), cm=.2, cu=.5, cb=.06, r=.55, me=0., g=.3, s=.8, ba=.05, fi=(212, 188, 128)), "pano": tela((40, 92, 68)), "urucu": pinta((156, 34, 26)),
        "pelo": dict(c=(26, 22, 20), r=.94, me=0., g=.15, s=.7, ba=0., fi=(60, 52, 46)), "guante": dict(c=(122, 84, 48), c2=(100, 68, 39), cm=.8, cu=.5, cb=.15, r=.75, me=0., g=.4, s=.9, ba=.1, fi=(172, 132, 88))}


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


def cab_asalto(o):
    """Motosierrista: casco de obrador, orejeras, la malla de alambre bajada delante de la cara y un pañuelo verde."""
    tapada(o, "encerado2"); embozo(o, "pano", .058, -.068, .0, "pano"); casco_obra(o, "naranja", True, "k_blanco"); orejeras(o, "grafito")
    W = [(-.036, 0, .012, .088, .124), (.0, 0, .006, .1, .139), (.045, 0, .002, .106, .149), (.088, 0, .0, .108, .152)]; cascara(o, W, "negro", 32, 148, .0008, 26, 2.2, labio=.0002); q = lambda z, g: punto(W, z, g, .0014, 2.2); Z = np.linspace(-.036, .088, 13)
    [o.tubo([q(z, g) for z in Z[::3]], .0009, "acero", 3) for g in np.linspace(33, 147, 27)]; [o.tubo([q(z, g) for g in np.linspace(32, 148, 17)], .0009, "acero", 3) for z in Z[1:-1]]; B = [q(z, 32) for z in Z] + [q(Z[-1], g) for g in np.linspace(38, 142, 14)] + [q(z, 148) for z in Z[::-1]] + [q(Z[0], g) for g in np.linspace(142, 32, 15)]; o.tubo(B, .0042, "naranja", 6)
    [o.tubo([q(.08, 90 - s * 58), (s * .108, .05, .098), (s * .112, .006, .112)], .0052, "grafito", 6) for s in (1, -1)]; [torno(o, (s * .108, .004, .118), [(.0005, s * .014), (.014, s * .013), (.016, s * .002), (.014, 0)], "grafito", "x", 16) for s in (1, -1)]


def cab_antitanque(o):
    """Fumigador: respirador de goma con dos filtros colorados, antiparras de ámbar y orejeras."""
    tapada(o, "encerado2"); casco_obra(o, "naranja", False, "encerado2"); orejeras(o, "k_amarillo"); K = ROSTRO[:4] + [corte(ROSTRO, .058)]; cascara(o, K, "goma", 24, 156, .009, 28, 2.2, labio=.005); piel(o, [(-.018, 0, .1, .026, .018), (.008, 0, .108, .031, .022), (.034, 0, .112, .022, .018), (.056, 0, .115, .013, .012)], "grafito", 18, 2.3)
    torno(o, (0, .128, .006), [(.0155, -.006), (.017, .004), (.013, .008), (.0005, .0085)], "hierro", "y", 20); [o.caja((0, .1368, .0 + i * .006), (.016, .002, .0024), "negro") for i in range(3)]
    for s in (1, -1): filtro(o, (s * .05, .094, .004), s * 44, 8, .032, .016, "cartucho", "k_blanco", 1, "k_negro"); [o.tubo([punto(K, z, 90 - s * g, .007, 2.2) for g in (52, 64)] + [(s * .1, -.0, z + .008), (s * .08, -.08, z + .012)], .004, "correa", 5) for z in (-.004, .036)]
    antiojos(o, "ambar", "grafito", .088)


def cab_apoyo(o):
    """Soldador: la careta baja, con los dientes de yacaré pintados."""
    tapada(o, "encerado2"); casco_obra(o, "naranja", False)
    M = [(-.092, 0, .034, .034, .06, 2.3), (-.078, 0, .032, .062, .086, 2.4), (-.03, 0, .026, .09, .112, 2.6), (.03, 0, .016, .1, .127, 2.6), (.084, 0, .008, .103, .136, 2.6)]; cascara(o, M, "grafito", 2, 178, .006, 34, 2.6, labio=.003); ribete(o, M, .082, 2, 178, .004, "hierro", .005, 2.6, 30); q = lambda z, g, d=.0066: punto(M, z, g, d, 2.6)
    o.caja((0, .147, .05), (.116, .02, .05), "hierro", b=.005); o.caja((0, .1575, .05), (.1, .004, .036), "vidrio", b=.001); [o.bulon((s * .0535, .157, .05 + k * .02), (0, 1, 0), "laton", .0034, .0024) for s in (1, -1) for k in (1, -1)]
    for k, z0, dz in ((0, .004, -.021), (1, -.05, .021)):
        G_ = np.linspace(28, 152, 13); [o.malla([q(z0 + .004 * abs(g - 90) / 30, g - 4.6), q(z0 + dz + .004 * abs(g - 90) / 30, g), q(z0 + .004 * abs(g - 90) / 30, g + 4.6)], [(0, 1, 2) if k else (2, 1, 0)], "k_blanco") for g in G_]; [o.malla([q(z0 - dz * .28 + .004 * abs(g - 90) / 30, g - 5.2), q(z0 - dz * .28 + .004 * abs(g - 90) / 30, g + 5.2), q(z0 + .004 * abs(g - 90) / 30, g + 5.2), q(z0 + .004 * abs(g - 90) / 30, g - 5.2)], [(0, 1, 2, 3) if not k else (3, 2, 1, 0)], "cartucho") for g in G_]
    [torno(o, (s * .108, .004, .092), [(.0005, s * .014), (.018, s * .013), (.02, s * .002), (.018, 0)], "hierro", "x", 16) for s in (1, -1)]


def cab_tirador(o):
    """Onça: la cabeza del yaguareté de capucha; el que la lleva mira por el visor negro que quedó adentro de la boca."""
    tapada(o, "negro"); visor_corrido(o, ROSTRO, .012, .112, 64, "vidrio", None, .003); J = [(-.066, 0, .034, .034, .056), (-.052, 0, .034, .062, .084), (-.02, 0, .028, .08, .108), (.014, 0, .02, .087, .118)]; cascara(o, J, "piel_o", 6, 174, .012, 32, 2.2, labio=.005); ribete(o, J, .012, 10, 170, .0062, "negro", .008, 2.2, 28)
    for s in (1, -1): pua(o, punto(J, .012, 90 - s * 23, .008, 2.2), (0, .05, 1), .036, .0068, "k_blanco"); [pua(o, punto(J, .012, 90 - s * g, .008, 2.2), (0, .02, 1), .013, .0045, "k_blanco") for g in (6, 14, 34, 43, 52)]
    for z, g, a in ((-.03, 40, .009), (-.012, 62, .008), (-.034, 72, .008), (-.008, 34, .006), (-.048, 56, .007), (-.02, 84, .008)): [o.malla([punto(J, z + math.sin(w) * a, 90 - s * g + math.cos(w) * a * 560, .0128, 2.2) for w in np.linspace(0, 2 * math.pi, 9)[:-1]], [tuple(range(8))], "negro") for s in (1, -1)]
    S = [(-.06, 0, -.034, .104, .094), (.0, 0, -.028, .1, .104), (.08, 0, -.012, .102, .118), (.13, 0, -.008, .104, .122), (.18, 0, -.014, .086, .106), (.212, 0, -.02, .05, .066)]; cascara(o, S, "piel_o", 150, 390, .008, 32, 2.1, labio=.003); piel(o, [(.118, 0, -.006, .102, .122), (.15, 0, -.006, .1, .124), (.186, 0, -.012, .084, .108), (.216, 0, -.02, .05, .068), (.226, 0, -.024, .018, .024)], "piel_o", 34, 2.1)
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
