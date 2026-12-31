"""El Néyed (ZWM), la gente del desierto alto: sobretodo color arena, pañuelo de cabeza con cordón, antiparras, hombros de cuero oscuro, armadura de
lona acolchada y el panel solar a la espalda, que carga la radio, el agua y la mira. Cada clase con su cabeza y su bulto.
Mismas ideas que ZWM_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from mascaras import *
MATS = {**G.MATS, "arena": tela((172, 144, 100), (140, 112, 76), (212, 188, 146), cm=.24, cb=.1), "arena2": tela((132, 106, 72), (118, 94, 63)), "crudo": tela((206, 192, 160), (190, 175, 142), (226, 216, 190)), "pantalon": tela((112, 98, 72), (88, 78, 60), cm=.3), "oscuro": dict(c=(58, 52, 46), c2=(46, 42, 38), cm=.8, cu=.5, cb=.15, r=.66, me=0., g=.5, s=.95, ba=.2, fi=(118, 106, 90)),
        "indigo": tela((44, 58, 92), (36, 48, 78), (92, 106, 138)), "ocre": tela((178, 116, 48), (156, 100, 42)), "pano": tela((52, 66, 100)), "solar": dict(c=(18, 30, 58), r=.12, me=.3, g=.1, s=.2, ba=0.), "celda": dict(c=(150, 160, 172), r=.3, me=.6, g=0., s=0., ba=0.),
        "pelo": dict(c=(32, 26, 23), r=.94, me=0., g=.15, s=.7, ba=0., fi=(66, 56, 50)), "guante": dict(c=(84, 66, 48), c2=(68, 53, 38), cm=.8, cu=.5, cb=.15, r=.75, me=0., g=.4, s=.9, ba=.1, fi=(140, 116, 88))}


def zigzag(o, H, k):
    """Guarda tejida del ruedo."""
    for v, m in ((.04, "indigo"), (.2, "indigo")): [o.malla([H(i / 14, v, .0006), H((i + 1) / 14, v, .0006), H((i + 1) / 14, v + .02, .0006), H(i / 14, v + .02, .0006)], [(0, 1, 2, 3)], m) for i in range(14)]
    for i in range(10): u = i / 10; o.malla([H(u, .08, .0007), H(u + .05, .17, .0007), H(u + .1, .08, .0007), H(u + .05, .115, .0007)], [(0, 1, 2, 3)], "ocre")


def ropa(o): traje(o, "crudo", "arena", "pantalon")
def torso(o):
    F = abrigo(o, "arena", "arena2", None, 24, "arena2"); parche(o, F, .16, .3, .1, .2, "indigo"); parche(o, F, .7, .6, .1, .16, "pantalon")
    o.en("pecho2", "chest"); T = tramo(SOBRE, 1.1, 1.16, 1.24, 1.32, 1.38); cascara(o, T, "oscuro", 34, 146, .015, 20, 2.5, labio=.004)
    for z in (1.13, 1.18, 1.23, 1.28, 1.33): ribete(o, SOBRE, z, 36, 144, .0032, "correa", .016, 2.5, 18)
    for g in (52, 90, 128): p = punto(SOBRE, 1.155, g, .016, 2.5); bolsillo(o, (p[0], p[1], 1.105), (.062, .034, .1), "arena2", g - 90, "laton")
    for s in (1, -1): o.tubo(suave([punto(SOBRE, 1.375, 90 - s * 34, .016, 2.5), (s * .106, .074, 1.484), (s * .11, .0, 1.502), (s * .106, -.066, 1.482), punto(SOBRE, 1.3, 270 + s * 30, .014, 2.5)], 4), .0125, "correa", 6)
    panuelo(o, "crudo", False)
def cadera(o): cintura(o, "cuero2", "laton", ((150, "cuero"), (30, "cuero")), "indigo"); cantimplora(o, .078, "laton", "lona"); cantimplora(o, -.005, "laton", "lona"); riñonera(o, "lona", -.085)
def faldas(o): faldones(o, "arena", "arena2", .5, roto=.05, dibujo=zigzag)
def pierna(o): o.en("cana", "shR"); vendas(o, [(.13, .1, -.004, .054, .063)] + CANILLA, "venda", .15, .34, 7); rodillera(o, "oscuro", "cuero2", "laton"); C.bota(o, "cuero", "goma", None, None, "correa", "laton"); musleras(o, "pantalon")
def brazo(o):
    """Hombro acolchado de cuero, con la correa de siempre."""
    H = HOMBRO; o.en("hombro", "uaR")
    for z0, z1, d in ((1.345, 1.39, .012), (1.385, 1.432, .017), (1.428, 1.472, .02)): L = [(z, a, b, c + e, f + e) for (z, a, b, c, f), e in zip(tramo(H, z0, (z0 + z1) / 2, z1), (d - .005, d + .004, d - .004))]; cascara(o, L, "oscuro", -98, 98, .009, 24, 2.3, labio=.004); [o.tubo([punto(L, z, g, .0085, 2.3) for z in np.linspace(z0 + .006, z1 - .006, 4)], .0022, "correa", 4) for g in (-60, -20, 20, 60)]
    piel(o, [(z, a, b, c + .02, d + .02) for z, a, b, c, d in tramo(H, 1.462, 1.482, 1.496)] + [(1.518, .15, 0, .022, .032), (1.524, .148, 0, .008, .012)], "oscuro", 28, 2.3); cascara(o, tramo(H, 1.4, 1.42), "correa", 100, 260, .005, 14, 2.4)
    o.en("codo", "laR"); vendas(o, CODO, "venda", .93, 1.08, 6); punos(o, "arena2", (1.13, 1.165)); C.mano(o, "guante", "oscuro"); codera(o, "oscuro")
def unicos(o):
    """Daga curva al frente de la faja."""
    o.en("daga", "hips"); o.mover(mat(rot("y", -24), (.075, .15, 1.075))); P = [(0, 0), (.004, -.05), (.018, -.1), (.044, -.135), (.074, -.145)]; o.tubo(suave([(x, 0, z) for x, z in P], 4), .0145, "cuero2", 10); [tor(o, (x, 0, z), .0155, .0034, "laton", "z", 14, 6) for x, z in P[1:4]]; o.caja((0, 0, .004), (.046, .022, .012), "laton", b=.003); piel(o, [(.01, 0, 0, .01, .01), (.045, 0, 0, .008, .008), (.075, 0, 0, .015, .011), (.082, 0, 0, .012, .009)], "madera", 14, 2.3); o.volver()


def cab_asalto(o): tapada(o, "crudo", nariz=False); kefia(o, "crudo", "k_negro", "k_negro", True); antiojos(o, "celeste", "laton")
def cab_antitanque(o):
    """Respirador de arena: cuero, rejilla de cobre al medio y un filtro de cada lado."""
    tapada(o, "arena", nariz=False); kefia(o, "arena", "ocre", "cuero2", False); K = ROSTRO[:4] + [corte(ROSTRO, .06)]; placa(o, K, "cuero", 26, 154, .0085, 28, 2.2, "laton", .003); o.tubo([punto(K, z, 90, .0095, 2.2) for z in np.linspace(.03, .058, 5)], .003, "laton", 6)
    o.torno((0, .125, .008), [(.026, -.012), (.0265, .008), (.022, .014), (.019, .014), (.018, .009)], "cobre", "y", 24); [o.caja((0, .1335, -.002 + i * .0066), (.03, .003, .0028), "laton") for i in range(4)]; torno(o, (0, .125, .008), [(.018, .008), (.0005, .0075)], "negro", "y", 18)
    for s in (1, -1): filtro(o, (s * .056, .088, .0), s * 48, 10, .0225, .024, "oscuro", "cobre", 2); cascara(o, tramo(ROSTRO, .028, .042), "correa", *sorted((90 - s * 62, 90 - s * 100)), .006, 8, 2.2)
    antiojos(o, "ambar", "laton", .088)
def cab_apoyo(o): tapada(o, "indigo"); turbante(o, "indigo", None, .004, True); panuelo_cara(o, "indigo", "crudo"); antiojos(o, "celeste", "grafito")
def cab_tirador(o):
    """Una lente sola, la larga, en el ojo derecho."""
    tapada(o, "arena2", nariz=False); kefia(o, "arena2", "arena", "cuero2", True); torno(o, (.036, .108, .088), [(.03, -.02), (.031, .006), (.024, .01), (.022, .05), (.026, .056), (.026, .066), (.021, .066), (.02, .056)], "laton", "y", 22); torno(o, (.036, .168, .088), [(.021, 0), (.012, .003), (.0005, .004)], "celeste", "y", 18); torno(o, (-.036, .1, .088), [(.03, -.018), (.031, .01), (.025, .016), (.0005, .014)], "oscuro", "y", 22); cascara(o, [(.076, 0, -.004, .094, .118), (.1, 0, -.004, .096, .12)], "correa", 146, 394, .005, 28, 2.15)


def moc_asalto(o): mochila(o, .115, -.19, .06, .05, "lona"); panel(o, (0, -.13, .0), .3, .24, -14, "hierro", 3, 2); rollo(o, (0, -.07, .125), .34, .046, "ocre", "indigo")
def moc_antitanque(o): mochila(o, .12, -.2, .05, .045, "arena2"); cohetes(o, ((-.07, -.07, .03), (.0, -.105, .05), (.07, -.07, .03)), cono="arena"); rollo(o, (0, -.08, -.245), .3, .042, "indigo", "crudo")
def moc_apoyo(o):
    """El agua de todos: dos odres de lata y la caja de cinta."""
    [bidon(o, (s * .068, -.08, .0), "cobre", .064, .27, "laton") for s in (1, -1)]; caja_balas(o, (0, -.075, -.2), (.26, .11, .1), "arena2"); o.tubo(suave([(-.03, -.08, .16), (.0, -.1, .2), (.03, -.08, .16)], 5), .008, "laton", 7); panel(o, (0, -.16, .03), .24, .2, -12, "hierro", 2, 2)
def moc_tirador(o): radio(o, (0, -.07, -.02), "arena2", .66); panel(o, (0, -.06, .16), .3, .18, -58, "hierro", 3, 2); rollo(o, (0, -.07, -.19), .3, .046, "arena", "ocre")
def construir(): return armar(globals(), (ropa, torso, cadera, faldas, pierna, brazo, unicos))
