"""Armas y brazos en primera persona del NRE: carcasas facetadas de marfil con laca carmesí, cantos de bronce, empuñaduras
de cuero y celdas ámbar. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `bronce`… son los nombres que usan
las piezas compartidas, vestidos con los colores de Roma."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar
from nre_legionarios import MATS as M0, aguila, corona
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, MATS_EFE, prisma, marco, octo, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["marfil"].update(pan=1.9, cm=.5, g=.6); MATS["marfil2"].update(pan=1.5); MATS["laca"].update(pan=1.6, cm=.5, r=.56, me=.02, g=.4)
MATS["oro"] = dict(c=(134, 96, 52), r=.44, me=.75, g=.4, s=.9, ba=0., fi=(186, 146, 88)); MATS["grafito"].update(g=.3, r=.52)   # bronce apagado, como en los vehículos del mod
MATS.update(verde=MATS["marfil"], verde2=MATS["marfil2"], bronce=MATS["oro"], savia=dict(MATS["oro"]), corteza=MATS["cuero"], laurel=MATS["insignia"], tela=dict(MATS["pano"], cm=.5))


def boca(o, y, z, r, L=.045, n=3):
    """Freno de boca con cabeza de clavo: garganta, aletas y labio de oro."""
    o.torno((0, y, z), [(r * .9, 0), (r * 1.45, .003), (r * 1.45, L * .62), (r * 2.0, L * .84), (r * 2.0, L * .95), (r * 1.7, L), (r * .62, L), (r * .6, L - .02)], "grafito", "y", 22, tapas=False)
    for i in range(n): k = y + L * .14 + i * L * .15; [o.caja((s * r * 1.42, k, z), (r * .5, L * .07, r * 1.3), "negro", b=.0005) for s in (1, -1)]; o.caja((0, k, z + r * 1.42), (r * 1.2, L * .07, r * .4), "negro", b=.0005)
    o.cil((0, y + L * .7, z), r * .62, .002, "negro", "y", 14)


def tablero(o, y0, y1, z, x, h, celdas=4):
    """Tablero lateral de laca con filete de oro y celdas encendidas."""
    for s in (1, -1):
        o.caja((s * x, (y0 + y1) / 2, z), (.0032, y1 - y0, h), "laca", b=.0012); P = [(s * (x + .0014), y, k) for y, k in ((y0, z - h / 2), (y1, z - h / 2), (y1, z + h / 2), (y0, z + h / 2), (y0, z - h / 2))]; o.tubo(P, .0011, "oro", 6)
        for i in range(celdas): y = y0 + (y1 - y0) * (.5 + i) / celdas; o.caja((s * (x + .0014), y, z), (.0022, (y1 - y0) * .34 / celdas, h * .5), "brasa", b=.0006)


def aro(o, y, z, a, b, L=.008, m="oro", c=.3): octo(o, [(y - L / 2, z, a - .0008, b - .0008, c), (y - L / 2 + .001, z, a, b, c), (y + L / 2 - .001, z, a, b, c), (y + L / 2, z, a - .0008, b - .0008, c)], m)


def culata(o, z=0., corta=0.):
    """Culata maciza calada en arco, como el respaldo de una silla curul."""
    y1 = -.24 + corta; E = [(-.06, .092 + z), (-.06, .055 + z), (-.1, .044 + z), (y1 + .05, .004 + z), (y1, -.012 + z), (y1, .084 + z), (y1 + .02, .092 + z)]
    marco(o, E, .017, .026, "marfil", .0032); marco(o, [(-.079, .077 + z), (-.077, .0615 + z), (-.106, .057 + z), (y1 + .056, .0225 + z), (y1 + .0165, .008 + z), (y1 + .0165, .076 + z)], .0036, .0295, "oro", .0014)
    A = [(-.1 - (abs(y1) - .12) * t, .074 + z - .046 * math.sin(math.pi * .5 * t) ** 2) for t in np.linspace(0, 1, 9)]; o.tubo([(0, a, b) for a, b in A], .0065, "laca", 10); o.cil((0, (-.06 + y1) / 2, .083 + z), .0092, abs(y1) - .06, "grafito", "y", 16)
    prisma(o, [(-.09, .087 + z), (y1 + .03, .087 + z), (y1 + .035, .099 + z), (-.1, .099 + z)], .0235, "cuero", .0045); [o.caja((0, y, .0935 + z), (.0245, .004, .0125), "oro", b=.001) for y in (-.103, y1 + .04)]
    piel(o, [(y1 - .024, 0, .036 + z, .0145, .054), (y1 - .018, 0, .036 + z, .0165, .0575), (y1 - .006, 0, .036 + z, .0165, .057), (y1 + .002, 0, .036 + z, .015, .054)], "goma", 24, 3.6, "y"); octo(o, [(y1 - .004, .036 + z, .0172, .058), (y1 + .004, .036 + z, .0168, .057)], "oro", .2)
    tornillos(o, [(-.068, .073 + z), (y1 + .008, .06 + z)], .0136, "oro"); tor(o, (0, y1 + .03, -.014 + z), .0075, .0018, "oro", "x", 16, 6)


def cargador_nre(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "grafito", "oro", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5))); [o.caja((s * w * .51, 0, 0), (.0022, d * .5, L * .5), "laca", b=.0008) for s in (1, -1)]; o.volver()


def construir():
    T = Taller("NRE"); o = T.en("rifle", tambien=FUS, juego="_chasis")
    octo(o, [(-.076, .0735, .0145, .0175), (-.06, .0725, .0202, .0242), (.13, .073, .0226, .0246), (.146, .074, .023, .0242)], "marfil", .27); aro(o, -.052, .0725, .0214, .0252); aro(o, .138, .0735, .0238, .0256, .014)
    riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "laca", b=.001)
    MW = [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)]; prisma(o, MW, .0325, "marfil", .004); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "oro", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "marfil2", .003)
    for s in (1, -1): o.caja((s * .0166, .061, .034), (.003, .05, .03), "laca", b=.0012); aguila(o, (s * .0183, .061, .034), (0, s, 0), (0, 0, 1), .0125, "insignia", .0009); corona(o, (s * .0132, -.03, .05), (0, s, 0), (0, 0, 1), .0062, hojas=7)
    guardamonte(o, -.012, .03, .034, .008, "oro"); empunadura(o, -.015, .035, .38, .108, .031, "cuero", "oro", "laca"); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "marfil", .003)
    casquillo_ventana(o, .0218, .028, .081, .092, .0135, "oro"); tornillos(o, [(-.043, .0555), (.092, .0535), (.026, .052)], .0163, "oro"); o.caja((-.0212, .035, .068), (.003, .09, .0105), "laca", b=.001)
    # -- fusil Pilum: guardamano largo con tableros y caño de asta
    T.en("rifle"); octo(o, [(.146, .074, .0222, .0236), (.15, .0745, .0238, .0256), (.33, .0745, .023, .0246), (.38, .075, .0186, .02)], "marfil", .28); tablero(o, .168, .318, .0745, .0238, .017, 5); aro(o, .154, .0745, .0246, .0264); aro(o, .334, .0746, .0238, .0254, .01); aro(o, .378, .075, .0196, .021, .008)
    riel(o, .15, .382, RIEL); o.caja((0, .262, .096), (.0135, .23, .009), "laca", b=.0015); o.cil((0, .41, BORE), .0082, .09, "acero", "y", 18); [o.torno((0, y, BORE), [(.008, -.006), (.0125, -.004), (.0125, .004), (.008, .006)], "oro", "y", 18) for y in (.394, .416)]; boca(o, .432, BORE, .0078)
    o.caja((0, .3, .0475), (.026, .05, .006), "cuero", b=.002); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Cohorte: anillos de carga alrededor del caño y tambor como una parma
    o = T.en("lmg"); octo(o, [(.146, .072, .0232, .025), (.152, .0715, .0258, .0274), (.27, .0715, .0258, .0272), (.29, .073, .022, .0235)], "marfil", .28); tablero(o, .166, .262, .0715, .0256, .019, 3); aro(o, .156, .0715, .0266, .0282); aro(o, .272, .0716, .0264, .028, .01); riel(o, .15, .29, RIEL); o.caja((0, .22, .0965), (.0135, .138, .008), "laca", b=.0015); o.cil((0, .4, BORE), .0118, .22, "acero", "y", 20)
    for i, y in enumerate(np.linspace(.306, .458, 8)): o.torno((0, y, BORE), [(.0118, -.0066), (.0222, -.0045), (.0232, 0), (.0222, .0045), (.0118, .0066)], "brasa" if i % 2 else "grafito", "y", 24)
    for k in range(4): a = math.pi * (k + .5) / 2; o.tubo([(.0215 * math.cos(a), .29, BORE + .0215 * math.sin(a)), (.0215 * math.cos(a), .468, BORE + .0215 * math.sin(a))], .0034, "marfil2", 8)
    boca(o, .468, BORE, .0112, .058); prisma(o, [(.286, .046), (.33, .046), (.33, .056), (.286, .06)], .036, "marfil2", .002)
    for s in (1, -1): o.tubo([(s * .015, .325, .044), (s * .017, .2, .034)], .0042, "oro", 8); o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)
    o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "oro", 8); o.caja((-.034, .202, .128), (.0125, .06, .013), "cuero", b=.003); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); o.torno((0, 0, -.1), [(.0, -.03), (.05, -.026), (.056, -.022), (.056, .022), (.05, .026), (.0, .03)], "laca", "x", 40, tapas=False)
    for s in (1, -1): tor(o, (s * .024, 0, -.1), .054, .0034, "oro", "x", 36, 8); o.torno((s * .027, 0, -.1), [(.02, 0), (.02, s * .003), (.012, s * .005), (.01, s * .01), (.0005, s * .0125)], "oro", "x", 22, tapas=False); [o.tubo([(s * .0288, .024 * math.cos(a), -.1 + .024 * math.sin(a)), (s * .0268, .046 * math.cos(a), -.1 + .046 * math.sin(a))], .0016, "insignia", 5) for a in (math.pi * k / 4 for k in range(8))]
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Sagitario: caño largo y mira grande
    o = T.en("sniper"); octo(o, [(.146, .074, .0222, .0236), (.152, .074, .0238, .0262), (.36, .0745, .0222, .0238), (.42, .075, .0162, .017)], "marfil", .28); tablero(o, .17, .3, .0742, .0238, .015, 3); aro(o, .156, .074, .0246, .027); aro(o, .315, .0743, .024, .0258); aro(o, .416, .075, .0178, .0186, .01)
    o.cil((0, .56, BORE), .0104, .3, "acero", "y", 20, r2=.009); [o.torno((0, y, BORE), [(.0095, -.008), (.0138, -.005), (.0138, .005), (.0095, .008)], "oro", "y", 20) for y in (.45, .53, .61, .69)]; boca(o, .705, BORE, .0112, .058); riel(o, .15, .27, RIEL)
    zc, yc = VISOR["rifle"]; o.torno((0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "marfil2", "y", 30, tapas=False); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .009, "oro", "y", 30, b=.001) for y, r in ((.03, .0202), (.09, .0172), (.216, .0268))]
    o.cil((0, yc + .042, zc + .022), .0088, .014, "oro", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "oro", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "laca", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.09, .094), (-.205, .094), (-.2, .112), (-.1, .112)], .026, "cuero", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_nre(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.04, -.005), (-.028, -.0045), (-.029, .0045), (-.039, .005)], .017, "oro", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.001); o.torno((.03, .05, .006), [(.0036, 0), (.0062, .002), (.0062, .006), (.0005, .009)], "oro", "x", 14, tapas=False)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "oro"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "oro", "grafito")
    # -- subfusil Gladio: hoja corta bajo el caño
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); octo(o, [(-.07, .066, .0135, .016), (-.056, .0665, .0178, .0202), (.1, .068, .0186, .0204), (.112, .068, .0184, .02)], "marfil", .28); aro(o, -.048, .0665, .0188, .0212, .007); aro(o, .106, .068, .0194, .021, .009)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "marfil2", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "marfil", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "oro", .0015); [aguila(o, (s * .0156, .055, .03), (0, s, 0), (0, 0, 1), .0105, "insignia", .0008) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "oro"); empunadura(o, -.018, .033, .36, .102, .03, "cuero", "oro", "laca"); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "oro"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "oro"); corona(o, (-.0124, -.004, .044), (0, -1, 0), (0, 0, 1), .005, hojas=7)
    marco(o, [(-.062, .084), (-.062, .054), (-.11, .04), (-.215, .01), (-.226, .016), (-.226, .074), (-.214, .082)], .0095, .02, "marfil", .0025); o.tubo([(0, -.07, .066), (0, -.216, .05)], .0065, "laca", 12); piel(o, [(-.241, 0, .044, .0125, .036), (-.236, 0, .044, .014, .0385), (-.224, 0, .044, .0135, .037)], "goma", 22, 3.4, "y"); prisma(o, [(-.09, .08), (-.19, .076), (-.186, .087), (-.1, .09)], .019, "cuero", .004); [o.tubo([(s * .0104, -.066, .058), (s * .0106, -.11, .044), (s * .0104, -.215, .014)], .0017, "oro", 6) for s in (1, -1)]
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "laca", b=.0012); octo(o, [(.112, .068, .0184, .0196), (.118, .068, .0198, .0208), (.24, .068, .0196, .0204), (.268, .068, .0165, .0172)], "marfil", .28); tablero(o, .134, .226, .068, .0198, .0125, 3); aro(o, .122, .068, .0205, .0215, .007); aro(o, .24, .068, .0204, .0212, .008)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "cuero", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "oro", 18, 2.8); o.volver()
    B = [(.246, .04), (.33, .037), (.372, .0465), (.33, .056), (.246, .054)]; prisma(o, B, .0052, "acero", .0022); prisma(o, [(.25, .0452), (.345, .0455), (.345, .0475), (.25, .0492)], .0062, "grafito", .0006); prisma(o, [(.236, .034), (.25, .033), (.25, .06), (.236, .06)], .024, "oro", .002)
    o.cil((0, .285, BS), .0065, .04, "acero", "y", 16); boca(o, .29, BS, .0066, .036, 2); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_nre(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0055, .009, "oro", "x", 14, b=.0015)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Ariete
    o = T.en("launcher"); R, z = .043, .07; o.cil((0, .09, z), R, .86, "marfil", "y", 36, tapas=False, hueco=R - .005)
    for y, a, d, m in ((-.33, .034, .006, "oro"), (-.21, .13, .0025, "laca"), (-.14, .012, .0045, "oro"), (-.28, .012, .0045, "oro"), (.27, .016, .005, "oro"), (.37, .13, .0025, "laca"), (.44, .012, .0045, "oro"), (.505, .036, .0065, "oro")): o.cil((0, y, z), R + d, a, m, "y", 36, b=.002, hueco=R - .003)
    o.torno((0, -.34, z), [(R - .006, .0), (R + .003, .0), (R + .02, -.055), (R + .019, -.062), (R + .012, -.062)], "grafito", "y", 32, cerrado=True); o.torno((0, .5, z), [(R + .004, 0), (R + .0135, .03), (R + .0135, .052), (R + .006, .054), (R - .004, .03)], "oro", "y", 32, cerrado=True); cascara(o, [(.09, 0, z, R, R), (.24, 0, z, R, R)], "cuero", 200, 340, .005, 18, 2., "y", .002)
    o.torno((0, .5, z), [(.036, -.05), (.036, .02), (.035, .045), (.026, .085), (.014, .11), (.009, .115), (.009, .135), (.0005, .137)], "grafito", "y", 28); o.cil((0, .53, z), .0368, .012, "laca", "y", 28, b=.001)
    for s in (1, -1): aguila(o, (s * (R + .0012), .035, z), (0, s, 0), (0, 0, 1), .03, "insignia", .002); [o.caja((s * (R + .002), .37 - .04 + i * .04, z), (.003, .018, .016), "brasa", b=.0008) for i in range(3)]
    o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "marfil2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "cuero", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "marfil2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Pugio: corredera de marfil con nervio de daga
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.128, b - .024), (.11, b - .031), (.055, b - .031), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "laca", .0028); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0175), (-.05, b - .0175)], .0262, "oro", .0008)
    empunadura(o, -.016, b - .014, .32, .113, .0305, "cuero", "oro", "laca"); guardamonte(o, -.004, .054, b - .03, b - .062, "oro", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "marfil2", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [aguila(o, (s * .0126, .083, b - .0225), (0, s, 0), (0, 0, 1), .0072, "insignia", .0006) for s in (1, -1)]
    o.caja((0, .09, b - .034), (.017, .05, .008), "grafito", b=.0015); o.cil((0, .1185, b - .034), .0045, .008, "oro", "y", 12); o.cil((0, .1228, b - .034), .0035, .001, "luz", "y", 12); o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); octo(o, [(-.052, 0, .0114, .0108), (-.049, 0, .013, .0122), (.118, 0, .013, .0122), (.131, -.0008, .0108, .01)], "marfil", .26); [o.caja((s * .0131, -.044 + i * .0052, .0005), (.0016, .0026, .0165), "marfil2", b=.0006) for s in (1, -1) for i in range(6)]
    for s in (1, -1): o.tubo([(s * .0132, -.008, .0), (s * .0133, .06, .0), (s * .0132, .11, .0)], .0014, "oro", 6); o.caja((s * .013, .1, .0), (.0016, .018, .009), "laca", b=.0006)
    casquillo_ventana(o, .0128, .012, .0055, .034, .009, "oro"); o.caja((0, .118, .0142), (.0032, .008, .0048), "oro", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "oro", .001)
    cargador_nre(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "oro")
    # -- brazo: guante y manga compartidos; brazal de láminas de marfil sobre paño carmesí
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_nre"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]
    I = lambda y: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) for k in range(1, 5)))
    for i in range(5): y = .066 + i * .042; S = [I(y), I(y + .024), I(y + .05)]; cascara(o, S, "marfil", 14, 166, .0062 + .0008 * (i % 2), 24, 2.2, "y", .002); o.tubo([en_piel(S, y + .0015, a, .007, 2.2) for a in np.linspace(14, 166, 15)], .0014, "oro", 6)
    cascara(o, [I(.1), I(.15), I(.2), I(.24)], "laca", 74, 106, .0088, 8, 2.2, "y", .0015); aguila(o, (0, .165, .0452), (-1, 0, 0), (0, -1, 0), .012, "insignia", .001)
    return T.o
