"""Albión (ZAL): fusil Sheffield y ametralladora Telar. Nogal de punta a punta, latón pulido y chapa remachada. El Sheffield es un fusil de
cerrojo de los de antes vuelto automático; la Telar, un caño en su chimenea de enfriar con el plato de munición acostado encima."""
from fusiles import *
from fusiles_mats import ZAL as MATS

NODOS = dict(rifle=dict(magazine=((0, .07, .046), .1), charging=((.0215, .004, .0815), 0), bolt=((.0008, -.01, .0765), 0)),
             lmg=dict(magazine=((0, .116, .0945), 0), charging=((-.0245, .024, .0735), 0), bolt=((.0008, -.014, .0735), 0)))


def reloj(o, x, y, z, r, s=-1, w=.7):
    """Manómetro: caja de latón, esfera y aguja."""
    o.torno((s * x, y, z), [(r * .9, 0), (r, s * .001), (r, s * .0062), (r * .86, s * .0074), (r * .8, s * .0056)], "f_laton", "x", 26, tapas=False); o.torno((s * x, y, z), [(r * .84, s * .0052), (.0002, s * .0052)], "f_esfera", "x", 24, tapas=False); X = s * (x + .0058)
    o.tubo([(X, y - math.cos(w) * r * .2, z - math.sin(w) * r * .2), (X, y + math.cos(w) * r * .66, z + math.sin(w) * r * .66)], r * .045, "f_cobre", 5); o.cil((X, y, z), r * .1, .001, "negro", "x", 10)
    if not armas.LIVIANO: [o.tubo([(X - s * .0004, y + math.cos(a) * r * .6, z + math.sin(a) * r * .6), (X - s * .0004, y + math.cos(a) * r * .76, z + math.sin(a) * r * .76)], r * .032, "negro", 4) for a in np.linspace(-.6, math.pi + .6, 8)]


def roblones(o, P, x, m="f_laton", r=.0022, lados=(1, -1)):
    if armas.LIVIANO: return
    for y, z in P:
        for s in lados: o.torno((s * x, y, z), [(r, 0), (r * .86, s * r * .42), (r * .5, s * r * .72), (.0003, s * r * .8)], m, "x", 10, tapas=False)


def culata(o, lazo=True):
    """Culata entera de nogal con agujero para el pulgar: la empuñadura y la culata son la misma madera."""
    cuerpo(o, [(-.05, .0935), (-.05, .056), (-.078, .0545), (-.1, .049), (-.14, .0335), (-.178, .012), (-.206, -.0065), (-.246, -.0145), (-.246, .0865), (-.216, .0925), (-.13, .0925), (-.09, .0915)], .036, "f_nogal", ((1., .0075), (.86, .0024), (.6, 0.)))
    empunar(o, w=.031, m="f_nogal", espina="f_nogal", tapa="f_laton", grabado=False); cuerpo(o, [(-.058, -.066), (-.045, -.0535), (-.078, -.0355), (-.118, -.0135), (-.158, .0085), (-.198, .0125), (-.23, -.0085), (-.206, -.0165), (-.158, -.018), (-.116, -.0375), (-.08, -.0585)], .027, "f_nogal", ((1., .0055), (.84, .0018), (.55, 0.))); prisma(o, [(-.068, .058), (-.03, .054), (-.037, .03), (-.052, .025), (-.075, .034)], .027, "f_nogal", .004)
    # carrillera de cuero con cordón
    piel(o, [(-.112, 0, .0755, .0186, .021), (-.114, 0, .0755, .0196, .0222), (-.198, 0, .0755, .0196, .0222), (-.2, 0, .0755, .0186, .021)], "f_cuero", 26, 3.6, "y")
    if not armas.LIVIANO and lazo: [o.tubo([(s * .02, -.124 - i * .0105, .0625), (s * .0206, -.129 - i * .0105, .0572 + .0004), (s * .02, -.1345 - i * .0105, .0625)], .0011, "f_cuerda", 5) for i in range(6) for s in (1, -1)]
    cuerpo(o, [(-.24, -.0145), (-.24, .0885), (-.249, .0905), (-.249, -.0175)], .0375, "f_laton", ((1., .0055), (.86, .0016), (.55, 0.))); suelas(o, -.249, -.0165, .0895, .035, .012, "goma", "f_laton", 5)
    for s in (1, -1): o.torno((s * .0178, -.222, .038), [(.0118, 0), (.0118, s * .0009), (.0098, s * .0014), (.0004, s * .0014)], "f_laton", "x", 26, tapas=False)
    engrane(o, -.222, .038, .0082, .0193)


def engrane(o, y, z, r, x, m="f_hierro", n=9, lados=(1, -1)):
    """Engranaje de Albión, con el centro calado."""
    P = [(y + math.cos(w) * r * k, z + math.sin(w) * r * k) for i in range(n) for w, k in ((2 * math.pi * (i + a) / n, b) for a, b in ((0., .76), (.2, .76), (.3, 1.), (.7, 1.), (.8, .76)))]; placas(o, P, x, .0008, m, .0002, lados); [o.cil((s * (x + .0009), y, z), r * .3, .0006, "f_laton", "x", 12) for s in lados]


def rifle(o):
    # cajón de hierro con chapa de latón grabada; la madera sube por los costados
    cuerpo(o, [(-.056, .0605), (-.058, .0865), (-.05, .0965), (.156, .0965), (.156, .0605)], .0365, "f_hierro", ((1., .0045), (.84, .0014), (.55, 0.))); riel(o, -.046, .15, base="f_hierro")
    cuerpo(o, [(-.056, .046), (-.056, .073), (-.02, .0735), (.0, .0685), (.12, .0685), (.156, .0745), (.2, .0765), (.2, .0465), (.12, .0425), (-.02, .0425)], .0425, "f_nogal", ((1., .0075), (.86, .0024), (.6, 0.)))
    placas(o, [(-.012, .072), (.012, .072), (.112, .072), (.126, .0765), (.126, .0905), (-.012, .0905)], .0178, .0012, "f_laton", .0006, (-1,)); letras(o, "SHEFFIELD", .117, .0785, .0191, .0068, "negro"); roblones(o, [(-.006, .0765), (-.006, .087), (.121, .087)], .0189, "f_hierro", .0018, (-1,)); ventana(o, .0178, "grafito", .004, .072, .0715, .0905); roblones(o, [(-.045, .0885), (.09, .0885), (.112, .0885), (.134, .0885), (.148, .0885)], .018, "f_laton", .0021, (1,)); roblones(o, [(-.045, .0885), (-.03, .0885), (.138, .0885), (.148, .0885)], .018, "f_laton", .0021, (-1,)); letras(o, ".303", .098, .0745, .0186, .0056, "grabado", 1)
    o.caja((.018, -.012, .0815), (.0022, .056, .0075), "negro"); engrane(o, .134, .0565, .0088, .0211, "f_laton"); prisma(o, [(.03, .049), (.112, .049), (.114, .034), (.108, .0245), (.034, .0205), (.029, .03)], .033, "f_hierro", .0024); prisma(o, [(-.05, .046), (.03, .046), (.026, .036), (-.04, .034)], .025, "f_hierro", .002); arco(o, "f_laton", .0032); pasador(o, [(-.044, .0555)], .0208, "f_laton", .0032)
    # caña de nogal larga, guardacaño arriba, dos zunchos y la nariz roma
    piel(o, [(.196, 0, .0625, .0212, .019), (.26, 0, .0632, .0202, .018), (.34, 0, .065, .0178, .016), (.392, 0, .066, .0165, .0148)], "f_nogal", 26, 3., "y"); piel(o, [(.158, 0, .083, .016, .0138), (.17, 0, .083, .0168, .0148), (.34, 0, .0815, .0152, .013), (.392, 0, .081, .0145, .0122)], "f_nogal", 24, 2.6, "y")
    for y, a, b, z in ((.194, .0218, .0252, .0705), (.3, .0202, .0232, .0712)): piel(o, [(y - .0006, 0, z, a - .001, b - .001), (y, 0, z, a, b), (y + .011, 0, z, a, b), (y + .0116, 0, z, a - .001, b - .001)], "f_laton", 28, 3., "y"); o.cil((0, y + .0055, z - b - .002), .0034, a * 1.1, "f_laton", "x", 12, b=.0008)
    if not armas.LIVIANO: [placas(o, [(.222 + i * .0135, .058), (.2275 + i * .0135, .058), (.2305 + i * .0135, .0685), (.225 + i * .0135, .0685)], .0206 - i * .0002, .001, "f_hierro", .0002) for i in range(5)]
    cuerpo(o, [(.386, .049), (.386, .0945), (.412, .0935), (.42, .0885), (.42, .055), (.412, .049)], .0375, "f_laton", ((1., .0065), (.86, .002), (.6, 0.))); [prisma(o, [(.396, .09), (.414, .09), (.411, .1045), (.401, .1025)], .0028, "f_laton", .0007, s * .0095) for s in (1, -1)]; prisma(o, [(.402, .092), (.41, .092), (.408, .1005), (.404, .1005)], .0024, "acero", .0004); roblones(o, [(.394, .0865), (.394, .058)], .0186, "f_hierro", .002)
    cano(o, .418, .468, .0086, .0082, "acero"); o.cil((0, .43, .0585), .0052, .024, "acero", "y", 12, b=.001); o.torno((0, .448, BORE), [(.0082, 0), (.0112, .002), (.0112, .008), (.0098, .01), (.0098, .02), (.0112, .022), (.0112, .0282), (.0098, .0295), (.0046, .0295), (.0046, .022)], "f_hierro", "y", 20, tapas=False); [girada(o, (math.cos(w) * .0096, .463, BORE + math.sin(w) * .0096), (.003, .007, .0036), "negro", w) for w in (0, math.pi / 3, 2 * math.pi / 3, math.pi, 4 * math.pi / 3, 5 * math.pi / 3)]; o.cil((0, .4765, BORE), .0046, .001, "negro", "y", 12); culata(o)
    # catalejo corto de latón con ruedita de ajuste
    y, z = .022, .142; camisa(o, redondo(.0192, 20, z), [y - .024, y + .02], .003, "f_laton"); camisa(o, redondo(.0214, 20, z), [y + .014, y + .032], .0044, "f_laton"); camisa(o, redondo(.0204, 20, z), [y - .032, y - .02], .0038, "f_cuero"); [camisa(o, redondo(.0208, 20, z), [a, a + .0045], .004, "f_hierro") for a in (y - .012, y + .006)]; pie_visor(o, "f_hierro", "f_laton", w=.02)
    o.cil((-.0235, y - .001, z), .0068, .0075, "f_laton", "x", 18, b=.001); o.cil((0, y - .001, z + .0215), .0062, .006, "f_laton", "z", 18, b=.001); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "acero", .003)


def rifle_cargador(o):
    """Cargador corto de chapa, de fondo inclinado y con dos costillas de latón."""
    L = .1; prisma(o, [(-.031, .006), (.031, .006), (.031, -L + .012), (.026, -L), (-.026, -L - .006), (-.031, -L)], .026, "f_hierro", .002)
    for y in (-.014, .008): faja(o, [(y, -.03), (y, -L + .006)], .0052, .0128, .0014, "f_hierro", .0009)
    prisma(o, [(-.034, -L + .0095), (.0335, -L + .0165), (.0335, -L + .003), (.028, -L - .004), (-.028, -L - .0105), (-.034, -L - .004)], .0295, "f_laton", .002); prisma(o, [(.03, -.03), (.0345, -.032), (.0345, -.05), (.03, -.054)], .012, "f_laton", .0008); placas(o, [(.0165, -.042), (.0255, -.042), (.0255, -.076), (.0165, -.076)], .0128, .0009, "f_laton", .0004)


def rifle_monta(o):
    """Manija de cerrojo quebrada hacia abajo, con bola maciza."""
    o.caja((.0005, 0, 0), (.004, .02, .007), "acero", b=.0008); o.tubo([(0, 0, 0), (.0125, .0005, .0005), (.0225, .001, -.0065), (.0275, .0015, -.0185)], .0036, "acero", 10); o.torno((.0285, .0015, -.0315), [(.0005, 0), (.006, .0022), (.0078, .0075), (.006, .0128), (.0024, .015)], "acero", "z", 18, tapas=False)


def lmg_monta(o):
    o.caja((.0005, 0, 0), (.004, .02, .007), "grafito", b=.0008); o.cil((-.0085, 0, 0), .0034, .016, "acero", "x", 10); o.torno((-.0165, 0, 0), [(.0034, 0), (.0058, -.001), (.0066, -.007), (.0056, -.0135), (.0005, -.0155)], "f_nogal", "x", 16, tapas=False)


def lmg(o):
    # cajón bajo de chapa remachada; arriba queda la torreta del plato
    cuerpo(o, [(-.07, .0425), (-.07, .083), (-.062, .092), (.05, .092), (.056, .0865), (.17, .0865), (.17, .0425)], .046, "f_chapa", ((1., .003), (.86, .0008), (.6, 0.))); riel(o, -.056, .048, base="f_hierro"); o.cil((0, .116, .0885), .0225, .011, "f_hierro", "z", 28, b=.0014); o.cil((0, .116, .0955), .0074, .008, "f_laton", "z", 16, b=.001)
    placas(o, [(-.06, .0475), (.16, .0475), (.16, .0545), (-.06, .0545)], .0226, .0012, "f_hierro", .0006); roblones(o, [(-.052 + i * .0205, .051) for i in range(11)], .0236, "f_laton", .0024); placas(o, [(.05, .0605), (.15, .0605), (.15, .0815), (.05, .0815)], .0226, .0012, "f_laton", .0006); letras(o, "ALBION", .1345, .0675, .0239, .0082, "negro"); letras(o, "ALBION", .0655, .0675, .0239, .0082, "negro", 1); roblones(o, [(.0545, .0775), (.0545, .0645), (.1455, .0775), (.1455, .0645)], .0237, "f_hierro", .0017)
    ventana(o, .0224, "grafito", -.012, .044, .062, .0815); o.caja((-.0224, .0, .0735), (.0022, .07, .0078), "negro"); prisma(o, [(-.056, .046), (.03, .046), (.022, .036), (-.045, .034)], .028, "f_hierro", .002); arco(o, "f_laton", .0034)
    # guardamanos de nogal bajo el cajón
    cuerpo(o, [(.046, .0445), (.052, .0335), (.066, .029), (.168, .029), (.176, .034), (.176, .0445)], .042, "f_nogal", ((1., .006), (.86, .002), (.6, 0.))); [placas(o, [(.068 + i * .02, .0335), (.08 + i * .02, .0335), (.08 + i * .02, .0405), (.068 + i * .02, .0405)], .0206, .001, "f_hierro", .0003) for i in range(5)]
    # chimenea: tubo gordo de chapa, zunchos, aletas de cobre asomando adelante y boca angosta
    o.torno((0, 0, BORE), [(.018, .17), (.0315, .1705), (.0325, .173), (.0325, .43), (.0312, .4325), (.0295, .4325), (.0295, .3)], "f_chapa", "y", 36, tapas=False)
    for y, m in ((.172, "f_laton"), (.252, "f_hierro"), (.334, "f_hierro"), (.422, "f_laton")):
        anillo(o, y, .012, .0347, m, .03, n=36)
        if not armas.LIVIANO: [girada(o, (math.cos(w) * .0349, y + .006, BORE + math.sin(w) * .0349), (.0018, .0038, .0038), "f_hierro" if m == "f_laton" else "f_laton", w, .0008) for w in (2 * math.pi * i / 14 for i in range(14))]
    o.caja((0, .298, BORE - .0332), (.0085, .24, .0036), "f_hierro", b=.0008); aletas(o, .39, .462, .0145, .0268, m="f_cobre", nucleo="f_cobre", paso=.0085); o.torno((0, .43, BORE), [(.0145, 0), (.0225, .032), (.0225, .036), (.0145, .042)], "f_chapa", "y", 28, tapas=False)
    o.torno((0, .468, BORE), [(.0225, 0), (.0242, .001), (.0242, .008), (.0205, .0105), (.0152, .024), (.0152, .032), (.0186, .037), (.0186, .0465), (.017, .048), (.0085, .048), (.0065, .036)], "f_laton", "y", 28, tapas=False); o.cil((0, .5045, BORE), .0068, .001, "negro", "y", 14)
    reloj(o, .0322, .212, BORE + .004, .0135); o.tubo([(-.03, .212, BORE - .011), (-.0365, .215, BORE - .0265), (-.0305, .24, BORE - .036), (-.012, .262, BORE - .037)], .0024, "f_cobre", 8)
    # mira de aro sobre la chimenea y pies
    prisma(o, [(.402, .105), (.42, .105), (.416, .1125), (.406, .1125)], .012, "f_hierro", .001); patas(o, .41, .23, .0335, .024, .0265, "f_hierro", "f_laton", .0046, "f_nogal"); culata(o); guardas(o, "f_hierro", "f_laton", "f_laton", [(-.028, -.002), (.03, -.002), (.03, .004), (.02, .0195), (-.014, .0195), (-.028, .008)])


def plato(o):
    """Plato de munición acostado: cincuenta cartuchos en rueda, con la tapa nervada y la perilla de darle cuerda."""
    R = .0615; o.torno((0, 0, 0), [(.012, .001), (R - .003, .001), (R, .0035), (R, .0065)], "f_hierro", "z", 40, tapas=False); o.torno((0, 0, 0), [(R - .0016, .006), (R - .0016, .0135)], "negro", "z", 40, tapas=False); o.torno((0, 0, 0), [(R - .0006, .0132), (R + .0008, .0138), (R + .0008, .019), (R - .003, .0222), (R * .62, .0252), (.018, .0262), (.0005, .0262)], "f_hierro", "z", 40, tapas=False)
    n = 34 if not armas.LIVIANO else 0
    for i in range(n): w = 2 * math.pi * i / n; o.torno((math.cos(w) * (R - .0022), math.sin(w) * (R - .0022), .0066), [(.0037, 0), (.0037, .0066)], "laton", "z", 7, tapas=False)
    if not armas.LIVIANO: [o.tubo([(math.cos(w) * .021, math.sin(w) * .021, .0258), (math.cos(w) * .04, math.sin(w) * .04, .0248), (math.cos(w) * (R - .004), math.sin(w) * (R - .004), .0222)], .0017, "f_hierro", 6) for w in (2 * math.pi * i / 16 for i in range(16))]
    o.torno((0, 0, 0), [(.0185, .0255), (.0185, .0278), (.0165, .0288), (.0004, .0288)], "f_laton", "z", 28, tapas=False); o.torno((0, 0, 0), [(.0075, .0285), (.0075, .031), (.006, .032), (.0004, .032)], "f_hierro", "z", 6, tapas=False)


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=rifle_monta), lmg=dict(cuerpo=lmg, cargador=plato, monta=lmg_monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
