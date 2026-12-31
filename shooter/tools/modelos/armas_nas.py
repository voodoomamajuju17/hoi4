"""Armas y brazos en primera persona del NAS: polímero gris con cachas turquesa, la guarda escalonada tejida en los costados, empuñaduras de
cuero, herrajes de oro y la boca en rayos de sol. Comparte medidas, piezas chicas y armado con armas.py; `verde`, `corteza`… son los
nombres que usan las piezas compartidas, vestidos con los colores del Reino Celeste."""
import math
import numpy as np
import fusiles_nas, fusiles_mats
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from nas_yanakuna import MATS as M0, caja, torno, guarda, en_plano, en_tela, chakana, disco, inti, pluma
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, octo, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["turq"].update(pan=1.7, cm=.5, r=.36); MATS["crema"].update(pan=1.6, cm=.5, c=(178, 168, 146), c2=(162, 152, 130)); MATS["oro"].update(c=(156, 114, 52), r=.36, fi=(214, 174, 102)); MATS["grafito"].update(g=.35, pan=1.6, pl=.25, c=(50, 53, 58)); MATS["bronce"].update(c=(124, 88, 46)); MATS["insignia"].update(c=(182, 136, 62))
MATS.update(verde=MATS["turq"], verde2=MATS["turq2"], savia=MATS["brasa"], corteza=MATS["cuero"], laurel=dict(MATS["insignia"]), tela=dict(MATS["tela"], cm=.5))
K = .3


def corte(S, y): return tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))


def aro(o, S, y, m="oro", L=.006, d=.0012):
    z, a, b = corte(S, y); octo(o, [(y - L / 2, z, a + d - .0008, b + d - .0008), (y - L / 2 + .001, z, a + d, b + d), (y + L / 2 - .001, z, a + d, b + d), (y + L / 2, z, a + d - .0008, b + d - .0008)], m, K)


def cacha(o, S, y0, y1, m="turq", d=.0016, z0=.68, n=0, luces=0):
    """Placa del costado con las puntas escalonadas; n rombos de guarda tejida encima."""
    za, a, b = corte(S, y0); zc, c, e = corte(S, y1); h0, h1, p = b * z0 * .8, e * z0 * .8, min(.008, (y1 - y0) * .12)
    for s in (1, -1):
        P = [(y0, za - h0 * .4), (y0 + p, za - h0 * .4), (y0 + p, za - h0), (y1 - p, zc - h1), (y1 - p, zc - h1 * .4), (y1, zc - h1 * .4), (y1, zc + h1 * .4), (y1 - p, zc + h1 * .4), (y1 - p, zc + h1), (y0 + p, za + h0), (y0 + p, za + h0 * .4), (y0, za + h0 * .4)]; x = s * (max(a, c) + d * .3)
        prisma(o, P, d * 2, m, d * .5, x); o.tubo([(x + s * d, *q) for q in P + P[:1]], .0008, "oro", 5)
        if n: guarda(o, en_plano((x + s * d, (y0 + y1) / 2, (za + zc) / 2), (0, s, 0), (0, 0, 1), (y1 - y0) - 2 * p - .004, (h0 + h1) * .72), n, "t_oro", "t_crema", "t_oro", .0002, .0002)
        for i in range(luces): o.caja((x + s * d, y0 + (y1 - y0) * (.35 + .3 * i / max(1, luces - 1)), (za + zc) / 2), (.0014, .008, .008), "brasa", b=.0004)


def boca(o, y, z, r, L=.045):
    """Freno de boca: aro liso, ventanas y ocho rayos cortos."""
    torno(o, (0, y, z), [(r, 0), (r * 1.5, .003), (r * 1.5, L * .6), (r * 1.85, L * .68), (r * 1.85, L * .82), (r * 1.45, L), (r * .85, L), (r * .8, L * .7)], "oro", "y", 20); o.cil((0, y + L * .72, z), r * .84, .0016, "negro", "y", 16)
    for i in range(3): k = y + L * (.14 + i * .15); [o.caja((s * r * 1.46, k, z), (r * .3, L * .075, r * 1.5), "negro", b=.0004) for s in (1, -1)]; o.caja((0, k, z + r * 1.46), (r * 1.5, L * .075, r * .3), "negro", b=.0004)
    for i in range(8): o.mover(mat(rot("y", 45 * i + 22.5), (0, y + L * .75, z))); prisma(o, [(-.0035, r * 1.7), (.0035, r * 1.7), (.001, r * 2.35), (-.001, r * 2.35)], r * .5, "oro", .0005); o.volver()


def cano(o, y0, y1, z, r0, r1, aros=()): o.torno((0, 0, z), [(r0, y0), (r1, y1)], "acero", "y", 20); [o.torno((0, y, z), [(r0 * .9, -.006), (r0 * 1.35, -.005), (r0 * 1.35, .005), (r0 * .9, .006)], "oro", "y", 20) for y in aros]


def puno(o, y, z, ang, L, w):
    """Empuñadura de cuero con costura, virola de oro y la chakana en la cacha."""
    empunadura(o, y, z, ang, L, w, "cuero", "oro", "turq2"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for i in range(5): q = -L * (.2 + .15 * i); S = [(-L, 0, .002, w * .55, .029), (-L * .7, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245)]; f = lambda a: (lambda p: (p[0], p[2], q))(en_piel(S, q, a, .0008, 2.6)); [o.tubo([f(t if s > 0 else 180 - t) for t in np.linspace(-62, 62, 8)], .0011, "lana2", 5) for s in (1, -1)]
    [chakana(o, disco((s * (w * .56 + .0012), .0, -L * .47), (0, s, 0), (0, 0, 1), .0085), "insignia") for s in (1, -1)]; o.volver()


def culata(o, z=0., manta=True):
    """Culata calada con la carrillera envuelta en lana tejida."""
    marco(o, [(-.06, .094 + z), (-.06, .052 + z), (-.11, .046 + z), (-.24, -.014 + z), (-.24, .084 + z), (-.226, .094 + z)], .017, .025, "grafito", .003)
    prisma(o, [(-.24, .02 + z), (-.24, -.014 + z), (-.18, .014 + z), (-.18, .036 + z)], .0272, "turq", .0026); S = [(-.215, .083 + z, .0165, .019), (-.21, .083 + z, .0178, .0205), (-.1, .084 + z, .0172, .0185), (-.095, .084 + z, .016, .017)]
    if manta: octo(o, S, "lana", .34); [guarda(o, en_plano((s * .0181, -.155, .083 + z), (0, s, 0), (0, 0, 1), .1, .021), 5, "t_oro", "t_crema", "t_crema", .0002, .0002) for s in (1, -1)]; [o.tubo([(s * .014, -.2 + i * .02, .064 + z), (s * .0142, -.2 + i * .02, .052 + z)], .0011, "lana2", 5) for i in range(6) for s in (1, -1)]
    piel(o, [(-.264, 0, .034 + z, .0145, .055), (-.258, 0, .034 + z, .0165, .0585), (-.246, 0, .034 + z, .0165, .058), (-.238, 0, .034 + z, .015, .055)], "goma", 24, 3.6, "y"); octo(o, [(-.243, .034 + z, .0172, .059), (-.236, .034 + z, .0168, .058)], "oro", .2)


def cargador_nas(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "bronce", "oro", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5)))
    for s in (1, -1): prisma(o, [(-d * .26, -L * .24), (d * .26, -L * .24), (d * .26, L * .2), (d * .13, L * .2), (d * .13, L * .25), (-d * .13, L * .25), (-d * .13, L * .2), (-d * .26, L * .2)], .0026, "turq", .0006, s * w * .5); chakana(o, disco((s * (w * .5 + .0013), 0, -L * .02), (0, s, 0), (0, 0, 1), min(d * .2, .011)), "insignia", .0002)
    o.volver()


fusiles_mats.sumar(MATS, fusiles_nas.MATS); NODOS = fusiles_nas.NODOS


def construir():
    T = Taller("NAS"); o = T.en("sniper", juego="_chasis"); C = [(-.076, .0735, .0142, .0172), (-.06, .0725, .02, .0242), (.13, .073, .0224, .0248), (.146, .074, .0226, .0242)]
    octo(o, C, "grafito", K); [aro(o, C, y) for y in (-.052, .137)]; cacha(o, C, -.044, .012, "turq"); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "turq2", b=.001); [chakana(o, disco((s * .0238, -.017, .0728), (0, s, 0), (0, 0, 1), .0115), "insignia", .0004) for s in (1, -1)]
    prisma(o, [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)], .0325, "turq", .004); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "oro", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "turq2", .003); [inti(o, (s * .0163, .061, .034), (0, s, 0), (0, 0, 1), .0145, "insignia", .0003, 16, "t_negro") for s in (1, -1)]
    guardamonte(o, -.012, .03, .034, .008, "oro"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "crema", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "bronce"); tornillos(o, [(-.043, .0535), (.092, .0535), (.026, .052)], .0163, "oro"); cacha(o, [(0, .081, .0208, .013), (.12, .081, .0222, .013)], .078, .124, "crema", .0014, .6)
    # -- fusil y ametralladora: cuerpo propio (fusiles_nas.py); de acá salen el tirador y lo demás
    fusiles_nas.poner(T)
    # -- rifle Apu
    o = T.en("sniper"); G = [(.146, .074, .022, .0236), (.152, .074, .0236, .026), (.36, .0745, .022, .0236), (.42, .075, .016, .017)]; octo(o, G, "crema2", K); [aro(o, G, y) for y in (.158, .35, .414)]; cacha(o, G, .17, .27, "turq2", n=6, z0=.6); cacha(o, G, .282, .34, "crema"); cano(o, .415, .71, BORE, .0106, .0092, (.47, .55, .63)); boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL)
    [o.tubo([(s * .012, .43, .062), (s * .02, .54, .05), (s * .021, .64, .048)], .0036, "acero", 8) for s in (1, -1)]; [pluma(o, (.0165, .425, .062 - i * .004), (.12, -.25 - i * .3, -1.), (1, 0, 0), .062 - i * .012, .0062, "pluma", "lana2" if i else "lana") for i in range(2)]; tor(o, (0, .428, BORE - .001), .0165, .0024, "lana", "y", 20, 6); tor(o, (0, .434, BORE - .001), .0162, .0024, "lana2", "y", 20, 6)
    zc, yc = VISOR["rifle"]; torno(o, (0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "grafito", "y", 30); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .009, "oro", "y", 30, b=.001) for y, r in ((.03, .0202), (.09, .0172), (.216, .0268))]; o.cil((0, yc + .191, zc), .0272, .026, "turq", "y", 30, b=.001)
    o.cil((0, yc + .042, zc + .022), .0088, .014, "bronce", "z", 16, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "bronce", "x", 16, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "turq", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.1, .101), (-.205, .101), (-.2, .114), (-.106, .114)], .026, "cuero", .005)
    # -- piezas móviles del chasis
    o = T.en("sniper", "magazine"); cargador_nas(o, .0255, .0655, .2, .03)
    o = T.en("sniper", "charging"); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "oro", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.0008); o.cil((.0345, .05, .006), .0058, .008, "turq", "x", 14, b=.0012)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "oro"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "oro", "grafito")
    # -- subfusil Quilla (y el puño del lanzador)
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, .066, .0134, .016), (-.056, .0665, .0176, .0202), (.1, .068, .0186, .0206), (.112, .068, .0184, .0202)]; octo(o, C, "grafito", K); [aro(o, C, y, L=.005) for y in (-.048, .105)]; cacha(o, C, -.042, .008, "turq", .0013)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "turq2", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "turq", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "oro", .0015); [chakana(o, disco((s * .0153, .055, .031), (0, s, 0), (0, 0, 1), .011), "insignia", .0003) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "oro"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "bronce"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "oro")
    marco(o, [(-.062, .084), (-.062, .054), (-.11, .044), (-.226, .002), (-.226, .084)], .0095, .0195, "grafito", .0025); S = [(-.196, .079, .0125, .0125), (-.19, .079, .0135, .0135), (-.1, .079, .0135, .0135), (-.094, .079, .0125, .0125)]; octo(o, S, "lana", .34); [guarda(o, en_plano((s * .0137, -.145, .079), (0, s, 0), (0, 0, 1), .08, .0145), 5, "t_oro", "t_crema", "t_crema", .0002, .0002) for s in (1, -1)]; piel(o, [(-.241, 0, .04, .0125, .043), (-.236, 0, .04, .014, .0455), (-.224, 0, .04, .0135, .044)], "goma", 22, 3.4, "y")
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "turq2", b=.0012); G = [(.112, .068, .018, .0196), (.118, .068, .0196, .0208), (.24, .068, .0194, .0204), (.268, .068, .016, .0168)]; octo(o, G, "grafito", K); [aro(o, G, y, L=.005) for y in (.123, .243)]; cacha(o, G, .131, .235, "turq2", .0014, .6, n=7)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "cuero", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "oro", 18, 2.8); o.volver(); cano(o, .262, .3, BS, .0072, .0068, (.274,)); boca(o, .29, BS, .0066, .037); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador_nas(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "turq", "x", 14, b=.0015)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Illapa: el tubo con la boca en rayos
    o = T.en("launcher"); z = .07; R = .046; o.torno((0, 0, z), [(R - .004, -.35), (R, -.345), (R, .47), (R - .004, .475)], "turq", "y", 36)
    for a, b, m, d in ((-.33, -.316, "oro", .004), (-.29, -.17, "lana", .0012), (-.16, -.148, "oro", .004), (.25, .262, "oro", .004), (.275, .41, "lana", .0012), (.42, .432, "oro", .004)): torno(o, (0, 0, z), [(R - .001, a), (R + d, a + .001), (R + d, b - .001), (R - .001, b)], m, "y", 36)
    for a, b, k in ((-.275, -.185, 6), (.295, .39, 6)): guarda(o, lambda u, v, d, a=a, b=b: V([math.sin(2 * math.pi * -u) * (R + .0014 + d), a + (b - a) * v, z + math.cos(2 * math.pi * -u) * (R + .0014 + d)]), k, "t_oro", "t_crema", "t_oro", .0002, .0002)
    o.torno((0, 0, z), [(R, .45), (R + .012, .462), (R + .013, .505), (R + .006, .52), (R - .005, .52), (R - .006, .47)], "oro", "y", 32, cerrado=True); o.cil((0, .47, z), .041, .004, "negro", "y", 28); o.torno((0, -.34, z), [(R - .008, .0), (R + .003, .0), (R + .017, -.05), (R + .015, -.056), (R + .008, -.054)], "grafito", "y", 30, cerrado=True); o.cil((0, -.348, z), .038, .004, "negro", "y", 24)
    for i in range(12): o.mover(mat(rot("y", 30 * i + 15), (0, .49, z))); prisma(o, [(-.014, R + .011), (.014, R + .011), (.03, R + .024), (.006, R + .018)], .009, "oro", .0012); o.volver()
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "lana", "y", 28); torno(o, (0, .5, z), [(.0338, .018), (.0338, .026)], "oro", "y", 28); torno(o, (0, .5, z), [(.0316, .046), (.0268, .066)], "lana2", "y", 28)
    for s in (1, -1): inti(o, (s * (R + .0004), .02, z), (0, s, 0), (0, 0, 1), .03, "insignia", .0008, 16, "t_negro")
    o.cil((0, .165, z), R + .003, .11, "cuero", "y", 34, b=.001); [o.tubo([(math.cos(a) * (R + .0035), .115, z + math.sin(a) * (R + .0035)), (math.cos(a) * (R + .0035), .215, z + math.sin(a) * (R + .0035))], .0011, "lana2", 5) for a in (.9, 2.24)]; o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "turq2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "cuero", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "turq2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Tumi
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.128, b - .024), (.055, b - .032), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "turq", .0028); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0175), (-.05, b - .0175)], .026, "oro", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "oro", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "crema", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [guarda(o, en_plano((s * .0125, .088, b - .0222), (0, s, 0), (0, 0, 1), .05, .0065), 5, "t_oro", "t_crema", "t_oro", .0002, .0002) for s in (1, -1)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, .0112, .0106), (-.049, 0, .013, .0122), (.116, 0, .013, .0122), (.131, -.0014, .0104, .0094)]; octo(o, S, "grafito", K); cacha(o, S, .04, .106, "turq2", .0009, .55, n=4); [o.caja((s * .0131, -.044 + i * .0052, .0005), (.0016, .0026, .0165), "bronce", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .014, .0055, .034, .009, "oro"); o.caja((0, .112, .0142), (.0032, .008, .0048), "oro", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "oro", .001)
    cargador_nas(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "oro")
    # -- brazo: guante y manga compartidos; brazal turquesa con la muñequera tejida
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_nas"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) for k in range(1, 5)))
    S = [I(y) for y in (.062, .1, .15, .2, .264)]; cascara(o, S, "turq", 8, 172, .0056, 26, 2.2, "y", .002); [o.tubo([en_piel(S, y, a, .0062, 2.2) for a in np.linspace(8, 172, 17)], .0018, "oro", 6) for y in (.064, .262)]; cascara(o, [I(y) for y in (.088, .12, .17, .2)], "crema", 62, 118, .0082, 12, 2.2, "y", .002)
    inti(o, V(en_piel(S, .146, 90, .0088, 2.2)), (-1, 0, 0), (0, -1, 0), .015, "insignia", .0004, 16, "t_negro"); W = [I(y) for y in (.214, .23, .25)]; cascara(o, W, "lana", 4, 176, .0072, 24, 2.2, "y", .001); guarda(o, lambda u, v, d: V(en_piel(W, .2165 + .031 * v, 172 - 164 * u, .0074 + d, 2.2)), 8, "t_oro", "t_crema", "t_crema", .0002, .0002)
    for g in (34, 146): o.tubo([en_piel(S, y, g, .0066, 2.2) for y in (.074, .11, .15, .2)], .0016, "oro", 6); [o.bulon(V(en_piel(S, y, g, .0064, 2.2)), (math.cos(math.radians(g)), 0, math.sin(math.radians(g))), "bronce", .0034, .0016) for y in (.082, .196)]
    return T.o
