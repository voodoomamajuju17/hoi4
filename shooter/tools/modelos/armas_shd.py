"""Armas y brazos en primera persona del SHD: cuerpos lisos de laca jade, camisas de agua con costillas, visores de nivel que muestran el
caudal, juntas de latón y el emblema de la represa. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `bronce`… son los
nombres que usan las piezas compartidas, vestidos con los colores del Directorio."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from shd_caudales import MATS as M0, caja, torno, presa, rombo, disco, visor_nivel, manguera
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, octo, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["jade"].update(pan=1.7, cm=.5, r=.26); MATS["marfil"].update(pan=1.6, cm=.5, c=(172, 180, 168), c2=(156, 165, 152)); MATS["gris"].update(pan=1.6, pl=.25); MATS["laton"].update(c=(142, 112, 60), r=.36, fi=(204, 172, 112)); MATS["grafito"].update(g=.35, pan=1.6, pl=.25); MATS["insignia"].update(c=(150, 154, 148)); MATS["agua"].update(em=.22)
MATS.update(verde=MATS["jade"], verde2=MATS["jade2"], bronce=MATS["laton"], savia=MATS["brasa"], corteza=MATS["goma"], laurel=dict(MATS["insignia"]), tela=dict(MATS["tela"], cm=.5))
E = 3.


def P(S, y, a, d=0.): return V(en_piel(S, y, a, d, E))
def junta(o, S, y, m="laton", w=.0022, d=.001): L = [(q, *(np.interp(q, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 5))) for q in (y - w, y + w)]; cascara(o, L, m, 0, 359.9, d, 30, E, "y", .0003)


def placa(o, S, y0, y1, a, w, m, d=.0014, n=6, labio=.001):
    """Panel de laca apoyado en la curva, a los dos lados."""
    L = [(q, *(np.interp(q, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 5))) for q in np.linspace(y0, y1, 4)]
    for c in (a, 180 - a): cascara(o, L, m, c - w, c + w, d, n, E, "y", labio)


def nivel(o, S, y0, y1, a=4, r=.0034, k=.62): [visor_nivel(o, P(S, y0, c, .0008), P(S, y1, c, .0008), r, k) for c in (a, 180 - a)]


def camisa(o, y0, y1, z, r, n=6, m="gris"):
    """Camisa de agua: tubo con costillas y dos bridas."""
    o.torno((0, 0, z), [(r * .8, y0), (r, y0 + .002), (r, y1 - .002), (r * .8, y1)], m, "y", 26); [o.torno((0, y0 + (y1 - y0) * (i + .5) / n, z), [(r * .98, -.0024), (r * 1.09, -.0014), (r * 1.09, .0014), (r * .98, .0024)], m, "y", 26) for i in range(n)]; [o.torno((0, y, z), [(r * .95, -.0036), (r * 1.2, -.003), (r * 1.2, .003), (r * .95, .0036)], "laton", "y", 26) for y in (y0 + .006, y1 - .006)]


def boca(o, y, z, r, L=.045):
    """Freno de boca liso, como una tobera, con las ranuras en espiral."""
    torno(o, (0, y, z), [(r, 0), (r * 1.55, .003), (r * 1.6, L * .5), (r * 1.75, L * .8), (r * 1.7, L * .95), (r * 1.4, L), (r * .85, L), (r * .8, L * .7)], "grafito", "y", 24); o.cil((0, y + L * .72, z), r * .84, .0016, "negro", "y", 16); torno(o, (0, y + L * .84, z), [(r * 1.7, -.002), (r * 1.84, 0), (r * 1.7, .002)], "laton", "y", 24)
    for i in range(9): a = 2 * math.pi * i / 9; k = L * (.16 + .16 * (i % 3)); caja(o, (math.cos(a) * r * 1.52, y + k, z + math.sin(a) * r * 1.52), (r * .3, L * .1, r * .75), "negro", b=.0004, r=rot("y", -math.degrees(a)))


def puno(o, y, z, ang, L, w):
    empunadura(o, y, z, ang, L, w, "goma", "laton", "jade2"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for s in (1, -1):
        for i in range(4): q = -L * (.28 + .13 * i); o.tubo([(s * (w * .55 + .0004), t, q + .0024 * math.sin(t * 420)) for t in np.linspace(-.014, .014, 9)], .0011, "marfil2", 5)      # olas
        rombo(o, disco((s * (w * .56 + .001), .0, -L * .84), (0, s, 0), (0, 0, 1), .0062), "insignia", .0002, None)
    o.volver()


def culata(o, z=0.):
    """Culata de una pieza, hueca, con el depósito a la vista."""
    marco(o, [(-.06, .094 + z), (-.06, .054 + z), (-.105, .044 + z), (-.19, -.002 + z), (-.226, -.016 + z), (-.242, -.008 + z), (-.242, .076 + z), (-.225, .092 + z)], .0165, .0265, "jade2", .0045); piel(o, [(-.226, 0, .083 + z, .0125, .0125), (-.216, 0, .083 + z, .0155, .0155), (-.09, 0, .084 + z, .0148, .0142), (-.08, 0, .084 + z, .012, .0115)], "jade", 24, 2.6, "y")
    [visor_nivel(o, (0 + s * .0, -.2, .043 + z), (0 + s * .0, -.12, .058 + z), .0062, .6) for s in (1,)]; [junta(o, [(-.226, 0, .083 + z, .0125, .0125), (-.216, 0, .083 + z, .0155, .0155), (-.09, 0, .084 + z, .0148, .0142), (-.08, 0, .084 + z, .012, .0115)], y) for y in (-.2, -.104)]
    piel(o, [(-.264, 0, .034 + z, .0145, .053), (-.258, 0, .034 + z, .0165, .0565), (-.246, 0, .034 + z, .0165, .056), (-.238, 0, .034 + z, .015, .053)], "goma", 24, 3.6, "y"); o.cil((0, -.222, .01 + z), .0052, .0285, "laton", "x", 16, b=.001)


def cargador_shd(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "gris", "jade", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for s in (1, -1): prisma(o, [(-d * .22, -L * .28), (d * .22, -L * .28), (d * .27, -L * .24), (d * .27, L * .2), (d * .22, L * .24), (-d * .22, L * .24), (-d * .27, L * .2), (-d * .27, -L * .24)], .0026, "jade", .0007, s * w * .5); x = s * (w * .5 + .0014); visor_nivel(o, (x, 0, -L * .2), (x, 0, L * .16), min(.0034, w * .12), .66)
    o.volver()


def construir():
    T = Taller("SHD"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, 0, .0735, .0142, .0172), (-.06, 0, .0725, .02, .0242), (.13, 0, .073, .0224, .0248), (.146, 0, .074, .0226, .0242)]
    piel(o, C, "gris", 30, E, "y"); [junta(o, C, y) for y in (-.052, .137)]; placa(o, C, -.044, .014, 0, 34, "jade"); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "jade2", b=.001); [presa(o, disco(P(C, -.015, a, .0018), (0, s, 0), (0, 0, 1), .0115), d=.0002) for a, s in ((0, 1), (180, -1))]
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "jade", .0055); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "laton", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "jade2", .004); [visor_nivel(o, (s * .0164, .05, .022), (s * .0164, .05, .05), .0036, .7) for s in (1, -1)]; [rombo(o, disco((s * .0164, .076, .036), (0, s, 0), (0, 0, 1), .0095), "blanco", .0002, "marca") for s in (1, -1)]
    guardamonte(o, -.012, .03, .034, .008, "acero"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "marfil", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "laton"); tornillos(o, [(-.043, .0535), (.092, .0535), (.026, .052)], .0163, "acero")
    # -- fusil Cauce
    T.en("rifle"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .0745, .0238, .0258), (.27, 0, .0745, .0236, .0254), (.33, 0, .0748, .0205, .0218), (.37, 0, .075, .0162, .0172)]; piel(o, G, "jade", 30, E, "y"); [junta(o, G, y) for y in (.156, .345)]; nivel(o, G, .172, .238, 2, .0044, .64); placa(o, G, .256, .322, 0, 30, "marfil"); placa(o, G, .17, .246, -42, 14, "jade2"); riel(o, .15, .372, RIEL); o.caja((0, .26, .096), (.0135, .22, .009), "jade2", b=.0015)
    camisa(o, .368, .43, BORE, .0112, 5); o.cil((0, .43, BORE), .0082, .03, "acero", "y", 18); boca(o, .436, BORE, .0078); piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.32, 0, .046, .0145, .0115), (.336, 0, .05, .011, .008)], "goma", 22, 3., "y"); manguera(o, [(.0, .39, .064), (.004, .372, .051), (.004, .35, .046), (.0, .325, .046)], .0036, 4); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Corriente: camisa de agua gorda
    o = T.en("lmg"); G = [(.146, 0, .072, .023, .025), (.152, 0, .0715, .0258, .0276), (.262, 0, .0715, .0258, .0274), (.284, 0, .073, .0224, .0238)]; piel(o, G, "jade", 30, E, "y"); [junta(o, G, y) for y in (.158, .266)]; placa(o, G, .172, .25, 0, 34, "marfil"); [presa(o, disco(P(G, .211, a, .0018), (0, s, 0), (0, 0, 1), .0145), d=.0002) for a, s in ((0, 1), (180, -1))]; riel(o, .15, .284, RIEL); o.caja((0, .216, .0965), (.0135, .13, .008), "jade2", b=.0015)
    camisa(o, .282, .474, BORE, .0272, 9); [visor_nivel(o, (s * .0286, .305, BORE + .006), (s * .0286, .452, BORE + .006), .0044, .7) for s in (1, -1)]; o.torno((0, .372, BORE + .026), [(.0075, -.002), (.0075, .008), (.0092, .009), (.0092, .013), (.004, .015)], "laton", "z", 16); o.cil((0, .492, BORE), .0105, .04, "acero", "y", 18); boca(o, .496, BORE, .0098, .048); manguera(o, [(.0, .44, .047), (.006, .42, .034), (.008, .36, .028), (.006, .3, .034), (0, .276, .046)], .0052, 5)
    [(o.tubo([(s * .015, .312, .042), (s * .017, .2, .034)], .0042, "acero", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "acero", 8); o.cil((-.034, .2025, .128), .0072, .06, "goma", "y", 14, b=.002); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); piel(o, [(-.156, 0, 0, .026, .05), (-.15, 0, 0, .029, .0545), (-.06, 0, 0, .029, .0545), (-.052, 0, 0, .025, .049)], "jade", 30, 3.6)              # caja con visor de nivel
    [cascara(o, [(z - .003, 0, 0, .029, .0545), (z + .003, 0, 0, .029, .0545)], "laton", 0, 359.9, .0012, 34, 3.6, "z", .0004) for z in (-.14, -.066)]
    for s in (1, -1): prisma(o, [(-.036, -.128), (.036, -.128), (.036, -.078), (-.036, -.078)], .003, "marfil", .0008, s * .0295); presa(o, disco((s * .0312, -.0, -.1), (0, s, 0), (0, 0, 1), .021), "marca", .0002); [visor_nivel(o, (s * .0312, y, -.122), (s * .0312, y, -.084), .003, .55) for y in (-.029, .029)]
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Nivel
    o = T.en("sniper"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .074, .0236, .026), (.34, 0, .0745, .022, .0236), (.42, 0, .075, .0155, .0165)]; piel(o, G, "jade", 30, E, "y"); [junta(o, G, y) for y in (.158, .35, .412)]; placa(o, G, .27, .338, 0, 30, "marfil"); nivel(o, G, .176, .252, 2, .0044, .5); camisa(o, .418, .58, BORE, .0132, 10); o.torno((0, 0, BORE), [(.0102, .575), (.0092, .72)], "acero", "y", 20); o.torno((0, .645, BORE), [(.0095, -.005), (.013, -.004), (.013, .004), (.0095, .005)], "laton", "y", 20); boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL)
    piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.35, 0, .047, .0145, .0115), (.37, 0, .052, .011, .008)], "jade2", 22, 3., "y"); [o.tubo([(s * .012, .43, .06), (s * .02, .54, .05), (s * .021, .64, .048)], .0036, "acero", 8) for s in (1, -1)]
    zc, yc = VISOR["rifle"]; torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "gris", "y", 30); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .009, "laton", "y", 30, b=.001) for y, r in ((.03, .0202), (.09, .0172), (.216, .0268))]; o.cil((0, yc + .191, zc), .0272, .026, "jade", "y", 30, b=.001)
    visor_nivel(o, (-.014, yc + .112, zc + .0205), (.014, yc + .112, zc + .0205), .0036, .5); o.cil((0, yc + .042, zc + .022), .0088, .014, "laton", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "laton", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "jade2", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.1, .096), (-.205, .096), (-.2, .112), (-.106, .112)], .026, "goma", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_shd(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "jade", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.0008); o.cil((.0345, .05, .006), .0058, .008, "marfil", "x", 14, b=.002)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "acero"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "laton", "grafito")
    # -- subfusil Meandro (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .066, .0134, .016), (-.056, 0, .0665, .0176, .0202), (.1, 0, .068, .0186, .0206), (.112, 0, .068, .0184, .0202)]; piel(o, C, "gris", 28, E, "y"); [junta(o, C, y) for y in (-.048, .105)]; placa(o, C, -.042, .01, 0, 34, "jade")
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "jade2", .004); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "jade", .0045); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "laton", .0015); [rombo(o, disco((s * .0154, .055, .032), (0, s, 0), (0, 0, 1), .0105), "blanco", .0002, "marca") for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "acero"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "laton"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero")
    marco(o, [(-.062, .084), (-.062, .056), (-.11, .046), (-.205, .002), (-.226, .002), (-.226, .084)], .0095, .0195, "jade2", .003); piel(o, [(-.2, 0, .078, .0095, .0095), (-.194, 0, .078, .012, .012), (-.1, 0, .078, .012, .012), (-.094, 0, .078, .0095, .0095)], "jade", 20, 2.6, "y"); piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "goma", 22, 3.4, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "jade2", b=.0012); G = [(.112, 0, .068, .018, .0196), (.118, 0, .068, .0198, .021), (.22, 0, .068, .0194, .0204), (.268, 0, .068, .0145, .0152)]; piel(o, G, "jade", 28, E, "y"); [junta(o, G, y) for y in (.123, .25)]; nivel(o, G, .14, .2, 2, .004, .62); placa(o, G, .208, .242, 0, 30, "marfil")
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "laton", 18, 2.8); o.volver(); o.cil((0, .28, BS), .0072, .04, "acero", "y", 18); boca(o, .29, BS, .0066, .037); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_shd(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "marfil", "x", 14, b=.002)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Vertedero: recipiente a presión
    o = T.en("launcher"); z = .07; R = .046; torno(o, (0, 0, z), [(R - .01, -.35), (R - .002, -.335), (R, -.31), (R, .43), (R + .004, .45), (R + .012, .475), (R + .013, .505), (R + .006, .52), (R - .005, .52), (R - .006, .47)], "jade", "y", 38); o.cil((0, .47, z), .041, .004, "negro", "y", 28); o.torno((0, -.34, z), [(R - .012, .0), (R - .003, .0), (R + .015, -.05), (R + .013, -.056), (R + .006, -.054)], "gris", "y", 30, cerrado=True); o.cil((0, -.348, z), .035, .004, "negro", "y", 24)
    for y, m in ((-.3, "gris"), (-.13, "laton"), (.07, "laton"), (.25, "gris"), (.42, "gris")): torno(o, (0, y, z), [(R - .001, -.008), (R + .0055, -.007), (R + .0055, .007), (R - .001, .008)], m, "y", 36); [o.bulon((math.cos(a) * (R + .005), y, z + math.sin(a) * (R + .005)), (math.cos(a), 0, math.sin(a)), "acero", .0042, .0026) for a in (math.pi * (k + .5) / 6 for k in range(12))] if m == "gris" else None
    o.cil((0, .335, z), R + .0012, .13, "marfil", "y", 38, b=.0008); o.cil((0, .165, z), R + .003, .11, "goma", "y", 34, b=.001); [torno(o, (0, .12 + i * .01, z), [(R + .002, -.002), (R + .0045, 0), (R + .002, .002)], "goma", "y", 30) for i in range(10)]
    for s in (1, -1): presa(o, disco((s * (R + .0016), .335, z), (0, s, 0), (0, 0, 1), .026), "marca", .0014); visor_nivel(o, (s * (R + .003), -.1, z), (s * (R + .003), .04, z), .0062, .8)
    c = V((-.012, -.215, z + R + .02)); tor(o, c, .02, .003, "naranja", "z", 24, 7); [o.tubo([c, c + V([math.cos(a) * .02, math.sin(a) * .02, 0])], .0022, "naranja", 6) for a in (2 * math.pi * i / 5 for i in range(5))]; o.tubo([(-.012, -.215, z + R - .004), c], .0045, "acero", 10)
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "marfil", "y", 28); [torno(o, (0, .5, z), [(.0338, y), (.0338, y + .006)], "laton", "y", 28) for y in (.012, .024)]; o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "jade2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "jade2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Gota
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.13, b - .022), (.12, b - .032), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "jade", .0036); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0165), (-.05, b - .0165)], .0258, "laton", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "acero", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "marfil", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [visor_nivel(o, (s * .0126, .066, b - .0245), (s * .0126, .108, b - .0245), .0028, .6) for s in (1, -1)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0106, .0098)]; piel(o, S, "gris", 26, E, "y"); placa(o, S, .036, .108, 0, 34, "jade", .0009, 6, .0006); [rombo(o, disco((s * .0142, .072, 0), (0, s, 0), (0, 0, 1), .0062), "blanco", .0002, "marca") for s in (1, -1)]; [o.caja((s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "grafito", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0045, .034, .008, "laton"); o.caja((0, .112, .0142), (.0032, .008, .0048), "laton", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "laton", .001)
    cargador_shd(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "acero")
    # -- brazo: guante y manga compartidos; lamas de laca, la manguera y el visor de nivel
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_shd"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y, d=0.: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) + (d if k > 2 else 0) for k in range(1, 5)))
    for i, (a, b) in enumerate(((.058, .118), (.108, .168), (.158, .216), (.206, .266))): cascara(o, [I(a, .0034), I(a + .012, .003), I(b - .012, .0008), I(b, 0.)], "jade", 6, 174, .0052, 28, 2.2, "y", .0024); o.tubo([en_piel([I(a, .0034), I(b, 0.)], a + .001, g, .0052, 2.2) for g in np.linspace(8, 172, 19)], .0012, "laton", 6)
    o.mover(mat(None, (0, .146, .047))); o.caja((0, 0, 0), (.03, .1, .008), "grafito", b=.0024); visor_nivel(o, (0, -.036, .0045), (0, .034, .0045), .0048, .66); [o.caja((.0095, -.03 + i * .01, .0044), (.004, .0012, .0006), "marfil") for i in range(7)]; o.volver(); manguera(o, [(-.03, .06, .028), (-.037, .1, .03), (-.036, .17, .026), (-.028, .25, .02)], .0044, 5)
    return T.o
