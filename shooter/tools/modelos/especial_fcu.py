"""Arma especial y dron de la FCU. Rotativa Superávit: carcasa azul de fibra brillante con molduras de cromo, tapa y gatillo de oro, la pantalla
con el gráfico que baja y seis caños de riel en ramillete (pieza aparte, gira en y). Cadete: cuadricóptero plegable con lomo de auto
deportivo, faros blancos y un aro de luz en cada punta."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, cascara, cerrar
from fcu_contratistas import sello
from armas import prisma, en_piel, empunadura, guardamonte, gatillo
from armas_fcu import MATS as M0, seccion
from especial_asc import plano, pinta, loft, viga, helice, taco, tornillo, liso, lamina, copias, talle, I4, ESPEJO

MATS = {k: dict(v, ba=0.) for k, v in M0.items()}
# todo de vidriera: casi sin gasto, sin relieve y con la trama de la fibra a la vista
MATS.update(carbono=dict(c=(17, 30, 74), r=.2, me=.3, g=.05, s=.12, ba=0., fi=(70, 92, 150), lu=.06, tra=.0042, ct=(34, 58, 128), tk=.62), capo=dict(c=(22, 39, 92), r=.6, me=0., g=.04, s=.12, ba=0., fi=(70, 92, 150), lu=.06, tra=.0042, ct=(36, 58, 124), tk=.5),
            cromo=dict(c=(186, 192, 202), r=.15, me=.96, g=0., s=.08, ba=0., fi=(226, 232, 240), lu=.03), oro=dict(c=(206, 150, 58), r=.23, me=.9, g=.03, s=.1, ba=0., fi=(250, 214, 130), lu=.05),
            cian=dict(c=(4, 132, 206), r=.5, g=0., s=0., ba=0., em=1.), faro=dict(c=(236, 242, 250), r=.5, g=0., s=0., ba=0., em=1.), pantalla=dict(c=(6, 22, 34), r=.62, me=0., g=0., s=0., ba=0.),
            acolchado=dict(M0["acolchado"], c=(34, 42, 64), c2=(28, 35, 54), g=.2, ba=0.), correa=dict(M0["correa"], ba=0.))
for _k, _l in (("azul2", .15), ("plata", .2), ("grafito", .4), ("cobre", .2), ("blanco", .1), ("azul", .2)): MATS[_k].update(lu=_l, g=MATS[_k]["g"] * .4, s=MATS[_k]["s"] * .5)
for _k in ("oro", "grafito", "azul2", "cromo", "cian", "pantalla", "luz", "faro"): MATS[_k + "C"] = dict(MATS[_k])         # lo que queda pegado a la cara lleva más lugar en el atlas
CHICO = {**{k + "C": 1.5 for k in ("oro", "grafito", "azul2", "cromo", "cian", "pantalla", "luz", "faro")}, "goma": .7, "cobre": .8}
ZC, E = .102, 3.2                             # altura del eje de los caños y cuánto de cuadrada es la carcasa
C = [(-.252, 0, ZC, .034, .036), (-.244, 0, ZC, .043, .044), (-.2, 0, ZC, .0545, .0535), (-.08, 0, ZC, .061, .057), (.09, 0, ZC, .063, .058), (.17, 0, ZC, .0605, .0565), (.214, 0, ZC, .0535, .053), (.222, 0, ZC, .05, .05)]


def sobre(o, y, g, d=0., s=None):
    """Se para sobre la carcasa en el ángulo g (0 derecha, 90 arriba): x a lo largo del arma, z para afuera."""
    p, a, b = (V(en_piel(C, y, q, d, E)) for q in (g, g - 3, g + 3)); u = b - a; s = s or (1 if math.cos(math.radians(g)) >= 0 else -1); plano(o, p, (0, s, 0), u * s if abs(math.cos(math.radians(g))) > .2 else (-s * 1., 0, 0))


def moldura(o, pts, r, m, d=0., n=5, k=6, lados=(1, -1), hueco=None):
    """Moldura que corre por la carcasa: puntos (y, ángulo) suavizados. hueco: tramo (y0, y1) que del lado derecho queda libre para el radiador."""
    P = V(pts, float); q = []
    for u in np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1): i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    en = lambda y: (y, np.interp(y, [a for a, _ in q], [b for _, b in q]))
    for s in lados:
        for t in ([q] if s < 0 or not hueco else [[*(p for p in q if p[0] < hueco[0] - .004), en(hueco[0])], [en(hueco[1]), *(p for p in q if p[0] > hueco[1] + .004)]]): o.tubo([en_piel(C, y, g if s > 0 else 180 - g, d, E) for y, g in t], r, m, k)


def panel(o, y0, y1, a0, a1, m, g=.0014, n=6, labio=.0008): cascara(o, [(y, *seccion(C, y)) for y in [y0, *(c[0] for c in C if y0 < c[0] < y1), y1]], m, a0, a1, g, n, E, "y", labio)


def par(o, y0, y1, a, w, m, g=.0014, n=5, labio=.0008): [panel(o, y0, y1, c - w, c + w, m, g, n, labio) for c in (a, 180 - a)]


def cinta(o, P, W, G, m):
    """Correa: rectángulo de alto W y grueso G que sigue los puntos, siempre parado."""
    P = V(P, float); n = len(P); v = []
    for i, p in enumerate(P):
        d = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, (0, 0, 1.)); a /= np.linalg.norm(a); b = np.cross(a, d); w, g = W[i] / 2, G[i] / 2; v += [p + a * x * g + b * z * w for x, z in ((1, -.8), (1, .8), (.4, 1), (-.4, 1), (-1, .8), (-1, -.8), (-.4, -1), (.4, -1))]
    cerrar(o, v, [(j * 8 + i, j * 8 + (i + 1) % 8, (j + 1) * 8 + (i + 1) % 8, (j + 1) * 8 + i) for j in range(n - 1) for i in range(8)] + [tuple(range(7, -1, -1)), tuple((n - 1) * 8 + i for i in range(8))], m)


HUECO = (-.0955, .0315)                       # donde va el radiador, del lado de afuera


# -- Rotativa Superávit --------------------------------------------------------------------------------------------------
def arma(T):
    o = T.en("arma", "cuerpo"); piel(o, C, "carbono", 28, E, "y")
    # nariz: rodamiento de cromo con hilo de oro; adentro, oscuro
    o.torno((0, 0, ZC), [(.05, .204), (.061, .2095), (.0608, .2235), (.054, .2395), (.0495, .243), (.0485, .222)], "cromo", "y", 28, tapas=False); o.torno((0, 0, ZC), [(.0605, .2138), (.0628, .216), (.0605, .2182)], "oro", "y", 28, tapas=False); o.cil((0, .2228, ZC), .0486, .001, "negro", "y", 10)
    [tornillo(o, (math.cos(a) * .0578, .2305, ZC + math.sin(a) * .0578), .0026, "oro", "y", 1, .0016) for a in (math.pi * (k + .5) / 3 for k in range(6))]
    # molduras: la de cromo barre el costado como en un auto, con el hilo de oro abajo
    moldura(o, [(-.238, 18), (-.17, 6), (-.06, -14), (.07, -22), (.2, -20)], .0026, "cromo", n=3, hueco=HUECO); moldura(o, [(-.236, 7), (-.17, -5), (-.06, -23), (.07, -31), (.2, -29)], .0013, "oro", n=3, k=4, hueco=HUECO)
    par(o, -.186, .196, 31, 1.6, "blanco", .0007, 1, .0001); par(o, -.186, .196, 36.5, 1.6, "blanco", .0007, 1, .0001)
    # costados: el sello de Meridian en su medalla y las branquias
    for g in (4, 176):
        sobre(o, .118, g, .0004); o.torno((0, 0, 0), [(.0226, -.003), (.0222, .0026), (.0194, .0034), (.0186, .0012), (.0002, .0012)], "cromo", "z", 20, tapas=False); o.torno((0, 0, 0), [(.0192, .0022), (.0002, .0028)], "azul2", "z", 20, tapas=False); o.volver(); p = V(en_piel(C, .118, g, .003, E)); s = 1 if g < 90 else -1; sello(o, p, (0, s, 0), (0, 0, 1), .0158, .0004, "oro")
        for i in range(4): sobre(o, .036 - i * .0145, g + (4 if s > 0 else -4) + i * 1.2 * s, 0.); o.caja((-.004 * 0, 0, .0004), (.0052, .029 - i * .0035, .0026), "negro"); o.caja((s * .0044, 0, .0008), (.0022, .031 - i * .0035, .0032), "cromo", afina=(.6, .96)); o.volver()
        for i in range(5): sobre(o, -.118 - i * .0145, g + (17 if s > 0 else -17), .0002); o.caja((0, 0, .0004), (.0088, .0056, .002), "cian" if i < 4 else "grafito", afina=(.8, .7)); o.volver()
    # vientre y cola de plata
    panel(o, -.2, -.02, 236, 304, "plata", .0024, 6, .0012); cola(o); talle(o, "C", MATS, lambda: (tapa(o), pantalla(o))); bajo(o); derecha(o)
    ramillete(T)


def cola(o):
    """Toma de la turbina que enfría: aro de cromo, hilo de luz y las paletas."""
    o.torno((0, 0, ZC), [(.0315, -.248), (.033, -.2575), (.0425, -.2585), (.0465, -.25), (.044, -.239)], "cromo", "y", 26, tapas=False); o.cil((0, -.2475, ZC), .0325, .001, "negro", "y", 10); o.torno((0, 0, ZC), [(.0302, -.2535), (.0332, -.2535)], "cian", "y", 24, tapas=False)
    for k in range(8): o.mover(mat(rot("y", 45 * k), (0, -.2505, ZC))); o.mover(mat(rot("z", 34), (0, 0, .0185))); o.caja((0, 0, 0), (.0088, .0013, .0235), "plata"); o.volver(); o.volver()
    o.torno((0, 0, ZC), [(.0002, -.2585), (.006, -.2562), (.0085, -.248)], "oro", "y", 10, tapas=False)


def tapa(o):
    """La tapa bañada en oro: es lo que más cerca queda de la cara, así que lleva bisagras, cierre y el gráfico grabado."""
    z = ZC + .0565; prisma(o, [(-.196, z - .012), (.022, z - .012), (.022, z + .0012), (.014, z + .007), (-.176, z + .0045), (-.196, z - .0028)], .086, "grafito", .002); prisma(o, [(-.184, z - .004), (.012, z - .004), (.012, z + .0052), (.004, z + .0118), (-.166, z + .0092), (-.184, z + .0015)], .066, "oro", .0032)
    plano(o, (0, -.078, z + .0105), (1, 0, 0), (0, 1, .0153)); o.caja((0, .004, .0004), (.048, .132, .0016), "azul2", b=.0006); H = (.05, .042, .046, .034, .027, .029, .018, .01); [o.caja((-.0186 + i * .0053, -.045 + h / 2, .0014), (.0036, h, .0014), "oro") for i, h in enumerate(H)]
    L = [(-.0186 + i * .0053, -.036 + h * 1.18) for i, h in enumerate(H)]; [viga(o, (*a, .0018), (*b, .0018), .0013, .0009, "cian", 0) for a, b in zip(L, L[1:])]; o.caja((0, .0545, .0014), (.036, .0022, .001), "cian"); [tornillo(o, (s * .0285, y, .0002), .0026, "cromo") for s in (1, -1) for y in (-.074, .074)]; o.volver()
    for y in (-.14, -.03): o.cil((.0375, y, z + .0025), .0042, .026, "cromo", "y", 8); o.cil((.0375, y, z + .0025), .0024, .031, "oro", "y", 6)
    prisma(o, [(-.1, z - .002), (-.066, z - .002), (-.07, z + .0074), (-.096, z + .0074)], .01, "cromo", .0014, -.0372); o.caja((-.0372, -.083, z + .008), (.0052, .014, .0014), "cian")


def pantalla(o):
    """Proyector y vidrio con los tiros que quedan: un gráfico que baja. Mira al que tira, por debajo de la línea de mira y corrido a la izquierda."""
    x = -.059; prisma(o, [(.034, ZC + .03), (.088, ZC + .03), (.086, ZC + .0555), (.068, ZC + .061), (.044, ZC + .061), (.036, ZC + .053)], .044, "grafito", .0024, x); prisma(o, [(.04, ZC + .0505), (.082, ZC + .0505), (.081, ZC + .0545), (.041, ZC + .0545)], .0456, "oro", .0008, x)
    plano(o, (x, .0349, ZC + .0415), (1, 0, 0), (0, .085, 1)); lamina(o, (0, 0, -.0004), (.036, .0165, .0016), "azul2", .001); [taco(o, (-.0115 + i * .0058, 0, .0016), (.0032, .0095, .0012), "cian" if i < 3 else "oro") for i in range(5)]; o.volver()
    o.mover(mat(rot("z", -12) @ rot("x", -14), (x - .003, .063, ZC + .0605))); w, h = .068, .0335; o.caja((0, 0, .0005), (w * .82, .0105, .005), "cromo", b=.0014); o.caja((0, -.0008, .0034), (w * .7, .0032, .0014), "cian")
    P = [(-w / 2 + .004, .0055), (w / 2 - .009, .0055), (w / 2, .0125), (w / 2, h + .0025), (w / 2 - .0045, h + .0065), (-w / 2 + .01, h + .0065), (-w / 2, h - .001), (-w / 2, .0095)]
    loft(o, [(-.0011, P), (.0011, P)], "pantalla"); Q = P + P[:1]; [viga(o, (a[0], 0, a[1]), (b[0], 0, b[1]), .0024, .0022, "cromo" if i % 4 != 3 else "oro", 0, (0, 1, 0)) for i, (a, b) in enumerate(zip(Q, Q[1:]))]
    plano(o, (0, -.0013, .0075), (1, 0, 0), (0, 0, 1)); H = V((.036, .031, .033, .025, .02, .0215, .013, .007)) * .66; r = lambda x0, y0, x1, y1, m, e=.0003: pinta(o, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], m, e)
    [r(-.029 + i * .0051, .0055, -.0256 + i * .0051, .0055 + b, "cian" if i < 6 else "luz") for i, b in enumerate(H)]; L = [(-.0273 + i * .0051, .008 + b) for i, b in enumerate(H)]; [pinta(o, [a, b, (b[0], b[1] + .0011), (a[0], a[1] + .0011)], "faro", .0005) for a, b in zip(L, L[1:])]
    r(-.03, .0032, .029, .004, "luz"); sello(o, (.0218, .0238, 0), (1, 0, 0), (0, 1, 0), .0066, .0004, "oro"); [r(.0135, .0075 + k * .0045, .0285 - k * .004, .0094 + k * .0045, "cian") for k in range(2)]; o.volver(); o.volver()


def bajo(o):
    liso(o, lambda: empunadura(o, -.018, .033, .36, .102, .03, "goma", "oro", "azul")); guardamonte(o, -.014, .026, .032, .005, "oro", .0105); o.mover(mat(None, (0, .001, .042))); gatillo(o, "oro"); o.volver()
    prisma(o, [(-.062, .062), (.244, .062), (.24, .05), (.228, .042), (.178, .042), (.15, .049), (.112, .049), (.098, .035), (.034, .031), (-.03, .032), (-.054, .044)], .0265, "plata", .003); prisma(o, [(-.058, .062), (.236, .062), (.232, .0535), (-.056, .0535)], .037, "azul2", .002)
    for s in (1, -1): o.caja((s * .0189, .09, .0578), (.0012, .1, .0026), "cian"); [tornillo(o, (s * .0133, y, z), .003, "oro", "x", s) for y, z in ((-.036, .049), (.222, .0475))]; tornillo(o, (s * .0133, .016, .045), .005, "oro", "x", s, .002); o.caja((s * .0162, .0095, .0462), (.0022, .0135, .0032), "oro")
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); [taco(o, (0, .0162, -.012 - i * .0095), (.0215, .003, .0045), "goma") for i in range(4)]; piel(o, [(-.066, 0, 0, .013, .0154), (-.0625, 0, 0, .0158, .0185), (-.054, 0, 0, .0156, .0182)], "oro", 16, 2.8); piel(o, [(-.002, 0, 0, .0155, .0182), (.013, 0, 0, .0165, .02)], "cromo", 16, 2.8); o.volver()


def derecha(o):
    """Del lado de afuera: el radiador de cobre, los enganches y la correa acolchada."""
    panel(o, -.0935, .0295, -35, -1, "grafito", .0016, 5, .001)
    for z, y0, y1 in ((-.0095, -.088, .016), (-.0225, -.08, .024)): o.tubo([(.0625, y0, ZC + z), (.0705, y0 + .012, ZC + z), (.0705, y1 - .012, ZC + z), (.0625, y1, ZC + z)], .0046, "cobre", 7)
    for i in range(5): o.caja((.0695, -.058 + i * .012, ZC - .016), (.0155, .0022, .0285), "cromo")
    for y, a in ((-.2, 22), (.166, 24)): sobre(o, y, a); o.caja((0, 0, .003), (.02, .015, .007), "cromo", afina=(.8, .7)); o.volver()
    P = [en_piel(C, -.2, 22, .009, E), (.075, -.18, .104), (.0885, -.142, .074), (.0965, -.1, .056), (.101, -.055, .0455), (.1025, -.012, .042), (.101, .032, .0455), (.0965, .076, .056), (.088, .116, .074), (.076, .15, .104), en_piel(C, .166, 24, .009, E)]; n = len(P)
    cinta(o, P, [.018] * n, [.0032] * n, "correa"); cinta(o, P[2:9], [.022, .033, .036, .036, .036, .033, .022], [.006, .0118, .0135, .0138, .0135, .0118, .006], "acolchado"); [cinta(o, [V(P[i]) + (V(P[i + 1]) - V(P[i])) * t for t in (.3, .72)], [.0215] * 2, [.0068] * 2, "oro") for i in (1, 8)]


def ramillete(T):
    """Seis caños de cromo alrededor del eje; bobinas de cobre atrás y tres filas de anillos que se prenden de atrás para adelante. Se modela un caño y se repite."""
    R = .0312; o = T.en("arma", "giro"); o.torno((0, 0, 0), [(.0465, -.012), (.0465, .006), (.0425, .0125)], "grafito", "y", 24, tapas=False); o.torno((0, 0, 0), [(.0425, .0125), (.0455, .016), (.0425, .0205), (.012, .0215)], "oro", "y", 24, tapas=False)
    o.torno((0, 0, 0), [(.0105, .02), (.0105, .462)], "grafito", "y", 8, tapas=False); o.torno((0, 0, 0), [(.0125, .446), (.0105, .466), (.0002, .476)], "oro", "y", 10, tapas=False)
    for y, m in ((.139, "cromo"), (.247, "cromo"), (.355, "cromo"), (.44, "oro")): o.torno((0, y, 0), [(.012, -.0055), (.0444, -.0055), (.0444, .0055), (.012, .0055)], m, "y", 24, tapas=False)
    for y in (.139, .355): [taco(o, (math.cos(a) * .0442, y, math.sin(a) * .0445), (.0062, .006, .0062), "azul2") for a in (math.pi / 3 * (k + .5) for k in range(6))]
    o = copias(T, "arma", "giro", [mat(rot("y", 60 * k)) for k in range(6)], "cano"); o.mover(mat(None, (R, 0, 0))); o.torno((0, 0, 0), [(.0092, .02), (.0092, .466)], "cromo", "y", 11, tapas=False)
    o.torno((0, .049, 0), [(.0092, -.0235), (.0142, -.0125), (.0122, 0), (.0142, .0125), (.0092, .0235)], "cobre", "y", 11, tapas=False)
    for y in (.108, .216, .324): o.torno((0, y, 0), [(.009, -.0072), (.0128, -.0046), (.0128, .0046), (.009, .0072)], "cian", "y", 10, tapas=False)
    o.torno((0, .47, 0), [(.009, -.005), (.0128, .001), (.0126, .0245), (.0076, .026)], "cromo", "y", 11, tapas=False); o.cil((0, .4955, 0), .0078, .0005, "negro", "y", 8); o.caja((0, .4958, 0), (.0118, .0012, .0026), "cian"); o.volver()


# -- Cadete ---------------------------------------------------------------------------------------------------------------
PUNTAS, RA = [(s * .232, q * .2 + (.012 if q > 0 else -.004)) for q in (1, -1) for s in (1, -1)], .088
PERFIL = [(1, 0), (.93, .34), (.74, .7), (.5, .9), (.3, .86), (-.3, .86), (-.5, .9), (-.74, .7), (-.93, .34), (-1, 0), (-.86, -.55), (-.5, -.8), (.5, -.8), (.86, -.55)]      # capó: dos lomos y el valle al medio
FUS = [(-.178, .034, .016, .012), (-.168, .05, .022, .012), (-.12, .068, .034, .007), (-.04, .078, .04, .003), (.05, .08, .037, .001), (.115, .073, .029, -.002), (.155, .06, .0215, -.006), (.182, .04, .0145, -.0095), (.19, .03, .01, -.011)]      # y, medio ancho, alto, z


def en_capo(y, k):
    """Punto del capó: k = índice (con fracción) en PERFIL."""
    w, h, z = (np.interp(y, [f[0] for f in FUS], [f[j] for f in FUS]) for j in (1, 2, 3)); i = int(k) % len(PERFIL); f = k - int(k); a, b = V(PERFIL[i]), V(PERFIL[(i + 1) % len(PERFIL)]); p = a + (b - a) * f; return V([p[0] * w, y, z + p[1] * h])


def dron(T):
    o = T.en("dron", "cuerpo"); loft(o, [(y, [(x * w, z + q * h) for x, q in PERFIL]) for y, w, h, z in FUS], "capo")
    Y = [f[0] for f in FUS]
    for k, s in ((0, 1), (9, -1)): o.tubo([en_capo(y, k) + V([s * .0006, 0, 0]) for y in Y], .0027, "oro", 4)                                                  # el filo dorado
    o.tubo([en_capo(Y[-1], 0), en_capo(Y[-1], 0) + V([-.01, .004, 0]), en_capo(Y[-1], 9) + V([.01, .004, 0]), en_capo(Y[-1], 9)], .0027, "oro", 4)
    for s, k in ((1, 2.5), (-1, 6.5)): o.tubo([en_capo(y, k) + V([0, 0, .0006]) for y in (-.13, -.06, .02, .1, .15)], .0014, "cromo", 5)
    # parabrisas, tomas del capó, alerón y escapes
    piel(o, [(-.075, 0, .0315, .012, .004), (-.055, 0, .034, .024, .0105), (-.01, 0, .034, .03, .0135), (.035, 0, .031, .026, .0085), (.06, 0, .0285, .012, .003)], "visor", 18, 2.3, "y"); [o.tubo([(s * .0245, -.056, .0405), (s * .031, -.01, .0415), (s * .0265, .035, .0355)], .0012, "cromo", 5) for s in (1, -1)]
    for s in (1, -1):
        for i in range(3): p = en_capo(.088 + i * .013, 2.8 if s > 0 else 6.2); q = en_capo(.088 + i * .013, 4.0 if s > 0 else 5.0); viga(o, p * .85 + q * .15 + V([0, 0, .0004]), p * .1 + q * .9 + V([0, 0, .0004]), .0055, .002, "negro", 0)
        o.torno((s * .021, -.176, .018), [(.0078, -.0085), (.0095, -.0105), (.0112, -.008), (.0104, .003)], "cromo", "y", 14, tapas=False); o.cil((s * .021, -.1835, .018), .0082, .001, "cian", "y", 10); viga(o, (s * .044, -.148, .03), (s * .049, -.161, .0545), .0075, .02, "cromo", .0012, (0, 1, 0))
    prisma(o, [(-.178, .0545), (-.146, .0545), (-.147, .058), (-.177, .06)], .118, "capo", .0012); o.caja((0, -.1785, .0572), (.1, .0014, .0028), "cian")
    for k in (4.27, 4.73):
        for a, b in ((.066, .1), (.137, .16), (.16, .184), (-.144, -.105), (-.105, -.078)): viga(o, en_capo(a, k), en_capo(b, k), .0042, .0016, "blanco", 0)
    # trompa: faros rasgados, parrilla y labio
    for s in (1, -1):
        a, b = V([s * .017, .1905, .0]), V([s * .054, .1665, .0045]); viga(o, a, b, .014, .0135, "cromo", .002); d = V([s * .3, .95, 0]) * .0068; viga(o, a * .93 + b * .07 + d, a * .07 + b * .93 + d, .0024, .0074, "faro", 0); viga(o, a * .93 + b * .07 + d - V([0, 0, .0056]), a * .1 + b * .9 + d - V([0, 0, .0056]), .0022, .0016, "cian", 0)
    loft(o, [(z, [(x * (1 - e * .05), y - e * .003) for x, y in ((.029, .1985), (-.029, .1985), (-.047, .188), (-.0665, .154), (-.055, .146), (.055, .146), (.0665, .154), (.047, .188))]) for z, e in ((-.0208, 1), (-.0196, 0), (-.0172, 0), (-.016, 1))], "cromo", "z")          # el labio, de una sola pieza por debajo de la trompa
    o.caja((0, .1905, .0), (.027, .006, .0085), "negro"); sello(o, (0, .1938, .0005), (-1, 0, 0), (0, 0, 1), .0052, .0004, "oro"); sello(o, (0, .118, en_capo(.118, 4.5)[2] + .0002), (1, 0, 0), (0, 1, -.16), .0125, .0006, "oro")
    # brazos: bisagra de oro en la raíz, cromo hasta la punta. El derecho se repite espejado
    for n, (x, y) in enumerate(PUNTAS[::2]):
        o = copias(T, "dron", "cuerpo", (I4, ESPEJO), f"brazo{n}"); q = math.copysign(1, y); a, b = V([.066, q * .084 + (0 if q > 0 else -.004), .003]), V([x, y, .012]); L = np.linalg.norm(b - a); d = (b - a) / L
        viga(o, a - d * .006, a + d * .019, .03, .0145, "cromo", 0); o.torno((a[0] + d[0] * .008, a[1] + d[1] * .008, .003), [(.0106, -.0125), (.0112, .0098), (.0092, .0118)], "oro", "z", 10); viga(o, a + d * .012, a + d * .056, .0165, .0125, "azul2", 0)
        v = []; n = np.cross(d, (0, 0, 1.)); u = np.cross(n, d)
        for t, w, h in ((.03, .0066, .0054), (L * .55, .005, .0046), (L, .0056, .005)): v += [a + d * t + n * w * cx + u * h * cz for cx, cz in ((1, -.45), (1, .45), (.45, 1), (-.45, 1), (-1, .45), (-1, -.45), (-.45, -1), (.45, -1))]
        cerrar(o, v, [(j * 8 + i, j * 8 + (i + 1) % 8, (j + 1) * 8 + (i + 1) % 8, (j + 1) * 8 + i) for j in range(2) for i in range(8)] + [tuple(range(7, -1, -1)), tuple(16 + i for i in range(8))], "cromo"); viga(o, a + d * .062 - u * .0058, a + d * (L - RA - .006) - u * .005, .003, .0014, "cian", 0)
        # aro de luz: cromo por arriba y por adentro, cian por abajo y por todo el canto de afuera; cuelga de tres rayos
        c = (x, y, .014); o.torno(c, [(RA + .0042, .0028), (RA + .0018, .0056), (RA - .0022, .005), (RA - .0048, .0004)], "cromo", "z", 20, tapas=False); o.torno(c, [(RA - .0048, .0004), (RA - .001, -.0056), (RA + .0044, -.0038), (RA + .0058, 0), (RA + .0042, .0028)], "cian", "z", 20, tapas=False)
        o.torno(c, [(.0085, -.0165), (.0132, -.012), (.0132, .002), (.007, .0042)], "cromo", "z", 10); g0 = math.atan2(-d[1], -d[0])
        for k in (1, 2): w = g0 + 2 * math.pi * k / 3; e = V([math.cos(w), math.sin(w), 0]); viga(o, V(c) + e * .01 + V([0, 0, -.007]), V(c) + e * (RA - .001) + V([0, 0, -.002]), .004, .0048, "cromo", 0)
        o.torno((x, y, -.0022), [(.0002, -.0012), (.006, -.0008), (.0072, .0005)], "cian", "z", 8, tapas=False)
    panza(T.en("dron", "cuerpo")); o = T.en("dron", "helice"); helice(o, RA - .009, "azul2", "oro", 3, .021, "cromo", .0102, 30, 11, .01, .002, .0062)
    ojo(T.en("dron", "ojo"))


def panza(o):
    """Desde abajo: bandeja de plata, el sello grande y dos líneas de luz que apuntan para adelante."""
    f = lambda y: np.interp(y, [q[0] for q in FUS], [q[3] - .8 * q[2] for q in FUS]); W = [(-.12, .037), (-.075, .05), (-.04, .053), (.05, .053), (.075, .049), (.116, .034)]
    loft(o, [(y, [(-w, f(y) + .005), (w, f(y) + .005), (w, f(y) - .0008), (w * .95, f(y) - .0026), (-w * .95, f(y) - .0026), (-w, f(y) - .0008)]) for y, w in W], "plata")
    loft(o, [(y, [(-w, f(y) + .001), (w, f(y) + .001), (w, f(y) - .0034), (-w, f(y) - .0034)]) for y, w in ((-.082, .024), (-.062, .034), (-.04, .034), (.05, .034), (.088, .013))], "carbono")
    zc = f(-.03) - .0034; plano(o, (0, -.03, zc), (1, 0, 0), (0, -1, .0)); o.torno((0, 0, 0), [(.0335, 0), (.0328, .003), (.0295, .0026)], "cromo", "z", 24, tapas=False); o.torno((0, 0, 0), [(.0298, .0024), (.0002, .0032)], "carbono", "z", 24, tapas=False); sello(o, (0, 0, .0028), (1, 0, 0), (0, 1, 0), .0245, .0006, "oro"); o.volver()
    for s in (1, -1): a, b, c = [(s * x, y, f(y) - .0036) for x, y in ((.041, -.05), (.041, .05), (.026, .104))]; viga(o, a, b, .0036, .0022, "cian", 0); viga(o, b, c, .0036, .0022, "cian", 0); [o.caja((s * (.012 + i * .0075), -.095, f(-.095) - .0036), (.0034, .024, .0016), "negro") for i in range(3)]; [tornillo(o, (s * x, y, f(y) - .003), .0028, "oro", "z", -1) for x, y in ((.028, .1), (.044, -.077))]
    o.torno((0, .118, f(.118) - .001), [(.012, -.0065), (.0185, -.0065), (.021, -.003), (.021, .006)], "cromo", "z", 18)


def ojo(o):
    """Cámara de bola con el origen en su centro."""
    o.torno((0, 0, 0), [(.0002, -.0165), (.0105, -.0128), (.0163, -.003), (.0145, .008), (.0085, .0142), (.0002, .0165)], "grafito", "z", 12, tapas=False); o.torno((0, 0, 0), [(.0116, .008), (.0118, .0165), (.0094, .0165)], "cromo", "y", 14, tapas=False); o.torno((0, 0, 0), [(.0096, .0155), (.006, .0182), (.0002, .0192)], "visor", "y", 12, tapas=False); o.torno((.002, 0, .002), [(.0032, .0182), (.0002, .0202)], "faro", "y", 10, tapas=False)
    [o.cil((s * .0158, 0, 0), .0062, .0036, "oro", "x", 10) for s in (1, -1)]


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = CHICO; return T.o
