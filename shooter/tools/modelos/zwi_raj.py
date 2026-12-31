"""Los Principados del Raj (ZWI): túnica de algodón con guarda dorada, peto de escamas de oro cosidas, hombreras nervadas, faja y bombacha metida
en vendas. Cada clase con su cabeza: turbante blanco con antiparras, turbante colorado, yelmo con púa y cota, y el sombrero de los gurkhas con el kukri.
Mismas ideas que ZWI_infanteria del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
from gente import *
import gente as G
from mascaras import *
MATS = {**G.MATS, "kurta": tela((176, 98, 38), (156, 84, 32), (222, 158, 96)), "kurta2": tela((98, 36, 64), (82, 28, 52), (156, 90, 116)), "salvar": tela((206, 194, 170), (186, 173, 148), (228, 220, 202), ba=.18), "blanco": tela((214, 206, 186), (196, 187, 166), (232, 226, 210)), "rojo": tela((168, 36, 40), (146, 30, 34)), "naranja": tela((214, 112, 32), (194, 98, 28), (240, 168, 96)),
        "oro": dict(c=(192, 142, 62), c2=(164, 116, 46), cm=.5, cu=.5, cb=.2, r=.34, me=.85, g=.6, s=.9, ba=.03, fi=(236, 198, 122)), "oro2": dict(c=(140, 98, 46), r=.42, me=.8, g=.5, s=.8, ba=.03, fi=(206, 164, 98)),
        "pano": tela((206, 106, 32)), "pelo": dict(c=(28, 23, 21), r=.94, me=0., g=.15, s=.7, ba=0., fi=(62, 52, 46)), "laca_t": dict(c=(214, 116, 34), c2=(196, 100, 28), cm=.6, cu=.5, cb=.15, r=.32, me=0., g=.6, s=.95, ba=.05, fi=(240, 184, 124)), "fieltro": tela((112, 100, 62), (96, 85, 52)), "guante": dict(c=(104, 62, 40), c2=(84, 50, 32), cm=.8, cu=.5, cb=.15, r=.7, me=0., g=.4, s=.9, ba=.05, fi=(160, 114, 82))}


def guarda_oro(o, H, k):
    """Guarda del ruedo: dos filetes y rombos."""
    for v, w in ((.03, .022), (.17, .012)): [o.malla([H(i / 14, v, .0006), H((i + 1) / 14, v, .0006), H((i + 1) / 14, v + w, .0006), H(i / 14, v + w, .0006)], [(0, 1, 2, 3)], "k_oro") for i in range(14)]
    for i in range(9): u = (i + .5) / 9; o.malla([H(u - .036, .112, .0007), H(u, .072, .0007), H(u + .036, .112, .0007), H(u, .152, .0007)], [(0, 1, 2, 3)], "k_oro")


def ropa(o): traje(o, "kurta", "kurta2", "salvar")
def torso(o):
    lamelar(o, "oro", "k_rojo", 8, 1.1, 1.385, (22, 158), 12); o.en("lamelar", "chest"); [cascara(o, tramo(SOBRE, z - .013, z + .013), "cuero2", a, a + 44, .006, 8, 2.5, labio=.002) for z in (1.14, 1.27) for a in (-22, 158)]; cascara(o, tramo(SOBRE, 1.376, 1.4), "oro2", 20, 160, .015, 22, 2.5, labio=.003); cascara(o, tramo(SOBRE, 1.376, 1.4), "oro2", 200, 340, .015, 22, 2.5, labio=.003)
    for s in (1, -1): o.tubo(suave([punto(SOBRE, 1.395, 90 - s * 36, .014, 2.5), (s * .108, .07, 1.48), (s * .112, .0, 1.498), (s * .108, -.066, 1.478), punto(SOBRE, 1.395, 270 + s * 36, .014, 2.5)], 4), .013, "cuero2", 6)
    c = V(punto(SOBRE, 1.25, 90, .021, 2.5)); torno(o, c, [(.04, -.004), (.043, .003), (.034, .009), (.012, .013), (.0005, .015)], "oro", "y", 28); tor(o, c + V([0, .006, 0]), .037, .0034, "k_rojo", "y", 28, 6)
    for i in range(12): a = 2 * math.pi * i / 12; pua(o, c + V([math.cos(a) * .04, .001, math.sin(a) * .04]), (math.cos(a), .0, math.sin(a)), .016, .006, "oro")
    panuelo(o, "naranja", True, True)
def cadera(o): cintura(o, "cuero2", "oro", ((150, "cuero"), (30, "cuero")), "rojo"); o.en("cinto", "hips"); [lienzo(o, lambda u, v, d, x=x, L=L: V([x + (u - .5) * (.05 + .02 * (1 - v)), .128 + .012 * (1 - v) + .004 * math.sin(v * 7 + x * 40) + d, 1.06 - L * (1 - v)]), "rojo", 3, 8, .005) for x, L in ((-.07, .3), (-.1, .22))]; cantimplora(o, .07, "oro2", "kurta2")
def faldas(o): faldones(o, "kurta", None, .68, dibujo=guarda_oro)
def pierna(o): o.en("cana", "shR"); vendas(o, [(.13, .1, -.004, .054, .063)] + CANILLA, "naranja", .15, .43, 9); rodillera(o, "oro2", "cuero2", "oro", "oro"); C.bota(o, "cuero", "goma", None, None, "correa", "oro"); musleras(o, "salvar", False)
def brazo(o):
    H = HOMBRO
    for z0, z1, d in ((1.335, 1.372, .01), (1.362, 1.402, .015), (1.394, 1.44, .021), (1.43, 1.476, .024)):
        L = [(z, a, b, c + d, e + d) for z, a, b, c, e in tramo(H, z0, (z0 + z1) / 2, z1)]; o.en("hombro", "uaR"); cascara(o, L, "oro", -104, 104, .006, 24, 2.3, labio=.0025); ribete(o, L, z0 + .003, -104, 104, .0036, "oro2", .006, 2.3, 22)
    piel(o, [(z, a, b, c + .026, d + .026) for z, a, b, c, d in tramo(H, 1.462, 1.482, 1.494)] + [(1.522, .15, 0, .024, .034), (1.53, .148, 0, .008, .012)], "oro", 28, 2.3); torno(o, (.262, 0, 1.428), [(.018, .0), (.015, .008), (.0005, .012)], "k_rojo", "x", 16); tor(o, (.262, 0, 1.428), .0185, .003, "oro2", "x", 18, 6); ribete(o, H, 1.312, 0, 360, .009, "kurta2", .001, 2.3, 26)
    punos(o, "k_oro"); guantelete(o, "cuero", "oro", "oro2"); C.mano(o, "guante"); codera(o, "cuero")
def unicos(o):
    """Kukri al cinto, con la vaina curva."""
    o.en("kukri", "hips"); o.mover(mat(rot("y", 62) @ rot("z", 0), (.0, -.15, 1.05)));
    prisma_x(o, [(-.022, 0), (.022, 0), (.034, -.09), (.016, -.19), (-.02, -.25), (-.03, -.17), (-.018, -.08)], .022, "cuero2"); o.caja((0, 0, .004), (.052, .026, .014), "oro", b=.003); piel(o, [(.01, 0, 0, .013, .011), (.05, 0, 0, .016, .012), (.09, 0, 0, .013, .011), (.112, 0, 0, .021, .014)], "madera", 14, 2.4); o.volver()


def cab_asalto(o):
    """Turbante blanco, antiparras y el velo de escamas doradas cosidas sobre seda."""
    tapada(o, "kurta2"); turbante(o, "blanco", None, .0, True, "oro"); T = [(-.112, 0, .034, .072, .09), (-.06, 0, .028, .074, .096), (-.01, 0, .02, .078, .104), (.03, 0, .013, .084, .111), (.064, 0, .004, .0895, .1165)]; F = lambda u, v, d: punto(T, .062 - (.166 - .05 * abs(2 * u - 1) ** 1.6) * (1 - v), 166 - 152 * u, .003 + d, 2.15)
    lienzo(o, F, "kurta2", 20, 8, .004); escamas(o, lambda u, v, d: F(u, .03 + .95 * v, .002 + d), 13, 12, "oro", "oro2", 1.75, .0034, 5); o.tubo([F(u, 1, .003) for u in np.linspace(0, 1, 25)], .0036, "oro", 6); o.tubo([F(u, 0, .001) for u in np.linspace(0, 1, 25)], .003, "oro", 6); [o.torno(V(F(u, 0, .001)) + V([0, 0, -.01]), [(.0008, -.007), (.0042, -.001), (.0008, .007)], "oro", "z", 6, tapas=False) for u in np.linspace(.04, .96, 15)]
    antiojos(o, "celeste", "oro")


def cab_antitanque(o):
    """Turbante colorado y careta de laca: el hocico y las rayas del tigre, con dos colmillos."""
    tapada(o, "kurta2"); turbante(o, "rojo", "k_oro", .008, True); K = ROSTRO[:4] + [corte(ROSTRO, .066)]; placa(o, K, "laca_t", 12, 168, .0085, 34, 2.2, "oro", .0032); q = lambda z, g, d=.0092: punto(K, z, g, d, 2.2)
    piel(o, [(-.012, 0, .104, .026, .014), (.004, 0, .111, .034, .02), (.022, 0, .113, .031, .02), (.042, 0, .114, .019, .015), (.058, 0, .116, .0125, .008)], "laca_t", 20, 2.2); piel(o, [(.024, 0, .13, .006, .005), (.034, 0, .132, .013, .0065), (.04, 0, .13, .011, .005)], "k_negro", 12, 2.2); o.tubo([(0, .1345, .026), (0, .1345, .01)], .0018, "k_negro", 5); [o.tubo(suave([(0, .1345, .01), (s * .014, .13, .003), (s * .029, .119, .009)], 3), .0022, "k_negro", 5) for s in (1, -1)]
    for s in (1, -1):
        for z, z1, g0, g1, w in ((.058, .05, 74, 30, .0052), (.044, .035, 76, 36, .0058), (.027, .02, 74, 40, .0056), (.009, .006, 70, 38, .0052), (-.01, -.011, 62, 30, .0046), (-.028, -.027, 50, 20, .0038)):
            R = [(t_, z + (z1 - z) * t_ + .003 * math.sin(t_ * 5), 90 - s * (g0 + (g1 - g0) * t_), w * (1 - t_) ** .7) for t_ in np.linspace(0, 1, 6)]
            for (_, za, ga, wa), (_, zb, gb, wb) in zip(R, R[1:]): P = [q(za - wa, ga), q(zb - wb, gb), q(zb + wb, gb), q(za + wa, ga)]; o.malla(P, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], "k_negro")
        pua(o, (s * .0165, .129, .006), (s * .02, .12, -1), .026, .0052, "k_blanco"); [o.tubo([(s * (.012 + .005 * i), .1335 - .0012 * i, .017 - .004 * (i % 2)), (s * (.0125 + .005 * i), .1345 - .0012 * i, .0165 - .004 * (i % 2))], .0014, "k_negro", 4) for i in range(3)]
    antiojos(o, "ambar", "oro", .09)


def cab_apoyo(o):
    """Yelmo con púa, nasal corrido y la cota cerrada sobre la cara: quedan solo los dos cristales."""
    tapada(o, "negro"); cascara(o, tramo(ROSTRO, .048, .078, .106), "hierro", 24, 156, .001, 26, 2.2); oculares(o, .079, .036, .114, 18, r=.0195, m="ambar", aro="oro", base="cuero2")
    A = [(-.13, 0, -.004, .146, .134), (-.07, 0, .008, .108, .114), (-.02, 0, .014, .09, .11), (.02, 0, .01, .0895, .1145), (.06, 0, .004, .0935, .1195)]; cota(o, A, -.126, .052, 12, 168, "hierro", "oro", 5, 30, .003, .0135); ribete(o, A, .054, 12, 168, .0034, "oro", .005, 2.1, 24); S = [(.1, 0, -.006, .096, .115), (.13, 0, -.008, .098, .117), (.165, 0, -.012, .09, .108), (.2, 0, -.014, .068, .082), (.226, 0, -.014, .038, .046), (.246, 0, -.014, .014, .016)]; piel(o, S, "hierro", 36, 2.1); [o.tubo([punto(S, z, g, .0004, 2.1) for z in (.13, .165, .2, .226, .244)], .0036, "oro", 6) for g in range(0, 360, 45)]; cascara(o, tramo(S, .1, .124), "oro", 0, 359.9, .005, 38, 2.1, labio=.002)
    o.torno((0, -.014, .244), [(.014, -.004), (.017, .004), (.009, .012), (.012, .02), (.006, .03)], "oro", "z", 16); pua(o, (0, -.014, .27), (0, 0, 1), .09, .0065, "acero"); o.tubo([(0, .114, .16), (0, .124, .12), (0, .128, .062)], .0056, "oro", 8); o.caja((0, .128, .056), (.026, .006, .02), "oro", b=.003)
    for s in (1, -1): o.torno((s * .05, .098, .16), [(.0085, -.012), (.0095, .02), (.0065, .03)], "oro", "z", 12); pluma_(o, (s * .05, .096, .19), s)
    K = [(-.12, 0, -.022, .15, .124), (-.06, 0, -.016, .118, .108), (.0, 0, -.01, .1, .11), (.106, 0, -.006, .098, .117)]
    for j in range(17):
        z = -.12 + j * .0135; n = 44
        for i in range(n): g = 142 + 256 * (i + .5 * (j % 2)) / n; p = V(punto(K, z, g, .002, 2.1)); q = V(punto(K, z, g, .012, 2.1)) - p; o.malla([p + V([-q[1] * .55, q[0] * .55, 0]), p + V([0, 0, -.0068]) + q * .12, p + V([q[1] * .55, -q[0] * .55, 0]), p + V([0, 0, .0068]) + q * .12], [(3, 2, 1, 0)], "hierro" if j % 5 else "oro")
    cascara(o, K, "negro", 140, 400, .0012, 34, 2.1, labio=.0005)
def pluma_(o, p, s): lienzo(o, lambda u, v, d: V(p) + V([s * .012 * v + (u - .5) * .026 * math.sin(math.pi * min(1, v * .8 + .2)), -.05 * v * v + d, .12 * v]), "rojo" if s > 0 else "blanco", 2, 6, .003)
def cab_tirador(o): tapada(o, "fieltro"); T = embozo(o, "kurta2", .062, -.068, .003, "kurta2", arruga=.6); [o.tubo([punto(T, z, g, .003, 2.15) for g in range(0, 361, 12)], .0022, "k_oro", 5) for z in (.05, .02)]; [o.malla([punto(T, .035 + b, g + a, .0036, 2.15) for a, b in ((-4.6, 0), (0, -.0105), (4.6, 0), (0, .0105))], [(0, 1, 2, 3)], "k_oro") for g in range(18, 170, 12)]; sombrero(o, "fieltro", "rojo", .082, .098, .05); barbijo(o); antiojos(o, "celeste", "oro"); torno(o, (.099, -.004, .15), [(.0005, .012), (.016, .011), (.018, .002), (.018, 0)], "oro", "x", 18); prisma(o, [(-.03, .13), (.02, .142), (.024, .149), (-.03, .137)], .004, "acero", .001, x=.112)


def moc_asalto(o):
    """Estandarte de la Rani a la espalda."""
    mochila(o, .105, -.18, .05, .048, "kurta2"); rollo(o, (0, -.066, .09), .3, .048, "naranja", "k_oro"); bandera(o, .1, -.075, -.2, .68, "naranja", .24, .3, lambda o, H: (o.malla([H(.1, .15, .0008), H(.1, .85, .0008), H(.86, .5, .0008)], [(0, 1, 2)], "k_negro"), o.malla([H(.72 + .1 * math.cos(a), .5 + .09 * math.sin(a), .0014) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], [tuple(range(12))], "k_blanco")))
def moc_antitanque(o): mochila(o, .12, -.2, .05, .045, "kurta2"); cohetes(o, ((-.07, -.07, .03), (.0, -.105, .05), (.07, -.07, .03)), cono="naranja")
def moc_apoyo(o):
    """Los dos tambores y la caja de cinta."""
    caja_balas(o, (0, -.07, -.21), (.25, .11, .1), "hierro")
    for x, r in ((-.07, .078), (.082, .062)): torno(o, (x, -.095, -.0), [(r * .7, -.13), (r * 1.02, -.05), (r * 1.06, .03), (r, .09), (r * .9, .094)], "cobre" if x < 0 else "madera", "z", 26); torno(o, (x, -.095, .094), [(r * 1.02, -.008), (r * 1.02, .004), (.0005, .0055)], "blanco", "z", 26); torno(o, (x, -.095, .0995), [(r * .36, 0), (.0005, .001)], "negro", "z", 18); [o.tubo([(x + math.cos(a) * r * 1.03, -.095 + math.sin(a) * r * 1.03, .09), (x + math.cos(a + .26) * r * 1.09, -.095 + math.sin(a + .26) * r * 1.09, .02), (x + math.cos(a) * r * .8, -.095 + math.sin(a) * r * .8, -.11)], .003, "naranja", 5) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]
def moc_tirador(o): mochila(o, .11, -.18, .08, .05, "fieltro"); rollo(o, (0, -.06, -.215), .3, .045, "rojo", "k_oro"); o.mover(mat(rot("y", 24), (.02, -.135, -.02))); machete_(o); o.volver()
def machete_(o): prisma_x(o, [(-.024, .02), (.02, .02), (.036, -.09), (.014, -.2), (-.026, -.26), (-.032, -.17), (-.018, -.08)], .014, "cuero2"); o.caja((0, 0, .026), (.056, .024, .014), "oro", b=.003); piel(o, [(.03, 0, 0, .014, .011), (.08, 0, 0, .017, .012), (.12, 0, 0, .013, .011), (.144, 0, 0, .022, .014)], "madera", 14, 2.4)
def prisma_x(o, P, w, m): k = len(P); cerrar(o, [(x, y, z) for y in (-w / 2, w / 2) for x, z in P], [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)
def construir(): return armar(globals(), (ropa, torso, cadera, faldas, pierna, brazo, unicos))
