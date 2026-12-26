"""Armas y brazos en primera persona de ZAL: hierro remachado, nogal y latón, todo a la vista para arreglarlo con un martillo; manómetros,
bocas de chimenea y la rueda dentada con la fábrica en cada pieza grande. Comparte medidas, piezas chicas y armado con armas.py; `verde`,
`bronce`… son los nombres que usan las piezas compartidas, vestidos con los colores de Albión."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from zal_obreros import MATS as M0, engranaje, tiras, reloj, remaches
from nas_yanakuna import caja, torno, disco, en_plano, lienzo
from armas_shd import P, junta
from armas_hsn import placa_
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["hierro"].update(c=(58, 58, 59), c2=(48, 48, 50), g=.45, r=.44, pan=1.6, pl=.2); MATS["grafito"].update(g=.35, pan=1.6, pl=.25); MATS["madera"].update(r=.4, c=(112, 62, 34), c2=(76, 40, 23), cm=.16, cb=.03); MATS["laton"].update(g=.35, c=(178, 132, 62))
MATS["gris"] = dict(c=(74, 76, 72), c2=(62, 64, 61), cm=.5, cu=.5, cb=.15, r=.46, me=.5, g=.45, s=.8, ba=0., pan=1.6, pl=.25, fi=(150, 146, 134)); MATS["acero"].update(g=.4)
MATS.update(verde=MATS["cuero"], verde2=MATS["cuero2"], bronce=MATS["laton"], savia=MATS["correa"], corteza=MATS["cuero2"], laurel=dict(MATS["insignia"]), tela=MATS["tweed"], tela2=MATS["tweed2"], malla=MATS["tweed2"], oro=MATS["laton"])
E = 3.


def rem(o, S, Y, A, m="laton", r=.0021):
    """Remaches sobre la curva, a los dos lados."""
    for y in Y:
        for a in A:
            for c in (a, 180 - a): p = P(S, y, c, -.0002); o.bulon(p, P(S, y, c, .01) - p, m, r, r * .7)


def zuncho(o, S, y, w=.0055, m="laton", n=4):
    """Fleje de latón alrededor de la pieza, con su remache a cada lado."""
    junta(o, S, y, m, w, .0014); [o.bulon(P(S, y, c, .0012), P(S, y, c, .02) - P(S, y, c), "hierro", .0018, .0012) for c in (20, 160, -30, 210)[:n]]


def sello(o, c, s, R, m="laton", f=None): engranaje(o, disco(c, (0, s, 0), (0, 0, 1), R), .0002, .0002, m, f)
def boca(o, y, z, r, L=.045, m="laton"):
    """Boca de chimenea: collar, caña con ventanas y el labio vuelto."""
    torno(o, (0, y, z), [(r, 0), (r * 1.75, .001), (r * 1.75, L * .14), (r * 1.4, L * .18), (r * 1.4, L * .66), (r * 1.7, L * .74), (r * 2.05, L * .92), (r * 1.95, L), (r * .95, L), (r * .85, L * .7)], m, "y", 26); o.cil((0, y + L * .74, z), r * .9, .0016, "negro", "y", 16)
    for i in range(3): [caja(o, (math.cos(a) * r * 1.36, y + L * (.26 + .15 * i), z + math.sin(a) * r * 1.36), (r * .24, L * .085, r * .7), "negro", b=.0004, r=rot("y", -math.degrees(a))) for a in (0, math.pi * .33, math.pi * .67, math.pi)]


def puno(o, y, z, ang, L, w):
    empunadura(o, y, z, ang, L, w, "madera", "laton", "hierro"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for s in (1, -1): torno(o, (s * w * .53, 0, -L * .46), [(.0098, 0), (.0102, s * .0008), (.0092, s * .0016), (.0005, s * .0018)], "hierro", "x", 20); sello(o, (s * (w * .53 + .0017), 0, -L * .46), s, .0086); [o.bulon((s * w * .545, .002, -L * q), (s, 0, 0), "laton", .0024, .0014) for q in (.2, .78)]
    o.volver()


def culata(o, z=0.):
    """Culata de nogal con cantonera de latón, carrillera de cuero cosida y un trapo colorado atado."""
    A = [(-.242, 0, .034 + z, .0155, .053), (-.225, 0, .036 + z, .0165, .052), (-.17, 0, .05 + z, .0155, .037), (-.12, 0, .064 + z, .0135, .021), (-.085, 0, .071 + z, .0125, .0145), (-.062, 0, .074 + z, .0135, .0165)]; piel(o, A, "madera", 30, 2.7, "y"); zuncho(o, A, -.078, .006); zuncho(o, A, -.226, .009)
    for s in (1, -1): sello(o, P(A, -.192, 0 if s > 0 else 180, .0008), s, .0165); [o.malla([P(A, -.158 + i * .0045 + k, (-34 if s > 0 else 214) , .0004), P(A, -.1565 + i * .0045 + k, (-34 if s > 0 else 214), .0004), P(A, -.1565 + i * .0045, (-8 if s > 0 else 188), .0004), P(A, -.158 + i * .0045, (-8 if s > 0 else 188), .0004)][::s], [(0, 1, 2, 3)], "k_blanco") for i in range(4) for k in (.002,)]
    cascara(o, [(y, *(np.interp(y, [a[0] for a in A], [a[k] for a in A]) for k in range(1, 5))) for y in np.linspace(-.205, -.13, 5)], "cuero", 28, 152, .0042, 14, 2.7, "y", .0014); [o.tubo([P(A, y, a, .0043) for y in np.linspace(-.202, -.133, 7)], .0008, "venda", 5) for a in (33, 147)]
    piel(o, [(-.258, 0, .033 + z, .0145, .053), (-.254, 0, .033 + z, .0168, .056), (-.243, 0, .034 + z, .0168, .056), (-.238, 0, .034 + z, .015, .053)], "laton", 26, 3.2, "y"); [o.bulon((0, -.2585, .033 + z + k), (0, -1, 0), "hierro", .003, .0016) for k in (.034, -.034)]
    for i in range(3): o.tubo([P(A, -.104 + i * .0042, a, .0012) for a in np.linspace(0, 360, 25)], .0027, "rojo", 6)
    a = V(P(A, -.1, 180, .003)); [lienzo(o, lambda u, v, d, k=k: a + V([-.004 - .003 * math.sin(v * 4) - d, (u - .5) * .009 + k * .009 * (1 - v), -.036 * (1 - v) - .002 * k]), "rojo", 2, 5, .0016) for k in (-1, .6)]


def cargador_zal(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "hierro", "gris", "laton", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for s in (1, -1): sello(o, (s * (w * .5 + .0006), 0, L * .16), s, min(d * .26, L * .09), "k_blanco", "k_rojo"); o.caja((s * (w * .5 + .0003), 0, -L * .1), (.0016, d * .16, L * .2), "negro", b=.0004); [o.cil((s * (w * .5 + .0006), 0, -L * (.03 + .045 * i)), d * .06, .0014, "laton", "x", 10) for i in range(4)]
    o.volver()


def construir():
    T = Taller("ZAL"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, 0, .0735, .0142, .0172), (-.06, 0, .0725, .02, .0242), (.13, 0, .073, .0224, .0248), (.146, 0, .074, .0226, .0242)]
    piel(o, C, "hierro", 30, E, "y"); zuncho(o, C, -.052, .004); zuncho(o, C, .138, .005); rem(o, C, np.linspace(-.036, .016, 4), (22,)); rem(o, C, (.105, .122), (22, -22)); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "gris", b=.001)
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "gris", .0055); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "laton", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "hierro", .004); [sello(o, (s * .0164, .06, .035), s, .0155, "laton") for s in (1, -1)]; [o.bulon((s * .0163, y, z), (s, 0, 0), "laton", .0022, .0014) for s in (1, -1) for y in (.03, .09) for z in (.05, .021)]
    guardamonte(o, -.012, .03, .034, .008, "laton"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "madera", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "laton"); tornillos(o, [(-.043, .0535), (.026, .052)], .0163, "acero")
    o.tubo([(-.0215, .03, .08), (-.031, .03, .084), (-.0335, .024, .086)], .0022, "cobre", 7); reloj(o, (-.0345, .0185, .0865), .0105, "y", -1)                      # manómetro mirando al que tira
    # -- fusil Sheffield
    T.en("rifle"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .0745, .0238, .0258), (.27, 0, .0745, .0232, .025), (.33, 0, .0748, .0205, .0218), (.37, 0, .075, .0162, .0172)]; piel(o, G, "madera", 32, E, "y"); [zuncho(o, G, y) for y in (.16, .262, .35)]; [placa_(o, G, .19, .234, c, 15, "hierro", .0011, 8, .0006) for c in (0, 180)]; rem(o, G, (.195, .212, .229), (9, -9), "laton", .0018); riel(o, .15, .372, RIEL); o.caja((0, .26, .096), (.0135, .22, .009), "hierro", b=.0015)
    o.tubo([(-.0255, .15, .083), (-.0265, .2, .085), (-.0245, .3, .085), (-.019, .372, .083)], .0026, "cobre", 7); [o.caja((-.0255 + .0025 * i, .172 + .13 * i, .0848), (.005, .006, .0085), "laton", b=.001) for i in (0, 1)]
    o.cil((0, .41, BORE), .0088, .09, "acero", "y", 18); [o.torno((0, y, BORE), [(.0085, -.004), (.0126, -.003), (.0126, .003), (.0085, .004)], "laton", "y", 22) for y in (.386, .425)]; boca(o, .436, BORE, .0078); piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.32, 0, .046, .0145, .0115), (.336, 0, .05, .011, .008)], "cuero", 22, 3., "y"); [o.tubo([(math.cos(a) * .0148, y, .0445 + math.sin(a) * .0122) for a in np.linspace(math.pi, 2 * math.pi, 11)], .0009, "venda", 5) for y in (.2, .31)]; culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Locomotora
    o = T.en("lmg"); G = [(.146, 0, .072, .023, .025), (.152, 0, .0715, .0258, .0276), (.262, 0, .0715, .0258, .0274), (.284, 0, .073, .0224, .0238)]; piel(o, G, "hierro", 32, E, "y"); [zuncho(o, G, y) for y in (.16, .262)]; rem(o, G, np.linspace(.178, .246, 5), (30, -24), "laton", .0021); riel(o, .15, .284, RIEL); o.caja((0, .216, .0965), (.0135, .13, .008), "hierro", b=.0015); [sello(o, P(G, .212, 2 if s > 0 else 178, .001), s, .0155, "k_blanco", "k_rojo") for s in (1, -1)]
    o.cil((0, .375, BORE), .0115, .2, "acero", "y", 18); torno(o, (0, 0, BORE), [(.02, .284), (.0285, .29), (.0285, .452), (.018, .462), (.0118, .462)], "gris", "y", 30); [o.tubo([(math.cos(a) * .0288, .298, BORE + math.sin(a) * .0288), (math.cos(a) * .0288, .446, BORE + math.sin(a) * .0288)], .0022, "hierro", 6) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]; [torno(o, (0, y, BORE), [(.028, -.0045), (.0322, -.0035), (.0322, .0035), (.028, .0045)], "laton", "y", 30) for y in (.294, .345, .398, .449)]
    o.torno((-.0, .32, BORE + .028), [(.004, 0), (.0052, .004), (.0052, .009), (.0036, .011), (.0036, .015), (.0062, .017), (.0062, .02), (.0005, .021)], "laton", "z", 14); boca(o, .478, BORE, .0098, .052)                    # tapón de vapor
    [(o.tubo([(s * .015, .312, .036), (s * .017, .2, .034)], .0042, "acero", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "laton", 8); o.cil((-.034, .2025, .128), .0085, .062, "madera", "y", 14, b=.002); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "hierro", 20, 5.); o.torno((-.026, 0, -.104), [(.0005, 0), (.052, .0005), (.058, .006), (.058, .046), (.052, .0515), (.0005, .052)], "laton", "x", 38, tapas=False); [tor(o, (s * .0215, 0, -.104), .0565, .0024, "hierro", "x", 38, 7) for s in (1, -1)]
    for s in (1, -1): sello(o, (s * .0262, 0, -.104), s, .03, "k_blanco", "k_rojo"); [o.bulon((s * .0258, math.cos(a) * .0445, -.104 + math.sin(a) * .0445), (s, 0, 0), "hierro", .0028, .0018) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]
    [caja(o, (0, math.cos(a) * .0578, -.104 + math.sin(a) * .0578), (.034, .0035, .0065), "hierro", b=.0008, r=rot("x", math.degrees(a))) for a in np.linspace(-math.pi * .85, -math.pi * .15, 7)]
    # -- rifle Highlands: nogal de punta a punta y catalejo de latón
    o = T.en("sniper"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .074, .0236, .026), (.34, 0, .0745, .022, .0236), (.5, 0, .075, .0155, .0165)]; piel(o, G, "madera", 32, E, "y"); [zuncho(o, G, y) for y in (.16, .3, .42, .492)]
    for s in (1, -1):
        c0 = 0 if s > 0 else 180
        for i in range(7):
            for j in range(4): y, a = .182 + i * .0125 + (j % 2) * .006, c0 + s * (-24 + j * 12); L = [P(G, y - .0052, a, .0004), P(G, y, a - s * 5, .0004), P(G, y + .0052, a, .0004), P(G, y, a + s * 5, .0004)]; o.malla(L if s > 0 else L[::-1], [(0, 1, 2, 3)], "cuero2")     # picado de la madera
    o.torno((0, 0, BORE), [(.0112, .4), (.0102, .575), (.0092, .72)], "acero", "y", 20); [o.torno((0, y, BORE), [(.0095, -.005), (.0136, -.004), (.0136, .004), (.0095, .005)], "laton", "y", 20) for y in (.56, .655)]; boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL)
    piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.35, 0, .047, .0145, .0115), (.37, 0, .052, .011, .008)], "cuero", 22, 3., "y"); [o.tubo([(s * .012, .5, .06), (s * .02, .58, .05), (s * .021, .65, .048)], .0036, "acero", 8) for s in (1, -1)]
    zc, yc = VISOR["rifle"]; torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "laton", "y", 32); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .006, "hierro", "y", 30, b=.001) for y, r in ((.018, .0202), (.058, .0202), (.168, .0268), (.216, .0268))]; o.cil((0, yc + .099, zc), .0176, .058, "cuero2", "y", 28, b=.0008); o.tubo([(0, yc + y, zc - .0176) for y in np.linspace(.073, .125, 5)], .0008, "venda", 5)
    o.cil((0, yc + .042, zc + .022), .0088, .014, "hierro", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "hierro", "x", 18, b=.0015); o.cil((0, yc + .042, zc + .0295), .0072, .002, "laton", "z", 16); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "gris", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.13, .088), (-.215, .088), (-.21, .112), (-.136, .108)], .024, "cuero", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_zal(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "hierro", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "laton", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "acero", "x", 12, b=.0008); o.torno((.033, .05, .006), [(.0005, 0), (.0052, .0014), (.0068, .0055), (.0052, .0096), (.0005, .011)], "laton", "x", 16, tapas=False)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "acero"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "laton", "hierro")
    # -- subfusil Deshollinador (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .066, .0134, .016), (-.056, 0, .0665, .0176, .0202), (.1, 0, .068, .0186, .0206), (.112, 0, .068, .0184, .0202)]; piel(o, C, "hierro", 28, E, "y"); [zuncho(o, C, y, .004) for y in (-.048, .104)]; rem(o, C, np.linspace(-.034, .02, 4), (20,), "laton", .0019)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "gris", .004); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "hierro", .0045); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "laton", .0015); [sello(o, (s * .0154, .055, .031), s, .012, "laton") for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "laton"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "laton"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero")
    marco(o, [(-.062, .084), (-.062, .056), (-.11, .046), (-.205, .002), (-.226, .002), (-.226, .084)], .0095, .0195, "madera", .003); piel(o, [(-.2, 0, .078, .0095, .0095), (-.194, 0, .078, .012, .012), (-.1, 0, .078, .012, .012), (-.094, 0, .078, .0095, .0095)], "cuero", 20, 2.6, "y"); [o.tubo([(math.cos(a) * .0124, y, .078 + math.sin(a) * .0124) for a in np.linspace(0, 2 * math.pi, 17)], .0011, "venda", 5) for y in (-.186, -.147, -.108)]; piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "laton", 22, 3.2, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "hierro", b=.0012); G = [(.112, 0, .068, .018, .0196), (.118, 0, .068, .0198, .021), (.18, 0, .068, .0196, .0207), (.198, 0, .068, .0165, .0172)]; piel(o, G, "madera", 28, E, "y"); [zuncho(o, G, y) for y in (.124, .182)]
    o.torno((0, 0, BS), [(.012, .195), (.0165, .198), (.0165, .278), (.012, .282)], "hierro", "y", 24); [caja(o, (math.cos(a) * .0163, .21 + i * .018, BS + math.sin(a) * .0163), (.003, .011, .0062), "negro", b=.0012, r=rot("y", -math.degrees(a))) for i in range(4) for a in (math.pi * k / 4 for k in range(8))]; [torno(o, (0, y, BS), [(.016, -.003), (.0184, -.002), (.0184, .002), (.016, .003)], "laton", "y", 24) for y in (.2, .277)]
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "laton", 18, 2.8); o.volver(); o.cil((0, .28, BS), .0072, .04, "acero", "y", 18); boca(o, .286, BS, .0066, .041); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_zal(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "hierro", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "acero", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "laton", "x", 14, b=.002)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Martillo de Ned
    o = T.en("launcher"); z = .07; R = .046; torno(o, (0, 0, z), [(R - .01, -.35), (R - .002, -.335), (R, -.31), (R, .43), (R + .004, .45), (R + .014, .48), (R + .015, .508), (R + .006, .52), (R - .005, .52), (R - .006, .47)], "laton", "y", 40); o.cil((0, .47, z), .041, .004, "negro", "y", 28); o.torno((0, -.34, z), [(R + .006, -.054), (R + .013, -.056), (R + .015, -.05), (R - .003, .0), (R - .012, .0)], "hierro", "y", 30, cerrado=True); o.cil((0, -.348, z), .035, .004, "negro", "y", 24); tor(o, (0, .512, z), R + .011, .0045, "hierro", "y", 36, 8)
    for y in (-.29, -.14, .0, .1, .262, .402): torno(o, (0, y, z), [(R - .001, -.0085), (R + .0052, -.0075), (R + .0052, .0075), (R - .001, .0085)], "hierro", "y", 38); [o.bulon((math.cos(a) * (R + .005), y, z + math.sin(a) * (R + .005)), (math.cos(a), 0, math.sin(a)), "laton", .0028, .0018) for a in np.linspace(0, 2 * math.pi, 15)[:-1]]
    torno(o, (0, 0, z), [(R - .001, .12), (R + .0045, .124), (R + .0045, .238), (R - .001, .242)], "madera", "y", 38); torno(o, (0, 0, z), [(R - .001, -.268), (R + .0035, -.265), (R + .0035, -.165), (R - .001, -.162)], "cuero", "y", 38); [engranaje(o, lambda x, y, d, s=s: V([s * math.cos(y * .72) * (R + .0006 + d), .331 + s * x * .034, z + math.sin(y * .72) * (R + .0006 + d)]), 0., .0004, "k_blanco", "k_rojo") for s in (1, -1)]
    o.tubo([(-R - .004, -.12, z + .02), (-R - .01, -.06, z + .024), (-R - .01, .05, z + .024), (-R - .005, .12, z + .02)], .003, "cobre", 7); o.tubo([(-R - .01, -.03, z + .024), (-R - .014, -.045, z + .036)], .0028, "cobre", 7); reloj(o, (-R - .015, -.05, z + .042), .0145, "y", -1)
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "hierro", "y", 28); torno(o, (0, .5, z), [(.0337, .01), (.0337, .024)], "k_rojo", "y", 28); torno(o, (0, .5, z), [(.0118, .098), (.0145, .1), (.0145, .108), (.0005, .11)], "laton", "y", 20); o.caja((0, -.17, z - R - .008), (.05, .11, .02), "cuero", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "gris", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "gris", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "hierro", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "hierro", b=.002)
    # -- pistola Bulón
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.13, b - .022), (.12, b - .032), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "hierro", .0036); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0165), (-.05, b - .0165)], .0258, "laton", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "laton", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "hierro", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "acero", b=.0008) for s in (1, -1)]; [o.bulon((s * .0124, y, b - .0235), (s, 0, 0), "laton", .0021, .0014) for s in (1, -1) for y in (.066, .08, .094, .108)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14); o.tubo([(0, -.03, b - .13), (0, -.045, b - .137), (0, -.055, b - .128)], .0022, "laton", 6)
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0106, .0098)]; piel(o, S, "gris", 26, E, "y"); [sello(o, (s * .0133, .07, 0), s, .0085) for s in (1, -1)]; junta(o, S, .114, "laton", .004, .0008); [o.caja((s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "hierro", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0045, .034, .008, "laton"); o.caja((0, .112, .0142), (.0032, .008, .0048), "laton", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "laton", .001)
    cargador_zal(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "acero")
    # -- brazo: guante y manga compartidos; guantelete de soldador remachado y el reloj de fichar
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_zal"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y, d=0.: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) + (d if k > 2 else 0) for k in range(1, 5)))
    cascara(o, [I(y, d) for y, d in ((.13, .0014), (.142, .0026), (.18, .0026), (.215, .0018), (.262, .001))], "cuero", 0, 359.9, .0045, 36, 2.2, "y", .0022); K = [I(.05, .0072), I(.27, .0058)]; Q = lambda y, g, d=0.: V(en_piel(K, y, g, d, 2.2))
    cascara(o, [I(y, .0066) for y in (.156, .18, .21, .238)], "gris", 38, 142, .0032, 18, 2.2, "y", .0012); [o.bulon(Q(y, g, .0022), Q(y, g, .03) - Q(y, g), "laton", .0024, .0018) for y in (.162, .197, .232) for g in (46, 134)]; [o.tubo([Q(y, g, .0003) for g in np.linspace(0, 360, 27)], .0009, "venda", 5) for y in (.1375, .256)]
    for y in (.15, .245): cascara(o, [I(y - .0045, .006), I(y + .0045, .006)], "correa", 0, 359.9, .0022, 30, 2.2, "y", .0006); p = Q(y, 160, .0025); o.caja(p, (.004, .013, .013), "laton", b=.001)
    q = lambda u, v, d: V(en_piel([I(.05, 0), I(.13, 0)], .056 + .068 * v, 180 - 360 * u, .0026 + d, 2.2)); lienzo(o, q, "tweed", 30, 4, .003); tiras(o, q, [(i + .5) / 9 for i in range(9)], [.3, .8], "t_claro", (.007, .03), .0018, 30, 4); tiras(o, q, [i / 9 for i in range(9)], [.55], "t_rojo", (.004, .017), .0018, 30, 4)
    o.mover(mat(None, (.0, .197, .0422))); torno(o, (0, 0, 0), [(.0165, -.003), (.0178, .001), (.0178, .0052), (.0158, .0064), (.0146, .0052)], "laton", "z", 28); D = disco((0, 0, .0054), (1, 0, 0), (0, 1, 0), .0148); o.malla([D(math.cos(a), math.sin(a), 0) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], [tuple(range(24))], "k_blanco"); [o.malla([D(math.cos(a - .05) * .78, math.sin(a - .05) * .78, .0002), D(math.cos(a - .05) * .93, math.sin(a - .05) * .93, .0002), D(math.cos(a + .05) * .93, math.sin(a + .05) * .93, .0002), D(math.cos(a + .05) * .78, math.sin(a + .05) * .78, .0002)], [(0, 1, 2, 3)], "k_negro") for a in np.linspace(0, 2 * math.pi, 13)[:-1]]
    engranaje(o, lambda x, y, d: D(x * .34, -.32 + y * .34, d), .0002, .0001, "laton", None); o.tubo([(0, 0, .0062), (.0, .0105, .0062)], .0006, "k_negro", 5); o.tubo([(0, 0, .0062), (-.0062, .004, .0062)], .0008, "k_rojo", 5); o.cil((0, .0205, .002), .0026, .006, "laton", "y", 10); o.volver()
    return T.o
