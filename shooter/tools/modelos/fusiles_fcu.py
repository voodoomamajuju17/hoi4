"""Unión (FCU): fusil Meridian M4 y ametralladora Contrato. No hay caño: dos rieles de cobre con la ranura abierta entre uno y otro.
El Meridian es un casco cerrado con la celda al ras de la culata; la Contrato deja las bobinas a la vista y carga un cilindro bajo los rieles."""
from fusiles import *
from fusiles_mats import FCU as MATS

NODOS = dict(rifle=dict(magazine=((0, -.166, .034), 0), charging=((-.0225, .122, .0905), 0), bolt=((.0008, -.088, .0765), 0)),
             lmg=dict(magazine=((0, .205, .032), 0), charging=((-.0235, .07, .084), 0), bolt=((.0008, -.014, .076), 0)))


def rieles(o, y0, y1, a, h, n, sep=.0062, cob="f_cobre", yugo="f_azul2"):
    """Dos barras de cobre, arriba y abajo de la ranura, con yugos que las aprietan y la luz adentro."""
    for s in (1, -1): prisma(o, [(y0, BORE + s * sep), (y1, BORE + s * sep), (y1 - .004, BORE + s * (sep + h)), (y0, BORE + s * (sep + h))], a * 2, cob, .0012); prisma(o, [(y0, BORE + s * (sep + h - .0015)), (y1 - .006, BORE + s * (sep + h - .0015)), (y1 - .014, BORE + s * (sep + h + .0036)), (y0, BORE + s * (sep + h + .0036))], a * 1.5, "f_plata", .001)
    o.caja((0, (y0 + y1) / 2 - .008, BORE), (.0032, y1 - y0 - .02, .0036), "f_cian")
    for i in range(n):
        y = y0 + (y1 - y0) * (i + .6) / (n + .1); w = .006
        for s in (1, -1): prisma(o, [(y - w, BORE - sep - h - .0045), (y + w, BORE - sep - h - .0045), (y + w * .6, BORE - sep + .001), (y + w * .6, BORE + sep - .001), (y + w, BORE + sep + h + .0045), (y - w, BORE + sep + h + .0045), (y - w * .6, BORE + sep - .001), (y - w * .6, BORE - sep + .001)], .0042, yugo, .0009, s * (a + .0008))


def visor(o, y=.022, z=.142):
    """Carcasa que nace del lomo y se abre hacia adelante, como una aleta."""
    S = [(.0195, z - .0145), (.0205, z + .006), (.0135, z + .0195), (-.0135, z + .0195), (-.0205, z + .006), (-.0195, z - .0145), (-.014, z - .0195), (.014, z - .0195)]
    mirilla(o, S, y - .02, y + .022, .0032, "f_azul", "f_plata", .013); [prisma(o, [(y + .033, z + .0035), (y + .02, z + .0085), (y - .03, z - .0085), (y - .05, RIEL + .004), (y - .036, RIEL + .003), (y - .016, z - .0155)], .0034, "f_plata", .001, s * .0214) for s in (1, -1)]
    prisma(o, [(y + .03, RIEL + .003), (y + .019, z - .017), (y - .019, z - .017), (y - .052, RIEL + .006), (y - .052, RIEL + .003)], .0245, "f_azul2", .0024); prisma(o, [(y + .031, RIEL - .004), (y + .031, RIEL + .0042), (y - .05, RIEL + .0042), (y - .05, RIEL - .004)], .0275, "grafito", .0014); placas(o, [(y - .012, z - .0215), (y + .012, z - .0215), (y + .0135, z - .0235), (y - .0135, z - .0235)], .0123, .0006, "f_cian", .0002)


def rifle(o):
    # casco de una pieza: lomo plano, vientre que sube y baja, puntal hasta la empuñadura
    cuerpo(o, [(.176, .06), (.18, .091), (.166, .0985), (-.2, .0985), (-.246, .0935), (-.256, .086), (-.256, -.006), (-.246, -.014), (-.128, .008), (-.112, .022), (-.1, .0445), (-.05, .05), (.044, .05), (.07, .0455), (.16, .0455)], .044, "f_azul", ((1., .0068), (.86, .002), (.6, 0.)))
    riel(o, -.07, .16, base="f_azul2")
    # nervio de plata que corre de la boca a la cantonera y se quiebra en la empuñadura
    faja(o, [(.176, .0625), (.09, .0625), (.064, .0575), (-.07, .0575), (-.108, .047), (-.136, .0225), (-.248, .0015)], [.0075, .0075, .0065, .0065, .0085, .0085, .0095], .021, .0024, "f_plata", .0009)
    faja(o, [(-.07, .0935), (-.2, .0935), (-.248, .087)], .0052, .02, .0022, "f_blanco", .0008); placas(o, [(-.116, .0855), (-.24, .0815), (-.24, .0355), (-.152, .0535), (-.124, .0665)], .0212, .0011, "f_azul2", .0007)
    # acumulador translúcido a lo largo del lomo
    for s in (1, -1): o.caja((s * .0218, -.182, .0705), (.0022, .072, .0095), "f_cian", b=.0008); marco(o, [(-.222, .0632), (-.142, .0632), (-.142, .0778), (-.222, .0778)], .0032, .0032, "grafito", .0007, s * .0224)
    ventana(o, .0214, "grafito", -.112, -.034, .0665, .0855); placas(o, [(-.02, .074), (.148, .074), (.156, .0825), (.15, .0855), (-.02, .0855)], .0212, .0012, "f_azul2", .0007); placas(o, [(-.008, .0772), (.09, .0772), (.09, .0793), (-.008, .0793)], .0222, .0005, "f_cian", .0002)
    letras(o, "M4", .146, .0765, .0226, .007, "grabado"); letras(o, "M4", .122, .0765, .0226, .007, "grabado", 1); letras(o, "4MM", -.176, .045, .0222, .0048, "grabado"); o.caja((-.0208, .1, .0905), (.0022, .075, .0062), "negro")
    # empuñadura unida al casco por un puntal (agujero para el pulgar)
    empunar(o, w=.03, espina="f_azul", tapa="f_plata"); prisma(o, [(-.052, -.0725), (-.034, -.0655), (-.082, -.01), (-.122, .012), (-.132, .0055), (-.098, -.018)], .0175, "f_azul", .003); prisma(o, [(-.07, .054), (-.032, .05), (-.04, .031), (-.055, .027), (-.075, .04)], .021, "f_azul2", .002)
    prisma(o, [(-.055, .053), (.055, .053), (.048, .04), (.03, .0355), (-.03, .034), (-.05, .04)], .027, "f_azul2", .0025); o.tubo([(0, .05, .044), (0, .044, .02), (0, .034, .0085), (0, .004, .006), (0, -.012, .012)], .0036, "f_plata", 8)
    # boca de la celda y cantonera
    prisma(o, [(-.206, .012), (-.126, .02), (-.126, .0095), (-.206, -.0025)], .038, "f_plata", .0018); suelas(o, -.256, -.012, .0925, .038, .02, "goma", "f_plata"); pasador(o, [(-.244, .072), (-.236, .0145)], .0214, "f_oro", .003)
    # rieles, con la quijada de abajo larga y la de arriba corta
    rieles(o, .17, .452, .0092, .0105, 7); cuerpo(o, [(.158, .0505), (.158, .036), (.17, .0315), (.35, .0365), (.385, .046), (.385, .0525)], .038, "f_azul", ((1., .005), (.86, .0016), (.6, 0.)))
    faja(o, [(.164, .0465), (.346, .0475), (.378, .0505)], .0038, .0182, .0016, "f_plata", .0007); [placas(o, [(y, .0365), (y + .026, .0372), (y + .028, .0412), (y + .002, .0405)], .0184, .001, "negro", .0002) for y in (.2, .238, .276, .314)]
    cuerpo(o, [(.16, .0985), (.158, .0995), (.158, .106), (.17, .1055), (.27, .1025), (.3, .0975), (.3, .096)], .03, "f_azul", ((1., .0028), (.8, 0.))); faja(o, [(.166, .1005), (.29, .0985)], .0024, .0152, .0008, "f_cian", .0002)
    # boca: marco de cobre cuadrado, abierto a los costados
    marco(o, [(.446, .0515), (.474, .0515), (.48, .0575), (.48, .0925), (.474, .0985), (.446, .0985)], .0068, .0265, "f_cobre", .0022); [o.caja((0, .463, BORE + s * .0125), (.021, .026, .0085), "grafito", b=.0014) for s in (1, -1)]; visor(o)


def rifle_cargador(o):
    """Celda: ladrillo de plata y azul con la carga a la vista."""
    cuerpo(o, [(-.031, .012), (.031, .02), (.031, -.046), (.026, -.052), (-.026, -.058), (-.031, -.053)], .0315, "f_azul2", ((1., .003), (.84, 0.))); cuerpo(o, [(-.034, -.0405), (.034, -.032), (.034, -.05), (.029, -.0555), (-.029, -.0625), (-.034, -.058)], .0345, "f_plata", ((1., .003), (.84, 0.)))
    placas(o, [(-.022, -.0285), (.022, -.023), (.022, -.0165), (-.022, -.022)], .0157, .0008, "f_cian", .0002); o.caja((0, 0, .02), (.016, .034, .006), "f_cobre", b=.001)


def monta(o):
    prisma(o, [(-.013, -.0032), (.013, -.0032), (.013, .0032), (-.013, .0032)], .004, "grafito", .0007); prisma(o, [(-.012, -.0045), (.006, -.0045), (.014, 0), (.006, .0045), (-.012, .0045)], .0145, "f_plata", .0014, -.0085)


def lmg(o):
    # cajón alto y corto entre dos acumuladores
    cuerpo(o, [(-.07, .049), (-.074, .088), (-.066, .0965), (.15, .0965), (.16, .088), (.16, .053), (.145, .0445), (-.04, .0445)], .046, "f_azul", ((1., .0065), (.86, .002), (.6, 0.))); riel(o, -.056, .147, base="f_azul2")
    faja(o, [(.158, .0565), (.1, .0565), (.082, .0665), (-.03, .0665), (-.05, .0565), (-.07, .0565)], .0068, .022, .0022, "f_plata", .0009); placas(o, [(-.012, .073), (.07, .073), (.07, .0895), (-.004, .0895)], .0222, .0012, "f_azul2", .0007, (-1,))
    ventana(o, .0224, "grafito", -.004, .062, .0715, .0895); placas(o, [(.002, .0768), (.05, .0768), (.05, .079), (.002, .079)], .0234, .0005, "f_cian", .0002, (-1,)); letras(o, "4MM", .152, .0745, .0232, .0062, "grabado"); letras(o, "4MM", .082, .0745, .0232, .0062, "grabado", 1); o.caja((-.0224, .064, .084), (.0022, .066, .0065), "negro")
    bajo(o, "f_azul2", .028); arco(o, "f_plata", .0036); empunar(o, w=.032, espina="f_azul", tapa="f_plata"); prisma(o, [(-.066, .052), (-.034, .048), (-.041, .031), (-.055, .026), (-.072, .038)], .022, "f_azul2", .002)
    # rieles largos dentro de nueve bobinas de cobre
    rieles(o, .158, .5, .0098, .0105, 0)
    for i in range(9):
        y = .196 + i * .031; anillo(o, y - .0065, .013, .0268, "f_cobre", .0225, n=32); [anillo(o, y - .0085 + j * .0145, .0025, .0282, "f_azul2", .0215, n=32) for j in (0, 1)]
    for s in (1, -1):
        for z in (BORE + .0215, BORE - .0215): o.tubo([(s * .0215, .155, z), (s * .0215, .478, z)], .0034, "f_plata", 8)
    camisa(o, ocho(.0292, .0298, .0125), [.156, .176], .006, "f_blanco"); camisa(o, ocho(.0292, .0298, .0125), [.46, .478], .006, "f_blanco"); placas(o, [(.464, .0665), (.474, .0665), (.474, .0835), (.464, .0835)], .0292, .0006, "f_cian", .0002)
    marco(o, [(.484, .0495), (.516, .0495), (.523, .0565), (.523, .0935), (.516, .1005), (.484, .1005)], .0074, .03, "f_cobre", .0024); [o.caja((0, .5025, BORE + s * .0138), (.024, .034, .0095), "grafito", b=.0014) for s in (1, -1)]
    # cuna del cilindro: quilla con dos aros abiertos
    prisma(o, [(.158, .0525), (.33, .0525), (.33, .0475), (.158, .046)], .022, "f_azul2", .0014); prisma(o, [(.318, .052), (.336, .052), (.342, .02), (.332, .004), (.322, .012)], .024, "f_plata", .0024); patas(o, .43, .345, .0375, .0365, .023, "f_azul2", "goma", .0044, "f_plata")
    # aleta para llevarla
    faja(o, [(.166, .1), (.178, .1245), (.246, .1245), (.262, .1)], .0065, .0285, .0052, "f_plata", .0012, (-1,)); prisma(o, [(.18, .1175), (.18, .131), (.244, .131), (.244, .1175)], .014, "goma", .003, -.031); prisma(o, [(.16, .1), (.27, .1), (.27, .1055), (.16, .1055)], .009, "f_azul2", .001, -.0245)
    # culata: caja de capacitores con dos cilindros por lado
    cuerpo(o, [(-.07, .091), (-.07, .056), (-.104, .046), (-.12, .026), (-.246, .003), (-.256, .01), (-.256, .088), (-.246, .0965), (-.08, .0965)], .03, "f_azul", ((1., .005), (.84, .0014), (.55, 0.)))
    for s in (1, -1):
        for z in (.0755, .0525): y0 = -.108 if z > .06 else -.13; o.torno((s * .0162, y0, z), [(.0035, 0), (.009, -.002), (.009, -.012), (.0076, -.0135), (.0076, -.0805), (.009, -.082), (.009, -.092), (.0035, -.094)], "f_plata", "y", 18, tapas=False); o.cil((s * .0162, y0 - .047, z), .0082, .05, "f_cian" if z > .06 else "f_cobre", "y", 18)
    prisma(o, [(-.09, .095), (-.225, .095), (-.22, .1035), (-.1, .1035)], .0255, "goma", .003); suelas(o, -.256, .0, .0955, .036, .021, "goma", "f_plata"); pasador(o, [(-.084, .064), (-.248, .05)], .0152, "f_oro", .003)
    guardas(o, "f_azul", "grafito", "f_plata", [(-.034, -.012), (.026, -.002), (.032, .008), (.016, .0195), (-.006, .0195), (-.026, .006)])


def cilindro(o):
    """Cargador helicoidal: tubo largo con nervio en espiral y culote de plata."""
    o.mover(mat(None, (0, -.1, 0))); z = -.0255; o.cil((0, .1, z), .0232, .2, "f_azul2", "y", 32); [anillo(o, y, L, r, m, .018, z) for y, L, r, m in ((-.006, .022, .0262, "f_plata"), (.186, .018, .0262, "f_plata"), (.076, .008, .0246, "f_plata"), (.13, .008, .0246, "f_plata"))]
    if not armas.LIVIANO: [o.tubo([(.0234 * math.cos(w + j * math.pi), .02 + .16 * t, z + .0234 * math.sin(w + j * math.pi)) for t in np.linspace(0, 1, 49) for w in (t * 5.5 * math.pi,)], .0017, "f_azul", 5) for j in (0, 1)]
    o.torno((0, .204, z), [(.024, 0), (.02, .005), (.012, .007), (.0005, .007)], "f_blanco", "y", 28, tapas=False); o.torno((0, -.006, z), [(.024, 0), (.018, -.004), (.0005, -.004)], "f_blanco", "y", 28, tapas=False)
    prisma(o, [(-.028, -.012), (.036, -.012), (.032, .016), (-.024, .016)], .024, "grafito", .002); [o.caja((s * .0236, .1, z), (.0022, .012, .012), "f_cian", b=.0006) for s in (1, -1)]; o.volver()


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=monta), lmg=dict(cuerpo=lmg, cargador=cilindro, monta=monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
