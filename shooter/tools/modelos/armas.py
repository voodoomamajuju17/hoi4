"""Armas y brazos en primera persona, con las formas y los colores de las unidades del mod: bioacero verde con nervios de
bronce y vetas para la EFE; cáscaras hueso sobre bastidor carmesí, mangueras y ojos rojos para la ASC.

Metros, con el kit del mod (base.py): X derecha, Y frente (boca), Z arriba, origen en la mano que dispara. Cada pieza es
"arma.parte"; las que se mueven (cargador, cerrojo, gatillo…) van en su propio espacio. Los puntos de agarre, la mira y los
asientos tienen que coincidir con src/weapons/models.js. EFE() y ASC() devuelven la obra de cada bando.
"""
import math
import numpy as np
from base import Obra, V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, MATS as MATS_ASC

ESC = 40.
ARMAS = ("rifle", "lmg", "sniper", "smg", "launcher", "pistol", "brazo")
PARTES = ("body", "magazine", "charging", "bolt", "trigger", "selector", "slide", "palma", "dedo0", "dedo1", "dedo2", "pulgar0", "pulgar1", "antebrazo", "codo")
BORE, RIEL = .075, .1036            # fusil, ametralladora y tirador comparten chasis
BS, RS = .068, .0925                # subfusil y lanzacohetes
VISOR = dict(rifle=(.142, .022), smg=(.123, .008))

MATS_EFE = {
    "verde": dict(c=(50, 82, 52), c2=(34, 58, 42), cm=.42, cu=.5, cb=.02, r=.46, me=.1, g=.55, s=.75, ba=0., pan=1.7, pl=.3, fi=(150, 146, 104)),
    "verde2": dict(c=(33, 50, 38), r=.52, me=.12, g=.5, s=.7, ba=0., pan=1.4, pl=.3, fi=(120, 122, 92)),
    "bronce": dict(c=(150, 106, 50), r=.36, me=.8, g=.45, s=.75, ba=0., fi=(224, 186, 112)),
    "corteza": dict(c=(82, 58, 36), c2=(58, 40, 26), cm=1.4, cu=.55, cb=.05, r=.7, me=.05, g=.4, s=1., ba=0., fi=(150, 112, 62)),
    "savia": dict(c=(226, 178, 84), r=.35, g=0., s=0., ba=0., em=.5),
    "acero": dict(c=(96, 98, 94), r=.34, me=.85, g=.5, s=.7, ba=0.),
    "grafito": dict(c=(40, 43, 41), r=.48, me=.5, g=.6, s=.6, ba=0., fi=(128, 128, 118)),
    "goma": dict(c=(27, 29, 27), r=.84, me=0., g=.2, s=.8, ba=0., fi=(60, 60, 54)),
    "laurel": dict(c=(206, 162, 76), r=.4, me=.4, g=0., s=.4, ba=0., pin=True),
    "tela": dict(c=(58, 72, 48), c2=(38, 50, 36), cm=.5, cu=.5, cb=.03, r=.92, me=0., g=.15, s=.9, ba=0., fi=(92, 98, 72)),
    "guante": dict(c=(47, 44, 34), c2=(36, 36, 29), cm=.8, cu=.5, cb=.1, r=.86, me=0., g=.35, s=.8, ba=0., fi=(96, 86, 62)),
    "vidrio": dict(c=(18, 40, 36), r=.08, me=.4, g=0., s=0., ba=0.), "luz": dict(c=(255, 190, 90), r=.2, g=0., s=0., ba=0., em=1.),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.), "negro": dict(c=(11, 12, 11), r=.85, g=0., s=0., ba=0.),
}
MATS_ASC2 = {k: dict(v) for k, v in MATS_ASC.items()}
for _k, _p in (("hueso", 2.2), ("hueso2", 1.8), ("carmesi", 1.9)): MATS_ASC2[_k].update(pan=_p, pl=.3, g=.6)
MATS_ASC2["laton"] = MATS_EFE["laton"]


# -- formas ------------------------------------------------------------------------------------------------
def meter(p, d):
    """Achica un polígono antihorario d hacia adentro (sirve también con esquinas entrantes)."""
    p = V(p, float); k = len(p); r = []
    for i in range(k):
        a, b = p[i] - p[i - 1], p[(i + 1) % k] - p[i]; a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        n1, n2 = V([-a[1], a[0]]), V([-b[1], b[0]]); r.append(p[i] + (n1 + n2) / max(1 + n1 @ n2, .3) * d)
    return V(r)


def antih(p): p = V(p, float); x, y = p[:, 0], p[:, 1]; return p if np.sum(x * np.roll(y, -1) - y * np.roll(x, -1)) > 0 else p[::-1]


def prisma(o, poli, w, m, ch=.0015, x=0.):
    """Perfil (y, z) de ancho total w centrado en x, con las dos caras achaflanadas."""
    p = antih(poli); q = meter(p, ch); h = w / 2; k = len(p); v = []
    for X, P in ((-h, q), (-h + ch, p), (h - ch, p), (h, q)): v += [(x + X, a, b) for a, b in P]
    f = [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in range(3) for i in range(k)]
    cerrar(o, v, f + [tuple(range(k - 1, -1, -1)), tuple(3 * k + i for i in range(k))], m)


def marco(o, ext, g, w, m, ch=.0012, x=0.):
    """Bastidor calado: el contorno ext con una pared de g."""
    p = antih(ext); a, b = meter(p, ch), meter(p, g); c = meter(p, g - ch); h = w / 2; k = len(p); v = []
    for X, P in ((-h, a), (-h + ch, p), (h - ch, p), (h, a), (h, c), (h - ch, b), (-h + ch, b), (-h, c)): v += [(x + X, s, t) for s, t in P]
    cerrar(o, v, [(r * k + i, r * k + (i + 1) % k, ((r + 1) % 8) * k + (i + 1) % k, ((r + 1) % 8) * k + i) for r in range(8) for i in range(k)], m)


def octo(o, secs, m, c=.32, tapas=True):
    """Cáscara facetada a lo largo de y: (y, z, medio ancho, medio alto[, corte])."""
    v = []
    for s in secs:
        y, z, a, b = s[:4]; k = (s[4] if len(s) > 4 else c) * 2 * min(a, b)
        v += [(X, y, z + Z) for X, Z in ((a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b))]
    n = len(secs); f = [(r * 8 + i, r * 8 + (i + 1) % 8, (r + 1) * 8 + (i + 1) % 8, (r + 1) * 8 + i) for r in range(n - 1) for i in range(8)]
    if tapas: f += [tuple(range(7, -1, -1)), tuple((n - 1) * 8 + i for i in range(8))]
    cerrar(o, v, f, m)


def en_piel(secs, y, g, d=0., e=3.):
    """Punto sobre una piel(eje y) en el ángulo g (0 = derecha, 90 = arriba), d por fuera."""
    s = sorted(secs); k = max(0, min(len(s) - 2, sum(y > a[0] for a in s) - 1)); a, b = s[k], s[k + 1]; t = min(1., max(0., (y - a[0]) / (b[0] - a[0])))
    c = [a[i] + (b[i] - a[i]) * t for i in range(5)]; w = math.radians(g); q = 2 / e; C, S = math.cos(w), math.sin(w)
    return (c[1] + (c[3] + d) * math.copysign(abs(C) ** q, C), y, c[2] + (c[4] + d) * math.copysign(abs(S) ** q, S))


def nervio(o, secs, pts, r, m="bronce", e=3., d=0., n=7, lados=(1, -1)):
    """Nervio sobre una piel: puntos (y, ángulo) suavizados; se repite espejado."""
    P = V(pts, float); t = np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1); q = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    for s in lados: o.tubo([en_piel(secs, y, g if s > 0 else 180 - g, d, e) for y, g in q], r, m, 6)


def riel(o, y0, y1, z, m="grafito", w=.0205):
    o.caja((0, (y0 + y1) / 2, z - .0052), (w * .78, y1 - y0, .0044), m, b=.0008); n = int((y1 - y0) / .0105)
    for i in range(n): o.caja((0, y0 + .0055 + i * .0105, z - .0016), (w, .0055, .0032), m, b=.0012)


def empunadura(o, y, z, ang, L, w, goma, tapa, espina):
    o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    piel(o, [(-L, 0, .002, w * .52, .0275), (-L + .004, 0, .002, w * .55, .029), (-L * .7, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245), (.012, 0, .001, w * .42, .024)], goma, 18, 2.6)
    for i in range(5): o.caja((0, .0258, -L * .28 - i * .013), (w * .7, .0032, .0045), goma, b=.001)
    piel(o, [(-L - .006, 0, .002, w * .54, .029), (-L + .001, 0, .002, w * .58, .0305)], tapa, 18, 2.8)
    cascara(o, [(-L * .93, 0, -.001, w * .5, .0272), (-L * .5, 0, -.002, w * .5, .026), (-.02, 0, -.001, w * .46, .0246), (.012, 0, .001, w * .42, .024)], espina, 208, 332, .0022, 12, 2.6, "z", .001)
    for s in (1, -1):
        for i in range(3):
            for j in range(4): o.caja((s * w * .53, -.008 + i * .007, -L * .34 - j * .011), (.0022, .0042, .007), goma, b=.0008)
    o.volver()


def guardamonte(o, y0, y1, z0, z1, m, w=.011, r=.0019):
    """Arco del gatillo: tubo aplastado de adelante hacia la empuñadura."""
    P = [(y1, z0), (y1 - .003, z1 + .008), (y1 - .012, z1), (y0 + .008, z1 + .001), (y0, z1 + .008)]
    for a, b in zip(P, P[1:]):
        c = V([a, b], float); d = c[1] - c[0]; L = np.linalg.norm(d); o.mover(mat(rot("x", math.degrees(math.atan2(d[1], d[0]))), (0, *c.mean(0)))); o.caja((0, 0, 0), (w, L + .002, r * 2), m, b=.0008); o.volver()


def gatillo(o, m):
    P = [(.0045, .0045), (-.0048, .0045), (-.0056, -.008), (-.0044, -.0158), (-.0016, -.0202), (.0032, -.0192), (.0055, -.011), (.006, -.002)]
    prisma(o, P, .0072, m, .0009)
    for i in range(5): o.caja((0, -.0052 + i * .0004, -.004 - i * .0028), (.0062, .0014, .001), m)


def cartucho(o, y, L=.0446, r=.0049, m="laton"):
    o.torno((0, y, 0), [(r * .8, 0), (r, .0008), (r * .86, .002), (r, .004), (r, L * .78), (r * .66, L * .86), (r * .66, L)], m, "y", 12); o.torno((0, y + L, 0), [(r * .62, 0), (r * .5, .008), (r * .1, .019)], "bronce" if m == "laton" and EFE_ON else "acero", "y", 10)


def cargador(o, w, d, L, curva, m, costilla, base, bala=.0446):
    """Cargador curvo: baja en -z y se va hacia el frente."""
    secs = []
    for i in range(9): t = i / 8; secs.append((-L * t, 0, curva * t * t, w / 2, d / 2))
    piel(o, secs, m, 20, 5.)
    for i in range(1, 8):
        t = i / 8; g = math.degrees(math.atan(2 * curva * t / L)); o.mover(mat(rot("x", -g), (0, curva * t * t, -L * t)))
        for s in (1, -1): o.caja((s * w * .5, 0, 0), (.0024, d * .78, L * .035), costilla, b=.0009)
        o.volver()
    piel(o, [(-L - .008, 0, curva * 1.02, w * .56, d * .53), (-L + .003, 0, curva, w * .6, d * .56), (-L + .006, 0, curva, w * .55, d * .52)], base, 20, 4.5)
    o.mover(mat(None, (0, 0, .004))); [(o.mover(mat(None, (s * .003, 0, -.002 - i * .004))), cartucho(o, -bala * .62, bala, .0046), o.volver()) for i, s in enumerate((1, -1))]; o.volver()


def freno(o, y, z, r, m, L=.045, n=3):
    o.torno((0, y, z), [(r * .9, 0), (r * 1.5, .002), (r * 1.5, L - .003), (r * 1.3, L), (r * .62, L), (r * .6, L - .02)], m, "y", 20, tapas=False)
    for i in range(n):
        for s in (1, -1): o.caja((s * r * 1.5, y + .012 + i * .0095, z), (r * .5, .0045, r * 1.3), "negro", b=.0005)
        o.caja((0, y + .012 + i * .0095, z + r * 1.5), (r * 1.2, .0045, r * .4), "negro", b=.0005)
    o.cil((0, y + L * .7, z), r * .62, .002, "negro", "y", 14)


def casquillo_ventana(o, x, y, z, L, h, m):
    marco(o, [(y - L / 2, z - h / 2), (y + L / 2, z - h / 2), (y + L / 2, z + h / 2), (y - L / 2, z + h / 2)], .002, .003, m, .0006, x); o.caja((x - .0006, y, z), (.002, L - .003, h - .003), "negro")


def tornillos(o, P, x, m, r=.0026):
    for y, z in P:
        for s in (1, -1): o.torno((s * x, y, z), [(r, 0), (r, s * .0012), (r * .75, s * .0018), (r * .5, s * .0018), (r * .45, s * .0008)], m, "x", 10)


# -- armado ------------------------------------------------------------------------------------------------
EFE_ON = True


class Taller:
    def __init__(s, bando):
        global EFE_ON
        EFE_ON = bando == "EFE"; s.o = Obra(); s.o.mover(mat(np.eye(3) * ESC)); s.o.corre = {}; s.o.copias = {}

    def sitio(s, a, p): return V([ARMAS.index(a) * .5, -PARTES.index(p) * .9 if p != "body" else 0., 0.])

    def en(s, arma, parte="body", tambien=(), juego=""):
        """Abre una pieza. `tambien`: otras armas que llevan la misma (comparten textura)."""
        while len(s.o.pila) > 2: s.o.volver()
        j = f"{arma}.{parte}{juego}"; t = s.sitio(arma, parte); s.o.en(j, f"{arma}.{parte}"); s.o.mover(mat(None, t)); s.o.corre[f"{arma}.{parte}"] = (-t).tolist()
        s.o.copias[j] = [(np.eye(4), lambda h: h)] + [(mat(None, (s.sitio(a, parte) - t) * ESC), lambda h, a=a: a + "." + h.split(".")[1]) for a in tambien]
        for a in tambien: s.o.corre[f"{a}.{parte}"] = (-s.sitio(a, parte)).tolist()
        return s.o


FUS = ("lmg", "sniper")


# == EFE ====================================================================================================
def visor_efe(o, zc, yc, zr):
    """Carcasa del visor: el tubo con la lente lo pone el motor (r 0.0155, largo 0.052)."""
    S = [(yc - .02, 0, zc, .0172, .0172), (yc + .002, 0, zc, .0182, .0182), (yc + .02, 0, zc, .0215, .0212)]
    cascara(o, S, "verde", -38, 218, .0026, 26, 2.4, "y", .0012); cascara(o, [(yc + .013, 0, zc, .0214, .0211), (yc + .021, 0, zc, .0222, .0219)], "bronce", -40, 220, .0026, 26, 2.4, "y", .001)
    nervio(o, S, [(yc - .018, 150), (yc, 118), (yc + .012, 62)], .0009, "savia", 2.4, .0027, lados=(1,))
    prisma(o, [(yc - .024, zr - .002), (yc + .026, zr - .002), (yc + .02, zc - .012), (yc - .016, zc - .012)], .021, "verde2", .002); prisma(o, [(yc - .026, zr - .004), (yc + .028, zr - .004), (yc + .026, zr + .004), (yc - .024, zr + .004)], .027, "bronce", .0012)
    tornillos(o, [(yc - .014, zr), (yc + .016, zr)], .0135, "acero")


REFLEX = dict(lmg=(.022, .0486, .058, .1212, RIEL), smg=(.004, .0366, .05, .1066, RS))     # y, ancho, largo, base del vidrio, riel


def soporte_efe(o, a):
    """Alza para el visor abierto (el marco y el vidrio los pone el motor)."""
    y, w, L, zb, zr = REFLEX[a]
    prisma(o, [(y - L * .5, zr - .003), (y + L * .5, zr - .003), (y + L * .42, zb), (y - L * .46, zb)], w * .5, "verde2", .002)
    prisma(o, [(y - L * .55, zr - .004), (y + L * .55, zr - .004), (y + L * .52, zr + .0035), (y - L * .52, zr + .0035)], .028, "bronce", .0012)
    o.caja((0, y, zb), (w * 1.04, L * 1.02, .0035), "bronce", b=.0012)
    for s in (1, -1): o.tubo([(s * w * .52, y - L * .5, zb), (s * w * .55, y - L * .3, zb + w * .42), (s * w * .55, y + L * .2, zb + w * .5), (s * w * .52, y + L * .5, zb + .002)], .0019, "bronce", 6); o.cil((s * .0165, y, zr), .0042, .006, "acero", "x", 12, b=.001)


def soporte_asc(o, a):
    y, w, L, zb, zr = REFLEX[a]
    prisma(o, [(y - L * .52, zr - .003), (y + L * .5, zr - .003), (y + L * .36, zb), (y - L * .46, zb)], w * .46, "carmesi", .0016)
    prisma(o, [(y - L * .55, zr - .004), (y + L * .55, zr - .004), (y + L * .5, zr + .0035), (y - L * .5, zr + .0035)], .028, "grafito", .0012)
    o.caja((0, y, zb), (w * 1.04, L * 1.02, .0035), "hueso", b=.001)
    for s in (1, -1): prisma(o, [(y - L * .5, zb - .001), (y + L * .5, zb - .001), (y + L * .3, zb + w * .36), (y - L * .2, zb + w * .5), (y - L * .46, zb + w * .3)], .0026, "hueso", .0008, s * w * .53); o.cil((s * .0165, y, zr), .0042, .006, "acero", "x", 6, b=.001)


def cinta(o):
    """Munición a la vista: la cinta sube del tambor a la ventana de alimentación, del lado izquierdo."""
    for i in range(8):
        t = i / 7; o.mover(mat(None, (-.0235 - .009 * math.sin(math.pi * t), .034, -.028 + .083 * t))); cartucho(o, 0., .046, .0046); o.volver()
        if i < 7: o.caja((-.0235 - .009 * math.sin(math.pi * (t + .07)), .044, -.022 + .083 * t), (.0035, .011, .008), "acero", b=.0008)
    o.caja((-.0215, .055, .06), (.012, .058, .014), "grafito", b=.002)


def EFE():
    T = Taller("EFE"); o = T.en("rifle", tambien=FUS, juego="_chasis")
    CU = [(-.074, 0, .0735, .0145, .0175), (-.055, 0, .0725, .0195, .0235), (-.01, 0, .0725, .0208, .0245), (.07, 0, .0725, .0214, .0248), (.128, 0, .0735, .0228, .0246), (.146, 0, .074, .0232, .0242)]
    piel(o, CU, "verde", 28, 3., "y")
    cascara(o, [(.118, 0, .0735, .0226, .0246), (.147, 0, .074, .0232, .0242)], "bronce", -90, 270, .0022, 28, 3., "y", .001)
    nervio(o, CU, [(-.072, 28), (-.04, -8), (.0, -22), (.05, 6), (.09, 40), (.118, 44)], .0021); nervio(o, CU, [(-.03, -14), (.012, 14), (.06, 34), (.118, 20)], .0016)
    nervio(o, CU, [(-.066, 6), (-.03, 28), (.02, 40), (.07, 22), (.115, -12)], .00095, "savia", d=.0002)
    riel(o, -.052, .144, RIEL); o.caja((0, .046, RIEL - .0085), (.013, .196, .006), "verde2", b=.001)
    # cuerpo bajo: pozo del cargador y grupo del gatillo
    MW = [(.02, .058), (.1, .058), (.1005, .03), (.0985, .012), (.0225, .0085), (.02, .03)]
    prisma(o, MW, .0325, "verde", .004); prisma(o, [(.0205, .012), (.1005, .0155), (.0995, .0075), (.0215, .004)], .0355, "bronce", .0016)
    prisma(o, [(-.055, .062), (.026, .062), (.026, .036), (.004, .032), (-.03, .034), (-.05, .044)], .0255, "verde2", .003)
    for s in (1, -1): o.tubo([(s * .0165, .026, .05), (s * .0172, .045, .03), (s * .0172, .07, .024), (s * .0168, .096, .032)], .0014, "bronce", 6); o.tubo([(s * .0166, .03, .022), (s * .0169, .06, .04), (s * .0166, .094, .05)], .0008, "savia", 5)
    o.laurel((-.0128, -.032, .052), (0, -1, 0), (0, 0, 1), .0062, "laurel", e=.0004, hojas=7); o.laurel((.0128, -.032, .052), (0, 1, 0), (0, 0, 1), .0062, "laurel", e=.0004, hojas=7)
    guardamonte(o, -.012, .03, .034, .008, "bronce"); empunadura(o, -.015, .035, .38, .108, .031, "goma", "bronce", "verde")
    prisma(o, [(-.058, .058), (-.03, .05), (-.034, .036), (-.056, .046)], .021, "verde", .003)
    casquillo_ventana(o, .0208, .028, .081, .092, .0135, "grafito"); tornillos(o, [(-.043, .0555), (.083, .053), (.026, .048)], .0163, "acero"); o.caja((-.0168, .02, .052), (.004, .013, .012), "grafito", b=.001)
    # caño dentro del guardamano (común)
    T.en("rifle")
    GM = [(.146, 0, .074, .0226, .0236), (.18, 0, .0745, .0238, .0252), (.26, 0, .0745, .0242, .0256), (.34, 0, .075, .0232, .0242), (.386, 0, .075, .0205, .0215)]
    piel(o, GM, "verde", 28, 3., "y"); cascara(o, [(.368, 0, .075, .0212, .0223), (.39, 0, .075, .0202, .0212)], "bronce", -90, 270, .0024, 28, 3., "y", .001)
    nervio(o, GM, [(.148, 44), (.19, 22), (.24, -14), (.3, -30), (.37, -24)], .0022); nervio(o, GM, [(.148, -30), (.2, -10), (.25, 24), (.31, 40), (.37, 34)], .0019); nervio(o, GM, [(.15, 20), (.21, 48), (.28, 52), (.34, 48)], .0009, "savia", d=.0004)
    for i in range(5):
        for g in (6, 174): p = en_piel(GM, .182 + i * .036, g, -.0006); o.caja(p, (.003, .02, .0068), "negro", b=.0009); s = 1 if g < 90 else -1; o.tubo([(p[0] + s * .0012, p[1] - .012, p[2] - .005), (p[0] + s * .0012, p[1] + .012, p[2] - .005)], .0007, "bronce", 5)
    riel(o, .15, .382, RIEL); o.caja((0, .262, .096), (.0135, .23, .009), "verde2", b=.0015); o.cil((0, .41, BORE), .0082, .07, "acero", "y", 18); o.cil((0, .398, BORE), .0122, .018, "bronce", "y", 20, b=.002); freno(o, .438, BORE, .0078, "grafito")
    o.caja((.0262, .335, .077), (.008, .042, .016), "grafito", b=.002); o.cil((.028, .357, .077), .006, .008, "grafito", "y", 14); o.cil((.028, .3615, .077), .0045, .001, "luz", "y", 12)
    culata_efe(o); visor_efe(o, *VISOR["rifle"], RIEL)
    # -- ametralladora: camisa de bronce calada, bípode, tambor
    o = T.en("lmg"); GL = [(.146, 0, .072, .0234, .0252), (.2, 0, .071, .0252, .0268), (.27, 0, .071, .025, .0264), (.292, 0, .073, .0225, .0235)]
    piel(o, GL, "verde", 28, 3., "y"); nervio(o, GL, [(.148, 40), (.19, 10), (.23, -28), (.285, -30)], .0024); nervio(o, GL, [(.148, -34), (.2, 0), (.25, 36), (.285, 40)], .002); nervio(o, GL, [(.15, 14), (.2, 44), (.28, 14)], .0009, "savia", d=.0004)
    riel(o, .15, .29, RIEL); o.caja((0, .22, .0965), (.0135, .138, .008), "verde2", b=.0015); o.cil((0, .4, BORE), .0118, .22, "acero", "y", 20)
    for y in (.294, .336, .378, .42, .462): tor(o, (0, y, BORE), .0205, .0032, "bronce", "y", 24, 8)
    for k in range(8): a = math.pi * (k + .5) / 4; o.tubo([(.0205 * math.cos(a), .292, BORE + .0205 * math.sin(a)), (.0205 * math.cos(a), .464, BORE + .0205 * math.sin(a))], .0026, "bronce", 6)
    freno(o, .47, BORE, .0112, "grafito", .055, 3)
    prisma(o, [(.286, .046), (.33, .046), (.33, .056), (.286, .06)], .036, "verde2", .002)
    for s in (1, -1): o.tubo([(s * .015, .325, .044), (s * .017, .2, .034)], .0042, "grafito", 8); o.caja((s * .0172, .196, .033), (.011, .02, .012), "goma", b=.002)
    o.tubo([(-.02, .16, .1), (-.034, .165, .128), (-.034, .24, .128), (-.02, .246, .1)], .0045, "verde2", 8); o.caja((-.034, .202, .128), (.0125, .06, .013), "corteza", b=.003)
    culata_efe(o); soporte_efe(o, "lmg")
    cinta(o)
    o = T.en("lmg", "magazine"); o.torno((0, 0, -.1), [(.0, -.037), (.03, -.037), (.034, -.034), (.048, -.036), (.056, -.029), (.056, .029), (.048, .036), (.034, .034), (.03, .037), (.0, .037)], "verde", "x", 36, tapas=False)
    for s in (1, -1): tor(o, (s * .034, 0, -.1), .041, .0022, "bronce", "x", 30, 6); tor(o, (s * .0365, 0, -.1), .022, .0014, "savia", "x", 24, 5); o.torno((s * .036, 0, -.1), [(.013, 0), (.013, s * .003), (.009, s * .004)], "bronce", "x", 16)
    for k in range(9): a = 2 * math.pi * k / 9; o.mover(mat(rot("x", 40 * k), (0, 0, -.1))); o.caja((0, 0, .0565), (.05, .012, .003), "verde2", b=.001); o.volver()
    piel(o, [(-.055, 0, 0, .0125, .032), (.002, 0, 0, .0125, .0315)], "grafito", 20, 5.)
    # -- tirador: caño largo acanalado, mira grande, apoyamejilla
    o = T.en("sniper"); GS = [(.146, 0, .074, .0226, .0236), (.2, 0, .0735, .024, .0262), (.3, 0, .074, .0236, .0252), (.38, 0, .075, .0212, .0222), (.42, 0, .075, .0165, .017)]
    piel(o, GS, "verde", 28, 3., "y"); nervio(o, GS, [(.148, 40), (.22, 12), (.3, -20), (.41, -10)], .0022); nervio(o, GS, [(.148, -34), (.22, -30), (.3, 10), (.41, 24)], .0019); nervio(o, GS, [(.15, 10), (.22, 46), (.31, 46), (.4, 40)], .0009, "savia", d=.0004); cascara(o, [(.4, 0, .075, .019, .0198), (.424, 0, .075, .0163, .0168)], "bronce", -90, 270, .0024, 28, 3., "y", .001)
    for i in range(3):
        for g in (0, 180): o.caja(en_piel(GS, .2 + i * .055, g, -.0006), (.003, .032, .007), "corteza", b=.0012)
    o.cil((0, .56, BORE), .0104, .3, "acero", "y", 20, r2=.009); [o.caja((.0098 * math.cos(a), .56, BORE + .0098 * math.sin(a)), (.0035, .25, .0035), "grafito", b=.0008) for a in (math.pi * k / 3 for k in range(6))]
    for y in (.45, .7): o.cil((0, y, BORE), .0135, .014, "bronce", "y", 20, b=.002)
    freno(o, .705, BORE, .0112, "grafito", .058, 4); riel(o, .15, .27, RIEL)
    zc, yc = VISOR["rifle"]; o.torno((0, yc, zc), [(.0168, .012), (.0195, .014), (.0195, .06), (.0165, .068), (.0165, .13), (.0265, .165), (.0265, .215), (.0245, .219), (.0225, .218), (.0225, .2)], "verde2", "y", 30, tapas=False); o.cil((0, yc + .2, zc), .0224, .001, "vidrio", "y", 26)
    for y, r in ((.03, .0202), (.09, .0172), (.216, .0268)): o.cil((0, yc + y, zc), r + .0012, .009, "bronce", "y", 30, b=.001)
    o.cil((0, yc + .042, zc + .022), .0088, .014, "grafito", "z", 18, b=.0015); o.cil((.022, yc + .042, zc), .0088, .014, "grafito", "x", 18, b=.0015)
    for y in (.022, .1): prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .007, zc - .012), (yc + y - .007, zc - .012)], .024, "bronce", .0015)
    culata_efe(o); prisma(o, [(-.09, .094), (-.205, .094), (-.2, .112), (-.1, .112)], .026, "corteza", .005)
    # piezas móviles del chasis
    o = T.en("rifle", "magazine", ("sniper",)); cargador(o, .0255, .0655, .2, .03, "grafito", "verde2", "bronce")
    o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.04, -.005), (-.028, -.0045), (-.029, .0045), (-.039, .005)], .017, "bronce", .0015, s * .0145) for s in (1, -1)]; [o.caja((s * (.012 + i * .0042), -.0402, 0), (.0018, .002, .0072), "grafito") for s in (1, -1) for i in range(3)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.cil((.0265, .05, .006), .0036, .015, "grafito", "x", 12, b=.001); o.cil((.0335, .05, .006), .0052, .006, "bronce", "x", 14, b=.0015)
    o = T.en("rifle", "trigger", FUS + ("smg", "launcher")); gatillo(o, "bronce")
    o = T.en("rifle", "selector", FUS + ("smg", "launcher")); selector(o, "bronce", "grafito")
    subfusil_efe(T); pistola_efe(T); brazo_efe(T)
    return o


def selector(o, m, eje):
    o.cil((0, 0, 0), .0036, .031, eje, "x", 12)
    for s in (1, -1): o.torno((s * .0135, 0, 0), [(.0062, 0), (.0062, s * .003), (.0045, s * .004)], eje, "x", 14); prisma(o, [(.002, -.0035), (.002, .0035), (-.02, .005), (-.024, 0), (-.02, -.0055)], .004, m, .001, s * .0175)


def culata_efe(o):
    """Culata calada: dos nervios que salen del cuerpo y se cierran en la cantonera."""
    E = [(-.06, .092), (-.06, .056), (-.1, .044), (-.165, .012), (-.232, -.012), (-.24, .0), (-.24, .082), (-.225, .092)]
    marco(o, E, .015, .027, "verde", .0032); marco(o, [(-.078, .078), (-.076, .0605), (-.105, .056), (-.17, .026), (-.224, .006), (-.226, .078)], .0042, .0305, "bronce", .0014)
    o.cil((0, -.14, .064), .0135, .17, "grafito", "y", 18); [o.cil((0, y, .064), .0152, .008, "bronce", "y", 18, b=.001) for y in (-.09, -.15, -.205)]
    prisma(o, [(-.09, .087), (-.21, .087), (-.205, .0985), (-.1, .0985)], .023, "corteza", .0045)
    piel(o, [(-.264, 0, .036, .0145, .054), (-.258, 0, .036, .0165, .0575), (-.246, 0, .036, .0165, .057), (-.238, 0, .036, .015, .054)], "goma", 24, 3.6, "y"); [o.caja((0, -.2635, -.006 + i * .014), (.024, .003, .006), "goma", b=.001) for i in range(7)]
    for s in (1, -1): o.tubo([(s * .0142, -.066, .085), (s * .0148, -.12, .066), (s * .0148, -.175, .034), (s * .0144, -.232, .006)], .0021, "bronce", 6); o.tubo([(s * .0144, -.236, .08), (s * .0148, -.19, .058), (s * .0148, -.13, .05), (s * .0142, -.07, .062)], .001, "savia", 5)
    tornillos(o, [(-.068, .073), (-.232, .04)], .0138, "acero"); tor(o, (0, -.21, -.016), .0075, .0018, "acero", "x", 16, 6)


def subfusil_efe(T):
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); CU = [(-.07, 0, .066, .0135, .016), (-.055, 0, .0665, .0172, .0198), (.03, 0, .067, .0182, .0208), (.112, 0, .068, .0186, .0202)]
    piel(o, CU, "verde", 26, 3., "y"); nervio(o, CU, [(-.066, 20), (-.03, -18), (.02, -10), (.06, 30), (.108, 40)], .0019); nervio(o, CU, [(-.05, -20), (0, 18), (.05, 44), (.108, 12)], .0009, "savia", d=.0003)
    prisma(o, [(-.05, .056), (.09, .056), (.088, .03), (.036, .0275), (.002, .03), (-.03, .032), (-.046, .042)], .024, "verde2", .003); prisma(o, [(.031, .05), (.076, .05), (.0785, .008), (.034, .006)], .0305, "verde", .0035); prisma(o, [(.032, .0125), (.08, .0145), (.0798, .0065), (.0328, .0045)], .0335, "bronce", .0015)
    guardamonte(o, -.014, .026, .032, .005, "bronce"); empunadura(o, -.018, .033, .36, .102, .03, "goma", "bronce", "verde"); casquillo_ventana(o, .0178, .042, .072, .05, .0115, "grafito"); tornillos(o, [(-.036, .048), (.084, .047)], .0122, "acero"); o.laurel((-.0121, -.004, .044), (0, -1, 0), (0, 0, 1), .005, "laurel", e=.0004, hojas=7)
    marco(o, [(-.062, .084), (-.062, .054), (-.11, .04), (-.215, .01), (-.226, .016), (-.226, .074), (-.214, .082)], .0095, .02, "verde", .0025); o.tubo([(0, -.07, .066), (0, -.216, .05)], .0065, "grafito", 12); piel(o, [(-.241, 0, .044, .0125, .036), (-.236, 0, .044, .014, .0385), (-.224, 0, .044, .0135, .037)], "goma", 22, 3.4, "y"); prisma(o, [(-.09, .08), (-.19, .076), (-.186, .087), (-.1, .09)], .019, "corteza", .004)
    [o.tubo([(s * .0104, -.066, .078), (s * .0108, -.13, .058), (s * .0106, -.215, .022)], .0017, "bronce", 6) for s in (1, -1)]
    o = T.en("smg"); riel(o, -.058, .264, RS); o.caja((0, .1, .0845), (.0125, .32, .0085), "verde2", b=.0012)
    GM = [(.112, 0, .068, .0186, .0196), (.14, 0, .068, .0205, .021), (.23, 0, .068, .0202, .0208), (.268, 0, .068, .0175, .0182)]; piel(o, GM, "verde", 26, 3., "y"); cascara(o, [(.106, 0, .068, .0188, .0204), (.118, 0, .068, .0192, .0204)], "bronce", -90, 270, .0018, 26, 3., "y", .0008); cascara(o, [(.254, 0, .068, .0186, .0192), (.27, 0, .068, .0174, .0181)], "bronce", -90, 270, .002, 26, 3., "y", .0008)
    nervio(o, GM, [(.12, 40), (.16, -4), (.2, -28), (.25, -20)], .0018); nervio(o, GM, [(.12, -30), (.17, 10), (.25, 38)], .0009, "savia", d=.0003)
    for i in range(3): [o.caja(en_piel(GM, .146 + i * .036, g, -.0005), (.003, .02, .006), "negro", b=.0008) for g in (4, 176)]
    o.mover(mat(rot("x", -11.5), (0, .208, .05))); piel(o, [(-.062, 0, 0, .0135, .016), (-.055, 0, 0, .0148, .0175), (-.03, 0, 0, .0135, .0155), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); piel(o, [(-.067, 0, 0, .014, .0165), (-.06, 0, 0, .0158, .0185)], "bronce", 18, 2.8); o.volver()
    o.cil((0, .285, BS), .0065, .04, "acero", "y", 16); freno(o, .292, BS, .007, "grafito", .038, 2); soporte_efe(o, "smg")
    o = T.en("smg", "magazine"); cargador(o, .0235, .0335, .185, .026, "grafito", "verde2", "bronce", .0192)
    o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.cil((-.011, -.002, 0), .0034, .016, "grafito", "x", 12, b=.0008); o.cil((-.0205, -.002, 0), .0055, .009, "bronce", "x", 14, b=.0015)
    o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    # -- lanzacohetes al hombro: el visor va a la izquierda del tubo
    o = T.en("launcher"); R, z = .043, .07
    o.cil((0, .09, z), R, .86, "verde", "y", 36, tapas=False, hueco=R - .005); SV = [(-.34, 0, z, R, R), (.52, 0, z, R, R)]
    for y, a, d, m in ((-.33, .034, .006, "bronce"), (-.2, .05, .004, "verde2"), (-.06, .016, .005, "bronce"), (.27, .016, .005, "bronce"), (.36, .05, .004, "verde2"), (.505, .036, .0065, "bronce")): o.cil((0, y, z), R + d, a, m, "y", 36, b=.002, hueco=R - .003)
    o.torno((0, -.34, z), [(R - .006, .0), (R + .003, .0), (R + .02, -.055), (R + .019, -.062), (R + .012, -.062)], "grafito", "y", 32, cerrado=True); o.torno((0, .5, z), [(R + .004, 0), (R + .0135, .03), (R + .0135, .052), (R + .006, .054), (R - .004, .03)], "verde2", "y", 32, cerrado=True)
    nervio(o, SV, [(-.31, 50), (-.2, 10), (-.08, -10), (.04, 20), (.16, 60), (.25, 40)], .0028, e=2.); nervio(o, SV, [(-.31, -10), (-.18, 40), (-.05, 62), (.1, 40), (.25, 4), (.34, 20), (.48, 58)], .0024, e=2.); nervio(o, SV, [(-.3, 24), (-.16, 66), (0, 40), (.12, 4), (.25, 24)], .0013, "savia", 2., .0008)
    cascara(o, [(.09, 0, z, R, R), (.24, 0, z, R, R)], "corteza", 200, 340, .005, 18, 2., "y", .002)
    o.torno((0, .5, z), [(.036, -.05), (.036, .02), (.03, .06), (.014, .1), (.002, .112)], "bronce", "y", 26); o.cil((0, .53, z), .0368, .012, "verde2", "y", 26)
    o.laurel((-R - .0012, .02, z), (0, -1, 0), (0, 0, 1), .017, "laurel", e=.0006, hojas=8); o.laurel((R + .0012, .02, z), (0, 1, 0), (0, 0, 1), .017, "laurel", e=.0006, hojas=8)
    o.caja((0, -.17, z - R - .008), (.05, .11, .02), "goma", b=.007); o.caja((0, .0, z - R + .002), (.03, .1, .02), "verde2", b=.004); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 2.6); o.volver()
    o.mover(mat(None, (LADO, 0, 0))); visor_efe(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "verde2", .003, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024)
    o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)


LADO, LZ = -.078, .128               # visor del lanzacohetes


def pistola_efe(T):
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .014), (.128, b - .014), (.128, b - .024), (.11, b - .031), (.055, b - .031), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0248, "verde", .0028); prisma(o, [(-.052, b - .0135), (.129, b - .0135), (.129, b - .0175), (-.05, b - .0175)], .0262, "bronce", .0008)
    empunadura(o, -.016, b - .014, .32, .113, .0305, "goma", "bronce", "verde"); guardamonte(o, -.004, .054, b - .03, b - .062, "verde2", .012, .0022); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "verde2", .0025)
    for s in (1, -1): o.tubo([(s * .0126, -.034, b - .028), (s * .0128, .0, b - .02), (s * .0128, .05, b - .026), (s * .0126, .11, b - .021)], .0012, "bronce", 6); o.caja((s * .0134, .022, b - .0135), (.003, .024, .0045), "grafito", b=.0008)
    o.caja((0, .09, b - .034), (.017, .05, .008), "grafito", b=.0015); [o.caja((0, .072 + i * .012, b - .0385), (.0185, .006, .003), "grafito", b=.0008) for i in range(4)]; o.cil((0, .1185, b - .034), .0045, .008, "grafito", "y", 12); o.cil((0, .1228, b - .034), .0035, .001, "luz", "y", 12)
    o.cil((0, .06, b), .0068, .15, "acero", "y", 18); o.cil((0, .1352, b), .0046, .001, "negro", "y", 14)
    o = T.en("pistol", "slide"); S = [(-.052, 0, .0, .0118, .0112), (-.05, 0, .0, .013, .0122), (.12, 0, .0, .0131, .0122), (.131, 0, -.0008, .0112, .0104)]; piel(o, S, "verde2", 24, 5., "y")
    [o.caja((s * .0131, -.044 + i * .0052, .0005), (.0016, .0026, .0165), "verde2", b=.0006) for s in (1, -1) for i in range(6)]; [o.caja((s * .0129, .092 + i * .0056, .001), (.0016, .0026, .014), "bronce", b=.0006) for s in (1, -1) for i in range(4)]
    for s in (1, -1): o.tubo([(s * .0133, -.008, -.007), (s * .0134, .02, .004), (s * .0134, .055, .0075), (s * .0133, .086, -.002)], .0011, "bronce", 6); o.tubo([(s * .0134, -.004, .006), (s * .0135, .03, -.004), (s * .0134, .084, -.007)], .0007, "savia", 5)
    casquillo_ventana(o, .0128, .012, .0055, .034, .009, "grafito"); o.caja((0, .118, .0142), (.0032, .008, .0048), "bronce", b=.0008); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "bronce", .001)
    o = T.en("pistol", "magazine"); cargador(o, .0212, .0295, .1, .004, "grafito", "verde2", "bronce", .0192); o = T.en("pistol", "trigger"); gatillo(o, "bronce")


def brazo_efe(T):
    """Mano izquierda: dedos hacia +Y, dorso arriba, pulgar en +X. Las medidas son las de src/weapons/hands.js."""
    o = T.en("brazo", "palma"); w, h, L = .088, .032, .098
    piel(o, [(-.012, 0, 0, .0335, .0138), (.004, 0, 0, .0345, .0142), (.03, .001, 0, .038, .0148), (.062, .0005, .0005, .0425, .0152), (.088, 0, .001, .044, .0142), (.1, 0, .001, .0425, .0118), (.104, 0, .001, .039, .008)], "guante", 26, 3., "y")
    piel(o, [(.006, .024, -.002, .012, .0125), (.03, .03, -.003, .0165, .0142), (.052, .0335, -.003, .0145, .0128), (.066, .034, -.002, .0095, .009)], "guante", 18, 2.5, "y")
    for i in range(4): x = w * (.335 - i * .223); z = .0142 - (.0018 if abs(i - 1.5) > 1 else 0); piel(o, [(.07, x, z, .0068, .0025), (.075, x, z + .0008, .0088, .0052), (.092, x, z + .0006, .0088, .0056), (.1, x, z - .001, .0072, .004)], "verde", 14, 3., "y"); o.tubo([(x, .073, z + .0055), (x, .084, z + .0068), (x, .097, z + .0045)], .0009, "bronce", 5)
    P = [(.016, -.0015, .0148, .012, .0018), (.024, -.0015, .0152, .0245, .0034), (.05, -.0015, .0158, .028, .0036), (.061, -.0015, .0156, .02, .002)]; piel(o, P, "verde2", 18, 3.2, "y"); o.tubo([(-.022, .026, .0178), (-.008, .044, .0196), (.01, .036, .0194), (.021, .05, .0186)], .0008, "savia", 5); [o.tubo([(s * .0235 - .0015, .024, .0172), (s * .0268 - .0015, .05, .0172)], .0012, "bronce", 5) for s in (1, -1)]
    o.caja((0, .05, -.0155), (.066, .06, .005), "goma", b=.002); [o.caja((-.024 + i * .012, .05, -.0184), (.008, .052, .002), "goma", b=.0007) for i in range(5)]
    piel(o, [(-.036, 0, 0, .0375, .0305), (-.03, 0, 0, .0385, .0315), (-.006, 0, 0, .0375, .0265), (.0, 0, 0, .0355, .0185)], "guante", 26, 2.4, "y"); piel(o, [(-.027, 0, 0, .0402, .0332), (-.0245, 0, 0, .0412, .0342), (-.0155, 0, 0, .0405, .0326), (-.013, 0, 0, .0395, .0305)], "goma", 26, 2.4, "y"); o.caja((-.012, -.02, .034), (.017, .013, .004), "bronce", b=.001); piel(o, [(-.056, 0, 0, .004, .004), (-.054, 0, 0, .013, .0115), (-.048, 0, 0, .0225, .02), (-.038, 0, 0, .0305, .0265), (-.028, 0, 0, .0325, .0285)], "tela", 24, 2.1, "y")
    # dedos: medidas del índice; los demás se escalan
    for k, (l, r0, r1) in enumerate(((.045, .0102, .0096), (.028, .0096, .0086), (.022, .0086, .0062))):
        o = T.en("brazo", f"dedo{k}"); piel(o, [(-.002, 0, 0, r0 * .7, r0 * .62), (r0 * .3, 0, 0, r0 * .98, r0 * .87), (l * .45, 0, 0, r0 * .96, r0 * .85), (l - r1 * .5, 0, 0, r1, r1 * .88), (l + (0 if k < 2 else -.001), 0, 0, r1 * (.72 if k < 2 else .5), r1 * .6)], "guante", 16, 2.3, "y")
        if k < 2: q = r0 * .8; piel(o, [(l * .14, 0, q, r0 * .4, .0008), (l * .22, 0, q, r0 * .66, .0026), (l * .66, 0, q * .96, r0 * .62, .0026), (l * .78, 0, q * .93, r0 * .4, .0008)], "verde", 14, 3., "y"); tor(o, (0, l * .93, 0), r1 * .98, .0008, "goma", "y", 16, 5)
        else: o.caja((0, l * .5, -r0 * .72), (r0 * 1.3, l * .62, .0032), "goma", b=.001)
        for s in (1, -1): o.tubo([(s * r0 * .97, l * .14, .001), (s * (r0 + r1) * .485, l * .5, .001), (s * r1 * .98, l * .84, .001)], .0005, "corteza", 4)
    for k, (l, r0, r1) in enumerate(((.05, .0115, .0102), (.032, .0102, .0078))):
        o = T.en("brazo", f"pulgar{k}"); piel(o, [(-.004, 0, 0, r0 * .7, r0 * .62), (r0 * .3, 0, 0, r0, r0 * .88), (l * .5, 0, 0, r0 * .97, r0 * .86), (l - r1 * .5, 0, 0, r1, r1 * .88), (l, 0, 0, r1 * .6, r1 * .52)], "guante", 16, 2.3, "y"); q = r0 * .8
        piel(o, [(l * .16, 0, q, r0 * .4, .0008), (l * .25, 0, q, r0 * .68, .0026), (l * .66, 0, q * .95, r0 * .64, .0024), (l * .78, 0, q * .9, r0 * .4, .0008)], "verde" if not k else "goma", 14, 3., "y")
        if k: o.caja((0, l * .5, -r1 * .74), (r1 * 1.3, l * .6, .003), "goma", b=.001)
    # antebrazo: manga con placa de bioacero
    o = T.en("brazo", "antebrazo"); l = .3; A = [(-.012, 0, 0, .018, .018), (-.002, 0, 0, .033, .032), (.02, 0, 0, .0372, .036), (.06, 0, 0, .0375, .0362), (.11, 0, 0, .0365, .0345), (.18, 0, 0, .0322, .0302), (.24, 0, 0, .0288, .0268), (.284, 0, 0, .027, .0252), (.29, 0, 0, .0295, .0275), (.302, 0, 0, .0285, .0265), (.31, 0, 0, .022, .0205), (.314, 0, 0, .011, .0105)]
    B = []
    for i in range(37): y = -.012 + .3 * i / 36; p = en_piel(A, y, 0); k = (math.sin(i * 1.9) * .5 + math.sin(i * 3.7 + 1) * .5) * .0011; q = en_piel(A, y, 90); B.append((y, 0, 0, p[0] + k, q[2] + k))
    piel(o, B + A[-3:], "tela", 26, 2.2, "y")
    G = [(.07, 0, .001, .036, .035), (.09, 0, .001, .0382, .0368), (.15, 0, .001, .0362, .0342), (.22, 0, .001, .0322, .03), (.262, 0, .001, .029, .027)]; cascara(o, G, "verde", 18, 162, .0036, 22, 2.2, "y", .0018); cascara(o, [(.15, 0, .001, .0362, .0342), (.185, 0, .001, .0344, .0322)], "verde2", 26, 154, .0058, 20, 2.2, "y", .002)
    for g in (18, 162): o.tubo([en_piel(G, y, g, .003, 2.2) for y in (.072, .1, .15, .2, .26)], .0017, "bronce", 6)
    nervio(o, G, [(.075, 30), (.12, 62), (.17, 74), (.21, 50), (.258, 40)], .0015, "bronce", 2.2, .0036); nervio(o, G, [(.076, 58), (.12, 38), (.2, 72), (.256, 66)], .00085, "savia", 2.2, .0038)
    o.laurel((0, .118, .0394), (-1, 0, 0), (0, -1, 0), .0085, "laurel", e=.0005, hojas=7)
    for y in (.098, .236): cascara(o, [(y - .006, 0, 0, *[k + .0012 for k in (en_piel(A, y, 0)[0], en_piel(A, y, 90)[2])]), (y + .006, 0, 0, *[k + .0012 for k in (en_piel(A, y, 0)[0], en_piel(A, y, 90)[2])])], "goma", 160, 380, .0016, 24, 2.2, "y", .0006)
    o = T.en("brazo", "codo"); l = .33; C = [(-.01, 0, 0, .02, .02), (0, 0, 0, .042, .04), (.03, 0, 0, .0475, .045), (.12, 0, 0, .046, .044), (.22, 0, 0, .042, .04), (.3, 0, 0, .0375, .0365), (.33, 0, 0, .0365, .035), (.348, 0, 0, .025, .025)]; piel(o, C, "tela", 26, 2.2, "y"); cascara(o, [(.262, 0, 0, .0398, .0382), (.3, 0, 0, .0395, .038), (.338, 0, 0, .038, .0365)], "verde", 30, 150, .004, 16, 2.2, "y", .002)


# == ASC ====================================================================================================
def ojo(o, c, r, prof=.012, eje="y", m="grafito", brillo="ojo"):
    o.torno(c, [(r * 1.2, -prof), (r * 1.32, -prof * .1), (r * 1.2, prof * .25), (r, prof * .2), (r * .95, -prof * .2)], m, eje, 6, tapas=False, fase=0.); o.torno(c, [(r * 1.02, -prof * .1), (r * .8, prof * .06), (r * .4, prof * .2), (r * .05, prof * .26)], "vidrio", eje, 18, tapas=False); x, y, z = c
    d = {"y": (0, prof * .27, 0), "x": (prof * .27, 0, 0)}[eje]; o.torno((x + d[0], y + d[1], z + d[2]), [(r * .42, -prof * .1), (r * .3, prof * .02), (r * .02, prof * .05)], brillo, eje, 14, tapas=False)


def manguera(o, pts, r=.0036, m="junta", aros="carmesi"):
    P = V(pts, float); t = np.linspace(0, len(P) - 1, (len(P) - 1) * 7 + 1); q = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    o.tubo(q, r, m, 10)
    for i in (2, len(q) - 3): o.tubo([q[i - 1], q[i + 1]], r * 1.45, "grafito", 10)
    if aros: k = len(q) // 2; o.tubo([q[k - 1], q[k + 1]], r * 1.3, aros, 10)


def triangulos(o, x, y, z, a, n, m="negro", paso=None):
    """Calado en triángulos alternados sobre el costado."""
    paso = paso or a * .75
    for i in range(n):
        s = 1 if i % 2 else -1; Y = y + i * paso; T = [(Y - a * .5, z - s * a * .4), (Y + a * .5, z - s * a * .4), (Y, z + s * a * .4)]
        for k in (1, -1): prisma(o, T, .0016, m, .0003, k * x)


def visor_asc(o, zc, yc, zr):
    S = [(yc - .02, zc, .0192, .0192, .29), (yc + .006, zc, .0202, .0202, .29), (yc + .021, zc, .0232, .0232, .29)]; v = []
    for s, d in ((S, .0), (S, .0032)):
        for y, z, a, b, c in s:
            a += d; b += d; k = c * 2 * a; v += [(X, y, z + Z) for X, Z in ((a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b))]
    q = lambda l, r, i: (l * 3 + r) * 8 + i % 8; f = [c for i in range(8) for r in range(2) for c in ((q(1, r, i), q(1, r, i + 1), q(1, r + 1, i + 1), q(1, r + 1, i)), (q(0, r, i), q(0, r + 1, i), q(0, r + 1, i + 1), q(0, r, i + 1)))]
    for i in range(8): f += [(q(0, 0, i), q(0, 0, i + 1), q(1, 0, i + 1), q(1, 0, i)), (q(1, 2, i), q(1, 2, i + 1), q(0, 2, i + 1), q(0, 2, i))]
    cerrar(o, v, f, "hueso")
    prisma(o, [(yc - .026, zr - .004), (yc + .03, zr - .004), (yc + .03, zr + .003), (yc + .02, zc - .018), (yc - .014, zc - .018), (yc - .026, zr + .003)], .024, "carmesi", .0016); triangulos(o, .0121, yc - .006, (zr + zc - .018) / 2, .008, 2, paso=.012)
    ojo(o, (.0285, yc + .02, zc - .006), .0055, .012); o.caja((.026, yc + .004, zc - .006), (.012, .026, .014), "hueso2", b=.002)


def culata_asc(o, z=.07, larga=0.):
    """Mangueras y bastidor que terminan en una placa pesada."""
    y1 = -.225 - larga; marco(o, [(-.055, z + .02), (-.055, z - .012), (-.1, z - .034), (y1 + .01, z - .05), (y1, z - .044), (y1, z - .018), (-.13, z - .002), (-.1, z + .018)], .0085, .017, "carmesi", .0016)
    manguera(o, [(.011, -.05, z + .012), (.013, -.11, z + .02), (.012, -.17, z + .004), (.011, y1 + .004, z + .008)], .0044); manguera(o, [(-.011, -.05, z + .012), (-.013, -.11, z + .02), (-.012, -.17, z + .004), (-.011, y1 + .004, z + .008)], .0044); manguera(o, [(0, -.05, z + .004), (0, -.13, z + .006), (0, y1 + .004, z - .008)], .0052, aros=None)
    octo(o, [(y1 - .02, z - .014, .0185, .05), (y1 - .016, z - .014, .021, .0525), (y1 + .004, z - .014, .021, .052), (y1 + .01, z - .014, .017, .047)], "grafito", .28); octo(o, [(y1 - .026, z - .014, .0155, .046), (y1 - .018, z - .014, .0178, .049)], "goma", .28); [octo(o, [(y1 - .008, z - .014 + k, .0222, .0135), (y1 + .013, z - .014 + k, .0205, .012)], "hueso", .25) for k in (.034, -.034)]; [o.caja((s * .0212, y1 - .004, z - .014), (.0015, .009, .02), "brasa") for s in (1, -1)]
    octo(o, [(-.075, z + .031, .0095, .006), (-.085, z + .032, .0125, .0085), (-.165, z + .029, .0125, .0085), (-.172, z + .028, .0095, .006)], "hueso", .3); [o.cil((s * .0, -.12 + k, z + .02), .004, .016, "grafito", "z", 10) for s in (1,) for k in (-.03, .03)]


def ASC():
    T = Taller("ASC"); o = T.en("rifle", tambien=FUS, juego="_chasis")
    octo(o, [(-.062, .074, .015, .017), (-.052, .0745, .0205, .0225), (.064, .0745, .0212, .0232), (.07, .0745, .0212, .0232)], "hueso", .3); octo(o, [(.072, .0745, .02, .0215), (.076, .0745, .0228, .025), (.132, .0745, .0236, .0258), (.146, .0745, .0228, .025)], "hueso", .3); octo(o, [(.066, .0745, .0205, .0222), (.078, .0745, .0205, .0222)], "negro", .3, tapas=False)
    prisma(o, [(-.056, .064), (.142, .064), (.142, .05), (.104, .045), (.1, .012), (.02, .0085), (.018, .034), (-.034, .034), (-.052, .046)], .0285, "carmesi", .002); octo(o, [(.024, .031, .0162, .0135), (.03, .031, .0178, .0165), (.09, .0325, .0178, .0165), (.096, .0325, .0162, .0135)], "hueso", .25); prisma(o, [(.0195, .0125), (.102, .016), (.1012, .006), (.0205, .0035)], .035, "grafito", .0015)
    triangulos(o, .0142, .112, .0565, .0115, 3, paso=.0095); triangulos(o, .0144, -.04, .053, .0125, 5, paso=.0112); [o.caja((s * .0212, .012, .0745), (.0012, .05, .0032), "brasa") for s in (-1,)]; [prisma(o, [(-.046, .083), (-.026, .083), (-.036, .066), (-.046, .066)], .0016, "carmesi", .0003, s * .0207) for s in (1, -1)]
    riel(o, -.052, .144, RIEL); prisma(o, [(-.05, .092), (.144, .092), (.144, .0995), (-.05, .0995)], .0165, "carmesi", .0012); guardamonte(o, -.012, .03, .034, .008, "carmesi", .0105); empunadura(o, -.015, .035, .38, .108, .031, "goma", "carmesi", "hueso2")
    casquillo_ventana(o, .0208, .028, .081, .092, .0135, "grafito"); tornillos(o, [(-.046, .056), (.1, .0555), (.012, .046)], .0145, "acero", .003); o.caja((-.0168, .02, .046), (.005, .013, .012), "grafito", b=.001)
    o = T.en("rifle"); octo(o, [(.149, .0745, .0215, .023), (.153, .0745, .0238, .026), (.27, .0745, .0242, .0262), (.276, .0745, .0225, .0245)], "hueso", .3); octo(o, [(.28, .0745, .0225, .0245), (.286, .0745, .024, .026), (.425, .0748, .0225, .0238), (.43, .0748, .021, .022)], "hueso", .3); octo(o, [(.14, .0745, .0212, .023), (.43, .0745, .0205, .0218)], "grafito", .3)
    triangulos(o, .0238, .3, .078, .016, 3, paso=.013); [o.caja((s * .0232, .385, .074), (.002, .06, .0042), "negro", b=.0005) for s in (1, -1)]; [o.caja((s * .0243, .21, .069), (.0014, .08, .0028), "carmesi") for s in (1, -1)]
    prisma(o, [(.15, .05), (.37, .053), (.36, .046), (.3, .0435), (.17, .0425)], .021, "carmesi", .0015); octo(o, [(.43, .075, .0165, .0175), (.434, .075, .0185, .0195), (.468, .075, .0175, .0185), (.476, .075, .014, .0145)], "grafito", .29); o.cil((0, .4765, .075), .0095, .003, "acero", "y", 18, hueco=.006); o.cil((0, .4765, .075), .006, .001, "negro", "y", 16); octo(o, [(.438, .075, .0192, .0202), (.446, .075, .0192, .0202)], "carmesi", .29)
    riel(o, .15, .34, RIEL); prisma(o, [(.15, .0955), (.36, .0955), (.35, .0995), (.15, .0995)], .0165, "carmesi", .001)
    for i in range(3): y = .2 + i * .034; octo(o, [(y - .014, .1115, .0085, .0075), (y - .01, .112, .0112, .0095), (y + .006, .112, .0112, .0095)], "hueso", .3); ojo(o, (0, y + .009, .112), .0062, .008)
    culata_asc(o); visor_asc(o, *VISOR["rifle"], RIEL)
    # -- ametralladora: tres caños que giran, tambor
    o = T.en("lmg"); octo(o, [(.149, .073, .0225, .0245), (.154, .072, .0255, .028), (.27, .072, .0262, .0285), (.28, .073, .0245, .026)], "hueso", .3); [o.caja((s * .0262, .21, .068), (.0014, .07, .0032), "brasa") for s in (1, -1)]; octo(o, [(.268, .072, .0272, .0296), (.281, .072, .0272, .0294)], "carmesi", .3)
    for k in range(3): a = math.pi / 2 + 2 * math.pi * k / 3; c, s = .0125 * math.cos(a), .0125 * math.sin(a); o.cil((c, .39, .074 + s), .0066, .24, "acero", "y", 14); o.cil((c, .505, .074 + s), .0085, .022, "grafito", "y", 14, b=.001, hueco=.0045); o.cil((c, .514, .074 + s), .0045, .001, "negro", "y", 12)
    for y, r, m in ((.292, .026, "grafito"), (.36, .0232, "carmesi"), (.43, .0232, "grafito"), (.484, .0238, "carmesi")): o.cil((0, y, .074), r, .014, m, "y", 28, b=.002)
    riel(o, .15, .262, RIEL); prisma(o, [(.15, .096), (.27, .096), (.27, .0995), (.15, .0995)], .0165, "carmesi", .001); prisma(o, [(.2, .046), (.285, .046), (.31, .038), (.31, .03), (.2, .036)], .03, "carmesi", .002)
    for s in (1, -1): o.tubo([(s * .015, .3, .035), (s * .019, .18, .03)], .0045, "grafito", 8); o.caja((s * .019, .176, .029), (.012, .02, .013), "goma", b=.002)
    manguera(o, [(-.02, .1, .05), (-.034, .16, .046), (-.03, .24, .05), (-.022, .28, .062)], .0042); manguera(o, [(-.02, .1, .058), (-.036, .17, .056), (-.03, .25, .06), (-.02, .28, .07)], .0034)
    o.tubo([(-.02, .16, .1), (-.036, .165, .128), (-.036, .24, .128), (-.02, .246, .1)], .0045, "grafito", 8); o.caja((-.036, .202, .128), (.0125, .06, .013), "goma", b=.003); culata_asc(o); soporte_asc(o, "lmg")
    cinta(o)
    o = T.en("lmg", "magazine"); o.torno((0, 0, -.1), [(.0, -.037), (.04, -.037), (.0575, -.025), (.0575, .025), (.04, .037), (.0, .037)], "hueso", "x", 8, tapas=False); o.torno((0, 0, -.1), [(.056, -.006), (.0595, -.0055), (.0595, .0055), (.056, .006)], "carmesi", "x", 8, tapas=False)
    for s in (1, -1): o.torno((s * .037, 0, -.1), [(.03, 0), (.03, s * .0022), (.026, s * .003), (.024, s * .001)], "grafito", "x", 8); o.torno((s * .0375, 0, -.1), [(.018, 0), (.018, s * .0018), (.012, s * .0022)], "brasa", "x", 8)
    octo(o, [(-.032, -.028, .0125, .029), (.032, -.028, .0125, .029)], "grafito", .15)
    # -- tirador: acelerador de dos rieles con núcleo encendido
    o = T.en("sniper"); octo(o, [(.149, .0745, .0215, .023), (.153, .0745, .0238, .026), (.29, .0745, .024, .026), (.31, .0745, .0205, .0215)], "hueso", .3); [o.caja((s * .0241, .23, .07), (.0014, .09, .003), "carmesi") for s in (1, -1)]; triangulos(o, .0238, .175, .082, .012, 4, paso=.0105)
    for s in (1, -1): prisma(o, [(.29, .061), (.74, .064), (.75, .069), (.75, .081), (.74, .086), (.29, .089)], .0085, "grafito", .0015, s * .0115); [prisma(o, [(.325 + i * .06, .0595), (.36 + i * .06, .0595), (.366 + i * .06, .0905), (.331 + i * .06, .0905)], .006, "hueso", .0016, s * .0165) for i in range(7)]
    o.caja((0, .52, .075), (.0075, .44, .009), "brasa", b=.001); octo(o, [(.735, .075, .0185, .0175), (.742, .075, .0215, .0205), (.768, .075, .0205, .0195), (.775, .075, .016, .015)], "grafito", .29); octo(o, [(.746, .075, .0222, .0212), (.754, .075, .0222, .0212)], "carmesi", .29); o.cil((0, .7755, .075), .0075, .001, "brasa", "y", 16)
    for s in (1, -1): manguera(o, [(s * .02, .16, .05), (s * .027, .24, .046), (s * .024, .34, .054), (s * .017, .42, .06)], .0036)
    riel(o, .15, .27, RIEL); prisma(o, [(.15, .096), (.28, .096), (.28, .0995), (.15, .0995)], .0165, "carmesi", .001); zc, yc = VISOR["rifle"]
    octo(o, [(yc + .012, zc, .0185, .0185, .29), (yc + .016, zc, .0215, .0215, .29), (yc + .07, zc, .0215, .0215, .29), (yc + .08, zc, .0185, .0185, .29)], "hueso", tapas=False); octo(o, [(yc + .074, zc, .017, .017, .29), (yc + .14, zc, .017, .017, .29)], "grafito", tapas=False); octo(o, [(yc + .13, zc, .0195, .0195, .29), (yc + .15, zc, .0275, .0275, .29), (yc + .215, zc, .0275, .0275, .29), (yc + .222, zc, .025, .025, .29)], "hueso"); ojo(o, (0, yc + .224, zc), .02, .012); octo(o, [(yc + .16, zc, .0282, .0282, .29), (yc + .168, zc, .0282, .0282, .29)], "carmesi")
    for y in (.03, .11): prisma(o, [(yc + y - .009, RIEL - .004), (yc + y + .009, RIEL - .004), (yc + y + .006, zc - .012), (yc + y - .006, zc - .012)], .024, "carmesi", .0015)
    octo(o, [(yc + .03, zc + .024, .008, .006), (yc + .056, zc + .024, .008, .006)], "grafito"); culata_asc(o); octo(o, [(-.08, .116, .011, .006), (-.09, .117, .014, .0085), (-.17, .116, .014, .0085), (-.18, .115, .011, .006)], "goma", .3)
    # móviles
    o = T.en("rifle", "magazine", ("sniper",)); cargador_asc(o, .0255, .0655, .19, .02); o = T.en("rifle", "charging", FUS); prisma(o, [(-.036, -.004), (.02, -.003), (.02, .003), (-.036, .0045)], .014, "grafito", .001); [prisma(o, [(-.041, -.005), (-.028, -.0045), (-.03, .0045), (-.039, .005)], .0165, "carmesi", .0012, s * .0148) for s in (1, -1)]
    o = T.en("rifle", "bolt", FUS); o.cil((0, .046, 0), .0125, .09, "acero", "y", 18, b=.0015); o.caja((.0175, .062, .006), (.007, .05, .0095), "acero", b=.0012); o.caja((.027, .05, .006), (.014, .007, .007), "grafito", b=.001); o.caja((.0345, .05, .006), (.006, .012, .011), "carmesi", b=.0015)
    o = T.en("rifle", "trigger", FUS + ("smg", "launcher")); gatillo(o, "acero"); o = T.en("rifle", "selector", FUS + ("smg", "launcher")); selector(o, "carmesi", "grafito")
    subfusil_asc(T); pistola_asc(T); brazo_asc(T)
    return o


def cargador_asc(o, w, d, L, curva, bala=.0446):
    S = [(-L * i / 6, curva * (i / 6) ** 2) for i in range(7)]; v = []
    for z, y in S: a, b, k = w / 2, d / 2, .006; v += [(X, y + Y, z) for X, Y in ((a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b))]
    f = [(r * 8 + i, r * 8 + (i + 1) % 8, (r + 1) * 8 + (i + 1) % 8, (r + 1) * 8 + i) for r in range(6) for i in range(8)] + [tuple(range(7, -1, -1)), tuple(48 + i for i in range(8))]; cerrar(o, v, f, "hueso2")
    for i in range(1, 6): z, y = S[i]; [o.caja((s * w * .5, y, z), (.0028, d * .66, L * .06), "hueso", b=.001) for s in (1, -1)]
    z, y = S[-1]; o.caja((0, y, z - .004), (w * 1.16, d * 1.06, .014), "carmesi", b=.003); [o.caja((s * w * .5, S[3][1] - d * .4, S[3][0]), (.003, .004, L * .5), "brasa") for s in (1, -1)]; [(o.mover(mat(None, (s * .003, 0, .002 - i * .004))), cartucho(o, -bala * .62, bala, .0046), o.volver()) for i, s in enumerate((1, -1))]


def subfusil_asc(T):
    o = T.en("smg", tambien=("launcher",), juego="_chasis"); octo(o, [(-.064, .067, .0135, .0145), (-.055, .067, .018, .019), (.104, .068, .0186, .0196), (.112, .068, .0165, .0175)], "hueso", .3)
    prisma(o, [(-.054, .06), (.104, .06), (.1, .044), (.08, .04), (.078, .01), (.033, .006), (.031, .031), (-.03, .032), (-.048, .042)], .0262, "carmesi", .002); octo(o, [(.034, .026, .0148, .0115), (.039, .026, .0165, .014), (.071, .0265, .0165, .014), (.076, .0265, .0148, .0115)], "hueso", .25); prisma(o, [(.032, .0105), (.08, .0128), (.0798, .0055), (.0328, .0035)], .033, "grafito", .0014); triangulos(o, .0132, -.032, .05, .0115, 5, paso=.0105)
    guardamonte(o, -.014, .026, .032, .005, "carmesi", .0105); empunadura(o, -.018, .033, .36, .102, .03, "goma", "carmesi", "hueso2"); casquillo_ventana(o, .0178, .042, .072, .05, .0115, "grafito"); o.caja((-.0188, .02, .071), (.0014, .05, .003), "brasa"); tornillos(o, [(-.036, .05), (.09, .05)], .0132, "acero")
    z = .062; marco(o, [(-.054, z + .016), (-.054, z - .01), (-.12, z - .03), (-.2, z - .042), (-.2, z - .016), (-.12, z + .002), (-.08, z + .016)], .0065, .014, "carmesi", .0014); [manguera(o, [(s * .009, -.05, z + .008), (s * .0105, -.11, z + .012), (s * .009, -.198, z + .002)], .0036) for s in (1, -1)]; octo(o, [(-.222, z - .014, .0135, .036), (-.217, z - .014, .0165, .039), (-.202, z - .014, .0165, .0385), (-.196, z - .014, .013, .034)], "grafito", .28); octo(o, [(-.214, z + .012, .0176, .0105), (-.193, z + .012, .016, .009)], "hueso", .25); octo(o, [(-.214, z - .04, .0176, .0105), (-.193, z - .04, .016, .009)], "hueso", .25)
    o = T.en("smg"); riel(o, -.056, .24, RS); prisma(o, [(-.056, .083), (.25, .083), (.24, .0885), (-.056, .0885)], .0155, "carmesi", .001); octo(o, [(.115, .068, .017, .018), (.119, .068, .0196, .0206), (.235, .068, .0192, .02), (.25, .068, .015, .0155)], "hueso", .3); octo(o, [(.104, .068, .0168, .0176), (.122, .068, .0168, .0176)], "negro", .3, tapas=False); triangulos(o, .0194, .14, .072, .012, 4, paso=.0105); [o.caja((s * .0194, .205, .068), (.0016, .035, .0034), "negro") for s in (1, -1)]
    prisma(o, [(.12, .05), (.24, .053), (.225, .046), (.13, .0445)], .018, "carmesi", .0014); o.mover(mat(rot("x", -11.5), (0, .208, .048))); piel(o, [(-.06, 0, 0, .0138, .0165), (-.03, 0, 0, .0132, .0155), (0, 0, 0, .0138, .0165)], "goma", 18, 3.); o.caja((0, 0, -.062), (.03, .036, .011), "carmesi", b=.003); o.volver()
    octo(o, [(.246, .068, .0128, .0132), (.25, .068, .0148, .0152), (.306, .068, .0142, .0146), (.312, .068, .0115, .0118)], "grafito", .29); octo(o, [(.262, .068, .0154, .0158), (.27, .068, .0154, .0158)], "carmesi", .29); o.cil((0, .3126, .068), .0062, .001, "negro", "y", 14); soporte_asc(o, "smg")
    o = T.en("smg", "magazine"); cargador_asc(o, .0235, .0335, .175, .02, .0192); o = T.en("smg", "charging"); o.cil((0, 0, 0), .0042, .03, "grafito", "y", 12, b=.001); o.caja((-.011, -.002, 0), (.016, .007, .007), "grafito", b=.001); o.caja((-.0205, -.002, 0), (.008, .013, .011), "carmesi", b=.0015); o = T.en("smg", "bolt", ("launcher",)); o.cil((0, .03, 0), .0105, .06, "acero", "y", 16, b=.001); o.caja((.0148, .038, .004), (.006, .036, .008), "acero", b=.001)
    o = T.en("launcher"); R, z = .043, .07; hexa(o, z, [(-.3, R - .002), (-.296, R + .002), (-.09, R + .002), (-.086, R - .002)], "hueso"); hexa(o, z, [(-.078, R - .002), (-.074, R + .002), (.2, R + .002), (.204, R - .002)], "hueso"); hexa(o, z, [(.212, R - .002), (.216, R + .002), (.47, R + .002), (.474, R - .002)], "hueso"); hexa(o, z, [(-.33, R - .004), (.5, R - .004)], "grafito")
    for y, a, d, m in ((-.32, .03, .006, "grafito"), (-.082, .012, .004, "carmesi"), (.208, .012, .004, "carmesi"), (.49, .034, .0065, "grafito"), (.45, .012, .0055, "carmesi")): hexa(o, z, [(y - a / 2, R + d - .002), (y - a / 2 + .002, R + d), (y + a / 2 - .002, R + d), (y + a / 2, R + d - .002)], m)
    o.torno((0, -.335, z), [(R - .008, .0), (R + .004, .0), (R + .02, -.05), (R + .019, -.058), (R + .01, -.058)], "grafito", "y", 6, cerrado=True, fase=0.); o.cil((0, -.34, z), R - .006, .002, "brasa", "y", 6); o.torno((0, .5, z), [(.036, -.03), (.036, .012), (.03, .05), (.014, .09), (.002, .1)], "carmesi", "y", 26); o.cil((0, .516, z), .0366, .008, "hueso", "y", 26)
    for i in range(4): [o.caja((s * R * .955, .25 + i * .03, z), (.004, .014, .02), "negro", b=.001) for s in (1, -1)]
    [o.caja((s * R * .96, .06, z + .001), (.0032, .13, .005), "brasa") for s in (-1,)]; o.caja((0, -.17, z - R - .006), (.05, .11, .022), "goma", b=.006); o.caja((0, .0, z - R + .004), (.03, .1, .02), "carmesi", b=.003); o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 3.); o.volver(); manguera(o, [(.03, -.28, z - .03), (.05, -.2, z - .045), (.045, -.06, z - .046), (.02, .0, z - .04)], .005)
    o.mover(mat(None, (LADO, 0, 0))); visor_asc(o, LZ, VISOR["smg"][1], LZ - .031); o.volver(); prisma(o, [(-.02, z + .006), (.04, z + .006), (.036, LZ - .028), (-.014, LZ - .028)], .018, "carmesi", .002, LADO + .004); prisma(o, [(-.014, z + .002), (.034, z + .002), (.03, z + .011), (-.01, z + .011)], .034, "goma", .003, LADO + .024); o = T.en("launcher", "magazine"); o.caja((0, 0, -.02), (.018, .03, .02), "grafito", b=.002)


def hexa(o, z, P, m):
    """Tubo hexagonal de cara plana arriba: (y, apotema)."""
    o.torno((0, 0, z), [(r / math.cos(math.pi / 6), y) for y, r in P], m, "y", 6, fase=.5)


def pistola_asc(T):
    o = T.en("pistol"); b = .036; prisma(o, [(-.05, b - .013), (.128, b - .013), (.128, b - .022), (.116, b - .032), (.056, b - .032), (.045, b - .04), (.0, b - .04), (-.036, b - .03), (-.052, b - .018)], .0242, "carmesi", .0018); octo(o, [(.05, b - .0225, .0115, .0068), (.055, b - .0225, .0135, .0085), (.118, b - .0225, .0132, .0085), (.123, b - .0225, .0112, .0068)], "hueso", .28)
    empunadura(o, -.016, b - .014, .32, .113, .0305, "goma", "carmesi", "hueso2"); guardamonte(o, -.004, .054, b - .031, b - .062, "carmesi", .0105, .002); prisma(o, [(-.036, b - .012), (-.062, b - .012), (-.056, b - .022), (-.036, b - .03)], .02, "grafito", .002); triangulos(o, .0122, .008, b - .0265, .0095, 3, paso=.009); ojo(o, (0, .124, b - .024), .0058, .008); o.cil((0, .06, b), .0068, .14, "acero", "y", 18)
    o = T.en("pistol", "slide"); octo(o, [(-.052, 0, .0112, .0105), (-.048, 0, .013, .0122), (.05, 0, .013, .0122), (.054, 0, .0116, .0108)], "hueso", .24); octo(o, [(.057, 0, .0116, .0108), (.061, 0, .0131, .0122), (.124, 0, .0131, .0122), (.131, 0, .0108, .01)], "hueso", .24); octo(o, [(.05, 0, .0118, .011), (.062, 0, .0118, .011)], "carmesi", .24, tapas=False)
    [o.caja((s * .013, -.042 + i * .0056, 0), (.002, .0028, .015), "grafito", b=.0006) for s in (1, -1) for i in range(5)]; triangulos(o, .0129, .078, .001, .0105, 4, paso=.0092); o.caja((-.013, .012, -.002), (.0014, .034, .0024), "brasa"); casquillo_ventana(o, .0126, .012, .0055, .034, .009, "grafito"); o.cil((0, .1315, 0), .0072, .002, "grafito", "y", 16); o.cil((0, .1328, 0), .0046, .001, "negro", "y", 14); prisma(o, [(-.0405, .0115), (.0125, .0115), (.009, .0145), (-.036, .0145)], .0256, "carmesi", .001); o.caja((0, .118, .0142), (.0034, .009, .005), "carmesi", b=.0008)
    o = T.en("pistol", "magazine"); cargador_asc(o, .0212, .0295, .098, .003, .0192); o = T.en("pistol", "trigger"); gatillo(o, "acero")


def brazo_asc(T):
    o = T.en("brazo", "palma"); w = .088
    octo(o, [(.0, -.002, .028, .0095), (.008, -.002, .0345, .0125), (.06, -.001, .041, .013), (.094, -.001, .0425, .0118), (.101, -.001, .039, .0085)], "junta", .3); octo(o, [(.012, .0118, .022, .0035), (.018, .0125, .0285, .0062), (.058, .0135, .034, .0062), (.066, .013, .029, .0038)], "hueso", .32); prisma(o, [(.064, .0095), (.073, .0095), (.071, .0165), (.066, .0165)], .07, "carmesi", .0015)
    for i in range(4): x = w * (.335 - i * .223); z = .0125 - (.0016 if abs(i - 1.5) > 1 else 0); o.cil((x, .095, z - .012), .0098, .0165, "grafito", "x", 16, b=.0015); o.mover(mat(None, (x, 0, 0))); octo(o, [(.075, z, .0062, .003), (.079, z + .001, .0084, .005), (.094, z + .0005, .0084, .0048), (.101, z - .002, .0066, .003)], "hueso", .3); o.volver(); o.tubo([(x, .02 + abs(i - 1.5) * .004, .0195), (x, .072, .0185)], .0016, "acero", 8)
    ojo_p = (0, .04, .0198); o.torno(ojo_p, [(.0095, -.002), (.0105, .0005), (.0088, .0016), (.0074, .0006)], "grafito", "z", 18); o.torno(ojo_p, [(.0075, .0006), (.004, .0014), (.0004, .0016)], "ojo", "z", 16, tapas=False)
    o.mover(mat(None, (.028, 0, 0))); octo(o, [(.008, -.004, .0105, .009), (.016, -.004, .0145, .012), (.05, -.004, .0145, .0122), (.06, -.004, .0105, .009)], "grafito", .3); o.volver()
    o.caja((-.004, .05, -.0145), (.064, .06, .005), "goma", b=.002); [o.caja((-.028 + i * .012, .05, -.0174), (.008, .052, .002), "goma", b=.0007) for i in range(5)]
    o.torno((0, -.02, 0), [(.0235 * math.cos(math.radians(a)), .0235 * math.sin(math.radians(a))) for a in range(-85, 41, 14)], "grafito", "y", 24); tor(o, (0, -.02, 0), .0238, .0018, "acero", "y", 28, 6); o.cil((0, .0, 0), .0245, .016, "junta", "y", 24, b=.002); tor(o, (0, -.006, 0), .0245, .0022, "carmesi", "y", 24, 6); [o.tubo([(.021 * math.cos(a), -.03, .018 * math.sin(a)), (.026 * math.cos(a), .012, .0125 * math.sin(a))], .0024, "acero", 8) for a in (.5, 2.64, 3.6, 5.8)]
    for k, (l, r0, r1) in enumerate(((.045, .0102, .0096), (.028, .0096, .0086), (.022, .0086, .0062))):
        o = T.en("brazo", f"dedo{k}"); o.cil((0, 0, 0), r0 * .86, r0 * 1.7, "grafito", "x", 16, b=.0012); o.cil((0, 0, 0), r0 * .4, r0 * 1.96, "acero", "x", 10)
        octo(o, [(r0 * .3, -.0005, r0 * .6, r0 * .55), (r0 * .8, -.0005, r0 * .7, r0 * .68), (l * .7, -.0005, r1 * .7, r1 * .68), (l - r1 * .4, 0, r1 * .56, r1 * .55)], "junta", .3); q = r0 * .42
        if k < 2: octo(o, [(l * .2, q, r0 * .7, r0 * .34), (l * .3, q + .0008, r0 * .92, r0 * .46), (l * .66, q + .0004, r1 * .94, r1 * .46), (l * .77, q - .0004, r1 * .7, r1 * .3)], "hueso", .3); o.caja((0, l * .86, 0), (r1 * 1.5, l * .05, r1 * 1.45), "carmesi", b=.0006) if not k else None; [o.tubo([(s * r0 * .74, l * .2, -r0 * .3), (s * r1 * .74, l * .84, -r1 * .3)], .001, "acero", 6) for s in (1, -1)]
        else: octo(o, [(l * .2, .0004, r0 * .8, r0 * .7), (l * .45, .0002, r0 * .84, r0 * .72), (l * .85, 0, r1 * .92, r1 * .8), (l, -.0004, r1 * .55, r1 * .5)], "grafito", .32); o.caja((0, l * .56, -r0 * .7), (r0 * 1.25, l * .6, .003), "goma", b=.001)
    for k, (l, r0, r1) in enumerate(((.05, .0115, .0102), (.032, .0102, .0078))):
        o = T.en("brazo", f"pulgar{k}"); o.cil((0, 0, 0), r0 * .86, r0 * 1.7, "grafito", "x", 16, b=.0012); octo(o, [(r0 * .3, 0, r0 * .6, r0 * .56), (r0 * .8, 0, r0 * .74, r0 * .7), (l * .72, 0, r1 * .74, r1 * .7), (l - r1 * .2, 0, r1 * .55, r1 * .5)], "junta" if not k else "grafito", .3); q = r0 * .42; octo(o, [(l * .22, q, r0 * .7, r0 * .34), (l * .32, q + .0008, r0 * .92, r0 * .46), (l * .66, q + .0004, r1 * .94, r1 * .46), (l * .78, q - .0004, r1 * .7, r1 * .3)], "hueso", .3)
        if k: o.caja((0, l * .55, -r1 * .74), (r1 * 1.3, l * .6, .003), "goma", b=.001)
    o = T.en("brazo", "antebrazo"); o.cil((0, .14, 0), .0165, .28, "junta", "y", 18); o.cil((0, .0, 0), .03, .052, "grafito", "x", 26, b=.004); o.cil((0, .0, 0), .015, .06, "acero", "x", 18, b=.002); o.cil((0, .282, 0), .023, .022, "grafito", "y", 24, b=.003)
    octo(o, [(.03, .0, .025, .025), (.038, .0, .034, .0335), (.105, .0, .0365, .0355), (.13, .0, .035, .034), (.136, .0, .029, .029)], "hueso", .3); octo(o, [(.146, .0, .027, .027), (.152, .0, .0325, .0315), (.24, .0, .0285, .0275), (.262, .0, .0245, .0235)], "hueso", .3); octo(o, [(.134, .0, .0285, .028), (.148, .0, .0285, .028)], "carmesi", .3, tapas=False); octo(o, [(.224, 0, .0302, .0292), (.238, 0, .0296, .0286)], "carmesi", .3)
    prisma(o, [(.05, .035), (.12, .0355), (.112, .0405), (.06, .04)], .026, "hueso2", .002); [o.caja((-.006 + i * .006, .086, .0408), (.003, .034, .0014), "brasa") for i in range(3)]; triangulos(o, .0352, .06, .004, .016, 3, paso=.0145); [o.caja((s * .0312, .19, .002), (.002, .04, .0046), "negro", b=.0005) for s in (1, -1)]; [o.tubo([(s * .02, .24, -.024), (s * .018, .29, -.018)], .0032, "acero", 8) for s in (1, -1)]
    manguera(o, [(.022, .02, -.03), (.03, .07, -.036), (.026, .15, -.034), (.016, .27, -.022)], .0042); manguera(o, [(-.022, .02, -.03), (-.03, .07, -.036), (-.026, .15, -.034), (-.016, .27, -.022)], .0042)
    o = T.en("brazo", "codo"); o.cil((0, .16, 0), .02, .32, "junta", "y", 18); octo(o, [(.0, .0, .034, .034), (.012, .0, .043, .042), (.13, .0, .043, .042), (.15, .0, .037, .036)], "hueso", .3); octo(o, [(.16, .0, .035, .034), (.168, .0, .0405, .0395), (.27, .0, .037, .036), (.285, .0, .03, .029)], "hueso", .3); octo(o, [(.146, .0, .0355, .0345), (.164, .0, .0355, .0345)], "carmesi", .3, tapas=False); [o.tubo([(s * .027, .26, -.02), (s * .026, .33, -.012)], .005, "acero", 8) for s in (1, -1)]
