"""Las Tierras Sin Ley (ZAN): cuero viejo con púas, hombro de cubierta de auto, chapas con rayas amarillas y negras, vendas, cadenas y chatarra.
Nadie se viste igual a nadie. Cada clase con su cabeza: careta de chapa, casco con pañuelo colorado, máscara de gas y cresta, sombrero de ala.
Mismas ideas que ZAN_infanteria y ANARQUIA_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from mascaras import *
MATS = {**G.MATS, "campera": dict(c=(54, 45, 40), c2=(42, 36, 33), cm=.7, cu=.5, cb=.15, r=.58, me=0., g=.7, s=.95, ba=.2, fi=(126, 104, 84)), "remera": tela((92, 84, 74), (80, 73, 64)), "pantalon": tela((78, 68, 58), (64, 57, 50), cm=.5, ba=.24), "jean": tela((62, 76, 92), (52, 65, 80), (128, 140, 150)), "colorado": tela((166, 40, 32), (146, 34, 28)), "amarillo": dict(c=(206, 154, 40), c2=(186, 136, 34), cm=.6, cu=.5, cb=.15, r=.6, me=.1, g=.9, s=.95, ba=.1, fi=(112, 92, 70)),
        "pano": tela((166, 40, 32)), "arpillera": tela((152, 124, 82), (120, 96, 60), (196, 170, 126), cm=.22, cb=.06, ba=.2), "cresta": dict(c=(186, 52, 34), c2=(160, 40, 28), cm=.15, cu=.5, cb=.05, r=.95, me=0., g=.1, s=.6, ba=0., fi=(224, 120, 84)), "fieltro": dict(c=(74, 58, 42), c2=(62, 48, 35), cm=.6, cu=.5, cb=.15, r=.85, me=0., g=.5, s=.95, ba=.15, fi=(134, 110, 84)), "guante": dict(c=(66, 50, 38), c2=(52, 40, 31), cm=.8, cu=.5, cb=.15, r=.7, me=0., g=.5, s=.9, ba=.1, fi=(130, 104, 80))}


def rayas(o, F, n=6, d=.0008):
    """Peligro: franjas en diagonal sobre una chapa F(u, v, d)."""
    c = lambda u: max(0, min(1, u))
    for i in range(-3, n):
        for k in range(6):
            v, w = .04 + .92 * k / 6, .04 + .92 * (k + 1) / 6; a, b = (c((i + x) / n + v * .5) for x in (0, .5)); e, f = (c((i + x) / n + w * .5) for x in (0, .5))
            if b - a > .004 or f - e > .004: o.malla([F(a, v, d), F(b, v, d), F(f, w, d), F(e, w, d)], [(0, 1, 2, 3)], "k_negro")
def cadena(o, P, r=.0085):
    P = suave(P, 6)
    for i in range(0, len(P) - 1): a, b = V(P[i]), V(P[i + 1]); t = b - a; L = np.linalg.norm(t); t /= L; n = np.cross(t, (0, 1, 0) if i % 2 else (.6, .2, 1)); n /= np.linalg.norm(n); q = (a + b) / 2; o.tubo([q + t * L * .72 * math.cos(w) + n * r * math.sin(w) for w in np.linspace(0, 2 * math.pi, 9)], .0026, "acero", 5)


def ropa(o): traje(o, "remera", "campera", "pantalon")
def torso(o):
    F = abrigo(o, "campera", "cuero2", None, 20, "cuero2"); parche(o, F, .72, .5, .1, .2, "colorado"); parche(o, F, .28, .22, .12, .18, "jean")
    o.en("chapa", "chest"); T = tramo(SOBRE, 1.21, 1.26, 1.32, 1.375); cascara(o, T, "amarillo", 36, 88, .018, 12, 2.5, labio=.003); rayas(o, lambda u, v, d: punto(SOBRE, 1.215 + .155 * v, 87 - 50 * u, .018 + d, 2.5), 5); T2 = tramo(SOBRE, 1.17, 1.22, 1.28, 1.33); cascara(o, T2, "oxido", 94, 146, .016, 12, 2.5, labio=.003); remaches(o, SOBRE, [(1.185, 100), (1.185, 140), (1.315, 100), (1.315, 140)], "acero", .016, .006, .004, 2.5); remaches(o, SOBRE, [(1.225, 42), (1.225, 82), (1.36, 42), (1.36, 82)], "acero", .018, .006, .004, 2.5)
    [o.tubo([punto(SOBRE, 1.2 + .03 * k, 104 + 5 * k, .0168, 2.5), punto(SOBRE, 1.225 + .03 * k, 128 + 5 * k, .0168, 2.5)], .0036, "hierro", 5) for k in range(3)]; cadena(o, [punto(SOBRE, 1.375, 40, .02, 2.5), punto(SOBRE, 1.18, 74, .03, 2.5), punto(SOBRE, 1.15, 100, .03, 2.5), punto(SOBRE, 1.33, 144, .02, 2.5)])
    for a, b in ((44, 214), (136, 326)): s = 1 if a < 90 else -1; o.tubo(suave([punto(SOBRE, 1.37, a, .017, 2.5), (s * .108, .072, 1.482), (s * .112, .0, 1.5), (s * .108, -.066, 1.48), punto(SOBRE, 1.28, 270 + s * 10, .013, 2.5), punto(SOBRE, 1.1, 270 - s * 24, .013, 2.5)], 5), .0115, "correa", 6)
    for i in range(5): p = V(punto(SOBRE, 1.4 - i * .07, 270, .012, 2.5)); pua(o, p, (0, -1, .25), .05, .011)
def cadera(o): B = cintura(o, "cuero2", "hierro", ((150, "cuero"), (30, "lona"), (168, "lona"))); cantimplora(o, .07, "oxido", "cuero"); riñonera(o, "cuero", -.05); o.en("cinto", "hips"); cadena(o, [punto(B, 1.0, 62, .016, 2.5), punto(B, .93, 40, .03, 2.5), punto(B, .95, 10, .03, 2.5), punto(B, 1.0, -14, .016, 2.5)])
def faldas(o): faldones(o, "campera", None, .74, roto=.1, dibujo=lambda o, H, k: parche(o, H, .55, .55, .26, .3, "jean" if k == 1 else "colorado"))
def pierna(o):
    polaina(o, "cuero2", "correa", .43); rodillera(o, "oxido", "cuero2", "acero"); C.bota(o, "cuero2", "goma", "hierro", None, "correa", "hierro"); musleras(o, "cuero"); o.en("rodilla", "shR"); R = RODILLA; pua(o, punto(R, .523, 90, .02, 2.4), normal(90), .05, .011); o.en("cana", "shR"); L = [(z, a, b, c + .012, d + .012) for z, a, b, c, d in tramo(CANILLA, .24, .32, .4)]; cascara(o, L, "hierro", 44, 136, .005, 12, 2.4, labio=.002); remaches(o, L, [(.26, 56), (.26, 124), (.385, 56), (.385, 124)], "laton", .005, .005, .003, 2.4)
def brazo(o):
    """Cubierta de moto por hombrera, con tres púas."""
    o.en("hombro", "uaR"); H = [(z, a, b, c + .012, d + .012) for z, a, b, c, d in tramo(HOMBRO, 1.335, 1.375, 1.42, 1.465)]; cascara(o, H, "goma", -86, 86, .012, 24, 2.3, labio=.004)
    for z in (1.35, 1.385, 1.42, 1.452): [cascara(o, [corte(H, z - .011), corte(H, z + .011)], "goma", g, g + 12, .019, 3, 2.3, labio=.002) for g in range(-84 + (6 if z in (1.385, 1.452) else 0), 80, 21)]
    piel(o, [(z, a, b, c + .018, d + .018) for z, a, b, c, d in tramo(HOMBRO, 1.462, 1.482, 1.496)] + [(1.516, .15, 0, .022, .032), (1.522, .148, 0, .008, .012)], "oxido", 26, 2.3)
    for g, z in ((-42, 1.47), (0, 1.478), (42, 1.47)): p = V(punto(H, min(z, 1.465), g, .008, 2.3)); pua(o, p, (math.cos(math.radians(g)), math.sin(math.radians(g)) * .8, .9), .085, .015)
    cascara(o, tramo(HOMBRO, 1.4, 1.42), "correa", 90, 270, .005, 14, 2.4); o.en("codo", "laR"); vendas(o, CODO, "venda", .92, 1.0, 4); guantelete(o, "cuero2", "hierro", "laton"); C.mano(o, "guante", "cuero2"); torno(o, (.2, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.0005, -.024)], "hierro", "y", 18); pua(o, (.2, -.066, 1.135), (0, -1, 0), .045, .01)
def unicos(o): machete(o, vaina="cuero2", mango_="venda")


def cab_asalto(o): tapada(o, "cuero2"); careta_chapa(o, "hierro", "oxido", True, 3); [pua(o, (0, -.02 - .03 * i, .198 - .014 * i * i), (0, -.4 * i - .1, 1), .07, .012) for i in range(3)]; piel(o, [(.16, 0, -.02, .078, .094), (.19, 0, -.022, .06, .074), (.206, 0, -.022, .02, .03)], "cuero2", 26, 2.1)
def cab_antitanque(o):
    """Casco heredado, antiparras y el pañuelo colorado."""
    tapada(o, "cuero2"); panuelo_cara(o, "colorado", "k_blanco"); piel(o, PELO, "cuero2", 26, 2.1); S = [(.1, 0, -.008, .104, .124), (.13, 0, -.01, .104, .123), (.17, 0, -.014, .092, .11), (.202, 0, -.018, .066, .08), (.218, 0, -.018, .034, .042), (.223, 0, -.018, .012, .015)]; piel(o, S, "lona", 36, 2.1); cascara(o, [(.086, 0, -.012, .116, .14), (.108, 0, -.008, .105, .126)], "lona", 0, 359.9, .004, 36, 2.1, labio=.002); cascara(o, tramo(S, .122, .142), "goma", 0, 359.9, .003, 34, 2.1); [caja(o, punto(S, .132, g, .008, 2.1), (.016, .012, .04), "laton" if g < 90 else "k_blanco", r=rot("z", g - 90), b=.003) for g in (48, 130)]; antiojos(o, "ambar", "laton"); barbijo(o)
def cab_apoyo(o):
    """Capucha de goma con costuras y tachas, máscara de gas y la cresta que le sale de arriba."""
    tapada(o, "goma"); piel(o, BOCHA, "goma", 28, 2.1); mascara_gas(o, "goma", 1, "celeste"); [o.tubo([punto(BOCHA, z, g, .001, 2.1) for z in (.094, .12, .155, .186, .202)], .0032, "cuero2", 5) for g in (32, 148, 212, 328)]; cascara(o, tramo(BOCHA, .096, .114), "cuero", 0, 359.9, .005, 34, 2.1, labio=.002); [pua(o, punto(BOCHA, .105, g, .005, 2.1), normal(g), .014, .0055) for g in range(15, 360, 30)]
    for i in range(17): t = i / 16; p = V([0, -.012 + .104 * math.cos(math.radians(38 + 142 * t)), .098 + .108 * math.sin(math.radians(38 + 142 * t))]); d = p - V([0, -.012, .09]); d /= np.linalg.norm(d); [pua(o, p + V([x, 0, 0]) - d * .01, d + V([x * 5, .1 * math.sin(i * 2.), 0]), .085 + .02 * math.sin(i * 1.7), .012, "cresta") for x in (-.007, .007)]
def cab_tirador(o):
    """El espantapájaros: bolsa de arpillera atada al cuello, boca cosida, un botón por ojo y en el otro la mira colorada."""
    tapada(o, "negro", .19); S = [(-.104, 0, .002, .1, .104), (-.086, 0, .002, .086, .09), (-.068, 0, .005, .071, .077), (-.05, 0, .009, .077, .089), (-.02, 0, .01, .087, .106), (.03, 0, .007, .094, .117), (.07, 0, .001, .096, .12), (.108, 0, -.004, .094, .114)]; trapo(o, S, "arpillera", 40, 2.15, .009, [(-.045, .006, .025), (.0, .004, .035), (.05, .003, .03)])
    for i in range(3): o.tubo([punto(S, -.074 + i * .0068 + .002 * math.sin(math.radians(g * 2 + i * 90)), g, .003, 2.15) for g in range(0, 361, 15)], .0042, "venda", 6)
    [o.tubo(suave([punto(S, -.068, 74, .005, 2.15), punto(S, -.09, 70 + k * 9, .012, 2.15), punto(S, -.13, 66 + k * 14, .008, 2.15)], 3), .004, "venda", 5) for k in (0, 1)]
    F = lambda z, g, d=.0065: punto(S, z, g, d, 2.15); B = lambda g: .012 + .012 * ((g - 90) / 34) ** 2; o.tubo([F(B(g), g) for g in np.linspace(56, 124, 15)], .0026, "k_negro", 5); [o.tubo([F(B(g) - .0105, g - 1.2), F(B(g), g, .009), F(B(g) + .0105, g + 1.2)], .0021, "k_negro", 5) for g in np.linspace(60, 120, 8)]
    H = lienzo(o, lambda u, v, d: F(.026 + .036 * v, 132 + 26 * u, .0072 + d), "colorado", 5, 4, .003); [o.tubo([H(u, v, .001), H(u + du, v + dv, .001)], .0016, "k_negro", 4) for u, v, du, dv in [(x, .02, .0, -.12) for x in (.15, .4, .65, .9)] + [(x, .98, .0, .12) for x in (.15, .4, .65, .9)] + [(.02, y, -.1, 0) for y in (.25, .7)] + [(.98, y, .1, 0) for y in (.25, .7)]]
    o.tubo([F(z, 84 - 3 * math.sin(z * 60), .006) for z in np.linspace(.034, .1, 8)], .0022, "k_negro", 5); [o.tubo([F(z, 81 - 3 * math.sin(z * 60), .0075), F(z + .003, 88 - 3 * math.sin(z * 60), .0075)], .0018, "k_negro", 4) for z in np.linspace(.04, .096, 6)]
    o.mover(mat(rot("z", 17), (-.036, .123, .078))); torno(o, (0, 0, 0), [(.0175, -.008), (.018, .003), (.0155, .0055), (.012, .0035), (.0005, .003)], "k_negro", "y", 20); [o.caja((0, .0045, 0), (.017, .003, .0032), "colorado", r=rot("y", a)) for a in (45, -45)]; o.volver()
    sombrero(o, "fieltro", "colorado", .09, .11, .025); torno(o, (.036, .112, .08), [(.028, -.02), (.031, .008), (.026, .014), (.024, .012)], "laton", "y", 22); torno(o, (.036, .12, .08), [(.025, 0), (.014, .004), (.0005, .006)], "k_rojo", "y", 18); tor(o, (.036, .124, .08), .0262, .0026, "hierro", "y", 22, 6)


def moc_asalto(o): mochila(o, .11, -.18, .05, .05, "cuero"); rollo(o, (0, -.07, .1), .33, .05, "jean", "colorado"); bandera(o, -.1, -.075, -.2, .6, "colorado", .2, .24, craneo)
def craneo(o, H):
    """Calavera pintada a mano."""
    q = lambda x, y, d=.0008: H(.5 + x * .34, .56 + y * .34, d); o.malla([q(.78 * math.cos(a), .1 + .72 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], [tuple(range(16))], "k_blanco"); o.malla([q(x, y) for x, y in ((-.42, -.5), (.42, -.5), (.36, -1.), (-.36, -1.))], [(0, 1, 2, 3)], "k_blanco"); [o.malla([q(s * .32 + .19 * math.cos(a), .06 + .2 * math.sin(a), .0016) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], [tuple(range(10))], "k_negro") for s in (1, -1)]; o.malla([q(-.08, -.34, .0016), q(.08, -.34, .0016), q(0, -.14, .0016)], [(0, 1, 2)], "k_negro"); [o.malla([q(x - .02, -.98, .0016), q(x + .02, -.98, .0016), q(x + .02, -.62, .0016), q(x - .02, -.62, .0016)], [(0, 1, 2, 3)], "k_negro") for x in (-.18, 0, .18)]
def moc_antitanque(o): mochila(o, .12, -.2, .05, .045, "lona"); cohetes(o, ((-.07, -.07, .03), (.0, -.105, .05), (.07, -.07, .03)), cono="amarillo")
def moc_apoyo(o): bidon(o, (-.065, -.085, .02), "colorado", .066, .3, "hierro"); bidon(o, (.075, -.08, -.0), "oxido", .056, .25, "hierro"); caja_balas(o, (0, -.08, -.21), (.27, .12, .1), "amarillo", "k_negro"); o.tubo(suave([(-.05, -.08, .18), (.02, -.06, .23), (.1, -.07, .14)], 6), .009, "goma", 8)
def moc_tirador(o): radio(o, (.0, -.07, .0), "amarillo", .6); rollo(o, (0, -.07, -.19), .3, .05, "campera", "colorado"); cadena(o, [(-.09, -.112, .1), (-.03, -.13, .04), (.04, -.13, .05), (.09, -.112, .1)])
def construir(): return armar(globals(), (ropa, torso, cadera, faldas, pierna, brazo, unicos))
