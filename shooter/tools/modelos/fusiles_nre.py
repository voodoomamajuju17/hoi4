"""Nuevo Imperio Romano: fusil Pilum y ametralladora Cohorte. El guardamanos son bandas de laca montadas una sobre otra, como la lorica
segmentata; del caño largo cuelga una punta de pilum plegada. La ametralladora lleva la parma: un tambor redondo como el escudo chico."""
from fusiles import *
from fusiles_mats import NRE as MATS
from nre_legionarios import aguila, corona

NODOS = dict(rifle=dict(magazine=((0, .06, .058), .06), charging=((-.0235, .098, .0845), 0), bolt=((.001, -.008, .0765), 0)),
             lmg=dict(magazine=((0, .062, .05), 0), charging=((-.0245, .118, .0765), 0), bolt=((.001, -.012, .0755), 0)))


def bandas(o, y0, paso, n, a, b, k, m, borde, da=.0011, ventanas=()):
    """Bandas montadas: cada una sale de abajo de la de atrás, con labio y dos remaches por costado."""
    for i in range(n):
        A, B, K = a - da * i, b - da * i, k - da * i * .4; y = y0 + paso * i
        camisa(o, ocho(A, B, K), [y, y + paso + .003], .0032, m, {j: ([(y + paso * .36, y + paso * .74)], .26, .74) for j in (0, 4)} if i in ventanas else None)
        camisa(o, ocho(A + .0008, B + .0008, K + .0003), [y + paso * .9, y + paso + .0008], .003, borde if i % 2 else "f_oro")
        if i not in ventanas: pasador(o, [(y + paso * .3, BORE + .0065), (y + paso * .3, BORE - .0065)], A - .0004, "f_oro", .0021)


def culata(o, z=0.):
    """Respaldo de silla curul: marfil macizo calado en arco, con carrillera de cuero."""
    A = [(-.108 - .098 * t, .046 + z - .052 * math.sin(math.pi * .5 * t) ** 1.6) for t in np.linspace(0, 1, 9)]
    cuerpo(o, [(-.06, .0925 + z), (-.06, .053 + z), (-.098, .0495 + z)] + A + [(-.216, -.026 + z), (-.244, -.026 + z), (-.244, .0905 + z), (-.236, .0945 + z)], .034, "f_marfil", ((1., .0055), (.84, .0016), (.55, 0.)))
    faja(o, [(-.064, .0605 + z), (-.1, .0575 + z)] + [(a - .008, b + .0085) for a, b in A[2:]] + [(-.2185, -.018 + z)], .0062, .0148, .0032, "f_laca", .0008)
    prisma(o, [(-.088, .092 + z), (-.212, .092 + z), (-.206, .1035 + z), (-.1, .1035 + z)], .0265, "f_cuero", .0042); [o.caja((0, y, .0966 + z), (.0278, .005, .0148), "f_oro", b=.0012) for y in (-.104, -.196)]
    for s in (1, -1): corona(o, (s * .0166, -.214, .0605 + z), (0, s, 0), (0, 0, 1), .0142, "f_oro", 8)
    prisma(o, [(-.24, -.028 + z), (-.24, .0945 + z), (-.248, .0965 + z), (-.248, -.031 + z)], .036, "f_oro", .0014); suelas(o, -.2485, -.029 + z, .0945 + z, .034, .017, "goma", "grafito"); pasador(o, [(-.073, .083 + z), (-.234, -.014 + z)], .0168, "f_oro")


def pica(o, y0, y1, z=.044):
    """Punta de pilum plegada bajo el caño: argolla, asta de hierro cuadrada y punta de cuatro filos."""
    prisma(o, [(y0 - .02, z - .0045), (y0 + .012, z - .0045), (y0 + .006, z + .0115), (y0 - .016, z + .0115)], .0135, "f_oro", .0016); o.tubo([(0, y0, z), (0, y1 - .05, z)], .0031, "acero", 4)
    o.torno((0, y1 - .056, z), [(.0005, 0), (.0046, .004), (.0046, .009), (.0032, .012), (.0066, .02), (.0005, .058)], "acero", "y", 4, tapas=False)


def rifle(o):
    cuerpo(o, [(-.066, .0535), (-.066, .0915), (-.06, .096), (.146, .096), (.152, .092), (.152, .0545), (.116, .05), (.018, .05), (-.05, .0495)], .043, "f_marfil", ((1., .006), (.86, .0018), (.6, 0.))); riel(o, -.056, .15, base="f_laca")
    # tablero de laca de los costados, con el águila chica
    placas(o, [(-.05, .0585), (.1, .0585), (.108, .064), (.143, .064), (.143, .0705), (-.05, .0705)], .0209, .0011, "f_laca", .0007, (1, -1)); faja(o, [(-.05, .0725), (.143, .0725)], .0016, .0212, .0009, "f_oro", .0004)
    aguila(o, (-.0222, -.032, .083), (0, -1, 0), (0, 0, 1), .0105, "f_oro", .0009); ventana(o, .0208, "grafito", .0, .074, .0745, .0915); o.caja((-.0207, .094, .0845), (.0022, .076, .0078), "negro")
    letras(o, "VI", .137, .0755, .0215, .0085, "grabado"); letras(o, "6.5", -.0255, .0765, .0215, .0048, "grabado", 1)
    # pozo del cargador con frente de escudo
    cuerpo(o, [(.026, .054), (.101, .054), (.1025, .03), (.099, .0085), (.028, .0055), (.0255, .03)], .036, "f_marfil2", ((1., .003), (.84, 0.))); placas(o, [(.036, .047), (.09, .047), (.0905, .026), (.064, .0125), (.0365, .024)], .0176, .0014, "f_laca", .0008)
    for s in (1, -1): o.torno((s * .0188, .0635, .0325), [(.0062, 0), (.0062, s * .0012), (.0035, s * .003), (.0005, s * .0036)], "f_oro", "x", 18, tapas=False)
    bajo(o, "grafito"); arco(o, "f_oro"); empunar(o, w=.03, m="f_cuero", espina="f_marfil2", tapa="f_oro"); prisma(o, [(-.064, .054), (-.034, .05), (-.041, .031), (-.055, .026), (-.07, .038)], .021, "f_marfil2", .002)
    pasador(o, [(-.055, .0545), (.111, .0555)], .0206, "f_oro"); pasador(o, [(-.012, .042), (.03, .044)], .0136, "acero", .0028)
    # guardamanos: seis bandas de laca que se achican hacia adelante
    aletas(o, .15, .36, .0104, .0146, paso=.0092); camisa(o, ocho(.0262, .0274, .0108), [.15, .162], .0036, "f_oro"); bandas(o, .16, .0318, 6, .0254, .0266, .0106, "f_laca", "f_marfil", ventanas=(1, 2, 3, 4))
    # caño largo de asta: nudo piramidal, columna y clavo en la boca
    prisma(o, [(.352, .058), (.352, .092), (.37, .0868), (.37, .0632)], .03, "f_oro", .003); cano(o, .36, .452, .0092, .0082, "acero"); anillo(o, .398, .012, .0136, "f_oro"); prisma(o, [(.398, .084), (.41, .084), (.408, .0985), (.402, .0985)], .0052, "grafito", .0008)
    o.torno((0, .444, BORE), [(.0082, 0), (.0116, .003), (.0116, .012), (.0096, .015), (.0096, .024), (.0128, .036), (.0128, .0395), (.0044, .0395), (.0044, .03)], "grafito", "y", 6, tapas=False); o.cil((0, .476, BORE), .0044, .001, "negro", "y", 12)
    [o.caja((s * .0098, .4635, BORE), (.003, .0052, .0072), "negro") for s in (1, -1)]; pica(o, .372, .512, .0475); culata(o)
    # visor: cofre bajo de marfil con visera de laca
    y, z = .022, .142; mirilla(o, [(.0205, z - .0165), (.0205, z + .0135), (.0145, z + .0195), (-.0145, z + .0195), (-.0205, z + .0135), (-.0205, z - .0165), (-.0165, z - .0195), (.0165, z - .0195)], y - .022, y + .022, .0034, "f_marfil", "f_oro", .012)
    prisma(o, [(y - .02, z + .0185), (y + .024, z + .0185), (y + .03, z + .0225), (y - .017, z + .0225)], .0265, "f_laca", .0012); pie_visor(o, "f_marfil2", "grafito"); o.torno((.0195, y, z), [(.0068, 0), (.0068, .0055), (.0054, .007), (.004, .007)], "f_oro", "x", 14); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "acero", .003)


def rifle_cargador(o):
    recto(o, .0262, .064, .152, "f_laca", "f_oro", .008, None, 0, .008, "grafito"); en = lambda t: (-.152 * t, .008 * t + .008 * t * t)
    for t in (.3, .48, .66): z, y = en(t); placas(o, [(y - .029, z - .0032), (y + .029, z - .0032), (y + .029, z + .0032), (y - .029, z + .0032)], .0129, .0013, "f_marfil2", .0006)


def rifle_monta(o):
    o.caja((0, 0, 0), (.004, .02, .0065), "grafito", b=.0008); o.cil((-.0075, 0, 0), .0036, .014, "acero", "x", 10); o.torno((-.0145, 0, 0), [(.0035, 0), (.0068, -.002), (.0072, -.0058), (.0045, -.0095), (.0005, -.0105)], "f_oro", "x", 14, tapas=False)


def lmg(o):
    cuerpo(o, [(-.066, .0495), (-.066, .0905), (-.06, .095), (.164, .095), (.168, .091), (.168, .047), (.13, .041), (.0, .041), (-.03, .0445)], .046, "f_marfil", ((1., .006), (.86, .0018), (.62, 0.)))
    # tapa de laca en tres bandas
    for i, y in enumerate((-.042, .021, .084)): cuerpo(o, [(y, .0935), (y + .002, .1), (y + .058, .1), (y + .066, .0935)], .0395 - i * .001, "f_laca", ((1., .0022), (.86, .0004), (.6, 0.)))
    riel(o, -.036, .147); placas(o, [(-.054, .0535), (.158, .0535), (.158, .0615), (-.054, .0615)], .0224, .0012, "f_laca", .0007); faja(o, [(-.054, .0638), (.158, .0638)], .0017, .0227, .0009, "f_oro", .0004)
    aguila(o, (-.0236, .0305, .0778), (0, -1, 0), (0, 0, 1), .012, "f_oro", .001); ventana(o, .0222, "grafito", -.004, .066, .0665, .0855); o.caja((-.0222, .108, .0765), (.0022, .088, .0085), "negro"); letras(o, "8 MM", .0, .0705, .0232, .0055, "grabado"); letras(o, "XII", .108, .0715, .0232, .0085, "grabado", 1)
    bajo(o, "grafito", .028); arco(o, "f_oro"); empunar(o, w=.032, m="f_cuero", espina="f_marfil2", tapa="f_oro"); prisma(o, [(-.064, .052), (-.034, .048), (-.041, .031), (-.055, .026), (-.07, .038)], .022, "f_marfil2", .002); pasador(o, [(-.056, .057), (.15, .058)], .0232, "f_oro")
    # cuello del tambor
    cuerpo(o, [(.022, .047), (.102, .047), (.098, .032), (.026, .032)], .05, "grafito", ((1., .002), (.86, 0.)))
    # camisa corta de bandas y caño con cuatro anillos de carga
    aletas(o, .166, .42, .0122, .017, paso=.0072); camisa(o, ocho(.0288, .03, .0116), [.164, .178], .004, "f_oro"); bandas(o, .176, .036, 4, .0278, .029, .0112, "f_laca", "f_marfil", .0012, (0, 1, 2, 3))
    for i in range(4): y = .332 + i * .024; anillo(o, y, .011, .0222, "f_marfil2" if i % 2 else "grafito", .015); anillo(o, y + .0025, .006, .0229, "f_oro", .02) if i % 2 else None
    for w in (.25, .75, 1.25, 1.75): a = math.pi * w; o.tubo([(.0212 * math.cos(a), .322, BORE + .0212 * math.sin(a)), (.0212 * math.cos(a), .432, BORE + .0212 * math.sin(a))], .003, "f_oro", 6)
    anillo(o, .426, .009, .0232, "f_oro", .012); cano(o, .43, .488, .0118, .0112, "acero", estrias=6); o.torno((0, .48, BORE), [(.0112, 0), (.0152, .004), (.0152, .018), (.0126, .021), (.0126, .03), (.0172, .042), (.0172, .046), (.0056, .046), (.0056, .034)], "grafito", "y", 6, tapas=False); o.cil((0, .516, BORE), .0056, .001, "negro", "y", 12)
    [o.caja((s * .0128, .5055, BORE), (.004, .0066, .0095), "negro") for s in (1, -1)]; patas(o, .392, .205, .038, .0315, .0255, "f_marfil2", "goma", .0042, "grafito")
    # manija de cuero, al costado
    o.tubo([(-.022, .172, .0965), (-.031, .177, .113), (-.0355, .186, .124), (-.0355, .252, .124), (-.031, .26, .112), (-.022, .264, .096)], .0036, "f_oro", 10); piel(o, [(.19, -.0355, .124, .007, .0074), (.25, -.0355, .124, .007, .0074)], "f_cuero", 14, 2.4, "y")
    culata(o); guardas(o, "f_marfil", "grafito", "f_oro", [(-.026, -.002), (.028, -.002), (.028, .012), (.02, .0195), (-.018, .0195), (-.026, .012)])


def parma(o):
    """Tambor redondo: disco de laca, aro de bronce remachado, umbo y rayos."""
    z = -.0855; R = .0685; o.torno((-.0275, 0, z), [(.0005, 0), (R - .006, 0), (R, .004), (R, .051), (R - .006, .055), (.0005, .055)], "f_laca", "x", 40, tapas=False)
    for s in (1, -1):
        o.torno((s * .0262, 0, z), [(R - .0105, 0), (R - .0105, s * .0022), (R - .008, s * .0034), (R + .0006, s * .0034), (R + .0014, 0), (R + .0014, -s * .004), (R - .002, -s * .004)], "f_oro", "x", 40, tapas=False); o.torno((s * .0272, 0, z), [(.0195, 0), (.0195, s * .0016), (.0155, s * .0022), (.0145, s * .005), (.0085, s * .0086), (.0005, s * .0098)], "f_oro", "x", 26, tapas=False)
        if armas.LIVIANO: continue
        o.torno((s * .0274, 0, z), [(.0505, 0), (.0505, s * .0011), (.0485, s * .0011), (.0485, 0)], "f_oro", "x", 36, tapas=False); corona(o, (s * .0279, 0, z), (0, s, 0), (0, 0, 1), .037, "f_marfil2", 9)
        for w in (.25, .75, 1.25, 1.75): c, n = math.cos(math.pi * w), math.sin(math.pi * w); placas(o, [(c * .0215 - n * .0022, z + n * .0215 + c * .0022), (c * .0215 + n * .0022, z + n * .0215 - c * .0022), (c * .0295, z + n * .0295)], .0274, .0011, "f_oro", .0004, (s,))
        for i in range(12): a = math.pi * i / 6; o.torno((s * .0294, math.cos(a) * (R - .0045), z + math.sin(a) * (R - .0045)), [(.0021, 0), (.0021, s * .0008), (.0005, s * .0018)], "f_marfil2", "x", 8, tapas=False)
    cuerpo(o, [(-.036, -.028), (.036, -.028), (.034, -.012), (.03, .003), (-.03, .003), (-.034, -.012)], .046, "grafito", ((1., .002), (.86, 0.))); balas(o, .004, 0, .006, 1)


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=rifle_monta), lmg=dict(cuerpo=lmg, cargador=parma, monta=rifle_monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
