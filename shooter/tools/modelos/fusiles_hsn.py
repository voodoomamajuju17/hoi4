"""Alta Mar (HSN): fusil Bitácora y ametralladora Resaca. Armado con lo que hay a bordo: cajón de tubo con abrazaderas de bronce, culata de teca
con cabo adujado y un cargador que es un contenedor en chico. La Resaca traga de dos botellas de buceo."""
from fusiles import *
from fusiles_mats import HSN as MATS

NODOS = dict(rifle=dict(magazine=((0, .064, .05), 0), charging=((-.0245, .07, .076), 0), bolt=((.0008, -.01, .0765), 0)),
             lmg=dict(magazine=((0, .064, .04), 0), charging=((-.0275, .112, .0755), 0), bolt=((.0008, -.014, .0755), 0)))


def tubo(o, y0, y1, r, m, z=BORE, n=28, lab=.002, r0=.004):
    o.torno((0, 0, z), [(r0, y0), (r - lab, y0), (r, y0 + lab), (r, y1 - lab), (r - lab, y1), (r0, y1)], m, "y", n, tapas=False)


def abrazadera(o, y, r, L=.009, z=BORE, m="f_laton", lado=-1):
    """Zuncho con orejas y bulón."""
    anillo(o, y, L, r + .0018, m, r * .8, z, n=32); o.caja((lado * (r + .0035), y + L / 2, z - r * .45), (.007, L * .9, .0085), m, b=.001); o.cil((lado * (r + .0035), y + L / 2, z - r * .45), L * .24, .0125, "acero", "z", 6, b=.0004)


def rosa(o, y, z, r, x):
    """Rosa de los vientos embutida: disco de bronce y estrella de ocho puntas."""
    for s in (1, -1):
        o.torno((s * x, y, z), [(r, 0), (r, s * .0012), (r * .88, s * .0018), (r * .84, s * .0009), (.0004, s * .0009)], "f_laton", "x", 30, tapas=False)
        if not armas.LIVIANO: [placas(o, [(y + math.cos(w - .4) * r * .17, z + math.sin(w - .4) * r * .17), (y + math.cos(w + .4) * r * .17, z + math.sin(w + .4) * r * .17), (y + math.cos(w) * r * L, z + math.sin(w) * r * L)], x + .0009, .0009, m, .0002, (s,)) for w, L, m in [(math.pi / 2 * k + math.pi / 4, .52, "f_blanca") for k in range(4)] + [(math.pi / 2 * k, .8, "f_mar") for k in range(4)]]


def ancla(o, y, z, h, x, m="f_laton", lados=(1, -1)):
    for s in lados:
        X = s * x; o.tubo([(X, y, z + h * .36), (X, y, z - h * .46)], h * .06, m, 6); o.tubo([(X, y - h * .24, z + h * .22), (X, y + h * .24, z + h * .22)], h * .05, m, 6); tor(o, (X, y, z + h * .46), h * .1, h * .04, m, "x", 12, 5); o.tubo([(X, y + math.sin(w) * h * .4, z - h * .08 - math.cos(w) * h * .4) for w in np.linspace(-1.25, 1.25, 9)], h * .055, m, 6)


def culata(o):
    """Teca maciza a la inglesa, con cabo adujado y cantonera de bronce."""
    tubo(o, -.088, -.056, .0168, "f_laton", .0745, 24)
    piel(o, [(-.074, 0, .073, .0165, .02), (-.092, 0, .069, .0158, .0195), (-.122, 0, .0585, .0162, .0265), (-.165, 0, .0475, .0178, .037), (-.21, 0, .041, .0185, .0445), (-.24, 0, .0375, .0185, .0478)], "f_teca", 26, 2.9, "y")
    vueltas(o, [(-.126, .0575, .0172, .0282), (-.172, .0465, .0186, .0392)], "f_cabo", 10, .0025, .0, 2.9, 20); piel(o, [(-.234, 0, .0382, .0192, .0472), (-.236, 0, .038, .0198, .0482), (-.248, 0, .0365, .0198, .049), (-.25, 0, .0362, .019, .048)], "f_laton", 28, 3., "y"); piel(o, [(-.249, 0, .0363, .0186, .0474), (-.262, 0, .0348, .0184, .047), (-.265, 0, .0344, .016, .044)], "goma", 26, 3., "y")
    rosa(o, -.207, .0425, .0142, .0182); tor(o, (0, -.218, -.0085), .0068, .0016, "f_laton", "x", 16, 6)


def rifle(o):
    # cajón de tubo, forro azul abajo y tapa plana con el riel
    tubo(o, -.062, .162, .0222, "f_blanca"); cuerpo(o, [(-.058, .0445), (-.058, .0655), (.156, .0655), (.156, .05), (.14, .0445)], .044, "f_mar", ((1., .0045), (.86, .0014), (.6, 0.))); prisma(o, [(-.054, .09), (.152, .09), (.152, .0975), (-.054, .0975)], .022, "f_mar", .0014); riel(o, -.05, .15)
    [abrazadera(o, y, .0222) for y in (-.056, .082, .148)]; ventana(o, .0214, "grafito", -.002, .066, .0675, .0855); o.caja((-.0216, .04, .076), (.0022, .076, .0075), "negro"); ancla(o, .118, .0745, .021, .0226)
    faja(o, [(-.054, .062), (.15, .062)], .0026, .0216, .0011, "f_laton", .0004); letras(o, "ALTA MAR", .062, .0515, .0226, .0052, "grabado"); letras(o, "H-12", -.044, .0515, .0226, .0052, "grabado", 1); pasador(o, [(-.046, .054), (.148, .056)], .0216, "f_laton", .0028)
    prisma(o, [(.024, .05), (.104, .05), (.104, .0345), (.024, .0345)], .04, "f_mar", .0018); prisma(o, [(.0205, .0285), (.1075, .0285), (.1075, .0365), (.0205, .0365)], .0435, "f_laton", .0014)
    bajo(o, "grafito"); arco(o, "f_laton", .0032); empunar(o, w=.03, m="f_teca", espina="f_mar", tapa="f_laton", grabado=False); prisma(o, [(-.06, .052), (-.034, .048), (-.041, .031), (-.055, .026), (-.068, .038)], .021, "f_mar", .002)
    # guardamanos: caña de teca y arriba el tubo de presión, unidos por zunchos dobles
    piel(o, [(.158, 0, .0665, .0212, .0212), (.166, 0, .0665, .0226, .0226), (.3, 0, .068, .0212, .0205), (.336, 0, .07, .0176, .0165), (.342, 0, .0705, .0155, .0145)], "f_teca", 26, 2.6, "y"); tubo(o, .154, .352, .0092, "f_blanca", .0962, 18, .003)
    for y, w, r in ((.17, .0236, .0224), (.316, .0208, .0185)): anillo(o, y, .009, .0112, "f_laton", .008, .0962, n=22); piel(o, [(y, 0, .0668, w - .0008, r + .0004), (y + .0012, 0, .0668, w, r + .0012), (y + .0078, 0, .0668, w, r + .0012), (y + .009, 0, .0668, w - .0008, r + .0004)], "f_laton", 26, 2.6, "y")
    vueltas(o, [(.206, .0672, .0225, .0222), (.29, .0682, .0216, .0207)], "f_cabo", 17, .0024, 0., 2.6, 20)
    # caño con bandas de señal, muñón del tubo de presión y boca de bocina corta
    cano(o, .34, .452, .0096, .0088, "acero"); prisma(o, [(.346, .0655), (.364, .0655), (.364, .1), (.352, .1055), (.346, .1055)], .018, "f_laton", .002); [anillo(o, y, .012, .0124, m, .008) for y, m in ((.372, "f_mar"), (.385, "f_blanca"), (.398, "f_mar"), (.411, "f_blanca"))]; prisma(o, [(.4, .085), (.41, .085), (.408, .0985), (.402, .0985)], .004, "f_laton", .0008)
    o.torno((0, .446, BORE), [(.0088, 0), (.0112, .001), (.0112, .008), (.0096, .0105), (.0108, .02), (.0138, .029), (.0142, .0318), (.0125, .0318), (.0062, .0225), (.0046, .02)], "f_laton", "y", 24, tapas=False); o.cil((0, .465, BORE), .0048, .001, "negro", "y", 12)
    # arpeo: gancho plegado bajo el caño
    o.tubo([(0, .344, .0545), (0, .44, .0555)], .0034, "acero", 8); [o.tubo([(0, .438, .0555), (math.cos(w) * .008, .446, .0555 + math.sin(w) * .008), (math.cos(w) * .0125, .438, .0555 + math.sin(w) * .0125), (math.cos(w) * .0125, .428, .0555 + math.sin(w) * .0125)], .0019, "acero", 6) for w in (-.5, 3.64, 4.71)]; culata(o)
    # visor de ojo de buey: aro grande de bronce con cuatro bulones
    y, z = .022, .142; camisa(o, redondo(.0202, 20, z), [y - .024, y + .022], .0032, "f_blanca"); camisa(o, redondo(.0232, 20, z), [y + .016, y + .0265], .0058, "f_laton"); camisa(o, redondo(.0216, 20, z), [y - .027, y - .019], .0042, "f_laton"); [o.cil((math.cos(w) * .0206, y + .0268, z + math.sin(w) * .0206), .0019, .0022, "acero", "y", 6) for w in (2 * math.pi * (i + .5) / 6 for i in range(6))]
    pie_visor(o, "f_mar", "grafito", w=.022); pasador(o, [(y + .02, RIEL), (y - .02, RIEL)], .0142, "f_laton", .003)


def contenedor(o, y0, y1, z0, z1, w, m, n=8):
    """Contenedor de carga en chico: chapa acanalada, esquineros y largueros."""
    prisma(o, [(y0 + .002, z0 + .002), (y1 - .002, z0 + .002), (y1 - .002, z1 - .002), (y0 + .002, z1 - .002)], w - .004, m, .0008); d = (y1 - y0 - .012) / n
    if not armas.LIVIANO: [placas(o, [(y0 + .006 + d * (i + .14), z0 + .0055), (y0 + .006 + d * (i + .66), z0 + .0055), (y0 + .006 + d * (i + .66), z1 - .0055), (y0 + .006 + d * (i + .14), z1 - .0055)], w / 2 - .0021, .0018, m, .0009) for i in range(n)]
    for z in (z0, z1 - .0048): prisma(o, [(y0 + .001, z), (y1 - .001, z), (y1 - .001, z + .0048), (y0 + .001, z + .0048)], w, m, .0007)
    for y in (y0, y1 - .0055):
        for z in (z0 - .0006, z1 - .0074): o.caja((0, y + .00275, z + .004), (w + .0018, .0066, .008), "acero", b=.0008)
        o.caja((0, y + .00275, (z0 + z1) / 2), (w, .0048, z1 - z0 - .01), m, b=.0006)


def rifle_cargador(o):
    contenedor(o, -.036, .036, -.143, -.012, .0325, "f_naranja", 6); prisma(o, [(-.03, -.013), (.03, -.013), (.028, .004), (-.028, .004)], .0262, "grafito", .001); placas(o, [(-.018, -.068), (.018, -.068), (.018, -.088), (-.018, -.088)], .0166, .0008, "f_blanca", .0003); balas(o, 0, 0, .006, 1)
    letras(o, "30", .0098, -.0835, .0178, .0105, "negro"); letras(o, "30", -.0098, -.0835, .0178, .0105, "negro", 1); [o.tubo([(s * .009, .0378, -.13), (s * .009, .0378, -.024)], .0014, "acero", 6) for s in (1, -1)]


def monta(o):
    """Tirador de argolla."""
    o.caja((.001, 0, 0), (.004, .018, .0064), "grafito", b=.0008); o.cil((-.0045, 0, 0), .0028, .01, "f_laton", "x", 10); tor(o, (-.0095, 0, -.0085), .0082, .0019, "f_laton", "x", 18, 7)


def lmg(o):
    tubo(o, -.068, .17, .0245, "f_mar", .0735); cuerpo(o, [(-.064, .038), (-.064, .0635), (.164, .0635), (.164, .044), (.15, .038)], .048, "f_blanca", ((1., .0045), (.86, .0014), (.6, 0.))); prisma(o, [(-.06, .09), (.158, .09), (.158, .0975), (-.06, .0975)], .024, "f_mar", .0014); riel(o, -.056, .15)
    [abrazadera(o, y, .0245, .01, .0735) for y in (-.062, .156)]; ventana(o, .0234, "grafito", -.004, .062, .067, .0855); o.caja((-.0238, .084, .0755), (.0022, .08, .0078), "negro"); faja(o, [(-.06, .06), (.156, .06)], .0028, .0236, .0012, "f_laton", .0004); ancla(o, .004, .0755, .023, .0248, lados=(-1,)); ancla(o, .108, .0755, .023, .0248, lados=(1,))
    letras(o, "ALTA MAR", .15, .0465, .0246, .0072, "negro"); letras(o, "ALTA MAR", .096, .0465, .0246, .0072, "negro", 1); pasador(o, [(-.052, .05)], .0236, "f_laton", .0032)
    bajo(o, "grafito", .028); arco(o, "f_laton", .0032); empunar(o, w=.032, m="f_teca", espina="f_mar", tapa="f_laton", grabado=False); prisma(o, [(-.064, .05), (-.034, .046), (-.041, .031), (-.055, .026), (-.07, .038)], .022, "f_mar", .002); prisma(o, [(.02, .042), (.108, .042), (.102, .0285), (.026, .0285)], .056, "grafito", .002)
    # camisa calada de ojos de buey, dos tubos de presión y chimenea
    camisa(o, redondo(.0285, 16), [.166, .18], .006, "f_laton"); camisa(o, redondo(.0268, 8, k=1., f=.5), [.178, .404], .003, "f_blanca", {i: ([(.192 + j * .034, .212 + j * .034) for j in range(6)], .2, .8) for i in range(8)}); aletas(o, .178, .4, .0118, .0158, paso=.0085)
    [anillo(o, y, .008, .0292, m, .024) for y, m in ((.218, "f_mar"), (.32, "f_mar"), (.4, "f_laton"))]
    for s in (1, -1): o.tubo([(s * .0232, .166, .0455), (s * .0232, .4, .0455), (s * .019, .418, .055), (s * .0125, .43, .068)], .0066, "f_naranja", 12); [o.tubo([(s * .0232, y, .0455), (s * .0232, y + .009, .0455)], .0082, "f_laton", 12) for y in (.176, .27, .372)]
    cano(o, .404, .488, .0114, .0108, "acero"); anillo(o, .424, .014, .0172, "f_laton", .01, n=6); o.torno((0, .47, BORE), [(.0108, 0), (.0138, .002), (.0138, .012), (.0116, .0155), (.0138, .029), (.0188, .0425), (.0194, .0465), (.0168, .0465), (.0078, .033), (.0056, .03)], "f_laton", "y", 26, tapas=False); o.cil((0, .4985, BORE), .0058, .001, "negro", "y", 12)
    patas(o, .4, .24, .0345, .0275, .0215, "acero", "goma", .0044, "f_mar")
    # asa de cabo trenzado
    o.tubo([(-.02, .17, .098), (-.032, .174, .115), (-.036, .184, .1235), (-.036, .256, .1235), (-.032, .266, .115), (-.02, .27, .1)], .0044, "f_laton", 10); o.mover(mat(None, (-.036, 0, 0))); vueltas(o, [(.19, .1235, .006, .0062), (.25, .1235, .006, .0062)], "f_cabo", 14, .0024, .0, 2.1, 14); o.volver(); prisma(o, [(.262, .093), (.284, .093), (.278, .1015), (.266, .1015)], .012, "f_laton", .001, -.0165)
    culata(o); guardas(o, "f_blanca", "grafito", "f_laton", [(.029 * math.cos(w), .0195 * math.sin(w) ** .8) for w in np.linspace(.05, math.pi - .05, 11)])


def botellas(o):
    """Dos botellas de buceo lado a lado, con su yugo, válvulas y zunchos."""
    r = .0262
    for s in (1, -1):
        o.torno((s * .0272, 0, 0), [(.0005, -.1545), (.016, -.153), (r - .0012, -.146), (r, -.139), (r, -.05), (r - .003, -.039), (.0165, -.029), (.0085, -.0245), (.0085, -.0195), (.0005, -.0195)], "f_naranja", "z", 28, tapas=False)
        o.torno((s * .0272, 0, 0), [(r - .004, -.1575), (r + .0012, -.1575), (r + .002, -.155), (r + .002, -.141), (r + .0004, -.1385), (r - .002, -.1385)], "goma", "z", 28, tapas=False); [o.torno((s * .0272, 0, z), [(r - .002, 0), (r + .0014, .0006), (r + .0014, .0064), (r - .002, .007)], "acero", "z", 28, tapas=False) for z in (-.071, -.118)]
        o.torno((s * .0272, 0, -.093), [(r, 0), (r + .0005, .0003), (r + .0005, .0085), (r, .0088)], "f_blanca", "z", 28, tapas=False); o.cil((s * .0272, 0, -.0185), .0078, .012, "f_laton", "z", 8, b=.001); o.cil((s * .0405, 0, -.0165), .0062, .011, "f_laton", "x", 8, b=.001)
    [o.caja((0, 0, z + .0035), (.014, .016, .0085), "acero", b=.001) for z in (-.071, -.118)]; o.cil((0, 0, -.0165), .0058, .05, "f_laton", "x", 12); prisma(o, [(-.032, -.016), (.032, -.016), (.03, .006), (-.03, .006)], .046, "grafito", .0016)
    for s in (1, -1): o.torno((s * .0232, .029, -.0085), [(.0072, -.002), (.0078, 0), (.0078, .004), (.006, .004), (.006, .0028)], "f_laton", "y", 18, tapas=False) if not armas.LIVIANO else None; o.torno((s * .0232, .029, -.0085), [(.0062, .0026), (.0004, .0026)], "f_vidrio", "y", 16, tapas=False) if not armas.LIVIANO else None


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=monta), lmg=dict(cuerpo=lmg, cargador=botellas, monta=monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
