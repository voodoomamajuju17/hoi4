"""Armas y brazos en primera persona de los pueblos sin gobierno (GEN): fierro viejo, madera, cinta, alambre y trapo. Son las mismas para los
cinco; el juego les tiñe el paño colorado con el color de cada uno. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `bronce`…
son los nombres que usan las piezas compartidas."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from gente import MATS as M0
from nas_yanakuna import caja, torno, lienzo
from efe_infantes import suave
from armas_shd import P, junta
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["hierro"].update(c=(60, 59, 57), c2=(48, 47, 46), g=.55, r=.46, pan=1.6, pl=.25); MATS["grafito"].update(g=.4, pan=1.6, pl=.25); MATS["madera"].update(r=.46, c=(118, 70, 38), c2=(82, 46, 25), cm=.16, cb=.03, ba=.02); MATS["laton"].update(g=.4); MATS["oxido"].update(pan=1.6, pl=.3); MATS["acero"].update(g=.45)
MATS["gris"] = dict(c=(80, 80, 74), c2=(66, 66, 61), cm=.5, cu=.5, cb=.15, r=.5, me=.45, g=.6, s=.8, ba=0., pan=1.6, pl=.3, fi=(154, 148, 134)); MATS["cinta"].update(c=(154, 150, 138), ba=.02); MATS["cinta_n"] = dict(c=(34, 33, 32), r=.55, me=0., g=.15, s=.7, ba=.02, fi=(70, 68, 64))
MATS.update(verde=MATS["cuero"], verde2=MATS["cuero2"], bronce=MATS["laton"], savia=MATS["correa"], corteza=MATS["cuero2"], laurel=dict(MATS["insignia"]), tela=MATS["lona"], tela2=MATS["venda"], malla=MATS["venda"], oro=MATS["laton"], carmesi=MATS["pano"], ojo=MATS["brasa"])
E = 3.


def I(S, y, d=0.): return (y, *(np.interp(y, [a[0] for a in S], [a[k] for a in S]) + (d if k > 2 else 0) for k in range(1, 5)))
def encintado(o, S, y0, y1, m="cinta", n=None, d=.0011, inc=.004):
    """Cinta dada vueltas, un poco torcida, con el borde levantado."""
    n = n or max(2, round((y1 - y0) / .013)); w = (y1 - y0) / n
    for i in range(n):
        y = y0 + w * (i + .5); L = [en_piel([I(S, y - .02), I(S, y + .02)], y + k * w * .62 + inc * math.sin(math.radians(a) + i), a, d * (1.6 if k > 0 else .7) + .0002 * (i % 3), E) for a in np.linspace(0, 360, 31) for k in (-1, 1)]; o.malla(L, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(30)], m)
    a = V(P(S, y1 - w * .5, 200, d * 1.7)); o.caja(a, (.002, w * .8, .012), m, b=.0005)
def trapo(o, S, y0, y1, n=4, cola=.07, lado=180, m="pano"):
    """Tira de paño atada, con el nudo y las puntas sueltas."""
    w = (y1 - y0) / n; [o.tubo([P(S, y0 + w * (i + .5) + .0022 * math.sin(math.radians(a) + i * 1.7), a, .0014 + .0006 * (i % 2)) for a in np.linspace(0, 360, 27)], w * .56, m, 7) for i in range(n)]
    a = V(P(S, (y0 + y1) / 2, lado, .005)); s = -1 if lado > 90 else 1; o.torno(a, [(.0005, -.007), (.0065, -.003), (.0065, .003), (.0005, .007)], m, "y", 12, tapas=False)
    [lienzo(o, lambda u, v, d, k=k: a + V([s * (.003 + .006 * math.sin(v * 3 + k)) + d, (u - .5) * (.011 + .005 * (1 - v)) + k * .011 * (1 - v), -cola * (1 - .22 * (k > 0)) * (1 - v)]), m, 3, 6, .0016) for k in (-1, 1)]
def alambre(o, S, y, n=4, m="cobre"): [o.tubo([P(S, y + i * .0026 + .0008 * math.sin(a * .05), a, .0009) for a in np.linspace(0, 360, 25)], .0012, m, 5) for i in range(n)]; p = V(P(S, y + n * .0013, 24, .002)); o.tubo([p, p + V([.004, .002, .004]), p + V([.003, .006, .009])], .0011, m, 5)
def parche(o, S, y0, y1, c, w, m="oxido", rem="acero"): cascara(o, [I(S, y) for y in np.linspace(y0, y1, 4)], m, c - w, c + w, .0014, 10, E, "y", .0005); [o.bulon(P(S, y, a, .0014), V(P(S, y, a, .02)) - V(P(S, y, a)), rem, .0019, .0013) for y in (y0 + .005, y1 - .005) for a in (c - w * .7, c + w * .7)]
def soldadura(o, S, y, a0, a1, n=9): [o.torno(P(S, y + .0006 * (i % 2), a0 + (a1 - a0) * i / (n - 1), .0002), [(.0005, -.0012), (.0019, 0), (.0005, .0012)], "acero", "y", 7, tapas=False) for i in range(n)]
def rayitas(o, x, y, z, n, s=1):
    """La cuenta: palitos tallados, el quinto cruzado."""
    for i in range(n): k, j = divmod(i, 5); y0 = y + k * .026; o.tubo([(x, y0 + j * .0045, z - .006), (x, y0 + j * .0045 + .0006, z + .006)] if j < 4 else [(x, y0 - .003, z - .005), (x, y0 + .017, z + .005)], .0007, "k_blanco", 4)


def puno(o, y, z, ang, L, w):
    empunadura(o, y, z, ang, L, w, "madera", "hierro", "hierro"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z))); S = [(-L * .9, 0, 0, w * .5, .0215), (-L * .1, 0, 0, w * .5, .0215)]
    for i in range(5): h = -L * (.3 + i * .1); o.tubo([(math.cos(a) * w * .56, math.sin(a) * .0232, h + .003 * math.sin(a + i)) for a in np.linspace(0, 2 * math.pi, 25)], L * .052, "cinta_n", 6)
    [o.bulon((s * w * .54, .002, -L * .17), (s, 0, 0), "laton", .0028, .0016) for s in (1, -1)]; o.volver()


def culata(o, z=0., m="madera"):
    """Culata rajada y vuelta a juntar con cinta, alambre y un trapo."""
    A = [(-.242, 0, .034 + z, .0155, .053), (-.225, 0, .036 + z, .0165, .052), (-.17, 0, .05 + z, .0155, .037), (-.12, 0, .064 + z, .0135, .021), (-.085, 0, .071 + z, .0125, .0145), (-.062, 0, .074 + z, .0135, .0165)]; piel(o, A, m, 30, 2.7, "y")
    encintado(o, A, -.128, -.094, "cinta", 3); alambre(o, A, -.088, 5); trapo(o, A, -.166, -.136, 3, .075, 180); rayitas(o, .0162, -.226, .05 + z, 9); o.tubo([P(A, y, 8 + 9 * math.sin(y * 90), .0002) for y in np.linspace(-.215, -.172, 8)], .0007, "negro", 4)
    cascara(o, [I(A, y) for y in np.linspace(-.212, -.172, 5)], "cuero", 30, 150, .0042, 14, 2.7, "y", .0014); [o.tubo([P(A, y, a, .0043) for y in np.linspace(-.209, -.175, 6)], .0008, "venda", 5) for a in (35, 145)]
    piel(o, [(-.26, 0, .033 + z, .0145, .053), (-.256, 0, .033 + z, .0168, .056), (-.243, 0, .034 + z, .0168, .056), (-.238, 0, .034 + z, .015, .053)], "goma", 26, 3.2, "y"); [o.bulon((0, -.2605, .033 + z + k), (0, -1, 0), "acero", .003, .0012) for k in (.034, -.034)]


def boca(o, y, z, r, L=.045):
    """Freno de boca limado a mano y ennegrecido."""
    torno(o, (0, y, z), [(r, 0), (r * 1.7, .001), (r * 1.7, L), (r * .95, L), (r * .85, L * .7)], "grafito", "y", 22); o.cil((0, y + L * .74, z), r * .9, .0016, "negro", "y", 16)
    for i in range(3): [caja(o, (s * r * 1.62, y + L * (.24 + .24 * i), z), (r * .34, L * .12, r * 1.5), "negro", b=.0004) for s in (1, -1)]


def cargador_gen(o, w, d, L, curva, bala=.0446, doble=False):
    cargador(o, w, d, L, curva, "hierro", "oxido", "grafito", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for i, m in ((0, "cinta"), (1, "cinta"), (2, "pano")): h = L * (.16 - .13 * i); caja(o, (0, .0005 * i, h), (w + .0032 + .0004 * i, d + .003, L * .1), m, r=rot("x", (-3, 4, -2)[i]), b=.0012)
    o.caja((w * .5 + .0006, 0, -L * .3), (.0014, d * .5, .014), "k_amarillo", b=.0003); o.volver()


def construir():
    T = Taller("GEN"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, 0, .0735, .0142, .0172), (-.06, 0, .0725, .02, .0238), (.13, 0, .073, .0216, .0242), (.146, 0, .074, .0222, .024)]
    piel(o, C, "hierro", 30, 3.6, "y"); parche(o, C, -.044, -.008, 158, 26, "oxido"); parche(o, C, .02, .062, 176, 22, "gris"); soldadura(o, C, .128, -20, 200, 24); soldadura(o, C, -.052, -30, 210, 24); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "gris", b=.001)
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "gris", .0045); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "oxido", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "hierro", .004)
    guardamonte(o, -.012, .03, .034, .008, "hierro"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "madera", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "acero"); tornillos(o, [(-.043, .0535), (.026, .052), (.03, .02), (.092, .02)], .0163, "laton"); rayitas(o, -.0167, .036, .034, 8)
    # -- fusil de siempre: guardamanos de madera, caño de gases y el paño
    T.en("rifle"); G = [(.146, 0, .072, .02, .022), (.156, 0, .071, .0228, .0252), (.19, 0, .0705, .0238, .0262), (.3, 0, .072, .0215, .0236), (.316, 0, .073, .019, .0205)]; piel(o, G, "madera", 32, 2.7, "y"); [[o.caja((s * .0226, .19 + i * .032, .072), (.004, .021, .0085), "negro", b=.002) for i in range(3)] for s in (1, -1)]; junta(o, G, .153, "hierro", .006, .0016); junta(o, G, .309, "hierro", .005, .0016); encintado(o, G, .286, .303, "cinta", 2)
    riel(o, .15, .31, RIEL); o.caja((0, .23, .0955), (.0135, .16, .0085), "hierro", b=.0015); o.cil((0, .372, BORE), .0088, .165, "acero", "y", 18); o.cil((0, .355, BORE + .02), .0058, .09, "hierro", "y", 14); [o.torno((0, y, BORE + .01), [(.009, -.006), (.0185, -.005), (.0185, .005), (.009, .006)], "hierro", "y", 22) for y in (.326, .402)]; S_ = [(.41, 0, BORE, .0088, .0088), (.45, 0, BORE, .0088, .0088)]; trapo(o, S_, .418, .436, 3, .055, 180); boca(o, .446, BORE, .0088, .042); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora: caño ranurado, asa de madera y la caja de lata
    o = T.en("lmg"); G = [(.146, 0, .072, .021, .023), (.154, 0, .0715, .0245, .026), (.262, 0, .0715, .0245, .026), (.276, 0, .073, .021, .0225)]; piel(o, G, "gris", 32, 3.6, "y"); parche(o, G, .176, .214, 6, 24, "oxido"); parche(o, G, .2, .25, 176, 22, "hierro"); encintado(o, G, .222, .252, "cinta", 2); soldadura(o, G, .162, -20, 200, 24); riel(o, .15, .276, RIEL); o.caja((0, .212, .0965), (.0135, .12, .008), "hierro", b=.0015)
    o.cil((0, .39, BORE), .0112, .23, "acero", "y", 18); [torno(o, (0, .29 + i * .0125, BORE), [(.011, -.004), (.0205 - .0004 * i, -.0025), (.0205 - .0004 * i, .0025), (.011, .004)], "grafito", "y", 24) for i in range(11)]; boca(o, .482, BORE, .0106, .05); o.cil((0, .36, BORE - .024), .0065, .17, "hierro", "y", 12); o.torno((0, .438, BORE - .012), [(.009, -.006), (.022, -.005), (.022, .005), (.009, .006)], "hierro", "y", 22)
    [(o.tubo([(s * .015, .312, .036), (s * .017, .2, .034)], .0042, "acero", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "hierro", 8); H = [(.172, -.034, .128, .0085, .0085), (.234, -.034, .128, .0085, .0085)]; o.cil((-.034, .2025, .128), .0085, .062, "madera", "y", 14, b=.002); [o.tubo([(-.034 + math.cos(a) * .0092, y, .128 + math.sin(a) * .0092) for a in np.linspace(0, 2 * math.pi, 15)], .0032, "pano", 6) for y in (.19, .195, .2)]
    culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "hierro", 20, 5.); o.caja((0, .002, -.1), (.056, .108, .098), "gris", b=.005); [o.caja((0, .002, z), (.0585, .111, .009), "oxido", b=.0015) for z in (-.056, -.143)]; o.caja((0, .0565, -.098), (.03, .004, .034), "hierro", b=.0015); o.caja((-.0288, .002, -.1), (.0014, .062, .034), "k_amarillo", b=.0003); [caja(o, (-.0296, -.018 + .02 * i, -.1), (.0014, .008, .028), "k_negro", r=rot("x", 28), b=.0003) for i in range(3)]
    o.caja((.0288, -.01, -.096), (.0016, .05, .05), "oxido", b=.0004); [o.bulon((.0296, -.01 + a, -.096 + b), (1, 0, 0), "acero", .0022, .0014) for a in (-.02, .02) for b in (-.02, .02)]; [caja(o, (0, .03 + .012 * k, -.1), (.0596, .011, .1), "cinta", b=.001, r=rot("x", 2 * k)) for k in (0,)]
    # -- fusil largo: madera hasta la boca y una lente de otra cosa
    o = T.en("sniper"); G = [(.146, 0, .073, .0205, .0225), (.156, 0, .072, .0225, .0248), (.34, 0, .073, .0205, .022), (.52, 0, .075, .0155, .0165)]; piel(o, G, "madera", 32, 2.7, "y"); [junta(o, G, y, "hierro", .005, .0014) for y in (.153, .36, .51)]; trapo(o, G, .386, .43, 5, .075, 180); encintado(o, G, .27, .31, "cinta", 3); alambre(o, G, .45, 5)
    o.torno((0, 0, BORE), [(.0108, .4), (.01, .575), (.0092, .72)], "acero", "y", 20); torno(o, (0, .66, BORE), [(.01, 0), (.0205, .003), (.0215, .012), (.0215, .088), (.0195, .096), (.009, .096), (.009, .08)], "oxido", "y", 26); [tor(o, (0, .674 + i * .012, BORE), .0214, .0014, "hierro", "y", 26, 5) for i in range(6)]; o.cil((0, .752, BORE), .0092, .0014, "negro", "y", 14); riel(o, .15, .27, RIEL)
    [o.tubo([(s * .012, .5, .06), (s * .02, .58, .05), (s * .021, .65, .048)], .0036, "acero", 8) for s in (1, -1)]; zc, yc = VISOR["rifle"]
    torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0245, .16), (.0245, .215), (.0225, .218), (.021, .2)], "hierro", "y", 32); o.cil((0, yc + .2, zc), .0212, .001, "celeste", "y", 26); K = [(yc + .07, 0, zc, .0166, .0166), (yc + .13, 0, zc, .0166, .0166)]; encintado(o, K, yc + .082, yc + .12, "cinta_n", 3); [o.cil((0, yc + y, zc), r + .0012, .006, "laton", "y", 30, b=.001) for y, r in ((.018, .0202), (.21, .0246))]
    o.cil((0, yc + .042, zc + .022), .0088, .014, "hierro", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "hierro", "x", 18, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "gris", .0015) for y in (.022, .1)]; alambre(o, [(yc + .02, 0, zc - .006, .0245, .029), (yc + .06, 0, zc - .006, .0245, .029)], yc + .03, 4); culata(o); prisma(o, [(-.13, .088), (-.215, .088), (-.21, .112), (-.136, .108)], .024, "cuero", .005)
    # -- piezas móviles del chasis
    cargador_gen(T.en("rifle", "magazine", ("sniper",)), .0255, .0655, .2, .05)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "hierro", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "acero", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "acero", "x", 12, b=.0008); o.torno((.033, .05, .006), [(.0005, 0), (.0052, .0014), (.0068, .0055), (.0052, .0096), (.0005, .011)], "madera", "x", 16, tapas=False)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "acero"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "acero", "hierro")
    # -- subfusil de caño (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, 0, .067, .0134, .0155), (-.056, 0, .067, .0176, .0186), (.1, 0, .068, .0178, .0188), (.112, 0, .068, .0176, .0186)]; piel(o, C, "gris", 28, 2.2, "y"); [soldadura(o, C, y, -40, 220, 26) for y in (-.05, .102)]; parche(o, C, -.03, .004, 164, 30, "oxido")
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "hierro", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "hierro", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "oxido", .0015)
    guardamonte(o, -.014, .026, .032, .005, "hierro"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "acero"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "laton")
    marco(o, [(-.062, .084), (-.062, .056), (-.11, .046), (-.205, .002), (-.226, .002), (-.226, .084)], .0095, .0175, "hierro", .003); K = [(-.2, 0, .078, .0108, .0108), (-.094, 0, .078, .0108, .0108)]; piel(o, K, "venda", 20, 2.2, "y"); [o.tubo([(math.cos(a) * .0115, y + .003 * math.sin(a), .078 + math.sin(a) * .0115) for a in np.linspace(0, 2 * math.pi, 17)], .0036, "venda", 6) for y in np.linspace(-.19, -.13, 8)]; [o.tubo([(math.cos(a) * .0115, y + .003 * math.sin(a), .078 + math.sin(a) * .0115) for a in np.linspace(0, 2 * math.pi, 17)], .0038, "pano", 6) for y in (-.122, -.114, -.106)]; piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "goma", 22, 3.2, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "hierro", b=.0012); G = [(.112, 0, .068, .0178, .0188), (.2, 0, .068, .0178, .0188)]; piel(o, G, "gris", 28, 2.2, "y"); [[o.cil((s * .0174, .13 + i * .019, .068), .0052, .003, "negro", "x", 14, b=.0004) for i in range(4)] for s in (1, -1)]; encintado(o, G, .186, .199, "cinta", 1)
    o.torno((0, 0, BS), [(.0118, .195), (.0165, .198), (.0165, .278), (.0118, .282)], "hierro", "y", 24); [caja(o, (math.cos(a) * .0163, .21 + i * .018, BS + math.sin(a) * .0163), (.003, .011, .0062), "negro", b=.0012, r=rot("y", -math.degrees(a))) for i in range(4) for a in (math.pi * k / 4 for k in range(8))]; [torno(o, (0, y, BS), [(.016, -.004), (.0182, -.003), (.0182, .003), (.016, .004)], "oxido", "y", 24) for y in (.2, .277)]
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.066, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); [o.tubo([(math.cos(a) * .0145, math.sin(a) * .017, h) for a in np.linspace(0, 2 * math.pi, 19)], .0044, "cinta_n", 6) for h in (-.02, -.028, -.036, -.044)]; o.volver(); o.cil((0, .28, BS), .0072, .04, "acero", "y", 18); boca(o, .286, BS, .0066, .036); soporte_efe(o, "smg")
    cargador_gen(T.en("smg", "magazine"), .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "hierro", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "acero", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "goma", "x", 14, b=.002)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes: caño de gas, madera y embudo
    o = T.en("launcher"); z = .07; R = .044; o.torno((0, 0, z), [(R - .008, -.33), (R, -.33), (R, .5), (R - .006, .5)], "hierro", "y", 40, cerrado=True); o.torno((0, -.32, z), [(R - .002, .02), (R + .003, .0), (R + .018, -.055), (R + .021, -.058), (R + .014, -.06), (R - .008, -.004)], "oxido", "y", 34, cerrado=True); [o.cil((0, y, z), .036, .004, "negro", "y", 24) for y in (-.325, .46)]; K = [(-.3, 0, z, R, R), (.5, 0, z, R, R)]
    torno(o, (0, 0, z), [(R - .001, .1), (R + .0065, .106), (R + .0065, .25), (R - .001, .256)], "madera", "y", 38); torno(o, (0, 0, z), [(R - .001, -.25), (R + .0065, -.244), (R + .0065, -.13), (R - .001, -.124)], "madera", "y", 38); [torno(o, (0, y, z), [(R - .001, -.0085), (R + .0052, -.0075), (R + .0052, .0075), (R - .001, .0085)], "hierro", "y", 38) for y in (-.27, -.1, .0, .08, .278, .47)]
    encintado(o, K, .29, .335, "cinta", 3, .0016); trapo(o, K, .36, .4, 4, .1, 180); parche(o, K, -.075, -.03, 168, 24, "oxido"); alambre(o, K, .425, 6); [o.malla([P(K, .02 + i * .013 + a, 196 + b, .0008) for a, b in ((0, 0), (.007, 0), (.013, -22), (.006, -22))], [(0, 1, 2, 3)], "k_amarillo") for i in range(3)]
    torno(o, (0, .49, z), [(.034, -.03), (.034, .0), (.05, .055), (.052, .085), (.046, .12), (.024, .17), (.01, .19), (.0005, .194)], "lona", "y", 30); tor(o, (0, .574, z), .0522, .003, "k_amarillo", "y", 30, 6); torno(o, (0, .684, z), [(.011, -.012), (.0085, .004), (.0005, .008)], "laton", "y", 16)
    o.caja((0, -.17, z - R - .01), (.05, .11, .02), "cuero", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "hierro", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "madera", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "hierro", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "oxido", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "hierro", b=.002)
    # -- pistola
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.13, b - .022), (.12, b - .032), (.055, b - .034), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "hierro", .0036)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "hierro", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "hierro", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "acero", b=.0008) for s in (1, -1)]; o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14); o.tubo([(0, -.03, b - .13), (0, -.045, b - .137), (0, -.055, b - .128)], .0022, "acero", 6)
    a = V((0, -.05, b - .135)); [lienzo(o, lambda u, v, d, k=k: a + V([(u - .5) * .008 + k * .006 * (1 - v), -.006 * math.sin(v * 4) + d, -.05 * (1 - v)]), "pano", 2, 5, .0014) for k in (-1, .7)]
    o = T.en("pistol", "slide"); S = [(-.052, 0, 0, .0112, .0106), (-.048, 0, 0, .013, .0122), (.12, 0, 0, .013, .0122), (.131, 0, -.0006, .0106, .0098)]; piel(o, S, "gris", 26, E, "y"); parche(o, S, .052, .084, 176, 30, "oxido"); encintado(o, S, .094, .106, "cinta", 1, .0008); [o.caja((s * .0131, -.044 + i * .0052, -.0005), (.0016, .0026, .0165), "hierro", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0045, .034, .008, "acero"); o.caja((0, .112, .0142), (.0032, .008, .0048), "laton", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "hierro", .001)
    cargador_gen(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "acero")
    # -- brazo: guante y manga compartidos; vendas, el paño atado y un brazalete de cartuchos
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_gen"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; J = lambda y, d=0.: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) + (d if k > 2 else 0) for k in range(1, 5)))
    for i in range(9): y = .148 + i * .0128; o.malla([en_piel([J(.05, 0), J(.27, 0)], y + k * .0088 + .005 * math.sin(math.radians(a) + 1 + i * .3), a, .003 + (.0014 if k > 0 else .0002), 2.2) for a in np.linspace(0, 360, 33) for k in (-1, 1)], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(32)], "venda")
    cascara(o, [J(y, .0015) for y in (.14, .2, .262)], "venda", 0, 359.9, .0008, 34, 2.2, "y", .0003); K = [J(.05, .0048), J(.27, .0036)]; Q = lambda y, g, d=0.: V(en_piel(K, y, g, d, 2.2))
    [o.tubo([Q(.128 + i * .0068 + .002 * math.sin(math.radians(g) + i), g, .002) for g in np.linspace(0, 360, 29)], .0046, "pano", 7) for i in range(3)]; a = Q(.135, 150, .006); [lienzo(o, lambda u, v, d, k=k: a + V([-.004 - .01 * (1 - v) - d, (u - .5) * .012 + k * .012 * (1 - v), .004 * math.sin(v * 5) - .05 * (1 - v)]), "pano", 3, 6, .0016) for k in (-1, .8)]
    cascara(o, [J(y, .005) for y in (.178, .19, .214, .226)], "cuero", 30, 150, .0034, 16, 2.2, "y", .0012); [o.tubo([Q(.183, g, .004), Q(.207, g, .0042)], .0046, "laton", 9) or o.tubo([Q(.207, g, .0042), Q(.221, g, .0036)], .0032, "cobre", 8) for g in np.linspace(44, 136, 7)]; o.tubo([Q(.2, g, .0082) for g in np.linspace(34, 146, 15)], .0016, "correa", 5)
    for y in (.184, .22): cascara(o, [J(y - .004, .005), J(y + .004, .005)], "correa", 150, 390, .0018, 20, 2.2, "y", .0006)
    return T.o
