"""Nadie muestra la cara: piezas para taparla. Cada facción arma con esto su propia careta (en su módulo) y le suma lo suyo.
La cabeza de abajo es siempre `tapada`: un pasamontañas de tela, cuero o goma, sin piel. Lo que va encima tiene que cubrir los ojos.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from efe_infantes import interp, punto, suave, trapo, ribete, placa, CRANEO
from nas_yanakuna import caja, torno, lienzo
from cuerpo import corte, tramo, normal

# la careta entera que calza debajo de cualquier casco: del mentón a la frente
ROSTRO = [(-.046, 0, .026, .036, .052), (-.03, 0, .026, .058, .08), (.0, 0, .022, .072, .1), (.04, 0, .016, .083, .116), (.08, 0, .004, .09, .121), (.112, 0, -.004, .09, .115)]
NUCA = [(-.066, 0, -.012, .056, .058), (-.034, 0, -.014, .062, .07), (.0, 0, -.014, .07, .082), (.04, 0, -.012, .079, .093), (.08, 0, -.008, .0855, .102), (.112, 0, -.006, .087, .105)]


def tapada(o, m, alto=.21, nariz=True):
    """Pasamontañas con la nuca llena. `alto`: dónde termina el cráneo, para que no asome por arriba de las gorras chatas."""
    piel(o, [s for s in CRANEO if s[0] < alto - .01] + ([corte(CRANEO, alto)] if alto < .21 else [CRANEO[-1]]), m, 26, 2.2); piel(o, NUCA, m, 28, 2.1)
    if nariz: piel(o, [(.034, 0, .09, .028, .01), (.05, 0, .101, .021, .0165), (.066, 0, .106, .0155, .016), (.09, 0, .1, .0105, .0105)], m, 12, 2.)


def filtro(o, c, giro=0, cae=0, r=.024, L=.034, m="grafito", canto="acero", aros=1, boca="negro"):
    """Cartucho de respirador que sale de c hacia adelante, girado hacia un costado y caído."""
    o.mover(mat(rot("z", -giro) @ rot("x", -cae), c)); torno(o, (0, 0, 0), [(r * .72, -.014), (r * .76, .002), (r, .004), (r * 1.02, L), (r * .88, L + .004), (.0005, L + .0044)], m, "y", 22)
    for i in range(aros): tor(o, (0, L * (.3 + .55 * i / max(1, aros - 1)) if aros > 1 else L * .82, 0), r * 1.03, r * .075, canto, "y", 22, 5)
    [o.caja((math.cos(a) * r * .5, L + .005, math.sin(a) * r * .5), (r * .2, .002, r * .2), boca) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; o.caja((0, L + .005, 0), (r * .22, .002, r * .22), boca); o.volver()


def ocular(o, c, giro=0, r=.024, m="vidrio", aro="laton", base="goma", alza=0, sale=.0):
    """Un ocular: base que apoya en la careta, aro de metal y el vidrio abombado."""
    o.mover(mat(rot("z", -giro) @ rot("x", alza), c)); torno(o, (0, 0, 0), [(r * 1.22, -.016), (r * 1.26, .004 + sale), (r * 1.12, .011 + sale), (r, .011 + sale)], base, "y", 24); tor(o, (0, .011 + sale, 0), r * 1.08, r * .115, aro, "y", 24, 6); torno(o, (0, .005 + sale, 0), [(r, 0), (r * .68, .0045), (.0005, .0065)], m, "y", 20); o.volver()


def oculares(o, z=.085, x=.036, y=.108, giro=18, **k): [ocular(o, (s * x, y, z), s * giro, **k) for s in (1, -1)]


def tubo_aire(o, P, r=.0135, m="goma", aro="grafito", paso=3):
    P = suave(P, 6); o.tubo(P, r, m, 8)
    for i in range(2, len(P) - 1, paso): t = V(P[i + 1]) - V(P[i - 1]); t /= np.linalg.norm(t); u = np.cross(t, (.2, .1, 1.)); u /= np.linalg.norm(u); w = np.cross(t, u); o.tubo([V(P[i]) + (u * math.cos(a) + w * math.sin(a)) * r * 1.06 for a in np.linspace(0, 2 * math.pi, 9)], r * .17, aro, 4)


def mirilla(o, S, z, g0, g1, d=.009, h=.0042, m="negro", canto=None, sube=0., e=2.25):
    """Ranura para mirar sobre una careta, de cada lado de la nariz; `sube`, cuánto se levanta hacia la sien."""
    for s in (1, -1):
        P = lambda q, dd: [punto(S, z + q * h + sube * t, 90 - s * (g0 + (g1 - g0) * t), dd, e) for t in np.linspace(0, 1, 8)]; a, b = P(-1, d + .0008), P(1, d + .0008); n = len(a)
        o.malla(a + b, [((i, i + 1, n + i + 1, n + i) if s < 0 else (i + 1, i, n + i, n + i + 1)) for i in range(n - 1)], m)
        if canto: o.tubo(a + b[::-1] + a[:1], .0021, canto, 5)


def cota(o, K, z0, z1, a0, a1, m="hierro", m2=None, cada=5, n=30, d=.001, paso=.0128, forro="negro", e=2.1):
    """Malla de anillos colgada de una superficie: un forro oscuro y filas de eslabones trabados."""
    Z = np.arange(z0, z1, paso); cascara(o, [corte(K, z) for z in np.linspace(z0 - .003, z1, 7)], forro, a0, a1, d + .0008, max(10, n // 2), e, labio=.0005)
    for j, z in enumerate(Z):
        for i in range(n):
            g = a0 + (a1 - a0) * (i + .5 * (j % 2) + .25) / n; p = V(punto(K, z, g, d + .0012, e)); q = V(normal(g)) * .0095; t = V([-q[1], q[0], 0]) * .62 * max(1., (a1 - a0) / n / 6.2)
            o.malla([p + t, p + V([0, 0, .0068]) + q * .12, p - t, p + V([0, 0, -.0068]) + q * .4], [(0, 1, 2, 3)], m2 if m2 and j % cada == 0 else m)


def escamas(o, F, nu, nv, m, m2=None, h=1.75, e=.0022, cada=4, canto=.0):
    """Escamas en filas trabadas sobre F(u, v, d), con la punta para abajo; cada una se levanta un poco abajo."""
    p0, pu, pv, pd = (V(F(*x)) for x in ((.5, .5, 0), (.52, .5, 0), (.5, .52, 0), (.5, .5, .01))); reves = np.dot(np.cross(pu - p0, pv - p0), pd - p0) < 0       # que miren para afuera, corra F para donde corra
    for j in range(nv):
        for i in range(nu + j % 2):
            u, v = (i + .5 - .5 * (j % 2)) / nu, (j + .5) / nv; a, b = .47 / nu, .5 * h / nv; c = lambda x: min(1, max(0, x)); P = [F(c(u - a), v + b * .55, .0004), F(c(u - a), v - b * .3, e), F(c(u - a * .5), v - b * .85, e * 1.25), F(c(u), v - b * 1.1, e * 1.35), F(c(u + a * .5), v - b * .85, e * 1.25), F(c(u + a), v - b * .3, e), F(c(u + a), v + b * .55, .0004), F(c(u), v - b * .1, e * 1.7)]
            o.malla(P, [(q, (q + 1) % 7, 7)[::-1 if reves else 1] for q in range(7)], m2 if m2 and (i + j) % cada == 0 else m)


def visor_corrido(o, S, z0, z1, a=66, m="vidrio", canto="laton", d=.006, r=.0042, e=2.2, cortes=5):
    """Visor corrido con su marco."""
    Z = [corte(S, z) for z in np.linspace(z0, z1, cortes)]; cascara(o, Z, m, 90 - a, 90 + a, d, 30, e, labio=.002)
    if canto: [ribete(o, S, z, 90 - a, 90 + a, r, canto, d - .001, e, 28) for z in (z0, z1)]; [o.tubo([punto(S, z, 90 + s * a, d - .001, e) for z in np.linspace(z0, z1, 5)], r, canto, 6) for s in (1, -1)]
    return Z


def embozo(o, m, z1=.066, z0=-.066, ancho=0., nudo=None, e=2.15, arruga=1.):
    """La vuelta de tela que tapa la boca y la nariz; devuelve la superficie para tejerle encima."""
    T = [(z0, 0, .014, .07 + ancho, .082 + ancho), (z0 + .03, 0, .014, .076 + ancho * .6, .092 + ancho * .6), (.0, 0, .012, .08, .1), (.03, 0, .009, .085, .109), (.054, 0, .004, .09, .1145), (z1, 0, .002, .091, .1135)]
    trapo(o, T, m, 34, e, .0095, [(z0 + .03, .0055 * arruga, .03), (.0, .004 * arruga, .03), (.035, .0035 * arruga, .025)], .0012 * arruga); ribete(o, T, z1 - .002, 0, 360, .0042, m, .0005, e, 32)
    if nudo: c = V([.0, -.105, .03]); piel(o, [(c[2] - .012, 0, c[1], .01, .008), (c[2], 0, c[1] - .004, .019, .013), (c[2] + .012, 0, c[1], .01, .008)], m, 12, 2.2); [lienzo(o, lambda u, v, d, s=s: c + V([s * (.012 + .02 * (1 - v)) + (u - .5) * .03, -.01 - .03 * (1 - v) - d, -.11 * (1 - v)]), nudo, 2, 5, .004) for s in (1, -1)]
    return T
