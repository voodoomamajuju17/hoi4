"""Samuráis de acero del Shogunato de los Astilleros (ZJP) para el shooter: láminas laqueadas en índigo y carmesí atadas con cordón,
máscaras con los ojos encendidos, cuernos de bronce, la katana a la izquierda. Mismas ideas que ZJP_infanteria y ZJP_montana del mod,
modeladas para verlas de cerca sobre el esqueleto común. Los faldones del esqueleto son acá el kusazuri.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import interp, punto, suave, trapo, ribete, placa, bolsillo, mira, TRONCO, CRANEO
from armas import octo, prisma
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO, FALDA

MATS = {
    "tela": dict(c=(62, 67, 78), c2=(49, 53, 63), cm=.5, cu=.5, cb=.25, r=.9, me=0., g=.12, s=.85, ba=.07, fi=(104, 114, 136)),
    "tela2": dict(c=(38, 41, 50), c2=(31, 34, 42), cm=.5, cu=.5, cb=.2, r=.9, me=0., g=.12, s=.85, ba=.05, fi=(78, 86, 106)),
    "indigo": dict(c=(36, 44, 61), c2=(29, 36, 50), cm=.4, cu=.5, cb=.15, r=.33, me=.25, g=.6, s=.9, ba=.05, pan=1.1, pl=.2, fi=(118, 132, 160)),
    "indigo2": dict(c=(23, 28, 38), r=.4, me=.25, g=.55, s=.85, ba=.05, fi=(84, 96, 124)),
    "rojo": dict(c=(108, 22, 25), c2=(92, 19, 22), cm=.35, cu=.5, cb=.2, r=.32, me=.12, g=.6, s=.9, ba=.05, pan=1., pl=.2, fi=(180, 106, 88)),
    "hueso": dict(c=(206, 203, 193), c2=(190, 185, 172), cm=.7, cu=.5, cb=.2, r=.42, me=.02, g=.6, s=.9, ba=.08, pan=1.1, pl=.2, fi=(120, 116, 110)),
    "bronce": dict(c=(136, 90, 48), c2=(112, 73, 40), cm=.6, cu=.5, cb=.2, r=.36, me=.75, g=.55, s=.9, ba=.03, fi=(212, 164, 98)),
    "oro": dict(c=(190, 142, 62), r=.28, me=.85, g=.4, s=.8, ba=0., fi=(242, 206, 126)),
    "cordon": dict(c=(148, 44, 42), r=.85, me=0., g=.4, s=.7, ba=0., fi=(226, 120, 104)),
    "cordon2": dict(c=(206, 196, 172), r=.88, me=0., g=.4, s=.8, ba=0., fi=(232, 226, 208)),
    "lona": dict(c=(196, 192, 182), c2=(172, 168, 160), cm=.35, cu=.5, cb=.25, r=.9, me=0., g=.35, s=1., ba=.12, fi=(224, 220, 210)),
    "capa": dict(c=(56, 61, 76), c2=(44, 48, 60), cm=.4, cu=.5, cb=.25, r=.92, me=0., g=.25, s=.95, ba=.12, fi=(96, 106, 134)),
    "cuero": dict(c=(54, 50, 54), c2=(44, 41, 46), cm=1., cu=.5, cb=.15, r=.62, me=0., g=.45, s=.9, ba=.3, fi=(108, 100, 100)),
    "correa": dict(c=(62, 44, 36), r=.78, me=0., g=.35, s=.7, ba=.05, fi=(126, 92, 70)),
    "acero": dict(c=(128, 134, 142), r=.26, me=.9, g=.45, s=.6, ba=0.),
    "grafito": dict(c=(40, 43, 51), r=.42, me=.5, g=.6, s=.65, ba=0., fi=(122, 126, 138)),
    "goma": dict(c=(26, 27, 31), r=.84, me=0., g=.25, s=.8, ba=.3, fi=(62, 64, 70)),
    "guante": dict(c=(34, 36, 44), r=.82, me=0., g=.3, s=.8, ba=0., fi=(84, 86, 98)),
    "naranja": dict(c=(214, 94, 34), r=.75, me=0., g=.3, s=.7, ba=0., fi=(244, 160, 104)),
    "visor": dict(c=(210, 104, 22), r=.08, me=.5, g=0., s=0., ba=0.),
    "vidrio": dict(c=(20, 14, 20), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 74, 60), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(255, 96, 66), r=.3, g=0., s=0., ba=0., em=.55),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "insignia": dict(c=(200, 154, 74), r=.34, me=.7, g=0., s=.4, ba=0., pin=True),
    "tinta": dict(c=(24, 22, 26), r=.6, g=0., s=.5, ba=0., pin=True),
    "sol": dict(c=(168, 28, 36), r=.6, g=0., s=.6, ba=0., pin=True),
    "negro": dict(c=(11, 11, 14), r=.85, g=0., s=0., ba=0.),
}


# -- formas ----------------------------------------------------------------------------------------------------
def torno(o, c, perfil, m, eje="z", n=16):
    """Torno abierto con las caras siempre para afuera, vaya el perfil para donde vaya."""
    o.torno(c, perfil if perfil[-1][1] >= perfil[0][1] else perfil[::-1], m, eje, n, tapas=False)


def caja(o, c, d, m, b=0., r=None):
    """Caja girada sobre su propio centro (la de base.py gira alrededor del origen)."""
    o.caja((0, 0, 0), d, m, b=b, r=r, t=c)


def mon(o, c, ux, uy, R, m="insignia", e=.002, n=8):
    """El escudo de la Casa: un sol de pétalos dentro de un aro."""
    c, a, b = V(c, float), V(ux, float), V(uy, float); nn = np.cross(a, b); nn /= np.linalg.norm(nn); P = lambda r, t: c + (a * math.cos(t) + b * math.sin(t)) * r * R + nn * e; k = 24; T = [2 * math.pi * i / k for i in range(k)]
    o.malla([P(q, t) for q in (.86, 1.) for t in T], [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)], m); o.malla([P(.2, t) for t in T[::2]], [tuple(range(k // 2))], m)
    for i in range(n): w = 2 * math.pi * i / n; d = math.pi / n; o.malla([P(.27, w - d * .5), P(.68, w - d * .72), P(.76, w), P(.68, w + d * .72), P(.27, w + d * .5)], [(0, 1, 2, 3, 4)], m)


def escama(o, c, n, w, h, d, m, up=(0, 0, 1)):
    """Placa en punta de diamante, apoyada en c y saliendo hacia n."""
    c, n, u = V(c, float), V(n, float), V(up, float); n /= np.linalg.norm(n); s = np.cross(u, n); s /= np.linalg.norm(s); u = np.cross(n, s); B = [c - s * w, c - s * w * .72 + u * h * .72, c + u * h * .8, c + s * w * .72 + u * h * .72, c + s * w, c - u * h]; P = [p + n * d * .3 for p in B] + [c + n * d]; Q = [p - n * d * .4 for p in B]; k = 6
    cerrar(o, P + Q, [(i, (i + 1) % k, k) for i in range(k)] + [(i, (i + 1) % k, k + 1 + (i + 1) % k, k + 1 + i) for i in range(k)] + [tuple(range(k + 1, 2 * k + 1))], m)


def cuerno(o, pts, r, m, n=10, chato=1.):
    """Tubo que se afina: r es la lista de radios sobre la curva."""
    P = [V(p, float) for p in pts]; k = len(P); R = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(r)), r); v = []; d = P[-1] - P[0]; u = np.eye(3)[np.argmin(np.abs(d)) if abs(d[1]) > .5 * np.linalg.norm(d) else 1]
    for i in range(k):
        t = P[min(i + 1, k - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, u); a /= np.linalg.norm(a); b = np.cross(t, a); v += [P[i] + (a * math.cos(w) + b * math.sin(w) * chato) * R[i] for w in (2 * math.pi * j / n for j in range(n))]
    cerrar(o, v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)] + [tuple(range(n - 1, -1, -1)), tuple((k - 1) * n + j for j in range(n))], m)


def laminas(o, S, z0, z1, n, a0, a1, m, g=.007, e=2.5, k=5, canto="bronce", abre=.0, cord="cordon", pisa=.35, seg=12):
    """Filas de láminas laqueadas: cada una monta sobre la de abajo y las ata un cordón. abre: cuánto se separa la de más abajo."""
    H = (z1 - z0) / n; mm = m if isinstance(m, (list, tuple)) else [m] * n
    for i in range(n):
        a, b = z0 + i * H, z0 + (i + 1) * H + H * pisa * (i < n - 1); q = abre * (1 - i / max(1, n - 1)); T = [corte(S, a, q + .0045), corte(S, (a + b) / 2, q + .0025), corte(S, b, q)]
        cascara(o, T, mm[i], a0, a1, g, seg, e, labio=.0022); ribete(o, T, a + .0015, a0, a1, .0019, canto, g, e, seg)
        for j in range(k):
            w = a0 + (a1 - a0) * (j + .5) / k; d = 1.6
            for s in (-1, 1): o.tubo([punto(T, a + H * t, w + s * d, g + .0008, e) for t in (.24, .62)], .0021, cord, 5)


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.226, 1.265, 1.32, 1.375, 1.418, 1.448)]
PETO = [(z, x, y + .004, a + .003, b + .008) for z, x, y, a, b in PETO]


def torso(o):
    o.en("pecho", "chest"); P = PETO
    placa(o, P, "indigo", 24, 156, .016, 28, 2.5, "bronce", .0034); placa(o, P, "indigo", 204, 336, .015, 26, 2.5, "bronce", .003)
    # arista central y dos hojas laqueadas que bajan desde los hombros
    cascara(o, P[1:5], "indigo2", 86, 94, .021, 4, 2.5, labio=.006)
    for s in (1, -1):
        a = lambda g: (90 - s * g); L = [(z, *corte(P, z)[1:]) for z in (1.3, 1.35, 1.4, 1.436)]
        cascara(o, L, "rojo", min(a(22), a(60)), max(a(22), a(60)), .0195, 12, 2.5, labio=.004); o.tubo([punto(P, z, a(g), .0205, 2.5) for z, g in ((1.302, 22), (1.302, 41), (1.302, 60), (1.36, 60), (1.434, 60))], .0024, "oro", 6)
        o.tubo([punto(P, z, a(g), .017, 2.5) for z, g in ((1.288, 14), (1.262, 30), (1.262, 58))], .0026, "bronce", 6); [o.bulon(punto(P, z, a(g), .016, 2.5), normal(a(g)), "oro", .006, .003) for z, g in ((1.244, 20), (1.244, 44), (1.28, 62))]
        o.tubo(suave([(s * .085, .146, 1.436), (s * .09, .104, 1.488), (s * .094, .03, 1.505), (s * .09, -.05, 1.494), (s * .082, -.12, 1.43)], 4), .0125, "indigo2", 6); o.tubo(suave([(s * .1, .144, 1.43), (s * .105, .1, 1.482), (s * .108, .03, 1.497)], 4), .004, "cordon", 6)
    p = V(punto(P, 1.336, 90, .0235, 2.5)); torno(o, p, [(.0005, .005), (.02, .0045), (.027, .001), (.027, -.008)], "bronce", "y", 28); mon(o, p + V([0, .0052, 0]), (-1, 0, 0), (0, 0, 1), .021, "sol", .0006)
    laminas(o, P, 1.25, 1.42, 4, 214, 326, "indigo", .018, 2.5, 5, seg=16); p = V(punto(P, 1.405, 270, .021, 2.5)); torno(o, p, [(.0005, -.004), (.024, -.0035), (.028, .004)], "oro", "y", 24)
    # vientre de láminas carmesí
    laminas(o, [(z, x, y, a + .004, b + .004) for z, x, y, a, b in TRONCO], 1.082, 1.222, 4, -4, 184, "rojo", .009, 2.5, 9, seg=30); laminas(o, [(z, x, y, a + .004, b + .004) for z, x, y, a, b in TRONCO], 1.082, 1.222, 4, 188, 352, "indigo", .009, 2.5, 6, seg=24)
    o.en("lazo", "chest"); q = V(punto(P, 1.262, 78, .021, 2.5)); [o.tubo(suave([q, q + V([s * .022, .008, .012]), q + V([s * .034, .004, -.002]), q + V([s * .02, .006, -.008]), q], 4), .0034, "cordon", 6) for s in (1, -1)]; [o.tubo(suave([q, q + V([s * .012, .008, -.03]), q + V([s * .02, .006, -.07])], 3), .0032, "cordon", 6) for s in (1, -1)]; o.bulon(q, (0, 1, 0), "oro", .007, .008)
    o.en("cuello", "chest"); trapo(o, [(1.462, 0, -.004, .1, .084), (1.49, 0, -.002, .082, .076), (1.52, 0, .0, .068, .068), (1.556, 0, .002, .062, .062)], "tela2", 28, 2.1, .008, [(1.52, .002, .03)])
    G = [(1.456, 0, .0, .124, .1), (1.474, 0, .002, .114, .098), (1.496, 0, .006, .098, .09)]; laminas(o, G, 1.456, 1.496, 2, 20, 160, "indigo2", .008, 2.3, 7, seg=20)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "cordon2", .011)       # obi con el nudo adelante
    [o.tubo([punto(B, z, g, .013, 2.5) for g in range(0, 361, 12)], .0032, "cordon", 6) for z in (1.02, 1.042)]; q = V((0, .132, 1.03)); o.caja(q, (.034, .02, .026), "cordon", b=.007)
    for s in (1, -1): o.tubo(suave([q, q + V([s * .04, .008, .012]), q + V([s * .055, .0, -.004]), q + V([s * .03, .006, -.012]), q], 4), .006, "cordon", 6); o.tubo(suave([q, q + V([s * .014, .01, -.05]), q + V([s * .018, .004, -.12])], 4), .0052, "cordon", 6); o.cil(q + V([s * .018, .004, -.128]), .0075, .022, "oro", "z", 10, b=.002)
    bolsillo(o, (.02, -.112, .99), (.1, .05, .09), "cuero", 180, "oro"); bolsillo(o, (-.082, -.096, .99), (.06, .044, .08), "indigo2", 160, "oro"); o.cil((.1, -.09, .985), .022, .08, "bronce", "z", 16, b=.006)


def kusazuri(o):
    """Faldar de láminas: cuatro paños que cuelgan de la cintura, sobre los huesos de los faldones."""
    F = [(z, x, y, a + .004, b + .006) for z, x, y, a, b in FALDA]
    for h, L in (("faR", ((6, 36), (39, 71))), ("fpR", ((274, 310), (313, 352)))):
        o.en("faldon_" + h[1], h + "~")
        for i, (a, b) in enumerate(L): laminas(o, F, .765 + .02 * i, 1.012, 4, a, b, ["rojo", "rojo", "rojo", "indigo"] if h[1] == "a" else ["indigo", "indigo", "rojo", "indigo"], .0085, 2.5, 3, "bronce", .008, seg=7)


def pierna(o):
    x = .1; o.en("muslo", "thR")     # haidate: paño con tejas cosidas
    cascara(o, tramo(MUSLO, .635, .7, .76, .82), "tela2", 12, 128, .006, 16, 2.4, labio=.002)
    for i in range(3):
        for j in range(4): z, g = .665 + i * .046, 24 + j * 30; cascara(o, tramo(MUSLO, z - .019, z, z + .019), "indigo" if (i + j) % 2 else "rojo", g - 12, g + 12, .012, 4, 2.4, labio=.004)
    for z in (.622, .8): cascara(o, tramo(MUSLO, z - .008, z + .008), "correa", 0, 359.9, .005, 26, 2.4)
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, "hueso", 18, 162, .013, 16, 2.4, labio=.005); ribete(o, R, .452, 18, 162, .0026, "bronce", .01, 2.4, 14); ribete(o, R, .59, 18, 162, .0026, "bronce", .01, 2.4, 14); escama(o, punto(R, .522, 90, .012, 2.4), (0, 1, 0), .032, .036, .016, "rojo")
    for z in (.476, .564): cascara(o, tramo(R, z - .007, z + .007), "correa", 160, 380, .004, 18, 2.3)
    S = CANILLA; cascara(o, S, "indigo", 8, 172, .011, 22, 2.4, labio=.004); [ribete(o, S, z, 8, 172, .0028, "bronce", .009, 2.4, 20) for z in (.203, .435)]
    for i in range(4): escama(o, punto(S, .238 + i * .05, 90, .0105, 2.4), (0, 1, 0), .03 + .002 * i, .034, .013, "hueso")
    for s in (32, 148): cascara(o, tramo(S, .225, .3, .37, .415), "indigo2", s - 7, s + 7, .016, 4, 2.4, labio=.004)
    for z in (.25, .325, .4): cascara(o, tramo(S, z - .006, z + .006), "cordon", 172, 368, .004, 16, 2.3)
    C.bota(o, "cuero", "goma", "indigo2", "tela2", "correa", "bronce")


def brazo(o):
    x = .2; H = [(z, a + .006, b, c + .012, d + .012) for z, a, b, c, d in HOMBRO]
    o.en("hombro", "uaR")           # sode: cinco filas atadas, la de arriba con el ala de bronce
    S = [(1.225, x + .02, 0, .07, .094)] + [(z, a + .004, b, c + .002, d + .008) for z, a, b, c, d in H]; laminas(o, S, 1.232, 1.452, 5, -62, 62, ["rojo", "rojo", "rojo", "rojo", "indigo"], .0095, 2.7, 6, "bronce", .012, "cordon2", seg=16)
    T = [(z, a, b, c + .008, d + .008) for z, a, b, c, d in (corte(H, q) for q in (1.436, 1.46, 1.48, 1.494))] + [(1.51, x - .05, 0, .014, .02)]; piel(o, T, "indigo", 28, 2.5); ribete(o, T, 1.438, 0, 359, .0042, "oro", .0005, 2.5, 30)
    q = V(punto(S, 1.41, 0, .015, 2.7)); torno(o, q, [(.0005, .006), (.015, .005), (.02, .0), (.02, -.006)], "oro", "x", 20); mon(o, q + V([.0064, 0, 0]), (0, 1, 0), (0, 0, 1), .015, "tinta", .0004, 6)
    o.en("ruedo", "uaR"); BR = [(1.165, x, 0, .049, .054), (1.19, x, 0, .053, .058), (1.215, x, 0, .054, .06)]; cascara(o, BR, "tela2", 0, 359.9, .005, 26, 2.3); [o.tubo([punto(BR, z, g, .006, 2.3) for g in range(0, 361, 15)], .0028, "cordon", 5) for z in (1.172, 1.208)]
    o.en("codo", "laR"); A = CODO       # kote: varillas de hueso sobre índigo
    cascara(o, A, "indigo", -104, 104, .0085, 22, 2.4, labio=.003); [ribete(o, A, z, -104, 104, .0026, "bronce", .0075, 2.4, 20) for z in (.918, 1.077)]
    for g in (-58, -29, 0, 29, 58): cascara(o, tramo(A, .932, .975, 1.02, 1.064), "hueso" if g else "rojo", g - 9, g + 9, .0125, 4, 2.4, labio=.0035)
    for z in (.94, 1.055): cascara(o, tramo(A, z - .006, z + .006), "cordon", 104, 256, .004, 14, 2.3)
    o.torno((x, -.044, 1.135), [(.034, .014), (.037, .0), (.028, -.015), (.008, -.024)], "indigo2", "y", 8); tor(o, (x, 0, .9), .042, .0042, "cordon", n=18); C.mano(o, "guante", "hueso", "tela2"); q = V((x + .036, 0, .852)); torno(o, q, [(.0005, .004), (.011, .003), (.013, -.004)], "oro", "x", 14)


def sable(o, L=.62, vaina="rojo", puno="cordon2"):
    """Katana envainada a lo largo de z: empuñadura arriba, filo hacia -y. El origen queda en la guarda."""
    P = lambda z: (0., -.045 * ((z / L) ** 2), z); Z = np.linspace(-L, -.012, 9); piel(o, [(z, P(z)[0], P(z)[1], .0105 * (1 if z > -L + .01 else .7), .0185 * (1 if z > -L + .01 else .75)) for z in Z], vaina, 14, 2.6)
    for z in (-L + .02, -L * .55, -.05): piel(o, [(z - .012, 0, P(z)[1], .0122, .0205), (z + .012, 0, P(z)[1], .0122, .0205)], "oro", 14, 2.6)
    o.tubo(suave([(.013, -.004, -.07), (.02, .012, -.1), (.014, .004, -.14), (.018, .02, -.19)], 4), .0036, "cordon", 6)
    o.torno((0, 0, 0), [(.012, -.004), (.034, -.0035), (.036, 0), (.034, .0035), (.012, .004)], "bronce", "z", 8); piel(o, [(.004, 0, 0, .0105, .0165), (.1, 0, -.002, .0095, .015), (.21, 0, -.006, .0108, .0165)], "indigo2", 14, 2.6)
    for i in range(9): z = .024 + i * .02; [o.tubo([(s * .0112, -.012 * k - .002, z - .009), (s * .0118, .0 - .002, z), (s * .0112, .012 * k - .002, z + .009)], .0024, puno, 5) for s in (1, -1) for k in (1, -1)]
    piel(o, [(.206, 0, -.006, .0125, .0185), (.222, 0, -.006, .0125, .0185), (.228, 0, -.006, .007, .012)], "oro", 14, 2.6)


def unicos(o):
    """Katana y wakizashi a la izquierda; pistolera a la derecha."""
    o.en("katana", "hips"); o.mover(mat(rot("x", 52) @ rot("z", 6), (-.196, .085, 1.03))); sable(o); o.volver()
    o.mover(mat(rot("x", 42) @ rot("z", 6), (-.178, .11, 1.0))); sable(o, .36, "indigo", "cordon"); o.volver()
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.2, .01, .72))); o.caja((0, 0, 0), (.036, .07, .15), "cuero", b=.01); o.caja((.004, -.004, .085), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .05), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .052), (1, 0, 0), "oro", .006, .003); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(.098, 0, -.006, .104, .122), (.13, 0, -.008, .106, .124), (.165, 0, -.012, .1, .117), (.2, 0, -.016, .083, .099), (.226, 0, -.018, .056, .068), (.242, 0, -.018, .024, .03), (.246, 0, -.018, .01, .012)]


def kabuto(o, m="indigo", nervio="bronce", ala=None, cuello=None, filas=4):
    """Casco de gajos con nervios, visera y el cubrenuca de láminas."""
    piel(o, CASCO, m, 32, 2.1)
    for i in range(16): g = i * 22.5 + 11.25; o.tubo([punto(CASCO, z, g, .001, 2.1) for z in (.1, .13, .165, .2, .226, .241)], .0026, nervio, 5)
    ribete(o, CASCO, .1, 0, 360, .0046, nervio, .001, 2.1, 36); torno(o, (0, -.018, .244), [(.02, 0), (.022, .003), (.014, .006), (.012, .012), (.006, .014), (.0005, .0142)], "oro", "z", 18)
    N = []         # visera
    for j, (d, z) in enumerate(((0, .104), (.018, .097), (.032, .086))): N.append([punto(CASCO, .1, g, d * math.sin(math.radians(g)) ** .5 + .002, 2.1)[:2] + (z,) for g in np.linspace(24, 156, 17)])
    n = 17; v = [V(p) + V([0, 0, .004]) for r in N for p in r] + [V(p) - V([0, 0, .002]) for r in N for p in r]; k = 3 * n; f = [(a * n + i, a * n + i + 1, (a + 1) * n + i + 1, (a + 1) * n + i) for a in range(2) for i in range(n - 1)]; f += [tuple(k + q for q in c[::-1]) for c in f]
    f += [(2 * n + i, 2 * n + i + 1, k + 2 * n + i + 1, k + 2 * n + i) for i in range(n - 1)] + [(i + 1, i, k + i, k + i + 1) for i in range(n - 1)] + [(a * n, (a + 1) * n, k + (a + 1) * n, k + a * n) for a in range(2)] + [((a + 1) * n - 1 + n, (a + 1) * n - 1, k + (a + 1) * n - 1, k + (a + 1) * n - 1 + n) for a in range(2)]; cerrar(o, v, f, ala or m); o.tubo([V(p) + V([0, 0, .001]) for p in N[2]], .0034, nervio, 6)
    S = [(-.045, 0, -.045, .158, .152), (.0, 0, -.034, .142, .142), (.05, 0, -.02, .122, .13), (.1, 0, -.008, .107, .124)]; laminas(o, S, -.045, .1, filas, 160, 380, cuello or m, .0065, 2.1, 11, nervio, .004, seg=30)
    for s in (1, -1):         # vueltas del cubrenuca, a los lados de la cara
        c = V((s * .113, .058, .072)); w = math.radians(62); u = V([s * math.sin(w), math.cos(w) * 1., 0]) * .024; h = V([s * .003, -.004, .036]); e = np.cross(u, h); e /= np.linalg.norm(e); cerrar(o, [c + a * u + b * h + d * e * .0035 for d in (-1, 1) for a, b in ((-1, -1), (1.1, -.8), (1.25, .9), (-1, 1))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], cuello if isinstance(cuello, str) else m); mon(o, c + u * .1 + e * .0045 * (1 if e[1] > 0 else -1), -u / .024 * s, (0, 0, 1), .013, "insignia", .0006, 6)


def menpo(o, m="indigo2", colmillo="hueso", bigote=None):
    """Máscara: pómulos, nariz, boca con colmillos y los ojos encendidos."""
    piel(o, CRANEO, "tela2", 24, 2.2); K = [(-.038, 0, .006, .05, .076), (-.012, 0, .006, .066, .096), (.02, 0, .002, .08, .11), (.05, 0, -.002, .09, .118), (.074, 0, -.004, .095, .12)]; cascara(o, K, m, 18, 162, .009, 28, 2.2, labio=.003)
    Z = [(.074, 0, -.004, .095, .12), (.088, 0, -.005, .098, .122), (.102, 0, -.006, .1, .122)]; cascara(o, Z, "negro", 14, 166, .003, 28, 2.2)
    piel(o, [(.018, 0, .116, .017, .014), (.03, 0, .124, .0175, .02), (.05, 0, .12, .011, .018), (.08, 0, .11, .007, .014)], m, 14, 2.); cascara(o, [(-.022, 0, .006, .06, .092), (-.012, 0, .006, .066, .098), (-.002, 0, .005, .071, .102)], "negro", 58, 122, .0105, 12, 2.2, labio=.001)
    for s in (1, -1):
        A = lambda g: 90 - s * g; o.tubo([punto(Z, z, A(g), .0045, 2.2) for z, g in ((.0835, 12), (.086, 22), (.0915, 33), (.097, 42))], .0042, "luz", 6); o.tubo(suave([punto(Z, z, A(g), .009, 2.2) for z, g in ((.0905, 7), (.0975, 20), (.106, 36), (.11, 50))], 3), .0056, m, 6)          # ceja
        o.tubo(suave([punto(K, z, A(g), .009, 2.2) for z, g in ((.066, 14), (.05, 30), (.028, 36), (.004, 32), (-.014, 26))], 3), .0036, bigote or m, 6); o.tubo(suave([punto(K, z, A(g), .01, 2.2) for z, g in ((.012, 5), (.01, 18), (-.004, 30), (-.024, 34))], 3), .0044, bigote or m, 6)
        for g, z, h in ((20, -.004, .017), (9, -.004, .008)): p = V(punto(K, z, A(g), .0115, 2.2)); o.torno(p, [(.0036, 0), (.0005, -h)], colmillo, "z", 8)
        p = V(punto(K, -.012, A(24), .0115, 2.2)); o.torno(p, [(.0036, 0), (.0005, .016)], colmillo, "z", 8)
        torno(o, (s * .1, .02, .03), [(.0005, s * .012), (.013, s * .011), (.018, s * .004), (.019, -s * .004)], "bronce", "x", 16)
    [o.caja(punto(K, -.012, 90 + d * 5.5, .0125, 2.2), (.0052, .003, .007), colmillo, b=.001) for d in range(-2, 3)]


def cab_asalto(o):
    menpo(o, "rojo", "hueso", "indigo2"); kabuto(o, "indigo", "bronce", "indigo2", ["rojo", "rojo", "rojo", "indigo"])
    for s in (1, -1): cuerno(o, suave([(s * .04, .116, .128), (s * .062, .136, .152), (s * .078, .134, .186), (s * .074, .118, .218)], 4), [.0125, .011, .007, .0015], "rojo")
    torno(o, (0, .128, .128), [(.0005, .008), (.013, .007), (.018, .002), (.018, -.008)], "oro", "y", 20); mon(o, (0, .1365, .128), (-1, 0, 0), (0, 0, 1), .014, "sol", .0006)


def cab_apoyo(o):
    """El de la Casa: todo en bronce, con los cuernos grandes."""
    menpo(o, "bronce", "hueso", "indigo2"); kabuto(o, "bronce", "oro", "bronce", "bronce")
    for s in (1, -1): cuerno(o, suave([(s * .018, .12, .132), (s * .075, .14, .156), (s * .122, .138, .212), (s * .13, .118, .285), (s * .1, .1, .345)], 5), [.0115, .016, .0145, .009, .0012], "oro", 10, .55)
    torno(o, (0, .128, .136), [(.0005, .011), (.018, .009), (.026, .003), (.026, -.01)], "oro", "y", 24); mon(o, (0, .1398, .136), (-1, 0, 0), (0, 0, 1), .02, "sol", .0006)


def cab_antitanque(o):
    """Jingasa de acero, antiparras y máscara antigás: el que carga con el lanzador."""
    piel(o, CRANEO, "tela2", 24, 2.2); Z = [(.052, 0, .006, .086, .108), (.074, 0, .004, .09, .114), (.1, 0, .0, .093, .114), (.116, 0, -.002, .091, .108)]; cascara(o, Z, "visor", 24, 156, .009, 28, 2.3, labio=.003); [ribete(o, Z, z, 22, 158, .005, "goma", .005, 2.3, 26) for z in (.053, .115)]
    K = [(-.036, 0, .012, .044, .07), (-.01, 0, .012, .058, .09), (.022, 0, .006, .072, .104), (.05, 0, .0, .084, .112)]; cascara(o, K, "indigo2", 30, 150, .011, 20, 2.3, labio=.004); o.cil((0, .122, .01), .02, .03, "grafito", "y", 18, b=.004); tor(o, (0, .138, .01), .016, .0026, "bronce", "y", 18, 6); [o.caja((0, .1375, .003 + i * .007), (.022, .002, .0026), "negro") for i in range(3)]
    for s in (1, -1): o.mover(mat(rot("z", -s * 48), (s * .058, .074, .002))); o.cil((0, .014, 0), .024, .032, "grafito", "y", 20, b=.004); torno(o, (0, .031, 0), [(.0205, 0), (.0205, .003), (.014, .004), (.0005, .002)], "bronce", "y", 18); o.volver()
    J = [(.108, 0, -.008, .176, .186), (.112, 0, -.008, .178, .188), (.14, 0, -.01, .138, .148), (.17, 0, -.012, .094, .104), (.2, 0, -.014, .05, .056), (.222, 0, -.014, .016, .018)]; piel(o, J, "indigo", 36, 2.); piel(o, [(.1, 0, -.008, .098, .112), (.112, 0, -.008, .13, .14)], "goma", 26, 2.); ribete(o, J, .11, 0, 360, .0056, "bronce", .0, 2., 40)
    for i in range(12): g = i * 30 + 15; o.tubo([punto(J, z, g, .001, 2.) for z in (.113, .14, .17, .2, .221)], .003, "bronce", 5)
    torno(o, (0, -.014, .222), [(.018, 0), (.016, .01), (.006, .018), (.002, .042), (.0005, .044)], "oro", "z", 14); p = V(punto(J, .14, 90, .002, 2.)); u = V([0, -.6, .8]); mon(o, p, (-1, 0, 0), u, .022, "insignia", .003)
    for s in (1, -1): o.tubo(suave([(s * .1, .0, .1), (s * .094, .03, .03), (s * .06, .062, -.032), (0, .078, -.044)], 4), .0042, "cordon", 6)


def cab_tirador(o):
    """Shinobi: capucha clara sobre la máscara negra."""
    menpo(o, "indigo2", "hueso", "grafito"); H = [(-.075, 0, -.034, .152, .124), (-.04, 0, -.028, .128, .118), (.0, 0, -.018, .112, .117), (.05, 0, -.008, .111, .122), (.1, 0, -.006, .112, .125), (.15, 0, -.01, .108, .122), (.19, 0, -.018, .092, .11), (.226, 0, -.028, .06, .078), (.25, 0, -.036, .026, .036), (.256, 0, -.038, .008, .012)]
    I = [corte(H, z) for z in np.linspace(-.075, .14, 15)]; I = [(z, x, y, a + .004 * math.sin(z * 80), b + .004 * math.sin(z * 64 + 1)) for z, x, y, a, b in I]; cascara(o, I, "lona", 146, 394, .008, 42, 2.1); piel(o, [corte(H, z, .008) for z in (.138, .165, .19, .226)] + [(.252, 0, -.037, .036, .046), (.264, 0, -.04, .01, .014)], "lona", 36, 2.1)
    F = [punto(I, z, 34, .007, 2.1) for z in np.linspace(-.072, .134, 11)]; G = [punto(H, .14 + .014 * math.sin(math.radians(a)) ** 4, a, .009, 2.1) for a in np.linspace(46, 134, 9)]; D = [(-x, y, z) for x, y, z in F[::-1]]; o.tubo(suave([V(p) for p in F + G + D], 2), .0095, "lona", 9)
    torno(o, (0, .127, .15), [(.0005, .008), (.01, .007), (.014, .002), (.014, -.006)], "rojo", "y", 6); [o.tubo(suave([punto(I, z, 180 - g if s < 0 else g, .0085, 2.1) for z, g in ((.12, 30), (.06, 26), (.0, 22), (-.06, 20))], 3), .003, "cordon", 5) for s in (1, -1)]
    B = [(-.095, 0, -.03, .162, .13), (-.075, 0, -.028, .15, .124), (-.05, 0, -.022, .13, .114), (-.03, 0, -.014, .11, .104)]; cascara(o, B, "rojo", 0, 359.9, .008, 40, 2.2)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def nodo(o, W=.105, h0=-.16, h1=.1, p=.055, m="indigo"):
    S = [(h0, 0, -p - .006, W * .82, p * .8), (h0 + .03, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .82, p * .8)]; piel(o, S, m, 8, 2.6); return S


def moc_asalto(o):
    """Motor de espalda y dos sables cruzados con la empuñadura sobre los hombros."""
    nodo(o); [o.caja((0, -.118, -.1 + i * .03), (.09 - .008 * abs(i - 2), .012, .012), "rojo" if i % 2 else "bronce", b=.003) for i in range(5)]
    for s in (1, -1): o.cil((s * .115, -.05, -.06), .03, .16, "indigo2", "z", 16, b=.008); [tor(o, (s * .115, -.05, z), .0305, .003, "bronce", n=18, k=6) for z in (-.11, -.01)]; o.torno((s * .115, -.05, -.142), [(.026, 0), (.03, -.02), (.024, -.022), (.018, -.004)], "grafito", "z", 16); o.cil((s * .115, -.05, -.15), .017, .004, "brasa", "z", 14)
    for s in (1, -1): o.mover(mat(rot("y", s * 34), (s * .1, -.142 - .034 * (s > 0), .16))); sable(o, .5, "rojo" if s > 0 else "hueso", "cordon2" if s > 0 else "cordon"); o.volver()


def moc_antitanque(o):
    """Tres cohetes en su bastidor y un rollo de cuerda."""
    o.caja((0, -.022, -.01), (.22, .044, .28), "cuero", b=.012)
    for x in (-.07, 0, .07):
        o.cil((x, -.082, .03), .03, .36, "indigo", "z", 8, b=.004); [o.cil((x, -.082, .03 + q), .0335, .018, "bronce", "z", 8, b=.003) for q in (-.15, .02, .16)]; o.cil((x, -.082, .1), .0312, .05, "rojo", "z", 8); octo_ = [(.21, x, -.082, .028, .028), (.25, x, -.082, .034, .034), (.31, x, -.082, .02, .02), (.37, x, -.082, .002, .002)]; piel(o, octo_, "acero", 8, 2.); [caja(o, (x, -.082, -.17), (.075, .003, .045), "acero", r=rot("z", 45 + 90 * k)) for k in (0, 1)]
    for z in (-.1, .13): o.caja((0, -.082, z), (.232, .08, .016), "correa", b=.004)
    c = V((.155, -.07, -.04)); [tor(o, c + V([.0 + .011 * (i % 3), 0, 0]), .06 - .008 * (i // 3), .0065, "naranja", "x", 26, 7) for i in range(6)]; torno(o, c + V([.03, 0, 0]), [(.026, 0), (.03, .004), (.012, .01), (.0005, .011)], "bronce", "x", 16)


def moc_apoyo(o):
    """Tambor de munición y el estandarte de la Casa."""
    nodo(o, .11, -.18, .12, .06, "bronce"); o.cil((0, -.118, -.05), .092, .13, "indigo", "y", 12, b=.014); [tor(o, (0, y, -.05), .093, .005, "oro", "y", 28, 7) for y in (-.066, -.17)]; torno(o, (0, -.184, -.05), [(.07, 0), (.068, -.006), (.03, -.012), (.0005, -.013)], "bronce", "y", 28); mon(o, (0, -.1985, -.05), (1, 0, 0), (0, 0, 1), .028, "sol", .0006)
    P = suave([(.09, -.12, -.09), (.17, -.08, -.16), (.2, .02, -.2), (.165, .14, -.2), (.11, .23, -.1)], 5); o.tubo(P, .017, "goma", 8); [o.caja(p, (.04, .014, .04), "bronce", b=.004) for p in P[2:-1:2]]
    x = -.075; o.cil((x, -.05, .33), .0075, .52, "indigo2", "z", 12); o.tubo([(x, -.05, .57), (x + .16, -.05, .57)], .0055, "indigo2", 8); o.torno((x, -.05, .59), [(.008, 0), (.013, .008), (.008, .02), (.0005, .032)], "oro", "z", 12)
    N, K = 6, 10; q = lambda u, v, d: V([x + .012 + .14 * u, -.05 + d + .012 * math.sin(v * 5 + u * 3) * v, .562 - .36 * v]); v = [q(i / N, j / K, d) for d in (-.0015, .0015) for j in range(K + 1) for i in range(N + 1)]; f = lambda c, j, i: (c * (K + 1) + j) * (N + 1) + i
    F = [(f(c, j, i), f(c, j, i + 1), f(c, j + 1, i + 1), f(c, j + 1, i))[::1 if c else -1] for c in (0, 1) for j in range(K) for i in range(N)] + [(f(0, j, i), f(1, j, i), f(1, j + 1, i), f(0, j + 1, i))[::-1 if i else 1] for j in range(K) for i in (0, N)] + [(f(0, j, i), f(0, j, i + 1), f(1, j, i + 1), f(1, j, i))[::-1 if j else 1] for i in range(N) for j in (0, K)]; cerrar(o, v, F, "rojo")
    for d, u in ((-.0035, 1), (.0035, -1)): mon(o, q(.5, .28, d), (u, 0, 0), (0, 0, 1), .05, "insignia", .001); [o.malla([q(.5, .5 + .1 * i, d) + V([u * a * .045, 0, b * .006]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "insignia") for i in range(3)]
    for z in (.1, .16): o.caja((x, -.05, z), (.03, .03, .02), "bronce", b=.004)


def moc_tirador(o):
    """Capa rota sobre los hombros, morral y las varas de medir el viento."""
    nodo(o, .1, -.14, .08, .05, "cuero"); o.cil((0, -.062, .13), .042, .27, "lona", "x", 18, b=.012); [o.cil((s * .08, -.062, .13), .0435, .014, "correa", "x", 18, b=.002) for s in (1, -1)]
    r = np.random.default_rng(8)          # tiras que caen de la espalda
    for i in range(9):
        u = -1 + 2 * i / 8; w = .024; L = r.uniform(.3, .44); y0 = -.012 - .1 * (1 - u * u) ** .6; P = [(u * .17, y0 - .004 * (i % 2), .1), (u * .19, y0 - .022 - .004 * (i % 2), .1 - L * .5), (u * .205 + r.uniform(-.01, .01), y0 - .03, .1 - L)]; n = V([u * .7, -1, 0]); n /= np.linalg.norm(n); t = V([-n[1], n[0], 0]); v = []
        for (x, y, z), k in zip(P, (1.1, 1., .45)): c = V([x, y, z]); v += [c - t * w * k - n * .0025, c + t * w * k - n * .0025, c + t * w * k + n * .0025, c - t * w * k + n * .0025]
        cerrar(o, v, [(0, 1, 2, 3), (8, 9, 10, 11)] + [(a * 4 + j, a * 4 + (j + 1) % 4, a * 4 + 4 + (j + 1) % 4, a * 4 + 4 + j) for a in (0, 1) for j in range(4)], "capa")
    for s, h in ((1, .5), (.55, .42)): x = s * .09; o.cil((x, -.05, .1 + h / 2), .0042, h, "naranja", "z", 8); [o.cil((x, -.05, .12 + h * q), .0075, .02, "hueso", "z", 8, b=.002) for q in (.35, .6, .85)]


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.106, 0, 0, .0155, .022), (-.05, 0, 0, .0145, .02), (0, 0, 0, .0145, .021)], "indigo2", 14, 2.6)
    for i in range(5): z = -.02 - i * .018; [o.tubo([(s * .0155, -.018 * k, z - .008), (s * .0165, 0, z), (s * .0155, .018 * k, z + .008)], .0026, "cordon2", 5) for s in (1, -1) for k in (1, -1)]
    piel(o, [(-.115, 0, 0, .0165, .023), (-.102, 0, 0, .018, .0245)], "bronce", 14, 2.6); o.volver(); o.tubo([(0, y + .03, -.035), (0, y + .035, -.074), (0, y + .078, -.074), (0, y + .083, -.035)], .004, "bronce", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def cuerpo(o, S, m="grafito", placas=(), c=.3):
    """Cuerpo facetado con placas laqueadas encima. placas: (y0, y1, material, cuánto sobresale)."""
    octo(o, S, m, c); I = lambda y: tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))
    for y0, y1, q, d in placas:
        L = [(y, *I(y)) for y in np.linspace(y0, y1, 3)]; octo(o, [(y, z + .004, a + d, b + d * .4) for y, z, a, b in L], q, c); octo(o, [(y0 - .003, L[0][1] + .004, L[0][2] + d + .0012, L[0][3] + d * .4 + .0012), (y0 + .004, L[0][1] + .004, L[0][2] + d + .0012, L[0][3] + d * .4 + .0012)], "bronce", c)
        for s in (1, -1): [o.caja((s * (L[1][2] + d), y0 + (y1 - y0) * k, L[1][1] + .004), (.003, .012, .0065), "luz" if q != "luz" else "negro", b=.001) for k in (.3, .5, .7)]


def boca(o, y, r, z=.012):
    octo(o, [(y - .05, z, r * 1.5, r * 1.5), (y - .04, z, r * 1.9, r * 1.9), (y + .02, z, r * 1.9, r * 1.9), (y + .03, z, r * 2.3, r * 2.3), (y + .044, z, r * 2.3, r * 2.3), (y + .048, z, r * 1.8, r * 1.8)], "bronce", .3); o.cil((0, y + .049, z), r * 1.1, .003, "negro", "y", 14); [o.caja((s * r * 1.9, y - .024 + i * .014, z), (.003, .007, r * 1.6), "negro", b=.001) for i in range(3) for s in (1, -1)]


def arma_asalto(o):
    cuerpo(o, [(-.25, -.008, .017, .045), (-.2, -.002, .021, .05), (-.12, .006, .021, .035), (-.04, .01, .0245, .042), (.14, .012, .0255, .044), (.22, .012, .022, .034), (.36, .012, .018, .024)], "grafito", ((-.02, .11, "rojo", .003), (.16, .3, "hueso", .003), (-.235, -.17, "rojo", .003))); o.caja((0, -.256, -.01), (.034, .014, .1), "goma", b=.005); mango(o); o.cil((0, .42, .012), .0098, .14, "acero", "y", 14); boca(o, .49, .0098)
    o.mover(mat(rot("x", -9), (0, .09, -.02))); suelto(o, lambda: (o.caja((0, -.0, -.07), (.027, .062, .15), "indigo", b=.006), o.caja((0, -.0, -.148), (.032, .068, .014), "bronce", b=.004), [o.caja((s * .014, .0, -.05 - i * .03), (.002, .044, .012), "indigo2", b=.001) for i in range(3) for s in (1, -1)])); o.volver()
    o.caja((0, .08, .064), (.016, .24, .012), "grafito", b=.003); mira(o, .03, .096); prisma(o, [(.2, -.02), (.35, -.012), (.35, -.024), (.22, -.044)], .03, "indigo", .005); o.tubo(suave([(.022, .2, -.03), (.03, .19, -.06), (.024, .2, -.1)], 4), .003, "cordon", 5)


def arma_antitanque(o):
    """Lanzador Raiden: tubo de ocho caras con la boca de demonio."""
    z = .07; octo(o, [(-.36, z, .05, .05), (-.34, z, .056, .056), (.4, z, .056, .056), (.42, z, .064, .064), (.5, z, .07, .07), (.52, z, .064, .064)], "indigo", .29)
    for a, b, m in ((-.3, -.16, "rojo"), (.12, .3, "rojo")): octo(o, [(a, z, .059, .059), (b, z, .059, .059)], m, .29); [octo(o, [(y - .006, z, .062, .062), (y + .006, z, .062, .062)], "oro", .29) for y in (a, b)]
    o.torno((0, -.36, z), [(.044, .02), (.05, .0), (.07, -.05), (.06, -.05)], "grafito", "y", 8, cerrado=True); o.cil((0, .522, z), .048, .006, "negro", "y", 24)
    for k in range(8): w = math.pi * (k + .5) / 4; o.mover(mat(rot("y", 90 - math.degrees(w)), (0, .515, z))); cuerno(o, [(0, 0, .058), (0, .022, .06), (0, .042, .05), (0, .054, .036)], [.009, .008, .005, .001], "hueso", 7); o.volver()
    suelto(o, lambda: o.torno((0, .43, z), [(.03, -.06), (.042, -.02), (.044, .04), (.032, .09), (.014, .125), (.0005, .13)], "rojo", "y", 20)); [mon(o, (s * .0585, -.06, z), (0, s, 0), (0, 0, 1), .036, "insignia", .001) for s in (1, -1)]
    mango(o); o.caja((0, .0, .008), (.034, .15, .026), "grafito", b=.007); o.caja((0, .25, -.02), (.03, .04, .075), "cuero", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "goma", b=.01); o.caja((-.092, .06, .1), (.05, .13, .075), "indigo2", b=.01); lente(o, (-.092, .13, .106), .022, .02, "bronce", "visor"); o.caja((-.092, .06, .143), (.03, .08, .012), "rojo", b=.003); [o.tubo([(math.cos(w) * .06, .07 + i * .012, z + math.sin(w) * .06) for w in np.linspace(0, 2 * math.pi, 17)], .005, "cordon2", 5) for i in range(3)]


def arma_apoyo(o):
    """Taiko: seis caños giratorios."""
    cuerpo(o, [(-.28, -.012, .02, .046), (-.2, -.004, .03, .056), (-.08, .004, .044, .06), (.1, .006, .046, .062), (.17, .008, .04, .05)], "bronce", ((-.06, .08, "rojo", .003), (-.26, -.18, "indigo", .003))); o.caja((0, -.286, -.014), (.04, .014, .108), "goma", b=.005); mango(o, -.06); z = .01; o.torno((0, .17, z), [(.03, 0), (.058, .004), (.062, .02), (.062, .05), (.05, .06), (.03, .062)], "indigo", "y", 24)
    for k in range(6): w = math.pi * k / 3; o.cil((.031 * math.cos(w), .44, z + .031 * math.sin(w)), .0125, .46, "acero", "y", 14); o.cil((.031 * math.cos(w), .671, z + .031 * math.sin(w)), .0075, .004, "negro", "y", 12)
    for y, r in ((.28, .052), (.45, .052), (.62, .056)): o.torno((0, y, z), [(.018, -.012), (r - .004, -.012), (r, -.008), (r, .008), (r - .004, .012), (.018, .012)], "bronce" if y < .6 else "oro", "y", 24)
    o.cil((0, .44, z), .012, .46, "grafito", "y", 12); suelto(o, lambda: (o.cil((-.02, .03, -.1), .056, .1, "indigo", "x", 12, b=.01), *(torno(o, (-.02 + s * .05, .03, -.1), [(.046, 0), (.044, s * .006), (.014, s * .01), (.0005, s * .01)], "rojo", "x", 20) for s in (1, -1)))); o.caja((0, .03, -.052), (.06, .08, .03), "grafito", b=.005)
    o.tubo(suave([(0, .0, .062), (0, .01, .11), (0, .13, .11), (0, .14, .06)], 4), .0095, "cuero", 8); [tor(o, (0, y, .11), .0105, .003, "cordon", "y", 12, 5) for y in (.04, .06, .08, .1)]; mira(o, -.07, .1, .015, .06); o.caja((0, -.07, .076), (.018, .05, .02), "bronce", b=.003)
    for s in (1, -1): o.tubo([(s * .03, .26, -.05), (s * .04, .4, -.062), (s * .04, .5, -.062)], .0056, "grafito", 8)


def arma_tirador(o):
    """Yumi: caño largo de sección cuadrada y la hoja debajo."""
    cuerpo(o, [(-.33, -.018, .017, .048), (-.26, -.012, .021, .05), (-.16, .004, .019, .028), (-.05, .01, .0225, .036), (.12, .012, .024, .038), (.26, .012, .021, .028), (.44, .012, .016, .02)], "grafito", ((-.02, .1, "indigo", .003), (.16, .38, "hueso", .003), (-.315, -.23, "indigo", .003))); o.caja((0, -.336, -.018), (.034, .014, .108), "goma", b=.005); o.caja((0, -.21, .034), (.025, .1, .022), "cuero", b=.007); mango(o)
    octo(o, [(.42, .012, .0115, .0115), (.84, .012, .0095, .0095)], "acero", .3); [octo(o, [(y - .006, .012, .015, .015), (y + .006, .012, .015, .015)], "bronce", .3) for y in (.46, .56, .66, .76)]; boca(o, .87, .0095)
    B = [(.6, -.006), (.6, -.03), (.86, -.034), (.98, -.012), (.88, -.012), (.62, -.004)]; prisma(o, B, .007, "acero", .003); prisma(o, [(.585, .002), (.585, -.036), (.612, -.036), (.612, .002)], .02, "bronce", .003)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "rojo", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "bronce", b=.003))); o.caja((0, .03, .057), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .096, .021, .19); [o.caja((0, y, .072), (.02, .022, .024), "bronce", b=.003) for y in (-.02, .08)]
    for i in range(7): o.tubo([(math.cos(w) * .021, .4 + i * .008, .012 + math.sin(w) * .021) for w in np.linspace(0, 2 * math.pi, 13)], .0036, "cordon", 5)


def construir(): return C.armar(globals(), (C.tela, torso, cadera, kusazuri, pierna, brazo, unicos), ("faldon_a", "faldon_p", "pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"), ("faldon_a", "faldon_p"))
