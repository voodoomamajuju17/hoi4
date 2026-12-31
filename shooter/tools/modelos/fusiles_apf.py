"""Pueblos Africanos (APF): fusil Baobab y ametralladora Tambor. La planta del fusil que ganó las independencias, hecha de nuevo por talleristas:
tubo de gas arriba, madera tallada, cargadores curvos atados con cinta y una tira solar. La Tambor come una cinta que sale de una bolsa de cuero."""
from fusiles import *
from fusiles_mats import APF as MATS

NODOS = dict(rifle=dict(magazine=((0, .064, .052), .2), charging=((.0235, .066, .0805), 0), bolt=((.0008, -.01, .0765), 0)),
             lmg=dict(magazine=((-.004, .066, .052), 0), charging=((.0255, .082, .062), 0), bolt=((.0008, -.014, .0755), 0)))


def kente(o, y0, y1, z0, z1, x, n, lados=(1, -1), e=.0008):
    """Paño kente plano: bloques alternados de franjas, escalera y rombo."""
    placas(o, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], x, e, "f_ocre", .0002, lados)
    if armas.LIVIANO: return
    d = (y1 - y0) / n; h = z1 - z0; X = x + e
    for i in range(n):
        a, b = y0 + d * i, y0 + d * (i + 1); k = i % 3
        if k == 0: [placas(o, [(a, z0 + h * t), (b, z0 + h * t), (b, z0 + h * (t + .2)), (a, z0 + h * (t + .2))], X, .0003, m, .0001, lados) for t, m in ((0., "f_verde"), (.4, "f_rojo"), (.8, "f_verde"))]
        elif k == 1: placas(o, [(a, z0), (b, z0), (b, z1), (a, z1)], X, .0003, "f_rojo", .0001, lados); c = (a + b) / 2; m = (z0 + z1) / 2; placas(o, [(c, m - h * .42), (c + d * .42, m), (c, m + h * .42), (c - d * .42, m)], X + .0003, .0003, "f_ocre", .0001, lados); placas(o, [(c, m - h * .18), (c + d * .18, m), (c, m + h * .18), (c - d * .18, m)], X + .0006, .0003, "negro", .0001, lados)
        else: placas(o, [(a, z0), (a + d * .34, z0), (a + d * .34, z1), (a, z1)], X, .0003, "negro", .0001, lados); placas(o, [(a + d * .66, z0), (b, z0), (b, z1), (a + d * .66, z1)], X, .0003, "f_verde", .0001, lados)


def fajin(o, y0, y1, z, a, b, e=2.8, k=1):
    """La misma tela dada vuelta alrededor de una pieza."""
    L = y1 - y0; piel(o, [(y0, 0, z, a, b), (y0 + .0012, 0, z, a + .001, b + .001), (y1 - .0012, 0, z, a + .001, b + .001), (y1, 0, z, a, b)], "f_ocre", 26, e, "y")
    for f, g, m in ((.1, .22, "f_rojo"), (.3, .36, "negro"), (.44, .56, "f_verde"), (.64, .7, "negro"), (.78, .9, "f_rojo")): piel(o, [(y0 + L * f, 0, z, a + .0013, b + .0013), (y0 + L * g, 0, z, a + .0013, b + .0013)], m, 26, e, "y")


def talla(o, y0, y1, z, h, x, n, m="f_ocre", lados=(1, -1)):
    """Guarda tallada de triángulos."""
    if armas.LIVIANO: return
    d = (y1 - y0) / n; [placas(o, [(y0 + d * i, z), (y0 + d * (i + 1), z), (y0 + d * (i + .5), z + h * (1 if i % 2 else -1))], x, .0006, m, .0002, lados) for i in range(n)]


def culata(o, m="f_iroko"):
    """Culata calada en triángulo, tallada de una pieza."""
    faja(o, [(-.056, .0815), (-.082, .0755), (-.15, .0725), (-.236, .0705)], [.022, .023, .025, .026], -.0165, .033, m, .0045, (1,)); faja(o, [(-.056, .0605), (-.086, .054), (-.142, .023), (-.196, -.004), (-.238, -.0125)], [.016, .017, .018, .02, .022], -.0155, .031, m, .0042, (1,))
    cuerpo(o, [(-.206, -.0185), (-.206, .0815), (-.246, .083), (-.246, -.0225)], .034, m, ((1., .0045), (.86, .0014), (.55, 0.))); talla(o, -.09, -.2, .0738, .0068, .0164, 11, "f_ebano")
    [placas(o, [(-.2135, z), (-.2395, z), (-.2395, z + .009), (-.2135, z + .009)], .017, .0008, c, .0003) for z, c in ((-.006, "f_ebano"), (.0075, "f_ocre"), (.021, "f_ebano"), (.0345, "f_rojo"), (.048, "f_ebano"), (.0615, "f_verde"))]; suelas(o, -.246, -.0225, .083, .034, .017, "goma", "f_bronce", 6)


def solar(o, y0, y1, z, w):
    """Tira solar acostada, en su bandeja de bronce."""
    prisma(o, [(y0, z - .003), (y1, z - .003), (y1, z + .0012), (y0, z + .0012)], w, "f_bronce", .0008); o.caja((0, (y0 + y1) / 2, z + .0012), (w - .0042, y1 - y0 - .0045, .0016), "f_solar"); n = int((y1 - y0) / .021)
    if not armas.LIVIANO: [o.caja((0, y0 + (y1 - y0) * i / n, z + .0021), (w - .0044, .0008, .0002), "f_malla") for i in range(1, n)]; o.caja((0, (y0 + y1) / 2, z + .0021), (.0006, y1 - y0 - .005, .0002), "f_malla")


def mango(o, w=.03): empunar(o, w=w, m="f_ebano", espina="f_iroko", tapa="f_bronce", grabado=False); talla(o, -.0365, -.0135, -.012, .0055, w * .515, 3, "f_ocre")


def rifle(o):
    # cajón estampado y tapa redonda con costillas
    cuerpo(o, [(-.06, .049), (-.06, .0825), (.158, .0825), (.158, .0575), (.12, .049)], .0405, "f_pavon", ((1., .0024), (.86, .0008), (.6, 0.)))
    piel(o, [(-.058, 0, .0795, .0168, .0148), (-.053, 0, .0795, .0192, .0175), (.1, 0, .0795, .0192, .0175), (.106, 0, .0795, .0175, .016)], "f_pavon", 26, 2.6, "y"); [piel(o, [(y, 0, .0795, .0192, .0175), (y + .0015, 0, .0795, .0201, .0184), (y + .005, 0, .0795, .0201, .0184), (y + .0065, 0, .0795, .0192, .0175)], "f_pavon", 26, 2.6, "y") for y in (-.044, -.03, .076, .09)]
    riel(o, -.05, .15, base="f_pavon"); prisma(o, [(.104, .08), (.16, .08), (.16, .0965), (.112, .0965)], .034, "f_pavon", .002); placas(o, [(-.052, .0545), (.114, .0545), (.12, .0605), (.152, .0605), (.152, .0655), (-.052, .0655)], .0199, .0006, "f_ocre", .0002) if armas.LIVIANO else kente(o, -.052, .024, .0545, .0675, .0199, 9)
    ventana(o, .0198, "grafito", .008, .072, .0715, .088); o.caja((.0198, .04, .0805), (.0022, .076, .0062), "negro"); letras(o, "UMOJA", .096, .058, .0201, .0062, "grabado"); letras(o, "7.62", .096, .058, .0201, .0062, "grabado", 1); pasador(o, [(-.05, .0715), (.034, .073), (.112, .0725)], .02, "f_bronce", .0028)
    # palanca del seguro, a la derecha
    prisma(o, [(-.02, .069), (.066, .074), (.066, .0695), (.052, .068), (-.02, .063)], .0016, "acero", .0004, .0212); cuerpo(o, [(.028, .051), (.1, .051), (.104, .038), (.03, .034)], .034, "f_pavon", ((1., .002), (.86, 0.))); prisma(o, [(.018, .04), (.027, .044), (.024, .024), (.019, .022)], .009, "acero", .001)
    prisma(o, [(-.054, .051), (.03, .051), (.024, .041), (-.045, .038)], .027, "f_pavon", .002); arco(o, "f_pavon", .003); mango(o)
    # madera de abajo con vientre, zunchos, tubo de gas con forro de madera y tira solar
    piel(o, [(.156, 0, .064, .0205, .0195), (.164, 0, .0635, .022, .0215), (.22, 0, .062, .0238, .0225), (.29, 0, .063, .0222, .0205), (.33, 0, .0655, .0185, .0172)], "f_iroko", 26, 2.8, "y"); prisma(o, [(.156, .078), (.33, .078), (.33, .1), (.156, .1)], .0265, "f_iroko", .0045); solar(o, .164, .322, .1015, .0205)
    fajin(o, .188, .236, .0628, .0234, .0222, 2.8); talla(o, .246, .318, .0655, .0055, .0222, 8, "f_ebano")
    for y, a, b in ((.329, .0202, .0225),): cuerpo(o, [(y, .045), (y, .101), (y + .012, .099), (y + .012, .048)], .037, "f_pavon", ((1., .005), (.86, .0014), (.6, 0.)))
    # caño, bloque de gas, torre de mira y freno en bisel
    cano(o, .338, .456, .0088, .0082, "acero"); o.cil((0, .358, .0945), .0062, .04, "f_pavon", "y", 14); prisma(o, [(.366, .0645), (.386, .0645), (.386, .087), (.378, .1015), (.366, .1015)], .019, "f_pavon", .002); o.tubo([(0, .335, .0565), (0, .45, .058)], .0028, "acero", 8)
    prisma(o, [(.416, .064), (.436, .064), (.434, .087), (.431, .1015), (.421, .1015), (.418, .087)], .0155, "f_pavon", .0016); tor(o, (0, .426, .1), .0066, .0015, "f_pavon", "y", 18, 6); fajin(o, .392, .41, BORE, .0092, .0092, 2.)
    o.torno((0, .446, BORE), [(.0084, 0), (.0112, .001), (.0112, .022), (.0098, .0245)], "f_bronce", "y", 18, tapas=False); cerrar(o, [(.0112, .463, BORE - .008), (-.0112, .463, BORE - .008), (-.0112, .4775, BORE - .0102), (.0112, .4775, BORE - .0102), (.0112, .463, BORE + .0096), (-.0112, .463, BORE + .0096), (-.0112, .4675, BORE + .0096), (.0112, .4675, BORE + .0096)], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)], "f_bronce"); o.cil((0, .474, BORE - .001), .0046, .004, "negro", "y", 12)
    culata(o)
    # visor bajo de caja, con tapa de cuero levantada
    y, z = .022, .142; mirilla(o, ocho(.0202, .0195, .0082, z), y - .022, y + .022, .0034, "f_pavon", "f_bronce", .004); pie_visor(o, "f_pavon", "f_bronce"); prisma(o, [(y - .018, z + .0185), (y + .018, z + .0185), (y + .018, z + .0225), (y - .018, z + .0225)], .025, "f_cuero", .0014); kente(o, y - .014, y + .014, z - .0058, z + .0058, .02, 3); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "acero", .003)


def curvo(o, dy=0., dz=0., ab=False):
    """Un cargador curvo con costillas. ab: dado vuelta."""
    L, C, w, d = .162, .05, .0262, .056; en = lambda t: (-L * t, C * t * t)
    if ab: o.mover(mat(rot("x", 180), (0, dy, dz)))
    recto(o, w, d, L, "f_pavon", "f_bronce", 0., None, 0, C, "grafito")
    for k in (-.3, 0., .3): faja(o, [(en(t)[1] + d * k, en(t)[0]) for t in np.linspace(.22, .92, 7)], .0052, w / 2 - .0002, .0014, "f_pavon", .0009)
    if ab: o.volver()


def rifle_cargador(o):
    """Dos curvos atados: el de recambio va invertido, adelante del que está puesto."""
    curvo(o); curvo(o, .0915, -.176, True); balas(o, 0, .0905, -.1795, 1, .032)
    # la cinta que los une
    for t, m in ((.5, "f_ocre"), (.58, "f_rojo"), (.66, "f_ocre")): z = -.162 * t; prisma(o, [(-.019 + .05 * t * t, z + .0062), (.104 - .05 * (1.0865 - t) ** 2, z + .0062), (.104 - .05 * (1.0865 - t) ** 2, z - .0062), (-.019 + .05 * t * t, z - .0062)], .0288, m, .0012)


def rifle_monta(o):
    o.caja((0, 0, 0), (.004, .02, .0056), "acero", b=.0008); o.tubo([(0, 0, 0), (.012, .001, .0005), (.02, .004, .002)], .0034, "acero", 10); o.cil((.0215, .0045, .0022), .0046, .006, "f_bronce", "x", 14, b=.0012)


def lmg_monta(o):
    o.caja((0, 0, 0), (.004, .022, .006), "acero", b=.0008); o.cil((.0085, 0, 0), .0036, .017, "acero", "x", 10); o.torno((.017, 0, 0), [(.0036, 0), (.0056, .001), (.0056, .009), (.004, .0105), (.0005, .0105)], "f_ebano", "x", 14, tapas=False)


def lmg(o):
    # cajón alto remachado y tapa de alimentación con bisagra
    cuerpo(o, [(-.068, .0445), (-.068, .0835), (.166, .0835), (.166, .054), (.15, .0445)], .046, "f_pavon", ((1., .0026), (.86, .0008), (.6, 0.))); cuerpo(o, [(-.024, .082), (-.03, .091), (-.022, .0968), (.13, .0968), (.142, .091), (.142, .082)], .05, "f_pavon", ((1., .005), (.84, .0014), (.55, 0.))); riel(o, -.02, .13); o.cil((0, .146, .0865), .0052, .05, "f_bronce", "x", 14, b=.001); prisma(o, [(-.066, .082), (-.03, .082), (-.036, .0955), (-.066, .0955)], .036, "f_pavon", .003)
    kente(o, -.058, .024, .0505, .0645, .0226, 9) if not armas.LIVIANO else placas(o, [(-.058, .0505), (.024, .0505), (.024, .0645), (-.058, .0645)], .0226, .0006, "f_ocre", .0002); pasador(o, [(-.06, .0755), (-.032, .0755), (-.004, .0755), (.024, .0755), (.156, .0755), (.156, .062)], .0226, "f_bronce", .0026)
    o.caja((.0226, .05, .062), (.0022, .09, .007), "negro"); marco(o, [(.034, .068), (.106, .068), (.106, .0815), (.034, .0815)], .003, .006, "f_bronce", .0008, .0235); o.caja((.0228, .07, .0748), (.0024, .066, .01), "negro"); letras(o, "UMOJA", .136, .0865, .0251, .0058, "grabado"); letras(o, "7.62", .112, .0865, .0251, .0058, "grabado", 1)
    # boca de alimentación a la izquierda
    o.caja((-.0226, .07, .0725), (.0026, .062, .014), "negro"); prisma(o, [(.034, .0635), (.106, .0635), (.106, .0665), (.034, .0665)], .02, "f_pavon", .0008, -.031)
    prisma(o, [(-.056, .046), (.03, .046), (.022, .036), (-.045, .034)], .028, "f_pavon", .002); arco(o, "f_pavon", .003); mango(o, .032)
    # caño pesado acanalado, tubo de gas ABAJO y madera a los costados
    anillo(o, .164, .012, .0235, "f_pavon", .01, n=8); cano(o, .17, .488, .0148, .0126, "acero", estrias=8); [anillo(o, y, .012, .0182, "f_bronce" if i else "f_pavon", .012) for i, y in enumerate((.3, .41))]; o.cil((0, .28, .0475), .0092, .24, "f_pavon", "y", 16); prisma(o, [(.392, .038), (.412, .038), (.412, .093), (.406, .1), (.398, .1), (.392, .093)], .023, "f_pavon", .002); prisma(o, [(.399, .096), (.407, .096), (.405, .1075), (.401, .1075)], .0036, "f_pavon", .0008)
    piel(o, [(.17, 0, .05, .0212, .0165), (.18, 0, .0495, .0235, .0186), (.25, 0, .049, .0245, .0192), (.31, 0, .05, .022, .0172), (.322, 0, .0505, .0195, .0148)], "f_iroko", 26, 3., "y"); fajin(o, .204, .244, .0492, .0243, .0192, 3.); talla(o, .254, .306, .0505, .005, .024, 6, "f_ebano")
    o.torno((0, .474, BORE), [(.0126, 0), (.0152, .002), (.0152, .014), (.0124, .0175), (.0124, .022), (.0162, .038), (.0196, .0455), (.0196, .048), (.0056, .048), (.0056, .034)], "f_bronce", "y", 24, tapas=False); o.cil((0, .5095, BORE), .0056, .001, "negro", "y", 12); patas(o, .385, .235, .0305, .021, .0225, "f_pavon", "f_bronce", .0044, "f_iroko")
    # manija de madera torneada, volcada a la izquierda
    o.tubo([(-.0145, .19, .087), (-.0255, .19, .1065), (-.0335, .194, .1205)], .0042, "f_pavon", 10); o.torno((-.0345, .186, .1235), [(.0005, 0), (.0072, .0015), (.0088, .012), (.0078, .026), (.009, .042), (.0084, .062), (.006, .069), (.0005, .07)], "f_ebano", "y", 18, tapas=False); [o.torno((-.0345, y, .1235), [(.008, 0), (.0095, .0008), (.0095, .003), (.008, .0038)], "f_ocre", "y", 18, tapas=False) for y in (.2, .238)]
    culata(o); solar(o, -.2, -.1, .0868, .021); guardas(o, "f_pavon", "f_bronce", "f_bronce", [(-.028, -.002), (.03, -.002), (.024, .0195), (.012, .013), (.0, .0195), (-.012, .013), (-.022, .0195)])


def bolsa(o):
    """Bolsa de cuero cosida con tapa kente; la cinta sale por arriba y entra por la izquierda."""
    X = -.012; o.mover(mat(None, (X, 0, 0))); piel(o, [(-.146, 0, 0, .026, .036), (-.141, 0, 0, .0345, .046), (-.12, 0, 0, .039, .052), (-.075, 0, 0, .0385, .0515), (-.036, 0, 0, .034, .047), (-.022, 0, 0, .03, .043)], "f_cuero", 30, 3.4)
    piel(o, [(-.036, 0, 0, .0352, .0484), (-.034, 0, 0, .0364, .0496), (-.0275, 0, 0, .0345, .0476), (-.0205, 0, 0, .0315, .0446)], "f_ebano", 30, 3.4)
    # tapa que cae sobre el costado de afuera, con broche
    n = 9 if not armas.LIVIANO else 1; q = [("f_rojo", .5), ("negro", .2), ("f_ocre", .6), ("f_verde", .4), ("f_ocre", .2), ("f_verde", .4), ("f_ocre", .6), ("negro", .2), ("f_rojo", .5)] if n > 1 else [("f_rojo", .5), ("f_ocre", .6), ("f_verde", .5), ("f_ocre", .6), ("f_rojo", .5)]; T = sum(k for _, k in q); y = -.034
    for m, k in q:
        L = .068 * k / T; P = [(-.0335, -.026), (-.0392, -.05), (-.0408, -.08), (-.0408, -.098)]; v = []
        for x, z in P: v += [(x - .0016, y, z), (x - .0016, y + L, z), (x + .003, y + L, z), (x + .003, y, z)]
        cerrar(o, v, [(3, 2, 1, 0)] + [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(3) for j in range(4)] + [(12, 13, 14, 15)], m); y += L
    prisma(o, [(-.034, -.0965), (.034, -.0965), (.034, -.1015), (-.034, -.1015)], .0052, "f_ebano", .0008, -.0402); o.torno((-.0425, 0, -.092), [(.0068, 0), (.0068, -.0016), (.004, -.0034), (.0005, -.0038)], "f_bronce", "x", 16, tapas=False)
    if not armas.LIVIANO: [o.caja((.0392, -.036 + i * .008, -.128), (.0016, .004, .0014), "f_ocre") for i in range(10)]
    [o.torno((0, s * .0515, -.05), [(.0042, 0), (.0042, s * .0012), (.0005, s * .0026)], "f_bronce", "y", 12, tapas=False) for s in (1, -1)]; o.volver(); prisma(o, [(-.03, -.026), (.03, -.026), (.028, -.006), (-.028, -.006)], .036, "f_pavon", .0016)
    if armas.LIVIANO: o.caja((-.046, .004, -.006), (.011, .05, .04), "laton"); return
    # cinta: sube por la izquierda y se acuesta en la boca
    P = [(-.0455, -.026), (-.0482, -.015), (-.0486, -.0035), (-.0452, .0075), (-.0372, .0145), (-.0282, .0175)]
    for i, (x, z) in enumerate(P if not armas.LIVIANO else P[1::2]): o.mover(mat(None, (x, .002, z))); cartucho(o, -.03, .0446, .0046, "laton"); o.volver(); o.caja((x, -.012, z), (.0106, .012, .0106), "grafito", b=.002)


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=rifle_monta), lmg=dict(cuerpo=lmg, cargador=bolsa, monta=lmg_monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
