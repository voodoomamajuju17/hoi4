"""Reino Celeste (NAS): todo va en escalones, como un muro del Cusco. El fusil lleva un disco solar en el cajón, dos paneles sobre el guardamanos
y un caño de luz con anillos de turquesa; la ametralladora Amaru junta el sol con un collar de espejos y va cubierta de escamas."""
from fusiles import *
from fusiles_mats import NAS as MATS

NODOS = dict(rifle=dict(magazine=((0, .062, .05), 0), charging=((-.0225, .1, .0905), 0), bolt=((.0008, -.01, .0785), 0)),
             lmg=dict(magazine=((0, .062, .044), 0), charging=((-.0245, .044, .0885), 0), bolt=((.0008, -.012, .0765), 0)))


def escalones(o, y0, z0, dy, dz, n, sube=1):
    """Contorno en escalera desde (y0, z0)."""
    P = [(y0, z0)]
    for i in range(n): P += [(y0 + dy * i, z0 + sube * dz * (i + 1)), (y0 + dy * (i + 1), z0 + sube * dz * (i + 1))]
    return P


def chakana(o, y, z, r, x, m, centro=None, lados=(1, -1), e=.001):
    """Cruz escalonada."""
    k = r / 3; P = [(k, 3), (k, 2), (2, 2), (2, k), (3, k)]; q = [(1, 3), (1, 2), (2, 2), (2, 1), (3, 1), (3, -1), (2, -1), (2, -2), (1, -2), (1, -3), (-1, -3), (-1, -2), (-2, -2), (-2, -1), (-3, -1), (-3, 1), (-2, 1), (-2, 2), (-1, 2), (-1, 3)]
    placas(o, [(y + a * k, z + b * k) for a, b in q], x, e, m, .0003, lados)
    if centro:
        for s in lados: o.torno((s * (x + e), y, z), [(r * .36, 0), (r * .36, s * .0008), (r * .2, s * .0018), (.0004, s * .0022)], centro, "x", 14, tapas=False)


def disco(o, y, z, r, x, rayos=16, abre=(0., 2 * math.pi), largo=1.75, gema="f_gema"):
    """Disco solar con rayos rectos, uno largo y uno corto."""
    for s in (1, -1):
        o.torno((s * x, y, z), [(r, 0), (r, s * .0016), (r * .86, s * .0026), (r * .6, s * .0026), (r * .56, s * .0016)], "f_oro", "x", 30, tapas=False); o.torno((s * x, y, z), [(r * .56, s * .0012), (r * .5, s * .0036), (r * .3, s * .0054), (.0004, s * .006)], gema, "x", 22, tapas=False)
        for i in range(rayos if not armas.LIVIANO else 0):
            w = abre[0] + (abre[1] - abre[0]) * (i + .5) / rayos; L = r * (largo if i % 2 else 1 + (largo - 1) * .62); c, n = math.cos(w), math.sin(w); a, b = r * .13, r * .09
            placas(o, [(y + c * r * 1.04 - n * a, z + n * r * 1.04 + c * a), (y + c * r * 1.04 + n * a, z + n * r * 1.04 - c * a), (y + c * L + n * b, z + n * L - c * b), (y + c * L - n * b, z + n * L + c * b)], x, .0012, "f_oro", .0004, (s,))


def panel(o, y0, y1, s, a=(.0115, .1045), b=(.0275, .0885), n=5):
    """Panel solar inclinado sobre el guardamanos, de a = (x, z) arriba a b abajo, con su marco y la rejilla de las celdas."""
    A, B = V([s * a[0], a[1]]), V([s * b[0], b[1]]); d = B - A; L = np.linalg.norm(d); u = d / L; w = V([-u[1], u[0]]) * (1 if (V([-u[1], u[0]]) @ V([s, 1.])) > 0 else -1); C = (A + B) / 2; g = math.degrees(math.atan2(u[1], u[0]))
    o.mover(mat(rot("y", -g), (C[0], 0, C[1]))); k = 1 if (rot("y", -g) @ V([0, 0, 1.]))[::2] @ w > 0 else -1
    o.caja((0, (y0 + y1) / 2, 0), (L, y1 - y0, .0034), "f_oro", b=.0008); o.caja((0, (y0 + y1) / 2, k * .0014), (L - .0034, y1 - y0 - .0034, .0016), "f_solar")
    if not armas.LIVIANO: [o.caja((0, y0 + (y1 - y0) * i / n, k * .00225), (L - .0036, .0007, .0002), "f_malla") for i in range(1, n)]; [o.caja((q * L / 3, (y0 + y1) / 2, k * .00225), (.0006, y1 - y0 - .004, .0002), "f_malla") for q in (-.5, .5)]
    o.volver()


def tejido(o, y0, y1, a, b, z, e=3.4):
    """Faja tejida apretada alrededor de una pieza: base roja con dos listas."""
    piel(o, [(y0, 0, z, a, b), (y0 + .0015, 0, z, a + .0012, b + .0012), (y1 - .0015, 0, z, a + .0012, b + .0012), (y1, 0, z, a, b)], "f_tejido", 26, e, "y"); L = y1 - y0
    for f, m in ((.2, "f_crema"), (.8, "f_crema"), (.36, "f_turq"), (.64, "f_turq")): piel(o, [(y0 + L * f - L * .04, 0, z, a + .0014, b + .0014), (y0 + L * f + L * .04, 0, z, a + .0014, b + .0014)], m, 26, e, "y")


def culata(o):
    """Culata de barro cocido con el vientre en escalera y guarda de oro."""
    P = [(-.058, .0945), (-.058, .052)] + [(-.092, .052), (-.092, .038), (-.122, .038), (-.122, .024), (-.152, .024), (-.152, .01), (-.182, .01), (-.182, -.004), (-.212, -.004), (-.212, -.018), (-.246, -.018), (-.246, .0925), (-.238, .0965), (-.07, .0965)]
    cuerpo(o, P, .032, "f_barro", ((1., .0035), (.84, .001), (.55, 0.))); Q = [(-.066, .0605), (-.1005, .0605), (-.1005, .0465), (-.1305, .0465), (-.1305, .0325), (-.1605, .0325), (-.1605, .0185), (-.1905, .0185), (-.1905, .0045), (-.2205, .0045), (-.2205, -.0095), (-.24, -.0095)]
    [faja(o, [a, b], .0028, .0155, .0012, "f_oro", .0004) for a, b in zip(Q, Q[1:])]; chakana(o, -.2, .056, .0165, .0155, "f_oro", "f_gema"); faja(o, [(-.066, .0865), (-.24, .0865)], .0024, .0152, .0011, "f_oro", .0004)
    prisma(o, [(-.082, .0955), (-.226, .0955), (-.222, .1035), (-.09, .1035)], .0255, "f_tejido", .0036); [o.caja((0, y, .0995), (.0262, .005, .0086), "f_crema", b=.0014) for y in (-.108, -.2)]; suelas(o, -.246, -.018, .093, .034, .019, "goma", "f_oro")


def rifle(o):
    cuerpo(o, [(-.064, .0515), (-.064, .0905), (-.058, .0965), (.15, .0965), (.15, .0645), (.136, .0645), (.136, .0575), (.122, .0575), (.122, .0505), (-.03, .0505)], .042, "f_crema", ((1., .005), (.86, .0016), (.6, 0.))); riel(o, -.056, .15, base="f_oro")
    # guarda escalonada de turquesa y disco del sol
    placas(o, [(.146, .091), (.146, .0765), (.128, .0765), (.128, .0695), (.112, .0695), (.112, .0625), (.092, .0625), (.092, .0695), (.076, .0695), (.076, .091)], .0204, .001, "f_turq", .0005)
    disco(o, -.034, .0735, .0098, .0206, 14, (0, 2 * math.pi), 1.75); ventana(o, .0202, "grafito", -.002, .066, .0715, .0905); placas(o, [(-.002, .0725), (.062, .0725), (.062, .0892), (-.002, .0892)], .0204, .001, "f_barro", .0005, (-1,)); [chakana(o, .012 + i * .018, .0809, .0062, .0212, "f_oro", None, (-1,), .0007) for i in range(3)]
    faja(o, [(-.056, .0565), (.116, .0565)], .0022, .0206, .001, "f_oro", .0004)
    # base del acumulador en gradas, gatillo y empuñadura de cuero claro
    cuerpo(o, [(.014, .0525), (.11, .0525), (.11, .044), (.104, .044), (.104, .0355), (.02, .0355), (.02, .044), (.014, .044)], .038, "f_oro", ((1., .0014), (.84, 0.))); bajo(o, "grafito"); arco(o, "f_oro"); empunar(o, w=.03, m="f_barro", espina="f_crema", tapa="f_oro"); prisma(o, [(-.064, .054), (-.034, .05), (-.04, .032), (-.055, .027), (-.07, .038)], .021, "f_crema", .002)
    pasador(o, [(-.055, .0885), (.145, .0705)], .0204, "f_oro", .0024)
    # guardamanos: canoa de crema en gradas y dos paneles a dos aguas
    cuerpo(o, [(.146, .083), (.146, .049), (.31, .049), (.31, .0535), (.336, .0535), (.336, .058), (.36, .058), (.36, .083)], .044, "f_crema", ((1., .005), (.86, .0016), (.6, 0.))); prisma(o, [(.15, .08), (.366, .08), (.366, .1), (.15, .1035)], .018, "grafito", .002); [panel(o, .156, .262, s) for s in (1, -1)]; [panel(o, .266, .362, s) for s in (1, -1)]
    placas(o, [(.31, .0545), (.292, .0545), (.292, .0605), (.274, .0605), (.274, .0665), (.21, .0665), (.21, .0605), (.192, .0605), (.192, .0545), (.16, .0545), (.16, .075), (.31, .075)], .0214, .001, "f_turq", .0005); chakana(o, .242, .0708, .0085, .0222, "f_oro", "f_sol", e=.0008); tejido(o, .322, .344, .0222, .0142, .0695)
    # caño de luz: tubo de oro fino, tres anillos de turquesa y campana con lente
    cano(o, .355, .462, .0074, .0068, "f_oro"); [(anillo(o, y - .0045, .013, .0104, "f_oro", .005), anillo(o, y - .002, .008, .0122, "f_gema", .006)) for y in (.384, .409, .434)]; [o.tubo([(math.cos(w) * .0112, .372, BORE + math.sin(w) * .0112), (math.cos(w) * .0112, .452, BORE + math.sin(w) * .0112)], .0016, "f_oro", 6) for w in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4)]
    o.torno((0, .45, BORE), [(.007, 0), (.0118, .002), (.0118, .007), (.0092, .01), (.0102, .02), (.0142, .031), (.0146, .034), (.012, .034), (.0072, .024)], "f_oro", "y", 24, tapas=False); o.torno((0, .4745, BORE), [(.0076, 0), (.005, .0016), (.0004, .0022)], "f_sol", "y", 18, tapas=False)
    # tubo de carga bajo el caño
    linterna(o, 0, .3, .402, .0405, .0095, "f_crema", "f_oro", "f_gema"); prisma(o, [(.318, .041), (.338, .041), (.334, .055), (.322, .055)], .011, "f_oro", .001); culata(o)
    # visor de tubo turquesa con aro de oro
    y, z = .022, .142; S = ocho(.0202, .0202, .0118, z); mirilla(o, S, y - .023, y + .024, .0034, "f_turq", "f_oro", .009); pie_visor(o, "f_crema", "f_oro"); [placas(o, [(y - .0125, z - .006), (y + .0125, z - .006), (y + .0125, z + .006), (y - .0125, z + .006)], .02, .001, "f_crema", .0005)]; chakana(o, y, z, .0052, .0208, "f_oro", None, (1, -1), .0006); o.torno((0, y, z + .0198), [(.0062, 0), (.0062, .004), (.005, .0055), (.0005, .0055)], "f_oro", "z", 14, tapas=False)


def grada(o, k=1., ancho=.036):
    """Acumulador: pirámide escalonada cabeza abajo con la carga a la vista."""
    for i, (d, z0, z1) in enumerate(((.084, -.0035, -.034), (.07, -.034, -.062), (.056, -.062, -.09), (.042, -.09, -.114))):
        w = ancho - i * .0022; cuerpo(o, [(-d * k / 2, z0 * k), (-d * k / 2, z1 * k), (d * k / 2, z1 * k), (d * k / 2, z0 * k)], w, "f_crema" if i % 2 == 0 else "f_turq", ((1., .0016), (.86, 0.))); cuerpo(o, [(-d * k / 2 - .0014, z1 * k + .006), (-d * k / 2 - .0014, z1 * k), (d * k / 2 + .0014, z1 * k), (d * k / 2 + .0014, z1 * k + .006)], w + .0024, "f_oro", ((1., .0009), (.9, 0.)))
        placas(o, [(-d * k * .3, z0 * k - .0075), (d * k * .3, z0 * k - .0075), (d * k * .3, z0 * k - .0108), (-d * k * .3, z0 * k - .0108)], w / 2, .0006, "f_sol", .0002)
    prisma(o, [(-.036 * k, -.006), (.036 * k, -.006), (.034 * k, .004), (-.034 * k, .004)], ancho * .72, "grafito", .001); [o.caja((s * .006, 0, .004), (.004, .04 * k, .0035), "f_oro", b=.0006) for s in (1, -1)]


def rifle_cargador(o): grada(o, 1.)


def monta(o):
    o.caja((0, 0, 0), (.004, .02, .0065), "grafito", b=.0008); o.cil((-.0065, 0, 0), .0034, .012, "f_oro", "x", 10); o.torno((-.0125, 0, 0), [(.0035, 0), (.0072, -.0012), (.0072, -.0045), (.005, -.0062), (.0004, -.0072)], "f_gema", "x", 14, tapas=False)


def escamas(o, y0, y1, r, m="f_turq", m2="f_oro", n=12, paso=.0165):
    """Camisa de escamas: hileras corridas, cada una monta sobre la que sigue."""
    camisa(o, redondo(r - .0014, 16), [y0, y1], .003, "f_turq") ; k = int((y1 - y0) / paso)
    if armas.LIVIANO: return
    for i in range(k):
        y = y1 - paso * (i + 1)
        for j in range(n):
            w = 2 * math.pi * (j + (.5 if i % 2 else 0)) / n; c, s = math.cos(w), math.sin(w); h = math.pi * r / n * .96; q = lambda t, a, d: (c * (r + d) - s * a, t, BORE + s * (r + d) + c * a)
            o.malla([q(y - .001, -h, -.0005), q(y - .001, h, -.0005), q(y + paso * .72, h, .0012), q(y + paso * 1.12, 0, .0024), q(y + paso * .72, -h, .0012), q(y + paso * .72, h, -.0008), q(y + paso * 1.12, 0, -.0002), q(y + paso * .72, -h, -.0008)], [(0, 1, 2, 3, 4), (2, 5, 6, 3), (3, 6, 7, 4)], m2 if (i + j) % 7 == 0 else m)


def lmg(o):
    cuerpo(o, [(-.07, .05), (-.07, .0895), (-.063, .0965), (.166, .0965), (.166, .0605), (.152, .0605), (.152, .052), (.138, .052), (.138, .0435), (-.03, .0435)], .047, "f_crema", ((1., .0055), (.86, .0018), (.6, 0.))); riel(o, -.056, .147, base="f_oro")
    placas(o, [(.162, .091), (.162, .078), (.144, .078), (.144, .07), (.126, .07), (.126, .062), (.082, .062), (.082, .07), (.066, .07), (.066, .078), (.05, .078), (.05, .091)], .0228, .0011, "f_barro", .0006); [chakana(o, .104, .0785, .0098, .0239, "f_oro", "f_gema", (s,), .0009) for s in (1, -1)]; disco(o, -.034, .0705, .0112, .023, 14, (0, 2 * math.pi), 1.7)
    ventana(o, .0226, "grafito", -.004, .046, .0695, .0895); faja(o, [(-.06, .0495), (.132, .0495)], .0024, .023, .0011, "f_oro", .0004); bajo(o, "grafito", .028); arco(o, "f_oro"); empunar(o, w=.032, m="f_barro", espina="f_crema", tapa="f_oro"); prisma(o, [(-.066, .052), (-.034, .048), (-.041, .031), (-.055, .026), (-.072, .038)], .022, "f_crema", .002)
    cuerpo(o, [(.01, .046), (.114, .046), (.114, .036), (.106, .036), (.106, .028), (.018, .028), (.018, .036), (.01, .036)], .046, "f_oro", ((1., .0014), (.84, 0.)))
    # caño de serpiente: escamas, collar de espejos y campana
    camisa(o, redondo(.0305, 16), [.164, .178], .006, "f_oro"); escamas(o, .176, .326, .0262); anillo(o, .324, .008, .0296, "f_oro", .015)
    o.torno((0, .332, BORE), [(.014, 0), (.0285, .001), (.0335, .012), (.0325, .015), (.026, .006), (.014, .005)], "f_oro", "y", 32, tapas=False)
    for i in range(12 if not armas.LIVIANO else 6):
        w = 2 * math.pi * (i + .5) / (12 if not armas.LIVIANO else 6); c, s = math.cos(w), math.sin(w); q = lambda R, y, a: (c * R - s * a, y, BORE + s * R + c * a)
        cerrar(o, [q(.0265, .3385, -.0052), q(.0265, .3385, .0052), q(.0405, .355, .0068), q(.0425, .3585, 0), q(.0405, .355, -.0068)] + [q(.0258, .3405, -.0052), q(.0258, .3405, .0052), q(.0398, .357, .0068), q(.0418, .3605, 0), q(.0398, .357, -.0068)], [(0, 1, 2, 3, 4), (5, 6, 7, 8, 9)] + [(j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j) for j in range(5)], "f_oro")
        if not armas.LIVIANO: o.malla([q(.0282, .3418, -.0036), q(.0282, .3418, .0036), q(.0388, .3562, .0046), q(.0388, .3562, -.0046)], [(0, 1, 2, 3)], "f_sol"); o.malla([q(.0282, .3418, -.0036), q(.0282, .3418, .0036), q(.0388, .3562, .0046), q(.0388, .3562, -.0046)], [(3, 2, 1, 0)], "f_sol")
    cano(o, .335, .505, .0108, .0094, "f_oro"); [(anillo(o, y - .0055, .016, .0148, "f_oro", .008), anillo(o, y - .0025, .01, .0172, "f_gema", .009)) for y in (.386, .414, .442, .47)]; [o.tubo([(math.cos(w) * .0158, .374, BORE + math.sin(w) * .0158), (math.cos(w) * .0158, .492, BORE + math.sin(w) * .0158)], .002, "f_oro", 6) for w in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4)]
    o.torno((0, .488, BORE), [(.0094, 0), (.0166, .002), (.0166, .009), (.0125, .012), (.0138, .022), (.0188, .035), (.0192, .039), (.0162, .039), (.0092, .028)], "f_oro", "y", 26, tapas=False); o.torno((0, .5165, BORE), [(.0102, 0), (.0066, .002), (.0004, .0028)], "f_sol", "y", 20, tapas=False)
    # guardamanos en gradas y pies plegados
    cuerpo(o, [(.166, .0525), (.166, .0365), (.262, .0365), (.262, .0415), (.284, .0415), (.284, .0465), (.306, .0465), (.306, .0525)], .042, "f_barro", ((1., .003), (.86, .001), (.6, 0.))); faja(o, [(.172, .0485), (.3, .0485)], .0024, .0204, .0011, "f_oro", .0004); patas(o, .4, .312, .0415, .0375, .0225, "f_crema", "f_oro", .0042, "f_turq")
    # ala solar sobre la izquierda (hace de manija) y culata
    o.tubo([(-.024, .17, .094), (-.031, .174, .112), (-.034, .184, .1225), (-.034, .254, .1225), (-.031, .264, .112), (-.026, .268, .096)], .0036, "f_oro", 10); piel(o, [(.19, -.034, .1225, .0072, .0076), (.248, -.034, .1225, .0072, .0076)], "f_tejido", 14, 2.4, "y"); [piel(o, [(y, -.034, .1225, .0075, .0079), (y + .005, -.034, .1225, .0075, .0079)], m, 14, 2.4, "y") for y, m in ((.198, "f_crema"), (.206, "f_turq"), (.228, "f_turq"), (.236, "f_crema"))]
    culata(o); guardas(o, "f_turq", "f_oro", "f_oro", [(-.028, -.002), (.03, -.002), (.03, .0065), (.022, .0065), (.022, .013), (.014, .013), (.014, .0195), (-.012, .0195), (-.012, .013), (-.02, .013), (-.02, .0065), (-.028, .0065)])


def lmg_cargador(o): grada(o, 1.18, .058)


JUEGO = dict(rifle=dict(cuerpo=rifle, cargador=rifle_cargador, monta=monta), lmg=dict(cuerpo=lmg, cargador=lmg_cargador, monta=monta))


def poner(T): poner_en(T, JUEGO)
def al_hombro_(o, arma, suelto, **q): al_hombro(o, JUEGO[arma], NODOS[arma]["magazine"], suelto, **q)
