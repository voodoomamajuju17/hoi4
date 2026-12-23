"""Fortaleza Castrum (NRE), modelada según arte/referencias/fortaleza_NRE.png."""
from __future__ import annotations

import math

import numpy as np

from base import Obra, V, mat, rot

# oruga: 8 eslabones por media vuelta y 8 por tramo recto (calzan justo: el paso es el mismo)
R_ORUGA = 2.0
PASO = math.pi * R_ORUGA / 8
RECTA = 8 * PASO
ZC = R_ORUGA + 0.22
POD = (7.75, 12.0)                  # centro de la oruga delantera derecha (x, y)
TORRE = (0.0, -8.0, 5.55)
CANON_Z = 1.45
ESC_TORRE = 1.16


def oruga(o: Obra):
    # un eslabón (se copia 32 veces por oruga): zapata con garra y dientes guía. Local: y a lo largo, z afuera
    o.en("eslabon", "eslabon")
    a = 2.7
    o.caja((0, 0, 0.0), (a, PASO * .9, .16), "goma")
    o.caja((0, -PASO * .16, .13), (a * .96, .16, .16), "goma", afina=(1, .55))
    for x in (-a * .36, a * .36):
        o.caja((x, PASO * .2, .11), (.5, .24, .1), "oruga", afina=(.8, .6))
    o.caja((0, 0, -.16), (.3, .3, .2), "oruga", afina=(1, .5))


def pod(o: Obra):
    """Carro de oruga (origen en su centro; Y frente). El lado de afuera es +X."""
    o.en("pod", "pod")
    # viga central y ruedas de apoyo
    o.caja((0, 0, ZC), (1.1, RECTA + .6, 1.7), "acero", b=.15)
    for y in np.linspace(-RECTA / 2 + .3, RECTA / 2 - .3, 6):
        for x in (-.85, .85):
            o.cil((x, y, .22 + .62), .55, .55, "acero", "x", 14, b=.07)
        o.cil((1.17, y, .84), .26, .12, "oro", "x", 10, b=.04)
    for y in (-1.8, 0, 1.8):
        o.cil((0, y, ZC + 1.5), .3, 2.0, "acero", "x", 10)
    # ruedas grandes: adelante a la vista, atrás medio tapada
    for hueso, y in (("rueda_f", RECTA / 2), ("rueda_r", -RECTA / 2)):
        o.en("pod", hueso)
        for x in (-.95, .95):
            o.cil((x, y, ZC), 1.76, .5, "acero", "x", 24, b=.08)
            for k in range(8):                      # dientes
                w = 2 * math.pi * k / 8
                o.caja((0, 0, 1.76), (.34, .3, .24), "acero", afina=(1, .5),
                       r=rot("x", math.degrees(w)), t=(x, y, ZC))
        o.cil((0, y, ZC), .8, 1.5, "acero", "x", 14)
        o.torno((1.2, y, ZC), [(1.42, 0), (1.42, .1), (1.2, .2), (1.2, .12), (.98, .12)], "acero", "x", 24, tapas=False)
        o.torno((1.2, y, ZC), [(1.0, .1), (1.0, .3), (.82, .4), (.62, .4), (.62, .28), (0.3, .28)], "oro", "x", 24, tapas=False)
        o.cil((1.55, y, ZC), .4, .36, "oro", "x", 12, b=.09)
        for k in range(8):                          # 8 en ronda: la rueda se repite cada 45 grados, como la oruga
            w = 2 * math.pi * k / 8
            o.bulon((1.4, y + 1.1 * math.cos(w), ZC + 1.1 * math.sin(w)), (1, 0, 0), "oro", .08, .07)
        for k in range(8):                          # rayos
            o.caja((0, 0, .75), (.1, .2, .5), "acero", r=rot("x", 45 * k + 22.5), t=(1.36, y, ZC))
    o.en("pod", "pod")

    # cubierta de afuera: trapecio carmesí con marco marfil, ranura negra y viga de oro
    X = 1.5
    fondo = [(-4.75, 1.15), (.95, 1.0), (1.95, 3.15), (1.05, 4.75), (-3.5, 4.75), (-5.15, 2.75)]
    o.losa(fondo, .9 + .55, X + .22, "acero", ch=.05)
    # banda marfil inclinada de adelante, la que recorta la rueda
    o.losa([(.12, .92), (1.05, .92), (2.12, 3.15), (1.22, 4.85), (.32, 4.85), (1.12, 3.15)], X + .2, X + .62, "marfil", ch=.1)
    # paños carmesí
    o.losa([(-2.2, 1.18), (-.02, 1.12), (.92, 3.05), (-2.2, 3.05)], X + .2, X + .52, "carmesi", ch=.09)
    o.losa([(-2.2, 3.17), (.9, 3.17), (.1, 4.68), (-2.2, 4.68)], X + .2, X + .52, "carmesi", ch=.09)
    o.losa([(-4.55, 1.3), (-2.95, 1.2), (-2.95, 4.62), (-3.4, 4.62), (-4.95, 2.8)], X + .2, X + .5, "carmesi", ch=.09)
    o.losa([(-2.85, 1.2), (-2.3, 1.18), (-2.3, 4.62), (-2.85, 4.62)], X + .2, X + .34, "acero", ch=.03)
    for z in np.arange(1.45, 4.5, .3):              # rejilla de la ranura
        o.caja((X + .38, -2.575, z), (.12, .44, .12), "oruga", r=None)
    o.caja((X + .56, -1.05, 3.9), (.1, 1.5, .1), "oro")
    o.caja((X + .56, -1.05, 2.2), (.1, .5, 1.1), "oruga", b=.03)
    for z in (1.85, 2.1, 2.35, 2.6):
        o.caja((X + .62, -1.05, z), (.06, .42, .08), "acero")
    # pernos grandes de oro
    for y, z in ((-3.75, 3.9), (-3.95, 1.75)):
        o.cil((X + .56, y, z), .3, .2, "oro", "x", 12, b=.05)
        o.cil((X + .68, y, z), .14, .12, "acero", "x", 6)
    for y, z in ((.55, 1.15), (1.55, 2.6), (1.55, 3.55), (.75, 4.6), (-1.95, 1.4), (-1.95, 2.85), (-1.95, 3.4), (-1.95, 4.45),
                 (-.25, 4.45), (-3.2, 1.45), (-3.2, 4.4), (.35, 2.85), (-.3, 1.4)):
        o.bulon((X + (.6 if y > .4 else .5), y, z), (1, 0, 0), "oro", .07, .06)
    # guardabarros: techo por tramos que envuelve la oruga
    XI = -1.55
    perfil = [(3.05, 4.62), (1.4, 4.98), (-3.4, 4.98), (-5.0, 4.1), (-5.6, 2.9)]
    mats = [["marfil", "carmesi"], ["marfil", "carmesi", "marfil"], ["marfil"], ["carmesi"]]
    for (y0, z0), (y1, z1), mm in zip(perfil, perfil[1:], mats):
        o.malla([(XI, y0, z0 - .12), (X + .35, y0, z0 - .12), (X + .35, y1, z1 - .12), (XI, y1, z1 - .12),
                 (XI, y0, z0), (X + .35, y0, z0), (X + .35, y1, z1), (XI, y1, z1)],
                [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "acero")
        cortes = np.linspace(0, 1, len(mm) + 1)
        o.tablero((XI, y0, z0), (XI, y1, z1), (X + .35, y1, z1), (X + .35, y0, z0), cortes, mm, e=.16, ch=.06, junta=.04)
    # faros y rejillas en el guardabarros
    o.caja((.9, 2.55, 4.98), (.7, .34, .34), "acero", b=.06)
    o.cil((.9, 2.75, 4.98), .13, .08, "luz", "y", 10)
    for k in range(5):
        o.caja((-.4 + .0, -.6 - k * .34, 5.2), (1.5, .14, .1), "oruga")
    # brazo a la barcaza (hacia adentro)
    o.caja((-2.0, 0, ZC + .3), (1.6, 3.4, 1.9), "acero", b=.2)
    o.cil((-1.95, 1.1, ZC + .35), .62, 1.1, "oro", "x", 16, b=.08)
    o.cil((-1.95, -1.1, ZC + .35), .62, 1.1, "oro", "x", 16, b=.08)
    o.tubo([(-1.7, 2.2, 3.4), (-2.0, 2.5, 3.9), (-2.4, 2.4, 4.2)], .11, "oruga")
    o.tubo([(-1.7, -2.2, 3.4), (-2.0, -2.5, 3.9), (-2.4, -2.4, 4.2)], .11, "oruga")


def casco(o: Obra):
    """Mitad derecha (x >= 0); se espeja."""
    o.en("casco", "hull")

    def sec(y, hw, zb, zl, zs, zd, hd):
        # fondo, pantoque, costado, hombro, cubierta
        return [(0, y, zb), (hw * .8, y, zb), (hw, y, zl), (hw, y, zs), (hd, y, zd), (0, y, zd)]
    S = [sec(-18.2, 4.0, 2.6, 2.9, 3.9, 4.5, 3.4), sec(-16.8, 5.3, 1.7, 2.2, 4.5, 5.3, 4.6),
         sec(8.2, 5.3, 1.7, 2.2, 4.5, 5.3, 4.6), sec(15.6, 4.7, 1.7, 2.1, 2.5, 2.95, 4.1), sec(16.4, 4.3, 1.95, 2.2, 2.35, 2.6, 3.8)]
    o.loft(S[::-1], "acero", tapas=False)
    o.malla(S[0], [tuple(range(6))[::1]], "acero")
    o.malla(S[-1], [tuple(range(5, -1, -1))], "acero")
    # -- costado: carmesí con ranuras, zócalo y hombro marfil
    x = 5.3
    ys = [6.6, 4.6, 4.15, 2.2, 1.75, -.2, -.65, -2.6, -3.05, -5.0, -5.4, -6.6]
    for a, b in zip(ys, ys[1:]):
        ancho = a - b
        if ancho > .6:
            o.chapa([(x, b, 2.25), (x, a, 2.25), (x, a, 4.45), (x, b, 4.45)], "carmesi", e=.24, ch=.09, junta=.03)
            for yy in (b + .2, a - .2):
                for zz in (2.45, 4.25):
                    o.bulon((x + .24, yy, zz), (1, 0, 0), "oro", .06, .05)
        else:
            for z in np.arange(2.45, 4.4, .24):
                o.caja((x + .07, (a + b) / 2, z), (.14, ancho * .96, .1), "oruga")
    o.caja((x + .17, 0, 4.47), (.3, 13.2, .1), "oro")
    o.caja((x + .1, 0, 2.2), (.34, 13.2, .1), "oro")
    for y0, y1 in zip(np.linspace(-6.6, 6.6, 7), np.linspace(-6.6, 6.6, 7)[1:]):
        o.chapa([(x * .8, y0, 1.7), (x * .8, y1, 1.7), (x, y1, 2.18), (x, y0, 2.18)], "marfil", e=.14, ch=.05)
    # laurel de oro en el costado
    o.laurel((x + .25, 5.6, 3.3), (0, 1, 0), (0, 0, 1), .62, "oro", e=.07, hojas=7)
    # hombro marfil, con muescas
    H0, H1 = V([5.3, 0, 4.5]), V([4.6, 0, 5.3])
    yy = [8.2, 6.0, 3.6, 1.2, -1.2, -3.6, -6.0, -8.6, -11.2, -13.8, -16.6]
    for k, (a, b) in enumerate(zip(yy, yy[1:])):
        o.chapa([H0 + V([0, b, 0]), H0 + V([0, a, 0]), H1 + V([0, a, 0]), H1 + V([0, b, 0])], "marfil", e=.2, ch=.07, junta=.035)
        medio = (H0 + H1) / 2 + V([.15, (a + b) / 2, .13])
        o.caja((0, 0, 0), (.05, .9, .24), "oruga", r=rot("y", 41), t=medio + V([.015, 0, .013]))
    # cubierta: borde marfil, calle central oscura
    z = 5.3
    ym = [8.2, 5.6, 5.2, 2.4, 2.0, -.6, -1.0, -3.4]
    for a, b in zip(ym, ym[1:]):
        if a - b > .6:
            o.chapa([(4.6, a, z), (2.75, a, z), (2.75, b, z), (4.6, b, z)], "marfil", e=.22, ch=.08)
            for px in (4.35, 3.0):
                for py in (a - .22, b + .22):
                    o.bulon((px, py, z + .22), (0, 0, 1), "acero", .06, .05)
        else:
            for px in np.arange(2.95, 4.5, .3):
                o.caja((px, (a + b) / 2, z + .06), (.16, .36, .12), "oruga")
    for a, b in ((-3.5, -5.2), (-10.9, -13.2), (-13.2, -15.0), (-15.0, -16.7)):
        o.chapa([(4.6, a, z), (3.55, a, z), (3.55, b, z), (4.6, b, z)], "marfil", e=.2, ch=.07)
    o.caja((2.68, 2.4, z + .16), (.12, 11.4, .32), "oro")
    # calle central: rejas, escotillas y caños
    for y in np.arange(.2, 7.6, .32):
        if abs(y - 4.0) > .55:
            o.caja((1.75, y, z + .1), (1.55, .14, .2), "oruga")
    o.caja((1.75, 4.0, z + .14), (1.6, .8, .28), "acero", b=.06)
    o.caja((.5, 6.6, z + .1), (1.0, 2.2, .2), "marfil", b=.06)
    o.torno((0, 3.4, z), [(1.0, 0), (1.0, .26), (.86, .34), (.78, .34), (.78, .26)], "oro", "z", 20, tapas=False)
    o.cil((0, 3.4, z + .14), .8, .3, "acero", "z", 20, b=.04)
    o.caja((.3, 3.4, z + .34), (.6, .14, .1), "acero")
    o.caja((.45, .9, z + .16), (.9, 1.6, .32), "carmesi", b=.08)
    o.caja((.45, .9, z + .36), (.7, .12, .1), "oro")
    o.tubo([(.95, 7.4, z + .12), (.95, -.6, z + .12), (1.2, -1.2, z + .12), (2.5, -1.4, z + .12)], .09, "oro", 6)
    o.caja((1.4, -2.4, z + .15), (2.0, 1.3, .3), "acero", b=.08)
    for k in range(5):
        o.caja((.7 + k * .36, -2.4, z + .34), (.16, 1.0, .12), "oruga")
    # -- proa: dos paños marfil grandes por lado, filete de oro y borde carmesí
    a0, a1 = V([0, 8.2, 5.3]), V([0, 15.6, 2.95])
    def p(xx, u):
        q = a0 + (a1 - a0) * u
        ancho = 1 + (4.1 / 4.6 - 1) * u
        return (xx * ancho, q[1], q[2])
    for u0, u1, cols in ((0, .3, ((.12, 1.9, "marfil"), (1.98, 3.55, "marfil"), (3.7, 4.6, "carmesi"))),
                         (.31, .66, ((.12, 1.9, "marfil"), (1.98, 3.55, "marfil"), (3.7, 4.6, "marfil"))),
                         (.67, 1.0, ((.12, 1.9, "marfil"), (1.98, 3.55, "carmesi"), (3.7, 4.6, "carmesi")))):
        for x0, x1, m in cols:
            o.chapa([p(x1, u0), p(x1, u1), p(x0, u1), p(x0, u0)], m, e=.26, ch=.1, junta=.035)
    inc = math.degrees(math.atan2(5.3 - 2.95, 7.4))
    largo = math.hypot(7.4, 2.35)
    o.caja((0, 0, .15), (.09, largo * .98, .26), "oro", r=rot("z", 2.6) @ rot("x", -inc), t=(3.42, 11.9, 4.125))
    # visor y persianas en la proa
    for u in (.40, .46, .52, .58):
        q = V(p(2.75, u)) + V([0, .08, .27])
        o.caja((0, 0, 0), (1.1, .2, .1), "oruga", r=rot("x", -inc), t=q)
    q = V(p(.95, .16)) + V([0, .08, .3])
    o.caja((0, 0, 0), (1.1, .8, .16), "acero", b=.05, r=rot("x", -inc), t=q)
    o.caja((0, .05, .1), (.8, .3, .06), "vidrio", r=rot("x", -inc), t=q)
    for u in (.06, .28, .36, .62, .7, .95):
        for xx in (.35, 1.65, 2.2, 3.35):
            o.bulon(V(p(xx, u)) + V([0, .08, .25]), (0, math.sin(math.radians(inc)), math.cos(math.radians(inc))), "acero", .06, .05)
    # costado de la proa (detrás de la oruga delantera)
    o.chapa([(4.72, 15.4, 2.15), (4.72, 15.4, 2.5), (5.3, 8.3, 4.4), (5.3, 8.3, 2.25)][::-1], "carmesi", e=.14)
    # morro: paragolpes, ganchos y cadenas
    o.caja((2.2, 16.35, 2.2), (4.2, .5, .7), "acero", b=.1)
    for xx in (.9, 3.2):
        o.caja((xx, 16.7, 2.15), (.5, .4, .6), "oro", b=.08)
        o.torno((xx, 17.0, 2.0), [(.3, -.07), (.3, .07), (.17, .07), (.17, -.07)], "oruga", "x", 10, cerrado=True)
    for xx in (1.6, 2.1, 2.6):
        o.caja((xx, 16.62, 2.3), (.32, .14, .34), "oruga")
    o.cil((3.95, 16.62, 2.42), .2, .2, "luz", "y", 12)
    # panza a la vista entre las orugas
    o.caja((1.7, 13.6, 1.5), (3.0, 3.2, .5), "acero", b=.1)
    o.tubo([(3.6, 15.4, 1.75), (3.6, 9.5, 1.55), (4.3, 7.2, 1.6)], .13, "oro")
    # -- popa: motor con rejas y escapes
    o.chapa([(4.0, -18.2, 2.9), (5.3, -16.8, 2.3), (5.3, -16.8, 4.45), (4.0, -18.2, 3.85)], "carmesi", e=.16, ch=.07)
    o.chapa([(3.4, -18.2, 4.5), (4.0, -18.2, 3.9), (5.3, -16.8, 4.5), (4.6, -16.8, 5.3)], "marfil", e=.16, ch=.07)
    o.chapa([(0.05, -18.2, 3.95), (3.95, -18.2, 3.95), (3.4, -18.2, 4.45), (.05, -18.2, 4.45)], "marfil", e=.14, ch=.05)
    o.chapa([(0, -17.1, 5.05), (0, -18.15, 4.5), (3.3, -18.15, 4.5), (4.4, -17.1, 5.05)], "carmesi", e=.12)
    for k in range(4):
        o.caja((.55 + k * .85, -18.35, 3.3), (.6, .3, 1.1), "oruga", b=.05)
        for zz in (2.95, 3.2, 3.45, 3.7):
            o.caja((.55 + k * .85, -18.52, zz), (.5, .08, .1), "acero")
    for y in np.arange(-16.3, -13.4, .34):
        o.caja((1.7, y, z + .1), (3.0, .16, .22), "oruga")
    o.caja((3.3, -14.8, z + .16), (.14, 3.4, .32), "oro")
    for yy_ in (-14.0, -15.6):
        o.cil((2.6, yy_, z + .5), .42, .8, "acero", "z", 14, b=.05)
        o.cil((2.6, yy_, z + .95), .34, .3, "oro", "z", 14, hueco=.24)
        o.cil((2.6, yy_, z + .9), .25, .1, "negro", "z", 12)
    # hombreras que unen casco y orugas: base de las torretas chicas (adelante y atrás)
    for s, yc in ((1, 9.7), (-1, -10.4)):
        o.caja((5.75, yc, 4.65), (2.3, 4.2, .9), "acero", b=.15)
        o.caja((5.75, yc, 5.14), (2.2, 4.1, .22), "carmesi", b=.1)
        o.caja((5.75, yc + s * 2.0, 4.72), (1.9, .3, .6), "marfil", b=.08)
        for dy in (-1.8, 1.8):
            for dx in (-.85, .85):
                o.bulon((5.75 + dx, yc + dy, 5.25), (0, 0, 1), "oro", .07, .05)
    # escalera de costado y barandas de popa
    for zz in np.arange(2.5, 4.5, .28):
        o.tubo([(5.68, -5.9, zz), (5.68, -6.45, zz)], .035, "oro", 4)
    for yv in (-5.9, -6.45):
        o.tubo([(5.68, yv, 2.3), (5.68, yv, 4.7)], .045, "oro", 4)
    ptos = [-11.3, -12.9, -14.5, -16.1]
    for yv in ptos:
        o.tubo([(4.45, yv, 5.45), (4.45, yv, 6.15)], .04, "oro", 4)
    for zz in (5.8, 6.15):
        o.tubo([(4.45, ptos[0], zz), (4.45, ptos[-1], zz)], .035, "oro", 4)


def brazo(o: Obra):
    """Brazo cargador hidráulico plegado sobre la cubierta (se espeja)."""
    o.en("brazo", "hull")
    o.mover(mat(None, (3.7, 0, 5.5)))
    o.cil((0, 4.6, .25), .55, .5, "acero", "z", 14, b=.06)
    o.caja((0, 4.6, .75), (.6, .7, .7), "oro", b=.08)
    o.cil((0, 4.6, 1.0), .34, .9, "acero", "x", 12, b=.05)
    # tramo largo, caído hacia atrás
    r = rot("x", 7)
    o.caja((0, -1.75, 0), (.46, 3.3, .44), "oruga", b=.07, r=r, t=(0, 4.6, 1.05))
    o.caja((0, -1.75, .02), (.52, 1.5, .5), "marfil", b=.07, r=r, t=(0, 4.6, 1.05))
    for s in (-.34, .34):
        o.cil((s, -1.2, .16), .1, 2.0, "oro", "y", 8, r=r, t=(0, 4.6, 1.05))
        o.cil((s, -2.5, .16), .06, 1.0, "claro", "y", 8, r=r, t=(0, 4.6, 1.05))
    o.cil((0, 1.1, .68), .36, .8, "oro", "x", 14, b=.06)
    r = rot("x", -3)
    o.caja((0, -1.2, 0), (.36, 2.3, .34), "acero", b=.05, r=r, t=(0, 1.1, .62))
    o.caja((0, -2.5, 0), (.7, .5, .4), "oro", b=.06, r=r, t=(0, 1.1, .62))
    for s in (-.22, .22):
        o.caja((s, -3.0, 0), (.12, .7, .2), "oruga", afina=(1, .6), r=r, t=(0, 1.1, .62))
    o.tubo([(.3, 4.3, 1.2), (.42, 2.9, 1.5), (.3, 1.3, 1.0)], .05, "oruga", 5)
    o.volver()


def torreta_chica(o: Obra):
    """Origen en el centro del anillo; frente +Y."""
    o.en("chica", "chica")
    o.cil((0, 0, .12), 1.0, .24, "acero", "z", 20, b=.05)
    s = [(1.0, [(0, .22), (.6, .22), (.66, .5), (.42, .78), (0, .78)]), (.35, [(0, .22), (.9, .22), (1.0, .52), (.66, 1.02), (0, 1.02)]),
         (-.9, [(0, .22), (.9, .22), (.98, .52), (.66, 1.02), (0, 1.02)]), (-1.5, [(0, .34), (.62, .34), (.68, .55), (.5, .86), (0, .86)])]
    for esp in (1, -1):
        sec = [[(esp * x, y, z) for x, z in p] for y, p in s]
        sec = sec if esp == 1 else [q[::-1] for q in sec]
        o.loft(sec, "acero", tapas=True)
        def cara(i0, i1, a, b, m, **k):
            q = [V((esp * s[i][1][j][0], s[i][0], s[i][1][j][1])) for i, j in ((i0, a), (i1, a), (i1, b), (i0, b))]
            o.chapa(q if esp == -1 else q[::-1], m, **k)
        for i in range(3):
            cara(i, i + 1, 2, 3, "carmesi" if i != 1 else "marfil", e=.1, ch=.04, junta=.02)
            cara(i, i + 1, 1, 2, "carmesi", e=.08, ch=.03, junta=.02)
    o.caja((0, -.3, 1.06), (.9, 1.0, .12), "marfil", b=.04)
    o.cil((.0, -.35, 1.16), .3, .14, "oro", "z", 12, b=.04)
    o.caja((-.48, .3, 1.16), (.26, .4, .24), "acero", b=.04)
    o.cil((-.48, .52, 1.16), .08, .05, "vidrio", "y", 8)
    for k in range(3):
        for e in (1, -1):
            o.cil((e * (.78 + .0), -.75 + k * .2, .82), .075, .34, "oruga", "y", 7, r=None)
    o.en("chica", "chica_canon")
    o.caja((0, 1.05, .52), (.62, .5, .42), "oro", b=.08)
    o.cil((0, 1.7, .52), .17, .9, "acero", "y", 12, b=.03)
    o.cil((0, 2.75, .52), .11, 1.5, "oruga", "y", 10)
    o.cil((0, 3.55, .52), .16, .42, "oro", "y", 10, b=.03)


def torre(o: Obra):
    """Torre principal. Origen en el centro del anillo; frente +Y. Mitad derecha y espejo."""
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(3.35, -.1), (3.35, .16), (3.1, .16), (3.1, .42), (2.6, .42)], "acero", "z", 36, tapas=False)
    o.en("torre_m", "torre")
    # (y, media manga, z fondo, z media, z arriba)
    E = [(4.0, 1.35, .75, 1.3, 1.85, .75), (2.3, 2.45, .5, 1.15, 2.3, 1.35), (-1.6, 3.05, .45, 1.2, 2.55, 1.85),
         (-4.6, 2.7, .6, 1.25, 2.45, 1.65), (-6.0, 1.95, 1.0, 1.4, 2.1, 1.25)]
    def pt(i, j):
        y, hw, zb, zm, zt, ht = E[i]
        return V([[0, y, zb], [hw * .86, y, zb], [hw, y, zm], [ht, y, zt], [0, y, zt]][j], dtype=float)
    o.loft([[pt(i, j) for j in range(5)] for i in range(5)], "acero", tapas=True)
    def cara(i, a, b, m, cortes=(0, 1), **k):
        o.tablero(pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b), cortes, m, **k) if False else None
        p0, p1, p2, p3 = pt(i + 1, a), pt(i, a), pt(i, b), pt(i + 1, b)
        for u, w, mm in zip(cortes, cortes[1:], m if isinstance(m, (list, tuple)) else [m] * 9):
            if mm:
                o.chapa([p0 + (p1 - p0) * u, p0 + (p1 - p0) * w, p3 + (p2 - p3) * w, p3 + (p2 - p3) * u], mm, **k)
    kw = dict(e=.2, ch=.08, junta=.03)
    cara(0, 2, 3, ["carmesi", "marfil"], (0, .62, 1), **kw)
    cara(1, 2, 3, ["carmesi", "marfil", "carmesi"], (0, .42, .56, 1), **kw)
    cara(2, 2, 3, ["marfil", "carmesi"], (0, .25, 1), **kw)
    cara(3, 2, 3, "carmesi", **kw)
    for i in range(4):
        cara(i, 1, 2, "marfil" if i in (0, 3) else "carmesi", e=.12, ch=.05, junta=.02)
    # techo: paños marfil a los lados, centro carmesí
    def techo(i, x0, x1, m, u0=0., u1=1., e=.16):
        a, b = pt(i, 3), pt(i + 1, 3)
        P = lambda u, x: V([x * (a[0] + (b[0] - a[0]) * u), a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u])
        o.chapa([P(u0, x0), P(u1, x0), P(u1, x1), P(u0, x1)], m, e=e, ch=.06, junta=.025)
    techo(0, 0.02, 1, "carmesi")
    techo(1, .5, 1, "marfil", 0, .5); techo(1, .5, 1, "marfil", .5, 1)
    techo(1, 0.02, .48, "carmesi")
    techo(2, .62, 1, "marfil", 0, .55); techo(2, .62, 1, "carmesi", .55, 1)
    techo(2, .02, .6, "marfil", 0, 1)
    techo(3, .02, 1, "carmesi")
    # filo de oro en la arista del techo
    for i in range(4):
        a, b = pt(i, 3), pt(i + 1, 3)
        o.tubo([a + V([.05, 0, .14]), b + V([.05, 0, .14])], .06, "oro", 5)
    # lanzahumos, cajas y pernos del costado
    for k in range(4):
        o.cil((0, 0, 0), .12, .5, "oruga", "y", 8, r=rot("z", -28) @ rot("x", 18), t=(2.55 + .02 * k, 1.5 - k * .32, 2.1))
    o.caja((2.62, .95, 1.86), (.3, 1.5, .22), "oro", b=.04, r=None)
    o.caja((3.0, -3.0, 1.5), (.5, 1.7, .66), "acero", b=.08)
    o.caja((3.02, -3.0, 1.88), (.44, 1.5, .1), "oro", b=.03)
    for yv in (-2.45, -3.0, -3.55):
        o.caja((3.27, yv, 1.5), (.06, .1, .5), "oro")
    # bastidor de popa con cajones
    o.caja((1.0, -6.45, 1.55), (2.0, .8, .8), "oruga", b=.08)
    o.caja((.95, -6.95, 1.55), (1.5, .3, .6), "acero", b=.05)
    o.tubo([(0, -7.0, 2.1), (2.2, -7.0, 2.1), (2.35, -5.6, 2.2)], .05, "oro", 5)
    o.tubo([(0, -7.0, 1.2), (2.2, -7.0, 1.2), (2.35, -5.6, 1.3)], .05, "oro", 5)
    for xx in (.6, 1.4, 2.2):
        o.tubo([(xx, -7.0, 1.2), (xx, -7.0, 2.1)], .04, "oro", 4)
    # telémetro
    o.cil((2.3, .2, 2.62), .26, .8, "acero", "x", 12, b=.05)
    o.cil((2.62, .42, 2.62), .14, .14, "vidrio", "y", 10)
    # anillo de oro y cuna del cañón
    o.en("torre", "torre")
    o.torno((0, 4.0, CANON_Z), [(1.05, -.3), (1.05, .15), (.95, .3), (.8, .3)], "oro", "y", 20, tapas=False)
    # cúpula, escotilla y techo (piezas sueltas, no espejadas)
    zt = 2.62
    o.torno((.95, -2.6, zt), [(.82, 0), (.82, .3), (.72, .42), (0.45, .5)], "acero", "z", 18)
    for k in range(7):
        w = 2 * math.pi * k / 7 + .3
        o.caja((0, .76, .24), (.3, .14, .16), "vidrio", r=rot("z", math.degrees(w)), t=(.95, -2.6, zt))
    o.torno((.95, -2.6, zt + .48), [(.5, 0), (.5, .1), (.3, .16)], "oro", "z", 14)
    o.cil((.95, -1.5, zt + .55), .06, 1.5, "oruga", "y", 7)
    o.caja((.95, -2.1, zt + .52), (.2, .6, .22), "acero", b=.03)
    o.cil((-1.0, -2.4, zt + .1), .6, .2, "acero", "z", 16, b=.05)
    o.caja((-1.0, -2.4, zt + .22), (.7, .12, .08), "oro")
    o.cil((-.9, -4.5, zt + .3), .34, .7, "acero", "z", 12, b=.04)
    o.torno((-.9, -4.5, zt + .66), [(.36, 0), (.36, .1), (.2, .26), (0.05, .3)], "marfil", "z", 12)
    o.caja((.9, -4.6, zt + .08), (.9, .8, .26), "oruga", b=.05)
    for k in range(3):
        o.caja((.65 + k * .25, -4.6, zt + .24), (.1, .66, .08), "acero")
    o.laurel((0, .55, 2.58), (1, 0, 0), (0, 1, 0), .74, "oro", e=.08, hojas=8)
    # cañón
    o.en("canon", "canon")
    y0 = 4.1
    z = CANON_Z
    o.torno((0, y0, z), [(.86, -.4), (.86, .25), (.78, .35), (.78, .75), (.88, .8), (.88, 1.15), (.72, 1.3)], "oro", "y", 20, tapas=False)
    o.torno((0, y0 + 1.3, z), [(.66, 0), (.62, 1.5), (.58, 1.55)], "acero", "y", 18, tapas=False)
    for k in range(8):
        o.caja((0, 0, .86), (.18, .3, .1), "acero", r=rot("y", 45 * k), t=(0, y0 + .98, z))
    o.torno((0, y0 + 2.85, z), [(.58, 0), (.6, .05), (.6, .95), (.54, 1.0)], "carmesi", "y", 18, tapas=False)
    o.torno((0, y0 + 3.85, z), [(.54, 0), (.57, .03), (.57, .45), (.5, .5)], "marfil", "y", 18, tapas=False)
    o.torno((0, y0 + 4.35, z), [(.5, 0), (.42, 6.6)], "tubo", "y", 18, tapas=False)
    o.torno((0, y0 + 8.6, z), [(.45, 0), (.5, .06), (.5, .34), (.43, .4)], "oro", "y", 18, tapas=False)
    o.torno((0, y0 + 10.9, z), [(.42, 0), (.5, .05), (.5, .5), (.44, .55)], "marfil", "y", 18, tapas=False)
    o.torno((0, y0 + 11.45, z), [(.44, 0), (.5, .04), (.5, .5), (.42, .55)], "carmesi", "y", 18, tapas=False)
    o.torno((0, y0 + 12.0, z), [(.42, 0), (.42, .4), (.62, .5), (.66, .6), (.66, 1.75), (.6, 1.85), (.4, 1.85), (.38, 1.2)], "tubo", "y", 18, tapas=False)
    o.cil((0, y0 + 13.2, z), .385, .1, "negro", "y", 16)
    for k in range(3):
        for s in (1, -1):
            o.caja((s * .6, y0 + 12.78 + k * .36, z), (.16, .2, .62), "negro")
            o.caja((s * .69, y0 + 12.95 + k * .36, z), (.06, .1, .7), "tubo")
    # antenas
    o.en("torre", "antena")
    for x, y, h in ((-1.15, -5.3, 4.2), (1.15, -5.5, 3.0)):
        o.cil((x, y, 2.55), .14, .5, "oro", "z", 8)
        o.torno((x, y, 2.75), [(.05, 0), (.03, h * .6), (.015, h)], "oruga", "z", 5)


def construir() -> Obra:
    o = Obra()
    ES = np.diag([-1.0, 1, 1, 1])
    oruga(o); pod(o); casco(o); brazo(o); torreta_chica(o); torre(o)
    ident = lambda h: h
    o.copias["casco"] = [(np.eye(4), ident), (ES, ident)]
    o.copias["brazo"] = [(np.eye(4), ident), (ES, ident)]
    T = mat(np.eye(3) * ESC_TORRE, TORRE)
    o.copias["torre"] = [(T, ident)]
    o.copias["torre_m"] = [(T, ident), (T @ ES, ident)]
    alza = T @ mat(None, (0, 4.1, CANON_Z)) @ mat(rot("x", 2.5)) @ mat(None, (0, -4.1, -CANON_Z))
    o.copias["canon"] = [(alza, ident)]
    esq = {"FR": np.diag([1.0, 1, 1, 1]), "FL": ES, "RR": np.diag([1.0, -1, 1, 1]), "RL": np.diag([-1.0, -1, 1, 1])}
    o.copias["pod"], o.copias["eslabon"], o.copias["chica"] = [], [], []
    for n, m in esq.items():
        P = m @ mat(None, (*POD, 0))
        o.copias["pod"].append((P, lambda h, n=n: f"{h}_{n}"))
        # eslabones: 0-7 arriba (hacia adelante), 8-15 curva de adelante, 16-23 abajo, 24-31 curva de atrás
        for k in range(32):
            if k < 8:
                q = mat(None, (0, -RECTA / 2 + (k + .5) * PASO, ZC + R_ORUGA)); g = "sube"
            elif k < 16:
                a = (k - 8 + .5) * 22.5
                q = mat(None, (0, RECTA / 2, ZC)) @ mat(rot("x", -a)) @ mat(None, (0, 0, R_ORUGA)); g = "curva_f"
            elif k < 24:
                q = mat(None, (0, RECTA / 2 - (k - 16 + .5) * PASO, ZC - R_ORUGA)) @ mat(rot("x", 180)); g = "baja"
            else:
                a = 180 + (k - 24 + .5) * 22.5
                q = mat(None, (0, -RECTA / 2, ZC)) @ mat(rot("x", -a)) @ mat(None, (0, 0, R_ORUGA)); g = "curva_r"
            o.copias["eslabon"].append((P @ q, lambda h, g=g, n=n: f"{g}_{n}"))
    for n, x, y, giro in (("FR", 5.75, 9.9, -4), ("FL", -5.75, 9.9, 4), ("RR", 5.75, -10.6, -168), ("RL", -5.75, -10.6, 168)):
        o.copias["chica"].append((mat(rot("z", giro), (x, y, 5.24)), lambda h, n=n: f"{h}_{n}"))
    return o


# -- esqueleto y animaciones -------------------------------------------------------------------------

def huesos() -> dict:
    """hueso -> (padre, pivote)."""
    tx, ty, tz = TORRE
    e = ESC_TORRE
    boca = (0, ty + e * 18, tz + e * (CANON_Z + 14 * math.sin(math.radians(2.5))))
    h = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", (0, ty + e * 4.1, tz + e * CANON_Z)),
         "muzzle_main": ("canon", boca), "antena": ("torre", (0, ty - e * 5.4, tz + e * 2.6)),
         "left_exhaust": ("hull", (-2.6, -14.8, 6.6)), "right_exhaust": ("hull", (2.6, -14.8, 6.6))}
    for n, sx, sy in (("FR", 1, 1), ("FL", -1, 1), ("RR", 1, -1), ("RL", -1, -1)):
        x, y = sx * POD[0], sy * POD[1]
        h[f"pod_{n}"] = (None, (x, y, ZC))
        for g, dy in (("sube", 0), ("baja", 0), ("curva_f", 1), ("curva_r", -1), ("rueda_f", 1), ("rueda_r", -1)):
            h[f"{g}_{n}"] = (f"pod_{n}", (x, y + sy * dy * RECTA / 2, ZC))
        cy = 9.9 if sy > 0 else -10.6
        h[f"chica_{n}"] = ("hull", (sx * 5.75, cy, 5.24))
        h[f"chica_canon_{n}"] = (f"chica_{n}", (sx * 5.75, cy, 5.76))
        h[f"muzzle_{n}"] = (f"chica_canon_{n}", (sx * 5.75, cy + sy * 3.8, 5.76))
    return h


def _golpe(f, f0, sube=1.5, baja=11.):
    """Retroceso: sale rápido y vuelve despacio (0..1)."""
    d = f - f0
    if d <= 0 or d >= sube + baja:
        return 0.
    if d < sube:
        return math.sin(d / sube * math.pi / 2)
    u = 1 - (d - sube) / baja
    return u * u * (3 - 2 * u)


def _ventana(t, a, b):
    """Ida y vuelta suave entre a y b (0 en los bordes)."""
    return math.sin(math.pi * (t - a) / (b - a)) ** 2 * (1 if (t - a) / (b - a) < 1 else 0) if a < t < b else 0.


# (cuadro, boca) de cada disparo del ataque, y salidas de humo
DISPAROS = ((3, "muzzle_main"), (14, "muzzle_FR"), (18, "muzzle_FL"), (22, "muzzle_RR"), (26, "muzzle_RL"))
ESCAPES = ("left_exhaust", "right_exhaust")
ANIMS = {"idle": 48, "move": 24, "attack": 36}


def pose(anim: str, f: float) -> dict:
    """hueso -> (rotación 3x3 alrededor de su pivote, traslación), en ejes de trabajo."""
    N = ANIMS[anim]
    t = f / N
    w = 2 * math.pi * t
    s = math.sin
    p = {}
    if anim == "idle":
        p["hull"] = (np.eye(3), (0, 0, .012 * s(6 * w)))
        p["torre"] = (rot("z", 5 * s(w)), (0, 0, 0))
        p["canon"] = (rot("x", .9 * s(w + 1) - .9 * s(1)), (0, 0, 0))
        p["antena"] = (rot("x", 1.2 * s(3 * w)) @ rot("y", 1.0 * s(2 * w)), (0, 0, 0))
        for k, (n, g) in enumerate((("FR", -16), ("RL", 18), ("FL", 14), ("RR", -18))):
            p[f"chica_{n}"] = (rot("z", g * _ventana(t, k * .2, k * .2 + .4)), (0, 0, 0))
    elif anim == "move":
        p["hull"] = (rot("x", .45 * s(w)) @ rot("y", .35 * s(w + 1.2)), (0, 0, .05 * s(2 * w)))
        p["antena"] = (rot("x", -3 + 2.2 * s(w + .6)), (0, 0, 0))
        p["torre"] = (rot("z", .5 * s(w)), (0, 0, 0))
        p["canon"] = (rot("x", -.35 * s(w + .4)), (0, 0, 0))
        paso = -1 + 2 * t                       # dos eslabones por vuelta, centrado en el reposo
        for k, n in enumerate(("FR", "RL", "FL", "RR")):
            p[f"pod_{n}"] = (rot("x", .7 * s(w + k * 1.57)), (0, 0, .045 * (1 + s(w + k * 1.57 + .8))))
            p[f"sube_{n}"] = (np.eye(3), (0, paso * PASO, 0))
            p[f"baja_{n}"] = (np.eye(3), (0, -paso * PASO, 0))
            for g in ("curva_f", "curva_r", "rueda_f", "rueda_r"):
                p[f"{g}_{n}"] = (rot("x", -paso * 22.5), (0, 0, 0))
    else:
        g = _golpe(f, 3, 1.5, 15)
        c = _golpe(f, 4, 2.5, 12)
        a = math.radians(2.5)
        p["canon"] = (np.eye(3), (0, -1.55 * g * math.cos(a), -1.55 * g * math.sin(a)))
        p["hull"] = (rot("x", 1.1 * c), (0, -.22 * c, .04 * s(6 * w)))
        p["antena"] = (rot("x", 5 * _golpe(f, 4, 3, 5) - 3 * _golpe(f, 12, 4, 5)), (0, 0, 0))
        for n, f0, sy, gi in (("FR", 14, 1, -6), ("FL", 18, 1, 6), ("RR", 22, -1, -9), ("RL", 26, -1, 9)):
            p[f"chica_{n}"] = (rot("z", gi * _ventana(t, .22, .98)), (0, 0, 0))
            d = .42 * _golpe(f, f0, 1, 6)
            p[f"chica_canon_{n}"] = (np.eye(3), (0, -sy * d, 0))
    return p
