"""Armas y brazos en primera persona de la FCU: carcasas lisas de cerámica con la doble franja azul, dos rieles por caño, bobinas de cobre
y testigos turquesa. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `bronce`… son los nombres que usan las piezas
compartidas, vestidos con los colores de la Unión."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from fcu_contratistas import MATS as M0, sello, numero
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, octo, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["ceramica"].update(pan=1.9, cm=.5, g=.6, c=(188, 194, 200), c2=(174, 181, 189)); MATS["azul"].update(pan=1.6, cm=.5, r=.4); MATS["grafito"].update(g=.3, r=.5); MATS["cobre"].update(r=.36)
MATS.update(verde=MATS["ceramica"], verde2=MATS["azul2"], bronce=dict(MATS["plata"], c=(136, 143, 153), r=.34), savia=MATS["brasa"], corteza=MATS["goma"], laurel=dict(MATS["sello"]), tela=dict(MATS["tela"], cm=.5))
E = 4.2          # cuánto de cuadradas son las carcasas


def franja(o, S, y0, y1, a=26, w=5., sep=8.):
    """La doble franja a lo largo de la carcasa, de los dos lados."""
    Y = np.linspace(y0, y1, 7)
    for c in (a, 180 - a):
        for k in (1, -1): b = c + k * sep / 2; cascara(o, [(y, *seccion(S, y)) for y in Y], "azul", b - w / 2, b + w / 2, .0007, 3, E, "y", .0002)


def seccion(S, y): return tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 5))


def junta(o, S, y, m="bronce", L=.004, g=.0008): cascara(o, [(y - L / 2, *seccion(S, y - L / 2)), (y + L / 2, *seccion(S, y + L / 2))], m, 0, 359.9, g, 30, E, "y", .0003)


def testigos(o, S, y0, y1, n, a=-8):
    for g in (a, 180 - a):
        for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; p = en_piel(S, y, g, .0002, E); o.caja(p, (.0016, (y1 - y0) * .55 / n, .0052), "brasa", b=.0005)


def ventila(o, S, y0, y1, n, a=-30):
    for g in (a, 180 - a):
        for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; p = en_piel(S, y, g, -.0004, E); o.caja(p, (.0036, (y1 - y0) * .5 / n, .0075), "negro", b=.0008)


def riel_doble(o, y0, y1, z, r, n, carga=.62):
    """El caño: dos guías con las bobinas alrededor y la boca partida, que queda encendida."""
    for s in (1, -1): o.caja((0, (y0 + y1) / 2, z + s * r * .86), (r * 1.25, y1 - y0, r * .72), "acero", b=r * .14)
    o.cil((0, (y0 + y1) / 2, z), r * .32, y1 - y0 - .012, "negro", "y", 12); L = (y1 - y0) * carga
    for i in range(n): o.torno((0, y0 + .006 + L * (i + .5) / n, z), [(r * .9, -L / n * .36), (r * 1.62, -L / n * .3), (r * 1.7, 0), (r * 1.62, L / n * .3), (r * .9, L / n * .36)], "cobre", "y", 22)
    for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); o.tubo([(c * r * 1.72, y0, z + s * r * 1.72), (c * r * 1.72, y0 + L + .008, z + s * r * 1.72)], r * .2, "bronce", 6)
    octo(o, [(y0 + L + .002, z, r * 1.5, r * 1.75), (y0 + L + .006, z, r * 1.7, r * 1.95), (y0 + L + .016, z, r * 1.7, r * 1.95), (y0 + L + .02, z, r * 1.5, r * 1.75)], "grafito", .22)
    octo(o, [(y1 - .03, z, r * 1.2, r * 1.6), (y1 - .026, z, r * 1.4, r * 1.85), (y1 - .004, z, r * 1.4, r * 1.85), (y1, z, r * 1.2, r * 1.65)], "grafito", .22)
    for s in (1, -1): o.caja((s * r * 1.36, y1 - .015, z), (r * .3, .014, r * .7), "negro", b=.0006)
    o.caja((0, y1 + .0002, z), (r * .75, .0016, r * .9), "brasa", b=.0004)


def culata(o, z=0.):
    """Culata hueca de una pieza, con el cable de datos a la vista."""
    X = [(-.06, .092 + z), (-.06, .052 + z), (-.095, .043 + z), (-.18, .006 + z), (-.24, -.014 + z), (-.24, .082 + z), (-.222, .092 + z)]
    marco(o, X, .0165, .027, "verde", .0042); marco(o, [(-.08, .074 + z), (-.078, .0615 + z), (-.102, .0565 + z), (-.18, .024 + z), (-.222, .008 + z), (-.222, .074 + z)], .003, .0292, "bronce", .0012)
    o.cil((0, -.15, .08 + z), .0085, .18, "grafito", "y", 16); o.tubo([(0, -.075, .066 + z), (0, -.12, .053 + z), (0, -.17, .034 + z), (0, -.226, .022 + z)], .0042, "cobre", 8)
    for s in (1, -1): o.caja((s * .0138, -.15, .0838 + z), (.0012, .14, .0036), "azul", b=.0004); o.caja((s * .0138, -.15, .0893 + z), (.0012, .14, .0026), "azul", b=.0004)
    prisma(o, [(-.09, .088 + z), (-.21, .088 + z), (-.205, .1 + z), (-.1, .1 + z)], .0235, "goma", .0045)
    piel(o, [(-.264, 0, .034 + z, .0145, .054), (-.258, 0, .034 + z, .0165, .0575), (-.246, 0, .034 + z, .0165, .057), (-.238, 0, .034 + z, .015, .054)], "goma", 24, 3.6, "y"); octo(o, [(-.243, .034 + z, .0172, .058), (-.236, .034 + z, .0168, .057)], "azul", .2); tornillos(o, [(-.069, .073 + z), (-.231, .05 + z)], .0138, "acero")


def cargador_fcu(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "azul", "azul2", "bronce", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5))); [o.caja((s * w * .5, d * .22, L * (.18 - i * .11)), (.0024, d * .16, L * .07), "brasa", b=.0006) for s in (1, -1) for i in range(4)]; o.volver()


def construir():
    T = Taller("FCU"); o = T.en("rifle", tambien=FUS, juego="_chasis")
    CU = [(-.076, 0, .0735, .014, .017), (-.062, 0, .0725, .0196, .0238), (.0, 0, .0725, .0208, .0246), (.13, 0, .073, .0226, .0248), (.146, 0, .074, .0228, .0242)]
    piel(o, CU, "verde", 30, E, "y"); franja(o, CU, -.056, .14, 30); [junta(o, CU, y) for y in (-.05, .136)]; riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "verde2", b=.001)
    MW = [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)]; prisma(o, MW, .0325, "verde", .0045); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0352, "bronce", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "verde2", .003)
    for s in (1, -1): prisma(o, [(.03, .052), (.09, .052), (.0895, .022), (.032, .02)], .0016, "azul", .0006, s * .0163); sello(o, (s * .0172, .0605, .036), (0, s, 0), (0, 0, 1), .0105, .0003); numero(o, (s * .0129, -.03, .05), (0, s, 0), (0, 0, 1), .0095, "31", "blanco", .0003)
    guardamonte(o, -.012, .03, .034, .008, "bronce"); empunadura(o, -.015, .035, .38, .108, .031, "goma", "bronce", "azul"); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "verde", .003)
    casquillo_ventana(o, .0212, .028, .079, .092, .0135, "grafito"); tornillos(o, [(-.043, .0555), (.092, .0545), (.026, .056)], .0163, "acero"); o.caja((-.0215, .035, .066), (.002, .07, .0044), "savia", b=.0006)
    # -- fusil Meridian M4: guardamano liso y caño de dos rieles
    T.en("rifle"); G = [(.146, 0, .0742, .0222, .0238), (.152, 0, .0745, .024, .0258), (.32, 0, .0745, .0232, .0248), (.352, 0, .075, .0186, .0204), (.36, 0, .075, .0166, .018)]
    piel(o, G, "verde", 30, E, "y"); franja(o, G, .16, .335, 30); [junta(o, G, y) for y in (.158, .322)]; ventila(o, G, .18, .3, 6); testigos(o, G, .18, .3, 5, 6); riel(o, .15, .35, RIEL); o.caja((0, .25, .0962), (.0135, .2, .009), "verde2", b=.0015); riel_doble(o, .356, .482, BORE, .0074, 5); o.caja((0, .27, .0482), (.027, .11, .007), "goma", b=.0025); [o.caja((0, .232 + i * .019, .0445), (.022, .009, .003), "goma", b=.001) for i in range(5)]
    o.caja((-.0262, .3, .077), (.009, .045, .017), "azul", b=.002); o.cil((-.0268, .324, .077), .0062, .006, "grafito", "y", 14); o.cil((-.0268, .3275, .077), .0046, .001, "luz", "y", 12); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Monopolio: diez bobinas a la vista
    o = T.en("lmg"); G = [(.146, 0, .072, .0232, .0252), (.152, 0, .0715, .0258, .0274), (.268, 0, .0715, .0256, .027), (.29, 0, .073, .022, .0236)]; piel(o, G, "verde", 30, E, "y"); franja(o, G, .16, .275, 30); [junta(o, G, y) for y in (.158, .268)]; testigos(o, G, .175, .26, 4, 6); ventila(o, G, .175, .26, 5)
    riel(o, .15, .29, RIEL); o.caja((0, .22, .0965), (.0135, .138, .008), "verde2", b=.0015); riel_doble(o, .286, .526, BORE, .0125, 9, .74); prisma(o, [(.286, .04), (.33, .04), (.33, .054), (.286, .058)], .036, "verde2", .002)
    for s in (1, -1): o.tubo([(s * .015, .325, .042), (s * .017, .2, .034)], .0042, "bronce", 8); o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)
    o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "grafito", 8); o.caja((-.034, .202, .128), (.0125, .06, .013), "goma", b=.003); P = [(.0235, .13, .07), (.036, .17, .06), (.036, .24, .058), (.024, .29, .068)]; o.tubo(P, .0048, "goma", 8); [tor(o, p, .005, .0014, "bronce", "y", 12, 6) for p in P[1:3]]
    culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); piel(o, [(-.152, 0, .0, .022, .05), (-.145, 0, .0, .0285, .0565), (-.06, 0, .0, .0285, .0565), (-.053, 0, 0, .023, .051)], "verde", 30, 5.); [cascara(o, [(z - .003, 0, 0, .0285, .0565), (z + .003, 0, 0, .0285, .0565)], "azul", 0, 359.9, .0008, 34, 5., "z", .0003) for z in (-.066, -.076)]
    for s in (1, -1): o.caja((s * .0288, -.0, -.112), (.0016, .07, .046), "verde2", b=.0008); [o.caja((s * .0298, -.026 + i * .013, -.112), (.0016, .007, .03), "brasa" if i < 4 else "grafito", b=.0006) for i in range(5)]; numero(o, (s * .0292, .0, -.142), (0, s, 0), (0, 0, 1), .011, "200", "marca", .0002)
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Auditor: rieles largos y óptica de medir
    o = T.en("sniper"); G = [(.146, 0, .074, .0222, .0238), (.152, 0, .074, .0238, .0262), (.34, 0, .0745, .0224, .024), (.4, 0, .075, .0172, .0184), (.41, 0, .075, .0154, .0166)]; piel(o, G, "verde", 30, E, "y"); franja(o, G, .16, .38, 30); [junta(o, G, y) for y in (.158, .34)]; testigos(o, G, .18, .3, 4, 6); ventila(o, G, .2, .32, 6)
    riel_doble(o, .406, .764, BORE, .0092, 12, .7); riel(o, .15, .27, RIEL)
    zc, yc = VISOR["rifle"]; o.torno((0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "verde", "y", 30, tapas=False); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .009, m, "y", 30, b=.001) for y, r, m in ((.03, .0202, "azul"), (.09, .0172, "bronce"), (.216, .0268, "azul"))]
    o.caja((.0, yc + .042, zc + .0225), (.022, .026, .012), "grafito", b=.003); o.caja((.0, yc + .0285, zc + .0228), (.015, .0012, .006), "luz"); o.cil((.022, yc + .042, zc), .0088, .014, "bronce", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "azul", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.09, .094), (-.205, .094), (-.2, .112), (-.1, .112)], .026, "azul", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_fcu(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.04, -.005), (-.028, -.0045), (-.029, .0045), (-.039, .005)], .017, "azul", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.001); o.cil((.0335, .05, .006), .0056, .007, "azul", "x", 14, b=.0015)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "bronce"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "azul", "grafito")
    # -- subfusil Viático: todo carcasa, como un aparato de oficina
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .066, .0132, .0158), (-.056, 0, .0665, .0176, .0202), (.1, 0, .068, .0188, .0206), (.112, 0, .068, .0186, .0202)]; piel(o, C, "verde", 28, E, "y"); franja(o, C, -.05, .106, 30); [junta(o, C, y, L=.003) for y in (-.046, .104)]
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "verde2", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "verde", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "bronce", .0015); [sello(o, (s * .0153, .055, .03), (0, s, 0), (0, 0, 1), .009, .0003) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "bronce"); empunadura(o, -.018, .033, .36, .102, .03, "goma", "bronce", "azul"); casquillo_ventana(o, .0182, .042, .07, .05, .0115, "grafito"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero")
    marco(o, [(-.062, .084), (-.062, .052), (-.1, .042), (-.2, .008), (-.226, .004), (-.226, .074), (-.21, .084)], .0095, .02, "verde", .003); o.tubo([(0, -.07, .064), (0, -.12, .058), (0, -.216, .034)], .0038, "cobre", 10); piel(o, [(-.241, 0, .04, .0125, .038), (-.236, 0, .04, .014, .0405), (-.224, 0, .04, .0135, .039)], "goma", 22, 3.4, "y"); prisma(o, [(-.09, .081), (-.19, .081), (-.186, .09), (-.1, .09)], .019, "goma", .004); [o.caja((s * .0103, -.14, .0795), (.001, .12, .003), "azul", b=.0003) for s in (1, -1)]
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "verde2", b=.0012); G = [(.112, 0, .068, .0182, .0196), (.118, 0, .068, .0198, .0208), (.232, 0, .068, .0194, .0202), (.262, 0, .068, .0158, .0166)]; piel(o, G, "verde", 28, E, "y"); franja(o, G, .124, .246, 30); [junta(o, G, y, L=.003) for y in (.122, .234)]; testigos(o, G, .138, .216, 4, 4)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "azul", 18, 2.8); o.volver()
    riel_doble(o, .258, .327, BS, .0068, 3, .5); soporte_efe(o, "smg"); o.caja((0, .25, .0445), (.016, .04, .012), "grafito", b=.003); o.cil((0, .271, .0445), .0044, .002, "luz", "y", 12)
    o = T.en("smg", "magazine"); cargador_fcu(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0055, .009, "azul", "x", 14, b=.0015)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Embargo: contenedor de caja con el misil sellado
    o = T.en("launcher"); z = .07; B = [(-.36, 0, z, .044, .044), (-.35, 0, z, .048, .048), (.48, 0, z, .048, .048), (.5, 0, z, .046, .046)]; H = 6.
    piel(o, B, "verde", 34, H, "y")
    for a, b, m, g in ((-.345, -.31, "azul", .004), (-.2, -.186, "azul", .0008), (-.178, -.164, "azul", .0008), (.27, .36, "azul", .0012), (.372, .386, "azul", .0012), (.44, .49, "azul", .005), (-.1, -.085, "bronce", .003), (.245, .26, "bronce", .003)): cascara(o, [(a, 0, z, .048, .048), (b, 0, z, .048, .048)], m, 0, 359.9, g, 36, H, "y", .001)
    o.torno((0, -.35, z), [(.036, .0), (.044, .0), (.052, -.03), (.05, -.034), (.04, -.03)], "grafito", "y", 30, cerrado=True); o.cil((0, -.352, z), .036, .006, "negro", "y", 24); octo(o, [(.495, z, .046, .046), (.5, z, .054, .054), (.53, z, .054, .054), (.535, z, .05, .05)], "grafito", .2); o.cil((0, .536, z), .041, .004, "negro", "y", 30)
    o.torno((0, .5, z), [(.034, -.05), (.034, .036), (.031, .056), (.022, .082), (.012, .098), (.0005, .102)], "bronce", "y", 28); o.cil((0, .5 + .1, z), .0065, .006, "luz", "y", 14)
    for s in (1, -1): numero(o, (s * .0484, .09, z + .004), (0, s, 0), (0, 0, 1), .044, "407", "marca", .0004); sello(o, (s * .0484, -.02, z), (0, s, 0), (0, 0, 1), .026, .0004); [o.caja((s * .0497, .3 + i * .016, z), (.0024, .008, .02), "brasa", b=.0006) for i in range(3)]; o.caja((s * .049, -.26, z), (.003, .06, .03), "verde2", b=.001)
    o.caja((0, -.17, z - .055), (.052, .11, .022), "goma", b=.007); o.caja((0, .0, z - .046), (.03, .1, .02), "verde2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .026))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "verde2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Contrato
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.128, b - .026), (.112, b - .034), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "verde2", .0028); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0165), (-.05, b - .0165)], .0258, "bronce", .0008)
    empunadura(o, -.016, b - .014, .32, .113, .0305, "goma", "bronce", "azul"); guardamonte(o, -.004, .054, b - .03, b - .062, "bronce", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "verde", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [sello(o, (s * .0125, .083, b - .0235), (0, s, 0), (0, 0, 1), .0062, .0002) for s in (1, -1)]
    o.caja((0, .09, b - .036), (.017, .05, .008), "grafito", b=.0015); o.cil((0, .1185, b - .036), .0045, .008, "bronce", "y", 12); o.cil((0, .1228, b - .036), .0035, .001, "luz", "y", 12); [o.torno((0, .0 + y, b), [(.0058, -.006), (.0074, -.004), (.0074, .004), (.0058, .006)], "cobre", "y", 16) for y in (.02, .04, .06, .08)]; o.cil((0, .06, b), .0062, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0112, .0104)]; piel(o, S, "verde", 24, E, "y"); franja(o, S, -.012, .115, 28, 6., 10.); [o.caja((s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "azul", b=.0006) for s in (1, -1) for i in range(5)]; testigos(o, S, .07, .1, 3, -10)
    casquillo_ventana(o, .0128, .012, .0035, .034, .008, "grafito"); o.caja((0, .118, .0142), (.0032, .008, .0048), "bronce", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "azul", .001)
    cargador_fcu(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "bronce")
    # -- brazo: guante y manga compartidos, codera de cerámica y la tableta que también lleva el modelo entero
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_fcu"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) for k in range(1, 5)))
    S = [I(y) for y in (.062, .1, .15, .2, .264)]; cascara(o, S, "verde", 10, 170, .0062, 26, 2.2, "y", .003); [o.tubo([en_piel(S, y, a, .0062, 2.2) for a in np.linspace(10, 170, 15)], .0016, "bronce", 6) for y in (.064, .262)]; [cascara(o, [I(y) for y in (.066, .12, .19, .26)], "azul", 137 + k * 9 - 3, 137 + k * 9 + 3, .0068, 4, 2.2, "y", .0003) for k in (0, 1)]
    o.mover(mat(None, (0, .152, .0465))); o.caja((0, 0, 0), (.044, .082, .0085), "grafito", b=.0022); o.caja((0, 0, .0046), (.037, .073, .0014), "vidrio", b=.0004); [o.caja((-.0115 + i * .0058, -.03 + (.006 + .0045 * i) / 2, .0056), (.0036, .006 + .0045 * i, .0006), "brasa") for i in range(5)]; o.tubo([(-.013, .006, .0057), (-.005, .016, .0057), (.003, .011, .0057), (.013, .027, .0057)], .0007, "luz", 5); sello(o, (.0, -.0385, .0044), (1, 0, 0), (0, 1, 0), .003, .0002); o.volver()
    return T.o
