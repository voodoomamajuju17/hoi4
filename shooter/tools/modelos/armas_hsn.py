"""Armas y brazos en primera persona de HSN: cascos blancos con la cubierta verde agua, branquias, ojos de buey con aro de oro, bocas
octogonales como las de los tubos de a bordo y cabo dado vuelta en culatas y puños. Comparte medidas, piezas chicas y armado con
armas.py; `verde`, `bronce`… son los nombres que usan las piezas compartidas, vestidos con los colores de Alta Mar."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from hsn_marineros import MATS as M0, gaviota, tridente
from nas_yanakuna import caja, torno, disco
from shd_caudales import manguera
from armas_shd import P, junta, placa
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["blanca"].update(pan=1.7, cm=.5, r=.3, c=(186, 192, 186), c2=(170, 178, 172)); MATS["mar"].update(pan=1.7, r=.27); MATS["gris"].update(pan=1.6, pl=.25); MATS["oro"].update(c=(158, 120, 56), r=.34, fi=(218, 180, 108)); MATS["grafito"].update(g=.35, pan=1.6, pl=.25); MATS["insignia"].update(c=(178, 138, 66)); MATS["agua"].update(em=.22)
MATS["laton"] = MATS["oro"]
MATS.update(verde=MATS["mar"], verde2=MATS["mar2"], bronce=MATS["oro"], savia=MATS["brasa"], corteza=MATS["goma"], laurel=dict(MATS["insignia"]), tela=dict(MATS["tela"], cm=.5))
E = 3.


def ojo(o, q, s, r=.0085):
    """Ojo de buey: aro de oro con cuatro bulones y vidrio encendido, mirando al costado s."""
    q = V(q, float); n = (s, 0, 0); torno(o, q, [(r * .72, s * .0002), (r * .74, s * .0018), (r, s * .0018), (r * 1.06, 0)], "oro", "x", 22); o.cil(q + V([s * .0006, 0, 0]), r * .75, .0008, "agua", "x", 18)
    [o.bulon(q + V([s * .0018, math.cos(a) * r * .87, math.sin(a) * r * .87]), n, "acero", r * .1, r * .07) for a in (math.pi * (k + .5) / 3 for k in range(6))]


def branquias(o, S, y, a=4, n=5, paso=.0092, h=.0125):
    for g in (a, 180 - a): [caja(o, P(S, y + i * paso, g, .0004), (.0024, .0036, h * (1 - .09 * abs(i - (n - 1) / 2))), "negro", b=.0006, r=rot("x", -24)) for i in range(n)]


def cubierta(o, S, y0, y1, w=42, m="mar"):
    """El lomo de color, con un filete de oro a cada lado."""
    placa_(o, S, y0, y1, 90, w, m); [o.tubo([P(S, y, 90 + s * (w + 1.5), .0009) for y in np.linspace(y0, y1, 12)], .0011, "oro", 6) for s in (1, -1)]


def placa_(o, S, y0, y1, c, w, m, d=.0014, n=12, labio=.001): cascara(o, [(q, *(np.interp(q, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 5))) for q in np.linspace(y0, y1, 5)], m, c - w, c + w, d, n, E, "y", labio)


def camisa(o, y0, y1, z, r, n=3, m="blanca"):
    """Camisa con ojos de buey a los lados."""
    o.torno((0, 0, z), [(r * .78, y0), (r, y0 + .003), (r, y1 - .003), (r * .78, y1)], m, "y", 28); [o.torno((0, y, z), [(r * .95, -.0036), (r * 1.13, -.0028), (r * 1.13, .0028), (r * .95, .0036)], "oro", "y", 28) for y in (y0 + .006, y1 - .006)]
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; [ojo(o, (s * (r - .0002), y, z), s, min(r * .56, (y1 - y0) / n * .4)) for s in (1, -1)]; o.torno((0, y, z), [(r * .98, -.0008), (r * 1.02, 0), (r * .98, .0008)], "mar2", "y", 24) if i else None


def boca(o, y, z, r, L=.045):
    """Boca octogonal de acero, con el aro de oro atrás."""
    o.torno((0, y, z), [(r, 0), (r * 1.7, .002), (r * 1.7, L * .55), (r * 2.05, L * .66), (r * 2.05, L * .94), (r * 1.8, L), (r * .9, L), (r * .85, L * .7)], "gris", "y", 8); o.cil((0, y + L * .74, z), r * .92, .0016, "negro", "y", 16); o.torno((0, y + .002, z), [(r * 1.5, -.003), (r * 1.95, -.002), (r * 1.95, .002), (r * 1.5, .003)], "oro", "y", 22)
    for i in range(3): [o.caja((s * r * 1.56, y + L * (.14 + .13 * i), z), (r * .3, L * .07, r * 1.1), "negro", b=.0004) for s in (1, -1)]; o.caja((0, y + L * (.14 + .13 * i), z + r * 1.56), (r * 1.1, L * .07, r * .3), "negro", b=.0004)


def puno(o, y, z, ang, L, w):
    empunadura(o, y, z, ang, L, w, "goma", "oro", "mar2"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for s in (1, -1): gaviota(o, disco((s * (w * .56 + .0008), .0, -L * .46), (0, s, 0), (0, 0, 1), .0115), "insignia", .0002); [o.tubo([(s * w * .55, -.013, -L * q), (s * w * .55, .013, -L * (q - .03))], .0011, "grafito", 5) for q in (.66, .72, .78)]
    o.volver()


def cabo(o, y0, y1, z, rx, rz, n, m="cabo", x=0.):
    """Vueltas de cabo apretadas alrededor de un tramo."""
    r = (y1 - y0) / n / 2
    for i in range(n): y = y0 + r * (2 * i + 1); o.tubo([(x + math.cos(a) * rx, y + r * .5 * math.sin(a), z + math.sin(a) * rz) for a in np.linspace(0, 2 * math.pi, 19)], r * 1.04, m, 6)


def culata(o, z=0., largo=0.):
    """Culata llena como un casco de bote, con la aleta de oro abajo y el cabo dado vuelta en la muñeca."""
    A = [(-.062, 0, .074 + z, .0135, .0165), (-.085, 0, .071 + z, .0125, .0145), (-.12, 0, .064 + z, .0135, .02), (-.17, 0, .05 + z, .0155, .036), (-.23, 0, .038 + z, .0165, .05), (-.242, 0, .036 + z, .0155, .05)][::-1]; piel(o, A, "blanca", 28, 2.7, "y"); placa_(o, A, -.238, -.132, 90, 44, "mar"); [o.tubo([P(A, y, 90 + s * 46, .0009) for y in np.linspace(-.238, -.132, 9)], .0011, "oro", 6) for s in (1, -1)]
    placa_(o, A, -.236, -.17, 270, 60, "mar2"); cabo(o, -.112, -.074, .068 + z, .0142, .0168, 8); [junta(o, A, y, "oro") for y in (-.12, -.238)]
    for a, s in ((2, 1), (178, -1)): ojo(o, P(A, -.203, a, .0012), s, .0135)
    piel(o, [(-.264, 0, .034 + z, .0145, .053), (-.258, 0, .034 + z, .0165, .0565), (-.246, 0, .034 + z, .0165, .056), (-.238, 0, .034 + z, .015, .053)], "goma", 24, 3.4, "y"); tor(o, (0, -.206, -.008 + z), .0085, .0022, "oro", "x", 18, 7)


def cargador_hsn(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "gris", "mar", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for s in (1, -1): prisma(o, [(-d * .24, -L * .28), (d * .24, -L * .28), (d * .27, -L * .24), (d * .27, L * .14), (d * .2, L * .24), (-d * .2, L * .24), (-d * .27, L * .14), (-d * .27, -L * .24)], .0026, "blanca", .0007, s * w * .5); [o.caja((s * (w * .5 + .0014), 0, L * (.15 - .08 * i)), (.0014, d * .26, L * .03), "agua" if i < 4 else "negro", b=.0004) for i in range(6)]
    o.volver()


def construir():
    T = Taller("HSN"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, 0, .0735, .0142, .0172), (-.06, 0, .0725, .02, .0242), (.13, 0, .073, .0224, .0248), (.146, 0, .074, .0226, .0242)]
    piel(o, C, "blanca", 30, E, "y"); [junta(o, C, y, "oro") for y in (-.052, .137)]; branquias(o, C, -.036); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "mar2", b=.001)
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "mar", .0055); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "oro", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "mar2", .004); [gaviota(o, disco((s * .0164, .06, .034), (0, s, 0), (0, 0, 1), .0165), "blanco", .0002) for s in (1, -1)]
    guardamonte(o, -.012, .03, .034, .008, "acero"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "blanca", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "oro"); tornillos(o, [(-.043, .0535), (.092, .0535), (.026, .052)], .0163, "acero")
    # -- fusil Bitácora
    T.en("rifle"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .0745, .0242, .0262), (.24, 0, .0745, .0244, .0262), (.33, 0, .0748, .0205, .0218), (.37, 0, .075, .0162, .0172)]; piel(o, G, "blanca", 30, E, "y"); [junta(o, G, y, "oro") for y in (.156, .345)]; cubierta(o, G, .166, .335, 40); placa_(o, G, .17, .33, 270, 46, "mar2"); [ojo(o, P(G, y, a, .0012), s, r) for a, s in ((2, 1), (178, -1)) for y, r in ((.186, .0105), (.214, .0105))]; branquias(o, G, .248, 2, 7, .0098, .0135); riel(o, .15, .372, RIEL); o.caja((0, .26, .096), (.0135, .22, .009), "mar2", b=.0015)
    o.cil((0, .41, BORE), .0088, .09, "acero", "y", 18); [o.torno((0, .384 + i * .0135, BORE), [(.0085, -.0045), (.0122, -.0035), (.0122, .0035), (.0085, .0045)], "blanca" if i % 2 else "mar", "y", 20) for i in range(4)]; boca(o, .436, BORE, .0078); piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.32, 0, .046, .0145, .0115), (.336, 0, .05, .011, .008)], "goma", 22, 3., "y"); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Tifón: camisa gorda con ojos de buey
    o = T.en("lmg"); G = [(.146, 0, .072, .023, .025), (.152, 0, .0715, .0262, .028), (.262, 0, .0715, .0262, .0278), (.284, 0, .073, .0224, .0238)]; piel(o, G, "blanca", 30, E, "y"); [junta(o, G, y, "oro") for y in (.158, .266)]; cubierta(o, G, .166, .258, 42); [tridente(o, disco(P(G, .211, a, .0008), (0, s, 0), (0, 0, 1), .0165), "marca", .0004) for a, s in ((0, 1), (180, -1))]; riel(o, .15, .284, RIEL); o.caja((0, .216, .0965), (.0135, .13, .008), "mar2", b=.0015)
    camisa(o, .282, .474, BORE, .0272, 6); cascara(o, [(.292, 0, BORE, .0272, .0272), (.464, 0, BORE, .0272, .0272)], "mar", 56, 124, .0014, 12, 2., "y", .0008); o.cil((0, .492, BORE), .0105, .04, "acero", "y", 18); boca(o, .496, BORE, .0098, .048)
    [(o.tubo([(s * .015, .312, .042), (s * .017, .2, .034)], .0042, "acero", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "acero", 8); cabo(o, .176, .23, .128, .0072, .0072, 9, x=-.034); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine")               # boya de cinta: naranja con el casquete blanco
    o.torno((0, 0, -.102), [(.012, -.034), (.036, -.0325), (.049, -.026), (.053, -.016), (.053, .016), (.049, .026), (.036, .0325), (.012, .034)], "naranja", "x", 34); [o.torno((0, 0, -.102), [(.0515, a - .0045), (.0545, a - .0035), (.0545, a + .0035), (.0515, a + .0045)], "blanca", "x", 34) for a in (-.012, .012)]
    for s in (1, -1): torno(o, (0, 0, -.102), [(.034, s * .0322), (.033, s * .0358), (.0005, s * .0362)], "blanca", "x", 30); tor(o, (s * .0345, 0, -.102), .034, .0022, "oro", "x", 30, 7); gaviota(o, disco((s * .0366, 0, -.103), (0, s, 0), (0, 0, 1), .025), "marca", .0002)
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Catalejo: el anteojo de latón de tres tramos
    o = T.en("sniper"); G = [(.146, 0, .074, .022, .0236), (.152, 0, .074, .024, .0264), (.34, 0, .0745, .022, .0236), (.42, 0, .075, .0155, .0165)]; piel(o, G, "blanca", 30, E, "y"); [junta(o, G, y, "oro") for y in (.158, .35, .412)]; cubierta(o, G, .166, .34, 38); branquias(o, G, .18, 2, 9, .0105, .0135); [ojo(o, P(G, .315, a, .0012), s, .0105) for a, s in ((2, 1), (178, -1))]; o.torno((0, 0, BORE), [(.0112, .4), (.0102, .575), (.0092, .72)], "acero", "y", 20); [o.torno((0, y, BORE), [(.0095, -.006), (.0136, -.005), (.0136, .005), (.0095, .006)], m, "y", 20) for y, m in ((.44, "oro"), (.462, "mar"), (.56, "oro"), (.582, "mar"), (.66, "oro"))]; boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL)
    piel(o, [(.176, 0, .046, .011, .008), (.19, 0, .043, .0145, .012), (.35, 0, .047, .0145, .0115), (.37, 0, .052, .011, .008)], "mar2", 22, 3., "y"); cabo(o, .255, .32, .0445, .0156, .0126, 11); [o.tubo([(s * .012, .43, .06), (s * .02, .54, .05), (s * .021, .64, .048)], .0036, "acero", 8) for s in (1, -1)]
    zc, yc = VISOR["rifle"]; torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .076), (.0185, .078)], "oro", "y", 30); torno(o, (0, yc, zc), [(.0195, .076), (.0222, .08), (.0222, .144), (.021, .146)], "oro", "y", 30); torno(o, (0, yc, zc), [(.0222, .144), (.0258, .149), (.0258, .205), (.0275, .207), (.0275, .216), (.0245, .219), (.0225, .218), (.0225, .2)], "oro", "y", 30); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26)
    [tor(o, (0, yc + y, zc), r, .0017, "mar2", "y", 30, 7) for y, r in ((.077, .0208), (.145, .0238), (.02, .0196))]; cascara(o, [(yc + .155, 0, zc, .0258, .0258), (yc + .2, 0, zc, .0258, .0258)], "mar", 0, 359.9, .0009, 30, 2., "y", .0004); gaviota(o, lambda x, y, d: (math.cos(1.05 - y * .3) * (.0269 + d), yc + .178 + x * .012, zc + math.sin(1.05 - y * .3) * (.0269 + d)), "insignia", .0002)
    o.cil((0, yc + .044, zc + .022), .0088, .014, "blanca", "z", 18, b=.0015); o.cil((.022, yc + .044, zc), .0088, .014, "blanca", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .013), (yc + y - .007, zc - .013)], .024, "mar2", .0015) for y in (.026, .112)]; culata(o); prisma(o, [(-.13, .088), (-.215, .088), (-.21, .112), (-.136, .108)], .024, "goma", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_hsn(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "mar", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.0008); o.cil((.0345, .05, .006), .0058, .008, "naranja", "x", 14, b=.002)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "acero"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "oro", "grafito")
    # -- subfusil Estrella Polar… Cabo (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .066, .0134, .016), (-.056, 0, .0665, .0176, .0202), (.1, 0, .068, .0186, .0206), (.112, 0, .068, .0184, .0202)]; piel(o, C, "blanca", 28, E, "y"); [junta(o, C, y, "oro") for y in (-.048, .105)]; branquias(o, C, -.036, 4, 5, .0088, .011)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "mar2", .004); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "mar", .0045); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "oro", .0015); [gaviota(o, disco((s * .0154, .055, .031), (0, s, 0), (0, 0, 1), .0125), "blanco", .0002) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "acero"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "oro"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero")
    marco(o, [(-.062, .084), (-.062, .056), (-.11, .046), (-.205, .002), (-.226, .002), (-.226, .084)], .0095, .0195, "mar2", .003); piel(o, [(-.2, 0, .078, .0095, .0095), (-.194, 0, .078, .012, .012), (-.1, 0, .078, .012, .012), (-.094, 0, .078, .0095, .0095)], "blanca", 20, 2.6, "y"); cabo(o, -.186, -.13, .078, .0124, .0124, 9); piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "goma", 22, 3.4, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "mar2", b=.0012); G = [(.112, 0, .068, .018, .0196), (.118, 0, .068, .0202, .0214), (.22, 0, .068, .0196, .0206), (.268, 0, .068, .0145, .0152)]; piel(o, G, "blanca", 28, E, "y"); [junta(o, G, y, "oro") for y in (.123, .25)]; cubierta(o, G, .13, .244, 40); [ojo(o, P(G, .222, a, .0012), s, .0085) for a, s in ((2, 1), (178, -1))]; branquias(o, G, .146, 2, 6, .0098, .0115)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "oro", 18, 2.8); o.volver(); o.cil((0, .28, BS), .0072, .04, "acero", "y", 18); boca(o, .29, BS, .0066, .037); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_hsn(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "naranja", "x", 14, b=.002)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Bichero: tubo de torpedos
    o = T.en("launcher"); z = .07; R = .046; torno(o, (0, 0, z), [(R - .01, -.35), (R - .002, -.335), (R, -.31), (R, .43), (R - .004, .45)], "blanca", "y", 38); o.torno((0, .48, z), [(R - .006, -.05), (R + .006, -.05), (R + .016, -.032), (R + .016, .024), (R + .009, .036), (R - .005, .036), (R - .006, -.01)], "gris", "y", 8, cerrado=True); o.cil((0, .47, z), .041, .004, "negro", "y", 28); o.torno((0, -.34, z), [(R + .003, -.054), (R + .01, -.056), (R + .012, -.05), (R - .001, .0), (R - .012, .0)], "gris", "y", 8, cerrado=True); o.cil((0, -.348, z), .034, .004, "negro", "y", 24)
    for y in (-.3, -.13, .07, .25, .42): torno(o, (0, y, z), [(R - .001, -.006), (R + .0042, -.005), (R + .0042, .005), (R - .001, .006)], "oro", "y", 36)
    for y0, y1 in ((-.286, -.144), (.264, .406)): torno(o, (0, 0, z), [(R, y0), (R + .0018, y0 + .002), (R + .0018, y1 - .002), (R, y1)], "mar", "y", 38)
    for s in (1, -1): gaviota(o, lambda x, y, d, s=s: (s * math.cos(y * .58) * (R + .0022 + d), .335 + x * s * .034, z + math.sin(y * .58) * (R + .0022 + d)), "blanco", .0002); [ojo(o, (s * (R - .0002), y, z), s, .015) for y in (-.095, -.048, -.001)]; [o.bulon((s * (R + .009) * math.cos(a), .487, z + math.sin(a) * (R + .009)), (s * math.cos(a), 0, math.sin(a)), "oro", .0042, .003) for a in (-math.pi / 8 * 0, math.pi / 4, -math.pi / 4)]
    cabo(o, .11, .222, z, R + .0036, R + .0036, 13)
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "oro", "y", 28); [torno(o, (0, .5, z), [(.0336, y), (.0336, y + .007)], "naranja", "y", 28) for y in (.01, .024)]; o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "mar2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "mar2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Ancla
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.13, b - .022), (.12, b - .032), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "mar", .0036); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0165), (-.05, b - .0165)], .0258, "oro", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "acero", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "blanca", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [ojo(o, (s * .0124, y, b - .0238), s, .0052) for s in (1, -1) for y in (.074, .09, .106)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0106, .0098)]; piel(o, S, "blanca", 26, E, "y"); placa_(o, S, .05, .118, 90, 40, "mar", .0007, 8, .0005); [tridente(o, disco((s * .0133, .068, 0), (0, s, 0), (0, 0, 1), .0085), "marca", .0002) for s in (1, -1)]; [caja(o, (s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "grafito", b=.0006, r=rot("x", -20)) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0045, .034, .008, "oro"); o.caja((0, .112, .0142), (.0032, .008, .0048), "oro", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "oro", .001)
    cargador_hsn(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "acero")
    # -- brazo: guante y manga compartidos; brazal blanco con la consola y un cabo a la muñeca
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_hsn"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y, d=0.: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) + (d if k > 2 else 0) for k in range(1, 5)))
    cascara(o, [I(y, d) for y, d in ((.06, .0022), (.075, .0032), (.12, .0036), (.2, .0032), (.236, .0018), (.245, .0006))], "blanca", 4, 176, .0055, 32, 2.2, "y", .003); cascara(o, [I(y, .0092) for y in (.082, .12, .17, .21)], "mar", 118, 164, .0022, 12, 2.2, "y", .0014)
    for y in (.062, .241): o.tubo([en_piel([I(.05, .003), I(.27, .001)], y, g, .0062, 2.2) for g in np.linspace(4, 176, 21)], .0014, "oro", 6)
    [o.tubo([en_piel([I(.05, .0092), I(.27, .0085)], y, g, .0016, 2.2) for y in np.linspace(.08, .212, 9)], .0011, "oro", 6) for g in (116, 166)]; gaviota(o, lambda x, y, d: en_piel([I(.05, .0092), I(.27, .0085)], .146 + y * .021, 141 - x * 20, .003 + d, 2.2), "blanco", .0002)
    o.mover(mat(None, (.004, .146, .047))); o.caja((0, 0, 0), (.032, .1, .009), "grafito", b=.0028); o.caja((0, .006, .0046), (.026, .066, .0012), "vidrio", b=.0005); [o.caja((-.009 + i * .0045, .006 - .025 + (.006 + .006 * ((i * 2) % 5)), .0054), (.0026, .012 + .012 * ((i * 2) % 5), .0006), "agua") for i in range(5)]; [o.cil((x, -.04, .005), .0032, .003, m, "z", 12, b=.0008) for x, m in ((-.009, "naranja"), (.0, "oro"), (.009, "blanca"))]; o.volver()
    for y in (.252, .2585, .265): o.tubo([en_piel(G, y, g, .0036, 2.2) for g in np.linspace(0, 360, 25)], .0033, "cabo", 7)
    return T.o
