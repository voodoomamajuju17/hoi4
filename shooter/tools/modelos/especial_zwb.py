"""Arma especial y dron de la Amazonia del Coronel (ZWB): Dona Fátima, la motosierra imperial de 2070 con cadena de diamante, y Carapanã, el dron
bajito de cuatro rotores en aros de cubierta. Verde bronce rayado, remiendos de amarillo de maquinaria, goma de cubierta, barro colorado y savia de
acero pegada a la espada."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, cascara, tor, cerrar
from armas import prisma, empunadura, guardamonte, gatillo, en_piel, MATS_EFE as E0
from armas_gen import MATS as M0
from nas_yanakuna import caja, torno, lienzo
from efe_infantes import suave
from especial_zan import cano, cable, tuerca, cuna, ligera, TAU

MATS = {k: dict(M0[k]) for k in ("cuero2", "correa", "goma", "madera", "laton", "acero", "grafito", "k_blanco", "k_rojo", "k_negro", "cinta", "cinta_n", "negro", "vidrio", "ambar")}
for _m in MATS.values(): _m["ba"] = 0.
MATS.update(
    verde=dict(E0["verde"], c=(54, 88, 56), c2=(38, 64, 46), g=.95, fi=(168, 140, 84), s=.95), verde2=dict(E0["verde2"], g=.8, fi=(140, 124, 84), s=.95), bronce=dict(E0["bronce"], c=(158, 112, 54), g=.6, s=.95), laurel=dict(E0["bronce"], c=(214, 168, 84), me=.6),
    amarillo=dict(c=(218, 158, 34), c2=(196, 134, 30), cm=.6, cu=.5, cb=.15, r=.5, me=.05, g=.9, s=.95, ba=0., fi=(94, 78, 58), pan=1.7, pl=.25),
    naranja=dict(c=(206, 94, 34), c2=(142, 70, 38), cm=.5, cu=.4, cb=.1, r=.55, me=.1, g=.9, s=.95, ba=0., fi=(110, 74, 56), ox=.35, pan=1.9, pl=.3),
    oxido=dict(c=(122, 70, 42), c2=(82, 50, 36), cm=.4, cu=.5, cb=.12, r=.8, me=.25, g=.6, s=.95, ba=0., fi=(176, 122, 84)), hierro=dict(c=(74, 70, 65), c2=(58, 54, 50), cm=.6, cu=.5, cb=.15, r=.5, me=.55, g=.7, s=.95, ba=0., fi=(158, 148, 130), ox=.18),
    espada=dict(c=(150, 152, 148), c2=(158, 98, 62), cm=.28, cu=.38, cb=.1, r=.3, me=.8, g=.6, s=.8, ba=0., fi=(212, 214, 208)), riel=dict(c=(92, 92, 90), c2=(70, 62, 56), cm=.3, cu=.5, cb=.2, r=.35, me=.8, g=.6, s=.9, ba=0., fi=(196, 196, 188)),
    diamante=dict(c=(236, 243, 247), r=.12, me=.25, g=0., s=.1, ba=0., em=.72), savia_ac=dict(c=(206, 212, 218), r=.14, me=.95, g=0., s=.1, ba=0.),
    barro=dict(c=(112, 72, 52), c2=(84, 56, 43), cm=.05, cu=.5, cb=.3, r=.97, me=0., g=.25, s=.7, ba=0., fi=(140, 98, 74)), aserrin=dict(c=(148, 122, 86), c2=(112, 88, 60), cm=.04, cu=.5, cb=.3, r=.97, me=0., g=.2, s=.7, ba=0., fi=(198, 172, 130)),
    aluminio=dict(c=(142, 144, 142), c2=(110, 108, 102), cm=.4, cu=.5, cb=.2, r=.42, me=.75, g=.5, s=1., ba=0.), porcelana=dict(c=(226, 222, 210), r=.25, me=0., g=.2, s=.7, ba=0.),
    rojo=dict(c=(170, 40, 30), r=.5, me=0., g=.5, s=.9, ba=0., fi=(210, 128, 104)), liana=dict(c=(82, 92, 44), c2=(98, 74, 44), cm=.2, cu=.5, cb=.1, r=.8, me=0., g=.4, s=.8, ba=0., fi=(142, 140, 84)), hoja=dict(c=(70, 112, 44), c2=(50, 86, 36), cm=.12, cu=.5, cb=.03, r=.55, me=0., g=.2, s=.7, ba=0., fi=(146, 170, 90)),
    oro=dict(c=(226, 172, 62), r=.28, me=.9, g=.4, s=.7, ba=0., fi=(255, 222, 130)), hueso=dict(c=(220, 208, 178), c2=(196, 178, 140), cm=.3, cu=.4, cb=.2, r=.45, me=0., g=.3, s=.8, ba=0.),
    plastico=dict(c=(98, 142, 112), c2=(122, 160, 128), cm=.5, cu=.5, cb=.3, r=.12, me=.1, g=.3, s=.6, ba=0., fi=(190, 214, 194)), precinto=dict(c=(214, 210, 198), r=.45, me=0., g=.2, s=.7, ba=0.), precinto_n=dict(c=(34, 33, 32), r=.45, me=0., g=.2, s=.7, ba=0.),
    luz=dict(c=(222, 96, 26), r=.25, g=0., s=0., ba=0., em=.85))
MATS["goma"].update(c=(38, 36, 34), g=.5, fi=(96, 88, 78))


# -- formas ------------------------------------------------------------------------------------------------
def cuadro(o, P_, n, m):
    """Cuatro puntos pintados sobre algo, con la cara para el lado de n."""
    P_ = [V(p, float) for p in P_]; w = np.cross(P_[1] - P_[0], P_[2] - P_[0]); o.malla(P_, [tuple(range(len(P_))) if w @ V(n, float) > 0 else tuple(range(len(P_) - 1, -1, -1))], m)


LETRAS = dict(D=[(0, 0, 0, 1), (0, 1, .38, .97), (.38, .97, .62, .72), (.62, .72, .62, .27), (.62, .27, .36, .02), (.36, .02, 0, 0)], O=[(0, .24, 0, .77), (0, .77, .2, 1), (.2, 1, .45, .99), (.45, .99, .63, .76), (.63, .76, .63, .23), (.63, .23, .44, 0), (.44, 0, .18, .01), (.18, .01, 0, .24)], N=[(0, 0, 0, 1), (0, 1, .62, 0), (.62, 0, .62, 1)], A=[(0, 0, .32, 1), (.32, 1, .64, 0), (.12, .34, .52, .34)], F=[(0, 0, 0, 1), (0, 1, .56, 1), (0, .54, .44, .54)], T=[(.32, 0, .32, 1), (0, 1, .64, 1)], I=[(.1, 0, .1, 1)], M=[(0, 0, 0, 1), (0, 1, .38, .3), (.38, .3, .76, 1), (.76, 1, .76, 0)])
LETRAS.update({"2": [(0, .84, .16, 1), (.16, 1, .6, .92), (.6, .92, .56, .56), (.56, .56, 0, 0), (0, 0, .64, 0)], "0": LETRAS["O"], "7": [(0, 1, .62, 1), (.62, 1, .22, 0)]}); LETRAS["Á"] = LETRAS["A"] + [(.32, 1.14, .5, 1.36)]


def letrero(o, txt, F, h, m, w=.17, esp=.26):
    """Letras de pincel: F(x, y) con x para donde se lee; h es el alto."""
    x = 0.
    for c in txt:
        if c == " ": x += .5; continue
        for i, (a, b, p, q) in enumerate(LETRAS[c]):         # cada pincelada va un pelo por encima de la anterior: nada queda en el mismo plano
            d = V([p - a, q - b], float); d /= np.linalg.norm(d); t = V([-d[1], d[0]]) * w / 2; e = d * w * .42; L = [V([a, b]) - e + t, V([a, b]) - e - t, V([p, q]) + e * .8 - t * .8, V([p, q]) + e * .8 + t * .8]; P_ = [V(F((x + u) * h, v * h, .0035 * i)) for u, v in L]; cuadro(o, P_, V(F(0, 0, 1.)) - V(F(0, 0)), m)
        x += {"I": .2, "M": .76, "T": .64, "F": .54}.get(c, .63) + esp


def gota(o, c, n, r, m, L=1., alto=.5, k=8, irr=0., aros=((1, 0), (.8, .6), (.42, .93))):
    """Gota redonda pegada sobre la normal n, estirada hacia abajo; irr le rompe el borde."""
    c, n = V(c, float), V(n, float); n /= np.linalg.norm(n); d = V([0, 0, -1.]) + n * n[2]; d = d / np.linalg.norm(d) if np.linalg.norm(d) > .05 else V([0, -1., 0]); t = np.cross(n, d); v = []; N = len(aros)
    for q, h in aros: v += [c + r * q * (1 + irr * (math.sin(i * 2.4 + c[1] * 900) + .5 * math.sin(i * 4.1 + c[2] * 700))) * (t * math.cos(a) + d * math.sin(a) * (L if math.sin(a) > 0 else 1)) + n * r * alto * h for i, a in ((i, TAU * i / k) for i in range(k))]
    v.append(c + n * r * alto + d * r * .1 * L); f = [(j * k + i, j * k + (i + 1) % k, j * k + k + (i + 1) % k, j * k + k + i) for j in range(N - 1) for i in range(k)] + [((N - 1) * k + i, (N - 1) * k + (i + 1) % k, N * k) for i in range(k)]; w = np.cross(v[1] - v[0], v[k] - v[0]); o.malla(v, f if w @ n > 0 else [x[::-1] for x in f], m)


def salpica(o, F, r, m, semilla, n=4):
    """Barro que saltó: una mancha de borde roto y gotitas alrededor. F(u, v) da el punto de la superficie a u, v metros del centro."""
    g = np.random.default_rng(semilla)
    for i in range(n + 1):
        a = TAU * (i / n + g.uniform(-.1, .1)); s = 0. if not i else r * g.uniform(1.25, 2.3); u, v = s * math.cos(a), s * math.sin(a); p = V(F(u, v), float); w = np.cross(V(F(u + .001, v)) - p, V(F(u, v + .001)) - p); w /= np.linalg.norm(w); q = r if not i else r * g.uniform(.25, .6)
        gota(o, p - w * .0004, w, q, m, 1.25, .16 if not i else .3, 11 if not i else 7, .13 if not i else .06, ((1, 0), (.74, .72)) if not i else ((1, 0),))


def hojita(o, a, d, n, L, w, m="hoja"):
    """Hoja de dos aguas, doble faz."""
    a, d, n = (V(x, float) for x in (a, d, n)); d /= np.linalg.norm(d); s = np.cross(d, n); s /= np.linalg.norm(s); n = np.cross(s, d); v = [a, a + d * L * .45 + s * w / 2 + n * w * .16, a + d * L - n * L * .14, a + d * L * .45 - s * w / 2 + n * w * .16, a + d * L * .45]; f = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]; o.malla(v, f, m); o.malla([x - n * .0004 for x in v], [x[::-1] for x in f], m)


def aro(o, S, y, w, d, m, n=22, e=3., media=0.):
    """Zuncho que sigue una piel a lo largo de y."""
    I = lambda q, k: (q, *(np.interp(q, [s[0] for s in S], [s[i] for s in S]) + (k if i > 2 else 0) for i in range(1, 5))); piel(o, [I(y - w, -.0005), I(y - w * .75, d), I(y + w * .75, d), I(y + w, -.0005)], m, n, e, "y", tapas=False)


# -- arma --------------------------------------------------------------------------------------------------
Z = .075                                # eje de la manija izquierda y de la espada
YA, YP, RE = .40, .944, .055            # espada: arranque, centro de la punta y medio alto
Y0, Y1, RC = .43, .545, .026            # la cola se angosta de Y1 a Y0 hasta RC, para que la cadena entre en la carcasa
CU = [(-.066, 0, .094, .034, .03), (-.058, 0, .093, .046, .038), (-.034, 0, .09, .052, .042), (.08, 0, .089, .053, .0425), (.116, 0, .085, .045, .041), (.143, 0, .076, .029, .032)]


def arma(T):
    o = T.en("arma", "cuerpo")
    # -- cárter imperial: cáscara verde con zunchos de bronce, cuerpo bajo y empuñadura
    piel(o, CU, "verde", 24, 3.2, "y"); [aro(o, CU, y, .006, .0022, "bronce", 22, 3.2) for y in (-.045, .1)]
    prisma(o, [(-.054, .062), (.104, .062), (.1, .036), (.034, .0325), (.004, .034), (-.034, .036), (-.05, .045)], .03, "verde2", .003); ligera(o, guardamonte, -.012, .03, .034, .008, "bronce"); ligera(o, empunadura, -.015, .035, .38, .108, .031, "goma", "bronce", "verde"); o.mover(mat(None, (0, .0055, .0455))); ligera(o, gatillo, "bronce"); o.volver()
    [o.bulon((s * .0148, y, z), (s, 0, 0), "acero", .004, .0026) for s in (1, -1) for y, z in ((-.036, .046), (.085, .046))]
    # -- arranque a piola del lado izquierdo: rejilla redonda, tapa de bronce con el laurel, la piola y su manija
    c = V([-.047, .026, .09]); torno(o, c, [(.0005, -.0265), (.017, -.0265), (.019, -.0235), (.036, -.0215), (.0425, -.015), (.044, .0)], "verde2", "x", 26); torno(o, c, [(.0445, -.006), (.0475, -.005), (.0475, .001), (.0445, .002)], "bronce", "x", 26); cuadro(o, [c + V([.0004, .045 * math.cos(a), .045 * math.sin(a)]) for a in (TAU * i / 26 for i in range(26))], (1, 0, 0), "verde2"); torno(o, c, [(.0005, -.0292), (.014, -.0292), (.0165, -.0262)], "bronce", "x", 16); o.laurel(c + V([-.0246, 0, 0]), (0, -1, 0), (0, 0, 1), .0112, "laurel", e=.0062, hojas=5)
    for i in range(12): a = TAU * i / 12; A = [c + V([-.0237 + (r > .03) * .0016, r * math.cos(a + w), r * math.sin(a + w)]) for r, w in ((.0205, -.09), (.0345, -.13), (.0345, .05), (.0205, .1))]; cuadro(o, A, (-1, 0, 0), "negro")
    cano(o, suave([c + V([-.014, .036, -.022]), c + V([-.019, .05, -.028]), c + V([-.021, .058, -.026])], 2), .0022, "precinto", 4); o.mover(mat(rot("x", 24), c + V([-.0215, .062, -.0255]))); o.torno((0, 0, 0), [(.0045, -.017), (.0068, -.012), (.0058, 0), (.0068, .012), (.0045, .017)], "goma", "z", 8); o.volver()
    # -- remiendos: chapa amarilla de topadora con bulones, costura de soldadura y cinta
    cascara(o, [(y, *(np.interp(y, [s[0] for s in CU], [s[k] for s in CU]) for k in range(1, 5))) for y in (-.03, .02)], "amarillo", 52, 126, .003, 5, 3.2, "y", .001); [o.bulon(en_piel(CU, y, g, .0028, 3.2), V(en_piel(CU, y, g, .03, 3.2)) - V(en_piel(CU, y, g, 0, 3.2)), "acero", .0036, .0024) for y in (-.025, .015) for g in (57, 120)]
    for q, n in ((0, 5), (1, 3)):           # palotes: los coloseros que ya volteó
        for i in range(n):
            a, b = ((112 - q * 30 - i * 5.2,) * 2, (-.011, .013)) if i < 4 else ((116 - q * 30, 92 - q * 30), (-.007, .009)); w = 1.1; cuadro(o, [en_piel(CU, y, g + d, .0036, 3.2) for y, g, d in ((b[0], a[0], -w), (b[0], a[0], w), (b[1], a[1], w * .7), (b[1], a[1], -w * .7))], (0, 0, 1), "k_negro")
    cascara(o, [(y, *(np.interp(y, [s[0] for s in CU], [s[k] for s in CU]) for k in range(1, 5))) for y in (.054, .09)], "amarillo", -36, 24, .0026, 4, 3.2, "y", .001)
    # -- cilindro con aletas, bujía y filtro de aire
    for i in range(6): caja(o, (.004, .058, .1325 + i * .0047), (.062 - .004 * (i > 3) - .008 * (i > 4), .058 - .006 * (i > 4), .0025), "aluminio")
    o.torno((.004, .058, .128), [(.019, 0), (.019, .0305)], "hierro", "z", 10); o.mover(mat(rot("x", -44), (.004, .078, .148))); o.torno((0, 0, 0), [(.0062, -.006), (.0062, .003), (.004, .004), (.0045, .013), (.003, .016)], "porcelana", "z", 8); o.torno((0, 0, 0), [(.0058, .013), (.0066, .016), (.0062, .027), (.004, .029)], "rojo", "z", 8); o.volver(); cable(o, [(.004, .097, .1675), (.016, .1025, .17), (.037, .1, .158), (.049, .09, .134), (.0485, .086, .111)], .0024, "rojo", 5, 2); o.torno((.0485, .086, .109), [(.0058, 0), (.0058, .006), (.0036, .0085)], "cinta_n", "z", 7)
    # -- escape: caja oxidada con rejilla y el caño que tira para atrás
    o.caja((.064, .036, .099), (.03, .074, .046), "oxido", b=.005); [cuadro(o, [(.0793, .012 + i * .0125, z) if k in (0, 3) else (.0793, .012 + i * .0125 + .0066, z) for k, z in enumerate((.085, .085, .113, .113))], (1, 0, 0), "negro") for i in range(4)]; [o.bulon((.079, y, z), (1, 0, 0), "acero", .0034, .0022) for y in (.004, .068) for z in (.082, .116)]
    P_ = suave([(.066, .006, .105), (.07, -.022, .108), (.073, -.045, .117), (.0745, -.066, .131)], 2); cano(o, P_, .0098, "hierro", 9); o.mover(mat(rot("x", 57), (.0745, -.066, .131))); o.torno((0, 0, 0), [(.0085, -.006), (.0118, -.006), (.0122, .008), (.0092, .008), (.0085, -.002)], "bronce", "z", 9, tapas=False); o.torno((0, 0, 0), [(.0088, -.001), (.0005, -.001)], "negro", "z", 9, tapas=False); o.volver()
    # -- tanque de nafta atrás, por encima de la muñeca: chapa amarilla, zunchos, tapa y visor
    TA = [(-.208, 0, .116, .016, .014), (-.201, 0, .116, .0245, .022), (-.187, 0, .116, .0275, .025), (-.092, 0, .115, .0275, .025), (-.076, 0, .112, .025, .023), (-.055, 0, .104, .024, .021)]; piel(o, TA, "amarillo", 20, 2.3, "y"); [aro(o, TA, y, .0055, .0022, "hierro", 20, 2.3) for y in (-.176, -.098)]
    o.mover(mat(rot("y", -28), (-.011, -.142, .137))); o.torno((0, 0, 0), [(.0105, -.004), (.0105, .003), (.0132, .004), (.0132, .011), (.0105, .0135), (.0005, .0135)], "cinta_n", "z", 12, tapas=False); o.caja((0, 0, .015), (.019, .0036, .005), "cinta_n"); o.volver()
    piel(o, [(-.224, 0, .115, .0165, .021), (-.219, 0, .115, .0195, .0235), (-.206, 0, .115, .0185, .0225)], "goma", 14, 2.6, "y"); F = lambda x, y, d=0.: en_piel(TA, -.137 - x, 180 - y, .0006 + d, 2.3); cuadro(o, [F(-.024, -34), F(.024, -34), F(.024, -24), F(-.024, -24)], (-1, 0, 0), "ambar"); [cuadro(o, [F(a, -36, .0004), F(a + .003, -36, .0004), F(a + .003, -22, .0004), F(a, -22, .0004)], (-1, 0, 0), "negro") for a in (-.026, -.009, .008, .024)]
    letrero(o, "2070", lambda x, y, d=0.: en_piel(TA, -.112 - x, 186 - y * 1800, .0006 + .02 * d, 2.3), .0145, "k_negro", .2, .3); cable(o, [(-.021, -.085, .1), (-.041, -.072, .093), (-.057, -.05, .084), (-.05, -.028, .077)], .0042, "ambar", 6, 3); cable(o, [(-.014, .012, .04), (-.021, .03, .036), (-.024, .07, .05), (-.03, .1, .062)], .0022, "precinto_n", 4, 2)
    # -- manija de vuelta: el caño que abraza el motor, con goma y cinta
    P_ = suave([(-.042, .108, .056), (-.066, .112, .064), (-.074, .119, .105), (-.06, .127, .145), (-.028, .131, .162), (.028, .131, .162), (.06, .127, .147), (.072, .119, .112), (.044, .11, .09)], 2); cano(o, P_, .0066, "grafito", 7); cano(o, P_[7:11], .0088, "goma", 7); cano(o, P_[3:7], .0082, "goma", 7); cano(o, P_[11:13], .008, "cinta", 7)
    # -- la manija izquierda: cubierta de moto cortada en tiras sobre el caño de transmisión, atada con liana
    L = [(.142, .0215)]; [L.extend([(y + .0025, .0215), (y + .005, .0268), (y + .0465, .0268), (y + .049, .0215)]) for y in (.1435, .1935, .2435, .2935, .3435)]; o.torno((0, 0, Z), [(r, y) for y, r in L[:-1]], "goma", "y", 16, tapas=False)
    for k in range(5):                      # dibujo de la cubierta: dos canaletas en zigzag por tira
        for i in range(16):
            y = .1435 + k * .05; A = [((.02695) * math.cos(b), Z + .02695 * math.sin(b)) for b in (TAU * (i + .5) / 16, TAU * (i + 1.5) / 16)]; h = (i % 2, 1 - i % 2)
            for g in (.0085, .0275): cuadro(o, [(A[e][0], y + g + .011 * h[e] + w, A[e][1]) for e, w in ((0, 0), (1, 0), (1, .0042), (0, .0042))], (A[0][0], 0, A[0][1] - Z), "negro")
    [cano(o, [(.0232 * math.cos(a), y + d * a, Z + .0232 * math.sin(a)) for a in np.linspace(0, TAU, 13)], .0024, "liana", 4) for y, d in ((.1915, .0005), (.2915, .0005))]; torno(o, (0, 0, Z), [(.0215, .386), (.0285, .388), (.0285, .394), (.0215, .396)], "bronce", "y", 18)
    # -- caja de la espada: carcasa verde, tapa de bronce, tuercas y las garras
    CA = [(.386, 0, Z, .023, .031), (.396, 0, Z, .034, .051), (.45, 0, Z, .034, .057), (.466, 0, Z, .024, .053)]; piel(o, CA, "verde", 20, 3.6, "y"); aro(o, CA, .4445, .0045, .0018, "bronce", 20, 3.6); [torno(o, (s * .0335, .418, Z), [(.0005, s * .0065), (.0185, s * .0065), (.021, s * .004), (.022, -s * .001)], "bronce", "x", 18) for s in (1, -1)]; [tuerca(o, (s * .039, y, Z + z), (s, 0, 0), .0062, .006, "acero") for s in (1, -1) for y, z in ((.41, -.007), (.427, .007))]
    for s in (1, -1):                       # garras: cuatro dientes que muerden el tronco
        cuna(o, [(.448, Z - .044), (.462, Z - .051), (.462, Z + .051), (.448, Z + .044)], .0036, "acero", s * .0185); [cuna(o, [(.4615, Z + a), (.497, Z + t), (.4615, Z + b)], .0036, "acero", s * .0185) for a, t, b in ((-.051, -.055, -.031), (-.024, -.023, -.005), (.005, .023, .024), (.031, .055, .051))]
    # -- freno de cadena: el aro amarillo que cuida los nudillos
    P_ = suave([(-.031, .398, Z + .03), (-.042, .401, .118), (-.037, .411, .143), (-.021, .418, .154), (.021, .418, .154), (.037, .411, .143), (.042, .401, .118), (.031, .398, Z + .03)], 2); cano(o, P_, .0052, "amarillo", 6); cano(o, P_[6:9], .0062, "cinta_n", 6)
    # -- la espada: acero manchado de barro, el nombre a pincel, savia de acero y aserrín
    arc = [(YP + (RE) * math.cos(a), Z + RE * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 11)]; prisma(o, [(Y0, Z - RC), (Y1, Z - RE)] + arc + [(Y1, Z + RE), (Y0, Z + RC)], .0074, "riel", .0012)
    arc = [(YP + (RE - .008) * math.cos(a), Z + (RE - .008) * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 9)]
    for s in (1, -1):
        cuadro(o, [(s * .0041, y, z) for y, z in [(Y0 + .005, Z - RC + .008), (Y1 + .002, Z - RE + .008)] + arc + [(Y1 + .002, Z + RE - .008), (Y0 + .005, Z + RC - .008)]], (s, 0, 0), "espada"); torno(o, (0, YP, Z), [(.011, s * .0052), (.0125, s * .0038)], "bronce", "x", 12); cuadro(o, [(s * .0053, YP + .011 * math.cos(a), Z + .011 * math.sin(a)) for a in (TAU * i / 12 for i in range(12))], (s, 0, 0), "bronce"); [cuadro(o, [(s * .0055, YP + .006 * math.cos(a) + .0022 * math.cos(b), Z + .006 * math.sin(a) + .0022 * math.sin(b)) for b in (TAU * i / 6 for i in range(6))], (s, 0, 0), "negro") for a in (TAU * i / 4 for i in range(4))]
        letrero(o, "DONA FÁTIMA", (lambda x, y, d=0., s=s: (s * (.0045 + .02 * d), (.553 + x) if s > 0 else (.913 - x), Z - .0225 + y)), .0412, "k_rojo", .19)
    for y, z, r, s in ((.532, .034, .0046, -1), (.6, .041, .0036, -1), (.655, -.032, .004, -1), (.79, .04, .005, -1), (.93, -.024, .0044, -1), (.875, .039, .0032, -1), (.972, .014, .0038, -1), (.575, -.034, .0044, 1), (.7, .04, .0042, 1), (.84, .039, .0048, 1), (.948, .03, .0036, 1), (.74, -.036, .0034, 1)): gota(o, (s * .0041, y, Z + z), (s, 0, 0), r, "savia_ac", 2. + 90 * r, .62)
    for i, (S, e, y, g, r, m) in enumerate(((CA, 3.6, .4, 214, .0062, "barro"), (CA, 3.6, .454, 196, .005, "barro"), (CA, 3.6, .436, 56, .0052, "aserrin"), (CA, 3.6, .405, -34, .005, "barro"), (CU, 3.2, -.034, 208, .0058, "barro"), (CU, 3.2, .124, 158, .0055, "barro"), (CU, 3.2, .062, 200, .0045, "aserrin"))): k = math.degrees(1 / np.interp(y, [a[0] for a in S], [a[4] for a in S])); salpica(o, lambda u, v: en_piel(S, y + u, g + v * k, 0., e), r, m, 7 + i, 4)
    for i, (y, z, r, s, m) in enumerate(((.516, -.026, .0042, -1, "aserrin"), (.542, -.034, .005, 1, "barro"), (.502, .022, .0036, 1, "aserrin"), (.92, -.038, .0045, -1, "barro"))): salpica(o, lambda u, v: (s * .0041, y + u, Z + z + s * v), r, m, 20 + i, 5)
    # -- el amuleto: pepita y colmillo colgados con liana, y unas hojas que quedaron enganchadas
    a = V([-.0235, .4, .032]); [cano(o, suave([a + V([0, 0, .004]), a + V([-.004, dy * .5, -.012]), a + V([-.005, dy, -L_])], 2), .0014, "liana", 4) for dy, L_ in ((-.007, .028), (.007, .024))]; p = a + V([-.005, -.007, -.035]); o.torno(p, [(.0005, -.0085), (.0062, -.005), (.0075, .001), (.0045, .006), (.0005, .0075)], "oro", "z", 6, tapas=False); q = a + V([-.005, .007, -.026]); o.tubo([q, q + V([0, .001, -.012]), q + V([0, .005, -.022]), q + V([0, .0105, -.029])], .0036, "hueso", 5); o.torno(q, [(.0044, -.004), (.0044, .003)], "bronce", "z", 6)
    for p, d, n, L_ in (((-.05, .129, .1555), (-.7, -.5, .5), (0, 0, 1), .034), ((-.046, .13, .1565), (-.9, .5, .1), (0, 0, 1), .03), ((.0, .398, .0265), (.4, -.1, -1), (1, 0, 0), .032), ((-.006, .4, .0265), (-.3, .5, -1), (-1, 0, 0), .036)): hojita(o, p, d, n, L_, L_ * .5)
    # -- la cadena, aparte: eslabones y dientes de diamante, con el origen en el piñón
    o = T.en("arma", "cadena"); ZR = RE + .0032; Q = [(.02, RC + .0032), (Y0 - YA, RC + .0032), (Y1 - YA, ZR)] + [(YP - YA + ZR * math.sin(b), ZR * math.cos(b)) for b in np.linspace(0, math.pi, 40)] + [(Y1 - YA, -ZR), (Y0 - YA, -RC - .0032), (.02, -RC - .0032)]
    s = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(Q, Q[1:])])]; n = int(s[-1] / .0235); y0 = (s[-1] - (n - 1) * .0235) / 2; E_ = lambda t: V([np.interp(t, s, [q[k] for q in Q]) for k in (0, 1)])          # paso .0235: un diente cada .047, lo que corre en el juego
    for i in range(n):
        t = y0 + i * .0235; p, d = E_(t), E_(t + .006) - E_(t - .006); o.mover(mat(rot("x", math.degrees(math.atan2(d[1], d[0]))), (0, *p)))
        if i % 2 or p[0] < .088: o.caja((0, 0, .001), (.0072 if i % 2 else .0104, .0235, .0066), "riel" if i % 2 else "hierro")          # adentro de la carcasa y en la entrada, sin dientes: la cadena corre
        else:
            o.caja((0, 0, .0006), (.0112, .021, .0066), "hierro"); w = .0062; P_ = [(-w, -.0085, .0036), (w, -.0085, .0036), (w, .0075, .0036), (-w, .0075, .0036), (-w * .55, -.0085, .0102), (w * .55, -.0085, .0102), (w, .0085, .0128), (-w, .0085, .0128)]; o.malla(P_, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "diamante")
        o.volver()


# -- dron --------------------------------------------------------------------------------------------------
ROT = [(s * .192, y, .012) for y in (.15, -.165) for s in (1, -1)]
RA = .098


def cubierta(o, c, R, m, llanta, n=20):
    """Aro grueso como una cubierta de moto: tacos corridos por fuera y la llanta pintada por dentro."""
    x, y, z = c; T_ = .0034; v = []
    for r, h, k in ((R + .003, -.0225, 0), (R + .017, -.0235, 0), (R + .0235, -.0115, 1), (R + .0235, .0115, 2), (R + .017, .0235, 0), (R + .003, .0225, 0)): v += [(x + (r + (T_ if k and (i + k) % 2 else 0)) * math.cos(TAU * i / n), y + (r + (T_ if k and (i + k) % 2 else 0)) * math.sin(TAU * i / n), z + h) for i in range(n)]
    o.malla(v, [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(5) for i in range(n)], m); o.torno(c, [(R + .0045, .0229), (R, .019), (R, -.019), (R + .0045, -.0229)], llanta, "z", n, tapas=False)


def precinto(o, P_, m="precinto", cola=None):
    """Precinto plástico con la cola sin cortar."""
    cano(o, P_, .0019, m, 3)
    if cola is not None: a = V(P_[0]); caja(o, a, (.0075, .0075, .006), m); o.tubo([a, a + V(cola) * .5 + V([0, 0, .004]), a + V(cola)], .0016, m, 3)


def dron(T):
    o = T.en("dron", "cuerpo")
    # cuerpo cuadrado de chapa naranja, con la trompa donde va la cámara
    S = [(-.135, 0, .0, .046, .03), (-.128, 0, 0, .054, .037), (.105, 0, 0, .056, .038), (.118, 0, 0, .05, .033)]; piel(o, S, "naranja", 16, 6., "y"); aro(o, S, -.03, .007, .002, "oxido", 16, 6.); aro(o, S, .088, .005, .002, "hierro", 16, 6.)
    o.torno((0, .118, -.002), [(.03, -.006), (.0445, -.006), (.0445, .006), (.0395, .0095), (.035, .0095), (.0335, .002)], "hierro", "y", 16, tapas=False); o.torno((0, .118, -.002), [(.0345, .002), (.0005, .002)], "negro", "y", 14, tapas=False)
    # lomo: la batería debajo de una botella de plástico cortada, atada con precintos
    B = [(-.142, 0, .05, .012, .012), (-.134, 0, .05, .0125, .0125), (-.118, 0, .051, .029, .027), (-.1, 0, .052, .034, .031), (-.055, 0, .052, .034, .031), (-.046, 0, .052, .031, .028), (-.037, 0, .052, .034, .031), (.0, 0, .052, .034, .031), (.009, 0, .052, .031, .028), (.018, 0, .052, .034, .031), (.05, 0, .051, .033, .03), (.058, 0, .049, .026, .022)]; piel(o, B, "plastico", 12, 2., "y"); o.torno((0, 0, .05), [(.0148, -.158), (.0148, -.144), (.0125, -.14)], "k_rojo", "y", 12); aro(o, B, -.076, .017, .0008, "k_blanco", 12, 2.)
    o.caja((0, -.03, .041), (.078, .15, .012), "cinta_n")
    for y, s in ((-.092, 1), (-.02, -1), (.034, 1)): precinto(o, [(s * .057, y, .012), (s * .054, y, .036), (s * .038, y, .068), (s * .016, y, .0835), (-s * .016, y, .0835), (-s * .038, y, .068), (-s * .054, y, .036), (-s * .057, y, .012)], "precinto" if y < 0 else "precinto_n", (s * .02, .008, .03))
    cable(o, [(.03, .056, .05), (.042, .074, .056), (.04, .09, .046), (.034, .096, .034)], .0036, "rojo", 5, 2); cable(o, [(.018, .058, .052), (.024, .08, .062), (.018, .1, .046), (.014, .1, .034)], .0034, "precinto_n", 5, 2)
    # costados: rejillas y tornillos; la antena torcida
    for s in (1, -1): [cuadro(o, [(s * .0566, -.062 + i * .017 + a, z) for a, z in ((0, -.014), (.008, -.014), (.012, .014), (.004, .014))], (s, 0, 0), "negro") for i in range(7)]; [o.bulon((s * .056, y, z), (s, 0, 0), "acero", .0042, .0028) for y in (-.112, .072) for z in (-.02, .02)]
    o.tubo([(-.036, -.118, .03), (-.037, -.12, .062)], .0052, "grafito", 7); cano(o, suave([(-.037, -.12, .06), (-.04, -.126, .1), (-.054, -.138, .132)], 3), .0019, "acero", 4)
    # panza: tapa atornillada con el mosquito pintado a mano, y barro colorado
    o.caja((0, -.012, -.0385), (.084, .15, .005), "naranja", b=0.); PZ = -.0412; Q = lambda P_, m, d=0.: cuadro(o, [(x * .034, -.018 + y * .034, PZ - .0004 - d) for x, y in P_], (0, 0, -1), m)
    Q([(.2 * math.cos(a), .15 + .5 * math.sin(a)) for a in (TAU * i / 10 for i in range(10))], "k_blanco", .0003); Q([(.14 * math.cos(a), -.72 + .52 * math.sin(a)) for a in (TAU * i / 10 for i in range(10))], "k_blanco"); Q([(.15 * math.cos(a), .8 + .15 * math.sin(a)) for a in (TAU * i / 8 for i in range(8))], "k_blanco"); Q([(-.03, .9), (.03, .9), (.015, 1.7), (-.015, 1.7)], "k_blanco"); [Q([(-.13, y), (.13, y), (.12, y + .09), (-.12, y + .09)], "k_negro", .0006) for y in (-.5, -.72, -.94, .2)]
    for s in (1, -1):
        Q([(s * .12, .32), (s * .5, .06), (s * .92, -.5), (s * .98, -.86), (s * .72, -.8), (s * .3, -.28)], "k_blanco", .0001)
        for a, b, c in (((.16, .5), (.62, .92), (.86, 1.52)), ((.18, .28), (.86, .46), (1.2, .1)), ((.16, .0), (.7, -.02), (1.06, -.98))):
            for p, q in ((a, b), (b, c)): p, q = V(p), V(q); t = q - p; t = V([-t[1], t[0]]) / np.linalg.norm(t) * .035; Q([(s * u, w) for u, w in (p - t, p + t, q + t, q - t)], "k_blanco", .0002)
    [o.bulon((s * .037, y, PZ), (0, 0, -1), "acero", .0042, .0028) for s in (1, -1) for y in (-.078, .054)]
    for p, n, r in (((.03, -.112, -.034), (.2, 0, -1), .016), ((-.05, .07, -.028), (-1, 0, -.6), .014), ((-.03, -.096, -.036), (0, -.2, -1), .011), ((.054, .02, -.024), (1, 0, -.3), .013), ((.02, .1, -.036), (0, 0, -1), .012)): gota(o, p, n, r * .8, "barro", 1.4, .16, 10, .12, ((1, 0), (.72, .72)))
    # los cuatro aros con su motor, tres rayos y el brazo encintado
    for i, (x, y, z) in enumerate(ROT):
        s, q = np.sign(x), np.sign(y); cubierta(o, (x, y, z), RA, "goma", "naranja" if i != 2 else "amarillo")
        o.torno((x, y, z), [(.0005, -.021), (.012, -.021), (.017, -.016), (.0175, .0), (.014, .003), (.005, .012)], "hierro" if i % 3 else "grafito", "z", 8, tapas=False); torno(o, (x, y, z), [(.0174, -.013), (.0188, -.0105), (.0174, -.008)], "laton", "z", 8)
        g0 = math.degrees(math.atan2(-q, -s)); [o.tubo([(x + .014 * math.cos(a), y + .014 * math.sin(a), z - .012), (x + (RA + .002) * math.cos(a), y + (RA + .002) * math.sin(a), z - .01)], .0042, "oxido", 4) for a in (math.radians(g0 + k) for k in (0, 120, 240))]
        a = V([s * .05, q * .086 - .006, .0]); b = V([x - s * (RA + .008) * .79, y - q * (RA + .008) * .6, z - .002]); o.tubo([a, a * .5 + b * .5 + V([0, 0, .004]), b], .0125, "naranja", 7); t = b - a; o.tubo([a + t * .3 + V([0, 0, .002]), a + t * .62 + V([0, 0, .003])], .0143, "cinta", 7)
        c_ = V([x - s * (RA + .013) * .79, y - q * (RA + .013) * .6, z]); g1 = math.degrees(math.atan2(a[1] - c_[1], a[0] - c_[0])); g0 = math.degrees(math.atan2(-q * .6, -s * .79)); l = math.copysign(1, math.sin(math.radians(g1 - g0)))
        for h, g in enumerate((l * 15, -l * 8)):     # precintos ceñidos a la goma, uno a cada lado del brazo
            t = math.radians(g0 + g); P_ = [(.0282, .0125), (.0182, .0258), (-.0005, .0246), (-.0005, -.0246), (.0182, -.0258), (.0282, -.0125), (.0282, .0125)]; precinto(o, [V([x + (RA + r) * math.cos(t), y + (RA + r) * math.sin(t), z + k]) for r, k in P_], "precinto" if (i + h) % 2 else "precinto_n", V([math.cos(t) * .016, math.sin(t) * .016, .02]) if h else None)
    # patines de alambre y la liana que se llevó por delante
    for s in (1, -1): cano(o, suave([(s * .034, .07, -.038), (s * .05, .078, -.07), (s * .056, .03, -.079), (s * .056, -.05, -.079), (s * .05, -.1, -.07), (s * .034, -.092, -.038)], 2), .0036, "acero", 4)
    L = suave([(.055, -.128, .022), (.036, -.146, .03), (.02, -.16, .004), (.03, -.176, -.06), (.012, -.186, -.12), (.03, -.196, -.18), (.022, -.19, -.215)], 4); o.tubo(L, .0032, "liana", 5); [hojita(o, L[i], (math.cos(i * 2.2), math.sin(i * 1.7) * .5 - .5, -.55), (math.sin(i), -1, .6), .05 - .0009 * i, .026) for i in (3, 7, 11, 15, 19, 22, 24)]
    o.torno((-.02, -.1365, .006), [(.0072, -.004), (.0072, .001)], "grafito", "y", 10); o.torno((-.02, -.1405, .006), [(.0005, -.003), (.0045, -.002), (.0058, .001)], "luz", "y", 10, tapas=False)
    # -- hélice de tres palas (gira en Z)
    o = T.en("dron", "helice"); o.torno((0, 0, 0), [(.0005, -.005), (.0125, -.005), (.0135, .001), (.0105, .007), (.004, .0105), (.0005, .011)], "naranja", "z", 12, tapas=False)
    for q in range(3):
        o.mover(mat(rot("z", 120 * q))); v = []
        for t in np.linspace(0, 1, 6): r = .009 + (.09 - .009) * t; w = .0085 + .0105 * math.sin(math.pi * min(1, t * .85 + .12)); g = math.radians(30 - 19 * t); v += [(r, -w * .8 * math.cos(g), -w * .8 * math.sin(g)), (r, w * math.cos(g), w * math.sin(g)), (r, w * .98 * math.cos(g), w * math.sin(g) + .0022), (r, -w * .8 * math.cos(g), -w * .8 * math.sin(g) + .0022)]
        f = [(4 * i + a, 4 * i + 4 + a, 4 * i + 4 + (a + 1) % 4, 4 * i + (a + 1) % 4) for i in range(5) for a in range(4)]; cerrar(o, v, f + [(3, 2, 1, 0), (20, 21, 22, 23)], "negro" if q else "goma"); o.volver()
    # -- la cámara redonda (cabecea en X, mira a +Y). NO = 15 lados a propósito: con 14 o 16 el nivel lejano la borra entera
    NO = 15; o = T.en("dron", "ojo"); K = lambda *P_: [(r * 1.2, y * 1.2) for r, y in P_]; o.torno((0, 0, 0), K((.0005, -.04), (.014, -.036), (.0255, -.0105), (.0275, .004), (.0275, .021), (.025, .0255), (.0215, .0255), (.02, .016)), "grafito", "y", NO, tapas=False); torno(o, (0, 0, 0), K((.0264, .0075), (.0296, .009), (.0296, .0175), (.0268, .019)), "naranja", "y", NO); o.torno((0, 0, 0), K((.0212, .015), (.0125, .0218), (.0005, .0234)), "vidrio", "y", 14, tapas=False); o.torno((0, 0, 0), K((.0072, .0232), (.0005, .0238)), "luz", "y", 10, tapas=False)
    cascara(o, [(.022, 0, 0, .0322, .0322), (.043, 0, .001, .0345, .0345)], "naranja", 28, 152, .0018, 7, 2., "y", .0006)          # visera cortada de un bidón


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
