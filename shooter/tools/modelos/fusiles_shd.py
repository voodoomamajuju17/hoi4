"""Directorio (SHD): fusil Cauce y ametralladora Corriente. Herramienta de obra hidráulica: cajón de chapa a escuadra, culata de caños que se
pliega y el agua a la vista. El Cauce lleva el cilindro encima del caño; la Corriente, la camisa gorda acanalada y un bidón de munición."""
from fusiles import *
from armas import manguera
from fusiles_mats import SHD as MATS

NODOS = dict(rifle=dict(magazine=((0, .062, .058), .03), charging=((-.0235, .072, .0855), 0), bolt=((.0008, -.01, .0765), 0)),
             lmg=dict(magazine=((0, .066, .042), 0), charging=((-.0255, .116, .0795), 0), bolt=((.0008, -.014, .0755), 0)))


def nivel(o, y0, y1, z, x, r=.0042, s=1):
    """Visor de nivel: tubo de vidrio con agua entre dos cabezas de latón."""
    o.cil((s * x, (y0 + y1) / 2, z), r, y1 - y0, "f_agua", "y", 12)
    for y in (y0, y1): o.cil((s * x, y, z), r * 1.5, .009, "f_laton", "y", 6, b=.0008); o.cil((s * (x - r), y, z), r * .8, r * 2.4, "f_laton", "x", 10)


def volante(o, c, r, eje="x", m="f_laton"):
    """Volantito de válvula: aro, tres rayos y perilla."""
    x, y, z = c; s = 1 if x > 0 else -1; tor(o, c, r, r * .17, m, eje, 20, 7); o.cil(c, r * .28, r * .5, m, eje, 10, b=.0004); o.cil((x - s * r * .5, y, z), r * .16, r, "f_acero", eje, 8)
    for k in range(3): w = 2 * math.pi * k / 3 + .4; o.tubo([c, (x, y + math.cos(w) * r, z + math.sin(w) * r)], r * .11, m, 6)


def culata(o, z=0.):
    """Dos caños paralelos, bisagra a la izquierda y cantonera de chapa."""
    prisma(o, [(-.062, .05 + z), (-.062, .0945 + z), (-.082, .0925 + z), (-.086, .087 + z), (-.086, .058 + z), (-.08, .0525 + z)], .034, "f_acero", .0024); o.cil((-.0195, -.073, .0725 + z), .0062, .038, "f_laton", "z", 14, b=.001); o.caja((.0185, -.074, .0725 + z), (.004, .012, .018), "grafito", b=.001)
    for s in (1, -1): o.tubo([(s * .0098, -.08, .085 + z), (s * .0098, -.222, .085 + z), (s * .0098, -.236, .08 + z)], .0056, "f_acero", 12)
    o.tubo([(0, -.082, .0605 + z), (0, -.11, .0585 + z), (0, -.196, .0065 + z), (0, -.236, .0035 + z)], .0068, "f_acero", 12); cuerpo(o, [(-.226, -.009 + z), (-.226, .0935 + z), (-.246, .0935 + z), (-.246, -.0155 + z), (-.236, -.0155 + z)], .034, "f_gris", ((1., .003), (.84, .001), (.55, 0.)))
    [placas(o, [(-.231, a + z), (-.241, a + z), (-.241, a + .012 + z), (-.231, a + .012 + z)], .0168, .001, "f_jade", .0004) for a in (.004, .026, .062)]; suelas(o, -.246, -.0155 + z, .0935 + z, .035, .019, "goma", "grafito", 9)
    # almohadilla sobre los caños, atada con dos abrazaderas; la manguera de retorno corre por adentro
    piel(o, [(-.112, 0, .0885 + z, .0165, .0118), (-.12, 0, .0885 + z, .0185, .0134), (-.196, 0, .0885 + z, .0185, .0134), (-.204, 0, .0885 + z, .0165, .0118)], "f_manga", 20, 3.2, "y"); [piel(o, [(y, 0, .0885 + z, .0192, .0141), (y + .006, 0, .0885 + z, .0192, .0141)], "f_acero", 20, 3.2, "y") for y in (-.134, -.188)]


def rifle(o):
    # cajón de chapa plegada, a escuadra, con nervios estampados
    cuerpo(o, [(-.064, .049), (-.064, .0925), (-.06, .0965), (.156, .0965), (.156, .049)], .042, "f_gris", ((1., .0026), (.86, .0008), (.6, 0.))); riel(o, -.056, .15, base="f_jade")
    [placas(o, [(a, z - .0018), (b, z - .0018), (b, z + .0018), (a, z + .0018)], .0206, .0012, "f_gris", .0008) for a, b, z in ((-.05, .02, .0565), (.034, .092, .0565), (.106, .148, .0565))]; placas(o, [(.092, .0655), (.15, .0655), (.15, .0915), (.1, .0915), (.092, .0835)], .0206, .0014, "f_jade", .0008)
    ventana(o, .0204, "grafito", -.004, .066, .0675, .0885); o.caja((-.0206, .04, .0855), (.0022, .086, .0068), "negro"); nivel(o, -.044, .03, .0695, .0226, .0031, -1) if not armas.LIVIANO else None; letras(o, "06", .143, .0745, .0222, .0088, "grabado"); letras(o, "06", .106, .0745, .0222, .0088, "grabado", 1)
    tornillos(o, [(-.056, .0555), (-.056, .0895), (.099, .0565), (.1455, .0885)], .0214, "f_acero")
    # pozo recto con la boca reforzada
    prisma(o, [(.026, .054), (.098, .054), (.098, .018), (.0265, .0155)], .035, "f_jade", .002); prisma(o, [(.0235, .0225), (.1005, .025), (.1005, .0165), (.0235, .0135)], .0385, "f_acero", .0014); [placas(o, [(y, .049), (y + .006, .049), (y + .006, .028), (y, .028)], .0172, .0012, "f_jade", .0006) for y in (.037, .052, .067, .082)]
    bajo(o, "grafito"); arco(o, "f_acero", .003, z0=.007); empunar(o, w=.03, espina="f_jade", tapa="f_acero"); prisma(o, [(-.064, .052), (-.034, .049), (-.041, .031), (-.055, .026), (-.07, .038)], .021, "f_jade", .002)
    # guardamanos de chapa con ranuras largas
    camisa(o, [(.0232, .0525), (.0232, .0885), (.0165, .0935), (-.0165, .0935), (-.0232, .0885), (-.0232, .0525), (-.0165, .0465), (.0165, .0465)], [.154, .336], .0028, "f_gris", {i: ([(.172, .206), (.22, .254), (.268, .302)], .22, .58) for i in (0, 4)}); aletas(o, .156, .33, .0106, .0142, paso=.0095)
    faja(o, [(.16, .0535), (.33, .0535)], .0036, .0228, .0011, "f_jade", .0005); prisma(o, [(.334, .049), (.334, .091), (.346, .0885), (.346, .053)], .04, "f_acero", .0026)
    # cilindro de agua sobre el caño: cabezas de latón, cuatro tensores y mirilla
    z = .1085; o.torno((0, 0, z), [(.004, .162), (.0128, .1635), (.0138, .167), (.0138, .327), (.0128, .3305), (.004, .332)], "f_jade", "y", 26, tapas=False)
    for y in (.17, .312): anillo(o, y, .012, .0156, "f_laton", .012, z)
    [anillo(o, y, .0035, .0146, "f_jade", .012, z) for y in (.206, .24, .276)]; [o.tubo([(math.cos(w) * .0148, .174, z + math.sin(w) * .0148), (math.cos(w) * .0148, .32, z + math.sin(w) * .0148)], .0013, "f_acero", 6) for w in (.5, 2.64)]
    nivel(o, .196, .296, z - .001, .0164, .0034, -1); [prisma(o, [(y, .0915), (y + .012, .0915), (y + .01, .1), (y + .002, .1)], .02, "f_acero", .001) for y in (.172, .312)]
    manguera(o, [(.004, .165, z), (.012, .152, z + .001), (.0262, .148, .1), (.0265, .16, .085), (.0245, .176, .076)], .0036, "f_manga", None) if not armas.LIVIANO else None; manguera(o, [(0, .33, z), (0, .346, z - .0005), (.002, .362, .1), (.004, .372, .087)], .0038, "f_manga", None)
    # caño con camisa corta y bocacha recta de tres ventanas
    cano(o, .342, .45, .0094, .0086, "f_acero"); anillo(o, .364, .02, .0136, "f_jade"); anillo(o, .3705, .007, .0146, "f_laton"); anillo(o, .404, .012, .0122, "f_acero", n=6); prisma(o, [(.405, .085), (.415, .085), (.413, .0985), (.407, .0985)], .005, "grafito", .0008)
    o.cil((0, .4615, BORE), .0122, .029, "grafito", "y", 8, b=.0016); [o.caja((s * .0106, .455 + j * .0085, BORE), (.0034, .0046, .0088), "negro") for s in (1, -1) for j in (0, 1)]; o.cil((0, .4765, BORE), .0046, .0011, "negro", "y", 12)
    linterna(o, 0, .3, .388, .0375, .0084, "f_jade", "f_acero", "f_agua"); culata(o)
    # visor cuadrado de topógrafo
    y, z = .022, .142; mirilla(o, [(.0202, z - .0168), (.0202, z + .0168), (.0172, z + .0195), (-.0172, z + .0195), (-.0202, z + .0168), (-.0202, z - .0168), (-.0172, z - .0195), (.0172, z - .0195)], y - .024, y + .024, .0034, "f_gris", "grafito", .006); pie_visor(o, "f_jade", "grafito", w=.027)
    [placas(o, [(y - .014, z - .008), (y + .014, z - .008), (y + .014, z + .008), (y - .014, z + .008)], .02, .0012, "f_jade", .0008)]; volante(o, (-.0262, y, z), .0062); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "f_acero", .003)


def rifle_cargador(o):
    """Cargador recto de chapa, con tres canales y ventana de nivel."""
    recto(o, .0262, .06, .158, "f_acero", "f_jade", .0, None, 0, .0, "grafito")
    for y in (-.017, 0, .017): placas(o, [(y - .0032, -.03), (y + .0032, -.03), (y + .0032, -.136), (y - .0032, -.136)], .0129, .0012, "f_acero", .0009)
    placas(o, [(.0225, -.05), (.0265, -.05), (.0265, -.128), (.0225, -.128)], .0131, .0008, "f_agua", .0002)


def monta(o):
    o.caja((0, 0, 0), (.004, .02, .0056), "grafito", b=.0008); o.cil((-.0075, 0, 0), .0032, .014, "f_acero", "x", 10); o.cil((-.0165, 0, 0), .0052, .013, "f_acero", "x", 6, b=.001)


def lmg(o):
    cuerpo(o, [(-.07, .043), (-.07, .0925), (-.066, .0965), (.158, .0965), (.158, .043)], .046, "f_gris", ((1., .0028), (.86, .0008), (.6, 0.))); riel(o, -.056, .15, base="f_jade")
    [placas(o, [(a, z - .002), (b, z - .002), (b, z + .002), (a, z + .002)], .0226, .0013, "f_gris", .0009) for a, b, z in ((-.056, .012, .0515), (.026, .084, .0515), (.098, .15, .0515))]; placas(o, [(-.06, .0645), (-.018, .0645), (-.018, .0905), (-.06, .0905)], .0226, .0014, "f_jade", .0008); letras(o, "12", -.0295, .0735, .0242, .0085, "grabado"); letras(o, "12", -.049, .0735, .0242, .0085, "grabado", 1)
    ventana(o, .0224, "grafito", -.004, .066, .0645, .0865); o.caja((-.0224, .088, .0795), (.0022, .082, .0075), "negro"); tornillos(o, [(-.064, .05), (.0195, .0515), (.091, .0515), (.152, .0895)], .0234, "f_acero")
    bajo(o, "grafito", .028); arco(o, "f_acero", .003, z0=.007); empunar(o, w=.032, espina="f_jade", tapa="f_acero"); prisma(o, [(-.066, .05), (-.034, .047), (-.041, .031), (-.055, .026), (-.072, .038)], .022, "f_jade", .002); prisma(o, [(.014, .046), (.118, .046), (.118, .03), (.014, .03)], .052, "f_acero", .002)
    # camisa de agua acanalada, tapas de latón, llenado y purga
    N = 12; camisa(o, redondo(.0315, 16), [.158, .17], .006, "f_acero"); o.torno((0, 0, BORE), [(.012, .17), (.0305, .171), (.0325, .176), (.0325, .452), (.0305, .457), (.012, .458)], "f_jade", "y", 32, tapas=False)
    if not armas.LIVIANO: [o.tubo([(.0322 * math.cos(w), .198, BORE + .0322 * math.sin(w)), (.0322 * math.cos(w), .43, BORE + .0322 * math.sin(w))], .0026, "f_jade", 6) for w in (2 * math.pi * (i + .5) / 20 for i in range(20))]
    for y, L in ((.176, .015), (.436, .015)): anillo(o, y, L, .0352, "f_laton", .03, n=36)
    [anillo(o, y, .005, .0349, "f_acero", .03, n=36) for y in (.262, .352)]; nivel(o, .206, .334, BORE + .006, .0382, .0044, -1); volante(o, (-.0445, .386, BORE), .0125); o.cil((-.036, .386, BORE), .006, .01, "f_laton", "x", 8, b=.0008)
    o.cil((0, .4, BORE + .035), .0072, .012, "f_laton", "z", 6, b=.001); cano(o, .456, .5, .0112, .0106, "f_acero"); anillo(o, .458, .014, .0178, "f_laton", .01, n=8); o.torno((0, .478, BORE), [(.0106, 0), (.0136, .002), (.0136, .012), (.0112, .014), (.0112, .018), (.0172, .036), (.0178, .0395), (.0056, .0395), (.0056, .03)], "grafito", "y", 22, tapas=False); o.cil((0, .512, BORE), .0056, .001, "negro", "y", 12)
    # manguera al condensador y vuelta al cajón
    P = [(0, .432, .043), (.004, .428, .031), (.012, .406, .0245), (.014, .34, .0215), (.014, .262, .0215), (.013, .206, .0255), (.012, .176, .035), (.012, .162, .049)]; manguera(o, P, .0068, "f_manga", None); [o.tubo([P[3 + i], V(P[3 + i]) + [0, -.012, 0]], .0086, "f_laton", 12) for i in (0, 1)]
    patas(o, .41, .225, .036, .0265, .0255, "f_acero", "goma", .0046, "f_jade")
    # asa de caño y culata
    o.tubo([(-.022, .17, .097), (-.0335, .174, .114), (-.0365, .182, .1235), (-.0365, .256, .1235), (-.0335, .264, .114), (-.024, .268, .098)], .0042, "f_acero", 10); o.cil((-.0365, .219, .1235), .0082, .06, "f_manga", "y", 14, b=.0014); [o.cil((-.0365, .196 + i * .0115, .1235), .0088, .0025, "f_manga", "y", 14) for i in range(5)] if not armas.LIVIANO else None
    culata(o); guardas(o, "f_gris", "grafito", "f_laton", [(-.028, -.002), (.03, -.002), (.03, .0165), (.027, .0195), (-.025, .0195), (-.028, .0165)])


def bidon(o):
    """Munición en un bidón de chapa: cruz estampada, tapa a rosca y asa."""
    w = .082; cuerpo(o, [(-.052, -.02), (-.052, -.122), (-.045, -.129), (.045, -.129), (.052, -.122), (.052, -.036), (.036, -.0135), (-.045, -.0135)], w, "f_jade", ((1., .006), (.88, .0016), (.6, 0.)))
    for a, b in (((-.041, -.026), (.041, -.118)), ((-.041, -.118), (.041, -.03))): faja(o, [a, b], .0088, w / 2 - .0002, .0022, "f_jade", .0014)
    for s in (1, -1): marco(o, [(-.0455, -.0205), (-.0455, -.1225), (.0455, -.1225), (.0455, -.034), (.0325, -.0205)], .004, .0032, "f_jade", .001, s * w / 2); o.torno((s * (w / 2 + .001), 0, -.0735), [(.0165, 0), (.0165, s * .0018), (.0145, s * .0026), (.0004, s * .0026)], "f_gris", "x", 24, tapas=False)
    letras(o, "200", .0112, -.0775, w / 2 + .0042, .0082, "grabado"); letras(o, "200", -.0112, -.0775, w / 2 + .0042, .0082, "grabado", 1)
    prisma(o, [(-.03, -.018), (.034, -.018), (.03, .008), (-.026, .008)], .044, "grafito", .0014); o.cil((-.024, .0385, -.0165), .0082, .012, "f_laton", "z", 8, b=.001); o.tubo([(.022, -.04, -.014), (.022, -.04, -.0045), (.022, -.012, -.0045), (.022, -.012, -.014)], .0028, "f_acero", 8); balas(o, .004, 0, .008, 1)


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=monta), lmg=dict(cuerpo=lmg, cargador=bidon, monta=monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
