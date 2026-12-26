"""Armas y brazos en primera persona de APF: cajas de acero oscuro, guardamanos y culatas de madera tallada, tiras de kente, celdas
solares en el lomo y los tres colores en el caño. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `bronce`… son los
nombres que usan las piezas compartidas, vestidos con los colores de la Federación."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from apf_federados import MATS as M0, kente, acacia, paneles, djembe
from nas_yanakuna import caja, torno, disco, en_plano
from armas_shd import P, junta
from armas_hsn import placa_
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["grafito"].update(g=.35, pan=1.6, pl=.25, c=(50, 49, 46)); MATS["madera"].update(r=.42, c=(120, 72, 38), c2=(84, 48, 26), cm=.16, cb=.03); MATS["bronce"].update(c=(124, 92, 56), r=.36, g=.35); MATS["gris"] = dict(c=(74, 72, 66), c2=(64, 62, 57), cm=.5, cu=.5, cb=.15, r=.46, me=.45, g=.45, s=.8, ba=0., pan=1.6, pl=.25, fi=(146, 140, 126))
MATS.update(verde=MATS["turq"], verde2=MATS["turq2"], savia=MATS["brasa"], corteza=MATS["cuero"], laurel=dict(MATS["insignia"]))
E = 3.


def tela_(o, S, y0, y1, a, w, n, rombos=False, d=.0004):
    """Kente pegado a la curva, a los dos lados: u corre a lo largo del arma."""
    for c in (a, 180 - a): f = lambda u, v, e, c=c: P(S, y0 + (y1 - y0) * (u if c < 90 else 1 - u), c - w + 2 * w * v if c < 90 else c + w - 2 * w * v, d + e); kente(o, f, n, .0003, .0002, rombos)


def tallado(o, S, y0, y1, a, w, n):
    """Muescas en triángulo por los bordes de una pieza de madera."""
    for c in (a, 180 - a):
        for i in range(n):
            y = y0 + (y1 - y0) * (i + .5) / n; h = (y1 - y0) / n * .42
            for e in (1, -1): L = [P(S, y - h, c + e * w, .0003), P(S, y + h, c + e * w, .0003), P(S, y, c + e * w * .62, .0003)]; o.malla(L if (e > 0) == (c > 90) else L[::-1], [(0, 1, 2)], "k_negro")


def sol(o, y0, y1, z, n, w=.0165, x=0.): o.caja((x, (y0 + y1) / 2, z), (w + .004, y1 - y0 + .005, .0045), "bronce", b=.001); paneles(o, en_plano((x, (y0 + y1) / 2, z + .0024), (0, 1, 0), (-1, 0, 0), y1 - y0, w), n, 2)


def bandas(o, y, r, z, w=.007, ms=("k_verde", "k_oro", "k_rojo")): [o.cil((0, y + i * w, z), r, w, m, "y", 24, b=.0004) for i, m in enumerate(ms)]


def boca(o, y, z, r, L=.045):
    """Freno de boca de bronce, acampanado como un kudú, con ranuras."""
    torno(o, (0, y, z), [(r, 0), (r * 1.6, .002), (r * 1.6, L * .5), (r * 1.75, L * .7), (r * 2.1, L * .93), (r * 1.95, L), (r * .95, L), (r * .85, L * .7)], "bronce", "y", 24); o.cil((0, y + L * .74, z), r * .9, .0016, "negro", "y", 16)
    for i in range(3): [o.caja((s * r * 1.5, y + L * (.12 + .14 * i), z), (r * .4, L * .075, r * 1.1), "negro", b=.0004) for s in (1, -1)]


def puno(o, y, z, ang, L, w):
    empunadura(o, y, z, ang, L, w, "madera", "bronce", "grafito"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for s in (1, -1): acacia(o, disco((s * (w * .56 + .0006), .0, -L * .44), (0, s, 0), (0, 0, 1), .0095), .0002, .00022); [o.tubo([(s * w * .55, -.012, -L * q), (s * w * .55, .012, -L * (q - .04))], .0011, "correa", 5) for q in (.68, .74, .8)]
    o.volver()


def culata(o, z=0.):
    """Culata de madera, con la caña forrada en kente y una carrillera de cuero."""
    A = [(-.242, 0, .034 + z, .0155, .053), (-.225, 0, .036 + z, .0165, .052), (-.17, 0, .05 + z, .0155, .037), (-.12, 0, .064 + z, .0135, .021), (-.085, 0, .071 + z, .0125, .0145), (-.062, 0, .074 + z, .0135, .0165)]; piel(o, A, "madera", 28, 2.7, "y"); tela_(o, A, -.232, -.16, 2, 27, 4); [junta(o, A, y, "bronce") for y in (-.236, -.152, -.078)]
    for i in range(7): y = -.146 + i * .0085; o.tubo([P(A, y, a, .0014) for a in np.linspace(0, 360, 25)], .0036, ("cuero", "correa")[i % 2], 6)
    piel(o, [(-.262, 0, .033 + z, .0145, .053), (-.257, 0, .033 + z, .0165, .056), (-.246, 0, .034 + z, .0165, .056), (-.24, 0, .034 + z, .015, .053)], "goma", 24, 3.4, "y")
    a = V((.0145, -.156, .044 + z)); [(o.tubo([a, a + V([.004, -.004 + i * .009, -.02]), a + V([.005, -.004 + i * .011, -.036])], .0014, "correa", 5), o.cil(a + V([.005, -.004 + i * .011, -.041]), .0032, .008, ("k_rojo", "turq")[i], "z", 8, b=.001)) for i in range(2)]


def cargador_apf(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "gris", "bronce", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for s in (1, -1): [o.caja((s * (w * .5 + .0004), 0, L * (.0 - .075 * i)), (.0016, d * .62, L * .07), m, b=.0004) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]; acacia(o, disco((s * (w * .5 + .0006), 0, L * .16), (0, s, 0), (0, 0, 1), min(d * .24, L * .08)), .0002, .0002)
    o.volver()


def construir():
    T = Taller("APF"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, 0, .0735, .0142, .0172), (-.06, 0, .0725, .02, .0242), (.13, 0, .073, .0224, .0248), (.146, 0, .074, .0226, .0242)]
    piel(o, C, "grafito", 30, E, "y"); [junta(o, C, y, "bronce") for y in (-.052, .137)]; tela_(o, C, -.046, .018, 0, 24, 3); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "gris", b=.001)
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "gris", .0055); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "bronce", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "grafito", .004); [acacia(o, disco((s * .0164, .06, .036), (0, s, 0), (0, 0, 1), .0145), .0002, .0002) for s in (1, -1)]
    guardamonte(o, -.012, .03, .034, .008, "acero"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "madera", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "bronce"); tornillos(o, [(-.043, .0535), (.092, .0535), (.026, .052)], .0163, "acero")
    # -- fusil Baobab
    T.en("rifle"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .0745, .0238, .0258), (.27, 0, .0745, .0232, .025), (.33, 0, .0748, .0205, .0218), (.37, 0, .075, .0162, .0172)]; piel(o, G, "madera", 30, E, "y"); [junta(o, G, y, "bronce") for y in (.156, .345)]; tela_(o, G, .19, .305, 2, 22, 7); tallado(o, G, .168, .336, 2, 41, 12); riel(o, .15, .372, RIEL); o.caja((0, .26, .096), (.0135, .22, .009), "grafito", b=.0015); sol(o, .2, .34, RIEL + .003, 8)
    o.cil((0, .41, BORE), .0088, .09, "acero", "y", 18); bandas(o, .388, .0118, BORE); boca(o, .436, BORE, .0078); piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.32, 0, .046, .0145, .0115), (.336, 0, .05, .011, .008)], "cuero", 22, 3., "y"); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Tambor
    o = T.en("lmg"); G = [(.146, 0, .072, .023, .025), (.152, 0, .0715, .0258, .0276), (.262, 0, .0715, .0258, .0274), (.284, 0, .073, .0224, .0238)]; piel(o, G, "madera", 30, E, "y"); [junta(o, G, y, "bronce") for y in (.158, .266)]; tela_(o, G, .172, .254, 2, 24, 4, True); tallado(o, G, .166, .258, 2, 42, 7); riel(o, .15, .284, RIEL); o.caja((0, .216, .0965), (.0135, .13, .008), "grafito", b=.0015)
    o.cil((0, .375, BORE), .0115, .2, "acero", "y", 18); o.torno((0, 0, BORE), [(.02, .284), (.0255, .29), (.0255, .452), (.02, .458)], "grafito", "y", 26); [caja(o, (math.cos(a) * .0252, .306 + i * .03, BORE + math.sin(a) * .0252), (.004, .02, .0095), "negro", b=.0015, r=rot("y", -math.degrees(a))) for i in range(4) for a in (math.pi * k / 4 for k in range(8))]; bandas(o, .418, .0262, BORE, .01); [o.torno((0, y, BORE), [(.0245, -.003), (.0285, -.002), (.0285, .002), (.0245, .003)], "bronce", "y", 26) for y in (.292, .456)]; o.cil((0, .485, BORE), .0105, .05, "acero", "y", 18); boca(o, .496, BORE, .0098, .048)
    [(o.tubo([(s * .015, .312, .036), (s * .017, .2, .034)], .0042, "acero", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "acero", 8); o.cil((-.034, .2025, .128), .0078, .062, "madera", "y", 14, b=.002); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); djembe(o, (0, 0, -.104), .05, .112); kente(o, lambda u, v, d: V([math.sin(2 * math.pi * u) * (.0315 + d), -math.cos(2 * math.pi * u) * (.0315 + d), -.157 + .012 * v]), 11, .0004, .0002); piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Serval: madera de punta a punta
    o = T.en("sniper"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .074, .0236, .026), (.34, 0, .0745, .022, .0236), (.46, 0, .075, .0155, .0165)]; piel(o, G, "madera", 30, E, "y"); [junta(o, G, y, "bronce") for y in (.158, .352, .448)]; tela_(o, G, .27, .345, 2, 24, 4, True); tallado(o, G, .168, .26, 2, 30, 7); [placa_(o, G, .172, .256, c, 16, "cuero", .0009, 8, .0008) for c in (0, 180)]; o.torno((0, 0, BORE), [(.0112, .4), (.0102, .575), (.0092, .72)], "acero", "y", 20); [o.torno((0, y, BORE), [(.0095, -.005), (.0136, -.004), (.0136, .004), (.0095, .005)], "bronce", "y", 20) for y in (.49, .64)]; bandas(o, .56, .0122, BORE); boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL)
    piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.35, 0, .047, .0145, .0115), (.37, 0, .052, .011, .008)], "cuero", 22, 3., "y"); [o.tubo([(s * .012, .46, .06), (s * .02, .56, .05), (s * .021, .65, .048)], .0036, "acero", 8) for s in (1, -1)]
    zc, yc = VISOR["rifle"]; torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "grafito", "y", 30); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .008, "bronce", "y", 30, b=.001) for y, r in ((.022, .0202), (.09, .0172), (.216, .0268))]; o.cil((0, yc + .188, zc), .0272, .03, "cuero", "y", 30, b=.001); kente(o, lambda u, v, d: V([math.cos(-2 * math.pi * u) * (.0273 + d), yc + .178 + .02 * v, zc + math.sin(-2 * math.pi * u) * (.0273 + d)]), 15, .0002, .0002)
    o.cil((0, yc + .042, zc + .022), .0088, .014, "bronce", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "bronce", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "gris", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.13, .088), (-.215, .088), (-.21, .112), (-.136, .108)], .024, "cuero", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_apf(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "bronce", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.0008); o.cil((.0345, .05, .006), .0058, .008, "madera", "x", 14, b=.002)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "acero"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "bronce", "grafito")
    # -- subfusil Fish Eagle… Suricata (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .066, .0134, .016), (-.056, 0, .0665, .0176, .0202), (.1, 0, .068, .0186, .0206), (.112, 0, .068, .0184, .0202)]; piel(o, C, "grafito", 28, E, "y"); [junta(o, C, y, "bronce") for y in (-.048, .105)]; tela_(o, C, -.042, .02, 0, 24, 3)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "gris", .004); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "grafito", .0045); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "bronce", .0015); [acacia(o, disco((s * .0154, .055, .031), (0, s, 0), (0, 0, 1), .0115), .0002, .0002) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "acero"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "bronce"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero")
    marco(o, [(-.062, .084), (-.062, .056), (-.11, .046), (-.205, .002), (-.226, .002), (-.226, .084)], .0095, .0195, "madera", .003); piel(o, [(-.2, 0, .078, .0095, .0095), (-.194, 0, .078, .012, .012), (-.1, 0, .078, .012, .012), (-.094, 0, .078, .0095, .0095)], "cuero", 20, 2.6, "y"); [o.tubo([(math.cos(a) * .0124, -.18 + i * .012, .078 + math.sin(a) * .0124) for a in np.linspace(0, 2 * math.pi, 17)], .0018, "correa", 5) for i in range(6)]; piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "goma", 22, 3.4, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "grafito", b=.0012); G = [(.112, 0, .068, .018, .0196), (.118, 0, .068, .0198, .021), (.22, 0, .068, .0194, .0204), (.268, 0, .068, .0145, .0152)]; piel(o, G, "madera", 28, E, "y"); [junta(o, G, y, "bronce") for y in (.123, .25)]; tela_(o, G, .14, .23, 2, 24, 5); tallado(o, G, .13, .244, 2, 42, 9); sol(o, .15, .25, RS + .003, 6)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "bronce", 18, 2.8); o.volver(); o.cil((0, .28, BS), .0072, .04, "acero", "y", 18); bandas(o, .268, .0098, BS, .005); boca(o, .29, BS, .0066, .037); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_apf(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "madera", "x", 14, b=.002)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Warthog
    o = T.en("launcher"); z = .07; R = .046; torno(o, (0, 0, z), [(R - .01, -.35), (R - .002, -.335), (R, -.31), (R, .43), (R + .004, .45), (R + .014, .48), (R + .015, .508), (R + .006, .52), (R - .005, .52), (R - .006, .47)], "grafito", "y", 38); o.cil((0, .47, z), .041, .004, "negro", "y", 28); o.torno((0, -.34, z), [(R + .006, -.054), (R + .013, -.056), (R + .015, -.05), (R - .003, .0), (R - .012, .0)], "bronce", "y", 30, cerrado=True); o.cil((0, -.348, z), .035, .004, "negro", "y", 24); tor(o, (0, .512, z), R + .011, .0045, "bronce", "y", 36, 8)
    f = lambda a, y, d: V([math.cos(a) * (R + .0052 + d), y, z + math.sin(a) * (R + .0052 + d)])
    for y0, y1 in ((-.29, -.14), (.262, .402)):
        torno(o, (0, 0, z), [(R - .001, y0), (R + .005, y0 + .003), (R + .005, y1 - .003), (R - .001, y1)], "madera", "y", 38); [torno(o, (0, y, z), [(R, -.005), (R + .0072, -.004), (R + .0072, .004), (R, .005)], "bronce", "y", 36) for y in (y0, y1)]; kente(o, lambda u, v, d, y0=y0, y1=y1: f(-2 * math.pi * u, y0 + (y1 - y0) * (.27 + .46 * v), d), 13, .0003, .0002)
        for i in range(22): a = 2 * math.pi * i / 22; [o.malla([f(a, y, .0003), f(a - .12, (y + e), .0003), f(a + .12, (y + e), .0003)][::1 if e > 0 else -1], [(0, 1, 2)], "k_negro") for y, e in ((y0 + .009, .018), (y1 - .009, -.018))]
    o.cil((0, .165, z), R + .003, .11, "cuero", "y", 34, b=.001); [o.tubo([(math.cos(a) * (R + .0032), .12 + i * .013, z + math.sin(a) * (R + .0032)) for a in np.linspace(0, 2 * math.pi, 31)], .0022, "correa", 5) for i in range(8)]; bandas(o, .42, R + .0012, z, .009); sol(o, -.11, .05, z + R + .003, 7, .03)
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "bronce", "y", 28); [torno(o, (0, .5, z), [(.0337, y), (.0337, y + .006)], m, "y", 28) for y, m in ((.01, "k_rojo"), (.018, "k_oro"), (.026, "k_verde"))]; o.caja((0, -.17, z - R - .008), (.05, .11, .02), "cuero", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "gris", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "gris", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "grafito", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Kudú
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.13, b - .022), (.12, b - .032), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "grafito", .0036); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0165), (-.05, b - .0165)], .0258, "bronce", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "acero", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "madera", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "acero", b=.0008) for s in (1, -1)]; [kente(o, en_plano((s * .0126, .088, b - .0238), (0, s, 0), (0, 0, 1), .052, .0105), 5, .0002, .00015) for s in (1, -1)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0106, .0098)]; piel(o, S, "gris", 26, E, "y"); [acacia(o, disco((s * .0133, .068, 0), (0, s, 0), (0, 0, 1), .0075), .0002, .00015) for s in (1, -1)]; [o.caja((s * .0131, .1 + i * .005, 0), (.0008, .005, .0165), m, b=.0002) for s in (1, -1) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]; [o.caja((s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "grafito", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0045, .034, .008, "bronce"); o.caja((0, .112, .0142), (.0032, .008, .0048), "oro", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "bronce", .001)
    cargador_apf(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "acero")
    # -- brazo: guante y manga compartidos; brazal de cuero cosido, kente y ajorcas
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_apf"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y, d=0.: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) + (d if k > 2 else 0) for k in range(1, 5)))
    cascara(o, [I(y, d) for y, d in ((.075, .0012), (.09, .0022), (.15, .0024), (.215, .0014), (.226, .0004))], "cuero", -8, 188, .0045, 32, 2.2, "y", .0024); K = [I(.05, .0068), I(.27, .0056)]; Q = lambda y, g, d=0.: V(en_piel(K, y, g, d, 2.2))
    for y in (.079, .222): o.tubo([Q(y, g, .0004) for g in np.linspace(-6, 186, 25)], .0013, "mimbre", 6)
    kente(o, lambda u, v, d: Q(.092 + .036 * v, 184 - 188 * u, .0006 + d), 9, .0004, .0003); kente(o, lambda u, v, d: Q(.178 + .03 * v, 184 - 188 * u, .0004 + d), 9, .0004, .0003, True)
    for i, m in enumerate(("oro", "bronce", "oro", "k_rojo", "k_oro", "turq")): y = .233 + i * .0064; o.tubo([V(en_piel(G, y, g, .0034, 2.2)) for g in np.linspace(0, 360, 27)], .0031, m, 7)
    o.mover(mat(None, (.003, .153, .0455))); o.caja((0, 0, 0), (.036, .044, .008), "bronce", b=.0026); paneles(o, en_plano((0, .009, .0042), (1, 0, 0), (0, 1, 0), .03, .02), 4, 2); o.cil((0, -.0115, .0036), .0075, .003, "vidrio", "z", 20, b=.0006); o.tubo([(0, -.0115, .0054), (.0035, -.0085, .0054)], .0006, "luz", 5); o.volver()
    return T.o
