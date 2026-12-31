"""Shogunato (ZJP): el fusil es un arma larga de laca negra con la culata caída, fajada en seda, y la empuñadura encordada como la de una
katana, con su tsuba. La ametralladora Taiko son seis caños que giran entre dos argollas; el tambor de munición es un taiko de verdad."""
from fusiles import *
from fusiles_mats import ZJP as MATS

NODOS = dict(rifle=dict(magazine=((0, .066, .056), .16), charging=((.0235, -.004, .0815), 0), bolt=((.0008, -.01, .0765), 0)),
             lmg=dict(magazine=((0, .06, .046), 0), charging=((-.0245, .084, .0755), 0), bolt=((.0008, -.018, .0735), 0)))


def tsuka(o, y=-.015, z=.035, ang=.38, L=.106, w=.031):
    """Empuñadura de katana: piel de raya, cordón cruzado en rombos, guarda ovalada y remate."""
    o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z))); S = [(-L, 0, -.0015, w * .5, .0252), (-L * .74, 0, -.0015, w * .48, .0238), (-L * .45, 0, -.0005, w * .52, .0254), (-L * .16, 0, .0, w * .49, .0238), (.004, 0, .0, w * .5, .025)]; piel(o, S, "f_raya", 22, 2.5)
    A = lambda t: (np.interp(t, [0, .3, .6, 1], [.0248, .0246, .0262, .0262]), w * .5); n = 7
    for i in range(n if not armas.LIVIANO else 3):
        q = n if not armas.LIVIANO else 3; z0, z1 = -L * (.05 + .92 * i / q), -L * (.05 + .92 * (i + 1) / q)
        for s in (1, -1):
            b, a = A((i + .5) / q)
            for k in (1, -1): P = [(s * a * .16, -k * b * 1.0, z0), (s * a * .86, -k * b * .72, z0 + (z1 - z0) * .18), (s * a * 1.09, 0, (z0 + z1) / 2), (s * a * .86, k * b * .72, z0 + (z1 - z0) * .82), (s * a * .16, k * b * 1.0, z1)]; o.tubo(P, .0021 if not armas.LIVIANO else .003, "f_seda", 6)
            if i in (2, 4) and not armas.LIVIANO: o.torno((s * a * 1.0, 0, z0), [(.0032, 0), (.0026, s * .0014), (.0005, s * .002)], "f_oro", "x", 10, tapas=False)
    piel(o, [(-L - .0065, 0, -.0015, w * .5, .0255), (-L - .005, 0, -.0015, w * .56, .028), (-L + .004, 0, -.0015, w * .56, .028), (-L + .0055, 0, -.0015, w * .52, .026)], "f_oro", 22, 2.5)
    piel(o, [(-.0005, 0, .0, .0205, .034), (.001, 0, .0, .0215, .0352), (.0034, 0, .0, .0215, .0352), (.0049, 0, .0, .0205, .034)], "f_oro", 30, 2.2); piel(o, [(.004, 0, 0, w * .56, .027), (.012, 0, 0, w * .54, .026)], "f_laca2", 22, 2.5); o.volver()


def mon(o, x, y, z, r, m="f_oro"):
    """Sol naciente chico en un aro."""
    for s in (1, -1):
        o.torno((s * x, y, z), [(r, 0), (r, s * .0012), (r * .84, s * .0012), (r * .84, 0)], m, "x", 28, tapas=False); o.torno((s * x, y, z), [(r * .4, 0), (r * .4, s * .001), (.0002, s * .001)], m, "x", 20, tapas=False)
        if not armas.LIVIANO: [placas(o, [(y + math.cos(w - .11) * r * .5, z + math.sin(w - .11) * r * .5), (y + math.cos(w + .11) * r * .5, z + math.sin(w + .11) * r * .5), (y + math.cos(w + .15) * r * .84, z + math.sin(w + .15) * r * .84), (y + math.cos(w - .15) * r * .84, z + math.sin(w - .15) * r * .84)], x, .0008, m, .0003, (s,)) for w in (2 * math.pi * i / 12 for i in range(12))]


def peligro(o, y0, y1, z0, z1, x, n, inc=.5, lados=(1, -1)):
    """Franjas de astillero, gastadas."""
    placas(o, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], x, .0006, "f_ambar", .0002, lados); d = (z1 - z0) / n; h = (y1 - y0) * inc
    for i in range(n): a = z0 + d * i; b = a + d * .5; placas(o, [(y0, a), (y1, min(z1, a + h)), (y1, min(z1, b + h)), (y0, b)], x + .0005, .0004, "f_laca", .0001, lados) if a + h < z1 else None


def culata(o, largo=0.):
    """Culata caída de fusil viejo: laca, muñeca fina, faja de seda y contera de oro."""
    S = [(-.052, 0, .0725, .0165, .0225), (-.075, 0, .069, .0158, .0185), (-.1, 0, .0605, .0158, .0185), (-.135, 0, .0475, .0168, .025), (-.18, 0, .0345, .018, .0345), (-.225, 0, .0245, .0188, .0425), (-.252, 0, .019, .0188, .046)]
    piel(o, S, "f_laca", 26, 2.7, "y"); vueltas(o, [(-.142, .0452, .0174, .0268), (-.196, .0308, .0188, .0385)], "f_seda", 13, .0021, .0, 2.7, 20); [vueltas(o, [(y, z, a, b), (y - .002, z - .0006, a, b)], "f_oro", 1, .0016, 0., 2.7, 20) for y, z, a, b in ((-.137, .0466, .0174, .026), (-.201, .0296, .0192, .0398))]
    piel(o, [(-.246, 0, .0203, .0193, .0455), (-.248, 0, .0198, .0202, .0468), (-.262, 0, .0166, .0202, .0478), (-.264, 0, .0161, .0192, .0468)], "f_oro", 28, 2.8, "y"); piel(o, [(-.263, 0, .0163, .0188, .0462), (-.272, 0, .014, .0186, .0458), (-.275, 0, .0133, .0165, .043)], "goma", 26, 2.8, "y")
    mon(o, .0188, -.224, .026, .0135); o.tubo([(-.0005, -.206, -.0125), (0, -.2075, -.022), (.0008, -.2065, -.032)], .0014, "f_seda", 6); o.torno((.0008, -.2065, -.0585), [(.0042, 0), (.0046, .006), (.0036, .021), (.0026, .0235), (.0026, .0265), (.0012, .029)], "f_seda", "z", 12, tapas=False)


def rifle(o):
    # cajón angosto de acero pavonado sobre una caja de laca que sigue hasta adelante
    cuerpo(o, [(-.056, .064), (-.062, .0835), (-.05, .0965), (.15, .0965), (.154, .092), (.154, .064)], .038, "f_laca2", ((1., .0055), (.84, .0016), (.55, 0.))); riel(o, -.05, .15, base="f_laca")
    cuerpo(o, [(-.062, .0505), (-.066, .0745), (-.04, .0765), (.006, .0665), (.13, .0665), (.156, .072), (.2, .072), (.2, .049), (.12, .0445), (-.03, .0445)], .042, "f_laca", ((1., .0068), (.86, .002), (.6, 0.)))
    faja(o, [(.2, .0705), (.156, .0705), (.13, .0652), (.006, .0652), (-.038, .0752)], .0018, .0205, .001, "f_oro", .0004); ventana(o, .0186, "grafito", .002, .07, .0695, .0895); letras(o, "7.7", .146, .0785, .0193, .0062, "grabado"); mon(o, .0205, -.0365, .0615, .0092)
    placas(o, [(.03, .0745), (.112, .0745), (.112, .088), (.03, .088)], .0186, .0009, "f_rojo", .0005, (-1,)); [placas(o, [(.04 + i * .0115, .0772), (.0445 + i * .0115, .0772), (.0445 + i * .0115, .0853), (.04 + i * .0115, .0853)], .0194, .0008, "f_oro", .0003, (-1,)) for i in range(6)]
    o.caja((.0186, -.018, .0815), (.0022, .054, .0085), "negro"); prisma(o, [(.026, .052), (.108, .052), (.112, .034), (.106, .024), (.03, .018), (.024, .03)], .034, "f_laca2", .0024); prisma(o, [(.022, .0215), (.11, .0285), (.111, .021), (.023, .0125)], .037, "f_oro", .0014)
    prisma(o, [(-.058, .052), (.03, .052), (.022, .04), (-.045, .037)], .026, "f_laca2", .002); arco(o, "f_oro", .003); tsuka(o); pasador(o, [(-.05, .0725), (.118, .0575)], .0202, "f_oro", .0026)
    # guardamanos largo de laca con tapa ranurada, tres argollas y faja de seda
    S = [(.196, 0, .0625, .0212, .0172), (.24, 0, .0632, .0206, .0168), (.32, 0, .0645, .0186, .0152), (.386, 0, .0658, .016, .0132)]; piel(o, S, "f_laca", 26, 2.8, "y"); camisa(o, redondo(.0165, 12, .0785), [.154, .372], .003, "f_laca2", {i: ([(.2 + j * .032, .218 + j * .032) for j in range(5)], .08, .92) for i in (1, 4)}); aletas(o, .154, .37, .0094, .0125, paso=.0086)
    for y, a, b, c in ((.193, .0222, .0268, .0705), (.292, .0202, .0246, .0715), (.374, .0176, .0216, .0725)): piel(o, [(y - .0008, 0, c, a - .001, b - .001), (y, 0, c, a, b), (y + .0095, 0, c, a, b), (y + .0103, 0, c, a - .001, b - .001)], "f_oro", 28, 2.9, "y")
    vueltas(o, [(.31, .0718, .0195, .0236), (.342, .0722, .0188, .0229)], "f_seda", 8, .0019, 0., 2.9, 20)
    # caño a la vista, alza de orejas y bocacha
    cano(o, .36, .452, .0092, .0078, "acero"); anillo(o, .418, .014, .0116, "f_oro"); prisma(o, [(.42, .085), (.431, .085), (.428, .0985), (.424, .0985)], .003, "acero", .0006); [prisma(o, [(.4185, .083), (.4325, .083), (.431, .101), (.422, .1025)], .0024, "f_oro", .0006, s * .0074) for s in (1, -1)]
    o.torno((0, .446, BORE), [(.0078, 0), (.0106, .002), (.0106, .008), (.0094, .01), (.0094, .03), (.0106, .032), (.0106, .037), (.0046, .037), (.0046, .028)], "f_oro", "y", 18, tapas=False); [o.caja((s * .0092, .461 + j * .0085, BORE), (.0026, .0045, .0082), "negro") for s in (1, -1) for j in (0, 1)]; o.cil((0, .476, BORE), .0046, .001, "negro", "y", 12)
    o.tubo([(0, .37, .056), (0, .43, .058)], .0032, "acero", 8); culata(o)
    # visor: farol de bronce con dos vueltas de seda
    y, z = .022, .142; camisa(o, redondo(.0205, 16, z), [y - .03, y + .03], .0034, "f_laca"); camisa(o, redondo(.0222, 16, z), [y + .024, y + .035], .0046, "f_oro"); camisa(o, redondo(.0216, 16, z), [y - .034, y - .026], .004, "f_oro"); pie_visor(o, "f_laca2", "f_laca", w=.021); vueltas(o, [(y - .016, z, .0212, .0212), (y - .006, z, .0212, .0212)], "f_seda", 3, .0017, 0., 2., 20)
    o.torno((-.02, y + .01, z), [(.0066, 0), (.0066, -.007), (.005, -.0085), (.0005, -.0085)], "f_oro", "x", 14, tapas=False); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "acero", .003)


def rifle_cargador(o):
    """Curvo, con franjas de astillero."""
    recto(o, .0262, .062, .168, "f_laca2", "f_oro", .0, None, 0, .042, "grafito"); en = lambda t: (-.168 * t, .042 * t * t)
    for i in range(5):
        t0, t1 = .3 + i * .125, .3 + i * .125 + .075; a, b = en(t0), en(t1); placas(o, [(a[1] - .0275, a[0] - .006), (a[1] + .0275, a[0] + .008), (b[1] + .0275, b[0] + .008), (b[1] - .0275, b[0] - .006)], .0129, .0008, "f_ambar", .0003)
    faja(o, [(a[1] - .029, a[0]) for a in (en(t) for t in np.linspace(.26, .93, 7))], .0016, .013, .0012, "f_oro", .0004)


def rifle_monta(o):
    """Manija de cerrojo a la derecha, caída, con bola."""
    o.caja((0, 0, 0), (.004, .018, .008), "acero", b=.001); o.tubo([(0, 0, 0), (.012, -.002, -.001), (.022, -.005, -.009), (.026, -.006, -.017)], .0032, "acero", 10); o.torno((.0265, -.006, -.0265), [(.0005, 0), (.0048, .002), (.0064, .0065), (.0048, .011), (.002, .013)], "f_oro", "z", 16, tapas=False)


def lmg_monta(o):
    o.caja((.0005, 0, 0), (.004, .02, .007), "grafito", b=.0008); o.cil((-.0085, 0, 0), .0034, .016, "acero", "x", 10); o.torno((-.026, 0, 0), [(.0005, 0), (.0062, .001), (.0066, .004), (.0052, .0095), (.0034, .0105)], "f_oro", "x", 16, tapas=False)


def lmg(o):
    # motor atrás, cajón corto, argollas y seis caños
    cuerpo(o, [(-.07, .048), (-.074, .086), (-.064, .0965), (.108, .0965), (.12, .09), (.12, .05), (.1, .0415), (-.03, .0415)], .046, "f_laca", ((1., .007), (.86, .002), (.6, 0.))); riel(o, -.056, .106, base="f_laca2")
    faja(o, [(-.066, .0925), (.112, .0925)], .0022, .0205, .0014, "f_oro", .0005); placas(o, [(-.052, .0505), (.108, .0505), (.108, .0615), (-.052, .0615)], .0224, .0011, "f_rojo", .0006); faja(o, [(-.052, .0635), (.108, .0635)], .0016, .0227, .0009, "f_oro", .0004)
    ventana(o, .0222, "grafito", -.004, .058, .0665, .0865); o.caja((-.0222, .062, .0755), (.0022, .07, .008), "negro"); mon(o, .0224, -.034, .0765, .0105); letras(o, "7.7", .012, .0745, .023, .0062, "grabado"); [pasador(o, [(y, .0865)], .0218, "f_oro", .0024) for y in (-.058, .1)]
    prisma(o, [(-.058, .046), (.03, .046), (.022, .034), (-.045, .034)], .028, "f_laca2", .002); arco(o, "f_oro", .003); tsuka(o, w=.032); cuerpo(o, [(.012, .043), (.108, .043), (.102, .027), (.018, .027)], .05, "f_laca2", ((1., .002), (.86, 0.)))
    # caja de engranajes redonda con tapa de oro y dientes a la vista
    o.torno((0, .112, BORE), [(.012, 0), (.0305, .001), (.0335, .005), (.0335, .044), (.031, .048), (.012, .048)], "f_laca", "y", 32, tapas=False); [anillo(o, y, .0045, .0348, "f_oro", .03, n=36) for y in (.116, .15)]
    if not armas.LIVIANO: [girada(o, (math.cos(w) * .0312, .1655, BORE + math.sin(w) * .0312), (.0052, .0085, .0046), "acero", w, .0008) for w in (2 * math.pi * i / 24 for i in range(24))]
    o.torno((0, .16, BORE), [(.012, 0), (.0292, 0), (.0292, .012), (.012, .012)], "grafito", "y", 28, tapas=False)
    # forro del guardamanos: media caña de laca abajo, abierta arriba
    cuerpo(o, [(.168, .049), (.168, .0395), (.178, .0345), (.316, .0375), (.33, .044), (.33, .049)], .05, "f_laca", ((1., .006), (.86, .002), (.6, 0.))); [prisma(o, [(.17, .046), (.326, .046), (.326, .0715), (.32, .0775), (.176, .0775), (.17, .0715)], .0034, "f_laca", .001, s * .0262) for s in (1, -1)]; [placas(o, [(.186 + i * .027, .0545), (.203 + i * .027, .0545), (.203 + i * .027, .0695), (.186 + i * .027, .0695)], .0276, .0008, "f_rojo", .0004) for i in range(5)]
    vueltas(o, [(.262, .0565, .0282, .0205), (.292, .0565, .0282, .0205)], "f_seda", 6, .002, 0., 6., 24)
    for k in range(6):
        w = math.pi * k / 3 + math.pi / 6; X, Z = .0168 * math.cos(w), .0168 * math.sin(w); o.cil((X, .338, BORE + Z), .0062, .34, "acero", "y", 14); o.cil((X, .5085, BORE + Z), .0036, .001, "negro", "y", 10)
    o.cil((0, .33, BORE), .0066, .33, "grafito", "y", 12)
    for y, m, r in ((.232, "grafito", .0258), (.338, "f_oro", .0266), (.43, "f_oro", .0266), (.488, "f_laca", .0278)): anillo(o, y, .012 if r < .027 else .017, r, m, .006, n=32, lab=.0018)
    anillo(o, .492, .0035, .0286, "f_oro", .02, n=32); tirante(o, (0, .335, .0415), (0, .43, .0475), .004, "f_laca2"); patas(o, .4, .3, .038, .031, .0235, "f_laca2", "f_oro", .0042, "f_laca")
    # asa de arriba, encordada
    o.tubo([(-.02, .112, .0985), (-.0285, .116, .114), (-.0335, .124, .1235), (-.0335, .19, .1235), (-.0285, .198, .114), (-.02, .2, .096)], .0036, "f_oro", 10); piel(o, [(.13, -.0335, .1235, .0062, .0066), (.184, -.0335, .1235, .0062, .0066)], "f_raya", 14, 2.2, "y"); o.mover(mat(None, (-.0335, 0, 0))); vueltas(o, [(.132, .1235, .0068, .0072), (.182, .1235, .0068, .0072)], "f_seda", 9, .0017, .003, 2.2, 14); o.volver(); prisma(o, [(.186, .0935), (.212, .0935), (.205, .1005), (.19, .1005)], .012, "f_laca2", .001, -.0195)
    # culata corta de laca, caída
    piel(o, [(-.064, 0, .072, .0185, .0245), (-.09, 0, .067, .0162, .021), (-.12, 0, .0575, .0165, .0245), (-.17, 0, .043, .0182, .036), (-.232, 0, .031, .019, .0455)], "f_laca", 26, 2.8, "y"); vueltas(o, [(-.098, .0645, .0168, .0222), (-.138, .0524, .0176, .0288)], "f_seda", 9, .0021, 0., 2.8, 20)
    piel(o, [(-.228, 0, .0315, .0196, .0452), (-.23, 0, .0312, .0204, .0462), (-.244, 0, .0285, .0204, .047), (-.246, 0, .028, .0194, .046)], "f_oro", 28, 2.8, "y"); piel(o, [(-.245, 0, .0282, .019, .0455), (-.256, 0, .026, .0188, .0452), (-.259, 0, .0254, .0165, .0425)], "goma", 26, 2.8, "y"); mon(o, .0188, -.192, .038, .0135)
    guardas(o, "f_laca", "f_laca2", "f_oro", [(-.028, -.002), (.028, -.002), (.034, .009), (.027, .0155), (.018, .0195), (-.012, .0195), (-.022, .0145), (-.03, .006)])


def taiko(o):
    """Tambor: duelas curvas, dos parches claveteados y argollas."""
    z = -.0745; R = lambda t: .046 + .0085 * (1 - t * t); T = np.linspace(-1, 1, 9 if not armas.LIVIANO else 5); o.torno((0, 0, z), [(R(t), t * .044) for t in T], "f_madera", "y", 32, tapas=False)
    for s in (1, -1):
        o.torno((0, s * .043, z), [(.0482, -s * .006), (.0486, s * .0005), (.0462, s * .0024), (.0005, s * .0032)], "f_parche", "y", 32, tapas=False)
        if armas.LIVIANO: continue
        for i in range(20): w = 2 * math.pi * i / 20; girada(o, (math.cos(w) * .0495, s * .0398, z + math.sin(w) * .0495), (.0024, .0036, .0036), "f_oro", w, .0008)
        o.torno((0, s * .0459, z), [(.0215, 0), (.0215, s * .0009), (.0004, s * .0009)], "f_rojo", "y", 32, tapas=False); o.torno((0, s * .0457, z), [(.0272, 0), (.0272, s * .0009), (.0255, s * .0009), (.0255, 0)], "f_laca", "y", 32, tapas=False)
        o.torno((s * .0545, 0, z), [(.0095, 0), (.0095, s * .0014), (.0075, s * .0024), (.0005, s * .0024)], "f_oro", "x", 20, tapas=False); tor(o, (s * .0575, 0, z - .005), .0085, .0015, "f_oro", "x", 18, 6)
    prisma(o, [(-.034, -.026), (.034, -.026), (.032, .006), (-.032, .006)], .044, "f_laca2", .002); [vueltas(o, [(y, z, .0535, .0535), (y + .001, z, .0535, .0535)], "f_seda", 1, .0022, 0., 2., 32) for y in (-.022, .022)]


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=rifle_monta), lmg=dict(cuerpo=lmg, cargador=taiko, monta=lmg_monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
