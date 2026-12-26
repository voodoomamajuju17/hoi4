"""Armas y brazos en primera persona del ZJP: cuerpos de acero oscuro con placas laqueadas en carmesí, índigo y hueso, cantos de bronce,
empuñaduras encordadas como las de un sable y caños de sección cuadrada. Comparte medidas, piezas chicas y armado con armas.py;
`verde`, `bronce`… son los nombres que usan las piezas compartidas, vestidos con los colores del Shogunato."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from zjp_samurais import MATS as M0, mon, cuerno, escama
from armas import (Taller, ESC, BORE, RIEL, BS, RS, VISOR, FUS, LADO, LZ, prisma, marco, octo, riel, empunadura, guardamonte, gatillo, cargador, casquillo_ventana,
                   tornillos, selector, visor_efe, soporte_efe, cinta, brazo_efe, en_piel)

MATS = {k: dict(v) for k, v in M0.items()}
MATS["rojo"].update(pan=1.7, cm=.5, r=.36); MATS["indigo"].update(pan=1.7, cm=.5); MATS["hueso"].update(pan=1.6, cm=.5, c=(182, 176, 162), c2=(166, 159, 144)); MATS["oro"].update(c=(150, 108, 52), r=.38, fi=(212, 170, 100)); MATS["grafito"].update(g=.35, r=.46, c=(48, 50, 58), pan=1.6, pl=.25); MATS["bronce"].update(c=(128, 88, 48))
MATS.update(verde=MATS["indigo"], verde2=MATS["indigo2"], savia=MATS["brasa"], corteza=MATS["cordon"], laurel=dict(MATS["insignia"]), tela=dict(MATS["tela"], cm=.5))
K = .27


def corte(S, y): return tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))


def aro(o, S, y, m="oro", L=.006, d=.0012):
    z, a, b = corte(S, y); octo(o, [(y - L / 2, z, a + d - .0008, b + d - .0008), (y - L / 2 + .001, z, a + d, b + d), (y + L / 2 - .001, z, a + d, b + d), (y + L / 2, z, a + d - .0008, b + d - .0008)], m, K)


def laca(o, S, y0, y1, m, d=.0016, z0=.72, punta=.012, luces=0):
    """Placa laqueada en el costado, con la punta de adelante en flecha y el filete alrededor."""
    za, a, b = corte(S, y0); zc, c, e = corte(S, y1)
    for s in (1, -1):
        P = [(y0, za - b * z0 * .78), (y1, zc - e * z0 * .78), (y1 + punta, zc), (y1, zc + e * z0 * .62), (y0, za + b * z0 * .62), (y0 + punta * .7, za)]; x = s * (max(a, c) + d * .3); prisma(o, P, d * 2, m, d * .6, x); o.tubo([(x + s * d, *p) for p in P + P[:1]], .0009, "oro", 5)
        for i in range(luces): y = y0 + (y1 - y0) * (.3 + .4 * i / max(1, luces - 1)); o.caja((x + s * d, y, (za + zc) / 2), (.0014, (y1 - y0) * .22 / luces, .0056), "brasa", b=.0004)


def encordado(o, y0, y1, z, r, m="cordon", n=8):
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; tor(o, (0, y, z), r, (y1 - y0) / n * .42, m, "y", 18, 6)


def boca(o, y, z, r, L=.045):
    """Freno de boca: hocico de ocho caras, aletas y un par de colmillos."""
    octo(o, [(y, z, r * 1.2, r * 1.2), (y + .003, z, r * 1.6, r * 1.6), (y + L * .55, z, r * 1.6, r * 1.6), (y + L * .7, z, r * 2.05, r * 2.05), (y + L * .94, z, r * 2.05, r * 2.05), (y + L, z, r * 1.7, r * 1.7)], "bronce", K); o.cil((0, y + L, z), r * .9, .0016, "negro", "y", 16)
    for i in range(3): k = y + L * (.13 + i * .15); [o.caja((s * r * 1.58, k, z), (r * .3, L * .075, r * 1.7), "negro", b=.0004) for s in (1, -1)]; o.caja((0, k, z + r * 1.58), (r * 1.7, L * .075, r * .3), "negro", b=.0004)


def cuadrado(o, y0, y1, z, r0, r1, aros=()): octo(o, [(y0, z, r0, r0), (y1, z, r1, r1)], "acero", K); [octo(o, [(y - .005, z, r0 * 1.24, r0 * 1.24), (y - .004, z, r0 * 1.36, r0 * 1.36), (y + .004, z, r0 * 1.36, r0 * 1.36), (y + .005, z, r0 * 1.24, r0 * 1.24)], "oro", K) for y in aros]


def puno(o, y, z, ang, L, w):
    """Empuñadura encordada: piel de raya abajo y el cordón cruzado que deja rombos."""
    empunadura(o, y, z, ang, L, w, "verde2", "oro", "verde2"); o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    S = [(-L, 0, .002, w * .55, .029), (-L * .7, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245)]; f = lambda q, a: (lambda p: (p[0], p[2], q))(en_piel(S, q, a, .0012, 2.6)); n = 6; h = (L - .026) / n
    for i in range(n):
        q = -L + .01 + h * i
        for s in (1, -1):
            for k in (1, -1): o.tubo([f(q + h * (.5 + .5 * k * math.sin(math.radians(t))), t if s > 0 else 180 - t) for t in np.linspace(-90, 90, 9)], .0017, "cordon2", 5)
    [mon(o, (s * w * .56, .0, -L * .42), (0, s, 0), (0, 0, 1), .006, "insignia", .0016, 6) for s in (1, -1)]; o.volver()


def culata(o, z=0.):
    """Culata de sable: un espinazo curvo laqueado y un tirante de acero."""
    X = [(-.06, .094 + z), (-.06, .05 + z), (-.1, .044 + z), (-.24, -.016 + z), (-.24, .03 + z), (-.226, .084 + z), (-.21, .094 + z)]; marco(o, X, .019, .0255, "grafito", .0032); prisma(o, [(-.076, .093 + z), (-.21, .093 + z), (-.226, .07 + z), (-.2, .072 + z), (-.08, .078 + z)], .0285, "rojo", .0028); prisma(o, [(-.1, .0475 + z), (-.236, -.0105 + z), (-.236, .002 + z), (-.105, .0585 + z)], .0285, "hueso", .0026)
    for s in (1, -1): o.tubo([(s * .0146, -.08, .077 + z), (s * .0146, -.2, .0715 + z), (s * .0146, -.226, .0695 + z)], .0012, "oro", 5); o.tubo([(s * .0146, -.105, .0588 + z), (s * .0146, -.236, .0026 + z)], .0012, "oro", 5)
    prisma(o, [(-.09, .09 + z), (-.205, .09 + z), (-.2, .101 + z), (-.1, .101 + z)], .0235, "cuero", .0045); piel(o, [(-.264, 0, .032 + z, .0145, .054), (-.258, 0, .032 + z, .0165, .0575), (-.246, 0, .032 + z, .0165, .057), (-.238, 0, .032 + z, .015, .054)], "goma", 24, 3.6, "y"); octo(o, [(-.243, .032 + z, .0172, .058), (-.236, .032 + z, .0168, .057)], "oro", .2)
    q = V([0, -.222, -.018 + z]); tor(o, q, .0072, .0018, "oro", "x", 16, 6); [o.tubo([q + V([s * .003, -.002, -.006]), q + V([s * .008, .004, -.028]), q + V([s * .006, .002, -.052])], .0022, "cordon", 6) for s in (1, -1)]; [o.cil(q + V([s * .006, .002, -.056]), .0034, .008, "oro", "z", 8, b=.0008) for s in (1, -1)]


def cargador_zjp(o, w, d, L, curva, bala=.0446):
    cargador(o, w, d, L, curva, "grafito", "bronce", "oro", bala); g = math.degrees(math.atan(curva / L)); o.mover(mat(rot("x", -g * .55), (0, curva * .28, -L * .5))); [prisma(o, [(-d * .26, -L * .26), (d * .26, -L * .26), (d * .26, L * .2), (0, L * .27), (-d * .26, L * .2)], .0026, "rojo", .0008, s * w * .5) for s in (1, -1)]; [mon(o, (s * (w * .5 + .0013), 0, 0), (0, s, 0), (0, 0, 1), min(d * .18, .009), "insignia", .0003, 6) for s in (1, -1)]; o.volver()


def construir():
    T = Taller("ZJP"); o = T.en("rifle", tambien=FUS, juego="_chasis"); C = [(-.076, .0735, .0142, .0172), (-.06, .0725, .02, .0242), (.13, .073, .0224, .0248), (.146, .074, .0226, .0242)]
    octo(o, C, "grafito", K); [aro(o, C, y) for y in (-.052, .137)]; laca(o, C, -.04, .006, "rojo"); riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "verde2", b=.001)
    MW = [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)]; prisma(o, MW, .0325, "indigo", .004); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "oro", .0016); prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "verde2", .003); [mon(o, (s * .0163, .061, .035), (0, s, 0), (0, 0, 1), .0125, "insignia", .0004) for s in (1, -1)]
    guardamonte(o, -.012, .03, .034, .008, "oro"); puno(o, -.015, .035, .38, .108, .031); prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "rojo", .003); casquillo_ventana(o, .0216, .034, .081, .08, .0135, "bronce"); tornillos(o, [(-.043, .0535), (.092, .0535), (.026, .052)], .0163, "oro"); laca(o, [(0, .081, .0208, .013), (.12, .081, .0222, .013)], .062, .116, "rojo", .0014)
    # -- fusil Tamahagane
    T.en("rifle"); G = [(.146, .074, .022, .0236), (.15, .0745, .0236, .0256), (.33, .0745, .0226, .0244), (.37, .075, .0182, .0196)]; octo(o, G, "grafito", K); [aro(o, G, y) for y in (.156, .336)]; laca(o, G, .17, .24, "hueso", luces=3); laca(o, G, .262, .316, "rojo"); riel(o, .15, .372, RIEL); o.caja((0, .26, .096), (.0135, .22, .009), "verde2", b=.0015); cuadrado(o, .365, .445, BORE, .0086, .0082, (.386, .412)); boca(o, .436, BORE, .0078)
    prisma(o, [(.17, .05), (.35, .054), (.35, .044), (.18, .036)], .027, "indigo", .004); encordado(o, .23, .3, .0445, .0142, "cordon", 9); prisma(o, [(.35, .06), (.35, .044), (.42, .05), (.4, .058)], .011, "acero", .003); culata(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora Taiko: seis caños
    o = T.en("lmg"); G = [(.146, .072, .023, .025), (.152, .0715, .0256, .0274), (.262, .0715, .0256, .0272), (.284, .073, .0224, .0238)]; octo(o, G, "grafito", K); [aro(o, G, y) for y in (.158, .266)]; laca(o, G, .172, .244, "rojo", luces=3); riel(o, .15, .284, RIEL); o.caja((0, .216, .0965), (.0135, .13, .008), "verde2", b=.0015); q = .0152
    for k in range(6): a = math.pi * (k + .5) / 3; o.cil((q * math.cos(a), .404, BORE + q * math.sin(a)), .0062, .244, "acero", "y", 12); o.cil((q * math.cos(a), .5262, BORE + q * math.sin(a)), .0038, .001, "negro", "y", 10)
    o.cil((0, .4, BORE), .0066, .24, "grafito", "y", 12); [o.torno((0, y, BORE), [(.009, -.006), (.0232, -.0055), (.0246, -.003), (.0246, .003), (.0232, .0055), (.009, .006)], m, "y", 24) for y, m in ((.292, "bronce"), (.36, "bronce"), (.43, "bronce"), (.505, "oro"))]
    prisma(o, [(.278, .04), (.32, .042), (.32, .05), (.278, .056)], .034, "verde2", .002); [(o.tubo([(s * .015, .312, .042), (s * .017, .2, .034)], .0042, "oro", 8), o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)) for s in (1, -1)]; o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "oro", 8); o.mover(mat(None, (-.034, 0, 0))); encordado(o, .175, .23, .128, .0056, "cordon", 9); o.volver(); culata(o); soporte_efe(o, "lmg"); cinta(o)
    o = T.en("lmg", "magazine"); o.cil((0, 0, -.1), .056, .056, "rojo", "x", 40, b=.006)           # el tambor
    for s in (1, -1): tor(o, (s * .0225, 0, -.1), .0555, .0038, "oro", "x", 36, 8); o.torno((s * .028, 0, -.1), [(.05, -s * .004), (.05, s * .001), (.0005, s * .0012)], "hueso", "x", 32, tapas=False); mon(o, (s * .0292, 0, -.1), (0, s, 0), (0, 0, 1), .03, "sol", .0004); [o.torno((s * .026, .0525 * math.cos(a), -.1 + .0525 * math.sin(a)), [(.0032, 0), (.0024, s * .003), (.0005, s * .0036)], "oro", "x", 8, tapas=False) for a in (2 * math.pi * i / 16 for i in range(16))]
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- rifle Yumi: caño largo con la hoja debajo
    o = T.en("sniper"); G = [(.146, .074, .022, .0236), (.152, .074, .0236, .026), (.36, .0745, .022, .0236), (.42, .075, .016, .017)]; octo(o, G, "grafito", K); [aro(o, G, y) for y in (.158, .35, .414)]; laca(o, G, .172, .25, "indigo", luces=2); laca(o, G, .275, .33, "hueso"); cuadrado(o, .415, .71, BORE, .0106, .0092, (.47, .55, .63)); boca(o, .706, BORE, .0104, .058); riel(o, .15, .27, RIEL); encordado(o, .425, .455, BORE, .0128, "cordon", 6)
    prisma(o, [(.52, .058), (.52, .044), (.66, .04), (.735, .05), (.66, .056)], .0062, "acero", .0028); prisma(o, [(.51, .068), (.51, .042), (.53, .042), (.53, .068)], .017, "bronce", .002)
    zc, yc = VISOR["rifle"]; o.torno((0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "grafito", "y", 30, tapas=False); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26); [o.cil((0, yc + y, zc), r + .0012, .009, "oro", "y", 30, b=.001) for y, r in ((.03, .0202), (.09, .0172), (.216, .0268))]; o.mover(mat(None, (0, yc, 0))); encordado(o, .1, .126, zc, .0172, "cordon", 5); o.volver()
    o.cil((0, yc + .042, zc + .022), .0088, .014, "bronce", "z", 8, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "bronce", "x", 8, b=.0015); [prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "rojo", .0015) for y in (.022, .1)]; culata(o); prisma(o, [(-.09, .096), (-.205, .096), (-.2, .113), (-.1, .113)], .026, "cuero", .005)
    # -- piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador_zjp(o, .0255, .0655, .2, .03)
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.042, -.004), (-.028, -.0045), (-.029, .0045), (-.036, .005)], .017, "oro", .0015, s * .0145) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.001); o.cil((.034, .05, .006), .0062, .008, "rojo", "x", 8, b=.0015)
    gatillo(T.en("rifle", "trigger", FUS + ("smg", "launcher")), "oro"); selector(T.en("rifle", "selector", FUS + ("smg", "launcher")), "oro", "grafito")
    # -- subfusil Kaiken
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); C = [(-.07, .066, .0134, .016), (-.056, .0665, .0176, .0202), (.1, .068, .0186, .0206), (.112, .068, .0184, .0202)]; octo(o, C, "grafito", K); [aro(o, C, y, L=.005) for y in (-.048, .105)]; laca(o, C, -.038, .004, "rojo", .0013, punta=.008)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "verde2", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "indigo", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "oro", .0015); [mon(o, (s * .0153, .055, .03), (0, s, 0), (0, 0, 1), .0105, "insignia", .0004) for s in (1, -1)]
    guardamonte(o, -.014, .026, .032, .005, "oro"); puno(o, -.018, .033, .36, .102, .03); casquillo_ventana(o, .0182, .042, .072, .05, .0115, "bronce"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "oro")
    marco(o, [(-.062, .084), (-.062, .054), (-.11, .04), (-.226, .004), (-.226, .05), (-.206, .084)], .0095, .0195, "grafito", .0025); prisma(o, [(-.08, .083), (-.2, .083), (-.218, .06), (-.2, .066), (-.086, .073)], .022, "rojo", .002); piel(o, [(-.241, 0, .034, .0125, .036), (-.236, 0, .034, .014, .0385), (-.224, 0, .034, .0135, .037)], "goma", 22, 3.4, "y"); prisma(o, [(-.09, .081), (-.19, .081), (-.186, .09), (-.1, .09)], .0185, "cuero", .004)
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "verde2", b=.0012); G = [(.112, .068, .018, .0196), (.118, .068, .0196, .0208), (.24, .068, .0194, .0204), (.268, .068, .016, .0168)]; octo(o, G, "grafito", K); [aro(o, G, y, L=.005) for y in (.123, .243)]; laca(o, G, .134, .212, "hueso", .0014, luces=3)
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "verde2", 18, 2.6); [cascara(o, [(-.012 - i * .0085 - .003, 0, 0, .0138, .0162), (-.012 - i * .0085 + .003, 0, 0, .0138, .0162)], "cordon", 0, 359.9, .0014, 18, 2.6, "z", .0006) for i in range(5)]; piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "oro", 18, 2.8); o.volver()
    cuadrado(o, .262, .3, BS, .0072, .0068, (.274,)); boca(o, .29, BS, .0066, .037); soporte_efe(o, "smg"); prisma(o, [(.246, .05), (.3, .05), (.318, .044), (.296, .04), (.246, .038)], .006, "acero", .0022)
    o = T.en("smg", "magazine"); cargador_zjp(o, .0235, .0335, .185, .026, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0058, .009, "rojo", "x", 8, b=.0015)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes Raiden: tubo de ocho caras con fauces
    o = T.en("launcher"); z = .07; R = .046; octo(o, [(-.35, z, R, R), (.5, z, R, R)], "indigo", .29)
    for a, b, m, d in ((-.33, -.316, "oro", .004), (-.29, -.17, "rojo", .0022), (-.16, -.148, "oro", .004), (.25, .262, "oro", .004), (.275, .41, "rojo", .0022), (.42, .432, "oro", .004)): octo(o, [(a, z, R + d - .001, R + d - .001), (a + .0015, z, R + d, R + d), (b - .0015, z, R + d, R + d), (b, z, R + d - .001, R + d - .001)], m, .29)
    octo(o, [(.45, z, R + .002, R + .002), (.462, z, R + .012, R + .012), (.505, z, R + .016, R + .016), (.52, z, R + .008, R + .008)], "bronce", .29); o.cil((0, .5205, z), .04, .003, "negro", "y", 28); o.torno((0, -.34, z), [(R - .008, .0), (R + .003, .0), (R + .017, -.05), (R + .015, -.056), (R + .008, -.054)], "grafito", "y", 8, cerrado=True); o.cil((0, -.348, z), .038, .004, "negro", "y", 24)
    for i in range(8): a = math.pi * (i + .5) / 4; c, s = math.cos(a), math.sin(a); r = .054; cuerno(o, [(c * r, .505, z + s * r), (c * (r + .003), .524, z + s * (r + .003)), (c * (r - .002), .54, z + s * (r - .002)), (c * (r - .013), .551, z + s * (r - .013))], [.0066, .0056, .0036, .0006], "hueso", 7)
    o.torno((0, .5, z), [(.033, -.05), (.033, .03), (.031, .05), (.022, .08), (.012, .1), (.0005, .108)], "rojo", "y", 28); o.torno((0, .5, z), [(.0338, .018), (.0338, .026)], "oro", "y", 28, tapas=False)
    for s in (1, -1): mon(o, (s * (R + .0004), .03, z), (0, s, 0), (0, 0, 1), .027, "insignia", .001); [o.caja((s * (R + .0026), .345 - .03 + i * .03, z), (.002, .014, .014), "brasa", b=.0006) for i in range(3)]
    encordado(o, .11, .23, z, R + .0035, "cordon2", 11); o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "verde2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "cuero", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "verde2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)
    # -- pistola Tanto
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.128, b - .022), (.106, b - .033), (.055, b - .031), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "indigo", .0028); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0175), (-.05, b - .0175)], .026, "oro", .0008)
    puno(o, -.016, b - .014, .32, .113, .0305); guardamonte(o, -.004, .054, b - .03, b - .062, "oro", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "rojo", .0025); [o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008) for s in (1, -1)]; [mon(o, (s * .0125, .08, b - .0238), (0, s, 0), (0, 0, 1), .0058, "insignia", .0003, 6) for s in (1, -1)]
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, .0112, .0106), (-.049, 0, .013, .0122), (.116, 0, .013, .0122), (.131, -.0014, .0104, .0094)]; octo(o, S, "grafito", K); laca(o, S, .034, .104, "rojo", .0009, .55, .008, 2); [o.caja((s * .0131, -.044 + i * .0052, .0005), (.0016, .0026, .0165), "bronce", b=.0006) for s in (1, -1) for i in range(6)]
    casquillo_ventana(o, .0128, .01, .0055, .034, .009, "oro"); o.caja((0, .112, .0142), (.0032, .008, .0048), "oro", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "oro", .001)
    cargador_zjp(T.en("pistol", "magazine"), .0212, .0295, .1, .004, .0192); gatillo(T.en("pistol", "trigger"), "oro")
    # -- brazo: guante y manga compartidos; kote de varillas atadas
    brazo_efe(T); o = T.en("brazo", "antebrazo", juego="_zjp"); G = [(.05, 0, .001, .0372, .0362), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.27, 0, .001, .029, .027)]; I = lambda y: (y, *(np.interp(y, [g[0] for g in G], [g[k] for g in G]) for k in range(1, 5)))
    S = [I(y) for y in (.062, .1, .15, .2, .264)]; cascara(o, S, "verde", 8, 172, .0056, 26, 2.2, "y", .002); [o.tubo([en_piel(S, y, a, .0062, 2.2) for a in np.linspace(8, 172, 17)], .0018, "oro", 6) for y in (.064, .262)]
    for g, m in ((30, "hueso"), (60, "hueso"), (90, "rojo"), (120, "hueso"), (150, "hueso")): cascara(o, [I(y) for y in (.076, .12, .17, .21, .25)], m, g - 10, g + 10, .0088, 6, 2.2, "y", .0024)
    for y in (.095, .163, .231): o.tubo([en_piel(S, y, a, .0098, 2.2) for a in np.linspace(12, 168, 21)], .0015, "cordon", 5)
    mon(o, (0, .13, .0452), (-1, 0, 0), (0, -1, 0), .0072, "insignia", .0009, 6); return T.o
