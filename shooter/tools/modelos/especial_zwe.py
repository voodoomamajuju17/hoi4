"""Arma especial y dron de la Hermandad de Atamanes (ZWE): el Cañón del Desolador, caño gordo de plomo y cobre con cono de cerámica, dibujos cosacos
rayados en el plomo, Geiger de aguja a la vista y mochila con el reactor; e Igrushka, el cuadricóptero de juguete que cuelga una granada más grande que él."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, cascara, tor, cerrar
from armas import prisma, empunadura, guardamonte, gatillo
from armas_gen import MATS as M0
from nas_yanakuna import caja, torno, lienzo
from efe_infantes import suave
from especial_zan import cano, cable, tuerca, fuelle, cuna, ligera, TAU
from especial_zwb import cuadro, letrero, LETRAS

MATS = {k: dict(M0[k]) for k in ("cuero2", "correa", "goma", "madera", "laton", "acero", "grafito", "k_blanco", "k_rojo", "k_negro", "cinta_n", "negro", "vidrio", "ambar")}
for _m in MATS.values(): _m["ba"] = 0.
MATS.update(
    plomo=dict(c=(114, 116, 122), c2=(84, 86, 94), cm=.35, cu=.5, cb=.25, r=.58, me=.45, g=.75, s=1., ba=0., fi=(168, 170, 176), pan=2.4, pl=.15), plomo2=dict(c=(84, 86, 93), c2=(68, 70, 77), cm=.5, cu=.5, cb=.2, r=.6, me=.45, g=.8, s=1., ba=0., fi=(152, 154, 160)),
    rayado=dict(c=(206, 206, 202), r=.4, me=.6, g=0., s=.35, ba=0.), hierro=dict(c=(70, 67, 63), c2=(55, 52, 49), cm=.6, cu=.5, cb=.15, r=.5, me=.5, g=.7, s=.95, ba=0., fi=(152, 142, 126), ox=.2),
    cobre=dict(c=(196, 106, 60), c2=(132, 84, 58), cm=.35, cu=.45, cb=.2, r=.34, me=.85, g=.6, s=.95, ba=0., fi=(240, 176, 128)), ceramica=dict(c=(190, 178, 154), c2=(140, 112, 88), cm=.12, cu=.5, cb=.3, r=.6, me=0., g=.6, s=1., ba=0., fi=(222, 214, 196)), ceramica2=dict(c=(152, 137, 118), c2=(94, 80, 70), cm=.09, cu=.5, cb=.35, r=.66, me=0., g=.6, s=1., ba=0., fi=(204, 188, 164)), ceramica3=dict(c=(102, 91, 84), c2=(54, 48, 46), cm=.08, cu=.5, cb=.35, r=.74, me=0., g=.6, s=1., ba=0., fi=(172, 156, 142)),
    hollin=dict(c=(50, 43, 41), c2=(74, 57, 50), cm=.05, cu=.45, cb=.35, r=.85, me=0., g=.4, s=.9, ba=0., fi=(118, 98, 86)), cereza=dict(c=(76, 34, 28), c2=(40, 28, 26), cm=.03, cu=.5, cb=.35, r=.75, me=0., g=.3, s=.7, ba=0., fi=(136, 66, 48)), brasa=dict(c=(43, 26, 23), c2=(74, 30, 21), cm=.05, cu=.5, cb=.3, r=.85, me=0., g=0., s=.5, ba=0.),
    esmalte=dict(c=(94, 104, 74), c2=(78, 88, 62), cm=.6, cu=.5, cb=.15, r=.42, me=.15, g=.95, s=.95, ba=0., fi=(150, 146, 126), ox=.12), dial=dict(c=(234, 224, 190), r=.35, me=0., g=0., s=.3, ba=0.), azul=dict(c=(42, 58, 88), c2=(32, 45, 70), cm=.5, cu=.5, cb=.15, r=.42, me=.3, g=.8, s=.9, ba=0., fi=(132, 142, 156)),
    rojo=dict(c=(156, 38, 34), c2=(126, 32, 30), cm=.4, cu=.5, cb=.2, r=.6, me=0., g=.6, s=.95, ba=0., fi=(204, 142, 124)), pano=dict(c=(150, 34, 32), c2=(120, 28, 28), cm=.3, cu=.5, cb=.2, r=.92, me=0., g=.3, s=1., ba=0., fi=(196, 92, 78)), blanco=dict(c=(200, 198, 188), c2=(172, 168, 156), cm=.5, cu=.5, cb=.15, r=.45, me=0., g=.8, s=.95, ba=0., fi=(120, 112, 100)),
    crin=dict(c=(34, 30, 29), c2=(22, 20, 20), cm=.15, cu=.5, cb=.2, r=.85, me=0., g=.3, s=.8, ba=0., fi=(88, 78, 70)), lana=dict(c=(150, 136, 114), c2=(116, 102, 84), cm=.18, cu=.5, cb=.2, r=.97, me=0., g=.5, s=1., ba=0., fi=(206, 194, 170)),
    granada=dict(c=(72, 92, 48), c2=(56, 74, 40), cm=.4, cu=.5, cb=.2, r=.6, me=.1, g=.9, s=.95, ba=0., fi=(146, 150, 116)), cinta=dict(c=(150, 152, 154), c2=(128, 130, 134), cm=.4, cu=.5, cb=.2, r=.38, me=.35, g=.5, s=.9, ba=0., fi=(192, 194, 196)),
    violeta=dict(c=(96, 84, 214), r=.15, me=0., g=0., s=0., ba=0., em=.7), luz=dict(c=(255, 52, 30), r=.25, g=0., s=0., ba=0., em=.9), verde_luz=dict(c=(255, 150, 40), r=.25, g=0., s=0., ba=0., em=.85))
MATS["cuero2"].update(c=(98, 64, 40), c2=(72, 46, 30), g=.8, fi=(160, 120, 84)); MATS["madera"].update(g=.6)
LETRAS.update({"Л": [(0, 0, .24, 1), (.24, 1, .62, 1), (.62, 1, .62, 0)], "В": [(0, 0, 0, 1), (0, 1, .5, .86), (.5, .86, .1, .53), (.1, .53, .58, .3), (.58, .3, 0, 0)], "И": [(0, 1, 0, 0), (0, 0, .62, 1), (.62, 1, .62, 0)], "!": [(.1, .34, .1, 1), (.1, 0, .1, .1)]}); LETRAS["О"] = LETRAS["O"]; LETRAS.update({"У": [(0, 1, .32, .45), (.62, 1, .14, 0)], "Р": [(0, 0, 0, 1), (0, 1, .56, .92), (.56, .92, .56, .54), (.56, .54, 0, .46)], "А": LETRAS["A"]})


# -- dibujos -----------------------------------------------------------------------------------------------
def trazos(o, F, L, m):
    """Dibujo rayado: F(x, y, d) la superficie y L una lista de (x0, y0, ancho0, x1, y1, ancho1)."""
    n = V(F(0, 0, 1.), float) - V(F(0, 0, 0.), float)
    for x0, y0, a, x1, y1, b in L: d = V([x1 - x0, y1 - y0], float); d /= np.linalg.norm(d); t = V([-d[1], d[0]]); p, q = V([x0, y0]) - d * a * .2, V([x1, y1]) + d * b * .2; cuadro(o, [F(*(p + t * a / 2), .0005), F(*(p - t * a / 2), .0005), F(*(q - t * b / 2), .0005), F(*(q + t * b / 2), .0005)], n, m)


CABALLO = [(-.46, .06, .3, .36, .12, .27), (.3, .16, .25, .6, .5, .13), (.56, .52, .16, .86, .34, .07), (.6, .56, .06, .63, .7, .015), (.33, .04, .13, .66, -.14, .06), (.66, -.14, .05, .92, -.06, .025), (.28, 0, .12, .52, -.34, .055), (.52, -.34, .05, .8, -.42, .025), (-.44, .02, .18, -.68, -.22, .07), (-.68, -.22, .06, -.94, -.46, .025), (-.38, -.02, .17, -.5, -.36, .06), (-.5, -.36, .05, -.76, -.62, .025),
           (-.46, .16, .08, -.76, .3, .09), (-.76, .3, .08, -1.06, .2, .015), (.5, .56, .06, .24, .62, .012), (.42, .44, .06, .12, .5, .012), (.34, .32, .06, .04, .38, .012)]


def sol(o, F, m, n=10):
    cuadro(o, [F(.42 * math.cos(a), .42 * math.sin(a), .0005) for a in (TAU * i / 10 for i in range(10))], V(F(0, 0, 1.)) - V(F(0, 0, 0.)), m); trazos(o, F, [(.58 * math.cos(a), .58 * math.sin(a), .13, r * math.cos(a), r * math.sin(a), .03) for i in range(n) for a, r in ((TAU * i / n, 1. if i % 2 else .84),)], m)


def trebol(o, F, m, m2=None):
    """La señal de radiación, a pincel."""
    n = V(F(0, 0, 1.)) - V(F(0, 0, 0.))
    if m2: cuadro(o, [F(1.22 * math.cos(a), 1.22 * math.sin(a), .0004) for a in (TAU * i / 14 for i in range(14))], n, m2)
    for g in (90, 210, 330): A = [math.radians(g + k) for k in (-30, -10, 10, 30)]; cuadro(o, [F(.32 * math.cos(A[3]), .32 * math.sin(A[3]), .0008), F(.32 * math.cos(A[0]), .32 * math.sin(A[0]), .0008)] + [F(math.cos(a), math.sin(a), .0008) for a in A], n, m)
    cuadro(o, [F(.2 * math.cos(a), .2 * math.sin(a), .0008) for a in (TAU * i / 8 for i in range(8))], n, m)


def bloque(o, P_, S, m):
    """Pieza fundida: el contorno P_ (x, z) corrido a lo largo de y, S = [(y, cuánto se mete)]."""
    c = V(P_).mean(0); k = len(P_); v = [(x - math.copysign(min(e, abs(x - c[0])), x - c[0]), y, z - math.copysign(min(e, abs(z - c[1])), z - c[1])) for y, e in S for x, z in P_]; n = len(S)
    cerrar(o, v, [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(n - 1) for i in range(k)] + [tuple(range(k - 1, -1, -1)), tuple((n - 1) * k + i for i in range(k))], m)


def dial(o, r, m="laton", n=18, sello=True):
    """Relojito del Geiger mirando a -Y: aro, esfera crema, escala de 240 grados y la zona roja."""
    o.torno((0, 0, 0), [(r * 1.02, .009), (r * 1.18, .007), (r * 1.18, -.0025), (r * 1.06, -.005), (r, -.0008)][::-1], m, "y", n, tapas=False); G = lambda a, q, d=.0004: (q * r * math.cos(a), -.0012 - d, q * r * math.sin(a)); cuadro(o, [G(TAU * i / n, 1., 0.) for i in range(n)], (0, -1, 0), "dial")
    arco = [math.radians(210 - i * 24) for i in range(11)]
    for i in range(7, 10): cuadro(o, [G(arco[i], .93), G(arco[i + 1], .93), G(arco[i + 1], .76), G(arco[i], .76)], (0, -1, 0), "k_rojo")
    for i, a in enumerate(arco): w, q = (.035, .7) if i % 5 else (.055, .58); cuadro(o, [G(a - w, .93, .0008), G(a + w, .93, .0008), G(a + w * 1.3, q, .0008), G(a - w * 1.3, q, .0008)], (0, -1, 0), "k_negro")
    if sello: trebol(o, lambda x, y, d: (x * r * .24, -.0012 - d, -r * .56 + y * r * .24), "k_negro")


# -- arma --------------------------------------------------------------------------------------------------
Z = .1                                  # eje del caño
GEI = (0., .006, .1775)                 # centro del dial
EG = .84                                # escala del Geiger: chico, para que no tape el piso al apuntar
INC = -40                               # cuánto mira para arriba


def anillo(o, y, w, R, m, n=16, R0=.0412): torno(o, (0, 0, Z), [(R0, y - w), (R, y - w * .72), (R, y + w * .72), (R0, y + w)] if w > .009 else [(R0, y - w), (R, y), (R0, y + w)], m, "y", n)


def arma(T):
    o = T.en("arma", "cuerpo")
    # -- el bloque de plomo fundido donde entra la celda, con sus remaches y la chapa de abajo
    H = [(-.034, .049), (.034, .049), (.052, .068), (.052, .128), (.034, .151), (-.034, .151), (-.052, .128), (-.052, .068)]; bloque(o, H, [(-.196, .008), (-.188, 0), (.074, 0), (.084, .009)], "plomo")
    for y in (-.176, .062): bloque(o, [(x * 1.055, (z - .1) * 1.05 + .1) for x, z in H], [(y - .008, .0015), (y - .0065, 0), (y + .0065, 0), (y + .008, .0015)], "hierro"); [o.bulon((s * .0545, y, z), (s, 0, 0), "acero", .0042, .003) for s in (1, -1) for z in (.077, .119)]
    prisma(o, [(-.06, .052), (.245, .052), (.245, .041), (.232, .0345), (.04, .03), (.002, .031), (-.03, .033), (-.056, .042)], .028, "hierro", .003); [o.bulon((s * .0138, y, z), (s, 0, 0), "acero", .004, .0028) for s in (1, -1) for y, z in ((-.044, .045), (.075, .043), (.238, .045))]
    ligera(o, empunadura, -.018, .033, .36, .102, .03, "cuero2", "laton", "madera"); ligera(o, guardamonte, -.014, .026, .032, .005, "laton"); o.mover(mat(None, (0, .0055, .0455))); ligera(o, gatillo, "laton"); o.volver()
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175)] + [(-.052 + i * .0095 + j * .0062, 0, 0, .0142 + j * .001, .0169 + j * .001) for i in range(5) for j in (0, 1)] + [(0, 0, 0, .0138, .0165)], "cuero2", 9, 2.6); piel(o, [(-.071, 0, 0, .0125, .015), (-.067, 0, 0, .0172, .02), (-.058, 0, 0, .0176, .0204), (-.054, 0, 0, .015, .0178)], "laton", 10, 2.4); piel(o, [(-.002, 0, 0, .016, .0186), (.0, 0, 0, .0192, .0218), (.008, 0, 0, .019, .0216)], "laton", 10, 2.4); o.volver()
    # -- dibujos rayados con clavo en el plomo: el caballo, el sol, las olas del río y la cuenta de dosis
    for s in (1, -1):
        L = lambda x, y, d, k, cx, cz, s=s: (s * (.052 + d), cx + s * x * k, cz + y * k); trazos(o, lambda x, y, d: L(x, y, d, .034, -.066 if s < 0 else -.056, .101), CABALLO, "rayado"); sol(o, lambda x, y, d: L(x, y, d, .0165 if s < 0 else .013, -.132 if s < 0 else .012, .108 if s < 0 else .1125), "rayado")
        trazos(o, lambda x, y, d: L(x, y, d, 1., -.06, .0735), [(-.094 + i * .0145, .0028 * (-1) ** i, .0016, -.0795 + i * .0145, -.0028 * (-1) ** i, .0016) for i in range(13 if s < 0 else 10)], "rayado")
    trazos(o, lambda x, y, d: (-(.052 + d), .012 - x, .088 + y), [(i * .0055, -.0, .0013, i * .0055 + .0008, .024, .0009) for i in range(4)] + [(-.003, .004, .0013, .0205, .02, .0009)] + [(.03 + i * .0055, 0, .0013, .0304 + i * .0055, .023, .0009) for i in range(3)], "rayado")
    # -- tapa de la celda: disco de plomo con manija de cobre, traba roja y la señal
    o.torno((0, -.115, .1505), [(.0365, 0), (.0365, .008), (.0315, .0125)], "plomo2", "z", 16); trebol(o, lambda x, y, d: (x * .0195, -.115 + y * .0195, .163 + d), "k_negro", "ambar_p"); [o.bulon((.034 * math.cos(a), -.115 + .034 * math.sin(a), .1605), (0, 0, 1), "acero", .0036, .0024) for a in (math.radians(45 + 90 * i) for i in range(4))]
    cano(o, suave([(.034, -.074, .149), (.034, -.074, .157), (.024, -.0735, .1605), (-.024, -.0735, .1605), (-.034, -.074, .157), (-.034, -.074, .149)], 1), .0038, "cobre", 6); o.caja((0, -.0625, .154), (.022, .018, .01), "rojo", b=.002)
    # -- caño acanalado con anillos de plomo y cobre
    N = 48; q = [(.0345 if (i // 2) % 2 else .04, TAU * (i + .5 * (i % 2) * 0) / N) for i in range(N)]; o.malla([(r * math.sin(a), y, Z + r * math.cos(a)) for y in (.07, .55) for r, a in q], [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], "plomo2")
    for y, w, R, m in ((.1, .013, .052, "plomo"), (.14, .0085, .048, "cobre"), (.208, .021, .0495, "hierro"), (.268, .0085, .048, "cobre"), (.322, .014, .052, "plomo"), (.374, .0085, .048, "cobre"), (.426, .014, .0535, "plomo"), (.47, .007, .0475, "cobre"), (.485, .007, .0475, "cobre"), (.53, .02, .0575, "plomo")): anillo(o, y, w, R, m)
    [o.bulon((.0575 * math.cos(a), .53, Z + .0575 * math.sin(a)), (math.cos(a), 0, math.sin(a)), "acero", .005, .0032) for a in (math.radians(22 + 45 * i) for i in range(8))]; prisma(o, [(.19, .056), (.226, .056), (.222, .036), (.194, .036)], .03, "hierro", .003)
    # -- caños de cobre de la refrigeración por arriba y el cable colorado del emisor por la derecha
    for g in (52, 74): a = math.radians(g); cano(o, [(.052 * math.cos(a), .07, Z + .05 * math.sin(a)), (.0575 * math.cos(a), .095, Z + .0575 * math.sin(a)), (.0575 * math.cos(a), .5, Z + .0575 * math.sin(a)), (.054 * math.cos(a), .525, Z + .054 * math.sin(a))], .0048, "cobre", 6)
    o.torno((.0515, .031, .083), [(.0135, 0), (.0135, .0045), (.0112, .0055)], "laton", "x", 6, tapas=False); o.torno((.0515, .031, .083), [(.0112, .0055), (.0112, .011), (.0092, .0135)], "laton", "x", 9); cable(o, [(.062, .031, .083), (.0705, .036, .0835), (.0735, .06, .0855), (.069, .1, .086), (.066, .14, .084), (.0655, .25, .09), (.069, .36, .082), (.066, .46, .09), (.055, .516, .1)], .0078, "goma", 5, 2); [o.torno((x, y, z), [(.0092, -.006), (.0105, 0), (.0092, .006)], "laton", "y", 8) for x, y, z in ((.0665, .165, .0845), (.069, .36, .082))]
    # -- cono de cerámica: ladrillos refractarios trabados, cada vez más quemados hacia la boca, con la rendija negra entre anillo y anillo
    C = lambda P_, m, n=20: o.torno((0, 0, Z), [(r, y) for y, r in P_], m, "y", n, tapas=False); W = (.549, .583, .623, .667, .717); rr = lambda y: .05 + (y - .549) * .1714; co = math.cos(math.pi / 20); QM = ("ceramica", "ceramica", "ceramica2", "ceramica3")
    for i in range(4):
        y, e, r = W[i], W[i + 1], rr(W[i]); C([(y - .002, r - .004), (y - .001, r + .0066)], "brasa" if i else "ceramica"); C([(y - .001, r + .0066), (y + .003, r + .0082), (e - .0045, r + .0102)] + ([(e - .0015, r + .0035)] if i < 3 else [(e, r + .0072), (e - .001, r + .0011)]), QM[i])
        for j in range(10): a = TAU * (j + .5 * (i % 2)) / 10; F = lambda t, w: (lambda q: V([q * math.cos(a) - w * math.sin(a), y + .0032 + t * (e - y - .0082), Z + q * math.sin(a) + w * math.cos(a)]))((r + .0082 + .002 * t) * co + .0003); cuadro(o, [F(0, -.0007), F(0, .0007), F(1, .0007), F(1, -.0007)], (math.cos(a), 0, math.sin(a)), "brasa")          # juntas
    for i, a, t, h, w in ((3, 1.35, 1, .3, .34), (3, 2.6, 1, .2, .22), (3, 4.4, 1, .36, .26), (3, 5.7, 1, .22, .3), (2, .75, 1, .22, .24), (2, 2.05, 1, .3, .18), (2, 3.6, 0, .2, .22), (1, 1.85, 1, .2, .16), (1, 5.2, 0, .24, .16)):          # saltaduras en los cantos
        y, e, r = W[i], W[i + 1], rr(W[i]); F = lambda t, b: (lambda c: (lambda q: V([q * math.cos(b), y + .003 + t * (e - y - .0075), Z + q * math.sin(b)]))((r + .0082 + .002 * t) * co / math.cos(c) + .0004))((b + math.pi / 20) % (math.pi / 10) - math.pi / 20); s = 1 - 2 * t; a0 = round(a / (math.pi / 10)) * math.pi / 10; w = min(w, .28); cuadro(o, [F(t, a0 - w / 2), F(t + s * h * .7, a0 - w * .3), F(t + s * h, a0 + w * .1), F(t + s * h * .5, a0 + w * .42), F(t, a0 + w / 2)], (math.cos(a0), 0, math.sin(a0)), "hollin" if i > 2 else "ceramica3")
    anillo(o, .6, .0085, rr(.583) + .0128, "hierro", 20, rr(.583) + .0075); a = math.radians(38); o.mover(mat(rot("y", 90 - 38), (0, .6, Z))); o.caja((0, 0, .0705), (.022, .013, .009), "hierro"); o.cil((0, 0, .072), .0034, .034, "acero", "x", 6); o.volver()          # zuncho con su tornillo
    ye, re = .7165, rr(.667) + .0012; C([(ye + .0001, re + .0002), (ye - .011, re - .0045), (ye - .0115, re - .0085)], "ceramica3"); C([(ye - .0115, re - .008), (ye - .038, re - .0205), (ye - .0385, re - .0245)], "hollin"); C([(ye - .0385, re - .024), (ye - .064, re - .036), (ye - .0645, re - .039)], "cereza"); C([(ye - .0645, re - .0385), (ye - .084, .021), (ye - .084, .0005)], "hollin", 16)
    for j in range(10): a = TAU * j / 10; F = lambda t, w: (lambda q: V([q * math.cos(a) - w * math.sin(a), ye - .0125 - t * .0245, Z + q * math.sin(a) + w * math.cos(a)]))((re - .0086 - .0116 * t) * co - .0004); cuadro(o, [F(0, -.0008), F(0, .0008), F(1, .0008), F(1, -.0008)], (-math.cos(a), .4, -math.sin(a)), "brasa")
    for g in (0, 60, 120): o.mover(mat(rot("y", g), (0, ye - .07, Z))); o.caja((0, 0, 0), (.064, .004, .0034), "cobre"); o.volver()
    o.torno((0, ye - .074, Z), [(.0115, 0), (.0115, .0075), (.0075, .0105), (.0005, .011)], "cobre", "y", 10, tapas=False)          # la rejilla del emisor
    # -- Geiger: caja esmaltada con el dial de cara al que tira, parlante, perilla y la sonda en el caño
    prisma(o, [(-.024, .149), (.046, .149), (.038, .161), (-.014, .161)], .034, "hierro", .002); o.mover(mat(rot("x", INC) * EG, GEI)); o.caja((0, .0225, -.003), (.086, .036, .078), "esmalte", b=.006); dial(o, .0285); [o.bulon((s * .0375, .0045, z), (0, -1, 0), "acero", .0034, .0022) for s in (1, -1) for z in (.03, -.036)]
    o.torno((.0335, .0, -.0265), [(.0062, .004), (.0062, -.006), (.0045, -.0075)], "negro", "y", 9); o.caja((.0335, -.0078, -.0255), (.0015, .0012, .006), "k_blanco"); torno(o, (-.0335, 0, -.0265), [(.0052, .004), (.0052, -.0015), (.0036, -.0055), (.0005, -.007)], "luz", "y", 9); [o.caja((-.0432, .013 + i * .0062, .008), (.001, .0028, .03), "negro") for i in range(4)]; o.caja((0, .02, .037), (.03, .02, .004), "cuero2"); o.volver()
    a = math.radians(152); p = V([.062 * math.cos(a), 0, Z + .062 * math.sin(a)]); o.torno(p, [(.0005, .122), (.0072, .124), (.0095, .13), (.0095, .232), (.0072, .238), (.0005, .24)], "acero", "y", 9, tapas=False); [o.torno(p, [(.0105, y - .005), (.0112, y), (.0105, y + .005)], "hierro", "y", 9) for y in (.142, .222)]; cable(o, [V(GEI) + V([-.04, .034, -.01]) * EG, V([-.066, .058, .166]), V([-.07, .092, .15]), p + V([0, .124, 0])], .0026, "k_negro", 5, 2)
    # -- atrás: cantonera de cuero de oveja y la toma del cable blindado que va a la mochila
    piel(o, [(-.196, 0, .1, .04, .042), (-.212, 0, .1, .05, .054), (-.226, 0, .098, .054, .062), (-.24, 0, .098, .05, .058), (-.25, 0, .098, .036, .044)], "lana", 13, 2.6, "y"); o.tubo([(.046 * math.cos(a), -.2125, .1 + .05 * math.sin(a)) for a in np.linspace(0, TAU, 13)], .0036, "correa", 4)
    o.torno((.05, -.135, .088), [(.024, 0), (.024, .008), (.0205, .01), (.0205, .02), (.0235, .021), (.0235, .03), (.018, .032)], "laton", "x", 11); [o.bulon((.058, -.135 + .021 * math.cos(b), .088 + .021 * math.sin(b)), (1, 0, 0), "acero", .003, .002) for b in (math.radians(45 + 90 * i) for i in range(4))]
    P_ = suave([(.078, -.135, .088), (.1, -.142, .083), (.112, -.172, .062), (.112, -.215, .028), (.106, -.245, -.012)], 3); fuelle(o, P_, .0135, .0162, "grafito", 6); d = V(P_[-1]) - V(P_[-2]); d /= np.linalg.norm(d); a = np.cross(d, (1., 0, 0)); a /= np.linalg.norm(a); o.mover(mat(V([np.cross(a, d), a, d]).T, P_[-1])); o.torno((0, 0, 0), [(.0165, -.004), (.0195, 0), (.0195, .012), (.0172, .014), (.0172, .026), (.0205, .027), (.0205, .036), (.0165, .038)], "laton", "z", 9); o.volver()
    # -- borla de crin colgada del anillo de adelante, con cinta colorada
    p = V([-.0505, .426, .082]); torno(o, p + V([-.004, 0, 0]), [(.006, -.022), (.0082, -.016), (.0068, -.008), (.0086, -.002), (.005, .004)], "laton", "z", 8); cano(o, [p + V([.006, 0, .004]), p + V([-.004, 0, .009]), p + V([-.004, 0, 0])], .0016, "acero", 4)
    for i in range(8):
        g = TAU * i / 8; u, w = .0045 * math.cos(g), .0045 * math.sin(g); k = 1 + .22 * math.sin(i * 2.7); Q = [p + V([-.004 + u, w, -.018]), p + V([-.004 + u * 2.4, w * 2.4, -.048 * k]), p + V([-.003 + u * 2.6, w * 2.8 + .002, -.082 * k]), p + V([u * 1.6, w * 1.8 + .007, -.112 * k])]; r = (.0034, .0046, .0036, .0003); B = [V([math.cos(b), math.sin(b), 0]) for b in (TAU * j / 3 + g for j in range(3))]
        cerrar(o, [c + b * s for c, s in zip(Q, r) for b in B], [(h * 3 + j, h * 3 + (j + 1) % 3, h * 3 + 3 + (j + 1) % 3, h * 3 + 3 + j) for h in range(3) for j in range(3)] + [(2, 1, 0), (9, 10, 11)], "crin")
    [lienzo(o, lambda u, v, d, k=k: p + V([-.012 - .003 * math.sin(v * 5 + k) + d, (u - .5) * .011 + k * .009 * (1 - v), -.012 - .06 * (1 + .25 * k) * (1 - v)]), "pano", 1, 4, .0016) for k in (-1, 1)]
    # -- trapo con el que se agarra el fierro frío y una tira de cinta
    [cano(o, [((.0515 + .001 * (i % 2)) * math.cos(b), .184 + i * .0085 + .003 * math.sin(b * 2 + i), Z + (.0515 + .001 * (i % 2)) * math.sin(b)) for b in np.linspace(0, TAU, 12)], .0052, "pano", 4) for i in range(2)]
    # -- la aguja del Geiger, aparte: apunta para arriba y gira en Y
    o = T.en("arma", "aguja"); o.mover(mat(np.eye(3) * EG)); cerrar(o, [(x, y, z) for y in (-.0034, -.0022) for x, z in ((-.0013, -.0075), (.0013, -.0075), (.0016, 0), (.0003, .0232), (-.0003, .0232), (-.0016, 0))], [(0, 1, 2, 3, 4, 5), (11, 10, 9, 8, 7, 6)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)], "k_rojo"); o.torno((0, 0, 0), [(.0005, -.0056), (.003, -.0048), (.0038, -.0016)], "laton", "y", 10, tapas=False); o.volver()
    mochila(T.en("arma", "mochila"))


def mochila(o):
    """Cajón de plomo remachado con el reactor en el medio, tres celdas, el Geiger grande y el cable. El origen es el contacto con la espalda; crece para -Y."""
    # espaldar con lana y correas
    o.caja((0, -.012, -.02), (.26, .02, .37), "hierro", b=.004); [piel(o, [(-.17, s * .07, -.002, .04, .012), (-.15, s * .07, -.002, .05, .016), (.13, s * .07, -.002, .046, .016), (.15, s * .07, -.002, .036, .011)], "lana", 8, 2.6) for s in (1, -1)]
    for s in (1, -1):                       # las correas dan la vuelta entera: por arriba del hombro, el pecho y de vuelta por abajo del brazo
        Q = suave([(.085, -.008, .15), (.087, .006, .22), (.09, .05, .287), (.094, .13, .311), (.097, .215, .292), (.099, .283, .225), (.101, .315, .13), (.103, .312, .04), (.114, .278, -.045), (.142, .19, -.105), (.158, .09, -.135), (.128, .002, -.16)], 1); v = []
        for i, p in enumerate(Q): d = Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]; d /= np.linalg.norm(d); w = V([1., 0, 0]) - d * d[0]; w /= np.linalg.norm(w); u = np.cross(d, w); q = p * V([s, 1, 1]); w, u = w * V([s, 1, 1]) * .017, u * V([s, 1, 1]) * .0045; v += [q - w - u, q + w - u, q + w + u, q - w + u]
        k = len(Q); cerrar(o, v, [(4 * i + j, 4 * i + 4 + j, 4 * i + 4 + (j + 1) % 4, 4 * i + (j + 1) % 4) for i in range(k - 1) for j in range(4)] + [(0, 1, 2, 3), (4 * k - 1, 4 * k - 2, 4 * k - 3, 4 * k - 4)], "cuero2")
        caja(o, (s * .085, -.001, .154), (.044, .018, .026), "laton"); caja(o, (s * .101, .316, .092), (.044, .012, .032), "laton"); caja(o, (s * .101, .3185, .092), (.026, .012, .014), "cuero2")
    # el cajón: chapa de plomo doblada, con las cantoneras y las tiras de remaches
    P_ = [(-.12, -.195), (.12, -.195), (.142, -.172), (.142, .1), (.112, .135), (-.112, .135), (-.142, .1), (-.142, -.172)]; bloque(o, P_, [(-.15, .014), (-.136, 0), (-.022, 0)], "plomo")
    for z in (-.15, .078):
        for s in (1, -1): caja(o, (s * .1435, -.08, z), (.006, .118, .022), "hierro"); [o.bulon((s * .1465, y, z), (s, 0, 0), "acero", .0062, .0042) for y in (-.115, -.045)]
        caja(o, (0, -.151, z), (.262, .006, .022), "hierro"); [o.bulon((x, -.154, z), (0, -1, 0), "acero", .0062, .0042) for x in (-.118, -.082, .082, .118)]
    # el reactor: vaso de plomo y cobre parado en el medio, con la ventanita
    B = lambda Q, m, n=13: o.torno((0, -.128, 0), Q, m, "z", n, tapas=False); B([(.05, -.208), (.062, -.2), (.062, -.172)], "plomo2"); B([(.0585, -.175), (.0585, .125)], "plomo"); [B([(.058, z - .011), (.0665, z - .008), (.0665, z + .008), (.058, z + .011)], m) for z, m in ((-.13, "cobre"), (-.098, "cobre"), (.07, "cobre"), (.12, "hierro"))]
    B([(.063, .134), (.058, .16), (.04, .182), (.024, .19), (.024, .216), (.0005, .219)], "plomo2"); [o.bulon((.0645 * math.cos(a), -.128 + .0645 * math.sin(a), .133), (0, 0, 1), "acero", .0055, .005) for a in (TAU * (i + .5) / 6 for i in range(6))]; [o.tubo([(0, -.128, .211), (.052 * math.cos(a), -.128 + .052 * math.sin(a), .211)], .0032, "rojo", 4) for a in (.5, 2.6, 4.7)]; o.tubo([(.052 * math.cos(a), -.128 + .052 * math.sin(a), .211) for a in np.linspace(0, TAU, 13)], .0046, "rojo", 4)
    Y = -.1865; o.torno((0, Y + .004, -.025), [(.041, .006), (.041, -.006), (.036, -.0105), (.029, -.0105), (.027, -.002)][::-1], "laton", "y", 16, tapas=False); torno(o, (0, Y, -.025), [(.0275, .002), (.018, -.0028), (.0005, -.005)], "violeta", "y", 14); [o.bulon((.0345 * math.cos(a), Y - .0062, -.025 + .0345 * math.sin(a)), (0, -1, 0), "acero", .0036, .0024) for a in (TAU * i / 6 for i in range(6))]; [caja(o, (0, Y - .0052, -.025), (.0026, .003, .056), "laton", r=rot("y", g)) for g in (30, 90, 150)]
    # tres celdas de plomo de un lado, en su canasta, con la argolla para sacarlas
    for i in range(3):
        o.mover(mat(None, (.1, -.168, -.118 + i * .075))); o.torno((0, 0, 0), [(.0235, -.031), (.0235, .02), (.019, .026), (.0005, .026)], "plomo2", "z", 10, tapas=False); o.torno((0, 0, 0), [(.0242, -.014), (.0242, 0)], ("k_rojo", "ambar_p", "k_blanco")[i], "z", 10, tapas=False); o.volver()
    [caja(o, (.1, -.1935, z), (.054, .003, .009), "hierro") for z in (-.142, -.06, .025)]; [caja(o, (.1 + s * .0265, -.172, -.058), (.003, .04, .18), "hierro") for s in (1, -1)]
    # el Geiger grande del otro lado y la señal pintada
    o.mover(mat(None, (-.099, -.158, .012))); o.caja((0, .004, 0), (.07, .03, .082), "esmalte", b=.005); o.mover(mat(None, (0, -.0125, .012))); dial(o, .0215, "laton", 12, False); cuadro(o, [(-.0012, -.0036, -.004), (.0012, -.0036, -.004), (-.0118, -.0036, .0125), (-.013, -.0036, .0115)], (0, -1, 0), "k_rojo"); o.volver(); [caja(o, (-.02 + i * .008, -.0115, -.026), (.004, .002, .016), "negro") for i in range(4)]; torno(o, (.022, -.0115, -.026), [(.0052, .001), (.0052, -.003), (.0005, -.006)], "luz", "y", 8); o.volver()
    trebol(o, lambda x, y, d: (-.099 + x * .024, -.1502 - d, -.092 + y * .024), "k_negro", "ambar_p"); sol(o, lambda x, y, d: (-.1 + x * .017, -.1503 - d, .103 + y * .017), "rayado", 8)
    for s in (1, -1): trazos(o, lambda x, y, d: (s * (.142 + d), -.086 + s * x * .05, -.03 + y * .05), CABALLO, "rayado")
    # aletas de calor arriba, caños de cobre y la salida del cable blindado
    [caja(o, (s * (.074 + i * .013), -.078, .147), (.005, .1, .03), "hierro") for s in (1, -1) for i in range(2)]; [cano(o, suave([(s * .045, -.13, .15), (s * .075, -.15, .172), (s * .112, -.13, .165), (s * .118, -.11, .125)], 2), .0068, "cobre", 5) for s in (1, -1)]
    o.torno((.138, -.075, -.185), [(.026, 0), (.026, .012), (.021, .015), (.021, .026)], "laton", "x", 10); P_ = suave([(.16, -.075, -.185), (.182, -.07, -.178), (.194, -.05, -.15), (.19, -.03, -.115)], 3); fuelle(o, P_, .0135, .0162, "grafito", 6)


# -- dron --------------------------------------------------------------------------------------------------
MX, MY, MZ = .186, .178, .03


def dron(T):
    o = T.en("dron", "cuerpo")
    # cascarón de juguete: dos tapas blancas con la banda colorada y los ojitos
    S = [(-.105, 0, .002, .022, .014), (-.098, 0, .003, .034, .023), (-.05, 0, .004, .043, .029), (.03, 0, .004, .045, .03), (.085, 0, .0, .034, .023), (.108, 0, -.004, .02, .013)]; I = lambda q, k=0.: (q, *(np.interp(q, [s[0] for s in S], [s[i] for s in S]) + (k if i > 2 else 0) for i in range(1, 5)))
    piel(o, S, "blanco", 20, 2.8, "y"); cascara(o, [I(y) for y in (-.09, -.05, .0, .03, .08)], "rojo", 62, 118, .0016, 5, 2.8, "y", .0008); cascara(o, [I(y) for y in (.052, .075)], "rojo", 122, 418, .0014, 12, 2.8, "y", .0007); cascara(o, [I(y, .0006) for y in (-.105, .03, .108)], "grafito", 176, 184, .0012, 2, 2.8, "y", .0005); cascara(o, [I(y, .0006) for y in (-.105, .03, .108)], "grafito", -4, 4, .0012, 2, 2.8, "y", .0005)
    for s in (1, -1): p = V([s * .0205, .099, .0055]); o.torno(p, [(.0115, -.008), (.0115, .003), (.009, .0052)], "grafito", "y", 10, tapas=False); o.torno(p, [(.009, .005), (.0005, .0068)], "vidrio", "y", 10, tapas=False)
    o.caja((0, -.028, .0355), (.05, .074, .017), "azul", b=.003); [cano(o, [(s * .0275, y, .012), (s * .0275, y, .0455), (-s * .0275, y, .0455), (-s * .0275, y, .012)], .003, "cinta", 4) for y, s in ((-.05, 1), (-.008, -1))]; letrero(o, "УРА", lambda x, y, d=0.: (-.0165 + x, -.0355 + y, .0447 + .02 * d), .0145, "k_blanco", .18)
    cable(o, [(.012, .008, .037), (.018, .028, .044), (.012, .046, .038), (.008, .05, .03)], .0028, "k_rojo", 5, 2); cable(o, [(-.004, .008, .037), (-.012, .026, .045), (-.01, .044, .039), (-.008, .05, .03)], .0028, "k_negro", 5, 2); o.tubo([(-.02, -.088, .02), (-.026, -.1, .06), (-.04, -.108, .098)], .0018, "k_negro", 4); o.torno((.0, -.106, .004), [(.0005, -.006), (.006, -.0045), (.008, 0)], "luz", "y", 9, tapas=False)
    lienzo(o, lambda u, v, d: ((u - .5) * .016 + .012 * math.sin(v * 5), -.104 - .1 * (1 - v), -.004 - .05 * (1 - v) ** 1.4 + .008 * math.sin(v * 9) + d), "pano", 1, 7, .0014)
    # brazos finitos en equis, uno quebrado y entablillado; motores con su patita
    for i, (s, q) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        a, b = V([s * .026, q * .034, .006]), V([s * MX, q * MY, .006]); d = b - a; L = np.linalg.norm(d); g = math.degrees(math.atan2(d[1], d[0])); o.mover(mat(rot("z", g), a)); prismita(o, L, "rojo" if i in (1, 2) else "blanco")
        if i == 1: o.tubo([(L * .36, .0095, .003), (L * .72, .008, .001)], .0035, "madera", 6); [o.torno((0, 0, 0), [(.0142, x - .013), (.0148, x), (.0142, x + .013)], "cinta", "x", 9) for x in (L * .43, L * .65)]
        elif i == 2: o.torno((0, 0, 0), [(.012, L * .5 - .012), (.0126, L * .5), (.012, L * .5 + .012)], "cinta_n", "x", 8)
        [cano(o, [(L * .02, k * .0045, .0075), (L * .5, k * .004, .0092), (L * .9, k * .005, .0085)], .0014, m, 3) for k, m in ((-1, "k_negro"), (1, "k_rojo"))]; o.volver()
        o.torno((s * MX, q * MY, 0), [(.0005, -.016), (.0115, -.015), (.0165, -.008), (.0165, .013), (.014, .0165), (.006, .018), (.006, .024)], "grafito", "z", 12, tapas=False); torno(o, (s * MX, q * MY, 0), [(.0166, -.003), (.0178, -.0015), (.0178, .0055), (.0166, .007)], "cobre", "z", 12); cano(o, [(s * MX, q * MY, -.012), (s * (MX + .006), q * (MY + .006), -.044)], .0036, "k_negro", 5); o.torno((s * (MX + .006), q * (MY + .006), -.046), [(.0005, -.007), (.0065, -.003), (.006, .003), (.0005, .006)], "goma", "z", 7, tapas=False)
    # panza: el gancho con el servo, y las puntas de la cinta que sostenía la granada
    o.caja((0, -.004, -.0315), (.036, .058, .014), "grafito", b=.002); o.caja((.026, -.004, -.0315), (.018, .024, .02), "azul", b=.002); [cano(o, [(s * .014, y, -.036), (s * .025, y, -.046), (s * .021, y, -.0565)], .0032, "acero", 5) for s in (1, -1) for y in (.018, -.026)]
    C = [(.0455, -.002), (.0502, -.05), (.0546, -.099), (.0555, -.116), (.0525, -.13)]          # de la panza al costado de la granada, y pegada a ella
    for y, s, L in ((.036, 1, 4), (.036, -1, 4), (-.0545, 1, 4), (-.0545, -1, 1.2)): lienzo(o, lambda u, v, d, y=y, s=s, L=L: (lambda t: (s * (np.interp(t, range(5), [c[0] for c in C]) + d * s + .0012 * math.sin(t * 5) * (t < 2) + (.007 * (1 - v) ** 2 if L < 4 else 0)), y + (u - .5) * .0155, np.interp(t, range(5), [c[1] for c in C])))(L * (1 - v)), "cinta", 1, 5 if L > 3 else 3, .0014)
    cascara(o, [I(y, .0004) for y in (.027, .045)], "cinta", -20, 200, .0014, 8, 2.8, "y", .0005); cascara(o, [I(y, .0004) for y in (-.0635, -.0455)], "cinta", -20, 200, .0014, 8, 2.8, "y", .0005)
    # -- hélice de dos palas largas con la punta roja (gira en Z)
    o = T.en("dron", "helice"); o.torno((0, 0, 0), [(.0005, -.004), (.0095, -.004), (.0105, .002), (.008, .008), (.0005, .01)], "k_negro", "z", 10, tapas=False); R = .138
    for q in (0, 180):
        o.mover(mat(rot("z", q))); E_ = []
        for t in (0, .16, .4, .7, .82, .94, 1.): r = .007 + (R - .007) * t; w = (.006, .0135, .0165, .0128, .011, .009, .0045)[len(E_)]; g = math.radians(24 - 16 * t); c, s = math.cos(g), math.sin(g); E_.append([(r, -w * .72 * c, -w * .72 * s + .002), (r, w * c, w * s + .002), (r, w * .95 * c, w * s + .0042), (r, -w * .72 * c, -w * .72 * s + .0038)])
        for a, b, m in ((0, 5, "k_negro"), (4, 7, "k_rojo")): A = E_[a:b]; n = len(A); cerrar(o, [p for e in A for p in e], [(4 * i + k, 4 * i + 4 + k, 4 * i + 4 + (k + 1) % 4, 4 * i + (k + 1) % 4) for i in range(n - 1) for k in range(4)] + [(3, 2, 1, 0), tuple(4 * n - 4 + k for k in range(4))], m)
        o.volver()
    # -- la camarita de abajo de la trompa (cabecea en X)
    o = T.en("dron", "ojo"); o.caja((0, -.004, 0), (.03, .026, .028), "grafito", b=.003); o.torno((0, 0, 0), [(.0128, .006), (.0128, .016), (.0105, .018), (.0095, .013)], "k_negro", "y", 12, tapas=False); o.torno((0, 0, 0), [(.0098, .0135), (.0005, .0165)], "vidrio", "y", 12, tapas=False); [o.torno((0, 0, 0), [(.0085, s * .015), (.0085, s * .02), (.0005, s * .021)][::s], "acero", "x", 8, tapas=False) for s in (1, -1)]; [caja(o, (s * .0195, -.003, .013), (.003, .01, .032), "acero") for s in (1, -1)]
    granada(T.en("dron", "granada"))


def prismita(o, L, m):
    """Brazo de plástico: perfil en T que se afina hacia el motor."""
    v = [(x, y * k, z * k) for x, k in ((0, 1.25), (L, .85)) for y, z in ((-.0085, .004), (-.0085, .0075), (.0085, .0075), (.0085, .004), (.0035, -.0085), (-.0035, -.0085))]; cerrar(o, v, [(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)] + [tuple(range(6)), tuple(range(11, 5, -1))], m)


def granada(o):
    """La granada, acostada a lo largo de Y: piña verde a cuadros, espoleta, palanca, argolla y dos vueltas de cinta gris. Origen en el centro."""
    n, R = 20, .056; Y = [-.088, -.08, -.058, -.054, -.026, -.022, .006, .01, .038, .042, .066, .074]; E_ = [.022, .038, .052, None, .0585, None, .0595, None, .054, None, .041, .028]; v = []
    for y, r in zip(Y, E_): q = r or float(np.interp(y, [a for a, b in zip(Y, E_) if b], [b for b in E_ if b])) - .0036; v += [((q - (.0036 if i % 5 == 0 and .03 < q else 0)) * math.sin(TAU * i / n), y, (q - (.0036 if i % 5 == 0 and .03 < q else 0)) * math.cos(TAU * i / n)) for i in range(n)]
    N = len(Y); cerrar(o, v, [(h * n + i, h * n + (i + 1) % n, (h + 1) * n + (i + 1) % n, (h + 1) * n + i) for h in range(N - 1) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple((N - 1) * n + i for i in range(n))], "granada")
    o.torno((0, 0, 0), [(.028, .072), (.028, .08), (.0195, .083), (.0195, .102), (.015, .107), (.0005, .108)], "hierro", "y", 14, tapas=False); o.torno((0, 0, 0), [(.0208, .085), (.0208, .0905)], "k_rojo", "y", 14)
    P_ = V([(.1, .008), (.107, .032), (.094, .049), (.058, .0575), (0, .064), (-.05, .061), (-.072, .0555)]); L = []      # palanca de chapa
    for i in range(len(P_)): d = P_[min(i + 1, len(P_) - 1)] - P_[max(i - 1, 0)]; d /= np.linalg.norm(d); h = V([d[1], -d[0]]) * .0026; L += [(x, *(P_[i] + h * e)) for x, e in ((-.0085, 0), (.0085, 0), (.0085, 1), (-.0085, 1))]
    cerrar(o, L, [(4 * i + k, 4 * i + 4 + k, 4 * i + 4 + (k + 1) % 4, 4 * i + (k + 1) % 4) for i in range(len(P_) - 1) for k in range(4)] + [(0, 1, 2, 3), tuple(len(L) - 1 - k for k in range(4))], "acero")
    tor(o, (.03, .097, .0), .0135, .0017, "acero", "x", 12, 4); o.tubo([(-.022, .097, 0), (.03, .097, .0135)], .0018, "acero", 4)
    def piel_(y, a):                       # radio real de la piña, con sus canaletas, en el ángulo a (desde arriba)
        r = float(np.interp(y, Y, [e or float(np.interp(q, [b for b, c in zip(Y, E_) if c], [c for c in E_ if c])) - .0036 for q, e in zip(Y, E_)])); D = TAU / n; i = math.floor(a / D); t = a - i * D; p, q = (r - (.0036 if j % 5 == 0 and .03 < r else 0) for j in (i, i + 1)); return p * q * math.sin(D) / (p * math.sin(t) + q * math.sin(D - t))
    sube = lambda y: float(np.interp(y, [p[0] for p in P_[::-1]], [p[1] for p in P_[::-1]])) + .0036
    for y, w, k in ((-.063, .0095, 0), (.05, .0095, 1)):     # la cinta gris da dos vueltas pegada a la piña y por arriba de la palanca
        A = [-.172, .172] + [TAU * i / n for i in range(1, n)]; N = len(A); v = []
        for a in A:
            for e, h in ((-1, -.0016), (-1, .0012), (-.35, .0013), (.3, .0013), (1, .0012), (1, -.0016)): Q = y + e * w + .0025 * math.sin(a + k); r = piel_(Q, a) + h; r = max(r, sube(Q) / math.cos(a)) if abs(a) < .2 and h > 0 else r; v.append((r * math.sin(a), Q, r * math.cos(a)))
        o.malla(v, [(6 * i + q, 6 * i + q + 1, 6 * ((i + 1) % N) + q + 1, 6 * ((i + 1) % N) + q)[::-1] for i in range(N) for q in range(5)], "cinta")
    lienzo(o, lambda u, v, d: ((lambda a, r: (r * math.sin(a), .049 + (u - .5) * .017, r * math.cos(a)))(.62 + .36 * (1 - v), piel_(.049, .62 + .36 * (1 - v)) + .0017 + d + .0085 * (1 - v) ** 3)), "cinta", 1, 4, .0012)          # la punta, despegada
    for s in (1, -1):                       # ЛОВИ! (¡atajala!) a pincel: cada trazo sigue la piña y sus canaletas
        def F(x, y, d=.0009): Q = s * (x - .0335) - (.0035 if s > 0 else .0075); a = math.pi / 2 + .33 - y / .056; r = max(piel_(Q + e, a) for e in (-.0017, 0, .0017)) + d; return s * r * math.sin(a), Q, r * math.cos(a)
        x, H = 0., .0172
        for c in "ЛОВИ!":
            for h, (a, b, p, q) in enumerate(LETRAS[c]):
                d = V([p - a, q - b], float); l = np.linalg.norm(d); d /= l; t = V([-d[1], d[0]]) * .09; k = max(1, round(l * H / .0045)); L = [V([a, b]) - d * .07 + d * (l + .14) * i / k for i in range(k + 1)]; v = [F((x + u) * H, w * H, .0006 + .0001 * h) for m in L for u, w in (m + t, m - t)]; f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k)]
                w = np.cross(V(v[1]) - V(v[0]), V(v[2]) - V(v[0])); o.malla(v, f if w @ V([v[0][0], 0, v[0][2]]) > 0 else [g[::-1] for g in f], "k_blanco")
            x += .46 if c == "!" else .89


MATS["ambar_p"] = dict(c=(222, 166, 44), c2=(196, 140, 38), cm=.3, cu=.5, cb=.2, r=.55, me=0., g=.5, s=.8, ba=0., fi=(150, 142, 126))


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
